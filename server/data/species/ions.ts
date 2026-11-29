import type { SpeciesSeed } from '../types.ts'

export const IONS_SEED: SpeciesSeed[] = [
  {
    "id": "h3o_plus",
    "formula": "H3O+",
    "displayFormula": "H₃O⁺",
    "nameFr": "Ion oxonium",
    "iupacName": "oxidanium",
    "casNumber": "13968-08-6",
    "pubchemCid": 123332,
    "kind": "ion",
    "charge": 1,
    "molarMass": 19.023,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté responsable de l’acidité des solutions aqueuses",
    "composition": {
      "H": 3,
      "O": 1
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "pkaValues": [
      0
    ],
    "usesFr": "Porteur de l’acidité en solution aqueuse : pH = −log([H₃O⁺]).",
    "identificationFr": "Fait virer le papier pH au rouge/orange et le BBT au jaune.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "acidic_strong"
    }
  },
  {
    "id": "nh4_plus",
    "formula": "NH4+",
    "displayFormula": "NH₄⁺",
    "nameFr": "Ion ammonium",
    "iupacName": "azanium",
    "casNumber": "14798-03-9",
    "pubchemCid": 223,
    "kind": "ion",
    "charge": 1,
    "molarMass": 18.039,
    "standardState": "aqueous",
    "appearanceFr": "Cation polyatomique incolore faiblement acide (pKa = 9,25)",
    "composition": {
      "N": 1,
      "H": 4
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "pkaValues": [
      9.25
    ],
    "usesFr": "Source d’azote dans les engrais et composant de solutions tampons.",
    "identificationFr": "Dégage de l’ammoniac NH₃ (odeur piquante) par chauffage avec de la soude.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "acidic_weak",
      "solubilityGPerL": 510.5
    }
  },
  {
    "id": "oh_minus",
    "formula": "OH-",
    "displayFormula": "OH⁻",
    "nameFr": "Ion hydroxyde",
    "iupacName": "hydroxide",
    "casNumber": "14280-30-9",
    "pubchemCid": 961,
    "kind": "ion",
    "charge": -1,
    "molarMass": 17.007,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté responsable de la basicité des solutions aqueuses",
    "composition": {
      "O": 1,
      "H": 1
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "usesFr": "Base forte en solution aqueuse ; réactif de précipitation des hydroxydes métalliques.",
    "identificationFr": "Fait virer la phénolphtaléine au rose-magenta et le BBT au bleu.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "basic_strong"
    }
  },
  {
    "id": "no3_minus",
    "formula": "NO3-",
    "displayFormula": "NO₃⁻",
    "nameFr": "Ion nitrate",
    "iupacName": "nitrate",
    "casNumber": "14797-55-8",
    "pubchemCid": 943,
    "kind": "ion",
    "charge": -1,
    "molarMass": 62.004,
    "standardState": "aqueous",
    "appearanceFr": "Anion incolore très soluble (pratiquement aucun sel de nitrate ne précipite)",
    "composition": {
      "N": 1,
      "O": 3
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "usesFr": "Ion spectateur idéal pour introduire des cations métalliques (AgNO₃, Pb(NO₃)₂).",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete"
    }
  },
  {
    "id": "so4_2minus",
    "formula": "SO4^2-",
    "displayFormula": "SO₄²⁻",
    "nameFr": "Ion sulfate",
    "iupacName": "sulfate",
    "casNumber": "14808-79-8",
    "pubchemCid": 1117,
    "kind": "ion",
    "charge": -2,
    "molarMass": 96.056,
    "standardState": "aqueous",
    "appearanceFr": "Anion polyatomique incolore très stable en solution",
    "composition": {
      "S": 1,
      "O": 4
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "usesFr": "Contre-ion courant (CuSO₄, FeSO₄, H₂SO₄).",
    "identificationFr": "Précipité blanc très insoluble de BaSO₄ par ajout de chlorure de baryum BaCl₂.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "solubilityGPerL": 979.3
    }
  },
  {
    "id": "hso4_minus",
    "formula": "HSO4-",
    "displayFormula": "HSO₄⁻",
    "nameFr": "Ion hydrogénosulfate",
    "iupacName": "hydrogen sulfate",
    "casNumber": "14996-02-2",
    "pubchemCid": 61778,
    "kind": "ion",
    "charge": -1,
    "molarMass": 97.064,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "composition": {
      "H": 1,
      "S": 1,
      "O": 4
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "pkaValues": [
      1.99
    ],
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "acidic_weak",
      "solubilityGPerL": 989.6
    }
  },
  {
    "id": "co3_2minus",
    "formula": "CO3^2-",
    "displayFormula": "CO₃²⁻",
    "nameFr": "Ion carbonate",
    "iupacName": "carbonate",
    "casNumber": "3812-32-6",
    "pubchemCid": 19660,
    "kind": "ion",
    "charge": -2,
    "molarMass": 60.008,
    "standardState": "aqueous",
    "appearanceFr": "Anion basique incolore",
    "composition": {
      "C": 1,
      "O": 3
    },
    "families": [
      "Ion",
      "Carboxylate"
    ],
    "popularity": 11000,
    "usesFr": "Base faible (pKa = 10,33) et constituant des calcaires et coquilles.",
    "identificationFr": "Vive effervescence de CO₂ par ajout d’un acide.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "basic_weak"
    }
  },
  {
    "id": "hco3_minus",
    "formula": "HCO3-",
    "displayFormula": "HCO₃⁻",
    "nameFr": "Ion hydrogénocarbonate",
    "iupacName": "hydrogen carbonate",
    "casNumber": "71-52-3",
    "pubchemCid": 769,
    "kind": "ion",
    "charge": -1,
    "molarMass": 61.016,
    "standardState": "aqueous",
    "appearanceFr": "Anion amphotère incolore (couple CO₂,H₂O / HCO₃⁻ / CO₃²⁻)",
    "composition": {
      "H": 1,
      "C": 1,
      "O": 3
    },
    "families": [
      "Ion",
      "Acide carboxylique"
    ],
    "popularity": 11000,
    "pkaValues": [
      10.33
    ],
    "usesFr": "Tampon physiologique majeur du sang humain (pH ≈ 7,4).",
    "identificationFr": "Effervescence immédiate de CO₂ au contact d’un acide.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "basic_weak"
    }
  },
  {
    "id": "po4_3minus",
    "formula": "PO4^3-",
    "displayFormula": "PO₄³⁻",
    "nameFr": "Ion phosphate",
    "iupacName": "phosphate",
    "casNumber": "14265-44-2",
    "pubchemCid": 1061,
    "kind": "ion",
    "charge": -3,
    "molarMass": 94.97,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "composition": {
      "P": 1,
      "O": 4
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "basic_weak"
    }
  },
  {
    "id": "ch3coo_minus",
    "formula": "CH3COO-",
    "displayFormula": "CH₃COO⁻",
    "nameFr": "Ion éthanoate",
    "iupacName": "acetate",
    "casNumber": "71-50-1",
    "pubchemCid": 175,
    "kind": "ion",
    "charge": -1,
    "molarMass": 59.044,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "composition": {
      "C": 2,
      "H": 3,
      "O": 2
    },
    "families": [
      "Ion",
      "Carboxylate"
    ],
    "popularity": 11000,
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "basic_weak",
      "solubilityGPerL": 592.8
    }
  },
  {
    "id": "clo_minus",
    "formula": "ClO-",
    "displayFormula": "ClO⁻",
    "nameFr": "Ion hypochlorite",
    "iupacName": "hypochlorite",
    "casNumber": "14380-61-1",
    "pubchemCid": 61739,
    "kind": "ion",
    "charge": -1,
    "molarMass": 51.449,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "composition": {
      "Cl": 1,
      "O": 1
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "basic_weak"
    }
  },
  {
    "id": "mno4_minus",
    "formula": "MnO4-",
    "displayFormula": "MnO₄⁻",
    "nameFr": "Ion permanganate",
    "iupacName": "permanganate",
    "casNumber": "14333-13-2",
    "pubchemCid": 24401,
    "kind": "ion",
    "charge": -1,
    "molarMass": 118.934,
    "standardState": "aqueous",
    "appearanceFr": "Anion violet intense en solution aqueuse",
    "colorHex": "#9333ea",
    "composition": {
      "Mn": 1,
      "O": 4
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "usesFr": "Oxydant puissant très utilisé en titrage redox (E° = 1,51 V en milieu acide).",
    "identificationFr": "Couleur violette intense disparaissant en présence de Fe²⁺ ou d’acide oxalique.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "colorHex": "#9333ea"
    }
  },
  {
    "id": "cr2o7_2minus",
    "formula": "Cr2O7^2-",
    "displayFormula": "Cr₂O₇²⁻",
    "nameFr": "Ion dichromate",
    "iupacName": "oxido-(oxido(dioxo)chromio)oxy-dioxochromium",
    "casNumber": "13907-47-6",
    "pubchemCid": 24503,
    "kind": "ion",
    "charge": -2,
    "molarMass": 215.985,
    "standardState": "aqueous",
    "appearanceFr": "Anion orange vif en solution aqueuse acide",
    "colorHex": "#f97316",
    "composition": {
      "Cr": 2,
      "O": 7
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "usesFr": "Oxydant fort (E° = 1,33 V) réduit en ions Cr³⁺ verts.",
    "identificationFr": "Passe de l’orange au jaune (CrO₄²⁻) en milieu basique.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "colorHex": "#f97316"
    }
  },
  {
    "id": "cro4_2minus",
    "formula": "CrO4^2-",
    "displayFormula": "CrO₄²⁻",
    "nameFr": "Ion chromate",
    "iupacName": "dioxido(dioxo)chromium",
    "casNumber": "13907-45-4",
    "pubchemCid": 24461,
    "kind": "ion",
    "charge": -2,
    "molarMass": 115.992,
    "standardState": "aqueous",
    "appearanceFr": "Anion jaune citron en solution aqueuse basique",
    "colorHex": "#facc15",
    "composition": {
      "Cr": 1,
      "O": 4
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "usesFr": "Indicateur de fin de dosage des chlorures par la méthode de Mohr (Ag₂CrO₄ rouge brique).",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "colorHex": "#facc15"
    }
  },
  {
    "id": "s2o3_2minus",
    "formula": "S2O3^2-",
    "displayFormula": "S₂O₃²⁻",
    "nameFr": "Ion thiosulfate",
    "iupacName": "dioxido-oxo-sulfanylidene-lambda6-sulfane",
    "casNumber": "14383-50-7",
    "pubchemCid": 1084,
    "kind": "ion",
    "charge": -2,
    "molarMass": 112.117,
    "standardState": "aqueous",
    "appearanceFr": "Anion réducteur incolore en solution aqueuse",
    "composition": {
      "S": 2,
      "O": 3
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "usesFr": "Réactif réducteur des titrages iodométriques (oxydé en tétrathionate S₄O₆²⁻).",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete"
    }
  },
  {
    "id": "s4o6_2minus",
    "formula": "S4O6^2-",
    "displayFormula": "S₄O₆²⁻",
    "nameFr": "Ion tétrathionate",
    "casNumber": "15536-54-6",
    "pubchemCid": 4657547,
    "kind": "ion",
    "charge": -2,
    "molarMass": 224.234,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "composition": {
      "S": 4,
      "O": 6
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete"
    }
  },
  {
    "id": "c2o4_2minus",
    "formula": "C2O4^2-",
    "displayFormula": "C₂O₄²⁻",
    "nameFr": "Ion oxalate",
    "iupacName": "oxalate",
    "casNumber": "338-70-5",
    "pubchemCid": 71081,
    "kind": "ion",
    "charge": -2,
    "molarMass": 88.018,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "composition": {
      "C": 2,
      "O": 4
    },
    "families": [
      "Ion",
      "Carboxylate"
    ],
    "popularity": 11000,
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "solubilityGPerL": 105.6
    }
  },
  {
    "id": "scn_minus",
    "formula": "SCN-",
    "displayFormula": "SCN⁻",
    "nameFr": "Ion thiocyanate",
    "iupacName": "thiocyanate",
    "casNumber": "302-04-5",
    "pubchemCid": 9322,
    "kind": "ion",
    "charge": -1,
    "molarMass": 58.078,
    "standardState": "aqueous",
    "appearanceFr": "Anion incolore en solution aqueuse",
    "composition": {
      "S": 1,
      "C": 1,
      "N": 1
    },
    "families": [
      "Ion",
      "Nitrile"
    ],
    "popularity": 11000,
    "usesFr": "Ligand complexant très sensible aux ions fer(III).",
    "identificationFr": "Coloration rouge sang instantanée en présence d’ions Fe³⁺.",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete"
    }
  },
  {
    "id": "no2_minus",
    "formula": "NO2-",
    "displayFormula": "NO₂⁻",
    "nameFr": "Ion nitrite",
    "iupacName": "nitrite",
    "casNumber": "14797-65-0",
    "pubchemCid": 946,
    "kind": "ion",
    "charge": -1,
    "molarMass": 46.005,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "colorHex": "#e4e4e7",
    "composition": {
      "N": 1,
      "O": 2
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "basic_weak"
    }
  },
  {
    "id": "h2po4_minus",
    "formula": "H2PO4-",
    "displayFormula": "H₂PO₄⁻",
    "nameFr": "Ion dihydrogénophosphate",
    "iupacName": "dihydrogen phosphate",
    "casNumber": "14066-20-7",
    "pubchemCid": 1003,
    "kind": "ion",
    "charge": -1,
    "molarMass": 96.986,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "composition": {
      "H": 2,
      "P": 1,
      "O": 4
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "pkaValues": [
      7.2
    ],
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "acidic_weak"
    }
  },
  {
    "id": "hpo4_2minus",
    "formula": "HPO4^2-",
    "displayFormula": "HPO₄²⁻",
    "nameFr": "Ion hydrogénophosphate",
    "iupacName": "hydrogen phosphate",
    "casNumber": "14066-19-4",
    "pubchemCid": 3681305,
    "kind": "ion",
    "charge": -2,
    "molarMass": 95.978,
    "standardState": "aqueous",
    "appearanceFr": "Ion hydraté incolore en solution aqueuse",
    "composition": {
      "H": 1,
      "P": 1,
      "O": 4
    },
    "families": [
      "Ion"
    ],
    "popularity": 11000,
    "pkaValues": [
      12.35
    ],
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "phCharacter": "basic_weak"
    }
  },
  {
    "id": "cu_nh3_4_2plus",
    "formula": "[Cu(NH3)4]2+",
    "displayFormula": "[Cu(NH₃)₄]²⁺",
    "nameFr": "Ion tétraamminecuivre(II)",
    "iupacName": "copper azane",
    "casNumber": "16828-95-8",
    "pubchemCid": 61847,
    "kind": "ion",
    "charge": 2,
    "molarMass": 131.67,
    "standardState": "aqueous",
    "appearanceFr": "Complexe bleu roi intense (« eau céleste ») en solution ammoniacale",
    "colorHex": "#1d4ed8",
    "composition": {
      "Cu": 1,
      "N": 4,
      "H": 12
    },
    "popularity": 11000,
    "usesFr": "Complexe emblématique de chimie de coordination (cuivre(II) + excès d’ammoniac).",
    "aqueous": {
      "soluble": true,
      "dissolutionType": "ionic_complete",
      "colorHex": "#1d4ed8"
    }
  },
  {
    "id": "s2o8_2minus",
    "formula": "S2O8^2-",
    "displayFormula": "S₂O₈²⁻",
    "nameFr": "Ion peroxodisulfate",
    "iupacName": "peroxydisulfate",
    "casNumber": "15092-81-6",
    "kind": "ion",
    "charge": -2,
    "standardState": "aqueous",
    "appearanceFr": "Anion oxydant incolore en solution aqueuse",
    "composition": { "S": 2, "O": 8 },
    "families": ["Ion"],
    "popularity": 11045,
    "usesFr": "Oxydant très puissant (E° = 2,01 V) célèbre pour la cinétique lente avec les ions iodure I⁻.",
    "aqueous": { "soluble": true, "dissolutionType": "ionic_complete" },
    "lewis": {
      "totalCharge": -2,
      "atoms": [
        { "id": "s1", "symbol": "S", "x": -78, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "s2", "symbol": "S", "x": 78, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "op1", "symbol": "O", "x": -24, "y": -14, "lonePairs": 2, "charge": 0 },
        { "id": "op2", "symbol": "O", "x": 24, "y": 14, "lonePairs": 2, "charge": 0 },
        { "id": "o1a", "symbol": "O", "x": -78, "y": -54, "lonePairs": 2, "charge": 0 },
        { "id": "o1b", "symbol": "O", "x": -78, "y": 54, "lonePairs": 2, "charge": 0 },
        { "id": "o1c", "symbol": "O", "x": -132, "y": 0, "lonePairs": 3, "charge": -1 },
        { "id": "o2a", "symbol": "O", "x": 78, "y": -54, "lonePairs": 2, "charge": 0 },
        { "id": "o2b", "symbol": "O", "x": 78, "y": 54, "lonePairs": 2, "charge": 0 },
        { "id": "o2c", "symbol": "O", "x": 132, "y": 0, "lonePairs": 3, "charge": -1 }
      ],
      "bonds": [
        { "from": "s1", "to": "op1", "order": 1 },
        { "from": "op1", "to": "op2", "order": 1 },
        { "from": "op2", "to": "s2", "order": 1 },
        { "from": "s1", "to": "o1a", "order": 2 },
        { "from": "s1", "to": "o1b", "order": 2 },
        { "from": "s1", "to": "o1c", "order": 1 },
        { "from": "s2", "to": "o2a", "order": 2 },
        { "from": "s2", "to": "o2b", "order": 2 },
        { "from": "s2", "to": "o2c", "order": 1 }
      ]
    }
  },
  {
    "id": "io3_minus",
    "formula": "IO3-",
    "displayFormula": "IO₃⁻",
    "nameFr": "Ion iodate",
    "iupacName": "iodate",
    "casNumber": "15454-31-6",
    "kind": "ion",
    "charge": -1,
    "standardState": "aqueous",
    "appearanceFr": "Anion oxydant incolore en solution aqueuse",
    "composition": { "I": 1, "O": 3 },
    "families": ["Ion"],
    "popularity": 11020,
    "usesFr": "Oxydant utilisé dans la réaction de Dushman avec I⁻ (E° = 1,20 V) et dans l’enrichissement du sel de table.",
    "aqueous": { "soluble": true, "dissolutionType": "ionic_complete" },
    "lewis": {
      "totalCharge": -1,
      "atoms": [
        { "id": "i1", "symbol": "I", "x": 0, "y": 0, "lonePairs": 1, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 0, "y": -56, "lonePairs": 2, "charge": 0 },
        { "id": "o2", "symbol": "O", "x": -52, "y": 30, "lonePairs": 2, "charge": 0 },
        { "id": "o3", "symbol": "O", "x": 52, "y": 30, "lonePairs": 3, "charge": -1 }
      ],
      "bonds": [
        { "from": "i1", "to": "o1", "order": 2 },
        { "from": "i1", "to": "o2", "order": 2 },
        { "from": "i1", "to": "o3", "order": 1 }
      ]
    }
  },
  {
    "id": "hs_minus",
    "formula": "HS-",
    "displayFormula": "HS⁻",
    "nameFr": "Ion hydrogénosulfure",
    "iupacName": "hydrosulfide",
    "casNumber": "15035-72-0",
    "kind": "ion",
    "charge": -1,
    "standardState": "aqueous",
    "appearanceFr": "Anion basique et réducteur incolore en solution",
    "composition": { "H": 1, "S": 1 },
    "families": ["Ion"],
    "popularity": 10980,
    "pkaValues": [12.9],
    "usesFr": "Base conjuguée du sulfure d’hydrogène H₂S et agent de précipitation des sulfures métalliques.",
    "aqueous": { "soluble": true, "dissolutionType": "ionic_complete", "phCharacter": "basic_weak" },
    "lewis": {
      "totalCharge": -1,
      "atoms": [
        { "id": "s1", "symbol": "S", "x": -18, "y": 0, "lonePairs": 3, "charge": -1 },
        { "id": "h1", "symbol": "H", "x": 34, "y": 0, "lonePairs": 0, "charge": 0 }
      ],
      "bonds": [{ "from": "s1", "to": "h1", "order": 1 }]
    }
  },
  {
    "id": "hc2o4_minus",
    "formula": "HC2O4-",
    "displayFormula": "HC₂O₄⁻",
    "nameFr": "Ion hydrogénooxalate",
    "iupacName": "hydrogen oxalate",
    "casNumber": "920-52-5",
    "kind": "ion",
    "charge": -1,
    "standardState": "aqueous",
    "appearanceFr": "Anion ampholyte incolore en solution aqueuse",
    "composition": { "H": 1, "C": 2, "O": 4 },
    "families": ["Ion", "Carboxylate"],
    "popularity": 10970,
    "pkaValues": [4.28],
    "usesFr": "Espèce intermédiaire amphotère du diacide oxalique (H₂C₂O₄ / HC₂O₄⁻ / C₂O₄²⁻).",
    "aqueous": { "soluble": true, "dissolutionType": "ionic_complete", "phCharacter": "acidic_weak" },
    "lewis": {
      "totalCharge": -1,
      "atoms": [
        { "id": "c1", "symbol": "C", "x": -30, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "c2", "symbol": "C", "x": 30, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": -52, "y": -48, "lonePairs": 2, "charge": 0 },
        { "id": "o2", "symbol": "O", "x": -78, "y": 28, "lonePairs": 2, "charge": 0 },
        { "id": "h1", "symbol": "H", "x": -118, "y": 28, "lonePairs": 0, "charge": 0 },
        { "id": "o3", "symbol": "O", "x": 52, "y": -48, "lonePairs": 2, "charge": 0 },
        { "id": "o4", "symbol": "O", "x": 78, "y": 28, "lonePairs": 3, "charge": -1 }
      ],
      "bonds": [
        { "from": "c1", "to": "c2", "order": 1 },
        { "from": "c1", "to": "o1", "order": 2 },
        { "from": "c1", "to": "o2", "order": 1 },
        { "from": "o2", "to": "h1", "order": 1 },
        { "from": "c2", "to": "o3", "order": 2 },
        { "from": "c2", "to": "o4", "order": 1 }
      ]
    }
  },
  {
    "id": "cn_minus",
    "formula": "CN-",
    "displayFormula": "CN⁻",
    "nameFr": "Ion cyanure",
    "iupacName": "cyanide",
    "casNumber": "57-12-5",
    "kind": "ion",
    "charge": -1,
    "standardState": "aqueous",
    "appearanceFr": "Anion incolore très toxique en solution aqueuse",
    "composition": { "C": 1, "N": 1 },
    "families": ["Ion", "Nitrile"],
    "popularity": 10990,
    "ghsPictograms": ["GHS06", "GHS09"],
    "ghsSignalWord": "Danger",
    "usesFr": "Ligand à champ fort en chimie de coordination et extraction hydrométallurgique de l’or.",
    "aqueous": { "soluble": true, "dissolutionType": "ionic_complete", "phCharacter": "basic_weak" },
    "lewis": {
      "totalCharge": -1,
      "atoms": [
        { "id": "c1", "symbol": "C", "x": -26, "y": 0, "lonePairs": 1, "charge": -1 },
        { "id": "n1", "symbol": "N", "x": 26, "y": 0, "lonePairs": 1, "charge": 0 }
      ],
      "bonds": [{ "from": "c1", "to": "n1", "order": 3 }]
    }
  },
  {
    "id": "so3_2minus",
    "formula": "SO3^2-",
    "displayFormula": "SO₃²⁻",
    "nameFr": "Ion sulfite",
    "iupacName": "sulfite",
    "casNumber": "14265-45-3",
    "kind": "ion",
    "charge": -2,
    "standardState": "aqueous",
    "appearanceFr": "Anion réducteur incolore en solution aqueuse",
    "composition": { "S": 1, "O": 3 },
    "families": ["Ion"],
    "popularity": 11010,
    "usesFr": "Antioxydant et conservateur (vinification), réducteur doux oxydé en sulfate SO₄²⁻.",
    "aqueous": { "soluble": true, "dissolutionType": "ionic_complete", "phCharacter": "basic_weak" },
    "lewis": {
      "totalCharge": -2,
      "atoms": [
        { "id": "s1", "symbol": "S", "x": 0, "y": 0, "lonePairs": 1, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 0, "y": -56, "lonePairs": 2, "charge": 0 },
        { "id": "o2", "symbol": "O", "x": -52, "y": 30, "lonePairs": 3, "charge": -1 },
        { "id": "o3", "symbol": "O", "x": 52, "y": 30, "lonePairs": 3, "charge": -1 }
      ],
      "bonds": [
        { "from": "s1", "to": "o1", "order": 2 },
        { "from": "s1", "to": "o2", "order": 1 },
        { "from": "s1", "to": "o3", "order": 1 }
      ]
    }
  },
  {
    "id": "hcoo_minus",
    "formula": "HCOO-",
    "displayFormula": "HCOO⁻",
    "nameFr": "Ion méthanoate (formiate)",
    "iupacName": "formate",
    "casNumber": "71-47-6",
    "kind": "ion",
    "charge": -1,
    "standardState": "aqueous",
    "appearanceFr": "Anion carboxylate incolore en solution aqueuse",
    "composition": { "H": 1, "C": 1, "O": 2 },
    "families": ["Ion", "Carboxylate"],
    "popularity": 11005,
    "usesFr": "Base conjuguée de l’acide méthanoïque HCOOH et réducteur modéré.",
    "aqueous": { "soluble": true, "dissolutionType": "ionic_complete", "phCharacter": "basic_weak" },
    "lewis": {
      "totalCharge": -1,
      "atoms": [
        { "id": "c1", "symbol": "C", "x": 0, "y": 0, "lonePairs": 0, "charge": 0 },
        { "id": "h1", "symbol": "H", "x": -48, "y": 14, "lonePairs": 0, "charge": 0 },
        { "id": "o1", "symbol": "O", "x": 0, "y": -56, "lonePairs": 2, "charge": 0 },
        { "id": "o2", "symbol": "O", "x": 52, "y": 24, "lonePairs": 3, "charge": -1 }
      ],
      "bonds": [
        { "from": "c1", "to": "h1", "order": 1 },
        { "from": "c1", "to": "o1", "order": 2 },
        { "from": "c1", "to": "o2", "order": 1 }
      ]
    }
  }
]
