import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { CrystalRecord } from '../../shared/chemistry.ts'
import {
  type CrystalCellGeometry,
  buildCrystalCellGeometry,
} from '@/lib/crystal-3d'
import { cn } from '@/lib/utils'

export interface Crystal3DStageProps {
  crystal: CrystalRecord
  compactMode: boolean
  clipToCell: boolean
  repeat: 1 | 2
  showTangency: boolean
  showInterstitial: boolean
  isolatedSpeciesLabel?: string | null
  autoRotate: boolean
  resetSignal: number
  ariaLabel: string
  className?: string
  compactView?: boolean
}

interface DepthAtomEntry {
  x: number
  y: number
  z: number
  mat: THREE.MeshPhysicalMaterial
  dimmedByIsolation: boolean
}

interface DepthBondEntry {
  x: number
  y: number
  z: number
  mat: THREE.Material
  baseOpacity: number
  dimmedByIsolation: boolean
}

interface DepthWireframeData {
  positions: Float32Array
  colorAttr: THREE.BufferAttribute
}

const UP_VEC = new THREE.Vector3(0, 1, 0)
const ISOLATED_DIM_OPACITY = 0.02

function buildCrystalSceneGroup(
  geom: CrystalCellGeometry,
  compactMode: boolean,
  clipToCell: boolean,
  repeat: 1 | 2,
  showTangency: boolean,
  showInterstitial: boolean,
  isolatedSpeciesLabel: string | null,
  sphereGeo: THREE.SphereGeometry,
  cylinderGeo: THREE.CylinderGeometry,
  octGeo: THREE.OctahedronGeometry,
  tetGeo: THREE.TetrahedronGeometry,
): THREE.Group {
  const group = new THREE.Group()
  const materials: THREE.Material[] = []
  const geometries: THREE.BufferGeometry[] = []
  const matCache = new Map<string, THREE.MeshPhysicalMaterial>()

  const isDepthFading = repeat === 2
  const depthAtoms: DepthAtomEntry[] = []
  const depthBonds: DepthBondEntry[] = []
  let depthWireframe: DepthWireframeData | null = null

  const shouldClip = clipToCell && repeat === 1 && geom.clipPlanes.length > 0
  const clipPlanes = shouldClip
    ? geom.clipPlanes.map(
        (p) =>
          new THREE.Plane(
            new THREE.Vector3(p.normal[0], p.normal[1], p.normal[2]),
            p.constant,
          ),
      )
    : null

  const makeAtomMat = (colorHex: string, dimmed: boolean, perInstance: boolean) => {
    const cacheKey = `${colorHex}:${dimmed ? 'dim' : 'full'}`
    if (!perInstance) {
      const existing = matCache.get(cacheKey)
      if (existing) return existing
    }
    const isTransparent = perInstance || dimmed
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      roughness: 0.24,
      metalness: 0.14,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
      transparent: isTransparent,
      opacity: dimmed ? ISOLATED_DIM_OPACITY : 1,
      depthWrite: !dimmed,
      side: shouldClip ? THREE.DoubleSide : THREE.FrontSide,
      clippingPlanes: clipPlanes,
      clipShadows: shouldClip,
    })
    materials.push(mat)
    if (!perInstance) matCache.set(cacheKey, mat)
    return mat
  }

  // 1. Atoms
  for (const atom of geom.atoms) {
    const dimmed =
      isolatedSpeciesLabel !== null && atom.label !== isolatedSpeciesLabel
    const mat = makeAtomMat(atom.colorHex, dimmed, isDepthFading)
    if (isDepthFading) {
      depthAtoms.push({
        x: atom.x,
        y: atom.y,
        z: atom.z,
        mat,
        dimmedByIsolation: dimmed,
      })
    }
    const r = compactMode ? atom.radiusCompactA : atom.radiusExplodedA
    const mesh = new THREE.Mesh(sphereGeo, mat)
    mesh.position.set(atom.x, atom.y, atom.z)
    mesh.scale.setScalar(r)
    if (dimmed) mesh.renderOrder = 1
    else if (isDepthFading) mesh.renderOrder = 2
    group.add(mesh)
  }

  // 2. Unit-cell wireframe edges
  if (geom.edges.length > 0) {
    const edgeVerts = new Float32Array(geom.edges.length * 6)
    geom.edges.forEach((e, i) => {
      const idx = i * 6
      edgeVerts[idx] = e.from[0]
      edgeVerts[idx + 1] = e.from[1]
      edgeVerts[idx + 2] = e.from[2]
      edgeVerts[idx + 3] = e.to[0]
      edgeVerts[idx + 4] = e.to[1]
      edgeVerts[idx + 5] = e.to[2]
    })
    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', new THREE.BufferAttribute(edgeVerts, 3))
    geometries.push(lineGeo)

    if (isDepthFading) {
      const colors = new Float32Array(geom.edges.length * 6)
      for (let i = 0; i < colors.length; i += 3) {
        colors[i] = 0.62
        colors[i + 1] = 0.64
        colors[i + 2] = 0.69
      }
      const colorAttr = new THREE.BufferAttribute(colors, 3)
      lineGeo.setAttribute('color', colorAttr)
      const lineMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
      materials.push(lineMat)
      group.add(new THREE.LineSegments(lineGeo, lineMat))
      depthWireframe = { positions: edgeVerts, colorAttr }
    } else {
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x71717a,
        transparent: true,
        opacity: 0.72,
      })
      materials.push(lineMat)
      group.add(new THREE.LineSegments(lineGeo, lineMat))
    }
  }

  // 3. Bonds / coordination sticks in exploded mode
  if (!compactMode) {
    const pA = new THREE.Vector3()
    const pB = new THREE.Vector3()
    const dir = new THREE.Vector3()
    const mid = new THREE.Vector3()
    const quat = new THREE.Quaternion()

    for (const bond of geom.bonds) {
      pA.set(bond.from[0], bond.from[1], bond.from[2])
      pB.set(bond.to[0], bond.to[1], bond.to[2])
      dir.subVectors(pB, pA)
      const len = dir.length()
      if (len < 1e-4) continue
      const dirNorm = dir.clone().divideScalar(len)
      quat.setFromUnitVectors(UP_VEC, dirNorm)

      const dimmed =
        isolatedSpeciesLabel !== null &&
        (bond.labelA !== isolatedSpeciesLabel || bond.labelB !== isolatedSpeciesLabel)
      const baseOpacity = bond.dashed ? 0.7 : 0.55

      if (bond.dashed) {
        const dashGeo = new THREE.BufferGeometry().setFromPoints([pA, pB])
        geometries.push(dashGeo)
        const dashMat = new THREE.LineDashedMaterial({
          color: 0x71717a,
          dashSize: 0.22,
          gapSize: 0.16,
          transparent: true,
          opacity: dimmed ? ISOLATED_DIM_OPACITY : baseOpacity,
          depthWrite: false,
        })
        materials.push(dashMat)
        const line = new THREE.Line(dashGeo, dashMat)
        line.computeLineDistances()
        group.add(line)
        if (isDepthFading) {
          mid.addVectors(pA, pB).multiplyScalar(0.5)
          depthBonds.push({
            x: mid.x,
            y: mid.y,
            z: mid.z,
            mat: dashMat,
            baseOpacity,
            dimmedByIsolation: dimmed,
          })
        }
        continue
      }

      const radius = 0.055
      const halfLen = len / 2
      mid.addVectors(pA, pB).multiplyScalar(0.5)

      const matA = new THREE.MeshBasicMaterial({
        color: bond.colorA,
        transparent: true,
        opacity: dimmed ? ISOLATED_DIM_OPACITY : baseOpacity,
        depthWrite: !dimmed && !isDepthFading,
      })
      materials.push(matA)
      const meshA = new THREE.Mesh(cylinderGeo, matA)
      meshA.position.copy(pA).lerp(mid, 0.5)
      meshA.quaternion.copy(quat)
      meshA.scale.set(radius, halfLen, radius)
      group.add(meshA)
      if (isDepthFading) {
        depthBonds.push({
          x: meshA.position.x,
          y: meshA.position.y,
          z: meshA.position.z,
          mat: matA,
          baseOpacity,
          dimmedByIsolation: dimmed,
        })
      }

      const matB =
        bond.colorA === bond.colorB && !isDepthFading
          ? matA
          : (() => {
              const m = new THREE.MeshBasicMaterial({
                color: bond.colorB,
                transparent: true,
                opacity: dimmed ? ISOLATED_DIM_OPACITY : baseOpacity,
                depthWrite: !dimmed && !isDepthFading,
              })
              materials.push(m)
              return m
            })()
      const meshB = new THREE.Mesh(cylinderGeo, matB)
      meshB.position.copy(mid).lerp(pB, 0.5)
      meshB.quaternion.copy(quat)
      meshB.scale.set(radius, halfLen, radius)
      group.add(meshB)
      if (isDepthFading) {
        depthBonds.push({
          x: meshB.position.x,
          y: meshB.position.y,
          z: meshB.position.z,
          mat: matB,
          baseOpacity,
          dimmedByIsolation: dimmed,
        })
      }
    }
  }

  // 4. Tangency vector highlight (e.g. face/body diagonal)
  if (showTangency && geom.tangency) {
    const pA = new THREE.Vector3(...geom.tangency.from)
    const pB = new THREE.Vector3(...geom.tangency.to)
    const dir = new THREE.Vector3().subVectors(pB, pA)
    const len = dir.length()
    if (len > 1e-4) {
      const tangMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        depthTest: false,
      })
      materials.push(tangMat)
      const cyl = new THREE.Mesh(cylinderGeo, tangMat)
      cyl.position.copy(pA).lerp(pB, 0.5)
      cyl.quaternion.setFromUnitVectors(UP_VEC, dir.divideScalar(len))
      cyl.scale.set(0.055, len, 0.055)
      cyl.renderOrder = 10
      group.add(cyl)
    }
  }

  // 5. Interstitial sites (Oh / Td / Cubic)
  if (showInterstitial && geom.interstitialSites.length > 0) {
    const octMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.25,
      transparent: true,
      opacity: 0.78,
    })
    const tetMat = new THREE.MeshPhysicalMaterial({
      color: 0x34d399,
      roughness: 0.25,
      transparent: true,
      opacity: 0.78,
    })
    materials.push(octMat, tetMat)

    for (const site of geom.interstitialSites) {
      const geo = site.kind === 'tetrahedral' ? tetGeo : octGeo
      const mat = site.kind === 'tetrahedral' ? tetMat : octMat
      const m = new THREE.Mesh(geo, mat)
      m.position.set(site.x, site.y, site.z)
      m.scale.setScalar(site.kind === 'tetrahedral' ? 0.24 : 0.3)
      group.add(m)
    }
  }

  group.userData.materials = materials
  group.userData.geometries = geometries
  group.userData.isDepthFading = isDepthFading
  group.userData.depthAtoms = depthAtoms
  group.userData.depthBonds = depthBonds
  group.userData.depthWireframe = depthWireframe
  return group
}

function updateDepthFade(
  group: THREE.Group,
  camera: THREE.PerspectiveCamera,
  target: THREE.Vector3,
  viewFwdScratch: THREE.Vector3,
): void {
  if (!group.userData.isDepthFading) return
  const depthAtoms = group.userData.depthAtoms as DepthAtomEntry[] | undefined
  if (!depthAtoms || depthAtoms.length === 0) return

  viewFwdScratch.subVectors(target, camera.position)
  const vLen = viewFwdScratch.length()
  if (vLen < 1e-4) return
  viewFwdScratch.divideScalar(vLen)

  const vx = viewFwdScratch.x
  const vy = viewFwdScratch.y
  const vz = viewFwdScratch.z

  let minDepth = Infinity
  let maxDepth = -Infinity
  for (let i = 0; i < depthAtoms.length; i++) {
    const a = depthAtoms[i]
    const d = a.x * vx + a.y * vy + a.z * vz
    if (d < minDepth) minDepth = d
    if (d > maxDepth) maxDepth = d
  }
  const span = Math.max(0.5, maxDepth - minDepth)

  for (let i = 0; i < depthAtoms.length; i++) {
    const a = depthAtoms[i]
    if (a.dimmedByIsolation) {
      a.mat.opacity = ISOLATED_DIM_OPACITY
      a.mat.depthWrite = false
      continue
    }
    const t = Math.max(0, Math.min(1, (a.x * vx + a.y * vy + a.z * vz - minDepth) / span))
    const fade = 1.0 - 0.88 * Math.pow(t, 1.35)
    a.mat.opacity = fade
    a.mat.depthWrite = fade >= 0.78
  }

  const depthBonds = group.userData.depthBonds as DepthBondEntry[] | undefined
  if (depthBonds) {
    for (let i = 0; i < depthBonds.length; i++) {
      const b = depthBonds[i]
      if (b.dimmedByIsolation) {
        b.mat.opacity = ISOLATED_DIM_OPACITY
        b.mat.depthWrite = false
        continue
      }
      const t = Math.max(
        0,
        Math.min(1, (b.x * vx + b.y * vy + b.z * vz - minDepth) / span),
      )
      const fade = 1.0 - 0.88 * Math.pow(t, 1.35)
      b.mat.opacity = b.baseOpacity * fade
      b.mat.depthWrite = false
    }
  }

  const wireframe = group.userData.depthWireframe as DepthWireframeData | null | undefined
  if (wireframe) {
    const { positions, colorAttr } = wireframe
    const colors = colorAttr.array as Float32Array
    for (let i = 0; i < positions.length; i += 3) {
      const t = Math.max(
        0,
        Math.min(
          1,
          (positions[i] * vx + positions[i + 1] * vy + positions[i + 2] * vz - minDepth) /
            span,
        ),
      )
      const w = 1.0 - 0.9 * Math.pow(t, 1.25)
      colors[i] = 0.055 + (0.62 - 0.055) * w
      colors[i + 1] = 0.055 + (0.64 - 0.055) * w
      colors[i + 2] = 0.07 + (0.69 - 0.07) * w
    }
    colorAttr.needsUpdate = true
  }
}

function disposeGroup(group: THREE.Group | null): void {
  if (!group) return
  const mats = group.userData.materials as THREE.Material[] | undefined
  if (mats) for (const m of mats) m.dispose()
  const geos = group.userData.geometries as THREE.BufferGeometry[] | undefined
  if (geos) for (const g of geos) g.dispose()
}

export function Crystal3DStage({
  crystal,
  compactMode,
  clipToCell,
  repeat,
  showTangency,
  showInterstitial,
  isolatedSpeciesLabel = null,
  autoRotate,
  resetSignal,
  ariaLabel,
  className,
  compactView = false,
}: Crystal3DStageProps) {
  const [webglFailed, setWebglFailed] = useState(false)

  const cellGeom = useMemo(
    () => buildCrystalCellGeometry(crystal, repeat),
    [crystal, repeat],
  )

  const containerRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const groupRef = useRef<THREE.Group | null>(null)
  const sphereGeoRef = useRef<THREE.SphereGeometry | null>(null)
  const cylGeoRef = useRef<THREE.CylinderGeometry | null>(null)
  const octGeoRef = useRef<THREE.OctahedronGeometry | null>(null)
  const tetGeoRef = useRef<THREE.TetrahedronGeometry | null>(null)
  const autoRotateRef = useRef(autoRotate)
  const geomRef = useRef(cellGeom)
  const lastCrystalKeyRef = useRef('')
  const lastCamDirRef = useRef(new THREE.Vector3(NaN, NaN, NaN))

  useEffect(() => {
    autoRotateRef.current = autoRotate
    geomRef.current = cellGeom
  }, [autoRotate, cellGeom])

  const computeIdealCameraPos = useCallback(
    (g: CrystalCellGeometry, aspect: number) => {
      const fovDeg = 36
      const fovRad = (fovDeg * Math.PI) / 180
      const effectiveRadius = Math.max(1.8, g.boundingRadiusA * 1.08 + 0.3)
      const safeV = compactView ? 0.62 : 0.7
      const safeH = compactView ? 0.68 : 0.74
      const halfTan = Math.tan(fovRad / 2)
      const minHalf = Math.min(halfTan * safeV, halfTan * Math.max(0.5, aspect) * safeH)
      const dist = effectiveRadius / minHalf + g.boundingRadiusA * 0.25
      return new THREE.Vector3(0.65, 0.48, 1.0).normalize().multiplyScalar(dist)
    },
    [compactView],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      queueMicrotask(() => setWebglFailed(true))
      return
    }

    renderer.localClippingEnabled = true
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    sceneRef.current = scene

    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1c1c22, 0.92))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55)
    keyLight.position.set(6, 8, 9)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.55)
    fillLight.position.set(-7, -3, 5)
    scene.add(fillLight)
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.72)
    rimLight.position.set(0, 6, -9)
    scene.add(rimLight)

    const width = Math.max(1, container.clientWidth)
    const height = Math.max(1, container.clientHeight)
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 250)
    camera.position.copy(computeIdealCameraPos(geomRef.current, width / height))
    cameraRef.current = camera
    renderer.setSize(width, height, false)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.minDistance = 2.0
    controls.maxDistance = 140
    controls.rotateSpeed = 0.75
    controls.zoomSpeed = 0.85
    controls.target.set(0, 0, 0)
    controls.autoRotate = autoRotateRef.current
    controls.autoRotateSpeed = 1.25
    controls.update()
    controlsRef.current = controls

    const sphereGeo = new THREE.SphereGeometry(1, 32, 24)
    const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, false)
    const octGeo = new THREE.OctahedronGeometry(1)
    const tetGeo = new THREE.TetrahedronGeometry(1)
    sphereGeoRef.current = sphereGeo
    cylGeoRef.current = cylGeo
    octGeoRef.current = octGeo
    tetGeoRef.current = tetGeo

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const w = Math.floor(entry.contentRect.width)
      const h = Math.floor(entry.contentRect.height)
      if (w < 2 || h < 2) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    ro.observe(container)

    const lastCamDir = lastCamDirRef.current
    const camDirScratch = new THREE.Vector3()
    const viewFwdScratch = new THREE.Vector3()
    let rafId = 0
    const tick = () => {
      rafId = requestAnimationFrame(tick)
      if (container.clientWidth < 2 || container.clientHeight < 2) return
      controls.autoRotate = autoRotateRef.current
      controls.update()

      if (groupRef.current?.userData.isDepthFading) {
        camDirScratch.subVectors(controls.target, camera.position).normalize()
        if (
          Number.isNaN(lastCamDir.x) ||
          camDirScratch.distanceToSquared(lastCamDir) > 1e-7
        ) {
          lastCamDir.copy(camDirScratch)
          updateDepthFade(groupRef.current, camera, controls.target, viewFwdScratch)
        }
      }

      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.dispose()
      if (groupRef.current) {
        scene.remove(groupRef.current)
        disposeGroup(groupRef.current)
        groupRef.current = null
      }
      sphereGeo.dispose()
      cylGeo.dispose()
      octGeo.dispose()
      tetGeo.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
      sceneRef.current = null
      cameraRef.current = null
      controlsRef.current = null
      lastCrystalKeyRef.current = ''
      lastCamDir.set(NaN, NaN, NaN)
    }
  }, [computeIdealCameraPos])

  useEffect(() => {
    const scene = sceneRef.current
    const camera = cameraRef.current
    const controls = controlsRef.current
    const sphereGeo = sphereGeoRef.current
    const cylGeo = cylGeoRef.current
    const octGeo = octGeoRef.current
    const tetGeo = tetGeoRef.current
    if (!scene || !camera || !controls || !sphereGeo || !cylGeo || !octGeo || !tetGeo) {
      return
    }

    if (groupRef.current) {
      scene.remove(groupRef.current)
      disposeGroup(groupRef.current)
      groupRef.current = null
    }

    const nextGroup = buildCrystalSceneGroup(
      cellGeom,
      compactMode,
      clipToCell,
      repeat,
      showTangency,
      showInterstitial,
      isolatedSpeciesLabel,
      sphereGeo,
      cylGeo,
      octGeo,
      tetGeo,
    )
    scene.add(nextGroup)
    groupRef.current = nextGroup

    const key = `${crystal.id}:${repeat}`
    if (key !== lastCrystalKeyRef.current) {
      lastCrystalKeyRef.current = key
      camera.position.copy(computeIdealCameraPos(cellGeom, camera.aspect || 1.35))
      controls.target.set(0, 0, 0)
      controls.update()
    }

    // Invalidate cached camera direction and immediately apply initial depth fade
    lastCamDirRef.current.set(NaN, NaN, NaN)
    if (nextGroup.userData.isDepthFading) {
      updateDepthFade(nextGroup, camera, controls.target, new THREE.Vector3())
      lastCamDirRef.current
        .subVectors(controls.target, camera.position)
        .normalize()
    }
  }, [
    crystal.id,
    cellGeom,
    compactMode,
    clipToCell,
    repeat,
    showTangency,
    showInterstitial,
    isolatedSpeciesLabel,
    computeIdealCameraPos,
  ])

  useEffect(() => {
    if (resetSignal === 0) return
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return
    camera.position.copy(computeIdealCameraPos(cellGeom, camera.aspect || 1.35))
    controls.target.set(0, 0, 0)
    controls.update()
    lastCamDirRef.current.set(NaN, NaN, NaN)
  }, [resetSignal, cellGeom, computeIdealCameraPos])

  if (webglFailed) {
    return (
      <div
        className={cn(
          'flex h-full w-full items-center justify-center bg-card text-xs text-muted-foreground',
          className,
        )}
      >
        Rendu 3D WebGL indisponible sur ce navigateur.
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={cn('h-full w-full touch-none cursor-grab active:cursor-grabbing', className)}
    />
  )
}
