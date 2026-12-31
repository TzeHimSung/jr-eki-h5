import * as T from 'three'
import { motionSource } from '../../../core/objectMotion.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { AnimatedGroup, Batch, canvas, cube, glass, glow, label, onResetArt, random, steel } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import {
  bogieOffset,
  carAt,
  trainCentre,
  carLength,
  consistOpacity,
  isExpressStock,
  jrVariants,
  stockDoors,
  trackAt,
  variantCarDoors,
  variantCarNumber,
  type ConsistVariant,
  type ScheduledTrip,
  type StockId,
  type Track,
  type TrainState,
} from './rail.ts'
import { bindCars } from './railMotion.ts'
import { cab, cabLights, cabShape } from './railCabs.ts'
import { benchEnd, doorHeader, hangingCards } from './railInteriors.ts'
import { carRoof, ceramicInsulatorGeo, roofEquipment, warmRoofMaterials } from './railRoofs.ts'
import { carSignSlot, paintTrainSignSlot, resolveTrainSigns } from './trainSigns.ts'

const graphite = 0x19222c
const alloy = 0xc3cacc
const pane = 0x78acb1
const inside = new T.MeshStandardMaterial({ roughness: 0.74, emissive: 0x332a21 })
const upholstery = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0x130e0c })
const glazing = glass.clone()
glazing.forceSinglePass = true
const wheel = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const strap = new T.TorusGeometry(0.061, 0.011, 4, 8)

// A single vertex-coloured mesh per seated pose, instanced only in nearby cars.
function passenger(coat: number, longHair: boolean) {
  const parts: T.BufferGeometry[] = []
  const skin = longHair ? 0xf3c29f : 0xcd9675
  const hair = longHair ? 0x352932 : 0x221e22
  function part(x: number, y: number, z: number, w: number, h: number, d: number, c: number, angle = 0) {
    const face = y > 1 && w >= 0.19
    const g = new T.SphereGeometry(0.5, face ? 7 : 5, face ? 5 : 3)
      .scale(w, h, d)
      .rotateX(angle)
      .translate(x, y, z)
    const col = new T.Color(c)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) col.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(g)
  }
  part(0, 0.76, 0, 0.43, 0.69, 0.31, coat, 0.11)
  part(0, 1.08, 0.043, 0.135, 0.19, 0.13, skin)
  part(0, 1.204, 0.078, 0.201, 0.263, 0.227, skin, 0.34)
  part(0, 1.263, 0.058, 0.236, 0.206, 0.257, hair, 0.35)
  if (longHair) part(0, 1.136, -0.007, 0.248, 0.374, 0.159, hair, 0.22)
  for (const d of [-1, 1]) {
    part(d * 0.036, 1.191, 0.184, 0.032, 0.011, 0.007, hair)
    part(d * 0.188, 0.886, 0.06, 0.139, 0.364, 0.154, coat, -0.25)
    part(d * 0.134, 0.77, 0.189, 0.114, 0.129, 0.292, coat, -0.32)
    part(d * 0.071, 0.826, 0.298, 0.094, 0.116, 0.075, skin)
    part(d * 0.108, 0.532, 0.183, 0.165, 0.17, 0.578, 0x343848)
    part(d * 0.104, 0.305, 0.392, 0.137, 0.526, 0.138, 0x343848, 0.06)
    part(d * 0.104, 0.092, 0.459, 0.13, 0.117, 0.266, hair)
  }
  part(0, 0.877, 0.315, 0.12, 0.166, 0.021, graphite, 0.33)
  return mergeGeometries(parts)!
}

const riders = [passenger(0x988377, true), passenger(0x29354a, false), passenger(0xa9b4b9, false)]

// Authentic JR West Osaka Station rolling-stock liveries [body, main stripe, secondary trim].
export function stockLivery(stock: StockId): readonly [number, number, number] {
  switch (stock) {
    case '281':
      return [0xf7f8ff, 0x405bb7, 0xd4a437]
    case '683':
      return [0xe6ebef, 0x2851a6, 0x1c2734]
    case '287-red':
      return [0xe6ebef, 0x942a44, 0xb0b6bc]
    case '287-ocean':
      return [0xe6ebef, 0x008b9e, 0xb0b6bc]
    case '289-blue':
      return [0xe6ebef, 0x2851a6, 0x942a44]
    case 'hot7000':
      return [0xc6cdd1, 0x18579c, 0xda546d]
    case 'kiha189':
      return [0xc5cacd, 0x9e253b, 0x3b444c]
    case 'hc85':
      return [0xeef2f5, 0xf37021, 0x262c33]
    case '285':
      return [0xe6d4b3, 0xa83834, 0xd9a845]
    case '221':
      return [0xece7dc, 0x957969, 0x386dc8]
    case '225-main':
      return [alloy, 0x7e6650, 0x2862a4]
    case '223-6000':
      return [alloy, 0x7e6650, 0xee7e27]
    case '225-loop':
      return [alloy, 0x1668b3, 0xe8f0f6]
    case '321':
      return [alloy, 0x263854, 0xee7e27]
    case '323':
      return [alloy, 0xf3742a, 0x423b40]
  }
}

const stainless = new Set<StockId>(['321', '323', '225-main', '225-loop', '223-6000', 'hot7000', 'kiha189', 'hc85'])
const brushedFinish = { roughness: 0.295, metalness: 0.68, anisotropy: 0.46 }
const brushed = new T.MeshPhysicalMaterial({ name: 'Brushed carbody', ...brushedFinish })
function panelFinish(stock: StockId) {
  return stainless.has(stock) ? brushedFinish : { roughness: 0.36, metalness: 0.38, anisotropy: 0 }
}
const doorCache = new Map<StockId, T.MeshStandardMaterial>()
type CabFace = ReturnType<typeof cabShape> & { material: T.MeshStandardMaterial }
const cabCache = new Map<StockId, CabFace & { coupled?: CabFace }>()
onResetArt(() => {
  for (const m of doorCache.values()) {
    m.map?.dispose()
    m.dispose()
  }
  doorCache.clear()
  for (const c of cabCache.values()) {
    for (const shape of c.coupled ? [c, c.coupled] : [c]) {
      shape.shell.dispose()
      shape.glass?.dispose()
      shape.wings?.panel.dispose()
      shape.wings?.lip.dispose()
    }
    c.material.map?.dispose()
    c.material.dispose()
  }
  cabCache.clear()
})

function doorMaterial(stock: StockId) {
  const cached = doorCache.get(stock)
  if (cached) return cached
  const [metal, stripe, trim] = stockLivery(stock).map((c) => '#' + new T.Color(c).getHexString())
  const map = canvas(256, 768, (c) => {
    c.fillStyle = metal
    c.fillRect(0, 0, 256, 768)
    c.fillStyle = stripe
    c.fillRect(0, 518, 256, 77)
    c.fillStyle = trim
    c.fillRect(0, 602, 256, 18)
    c.fillStyle = '#d8ae35'
    c.fillRect(0, 747, 256, 14)
    c.fillStyle = '#ccd0cb'
    for (const x of [11, 230]) c.fillRect(x, 22, 12, 715)
    c.fillStyle = '#1a242e'
    c.fillRect(19, 22, 218, 43)
    label(c, '引き込まれに注意', 128, 42, 20, '#f4eeda', 700, 'center', 202)
    c.fillStyle = '#222c34'
    c.lineWidth = 10
    c.strokeStyle = '#18202a'
    c.strokeRect(0, 0, 256, 768)
    c.beginPath()
    c.roundRect(26, 86, 204, 349, 36)
    c.fill()
    c.beginPath()
    c.roundRect(35, 94, 186, 332, 31)
    c.clip()
    c.clearRect(0, 0, 256, 768)
    c.fillStyle = '#ffce59'
    c.fillRect(44, 361, 168, 40)
    label(c, 'ドアにご注意', 128, 382, 20, '#362523', 700, 'center')
  })
  const material = new T.MeshPhysicalMaterial({
    map,
    ...panelFinish(stock),
    alphaTest: 0.5,
    side: T.DoubleSide,
  })
  doorCache.set(stock, material)
  return material
}

const SLOT_W = 640
const SLOT_H = 140
const ATLAS_H = SLOT_H * 4
const SLOT_PAD = 2

// Four UV-cropped plane geometries share one dynamic 640×560 CanvasTexture per track,
// letting split consists (e.g. Cars 1-4 Kanku vs Cars 5-8 Kishuji) and front/rear cabs
// display distinct signs with zero extra textures or GPU pose-palette overhead.
const slotQuads = ([0, 1, 2, 3] as const).map((slot) => {
  const g = new T.PlaneGeometry()
  const uv = g.attributes.uv as T.BufferAttribute
  const u0 = SLOT_PAD / SLOT_W
  const u1 = (SLOT_W - SLOT_PAD) / SLOT_W
  const vTop = 1 - (slot * SLOT_H + SLOT_PAD) / ATLAS_H
  const vBot = 1 - ((slot + 1) * SLOT_H - SLOT_PAD) / ATLAS_H
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) > 0.5 ? u1 : u0, uv.getY(i) > 0.5 ? vTop : vBot)
  }
  uv.needsUpdate = true
  return g
})

function slotQuad(slot: 0 | 1 | 2 | 3) {
  return slotQuads[slot]
}

// One 4-slot dynamic LED/rollsign atlas per track, updated only when the active
// real trip changes so split consists, seat classes and cabs match the arriving train.
function destinationLed() {
  const map = canvas(SLOT_W, ATLAS_H, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.75
  let lastId = ''
  function update(trip: ScheduledTrip) {
    if (trip.id === lastId) return
    lastId = trip.id
    const plan = resolveTrainSigns(trip)
    const express = isExpressStock(trip.stock)
    c.clearRect(0, 0, SLOT_W, ATLAS_H)
    paintTrainSignSlot(c, 0, 0, SLOT_W, SLOT_H, plan.slot0, false)
    paintTrainSignSlot(c, 0, SLOT_H, SLOT_W, SLOT_H, plan.slot1, false)
    // On 281 Haruka, slot2 serves the Car 1 Green Car side display (281 omits the top cab banner).
    paintTrainSignSlot(c, 0, SLOT_H * 2, SLOT_W, SLOT_H, plan.slot2, express && trip.stock !== '281')
    paintTrainSignSlot(c, 0, SLOT_H * 3, SLOT_W, SLOT_H, plan.slot3, express)
    map.needsUpdate = true
  }
  return { material, update }
}

function cabFace(stock: StockId): CabFace & { coupled?: CabFace } {
  const cached = cabCache.get(stock)
  if (cached) return cached
  const express = isExpressStock(stock)
  const shape = cabShape(stock)
  const [paint, stripe, trim] = stockLivery(stock).map((c) => '#' + new T.Color(c).getHexString())
  const map = canvas(768, 672, (c) => {
    c.fillStyle = express || stock === '221' ? paint : '#17212a'
    c.fillRect(0, 0, 768, 672)
    if (!shape.glass) {
      c.fillStyle = stripe
      c.fillRect(0, 480, 768, 53)
      c.fillStyle = trim
      c.fillRect(0, 540, 768, 12)
      c.fillStyle = '#0a121b'
      c.beginPath()
      c.roundRect(29, 19, 710, 431, express ? 121 : 61)
      c.fill()
      const reflection = c.createLinearGradient(80, 102, 165, 400)
      reflection.addColorStop(0, '#243545')
      reflection.addColorStop(0.46, '#587581')
      reflection.addColorStop(0.49, '#405761')
      reflection.addColorStop(0.76, '#253441')
      reflection.addColorStop(1, '#122634')
      c.fillStyle = reflection
      c.beginPath()
      c.roundRect(44, 149, 680, 262, express ? 55 : 23)
      c.fill()
    }
    if (shape.glass) {
      const airport = stock === '281'
      // Dark wraparound aperture behind the separately reflective canopy.
      c.fillStyle = '#101c2a'
      c.beginPath()
      c.roundRect(9, 20, 750, airport ? 307 : 392, 71)
      c.fill()
      if (airport) {
        c.strokeStyle = '#8895a7'
        c.lineWidth = 3
        c.strokeRect(286, 335, 196, 330)
      } else {
        c.fillStyle = '#123963'
        c.beginPath()
        c.moveTo(0, 215)
        c.lineTo(144, 402)
        c.lineTo(624, 402)
        c.lineTo(768, 215)
        c.lineTo(768, 547)
        c.lineTo(0, 547)
        c.fill()
      }
      const sweep = (y: number, w: number, lift: number, ink: string) => {
        c.lineWidth = w
        c.strokeStyle = ink
        c.beginPath()
        c.moveTo(0, y)
        c.bezierCurveTo(158, y, 208, y - lift, 384, y - lift)
        c.bezierCurveTo(560, y - lift, 610, y, 768, y)
        c.stroke()
      }
      sweep(506, 53, airport ? 57 : 37, stripe)
      sweep(546, 11, airport ? 57 : 37, trim)
      label(c, airport ? 'HARUKA' : 'SUPER HAKUTO', 384, airport ? 449 : 469, 26, '#ffffff', 700, 'center')
    } else if (stock === 'hc85') {
      // JR Central HC85 series: white/black wraparound gangway cab + JR Central Orange stripe & HYBRID badge.
      c.fillStyle = '#151c24'
      c.fillRect(298, 150, 172, 304)
      c.strokeStyle = '#aeb6bf'
      c.lineWidth = 4
      c.strokeRect(300, 152, 168, 300)
      c.fillStyle = '#2d3743'
      c.fillRect(381, 154, 6, 296)
      label(c, 'HC85  HYBRID', 384, 506, 28, '#ffffff', 780, 'center')
    } else if (express) {
      c.fillStyle = paint
      c.fillRect(293, 157, 182, 304)
      c.fillStyle = '#273241'
      c.fillRect(318, 181, 132, 137)
      c.fillRect(380, 161, 8, 501)
    } else {
      c.fillStyle = '#172029'
      for (const x of [278, 476]) c.fillRect(x, 133, 16, 296)
      if (stock === '323') {
        c.fillStyle = stripe
        c.fillRect(0, 0, 768, 27)
        c.fillRect(0, 27, 28, 326)
        c.fillRect(740, 27, 28, 326)
      } else if (stock === '223-6000') {
        // 223/225-6000 double orange identification bars on the cab front.
        c.fillStyle = trim
        for (const y of [434, 453]) c.fillRect(58, y, 652, 11)
      }
    }
    for (const x of [80, 543]) {
      c.fillStyle = '#0f1922'
      c.beginPath()
      c.roundRect(x, 541, 145, 85, 24)
      c.fill()
    }
  })
  const material = new T.MeshPhysicalMaterial({ map, ...panelFinish(stock), roughness: shape.glass ? 0.245 : 0.28 })
  const built = { ...shape, material }
  cabCache.set(stock, built)
  return built
}

// Each half belongs to its own coach, so the joint can flex on the Umekita arc.
function gangway(b: Batch, near: Batch, x: number, d: number, coupled: boolean) {
  const { matteRubber } = jrPbr()
  const boundary = x + d * carLength / 2
  const length = coupled ? 0.87 : 0.235
  const width = coupled ? 0.99 : 2.18
  const height = coupled ? 2.04 : 2.38
  b.block(boundary - d * length / 2, height / 2, 0, length + 0.045, height, width, 0x979ea6, matteRubber)
  for (let i = 0; i < 4; i++) {
    const X = boundary - d * length * (i + 0.5) / 4
    near.block(X, height / 2, 0, length * 0.11, height + 0.077, width + 0.1, 0xffffff, matteRubber)
  }
  const reach = coupled ? 0.456 : 0.245
  for (const s of [-1, 1]) {
    near.block(boundary - d * reach / 2, 1.118, s * 1.353, reach + 0.026, 1.91, 0.057,
      0xdddfe4, matteRubber, s * d * 0.13)
    near.block(boundary - d * reach, 1.118, s * (1.353 + reach * 0.065), 0.047, 1.953, 0.073, 0x67737a, steel)
  }
}

const coil = new T.TubeGeometry(new T.CatmullRomCurve3(
  Array.from({ length: 33 }, (_, i) => {
    const phase = i * Math.PI / 4
    return new T.Vector3(0.083 * Math.cos(phase), i * 0.0055, 0.083 * Math.sin(phase))
  }),
), 32, 0.015, 4)
const bellows = new T.LatheGeometry(
  [[0.149, 0], [0.207, 0.04], [0.215, 0.079], [0.183, 0.118], [0.217, 0.153], [0.21, 0.19], [0.16, 0.23]]
    .map(([r, y]) => new T.Vector2(r, y)), 12,
)

function chassis(b: Batch, detail: Batch, x: number) {
  const { matteRubber, paintedSteel } = jrPbr()
  b.block(x, -0.318, 0, 12.26, 0.482, 2.38, graphite, paintedSteel)
  for (const s of [-1, 1]) {
    const axle = x + bogieOffset * s
    b.block(axle, -0.424, 0, 3.22, 0.408, 1.95, 0x2e3941, paintedSteel)
    for (const d of [-1, 1]) {
      const X = axle + d * 0.99
      detail.block(X, -0.66, 0, 0.18, 2.07, 0.18, 0x60636b, steel, 0, Math.PI / 2, 0, wheel)
      for (const z of [-1, 1]) {
        detail.block(X, -0.66, z * 0.562, 0.83, 0.13, 0.83, graphite, steel, 0, Math.PI / 2, 0, wheel)
        detail.block(X, -0.66, z * 0.656, 0.64, 0.046, 0.64, 0xb1aea7, steel, 0, Math.PI / 2, 0, wheel)
        detail.block(X, -0.66, z * 0.684, 0.38, 0.03, 0.38, 0x464a4d, steel, 0, Math.PI / 2, 0, wheel)
        detail.block(X + d * 0.265, -0.68, z * 0.671, 0.116, 0.212, 0.124, 0x4a4d50, paintedSteel)
        detail.block(X, -0.66, z * 0.933, 0.385, 0.33, 0.285, 0x384047, paintedSteel)
        detail.block(X, -0.66, z * 1.092, 0.215, 0.028, 0.215, 0x67717b, steel, 0, Math.PI / 2, 0, wheel)
        detail.block(X, -0.66, z * 1.116, 0.113, 0.033, 0.113, 0x303e49, steel, 0, Math.PI / 2, 0, wheel)
        detail.block(X, -0.477, z * 1.074, 0.411, 0.071, 0.253, 0x47545e, paintedSteel)
        detail.block(X, -0.428, z * 1.098, 1, 1, 1, 0x80898c, steel, 0, 0, 0, coil)
        detail.block(X, -0.212, z * 1.098, 0.247, 0.059, 0.247, 0x4e5a61, steel, 0, 0, 0, wheel)
      }
      detail.block(x + d * 2.71, -0.39, s * 1.14, 4.31, 0.476, 0.21, 0x454946, paintedSteel)
      for (let j = 0; j < 5; j++)
        detail.block(x + d * 2.71, -0.26 - j * 0.064, s * 1.251, 3.57, 0.02, 0.027, graphite, paintedSteel)
    }
    for (const z of [-1, 1]) {
      detail.block(axle, -0.48, z * 1.012, 2.06, 0.13, 0.1, 0x454f52, paintedSteel)
      detail.block(axle, -0.427, z * 1.063, 1, 1, 1, 0xffffff, matteRubber, 0, 0, 0, bellows)
      for (const y of [-0.437, -0.199]) {
        detail.block(axle, y, z * 1.063, 0.448, 0.035, 0.448, 0x64717b, steel, 0, 0, 0, wheel)
      }
      const Z = z * 1.307
      detail.pipe(axle - 0.64, -0.39, Z, axle + 0.183, -0.39, Z, 0.084, 0x4c5960, steel)
      detail.pipe(axle + 0.183, -0.39, Z, axle + 0.65, -0.39, Z, 0.045, 0xc2cbd1, steel)
      for (const dx of [-0.65, 0.65]) {
        detail.block(axle + dx, -0.358, z * 1.165, 0.102, 0.195, 0.371, 0x61686c, paintedSteel)
      }
    }
  }
}

function saloon(
  b: Batch, t: Track, stock: StockId, x: number, width: number, s: number, wallEnd: number, rand: () => number,
) {
  const bench = stock === '323' || stock === '321'
  const priority = bench && wallEnd !== 0
  const color =
    stock === '323'
      ? 0x7b483b
      : stock === '281'
        ? 0x657296
        : stock === '287-red'
          ? 0x6e3142
          : stock === 'hc85'
            ? 0xc85d22
            : 0x345d6c
  const n = Math.floor((width - 0.42) / (bench ? 0.51 : 1.06))
  if (n < 1) return
  b.block(x, 1.879, 0.99 * s, width - 0.32, 0.04, 0.45, 0xc8c4bc, steel)
  b.block(x, 1.991, 0.655 * s, width, 0.037, 0.037, alloy, steel)
  for (const d of [-1, 1]) {
    if (bench && d !== wallEnd) benchEnd(b, x + d * (n * 0.255 + 0.058), s, priority, brushed)
    else b.block(x + d * (width / 2 - 0.155), 1.026, 0.73 * s, 0.039, 1.97, 0.039, alloy, steel)
  }
  if (bench) {
    b.block(x, 0.355, s * 1.023, n * 0.51, 0.187, 0.55, color, inside)
    b.block(x, 0.664, s * 1.263, n * 0.51, 0.52, 0.11, color, inside, 0, s * 0.12)
  }
  for (let i = 0; i < n; i++) {
    const X = x + (i - (n - 1) / 2) * (bench ? 0.51 : 1.06)
    if (bench) {
      const tint = priority ? 0xff932d : 0xf9f1e2
      b.block(X, 1.905, 0.655 * s, 0.029, 0.17, 0.02, tint, inside)
      b.block(X, 1.762, 0.655 * s, 1, 1, 1, tint, inside, 0, 0, 0, strap)
    } else {
      b.block(X, 0.358, s * 0.852, 0.49, 0.19, 0.96, color, inside)
      b.block(
        X - t.direction * 0.234,
        0.804,
        s * 0.852,
        0.12,
        0.91,
        0.96,
        color,
        inside,
        0,
        0,
        t.direction * 0.12,
      )
      b.block(X - t.direction * 0.24, 1.172, s * 0.852, 0.152, 0.2, 0.89, 0xf4eee1, inside)
    }
    for (const z of bench ? [1.068] : [0.619, 1.091]) {
      if (rand() < 0.32) continue
      const yaw = bench ? (s > 0 ? Math.PI : 0) : (t.direction * Math.PI) / 2
      const rider = riders[Math.floor(rand() * riders.length)]
      b.block(X, 0, z * s, 1, 0.95 + rand() * 0.11, 1, 0xffffff, upholstery, yaw, 0, 0, rider)
    }
  }
}

// A single instanced silhouette carries the same rigid car frames out of the
// district without uploading full passenger and door meshes in the distance.
function distantCars(parent: T.Group, t: Track, stock: StockId, cars: number, bind: typeof bindCars) {
  const group = new T.Group()
  parent.add(group)
  const m = new T.MeshBasicMaterial({ transparent: true })
  const [paint, stripe] = stockLivery(stock)
  const b = new Batch(group)
  for (let i = 0; i < cars; i++) {
    const x = (i - (cars - 1) / 2) * carLength
    b.block(x, 1.25, 0, 19.68, 2.63, 2.83, paint, m)
    b.block(x, 2.72, 0, 19.42, 0.31, 2.42, 0x939c9e, m)
    b.block(x, -0.386, 0, 18.12, 0.643, 2.27, graphite, m)
    b.block(x, 0.617, 0, 19.69, 0.23, 2.901, stripe, m)
    for (let j = 0; j < 10; j++)
      b.block(x + (j - 4.5) * 1.877, 1.38, 0, 1.636, 0.983, 2.872, j % 3 ? 0x63868b : 0x92abb0, m)
    if (i === 0 || i === cars - 1) {
      const end = i ? 1 : -1
      b.block(x + end * 9.85, 1.54, 0, 0.14, 1.566, 2.56, graphite, m)
      for (const z of [-0.865, 0.865])
        b.block(x + end * 9.91, 0.46, z, 0.075, 0.154, 0.307, end === t.direction ? 0xfffada : 0xff3a2b, m)
    }
  }
  b.finish()
  const pose = bind(group, cars)
  const mesh = group.children[0] as T.InstancedMesh<T.BufferGeometry, T.MeshBasicMaterial>
  return { group, pose, material: mesh.material }
}

// Pack small fittings at the end of existing draws before binding the car
// poses. Both rigs pose the full buffer; changing range only changes its count.
function exteriorDetail(body: T.Group) {
  const { matteRubber } = jrPbr()
  const fittings: { mesh: T.InstancedMesh; full: number; mid: number }[] = []
  const matrix = new T.Matrix4(), size = new T.Vector3(), color = new T.Color()
  for (const mesh of body.children) {
    if (!(mesh instanceof T.InstancedMesh) || !mesh.instanceColor) continue
    let mid = mesh.count
    if (mesh.geometry === ceramicInsulatorGeo) mid = 0
    else if (mesh.geometry === cube && (mesh.material === steel || mesh.material === matteRubber)) {
      // Roof feet, clips and coupler fittings only. Never trim the lights,
      // glazing, cab meshes or painted stripes by their apparent thickness.
      for (let i = mesh.count - 1; i >= 0; i--) {
        mesh.getMatrixAt(i, matrix)
        size.setFromMatrixScale(matrix)
        if (Math.max(size.x, size.y, size.z) > 0.2) continue
        mid--
        if (i === mid) continue
        mesh.getColorAt(i, color)
        mesh.instanceMatrix.copyAt(i, mesh.instanceMatrix, mid)
        mesh.instanceColor.copyAt(i, mesh.instanceColor, mid)
        mesh.setMatrixAt(mid, matrix)
        mesh.setColorAt(mid, color)
      }
    }
    if (mid < mesh.count) fittings.push({ mesh, full: mesh.count, mid })
  }
  let detailed = true
  return (show: boolean) => {
    if (show === detailed) return
    detailed = show
    for (const { mesh, full, mid } of fittings) {
      mesh.count = detailed ? full : mid
      mesh.visible = mesh.count > 0
    }
  }
}

type VariantRig = {
  readonly key: string
  readonly stock: StockId
  readonly cars: number
  readonly extent: number
  readonly root: AnimatedGroup
  readonly full: T.Group
  readonly far?: ReturnType<typeof distantCars>
  readonly shell: T.Object3D[]
  readonly setExteriorDetail: (detailed: boolean) => void
  readonly details: { x: number; group: T.Group }[]
  readonly frames: T.Matrix4[]
  readonly articulate: ReturnType<typeof bindCars>
  readonly panelsAt: { dir: number; move: ReturnType<typeof bindCars> }[]
  readonly setLights: (direction: number) => void
  readonly leafWidth: number
  readonly single: boolean
  readonly half: number
  readonly doorOffsets: readonly (readonly number[])[]
  lastOffset: number
  lastDoors: number
}

function buildVariant(
  train: T.Group,
  t: Track,
  variant: ConsistVariant,
  dest: T.Material,
  bind: typeof bindCars,
  seedOffset: number,
): VariantRig {
  const { stock, cars } = variant
  const root = new AnimatedGroup()
  root.name = `consist-${t.number}-${stock}-${cars}`
  root.visible = false
  train.add(root)
  const full = new AnimatedGroup()
  root.add(full)
  const far = t.y > 0 ? distantCars(root, t, stock, cars, bind) : undefined
  const body = new Batch(full)
  const lights = cabLights(body)
  const face = cabFace(stock)
  const roof = roofEquipment(stock, cars, t.number)
  if (roof.split && face.wings) face.coupled ??= { ...cabShape(stock, true), material: face.material }
  const single = stockDoors(stock).length === 2
  const leaves = (single ? [1] : [-1, 1]).map((dir) => {
    const group = new T.Group()
    group.name = 'door-' + dir
    full.add(group)
    return { group, dir, batch: new Batch(group) }
  })
  const panels = doorMaterial(stock)
  const livery = stockLivery(stock)
  const [paint, stripe, trim] = livery
  const { paintedSteel, matteRubber } = jrPbr()
  const panel = stainless.has(stock) ? brushed : paintedSteel
  const { side } = t
  const rand = random(321 + t.number * 31 + seedOffset)
  const half = single ? 0.516 : 0.659
  const leafWidth = single ? 2 * half : half
  const details: { x: number; group: T.Group }[] = []
  const extent = (cars * carLength) / 2
  for (let i = 0; i < cars; i++) {
    const x = (i + 0.5) * carLength - extent
    const doors = variantCarDoors(t, stock, cars, i)
    const group = new AnimatedGroup(),
      local = new T.Group()
    const number = variantCarNumber(t, stock, cars, i)
    group.name = 'car-' + t.number + '-' + number
    local.position.x = -x
    group.add(local)
    group.matrixAutoUpdate = false
    full.add(group)
    details.push({ x, group })
    const near = new Batch(local)
    chassis(body, near, x)
    hangingCards(near, x)
    const outer = i === 0 || i === cars - 1
    const nose = i === 0 || i === roof.split ? -1 : i === cars - 1 || i + 1 === roof.split ? 1 : 0
    const profile = outer ? face : nose ? face.coupled : undefined
    const end = profile ? nose : 0
    const cut = profile ? 9.79 - profile.start : 0
    const mid = x - end * cut / 2
    carRoof(body, x, stock, number, roof, { nose, cut, crown: profile?.crown })
    if (profile) {
      const sign = outer ? { material: dest, quad: slotQuad(end < 0 ? 2 : 3), express: isExpressStock(stock) } : undefined
      cab(body, near, x, end, stock, livery, profile, lights, sign)
    }
    body.block(mid, -0.079, 0, 19.68 - cut, 0.208, 2.824, 0x7a8085, paintedSteel)
    body.block(mid, 2.54, 0, 19.62 - cut, 0.218, 2.73, paint, panel)
    for (const d of [-1, 1]) {
      const X = x + d * (9.768 - (d === end ? cut : 0))
      body.block(X, 1.187, 0, 0.083, 2.38, 2.65, 0xc2c8c5, inside)
      body.block(X - d * 0.047, 1.025, 0, 0.04, 2.055, 0.97, 0x52616c, paintedSteel)
      body.block(X - d * 0.073, 1.334, 0, 0.031, 0.89, 0.674, 0x203443, steel)
      if (d < 0 ? i > 0 : i < cars - 1) gangway(body, near, x, d, end === d)
    }
    for (const s of [-1, 1]) {
      const z = 1.409 * s
      body.block(mid, 2.635, 1.207 * s, 19.61 - cut, 0.155, 0.431, paint, panel, 0, 0.41 * s)
      body.block(mid, 2.306, z, 19.67 - cut, 0.46, 0.086, paint, panel)
      body.block(mid, 2.348, 1.457 * s, 19.61 - cut, 0.072, 0.023, stripe, paintedSteel)
      body.block(mid, 2.393, 0.721 * s, 18.971 - cut, 0.094, 0.168, 0xfff2d8, glow)
      body.block(mid, 2.132, 1.227 * s, 19.12 - cut, 0.422, 0.099, 0xf9ebdf, inside, 0, 0.41 * s)
      body.block(
        x + 4.83,
        2.13,
        1.473 * s,
        1.56,
        0.34,
        1,
        0xffffff,
        dest,
        s > 0 ? 0 : Math.PI,
        0,
        0,
        slotQuad(carSignSlot(t, stock, cars, i)),
      )
      for (const dx of doors) {
        doorHeader(near, t, stock, x + dx, s)
        body.block(x + dx, 0.036, 1.354 * s, half * 2, 0.062, 0.215, 0xffcd40, paintedSteel)
        body.block(x + dx, 2.089, 1.464 * s, half * 2, 0.038, 0.027, 0xffffff, matteRubber)
        body.block(x + dx + half + 0.099, 2.146, 1.464 * s, 0.087, 0.06, 0.023, 0xe35138, glow)
        for (const d of [-1, 1]) {
          const edge = x + dx + d * (half + 0.112)
          near.block(edge, 1.057, 1.478 * s, 0.136, 0.205, 0.031, 0x27343b, paintedSteel)
          near.block(edge, 1.072, 1.502 * s, 0.089, 0.028, 0.089, 0x77f3bc, glow, 0, Math.PI / 2, 0, wheel)
          near.block(edge, 0.943, 1.496 * s, 0.117, 0.03, 0.014, 0xbac2cb, steel)
        }
        for (const leaf of leaves) {
          const door = s === side ? leaf.batch : body
          const X = x + dx + (single ? 0 : (leaf.dir * half) / 2)
          door.wall(X, 1.071, 1.343 * s, leafWidth, 2.01, s > 0 ? 0 : Math.PI, panels)
          door.block(X, 1.395, 1.332 * s, leafWidth * 0.82, 0.942, 0.009, pane, glazing)
        }
      }
      const bounds = [-9.824 - half + (end < 0 ? cut : 0), ...doors, 9.824 + half - (end > 0 ? cut : 0)]
      for (let j = 1; j < bounds.length; j++) {
        const center = x + (bounds[j] + bounds[j - 1]) / 2
        const width = bounds[j] - bounds[j - 1] - 2 * half
        body.block(center, 0.449, z, width, 0.889, 0.089, paint, panel)
        body.block(center, 0.624, 1.46 * s, width, 0.201, 0.027, stripe, paintedSteel)
        body.block(center, 0.474, 1.46 * s, width, 0.047, 0.027, trim, paintedSteel)
        body.block(center, 1.977, z, width, 0.217, 0.089, paint, panel)
        for (const d of [-1, 1]) {
          body.block(center + (d * (width - 0.028)) / 2, 1.057, 1.444 * s, 0.047, 2.034, 0.032, 0xffffff, matteRubber)
        }
        if (width < 1.6) {
          body.block(center, 1.385, z, width, 0.99, 0.089, paint, panel)
          continue
        }
        const windows = Math.max(1, Math.round((width - 1.34) / 1.61))
        const aperture = (width - 1.34) / windows
        for (const d of [-1, 1]) {
          body.block(center + (d * (width - 0.67)) / 2, 1.385, z, 0.67, 0.99, 0.089, paint, panel)
        }
        body.block(center, 1.38, 1.41 * s, width - 1.32, 1.013, 0.026, pane, glazing)
        for (const h of [0.916, 1.85]) body.block(center, h, z, width - 1.31, 0.061, 0.111, 0xffffff, matteRubber)
        for (let k = 0; k <= windows; k++) {
          const X = center + (k - windows / 2) * aperture
          body.block(X, 1.383, z, 0.075, 0.931, 0.108, 0xffffff, matteRubber)
          near.block(X, 1.381, 1.469 * s, 0.024, 0.972, 0.019, alloy, steel)
        }
        near.block(center, 1.68, 1.4 * s, width - 1.35, 0.026, 0.048, 0xffffff, matteRubber)
        const wallEnd = j === 1 ? -1 : j === bounds.length - 1 ? 1 : 0
        const crew = profile && end === wallEnd ? profile.crewBay : 0
        saloon(near, t, stock, center - end * crew / 2, width - crew, s, wallEnd, rand)
      }
    }
    near.finish()
    local.traverse((m) => {
      m.castShadow = false
    })
  }
  body.finish()
  const setLights = lights.bind()
  for (const l of leaves) l.batch.finish()
  const shell = full.children.filter((m) => m.castShadow && m instanceof T.Mesh && m.material !== inside)
  const setExteriorDetail = exteriorDetail(full)
  const articulate = bind(full, cars)
  const panelsAt = leaves.map((l) => ({ dir: l.dir, move: bind(l.group, cars) }))
  const frames = details.map(({ group }) => group.matrix)
  for (const m of full.children) m.castShadow = false
  return {
    key: variant.key,
    stock,
    cars,
    extent,
    root,
    full,
    far,
    shell,
    setExteriorDetail,
    details,
    frames,
    articulate,
    panelsAt,
    setLights,
    leafWidth,
    single,
    half,
    doorOffsets: Array.from({ length: cars }, (_, i) => variantCarDoors(t, stock, cars, i)),
    lastOffset: NaN,
    lastDoors: NaN,
  }
}

export function carriages(parent: T.Group, t: Track, bind = bindCars) {
  const motion = parent.parent instanceof T.Scene && motionSource(parent.parent)
  const hull = motion ? new T.BoxGeometry(carLength - 0.32, 2.63, 2.83).translate(0, 1.25, 0) : undefined
  const doorGeoCache = new Map<number, T.BoxGeometry>()
  const doorGeo = (width: number) => {
    let g = doorGeoCache.get(width)
    if (!g) {
      g = new T.BoxGeometry(width, 2.01, 0.06)
      doorGeoCache.set(width, g)
    }
    return g
  }
  const carWorld = new T.Matrix4()
  const doorLocal = new T.Matrix4()
  const doorWorld = new T.Matrix4()
  const doorKeys = new WeakMap<T.Matrix4, object[]>()
  const train = new T.Group()
  train.name = 'train-' + t.number
  parent.add(train)
  const dest = destinationLed()
  const specs = jrVariants.get(t.number)!
  // Pre-warm shared stock textures (15 door + 15 cab + 3 roof claddings) at
  // scene build time so lazy consist instantiation never creates canvases mid-visit.
  warmRoofMaterials()
  for (const s of specs) {
    doorMaterial(s.stock)
    cabFace(s.stock)
  }
  const specMap = new Map(specs.map((s, idx) => [s.key, { spec: s, idx }]))
  const rigs = new Map<string, VariantRig>()
  const getRig = (key: string) => {
    let rig = rigs.get(key)
    if (!rig) {
      const entry = specMap.get(key)!
      rig = buildVariant(train, t, entry.spec, dest.material, bind, entry.idx)
      rigs.set(key, rig)
    }
    return rig
  }
  // Keep the other 28 variants lazy: their instance buffers alone add 8.4 MiB
  // at entry. During an 'away' gap activeTrip already names the next arrival,
  // so getRig below can warm it before it appears, without a background job.
  let current: VariantRig | undefined = getRig(specs[0].key)
  return (state: TrainState, direction: number, along: number, lateral: number, nearDeck: boolean) => {
    const trip = state.activeTrip
    const rig = getRig(trip.stock + ':' + trip.cars)
    if (current !== rig) {
      if (current) current.root.visible = false
      current = rig
      rig.lastOffset = NaN
      rig.lastDoors = NaN
    }
    const { doors, fade } = state
    const offset = trainCentre(t, state)
    const opacity = consistOpacity(t, offset, rig.cars) * fade
    train.visible =
      state.phase !== 'away' &&
      opacity > 0 &&
      (rig.far !== undefined || Math.abs(along - offset) < rig.extent + 335)
    rig.root.visible = train.visible
    if (!train.visible) return
    dest.update(trip)
    const beyondEnd = Math.max(0, Math.abs(along - offset) - rig.extent)
    if (rig.far) {
      const distant = beyondEnd > 210 || opacity < 1
      if (distant !== rig.far.group.visible) rig.lastOffset = NaN
      rig.full.visible = !distant
      rig.far.group.visible = distant
      rig.far.material.opacity = opacity
    }
    // Measure to the nearest end, not the centre of a long consist.
    if (rig.full.visible) rig.setExteriorDetail(beyondEnd ** 2 + lateral ** 2 <= 95 ** 2)
    const close = lateral < 33 && beyondEnd < 36
    for (const m of rig.shell) m.castShadow = close
    if (offset !== rig.lastOffset) {
      const mid = trackAt(t, offset)
      train.position.set(mid.x, 0, mid.z)
      for (const { x, group } of rig.details) {
        const p = carAt(t, x + offset)
        group.matrix.makeRotationY(p.yaw).setPosition(p.x - mid.x, 0, p.z - mid.z)
        group.matrixWorldNeedsUpdate = true
      }
      if (rig.far?.group.visible) rig.far.pose(rig.frames)
      else rig.articulate(rig.frames)
    }
    if (offset !== rig.lastOffset || doors !== rig.lastDoors) {
      if (rig.full.visible) for (const l of rig.panelsAt) l.move(rig.frames, l.dir * doors * rig.leafWidth)
      rig.lastOffset = offset
      rig.lastDoors = doors
    }
    // Each coach has its own yaw on a curve. Track its opaque envelope,
    // plus each sliding platform-side door leaf on close-up consists.
    if (motion && hull && opacity === 1) {
      const leafGeometry = rig.full.visible ? doorGeo(rig.leafWidth) : undefined
      for (let i = 0; i < rig.frames.length; i++) {
        const frame = rig.frames[i]
        carWorld.copy(frame)
        carWorld.elements[12] += train.position.x
        carWorld.elements[13] += t.y
        carWorld.elements[14] += train.position.z
        motion.rigid(frame, hull, carWorld)
        if (leafGeometry && nearDeck && (doors > 0 || rig.lastDoors > 0)) {
          let keys = doorKeys.get(frame)
          if (!keys) doorKeys.set(frame, (keys = []))
          let slot = 0
          const carDoors = rig.doorOffsets[i]
          const z = 1.345 * t.side
          for (const dx of carDoors) {
            for (const l of rig.panelsAt) {
              const localX = dx + (rig.single ? 0 : (l.dir * rig.half) / 2) + l.dir * doors * rig.leafWidth
              doorLocal.makeTranslation(localX, 1.071, z)
              doorWorld.multiplyMatrices(carWorld, doorLocal)
              motion.rigid((keys[slot] ??= {}), leafGeometry, doorWorld)
              slot++
            }
          }
        }
      }
    }
    rig.setLights(direction)
    for (const { x, group } of rig.details)
      group.visible = nearDeck && (along - offset - x) ** 2 + lateral ** 2 < 28 ** 2
  }
}
