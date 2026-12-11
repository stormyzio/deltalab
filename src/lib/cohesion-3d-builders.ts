import * as THREE from 'three'
import type {
  DissolutionIonProduct,
  MolecularGeometryKind,
  SolventId,
} from './solid-cohesion'

export interface CohesionPickMeta {
  unitId: string
  unitKind: 'solute' | 'solvent'
  unitIdx: number
  atomSymbol: string
  polarityTag?: string
  entityTitleFr: string
  atomRoleFr: string
  accentHex: string
  /** Relative local position inside unit (used for pin/callout anchoring). */
  localOffset: THREE.Vector3
  atomRadius: number
}

export interface LocalAtomAnchor {
  pos: THREE.Vector3
  radius: number
  label: string
  polarity?: 'pos' | 'neg' | 'neutral'
  mesh: THREE.Mesh
}

export interface UnitBuildResult {
  group: THREE.Group
  donors: LocalAtomAnchor[]
  acceptors: LocalAtomAnchor[]
  apolarAtoms: LocalAtomAnchor[]
  atoms: LocalAtomAnchor[]
  pickables: THREE.Mesh[]
  effectiveRadius: number
}

export interface SharedGeos {
  sphere: THREE.SphereGeometry
  cyl: THREE.CylinderGeometry
  ring: THREE.TorusGeometry
}

export interface CohesionMaterials {
  oxygen: THREE.Material
  hydrogen: THREE.Material
  carbon: THREE.Material
  nitrogen: THREE.Material
  iodine: THREE.Material
  sulfur: THREE.Material
  chlorine: THREE.Material
  manganese: THREE.Material
  bond: THREE.Material
}

export function createCohesionMaterials(
  trackMat: <T extends THREE.Material>(m: T) => T,
): CohesionMaterials {
  return {
    oxygen: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        roughness: 0.24,
        metalness: 0.06,
        clearcoat: 0.4,
      }),
    ),
    hydrogen: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#f4f4f5',
        roughness: 0.26,
        metalness: 0.04,
        clearcoat: 0.35,
      }),
    ),
    carbon: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#52525b',
        roughness: 0.34,
        metalness: 0.14,
      }),
    ),
    nitrogen: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#3b82f6',
        roughness: 0.25,
        metalness: 0.08,
        clearcoat: 0.3,
      }),
    ),
    iodine: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#7e22ce',
        roughness: 0.24,
        metalness: 0.22,
        clearcoat: 0.4,
      }),
    ),
    sulfur: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#eab308',
        roughness: 0.28,
        metalness: 0.12,
        clearcoat: 0.35,
      }),
    ),
    chlorine: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#22c55e',
        roughness: 0.25,
        metalness: 0.1,
        clearcoat: 0.35,
      }),
    ),
    manganese: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#9333ea',
        roughness: 0.24,
        metalness: 0.25,
        clearcoat: 0.4,
      }),
    ),
    bond: trackMat(
      new THREE.MeshStandardMaterial({
        color: '#d4d4d8',
        roughness: 0.38,
        metalness: 0.22,
      }),
    ),
  }
}

const UP_AXIS = new THREE.Vector3(0, 1, 0)
const BOND_DIR = new THREE.Vector3()

function addBondCylinder(
  parent: THREE.Group,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  geo: THREE.CylinderGeometry,
  mat: THREE.Material,
) {
  BOND_DIR.subVectors(p2, p1)
  const len = BOND_DIR.length()
  if (len < 1e-5) return
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5)
  mesh.scale.set(radius, len, radius)
  mesh.quaternion.setFromUnitVectors(UP_AXIS, BOND_DIR.divideScalar(len))
  parent.add(mesh)
}

function addDoubleBondCylinder(
  parent: THREE.Group,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  offset: number,
  geo: THREE.CylinderGeometry,
  mat: THREE.Material,
) {
  const axis = new THREE.Vector3().subVectors(p2, p1).normalize()
  const ref = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)
  const perp = new THREE.Vector3().crossVectors(axis, ref).normalize().multiplyScalar(offset)
  addBondCylinder(parent, p1.clone().add(perp), p2.clone().add(perp), radius, geo, mat)
  addBondCylinder(parent, p1.clone().sub(perp), p2.clone().sub(perp), radius, geo, mat)
}

function addAtomMesh(
  parent: THREE.Group,
  geos: SharedGeos,
  mat: THREE.Material,
  pos: THREE.Vector3,
  radius: number,
  pickMeta: Omit<CohesionPickMeta, 'localOffset' | 'atomRadius'>,
  pickables: THREE.Mesh[],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geos.sphere, mat)
  mesh.position.copy(pos)
  mesh.scale.setScalar(radius)
  const fullMeta: CohesionPickMeta = {
    ...pickMeta,
    localOffset: pos.clone(),
    atomRadius: radius,
  }
  mesh.userData.pickMeta = fullMeta
  parent.add(mesh)
  pickables.push(mesh)
  return mesh
}

function formatChargeTag(q: number): string {
  if (q === 0) return 'neutre'
  if (q === 1) return '+1'
  if (q === -1) return '−1'
  return q > 0 ? `+${q}` : `−${Math.abs(q)}`
}

const TETRA_VERTICES = [
  new THREE.Vector3(1, 1, 1).normalize(),
  new THREE.Vector3(-1, -1, 1).normalize(),
  new THREE.Vector3(-1, 1, -1).normalize(),
  new THREE.Vector3(1, -1, -1).normalize(),
]

export function buildIonGroup(
  ion: DissolutionIonProduct,
  ionMat: THREE.Material,
  geos: SharedGeos,
  mats: CohesionMaterials,
  opts: {
    unitId: string
    unitKind: 'solute'
    unitIdx: number
    entityTitleFr: string
    atomRoleFr: string
    scale?: number
  },
): UnitBuildResult {
  const g = new THREE.Group()
  const donors: LocalAtomAnchor[] = []
  const acceptors: LocalAtomAnchor[] = []
  const apolarAtoms: LocalAtomAnchor[] = []
  const atoms: LocalAtomAnchor[] = []
  const pickables: THREE.Mesh[] = []
  const scale = opts.scale ?? 1
  const geom = ion.geometry ?? 'sphere'
  const chargeTag = formatChargeTag(ion.charge)

  if (geom === 'sphere') {
    const r = ion.radiusScale
    const mesh = addAtomMesh(
      g,
      geos,
      ionMat,
      new THREE.Vector3(0, 0, 0),
      r,
      {
        unitId: opts.unitId,
        unitKind: opts.unitKind,
        unitIdx: opts.unitIdx,
        atomSymbol: ion.formula,
        polarityTag: chargeTag,
        entityTitleFr: opts.entityTitleFr,
        atomRoleFr: opts.atomRoleFr,
        accentHex: ion.colorHex,
      },
      pickables,
    )
    const anchor: LocalAtomAnchor = {
      pos: new THREE.Vector3(0, 0, 0),
      radius: r,
      label: ion.formula,
      polarity: ion.charge > 0 ? 'pos' : 'neg',
      mesh,
    }
    atoms.push(anchor)
    if (ion.charge > 0) donors.push(anchor)
    else acceptors.push(anchor)
    g.scale.setScalar(scale)
    return {
      group: g,
      donors,
      acceptors,
      apolarAtoms,
      atoms,
      pickables,
      effectiveRadius: r * scale,
    }
  }

  if (geom === 'tetrahedral_so4' || geom === 'tetrahedral_mno4') {
    const isMn = geom === 'tetrahedral_mno4'
    const centerSymbol = isMn ? 'Mn' : 'S'
    const centerMat = isMn ? mats.manganese : mats.sulfur
    const centerPos = new THREE.Vector3(0, 0, 0)
    const centerMesh = addAtomMesh(
      g,
      geos,
      centerMat,
      centerPos,
      0.17,
      {
        unitId: opts.unitId,
        unitKind: opts.unitKind,
        unitIdx: opts.unitIdx,
        atomSymbol: centerSymbol,
        polarityTag: chargeTag,
        entityTitleFr: opts.entityTitleFr,
        atomRoleFr: `Atome central de l’ion ${ion.formula}`,
        accentHex: ion.colorHex,
      },
      pickables,
    )
    atoms.push({
      pos: centerPos,
      radius: 0.17,
      label: centerSymbol,
      polarity: 'neutral',
      mesh: centerMesh,
    })

    for (const v of TETRA_VERTICES) {
      const oPos = v.clone().multiplyScalar(0.32)
      const oMesh = addAtomMesh(
        g,
        geos,
        mats.oxygen,
        oPos,
        0.135,
        {
          unitId: opts.unitId,
          unitKind: opts.unitKind,
          unitIdx: opts.unitIdx,
          atomSymbol: 'O',
          polarityTag: 'δ⁻',
          entityTitleFr: opts.entityTitleFr,
          atomRoleFr: `Oxygène périphérique porteur de charge négative (${ion.formula})`,
          accentHex: '#ef4444',
        },
        pickables,
      )
      addBondCylinder(g, centerPos, oPos, 0.032, geos.cyl, mats.bond)
      const oAnchor: LocalAtomAnchor = {
        pos: oPos,
        radius: 0.135,
        label: 'O (δ⁻)',
        polarity: 'neg',
        mesh: oMesh,
      }
      acceptors.push(oAnchor)
      atoms.push(oAnchor)
    }
    g.scale.setScalar(scale)
    return {
      group: g,
      donors,
      acceptors,
      apolarAtoms,
      atoms,
      pickables,
      effectiveRadius: 0.44 * scale,
    }
  }

  if (geom === 'tetrahedral_nh4') {
    const nPos = new THREE.Vector3(0, 0, 0)
    const nMesh = addAtomMesh(
      g,
      geos,
      mats.nitrogen,
      nPos,
      0.16,
      {
        unitId: opts.unitId,
        unitKind: opts.unitKind,
        unitIdx: opts.unitIdx,
        atomSymbol: 'N',
        polarityTag: '+1',
        entityTitleFr: opts.entityTitleFr,
        atomRoleFr: 'Azote central du cation ammonium NH₄⁺',
        accentHex: '#3b82f6',
      },
      pickables,
    )
    atoms.push({ pos: nPos, radius: 0.16, label: 'N', polarity: 'pos', mesh: nMesh })

    for (const v of TETRA_VERTICES) {
      const hPos = v.clone().multiplyScalar(0.28)
      const hMesh = addAtomMesh(
        g,
        geos,
        mats.hydrogen,
        hPos,
        0.095,
        {
          unitId: opts.unitId,
          unitKind: opts.unitKind,
          unitIdx: opts.unitIdx,
          atomSymbol: 'H',
          polarityTag: 'δ⁺',
          entityTitleFr: opts.entityTitleFr,
          atomRoleFr: 'Hydrogène donneur de pont H (NH₄⁺)',
          accentHex: '#e4e4e7',
        },
        pickables,
      )
      addBondCylinder(g, nPos, hPos, 0.028, geos.cyl, mats.bond)
      const hAnchor: LocalAtomAnchor = {
        pos: hPos,
        radius: 0.095,
        label: 'H (δ⁺)',
        polarity: 'pos',
        mesh: hMesh,
      }
      donors.push(hAnchor)
      atoms.push(hAnchor)
    }
    g.scale.setScalar(scale)
    return {
      group: g,
      donors,
      acceptors,
      apolarAtoms,
      atoms,
      pickables,
      effectiveRadius: 0.37 * scale,
    }
  }

  if (geom === 'trigonal_no3' || geom === 'trigonal_co3') {
    const isNitrate = geom === 'trigonal_no3'
    const cPos = new THREE.Vector3(0, 0, 0)
    const cMesh = addAtomMesh(
      g,
      geos,
      isNitrate ? mats.nitrogen : mats.carbon,
      cPos,
      0.145,
      {
        unitId: opts.unitId,
        unitKind: opts.unitKind,
        unitIdx: opts.unitIdx,
        atomSymbol: isNitrate ? 'N' : 'C',
        polarityTag: chargeTag,
        entityTitleFr: opts.entityTitleFr,
        atomRoleFr: `Atome central de l’ion plan trigonal ${ion.formula}`,
        accentHex: ion.colorHex,
      },
      pickables,
    )
    atoms.push({
      pos: cPos,
      radius: 0.145,
      label: isNitrate ? 'N' : 'C',
      polarity: 'neutral',
      mesh: cMesh,
    })

    for (let k = 0; k < 3; k += 1) {
      const ang = (k * 2 * Math.PI) / 3
      const oPos = new THREE.Vector3(Math.cos(ang) * 0.3, 0, Math.sin(ang) * 0.3)
      const oMesh = addAtomMesh(
        g,
        geos,
        mats.oxygen,
        oPos,
        0.135,
        {
          unitId: opts.unitId,
          unitKind: opts.unitKind,
          unitIdx: opts.unitIdx,
          atomSymbol: 'O',
          polarityTag: 'δ⁻',
          entityTitleFr: opts.entityTitleFr,
          atomRoleFr: `Oxygène périphérique négatif (${ion.formula})`,
          accentHex: '#ef4444',
        },
        pickables,
      )
      addBondCylinder(g, cPos, oPos, 0.032, geos.cyl, mats.bond)
      const oAnchor: LocalAtomAnchor = {
        pos: oPos,
        radius: 0.135,
        label: 'O (δ⁻)',
        polarity: 'neg',
        mesh: oMesh,
      }
      acceptors.push(oAnchor)
      atoms.push(oAnchor)
    }
    g.scale.setScalar(scale)
    return {
      group: g,
      donors,
      acceptors,
      apolarAtoms,
      atoms,
      pickables,
      effectiveRadius: 0.42 * scale,
    }
  }

  // diatomic_oh
  const oPos = new THREE.Vector3(-0.08, 0, 0)
  const hPos = new THREE.Vector3(0.18, 0, 0)
  const oMesh = addAtomMesh(
    g,
    geos,
    mats.oxygen,
    oPos,
    0.19,
    {
      unitId: opts.unitId,
      unitKind: opts.unitKind,
      unitIdx: opts.unitIdx,
      atomSymbol: 'O⁻',
      polarityTag: '−1',
      entityTitleFr: opts.entityTitleFr,
      atomRoleFr: 'Oxygène porteur de la charge négative (OH⁻)',
      accentHex: '#ef4444',
    },
    pickables,
  )
  const hMesh = addAtomMesh(
    g,
    geos,
    mats.hydrogen,
    hPos,
    0.11,
    {
      unitId: opts.unitId,
      unitKind: opts.unitKind,
      unitIdx: opts.unitIdx,
      atomSymbol: 'H',
      polarityTag: 'δ⁺',
      entityTitleFr: opts.entityTitleFr,
      atomRoleFr: 'Hydrogène lié à O dans OH⁻',
      accentHex: '#e4e4e7',
    },
    pickables,
  )
  addBondCylinder(g, oPos, hPos, 0.038, geos.cyl, mats.bond)
  const oAnchor: LocalAtomAnchor = {
    pos: oPos,
    radius: 0.19,
    label: 'O⁻',
    polarity: 'neg',
    mesh: oMesh,
  }
  const hAnchor: LocalAtomAnchor = {
    pos: hPos,
    radius: 0.11,
    label: 'H',
    polarity: 'pos',
    mesh: hMesh,
  }
  acceptors.push(oAnchor)
  donors.push(hAnchor)
  atoms.push(oAnchor, hAnchor)
  g.scale.setScalar(scale)
  return {
    group: g,
    donors,
    acceptors,
    apolarAtoms,
    atoms,
    pickables,
    effectiveRadius: 0.34 * scale,
  }
}

export function buildMoleculeGroup(
  geomKind: MolecularGeometryKind,
  geos: SharedGeos,
  mats: CohesionMaterials,
  opts: {
    unitId: string
    unitKind: 'solute' | 'solvent'
    unitIdx: number
    entityTitleFr: string
    scale?: number
  },
): UnitBuildResult {
  const g = new THREE.Group()
  const donors: LocalAtomAnchor[] = []
  const acceptors: LocalAtomAnchor[] = []
  const apolarAtoms: LocalAtomAnchor[] = []
  const atoms: LocalAtomAnchor[] = []
  const pickables: THREE.Mesh[] = []
  const scale = opts.scale ?? 1
  let effectiveRadius = 0.35

  const baseMeta = {
    unitId: opts.unitId,
    unitKind: opts.unitKind,
    unitIdx: opts.unitIdx,
    entityTitleFr: opts.entityTitleFr,
  }

  if (geomKind === 'water') {
    // O at -Z (-0.09), H at +Z (+0.16) so -Z faces cations and +Z faces anions
    const oPos = new THREE.Vector3(0, 0, -0.09)
    const h1Pos = new THREE.Vector3(-0.22, 0, 0.16)
    const h2Pos = new THREE.Vector3(0.22, 0, 0.16)
    const o = addAtomMesh(
      g,
      geos,
      mats.oxygen,
      oPos,
      0.165,
      {
        ...baseMeta,
        atomSymbol: 'O',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Oxygène (pôle négatif δ⁻ : attire cations / forme ponts H)',
        accentHex: '#ef4444',
      },
      pickables,
    )
    const h1 = addAtomMesh(
      g,
      geos,
      mats.hydrogen,
      h1Pos,
      0.105,
      {
        ...baseMeta,
        atomSymbol: 'H',
        polarityTag: 'δ⁺',
        atomRoleFr: 'Hydrogène (pôle positif δ⁺ : attire anions / donneur pont H)',
        accentHex: '#e4e4e7',
      },
      pickables,
    )
    const h2 = addAtomMesh(
      g,
      geos,
      mats.hydrogen,
      h2Pos,
      0.105,
      {
        ...baseMeta,
        atomSymbol: 'H',
        polarityTag: 'δ⁺',
        atomRoleFr: 'Hydrogène (pôle positif δ⁺ : attire anions / donneur pont H)',
        accentHex: '#e4e4e7',
      },
      pickables,
    )
    addBondCylinder(g, oPos, h1Pos, 0.04, geos.cyl, mats.bond)
    addBondCylinder(g, oPos, h2Pos, 0.04, geos.cyl, mats.bond)

    const oAnchor: LocalAtomAnchor = {
      pos: oPos,
      radius: 0.165,
      label: 'O (δ⁻)',
      polarity: 'neg',
      mesh: o,
    }
    const h1Anchor: LocalAtomAnchor = {
      pos: h1Pos,
      radius: 0.105,
      label: 'H (δ⁺)',
      polarity: 'pos',
      mesh: h1,
    }
    const h2Anchor: LocalAtomAnchor = {
      pos: h2Pos,
      radius: 0.105,
      label: 'H (δ⁺)',
      polarity: 'pos',
      mesh: h2,
    }
    acceptors.push(oAnchor)
    donors.push(h1Anchor, h2Anchor)
    atoms.push(oAnchor, h1Anchor, h2Anchor)
    effectiveRadius = 0.34
  } else if (geomKind === 'diatomic_i2') {
    const p1 = new THREE.Vector3(-0.26, 0, 0)
    const p2 = new THREE.Vector3(0.26, 0, 0)
    const a1 = addAtomMesh(
      g,
      geos,
      mats.iodine,
      p1,
      0.26,
      {
        ...baseMeta,
        atomSymbol: 'I',
        polarityTag: 'apolaire',
        atomRoleFr: 'Atome d’iode très polarisable (interactions de London)',
        accentHex: '#a855f7',
      },
      pickables,
    )
    const a2 = addAtomMesh(
      g,
      geos,
      mats.iodine,
      p2,
      0.26,
      {
        ...baseMeta,
        atomSymbol: 'I',
        polarityTag: 'apolaire',
        atomRoleFr: 'Atome d’iode très polarisable (interactions de London)',
        accentHex: '#a855f7',
      },
      pickables,
    )
    addBondCylinder(g, p1, p2, 0.06, geos.cyl, mats.bond)
    const an1: LocalAtomAnchor = {
      pos: p1,
      radius: 0.26,
      label: 'I',
      polarity: 'neutral',
      mesh: a1,
    }
    const an2: LocalAtomAnchor = {
      pos: p2,
      radius: 0.26,
      label: 'I',
      polarity: 'neutral',
      mesh: a2,
    }
    apolarAtoms.push(an1, an2)
    atoms.push(an1, an2)
    effectiveRadius = 0.46
  } else if (geomKind === 'linear_co2') {
    const cPos = new THREE.Vector3(0, 0, 0)
    const o1Pos = new THREE.Vector3(-0.42, 0, 0)
    const o2Pos = new THREE.Vector3(0.42, 0, 0)
    const c = addAtomMesh(
      g,
      geos,
      mats.carbon,
      cPos,
      0.16,
      {
        ...baseMeta,
        atomSymbol: 'C',
        polarityTag: 'apolaire',
        atomRoleFr: 'Carbone central (dipôles C=O symétriques qui s’annulent)',
        accentHex: '#71717a',
      },
      pickables,
    )
    const o1 = addAtomMesh(
      g,
      geos,
      mats.oxygen,
      o1Pos,
      0.15,
      {
        ...baseMeta,
        atomSymbol: 'O',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Oxygène terminal (CO₂ globalement apolaire)',
        accentHex: '#ef4444',
      },
      pickables,
    )
    const o2 = addAtomMesh(
      g,
      geos,
      mats.oxygen,
      o2Pos,
      0.15,
      {
        ...baseMeta,
        atomSymbol: 'O',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Oxygène terminal (CO₂ globalement apolaire)',
        accentHex: '#ef4444',
      },
      pickables,
    )
    addDoubleBondCylinder(g, cPos, o1Pos, 0.028, 0.04, geos.cyl, mats.bond)
    addDoubleBondCylinder(g, cPos, o2Pos, 0.028, 0.04, geos.cyl, mats.bond)
    const cA: LocalAtomAnchor = { pos: cPos, radius: 0.16, label: 'C', polarity: 'neutral', mesh: c }
    const o1A: LocalAtomAnchor = {
      pos: o1Pos,
      radius: 0.15,
      label: 'O',
      polarity: 'neutral',
      mesh: o1,
    }
    const o2A: LocalAtomAnchor = {
      pos: o2Pos,
      radius: 0.15,
      label: 'O',
      polarity: 'neutral',
      mesh: o2,
    }
    acceptors.push(o1A, o2A)
    apolarAtoms.push(o1A, cA, o2A)
    atoms.push(cA, o1A, o2A)
    effectiveRadius = 0.48
  } else if (geomKind === 'pyramidal_nh3') {
    const nPos = new THREE.Vector3(0, 0.12, 0)
    const n = addAtomMesh(
      g,
      geos,
      mats.nitrogen,
      nPos,
      0.175,
      {
        ...baseMeta,
        atomSymbol: 'N',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Azote (doublet non liant accepteur de pont H)',
        accentHex: '#3b82f6',
      },
      pickables,
    )
    const nAnchor: LocalAtomAnchor = {
      pos: nPos,
      radius: 0.175,
      label: 'N (δ⁻)',
      polarity: 'neg',
      mesh: n,
    }
    acceptors.push(nAnchor)
    atoms.push(nAnchor)
    for (let k = 0; k < 3; k += 1) {
      const ang = (k * 2 * Math.PI) / 3
      const hPos = new THREE.Vector3(Math.cos(ang) * 0.25, -0.1, Math.sin(ang) * 0.25)
      const h = addAtomMesh(
        g,
        geos,
        mats.hydrogen,
        hPos,
        0.105,
        {
          ...baseMeta,
          atomSymbol: 'H',
          polarityTag: 'δ⁺',
          atomRoleFr: 'Hydrogène lié à N (donneur de pont H)',
          accentHex: '#e4e4e7',
        },
        pickables,
      )
      addBondCylinder(g, nPos, hPos, 0.038, geos.cyl, mats.bond)
      const hAnchor: LocalAtomAnchor = {
        pos: hPos,
        radius: 0.105,
        label: 'H (δ⁺)',
        polarity: 'pos',
        mesh: h,
      }
      donors.push(hAnchor)
      atoms.push(hAnchor)
    }
    effectiveRadius = 0.36
  } else if (geomKind === 'ring_glucose') {
    const ringPts: THREE.Vector3[] = []
    for (let k = 0; k < 6; k += 1) {
      const ang = (k * Math.PI) / 3
      const yAlt = k % 2 === 0 ? 0.05 : -0.05
      const p = new THREE.Vector3(Math.cos(ang) * 0.32, yAlt, Math.sin(ang) * 0.32)
      ringPts.push(p)
      const isO = k === 0
      const atom = addAtomMesh(
        g,
        geos,
        isO ? mats.oxygen : mats.carbon,
        p,
        0.12,
        {
          ...baseMeta,
          atomSymbol: isO ? 'O' : 'C',
          polarityTag: isO ? 'δ⁻' : 'neutre',
          atomRoleFr: isO ? 'Oxygène du cycle pyranose' : 'Carbone du squelette glucosidique',
          accentHex: isO ? '#ef4444' : '#71717a',
        },
        pickables,
      )
      const anchor: LocalAtomAnchor = {
        pos: p,
        radius: 0.12,
        label: isO ? 'O (δ⁻)' : 'C',
        polarity: isO ? 'neg' : 'neutral',
        mesh: atom,
      }
      atoms.push(anchor)
      if (isO) acceptors.push(anchor)
      else apolarAtoms.push(anchor)
    }
    for (let k = 0; k < 6; k += 1) {
      addBondCylinder(g, ringPts[k], ringPts[(k + 1) % 6], 0.034, geos.cyl, mats.bond)
    }
    for (const k of [1, 3, 5]) {
      const base = ringPts[k]
      const ohPos = base.clone().multiplyScalar(1.62)
      const hPos = ohPos.clone().add(new THREE.Vector3(0, 0.17, 0))
      const o = addAtomMesh(
        g,
        geos,
        mats.oxygen,
        ohPos,
        0.115,
        {
          ...baseMeta,
          atomSymbol: 'O',
          polarityTag: 'δ⁻',
          atomRoleFr: 'Oxygène hydroxyle –OH (accepteur de pont H)',
          accentHex: '#ef4444',
        },
        pickables,
      )
      const h = addAtomMesh(
        g,
        geos,
        mats.hydrogen,
        hPos,
        0.085,
        {
          ...baseMeta,
          atomSymbol: 'H',
          polarityTag: 'δ⁺',
          atomRoleFr: 'Hydrogène hydroxyle –OH (donneur de pont H)',
          accentHex: '#e4e4e7',
        },
        pickables,
      )
      addBondCylinder(g, base, ohPos, 0.032, geos.cyl, mats.bond)
      addBondCylinder(g, ohPos, hPos, 0.028, geos.cyl, mats.bond)
      const oA: LocalAtomAnchor = {
        pos: ohPos,
        radius: 0.115,
        label: 'O (δ⁻)',
        polarity: 'neg',
        mesh: o,
      }
      const hA: LocalAtomAnchor = {
        pos: hPos,
        radius: 0.085,
        label: 'H (δ⁺)',
        polarity: 'pos',
        mesh: h,
      }
      acceptors.push(oA)
      donors.push(hA)
      atoms.push(oA, hA)
    }
    effectiveRadius = 0.58
  } else if (geomKind === 'ring_naphthalene') {
    // 10 carbons: 2 fused hexagons in XZ plane
    const r = 0.25
    const halfW = r * Math.cos(Math.PI / 6) // ~0.2165
    const cPts: THREE.Vector3[] = [
      // Shared bridge
      new THREE.Vector3(0, 0, r * 0.5), // 0
      new THREE.Vector3(0, 0, -r * 0.5), // 1
      // Left ring outer
      new THREE.Vector3(-halfW, 0, r), // 2
      new THREE.Vector3(-halfW * 2, 0, r * 0.5), // 3
      new THREE.Vector3(-halfW * 2, 0, -r * 0.5), // 4
      new THREE.Vector3(-halfW, 0, -r), // 5
      // Right ring outer
      new THREE.Vector3(halfW, 0, r), // 6
      new THREE.Vector3(halfW * 2, 0, r * 0.5), // 7
      new THREE.Vector3(halfW * 2, 0, -r * 0.5), // 8
      new THREE.Vector3(halfW, 0, -r), // 9
    ]
    for (const pt of cPts) {
      const m = addAtomMesh(
        g,
        geos,
        mats.carbon,
        pt,
        0.105,
        {
          ...baseMeta,
          atomSymbol: 'C',
          polarityTag: 'apolaire',
          atomRoleFr: 'Carbone aromatique (nuage π polarisable, interactions de London)',
          accentHex: '#71717a',
        },
        pickables,
      )
      const anchor: LocalAtomAnchor = {
        pos: pt,
        radius: 0.105,
        label: 'C',
        polarity: 'neutral',
        mesh: m,
      }
      apolarAtoms.push(anchor)
      atoms.push(anchor)
    }
    const bonds: Array<[number, number]> = [
      [0, 1],
      [0, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 1],
      [0, 6],
      [6, 7],
      [7, 8],
      [8, 9],
      [9, 1],
    ]
    for (const [a, b] of bonds) {
      addBondCylinder(g, cPts[a], cPts[b], 0.03, geos.cyl, mats.bond)
    }
    for (let k = 2; k <= 9; k += 1) {
      const base = cPts[k]
      const outDir = base.clone().normalize()
      const hPos = base.clone().addScaledVector(outDir, 0.18)
      const hm = addAtomMesh(
        g,
        geos,
        mats.hydrogen,
        hPos,
        0.072,
        {
          ...baseMeta,
          atomSymbol: 'H',
          polarityTag: 'apolaire',
          atomRoleFr: 'Hydrogène aromatique C–H (apolaire)',
          accentHex: '#d4d4d8',
        },
        pickables,
      )
      addBondCylinder(g, base, hPos, 0.022, geos.cyl, mats.bond)
      const ha: LocalAtomAnchor = {
        pos: hPos,
        radius: 0.072,
        label: 'H',
        polarity: 'neutral',
        mesh: hm,
      }
      apolarAtoms.push(ha)
      atoms.push(ha)
    }
    effectiveRadius = 0.56
  } else if (geomKind === 'benzoic_acid') {
    const ringPts: THREE.Vector3[] = []
    for (let k = 0; k < 6; k += 1) {
      const ang = (k * Math.PI) / 3
      const p = new THREE.Vector3(Math.cos(ang) * 0.28 - 0.12, 0, Math.sin(ang) * 0.28)
      ringPts.push(p)
      const cm = addAtomMesh(
        g,
        geos,
        mats.carbon,
        p,
        0.1,
        {
          ...baseMeta,
          atomSymbol: 'C',
          polarityTag: 'apolaire',
          atomRoleFr: 'Cycle benzénique apolaire (affinité organique)',
          accentHex: '#71717a',
        },
        pickables,
      )
      const ca: LocalAtomAnchor = {
        pos: p,
        radius: 0.1,
        label: 'C',
        polarity: 'neutral',
        mesh: cm,
      }
      apolarAtoms.push(ca)
      atoms.push(ca)
    }
    for (let k = 0; k < 6; k += 1) {
      addBondCylinder(g, ringPts[k], ringPts[(k + 1) % 6], 0.03, geos.cyl, mats.bond)
    }
    // Carboxyl group attached to k=0 (rightmost carbon)
    const cCarbPos = new THREE.Vector3(0.36, 0, 0)
    const oCarbPos = new THREE.Vector3(0.5, 0, -0.22)
    const ohPos = new THREE.Vector3(0.52, 0, 0.22)
    const hCarbPos = new THREE.Vector3(0.7, 0, 0.24)
    const cCarb = addAtomMesh(
      g,
      geos,
      mats.carbon,
      cCarbPos,
      0.105,
      {
        ...baseMeta,
        atomSymbol: 'C',
        polarityTag: 'δ⁺',
        atomRoleFr: 'Carbone du groupe carboxyle –COOH',
        accentHex: '#71717a',
      },
      pickables,
    )
    const oCarb = addAtomMesh(
      g,
      geos,
      mats.oxygen,
      oCarbPos,
      0.12,
      {
        ...baseMeta,
        atomSymbol: 'O',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Oxygène carbonyle C=O (accepteur de pont H)',
        accentHex: '#ef4444',
      },
      pickables,
    )
    const oHyd = addAtomMesh(
      g,
      geos,
      mats.oxygen,
      ohPos,
      0.115,
      {
        ...baseMeta,
        atomSymbol: 'O',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Oxygène hydroxyle –OH du groupe carboxyle',
        accentHex: '#ef4444',
      },
      pickables,
    )
    const hCarb = addAtomMesh(
      g,
      geos,
      mats.hydrogen,
      hCarbPos,
      0.085,
      {
        ...baseMeta,
        atomSymbol: 'H',
        polarityTag: 'δ⁺',
        atomRoleFr: 'Hydrogène acide –COOH (donneur fort de pont H)',
        accentHex: '#e4e4e7',
      },
      pickables,
    )
    addBondCylinder(g, ringPts[0], cCarbPos, 0.03, geos.cyl, mats.bond)
    addDoubleBondCylinder(g, cCarbPos, oCarbPos, 0.022, 0.028, geos.cyl, mats.bond)
    addBondCylinder(g, cCarbPos, ohPos, 0.03, geos.cyl, mats.bond)
    addBondCylinder(g, ohPos, hCarbPos, 0.026, geos.cyl, mats.bond)
    const cCa: LocalAtomAnchor = {
      pos: cCarbPos,
      radius: 0.105,
      label: 'C',
      polarity: 'neutral',
      mesh: cCarb,
    }
    const oCa: LocalAtomAnchor = {
      pos: oCarbPos,
      radius: 0.12,
      label: 'O (δ⁻)',
      polarity: 'neg',
      mesh: oCarb,
    }
    const oHa: LocalAtomAnchor = {
      pos: ohPos,
      radius: 0.115,
      label: 'O (δ⁻)',
      polarity: 'neg',
      mesh: oHyd,
    }
    const hCa: LocalAtomAnchor = {
      pos: hCarbPos,
      radius: 0.085,
      label: 'H (δ⁺)',
      polarity: 'pos',
      mesh: hCarb,
    }
    acceptors.push(oCa, oHa)
    donors.push(hCa)
    atoms.push(cCa, oCa, oHa, hCa)
    effectiveRadius = 0.62
  } else if (geomKind === 'crown_s8') {
    const pts: THREE.Vector3[] = []
    for (let k = 0; k < 8; k += 1) {
      const ang = (k * Math.PI) / 4
      const y = k % 2 === 0 ? 0.11 : -0.11
      const p = new THREE.Vector3(Math.cos(ang) * 0.36, y, Math.sin(ang) * 0.36)
      pts.push(p)
      const sm = addAtomMesh(
        g,
        geos,
        mats.sulfur,
        p,
        0.145,
        {
          ...baseMeta,
          atomSymbol: 'S',
          polarityTag: 'apolaire',
          atomRoleFr: 'Atome de soufre de la couronne S₈ (dispersion de London)',
          accentHex: '#eab308',
        },
        pickables,
      )
      const sa: LocalAtomAnchor = {
        pos: p,
        radius: 0.145,
        label: 'S',
        polarity: 'neutral',
        mesh: sm,
      }
      apolarAtoms.push(sa)
      atoms.push(sa)
    }
    for (let k = 0; k < 8; k += 1) {
      addBondCylinder(g, pts[k], pts[(k + 1) % 8], 0.036, geos.cyl, mats.bond)
    }
    effectiveRadius = 0.48
  } else {
    // planar_urea: central C=O along -Z, two NH2 wings at ±X/+Z
    const cPos = new THREE.Vector3(0, 0, 0)
    const oPos = new THREE.Vector3(0, 0, -0.28)
    const n1Pos = new THREE.Vector3(-0.24, 0, 0.14)
    const n2Pos = new THREE.Vector3(0.24, 0, 0.14)
    const cm = addAtomMesh(
      g,
      geos,
      mats.carbon,
      cPos,
      0.12,
      {
        ...baseMeta,
        atomSymbol: 'C',
        polarityTag: 'δ⁺',
        atomRoleFr: 'Carbone carbonyle de l’urée',
        accentHex: '#71717a',
      },
      pickables,
    )
    const om = addAtomMesh(
      g,
      geos,
      mats.oxygen,
      oPos,
      0.14,
      {
        ...baseMeta,
        atomSymbol: 'O',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Oxygène C=O (fort accepteur de pont H)',
        accentHex: '#ef4444',
      },
      pickables,
    )
    const n1m = addAtomMesh(
      g,
      geos,
      mats.nitrogen,
      n1Pos,
      0.13,
      {
        ...baseMeta,
        atomSymbol: 'N',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Azote amine –NH₂',
        accentHex: '#3b82f6',
      },
      pickables,
    )
    const n2m = addAtomMesh(
      g,
      geos,
      mats.nitrogen,
      n2Pos,
      0.13,
      {
        ...baseMeta,
        atomSymbol: 'N',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Azote amine –NH₂',
        accentHex: '#3b82f6',
      },
      pickables,
    )
    addDoubleBondCylinder(g, cPos, oPos, 0.024, 0.03, geos.cyl, mats.bond)
    addBondCylinder(g, cPos, n1Pos, 0.032, geos.cyl, mats.bond)
    addBondCylinder(g, cPos, n2Pos, 0.032, geos.cyl, mats.bond)
    const oA: LocalAtomAnchor = {
      pos: oPos,
      radius: 0.14,
      label: 'O (δ⁻)',
      polarity: 'neg',
      mesh: om,
    }
    acceptors.push(oA)
    atoms.push(
      { pos: cPos, radius: 0.12, label: 'C', polarity: 'neutral', mesh: cm },
      oA,
      { pos: n1Pos, radius: 0.13, label: 'N', polarity: 'neg', mesh: n1m },
      { pos: n2Pos, radius: 0.13, label: 'N', polarity: 'neg', mesh: n2m },
    )

    const hSpecs = [
      { nPos: n1Pos, hPos: new THREE.Vector3(-0.42, 0, 0.06) },
      { nPos: n1Pos, hPos: new THREE.Vector3(-0.22, 0, 0.34) },
      { nPos: n2Pos, hPos: new THREE.Vector3(0.42, 0, 0.06) },
      { nPos: n2Pos, hPos: new THREE.Vector3(0.22, 0, 0.34) },
    ]
    for (const hs of hSpecs) {
      const hm = addAtomMesh(
        g,
        geos,
        mats.hydrogen,
        hs.hPos,
        0.088,
        {
          ...baseMeta,
          atomSymbol: 'H',
          polarityTag: 'δ⁺',
          atomRoleFr: 'Hydrogène –NH₂ (donneur de pont H)',
          accentHex: '#e4e4e7',
        },
        pickables,
      )
      addBondCylinder(g, hs.nPos, hs.hPos, 0.026, geos.cyl, mats.bond)
      const hA: LocalAtomAnchor = {
        pos: hs.hPos,
        radius: 0.088,
        label: 'H (δ⁺)',
        polarity: 'pos',
        mesh: hm,
      }
      donors.push(hA)
      atoms.push(hA)
    }
    effectiveRadius = 0.45
  }

  g.scale.setScalar(scale)
  return {
    group: g,
    donors,
    acceptors,
    apolarAtoms,
    atoms,
    pickables,
    effectiveRadius: effectiveRadius * scale,
  }
}

export function buildSolventGroup(
  solventId: SolventId,
  geos: SharedGeos,
  mats: CohesionMaterials,
  opts: {
    unitId: string
    unitIdx: number
    scale?: number
  },
): UnitBuildResult {
  const scale = opts.scale ?? 1

  if (solventId === 'water') {
    return buildMoleculeGroup('water', geos, mats, {
      unitId: opts.unitId,
      unitKind: 'solvent',
      unitIdx: opts.unitIdx,
      entityTitleFr: 'Eau (H₂O)',
      scale,
    })
  }

  const g = new THREE.Group()
  const donors: LocalAtomAnchor[] = []
  const acceptors: LocalAtomAnchor[] = []
  const apolarAtoms: LocalAtomAnchor[] = []
  const atoms: LocalAtomAnchor[] = []
  const pickables: THREE.Mesh[] = []

  if (solventId === 'ethanol') {
    // Oriented so -Z = O/H polar hydroxyl end, +Z = hydrophobic ethyl tail
    const oPos = new THREE.Vector3(0, 0, -0.22)
    const hPos = new THREE.Vector3(0, 0.13, -0.39)
    const c1Pos = new THREE.Vector3(0, -0.04, 0.06)
    const c2Pos = new THREE.Vector3(0.14, 0.08, 0.3)

    const baseMeta = {
      unitId: opts.unitId,
      unitKind: 'solvent' as const,
      unitIdx: opts.unitIdx,
      entityTitleFr: 'Éthanol (C₂H₅OH)',
    }
    const om = addAtomMesh(
      g,
      geos,
      mats.oxygen,
      oPos,
      0.15,
      {
        ...baseMeta,
        atomSymbol: 'O',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Oxygène du groupe –OH (attire cations / ponts H)',
        accentHex: '#ef4444',
      },
      pickables,
    )
    const hm = addAtomMesh(
      g,
      geos,
      mats.hydrogen,
      hPos,
      0.095,
      {
        ...baseMeta,
        atomSymbol: 'H',
        polarityTag: 'δ⁺',
        atomRoleFr: 'Hydrogène protique –OH (attire anions / ponts H)',
        accentHex: '#e4e4e7',
      },
      pickables,
    )
    const c1m = addAtomMesh(
      g,
      geos,
      mats.carbon,
      c1Pos,
      0.13,
      {
        ...baseMeta,
        atomSymbol: 'C',
        polarityTag: 'δ⁺/apolaire',
        atomRoleFr: 'Carbone –CH₂– du groupe éthyle',
        accentHex: '#71717a',
      },
      pickables,
    )
    const c2m = addAtomMesh(
      g,
      geos,
      mats.carbon,
      c2Pos,
      0.135,
      {
        ...baseMeta,
        atomSymbol: 'CH₃',
        polarityTag: 'apolaire',
        atomRoleFr: 'Bout apolaire méthyle (Van der Waals avec solutés apolaires)',
        accentHex: '#71717a',
      },
      pickables,
    )
    addBondCylinder(g, hPos, oPos, 0.032, geos.cyl, mats.bond)
    addBondCylinder(g, oPos, c1Pos, 0.036, geos.cyl, mats.bond)
    addBondCylinder(g, c1Pos, c2Pos, 0.036, geos.cyl, mats.bond)

    const oA: LocalAtomAnchor = { pos: oPos, radius: 0.15, label: 'O (δ⁻)', polarity: 'neg', mesh: om }
    const hA: LocalAtomAnchor = { pos: hPos, radius: 0.095, label: 'H (δ⁺)', polarity: 'pos', mesh: hm }
    const c1A: LocalAtomAnchor = {
      pos: c1Pos,
      radius: 0.13,
      label: 'CH₂',
      polarity: 'neutral',
      mesh: c1m,
    }
    const c2A: LocalAtomAnchor = {
      pos: c2Pos,
      radius: 0.135,
      label: 'CH₃',
      polarity: 'neutral',
      mesh: c2m,
    }
    acceptors.push(oA)
    donors.push(hA)
    apolarAtoms.push(c1A, c2A)
    atoms.push(oA, hA, c1A, c2A)
    g.scale.setScalar(scale)
    return {
      group: g,
      donors,
      acceptors,
      apolarAtoms,
      atoms,
      pickables,
      effectiveRadius: 0.42 * scale,
    }
  }

  if (solventId === 'acetone') {
    // C=O pointing to -Z, two -CH3 wings at ±X, +Z
    const cPos = new THREE.Vector3(0, 0, -0.02)
    const oPos = new THREE.Vector3(0, 0, -0.3)
    const m1Pos = new THREE.Vector3(-0.24, 0, 0.18)
    const m2Pos = new THREE.Vector3(0.24, 0, 0.18)
    const baseMeta = {
      unitId: opts.unitId,
      unitKind: 'solvent' as const,
      unitIdx: opts.unitIdx,
      entityTitleFr: 'Acétone ((CH₃)₂CO)',
    }
    const cm = addAtomMesh(
      g,
      geos,
      mats.carbon,
      cPos,
      0.13,
      {
        ...baseMeta,
        atomSymbol: 'C',
        polarityTag: 'δ⁺',
        atomRoleFr: 'Carbone carbonyle (C=O) polarisé positivement',
        accentHex: '#71717a',
      },
      pickables,
    )
    const om = addAtomMesh(
      g,
      geos,
      mats.oxygen,
      oPos,
      0.155,
      {
        ...baseMeta,
        atomSymbol: 'O',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Oxygène C=O très négatif (solvate les cations / accepteur H)',
        accentHex: '#ef4444',
      },
      pickables,
    )
    const m1 = addAtomMesh(
      g,
      geos,
      mats.carbon,
      m1Pos,
      0.14,
      {
        ...baseMeta,
        atomSymbol: 'CH₃',
        polarityTag: 'apolaire',
        atomRoleFr: 'Groupe méthyle (aucun H protique donneur)',
        accentHex: '#71717a',
      },
      pickables,
    )
    const m2 = addAtomMesh(
      g,
      geos,
      mats.carbon,
      m2Pos,
      0.14,
      {
        ...baseMeta,
        atomSymbol: 'CH₃',
        polarityTag: 'apolaire',
        atomRoleFr: 'Groupe méthyle (aucun H protique donneur)',
        accentHex: '#71717a',
      },
      pickables,
    )
    addDoubleBondCylinder(g, cPos, oPos, 0.026, 0.032, geos.cyl, mats.bond)
    addBondCylinder(g, cPos, m1Pos, 0.034, geos.cyl, mats.bond)
    addBondCylinder(g, cPos, m2Pos, 0.034, geos.cyl, mats.bond)

    const oA: LocalAtomAnchor = { pos: oPos, radius: 0.155, label: 'O (δ⁻)', polarity: 'neg', mesh: om }
    const cA: LocalAtomAnchor = { pos: cPos, radius: 0.13, label: 'C', polarity: 'neutral', mesh: cm }
    const m1A: LocalAtomAnchor = { pos: m1Pos, radius: 0.14, label: 'CH₃', polarity: 'neutral', mesh: m1 }
    const m2A: LocalAtomAnchor = { pos: m2Pos, radius: 0.14, label: 'CH₃', polarity: 'neutral', mesh: m2 }
    acceptors.push(oA)
    apolarAtoms.push(m1A, m2A)
    atoms.push(cA, oA, m1A, m2A)
    g.scale.setScalar(scale)
    return {
      group: g,
      donors,
      acceptors,
      apolarAtoms,
      atoms,
      pickables,
      effectiveRadius: 0.42 * scale,
    }
  }

  if (solventId === 'dichloromethane') {
    const cPos = new THREE.Vector3(0, 0, 0)
    const cl1Pos = new THREE.Vector3(-0.22, -0.05, -0.17)
    const cl2Pos = new THREE.Vector3(0.22, -0.05, -0.17)
    const h1Pos = new THREE.Vector3(0, 0.18, 0.14)
    const h2Pos = new THREE.Vector3(0, -0.12, 0.2)
    const baseMeta = {
      unitId: opts.unitId,
      unitKind: 'solvent' as const,
      unitIdx: opts.unitIdx,
      entityTitleFr: 'Dichlorométhane (CH₂Cl₂)',
    }
    const cm = addAtomMesh(
      g,
      geos,
      mats.carbon,
      cPos,
      0.13,
      {
        ...baseMeta,
        atomSymbol: 'C',
        polarityTag: 'neutre',
        atomRoleFr: 'Carbone tétraédrique central',
        accentHex: '#71717a',
      },
      pickables,
    )
    const cl1 = addAtomMesh(
      g,
      geos,
      mats.chlorine,
      cl1Pos,
      0.17,
      {
        ...baseMeta,
        atomSymbol: 'Cl',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Atome de chlore polarisable (Van der Waals / léger dipôle)',
        accentHex: '#22c55e',
      },
      pickables,
    )
    const cl2 = addAtomMesh(
      g,
      geos,
      mats.chlorine,
      cl2Pos,
      0.17,
      {
        ...baseMeta,
        atomSymbol: 'Cl',
        polarityTag: 'δ⁻',
        atomRoleFr: 'Atome de chlore polarisable (Van der Waals / léger dipôle)',
        accentHex: '#22c55e',
      },
      pickables,
    )
    const h1 = addAtomMesh(
      g,
      geos,
      mats.hydrogen,
      h1Pos,
      0.085,
      {
        ...baseMeta,
        atomSymbol: 'H',
        polarityTag: 'neutre',
        atomRoleFr: 'Hydrogène C–H (non donneur de pont H)',
        accentHex: '#d4d4d8',
      },
      pickables,
    )
    const h2 = addAtomMesh(
      g,
      geos,
      mats.hydrogen,
      h2Pos,
      0.085,
      {
        ...baseMeta,
        atomSymbol: 'H',
        polarityTag: 'neutre',
        atomRoleFr: 'Hydrogène C–H (non donneur de pont H)',
        accentHex: '#d4d4d8',
      },
      pickables,
    )
    addBondCylinder(g, cPos, cl1Pos, 0.036, geos.cyl, mats.bond)
    addBondCylinder(g, cPos, cl2Pos, 0.036, geos.cyl, mats.bond)
    addBondCylinder(g, cPos, h1Pos, 0.028, geos.cyl, mats.bond)
    addBondCylinder(g, cPos, h2Pos, 0.028, geos.cyl, mats.bond)

    const cA: LocalAtomAnchor = { pos: cPos, radius: 0.13, label: 'C', polarity: 'neutral', mesh: cm }
    const cl1A: LocalAtomAnchor = { pos: cl1Pos, radius: 0.17, label: 'Cl', polarity: 'neg', mesh: cl1 }
    const cl2A: LocalAtomAnchor = { pos: cl2Pos, radius: 0.17, label: 'Cl', polarity: 'neg', mesh: cl2 }
    const h1A: LocalAtomAnchor = { pos: h1Pos, radius: 0.085, label: 'H', polarity: 'neutral', mesh: h1 }
    const h2A: LocalAtomAnchor = { pos: h2Pos, radius: 0.085, label: 'H', polarity: 'neutral', mesh: h2 }
    apolarAtoms.push(cl1A, cl2A, cA)
    atoms.push(cA, cl1A, cl2A, h1A, h2A)
    g.scale.setScalar(scale)
    return {
      group: g,
      donors,
      acceptors,
      apolarAtoms,
      atoms,
      pickables,
      effectiveRadius: 0.39 * scale,
    }
  }

  // Cyclohexane: authentic 6-carbon chair ring with bond cylinders
  const baseMeta = {
    unitId: opts.unitId,
    unitKind: 'solvent' as const,
    unitIdx: opts.unitIdx,
    entityTitleFr: 'Cyclohexane (C₆H₁₂)',
  }
  const pts: THREE.Vector3[] = []
  for (let k = 0; k < 6; k += 1) {
    const ang = (k * Math.PI) / 3
    const p = new THREE.Vector3(Math.cos(ang) * 0.25, k % 2 === 0 ? 0.045 : -0.045, Math.sin(ang) * 0.25)
    pts.push(p)
    const cm = addAtomMesh(
      g,
      geos,
      mats.carbon,
      p,
      0.092,
      {
        ...baseMeta,
        atomSymbol: 'CH₂',
        polarityTag: 'apolaire',
        atomRoleFr: 'Groupe –CH₂– apolaire (interactions de London uniquement)',
        accentHex: '#94a3b8',
      },
      pickables,
    )
    const ca: LocalAtomAnchor = { pos: p, radius: 0.092, label: 'CH₂', polarity: 'neutral', mesh: cm }
    apolarAtoms.push(ca)
    atoms.push(ca)
  }
  for (let k = 0; k < 6; k += 1) {
    addBondCylinder(g, pts[k], pts[(k + 1) % 6], 0.028, geos.cyl, mats.bond)
  }
  g.scale.setScalar(scale)
  return {
    group: g,
    donors,
    acceptors,
    apolarAtoms,
    atoms,
    pickables,
    effectiveRadius: 0.36 * scale,
  }
}

export class DashRodPool {
  readonly mesh: THREE.InstancedMesh
  private readonly capacity: number
  private count = 0
  private readonly dir = new THREE.Vector3()
  private readonly pA = new THREE.Vector3()
  private readonly pB = new THREE.Vector3()
  private readonly mid = new THREE.Vector3()
  private readonly quat = new THREE.Quaternion()
  private readonly scaleVec = new THREE.Vector3()
  private readonly mat4 = new THREE.Matrix4()
  private readonly col = new THREE.Color()

  constructor(
    cylGeo: THREE.CylinderGeometry,
    capacity: number,
    trackMat: <T extends THREE.Material>(m: T) => T,
  ) {
    this.capacity = capacity
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.92,
      }),
    )
    this.mesh = new THREE.InstancedMesh(cylGeo, mat, capacity)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.col.set('#ffffff')
    this.mesh.setColorAt(0, this.col)
    this.mesh.count = 0
  }

  beginFrame() {
    this.count = 0
  }

  addDashedBond(
    a: THREE.Vector3,
    b: THREE.Vector3,
    rA: number,
    rB: number,
    dashes: number,
    radius: number,
    colorHex: string,
    phaseOffset = 0,
  ) {
    if (this.count >= this.capacity) return
    this.dir.subVectors(b, a)
    const fullLen = this.dir.length()
    if (fullLen < 1e-4) return
    this.dir.divideScalar(fullLen)

    const trimA = Math.min(fullLen * 0.42, rA * 1.02)
    const trimB = Math.min(fullLen * 0.42, rB * 1.02)
    const span = fullLen - trimA - trimB
    if (span <= 0.03) return

    this.pA.copy(a).addScaledVector(this.dir, trimA)
    this.pB.copy(b).addScaledVector(this.dir, -trimB)
    this.quat.setFromUnitVectors(UP_AXIS, this.dir)
    this.col.set(colorHex)

    const n = Math.max(1, dashes)
    const duty = 0.56
    const segStep = 1 / n
    const phase = ((phaseOffset % 1) + 1) % 1

    for (let d = 0; d < n; d += 1) {
      if (this.count >= this.capacity) break
      const rawT0 = d * segStep + phase * segStep
      const t0 = rawT0 >= 1 ? rawT0 - 1 : rawT0
      const t1 = Math.min(1, t0 + segStep * duty)
      const dashLen = (t1 - t0) * span
      if (dashLen < 0.015) continue

      const tMid = (t0 + t1) * 0.5
      this.mid.lerpVectors(this.pA, this.pB, tMid)
      this.scaleVec.set(radius, dashLen, radius)
      this.mat4.compose(this.mid, this.quat, this.scaleVec)
      this.mesh.setMatrixAt(this.count, this.mat4)
      this.mesh.setColorAt(this.count, this.col)
      this.count += 1
    }
  }

  commit(opacity: number) {
    const mat = this.mesh.material as THREE.MeshBasicMaterial
    if (opacity <= 0.01 || this.count === 0) {
      this.mesh.visible = false
      this.mesh.count = 0
      return
    }
    this.mesh.visible = true
    mat.opacity = opacity
    this.mesh.count = this.count
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true
    }
  }
}

export class DotBondPool {
  readonly mesh: THREE.InstancedMesh
  private readonly capacity: number
  private count = 0
  private readonly dir = new THREE.Vector3()
  private readonly pA = new THREE.Vector3()
  private readonly pB = new THREE.Vector3()
  private readonly pos = new THREE.Vector3()
  private readonly quat = new THREE.Quaternion()
  private readonly scaleVec = new THREE.Vector3()
  private readonly mat4 = new THREE.Matrix4()
  private readonly col = new THREE.Color()

  constructor(
    sphereGeo: THREE.SphereGeometry,
    capacity: number,
    trackMat: <T extends THREE.Material>(m: T) => T,
  ) {
    this.capacity = capacity
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.92,
      }),
    )
    this.mesh = new THREE.InstancedMesh(sphereGeo, mat, capacity)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.col.set('#ffffff')
    this.mesh.setColorAt(0, this.col)
    this.mesh.count = 0
  }

  beginFrame() {
    this.count = 0
  }

  addDottedBond(
    a: THREE.Vector3,
    b: THREE.Vector3,
    rA: number,
    rB: number,
    dotCount: number,
    dotRadius: number,
    colorHex: string,
    pulsePhase = 0,
    pulseAmp = 0,
  ) {
    if (this.count >= this.capacity) return
    this.dir.subVectors(b, a)
    const fullLen = this.dir.length()
    if (fullLen < 1e-4) return
    this.dir.divideScalar(fullLen)

    const trimA = Math.min(fullLen * 0.42, rA * 1.05)
    const trimB = Math.min(fullLen * 0.42, rB * 1.05)
    const span = fullLen - trimA - trimB
    if (span <= 0.04) return

    this.pA.copy(a).addScaledVector(this.dir, trimA)
    this.pB.copy(b).addScaledVector(this.dir, -trimB)
    this.col.set(colorHex)

    const n = Math.max(1, dotCount)
    for (let d = 0; d < n; d += 1) {
      if (this.count >= this.capacity) break
      const t = (d + 1) / (n + 1)
      this.pos.lerpVectors(this.pA, this.pB, t)
      const rScale =
        pulseAmp > 0
          ? dotRadius * (1 + pulseAmp * Math.sin(pulsePhase + d * 1.4))
          : dotRadius
      this.scaleVec.setScalar(rScale)
      this.mat4.compose(this.pos, this.quat, this.scaleVec)
      this.mesh.setMatrixAt(this.count, this.mat4)
      this.mesh.setColorAt(this.count, this.col)
      this.count += 1
    }
  }

  commit(opacity: number) {
    const mat = this.mesh.material as THREE.MeshBasicMaterial
    if (opacity <= 0.01 || this.count === 0) {
      this.mesh.visible = false
      this.mesh.count = 0
      return
    }
    this.mesh.visible = true
    mat.opacity = opacity
    this.mesh.count = this.count
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true
    }
  }
}

const SCRATCH_WA = new THREE.Vector3()
const SCRATCH_WB = new THREE.Vector3()

export function findClosestAtomPairWorld(
  objA: THREE.Object3D,
  anchorsA: LocalAtomAnchor[],
  scaleA: number,
  objB: THREE.Object3D,
  anchorsB: LocalAtomAnchor[],
  scaleB: number,
  outA: THREE.Vector3,
  outB: THREE.Vector3,
): {
  rA: number
  rB: number
  dist: number
  anchorA: LocalAtomAnchor | null
  anchorB: LocalAtomAnchor | null
} {
  let bestDistSq = Infinity
  let rA = 0.1
  let rB = 0.1
  let anchorA: LocalAtomAnchor | null = null
  let anchorB: LocalAtomAnchor | null = null

  for (let i = 0; i < anchorsA.length; i += 1) {
    const a = anchorsA[i]
    SCRATCH_WA.copy(a.pos).applyMatrix4(objA.matrixWorld)
    for (let j = 0; j < anchorsB.length; j += 1) {
      const b = anchorsB[j]
      SCRATCH_WB.copy(b.pos).applyMatrix4(objB.matrixWorld)
      const dSq = SCRATCH_WA.distanceToSquared(SCRATCH_WB)
      if (dSq < bestDistSq) {
        bestDistSq = dSq
        outA.copy(SCRATCH_WA)
        outB.copy(SCRATCH_WB)
        rA = a.radius * scaleA
        rB = b.radius * scaleB
        anchorA = a
        anchorB = b
      }
    }
  }
  return { rA, rB, dist: Math.sqrt(bestDistSq), anchorA, anchorB }
}
