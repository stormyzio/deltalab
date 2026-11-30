import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  type MolecularGeometryKind,
  type SolidCohesionSpec,
  type SolventId,
  canDissolveInSolvent,
} from '@/lib/solid-cohesion'
import { cn } from '@/lib/utils'

export type CohesionCameraFocus = 'overview' | 'solvation'

export interface Cohesion3DStageProps {
  solid: SolidCohesionSpec
  viewMode: 'cohesion' | 'dissolution'
  solventId: SolventId
  shearAmount: number
  temperatureC: number
  showInteractions: boolean
  dissolutionProgress: number
  cameraFocus: CohesionCameraFocus
  autoRotate: boolean
  resetSignal: number
  active: boolean
  className?: string
}

interface LiveCohesionState {
  solid: SolidCohesionSpec
  viewMode: 'cohesion' | 'dissolution'
  solventId: SolventId
  shearAmount: number
  temperatureC: number
  showInteractions: boolean
  dissolutionProgress: number
  autoRotate: boolean
  active: boolean
}

interface LocalAtomAnchor {
  pos: THREE.Vector3
  radius: number
}

interface MoleculeBuildResult {
  group: THREE.Group
  donors: LocalAtomAnchor[]
  acceptors: LocalAtomAnchor[]
  atoms: LocalAtomAnchor[]
}

const SCRATCH_DIR = new THREE.Vector3()
const SCRATCH_A = new THREE.Vector3()
const SCRATCH_B = new THREE.Vector3()
const SCRATCH_WORLD_A = new THREE.Vector3()
const SCRATCH_WORLD_B = new THREE.Vector3()
const SCRATCH_BEST_A = new THREE.Vector3()
const SCRATCH_BEST_B = new THREE.Vector3()

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function writeDashedSegment(
  posBuf: Float32Array,
  colBuf: Float32Array | null,
  segIdx: number,
  maxSegs: number,
  pA: THREE.Vector3,
  pB: THREE.Vector3,
  rA: number,
  rB: number,
  dashes: number,
  r = 1,
  g = 1,
  b = 1,
): number {
  SCRATCH_DIR.subVectors(pB, pA)
  const fullLen = SCRATCH_DIR.length()
  if (fullLen < 1e-4) return segIdx
  SCRATCH_DIR.divideScalar(fullLen)

  const trimA = Math.min(fullLen * 0.42, rA * 0.96)
  const trimB = Math.min(fullLen * 0.42, rB * 0.96)
  const span = fullLen - trimA - trimB
  if (span <= 0.025) return segIdx

  SCRATCH_A.copy(pA).addScaledVector(SCRATCH_DIR, trimA)
  SCRATCH_B.copy(pB).addScaledVector(SCRATCH_DIR, -trimB)

  const count = Math.max(1, dashes)
  const duty = 0.56
  let idx = segIdx
  for (let d = 0; d < count; d += 1) {
    if (idx >= maxSegs) break
    const t0 = d / count
    const t1 = Math.min(1, (d + duty) / count)
    const off = idx * 6
    posBuf[off] = SCRATCH_A.x + (SCRATCH_B.x - SCRATCH_A.x) * t0
    posBuf[off + 1] = SCRATCH_A.y + (SCRATCH_B.y - SCRATCH_A.y) * t0
    posBuf[off + 2] = SCRATCH_A.z + (SCRATCH_B.z - SCRATCH_A.z) * t0
    posBuf[off + 3] = SCRATCH_A.x + (SCRATCH_B.x - SCRATCH_A.x) * t1
    posBuf[off + 4] = SCRATCH_A.y + (SCRATCH_B.y - SCRATCH_A.y) * t1
    posBuf[off + 5] = SCRATCH_A.z + (SCRATCH_B.z - SCRATCH_A.z) * t1
    if (colBuf) {
      colBuf[off] = r
      colBuf[off + 1] = g
      colBuf[off + 2] = b
      colBuf[off + 3] = r
      colBuf[off + 4] = g
      colBuf[off + 5] = b
    }
    idx += 1
  }
  return idx
}

function addBondCylinder(
  parent: THREE.Group,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  geo: THREE.CylinderGeometry,
  mat: THREE.Material,
) {
  const dir = new THREE.Vector3().subVectors(p2, p1)
  const len = dir.length()
  if (len < 1e-5) return
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5)
  mesh.scale.set(radius, len, radius)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  parent.add(mesh)
}

interface SharedGeos {
  sphere: THREE.SphereGeometry
  cyl: THREE.CylinderGeometry
  ring: THREE.TorusGeometry
}

function buildMoleculeGroup(
  geomKind: MolecularGeometryKind,
  geos: SharedGeos,
  mats: {
    oxygen: THREE.Material
    hydrogen: THREE.Material
    carbon: THREE.Material
    nitrogen: THREE.Material
    iodine: THREE.Material
    bond: THREE.Material
  },
  scale = 1,
): MoleculeBuildResult {
  const g = new THREE.Group()
  const donors: LocalAtomAnchor[] = []
  const acceptors: LocalAtomAnchor[] = []
  const atoms: LocalAtomAnchor[] = []

  if (geomKind === 'water') {
    // O at (0,0,-0.07), H at (±0.22, 0, +0.15) so +Z faces H δ⁺ and -Z faces O δ⁻
    const oPos = new THREE.Vector3(0, 0, -0.07)
    const h1Pos = new THREE.Vector3(-0.22, 0, 0.15)
    const h2Pos = new THREE.Vector3(0.22, 0, 0.15)
    const o = new THREE.Mesh(geos.sphere, mats.oxygen)
    o.position.copy(oPos)
    o.scale.setScalar(0.16)
    const h1 = new THREE.Mesh(geos.sphere, mats.hydrogen)
    h1.position.copy(h1Pos)
    h1.scale.setScalar(0.105)
    const h2 = new THREE.Mesh(geos.sphere, mats.hydrogen)
    h2.position.copy(h2Pos)
    h2.scale.setScalar(0.105)
    g.add(o, h1, h2)
    addBondCylinder(g, oPos, h1Pos, 0.042, geos.cyl, mats.bond)
    addBondCylinder(g, oPos, h2Pos, 0.042, geos.cyl, mats.bond)

    const oAnchor = { pos: oPos, radius: 0.16 }
    const h1Anchor = { pos: h1Pos, radius: 0.105 }
    const h2Anchor = { pos: h2Pos, radius: 0.105 }
    acceptors.push(oAnchor)
    donors.push(h1Anchor, h2Anchor)
    atoms.push(oAnchor, h1Anchor, h2Anchor)
  } else if (geomKind === 'diatomic_i2') {
    const p1 = new THREE.Vector3(-0.26, 0, 0)
    const p2 = new THREE.Vector3(0.26, 0, 0)
    const a1 = new THREE.Mesh(geos.sphere, mats.iodine)
    a1.position.copy(p1)
    a1.scale.setScalar(0.26)
    const a2 = new THREE.Mesh(geos.sphere, mats.iodine)
    a2.position.copy(p2)
    a2.scale.setScalar(0.26)
    g.add(a1, a2)
    addBondCylinder(g, p1, p2, 0.06, geos.cyl, mats.bond)
    atoms.push({ pos: p1, radius: 0.26 }, { pos: p2, radius: 0.26 })
  } else if (geomKind === 'linear_co2') {
    const cPos = new THREE.Vector3(0, 0, 0)
    const o1Pos = new THREE.Vector3(-0.42, 0, 0)
    const o2Pos = new THREE.Vector3(0.42, 0, 0)
    const c = new THREE.Mesh(geos.sphere, mats.carbon)
    c.scale.setScalar(0.165)
    const o1 = new THREE.Mesh(geos.sphere, mats.oxygen)
    o1.position.copy(o1Pos)
    o1.scale.setScalar(0.155)
    const o2 = new THREE.Mesh(geos.sphere, mats.oxygen)
    o2.position.copy(o2Pos)
    o2.scale.setScalar(0.155)
    g.add(c, o1, o2)
    addBondCylinder(
      g,
      new THREE.Vector3(-0.42, 0.04, 0),
      new THREE.Vector3(0.42, 0.04, 0),
      0.032,
      geos.cyl,
      mats.bond,
    )
    addBondCylinder(
      g,
      new THREE.Vector3(-0.42, -0.04, 0),
      new THREE.Vector3(0.42, -0.04, 0),
      0.032,
      geos.cyl,
      mats.bond,
    )
    const o1A = { pos: o1Pos, radius: 0.155 }
    const o2A = { pos: o2Pos, radius: 0.155 }
    acceptors.push(o1A, o2A)
    atoms.push({ pos: cPos, radius: 0.165 }, o1A, o2A)
  } else if (geomKind === 'pyramidal_nh3') {
    const nPos = new THREE.Vector3(0, 0.12, 0)
    const n = new THREE.Mesh(geos.sphere, mats.nitrogen)
    n.position.copy(nPos)
    n.scale.setScalar(0.175)
    g.add(n)
    const nAnchor = { pos: nPos, radius: 0.175 }
    acceptors.push(nAnchor)
    atoms.push(nAnchor)
    for (let k = 0; k < 3; k += 1) {
      const ang = (k * 2 * Math.PI) / 3
      const hPos = new THREE.Vector3(Math.cos(ang) * 0.25, -0.1, Math.sin(ang) * 0.25)
      const h = new THREE.Mesh(geos.sphere, mats.hydrogen)
      h.position.copy(hPos)
      h.scale.setScalar(0.105)
      g.add(h)
      addBondCylinder(g, nPos, hPos, 0.04, geos.cyl, mats.bond)
      const hAnchor = { pos: hPos, radius: 0.105 }
      donors.push(hAnchor)
      atoms.push(hAnchor)
    }
  } else {
    // ring_glucose (compact 6-ring with projecting -OH groups)
    const ringPts: THREE.Vector3[] = []
    for (let k = 0; k < 6; k += 1) {
      const ang = (k * Math.PI) / 3
      const yAlt = k % 2 === 0 ? 0.05 : -0.05
      const p = new THREE.Vector3(Math.cos(ang) * 0.34, yAlt, Math.sin(ang) * 0.34)
      ringPts.push(p)
      const atom = new THREE.Mesh(geos.sphere, k === 0 ? mats.oxygen : mats.carbon)
      atom.position.copy(p)
      atom.scale.setScalar(0.125)
      g.add(atom)
      const anchor = { pos: p, radius: 0.125 }
      atoms.push(anchor)
      if (k === 0) acceptors.push(anchor)
    }
    for (let k = 0; k < 6; k += 1) {
      addBondCylinder(g, ringPts[k], ringPts[(k + 1) % 6], 0.036, geos.cyl, mats.bond)
    }
    for (const k of [1, 3, 5]) {
      const base = ringPts[k]
      const ohPos = base.clone().multiplyScalar(1.65)
      const hPos = ohPos.clone().add(new THREE.Vector3(0, 0.18, 0))
      const o = new THREE.Mesh(geos.sphere, mats.oxygen)
      o.position.copy(ohPos)
      o.scale.setScalar(0.115)
      const h = new THREE.Mesh(geos.sphere, mats.hydrogen)
      h.position.copy(hPos)
      h.scale.setScalar(0.085)
      g.add(o, h)
      addBondCylinder(g, base, ohPos, 0.034, geos.cyl, mats.bond)
      addBondCylinder(g, ohPos, hPos, 0.03, geos.cyl, mats.bond)
      const oA = { pos: ohPos, radius: 0.115 }
      const hA = { pos: hPos, radius: 0.085 }
      acceptors.push(oA)
      donors.push(hA)
      atoms.push(oA, hA)
    }
  }
  g.scale.setScalar(scale)
  return { group: g, donors, acceptors, atoms }
}

function buildCyclohexaneGroup(geos: SharedGeos, mat: THREE.Material): MoleculeBuildResult {
  const g = new THREE.Group()
  const ring = new THREE.Mesh(geos.ring, mat)
  ring.rotation.x = Math.PI / 2
  ring.scale.setScalar(0.28)
  g.add(ring)
  const atoms: LocalAtomAnchor[] = []
  for (let k = 0; k < 6; k += 1) {
    const ang = (k * Math.PI) / 3
    atoms.push({
      pos: new THREE.Vector3(Math.cos(ang) * 0.28, 0, Math.sin(ang) * 0.28),
      radius: 0.08,
    })
  }
  return { group: g, donors: [], acceptors: [], atoms }
}

function findClosestAtomPairWorld(
  objA: THREE.Object3D,
  anchorsA: LocalAtomAnchor[],
  scaleA: number,
  objB: THREE.Object3D,
  anchorsB: LocalAtomAnchor[],
  scaleB: number,
): { rA: number; rB: number; dist: number } {
  let bestDistSq = Infinity
  let rA = 0.1
  let rB = 0.1
  for (let i = 0; i < anchorsA.length; i += 1) {
    const a = anchorsA[i]
    SCRATCH_WORLD_A.copy(a.pos).applyMatrix4(objA.matrixWorld)
    for (let j = 0; j < anchorsB.length; j += 1) {
      const b = anchorsB[j]
      SCRATCH_WORLD_B.copy(b.pos).applyMatrix4(objB.matrixWorld)
      const dSq = SCRATCH_WORLD_A.distanceToSquared(SCRATCH_WORLD_B)
      if (dSq < bestDistSq) {
        bestDistSq = dSq
        SCRATCH_BEST_A.copy(SCRATCH_WORLD_A)
        SCRATCH_BEST_B.copy(SCRATCH_WORLD_B)
        rA = a.radius * scaleA
        rB = b.radius * scaleB
      }
    }
  }
  return { rA, rB, dist: Math.sqrt(bestDistSq) }
}

interface IonicLatticeSceneData {
  kind: 'ionic_cohesion'
  items: Array<{
    mesh: THREE.Mesh
    basePos: THREE.Vector3
    chargeSign: 1 | -1
    radius: number
    ix: number
    iy: number
    iz: number
  }>
  byGrid: Map<string, number>
  fixedPairs: Array<[number, number]>
  slipAttractPairs: Array<[number, number]>
  slipRepulsePairs: Array<[number, number]>
  maxMicroSegs: number
  linePositions: Float32Array
  lineColors: Float32Array
  lineGeo: THREE.BufferGeometry
  lineMat: THREE.LineBasicMaterial
  spacing: number
}

interface MolecularLatticeSceneData {
  kind: 'molecular_cohesion'
  items: Array<{
    group: THREE.Group
    donors: LocalAtomAnchor[]
    acceptors: LocalAtomAnchor[]
    atoms: LocalAtomAnchor[]
    scale: number
    basePos: THREE.Vector3
    baseQuat: THREE.Quaternion
    driftDir: THREE.Vector3
    spinAxis: THREE.Vector3
    phase: number
  }>
  pairs: Array<[number, number]>
  maxMicroSegs: number
  linePositions: Float32Array
  lineGeo: THREE.BufferGeometry
  lineMat: THREE.LineBasicMaterial
}

interface DissolutionSceneData {
  kind: 'dissolution'
  soluteUnits: Array<{
    obj: THREE.Object3D
    donors: LocalAtomAnchor[]
    acceptors: LocalAtomAnchor[]
    atoms: LocalAtomAnchor[]
    scale: number
    originPos: THREE.Vector3
    solvPos: THREE.Vector3
    dispersedPos: THREE.Vector3
    chargeSign: 1 | -1 | 0
    driftPhase: number
  }>
  solventUnits: Array<{
    obj: THREE.Object3D
    donors: LocalAtomAnchor[]
    acceptors: LocalAtomAnchor[]
    atoms: LocalAtomAnchor[]
    scale: number
    outerPos: THREE.Vector3
    approachPos: THREE.Vector3
    assignedUnitIdx: number
    shellOffsetDir: THREE.Vector3
    phase: number
  }>
  maxMicroSegs: number
  hydLinePositions: Float32Array
  hydLineGeo: THREE.BufferGeometry
  hydLineMat: THREE.LineBasicMaterial
  tintMat: THREE.MeshBasicMaterial
  canDissolve: boolean
  isIonic: boolean
}

type SceneBundle =
  | IonicLatticeSceneData
  | MolecularLatticeSceneData
  | DissolutionSceneData

function buildActiveSceneGroup(
  solid: SolidCohesionSpec,
  viewMode: 'cohesion' | 'dissolution',
  solventId: SolventId,
  geos: SharedGeos,
  rootGroup: THREE.Group,
): { bundle: SceneBundle; disposeMats: THREE.Material[]; disposeGeos: THREE.BufferGeometry[] } {
  const disposeMats: THREE.Material[] = []
  const disposeGeos: THREE.BufferGeometry[] = []
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposeMats.push(m)
    return m
  }
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposeGeos.push(g)
    return g
  }

  const mats = {
    oxygen: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        roughness: 0.25,
        metalness: 0.08,
        clearcoat: 0.4,
      }),
    ),
    hydrogen: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#f4f4f5',
        roughness: 0.28,
        metalness: 0.05,
        clearcoat: 0.35,
      }),
    ),
    carbon: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#52525b',
        roughness: 0.35,
        metalness: 0.15,
      }),
    ),
    nitrogen: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#3b82f6',
        roughness: 0.26,
        metalness: 0.1,
      }),
    ),
    iodine: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#7e22ce',
        roughness: 0.25,
        metalness: 0.22,
        clearcoat: 0.4,
      }),
    ),
    bond: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#d4d4d8',
        roughness: 0.4,
        metalness: 0.2,
      }),
    ),
    cyclohexane: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#71717a',
        roughness: 0.45,
        metalness: 0.15,
      }),
    ),
  }

  if (viewMode === 'cohesion' && solid.solidClass === 'ionic') {
    const cat = solid.cation ?? {
      formula: 'M⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#ab5cf2',
      radiusScale: 0.28,
    }
    const an = solid.anion ?? {
      formula: 'X⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#22c55e',
      radiusScale: 0.4,
    }
    const catMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: cat.colorHex,
        roughness: 0.22,
        metalness: 0.16,
        clearcoat: 0.4,
      }),
    )
    const anMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: an.colorHex,
        roughness: 0.22,
        metalness: 0.14,
        clearcoat: 0.4,
      }),
    )

    const spacing = 0.92
    const items: IonicLatticeSceneData['items'] = []
    const byGrid = new Map<string, number>()

    for (let ix = -1; ix <= 1; ix += 1) {
      for (let iy = -1; iy <= 1; iy += 1) {
        for (let iz = -1; iz <= 1; iz += 1) {
          const isCat = (ix + iy + iz + 6) % 2 === 0
          const radius = isCat ? cat.radiusScale : an.radiusScale
          const mesh = new THREE.Mesh(geos.sphere, isCat ? catMat : anMat)
          mesh.scale.setScalar(radius)
          const basePos = new THREE.Vector3(ix * spacing, iy * spacing, iz * spacing)
          mesh.position.copy(basePos)
          rootGroup.add(mesh)
          byGrid.set(`${ix},${iy},${iz}`, items.length)
          items.push({
            mesh,
            basePos,
            chargeSign: isCat ? 1 : -1,
            radius,
            ix,
            iy,
            iz,
          })
        }
      }
    }

    const fixedPairs: Array<[number, number]> = []
    const slipAttractPairs: Array<[number, number]> = []
    const slipRepulsePairs: Array<[number, number]> = []

    for (let i = 0; i < items.length; i += 1) {
      const a = items[i]
      const nx = byGrid.get(`${a.ix + 1},${a.iy},${a.iz}`)
      if (nx !== undefined) fixedPairs.push([i, nx])
      const nz = byGrid.get(`${a.ix},${a.iy},${a.iz + 1}`)
      if (nz !== undefined) fixedPairs.push([i, nz])

      if (a.iy === -1) {
        const ny = byGrid.get(`${a.ix},0,${a.iz}`)
        if (ny !== undefined) fixedPairs.push([i, ny])
      } else if (a.iy === 0) {
        const nSame = byGrid.get(`${a.ix},1,${a.iz}`)
        if (nSame !== undefined) slipAttractPairs.push([i, nSame])
        // When top layer (iy=1) shifts by +1 along x, (ix, 1, iz) moves above (ix+1, 0, iz)
        const topShifted = byGrid.get(`${a.ix - 1},1,${a.iz}`)
        if (topShifted !== undefined) slipRepulsePairs.push([i, topShifted])
      }
    }

    const maxMicroSegs = 420
    const linePositions = new Float32Array(maxMicroSegs * 2 * 3)
    const lineColors = new Float32Array(maxMicroSegs * 2 * 3)
    const lineGeo = trackGeo(new THREE.BufferGeometry())
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3))
    lineGeo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3))
    const lineMat = trackMat(
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
      }),
    )
    rootGroup.add(new THREE.LineSegments(lineGeo, lineMat))

    return {
      bundle: {
        kind: 'ionic_cohesion',
        items,
        byGrid,
        fixedPairs,
        slipAttractPairs,
        slipRepulsePairs,
        maxMicroSegs,
        linePositions,
        lineColors,
        lineGeo,
        lineMat,
        spacing,
      },
      disposeMats,
      disposeGeos,
    }
  }

  if (viewMode === 'cohesion' && solid.solidClass === 'molecular') {
    const geomKind = solid.molecularGeometry ?? 'water'
    const molScale = geomKind === 'ring_glucose' ? 1.15 : 1.35
    const step = 1.62
    const items: MolecularLatticeSceneData['items'] = []
    let idx = 0
    for (const ix of [-0.5, 0.5]) {
      for (const iy of [-0.5, 0.5]) {
        for (const iz of [-0.5, 0.5]) {
          const built = buildMoleculeGroup(geomKind, geos, mats, molScale)
          const basePos = new THREE.Vector3(ix * step, iy * step, iz * step)
          const q = new THREE.Quaternion().setFromEuler(
            new THREE.Euler(idx * 0.45, idx * 0.85, idx * 0.35),
          )
          built.group.position.copy(basePos)
          built.group.quaternion.copy(q)
          rootGroup.add(built.group)
          items.push({
            group: built.group,
            donors: built.donors,
            acceptors: built.acceptors,
            atoms: built.atoms,
            scale: molScale,
            basePos,
            baseQuat: q,
            driftDir: new THREE.Vector3(
              Math.sin(idx * 2.1),
              Math.cos(idx * 1.7),
              Math.sin(idx * 3.1 + 1),
            ).normalize(),
            spinAxis: new THREE.Vector3(
              Math.cos(idx * 1.3),
              Math.sin(idx * 2.4),
              Math.cos(idx * 0.7),
            ).normalize(),
            phase: idx * 0.8,
          })
          idx += 1
        }
      }
    }

    const pairs: Array<[number, number]> = []
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        if (items[i].basePos.distanceTo(items[j].basePos) < step * 1.15) {
          pairs.push([i, j])
        }
      }
    }

    const maxMicroSegs = 140
    const linePositions = new Float32Array(maxMicroSegs * 2 * 3)
    const lineGeo = trackGeo(new THREE.BufferGeometry())
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3))
    const lineColorHex =
      solid.dominantInteraction === 'hydrogen_bond' ? '#22d3ee' : '#fbbf24'
    const lineMat = trackMat(
      new THREE.LineBasicMaterial({
        color: lineColorHex,
        transparent: true,
        opacity: 0.82,
      }),
    )
    rootGroup.add(new THREE.LineSegments(lineGeo, lineMat))

    return {
      bundle: {
        kind: 'molecular_cohesion',
        items,
        pairs,
        maxMicroSegs,
        linePositions,
        lineGeo,
        lineMat,
      },
      disposeMats,
      disposeGeos,
    }
  }

  // Dissolution Mode
  const verdict = canDissolveInSolvent(solid, solventId)
  const isIonic = solid.solidClass === 'ionic'
  const soluteUnits: DissolutionSceneData['soluteUnits'] = []

  const coreStep = isIonic ? 0.72 : 1.05
  const ionHeroPos = [
    new THREE.Vector3(-1.35, 0.12, 0.55),
    new THREE.Vector3(1.35, -0.08, 0.55),
  ]

  if (isIonic) {
    const cat = solid.cation ?? {
      formula: 'M⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#ab5cf2',
      radiusScale: 0.28,
    }
    const an = solid.anion ?? {
      formula: 'X⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#22c55e',
      radiusScale: 0.4,
    }
    const catMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: cat.colorHex,
        roughness: 0.22,
        metalness: 0.16,
        clearcoat: 0.4,
      }),
    )
    const anMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: an.colorHex,
        roughness: 0.22,
        metalness: 0.14,
        clearcoat: 0.4,
      }),
    )

    const coords = [
      [-0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [-0.5, 0.5, -0.5],
      [0.5, 0.5, -0.5],
      [-0.5, -0.5, -0.5],
      [0.5, -0.5, -0.5],
    ]
    const otherTargets = [
      new THREE.Vector3(-2.4, 1.35, -0.9),
      new THREE.Vector3(2.35, 1.3, -1.0),
      new THREE.Vector3(-2.35, -1.3, -0.6),
      new THREE.Vector3(2.4, -1.35, -0.7),
      new THREE.Vector3(-0.25, 1.75, -1.4),
      new THREE.Vector3(0.25, -1.75, -1.3),
    ]

    for (let i = 0; i < coords.length; i += 1) {
      const [cx, cy, cz] = coords[i]
      const gridParity =
        (Math.round(cx + 0.5) + Math.round(cy + 0.5) + Math.round(cz + 0.5)) % 2
      const isCat = i === 0 ? true : i === 1 ? false : gridParity === 0
      const ionRadius = (isCat ? cat.radiusScale : an.radiusScale) * 0.92
      const mesh = new THREE.Mesh(geos.sphere, isCat ? catMat : anMat)
      mesh.scale.setScalar(ionRadius)
      const originPos = new THREE.Vector3(cx * coreStep, cy * coreStep, cz * coreStep)
      const solvPos = i < 2 ? ionHeroPos[i].clone() : otherTargets[i - 2].clone()
      const dispersedPos = solvPos.clone().multiplyScalar(i < 2 ? 1.15 : 1.25)
      mesh.position.copy(originPos)
      rootGroup.add(mesh)
      soluteUnits.push({
        obj: mesh,
        donors: [],
        acceptors: [],
        atoms: [{ pos: new THREE.Vector3(0, 0, 0), radius: 1 }],
        scale: ionRadius,
        originPos,
        solvPos,
        dispersedPos,
        chargeSign: isCat ? 1 : -1,
        driftPhase: i * 1.1,
      })
    }
  } else {
    const geomKind = solid.molecularGeometry ?? 'water'
    const molScale = 1.05
    const coords = [
      [-0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [-0.5, 0.5, -0.5],
      [0.5, 0.5, -0.5],
    ]
    const targets = [
      new THREE.Vector3(-1.35, 0.25, 0.5),
      new THREE.Vector3(1.35, -0.15, 0.5),
      new THREE.Vector3(-2.35, 1.3, -0.8),
      new THREE.Vector3(2.3, 1.25, -0.9),
      new THREE.Vector3(-2.1, -1.25, -0.7),
      new THREE.Vector3(2.2, -1.3, -0.75),
    ]
    for (let i = 0; i < coords.length; i += 1) {
      const [cx, cy, cz] = coords[i]
      const built = buildMoleculeGroup(geomKind, geos, mats, molScale)
      const originPos = new THREE.Vector3(cx * coreStep, cy * coreStep, cz * coreStep)
      const solvPos = targets[i].clone()
      const dispersedPos = solvPos.clone().multiplyScalar(1.22)
      built.group.position.copy(originPos)
      rootGroup.add(built.group)
      soluteUnits.push({
        obj: built.group,
        donors: built.donors,
        acceptors: built.acceptors,
        atoms: built.atoms,
        scale: molScale,
        originPos,
        solvPos,
        dispersedPos,
        chargeSign: 0,
        driftPhase: i * 0.9,
      })
    }
  }

  // 32 solvent molecules
  const tetDirs = [
    new THREE.Vector3(1, 1, 1).normalize(),
    new THREE.Vector3(-1, -1, 1).normalize(),
    new THREE.Vector3(-1, 1, -1).normalize(),
    new THREE.Vector3(1, -1, -1).normalize(),
  ]
  const solventUnits: DissolutionSceneData['solventUnits'] = []
  const SOLVENT_COUNT = 32
  const svScale = solventId === 'water' ? 0.85 : 1.0
  for (let i = 0; i < SOLVENT_COUNT; i += 1) {
    const built =
      solventId === 'water'
        ? buildMoleculeGroup('water', geos, mats, svScale)
        : buildCyclohexaneGroup(geos, mats.cyclohexane)
    const theta = (i * 2.39996) % (Math.PI * 2)
    const phi = Math.acos(1 - (2 * (i + 0.5)) / SOLVENT_COUNT)
    const outerR = 3.1 + (i % 3) * 0.45
    const outerPos = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta) * outerR,
      Math.cos(phi) * outerR * 0.78,
      Math.sin(phi) * Math.sin(theta) * outerR,
    )
    const assignedUnitIdx = Math.floor(i / 4) % soluteUnits.length
    const dir = tetDirs[i % 4].clone()
    const approachPos = soluteUnits[assignedUnitIdx].originPos
      .clone()
      .addScaledVector(dir, 1.35)
    built.group.position.copy(outerPos)
    rootGroup.add(built.group)
    solventUnits.push({
      obj: built.group,
      donors: built.donors,
      acceptors: built.acceptors,
      atoms: built.atoms,
      scale: svScale,
      outerPos,
      approachPos,
      assignedUnitIdx,
      shellOffsetDir: dir,
      phase: i * 0.47,
    })
  }

  const maxMicroSegs = 280
  const hydLinePositions = new Float32Array(maxMicroSegs * 2 * 3)
  const hydLineGeo = trackGeo(new THREE.BufferGeometry())
  hydLineGeo.setAttribute('position', new THREE.BufferAttribute(hydLinePositions, 3))
  const hydLineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0,
    }),
  )
  rootGroup.add(new THREE.LineSegments(hydLineGeo, hydLineMat))

  const solHex =
    solventId === 'water'
      ? (solid.waterSolutionColorHex ?? '#bae6fd')
      : (solid.cyclohexaneSolutionColorHex ?? '#e4e4e7')
  const tintGeo = trackGeo(new THREE.SphereGeometry(4.2, 24, 24))
  const tintMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: solHex,
      transparent: true,
      opacity: 0,
      side: THREE.BackSide,
      depthWrite: false,
    }),
  )
  rootGroup.add(new THREE.Mesh(tintGeo, tintMat))

  return {
    bundle: {
      kind: 'dissolution',
      soluteUnits,
      solventUnits,
      maxMicroSegs,
      hydLinePositions,
      hydLineGeo,
      hydLineMat,
      tintMat,
      canDissolve: verdict.dissolves,
      isIonic,
    },
    disposeMats,
    disposeGeos,
  }
}

export function Cohesion3DStage({
  solid,
  viewMode,
  solventId,
  shearAmount,
  temperatureC,
  showInteractions,
  dissolutionProgress,
  cameraFocus,
  autoRotate,
  resetSignal,
  active,
  className,
}: Cohesion3DStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const liveRef = useRef<LiveCohesionState>({
    solid,
    viewMode,
    solventId,
    shearAmount,
    temperatureC,
    showInteractions,
    dissolutionProgress,
    autoRotate,
    active,
  })
  useEffect(() => {
    liveRef.current = {
      solid,
      viewMode,
      solventId,
      shearAmount,
      temperatureC,
      showInteractions,
      dissolutionProgress,
      autoRotate,
      active,
    }
  }, [
    solid,
    viewMode,
    solventId,
    shearAmount,
    temperatureC,
    showInteractions,
    dissolutionProgress,
    autoRotate,
    active,
  ])

  const rootGroupRef = useRef<THREE.Group | null>(null)
  const sharedGeosRef = useRef<SharedGeos | null>(null)
  const sceneBundleRef = useRef<{
    bundle: SceneBundle
    disposeMats: THREE.Material[]
    disposeGeos: THREE.BufferGeometry[]
  } | null>(null)

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const cameraLerpRef = useRef<{
    active: boolean
    targetPos: THREE.Vector3
    targetLook: THREE.Vector3
  }>({
    active: false,
    targetPos: new THREE.Vector3(3.8, 2.5, 5.4),
    targetLook: new THREE.Vector3(0, 0, 0),
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0c0d11')

    const w0 = Math.max(200, container.clientWidth)
    const h0 = Math.max(200, container.clientHeight)
    const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 80)
    camera.position.set(3.8, 2.5, 5.4)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(w0, h0, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 2.0
    controls.maxDistance = 12.5
    controls.autoRotateSpeed = 1.1
    controls.update()
    controlsRef.current = controls

    const stopLerp = () => {
      cameraLerpRef.current.active = false
    }
    controls.addEventListener('start', stopLerp)

    scene.add(new THREE.AmbientLight('#f4f4f5', 1.2))
    const key = new THREE.DirectionalLight('#ffffff', 1.8)
    key.position.set(4.5, 6.5, 5.5)
    scene.add(key)
    const fill = new THREE.DirectionalLight('#bae6fd', 0.75)
    fill.position.set(-5.0, 2.5, 4.0)
    scene.add(fill)
    const rim = new THREE.DirectionalLight('#e4e4e7', 0.5)
    rim.position.set(0, -3.5, -5.0)
    scene.add(rim)

    const sharedGeos: SharedGeos = {
      sphere: new THREE.SphereGeometry(1, 24, 24),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
      ring: new THREE.TorusGeometry(1, 0.24, 10, 6),
    }
    sharedGeosRef.current = sharedGeos

    const rootGroup = new THREE.Group()
    scene.add(rootGroup)
    rootGroupRef.current = rootGroup

    const p1 = new THREE.Vector3()
    const p2 = new THREE.Vector3()
    const lookScratch = new THREE.Vector3()
    const qScratch = new THREE.Quaternion()
    let simTime = 0
    let lastTime = performance.now()
    let rafId = 0

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      simTime += dt

      const st = liveRef.current
      if (!st.active || container.clientWidth < 2 || container.clientHeight < 2) return

      if (cameraLerpRef.current.active) {
        const k = Math.min(1, dt * 6.5)
        camera.position.lerp(cameraLerpRef.current.targetPos, k)
        controls.target.lerp(cameraLerpRef.current.targetLook, k)
        if (camera.position.distanceToSquared(cameraLerpRef.current.targetPos) < 1e-4) {
          camera.position.copy(cameraLerpRef.current.targetPos)
          controls.target.copy(cameraLerpRef.current.targetLook)
          cameraLerpRef.current.active = false
        }
      }

      controls.autoRotate = st.autoRotate
      controls.update()

      const built = sceneBundleRef.current
      if (!built) {
        renderer.render(scene, camera)
        return
      }
      const bundle = built.bundle

      if (bundle.kind === 'ionic_cohesion') {
        const shear = st.shearAmount
        const shiftX = shear * bundle.spacing
        const liftY = shear > 0.45 ? smoothstep(0.45, 1.0, shear) * 0.72 : 0
        for (const item of bundle.items) {
          const isTop = item.iy >= 1
          item.mesh.position.set(
            item.basePos.x + (isTop ? shiftX : 0),
            item.basePos.y +
              (isTop ? liftY : 0) +
              Math.sin(simTime * 3 + item.basePos.x) * 0.012,
            item.basePos.z,
          )
        }

        bundle.lineMat.opacity = st.showInteractions ? 0.88 : 0
        if (st.showInteractions) {
          let segIdx = 0
          for (const [ia, ib] of bundle.fixedPairs) {
            const a = bundle.items[ia]
            const b = bundle.items[ib]
            segIdx = writeDashedSegment(
              bundle.linePositions,
              bundle.lineColors,
              segIdx,
              bundle.maxMicroSegs,
              a.mesh.position,
              b.mesh.position,
              a.radius,
              b.radius,
              3,
              0.22,
              0.74,
              0.97,
            )
          }

          if (shear < 0.52) {
            for (const [ia, ib] of bundle.slipAttractPairs) {
              const a = bundle.items[ia]
              const b = bundle.items[ib]
              segIdx = writeDashedSegment(
                bundle.linePositions,
                bundle.lineColors,
                segIdx,
                bundle.maxMicroSegs,
                a.mesh.position,
                b.mesh.position,
                a.radius,
                b.radius,
                3,
                0.22,
                0.74,
                0.97,
              )
            }
          }

          if (shear >= 0.32) {
            for (const [ia, ib] of bundle.slipRepulsePairs) {
              const a = bundle.items[ia]
              const b = bundle.items[ib]
              segIdx = writeDashedSegment(
                bundle.linePositions,
                bundle.lineColors,
                segIdx,
                bundle.maxMicroSegs,
                a.mesh.position,
                b.mesh.position,
                a.radius,
                b.radius,
                4,
                0.94,
                0.27,
                0.27,
              )
            }
          }

          bundle.lineGeo.setDrawRange(0, segIdx * 2)
          ;(bundle.lineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true
          ;(bundle.lineGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true
        }
      } else if (bundle.kind === 'molecular_cohesion') {
        const tf = st.solid.meltingPointC
        const melt = smoothstep(tf - 4, tf + 28, st.temperatureC)
        const vibAmp = 0.02 + smoothstep(tf - 60, tf, st.temperatureC) * 0.055

        for (const item of bundle.items) {
          const drift = melt * (0.45 + 0.32 * Math.sin(simTime * 1.1 + item.phase))
          item.group.position.set(
            item.basePos.x +
              item.driftDir.x * drift +
              Math.sin(simTime * 5 + item.phase) * vibAmp,
            item.basePos.y +
              item.driftDir.y * drift +
              Math.cos(simTime * 4.4 + item.phase) * vibAmp,
            item.basePos.z +
              item.driftDir.z * drift +
              Math.sin(simTime * 4.8 + item.phase * 1.3) * vibAmp,
          )
          qScratch.setFromAxisAngle(item.spinAxis, melt * simTime * 1.35)
          item.group.quaternion.copy(item.baseQuat).premultiply(qScratch)
          item.group.updateMatrixWorld()
        }

        const interOpacity = st.showInteractions ? Math.max(0, 0.85 * (1 - melt)) : 0
        bundle.lineMat.opacity = interOpacity
        if (interOpacity > 0.01) {
          let segIdx = 0
          const useHBond = st.solid.dominantInteraction === 'hydrogen_bond'
          for (const [ia, ib] of bundle.pairs) {
            const molA = bundle.items[ia]
            const molB = bundle.items[ib]

            if (useHBond && molA.donors.length > 0 && molB.acceptors.length > 0) {
              // Pick shortest real H-donor <-> O/N-acceptor distance (either direction)
              const ab = findClosestAtomPairWorld(
                molA.group,
                molA.donors,
                molA.scale,
                molB.group,
                molB.acceptors,
                molB.scale,
              )
              const pAB1 = SCRATCH_BEST_A.clone()
              const pAB2 = SCRATCH_BEST_B.clone()
              const ba = findClosestAtomPairWorld(
                molB.group,
                molB.donors,
                molB.scale,
                molA.group,
                molA.acceptors,
                molA.scale,
              )
              if (ab.dist <= ba.dist) {
                segIdx = writeDashedSegment(
                  bundle.linePositions,
                  null,
                  segIdx,
                  bundle.maxMicroSegs,
                  pAB1,
                  pAB2,
                  ab.rA,
                  ab.rB,
                  5,
                )
              } else {
                segIdx = writeDashedSegment(
                  bundle.linePositions,
                  null,
                  segIdx,
                  bundle.maxMicroSegs,
                  SCRATCH_BEST_A,
                  SCRATCH_BEST_B,
                  ba.rA,
                  ba.rB,
                  5,
                )
              }
            } else {
              const pair = findClosestAtomPairWorld(
                molA.group,
                molA.atoms,
                molA.scale,
                molB.group,
                molB.atoms,
                molB.scale,
              )
              segIdx = writeDashedSegment(
                bundle.linePositions,
                null,
                segIdx,
                bundle.maxMicroSegs,
                SCRATCH_BEST_A,
                SCRATCH_BEST_B,
                pair.rA,
                pair.rB,
                5,
              )
            }
          }
          bundle.lineGeo.setDrawRange(0, segIdx * 2)
          ;(bundle.lineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true
        }
      } else {
        // Dissolution animation
        const prog = st.dissolutionProgress
        const can = bundle.canDissolve
        const tDissoc = can ? smoothstep(0.0, 0.34, prog) : 0
        const tSolv = can ? smoothstep(0.32, 0.68, prog) : 0
        const tDisp = can ? smoothstep(0.66, 1.0, prog) : 0

        for (let i = 0; i < bundle.soluteUnits.length; i += 1) {
          const u = bundle.soluteUnits[i]
          if (!can) {
            u.obj.position.set(
              u.originPos.x + Math.sin(simTime * 4 + u.driftPhase) * 0.018,
              u.originPos.y + Math.cos(simTime * 4.3 + u.driftPhase) * 0.018,
              u.originPos.z,
            )
            u.obj.updateMatrixWorld()
            continue
          }

          p1.copy(u.originPos).lerp(u.solvPos, tDissoc * 0.25)
          p1.lerp(u.solvPos, tSolv)
          p1.lerp(u.dispersedPos, tDisp)
          const brownian = tDisp * 0.14 + tDissoc * 0.03
          u.obj.position.set(
            p1.x + Math.sin(simTime * 1.4 + u.driftPhase) * brownian,
            p1.y + Math.cos(simTime * 1.2 + u.driftPhase * 1.3) * brownian,
            p1.z + Math.sin(simTime * 1.1 + u.driftPhase * 0.7) * brownian,
          )
          u.obj.updateMatrixWorld()
        }

        const hydOpacity = can && st.showInteractions && tSolv > 0.1 ? tSolv * 0.8 : 0
        bundle.hydLineMat.opacity = hydOpacity
        bundle.tintMat.opacity = can ? tDisp * 0.16 : 0

        let hydSegIdx = 0
        for (let i = 0; i < bundle.solventUnits.length; i += 1) {
          const sv = bundle.solventUnits[i]
          const host = bundle.soluteUnits[sv.assignedUnitIdx]
          const hostPos = host.obj.position

          if (!can) {
            sv.obj.position.set(
              sv.outerPos.x + Math.sin(simTime * 0.9 + sv.phase) * 0.3,
              sv.outerPos.y + Math.cos(simTime * 0.8 + sv.phase) * 0.25,
              sv.outerPos.z + Math.sin(simTime * 0.7 + sv.phase) * 0.25,
            )
            sv.obj.rotation.set(simTime * 0.3 + sv.phase, sv.phase, 0)
            continue
          }

          const shellR = bundle.isIonic ? 0.78 : 0.96
          p2.copy(hostPos).addScaledVector(sv.shellOffsetDir, shellR)

          sv.obj.position.copy(sv.outerPos).lerp(sv.approachPos, tDissoc)
          sv.obj.position.lerp(p2, tSolv)

          if (st.solventId === 'water' && host.chargeSign !== 0 && tSolv > 0.15) {
            if (host.chargeSign < 0) {
              sv.obj.lookAt(hostPos)
            } else {
              lookScratch.copy(sv.obj.position).multiplyScalar(2).sub(hostPos)
              sv.obj.lookAt(lookScratch)
            }
          } else {
            sv.obj.rotation.set(simTime * 0.4 + sv.phase, sv.phase * 1.3, 0)
          }
          sv.obj.updateMatrixWorld()

          if (hydOpacity > 0.01) {
            if (bundle.isIonic && st.solventId === 'water') {
              if (host.chargeSign > 0 && sv.acceptors.length > 0) {
                // Cation (+) <-> Oxygen (-Z atom) of water
                const ox = sv.acceptors[0]
                SCRATCH_WORLD_B.copy(ox.pos).applyMatrix4(sv.obj.matrixWorld)
                hydSegIdx = writeDashedSegment(
                  bundle.hydLinePositions,
                  null,
                  hydSegIdx,
                  bundle.maxMicroSegs,
                  hostPos,
                  SCRATCH_WORLD_B,
                  host.scale,
                  ox.radius * sv.scale,
                  4,
                )
              } else if (host.chargeSign < 0 && sv.donors.length > 0) {
                // Anion (-) <-> Hydrogen(s) (+Z atoms) of water
                for (const hAtom of sv.donors) {
                  SCRATCH_WORLD_B.copy(hAtom.pos).applyMatrix4(sv.obj.matrixWorld)
                  hydSegIdx = writeDashedSegment(
                    bundle.hydLinePositions,
                    null,
                    hydSegIdx,
                    bundle.maxMicroSegs,
                    hostPos,
                    SCRATCH_WORLD_B,
                    host.scale,
                    hAtom.radius * sv.scale,
                    3,
                  )
                }
              }
            } else {
              // Molecular solute <-> solvent (exact closest real atoms)
              const hostAnchors =
                st.solventId === 'water' && host.acceptors.length > 0
                  ? [...host.acceptors, ...host.donors]
                  : host.atoms
              const svAnchors =
                st.solventId === 'water' && sv.acceptors.length > 0
                  ? [...sv.acceptors, ...sv.donors]
                  : sv.atoms
              if (hostAnchors.length > 0 && svAnchors.length > 0) {
                const pair = findClosestAtomPairWorld(
                  host.obj,
                  hostAnchors,
                  host.scale,
                  sv.obj,
                  svAnchors,
                  sv.scale,
                )
                hydSegIdx = writeDashedSegment(
                  bundle.hydLinePositions,
                  null,
                  hydSegIdx,
                  bundle.maxMicroSegs,
                  SCRATCH_BEST_A,
                  SCRATCH_BEST_B,
                  pair.rA,
                  pair.rB,
                  4,
                )
              }
            }
          }
        }

        if (hydOpacity > 0.01) {
          bundle.hydLineGeo.setDrawRange(0, hydSegIdx * 2)
          ;(bundle.hydLineGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true
        }
      }

      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(animate)

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth
      const h = container.clientHeight
      if (w < 2 || h < 2) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    ro.observe(container)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.removeEventListener('start', stopLerp)
      controls.dispose()
      if (sceneBundleRef.current) {
        for (const m of sceneBundleRef.current.disposeMats) m.dispose()
        for (const g of sceneBundleRef.current.disposeGeos) g.dispose()
        sceneBundleRef.current = null
      }
      sharedGeos.sphere.dispose()
      sharedGeos.cyl.dispose()
      sharedGeos.ring.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
      sharedGeosRef.current = null
      rootGroupRef.current = null
      cameraRef.current = null
      controlsRef.current = null
    }
  }, [])

  // Rebuild scene graph when solid, mode, or solvent changes
  useEffect(() => {
    const root = rootGroupRef.current
    const geos = sharedGeosRef.current
    if (!root || !geos) return

    while (root.children.length > 0) {
      root.remove(root.children[0])
    }
    if (sceneBundleRef.current) {
      for (const m of sceneBundleRef.current.disposeMats) m.dispose()
      for (const g of sceneBundleRef.current.disposeGeos) g.dispose()
      sceneBundleRef.current = null
    }

    sceneBundleRef.current = buildActiveSceneGroup(solid, viewMode, solventId, geos, root)
  }, [solid, viewMode, solventId])

  // Smooth camera preset focus
  useEffect(() => {
    if (viewMode === 'dissolution' && cameraFocus === 'solvation') {
      cameraLerpRef.current.targetPos.set(0, 0.55, 3.85)
      cameraLerpRef.current.targetLook.set(0, 0.02, 0.55)
    } else if (viewMode === 'dissolution') {
      cameraLerpRef.current.targetPos.set(0, 1.75, 6.2)
      cameraLerpRef.current.targetLook.set(0, 0, 0)
    } else {
      cameraLerpRef.current.targetPos.set(3.8, 2.4, 5.2)
      cameraLerpRef.current.targetLook.set(0, 0, 0)
    }
    cameraLerpRef.current.active = true
  }, [cameraFocus, viewMode, resetSignal])

  return (
    <div
      ref={containerRef}
      aria-label={`Visualisation 3D : ${solid.nameFr}`}
      className={cn(
        'relative h-full w-full select-none overflow-hidden cursor-grab active:cursor-grabbing',
        className,
      )}
    />
  )
}
