import * as T from 'three'
import { Batch, canvas, glass, glow, label, random, solid, steel, warm } from '../../../../core/art.ts'
import { rampPoint, type Pos, type Ramp } from '../../../../core/world.ts'
import { Shop, shell, terminal, plaque, print } from '../interiors/interiorArt.ts'
import { southReturn } from '../../station/southPassageLayout.ts'
import {
  drawArrow,
  drawOperatorBadge,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
} from '../../signage/index.ts'
import {
  CONNECTOR_EAST_TRIM,
  CONNECTOR_FLOOR,
  CONNECTOR_WEST_TRIM,
  CROST_AED_ALCOVE,
  CROST_B1_Y,
  CROST_CEIL_LOCAL_Y,
  CROST_CEIL_WORLD_Y,
  CROST_FRONT,
  CROST_AISLE,
  CROST_NORTH_ALCOVES,
  DAIMARU_CEIL_LOCAL_Y,
  DAIMARU_CEIL_WORLD_Y,
  DAIMARU_CROST_PORTALS,
  DIAGONAL_CORRIDOR_PATH,
  EXISTING_SOUTH_RAMP_WELL,
  SAKURA_AVE_CEIL_LOCAL_Y,
  SAKURA_EAST_WALL_END,
  SAKURA_EAST_WALL_START,
  SAKURA_HANGING_FLAGS,
  SAKURA_SHOWCASE_BAYS,
  SAKURA_SHOWCASE_BAY_W,
  SAKURA_SHOWCASE_H,
  SAKURA_SHOWCASE_START_Z,
  SAKURA_WEST_X,
  SOUTH_GATE_DIRECTORY_COLUMN,
  WELL_TOP_WORLD_Y,
  crostAdColumns,
  crostPharmacy,
  crostQb,
  crostShirts,
  qbSeats,
  crostEntrances,
  crostFlights,
  crostNorthReturn,
  sakuraLanding,
  crostTenants,
  daimaruAdPiers,
  daimaruEastBays,
  daimaruWestBays,
  sakuraEastX,
  type Bounds2D,
  type CrostEntrance,
  type CrostTenantSpec,
  type DaimaruShopBay,
} from './crostLayout.ts'

// ============================================================================
// CROST Osaka B1F, 1F <-> B1 entrances (#68/#67/#69), CROST <-> Daimaru B1
// South Connector, Daimaru B1 Central South Hall (Gochiso Paradise East/West),
// Diagonal Corridor, and Sakurabashi Underground Avenue (42.45 m wall + 7 flags).
//
// Quality guarantees:
// - ZERO DoubleSide on signage (paired FrontSide faces separated by >= 0.04 m).
// - Exact world aspect ratio on every signMaterial / umedaFaceMaterial (<= 1% err).
// - ZERO legacy navy hex, ZERO CJK in en strings, >= 0.02 m surface offsets.
// - Watertight B1 ceilings with clean cutouts around every escalator well.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

// Architectural material tokens (matched to 2025-2026 field photos)
const crostStone = 0xdcd3c2
const crostPierBeige = 0xd6cdbc
const crostTrimDark = 0x262930
const crostSilver = 0xc2c7cc
const crostBronze = 0x7b6956
const daimaruCream = 0xe8dfd0
const daimaruBrick = 0x8f4e37
const walnutWood = 0x523624
const warmOak = 0xa97d4f
const ankerCyan = 0x00a6dd
const matsukiyoYellow = 0xf2dd00
const matsukiyoNavy = 0x16307a
const qbBlue = 0x0052a5
const sakuraWhite = 0xeeefec
const tactileGold = 0xe4b42c
const tactileRidge = 0xffd54f
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)

const shopGlass = glass.clone()
shopGlass.side = T.FrontSide
shopGlass.opacity = 0.15
shopGlass.color.setHex(0xb8d7df)

const matteStoneMat = new T.MeshStandardMaterial({
  roughness: 0.72,
  metalness: 0.05,
  emissive: 0x3b352c,
  emissiveIntensity: 0.24,
})

const brightWhiteWallMat = new T.MeshStandardMaterial({
  roughness: 0.65,
  metalness: 0.04,
  emissive: 0x45474a,
  emissiveIntensity: 0.28,
})

// ----------------------------------------------------------------------------
// Procedural Architectural Surface Materials
// ----------------------------------------------------------------------------
function crostRibbedCeilingMaterial(repeatX = 1, repeatZ = 1) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#f2f1ec'
    c.fillRect(0, 0, 512, 512)
    // Signature CROST linear white slatted/ribbed acoustic ceiling
    for (let x = 0; x < 512; x += 16) {
      c.fillStyle = '#c9cbc9'
      c.fillRect(x, 0, 2, 512)
      c.fillStyle = '#faf9f5'
      c.fillRect(x + 2, 0, 12, 512)
    }
    // Cross panel seam joints
    c.fillStyle = '#b4b7b9'
    for (let y = 0; y < 512; y += 128) {
      c.fillRect(0, y, 512, 2.5)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.42,
    metalness: 0.12,
    emissive: 0x4b4c49,
    emissiveIntensity: 0.34,
  })
}

function crostTileFloorMaterial(repeatX = 1, repeatZ = 1) {
  const rng = random(20261215)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#ddd2be'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        const d = Math.floor((rng() - 0.5) * 12)
        c.fillStyle = `rgb(${222 + d},${211 + d},${191 + d})`
        c.fillRect(x + 2, y + 2, 124, 124)
      }
    }
    c.fillStyle = '#b9ad97'
    for (let i = 0; i < 512; i += 128) {
      c.fillRect(0, i, 512, 2.5)
      c.fillRect(i, 0, 2.5, 512)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({ map, roughness: 0.44, metalness: 0.05 })
}

function sakuraStripedFloorMaterial(repeatX = 1, repeatZ = 1) {
  const map = canvas(512, 512, (c) => {
    // Wide alternating soft-charcoal & warm light-gray terrazzo bands (~26 cm pair)
    // matching b1_sakurabashi_avenue_showcase_wall_2025.webp without high-frequency moire
    c.fillStyle = '#d6d7d3'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 128) {
      c.fillStyle = '#50555d'
      c.fillRect(0, y, 512, 58)
      c.fillStyle = '#898d93'
      c.fillRect(0, y + 58, 512, 4)
      c.fillStyle = '#d8d9d5'
      c.fillRect(0, y + 62, 512, 62)
      c.fillStyle = '#a9aba8'
      c.fillRect(0, y + 124, 512, 4)
    }
    // Subtle longitudinal stone slab joints
    c.fillStyle = '#a4a6a4'
    for (let x = 0; x < 512; x += 256) {
      c.fillRect(x, 0, 2, 512)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  map.anisotropy = 8
  map.minFilter = T.LinearMipmapLinearFilter
  return new T.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.05 })
}

function daimaruBrickMaterial(repeatX = 1, repeatZ = 1) {
  const rng = random(20260911)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#c8beb2'
    c.fillRect(0, 0, 512, 512)
    const rowH = 32
    const brickW = 128
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * (brickW / 2)
      for (let col = -1; col <= 4; col++) {
        const s = Math.floor((rng() - 0.5) * 26)
        c.fillStyle = `rgb(${144 + s},${84 + Math.floor(s * 0.65)},${62 + Math.floor(s * 0.5)})`
        c.fillRect(col * brickW + off + 3, row * rowH + 3, brickW - 6, rowH - 6)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.68,
    metalness: 0.04,
    emissive: 0x341c13,
    emissiveIntensity: 0.22,
  })
}

function daimaruBaffleCeilingMaterial(repeatX = 1, repeatZ = 1) {
  const map = canvas(512, 512, (c) => {
    // Architectural warm slate-charcoal troughs & brushed silver-grey linear baffle louvers
    // matching b1_daimaru_central_south_hall_2026.jpg (readable slats, never pitch-black!)
    c.fillStyle = '#333841'
    c.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 32) {
      c.fillStyle = '#484f5b'
      c.fillRect(x + 4, 0, 20, 512)
      c.fillStyle = '#78808d'
      c.fillRect(x + 6, 0, 15, 512)
      c.fillStyle = '#9ca4b0'
      c.fillRect(x + 6, 0, 4, 512)
    }
    // Transverse suspension grid purlins
    c.fillStyle = '#4c525d'
    for (let y = 0; y < 512; y += 128) {
      c.fillRect(0, y, 512, 4)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  map.anisotropy = 8
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    roughness: 0.48,
    metalness: 0.14,
    emissive: 0xebe4d8,
    emissiveIntensity: 0.56,
  })
}

// Helper: yellow tactile paving strip strictly proud of B1 floor (+0.028 m)
function tactileStrip(b: Batch, x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  if (len < 0.1) return
  const yaw = Math.atan2(x1 - x0, z1 - z0)
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  b.block(cx, 0.026, cz, 0.34, 0.012, len, tactileGold, solid, yaw)
  for (const off of [-0.1, -0.035, 0.035, 0.1]) {
    b.block(cx + Math.cos(yaw) * off, 0.034, cz - Math.sin(yaw) * off, 0.024, 0.008, len, tactileRidge, solid, yaw)
  }
}

function ceilingSpot(b: Batch, x: number, y: number, z: number, d = 0.2, warmGlow = true) {
  b.block(x, y - 0.035, z, d + 0.06, 0.024, d + 0.06, 0x4b4e54, steel, 0, 0, 0, discGeo)
  b.block(x, y - 0.052, z, d, 0.016, d, warmGlow ? 0xfff0d4 : 0xf4faff, glow, 0, 0, 0, discGeo)
}

// ----------------------------------------------------------------------------
// 1. Escalator Well Aprons (world y = -2.36 .. -0.02) + 1F/B1 Portal Headers
//    Visible from both 1F and B1 so players looking down or up see crisp wells.
// ----------------------------------------------------------------------------
function buildWellApron(b: Batch, r: Ramp, yLo: number) {
  const angle = Math.atan2(r.dx, r.dz)
  const t = 0.14
  const yHi = WELL_TOP_WORLD_Y
  const h = yHi - yLo
  const yMid = (yLo + yHi) / 2
  const spanU = r.length + t * 2
  const spanV = r.w * 2 + t * 2

  const place = (
    u: number,
    y: number,
    v: number,
    wV: number,
    hY: number,
    dU: number,
    ink: number,
    mat: T.Material = matteStoneMat,
  ) => {
    const { x, z } = rampPoint(r, u, v)
    b.block(x, y, z, wV, hY, dU, ink, mat, angle)
  }

  const collarY = CROST_CEIL_WORLD_Y - 0.06 // -2.38, thickness 0.05 -> [-2.405, -2.355], cleanly below ceiling -2.35
  for (const s of [-1, 1]) {
    place(r.length / 2, yMid, s * (r.w + t / 2), t, h, spanU, crostStone)
    place(r.length / 2, collarY, s * (r.w + t + 0.14), 0.34, 0.05, spanU + 0.56, crostTrimDark, steel)
    place(r.length / 2, yHi - 0.04, s * (r.w + t / 2), t + 0.02, 0.08, spanU + 0.02, crostSilver, steel)
    place(r.length / 2, yLo + 0.18, s * (r.w - 0.02), 0.035, 0.045, r.length - 0.4, warm, glow)
  }
  for (const u of [-t / 2, r.length + t / 2]) {
    place(u, yMid, 0, spanV, h, t, crostStone)
    place(u, yHi - 0.04, 0, spanV + 0.02, 0.08, t + 0.02, crostSilver, steel)
  }
  place(-t - 0.14, collarY, 0, spanV - 0.04, 0.05, 0.34, crostTrimDark, steel)
  place(r.length + t + 0.14, collarY, 0, spanV - 0.04, 0.05, 0.34, crostTrimDark, steel)
}

function buildEscalatorPortals(b: Batch) {
  // Watertight well aprons for #68, #67, #69 (sealing world y = -2.375 -> -0.02)
  const wellLo = CROST_CEIL_WORLD_Y - 0.055
  for (const r of crostFlights) {
    buildWellApron(b, r, wellLo)
  }

  // Watertight upper collar framing the existing Central South B1->1F escalator (x in [-7.4, 1.4], z in [61.4, 74.8])
  const ew = EXISTING_SOUTH_RAMP_WELL
  const collarH = WELL_TOP_WORLD_Y - wellLo
  const collarMidY = wellLo + collarH / 2
  const collarTrimY = CROST_CEIL_WORLD_Y - 0.06
  const ewW = ew.x1 - ew.x0
  const ewD = ew.z1 - ew.z0
  const ewCx = (ew.x0 + ew.x1) / 2
  const ewCz = (ew.z0 + ew.z1) / 2
  // Side aprons (west x0, east x1) and north apron (z0) sealing B1 connector ceiling cleanly to 1F slab
  for (const x of [ew.x0 - 0.07, ew.x1 + 0.07]) {
    b.block(x, collarMidY, ewCz, 0.14, collarH, ewD + 0.28, crostStone, matteStoneMat)
    b.block(x, collarTrimY, ewCz, 0.3, 0.05, ewD + 0.44, crostTrimDark, steel)
  }
  b.block(ewCx, collarMidY, ew.z0 - 0.07, ewW + 0.28, collarH, 0.14, crostStone, matteStoneMat)
  b.block(ewCx, collarTrimY, ew.z0 - 0.07, ewW + 0.1, 0.05, 0.3, crostTrimDark, steel)

  // 1F Overhead Portal Headers (y = 0) & B1 Bottom Landing Headers (y = -6)
  for (const entrance of crostEntrances) crostPortal(b, entrance)
  const { steps, up, taxi } = sakuraLanding
  const z = (steps.from.z + up.from.z) / 2
  umedaHangingSign(b, {
    x: steps.to.x + 0.84, y: 2.92, z, w: 4.74, h: 0.68, rot: halfPi, ceilingY: 4.02,
    theme: 'umedaTransit', name: 'Sakurabashi public descent',
    front: { jp: 'クロスト・四つ橋線', en: 'CROST / Yotsubashi Line', icons: ['stairs'], arrow: 'down', floor: 'B1' },
    back: { theme: 'jrExit', jp: 'JR大阪駅 桜橋口', en: 'Sakurabashi Gate', arrow: 'left', badges: ['JR'] },
  })
  umedaHangingSign(b, {
    x: steps.from.x - 0.78, y: -3.05, z, w: 4.48, h: 0.68, rot: -halfPi, ceilingY: CROST_CEIL_WORLD_Y,
    theme: 'jrExit', name: 'Sakurabashi stair and up belt',
    front: { jp: 'JR大阪駅 桜橋口', en: 'Sakurabashi Gate', icons: ['stairs', 'escalatorUp'], arrow: 'up', floor: '1F' },
    back: { theme: 'umedaTransit', jp: '桜橋アベニュー・四つ橋線', en: 'Sakurabashi Ave / Yotsubashi Line', arrow: 'left', badges: ['Y11'] },
  })
  umedaHangingSign(b, {
    x: taxi.from.x, y: -3.06, z: taxi.from.z - 0.76, w: 2.82, h: 0.53, rot: pi, ceilingY: CROST_CEIL_WORLD_Y,
    theme: 'jrExit', name: 'Sakurabashi street steps',
    front: { jp: '桜橋口・タクシー', en: 'Sakurabashi / Taxi', arrow: 'up', icons: ['stairs'], floor: '1F' },
    back: { theme: 'umedaTransit', jp: 'クロスト大阪', en: 'CROST Osaka', arrow: 'right', floor: 'B1' },
  })
}

function crostPortal(b: Batch, entrance: CrostEntrance) {
  const { x, top, foot, ref, flights, up, down } = entrance
  const escalator = flights.some((f) => f.moving)
  const width = escalator ? 5.6 : 3.02
  const name = 'CROST ' + ref
  const badges = ref === 68 ? ['Y11'] as const : ref === 69 ? ['M16'] as const : ['HS', 'T20'] as const
  umedaHangingSign(b, {
    x, y: ref === 68 ? 2.42 : 2.92, z: top - 0.85, w: width,
    h: ref === 68 ? 0.54 : 0.61, rot: pi, ceilingY: ref === 68 ? 2.814 : 4.02,
    theme: 'umedaTransit', name: name + ' 1F descent',
    front: {
      jp: down[0], en: down[1], floor: 'B1', arrow: 'down',
      icons: escalator ? ['stairs', 'escalatorDown'] : ['stairs'], badges,
    },
    back: { theme: 'jrExit', jp: up[0], en: up[1], floor: '1F', arrow: 'up', badges: ['JR'] },
  })
  umedaHangingSign(b, {
    x, y: CROST_B1_Y + 2.97, z: foot + 0.95, w: width, h: 0.61, rot: 0, ceilingY: CROST_CEIL_WORLD_Y,
    theme: 'jrExit', name: name + ' B1 ascent',
    front: {
      jp: up[0], en: up[1], floor: '1F', arrow: 'up',
      icons: escalator ? ['stairs', 'escalatorUp'] : ['stairs'], badges: ['JR'],
    },
    back: { theme: 'umedaTransit', jp: down[0], en: down[1], floor: 'B1', arrow: 'up', badges },
  })
}

// ----------------------------------------------------------------------------
// 2. CROST B1F Storefronts (1-15 Verified 2026 Tenants) + Wall AED + Columns
// ----------------------------------------------------------------------------
function buildShopFasciaMaterial(shop: CrostTenantSpec, w: number, h: number) {
  return signMaterial(
    `crost-fascia-${shop.id}`,
    w,
    h,
    (c, W, H) => {
      c.fillStyle = shop.bg
      c.fillRect(0, 0, W, H)
      if (shop.style === 'seven') {
        // Classic 7-Eleven Heart-in tri-stripe band
        c.fillStyle = '#e8681f'
        c.fillRect(0, 0, W, H * 0.16)
        c.fillStyle = '#0c7846'
        c.fillRect(0, H * 0.18, W, H * 0.12)
        c.fillStyle = '#d1242b'
        c.fillRect(0, H * 0.88, W, H * 0.12)
      } else if (shop.style === 'matsukiyo') {
        c.fillStyle = '#f2f0e9'
        c.fillRect(0, 0, W, H)
        c.fillStyle = '#2a2927'
        c.fillRect(W * 0.29, H * 0.18, H * 0.64, H * 0.64)
        label(c, 'マ', W * 0.29 + H * 0.32, H * 0.5, H * 0.51, '#ffe735', 860, 'center')
        label(c, shop.jp, W * 0.53, H * 0.46, H * 0.44, '#242628', 700, 'center', W * 0.32)
        label(c, 'matsukiyo', W * 0.53, H * 0.77, H * 0.19, '#454041', 640, 'center')
        return
      } else if (shop.style === 'anker') {
        // Signature bright turquoise Anker header with crisp white glow bar
        c.fillStyle = '#0090c6'
        c.fillRect(0, H * 0.86, W, H * 0.14)
      } else if (shop.style === 'mcdonalds') {
        // Red fascia with bright golden M emblem
        c.fillStyle = '#ffd22b'
        c.fillRect(0, H * 0.88, W, H * 0.12)
        label(c, 'M', W * 0.08, H * 0.48, H * 0.68, '#ffd22b', 900, 'center')
      } else {
        c.fillStyle = shop.accent
        c.fillRect(0, H * 0.88, W, H * 0.12)
      }
      label(c, shop.jp, W * 0.5, H * 0.44, H * 0.4, shop.fg, 800, 'center', W * 0.84)
      label(c, shop.en, W * 0.5, H * 0.75, H * 0.18, shop.fg, 560, 'center', W * 0.84)
    },
    {
      pxPerMeter: 220,
      maxW: 1280,
      maxH: 384,
      lit: true,
      name: `CROST #${shop.num} ${shop.jp}`,
      theme: 'osc',
      role: 'crost-fascia',
      texts: [shop.jp, shop.en],
    },
  )
}

function buildBladeSignMaterial(shop: CrostTenantSpec, w: number, h: number) {
  return signMaterial(
    `crost-blade-${shop.id}`,
    w,
    h,
    (c, W, H) => {
      c.fillStyle = shop.style === 'matsukiyo' || shop.style === 'anker' ? '#1c1f24' : shop.bg
      c.fillRect(0, 0, W, H)
      c.fillStyle = shop.accent
      c.fillRect(0, 0, 12, H)
      const ink = shop.style === 'matsukiyo' ? '#f5e214' : shop.style === 'anker' ? '#33d2ff' : shop.fg
      label(c, shop.jp, W * 0.54, H * 0.42, H * 0.36, ink, 780, 'center', W * 0.84)
      label(c, shop.en, W * 0.54, H * 0.76, H * 0.2, '#e6e8ec', 540, 'center', W * 0.84)
    },
    {
      pxPerMeter: 260,
      lit: true,
      name: `CROST blade ${shop.jp}`,
      theme: 'osc',
      role: 'crost-blade',
      texts: [shop.jp, shop.en],
    },
  )
}

function buildShopInteriorMural(shop: CrostTenantSpec, w: number, h: number, segIdx = 0) {
  return signMaterial(
    `crost-interior-${shop.id}-${segIdx}`,
    w,
    h,
    (c, W, H) => {
      if (shop.style === 'anker') {
        // Crisp minimalist white flagship tech showroom (b1_crost_east_shop09_anker.jpg)
        const g = c.createLinearGradient(0, 0, 0, H)
        g.addColorStop(0, '#ffffff')
        g.addColorStop(0.75, '#f5f8fb')
        g.addColorStop(1, '#e6ecf2')
        c.fillStyle = g
        c.fillRect(0, 0, W, H)
        // Bright recessed ceiling cove & sleek floor baseboard
        c.fillStyle = '#e2f5fc'
        c.fillRect(0, 0, W, H * 0.07)
        c.fillStyle = '#d3dbe3'
        c.fillRect(0, H * 0.92, W, H * 0.08)
        // Center architectural feature wall with glowing ANKER wordmark
        const cx0 = W * 0.31
        const cw = W * 0.38
        c.fillStyle = '#ffffff'
        c.fillRect(cx0, H * 0.1, cw, H * 0.78)
        c.strokeStyle = '#bce9f8'
        c.lineWidth = 4
        c.strokeRect(cx0 + 2, H * 0.1, cw - 4, H * 0.78)
        label(c, 'ANKER', W * 0.5, H * 0.34, H * 0.16, '#00a6dd', 860, 'center', cw * 0.78)
        label(c, 'CHARGING · SOUNDCORE · EUFY', W * 0.5, H * 0.52, H * 0.052, '#4d6575', 660, 'center', cw * 0.84)
        // Center illuminated white tech display credenza
        c.fillStyle = '#eef3f8'
        c.fillRect(cx0 + cw * 0.12, H * 0.64, cw * 0.76, H * 0.24)
        c.fillStyle = '#00a6dd'
        c.fillRect(cx0 + cw * 0.12, H * 0.64, cw * 0.76, 6)
        // Flanking left & right organized white tech product wall bays
        for (const [bx, title, colors] of [
          [W * 0.03, 'CHARGING', ['#1e242c', '#00a6dd', '#3c4552', '#e9eff4']],
          [W * 0.72, 'SOUNDCORE', ['#222832', '#0088ba', '#495362', '#dde6ee']],
        ] as const) {
          const bw = W * 0.25
          c.fillStyle = '#fbfdff'
          c.fillRect(bx, H * 0.1, bw, H * 0.78)
          c.fillStyle = '#00a6dd'
          c.fillRect(bx, H * 0.1, bw, H * 0.08)
          label(c, title, bx + bw * 0.5, H * 0.145, H * 0.048, '#ffffff', 760, 'center', bw * 0.86)
          for (let r = 0; r < 4; r++) {
            const sy = H * (0.26 + r * 0.15)
            c.fillStyle = '#d6e1ea'
            c.fillRect(bx + 10, sy + H * 0.08, bw - 20, 4)
            for (let k = 0; k < 5; k++) {
              const px = bx + 16 + k * ((bw - 32) / 5)
              c.fillStyle = colors[(r + k) % colors.length]
              c.fillRect(px, sy, (bw - 44) / 5 - 6, H * 0.075)
            }
          }
        }
        return
      }

      if (shop.style === 'matsukiyo') {
        // Bright Japanese drugstore cosmetics & pharmacy interior (b1_crost_west_shop11_matsukiyo.jpg)
        c.fillStyle = '#fafaf5'
        c.fillRect(0, 0, W, H)
        c.fillStyle = '#ffffff'
        c.fillRect(0, 0, W, H * 0.12)
        // Continuous yellow/navy aisle category header strip inside store
        const cats = ['COSMETICS', 'SKINCARE', 'PHARMACY', 'TAX FREE']
        const cols = 4
        const cw = W / cols
        for (let i = 0; i < cols; i++) {
          const x = i * cw
          c.fillStyle = i % 2 === 0 ? '#16307a' : '#f2dd00'
          c.fillRect(x + 8, H * 0.12, cw - 16, H * 0.1)
          label(c, cats[(i + segIdx) % cats.length], x + cw * 0.5, H * 0.175, H * 0.056, i % 2 === 0 ? '#f5e214' : '#122868', 800, 'center', cw * 0.84)
          // Bright backlit white pharmacy shelving bay with colorful packaging & yellow price strips
          c.fillStyle = '#f3f5f8'
          c.fillRect(x + 10, H * 0.24, cw - 20, H * 0.68)
          const palette = ['#f06292', '#42a5f5', '#66bb6a', '#ffca28', '#ef5350', '#ab47bc', '#26c6da']
          for (let r = 0; r < 5; r++) {
            const sy = H * (0.28 + r * 0.125)
            c.fillStyle = '#f2dd00'
            c.fillRect(x + 14, sy + H * 0.09, cw - 28, 5)
            for (let k = 0; k < 6; k++) {
              const px = x + 18 + k * ((cw - 36) / 6)
              c.fillStyle = palette[(i * 3 + r * 2 + k) % palette.length]
              c.fillRect(px, sy + 4, (cw - 48) / 6 - 3, H * 0.08)
            }
          }
        }
        return
      }

      if (shop.style === 'suitSelect') {
        // Warm walnut tailoring showroom with lit shirt cubbies & dark suit racks
        c.fillStyle = '#4c3221'
        c.fillRect(0, 0, W, H)
        c.fillStyle = '#6c4930'
        for (let x = 0; x < W; x += W / 8) {
          c.fillRect(x + 4, H * 0.08, W / 8 - 8, H * 0.84)
        }
        c.fillStyle = '#fff0d2'
        c.fillRect(0, H * 0.04, W, H * 0.04)
        for (let i = 0; i < 6; i++) {
          const x = W * (0.04 + i * 0.155)
          const bw = W * 0.13
          c.fillStyle = '#3a2417'
          c.fillRect(x, H * 0.14, bw, H * 0.72)
          for (let r = 0; r < 4; r++) {
            const sy = H * (0.18 + r * 0.16)
            c.fillStyle = i < 3 ? (r % 2 === 0 ? '#f4f6f9' : '#cfe2f2') : r % 2 === 0 ? '#232833' : '#343b4a'
            c.fillRect(x + 8, sy, bw - 16, H * 0.11)
          }
        }
        return
      }

      if (shop.style === 'seven') {
        c.fillStyle = '#f5f8f5'
        c.fillRect(0, 0, W, H)
        c.fillStyle = '#e8681f'
        c.fillRect(0, H * 0.08, W, H * 0.045)
        c.fillStyle = '#0c7846'
        c.fillRect(0, H * 0.125, W, H * 0.035)
        c.fillStyle = '#d1242b'
        c.fillRect(0, H * 0.16, W, H * 0.025)
        const bays = 5
        const bw = (W - 40) / bays
        const drinks = ['#2da65b', '#e67324', '#2c82d4', '#d83838', '#f2c830']
        for (let i = 0; i < bays; i++) {
          const x = 20 + i * bw
          c.fillStyle = '#e7f5f2'
          c.fillRect(x + 6, H * 0.22, bw - 12, H * 0.68)
          for (let r = 0; r < 4; r++) {
            const sy = H * (0.28 + r * 0.145)
            c.fillStyle = drinks[(i + r) % drinks.length]
            c.fillRect(x + 14, sy, bw - 28, H * 0.085)
          }
        }
        return
      }

      if (shop.style === 'camera') {
        c.fillStyle = '#262930'
        c.fillRect(0, 0, W, H)
        c.fillStyle = '#c7a467'
        c.fillRect(0, H * 0.08, W, 6)
        label(c, 'CAMERA & LENS GALLERY', W * 0.5, H * 0.17, H * 0.065, '#f4ebd8', 700, 'center', W * 0.85)
        for (let i = 0; i < 4; i++) {
          const x = W * (0.05 + i * 0.23)
          const bw = W * 0.19
          c.fillStyle = '#383d46'
          c.fillRect(x, H * 0.26, bw, H * 0.58)
          c.fillStyle = '#fff0d4'
          c.fillRect(x + 6, H * 0.28, bw - 12, 5)
          for (let r = 0; r < 3; r++) {
            c.fillStyle = '#181a1f'
            c.fillRect(x + bw * 0.2, H * (0.36 + r * 0.16), bw * 0.6, H * 0.09)
          }
        }
        return
      }

      if (shop.style === 'mcdonalds' || shop.style === 'diningRed') {
        c.fillStyle = shop.style === 'mcdonalds' ? '#633724' : '#583524'
        c.fillRect(0, 0, W, H)
        // Warm timber slats + illuminated digital menu boards
        c.fillStyle = '#7c4c33'
        for (let x = 0; x < W; x += 36) {
          c.fillRect(x, 0, 14, H)
        }
        for (let i = 0; i < 3; i++) {
          const x = W * (0.08 + i * 0.29)
          const bw = W * 0.25
          c.fillStyle = '#1f1d1d'
          c.fillRect(x, H * 0.14, bw, H * 0.34)
          c.fillStyle = shop.style === 'mcdonalds' ? '#ffd22b' : '#f4cf82'
          c.fillRect(x + 8, H * 0.17, bw - 16, H * 0.07)
          c.fillStyle = '#f8efe2'
          c.fillRect(x + 12, H * 0.28, bw - 24, H * 0.04)
          c.fillRect(x + 12, H * 0.36, bw * 0.65, H * 0.04)
        }
        c.fillStyle = '#e9dcc8'
        c.fillRect(0, H * 0.58, W, H * 0.42)
        return
      }

      // Clean bright category-matched retail/salon/clinic interior for remaining CROST shops
      const isDarkLux = shop.style === 'watch' || shop.style === 'buysell'
      const wallBg =
        shop.style === 'dental' || shop.style === 'qbHouse'
          ? '#f2f7fa'
          : shop.style === 'relax'
            ? '#ebe4d6'
            : isDarkLux
              ? '#2a262c'
              : '#f2eadf'
      c.fillStyle = wallBg
      c.fillRect(0, 0, W, H)
      c.fillStyle = isDarkLux ? '#d4af65' : shop.accent
      c.fillRect(0, H * 0.06, W, 6)
      const cols = Math.max(3, Math.round(w / 1.9))
      const bw = (W - 40) / cols
      for (let i = 0; i < cols; i++) {
        const x = 20 + i * bw
        c.fillStyle = isDarkLux ? '#3b353e' : '#ffffff'
        c.fillRect(x + 8, H * 0.16, bw - 16, H * 0.66)
        c.fillStyle = isDarkLux ? '#ffe8b8' : '#e4eef4'
        c.fillRect(x + 14, H * 0.19, bw - 28, 6)
        for (let r = 0; r < 3; r++) {
          c.fillStyle = isDarkLux ? '#c7a467' : shop.bg
          c.globalAlpha = 0.72
          c.fillRect(x + 22, H * (0.3 + r * 0.16), bw - 44, H * 0.08)
          c.globalAlpha = 1
        }
      }
    },
    {
      pxPerMeter: 160,
      maxW: 1024,
      lit: true,
      name: `CROST interior ${shop.jp} #${segIdx + 1}`,
      theme: 'osc',
      role: 'shop-interior',
      texts: [],
    },
  )
}

function buildTaxFreePillar(b: Batch, shop: CrostTenantSpec, faceZ: number) {
  // Signature glowing yellow right-end "マ TAX FREE" pillar accent
  b.block(shop.x1 - 0.52, 1.4, faceZ - 0.04, 0.92, 2.72, 0.14, matsukiyoYellow, glow)
  const mkPillarMat = signMaterial(
    'crost-matsukiyo-taxfree-pillar',
    0.86,
    2.6,
    (c, W, H) => {
      c.fillStyle = '#f2dd00'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#15307a'
      c.fillRect(W * 0.12, H * 0.1, W * 0.76, W * 0.76)
      label(c, 'マ', W * 0.5, H * 0.1 + W * 0.4, W * 0.56, '#f5e214', 860, 'center')
      c.fillStyle = '#15307a'
      c.fillRect(W * 0.08, H * 0.44, W * 0.84, H * 0.14)
      label(c, 'TAX FREE', W * 0.5, H * 0.515, H * 0.062, '#ffffff', 820, 'center', W * 0.76)
      label(c, 'DRUG', W * 0.5, H * 0.68, H * 0.06, '#15307a', 780, 'center', W * 0.8)
      label(c, 'COSMETICS', W * 0.5, H * 0.77, H * 0.052, '#15307a', 720, 'center', W * 0.84)
    },
    { pxPerMeter: 280, lit: true, name: 'Matsukiyo TAX FREE Pillar', theme: 'osc', role: 'shop-art', texts: ['TAX FREE'] },
  )
  b.wall(shop.x1 - 0.52, 1.4, faceZ + 0.055, 0.86, 2.6, 0, mkPillarMat)
}

function pharmacyArt(parent: T.Group) {
  const { room, columns, stands, checkout, stock } = crostPharmacy
  const root = new Shop(parent)
  const b = root.at(room.site)
  shell(b, room, 0xf3f0e8, 0xf4f4f1, 0x96948d, 2.79)
  b.block(0, 0.019, -room.d / 2, room.w - 0.2, 0.024, room.d - 0.01, 0xe3e1d6)
  for (const u of [-15, -10, -5, 0, 5, 10, 15]) {
    for (const v of [-1.3, -3.06, -4.8]) {
      b.block(u, 3.37, v, 3.94, 0.06, 0.24, 0xa9a9a1, steel)
      b.block(u, 3.33, v, 3.85, 0.03, 0.16, 0xe5f5ff, glow)
    }
  }
  const promo = print(256, 420, (c,w,h) => {
    c.fillStyle='#11337b'
    c.fillRect(0,0,w,h)
    c.fillStyle='#ffe12d'
    c.fillRect(0,0,w,110)
    label(c,'免税',128,55,78,'#1b316b',820,'center')
    label(c,'TAX FREE',128,154,42,'#fff',740,'center')
    for(const [j,word] of ['医薬品', 'COSMETICS', '日用品'].entries()){
      c.fillStyle='#fffcea'
      c.fillRect(18,201+j*69,220,57)
      label(c,word,128,230+j*69,28,'#1b316b',670,'center')
    }
  })
  for (const [i,col] of columns.entries()) {
    const p = b.at(col)
    p.block(0, room.h / 2 + 0.08, 0, col.w, room.h - 0.16, col.d, 0xdad8d1)
    p.block(0, 0.08, 0, col.w + 0.02, 0.16, col.d + 0.02, crostTrimDark, steel)
    p.block(0,1.56,0.34,0.59,1.01,0.06,0x333232,steel)
    p.stamp(i % 2 ? promo : plaque('肌', 'SKIN CARE', '#ac4864', '#fff4ea', 224, 360), 0, 1.56, 0.382, 0.54, 0.91)
  }
  const colors = [0x5caac9, 0xeb94a7, 0x748fbb, 0x94c6aa, 0xf0ba5b, 0xece1c1]
  const categories = ['医薬品', 'ヘルスケア', 'スキンケア', 'コスメ', '日用品', 'ヘアケア']
  const rng = random(11067)
  const wall = b.at(stock)
  wall.block(0, 1.25, 0, stock.w, 2.48, stock.d - 0.04, 0xebe9e5)
  const bay = (stock.w - 0.08) / 12
  const packs = ['Pure', 'MORI', '潤', 'CLEAR', '彩', 'C+'].map((name, i) => print(130, 160, (c,w,h) => {
    c.fillStyle = '#' + colors[i].toString(16)
    c.fillRect(0,0,w,h)
    c.fillStyle = '#fffdf1'
    c.fillRect(0,21,w,71)
    label(c,name,w/2,53,31,'#303133',760,'center',w-14)
    c.fillRect(14,113,w-28,4)
    c.fillRect(24,124,w-48,3)
    c.fillRect(34,135,w-68,3)
  }))
  const shelfLabel = plaque('おすすめ', 'PICK UP', '#ffe340', '#13296a', 128, 64)
  for (let i = 0; i < 12; i++) {
    const u = (i - 5.5) * bay
    wall.stamp(plaque(categories[i % 6], '', '#173682', '#fff36d'), u, 2.31, 0.391, bay - 0.04, 0.31)
    for (let j = 0; j < 6; j++) {
      const y = 0.24 + j * 0.312
      wall.block(u, y, 0.36, bay - 0.018, 0.042, 0.14, 0xf1f0eb)
      for (let k = 0; k < 7; k++) {
        const x = u + (k - 3) * bay / 7, index = (i + (k >> 1) + j * 2) % 6
        const height = 0.17 + rng() * 0.073
        for (const sign of [-1,1]) {
          const px = x + sign * bay / 28
          wall.block(px, y + 0.023 + height / 2, 0.39, bay / 14 - 0.015, height, 0.061, colors[index])
          wall.stamp(packs[index],px,y+0.023+height/2,0.425,bay/14-0.017,height)
        }
      }
    }
  }
  for (const f of stands) {
    const s = b.at(f)
    s.block(0, 0.12, 0, f.w, 0.22, f.d, 0x303239, steel)
    s.block(0, 0.77, 0, f.w, 1.2, 0.073, 0xe9e6de)
    for (let j = 0; j < 4; j++) {
      const y = 0.25 + 0.283 * j
      s.block(0, y, 0, f.w, 0.043, f.d, 0xeae9e4)
      for (const side of [-1, 1]) {
        s.block(0, y, side * 0.433, f.w, 0.046, 0.01, matsukiyoYellow)
        for (let k = 0; k < 10; k++) {
          const x = (k - 4.5) * 0.195, h = 0.14 + rng() * 0.084
          const index = (Math.floor(k / 3) + j + Math.round(Math.abs(f.x))) % 6
          if ((index+j)%3 === 0) {
            s.round(x,y+0.096,side*0.31,0.126,0.146,colors[index])
            s.round(x,y+0.2,side*0.31,0.075,0.061,0xf4eeec)
            s.round(x,y+0.222,side*0.31,0.08,0.018,0x29365b)
          } else {
            s.block(x, y + h / 2 + 0.024, side * 0.31, 0.165, h, 0.17, colors[index])
            s.stamp(packs[index],x,y+h/2+0.024,side*0.399,0.16,h,side>0?0:Math.PI)
          }
          if (k===2 || k===7) s.stamp(shelfLabel,x,y-0.018,side*0.441,0.148,0.074,side>0?0:Math.PI)
        }
      }
    }
    s.block(0, 1.37, 0, f.w, 0.04, f.d, 0xfef8ec)
    s.block(-f.w / 2, 0.78, 0, 0.052, 1.11, f.d - 0.03, 0xebece9)
    s.stamp(promo,-f.w / 2 - 0.029,0.78,0,0.61,1.02,-halfPi)
  }
  const till = b.at(checkout)
  till.block(0, 0.52, 1.1, checkout.w, 1.02, 0.94, matsukiyoNavy)
  for (const side of [-1, 1]) till.block(side * 1.57, 0.51, -0.46, 0.2, 1.02, 2.24, matsukiyoNavy)
  till.block(0, 1.03, 1.1, checkout.w, 0.065, 0.96, 0xebeae8)
  terminal(till, -0.67, 1.0625, 1.09, plaque('レジ', 'CHECKOUT', '#152b78'))
  till.stamp(plaque('お会計', 'CHECKOUT', '#ffe932', '#142d7c'), 0, 0.59, 1.59, 1.75, 0.35)
  return root.compile()
}

function buildShopInteriorProps(b: Batch, shop: CrostTenantSpec, cx: number, w: number, faceZ: number) {
  if (shop.style === 'matsukiyo') {
    buildTaxFreePillar(b, shop, faceZ)
    return
  }
  const backZ = faceZ - 1.35
  const rng = random(202600 + shop.num * 97)

  // Clean structural backing wall + crisp illuminated showroom interior mural (ZERO raw concrete!)
  const backTone =
    shop.style === 'suitSelect'
      ? 0x4b3220
      : shop.style === 'anker' || shop.style === 'dental' || shop.style === 'qbHouse'
        ? 0xf7f9fb
        : shop.style === 'seven'
          ? 0xfaf9f2
          : shop.style === 'diningRed' || shop.style === 'mcdonalds'
            ? 0x623524
            : 0xebe3d5
  b.block(cx, 1.48, backZ, w - 0.24, 2.86, 0.14, backTone, brightWhiteWallMat)
  const muralW = Math.max(1.6, w - 0.28)
  const muralSegs = muralW > 9.5 ? Math.ceil(muralW / 7.5) : 1
  const mSpan = muralW / muralSegs
  for (let s = 0; s < muralSegs; s++) {
    const mx = shop.x0 + 0.14 + (s + 0.5) * mSpan
    b.wall(mx, 1.46, backZ + 0.095, mSpan - 0.02, 2.74, 0, buildShopInteriorMural(shop, mSpan - 0.02, 2.74, s))
  }
  // Bright interior floor pad (hides B1 floor seam inside open showrooms) & top showroom wash light
  b.block(cx, 0.04, faceZ - 0.68, w - 0.28, 0.06, 1.24, shop.style === 'suitSelect' ? warmOak : 0xedeae2, brightWhiteWallMat)
  b.block(cx, 2.74, faceZ - 0.65, w - 0.36, 0.05, 0.22, shop.style === 'anker' || shop.style === 'dental' ? 0xf2fbff : 0xfff0d2, glow)

  if (shop.style === 'anker') {
    // Signature Anker Store turquoise portal & crisp white flagship interior (b1_crost_east_shop09_anker.jpg)
    const portalW = w * 0.58
    const sideW = (w - portalW) / 2
    // Full-height turquoise portal surround + twin slender turquoise mullions
    b.block(cx, 2.78, faceZ - 0.06, portalW + 0.36, 0.22, 0.22, ankerCyan, steel)
    for (const s of [-1, 1]) {
      b.block(cx + s * (portalW / 2 + 0.1), 1.4, faceZ - 0.06, 0.24, 2.76, 0.22, ankerCyan, steel)
      b.block(cx + s * (portalW * 0.18), 1.38, faceZ - 0.05, 0.11, 2.68, 0.11, ankerCyan, steel)
      // Flanking illuminated vitrine windows with warm champagne-gold textured mosaic wall + cyan ANKER square
      const wx = cx + s * (portalW / 2 + sideW / 2 + 0.08)
      const vitW = Math.max(1.2, sideW - 0.24)
      b.block(wx, 0.42, faceZ - 0.12, vitW, 0.84, 0.34, 0xf6f6f2, brightWhiteWallMat)
      b.block(wx, 0.06, faceZ - 0.06, vitW - 0.08, 0.04, 0.1, 0xf2fbff, glow)
      const mosaicMat = signMaterial(
        `crost-anker-vitrine-mosaic-${s > 0 ? 'e' : 'w'}`,
        vitW - 0.1,
        1.56,
        (c, W, H) => {
          const g = c.createLinearGradient(0, 0, 0, H)
          g.addColorStop(0, '#e5d4a6')
          g.addColorStop(0.5, '#d7c187')
          g.addColorStop(1, '#c5ab6f')
          c.fillStyle = g
          c.fillRect(0, 0, W, H)
          // Architectural champagne-gold geometric relief tile mosaic
          const cell = 34
          for (let y = 0; y < H; y += cell) {
            for (let x = 0; x < W; x += cell) {
              c.fillStyle = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0 ? 'rgba(255,248,224,0.28)' : 'rgba(130,104,54,0.18)'
              c.fillRect(x + 2, y + 2, cell - 4, cell - 4)
            }
          }
          c.strokeStyle = 'rgba(255,250,235,0.45)'
          c.lineWidth = 2
          c.strokeRect(4, 4, W - 8, H - 8)
        },
        { pxPerMeter: 220, lit: true, name: 'Anker champagne mosaic vitrine', theme: 'osc', role: 'shop-art', texts: [] },
      )
      b.wall(wx, 1.62, faceZ - 0.14, vitW - 0.1, 1.56, 0, mosaicMat)
      const sqW = Math.min(0.92, vitW * 0.6)
      const ankerBadge = signMaterial(
        'crost-anker-vitrine-square',
        sqW,
        sqW,
        (c, W, H) => {
          c.fillStyle = '#00b4e8'
          c.fillRect(0, 0, W, H)
          c.strokeStyle = '#ffffff'
          c.lineWidth = 10
          c.strokeRect(8, 8, W - 16, H - 16)
          label(c, 'ANKER', W * 0.5, H * 0.52, H * 0.24, '#ffffff', 820, 'center', W * 0.84)
        },
        { pxPerMeter: 320, lit: true, name: 'Anker display tile', theme: 'osc', role: 'shop-art', texts: ['ANKER'] },
      )
      b.wall(wx, 1.62, faceZ - 0.02, sqW, sqW, 0, ankerBadge)
    }
    // Twin turquoise interior display kiosks + crisp white minimalist product demo tables inside open portal
    for (const s of [-1, 1]) {
      b.block(cx + s * 1.15, 0.72, faceZ - 0.62, 0.54, 1.44, 0.44, ankerCyan, steel)
      b.block(cx + s * 1.15, 1.48, faceZ - 0.62, 0.58, 0.07, 0.48, 0xffffff, glow)
      // Sleek white retail demo table beside each kiosk with dark tech product pads
      b.block(cx + s * 2.05, 0.44, faceZ - 0.76, 1.02, 0.82, 0.56, 0xf8fafc, brightWhiteWallMat)
      b.block(cx + s * 2.05, 0.87, faceZ - 0.76, 1.06, 0.04, 0.6, ankerCyan, glow)
      b.block(cx + s * 2.05, 0.94, faceZ - 0.76, 0.76, 0.09, 0.34, 0x262c36, steel)
    }
    return
  }

  if (shop.style === 'suitSelect') {
    // Rich walnut interior with folded shirt shelves & suit rails (b1_crost_east_shop04_suitselect.jpg)
    // Central warm walnut showcase table
    b.block(cx, 0.46, faceZ - 0.66, 2.2, 0.82, 0.74, walnutWood, solid)
    b.block(cx, 0.89, faceZ - 0.66, 2.26, 0.05, 0.78, 0xc79d6c, steel)
    for (let k = -2; k <= 2; k++) {
      b.block(cx + k * w / 6, 2.74, faceZ - 0.68, 0.12, 0.05, 1.16, crostTrimDark, steel)
      b.block(cx + k * w / 6, 2.74, faceZ - 0.68, 0.12, 0.05, 1.16, crostTrimDark, steel)
      b.block(cx + k * 2.0, 2.71, faceZ - 0.68, 0.06, 0.025, 1.08, 0xfff0d0, glow)
    }
    // Flanking walnut cubbies with folded white/light-blue shirts & tailored suit rails
    for (let x = shop.x0 + 0.9; x <= shop.x1 - 1.43; x += 1.55) {
      b.block(x, 1.38, backZ + 0.32, 0.08, 2.38, 0.42, walnutWood, solid)
      for (const h of [0.72, 1.18, 1.64, 2.1]) {
        b.block(x + 0.68, h, backZ + 0.32, 1.32, 0.05, 0.36, walnutWood, solid)
        const shirtCol = x < cx ? (Math.round(h * 10) % 2 === 0 ? 0xf4f6f9 : 0xc6ddf0) : 0x262b35
        b.block(x + 0.68, h + 0.14, backZ + 0.32, 1.16, 0.22, 0.28, shirtCol, brightWhiteWallMat)
      }
    }
    return
  }

  if (shop.style === 'seven') {
    // Bright convenience store beverage chillers & checkouts
    for (let x = shop.x0 + 1.1; x <= shop.x1 - 1.1; x += 2.0) {
      b.block(x, 1.25, backZ + 0.28, 1.76, 2.15, 0.34, 0xeef8f4, glow)
      for (const h of [0.55, 0.95, 1.35, 1.75]) {
        b.block(x, h, backZ + 0.4, 1.66, 0.14, 0.18, [0x29a359, 0xe86c25, 0x2b84d4, 0xd83232][Math.floor(h * 3) % 4], brightWhiteWallMat)
      }
    }
    return
  }

  // Generic rich retail/dining interior counters & warm-lit display shelves
  const bays = Math.max(2, Math.floor(w / 2.6))
  const step = (w - 0.6) / bays
  for (let i = 0; i < bays; i++) {
    const bx = shop.x0 + 0.3 + (i + 0.5) * step
    const counterColor =
      shop.style === 'diningRed' || shop.style === 'mcdonalds'
        ? walnutWood
        : shop.style === 'buysell' || shop.style === 'watch'
          ? 0x2d2a2e
          : 0xebe3d5
    b.block(bx, 0.48, faceZ - 0.58, step - 0.34, 0.92, 0.56, counterColor, matteStoneMat)
    b.block(bx, 0.96, faceZ - 0.58, step - 0.28, 0.05, 0.6, 0xf6f1e6, brightWhiteWallMat)
    b.block(bx, 1.24, faceZ - 0.58, step - 0.48, 0.44, 0.4, shop.style === 'diningRed' ? 0xe5a258 : 0xd8cfc0, brightWhiteWallMat)
    if (shop.style === 'diningRed') {
      // Warm traditional noren valance panels hanging across upper doorway
      b.block(bx, 2.38, faceZ - 0.14, step - 0.22, 0.56, 0.04, shop.num === 14 ? 0x8e1f1f : 0xc4482a, matteStoneMat)
    }
  }
}

function southCorner(parent: T.Group) {
  const root = new Shop(parent)
  const { room: salon, fittings: [ticket, bench, service] } = crostQb
  const q = root.at(salon.site)
  const ink = 0x202630
  shell(q, salon, 0xf0efea, 0xf3f4f1, ink, 2.257)
  q.block(0, 0.012, -salon.d/2, salon.w-0.13, 0.026, salon.d-0.02, 0xd2d4d4)
  q.block(1.257, 1.239, -0.072, 0.622, 2.476, 0.1, 0x45484c)
  q.stamp(plaque('QB','HOUSE','#162a45','#fff',196,206), 1.257,1.5,-0.012,0.51,0.538)
  q.block(-0.383,2.385,0.394,0.083,0.306,0.831,ink,steel)
  const blade = plaque('QB HOUSE','','#18283b','#fff',354,118)
  for (const side of [-1,1]) q.stamp(blade,-0.383+side*0.05,2.385,0.394,0.802,0.268,side*halfPi)
  q.block(-1.216,1.895,-0.057,0.156,0.49,0.183,ink,steel)
  for (const [i, col] of [0x30594c,0xffb313,0x6b2827].entries())
    q.oval(-1.216,1.744+i*0.15,0.033,0.118,0.118,0.052,col,i===1?glow:solid)
  const box = q.at(ticket)
  box.block(0,0.802,0,ticket.w,1.604,ticket.d,0xe5eaf0,steel)
  box.block(0,1.286,0.298,0.48,0.33,0.032,ink)
  box.stamp(plaque('ご利用券','TICKET','#015e99'),0,1.285,0.32,0.422,0.2)
  for (const y of [0.822,0.944]) box.block(-0.016,y,0.3,0.29,0.041,0.042,ink)
  const waiting = q.at(bench)
  waiting.block(0,0.231,0,0.48,0.402,bench.d-0.03,0x867761)
  for (const seat of qbSeats) {
    const z = salon.site.x - seat.x - bench.z
    waiting.soft(0,seat.height-0.06,z,0.59,0.12,0.695,qbBlue)
    waiting.soft(0.238,0.769,z,0.116,0.59,0.69,0x506f8d)
  }
  q.block(0,1.235,service.z+service.d/2,service.w,2.46,0.054,0xcce1ed,shopGlass)
  for (let i=0;i<4;i++) {
    const z = -7.56-i*1.89
    q.block(-1.352,1.125,z,0.208,2.178,1.72,0xac8966)
    q.block(-1.238,1.485,z,0.041,1.087,0.963,0xd9edfa,glow)
    q.round(0.037,0.249,z,0.426,0.495,0xb3b9bf,steel)
    q.soft(0.038,0.655,z,0.77,0.32,0.71,ink)
    q.soft(0.376,0.972,z,0.162,0.682,0.689,ink)
  }
  for (let z=-0.74;z>-salon.d;z-=2.13) q.block(-0.17,2.432,z,1.359,0.033,0.159,0xf0faff,glow)

  const { room, fittings:[rack, ...stands] } = crostShirts
  const b = root.at(room.site)
  shell(b, room, 0xe0d6c6, 0xfff7ec, 0x50433e, 2.69)
  b.block(0,0.016,-room.d/2,room.w-0.16,0.024,room.d-0.01,0xbb9272)
  const linen = [0xeff5f8,0x657187,0xb4c6da,0xf4f2e7,0xbc959e,0x324455]
  const collar = print(128,128,c => {
    c.fillStyle='#36343663'
    c.beginPath()
    c.moveTo(31,0); c.lineTo(64,39); c.lineTo(97,0); c.fill()
    c.fillStyle='#f5f3f1bd'
    c.beginPath()
    c.moveTo(20,13); c.lineTo(31,0); c.lineTo(64,37); c.lineTo(41,55); c.fill()
    c.beginPath()
    c.moveTo(108,13); c.lineTo(97,0); c.lineTo(64,37); c.lineTo(87,55); c.fill()
    c.fillRect(61,39,5,89)
    c.fillStyle='#eae7df'
    c.fillRect(79,82,32,19)
    c.fillStyle='#353c45'
    for (const y of [48,76,104]) c.fillRect(62,y,3,3)
    label(c,'SLIM',95,92,10,'#384a5b',700,'center')
  })
  const r = b.at(rack)
  r.block(0,1.251,-0.176,rack.w,2.49,0.13,walnutWood)
  for (let i=0;i<12;i++) {
    const x = (i-5.5)*1.149
    for (const h of [0.224,0.753,1.282,1.811]) {
      r.block(x,h,0,1.136,0.043,0.49,0x927158)
      for (let j=-1;j<=1;j++) {
        const tone = linen[(i*3+j+Math.floor(h*4.4)+1)%linen.length]
        r.block(x+j*0.348,h+0.184,0.061,0.322,0.314,0.328,tone)
        r.stamp(collar,x+j*0.348,h+0.184,0.23,0.319,0.311)
      }
    }
    r.block(x-0.569,1.271,0,0.04,2.398,0.49,walnutWood)
    b.block(x,3.049,-1.67,0.71,0.041,0.11,0xfff7d8,glow)
  }
  for (const [i,f] of stands.entries()) {
    const s = b.at(f)
    s.block(0,0.127,0,f.w,0.216,f.d,0x49352a)
    for (const k of [-0.647,0.647]) s.block(k,0.761,0,0.04,1.096,0.04,ink,steel)
    s.block(0,1.298,0,1.35,0.041,0.04,ink,steel)
    for (let j=0;j<10;j++) {
      const x=(j-4.5)*0.116
      s.block(x,0.802,0,0.102,0.757,0.416,linen[(i+j)%linen.length])
      s.block(x,1.22,0,0.069,0.099,0.15,0xc9ac82)
    }
  }
  b.block(0,3.19,-0.08,room.w,0.89,0.237,ink)
  b.stamp(plaque('TOKYO SHIRTS','BRICK HOUSE','#242c3c','#fff',1040,128),0,3.18,0.054,5.6,0.69)
  const { lower, passage } = southReturn
  root.block(passage.x0-0.053,1.79,48.52,0.093,3.578,6.55,walnutWood)
  root.block(passage.x0-0.017,1.52,48.47,0.054,1.62,3.87,0x302722)
  root.stamp(plaque('SUIT SELECT','CROST OSAKA','#3e3029','#e7ccac'),passage.x0+0.021,1.52,48.47,2.04,0.49,halfPi)
  root.block(lower.from.x,2.657,48.38,2*lower.w+0.084,0.113,6.21,0xe6e4de)
  for (const z of [46.22,48.33,50.44]) root.block(lower.from.x,2.586,z,0.8,0.029,0.096,0xf8f6e7,glow)
  return root.compile()
}

function buildCrostStorefronts(b: Batch) {
  const ceilY = CROST_CEIL_LOCAL_Y

  for (const shop of crostTenants) {
    if (shop === crostQb.shop || shop === crostShirts.shop) continue
    const w = shop.x1 - shop.x0
    const d = shop.z1 - shop.z0
    const cx = (shop.x0 + shop.x1) / 2
    const faceZ = shop.z1

    // Opaque structural back core behind recessed showroom (prevents any light leak)
    if (shop.id !== crostPharmacy.room.id)
      b.block(cx, ceilY / 2, shop.z0 + (d - 1.45) / 2, w - 0.04, ceilY, Math.max(0.5, d - 1.45), 0x3b3835, solid)

    // Left & right brushed architectural dividing piers
    for (const px of [shop.x0 + 0.11, shop.x1 - 0.11]) {
      b.block(px, ceilY / 2, faceZ - 0.16, 0.22, ceilY, 0.36, crostPierBeige, matteStoneMat)
      b.block(px, 0.12, faceZ - 0.16, 0.24, 0.24, 0.4, crostTrimDark, steel)
    }

    // Upper illuminated fascia bulkhead (y in [2.82, 3.68]), segmented cleanly for wide shops
    // (<= 9 m per fascia panel -> razor-sharp 4K lettering & < 3% canvas aspect ratio error)
    const fasciaH = 0.72
    const fasciaY = 3.22
    const totalFasciaW = Math.max(1.8, w - 0.34)
    const fasciaSegs = totalFasciaW > 10.0 ? Math.ceil(totalFasciaW / 8.8) : 1
    const segSpan = totalFasciaW / fasciaSegs
    const segW = fasciaSegs > 1 ? segSpan - 0.16 : totalFasciaW
    b.block(cx, 3.24, faceZ - 0.14, w - 0.04, 0.86, 0.34, crostTrimDark, steel)
    const fasciaMat = buildShopFasciaMaterial(shop, segW, fasciaH)
    for (let s = 0; s < fasciaSegs; s++) {
      const sx = shop.x0 + 0.17 + (s + 0.5) * segSpan
      b.wall(sx, fasciaY, faceZ + 0.055, segW, fasciaH, 0, fasciaMat)
    }

    // Storefront glass glazing (proud of interior, inset from pier front)
    if (shop.style !== 'anker' && shop.id !== crostPharmacy.room.id) {
      const mullions = Math.max(2, Math.round(w / 2.8))
      for (let m = 1; m < mullions; m++) {
        const mx = shop.x0 + (w * m) / mullions
        b.block(mx, 1.42, faceZ - 0.05, 0.065, 2.82, 0.08, crostTrimDark, steel)
      }
      b.block(cx, 1.42, faceZ - 0.07, w - 0.28, 2.78, 0.04, 0xaad0db, shopGlass)
      b.block(cx, 0.09, faceZ - 0.06, w - 0.28, 0.18, 0.1, crostTrimDark, steel)
      b.block(cx, 2.81, faceZ - 0.06, w - 0.28, 0.08, 0.1, crostTrimDark, steel)
    }

    // Bespoke 3D interior props & merchandising
    buildShopInteriorProps(b, shop, cx, w, faceZ)

    // Projecting double-sided perpendicular blade sign mounted cleanly on the left dividing pier
    // strictly below the 2.82 m fascia bulkhead (zero occlusion of fascia lettering, ZERO DoubleSide)
    const bladeX = shop.x0 + 0.14
    const bladeZ = faceZ + 0.44
    const bladeY = 2.66
    const bw = 0.72
    const bh = 0.28
    b.block(bladeX, bladeY, bladeZ, 0.07, bh + 0.04, bw + 0.04, crostTrimDark, steel)
    b.block(bladeX, bladeY, faceZ + 0.06, 0.05, 0.08, 0.18, crostSilver, steel)
    const bladeMat = buildBladeSignMaterial(shop, bw, bh)
    b.wall(bladeX + 0.055, bladeY, bladeZ, bw, bh, halfPi, bladeMat)
    b.wall(bladeX - 0.055, bladeY, bladeZ, bw, bh, -halfPi, bladeMat)

    if (shop.hasWestCorner) {
      const cz = sakuraLanding.steps.from.z
      b.block(shop.x1 - 0.11, 1.83, cz, 0.24, 3.64, 4.17, 0x582628)
      b.wall(shop.x1 + 0.03, fasciaY, cz, 4.1, 0.68, halfPi, buildShopFasciaMaterial(shop, 4.1, 0.68))
      const { x0, x1, z0, z1 } = crostNorthReturn
      b.block((x0 + x1) / 2, 1.84, (z0 + z1) / 2, x1 - x0, 3.68, z1 - z0, 0x443838)
      for (let x = x0 + 0.21; x < x1; x += 0.19)
        b.block(x, 1.4, z1 + 0.032, 0.11, 2.76, 0.058, 0x90583c)
    }
  }

  // Wall AED between shops 8 and 7, next to the steps.
  buildCrostAedAlcove(b)

  // North architectural alcoves (West map niche, Central CROST feature wall, East niche)
  buildCrostNorthAlcoves(b)

  // Pale gray stone columns with stainless-framed backlit ad frames (b1_crost_west_shop11_matsukiyo.jpg)
  buildCrostAdColumns(b)

  // South Daimaru Umeda exterior wall & direct side portals along CROST
  buildCrostSouthDaimaruFronts(b)
}

function buildCrostAedAlcove(b: Batch) {
  const { x0, x1, z0, z1 } = CROST_AED_ALCOVE
  const cx = (x0 + x1) / 2
  const w = x1 - x0
  const ceilY = CROST_CEIL_LOCAL_Y

  // Clean white tiled shallow recessed enclosure (z0 = 35.85 -> unmistakably visible from arcade!)
  b.block(cx, ceilY / 2, z0 - 0.12, w - 0.04, ceilY, 0.24, sakuraWhite, brightWhiteWallMat)
  for (const sx of [x0 + 0.08, x1 - 0.08]) {
    b.block(sx, ceilY / 2, (z0 + z1 - 0.06) / 2, 0.1, ceilY, z1 - z0 - 0.06, crostPierBeige, matteStoneMat)
  }
  // Flush upper fascia bulkhead aligned with adjacent shops #8 and #7 (y in [2.82, 3.68])
  b.block(cx, 3.24, (z0 + z1) / 2, w - 0.04, 0.86, z1 - z0, crostTrimDark, steel)
  const aedTopFascia = signMaterial(
    'crost-aed-top-fascia',
    2.68,
    0.72,
    (c, W, H) => {
      c.fillStyle = '#147a44'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#d8272b'
      c.fillRect(0, 0, W * 0.28, H)
      label(c, '+ AED', W * 0.14, H * 0.53, H * 0.44, '#ffffff', 880, 'center', W * 0.24)
      label(c, '自動体外式除細動器', W * 0.64, H * 0.4, H * 0.34, '#ffffff', 800, 'center', W * 0.66)
      label(c, 'EMERGENCY AED STATION', W * 0.64, H * 0.76, H * 0.2, '#d6f7e4', 660, 'center', W * 0.66)
    },
    { pxPerMeter: 260, lit: true, name: 'CROST AED Top Fascia', theme: 'osc', role: 'aed-fascia', texts: ['AED', '自動体外式除細動器'] },
  )
  b.wall(cx, 3.22, z1 + 0.055, 2.68, 0.72, 0, aedTopFascia)
  b.block(cx, 2.75, z0 + 0.24, w - 0.3, 0.04, 0.14, 0xffffff, glow)

  // Green cross overhead AED header beacon inside shallow alcove
  b.block(cx, 2.46, z0 + 0.08, 2.42, 0.32, 0.1, 0x147a44, steel)
  const aedHeader = signMaterial(
    'crost-aed-header',
    2.32,
    0.28,
    (c, W, H) => {
      c.fillStyle = '#147a44'
      c.fillRect(0, 0, W, H)
      label(c, '+ AED  急救・自動体外式除細動器', W * 0.5, H * 0.54, H * 0.56, '#ffffff', 780, 'center', W * 0.92)
    },
    { pxPerMeter: 280, lit: true, name: 'CROST AED Header', theme: 'osc', role: 'aed-header', texts: ['AED'] },
  )
  b.wall(cx, 2.46, z0 + 0.155, 2.32, 0.28, 0, aedHeader)

  // Iconic red-and-white backlit wall AED cabinet on the east half (x = cx + 0.52 = 40.42 ->
  // completely clear of shop #8 corner sightline from both east and west arcade approaches!)
  const aedX = cx + 0.52
  const aedZ = z0 + 0.14
  b.block(aedX, 1.44, aedZ, 0.72, 1.24, 0.24, 0xd8272b, steel)
  b.block(aedX, 2.1, aedZ + 0.06, 0.68, 0.06, 0.14, 0xff3b3f, glow)
  b.block(aedX, 1.44, aedZ + 0.13, 0.6, 1.04, 0.04, 0xffffff, brightWhiteWallMat)
  const aedGraphic = signMaterial(
    'crost-wall-aed-cabinet',
    0.62,
    1.04,
    (c, W, H) => {
      c.fillStyle = '#d8272b'
      c.fillRect(0, 0, W, H * 0.26)
      label(c, 'AED', W * 0.5, H * 0.14, H * 0.18, '#ffffff', 880, 'center')
      c.fillStyle = '#ffffff'
      c.fillRect(0, H * 0.26, W, H * 0.74)
      // Red heart + yellow lightning bolt emblem
      c.fillStyle = '#d8272b'
      c.beginPath()
      c.arc(W * 0.38, H * 0.48, W * 0.16, 0, pi * 2)
      c.arc(W * 0.62, H * 0.48, W * 0.16, 0, pi * 2)
      c.moveTo(W * 0.22, H * 0.51)
      c.lineTo(W * 0.5, H * 0.72)
      c.lineTo(W * 0.78, H * 0.51)
      c.fill()
      c.fillStyle = '#ffd632'
      c.beginPath()
      c.moveTo(W * 0.52, H * 0.42)
      c.lineTo(W * 0.42, H * 0.56)
      c.lineTo(W * 0.52, H * 0.56)
      c.lineTo(W * 0.46, H * 0.68)
      c.lineTo(W * 0.59, H * 0.53)
      c.lineTo(W * 0.49, H * 0.53)
      c.closePath()
      c.fill()
      label(c, '自動体外式除細動器', W * 0.5, H * 0.82, H * 0.065, '#1d2128', 740, 'center', W * 0.88)
      label(c, 'EMERGENCY AED', W * 0.5, H * 0.92, H * 0.06, '#d8272b', 720, 'center', W * 0.88)
    },
    { pxPerMeter: 360, lit: true, name: 'CROST Wall AED Cabinet', theme: 'jrExit', role: 'aed', texts: ['AED'] },
  )
  b.wall(aedX, 1.44, aedZ + 0.18, 0.62, 1.04, 0, aedGraphic)

  // Adjacent CROST bilingual floor guide panel on the west half (x = cx - 0.56 = 39.34)
  const mapX = cx - 0.56
  b.block(mapX, 1.44, aedZ - 0.02, 1.06, 1.36, 0.1, crostTrimDark, steel)
  const floorGuide = signMaterial(
    'crost-aed-floor-guide',
    0.98,
    1.28,
    (c, W, H) => {
      c.fillStyle = '#f5f1e8'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#252930'
      c.fillRect(0, 0, W, H * 0.18)
      label(c, 'CROST OSAKA B1F', W * 0.5, H * 0.09, H * 0.068, '#fff7e0', 780, 'center', W * 0.9)
      label(c, 'フロアガイド  Floor Guide', W * 0.5, H * 0.26, H * 0.055, '#252930', 700, 'center', W * 0.88)
      c.fillStyle = '#e8b93c'
      c.fillRect(W * 0.1, H * 0.36, W * 0.8, H * 0.18)
      label(c, '1-10 東エリア  East Retail', W * 0.5, H * 0.45, H * 0.052, '#1d1f24', 720, 'center', W * 0.76)
      c.fillStyle = '#c94b38'
      c.fillRect(W * 0.1, H * 0.58, W * 0.8, H * 0.16)
      label(c, '11-15 西エリア  West Dining', W * 0.5, H * 0.66, H * 0.052, '#ffffff', 720, 'center', W * 0.76)
      label(c, '← 桜橋口  Sakurabashi  |  御堂筋 →', W * 0.5, H * 0.86, H * 0.045, '#3b4048', 620, 'center', W * 0.88)
    },
    { pxPerMeter: 300, lit: true, name: 'CROST Floor Guide', theme: 'osc', role: 'directory', texts: ['CROST OSAKA B1F'] },
  )
  b.wall(mapX, 1.44, aedZ + 0.06, 0.98, 1.28, 0, floorGuide)

  // Projecting double-sided red-and-white AED blade marker on west pier (FrontSide pair, ZERO DoubleSide)
  const bladeX = x0 + 0.14
  const bladeY = 2.66
  const bladeZ = z1 + 0.46
  const bw = 0.76
  const bh = 0.3
  b.block(bladeX, bladeY, bladeZ, 0.07, bh + 0.04, bw + 0.04, 0xb91d22, steel)
  b.block(bladeX, bladeY, z1 + 0.06, 0.05, 0.08, 0.18, crostSilver, steel)
  const aedBladeMat = signMaterial(
    'crost-aed-blade',
    bw,
    bh,
    (c, W, H) => {
      c.fillStyle = '#d8272b'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#ffffff'
      c.fillRect(8, 8, W - 16, H - 16)
      c.fillStyle = '#d8272b'
      c.fillRect(14, 14, W * 0.54, H - 28)
      label(c, '+ AED', W * 0.04 + W * 0.27, H * 0.53, H * 0.44, '#ffffff', 880, 'center', W * 0.48)
      label(c, '急救', W * 0.78, H * 0.4, H * 0.28, '#147a44', 800, 'center', W * 0.34)
      label(c, 'AED', W * 0.78, H * 0.72, H * 0.22, '#d8272b', 780, 'center', W * 0.34)
    },
    { pxPerMeter: 300, lit: true, name: 'CROST AED Blade Sign', theme: 'jrExit', role: 'aed-blade', texts: ['AED', '急救'] },
  )
  b.wall(bladeX + 0.055, bladeY, bladeZ, bw, bh, halfPi, aedBladeMat)
  b.wall(bladeX - 0.055, bladeY, bladeZ, bw, bh, -halfPi, aedBladeMat)
}

function buildCrostNorthAlcoves(b: Batch) {
  const ceilY = CROST_CEIL_LOCAL_Y
  for (const alc of CROST_NORTH_ALCOVES) {
    const { x0, x1, z1 } = alc.backSolid
    const w = x1 - x0
    const cx = (x0 + x1) / 2
    b.block(cx, ceilY / 2, z1 - 0.14, w, ceilY, 0.28, crostStone, matteStoneMat)
    b.block(cx, 0.14, z1, w, 0.28, 0.08, crostTrimDark, steel)
    b.block(cx, ceilY - 0.18, z1, w, 0.32, 0.08, crostTrimDark, steel)

    if (alc.id === 'crostCentralNorthWall') {
      // Iconic CROST Osaka Station B1F centerpiece feature wall across Central Junction (x in [-16.2, 10.2])
      for (let x = x0 + 3.2; x < x1 - 2.0; x += 4.4) {
        b.block(x, ceilY / 2, z1 + 0.04, 0.18, ceilY - 0.2, 0.12, crostBronze, steel)
      }
      const bannerW = w - 0.64
      const bannerH = 1.24
      b.block(cx, 2.38, z1 + 0.04, bannerW + 0.16, bannerH + 0.12, 0.12, crostTrimDark, steel)
      const heroMat = signMaterial(
        'crost-central-north-hero',
        bannerW,
        bannerH,
        (c, W, H) => {
          const g = c.createLinearGradient(0, 0, W, 0)
          g.addColorStop(0, '#2a2623')
          g.addColorStop(0.5, '#3b332c')
          g.addColorStop(1, '#2a2623')
          c.fillStyle = g
          c.fillRect(0, 0, W, H)
          c.fillStyle = '#e6b84c'
          c.fillRect(0, 0, W, 8)
          c.fillRect(0, H - 8, W, 8)
          label(c, 'C R O S T   O S A K A', W * 0.5, H * 0.36, H * 0.34, '#fff7e2', 820, 'center', W * 0.88)
          label(c, '大阪駅地下街 クロスト  B1F   ·   JR大阪駅 桜橋口・中央南口・御堂筋口 直結', W * 0.5, H * 0.74, H * 0.18, '#e8d7b2', 620, 'center', W * 0.92)
        },
        {
          pxPerMeter: 200,
          maxW: 1280,
          lit: true,
          name: 'CROST Central Feature Wall',
          theme: 'osc',
          role: 'feature-wall',
          texts: ['CROST OSAKA', '大阪駅地下街 クロスト B1F'],
        },
      )
      b.wall(cx, 2.38, z1 + 0.125, bannerW, bannerH, 0, heroMat)

    } else {
      const face = umedaFaceMaterial({
        jp: 'JR大阪駅 中央口', en: 'Central Gate', arrow: 'left', floor: '1F',
        badges: ['JR'], icons: ['stairs', 'escalatorUp'],
      }, 4.6, 0.78, 'jrExit', 'CROST north central stairs')
      b.block(cx, 2.45, z1 + 0.04, 4.7, 0.86, 0.1, crostTrimDark, steel)
      b.wall(cx, 2.45, z1 + 0.115, 4.6, 0.78, 0, face)
    }
  }
}

function buildCrostAdColumns(b: Batch) {
  const ceilY = CROST_CEIL_LOCAL_Y
  const adSpecs: readonly [titleJp: string, subEn: string, bg0: string, bg1: string, accent: string][] = [
    ['WESTER ポイント', 'CROST OSAKA · EARN & USE', '#0072bc', '#004f8c', '#ffe24d'],
    ['クロスト大阪 B1F', '15 SHOPS · DIRECT TO JR OSAKA', '#243a5e', '#1a2842', '#e8b948'],
    ['OSAKA STATION CITY', 'WINTER ILLUMINATION 2026', '#2c1e3e', '#522446', '#ffd982'],
  ]
  const adMats = adSpecs.map(([jp, en, bg0, bg1, accent], idx) =>
    signMaterial(
      `crost-pillar-ad-${idx}`,
      0.66,
      1.36,
      (c, W, H) => {
        const g = c.createLinearGradient(0, 0, 0, H)
        g.addColorStop(0, bg0)
        g.addColorStop(1, bg1)
        c.fillStyle = g
        c.fillRect(0, 0, W, H)
        c.fillStyle = accent
        c.fillRect(0, 0, W, H * 0.08)
        c.fillRect(0, H * 0.92, W, H * 0.08)
        c.fillStyle = 'rgba(255,255,255,0.14)'
        c.beginPath()
        c.arc(W * 0.5, H * 0.54, W * 0.34, 0, pi * 2)
        c.fill()
        label(c, jp, W * 0.5, H * 0.32, H * 0.095, '#ffffff', 800, 'center', W * 0.88)
        label(c, en, W * 0.5, H * 0.72, H * 0.056, accent, 640, 'center', W * 0.88)
      },
      { pxPerMeter: 320, lit: true, name: `CROST column ad ${idx}`, theme: 'osc', role: 'pillar-ad', texts: [jp, en] },
    ),
  )

  for (const [idx, col] of crostAdColumns.entries()) {
    // Pale beige-gray stone column with dark skirting & stainless-framed backlit portrait lightbox
    b.block(col.x, ceilY / 2, col.z, 0.84, ceilY, 0.84, crostPierBeige, matteStoneMat)
    b.block(col.x, 0.13, col.z, 0.88, 0.26, 0.88, crostTrimDark, steel)
    b.block(col.x, ceilY - 0.08, col.z, 0.9, 0.16, 0.9, crostSilver, steel)
    // Stainless frame & backlit poster facing NORTH (-Z) into the CROST main promenade
    b.block(col.x, 1.54, col.z - 0.43, 0.74, 1.46, 0.06, crostSilver, steel)
    b.wall(col.x, 1.54, col.z - 0.485, 0.66, 1.36, pi, adMats[idx % adMats.length])
  }
}

function buildCrostSouthDaimaruFronts(b: Batch) {
  const ceilY = CROST_CEIL_LOCAL_Y
  const brickMat = daimaruBrickMaterial(4, 1.4)
  const edge = CROST_FRONT + 9
  for (const [x0, x1, portalX, brickW] of [
    [-91.0, -16.2, -48.0, 6.2],
    [21.4, 33.6, 28.0, 4.6],
  ] as const) {
    const w = x1 - x0
    const cx = (x0 + x1) / 2
    b.block(cx, ceilY / 2, edge - 0.12, w, ceilY, 0.03, daimaruCream, matteStoneMat)
    b.block(cx, 0.14, edge - 0.142, w, 0.28, 0.012, crostTrimDark, steel)
    b.block(cx, ceilY - 0.18, edge - 0.18, w, 0.32, 0.06, crostBronze, steel)
    // Illuminated Daimaru Umeda B1 direct side entrance portal framed in warm brick
    b.block(portalX, 1.55, edge - 0.17, brickW, 3.1, 0.04, daimaruBrick, brickMat)
    const glassW = Math.min(3.8, brickW - 0.8)
    b.block(portalX, 1.32, edge - 0.22, glassW, 2.52, 0.02, 0xfff0d4, glow)
    b.block(portalX, 1.32, edge - 0.255, glassW, 2.52, 0.01, 0xaad0db, shopGlass)
    const signW = Math.min(4.2, brickW - 0.3)
    const signH = 0.56
    b.block(portalX, 2.9, edge - 0.2, signW + 0.14, signH + 0.08, 0.08, crostTrimDark, steel)
    b.wall(
      portalX,
      2.9,
      edge - 0.265,
      signW,
      signH,
      pi,
      umedaFaceMaterial(
        { jp: '大丸梅田店  B1F', en: 'Daimaru Umeda B1F', floor: 'B1', align: 'center' },
        signW,
        signH,
        'daimaru',
        `CROST south Daimaru portal ${portalX}`,
      ),
    )
  }
}

// ----------------------------------------------------------------------------
// 3. CROST to Daimaru Central South Hall
//    Metallic SOUTH GATE BUILDING frieze, LUCUA SOUTH / DAIMARU directory column,
//    overhead black transit sign & flanking Daimaru brick/glass showcase portals.
// ----------------------------------------------------------------------------
function buildSouthConnector(b: Batch) {
  const ceilY = CROST_CEIL_LOCAL_Y

  // Span the public passage just beyond the directory.
  //     Uniform metallic finish across the entire 24.8 m beam (zero two-tone seam / glare!)
  //     Matched to b1_crost_escalator67_southgate_entry_2026.jpg
  const beamW = 24.8
  const beamX = -2.9
  const beamZ = CROST_FRONT + 9.14
  const beamY = 3.36
  const beamH = 0.56
  b.block(beamX, beamY, beamZ, beamW, beamH + 0.02, 0.34, crostTrimDark, steel)
  b.block(beamX, beamY + beamH / 2 + 0.03, beamZ, beamW, 0.04, 0.38, crostBronze, steel)
  b.block(beamX, beamY - beamH / 2 - 0.03, beamZ, beamW, 0.04, 0.38, crostBronze, steel)
  b.block(beamX, beamY - beamH / 2 - 0.065, beamZ, beamW, 0.03, 0.22, warm, glow)

  const paintChampagneMetal = (c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, W: number, H: number, seamStep: number) => {
    const g = c.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#bab6ae')
    g.addColorStop(0.28, '#cbc7bf')
    g.addColorStop(0.62, '#c3bfb6')
    g.addColorStop(1, '#a9a59c')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
    // Fine horizontal brushed champagne-aluminum grain & subtle top/bottom shadow bevels
    c.fillStyle = 'rgba(255,252,244,0.16)'
    for (let y = 6; y < H - 6; y += 6) {
      c.fillRect(0, y, W, 1.5)
    }
    c.fillStyle = 'rgba(42,38,32,0.22)'
    c.fillRect(0, 0, W, 3)
    c.fillRect(0, H - 4, W, 4)
    // Subtle hairline architectural cassette panel seams
    c.fillStyle = 'rgba(58,54,48,0.24)'
    for (let sx = seamStep; sx < W - 20; sx += seamStep) {
      c.fillRect(sx, 0, 2, H)
    }
  }

  const friezeW = 11.4
  const wingW = (beamW - friezeW) / 2 // 6.7 m on each side -> 6.7 + 11.4 + 6.7 = 24.8 m seamless!
  const friezeH = beamH
  const friezeCenterMat = signMaterial(
    'crost-south-gate-building-frieze',
    friezeW,
    friezeH,
    (c, W, H) => {
      paintChampagneMetal(c, W, H, Math.round(W / 3))
      // Iconic yellow twin-leaf Osaka Station City emblem left of SOUTH GATE BUILDING
      const ex = W * 0.13
      const ey = H * 0.5
      const er = H * 0.34
      c.fillStyle = '#e8c41c'
      c.beginPath()
      c.arc(ex - er * 0.24, ey - er * 0.14, er * 0.72, pi * 0.5, pi * 1.5)
      c.fill()
      c.beginPath()
      c.arc(ex + er * 0.24, ey + er * 0.14, er * 0.72, -pi * 0.5, pi * 0.5)
      c.fill()
      label(c, 'S O U T H   G A T E   B U I L D I N G', W * 0.54, H * 0.53, H * 0.52, '#22252b', 760, 'center', W * 0.75)
    },
    {
      pxPerMeter: 180,
      maxW: 2048,
      lit: false,
      name: 'SOUTH GATE BUILDING metallic frieze',
      theme: 'osc',
      role: 'south-gate-frieze',
      texts: ['SOUTH GATE BUILDING'],
    },
  )
  const friezeWingMat = signMaterial(
    'crost-south-gate-building-frieze-wing',
    wingW,
    friezeH,
    (c, W, H) => {
      paintChampagneMetal(c, W, H, Math.round(W / 2))
    },
    {
      pxPerMeter: 180,
      maxW: 1280,
      lit: false,
      name: 'SOUTH GATE BUILDING metallic frieze wing',
      theme: 'osc',
      role: 'south-gate-frieze',
      texts: [],
    },
  )
  // Seamless 3-panel metallic cladding across full 24.8 m beam on both north & south FrontSide faces
  const wingOffset = (friezeW + wingW) / 2
  b.wall(beamX, beamY, beamZ - 0.195, friezeW, friezeH, pi, friezeCenterMat)
  b.wall(beamX, beamY, beamZ + 0.195, friezeW, friezeH, 0, friezeCenterMat)
  for (const s of [-1, 1]) {
    b.wall(beamX + s * wingOffset, beamY, beamZ - 0.195, wingW, friezeH, pi, friezeWingMat)
    b.wall(beamX + s * wingOffset, beamY, beamZ + 0.195, wingW, friezeH, 0, friezeWingMat)
  }

  // 3b. Iconic overhead black transit sign north of frieze (b1_crost_escalator67_southgate_entry_2026.jpg)
  const signW = 6.2
  const signH = 0.94
  const signX = -2.4
  const signZ = CROST_AISLE + 0.7
  const signY = 3.04
  b.block(signX, signY, signZ, signW + 0.14, signH + 0.1, 0.2, crostTrimDark, steel)
  for (const s of [-1, 1]) {
    b.block(signX + s * (signW * 0.38), (signY + signH / 2 + ceilY) / 2, signZ, 0.05, ceilY - (signY + signH / 2), 0.05, crostSilver, steel)
  }
  const southTransitFace = signMaterial(
    'crost-south-transit-overhead-front',
    signW,
    signH,
    (c, W, H) => {
      c.fillStyle = '#1b1d22'
      c.fillRect(0, 0, W, H)
      drawArrow(c, W * 0.08, H * 0.5, H * 0.54, 'up', '#ffffff')
      // Left transit column: Hanshin + Yotsubashi
      drawOperatorBadge(c, W * 0.19, H * 0.28, H * 0.34, 'HS')
      label(c, '阪神電車', W * 0.24, H * 0.23, H * 0.21, '#ffffff', 760, 'left', W * 0.28)
      label(c, 'Hanshin Line', W * 0.24, H * 0.42, H * 0.13, '#d4dae2', 560, 'left', W * 0.28)
      drawOperatorBadge(c, W * 0.19, H * 0.72, H * 0.34, 'Y11')
      label(c, '四つ橋線', W * 0.24, H * 0.67, H * 0.21, '#ffffff', 760, 'left', W * 0.28)
      label(c, 'Subway Yotsubashi Line', W * 0.24, H * 0.86, H * 0.13, '#d4dae2', 560, 'left', W * 0.28)
      // Right transit column: Tanimachi + JR Kitashinchi
      drawOperatorBadge(c, W * 0.59, H * 0.28, H * 0.34, 'T20')
      label(c, '谷町線', W * 0.64, H * 0.23, H * 0.21, '#ffffff', 760, 'left', W * 0.3)
      label(c, 'Subway Tanimachi Line', W * 0.64, H * 0.42, H * 0.13, '#d4dae2', 560, 'left', W * 0.3)
      drawOperatorBadge(c, W * 0.59, H * 0.72, H * 0.34, 'H44')
      label(c, 'JR北新地駅', W * 0.64, H * 0.67, H * 0.21, '#ffffff', 760, 'left', W * 0.3)
      label(c, 'JR Kitashinchi Sta.', W * 0.64, H * 0.86, H * 0.13, '#d4dae2', 560, 'left', W * 0.3)
    },
    {
      pxPerMeter: 220,
      maxW: 1280,
      lit: true,
      name: 'CROST South Connector Transit Sign Front',
      theme: 'umedaTransit',
      role: 'overhead-transit',
      texts: ['阪神電車', 'Hanshin Line', '四つ橋線', 'Subway Yotsubashi Line', '谷町線', 'JR北新地駅'],
    },
  )
  const northReturnFace = umedaFaceMaterial(
    {
      jp: 'JR大阪駅 中央南口 ・ クロスト B1F',
      en: 'JR Osaka Central South / CROST B1F',
      badges: ['JR'],
      arrow: 'up',
      floor: '1F',
    },
    signW,
    signH,
    'jrExit',
    'CROST South Connector Transit Sign Back',
  )
  b.wall(signX, signY, signZ - 0.125, signW, signH, pi, southTransitFace)
  b.wall(signX, signY, signZ + 0.125, signW, signH, 0, northReturnFace)

  // 3c. Iconic Square Stone Column topped with LUCUA SOUTH / DAIMARU Lightbox & Directory
  //     (b1_crost_escalator67_southgate_entry_2026.jpg)
  const col = SOUTH_GATE_DIRECTORY_COLUMN
  b.block(col.x, ceilY / 2, col.z, col.w - 0.06, ceilY, col.d - 0.06, crostPierBeige, matteStoneMat)
  b.block(col.x, 0.14, col.z, col.w + 0.02, 0.28, col.d + 0.02, crostTrimDark, steel)
  // Upper dark bezel housing the twin glowing LUCUA SOUTH / DAIMARU brand lightboxes
  b.block(col.x, 2.74, col.z, col.w + 0.04, 0.78, col.d + 0.04, crostTrimDark, steel)
  const lucuaDaimaruHeader = signMaterial(
    'crost-lucua-south-daimaru-col-box',
    1.62,
    0.66,
    (c, W, H) => {
      c.fillStyle = '#1b1d22'
      c.fillRect(0, 0, W, H)
      // Top illuminated bar: LUCUA SOUTH
      c.fillStyle = '#faf6f4'
      c.fillRect(14, 14, W - 28, H * 0.42)
      label(c, 'LUCUA  SOUTH', W * 0.5, 14 + H * 0.22, H * 0.21, '#b82848', 820, 'center', W * 0.86)
      // Bottom illuminated bar: DAIMARU
      c.fillStyle = '#f2f4f7'
      c.fillRect(14, H * 0.52, W - 28, H * 0.4)
      label(c, 'D A I M A R U', W * 0.5, H * 0.73, H * 0.21, '#1d222b', 800, 'center', W * 0.86)
    },
    {
      pxPerMeter: 320,
      lit: true,
      name: 'LUCUA SOUTH / DAIMARU Column Box',
      theme: 'daimaru',
      role: 'column-header',
      texts: ['LUCUA SOUTH', 'DAIMARU'],
    },
  )
  // Mount on North, South, East, West faces of the column header
  const halfCol = col.w / 2 + 0.045
  b.wall(col.x, 2.74, col.z - halfCol, 1.62, 0.66, pi, lucuaDaimaruHeader)
  b.wall(col.x, 2.74, col.z + halfCol, 1.62, 0.66, 0, lucuaDaimaruHeader)
  b.wall(col.x + halfCol, 2.74, col.z, 1.62, 0.66, halfPi, lucuaDaimaruHeader)
  b.wall(col.x - halfCol, 2.74, col.z, 1.62, 0.66, -halfPi, lucuaDaimaruHeader)

  // North face bilingual directory panel ("北新地方面 for Kitashinchi", b1_crost_escalator67_southgate_entry_2026.jpg)
  const dirMat = signMaterial(
    'crost-southgate-col-directory',
    1.46,
    1.62,
    (c, W, H) => {
      c.fillStyle = '#f2ede2'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#e8c42e'
      c.fillRect(0, 0, W, H * 0.14)
      label(c, '↑ 北新地方面  for Kitashinchi', W * 0.5, H * 0.075, H * 0.064, '#181a1f', 780, 'center', W * 0.92)
      c.fillStyle = '#1f2228'
      c.fillRect(14, H * 0.17, W - 28, H * 0.44)
      label(c, '↑ 阪神電車  Hanshin Line', 30, H * 0.26, H * 0.056, '#ffffff', 720, 'left', W * 0.86)
      label(c, '↑ 四つ橋線  Yotsubashi Line', 30, H * 0.36, H * 0.056, '#ffffff', 720, 'left', W * 0.86)
      label(c, '↑ 谷町線  Tanimachi Line', 30, H * 0.46, H * 0.056, '#ffffff', 720, 'left', W * 0.86)
      label(c, '↑ JR北新地駅  Kitashinchi', 30, H * 0.56, H * 0.056, '#ffffff', 720, 'left', W * 0.86)
      label(c, '大丸梅田店 B1F ごちそうパラダイス', W * 0.5, H * 0.72, H * 0.052, '#24272d', 740, 'center', W * 0.9)
      label(c, 'Daimaru Umeda · Lucua South · Granvia', W * 0.5, H * 0.82, H * 0.044, '#4b5059', 560, 'center', W * 0.9)
      label(c, 'クロスト大阪 B1F  CROST OSAKA', W * 0.5, H * 0.92, H * 0.044, '#6e5a3e', 640, 'center', W * 0.9)
    },
    {
      pxPerMeter: 300,
      lit: true,
      name: 'South Gate Column Directory',
      theme: 'umedaTransit',
      role: 'directory',
      texts: ['北新地方面', 'for Kitashinchi', '大丸梅田店'],
    },
  )
  b.wall(col.x, 1.46, col.z - col.d / 2 - 0.01, 1.46, 1.62, pi, dirMat)

  // East face vivid blue digital totem screen (matching blue ad column behind frieze in photo)
  const blueTotem = signMaterial(
    'crost-southgate-col-blue-totem',
    1.18,
    1.88,
    (c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#144ec4')
      g.addColorStop(0.5, '#0d3b9e')
      g.addColorStop(1, '#1859d6')
      c.fillStyle = g
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#ffffff'
      c.fillRect(W * 0.14, H * 0.12, W * 0.72, 6)
      label(c, 'OSAKA', W * 0.5, H * 0.3, H * 0.12, '#ffffff', 840, 'center', W * 0.84)
      label(c, 'SOUTH GATE', W * 0.5, H * 0.44, H * 0.09, '#9fd8ff', 760, 'center', W * 0.86)
      label(c, '大丸梅田店', W * 0.5, H * 0.62, H * 0.095, '#fff6d8', 780, 'center', W * 0.86)
      label(c, 'B1F ごちそうパラダイス', W * 0.5, H * 0.74, H * 0.056, '#d9ecff', 620, 'center', W * 0.86)
      c.fillStyle = '#f2d024'
      c.fillRect(W * 0.22, H * 0.84, W * 0.56, H * 0.08)
      label(c, 'OPEN 10:00-20:00', W * 0.5, H * 0.88, H * 0.044, '#142038', 760, 'center', W * 0.52)
    },
    {
      pxPerMeter: 280,
      lit: true,
      name: 'South Gate Blue Digital Totem',
      theme: 'osc',
      role: 'digital-totem',
      texts: ['OSAKA SOUTH GATE', '大丸梅田店'],
    },
  )
  b.block(col.x + col.w / 2 - 0.01, 1.46, col.z, 0.06, 1.98, 1.28, crostTrimDark, steel)
  b.wall(col.x + col.w / 2 + 0.045, 1.46, col.z, 1.18, 1.88, halfPi, blueTotem)

  // 3d. Connector West & East Daimaru Brick & Glazed Showcase Fronts
  const brickMat = daimaruBrickMaterial(3.2, 1.3)
  for (const [box, isWest] of [
    [CONNECTOR_WEST_TRIM, true],
    [CONNECTOR_EAST_TRIM, false],
  ] as const) {
    const w = box.x1 - box.x0
    const d = box.z1 - box.z0
    const cx = (box.x0 + box.x1) / 2
    const cz = (box.z0 + box.z1) / 2
    const faceX = isWest ? box.x1 : box.x0
    const dir = isWest ? 1 : -1
    const rot = isWest ? halfPi : -halfPi

    b.block(cx, ceilY / 2, cz, w, ceilY, d, daimaruBrick, brickMat)
    b.block(faceX + dir * 0.02, 0.14, cz, 0.08, 0.28, d, crostTrimDark, steel)
    b.block(faceX + dir * 0.02, ceilY - 0.16, cz, 0.08, 0.3, d, crostBronze, steel)
    // Warm glazed Daimaru B1F Gochiso Paradise entrance & patisserie showcase mural (no blown-out glow slab!)
    const portalW = 5.36
    const portalH = 2.7
    const connPortalMat = signMaterial(
      `crost-connector-daimaru-portal-${isWest ? 'west' : 'east'}`,
      portalW,
      portalH,
      (c, W, H) => {
        // Warm champagne & walnut Daimaru food-hall interior behind glazed entrance doors
        const bg = c.createLinearGradient(0, 0, 0, H)
        bg.addColorStop(0, '#3a332d')
        bg.addColorStop(0.16, '#ede2cf')
        bg.addColorStop(0.76, '#f6eedf')
        bg.addColorStop(1, '#d4c3aa')
        c.fillStyle = bg
        c.fillRect(0, 0, W, H)
        // Overhead warm architectural ceiling cove & spotlights
        c.fillStyle = '#332d28'
        c.fillRect(0, 0, W, H * 0.14)
        c.fillStyle = '#ffdf9e'
        c.fillRect(W * 0.06, H * 0.11, W * 0.88, 6)
        // Left & right warm walnut pastry / wagashi vitrines flanking central glass entrance
        for (const [vx, title, colors] of [
          [W * 0.03, isWest ? 'PATISSERIE' : 'DELI & BENTO', ['#c95b42', '#e5b868', '#7d442d', '#f5e1c2']],
          [W * 0.69, isWest ? 'WAGASHI' : 'BAKERY', ['#5a7a4a', '#d8a65a', '#9c4c38', '#f2dec0']],
        ] as const) {
          const vw = W * 0.28
          c.fillStyle = '#4c3224'
          c.fillRect(vx, H * 0.18, vw, H * 0.76)
          c.fillStyle = '#f8f0e2'
          c.fillRect(vx + 8, H * 0.24, vw - 16, H * 0.44)
          label(c, title, vx + vw * 0.5, H * 0.21, H * 0.036, '#f5d9a4', 760, 'center', vw * 0.86)
          // Two glass shelves of pastries/treats
          for (let r = 0; r < 2; r++) {
            const sy = H * (0.38 + r * 0.18)
            c.fillStyle = '#c9a672'
            c.fillRect(vx + 12, sy + H * 0.08, vw - 24, 4)
            for (let k = 0; k < 4; k++) {
              c.fillStyle = colors[(r + k) % colors.length]
              c.fillRect(vx + 18 + k * ((vw - 36) / 4), sy, (vw - 56) / 4, H * 0.07)
            }
          }
          // Warm marble lower showcase base
          c.fillStyle = '#e5d6be'
          c.fillRect(vx + 8, H * 0.72, vw - 16, H * 0.2)
        }
        // Center double automatic glass entrance portal looking into bright Daimaru B1 aisle
        const dx = W * 0.34
        const dw = W * 0.32
        const ig = c.createLinearGradient(0, H * 0.16, 0, H)
        ig.addColorStop(0, '#f4e6cf')
        ig.addColorStop(0.65, '#f9f1e2')
        ig.addColorStop(1, '#d8c8b0')
        c.fillStyle = ig
        c.fillRect(dx, H * 0.16, dw, H * 0.8)
        // Receding illuminated food-hall stalls inside entrance
        c.fillStyle = '#8b2b27'
        c.fillRect(dx + dw * 0.14, H * 0.24, dw * 0.72, H * 0.1)
        label(c, 'ごちそうパラダイス', dx + dw * 0.5, H * 0.295, H * 0.044, '#fff6e4', 760, 'center', dw * 0.66)
        c.fillStyle = '#6c4732'
        c.fillRect(dx + dw * 0.12, H * 0.56, dw * 0.76, H * 0.26)
        c.fillStyle = '#fae7c2'
        c.fillRect(dx + dw * 0.16, H * 0.52, dw * 0.68, H * 0.06)
        // Subtle frosted glass door decal band & center vertical split
        c.fillStyle = 'rgba(255,255,255,0.68)'
        c.fillRect(dx, H * 0.44, dw, H * 0.06)
        label(c, 'DAIMARU UMEDA B1F', dx + dw * 0.5, H * 0.472, H * 0.032, '#2b2420', 760, 'center', dw * 0.88)
        c.fillStyle = '#5c5550'
        c.fillRect(dx + dw * 0.5 - 2, H * 0.16, 4, H * 0.8)
        c.strokeStyle = '#6e665f'
        c.lineWidth = 6
        c.strokeRect(dx + 3, H * 0.16, dw - 6, H * 0.8)
      },
      {
        pxPerMeter: 220,
        maxW: 1280,
        lit: true,
        name: `Connector Daimaru glazed portal ${isWest ? 'west' : 'east'}`,
        theme: 'daimaru',
        role: 'daimaru-connector-vitrine',
        texts: ['DAIMARU UMEDA B1F', 'ごちそうパラダイス'],
      },
    )
    b.block(faceX + dir * 0.015, 1.48, cz, 0.03, portalH + 0.08, portalW + 0.12, crostTrimDark, steel)
    b.wall(faceX + dir * 0.04, 1.48, cz, portalW, portalH, rot, connPortalMat)
    for (const s of [-1, 1]) {
      b.block(faceX + dir * 0.055, 1.48, cz + s * (portalW / 2), 0.1, 2.84, 0.12, crostSilver, steel)
      b.block(faceX + dir * 0.055, 1.48, cz + s * (portalW * 0.16), 0.06, 2.74, 0.06, crostSilver, steel)
    }
    const headerW = 5.2
    const headerH = 0.58
    b.block(faceX + dir * 0.04, 3.06, cz, 0.12, headerH + 0.08, headerW + 0.12, crostTrimDark, steel)
    b.wall(
      faceX + dir * 0.125,
      3.06,
      cz,
      headerW,
      headerH,
      rot,
      umedaFaceMaterial(
        {
          jp: isWest ? '大丸梅田店  洋菓子・和菓子' : '大丸梅田店  ごちそうパラダイス',
          en: isWest ? 'Daimaru B1F Sweets & Wagashi' : 'Daimaru B1F Gochiso Paradise',
          floor: 'B1',
          align: 'center',
        },
        headerW,
        headerH,
        'daimaru',
        `Connector Daimaru ${isWest ? 'west' : 'east'}`,
      ),
    )
  }
}

// ----------------------------------------------------------------------------
// 4. Daimaru B1 Central South Hall (Gochiso Paradise East & West + Blue Ad Piers
//    + Dark Architectural Baffle Ceiling + Iconic Yellow/Black Wayfinding)
// ----------------------------------------------------------------------------
function buildDaimaruInteriorMural(bay: DaimaruShopBay, w: number, h: number) {
  return signMaterial(
    `daimaru-b1-interior-${bay.id}`,
    w,
    h,
    (c, W, H) => {
      // Rich category-themed warm illuminated food-hall boutique interior (ZERO flat grey concrete!)
      const isCafe = bay.category === 'cafe'
      const isWagashi = bay.category === 'wagashi'
      const isDeli = bay.category === 'deli'
      const isBakery = bay.category === 'bakery'
      const wallTop = isCafe ? '#2e221b' : isDeli ? '#4a2b20' : isWagashi ? '#efe3cc' : '#f7efe1'
      const wallBot = isCafe ? '#3f2e24' : isDeli ? '#633c2d' : isWagashi ? '#dfd0b4' : '#eadbc4'
      const g = c.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, wallTop)
      g.addColorStop(1, wallBot)
      c.fillStyle = g
      c.fillRect(0, 0, W, H)

      // Overhead warm baffle soffit + amber spotlight washes
      c.fillStyle = '#2c2623'
      c.fillRect(0, 0, W, H * 0.11)
      c.fillStyle = '#ffe3ac'
      c.fillRect(W * 0.04, H * 0.09, W * 0.92, 6)

      // Menu board & boutique category wall signage inside showroom
      c.fillStyle = isCafe ? '#1d392b' : bay.bg
      c.fillRect(W * 0.18, H * 0.16, W * 0.64, H * 0.16)
      c.strokeStyle = bay.accent
      c.lineWidth = 4
      c.strokeRect(W * 0.18 + 2, H * 0.16 + 2, W * 0.64 - 4, H * 0.16 - 4)
      const catSub = isCafe
        ? 'RESERVE ROASTERY · ESPRESSO BAR'
        : isDeli
          ? 'FRESH DELI · BENTO · お惣菜'
          : isBakery
            ? 'ARTISAN BOULANGERIE · BAKERY'
            : isWagashi
              ? '伝統和菓子 · JAPANESE CONFECTIONS'
              : 'PATISSERIE · CAKE & GIFT SWEETS'
      label(c, bay.jp, W * 0.5, H * 0.22, H * 0.068, bay.fg, 780, 'center', W * 0.58)
      label(c, catSub, W * 0.5, H * 0.29, H * 0.036, bay.accent, 620, 'center', W * 0.58)

      // Illuminated back wall merchandise shelves (gift tins, breads, wagashi boxes, espresso jars)
      const cols = 4
      const pad = W * 0.04
      const cw = (W - pad * 2) / cols
      const treatPalette = isCafe
        ? ['#a67449', '#d4b483', '#234a36', '#e8d8be']
        : isDeli
          ? ['#d45c34', '#638f48', '#e5b14c', '#f6e7cb']
          : isBakery
            ? ['#d89c4e', '#b87634', '#f2d394', '#8e5128']
            : isWagashi
              ? ['#8d442b', '#55703e', '#d6b676', '#f4ead4']
              : ['#e58ea2', '#f2d488', '#8a5236', '#fff5e4']
      for (let i = 0; i < cols; i++) {
        const x = pad + i * cw
        c.fillStyle = isCafe || isDeli ? '#3a2820' : '#fffaf0'
        c.fillRect(x + 8, H * 0.37, cw - 16, H * 0.44)
        c.fillStyle = '#ffe5b0'
        c.fillRect(x + 12, H * 0.385, cw - 24, 5)
        for (let r = 0; r < 3; r++) {
          const sy = H * (0.45 + r * 0.12)
          c.fillStyle = bay.accent
          c.fillRect(x + 14, sy + H * 0.065, cw - 28, 4)
          for (let k = 0; k < 4; k++) {
            const px = x + 18 + k * ((cw - 36) / 4)
            c.fillStyle = treatPalette[(i + r + k) % treatPalette.length]
            c.fillRect(px, sy, (cw - 52) / 4, H * 0.06)
          }
        }
      }
      // Lower warm wood/stone wainscoting behind counters
      c.fillStyle = isCafe ? '#291e18' : isDeli ? '#583424' : '#d8c5a8'
      c.fillRect(0, H * 0.82, W, H * 0.18)
    },
    {
      pxPerMeter: 180,
      maxW: 1152,
      lit: true,
      name: `Daimaru B1 interior ${bay.jp}`,
      theme: 'daimaru',
      role: 'daimaru-b1-interior',
      texts: [bay.jp],
    },
  )
}

function buildDaimaruStorefrontFace(b: Batch, bay: DaimaruShopBay, brickMat: T.Material) {
  const isWest = bay.side === 'west'
  const x0 = isWest ? -15.9 : 8.55
  const x1 = isWest ? -14.55 : 9.9
  const cx = (x0 + x1) / 2
  const w = x1 - x0
  const len = bay.z1 - bay.z0
  const cz = (bay.z0 + bay.z1) / 2
  const faceX = isWest ? x1 : x0
  const dir = isWest ? 1 : -1
  const rot = isWest ? halfPi : -halfPi
  const ceilY = DAIMARU_CEIL_LOCAL_Y
  const portal = DAIMARU_CROST_PORTALS.find((p) => p.id === bay.id)

  if (portal) {
    // Open walk-through doorway (3.6 m wide) into Daimaru B1F West/East Gochiso Paradise:
    // Flanking solid showcases + sleek dark-bronze framed open sliding glass doors!
    const darkBronze = 0x3b2f26
    const flanks: readonly [number, number, boolean][] = [
      [bay.z0 + 0.44, portal.z0 - 0.08, true],
      [portal.z1 + 0.08, bay.z1 - 0.44, false],
    ]
    for (const [fz0, fz1] of flanks) {
      const flen = fz1 - fz0
      if (flen < 0.2) continue
      const fcz = (fz0 + fz1) / 2
      // Flanking structural back box + illuminated showcase interior (disjoint from end piers & jambs)
      b.block(cx - dir * 0.36, ceilY / 2, fcz, w - 0.75, ceilY, flen - 0.04, 0x3b2d24, matteStoneMat)
      b.block(faceX - dir * 0.36, 0.48, fcz, 0.44, 0.88, Math.max(0.24, flen - 0.12), isWest ? 0xe8dac4 : 0x623b2a, matteStoneMat)
      b.block(faceX - dir * 0.36, 0.95, fcz, 0.48, 0.05, Math.max(0.24, flen - 0.08), 0xf8f3e8, brightWhiteWallMat)
      b.block(faceX - dir * 0.36, 1.24, fcz, 0.4, 0.46, Math.max(0.2, flen - 0.16), 0xd8eef4, shopGlass)
      b.block(faceX - dir * 0.32, 2.68, fcz, 0.16, 0.05, Math.max(0.2, flen - 0.14), 0xffe8be, glow)
      // Flanking clear glass & bottom/top aluminum rails
      b.block(faceX - dir * 0.04, 1.44, fcz, 0.04, 2.52, flen - 0.02, 0xaad0db, shopGlass)
      b.block(faceX - dir * 0.04, 0.08, fcz, 0.09, 0.16, flen - 0.02, crostTrimDark, steel)
      b.block(faceX - dir * 0.04, 2.78, fcz, 0.09, 0.09, flen - 0.02, crostSilver, steel)
    }

    // Flanking warm terracotta-brick / cream stone end piers
    for (const pz of [bay.z0 + 0.22, bay.z1 - 0.22]) {
      b.block(faceX - dir * 0.16, ceilY / 2, pz, 0.34, ceilY, 0.44, isWest ? daimaruCream : daimaruBrick, isWest ? matteStoneMat : brickMat)
      b.block(faceX - dir * 0.16, 0.12, pz, 0.38, 0.24, 0.48, crostTrimDark, steel)
    }

    // Sleek dark-bronze open sliding glass doorway surround spanning the full wall depth (w = 1.35 m)
    const pLen = portal.z1 - portal.z0
    const pCz = (portal.z0 + portal.z1) / 2
    // Full-depth dark-bronze portal jambs strictly outside the open 3.6 m passage
    for (const jz of [portal.z0 - 0.04, portal.z1 + 0.04]) {
      b.block(cx, 1.42, jz, w - 0.04, 2.84, 0.08, darkBronze, steel)
      b.block(faceX + dir * 0.03, 1.42, jz, 0.04, 2.84, 0.11, crostBronze, steel)
    }
    // Overhead dark-bronze transom & sliding track box (y in [2.64, 2.84] -> 2.64 m clear headroom!)
    b.block(cx, 2.74, pCz, w - 0.04, 0.2, pLen + 0.16, darkBronze, steel)
    b.block(cx, 2.625, pCz, 0.26, 0.024, pLen - 0.12, 0xffe8c0, glow)
    // Flush bronze floor sliding-door threshold strip (walk-over, h = 0.008)
    b.block(cx, 0.012, pCz, 0.28, 0.008, pLen - 0.06, darkBronze, steel)
    // Retracted open sliding glass door leaves parked neatly proud of flanking showcases (zero coplanar!)
    for (const [leafZ, pullZ] of [
      [portal.z0 - 0.52, portal.z0 - 0.14],
      [portal.z1 + 0.52, portal.z1 + 0.14],
    ] as const) {
      b.block(faceX + dir * 0.065, 1.32, leafZ, 0.03, 2.4, 0.82, 0xaad0db, shopGlass)
      b.block(faceX + dir * 0.065, 0.06, leafZ, 0.05, 0.12, 0.84, darkBronze, steel)
      b.block(faceX + dir * 0.065, 2.58, leafZ, 0.05, 0.08, 0.84, darkBronze, steel)
      b.block(faceX + dir * 0.095, 1.12, pullZ, 0.035, 0.72, 0.035, crostBronze, steel)
    }
  } else {
    // Opaque structural back box cleanly recessed inside halls.ts walls (zero z-fighting)
    b.block(cx - dir * 0.36, ceilY / 2, cz, w - 0.75, ceilY, len - 0.04, 0x3b2d24, matteStoneMat)

    // Warm illuminated category-matched boutique interior mural proudly mounted behind glass
    const muralW = Math.max(2.4, len - 0.48)
    b.wall(faceX - dir * 0.68, 1.46, cz, muralW, 2.7, rot, buildDaimaruInteriorMural(bay, muralW, 2.7))
    b.block(faceX - dir * 0.32, 2.68, cz, 0.16, 0.05, len - 0.56, 0xffe8be, glow)

    // Sleek patisserie / deli / bakery showcase counter with marble top, glass hood & slim LED bar
    const counterCol = bay.category === 'deli' ? 0x623b2a : bay.category === 'cafe' ? 0x2e231c : 0xe8dac4
    b.block(faceX - dir * 0.36, 0.48, cz, 0.44, 0.88, len - 0.82, counterCol, matteStoneMat)
    b.block(faceX - dir * 0.36, 0.95, cz, 0.48, 0.05, len - 0.78, 0xf8f3e8, brightWhiteWallMat)
    b.block(faceX - dir * 0.36, 1.24, cz, 0.4, 0.46, len - 0.92, 0xd8eef4, shopGlass)
    b.block(faceX - dir * 0.36, 1.45, cz, 0.05, 0.025, len - 0.96, 0xffebc4, glow)
    // Vibrant 3D tiered merchandising trays inside the clear glass display hood
    const trays = Math.max(3, Math.floor((len - 1.2) / 1.05))
    const tStep = (len - 1.2) / trays
    for (let i = 0; i < trays; i++) {
      const tz = bay.z0 + 0.6 + (i + 0.5) * tStep
      const treatCol =
        bay.category === 'deli'
          ? [0xd05830, 0x629648, 0xe2a648][i % 3]
          : bay.category === 'wagashi'
            ? [0x9a4d30, 0x56743d, 0xdfc284][i % 3]
            : [0xebb980, 0xe26e82, 0x7c4b32][i % 3]
      b.block(faceX - dir * 0.36, 1.07, tz, 0.3, 0.14, tStep - 0.22, treatCol, brightWhiteWallMat)
      b.block(faceX - dir * 0.42, 1.25, tz, 0.2, 0.12, tStep - 0.3, 0xfff5e4, brightWhiteWallMat)
    }

    // Flanking warm terracotta-brick / cream stone piers between bays
    for (const pz of [bay.z0 + 0.22, bay.z1 - 0.22]) {
      b.block(faceX - dir * 0.16, ceilY / 2, pz, 0.34, ceilY, 0.44, isWest ? daimaruCream : daimaruBrick, isWest ? matteStoneMat : brickMat)
      b.block(faceX - dir * 0.16, 0.12, pz, 0.38, 0.24, 0.48, crostTrimDark, steel)
    }

    // Full-height clear architectural storefront glass & slender aluminum mullions
    b.block(faceX - dir * 0.04, 1.44, cz, 0.04, 2.74, len - 0.46, 0xaad0db, shopGlass)
    b.block(faceX - dir * 0.04, 0.08, cz, 0.09, 0.16, len - 0.44, crostTrimDark, steel)
    b.block(faceX - dir * 0.04, 2.82, cz, 0.09, 0.09, len - 0.44, crostSilver, steel)
    if (bay.hasPortalDoor) {
      // Sleek silver automatic glass door portal header ("出入口")
      for (const s of [-1, 1]) {
        b.block(faceX + dir * 0.01, 1.38, cz + s * 1.15, 0.08, 2.66, 0.08, crostSilver, steel)
      }
      b.block(faceX + dir * 0.01, 2.58, cz, 0.08, 0.14, 2.38, crostSilver, steel)
    }
  }

  // Illuminated Gochiso Paradise storefront fascia sign (y in [2.88, 3.64])
  const signW = Math.max(2.6, len - 0.62)
  const signH = 0.66
  b.block(faceX - dir * 0.08, 3.26, cz, 0.22, 0.84, len - 0.06, crostTrimDark, steel)
  const fasciaMat = signMaterial(
    `daimaru-b1-${bay.id}`,
    signW,
    signH,
    (c, W, H) => {
      c.fillStyle = bay.bg
      c.fillRect(0, 0, W, H)
      c.fillStyle = bay.accent
      c.fillRect(0, 0, W, H * 0.11)
      c.fillRect(0, H * 0.89, W, H * 0.11)
      label(c, 'ごちそうパラダイス', W * 0.05, H * 0.24, H * 0.15, bay.accent, 640, 'left', W * 0.36)
      label(c, bay.jp, W * 0.5, H * 0.48, H * 0.36, bay.fg, 800, 'center', W * 0.88)
      label(c, bay.en, W * 0.5, H * 0.77, H * 0.17, bay.fg, 540, 'center', W * 0.88)
    },
    {
      pxPerMeter: 230,
      maxW: 1280,
      lit: true,
      name: `Daimaru B1 ${bay.jp}`,
      theme: 'daimaru',
      role: 'daimaru-b1-fascia',
      texts: ['ごちそうパラダイス', bay.jp, bay.en],
    },
  )
  b.wall(faceX + dir * 0.055, 3.26, cz, signW, signH, rot, fasciaMat)
}

function buildDaimaruCentralSouthHall(b: Batch) {
  const brickMat = daimaruBrickMaterial(2.2, 1.3)
  const ceilY = DAIMARU_CEIL_LOCAL_Y

  // 4a. Full-height glazed illuminated Gochiso Paradise storefronts on BOTH West & East sides
  for (const bay of [...daimaruWestBays, ...daimaruEastBays]) {
    buildDaimaruStorefrontFace(b, bay, brickMat)
  }

  // Clean brick & wood header surround over the existing East vending/locker recess (z in [102.6, 108.0])
  // Inset strictly inside [9.82, 9.90] so >= 0.19 m clear of walkable x<=9.63 and >= 0.03 m clear of x=9.93 wall.
  b.block(9.86, ceilY / 2, 105.3, 0.08, ceilY, 5.4, daimaruBrick, brickMat)
  b.block(9.2, 3.26, 105.3, 1.3, 0.84, 5.4, crostTrimDark, steel)

  // 4b. Five signature cream-tiled & vivid royal-blue digital ad piers (x = -10.8, z = 82..122)
  //     Matched to b1_daimaru_central_south_hall_2026.jpg!
  const blueAds = [
    ['DAIMARU UMEDA', 'ごちそうパラダイス B1F', 'SWEETS · DELI · BAKERY', '#1246be', '#0a2d88'],
    ['OSAKA STATION CITY', '梅田でつながる、冬の街。', 'SOUTH GATE BUILDING', '#1854d4', '#0e3698'],
    ['JR西日本 · WESTER', '大阪駅地下街直結', 'KITASHINCHI · HANSHIN', '#0f42ad', '#092878'],
  ] as const
  const eastFaceAds = blueAds.map(([top, jp, en, c0, c1], idx) =>
    signMaterial(
      `daimaru-blue-pier-east-${idx}`,
      1.68,
      2.66,
      (c, W, H) => {
        const g = c.createLinearGradient(0, 0, W, H)
        g.addColorStop(0, c0)
        g.addColorStop(1, c1)
        c.fillStyle = g
        c.fillRect(0, 0, W, H)
        c.fillStyle = 'rgba(255,255,255,0.12)'
        c.fillRect(W * 0.08, H * 0.08, W * 0.84, H * 0.84)
        c.fillStyle = '#53b7ff'
        c.fillRect(W * 0.14, H * 0.22, W * 0.72, 6)
        label(c, top, W * 0.5, H * 0.16, H * 0.055, '#9cd6ff', 760, 'center', W * 0.84)
        label(c, jp, W * 0.5, H * 0.45, H * 0.072, '#ffffff', 820, 'center', W * 0.86)
        label(c, en, W * 0.5, H * 0.62, H * 0.044, '#d9ecff', 600, 'center', W * 0.84)
        c.fillStyle = '#f2cf2c'
        c.fillRect(W * 0.2, H * 0.78, W * 0.6, H * 0.09)
        label(c, 'B1F OPEN', W * 0.5, H * 0.825, H * 0.046, '#142038', 800, 'center', W * 0.56)
      },
      { pxPerMeter: 240, lit: true, name: `Daimaru Blue Ad Pier East ${idx}`, theme: 'daimaru', role: 'pier-ad', texts: [top, jp, en] },
    ),
  )
  const endFaceAds = blueAds.map(([top, jp, , c0, c1], idx) =>
    signMaterial(
      `daimaru-blue-pier-end-${idx}`,
      1.08,
      2.66,
      (c, W, H) => {
        const g = c.createLinearGradient(0, 0, 0, H)
        g.addColorStop(0, c0)
        g.addColorStop(1, c1)
        c.fillStyle = g
        c.fillRect(0, 0, W, H)
        c.fillStyle = '#f2cf2c'
        c.fillRect(0, 0, W, H * 0.06)
        label(c, 'No.1', W * 0.5, H * 0.28, H * 0.11, '#ffffff', 860, 'center', W * 0.84)
        label(c, jp, W * 0.5, H * 0.52, H * 0.055, '#d8eeff', 740, 'center', W * 0.88)
        label(c, top, W * 0.5, H * 0.78, H * 0.046, '#9cd6ff', 680, 'center', W * 0.88)
      },
      { pxPerMeter: 240, lit: true, name: `Daimaru Blue Ad Pier End ${idx}`, theme: 'daimaru', role: 'pier-ad', texts: [top, jp] },
    ),
  )

  for (const pier of daimaruAdPiers) {
    // Cream-tiled pier core + deep navy-blue upper wrap + dark metal plinth
    b.block(pier.x, ceilY / 2, pier.z, pier.w - 0.06, ceilY, pier.d - 0.06, daimaruCream, matteStoneMat)
    b.block(pier.x, 0.14, pier.z, pier.w + 0.02, 0.28, pier.d + 0.02, crostTrimDark, steel)
    b.block(pier.x, ceilY - 0.14, pier.z, pier.w + 0.04, 0.28, pier.d + 0.04, crostTrimDark, steel)
    // Bright backlit royal-blue vertical ad screens on East (+X), North (-Z), and South (+Z) faces
    b.wall(pier.x + pier.w / 2 + 0.02, 1.72, pier.z, 1.68, 2.66, halfPi, eastFaceAds[pier.themeIdx])
    b.wall(pier.x, 1.72, pier.z - pier.d / 2 - 0.02, 1.08, 2.66, pi, endFaceAds[pier.themeIdx])
    b.wall(pier.x, 1.72, pier.z + pier.d / 2 + 0.02, 1.08, 2.66, 0, endFaceAds[pier.themeIdx])
  }

  // 4c. Iconic 2-Tier Yellow/White/Black Daimaru Hall Overhead Wayfinding Signs
  //     At z = 78.5 and z = 118.0 (cleanly clear of halls.ts existing sign at z = 102!)
  const wSign = 6.4
  const hSign = 0.98
  const signSouthMat = signMaterial(
    'daimaru-b1-wayfinding-south',
    wSign,
    hSign,
    (c, W, H) => {
      // Top tier (58%): White Left | Yellow Center | White Right (b1_daimaru_central_south_hall_2026.jpg)
      const topH = H * 0.58
      c.fillStyle = '#f6f5f0'
      c.fillRect(0, 0, W, topH)
      c.fillStyle = '#f0cc26'
      c.fillRect(W * 0.37, 0, W * 0.26, topH)
      // Left: Daimaru Umeda / Lucua South
      drawArrow(c, W * 0.038, topH * 0.5, topH * 0.44, 'left', '#1e2228')
      label(c, '大丸梅田店 ・ ルクア サウス', W * 0.075, topH * 0.34, topH * 0.27, '#1d2128', 780, 'left', W * 0.28)
      label(c, 'Daimaru Umeda / LUCUA SOUTH', W * 0.075, topH * 0.72, topH * 0.19, '#464b54', 580, 'left', W * 0.28)
      // Center Yellow: Kitashinchi
      drawArrow(c, W * 0.405, topH * 0.5, topH * 0.44, 'up', '#181a1f')
      label(c, '北新地 方面', W * 0.44, topH * 0.34, topH * 0.3, '#181a1f', 820, 'left', W * 0.18)
      label(c, 'for Kitashinchi', W * 0.44, topH * 0.74, topH * 0.21, '#262930', 620, 'left', W * 0.18)
      // Right: JP Tower Osaka / Hotel Granvia Osaka
      drawArrow(c, W * 0.962, topH * 0.5, topH * 0.44, 'right', '#1e2228')
      label(c, 'JPタワー大阪 ・ ホテルグランヴィア', W * 0.65, topH * 0.34, topH * 0.26, '#1d2128', 780, 'left', W * 0.28)
      label(c, 'JP Tower Osaka / Hotel Granvia', W * 0.65, topH * 0.72, topH * 0.19, '#464b54', 580, 'left', W * 0.28)
      // Bottom tier (42%): Black Transit Ribbon
      c.fillStyle = '#1b1d22'
      c.fillRect(0, topH, W, H - topH)
      const botCy = topH + (H - topH) * 0.5
      const bh = H - topH
      drawArrow(c, W * 0.06, botCy, bh * 0.56, 'up', '#ffffff')
      drawOperatorBadge(c, W * 0.14, botCy, bh * 0.58, 'HS')
      label(c, '阪神電車  Hanshin', W * 0.17, botCy + 2, bh * 0.42, '#ffffff', 720, 'left', W * 0.18)
      drawOperatorBadge(c, W * 0.38, botCy, bh * 0.58, 'Y11')
      label(c, '四つ橋線  Yotsubashi', W * 0.41, botCy + 2, bh * 0.42, '#ffffff', 720, 'left', W * 0.19)
      drawOperatorBadge(c, W * 0.62, botCy, bh * 0.58, 'T20')
      label(c, '谷町線  Tanimachi', W * 0.65, botCy + 2, bh * 0.42, '#ffffff', 720, 'left', W * 0.16)
      drawOperatorBadge(c, W * 0.82, botCy, bh * 0.58, 'H44')
      label(c, 'JR北新地駅', W * 0.85, botCy + 2, bh * 0.42, '#ffffff', 720, 'left', W * 0.13)
    },
    {
      pxPerMeter: 200,
      maxW: 1280,
      lit: true,
      name: 'Daimaru Hall 2-tier overhead sign south',
      theme: 'daimaru',
      role: 'daimaru-wayfinding',
      texts: ['大丸梅田店', '北新地方面', 'for Kitashinchi', '阪神電車', '四つ橋線', 'JR北新地駅'],
    },
  )
  const signNorthMat = umedaFaceMaterial(
    {
      jp: 'JR大阪駅 中央南口 ・ クロスト大阪 B1F',
      en: 'JR Osaka Central South / CROST Osaka B1F',
      badges: ['JR'],
      arrow: 'up',
      floor: '1F',
    },
    wSign,
    hSign,
    'jrExit',
    'Daimaru Hall overhead sign north',
  )

  for (const sz of [78.5, 118.0]) {
    const sy = 3.06
    const sx = -1.6
    b.block(sx, sy, sz, wSign + 0.14, hSign + 0.1, 0.2, crostTrimDark, steel)
    for (const s of [-1, 1]) {
      b.block(sx + s * (wSign * 0.38), (sy + hSign / 2 + ceilY) / 2, sz, 0.05, ceilY - (sy + hSign / 2), 0.05, crostSilver, steel)
    }
    b.wall(sx, sy, sz - 0.125, wSign, hSign, pi, signSouthMat)
    b.wall(sx, sy, sz + 0.125, wSign, hSign, 0, signNorthMat)
  }

  // 4d. Warm beige terrazzo & terracotta floor accent bands in Daimaru Hall & South Connector
  //     (strictly proud at localY = 0.025 -> >= 0.022 m clear of baked -5.997 floor)
  const stripeStart = CONNECTOR_FLOOR.z0
  for (const fx of [-8.8, 6.8]) {
    const middle = (stripeStart + 130) / 2
    b.block(fx, 0.025, middle, 0.56, 0.008, 130 - stripeStart, 0xa86446, solid)
    b.block(fx + (fx < 0 ? 0.42 : -0.42), 0.025, middle, 0.14, 0.008, 130 - stripeStart, daimaruCream, solid)
  }
  tactileStrip(b, 4.2, CROST_FRONT + 6.37, 4.2, 134.0)
}

// ----------------------------------------------------------------------------
// 5. Diagonal Corridor (76,42) -> (43,68) -> (27,111) -> (17.5,124.8)
//    Continuous watertight ceiling soffit, warm linear lights, wall trim & signs.
// ----------------------------------------------------------------------------
function buildDiagonalCorridor(b: Batch) {
  const ceilY = CROST_CEIL_LOCAL_Y + 0.06 // local 3.74 -> world -2.26
  const width = 8.4
  const ribMat = crostRibbedCeilingMaterial(1.6, 1.4)

  for (let s = 1; s < DIAGONAL_CORRIDOR_PATH.length; s++) {
    const [x0, z0] = DIAGONAL_CORRIDOR_PATH[s - 1]
    const [x1, z1] = DIAGONAL_CORRIDOR_PATH[s]
    const dx = x1 - x0
    const dz = z1 - z0
    const len = Math.hypot(dx, dz)
    const yaw = Math.atan2(dx, dz)
    const perpX = Math.cos(yaw)
    const perpZ = -Math.sin(yaw)
    const n = Math.max(2, Math.round(len / 4.8))
    const seg = len / n

    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const cx = x0 + dx * t
      const cz = z0 + dz * t

      // Opaque backing slab + white ribbed ceiling panel
      b.block(cx, ceilY + 0.08, cz, width + 0.3, 0.1, seg + 0.18, 0xd8d4c9, solid, yaw)
      b.block(cx, ceilY, cz, width, 0.06, seg + 0.12, 0xf2f1ec, ribMat, yaw)

      // Transverse bronze architectural rib + recessed twin LED strips
      b.block(cx, ceilY - 0.05, cz, width - 0.2, 0.08, 0.16, crostBronze, steel, yaw)
      for (const side of [-1, 1]) {
        const off = side * 2.55
        b.block(cx + perpX * off, ceilY - 0.04, cz + perpZ * off, 0.2, 0.06, seg - 0.16, crostTrimDark, steel, yaw)
        b.block(cx + perpX * off, ceilY - 0.075, cz + perpZ * off, 0.12, 0.03, seg - 0.28, 0xffeacc, glow, yaw)

        // Flush side wall architectural trim rail & glowing upper cove (zero walkable obstruction!)
        const wOff = side * (width / 2 - 0.06)
        b.block(cx + perpX * wOff, ceilY - 0.24, cz + perpZ * wOff, 0.12, 0.28, seg + 0.06, crostBronze, steel, yaw)
        b.block(cx + perpX * (wOff - side * 0.06), ceilY - 0.38, cz + perpZ * (wOff - side * 0.06), 0.05, 0.04, seg - 0.1, warm, glow, yaw)
        // Stop the skirting at the edge of the transverse arcade and the lift vestibule.
        if (s === 2 && side === 1 && cz >= 85) continue
        const a = Math.max(i * seg, (CONNECTOR_FLOOR.z0 - z0 - perpZ * wOff) * len / dz)
        const end = (i + 1) * seg
        if (a >= end) continue
        const center = (a + end) / (2 * len)
        b.block(x0 + center * dx + perpX * wOff, 0.14, z0 + center * dz + perpZ * wOff,
          0.12, 0.28, end - a, crostTrimDark, steel, yaw)
      }
      ceilingSpot(b, cx, ceilY, cz, 0.18, true)
    }

    // Mid-segment overhead double-sided directional sign
    const mx = (x0 + x1) / 2
    const mz = (z0 + z1) / 2
    umedaHangingSign(b, {
      x: mx,
      y: 3.08,
      z: mz,
      w: 4.6,
      h: 0.78,
      rot: yaw + pi,
      ceilingY: ceilY,
      theme: 'umedaTransit',
      name: `Diagonal B1 corridor sign ${s}`,
      front: {
        jp: '大丸梅田店 B1 ・ 阪神電車 ・ ホワイティ',
        en: 'Daimaru B1 / Hanshin / Whity Umeda',
        badges: ['HS'],
        arrow: 'up',
      },
      back: {
        theme: 'jrExit',
        jp: 'JR大阪駅 ・ クロスト ・ 御堂筋線 梅田',
        en: 'JR Osaka Sta. / CROST / Midosuji Umeda',
        badges: ['JR', 'M16'],
        arrow: 'up',
      },
    })
  }
}

// ----------------------------------------------------------------------------
// 6. Sakurabashi Underground Avenue (91 m: 42.45 m East Showcase Wall [B0x56],
//    7 Double-Sided Hanging Flags [H0.60xW2.00, FrontSide pairs], Striped Floor,
//    White Ceiling with Recessed Transverse Linear LED Lights)
// ----------------------------------------------------------------------------
function buildShowcaseBayMaterial(bayIdx: number) {
  const palettes: readonly [themeTitle: string, subEn: string, bg: string, cardA: string, cardB: string, accent: string][] = [
    ['OSAKA STATION CITY', 'WINTER ILLUMINATION 2026', '#182b4d', '#244b82', '#d9483b', '#ffd54f'],
    ['うめきた · グラングリーン大阪', 'GRAND GREEN OSAKA PARK', '#193b2f', '#276850', '#3d8b6b', '#d9f0a3'],
    ['JR西日本 · 特急はるか / くろしお', 'JR WEST EXPRESS NETWORK', '#1a2f4a', '#0068b7', '#2c82c9', '#ffe07d'],
    ['クロスト大阪 · エキマルシェ', 'CROST & EKI MARCHE DINING', '#45241e', '#8e3226', '#c46c2b', '#ffebc2'],
    ['KITTE大阪 · イノゲート大阪', 'WEST GATE NEW LANDMARKS', '#262436', '#4a3d6e', '#7e4866', '#f2cf78'],
    ['大丸梅田店 ごちそうパラダイス', 'DAIMARU UMEDA B1F FOOD HALL', '#3b2422', '#7d3028', '#b56c3b', '#ffdf9e'],
    ['関西文化 · 大阪ミュージアム', 'KANSAI ARTS & WINTER 2026', '#1f3342', '#2d5c78', '#b84b3e', '#f5d87e'],
  ]
  const [title, sub, bg, cardA, cardB, accent] = palettes[bayIdx % palettes.length]

  return signMaterial(
    `sakura-ave-showcase-bay-${bayIdx}`,
    SAKURA_SHOWCASE_BAY_W,
    SAKURA_SHOWCASE_H,
    (c, W, H) => {
      // Clean brushed white-silver gallery backing framing 8 cohesive B0 posters per bay
      // (ZERO overlapping center overlay sash -> crisp, un-squished editorial poster grid)
      c.fillStyle = '#e7e9ec'
      c.fillRect(0, 0, W, H)
      const cols = 4
      const rows = 2
      const pad = 10
      const cw = (W - pad * (cols + 1)) / cols
      const ch = (H - pad * (rows + 1)) / rows
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const x = pad + col * (cw + pad)
          const y = pad + r * (ch + pad)
          const pg = c.createLinearGradient(x, y, x + cw, y + ch)
          pg.addColorStop(0, (r + col) % 2 === 0 ? cardA : bg)
          pg.addColorStop(1, (r + col) % 2 === 0 ? bg : cardB)
          c.fillStyle = pg
          c.fillRect(x, y, cw, ch)
          // Tasteful graphic motif (soft circular winter sun/moon & architectural diagonal stripe)
          c.fillStyle = accent
          c.globalAlpha = 0.22
          c.beginPath()
          c.arc(x + cw * 0.78, y + ch * 0.48, ch * 0.42, 0, pi * 2)
          c.fill()
          c.globalAlpha = 1
          c.fillStyle = accent
          c.fillRect(x, y, cw, 5)
          c.fillRect(x, y + ch - 5, cw, 5)
          // Clean un-squished editorial poster typography
          label(c, 'OSAKA 2026', x + cw * 0.5, y + ch * 0.24, ch * 0.125, accent, 700, 'center', cw * 0.84)
          label(c, r === 0 ? title : sub, x + cw * 0.5, y + ch * 0.56, ch * 0.165, '#ffffff', 780, 'center', cw * 0.88)
          label(c, 'JR OSAKA STATION CITY', x + cw * 0.5, y + ch * 0.82, ch * 0.105, '#dce6f2', 580, 'center', cw * 0.84)
        }
      }
    },
    {
      pxPerMeter: 170,
      maxW: 1024,
      maxH: 360,
      lit: true,
      name: `Sakurabashi Ave 42.45m Showcase Bay ${bayIdx + 1}`,
      theme: 'osc',
      role: 'showcase-wall',
      texts: [title, sub],
    },
  )
}

function buildSakuraFlagMaterial(flag: (typeof SAKURA_HANGING_FLAGS)[number]) {
  return signMaterial(
    `sakura-flag-${flag.id}`,
    2.0,
    0.6,
    (c, W, H) => {
      c.fillStyle = '#f8f8f5'
      c.fillRect(0, 0, W, H)
      c.fillStyle = flag.accent
      c.fillRect(0, 0, W, H * 0.22)
      c.fillRect(0, H * 0.84, W, H * 0.16)
      label(c, flag.jp, W * 0.5, H * 0.46, H * 0.3, '#1a1e26', 800, 'center', W * 0.9)
      label(c, flag.en, W * 0.5, H * 0.72, H * 0.17, flag.accent, 680, 'center', W * 0.88)
    },
    {
      pxPerMeter: 280,
      lit: true,
      name: `Sakurabashi Ave Flag ${flag.id}`,
      theme: 'osc',
      role: 'hanging-flag',
      texts: [flag.jp, flag.en],
    },
  )
}

function buildSakurabashiAvenue(b: Batch) {
  const ceilY = SAKURA_AVE_CEIL_LOCAL_Y // local 3.70 -> world -2.30

  // 6a. Exact East Wall vector from exposed edges: (-110.51, 44.41) -> (-105.08, 96.0)
  const edx = SAKURA_EAST_WALL_END[0] - SAKURA_EAST_WALL_START[0]
  const edz = SAKURA_EAST_WALL_END[1] - SAKURA_EAST_WALL_START[1]
  const elen = Math.hypot(edx, edz)
  const ux = edx / elen
  const uz = edz / elen
  const wallYaw = Math.atan2(edx, edz) // +0.1048 rad
  // Inward normal pointing WEST into corridor (-cos(wallYaw), +sin(wallYaw))
  const inX = -Math.cos(wallYaw)
  const inZ = Math.sin(wallYaw)
  const faceRot = wallYaw - halfPi // faces inward (-X tilted slightly +Z)

  // Leave the north end of the wall clear for the CROST junction.
  const sStart = (SAKURA_SHOWCASE_START_Z - 0.35 - SAKURA_EAST_WALL_START[1]) / uz
  const sEnd = sStart + SAKURA_SHOWCASE_BAYS * SAKURA_SHOWCASE_BAY_W + 0.7
  const wallSpan = sEnd - sStart
  const sMid = (sStart + sEnd) / 2
  const wmx = SAKURA_EAST_WALL_START[0] + ux * sMid + inX * 0.08
  const wmz = SAKURA_EAST_WALL_START[1] + uz * sMid + inZ * 0.08
  b.block(wmx, ceilY / 2, wmz, 0.1, ceilY, wallSpan, sakuraWhite, brightWhiteWallMat, wallYaw)
  b.block(wmx + inX * 0.05, 0.14, wmz + inZ * 0.05, 0.08, 0.28, wallSpan, crostTrimDark, steel, wallYaw)

  // Official 42.448 m x 2.06 m East Showcase Wall (7 bays x 6.064 m = 42.448 m exact!)
  const showStartS = (SAKURA_SHOWCASE_START_Z - SAKURA_EAST_WALL_START[1]) / uz
  const showCy = 1.62 // bottom 0.59 m, top 2.65 m (matches b1_sakurabashi_avenue_showcase_wall_2025.webp!)
  for (let i = 0; i < SAKURA_SHOWCASE_BAYS; i++) {
    const sc = showStartS + (i + 0.5) * SAKURA_SHOWCASE_BAY_W
    const bx = SAKURA_EAST_WALL_START[0] + ux * sc
    const bz = SAKURA_EAST_WALL_START[1] + uz * sc
    // Backing aluminum frame proud of white wall by 0.06 m, face proud by 0.085 m (zero z-fighting!)
    b.block(bx + inX * 0.14, showCy, bz + inZ * 0.14, 0.06, SAKURA_SHOWCASE_H + 0.1, SAKURA_SHOWCASE_BAY_W, crostSilver, steel, wallYaw)
    b.wall(
      bx + inX * 0.195,
      showCy,
      bz + inZ * 0.195,
      SAKURA_SHOWCASE_BAY_W - 0.04,
      SAKURA_SHOWCASE_H,
      faceRot,
      buildShowcaseBayMaterial(i),
    )
    // Overhead gallery track spotlights angled along the showcase wall
    for (const off of [-2.0, 0, 2.0]) {
      const lx = bx + ux * off + inX * 0.85
      const lz = bz + uz * off + inZ * 0.85
      b.block(lx, ceilY - 0.14, lz, 0.12, 0.16, 0.12, crostSilver, steel, wallYaw)
      b.dot(lx - inX * 0.05, ceilY - 0.2, lz - inZ * 0.05, 0.09, 0.06, 0.09, 0xfff3d8, glow)
    }
  }
  // Continuous showcase wall top/bottom brushed aluminum rails & continuous spotlight track bar
  const showMidS = showStartS + (SAKURA_SHOWCASE_BAYS * SAKURA_SHOWCASE_BAY_W) / 2
  const showLen = SAKURA_SHOWCASE_BAYS * SAKURA_SHOWCASE_BAY_W
  const smx = SAKURA_EAST_WALL_START[0] + ux * showMidS
  const smz = SAKURA_EAST_WALL_START[1] + uz * showMidS
  b.block(smx + inX * 0.85, ceilY - 0.06, smz + inZ * 0.85, 0.07, 0.06, showLen, crostSilver, steel, wallYaw)

  // 6b. West Wall crisp white modular cladding + 4 backlit diptych frames (x = -119.22, facing East)
  b.block(SAKURA_WEST_X + 0.12, ceilY / 2, 70.25, 0.12, ceilY, 51.4, sakuraWhite, brightWhiteWallMat)
  b.block(SAKURA_WEST_X + 0.19, 0.14, 70.25, 0.06, 0.28, 51.4, crostTrimDark, steel)
  const westPosterMat = signMaterial(
    'sakura-ave-west-poster',
    2.8,
    1.45,
    (c, W, H) => {
      c.fillStyle = '#f4f2ec'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#1b4378'
      c.fillRect(16, 16, W * 0.465, H - 32)
      c.fillStyle = '#2d6a5e'
      c.fillRect(W * 0.515, 16, W * 0.465 - 16, H - 32)
      c.fillStyle = '#ffd54f'
      c.fillRect(16, 16, W * 0.465, 8)
      c.fillStyle = '#a8e4c8'
      c.fillRect(W * 0.515, 16, W * 0.465 - 16, 8)
      label(c, '桜橋アベニュー', W * 0.255, H * 0.44, H * 0.102, '#ffffff', 760, 'center', W * 0.42)
      label(c, 'SAKURABASHI AVE', W * 0.255, H * 0.65, H * 0.068, '#c8e4ff', 600, 'center', W * 0.42)
      label(c, 'JR大阪駅・西梅田', W * 0.745, H * 0.44, H * 0.102, '#fff8e2', 760, 'center', W * 0.42)
      label(c, 'DIRECT UNDERPASS', W * 0.745, H * 0.65, H * 0.068, '#d6f2e4', 600, 'center', W * 0.42)
    },
    { pxPerMeter: 260, lit: true, name: 'Sakurabashi Ave West Frame', theme: 'osc', role: 'wall-poster', texts: ['桜橋アベニュー'] },
  )
  for (const wz of [56.0, 68.0, 80.0, 91.0]) {
    b.block(SAKURA_WEST_X + 0.22, 1.85, wz, 0.06, 1.56, 2.92, crostTrimDark, steel)
    b.wall(SAKURA_WEST_X + 0.275, 1.85, wz, 2.8, 1.45, halfPi, westPosterMat)
  }

  // 6c. Official 7 Double-Sided Hanging Flags (H 0.60 m x W 2.00 m, paired FrontSide, ZERO DoubleSide!)
  for (const flag of SAKURA_HANGING_FLAGS) {
    const fy = 3.04 // bottom 2.74 m above B1 floor -> generous clearance!
    const fw = 2.0
    const fh = 0.6
    // Brushed aluminum core bar + top & bottom spreader rails + twin ceiling hanger rods
    b.block(flag.x, fy, flag.z, fw + 0.06, fh + 0.04, 0.03, crostSilver, steel)
    b.block(flag.x, fy + fh / 2 + 0.03, flag.z, fw + 0.12, 0.04, 0.07, crostTrimDark, steel)
    b.block(flag.x, fy - fh / 2 - 0.025, flag.z, fw + 0.08, 0.03, 0.05, crostSilver, steel)
    for (const s of [-0.72, 0.72]) {
      b.block(flag.x + s, (fy + fh / 2 + ceilY) / 2, flag.z, 0.03, ceilY - (fy + fh / 2), 0.03, crostSilver, steel)
    }
    const fMat = buildSakuraFlagMaterial(flag)
    // Strictly paired FrontSide quads offset ±0.035 m from core (ZERO DoubleSide, ZERO z-fighting!)
    b.wall(flag.x, fy, flag.z + 0.035, fw, fh, 0, fMat)
    b.wall(flag.x, fy, flag.z - 0.035, fw, fh, pi, fMat)
  }

  // 6d. Striped terrazzo non-slip walkway floor + yellow tactile guide along East showcase side
  const stripedMat = sakuraStripedFloorMaterial(1.6, 3.6)
  for (let z = 60.8; z < 95.0; z += 4.0) {
    const zMid = z + 2.0
    const xE = sakuraEastX(zMid)
    const xW = SAKURA_WEST_X + 0.6
    const stripW = xE - xW - 1.2
    b.block((xW + xE) / 2 - 0.15, 0.024, zMid, stripW, 0.008, 3.98, 0xffffff, stripedMat)
  }
  tactileStrip(b, -111.9, 46.25, -111.9, CROST_FRONT + 6.2)
  tactileStrip(b, -111.9, 46.25, sakuraLanding.steps.from.x - 0.66, 46.25)
  tactileStrip(b, -111.9, 49.86, sakuraLanding.taxi.from.x, 49.86)
  tactileStrip(b, -111.9, CROST_FRONT + 6.2, sakuraEastX(96.0) - 1.35, 96.0)

  // 6e. Watertight Crisp White Ceiling with Transverse Recessed Linear LED Light Bars
  const zStep = 3.2
  for (let z = 60.8; z < 96.0; z += zStep) {
    const zNext = Math.min(96.0, z + zStep)
    const zMid = (z + zNext) / 2
    const dz = zNext - z
    const xE = sakuraEastX(zMid)
    const cw = xE - SAKURA_WEST_X + 0.2
    const cx = (SAKURA_WEST_X + xE) / 2
    // Solid watertight white ceiling slab
    b.block(cx, ceilY + 0.06, zMid, cw, 0.12, dz + 0.06, sakuraWhite, brightWhiteWallMat)
    // Signature transverse recessed white linear LED strip (b1_sakurabashi_avenue_showcase_wall_2025.webp)
    b.block(cx, ceilY - 0.02, zMid, cw - 1.4, 0.05, 0.24, crostTrimDark, steel)
    b.block(cx, ceilY - 0.05, zMid, cw - 1.56, 0.03, 0.16, 0xf8fcff, glow)
  }
  // Continuation soffit & linear lighting south of z=96 toward KITTE/Nishi-Umeda (z in [96, 134])
  for (let z = 96.0; z < 134.0; z += 4.0) {
    const zMid = z + 2.0
    b.block(-112.6, ceilY + 0.08, zMid, 13.6, 0.12, 4.04, sakuraWhite, brightWhiteWallMat)
    b.block(-112.6, ceilY - 0.03, zMid, 11.4, 0.04, 0.2, 0xf6fbff, glow)
  }

  // 6f. Overhead bilingual wayfinding at North & South ends of Sakurabashi Underground Ave
  umedaHangingSign(b, {
    x: -115.0,
    y: 3.04,
    z: 60.76,
    w: 4.8,
    h: 0.82,
    rot: pi,
    ceilingY: ceilY,
    theme: 'umedaTransit',
    name: 'Sakurabashi Ave North Entry Sign',
    front: { jp: '四つ橋線 西梅田駅 ・ KITTE大阪', en: 'Nishi-Umeda Sta. / KITTE Osaka', badges: ['Y11'], arrow: 'up' },
    back: { theme: 'jrExit', jp: 'JR大阪駅 桜橋口 ・ クロスト B1F', en: 'JR Osaka Sakurabashi / CROST B1F', badges: ['JR'], arrow: 'up' },
  })
  umedaHangingSign(b, {
    x: -112.8,
    y: 3.04,
    z: 96.5,
    w: 5.0,
    h: 0.84,
    rot: pi,
    ceilingY: ceilY,
    theme: 'umedaTransit',
    name: 'Sakurabashi Ave South Exit Sign',
    front: { jp: '四つ橋線 西梅田 ・ 阪神電車 ・ ハービス', en: 'Nishi-Umeda / Hanshin / HERBIS', badges: ['Y11', 'HS'], arrow: 'up' },
    back: { theme: 'jrExit', jp: 'JR大阪駅 桜橋口 ・ 桜橋アベニュー', en: 'JR Osaka Sakurabashi / Sakurabashi Ave', badges: ['JR'], arrow: 'up' },
  })
}

// ----------------------------------------------------------------------------
// 7. Watertight B1 Ceilings (CROST White Ribbed + Connector White Ribbed +
//    Daimaru Hall Dark Architectural Baffle) + CROST Floor Tile & Wayfinding
// ----------------------------------------------------------------------------
// Exact 2D rectangle subtraction so every B1 ceiling slab stops cleanly flush at
// escalator well aprons with zero overhang into wells and zero watertight slits.
const ALL_WELL_HOLES: readonly Bounds2D[] = [
  EXISTING_SOUTH_RAMP_WELL,
  ...crostFlights.map((r) => ({
    x0: Math.min(r.from.x, r.to.x) - Math.abs(r.dz) * r.w - 0.14,
    x1: Math.max(r.from.x, r.to.x) + Math.abs(r.dz) * r.w + 0.14,
    z0: Math.min(r.from.z, r.to.z) - Math.abs(r.dx) * r.w - 0.14,
    z1: Math.max(r.from.z, r.to.z) + Math.abs(r.dx) * r.w + 0.14,
  })),
]

function subtractRect(box: Bounds2D, cut: Bounds2D): Bounds2D[] {
  if (box.x1 <= cut.x0 + 0.01 || box.x0 >= cut.x1 - 0.01 || box.z1 <= cut.z0 + 0.01 || box.z0 >= cut.z1 - 0.01) {
    return [box]
  }
  const out: Bounds2D[] = []
  if (box.x0 < cut.x0 - 0.01) out.push({ x0: box.x0, x1: cut.x0, z0: box.z0, z1: box.z1 })
  if (box.x1 > cut.x1 + 0.01) out.push({ x0: cut.x1, x1: box.x1, z0: box.z0, z1: box.z1 })
  const midX0 = Math.max(box.x0, cut.x0)
  const midX1 = Math.min(box.x1, cut.x1)
  if (midX1 - midX0 > 0.02) {
    if (box.z0 < cut.z0 - 0.01) out.push({ x0: midX0, x1: midX1, z0: box.z0, z1: cut.z0 })
    if (box.z1 > cut.z1 + 0.01) out.push({ x0: midX0, x1: midX1, z0: cut.z1, z1: box.z1 })
  }
  return out
}

function buildTiledCeiling(
  b: Batch,
  box: Bounds2D,
  ceilY: number,
  tileX: number,
  tileZ: number,
  mat: T.Material,
  backingColor: number,
  darkMode: boolean,
) {
  let regions: Bounds2D[] = [box]
  for (const hole of ALL_WELL_HOLES) {
    regions = regions.flatMap((r) => subtractRect(r, hole))
  }
  for (const reg of regions) {
    const rw = reg.x1 - reg.x0
    const rd = reg.z1 - reg.z0
    if (rw < 0.08 || rd < 0.08) continue
    const nx = Math.max(1, Math.round(rw / tileX))
    const nz = Math.max(1, Math.round(rd / tileZ))
    const sx = rw / nx
    const sz = rd / nz
    for (let i = 0; i < nx; i++) {
      const cx = reg.x0 + (i + 0.5) * sx
      for (let j = 0; j < nz; j++) {
        const cz = reg.z0 + (j + 0.5) * sz
        // Opaque watertight backing slab immediately above visible acoustic panel
        b.block(cx, ceilY + 0.08, cz, sx + 0.03, 0.09, sz + 0.03, backingColor, solid)
        b.block(cx, ceilY, cz, sx + 0.015, 0.06, sz + 0.015, darkMode ? 0xffffff : 0xf4f3ee, mat)
        if ((i + j) % 2 === 0 && sx >= 1.2 && sz >= 1.2) {
          ceilingSpot(b, cx, ceilY, cz, darkMode ? 0.22 : 0.18, true)
        }
      }
    }
  }
}

function buildCrostCeilingsFloorAndSigns(b: Batch) {
  const crostCeilMat = crostRibbedCeilingMaterial(1.2, 1.2)
  const daimaruCeilMat = daimaruBaffleCeilingMaterial(1.5, 1.5)
  const crostFloorMat = crostTileFloorMaterial(42, 2.2)

  // 7a. CROST Beige Large-Format Stone Tile Floor + Continuous East-West Tactile Guide
  b.block(-9.2, 0.024, CROST_FRONT + 4.45, 203.2, 0.008, 8.85, 0xffffff, crostFloorMat)
  tactileStrip(b, -111.9, CROST_FRONT + 6.2, 90, CROST_FRONT + 6.2)
  const foot = southReturn.lower.from
  tactileStrip(b, foot.x, CROST_FRONT + 6.2, foot.x, foot.z + 0.56)
  for (const { flights } of crostEntrances) {
    for (const r of flights) {
      if (!r.moving) tactileStrip(b, r.from.x, CROST_FRONT + 6.2, r.from.x, r.from.z + 0.64)
    }
  }

  buildTiledCeiling(b, { x0: -96.94, x1: 92.8, z0: CROST_FRONT - 2, z1: CROST_FRONT + 9 }, CROST_CEIL_LOCAL_Y, 4, 3.7, crostCeilMat, 0xd8d5cc, false)
  buildTiledCeiling(b, { x0: -119.35, x1: -96.94, z0: 38.6, z1: CROST_FRONT + 9 }, CROST_CEIL_LOCAL_Y, 3.6, 3.1, crostCeilMat, 0xd8d5cc, false)
  for (const shop of crostTenants) {
    if (shop.hasWestCorner || shop === crostQb.shop) continue
    b.block((shop.x0 + shop.x1) / 2, CROST_CEIL_LOCAL_Y - 0.04, CROST_FRONT + 0.25, shop.x1 - shop.x0 - 0.04, 0.04, 0.16, 0xfff0d4, glow)
  }

  buildTiledCeiling(b, CONNECTOR_FLOOR, CROST_CEIL_LOCAL_Y, 2.15, 2.2, crostCeilMat, 0xd8d5cc, false)

  // 7d. Watertight Dark Architectural Baffle Ceiling across Daimaru B1 Central South Hall (1,586 m2)
  buildTiledCeiling(
    b,
    { x0: -15.9, x1: 9.9, z0: 74.6, z1: 132.0 },
    DAIMARU_CEIL_LOCAL_Y,
    3.2,
    3.6,
    daimaruCeilMat,
    0x1b1e24,
    true,
  )
  // Recessed warm linear light coves running the full length of Daimaru Hall baffle ceiling (nave + perimeter wash)
  for (const lx of [-14.2, -7.4, 3.2, 8.2]) {
    b.block(lx, DAIMARU_CEIL_LOCAL_Y - 0.045, 103.3, 0.22, 0.05, 56.6, crostTrimDark, steel)
    b.block(lx, DAIMARU_CEIL_LOCAL_Y - 0.075, 103.3, 0.13, 0.03, 56.2, 0xffe4b3, glow)
  }

  // Overhead signs are centred on the same aisle as the map pins.
  const crostSigns: readonly {
    readonly x: number
    readonly westJp: string
    readonly westEn: string
    readonly eastJp: string
    readonly eastEn: string
  }[] = [
    {
      x: -88.0,
      westJp: 'JR大阪駅 桜橋口 ・ 桜橋アベニュー',
      westEn: 'Sakurabashi Gate / Sakurabashi Ave',
      eastJp: 'クロスト中央 ・ 大丸梅田店 ・ 阪神',
      eastEn: 'CROST Central / Daimaru / Hanshin',
    },
    {
      x: -56.0,
      westJp: '桜橋口 ・ 飲食エリア ・ 四つ橋線',
      westEn: 'Sakurabashi / Dining / Yotsubashi Line',
      eastJp: '大丸梅田店 ・ 中央南口 ・ Anker',
      eastEn: 'Daimaru B1 / Central South / Anker',
    },
    {
      x: -24.0,
      westJp: 'マツモトキヨシ ・ 桜橋口 1F',
      westEn: 'Matsukiyo / Sakurabashi Gate 1F',
      eastJp: '大丸梅田店 B1 ・ 阪神電車 ・ 御堂筋線',
      eastEn: 'Daimaru B1 / Hanshin / Midosuji Line',
    },
    {
      x: 18.0,
      westJp: '大丸梅田店 ・ 中央南口 ・ 桜橋口',
      westEn: 'Daimaru B1 / Central South / Sakurabashi',
      eastJp: 'Anker ・ SUIT SELECT ・ 御堂筋線',
      eastEn: 'Anker / Suit Select / Midosuji Subway',
    },
    {
      x: 50.0,
      westJp: '中央南口 ・ 大丸梅田店 ・ クロスト西',
      westEn: 'Central South / Daimaru / CROST West',
      eastJp: '南口・御堂筋口 ・ 阪急 ・ ホワイティ',
      eastEn: 'South & Midosuji Gates / Hankyu / Whity',
    },
    {
      x: 78.0,
      westJp: 'クロスト大阪 ・ JR大阪駅 中央南口',
      westEn: 'CROST Osaka / JR Osaka Central South',
      eastJp: '地下鉄御堂筋線 梅田 ・ 阪急大阪梅田',
      eastEn: 'Midosuji Line Umeda / Hankyu Sta.',
    },
  ]
  for (const s of crostSigns) {
    umedaHangingSign(b, {
      x: s.x,
      y: 3.04,
      z: CROST_AISLE,
      w: 4.8,
      h: 0.78,
      rot: halfPi,
      ceilingY: CROST_CEIL_LOCAL_Y,
      theme: 'umedaTransit',
      name: `CROST B1 overhead sign x=${s.x}`,
      front: { jp: s.westJp, en: s.westEn, badges: ['JR', 'Y11'], arrow: 'up' },
      back: { jp: s.eastJp, en: s.eastEn, badges: ['HS', 'M16'], arrow: 'up' },
    })
  }
}

// ----------------------------------------------------------------------------
// Main Export: crostArt(scene) -> visibility updater (p: Pos) => void
// ----------------------------------------------------------------------------
export function crostArt(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'CROST B1F, Daimaru Central South Hall & Sakurabashi Avenue'
  scene.add(root)

  // Group 1: World-space Escalator Well Aprons + 1F/B1 Portal Headers (visible from 1F & B1!)
  const portals = new T.Group()
  portals.name = 'CROST 1F-B1 Escalator Wells & Portals'
  root.add(portals)
  const portalBatch = new Batch(portals)
  buildEscalatorPortals(portalBatch)
  portalBatch.finish(128)

  // Group 2: B1 Local-Space Interiors (CROST 1-15, South Connector, Daimaru Hall, Diagonal, Sakurabashi Ave)
  const b1 = new T.Group()
  b1.name = 'CROST & Daimaru B1 Interiors'
  b1.position.y = CROST_B1_Y
  root.add(b1)
  const b1Batch = new Batch(b1)
  const pharmacyDetail = pharmacyArt(b1)
  const cornerDetail = southCorner(b1)
  buildCrostStorefronts(b1Batch)
  buildSouthConnector(b1Batch)
  buildDaimaruCentralSouthHall(b1Batch)
  buildDiagonalCorridor(b1Batch)
  buildSakurabashiAvenue(b1Batch)
  buildCrostCeilingsFloorAndSigns(b1Batch)
  b1Batch.finish(148)

  // Distance + floor culling: keep visible on B1 AND on 1F (so players looking down
  // #67/#68/#69 escalator wells from 1F see full bright B1 interiors, never empty void!).
  return (p: Pos) => {
    const near = Math.abs(p.x + 12) < 185 && Math.abs(p.z - 84) < 165
    portals.visible = near && p.y >= -10 && p.y <= 5.5
    b1.visible = near && p.y >= -10 && p.y <= 2.2
    pharmacyDetail.visible = b1.visible && Math.hypot(p.x - crostPharmacy.room.site.x, p.z - crostPharmacy.room.site.z) < 43
    cornerDetail.visible = b1.visible && Math.hypot(p.x - crostShirts.room.site.x, p.z - CROST_FRONT) < 42
  }
}
