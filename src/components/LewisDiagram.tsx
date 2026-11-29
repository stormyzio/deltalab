import { useMemo } from 'react'
import type { LewisAtom, LewisStructure } from '../../shared/chemistry.ts'
import {
  computeBondSegments,
  computeChargeBadgePos,
  computeLonePairBars,
  computePartialChargePos,
  extractComponents,
  formatLewisCharge,
  getLewisAtomColor,
} from '@/lib/lewis-geometry'
import {
  type BondPolarityInfo,
  buildClean2DLewisLayout,
  computeBondPolarities,
  formatPartialCharge,
} from '@/lib/molecule-3d'
import { cn } from '@/lib/utils'

interface LewisDiagramProps {
  structure: LewisStructure
  className?: string
  compact?: boolean
  showBondPolarity?: boolean
  autoLayout2D?: boolean
  ariaLabel?: string
}

export function LewisDiagram({
  structure,
  className,
  compact = false,
  showBondPolarity = false,
  autoLayout2D = false,
  ariaLabel = 'Schéma de Lewis',
}: LewisDiagramProps) {
  const displayStructure = useMemo(
    () => (autoLayout2D ? buildClean2DLewisLayout(structure) : structure),
    [structure, autoLayout2D],
  )

  const layout = useMemo(() => {
    const { atoms, bonds: currentBonds } = displayStructure
    if (atoms.length === 0) {
      return {
        viewBox: '-60 -40 120 80',
        atomById: new Map<string, LewisAtom>(),
        components: [],
        bondPolarityMap: new Map<number, BondPolarityInfo | null>(),
        atomPolarities: [] as ReturnType<typeof computeBondPolarities>['atomPolarities'],
        centroid: { x: 0, y: 0 },
      }
    }

    const atomById = new Map(atoms.map((a) => [a.id, a]))
    const indexById = new Map(atoms.map((a, i) => [a.id, i]))
    const components = extractComponents(displayStructure)

    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    let sumX = 0
    let sumY = 0

    const polarityPad = showBondPolarity ? 13 : 0
    for (const a of atoms) {
      const margin =
        (a.charge !== 0 && a.lonePairs > 0 ? 29 : a.lonePairs > 0 ? 24 : 18) + polarityPad
      minX = Math.min(minX, a.x - margin)
      maxX = Math.max(maxX, a.x + margin)
      minY = Math.min(minY, a.y - margin)
      maxY = Math.max(maxY, a.y + margin)
      sumX += a.x
      sumY += a.y
    }

    const totalCharge =
      displayStructure.totalCharge ?? atoms.reduce((sum, a) => sum + a.charge, 0)
    const hasOuterIonBrackets =
      !displayStructure.ionic && totalCharge !== 0 && atoms.length > 1
    const hasIonicBrackets = Boolean(displayStructure.ionic)

    const padX = hasOuterIonBrackets ? 30 : hasIonicBrackets ? 24 : 16
    const padRightExtra = hasOuterIonBrackets || hasIonicBrackets ? 14 : 6
    const padY = hasOuterIonBrackets ? 18 : 14

    minX -= padX
    maxX += padX + padRightExtra
    minY -= padY
    maxY += padY

    const rawW = maxX - minX
    const rawH = maxY - minY
    const minW = compact ? 124 : 148
    const minH = compact ? 76 : 92

    const w = Math.max(rawW, minW)
    const h = Math.max(rawH, minH)
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2

    const indexedWithOrig: Array<{ origIdx: number; fromIndex: number; toIndex: number }> = []
    currentBonds.forEach((b, origIdx) => {
      const fromIndex = indexById.get(b.from)
      const toIndex = indexById.get(b.to)
      if (fromIndex !== undefined && toIndex !== undefined) {
        indexedWithOrig.push({ origIdx, fromIndex, toIndex })
      }
    })

    const bondPolarityMap = new Map<number, BondPolarityInfo | null>()
    let atomPolarities: ReturnType<typeof computeBondPolarities>['atomPolarities'] = []
    if (showBondPolarity) {
      const res = computeBondPolarities(atoms, indexedWithOrig)
      indexedWithOrig.forEach((entry, i) => {
        bondPolarityMap.set(entry.origIdx, res.bondPolarities[i] ?? null)
      })
      atomPolarities = res.atomPolarities
    }

    return {
      viewBox: `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`,
      atomById,
      components,
      totalCharge,
      hasOuterIonBrackets,
      bondPolarityMap,
      atomPolarities,
      centroid: { x: sumX / atoms.length, y: sumY / atoms.length },
    }
  }, [displayStructure, compact, showBondPolarity])

  const { atoms, bonds } = displayStructure
  if (atoms.length === 0) return null

  return (
    <svg
      viewBox={layout.viewBox}
      role="img"
      aria-label={ariaLabel}
      className={cn('block h-full w-full select-none', className)}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Brackets for ionic compound fragments */}
      {displayStructure.ionic &&
        layout.components.map((comp, idx) => {
          const isPoly = comp.atoms.length > 1
          const hasLonePairs = comp.atoms.some((a) => a.lonePairs > 0)
          if (!isPoly && !hasLonePairs) return null
          const pad = isPoly ? 26 : 21
          const x1 = comp.minX - pad
          const x2 = comp.maxX + pad
          const y1 = comp.minY - pad
          const y2 = comp.maxY + pad
          const tick = 7
          const qText = formatLewisCharge(comp.totalCharge)
          return (
            <g key={`ion-bracket-${idx}`}>
              <path
                d={`M ${x1 + tick} ${y1} H ${x1} V ${y2} H ${x1 + tick}`}
                fill="none"
                stroke="#52525b"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={`M ${x2 - tick} ${y1} H ${x2} V ${y2} H ${x2 - tick}`}
                fill="none"
                stroke="#52525b"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {qText && (
                <text
                  x={x2 + 4}
                  y={y1 + 5}
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="var(--font-sans)"
                  fill={comp.totalCharge > 0 ? '#7dd3fc' : '#fda4af'}
                >
                  {qText}
                </text>
              )}
            </g>
          )
        })}

      {/* Outer brackets for standalone polyatomic ions */}
      {layout.hasOuterIonBrackets &&
        layout.components.length === 1 &&
        (() => {
          const comp = layout.components[0]
          const pad = 31
          const x1 = comp.minX - pad
          const x2 = comp.maxX + pad
          const y1 = comp.minY - pad
          const y2 = comp.maxY + pad
          const tick = 8
          const qText = formatLewisCharge(layout.totalCharge ?? 0)
          return (
            <g>
              <path
                d={`M ${x1 + tick} ${y1} H ${x1} V ${y2} H ${x1 + tick}`}
                fill="none"
                stroke="#52525b"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={`M ${x2 - tick} ${y1} H ${x2} V ${y2} H ${x2 - tick}`}
                fill="none"
                stroke="#52525b"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {qText && (
                <text
                  x={x2 + 5}
                  y={y1 + 6}
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="var(--font-sans)"
                  fill={(layout.totalCharge ?? 0) > 0 ? '#7dd3fc' : '#fda4af'}
                >
                  {qText}
                </text>
              )}
            </g>
          )
        })()}

      {/* Covalent bonds (clipped neatly outside atom labels) */}
      <g>
        {bonds.map((bond, idx) => {
          const a = layout.atomById.get(bond.from)
          const b = layout.atomById.get(bond.to)
          if (!a || !b) return null
          const segments = computeBondSegments(a, b, bond.order)
          return (
            <g key={`b-${bond.from}-${bond.to}-${idx}`}>
              {segments.map((seg, sIdx) => (
                <line
                  key={sIdx}
                  x1={seg.x1}
                  y1={seg.y1}
                  x2={seg.x2}
                  y2={seg.y2}
                  stroke="#d4d4d8"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                />
              ))}
            </g>
          )
        })}
      </g>

      {/* Bond polarization crossed arrows (+->) */}
      {showBondPolarity && (
        <g>
          {bonds.map((bond, idx) => {
            const pol = layout.bondPolarityMap.get(idx)
            if (!pol || !pol.isPolarized) return null
            const pPos = atoms[pol.positiveIndex]
            const pNeg = atoms[pol.negativeIndex]
            if (!pPos || !pNeg) return null

            const dx = pNeg.x - pPos.x
            const dy = pNeg.y - pPos.y
            const dist = Math.hypot(dx, dy)
            if (dist < 12) return null

            const ux = dx / dist
            const uy = dy / dist
            let nx = -uy
            let ny = ux
            const midX = (pPos.x + pNeg.x) / 2
            const midY = (pPos.y + pNeg.y) / 2
            const outX = midX - layout.centroid.x
            const outY = midY - layout.centroid.y
            const dotOut = outX * nx + outY * ny
            if (Math.abs(dotOut) < 0.5) {
              if (ny > 0.1 || (Math.abs(ny) <= 0.1 && nx < 0)) {
                nx = -nx
                ny = -ny
              }
            } else if (dotOut < 0) {
              nx = -nx
              ny = -ny
            }

            const offset = bond.order === 1 ? 8 : bond.order === 2 ? 10.5 : 12.5
            const halfSpan = Math.min(9.5, Math.max(5.5, (dist - 22) * 0.45))
            const cx = midX + nx * offset
            const cy = midY + ny * offset
            const x1 = cx - ux * halfSpan
            const y1 = cy - uy * halfSpan
            const x2 = cx + ux * halfSpan
            const y2 = cy + uy * halfSpan

            const tickDist = 2.6
            const tx = x1 + ux * tickDist
            const ty = y1 + uy * tickDist
            const tickHalf = 2.4

            const headLen = 3.6
            const headSpread = 2.3
            const hx1 = x2 - ux * headLen + nx * headSpread
            const hy1 = y2 - uy * headLen + ny * headSpread
            const hx2 = x2 - ux * headLen - nx * headSpread
            const hy2 = y2 - uy * headLen - ny * headSpread

            return (
              <g key={`pol-${idx}`} stroke="#fbbf24" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" fill="none">
                <line x1={x1} y1={y1} x2={x2} y2={y2} />
                <line
                  x1={tx - nx * tickHalf}
                  y1={ty - ny * tickHalf}
                  x2={tx + nx * tickHalf}
                  y2={ty + ny * tickHalf}
                />
                <path d={`M ${hx1} ${hy1} L ${x2} ${y2} L ${hx2} ${hy2}`} />
              </g>
            )
          })}
        </g>
      )}

      {/* Non-bonding lone pairs (French textbook bar style) */}
      <g>
        {atoms.map((atom) => {
          const bars = computeLonePairBars(atom, atoms, bonds)
          if (bars.length === 0) return null
          return (
            <g key={`lp-${atom.id}`}>
              {bars.map((bar, bIdx) => (
                <line
                  key={bIdx}
                  x1={bar.x1}
                  y1={bar.y1}
                  x2={bar.x2}
                  y2={bar.y2}
                  stroke="#7dd3fc"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ))}
            </g>
          )
        })}
      </g>

      {/* Atom symbols & formal charges */}
      <g>
        {atoms.map((atom, aIdx) => {
          const isMonoatomicInBracket =
            Boolean(displayStructure.ionic) &&
            atom.lonePairs > 0 &&
            !bonds.some((b) => b.from === atom.id || b.to === atom.id)
          const showAtomCharge = atom.charge !== 0 && !isMonoatomicInBracket
          const chargePos = showAtomCharge
            ? computeChargeBadgePos(atom, atoms, bonds)
            : null
          const chargeLabel = showAtomCharge ? formatLewisCharge(atom.charge) : ''
          const partial = showBondPolarity ? layout.atomPolarities[aIdx] : null
          const partialPos = partial
            ? computePartialChargePos(
                atom,
                atoms,
                bonds,
                chargePos,
                partial.count > 1 ? 2 : 0,
              )
            : null

          return (
            <g key={`a-${atom.id}`}>
              <text
                x={atom.x}
                y={atom.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={atom.symbol.length > 1 ? '13.5' : '15'}
                fontWeight="600"
                fontFamily="var(--font-sans)"
                fill={getLewisAtomColor(atom.symbol)}
              >
                {atom.symbol}
              </text>

              {chargePos && chargeLabel && (
                <g>
                  <circle
                    cx={chargePos.x}
                    cy={chargePos.y}
                    r={chargeLabel.length > 1 ? 8 : 6.5}
                    fill="#131317"
                    stroke={atom.charge > 0 ? '#38bdf8' : '#fb7185'}
                    strokeOpacity="0.65"
                    strokeWidth="1"
                  />
                  <text
                    x={chargePos.x}
                    y={chargePos.y + 0.4}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={chargeLabel.length > 1 ? '8.5' : '10'}
                    fontWeight="700"
                    fontFamily="var(--font-sans)"
                    fill={atom.charge > 0 ? '#7dd3fc' : '#fda4af'}
                  >
                    {chargeLabel}
                  </text>
                </g>
              )}

              {partial && partialPos && (
                <text
                  x={partialPos.x}
                  y={partialPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-sans)"
                  fill={partial.sign === '+' ? '#7dd3fc' : '#fda4af'}
                >
                  {formatPartialCharge(partial)}
                </text>
              )}
            </g>
          )
        })}
      </g>
    </svg>
  )
}
