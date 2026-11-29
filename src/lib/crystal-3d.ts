import type { CrystalRecord, CrystalSpeciesSite } from '../../shared/chemistry.ts'

export const AVOGADRO_CONST = 6.02214076e23

export interface CrystalAtom3D {
  x: number
  y: number
  z: number
  radiusCompactA: number
  radiusExplodedA: number
  colorHex: string
  symbol: string
  label: string
}

export interface CrystalBond3D {
  from: [number, number, number]
  to: [number, number, number]
  colorA: string
  colorB: string
  labelA: string
  labelB: string
  dashed?: boolean
}

export interface CrystalWireframeEdge {
  from: [number, number, number]
  to: [number, number, number]
}

export interface CrystalTangencySegment {
  from: [number, number, number]
  to: [number, number, number]
  label: string
}

export interface CrystalInterstitialSite {
  x: number
  y: number
  z: number
  kind: 'octahedral' | 'tetrahedral' | 'cubic'
}

export interface CrystalClipPlaneSpec {
  normal: [number, number, number]
  constant: number
}

export interface CrystalCellGeometry {
  atoms: CrystalAtom3D[]
  bonds: CrystalBond3D[]
  edges: CrystalWireframeEdge[]
  tangency: CrystalTangencySegment | null
  interstitialSites: CrystalInterstitialSite[]
  clipPlanes: CrystalClipPlaneSpec[]
  boundingRadiusA: number
}

const SQRT2 = Math.SQRT2
const SQRT3 = Math.sqrt(3)

function cubicBoxEdges(
  cx: number,
  cy: number,
  cz: number,
  a: number,
): CrystalWireframeEdge[] {
  const h = a / 2
  const c = (dx: number, dy: number, dz: number): [number, number, number] => [
    cx + dx * h,
    cy + dy * h,
    cz + dz * h,
  ]
  const pairs: Array<[[number, number, number], [number, number, number]]> = [
    [[-1, -1, -1], [1, -1, -1]],
    [[1, -1, -1], [1, 1, -1]],
    [[1, 1, -1], [-1, 1, -1]],
    [[-1, 1, -1], [-1, -1, -1]],
    [[-1, -1, 1], [1, -1, 1]],
    [[1, -1, 1], [1, 1, 1]],
    [[1, 1, 1], [-1, 1, 1]],
    [[-1, 1, 1], [-1, -1, 1]],
    [[-1, -1, -1], [-1, -1, 1]],
    [[1, -1, -1], [1, -1, 1]],
    [[1, 1, -1], [1, 1, 1]],
    [[-1, 1, -1], [-1, 1, 1]],
  ]
  return pairs.map(([p, q]) => ({
    from: c(p[0], p[1], p[2]),
    to: c(q[0], q[1], q[2]),
  }))
}

function cubicClipPlanes(a: number): CrystalClipPlaneSpec[] {
  const h = a / 2 + 1e-4
  return [
    { normal: [1, 0, 0], constant: h },
    { normal: [-1, 0, 0], constant: h },
    { normal: [0, 1, 0], constant: h },
    { normal: [0, -1, 0], constant: h },
    { normal: [0, 0, 1], constant: h },
    { normal: [0, 0, -1], constant: h },
  ]
}

function makeHexPrismEdges(
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  height: number,
): CrystalWireframeEdge[] {
  const hy = height / 2
  const top: Array<[number, number, number]> = []
  const bot: Array<[number, number, number]> = []
  for (let k = 0; k < 6; k++) {
    const ang = (k * Math.PI) / 3
    const px = cx + Math.cos(ang) * radius
    const pz = cz + Math.sin(ang) * radius
    top.push([px, cy + hy, pz])
    bot.push([px, cy - hy, pz])
  }
  const edges: CrystalWireframeEdge[] = []
  for (let k = 0; k < 6; k++) {
    const next = (k + 1) % 6
    edges.push({ from: top[k], to: top[next] })
    edges.push({ from: bot[k], to: bot[next] })
    edges.push({ from: bot[k], to: top[k] })
  }
  return edges
}

function makeHexClipPlanes(radius: number, height: number): CrystalClipPlaneSpec[] {
  const apothem = (radius * SQRT3) / 2 + 1e-4
  const hy = height / 2 + 1e-4
  const planes: CrystalClipPlaneSpec[] = [
    { normal: [0, 1, 0], constant: hy },
    { normal: [0, -1, 0], constant: hy },
  ]
  for (let k = 0; k < 6; k++) {
    const ang = (k * Math.PI) / 3 + Math.PI / 6
    planes.push({
      normal: [-Math.cos(ang), 0, -Math.sin(ang)],
      constant: apothem,
    })
  }
  return planes
}

interface FractionalSite {
  fx: number
  fy: number
  fz: number
  speciesIdx: number
}

function getCubicFractionalSites(crystal: CrystalRecord): {
  sites: FractionalSite[]
  interstitial: CrystalInterstitialSite[]
  tangency: (a: number) => CrystalTangencySegment
} {
  const sp0: FractionalSite[] = []
  const corners: Array<[number, number, number]> = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ]
  const faces: Array<[number, number, number]> = [
    [0.5, 0.5, 0],
    [0.5, 0.5, 1],
    [0.5, 0, 0.5],
    [0.5, 1, 0.5],
    [0, 0.5, 0.5],
    [1, 0.5, 0.5],
  ]
  const edgesMid: Array<[number, number, number]> = [
    [0.5, 0, 0],
    [0.5, 1, 0],
    [0.5, 0, 1],
    [0.5, 1, 1],
    [0, 0.5, 0],
    [1, 0.5, 0],
    [0, 0.5, 1],
    [1, 0.5, 1],
    [0, 0, 0.5],
    [1, 0, 0.5],
    [0, 1, 0.5],
    [1, 1, 0.5],
  ]
  const tdAll: Array<[number, number, number]> = [
    [0.25, 0.25, 0.25],
    [0.75, 0.75, 0.25],
    [0.75, 0.25, 0.75],
    [0.25, 0.75, 0.75],
    [0.75, 0.75, 0.75],
    [0.25, 0.25, 0.75],
    [0.25, 0.75, 0.25],
    [0.75, 0.25, 0.25],
  ]

  switch (crystal.latticeType) {
    case 'sc': {
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      return {
        sites: sp0,
        interstitial: [{ x: 0, y: 0, z: 0, kind: 'cubic' }],
        tangency: (a) => ({
          from: [-a / 2, -a / 2, a / 2],
          to: [a / 2, -a / 2, a / 2],
          label: crystal.tangencyFormula,
        }),
      }
    }

    case 'bcc': {
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      sp0.push({ fx: 0.5, fy: 0.5, fz: 0.5, speciesIdx: 0 })
      return {
        sites: sp0,
        interstitial: [
          { x: 0, y: -0.5, z: 0, kind: 'octahedral' },
          { x: 0.5, y: 0, z: 0, kind: 'octahedral' },
          { x: 0, y: 0, z: 0.5, kind: 'octahedral' },
          { x: 0.25, y: 0.5, z: 0, kind: 'tetrahedral' },
          { x: -0.25, y: 0.5, z: 0, kind: 'tetrahedral' },
        ],
        tangency: (a) => ({
          from: [-a / 2, -a / 2, a / 2],
          to: [a / 2, a / 2, -a / 2],
          label: crystal.tangencyFormula,
        }),
      }
    }

    case 'fcc': {
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      for (const [fx, fy, fz] of faces) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      return {
        sites: sp0,
        interstitial: [
          { x: 0, y: 0, z: 0, kind: 'octahedral' },
          { x: 0.5, y: 0.5, z: 0, kind: 'octahedral' },
          { x: -0.25, y: -0.25, z: 0.25, kind: 'tetrahedral' },
          { x: 0.25, y: 0.25, z: 0.25, kind: 'tetrahedral' },
        ],
        tangency: (a) => ({
          from: [-a / 2, -a / 2, a / 2],
          to: [a / 2, a / 2, a / 2],
          label: crystal.tangencyFormula,
        }),
      }
    }

    case 'cscl': {
      // species[0] = Cs+ (body center), species[1] = Cl- (corners)
      const clIdx = crystal.species.length > 1 ? 1 : 0
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: clIdx })
      sp0.push({ fx: 0.5, fy: 0.5, fz: 0.5, speciesIdx: 0 })
      return {
        sites: sp0,
        interstitial: [],
        tangency: (a) => ({
          from: [-a / 2, -a / 2, a / 2],
          to: [a / 2, a / 2, -a / 2],
          label: crystal.tangencyFormula,
        }),
      }
    }

    case 'nacl': {
      // species[0] = Na+ (edge mids + body center), species[1] = Cl- (FCC)
      const anionIdx = crystal.species.length > 1 ? 1 : 0
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: anionIdx })
      for (const [fx, fy, fz] of faces) sp0.push({ fx, fy, fz, speciesIdx: anionIdx })
      for (const [fx, fy, fz] of edgesMid) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      sp0.push({ fx: 0.5, fy: 0.5, fz: 0.5, speciesIdx: 0 })
      return {
        sites: sp0,
        interstitial: [
          { x: -0.25, y: -0.25, z: 0.25, kind: 'tetrahedral' },
          { x: 0.25, y: 0.25, z: 0.25, kind: 'tetrahedral' },
        ],
        tangency: (a) => ({
          from: [-a / 2, -a / 2, a / 2],
          to: [a / 2, -a / 2, a / 2],
          label: crystal.tangencyFormula,
        }),
      }
    }

    case 'diamond': {
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      for (const [fx, fy, fz] of faces) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      for (let i = 0; i < 4; i++) {
        const [fx, fy, fz] = tdAll[i]
        sp0.push({ fx, fy, fz, speciesIdx: 0 })
      }
      return {
        sites: sp0,
        interstitial: tdAll.slice(4).map(([fx, fy, fz]) => ({
          x: fx - 0.5,
          y: fy - 0.5,
          z: fz - 0.5,
          kind: 'tetrahedral' as const,
        })),
        tangency: (a) => ({
          from: [-a / 2, -a / 2, -a / 2],
          to: [-a / 4, -a / 4, -a / 4],
          label: crystal.tangencyFormula,
        }),
      }
    }

    case 'zincblende': {
      // species[0] = cation (4 Td sites), species[1] = anion (FCC)
      const anIdx = crystal.species.length > 1 ? 1 : 0
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: anIdx })
      for (const [fx, fy, fz] of faces) sp0.push({ fx, fy, fz, speciesIdx: anIdx })
      for (let i = 0; i < 4; i++) {
        const [fx, fy, fz] = tdAll[i]
        sp0.push({ fx, fy, fz, speciesIdx: 0 })
      }
      return {
        sites: sp0,
        interstitial: tdAll.slice(4).map(([fx, fy, fz]) => ({
          x: fx - 0.5,
          y: fy - 0.5,
          z: fz - 0.5,
          kind: 'tetrahedral' as const,
        })),
        tangency: (a) => ({
          from: [-a / 2, -a / 2, -a / 2],
          to: [-a / 4, -a / 4, -a / 4],
          label: crystal.tangencyFormula,
        }),
      }
    }

    case 'perovskite': {
      // species[0] = A (corners), species[1] = B (body center), species[2] = O (faces)
      const bIdx = crystal.species.length > 1 ? 1 : 0
      const oIdx = crystal.species.length > 2 ? 2 : bIdx
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      sp0.push({ fx: 0.5, fy: 0.5, fz: 0.5, speciesIdx: bIdx })
      for (const [fx, fy, fz] of faces) sp0.push({ fx, fy, fz, speciesIdx: oIdx })
      return {
        sites: sp0,
        interstitial: [],
        tangency: (a) => ({
          from: [0, 0, 0],
          to: [0, a / 2, 0],
          label: crystal.tangencyFormula,
        }),
      }
    }

    case 'fluorite':
    default: {
      // species[0] = Ca2+ (FCC), species[1] = F- (all 8 Td sites)
      const fIdx = crystal.species.length > 1 ? 1 : 0
      for (const [fx, fy, fz] of corners) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      for (const [fx, fy, fz] of faces) sp0.push({ fx, fy, fz, speciesIdx: 0 })
      for (const [fx, fy, fz] of tdAll) sp0.push({ fx, fy, fz, speciesIdx: fIdx })
      return {
        sites: sp0,
        interstitial: [{ x: 0, y: 0, z: 0, kind: 'octahedral' }],
        tangency: (a) => ({
          from: [-a / 2, -a / 2, -a / 2],
          to: [-a / 4, -a / 4, -a / 4],
          label: crystal.tangencyFormula,
        }),
      }
    }
  }
}

function dedupeAndConnect(
  rawAtoms: CrystalAtom3D[],
  maxBondDistA: number,
  minBondDistA = 0.4,
): { atoms: CrystalAtom3D[]; bonds: CrystalBond3D[] } {
  const map = new Map<string, CrystalAtom3D>()
  for (const a of rawAtoms) {
    const key = `${Math.round(a.x * 1000)}:${Math.round(a.y * 1000)}:${Math.round(a.z * 1000)}`
    if (!map.has(key)) map.set(key, a)
  }
  const atoms = [...map.values()]
  const bonds: CrystalBond3D[] = []
  for (let i = 0; i < atoms.length; i++) {
    for (let j = i + 1; j < atoms.length; j++) {
      const a = atoms[i]
      const b = atoms[j]
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
      if (d >= minBondDistA && d <= maxBondDistA) {
        bonds.push({
          from: [a.x, a.y, a.z],
          to: [b.x, b.y, b.z],
          colorA: a.colorHex,
          colorB: b.colorHex,
          labelA: a.label,
          labelB: b.label,
        })
      }
    }
  }
  return { atoms, bonds }
}

function buildHexagonalCrystal(
  crystal: CrystalRecord,
  repeat: 1 | 2,
): CrystalCellGeometry {
  const a = crystal.aPm / 100
  const c = (crystal.cPm ?? crystal.aPm * 1.633) / 100
  const sp0: CrystalSpeciesSite = crystal.species[0] ?? {
    symbol: 'C',
    label: 'C',
    radiusPm: 120,
    colorHex: crystal.colorHex,
  }
  const rCompact = sp0.radiusPm / 100
  const rExploded = Math.min(rCompact * 0.44, a * 0.22)

  if (crystal.latticeType === 'hcp') {
    const offsets: Array<[number, number, number]> =
      repeat === 1
        ? [[0, 0, 0]]
        : [
            [-a * 0.9, 0, -a * 0.55],
            [a * 0.9, 0, -a * 0.55],
            [0, 0, a * 1.05],
          ]

    const rawAtoms: CrystalAtom3D[] = []
    const edges: CrystalWireframeEdge[] = []

    for (const [ox, oy, oz] of offsets) {
      edges.push(...makeHexPrismEdges(ox, oy, oz, a, c))
      for (const yLevel of [-c / 2, c / 2]) {
        rawAtoms.push({
          x: ox,
          y: oy + yLevel,
          z: oz,
          radiusCompactA: rCompact,
          radiusExplodedA: rExploded,
          colorHex: sp0.colorHex,
          symbol: sp0.symbol,
          label: sp0.label,
        })
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3
          rawAtoms.push({
            x: ox + Math.cos(ang) * a,
            y: oy + yLevel,
            z: oz + Math.sin(ang) * a,
            radiusCompactA: rCompact,
            radiusExplodedA: rExploded,
            colorHex: sp0.colorHex,
            symbol: sp0.symbol,
            label: sp0.label,
          })
        }
      }
      // Mid-plane B layer (3 atoms at radius a / sqrt(3))
      const rMid = a / SQRT3
      for (let k = 0; k < 3; k++) {
        const ang = Math.PI / 6 + (k * 2 * Math.PI) / 3
        rawAtoms.push({
          x: ox + Math.cos(ang) * rMid,
          y: oy,
          z: oz + Math.sin(ang) * rMid,
          radiusCompactA: rCompact,
          radiusExplodedA: rExploded,
          colorHex: sp0.colorHex,
          symbol: sp0.symbol,
          label: sp0.label,
        })
      }
    }

    const { atoms, bonds } = dedupeAndConnect(rawAtoms, a * 1.06, 0.5)
    let boundingRadiusA = 1.5
    for (const at of atoms) {
      boundingRadiusA = Math.max(
        boundingRadiusA,
        Math.hypot(at.x, at.y, at.z) + at.radiusCompactA,
      )
    }

    return {
      atoms,
      bonds,
      edges,
      tangency:
        repeat === 1
          ? {
              from: [0, c / 2, 0],
              to: [a, c / 2, 0],
              label: crystal.tangencyFormula,
            }
          : null,
      interstitialSites:
        repeat === 1
          ? [
              { x: -a / 2, y: c / 4, z: 0, kind: 'octahedral' },
              { x: a / SQRT3 * Math.cos(Math.PI / 6), y: -c / 4, z: a / SQRT3 * Math.sin(Math.PI / 6), kind: 'tetrahedral' },
            ]
          : [],
      clipPlanes: repeat === 1 ? makeHexClipPlanes(a, c) : [],
      boundingRadiusA,
    }
  }

  // Graphite: layered ABAB honeycomb sheets along y
  const ccBond = a / SQRT3 // ~1.42 Å
  const layerYs = repeat === 1 ? [-c / 2, 0, c / 2] : [-c / 2, 0, c / 2]
  const ringSpan = repeat === 1 ? 1 : 2
  const b1x = 1.5 * ccBond
  const b1z = (SQRT3 / 2) * ccBond
  const b2x = 1.5 * ccBond
  const b2z = -(SQRT3 / 2) * ccBond

  const rawAtoms: CrystalAtom3D[] = []
  const bonds: CrystalBond3D[] = []

  const layersAtoms: Array<Array<{ x: number; y: number; z: number }>> = []
  for (let lIdx = 0; lIdx < layerYs.length; lIdx++) {
    const ly = layerYs[lIdx]
    const shiftX = lIdx % 2 === 1 ? ccBond : 0
    const pts: Array<{ x: number; y: number; z: number }> = []
    const seen = new Set<string>()
    for (let u = -ringSpan; u <= ringSpan; u++) {
      for (let v = -ringSpan; v <= ringSpan; v++) {
        if (Math.abs(u + v) > ringSpan) continue
        const cxRing = u * b1x + v * b2x + shiftX
        const czRing = u * b1z + v * b2z
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3
          const px = cxRing + Math.cos(ang) * ccBond
          const pz = czRing + Math.sin(ang) * ccBond
          const key = `${Math.round(px * 100)}:${Math.round(pz * 100)}`
          if (seen.has(key)) continue
          seen.add(key)
          pts.push({ x: px, y: ly, z: pz })
          rawAtoms.push({
            x: px,
            y: ly,
            z: pz,
            radiusCompactA: rCompact * 1.15,
            radiusExplodedA: Math.min(0.32, rCompact * 0.48),
            colorHex: sp0.colorHex,
            symbol: sp0.symbol,
            label: sp0.label,
          })
        }
      }
    }
    layersAtoms.push(pts)
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z)
        if (d > ccBond * 0.75 && d < ccBond * 1.25) {
          bonds.push({
            from: [pts[i].x, pts[i].y, pts[i].z],
            to: [pts[j].x, pts[j].y, pts[j].z],
            colorA: sp0.colorHex,
            colorB: sp0.colorHex,
            labelA: sp0.label,
            labelB: sp0.label,
          })
        }
      }
    }
  }

  // Subtle interlayer van der Waals guides for directly aligned atoms between A layers & B
  for (let lIdx = 0; lIdx < layersAtoms.length - 1; lIdx++) {
    const lower = layersAtoms[lIdx]
    const upper = layersAtoms[lIdx + 1]
    for (const p of lower) {
      for (const q of upper) {
        const dxz = Math.hypot(p.x - q.x, p.z - q.z)
        if (dxz < 0.25 && Math.hypot(p.x, p.z) < a * 1.35) {
          bonds.push({
            from: [p.x, p.y, p.z],
            to: [q.x, q.y, q.z],
            colorA: '#52525b',
            colorB: '#52525b',
            labelA: sp0.label,
            labelB: sp0.label,
            dashed: true,
          })
        }
      }
    }
  }

  const prismRadius = repeat === 1 ? ccBond * 2.15 : ccBond * 3.1
  const edges = makeHexPrismEdges(0, 0, 0, prismRadius, c)
  let boundingRadiusA = 2.0
  for (const at of rawAtoms) {
    boundingRadiusA = Math.max(
      boundingRadiusA,
      Math.hypot(at.x, at.y, at.z) + at.radiusCompactA,
    )
  }

  return {
    atoms: rawAtoms,
    bonds,
    edges,
    tangency:
      layersAtoms[1] && layersAtoms[1].length >= 2
        ? {
            from: [0, 0, 0],
            to: [ccBond, 0, 0],
            label: crystal.tangencyFormula,
          }
        : null,
    interstitialSites: [],
    clipPlanes: repeat === 1 ? makeHexClipPlanes(prismRadius, c) : [],
    boundingRadiusA,
  }
}

function buildCalciteCrystal(
  crystal: CrystalRecord,
  repeat: 1 | 2,
): CrystalCellGeometry {
  const a = crystal.aPm / 100
  const alphaRad = ((crystal.alphaDeg ?? 101.9) * Math.PI) / 180
  const cosA = Math.cos(alphaRad)
  const h = a * Math.sqrt((1 + 2 * cosA) / 3)
  const R = a * Math.sqrt((2 * (1 - cosA)) / 3)

  const basis: Array<[number, number, number]> = [0, 1, 2].map((k) => {
    const ang = (k * 2 * Math.PI) / 3
    return [R * Math.cos(ang), h, R * Math.sin(ang)]
  })
  const [e1, e2, e3] = basis

  const centerShift: [number, number, number] = [
    0.5 * repeat * (e1[0] + e2[0] + e3[0]),
    0.5 * repeat * (e1[1] + e2[1] + e3[1]),
    0.5 * repeat * (e1[2] + e2[2] + e3[2]),
  ]

  const fracToPos = (fx: number, fy: number, fz: number): [number, number, number] => [
    fx * e1[0] + fy * e2[0] + fz * e3[0] - centerShift[0],
    fx * e1[1] + fy * e2[1] + fz * e3[1] - centerShift[1],
    fx * e1[2] + fy * e2[2] + fz * e3[2] - centerShift[2],
  ]

  const caSp: CrystalSpeciesSite = crystal.species[0] ?? {
    symbol: 'Ca',
    label: 'Ca²⁺',
    radiusPm: 100,
    colorHex: '#93c5fd',
  }
  const cSp: CrystalSpeciesSite = crystal.species[1] ?? {
    symbol: 'C',
    label: 'C',
    radiusPm: 67,
    colorHex: '#cbd5e1',
  }
  const oSp: CrystalSpeciesSite = crystal.species[2] ?? {
    symbol: 'O',
    label: 'O',
    radiusPm: 126,
    colorHex: '#f87171',
  }

  const corners: Array<[number, number, number]> = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ]
  const faces: Array<[number, number, number]> = [
    [0.5, 0.5, 0],
    [0.5, 0.5, 1],
    [0.5, 0, 0.5],
    [0.5, 1, 0.5],
    [0, 0.5, 0.5],
    [1, 0.5, 0.5],
  ]
  const edgesMid: Array<[number, number, number]> = [
    [0.5, 0, 0],
    [0.5, 1, 0],
    [0.5, 0, 1],
    [0.5, 1, 1],
    [0, 0.5, 0],
    [1, 0.5, 0],
    [0, 0.5, 1],
    [1, 0.5, 1],
    [0, 0, 0.5],
    [1, 0, 0.5],
    [0, 1, 0.5],
    [1, 1, 0.5],
  ]
  const edgePairs: Array<[[number, number, number], [number, number, number]]> = [
    [[0, 0, 0], [1, 0, 0]],
    [[1, 0, 0], [1, 1, 0]],
    [[1, 1, 0], [0, 1, 0]],
    [[0, 1, 0], [0, 0, 0]],
    [[0, 0, 1], [1, 0, 1]],
    [[1, 0, 1], [1, 1, 1]],
    [[1, 1, 1], [0, 1, 1]],
    [[0, 1, 1], [0, 0, 1]],
    [[0, 0, 0], [0, 0, 1]],
    [[1, 0, 0], [1, 0, 1]],
    [[1, 1, 0], [1, 1, 1]],
    [[0, 1, 0], [0, 1, 1]],
  ]

  const caMap = new Map<string, CrystalAtom3D>()
  const co3Seen = new Set<string>()
  const atoms: CrystalAtom3D[] = []
  const bonds: CrystalBond3D[] = []
  const edges: CrystalWireframeEdge[] = []
  const dCO = 1.28

  const addAtom = (
    x: number,
    y: number,
    z: number,
    sp: CrystalSpeciesSite,
    target?: Map<string, CrystalAtom3D>,
  ) => {
    const rCompact = sp.radiusPm / 100
    const rExploded = Math.max(0.24, Math.min(rCompact * 0.44, 0.52))
    const atom: CrystalAtom3D = {
      x,
      y,
      z,
      radiusCompactA: rCompact,
      radiusExplodedA: rExploded,
      colorHex: sp.colorHex,
      symbol: sp.symbol,
      label: sp.label,
    }
    if (target) {
      const key = `${Math.round(x * 100)}:${Math.round(y * 100)}:${Math.round(z * 100)}`
      if (!target.has(key)) target.set(key, atom)
    } else {
      atoms.push(atom)
    }
  }

  for (let ix = 0; ix < repeat; ix++) {
    for (let iy = 0; iy < repeat; iy++) {
      for (let iz = 0; iz < repeat; iz++) {
        for (const [p, q] of edgePairs) {
          edges.push({
            from: fracToPos(ix + p[0], iy + p[1], iz + p[2]),
            to: fracToPos(ix + q[0], iy + q[1], iz + q[2]),
          })
        }

        for (const [fx, fy, fz] of [...corners, ...faces]) {
          const [px, py, pz] = fracToPos(ix + fx, iy + fy, iz + fz)
          addAtom(px, py, pz, caSp, caMap)
        }

        const co3Centers: Array<[number, number, number]> = [
          ...edgesMid,
          [0.5, 0.5, 0.5],
        ]
        for (const [fx, fy, fz] of co3Centers) {
          const gx = ix + fx
          const gy = iy + fy
          const gz = iz + fz
          const key = `${Math.round(gx * 4)}:${Math.round(gy * 4)}:${Math.round(gz * 4)}`
          if (co3Seen.has(key)) continue
          co3Seen.add(key)

          const [cx, cy, cz] = fracToPos(gx, gy, gz)
          addAtom(cx, cy, cz, cSp)

          // Alternating 60° carbonate orientation across (111) layers perpendicular to optical axis Y
          const layerParity = Math.round(2 * (gx + gy + gz)) % 2
          const baseDeg = layerParity === 0 ? 30 : 90
          for (let m = 0; m < 3; m++) {
            const ang = ((baseDeg + m * 120) * Math.PI) / 180
            const ox = cx + Math.cos(ang) * dCO
            const oz = cz + Math.sin(ang) * dCO
            addAtom(ox, cy, oz, oSp)
            bonds.push({
              from: [cx, cy, cz],
              to: [ox, cy, oz],
              colorA: cSp.colorHex,
              colorB: oSp.colorHex,
              labelA: cSp.label,
              labelB: oSp.label,
            })
          }
        }
      }
    }
  }

  atoms.push(...caMap.values())

  // Build exact 6 clipping planes for the rhombohedron when repeat === 1
  const clipPlanes: CrystalClipPlaneSpec[] = []
  if (repeat === 1) {
    const planeTriplets: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [
      [e1, e2, e3],
      [e2, e3, e1],
      [e3, e1, e2],
    ]
    for (const [u, v, w] of planeTriplets) {
      let nx = u[1] * v[2] - u[2] * v[1]
      let ny = u[2] * v[0] - u[0] * v[2]
      let nz = u[0] * v[1] - u[1] * v[0]
      const nLen = Math.hypot(nx, ny, nz) || 1
      nx /= nLen
      ny /= nLen
      nz /= nLen
      let dotW = nx * w[0] + ny * w[1] + nz * w[2]
      if (dotW < 0) {
        nx = -nx
        ny = -ny
        nz = -nz
        dotW = -dotW
      }
      const halfProj = 0.5 * dotW + 1e-4
      clipPlanes.push({ normal: [nx, ny, nz], constant: halfProj })
      clipPlanes.push({ normal: [-nx, -ny, -nz], constant: halfProj })
    }
  }

  let boundingRadiusA = 2.5
  for (const at of atoms) {
    boundingRadiusA = Math.max(
      boundingRadiusA,
      Math.hypot(at.x, at.y, at.z) + at.radiusCompactA,
    )
  }

  return {
    atoms,
    bonds,
    edges,
    tangency:
      repeat === 1
        ? {
            from: fracToPos(0, 0, 0),
            to: fracToPos(1, 0, 0),
            label: crystal.tangencyFormula,
          }
        : null,
    interstitialSites: [],
    clipPlanes,
    boundingRadiusA,
  }
}

function boxEdges(
  cx: number,
  cy: number,
  cz: number,
  ax: number,
  ay: number,
  az: number,
): CrystalWireframeEdge[] {
  const hx = ax / 2
  const hy = ay / 2
  const hz = az / 2
  const c = (dx: number, dy: number, dz: number): [number, number, number] => [
    cx + dx * hx,
    cy + dy * hy,
    cz + dz * hz,
  ]
  const pairs: Array<[[number, number, number], [number, number, number]]> = [
    [[-1, -1, -1], [1, -1, -1]],
    [[1, -1, -1], [1, 1, -1]],
    [[1, 1, -1], [-1, 1, -1]],
    [[-1, 1, -1], [-1, -1, -1]],
    [[-1, -1, 1], [1, -1, 1]],
    [[1, -1, 1], [1, 1, 1]],
    [[1, 1, 1], [-1, 1, 1]],
    [[-1, 1, 1], [-1, -1, 1]],
    [[-1, -1, -1], [-1, -1, 1]],
    [[1, -1, -1], [1, -1, 1]],
    [[1, 1, -1], [1, 1, 1]],
    [[-1, 1, -1], [-1, 1, 1]],
  ]
  return pairs.map(([p, q]) => ({
    from: c(p[0], p[1], p[2]),
    to: c(q[0], q[1], q[2]),
  }))
}

function boxClipPlanes(ax: number, ay: number, az: number): CrystalClipPlaneSpec[] {
  const hx = ax / 2 + 1e-4
  const hy = ay / 2 + 1e-4
  const hz = az / 2 + 1e-4
  return [
    { normal: [1, 0, 0], constant: hx },
    { normal: [-1, 0, 0], constant: hx },
    { normal: [0, 1, 0], constant: hy },
    { normal: [0, -1, 0], constant: hy },
    { normal: [0, 0, 1], constant: hz },
    { normal: [0, 0, -1], constant: hz },
  ]
}

function buildRutileCrystal(
  crystal: CrystalRecord,
  repeat: 1 | 2,
): CrystalCellGeometry {
  const a = crystal.aPm / 100
  const c = (crystal.cPm ?? crystal.aPm * 0.644) / 100
  const mSp = crystal.species[0] ?? {
    symbol: 'Ti',
    label: 'Ti⁴⁺',
    radiusPm: 61,
    colorHex: '#94a3b8',
  }
  const oSp = crystal.species[1] ?? {
    symbol: 'O',
    label: 'O²⁻',
    radiusPm: 140,
    colorHex: '#f87171',
  }

  const u = 0.305
  const mSites: Array<[number, number, number]> = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
    [0.5, 0.5, 0.5],
  ]
  const oSites: Array<[number, number, number]> = [
    [u, 0, u],
    [1 - u, 0, 1 - u],
    [u, 1, u],
    [1 - u, 1, 1 - u],
    [0.5 + u, 0.5, 0.5 - u],
    [0.5 - u, 0.5, 0.5 + u],
  ]

  const cellOffsets: Array<[number, number, number]> =
    repeat === 1
      ? [[0, 0, 0]]
      : [
          [-0.5, -0.5, -0.5],
          [0.5, -0.5, -0.5],
          [-0.5, 0.5, -0.5],
          [-0.5, -0.5, 0.5],
          [0.5, 0.5, -0.5],
          [0.5, -0.5, 0.5],
          [-0.5, 0.5, 0.5],
          [0.5, 0.5, 0.5],
        ]

  const rawAtoms: CrystalAtom3D[] = []
  const edges: CrystalWireframeEdge[] = []
  for (const [ox, oy, oz] of cellOffsets) {
    edges.push(...boxEdges(ox * a, oy * c, oz * a, a, c, a))
    for (const [fx, fy, fz] of mSites) {
      const rCompact = mSp.radiusPm / 100
      rawAtoms.push({
        x: (ox + fx - 0.5) * a,
        y: (oy + fy - 0.5) * c,
        z: (oz + fz - 0.5) * a,
        radiusCompactA: rCompact,
        radiusExplodedA: Math.max(0.24, Math.min(rCompact * 0.55, 0.44)),
        colorHex: mSp.colorHex,
        symbol: mSp.symbol,
        label: mSp.label,
      })
    }
    for (const [fx, fy, fz] of oSites) {
      const rCompact = oSp.radiusPm / 100
      rawAtoms.push({
        x: (ox + fx - 0.5) * a,
        y: (oy + fy - 0.5) * c,
        z: (oz + fz - 0.5) * a,
        radiusCompactA: rCompact,
        radiusExplodedA: Math.max(0.22, Math.min(rCompact * 0.36, 0.4)),
        colorHex: oSp.colorHex,
        symbol: oSp.symbol,
        label: oSp.label,
      })
    }
  }

  const { atoms, bonds } = dedupeAndConnect(rawAtoms, 2.25, 0.4)
  const tiOBonds = bonds.filter((b) => b.colorA !== b.colorB)
  let boundingRadiusA = 2.0
  for (const at of atoms) {
    boundingRadiusA = Math.max(
      boundingRadiusA,
      Math.hypot(at.x, at.y, at.z) + at.radiusCompactA,
    )
  }

  return {
    atoms,
    bonds: tiOBonds,
    edges,
    tangency:
      repeat === 1
        ? {
            from: [-a / 2, -c / 2, -a / 2],
            to: [(u - 0.5) * a, -c / 2, (u - 0.5) * a],
            label: crystal.tangencyFormula,
          }
        : null,
    interstitialSites: [],
    clipPlanes: repeat === 1 ? boxClipPlanes(a, c, a) : [],
    boundingRadiusA,
  }
}

function buildPyriteCrystal(
  crystal: CrystalRecord,
  repeat: 1 | 2,
): CrystalCellGeometry {
  const a = crystal.aPm / 100
  const feSp = crystal.species[0] ?? {
    symbol: 'Fe',
    label: 'Fe²⁺',
    radiusPm: 78,
    colorHex: '#94a3b8',
  }
  const sSp = crystal.species[1] ?? {
    symbol: 'S',
    label: 'S',
    radiusPm: 120,
    colorHex: '#facc15',
  }

  const corners: Array<[number, number, number]> = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1],
    [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ]
  const faces: Array<[number, number, number]> = [
    [0.5, 0.5, 0], [0.5, 0.5, 1],
    [0.5, 0, 0.5], [0.5, 1, 0.5],
    [0, 0.5, 0.5], [1, 0.5, 0.5],
  ]
  const sCenters: Array<{ fx: number; fy: number; fz: number; dir: [number, number, number] }> = [
    { fx: 0.5, fy: 0.5, fz: 0.5, dir: [1, 1, 1] },
    { fx: 0.5, fy: 0, fz: 0, dir: [1, -1, -1] },
    { fx: 0.5, fy: 1, fz: 0, dir: [1, -1, -1] },
    { fx: 0.5, fy: 0, fz: 1, dir: [1, -1, -1] },
    { fx: 0.5, fy: 1, fz: 1, dir: [1, -1, -1] },
    { fx: 0, fy: 0.5, fz: 0, dir: [-1, 1, -1] },
    { fx: 1, fy: 0.5, fz: 0, dir: [-1, 1, -1] },
    { fx: 0, fy: 0.5, fz: 1, dir: [-1, 1, -1] },
    { fx: 1, fy: 0.5, fz: 1, dir: [-1, 1, -1] },
    { fx: 0, fy: 0, fz: 0.5, dir: [-1, -1, 1] },
    { fx: 1, fy: 0, fz: 0.5, dir: [-1, -1, 1] },
    { fx: 0, fy: 1, fz: 0.5, dir: [-1, -1, 1] },
    { fx: 1, fy: 1, fz: 0.5, dir: [-1, -1, 1] },
  ]

  const cellOffsets: Array<[number, number, number]> =
    repeat === 1
      ? [[0, 0, 0]]
      : [
          [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [-0.5, -0.5, 0.5],
          [0.5, 0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5],
        ]

  const rawMap = new Map<string, CrystalAtom3D>()
  const dimerBonds: CrystalBond3D[] = []
  const dimerSeen = new Set<string>()
  const edges: CrystalWireframeEdge[] = []
  const delta = 0.115 / SQRT3

  const pushUnique = (atom: CrystalAtom3D) => {
    const key = `${Math.round(atom.x * 100)}:${Math.round(atom.y * 100)}:${Math.round(atom.z * 100)}:${atom.label}`
    if (!rawMap.has(key)) rawMap.set(key, atom)
  }

  for (const [ox, oy, oz] of cellOffsets) {
    edges.push(...cubicBoxEdges(ox * a, oy * a, oz * a, a))
    for (const [fx, fy, fz] of [...corners, ...faces]) {
      const rCompact = feSp.radiusPm / 100
      pushUnique({
        x: (ox + fx - 0.5) * a,
        y: (oy + fy - 0.5) * a,
        z: (oz + fz - 0.5) * a,
        radiusCompactA: rCompact,
        radiusExplodedA: Math.max(0.24, Math.min(rCompact * 0.48, 0.42)),
        colorHex: feSp.colorHex,
        symbol: feSp.symbol,
        label: feSp.label,
      })
    }
    for (const sc of sCenters) {
      const gx = ox + sc.fx
      const gy = oy + sc.fy
      const gz = oz + sc.fz
      const dKey = `${Math.round(gx * 4)}:${Math.round(gy * 4)}:${Math.round(gz * 4)}`
      if (dimerSeen.has(dKey)) continue
      dimerSeen.add(dKey)
      const [dx, dy, dz] = sc.dir
      const rCompact = sSp.radiusPm / 100
      const rExploded = Math.max(0.24, Math.min(rCompact * 0.42, 0.4))
      const p1: [number, number, number] = [
        (gx - 0.5 - dx * delta) * a,
        (gy - 0.5 - dy * delta) * a,
        (gz - 0.5 - dz * delta) * a,
      ]
      const p2: [number, number, number] = [
        (gx - 0.5 + dx * delta) * a,
        (gy - 0.5 + dy * delta) * a,
        (gz - 0.5 + dz * delta) * a,
      ]
      pushUnique({
        x: p1[0],
        y: p1[1],
        z: p1[2],
        radiusCompactA: rCompact,
        radiusExplodedA: rExploded,
        colorHex: sSp.colorHex,
        symbol: sSp.symbol,
        label: sSp.label,
      })
      pushUnique({
        x: p2[0],
        y: p2[1],
        z: p2[2],
        radiusCompactA: rCompact,
        radiusExplodedA: rExploded,
        colorHex: sSp.colorHex,
        symbol: sSp.symbol,
        label: sSp.label,
      })
      dimerBonds.push({
        from: p1,
        to: p2,
        colorA: sSp.colorHex,
        colorB: sSp.colorHex,
        labelA: sSp.label,
        labelB: sSp.label,
      })
    }
  }

  const { atoms, bonds } = dedupeAndConnect([...rawMap.values()], a * 0.45, 0.4)
  const feSBonds = bonds.filter((b) => b.colorA !== b.colorB)
  let boundingRadiusA = 2.0
  for (const at of atoms) {
    boundingRadiusA = Math.max(
      boundingRadiusA,
      Math.hypot(at.x, at.y, at.z) + at.radiusCompactA,
    )
  }

  return {
    atoms,
    bonds: [...feSBonds, ...dimerBonds],
    edges,
    tangency:
      repeat === 1
        ? {
            from: [-0.5 * a, -0.5 * a, -0.5 * a],
            to: [0, -0.5 * a, -0.5 * a],
            label: crystal.tangencyFormula,
          }
        : null,
    interstitialSites: [],
    clipPlanes: repeat === 1 ? cubicClipPlanes(a) : [],
    boundingRadiusA,
  }
}

function buildIceCrystal(
  crystal: CrystalRecord,
  repeat: 1 | 2,
): CrystalCellGeometry {
  const a = crystal.aPm / 100
  const c = (crystal.cPm ?? 7.356 * 100) / 100
  const oSp = crystal.species[0] ?? {
    symbol: 'O',
    label: 'O',
    radiusPm: 140,
    colorHex: '#f87171',
  }
  const hSp = crystal.species[1] ?? {
    symbol: 'H',
    label: 'H',
    radiusPm: 46,
    colorHex: '#f4f4f5',
  }

  // Build puckered 6-ring wurtzite oxygen bilayer pairs along Y
  const offsets: Array<[number, number, number]> =
    repeat === 1
      ? [[0, 0, 0]]
      : [
          [-a * 0.9, 0, -a * 0.55],
          [a * 0.9, 0, -a * 0.55],
          [0, 0, a * 1.05],
        ]

  const oRingR = a / SQRT3
  const pucker = c / 16
  const yMidLevels = [-c * 0.34, c * 0.16]
  const rawO: CrystalAtom3D[] = []
  const edges: CrystalWireframeEdge[] = []

  for (const [ox, oy, oz] of offsets) {
    edges.push(...makeHexPrismEdges(ox, oy, oz, a, c))
    for (const yBase of yMidLevels) {
      for (let k = 0; k < 6; k++) {
        const ang = (k * Math.PI) / 3 + Math.PI / 6
        const dy = k % 2 === 0 ? -pucker : pucker
        rawO.push({
          x: ox + Math.cos(ang) * oRingR,
          y: oy + yBase + dy,
          z: oz + Math.sin(ang) * oRingR,
          radiusCompactA: oSp.radiusPm / 100 * 0.85,
          radiusExplodedA: 0.34,
          colorHex: oSp.colorHex,
          symbol: oSp.symbol,
          label: oSp.label,
        })
      }
    }
  }

  const { atoms: oAtoms, bonds: ooLinks } = dedupeAndConnect(rawO, 2.95, 1.8)
  const atoms: CrystalAtom3D[] = [...oAtoms]
  const bonds: CrystalBond3D[] = []

  // Place H atoms cleanly along every O...O link (1 covalent O-H + 1 dashed H...O bond)
  for (const link of ooLinks) {
    const dx = link.to[0] - link.from[0]
    const dy = link.to[1] - link.from[1]
    const dz = link.to[2] - link.from[2]
    const d = Math.hypot(dx, dy, dz)
    if (d < 1.5) continue
    const frac = 0.97 / d
    const hx = link.from[0] + dx * frac
    const hy = link.from[1] + dy * frac
    const hz = link.from[2] + dz * frac
    atoms.push({
      x: hx,
      y: hy,
      z: hz,
      radiusCompactA: hSp.radiusPm / 100 * 1.15,
      radiusExplodedA: 0.2,
      colorHex: hSp.colorHex,
      symbol: hSp.symbol,
      label: hSp.label,
    })
    bonds.push({
      from: link.from,
      to: [hx, hy, hz],
      colorA: oSp.colorHex,
      colorB: hSp.colorHex,
      labelA: oSp.label,
      labelB: hSp.label,
    })
    bonds.push({
      from: [hx, hy, hz],
      to: link.to,
      colorA: '#38bdf8',
      colorB: '#38bdf8',
      labelA: hSp.label,
      labelB: oSp.label,
      dashed: true,
    })
  }

  let boundingRadiusA = 2.0
  for (const at of atoms) {
    boundingRadiusA = Math.max(
      boundingRadiusA,
      Math.hypot(at.x, at.y, at.z) + at.radiusCompactA,
    )
  }

  return {
    atoms,
    bonds,
    edges,
    tangency: ooLinks[0]
      ? {
          from: ooLinks[0].from,
          to: ooLinks[0].to,
          label: crystal.tangencyFormula,
        }
      : null,
    interstitialSites: [],
    clipPlanes: repeat === 1 ? makeHexClipPlanes(a, c) : [],
    boundingRadiusA,
  }
}

export function buildCrystalCellGeometry(
  crystal: CrystalRecord,
  repeat: 1 | 2 = 1,
): CrystalCellGeometry {
  if (crystal.latticeType === 'calcite') {
    return buildCalciteCrystal(crystal, repeat)
  }
  if (crystal.latticeType === 'rutile') {
    return buildRutileCrystal(crystal, repeat)
  }
  if (crystal.latticeType === 'pyrite') {
    return buildPyriteCrystal(crystal, repeat)
  }
  if (crystal.latticeType === 'ice') {
    return buildIceCrystal(crystal, repeat)
  }
  if (crystal.systemFr === 'Hexagonal') {
    return buildHexagonalCrystal(crystal, repeat)
  }

  const a = crystal.aPm / 100
  const { sites, interstitial, tangency } = getCubicFractionalSites(crystal)

  const cellOffsets: Array<[number, number, number]> =
    repeat === 1
      ? [[0, 0, 0]]
      : [
          [-0.5, -0.5, -0.5],
          [0.5, -0.5, -0.5],
          [-0.5, 0.5, -0.5],
          [-0.5, -0.5, 0.5],
          [0.5, 0.5, -0.5],
          [0.5, -0.5, 0.5],
          [-0.5, 0.5, 0.5],
          [0.5, 0.5, 0.5],
        ]

  const rawAtoms: CrystalAtom3D[] = []
  const edges: CrystalWireframeEdge[] = []

  for (const [ox, oy, oz] of cellOffsets) {
    edges.push(...cubicBoxEdges(ox * a, oy * a, oz * a, a))
    for (const site of sites) {
      const sp = crystal.species[site.speciesIdx] ?? crystal.species[0]
      const rCompact = sp ? sp.radiusPm / 100 : a * 0.25
      const rExploded = Math.max(0.24, Math.min(rCompact * 0.42, a * 0.14))
      rawAtoms.push({
        x: (ox + site.fx - 0.5) * a,
        y: (oy + site.fy - 0.5) * a,
        z: (oz + site.fz - 0.5) * a,
        radiusCompactA: rCompact,
        radiusExplodedA: rExploded,
        colorHex: sp?.colorHex ?? crystal.colorHex,
        symbol: sp?.symbol ?? crystal.formula,
        label: sp?.label ?? crystal.formula,
      })
    }
  }

  const bondCutoffA =
    crystal.latticeType === 'diamond' ||
    crystal.latticeType === 'zincblende' ||
    crystal.latticeType === 'fluorite'
      ? (a * SQRT3) / 4 * 1.1
      : crystal.latticeType === 'nacl' || crystal.latticeType === 'perovskite'
        ? a * 0.54
        : crystal.latticeType === 'cscl' || crystal.latticeType === 'bcc'
          ? (a * SQRT3) / 2 * 1.08
          : crystal.latticeType === 'fcc'
            ? (a * SQRT2) / 2 * 1.05
            : a * 1.05

  const { atoms, bonds } = dedupeAndConnect(rawAtoms, bondCutoffA, 0.4)

  // Avoid visual clutter on supercells of dense ionic lattices by filtering non-hetero bonds
  const filteredBonds =
    crystal.latticeType === 'nacl' ||
    crystal.latticeType === 'cscl' ||
    crystal.latticeType === 'fluorite' ||
    crystal.latticeType === 'zincblende' ||
    crystal.latticeType === 'perovskite'
      ? bonds.filter((b) => b.colorA !== b.colorB)
      : bonds

  const interstitialSites =
    repeat === 1
      ? interstitial.map((s) => ({
          x: s.x * a,
          y: s.y * a,
          z: s.z * a,
          kind: s.kind,
        }))
      : []

  let boundingRadiusA = a * SQRT3 * 0.55 * repeat
  for (const at of atoms) {
    boundingRadiusA = Math.max(
      boundingRadiusA,
      Math.hypot(at.x, at.y, at.z) + at.radiusCompactA,
    )
  }

  return {
    atoms,
    bonds: filteredBonds,
    edges,
    tangency: repeat === 1 ? tangency(a) : null,
    interstitialSites,
    clipPlanes: repeat === 1 ? cubicClipPlanes(a) : [],
    boundingRadiusA,
  }
}

export interface ComputedCrystalMetrics {
  cellVolumeA3: number
  cellVolumeCm3: number
  theoreticalDensityGPerCm3: number
  theoreticalPackingPct: number
}

export function computeCrystalMetrics(crystal: CrystalRecord): ComputedCrystalMetrics {
  const aA = crystal.aPm / 100
  const bA = (crystal.bPm ?? crystal.aPm) / 100
  const cA = (crystal.cPm ?? crystal.aPm) / 100
  let cellVolumeA3: number
  if (crystal.systemFr === 'Hexagonal') {
    cellVolumeA3 = (SQRT3 / 2) * aA * aA * cA
  } else if (crystal.systemFr === 'Trigonal' && crystal.alphaDeg) {
    const cosA = Math.cos((crystal.alphaDeg * Math.PI) / 180)
    cellVolumeA3 =
      aA * aA * aA * Math.sqrt(Math.max(1e-6, 1 - 3 * cosA * cosA + 2 * cosA * cosA * cosA))
  } else if (crystal.systemFr === 'Tétragonal') {
    cellVolumeA3 = aA * aA * cA
  } else if (crystal.systemFr === 'Orthorhombique') {
    cellVolumeA3 = aA * bA * cA
  } else {
    cellVolumeA3 = aA * aA * aA
  }
  const cellVolumeCm3 = cellVolumeA3 * 1e-24
  const theoreticalDensityGPerCm3 =
    (crystal.formulaUnitsZ * crystal.molarMassGPerMol) / (AVOGADRO_CONST * cellVolumeCm3)

  return {
    cellVolumeA3,
    cellVolumeCm3,
    theoreticalDensityGPerCm3,
    theoreticalPackingPct: crystal.packingEfficiencyPct,
  }
}
