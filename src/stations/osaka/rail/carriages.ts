import * as T from 'three'
import { motionSource } from '../../../core/objectMotion.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { AnimatedGroup, Batch, canvas, glass, glow, label, onResetArt, random, solid, steel } from '../../../core/art.ts'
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
import { carRoof, warmRoofMaterials } from './railRoofs.ts'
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
      return [0xc6cdd1, 0x1e60a6, 0xd8332c]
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

const doorCache = new Map<StockId, T.MeshStandardMaterial>()
const cabCache = new Map<StockId, { geometry: T.BufferGeometry; material: T.MeshStandardMaterial; slope: number }>()
onResetArt(() => {
  for (const m of doorCache.values()) {
    m.map?.dispose()
    m.dispose()
  }
  doorCache.clear()
  for (const c of cabCache.values()) {
    c.geometry.dispose()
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
  const material = new T.MeshStandardMaterial({
    map,
    metalness: 0.33,
    roughness: 0.36,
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

// The cab tapers in both axes; the glass and the wipers share this profile.
function cabDepth(y: number, z: number, slope: number) {
  const f = Math.abs(z / 1.447)
  const curve = slope * 0.39 * Math.sin(3.26 * (1.24 - y))
  return 0.328 + (2.27 - y) * slope + curve - f * f * 0.106 - f ** 17 * (0.643 + 1.88 * slope)
}

function cabSlope(stock: StockId) {
  switch (stock) {
    case '281':
      return 0.457
    case 'hot7000':
      return 0.41
    case '683':
    case '287-red':
    case '287-ocean':
    case '289-blue':
      return 0.292
    case '285':
    case 'kiha189':
      return 0.22
    case 'hc85':
      return 0.26
    case '225-main':
    case '223-6000':
    case '225-loop':
      return 0.163
    case '221':
      return 0.128
    case '323':
      return 0.085
    case '321':
      return 0.055
  }
}

function cabFace(stock: StockId) {
  const cached = cabCache.get(stock)
  if (cached) return cached
  const express = isExpressStock(stock)
  const slope = cabSlope(stock)
  const [paint, stripe, trim] = stockLivery(stock).map((c) => '#' + new T.Color(c).getHexString())
  const map = canvas(768, 672, (c) => {
    c.fillStyle = express || stock === '221' ? paint : '#17212a'
    c.fillRect(0, 0, 768, 672)
    c.fillStyle = stripe
    c.fillRect(0, 462, 768, 52)
    c.fillStyle = trim
    c.fillRect(0, 519, 768, 12)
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
    if (stock === '281') {
      c.fillStyle = paint
      c.fillRect(0, 351, 768, 321)
      c.strokeStyle = '#868f9c'
      c.lineWidth = 4
      c.strokeRect(283, 364, 202, 301)
      c.fillStyle = stripe
      c.fillRect(0, 477, 768, 44)
      label(c, 'HARUKA', 384, 499, 26, '#ffffff', 600, 'center')
    } else if (stock === 'hot7000') {
      c.fillStyle = stripe
      c.fillRect(0, 430, 768, 72)
      c.fillStyle = trim
      c.fillRect(0, 502, 768, 18)
      label(c, 'SUPER HAKUTO', 384, 466, 28, '#ffffff', 700, 'center')
    } else if (stock === 'hc85') {
      // JR Central HC85 series: white/black wraparound gangway cab + JR Central Orange stripe & HYBRID badge.
      c.fillStyle = '#151c24'
      c.fillRect(298, 150, 172, 304)
      c.strokeStyle = '#aeb6bf'
      c.lineWidth = 4
      c.strokeRect(300, 152, 168, 300)
      c.fillStyle = '#2d3743'
      c.fillRect(381, 154, 6, 296)
      c.fillStyle = stripe
      c.fillRect(0, 454, 768, 62)
      c.fillStyle = trim
      c.fillRect(0, 516, 768, 14)
      label(c, 'HC85  HYBRID', 384, 485, 28, '#ffffff', 780, 'center')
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
        c.fillStyle = '#ee7e27'
        c.fillRect(58, 436, 652, 22)
      }
    }
    for (const x of [80, 543]) {
      c.fillStyle = '#0f1922'
      c.beginPath()
      c.roundRect(x, 541, 145, 85, 24)
      c.fill()
    }
  })
  const material = new T.MeshStandardMaterial({ map, metalness: 0.19, roughness: 0.219 })
  const geometry = new T.BufferGeometry()
  const positions = [],
    uv = [],
    faces = []
  const rows = [0, 0.117, 0.32, 0.45, 0.76, 0.98, 1.23, 1.56, 1.75, 2.08, 2.418, 2.531]
  for (const [i, y] of rows.entries()) {
    for (let j = 0; j <= 40; j++) {
      const z = ((j - 20) / 20) * 1.447
      const x = cabDepth(y, z, slope) - (y === 0 || y > 2.42 ? 0.214 : 0)
      positions.push(x, y, z)
      // Looking at the +X cab from outside, screen right points toward -Z.
      uv.push(1 - j / 40, y / 2.531)
      const k = i * 41 + j
      if (j && i) faces.push(k - 42, k - 1, k, k - 42, k, k - 41)
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const built = { geometry, material, slope }
  cabCache.set(stock, built)
  return built
}

function cab(b: Batch, x: number, d: number, t: Track, stock: StockId, dest: T.Material, face: ReturnType<typeof cabFace>) {
  const { geometry, material, slope } = face
  const lamps = t.stock === 'east' ? new T.MeshBasicMaterial({ toneMapped: false }) : undefined
  const light = lamps ? 0xffffff : d === t.direction ? 0xfff5d0 : 0xff2821
  const front = (y: number, z: number) => x + d * (cabDepth(y, z, slope) + 0.032)
  b.block(x, 0, 0, 1, 1, 1, 0xffffff, material, d > 0 ? 0 : Math.PI, 0, 0, geometry)
  const bottom = x + d * (0.176 + 1.89 * slope)
  b.block(bottom - d * 0.26, -0.224, 0, 0.668, 0.536, 2.56, 0x636f7b, steel)
  b.block(bottom + d * 0.045, -0.221, 0, 0.23, 0.32, 0.87, graphite)
  b.block(bottom + d * 0.21, -0.19, 0, 0.34, 0.16, 0.39, 0x58606a, steel)
  b.block(bottom + d * 0.39, -0.19, 0, 0.038, 0.19, 0.415, graphite)
  b.block(bottom - d * 0.18, -0.512, 0, 0.392, 0.092, 2.27, 0x35414a, steel)
  for (const side of [-1, 1]) {
    const z = side * 0.872
    for (const off of [-0.087, 0.087]) {
      const X = front(0.32, z + off)
      b.block(X, 0.32, z + off, 0.153, 0.071, 0.153, alloy, steel, 0, 0, Math.PI / 2, wheel)
      b.block(
        X + d * 0.04,
        0.32,
        z + off,
        0.122,
        0.035,
        0.122,
        light,
        lamps ?? glow,
        0,
        0,
        Math.PI / 2,
        wheel,
      )
    }
    for (let i = 0; i < 4; i++) b.block(bottom + d * 0.08, -0.07 - i * 0.075, z, 0.018, 0.036, 0.47, graphite)
    for (const off of [-0.39, 0.39])
      b.pipe(bottom + d * 0.103, -0.08, z + off, bottom + d * 0.103, -0.38, z + off, 0.026, alloy, steel)
    b.block(x - 0.84 * d, 1.35, side * 1.449, 1.24, 1.025, 0.032, alloy, steel)
    b.block(x - 0.84 * d, 1.37, side * 1.446, 1.191, 0.94, 0.042, 0x253039, steel)
    b.block(x - 1.5 * d, 1.091, side * 1.465, 0.031, 1.91, 0.009, graphite)
    b.block(x - 1.34 * d, 0.824, side * 1.475, 0.177, 0.033, 0.034, alloy, steel)
    b.pipe(front(0.928, z), 0.928, z, front(1.481, 0.676), 1.481, side * 0.676, 0.026, graphite, solid, true)
    b.pipe(
      front(1.141, 0.676),
      1.141,
      side * 0.676,
      front(1.749, 0.676),
      1.749,
      side * 0.676,
      0.034,
      graphite,
      solid,
      true,
    )
  }
  if (stock !== '281') {
    const slot: 2 | 3 = d < 0 ? 2 : 3
    if (isExpressStock(stock)) {
      b.block(front(2.02, 0), 2.15, 0, 1.12, 0.245, 1, 0xffffff, dest, (d * Math.PI) / 2, 0, 0, slotQuad(slot))
    } else {
      b.block(front(1.96, 0), 2.16, 0, 1.84, 0.38, 1, 0xffffff, dest, (d * Math.PI) / 2, 0, 0, slotQuad(slot))
    }
  }
  return { lamps, d }
}

function chassis(b: Batch, detail: Batch, x: number) {
  b.block(x, -0.318, 0, 12.26, 0.482, 2.38, graphite)
  for (const s of [-1, 1]) {
    const axle = x + bogieOffset * s
    b.block(axle, -0.424, 0, 3.22, 0.408, 1.95, 0x2e3941)
    for (const d of [-1, 1]) {
      const X = axle + d * 0.99
      detail.block(X, -0.66, 0, 0.18, 2.07, 0.18, 0x60636b, steel, 0, Math.PI / 2, 0, wheel)
      for (const z of [-1, 1]) {
        detail.block(X, -0.66, z * 0.562, 0.83, 0.13, 0.83, graphite, steel, 0, Math.PI / 2, 0, wheel)
        detail.block(X, -0.66, z * 0.636, 0.63, 0.042, 0.63, 0x55595a, steel, 0, Math.PI / 2, 0, wheel)
        detail.block(X, -0.66, z * 0.933, 0.385, 0.33, 0.285, 0x384047)
        detail.block(X, -0.66, z * 1.092, 0.215, 0.028, 0.215, 0x67717b, steel, 0, Math.PI / 2, 0, wheel)
        detail.block(X, -0.453, z * 1.056, 0.493, 0.17, 0.173, 0x343e47)
      }
      detail.block(x + d * 2.71, -0.39, s * 1.14, 4.31, 0.476, 0.21, 0x454946)
      for (let j = 0; j < 5; j++)
        detail.block(x + d * 2.71, -0.26 - j * 0.064, s * 1.251, 3.57, 0.02, 0.027, graphite)
    }
    for (const z of [-1, 1]) {
      detail.block(axle, -0.48, z * 1.012, 2.06, 0.13, 0.1, 0x454f52)
      detail.block(axle, -0.32, z * 1.038, 0.48, 0.32, 0.48, graphite, steel, 0, 0, 0, wheel)
    }
  }
}

function saloon(b: Batch, t: Track, stock: StockId, x: number, width: number, s: number, rand: () => number) {
  const bench = stock === '323' || stock === '321'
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
    b.block(x + d * (width / 2 - 0.155), 1.026, 0.73 * s, 0.039, 1.97, 0.039, alloy, steel)
  }
  if (bench) {
    b.block(x, 0.355, s * 1.023, n * 0.51, 0.187, 0.55, color, inside)
    b.block(x, 0.664, s * 1.263, n * 0.51, 0.52, 0.11, color, inside, 0, s * 0.12)
  }
  for (let i = 0; i < n; i++) {
    const X = x + (i - (n - 1) / 2) * (bench ? 0.51 : 1.06)
    if (bench) {
      b.block(X, 1.905, 0.655 * s, 0.029, 0.17, 0.02, 0xf9f1e2, inside)
      b.block(X, 1.762, 0.655 * s, 1, 1, 1, 0xf9f1e2, inside, 0, 0, 0, strap)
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

type VariantRig = {
  readonly key: string
  readonly stock: StockId
  readonly cars: number
  readonly extent: number
  readonly root: AnimatedGroup
  readonly full: T.Group
  readonly far?: ReturnType<typeof distantCars>
  readonly shell: T.Object3D[]
  readonly details: { x: number; group: T.Group }[]
  readonly frames: T.Matrix4[]
  readonly articulate: ReturnType<typeof bindCars>
  readonly panelsAt: { dir: number; move: ReturnType<typeof bindCars> }[]
  readonly cabs: { lamps?: T.MeshBasicMaterial; d: number }[]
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
  const full = new T.Group()
  root.add(full)
  const far = t.y > 0 ? distantCars(root, t, stock, cars, bind) : undefined
  const body = new Batch(full)
  const single = stockDoors(stock).length === 2
  const leaves = (single ? [1] : [-1, 1]).map((dir) => {
    const group = new T.Group()
    group.name = 'door-' + dir
    full.add(group)
    return { group, dir, batch: new Batch(group) }
  })
  const panels = doorMaterial(stock)
  const [paint, stripe, trim] = stockLivery(stock)
  const { side } = t
  const rand = random(321 + t.number * 31 + seedOffset)
  const half = single ? 0.516 : 0.659
  const leafWidth = single ? 2 * half : half
  const details: { x: number; group: T.Group }[] = []
  const extent = (cars * carLength) / 2
  for (let i = 0; i < cars; i++) {
    const x = (i + 0.5) * carLength - extent
    const doors = variantCarDoors(t, stock, cars, i)
    const group = new T.Group(),
      local = new T.Group()
    group.name = 'car-' + t.number + '-' + variantCarNumber(t, stock, cars, i)
    local.position.x = -x
    group.add(local)
    group.matrixAutoUpdate = false
    full.add(group)
    details.push({ x, group })
    const near = new Batch(local)
    chassis(body, near, x)
    carRoof(body, x, t, i, stock, cars)
    body.block(x, -0.079, 0, 19.68, 0.208, 2.824, 0x7a8085)
    body.block(x, 2.54, 0, 19.62, 0.218, 2.73, paint, steel)
    for (const d of [-1, 1]) {
      const X = x + d * 9.768
      body.block(X, 1.187, 0, 0.083, 2.38, 2.65, 0xc2c8c5, inside)
      body.block(X - d * 0.047, 1.025, 0, 0.04, 2.055, 0.97, 0x52616c)
      body.block(X - d * 0.073, 1.334, 0, 0.031, 0.89, 0.674, 0x203443)
    }
    if (i) {
      body.block(x - 10, 1.165, 0, 0.55, 2.438, 2.31, graphite)
      for (const offset of [-0.094, 0, 0.094])
        near.block(x - 10 + offset, 1.165, 0, 0.048, 2.486, 2.37, 0x354048)
    }
    for (const s of [-1, 1]) {
      const z = 1.409 * s
      body.block(x, 2.635, 1.207 * s, 19.61, 0.155, 0.431, paint, steel, 0, 0.41 * s)
      body.block(x, 2.306, z, 19.67, 0.46, 0.086, paint, steel)
      body.block(x, 2.348, 1.457 * s, 19.61, 0.072, 0.023, stripe)
      body.block(x, 2.393, 0.721 * s, 18.971, 0.094, 0.168, 0xfff2d8, glow)
      body.block(x, 2.132, 1.227 * s, 19.12, 0.422, 0.099, 0xf9ebdf, inside, 0, 0.41 * s)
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
        body.block(x + dx, 0.036, 1.354 * s, half * 2, 0.062, 0.215, 0xffcd40)
        body.block(x + dx, 2.089, 1.464 * s, half * 2, 0.038, 0.027, graphite)
        body.block(x + dx + half + 0.099, 2.146, 1.464 * s, 0.087, 0.06, 0.023, 0xe35138, glow)
        for (const d of [-1, 1]) {
          const edge = x + dx + d * (half + 0.112)
          near.block(edge, 1.057, 1.478 * s, 0.136, 0.205, 0.031, 0x27343b)
          near.block(edge, 1.072, 1.502 * s, 0.089, 0.028, 0.089, 0x77f3bc, glow, 0, Math.PI / 2, 0, wheel)
          near.block(edge, 0.943, 1.496 * s, 0.117, 0.03, 0.014, 0xbac2cb)
        }
        for (const leaf of leaves) {
          const door = s === side ? leaf.batch : body
          const X = x + dx + (single ? 0 : (leaf.dir * half) / 2)
          door.wall(X, 1.071, 1.343 * s, leafWidth, 2.01, s > 0 ? 0 : Math.PI, panels)
          door.block(X, 1.395, 1.332 * s, leafWidth * 0.82, 0.942, 0.009, pane, glazing)
        }
      }
      const bounds = [-9.824 - half, ...doors, 9.824 + half]
      for (let j = 1; j < bounds.length; j++) {
        const center = x + (bounds[j] + bounds[j - 1]) / 2
        const width = bounds[j] - bounds[j - 1] - 2 * half
        const windows = Math.max(1, Math.round((width - 1.34) / 1.61))
        const aperture = (width - 1.34) / windows
        body.block(center, 0.449, z, width, 0.889, 0.089, paint, steel)
        body.block(center, 0.624, 1.46 * s, width, 0.201, 0.027, stripe)
        body.block(center, 0.474, 1.46 * s, width, 0.047, 0.027, trim)
        body.block(center, 1.977, z, width, 0.217, 0.089, paint, steel)
        for (const d of [-1, 1]) {
          body.block(center + (d * (width - 0.67)) / 2, 1.385, z, 0.67, 0.99, 0.089, paint, steel)
          body.block(center + (d * (width - 0.028)) / 2, 1.057, 1.444 * s, 0.047, 2.034, 0.032, graphite)
        }
        body.block(center, 1.38, 1.41 * s, width - 1.32, 1.013, 0.026, pane, glazing)
        for (const h of [0.916, 1.85]) body.block(center, h, z, width - 1.31, 0.061, 0.111, graphite)
        for (let k = 0; k <= windows; k++) {
          const X = center + (k - windows / 2) * aperture
          body.block(X, 1.383, z, 0.075, 0.931, 0.108, graphite)
          near.block(X, 1.381, 1.469 * s, 0.024, 0.972, 0.019, alloy, steel)
        }
        near.block(center, 1.68, 1.4 * s, width - 1.35, 0.026, 0.048, graphite)
        saloon(near, t, stock, center, width, s, rand)
      }
    }
    near.finish()
    local.traverse((m) => {
      m.castShadow = false
    })
  }
  const face = cabFace(stock)
  const cabs = [-1, 1].map((s) => cab(body, (extent - 0.31) * s, s, t, stock, dest, face))
  body.finish()
  for (const l of leaves) l.batch.finish()
  const shell = full.children.filter((m) => m.castShadow && m instanceof T.Mesh && m.material !== inside)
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
    details,
    frames,
    articulate,
    panelsAt,
    cabs,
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
  // Pre-warm shared stock textures (<=14 door + <=14 cab + 3 roof claddings) at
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
  // Eagerly build only the initial 18:18 consist per track (15 consists total)
  // so startup, shader warm-up and exit teardown stay lean; secondary rolling
  // stocks build lazily on first approach while sharing the pre-allocated pose palette.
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
    if (rig.far) {
      const distant = Math.abs(along - offset) > rig.extent + 350 || opacity < 1
      if (distant !== rig.far.group.visible) rig.lastOffset = NaN
      rig.full.visible = !distant
      rig.far.group.visible = distant
      rig.far.material.opacity = opacity
    }
    const close = lateral < 33 && Math.abs(along - offset) < rig.extent + 36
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
    for (const { lamps, d } of rig.cabs) lamps?.color.set(d === direction ? 0xfff5d0 : 0xff2821)
    for (const { x, group } of rig.details)
      group.visible = nearDeck && (along - offset - x) ** 2 + lateral ** 2 < 28 ** 2
  }
}
