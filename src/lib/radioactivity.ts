import type { DecayMode, ElementRecord, RadioisotopeRecord } from '../../shared/chemistry.ts'
import { getElementMassNumber } from '@/lib/chemistry-calc'
import { formatFrNumber } from '@/lib/chemistry-ui'

export const LN2 = Math.LN2
export const AVOGADRO = 6.02214076e23

const SEC_MIN = 60
const SEC_HOUR = 3600
const SEC_DAY = 86400
const SEC_YEAR = 365.25 * SEC_DAY

export function computeDecayConstant(halfLifeSeconds: number): number {
  if (!Number.isFinite(halfLifeSeconds) || halfLifeSeconds <= 0) return 0
  return LN2 / halfLifeSeconds
}

export function computeMeanLifetime(halfLifeSeconds: number): number {
  if (!Number.isFinite(halfLifeSeconds) || halfLifeSeconds <= 0) return 0
  return halfLifeSeconds / LN2
}

export function formatDurationFr(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0 s'
  if (seconds < 1e-3) return `${formatFrNumber(seconds * 1e6, 1)} µs`
  if (seconds < 1) return `${formatFrNumber(seconds * 1e3, 1)} ms`
  if (seconds < SEC_MIN) return `${formatFrNumber(seconds, seconds < 10 ? 2 : 1)} s`
  if (seconds < SEC_HOUR) return `${formatFrNumber(seconds / SEC_MIN, 1)} min`
  if (seconds < SEC_DAY) return `${formatFrNumber(seconds / SEC_HOUR, 1)} h`
  if (seconds < SEC_YEAR) return `${formatFrNumber(seconds / SEC_DAY, 1)} j`
  const years = seconds / SEC_YEAR
  if (years < 1e3) return `${formatFrNumber(years, years < 100 ? 1 : 0)} ans`
  if (years < 1e6) return `${formatFrNumber(years / 1e3, 1)} ka`
  if (years < 1e9) return `${formatFrNumber(years / 1e6, 1)} Ma`
  return `${formatFrNumber(years / 1e9, 2)} Ga`
}

export function formatScientificFr(
  val: number,
  digits = 2,
): { mantissa: string; exponent: number } {
  if (!Number.isFinite(val) || val === 0) {
    return { mantissa: '0', exponent: 0 }
  }
  const exponent = Math.floor(Math.log10(Math.abs(val)))
  const scaled = val / 10 ** exponent
  return {
    mantissa: formatFrNumber(scaled, digits),
    exponent,
  }
}

export interface DecayModeMeta {
  labelFr: string
  shortText: string
  emittedParticle: {
    symbol: string
    A: number | string
    Z: number | string
  }
  neutrinoLabel?: string
  descriptionFr: string
}

export function getDecayModeMeta(mode: DecayMode): DecayModeMeta {
  switch (mode) {
    case 'alpha':
      return {
        labelFr: 'Radioactivité α (hélion)',
        shortText: 'α',
        emittedParticle: { symbol: 'He', A: 4, Z: 2 },
        descriptionFr:
          'Émission d’un noyau d’hélium ⁴₂He (2 protons + 2 neutrons) : A diminue de 4 et Z diminue de 2.',
      }
    case 'beta_minus':
      return {
        labelFr: 'Radioactivité β⁻ (électron)',
        shortText: 'β⁻',
        emittedParticle: { symbol: 'e', A: 0, Z: '−1' },
        neutrinoLabel: 'ν̄',
        descriptionFr:
          'Un neutron se transforme en proton avec émission d’un électron et d’un antineutrino : A reste constant et Z augmente de 1.',
      }
    case 'beta_plus':
      return {
        labelFr: 'Radioactivité β⁺ (positon)',
        shortText: 'β⁺',
        emittedParticle: { symbol: 'e', A: 0, Z: '+1' },
        neutrinoLabel: 'ν',
        descriptionFr:
          'Un proton se transforme en neutron avec émission d’un positon et d’un neutrino : A reste constant et Z diminue de 1.',
      }
    case 'electron_capture':
      return {
        labelFr: 'Capture électronique (CE)',
        shortText: 'CE',
        emittedParticle: { symbol: 'e', A: 0, Z: '−1' },
        neutrinoLabel: 'ν',
        descriptionFr:
          'Un électron interne est capturé par un proton du noyau : A reste constant et Z diminue de 1.',
      }
  }
}

/** Deterministic pseudo-random decay times in units of t₁/₂ (`t_i = -log2(u_i)`). */
export function generateStochasticDecayTimes(count: number, seed: number): number[] {
  let state = (seed >>> 0) || 1
  const nextRand = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const times: number[] = []
  for (let i = 0; i < count; i++) {
    const u = Math.max(1e-6, nextRand())
    times.push(-Math.log2(u))
  }
  return times
}

const FALLBACK_DAUGHTER_BY_Z: Record<number, string> = {
  41: 'Nb',
  42: 'Mo',
  59: 'Pr',
  60: 'Nd',
  81: 'Tl',
  82: 'Pb',
  83: 'Bi',
  84: 'Po',
  85: 'At',
  86: 'Rn',
  87: 'Fr',
  88: 'Ra',
  89: 'Ac',
  90: 'Th',
  91: 'Pa',
  92: 'U',
  93: 'Np',
  94: 'Pu',
  95: 'Am',
  96: 'Cm',
  97: 'Bk',
  98: 'Cf',
  99: 'Es',
  100: 'Fm',
  101: 'Md',
  102: 'No',
  103: 'Lr',
  104: 'Rf',
  105: 'Db',
  106: 'Sg',
  107: 'Bh',
  108: 'Hs',
  109: 'Mt',
  110: 'Ds',
  111: 'Rg',
  112: 'Cn',
  113: 'Nh',
  114: 'Fl',
  115: 'Mc',
  116: 'Lv',
}

/** Synthesizes a fallback radioisotope when jumping from a Periodic Table element not in the curated list. */
export function buildFallbackRadioisotopeForElement(
  el: ElementRecord,
  allElements: ElementRecord[],
): RadioisotopeRecord {
  const A = getElementMassNumber(el.atomicNumber, el.atomicMass)
  const useAlpha = el.atomicNumber >= 84
  const decayMode: DecayMode = useAlpha ? 'alpha' : 'beta_minus'
  const daughterZ = useAlpha ? Math.max(1, el.atomicNumber - 2) : el.atomicNumber + 1
  const daughterA = useAlpha ? Math.max(1, A - 4) : A
  const daughterEl = allElements.find((e) => e.atomicNumber === daughterZ)
  const daughterSymbol =
    daughterEl?.symbol ?? FALLBACK_DAUGHTER_BY_Z[daughterZ] ?? `Z${daughterZ}`

  const halfLifeSeconds =
    el.atomicNumber >= 110
      ? 0.25
      : el.atomicNumber >= 104
        ? 45
        : el.atomicNumber >= 96
          ? 3600 * 24 * 180
          : 3600 * 24 * 30

  return {
    id: `${el.symbol.toLowerCase()}${A}`,
    symbol: el.symbol,
    atomicNumber: el.atomicNumber,
    massNumber: A,
    nameFr: `${el.nameFr} ${A}`,
    halfLifeSeconds,
    halfLifeDisplay: formatDurationFr(halfLifeSeconds),
    decayMode,
    hasGamma: false,
    daughterSymbol,
    daughterZ,
    daughterA,
    energyMeV: useAlpha ? 6.5 : 0.8,
    categoryFr: el.synthetic ? 'Synthétique' : 'Naturel',
    usesFr:
      el.summaryFr ||
      `Isotope principal de référence pour l’élément ${el.nameFr} (Z = ${el.atomicNumber}).`,
    decayChain: [
      {
        symbol: el.symbol,
        atomicNumber: el.atomicNumber,
        massNumber: A,
        decayMode,
        halfLifeDisplay: formatDurationFr(halfLifeSeconds),
      },
      {
        symbol: daughterSymbol,
        atomicNumber: daughterZ,
        massNumber: daughterA,
        decayMode: 'stable',
      },
    ],
  }
}
