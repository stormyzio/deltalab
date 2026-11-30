import { memo, useEffect, useMemo, useState } from 'react'
import { Compass, Pause, Play, RefreshCw, RotateCcw } from 'lucide-react'
import type { FullCatalogResponse } from '../../shared/chemistry.ts'
import { formatFrNumber } from '@/lib/chemistry-ui'
import {
  COHESION_SOLIDS,
  COHESION_SOLID_BY_ID,
  type SolidCohesionSpec,
  type SolventId,
  canDissolveInSolvent,
  computeDissolutionMetrics,
  getDissolutionStageInfo,
} from '@/lib/solid-cohesion'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChemFormula, ChemText, ChemVar, Sub } from '@/components/ui/chem-text'
import { Slider } from '@/components/ui/slider'
import { DualSwitch, Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Cohesion3DStage,
  type CohesionCameraFocus,
} from '@/components/Cohesion3DStage'

export interface CohesionJumpRequest {
  solidId: string
  mode?: 'cohesion' | 'dissolution'
  nonce: number
}

interface CohesionPageProps {
  catalog: FullCatalogResponse | null
  jumpTarget?: CohesionJumpRequest | null
  active?: boolean
}

type SolidFilter = 'all' | 'ionic' | 'molecular'

export const CohesionPage = memo(function CohesionPage({
  catalog: _catalog,
  jumpTarget = null,
  active = true,
}: CohesionPageProps) {
  void _catalog
  const [filter, setFilter] = useState<SolidFilter>('all')
  const [selectedId, setSelectedId] = useState<string>('nacl')
  const [viewMode, setViewMode] = useState<'cohesion' | 'dissolution'>('cohesion')
  const [solventId, setSolventId] = useState<SolventId>('water')

  const [shearAmount, setShearAmount] = useState<number>(0)
  const [temperatureC, setTemperatureC] = useState<number>(20)
  const [showInteractions, setShowInteractions] = useState<boolean>(true)

  const [dissolutionProgress, setDissolutionProgress] = useState<number>(0.52)
  const [dissolutionPlaying, setDissolutionPlaying] = useState<boolean>(false)
  const [cameraFocus, setCameraFocus] = useState<CohesionCameraFocus>('overview')
  const [autoRotate, setAutoRotate] = useState<boolean>(false)
  const [resetSignal, setResetSignal] = useState<number>(0)

  // Concentration calculator state
  const [massG, setMassG] = useState<number>(11.1)
  const [volumeMl, setVolumeMl] = useState<number>(100)

  const [appliedJumpNonce, setAppliedJumpNonce] = useState<number>(
    () => jumpTarget?.nonce ?? 0,
  )

  if (jumpTarget && jumpTarget.nonce !== appliedJumpNonce) {
    setAppliedJumpNonce(jumpTarget.nonce)
    if (COHESION_SOLID_BY_ID.has(jumpTarget.solidId)) {
      setSelectedId(jumpTarget.solidId)
    }
    if (jumpTarget.mode) {
      setViewMode(jumpTarget.mode)
    }
    setShearAmount(0)
    setDissolutionPlaying(false)
    if (jumpTarget.mode === 'dissolution') {
      setDissolutionProgress(0.52)
    }
    setResetSignal((n) => n + 1)
  }

  const solid: SolidCohesionSpec =
    COHESION_SOLID_BY_ID.get(selectedId) ?? COHESION_SOLIDS[0]

  const filteredSolids = useMemo(() => {
    if (filter === 'all') return COHESION_SOLIDS
    return COHESION_SOLIDS.filter((s) => s.solidClass === filter)
  }, [filter])

  const solventVerdict = useMemo(
    () => canDissolveInSolvent(solid, solventId),
    [solid, solventId],
  )

  const dissolutionMetrics = useMemo(
    () => computeDissolutionMetrics(solid, solventId, massG, volumeMl),
    [solid, solventId, massG, volumeMl],
  )

  const stageInfo = useMemo(
    () =>
      getDissolutionStageInfo(
        dissolutionProgress,
        solventVerdict.dissolves,
        solid.solidClass,
        solventId,
      ),
    [dissolutionProgress, solventVerdict.dissolves, solid.solidClass, solventId],
  )

  useEffect(() => {
    if (!active || viewMode !== 'dissolution' || !dissolutionPlaying) return
    const timer = window.setInterval(() => {
      setDissolutionProgress((prev) => {
        if (prev >= 1) {
          setDissolutionPlaying(false)
          return 1
        }
        const next = Math.min(1, prev + 0.014)
        if (next >= 1) setDissolutionPlaying(false)
        return next
      })
    }, 60)
    return () => window.clearInterval(timer)
  }, [active, viewMode, dissolutionPlaying])

  const selectSolid = (item: SolidCohesionSpec) => {
    setSelectedId(item.id)
    setShearAmount(0)
    setTemperatureC(Math.round(Math.max(-120, Math.min(250, item.meltingPointC - 35))))
    setDissolutionPlaying(false)
    setResetSignal((n) => n + 1)
  }

  // Dynamic temperature bounds for molecular agitation slider
  const tempMin = Math.round(Math.min(-120, solid.meltingPointC - 80))
  const tempMax = Math.round(Math.max(220, solid.meltingPointC + 70))

  const activeTierKey =
    solid.dominantInteraction === 'van_der_waals'
      ? 'vdw'
      : solid.dominantInteraction === 'hydrogen_bond'
        ? 'hbond'
        : 'ionic'

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background">
      {/* Left solid selector & simulation controls */}
      <aside
        aria-label="Solides ioniques et moléculaires"
        className="flex w-[312px] shrink-0 flex-col overflow-y-auto border-r border-border bg-panel/60 p-3.5 select-none xl:w-[348px]"
      >
        <section className="space-y-2 pb-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Solides modèles</span>
            <span className="tabular-nums">{filteredSolids.length}</span>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-md border border-border/70 bg-card/60 p-0.5 text-[11px]">
            {(
              [
                { id: 'all', label: 'Tous' },
                { id: 'ionic', label: 'Ioniques' },
                { id: 'molecular', label: 'Moléculaires' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={cn(
                  'rounded px-2 py-1 font-medium',
                  filter === t.id
                    ? 'bg-accent text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="max-h-[260px] divide-y divide-border/35 overflow-y-auto pr-0.5">
            {filteredSolids.map((item) => {
              const isSel = item.id === solid.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSolid(item)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left',
                    isSel
                      ? 'bg-accent text-foreground'
                      : 'text-zinc-300 hover:bg-accent/50 hover:text-foreground',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full border border-white/15"
                      style={{ backgroundColor: item.solidColorHex }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-medium leading-tight">
                        {item.nameFr}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                        <ChemFormula value={item.displayFormula} /> ·{' '}
                        {item.solidClass === 'ionic' ? 'Ionique' : 'Moléculaire'}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                    {formatFrNumber(item.meltingPointC, 0)} °C
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Active simulation controls */}
        {viewMode === 'cohesion' ? (
          <section className="space-y-3 border-t border-border/60 pt-3.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-foreground">
              <span>
                {solid.solidClass === 'ionic'
                  ? 'Cisaillement mécanique'
                  : 'Agitation thermique'}
              </span>
              {solid.solidClass === 'ionic' ? (
                <span className="tabular-nums text-[10.5px] text-muted-foreground">
                  {Math.round(shearAmount * 100)} %
                </span>
              ) : (
                <span className="tabular-nums text-[10.5px] text-muted-foreground">
                  {Math.round(temperatureC)} °C (T<Sub>f</Sub> = {formatFrNumber(solid.meltingPointC, 0)} °C)
                </span>
              )}
            </div>

            {solid.solidClass === 'ionic' ? (
              <>
                <Slider
                  min={0}
                  max={1}
                  step={0.02}
                  snapPoints={[0, 0.5, 1]}
                  value={shearAmount}
                  onChange={setShearAmount}
                  ariaLabel="Cisaillement des plans ioniques"
                />
                <div className="flex items-center justify-between gap-1.5 text-[10.5px]">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setShearAmount((v) => (v > 0.6 ? 0 : 0.92))}
                    className="h-7 flex-1 text-[10.5px]"
                  >
                    {shearAmount > 0.6 ? 'Replacer le réseau' : 'Cisailler le cristal'}
                  </Button>
                </div>
                <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                  {shearAmount > 0.35
                    ? 'Les ions de même signe se font face et se repoussent brutalement : rupture cassante.'
                    : 'Chaque ion est entouré de charges opposées : l’attraction coulombienne maintient le réseau rigide.'}
                </p>
              </>
            ) : (
              <>
                <Slider
                  min={tempMin}
                  max={tempMax}
                  step={1}
                  snapPoints={[Math.round(solid.meltingPointC)]}
                  value={temperatureC}
                  onChange={setTemperatureC}
                  ariaLabel="Température du solide moléculaire"
                />
                <p className="text-[10.5px] leading-relaxed text-muted-foreground">
                  {temperatureC > solid.meltingPointC
                    ? 'Au-dessus de Tf : les interactions intermoléculaires cèdent mais les liaisons covalentes restent intactes !'
                    : 'En dessous de Tf : les liaisons intermoléculaires maintiennent la cohésion du cristal moléculaire.'}
                </p>
              </>
            )}

            <div className="flex items-center justify-between border-t border-border/50 pt-2.5">
              <span className="text-[11px] text-foreground">
                {solid.solidClass === 'ionic'
                  ? 'Vecteurs Coulomb (+ / −)'
                  : solid.dominantInteraction === 'hydrogen_bond'
                    ? 'Liaisons H & Van der Waals'
                    : 'Interactions Van der Waals'}
              </span>
              <Switch
                checked={showInteractions}
                onCheckedChange={setShowInteractions}
                ariaLabel="Afficher les interactions dans le solide"
              />
            </div>
          </section>
        ) : (
          <section className="space-y-3 border-t border-border/60 pt-3.5">
            <div className="space-y-1.5">
              <span className="block text-[11px] font-medium text-foreground">
                Solvant
              </span>
              <DualSwitch
                leftLabel="Eau (polaire)"
                rightLabel="Cyclohexane"
                checked={solventId === 'cyclohexane'}
                onCheckedChange={(isCyc) => {
                  setSolventId(isCyc ? 'cyclohexane' : 'water')
                  setDissolutionPlaying(false)
                  setResetSignal((n) => n + 1)
                }}
                ariaLabel="Choisir le solvant"
              />
            </div>

            <div className="space-y-1.5 border-t border-border/50 pt-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-foreground">Étapes de dissolution</span>
                <span className="tabular-nums text-[10.5px] text-muted-foreground">
                  {Math.round(dissolutionProgress * 100)} %
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 text-[10.5px]">
                {(
                  [
                    { label: '1. Dissoc.', target: 0.22 },
                    { label: '2. Solvat.', target: 0.56 },
                    { label: '3. Dispers.', target: 0.96 },
                  ] as const
                ).map((step, idx) => {
                  const activeStep = stageInfo.stage === idx + 1 && solventVerdict.dissolves
                  return (
                    <button
                      key={step.label}
                      type="button"
                      onClick={() => {
                        setDissolutionPlaying(false)
                        setDissolutionProgress(step.target)
                      }}
                      className={cn(
                        'rounded px-1.5 py-1 font-medium whitespace-nowrap',
                        activeStep
                          ? 'bg-accent text-foreground'
                          : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                      )}
                    >
                      {step.label}
                    </button>
                  )
                })}
              </div>

              <Slider
                min={0}
                max={1}
                step={0.01}
                snapPoints={[0.2, 0.55, 0.95]}
                value={dissolutionProgress}
                onChange={(val) => {
                  setDissolutionPlaying(false)
                  setDissolutionProgress(val)
                }}
                ariaLabel="Progression de la dissolution"
              />

              <div className="flex items-center justify-between gap-1.5 pt-0.5">
                <Button
                  size="sm"
                  variant={dissolutionPlaying ? 'secondary' : 'ghost'}
                  onClick={() => {
                    if (dissolutionProgress >= 0.99) setDissolutionProgress(0)
                    setDissolutionPlaying((p) => !p)
                  }}
                  className="h-7 flex-1 gap-1.5 text-[10.5px]"
                >
                  {dissolutionPlaying ? (
                    <>
                      <Pause className="h-3 w-3" strokeWidth={1.7} />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" strokeWidth={1.7} />
                      <span>Animer les 3 étapes</span>
                    </>
                  )}
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => {
                        setDissolutionPlaying(false)
                        setDissolutionProgress(0)
                      }}
                      aria-label="Revenir à t = 0"
                      className="h-7 w-7"
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top">Cristal initial (t = 0)</TooltipContent>
                </Tooltip>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border/50 pt-2.5">
              <span className="text-[11px] text-foreground">Liaisons d’hydratation</span>
              <Switch
                checked={showInteractions}
                onCheckedChange={setShowInteractions}
                ariaLabel="Afficher les interactions ion-dipôle"
              />
            </div>
          </section>
        )}
      </aside>

      {/* Right main 3D canvas + analytical bottom dock */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="relative min-h-[280px] flex-1">
          <Cohesion3DStage
            solid={solid}
            viewMode={viewMode}
            solventId={solventId}
            shearAmount={shearAmount}
            temperatureC={temperatureC}
            showInteractions={showInteractions}
            dissolutionProgress={dissolutionProgress}
            cameraFocus={cameraFocus}
            autoRotate={autoRotate}
            resetSignal={resetSignal}
            active={active}
          />

          {/* Top overlay controls */}
          <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-0.5 rounded-md border border-border/80 bg-panel/90 p-0.5 shadow-md">
              {(
                [
                  { id: 'cohesion', label: 'Cohésion du solide' },
                  { id: 'dissolution', label: 'Dissolution 3D' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setViewMode(tab.id)
                    setCameraFocus('overview')
                    setResetSignal((n) => n + 1)
                  }}
                  className={cn(
                    'rounded px-2.5 py-1 text-[11px] font-medium whitespace-nowrap',
                    viewMode === tab.id
                      ? 'bg-accent text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="pointer-events-auto flex items-center gap-1 rounded-md border border-border/80 bg-panel/90 p-0.5 shadow-md">
              {viewMode === 'dissolution' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraFocus('overview')
                      setResetSignal((n) => n + 1)
                    }}
                    className={cn(
                      'rounded px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap',
                      cameraFocus === 'overview'
                        ? 'bg-accent text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Vue globale
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraFocus('solvation')
                      if (dissolutionProgress < 0.45) {
                        setDissolutionPlaying(false)
                        setDissolutionProgress(0.56)
                      }
                      setResetSignal((n) => n + 1)
                    }}
                    className={cn(
                      'rounded px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap',
                      cameraFocus === 'solvation'
                        ? 'bg-accent text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Zoom solvatation
                  </button>
                  <span className="mx-0.5 h-3.5 w-px bg-border/80" />
                </>
              )}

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
                      setResetSignal((n) => n + 1)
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
          </div>

          {/* Bottom floating explanation & CPK legend */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-end justify-between gap-2">
            <div className="pointer-events-auto max-w-xl rounded-md border border-border/80 bg-panel/90 px-3 py-1.5 shadow-md">
              {viewMode === 'dissolution' ? (
                <>
                  <p className="text-[11px] font-medium text-foreground">
                    {stageInfo.titleFr}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                    <ChemText value={stageInfo.descriptionFr} />
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[11px] font-medium text-foreground">
                    {solid.interactionLabelFr}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                    <ChemText value={solid.explanationFr} />
                  </p>
                </>
              )}
            </div>

            <div className="pointer-events-none flex items-center gap-3 rounded-md bg-panel/85 px-2.5 py-1 text-[10.5px] text-muted-foreground">
              {viewMode === 'dissolution' ? (
                <>
                  {solventId === 'water' && (
                    <>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        O (δ<Sub>−</Sub>)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-zinc-200" />
                        H (δ<Sub>+</Sub>)
                      </span>
                    </>
                  )}
                  {solid.cation && (
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: solid.cation.colorHex }}
                      />
                      <ChemFormula value={solid.cation.formula} />
                    </span>
                  )}
                  {solid.anion && (
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: solid.anion.colorHex }}
                      />
                      <ChemFormula value={solid.anion.formula} />
                    </span>
                  )}
                </>
              ) : solid.solidClass === 'ionic' ? (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                    Attraction
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                    Répulsion
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
                    Liaison covalente (intacte)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        solid.dominantInteraction === 'hydrogen_bond'
                          ? 'bg-cyan-400'
                          : 'bg-amber-400',
                      )}
                    />
                    {solid.dominantInteraction === 'hydrogen_bond'
                      ? 'Pont hydrogène'
                      : 'Van der Waals'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bottom 3-column Analytical Dock */}
        <div className="shrink-0 border-t border-border bg-panel/80 px-4 py-3 select-none">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:divide-x lg:divide-border/60">
            {/* Col 1: Cohesion energy & conductivity */}
            <div className="space-y-2 lg:pr-4">
              <div className="flex items-baseline justify-between gap-2 text-[11px]">
                <span className="font-medium text-foreground">
                  {solid.solidClass === 'ionic' ? 'Solide ionique' : 'Solide moléculaire'} ·{' '}
                  <ChemFormula value={solid.displayFormula} />
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  T<Sub>f</Sub> = {formatFrNumber(solid.meltingPointC, 1)} °C ·{' '}
                  {formatFrNumber(solid.cohesionEnergyKjMol, 0)} kJ/mol
                </span>
              </div>

              {/* 4-tier comparative energy scale */}
              <div className="grid grid-cols-4 gap-1 text-[9.5px] text-muted-foreground">
                {(
                  [
                    { key: 'vdw', label: 'VdW (~5)', fill: '18%' },
                    { key: 'hbond', label: 'Pont H (~25)', fill: '38%' },
                    { key: 'cov', label: 'Cov. (~350)', fill: '68%' },
                    { key: 'ionic', label: 'Ionique (~800+)', fill: '96%' },
                  ] as const
                ).map((tier) => {
                  const isActive = activeTierKey === tier.key
                  return (
                    <div key={tier.key} className="space-y-1">
                      <span
                        className={cn(
                          'block truncate',
                          isActive ? 'font-medium text-foreground' : 'text-muted-foreground/75',
                        )}
                      >
                        {tier.label}
                      </span>
                      <div className="h-1 w-full rounded-full bg-zinc-800">
                        <div
                          className={cn(
                            'h-full rounded-full',
                            isActive ? 'bg-zinc-200' : 'bg-zinc-600/60',
                          )}
                          style={{ width: tier.fill }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-1.5 text-[10px] text-muted-foreground">
                <span className="truncate">Solide : {solid.conductivitySolidFr}</span>
                <span className="truncate text-right text-zinc-300">
                  Dans <ChemFormula value="H2O" /> : {solid.conductivityWaterFr}
                </span>
              </div>
            </div>

            {/* Col 2: Dissolution equation & electroneutrality */}
            <div className="space-y-1.5 lg:px-4">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-foreground">
                  Dissolution dans{' '}
                  {solventId === 'water' ? <ChemFormula value="H2O" /> : 'le cyclohexane'}
                </span>
                <span
                  className={cn(
                    'text-[10.5px] font-medium',
                    solventVerdict.dissolves ? 'text-emerald-400' : 'text-amber-300',
                  )}
                >
                  {solventVerdict.mode === 'ionic'
                    ? 'Ionique'
                    : solventVerdict.mode === 'molecular'
                      ? 'Moléculaire'
                      : 'Insoluble'}
                </span>
              </div>

              {solventId === 'water' && solid.dissolutionEquationWater && solventVerdict.dissolves ? (
                <p className="text-xs font-medium text-foreground">
                  <ChemText value={solid.dissolutionEquationWater} />
                </p>
              ) : solventVerdict.dissolves && solventId === 'cyclohexane' ? (
                <p className="text-xs font-medium text-foreground">
                  <ChemFormula value={solid.displayFormula} state="s" /> →{' '}
                  <ChemFormula value={solid.displayFormula} /> (C<Sub>6</Sub>H<Sub>12</Sub>)
                </p>
              ) : (
                <p className="text-[11px] font-medium text-zinc-300">
                  Pas de dissociation ni de dispersion stable
                </p>
              )}

              <p className="text-[10px] leading-relaxed text-muted-foreground">
                <ChemText value={solventVerdict.reasonFr} />
              </p>

              {dissolutionMetrics.electroneutralityCheckFr && (
                <p className="text-[10px] tabular-nums text-zinc-300">
                  Électroneutralité : {dissolutionMetrics.electroneutralityCheckFr}
                </p>
              )}
            </div>

            {/* Col 3: Effective ion concentration calculator */}
            <div className="space-y-2 lg:pl-4">
              <div className="grid grid-cols-2 gap-3 text-[10.5px]">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Masse m</span>
                    <span className="tabular-nums font-medium text-foreground">
                      {formatFrNumber(massG, 1)} g
                    </span>
                  </div>
                  <Slider
                    min={0.5}
                    max={50}
                    step={0.5}
                    value={massG}
                    onChange={setMassG}
                    ariaLabel="Masse de solide introduite"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Volume V</span>
                    <span className="tabular-nums font-medium text-foreground">
                      {Math.round(volumeMl)} mL
                    </span>
                  </div>
                  <Slider
                    min={50}
                    max={1000}
                    step={25}
                    value={volumeMl}
                    onChange={setVolumeMl}
                    ariaLabel="Volume de solvant"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border/50 pt-1.5 text-[10.5px] tabular-nums">
                <span className="text-muted-foreground">
                  <ChemVar base="C" sub="app" /> = {formatFrNumber(dissolutionMetrics.broughtConcMolL, 2)} M
                  {dissolutionMetrics.isSaturated && (
                    <span className="ml-1 text-amber-300">(saturée)</span>
                  )}
                </span>

                {dissolutionMetrics.ionConcentrations.length > 0 ? (
                  <div className="flex items-center gap-2.5">
                    {dissolutionMetrics.ionConcentrations.map((ion) => (
                      <span key={ion.formula} className="inline-flex items-center gap-1 text-foreground">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: ion.colorHex }}
                        />
                        <span>
                          [<ChemFormula value={ion.formula} />] ={' '}
                          {formatFrNumber(ion.concMolL, 2)} M
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-zinc-300">
                    {dissolutionMetrics.canDissolve ? (
                      <>
                        [<ChemFormula value={solid.displayFormula} />] ={' '}
                        {formatFrNumber(dissolutionMetrics.effectiveConcMolL, 2)} M (0 ion)
                      </>
                    ) : (
                      'C eff. = 0 mol/L'
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
})
