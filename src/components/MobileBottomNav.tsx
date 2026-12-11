import { Atom, Blocks, Focus, Grid3x3, Radiation, Scale } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AppView } from '@/components/Header'
import type { CatalogSection } from '@/components/catalog/CatalogShared'

interface MobileBottomNavProps {
  activeView: AppView
  lastCatalogSection: CatalogSection
  onViewChange: (view: AppView) => void
}

function isCatalogView(view: AppView): boolean {
  return (
    view === 'species' ||
    view === 'solutions' ||
    view === 'reactions' ||
    view === 'vessels' ||
    view === 'alloys' ||
    view === 'crystals'
  )
}

export function MobileBottomNav({
  activeView,
  lastCatalogSection,
  onViewChange,
}: MobileBottomNavProps) {
  const items: Array<{
    id: string
    target: AppView
    label: string
    icon: typeof Grid3x3
    isActive: boolean
  }> = [
    {
      id: 'periodic',
      target: 'periodic',
      label: 'Tableau',
      icon: Grid3x3,
      isActive: activeView === 'periodic',
    },
    {
      id: 'equations',
      target: 'equations',
      label: 'Équations',
      icon: Scale,
      isActive: activeView === 'equations',
    },
    {
      id: 'cohesion',
      target: 'cohesion',
      label: 'Cohésion',
      icon: Blocks,
      isActive: activeView === 'cohesion',
    },
    {
      id: 'radioactivity',
      target: 'radioactivity',
      label: 'Radioact.',
      icon: Radiation,
      isActive: activeView === 'radioactivity',
    },
    {
      id: 'catalog',
      target: lastCatalogSection,
      label: 'Catalogue',
      icon: Atom,
      isActive: isCatalogView(activeView),
    },
    {
      id: 'lens',
      target: 'lens',
      label: 'Lentille',
      icon: Focus,
      isActive: activeView === 'lens',
    },
  ]

  return (
    <nav
      aria-label="Navigation mobile"
      className="grid shrink-0 grid-cols-6 border-t border-border bg-panel/95 pb-safe select-none md:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onViewChange(item.target)}
            aria-current={item.isActive ? 'page' : undefined}
            className={cn(
              'relative flex h-12 flex-col items-center justify-center gap-0.5 px-0.5 text-[9px] font-medium',
              item.isActive ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            {item.isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-3 right-3 h-[2px] rounded-b-full bg-foreground"
              />
            )}
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.65} />
            <span className="truncate leading-none">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
