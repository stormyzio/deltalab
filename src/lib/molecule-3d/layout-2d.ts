import type { LewisStructure } from '../../../shared/chemistry.ts'
import { buildMolecule3DModel } from './index'

interface Pt2D {
  x: number
  y: number
}

function center2D(pts: Pt2D[]): Pt2D[] {
  if (pts.length === 0) return pts
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const p of pts) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  return pts.map((p) => ({ x: p.x - cx, y: p.y - cy }))
}

/**
 * Compute clean, overlap-free 2D Lewis coordinates derived from the true 3D VSEPR
 * geometry (for planar molecules: exact VSEPR angles; for 3D molecules: clean 2D projection).
 */
export function buildClean2DLewisLayout(structure: LewisStructure): LewisStructure {
  const { atoms } = structure
  const n = atoms.length
  if (n <= 1 || structure.ionic) return structure

  const model = buildMolecule3DModel(structure)
  if (model.atoms.length !== n) return structure
  if (model.isIonic) return structure

  const adj: number[][] = Array.from({ length: n }, () => [])
  for (const b of model.bonds) {
    adj[b.fromIndex].push(b.toIndex)
    adj[b.toIndex].push(b.fromIndex)
  }

  const targetLen = 54
  const avgBondLen3D =
    model.bonds.length > 0
      ? model.bonds.reduce((s, b) => s + b.lengthAngstrom, 0) / model.bonds.length
      : 1.4
  const scale = targetLen / Math.max(0.5, avgBondLen3D)

  const maxZ = Math.max(...model.atoms.map((a) => Math.abs(a.position.z)))
  const centers = adj.map((nbs, i) => ({ i, deg: nbs.length })).filter((c) => c.deg >= 2)

  let pts: Pt2D[]

  if (maxZ < 0.08) {
    // Truly planar molecule (H2O, CO2, BF3, NO3-, C2H4, C6H6, HNO3, etc.)
    pts = model.atoms.map((a) => ({
      x: a.position.x * scale,
      y: -a.position.y * scale,
    }))
  } else if (centers.length === 1) {
    // Single-center 3D geometry (NH3, CH4, NH4+, SO4^2-, SF6, PCl5)
    const cIdx = centers[0].i
    const nbs = adj[cIdx]
    pts = model.atoms.map(() => ({ x: 0, y: 0 }))

    let anglesDeg: number[]
    let rad = targetLen
    if (nbs.length === 3) {
      pts[cIdx] = { x: 0, y: -8 }
      anglesDeg = [42, 90, 138]
      rad = 52
    } else if (nbs.length === 4) {
      anglesDeg = [-90, 22, 112, 195]
      rad = 54
    } else if (nbs.length === 5) {
      anglesDeg = [-90, 0, 90, 150, 210]
      rad = 56
    } else {
      anglesDeg = nbs.map((_, k) => -90 + (k * 360) / nbs.length)
      rad = 58
    }

    nbs.forEach((nbIdx, k) => {
      const a = (anglesDeg[k] * Math.PI) / 180
      pts[nbIdx] = {
        x: pts[cIdx].x + Math.cos(a) * rad,
        y: pts[cIdx].y + Math.sin(a) * rad,
      }
    })
  } else {
    // Multi-center 3D molecule (C2H6, CH3OH, CH3COOH, H2O2, H2SO4, C6H12O6)
    const yawCandidates = [0, 0.32, -0.32, 0.65, -0.65, 1.05]
    const pitchCandidates = [0.22, -0.22, 0.48, -0.48]

    let bestPts: Pt2D[] | null = null
    let bestScore = -Infinity

    for (const yaw of yawCandidates) {
      const cy = Math.cos(yaw)
      const sy = Math.sin(yaw)
      for (const pitch of pitchCandidates) {
        const cp = Math.cos(pitch)
        const sp = Math.sin(pitch)
        const proj = model.atoms.map((a) => {
          const { x, y, z } = a.position
          const x1 = x * cy + z * sy
          const z1 = -x * sy + z * cy
          const y2 = y * cp - z1 * sp
          return { x: x1 * scale, y: -y2 * scale }
        })

        let minPair = Infinity
        let minX = Infinity
        let maxX = -Infinity
        for (let i = 0; i < n; i++) {
          if (proj[i].x < minX) minX = proj[i].x
          if (proj[i].x > maxX) maxX = proj[i].x
          for (let j = i + 1; j < n; j++) {
            const d = Math.hypot(proj[j].x - proj[i].x, proj[j].y - proj[i].y)
            if (d < minPair) minPair = d
          }
        }

        const score = minPair + (maxX - minX) * 0.04
        if (score > bestScore) {
          bestScore = score
          bestPts = proj
        }
      }
    }

    pts = bestPts ?? model.atoms.map((a) => ({ x: a.position.x * scale, y: -a.position.y * scale }))

    // Light 2D anti-overlap polish keeping bond lengths near targetLen
    const bondedSet = new Set<number>()
    for (const b of model.bonds) {
      bondedSet.add(b.fromIndex * n + b.toIndex)
      bondedSet.add(b.toIndex * n + b.fromIndex)
    }

    for (let iter = 0; iter < 35; iter++) {
      const fx = new Float64Array(n)
      const fy = new Float64Array(n)

      for (const b of model.bonds) {
        const dx = pts[b.toIndex].x - pts[b.fromIndex].x
        const dy = pts[b.toIndex].y - pts[b.fromIndex].y
        const d = Math.hypot(dx, dy) || 1
        const f = (0.28 * (d - targetLen)) / d
        fx[b.fromIndex] += f * dx
        fy[b.fromIndex] += f * dy
        fx[b.toIndex] -= f * dx
        fy[b.toIndex] -= f * dy
      }

      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const minAllowed = bondedSet.has(i * n + j) ? 42 : 36
          const dx = pts[j].x - pts[i].x
          const dy = pts[j].y - pts[i].y
          const d = Math.hypot(dx, dy) || 0.5
          if (d >= minAllowed) continue
          const push = (0.42 * (minAllowed - d)) / d
          fx[i] -= push * dx
          fy[i] -= push * dy
          fx[j] += push * dx
          fy[j] += push * dy
        }
      }

      for (let i = 0; i < n; i++) {
        pts[i].x += Math.max(-5, Math.min(5, fx[i]))
        pts[i].y += Math.max(-5, Math.min(5, fy[i]))
      }
    }
  }

  const centered = center2D(pts)
  return {
    ...structure,
    atoms: atoms.map((a, i) => ({
      ...a,
      x: Math.round(centered[i].x * 10) / 10,
      y: Math.round(centered[i].y * 10) / 10,
    })),
  }
}
