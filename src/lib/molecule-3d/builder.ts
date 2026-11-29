import type { LewisAtom } from '../../../shared/chemistry.ts'
import type { AtomVseprInfo, Vec3 } from './types'
import { getTargetBondLength, getVdwRadius } from './constants'
import { vAdd, vCross, vDot, vLen, vNorm, vScale, vSub } from './vec3'
import { getChildVseprDirections, getRootVseprDirections } from './vsepr'

/**
 * Compute resonance-equalized bond lengths (aromatic 6-rings at 1.39 Å, delocalized
 * terminal oxo/thio ligands averaged across equivalent single/double resonance forms).
 */
function computeResonanceBondLengths(
  compIndices: number[],
  atoms: LewisAtom[],
  adj: Array<Array<{ to: number; order: 1 | 2 | 3 }>>,
  vsepr: AtomVseprInfo[],
  inRing: boolean[],
): Map<string, number> {
  const overrides = new Map<string, number>()
  const edgeKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`)

  // 1. Aromatic 6-membered sp2 C/N rings -> uniform 1.39 Å
  const isAromaticCand = (idx: number) =>
    inRing[idx] &&
    vsepr[idx].isPlanarSp2 &&
    (atoms[idx].symbol === 'C' || atoms[idx].symbol === 'N')

  for (const start of compIndices) {
    if (!isAromaticCand(start)) continue
    const path = [start]
    const visited = new Set<number>([start])
    const dfs = (cur: number, hasDouble: boolean) => {
      for (const e of adj[cur]) {
        if (path.length === 6 && e.to === start) {
          if (hasDouble || e.order === 2) {
            for (let k = 0; k < 6; k++) {
              overrides.set(edgeKey(path[k], path[(k + 1) % 6]), 1.39)
            }
          }
          continue
        }
        if (path.length < 6 && !visited.has(e.to) && isAromaticCand(e.to)) {
          visited.add(e.to)
          path.push(e.to)
          dfs(e.to, hasDouble || e.order === 2)
          path.pop()
          visited.delete(e.to)
        }
      }
    }
    dfs(start, false)
  }

  // 2. Delocalized terminal chalcogens (CO3^2-, NO3-, SO4^2-, PO4^3-, MnO4-, O3, NO2, RCOO-)
  for (const u of compIndices) {
    const bySym = new Map<string, Array<{ to: number; order: 1 | 2 | 3 }>>()
    for (const e of adj[u]) {
      if (adj[e.to].length !== 1) continue
      const sym = atoms[e.to].symbol
      if (sym !== 'O' && sym !== 'S') continue
      const list = bySym.get(sym) ?? []
      list.push(e)
      bySym.set(sym, list)
    }
    for (const [sym, group] of bySym.entries()) {
      if (group.length < 2) continue
      const hasSingle = group.some((e) => e.order === 1)
      const hasDouble = group.some((e) => e.order === 2)
      if (!hasSingle || !hasDouble) continue
      const avg =
        group.reduce(
          (sum, e) => sum + getTargetBondLength(atoms[u].symbol, sym, e.order),
          0,
        ) / group.length
      for (const e of group) {
        overrides.set(edgeKey(u, e.to), avg)
      }
    }
  }

  return overrides
}

/**
 * Seed 3D coordinates for a connected component using VSEPR rules and ring puckering,
 * then apply fast deterministic UFF-like force-field relaxation.
 */
export function buildComponent3D(
  compIndices: number[],
  atoms: LewisAtom[],
  adj: Array<Array<{ to: number; order: 1 | 2 | 3 }>>,
  vsepr: AtomVseprInfo[],
  inRing: boolean[],
): Map<number, Vec3> {
  const pos = new Map<number, Vec3>()
  if (compIndices.length === 0) return pos
  if (compIndices.length === 1) {
    pos.set(compIndices[0], { x: 0, y: 0, z: 0 })
    return pos
  }

  const resonanceLengths = computeResonanceBondLengths(
    compIndices,
    atoms,
    adj,
    vsepr,
    inRing,
  )
  const getBondLen = (u: number, v: number, order: 1 | 2 | 3) => {
    const key = u < v ? `${u}:${v}` : `${v}:${u}`
    return (
      resonanceLengths.get(key) ??
      getTargetBondLength(atoms[u].symbol, atoms[v].symbol, order)
    )
  }

  const ringNodes = compIndices.filter((i) => inRing[i])

  // Step 1: Seed coordinates
  if (ringNodes.length >= 3) {
    let bondDistSum = 0
    let bondDistCount = 0
    for (const u of ringNodes) {
      for (const e of adj[u]) {
        if (e.to > u && inRing[e.to]) {
          const d2d = Math.hypot(
            atoms[e.to].x - atoms[u].x,
            atoms[e.to].y - atoms[u].y,
          )
          if (d2d > 1e-3) {
            bondDistSum += d2d
            bondDistCount++
          }
        }
      }
    }
    const avg2d = bondDistCount > 0 ? bondDistSum / bondDistCount : 48
    const scale = 1.46 / avg2d
    let cx = 0
    let cy = 0
    for (const u of ringNodes) {
      cx += atoms[u].x
      cy += atoms[u].y
    }
    cx /= ringNodes.length
    cy /= ringNodes.length

    const parity = new Map<number, number>()
    for (const start of ringNodes) {
      if (parity.has(start)) continue
      const q = [start]
      parity.set(start, 1)
      let h = 0
      while (h < q.length) {
        const cur = q[h++]
        const p = parity.get(cur) ?? 1
        for (const nb of adj[cur]) {
          if (inRing[nb.to] && !parity.has(nb.to)) {
            parity.set(nb.to, -p)
            q.push(nb.to)
          }
        }
      }
    }

    for (const u of ringNodes) {
      const isSp3Ring = !vsepr[u].isPlanarSp2 && !vsepr[u].isLinear
      const zPucker = isSp3Ring
        ? (parity.get(u) ?? 1) * (ringNodes.length >= 8 ? 0.48 : 0.28)
        : 0
      pos.set(u, {
        x: (atoms[u].x - cx) * scale,
        y: -(atoms[u].y - cy) * scale,
        z: zPucker,
      })
    }

    const queue = [...ringNodes]
    let head = 0
    while (head < queue.length) {
      const u = queue[head++]
      const uPos = pos.get(u)!
      const placedDirs: Vec3[] = []
      const unplacedEdges: Array<{ to: number; order: 1 | 2 | 3 }> = []
      for (const e of adj[u]) {
        const nbPos = pos.get(e.to)
        if (nbPos) {
          placedDirs.push(vSub(nbPos, uPos))
        } else {
          unplacedEdges.push(e)
        }
      }
      if (unplacedEdges.length === 0) continue

      unplacedEdges.sort((a, b) => adj[b.to].length - adj[a.to].length)
      const dirs = getChildVseprDirections(placedDirs, unplacedEdges.length, vsepr[u])
      for (let i = 0; i < unplacedEdges.length; i++) {
        const edge = unplacedEdges[i]
        const len = getBondLen(u, edge.to, edge.order)
        pos.set(edge.to, vAdd(uPos, vScale(dirs[i], len)))
        queue.push(edge.to)
      }
    }
  } else {
    let root = compIndices[0]
    let bestScore = -1
    for (const idx of compIndices) {
      const deg = adj[idx].length
      const heavyBonus = atoms[idx].symbol === 'H' ? 0 : 10
      const score = deg * 100 + heavyBonus
      if (score > bestScore) {
        bestScore = score
        root = idx
      }
    }

    pos.set(root, { x: 0, y: 0, z: 0 })
    const rootEdges = [...adj[root]].sort((a, b) => adj[b.to].length - adj[a.to].length)
    const rootDirs = getRootVseprDirections(vsepr[root])
    const queue: Array<{ idx: number; parent: number; refVec?: Vec3 }> = []

    for (let i = 0; i < rootEdges.length; i++) {
      const edge = rootEdges[i]
      const len = getBondLen(root, edge.to, edge.order)
      const dir = rootDirs[i] ?? { x: 1, y: 0, z: 0 }
      pos.set(edge.to, vScale(dir, len))
      const siblingDir = rootDirs[(i + 1) % rootDirs.length]
      queue.push({ idx: edge.to, parent: root, refVec: siblingDir })
    }

    let head = 0
    while (head < queue.length) {
      const { idx: u, parent, refVec } = queue[head++]
      const uPos = pos.get(u)!
      const pPos = pos.get(parent)!
      const unplacedEdges = adj[u]
        .filter((e) => !pos.has(e.to))
        .sort((a, b) => adj[b.to].length - adj[a.to].length)
      if (unplacedEdges.length === 0) continue

      const parentBond = adj[u].find((e) => e.to === parent)
      const isPeroxideSkew =
        parentBond?.order === 1 &&
        ((atoms[u].symbol === 'O' && atoms[parent].symbol === 'O') ||
          (atoms[u].symbol === 'S' && atoms[parent].symbol === 'S')) &&
        vsepr[u].effectiveLonePairs >= 1 &&
        vsepr[parent].effectiveLonePairs >= 1
      const staggerPhase = isPeroxideSkew ? (111 * Math.PI) / 180 : Math.PI
      const incoming = [vSub(pPos, uPos)]
      const dirs = getChildVseprDirections(
        incoming,
        unplacedEdges.length,
        vsepr[u],
        refVec,
        staggerPhase,
      )

      for (let i = 0; i < unplacedEdges.length; i++) {
        const edge = unplacedEdges[i]
        const len = getBondLen(u, edge.to, edge.order)
        pos.set(edge.to, vAdd(uPos, vScale(dirs[i], len)))
        queue.push({ idx: edge.to, parent: u, refVec: vSub(pPos, uPos) })
      }
    }
  }

  for (const idx of compIndices) {
    if (!pos.has(idx)) {
      pos.set(idx, { x: Math.cos(idx), y: Math.sin(idx), z: 0 })
    }
  }

  // Step 2: Fast, deterministic 3D force-field relaxation
  const localN = compIndices.length
  if (localN <= 2) return pos

  const globalToLocal = new Map<number, number>()
  compIndices.forEach((g, l) => globalToLocal.set(g, l))

  const coords: Vec3[] = compIndices.map((g) => ({ ...pos.get(g)! }))
  const forces: Vec3[] = Array.from({ length: localN }, () => ({ x: 0, y: 0, z: 0 }))

  interface LocalBond {
    a: number
    b: number
    order: 1 | 2 | 3
    r0: number
  }
  const localBonds: LocalBond[] = []
  const bondedPairSet = new Set<number>()
  const oneThreePairSet = new Set<number>()

  for (let la = 0; la < localN; la++) {
    const ga = compIndices[la]
    for (const e of adj[ga]) {
      const lb = globalToLocal.get(e.to)
      if (lb === undefined || lb <= la) continue
      localBonds.push({
        a: la,
        b: lb,
        order: e.order,
        r0: getBondLen(ga, e.to, e.order),
      })
      bondedPairSet.add(la * localN + lb)
      bondedPairSet.add(lb * localN + la)
    }
  }

  interface AngleTerm {
    center: number
    i: number
    j: number
    cosTarget: number
    angleMode: 'single' | 'octahedral' | 'tbp'
  }
  const angleTerms: AngleTerm[] = []
  const planarCenters: Array<{ center: number; nbs: number[] }> = []
  const squarePlanarCenters: Array<{ center: number; nbs: number[] }> = []

  for (let lc = 0; lc < localN; lc++) {
    const gc = compIndices[lc]
    const info = vsepr[gc]
    const nbs = adj[gc]
      .map((e) => globalToLocal.get(e.to))
      .filter((x): x is number => x !== undefined)

    if (nbs.length < 2) continue

    const angleMode: AngleTerm['angleMode'] =
      info.geometryKind === 'octahedral' ||
      info.geometryKind === 'square-planar' ||
      info.geometryKind === 'square-pyramidal' ||
      info.geometryKind === 't-shaped'
        ? 'octahedral'
        : info.geometryKind === 'tbp' || info.geometryKind === 'seesaw'
          ? 'tbp'
          : 'single'

    for (let a = 0; a < nbs.length; a++) {
      for (let b = a + 1; b < nbs.length; b++) {
        const i = nbs[a]
        const j = nbs[b]
        oneThreePairSet.add(i * localN + j)
        oneThreePairSet.add(j * localN + i)
        angleTerms.push({
          center: lc,
          i,
          j,
          cosTarget: Math.cos((info.idealAngleDeg * Math.PI) / 180),
          angleMode,
        })
      }
    }

    if (info.isPlanarSp2 && nbs.length === 3) {
      planarCenters.push({ center: lc, nbs })
    } else if (info.geometryKind === 'square-planar' && nbs.length === 4) {
      squarePlanarCenters.push({ center: lc, nbs })
    }
  }

  const doubleBondPlanes: Array<{
    u: number
    v: number
    uNbs: number[]
    vNbs: number[]
  }> = []
  for (const b of localBonds) {
    const gu = compIndices[b.a]
    const gv = compIndices[b.b]
    const isSp2Double =
      b.order === 2 && vsepr[gu].isPlanarSp2 && vsepr[gv].isPlanarSp2
    const isConjugatedBridge =
      b.order === 1 &&
      ((vsepr[gu].isPlanarSp2 && vsepr[gv].isConjugatedPlanar) ||
        (vsepr[gv].isPlanarSp2 && vsepr[gu].isConjugatedPlanar))
    if (!isSp2Double && !isConjugatedBridge) continue
    const uNbs = adj[gu]
      .map((e) => globalToLocal.get(e.to))
      .filter((x): x is number => x !== undefined && x !== b.b)
    const vNbs = adj[gv]
      .map((e) => globalToLocal.get(e.to))
      .filter((x): x is number => x !== undefined && x !== b.a)
    if (uNbs.length >= 1 && vNbs.length >= 1) {
      doubleBondPlanes.push({ u: b.a, v: b.b, uNbs, vNbs })
    }
  }

  const vdwRadii = compIndices.map((g) => getVdwRadius(atoms[g].symbol))
  const iterations = localN > 50 ? 90 : 150

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = 0; i < localN; i++) {
      forces[i].x = 0
      forces[i].y = 0
      forces[i].z = 0
    }

    // 1. Bond stretching
    for (const b of localBonds) {
      const pa = coords[b.a]
      const pb = coords[b.b]
      const dx = pb.x - pa.x
      const dy = pb.y - pa.y
      const dz = pb.z - pa.z
      const dist = Math.hypot(dx, dy, dz) || 1e-4
      const f = (0.9 * (dist - b.r0)) / dist
      forces[b.a].x += f * dx
      forces[b.a].y += f * dy
      forces[b.a].z += f * dz
      forces[b.b].x -= f * dx
      forces[b.b].y -= f * dy
      forces[b.b].z -= f * dz
    }

    // 2. VSEPR angle bending
    for (const ang of angleTerms) {
      const pc = coords[ang.center]
      const u = vSub(coords[ang.i], pc)
      const v = vSub(coords[ang.j], pc)
      const lu = vLen(u)
      const lv = vLen(v)
      if (lu < 1e-4 || lv < 1e-4) continue
      const uHat = vScale(u, 1 / lu)
      const vHat = vScale(v, 1 / lv)
      const cosCur = Math.max(-1, Math.min(1, vDot(uHat, vHat)))

      let cosTarget = ang.cosTarget
      if (ang.angleMode === 'octahedral') {
        cosTarget = cosCur < -0.5 ? -1 : 0
      } else if (ang.angleMode === 'tbp') {
        if (cosCur < -0.68) cosTarget = -1
        else if (cosCur < -0.22) cosTarget = -0.5
        else cosTarget = 0
      }

      const delta = cosCur - cosTarget
      const k = 0.28
      const dCosDu = vScale(vSub(vHat, vScale(uHat, cosCur)), 1 / lu)
      const dCosDv = vScale(vSub(uHat, vScale(vHat, cosCur)), 1 / lv)
      const fi = vScale(dCosDu, -k * delta)
      const fj = vScale(dCosDv, -k * delta)

      forces[ang.i].x += fi.x
      forces[ang.i].y += fi.y
      forces[ang.i].z += fi.z
      forces[ang.j].x += fj.x
      forces[ang.j].y += fj.y
      forces[ang.j].z += fj.z
      forces[ang.center].x -= fi.x + fj.x
      forces[ang.center].y -= fi.y + fj.y
      forces[ang.center].z -= fi.z + fj.z
    }

    // 3. Planarity for sp² trigonal & square-planar centers
    for (const pl of planarCenters) {
      const pc = coords[pl.center]
      const p0 = coords[pl.nbs[0]]
      const nVec = vCross(vSub(coords[pl.nbs[1]], p0), vSub(coords[pl.nbs[2]], p0))
      const nLen = vLen(nVec)
      if (nLen < 1e-4) continue
      const nHat = vScale(nVec, 1 / nLen)
      const signedDist = vDot(vSub(pc, p0), nHat)
      const f = -0.3 * signedDist
      forces[pl.center].x += f * nHat.x
      forces[pl.center].y += f * nHat.y
      forces[pl.center].z += f * nHat.z
      const share = -f / 3
      for (const nb of pl.nbs) {
        forces[nb].x += share * nHat.x
        forces[nb].y += share * nHat.y
        forces[nb].z += share * nHat.z
      }
    }

    for (const sq of squarePlanarCenters) {
      const pc = coords[sq.center]
      const p0 = coords[sq.nbs[0]]
      let nVec = vCross(vSub(coords[sq.nbs[1]], p0), vSub(coords[sq.nbs[2]], p0))
      if (vLen(nVec) < 1e-4) {
        nVec = vCross(vSub(coords[sq.nbs[2]], p0), vSub(coords[sq.nbs[3]], p0))
      }
      const nLen = vLen(nVec)
      if (nLen < 1e-4) continue
      const nHat = vScale(nVec, 1 / nLen)
      const signedC = vDot(vSub(pc, p0), nHat)
      const fC = -0.35 * signedC
      forces[sq.center].x += fC * nHat.x
      forces[sq.center].y += fC * nHat.y
      forces[sq.center].z += fC * nHat.z
      const signed3 = vDot(vSub(coords[sq.nbs[3]], p0), nHat)
      const f3 = -0.35 * signed3
      forces[sq.nbs[3]].x += f3 * nHat.x
      forces[sq.nbs[3]].y += f3 * nHat.y
      forces[sq.nbs[3]].z += f3 * nHat.z
    }

    // 4. Coplanarity across sp²=sp² double bonds
    for (const db of doubleBondPlanes) {
      const pu = coords[db.u]
      const pv = coords[db.v]
      const axis = vNorm(vSub(pv, pu))
      const nU = vCross(axis, vSub(coords[db.uNbs[0]], pu))
      const nV = vCross(axis, vSub(coords[db.vNbs[0]], pv))
      if (vLen(nU) < 1e-4 || vLen(nV) < 1e-4) continue
      const hU = vNorm(nU)
      let hV = vNorm(nV)
      if (vDot(hU, hV) < 0) hV = vScale(hV, -1)
      const avgNormal = vNorm(vAdd(hU, hV))
      for (const idx of db.uNbs) {
        const d = vDot(vSub(coords[idx], pu), avgNormal)
        forces[idx].x -= 0.16 * d * avgNormal.x
        forces[idx].y -= 0.16 * d * avgNormal.y
        forces[idx].z -= 0.16 * d * avgNormal.z
      }
      for (const idx of db.vNbs) {
        const d = vDot(vSub(coords[idx], pv), avgNormal)
        forces[idx].x -= 0.16 * d * avgNormal.x
        forces[idx].y -= 0.16 * d * avgNormal.y
        forces[idx].z -= 0.16 * d * avgNormal.z
      }
    }

    // 5. Soft steric repulsion for non-bonded atoms
    for (let i = 0; i < localN; i++) {
      for (let j = i + 1; j < localN; j++) {
        const key = i * localN + j
        if (bondedPairSet.has(key) || oneThreePairSet.has(key)) continue
        const dx = coords[j].x - coords[i].x
        const dy = coords[j].y - coords[i].y
        const dz = coords[j].z - coords[i].z
        const distSq = dx * dx + dy * dy + dz * dz
        const minDist = 0.72 * (vdwRadii[i] + vdwRadii[j])
        if (distSq >= minDist * minDist) continue
        const dist = Math.sqrt(distSq) || 0.05
        const push = (0.14 * (minDist - dist)) / dist
        forces[i].x -= push * dx
        forces[i].y -= push * dy
        forces[i].z -= push * dz
        forces[j].x += push * dx
        forces[j].y += push * dy
        forces[j].z += push * dz
      }
    }

    const stepScale = iter < iterations * 0.6 ? 0.32 : 0.18
    const maxStep = 0.09
    for (let i = 0; i < localN; i++) {
      let sx = forces[i].x * stepScale
      let sy = forces[i].y * stepScale
      let sz = forces[i].z * stepScale
      const mag = Math.hypot(sx, sy, sz)
      if (mag > maxStep) {
        const r = maxStep / mag
        sx *= r
        sy *= r
        sz *= r
      }
      coords[i].x += sx
      coords[i].y += sy
      coords[i].z += sz
    }
  }

  for (let i = 0; i < localN; i++) {
    pos.set(compIndices[i], coords[i])
  }
  return pos
}
