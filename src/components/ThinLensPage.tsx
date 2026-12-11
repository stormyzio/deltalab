import { type ReactNode, useCallback, useMemo, useState } from 'react'
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react'
import {
  LENS_PRESETS,
  type LensObject,
  OBJECT_COLORS,
  OBJECT_LABEL_PAIRS,
  focalCmToVergence,
  formatSignedCm,
  formatSignedNumber,
  solveThinLensImage,
  vergenceToFocalCm,
} from '@/lib/thin-lens'
import { cn } from '@/lib/utils'
import { Sup } from '@/components/ui/chem-text'
import { InlineNumberInput } from '@/components/ui/inline-number-input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  type LensDisplayOptions,
  OpticalBenchCanvas,
} from '@/components/lens/OpticalBenchCanvas'

function AlgBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-block border-t border-current pt-[1px] leading-[1.05]',
        className,
      )}
    >
      {children}
    </span>
  )
}

function createObjectWithIndex(index: number, x = -14, height = 3.5): LensObject {
  const pair = OBJECT_LABEL_PAIRS[index % OBJECT_LABEL_PAIRS.length]
  const color = OBJECT_COLORS[index % OBJECT_COLORS.length]
  return {
    id: `obj-${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 5)}`,
    baseLabel: pair[0],
    tipLabel: pair[1],
    x,
    height,
    color,
    visible: true,
  }
}

export function ThinLensPage({ active = true }: { active?: boolean }) {
  const [focalLengthCm, setFocalLengthCm] = useState<number>(10)
  const [activePresetId, setActivePresetId] = useState<string | null>('real-enlarged')
  const [objects, setObjects] = useState<LensObject[]>(() => [
    {
      id: 'obj-initial-1',
      baseLabel: 'A',
      tipLabel: 'B',
      x: -18,
      height: 4.5,
      color: OBJECT_COLORS[0],
      visible: true,
    },
  ])
  const [selectedObjectId, setSelectedObjectId] = useState<string>('obj-initial-1')
  const [displayOptions, setDisplayOptions] = useState<LensDisplayOptions>({
    showRays: true,
    showVirtualExtensions: true,
    showDistances: true,
    showAnnotations: true,
    showAllObjectRays: false,
  })

  const selectedObject = useMemo(
    () => objects.find((obj) => obj.id === selectedObjectId) ?? objects[0],
    [objects, selectedObjectId],
  )

  const selectedSolution = useMemo(
    () =>
      selectedObject
        ? solveThinLensImage(selectedObject.x, selectedObject.height, focalLengthCm)
        : null,
    [focalLengthCm, selectedObject],
  )

  const isConvergent = focalLengthCm > 0
  const vergenceDelta = useMemo(
    () => focalCmToVergence(focalLengthCm),
    [focalLengthCm],
  )

  const handleUpdateFocalLength = useCallback((nextFocalCm: number) => {
    setActivePresetId(null)
    const sign = nextFocalCm < 0 ? -1 : 1
    const abs = Math.max(2, Math.min(50, Math.abs(nextFocalCm)))
    setFocalLengthCm(sign * Math.round(abs * 100) / 100)
  }, [])

  const handleSetLensType = useCallback((type: 'convergent' | 'divergent') => {
    setActivePresetId(null)
    setFocalLengthCm((prev) => {
      const abs = Math.max(2, Math.abs(prev))
      return type === 'convergent' ? abs : -abs
    })
  }, [])

  const handleUpdateVergence = useCallback((nextVergence: number) => {
    if (!Number.isFinite(nextVergence) || Math.abs(nextVergence) < 0.1) return
    setActivePresetId(null)
    setFocalLengthCm(vergenceToFocalCm(nextVergence))
  }, [])

  const handleUpdateObject = useCallback(
    (id: string, patch: Partial<Pick<LensObject, 'x' | 'height' | 'visible'>>) => {
      if (patch.x !== undefined || patch.height !== undefined) {
        setActivePresetId(null)
      }
      setObjects((prev) =>
        prev.map((obj) => (obj.id === id ? { ...obj, ...patch } : obj)),
      )
    },
    [],
  )

  const handleAddObject = useCallback(() => {
    if (objects.length >= OBJECT_LABEL_PAIRS.length) return
    setActivePresetId(null)
    const usedPairs = new Set(objects.map((o) => `${o.baseLabel}${o.tipLabel}`))
    const nextPairIdx = OBJECT_LABEL_PAIRS.findIndex(
      ([b, t]) => !usedPairs.has(`${b}${t}`),
    )
    const idx = nextPairIdx >= 0 ? nextPairIdx : objects.length
    const defaultX = Math.max(-55, -8 - idx * 5)
    const defaultH = idx % 2 === 0 ? 3.5 : -3.5
    const created = createObjectWithIndex(idx, defaultX, defaultH)
    setObjects((prev) => [...prev, created])
    setSelectedObjectId(created.id)
  }, [objects])

  const handleRemoveObject = useCallback(
    (id: string) => {
      if (objects.length <= 1) return
      setActivePresetId(null)
      const remaining = objects.filter((o) => o.id !== id)
      setObjects(remaining)
      if (selectedObjectId === id && remaining[0]) {
        setSelectedObjectId(remaining[0].id)
      }
    },
    [objects, selectedObjectId],
  )

  const handleApplyPreset = useCallback((presetId: string) => {
    const preset = LENS_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    setFocalLengthCm(preset.focalLengthCm)
    const nextObjects = preset.objects.map((item, idx) =>
      createObjectWithIndex(idx, item.x, item.height),
    )
    setObjects(nextObjects)
    if (nextObjects[0]) {
      setSelectedObjectId(nextObjects[0].id)
    }
    setActivePresetId(preset.id)
  }, [])

  const focalSliderMin = isConvergent ? 2 : -30
  const focalSliderMax = isConvergent ? 30 : -2
  const vergenceSliderMin = isConvergent ? 2 : -50
  const vergenceSliderMax = isConvergent ? 50 : -2

  const absFocal = Math.abs(focalLengthCm)
  const objectSnapPoints = useMemo(() => {
    const candidates = [-2 * absFocal, -absFocal, -absFocal / 2]
    return candidates.filter((v) => v >= -50 && v <= -1)
  }, [absFocal])

  const focalMeters = focalLengthCm / 100
  const oaMeters = selectedObject ? selectedObject.x / 100 : 0
  const oapMeters =
    selectedSolution?.xPrime !== null && selectedSolution?.xPrime !== undefined
      ? selectedSolution.xPrime / 100
      : null

  if (!active) {
    return null
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background lg:flex-row">
      {/* Interactive SVG Optical Bench */}
      <div className="relative h-[48dvh] min-h-[260px] shrink-0 border-b border-border lg:h-full lg:min-h-0 lg:min-w-0 lg:flex-1 lg:border-r lg:border-b-0">
        <OpticalBenchCanvas
          focalLengthCm={focalLengthCm}
          objects={objects}
          selectedObjectId={selectedObject?.id ?? ''}
          activePresetId={activePresetId}
          displayOptions={displayOptions}
          onSelectObject={setSelectedObjectId}
          onUpdateObject={handleUpdateObject}
          onUpdateFocalLength={handleUpdateFocalLength}
          onApplyPreset={handleApplyPreset}
        />
      </div>

      {/* Controls & Descartes Inspector */}
      <aside className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-panel lg:w-[324px] lg:flex-none lg:shrink-0">
        {/* Section 1: Lens parameters */}
        <section className="px-4 py-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Lentille mince
            </h2>
            <span className="text-[10.5px] tabular-nums text-muted-foreground">
              {`f' = ${(focalMeters >= 0 ? '+' : '−') + Math.abs(focalMeters).toFixed(3).replace('.', ',')} m`}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Type de lentille"
            className="grid grid-cols-2 gap-1 rounded-md border border-border bg-background/70 p-0.5"
          >
            <button
              type="button"
              role="radio"
              aria-checked={isConvergent}
              onClick={() => handleSetLensType('convergent')}
              className={cn(
                'h-6 rounded-[4px] text-[11px] font-medium',
                isConvergent
                  ? 'bg-accent text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Convergente
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={!isConvergent}
              onClick={() => handleSetLensType('divergent')}
              className={cn(
                'h-6 rounded-[4px] text-[11px] font-medium',
                !isConvergent
                  ? 'bg-accent text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Divergente
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  Distance focale (<span className="text-foreground">f&apos;</span>)
                </span>
                <InlineNumberInput
                  value={focalLengthCm}
                  onChange={handleUpdateFocalLength}
                  min={focalSliderMin}
                  max={focalSliderMax}
                  step={0.5}
                  decimals={1}
                  unit="cm"
                  inputWidthClass="w-[5.5ch]"
                  ariaLabel="Distance focale en centimètres"
                />
              </div>
              <Slider
                value={clampFocal(focalLengthCm, focalSliderMin, focalSliderMax)}
                min={focalSliderMin}
                max={focalSliderMax}
                step={0.5}
                snapPoints={isConvergent ? [5, 10, 20] : [-20, -10, -5]}
                onChange={handleUpdateFocalLength}
                ariaLabel="Distance focale f'"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">
                  Vergence (<span className="text-foreground">C = 1/f&apos;</span>)
                </span>
                <InlineNumberInput
                  value={vergenceDelta}
                  onChange={handleUpdateVergence}
                  min={vergenceSliderMin}
                  max={vergenceSliderMax}
                  step={0.1}
                  decimals={1}
                  unit="δ"
                  inputWidthClass="w-[5.5ch]"
                  ariaLabel="Vergence en dioptries"
                />
              </div>
              <Slider
                value={clampFocal(vergenceDelta, vergenceSliderMin, vergenceSliderMax)}
                min={vergenceSliderMin}
                max={vergenceSliderMax}
                step={0.1}
                snapPoints={isConvergent ? [5, 10, 20] : [-20, -10, -5]}
                onChange={handleUpdateVergence}
                ariaLabel="Vergence C"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Objects list & geometry controls */}
        <section className="border-t border-border/60 px-4 py-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {`Objets (${objects.length})`}
            </h2>
            <button
              type="button"
              onClick={handleAddObject}
              disabled={objects.length >= OBJECT_LABEL_PAIRS.length}
              className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
            >
              <Plus className="h-3 w-3" strokeWidth={1.6} />
              <span>Ajouter</span>
            </button>
          </div>

          <div className="space-y-0.5">
            {objects.map((obj) => {
              const isSelected = obj.id === selectedObject?.id
              const objName = `${obj.baseLabel}${obj.tipLabel}`
              return (
                <div
                  key={obj.id}
                  onClick={() => setSelectedObjectId(obj.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedObjectId(obj.id)
                    }
                  }}
                  className={cn(
                    'flex h-7 items-center justify-between gap-2 rounded-md px-2 text-xs',
                    isSelected
                      ? 'bg-accent text-foreground'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: obj.color }}
                    />
                    <span className="font-medium text-foreground">{objName}</span>
                    <span className="truncate text-[10.5px] tabular-nums text-muted-foreground">
                      {`${formatSignedCm(obj.x, 1)} · ${formatSignedCm(obj.height, 1)}`}
                    </span>
                  </div>
                  <div
                    className="flex shrink-0 items-center gap-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateObject(obj.id, { visible: !obj.visible })
                      }
                      aria-label={
                        obj.visible ? `Masquer ${objName}` : `Afficher ${objName}`
                      }
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      {obj.visible ? (
                        <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5 opacity-60" strokeWidth={1.6} />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={objects.length <= 1}
                      onClick={() => handleRemoveObject(obj.id)}
                      aria-label={`Supprimer ${objName}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-25"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {selectedObject && (
            <div className="mt-3 space-y-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    Distance (<AlgBar>{`O${selectedObject.baseLabel}`}</AlgBar>)
                  </span>
                  <InlineNumberInput
                    value={selectedObject.x}
                    onChange={(nextX) =>
                      handleUpdateObject(selectedObject.id, { x: nextX })
                    }
                    min={-60}
                    max={-0.5}
                    step={0.5}
                    decimals={1}
                    unit="cm"
                    inputWidthClass="w-[5.5ch]"
                    ariaLabel="Position algébrique de l'objet"
                  />
                </div>
                <Slider
                  value={clampFocal(selectedObject.x, -50, -1)}
                  min={-50}
                  max={-1}
                  step={0.5}
                  snapPoints={objectSnapPoints}
                  onChange={(nextX) =>
                    handleUpdateObject(selectedObject.id, { x: nextX })
                  }
                  ariaLabel="Distance de l'objet à la lentille"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    Taille (<AlgBar>{`${selectedObject.baseLabel}${selectedObject.tipLabel}`}</AlgBar>)
                  </span>
                  <InlineNumberInput
                    value={selectedObject.height}
                    onChange={(nextH) => {
                      const safe =
                        Math.abs(nextH) < 0.4 ? (nextH >= 0 ? 0.5 : -0.5) : nextH
                      handleUpdateObject(selectedObject.id, { height: safe })
                    }}
                    min={-12}
                    max={12}
                    step={0.5}
                    decimals={1}
                    unit="cm"
                    inputWidthClass="w-[5.5ch]"
                    ariaLabel="Taille algébrique de l'objet"
                  />
                </div>
                <Slider
                  value={clampFocal(selectedObject.height, -10, 10)}
                  min={-10}
                  max={10}
                  step={0.5}
                  snapPoints={[-5, -2, -1, 1, 2, 5]}
                  onChange={(nextH) => {
                    const safe =
                      Math.abs(nextH) < 0.4 ? (nextH >= 0 ? 0.5 : -0.5) : nextH
                    handleUpdateObject(selectedObject.id, { height: safe })
                  }}
                  ariaLabel="Taille de l'objet"
                />
              </div>
            </div>
          )}
        </section>

        {/* Section 3: Image properties & Descartes relation */}
        {selectedObject && selectedSolution && (
          <section className="border-t border-border/60 px-4 py-3.5">
            <h2 className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {`Image ${selectedObject.baseLabel}'${selectedObject.tipLabel}'`}
            </h2>

            <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
              <dt className="text-muted-foreground">Nature</dt>
              <dd
                className={cn(
                  'text-right font-medium',
                  selectedSolution.nature === 'real'
                    ? 'text-emerald-400'
                    : selectedSolution.nature === 'virtual'
                      ? 'text-violet-300'
                      : 'text-muted-foreground',
                )}
              >
                {selectedSolution.nature === 'real'
                  ? `Réelle, ${selectedSolution.orientation === 'inverted' ? 'renversée' : 'droite'}`
                  : selectedSolution.nature === 'virtual'
                    ? `Virtuelle, ${selectedSolution.orientation === 'upright' ? 'droite' : 'renversée'}`
                    : 'À l’infini'}
              </dd>

              <dt className="text-muted-foreground">
                Position <AlgBar>{`O${selectedObject.baseLabel}'`}</AlgBar>
              </dt>
              <dd className="text-right tabular-nums text-foreground">
                {selectedSolution.xPrime !== null
                  ? formatSignedCm(selectedSolution.xPrime, 1)
                  : '∞'}
              </dd>

              <dt className="text-muted-foreground">
                Taille <AlgBar>{`${selectedObject.baseLabel}'${selectedObject.tipLabel}'`}</AlgBar>
              </dt>
              <dd className="text-right tabular-nums text-foreground">
                {selectedSolution.heightPrime !== null
                  ? formatSignedCm(selectedSolution.heightPrime, 2)
                  : '∞'}
              </dd>

              <dt className="text-muted-foreground">Grandissement γ</dt>
              <dd className="text-right tabular-nums text-foreground">
                {selectedSolution.gamma !== null
                  ? `${formatSignedNumber(selectedSolution.gamma, 2)}${
                      selectedSolution.sizeRelation === 'enlarged'
                        ? ' (agrandie)'
                        : selectedSolution.sizeRelation === 'reduced'
                          ? ' (réduite)'
                          : ' (égale)'
                    }`
                  : '∞'}
              </dd>
            </dl>

            <div className="mt-3 border-t border-border/40 pt-2.5 text-[11px] text-muted-foreground">
              <div className="flex items-center justify-between gap-2">
                <span>Relation de Descartes</span>
                <span className="tabular-nums text-foreground">
                  {`C = ${formatSignedNumber(vergenceDelta, 2)} δ`}
                </span>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed tabular-nums text-zinc-400">
                {'1/'}
                <AlgBar>{`O${selectedObject.baseLabel}'`}</AlgBar>
                {' − 1/'}
                <AlgBar>{`O${selectedObject.baseLabel}`}</AlgBar>
                {" = 1/f' = "}
                {oapMeters !== null
                  ? `${formatSignedNumber(1 / oapMeters, 2)} − (${formatSignedNumber(1 / oaMeters, 2)})`
                  : `0 − (${formatSignedNumber(1 / oaMeters, 2)})`}
                {' = '}
                <span className="text-foreground">
                  {formatSignedNumber(vergenceDelta, 2)} m<Sup>−1</Sup>
                </span>
              </p>
            </div>
          </section>
        )}

        {/* Section 4: Display options */}
        <section className="border-t border-border/60 px-4 py-3.5">
          <h2 className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Affichage
          </h2>
          <div className="space-y-2">
            {[
              {
                key: 'showRays' as const,
                label: '3 rayons principaux',
              },
              {
                key: 'showVirtualExtensions' as const,
                label: 'Prolongements en pointillés',
              },
              {
                key: 'showDistances' as const,
                label: 'Cotations & distances',
              },
              {
                key: 'showAnnotations' as const,
                label: 'Annotations & lettres',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-2 text-xs text-muted-foreground"
              >
                <span>{item.label}</span>
                <Switch
                  checked={displayOptions[item.key]}
                  onCheckedChange={(checked) =>
                    setDisplayOptions((prev) => ({ ...prev, [item.key]: checked }))
                  }
                  ariaLabel={item.label}
                />
              </div>
            ))}

            {objects.length > 1 && (
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>Rayons de tous les objets</span>
                <Switch
                  checked={displayOptions.showAllObjectRays}
                  onCheckedChange={(checked) =>
                    setDisplayOptions((prev) => ({
                      ...prev,
                      showAllObjectRays: checked,
                    }))
                  }
                  ariaLabel="Rayons de tous les objets"
                />
              </div>
            )}
          </div>
        </section>
      </aside>
    </div>
  )
}

function clampFocal(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}
