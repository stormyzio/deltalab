import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  type CohesionMaterials,
  type CohesionPickMeta,
  DashRodPool,
  DotBondPool,
  type LocalAtomAnchor,
  type SharedGeos,
  type UnitBuildResult,
  buildIonGroup,
  buildMoleculeGroup,
  buildSolventGroup,
  createCohesionMaterials,
  findClosestAtomPairWorld,
} from '@/lib/cohesion-3d-builders'
import {
  COHESION_SOLVENT_BY_ID,
  type SolidCohesionSpec,
  type SolventId,
  canDissolveInSolvent,
} from '@/lib/solid-cohesion'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChemText } from '@/components/ui/chem-text'

export type CohesionCameraFocus = 'overview' | 'solvation'

export interface Cohesion3DStageProps {
  solid: SolidCohesionSpec
  viewMode: 'cohesion' | 'dissolution'
  solventId: SolventId
  shearAmount: number
  temperatureC: number
  showInteractions: boolean
  showContextualLabels?: boolean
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
  hoveredUnitId: string | null
  pinnedUnitId: string | null
}

interface IonicLatticeSceneData {
  kind: 'ionic_cohesion'
  items: Array<{
    unitId: string
    group: THREE.Group
    basePos: THREE.Vector3
    chargeSign: 1 | -1
    radius: number
    formula: string
    ix: number
    iy: number
    iz: number
  }>
  byGrid: Map<string, number>
  fixedPairs: Array<[number, number]>
  slipAttractPairs: Array<[number, number]>
  slipRepulsePairs: Array<[number, number]>
  repulseAnchorPair: [number, number] | null
  dashPool: DashRodPool
  pickables: THREE.Mesh[]
  spacing: number
}

interface MolecularLatticeSceneData {
  kind: 'molecular_cohesion'
  items: Array<{
    unitId: string
    group: THREE.Group
    donors: LocalAtomAnchor[]
    acceptors: LocalAtomAnchor[]
    apolarAtoms: LocalAtomAnchor[]
    atoms: LocalAtomAnchor[]
    scale: number
    basePos: THREE.Vector3
    baseQuat: THREE.Quaternion
    driftDir: THREE.Vector3
    spinAxis: THREE.Vector3
    phase: number
  }>
  pairs: Array<[number, number]>
  dotPool: DotBondPool
  pickables: THREE.Mesh[]
}

interface DissolutionSceneData {
  kind: 'dissolution'
  soluteUnits: Array<{
    unitId: string
    obj: THREE.Group
    donors: LocalAtomAnchor[]
    acceptors: LocalAtomAnchor[]
    apolarAtoms: LocalAtomAnchor[]
    atoms: LocalAtomAnchor[]
    scale: number
    effectiveRadius: number
    originPos: THREE.Vector3
    solvPos: THREE.Vector3
    dispersedPos: THREE.Vector3
    chargeSign: 1 | -1 | 0
    formula: string
    driftPhase: number
    stagger: number
  }>
  corePairs: Array<[number, number]>
  solventUnits: Array<{
    unitId: string
    obj: THREE.Group
    donors: LocalAtomAnchor[]
    acceptors: LocalAtomAnchor[]
    apolarAtoms: LocalAtomAnchor[]
    atoms: LocalAtomAnchor[]
    scale: number
    effectiveRadius: number
    outerPos: THREE.Vector3
    approachPos: THREE.Vector3
    assignedUnitIdx: number
    shellOffsetDir: THREE.Vector3
    shellRadius: number
    phase: number
    isHeroFront: boolean
  }>
  dashPool: DashRodPool
  dotPool: DotBondPool
  pickables: THREE.Mesh[]
  tintMat: THREE.MeshBasicMaterial
  canDissolve: boolean
  isIonic: boolean
}

type SceneBundle =
  | IonicLatticeSceneData
  | MolecularLatticeSceneData
  | DissolutionSceneData

interface CalloutAnchorState {
  worldPos: THREE.Vector3
  visible: boolean
  text?: string
}

interface CalloutDescriptor {
  anchorKey: string
  fallbackText: string
  accentHex?: string
  variant: 'entity' | 'bond'
}

const SCRATCH_WORLD_A = new THREE.Vector3()
const SCRATCH_WORLD_B = new THREE.Vector3()
const SCRATCH_MID = new THREE.Vector3()
const SCRATCH_PROJ = new THREE.Vector3()
const SCRATCH_QUAT_SOLV = new THREE.Quaternion()
const SCRATCH_DUMMY_OBJ = new THREE.Object3D()

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function buildRotatedTetraDirs(): THREE.Vector3[] {
  const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.28, 0.55, 0.16))
  return [
    new THREE.Vector3(1, 0.72, 0.75).applyQuaternion(rot).normalize(),
    new THREE.Vector3(-1, 0.72, -0.75).applyQuaternion(rot).normalize(),
    new THREE.Vector3(-0.75, -0.82, 0.85).applyQuaternion(rot).normalize(),
    new THREE.Vector3(0.75, -0.82, -0.85).applyQuaternion(rot).normalize(),
  ]
}

const HERO_TETRA_DIRS = buildRotatedTetraDirs()
const BG_PAIR_DIRS = [
  new THREE.Vector3(0.85, 0.55, 0.45).normalize(),
  new THREE.Vector3(-0.85, -0.45, 0.45).normalize(),
]

function buildActiveSceneGroup(
  solid: SolidCohesionSpec,
  viewMode: 'cohesion' | 'dissolution',
  solventId: SolventId,
  geos: SharedGeos,
  rootGroup: THREE.Group,
): {
  bundle: SceneBundle
  disposeMats: THREE.Material[]
  disposeGeos: THREE.BufferGeometry[]
} {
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

  const mats: CohesionMaterials = createCohesionMaterials(trackMat)
  const pickables: THREE.Mesh[] = []

  if (viewMode === 'cohesion' && solid.solidClass === 'ionic') {
    const cat = solid.cation ?? {
      formula: 'M⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#ab5cf2',
      radiusScale: 0.28,
      geometry: 'sphere' as const,
    }
    const an = solid.anion ?? {
      formula: 'X⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#22c55e',
      radiusScale: 0.4,
      geometry: 'sphere' as const,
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

    const hasPolyatomic =
      (cat.geometry && cat.geometry !== 'sphere') ||
      (an.geometry && an.geometry !== 'sphere')
    const spacing = hasPolyatomic ? 1.14 : 1.02
    const items: IonicLatticeSceneData['items'] = []
    const byGrid = new Map<string, number>()

    // 3x2x2 open double layer (12 ions): bottom layer (iy=0) fixed, top layer (iy=1) slides
    for (let ix = -1; ix <= 1; ix += 1) {
      for (const iy of [0, 1]) {
        for (let iz = 0; iz <= 1; iz += 1) {
          const isCat = (ix + iy + iz + 6) % 2 === 0
          const ion = isCat ? cat : an
          const idx = items.length
          const unitId = `lattice-${idx}`
          const built = buildIonGroup(ion, isCat ? catMat : anMat, geos, mats, {
            unitId,
            unitKind: 'solute',
            unitIdx: idx,
            entityTitleFr: `${isCat ? 'Cation' : 'Anion'} ${ion.formula} (${solid.nameFr})`,
            atomRoleFr: isCat
              ? 'Cation attiré par les anions voisins (force de Coulomb)'
              : 'Anion entouré de cations dans la maille cristalline',
            scale: 1,
          })
          const basePos = new THREE.Vector3(
            ix * spacing,
            (iy - 0.5) * spacing,
            (iz - 0.5) * spacing,
          )
          built.group.position.copy(basePos)
          built.group.rotation.set(idx * 0.25, idx * 0.4, 0)
          rootGroup.add(built.group)
          pickables.push(...built.pickables)
          byGrid.set(`${ix},${iy},${iz}`, idx)
          items.push({
            unitId,
            group: built.group,
            basePos,
            chargeSign: isCat ? 1 : -1,
            radius: built.effectiveRadius,
            formula: ion.formula,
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
    let repulseAnchorPair: [number, number] | null = null

    for (let i = 0; i < items.length; i += 1) {
      const a = items[i]
      const nx = byGrid.get(`${a.ix + 1},${a.iy},${a.iz}`)
      if (nx !== undefined) fixedPairs.push([i, nx])
      const nz = byGrid.get(`${a.ix},${a.iy},${a.iz + 1}`)
      if (nz !== undefined) fixedPairs.push([i, nz])

      if (a.iy === 0) {
        const nSame = byGrid.get(`${a.ix},1,${a.iz}`)
        if (nSame !== undefined) slipAttractPairs.push([i, nSame])
        const topShifted = byGrid.get(`${a.ix - 1},1,${a.iz}`)
        if (topShifted !== undefined) {
          slipRepulsePairs.push([i, topShifted])
          if (a.iz === 1 && a.ix === 0) {
            repulseAnchorPair = [i, topShifted]
          }
        }
      }
    }

    const dashPool = new DashRodPool(geos.cyl, 600, trackMat)
    rootGroup.add(dashPool.mesh)

    return {
      bundle: {
        kind: 'ionic_cohesion',
        items,
        byGrid,
        fixedPairs,
        slipAttractPairs,
        slipRepulsePairs,
        repulseAnchorPair,
        dashPool,
        pickables,
        spacing,
      },
      disposeMats,
      disposeGeos,
    }
  }

  if (viewMode === 'cohesion' && solid.solidClass === 'molecular') {
    const geomKind = solid.molecularGeometry ?? 'water'
    const isLargeMol =
      geomKind === 'ring_glucose' ||
      geomKind === 'ring_naphthalene' ||
      geomKind === 'benzoic_acid' ||
      geomKind === 'crown_s8'
    const molScale = isLargeMol ? 1.15 : 1.35
    const tetRadius = isLargeMol ? 1.34 : 1.18
    const tetCoords = [
      new THREE.Vector3(1, 0.85, 0.9).normalize(),
      new THREE.Vector3(-1, -0.85, 0.9).normalize(),
      new THREE.Vector3(-1, 0.85, -0.9).normalize(),
      new THREE.Vector3(1, -0.85, -0.9).normalize(),
    ]
    const items: MolecularLatticeSceneData['items'] = []

    for (let idx = 0; idx < tetCoords.length; idx += 1) {
      const unitId = `mol-${idx}`
      const built = buildMoleculeGroup(geomKind, geos, mats, {
        unitId,
        unitKind: 'solute',
        unitIdx: idx,
        entityTitleFr: `${solid.nameFr} (${solid.displayFormula})`,
        scale: molScale,
      })
      const basePos = tetCoords[idx].clone().multiplyScalar(tetRadius)
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          ((idx % 2) - 0.5) * 0.42,
          ((idx % 4) - 1.5) * 0.55,
          ((idx % 3) - 1) * 0.25,
        ),
      )
      built.group.position.copy(basePos)
      built.group.quaternion.copy(q)
      rootGroup.add(built.group)
      pickables.push(...built.pickables)
      items.push({
        unitId,
        group: built.group,
        donors: built.donors,
        acceptors: built.acceptors,
        apolarAtoms: built.apolarAtoms,
        atoms: built.atoms,
        scale: molScale,
        basePos,
        baseQuat: q,
        driftDir: tetCoords[idx].clone().normalize(),
        spinAxis: new THREE.Vector3(
          Math.cos(idx * 1.3),
          Math.sin(idx * 2.4),
          Math.cos(idx * 0.7),
        ).normalize(),
        phase: idx * 0.9,
      })
    }

    const pairs: Array<[number, number]> = []
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        pairs.push([i, j])
      }
    }

    const dotPool = new DotBondPool(geos.sphere, 240, trackMat)
    rootGroup.add(dotPool.mesh)

    return {
      bundle: {
        kind: 'molecular_cohesion',
        items,
        pairs,
        dotPool,
        pickables,
      },
      disposeMats,
      disposeGeos,
    }
  }

  // Dissolution Mode
  const verdict = canDissolveInSolvent(solid, solventId)
  const isIonic = solid.solidClass === 'ionic'
  const soluteUnits: DissolutionSceneData['soluteUnits'] = []

  const coreStep = isIonic ? 0.86 : 1.18
  const heroTargets = [
    new THREE.Vector3(-1.68, 0.08, 0.48),
    new THREE.Vector3(1.68, -0.06, 0.48),
  ]

  if (isIonic) {
    const cat = solid.cation ?? {
      formula: 'M⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#ab5cf2',
      radiusScale: 0.28,
      geometry: 'sphere' as const,
    }
    const an = solid.anion ?? {
      formula: 'X⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#22c55e',
      radiusScale: 0.4,
      geometry: 'sphere' as const,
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

    // 4 clean ions: 2 foreground heroes + 2 calm background ions
    const coords = [
      [-0.5, 0.5, 0.28],
      [0.5, 0.5, 0.28],
      [-0.5, -0.5, -0.28],
      [0.5, -0.5, -0.28],
    ]
    const otherTargets = [
      new THREE.Vector3(-1.05, 1.55, -1.55),
      new THREE.Vector3(1.05, -1.55, -1.55),
    ]
    const ionPolarities = [true, false, false, true]

    for (let i = 0; i < coords.length; i += 1) {
      const [cx, cy, cz] = coords[i]
      const isCat = ionPolarities[i]
      const ion = isCat ? cat : an
      const unitId = `solute-${i}`
      const ionScale = 0.96
      const built: UnitBuildResult = buildIonGroup(
        ion,
        isCat ? catMat : anMat,
        geos,
        mats,
        {
          unitId,
          unitKind: 'solute',
          unitIdx: i,
          entityTitleFr: `${isCat ? 'Cation' : 'Anion'} ${ion.formula}`,
          atomRoleFr: isCat
            ? `Cation (${ion.charge > 0 ? `+${ion.charge}` : ion.charge}) attirant le pôle négatif du solvant`
            : `Anion (${ion.charge}) attiré par les hydrogènes δ⁺ ou peu solvaté en solvant aprotique`,
          scale: ionScale,
        },
      )
      const originPos = new THREE.Vector3(cx * coreStep, cy * coreStep, cz * coreStep)
      const solvPos = i < 2 ? heroTargets[i].clone() : otherTargets[i - 2].clone()
      const dispersedPos = solvPos.clone().multiplyScalar(i < 2 ? 1.15 : 1.2)
      built.group.position.copy(originPos)
      rootGroup.add(built.group)
      pickables.push(...built.pickables)
      soluteUnits.push({
        unitId,
        obj: built.group,
        donors: built.donors,
        acceptors: built.acceptors,
        apolarAtoms: built.apolarAtoms,
        atoms: built.atoms,
        scale: ionScale,
        effectiveRadius: built.effectiveRadius,
        originPos,
        solvPos,
        dispersedPos,
        chargeSign: isCat ? 1 : -1,
        formula: ion.formula,
        driftPhase: i * 1.1,
        stagger: i < 2 ? 0 : 0.08 + (i - 2) * 0.05,
      })
    }
  } else {
    const geomKind = solid.molecularGeometry ?? 'water'
    const isLargeMol =
      geomKind === 'ring_glucose' ||
      geomKind === 'ring_naphthalene' ||
      geomKind === 'benzoic_acid' ||
      geomKind === 'crown_s8'
    const molScale = isLargeMol ? 0.94 : 1.06
    // 3 solute molecules: 2 foreground heroes + 1 calm background molecule
    const coords = [
      [-0.52, 0.3, 0.25],
      [0.52, 0.3, 0.25],
      [0, -0.58, -0.25],
    ]
    const otherTargets = [new THREE.Vector3(0, 1.58, -1.45)]
    for (let i = 0; i < coords.length; i += 1) {
      const [cx, cy, cz] = coords[i]
      const unitId = `solute-${i}`
      const built = buildMoleculeGroup(geomKind, geos, mats, {
        unitId,
        unitKind: 'solute',
        unitIdx: i,
        entityTitleFr: `${solid.nameFr} (${solid.displayFormula})`,
        scale: molScale,
      })
      const originPos = new THREE.Vector3(cx * coreStep, cy * coreStep, cz * coreStep)
      const solvPos = i < 2 ? heroTargets[i].clone() : otherTargets[i - 2].clone()
      const dispersedPos = solvPos.clone().multiplyScalar(i < 2 ? 1.15 : 1.2)
      built.group.position.copy(originPos)
      rootGroup.add(built.group)
      pickables.push(...built.pickables)
      soluteUnits.push({
        unitId,
        obj: built.group,
        donors: built.donors,
        acceptors: built.acceptors,
        apolarAtoms: built.apolarAtoms,
        atoms: built.atoms,
        scale: molScale,
        effectiveRadius: built.effectiveRadius,
        originPos,
        solvPos,
        dispersedPos,
        chargeSign: 0,
        formula: solid.displayFormula,
        driftPhase: i * 0.9,
        stagger: i < 2 ? 0 : 0.08,
      })
    }
  }

  const corePairs: Array<[number, number]> = []
  for (let i = 0; i < soluteUnits.length; i += 1) {
    for (let j = i + 1; j < soluteUnits.length; j += 1) {
      if (soluteUnits[i].originPos.distanceTo(soluteUnits[j].originPos) < coreStep * 1.45) {
        corePairs.push([i, j])
      }
    }
  }

  // Dedicated wide solvent shells: 4 around Hero 0, 4 around Hero 1, 2 around each background unit
  const solventUnits: DissolutionSceneData['solventUnits'] = []
  const svScale = solventId === 'water' ? 0.88 : 0.82
  const heroSlots = 4
  const bgSlots = 2
  const assignments: Array<{ unitIdx: number; dir: THREE.Vector3; isHeroFront: boolean }> =
    []

  for (let s = 0; s < heroSlots; s += 1) {
    assignments.push({
      unitIdx: 0,
      dir: HERO_TETRA_DIRS[s].clone(),
      isHeroFront: s === 0,
    })
  }
  for (let s = 0; s < heroSlots; s += 1) {
    assignments.push({
      unitIdx: 1,
      dir: HERO_TETRA_DIRS[s].clone(),
      isHeroFront: s === 1,
    })
  }
  for (let u = 2; u < soluteUnits.length; u += 1) {
    for (let s = 0; s < bgSlots; s += 1) {
      assignments.push({
        unitIdx: u,
        dir: BG_PAIR_DIRS[s].clone(),
        isHeroFront: false,
      })
    }
  }

  const totalSolv = assignments.length
  for (let i = 0; i < totalSolv; i += 1) {
    const asgn = assignments[i]
    const host = soluteUnits[asgn.unitIdx]
    const unitId = `solvent-${i}`
    const built = buildSolventGroup(solventId, geos, mats, {
      unitId,
      unitIdx: i,
      scale: svScale,
    })
    const theta = (i * 2.39996) % (Math.PI * 2)
    const phi = Math.acos(1 - (2 * (i + 0.5)) / totalSolv)
    const outerR = asgn.unitIdx < 2 ? 3.25 : 3.65 + (i % 2) * 0.3
    const outerPos = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta) * outerR,
      Math.cos(phi) * outerR * 0.72,
      Math.sin(phi) * Math.sin(theta) * outerR,
    )
    const shellRadius =
      host.effectiveRadius + built.effectiveRadius + (isIonic ? 0.46 : 0.5)
    const approachPos = host.originPos.clone().addScaledVector(asgn.dir, shellRadius + 0.36)

    built.group.position.copy(outerPos)
    rootGroup.add(built.group)
    pickables.push(...built.pickables)
    solventUnits.push({
      unitId,
      obj: built.group,
      donors: built.donors,
      acceptors: built.acceptors,
      apolarAtoms: built.apolarAtoms,
      atoms: built.atoms,
      scale: svScale,
      effectiveRadius: built.effectiveRadius,
      outerPos,
      approachPos,
      assignedUnitIdx: asgn.unitIdx,
      shellOffsetDir: asgn.dir,
      shellRadius,
      phase: i * 0.55,
      isHeroFront: asgn.isHeroFront,
    })
  }

  const dashPool = new DashRodPool(geos.cyl, 600, trackMat)
  const dotPool = new DotBondPool(geos.sphere, 400, trackMat)
  rootGroup.add(dashPool.mesh, dotPool.mesh)

  const svSpec = COHESION_SOLVENT_BY_ID.get(solventId)
  const solHex =
    solid.solutionColorBySolventHex[solventId] ?? svSpec?.accentHex ?? '#bae6fd'
  const tintGeo = trackGeo(new THREE.SphereGeometry(5.2, 24, 24))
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
      corePairs,
      solventUnits,
      dashPool,
      dotPool,
      pickables,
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
  showContextualLabels = true,
  dissolutionProgress,
  cameraFocus,
  autoRotate,
  resetSignal,
  active,
  className,
}: Cohesion3DStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const hoverTooltipRef = useRef<HTMLDivElement>(null)

  const [hoveredMeta, setHoveredMeta] = useState<CohesionPickMeta | null>(null)
  const [pinnedMeta, setPinnedMeta] = useState<CohesionPickMeta | null>(null)
  const [partnerLabels, setPartnerLabels] = useState<{
    p0: string
    p1: string
    mid: string
  }>({ p0: '', p1: '', mid: '' })

  // Clear pinned selection cleanly when switching primary view or solid or solvent
  const contextKey = `${solid.id}|${viewMode}|${solventId}`
  const [lastContextKey, setLastContextKey] = useState(contextKey)
  if (contextKey !== lastContextKey) {
    setLastContextKey(contextKey)
    setPinnedMeta(null)
    setHoveredMeta(null)
  }

  const hoveredUnitId = hoveredMeta?.unitId ?? null
  const pinnedUnitId = pinnedMeta?.unitId ?? null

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
    hoveredUnitId,
    pinnedUnitId,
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
      hoveredUnitId,
      pinnedUnitId,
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
    hoveredUnitId,
    pinnedUnitId,
  ])

  const rootGroupRef = useRef<THREE.Group | null>(null)
  const sharedGeosRef = useRef<SharedGeos | null>(null)
  const haloMeshRef = useRef<THREE.Mesh | null>(null)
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
    targetPos: new THREE.Vector3(3.9, 2.5, 5.5),
    targetLook: new THREE.Vector3(0, 0, 0),
  })

  // Shared 3D world-anchor map populated in animation loop & read for 2D callout placement
  const calloutAnchorsRef = useRef<Map<string, CalloutAnchorState>>(new Map())
  const calloutDomRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const pinnedPartnerTextRef = useRef<{ p0: string; p1: string; mid: string }>({
    p0: '',
    p1: '',
    mid: '',
  })

  // Discrete buckets for deciding WHICH contextual callouts to mount
  const verdict = useMemo(
    () => canDissolveInSolvent(solid, solventId),
    [solid, solventId],
  )
  const svSpec = COHESION_SOLVENT_BY_ID.get(solventId)
  const stageBucket: '1' | '2' | '3' =
    dissolutionProgress < 0.34 ? '1' : dissolutionProgress < 0.78 ? '2' : '3'
  const isShearRepulsing =
    viewMode === 'cohesion' && solid.solidClass === 'ionic' && shearAmount >= 0.35
  const isMelted =
    viewMode === 'cohesion' &&
    solid.solidClass === 'molecular' &&
    temperatureC > solid.meltingPointC
  const isInsolubleShown =
    viewMode === 'dissolution' && !verdict.dissolves && dissolutionProgress > 0.16

  const calloutDescriptors = useMemo<CalloutDescriptor[]>(() => {
    // Priority 1: clicked / pinned ion, atom or molecule
    if (pinnedMeta) {
      const list: CalloutDescriptor[] = [
        {
          anchorKey: 'pinned-main',
          fallbackText: pinnedMeta.polarityTag
            ? `${pinnedMeta.atomSymbol} (${pinnedMeta.polarityTag})`
            : pinnedMeta.atomSymbol,
          accentHex: pinnedMeta.accentHex,
          variant: 'entity',
        },
      ]
      if (partnerLabels.mid) {
        list.push({
          anchorKey: 'pinned-mid-0',
          fallbackText: partnerLabels.mid,
          variant: 'bond',
        })
      }
      if (partnerLabels.p0) {
        list.push({
          anchorKey: 'pinned-partner-0',
          fallbackText: partnerLabels.p0,
          variant: 'entity',
        })
      }
      if (partnerLabels.p1) {
        list.push({
          anchorKey: 'pinned-partner-1',
          fallbackText: partnerLabels.p1,
          variant: 'entity',
        })
      }
      return list
    }

    if (!showContextualLabels) return []

    // Priority 2: Key automatic pedagogical moments
    if (
      viewMode === 'dissolution' &&
      verdict.dissolves &&
      (stageBucket === '2' || cameraFocus === 'solvation')
    ) {
      if (solid.solidClass === 'ionic' && solid.cation && solid.anion) {
        const list: CalloutDescriptor[] = [
          {
            anchorKey: 'hero-0',
            fallbackText: solid.cation.formula,
            accentHex: solid.cation.colorHex,
            variant: 'entity',
          },
          {
            anchorKey: 'hero-0-sv',
            fallbackText: svSpec?.negPoleLabel ?? 'O (δ⁻)',
            accentHex: '#ef4444',
            variant: 'entity',
          },
          {
            anchorKey: 'hero-0-mid',
            fallbackText: 'Ion–dipôle (+ / δ⁻)',
            variant: 'bond',
          },
          {
            anchorKey: 'hero-1',
            fallbackText: solid.anion.formula,
            accentHex: solid.anion.colorHex,
            variant: 'entity',
          },
        ]
        if (svSpec?.posPoleLabel) {
          list.push({
            anchorKey: 'hero-1-sv',
            fallbackText: svSpec.posPoleLabel,
            accentHex: '#e4e4e7',
            variant: 'entity',
          })
        }
        return list
      }

      // Molecular dissolution callouts
      const isHBond =
        solid.dominantInteraction === 'hydrogen_bond' && Boolean(svSpec?.canHBondDonate)
      return [
        {
          anchorKey: 'hero-0',
          fallbackText: solid.displayFormula,
          accentHex: solid.solidColorHex,
          variant: 'entity',
        },
        {
          anchorKey: 'hero-0-sv',
          fallbackText: svSpec?.formula ?? 'Solvant',
          accentHex: svSpec?.accentHex,
          variant: 'entity',
        },
        {
          anchorKey: 'hero-0-mid',
          fallbackText: isHBond ? 'Pont H (soluté–solvant)' : 'Van der Waals',
          variant: 'bond',
        },
      ]
    }

    if (isInsolubleShown) {
      return [
        {
          anchorKey: 'crystal-core',
          fallbackText: 'Réseau intact (insoluble)',
          variant: 'bond',
        },
      ]
    }

    if (isShearRepulsing && solid.cation) {
      return [
        {
          anchorKey: 'shear-a',
          fallbackText: solid.cation.formula,
          accentHex: solid.cation.colorHex,
          variant: 'entity',
        },
        {
          anchorKey: 'shear-b',
          fallbackText: solid.cation.formula,
          accentHex: solid.cation.colorHex,
          variant: 'entity',
        },
        {
          anchorKey: 'shear-mid',
          fallbackText: 'Répulsion + / +',
          accentHex: '#ef4444',
          variant: 'bond',
        },
      ]
    }

    if (isMelted) {
      return [
        {
          anchorKey: 'crystal-core',
          fallbackText: 'Liaisons covalentes intactes',
          variant: 'bond',
        },
      ]
    }

    return []
  }, [
    pinnedMeta,
    partnerLabels,
    showContextualLabels,
    viewMode,
    verdict.dissolves,
    stageBucket,
    cameraFocus,
    solid,
    svSpec,
    isInsolubleShown,
    isShearRepulsing,
    isMelted,
  ])

  const calloutDescriptorsRef = useRef<CalloutDescriptor[]>([])
  useEffect(() => {
    calloutDescriptorsRef.current = calloutDescriptors
  }, [calloutDescriptors])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0c0d11')

    const w0 = Math.max(200, container.clientWidth)
    const h0 = Math.max(200, container.clientHeight)
    const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 80)
    camera.position.set(3.9, 2.5, 5.5)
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
    controls.maxDistance = 13.5
    controls.autoRotateSpeed = 1.0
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
    const fill = new THREE.DirectionalLight('#bae6fd', 0.78)
    fill.position.set(-5.0, 2.5, 4.0)
    scene.add(fill)
    const rim = new THREE.DirectionalLight('#e4e4e7', 0.5)
    rim.position.set(0, -3.5, -5.0)
    scene.add(rim)

    const sharedGeos: SharedGeos = {
      sphere: new THREE.SphereGeometry(1, 24, 24),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
      ring: new THREE.TorusGeometry(1, 0.034, 10, 36),
    }
    sharedGeosRef.current = sharedGeos

    const haloMat = new THREE.MeshBasicMaterial({
      color: '#fafafa',
      transparent: true,
      opacity: 0.4,
      depthTest: false,
    })
    const haloMesh = new THREE.Mesh(sharedGeos.ring, haloMat)
    haloMesh.visible = false
    haloMesh.renderOrder = 15
    scene.add(haloMesh)
    haloMeshRef.current = haloMesh

    const rootGroup = new THREE.Group()
    scene.add(rootGroup)
    rootGroupRef.current = rootGroup

    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    let downX = 0
    let downY = 0
    let isPointerDown = false
    let hoveredKey = ''
    let tipTargetX = 0
    let tipTargetY = 0
    let tipCurrX = 0
    let tipCurrY = 0
    let tipInitialized = false

    const performRaycast = (clientX: number, clientY: number): CohesionPickMeta | null => {
      const built = sceneBundleRef.current
      if (!built) return null
      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return null
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      const hits = raycaster.intersectObjects(built.bundle.pickables, false)
      if (hits.length === 0) return null
      return (hits[0].object.userData.pickMeta as CohesionPickMeta | undefined) ?? null
    }

    const onPointerDown = (ev: PointerEvent) => {
      isPointerDown = true
      downX = ev.clientX
      downY = ev.clientY
    }

    const onPointerMove = (ev: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      const tx = Math.min(rect.width - 175, Math.max(8, ev.clientX - rect.left + 12))
      const ty = Math.min(rect.height - 34, Math.max(8, ev.clientY - rect.top - 14))
      tipTargetX = tx
      tipTargetY = ty
      if (!tipInitialized) {
        tipCurrX = tx
        tipCurrY = ty
      }
      if (isPointerDown) {
        const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY)
        if (moved > 5 && hoveredKey) {
          hoveredKey = ''
          tipInitialized = false
          setHoveredMeta(null)
        }
        return
      }
      const meta = performRaycast(ev.clientX, ev.clientY)
      const nextKey = meta ? `${meta.unitId}:${meta.atomSymbol}:${meta.polarityTag ?? ''}` : ''
      if (meta && !tipInitialized) {
        tipCurrX = tx
        tipCurrY = ty
        tipInitialized = true
        const tip = hoverTooltipRef.current
        if (tip) tip.style.transform = `translate3d(${tx}px, ${ty}px, 0)`
      } else if (!meta) {
        tipInitialized = false
      }
      if (nextKey !== hoveredKey) {
        hoveredKey = nextKey
        setHoveredMeta(meta)
      }
    }

    const onPointerLeave = () => {
      isPointerDown = false
      tipInitialized = false
      if (hoveredKey) {
        hoveredKey = ''
        setHoveredMeta(null)
      }
    }

    const onPointerUp = (ev: PointerEvent) => {
      if (!isPointerDown) return
      isPointerDown = false
      const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY)
      if (dist > 5) return
      const meta = performRaycast(ev.clientX, ev.clientY)
      if (!meta) {
        setPinnedMeta(null)
        return
      }
      setPinnedMeta((prev) =>
        prev &&
        prev.unitId === meta.unitId &&
        prev.atomSymbol === meta.atomSymbol &&
        prev.polarityTag === meta.polarityTag
          ? null
          : meta,
      )
    }

    const domEl = renderer.domElement
    domEl.addEventListener('pointerdown', onPointerDown)
    domEl.addEventListener('pointermove', onPointerMove)
    domEl.addEventListener('pointerleave', onPointerLeave)
    domEl.addEventListener('pointerup', onPointerUp)

    const p1 = new THREE.Vector3()
    const p2 = new THREE.Vector3()
    const lookScratch = new THREE.Vector3()
    const qScratch = new THREE.Quaternion()
    const anchorOut = new THREE.Vector3()
    let simTime = 0
    let lastTime = performance.now()
    let rafId = 0

    const setAnchor = (
      key: string,
      pos: THREE.Vector3 | null,
      visible = true,
      text?: string,
    ) => {
      const map = calloutAnchorsRef.current
      let entry = map.get(key)
      if (!entry) {
        entry = { worldPos: new THREE.Vector3(), visible: false }
        map.set(key, entry)
      }
      if (pos && visible) {
        entry.worldPos.copy(pos)
        entry.visible = true
        entry.text = text
      } else {
        entry.visible = false
      }
    }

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
      const hovId = st.hoveredUnitId
      const pinnedId = st.pinnedUnitId
      const hlUnitId = pinnedId ?? hovId
      const isHoverOnly = Boolean(hovId && !pinnedId)
      haloMat.opacity = pinnedId ? 0.72 : 0.34
      let haloSet = false
      let nextPinnedP0 = ''
      let nextPinnedP1 = ''
      let nextPinnedMid = ''

      if (tipInitialized && hoverTooltipRef.current) {
        const kTip = Math.min(1, dt * 18)
        tipCurrX += (tipTargetX - tipCurrX) * kTip
        tipCurrY += (tipTargetY - tipCurrY) * kTip
        hoverTooltipRef.current.style.transform = `translate3d(${tipCurrX}px, ${tipCurrY}px, 0)`
      }

      const bondWidthFor = (unitA: string, unitB: string, base: number) => {
        if (!hlUnitId) return base
        if (unitA === hlUnitId || unitB === hlUnitId) {
          return isHoverOnly ? base * 1.24 : base * 1.48
        }
        return isHoverOnly ? base : base * 0.7
      }
      const bondColorFor = (unitA: string, unitB: string, baseHex: string) => {
        if (!pinnedId) return baseHex
        if (unitA === pinnedId || unitB === pinnedId) return baseHex
        return '#3f4756'
      }

      // Clear per-frame visibility before updating active anchors
      for (const entry of calloutAnchorsRef.current.values()) {
        entry.visible = false
      }

      if (bundle.kind === 'ionic_cohesion') {
        const shear = st.shearAmount
        const shiftX = shear * bundle.spacing
        const liftY = shear > 0.42 ? smoothstep(0.42, 1.0, shear) * 0.78 : 0

        for (const item of bundle.items) {
          const isTop = item.iy >= 1
          item.group.position.set(
            item.basePos.x + (isTop ? shiftX : 0),
            item.basePos.y +
              (isTop ? liftY : 0) +
              Math.sin(simTime * 3 + item.basePos.x) * 0.012,
            item.basePos.z,
          )
          item.group.updateMatrixWorld()
          if (hlUnitId && item.unitId === hlUnitId) {
            haloMesh.position.copy(item.group.position)
            haloMesh.scale.setScalar(item.radius * 1.48)
            haloMesh.quaternion.copy(camera.quaternion)
            haloSet = true
          }
        }

        if (bundle.repulseAnchorPair) {
          const [ia, ib] = bundle.repulseAnchorPair
          const a = bundle.items[ia]
          const b = bundle.items[ib]
          setAnchor('shear-a', a.group.position, shear >= 0.35)
          setAnchor('shear-b', b.group.position, shear >= 0.35)
          SCRATCH_MID.lerpVectors(a.group.position, b.group.position, 0.5)
          setAnchor('shear-mid', SCRATCH_MID, shear >= 0.35)
        }

        bundle.dashPool.beginFrame()
        if (st.showInteractions) {
          for (const [ia, ib] of bundle.fixedPairs) {
            const a = bundle.items[ia]
            const b = bundle.items[ib]
            bundle.dashPool.addDashedBond(
              a.group.position,
              b.group.position,
              a.radius,
              b.radius,
              3,
              bondWidthFor(a.unitId, b.unitId, 0.016),
              bondColorFor(a.unitId, b.unitId, '#38bdf8'),
            )
          }
          if (shear < 0.52) {
            for (const [ia, ib] of bundle.slipAttractPairs) {
              const a = bundle.items[ia]
              const b = bundle.items[ib]
              bundle.dashPool.addDashedBond(
                a.group.position,
                b.group.position,
                a.radius,
                b.radius,
                3,
                bondWidthFor(a.unitId, b.unitId, 0.016),
                bondColorFor(a.unitId, b.unitId, '#38bdf8'),
              )
            }
          }
          if (shear >= 0.32) {
            const phase = (simTime * 0.9) % 1
            for (const [ia, ib] of bundle.slipRepulsePairs) {
              const a = bundle.items[ia]
              const b = bundle.items[ib]
              bundle.dashPool.addDashedBond(
                a.group.position,
                b.group.position,
                a.radius,
                b.radius,
                4,
                bondWidthFor(a.unitId, b.unitId, 0.024),
                bondColorFor(a.unitId, b.unitId, '#ef4444'),
                phase,
              )
            }
          }
        }
        bundle.dashPool.commit(st.showInteractions ? 0.92 : 0)

        if (pinnedId) {
          const unitIdx = bundle.items.findIndex((it) => it.unitId === pinnedId)
          if (unitIdx >= 0) {
            const target = bundle.items[unitIdx]
            anchorOut.copy(target.group.position).add(new THREE.Vector3(0, target.radius + 0.14, 0))
            setAnchor('pinned-main', anchorOut, true)
            // Find closest opposite-charge or repelling neighbor
            let bestIdx = -1
            let bestDist = Infinity
            for (let j = 0; j < bundle.items.length; j += 1) {
              if (j === unitIdx) continue
              const d = target.group.position.distanceTo(bundle.items[j].group.position)
              if (d < bestDist) {
                bestDist = d
                bestIdx = j
              }
            }
            if (bestIdx >= 0) {
              const other = bundle.items[bestIdx]
              const repelling = shear >= 0.35 && other.chargeSign === target.chargeSign
              setAnchor('pinned-partner-0', other.group.position, true)
              SCRATCH_MID.lerpVectors(target.group.position, other.group.position, 0.5)
              setAnchor('pinned-mid-0', SCRATCH_MID, true)
              nextPinnedP0 = other.formula
              nextPinnedMid = repelling ? 'Répulsion coulombienne' : 'Attraction de Coulomb'
            }
          }
        }
      } else if (bundle.kind === 'molecular_cohesion') {
        const tf = st.solid.meltingPointC
        const melt = smoothstep(tf - 4, tf + 28, st.temperatureC)
        const vibAmp = 0.018 + smoothstep(tf - 60, tf, st.temperatureC) * 0.055

        for (const item of bundle.items) {
          const drift = melt * (0.5 + 0.34 * Math.sin(simTime * 1.1 + item.phase))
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

          if (hlUnitId && item.unitId === hlUnitId) {
            haloMesh.position.copy(item.group.position)
            haloMesh.scale.setScalar(0.65)
            haloMesh.quaternion.copy(camera.quaternion)
            haloSet = true
          }
        }

        if (bundle.items.length > 0) {
          anchorOut.copy(bundle.items[0].group.position).add(new THREE.Vector3(0, 0.55, 0))
          setAnchor('crystal-core', anchorOut, true)
        }

        const interOpacity = st.showInteractions ? Math.max(0, 0.9 * (1 - melt)) : 0
        bundle.dotPool.beginFrame()
        if (interOpacity > 0.01) {
          const useHBond = st.solid.dominantInteraction === 'hydrogen_bond'
          const baseHex = useHBond ? '#22d3ee' : '#fbbf24'

          for (let pairIdx = 0; pairIdx < bundle.pairs.length; pairIdx += 1) {
            const [ia, ib] = bundle.pairs[pairIdx]
            const molA = bundle.items[ia]
            const molB = bundle.items[ib]
            let anchorLabelA = ''
            let anchorLabelB = ''

            if (useHBond && molA.donors.length > 0 && molB.acceptors.length > 0) {
              const ab = findClosestAtomPairWorld(
                molA.group,
                molA.donors,
                molA.scale,
                molB.group,
                molB.acceptors,
                molB.scale,
                SCRATCH_WORLD_A,
                SCRATCH_WORLD_B,
              )
              const pAB1 = SCRATCH_WORLD_A.clone()
              const pAB2 = SCRATCH_WORLD_B.clone()
              const ba = findClosestAtomPairWorld(
                molB.group,
                molB.donors,
                molB.scale,
                molA.group,
                molA.acceptors,
                molA.scale,
                SCRATCH_WORLD_A,
                SCRATCH_WORLD_B,
              )
              if (ab.dist <= ba.dist) {
                SCRATCH_WORLD_A.copy(pAB1)
                SCRATCH_WORLD_B.copy(pAB2)
                bundle.dotPool.addDottedBond(
                  SCRATCH_WORLD_A,
                  SCRATCH_WORLD_B,
                  ab.rA,
                  ab.rB,
                  4,
                  bondWidthFor(molA.unitId, molB.unitId, 0.032),
                  bondColorFor(molA.unitId, molB.unitId, baseHex),
                )
                anchorLabelA = ab.anchorA?.label ?? ''
                anchorLabelB = ab.anchorB?.label ?? ''
              } else {
                bundle.dotPool.addDottedBond(
                  SCRATCH_WORLD_A,
                  SCRATCH_WORLD_B,
                  ba.rA,
                  ba.rB,
                  4,
                  bondWidthFor(molA.unitId, molB.unitId, 0.032),
                  bondColorFor(molA.unitId, molB.unitId, baseHex),
                )
                anchorLabelA = ba.anchorB?.label ?? ''
                anchorLabelB = ba.anchorA?.label ?? ''
              }
            } else {
              const pair = findClosestAtomPairWorld(
                molA.group,
                molA.atoms,
                molA.scale,
                molB.group,
                molB.atoms,
                molB.scale,
                SCRATCH_WORLD_A,
                SCRATCH_WORLD_B,
              )
              bundle.dotPool.addDottedBond(
                SCRATCH_WORLD_A,
                SCRATCH_WORLD_B,
                pair.rA,
                pair.rB,
                5,
                bondWidthFor(molA.unitId, molB.unitId, 0.02),
                bondColorFor(molA.unitId, molB.unitId, baseHex),
                simTime * 3.2 + pairIdx * 0.9,
                0.32,
              )
              anchorLabelA = pair.anchorA?.label ?? ''
              anchorLabelB = pair.anchorB?.label ?? ''
            }

            if (pinnedId && (molA.unitId === pinnedId || molB.unitId === pinnedId) && !nextPinnedMid) {
              const isA = molA.unitId === pinnedId
              setAnchor('pinned-partner-0', isA ? SCRATCH_WORLD_B : SCRATCH_WORLD_A, true)
              SCRATCH_MID.lerpVectors(SCRATCH_WORLD_A, SCRATCH_WORLD_B, 0.5)
              setAnchor('pinned-mid-0', SCRATCH_MID, true)
              nextPinnedP0 = isA ? anchorLabelB : anchorLabelA
              nextPinnedMid = useHBond ? 'Liaison hydrogène' : 'Van der Waals'
            }
          }
        }
        bundle.dotPool.commit(interOpacity)

        if (pinnedId) {
          const u = bundle.items.find((it) => it.unitId === pinnedId)
          if (u) {
            anchorOut.copy(u.group.position).add(new THREE.Vector3(0, 0.45, 0))
            setAnchor('pinned-main', anchorOut, true)
          }
        }
      } else {
        // Dissolution animation
        const prog = st.dissolutionProgress
        const can = bundle.canDissolve
        const svInfo = COHESION_SOLVENT_BY_ID.get(st.solventId)

        for (let i = 0; i < bundle.soluteUnits.length; i += 1) {
          const u = bundle.soluteUnits[i]
          if (!can) {
            u.obj.position.set(
              u.originPos.x + Math.sin(simTime * 4 + u.driftPhase) * 0.015,
              u.originPos.y + Math.cos(simTime * 4.3 + u.driftPhase) * 0.015,
              u.originPos.z,
            )
            u.obj.updateMatrixWorld()
          } else {
            const pLocal = Math.max(0, prog - u.stagger) / Math.max(0.2, 1 - u.stagger)
            const tDissoc = smoothstep(0.0, 0.36, pLocal)
            const tSolv = smoothstep(0.32, 0.68, pLocal)
            const tDisp = smoothstep(0.66, 1.0, pLocal)

            p1.copy(u.originPos).lerp(u.solvPos, tDissoc * 0.3)
            p1.lerp(u.solvPos, tSolv)
            p1.lerp(u.dispersedPos, tDisp)
            const brownian = tDisp * 0.12 + tDissoc * 0.025
            u.obj.position.set(
              p1.x + Math.sin(simTime * 1.3 + u.driftPhase) * brownian,
              p1.y + Math.cos(simTime * 1.15 + u.driftPhase * 1.3) * brownian,
              p1.z + Math.sin(simTime * 1.05 + u.driftPhase * 0.7) * brownian,
            )
            u.obj.updateMatrixWorld()
          }

          if (hlUnitId && u.unitId === hlUnitId) {
            haloMesh.position.copy(u.obj.position)
            haloMesh.scale.setScalar(Math.max(0.36, u.effectiveRadius * 1.42))
            haloMesh.quaternion.copy(camera.quaternion)
            haloSet = true
          }
        }

        if (bundle.soluteUnits.length >= 1) {
          anchorOut
            .copy(bundle.soluteUnits[0].obj.position)
            .add(new THREE.Vector3(0, bundle.soluteUnits[0].effectiveRadius + 0.16, 0))
          setAnchor('hero-0', anchorOut, true)
          setAnchor('crystal-core', new THREE.Vector3(0, 1.05, 0.4), true)
        }
        if (bundle.soluteUnits.length >= 2) {
          anchorOut
            .copy(bundle.soluteUnits[1].obj.position)
            .add(new THREE.Vector3(0, bundle.soluteUnits[1].effectiveRadius + 0.16, 0))
          setAnchor('hero-1', anchorOut, true)
        }

        const tGlobalSolv = can ? smoothstep(0.28, 0.66, prog) : 0
        const tGlobalDisp = can ? smoothstep(0.66, 1.0, prog) : 0
        bundle.tintMat.opacity = can ? tGlobalDisp * 0.14 : 0

        bundle.dashPool.beginFrame()
        bundle.dotPool.beginFrame()

        // Core crystal bonds visible at low progress (dissociating crystal) or full when insoluble
        const coreOpacity = can ? 1 - smoothstep(0.12, 0.42, prog) : 1
        if (st.showInteractions && coreOpacity > 0.05) {
          const isHBondCore = !bundle.isIonic && st.solid.dominantInteraction === 'hydrogen_bond'
          for (let pairIdx = 0; pairIdx < bundle.corePairs.length; pairIdx += 1) {
            const [ia, ib] = bundle.corePairs[pairIdx]
            const ua = bundle.soluteUnits[ia]
            const ub = bundle.soluteUnits[ib]
            const pair = findClosestAtomPairWorld(
              ua.obj,
              ua.atoms,
              ua.scale,
              ub.obj,
              ub.atoms,
              ub.scale,
              SCRATCH_WORLD_A,
              SCRATCH_WORLD_B,
            )
            if (bundle.isIonic) {
              bundle.dashPool.addDashedBond(
                SCRATCH_WORLD_A,
                SCRATCH_WORLD_B,
                pair.rA,
                pair.rB,
                3,
                bondWidthFor(ua.unitId, ub.unitId, 0.018),
                bondColorFor(ua.unitId, ub.unitId, '#60a5fa'),
              )
            } else if (isHBondCore) {
              bundle.dotPool.addDottedBond(
                SCRATCH_WORLD_A,
                SCRATCH_WORLD_B,
                pair.rA,
                pair.rB,
                4,
                bondWidthFor(ua.unitId, ub.unitId, 0.032),
                bondColorFor(ua.unitId, ub.unitId, '#22d3ee'),
              )
            } else {
              bundle.dotPool.addDottedBond(
                SCRATCH_WORLD_A,
                SCRATCH_WORLD_B,
                pair.rA,
                pair.rB,
                5,
                bondWidthFor(ua.unitId, ub.unitId, 0.02),
                bondColorFor(ua.unitId, ub.unitId, '#fbbf24'),
                simTime * 3.2 + pairIdx * 0.8,
                0.32,
              )
            }
          }
        }

        let hero0SvAnchorSet = false
        let hero1SvAnchorSet = false

        for (let i = 0; i < bundle.solventUnits.length; i += 1) {
          const sv = bundle.solventUnits[i]
          const host = bundle.soluteUnits[sv.assignedUnitIdx]
          const hostPos = host.obj.position

          if (!can) {
            // Smooth bounce-off at the crystal perimeter when insoluble
            const wave = 0.5 - 0.5 * Math.cos(simTime * 1.45 + sv.phase * 1.7)
            const bounce = Math.pow(wave, 1.8) * 0.45
            p2.copy(sv.outerPos).lerp(sv.approachPos, bounce)
            sv.obj.position.set(
              p2.x + Math.sin(simTime * 0.8 + sv.phase) * 0.14,
              p2.y + Math.cos(simTime * 0.75 + sv.phase) * 0.12,
              p2.z,
            )
            sv.obj.rotation.set(simTime * 0.45 + sv.phase, sv.phase, 0)
            sv.obj.updateMatrixWorld()
            continue
          }

          const pLocal = Math.max(0, prog - host.stagger) / Math.max(0.2, 1 - host.stagger)
          const tDissoc = smoothstep(0.0, 0.36, pLocal)
          const tSolv = smoothstep(0.3, 0.66, pLocal)

          p2.copy(hostPos).addScaledVector(sv.shellOffsetDir, sv.shellRadius)
          sv.obj.position.copy(sv.outerPos).lerp(sv.approachPos, tDissoc)
          sv.obj.position.lerp(p2, tSolv)

          // Smooth dipole orientation by solvent polarity & host type
          if (tSolv > 0.08 && svInfo && svInfo.polarityClass !== 'Apolaire') {
            SCRATCH_DUMMY_OBJ.position.copy(sv.obj.position)
            if (bundle.isIonic) {
              if (host.chargeSign > 0) {
                // Polar negative atom (-Z: O in H2O / EtOH / acetone, Cl in CH2Cl2) faces cation
                lookScratch.copy(sv.obj.position).multiplyScalar(2).sub(hostPos)
                SCRATCH_DUMMY_OBJ.lookAt(lookScratch)
              } else {
                // Anion: H2O and EtOH orient H (delta+) toward anion; acetone/CH2Cl2 tumble loosely
                if (svInfo.canHBondDonate) {
                  SCRATCH_DUMMY_OBJ.lookAt(hostPos)
                  SCRATCH_DUMMY_OBJ.quaternion.multiply(SCRATCH_QUAT_TILTS[st.solventId === 'ethanol' ? 1 : 0])
                } else {
                  SCRATCH_DUMMY_OBJ.rotation.set(simTime * 0.5 + sv.phase, sv.phase * 1.3, 0)
                }
              }
            } else {
              // Molecular solute
              if (svInfo.canHBondDonate && st.solid.isPolarMolecule) {
                if (i % 2 === 0) {
                  SCRATCH_DUMMY_OBJ.lookAt(hostPos)
                } else {
                  lookScratch.copy(sv.obj.position).multiplyScalar(2).sub(hostPos)
                  SCRATCH_DUMMY_OBJ.lookAt(lookScratch)
                }
              } else if (st.solventId === 'ethanol' && !st.solid.isPolarMolecule) {
                // Amphiphilic ethanol turns ethyl tail (+Z) toward apolar solute!
                SCRATCH_DUMMY_OBJ.lookAt(hostPos)
              } else {
                SCRATCH_DUMMY_OBJ.rotation.set(simTime * 0.35 + sv.phase, sv.phase, 0)
              }
            }
            SCRATCH_QUAT_SOLV.setFromEuler(
              new THREE.Euler(Math.sin(simTime * 0.6 + sv.phase) * 0.05, 0, 0),
            )
            sv.obj.quaternion.slerp(
              SCRATCH_DUMMY_OBJ.quaternion.multiply(SCRATCH_QUAT_SOLV),
              Math.min(1, tSolv * 1.25),
            )
          } else {
            sv.obj.rotation.set(simTime * 0.38 + sv.phase, sv.phase * 1.3, 0)
          }
          sv.obj.updateMatrixWorld()

          if (hlUnitId && sv.unitId === hlUnitId) {
            haloMesh.position.copy(sv.obj.position)
            haloMesh.scale.setScalar(Math.max(0.32, sv.effectiveRadius * 1.35))
            haloMesh.quaternion.copy(camera.quaternion)
            haloSet = true
          }

          if (st.showInteractions && tSolv > 0.14) {
            let bondHex = '#38bdf8'
            let bondDesc = 'Interaction ion–dipôle'
            let hostAnchors = host.atoms
            let svAnchors = sv.atoms

            if (bundle.isIonic) {
              if (host.chargeSign > 0) {
                hostAnchors = host.donors.length > 0 ? host.donors : host.atoms
                svAnchors = sv.acceptors.length > 0 ? sv.acceptors : sv.atoms
                bondHex = '#38bdf8'
                bondDesc = `Ion–dipôle (${svInfo?.negPoleLabel ?? 'δ⁻'})`
              } else if (svInfo?.canHBondDonate) {
                hostAnchors = host.acceptors.length > 0 ? host.acceptors : host.atoms
                svAnchors = sv.donors.length > 0 ? sv.donors : sv.atoms
                bondHex = '#34d399'
                bondDesc = `Ion–dipôle / pont H (${svInfo?.posPoleLabel ?? 'δ⁺'})`
              } else {
                hostAnchors = host.atoms
                svAnchors = sv.apolarAtoms.length > 0 ? sv.apolarAtoms : sv.atoms
                bondHex = '#fbbf24'
                bondDesc = 'Solvatation faible (aprotique)'
              }
            } else {
              const canHBond =
                Boolean(svInfo?.canHBondDonate) &&
                Boolean(st.solid.isPolarMolecule) &&
                (host.donors.length > 0 || host.acceptors.length > 0)
              if (canHBond) {
                hostAnchors =
                  host.acceptors.length + host.donors.length > 0
                    ? [...host.acceptors, ...host.donors]
                    : host.atoms
                svAnchors =
                  sv.acceptors.length + sv.donors.length > 0
                    ? [...sv.acceptors, ...sv.donors]
                    : sv.atoms
                bondHex = '#22d3ee'
                bondDesc = 'Liaison hydrogène'
              } else {
                hostAnchors =
                  host.apolarAtoms.length > 0 ? host.apolarAtoms : host.atoms
                svAnchors =
                  sv.apolarAtoms.length > 0 ? sv.apolarAtoms : sv.atoms
                bondHex = '#fbbf24'
                bondDesc = 'Interactions de Van der Waals'
              }
            }

            if (hostAnchors.length > 0 && svAnchors.length > 0) {
              const pair = findClosestAtomPairWorld(
                host.obj,
                hostAnchors,
                host.scale,
                sv.obj,
                svAnchors,
                sv.scale,
                SCRATCH_WORLD_A,
                SCRATCH_WORLD_B,
              )
              if (bondDesc === 'Liaison hydrogène') {
                bundle.dotPool.addDottedBond(
                  SCRATCH_WORLD_A,
                  SCRATCH_WORLD_B,
                  pair.rA,
                  pair.rB,
                  4,
                  bondWidthFor(host.unitId, sv.unitId, 0.032),
                  bondColorFor(host.unitId, sv.unitId, bondHex),
                )
              } else if (bondDesc === 'Interactions de Van der Waals' || bondDesc === 'Solvatation faible (aprotique)') {
                bundle.dotPool.addDottedBond(
                  SCRATCH_WORLD_A,
                  SCRATCH_WORLD_B,
                  pair.rA,
                  pair.rB,
                  5,
                  bondWidthFor(host.unitId, sv.unitId, 0.02),
                  bondColorFor(host.unitId, sv.unitId, bondHex),
                  simTime * 3.2 + i * 0.7,
                  0.32,
                )
              } else {
                bundle.dashPool.addDashedBond(
                  SCRATCH_WORLD_A,
                  SCRATCH_WORLD_B,
                  pair.rA,
                  pair.rB,
                  4,
                  bondWidthFor(host.unitId, sv.unitId, 0.019),
                  bondColorFor(host.unitId, sv.unitId, bondHex),
                )
              }

              // Populate contextual hero callout anchors
              if (sv.assignedUnitIdx === 0 && sv.isHeroFront && !hero0SvAnchorSet) {
                hero0SvAnchorSet = true
                setAnchor('hero-0-sv', SCRATCH_WORLD_B, true)
                SCRATCH_MID.lerpVectors(SCRATCH_WORLD_A, SCRATCH_WORLD_B, 0.5)
                setAnchor('hero-0-mid', SCRATCH_MID, true)
              } else if (sv.assignedUnitIdx === 1 && sv.isHeroFront && !hero1SvAnchorSet) {
                hero1SvAnchorSet = true
                setAnchor('hero-1-sv', SCRATCH_WORLD_B, true)
                SCRATCH_MID.lerpVectors(SCRATCH_WORLD_A, SCRATCH_WORLD_B, 0.5)
                setAnchor('hero-1-mid', SCRATCH_MID, true)
              }

              // Populate pinned callout anchors
              if (pinnedId) {
                if (sv.unitId === pinnedId) {
                  setAnchor('pinned-partner-0', SCRATCH_WORLD_A, true)
                  SCRATCH_MID.lerpVectors(SCRATCH_WORLD_A, SCRATCH_WORLD_B, 0.5)
                  setAnchor('pinned-mid-0', SCRATCH_MID, true)
                  nextPinnedP0 = host.formula
                  nextPinnedMid = bondDesc
                } else if (host.unitId === pinnedId) {
                  if (!nextPinnedP0) {
                    setAnchor('pinned-partner-0', SCRATCH_WORLD_B, true)
                    SCRATCH_MID.lerpVectors(SCRATCH_WORLD_A, SCRATCH_WORLD_B, 0.5)
                    setAnchor('pinned-mid-0', SCRATCH_MID, true)
                    nextPinnedP0 = pair.anchorB?.label ?? svInfo?.formula ?? ''
                    nextPinnedMid = bondDesc
                  } else if (!nextPinnedP1) {
                    setAnchor('pinned-partner-1', SCRATCH_WORLD_B, true)
                    nextPinnedP1 = pair.anchorB?.label ?? svInfo?.formula ?? ''
                  }
                }
              }
            }
          }
        }

        if (pinnedId) {
          const su = bundle.soluteUnits.find((u) => u.unitId === pinnedId)
          if (su) {
            anchorOut
              .copy(su.obj.position)
              .add(new THREE.Vector3(0, su.effectiveRadius + 0.14, 0))
            setAnchor('pinned-main', anchorOut, true)
          } else {
            const sv = bundle.solventUnits.find((s) => s.unitId === pinnedId)
            if (sv) {
              anchorOut
                .copy(sv.obj.position)
                .add(new THREE.Vector3(0, sv.effectiveRadius + 0.14, 0))
              setAnchor('pinned-main', anchorOut, true)
            }
          }
        }

        const commOpacity = st.showInteractions ? Math.max(0.88, tGlobalSolv) : 0
        bundle.dashPool.commit(commOpacity)
        bundle.dotPool.commit(commOpacity)
      }

      haloMesh.visible = haloSet

      // Update React partner badge text ONLY if it changed discretely
      if (
        nextPinnedP0 !== pinnedPartnerTextRef.current.p0 ||
        nextPinnedP1 !== pinnedPartnerTextRef.current.p1 ||
        nextPinnedMid !== pinnedPartnerTextRef.current.mid
      ) {
        pinnedPartnerTextRef.current = {
          p0: nextPinnedP0,
          p1: nextPinnedP1,
          mid: nextPinnedMid,
        }
        setPartnerLabels({
          p0: nextPinnedP0,
          p1: nextPinnedP1,
          mid: nextPinnedMid,
        })
      }

      // Project visible 2D callout DOM badges directly (0 React re-renders!)
      const vw = container.clientWidth
      const vh = container.clientHeight
      for (const desc of calloutDescriptorsRef.current) {
        const el = calloutDomRefs.current.get(desc.anchorKey)
        if (!el) continue
        const stAnchor = calloutAnchorsRef.current.get(desc.anchorKey)
        if (!stAnchor || !stAnchor.visible) {
          el.style.opacity = '0'
          continue
        }
        SCRATCH_PROJ.copy(stAnchor.worldPos).project(camera)
        if (SCRATCH_PROJ.z < -1 || SCRATCH_PROJ.z > 1) {
          el.style.opacity = '0'
          continue
        }
        const sx = (SCRATCH_PROJ.x * 0.5 + 0.5) * vw
        const sy = (-SCRATCH_PROJ.y * 0.5 + 0.5) * vh
        if (sx < 12 || sx > vw - 12 || sy < 12 || sy > vh - 12) {
          el.style.opacity = '0'
          continue
        }
        el.style.opacity = '1'
        el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`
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
      domEl.removeEventListener('pointerdown', onPointerDown)
      domEl.removeEventListener('pointermove', onPointerMove)
      domEl.removeEventListener('pointerleave', onPointerLeave)
      domEl.removeEventListener('pointerup', onPointerUp)
      controls.removeEventListener('start', stopLerp)
      controls.dispose()
      if (sceneBundleRef.current) {
        for (const m of sceneBundleRef.current.disposeMats) m.dispose()
        for (const g of sceneBundleRef.current.disposeGeos) g.dispose()
        sceneBundleRef.current = null
      }
      haloMat.dispose()
      sharedGeos.sphere.dispose()
      sharedGeos.cyl.dispose()
      sharedGeos.ring.dispose()
      renderer.dispose()
      if (domEl.parentNode === container) {
        container.removeChild(domEl)
      }
      sharedGeosRef.current = null
      rootGroupRef.current = null
      haloMeshRef.current = null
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
      cameraLerpRef.current.targetPos.set(0, 0.48, 4.25)
      cameraLerpRef.current.targetLook.set(0, 0.04, 0.68)
    } else if (viewMode === 'dissolution') {
      cameraLerpRef.current.targetPos.set(0, 1.55, 6.75)
      cameraLerpRef.current.targetLook.set(0, 0, 0)
    } else {
      cameraLerpRef.current.targetPos.set(3.9, 2.45, 5.45)
      cameraLerpRef.current.targetLook.set(0, 0, 0)
    }
    cameraLerpRef.current.active = true
  }, [cameraFocus, viewMode, resetSignal])

  return (
    <div
      className={cn(
        'relative h-full w-full select-none overflow-hidden',
        className,
      )}
    >
      {/* WebGL Canvas Container */}
      <div
        ref={containerRef}
        aria-label={`Visualisation 3D : ${solid.nameFr}`}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Contextual Projected 3D Callout Labels (non-blocking overlay) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {calloutDescriptors.map((desc) => (
          <div
            key={desc.anchorKey}
            ref={(el) => {
              if (el) calloutDomRefs.current.set(desc.anchorKey, el)
              else calloutDomRefs.current.delete(desc.anchorKey)
            }}
            style={{ opacity: 0 }}
            className={cn(
              'absolute left-0 top-0 -mt-1.5 flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 shadow-sm transition-opacity duration-200 ease-out',
              desc.variant === 'entity'
                ? 'border-border/80 bg-panel/90 text-[10px] font-medium text-foreground'
                : 'border-border/60 bg-background/85 text-[9.5px] text-zinc-300',
            )}
          >
            {desc.accentHex && (
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: desc.accentHex }}
              />
            )}
            <ChemText value={desc.fallbackText} />
          </div>
        ))}
      </div>

      {/* Soft 1-line Hover Micro-Pill */}
      <div
        ref={hoverTooltipRef}
        className={cn(
          'pointer-events-none absolute left-0 top-0 z-20 flex max-w-[230px] items-center gap-1.5 whitespace-nowrap rounded border border-border/75 bg-panel/90 px-2 py-0.5 text-[10px] shadow-md transition-opacity duration-150 ease-out',
          hoveredMeta ? 'opacity-100' : 'opacity-0',
        )}
      >
        {hoveredMeta && (
          <>
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: hoveredMeta.accentHex }}
            />
            <span className="font-medium text-foreground">
              <ChemText value={hoveredMeta.atomSymbol} />
            </span>
            {hoveredMeta.polarityTag && (
              <span className="text-muted-foreground">({hoveredMeta.polarityTag})</span>
            )}
            <span className="truncate text-muted-foreground/85">
              · <ChemText value={hoveredMeta.entityTitleFr} />
            </span>
          </>
        )}
      </div>

      {/* Click-Pinned Inspection Card (anchored bottom-right above dock) */}
      {pinnedMeta && (
        <div className="pointer-events-auto absolute bottom-3 right-3 z-20 w-64 rounded-md border border-border bg-panel/95 p-2.5 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: pinnedMeta.accentHex }}
                />
                <span className="truncate">
                  <ChemText value={pinnedMeta.entityTitleFr} />
                </span>
              </div>
              <p className="mt-0.5 text-[10.5px] text-zinc-300">
                Atome / ion sélectionné :{' '}
                <span className="font-medium text-foreground">
                  <ChemText value={pinnedMeta.atomSymbol} />
                </span>
                {pinnedMeta.polarityTag && (
                  <span className="ml-1 text-muted-foreground">
                    ({pinnedMeta.polarityTag})
                  </span>
                )}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setPinnedMeta(null)}
              aria-label="Fermer la fiche"
              className="h-5 w-5 shrink-0"
            >
              <X className="h-3 w-3" strokeWidth={1.7} />
            </Button>
          </div>
          <p className="mt-1.5 border-t border-border/50 pt-1.5 text-[10px] leading-relaxed text-muted-foreground">
            <ChemText value={pinnedMeta.atomRoleFr} />
          </p>
          {partnerLabels.mid && (
            <p className="mt-1 text-[10px] text-zinc-300">
              Interaction active : <ChemText value={partnerLabels.mid} />
              {partnerLabels.p0 ? (
                <>
                  {' '}
                  avec <ChemText value={partnerLabels.p0} />
                </>
              ) : null}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

const SCRATCH_QUAT_TILTS = [
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0.32, 0.36, 0)), // water O-H···X- alignment
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, 0)), // ethanol O-H···X- alignment
]
