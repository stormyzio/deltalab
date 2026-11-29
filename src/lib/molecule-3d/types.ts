export interface Vec3 {
  x: number
  y: number
  z: number
}

export type AtomGeometryKind =
  | 'single'
  | 'linear'
  | 'trigonal-planar'
  | 'bent'
  | 'tetrahedral'
  | 'trigonal-pyramidal'
  | 'tbp'
  | 'seesaw'
  | 't-shaped'
  | 'octahedral'
  | 'square-pyramidal'
  | 'square-planar'

export interface BondPolarityInfo {
  deltaEn: number
  isPolarized: boolean
  /** Index in model.atoms of the less electronegative atom (δ+) */
  positiveIndex: number
  /** Index in model.atoms of the more electronegative atom (δ-) */
  negativeIndex: number
}

export interface AtomPolarityInfo {
  sign: '+' | '-'
  /** Net count of polarized bonds contributing to this partial charge (1 -> δ⁺/δ⁻, 2 -> 2δ⁺/2δ⁻, ...) */
  count: number
  magnitude: number
}

export interface MolecularPolarityInfo {
  kind: 'polar' | 'apolar' | 'ion' | 'ionic'
  isPolar: boolean
  labelFr: string
  /** Net dipole direction pointing from δ+ (G+) toward δ- (G-) for the crossed arrow +→ */
  dipoleDirection: Vec3 | null
  dipoleMagnitude: number
  gPlus: Vec3 | null
  gMinus: Vec3 | null
  polarizedBondCount: number
}

export interface Atom3D {
  id: string
  symbol: string
  charge: number
  position: Vec3
  covalentRadius: number
  vdwRadius: number
  colorHex: string
  partialCharge: AtomPolarityInfo | null
}

export interface Bond3D {
  fromIndex: number
  toIndex: number
  order: 1 | 2 | 3
  lengthAngstrom: number
  polarity: BondPolarityInfo | null
}

export interface Molecule3DModel {
  atoms: Atom3D[]
  bonds: Bond3D[]
  /** Bounding sphere radius including Van der Waals shells (in Å) */
  boundingRadiusVdw: number
  /** Bounding sphere radius in ball-and-stick mode (in Å) */
  boundingRadiusBallStick: number
  /** Physical end-to-end molecular span including Van der Waals radii (in Å) */
  spanAngstrom: number
  /** Primary VSEPR geometry label for compact display (e.g. "Tétraédrique", "Coudée (104,5°)") */
  geometryLabelFr: string | null
  /** Representative bond angle of the central atom in degrees, if applicable */
  centralAngleDeg: number | null
  isIonic: boolean
  polarity: MolecularPolarityInfo
}

export interface AtomVseprInfo {
  degree: number
  effectiveLonePairs: number
  stericNumber: number
  idealAngleDeg: number
  isPlanarSp2: boolean
  isLinear: boolean
  geometryKind: AtomGeometryKind
  isConjugatedPlanar?: boolean
  geometryNameFr: string | null
}
