import {
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import {
  LENS_PRESETS,
  type LensObject,
  type PrincipalRay,
  RAY_COLORS,
  type WorldBounds,
  computePrincipalRays,
  formatSignedCm,
  solveThinLensImage,
} from '@/lib/thin-lens'
import { cn } from '@/lib/utils'

export interface LensDisplayOptions {
  showRays: boolean
  showVirtualExtensions: boolean
  showDistances: boolean
  showAnnotations: boolean
  showAllObjectRays: boolean
}

interface OpticalBenchCanvasProps {
  focalLengthCm: number
  objects: LensObject[]
  selectedObjectId: string
  activePresetId: string | null
  displayOptions: LensDisplayOptions
  onSelectObject: (id: string) => void
  onUpdateObject: (
    id: string,
    patch: Partial<Pick<LensObject, 'x' | 'height'>>,
  ) => void
  onUpdateFocalLength: (nextFocalCm: number) => void
  onApplyPreset: (presetId: string) => void
}

type DragTarget =
  | { kind: 'pan'; startClientX: number; startClientY: number; startPanX: number; startPanY: number }
  | { kind: 'object-base'; objectId: string }
  | { kind: 'object-tip'; objectId: string }
  | { kind: 'focal'; sign: 1 | -1 }

interface CameraState {
  panXCm: number
  panYCm: number
  pxPerCm: number
}

const MIN_PX_PER_CM = 4
const MAX_PX_PER_CM = 48
const LENS_HALF_HEIGHT_CM = 11.5

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v))
}

function snapValue(val: number, candidates: number[], thresholdCm: number): number {
  let best = val
  let bestDist = thresholdCm
  for (const c of candidates) {
    const d = Math.abs(val - c)
    if (d < bestDist) {
      bestDist = d
      best = c
    }
  }
  return best
}

function computeArrowHeadPoints(
  tipX: number,
  tipY: number,
  ux: number,
  uy: number,
  length = 8,
  halfWidth = 3.8,
): string {
  const bx = tipX - ux * length
  const by = tipY - uy * length
  const px = -uy * halfWidth
  const py = ux * halfWidth
  return `${bx + px},${by + py} ${tipX},${tipY} ${bx - px},${by - py}`
}

function computeRayChevronPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t = 0.52,
): string | null {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  if (len < 34) return null
  const ux = dx / len
  const uy = dy / len
  const mx = x1 + dx * t
  const my = y1 + dy * t
  const size = 5.2
  const spread = 3.2
  const px = -uy * spread
  const py = ux * spread
  const bx = mx - ux * size
  const by = my - uy * size
  return `${bx + px},${by + py} ${mx},${my} ${bx - px},${by - py}`
}

export function OpticalBenchCanvas({
  focalLengthCm,
  objects,
  selectedObjectId,
  activePresetId,
  displayOptions,
  onSelectObject,
  onUpdateObject,
  onUpdateFocalLength,
  onApplyPreset,
}: OpticalBenchCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 520,
  })
  const [camera, setCamera] = useState<CameraState>({
    panXCm: 0,
    panYCm: 0,
    pxPerCm: 14,
  })
  const hasAutoScaledRef = useRef(false)
  const [dragTarget, setDragTarget] = useState<DragTarget | null>(null)
  const [hoveredHandle, setHoveredHandle] = useState<string | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height })
        if (!hasAutoScaledRef.current) {
          hasAutoScaledRef.current = true
          const initialScale = clamp(Math.round((rect.width / 56) * 2) / 2, 7, 16)
          setCamera({ panXCm: 1, panYCm: 0, pxPerCm: initialScale })
        }
      }
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const toScreenX = useCallback(
    (xCm: number) => size.width / 2 + (xCm - camera.panXCm) * camera.pxPerCm,
    [camera.panXCm, camera.pxPerCm, size.width],
  )

  const toScreenY = useCallback(
    (yCm: number) => size.height / 2 - (yCm - camera.panYCm) * camera.pxPerCm,
    [camera.panYCm, camera.pxPerCm, size.height],
  )

  const toWorldX = useCallback(
    (sx: number) => camera.panXCm + (sx - size.width / 2) / camera.pxPerCm,
    [camera.panXCm, camera.pxPerCm, size.width],
  )

  const toWorldY = useCallback(
    (sy: number) => camera.panYCm - (sy - size.height / 2) / camera.pxPerCm,
    [camera.panYCm, camera.pxPerCm, size.height],
  )

  const worldBounds = useMemo<WorldBounds>(() => {
    const halfW = size.width / (2 * camera.pxPerCm)
    const halfH = size.height / (2 * camera.pxPerCm)
    return {
      xMin: camera.panXCm - halfW - 6,
      xMax: camera.panXCm + halfW + 6,
      yMin: camera.panYCm - halfH - 6,
      yMax: camera.panYCm + halfH + 6,
    }
  }, [camera.panXCm, camera.panYCm, camera.pxPerCm, size.height, size.width])

  const computedObjects = useMemo(
    () =>
      objects.map((obj) => {
        const solution = solveThinLensImage(obj.x, obj.height, focalLengthCm)
        const rays =
          obj.visible && displayOptions.showRays
            ? computePrincipalRays(obj, focalLengthCm, solution, worldBounds)
            : ([] as PrincipalRay[])
        return { obj, solution, rays }
      }),
    [displayOptions.showRays, focalLengthCm, objects, worldBounds],
  )

  const selectedEntry = useMemo(
    () =>
      computedObjects.find((entry) => entry.obj.id === selectedObjectId) ??
      computedObjects[0] ??
      null,
    [computedObjects, selectedObjectId],
  )

  const lensMaxExtentCm = useMemo(() => {
    let maxAbsY = LENS_HALF_HEIGHT_CM
    for (const entry of computedObjects) {
      if (!entry.obj.visible) continue
      for (const ray of entry.rays) {
        maxAbsY = Math.max(maxAbsY, Math.abs(ray.lensHitY))
      }
    }
    return Math.min(26, maxAbsY)
  }, [computedObjects])

  const anyVirtualImageVisible = useMemo(
    () =>
      computedObjects.some(
        (entry) => entry.obj.visible && entry.solution.nature === 'virtual',
      ),
    [computedObjects],
  )

  const handleFitView = useCallback(() => {
    let minX = -Math.abs(focalLengthCm) * 1.4 - 4
    let maxX = Math.abs(focalLengthCm) * 1.4 + 4
    let minY = -6
    let maxY = 6

    for (const entry of computedObjects) {
      if (!entry.obj.visible) continue
      minX = Math.min(minX, entry.obj.x - 4)
      maxX = Math.max(maxX, entry.obj.x + 4)
      minY = Math.min(minY, entry.obj.height, 0)
      maxY = Math.max(maxY, entry.obj.height, 0)

      if (
        entry.solution.xPrime !== null &&
        entry.solution.heightPrime !== null &&
        Math.abs(entry.solution.xPrime) <= 75 &&
        Math.abs(entry.solution.heightPrime) <= 32
      ) {
        minX = Math.min(minX, entry.solution.xPrime - 4)
        maxX = Math.max(maxX, entry.solution.xPrime + 4)
        minY = Math.min(minY, entry.solution.heightPrime)
        maxY = Math.max(maxY, entry.solution.heightPrime)
      }
    }

    const spanX = Math.max(24, maxX - minX + 8)
    const spanY = Math.max(14, maxY - minY + 6)
    const fitPx = Math.min(
      (size.width * 0.82) / spanX,
      (size.height * 0.72) / spanY,
    )
    setCamera({
      panXCm: (minX + maxX) / 2,
      panYCm: (minY + maxY) / 2,
      pxPerCm: clamp(fitPx, MIN_PX_PER_CM, 26),
    })
  }, [computedObjects, focalLengthCm, size.height, size.width])

  const handleResetView = useCallback(() => {
    const defaultScale = clamp(Math.round((size.width / 56) * 2) / 2, 7, 16)
    setCamera({ panXCm: 1, panYCm: 0, pxPerCm: defaultScale })
  }, [size.width])

  const adjustZoom = useCallback((factor: number) => {
    setCamera((prev) => ({
      ...prev,
      pxPerCm: clamp(prev.pxPerCm * factor, MIN_PX_PER_CM, MAX_PX_PER_CM),
    }))
  }, [])

  const handleWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      e.preventDefault()
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const worldXBefore = toWorldX(sx)
      const worldYBefore = toWorldY(sy)
      const zoomFactor = e.deltaY < 0 ? 1.12 : 1 / 1.12
      setCamera((prev) => {
        const nextPx = clamp(
          prev.pxPerCm * zoomFactor,
          MIN_PX_PER_CM,
          MAX_PX_PER_CM,
        )
        const nextPanX = worldXBefore - (sx - size.width / 2) / nextPx
        const nextPanY = worldYBefore + (sy - size.height / 2) / nextPx
        return { panXCm: nextPanX, panYCm: nextPanY, pxPerCm: nextPx }
      })
    },
    [size.height, size.width, toWorldX, toWorldY],
  )

  const handleContainerPointerDown = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (e.button !== 0) return
      if (dragTarget) return
      e.currentTarget.setPointerCapture(e.pointerId)
      setDragTarget({
        kind: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: camera.panXCm,
        startPanY: camera.panYCm,
      })
    },
    [camera.panXCm, camera.panYCm, dragTarget],
  )

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (!dragTarget) return
      if (dragTarget.kind === 'pan') {
        const dx = (e.clientX - dragTarget.startClientX) / camera.pxPerCm
        const dy = (e.clientY - dragTarget.startClientY) / camera.pxPerCm
        setCamera((prev) => ({
          ...prev,
          panXCm: clamp(dragTarget.startPanX - dx, -80, 80),
          panYCm: clamp(dragTarget.startPanY + dy, -35, 35),
        }))
        return
      }

      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const wx = toWorldX(sx)
      const wy = toWorldY(sy)

      const absF = Math.abs(focalLengthCm)
      const xSnapCandidates = e.shiftKey
        ? []
        : [-2 * absF, -absF, -absF / 2, Math.round(wx)]

      if (dragTarget.kind === 'object-base') {
        const snappedX = snapValue(wx, xSnapCandidates, 0.45)
        const clampedX = Math.round(clamp(snappedX, -60, -0.5) * 10) / 10
        onUpdateObject(dragTarget.objectId, { x: clampedX })
      } else if (dragTarget.kind === 'object-tip') {
        const snappedX = snapValue(wx, xSnapCandidates, 0.45)
        const clampedX = Math.round(clamp(snappedX, -60, -0.5) * 10) / 10
        const ySnappedPreset = e.shiftKey
          ? wy
          : snapValue(wy, [-5, -2, -1, 1, 2, 5], 0.3)
        const rawY = e.shiftKey
          ? wy
          : snapValue(ySnappedPreset, [Math.round(ySnappedPreset * 2) / 2], 0.2)
        const safeY =
          Math.abs(rawY) < 0.5 ? (rawY >= 0 ? 0.5 : -0.5) : clamp(rawY, -12, 12)
        onUpdateObject(dragTarget.objectId, {
          x: clampedX,
          height: Math.round(safeY * 10) / 10,
        })
      } else if (dragTarget.kind === 'focal') {
        const lensSign = focalLengthCm >= 0 ? 1 : -1
        const signedPos = wx * dragTarget.sign
        const absClamped = clamp(signedPos, 2, 35)
        const snappedAbs = e.shiftKey
          ? absClamped
          : snapValue(absClamped, [5, 10, 20], 0.45)
        const rounded = Math.round(snappedAbs * 2) / 2
        onUpdateFocalLength(lensSign * rounded)
      }
    },
    [
      camera.pxPerCm,
      dragTarget,
      focalLengthCm,
      onUpdateFocalLength,
      onUpdateObject,
      toWorldX,
      toWorldY,
    ],
  )

  const handlePointerUp = useCallback((e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragTarget) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // Ignore if capture already released
      }
      setDragTarget(null)
    }
  }, [dragTarget])

  const startHandleDrag = useCallback(
    (e: ReactPointerEvent<SVGGElement>, target: DragTarget, selectId?: string) => {
      e.stopPropagation()
      if (selectId) onSelectObject(selectId)
      const svg = containerRef.current?.querySelector('svg')
      svg?.setPointerCapture(e.pointerId)
      setDragTarget(target)
    },
    [onSelectObject],
  )

  const graduationStep = useMemo(() => {
    if (camera.pxPerCm >= 20) return 5
    if (camera.pxPerCm >= 9) return 5
    return 10
  }, [camera.pxPerCm])

  const axisTicks = useMemo(() => {
    const startCm = Math.ceil(worldBounds.xMin / 1)
    const endCm = Math.floor(worldBounds.xMax / 1)
    const ticks: Array<{ xCm: number; major: boolean; label: string | null }> = []
    for (let x = startCm; x <= endCm; x++) {
      if (x === 0) continue
      const major = x % graduationStep === 0
      if (!major && camera.pxPerCm < 11) continue
      const tooCloseToFocus =
        Math.abs(x - focalLengthCm) < 1.3 || Math.abs(x + focalLengthCm) < 1.3
      ticks.push({
        xCm: x,
        major,
        label: major && !tooCloseToFocus ? String(x).replace('-', '−') : null,
      })
    }
    return ticks
  }, [camera.pxPerCm, focalLengthCm, graduationStep, worldBounds.xMax, worldBounds.xMin])

  const axisScreenY = toScreenY(0)
  const lensScreenX = toScreenX(0)
  const focalObjX = -focalLengthCm
  const focalImgX = focalLengthCm
  const fObjScreenX = toScreenX(focalObjX)
  const fImgScreenX = toScreenX(focalImgX)
  const twoFObjScreenX = toScreenX(2 * focalObjX)
  const twoFImgScreenX = toScreenX(2 * focalImgX)
  const lensTopY = toScreenY(lensMaxExtentCm)
  const lensBottomY = toScreenY(-lensMaxExtentCm)
  const nominalTopY = toScreenY(LENS_HALF_HEIGHT_CM)
  const nominalBottomY = toScreenY(-LENS_HALF_HEIGHT_CM)

  const gridSpacingPx = Math.max(14, camera.pxPerCm * 2)
  const gridOffsetX = ((size.width / 2 - camera.panXCm * camera.pxPerCm) % gridSpacingPx + gridSpacingPx) % gridSpacingPx
  const gridOffsetY = ((size.height / 2 + camera.panYCm * camera.pxPerCm) % gridSpacingPx + gridSpacingPx) % gridSpacingPx

  const cursorClass =
    dragTarget?.kind === 'pan'
      ? 'cursor-grabbing'
      : dragTarget?.kind === 'object-tip'
        ? 'cursor-move'
        : dragTarget?.kind === 'object-base' || dragTarget?.kind === 'focal'
          ? 'cursor-ew-resize'
          : hoveredHandle?.startsWith('tip')
            ? 'cursor-move'
            : hoveredHandle
              ? 'cursor-ew-resize'
              : 'cursor-grab'

  const zoomPercent = Math.round((camera.pxPerCm / 14) * 100)

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      className={cn(
        'relative h-full w-full overflow-hidden bg-background select-none',
        cursorClass,
      )}
    >
      <svg
        width={size.width}
        height={size.height}
        className="block h-full w-full touch-none"
        onPointerDown={handleContainerPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <defs>
          <pattern
            id="lens-dot-grid"
            width={gridSpacingPx}
            height={gridSpacingPx}
            x={gridOffsetX}
            y={gridOffsetY}
            patternUnits="userSpaceOnUse"
          >
            <circle cx={0.8} cy={0.8} r={0.8} fill="rgba(255,255,255,0.06)" />
          </pattern>
        </defs>

        {/* Background micro-dot grid */}
        <rect width={size.width} height={size.height} fill="url(#lens-dot-grid)" />

        {/* Optical axis (Delta) */}
        <g aria-label="Axe optique">
          <line
            x1={0}
            y1={axisScreenY}
            x2={size.width - 10}
            y2={axisScreenY}
            stroke="#52525b"
            strokeWidth={1.25}
          />
          <polygon
            points={computeArrowHeadPoints(size.width - 4, axisScreenY, 1, 0, 8, 3.5)}
            fill="#71717a"
          />
          {displayOptions.showAnnotations && (
            <>
              <text
                x={size.width - 18}
                y={axisScreenY - 9}
                textAnchor="end"
                fill="#71717a"
                fontSize={10.5}
                fontWeight={500}
              >
                +
              </text>
              <text
                x={12}
                y={axisScreenY - 9}
                textAnchor="start"
                fill="#71717a"
                fontSize={10.5}
                fontWeight={500}
              >
                (Δ)
              </text>
            </>
          )}

          {/* Axis ruler graduations */}
          {axisTicks.map((tick) => {
            const tx = toScreenX(tick.xCm)
            if (tx < 16 || tx > size.width - 16) return null
            return (
              <g key={tick.xCm}>
                <line
                  x1={tx}
                  y1={axisScreenY - (tick.major ? 4 : 2)}
                  x2={tx}
                  y2={axisScreenY + (tick.major ? 4 : 2)}
                  stroke={tick.major ? '#52525b' : '#32323c'}
                  strokeWidth={1}
                />
                {tick.label && displayOptions.showAnnotations && (
                  <text
                    x={tx}
                    y={axisScreenY + 15}
                    textAnchor="middle"
                    fill="#6e6e7a"
                    fontSize={9.5}
                    className="tabular-nums"
                  >
                    {tick.label}
                  </text>
                )}
              </g>
            )
          })}
        </g>

        {/* Thin lens symbol */}
        <g aria-label="Lentille mince">
          {lensMaxExtentCm > LENS_HALF_HEIGHT_CM && (
            <>
              <line
                x1={lensScreenX}
                y1={lensTopY}
                x2={lensScreenX}
                y2={nominalTopY}
                stroke="#71717a"
                strokeWidth={1.1}
                strokeDasharray="3 3"
              />
              <line
                x1={lensScreenX}
                y1={nominalBottomY}
                x2={lensScreenX}
                y2={lensBottomY}
                stroke="#71717a"
                strokeWidth={1.1}
                strokeDasharray="3 3"
              />
            </>
          )}

          <line
            x1={lensScreenX}
            y1={nominalTopY}
            x2={lensScreenX}
            y2={nominalBottomY}
            stroke="#e4e4e7"
            strokeWidth={2}
          />

          {focalLengthCm > 0 ? (
            <>
              {/* Convergent outward arrows */}
              <polyline
                points={`${lensScreenX - 6},${nominalTopY + 8} ${lensScreenX},${nominalTopY} ${lensScreenX + 6},${nominalTopY + 8}`}
                fill="none"
                stroke="#e4e4e7"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={`${lensScreenX - 6},${nominalBottomY - 8} ${lensScreenX},${nominalBottomY} ${lensScreenX + 6},${nominalBottomY - 8}`}
                fill="none"
                stroke="#e4e4e7"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              {/* Divergent inward arrows */}
              <polyline
                points={`${lensScreenX - 6},${nominalTopY - 7} ${lensScreenX},${nominalTopY + 1} ${lensScreenX + 6},${nominalTopY - 7}`}
                fill="none"
                stroke="#e4e4e7"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={`${lensScreenX - 6},${nominalBottomY + 7} ${lensScreenX},${nominalBottomY - 1} ${lensScreenX + 6},${nominalBottomY + 7}`}
                fill="none"
                stroke="#e4e4e7"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          <circle cx={lensScreenX} cy={axisScreenY} r={3} fill="#e4e4e7" />

          {displayOptions.showAnnotations && (
            <>
              <text
                x={lensScreenX + 10}
                y={Math.max(18, nominalTopY + 10)}
                fill="#a1a1aa"
                fontSize={11}
                fontWeight={600}
              >
                ℒ
              </text>
              <text
                x={lensScreenX + 8}
                y={axisScreenY + 15}
                fill="#d4d4d8"
                fontSize={11.5}
                fontWeight={600}
              >
                O
              </text>
            </>
          )}
        </g>

        {/* Secondary markers 2F and 2F' */}
        <g aria-label="Repères 2F et 2F'">
          {[
            { sx: twoFObjScreenX, label: '2F' },
            { sx: twoFImgScreenX, label: "2F'" },
          ].map((marker) => (
            <g key={marker.label}>
              <line
                x1={marker.sx}
                y1={axisScreenY - 4}
                x2={marker.sx}
                y2={axisScreenY + 4}
                stroke="#52525b"
                strokeWidth={1.2}
              />
              {displayOptions.showAnnotations && (
                <text
                  x={marker.sx}
                  y={axisScreenY - 9}
                  textAnchor="middle"
                  fill="#71717a"
                  fontSize={10}
                  fontWeight={500}
                >
                  {marker.label}
                </text>
              )}
            </g>
          ))}
        </g>

        {/* Principal rays */}
        {displayOptions.showRays &&
          computedObjects.map(({ obj, solution, rays }) => {
            if (!obj.visible) return null
            const isSelected = obj.id === selectedEntry?.obj.id
            if (!isSelected && !displayOptions.showAllObjectRays) return null
            const groupOpacity = isSelected ? 1 : 0.34

            return (
              <g key={`rays-${obj.id}`} opacity={groupOpacity}>
                {rays.map((ray) => {
                  const incX1 = toScreenX(ray.incident.x1)
                  const incY1 = toScreenY(ray.incident.y1)
                  const incX2 = toScreenX(ray.incident.x2)
                  const incY2 = toScreenY(ray.incident.y2)
                  const emX1 = toScreenX(ray.emerging.x1)
                  const emY1 = toScreenY(ray.emerging.y1)
                  const emX2 = toScreenX(ray.emerging.x2)
                  const emY2 = toScreenY(ray.emerging.y2)

                  const incChevron = computeRayChevronPoints(incX1, incY1, incX2, incY2, 0.5)
                  const emChevron = computeRayChevronPoints(emX1, emY1, emX2, emY2, 0.42)

                  return (
                    <g key={`ray-${obj.id}-${ray.id}`}>
                      {/* Dotted construction guide (e.g. Ray 3 through F) */}
                      {ray.constructionGuide && (
                        <line
                          x1={toScreenX(ray.constructionGuide.x1)}
                          y1={toScreenY(ray.constructionGuide.y1)}
                          x2={toScreenX(ray.constructionGuide.x2)}
                          y2={toScreenY(ray.constructionGuide.y2)}
                          stroke={ray.color}
                          strokeOpacity={0.35}
                          strokeWidth={1.15}
                          strokeDasharray="2.5 3.5"
                        />
                      )}

                      {/* Dashed virtual backward extension */}
                      {displayOptions.showVirtualExtensions && ray.virtualExtension && (
                        <line
                          x1={toScreenX(ray.virtualExtension.x1)}
                          y1={toScreenY(ray.virtualExtension.y1)}
                          x2={toScreenX(ray.virtualExtension.x2)}
                          y2={toScreenY(ray.virtualExtension.y2)}
                          stroke={ray.color}
                          strokeOpacity={0.72}
                          strokeWidth={1.35}
                          strokeDasharray="5 4"
                        />
                      )}

                      {/* Incident ray */}
                      <line
                        x1={incX1}
                        y1={incY1}
                        x2={incX2}
                        y2={incY2}
                        stroke={ray.color}
                        strokeOpacity={0.9}
                        strokeWidth={isSelected ? 1.65 : 1.25}
                      />
                      {isSelected && incChevron && (
                        <polyline
                          points={incChevron}
                          fill="none"
                          stroke={ray.color}
                          strokeWidth={1.55}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Emerging ray */}
                      <line
                        x1={emX1}
                        y1={emY1}
                        x2={emX2}
                        y2={emY2}
                        stroke={ray.color}
                        strokeOpacity={0.9}
                        strokeWidth={isSelected ? 1.65 : 1.25}
                      />
                      {isSelected && emChevron && (
                        <polyline
                          points={emChevron}
                          fill="none"
                          stroke={ray.color}
                          strokeWidth={1.55}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Lens intersection dot */}
                      {isSelected && ray.id !== 2 && (
                        <circle
                          cx={lensScreenX}
                          cy={toScreenY(ray.lensHitY)}
                          r={2.4}
                          fill={ray.color}
                        />
                      )}
                    </g>
                  )
                })}

                {/* Infinity badge on emerging beam */}
                {isSelected && solution.nature === 'infinity' && displayOptions.showAnnotations && (
                  <g transform={`translate(${lensScreenX + Math.min(180, Math.max(90, size.width * 0.16))}, ${toScreenY(obj.height * 0.45)})`}>
                    <rect
                      x={-72}
                      y={-11}
                      width={144}
                      height={22}
                      rx={5}
                      fill="#131317"
                      fillOpacity={0.9}
                      stroke="#27272f"
                      strokeWidth={1}
                    />
                    <text
                      x={0}
                      y={3.5}
                      textAnchor="middle"
                      fill="#d4d4d8"
                      fontSize={10.5}
                      fontWeight={500}
                    >
                      {`Image à l’infini (${obj.baseLabel}'${obj.tipLabel}' → ∞)`}
                    </text>
                  </g>
                )}
              </g>
            )
          })}

        {/* Image arrows A'B' */}
        {computedObjects.map(({ obj, solution }) => {
          if (
            !obj.visible ||
            solution.nature === 'infinity' ||
            solution.xPrime === null ||
            solution.heightPrime === null
          ) {
            return null
          }
          const isSelected = obj.id === selectedEntry?.obj.id
          const ix = toScreenX(solution.xPrime)
          const iyBase = axisScreenY
          const iyTip = toScreenY(solution.heightPrime)
          const isVirtual = solution.nature === 'virtual'
          const dirY = iyTip <= iyBase ? -1 : 1
          const baseLabelY = dirY < 0 ? iyBase + 15 : iyBase - 8
          const tipLabelY = dirY < 0 ? iyTip - 8 : iyTip + 15
          const imgColor = isSelected ? (isVirtual ? '#c4b5fd' : '#34d399') : obj.color

          return (
            <g
              key={`img-${obj.id}`}
              opacity={isSelected ? 1 : 0.65}
              onPointerDown={(e) => {
                e.stopPropagation()
                onSelectObject(obj.id)
              }}
            >
              <line
                x1={ix}
                y1={iyBase}
                x2={ix}
                y2={iyTip}
                stroke={imgColor}
                strokeWidth={isSelected ? 2.4 : 1.9}
                strokeDasharray={isVirtual ? '5 3.5' : undefined}
              />
              <polygon
                points={computeArrowHeadPoints(ix, iyTip, 0, dirY, 9, 4.4)}
                fill={isVirtual ? '#09090b' : imgColor}
                stroke={imgColor}
                strokeWidth={1.5}
              />
              <circle cx={ix} cy={iyTip} r={2.6} fill={imgColor} />

              {displayOptions.showAnnotations && (
                <>
                  <text
                    x={ix + 7}
                    y={baseLabelY}
                    fill={imgColor}
                    fontSize={11.5}
                    fontWeight={600}
                  >
                    {`${obj.baseLabel}'`}
                  </text>
                  <text
                    x={ix + 7}
                    y={tipLabelY}
                    fill={imgColor}
                    fontSize={11.5}
                    fontWeight={600}
                  >
                    {`${obj.tipLabel}'`}
                  </text>
                </>
              )}
            </g>
          )
        })}

        {/* Draggable focal points F & F' */}
        {[
          { sx: fObjScreenX, label: 'F', sign: -1 as const, key: 'focal-F' },
          { sx: fImgScreenX, label: "F'", sign: 1 as const, key: 'focal-Fp' },
        ].map((f) => {
          const active = hoveredHandle === f.key || (dragTarget?.kind === 'focal' && dragTarget.sign === f.sign)
          return (
            <g
              key={f.key}
              onPointerEnter={() => setHoveredHandle(f.key)}
              onPointerLeave={() => setHoveredHandle((prev) => (prev === f.key ? null : prev))}
              onPointerDown={(e) => startHandleDrag(e, { kind: 'focal', sign: f.sign })}
            >
              <circle cx={f.sx} cy={axisScreenY} r={12} fill="transparent" />
              {active && (
                <circle
                  cx={f.sx}
                  cy={axisScreenY}
                  r={7}
                  fill="none"
                  stroke="#e4e4e7"
                  strokeOpacity={0.35}
                  strokeWidth={1.25}
                />
              )}
              <line
                x1={f.sx}
                y1={axisScreenY - 6}
                x2={f.sx}
                y2={axisScreenY + 6}
                stroke="#f4f4f5"
                strokeWidth={1.6}
              />
              <circle cx={f.sx} cy={axisScreenY} r={3.2} fill="#f4f4f5" />
              {displayOptions.showAnnotations && (
                <text
                  x={f.sx}
                  y={axisScreenY - 11}
                  textAnchor="middle"
                  fill="#f4f4f5"
                  fontSize={11.5}
                  fontWeight={600}
                >
                  {f.label}
                </text>
              )}
            </g>
          )
        })}

        {/* Draggable objects AB, CD, ... */}
        {computedObjects.map(({ obj }) => {
          if (!obj.visible) return null
          const isSelected = obj.id === selectedEntry?.obj.id
          const ox = toScreenX(obj.x)
          const oyBase = axisScreenY
          const oyTip = toScreenY(obj.height)
          const dirY = oyTip <= oyBase ? -1 : 1
          const baseLabelY = dirY < 0 ? oyBase + 15 : oyBase - 8
          const tipLabelY = dirY < 0 ? oyTip - 8 : oyTip + 15
          const tipHoverKey = `tip-${obj.id}`
          const baseHoverKey = `base-${obj.id}`
          const tipActive =
            hoveredHandle === tipHoverKey ||
            (dragTarget?.kind === 'object-tip' && dragTarget.objectId === obj.id)
          const baseActive =
            hoveredHandle === baseHoverKey ||
            (dragTarget?.kind === 'object-base' && dragTarget.objectId === obj.id)

          return (
            <g key={`obj-${obj.id}`}>
              {/* Shaft */}
              <line
                x1={ox}
                y1={oyBase}
                x2={ox}
                y2={oyTip}
                stroke={obj.color}
                strokeWidth={isSelected ? 2.5 : 1.9}
                strokeOpacity={isSelected ? 1 : 0.72}
              />
              {/* Arrow head */}
              <polygon
                points={computeArrowHeadPoints(ox, oyTip, 0, dirY, 9, 4.4)}
                fill={obj.color}
                fillOpacity={isSelected ? 1 : 0.75}
              />

              {/* Annotations A and B */}
              {displayOptions.showAnnotations && (
                <>
                  <text
                    x={ox - 9}
                    y={baseLabelY}
                    textAnchor="end"
                    fill={obj.color}
                    fontSize={11.5}
                    fontWeight={600}
                  >
                    {obj.baseLabel}
                  </text>
                  <text
                    x={ox - 9}
                    y={tipLabelY}
                    textAnchor="end"
                    fill={obj.color}
                    fontSize={11.5}
                    fontWeight={600}
                  >
                    {obj.tipLabel}
                  </text>
                </>
              )}

              {/* Base handle A (horizontal drag) */}
              <g
                onPointerEnter={() => setHoveredHandle(baseHoverKey)}
                onPointerLeave={() =>
                  setHoveredHandle((prev) => (prev === baseHoverKey ? null : prev))
                }
                onPointerDown={(e) =>
                  startHandleDrag(
                    e,
                    { kind: 'object-base', objectId: obj.id },
                    obj.id,
                  )
                }
              >
                <circle cx={ox} cy={oyBase} r={13} fill="transparent" />
                {(isSelected || baseActive) && (
                  <circle
                    cx={ox}
                    cy={oyBase}
                    r={baseActive ? 7.5 : 5.5}
                    fill="none"
                    stroke={obj.color}
                    strokeOpacity={baseActive ? 0.55 : 0.3}
                    strokeWidth={1.25}
                  />
                )}
                <circle cx={ox} cy={oyBase} r={3.2} fill={obj.color} />
              </g>

              {/* Tip handle B (2D drag) */}
              <g
                onPointerEnter={() => setHoveredHandle(tipHoverKey)}
                onPointerLeave={() =>
                  setHoveredHandle((prev) => (prev === tipHoverKey ? null : prev))
                }
                onPointerDown={(e) =>
                  startHandleDrag(
                    e,
                    { kind: 'object-tip', objectId: obj.id },
                    obj.id,
                  )
                }
              >
                <circle cx={ox} cy={oyTip} r={14} fill="transparent" />
                {(isSelected || tipActive) && (
                  <circle
                    cx={ox}
                    cy={oyTip}
                    r={tipActive ? 8.5 : 6.5}
                    fill="none"
                    stroke={obj.color}
                    strokeOpacity={tipActive ? 0.6 : 0.3}
                    strokeWidth={1.25}
                  />
                )}
              </g>
            </g>
          )
        })}

        {/* Distance dimension brackets (cotations) for selected object */}
        {displayOptions.showDistances && selectedEntry && selectedEntry.obj.visible && (
          <g aria-label="Cotations des distances" pointerEvents="none">
            {(() => {
              const { obj, solution } = selectedEntry
              const objX = toScreenX(obj.x)
              const imgX =
                solution.xPrime !== null && Math.abs(solution.xPrime) <= 120
                  ? toScreenX(solution.xPrime)
                  : null
              const row1Y = axisScreenY + 30
              const row2Y = axisScreenY + 52
              const row3Y = axisScreenY + 74

              const hBounds = [
                {
                  key: 'f',
                  x1: lensScreenX,
                  x2: fImgScreenX,
                  y: row1Y,
                  barLabel: "OF'",
                  valLabel: formatSignedCm(focalLengthCm, 1),
                  color: '#a1a1aa',
                },
                {
                  key: 'oa',
                  x1: lensScreenX,
                  x2: objX,
                  y: row2Y,
                  barLabel: `O${obj.baseLabel}`,
                  valLabel: formatSignedCm(obj.x, 1),
                  color: '#d4d4d8',
                },
              ]

              if (imgX !== null && solution.xPrime !== null) {
                hBounds.push({
                  key: 'oap',
                  x1: lensScreenX,
                  x2: imgX,
                  y: row3Y,
                  barLabel: `O${obj.baseLabel}'`,
                  valLabel: formatSignedCm(solution.xPrime, 1),
                  color: solution.nature === 'virtual' ? '#c4b5fd' : '#34d399',
                })
              }

              const objTipY = toScreenY(obj.height)
              const imgTipY =
                solution.heightPrime !== null && Math.abs(solution.heightPrime) <= 50
                  ? toScreenY(solution.heightPrime)
                  : null

              const objHeightDimX = objX - 24
              const imgHeightDimX = imgX !== null ? imgX + 24 : null

              return (
                <>
                  {hBounds.map((dim) => {
                    const span = Math.abs(dim.x2 - dim.x1)
                    if (span < 12) return null
                    const midX = (dim.x1 + dim.x2) / 2
                    const fullText = `${dim.barLabel} = ${dim.valLabel}`
                    const boxWidth = fullText.length * 6.1 + 12
                    const dir = dim.x2 >= dim.x1 ? 1 : -1

                    return (
                      <g key={dim.key} opacity={0.88}>
                        {/* Extension guides from axis */}
                        <line
                          x1={dim.x1}
                          y1={axisScreenY + 4}
                          x2={dim.x1}
                          y2={dim.y + 4}
                          stroke={dim.color}
                          strokeOpacity={0.28}
                          strokeWidth={1}
                          strokeDasharray="2 2"
                        />
                        <line
                          x1={dim.x2}
                          y1={axisScreenY + 4}
                          x2={dim.x2}
                          y2={dim.y + 4}
                          stroke={dim.color}
                          strokeOpacity={0.28}
                          strokeWidth={1}
                          strokeDasharray="2 2"
                        />
                        {/* Dimension line + arrow at target endpoint */}
                        <line
                          x1={dim.x1}
                          y1={dim.y}
                          x2={dim.x2}
                          y2={dim.y}
                          stroke={dim.color}
                          strokeOpacity={0.65}
                          strokeWidth={1.1}
                        />
                        <circle
                          cx={dim.x1}
                          cy={dim.y}
                          r={2}
                          fill={dim.color}
                          fillOpacity={0.8}
                        />
                        <polygon
                          points={computeArrowHeadPoints(dim.x2, dim.y, dir, 0, 6.5, 2.8)}
                          fill={dim.color}
                          fillOpacity={0.85}
                        />
                        {/* Label pill halo + overbar above symbol */}
                        <rect
                          x={midX - boxWidth / 2}
                          y={dim.y - 9}
                          width={boxWidth}
                          height={16}
                          rx={3}
                          fill="#09090b"
                          fillOpacity={0.9}
                        />
                        <text
                          x={midX}
                          y={dim.y + 3}
                          textAnchor="middle"
                          fill={dim.color}
                          fontSize={10}
                          fontWeight={500}
                          className="tabular-nums"
                        >
                          {fullText}
                        </text>
                        <line
                          x1={midX - boxWidth / 2 + 5.5}
                          y1={dim.y - 6.5}
                          x2={midX - boxWidth / 2 + 5.5 + dim.barLabel.length * 6.2}
                          y2={dim.y - 6.5}
                          stroke={dim.color}
                          strokeWidth={0.95}
                        />
                      </g>
                    )
                  })}

                  {/* Vertical height dimension AB */}
                  {Math.abs(objTipY - axisScreenY) >= 18 && (
                    <g opacity={0.82}>
                      <line
                        x1={objX - 4}
                        y1={objTipY}
                        x2={objHeightDimX - 3}
                        y2={objTipY}
                        stroke="#a1a1aa"
                        strokeOpacity={0.35}
                        strokeWidth={1}
                        strokeDasharray="2 2"
                      />
                      <line
                        x1={objHeightDimX}
                        y1={axisScreenY}
                        x2={objHeightDimX}
                        y2={objTipY}
                        stroke="#a1a1aa"
                        strokeOpacity={0.65}
                        strokeWidth={1.1}
                      />
                      <rect
                        x={objHeightDimX - 58}
                        y={(axisScreenY + objTipY) / 2 - 8}
                        width={54}
                        height={15}
                        rx={3}
                        fill="#09090b"
                        fillOpacity={0.88}
                      />
                      <text
                        x={objHeightDimX - 6}
                        y={(axisScreenY + objTipY) / 2 + 3}
                        textAnchor="end"
                        fill="#d4d4d8"
                        fontSize={9.5}
                        fontWeight={500}
                        className="tabular-nums"
                      >
                        {formatSignedCm(obj.height, 1)}
                      </text>
                    </g>
                  )}

                  {/* Vertical height dimension A'B' */}
                  {imgHeightDimX !== null &&
                    imgTipY !== null &&
                    solution.heightPrime !== null &&
                    Math.abs(imgTipY - axisScreenY) >= 18 && (
                      <g opacity={0.88}>
                        {(() => {
                          const imgDimColor =
                            solution.nature === 'virtual' ? '#c4b5fd' : '#34d399'
                          return (
                            <>
                              <line
                                x1={imgX! + 4}
                                y1={imgTipY}
                                x2={imgHeightDimX + 3}
                                y2={imgTipY}
                                stroke={imgDimColor}
                                strokeOpacity={0.35}
                                strokeWidth={1}
                                strokeDasharray="2 2"
                              />
                              <line
                                x1={imgHeightDimX}
                                y1={axisScreenY}
                                x2={imgHeightDimX}
                                y2={imgTipY}
                                stroke={imgDimColor}
                                strokeOpacity={0.65}
                                strokeWidth={1.1}
                              />
                              <rect
                                x={imgHeightDimX + 4}
                                y={(axisScreenY + imgTipY) / 2 - 8}
                                width={54}
                                height={15}
                                rx={3}
                                fill="#09090b"
                                fillOpacity={0.88}
                              />
                              <text
                                x={imgHeightDimX + 6}
                                y={(axisScreenY + imgTipY) / 2 + 3}
                                textAnchor="start"
                                fill={imgDimColor}
                                fontSize={9.5}
                                fontWeight={500}
                                className="tabular-nums"
                              >
                                {formatSignedCm(solution.heightPrime, 1)}
                              </text>
                            </>
                          )
                        })()}
                      </g>
                    )}
                </>
              )
            })()}
          </g>
        )}
      </svg>

      {/* Top-left floating preset bar */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto no-scrollbar rounded-lg border border-border bg-panel/92 p-0.5 shadow-lg">
          {LENS_PRESETS.map((preset) => {
            const active = activePresetId === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={cn(
                  'h-6 shrink-0 whitespace-nowrap rounded-md px-2 text-[11px] font-medium',
                  active
                    ? 'bg-accent text-foreground'
                    : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                )}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Bottom-left zoom & framing bar */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-border bg-panel/92 p-0.5 shadow-lg">
          <button
            type="button"
            onClick={() => adjustZoom(1 / 1.2)}
            aria-label="Dézoomer"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
          <span className="w-[4ch] text-center text-[10.5px] font-medium tabular-nums text-muted-foreground">
            {zoomPercent}%
          </span>
          <button
            type="button"
            onClick={() => adjustZoom(1.2)}
            aria-label="Zoomer"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
          <span className="mx-0.5 h-3.5 w-px bg-border" aria-hidden="true" />
          <button
            type="button"
            onClick={handleFitView}
            title="Ajuster la vue à la construction"
            className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[10.5px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Maximize2 className="h-3 w-3" strokeWidth={1.6} />
            <span className="hidden sm:inline">Ajuster</span>
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Recentrer la vue"
            title="Recentrer"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Bottom-right minimal ray legend (hidden on narrow mobile screens) */}
      {displayOptions.showRays && (
        <div className="pointer-events-none absolute right-2.5 bottom-2.5 hidden items-center gap-3 rounded-lg border border-border bg-panel/90 px-2.5 py-1.5 text-[10.5px] text-muted-foreground shadow-lg sm:flex">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="h-[2px] w-3.5 rounded-full"
              style={{ backgroundColor: RAY_COLORS[1] }}
            />
            <span>{"// → F'"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="h-[2px] w-3.5 rounded-full"
              style={{ backgroundColor: RAY_COLORS[2] }}
            />
            <span>Par O</span>
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="h-[2px] w-3.5 rounded-full"
              style={{ backgroundColor: RAY_COLORS[3] }}
            />
            <span>Par F → //</span>
          </span>
          {anyVirtualImageVisible && displayOptions.showVirtualExtensions && (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap border-l border-border pl-2.5 text-zinc-300">
              <span className="w-4 border-t-[1.5px] border-dashed border-zinc-400" />
              <span>Prolongements</span>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
