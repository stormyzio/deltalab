import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { ElementRecord } from '../../../shared/chemistry.ts'
import { getElementMassNumber } from '@/lib/chemistry-calc'
import {
  CATEGORY_META,
  formatFrNumber,
} from '@/lib/chemistry-ui'
import { cn } from '@/lib/utils'
import { ChemText } from '@/components/ui/chem-text'
import {
  DEFAULT_PERIODIC_RANKING_COLUMNS,
  PERIODIC_RANKING_COLUMNS,
  type RankingSortKey,
  type SortDir,
  formatRankingCellDensity,
  formatRankingCellTemp,
} from './periodic-helpers'

function RankTh({
  label,
  colKey,
  activeKey,
  dir,
  onSort,
  align = 'left',
  className,
}: {
  label: string
  colKey: RankingSortKey
  activeKey: RankingSortKey
  dir: SortDir
  onSort: (k: RankingSortKey) => void
  align?: 'left' | 'right'
  className?: string
}) {
  const isActive = activeKey === colKey
  return (
    <th
      className={cn(
        'whitespace-nowrap px-2 py-1.5 font-medium md:px-3 md:py-2',
        align === 'right' && 'text-right',
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onSort(colKey)}
        className={cn(
          'inline-flex items-center gap-1 whitespace-nowrap hover:text-foreground',
          align === 'right' && 'flex-row-reverse',
          isActive && 'text-foreground',
        )}
      >
        <span>{label}</span>
        {isActive ? (
          dir === 'asc' ? (
            <ArrowUp className="h-3 w-3 shrink-0" />
          ) : (
            <ArrowDown className="h-3 w-3 shrink-0" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 shrink-0 opacity-35" />
        )}
      </button>
    </th>
  )
}

interface PeriodicRankingTableProps {
  elements: ElementRecord[]
  selectedZ: number | null
  exactMatchZSet: Set<number>
  sortKey: RankingSortKey
  sortDir: SortDir
  onSort: (k: RankingSortKey) => void
  onSelectZ: (z: number) => void
  visibleColumns?: Set<string>
}

const FALLBACK_RANKING_COLS = new Set(DEFAULT_PERIODIC_RANKING_COLUMNS)

export function PeriodicRankingTable({
  elements,
  selectedZ,
  exactMatchZSet,
  sortKey,
  sortDir,
  onSort,
  onSelectZ,
  visibleColumns = FALLBACK_RANKING_COLS,
}: PeriodicRankingTableProps) {
  const activeCols = PERIODIC_RANKING_COLUMNS.filter((c) => visibleColumns.has(c.id))

  const renderCell = (el: ElementRecord, colId: string) => {
    switch (colId) {
      case 'configuration':
        return (
          <span className="text-[10.5px] text-muted-foreground">
            {el.electronConfiguration}
          </span>
        )
      case 'atomicMass':
        return (
          <span className="text-[11px] tabular-nums text-zinc-200">
            {formatFrNumber(el.atomicMass, 3)}
          </span>
        )
      case 'massNumber':
        return (
          <span className="text-[11px] tabular-nums text-zinc-200">
            {getElementMassNumber(el.atomicNumber, el.atomicMass)}
          </span>
        )
      case 'electronegativity':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {el.electronegativity !== null ? formatFrNumber(el.electronegativity, 2) : '—'}
          </span>
        )
      case 'atomicRadiusPm':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {el.atomicRadiusPm !== null ? `${el.atomicRadiusPm} pm` : '—'}
          </span>
        )
      case 'vdwRadiusPm':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {el.vdwRadiusPm !== null ? `${el.vdwRadiusPm} pm` : '—'}
          </span>
        )
      case 'ionizationEnergyKjMol':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {el.ionizationEnergyKjMol !== null
              ? `${formatFrNumber(el.ionizationEnergyKjMol, 0)} kJ`
              : '—'}
          </span>
        )
      case 'electronAffinityKjMol':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {el.electronAffinityKjMol !== null
              ? `${formatFrNumber(el.electronAffinityKjMol, 1)} kJ`
              : '—'}
          </span>
        )
      case 'meltingPointC':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatRankingCellTemp(el.meltingPointC)}
          </span>
        )
      case 'boilingPointC':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatRankingCellTemp(el.boilingPointC)}
          </span>
        )
      case 'densityGPerCm3':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {el.densityGPerCm3 !== null ? (
              <ChemText value={formatRankingCellDensity(el)} />
            ) : (
              '—'
            )}
          </span>
        )
      case 'valenceElectrons':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {el.valenceElectrons}
          </span>
        )
      case 'block':
        return (
          <span className="text-[11px] text-muted-foreground">
            {el.block}
          </span>
        )
      case 'discoveryYear':
        return (
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {el.discoveryYear ?? 'Antiq.'}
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
          <RankTh label="Z" colKey="atomicNumber" activeKey={sortKey} dir={sortDir} onSort={onSort} className="w-9 pl-2.5 pr-1 md:w-14 md:pl-4" />
          <th className="w-11 whitespace-nowrap px-1.5 py-1.5 font-medium md:w-16 md:px-2 md:py-2">Sym.</th>
          <RankTh label="Élément" colKey="name" activeKey={sortKey} dir={sortDir} onSort={onSort} className="min-w-[92px] md:min-w-[130px]" />
          {activeCols.map((col) =>
            col.sortKey ? (
              <RankTh
                key={col.id}
                label={col.label}
                colKey={col.sortKey}
                activeKey={sortKey}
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
        </tr>
      </thead>
      <tbody className="divide-y divide-border/50">
        {elements.map((el) => {
          const isSel = selectedZ === el.atomicNumber
          const isExact = exactMatchZSet.has(el.atomicNumber)
          const cat = CATEGORY_META[el.category]
          return (
            <tr
              key={el.atomicNumber}
              data-press-row=""
              onClick={() => onSelectZ(el.atomicNumber)}
              className={cn(
                isExact
                  ? 'bg-sky-500/15 hover:bg-sky-500/20'
                  : isSel
                    ? 'bg-accent/80'
                    : 'hover:bg-accent/40',
              )}
            >
              <td className="whitespace-nowrap py-1.5 pl-2.5 pr-1 text-[10px] tabular-nums text-muted-foreground md:py-2 md:pl-4 md:pr-2 md:text-[11px]">
                {el.atomicNumber}
              </td>
              <td className="whitespace-nowrap px-1.5 py-1.5 md:px-2 md:py-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 font-semibold md:gap-1.5',
                    isExact ? 'text-sky-300' : 'text-foreground',
                  )}
                  style={!isExact ? { color: cat.accentHex } : undefined}
                >
                  {el.symbol}
                </span>
              </td>
              <td className="max-w-[110px] truncate px-2 py-1.5 text-zinc-200 md:max-w-none md:px-3 md:py-2">{el.nameFr}</td>
              {activeCols.map((col) => (
                <td
                  key={col.id}
                  className={cn(
                    'whitespace-nowrap px-2 py-1.5 md:px-3 md:py-2',
                    col.align === 'right' && 'text-right',
                    col.id === 'discoveryYear' && 'pr-2.5 md:pr-4',
                  )}
                >
                  {renderCell(el, col.id)}
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
