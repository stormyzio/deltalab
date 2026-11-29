import type { SpeciesSeed } from '../types.ts'

export const ORGANICS_SEED: SpeciesSeed[] = [
  {
    "id": "ch4",
    "formula": "CH4",
    "displayFormula": "CH₄",
    "nameFr": "Méthane",
    "iupacName": "methane",
    "casNumber": "74-82-8",
    "pubchemCid": 297,
    "kind": "molecule",
    "molarMass": 16.043,
    "standardState": "gas",
    "meltingPointC": -182.5,
    "boilingPointC": -161.5,
    "densityGPerCm3": 0.000668,
    "appearanceFr": "Gaz incolore, inodore et inflammable (constituant principal du gaz naturel)",
    "colorHex": "#d4d4d8",
    "composition": {
      "C": 1,
      "H": 4
    },
    "families": [
      "Alcane"
    ],
    "popularity": 11120,
    "ghsPictograms": [
      "GHS02",
      "GHS04"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Combustible domestique et industriel, production de dihydrogène par vaporeformage.",
    "aqueous": {
      "soluble": false,
      "solubilityGPerL": 0.022
    }
  },
  {
    "id": "c2h6",
    "formula": "C2H6",
    "displayFormula": "C₂H₆",
    "nameFr": "Éthane",
    "iupacName": "ethane",
    "casNumber": "74-84-0",
    "pubchemCid": 6324,
    "kind": "molecule",
    "molarMass": 30.07,
    "standardState": "gas",
    "meltingPointC": -182.8,
    "boilingPointC": -88.6,
    "densityGPerCm3": 0.001264,
    "appearanceFr": "Gaz incolore, inodore et inflammable",
    "colorHex": "#d4d4d8",
    "composition": {
      "C": 2,
      "H": 6
    },
    "families": [
      "Alcane"
    ],
    "popularity": 11083,
    "ghsPictograms": [
      "GHS02",
      "GHS04",
      "GHS07"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Matière première pétrochimique pour la production d’éthylène (C₂H₄).",
    "aqueous": {
      "soluble": false,
      "solubilityGPerL": 0.06
    }
  },
  {
    "id": "c2h4",
    "formula": "C2H4",
    "displayFormula": "C₂H₄",
    "nameFr": "Éthylène (éthène)",
    "iupacName": "ethene",
    "casNumber": "74-85-1",
    "pubchemCid": 6325,
    "kind": "molecule",
    "molarMass": 28.054,
    "standardState": "gas",
    "meltingPointC": -169.2,
    "boilingPointC": -103.7,
    "densityGPerCm3": 0.001178,
    "appearanceFr": "Gaz incolore inflammable à très légère odeur douceâtre",
    "colorHex": "#d4d4d8",
    "composition": {
      "C": 2,
      "H": 4
    },
    "families": [
      "Alcène"
    ],
    "popularity": 11080,
    "ghsPictograms": [
      "GHS02",
      "GHS04",
      "GHS07"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Monomère du polyéthylène (PE) et hormone végétale de maturation des fruits.",
    "identificationFr": "Décolore l’eau de brome (addition sur la double liaison C=C).",
    "aqueous": {
      "soluble": false,
      "solubilityGPerL": 0.13
    }
  },
  {
    "id": "c2h2",
    "formula": "C2H2",
    "displayFormula": "C₂H₂",
    "nameFr": "Acétylène (éthyne)",
    "iupacName": "acetylene",
    "casNumber": "74-86-2",
    "pubchemCid": 6326,
    "kind": "molecule",
    "molarMass": 26.038,
    "standardState": "gas",
    "meltingPointC": -80.8,
    "boilingPointC": -84,
    "thermalNote": "sublimes",
    "densityGPerCm3": 0.001097,
    "appearanceFr": "Gaz incolore très inflammable (flamme extrêmement chaude > 3 000 °C)",
    "colorHex": "#d4d4d8",
    "composition": {
      "C": 2,
      "H": 2
    },
    "families": [
      "Alcyne"
    ],
    "popularity": 11078,
    "ghsPictograms": [
      "GHS02",
      "GHS04",
      "GHS07"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Soudage et découpage oxyacétylénique, synthèses organiques d’alcynes.",
    "aqueous": {
      "soluble": false,
      "solubilityGPerL": 1.2
    }
  },
  {
    "id": "c3h8",
    "formula": "C3H8",
    "displayFormula": "C₃H₈",
    "nameFr": "Propane",
    "iupacName": "propane",
    "casNumber": "74-98-6",
    "pubchemCid": 6334,
    "kind": "molecule",
    "molarMass": 44.097,
    "standardState": "gas",
    "meltingPointC": -187.7,
    "boilingPointC": -42.1,
    "densityGPerCm3": 0.00188,
    "appearanceFr": "Gaz incolore facilement liquéfiable sous pression (GPL)",
    "colorHex": "#d4d4d8",
    "composition": {
      "C": 3,
      "H": 8
    },
    "families": [
      "Alcane"
    ],
    "popularity": 11077,
    "ghsPictograms": [
      "GHS02",
      "GHS04",
      "GHS07"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Combustible de chauffage, chalumeaux et gaz de pétrole liquéfié.",
    "aqueous": {
      "soluble": false,
      "solubilityGPerL": 0.062
    }
  },
  {
    "id": "c4h10",
    "formula": "C4H10",
    "displayFormula": "C₄H₁₀",
    "nameFr": "Butane",
    "iupacName": "butane",
    "casNumber": "106-97-8",
    "pubchemCid": 7843,
    "kind": "molecule",
    "molarMass": 58.124,
    "standardState": "gas",
    "meltingPointC": -138.3,
    "boilingPointC": -0.5,
    "densityGPerCm3": 0.00248,
    "appearanceFr": "Gaz incolore liquéfiable dès 0 °C à pression atmosphérique",
    "colorHex": "#d4d4d8",
    "composition": {
      "C": 4,
      "H": 10
    },
    "families": [
      "Alcane"
    ],
    "popularity": 11077,
    "ghsPictograms": [
      "GHS02",
      "GHS04",
      "GHS07",
      "GHS08"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Gaz de briquets, réchauds portatifs et combustible domestique.",
    "aqueous": {
      "soluble": false,
      "solubilityGPerL": 0.061
    }
  },
  {
    "id": "c6h6",
    "formula": "C6H6",
    "displayFormula": "C₆H₆",
    "nameFr": "Benzène",
    "iupacName": "benzene",
    "casNumber": "71-43-2",
    "pubchemCid": 241,
    "kind": "molecule",
    "molarMass": 78.114,
    "standardState": "liquid",
    "meltingPointC": 5.5,
    "boilingPointC": 80.1,
    "densityGPerCm3": 0.876,
    "appearanceFr": "Liquide incolore volatil non miscible à l’eau (aromatique, cancérogène)",
    "colorHex": "#e4e4e7",
    "composition": {
      "C": 6,
      "H": 6
    },
    "families": [
      "Aromatique"
    ],
    "popularity": 11094,
    "ghsPictograms": [
      "GHS02",
      "GHS07",
      "GHS08",
      "GHS09"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Archétype des composés aromatiques (délocalisation électronique cyclique).",
    "aqueous": {
      "soluble": false,
      "solubilityGPerL": 1.79
    }
  },
  {
    "id": "c6h12",
    "formula": "C6H12",
    "displayFormula": "C₆H₁₂",
    "nameFr": "Cyclohexane",
    "iupacName": "cyclohexane",
    "casNumber": "110-82-7",
    "pubchemCid": 8078,
    "kind": "molecule",
    "molarMass": 84.162,
    "standardState": "liquid",
    "meltingPointC": 6.5,
    "boilingPointC": 80.7,
    "densityGPerCm3": 0.779,
    "appearanceFr": "Liquide incolore volatil non miscible à l’eau (odeur d’hydrocarbure)",
    "colorHex": "#e4e4e7",
    "composition": {
      "C": 6,
      "H": 12
    },
    "families": [
      "Alcane",
      "Cycloalcane"
    ],
    "popularity": 10950,
    "ghsPictograms": [
      "GHS02",
      "GHS07",
      "GHS08",
      "GHS09"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Solvant apolaire très utilisé en chimie organique (extraction liquide-liquide) et précurseur du nylon.",
    "aqueous": {
      "soluble": false,
      "solubilityGPerL": 0.055
    }
  },
  {
    "id": "ch4o",
    "formula": "CH3OH",
    "displayFormula": "CH₃OH",
    "nameFr": "Méthanol",
    "iupacName": "methanol",
    "casNumber": "67-56-1",
    "pubchemCid": 887,
    "kind": "molecule",
    "molarMass": 32.042,
    "standardState": "liquid",
    "meltingPointC": -97.6,
    "boilingPointC": 64.7,
    "densityGPerCm3": 0.792,
    "appearanceFr": "Liquide limpide incolore volatil, miscible à l’eau (toxique)",
    "colorHex": "#e4e4e7",
    "composition": {
      "C": 1,
      "H": 4,
      "O": 1
    },
    "families": [
      "Alcool"
    ],
    "popularity": 11083,
    "pkaValues": [
      -0.34,
      15.5
    ],
    "ghsPictograms": [
      "GHS02",
      "GHS06",
      "GHS07",
      "GHS08"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Solvant organique, synthèse du formol et carburant de piles à combustible.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "miscible",
      "phCharacter": "neutral",
      "solubilityGPerL": 1000
    }
  },
  {
    "id": "c2h6o",
    "formula": "C2H5OH",
    "displayFormula": "C₂H₅OH",
    "nameFr": "Éthanol",
    "iupacName": "ethanol",
    "casNumber": "64-17-5",
    "pubchemCid": 702,
    "kind": "molecule",
    "molarMass": 46.069,
    "standardState": "liquid",
    "meltingPointC": -114.1,
    "boilingPointC": 78.4,
    "densityGPerCm3": 0.789,
    "appearanceFr": "Liquide limpide incolore volatil à odeur alcoolisée, miscible à l’eau",
    "colorHex": "#e4e4e7",
    "composition": {
      "C": 2,
      "H": 6,
      "O": 1
    },
    "families": [
      "Alcool"
    ],
    "popularity": 11133,
    "pkaValues": [
      -0.33,
      15.93
    ],
    "ghsPictograms": [
      "GHS02",
      "GHS07",
      "GHS08"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Solvant courant, antiseptique, bioéthanol et réactif d’estérification.",
    "identificationFr": "S’enflamme avec une flamme bleue pâle ; s’oxyde en présence de Cr₂O₇²⁻ acide.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "miscible",
      "phCharacter": "neutral",
      "solution": {
        "id": "sol_ethanol_aqueux",
        "nameFr": "Solution hydroalcoolique",
        "formulaLabel": "C₂H₅OH(aq)",
        "colorHex": "#e0f2fe",
        "phEstimate": 7,
        "behaviors": {
          "miscible": true
        }
      },
      "solubilityGPerL": 789
    }
  },
  {
    "id": "c3h6o",
    "formula": "C3H6O",
    "displayFormula": "CH₃COCH₃",
    "nameFr": "Acétone (propanone)",
    "iupacName": "propan-2-one",
    "casNumber": "67-64-1",
    "pubchemCid": 180,
    "kind": "molecule",
    "molarMass": 58.08,
    "standardState": "liquid",
    "meltingPointC": -94.7,
    "boilingPointC": 56.1,
    "densityGPerCm3": 0.784,
    "appearanceFr": "Liquide limpide très volatil à odeur caractéristique, miscible à l’eau",
    "colorHex": "#e4e4e7",
    "composition": {
      "C": 3,
      "H": 6,
      "O": 1
    },
    "families": [
      "Cétone"
    ],
    "popularity": 11077,
    "pkaValues": [
      -3.7,
      20
    ],
    "ghsPictograms": [
      "GHS02",
      "GHS07",
      "GHS08"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Solvant polaire aprotique (nettoyage de verrerie, dégraissant, synthèse).",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "miscible",
      "phCharacter": "neutral",
      "solution": {
        "id": "sol_acetone_aqueuse",
        "nameFr": "Solution d’acétone",
        "formulaLabel": "C₃H₆O(aq)",
        "colorHex": "#e0f2fe",
        "phEstimate": 7,
        "behaviors": {
          "miscible": true
        }
      },
      "solubilityGPerL": 1000.1
    }
  },
  {
    "id": "c4h8o2",
    "formula": "CH3COOC2H5",
    "displayFormula": "CH₃COOC₂H₅",
    "nameFr": "Acétate d’éthyle",
    "iupacName": "ethyl acetate",
    "casNumber": "141-78-6",
    "pubchemCid": 8857,
    "kind": "molecule",
    "molarMass": 88.106,
    "standardState": "liquid",
    "meltingPointC": -83.6,
    "boilingPointC": 77.1,
    "thermalNote": "decomposes",
    "densityGPerCm3": 0.902,
    "appearanceFr": "Liquide incolore volatil à odeur fruitée agréable, peu miscible à l’eau",
    "colorHex": "#e4e4e7",
    "composition": {
      "C": 4,
      "H": 8,
      "O": 2
    },
    "families": [
      "Ester"
    ],
    "popularity": 11057,
    "pkaValues": [
      -5.1
    ],
    "ghsPictograms": [
      "GHS02",
      "GHS07",
      "GHS08"
    ],
    "ghsSignalWord": "Danger",
    "usesFr": "Ester formé par réaction entre acide acétique et éthanol ; solvant d’extraction et vernis.",
    "aqueous": {
      "soluble": true,
      "solubilityGPerL": 83,
      "dissolutionType": "molecular",
      "phCharacter": "neutral"
    }
  },
  {
    "id": "c6h12o6",
    "formula": "C6H12O6",
    "displayFormula": "C₆H₁₂O₆",
    "nameFr": "Glucose",
    "iupacName": "(3R,4S,5S,6R)-6-(hydroxymethyl)oxane-2,3,4,5-tetrol",
    "casNumber": "50-99-7",
    "pubchemCid": 5793,
    "kind": "molecule",
    "molarMass": 180.156,
    "standardState": "solid",
    "meltingPointC": 146,
    "thermalNote": "decomposes",
    "densityGPerCm3": 1.54,
    "appearanceFr": "Poudre cristalline blanche à saveur sucrée, très soluble dans l’eau",
    "colorHex": "#fafafa",
    "composition": {
      "C": 6,
      "H": 12,
      "O": 6
    },
    "families": [
      "Éther",
      "Alcool"
    ],
    "popularity": 11115,
    "pkaValues": [
      12.92
    ],
    "ghsSignalWord": "Non classé",
    "usesFr": "Source d’énergie cellulaire (respiration, fermentation alcoolique) et sucre réducteur.",
    "identificationFr": "Forme un précipité rouge brique de Cu₂O à chaud avec la liqueur de Fehling.",
    "aqueous": {
      "soluble": true,
      "solubilityGPerL": 909,
      "dissolutionType": "molecular",
      "phCharacter": "neutral",
      "solution": {
        "id": "sol_eau_sucree",
        "nameFr": "Solution de glucose",
        "formulaLabel": "C₆H₁₂O₆(aq)",
        "colorHex": "#e0f2fe",
        "phEstimate": 7,
        "behaviors": {
          "conductive": false,
          "molecularSolution": true
        }
      }
    }
  },
  {
    "id": "c12h22o11",
    "formula": "C12H22O11",
    "displayFormula": "C₁₂H₂₂O₁₁",
    "nameFr": "Saccharose",
    "iupacName": "(2R,3R,4S,5S,6R)-2-[(2S,3S,4S,5R)-3,4-dihydroxy-2,5-bis(hydroxymethyl)oxolan-2-yl]oxy-6-(hydroxymethyl)oxane-3,4,5-triol",
    "casNumber": "57-50-1",
    "pubchemCid": 5988,
    "kind": "molecule",
    "molarMass": 342.297,
    "standardState": "solid",
    "meltingPointC": 186,
    "thermalNote": "decomposes",
    "densityGPerCm3": 1.587,
    "appearanceFr": "Cristaux blancs brillants (sucre de table) · caramélise à 186 °C",
    "colorHex": "#fafafa",
    "composition": {
      "C": 12,
      "H": 22,
      "O": 11
    },
    "families": [
      "Éther",
      "Alcool"
    ],
    "popularity": 11090,
    "pkaValues": [
      12.6
    ],
    "ghsSignalWord": "Non classé",
    "usesFr": "Disaccharide (glucose + fructose) de référence en chimie alimentaire et polarimétrie.",
    "identificationFr": "Sucre non réducteur (ne réagit pas avec la liqueur de Fehling avant hydrolyse).",
    "aqueous": {
      "soluble": true,
      "solubilityGPerL": 2000,
      "dissolutionType": "molecular",
      "phCharacter": "neutral",
      "solution": {
        "id": "sol_saccharose",
        "nameFr": "Eau sucrée (saccharose)",
        "formulaLabel": "C₁₂H₂₂O₁₁(aq)",
        "colorHex": "#e0f2fe",
        "phEstimate": 7,
        "behaviors": {
          "conductive": false,
          "molecularSolution": true
        }
      }
    }
  },
  {
    "id": "c9h8o4",
    "formula": "C9H8O4",
    "displayFormula": "C₉H₈O₄",
    "nameFr": "Acide acétylsalicylique (aspirine)",
    "iupacName": "2-acetyloxybenzoic acid",
    "casNumber": "50-78-2",
    "pubchemCid": 2244,
    "kind": "molecule",
    "molarMass": 180.159,
    "standardState": "solid",
    "meltingPointC": 135,
    "boilingPointC": 140,
    "thermalNote": "decomposes",
    "densityGPerCm3": 1.4,
    "appearanceFr": "Aiguilles ou poudre cristalline blanche peu soluble dans l’eau froide",
    "colorHex": "#fafafa",
    "composition": {
      "C": 9,
      "H": 8,
      "O": 4
    },
    "families": [
      "Aromatique",
      "Ester",
      "Acide carboxylique"
    ],
    "popularity": 11113,
    "pkaValues": [
      3.38
    ],
    "ghsPictograms": [
      "GHS07",
      "GHS08"
    ],
    "ghsSignalWord": "Attention",
    "usesFr": "Acide acétylsalicylique : médicament antalgique/antipyrétique et synthèse classique de TP.",
    "aqueous": {
      "soluble": true,
      "solubilityGPerL": 4.6,
      "dissolutionType": "molecular",
      "phCharacter": "acidic_weak"
    }
  },
  {
    "id": "ch2o",
    "formula": "HCHO",
    "displayFormula": "HCHO",
    "nameFr": "Méthanal (formaldéhyde)",
    "iupacName": "formaldehyde",
    "casNumber": "50-00-0",
    "pubchemCid": 712,
    "kind": "molecule",
    "standardState": "gas",
    "meltingPointC": -92,
    "boilingPointC": -19.1,
    "densityGPerCm3": 0.00125,
    "appearanceFr": "Gaz incolore à odeur irritante très soluble (formol en solution aqueuse)",
    "colorHex": "#e4e4e7",
    "composition": { "C": 1, "H": 2, "O": 1 },
    "families": ["Aldéhyde"],
    "popularity": 11092,
    "ghsPictograms": ["GHS05", "GHS06", "GHS08"],
    "ghsSignalWord": "Danger",
    "usesFr": "Plus simple des aldéhydes, conservateur biologique (formol) et résines industrielles.",
    "aqueous": { "soluble": true, "solubilityGPerL": 400, "dissolutionType": "molecular" },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": 0, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 0, "y": -56, "lonePairs": 2, "charge": 0 },
        { "id": "h1", "symbol": "H", "x": -46, "y": 26, "lonePairs": 0, "charge": 0 },
        { "id": "h2", "symbol": "H", "x": 46, "y": 26, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "o1", "order": 2 },
        { "from": "c1", "to": "h1", "order": 1 },
        { "from": "c1", "to": "h2", "order": 1 }
      ]
    }
  },
  {
    "id": "c2h4o",
    "formula": "CH3CHO",
    "displayFormula": "CH₃CHO",
    "nameFr": "Éthanal (acétaldéhyde)",
    "iupacName": "acetaldehyde",
    "casNumber": "75-07-0",
    "pubchemCid": 177,
    "kind": "molecule",
    "standardState": "liquid",
    "meltingPointC": -123.4,
    "boilingPointC": 20.2,
    "densityGPerCm3": 0.784,
    "appearanceFr": "Liquide très volatil incolore à odeur fruitée piquante",
    "colorHex": "#e4e4e7",
    "composition": { "C": 2, "H": 4, "O": 1 },
    "families": ["Aldéhyde"],
    "popularity": 11072,
    "ghsPictograms": ["GHS02", "GHS07", "GHS08"],
    "ghsSignalWord": "Danger",
    "usesFr": "Produit d’oxydation ménagée de l’éthanol (test positif à la liqueur de Fehling).",
    "aqueous": { "soluble": true, "solubilityGPerL": 1000, "dissolutionType": "miscible" },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": -46, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c2", "symbol": "C", "x": 18, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 46, "y": -48, "lonePairs": 2, "charge": 0 },
        { "id": "h1", "symbol": "H", "x": -88, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h2", "symbol": "H", "x": -46, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h3", "symbol": "H", "x": -46, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h4", "symbol": "H", "x": 54, "y": 38, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "c2", "order": 1 },
        { "from": "c2", "to": "o1", "order": 2 },
        { "from": "c1", "to": "h1", "order": 1 },
        { "from": "c1", "to": "h2", "order": 1 },
        { "from": "c1", "to": "h3", "order": 1 },
        { "from": "c2", "to": "h4", "order": 1 }
      ]
    }
  },
  {
    "id": "c3h8o",
    "formula": "C3H8O",
    "displayFormula": "CH₃CH₂CH₂OH",
    "nameFr": "Propan-1-ol",
    "iupacName": "propan-1-ol",
    "casNumber": "71-23-8",
    "pubchemCid": 1031,
    "kind": "molecule",
    "standardState": "liquid",
    "meltingPointC": -126.2,
    "boilingPointC": 97.2,
    "densityGPerCm3": 0.803,
    "appearanceFr": "Liquide limpide incolore miscible à l’eau",
    "colorHex": "#e4e4e7",
    "composition": { "C": 3, "H": 8, "O": 1 },
    "families": ["Alcool"],
    "popularity": 11062,
    "ghsPictograms": ["GHS02", "GHS05", "GHS07"],
    "ghsSignalWord": "Danger",
    "usesFr": "Alcool primaire de référence et solvant industriel.",
    "aqueous": { "soluble": true, "solubilityGPerL": 1000, "dissolutionType": "miscible" },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": -90, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c2", "symbol": "C", "x": -34, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c3", "symbol": "C", "x": 22, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 78, "y": 0, "lonePairs": 2, "charge": 0 },
        { "id": "ho", "symbol": "H", "x": 118, "y": -22, "lonePairs": 0, "charge": 0 },
        { "id": "h1a", "symbol": "H", "x": -132, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h1b", "symbol": "H", "x": -90, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h1c", "symbol": "H", "x": -90, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h2a", "symbol": "H", "x": -34, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h2b", "symbol": "H", "x": -34, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h3a", "symbol": "H", "x": 22, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h3b", "symbol": "H", "x": 22, "y": 44, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "c2", "order": 1 },
        { "from": "c2", "to": "c3", "order": 1 },
        { "from": "c3", "to": "o1", "order": 1 },
        { "from": "o1", "to": "ho", "order": 1 },
        { "from": "c1", "to": "h1a", "order": 1 },
        { "from": "c1", "to": "h1b", "order": 1 },
        { "from": "c1", "to": "h1c", "order": 1 },
        { "from": "c2", "to": "h2a", "order": 1 },
        { "from": "c2", "to": "h2b", "order": 1 },
        { "from": "c3", "to": "h3a", "order": 1 },
        { "from": "c3", "to": "h3b", "order": 1 }
      ]
    }
  },
  {
    "id": "c3h8o_iso",
    "formula": "(CH3)2CHOH",
    "displayFormula": "(CH₃)₂CHOH",
    "nameFr": "Propan-2-ol (isopropanol)",
    "iupacName": "propan-2-ol",
    "casNumber": "67-63-0",
    "pubchemCid": 3776,
    "kind": "molecule",
    "standardState": "liquid",
    "meltingPointC": -89,
    "boilingPointC": 82.6,
    "densityGPerCm3": 0.786,
    "appearanceFr": "Liquide incolore volatil à odeur caractéristique",
    "colorHex": "#e4e4e7",
    "composition": { "C": 3, "H": 8, "O": 1 },
    "families": ["Alcool"],
    "popularity": 11085,
    "ghsPictograms": ["GHS02", "GHS07"],
    "ghsSignalWord": "Danger",
    "usesFr": "Alcool secondaire modèle (oxydation en propanone), désinfectant et solvant électronique.",
    "aqueous": { "soluble": true, "solubilityGPerL": 1000, "dissolutionType": "miscible" },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": -58, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c2", "symbol": "C", "x": 0, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c3", "symbol": "C", "x": 58, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 0, "y": -56, "lonePairs": 2, "charge": 0 },
        { "id": "ho", "symbol": "H", "x": 40, "y": -78, "lonePairs": 0, "charge": 0 },
        { "id": "h2", "symbol": "H", "x": 0, "y": 46, "lonePairs": 0, "charge": 0 },
        { "id": "h1a", "symbol": "H", "x": -102, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h1b", "symbol": "H", "x": -58, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h1c", "symbol": "H", "x": -58, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h3a", "symbol": "H", "x": 102, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h3b", "symbol": "H", "x": 58, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h3c", "symbol": "H", "x": 58, "y": 44, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "c2", "order": 1 },
        { "from": "c2", "to": "c3", "order": 1 },
        { "from": "c2", "to": "o1", "order": 1 },
        { "from": "o1", "to": "ho", "order": 1 },
        { "from": "c2", "to": "h2", "order": 1 },
        { "from": "c1", "to": "h1a", "order": 1 },
        { "from": "c1", "to": "h1b", "order": 1 },
        { "from": "c1", "to": "h1c", "order": 1 },
        { "from": "c3", "to": "h3a", "order": 1 },
        { "from": "c3", "to": "h3b", "order": 1 },
        { "from": "c3", "to": "h3c", "order": 1 }
      ]
    }
  },
  {
    "id": "c4h10o",
    "formula": "C4H10O",
    "displayFormula": "C₂H₅OC₂H₅",
    "nameFr": "Éther diéthylique",
    "iupacName": "ethoxyethane",
    "casNumber": "60-29-7",
    "pubchemCid": 3283,
    "kind": "molecule",
    "standardState": "liquid",
    "meltingPointC": -116.3,
    "boilingPointC": 34.6,
    "densityGPerCm3": 0.713,
    "appearanceFr": "Liquide très volatil et inflammable à odeur éthérée (peu miscible à l’eau)",
    "colorHex": "#e4e4e7",
    "composition": { "C": 4, "H": 10, "O": 1 },
    "families": ["Éther-oxyde"],
    "popularity": 11076,
    "ghsPictograms": ["GHS02", "GHS07"],
    "ghsSignalWord": "Danger",
    "usesFr": "Solvant classique d’extraction liquide-liquide et synthèse de réactifs de Grignard.",
    "aqueous": { "soluble": false, "solubilityGPerL": 60.5 },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": -112, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c2", "symbol": "C", "x": -56, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 0, "y": 0, "lonePairs": 2, "charge": 0 },
        { "id": "c3", "symbol": "C", "x": 56, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c4", "symbol": "C", "x": 112, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h1a", "symbol": "H", "x": -152, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h1b", "symbol": "H", "x": -112, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h1c", "symbol": "H", "x": -112, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h2a", "symbol": "H", "x": -56, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h2b", "symbol": "H", "x": -56, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h3a", "symbol": "H", "x": 56, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h3b", "symbol": "H", "x": 56, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h4a", "symbol": "H", "x": 152, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h4b", "symbol": "H", "x": 112, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h4c", "symbol": "H", "x": 112, "y": 44, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "c2", "order": 1 },
        { "from": "c2", "to": "o1", "order": 1 },
        { "from": "o1", "to": "c3", "order": 1 },
        { "from": "c3", "to": "c4", "order": 1 },
        { "from": "c1", "to": "h1a", "order": 1 },
        { "from": "c1", "to": "h1b", "order": 1 },
        { "from": "c1", "to": "h1c", "order": 1 },
        { "from": "c2", "to": "h2a", "order": 1 },
        { "from": "c2", "to": "h2b", "order": 1 },
        { "from": "c3", "to": "h3a", "order": 1 },
        { "from": "c3", "to": "h3b", "order": 1 },
        { "from": "c4", "to": "h4a", "order": 1 },
        { "from": "c4", "to": "h4b", "order": 1 },
        { "from": "c4", "to": "h4c", "order": 1 }
      ]
    }
  },
  {
    "id": "chcl3",
    "formula": "CHCl3",
    "displayFormula": "CHCl₃",
    "nameFr": "Chloroforme (trichlorométhane)",
    "iupacName": "trichloromethane",
    "casNumber": "67-66-3",
    "pubchemCid": 6212,
    "kind": "molecule",
    "standardState": "liquid",
    "meltingPointC": -63.5,
    "boilingPointC": 61.2,
    "densityGPerCm3": 1.49,
    "appearanceFr": "Liquide dense incolore, non miscible à l’eau (phase inférieure en ampoule à décanter)",
    "colorHex": "#e4e4e7",
    "composition": { "C": 1, "H": 1, "Cl": 3 },
    "families": ["Halogénoalcane"],
    "popularity": 11080,
    "ghsPictograms": ["GHS06", "GHS07", "GHS08"],
    "ghsSignalWord": "Danger",
    "usesFr": "Solvant d’extraction dense (d = 1,49) et modèle de molécule tétraédrique polaire.",
    "aqueous": { "soluble": false, "solubilityGPerL": 8.0 },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": 0, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h1", "symbol": "H", "x": 0, "y": -50, "lonePairs": 0, "charge": 0 },
        { "id": "cl1", "symbol": "Cl", "x": -56, "y": 0, "lonePairs": 3, "charge": 0 },
        { "id": "cl2", "symbol": "Cl", "x": 56, "y": 0, "lonePairs": 3, "charge": 0 },
        { "id": "cl3", "symbol": "Cl", "x": 0, "y": 56, "lonePairs": 3, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "h1", "order": 1 },
        { "from": "c1", "to": "cl1", "order": 1 },
        { "from": "c1", "to": "cl2", "order": 1 },
        { "from": "c1", "to": "cl3", "order": 1 }
      ]
    }
  },
  {
    "id": "ccl4",
    "formula": "CCl4",
    "displayFormula": "CCl₄",
    "nameFr": "Tétrachlorométhane",
    "iupacName": "tetrachloromethane",
    "casNumber": "56-23-5",
    "pubchemCid": 5943,
    "kind": "molecule",
    "standardState": "liquid",
    "meltingPointC": -22.9,
    "boilingPointC": 76.7,
    "densityGPerCm3": 1.59,
    "appearanceFr": "Liquide lourd incolore très apolaire, non miscible à l’eau",
    "colorHex": "#e4e4e7",
    "composition": { "C": 1, "Cl": 4 },
    "families": ["Halogénoalcane"],
    "popularity": 11064,
    "ghsPictograms": ["GHS06", "GHS08", "GHS09"],
    "ghsSignalWord": "Danger",
    "usesFr": "Exemple type du cours d’une molécule à liaisons polarisées (C–Cl) mais globalement apolaire par symétrie tétraédrique.",
    "aqueous": { "soluble": false, "solubilityGPerL": 0.8 },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": 0, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "cl1", "symbol": "Cl", "x": 0, "y": -56, "lonePairs": 3, "charge": 0 },
        { "id": "cl2", "symbol": "Cl", "x": 0, "y": 56, "lonePairs": 3, "charge": 0 },
        { "id": "cl3", "symbol": "Cl", "x": -56, "y": 0, "lonePairs": 3, "charge": 0 },
        { "id": "cl4", "symbol": "Cl", "x": 56, "y": 0, "lonePairs": 3, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "cl1", "order": 1 },
        { "from": "c1", "to": "cl2", "order": 1 },
        { "from": "c1", "to": "cl3", "order": 1 },
        { "from": "c1", "to": "cl4", "order": 1 }
      ]
    }
  },
  {
    "id": "ch3nh2",
    "formula": "CH3NH2",
    "displayFormula": "CH₃NH₂",
    "nameFr": "Méthylamine",
    "iupacName": "methanamine",
    "casNumber": "74-89-5",
    "pubchemCid": 6329,
    "kind": "molecule",
    "standardState": "gas",
    "meltingPointC": -93.5,
    "boilingPointC": -6.6,
    "densityGPerCm3": 0.00134,
    "appearanceFr": "Gaz incolore inflammable à forte odeur ammoniacale/poissonneuse",
    "colorHex": "#e4e4e7",
    "composition": { "C": 1, "H": 5, "N": 1 },
    "families": ["Amine"],
    "popularity": 11048,
    "pkaValues": [10.66],
    "ghsPictograms": ["GHS02", "GHS04", "GHS05", "GHS07"],
    "ghsSignalWord": "Danger",
    "usesFr": "Amine primaire la plus simple ; base faible (pKa = 10,66) et réactif de synthèse pharmaceutique.",
    "aqueous": { "soluble": true, "solubilityGPerL": 1080, "dissolutionType": "molecular", "phCharacter": "basic_weak" },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": -28, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "n1", "symbol": "N", "x": 30, "y": 0, "lonePairs": 1, "charge": 0 },
        { "id": "h1", "symbol": "H", "x": -72, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h2", "symbol": "H", "x": -28, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h3", "symbol": "H", "x": -28, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h4", "symbol": "H", "x": 66, "y": -28, "lonePairs": 0, "charge": 0 },
        { "id": "h5", "symbol": "H", "x": 66, "y": 28, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "n1", "order": 1 },
        { "from": "c1", "to": "h1", "order": 1 },
        { "from": "c1", "to": "h2", "order": 1 },
        { "from": "c1", "to": "h3", "order": 1 },
        { "from": "n1", "to": "h4", "order": 1 },
        { "from": "n1", "to": "h5", "order": 1 }
      ]
    }
  },
  {
    "id": "ch4n2o",
    "formula": "CO(NH2)2",
    "displayFormula": "CO(NH₂)₂",
    "nameFr": "Urée (carbamide)",
    "iupacName": "urea",
    "casNumber": "57-13-6",
    "pubchemCid": 1176,
    "kind": "molecule",
    "standardState": "solid",
    "meltingPointC": 133,
    "densityGPerCm3": 1.32,
    "appearanceFr": "Cristaux blancs prismatiques inodores très solubles dans l’eau",
    "colorHex": "#fafafa",
    "composition": { "C": 1, "H": 4, "N": 2, "O": 1 },
    "families": ["Amide"],
    "popularity": 11068,
    "ghsSignalWord": "Non classé",
    "usesFr": "Première molécule organique synthétisée ex nihilo (Wöhler, 1828), engrais azoté et réactif AdBlue.",
    "aqueous": { "soluble": true, "solubilityGPerL": 1080, "dissolutionType": "molecular", "phCharacter": "neutral" },
    "lewis": {
      "atoms": [
        { "id": "c1", "symbol": "C", "x": 0, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 0, "y": -56, "lonePairs": 2, "charge": 0 },
        { "id": "n1", "symbol": "N", "x": -52, "y": 28, "lonePairs": 1, "charge": 0 },
        { "id": "n2", "symbol": "N", "x": 52, "y": 28, "lonePairs": 1, "charge": 0 },
        { "id": "h1", "symbol": "H", "x": -96, "y": 14, "lonePairs": 0, "charge": 0 },
        { "id": "h2", "symbol": "H", "x": -52, "y": 72, "lonePairs": 0, "charge": 0 },
        { "id": "h3", "symbol": "H", "x": 96, "y": 14, "lonePairs": 0, "charge": 0 },
        { "id": "h4", "symbol": "H", "x": 52, "y": 72, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [
        { "from": "c1", "to": "o1", "order": 2 },
        { "from": "c1", "to": "n1", "order": 1 },
        { "from": "c1", "to": "n2", "order": 1 },
        { "from": "n1", "to": "h1", "order": 1 },
        { "from": "n1", "to": "h2", "order": 1 },
        { "from": "n2", "to": "h3", "order": 1 },
        { "from": "n2", "to": "h4", "order": 1 }
      ]
    }
  },
  {
    "id": "c5h12",
    "formula": "C5H12",
    "displayFormula": "C₅H₁₂",
    "nameFr": "Pentane",
    "iupacName": "pentane",
    "casNumber": "109-66-0",
    "pubchemCid": 8003,
    "kind": "molecule",
    "standardState": "liquid",
    "meltingPointC": -129.8,
    "boilingPointC": 36.1,
    "densityGPerCm3": 0.626,
    "appearanceFr": "Liquide très volatil et inflammable, non miscible à l’eau",
    "colorHex": "#e4e4e7",
    "composition": { "C": 5, "H": 12 },
    "families": ["Alcane"],
    "popularity": 11060,
    "ghsPictograms": ["GHS02", "GHS07", "GHS08", "GHS09"],
    "ghsSignalWord": "Danger",
    "usesFr": "Solvant non polaire léger, éluant de chromatographie et premier alcane liquide à 20 °C.",
    "aqueous": { "soluble": false, "solubilityGPerL": 0.04 },
    "lewis": {
      "atoms": [
        { "id": "c0", "symbol": "C", "x": -112, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c1", "symbol": "C", "x": -56, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c2", "symbol": "C", "x": 0, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c3", "symbol": "C", "x": 56, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c4", "symbol": "C", "x": 112, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h0l", "symbol": "H", "x": -152, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h0u", "symbol": "H", "x": -112, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h0d", "symbol": "H", "x": -112, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h1u", "symbol": "H", "x": -56, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h1d", "symbol": "H", "x": -56, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h2u", "symbol": "H", "x": 0, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h2d", "symbol": "H", "x": 0, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h3u", "symbol": "H", "x": 56, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h3d", "symbol": "H", "x": 56, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h4u", "symbol": "H", "x": 112, "y": -44, "lonePairs": 0, "charge": 0 },
        { "id": "h4d", "symbol": "H", "x": 112, "y": 44, "lonePairs": 0, "charge": 0 },
        { "id": "h4r", "symbol": "H", "x": 152, "y": 0, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [
        { "from": "c0", "to": "c1", "order": 1 },
        { "from": "c1", "to": "c2", "order": 1 },
        { "from": "c2", "to": "c3", "order": 1 },
        { "from": "c3", "to": "c4", "order": 1 },
        { "from": "c0", "to": "h0l", "order": 1 },
        { "from": "c0", "to": "h0u", "order": 1 },
        { "from": "c0", "to": "h0d", "order": 1 },
        { "from": "c1", "to": "h1u", "order": 1 },
        { "from": "c1", "to": "h1d", "order": 1 },
        { "from": "c2", "to": "h2u", "order": 1 },
        { "from": "c2", "to": "h2d", "order": 1 },
        { "from": "c3", "to": "h3u", "order": 1 },
        { "from": "c3", "to": "h3d", "order": 1 },
        { "from": "c4", "to": "h4u", "order": 1 },
        { "from": "c4", "to": "h4d", "order": 1 },
        { "from": "c4", "to": "h4r", "order": 1 }
      ]
    }
  }
]
