export interface LensObject {
  id: string
  baseLabel: string
  tipLabel: string
  /** Algebraic position OA along the optical axis in cm (< 0, left of lens) */
  x: number
  /** Algebraic height AB in cm */
  height: number
  color: string
  visible: boolean
}

export interface ImageSolution {
  nature: 'real' | 'virtual' | 'infinity'
  xPrime: number | null
  heightPrime: number | null
  gamma: number | null
  orientation: 'upright' | 'inverted' | null
  sizeRelation: 'enlarged' | 'reduced' | 'same' | null
}

export interface RaySegment {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface PrincipalRay {
  id: 1 | 2 | 3
  label: string
  color: string
  incident: RaySegment
  emerging: RaySegment
  virtualExtension?: RaySegment
  constructionGuide?: RaySegment
  lensHitY: number
}

export interface WorldBounds {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
}

export interface LensPreset {
  id: string
  label: string
  focalLengthCm: number
  objects: Array<{ x: number; height: number }>
}

export const OBJECT_LABEL_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['A', 'B'],
  ['C', 'D'],
  ['E', 'F'],
  ['G', 'H'],
  ['I', 'J'],
]

export const OBJECT_COLORS: readonly string[] = [
  '#f4f4f5',
  '#a78bfa',
  '#38bdf8',
  '#fb923c',
  '#f472b6',
]

export const RAY_COLORS: Record<1 | 2 | 3, string> = {
  1: '#fbbf24',
  2: '#38bdf8',
  3: '#34d399',
}

export const LENS_PRESETS: readonly LensPreset[] = [
  {
    id: 'real-enlarged',
    label: 'Objet réel',
    focalLengthCm: 10,
    objects: [{ x: -18, height: 4.5 }],
  },
  {
    id: 'magnifier',
    label: 'Loupe (F–O)',
    focalLengthCm: 10,
    objects: [{ x: -6, height: 3.5 }],
  },
  {
    id: 'at-focus',
    label: 'Au foyer F',
    focalLengthCm: 10,
    objects: [{ x: -10, height: 4.5 }],
  },
  {
    id: 'divergent',
    label: 'Divergente',
    focalLengthCm: -10,
    objects: [{ x: -18, height: 5 }],
  },
]

export function focalCmToVergence(focalLengthCm: number): number {
  if (!Number.isFinite(focalLengthCm) || Math.abs(focalLengthCm) < 1e-6) {
    return 0
  }
  return 100 / focalLengthCm
}

export function vergenceToFocalCm(vergence: number): number {
  if (!Number.isFinite(vergence) || Math.abs(vergence) < 1e-6) {
    return 10
  }
  const raw = 100 / vergence
  const sign = raw < 0 ? -1 : 1
  const abs = Math.max(2, Math.min(50, Math.abs(raw)))
  return sign * Math.round(abs * 100) / 100
}

export function solveThinLensImage(
  xCm: number,
  heightCm: number,
  focalLengthCm: number,
): ImageSolution {
  const denom = xCm + focalLengthCm
  if (Math.abs(denom) < 1e-3) {
    return {
      nature: 'infinity',
      xPrime: null,
      heightPrime: null,
      gamma: null,
      orientation: null,
      sizeRelation: null,
    }
  }

  const xPrime = (focalLengthCm * xCm) / denom
  const gamma = xPrime / xCm
  const heightPrime = gamma * heightCm
  const nature: ImageSolution['nature'] = xPrime > 0 ? 'real' : 'virtual'
  const orientation: ImageSolution['orientation'] =
    gamma >= 0 ? 'upright' : 'inverted'
  const absGamma = Math.abs(gamma)
  const sizeRelation: ImageSolution['sizeRelation'] =
    absGamma > 1.005 ? 'enlarged' : absGamma < 0.995 ? 'reduced' : 'same'

  return {
    nature,
    xPrime,
    heightPrime,
    gamma,
    orientation,
    sizeRelation,
  }
}

export function clipRayFromOrigin(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  bounds: WorldBounds,
): { x: number; y: number } {
  let tMax = Number.POSITIVE_INFINITY

  if (dx > 1e-9) {
    tMax = Math.min(tMax, (bounds.xMax - ox) / dx)
  } else if (dx < -1e-9) {
    tMax = Math.min(tMax, (bounds.xMin - ox) / dx)
  }

  if (dy > 1e-9) {
    tMax = Math.min(tMax, (bounds.yMax - oy) / dy)
  } else if (dy < -1e-9) {
    tMax = Math.min(tMax, (bounds.yMin - oy) / dy)
  }

  if (!Number.isFinite(tMax) || tMax < 0) {
    return { x: ox, y: oy }
  }

  return {
    x: ox + tMax * dx,
    y: oy + tMax * dy,
  }
}

export function computePrincipalRays(
  obj: LensObject,
  focalLengthCm: number,
  solution: ImageSolution,
  bounds: WorldBounds,
): PrincipalRay[] {
  const rays: PrincipalRay[] = []
  const { x, height } = obj
  const hasVirtualImage =
    solution.nature === 'virtual' &&
    solution.xPrime !== null &&
    solution.heightPrime !== null

  // Ray 1: Parallel to optical axis -> emerges passing through (or from) F'
  const emergingEnd1 = clipRayFromOrigin(
    0,
    height,
    1,
    -height / focalLengthCm,
    bounds,
  )
  const ray1: PrincipalRay = {
    id: 1,
    label: "// axe → F'",
    color: RAY_COLORS[1],
    incident: { x1: x, y1: height, x2: 0, y2: height },
    emerging: { x1: 0, y1: height, x2: emergingEnd1.x, y2: emergingEnd1.y },
    lensHitY: height,
  }
  if (hasVirtualImage && solution.xPrime !== null && solution.heightPrime !== null) {
    if (focalLengthCm > 0) {
      ray1.virtualExtension = {
        x1: 0,
        y1: height,
        x2: solution.xPrime,
        y2: solution.heightPrime,
      }
    } else {
      ray1.virtualExtension = {
        x1: 0,
        y1: height,
        x2: focalLengthCm,
        y2: 0,
      }
    }
  }
  rays.push(ray1)

  // Ray 2: Passes undeviated through optical center O(0, 0)
  const slope2 = height / x
  const emergingEnd2 = clipRayFromOrigin(0, 0, 1, slope2, bounds)
  const ray2: PrincipalRay = {
    id: 2,
    label: 'Par O',
    color: RAY_COLORS[2],
    incident: { x1: x, y1: height, x2: 0, y2: 0 },
    emerging: { x1: 0, y1: 0, x2: emergingEnd2.x, y2: emergingEnd2.y },
    lensHitY: 0,
  }
  if (hasVirtualImage && solution.xPrime !== null && solution.heightPrime !== null) {
    if (solution.xPrime < x) {
      ray2.virtualExtension = {
        x1: x,
        y1: height,
        x2: solution.xPrime,
        y2: solution.heightPrime,
      }
    } else {
      ray2.virtualExtension = {
        x1: 0,
        y1: 0,
        x2: solution.xPrime,
        y2: solution.heightPrime,
      }
    }
  }
  rays.push(ray2)

  // Ray 3: Passes through (or aims toward) object focus F -> emerges parallel to optical axis
  const xF = -focalLengthCm
  if (Math.abs(x - xF) >= 0.05) {
    const yHit =
      solution.heightPrime ?? (height * focalLengthCm) / (x + focalLengthCm)
    const emergingEnd3 = clipRayFromOrigin(0, yHit, 1, 0, bounds)
    const ray3: PrincipalRay = {
      id: 3,
      label: 'Par F → // axe',
      color: RAY_COLORS[3],
      incident: { x1: x, y1: height, x2: 0, y2: yHit },
      emerging: { x1: 0, y1: yHit, x2: emergingEnd3.x, y2: emergingEnd3.y },
      lensHitY: yHit,
    }
    if (focalLengthCm > 0 && -focalLengthCm < x) {
      ray3.constructionGuide = {
        x1: -focalLengthCm,
        y1: 0,
        x2: x,
        y2: height,
      }
    } else if (focalLengthCm < 0) {
      ray3.constructionGuide = {
        x1: 0,
        y1: yHit,
        x2: -focalLengthCm,
        y2: 0,
      }
    }
    if (hasVirtualImage && solution.xPrime !== null && solution.heightPrime !== null) {
      ray3.virtualExtension = {
        x1: 0,
        y1: yHit,
        x2: solution.xPrime,
        y2: solution.heightPrime,
      }
    }
    rays.push(ray3)
  }

  return rays
}

export function formatSignedNumber(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '∞'
  const rounded = Number(value.toFixed(decimals))
  if (Math.abs(rounded) < 10 ** -(decimals + 1)) {
    return (0).toFixed(decimals).replace('.', ',')
  }
  const sign = rounded > 0 ? '+' : '−'
  const absFormatted = Math.abs(rounded).toFixed(decimals).replace('.', ',')
  return `${sign}${absFormatted}`
}

export function formatSignedCm(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '∞'
  return `${formatSignedNumber(value, decimals)} cm`
}
