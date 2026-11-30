import type {
  CatalogSpeciesRecord,
  RedoxCoupleRecord,
} from '../../shared/chemistry.ts'

export const FARADAY_C_PER_MOL = 96485.33212
export const GAS_CONSTANT_R = 8.314462618
export const DEFAULT_HALF_CELL_VOLUME_L = 0.1 // 100 mL per beaker
export const DEFAULT_ELECTRODE_MASS_G = 10
export const INTERNAL_RESISTANCE_OHM = 1.5

export type ElectrodeKind = 'metal' | 'inert' | 'gas'

export interface HalfCellVisualMeta {
  electrodeKind: ElectrodeKind
  metalColorHex: string
  metalMolarMass: number | null
  oxColorHex: string | null
  redColorHex: string | null
  oxIsAqueous: boolean
  redIsAqueous: boolean
  oxIsGas: boolean
  redIsGas: boolean
  metalFormula: string | null
}

export interface HalfCellConfig {
  coupleId: string
  oxConcMolL: number
  redConcMolL: number
  ph: number
  electrodeMassG: number
}

export interface CellPreset {
  id: string
  nameFr: string
  subtitleFr: string
  left: Omit<HalfCellConfig, 'electrodeMassG'>
  right: Omit<HalfCellConfig, 'electrodeMassG'>
}

export interface EvaluatedHalfCell {
  side: 'left' | 'right'
  couple: RedoxCoupleRecord
  meta: HalfCellVisualMeta
  config: HalfCellConfig
  potentialV: number
  role: 'cathode' | 'anode' | 'equilibrium'
  solutionColorHex: string
  solutionOpacity: number
}

export interface EvaluatedCellState {
  left: EvaluatedHalfCell
  right: EvaluatedHalfCell
  cathode: EvaluatedHalfCell
  anode: EvaluatedHalfCell
  emfV: number
  standardEmfV: number
  currentA: number
  powerW: number
  nTotalElectrons: number
  cathodeMultiplier: number
  anodeMultiplier: number
  reactionQuotient: number
  equilibriumConstantLog10: number
  overallEquation: string
  cathodeHalfEquation: string
  anodeHalfEquation: string
  conventionalNotation: string
  isEquilibrium: boolean
  depletedReason: string | null
}

export interface DischargePoint {
  chargeC: number
  timeS: number
  emfV: number
  currentMa: number
}

export const CELL_PRESETS: CellPreset[] = [
  {
    id: 'daniell',
    nameFr: 'Pile Daniell (Zn / Cu)',
    subtitleFr: 'E° = 1,10 V · Référence classique de lycée',
    left: { coupleId: 'rx_zn2_zn', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
    right: { coupleId: 'rx_cu2_cu', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
  },
  {
    id: 'cu_ag',
    nameFr: 'Pile Cuivre / Argent',
    subtitleFr: 'E° = 0,46 V · Dépôt d’argent brillant',
    left: { coupleId: 'rx_cu2_cu', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
    right: { coupleId: 'rx_ag_ag', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
  },
  {
    id: 'fe_cu',
    nameFr: 'Pile Fer / Cuivre',
    subtitleFr: 'E° = 0,78 V · Oxydation du fer en Fe²⁺',
    left: { coupleId: 'rx_fe2_fe', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
    right: { coupleId: 'rx_cu2_cu', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
  },
  {
    id: 'mg_cu',
    nameFr: 'Pile Magnésium / Cuivre',
    subtitleFr: 'E° = 2,71 V · Grande force électromotrice',
    left: { coupleId: 'rx_mg2_mg', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
    right: { coupleId: 'rx_cu2_cu', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
  },
  {
    id: 'al_ag',
    nameFr: 'Pile Aluminium / Argent',
    subtitleFr: 'E° = 2,46 V · Stœchiométrie 3 e⁻',
    left: { coupleId: 'rx_al3_al', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
    right: { coupleId: 'rx_ag_ag', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
  },
  {
    id: 'concentration_cu',
    nameFr: 'Pile à concentration (Cu²⁺)',
    subtitleFr: 'E° = 0 V · Tension purement due à Nernst',
    left: { coupleId: 'rx_cu2_cu', oxConcMolL: 0.01, redConcMolL: 1.0, ph: 7 },
    right: { coupleId: 'rx_cu2_cu', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
  },
  {
    id: 'esh_zn',
    nameFr: 'Électrode Hydrogène (ESH / Zn)',
    subtitleFr: 'E° = 0,76 V · Cloche à H₂ (pH = 0)',
    left: { coupleId: 'rx_zn2_zn', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 7 },
    right: { coupleId: 'rx_h_h2', oxConcMolL: 1.0, redConcMolL: 1.0, ph: 0 },
  },
  {
    id: 'fe_mno4',
    nameFr: 'Pile Rédox sur Platine (Fe / MnO₄⁻)',
    subtitleFr: 'E° = 0,74 V · Couleur violette → incolore',
    left: { coupleId: 'rx_fe3_fe2', oxConcMolL: 0.5, redConcMolL: 0.5, ph: 2 },
    right: { coupleId: 'rx_mno4_mn2', oxConcMolL: 0.2, redConcMolL: 0.1, ph: 1 },
  },
]

const METAL_COLORS: Record<string, { hex: string; molarMass: number }> = {
  cu_solid: { hex: '#c87533', molarMass: 63.546 },
  zn_solid: { hex: '#9ca3af', molarMass: 65.38 },
  ag_solid: { hex: '#e4e4e7', molarMass: 107.868 },
  au_solid: { hex: '#eab308', molarMass: 196.967 },
  fe_solid: { hex: '#71717a', molarMass: 55.845 },
  al_solid: { hex: '#cbd5e1', molarMass: 26.982 },
  mg_solid: { hex: '#d4d4d8', molarMass: 24.305 },
  ni_solid: { hex: '#a3a3a3', molarMass: 58.693 },
  co_solid: { hex: '#7c8ba1', molarMass: 58.933 },
  pb_solid: { hex: '#64748b', molarMass: 207.2 },
  sn_solid: { hex: '#d1d5db', molarMass: 118.71 },
  cr_solid: { hex: '#94a3b8', molarMass: 51.996 },
  mn_solid: { hex: '#78716c', molarMass: 54.938 },
  li_solid: { hex: '#d4d4d8', molarMass: 6.94 },
  na_solid: { hex: '#d4d4d8', molarMass: 22.99 },
  k_solid: { hex: '#d4d4d8', molarMass: 39.098 },
  ca_solid: { hex: '#a8a29e', molarMass: 40.078 },
}

const ION_COLOR_OVERRIDES: Record<string, { hex: string; strength: number }> = {
  cu2_plus: { hex: '#0284c7', strength: 3.4 },
  cu_plus: { hex: '#38bdf8', strength: 0.9 },
  fe3_plus: { hex: '#d97706', strength: 4.5 },
  fe2_plus: { hex: '#4ade80', strength: 1.8 },
  mno4_minus: { hex: '#9333ea', strength: 18.0 },
  cr2o7_2minus: { hex: '#ea580c', strength: 9.0 },
  cr3_plus: { hex: '#10b981', strength: 3.4 },
  co2_plus: { hex: '#f472b6', strength: 3.2 },
  ni2_plus: { hex: '#22c55e', strength: 2.6 },
  i2: { hex: '#b45309', strength: 6.5 },
  br2: { hex: '#c2410c', strength: 5.0 },
  cl2: { hex: '#bef264', strength: 1.6 },
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  while (y !== 0) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

export function lcm(a: number, b: number): number {
  const xa = Math.abs(Math.round(a)) || 1
  const xb = Math.abs(Math.round(b)) || 1
  return (xa * xb) / gcd(xa, xb)
}

function isNeutralTint(hex: string | null | undefined): boolean {
  if (!hex) return true
  const h = hex.toLowerCase()
  return (
    h === '#ffffff' ||
    h === '#f4f4f5' ||
    h === '#e4e4e7' ||
    h === '#d4d4d8' ||
    h === '#cbd5e1' ||
    h === '#94a3b8'
  )
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const n = Number.parseInt(clean, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`
}

export function getHalfCellVisualMeta(
  couple: RedoxCoupleRecord,
  speciesMap: Map<string, CatalogSpeciesRecord>,
): HalfCellVisualMeta {
  const oxSp = couple.oxSpeciesId ? speciesMap.get(couple.oxSpeciesId) : undefined
  const redSp = couple.redSpeciesId ? speciesMap.get(couple.redSpeciesId) : undefined

  const oxIsGas = oxSp?.standardState === 'gas'
  const redIsGas = redSp?.standardState === 'gas'
  const oxIsWater = couple.oxSpeciesId === 'h2o'
  const redIsWater = couple.redSpeciesId === 'h2o'

  const redMetalOverride = couple.redSpeciesId ? METAL_COLORS[couple.redSpeciesId] : undefined
  const oxMetalOverride = couple.oxSpeciesId ? METAL_COLORS[couple.oxSpeciesId] : undefined
  const redIsSolidMetal = Boolean(
    redMetalOverride ||
      (redSp && redSp.standardState === 'solid' && redSp.kind === 'element_substance'),
  )
  const oxIsSolid = Boolean(oxMetalOverride || oxSp?.standardState === 'solid')

  let electrodeKind: ElectrodeKind = 'inert'
  let metalColorHex = '#52525b'
  let metalMolarMass: number | null = null
  let metalFormula: string | null = null

  if (redIsSolidMetal) {
    electrodeKind = 'metal'
    metalColorHex = redMetalOverride?.hex ?? redSp?.colorHex ?? '#a1a1aa'
    metalMolarMass = redMetalOverride?.molarMass ?? redSp?.molarMass ?? 60
    metalFormula = couple.redFormula
  } else if (oxIsGas || redIsGas) {
    electrodeKind = 'gas'
    metalColorHex = '#a1a1aa' // Platinum strip inside gas bell
  } else {
    electrodeKind = 'inert'
    metalColorHex = '#3f3f46' // Graphite / Pt inert electrode
  }

  const oxOverride = couple.oxSpeciesId ? ION_COLOR_OVERRIDES[couple.oxSpeciesId] : undefined
  const redOverride = couple.redSpeciesId ? ION_COLOR_OVERRIDES[couple.redSpeciesId] : undefined

  const oxCandidate = oxOverride?.hex ?? oxSp?.solutionColorHex ?? oxSp?.colorHex ?? null
  const redCandidate = redOverride?.hex ?? redSp?.solutionColorHex ?? redSp?.colorHex ?? null

  const oxColorHex =
    oxIsSolid || oxIsWater || isNeutralTint(oxCandidate) ? null : oxCandidate
  const redColorHex =
    redIsSolidMetal || redIsWater || isNeutralTint(redCandidate) ? null : redCandidate

  const oxIsAqueous =
    !oxIsSolid &&
    !oxIsWater &&
    !oxIsGas &&
    couple.oxSpeciesId !== 'h3o_plus' &&
    couple.oxSpeciesId !== 'h_plus'
  const redIsAqueous =
    !redIsSolidMetal && !redIsWater && !redIsGas && couple.redSpeciesId !== 'mno2'

  return {
    electrodeKind,
    metalColorHex,
    metalMolarMass,
    oxColorHex,
    redColorHex,
    oxIsAqueous,
    redIsAqueous,
    oxIsGas,
    redIsGas,
    metalFormula,
  }
}

export function computeHalfCellSolutionColor(
  couple: RedoxCoupleRecord,
  meta: HalfCellVisualMeta,
  oxConcMolL: number,
  redConcMolL: number,
): { hex: string; opacity: number } {
  const samples: Array<{ hex: string; weight: number }> = []
  let totalAbs = 0

  if (meta.oxColorHex && meta.oxIsAqueous && oxConcMolL > 1e-6) {
    const str =
      (couple.oxSpeciesId ? ION_COLOR_OVERRIDES[couple.oxSpeciesId]?.strength : undefined) ?? 3.0
    const w = oxConcMolL * str
    samples.push({ hex: meta.oxColorHex, weight: w })
    totalAbs += w
  }
  if (meta.redColorHex && meta.redIsAqueous && redConcMolL > 1e-6) {
    const str =
      (couple.redSpeciesId ? ION_COLOR_OVERRIDES[couple.redSpeciesId]?.strength : undefined) ?? 2.5
    const w = redConcMolL * str
    samples.push({ hex: meta.redColorHex, weight: w })
    totalAbs += w
  }

  if (samples.length === 0) {
    return { hex: '#bae6fd', opacity: 0.22 }
  }

  let sumW = 0
  let r = 0
  let g = 0
  let b = 0
  for (const s of samples) {
    const [sr, sg, sb] = parseHexRgb(s.hex)
    r += sr * s.weight
    g += sg * s.weight
    b += sb * s.weight
    sumW += s.weight
  }
  const hex = sumW > 0 ? rgbToHex(r / sumW, g / sumW, b / sumW) : '#bae6fd'
  const opacity = Math.round((0.24 + 0.56 * (1 - Math.exp(-totalAbs))) * 1000) / 1000
  return { hex, opacity }
}

export function computeHalfCellPotentialV(
  couple: RedoxCoupleRecord,
  meta: HalfCellVisualMeta,
  config: HalfCellConfig,
  temperatureC = 25,
): number {
  const tempK = Math.max(200, temperatureC + 273.15)
  const n = Math.max(1, couple.electrons)

  const aOx =
    couple.oxSpeciesId === 'h3o_plus' || couple.oxSpeciesId === 'h_plus'
      ? Math.pow(10, -config.ph)
      : meta.oxIsAqueous
        ? Math.max(1e-9, config.oxConcMolL)
        : 1

  const aRed = meta.redIsAqueous ? Math.max(1e-9, config.redConcMolL) : 1
  const aHPlus = couple.hPlus > 0 ? Math.pow(10, -config.ph) : 1

  const num = Math.pow(aOx, couple.oxStoich) * Math.pow(aHPlus, couple.hPlus)
  const den = Math.pow(aRed, couple.redStoich)
  const q = Math.max(1e-30, num / Math.max(1e-30, den))

  const eV = couple.e0V + ((GAS_CONSTANT_R * tempK) / (n * FARADAY_C_PER_MOL)) * Math.log(q)
  return Math.round(eV * 10000) / 10000
}

function formatTerm(stoich: number, formula: string): string {
  return stoich > 1 ? `${stoich} ${formula}` : formula
}

function buildHalfEquationsAndOverall(
  cathode: RedoxCoupleRecord,
  anode: RedoxCoupleRecord,
  nTotal: number,
): {
  cathodeMult: number
  anodeMult: number
  cathodeHalfEquation: string
  anodeHalfEquation: string
  overallEquation: string
} {
  const kc = nTotal / Math.max(1, cathode.electrons)
  const ka = nTotal / Math.max(1, anode.electrons)

  const cOxParts = [formatTerm(kc * cathode.oxStoich, cathode.oxFormula)]
  if (cathode.hPlus > 0) cOxParts.push(formatTerm(kc * cathode.hPlus, 'H⁺'))
  cOxParts.push(formatTerm(nTotal, 'e⁻'))
  const cRedParts = [formatTerm(kc * cathode.redStoich, cathode.redFormula)]
  if (cathode.h2o > 0) cRedParts.push(formatTerm(kc * cathode.h2o, 'H₂O'))
  const cathodeHalfEquation = `${cOxParts.join(' + ')} → ${cRedParts.join(' + ')}`

  const aRedParts = [formatTerm(ka * anode.redStoich, anode.redFormula)]
  if (anode.h2o > 0) aRedParts.push(formatTerm(ka * anode.h2o, 'H₂O'))
  const aOxParts = [formatTerm(ka * anode.oxStoich, anode.oxFormula)]
  if (anode.hPlus > 0) aOxParts.push(formatTerm(ka * anode.hPlus, 'H⁺'))
  aOxParts.push(formatTerm(nTotal, 'e⁻'))
  const anodeHalfEquation = `${aRedParts.join(' + ')} → ${aOxParts.join(' + ')}`

  // Combine reactants & products, cancelling net H⁺ and H₂O
  const netHPlusReactant = kc * cathode.hPlus - ka * anode.hPlus
  const netH2OReactant = ka * anode.h2o - kc * cathode.h2o

  const reactants: string[] = [
    formatTerm(kc * cathode.oxStoich, cathode.oxFormula),
    formatTerm(ka * anode.redStoich, anode.redFormula),
  ]
  const products: string[] = [
    formatTerm(kc * cathode.redStoich, cathode.redFormula),
    formatTerm(ka * anode.oxStoich, anode.oxFormula),
  ]

  if (netHPlusReactant > 0) reactants.push(formatTerm(netHPlusReactant, 'H⁺'))
  else if (netHPlusReactant < 0) products.push(formatTerm(-netHPlusReactant, 'H⁺'))

  if (netH2OReactant > 0) reactants.push(formatTerm(netH2OReactant, 'H₂O'))
  else if (netH2OReactant < 0) products.push(formatTerm(-netH2OReactant, 'H₂O'))

  return {
    cathodeMult: kc,
    anodeMult: ka,
    cathodeHalfEquation,
    anodeHalfEquation,
    overallEquation: `${reactants.join(' + ')} → ${products.join(' + ')}`,
  }
}

function formatCompartmentNotation(half: EvaluatedHalfCell, order: 'anode' | 'cathode'): string {
  const isMetal = half.meta.electrodeKind === 'metal'
  const electrode = isMetal
    ? half.couple.redFormula
    : half.meta.electrodeKind === 'gas'
      ? `Pt | ${half.meta.redIsGas ? half.couple.redFormula : half.couple.oxFormula}`
      : 'Pt'

  const aqPart = isMetal
    ? half.couple.oxFormula
    : `${half.couple.oxFormula}, ${half.couple.redFormula}`

  return order === 'anode' ? `${electrode} | ${aqPart}` : `${aqPart} | ${electrode}`
}

export function evaluateCellState(
  leftCouple: RedoxCoupleRecord,
  rightCouple: RedoxCoupleRecord,
  leftConfig: HalfCellConfig,
  rightConfig: HalfCellConfig,
  speciesMap: Map<string, CatalogSpeciesRecord>,
  options: {
    circuitClosed: boolean
    loadResistanceOhm: number
    temperatureC: number
  },
): EvaluatedCellState {
  const leftMeta = getHalfCellVisualMeta(leftCouple, speciesMap)
  const rightMeta = getHalfCellVisualMeta(rightCouple, speciesMap)

  const leftV = computeHalfCellPotentialV(leftCouple, leftMeta, leftConfig, options.temperatureC)
  const rightV = computeHalfCellPotentialV(rightCouple, rightMeta, rightConfig, options.temperatureC)

  const leftVis = computeHalfCellSolutionColor(
    leftCouple,
    leftMeta,
    leftConfig.oxConcMolL,
    leftConfig.redConcMolL,
  )
  const rightVis = computeHalfCellSolutionColor(
    rightCouple,
    rightMeta,
    rightConfig.oxConcMolL,
    rightConfig.redConcMolL,
  )

  const diff = rightV - leftV
  const isEquilibrium = Math.abs(diff) < 0.002

  const rightIsCathode = diff >= 0
  const leftRole: EvaluatedHalfCell['role'] = isEquilibrium
    ? 'equilibrium'
    : rightIsCathode
      ? 'anode'
      : 'cathode'
  const rightRole: EvaluatedHalfCell['role'] = isEquilibrium
    ? 'equilibrium'
    : rightIsCathode
      ? 'cathode'
      : 'anode'

  const left: EvaluatedHalfCell = {
    side: 'left',
    couple: leftCouple,
    meta: leftMeta,
    config: leftConfig,
    potentialV: leftV,
    role: leftRole,
    solutionColorHex: leftVis.hex,
    solutionOpacity: leftVis.opacity,
  }
  const right: EvaluatedHalfCell = {
    side: 'right',
    couple: rightCouple,
    meta: rightMeta,
    config: rightConfig,
    potentialV: rightV,
    role: rightRole,
    solutionColorHex: rightVis.hex,
    solutionOpacity: rightVis.opacity,
  }

  const cathode = rightIsCathode ? right : left
  const anode = rightIsCathode ? left : right

  // Check limiting reactant depletion
  let depletedReason: string | null = null
  if (anode.meta.electrodeKind === 'metal' && anode.config.electrodeMassG <= 0.02) {
    depletedReason = `Électrode ${anode.couple.redFormula} entièrement consommée.`
  } else if (anode.meta.redIsAqueous && anode.config.redConcMolL <= 1e-6) {
    depletedReason = `Réducteur ${anode.couple.redFormula} épuisé à l’anode.`
  } else if (cathode.meta.oxIsAqueous && cathode.config.oxConcMolL <= 1e-6) {
    depletedReason = `Oxydant ${cathode.couple.oxFormula} épuisé à la cathode.`
  }

  const emfV = Math.max(0, Math.round(Math.abs(diff) * 1000) / 1000)
  const standardEmfV = Math.round((cathode.couple.e0V - anode.couple.e0V) * 1000) / 1000

  const rTotal = Math.max(0.5, options.loadResistanceOhm + INTERNAL_RESISTANCE_OHM)
  const currentA =
    options.circuitClosed && !isEquilibrium && !depletedReason ? emfV / rTotal : 0
  const powerW = emfV * currentA

  const nTotalElectrons = lcm(cathode.couple.electrons, anode.couple.electrons)
  const eq = buildHalfEquationsAndOverall(cathode.couple, anode.couple, nTotalElectrons)

  const tempK = Math.max(200, options.temperatureC + 273.15)
  const aCathOx =
    cathode.couple.oxSpeciesId === 'h3o_plus' || cathode.couple.oxSpeciesId === 'h_plus'
      ? Math.pow(10, -cathode.config.ph)
      : cathode.meta.oxIsAqueous
        ? Math.max(1e-9, cathode.config.oxConcMolL)
        : 1
  const aCathRed = cathode.meta.redIsAqueous ? Math.max(1e-9, cathode.config.redConcMolL) : 1
  const aAnOx = anode.meta.oxIsAqueous ? Math.max(1e-9, anode.config.oxConcMolL) : 1
  const aAnRed = anode.meta.redIsAqueous ? Math.max(1e-9, anode.config.redConcMolL) : 1

  const numQ =
    Math.pow(aCathRed, eq.cathodeMult * cathode.couple.redStoich) *
    Math.pow(aAnOx, eq.anodeMult * anode.couple.oxStoich)
  const denQ =
    Math.pow(aCathOx, eq.cathodeMult * cathode.couple.oxStoich) *
    Math.pow(aAnRed, eq.anodeMult * anode.couple.redStoich)
  const reactionQuotient = Math.max(1e-30, numQ / Math.max(1e-30, denQ))

  const equilibriumConstantLog10 =
    (nTotalElectrons * FARADAY_C_PER_MOL * standardEmfV) /
    (GAS_CONSTANT_R * tempK * Math.LN10)

  const conventionalNotation = `(−) ${formatCompartmentNotation(anode, 'anode')} ‖ ${formatCompartmentNotation(cathode, 'cathode')} (+)`

  return {
    left,
    right,
    cathode,
    anode,
    emfV,
    standardEmfV,
    currentA,
    powerW,
    nTotalElectrons,
    cathodeMultiplier: eq.cathodeMult,
    anodeMultiplier: eq.anodeMult,
    reactionQuotient,
    equilibriumConstantLog10,
    overallEquation: eq.overallEquation,
    cathodeHalfEquation: eq.cathodeHalfEquation,
    anodeHalfEquation: eq.anodeHalfEquation,
    conventionalNotation,
    isEquilibrium,
    depletedReason,
  }
}

export function stepCellDischarge(
  cellState: EvaluatedCellState,
  speciesMap: Map<string, CatalogSpeciesRecord>,
  dtSeconds: number,
  options: { loadResistanceOhm: number; temperatureC: number },
  volumeL = DEFAULT_HALF_CELL_VOLUME_L,
): {
  nextLeftConfig: HalfCellConfig
  nextRightConfig: HalfCellConfig
  deltaChargeC: number
  deltaTimeS: number
  stopped: boolean
} {
  let leftCfg: HalfCellConfig = { ...cellState.left.config }
  let rightCfg: HalfCellConfig = { ...cellState.right.config }
  let totalDeltaQ = 0
  let totalDeltaT = 0
  let stopped = false

  const subSteps = 6
  const subDt = dtSeconds / subSteps

  for (let i = 0; i < subSteps; i += 1) {
    const cur = evaluateCellState(
      cellState.left.couple,
      cellState.right.couple,
      leftCfg,
      rightCfg,
      speciesMap,
      {
        circuitClosed: true,
        loadResistanceOhm: options.loadResistanceOhm,
        temperatureC: options.temperatureC,
      },
    )
    if (cur.isEquilibrium || cur.depletedReason || cur.currentA <= 1e-6) {
      stopped = true
      break
    }

    let deltaNe = (cur.currentA * subDt) / FARADAY_C_PER_MOL
    const cath = cur.cathode
    const an = cur.anode
    const cathOxRate = cath.couple.oxStoich / Math.max(1, cath.couple.electrons)
    const cathRedRate = cath.couple.redStoich / Math.max(1, cath.couple.electrons)
    const anRedRate = an.couple.redStoich / Math.max(1, an.couple.electrons)
    const anOxRate = an.couple.oxStoich / Math.max(1, an.couple.electrons)

    // Clamp against limiting reactants so nothing goes negative
    if (an.meta.electrodeKind === 'metal' && an.meta.metalMolarMass) {
      const availMol = Math.max(0, an.config.electrodeMassG - 0.01) / an.meta.metalMolarMass
      deltaNe = Math.min(deltaNe, availMol / anRedRate)
    } else if (an.meta.redIsAqueous) {
      const availMol = Math.max(0, an.config.redConcMolL - 1e-6) * volumeL
      deltaNe = Math.min(deltaNe, availMol / anRedRate)
    }
    if (cath.meta.oxIsAqueous) {
      const availMol = Math.max(0, cath.config.oxConcMolL - 1e-6) * volumeL
      deltaNe = Math.min(deltaNe, availMol / cathOxRate)
    }

    if (deltaNe <= 1e-10) {
      stopped = true
      break
    }

    const actualQ = deltaNe * FARADAY_C_PER_MOL
    totalDeltaQ += actualQ
    totalDeltaT += actualQ / cur.currentA

    const updateAnode = (cfg: HalfCellConfig): HalfCellConfig => {
      const next = { ...cfg }
      if (an.meta.electrodeKind === 'metal' && an.meta.metalMolarMass) {
        next.electrodeMassG = Math.max(
          0,
          cfg.electrodeMassG - deltaNe * anRedRate * an.meta.metalMolarMass,
        )
      } else if (an.meta.redIsAqueous) {
        next.redConcMolL = Math.max(1e-7, cfg.redConcMolL - (deltaNe * anRedRate) / volumeL)
      }
      if (an.meta.oxIsAqueous) {
        next.oxConcMolL = Math.min(5, cfg.oxConcMolL + (deltaNe * anOxRate) / volumeL)
      }
      return next
    }

    const updateCathode = (cfg: HalfCellConfig): HalfCellConfig => {
      const next = { ...cfg }
      if (cath.meta.oxIsAqueous) {
        next.oxConcMolL = Math.max(1e-7, cfg.oxConcMolL - (deltaNe * cathOxRate) / volumeL)
      }
      if (cath.meta.electrodeKind === 'metal' && cath.meta.metalMolarMass) {
        next.electrodeMassG = Math.min(
          DEFAULT_ELECTRODE_MASS_G * 2.5,
          cfg.electrodeMassG + deltaNe * cathRedRate * cath.meta.metalMolarMass,
        )
      } else if (cath.meta.redIsAqueous) {
        next.redConcMolL = Math.min(5, cfg.redConcMolL + (deltaNe * cathRedRate) / volumeL)
      }
      return next
    }

    if (cath.side === 'right') {
      leftCfg = updateAnode(leftCfg)
      rightCfg = updateCathode(rightCfg)
    } else {
      rightCfg = updateAnode(rightCfg)
      leftCfg = updateCathode(leftCfg)
    }
  }

  return {
    nextLeftConfig: leftCfg,
    nextRightConfig: rightCfg,
    deltaChargeC: totalDeltaQ,
    deltaTimeS: totalDeltaT,
    stopped,
  }
}
