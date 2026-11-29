import { useCallback, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { formatPartialCharge, type Molecule3DModel } from '@/lib/molecule-3d'

export type Molecule3DStyle = 'ball-stick' | 'space-filling'

const METALLIC_ELEMENTS = new Set([
  'Li', 'Be', 'Na', 'Mg', 'Al', 'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe',
  'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Rb', 'Sr', 'Ag', 'Cd', 'Sn', 'Cs', 'Ba', 'W',
  'Pt', 'Au', 'Hg', 'Pb', 'Bi', 'U',
])

const UP_VEC = new THREE.Vector3(0, 1, 0)

function getBallStickRadius(vdwRadius: number, covalentRadius: number): number {
  return Math.max(0.24, covalentRadius * 0.28 + vdwRadius * 0.19)
}

function getSpaceFillingRadius(vdwRadius: number): number {
  return vdwRadius * 0.96
}

function createLabelSprite(
  text: string,
  colorHex: string,
  scale: number,
  texturesOut: THREE.Texture[],
  materialsOut: THREE.Material[],
): THREE.Sprite {
  const canvas = document.createElement('canvas')
  canvas.width = 192
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.font =
      '700 56px "Geist Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 12
    ctx.strokeStyle = 'rgba(9, 9, 11, 0.92)'
    ctx.strokeText(text, canvas.width / 2, 66)
    ctx.fillStyle = colorHex
    ctx.fillText(text, canvas.width / 2, 66)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  texturesOut.push(tex)
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  materialsOut.push(mat)
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(scale * (canvas.width / canvas.height), scale, 1)
  sprite.renderOrder = 20
  return sprite
}

function addCrossedArrow3D(
  group: THREE.Group,
  start: THREE.Vector3,
  end: THREE.Vector3,
  cylinderGeo: THREE.CylinderGeometry,
  coneGeo: THREE.ConeGeometry,
  tailMat: THREE.Material,
  headMat: THREE.Material,
  opts: {
    shaftRadius: number
    headRadius: number
    headLen: number
    crossHalfLen: number
  },
): void {
  const delta = new THREE.Vector3().subVectors(end, start)
  const totalLen = delta.length()
  if (totalLen < opts.headLen + 0.04) return
  const dir = delta.clone().divideScalar(totalLen)
  const quat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, dir)

  const refAxis =
    Math.abs(dir.z) < 0.85
      ? new THREE.Vector3(0, 0, 1)
      : new THREE.Vector3(0, 1, 0)
  const perp = new THREE.Vector3().crossVectors(dir, refAxis).normalize()
  const perpQuat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, perp)

  const shaftLen = Math.max(0.04, totalLen - opts.headLen)
  const shaftMid = start.clone().addScaledVector(dir, shaftLen / 2)
  const shaftMesh = new THREE.Mesh(cylinderGeo, headMat)
  shaftMesh.position.copy(shaftMid)
  shaftMesh.quaternion.copy(quat)
  shaftMesh.scale.set(opts.shaftRadius, shaftLen, opts.shaftRadius)
  group.add(shaftMesh)

  const coneMesh = new THREE.Mesh(coneGeo, headMat)
  coneMesh.position.copy(end).addScaledVector(dir, -opts.headLen / 2)
  coneMesh.quaternion.copy(quat)
  coneMesh.scale.set(opts.headRadius, opts.headLen, opts.headRadius)
  group.add(coneMesh)

  const crossOffset = Math.min(shaftLen * 0.22, 0.09)
  const crossMesh = new THREE.Mesh(cylinderGeo, tailMat)
  crossMesh.position.copy(start).addScaledVector(dir, crossOffset)
  crossMesh.quaternion.copy(perpQuat)
  crossMesh.scale.set(opts.shaftRadius * 1.05, opts.crossHalfLen * 2, opts.shaftRadius * 1.05)
  group.add(crossMesh)
}

function buildMoleculeGroup(
  model: Molecule3DModel,
  style: Molecule3DStyle,
  showPolarity: boolean,
  sphereGeo: THREE.SphereGeometry,
  cylinderGeo: THREE.CylinderGeometry,
  coneGeo: THREE.ConeGeometry,
): THREE.Group {
  const group = new THREE.Group()
  const materials = new Map<string, THREE.MeshPhysicalMaterial>()
  const extraMaterials: THREE.Material[] = []
  const extraTextures: THREE.Texture[] = []

  const getMaterial = (symbol: string, colorHex: string) => {
    const key = `${symbol}:${colorHex}`
    let mat = materials.get(key)
    if (!mat) {
      const isMetal = METALLIC_ELEMENTS.has(symbol)
      mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        roughness: isMetal ? 0.28 : 0.24,
        metalness: isMetal ? 0.45 : 0.04,
        clearcoat: isMetal ? 0.15 : 0.35,
        clearcoatRoughness: 0.22,
      })
      materials.set(key, mat)
    }
    return mat
  }

  for (const atom of model.atoms) {
    const r =
      style === 'space-filling'
        ? getSpaceFillingRadius(atom.vdwRadius)
        : getBallStickRadius(atom.vdwRadius, atom.covalentRadius)

    const mesh = new THREE.Mesh(sphereGeo, getMaterial(atom.symbol, atom.colorHex))
    mesh.position.set(atom.position.x, atom.position.y, atom.position.z)
    mesh.scale.setScalar(r)
    group.add(mesh)
  }

  if (style === 'ball-stick') {
    const pA = new THREE.Vector3()
    const pB = new THREE.Vector3()
    const dir = new THREE.Vector3()
    const mid = new THREE.Vector3()
    const perp = new THREE.Vector3()
    const quat = new THREE.Quaternion()

    for (const bond of model.bonds) {
      const atomA = model.atoms[bond.fromIndex]
      const atomB = model.atoms[bond.toIndex]
      pA.set(atomA.position.x, atomA.position.y, atomA.position.z)
      pB.set(atomB.position.x, atomB.position.y, atomB.position.z)
      dir.subVectors(pB, pA)
      const len = dir.length()
      if (len < 1e-4) continue

      const dirNorm = dir.clone().divideScalar(len)
      quat.setFromUnitVectors(UP_VEC, dirNorm)

      const refAxis =
        Math.abs(dirNorm.z) < 0.85
          ? new THREE.Vector3(0, 0, 1)
          : new THREE.Vector3(0, 1, 0)
      perp.crossVectors(dirNorm, refAxis).normalize()

      const offsets =
        bond.order === 1
          ? [0]
          : bond.order === 2
            ? [-0.105, 0.105]
            : [-0.145, 0, 0.145]
      const stickRadius =
        bond.order === 1 ? 0.095 : bond.order === 2 ? 0.068 : 0.056

      const matA = getMaterial(atomA.symbol, atomA.colorHex)
      const matB = getMaterial(atomB.symbol, atomB.colorHex)
      const halfLen = len / 2
      mid.addVectors(pA, pB).multiplyScalar(0.5)

      for (const off of offsets) {
        const offVec = perp.clone().multiplyScalar(off)

        const halfA = new THREE.Mesh(cylinderGeo, matA)
        halfA.position.copy(pA).lerp(mid, 0.5).add(offVec)
        halfA.quaternion.copy(quat)
        halfA.scale.set(stickRadius, halfLen, stickRadius)
        group.add(halfA)

        const halfB = new THREE.Mesh(cylinderGeo, matB)
        halfB.position.copy(mid).lerp(pB, 0.5).add(offVec)
        halfB.quaternion.copy(quat)
        halfB.scale.set(stickRadius, halfLen, stickRadius)
        group.add(halfB)
      }
    }
  }

  if (showPolarity && model.atoms.length > 0) {
    const tailMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfda4af })
    const dipoleMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    extraMaterials.push(tailMat, headMat, dipoleMat)

    // 1. Bond polarization arrows (+-> from δ+ to δ-)
    const molCenter = new THREE.Vector3()
    for (const a of model.atoms) {
      molCenter.x += a.position.x
      molCenter.y += a.position.y
      molCenter.z += a.position.z
    }
    molCenter.divideScalar(model.atoms.length)

    for (const bond of model.bonds) {
      const pol = bond.polarity
      if (!pol || !pol.isPolarized) continue
      const posAtom = model.atoms[pol.positiveIndex]
      const negAtom = model.atoms[pol.negativeIndex]
      if (!posAtom || !negAtom) continue

      const pPos = new THREE.Vector3(
        posAtom.position.x,
        posAtom.position.y,
        posAtom.position.z,
      )
      const pNeg = new THREE.Vector3(
        negAtom.position.x,
        negAtom.position.y,
        negAtom.position.z,
      )
      const bVec = new THREE.Vector3().subVectors(pNeg, pPos)
      const bLen = bVec.length()
      if (bLen < 0.35) continue
      const bDir = bVec.clone().divideScalar(bLen)

      // Offset arrow cleanly outside both atom spheres
      const rPos =
        style === 'space-filling'
          ? getSpaceFillingRadius(posAtom.vdwRadius)
          : getBallStickRadius(posAtom.vdwRadius, posAtom.covalentRadius)
      const rNeg =
        style === 'space-filling'
          ? getSpaceFillingRadius(negAtom.vdwRadius)
          : getBallStickRadius(negAtom.vdwRadius, negAtom.covalentRadius)
      const rMax = Math.max(rPos, rNeg)
      const gapCenterFrac = Math.max(
        0.25,
        Math.min(0.75, (rPos + (bLen - rNeg)) / (2 * bLen)),
      )
      const anchor = new THREE.Vector3().lerpVectors(pPos, pNeg, gapCenterFrac)

      const radial = new THREE.Vector3().subVectors(anchor, molCenter)
      radial.addScaledVector(bDir, -radial.dot(bDir))
      if (radial.lengthSq() < 1e-4) {
        const ref =
          Math.abs(bDir.y) < 0.85
            ? new THREE.Vector3(0, 1, 0)
            : new THREE.Vector3(1, 0, 0)
        radial.crossVectors(bDir, ref)
      }
      radial.normalize()

      const offsetDist =
        style === 'space-filling'
          ? rMax + 0.25
          : Math.max(0.36, rMax * 0.78 + 0.12)
      const span = Math.min(0.48, Math.max(0.3, bLen * 0.42))
      const aStart = anchor
        .clone()
        .addScaledVector(radial, offsetDist)
        .addScaledVector(bDir, -span / 2)
      const aEnd = anchor
        .clone()
        .addScaledVector(radial, offsetDist)
        .addScaledVector(bDir, span / 2)

      addCrossedArrow3D(group, aStart, aEnd, cylinderGeo, coneGeo, tailMat, headMat, {
        shaftRadius: 0.015,
        headRadius: 0.044,
        headLen: 0.105,
        crossHalfLen: 0.052,
      })
    }

    // 2. Partial charge sprites (δ+ / δ-) placed cleanly outward from each atom
    const neighborDirs: THREE.Vector3[][] = model.atoms.map(() => [])
    for (const bond of model.bonds) {
      const a = model.atoms[bond.fromIndex].position
      const b = model.atoms[bond.toIndex].position
      const ab = new THREE.Vector3(b.x - a.x, b.y - a.y, b.z - a.z)
      if (ab.lengthSq() > 1e-6) {
        ab.normalize()
        neighborDirs[bond.fromIndex].push(ab.clone())
        neighborDirs[bond.toIndex].push(ab.clone().negate())
      }
    }

    for (let i = 0; i < model.atoms.length; i++) {
      const atom = model.atoms[i]
      if (!atom.partialCharge) continue
      const away = new THREE.Vector3()
      for (const nd of neighborDirs[i]) away.sub(nd)
      if (away.lengthSq() < 1e-4) {
        away.set(atom.position.x, atom.position.y + 0.5, atom.position.z)
      }
      if (away.lengthSq() < 1e-4) away.set(0, 1, 0)
      away.normalize()

      const rAtom =
        style === 'space-filling'
          ? getSpaceFillingRadius(atom.vdwRadius)
          : getBallStickRadius(atom.vdwRadius, atom.covalentRadius)
      const sprite = createLabelSprite(
        formatPartialCharge(atom.partialCharge),
        atom.partialCharge.sign === '+' ? '#7dd3fc' : '#fda4af',
        0.36,
        extraTextures,
        extraMaterials,
      )
      sprite.position
        .set(atom.position.x, atom.position.y, atom.position.z)
        .addScaledVector(away, rAtom + 0.26)
      group.add(sprite)
    }

    // 3. Final net molecular dipole arrow (+-> in gold/amber + μ label)
    if (model.polarity.isPolar && model.polarity.dipoleDirection) {
      const d = model.polarity.dipoleDirection
      const dipDir = new THREE.Vector3(d.x, d.y, d.z).normalize()
      const upRef =
        Math.abs(dipDir.y) < 0.88
          ? new THREE.Vector3(0, 1, 0)
          : new THREE.Vector3(0, 0, 1)
      const perp = new THREE.Vector3()
        .copy(upRef)
        .addScaledVector(dipDir, -upRef.dot(dipDir))
      if (perp.lengthSq() < 1e-4) perp.set(1, 0, 0)
      perp.normalize()

      let maxExtent = 0
      for (const a of model.atoms) {
        const rA =
          style === 'space-filling'
            ? getSpaceFillingRadius(a.vdwRadius)
            : getBallStickRadius(a.vdwRadius, a.covalentRadius)
        const proj =
          a.position.x * perp.x + a.position.y * perp.y + a.position.z * perp.z + rA
        if (proj > maxExtent) maxExtent = proj
      }
      const offsetAmt = Math.max(0.72, maxExtent + 0.42)
      const arrowLen = Math.min(2.6, Math.max(1.15, model.boundingRadiusBallStick * 0.95))
      const center = perp.clone().multiplyScalar(offsetAmt)
      const dStart = center.clone().addScaledVector(dipDir, -arrowLen / 2)
      const dEnd = center.clone().addScaledVector(dipDir, arrowLen / 2)

      addCrossedArrow3D(group, dStart, dEnd, cylinderGeo, coneGeo, dipoleMat, dipoleMat, {
        shaftRadius: 0.026,
        headRadius: 0.072,
        headLen: 0.17,
        crossHalfLen: 0.085,
      })

      const muSprite = createLabelSprite(
        'μ',
        '#fbbf24',
        0.38,
        extraTextures,
        extraMaterials,
      )
      muSprite.position.copy(center).addScaledVector(perp, 0.22)
      group.add(muSprite)
    }
  }

  group.userData.materials = [...materials.values(), ...extraMaterials]
  group.userData.textures = extraTextures
  return group
}

function disposeGroupMaterials(group: THREE.Group | null): void {
  if (!group) return
  const mats = group.userData.materials as THREE.Material[] | undefined
  if (mats) {
    for (const m of mats) m.dispose()
  }
  const textures = group.userData.textures as THREE.Texture[] | undefined
  if (textures) {
    for (const t of textures) t.dispose()
  }
}

export interface Molecule3DStageProps {
  model: Molecule3DModel
  style: Molecule3DStyle
  showPolarity?: boolean
  compact: boolean
  autoRotate: boolean
  resetSignal: number
  onScaleBarChange: (pxPerAngstrom: number) => void
  onWebglError: () => void
  ariaLabel: string
}

export function Molecule3DStage({
  model,
  style,
  showPolarity = false,
  compact,
  autoRotate,
  resetSignal,
  onScaleBarChange,
  onWebglError,
  ariaLabel,
}: Molecule3DStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const groupRef = useRef<THREE.Group | null>(null)
  const sphereGeoRef = useRef<THREE.SphereGeometry | null>(null)
  const cylGeoRef = useRef<THREE.CylinderGeometry | null>(null)
  const coneGeoRef = useRef<THREE.ConeGeometry | null>(null)
  const autoRotateRef = useRef(autoRotate)
  const onScaleBarRef = useRef(onScaleBarChange)
  const onWebglErrorRef = useRef(onWebglError)
  const modelRef = useRef(model)
  const styleRef = useRef(style)
  const lastPxPerARef = useRef(0)
  const lastTopoKeyRef = useRef('')

  useEffect(() => {
    autoRotateRef.current = autoRotate
    onScaleBarRef.current = onScaleBarChange
    onWebglErrorRef.current = onWebglError
    modelRef.current = model
    styleRef.current = style
  }, [autoRotate, onScaleBarChange, onWebglError, model, style])

  const computeIdealCameraDistance = useCallback(
    (m: Molecule3DModel, st: Molecule3DStyle, aspect: number, isCompact: boolean) => {
      const fovDeg = 36
      const fovRad = (fovDeg * Math.PI) / 180
      const molRadius =
        st === 'space-filling' ? m.boundingRadiusVdw : m.boundingRadiusBallStick
      const minBaseline = st === 'space-filling' ? 1.85 : 1.45
      const effectiveRadius = Math.max(minBaseline, molRadius * 1.05 + 0.22)

      const safeV = isCompact ? 0.62 : 0.68
      const safeH = isCompact ? 0.68 : 0.74
      const halfTan = Math.tan(fovRad / 2)
      const halfV = halfTan * safeV
      const halfH = halfTan * Math.max(0.5, aspect) * safeH
      const minHalf = Math.min(halfV, halfH)

      return effectiveRadius / minHalf + molRadius * 0.35
    },
    [],
  )

  const computeIdealCameraPos = useCallback(
    (m: Molecule3DModel, st: Molecule3DStyle, aspect: number, isCompact: boolean) => {
      const dist = computeIdealCameraDistance(m, st, aspect, isCompact)
      const dir = new THREE.Vector3(0.36, 0.28, 1.0).normalize()
      return dir.multiplyScalar(dist)
    },
    [computeIdealCameraDistance],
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
      onWebglErrorRef.current()
      return
    }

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

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1c1c22, 0.9)
    scene.add(hemi)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55)
    keyLight.position.set(5, 7, 8)
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.55)
    fillLight.position.set(-7, -2, 5)
    scene.add(fillLight)

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.72)
    rimLight.position.set(0, 5, -8)
    scene.add(rimLight)

    const width = Math.max(1, container.clientWidth)
    const height = Math.max(1, container.clientHeight)
    const initialAspect = width / height
    const camera = new THREE.PerspectiveCamera(36, initialAspect, 0.1, 250)
    const initialPos = computeIdealCameraPos(
      modelRef.current,
      styleRef.current,
      initialAspect,
      compact,
    )
    camera.position.copy(initialPos)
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
    controls.autoRotateSpeed = 1.4
    controls.update()
    controls.saveState()
    controlsRef.current = controls

    const sphereGeo = new THREE.SphereGeometry(1, 32, 24)
    const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, false)
    const coneGeo = new THREE.ConeGeometry(1, 1, 16)
    sphereGeoRef.current = sphereGeo
    cylGeoRef.current = cylGeo
    coneGeoRef.current = coneGeo

    let lastAspect = width / height
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const rawW = Math.floor(entry.contentRect.width)
      const rawH = Math.floor(entry.contentRect.height)
      if (rawW < 2 || rawH < 2) return
      const nextAspect = rawW / rawH
      camera.aspect = nextAspect
      camera.updateProjectionMatrix()
      renderer.setSize(rawW, rawH, false)

      if (Math.abs(nextAspect - lastAspect) > 0.08) {
        lastAspect = nextAspect
        const targetDist = computeIdealCameraDistance(
          modelRef.current,
          styleRef.current,
          nextAspect,
          compact,
        )
        const dir = camera.position.clone().sub(controls.target)
        if (dir.lengthSq() > 1e-4) {
          dir.normalize().multiplyScalar(targetDist)
          camera.position.copy(controls.target).add(dir)
          controls.update()
        }
      }
    })
    ro.observe(container)

    let rafId = 0
    const tick = () => {
      rafId = requestAnimationFrame(tick)
      const wPx = container.clientWidth
      const hPx = container.clientHeight
      if (wPx < 2 || hPx < 2) return
      controls.autoRotate = autoRotateRef.current
      controls.update()
      renderer.render(scene, camera)

      const dist = camera.position.distanceTo(controls.target)
      const visibleHeightA =
        2 * dist * Math.tan((camera.fov * Math.PI) / 360)
      const pxPerA = visibleHeightA > 1e-4 ? hPx / visibleHeightA : 0
      if (Math.abs(pxPerA - lastPxPerARef.current) > 0.6) {
        lastPxPerARef.current = pxPerA
        onScaleBarRef.current(pxPerA)
      }
    }
    tick()

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.dispose()
      if (groupRef.current) {
        scene.remove(groupRef.current)
        disposeGroupMaterials(groupRef.current)
        groupRef.current = null
      }
      sphereGeo.dispose()
      cylGeo.dispose()
      coneGeo.dispose()
      sphereGeoRef.current = null
      cylGeoRef.current = null
      coneGeoRef.current = null
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
      sceneRef.current = null
      cameraRef.current = null
      controlsRef.current = null
      lastTopoKeyRef.current = ''
    }
  }, [compact, computeIdealCameraDistance, computeIdealCameraPos])

  useEffect(() => {
    const scene = sceneRef.current
    const camera = cameraRef.current
    const controls = controlsRef.current
    const sphereGeo = sphereGeoRef.current
    const cylGeo = cylGeoRef.current
    const coneGeo = coneGeoRef.current
    if (!scene || !camera || !controls || !sphereGeo || !cylGeo || !coneGeo) return

    if (groupRef.current) {
      scene.remove(groupRef.current)
      disposeGroupMaterials(groupRef.current)
      groupRef.current = null
    }

    const nextGroup = buildMoleculeGroup(
      model,
      style,
      showPolarity,
      sphereGeo,
      cylGeo,
      coneGeo,
    )
    scene.add(nextGroup)
    groupRef.current = nextGroup

    const topoKey = `${model.atoms.map((a) => `${a.id}:${a.symbol}:${a.charge}`).join('|')}__${model.bonds.map((b) => `${b.fromIndex}-${b.toIndex}:${b.order}`).join('|')}__${model.geometryLabelFr ?? ''}__${style}`
    if (topoKey !== lastTopoKeyRef.current) {
      lastTopoKeyRef.current = topoKey
      const idealPos = computeIdealCameraPos(model, style, camera.aspect || 1.4, compact)
      camera.position.copy(idealPos)
      controls.target.set(0, 0, 0)
      controls.update()
    }
  }, [model, style, showPolarity, compact, computeIdealCameraPos])

  useEffect(() => {
    if (resetSignal === 0) return
    const camera = cameraRef.current
    const controls = controlsRef.current
    if (!camera || !controls) return
    const idealPos = computeIdealCameraPos(model, style, camera.aspect || 1.4, compact)
    camera.position.copy(idealPos)
    controls.target.set(0, 0, 0)
    controls.update()
  }, [resetSignal, model, style, compact, computeIdealCameraPos])

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
    />
  )
}
