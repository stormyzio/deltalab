import { useState } from 'react'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'
import type { CrystalRecord, ElementRecord } from '../../../shared/chemistry.ts'
import { formatFrNumber } from '@/lib/chemistry-ui'
import { buildCrystalCellGeometry, computeCrystalMetrics } from '@/lib/crystal-3d'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChemFormula, ChemText, ChemVar, Sup } from '@/components/ui/chem-text'
import { CRYSTAL_COLUMNS, DEFAULT_CRYSTAL_COLUMNS } from '@/lib/column-visibility'
import { DualSwitch, Switch } from '@/components/ui/switch'
import { Crystal3DStage } from '@/components/Crystal3DStage'
import { type SortDir, SortTh } from './CatalogShared'

const FALLBACK_CRYSTAL_COLS = new Set(DEFAULT_CRYSTAL_COLUMNS)

export function CrystalsCatalogTable({
  crystals,
  selectedCrystalId,
  sortKey,
  sortDir,
  onSort,
  onSelect,
  onInspectCrystal,
  visibleColumns = FALLBACK_CRYSTAL_COLS,
}: {
  crystals: CrystalRecord[]
  selectedCrystalId: string | null
  sortKey: string
  sortDir: SortDir
  onSort: (k: string) => void
  onSelect: (id: string) => void
  onInspectCrystal: (id: string) => void
  visibleColumns?: Set<string>
}) {
  const activeCols = CRYSTAL_COLUMNS.filter((c) => visibleColumns.has(c.id))

  const renderCrystalCell = (cr: CrystalRecord, colId: string) => {
    switch (colId) {
      case 'lattice':
        return <span className="text-muted-foreground">{cr.latticeLabelFr}</span>
      case 'system':
        return <span className="text-muted-foreground">{cr.systemFr}</span>
      case 'bondType':
        return <span className="text-muted-foreground">{cr.bondTypeFr}</span>
      case 'aPm':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatFrNumber(cr.aPm, 1)} pm
          </span>
        )
      case 'cPm':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {cr.cPm !== null ? `${formatFrNumber(cr.cPm, 1)} pm` : '—'}
          </span>
        )
      case 'z':
        return (
          <span className="text-[11px] tabular-nums text-zinc-300">
            {cr.formulaUnitsZ}
          </span>
        )
      case 'coordination':
        return <span className="text-[11px] text-muted-foreground">{cr.coordinationLabel}</span>
      case 'packing':
        return (
          <span className="text-[11px] tabular-nums text-zinc-200">
            {formatFrNumber(cr.packingEfficiencyPct, 1)} %
          </span>
        )
      case 'density':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatFrNumber(cr.densityGPerCm3, 2)} g/cm<Sup>3</Sup>
          </span>
        )
      case 'meltingPointC':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {cr.meltingPointC !== null ? `${formatFrNumber(cr.meltingPointC, 0)} °C` : '—'}
          </span>
        )
      case 'mohsHardness':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {cr.mohsHardness !== null ? formatFrNumber(cr.mohsHardness, 1) : '—'}
          </span>
        )
      case 'molarMass':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatFrNumber(cr.molarMassGPerMol, 2)} g/mol
          </span>
        )
      default:
        return '—'
    }
  }

  return (
    <table className="w-full min-w-max border-collapse text-left text-[10.5px] md:text-xs">
      <thead className="sticky top-0 z-10 border-b border-border bg-panel/95 text-[10px] text-muted-foreground md:text-[11px]">
        <tr>
          <SortTh
            label="Cristal"
            activeKey={sortKey}
            colKey="name"
            dir={sortDir}
            onSort={onSort}
            className="min-w-[105px] pl-2.5 pr-2 md:min-w-[190px] md:pl-4 md:pr-3"
          />
          <th className="w-20 whitespace-nowrap px-2 py-1.5 font-medium md:w-28 md:px-3 md:py-2">Formule</th>
          {activeCols.map((col) =>
            col.sortKey ? (
              <SortTh
                key={col.id}
                label={col.label}
                activeKey={sortKey}
                colKey={col.sortKey}
                dir={sortDir}
                onSort={onSort}
                align={col.align}
                className={col.widthClass}
              />
            ) : (
              <th
                key={col.id}
                className={cn(
                  'whitespace-nowrap px-2 py-1.5 font-medium md:px-3 md:py-2',
                  col.align === 'right' && 'text-right',
                  col.widthClass,
                )}
              >
                {col.label}
              </th>
            ),
          )}
          <th className="w-20 whitespace-nowrap py-1.5 pl-2 pr-2.5 text-right font-medium md:w-24 md:py-2 md:pr-4" />
        </tr>
      </thead>
      <tbody className="divide-y divide-border/50">
        {crystals.map((cr) => {
          const isSel = selectedCrystalId === cr.id
          return (
            <tr
              key={cr.id}
              data-press-row=""
              onClick={() => onSelect(cr.id)}
              onDoubleClick={() => onInspectCrystal(cr.id)}
              className={cn(isSel ? 'bg-accent/80' : 'hover:bg-accent/40')}
            >
              <td className="max-w-[130px] whitespace-nowrap py-1.5 pl-2.5 pr-2 font-medium text-foreground md:max-w-none md:py-2.5 md:pl-4 md:pr-3">
                <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-sm border border-white/20 md:h-2.5 md:w-2.5"
                    style={{ backgroundColor: cr.colorHex }}
                  />
                  <span className="truncate">{cr.nameFr}</span>
                </div>
              </td>
              <td className="whitespace-nowrap px-2 py-1.5 text-zinc-200 md:px-3 md:py-2.5">
                <ChemFormula value={cr.displayFormula} />
              </td>
              {activeCols.map((col) => (
                <td
                  key={col.id}
                  className={cn(
                    'whitespace-nowrap px-2 py-1.5 md:px-3 md:py-2.5',
                    col.align === 'right' && 'text-right',
                  )}
                >
                  {renderCrystalCell(cr, col.id)}
                </td>
              ))}
              <td className="whitespace-nowrap py-1.5 pl-2 pr-4 text-right">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onInspectCrystal(cr.id)
                  }}
                  className="inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded px-2 text-[11px] font-medium text-zinc-200 hover:bg-accent hover:text-foreground"
                >
                  <Eye className="h-3 w-3 shrink-0" strokeWidth={1.7} />
                  <span>Inspecter</span>
                </button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function CrystalDetail({
  crystal,
  mount3D,
  onInspect,
}: {
  crystal: CrystalRecord
  mount3D: boolean
  onInspect: () => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h2 className="text-sm font-semibold text-foreground">{crystal.nameFr}</h2>
            <span className="text-xs text-muted-foreground">
              <ChemFormula value={crystal.displayFormula} />
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {crystal.latticeLabelFr} · Liaison {crystal.bondTypeFr.toLowerCase()}
          </p>
        </div>

        <Button size="sm" variant="secondary" className="shrink-0" onClick={onInspect}>
          <Eye className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>Inspecter</span>
        </Button>
      </div>

      {/* Live 3D preview window */}
      <div className="relative h-48 w-full overflow-hidden rounded-lg border border-border/70 bg-background">
        {mount3D && (
          <Crystal3DStage
            crystal={crystal}
            compactMode={false}
            clipToCell={false}
            repeat={1}
            showTangency={false}
            showInterstitial={false}
            autoRotate
            resetSignal={0}
            compactView
            ariaLabel={`Aperçu 3D de la maille de ${crystal.nameFr}`}
          />
        )}
        <button
          type="button"
          onClick={onInspect}
          className="absolute bottom-2 right-2 rounded border border-border/80 bg-panel/90 px-2 py-0.5 text-[10.5px] font-medium text-zinc-200 hover:bg-accent hover:text-foreground"
        >
          Ouvrir l’inspecteur 3D
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/60 pt-3.5 text-xs">
        <div>
          <dt className="text-[10.5px] text-muted-foreground">Paramètre a</dt>
          <dd className="mt-0.5 tabular-nums text-foreground">
            {formatFrNumber(crystal.aPm, 1)} pm
          </dd>
        </div>
        <div>
          <dt className="text-[10.5px] text-muted-foreground">Multiplicité Z</dt>
          <dd className="mt-0.5 tabular-nums text-foreground">
            {crystal.formulaUnitsZ} motif{crystal.formulaUnitsZ > 1 ? 's' : ''} / maille
          </dd>
        </div>
        <div>
          <dt className="text-[10.5px] text-muted-foreground">Compacité</dt>
          <dd className="mt-0.5 tabular-nums text-foreground">
            {formatFrNumber(crystal.packingEfficiencyPct, 1)} %
          </dd>
        </div>
        <div>
          <dt className="text-[10.5px] text-muted-foreground">Masse volumique</dt>
          <dd className="mt-0.5 tabular-nums text-foreground">
            {formatFrNumber(crystal.densityGPerCm3, 2)} g/cm<Sup>3</Sup>
          </dd>
        </div>
      </dl>

      <div className="border-t border-border/60 pt-3.5">
        <p className="mb-1 text-[11px] font-medium text-muted-foreground">
          Décompte de multiplicité
        </p>
        <p className="text-xs leading-relaxed text-zinc-300">
          <ChemText value={crystal.multiplicityBreakdownFr} />
        </p>
      </div>

      {crystal.descriptionFr && (
        <div className="border-t border-border/60 pt-3.5">
          <p className="mb-1 text-[11px] font-medium text-muted-foreground">Structure</p>
          <p className="text-xs leading-relaxed text-zinc-300">
            <ChemText value={crystal.descriptionFr} />
          </p>
        </div>
      )}
    </div>
  )
}

export function CrystalInspectorWorkspace({
  crystal,
  allCrystals,
  elementsBySymbol,
  onSelectCrystal,
  onClose,
  onJumpToElement,
}: {
  crystal: CrystalRecord
  allCrystals: CrystalRecord[]
  elementsBySymbol: Map<string, ElementRecord>
  onSelectCrystal: (id: string) => void
  onClose: () => void
  onJumpToElement: (symbol: string) => void
}) {
  const [compactMode, setCompactMode] = useState(false)
  const [clipToCell, setClipToCell] = useState(false)
  const [repeat, setRepeat] = useState<1 | 2>(1)
  const [showTangency, setShowTangency] = useState(false)
  const [showInterstitial, setShowInterstitial] = useState(false)
  const [isolatedSpeciesLabel, setIsolatedSpeciesLabel] = useState<string | null>(null)
  const [autoRotate, setAutoRotate] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)

  const activeIsolatedLabel = crystal.species.some(
    (sp) => sp.label === isolatedSpeciesLabel,
  )
    ? isolatedSpeciesLabel
    : null

  const currentIdx = allCrystals.findIndex((c) => c.id === crystal.id)
  const prevCrystal = currentIdx > 0 ? allCrystals[currentIdx - 1] : null
  const nextCrystal =
    currentIdx >= 0 && currentIdx < allCrystals.length - 1
      ? allCrystals[currentIdx + 1]
      : null

  const metrics = computeCrystalMetrics(crystal)
  const previewGeom = buildCrystalCellGeometry(crystal, 1)
  const hasInterstitial = previewGeom.interstitialSites.length > 0

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background select-none">
      {/* Top workspace bar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-border bg-panel px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>Catalogue</span>
          </button>

          <span className="h-4 w-px bg-border" aria-hidden="true" />

          <div className="flex min-w-0 items-baseline gap-2">
            <h1 className="truncate text-xs font-semibold text-foreground">
              {crystal.nameFr}
            </h1>
            <span className="shrink-0 text-xs text-zinc-300">
              <ChemFormula value={crystal.displayFormula} />
            </span>
            <span className="hidden truncate text-[11px] text-muted-foreground sm:inline">
              · {crystal.latticeLabelFr}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <span className="mr-1.5 hidden text-[10.5px] tabular-nums text-muted-foreground sm:inline">
            {currentIdx + 1} / {allCrystals.length}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!prevCrystal}
            onClick={() => prevCrystal && onSelectCrystal(prevCrystal.id)}
            aria-label="Cristal précédent"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!nextCrystal}
            onClick={() => nextCrystal && onSelectCrystal(nextCrystal.id)}
            aria-label="Cristal suivant"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.7} />
          </Button>
        </div>
      </div>

      {/* Split 3D viewport + crystallographic inspector */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Left: Interactive 3D unit cell stage */}
        <div className="relative min-h-[320px] min-w-0 flex-1 bg-background">
          <Crystal3DStage
            crystal={crystal}
            compactMode={compactMode}
            clipToCell={clipToCell}
            repeat={repeat}
            showTangency={showTangency}
            showInterstitial={showInterstitial}
            isolatedSpeciesLabel={activeIsolatedLabel}
            autoRotate={autoRotate}
            resetSignal={resetSignal}
            ariaLabel={`Modèle 3D de la maille cristalline de ${crystal.nameFr}`}
          />

          {/* Top-left floating HUD controls */}
          <div className="pointer-events-none absolute left-3 right-14 top-3 z-10 flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-border/80 bg-panel/90 px-3 py-1.5">
              <DualSwitch
                leftLabel="Éclaté"
                rightLabel="Compact"
                checked={compactMode}
                onCheckedChange={setCompactMode}
                ariaLabel="Mode éclaté ou compact"
              />

              <span className="h-3.5 w-px bg-border" aria-hidden="true" />

              <div className="inline-flex items-center gap-1">
                {([1, 2] as const).map((rep) => (
                  <button
                    key={rep}
                    type="button"
                    onClick={() => {
                      setRepeat(rep)
                      if (rep === 2) setClipToCell(false)
                    }}
                    className={cn(
                      'h-5 rounded px-1.5 text-[10.5px] font-medium tabular-nums',
                      repeat === rep
                        ? 'bg-accent text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {rep === 1 ? '1×1×1' : '2×2×2'}
                  </button>
                ))}
              </div>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-lg border border-border/80 bg-panel/90 px-3 py-1.5">
              <label
                title={
                  repeat === 2
                    ? 'Disponible uniquement en maille élémentaire 1×1×1'
                    : 'Couper les sphères aux faces de la maille pour visualiser Z'
                }
                className="inline-flex items-center gap-1.5 text-[11px] font-medium"
              >
                <span
                  className={
                    clipToCell && repeat === 1
                      ? 'text-foreground'
                      : 'text-muted-foreground'
                  }
                >
                  Couper à la maille
                </span>
                <Switch
                  checked={clipToCell && repeat === 1}
                  disabled={repeat === 2}
                  onCheckedChange={setClipToCell}
                  ariaLabel="Couper les atomes aux faces de la maille"
                />
              </label>

              <label
                title="Surligner la direction de tangence des sphères"
                className="inline-flex items-center gap-1.5 text-[11px] font-medium"
              >
                <span
                  className={
                    showTangency && repeat === 1
                      ? 'text-foreground'
                      : 'text-muted-foreground'
                  }
                >
                  Tangence
                </span>
                <Switch
                  checked={showTangency && repeat === 1}
                  disabled={repeat === 2}
                  onCheckedChange={setShowTangency}
                  ariaLabel="Afficher la ligne de tangence"
                />
              </label>

              {hasInterstitial && (
                <label
                  title="Afficher les sites interstitiels (octaédriques bleu, tétraédriques vert)"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium"
                >
                  <span
                    className={
                      showInterstitial && repeat === 1
                        ? 'text-foreground'
                        : 'text-muted-foreground'
                    }
                  >
                    Sites
                  </span>
                  <Switch
                    checked={showInterstitial && repeat === 1}
                    disabled={repeat === 2}
                    onCheckedChange={setShowInterstitial}
                    ariaLabel="Afficher les sites interstitiels"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Top-right camera controls */}
          <div className="absolute right-3 top-3 z-10 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              aria-label={autoRotate ? 'Arrêter la rotation' : 'Rotation automatique'}
              title={autoRotate ? 'Pause' : 'Rotation automatique'}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {autoRotate ? (
                <Pause className="h-3.5 w-3.5" strokeWidth={1.7} />
              ) : (
                <Play className="h-3.5 w-3.5" strokeWidth={1.7} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setResetSignal((n) => n + 1)}
              aria-label="Recentrer la vue 3D"
              title="Recentrer la vue"
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          </div>

          {/* Bottom-left species & geometry legend (click a species to isolate it) */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            {crystal.species.map((sp) => {
              const isIsolated = activeIsolatedLabel === sp.label
              const isDimmed = activeIsolatedLabel !== null && !isIsolated
              return (
                <button
                  key={sp.label}
                  type="button"
                  onClick={() =>
                    setIsolatedSpeciesLabel((prev) =>
                      prev === sp.label ? null : sp.label,
                    )
                  }
                  aria-pressed={isIsolated}
                  title={
                    isIsolated
                      ? 'Réafficher toutes les espèces'
                      : `Isoler ${sp.label}`
                  }
                  className={cn(
                    'pointer-events-auto inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 font-medium',
                    isIsolated
                      ? 'bg-accent text-foreground'
                      : isDimmed
                        ? 'opacity-45 hover:bg-accent/50 hover:opacity-85'
                        : 'hover:bg-accent/60 hover:text-foreground',
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                    style={{ backgroundColor: sp.colorHex }}
                  />
                  <span className="text-zinc-200">
                    <ChemText value={sp.label} />
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    ({formatFrNumber(sp.radiusPm, 0)} pm)
                  </span>
                </button>
              )
            })}
            {showTangency && repeat === 1 && (
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <span className="inline-block h-0.5 w-3 bg-amber-400" />
                <ChemText value={crystal.tangencyFormula} />
              </span>
            )}
            {showInterstitial && repeat === 1 && hasInterstitial && (
              <span className="inline-flex items-center gap-2 text-zinc-300">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rotate-45 bg-sky-400" />
                  Site Oh
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-emerald-400" />
                  Site Td
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Crystallographic calculations & properties */}
        <aside className="w-full shrink-0 overflow-y-auto border-t border-border bg-panel p-4 space-y-4 lg:w-88 lg:border-l lg:border-t-0 xl:w-96">
          {/* Parameters & species links */}
          <div>
            <p className="mb-2 text-[11px] font-medium text-muted-foreground">
              Paramètres cristallographiques
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-[10.5px] text-muted-foreground">Système</dt>
                <dd className="mt-0.5 text-foreground">{crystal.systemFr}</dd>
              </div>
              <div>
                <dt className="text-[10.5px] text-muted-foreground">Type de liaison</dt>
                <dd className="mt-0.5 text-foreground">{crystal.bondTypeFr}</dd>
              </div>
              <div>
                <dt className="text-[10.5px] text-muted-foreground">Paramètre a</dt>
                <dd className="mt-0.5 tabular-nums text-foreground">
                  {formatFrNumber(crystal.aPm, 1)} pm
                </dd>
              </div>
              {crystal.bPm !== undefined && crystal.bPm !== null && (
                <div>
                  <dt className="text-[10.5px] text-muted-foreground">Paramètre b</dt>
                  <dd className="mt-0.5 tabular-nums text-foreground">
                    {formatFrNumber(crystal.bPm, 1)} pm
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[10.5px] text-muted-foreground">
                  {crystal.cPm !== null ? 'Paramètre c' : 'Coordinence'}
                </dt>
                <dd className="mt-0.5 tabular-nums text-foreground">
                  {crystal.cPm !== null
                    ? `${formatFrNumber(crystal.cPm, 1)} pm`
                    : crystal.coordinationLabel}
                </dd>
              </div>
              {crystal.cPm !== null && (
                <div>
                  <dt className="text-[10.5px] text-muted-foreground">Coordinence</dt>
                  <dd className="mt-0.5 text-foreground">{crystal.coordinationLabel}</dd>
                </div>
              )}
              {crystal.alphaDeg !== undefined &&
                crystal.alphaDeg !== null &&
                crystal.alphaDeg !== 90 && (
                  <div>
                    <dt className="text-[10.5px] text-muted-foreground">Angle α = β = γ</dt>
                    <dd className="mt-0.5 tabular-nums text-foreground">
                      {formatFrNumber(crystal.alphaDeg, 1)}°
                    </dd>
                  </div>
                )}
              <div>
                <dt className="text-[10.5px] text-muted-foreground">Volume de la maille</dt>
                <dd className="mt-0.5 tabular-nums text-foreground">
                  {formatFrNumber(metrics.cellVolumeA3, 1)} Å<Sup>3</Sup>
                </dd>
              </div>
            </dl>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {crystal.species.map((sp) => {
                const el = elementsBySymbol.get(sp.symbol)
                return (
                  <button
                    key={sp.label}
                    type="button"
                    onClick={() => el && onJumpToElement(el.symbol)}
                    className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] text-zinc-200 hover:bg-accent hover:text-foreground"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: sp.colorHex }}
                    />
                    <span>
                      <ChemText value={sp.label} />
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      R = {formatFrNumber(sp.radiusPm, 0)} pm
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Multiplicity Z */}
          <div className="border-t border-border/60 pt-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[11px] font-medium text-muted-foreground">
                Multiplicité & tangence
              </p>
              <span className="text-xs font-medium tabular-nums text-foreground">
                Z = {crystal.formulaUnitsZ}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
              <ChemText value={crystal.multiplicityBreakdownFr} />
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Condition de tangence :{' '}
              <span className="font-medium text-zinc-200">
                <ChemText value={crystal.tangencyFormula} />
              </span>
            </p>
          </div>

          {/* Packing efficiency */}
          <div className="border-t border-border/60 pt-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[11px] font-medium text-muted-foreground">
                Compacité C
              </p>
              <span className="text-xs font-medium tabular-nums text-foreground">
                {formatFrNumber(crystal.packingEfficiencyPct, 1)} %
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-zinc-300"
                style={{ width: `${Math.min(100, crystal.packingEfficiencyPct)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              C = (Z · <ChemVar base="V" sub="atomes" />) / <ChemVar base="V" sub="maille" /> —{' '}
              {formatFrNumber(100 - crystal.packingEfficiencyPct, 1)} % de vide interstitiel.
            </p>
          </div>

          {/* Density calculation */}
          <div className="border-t border-border/60 pt-3.5">
            <p className="mb-2 text-[11px] font-medium text-muted-foreground">
              Masse volumique ρ = (Z · M) / (<ChemVar base="N" sub="A" /> ·{' '}
              <ChemVar base="V" sub="maille" />)
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-[10.5px] text-muted-foreground">Calculée (maille)</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                  {formatFrNumber(metrics.theoreticalDensityGPerCm3, 2)} g/cm<Sup>3</Sup>
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] text-muted-foreground">Expérimentale</dt>
                <dd className="mt-0.5 tabular-nums text-zinc-200">
                  {formatFrNumber(crystal.densityGPerCm3, 2)} g/cm<Sup>3</Sup>
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] text-muted-foreground">Masse molaire M</dt>
                <dd className="mt-0.5 tabular-nums text-muted-foreground">
                  {formatFrNumber(crystal.molarMassGPerMol, 2)} g/mol
                </dd>
              </div>
              <div>
                <dt className="text-[10.5px] text-muted-foreground">Fusion / Mohs</dt>
                <dd className="mt-0.5 tabular-nums text-muted-foreground">
                  {crystal.meltingPointC !== null
                    ? `${formatFrNumber(crystal.meltingPointC, 0)} °C`
                    : '—'}
                  {crystal.mohsHardness !== null
                    ? ` · ${formatFrNumber(crystal.mohsHardness, 1)}`
                    : ''}
                </dd>
              </div>
            </dl>
          </div>

          {/* Description & applications */}
          <div className="border-t border-border/60 pt-3.5 pb-2">
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">
              Structure & applications
            </p>
            <p className="text-xs leading-relaxed text-zinc-300">
              <ChemText value={crystal.descriptionFr} />
            </p>
            {crystal.usesFr && (
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                <ChemText value={crystal.usesFr} />
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
