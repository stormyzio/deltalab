import type { CatalogSpeciesRecord } from '../../shared/chemistry.ts'

export type SolidClass = 'ionic' | 'molecular'
export type InteractionKind = 'electrostatic' | 'hydrogen_bond' | 'van_der_waals'
export type SolventId =
  | 'water'
  | 'ethanol'
  | 'acetone'
  | 'dichloromethane'
  | 'cyclohexane'

export type SolventPolarityClass =
  | 'Polaire protique'
  | 'Polaire aprotique'
  | 'Peu polaire'
  | 'Apolaire'

export interface SolventSpec {
  id: SolventId
  nameFr: string
  inPhraseFr: string
  formula: string
  stateLabel: string
  polarityClass: SolventPolarityClass
  dielectricConstant: number
  dipoleMomentD: number
  canHBondDonate: boolean
  canHBondAccept: boolean
  negPoleLabel: string | null
  posPoleLabel: string | null
  accentHex: string
  descriptionFr: string
}

export const COHESION_SOLVENTS: SolventSpec[] = [
  {
    id: 'water',
    nameFr: 'Eau',
    inPhraseFr: 'l’eau',
    formula: 'H2O',
    stateLabel: 'aq',
    polarityClass: 'Polaire protique',
    dielectricConstant: 80.1,
    dipoleMomentD: 1.85,
    canHBondDonate: true,
    canHBondAccept: true,
    negPoleLabel: 'O (δ⁻)',
    posPoleLabel: 'H (δ⁺)',
    accentHex: '#38bdf8',
    descriptionFr:
      'Très forte permittivité (εr = 80) : solvate cations (O δ⁻) et anions (H δ⁺) et forme des ponts H.',
  },
  {
    id: 'ethanol',
    nameFr: 'Éthanol',
    inPhraseFr: 'l’éthanol',
    formula: 'C2H5OH',
    stateLabel: 'EtOH',
    polarityClass: 'Polaire protique',
    dielectricConstant: 24.5,
    dipoleMomentD: 1.69,
    canHBondDonate: true,
    canHBondAccept: true,
    negPoleLabel: 'O (δ⁻)',
    posPoleLabel: 'H (δ⁺)',
    accentHex: '#34d399',
    descriptionFr:
      'Solvant amphiphile : groupe –OH polaire protique et chaîne éthyle apolaire C₂H₅–.',
  },
  {
    id: 'acetone',
    nameFr: 'Acétone',
    inPhraseFr: 'l’acétone',
    formula: '(CH3)2CO',
    stateLabel: 'acétone',
    polarityClass: 'Polaire aprotique',
    dielectricConstant: 20.7,
    dipoleMomentD: 2.88,
    canHBondDonate: false,
    canHBondAccept: true,
    negPoleLabel: 'O (δ⁻)',
    posPoleLabel: null,
    accentHex: '#f59e0b',
    descriptionFr:
      'Dipôle C=O puissant (O δ⁻ libre pour les cations), mais aucun H acide pour solvater fortement les petits anions.',
  },
  {
    id: 'dichloromethane',
    nameFr: 'Dichlorométhane',
    inPhraseFr: 'le dichlorométhane',
    formula: 'CH2Cl2',
    stateLabel: 'CH₂Cl₂',
    polarityClass: 'Peu polaire',
    dielectricConstant: 8.9,
    dipoleMomentD: 1.6,
    canHBondDonate: false,
    canHBondAccept: false,
    negPoleLabel: 'Cl (δ⁻)',
    posPoleLabel: null,
    accentHex: '#a78bfa',
    descriptionFr:
      'Faible permittivité (εr = 8,9) : dissout efficacement les solides moléculaires organiques, pas les sels ioniques.',
  },
  {
    id: 'cyclohexane',
    nameFr: 'Cyclohexane',
    inPhraseFr: 'le cyclohexane',
    formula: 'C6H12',
    stateLabel: 'C₆H₁₂',
    polarityClass: 'Apolaire',
    dielectricConstant: 2.0,
    dipoleMomentD: 0,
    canHBondDonate: false,
    canHBondAccept: false,
    negPoleLabel: null,
    posPoleLabel: null,
    accentHex: '#94a3b8',
    descriptionFr:
      'Aucun moment dipolaire (εr = 2,0) : interactions de London uniquement (« qui se ressemble s’assemble »).',
  },
]

export const COHESION_SOLVENT_BY_ID = new Map<SolventId, SolventSpec>(
  COHESION_SOLVENTS.map((s) => [s.id, s]),
)

export type IonGeometryKind =
  | 'sphere'
  | 'tetrahedral_so4'
  | 'tetrahedral_mno4'
  | 'tetrahedral_nh4'
  | 'trigonal_no3'
  | 'trigonal_co3'
  | 'diatomic_oh'

export type MolecularGeometryKind =
  | 'water'
  | 'diatomic_i2'
  | 'linear_co2'
  | 'pyramidal_nh3'
  | 'ring_glucose'
  | 'ring_naphthalene'
  | 'benzoic_acid'
  | 'crown_s8'
  | 'planar_urea'

export interface DissolutionIonProduct {
  formula: string
  stoich: number
  charge: number
  colorHex: string
  radiusScale: number
  geometry?: IonGeometryKind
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
  solubilityBySolventGPerL: Record<SolventId, number>
  solutionColorBySolventHex: Partial<Record<SolventId, string>>
  isPolarMolecule?: boolean
  molecularGeometry?: MolecularGeometryKind
  solidColorHex: string
  conductivitySolidFr: string
  conductivityWaterFr: string
  cation?: DissolutionIonProduct
  anion?: DissolutionIonProduct
  explanationFr: string
  solvationNoteFr: string
}

const SOLUBILITY_THRESHOLD_G_L = 1.0

export const COHESION_SOLIDS: SolidCohesionSpec[] = [
  // ── 12 Ioniques ──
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
    solubilityBySolventGPerL: {
      water: 359,
      ethanol: 0.65,
      acetone: 0,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
    },
    solidColorHex: '#e4e4e7',
    conductivitySolidFr: 'Isolant (ions fixes dans le réseau)',
    conductivityWaterFr: 'Conductrice (ions Na⁺ et Cl⁻ mobiles)',
    cation: {
      formula: 'Na⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#ab5cf2',
      radiusScale: 0.28,
      geometry: 'sphere',
    },
    anion: {
      formula: 'Cl⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#22c55e',
      radiusScale: 0.42,
      geometry: 'sphere',
    },
    explanationFr:
      'Les cations Na⁺ et anions Cl⁻ s’attirent en 3D par force de Coulomb. Lors d’un glissement de plans cristallins, les ions de même signe se font face et se repoussent : le cristal est cassant.',
    solvationNoteFr:
      'Les molécules d’eau orientent leur pôle δ⁻ (O) vers Na⁺ et un hydrogène δ⁺ (H) vers Cl⁻ pour vaincre l’énergie réticulaire.',
  },
  {
    id: 'ki',
    nameFr: 'Iodure de potassium',
    displayFormula: 'KI',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique (K⁺ / I⁻)',
    cohesionEnergyKjMol: 649,
    meltingPointC: 681,
    molarMassGPerMol: 166.0,
    solubilityBySolventGPerL: {
      water: 1440,
      ethanol: 20,
      acetone: 13,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
      acetone: '#fef3c7',
    },
    solidColorHex: '#fafafa',
    conductivitySolidFr: 'Isolant (ions bloqués)',
    conductivityWaterFr: 'Très conductrice (K⁺ et I⁻ très mobiles)',
    cation: {
      formula: 'K⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#8b5cf6',
      radiusScale: 0.34,
      geometry: 'sphere',
    },
    anion: {
      formula: 'I⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#a855f7',
      radiusScale: 0.46,
      geometry: 'sphere',
    },
    explanationFr:
      'Les gros ions K⁺ et I⁻ donnent une distance interionique plus grande que NaCl, abaissant l’énergie réticulaire (649 kJ/mol) et Tf (681 °C).',
    solvationNoteFr:
      'Grâce à cette cohésion modérée, KI est soluble non seulement dans l’eau mais aussi dans l’éthanol et l’acétone.',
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
    solubilityBySolventGPerL: {
      water: 745,
      ethanol: 258,
      acetone: 0.1,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
    },
    solidColorHex: '#f4f4f5',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Très conductrice (3 ions libérés par motif)',
    cation: {
      formula: 'Ca²⁺',
      stoich: 1,
      charge: 2,
      colorHex: '#38bdf8',
      radiusScale: 0.3,
      geometry: 'sphere',
    },
    anion: {
      formula: 'Cl⁻',
      stoich: 2,
      charge: -1,
      colorHex: '#22c55e',
      radiusScale: 0.42,
      geometry: 'sphere',
    },
    explanationFr:
      'La charge +2 de Ca²⁺ exige deux anions Cl⁻ par cation pour assurer l’électroneutralité du cristal comme de la solution : 1×(+2) + 2×(−1) = 0.',
    solvationNoteFr:
      'Forte solvatation de Ca²⁺ (+2) dans les solvants protiques (eau et éthanol) via les atomes d’oxygène δ⁻.',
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
    solubilityBySolventGPerL: {
      water: 203,
      ethanol: 0,
      acetone: 0,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#0284c7',
    },
    solidColorHex: '#d4d4d8',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Conductrice (Cu²⁺ bleu + SO₄²⁻)',
    cation: {
      formula: 'Cu²⁺',
      stoich: 1,
      charge: 2,
      colorHex: '#0284c7',
      radiusScale: 0.29,
      geometry: 'sphere',
    },
    anion: {
      formula: 'SO₄²⁻',
      stoich: 1,
      charge: -2,
      colorHex: '#f59e0b',
      radiusScale: 0.46,
      geometry: 'tetrahedral_so4',
    },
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
    solubilityBySolventGPerL: {
      water: 920,
      ethanol: 830,
      acetone: 630,
      dichloromethane: 0.2,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#d97706',
      ethanol: '#f59e0b',
      acetone: '#fbbf24',
    },
    solidColorHex: '#78350f',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Très conductrice (4 ions / motif)',
    cation: {
      formula: 'Fe³⁺',
      stoich: 1,
      charge: 3,
      colorHex: '#d97706',
      radiusScale: 0.27,
      geometry: 'sphere',
    },
    anion: {
      formula: 'Cl⁻',
      stoich: 3,
      charge: -1,
      colorHex: '#22c55e',
      radiusScale: 0.42,
      geometry: 'sphere',
    },
    explanationFr:
      'Pour neutraliser la charge +3 du cation Fe³⁺, trois anions Cl⁻ sont associés dans la formule statistique.',
    solvationNoteFr:
      'Chaque mole dissoute libère 4 mol d’ions, avec [Cl⁻] = 3·C et une coloration ambre-rouille due à Fe³⁺ hydraté ou solvaté.',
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
    solubilityBySolventGPerL: {
      water: 64,
      ethanol: 0,
      acetone: 20,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#9333ea',
      acetone: '#a855f7',
    },
    solidColorHex: '#581c87',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Conductrice (solution violette intense)',
    cation: {
      formula: 'K⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#ab5cf2',
      radiusScale: 0.34,
      geometry: 'sphere',
    },
    anion: {
      formula: 'MnO₄⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#9333ea',
      radiusScale: 0.45,
      geometry: 'tetrahedral_mno4',
    },
    explanationFr:
      'Cristaux violet sombre de cations potassium K⁺ et d’anions polyatomiques tétraédriques permanganate MnO₄⁻.',
    solvationNoteFr:
      'L’ion MnO₄⁻ dispersé colore immédiatement l’eau (ou l’acétone aprotique) en violet intense sans migration dans les solvants apolaires.',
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
    solubilityBySolventGPerL: {
      water: 195,
      ethanol: 0,
      acetone: 0,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
    },
    solidColorHex: '#f4f4f5',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Conductrice ([Na⁺] = 2·C)',
    cation: {
      formula: 'Na⁺',
      stoich: 2,
      charge: 1,
      colorHex: '#ab5cf2',
      radiusScale: 0.28,
      geometry: 'sphere',
    },
    anion: {
      formula: 'SO₄²⁻',
      stoich: 1,
      charge: -2,
      colorHex: '#f59e0b',
      radiusScale: 0.46,
      geometry: 'tetrahedral_so4',
    },
    explanationFr:
      'Deux cations Na⁺ (+1) équilibrent un anion tétraédrique sulfate SO₄²⁻ (−2). Température de fusion élevée (884 °C) typique des solides ioniques.',
    solvationNoteFr:
      'En solution aqueuse, les ions sodium voient leur concentration doubler : [Na⁺] = 2·C.',
  },
  {
    id: 'naoh',
    nameFr: 'Hydroxyde de sodium',
    displayFormula: 'NaOH',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique (Na⁺ / OH⁻)',
    cohesionEnergyKjMol: 900,
    meltingPointC: 323,
    molarMassGPerMol: 40.0,
    solubilityBySolventGPerL: {
      water: 1110,
      ethanol: 139,
      acetone: 0,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
    },
    solidColorHex: '#f4f4f5',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Très conductrice (basique : Na⁺ + OH⁻)',
    cation: {
      formula: 'Na⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#ab5cf2',
      radiusScale: 0.28,
      geometry: 'sphere',
    },
    anion: {
      formula: 'OH⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#ef4444',
      radiusScale: 0.36,
      geometry: 'diatomic_oh',
    },
    explanationFr:
      'Solide ionique (soude caustique) assemblant des cations Na⁺ et des anions diatomiques hydroxyde OH⁻.',
    solvationNoteFr:
      'Très soluble dans les solvants protiques (eau et éthanol) où l’anion OH⁻ forme des liaisons hydrogène intenses avec le solvant.',
  },
  {
    id: 'nh4no3',
    nameFr: 'Nitrate d’ammonium',
    displayFormula: 'NH₄NO₃',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique ion-polyatomique',
    cohesionEnergyKjMol: 646,
    meltingPointC: 169.6,
    molarMassGPerMol: 80.04,
    solubilityBySolventGPerL: {
      water: 1920,
      ethanol: 38,
      acetone: 0.2,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
    },
    solidColorHex: '#fafafa',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Très conductrice (NH₄⁺ et NO₃⁻)',
    cation: {
      formula: 'NH₄⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#3b82f6',
      radiusScale: 0.38,
      geometry: 'tetrahedral_nh4',
    },
    anion: {
      formula: 'NO₃⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#ef4444',
      radiusScale: 0.42,
      geometry: 'trigonal_no3',
    },
    explanationFr:
      'Cristal ionique entièrement composé d’ions polyatomiques : cations tétraédriques NH₄⁺ et anions plans trigonaux NO₃⁻.',
    solvationNoteFr:
      'Sa dissolution dans l’eau est fortement endothermique (poches de froid) : les deux ions établissent de nombreuses liaisons H avec H₂O.',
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
    solubilityBySolventGPerL: {
      water: 0.008,
      ethanol: 0,
      acetone: 0,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {},
    solidColorHex: '#fafafa',
    conductivitySolidFr: 'Isolant (réfractaire jusqu’à 2852 °C)',
    conductivityWaterFr: 'Insoluble dans tous ces solvants',
    cation: {
      formula: 'Mg²⁺',
      stoich: 1,
      charge: 2,
      colorHex: '#22c55e',
      radiusScale: 0.26,
      geometry: 'sphere',
    },
    anion: {
      formula: 'O²⁻',
      stoich: 1,
      charge: -2,
      colorHex: '#ef4444',
      radiusScale: 0.38,
      geometry: 'sphere',
    },
    explanationFr:
      'Les petits ions doublement chargés Mg²⁺ et O²⁻ engendrent une attraction coulombienne 4 fois plus intense que NaCl (E_rét ≈ 3800 kJ/mol, Tf = 2852 °C).',
    solvationNoteFr:
      'La solvatation ne compense pas l’énergie du réseau cristallin : le cristal reste cohésif et rebondit sur les molécules de solvant.',
  },
  {
    id: 'agcl',
    nameFr: 'Chlorure d’argent',
    displayFormula: 'AgCl',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction ionique + forte polarisabilité',
    cohesionEnergyKjMol: 916,
    meltingPointC: 455,
    molarMassGPerMol: 143.32,
    solubilityBySolventGPerL: {
      water: 0.002,
      ethanol: 0,
      acetone: 0,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {},
    solidColorHex: '#e4e4e7',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Pratiquement insoluble (précipité blanc)',
    cation: {
      formula: 'Ag⁺',
      stoich: 1,
      charge: 1,
      colorHex: '#cbd5e1',
      radiusScale: 0.33,
      geometry: 'sphere',
    },
    anion: {
      formula: 'Cl⁻',
      stoich: 1,
      charge: -1,
      colorHex: '#22c55e',
      radiusScale: 0.42,
      geometry: 'sphere',
    },
    explanationFr:
      'Réseau cubique Ag⁺ / Cl⁻ renforcé par un caractère covalent partiel, rendant son énergie réticulaire (916 kJ/mol) supérieure à l’hydratation.',
    solvationNoteFr:
      'C’est le précipité blanc classique du test aux ions chlorure : l’eau ne parvient pas à extraire les ions du réseau.',
  },
  {
    id: 'caco3',
    nameFr: 'Carbonate de calcium',
    displayFormula: 'CaCO₃',
    solidClass: 'ionic',
    dominantInteraction: 'electrostatic',
    interactionLabelFr: 'Interaction électrostatique (Ca²⁺ / CO₃²⁻)',
    cohesionEnergyKjMol: 2804,
    meltingPointC: 825,
    molarMassGPerMol: 100.09,
    solubilityBySolventGPerL: {
      water: 0.013,
      ethanol: 0,
      acetone: 0,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {},
    solidColorHex: '#f4f4f5',
    conductivitySolidFr: 'Isolant (calcaire / calcite)',
    conductivityWaterFr: 'Insoluble dans l’eau neutre (0,013 g/L)',
    cation: {
      formula: 'Ca²⁺',
      stoich: 1,
      charge: 2,
      colorHex: '#38bdf8',
      radiusScale: 0.3,
      geometry: 'sphere',
    },
    anion: {
      formula: 'CO₃²⁻',
      stoich: 1,
      charge: -2,
      colorHex: '#ef4444',
      radiusScale: 0.43,
      geometry: 'trigonal_co3',
    },
    explanationFr:
      'Les charges +2 et −2 de Ca²⁺ et de l’ion plan trigonal CO₃²⁻ produisent une cohésion très élevée (2804 kJ/mol).',
    solvationNoteFr:
      'Comme MgO, CaCO₃ (craie, marbre) demeure intact face à l’eau pure ; il faut un milieu acide pour réagir.',
  },

  // ── 9 Moléculaires ──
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
    solubilityBySolventGPerL: {
      water: 1000,
      ethanol: 1000,
      acetone: 1000,
      dichloromethane: 2.0,
      cyclohexane: 0.1,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
      acetone: '#fef3c7',
      dichloromethane: '#ddd6fe',
    },
    isPolarMolecule: true,
    molecularGeometry: 'water',
    solidColorHex: '#bae6fd',
    conductivitySolidFr: 'Isolant (molécules neutres)',
    conductivityWaterFr: 'Quasi isolante (auto-protolyse négligeable)',
    explanationFr:
      'Chaque molécule d’eau polaire établit jusqu’à 4 liaisons hydrogène directionnelles avec ses voisines, expliquant Tf = 0 °C malgré une faible masse molaire.',
    solvationNoteFr:
      'Au-delà de 0 °C ou au contact d’un solvant accepteur/donneur de ponts H (eau, éthanol, acétone), les molécules H₂O se dispersent intactes.',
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
    solubilityBySolventGPerL: {
      water: 909,
      ethanol: 0.5,
      acetone: 0,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
    },
    isPolarMolecule: true,
    molecularGeometry: 'ring_glucose',
    solidColorHex: '#fafafa',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Isolante (aucun ion formé lors de la dissolution)',
    explanationFr:
      'Solide moléculaire possédant 5 groupes hydroxyle –OH : le réseau dense de ponts hydrogène explique son état solide à 20 °C (Tf = 146 °C).',
    solvationNoteFr:
      'Solide moléculaire polaire : l’eau forme de nombreux ponts hydrogène avec les groupes –OH et disperse des molécules intactes, sans aucune dissociation en ions.',
  },
  {
    id: 'ch4n2o',
    nameFr: 'Urée',
    displayFormula: 'CO(NH₂)₂',
    solidClass: 'molecular',
    dominantInteraction: 'hydrogen_bond',
    secondaryInteraction: 'van_der_waals',
    interactionLabelFr: 'Liaisons hydrogène (N–H···O=C)',
    cohesionEnergyKjMol: 88,
    meltingPointC: 133,
    molarMassGPerMol: 60.06,
    solubilityBySolventGPerL: {
      water: 1080,
      ethanol: 50,
      acetone: 0.4,
      dichloromethane: 0,
      cyclohexane: 0,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
    },
    isPolarMolecule: true,
    molecularGeometry: 'planar_urea',
    solidColorHex: '#f4f4f5',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Isolante (molécules neutres solvatées)',
    explanationFr:
      'Molécule plane polaire dotée d’un accepteur C=O et de quatre donneurs N–H : un réseau serré de ponts hydrogène porte Tf à 133 °C.',
    solvationNoteFr:
      'Très soluble dans l’eau et modérément dans l’éthanol par liaisons hydrogène, insoluble dans les solvants peu ou pas polaires.',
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
    solubilityBySolventGPerL: {
      water: 529,
      ethanol: 130,
      acetone: 20,
      dichloromethane: 2,
      cyclohexane: 1.5,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
      acetone: '#fef3c7',
      dichloromethane: '#ddd6fe',
      cyclohexane: '#e4e4e7',
    },
    isPolarMolecule: true,
    molecularGeometry: 'pyramidal_nh3',
    solidColorHex: '#dbeafe',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Très soluble par ponts hydrogène avec H₂O',
    explanationFr:
      'Pyramide trigonale polaire : la présence de liaisons N–H et du doublet non liant sur N permet des ponts hydrogène, élevant Tf à −77,7 °C (contre −182 °C pour CH₄).',
    solvationNoteFr:
      'Extrêmement soluble dans l’eau et l’éthanol grâce aux ponts hydrogène soluté–solvant.',
  },
  {
    id: 'c6h5cooh',
    nameFr: 'Acide benzoïque',
    displayFormula: 'C₆H₅COOH',
    solidClass: 'molecular',
    dominantInteraction: 'hydrogen_bond',
    secondaryInteraction: 'van_der_waals',
    interactionLabelFr: 'Ponts H (–COOH) + Van der Waals (cycle)',
    cohesionEnergyKjMol: 91,
    meltingPointC: 122.4,
    molarMassGPerMol: 122.12,
    solubilityBySolventGPerL: {
      water: 3.4,
      ethanol: 430,
      acetone: 380,
      dichloromethane: 150,
      cyclohexane: 11,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
      acetone: '#fef3c7',
      dichloromethane: '#ddd6fe',
      cyclohexane: '#e4e4e7',
    },
    isPolarMolecule: true,
    molecularGeometry: 'benzoic_acid',
    solidColorHex: '#f4f4f5',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Peu soluble à froid dans H₂O (3,4 g/L)',
    explanationFr:
      'Double personnalité : un grand cycle benzénique apolaire (London) couplé à un groupe carboxylique –COOH polaire formant des dimères par ponts hydrogène.',
    solvationNoteFr:
      'Modérément soluble dans l’eau froide, il se dissout massivement dans l’éthanol (amphiphile) et l’acétone ou le dichlorométhane !',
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
    solubilityBySolventGPerL: {
      water: 0.29,
      ethanol: 214,
      acetone: 200,
      dichloromethane: 30,
      cyclohexane: 28,
    },
    solutionColorBySolventHex: {
      ethanol: '#b45309',
      acetone: '#d97706',
      dichloromethane: '#a855f7',
      cyclohexane: '#9333ea',
    },
    isPolarMolecule: false,
    molecularGeometry: 'diatomic_i2',
    solidColorHex: '#581c87',
    conductivitySolidFr: 'Isolant (molécules neutres)',
    conductivityWaterFr: 'Très peu soluble dans H₂O (0,29 g/L)',
    explanationFr:
      'La molécule I₂ est apolaire mais très polarisable (nuage à 106 électrons) : les forces de dispersion de London permettent sa cohésion à 20 °C (Tf = 114 °C).',
    solvationNoteFr:
      'Soluble en violet dans le cyclohexane et le dichlorométhane (apolaire/VdW), et en brun-ambre dans l’éthanol et l’acétone !',
  },
  {
    id: 'c10h8',
    nameFr: 'Naphtalène',
    displayFormula: 'C₁₀H₈',
    solidClass: 'molecular',
    dominantInteraction: 'van_der_waals',
    interactionLabelFr: 'Interactions de Van der Waals (London)',
    cohesionEnergyKjMol: 73,
    meltingPointC: 80.2,
    molarMassGPerMol: 128.17,
    solubilityBySolventGPerL: {
      water: 0.03,
      ethanol: 77,
      acetone: 450,
      dichloromethane: 550,
      cyclohexane: 160,
    },
    solutionColorBySolventHex: {
      ethanol: '#d1fae5',
      acetone: '#fef3c7',
      dichloromethane: '#ddd6fe',
      cyclohexane: '#e4e4e7',
    },
    isPolarMolecule: false,
    molecularGeometry: 'ring_naphthalene',
    solidColorHex: '#e4e4e7',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Insoluble dans H₂O (hydrocarbure apolaire)',
    explanationFr:
      'Hydrocarbure aromatique à deux cycles accolés, strictement apolaire : seules les forces de dispersion de London entre cycles empilés assurent sa cohésion.',
    solvationNoteFr:
      'Rejeté par les ponts H de l’eau, il se dissout facilement dans le dichlorométhane, l’acétone et le cyclohexane.',
  },
  {
    id: 's8',
    nameFr: 'Soufre (octasoufre)',
    displayFormula: 'S₈',
    solidClass: 'molecular',
    dominantInteraction: 'van_der_waals',
    interactionLabelFr: 'Interactions de Van der Waals (London)',
    cohesionEnergyKjMol: 102,
    meltingPointC: 115.2,
    molarMassGPerMol: 256.52,
    solubilityBySolventGPerL: {
      water: 0,
      ethanol: 0.5,
      acetone: 0.4,
      dichloromethane: 12,
      cyclohexane: 10,
    },
    solutionColorBySolventHex: {
      dichloromethane: '#fef08a',
      cyclohexane: '#fef08a',
    },
    isPolarMolecule: false,
    molecularGeometry: 'crown_s8',
    solidColorHex: '#eab308',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Totalement insoluble dans H₂O',
    explanationFr:
      'Couronne apolaire de 8 atomes de soufre unis par des liaisons covalentes S–S : leur polarisabilité permet des interactions de London notables (Tf = 115 °C).',
    solvationNoteFr:
      'Apolaire : uniquement soluble dans les solvants organiques peu polaires ou apolaires (dichlorométhane, cyclohexane).',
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
    solubilityBySolventGPerL: {
      water: 1.45,
      ethanol: 2.8,
      acetone: 4.5,
      dichloromethane: 3.1,
      cyclohexane: 2.2,
    },
    solutionColorBySolventHex: {
      water: '#bae6fd',
      ethanol: '#d1fae5',
      acetone: '#fef3c7',
      dichloromethane: '#ddd6fe',
      cyclohexane: '#e4e4e7',
    },
    isPolarMolecule: false,
    molecularGeometry: 'linear_co2',
    solidColorHex: '#e4e4e7',
    conductivitySolidFr: 'Isolant',
    conductivityWaterFr: 'Peu soluble (1,45 g/L)',
    explanationFr:
      'Molécule linéaire symétrique : bien que les liaisons C=O soient polarisées, les dipôles s’annulent. Seules de faibles forces de Van der Waals assurent la cohésion (sublimation à −78,5 °C).',
    solvationNoteFr:
      'L’agitation thermique ambiante brise les interactions intermoléculaires bien avant d’affecter les doubles liaisons covalentes C=O.',
  },
]

export const COHESION_SOLID_BY_ID = new Map(
  COHESION_SOLIDS.map((item) => [item.id, item]),
)

export function getDissolutionEquation(
  spec: SolidCohesionSpec,
  solventId: SolventId,
): string | null {
  const verdict = canDissolveInSolvent(spec, solventId)
  if (!verdict.dissolves) return null
  const sv = COHESION_SOLVENT_BY_ID.get(solventId)
  const tag = sv?.stateLabel ?? 'solv'

  if (spec.id === 'h2o' && solventId === 'water') {
    return 'H₂O(s) → H₂O(l)'
  }

  if (verdict.mode === 'ionic' && spec.cation && spec.anion) {
    const catCoeff = spec.cation.stoich > 1 ? `${spec.cation.stoich} ` : ''
    const anCoeff = spec.anion.stoich > 1 ? `${spec.anion.stoich} ` : ''
    return `${spec.displayFormula}(s) → ${catCoeff}${spec.cation.formula}(${tag}) + ${anCoeff}${spec.anion.formula}(${tag})`
  }

  return `${spec.displayFormula}(s) → ${spec.displayFormula}(${tag})`
}

export function canDissolveInSolvent(
  spec: SolidCohesionSpec,
  solventId: SolventId,
): {
  dissolves: boolean
  mode: 'ionic' | 'molecular' | 'insoluble'
  reasonFr: string
  maxSolubilityGPerL: number
} {
  const sv = COHESION_SOLVENT_BY_ID.get(solventId) ?? COHESION_SOLVENTS[0]
  const maxSolubilityGPerL = spec.solubilityBySolventGPerL[solventId] ?? 0
  const dissolves = maxSolubilityGPerL >= SOLUBILITY_THRESHOLD_G_L

  if (!dissolves) {
    if (solventId === 'water') {
      return {
        dissolves: false,
        mode: 'insoluble',
        reasonFr:
          spec.solidClass === 'ionic'
            ? 'Attraction coulombienne du réseau trop forte pour être compensée par l’hydratation.'
            : 'Solide apolaire : les interactions H₂O–soluté sont trop faibles face aux ponts H de l’eau.',
        maxSolubilityGPerL,
      }
    }
    if (solventId === 'cyclohexane') {
      return {
        dissolves: false,
        mode: 'insoluble',
        reasonFr:
          spec.solidClass === 'ionic'
            ? 'Le cyclohexane apolaire ne peut pas solvater les ions ni briser le réseau ionique.'
            : 'Solide polaire à liaisons hydrogène : insoluble dans un solvant organique apolaire.',
        maxSolubilityGPerL,
      }
    }
    if (solventId === 'dichloromethane') {
      return {
        dissolves: false,
        mode: 'insoluble',
        reasonFr:
          spec.solidClass === 'ionic'
            ? 'Permittivité trop faible (εr = 8,9) : CH₂Cl₂ ne peut pas dissocier un cristal ionique.'
            : 'Réseau de ponts hydrogène trop cohésif face aux faibles interactions avec CH₂Cl₂.',
        maxSolubilityGPerL,
      }
    }
    if (solventId === 'acetone') {
      return {
        dissolves: false,
        mode: 'insoluble',
        reasonFr:
          spec.solidClass === 'ionic'
            ? 'Solvant aprotique : sans H (δ⁺) donneur, l’acétone solvate mal la plupart des anions du réseau.'
            : 'Les interactions entre ponts H du solide dépassent la solvatation par le groupe C=O.',
        maxSolubilityGPerL,
      }
    }
    // ethanol
    return {
      dissolves: false,
      mode: 'insoluble',
      reasonFr:
        spec.solidClass === 'ionic'
          ? 'Permittivité insuffisante (εr = 24,5) pour séparer ces ions fortement liés dans le cristal.'
          : 'La cohésion du solide surpasse l’énergie de solvatation dans l’éthanol.',
      maxSolubilityGPerL,
    }
  }

  if (spec.solidClass === 'ionic') {
    const note =
      solventId === 'water'
        ? 'Dissociation ionique complète et hydratation par les dipôles H₂O (O δ⁻ et H δ⁺).'
        : solventId === 'ethanol'
          ? 'Dissociation et solvatation par le pôle protique –OH de l’éthanol.'
          : 'Solide à faible énergie réticulaire dissocié grâce au fort dipôle C=O de l’acétone.'
    return {
      dissolves: true,
      mode: 'ionic',
      reasonFr: note,
      maxSolubilityGPerL,
    }
  }

  // Molecular solid that dissolves
  if (sv.canHBondDonate && spec.isPolarMolecule) {
    return {
      dissolves: true,
      mode: 'molecular',
      reasonFr: `Dissolution moléculaire : ${sv.nameFr.toLowerCase()} forme des ponts hydrogène avec les molécules intactes.`,
      maxSolubilityGPerL,
    }
  }
  if (solventId === 'ethanol' && !spec.isPolarMolecule) {
    return {
      dissolves: true,
      mode: 'molecular',
      reasonFr:
        'La chaîne éthyle (C₂H₅–) de l’éthanol s’associe par Van der Waals avec ce soluté peu polaire.',
      maxSolubilityGPerL,
    }
  }
  return {
    dissolves: true,
    mode: 'molecular',
    reasonFr:
      sv.polarityClass === 'Apolaire' || sv.polarityClass === 'Peu polaire'
        ? 'Affinité Van der Waals / dipôle-dipôle : dispersion moléculaire intacte sans ions.'
        : 'Solvatation des molécules intactes par interactions dipôle–dipôle et Van der Waals.',
    maxSolubilityGPerL,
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
  const sv = COHESION_SOLVENT_BY_ID.get(solventId) ?? COHESION_SOLVENTS[0]

  if (!canDissolve) {
    return {
      stage: 1,
      titleFr: 'Aucune dissociation',
      descriptionFr:
        solidClass === 'ionic'
          ? `Les molécules de ${sv.nameFr.toLowerCase()} ne parviennent pas à arracher les ions du réseau cristallin.`
          : `L’interaction entre ${sv.inPhraseFr} et le solide est insuffisante pour rompre la cohésion du cristal.`,
    }
  }

  if (progress < 0.34) {
    return {
      stage: 1,
      titleFr: '1 · Dissociation',
      descriptionFr:
        solidClass === 'ionic'
          ? `Les molécules de ${sv.nameFr.toLowerCase()} abordent la surface du cristal, affaiblissent l’attraction coulombienne et arrachent les ions.`
          : `Les molécules de ${sv.nameFr.toLowerCase()} s’insèrent entre les mailles et rompent les interactions intermoléculaires.`,
    }
  }
  if (progress < 0.68) {
    let solvDesc =
      'Chaque molécule neutre intacte s’entoure d’un cortège de solvant sans rupture de liaison covalente.'
    if (solidClass === 'ionic') {
      solvDesc = sv.posPoleLabel
        ? `Chaque cation s’entoure de pôles ${sv.negPoleLabel} et chaque anion de pôles ${sv.posPoleLabel} en cortège orienté.`
        : `Chaque cation attire fortement le pôle ${sv.negPoleLabel ?? 'négatif'} de ${sv.inPhraseFr} tandis que l’anion reste peu solvaté.`
    } else if (sv.canHBondDonate && sv.canHBondAccept) {
      solvDesc = `Formation de liaisons hydrogène et d’interactions dipôle–dipôle ciblées autour de chaque molécule intacte.`
    }
    return {
      stage: 2,
      titleFr: solventId === 'water' ? '2 · Solvatation (hydratation)' : '2 · Solvatation',
      descriptionFr: solvDesc,
    }
  }
  return {
    stage: 3,
    titleFr: '3 · Dispersion',
    descriptionFr:
      solidClass === 'ionic'
        ? 'Chaque ion diffuse dans tout le volume en entraînant son cortège de solvatation : la solution est conductrice.'
        : 'Les molécules solvatées diffusent uniformément dans le solvant pour former un mélange homogène non conducteur.',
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
