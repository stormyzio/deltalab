import { useMemo } from 'react'
import {
  type ElementRecord,
  type FullCatalogResponse,
  getElementSolidColor,
  getSolidSpeciesIdForElement,
  isMonatomicSolidSpecies,
} from '../../shared/chemistry.ts'
import {
  expandElectronConfiguration,
  getElementMassNumber,
} from '@/lib/chemistry-calc'
import {
  CATEGORY_META,
  STATE_META,
  formatDensity,
  formatElementChargeShort,
  formatElementTempC,
  formatElementTempK,
  formatFrNumber,
  formatOxidationState,
  getElementStateAtTemperature,
} from '@/lib/chemistry-ui'
import { describeElementSolid } from '@/lib/solid-alloys'
import { ChemFormula, ChemText, ElectronConfig, Nuclide, Sup } from '@/components/ui/chem-text'
import { SolidBlockArtwork } from '@/components/SolidBlockArtwork'

const SHELL_LETTERS = ['K', 'L', 'M', 'N', 'O', 'P', 'Q']

export function BohrAtomSvg({
  symbol,
  atomicNumber,
  shells,
  accentHex,
}: {
  symbol: string
  atomicNumber: number
  shells: number[]
  accentHex: string
}) {
  const size = 120
  const cx = size / 2
  const cy = size / 2
  const maxR = 52
  const minR = 18
  const count = Math.max(1, shells.length)

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0"
      aria-label={`Modèle en couches électroniques de ${symbol}`}
    >
      {shells.map((electronCount, idx) => {
        const r =
          count === 1
            ? 33
            : minR + ((maxR - minR) * idx) / Math.max(1, count - 1)
        const isValence = idx === shells.length - 1
        return (
          <g key={idx}>
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={isValence ? '#52525b' : '#27272a'}
              strokeWidth={isValence ? 1.15 : 0.9}
            />
            {Array.from({ length: electronCount }, (_, eIdx) => {
              const angle = (eIdx / electronCount) * Math.PI * 2 - Math.PI / 2
              const ex = cx + Math.cos(angle) * r
              const ey = cy + Math.sin(angle) * r
              return (
                <circle
                  key={eIdx}
                  cx={ex}
                  cy={ey}
                  r={isValence ? 2.3 : 1.7}
                  fill={isValence ? accentHex : '#a1a1aa'}
                />
              )
            })}
          </g>
        )
      })}

      <circle
        cx={cx}
        cy={cy}
        r={11.5}
        fill="#131317"
        stroke="#3f3f46"
        strokeWidth="1.2"
      />
      <text
        x={cx}
        y={cy - 1.5}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="8.8"
        fontWeight="600"
        fontFamily="var(--font-sans)"
        fill="#f4f4f5"
      >
        {symbol}
      </text>
      <text
        x={cx}
        y={cy + 6.2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="5.8"
        fontFamily="var(--font-sans)"
        fill="#8f8f9d"
      >
        {atomicNumber}p<tspan dy="-1.6" fontSize="4.4">+</tspan>
      </text>
    </svg>
  )
}

export function ElementDetailsBody({
  element,
  catalog,
  temperatureC = 20,
  onJumpToSpecies,
  onOpenInRadioactivity,
  solidAction,
  showRelatedSpecies = true,
  maxSpecies = 28,
}: {
  element: ElementRecord
  catalog: FullCatalogResponse | null
  temperatureC?: number
  onJumpToSpecies?: (speciesId: string) => void
  onOpenInRadioactivity?: (atomicNumber: number, isotopeId?: string) => void
  solidAction?: { label: string; onClick: () => void }
  showRelatedSpecies?: boolean
  maxSpecies?: number
}) {
  const cat = CATEGORY_META[element.category]
  const massNumber = getElementMassNumber(element.atomicNumber, element.atomicMass)
  const neutronCount = Math.max(0, massNumber - element.atomicNumber)
  const fullElectronConfig = expandElectronConfiguration(element.electronConfiguration)
  const hasCondensedConfig =
    fullElectronConfig !== element.electronConfiguration.trim()
  const phase = getElementStateAtTemperature(element, temperatureC)
  const phaseLabel =
    phase === 'solid'
      ? 'Solide'
      : phase === 'liquid'
        ? 'Liquide'
        : phase === 'gas'
          ? 'Gaz'
          : STATE_META[element.defaultState].labelFr

  const isSolidElement = element.defaultState === 'solid'
  const solidSpecies = useMemo(() => {
    if (!isSolidElement || !catalog) return null
    const targetId = getSolidSpeciesIdForElement(element.symbol)
    return catalog.species.find((sp) => sp.id === targetId) ?? null
  }, [catalog, element.symbol, isSolidElement])

  const solidColorHex = isSolidElement
    ? getElementSolidColor(element.symbol, element.category)
    : null
  const solidDescription = isSolidElement
    ? describeElementSolid(element, solidSpecies)
    : null
  const isMetalElement =
    element.category !== 'nonmetal' &&
    element.category !== 'metalloid' &&
    element.category !== 'halogen' &&
    element.category !== 'noble-gas'
  const solidTitle = isMetalElement
    ? `${element.nameFr} métallique`
    : `${element.nameFr} solide`

  const elementRadioisotopes = useMemo(() => {
    if (!catalog?.radioisotopes) return []
    return catalog.radioisotopes.filter(
      (r) => r.atomicNumber === element.atomicNumber,
    )
  }, [catalog, element.atomicNumber])

  const relatedSpecies = useMemo(() => {
    if (!showRelatedSpecies || !catalog) return []
    return catalog.species
      .filter(
        (sp) =>
          !isMonatomicSolidSpecies(sp) && (sp.composition[element.symbol] ?? 0) > 0,
      )
      .slice(0, maxSpecies)
  }, [showRelatedSpecies, catalog, element.symbol, maxSpecies])

  return (
    <>
      {/* Concise scientific summary */}
      {element.summaryFr && (
        <p className="border-t border-border/60 pt-3.5 text-xs leading-relaxed text-zinc-300">
          {element.summaryFr}
        </p>
      )}

      {/* Explicit Subatomic Composition (Protons, Neutrons, Nucleons, Electrons, Valence) */}
      <div className="border-t border-border/60 pt-3.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">
            Composition de l’atome
          </span>
          <span
            className="shrink-0 whitespace-nowrap text-sm text-zinc-200"
            title="Notation symbolique de l’isotope principal"
          >
            <Nuclide symbol={element.symbol} A={massNumber} Z={element.atomicNumber} />
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div className="min-w-0">
            <dt className="text-[10.5px] text-muted-foreground">Protons (Z)</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.atomicNumber}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[10.5px] text-muted-foreground">Neutrons (N = A − Z)</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {neutronCount}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[10.5px] text-muted-foreground">Nucléons (A)</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {massNumber}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[10.5px] text-muted-foreground">Électrons (atome neutre)</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.atomicNumber}{' '}
              <span className="text-[10.5px] text-muted-foreground">
                (dont {element.valenceElectrons} de valence)
              </span>
            </dd>
          </div>
        </dl>
      </div>

      {/* Macroscopic Solid Body (only for solid elements at 20 °C) */}
      {isSolidElement && solidColorHex && (
        <div className="border-t border-border/60 pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-muted-foreground">
              Corps simple solide
            </span>
            {solidAction && (
              <button
                type="button"
                onClick={solidAction.onClick}
                className="rounded px-2 py-0.5 text-[11px] font-medium text-zinc-200 hover:bg-accent hover:text-foreground"
              >
                {solidAction.label}
              </button>
            )}
          </div>

          <div className="mt-2.5 flex items-start gap-3">
            <SolidBlockArtwork colorHex={solidColorHex} size="md" className="mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className="text-xs font-semibold text-foreground">{solidTitle}</span>
                <span className="text-[11px] text-muted-foreground">
                  <ChemFormula value={element.symbol} state="s" />
                </span>
              </div>
              {solidDescription && (
                <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">
                  <ChemText value={solidDescription} />
                </p>
              )}
            </div>
          </div>

          <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div className="min-w-0">
              <dt className="text-[10.5px] text-muted-foreground">Masse volumique</dt>
              <dd className="mt-0.5 tabular-nums text-foreground">
                {element.densityGPerCm3 !== null ? (
                  <>
                    {formatFrNumber(element.densityGPerCm3, 2)} g/cm<Sup>3</Sup>
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10.5px] text-muted-foreground">Point de fusion</dt>
              <dd className="mt-0.5 tabular-nums text-foreground">
                {formatElementTempC(element.meltingPointC)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {/* Bohr Electron Shell Diagram + Full & Condensed Configuration */}
      <div className="border-t border-border/60 pt-3.5">
        <p className="text-[11px] font-medium text-muted-foreground">
          Structure électronique
        </p>

        <dl className="mt-2 space-y-1.5 text-xs">
          <div>
            <dt className="text-[10px] text-muted-foreground">
              Configuration complète
            </dt>
            <dd className="mt-0.5 break-words text-[11.5px] leading-relaxed text-foreground">
              <ElectronConfig value={fullElectronConfig} />
            </dd>
          </div>
          {hasCondensedConfig && (
            <div>
              <dt className="text-[10px] text-muted-foreground">
                Configuration condensée (gaz noble)
              </dt>
              <dd className="mt-0.5 text-[11.5px] text-zinc-300">
                <ElectronConfig value={element.electronConfiguration} />
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-3 flex items-center gap-3.5">
          <BohrAtomSvg
            symbol={element.symbol}
            atomicNumber={element.atomicNumber}
            shells={element.electronShells}
            accentHex={cat.accentHex}
          />

          <div className="min-w-0 flex-1 space-y-2 text-xs">
            <div>
              <span className="block text-[10px] text-muted-foreground">
                Répartition par couche ({element.electronShells.length})
              </span>
              <span className="mt-0.5 block break-words text-[11px] tabular-nums text-foreground">
                {element.electronShells
                  .map((n, i) => `${SHELL_LETTERS[i] ?? i + 1}(${n})`)
                  .join(' · ')}
              </span>
            </div>

            <div>
              <span className="block text-[10px] text-muted-foreground">
                Électrons de valence · Bloc
              </span>
              <span className="mt-0.5 block text-[11px] tabular-nums text-foreground">
                {element.valenceElectrons} électron{element.valenceElectrons > 1 ? 's' : ''} · Bloc{' '}
                {element.block}
              </span>
            </div>

            {element.oxidationStates.length > 0 && (
              <div>
                <span className="block text-[10px] text-muted-foreground">
                  Degrés d’oxydation
                </span>
                <span className="mt-0.5 block text-[11px] tabular-nums text-zinc-200">
                  {element.oxidationStates.map(formatOxidationState).join(' · ')}
                </span>
              </div>
            )}

            {element.commonIonCharges.length > 0 && (
              <div>
                <span className="block text-[10px] text-muted-foreground">
                  Ions usuels
                </span>
                <span className="mt-0.5 block text-[11px] tabular-nums text-zinc-200">
                  {element.commonIonCharges
                    .map((q) => `${element.symbol}${formatElementChargeShort(q)}`)
                    .join(' · ')}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Atomic Properties */}
      <div className="border-t border-border/60 pt-3.5">
        <p className="mb-2 text-[11px] font-medium text-muted-foreground">
          Propriétés atomiques
        </p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Masse atomique</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {formatFrNumber(element.atomicMass, 4)} g/mol
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Électronégativité (χ)</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.electronegativity !== null
                ? formatFrNumber(element.electronegativity, 2)
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Rayon covalent</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.atomicRadiusPm !== null ? `${element.atomicRadiusPm} pm` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Rayon Van der Waals</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.vdwRadiusPm !== null ? `${element.vdwRadiusPm} pm` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">
              1<Sup>re</Sup> ionisation
            </dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.ionizationEnergyKjMol !== null
                ? `${formatFrNumber(element.ionizationEnergyKjMol, 1)} kJ/mol`
                : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Affinité électronique</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.electronAffinityKjMol !== null
                ? `${formatFrNumber(element.electronAffinityKjMol, 1)} kJ/mol`
                : '—'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Physical & Thermal Properties */}
      <div className="border-t border-border/60 pt-3.5">
        <p className="mb-2 text-[11px] font-medium text-muted-foreground">
          Propriétés physiques
        </p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <dt className="text-[10.5px] text-muted-foreground">
              État ({formatFrNumber(temperatureC, 0)} °C)
            </dt>
            <dd className="mt-0.5 text-foreground">{phaseLabel}</dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Position</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              P{element.period} · {element.groupNum ? `G${element.groupNum}` : 'Bloc f'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">T° fusion</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {formatElementTempC(element.meltingPointC)}
              {element.meltingPointC !== null && (
                <span className="ml-1 text-[10px] text-muted-foreground">
                  ({formatElementTempK(element.meltingPointC)})
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">T° ébullition</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {formatElementTempC(element.boilingPointC)}
              {element.boilingPointC !== null && (
                <span className="ml-1 text-[10px] text-muted-foreground">
                  ({formatElementTempK(element.boilingPointC)})
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Masse volumique</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.densityGPerCm3 !== null ? (
                <ChemText
                  value={formatDensity(element.densityGPerCm3, element.defaultState)}
                />
              ) : (
                '—'
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Réseau cristallin</dt>
            <dd className="mt-0.5 text-foreground">
              {element.crystalStructure ?? '—'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Discovery & History */}
      <div className="border-t border-border/60 pt-3.5">
        <p className="mb-2 text-[11px] font-medium text-muted-foreground">
          Découverte & origine
        </p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Année</dt>
            <dd className="mt-0.5 tabular-nums text-foreground">
              {element.discoveryYear ?? 'Antiquité'}
            </dd>
          </div>
          <div>
            <dt className="text-[10.5px] text-muted-foreground">Origine</dt>
            <dd className="mt-0.5 text-foreground">
              {element.synthetic ? 'Synthétique' : 'Naturel'}
              {element.radioactive ? ' (radioactif)' : ''}
            </dd>
          </div>
          {element.discoveredBy && (
            <div className="col-span-2">
              <dt className="text-[10.5px] text-muted-foreground">Découvreur</dt>
              <dd className="mt-0.5 text-zinc-200">{element.discoveredBy}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Radioactivity link when element is radioactive or has curated radioisotopes */}
      {(element.radioactive || elementRadioisotopes.length > 0) &&
        onOpenInRadioactivity && (
          <div className="border-t border-border/60 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">
                Radioactivité
              </span>
              <button
                type="button"
                onClick={() =>
                  onOpenInRadioactivity(
                    element.atomicNumber,
                    elementRadioisotopes[0]?.id,
                  )
                }
                className="rounded px-2 py-0.5 text-[11px] font-medium text-amber-300 hover:bg-accent hover:text-amber-200"
              >
                Simuler la décroissance
              </button>
            </div>

            {elementRadioisotopes.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {elementRadioisotopes.map((iso) => (
                  <button
                    key={iso.id}
                    type="button"
                    onClick={() => onOpenInRadioactivity(element.atomicNumber, iso.id)}
                    className="inline-flex items-center gap-1.5 rounded border border-border/70 bg-card px-2 py-1 text-[11px] text-zinc-200 hover:bg-accent hover:text-foreground"
                  >
                    <Nuclide
                      symbol={iso.symbol}
                      A={iso.massNumber}
                      Z={iso.atomicNumber}
                    />
                    <span className="tabular-nums text-muted-foreground">
                      ({iso.halfLifeDisplay})
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

      {/* Related Species from SQLite */}
      {showRelatedSpecies && catalog && (
        <div className="border-t border-border/60 pt-3.5">
          <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
            Espèces en base ({relatedSpecies.length})
          </p>
          {relatedSpecies.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              Aucune espèce composée enregistrée pour cet élément.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {relatedSpecies.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => onJumpToSpecies?.(sp.id)}
                  className="rounded px-2 py-0.5 text-[11px] text-zinc-200 hover:bg-accent hover:text-foreground"
                >
                  <ChemFormula value={sp.displayFormula} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
