import {
  ArrowLeftRight,
  Atom,
  BatteryCharging,
  Beaker,
  Blocks,
  Box,
  Database,
  Droplets,
  EyeOff,
  FlaskConical,
  Focus,
  Gem,
  Grid3x3,
  Keyboard,
  PanelRight,
  Radiation,
  Scale,
  Share2,
} from 'lucide-react'
import type { CatalogSummary } from '../../shared/chemistry.ts'
import { HIDDEN_FEATURES, HIDDEN_FEATURES_LIST } from '@/lib/feature-flags'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ChemVar } from '@/components/ui/chem-text'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DeltaLabLogo } from '@/components/DeltaLabLogo'

export type AppView =
  | 'workbench'
  | 'lewis'
  | 'equations'
  | 'periodic'
  | 'radioactivity'
  | 'cell'
  | 'cohesion'
  | 'species'
  | 'solutions'
  | 'reactions'
  | 'vessels'
  | 'alloys'
  | 'crystals'
  | 'lens'

const MOBILE_VIEW_TITLES: Partial<Record<AppView, string>> = {
  periodic: 'Tableau périodique',
  equations: 'Équations',
  cohesion: 'Cohésion & Dissolution',
  radioactivity: 'Radioactivité',
  species: 'Espèces',
  solutions: 'Solutions',
  reactions: 'Réactions',
  vessels: 'Verrerie',
  alloys: 'Alliages',
  crystals: 'Cristaux',
  lens: 'Lentille mince',
}

interface HeaderProps {
  activeView: AppView
  onViewChange: (view: AppView) => void
  summary: CatalogSummary | null
  mobilePanelOpen: boolean
  onToggleMobilePanel: () => void
  isMobile?: boolean
}

export function Header({
  activeView,
  onViewChange,
  summary,
  mobilePanelOpen,
  onToggleMobilePanel,
  isMobile = false,
}: HeaderProps) {
  const mobileTitle = MOBILE_VIEW_TITLES[activeView]

  return (
    <header className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-border bg-panel px-3 select-none md:h-11">
      {/* Brand mark + primary view switcher */}
      <div className="flex min-w-0 items-center gap-2 md:gap-2.5">
        <button
          type="button"
          onClick={() => onViewChange(isMobile ? 'periodic' : 'workbench')}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md py-0.5 text-left transition-opacity hover:opacity-90 md:gap-2"
        >
          <DeltaLabLogo className="h-[22px] w-[22px] md:h-[26px] md:w-[26px]" />
          <span className="text-[12.5px] font-semibold tracking-tight text-foreground md:text-[13px]">
            DeltaLab
          </span>
        </button>

        {mobileTitle && (
          <span className="truncate border-l border-border pl-2 text-[11px] font-medium text-muted-foreground md:hidden">
            {mobileTitle}
          </span>
        )}

        <Separator orientation="vertical" className="hidden h-4 md:block" />

        <nav aria-label="Navigation principale" className="hidden min-w-0 items-center gap-0.5 overflow-x-auto md:flex">
          <button
            type="button"
            onClick={() => onViewChange('workbench')}
            aria-current={activeView === 'workbench' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'workbench'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <FlaskConical className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Paillasse</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('lewis')}
            aria-current={activeView === 'lewis' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'lewis'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Share2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Lewis</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('equations')}
            aria-current={activeView === 'equations' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'equations'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Scale className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Équations</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('periodic')}
            aria-current={activeView === 'periodic' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'periodic'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Grid3x3 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span className="hidden lg:inline">Tableau périodique</span>
            <span className="lg:hidden">Tableau</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('radioactivity')}
            aria-current={activeView === 'radioactivity' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'radioactivity'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Radiation className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Radioactivité</span>
          </button>

          {!HIDDEN_FEATURES.cell && (
            <button
              type="button"
              onClick={() => onViewChange('cell')}
              aria-current={activeView === 'cell' ? 'page' : undefined}
              className={cn(
                'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
                activeView === 'cell'
                  ? 'bg-accent text-foreground'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
              )}
            >
              <BatteryCharging className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span>Pile</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onViewChange('cohesion')}
            aria-current={activeView === 'cohesion' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'cohesion'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Blocks className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Cohésion</span>
          </button>

          <Separator orientation="vertical" className="mx-1.5 h-4 shrink-0" />

          <button
            type="button"
            onClick={() => onViewChange('species')}
            aria-current={activeView === 'species' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'species'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Atom className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Espèces</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('solutions')}
            aria-current={activeView === 'solutions' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'solutions'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Droplets className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Solutions</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('reactions')}
            aria-current={activeView === 'reactions' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'reactions'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Réactions</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('vessels')}
            aria-current={activeView === 'vessels' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'vessels'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Beaker className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Verrerie</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('alloys')}
            aria-current={activeView === 'alloys' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'alloys'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Box className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Alliages</span>
          </button>

          <button
            type="button"
            onClick={() => onViewChange('crystals')}
            aria-current={activeView === 'crystals' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'crystals'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Gem className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Cristaux</span>
          </button>

          <Separator orientation="vertical" className="mx-1.5 h-4 shrink-0" />

          <button
            type="button"
            onClick={() => onViewChange('lens')}
            aria-current={activeView === 'lens' ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium',
              activeView === 'lens'
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
            )}
          >
            <Focus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>Lentille</span>
          </button>
        </nav>
      </div>

      {/* Reserved center slot for upcoming experiment modules */}
      <div className="flex-1" />

      {/* Minimal icon toolbar */}
      <div className="flex shrink-0 items-center gap-1">
        {/* Database status popover */}
        <Popover>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1.5 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                  aria-label="État de la base de données"
                >
                  <span
                    className={
                      summary
                        ? 'h-1.5 w-1.5 rounded-full bg-emerald-400'
                        : 'h-1.5 w-1.5 rounded-full bg-zinc-600'
                    }
                  />
                  <Database className="h-3.5 w-3.5" strokeWidth={1.6} />
                  {summary && (
                    <span className="hidden tabular-nums sm:inline">
                      {summary.speciesCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent>Base SQLite locale</TooltipContent>
          </Tooltip>
          <PopoverContent align="end" className="w-60 p-3">
            <div className="flex items-center justify-between pb-2">
              <span className="text-xs font-medium text-foreground">
                Base SQLite locale
              </span>
              <span className="text-[10px] text-emerald-400">
                connectée
              </span>
            </div>
            <Separator className="mb-2.5" />
            {summary ? (
              <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-muted-foreground">Éléments</dt>
                <dd className="text-right tabular-nums text-foreground">
                  {summary.elementsCount}
                </dd>
                <dt className="text-muted-foreground">Espèces & ions</dt>
                <dd className="text-right tabular-nums text-foreground">
                  {summary.speciesCount}
                </dd>
                {typeof summary.alloysCount === 'number' && (
                  <>
                    <dt className="text-muted-foreground">Alliages</dt>
                    <dd className="text-right tabular-nums text-foreground">
                      {summary.alloysCount}
                    </dd>
                  </>
                )}
                {typeof summary.crystalsCount === 'number' && (
                  <>
                    <dt className="text-muted-foreground">Cristaux</dt>
                    <dd className="text-right tabular-nums text-foreground">
                      {summary.crystalsCount}
                    </dd>
                  </>
                )}
                {typeof summary.radioisotopesCount === 'number' && (
                  <>
                    <dt className="text-muted-foreground">Isotopes</dt>
                    <dd className="text-right tabular-nums text-foreground">
                      {summary.radioisotopesCount}
                    </dd>
                  </>
                )}
                <dt className="text-muted-foreground">Solutions</dt>
                <dd className="text-right tabular-nums text-foreground">
                  {summary.solutionsCount}
                </dd>
                <dt className="text-muted-foreground">Verrerie</dt>
                <dd className="text-right tabular-nums text-foreground">
                  {summary.vesselsCount}
                </dd>
                <dt className="text-muted-foreground">Réactions</dt>
                <dd className="text-right tabular-nums text-foreground">
                  {summary.reactionsCount}
                </dd>
              </dl>
            ) : (
              <p className="text-xs text-muted-foreground">Connexion…</p>
            )}
            <Separator className="my-2.5" />
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-center text-xs text-muted-foreground hover:text-foreground"
              onClick={() => onViewChange('species')}
            >
              Explorer les espèces
            </Button>
          </PopoverContent>
        </Popover>

        {/* Keyboard shortcuts popover (desktop / tablet) */}
        <Popover>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Raccourcis clavier"
                  className="hidden md:inline-flex"
                >
                  <Keyboard className="h-3.5 w-3.5" strokeWidth={1.6} />
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent>Raccourcis</TooltipContent>
          </Tooltip>
          <PopoverContent align="end" className="w-64 p-3">
            <p className="pb-2 text-xs font-medium text-foreground">
              Raccourcis & gestes
            </p>
            <Separator className="mb-2.5" />
            <ul className="space-y-1.5 text-[11px] text-muted-foreground">
              <li className="flex items-center justify-between gap-2">
                <span>Annuler / Rétablir</span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                  ⌘Z / ⇧⌘Z
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Sélection multiple</span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                  Glisser / Shift
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Fusionner</span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                  V
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>
                  Ioniser (+ / − <ChemVar base="e" sup="−" />)
                </span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                  + / −
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Dupliquer</span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                  Alt + glisser / ⌘D
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Déplacer la vue</span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                  Espace + glisser
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Rechercher</span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                  ⌘K / /
                </kbd>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Supprimer la sélection</span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                  X / ⌫
                </kbd>
              </li>
            </ul>
          </PopoverContent>
        </Popover>

        {(() => {
          const activeHidden = HIDDEN_FEATURES_LIST.filter((f) => HIDDEN_FEATURES[f.id])
          if (activeHidden.length === 0) return null
          return (
            <Popover>
              <Tooltip>
                <TooltipTrigger asChild>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Fonctionnalités masquées"
                    >
                      <EyeOff className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </Button>
                  </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent>Fonctionnalités masquées</TooltipContent>
              </Tooltip>
              <PopoverContent align="end" className="w-68 p-3 select-none">
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="text-xs font-medium text-foreground">
                    Fonctionnalités masquées
                  </span>
                  <span className="text-[10.5px] tabular-nums text-muted-foreground">
                    {activeHidden.length}
                  </span>
                </div>
                <Separator className="mb-2" />
                <ul className="divide-y divide-border/40">
                  {activeHidden.map((item) => (
                    <li key={item.id} className="py-1.5 first:pt-0 last:pb-0">
                      <p className="text-[11.5px] font-medium text-foreground">
                        {item.labelFr}
                      </p>
                      <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">
                        {item.descriptionFr}
                      </p>
                    </li>
                  ))}
                </ul>
                <Separator className="my-2" />
                <p className="text-[10.5px] text-muted-foreground">
                  Conservées dans le code, masquées pour l’instant.
                </p>
              </PopoverContent>
            </Popover>
          )
        })()}

        <Button
          variant={mobilePanelOpen ? 'secondary' : 'ghost'}
          size="icon"
          onClick={onToggleMobilePanel}
          tabIndex={activeView === 'workbench' ? 0 : -1}
          aria-hidden={activeView !== 'workbench'}
          className={cn(
            'hidden md:inline-flex lg:hidden',
            activeView !== 'workbench' && 'invisible pointer-events-none',
          )}
          aria-label="Ouvrir l’inspecteur"
        >
          <PanelRight className="h-3.5 w-3.5" strokeWidth={1.6} />
        </Button>
      </div>
    </header>
  )
}
