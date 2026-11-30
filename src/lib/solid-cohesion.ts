import type { CatalogSpeciesRecord } from '../../shared/chemistry.ts'

export type SolidClass = 'ionic' | 'molecular'
export type InteractionKind = 'electrostatic' | 'hydrogen_bond' | 'van_der_waals'
export type SolventId = 'water' | 'cyclohexane'

export type MolecularGeometryKind =
  | 'water'
  | 'diatomic_i2'
  | 'linear_co2'
  | 'pyramidal_nh3'
  | 'ring_glucose'

export interface DissolutionIonProduct {
  formula: string
  stoich: number
  charge: number
  colorHex: string
  radiusScale: number
}

export interface SolidCohesionSpec {
  id: string
  nameFr: string
  displayFormula: string
  solidClass: SolidClass
  dominantInteraction: InteractionKind
  secondaryInteraction?: InteractionKind
  interactionLabelFr: string
  cohesionEnergyKjMol: number
  meltingPointC: number
  molarMassGPerMol: number
  solubilityWaterGPerL: number
  solubilityCyclohexaneGPerL: number
  isPolarMolecule?: boolean
  molecularGeometry?: MolecularGeometryKind
  solidColorHex: string
  waterSolutionColorHex: string | null
  cyclohexaneSolutionColorHex: string | null
  conductivitySolidFr: string
  conductivityWaterFr: string
  cation?: DissolutionIonProduct
  anion?: DissolutionIonProduct
  dissolutionEquationWater: string | null
  explanationFr: string
  solvationNoteFr: string
}

export const COHESION_SOLIDS: SolidCohesionSpec[] = [
  {
    id: 'nacl',
    nameFr: 'Chlorure de sodium',
    displayFormula: 'NaCl',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique (Coulomb)',
    cohesionEnergyKjMol: 787,
    meltingPointC: 801,
    molarMassGPerMol: 58.44,
    solubilityWaterGPerL: 359,
    solubilityCyclohexaneGPerL: 0,
    solidColorHex: '#e4e4e7',
    waterSolutionColorHex: '#bae6fd',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant (ions fixes dans le réseau)',
    conductivityWaterFr: 'Conductrice (ions Na⁺ et Cl⁻ mobiles)',
    cation: { formula: 'Na⁺', stoich: 1, charge: 1, colorHex: '#ab5cf2', radiusScale: 0.28 },
    anion: { formula: 'Cl⁻', stoich: 1, charge: -1, colorHex: '#22c55e', radiusScale: 0.42 },
    dissolutionEquationWater: 'NaCl(s) → Na⁺(aq) + Cl⁻(aq)',
    explanationFr:
      'Les cations Na⁺ et anions Cl⁻ s’attirent en 3D par force de Coulomb. Lors d’un glissement de plans cristallins, les ions de même signe se font face et se repoussent : le cristal est cassant.',
    solvationNoteFr:
      'Les molécules d’eau (polaires) orientent leur pôle δ⁻ (O) vers Na⁺ et leurs pôles δ⁺ (H) vers Cl⁻ pour vaincre l’énergie réticulaire.',
  },
  {
    id: 'cacl2',
    nameFr: 'Chlorure de calcium',
    displayFormula: 'CaCl₂',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique (|q₊·q₋| = 2)',
    cohesionEnergyKjMol: 2258,
    meltingPointC: 772,
    molarMassGPerMol: 110.98,
    solubilityWaterGPerL: 745,
    solubilityCyclohexaneGPerL: 0,
    solidColorHex: '#f4f4f5',
    waterSolutionColorHex: '#bae6fd',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Très conductrice (3 ions libérés par motif)',
    cation: { formula: 'Ca²⁺', stoich: 1, charge: 2, colorHex: '#38bdf8', radiusScale: 0.3 },
    anion: { formula: 'Cl⁻', stoich: 2, charge: -1, colorHex: '#22c55e', radiusScale: 0.42 },
    dissolutionEquationWater: 'CaCl₂(s) → Ca²⁺(aq) + 2 Cl⁻(aq)',
    explanationFr:
      'La charge +2 de Ca²⁺ exige deux anions Cl⁻ par cation pour assurer l’électroneutralité du cristal comme de la solution : 1×(+2) + 2×(−1) = 0.',
    solvationNoteFr:
      'Forte hydratation exothermique de Ca²⁺ (+2) entouré par les atomes d’oxygène δ⁻ de l’eau.',
  },
  {
    id: 'cuso4',
    nameFr: 'Sulfate de cuivre(II)',
    displayFormula: 'CuSO₄',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique ion-polyatomique',
    cohesionEnergyKjMol: 2650,
    meltingPointC: 200,
    molarMassGPerMol: 159.61,
    solubilityWaterGPerL: 203,
    solubilityCyclohexaneGPerL: 0,
    solidColorHex: '#d4d4d8',
    waterSolutionColorHex: '#0284c7',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Conductrice (Cu²⁺ bleu + SO₄²⁻)',
    cation: { formula: 'Cu²⁺', stoich: 1, charge: 2, colorHex: '#0284c7', radiusScale: 0.29 },
    anion: { formula: 'SO₄²⁻', stoich: 1, charge: -2, colorHex: '#f59e0b', radiusScale: 0.46 },
    dissolutionEquationWater: 'CuSO₄(s) → Cu²⁺(aq) + SO₄²⁻(aq)',
    explanationFr:
      'Solide ionique anhydre quasi blanc ; l’assemblage de Cu²⁺ et d’anions polyatomiques tétraédriques SO₄²⁻ assure sa cohésion électrostatique.',
    solvationNoteFr:
      'La solvatation de Cu²⁺ par 6 molécules d’eau donne le complexe aqueux [Cu(H₂O)₆]²⁺ bleu caractéristique.',
  },
  {
    id: 'fecl3',
    nameFr: 'Chlorure de fer(III)',
    displayFormula: 'FeCl₃',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique (Fe³⁺ / Cl⁻)',
    cohesionEnergyKjMol: 5430,
    meltingPointC: 306,
    molarMassGPerMol: 162.2,
    solubilityWaterGPerL: 920,
    solubilityCyclohexaneGPerL: 0,
    solidColorHex: '#78350f',
    waterSolutionColorHex: '#d97706',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Très conductrice (4 ions / motif)',
    cation: { formula: 'Fe³⁺', stoich: 1, charge: 3, colorHex: '#d97706', radiusScale: 0.27 },
    anion: { formula: 'Cl⁻', stoich: 3, charge: -1, colorHex: '#22c55e', radiusScale: 0.42 },
    dissolutionEquationWater: 'FeCl₃(s) → Fe³⁺(aq) + 3 Cl⁻(aq)',
    explanationFr:
      'Pour neutraliser la charge +3 du cation Fe³⁺, trois anions Cl⁻ sont associés dans la formule statistique.',
    solvationNoteFr:
      'Chaque mole dissoute libère 4 mol d’ions, avec [Cl⁻] = 3·C et une coloration ambre-rouille due à Fe³⁺ hydraté.',
  },
  {
    id: 'kmno4',
    nameFr: 'Permanganate de potassium',
    displayFormula: 'KMnO₄',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique (K⁺ / MnO₄⁻)',
    cohesionEnergyKjMol: 720,
    meltingPointC: 240,
    molarMassGPerMol: 158.03,
    solubilityWaterGPerL: 64,
    solubilityCyclohexaneGPerL: 0,
    solidColorHex: '#581c87',
    waterSolutionColorHex: '#9333ea',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Conductrice (solution violette intense)',
    cation: { formula: 'K⁺', stoich: 1, charge: 1, colorHex: '#ab5cf2', radiusScale: 0.34 },
    anion: { formula: 'MnO₄⁻', stoich: 1, charge: -1, colorHex: '#9333ea', radiusScale: 0.45 },
    dissolutionEquationWater: 'KMnO₄(s) → K⁺(aq) + MnO₄⁻(aq)',
    explanationFr:
      'Cristaux violet sombre de cations potassium K⁺ et d’anions polyatomiques permanganate MnO₄⁻.',
    solvationNoteFr:
      'L’ion MnO₄⁻ dispersé et solvaté colore immédiatement l’eau en violet intense sans migration dans un solvant apolaire.',
  },
  {
    id: 'na2so4',
    nameFr: 'Sulfate de sodium',
    displayFormula: 'Na₂SO₄',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique (2 Na⁺ / SO₄²⁻)',
    cohesionEnergyKjMol: 1827,
    meltingPointC: 884,
    molarMassGPerMol: 142.04,
    solubilityWaterGPerL: 195,
    solubilityCyclohexaneGPerL: 0,
    solidColorHex: '#f4f4f5',
    waterSolutionColorHex: '#bae6fd',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Conductrice ([Na⁺] = 2·C)',
    cation: { formula: 'Na⁺', stoich: 2, charge: 1, colorHex: '#ab5cf2', radiusScale: 0.28 },
    anion: { formula: 'SO₄²⁻', stoich: 1, charge: -2, colorHex: '#f59e0b', radiusScale: 0.46 },
    dissolutionEquationWater: 'Na₂SO₄(s) → 2 Na⁺(aq) + SO₄²⁻(aq)',
    explanationFr:
      'Deux cations Na⁺ (+1) équilibrent un anion sulfate SO₄²⁻ (−2). Température de fusion élevée (884 °C) typique des solides ioniques.',
    solvationNoteFr:
      'En solution, les ions sodium voient leur concentration doubler par rapport à la concentration apportée : [Na⁺] = 2·C.',
  },
  {
    id: 'mgo',
    nameFr: 'Oxyde de magnésium',
    displayFormula: 'MgO',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction coulombienne très forte (|q₊·q₋| = 4)',
    cohesionEnergyKjMol: 3795,
    meltingPointC: 2852,
    molarMassGPerMol: 40.3,
    solubilityWaterGPerL: 0,
    solubilityCyclohexaneGPerL: 0,
    solidColorHex: '#fafafa',
    waterSolutionColorHex: null,
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant (réfractaire jusqu’à 2852 °C)',
    conductivityWaterFr: 'Insoluble dans l’eau pure',
    cation: { formula: 'Mg²⁺', stoich: 1, charge: 2, colorHex: '#22c55e', radiusScale: 0.26 },
    anion: { formula: 'O²⁻', stoich: 1, charge: -2, colorHex: '#ef4444', radiusScale: 0.38 },
    dissolutionEquationWater: null,
    explanationFr:
      'Les petits ions doublement chargés Mg²⁺ et O²⁻ engendrent une attraction coulombienne 4 fois plus intense que NaCl (E_rét ≈ 3800 kJ/mol, Tf = 2852 °C).',
    solvationNoteFr:
      'La solvatation par l’eau ne compense pas l’énergie du réseau cristallin : le cristal reste cohésif et ne se dissout pas.',
  },
  {
    id: 'h2o',
    nameFr: 'Glace (eau solide)',
    displayFormula: 'H₂O',
    solidClass: 'molecular',
    dominantInteraction: 'hydrogen_bond',
    secondaryInteraction: 'van_der_waals',
    interactionLabelFr: 'Liaisons hydrogène (O–H···O) + Van der Waals',
    cohesionEnergyKjMol: 51,
    meltingPointC: 0,
    molarMassGPerMol: 18.015,
    solubilityWaterGPerL: 1000,
    solubilityCyclohexaneGPerL: 0,
    isPolarMolecule: true,
    molecularGeometry: 'water',
    solidColorHex: '#bae6fd',
    waterSolutionColorHex: '#bae6fd',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant (molécules neutres)',
    conductivityWaterFr: 'Quasi isolante (auto-protolyse négligeable)',
    dissolutionEquationWater: 'H₂O(s) → H₂O(l)',
    explanationFr:
      'Chaque molécule d’eau polaire établit jusqu’à 4 liaisons hydrogène directionnelles avec ses voisines, expliquant Tf = 0 °C malgré une faible masse molaire.',
    solvationNoteFr:
      'Au-delà de 0 °C, les liaisons hydrogène intermoléculaires se rompent partiellement sans jamais casser les liaisons covalentes O–H.',
  },
  {
    id: 'i2',
    nameFr: 'Diiode solide',
    displayFormula: 'I₂',
    solidClass: 'molecular',
    dominantInteraction: 'van_der_waals',
    interactionLabelFr: 'Interactions de Van der Waals (London)',
    cohesionEnergyKjMol: 62,
    meltingPointC: 113.7,
    molarMassGPerMol: 253.81,
    solubilityWaterGPerL: 0.29,
    solubilityCyclohexaneGPerL: 28,
    isPolarMolecule: false,
    molecularGeometry: 'diatomic_i2',
    solidColorHex: '#581c87',
    waterSolutionColorHex: '#b45309',
    cyclohexaneSolutionColorHex: '#a855f7',
    conductivitySolidFr: 'Isolant (molécules neutres)',
    conductivityWaterFr: 'Très peu soluble (0,29 g/L) · non conductrice',
    dissolutionEquationWater: null,
    explanationFr:
      'La molécule I₂ est apolaire mais très polarisable (nuage à 106 électrons) : les forces de dispersion de London permettent sa cohésion à 20 °C (Tf = 114 °C).',
    solvationNoteFr:
      'Apolaire, I₂ se dissout mal dans l’eau polaire mais très bien dans le cyclohexane apolaire (« qui se ressemble s’assemble ») en restant sous forme de molécules I₂ intactes.',
  },
  {
    id: 'co2',
    nameFr: 'Glace sèche (CO₂)',
    displayFormula: 'CO₂',
    solidClass: 'molecular',
    dominantInteraction: 'van_der_waals',
    interactionLabelFr: 'Interactions de Van der Waals faibles',
    cohesionEnergyKjMol: 25,
    meltingPointC: -78.5,
    molarMassGPerMol: 44.01,
    solubilityWaterGPerL: 1.45,
    solubilityCyclohexaneGPerL: 2.2,
    isPolarMolecule: false,
    molecularGeometry: 'linear_co2',
    solidColorHex: '#e4e4e7',
    waterSolutionColorHex: '#bae6fd',
    cyclohexaneSolutionColorHex: '#e4e4e7',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Peu soluble (1,45 g/L)',
    dissolutionEquationWater: 'CO₂(s) → CO₂(aq)',
    explanationFr:
      'Molécule linéaire symétrique : bien que les liaisons C=O soient polarisées, les dipôles s’annulent. Seules de faibles forces de Van der Waals assurent la cohésion (sublimation à −78,5 °C).',
    solvationNoteFr:
      'L’agitation thermique ambiante brise les interactions intermoléculaires bien avant d’affecter les doubles liaisons covalentes C=O.',
  },
  {
    id: 'nh3',
    nameFr: 'Ammoniac solide',
    displayFormula: 'NH₃',
    solidClass: 'molecular',
    dominantInteraction: 'hydrogen_bond',
    secondaryInteraction: 'van_der_waals',
    interactionLabelFr: 'Liaisons hydrogène (N–H···N) + Van der Waals',
    cohesionEnergyKjMol: 31,
    meltingPointC: -77.7,
    molarMassGPerMol: 17.03,
    solubilityWaterGPerL: 529,
    solubilityCyclohexaneGPerL: 1.5,
    isPolarMolecule: true,
    molecularGeometry: 'pyramidal_nh3',
    solidColorHex: '#dbeafe',
    waterSolutionColorHex: '#bae6fd',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Très soluble par ponts hydrogène avec H₂O',
    dissolutionEquationWater: 'NH₃(s) → NH₃(aq)',
    explanationFr:
      'Pyramide trigonale polaire : la présence de liaisons N–H et du doublet non liant sur N permet des ponts hydrogène, élevant Tf à −77,7 °C (contre −182 °C pour CH₄).',
    solvationNoteFr:
      'Extrêmement soluble dans l’eau grâce à la formation de liaisons hydrogène soluté-solvant avec H₂O.',
  },
  {
    id: 'c6h12o6',
    nameFr: 'Glucose',
    displayFormula: 'C₆H₁₂O₆',
    solidClass: 'molecular',
    dominantInteraction: 'hydrogen_bond',
    secondaryInteraction: 'van_der_waals',
    interactionLabelFr: 'Liaisons hydrogène intermoléculaires + Van der Waals',
    cohesionEnergyKjMol: 120,
    meltingPointC: 146,
    molarMassGPerMol: 180.16,
    solubilityWaterGPerL: 909,
    solubilityCyclohexaneGPerL: 0,
    isPolarMolecule: true,
    molecularGeometry: 'ring_glucose',
    solidColorHex: '#fafafa',
    waterSolutionColorHex: '#bae6fd',
    cyclohexaneSolutionColorHex: null,
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Isolante (aucun ion formé lors de la dissolution)',
    dissolutionEquationWater: 'C₆H₁₂O₆(s) → C₆H₁₂O₆(aq)',
    explanationFr:
      'Solide moléculaire possédant 5 groupes hydroxyle –OH : le réseau dense de ponts hydrogène explique son état solide à 20 °C (Tf = 146 °C).',
    solvationNoteFr:
      'Solide moléculaire polaire : l’eau forme des ponts hydrogène avec les groupes –OH et disperse des molécules intactes, sans aucune dissociation en ions.',
  },
]

export const COHESION_SOLID_BY_ID = new Map(
  COHESION_SOLIDS.map((item) => [item.id, item]),
)

export function canDissolveInSolvent(
  spec: SolidCohesionSpec,
  solventId: SolventId,
): {
  dissolves: boolean
  mode: 'ionic' | 'molecular' | 'insoluble'
  reasonFr: string
  maxSolubilityGPerL: number
} {
  if (solventId === 'water') {
    if (spec.solubilityWaterGPerL <= 0.5) {
      return {
        dissolves: false,
        mode: 'insoluble',
        reasonFr:
          spec.solidClass === 'ionic'
            ? 'Attraction coulombienne du cristal trop forte pour être compensée par l’hydratation.'
            : 'Molécule apolaire : les interactions H₂O–soluté sont trop faibles face aux ponts H de l’eau.',
        maxSolubilityGPerL: spec.solubilityWaterGPerL,
      }
    }
    return {
      dissolves: true,
      mode: spec.solidClass === 'ionic' ? 'ionic' : 'molecular',
      reasonFr:
        spec.solidClass === 'ionic'
          ? 'Dissociation ionique complète et solvatation par les molécules d’eau polaires.'
          : 'Dissolution moléculaire : les molécules intactes sont solvatées sans formation d’ions.',
      maxSolubilityGPerL: spec.solubilityWaterGPerL,
    }
  }

  // Cyclohexane (apolar solvent)
  if (spec.solubilityCyclohexaneGPerL <= 0.5) {
    return {
      dissolves: false,
      mode: 'insoluble',
      reasonFr:
        spec.solidClass === 'ionic'
          ? 'Le cyclohexane est apolaire : il ne peut pas solvater les ions ni briser le réseau ionique.'
          : 'Solide polaire à liaisons hydrogène : insoluble dans un solvant organique apolaire.',
      maxSolubilityGPerL: spec.solubilityCyclohexaneGPerL,
    }
  }
  return {
    dissolves: true,
    mode: 'molecular',
    reasonFr:
      'Soluté apolaire + solvant apolaire (Van der Waals) : dispersion moléculaire sans ions.',
    maxSolubilityGPerL: spec.solubilityCyclohexaneGPerL,
  }
}

export function computeDissolutionMetrics(
  spec: SolidCohesionSpec,
  solventId: SolventId,
  massG: number,
  volumeMl: number,
): {
  canDissolve: boolean
  mode: 'ionic' | 'molecular' | 'insoluble'
  volumeL: number
  broughtConcMolL: number
  effectiveConcMolL: number
  isSaturated: boolean
  undissolvedMassG: number
  ionConcentrations: Array<{
    formula: string
    stoich: number
    charge: number
    concMolL: number
    colorHex: string
  }>
  electroneutralityCheckFr: string | null
} {
  const verdict = canDissolveInSolvent(spec, solventId)
  const volumeL = Math.max(0.01, volumeMl / 1000)
  const broughtConcMolL = massG / spec.molarMassGPerMol / volumeL

  if (!verdict.dissolves) {
    return {
      canDissolve: false,
      mode: 'insoluble',
      volumeL,
      broughtConcMolL,
      effectiveConcMolL: 0,
      isSaturated: false,
      undissolvedMassG: massG,
      ionConcentrations: [],
      electroneutralityCheckFr: null,
    }
  }

  const maxMassG = verdict.maxSolubilityGPerL * volumeL
  const isSaturated = massG > maxMassG + 1e-4
  const dissolvedMassG = isSaturated ? maxMassG : massG
  const undissolvedMassG = Math.max(0, massG - dissolvedMassG)
  const effectiveConcMolL = dissolvedMassG / spec.molarMassGPerMol / volumeL

  if (verdict.mode !== 'ionic' || !spec.cation || !spec.anion) {
    return {
      canDissolve: true,
      mode: 'molecular',
      volumeL,
      broughtConcMolL,
      effectiveConcMolL,
      isSaturated,
      undissolvedMassG,
      ionConcentrations: [],
      electroneutralityCheckFr: null,
    }
  }

  const formatSigned = (q: number) => (q > 0 ? `+${q}` : `${q}`)
  const ionConcentrations = [
    {
      formula: spec.cation.formula,
      stoich: spec.cation.stoich,
      charge: spec.cation.charge,
      concMolL: effectiveConcMolL * spec.cation.stoich,
      colorHex: spec.cation.colorHex,
    },
    {
      formula: spec.anion.formula,
      stoich: spec.anion.stoich,
      charge: spec.anion.charge,
      concMolL: effectiveConcMolL * spec.anion.stoich,
      colorHex: spec.anion.colorHex,
    },
  ]

  const electroneutralityCheckFr = `${spec.cation.stoich}×(${formatSigned(spec.cation.charge)}) + ${spec.anion.stoich}×(${formatSigned(spec.anion.charge)}) = 0`

  return {
    canDissolve: true,
    mode: 'ionic',
    volumeL,
    broughtConcMolL,
    effectiveConcMolL,
    isSaturated,
    undissolvedMassG,
    ionConcentrations,
    electroneutralityCheckFr,
  }
}

export function getDissolutionStageInfo(
  progress: number,
  canDissolve: boolean,
  solidClass: SolidClass,
  solventId: SolventId,
): {
  stage: 1 | 2 | 3
  titleFr: string
  descriptionFr: string
} {
  if (!canDissolve) {
    return {
      stage: 1,
      titleFr: 'Aucune dissociation',
      descriptionFr:
        solventId === 'cyclohexane' && solidClass === 'ionic'
          ? 'Le cyclohexane apolaire ne peut pas séparer les ions du réseau.'
          : 'L’interaction solvant–soluté est insuffisante pour dissocier le solide.',
    }
  }

  if (progress < 0.34) {
    return {
      stage: 1,
      titleFr: '1 · Dissociation',
      descriptionFr:
        solidClass === 'ionic'
          ? 'Les dipôles H₂O affaiblissent l’attraction coulombienne à la surface du cristal et arrachent les ions.'
          : 'Les molécules de solvant s’insèrent entre les mailles moléculaires et rompent les interactions intermoléculaires.',
    }
  }
  if (progress < 0.68) {
    return {
      stage: 2,
      titleFr: solventId === 'water' ? '2 · Solvatation (hydratation)' : '2 · Solvatation',
      descriptionFr:
        solidClass === 'ionic'
          ? 'Chaque ion s’entoure d’un cortège de molécules d’eau orientées (O δ⁻ vers le cation, H δ⁺ vers l’anion).'
          : 'Chaque molécule neutre intacte s’entoure de molécules de solvant sans rupture de liaison covalente.',
    }
  }
  return {
    stage: 3,
    titleFr: '3 · Dispersion',
    descriptionFr:
      solidClass === 'ionic'
        ? 'Les ions hydratés se répartissent uniformément par agitation thermique : la solution devient électrolytique.'
        : 'Les molécules solvatées diffusent dans tout le volume pour former un mélange homogène non conducteur.',
  }
}

export function getSpeciesCohesionSummary(species: CatalogSpeciesRecord): {
  solidClassLabelFr: string
  interactionSummaryFr: string
  cohesionSolidId: string
  showAction: boolean
} | null {
  const direct = COHESION_SOLID_BY_ID.get(species.id)
  if (direct) {
    return {
      solidClassLabelFr:
        direct.solidClass === 'ionic' ? 'Solide ionique' : 'Solide moléculaire',
      interactionSummaryFr: direct.interactionLabelFr,
      cohesionSolidId: direct.id,
      showAction: true,
    }
  }

  if (species.standardState !== 'solid') return null

  if (species.kind === 'ionic_compound') {
    return {
      solidClassLabelFr: 'Solide ionique',
      interactionSummaryFr: 'Interaction électrostatique (Coulomb)',
      cohesionSolidId: 'nacl',
      showAction: true,
    }
  }

  if (species.kind === 'molecule') {
    return {
      solidClassLabelFr: 'Solide moléculaire',
      interactionSummaryFr: species.canDissolveInWater
        ? 'Liaisons hydrogène + Van der Waals'
        : 'Interactions de Van der Waals',
      cohesionSolidId: species.canDissolveInWater ? 'c6h12o6' : 'i2',
      showAction: true,
    }
  }

  return null
}
