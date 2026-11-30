import { useCallback, useMemo, useState } from 'react'

export interface ColumnOption {
  id: string
  label: string
}

export interface TableColumnDef extends ColumnOption {
  sortKey?: string
  align?: 'left' | 'right'
  widthClass: string
}

function readStoredColumnIds(
  storageKey: string,
  defaultIds: string[],
  validSet: Set<string>,
): string[] {
  if (typeof window === 'undefined') return defaultIds
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return defaultIds
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return defaultIds
    const filtered = parsed.filter(
      (id): id is string => typeof id === 'string' && validSet.has(id),
    )
    return filtered.length > 0 ? filtered : defaultIds
  } catch {
    return defaultIds
  }
}

export function useColumnVisibility(
  storageKey: string,
  defaultIds: string[],
  allIds: string[],
) {
  const validSet = useMemo(() => new Set(allIds), [allIds])
  const [selectedList, setSelectedList] = useState<string[]>(() =>
    readStoredColumnIds(storageKey, defaultIds, new Set(allIds)),
  )

  const persist = useCallback(
    (next: string[]) => {
      if (typeof window === 'undefined') return
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {
        // ignore storage errors
      }
    },
    [storageKey],
  )

  const toggleColumn = useCallback(
    (id: string) => {
      if (!validSet.has(id)) return
      setSelectedList((prev) => {
        const has = prev.includes(id)
        if (has && prev.length <= 1) return prev
        const next = has ? prev.filter((item) => item !== id) : [...prev, id]
        persist(next)
        return next
      })
    },
    [persist, validSet],
  )

  const resetColumns = useCallback(() => {
    setSelectedList(defaultIds)
    persist(defaultIds)
  }, [defaultIds, persist])

  const visibleIds = useMemo(() => new Set(selectedList), [selectedList])
  const isDefault =
    selectedList.length === defaultIds.length &&
    defaultIds.every((id) => visibleIds.has(id))

  return { visibleIds, toggleColumn, resetColumns, isDefault }
}

export const SPECIES_COLUMNS: TableColumnDef[] = [
  { id: 'kind', label: 'Type', sortKey: 'kind', widthClass: 'w-36' },
  { id: 'mass', label: 'Masse molaire', sortKey: 'mass', align: 'right', widthClass: 'w-28' },
  { id: 'solubility', label: 'Solubilité H₂O', sortKey: 'solubility', widthClass: 'w-44' },
  { id: 'dissolution', label: 'En solution', widthClass: 'w-40' },
  { id: 'meltingPointC', label: 'T. fusion', sortKey: 'meltingPointC', align: 'right', widthClass: 'w-24' },
  { id: 'boilingPointC', label: 'T. ébullition', sortKey: 'boilingPointC', align: 'right', widthClass: 'w-24' },
  { id: 'densityGPerCm3', label: 'Densité', sortKey: 'densityGPerCm3', align: 'right', widthClass: 'w-28' },
  { id: 'charge', label: 'Charge', sortKey: 'charge', align: 'right', widthClass: 'w-20' },
  { id: 'state', label: 'État (20 °C)', sortKey: 'state', widthClass: 'w-24' },
  { id: 'phCharacter', label: 'Acido-basique', sortKey: 'phCharacter', widthClass: 'w-28' },
  { id: 'casNumber', label: 'N° CAS', widthClass: 'w-28' },
  { id: 'popularity', label: 'Popularité', sortKey: 'popularity', align: 'right', widthClass: 'w-24' },
]

export const DEFAULT_SPECIES_COLUMNS = ['kind', 'mass', 'solubility', 'dissolution']

export const ALLOY_COLUMNS: TableColumnDef[] = [
  { id: 'family', label: 'Famille', sortKey: 'family', widthClass: 'w-40' },
  { id: 'composition', label: 'Composition typique', widthClass: 'min-w-[200px]' },
  { id: 'density', label: 'Densité', sortKey: 'density', align: 'right', widthClass: 'w-28' },
  { id: 'melting', label: 'T. fusion', sortKey: 'melting', align: 'right', widthClass: 'w-24' },
  { id: 'componentCount', label: 'Éléments', sortKey: 'componentCount', align: 'right', widthClass: 'w-20' },
  { id: 'uses', label: 'Usages', widthClass: 'min-w-[220px]' },
]

export const DEFAULT_ALLOY_COLUMNS = ['family', 'composition', 'density', 'melting']

export const CRYSTAL_COLUMNS: TableColumnDef[] = [
  { id: 'lattice', label: 'Maille', sortKey: 'lattice', widthClass: 'min-w-[180px]' },
  { id: 'system', label: 'Système', sortKey: 'system', widthClass: 'w-28' },
  { id: 'bondType', label: 'Liaison', sortKey: 'bondType', widthClass: 'w-24' },
  { id: 'aPm', label: 'Paramètre a', sortKey: 'aPm', align: 'right', widthClass: 'w-24' },
  { id: 'cPm', label: 'Paramètre c', sortKey: 'cPm', align: 'right', widthClass: 'w-24' },
  { id: 'z', label: 'Z', sortKey: 'z', align: 'right', widthClass: 'w-14' },
  { id: 'coordination', label: 'Coordinence', widthClass: 'w-32' },
  { id: 'packing', label: 'Compacité', sortKey: 'packing', align: 'right', widthClass: 'w-24' },
  { id: 'density', label: 'Densité', sortKey: 'density', align: 'right', widthClass: 'w-24' },
  { id: 'meltingPointC', label: 'T. fusion', sortKey: 'meltingPointC', align: 'right', widthClass: 'w-24' },
  { id: 'mohsHardness', label: 'Dureté Mohs', sortKey: 'mohsHardness', align: 'right', widthClass: 'w-24' },
  { id: 'molarMass', label: 'Masse molaire', sortKey: 'molarMass', align: 'right', widthClass: 'w-28' },
]

export const DEFAULT_CRYSTAL_COLUMNS = ['lattice', 'aPm', 'z', 'packing', 'density']
