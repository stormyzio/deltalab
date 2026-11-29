import type {
  Atom3D,
  AtomPolarityInfo,
  Bond3D,
  BondPolarityInfo,
  MolecularPolarityInfo,
  Vec3,
} from './types'
import { getElectronegativity } from './constants'
import { vAdd, vLen, vNorm, vScale, vSub } from './vec3'

export const POLAR_BOND_THRESHOLD = 0.4

export function computeBondPolarities(
  atoms: Array<{ symbol: string }>,
  bonds: Array<{ fromIndex: number; toIndex: number }>,
): {
  bondPolarities: Array<BondPolarityInfo | null>
  atomPolarities: Array<AtomPolarityInfo | null>
} {
  const atomScores = new Float64Array(atoms.length)
  const atomPosCounts = new Int32Array(atoms.length)
  const atomNegCounts = new Int32Array(atoms.length)
  const bondPolarities = bonds.map((b) => {
    const enA = getElectronegativity(atoms[b.fromIndex]?.symbol ?? '')
    const enB = getElectronegativity(atoms[b.toIndex]?.symbol ?? '')
    if (enA === null || enB === null) return null

    const deltaEn = Math.abs(enB - enA)
    const isPolarized = deltaEn >= POLAR_BOND_THRESHOLD
    const positiveIndex = enA <= enB ? b.fromIndex : b.toIndex
    const negativeIndex = enA <= enB ? b.toIndex : b.fromIndex

    if (isPolarized) {
      atomScores[positiveIndex] += deltaEn
      atomScores[negativeIndex] -= deltaEn
      atomPosCounts[positiveIndex] += 1
      atomNegCounts[negativeIndex] += 1
    }

    return {
      deltaEn,
      isPolarized,
      positiveIndex,
      negativeIndex,
    }
  })

  const atomPolarities: Array<AtomPolarityInfo | null> = atoms.map((_, idx) => {
    const s = atomScores[idx]
    if (Math.abs(s) < 0.05) return null
    const sign: '+' | '-' = s > 0 ? '+' : '-'
    const netCount =
      sign === '+'
        ? atomPosCounts[idx] - atomNegCounts[idx]
        : atomNegCounts[idx] - atomPosCounts[idx]
    return {
      sign,
      count: Math.max(1, netCount),
      magnitude: Math.abs(s),
    }
  })

  return { bondPolarities, atomPolarities }
}

export function formatPartialCharge(info: AtomPolarityInfo): string {
  const prefix = info.count > 1 ? String(info.count) : ''
  return `${prefix}δ${info.sign === '+' ? '⁺' : '⁻'}`
}

export function computeMolecularPolarity(
  atoms: Atom3D[],
  bonds: Bond3D[],
  totalCharge: number,
  isIonic: boolean,
): MolecularPolarityInfo {
  const polarizedBondCount = bonds.filter((b) => b.polarity?.isPolarized).length

  if (isIonic) {
    return {
      kind: 'ionic',
      isPolar: false,
      labelFr: 'Composé ionique',
      dipoleDirection: null,
      dipoleMagnitude: 0,
      gPlus: null,
      gMinus: null,
      polarizedBondCount,
    }
  }

  if (totalCharge !== 0) {
    return {
      kind: 'ion',
      isPolar: false,
      labelFr: 'Ion chargé',
      dipoleDirection: null,
      dipoleMagnitude: 0,
      gPlus: null,
      gMinus: null,
      polarizedBondCount,
    }
  }

  // Vector sum of polarized bond dipoles pointing δ+ -> δ-
  let vSum: Vec3 = { x: 0, y: 0, z: 0 }
  for (const bond of bonds) {
    const pol = bond.polarity
    if (!pol || !pol.isPolarized) continue
    const pPos = atoms[pol.positiveIndex]?.position
    const pNeg = atoms[pol.negativeIndex]?.position
    if (!pPos || !pNeg) continue
    const delta = vSub(pNeg, pPos)
    const len = vLen(delta)
    if (len < 1e-4) continue
    const weight = pol.deltaEn * len
    vSum = vAdd(vSum, vScale(vNorm(delta), weight))
  }

  // Weighted centroids G+ (δ+) and G- (δ-)
  let gPlusSum: Vec3 = { x: 0, y: 0, z: 0 }
  let gPlusW = 0
  let gMinusSum: Vec3 = { x: 0, y: 0, z: 0 }
  let gMinusW = 0
  for (const a of atoms) {
    if (!a.partialCharge) continue
    if (a.partialCharge.sign === '+') {
      gPlusSum = vAdd(gPlusSum, vScale(a.position, a.partialCharge.magnitude))
      gPlusW += a.partialCharge.magnitude
    } else {
      gMinusSum = vAdd(gMinusSum, vScale(a.position, a.partialCharge.magnitude))
      gMinusW += a.partialCharge.magnitude
    }
  }

  let gPlus = gPlusW > 0 ? vScale(gPlusSum, 1 / gPlusW) : null
  let gMinus = gMinusW > 0 ? vScale(gMinusSum, 1 / gMinusW) : null

  // Handle neutral molecules with zero Δχ but formal charge dipole (e.g. O3 bent)
  if (vLen(vSum) < 0.05 && atoms.some((a) => a.charge !== 0)) {
    let formalDipole: Vec3 = { x: 0, y: 0, z: 0 }
    let qPosSum: Vec3 = { x: 0, y: 0, z: 0 }
    let qPosW = 0
    let qNegSum: Vec3 = { x: 0, y: 0, z: 0 }
    let qNegW = 0
    for (const a of atoms) {
      if (a.charge === 0) continue
      formalDipole = vAdd(formalDipole, vScale(a.position, -a.charge))
      if (a.charge > 0) {
        qPosSum = vAdd(qPosSum, vScale(a.position, a.charge))
        qPosW += a.charge
      } else {
        qNegSum = vAdd(qNegSum, vScale(a.position, -a.charge))
        qNegW += -a.charge
      }
    }
    if (vLen(formalDipole) > 0.12) {
      vSum = formalDipole
      if (qPosW > 0) gPlus = vScale(qPosSum, 1 / qPosW)
      if (qNegW > 0) gMinus = vScale(qNegSum, 1 / qNegW)
    }
  }

  const mag = vLen(vSum)
  if (mag > 0.12) {
    return {
      kind: 'polar',
      isPolar: true,
      labelFr: 'Polaire',
      dipoleDirection: vNorm(vSum),
      dipoleMagnitude: mag,
      gPlus,
      gMinus,
      polarizedBondCount,
    }
  }

  return {
    kind: 'apolar',
    isPolar: false,
    labelFr: 'Apolaire',
    dipoleDirection: null,
    dipoleMagnitude: 0,
    gPlus,
    gMinus,
    polarizedBondCount,
  }
}
