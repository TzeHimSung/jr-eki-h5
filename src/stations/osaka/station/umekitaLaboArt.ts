import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { umekitaLight } from './jrOptics.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import type { ExhibitCue } from '../../../core/exhibit.ts'
import { laboProjection } from './laboProjection.ts'
import { servicePanel } from './serviceScreens.ts'
import { jrBenchRows, jrDrinkMachine, jrRecycling } from './jrEquipmentKit.ts'
import { hallSeats } from './hallSeating.ts'
import { platforms } from '../rail/railProfiles.ts'
import { platformDirection } from '../signage/platformDirections.ts'
import { drawUmekitaCare } from './umekitaCareArt.ts'
import { umekitaIndicators } from './umekitaIndicators.ts'
import { workRooms } from './umekitaBoothArt.ts'
import { umekitaGuidance, umekitaHealthPods } from './umekitaServiceLayout.ts'
import { healthPodArt } from './dotHealthArt.ts'
import { tactile } from '../districts/underground/metroTactile.ts'
import {
  JR,
  JR_LINES,
  jrSplitBoard,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  drawOperatorBadge,
  drawPictogram,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
} from '../signage/index.ts'
import {
  UMEKITA_B1_Y,
  UMEKITA_B2_Y,
  b1CentralVariableSignSpec,
  b1RoundColumns,
  b1UnpaidHangingSigns,
  b1WallCladdingRuns,
  ekibenColdPlusSpec,
  ekibenCuricoSpec,
  laboBeamSpec,
  laboBenches,
  laboPiers,
  laboTouchKioskSpec,
  laboTerminals,
  laboWallSpec,
  paidAed96Spec,
  drinkOffsets,
  umekitaB2Piers,
  umekitaLaboFrame,
  umekitaPortals,
  unpaidBenches,
  type B1PortalSpec,
  type UmekitaB2PierSpec,
} from './umekitaLaboLayout.ts'

const pi = Math.PI
const charcoal = 0x181c22
const darkPanel = 0x5a5e64
const titanium = 0x7d8186
const satinAlum = 0xaab0b5
const brushed = 0xc9ced2
const paleOak = 0xb89b72

const frostedBlueGlass = new T.MeshStandardMaterial({
  color: 0xffffff,
  emissive: 0x5c809a,
  emissiveIntensity: 0.24,
  transparent: true,
  opacity: 0.72,
  roughness: 0.32,
  metalness: 0.15,
  side: T.FrontSide,
})

const screenGlass = new T.MeshStandardMaterial({
  userData: { glazing: true },
  color: 0xffffff,
  transparent: true,
  opacity: 0.11,
  depthWrite: false,
  metalness: 0.32,
  roughness: 0.1,
  side: T.FrontSide,
})

let cachedWhiteSoffit: T.MeshStandardMaterial | null = null
let cachedWhiteSoffitTextures: T.CanvasTexture[] = []

onResetArt(() => {
  for (const t of cachedWhiteSoffitTextures) {
    t.dispose()
    releaseDrawingSurface(t.source.data)
  }
  cachedWhiteSoffitTextures = []
  if (cachedWhiteSoffit) {
    cachedWhiteSoffit.map = null
    cachedWhiteSoffit.normalMap = null
    cachedWhiteSoffit.roughnessMap = null
    cachedWhiteSoffit.aoMap = null
    cachedWhiteSoffit.metalnessMap = null
    cachedWhiteSoffit.dispose()
    cachedWhiteSoffit = null
  }
})

// ── Shared Material Generators (strictly FrontSide, aspect err <= 5%, zero legacy dark navy) ──

function diagonalStripeCapMaterial() {
  const map = canvas(256, 128, (c) => {
    c.fillStyle = '#ecebe6'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#b72b28'
    for (let x = -128; x < 384; x += 28) {
      c.beginPath()
      c.moveTo(x, 128)
      c.lineTo(x + 14, 128)
      c.lineTo(x + 86, 0)
      c.lineTo(x + 72, 0)
      c.closePath()
      c.fill()
    }
    c.fillStyle = '#24292f'
    c.fillRect(0, 0, 256, 6)
    c.fillRect(0, 122, 256, 6)
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.16, side: T.FrontSide })
}

// World-aligned metric white aluminum slat soffit shared seamlessly across the
// B2 tunnel ShapeGeometry lining and all four BoxGeometry portal hoods (zero scale jump).
function b2WhiteRibbedSoffitMaterial(): T.MeshStandardMaterial {
  if (cachedWhiteSoffit) return cachedWhiteSoffit
  const size = 256
  const tileM = 1.6
  let pixels: { diffuse: ImageData; normal: ImageData; arm: ImageData } | null | undefined

  const paintAll = (c: CanvasRenderingContext2D) => {
    const diffuse = c.createImageData?.(size, size)
    if (!diffuse?.data?.length) return null
    const normal = c.createImageData(size, size)
    const arm = c.createImageData(size, size)
    const rgb = diffuse.data
    const n = normal.data
    const packed = arm.data
    const height = new Float32Array(size * size)

    for (let y = 0; y < size; y++) {
      const slot = y % 16
      const groove = slot < 3
      const bevel = slot === 3 || slot === 15
      for (let x = 0; x < size; x++) {
        const i = y * size + x
        const k = i * 4
        const seam = x % 128 === 0
        const grain = Math.sin((x + y * 0.25) * 0.7) * 1.4
        const base = groove ? 176 : bevel ? 228 : 244
        const tone = Math.max(0, Math.min(255, base + grain - (seam ? 18 : 0)))
        rgb[k] = tone
        rgb[k + 1] = tone
        rgb[k + 2] = Math.max(0, tone - 2)
        height[i] = groove ? -5.0 : bevel ? -1.4 : 0.0
        const ao = groove ? 0.56 : bevel ? 0.9 : 1.0
        const rough = groove ? 0.62 : 0.34
        packed[k] = Math.round(ao * 255)
        packed[k + 1] = Math.round(rough * 255)
        packed[k + 2] = groove ? 110 : 210
        rgb[k + 3] = packed[k + 3] = n[k + 3] = 255
      }
    }

    const slope = size / (2000 * tileM)
    for (let y = 0; y < size; y++) {
      const row = y * size
      const above = ((y + size - 1) % size) * size
      const below = ((y + 1) % size) * size
      for (let x = 0; x < size; x++) {
        const k = (row + x) * 4
        const dx = (height[row + ((x + size - 1) % size)] - height[row + ((x + 1) % size)]) * slope
        const dy = (height[below + x] - height[above + x]) * slope
        const unit = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)
        n[k] = 127.5 + unit * dx
        n[k + 1] = 127.5 + unit * dy
        n[k + 2] = 127.5 + unit
      }
    }
    return { diffuse, normal, arm }
  }

  const layer = (channel: 'diffuse' | 'normal' | 'arm') => {
    const tex = canvas(size, size, (c) => {
      if (pixels === undefined) pixels = paintAll(c)
      if (!pixels) return
      c.putImageData(pixels[channel], 0, 0)
    })
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    if (channel !== 'diffuse') tex.colorSpace = T.NoColorSpace
    return tex
  }

  const map = layer('diffuse')
  const normalMap = layer('normal')
  const arm = layer('arm')
  pixels = null
  cachedWhiteSoffitTextures = [map, normalMap, arm]
  cachedWhiteSoffit = new T.MeshStandardMaterial({
    name: 'Umekita B2 white ribbed aluminum soffit',
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    roughness: 0.36,
    metalness: 0.32,
    side: T.FrontSide,
  })
  applyInstancedWorldUv(cachedWhiteSoffit, tileM, true)
  return cachedWhiteSoffit
}
// Tall black backlit ginkgo-leaf restroom pillar (b1_umekita_sensor_restrooms_dx.jpg)
function ginkgoRestroomPillarMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-restroom-ginkgo-pillar',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#111418'
      c.fillRect(0, 0, w, h)
      // Cascading white ginkgo leaves (イチョウ) at top and lower half
      const leaves: readonly [number, number, number, number][] = [
        [0.24, 0.06, 0.3, 28],
        [0.58, 0.04, -0.5, 32],
        [0.78, 0.1, 0.7, 26],
        [0.22, 0.64, -0.4, 34],
        [0.74, 0.68, 0.5, 30],
        [0.44, 0.75, 0.2, 32],
        [0.26, 0.84, -0.7, 28],
        [0.68, 0.88, 0.4, 34],
        [0.48, 0.94, -0.2, 26],
      ]
      for (const [lx, ly, rot, sz] of leaves) {
        c.save()
        c.translate(lx * w, ly * h)
        c.rotate(rot)
        c.fillStyle = '#f4f6f4'
        c.beginPath()
        c.moveTo(0, sz * 0.75)
        c.arc(0, 0, sz, -pi * 0.85, -pi * 0.15)
        c.closePath()
        c.fill()
        c.fillStyle = '#111418'
        c.beginPath()
        c.moveTo(0, -sz * 0.2)
        c.lineTo(-4, -sz * 1.05)
        c.lineTo(4, -sz * 1.05)
        c.closePath()
        c.fill()
        c.restore()
      }
      // Crisp white Woman & Man restroom silhouettes (h-relative spacing to prevent vertical overlap)
      drawPictogram(c, w * 0.3, h * 0.28, h * 0.2, 'restroomF', '#ffffff', '#111418')
      drawPictogram(c, w * 0.7, h * 0.28, h * 0.2, 'restroomM', '#ffffff', '#111418')
      label(c, 'お手洗', w * 0.5, h * 0.445, h * 0.064, '#ffffff', 780, 'center', w * 0.86)
      label(c, 'Restroom', w * 0.5, h * 0.525, h * 0.04, '#f0f4f8', 640, 'center', w * 0.86)
      label(c, 'トイレDX · 多機能', w * 0.5, h * 0.585, h * 0.028, '#c8d2dc', 540, 'center', w * 0.86)
    },
    {
      pxPerMeter: 240,
      maxW: 320,
      maxH: 704,
      lit: true,
      name: 'Umekita sensor restroom ginkgo pillar',
      theme: 'jrDark',
      texts: ['お手洗', 'Restroom'],
      role: 'umekita-restroom-dx',
    },
  )
}

// Black-bg Variable Digital Signage modules above Sensor Restrooms (b1_umekita_variable_digital_signage.jpg)
function variableDigitalModuleMat(mod: 0 | 1 | 2, worldW: number, worldH: number) {
  return signMaterial(
    `umekita-var-sign-mod-${mod}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#12151a'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#2d333d'
      c.fillRect(0, 0, w, 4)
      c.fillRect(0, h - 4, w, 4)
      if (mod === 0) {
        drawArrow(c, w * 0.08, h * 0.5, h * 0.52, 'up', '#ffffff')
        drawPictogram(c, w * 0.21, h * 0.5, h * 0.56, 'restroom', '#ffffff', '#12151a')
        drawPictogram(c, w * 0.34, h * 0.5, h * 0.56, 'wheelchair', '#ffffff', '#1d5696')
        c.fillStyle = '#333944'
        c.fillRect(w * 0.45, h * 0.16, 3, h * 0.68)
        drawArrow(c, w * 0.54, h * 0.5, h * 0.52, 'uturnLeft', '#ffffff')
        drawPictogram(c, w * 0.67, h * 0.5, h * 0.56, 'elevator', '#ffffff', '#12151a')
        label(c, '23・24', w * 0.86, h * 0.52, h * 0.46, '#ffffff', 780, 'center', w * 0.24)
      } else if (mod === 1) {
        drawOperatorBadge(c, w * 0.09, h * 0.3, h * 0.34, 'M16')
        label(c, '御堂筋線', w * 0.16, h * 0.25, h * 0.22, '#ffffff', 760, 'left', w * 0.32)
        label(c, 'Subway Midosuji Line', w * 0.16, h * 0.44, h * 0.13, '#cfd5de', 560, 'left', w * 0.34)
        drawOperatorBadge(c, w * 0.09, h * 0.72, h * 0.34, 'HK')
        label(c, '阪急電車', w * 0.16, h * 0.68, h * 0.22, '#ffffff', 760, 'left', w * 0.32)
        label(c, 'Hankyu Line', w * 0.16, h * 0.87, h * 0.13, '#cfd5de', 560, 'left', w * 0.34)
        c.fillStyle = '#3a404c'
        c.fillRect(w * 0.52, h * 0.14, 3, h * 0.72)
        label(c, 'ノースゲートビル', w * 0.76, h * 0.38, h * 0.24, '#ffffff', 760, 'center', w * 0.42)
        label(c, 'North Gate Building', w * 0.76, h * 0.7, h * 0.16, '#cfd5de', 580, 'center', w * 0.42)
      } else {
        // Iconic lime-yellow Umekita Underground Exit dynamic display
        const lime = '#e8e642'
        label(c, 'うめきた', w * 0.08, h * 0.26, h * 0.26, lime, 800, 'left', w * 0.62)
        label(c, '地下出口', w * 0.08, h * 0.56, h * 0.3, lime, 820, 'left', w * 0.62)
        label(c, 'Umekita Underground Exit', w * 0.08, h * 0.84, h * 0.15, lime, 640, 'left', w * 0.68)
        drawArrow(c, w * 0.84, h * 0.5, h * 0.64, 'right', lime)
      }
    },
    {
      pxPerMeter: 270,
      maxW: 1024,
      maxH: 196,
      lit: true,
      name: `Umekita variable digital signage ${mod + 1}`,
      theme: 'jrDark',
      arrows: mod === 2 ? ['right'] : mod === 0 ? ['up', 'uturnLeft'] : undefined,
      texts: mod === 2 ? ['うめきた地下出口', 'Umekita Underground Exit'] : mod === 1 ? ['御堂筋線', '阪急電車', 'ノースゲートビル'] : ['23・24'],
      role: 'umekita-variable-digital',
    },
  )
}

// Central Spine Overhead Variable Digital Signage (b1_umekita_concourse_paid_wide.jpg)
function centralVariableSignMat(side: 'exitLeft' | 'exitRight', worldW: number, worldH: number) {
  return signMaterial(
    `umekita-central-var-${side}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#12151a'
      c.fillRect(0, 0, w, h)
      const lime = '#e8e642'
      if (side === 'exitLeft') {
        drawArrow(c, w * 0.08, h * 0.5, h * 0.52, 'up', lime)
        label(c, 'うめきた地下出口', w * 0.46, h * 0.36, h * 0.32, lime, 800, 'center', w * 0.64)
        label(c, 'Umekita Underground Exit · B1', w * 0.46, h * 0.74, h * 0.18, lime, 620, 'center', w * 0.64)
        drawOperatorBadge(c, w * 0.88, h * 0.34, h * 0.32, 'M16')
        drawOperatorBadge(c, w * 0.88, h * 0.7, h * 0.32, 'HK')
      } else {
        drawLineBadge(c, w * 0.08, h * 0.34, h * 0.32, 'O')
        drawLineBadge(c, w * 0.08, h * 0.7, h * 0.32, 'A')
        label(c, '1–11番のりば・西口連絡通路', w * 0.5, h * 0.36, h * 0.28, '#ffffff', 780, 'center', w * 0.68)
        label(c, 'Transfer to Platforms 1–11 / West Gate', w * 0.5, h * 0.74, h * 0.17, '#cfd8e4', 580, 'center', w * 0.68)
        drawArrow(c, w * 0.92, h * 0.5, h * 0.52, 'right', '#ffffff')
      }
    },
    {
      pxPerMeter: 280,
      maxW: 1024,
      maxH: 204,
      lit: true,
      name: `Umekita central variable digital ${side}`,
      theme: 'jrDark',
      arrows: side === 'exitRight' ? ['right'] : ['up'],
      texts: side === 'exitLeft' ? ['うめきた地下出口', 'Umekita Underground Exit'] : ['1–11番のりば', 'Transfer to Platforms 1–11'],
      role: 'umekita-variable-digital',
    },
  )
}

const chilledSlots=[[.03,.135],[.18,.135],[.67,.30]] as const
function ekibenColdPlusFrontMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-ekiben-coldplus-front',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#ecebe8'
      c.fillRect(0, 0, w, h)
      // Lower charcoal grille kick band
      c.fillStyle = '#4e5258'
      c.fillRect(0, h * 0.78, w, h * 0.22)
      c.fillStyle = '#2d3136'
      for (let i = 0; i < 8; i++) {
        c.fillRect(w * 0.04 + i * 9, h * 0.84, 4, h * 0.1)
        c.fillRect(w * 0.76 + i * 9, h * 0.84, 4, h * 0.1)
      }
      for(const [x,width] of chilledSlots) for(let row=0;row<6;row++){
        const y=h*(.04+row*.12)
        c.fillStyle='#80a5b9'
        c.fillRect(x*w,y,width*w,h*.105)
        c.fillStyle='#eef6ff'
        c.fillRect(x*w+3,y+3,width*w-6,h*.105-6)
      }
      // Center portrait touchscreen + black ICOCA payment reader + 駅弁 旅弁当 logo
      c.fillStyle = '#182430'
      c.fillRect(w * 0.36, h * 0.08, w * 0.19, h * 0.46)
      c.fillStyle = '#1d2228'
      c.fillRect(w * 0.57, h * 0.24, w * 0.07, h * 0.14)
      c.fillStyle = '#40b8ff'
      c.fillRect(w * 0.58, h * 0.26, w * 0.05, h * 0.06)
      // Bold calligraphy 駅弁 旅弁当 (red 旅)
      label(c, '駅弁', w * 0.44, h * 0.65, w * 0.072, '#1c1d20', 860, 'center')
      label(c, '旅', w * 0.525, h * 0.66, w * 0.056, '#d92626', 860, 'center')
      label(c, '弁当', w * 0.59, h * 0.66, w * 0.052, '#1c1d20', 820, 'center')
    },
    {
      pxPerMeter: 300,
      maxW: 640,
      maxH: 640,
      lit: true,
      name: 'Umekita COLD+ Ekiben vending front',
      theme: 'jrWhite',
      texts: ['COLD+', '駅弁', '旅弁当'],
      role: 'umekita-ekiben-vending',
    },
  )
}

function ekibenSidePlaqueMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-ekiben-side-plaque',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#e53927'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f8f7f2'
      c.fillRect(w * 0.09, h * 0.09, w * 0.82, h * 0.82)
      label(c, '駅弁', w * 0.5, h * 0.34, w * 0.36, '#181a1e', 880, 'center', w * 0.72)
      label(c, '旅', w * 0.28, h * 0.7, w * 0.28, '#d92626', 880, 'center')
      label(c, '弁当', w * 0.64, h * 0.7, w * 0.26, '#181a1e', 840, 'center', w * 0.46)
    },
    {
      pxPerMeter: 400,
      maxW: 256,
      maxH: 256,
      lit: true,
      name: 'Umekita COLD+ Ekiben side plaque',
      theme: 'jrWhite',
      texts: ['駅弁', '旅弁当'],
      role: 'umekita-ekiben-plaque',
    },
  )
}

// SPACER / pikuraku smart lockers (b1_umekita_smart_lockers.jpg)
function spacerLockersFrontMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-spacer-pikuraku-lockers',
    worldW,
    worldH,
    (c, w, h) => {
      // Bold safety-orange upper half + clean white lower half with gentle wave divider
      c.fillStyle = '#e64a19'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f5f6f7'
      c.beginPath()
      c.moveTo(0, h)
      c.lineTo(0, h * 0.58)
      c.quadraticCurveTo(w * 0.35, h * 0.48, w * 0.68, h * 0.45)
      c.quadraticCurveTo(w * 0.85, h * 0.44, w, h * 0.48)
      c.lineTo(w, h)
      c.closePath()
      c.fill()

      // Locker compartment seam grid
      c.strokeStyle = '#33363b88'
      c.lineWidth = 3
      for (let col = 1; col < 5; col++) {
        const x = (w * col) / 5
        c.beginPath()
        c.moveTo(x, 0)
        c.lineTo(x, h)
        c.stroke()
      }
      for (const ry of [0.22, 0.44, 0.68, 0.84]) {
        c.beginPath()
        c.moveTo(0, h * ry)
        c.lineTo(w, h * ry)
        c.stroke()
      }

      // Header branding
      label(c, 'コインのいらない', w * 0.48, h * 0.1, h * 0.056, '#ffffff', 720, 'center', w * 0.48)
      label(c, 'コインロッカー', w * 0.48, h * 0.175, h * 0.095, '#ffffff', 840, 'center', w * 0.54)
      // Right top key+suitcase icon
      drawPictogram(c, w * 0.9, h * 0.14, h * 0.16, 'locker', '#ffffff', '#e64a19')

      // Central black touchscreen payment console (column 1, rows 1-2)
      c.fillStyle = '#181c22'
      c.fillRect(w * 0.21, h * 0.23, w * 0.18, h * 0.32)
      c.fillStyle = '#a8e4ec'
      c.fillRect(w * 0.24, h * 0.27, w * 0.12, h * 0.12)
      c.fillStyle = '#38b5ff'
      c.fillRect(w * 0.25, h * 0.43, w * 0.05, h * 0.06)

      // Lower white pikuraku logo & messaging
      c.fillStyle = '#e64a19'
      c.beginPath()
      c.roundRect(w * 0.26, h * 0.6, w * 0.08, h * 0.12, 8)
      c.fill()
      label(c, 'pikuraku', w * 0.3, h * 0.76, h * 0.05, '#2b2e33', 760, 'center', w * 0.18)
      label(c, 'スマホで注文', w * 0.55, h * 0.6, h * 0.044, '#e64a19', 720, 'left', w * 0.34)
      label(c, '受取りラクラク', w * 0.55, h * 0.685, h * 0.084, '#e64a19', 840, 'left', w * 0.4)
    },
    {
      pxPerMeter: 240,
      maxW: 768,
      maxH: 512,
      lit: true,
      name: 'Umekita SPACER pikuraku smart lockers',
      theme: 'jrWhite',
      texts: ['コインロッカー', 'pikuraku'],
      role: 'umekita-smart-lockers',
    },
  )
}

function stationWorkBrandingMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-station-work-booth',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#14171c'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#2d333d'
      c.fillRect(w * 0.08, h * 0.04, w * 0.84, 3)
      c.save()
      c.translate(w * 0.5, h * 0.46)
      c.rotate(pi / 2)
      label(c, 'STATION  WORK', 0, 0, w * 0.38, '#f4f6f8', 780, 'center', h * 0.76)
      c.restore()
      label(c, 'BOOTH', w * 0.5, h * 0.92, w * 0.18, '#c8d0da', 680, 'center', w * 0.86)
    },
    {
      pxPerMeter: 260,
      maxW: 192,
      maxH: 512,
      lit: true,
      name: 'STATION WORK booth branding',
      theme: 'jrDark',
      texts: ['STATION WORK', 'BOOTH'],
      role: 'umekita-station-work',
    },
  )
}

function trackStripe(n: number) {
  return n === 21 || n === 24 ? '#d62a20' : JR_LINES.F.bg
}

// Each lift serves one express track and one Osaka Higashi track.
// Keep the same left/right banks and row order as the variable sign.
function liftDirectory(span: number) {
  const banks = [[21, 22], [23, 24]]
  const arrows = ['left', 'right'] as const
  return signMaterial('jr-split|umekita-near-lifts', span, 0.8, (c, w, h) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#49505c'
    c.fillRect(w / 2 - 2, 0, 4, h)
    for (const [i, tracks] of banks.entries()) {
      const edge = i ? w - h * 0.32 : h * 0.32
      drawArrow(c, edge, h * 0.26, h * 0.43, arrows[i], JR.darkInk)
      drawPictogram(c, edge, h * 0.74, h * 0.37, 'elevator', JR.darkInk, JR.darkBg)
      const x = i ? w / 2 + h * 0.13 : h * 0.65
      const width = w / 2 - h * 1.4
      for (const [j, n] of tracks.entries()) {
        const y = h * (0.25 + j * 0.5)
        const [jp, en] = platformDirection(n).to
        c.fillStyle = trackStripe(n)
        c.fillRect(x, y - h * 0.2, h * 0.52, h * 0.4)
        label(c, String(n), x + h * 0.26, y, h * 0.31, '#ffffff', 820, 'center', h * 0.48)
        label(c, jp, x + h * 0.62, y - h * 0.088, h * 0.225, JR.darkInk, 760, 'left', width)
        label(c, en, x + h * 0.62, y + h * 0.116, h * 0.155, JR.darkMuted, 580, 'left', width)
      }
    }
  }, {
    name: 'Umekita B1 platform lift directory', theme: 'jrDark', role: 'jr-split-board',
    arrows, texts: banks.flatMap((pair) => [pair.join('・'), ...pair.flatMap((n) => [String(n), ...platformDirection(n).to])]),
    pxPerMeter: 320, maxW: 1536,
  })
}

// B1 charcoal 21・22 / 23・24 portal jamb fascia (b1_umekita_21_22_escalator_header.jpg)
function b1PortalTrackPanelMat(tracksLabel: '21・22' | '23・24', worldW: number, worldH: number) {
  const is21 = tracksLabel === '21・22'
  return signMaterial(
    `umekita-b1-portal-panel-${tracksLabel}-${Math.round(worldW * 100)}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#181c22'
      c.fillRect(0, 0, w, h)
      // Bold white track numbers
      label(c, tracksLabel, w * 0.5, h * 0.16, w * 0.34, '#ffffff', 800, 'center', w * 0.88)
      // Iconic horizontal dual line stripes (21・22: red over navy; 23・24: navy over red)
      const topStripe = is21 ? '#d93025' : '#1e4b82'
      const botStripe = is21 ? '#1e4b82' : '#d93025'
      c.fillStyle = topStripe
      c.fillRect(0, h * 0.28, w, h * 0.032)
      c.fillStyle = botStripe
      c.fillRect(0, h * 0.318, w, h * 0.032)
      // Route breakdown
      drawLineBadge(c, w * 0.15, h * 0.42, w * 0.15, 'F')
      label(c, 'おおさか東線', w * 0.28, h * 0.41, w * 0.11, '#d8e2ec', 680, 'left', w * 0.66)
      label(c, '新大阪・放出・久宝寺 方面', w * 0.1, h * 0.5, w * 0.105, '#ffffff', 720, 'left', w * 0.82)
      label(c, 'for Shin-Osaka, Hanaten, Kyuhoji', w * 0.1, h * 0.56, w * 0.072, '#bcc6d2', 520, 'left', w * 0.82)
      c.fillStyle = '#333a44'
      c.fillRect(w * 0.08, h * 0.62, w * 0.84, 2)
      if (is21) {
        label(c, '特急はるか  HARUKA', w * 0.1, h * 0.68, w * 0.095, '#9ed8f8', 700, 'left', w * 0.82)
        label(c, '関西空港 方面', w * 0.1, h * 0.75, w * 0.115, '#ffffff', 740, 'left', w * 0.82)
        label(c, '特急くろしお  和歌山・白浜 方面', w * 0.1, h * 0.84, w * 0.095, '#ffffff', 700, 'left', w * 0.82)
        label(c, 'for Kansai-airport / Wakayama', w * 0.1, h * 0.91, w * 0.072, '#bcc6d2', 520, 'left', w * 0.82)
      } else {
        label(c, '特急はるか・くろしお', w * 0.1, h * 0.68, w * 0.098, '#9ed8f8', 700, 'left', w * 0.82)
        label(c, '新大阪・京都 方面', w * 0.1, h * 0.76, w * 0.115, '#ffffff', 740, 'left', w * 0.82)
        label(c, 'for Shin-Osaka, Kyoto', w * 0.1, h * 0.84, w * 0.078, '#bcc6d2', 540, 'left', w * 0.82)
      }
    },
    {
      pxPerMeter: 360,
      maxW: 256,
      maxH: 512,
      lit: true,
      name: `Umekita B1 portal jamb ${tracksLabel}`,
      theme: 'jrDark',
      texts: [tracksLabel, 'おおさか東線'],
      role: 'umekita-b1-portal',
    },
  )
}

// B2 wide backlit yellow escalator portal exit header (b2_umekita_escalator_portal_glass.jpg)
function b2PortalYellowHeaderMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-b2-portal-yellow-header',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, w, h)
      drawArrow(c, w * 0.045, h * 0.5, h * 0.66, 'up', JR.exitInk)
      label(c, 'うめきた地下出口', w * 0.095, h * 0.3, h * 0.32, JR.exitInk, 820, 'left', w * 0.25)
      label(c, 'Umekita Underground Exit', w * 0.095, h * 0.68, h * 0.2, '#22262e', 620, 'left', w * 0.25)
      // Transit icons
      drawOperatorBadge(c, w * 0.375, h * 0.32, h * 0.32, 'M16')
      label(c, '御堂筋線', w * 0.405, h * 0.32, h * 0.2, JR.exitInk, 720, 'left', w * 0.11)
      drawOperatorBadge(c, w * 0.375, h * 0.7, h * 0.32, 'HK')
      label(c, '阪急電車', w * 0.405, h * 0.7, h * 0.2, JR.exitInk, 720, 'left', w * 0.11)
      // West Exit + Transfer 1-11 box
      c.fillStyle = '#1b1e24'
      c.fillRect(w * 0.53, h * 0.14, 3, h * 0.72)
      label(c, '西出口', w * 0.615, h * 0.34, h * 0.34, JR.exitInk, 820, 'center', w * 0.14)
      label(c, 'West Exit', w * 0.615, h * 0.72, h * 0.2, '#22262e', 620, 'center', w * 0.14)
      // White transfer insert box (1-11 A G O)
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.roundRect(w * 0.7, h * 0.1, w * 0.115, h * 0.8, 8)
      c.fill()
      label(c, 'のりかえ', w * 0.758, h * 0.24, h * 0.17, JR.exitInk, 740, 'center', w * 0.1)
      label(c, '1–11', w * 0.758, h * 0.52, h * 0.28, JR.exitInk, 840, 'center', w * 0.1)
      drawLineBadge(c, w * 0.726, h * 0.78, h * 0.19, 'A')
      drawLineBadge(c, w * 0.758, h * 0.78, h * 0.19, 'G')
      drawLineBadge(c, w * 0.79, h * 0.78, h * 0.19, 'O')
      // Right transfer badges
      drawOperatorBadge(c, w * 0.85, h * 0.32, h * 0.3, 'HS')
      label(c, '阪神電車', w * 0.88, h * 0.32, h * 0.19, JR.exitInk, 700, 'left', w * 0.11)
      drawOperatorBadge(c, w * 0.85, h * 0.7, h * 0.3, 'Y11')
      label(c, '四つ橋線', w * 0.88, h * 0.7, h * 0.19, JR.exitInk, 700, 'left', w * 0.11)
    },
    {
      pxPerMeter: 300,
      maxW: 1152,
      maxH: 180,
      lit: true,
      name: 'Umekita B2 escalator portal yellow header',
      theme: 'jrExit',
      arrows: ['up'],
      texts: ['うめきた地下出口', 'Umekita Underground Exit', '西出口', 'West Exit', '1–11'],
      role: 'umekita-b2-portal-header',
    },
  )
}

// The white return face names the tracks in the order seen coming
// down the actual stairs. This is the reverse side of the yellow exit sign.
function arrivalFace(p: B1PortalSpec) {
  const order = [p.platform, p.platform + 1]
  if (p.dx < 0) order.reverse()
  const line = (n: number) => platformDirection(n).to
  return signMaterial('umekita-b2-track-arrival-' + p.ref, p.w * 2, 0.57, (c, w, h) => {
    c.fillStyle = '#f8f8f4'
    c.fillRect(0, 0, w, h)
    for (const [i, n] of order.entries()) {
      const [jp, en] = line(n)
      const x = i ? w * 0.51 : w * 0.116
      label(c, String(n), w * (i ? 0.944 : 0.056), h * 0.5, h * 0.59, JR.exitInk, 760, 'center', w * 0.106)
      c.fillStyle = trackStripe(n)
      c.fillRect(x, h * 0.1, w * 0.372, h * 0.05)
      label(c, jp, x, h * 0.42, h * 0.261, JR.exitInk, 760, 'left', w * 0.372)
      label(c, en, x, h * 0.74, h * 0.17, JR.exitInk, 580, 'left', w * 0.372)
    }
  }, {
    name: 'Umekita B2 track arrival ' + p.ref, role: 'umekita-b2-track-arrival', theme: 'jrWhite',
    texts: order.flatMap((n) => [String(n), ...line(n)]), lit: true, pxPerMeter: 320,
  })
}

const blueBelt = new T.MeshBasicMaterial({ color: 0x1e88ff, toneMapped: false, name: 'Umekita blue belt rail' })
const blueCore = new T.MeshBasicMaterial({ color: 0x6ac0ff, toneMapped: false })

function beltAprons(b: Batch, portal: B1PortalSpec) {
  const { belt, beltU, length } = portal
  const noEntry = signMaterial('umekita-belt-no-entry', 0.54, 0.54, (c, w, h) => {
    c.fillStyle = '#fffdf2'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#cd3918'
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.462, 0, 2 * pi)
    c.fill()
    c.fillStyle = '#fff'
    c.fillRect(w * 0.16, h * 0.414, w * 0.68, h * 0.172)
  }, { name: 'Umekita one-way exit plate', theme: 'jrDark', pxPerMeter: 256, role: 'escalator-no-entry' })
  const plate = new T.PlaneGeometry()
  for (const d of [-1, 1]) {
    const high = d > 0
    const y = high ? 6 : 0, v = high ? length : 0
    const boarding = belt.direction !== d
    const z = v + d * 0.882
    const width = 2 * belt.w - 0.18
    b.block(beltU, y + 0.025, z, width, 0.024, 0.37, 0xffffff, jrPbr().tactilePbr)
    for (let j = -6; j <= 6; ++j) for (let k = -1; k <= 1; ++k)
      b.block(beltU + j * 0.1, y + 0.042, z + k * 0.088, 0.031, 0.015, 0.031, 0xffffff, jrPbr().tactilePbr)
    if (!boarding)
      b.block(beltU, y + 0.035, v + d * 1.49, 0.58, 0.58, 1, 0xffffff, noEntry, 0, -pi / 2, 0, plate)
    if (!boarding) continue
    for (const s of [-1, 1]) {
      const x = beltU + s * belt.w
      b.block(x, y + 0.58, v + d * 0.638, 0.156, 1.15, 0.112, brushed, steel)
      b.block(x, y + 0.957, v + d * 0.702, 0.143, 0.187, 0.02, 0x244351, steel)
      b.block(x, y + 0.978, v + d * 0.72, 0.087, 0.085, 0.015, 0x8dffe1, glow)
      b.block(x, y + 0.69, v + d * 0.706, 0.071, 0.071, 0.016, 0xc22d22, jrPbr().paintedSteel)
    }
  }
}

// B2 full-height 0.90 m vivid yellow wraparound exit panel flanking portals (b2_umekita_22_23_tracks_higashi_2025.jpg)
function b2YellowWrapExitMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-b2-yellow-wrap-exit',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f2cf1d'
      c.fillRect(0, 0, w, h)
      drawArrow(c, w * 0.5, h * 0.12, w * 0.44, 'up', JR.exitInk)
      label(c, 'うめきた', w * 0.5, h * 0.25, w * 0.19, JR.exitInk, 820, 'center', w * 0.88)
      label(c, '地下出口', w * 0.5, h * 0.33, w * 0.2, JR.exitInk, 840, 'center', w * 0.88)
      label(c, 'Umekita', w * 0.5, h * 0.4, w * 0.12, '#22262e', 640, 'center', w * 0.88)
      label(c, 'Underground Exit', w * 0.5, h * 0.45, w * 0.095, '#22262e', 620, 'center', w * 0.88)
      c.fillStyle = JR.exitInk
      c.fillRect(w * 0.12, h * 0.51, w * 0.76, 4)
      drawFloorCircle(c, w * 0.5, h * 0.58, w * 0.28, '1F', JR.exitInk, '#f2cf1d')
      label(c, '西出口', w * 0.5, h * 0.67, w * 0.2, JR.exitInk, 820, 'center', w * 0.84)
      label(c, 'West Exit', w * 0.5, h * 0.73, w * 0.11, '#22262e', 620, 'center', w * 0.84)
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.roundRect(w * 0.1, h * 0.78, w * 0.8, h * 0.16, 10)
      c.fill()
      label(c, 'のりかえ 1–11', w * 0.5, h * 0.835, w * 0.135, JR.exitInk, 800, 'center', w * 0.74)
      drawLineBadge(c, w * 0.26, h * 0.9, w * 0.18, 'A')
      drawLineBadge(c, w * 0.5, h * 0.9, w * 0.18, 'G')
      drawLineBadge(c, w * 0.74, h * 0.9, w * 0.18, 'O')
    },
    {
      pxPerMeter: 320,
      maxW: 288,
      maxH: 864,
      lit: true,
      name: 'Umekita B2 yellow wraparound exit board',
      theme: 'jrExit',
      arrows: ['up'],
      texts: ['うめきた地下出口', 'West Exit', 'のりかえ 1–11'],
      role: 'umekita-b2-yellow-wrap',
    },
  )
}

// B2 pier white track-number end fascia (21/24 red, 22/23 blue-gray #44627d, b2_umekita_platform_wide_columns.jpg)
function b2PierTrackEndMat(trackNum: 21 | 22 | 23 | 24, worldW: number, worldH: number) {
  const isRed = trackNum === 21 || trackNum === 24
  const stripe = isRed ? '#d62a20' : '#44627d'
  return signMaterial(
    `umekita-b2-pier-end-${trackNum}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#ecece8'
      c.fillRect(0, 0, w, h)
      label(c, String(trackNum), w * 0.5, h * 0.12, w * 0.46, '#181c22', 820, 'center', w * 0.84)
      c.fillStyle = stripe
      c.fillRect(0, h * 0.21, w, h * 0.045)
      if (!isRed) {
        drawLineBadge(c, w * 0.2, h * 0.31, w * 0.2, 'F')
        label(c, 'おおさか東線', w * 0.6, h * 0.31, w * 0.14, '#1b2028', 760, 'center', w * 0.62)
        label(c, '新大阪・放出・久宝寺', w * 0.5, h * 0.39, w * 0.12, '#1b2028', 740, 'center', w * 0.88)
        label(c, 'for Shin-Osaka, Kyuhoji', w * 0.5, h * 0.44, w * 0.085, '#3b4552', 560, 'center', w * 0.88)
        // Stylized vertical station stop diagram
        c.fillStyle = '#44627d'
        c.fillRect(w * 0.28, h * 0.52, 8, h * 0.38)
        for (let i = 0; i < 6; i++) {
          const sy = h * (0.54 + i * 0.068)
          c.fillStyle = i === 0 ? '#d62a20' : '#ffffff'
          c.beginPath()
          c.arc(w * 0.28 + 4, sy, 8, 0, pi * 2)
          c.fill()
          c.strokeStyle = '#181c22'
          c.lineWidth = 2
          c.stroke()
          label(c, ['大阪', '新大阪', '淡路', '放出', '高井田中央', '久宝寺'][i], w * 0.4, sy, w * 0.095, '#1c2026', 660, 'left', w * 0.52)
        }
      } else if (trackNum === 21) {
        label(c, '特急はるか HARUKA', w * 0.5, h * 0.31, w * 0.12, '#181c22', 780, 'center', w * 0.88)
        label(c, '関西空港 方面', w * 0.5, h * 0.38, w * 0.14, '#181c22', 780, 'center', w * 0.88)
        label(c, 'for Kansai-airport', w * 0.5, h * 0.44, w * 0.09, '#3b4552', 580, 'center', w * 0.88)
        c.fillStyle = '#c4c8cc'
        c.fillRect(w * 0.12, h * 0.5, w * 0.76, 3)
        label(c, '特急くろしお KUROSHIO', w * 0.5, h * 0.57, w * 0.11, '#181c22', 780, 'center', w * 0.88)
        label(c, '和歌山・白浜 方面', w * 0.5, h * 0.64, w * 0.135, '#181c22', 760, 'center', w * 0.88)
        label(c, 'for Wakayama, Shirahama', w * 0.5, h * 0.7, w * 0.085, '#3b4552', 580, 'center', w * 0.88)
      } else {
        label(c, '特急はるか・くろしお', w * 0.5, h * 0.31, w * 0.12, '#181c22', 780, 'center', w * 0.88)
        label(c, '新大阪・京都 方面', w * 0.5, h * 0.39, w * 0.14, '#181c22', 780, 'center', w * 0.88)
        label(c, 'for Shin-Osaka, Kyoto', w * 0.5, h * 0.45, w * 0.09, '#3b4552', 580, 'center', w * 0.88)
      }
    },
    {
      pxPerMeter: 360,
      maxW: 192,
      maxH: 768,
      lit: false,
      name: `Umekita B2 pier track ${trackNum} fascia`,
      theme: 'jrWhite',
      texts: [String(trackNum)],
      role: 'umekita-b2-pier-end',
    },
  )
}

// Full-height comprehensive pillar info board (b2_umekita_pillar_info_board.jpg)
function b2PillarInfoBoardMat(trackNum: 21 | 22 | 23 | 24, worldW: number, worldH: number) {
  const isRed = trackNum === 21 || trackNum === 24
  const bandCol = isRed ? '#d62a20' : '#44627d'
  return signMaterial(
    `umekita-b2-pillar-info-${trackNum}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#ecece8'
      c.fillRect(0, 0, w, h)
      // Top track & line banner
      label(c, String(trackNum), w * 0.1, h * 0.055, h * 0.068, '#161a20', 840, 'center')
      if (!isRed) drawLineBadge(c, w * 0.21, h * 0.055, h * 0.052, 'F')
      label(
        c,
        isRed ? '特急はるか・くろしお' : 'おおさか東線  新大阪・放出・久宝寺 方面',
        w * 0.28,
        h * 0.042,
        h * 0.032,
        '#181c22',
        760,
        'left',
        w * 0.68,
      )
      label(
        c,
        isRed ? 'HARUKA / KUROSHIO' : 'Osaka Higashi Line · for Shin-Osaka, Hanaten, Kyuhoji',
        w * 0.28,
        h * 0.075,
        h * 0.02,
        '#3d4652',
        560,
        'left',
        w * 0.68,
      )
      // Line color band (red 21/24, blue-gray #44627d 22/23)
      c.fillStyle = bandCol
      c.fillRect(0, h * 0.1, w, h * 0.036)
      // Charcoal i ご案内 Information banner
      c.fillStyle = '#181c22'
      c.fillRect(0, h * 0.136, w, h * 0.092)
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(w * 0.33, h * 0.182, h * 0.028, 0, pi * 2)
      c.fill()
      label(c, 'i', w * 0.33, h * 0.184, h * 0.04, '#181c22', 840, 'center')
      label(c, 'ご案内  Information', w * 0.56, h * 0.184, h * 0.044, '#ffffff', 760, 'center', w * 0.56)

      // Upper-left station cross-section diagram (B2 -> B1 -> 1F -> 2F)
      c.fillStyle = '#f8f8f5'
      c.fillRect(w * 0.03, h * 0.245, w * 0.45, h * 0.21)
      c.strokeStyle = '#383e48'
      c.lineWidth = 3
      for (const [fy, fl] of [
        [0.29, '1F'],
        [0.355, 'B1'],
        [0.42, 'B2'],
      ] as const) {
        drawFloorCircle(c, w * 0.07, h * fy, w * 0.055, fl, '#181c22', '#f8f8f5')
        c.beginPath()
        c.moveTo(w * 0.11, h * fy)
        c.lineTo(w * 0.45, h * fy)
        c.stroke()
      }
      c.fillStyle = '#d62a20'
      c.fillRect(w * 0.25, h * 0.39, w * 0.05, h * 0.04)

      // Upper-right Kinki route map & green Evacuation Route box
      c.fillStyle = '#f8fbff'
      c.fillRect(w * 0.5, h * 0.245, w * 0.24, h * 0.38)
      c.strokeStyle = '#0072bc'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(w * 0.53, h * 0.44)
      c.lineTo(w * 0.71, h * 0.34)
      c.stroke()
      c.strokeStyle = '#d62a20'
      c.beginPath()
      c.arc(w * 0.62, h * 0.44, w * 0.05, 0, pi * 2)
      c.stroke()
      c.fillStyle = '#14884c'
      c.fillRect(w * 0.76, h * 0.245, w * 0.21, h * 0.045)
      label(c, '避難経路図', w * 0.865, h * 0.268, h * 0.022, '#ffffff', 740, 'center', w * 0.19)
      c.fillStyle = '#f6faf6'
      c.fillRect(w * 0.76, h * 0.29, w * 0.21, h * 0.335)

      // Iconic lower-left vivid yellow exit directory blocks
      c.fillStyle = '#f2cf1d'
      c.fillRect(w * 0.03, h * 0.475, w * 0.45, h * 0.49)
      c.fillStyle = '#181c22'
      c.fillRect(w * 0.18, h * 0.475, 3, h * 0.49)
      c.fillRect(w * 0.33, h * 0.475, 3, h * 0.49)
      label(c, '西出口 1F', w * 0.105, h * 0.56, h * 0.03, JR.exitInk, 820, 'center', w * 0.13)
      label(c, 'West Exit', w * 0.105, h * 0.6, h * 0.019, '#22262e', 620, 'center', w * 0.13)
      label(c, 'うめきた', w * 0.255, h * 0.55, h * 0.028, JR.exitInk, 820, 'center', w * 0.13)
      label(c, '地下出口 B1', w * 0.255, h * 0.59, h * 0.028, JR.exitInk, 820, 'center', w * 0.13)
      label(c, 'Umekita Exit', w * 0.255, h * 0.635, h * 0.018, '#22262e', 620, 'center', w * 0.13)
      label(c, 'のりかえ', w * 0.405, h * 0.54, h * 0.026, JR.exitInk, 800, 'center', w * 0.13)
      label(c, '1–11', w * 0.405, h * 0.59, h * 0.038, JR.exitInk, 840, 'center', w * 0.13)
      drawLineBadge(c, w * 0.365, h * 0.66, h * 0.032, 'O')
      drawLineBadge(c, w * 0.405, h * 0.66, h * 0.032, 'A')
      drawLineBadge(c, w * 0.445, h * 0.66, h * 0.032, 'G')
      label(c, '連絡橋出口 3F', w * 0.405, h * 0.78, h * 0.02, JR.exitInk, 740, 'center', w * 0.13)
      label(c, '御堂筋・中央', w * 0.405, h * 0.84, h * 0.02, JR.exitInk, 740, 'center', w * 0.13)

      // Lower-right Stops Information panel
      c.fillStyle = '#e4e7ec'
      c.fillRect(w * 0.5, h * 0.65, w * 0.47, h * 0.315)
      c.fillStyle = '#181c22'
      c.fillRect(w * 0.5, h * 0.65, w * 0.47, h * 0.045)
      label(c, '停車駅ご案内  Stops Information', w * 0.735, h * 0.673, h * 0.022, '#ffffff', 720, 'center', w * 0.44)
      c.fillStyle = bandCol
      c.fillRect(w * 0.54, h * 0.78, w * 0.39, 8)
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i === 0 ? '#d62a20' : '#ffffff'
        c.beginPath()
        c.arc(w * (0.56 + i * 0.07), h * 0.784, 7, 0, pi * 2)
        c.fill()
      }
    },
    {
      pxPerMeter: 300,
      maxW: 512,
      maxH: 776,
      lit: false,
      name: `Umekita B2 pillar comprehensive info board ${trackNum}`,
      theme: 'jrWhite',
      texts: [String(trackNum), 'ご案内', 'Information', '西出口', 'うめきた地下出口'],
      role: 'umekita-b2-info-board',
    },
  )
}

function aedSignMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-b1-aed-96',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#cc2229'
      c.fillRect(0, 0, w, h * 0.54)
      label(c, 'AED', w * 0.5, h * 0.28, h * 0.36, '#ffffff', 860, 'center', w * 0.86)
      label(c, '自動体外式除細動器', w * 0.5, h * 0.74, h * 0.16, '#1f242a', 740, 'center', w * 0.9)
      label(c, 'DEFIBRILLATOR', w * 0.5, h * 0.91, h * 0.11, '#cc2229', 680, 'center', w * 0.9)
    },
    {
      pxPerMeter: 480,
      maxW: 320,
      maxH: 204,
      lit: true,
      name: 'Umekita B1 AED sign',
      theme: 'jrWhite',
      texts: ['AED', 'DEFIBRILLATOR'],
      role: 'umekita-safety-aed',
    },
  )
}

function hydrantLabelMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-fire-hydrant-label',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#c82028'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffffff'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      label(c, '消火栓', w * 0.5, h * 0.52, h * 0.56, '#ffffff', 820, 'center', w * 0.84)
    },
    {
      pxPerMeter: 420,
      maxW: 192,
      maxH: 84,
      lit: false,
      name: 'Umekita fire hydrant label',
      theme: 'alert',
      texts: ['消火栓'],
      role: 'umekita-hydrant',
    },
  )
}

function cctvJambPlaqueMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-b2-cctv-plaque',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#183a72'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffffff'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      const chars = ['防', '犯', 'カ', 'メ', 'ラ', '作', '動', '中']
      for (const [i, ch] of chars.entries()) {
        label(c, ch, w * 0.5, h * (0.1 + i * 0.112), w * 0.58, '#ffffff', 780, 'center')
      }
    },
    {
      pxPerMeter: 480,
      maxW: 96,
      maxH: 480,
      lit: false,
      name: 'Umekita B2 CCTV notice plaque',
      theme: 'jrDark',
      texts: ['防犯カメラ作動中'],
      role: 'umekita-b2-cctv',
    },
  )
}

function zoneLetterMat(letter: 'C' | 'g', worldW: number, worldH: number) {
  return signMaterial(
    `umekita-b2-zone-${letter}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, w, h)
      label(c, letter, w * 0.5, h * 0.54, h * 0.68, JR.exitInk, 860, 'center')
    },
    {
      pxPerMeter: 480,
      maxW: 160,
      maxH: 160,
      lit: true,
      name: `Umekita B2 zone ${letter}`,
      theme: 'jrExit',
      texts: [letter],
      role: 'umekita-b2-zone',
    },
  )
}

function unpaidAreaMapMat(worldW: number, worldH: number) {
  return signMaterial(
    'umekita-unpaid-area-map',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#181e26'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#48c9e8'
      c.fillRect(0, 0, w, 10)
      label(c, 'JR大阪駅 うめきたエリア周辺ご案内  ·  UMEKITA AREA MAP', w * 0.5, h * 0.14, h * 0.11, '#ffffff', 780, 'center', w * 0.92)
      // Stylized clean vector area map blocks
      const blocks: readonly [number, number, number, number, string, string][] = [
        [0.06, 0.26, 0.25, 0.62, '#28644e', 'うめきた公園\nGRAND GREEN OSAKA'],
        [0.34, 0.26, 0.22, 0.28, '#305478', 'うめきたグリーンプレイス'],
        [0.34, 0.58, 0.22, 0.3, '#1b4074', 'JR大阪駅 うめきた地下口'],
        [0.59, 0.26, 0.35, 0.28, '#5a4e68', 'グランフロント大阪  GRAND FRONT'],
        [0.59, 0.58, 0.35, 0.3, '#3c4856', 'JR大阪駅 中央口・御堂筋口・地下鉄'],
      ]
      for (const [bx, by, bw, bh, col, txt] of blocks) {
        c.fillStyle = col
        c.beginPath()
        c.roundRect(w * bx, h * by, w * bw, h * bh, 10)
        c.fill()
        c.strokeStyle = '#9ed8f088'
        c.lineWidth = 2
        c.stroke()
        const lines = txt.split('\n')
        for (const [li, ln] of lines.entries()) {
          label(
            c,
            ln,
            w * (bx + bw * 0.5),
            h * (by + bh * (lines.length === 1 ? 0.5 : 0.38 + li * 0.26)),
            h * 0.082,
            '#ffffff',
            740,
            'center',
            w * (bw - 0.03),
          )
        }
      }
    },
    {
      pxPerMeter: 220,
      maxW: 1152,
      maxH: 384,
      lit: true,
      name: 'Umekita unpaid B1 area map',
      theme: 'jrDark',
      texts: ['JR大阪駅 うめきたエリア周辺ご案内', 'UMEKITA AREA MAP'],
      role: 'umekita-area-map',
    },
  )
}

// ── B1 Builder (Umekita Local Frame: u along +X, v along +Z, floor y = 0) ──

function buildB1Concourse(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Umekita B1 JR WEST LABO and Amenities'
  g.position.set(umekitaLaboFrame.x, UMEKITA_B1_Y, umekitaLaboFrame.z)
  g.rotation.y = umekitaLaboFrame.yaw
  scene.add(g)

  const b = new Batch(g)
  const hydrantMat = hydrantLabelMat(0.32, 0.14)

  // 1. Dark-gray architectural aluminum wall cladding across all B1 perimeter walls
  for (const run of b1WallCladdingRuns) {
    const isU = Math.abs(run.u1 - run.u0) > Math.abs(run.v1 - run.v0)
    const len = Math.hypot(run.u1 - run.u0, run.v1 - run.v0)
    const cu = (run.u0 + run.u1) * 0.5
    const cv = (run.v0 + run.v1) * 0.5
    const w = isU ? len : 0.05
    const d = isU ? 0.05 : len
    const insetU = run.inward === 'east' ? 0.035 : run.inward === 'west' ? -0.035 : 0
    const insetV = run.inward === 'south' ? 0.035 : run.inward === 'north' ? -0.035 : 0
    b.block(cu, 2.14, cv, w, 4.24, d, darkPanel, steel)
    // Brushed stainless base skirting & matte charcoal ceiling shadow reveal
    b.block(cu + insetU, 0.09, cv + insetV, isU ? len : 0.04, 0.18, isU ? 0.04 : len, brushed, steel)
    b.block(cu + insetU, 4.22, cv + insetV, isU ? len : 0.04, 0.12, isU ? 0.04 : len, charcoal, steel)
    // Crisp dark vertical architectural reveal seams every 1.6 m
    const bays = Math.max(2, Math.floor(len / 1.6))
    for (let i = 1; i < bays; i++) {
      const f = i / bays
      const su = run.u0 + (run.u1 - run.u0) * f + insetU
      const sv = run.v0 + (run.v1 - run.v0) * f + insetV
      b.block(su, 2.14, sv, isU ? 0.018 : 0.028, 4.02, isU ? 0.028 : 0.018, 0x262a31, steel)
    }
    if (run.hasHydrant) {
      const rot =
        run.inward === 'south' ? 0 : run.inward === 'north' ? pi : run.inward === 'east' ? pi / 2 : -pi / 2
      const hu = cu + insetU * 1.4
      const hv = cv + insetV * 1.4
      b.block(hu, 0.88, hv, isU ? 1.12 : 0.05, 1.48, isU ? 0.05 : 1.12, brushed, steel)
      b.block(hu + insetU * 0.9, 1.38, hv + insetV * 0.9, isU ? 0.14 : 0.05, 0.14, isU ? 0.05 : 0.14, 0xe82424, glow)
      b.wall(hu + insetU * 1.45, 1.02, hv + insetV * 1.45, 0.32, 0.14, rot, hydrantMat)
    }
  }

  // 2. Brushed titanium-gray architectural round columns
  const colGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
  for (const col of b1RoundColumns) {
    const d = col.r * 2
    b.block(col.u, 2.14, col.v, d, 4.28, d, titanium, steel, 0, 0, 0, colGeo)
    b.block(col.u, 0.11, col.v, d + 0.06, 0.22, d + 0.06, brushed, steel, 0, 0, 0, colGeo)
    b.block(col.u, 4.22, col.v, d + 0.06, 0.12, d + 0.06, charcoal, steel, 0, 0, 0, colGeo)
  }

  // 3. JR WEST LABO Signature Zone: 14 m x 3.3 m interactive water-city projection wall
  const projection=laboProjection()
  b.block(laboWallSpec.u, 2.14, laboWallSpec.v, laboWallSpec.w, laboWallSpec.h, laboWallSpec.d, charcoal, steel)
  // Screen face proud by 0.025 m on the East (+u) side of the black frame
  const wallFaceU = laboWallSpec.u + laboWallSpec.w * 0.5 + 0.025
  b.wall(
    wallFaceU,
    laboWallSpec.screenCenterY - UMEKITA_B1_Y,
    laboWallSpec.v,
    laboWallSpec.screenW,
    laboWallSpec.screenH,
    pi / 2,
    projection.mural,
  )
  // Subtle aqua floor-bounce light strip along the base of the 14 m mural
  const laboGlowMat = new T.MeshBasicMaterial({ color: 0x3ad6c8, toneMapped: false })
  b.block(wallFaceU + 0.02, 0.04, laboWallSpec.v, 0.08, 0.06, laboWallSpec.screenW, 0xffffff, laboGlowMat)

  // Two sets of five LCDs look down the paid aisle. Narrow mullions
  // separate adjacent slices of the same continuous picture.
  const beamSpan = laboBeamSpec.v1 - laboBeamSpec.v0 + 1.12
  const beamMidV = (laboBeamSpec.v0 + laboBeamSpec.v1) * 0.5
  const beamY = laboBeamSpec.centerY - UMEKITA_B1_Y // 3.32 m
  b.block(laboBeamSpec.u, 3.52, beamMidV, 0.62, 1.52, beamSpan, charcoal, steel)
  // Subtle ceiling soffit pinpoints under the LABO transition beam
  for (let k = -4; k <= 4; k++) {
    b.block(laboBeamSpec.u, 2.74, beamMidV + k * 1.35, 0.12, 0.025, 0.12, 0xfff3d8, glow)
  }
  const count=laboBeamSpec.panelCount*laboBeamSpec.groups
  for(let i=0;i<count;i++){
    const {panelW,panelH,panelCount}=laboBeamSpec
    const pv=beamMidV+((count-1)/2-i)*(panelW+0.047)+(i<panelCount?0.28:-0.28)
    b.block(laboBeamSpec.u+0.323,beamY,pv,0.051,panelH+0.058,panelW+0.039,0x14191b,steel)
    const quad=new T.PlaneGeometry()
    const uv=quad.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/count)
    b.block(laboBeamSpec.u+0.351,beamY,pv,panelW,panelH,1,0xffffff,projection.beam,
      pi/2,0,0,quad)
  }

  // Wood-slat flanking piers + vertical SEASONS interactive touchscreen & LABO info screen
  for (const pier of laboPiers) {
    b.block(pier.u, 2.14, pier.v, pier.w, pier.h, pier.d, charcoal, steel)
    b.block(pier.u, 0.09, pier.v, pier.w + 0.05, 0.18, pier.d + 0.05, 0x262a31, steel)
    // Vertical pale-oak wood slats wrapping north/south & outer east edges
    const oakMat = jrPbr().architecturalWood
    for (let s = -4; s <= 4; s++) {
      const off = s * 0.115
      for (const side of [-1, 1]) {
        b.block(pier.u + off, 1.48, pier.v + side * (pier.d * 0.5 + 0.024), 0.055, 2.74, 0.04, 0xebd4b2, oakMat)
      }
      if (Math.abs(s) >= 4) {
        b.block(pier.u + pier.w * 0.5 + 0.024, 1.48, pier.v + off, 0.04, 2.74, 0.055, 0xebd4b2, oakMat)
      }
    }
  }
  const kiosk=laboTouchKioskSpec
  b.block(kiosk.u,0.226,kiosk.v,0.522,0.461,0.659,charcoal,steel)
  b.block(kiosk.u,1.103,kiosk.v,0.644,1.451,0.81,0x252a32,steel)
  for(const t of laboTerminals) {
    const {dx,dz,yaw,u,v,height}=t
    b.block(u+dx*.048,height,v+dz*.048,.745,1.297,.053,0x13171c,steel,yaw)
    b.wall(u+dx*.079,height,v+dz*.079,.68,1.211,yaw,projection.panel)
    b.block(u+dx*.092,height,v+dz*.092,.693,1.223,.01,ARCH_GLASS_COLOR,screenGlass,yaw)
  }

  // Low backless oak & charcoal LABO waiting benches + backed unpaid benches
  for (const bench of [...laboBenches, ...unpaidBenches])
    jrBenchRows(b, hallSeats, bench.id, bench.d - 0.04, bench.paid ? 0.45 : bench.h, { ...umekitaLaboFrame, y: UMEKITA_B1_Y })

  const indicators = umekitaIndicators()
  drawUmekitaCare(b, {
    ginkgo: ginkgoRestroomPillarMat(1, 3.02),
    care: indicators.care,
    directions: ([0, 1, 2] as const).map((mod) => variableDigitalModuleMat(mod, 3.8, 0.72)),
  })

  // 5. Central Spine Dual-Sided Overhead Variable Digital Signage Gantry (u = -14.0, v = 3.0)
  {
    const cs = b1CentralVariableSignSpec
    const y = cs.y - UMEKITA_B1_Y // 3.28 m
    b.block(cs.u, y, cs.v, 0.3, cs.h + 0.14, cs.w + 0.14, charcoal, steel)
    // Hanger rods cleanly up to B1 ceiling (-1.70 -> 4.30 m)
    for (const dv of [-2.8, 0, 2.8]) {
      const rodBot = y + cs.h * 0.5 + 0.07
      const rodH = 4.3 - rodBot
      b.block(cs.u, rodBot + rodH * 0.5, cs.v + dv, 0.05, rodH, 0.05, 0x4b5158, steel)
    }
    const modW = 3.54
    const modH = 0.7
    // East-facing (+u, seen from Umekita Gate): Left (+v)=21/22, Right (-v)=23/24
    b.wall(cs.u + 0.175, y, cs.v + 1.84, modW, modH, pi / 2, indicators.east[0].mat)
    b.wall(cs.u + 0.175, y, cs.v - 1.84, modW, modH, pi / 2, indicators.east[1].mat)
    // West-facing (-u, seen returning from LABO/platforms): Exit + Transfer 1-11
    b.wall(cs.u - 0.175, y, cs.v - 1.84, modW, modH, -pi / 2, centralVariableSignMat('exitLeft', modW, modH))
    b.wall(cs.u - 0.175, y, cs.v + 1.84, modW, modH, -pi / 2, centralVariableSignMat('exitRight', modW, modH))
  }

  // The second platform directory spans the next pair of columns.
  // Looking back from the LABO end, the West transfer is on the right.
  const inner = b1RoundColumns.filter((c) => c.id === 'colPaidMidN' || c.id === 'colPaidMidS')
  const u = inner[0].u
  const v = (inner[0].v + inner[1].v) / 2
  const span = inner[1].v - inner[0].v - 2 * inner[0].r
  b.block(u, 3.15, v, 0.215, 0.872, span + 0.066, charcoal, steel)
  b.wall(u + 0.116, 3.15, v, span, 0.8, pi / 2, liftDirectory(span))
  b.wall(u - 0.116, 3.15, v, span, 0.8, -pi / 2,
    jrSplitBoard('umekita-labo-return', span, 0.8, [
      { tone: 'exit', arrow: 'up', floor: 'B1', jp: 'うめきた地下出口', en: 'Umekita Underground Exit' },
      { tone: 'transfer', arrow: 'right', trackNum: '1–11', jp: '西出口・のりかえ', en: 'West Exit · Transfer' },
    ]))

  // 6. COLD+ Transparent Ekiben Vending Machine (見える駅弁自販機) + CURICO beside 21/22 balustrade
  {
    const ek = ekibenColdPlusSpec
    const w=ek.w-.08,h=ek.h-.08,z=ek.v+ek.d/2
    b.block(ek.u,ek.h/2,ek.v-.063,ek.w,ek.h,ek.d-.126,0x464a50,steel)
    b.wall(ek.u,ek.h/2,z-.12,w,h,0,ekibenColdPlusFrontMat(w,h))
    for (const [i,[left,span]] of chilledSlots.entries()) for(let j=0;j<6;j++){
      const u=ek.u+(left+span/2-.5)*w, y=ek.h/2+(.4075-j*.12)*h
      const dx=span*w
      const shade=[0xbd554d,0xc79352,0x326a56,0x3f515e][(i+j)%4]
      b.block(u,y-.077,z-.066,dx-.024,.022,.118,0x909ba5,steel)
      b.block(u,y-.031,z-.064,dx*.68,.071,.078,shade,archPlasterMat())
      b.block(u,y+.009,z-.063,dx*.698,.014,.082,0xfaf2d5,archPlasterMat())
      b.block(u-.02,y-.032,z-.064,.051,.103,.086,0xe9c280,archPlasterMat())
      b.block(u,y,z-.01,dx-.009,h*.102,.012,ARCH_GLASS_COLOR,archGlass())
      b.block(u-dx/2+.018,y,z+.006,.016,.163,.017,(i+j)%3?0x4e95ff:0x24c56a,glow)
      for(const s of [-1,1]){
        b.block(u+s*(dx/2-.006),y,z-.055,.012,h*.105,.14,0xf2f5ee,steel)
        b.block(u,y+s*(h*.0525-.004),z-.056,dx,.018,.136,0xe6eae3,steel)
      }
    }
    servicePanel(b,'chilled',ek.u-w*.045,ek.h/2+h*.19,z-.107,w*.172,h*.424)
    servicePanel(b,'reader',ek.u+w*.105,ek.h/2+h*.21,z-.108,w*.055,h*.052)
    const sidePlaque = ekibenSidePlaqueMat(0.68, 0.68)
    for (const s of [-1, 1]) {
      b.wall(ek.u + s * (ek.w * 0.5 + 0.024), 1.38, ek.v, 0.68, 0.68, (s * pi) / 2, sidePlaque)
    }
    const cu = ekibenCuricoSpec
    for (const [i, du] of drinkOffsets.entries())
      jrDrinkMachine(b, { x: cu.u + du, z: cu.v, w: 0.8, h: cu.h, d: cu.d - 0.024, variant: i + 2 })
    jrRecycling(b, { x: cu.u + 0.9, z: cu.v, w: 0.42, h: 0.92, d: 0.68 })
  }

  for (const { runs } of umekitaGuidance)
    for (const run of runs)
      for (let i = 1; i < run.length; ++i) tactile(b, ...run[i - 1], ...run[i])

  const updateBooths = workRooms(g, b, spacerLockersFrontMat(3.34, 2.06), stationWorkBrandingMat(0.68, 1.92))

  // 8. Illuminated AED Cabinet beside 96 Escalator
  {
    const { u, v, w, h, d } = paidAed96Spec
    const front = v - d / 2, white = 0xf2f4f6
    b.block(u, 0.395, v, w, 0.79, d, white, steel)
    b.block(u, (1.25 + h) / 2, v, w, h - 1.25, d, white, steel)
    b.block(u, 1.02, front + d - 0.08, w, 0.46, 0.16, 0x57646a, steel)
    for (const side of [-1, 1]) {
      b.block(u + side * (w / 2 - 0.033), 1.02, front + 0.15, 0.066, 0.46, 0.3, white, steel)
      b.block(u + side * 0.078, 1.173, front + 0.16, 0.02, 0.096, 0.038, charcoal, steel)
    }
    b.block(u, 0.981, front + 0.177, 0.436, 0.313, 0.193, 0xdd3124, jrPbr().paintedSteel)
    b.block(u, 1.217, front + 0.16, 0.174, 0.024, 0.038, charcoal, steel)
    b.block(u, 0.985, front + 0.077, 0.289, 0.04, 0.014, 0xf5ea9b, jrPbr().paintedSteel)
    b.block(u, 1.02, front + 0.013, w - 0.132, 0.46, 0.022, ARCH_GLASS_COLOR, archGlass())
    b.block(u - 0.309, 1.02, front - 0.016, 0.033, 0.285, 0.034, 0x65707a, steel)
    b.block(u + 0.24, 1.88, front - 0.02, 0.05, 0.05, 0.03, 0x3ef078, glow)
    b.wall(u, 1.58, front - 0.026, 0.64, 0.4, pi, aedSignMat(0.64, 0.4))
  }

  // Public east-wall directory and overhead wayfinding
  {
    // Large backlit Area Map on the East unpaid wall (u = 35.72, facing -u)
    b.block(35.78, 1.72, 2.5, 0.09, 1.94, 5.56, charcoal, steel)
    b.wall(35.71, 1.72, 2.5, 5.4, 1.8, -pi / 2, unpaidAreaMapMat(5.4, 1.8))

    // Continuous unpaid overhead hanging wayfinding signs (FrontSide pairs)
    for (const hs of b1UnpaidHangingSigns) {
      umedaHangingSign(b, {
        x: hs.u,
        y: hs.y - UMEKITA_B1_Y,
        z: hs.v,
        w: hs.w,
        h: hs.h,
        rot: hs.rotLocal,
        theme: 'jrDark',
        ceilingY: 4.3,
        front: hs.front,
        back: hs.back,
        name: hs.id,
      })
    }
  }

  b.finish(95)
  return { g, laboGlowMat, updateBooths, projection, indicators }
}

// ── B1 & B2 Escalator / Stair Portals (94–97) in Ramp-Local Frames ──

// The tunnel modules follow the platform curve and leave out entire
// coffers at stairs. Close the gaps with a lining cut to the four wells.
function tunnelLining(b: Batch, material: T.Material) {
  for (const p of platforms.filter((p) => p.y === UMEKITA_B2_Y)) {
    const deck = new T.Shape(p.points.map(([x, z]) => new T.Vector2(x, z)))
    for (const site of umekitaPortals) {
      if (site.platform !== p.number) continue
      const { from, w, back, yaw } = site
      const hole = [[-1, 0.43], [1, 0.43], [1, back], [-1, back]].map(([d, v]) =>
        new T.Vector2(...localPoint(from.x, from.z, yaw, d * (w + 0.17), v)),
      )
      deck.holes.push(new T.Path(hole))
    }
    b.block(0, 4.853, 0, 1, 1, 1, 0xf2f1ed, material, 0, pi / 2, 0, new T.ShapeGeometry(deck))
  }
}

function buildPortalAssembly(scene: T.Scene, portal: B1PortalSpec, whiteSoffitMat: T.Material) {
  const g = new T.Group()
  g.name = 'Umekita Portal ' + portal.ref
  // Origin at B2 ramp start (from.x, -12, from.z), local +Z = uphill (dx, dz), local +X = across (dz, -dx)
  g.position.set(portal.from.x, UMEKITA_B2_Y, portal.from.z)
  g.rotation.y = portal.yaw
  scene.add(g)

  const b = new Batch(g)
  const { w, length, belt, beltU, tracksLabel, zoneLetter } = portal
  const hRise = 6.0
  const slope = Math.atan2(hRise, length)
  const span = Math.hypot(length, hRise)

  // ── A. B1 Top Opening (y = 6.0 .. 10.30 in group coords): Charcoal Frame + Frosted Blue Glass Balustrade ──
  const b1PanelSide = b1PortalTrackPanelMat(tracksLabel, 0.56, 1.18)
  const b1PanelFront = b1PortalTrackPanelMat(tracksLabel, 0.42, 1.18)
  for (const s of [-1, 1]) {
    const jx = s * (w + 0.44)
    // Full-height matte-charcoal portal jamb pier flanking the B1 mouth (inside 0.46 x 0.62 collision box)
    b.block(jx, 6.0 + 2.14, length + 0.14, 0.44, 4.28, 0.56, charcoal, steel)
    // Dual track-number & route panels on outer corridor side & approach face (matched 1:1 aspect)
    b.wall(jx, 6.0 + 2.38, length + 0.442, 0.42, 1.18, 0, b1PanelFront)
    b.wall(jx + s * 0.245, 6.0 + 2.38, length + 0.14, 0.56, 1.18, (s * pi) / 2, b1PanelSide)
    // Frosted backlit-blue glass balustrade along the full B1 opening sides (b1_umekita_21_22_escalator_header.jpg)
    const bx = s * (w + 0.14)
    b.block(bx, 6.0 + 0.08, length * 0.5, 0.12, 0.16, length + 0.2, brushed, steel)
    b.block(bx, 6.0 + 0.64, length * 0.5, 0.045, 0.96, length, 0x8ec2f0, frostedBlueGlass)
    b.block(bx, 6.0 + 1.15, length * 0.5, 0.09, 0.07, length + 0.2, brushed, steel)
    const posts = Math.max(4, Math.ceil(length / 1.8))
    for (let k = 0; k <= posts; k++) {
      b.block(bx, 6.0 + 0.62, (length * k) / posts, 0.075, 1.12, 0.075, brushed, steel)
    }
  }
  // Overhead B1 charcoal lintel bar connecting the two jambs cleanly above wayfinding signs (y = 9.56..10.28)
  b.block(0, 6.0 + 3.92, length + 0.14, (w + 0.66) * 2, 0.72, 0.56, charcoal, steel)
  // End-return frosted blue balustrade at the drop end (z = -0.1, closing the B1 floor cutout visually)
  b.block(0, 6.0 + 0.64, -0.1, (w + 0.18) * 2, 0.96, 0.045, 0x8ec2f0, frostedBlueGlass)
  b.block(0, 6.0 + 1.15, -0.1, (w + 0.2) * 2, 0.07, 0.09, brushed, steel)
  beltAprons(b, portal)

  // ── B. B2 Bottom Opening (y = 0 .. 4.62 in group coords): Glass Smoke Enclosure + Yellow Header + Blue LEDs ──
  const yellowHeader = b2PortalYellowHeaderMat(3.24, 0.52)
  const yellowWrap = b2YellowWrapExitMat(0.9, 2.7)
  const cctvMat = cctvJambPlaqueMat(0.16, 0.8)
  const zoneMat = zoneLetterMat(zoneLetter, 0.34, 0.34)

  // A single lintel, with a white platform directory facing riders.
  const beamW = (w + 0.46) * 2
  b.block(0, 3.72, -0.22, beamW, 0.68, 0.36, brushed, steel)
  b.block(0, 4.282, -0.22, beamW, 0.44, 0.36, satinAlum, steel)
  b.wall(0, 3.72, -0.425, 3.24, 0.52, pi, yellowHeader)
  b.wall(0, 3.72, -0.022, 2 * w, 0.57, 0, arrivalFace(portal))
  for (const s of [-1, 1])
    b.wall(s * (beamW * 0.5 - 0.21), 3.72, -0.425, 0.34, 0.34, pi, zoneMat)
  // Watertight white ribbed aluminum slat soffit hood sealing portal throat to B2 ceiling (z in [-1.5, +0.55])
  b.block(0, 4.56, -0.48, beamW + 0.08, 0.12, 2.1, 0xeeefec, whiteSoffitMat)
  for (const lx of [-w * 0.55, w * 0.55]) {
    b.block(lx, 4.49, -0.55, 0.16, 0.025, 0.16, 0xffffff, umekitaLight)
  }

  for (const s of [-1, 1]) {
    const jx = s * (w + 0.24)
    // Slim satin-aluminum front portal jamb pier
    b.block(jx, 2.31, -0.16, 0.24, 4.62, 0.36, satinAlum, steel)
    b.block(jx, 0.1, -0.16, 0.26, 0.2, 0.38, charcoal, steel)
    // Dark-blue CCTV notice on front jamb face (facing -Z = approaching riders)
    b.wall(jx, 2.38, -0.365, 0.16, 0.8, pi, cctvMat)

    // Full-height clear glass smoke-enclosure side panels flanking the rising escalator/stair well
    const gx = s * (w + 0.22)
    b.block(gx, 2.31, 3.3, 0.036, 4.46, 6.2, ARCH_GLASS_COLOR, archGlass())
    b.block(gx, 0.09, 3.3, 0.1, 0.18, 6.3, charcoal, steel)
    b.block(gx, 4.54, 3.3, 0.12, 0.16, 6.3, satinAlum, steel)
    for (let mz = 0.2; mz <= 6.4; mz += 1.55) {
      b.block(gx, 2.31, mz, 0.09, 4.56, 0.09, brushed, steel)
    }

    // Vivid yellow 0.90 m full-height exit wrap panel on outer flank return (z = 0.62, proud 0.03 m)
    b.block(gx + s * 0.04, 1.65, 0.62, 0.05, 2.8, 0.96, 0xe8c41a, jrPbr().paintedSteel)
    b.wall(gx + s * 0.085, 1.65, 0.62, 0.9, 2.7, (s * pi) / 2, yellowWrap)
  }

  const { back, returnAt } = portal
  const painted = jrPbr().paintedSteel
  const plaster = archPlasterMat()
  for (const d of [-1, 1]) {
    const x = d * (w + 0.22)
    const depth = back - returnAt
    const centre = (back + returnAt) / 2
    b.block(x, 2.39, centre, 0.096, 4.74, depth, 0xa9adaf, steel)
    b.block(x, 0.09, centre, 0.12, 0.18, depth, charcoal, steel)
    b.block(x, 4.39, centre, 0.112, 0.08, depth, 0xb73137, painted)
    b.block(x, 5.25, length / 2, 0.112, 1.5, length, 0xe9ebec, plaster)
    for (let i = 0; i < 5; i++)
      b.block(x + d * 0.052, 2.29, returnAt + depth * i / 5, 0.013, 4.19, 0.018, darkPanel, steel)
  }
  b.block(0, 3, back, 2 * w + 0.44, 6, 0.1, 0xc6c9c9, steel)
  b.block(0, 0.094, back + 0.06, 2 * w + 0.48, 0.18, 0.025, charcoal, painted)
  b.block(0, 1.15, back + 0.069, 1.14, 2.29, 0.032, darkPanel, steel)
  b.block(0, 1.14, back + 0.094, 1.045, 2.22, 0.038, 0xc5c7c5, steel)
  b.block(-0.381, 1.03, back + 0.129, 0.123, 0.032, 0.058, charcoal, steel)
  b.block(0, 2.49, back + 0.09, 0.54, 0.2, 0.05, charcoal, steel)
  b.wall(0, 2.49, back + 0.129, 0.52, 0.18, 0,
    umedaFaceMaterial({ jp: '係員専用', en: 'Staff only', align: 'center' }, 0.52, 0.18, 'jrDark'))

  // Only the moving belt has luminous cheeks. The neighbouring fixed
  // flight has a continuous stone run and stainless handrails.
  for (const d of [-1, 1]) {
    const x = beltU + d * (belt.w - 0.055)
    b.block(x, hRise / 2 + 0.72, length / 2, 0.036, 0.088, span - 0.2, 0xffffff, blueBelt, 0, -slope)
    b.block(x, hRise / 2 + 0.72, length / 2, 0.042, 0.032, span - 0.24, 0xffffff, blueCore, 0, -slope)
    b.block(x - d * 0.04, hRise / 2 + 0.27, length / 2, 0.032, 0.056, span - 0.3, 0xffffff, blueCore, 0, -slope)
  }

  b.finish(85)
  return g
}

// ── B2 Dense Structural Piers, Diagonal Stripe Capitals, Yellow Info Boards & Hydrants ──

function buildB2Piers(scene: T.Scene, stripeCap: T.Material, soffit: T.Material) {
  const g = new T.Group()
  g.name = 'Umekita B2 Structural Piers and Info Boards'
  g.position.y = UMEKITA_B2_Y
  scene.add(g)

  const hydrantMat = hydrantLabelMat(0.32, 0.14)
  const b = new Batch(g)
  tunnelLining(b, soffit)

  for (const pier of umekitaB2Piers) {
    const pg = new T.Group()
    pg.name = pier.id
    pg.position.set(pier.x, 0, pier.z)
    pg.rotation.y = pier.yaw
    g.add(pg)

    const pb = new Batch(pg)
    const { length: L, depth: D } = pier
    const halfL = L * 0.5
    const halfD = D * 0.5

    // Main brushed silver-gray rectangular structural pier rising watertightly to B2 soffit (4.62 m)
    pb.block(0, 2.31, 0, L, 4.62, D, satinAlum, steel)
    pb.block(0, 0.09, 0, L + 0.04, 0.18, D + 0.04, 0x3b4148, steel)
    pb.block(0, 4.55, 0, L + 0.06, 0.14, D + 0.06, charcoal, steel)
    // Signature Umekita B2 diagonal red-and-white top capital stripe (赤白斜線帯, y=3.92..4.48)
    pb.block(0, 4.2, 0, L + 0.036, 0.56, D + 0.036, 0xffffff, stripeCap)

    // Vertical dark architectural panel joints on broad sides
    for (const sx of [-L * 0.22, L * 0.22]) {
      pb.block(sx, 1.98, 0, 0.018, 3.82, D + 0.012, 0x3e444c, steel)
    }

    // White track-number end fascias facing along the platform (±X ends)
    const trackNum: 21 | 22 | 23 | 24 =
      pier.lateral > 0 ? pier.trackSouth : pier.lateral < 0 ? pier.trackNorth : pier.trackSouth
    const endW = Math.min(0.44, D - 0.06)
    const endH = 2.88
    const endMat = b2PierTrackEndMat(trackNum, endW, endH)
    for (const sx of [-1, 1]) {
      pb.wall(sx * (halfL + 0.025), 2.02, 0, endW, endH, (sx * pi) / 2, endMat)
    }

    // Full-height comprehensive pillar info board (ご案内 Information) on broad face
    if (pier.hasInfoBoard) {
      const boardW = Math.min(1.66, L - 0.14)
      const boardH = 2.52
      const boardFace = pier.lateral < 0 ? 1 : -1
      const infoMat = b2PillarInfoBoardMat(trackNum, boardW, boardH)
      pb.block(0, 1.92, boardFace * (halfD + 0.015), boardW + 0.06, boardH + 0.06, 0.03, charcoal, steel)
      pb.wall(0, 1.92, boardFace * (halfD + 0.052), boardW, boardH, boardFace > 0 ? 0 : pi, infoMat)
    }

    // Recessed crimson-red fire hydrant cabinet (消火栓) on opposite / designated pier face
    if (pier.hasHydrant) {
      const hydFace = pier.lateral > 0 ? -1 : 1
      const hz = hydFace * (halfD + 0.018)
      pb.block(0, 0.92, hz, 0.62, 1.38, 0.04, 0xd8dce0, steel)
      pb.block(0, 0.86, hz + hydFace * 0.016, 0.5, 1.18, 0.025, 0xc82028, jrPbr().paintedSteel)
      pb.block(0, 1.54, hz + hydFace * 0.022, 0.1, 0.1, 0.04, 0xff2828, glow)
      pb.wall(0, 1.12, hz + hydFace * 0.05, 0.32, 0.14, hydFace > 0 ? 0 : pi, hydrantMat)
    }

    pb.finish(75)
  }

  b.finish()
  return g
}

export function umekitaLaboArt(scene: T.Scene) {
  const b1 = buildB1Concourse(scene)
  const health = new T.Group()
  scene.add(health)
  const booths = umekitaHealthPods.map((pod) => healthPodArt(health,pod))
  const stripeCap = diagonalStripeCapMaterial()
  const whiteSoffit = b2WhiteRibbedSoffitMaterial()
  const portals = umekitaPortals.map((portal) => buildPortalAssembly(scene, portal, whiteSoffit))
  const b2Piers = buildB2Piers(scene, stripeCap, whiteSoffit)

  const baseColor = new T.Color(0x28c8ba)
  const pulseColor = new T.Color(0x64f2e8)

  return (time: number, p: Pos, exhibit?:ExhibitCue) => {
    const dist = Math.hypot(p.x - umekitaLaboFrame.x, p.z - umekitaLaboFrame.z)
    const showB1 = p.y < 1 && p.y >= -12.5 && dist < 130
    const showB2 = p.y <= -5.5 && dist < 145
    b1.g.visible = showB1
    health.visible = showB1
    if (showB1) for (const update of booths) update(p)
    b2Piers.visible = showB2
    for (const pg of portals) pg.visible = showB1 || showB2
    if (showB1) {
      b1.updateBooths(p)
      b1.projection.update(time, p, exhibit)
      b1.indicators.update(time, p)
      const wave = 0.5 + 0.5 * Math.sin(time * 0.85)
      b1.laboGlowMat.color.copy(baseColor).lerp(pulseColor, wave * 0.45)
    }
  }
}
