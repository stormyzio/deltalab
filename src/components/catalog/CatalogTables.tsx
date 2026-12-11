import type { RefObject } from 'react'
import { Plus } from 'lucide-react'
import type {
  CatalogReactionRecord,
  CatalogSolutionRecord,
  CatalogSpeciesRecord,
  VesselRecord,
} from '../../../shared/chemistry.ts'
import {
  PH_CHAR_LABEL,
  REACTION_CATEGORY_LABEL,
  SPECIES_KIND_LABEL,
  STATE_META,
  formatCapacityMl,
  formatDensity,
  formatFrNumber,
} from '@/lib/chemistry-ui'
import { formatChargeLabel } from '@/lib/chemistry-calc'
import { describeWaterBehavior } from '@/lib/water-behavior'
import { cn } from '@/lib/utils'
import { ChemFormula, ChemText } from '@/components/ui/chem-text'
import { DEFAULT_SPECIES_COLUMNS, SPECIES_COLUMNS } from '@/lib/column-visibility'
import { InfiniteScrollSentinel } from '@/components/ui/infinite-scroll-sentinel'
import { VesselArtwork } from '@/components/VesselArtwork'
import { type ReactionSpawnSetup, type SortDir, SortTh } from './CatalogShared'
export { ReactionConstantsTables } from './ReactionConstantsTables'

const FALLBACK_SPECIES_COLS = new Set(DEFAULT_SPECIES_COLUMNS)

export function SpeciesCatalogTable({
  displayedSpecies,
  totalFilteredCount,
  selectedSpeciesId,
  sortKey,
  sortDir,
  onSort,
  onSelect,
  onLoadMore,
  scrollRootRef,
  visibleColumns = FALLBACK_SPECIES_COLS,
}: {
  displayedSpecies: CatalogSpeciesRecord[]
  totalFilteredCount: number
  selectedSpeciesId: string | null
  sortKey: string
  sortDir: SortDir
  onSort: (k: string) => void
  onSelect: (id: string) => void
  onLoadMore: () => void
  scrollRootRef?: RefObject<HTMLElement | null>
  visibleColumns?: Set<string>
}) {
  const activeCols = SPECIES_COLUMNS.filter((c) => visibleColumns.has(c.id))

  const renderSpeciesCell = (sp: CatalogSpeciesRecord, colId: string) => {
    switch (colId) {
      case 'kind':
        return (
          <span className="text-muted-foreground">
            {sp.families[0] ?? SPECIES_KIND_LABEL[sp.kind]}
          </span>
        )
      case 'mass':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatFrNumber(sp.molarMass, 2)} g/mol
          </span>
        )
      case 'solubility': {
        const wb = describeWaterBehavior(sp)
        return (
          <span
            className={cn(
              'text-[10.5px] tabular-nums',
              wb.isEffectivelySoluble ? 'text-zinc-200' : 'text-muted-foreground',
            )}
          >
            {wb.tierLabel}
            {wb.valueLabel && (
              <span className="ml-1.5 text-muted-foreground">{wb.valueLabel}</span>
            )}
          </span>
        )
      }
      case 'dissolution':
        return (
          <span className="text-[11px] text-muted-foreground">
            {sp.dissolutionProducts.length > 0
              ? sp.dissolutionProducts.map((p, idx) => (
                  <span key={p.speciesId}>
                    {idx > 0 && ' + '}
                    {p.stoichiometry > 1 ? `${p.stoichiometry} ` : ''}
                    <ChemFormula value={p.displayFormula} />
                  </span>
                ))
              : '—'}
          </span>
        )
      case 'meltingPointC':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {sp.meltingPointC !== null ? `${formatFrNumber(sp.meltingPointC, 1)} °C` : '—'}
          </span>
        )
      case 'boilingPointC':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {sp.boilingPointC !== null ? `${formatFrNumber(sp.boilingPointC, 1)} °C` : '—'}
          </span>
        )
      case 'densityGPerCm3':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {sp.densityGPerCm3 !== null ? (
              <ChemText value={formatDensity(sp.densityGPerCm3, sp.standardState)} />
            ) : (
              '—'
            )}
          </span>
        )
      case 'charge':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {sp.charge === 0 ? '0' : formatChargeLabel(sp.charge)}
          </span>
        )
      case 'state':
        return (
          <span className="text-[11px] text-muted-foreground">
            {sp.kind === 'ion' ? 'En sol.' : STATE_META[sp.standardState].labelFr}
          </span>
        )
      case 'phCharacter':
        return (
          <span className="text-[11px] text-muted-foreground">
            {PH_CHAR_LABEL[sp.phCharacter] ?? sp.phCharacter}
          </span>
        )
      case 'casNumber':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {sp.casNumber ?? '—'}
          </span>
        )
      case 'popularity':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {sp.popularity}
          </span>
        )
      default:
        return '—'
    }
  }

  return (
    <>
      <table className="w-full min-w-max border-collapse text-left text-[10.5px] md:text-xs">
        <thead className="sticky top-0 z-10 border-b border-border bg-panel/95 text-[10px] text-muted-foreground md:text-[11px]">
          <tr>
            <SortTh label="Formule" activeKey={sortKey} colKey="formula" dir={sortDir} onSort={onSort} className="w-20 pl-2.5 pr-1.5 md:w-36 md:pl-4 md:pr-4" />
            <SortTh label="Nom" activeKey={sortKey} colKey="name" dir={sortDir} onSort={onSort} className="min-w-[105px] px-2 md:min-w-[200px] md:px-4" />
            {activeCols.map((col, idx) => {
              const isLast = idx === activeCols.length - 1
              const headerLabel =
                col.id === 'solubility' ? (
                  <>
                    Solubilité <ChemFormula value="H2O" />
                  </>
                ) : (
                  col.label
                )
              return col.sortKey ? (
                <SortTh
                  key={col.id}
                  label={headerLabel}
                  activeKey={sortKey}
                  colKey={col.sortKey}
                  dir={sortDir}
                  onSort={onSort}
                  align={col.align}
                  className={cn(col.widthClass, isLast && 'pr-2.5 md:pr-4')}
                />
              ) : (
                <th
                  key={col.id}
                  className={cn(
                    'whitespace-nowrap px-2 py-1.5 font-medium md:px-3 md:py-2',
                    col.align === 'right' && 'text-right',
                    col.widthClass,
                    isLast && 'pr-2.5 md:pr-4',
                  )}
                >
                  {headerLabel}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {displayedSpecies.map((sp) => {
            const isSel = selectedSpeciesId === sp.id
            const dotColor = sp.solutionColorHex ?? (sp.isSolvent ? '#bae6fd' : null)
            return (
              <tr
                key={sp.id}
                data-press-row=""
                onClick={() => onSelect(sp.id)}
                className={cn(isSel ? 'bg-accent/80' : 'hover:bg-accent/40')}
              >
                <td className="whitespace-nowrap py-1.5 pl-2.5 pr-1.5 font-medium text-foreground md:py-2.5 md:pl-4 md:pr-4">
                  <div className="flex min-w-0 items-center gap-1 md:gap-1.5">
                    {dotColor && (
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full md:h-2 md:w-2"
                        style={{ backgroundColor: dotColor }}
                      />
                    )}
                    <span className="truncate text-[11px] font-semibold tracking-tight md:text-[13px]">
                      <ChemFormula value={sp.displayFormula} />
                    </span>
                    {sp.kind !== 'ion' && (
                      <span className="shrink-0 text-[9px] text-muted-foreground md:text-[9.5px]">
                        {STATE_META[sp.standardState].tag}
                      </span>
                    )}
                  </div>
                </td>
                <td className="max-w-[125px] truncate px-2 py-1.5 text-zinc-200 md:max-w-[260px] md:px-4 md:py-2.5">
                  {sp.nameFr}
                </td>
                {activeCols.map((col, idx) => (
                  <td
                    key={col.id}
                    className={cn(
                      'whitespace-nowrap px-2 py-1.5 md:px-3 md:py-2.5',
                      col.align === 'right' && 'text-right',
                      idx === activeCols.length - 1 && 'pr-2.5 md:pr-4',
                    )}
                  >
                    {renderSpeciesCell(sp, col.id)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>

      <InfiniteScrollSentinel
        hasMore={totalFilteredCount > displayedSpecies.length}
        onLoadMore={onLoadMore}
        scrollRootRef={scrollRootRef}
        loadedCount={displayedSpecies.length}
        totalCount={totalFilteredCount}
      />
    </>
  )
}

export function SolutionsCatalogTable({
  solutions,
  selectedSolutionId,
  sortKey,
  sortDir,
  onSort,
  onSelect,
  onSpawnSolution,
}: {
  solutions: CatalogSolutionRecord[]
  selectedSolutionId: string | null
  sortKey: string
  sortDir: SortDir
  onSort: (k: string) => void
  onSelect: (id: string) => void
  onSpawnSolution?: (sol: CatalogSolutionRecord) => void
}) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-[10.5px] md:text-xs">
      <thead className="sticky top-0 z-10 border-b border-border bg-panel/95 text-[10px] text-muted-foreground md:text-[11px]">
        <tr>
          <SortTh label="Solution" activeKey={sortKey} colKey="name" dir={sortDir} onSort={onSort} className="pl-2.5 md:pl-4" />
          <SortTh label="Formule aqueuse" activeKey={sortKey} colKey="formula" dir={sortDir} onSort={onSort} className="w-28 md:w-44" />
          <th className="hidden w-32 whitespace-nowrap px-3 py-2 font-medium md:table-cell">Soluté</th>
          <SortTh label="pH" activeKey={sortKey} colKey="ph" dir={sortDir} onSort={onSort} align="right" className="w-11 pr-2 md:w-16 md:pr-3" />
          {onSpawnSolution && (
            <th className="w-24 whitespace-nowrap py-2 pl-2 pr-4 text-right font-medium" />
          )}
        </tr>
      </thead>
      <tbody className="divide-y divide-border/50">
        {solutions.map((sol) => {
          const isSel = selectedSolutionId === sol.id
          return (
            <tr
              key={sol.id}
              data-press-row=""
              onClick={() => onSelect(sol.id)}
              className={cn(isSel ? 'bg-accent/80' : 'hover:bg-accent/40')}
            >
              <td className="py-1.5 pl-2.5 pr-2 font-medium text-foreground md:py-2.5 md:pl-4 md:pr-3">
                <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full border border-white/15 md:h-2.5 md:w-2.5"
                    style={{ backgroundColor: sol.colorHex ?? '#bae6fd' }}
                  />
                  <span className="truncate">{sol.nameFr}</span>
                </div>
              </td>
              <td className="truncate px-2 py-1.5 text-[10.5px] text-zinc-200 md:px-3 md:py-2.5 md:text-[11.5px]">
                <ChemFormula value={sol.formulaLabel} />
              </td>
              <td className="hidden whitespace-nowrap px-3 py-2.5 text-muted-foreground md:table-cell">
                {sol.soluteFormulas.map((f, idx) => (
                  <span key={`${sol.id}-s-${idx}`}>
                    {idx > 0 && ' + '}
                    <ChemFormula value={f} />
                  </span>
                ))}
              </td>
              <td
                className={cn(
                  'whitespace-nowrap py-1.5 pl-2 pr-2 text-right text-[10px] tabular-nums md:py-2.5 md:pl-3 md:pr-3 md:text-[11px]',
                  sol.phEstimate === null ? 'text-muted-foreground' : 'text-zinc-200',
                )}
              >
                {sol.phEstimate !== null ? formatFrNumber(sol.phEstimate, 1) : '—'}
              </td>
              {onSpawnSolution && (
                <td className="whitespace-nowrap py-1.5 pl-2 pr-4 text-right">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSpawnSolution(sol)
                    }}
                    className="inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded px-2 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <Plus className="h-3 w-3 shrink-0" strokeWidth={1.7} />
                    <span>Paillasse</span>
                  </button>
                </td>
              )}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function NamedReactionsTable({
  reactions,
  selectedReactionId,
  sortKey,
  sortDir,
  onSort,
  onSelect,
  onSpawnReactionSetup,
}: {
  reactions: CatalogReactionRecord[]
  selectedReactionId: string | null
  sortKey: string
  sortDir: SortDir
  onSort: (k: string) => void
  onSelect: (id: string) => void
  onSpawnReactionSetup?: (setup: ReactionSpawnSetup) => void
}) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-[10.5px] md:text-xs">
      <thead className="sticky top-0 z-10 border-b border-border bg-panel/95 text-[10px] text-muted-foreground md:text-[11px]">
        <tr>
          <SortTh label="Réaction" activeKey={sortKey} colKey="name" dir={sortDir} onSort={onSort} className="w-[34%] pl-2.5 md:w-[28%] md:pl-4" />
          <th className="hidden w-28 whitespace-nowrap px-3 py-2 font-medium sm:table-cell">Type</th>
          <th className="whitespace-nowrap px-2 py-1.5 font-medium md:px-3 md:py-2">Équation</th>
          <th className="hidden w-24 whitespace-nowrap px-3 py-2 font-medium md:table-cell">Milieu</th>
          {onSpawnReactionSetup && (
            <th className="w-28 whitespace-nowrap px-3 py-2 pr-4 text-right font-medium">Simulation</th>
          )}
        </tr>
      </thead>
      <tbody className="divide-y divide-border/50">
        {reactions.map((rxn) => {
          const isSel = selectedReactionId === rxn.id
          return (
            <tr
              key={rxn.id}
              data-press-row=""
              onClick={() => onSelect(rxn.id)}
              className={cn(isSel ? 'bg-accent/80' : 'hover:bg-accent/40')}
            >
              <td className="truncate py-1.5 pl-2.5 pr-2 font-medium text-foreground md:py-2.5 md:pl-4 md:pr-3">{rxn.nameFr}</td>
              <td className="hidden whitespace-nowrap px-3 py-2.5 text-[11px] text-muted-foreground sm:table-cell">
                {REACTION_CATEGORY_LABEL[rxn.category] ?? rxn.category}
              </td>
              <td className="px-2 py-1.5 text-[10.5px] text-zinc-200 md:px-3 md:py-2.5 md:text-[11.5px]">
                <ChemFormula value={rxn.equationDisplay} />
              </td>
              <td className="hidden whitespace-nowrap px-3 py-2.5 text-muted-foreground md:table-cell">
                {rxn.medium === 'aqueous'
                  ? 'Aqueux'
                  : rxn.medium === 'gas'
                    ? 'Gazeux'
                    : rxn.medium === 'solid'
                      ? 'Solide'
                      : 'Tout milieu'}
              </td>
              {onSpawnReactionSetup && (
                <td className="whitespace-nowrap py-2 pl-2 pr-4 text-right">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSpawnReactionSetup({
                        titleFr: rxn.nameFr,
                        medium: rxn.medium,
                        reactants: rxn.reactants.map((r) => ({
                          speciesId: r.speciesId,
                          stoichiometry: r.stoichiometry,
                        })),
                      })
                    }}
                    className="inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded px-2 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <Plus className="h-3 w-3 shrink-0" strokeWidth={1.7} />
                    <span>Paillasse</span>
                  </button>
                </td>
              )}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function VesselsCatalogTable({
  vessels,
  selectedVesselId,
  sortKey,
  sortDir,
  onSort,
  onSelect,
}: {
  vessels: VesselRecord[]
  selectedVesselId: string | null
  sortKey: string
  sortDir: SortDir
  onSort: (k: string) => void
  onSelect: (id: string) => void
}) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-[10.5px] md:text-xs">
      <thead className="sticky top-0 z-10 border-b border-border bg-panel/95 text-[10px] text-muted-foreground md:text-[11px]">
        <tr>
          <SortTh label="Verrerie" activeKey={sortKey} colKey="name" dir={sortDir} onSort={onSort} className="w-32 pl-2.5 md:w-52 md:pl-4" />
          <SortTh label="Capacité" activeKey={sortKey} colKey="capacity" dir={sortDir} onSort={onSort} align="right" className="w-20 md:w-32" />
          <th className="whitespace-nowrap px-2 py-1.5 font-medium md:px-3 md:py-2">Usage</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border/50">
        {vessels.map((v) => {
          const isSel = selectedVesselId === v.id
          return (
            <tr
              key={v.id}
              data-press-row=""
              onClick={() => onSelect(v.id)}
              className={cn(isSel ? 'bg-accent/80' : 'hover:bg-accent/40')}
            >
              <td className="whitespace-nowrap py-1.5 pl-2.5 pr-2 font-medium text-foreground md:py-2.5 md:pl-4 md:pr-3">
                <div className="flex items-center gap-1.5 md:gap-2.5">
                  <VesselArtwork
                    vesselType={v.vesselType}
                    fillRatio={0}
                    liquidColorHex={null}
                    liquidOpacity={0}
                    size="sm"
                    className="h-6 w-5 shrink-0 md:h-7 md:w-6"
                  />
                  <span className="truncate">{v.nameFr}</span>
                </div>
              </td>
              <td className="whitespace-nowrap px-2 py-1.5 text-right text-[10px] tabular-nums text-zinc-200 md:px-3 md:py-2.5 md:text-[11px]">
                {v.availableCapacitiesMl.length > 1
                  ? `${formatCapacityMl(v.availableCapacitiesMl[0])} – ${formatCapacityMl(v.availableCapacitiesMl[v.availableCapacitiesMl.length - 1])}`
                  : formatCapacityMl(v.capacityMl)}
              </td>
              <td className="truncate px-2 py-1.5 text-muted-foreground md:whitespace-normal md:px-3 md:py-2.5">{v.descriptionShort}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
