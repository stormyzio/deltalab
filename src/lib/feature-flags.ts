export type HiddenFeatureId = 'titration' | 'distillation' | 'cell'

export const HIDDEN_FEATURES: Record<HiddenFeatureId, boolean> = {
  titration: true,
  distillation: true,
  cell: true,
}

export const HIDDEN_FEATURES_LIST: Array<{
  id: HiddenFeatureId
  labelFr: string
  descriptionFr: string
}> = [
  {
    id: 'titration',
    labelFr: 'Titrage',
    descriptionFr: 'Suivi pH-métrique, conductimétrique et burette automatisée',
  },
  {
    id: 'distillation',
    labelFr: 'Distillation',
    descriptionFr: 'Montage simple / Vigreux et courbe de température en tête',
  },
  {
    id: 'cell',
    labelFr: 'Pile électrochimique',
    descriptionFr: 'Cellule galvanique 3D, loi de Nernst et décharge',
  },
]
