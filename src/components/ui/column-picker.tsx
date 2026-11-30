import { Check, Columns3 } from 'lucide-react'
import type { ColumnOption } from '@/lib/column-visibility'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function ColumnPicker({
  columns,
  visibleIds,
  onToggle,
  onReset,
  isDefault,
  ariaLabel = 'Choisir les colonnes visibles',
}: {
  columns: ColumnOption[]
  visibleIds: Set<string>
  onToggle: (id: string) => void
  onReset: () => void
  isDefault: boolean
  ariaLabel?: string
}) {
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={ariaLabel}
              className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
            >
              <Columns3 className="h-3.5 w-3.5" strokeWidth={1.6} />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom">Colonnes affichées</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="w-56 p-2 select-none">
        <div className="flex items-center justify-between gap-2 px-1 py-0.5">
          <span className="text-[11px] font-medium text-foreground">
            Colonnes affichées
          </span>
          {!isDefault && (
            <button
              type="button"
              onClick={onReset}
              className="text-[10.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              Réinitialiser
            </button>
          )}
        </div>
        <Separator className="my-1.5" />
        <div className="max-h-72 space-y-0.5 overflow-y-auto">
          {columns.map((col) => {
            const active = visibleIds.has(col.id)
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => onToggle(col.id)}
                className={cn(
                  'flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-[11px] font-medium',
                  active
                    ? 'text-foreground hover:bg-accent/70'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                )}
              >
                <Check
                  className={cn(
                    'h-3 w-3 shrink-0',
                    active ? 'opacity-100 text-foreground' : 'opacity-0',
                  )}
                  strokeWidth={2}
                />
                <span className="truncate">{col.label}</span>
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
