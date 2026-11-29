import { useId, useMemo } from 'react'
import { Pause, Play, Plus, RotateCcw, X } from 'lucide-react'
import type {
  CanvasFlaskNode,
  CatalogSpeciesRecord,
} from '../../../shared/chemistry.ts'
import { formatFrNumber } from '@/lib/chemistry-ui'
import {
  type DistillationSessionState,
  getDistillableComponents,
} from '@/lib/distillation-engine'
import { Button } from '@/components/ui/button'
import { ChemFormula } from '@/components/ui/chem-text'
import { DualSwitch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface DistillationDrawerProps {
  session: DistillationSessionState
  sources: CanvasFlaskNode[]
  receivers: CanvasFlaskNode[]
  source: CanvasFlaskNode | null
  receiver: CanvasFlaskNode | null
  speciesMap: Map<string, CatalogSpeciesRecord>
  onChangePair: (sourceId: string, receiverId: string) => void
  onStepMl: (volumeMl: number) => void
  onToggleRunning: () => void
  onCycleSpeed: () => void
  onSetMode: (mode: 'simple' | 'fractional') => void
  onSwapReceiver: () => void
  onResetSession: () => void
  onClose: () => void
}

export function DistillationDrawer({
  session,
  sources,
  receivers,
  source,
  receiver,
  speciesMap,
  onChangePair,
  onStepMl,
  onToggleRunning,
  onCycleSpeed,
  onSetMode,
  onSwapReceiver,
  onResetSession,
  onClose,
}: DistillationDrawerProps) {
  const clipPotId = useId()
  const clipRecvId = useId()

  const latestPoint =
    session.points.length > 0 ? session.points[session.points.length - 1] : null

  const components = useMemo(
    () => (source ? getDistillableComponents(source, speciesMap) : []),
    [source, speciesMap],
  )
  const sourceRemainingMl = useMemo(
    () => components.reduce((acc, c) => acc + c.volumeMl, 0),
    [components],
  )
  const receiverFreeMl = receiver
    ? Math.max(0, receiver.vessel.capacityMl - receiver.solution.totalVolumeMl)
    : 0
  const cannotStep =
    !source || !receiver || sourceRemainingMl < 0.85 || receiverFreeMl < 0.1

  const potFillRatio = source
    ? Math.max(0, Math.min(1, source.solution.totalVolumeMl / Math.max(1, source.vessel.capacityMl)))
    : 0
  const recvFillRatio = receiver
    ? Math.max(0, Math.min(1, receiver.solution.totalVolumeMl / Math.max(1, receiver.vessel.capacityMl)))
    : 0

  // Chart geometry
  const W = 388
  const H = 148
  const padL = 34
  const padR = 14
  const padT = 12
  const padB = 22
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const maxV = Math.max(
    25,
    Math.ceil(Math.max(session.totalDistilledMl + 5, session.initialVolatileMl) / 10) * 10,
  )

  const { minT, maxT } = useMemo(() => {
    const temps = session.points.map((p) => p.headTempC)
    for (const c of components) temps.push(c.boilingPointC)
    const lo = temps.length > 0 ? Math.min(...temps) : 30
    const hi = temps.length > 0 ? Math.max(...temps) : 105
    return {
      minT: Math.max(20, Math.floor((lo - 8) / 10) * 10),
      maxT: Math.min(220, Math.ceil((hi + 10) / 10) * 10),
    }
  }, [session.points, components])

  const tSpan = Math.max(20, maxT - minT)
  const xForV = (v: number) =>
    padL + (Math.min(maxV, Math.max(0, v)) / maxV) * plotW
  const yForT = (t: number) =>
    padT + (1 - Math.min(1, Math.max(0, (t - minT) / tSpan))) * plotH

  const polyline =
    session.points.length === 0
      ? ''
      : session.points
          .map(
            (p) =>
              `${xForV(p.distillateVolumeMl).toFixed(1)},${yForT(p.headTempC).toFixed(1)}`,
          )
          .join(' ')

  const tTicks = useMemo(() => {
    const mid = Math.round((minT + maxT) / 2)
    return [minT, mid, maxT]
  }, [minT, maxT])

  const vTicks = useMemo(() => {
    const step = maxV <= 40 ? 10 : maxV <= 100 ? 25 : 50
    const arr: number[] = []
    for (let v = 0; v <= maxV + 0.1; v += step) arr.push(v)
    return arr
  }, [maxV])

  return (
    <section
      aria-label="Montage de distillation"
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto absolute bottom-3 right-3 z-20 flex w-[432px] max-w-[calc(100%-1.5rem)] flex-col rounded-xl border border-border bg-panel/95 shadow-2xl select-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="truncate text-xs font-medium text-foreground">
            Distillation
          </span>
          <span className="inline-block min-w-[74px] shrink-0 whitespace-nowrap text-[10.5px] tabular-nums text-muted-foreground">
            T = {latestPoint ? formatFrNumber(latestPoint.headTempC, 1) : '—'} °C
          </span>
          <span className="inline-block min-w-[72px] shrink-0 whitespace-nowrap text-[10.5px] tabular-nums text-muted-foreground">
            V = {formatFrNumber(session.totalDistilledMl, 1)} mL
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onResetSession}
                aria-label="Réinitialiser la distillation"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Réinitialiser la distillation</TooltipContent>
          </Tooltip>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Fermer le montage de distillation"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Button>
        </div>
      </div>

      {/* Pair selector + Fraction swap */}
      <div className="flex items-center justify-between gap-1.5 border-b border-border/60 px-3 py-1.5">
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-1.5">
          <select
            value={session.sourceId}
            onChange={(e) => onChangePair(e.target.value, session.receiverId)}
            aria-label="Ballon à distiller"
            className="h-6 min-w-0 rounded border border-border bg-card px-1.5 text-[10.5px] text-foreground focus-visible:outline-none"
          >
            {(sources.length > 0 ? sources : source ? [source] : []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.customLabel || s.solution.labelFr || s.vessel.nameFr}
              </option>
            ))}
          </select>
          <select
            value={session.receiverId}
            onChange={(e) => onChangePair(session.sourceId, e.target.value)}
            aria-label="Récipient de recette"
            className="h-6 min-w-0 rounded border border-border bg-card px-1.5 text-[10.5px] text-foreground focus-visible:outline-none"
          >
            {(receivers.length > 0 ? receivers : receiver ? [receiver] : []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.customLabel || r.vessel.nameFr}
              </option>
            ))}
          </select>
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              onClick={onSwapReceiver}
              className="h-6 shrink-0 gap-1 px-2 text-[10.5px] font-medium text-zinc-200 hover:bg-accent"
            >
              <Plus className="h-3 w-3" strokeWidth={1.7} />
              <span>Fraction {session.fractionIndex + 1}</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            Placer un nouvel erlenmeyer vide pour recueillir la fraction suivante
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-border/60 px-3 py-2">
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={session.running ? 'secondary' : 'ghost'}
                size="icon-sm"
                disabled={cannotStep && !session.running}
                onClick={onToggleRunning}
                aria-label={session.running ? 'Couper le chauffage' : 'Lancer la distillation'}
                className="h-7 w-7"
              >
                {session.running ? (
                  <Pause className="h-3.5 w-3.5" strokeWidth={1.8} />
                ) : (
                  <Play className="h-3.5 w-3.5" strokeWidth={1.8} />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {session.running ? 'Mettre en pause' : 'Chauffer & distiller'}
            </TooltipContent>
          </Tooltip>

          <button
            type="button"
            onClick={onCycleSpeed}
            title="Changer la cadence de distillation"
            className="h-6 shrink-0 whitespace-nowrap rounded px-1.5 text-[10px] tabular-nums text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            ×{session.speedMultiplier}
          </button>

          <DualSwitch
            leftLabel="Simple"
            rightLabel="Vigreux"
            checked={session.mode === 'fractional'}
            onCheckedChange={(isFrac) => onSetMode(isFrac ? 'fractional' : 'simple')}
            ariaLabel="Type de montage de distillation"
            className="ml-1"
          />
        </div>

        <div className="flex items-center gap-0.5">
          {[1, 5, 10].map((step) => (
            <button
              key={step}
              type="button"
              disabled={cannotStep}
              onClick={() => onStepMl(step)}
              className="h-6 shrink-0 whitespace-nowrap rounded px-1.5 text-[10.5px] tabular-nums text-zinc-200 hover:bg-accent disabled:opacity-40"
            >
              +{step}
            </button>
          ))}
          <span className="ml-0.5 text-[10px] text-muted-foreground">mL</span>
        </div>
      </div>

      {/* Live readout strip */}
      <dl className="grid grid-cols-3 divide-x divide-border/60 border-b border-border/60 py-1.5 text-center">
        <div className="min-w-0 px-1.5">
          <dt className="text-[9.5px] text-muted-foreground">Tête de colonne</dt>
          <dd className="text-xs font-medium tabular-nums text-foreground">
            {latestPoint ? `${formatFrNumber(latestPoint.headTempC, 1)} °C` : '—'}
          </dd>
        </div>
        <div className="min-w-0 px-1.5">
          <dt className="text-[9.5px] text-muted-foreground">Distillat</dt>
          <dd className="truncate text-xs font-medium tabular-nums text-foreground">
            {latestPoint ? (
              <>
                <ChemFormula value={latestPoint.dominantFormula} /> ·{' '}
                {Math.round(latestPoint.dominantShare * 100)} %
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div className="min-w-0 px-1.5">
          <dt className="text-[9.5px] text-muted-foreground">Ballon restant</dt>
          <dd className="text-xs font-medium tabular-nums text-zinc-300">
            {formatFrNumber(sourceRemainingMl, 1)} mL
            {latestPoint ? ` · ${Math.round(latestPoint.potTempC)} °C` : ''}
          </dd>
        </div>
      </dl>

      {/* Compact SVG Distillation Apparatus Schematic */}
      <div className="border-b border-border/60 px-3 py-1.5">
        <svg
          viewBox="0 0 400 76"
          className="h-[68px] w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipPotId}>
              <circle cx="52" cy="48" r="16.5" />
            </clipPath>
            <clipPath id={clipRecvId}>
              <path d="M332 41 L322 65 Q321 68 325 68 H355 Q359 68 358 65 L348 41 Z" />
            </clipPath>
          </defs>

          {/* Heating mantle */}
          <path
            d="M32 61 Q52 72 72 61"
            fill="none"
            stroke={session.running ? '#f97316' : '#52525b'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect
            x="28"
            y="65"
            width="48"
            height="4"
            rx="1.5"
            fill="#27272a"
            stroke="#52525b"
            strokeWidth="0.9"
          />

          {/* Pot liquid fill */}
          {potFillRatio > 0 && (
            <g clipPath={`url(#${clipPotId})`}>
              <rect
                x="34"
                y={65 - Math.max(4, 30 * potFillRatio)}
                width="36"
                height="34"
                fill={source?.solution.liquidColorHex ?? '#bae6fd'}
                fillOpacity={Math.max(0.28, source?.solution.liquidOpacity ?? 0.3)}
              />
            </g>
          )}

          {/* Round-bottom flask + column */}
          <path
            d="M47 12 V32.2 A18 18 0 1 0 57 32.2 V12"
            fill="none"
            stroke="#a1a1aa"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Vigreux indentations when fractional */}
          {session.mode === 'fractional' && (
            <path
              d="M47.5 18 L51 20 L47.5 22 M56.5 20 L53 22 L56.5 24 M47.5 24 L51 26 L47.5 28"
              fill="none"
              stroke="#71717a"
              strokeWidth="0.95"
              strokeLinecap="round"
            />
          )}

          {/* Thermometer at column head */}
          <line
            x1="52"
            y1="3"
            x2="52"
            y2="16"
            stroke="#e4e4e7"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle
            cx="52"
            cy="16.5"
            r="2"
            fill={session.running ? '#f97316' : '#d4d4d8'}
          />
          <text
            x="62"
            y="10"
            fill="#d4d4d8"
            fontSize="8.5"
            fontFamily="var(--font-sans)"
          >
            {latestPoint ? `${formatFrNumber(latestPoint.headTempC, 1)} °C` : ''}
          </text>

          {/* Vapor / Liebig condenser tube */}
          <line
            x1="57"
            y1="15"
            x2="332"
            y2="37"
            stroke="#a1a1aa"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          {/* Cooling jacket */}
          <path
            d="M112 15 L286 29 L285 37 L111 23 Z"
            fill="#38bdf8"
            fillOpacity="0.08"
            stroke="#38bdf8"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          {/* Cooling water arrows (in bottom-right, out top-left) */}
          <line x1="278" y1="37" x2="278" y2="44" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="1" />
          <line x1="120" y1="15" x2="120" y2="8" stroke="#38bdf8" strokeOpacity="0.6" strokeWidth="1" />

          {/* Dripping distillate droplet */}
          {session.running && (
            <circle
              cx="340"
              cy="44"
              r="1.9"
              fill="#bae6fd"
              className="animate-dl-drip"
            />
          )}

          {/* Receiver Erlenmeyer fill */}
          {recvFillRatio > 0 && (
            <g clipPath={`url(#${clipRecvId})`}>
              <rect
                x="320"
                y={68 - Math.max(3, 24 * recvFillRatio)}
                width="42"
                height="28"
                fill={receiver?.solution.liquidColorHex ?? '#bae6fd'}
                fillOpacity={Math.max(0.32, receiver?.solution.liquidOpacity ?? 0.35)}
              />
            </g>
          )}

          {/* Receiver Erlenmeyer outline */}
          <path
            d="M335 35 V41 L322 65 Q321 68 325 68 H355 Q359 68 358 65 L345 41 V35"
            fill="none"
            stroke="#a1a1aa"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <text
            x="340"
            y="63"
            textAnchor="middle"
            fill="#a1a1aa"
            fontSize="8"
            fontFamily="var(--font-sans)"
          >
            F{session.fractionIndex}
          </text>
        </svg>
      </div>

      {/* Temperature Plot T_head(V) */}
      <div className="px-2.5 pb-2.5 pt-1.5">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-[144px] w-full overflow-visible"
          role="img"
          aria-label="Courbe de distillation : température en tête de colonne selon le volume distillé"
        >
          {/* Horizontal boiling-point reference bands */}
          {components.map((c) => {
            const y = yForT(c.boilingPointC)
            return (
              <g key={c.speciesId}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="#3f3f46"
                  strokeDasharray="3 3"
                  strokeWidth="0.85"
                />
                <text
                  x={W - padR}
                  y={y - 2.5}
                  textAnchor="end"
                  fill="#71717a"
                  fontSize="8.5"
                  fontFamily="var(--font-sans)"
                >
                  {Math.round(c.boilingPointC)} °C · {c.displayFormula}
                </text>
              </g>
            )
          })}

          {/* Temperature Y-axis ticks */}
          {tTicks.map((val) => {
            const y = yForT(val)
            return (
              <g key={val}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="#27272a"
                  strokeWidth="0.7"
                />
                <text
                  x={padL - 5}
                  y={y + 3}
                  textAnchor="end"
                  fill="#71717a"
                  fontSize="8.5"
                  fontFamily="var(--font-sans)"
                >
                  {val}°
                </text>
              </g>
            )
          })}

          {/* Fraction split vertical markers */}
          {session.fractionSplitsMl.map((splitV, idx) => {
            const x = xForV(splitV)
            return (
              <g key={`${splitV}-${idx}`}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  stroke="#52525b"
                  strokeDasharray="2 2"
                  strokeWidth="0.9"
                />
                <text
                  x={x + 2}
                  y={padT + 8}
                  fill="#a1a1aa"
                  fontSize="8"
                  fontFamily="var(--font-sans)"
                >
                  F{idx + 2}
                </text>
              </g>
            )
          })}

          {/* Axes */}
          <line
            x1={padL}
            y1={padT}
            x2={padL}
            y2={padT + plotH}
            stroke="#52525b"
            strokeWidth="1"
          />
          <line
            x1={padL}
            y1={padT + plotH}
            x2={W - padR}
            y2={padT + plotH}
            stroke="#52525b"
            strokeWidth="1"
          />

          {/* Volume X-axis ticks */}
          {vTicks.map((v) => {
            const x = xForV(v)
            return (
              <g key={v}>
                <line
                  x1={x}
                  y1={padT + plotH}
                  x2={x}
                  y2={padT + plotH + 3}
                  stroke="#52525b"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={H - 5}
                  textAnchor="middle"
                  fill="#71717a"
                  fontSize="8.5"
                  fontFamily="var(--font-sans)"
                >
                  {v}
                </text>
              </g>
            )
          })}
          <text
            x={W - padR}
            y={H - 5}
            textAnchor="end"
            fill="#71717a"
            fontSize="8.5"
            fontFamily="var(--font-sans)"
          >
            mL
          </text>

          {/* Curve */}
          {polyline && (
            <polyline
              fill="none"
              stroke="#e4e4e7"
              strokeWidth="1.8"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyline}
            />
          )}

          {/* Live point */}
          {latestPoint && (
            <circle
              cx={xForV(latestPoint.distillateVolumeMl)}
              cy={yForT(latestPoint.headTempC)}
              r="3.2"
              fill="#fafafa"
              stroke="#09090b"
              strokeWidth="1"
            />
          )}
        </svg>
      </div>
    </section>
  )
}
