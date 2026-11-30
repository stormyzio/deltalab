import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { EvaluatedCellState } from '@/lib/electrochemistry'
import { formatFrNumber } from '@/lib/chemistry-ui'
import { cn } from '@/lib/utils'

export type CellCameraFocus = 'overview' | 'anode' | 'cathode' | 'bridge'

export interface ElectrochemicalCell3DStageProps {
  cellState: EvaluatedCellState
  leftElectrodeRatio: number
  rightElectrodeRatio: number
  circuitClosed: boolean
  showParticles: boolean
  showConventionalCurrent: boolean
  cameraFocus: CellCameraFocus
  autoRotate: boolean
  resetSignal: number
  active: boolean
  className?: string
}

interface LiveRenderState {
  cellState: EvaluatedCellState
  leftElectrodeRatio: number
  rightElectrodeRatio: number
  circuitClosed: boolean
  showParticles: boolean
  showConventionalCurrent: boolean
  autoRotate: boolean
  active: boolean
}

const LEFT_X = -2.15
const RIGHT_X = 2.15
const BEAKER_BASE_Y = -1.55
const LIQUID_TOP_Y = 0.25

function computeFocusPose(
  focus: CellCameraFocus,
  cathodeSide: 'left' | 'right',
  aspect: number,
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const wideFactor = aspect < 1.15 ? 1.25 : 1.0
  if (focus === 'anode') {
    const ax = cathodeSide === 'right' ? LEFT_X : RIGHT_X
    return {
      pos: new THREE.Vector3(ax * 0.85, 0.35, 3.8 * wideFactor),
      target: new THREE.Vector3(ax, -0.35, 0),
    }
  }
  if (focus === 'cathode') {
    const cx = cathodeSide === 'right' ? RIGHT_X : LEFT_X
    return {
      pos: new THREE.Vector3(cx * 0.85, 0.35, 3.8 * wideFactor),
      target: new THREE.Vector3(cx, -0.35, 0),
    }
  }
  if (focus === 'bridge') {
    return {
      pos: new THREE.Vector3(0, 1.35, 4.1 * wideFactor),
      target: new THREE.Vector3(0, 0.75, 0),
    }
  }
  return {
    pos: new THREE.Vector3(0, 1.85, 7.6 * wideFactor),
    target: new THREE.Vector3(0, 0.35, 0),
  }
}

function drawVoltmeterScreen(
  ctx: CanvasRenderingContext2D,
  cellState: EvaluatedCellState,
  circuitClosed: boolean,
) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height

  // Dark OLED screen housing
  ctx.fillStyle = '#09090b'
  ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#3f3f46'
  ctx.lineWidth = 4
  ctx.strokeRect(4, 4, W - 8, H - 8)

  // Polarity badges left / right
  const drawPole = (x: number, role: 'cathode' | 'anode' | 'equilibrium') => {
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (role === 'cathode') {
      ctx.fillStyle = '#f87171'
      ctx.fillText('+', x, 30)
    } else if (role === 'anode') {
      ctx.fillStyle = '#60a5fa'
      ctx.fillText('−', x, 30)
    } else {
      ctx.fillStyle = '#71717a'
      ctx.fillText('=', x, 30)
    }
  }
  drawPole(34, cellState.left.role)
  drawPole(W - 34, cellState.right.role)

  // Main voltage readout
  const vText = `${formatFrNumber(cellState.emfV, 2)} V`
  ctx.fillStyle = '#fafafa'
  ctx.font = 'bold 50px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(vText, W / 2, H * 0.44)

  // Sub-status readout (current mA or Open circuit)
  ctx.font = '600 22px system-ui, -apple-system, sans-serif'
  if (!circuitClosed) {
    ctx.fillStyle = '#a1a1aa'
    ctx.fillText('CIRCUIT OUVERT', W / 2, H * 0.8)
  } else if (cellState.depletedReason || cellState.isEquilibrium) {
    ctx.fillStyle = '#fbbf24'
    ctx.fillText('ÉQUILIBRE · 0 mA', W / 2, H * 0.8)
  } else {
    const iMa = cellState.currentA * 1000
    ctx.fillStyle = '#38bdf8'
    ctx.fillText(
      `I = ${iMa >= 100 ? formatFrNumber(iMa, 0) : formatFrNumber(iMa, 1)} mA`,
      W / 2,
      H * 0.8,
    )
  }
}

export function ElectrochemicalCell3DStage({
  cellState,
  leftElectrodeRatio,
  rightElectrodeRatio,
  circuitClosed,
  showParticles,
  showConventionalCurrent,
  cameraFocus,
  autoRotate,
  resetSignal,
  active,
  className,
}: ElectrochemicalCell3DStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const liveRef = useRef<LiveRenderState>({
    cellState,
    leftElectrodeRatio,
    rightElectrodeRatio,
    circuitClosed,
    showParticles,
    showConventionalCurrent,
    autoRotate,
    active,
  })
  useEffect(() => {
    liveRef.current = {
      cellState,
      leftElectrodeRatio,
      rightElectrodeRatio,
      circuitClosed,
      showParticles,
      showConventionalCurrent,
      autoRotate,
      active,
    }
  }, [
    cellState,
    leftElectrodeRatio,
    rightElectrodeRatio,
    circuitClosed,
    showParticles,
    showConventionalCurrent,
    autoRotate,
    active,
  ])

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const cameraLerpRef = useRef<{
    active: boolean
    targetPos: THREE.Vector3
    targetLook: THREE.Vector3
  }>({
    active: false,
    targetPos: new THREE.Vector3(0, 1.85, 7.6),
    targetLook: new THREE.Vector3(0, 0.35, 0),
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0c0d11')

    const w0 = Math.max(200, container.clientWidth)
    const h0 = Math.max(200, container.clientHeight)
    const camera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 80)
    const initPose = computeFocusPose('overview', 'right', w0 / h0)
    camera.position.copy(initPose.pos)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.setSize(w0, h0, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(initPose.target)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = true
    controls.minDistance = 2.8
    controls.maxDistance = 15
    controls.maxPolarAngle = Math.PI * 0.56
    controls.autoRotateSpeed = 1.0
    controls.update()
    controlsRef.current = controls

    const onUserInteractStart = () => {
      cameraLerpRef.current.active = false
    }
    controls.addEventListener('start', onUserInteractStart)

    // Lighting
    scene.add(new THREE.AmbientLight('#f4f4f5', 1.15))
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.9)
    keyLight.position.set(4.5, 7.5, 6.0)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight('#bfdbfe', 0.8)
    fillLight.position.set(-5.0, 4.0, 3.0)
    scene.add(fillLight)
    const rimLight = new THREE.DirectionalLight('#e4e4e7', 0.55)
    rimLight.position.set(0, 3.0, -6.5)
    scene.add(rimLight)

    const geometries: THREE.BufferGeometry[] = []
    const materials: THREE.Material[] = []
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g)
      return g
    }
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m)
      return m
    }

    // Lab Bench Surface
    const benchGeo = trackGeo(new THREE.BoxGeometry(9.6, 0.24, 4.2))
    const benchMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#16171d',
        roughness: 0.78,
        metalness: 0.15,
      }),
    )
    const benchMesh = new THREE.Mesh(benchGeo, benchMat)
    benchMesh.position.set(0, BEAKER_BASE_Y - 0.14, 0)
    scene.add(benchMesh)

    const padGeo = trackGeo(new THREE.CylinderGeometry(1.18, 1.22, 0.04, 40))
    const padMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#20212a',
        roughness: 0.6,
        metalness: 0.2,
      }),
    )
    for (const bx of [LEFT_X, RIGHT_X]) {
      const pad = new THREE.Mesh(padGeo, padMat)
      pad.position.set(bx, BEAKER_BASE_Y - 0.01, 0)
      scene.add(pad)
    }

    // Shared Glass & Liquid Geometries
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#e4e4e7',
        transparent: true,
        opacity: 0.2,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    )

    const beakerWallGeo = trackGeo(new THREE.CylinderGeometry(1.06, 1.03, 2.45, 48, 1, true))
    const beakerBottomGeo = trackGeo(new THREE.CircleGeometry(1.03, 48))
    const beakerRimGeo = trackGeo(new THREE.TorusGeometry(1.06, 0.032, 12, 48))
    const liquidCylGeo = trackGeo(new THREE.CylinderGeometry(0.99, 0.97, 1.75, 44))
    const liquidMeniscusGeo = trackGeo(new THREE.CircleGeometry(0.99, 44))

    const dryPlateGeo = trackGeo(new THREE.BoxGeometry(0.46, 1.05, 0.085))
    const submergedPlateGeo = trackGeo(new THREE.BoxGeometry(0.46, 1.48, 0.085))
    const inertRodGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 2.48, 24))
    const gasBellGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.31, 1.65, 32, 1, true))
    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 24))
    const bubbleGeo = trackGeo(new THREE.SphereGeometry(0.034, 10, 10))

    interface HalfCellRig {
      liquidMat: THREE.MeshPhysicalMaterial
      meniscusMat: THREE.MeshPhysicalMaterial
      dryPlateMesh: THREE.Mesh
      submergedPlateMesh: THREE.Mesh
      plateMat: THREE.MeshStandardMaterial
      inertRodMesh: THREE.Mesh
      gasBellGroup: THREE.Group
      bubbles: Array<{ mesh: THREE.Mesh; phase: number; speed: number; angle: number; r: number }>
      collarMat: THREE.MeshStandardMaterial
      ionMeshes: THREE.Mesh[]
      ionMat: THREE.MeshBasicMaterial
      electrodeX: number
    }

    const createHalfCellRig = (bx: number, sideSign: 1 | -1): HalfCellRig => {
      const ex = bx + sideSign * 0.28

      // Glass beaker
      const wall = new THREE.Mesh(beakerWallGeo, glassMat)
      wall.position.set(bx, BEAKER_BASE_Y + 1.225, 0)
      wall.renderOrder = 3
      scene.add(wall)

      const bot = new THREE.Mesh(beakerBottomGeo, glassMat)
      bot.rotation.x = -Math.PI / 2
      bot.position.set(bx, BEAKER_BASE_Y + 0.01, 0)
      scene.add(bot)

      const rim = new THREE.Mesh(beakerRimGeo, glassMat)
      rim.rotation.x = Math.PI / 2
      rim.position.set(bx, BEAKER_BASE_Y + 2.45, 0)
      scene.add(rim)

      // Solution liquid
      const liquidMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#0284c7',
          transparent: true,
          opacity: 0.45,
          roughness: 0.15,
          depthWrite: false,
        }),
      )
      const meniscusMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: '#0284c7',
          transparent: true,
          opacity: 0.62,
          roughness: 0.1,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      )
      const liqMesh = new THREE.Mesh(liquidCylGeo, liquidMat)
      liqMesh.position.set(bx, BEAKER_BASE_Y + 0.9, 0)
      liqMesh.renderOrder = 1
      scene.add(liqMesh)

      const menMesh = new THREE.Mesh(liquidMeniscusGeo, meniscusMat)
      menMesh.rotation.x = -Math.PI / 2
      menMesh.position.set(bx, LIQUID_TOP_Y - 0.77 + 0.875, 0)
      menMesh.renderOrder = 2
      scene.add(menMesh)

      // Metal electrode (dry top + dynamic submerged bottom)
      const plateMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#c87533',
          metalness: 0.78,
          roughness: 0.28,
        }),
      )
      const dryPlateMesh = new THREE.Mesh(dryPlateGeo, plateMat)
      dryPlateMesh.position.set(ex, 0.78, 0)
      scene.add(dryPlateMesh)

      const submergedPlateMesh = new THREE.Mesh(submergedPlateGeo, plateMat)
      submergedPlateMesh.position.set(ex, -0.48, 0)
      scene.add(submergedPlateMesh)

      // Inert Graphite/Pt rod
      const inertMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#3f3f46',
          metalness: 0.6,
          roughness: 0.32,
        }),
      )
      const inertRodMesh = new THREE.Mesh(inertRodGeo, inertMat)
      inertRodMesh.position.set(ex, 0.08, 0)
      inertRodMesh.visible = false
      scene.add(inertRodMesh)

      // Gas bell + Pt strip + rising gas bubbles
      const gasBellGroup = new THREE.Group()
      gasBellGroup.position.set(ex, 0.0, 0)
      const bellWall = new THREE.Mesh(gasBellGeo, glassMat)
      bellWall.position.y = -0.15
      gasBellGroup.add(bellWall)
      const ptStrip = new THREE.Mesh(inertRodGeo, inertMat)
      ptStrip.scale.set(0.75, 0.95, 0.75)
      gasBellGroup.add(ptStrip)
      const bubbles: HalfCellRig['bubbles'] = []
      const bubbleMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#e4e4e7',
          transparent: true,
          opacity: 0.65,
        }),
      )
      for (let i = 0; i < 8; i += 1) {
        const bm = new THREE.Mesh(bubbleGeo, bubbleMat)
        gasBellGroup.add(bm)
        bubbles.push({
          mesh: bm,
          phase: i / 8,
          speed: 0.35 + (i % 3) * 0.12,
          angle: i * 1.1,
          r: 0.08 + (i % 3) * 0.045,
        })
      }
      gasBellGroup.visible = false
      scene.add(gasBellGroup)

      // Polarity collar clip at top of electrode
      const collarMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#71717a',
          roughness: 0.35,
          metalness: 0.4,
        }),
      )
      const collar = new THREE.Mesh(collarGeo, collarMat)
      collar.position.set(ex, 1.38, 0)
      scene.add(collar)

      // Microscopic dissolving/plating ion sprites near submerged electrode
      const ionMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.75,
        }),
      )
      const ionMeshes: THREE.Mesh[] = []
      const microGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 10))
      for (let i = 0; i < 12; i += 1) {
        const im = new THREE.Mesh(microGeo, ionMat)
        im.visible = false
        scene.add(im)
        ionMeshes.push(im)
      }

      return {
        liquidMat,
        meniscusMat,
        dryPlateMesh,
        submergedPlateMesh,
        plateMat,
        inertRodMesh,
        gasBellGroup,
        bubbles,
        collarMat,
        ionMeshes,
        ionMat,
        electrodeX: ex,
      }
    }

    // Offset electrodes slightly outward so salt bridge dips comfortably toward center
    const leftRig = createHalfCellRig(LEFT_X, -1)
    const rightRig = createHalfCellRig(RIGHT_X, 1)

    // Salt Bridge U-Tube
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(LEFT_X + 0.45, -0.55, 0),
      new THREE.Vector3(LEFT_X + 0.45, 0.95, 0),
      new THREE.Vector3(LEFT_X + 0.65, 1.48, 0),
      new THREE.Vector3(0, 1.58, 0),
      new THREE.Vector3(RIGHT_X - 0.65, 1.48, 0),
      new THREE.Vector3(RIGHT_X - 0.45, 0.95, 0),
      new THREE.Vector3(RIGHT_X - 0.45, -0.55, 0),
    ])
    const bridgeOuterGeo = trackGeo(new THREE.TubeGeometry(bridgeCurve, 56, 0.145, 18, false))
    const bridgeOuter = new THREE.Mesh(bridgeOuterGeo, glassMat)
    bridgeOuter.renderOrder = 3
    scene.add(bridgeOuter)

    const bridgeGelGeo = trackGeo(new THREE.TubeGeometry(bridgeCurve, 56, 0.105, 14, false))
    const bridgeGelMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#e4e4e7',
        transparent: true,
        opacity: 0.15,
        roughness: 0.25,
        depthWrite: false,
      }),
    )
    const bridgeGel = new THREE.Mesh(bridgeGelGeo, bridgeGelMat)
    bridgeGel.renderOrder = 2
    scene.add(bridgeGel)

    // Voltmeter / Load Box
    const vmGroup = new THREE.Group()
    vmGroup.position.set(0, 2.55, -0.35)
    const vmBoxGeo = trackGeo(new THREE.BoxGeometry(2.15, 0.95, 0.56))
    const vmBoxMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1b1c22',
        roughness: 0.45,
        metalness: 0.35,
      }),
    )
    vmGroup.add(new THREE.Mesh(vmBoxGeo, vmBoxMat))

    const screenCanvas = document.createElement('canvas')
    screenCanvas.width = 440
    screenCanvas.height = 190
    const screenCtx = screenCanvas.getContext('2d')!
    drawVoltmeterScreen(screenCtx, liveRef.current.cellState, liveRef.current.circuitClosed)
    const screenTex = new THREE.CanvasTexture(screenCanvas)
    screenTex.colorSpace = THREE.SRGBColorSpace
    const screenMat = trackMat(
      new THREE.MeshBasicMaterial({ map: screenTex }),
    )
    const screenGeo = trackGeo(new THREE.PlaneGeometry(1.88, 0.78))
    const screenMesh = new THREE.Mesh(screenGeo, screenMat)
    screenMesh.position.set(0, 0, 0.285)
    vmGroup.add(screenMesh)
    scene.add(vmGroup)

    // Continuous External Circuit Wire Curve (Left Electrode -> Voltmeter -> Right Electrode)
    const circuitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(leftRig.electrodeX, 1.44, 0),
      new THREE.Vector3(leftRig.electrodeX, 2.45, -0.05),
      new THREE.Vector3(-1.35, 2.95, -0.25),
      new THREE.Vector3(-0.7, 3.08, -0.35),
      new THREE.Vector3(0.7, 3.08, -0.35),
      new THREE.Vector3(1.35, 2.95, -0.25),
      new THREE.Vector3(rightRig.electrodeX, 2.45, -0.05),
      new THREE.Vector3(rightRig.electrodeX, 1.44, 0),
    ])
    const wireLeftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(leftRig.electrodeX, 1.44, 0),
      new THREE.Vector3(leftRig.electrodeX, 2.35, -0.08),
      new THREE.Vector3(-1.08, 2.55, -0.22),
    ])
    const wireRightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.08, 2.55, -0.22),
      new THREE.Vector3(rightRig.electrodeX, 2.35, -0.08),
      new THREE.Vector3(rightRig.electrodeX, 1.44, 0),
    ])
    const wireMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#52525b',
        roughness: 0.5,
        metalness: 0.4,
      }),
    )
    const wireL = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(wireLeftCurve, 28, 0.038, 10, false)),
      wireMat,
    )
    const wireR = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(wireRightCurve, 28, 0.038, 10, false)),
      wireMat,
    )
    scene.add(wireL, wireR)

    // Animated Particles: Electrons (e⁻), Conventional Current Cones (I), Salt Bridge Ions (K⁺ / NO₃⁻)
    const electronGeo = trackGeo(new THREE.SphereGeometry(0.055, 12, 12))
    const electronMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    )
    const ELECTRON_COUNT = 16
    const electronMeshes: THREE.Mesh[] = []
    for (let i = 0; i < ELECTRON_COUNT; i += 1) {
      const m = new THREE.Mesh(electronGeo, electronMat)
      scene.add(m)
      electronMeshes.push(m)
    }

    const coneGeo = trackGeo(new THREE.ConeGeometry(0.072, 0.18, 10))
    const coneMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#fbbf24' }),
    )
    const CONE_COUNT = 8
    const currentCones: THREE.Mesh[] = []
    for (let i = 0; i < CONE_COUNT; i += 1) {
      const m = new THREE.Mesh(coneGeo, coneMat)
      m.visible = false
      scene.add(m)
      currentCones.push(m)
    }

    const ionBridgeGeo = trackGeo(new THREE.SphereGeometry(0.046, 10, 10))
    const cationMat = trackMat(new THREE.MeshBasicMaterial({ color: '#f59e0b' }))
    const anionMat = trackMat(new THREE.MeshBasicMaterial({ color: '#a78bfa' }))
    const BRIDGE_ION_COUNT = 8
    const cationMeshes: THREE.Mesh[] = []
    const anionMeshes: THREE.Mesh[] = []
    for (let i = 0; i < BRIDGE_ION_COUNT; i += 1) {
      const c = new THREE.Mesh(ionBridgeGeo, cationMat)
      const a = new THREE.Mesh(ionBridgeGeo, anionMat)
      scene.add(c, a)
      cationMeshes.push(c)
      anionMeshes.push(a)
    }

    // Scratch vectors for zero-alloc animation
    const ptScratch = new THREE.Vector3()
    const tangentScratch = new THREE.Vector3()
    const upScratch = new THREE.Vector3(0, 1, 0)
    let lastScreenKey = ''
    let simPhase = 0
    let lastTime = performance.now()
    let rafId = 0

    const updateHalfCellVisual = (
      rig: HalfCellRig,
      half: EvaluatedCellState['left'],
      ratio: number,
      dt: number,
      isFlowing: boolean,
      showIons: boolean,
    ) => {
      rig.liquidMat.color.set(half.solutionColorHex)
      rig.liquidMat.opacity = half.solutionOpacity
      rig.meniscusMat.color.set(half.solutionColorHex)
      rig.meniscusMat.opacity = Math.min(0.85, half.solutionOpacity + 0.14)

      const isMetal = half.meta.electrodeKind === 'metal'
      const isGas = half.meta.electrodeKind === 'gas'
      rig.dryPlateMesh.visible = isMetal
      rig.submergedPlateMesh.visible = isMetal
      rig.inertRodMesh.visible = !isMetal && !isGas
      rig.gasBellGroup.visible = isGas

      if (isMetal) {
        rig.plateMat.color.set(half.meta.metalColorHex)
        const clampedRatio = Math.max(0.12, Math.min(1.85, ratio))
        const thickScale = Math.sqrt(clampedRatio)
        rig.submergedPlateMesh.scale.set(
          Math.max(0.45, Math.min(1.45, thickScale)),
          1,
          Math.max(0.35, Math.min(1.75, thickScale)),
        )
      }

      if (isGas) {
        for (const b of rig.bubbles) {
          b.mesh.visible = isFlowing || !liveRef.current.circuitClosed
          b.phase = (b.phase + dt * b.speed * (isFlowing ? 1.5 : 0.4)) % 1
          b.mesh.position.set(
            Math.cos(b.angle) * b.r,
            -0.8 + b.phase * 1.35,
            Math.sin(b.angle) * b.r,
          )
        }
      }

      rig.collarMat.color.set(
        half.role === 'cathode'
          ? '#ef4444'
          : half.role === 'anode'
            ? '#3b82f6'
            : '#52525b',
      )

      // Metal ion dissolution / plating particles in solution
      const activeIons = showIons && isFlowing && isMetal && half.role !== 'equilibrium'
      const ionHex =
        half.meta.oxColorHex ??
        (half.role === 'anode' ? '#93c5fd' : half.meta.metalColorHex)
      rig.ionMat.color.set(ionHex)

      for (let i = 0; i < rig.ionMeshes.length; i += 1) {
        const im = rig.ionMeshes[i]
        if (!activeIons) {
          im.visible = false
          continue
        }
        im.visible = true
        const prog = (simPhase * 1.15 + i / rig.ionMeshes.length) % 1
        // Anode: ions detach outward; Cathode: ions move inward to plate
        const dist = half.role === 'anode' ? 0.14 + prog * 0.65 : 0.14 + (1 - prog) * 0.65
        const angle = i * 2.1 + Math.floor(simPhase * 1.15 + i / rig.ionMeshes.length) * 0.7
        const yOff = -0.95 + ((i * 0.37) % 1.0)
        im.position.set(
          rig.electrodeX + Math.cos(angle) * dist * 0.65,
          yOff,
          Math.sin(angle) * dist * 0.65,
        )
        const s = half.role === 'anode' ? 1 - prog * 0.45 : 0.55 + prog * 0.45
        im.scale.setScalar(s)
      }
    }

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now

      const st = liveRef.current
      if (!st.active || container.clientWidth < 2 || container.clientHeight < 2) return

      // Smooth camera transition if active
      if (cameraLerpRef.current.active) {
        const k = Math.min(1, dt * 6.5)
        camera.position.lerp(cameraLerpRef.current.targetPos, k)
        controls.target.lerp(cameraLerpRef.current.targetLook, k)
        if (
          camera.position.distanceToSquared(cameraLerpRef.current.targetPos) < 1e-4 &&
          controls.target.distanceToSquared(cameraLerpRef.current.targetLook) < 1e-4
        ) {
          camera.position.copy(cameraLerpRef.current.targetPos)
          controls.target.copy(cameraLerpRef.current.targetLook)
          cameraLerpRef.current.active = false
        }
      }

      controls.autoRotate = st.autoRotate
      controls.update()

      const isFlowing =
        st.circuitClosed && !st.cellState.isEquilibrium && !st.cellState.depletedReason && st.cellState.currentA > 1e-6

      // Flow speed scales smoothly with current (clamped visually pleasingly)
      const speedFactor = isFlowing
        ? 0.22 + Math.min(1.1, Math.sqrt(st.cellState.currentA * 1000) * 0.08)
        : 0
      simPhase = (simPhase + dt * speedFactor) % 1000

      // Update voltmeter screen texture only on value change
      const screenKey = `${st.cellState.emfV.toFixed(2)}:${st.circuitClosed}:${Math.round(st.cellState.currentA * 1000)}:${st.cellState.left.role}`
      if (screenKey !== lastScreenKey) {
        lastScreenKey = screenKey
        drawVoltmeterScreen(screenCtx, st.cellState, st.circuitClosed)
        screenTex.needsUpdate = true
      }

      // Update both half-cells
      updateHalfCellVisual(
        leftRig,
        st.cellState.left,
        st.leftElectrodeRatio,
        dt,
        isFlowing,
        st.showParticles,
      )
      updateHalfCellVisual(
        rightRig,
        st.cellState.right,
        st.rightElectrodeRatio,
        dt,
        isFlowing,
        st.showParticles,
      )

      // Electrons travel Anode -> Cathode along external wire
      const anodeIsLeft = st.cellState.anode.side === 'left'
      const showE = st.showParticles && isFlowing
      for (let i = 0; i < ELECTRON_COUNT; i += 1) {
        const em = electronMeshes[i]
        em.visible = showE
        if (!showE) continue
        const rawT = (simPhase * 0.75 + i / ELECTRON_COUNT) % 1
        const u = anodeIsLeft ? rawT : 1 - rawT
        circuitCurve.getPointAt(u, ptScratch)
        em.position.copy(ptScratch)
      }

      // Conventional Current I travels Cathode -> Anode
      const showCurr = st.showConventionalCurrent && isFlowing
      for (let i = 0; i < CONE_COUNT; i += 1) {
        const cm = currentCones[i]
        cm.visible = showCurr
        if (!showCurr) continue
        const rawT = (simPhase * 0.55 + i / CONE_COUNT) % 1
        const u = anodeIsLeft ? 1 - rawT : rawT
        circuitCurve.getPointAt(u, ptScratch)
        circuitCurve.getTangentAt(u, tangentScratch)
        if (anodeIsLeft) tangentScratch.negate()
        cm.position.set(ptScratch.x, ptScratch.y + 0.14, ptScratch.z)
        cm.quaternion.setFromUnitVectors(upScratch, tangentScratch)
      }

      // Salt bridge ions: Cations (K+) toward Cathode, Anions (NO3-) toward Anode
      const showBridgeIons = st.showParticles && isFlowing
      const cathIsRight = st.cellState.cathode.side === 'right'
      for (let i = 0; i < BRIDGE_ION_COUNT; i += 1) {
        const cMesh = cationMeshes[i]
        const aMesh = anionMeshes[i]
        cMesh.visible = showBridgeIons
        aMesh.visible = showBridgeIons
        if (!showBridgeIons) continue

        const phaseC = (simPhase * 0.45 + i / BRIDGE_ION_COUNT) % 1
        const uC = cathIsRight ? phaseC : 1 - phaseC
        bridgeCurve.getPointAt(uC, ptScratch)
        cMesh.position.set(ptScratch.x, ptScratch.y + 0.035, ptScratch.z + 0.03)

        const phaseA = (simPhase * 0.45 + i / BRIDGE_ION_COUNT + 0.5) % 1
        const uA = cathIsRight ? 1 - phaseA : phaseA
        bridgeCurve.getPointAt(uA, ptScratch)
        aMesh.position.set(ptScratch.x, ptScratch.y - 0.035, ptScratch.z - 0.03)
      }

      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(animate)

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth
      const h = container.clientHeight
      if (w < 2 || h < 2) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    ro.observe(container)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.removeEventListener('start', onUserInteractStart)
      controls.dispose()
      for (const g of geometries) g.dispose()
      for (const m of materials) m.dispose()
      screenTex.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
      cameraRef.current = null
      controlsRef.current = null
    }
  }, [])

  // Trigger smooth camera focus transitions
  const cathodeSide = cellState.cathode.side
  useEffect(() => {
    const cam = cameraRef.current
    const container = containerRef.current
    if (!cam || !container) return
    const aspect = container.clientWidth / Math.max(1, container.clientHeight)
    const pose = computeFocusPose(cameraFocus, cathodeSide, aspect)
    cameraLerpRef.current.targetPos.copy(pose.pos)
    cameraLerpRef.current.targetLook.copy(pose.target)
    cameraLerpRef.current.active = true
  }, [cameraFocus, cathodeSide, resetSignal])

  return (
    <div
      ref={containerRef}
      aria-label="Représentation 3D interactive de la pile électrochimique"
      className={cn(
        'relative h-full w-full select-none overflow-hidden cursor-grab active:cursor-grabbing',
        className,
      )}
    />
  )
}
