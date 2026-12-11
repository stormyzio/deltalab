import type { ReactNode } from 'react'
import type {
  FullCatalogResponse,
  ReactionConstantsResponse,
  SpeciesKind,
} from '../../../shared/chemistry.ts'
import { ChemFormula } from '@/components/ui/chem-text'
import { Separator } from '@/components/ui/separator'
import {
  type CatalogSection,
  FilterChip,
  type ReactionSubTab,
} from './CatalogShared'

interface CatalogFilterBarProps {
  section: CatalogSection
  catalog: FullCatalogResponse
  reactionConstants: ReactionConstantsResponse | null
  speciesKindFilter: SpeciesKind | 'all'
  onSpeciesKindFilter: (val: SpeciesKind | 'all') => void
  solubilityFilter: 'all' | 'soluble' | 'insoluble'
  onSolubilityFilter: (val: 'all' | 'soluble' | 'insoluble') => void
  solutionPhFilter: 'all' | 'acid' | 'neutral' | 'base' | 'colored'
  onSolutionPhFilter: (val: 'all' | 'acid' | 'neutral' | 'base' | 'colored') => void
  reactionSubTab: ReactionSubTab
  onReactionSubTab: (val: ReactionSubTab) => void
  alloyFamilyFilter?: string
  onAlloyFamilyFilter?: (val: string) => void
  alloyFamilies?: string[]
  crystalBondFilter?: 'all' | 'Métallique' | 'Ionique' | 'Covalent'
  onCrystalBondFilter?: (val: 'all' | 'Métallique' | 'Ionique' | 'Covalent') => void
  crystalSystemFilter?: string
  onCrystalSystemFilter?: (val: string) => void
  crystalSystems?: string[]
  activeCount: number
  columnPickerSlot?: ReactNode
}

export function CatalogFilterBar({
  section,
  catalog,
  reactionConstants,
  speciesKindFilter,
  onSpeciesKindFilter,
  solubilityFilter,
  onSolubilityFilter,
  solutionPhFilter,
  onSolutionPhFilter,
  reactionSubTab,
  onReactionSubTab,
  alloyFamilyFilter = 'all',
  onAlloyFamilyFilter,
  alloyFamilies = [],
  crystalBondFilter = 'all',
  onCrystalBondFilter,
  crystalSystemFilter = 'all',
  onCrystalSystemFilter,
  crystalSystems = [],
  activeCount,
  columnPickerSlot,
}: CatalogFilterBarProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background px-2.5 py-1 select-none md:flex-wrap md:px-4 md:py-1.5">
      <div className="no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-x-auto md:flex-wrap">
        {section === 'species' && (
          <>
            {(
              [
                ['all', 'Toutes'],
                ['molecule', 'Molécules'],
                ['ionic_compound', 'Composés ioniques'],
                ['ion', 'Ions'],
                ['element_substance', 'Corps simples'],
              ] as const
            ).map(([val, label]) => (
              <FilterChip
                key={val}
                active={speciesKindFilter === val}
                onClick={() => onSpeciesKindFilter(val)}
              >
                {label}
              </FilterChip>
            ))}
            <Separator orientation="vertical" className="mx-1.5 h-3.5" />
            <FilterChip
              active={solubilityFilter === 'all'}
              onClick={() => onSolubilityFilter('all')}
            >
              Toute solubilité
            </FilterChip>
            <FilterChip
              active={solubilityFilter === 'soluble'}
              onClick={() => onSolubilityFilter('soluble')}
            >
              Solubles <ChemFormula value="H2O" />
            </FilterChip>
            <FilterChip
              active={solubilityFilter === 'insoluble'}
              onClick={() => onSolubilityFilter('insoluble')}
            >
              Insolubles
            </FilterChip>
          </>
        )}

        {section === 'solutions' &&
          (
            [
              ['all', 'Toutes'],
              ['acid', 'Acides'],
              ['neutral', 'Neutres'],
              ['base', 'Basiques'],
              ['colored', 'Colorées'],
            ] as const
          ).map(([val, label]) => (
            <FilterChip
              key={val}
              active={solutionPhFilter === val}
              onClick={() => onSolutionPhFilter(val)}
            >
              {label}
            </FilterChip>
          ))}

        {section === 'reactions' &&
          (
            [
              ['named', `Nommées (${catalog.reactions.length})`],
              [
                'redox',
                `Couples redox E° (${reactionConstants?.redoxCouples.length ?? catalog.summary.redoxCouplesCount ?? 0})`,
              ],
              [
                'ks',
                `Solubilité pKs (${reactionConstants?.solubilityProducts.length ?? catalog.summary.solubilityProductsCount ?? 0})`,
              ],
              [
                'pka',
                `Acide / Base pKa (${reactionConstants?.acidBaseCouples.length ?? catalog.summary.acidBaseCouplesCount ?? 0})`,
              ],
            ] as const
          ).map(([tabId, label]) => (
            <FilterChip
              key={tabId}
              active={reactionSubTab === tabId}
              onClick={() => onReactionSubTab(tabId)}
            >
              {label}
            </FilterChip>
          ))}

        {section === 'vessels' && (
          <span className="text-[11px] text-muted-foreground">
            Verrerie disponible dans la boîte à outils
          </span>
        )}

        {section === 'alloys' && onAlloyFamilyFilter && (
          <>
            <FilterChip
              active={alloyFamilyFilter === 'all'}
              onClick={() => onAlloyFamilyFilter('all')}
            >
              Toutes familles
            </FilterChip>
            {alloyFamilies.map((fam) => (
              <FilterChip
                key={fam}
                active={alloyFamilyFilter === fam}
                onClick={() => onAlloyFamilyFilter(fam)}
              >
                {fam}
              </FilterChip>
            ))}
          </>
        )}

        {section === 'crystals' &&
          onCrystalBondFilter &&
          onCrystalSystemFilter && (
            <>
              {(
                [
                  ['all', 'Toutes liaisons'],
                  ['Métallique', 'Métalliques'],
                  ['Ionique', 'Ioniques'],
                  ['Covalent', 'Covalents'],
                ] as const
              ).map(([val, label]) => (
                <FilterChip
                  key={val}
                  active={crystalBondFilter === val}
                  onClick={() => onCrystalBondFilter(val)}
                >
                  {label}
                </FilterChip>
              ))}
              <Separator orientation="vertical" className="mx-1.5 h-3.5" />
              <FilterChip
                active={crystalSystemFilter === 'all'}
                onClick={() => onCrystalSystemFilter('all')}
              >
                Tous systèmes
              </FilterChip>
              {crystalSystems.map((sys) => (
                <FilterChip
                  key={sys}
                  active={crystalSystemFilter === sys}
                  onClick={() => onCrystalSystemFilter(sys)}
                >
                  {sys}
                </FilterChip>
              ))}
            </>
          )}
      </div>

      <div className="flex shrink-0 items-center gap-1 md:gap-1.5">
        <span className="inline-block min-w-[68px] shrink-0 whitespace-nowrap text-right text-[10px] tabular-nums text-muted-foreground md:min-w-[88px] md:text-[10.5px]">
          {activeCount} résultat{activeCount > 1 ? 's' : ''}
        </span>
        {columnPickerSlot}
      </div>
    </div>
  )
}
