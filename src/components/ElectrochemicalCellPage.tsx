import { memo, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  Compass,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import type {
  CatalogSpeciesRecord,
  FullCatalogResponse,
  RedoxCoupleRecord,
} from '../../shared/chemistry.ts'
import { api } from '@/lib/api'
import { formatFrNumber } from '@/lib/chemistry-ui'
import {
  CELL_PRESETS,
  DEFAULT_ELECTRODE_MASS_G,
  type DischargePoint,
  type HalfCellConfig,
  computeHalfCellPotentialV,
  evaluateCellState,
  getHalfCellVisualMeta,
  stepCellDischarge,
} from '@/lib/electrochemistry'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChemFormula, ChemText, ChemVar, Sub } from '@/components/ui/chem-text'
import { Slider, type SliderScaleStop } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  type CellCameraFocus,
  ElectrochemicalCell3DStage,
} from '@/components/ElectrochemicalCell3DStage'

interface ElectrochemicalCellPageProps {
  catalog: FullCatalogResponse | null
  active?: boolean
}

const CONC_SCALE_STOPS: SliderScaleStop[] = [
  { value: 0.001, position: 0 },
  { value: 0.01, position: 0.28 },
  { value: 0.1, position: 0.56 },
  { value: 1.0, position: 0.85 },
  { value: 2.0, position: 1 },
]

const SPEEDS: Array<1 | 10 | 60 | 300> = [1, 10, 60, 300]

function formatDurationCompact(seconds: number): string {
  if (seconds < 60) return `${formatFrNumber(seconds, 0)} s`
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60)
    const s = Math.round(seconds % 60)
    return `${m} min ${String(s).padStart(2, '0')} s`
  }
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  return `${h} h ${String(m).padStart(2, '0')} min`
}

function formatChargeCompact(coulombs: number): string {
  if (coulombs < 1000) return `${formatFrNumber(coulombs, 1)} C`
  return `${formatFrNumber(coulombs / 1000, 2)} kC`
}

function formatQuotientCompact(q: number): string {
  if (!Number.isFinite(q) || q <= 0) return '—'
  if (q >= 0.01 && q <= 1000) return formatFrNumber(q, 2)
  const exp = Math.floor(Math.log10(q))
  const mant = q / Math.pow(10, exp)
  return `${formatFrNumber(mant, 2)}·10^${exp}`
}

export const ElectrochemicalCellPage = memo(function ElectrochemicalCellPage({
  catalog,
  active = true,
}: ElectrochemicalCellPageProps) {
  const [redoxCouples, setRedoxCouples] = useState<RedoxCoupleRecord[]>([])
  const [selectedPresetId, setSelectedPresetId] = useState<string>(CELL_PRESETS[0].id)

  const [leftConfig, setLeftConfig] = useState<HalfCellConfig>(() => ({
    ...CELL_PRESETS[0].left,
    electrodeMassG: DEFAULT_ELECTRODE_MASS_G,
  }))
  const [rightConfig, setRightConfig] = useState<HalfCellConfig>(() => ({
    ...CELL_PRESETS[0].right,
    electrodeMassG: DEFAULT_ELECTRODE_MASS_G,
  }))

  const [circuitClosed, setCircuitClosed] = useState<boolean>(true)
  const [running, setRunning] = useState<boolean>(false)
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 10 | 60 | 300>(60)
  const [loadResistanceOhm, setLoadResistanceOhm] = useState<number>(15)
  const [temperatureC, setTemperatureC] = useState<number>(25)

  const [showParticles, setShowParticles] = useState<boolean>(true)
  const [showConventionalCurrent, setShowConventionalCurrent] = useState<boolean>(false)
  const [autoRotate, setAutoRotate] = useState<boolean>(false)
  const [cameraFocus, setCameraFocus] = useState<CellCameraFocus>('overview')
  const [resetCamSignal, setResetCamSignal] = useState<number>(0)

  const [totalChargeC, setTotalChargeC] = useState<number>(0)
  const [elapsedTimeS, setElapsedTimeS] = useState<number>(0)
  const [dischargeHistory, setDischargeHistory] = useState<DischargePoint[]>([])

  useEffect(() => {
    let cancelled = false
    api
      .getReactionConstants()
      .then((res) => {
        if (!cancelled) setRedoxCouples(res.redoxCouples)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const speciesMap = useMemo(() => {
    const m = new Map<string, CatalogSpeciesRecord>()
    for (const sp of catalog?.species ?? []) m.set(sp.id, sp)
    return m
  }, [catalog])

  const sortedCouples = useMemo(
    () => [...redoxCouples].sort((a, b) => a.e0V - b.e0V),
    [redoxCouples],
  )

  const coupleById = useMemo(() => {
    const m = new Map<string, RedoxCoupleRecord>()
    for (const c of redoxCouples) m.set(c.id, c)
    return m
  }, [redoxCouples])

  const leftCouple =
    coupleById.get(leftConfig.coupleId) ?? sortedCouples[0] ?? null
  const rightCouple =
    coupleById.get(rightConfig.coupleId) ?? sortedCouples[sortedCouples.length - 1] ?? null

  const cellState = useMemo(() => {
    if (!leftCouple || !rightCouple) return null
    return evaluateCellState(leftCouple, rightCouple, leftConfig, rightConfig, speciesMap, {
      circuitClosed,
      loadResistanceOhm,
      temperatureC,
    })
  }, [
    leftCouple,
    rightCouple,
    leftConfig,
    rightConfig,
    speciesMap,
    circuitClosed,
    loadResistanceOhm,
    temperatureC,
  ])

  const simSnapshotRef = useRef({
    cellState,
    speciesMap,
    loadResistanceOhm,
    temperatureC,
    speedMultiplier,
  })
  useEffect(() => {
    simSnapshotRef.current = {
      cellState,
      speciesMap,
      loadResistanceOhm,
      temperatureC,
      speedMultiplier,
    }
  }, [cellState, speciesMap, loadResistanceOhm, temperatureC, speedMultiplier])

  // Discharge time-stepping loop when Play is active and circuit is closed
  useEffect(() => {
    if (!active || !running || !circuitClosed) return
    const timer = window.setInterval(() => {
      const snap = simSnapshotRef.current
      if (!snap.cellState) return
      if (snap.cellState.isEquilibrium || snap.cellState.depletedReason) {
        setRunning(false)
        return
      }
      const stepDt = 0.25 * snap.speedMultiplier
      const stepped = stepCellDischarge(snap.cellState, snap.speciesMap, stepDt, {
        loadResistanceOhm: snap.loadResistanceOhm,
        temperatureC: snap.temperatureC,
      })

      if (stepped.deltaChargeC <= 1e-6) {
        setRunning(false)
        return
      }

      const nextEval = evaluateCellState(
        snap.cellState.left.couple,
        snap.cellState.right.couple,
        stepped.nextLeftConfig,
        stepped.nextRightConfig,
        snap.speciesMap,
        {
          circuitClosed: true,
          loadResistanceOhm: snap.loadResistanceOhm,
          temperatureC: snap.temperatureC,
        },
      )

      setLeftConfig(stepped.nextLeftConfig)
      setRightConfig(stepped.nextRightConfig)
      setTotalChargeC((prevQ) => {
        const nextQ = prevQ + stepped.deltaChargeC
        setElapsedTimeS((prevT) => {
          const nextT = prevT + stepped.deltaTimeS
          setDischargeHistory((hist) => {
            const base =
              hist.length === 0
                ? [
                    {
                      chargeC: 0,
                      timeS: 0,
                      emfV: snap.cellState!.emfV,
                      currentMa: snap.cellState!.currentA * 1000,
                    },
                  ]
                : hist
            const nextPt: DischargePoint = {
              chargeC: nextQ,
              timeS: nextT,
              emfV: nextEval.emfV,
              currentMa: nextEval.currentA * 1000,
            }
            const combined = [...base, nextPt]
            return combined.length > 240 ? combined.filter((_, i) => i % 2 === 0 || i === combined.length - 1) : combined
          })
          return nextT
        })
        return nextQ
      })

      if (stepped.stopped || nextEval.isEquilibrium || nextEval.depletedReason) {
        setRunning(false)
      }
    }, 240)
    return () => window.clearInterval(timer)
  }, [active, running, circuitClosed])

  const resetDischargeMetrics = () => {
    setRunning(false)
    setTotalChargeC(0)
    setElapsedTimeS(0)
    setDischargeHistory([])
  }

  const applyPreset = (preset: (typeof CELL_PRESETS)[number]) => {
    setSelectedPresetId(preset.id)
    setLeftConfig({ ...preset.left, electrodeMassG: DEFAULT_ELECTRODE_MASS_G })
    setRightConfig({ ...preset.right, electrodeMassG: DEFAULT_ELECTRODE_MASS_G })
    resetDischargeMetrics()
  }

  const handleResetToCurrentCouples = () => {
    setLeftConfig((prev) => ({
      ...prev,
      oxConcMolL:
        CELL_PRESETS.find((p) => p.id === selectedPresetId)?.left.oxConcMolL ?? 1.0,
      redConcMolL:
        CELL_PRESETS.find((p) => p.id === selectedPresetId)?.left.redConcMolL ?? 1.0,
      ph: CELL_PRESETS.find((p) => p.id === selectedPresetId)?.left.ph ?? 7,
      electrodeMassG: DEFAULT_ELECTRODE_MASS_G,
    }))
    setRightConfig((prev) => ({
      ...prev,
      oxConcMolL:
        CELL_PRESETS.find((p) => p.id === selectedPresetId)?.right.oxConcMolL ?? 1.0,
      redConcMolL:
        CELL_PRESETS.find((p) => p.id === selectedPresetId)?.right.redConcMolL ?? 1.0,
      ph: CELL_PRESETS.find((p) => p.id === selectedPresetId)?.right.ph ?? 7,
      electrodeMassG: DEFAULT_ELECTRODE_MASS_G,
    }))
    resetDischargeMetrics()
  }

  const handleSwapHalfCells = () => {
    setLeftConfig(rightConfig)
    setRightConfig(leftConfig)
    resetDischargeMetrics()
  }

  const handleChangeCouple = (side: 'left' | 'right', coupleId: string) => {
    setSelectedPresetId('')
    const nextPatch: HalfCellConfig = {
      coupleId,
      oxConcMolL: 1.0,
      redConcMolL: 1.0,
      ph: coupleId === 'rx_h_h2' || coupleId === 'rx_mno4_mn2' || coupleId === 'rx_cr2o7_cr3' ? 1 : 7,
      electrodeMassG: DEFAULT_ELECTRODE_MASS_G,
    }
    if (side === 'left') setLeftConfig(nextPatch)
    else setRightConfig(nextPatch)
    resetDischargeMetrics()
  }

  const cycleSpeed = () => {
    setSpeedMultiplier((prev) => {
      const idx = SPEEDS.indexOf(prev)
      return SPEEDS[(idx + 1) % SPEEDS.length]
    })
  }

  const displayedPoints = useMemo<DischargePoint[]>(() => {
    if (!cellState) return []
    if (dischargeHistory.length > 0) return dischargeHistory
    return [
      {
        chargeC: 0,
        timeS: 0,
        emfV: cellState.emfV,
        currentMa: cellState.currentA * 1000,
      },
    ]
  }, [cellState, dischargeHistory])

  // Discharge SVG plot geometry
  const W = 310
  const H = 104
  const padL = 30
  const padR = 10
  const padT = 8
  const padB = 18
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const maxQ = Math.max(
    100,
    Math.ceil((displayedPoints[displayedPoints.length - 1]?.chargeC ?? 0) * 1.15 / 50) * 50,
  )
  const maxPlotV = Math.max(
    1.2,
    Math.ceil(
      Math.max(
        cellState?.standardEmfV ?? 1.2,
        ...displayedPoints.map((p) => p.emfV),
      ) * 2,
    ) / 2,
  )
  const xForQ = (q: number) => padL + (Math.min(maxQ, Math.max(0, q)) / maxQ) * plotW
  const yForE = (v: number) => padT + (1 - Math.min(maxPlotV, Math.max(0, v)) / maxPlotV) * plotH
  const curvePointsStr = displayedPoints
    .map((p) => `${xForQ(p.chargeC).toFixed(1)},${yForE(p.emfV).toFixed(1)}`)
    .join(' ')

  if (!cellState || !leftCouple || !rightCouple) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background text-xs text-muted-foreground">
        Chargement des couples redox…
      </div>
    )
  }

  const leftRatio = leftConfig.electrodeMassG / DEFAULT_ELECTRODE_MASS_G
  const rightRatio = rightConfig.electrodeMassG / DEFAULT_ELECTRODE_MASS_G

  const renderHalfCellControls = (
    side: 'left' | 'right',
    label: string,
    cfg: HalfCellConfig,
    couple: RedoxCoupleRecord,
    setCfg: (updater: (prev: HalfCellConfig) => HalfCellConfig) => void,
    evaluated: NonNullable<typeof cellState>['left'],
  ) => {
    const meta = getHalfCellVisualMeta(couple, speciesMap)
    const liveV = computeHalfCellPotentialV(couple, meta, cfg, temperatureC)
    const hasPhTerm =
      couple.hPlus > 0 || couple.oxSpeciesId === 'h3o_plus' || couple.oxSpeciesId === 'h_plus'

    return (
      <section className="space-y-2.5 border-t border-border/60 pt-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-foreground">{label}</span>
          <span className="shrink-0 whitespace-nowrap tabular-nums text-[10.5px]">
            {evaluated.role === 'cathode' && (
              <span className="text-red-400">Cathode (+)</span>
            )}
            {evaluated.role === 'anode' && (
              <span className="text-sky-400">Anode (−)</span>
            )}
            {evaluated.role === 'equilibrium' && (
              <span className="text-muted-foreground">Équilibre</span>
            )}{' '}
            <span className="text-muted-foreground">
              · {liveV >= 0 ? '+' : ''}{formatFrNumber(liveV, 2)} V
            </span>
          </span>
        </div>

        <select
          value={cfg.coupleId}
          onChange={(e) => handleChangeCouple(side, e.target.value)}
          aria-label={label}
          className="h-7 w-full rounded-md border border-border bg-card px-2 text-[11px] text-foreground focus-visible:outline-none"
        >
          {sortedCouples.map((c) => (
            <option key={c.id} value={c.id}>
              {c.coupleLabel} · E° = {c.e0V >= 0 ? '+' : ''}{formatFrNumber(c.e0V, 2)} V
            </option>
          ))}
        </select>

        {meta.oxIsAqueous && (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="text-muted-foreground">
                [<ChemFormula value={couple.oxFormula} />]
              </span>
              <span className="w-[8ch] text-right font-medium tabular-nums text-foreground">
                {formatFrNumber(cfg.oxConcMolL, cfg.oxConcMolL < 0.05 ? 3 : 2)} M
              </span>
            </div>
            <Slider
              min={0.001}
              max={2.0}
              step={0.001}
              scaleStops={CONC_SCALE_STOPS}
              snapPoints={[0.01, 0.1, 1.0]}
              value={cfg.oxConcMolL}
              onChange={(val) => {
                setSelectedPresetId('')
                setCfg((p) => ({ ...p, oxConcMolL: val }))
              }}
              ariaLabel={`Concentration de ${couple.oxFormula}`}
            />
          </div>
        )}

        {meta.redIsAqueous && (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="text-muted-foreground">
                [<ChemFormula value={couple.redFormula} />]
              </span>
              <span className="w-[8ch] text-right font-medium tabular-nums text-foreground">
                {formatFrNumber(cfg.redConcMolL, cfg.redConcMolL < 0.05 ? 3 : 2)} M
              </span>
            </div>
            <Slider
              min={0.001}
              max={2.0}
              step={0.001}
              scaleStops={CONC_SCALE_STOPS}
              snapPoints={[0.01, 0.1, 1.0]}
              value={cfg.redConcMolL}
              onChange={(val) => {
                setSelectedPresetId('')
                setCfg((p) => ({ ...p, redConcMolL: val }))
              }}
              ariaLabel={`Concentration de ${couple.redFormula}`}
            />
          </div>
        )}

        {hasPhTerm && (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span className="text-muted-foreground">pH du compartiment</span>
              <span className="w-[6ch] text-right font-medium tabular-nums text-foreground">
                {formatFrNumber(cfg.ph, 1)}
              </span>
            </div>
            <Slider
              min={0}
              max={14}
              step={0.2}
              snapPoints={[0, 1, 7]}
              value={cfg.ph}
              onChange={(val) => {
                setSelectedPresetId('')
                setCfg((p) => ({ ...p, ph: val }))
              }}
              ariaLabel={`pH de la demi-pile ${side === 'left' ? 'gauche' : 'droite'}`}
            />
          </div>
        )}

        {meta.electrodeKind === 'metal' && (
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>
              Électrode <ChemFormula value={couple.redFormula} state="s" />
            </span>
            <span className="tabular-nums text-zinc-300">
              {formatFrNumber(cfg.electrodeMassG, 2)} g
            </span>
          </div>
        )}
      </section>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background">
      {/* Left configuration sidebar */}
      <aside
        aria-label="Configuration de la pile électrochimique"
        className="flex w-[312px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panel/60 p-3.5 select-none xl:w-[348px]"
      >
        {/* Presets list */}
        <section className="space-y-2 pb-3.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Montages classiques</span>
            <span className="tabular-nums">{CELL_PRESETS.length}</span>
          </div>
          <div className="divide-y divide-border/35">
            {CELL_PRESETS.map((preset) => {
              const isActive = selectedPresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={cn(
                    'flex w-full flex-col rounded px-2 py-1.5 text-left',
                    isActive
                      ? 'bg-accent text-foreground'
                      : 'text-zinc-300 hover:bg-accent/50 hover:text-foreground',
                  )}
                >
                  <span className="text-[11.5px] font-medium leading-tight">
                    {preset.nameFr}
                  </span>
                  <span className="mt-0.5 truncate text-[10px] text-muted-foreground">
                    {preset.subtitleFr}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Swap button header */}
        <div className="flex items-center justify-between border-t border-border/60 pt-2.5 pb-1 text-[10.5px] text-muted-foreground">
          <span>Demi-piles</span>
          <button
            type="button"
            onClick={handleSwapHalfCells}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-300 hover:bg-accent hover:text-foreground"
          >
            <ArrowLeftRight className="h-3 w-3" strokeWidth={1.6} />
            <span>Inverser</span>
          </button>
        </div>

        {renderHalfCellControls(
          'left',
          'Demi-pile gauche',
          leftConfig,
          leftCouple,
          setLeftConfig,
          cellState.left,
        )}

        {renderHalfCellControls(
          'right',
          'Demi-pile droite',
          rightConfig,
          rightCouple,
          setRightConfig,
          cellState.right,
        )}

        {/* Circuit & conditions */}
        <section className="mt-3.5 space-y-2.5 border-t border-border/60 pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-foreground">Circuit fermé</span>
            <Switch
              checked={circuitClosed}
              onCheckedChange={(checked) => {
                setCircuitClosed(checked)
                if (!checked) setRunning(false)
              }}
              ariaLabel="Fermer l’interrupteur du circuit"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-muted-foreground">Résistance de charge R</span>
              <span className="w-[7ch] text-right font-medium tabular-nums text-foreground">
                {Math.round(loadResistanceOhm)} Ω
              </span>
            </div>
            <Slider
              min={1}
              max={100}
              step={1}
              snapPoints={[5, 15, 50]}
              value={loadResistanceOhm}
              onChange={setLoadResistanceOhm}
              ariaLabel="Résistance de charge"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-muted-foreground">Température T</span>
              <span className="w-[6ch] text-right font-medium tabular-nums text-foreground">
                {Math.round(temperatureC)} °C
              </span>
            </div>
            <Slider
              min={5}
              max={80}
              step={1}
              snapPoints={[20, 25, 50]}
              value={temperatureC}
              onChange={setTemperatureC}
              ariaLabel="Température des solutions"
            />
          </div>
        </section>
      </aside>

      {/* Right main 3D stage + telemetry footer */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="relative min-h-[280px] flex-1">
          <ElectrochemicalCell3DStage
            cellState={cellState}
            leftElectrodeRatio={leftRatio}
            rightElectrodeRatio={rightRatio}
            circuitClosed={circuitClosed}
            showParticles={showParticles}
            showConventionalCurrent={showConventionalCurrent}
            cameraFocus={cameraFocus}
            autoRotate={autoRotate}
            resetSignal={resetCamSignal}
            active={active}
          />

          {/* Top-left schematic notation + camera focus bar */}
          <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto rounded-md border border-border/80 bg-panel/90 px-2.5 py-1 text-[11.5px] font-medium text-foreground shadow-md">
              <ChemText value={cellState.conventionalNotation} />
            </div>

            <div className="pointer-events-auto flex items-center gap-0.5 rounded-md border border-border/80 bg-panel/90 p-0.5 shadow-md">
              {(
                [
                  { id: 'overview', label: 'Globale' },
                  { id: 'anode', label: 'Anode (−)' },
                  { id: 'cathode', label: 'Cathode (+)' },
                  { id: 'bridge', label: 'Pont salin' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCameraFocus(tab.id)
                    setResetCamSignal((n) => n + 1)
                  }}
                  className={cn(
                    'rounded px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap',
                    cameraFocus === tab.id
                      ? 'bg-accent text-foreground'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom-left playback & visualization controls */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-1 rounded-md border border-border/80 bg-panel/90 px-1.5 py-1 shadow-md">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={running ? 'secondary' : 'ghost'}
                    size="icon-sm"
                    disabled={!circuitClosed || cellState.isEquilibrium || Boolean(cellState.depletedReason)}
                    onClick={() => setRunning((r) => !r)}
                    aria-label={running ? 'Mettre la décharge en pause' : 'Lancer la décharge'}
                    className="h-6 w-6"
                  >
                    {running ? (
                      <Pause className="h-3.5 w-3.5" strokeWidth={1.7} />
                    ) : (
                      <Play className="h-3.5 w-3.5" strokeWidth={1.7} />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  {running ? 'Pause' : 'Simuler la décharge dans le temps'}
                </TooltipContent>
              </Tooltip>

              <button
                type="button"
                onClick={cycleSpeed}
                title="Accélération temporelle de décharge"
                className="h-6 min-w-[3.4ch] rounded px-1.5 text-[10.5px] font-medium tabular-nums text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                ×{speedMultiplier}
              </button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleResetToCurrentCouples}
                    aria-label="Réinitialiser la pile"
                    className="h-6 w-6"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Réinitialiser électrodes et concentrations</TooltipContent>
              </Tooltip>

              <span className="mx-0.5 h-3.5 w-px bg-border/80" />

              <button
                type="button"
                onClick={() => setShowParticles((v) => !v)}
                className={cn(
                  'h-6 rounded px-2 text-[10.5px] font-medium whitespace-nowrap',
                  showParticles
                    ? 'bg-accent text-foreground'
                    : 'text-muted-foreground hover:bg-accent/50',
                )}
              >
                Flux <ChemVar base="e" sup="−" /> / ions
              </button>

              <button
                type="button"
                onClick={() => setShowConventionalCurrent((v) => !v)}
                className={cn(
                  'h-6 rounded px-2 text-[10.5px] font-medium whitespace-nowrap',
                  showConventionalCurrent
                    ? 'bg-accent text-foreground'
                    : 'text-muted-foreground hover:bg-accent/50',
                )}
              >
                Sens I
              </button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={autoRotate ? 'secondary' : 'ghost'}
                    size="icon-sm"
                    onClick={() => setAutoRotate((v) => !v)}
                    aria-label="Rotation automatique"
                    className="h-6 w-6"
                  >
                    <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Rotation automatique</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => {
                      setCameraFocus('overview')
                      setResetCamSignal((n) => n + 1)
                    }}
                    aria-label="Recentrer la caméra"
                    className="h-6 w-6"
                  >
                    <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Recentrer la vue</TooltipContent>
              </Tooltip>
            </div>

            {showParticles && circuitClosed && !cellState.isEquilibrium && (
              <div className="pointer-events-none flex items-center gap-3 rounded-md bg-panel/80 px-2.5 py-1 text-[10.5px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  <ChemVar base="e" sup="−" />
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  <ChemFormula value="K⁺" /> → cathode
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                  <ChemFormula value="NO₃⁻" /> → anode
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Telemetry, Redox Equations & E(Q) Discharge Curve */}
        <div className="shrink-0 border-t border-border bg-panel/80 px-4 py-3 select-none">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:divide-x lg:divide-border/60">
            {/* Col 1: Telemetry & Nernst */}
            <div className="space-y-2 lg:pr-4">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div>
                  <p className="text-[10px] text-muted-foreground">f.é.m. E</p>
                  <p className="mt-0.5 text-xs font-semibold tabular-nums text-foreground">
                    {formatFrNumber(cellState.emfV, 2)} V
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">E°</p>
                  <p className="mt-0.5 text-xs font-medium tabular-nums text-zinc-300">
                    {formatFrNumber(cellState.standardEmfV, 2)} V
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Intensité I</p>
                  <p className="mt-0.5 text-xs font-medium tabular-nums text-foreground">
                    {circuitClosed ? `${formatFrNumber(cellState.currentA * 1000, 1)} mA` : '0 mA'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Charge Q</p>
                  <p className="mt-0.5 text-xs font-medium tabular-nums text-zinc-200">
                    {formatChargeCompact(totalChargeC)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-1.5 text-[10.5px] text-muted-foreground tabular-nums">
                <span>
                  <ChemVar base="Q" sub="r" /> = {formatQuotientCompact(cellState.reactionQuotient)} · log K ={' '}
                  {formatFrNumber(cellState.equilibriumConstantLog10, 1)}
                </span>
                <span>Durée : {formatDurationCompact(elapsedTimeS)}</span>
              </div>

              {cellState.depletedReason && (
                <p className="text-[10.5px] text-amber-300">{cellState.depletedReason}</p>
              )}
            </div>

            {/* Col 2: Redox Half-Equations & Balanced Overall Equation */}
            <div className="space-y-1.5 text-[11px] lg:px-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="shrink-0 text-[10px] text-sky-400">
                  Anode (−) · Ox.
                </span>
                <span className="truncate font-medium text-zinc-200">
                  <ChemText value={cellState.anodeHalfEquation} />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="shrink-0 text-[10px] text-red-400">
                  Cathode (+) · Réd.
                </span>
                <span className="truncate font-medium text-zinc-200">
                  <ChemText value={cellState.cathodeHalfEquation} />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 border-t border-border/50 pt-1.5">
                <span className="shrink-0 text-[10px] font-medium text-muted-foreground">
                  Bilan ({cellState.nTotalElectrons}{' '}
                  <ChemVar base="e" sup="−" />)
                </span>
                <span className="truncate font-medium text-foreground">
                  <ChemText value={cellState.overallEquation} />
                </span>
              </div>
              {(cellState.anode.meta.electrodeKind === 'metal' ||
                cellState.cathode.meta.electrodeKind === 'metal') && (
                <div className="flex items-center justify-between text-[10px] tabular-nums text-muted-foreground">
                  <span>
                    {cellState.anode.meta.electrodeKind === 'metal' && (
                      <>
                        Δm<Sub>an</Sub> ={' '}
                        {formatFrNumber(
                          cellState.anode.config.electrodeMassG - DEFAULT_ELECTRODE_MASS_G,
                          2,
                        )}{' '}
                        g
                      </>
                    )}
                  </span>
                  <span>
                    {cellState.cathode.meta.electrodeKind === 'metal' && (
                      <>
                        Δm<Sub>cat</Sub> = +
                        {formatFrNumber(
                          cellState.cathode.config.electrodeMassG - DEFAULT_ELECTRODE_MASS_G,
                          2,
                        )}{' '}
                        g
                      </>
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* Col 3: Live Discharge Curve E(Q) */}
            <div className="lg:pl-4">
              <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
                <span>Courbe de décharge E(Q)</span>
                <span className="tabular-nums">
                  P = {formatFrNumber(cellState.powerW * 1000, 1)} mW
                </span>
              </div>
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="h-[88px] w-full overflow-visible"
                role="img"
                aria-label="Courbe tension E en fonction de la charge débitée Q"
              >
                {/* Reference E° dashed line */}
                {cellState.standardEmfV >= 0 && cellState.standardEmfV <= maxPlotV && (
                  <g>
                    <line
                      x1={padL}
                      y1={yForE(cellState.standardEmfV)}
                      x2={W - padR}
                      y2={yForE(cellState.standardEmfV)}
                      stroke="#3f3f46"
                      strokeDasharray="3 3"
                      strokeWidth="0.9"
                    />
                    <text
                      x={W - padR}
                      y={Math.max(padT + 8, yForE(cellState.standardEmfV) - 2)}
                      textAnchor="end"
                      fill="#71717a"
                      fontSize="8"
                      fontFamily="var(--font-sans)"
                    >
                      E° = {formatFrNumber(cellState.standardEmfV, 2)} V
                    </text>
                  </g>
                )}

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

                {[0, maxPlotV / 2, maxPlotV].map((v) => (
                  <text
                    key={v}
                    x={padL - 4}
                    y={yForE(v) + 3}
                    textAnchor="end"
                    fill="#71717a"
                    fontSize="8"
                    fontFamily="var(--font-sans)"
                  >
                    {formatFrNumber(v, 1)}
                  </text>
                ))}

                {[0, Math.round(maxQ / 2), maxQ].map((q) => (
                  <text
                    key={q}
                    x={xForQ(q)}
                    y={H - 4}
                    textAnchor="middle"
                    fill="#71717a"
                    fontSize="8"
                    fontFamily="var(--font-sans)"
                  >
                    {q} C
                  </text>
                ))}

                {displayedPoints.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#e4e4e7"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={curvePointsStr}
                  />
                )}

                {displayedPoints.length > 0 && (
                  <circle
                    cx={xForQ(displayedPoints[displayedPoints.length - 1].chargeC)}
                    cy={yForE(displayedPoints[displayedPoints.length - 1].emfV)}
                    r="3.2"
                    fill="#fafafa"
                    stroke="#09090b"
                    strokeWidth="1"
                  />
                )}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})
