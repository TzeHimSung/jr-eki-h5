import * as T from 'three'
import { AnimatedGroup, Batch, canvas, glass, glow, label, onResetArt, solid, steel } from '../../../core/art.ts'
import { bindCarsWithLength, createGpuCarBatches } from '../../../kit/rail/motion.ts'
import {
  consistOpacity,
  stockDoors,
  tokyoVariants,
  trackAt,
  tracks,
  type TokyoConsistVariant,
  type TokyoStockId,
  type TokyoTrack,
  type TokyoTrainState,
} from './rail.ts'
import type { TokyoTrip } from './timetable.ts'
import { paintTokyoSignSlot, resolveTokyoSigns, tokyoCarSignSlot } from './trainSigns.ts'

const GRAPHITE = 0x1a222b
const DARK_STEEL = 0x2d3640
const STAINLESS = 0xc8cfd4
const ROOF_GRAY = 0x8f999f
const PANE = 0x5c8491

const carGlazing = glass.clone()
carGlazing.opacity = 0.34
carGlazing.forceSinglePass = true

type LiverySpec = {
  readonly body: number
  readonly roof: number
  readonly stripe: number
  readonly accent: number
  readonly skirt: number
  readonly seat: number
  readonly shinkansen: boolean
}

export function stockLivery(stock: TokyoStockId): LiverySpec {
  switch (stock) {
    case 'e233-0':
      return {
        body: STAINLESS,
        roof: ROOF_GRAY,
        stripe: 0xf15a22,
        accent: 0xf15a22,
        skirt: 0x2b3138,
        seat: 0xc2542d,
        shinkansen: false,
      }
    case 'e235':
      return {
        body: STAINLESS,
        roof: 0x9aa3a8,
        stripe: 0x9acd32,
        accent: 0x6ba822,
        skirt: 0x22282e,
        seat: 0x628c38,
        shinkansen: false,
      }
    case 'e233-1000':
      return {
        body: STAINLESS,
        roof: ROOF_GRAY,
        stripe: 0x00b2e5,
        accent: 0x0077b3,
        skirt: 0x2a3138,
        seat: 0x2b6e99,
        shinkansen: false,
      }
    case 'e233-3000':
      return {
        body: STAINLESS,
        roof: ROOF_GRAY,
        stripe: 0xf68b1e,
        accent: 0x008040,
        skirt: 0x2b3238,
        seat: 0x2e6e48,
        shinkansen: false,
      }
    case 'e257':
      return {
        body: 0xf0f4f8,
        roof: 0xa4adb5,
        stripe: 0x1b6ec2,
        accent: 0x0e3d75,
        skirt: 0x262d36,
        seat: 0x284e7a,
        shinkansen: false,
      }
    case 'e5':
      return {
        body: 0xf2f5f7,
        roof: 0x00805a,
        stripe: 0xe6007e,
        accent: 0x00805a,
        skirt: 0x3b454e,
        seat: 0x2a5468,
        shinkansen: true,
      }
    case 'e7':
      return {
        body: 0xf3f1ea,
        roof: 0x1b4f9c,
        stripe: 0xb87333,
        accent: 0x1b4f9c,
        skirt: 0x3a404a,
        seat: 0x703438,
        shinkansen: true,
      }
    case 'n700s':
      return {
        body: 0xf6f8fb,
        roof: 0xe8edf2,
        stripe: 0x0066cc,
        accent: 0x0052a8,
        skirt: 0xdce2e8,
        seat: 0x2b4b82,
        shinkansen: true,
      }
  }
}

const TOKYO_SLOT_W = 640
const TOKYO_SLOT_H = 140
const TOKYO_ATLAS_H = TOKYO_SLOT_H * 2
const TOKYO_SLOT_PAD = 2

// Two UV-cropped plane geometries share one 640×280 dynamic LED atlas per Tokyo track,
// supporting coupled Shinkansen consists (Hayabusa/Komachi, Yamabiko/Tsubasa) and
// Double-Deck Green Car / Non-Reserved seat badges with zero extra draw calls.
const tokyoSlotQuads = ([0, 1] as const).map((slot) => {
  const g = new T.PlaneGeometry()
  const uv = g.attributes.uv as T.BufferAttribute
  const u0 = TOKYO_SLOT_PAD / TOKYO_SLOT_W
  const u1 = (TOKYO_SLOT_W - TOKYO_SLOT_PAD) / TOKYO_SLOT_W
  const vTop = 1 - (slot * TOKYO_SLOT_H + TOKYO_SLOT_PAD) / TOKYO_ATLAS_H
  const vBot = 1 - ((slot + 1) * TOKYO_SLOT_H - TOKYO_SLOT_PAD) / TOKYO_ATLAS_H
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) > 0.5 ? u1 : u0, uv.getY(i) > 0.5 ? vTop : vBot)
  }
  uv.needsUpdate = true
  return g
})

function tokyoSlotQuad(slot: 0 | 1) {
  return tokyoSlotQuads[slot]
}

function tokyoDestinationLed() {
  const map = canvas(TOKYO_SLOT_W, TOKYO_ATLAS_H, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.75
  let lastId = ''
  function update(trip: TokyoTrip) {
    if (trip.id === lastId) return
    lastId = trip.id
    const plan = resolveTokyoSigns(trip)
    c.clearRect(0, 0, TOKYO_SLOT_W, TOKYO_ATLAS_H)
    paintTokyoSignSlot(c, 0, 0, TOKYO_SLOT_W, TOKYO_SLOT_H, plan.slot0)
    paintTokyoSignSlot(c, 0, TOKYO_SLOT_H, TOKYO_SLOT_W, TOKYO_SLOT_H, plan.slot1)
    map.needsUpdate = true
  }
  return { material, update }
}

const cabFaceCache = new Map<TokyoStockId, T.MeshStandardMaterial>()
const doorPanelCache = new Map<TokyoStockId, T.MeshStandardMaterial>()
const shinkansenNoseCache = new Map<
  'e5' | 'e7' | 'n700s',
  { readonly geometry: T.BufferGeometry; readonly material: T.MeshStandardMaterial }
>()

onResetArt(() => {
  for (const m of cabFaceCache.values()) {
    m.map?.dispose()
    m.dispose()
  }
  cabFaceCache.clear()
  for (const m of doorPanelCache.values()) {
    m.map?.dispose()
    m.dispose()
  }
  doorPanelCache.clear()
  for (const n of shinkansenNoseCache.values()) {
    n.geometry.dispose()
    n.material.map?.dispose()
    n.material.dispose()
  }
  shinkansenNoseCache.clear()
})

function doorPanelMaterial(stock: TokyoStockId): T.MeshStandardMaterial {
  const cached = doorPanelCache.get(stock)
  if (cached) return cached
  const liv = stockLivery(stock)
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0')
  const map = canvas(192, 512, (c) => {
    // E235 Yamanote signature vertical lime-green doors!
    c.fillStyle = stock === 'e235' ? hex(liv.stripe) : hex(liv.body)
    c.fillRect(0, 0, 192, 512)
    // Waist livery stripes
    if (stock === 'e233-3000') {
      c.fillStyle = hex(liv.stripe)
      c.fillRect(0, 318, 192, 42)
      c.fillStyle = hex(liv.accent)
      c.fillRect(0, 362, 192, 42)
    } else if (stock === 'n700s') {
      c.fillStyle = hex(liv.stripe)
      c.fillRect(0, 318, 192, 44)
      c.fillRect(0, 370, 192, 16)
    } else if (stock === 'e5') {
      c.fillStyle = hex(liv.roof)
      c.fillRect(0, 0, 192, 290)
      c.fillStyle = hex(liv.stripe)
      c.fillRect(0, 290, 192, 36)
    } else if (stock === 'e7') {
      c.fillStyle = hex(liv.accent)
      c.fillRect(0, 312, 192, 26)
      c.fillStyle = hex(liv.stripe)
      c.fillRect(0, 342, 192, 28)
    } else if (stock !== 'e235') {
      c.fillStyle = hex(liv.stripe)
      c.fillRect(0, 326, 192, 56)
    }
    // Yellow footplate safety line + door frame
    c.fillStyle = '#e8b923'
    c.fillRect(0, 496, 192, 16)
    c.strokeStyle = '#1e252c'
    c.lineWidth = 8
    c.strokeRect(4, 4, 184, 504)
    // Door window cutout with smoked glass gradient + yellow caution sticker
    c.fillStyle = '#1c2630'
    c.beginPath()
    c.roundRect(24, 52, 144, 218, 22)
    c.fill()
    const wg = c.createLinearGradient(0, 58, 0, 264)
    wg.addColorStop(0, '#304959')
    wg.addColorStop(0.55, '#668fa0')
    wg.addColorStop(1, '#263945')
    c.fillStyle = wg
    c.beginPath()
    c.roundRect(32, 60, 128, 202, 16)
    c.fill()
    c.fillStyle = '#ffd23f'
    c.fillRect(42, 224, 108, 24)
    label(c, 'ドア注意', 96, 236, 15, '#1d1c1a', 760, 'center', 100)
  })
  const mat = new T.MeshStandardMaterial({
    map,
    metalness: 0.3,
    roughness: 0.34,
    side: T.DoubleSide,
  })
  doorPanelCache.set(stock, mat)
  return mat
}

function cabFaceMaterial(stock: TokyoStockId): T.MeshStandardMaterial {
  const cached = cabFaceCache.get(stock)
  if (cached) return cached
  const liv = stockLivery(stock)
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0')
  const map = canvas(512, 512, (c) => {
    c.fillStyle = stock === 'e257' ? '#eef2f6' : '#c8cfd4'
    c.fillRect(0, 0, 512, 512)

    if (stock === 'e235') {
      // Signature Yamanote E235 dot-matrix lime-green front mask
      c.fillStyle = '#181e24'
      c.fillRect(22, 18, 468, 476)
      const grad = c.createLinearGradient(0, 220, 0, 488)
      grad.addColorStop(0, '#9acd32')
      grad.addColorStop(0.42, '#88be24')
      grad.addColorStop(1, '#1a2026')
      c.fillStyle = grad
      c.fillRect(36, 260, 440, 220)
      // Dot pattern on lower half
      c.fillStyle = '#181e24'
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 18; col++) {
          const r = 4 + row * 1.4
          c.fillRect(48 + col * 23, 310 + row * 24, r, r)
        }
      }
      // Crisp lime-green perimeter frame
      c.strokeStyle = '#9acd32'
      c.lineWidth = 18
      c.strokeRect(24, 24, 464, 464)
      // Panoramic dark cab glass
      const wg = c.createLinearGradient(0, 56, 0, 240)
      wg.addColorStop(0, '#101822')
      wg.addColorStop(0.55, '#3b5868')
      wg.addColorStop(1, '#16242f')
      c.fillStyle = wg
      c.beginPath()
      c.roundRect(48, 56, 416, 188, 22)
      c.fill()
      // Dark LED housing bezel (filled dynamically by the track's live destination LED mesh)
      c.fillStyle = '#090e14'
      c.fillRect(112, 64, 288, 52)
      return
    }

    // Standard JR East commuter / express front mask (E233-0, E233-1000, E233-3000, E257)
    c.fillStyle = stock === 'e257' ? '#eef3f8' : '#182028'
    c.beginPath()
    c.roundRect(22, 18, 468, 462, stock === 'e257' ? 46 : 26)
    c.fill()

    // Upper panoramic cab window
    const wg = c.createLinearGradient(0, 52, 0, 265)
    wg.addColorStop(0, '#121b26')
    wg.addColorStop(0.52, '#415f70')
    wg.addColorStop(1, '#172530')
    c.fillStyle = wg
    c.beginPath()
    c.roundRect(42, 64, 428, 198, 18)
    c.fill()

    // Center cab pillar
    c.fillStyle = '#182028'
    c.fillRect(248, 64, 16, 200)

    // Upper destination LED bezel (filled dynamically by the track's live destination LED mesh)
    c.fillStyle = '#0a0f15'
    c.fillRect(98, 64, 316, 52)

    // Iconic front livery chest stripe(s)
    if (stock === 'e233-3000') {
      // Shonan dual orange + green bands
      c.fillStyle = '#f68b1e'
      c.fillRect(24, 304, 464, 58)
      c.fillStyle = '#008040'
      c.fillRect(24, 366, 464, 48)
    } else if (stock === 'e257') {
      // Peninsula Blue diagonal sweep
      c.fillStyle = '#1b6ec2'
      c.beginPath()
      c.moveTo(24, 344)
      c.lineTo(488, 286)
      c.lineTo(488, 362)
      c.lineTo(24, 420)
      c.closePath()
      c.fill()
      c.fillStyle = '#0e3d75'
      c.fillRect(24, 422, 464, 36)
    } else {
      c.fillStyle = hex(liv.stripe)
      c.fillRect(24, 316, 464, 72)
      c.fillStyle = hex(liv.accent)
      c.fillRect(24, 392, 464, 16)
    }

    // Recessed headlight housings
    for (const x of [52, 376]) {
      c.fillStyle = '#0c1218'
      c.beginPath()
      c.roundRect(x, 420, 84, 40, 10)
      c.fill()
    }
  })
  const material = new T.MeshStandardMaterial({ map, metalness: 0.28, roughness: 0.28 })
  cabFaceCache.set(stock, material)
  return material
}

// Sculpted aerodynamic Shinkansen lead car lofted continuously in car-local X ∈ [-12.38, +12.38]
// so the entire 25 m lead car fits inside one GPU pose slot with zero seams.
function buildShinkansenNose(stock: 'e5' | 'e7' | 'n700s') {
  const cached = shinkansenNoseCache.get(stock)
  if (cached) return cached

  const noseStart = stock === 'e5' ? -1.4 : 1.6
  const xMin = -12.38
  const xMax = 12.38
  const fullHalfW = 1.69
  const roofH = 2.66
  const bellyY = -0.34

  // Longitudinal stations from rear vestibule (-12.38) to aerodynamic tip (+12.38)
  const xs: number[] = [xMin, -9.0, -5.0, noseStart]
  const noseSteps = 16
  for (let i = 1; i <= noseSteps; i++) {
    const t = i / noseSteps
    // Smooth cosine clustering near tip for crisp silhouette
    const eased = 1 - Math.cos((t * Math.PI) / 2)
    xs.push(noseStart + (xMax - noseStart) * eased)
  }

  // Cross-section angular profile around the fuselage (22 stations, closed loop)
  const ringPts = 22
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  function sectionShape(x: number) {
    if (x <= noseStart) {
      return { hw: fullHalfW, top: roofH, bot: bellyY, noseLift: 0, crown: 1 }
    }
    const u = Math.max(0, Math.min(1, (x - noseStart) / (xMax - noseStart)))
    if (stock === 'e5') {
      // E5 long flat-beaked needle nose (duckbill drop + sharp lateral taper)
      const hw = fullHalfW * Math.pow(Math.max(0.015, 1 - Math.pow(u, 1.55)), 0.52)
      const top =
        u < 0.35
          ? roofH - 0.52 * Math.pow(u / 0.35, 1.7)
          : 2.14 - 1.56 * Math.pow((u - 0.35) / 0.65, 1.25)
      const bot = bellyY + 0.62 * Math.pow(u, 2.2)
      return { hw, top, bot, noseLift: 0, crown: 1 - 0.45 * u }
    }
    if (stock === 'e7') {
      // E7 sleek One-Motion wedge nose
      const hw = fullHalfW * Math.pow(Math.max(0.02, 1 - Math.pow(u, 1.75)), 0.48)
      const top = roofH - 2.1 * Math.pow(u, 1.38)
      const bot = bellyY + 0.56 * Math.pow(u, 2.1)
      return { hw, top, bot, noseLift: 0, crown: 1 - 0.35 * u }
    }
    // N700S Supreme Dual-Wing duckbill nose with characteristic flared cheek shoulders
    const cheek = 0.08 * Math.sin(u * Math.PI) * (1 - u)
    const hw = fullHalfW * Math.pow(Math.max(0.02, 1 - Math.pow(u, 1.85)), 0.46) + cheek
    const top =
      u < 0.42
        ? roofH - 0.65 * Math.pow(u / 0.42, 1.65)
        : 2.01 - 1.48 * Math.pow((u - 0.42) / 0.58, 1.18)
    const bot = bellyY + 0.5 * Math.pow(u, 2.4)
    return { hw, top, bot, noseLift: 0, crown: 1 - 0.4 * u }
  }

  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]
    const s = sectionShape(x)
    const uCoord = (x - xMin) / (xMax - xMin)
    const midY = (s.top + s.bot) * 0.5
    const halfH = Math.max(0.06, (s.top - s.bot) * 0.5)
    for (let j = 0; j <= ringPts; j++) {
      // v = 0 bottom center -> 0.25 +Z flank -> 0.5 top crown -> 0.75 -Z flank -> 1.0 bottom center
      const v = j / ringPts
      const theta = v * Math.PI * 2 - Math.PI / 2 // -PI/2 bottom, 0 +Z, +PI/2 top, PI -Z
      const cz = Math.cos(theta)
      const sy = Math.sin(theta)
      // Superellipse shaping gives realistic flat sides + rounded Shinkansen roof shoulders
      const exp = sy > 0 ? 0.66 : 0.78
      const z = Math.sign(cz) * Math.pow(Math.abs(cz), exp) * s.hw
      const y = midY + Math.sign(sy) * Math.pow(Math.abs(sy), exp) * halfH
      positions.push(x, y, z)
      uvs.push(uCoord, v)
    }
  }

  const stride = ringPts + 1
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < ringPts; j++) {
      const a = i * stride + j
      const b = (i + 1) * stride + j
      const c = (i + 1) * stride + j + 1
      const d = i * stride + j + 1
      indices.push(a, b, d, b, c, d)
    }
  }

  // Cap the nose tip cleanly at xMax so there's no pinhole
  const tipCenterIdx = positions.length / 3
  const tipShape = sectionShape(xMax)
  positions.push(xMax + 0.04, (tipShape.top + tipShape.bot) * 0.5, 0)
  uvs.push(1, 0.5)
  const lastRingStart = (xs.length - 1) * stride
  for (let j = 0; j < ringPts; j++) {
    indices.push(lastRingStart + j, tipCenterIdx, lastRingStart + j + 1)
  }

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  // Procedural livery + cockpit canopy + passenger windows texture for the sculpted lead car.
  // UV layout: u ∈ [0, 1] along X (0 = rear -12.38, 1 = nose tip +12.38);
  // v ∈ [0, 1] around cross-section (0 = bottom, 0.25 = +Z side, 0.5 = roof crown, 0.75 = -Z side).
  const map = canvas(1024, 512, (c) => {
    const W = 1024
    const H = 512
    // Helper to paint mirrored bands on both flanks (v symmetric around 0.5)
    const mirrorBand = (vFrom: number, vTo: number, fill: string, uFrom = 0, uTo = 1) => {
      c.fillStyle = fill
      const x0 = uFrom * W
      const xw = (uTo - uFrom) * W
      // Note Canvas Y = (1 - v) * H (flipY on CanvasTexture)
      const y1a = (1 - vTo) * H
      const y1b = (1 - vFrom) * H
      c.fillRect(x0, y1a, xw, y1b - y1a)
      const y2a = vFrom * H
      const y2b = vTo * H
      c.fillRect(x0, y2a, xw, y2b - y2a)
    }

    if (stock === 'e5') {
      // Hiun white lower body
      c.fillStyle = '#f2f5f7'
      c.fillRect(0, 0, W, H)
      // Tokiwa emerald green upper fuselage & roof (v ∈ [0.27, 0.73])
      c.fillStyle = '#00805a'
      c.fillRect(0, H * 0.27, W, H * 0.46)
      // Hayate signature pink waist stripe along both sides
      mirrorBand(0.245, 0.278, '#e6007e', 0, 0.96)
      // Dark underbody skirt
      mirrorBand(0.0, 0.11, '#3b454e', 0, 0.94)
    } else if (stock === 'e7') {
      // Ivory-white main fuselage
      c.fillStyle = '#f3f1ea'
      c.fillRect(0, 0, W, H)
      // Deep royal-blue roof & hood crest (v ∈ [0.35, 0.65])
      c.fillStyle = '#1b4f9c'
      c.fillRect(0, H * 0.35, W, H * 0.3)
      // Royal-blue lower sweep & copper accent stripe
      mirrorBand(0.21, 0.245, '#b87333', 0, 0.95)
      mirrorBand(0.248, 0.278, '#1b4f9c', 0, 0.92)
      mirrorBand(0.0, 0.105, '#3a404a', 0, 0.94)
    } else {
      // N700S pure white fuselage
      c.fillStyle = '#f6f8fb'
      c.fillRect(0, 0, W, H)
      // Subtle cool gray roof center strip
      c.fillStyle = '#dfe5ec'
      c.fillRect(0, H * 0.41, W, H * 0.18)
      // Iconic JR Central double blue stripes (thick + thin!) sweeping smoothly down the nose
      mirrorBand(0.215, 0.252, '#0066cc', 0, 0.93)
      mirrorBand(0.185, 0.203, '#0066cc', 0, 0.96)
      mirrorBand(0.0, 0.095, '#d2d8e0', 0, 0.95)
    }

    // Rear vestibule boarding door at u ∈ [0.105, 0.155] (aligns with Car 0 / Car N-1 PSD!)
    mirrorBand(0.11, 0.365, '#1d2630', 0.104, 0.156)
    mirrorBand(0.118, 0.356, stock === 'e5' ? '#d8e3df' : '#e6eaee', 0.108, 0.152)
    mirrorBand(0.255, 0.335, '#2b475a', 0.116, 0.144)

    // Small flush Shinkansen cabin passenger windows on the rear half of the lead car (u ∈ [0.18, 0.48])
    for (let k = 0; k < 6; k++) {
      const u0 = 0.18 + k * 0.049
      mirrorBand(0.272, 0.325, '#192a38', u0, u0 + 0.031)
      mirrorBand(0.278, 0.318, '#3f6375', u0 + 0.004, u0 + 0.027)
    }

    // Streamlined wrap-around dark cockpit windshield centered over the nose crown
    const cockU0 = stock === 'e5' ? 0.56 : 0.64
    const cockU1 = stock === 'e5' ? 0.72 : 0.79
    c.fillStyle = '#0e1722'
    c.beginPath()
    c.roundRect(cockU0 * W, H * 0.37, (cockU1 - cockU0) * W, H * 0.26, 28)
    c.fill()
    const cg = c.createLinearGradient(cockU0 * W, H * 0.38, cockU1 * W, H * 0.62)
    cg.addColorStop(0, '#2a4559')
    cg.addColorStop(0.5, '#5b8299')
    cg.addColorStop(1, '#12212e')
    c.fillStyle = cg
    c.beginPath()
    c.roundRect((cockU0 + 0.015) * W, H * 0.39, (cockU1 - cockU0 - 0.03) * W, H * 0.22, 20)
    c.fill()

    // Flush aerodynamic headlights on upper cheeks
    const hlU = stock === 'e5' ? 0.76 : 0.83
    mirrorBand(0.32, 0.36, '#fff8dc', hlU, hlU + 0.05)

    // Nose coupler panel seam
    c.strokeStyle = 'rgba(20, 28, 36, 0.35)'
    c.lineWidth = 3
    c.strokeRect(W * 0.91, H * 0.42, W * 0.075, H * 0.16)
  })

  const material = new T.MeshStandardMaterial({
    map,
    metalness: stock === 'n700s' ? 0.18 : 0.24,
    roughness: 0.22,
  })
  const built = { geometry, material }
  shinkansenNoseCache.set(stock, built)
  return built
}

export type TokyoCarBinder = (group: T.Group, cars: number) => (frames: T.Matrix4[], slide?: number) => void

export type TokyoCarPool = {
  readonly bind20: TokyoCarBinder
  readonly bind25: TokyoCarBinder
}

export function createTokyoCarPool(gpu: boolean): TokyoCarPool {
  if (!gpu) {
    return {
      bind20: (group, cars) => bindCarsWithLength(group, cars, 20),
      bind25: (group, cars) => bindCarsWithLength(group, cars, 25),
    }
  }
  let slots20 = 32
  let slots25 = 32
  for (const t of tracks) {
    const vars = tokyoVariants.get(t.number) ?? []
    const sum = vars.reduce((acc, v) => acc + v.visualCars * 3, 0)
    if (t.shinkansen) slots25 += sum
    else slots20 += sum
  }
  return {
    bind20: createGpuCarBatches(slots20, 20),
    bind25: createGpuCarBatches(slots25, 25),
  }
}

type VariantRig = {
  readonly key: string
  readonly stock: TokyoStockId
  readonly visualCars: number
  readonly carLength: number
  readonly extent: number
  readonly root: AnimatedGroup
  readonly frames: T.Matrix4[]
  readonly articulate: ReturnType<TokyoCarBinder>
  readonly doorLeaves: readonly { readonly dir: 1 | -1; readonly move: ReturnType<TokyoCarBinder> }[]
  readonly headLamps: readonly { readonly mat?: T.MeshBasicMaterial; readonly end: 1 | -1 }[]
  readonly leafWidth: number
  lastOffset: number
  lastDoors: number
}

function addBogies(b: Batch, x: number, carLength: number, shinkansen: boolean) {
  const bogieOff = shinkansen ? 8.75 : 6.85
  const bodyW = shinkansen ? 2.86 : 2.38
  b.block(x, -0.34, 0, carLength - 6.6, 0.44, bodyW, GRAPHITE)
  for (const s of [-1, 1]) {
    const ax = x + bogieOff * s
    b.block(ax, -0.46, 0, 3.1, 0.38, shinkansen ? 2.35 : 1.92, DARK_STEEL)
    for (const d of [-1, 1]) {
      for (const z of [-1, 1]) {
        b.block(ax + d * 0.96, -0.66, z * (shinkansen ? 0.72 : 0.54), 0.78, 0.78, 0.14, GRAPHITE)
      }
    }
  }
}

function addRoofEquipment(b: Batch, x: number, i: number, cars: number, stock: TokyoStockId, carLength: number) {
  const liv = stockLivery(stock)
  if (liv.shinkansen) {
    // Low-noise aerodynamic roof shrouds & single-arm Shinkansen pantograph on cars 2 & cars-3
    b.block(x, 2.71, 0, carLength - 1.2, 0.14, 2.32, liv.roof, steel)
    if (i === 2 || i === cars - 3) {
      b.block(x, 2.94, 0, 3.6, 0.34, 1.55, liv.body, steel)
      b.pipe(x - 0.65, 2.88, 0, x + 0.55, 3.55, 0, 0.055, DARK_STEEL, steel, true)
      b.pipe(x + 0.55, 3.55, 0, x - 0.1, 4.02, 0, 0.048, DARK_STEEL, steel, true)
      b.block(x - 0.1, 4.04, 0, 0.14, 0.05, 1.28, 0xb8c0c4, steel)
    }
    return
  }

  // Commuter / express roof AC unit(s) + single-arm pantograph on motor cars
  const isDoubleDeck = stock === 'e233-3000' && (i === 3 || i === 4)
  const roofY = isDoubleDeck ? 3.04 : 2.74
  b.block(x, roofY, 0, 4.6, 0.28, 1.65, 0xa8b0b4, steel)
  if (!isDoubleDeck) {
    for (const dx of [-5.8, 5.8]) b.block(x + dx, roofY - 0.04, 0, 2.2, 0.18, 1.35, 0x9aa2a7, steel)
  }
  if (!isDoubleDeck && i > 0 && i < cars - 1 && i % 3 === 1) {
    const px = x + 6.8
    b.pipe(px - 0.6, roofY + 0.06, 0, px + 0.5, roofY + 0.68, 0, 0.048, DARK_STEEL, steel, true)
    b.pipe(px + 0.5, roofY + 0.68, 0, px - 0.15, 3.92, 0, 0.042, DARK_STEEL, steel, true)
    b.block(px - 0.15, 3.94, 0, 0.12, 0.045, 1.18, 0xb8c0c4, steel)
  }
}

function buildVariant(
  parent: T.Group,
  t: TokyoTrack,
  variant: TokyoConsistVariant,
  dest: T.Material,
  bind: TokyoCarBinder,
): VariantRig {
  const { stock, visualCars } = variant
  const carLen = t.carLength
  const liv = stockLivery(stock)
  const extent = (visualCars * carLen) / 2
  const halfW = liv.shinkansen ? 1.68 : 1.45
  const doors = stockDoors(stock)
  const singleDoor = liv.shinkansen || stock === 'e257'
  const halfDoor = singleDoor ? 0.5 : 0.65
  const leafWidth = singleDoor ? halfDoor * 2 : halfDoor

  const root = new AnimatedGroup()
  root.name = `consist-${t.number}-${stock}-${visualCars}`
  root.visible = false
  parent.add(root)

  const body = new Batch(root)
  const leaves: { readonly group: T.Group; readonly dir: 1 | -1; readonly batch: Batch }[] = (
    singleDoor ? ([1] as const) : ([-1, 1] as const)
  ).map((dir) => {
    const group = new T.Group()
    group.name = `door-${dir}`
    root.add(group)
    return { group, dir, batch: new Batch(group) }
  })

  const shinkansenNose = liv.shinkansen ? buildShinkansenNose(stock as 'e5' | 'e7' | 'n700s') : undefined
  const cabMat = !liv.shinkansen ? cabFaceMaterial(stock) : undefined
  const doorMat = doorPanelMaterial(stock)
  const headLamps: { mat?: T.MeshBasicMaterial; end: 1 | -1 }[] = []

  for (let i = 0; i < visualCars; i++) {
    const x = (i + 0.5) * carLen - extent
    const isEnd = i === 0 || i === visualCars - 1
    addBogies(body, x, carLen, liv.shinkansen)

    // Inter-car rubber gangway bellows
    if (i > 0) {
      body.block(x - carLen / 2, 1.18, 0, 0.56, 2.38, liv.shinkansen ? 2.72 : 2.28, GRAPHITE)
    }

    // Shinkansen sculpted lead / tail cars (entire 25 m car is one continuous aerodynamic loft)
    if (shinkansenNose && isEnd) {
      const endSign: 1 | -1 = i === 0 ? -1 : 1
      body.block(x, 0, 0, 1, 1, 1, 0xffffff, shinkansenNose.material, endSign > 0 ? 0 : Math.PI, 0, 0, shinkansenNose.geometry)
      // Glowing nose head/tail indicator lamps using shared glow batch (0 extra draw calls!)
      const lx = x + endSign * (stock === 'e5' ? 7.8 : 9.0)
      const lampCol = endSign === t.direction ? 0xfff4cc : 0xff2824
      for (const s of [-1, 1]) {
        body.block(lx, 1.12, s * 0.72, 0.42, 0.14, 0.24, lampCol, glow)
      }
      continue
    }

    addRoofEquipment(body, x, i, visualCars, stock, carLen)

    const isDoubleDeck = stock === 'e233-3000' && (i === 3 || i === 4)
    const carBodyLen = carLen - 0.34
    const topY = isDoubleDeck ? 2.94 : 2.62

    // Floor deck, roof slab, warm glowing interior ceiling strip & center vestibule seats
    body.block(x, -0.06, 0, carBodyLen, 0.18, halfW * 2, 0x7c8287)
    body.block(x, topY, 0, carBodyLen, 0.18, halfW * 1.92, liv.roof, steel)
    body.block(x, topY - 0.22, 0, carBodyLen - 1.0, 0.08, 0.62, 0xfff3db, glow)
    // End bulkheads
    for (const d of [-1, 1]) {
      body.block(x + d * (carBodyLen / 2 - 0.06), topY * 0.48, 0, 0.1, topY - 0.15, halfW * 1.88, 0xcbd0d2)
    }

    if (isDoubleDeck) {
      // Authentic Tokaido / Ueno-Tokyo Line Double-Deck Green Car (Cars 4 & 5)
      body.block(x, -0.34, 0, 11.4, 0.54, halfW * 1.98, liv.body, steel)
      for (const s of [-1, 1]) {
        const z = halfW * s
        // Upper & lower deck solid fascia strips + Shonan orange/green belt between decks
        body.block(x, 0.02, z, carBodyLen, 0.24, 0.09, liv.body, steel)
        body.block(x, 1.24, z, carBodyLen, 0.44, 0.09, liv.body, steel)
        body.block(x, 1.32, (halfW + 0.05) * s, carBodyLen, 0.15, 0.024, liv.stripe)
        body.block(x, 1.14, (halfW + 0.05) * s, carBodyLen, 0.15, 0.024, liv.accent)
        body.block(x, 2.64, z, carBodyLen, 0.42, 0.09, liv.body, steel)
        // Lower deck panoramic windows (between bogies)
        body.block(x, 0.56, z, 11.0, 0.82, 0.03, PANE, carGlazing)
        // Upper deck panoramic windows
        body.block(x, 2.02, z, 13.6, 0.86, 0.03, PANE, carGlazing)
        // End vestibule door pockets
        for (const dx of [-7.7, 7.7]) {
          body.block(x + dx, 1.05, (halfW - 0.02) * s, 1.2, 2.02, 0.07, liv.body, steel)
          body.block(x + dx, 1.48, (halfW - 0.01) * s, 0.72, 0.78, 0.03, PANE, carGlazing)
        }
        // Green Car clover emblem panel near vestibule + dynamic side LED on upper cantrail
        body.block(x - 6.3, 1.72, (halfW + 0.055) * s, 0.42, 0.42, 0.02, 0x008c45)
        body.block(
          x + 4.4,
          2.62,
          (halfW + 0.058) * s,
          1.38,
          0.29,
          1,
          0xffffff,
          dest,
          s > 0 ? 0 : Math.PI,
          0,
          0,
          tokyoSlotQuad(tokyoCarSignSlot(stock, visualCars, i)),
        )
      }
    } else {
      // Standard single-deck commuter, express, or intermediate Shinkansen car
      const sideSlot = tokyoSlotQuad(tokyoCarSignSlot(stock, visualCars, i))
      for (const s of [-1, 1]) {
        const z = halfW * s
        // Upper cantrail & line header stripe
        body.block(x, 2.34, z, carBodyLen, 0.44, 0.09, liv.body, steel)
        if (!liv.shinkansen) {
          body.block(x, 2.42, (halfW + 0.05) * s, carBodyLen, 0.1, 0.024, liv.stripe)
        } else if (stock === 'e5') {
          body.block(x, 2.18, z, carBodyLen, 0.74, 0.092, liv.roof, steel)
          body.block(x, 0.98, (halfW + 0.052) * s, carBodyLen, 0.18, 0.024, liv.stripe)
        } else if (stock === 'e7') {
          body.block(x, 2.38, z, carBodyLen, 0.46, 0.092, liv.roof, steel)
          body.block(x, 0.76, (halfW + 0.052) * s, carBodyLen, 0.14, 0.024, liv.stripe)
          body.block(x, 0.92, (halfW + 0.052) * s, carBodyLen, 0.12, 0.024, liv.accent)
        } else {
          // N700S iconic double blue stripes
          body.block(x, 0.88, (halfW + 0.052) * s, carBodyLen, 0.22, 0.024, liv.stripe)
          body.block(x, 0.64, (halfW + 0.052) * s, carBodyLen, 0.08, 0.024, liv.stripe)
        }
        // Dynamic full-color side destination LED display
        body.block(
          x + (liv.shinkansen ? 7.4 : 4.4),
          liv.shinkansen ? 2.14 : 2.18,
          (halfW + 0.058) * s,
          liv.shinkansen ? 1.32 : 1.38,
          liv.shinkansen ? 0.28 : 0.29,
          1,
          0xffffff,
          dest,
          s > 0 ? 0 : Math.PI,
          0,
          0,
          sideSlot,
        )

        // Interior longitudinal / transverse seats visible through open doors & glazing
        body.block(x, 0.42, (halfW - 0.36) * s, carBodyLen - 2.4, 0.28, 0.46, liv.seat)

        // Doorways & animated sliding door leaves
        for (const dx of doors) {
          body.block(x + dx, 0.03, (halfW - 0.06) * s, halfDoor * 2, 0.05, 0.18, 0xf2c024)
          body.block(x + dx, 2.08, (halfW + 0.04) * s, halfDoor * 2, 0.05, 0.04, GRAPHITE)
          for (const leaf of leaves) {
            const lx = x + dx + (singleDoor ? 0 : (leaf.dir * halfDoor) / 2)
            if (s === t.side) {
              leaf.batch.wall(lx, 1.04, (halfW - 0.03) * s, leafWidth - 0.015, 2.02, s > 0 ? 0 : Math.PI, doorMat)
            } else {
              // Off-platform side doors batch directly into steel + glazing (0 extra material draw call!)
              const doorCol = stock === 'e235' ? liv.stripe : liv.body
              body.block(lx, 0.56, (halfW - 0.03) * s, leafWidth - 0.02, 1.04, 0.05, doorCol, steel)
              body.block(lx, 1.54, (halfW - 0.03) * s, leafWidth - 0.06, 0.86, 0.026, PANE, carGlazing)
            }
          }
        }

        // Body panels & windows between doorways
        const bounds = [-carBodyLen / 2 - halfDoor, ...doors, carBodyLen / 2 + halfDoor]
        for (let j = 1; j < bounds.length; j++) {
          const w = bounds[j] - bounds[j - 1] - 2 * halfDoor
          if (w < 0.25) continue
          const cx = x + (bounds[j] + bounds[j - 1]) / 2
          // Lower body side panel
          body.block(cx, 0.48, z, w, 0.94, 0.09, liv.body, steel)
          if (!liv.shinkansen) {
            if (stock === 'e233-3000') {
              body.block(cx, 0.78, (halfW + 0.05) * s, w, 0.15, 0.024, liv.stripe)
              body.block(cx, 0.61, (halfW + 0.05) * s, w, 0.15, 0.024, liv.accent)
            } else if (stock !== 'e235') {
              body.block(cx, 0.72, (halfW + 0.05) * s, w, 0.22, 0.024, liv.stripe)
            }
          }
          // Window belt (Shinkansen: row of compact rounded oval/rect windows; commuter: wide bay)
          if (liv.shinkansen) {
            const winCount = Math.max(1, Math.floor((w - 0.6) / 1.12))
            const step = (w - 0.4) / winCount
            // Solid wall around Shinkansen small windows
            body.block(cx, 1.46, z, w, 1.04, 0.088, stock === 'e5' ? liv.roof : liv.body, steel)
            for (let k = 0; k < winCount; k++) {
              const wx = cx + (k - (winCount - 1) / 2) * step
              body.block(wx, 1.44, (halfW + 0.025) * s, 0.68, 0.56, 0.04, PANE, carGlazing)
            }
          } else {
            const winW = Math.max(0.2, w - 0.42)
            body.block(cx, 1.48, z, winW, 1.0, 0.028, PANE, carGlazing)
            for (const d of [-1, 1]) {
              body.block(cx + d * ((w - 0.21) / 2), 1.48, z, 0.22, 1.04, 0.09, liv.body, steel)
            }
            for (const hy of [0.96, 1.98]) {
              body.block(cx, hy, z, winW + 0.04, 0.055, 0.1, GRAPHITE)
            }
          }
        }
      }
    }

    // Conventional cab face & switchable headlights/taillights on cars 0 and cars-1
    if (cabMat && isEnd) {
      const endSign: 1 | -1 = i === 0 ? -1 : 1
      const fx = x + endSign * (carBodyLen / 2 + 0.02)
      body.wall(fx, 1.24, 0, halfW * 1.98, 2.52, (endSign * Math.PI) / 2, cabMat)
      // Dynamic front cab full-color LED display cleanly mounted in the upper bezel
      body.block(
        fx + endSign * 0.022,
        2.06,
        0,
        stock === 'e235' ? 1.48 : 1.62,
        0.26,
        1,
        0xffffff,
        dest,
        (endSign * Math.PI) / 2,
        0,
        0,
        tokyoSlotQuad(0),
      )
      // Lower skirt & coupler
      body.block(fx - endSign * 0.2, -0.32, 0, 0.48, 0.52, halfW * 1.72, liv.skirt, steel)
      body.block(fx + endSign * 0.14, -0.26, 0, 0.34, 0.18, 0.38, GRAPHITE, steel)
      // Glowing headlight / taillight lenses using shared glow batch (0 extra draw calls!)
      const lampColor = endSign === t.direction ? 0xfff4cc : 0xff2824
      for (const s of [-1, 1]) {
        body.block(
          fx + endSign * 0.04,
          stock === 'e235' ? 2.28 : 0.36,
          s * 0.94,
          0.06,
          0.14,
          0.26,
          lampColor,
          glow,
        )
      }
    }
  }

  body.finish()
  for (const m of root.children) {
    if (m instanceof T.Mesh) m.castShadow = false
  }
  const articulate = bind(root, visualCars)
  const doorLeaves = leaves.map((l) => {
    l.batch.finish()
    for (const m of l.group.children) m.castShadow = false
    return { dir: l.dir, move: bind(l.group, visualCars) }
  })
  const frames = Array.from({ length: visualCars }, () => new T.Matrix4())

  return {
    key: variant.key,
    stock,
    visualCars,
    carLength: carLen,
    extent,
    root,
    frames,
    articulate,
    doorLeaves,
    headLamps,
    leafWidth,
    lastOffset: NaN,
    lastDoors: NaN,
  }
}

export function buildTrainActor(parent: T.Group, t: TokyoTrack, pool: TokyoCarPool) {
  const train = new T.Group()
  train.name = `train-${t.number}`
  parent.add(train)

  const bind = t.shinkansen ? pool.bind25 : pool.bind20
  const dest = tokyoDestinationLed()
  const specs = tokyoVariants.get(t.number) ?? []
  const specMap = new Map(specs.map((s) => [s.key, s]))
  const rigs = new Map<string, VariantRig>()

  const getRig = (key: string): VariantRig => {
    let rig = rigs.get(key)
    if (!rig) {
      const spec = specMap.get(key) ?? specs[0]
      rig = buildVariant(train, t, spec, dest.material, bind)
      rigs.set(key, rig)
    }
    return rig
  }

  // Eagerly construct the primary consist so shader warm-up compiles every stock once at boot.
  let current: VariantRig | undefined = specs.length ? getRig(specs[0].key) : undefined

  return (state: TokyoTrainState, headEnd: 1 | -1, along: number, lateral: number) => {
    const trip = state.activeTrip
    const key = `${trip.stock}:${trip.visualCars}`
    const rig = getRig(key)
    if (current !== rig) {
      if (current) current.root.visible = false
      current = rig
      rig.lastOffset = NaN
      rig.lastDoors = NaN
    }

    const opacity = consistOpacity(t, state.offset, rig.visualCars) * state.fade
    const visible =
      state.phase !== 'away' &&
      opacity > 0.02 &&
      lateral < 35 &&
      Math.abs(along - state.offset) < rig.extent + 220

    train.visible = visible
    rig.root.visible = visible
    if (!visible) return

    dest.update(trip)

    if (state.offset !== rig.lastOffset) {
      const mid = trackAt(t, state.offset)
      train.position.set(mid.x, 0, mid.z)
      for (let i = 0; i < rig.visualCars; i++) {
        const localAlong = (i + 0.5) * rig.carLength - rig.extent
        const p = trackAt(t, localAlong + state.offset)
        rig.frames[i].makeRotationY(p.yaw).setPosition(p.x - mid.x, 0, p.z - mid.z)
      }
      rig.articulate(rig.frames)
    }

    if (state.offset !== rig.lastOffset || state.doors !== rig.lastDoors) {
      for (const leaf of rig.doorLeaves) {
        leaf.move(rig.frames, leaf.dir * state.doors * rig.leafWidth)
      }
      rig.lastOffset = state.offset
      rig.lastDoors = state.doors
    }

    for (const lamp of rig.headLamps) {
      lamp.mat?.color.setHex(lamp.end === headEnd ? 0xfff4cc : 0xff2824)
    }
  }
}
