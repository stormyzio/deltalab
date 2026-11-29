import type {
  CanvasFlaskNode,
  CatalogSpeciesRecord,
  SpeciesRecord,
} from '../../shared/chemistry.ts'

export interface DistillableComponent {
  speciesId: string
  isWater: boolean
  displayFormula: string
  nameFr: string
  boilingPointC: number
  molarMass: number
  densityGPerCm3: number
  amountMol: number
  volumeMl: number
  colorHex: string | null
}

export interface DistillationPoint {
  distillateVolumeMl: number
  headTempC: number
  potTempC: number
  dominantSpeciesId: string
  dominantFormula: string
  dominantShare: number
}

export interface DistillationSessionState {
  sourceId: string
  receiverId: string
  mode: 'simple' | 'fractional'
  initialSourceWaterMl: number
  initialSourceSolutesMol: Record<string, number>
  initialReceiverWaterMl: number
  initialReceiverSolutesMol: Record<string, number>
  initialVolatileMl: number
  totalDistilledMl: number
  fractionIndex: number
  fractionSplitsMl: number[]
  running: boolean
  speedMultiplier: 1 | 2 | 4
  points: DistillationPoint[]
}

export interface VaporEquilibriumResult {
  potTempC: number
  headTempC: number
  vaporMoleFractions: Record<string, number>
  dominant: DistillableComponent
  dominantShare: number
}

export interface DistillationStepResult {
  nextSourceWaterMl: number
  nextSourceSolutesMol: Record<string, number>
  addReceiverWaterMl: number
  addReceiverSolutesMol: Record<string, number>
  distilledMl: number
  headTempC: number
  potTempC: number
  dominantSpeciesId: string
  dominantFormula: string
  dominantShare: number
}

const WATER_MOLAR_MASS = 18.015

function getComponentDensity(sp: SpeciesRecord | CatalogSpeciesRecord): number {
  if (
    typeof sp.densityGPerCm3 === 'number' &&
    Number.isFinite(sp.densityGPerCm3) &&
    sp.densityGPerCm3 > 0.25
  ) {
    return sp.densityGPerCm3
  }
  const d = sp.behaviors?.densityGPerMl
  return typeof d === 'number' && Number.isFinite(d) && d > 0.25 ? d : 0.85
}

export function getDistillableComponents(
  flask: CanvasFlaskNode,
  speciesMap: Map<string, CatalogSpeciesRecord>,
): DistillableComponent[] {
  const list: DistillableComponent[] = []

  if (flask.solution.hasWater && flask.solution.waterVolumeMl > 0.05) {
    const h2o = speciesMap.get('h2o')
    list.push({
      speciesId: 'h2o',
      isWater: true,
      displayFormula: h2o?.displayFormula ?? 'H₂O',
      nameFr: h2o?.nameFr ?? 'Eau',
      boilingPointC: h2o?.boilingPointC ?? 100,
      molarMass: WATER_MOLAR_MASS,
      densityGPerCm3: 1.0,
      amountMol: flask.solution.waterVolumeMl / WATER_MOLAR_MASS,
      volumeMl: flask.solution.waterVolumeMl,
      colorHex: '#bae6fd',
    })
  }

  for (const [spId, mol] of Object.entries(flask.solution.solutesMol)) {
    if (mol <= 1e-6 || spId === 'h2o') continue
    const sp = speciesMap.get(spId)
    if (!sp || sp.standardState !== 'liquid') continue
    if (sp.boilingPointC === null || sp.boilingPointC > 260) continue
    const density = getComponentDensity(sp)
    const volMl = (mol * sp.molarMass) / density
    if (volMl <= 0.02) continue
    list.push({
      speciesId: sp.id,
      isWater: false,
      displayFormula: sp.displayFormula,
      nameFr: sp.nameFr,
      boilingPointC: sp.boilingPointC,
      molarMass: sp.molarMass,
      densityGPerCm3: density,
      amountMol: mol,
      volumeMl: volMl,
      colorHex: sp.solutionColorHex ?? sp.colorHex ?? null,
    })
  }

  list.sort((a, b) => a.boilingPointC - b.boilingPointC)
  return list
}

export function canDistillFlask(
  flask: CanvasFlaskNode,
  speciesMap: Map<string, CatalogSpeciesRecord>,
): boolean {
  const comps = getDistillableComponents(flask, speciesMap)
  if (comps.length === 0) return false
  const totalVol = comps.reduce((acc, c) => acc + c.volumeMl, 0)
  if (totalVol < 2) return false
  if (comps.length >= 2) return true
  const volatileIds = new Set(comps.map((c) => c.speciesId))
  const hasNonVolatile = Object.entries(flask.solution.solutesMol).some(
    ([id, mol]) => mol > 1e-5 && !volatileIds.has(id),
  )
  return hasNonVolatile
}

export function findDistillationPairs(
  flasks: CanvasFlaskNode[],
  speciesMap: Map<string, CatalogSpeciesRecord>,
): {
  sources: CanvasFlaskNode[]
  receivers: CanvasFlaskNode[]
} {
  const sources = flasks
    .filter((f) => canDistillFlask(f, speciesMap))
    .sort((a, b) => {
      const aScore = a.vessel.vesselType === 'round_bottom_flask' ? 0 : 1
      const bScore = b.vessel.vesselType === 'round_bottom_flask' ? 0 : 1
      return aScore - bScore
    })

  const receivers = flasks
    .filter(
      (f) =>
        f.vessel.vesselType === 'erlenmeyer' ||
        f.vessel.vesselType === 'beaker' ||
        f.vessel.vesselType === 'test_tube' ||
        f.vessel.vesselType === 'graduated_cylinder' ||
        f.vessel.vesselType === 'volumetric_flask',
    )
    .sort((a, b) => {
      const aScore = a.vessel.vesselType === 'erlenmeyer' ? 0 : 1
      const bScore = b.vessel.vesselType === 'erlenmeyer' ? 0 : 1
      return aScore - bScore
    })

  return { sources, receivers }
}

/** Trouton vapor pressure ratio P_i*(T) / P_atm */
function vaporPressureRatio(boilingPointC: number, tempC: number): number {
  const tbK = boilingPointC + 273.15
  const tK = Math.max(200, tempC + 273.15)
  // Using Trouton's constant ΔH_vap / R ≈ 10.6 * T_b for realistic volatile curves
  const expArg = Math.max(-20, Math.min(20, 10.6 * (1 - tbK / tK)))
  return Math.exp(expArg)
}

function solveBubblePointC(
  moleFractions: Array<{ boilingPointC: number; x: number }>,
): number {
  if (moleFractions.length === 0) return 100
  let lo = Math.min(...moleFractions.map((c) => c.boilingPointC)) - 5
  let hi = Math.max(...moleFractions.map((c) => c.boilingPointC)) + 5

  for (let iter = 0; iter < 20; iter += 1) {
    const mid = (lo + hi) * 0.5
    let sumY = 0
    for (const c of moleFractions) {
      sumY += c.x * vaporPressureRatio(c.boilingPointC, mid)
    }
    if (sumY >= 1) hi = mid
    else lo = mid
  }
  return Math.round(((lo + hi) * 0.5) * 100) / 100
}

export function computeVaporEquilibrium(
  components: DistillableComponent[],
  mode: 'simple' | 'fractional',
): VaporEquilibriumResult | null {
  if (components.length === 0) return null
  const totalMol = components.reduce((acc, c) => acc + c.amountMol, 0)
  if (totalMol <= 1e-8) return null

  const liquidFractions = components.map((c) => ({
    comp: c,
    x: c.amountMol / totalMol,
  }))

  const potTempC = solveBubblePointC(
    liquidFractions.map((item) => ({ boilingPointC: item.comp.boilingPointC, x: item.x })),
  )

  // Stage-1 Raoult vapor fractions
  let stageComps = liquidFractions.map((item) => ({
    comp: item.comp,
    y: item.x * vaporPressureRatio(item.comp.boilingPointC, potTempC),
  }))
  const normalize = (arr: typeof stageComps) => {
    const sum = arr.reduce((acc, it) => acc + it.y, 0) || 1
    return arr.map((it) => ({ comp: it.comp, y: it.y / sum }))
  }
  stageComps = normalize(stageComps)

  // Column rectification enrichment (fractional Vigreux vs simple head)
  const extraStages = mode === 'fractional' ? 4 : 1
  for (let s = 0; s < extraStages; s += 1) {
    const stageTemp = solveBubblePointC(
      stageComps.map((it) => ({ boilingPointC: it.comp.boilingPointC, x: it.y })),
    )
    stageComps = normalize(
      stageComps.map((it) => ({
        comp: it.comp,
        y: it.y * vaporPressureRatio(it.comp.boilingPointC, stageTemp),
      })),
    )
  }

  // Respect classic Ethanol (c2h6o) / Water (h2o) azeotrope at 95.6 mol% EtOH / 78.2 °C
  const etohItem = stageComps.find((c) => c.comp.speciesId === 'c2h6o')
  const waterItem = stageComps.find((c) => c.comp.speciesId === 'h2o')
  if (etohItem && waterItem && etohItem.y > 0.956 && etohItem.comp.amountMol > 0) {
    const totalPair = etohItem.y + waterItem.y
    if (totalPair > 0.5) {
      etohItem.y = 0.956 * totalPair
      waterItem.y = 0.044 * totalPair
      stageComps = normalize(stageComps)
    }
  }

  let headTempC = solveBubblePointC(
    stageComps.map((it) => ({ boilingPointC: it.comp.boilingPointC, x: it.y })),
  )
  if (etohItem && waterItem && etohItem.y > 0.9) {
    headTempC = Math.max(78.2, headTempC)
  }

  const vaporMoleFractions: Record<string, number> = {}
  let dominant = stageComps[0]
  for (const it of stageComps) {
    vaporMoleFractions[it.comp.speciesId] = it.y
    if (it.y > dominant.y) dominant = it
  }

  return {
    potTempC: Math.round(potTempC * 10) / 10,
    headTempC: Math.round(headTempC * 10) / 10,
    vaporMoleFractions,
    dominant: dominant.comp,
    dominantShare: dominant.y,
  }
}

export function computeDistillationStep(
  source: CanvasFlaskNode,
  receiver: CanvasFlaskNode,
  speciesMap: Map<string, CatalogSpeciesRecord>,
  requestedMl: number,
  mode: 'simple' | 'fractional',
): DistillationStepResult | null {
  const components = getDistillableComponents(source, speciesMap)
  if (components.length === 0) return null

  const eq = computeVaporEquilibrium(components, mode)
  if (!eq) return null

  const totalVolatileMl = components.reduce((acc, c) => acc + c.volumeMl, 0)
  const volatileIds = new Set(components.map((c) => c.speciesId))
  const hasNonVolatile = Object.entries(source.solution.solutesMol).some(
    ([id, mol]) => mol > 1e-5 && !volatileIds.has(id),
  )

  const minRemainMl = hasNonVolatile ? 0.8 : 0.1
  const receiverFreeMl = Math.max(
    0,
    receiver.vessel.capacityMl - receiver.solution.totalVolumeMl,
  )
  const maxStepMl = Math.min(Math.max(0, totalVolatileMl - minRemainMl), receiverFreeMl)
  const targetStepMl = Math.min(requestedMl, maxStepMl)
  if (targetStepMl < 0.06) return null

  // Compute molar volume of condensed vapor mixture to convert target mL -> Δn_total
  let molarVolumeVaporMlPerMol = 0
  for (const c of components) {
    const y = eq.vaporMoleFractions[c.speciesId] ?? 0
    molarVolumeVaporMlPerMol += y * (c.molarMass / c.densityGPerCm3)
  }
  if (molarVolumeVaporMlPerMol <= 1e-6) return null

  let totalCondensedMol = targetStepMl / molarVolumeVaporMlPerMol
  // Clamp so no component exceeds what is left in the pot
  for (const c of components) {
    const y = eq.vaporMoleFractions[c.speciesId] ?? 0
    if (y > 1e-8) {
      totalCondensedMol = Math.min(totalCondensedMol, (c.amountMol * 0.995) / y)
    }
  }
  if (totalCondensedMol <= 1e-7) return null

  let nextSourceWaterMl = source.solution.waterVolumeMl
  let addReceiverWaterMl = 0
  const nextSourceSolutesMol: Record<string, number> = { ...source.solution.solutesMol }
  const addReceiverSolutesMol: Record<string, number> = {}
  let actualDistilledMl = 0

  for (const c of components) {
    const y = eq.vaporMoleFractions[c.speciesId] ?? 0
    const deltaMol = totalCondensedMol * y
    if (deltaMol <= 1e-9) continue
    const deltaVolMl = (deltaMol * c.molarMass) / c.densityGPerCm3
    actualDistilledMl += deltaVolMl

    if (c.isWater) {
      nextSourceWaterMl = Math.max(0, Math.round((nextSourceWaterMl - deltaVolMl) * 100) / 100)
      addReceiverWaterMl += deltaVolMl
    } else {
      const remaining = (nextSourceSolutesMol[c.speciesId] ?? 0) - deltaMol
      if (remaining > 1e-6) {
        nextSourceSolutesMol[c.speciesId] = Math.round(remaining * 1e6) / 1e6
      } else {
        delete nextSourceSolutesMol[c.speciesId]
      }
      addReceiverSolutesMol[c.speciesId] = Math.round(deltaMol * 1e6) / 1e6
    }
  }

  actualDistilledMl = Math.round(actualDistilledMl * 100) / 100
  addReceiverWaterMl = Math.round(addReceiverWaterMl * 100) / 100
  if (actualDistilledMl < 0.04) return null

  return {
    nextSourceWaterMl,
    nextSourceSolutesMol,
    addReceiverWaterMl,
    addReceiverSolutesMol,
    distilledMl: actualDistilledMl,
    headTempC: eq.headTempC,
    potTempC: eq.potTempC,
    dominantSpeciesId: eq.dominant.speciesId,
    dominantFormula: eq.dominant.displayFormula,
    dominantShare: eq.dominantShare,
  }
}

export function buildInitialDistillationSession(
  source: CanvasFlaskNode,
  receiver: CanvasFlaskNode,
  speciesMap: Map<string, CatalogSpeciesRecord>,
  mode: 'simple' | 'fractional' = 'fractional',
): DistillationSessionState {
  const comps = getDistillableComponents(source, speciesMap)
  const initialVolatileMl = Math.round(
    comps.reduce((acc, c) => acc + c.volumeMl, 0) * 10,
  ) / 10
  const eq = computeVaporEquilibrium(comps, mode)
  const firstPoint: DistillationPoint = {
    distillateVolumeMl: 0,
    headTempC: eq?.headTempC ?? 20,
    potTempC: eq?.potTempC ?? 20,
    dominantSpeciesId: eq?.dominant.speciesId ?? 'h2o',
    dominantFormula: eq?.dominant.displayFormula ?? 'H₂O',
    dominantShare: eq?.dominantShare ?? 1,
  }

  return {
    sourceId: source.id,
    receiverId: receiver.id,
    mode,
    initialSourceWaterMl: source.solution.waterVolumeMl,
    initialSourceSolutesMol: { ...source.solution.solutesMol },
    initialReceiverWaterMl: receiver.solution.waterVolumeMl,
    initialReceiverSolutesMol: { ...receiver.solution.solutesMol },
    initialVolatileMl,
    totalDistilledMl: 0,
    fractionIndex: 1,
    fractionSplitsMl: [],
    running: false,
    speedMultiplier: 1,
    points: [firstPoint],
  }
}
