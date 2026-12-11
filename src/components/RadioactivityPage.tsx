import { memo, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  Clock,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  X,
} from 'lucide-react'
import type {
  DecayChainStep,
  FullCatalogResponse,
  RadioisotopeRecord,
} from '../../shared/chemistry.ts'
import { normalizeChemSearch } from '@/lib/chemistry-calc'
import { formatFrNumber } from '@/lib/chemistry-ui'
import {
  computeDecayConstant,
  computeMeanLifetime,
  buildFallbackRadioisotopeForElement,
  formatDurationFr,
  formatScientificFr,
  generateStochasticDecayTimes,
  getDecayModeMeta,
} from '@/lib/radioactivity'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChemText, ChemVar, Nuclide, Sub, Sup } from '@/components/ui/chem-text'
import { Slider } from '@/components/ui/slider'

export interface RadioactivityJumpRequest {
  atomicNumber?: number
  isotopeId?: string
  nonce: number
}

interface RadioactivityPageProps {
  catalog: FullCatalogResponse | null
  jumpTarget?: RadioactivityJumpRequest | null
  active?: boolean
  onOpenElementInPeriodic: (atomicNumber: number) => void
}

const SAMPLE_GRID_COLS = 20
const SAMPLE_GRID_ROWS = 20
const SAMPLE_N0 = SAMPLE_GRID_COLS * SAMPLE_GRID_ROWS
const MAX_HALF_LIVES = 5
const HALF_LIFE_SNAP_POINTS = [0, 1, 2, 3, 4, 5]

type IsoCategoryFilter = 'Tous' | 'Datation' | 'Médecine' | 'Énergie' | 'Naturel'

const DATING_PRESETS: Record<
  string,
  Array<{ label: string; pct: number }>
> = {
  c14: [
    { label: 'Papyrus (~2 000 ans)', pct: 78.5 },
    { label: 'Ötzi (~5 300 ans)', pct: 52.7 },
    { label: 'Lascaux (~17 000 ans)', pct: 12.8 },
  ],
  u238: [
    { label: 'Granite alpin (30 Ma)', pct: 99.5 },
    { label: 'Socle ancien (2,0 Ga)', pct: 73.3 },
    { label: 'Âge de la Terre (4,55 Ga)', pct: 49.4 },
  ],
  k40: [
    { label: 'Lave quaternaire (2 Ma)', pct: 99.9 },
    { label: 'Croute ancienne (1,25 Ga)', pct: 50 },
  ],
}

export const RadioactivityPage = memo(function RadioactivityPage({
  catalog,
  jumpTarget = null,
  active = true,
  onOpenElementInPeriodic,
}: RadioactivityPageProps) {
  const isotopes = useMemo(() => catalog?.radioisotopes ?? [], [catalog])
  const elements = useMemo(() => catalog?.elements ?? [], [catalog])

  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<IsoCategoryFilter>('Tous')
  const [selectedId, setSelectedId] = useState<string>('c14')
  const [mobilePickerOpen, setMobilePickerOpen] = useState(false)
  const [customIsotope, setCustomIsotope] = useState<RadioisotopeRecord | null>(null)
  const [appliedJumpNonce, setAppliedJumpNonce] = useState<number>(
    () => jumpTarget?.nonce ?? 0,
  )

  // Simulation controls
  const [halfLifeProgress, setHalfLifeProgress] = useState<number>(0)
  const [playing, setPlaying] = useState<boolean>(false)
  const [speed, setSpeed] = useState<0.5 | 1 | 2 | 5>(1)
  const [seed, setSeed] = useState<number>(1)

  // Dating section
  const [remainingPct, setRemainingPct] = useState<number>(50)

  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!active) {
      setPlaying(false)
      return
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active])

  // Apply external navigation jump (from Element Details / Periodic Table)
  if (jumpTarget && jumpTarget.nonce !== appliedJumpNonce && catalog) {
    setAppliedJumpNonce(jumpTarget.nonce)
    setQuery('')
    setCategoryFilter('Tous')
    setPlaying(false)
    setHalfLifeProgress(0)

    let targetIso: RadioisotopeRecord | undefined
    if (jumpTarget.isotopeId) {
      targetIso = isotopes.find((i) => i.id === jumpTarget.isotopeId)
    }
    if (!targetIso && jumpTarget.atomicNumber !== undefined) {
      targetIso = isotopes.find((i) => i.atomicNumber === jumpTarget.atomicNumber)
    }

    if (targetIso) {
      setCustomIsotope(null)
      setSelectedId(targetIso.id)
    } else if (jumpTarget.atomicNumber !== undefined) {
      const el = elements.find((e) => e.atomicNumber === jumpTarget.atomicNumber)
      if (el) {
        const fallback = buildFallbackRadioisotopeForElement(el, elements)
        setCustomIsotope(fallback)
        setSelectedId(fallback.id)
      }
    }
  }

  // Animation loop while playing
  useEffect(() => {
    if (!playing || !active) return
    let raf = 0
    let lastTs = performance.now()

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTs) / 1000)
      lastTs = now
      setHalfLifeProgress((prev) => {
        const next = prev + dtSec * 0.45 * speed
        if (next >= MAX_HALF_LIVES) {
          setPlaying(false)
          return MAX_HALF_LIVES
        }
        return next
      })
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, active, speed])

  const allSelectable = useMemo(() => {
    if (!customIsotope) return isotopes
    return [customIsotope, ...isotopes.filter((i) => i.id !== customIsotope.id)]
  }, [isotopes, customIsotope])

  const filteredIsotopes = useMemo(() => {
    const q = normalizeChemSearch(query)
    return allSelectable.filter((iso) => {
      if (categoryFilter !== 'Tous' && iso.categoryFr !== categoryFilter) {
        return false
      }
      if (!q) return true
      return (
        normalizeChemSearch(iso.nameFr).includes(q) ||
        normalizeChemSearch(iso.symbol).includes(q) ||
        String(iso.massNumber).includes(q) ||
        iso.id.toLowerCase().includes(q)
      )
    })
  }, [allSelectable, categoryFilter, query])

  const activeIsotope = useMemo(
    () =>
      allSelectable.find((i) => i.id === selectedId) ??
      filteredIsotopes[0] ??
      allSelectable[0] ??
      null,
    [allSelectable, filteredIsotopes, selectedId],
  )

  const handleSelectIsotope = (iso: RadioisotopeRecord) => {
    setSelectedId(iso.id)
    setPlaying(false)
    setHalfLifeProgress(0)
  }

  const handleSelectChainStep = (step: DecayChainStep) => {
    const match = isotopes.find(
      (i) => i.atomicNumber === step.atomicNumber && i.massNumber === step.massNumber,
    )
    if (match) handleSelectIsotope(match)
  }

  const decayTimes = useMemo(
    () => generateStochasticDecayTimes(SAMPLE_N0, seed),
    [seed],
  )

  const { aliveCount, decayedCount } = useMemo(() => {
    let alive = 0
    for (let i = 0; i < decayTimes.length; i++) {
      if (decayTimes[i] > halfLifeProgress) alive++
    }
    return { aliveCount: alive, decayedCount: SAMPLE_N0 - alive }
  }, [decayTimes, halfLifeProgress])

  // Empirical step curve sampled along [0, MAX_HALF_LIVES]
  const empiricalCurvePath = useMemo(() => {
    const w = 360
    const h = 156
    const ox = 42
    const oy = 18
    const steps = 60
    const pts: string[] = []
    for (let s = 0; s <= steps; s++) {
      const tau = (s / steps) * MAX_HALF_LIVES
      let alive = 0
      for (let i = 0; i < decayTimes.length; i++) {
        if (decayTimes[i] > tau) alive++
      }
      const x = ox + (tau / MAX_HALF_LIVES) * w
      const y = oy + (1 - alive / SAMPLE_N0) * h
      pts.push(`${s === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    }
    return pts.join(' ')
  }, [decayTimes])

  const theoreticalCurvePath = useMemo(() => {
    const w = 360
    const h = 156
    const ox = 42
    const oy = 18
    const steps = 80
    const pts: string[] = []
    for (let s = 0; s <= steps; s++) {
      const tau = (s / steps) * MAX_HALF_LIVES
      const frac = Math.pow(0.5, tau)
      const x = ox + (tau / MAX_HALF_LIVES) * w
      const y = oy + (1 - frac) * h
      pts.push(`${s === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    }
    return pts.join(' ')
  }, [])

  if (!catalog || !activeIsotope) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <span className="text-xs text-muted-foreground">
          Chargement des radio-isotopes…
        </span>
      </div>
    )
  }

  const modeMeta = getDecayModeMeta(activeIsotope.decayMode)
  const lambda = computeDecayConstant(activeIsotope.halfLifeSeconds)
  const tauMean = computeMeanLifetime(activeIsotope.halfLifeSeconds)
  const lambdaSci = formatScientificFr(lambda, 2)

  const elapsedSeconds = halfLifeProgress * activeIsotope.halfLifeSeconds
  const theoreticalRemainingFrac = Math.pow(0.5, halfLifeProgress)
  const empiricalRemainingFrac = aliveCount / SAMPLE_N0
  // Initial activity reference for 10^15 nuclei (scale-independent realistic lab source ~ µBq–GBq)
  const initialActivityBq = lambda * 1e15
  const currentActivityBq = initialActivityBq * theoreticalRemainingFrac
  const activitySci = formatScientificFr(currentActivityBq, 2)

  // Dating calculations
  const datingFrac = Math.max(0.005, Math.min(1, remainingPct / 100))
  const datingHalfLives = -Math.log2(datingFrac)
  const datingSeconds = datingHalfLives * activeIsotope.halfLifeSeconds
  const daughterParentRatio = (1 - datingFrac) / datingFrac

  const activeAccentHex =
    activeIsotope.decayMode === 'alpha'
      ? '#f59e0b'
      : activeIsotope.decayMode === 'beta_plus'
        ? '#7dd3fc'
        : '#34d399'

  const datingPresets = DATING_PRESETS[activeIsotope.id] ?? []

  // Curve cursor coordinates
  const plotOx = 42
  const plotOy = 18
  const plotW = 360
  const plotH = 156
  const cursorX = plotOx + (halfLifeProgress / MAX_HALF_LIVES) * plotW
  const cursorY = plotOy + (1 - theoreticalRemainingFrac) * plotH
  const datingClampedTau = Math.min(MAX_HALF_LIVES, datingHalfLives)
  const datingX = plotOx + (datingClampedTau / MAX_HALF_LIVES) * plotW
  const datingY = plotOy + (1 - Math.pow(0.5, datingClampedTau)) * plotH

  const renderIsotopeCatalogContent = () => (
    <>
      <div className="shrink-0 space-y-2 border-b border-border px-3 py-2.5">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
            strokeWidth={1.6}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Isotope, symbole, masse…"
            aria-label="Rechercher un isotope radioactif"
            className="h-8 w-full rounded-md border border-border bg-card pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus-visible:border-zinc-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-1.5 flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto md:flex-wrap">
          {(['Tous', 'Datation', 'Médecine', 'Énergie', 'Naturel'] as const).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'h-6 shrink-0 whitespace-nowrap rounded px-2 text-[11px] font-medium',
                  categoryFilter === cat
                    ? 'bg-accent text-foreground'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                )}
              >
                {cat}
              </button>
            ),
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-border/50">
        {filteredIsotopes.map((iso) => {
          const isSel = iso.id === activeIsotope.id
          const m = getDecayModeMeta(iso.decayMode)
          return (
            <button
              key={iso.id}
              type="button"
              data-press-row=""
              onClick={() => {
                handleSelectIsotope(iso)
                setMobilePickerOpen(false)
              }}
              className={cn(
                'flex w-full items-center justify-between gap-2.5 px-3 py-2 text-left',
                isSel ? 'bg-accent/80' : 'hover:bg-accent/40',
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex w-11 shrink-0 items-center justify-start text-sm text-foreground">
                  <Nuclide
                    symbol={iso.symbol}
                    A={iso.massNumber}
                    Z={iso.atomicNumber}
                  />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-foreground">
                    {iso.nameFr}
                  </p>
                  <p className="truncate text-[10.5px] text-muted-foreground">
                    {iso.categoryFr}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span className="block text-[11px] font-medium tabular-nums text-zinc-200">
                  {m.shortText}
                  {iso.hasGamma ? ' + γ' : ''}
                </span>
                <span className="block text-[10px] tabular-nums text-muted-foreground">
                  {iso.halfLifeDisplay}
                </span>
              </div>
            </button>
          )
        })}

        {filteredIsotopes.length === 0 && (
          <div className="px-4 py-10 text-center">
            <p className="text-xs font-medium text-foreground">Aucun isotope</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Essayez un autre symbole ou filtre.
            </p>
          </div>
        )}
      </div>
    </>
  )

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background select-none">
      {/* Desktop left sidebar: Isotope catalog */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-border bg-panel md:flex xl:w-80">
        {renderIsotopeCatalogContent()}
      </aside>

      {/* Right workspace: Decay physics, stochastic simulator, curve, and dating */}
      <main className="min-w-0 flex-1 overflow-y-auto px-3 py-2.5 md:px-5 md:py-4 lg:px-7">
        <div className="mx-auto max-w-5xl space-y-3.5 md:space-y-5">
          {/* Mobile merged isotope quick-picker & compact summary */}
          <div className="space-y-1.5 border-b border-border/60 pb-2.5 md:hidden">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobilePickerOpen(true)}
                className="flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 text-left"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 text-xs font-medium text-foreground">
                    <Nuclide
                      symbol={activeIsotope.symbol}
                      A={activeIsotope.massNumber}
                      Z={activeIsotope.atomicNumber}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-medium leading-tight text-foreground">
                      {activeIsotope.nameFr}
                    </p>
                    <p className="truncate text-[9.5px] tabular-nums text-muted-foreground">
                      {modeMeta.shortText} · t<Sub>1/2</Sub> = {activeIsotope.halfLifeDisplay}
                    </p>
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={() => onOpenElementInPeriodic(activeIsotope.atomicNumber)}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2 text-[10.5px] font-medium text-zinc-200"
              >
                <span>{activeIsotope.symbol}</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground" strokeWidth={1.6} />
              </button>
            </div>
            {activeIsotope.usesFr && (
              <p className="text-[10.5px] leading-snug text-zinc-300">
                <ChemText value={activeIsotope.usesFr} />
              </p>
            )}
          </div>

          {/* Desktop header strip */}
          <div className="hidden flex-wrap items-start justify-between gap-3 md:flex">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-14 min-w-14 items-center justify-center rounded-xl border border-border bg-card px-2.5 text-lg text-foreground">
                <Nuclide
                  symbol={activeIsotope.symbol}
                  A={activeIsotope.massNumber}
                  Z={activeIsotope.atomicNumber}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h1 className="text-base font-semibold tracking-tight text-foreground">
                    {activeIsotope.nameFr}
                  </h1>
                  <span className="text-[11px] text-muted-foreground">
                    {activeIsotope.categoryFr} · {modeMeta.labelFr}
                  </span>
                </div>
                {activeIsotope.usesFr && (
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-300">
                    <ChemText value={activeIsotope.usesFr} />
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenElementInPeriodic(activeIsotope.atomicNumber)}
              className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-[11px] font-medium text-zinc-200 hover:bg-accent hover:text-foreground"
            >
              <span>Fiche {activeIsotope.symbol}</span>
              <ExternalLink className="h-3 w-3 text-muted-foreground" strokeWidth={1.6} />
            </button>
          </div>

          {/* Core nuclear constants */}
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5 border-t border-border/60 pt-4 text-xs sm:grid-cols-5">
            <div>
              <dt className="text-[10.5px] text-muted-foreground">
                Demi-vie <ChemVar base="t" sub="1/2" />
              </dt>
              <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                {activeIsotope.halfLifeDisplay}
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] text-muted-foreground">
                Constante λ = ln(2)/<ChemVar base="t" sub="1/2" />
              </dt>
              <dd className="mt-0.5 tabular-nums text-foreground">
                {lambdaSci.mantissa} × 10<Sup>{lambdaSci.exponent}</Sup> s<Sup>−1</Sup>
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] text-muted-foreground">
                Durée de vie moyenne τ
              </dt>
              <dd className="mt-0.5 tabular-nums text-foreground">
                {formatDurationFr(tauMean)}
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] text-muted-foreground">
                Émission
              </dt>
              <dd className="mt-0.5 text-foreground">
                {modeMeta.shortText}
                {activeIsotope.hasGamma ? ' + rayonnement γ' : ''}
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] text-muted-foreground">
                Énergie libérée Q
              </dt>
              <dd className="mt-0.5 tabular-nums text-foreground">
                {activeIsotope.energyMeV !== null
                  ? `${formatFrNumber(activeIsotope.energyMeV, 2)} MeV`
                  : '—'}
              </dd>
            </div>
          </dl>

          {/* Section 1: Nuclear Equation & Soddy Laws + Decay Chain */}
          <section className="space-y-3 border-t border-border/60 pt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xs font-medium text-muted-foreground">
                Équation de désintégration & lois de Soddy
              </h2>
              <span className="text-[11px] text-muted-foreground">
                {modeMeta.descriptionFr}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 py-1">
              <div className="flex flex-wrap items-center gap-2.5 text-base text-foreground">
                <Nuclide
                  symbol={activeIsotope.symbol}
                  A={activeIsotope.massNumber}
                  Z={activeIsotope.atomicNumber}
                />
                {activeIsotope.decayMode === 'electron_capture' && (
                  <>
                    <span className="text-muted-foreground">+</span>
                    <Nuclide symbol="e" A={0} Z="−1" />
                  </>
                )}
                <ArrowRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                <Nuclide
                  symbol={activeIsotope.daughterSymbol}
                  A={activeIsotope.daughterA}
                  Z={activeIsotope.daughterZ}
                />
                {activeIsotope.decayMode !== 'electron_capture' && (
                  <>
                    <span className="text-muted-foreground">+</span>
                    <Nuclide
                      symbol={modeMeta.emittedParticle.symbol}
                      A={modeMeta.emittedParticle.A}
                      Z={modeMeta.emittedParticle.Z}
                    />
                  </>
                )}
                {modeMeta.neutrinoLabel && (
                  <>
                    <span className="text-muted-foreground">+</span>
                    <span className="text-sm text-zinc-300">
                      {modeMeta.neutrinoLabel}
                      <Sub>e</Sub>
                    </span>
                  </>
                )}
                {activeIsotope.hasGamma && (
                  <>
                    <span className="text-muted-foreground">+</span>
                    <span className="text-sm text-amber-300">γ</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-4 text-[11px] tabular-nums text-muted-foreground">
                <span>
                  Nucléons A :{' '}
                  <strong className="font-medium text-zinc-200">
                    {activeIsotope.massNumber} = {activeIsotope.daughterA} +{' '}
                    {activeIsotope.massNumber - activeIsotope.daughterA}
                  </strong>
                </span>
                <span>
                  Charge Z :{' '}
                  <strong className="font-medium text-zinc-200">
                    {activeIsotope.atomicNumber} = {activeIsotope.daughterZ}
                    {activeIsotope.atomicNumber - activeIsotope.daughterZ >= 0
                      ? ` + ${activeIsotope.atomicNumber - activeIsotope.daughterZ}`
                      : ` − ${Math.abs(activeIsotope.atomicNumber - activeIsotope.daughterZ)}`}
                  </strong>
                </span>
              </div>
            </div>

            {activeIsotope.decayChain.length > 1 && (
              <div className="pt-1">
                <p className="mb-1.5 text-[10.5px] font-medium text-muted-foreground">
                  Chaîne de désintégration ({activeIsotope.decayChain.length - 1} étape
                  {activeIsotope.decayChain.length > 2 ? 's' : ''})
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeIsotope.decayChain.map((step, idx) => {
                    const isCurrent =
                      step.atomicNumber === activeIsotope.atomicNumber &&
                      step.massNumber === activeIsotope.massNumber
                    const isKnown = isotopes.some(
                      (i) =>
                        i.atomicNumber === step.atomicNumber &&
                        i.massNumber === step.massNumber,
                    )
                    const isStable = step.decayMode === 'stable'
                    const modeShort =
                      step.decayMode === 'stable'
                        ? 'stable'
                        : getDecayModeMeta(step.decayMode).shortText
                    return (
                      <div key={`${step.symbol}-${step.massNumber}-${idx}`} className="flex items-center gap-1.5">
                        {isKnown && !isCurrent ? (
                          <button
                            type="button"
                            onClick={() => handleSelectChainStep(step)}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-zinc-200 hover:bg-accent hover:text-foreground"
                          >
                            <Nuclide
                              symbol={step.symbol}
                              A={step.massNumber}
                              Z={step.atomicNumber}
                            />
                          </button>
                        ) : (
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs',
                              isCurrent
                                ? 'bg-accent text-foreground'
                                : isStable
                                  ? 'text-emerald-400'
                                  : 'text-zinc-300',
                            )}
                          >
                            <Nuclide
                              symbol={step.symbol}
                              A={step.massNumber}
                              Z={step.atomicNumber}
                            />
                          </span>
                        )}
                        {!isStable && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                            <ArrowRight className="h-2.5 w-2.5" strokeWidth={1.6} />
                            <span>{modeShort}</span>
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Section 2: Stochastic Population Simulator & Exponential Curve */}
          <section className="space-y-4 border-t border-border/60 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xs font-medium text-muted-foreground">
                  Décroissance radioactive & probabilité quantique
                </h2>
              </div>

              {/* Fixed-width playback toolbar */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (halfLifeProgress >= MAX_HALF_LIVES) setHalfLifeProgress(0)
                    setPlaying((p) => !p)
                  }}
                  aria-label={playing ? 'Mettre en pause' : 'Lancer la simulation'}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-200 hover:bg-accent hover:text-foreground"
                >
                  {playing ? (
                    <Pause className="h-3.5 w-3.5" strokeWidth={1.7} />
                  ) : (
                    <Play className="h-3.5 w-3.5" strokeWidth={1.7} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false)
                    setHalfLifeProgress(0)
                  }}
                  aria-label="Réinitialiser à t = 0"
                  title="Réinitialiser à t = 0"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
                </button>

                <button
                  type="button"
                  onClick={() => setSeed((s) => s + 1)}
                  aria-label="Nouveau tirage aléatoire"
                  title="Nouveau tirage aléatoire des noyaux"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <Shuffle className="h-3.5 w-3.5" strokeWidth={1.7} />
                </button>

                <div className="ml-1 flex items-center rounded-md border border-border bg-card p-0.5">
                  {([0.5, 1, 2, 5] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={cn(
                        'h-5 w-8 rounded text-[10.5px] font-medium tabular-nums',
                        speed === sp
                          ? 'bg-accent text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      ×{formatFrNumber(sp, sp < 1 ? 1 : 0)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Time slider + fixed-width numeric readout */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="min-w-[220px] flex-1">
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">
                    Temps écoulé (<ChemVar base="t" /> / <ChemVar base="t" sub="1/2" />)
                  </span>
                  <span className="inline-block min-w-[172px] text-right tabular-nums text-foreground">
                    {formatFrNumber(halfLifeProgress, 2)} <ChemVar base="t" sub="1/2" /> ·{' '}
                    {formatDurationFr(elapsedSeconds)}
                  </span>
                </div>
                <Slider
                  value={halfLifeProgress}
                  min={0}
                  max={MAX_HALF_LIVES}
                  step={0.02}
                  snapPoints={HALF_LIFE_SNAP_POINTS}
                  onChange={(v) => {
                    setPlaying(false)
                    setHalfLifeProgress(v)
                  }}
                  ariaLabel="Temps écoulé en nombre de demi-vies"
                />
                <div className="mt-1 flex justify-between text-[10px] tabular-nums text-muted-foreground">
                  {HALF_LIFE_SNAP_POINTS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setPlaying(false)
                        setHalfLifeProgress(k)
                      }}
                      className="hover:text-foreground"
                    >
                      {k === 0 ? '0' : `${k}t`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {/* Left: Stochastic 20x20 lattice of 400 nuclei */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">
                    Population simulée (<ChemVar base="N" sub="0" /> = {SAMPLE_N0} noyaux)
                  </span>
                  <div className="flex items-center gap-3 text-[10.5px]">
                    <span className="inline-flex items-center gap-1.5 text-zinc-200">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: activeAccentHex }}
                      />
                      <Nuclide
                        symbol={activeIsotope.symbol}
                        A={activeIsotope.massNumber}
                        Z={activeIsotope.atomicNumber}
                      />
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-zinc-700" />
                      <Nuclide
                        symbol={activeIsotope.daughterSymbol}
                        A={activeIsotope.daughterA}
                        Z={activeIsotope.daughterZ}
                      />
                    </span>
                  </div>
                </div>

                <svg
                  viewBox="0 0 240 240"
                  className="aspect-square w-full max-w-[300px] rounded-lg border border-border/70 bg-card/60 p-2"
                  aria-label="Simulation stochastique de 400 noyaux radioactifs"
                >
                  {decayTimes.map((tDecay, idx) => {
                    const row = Math.floor(idx / SAMPLE_GRID_COLS)
                    const col = idx % SAMPLE_GRID_COLS
                    const cx = 6 + col * 12
                    const cy = 6 + row * 12
                    const isAlive = tDecay > halfLifeProgress
                    const justDecayed =
                      !isAlive && halfLifeProgress - tDecay < 0.14 && halfLifeProgress > 0
                    return (
                      <circle
                        key={idx}
                        cx={cx}
                        cy={cy}
                        r={isAlive ? 3.9 : justDecayed ? 4.4 : 2.6}
                        fill={
                          isAlive
                            ? activeAccentHex
                            : justDecayed
                              ? '#f4f4f5'
                              : '#27272a'
                        }
                        fillOpacity={isAlive ? 0.92 : justDecayed ? 0.75 : 0.85}
                      />
                    )
                  })}
                </svg>

                <dl className="grid grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <dt className="text-[10px] text-muted-foreground">Noyaux pères</dt>
                    <dd className="mt-0.5 min-w-[44px] font-medium tabular-nums text-foreground">
                      {aliveCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-muted-foreground">Noyaux fils</dt>
                    <dd className="mt-0.5 min-w-[44px] tabular-nums text-zinc-300">
                      {decayedCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-muted-foreground">Restant (sim.)</dt>
                    <dd className="mt-0.5 min-w-[52px] tabular-nums text-foreground">
                      {formatFrNumber(empiricalRemainingFrac * 100, 1)} %
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-muted-foreground">
                      Activité (10<Sup>15</Sup>)
                    </dt>
                    <dd className="mt-0.5 min-w-[78px] tabular-nums text-foreground">
                      {activitySci.mantissa}·10<Sup>{activitySci.exponent}</Sup> Bq
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Right: Decay curve N(t) = N0 e^(-lambda t) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">
                    Courbe <ChemVar base="N" />(t) = <ChemVar base="N" sub="0" /> · e
                    <Sup>−λt</Sup>
                  </span>
                  <span className="min-w-[82px] text-right tabular-nums text-zinc-200">
                    Théorique : {formatFrNumber(theoreticalRemainingFrac * 100, 1)} %
                  </span>
                </div>

                <svg
                  viewBox="0 0 424 206"
                  className="w-full rounded-lg border border-border/70 bg-card/60"
                  aria-label="Courbe de décroissance radioactive"
                >
                  {/* Horizontal grid guidelines at 100%, 50%, 25%, 12.5% */}
                  {[1, 0.5, 0.25, 0.125, 0].map((frac) => {
                    const y = plotOy + (1 - frac) * plotH
                    const label =
                      frac === 1
                        ? '100%'
                        : frac === 0.5
                          ? '50%'
                          : frac === 0.25
                            ? '25%'
                            : frac === 0.125
                              ? '12,5%'
                              : '0%'
                    return (
                      <g key={frac}>
                        <line
                          x1={plotOx}
                          y1={y}
                          x2={plotOx + plotW}
                          y2={y}
                          stroke={frac === 0 ? '#3f3f46' : '#23232b'}
                          strokeDasharray={frac > 0 && frac < 1 ? '3 3' : undefined}
                        />
                        <text
                          x={plotOx - 6}
                          y={y + 3}
                          textAnchor="end"
                          fontSize="9"
                          fill="#8f8f9d"
                          fontFamily="var(--font-sans)"
                        >
                          {label}
                        </text>
                      </g>
                    )
                  })}

                  {/* Half-life vertical ticks */}
                  {[0, 1, 2, 3, 4, 5].map((k) => {
                    const x = plotOx + (k / MAX_HALF_LIVES) * plotW
                    return (
                      <g key={k}>
                        <line
                          x1={x}
                          y1={plotOy}
                          x2={x}
                          y2={plotOy + plotH}
                          stroke={k === 0 ? '#3f3f46' : '#23232b'}
                          strokeDasharray={k > 0 ? '3 3' : undefined}
                        />
                        <text
                          x={x}
                          y={plotOy + plotH + 14}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#8f8f9d"
                          fontFamily="var(--font-sans)"
                        >
                          {k === 0 ? (
                            '0'
                          ) : (
                            <>
                              {k} t<tspan dy="2" fontSize="6.8">1/2</tspan>
                            </>
                          )}
                        </text>
                      </g>
                    )
                  })}

                  {/* Empirical stochastic curve (subtle dashed trace) */}
                  <path
                    d={empiricalCurvePath}
                    fill="none"
                    stroke="#71717a"
                    strokeWidth="1.25"
                    strokeDasharray="3 2"
                  />

                  {/* Theoretical exponential curve */}
                  <path
                    d={theoreticalCurvePath}
                    fill="none"
                    stroke={activeAccentHex}
                    strokeWidth="2"
                  />

                  {/* Dating marker */}
                  <circle
                    cx={datingX}
                    cy={datingY}
                    r="3.5"
                    fill="none"
                    stroke="#f4f4f5"
                    strokeWidth="1.4"
                  />

                  {/* Current time cursor */}
                  <line
                    x1={cursorX}
                    y1={plotOy}
                    x2={cursorX}
                    y2={plotOy + plotH}
                    stroke="#e4e4e7"
                    strokeOpacity="0.3"
                  />
                  <circle
                    cx={cursorX}
                    cy={cursorY}
                    r="4.2"
                    fill={activeAccentHex}
                    stroke="#09090b"
                    strokeWidth="1.5"
                  />
                </svg>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-0.5 w-4"
                      style={{ backgroundColor: activeAccentHex }}
                    />
                    Loi exponentielle théorique
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 border-t border-dashed border-zinc-500" />
                    Tirage aléatoire ({SAMPLE_N0} noyaux)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-full border border-zinc-200" />
                    Point de datation
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Radiometric Dating Calculator */}
          <section className="space-y-3 border-t border-border/60 pt-4 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.6} />
                <h2 className="text-xs font-medium text-muted-foreground">
                  Datation radiométrique ·{' '}
                  <span className="text-zinc-300">
                    t = −(<ChemVar base="t" sub="1/2" /> / ln 2) · ln(N / <ChemVar base="N" sub="0" />)
                  </span>
                </h2>
              </div>

              {datingPresets.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  {datingPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setRemainingPct(preset.pct)}
                      className="h-6 rounded border border-border/70 bg-card px-2 text-[10.5px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
              <div className="space-y-2 md:col-span-6">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">
                    Fraction de noyaux pères restants
                  </span>
                  <span className="min-w-[58px] text-right font-medium tabular-nums text-foreground">
                    {formatFrNumber(remainingPct, 1)} %
                  </span>
                </div>
                <Slider
                  value={remainingPct}
                  min={0.5}
                  max={100}
                  step={0.5}
                  onChange={setRemainingPct}
                  ariaLabel="Pourcentage de noyaux pères restants"
                />
              </div>

              <dl className="grid grid-cols-3 gap-4 text-xs md:col-span-6">
                <div>
                  <dt className="text-[10.5px] text-muted-foreground">Âge estimé (t)</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                    {formatDurationFr(datingSeconds)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] text-muted-foreground">
                    Nombre de <ChemVar base="t" sub="1/2" />
                  </dt>
                  <dd className="mt-0.5 tabular-nums text-zinc-200">
                    {formatFrNumber(datingHalfLives, 2)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] text-muted-foreground">
                    Rapport <ChemVar base="N" sub="fils" /> / <ChemVar base="N" sub="père" />
                  </dt>
                  <dd className="mt-0.5 tabular-nums text-zinc-200">
                    {formatFrNumber(daughterParentRatio, 2)}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      </main>

      {/* Mobile full-screen isotope picker */}
      {mobilePickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choisir un radio-isotope"
          className="fixed inset-0 z-40 flex flex-col bg-panel pb-safe md:hidden"
        >
          <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
            <span className="text-xs font-medium text-foreground">
              Choisir un radio-isotope
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setMobilePickerOpen(false)}
              aria-label="Fermer"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </Button>
          </div>
          {renderIsotopeCatalogContent()}
        </div>
      )}
    </div>
  )
})
