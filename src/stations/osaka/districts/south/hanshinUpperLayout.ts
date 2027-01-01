import {
  inRing,
  orientedRect,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
  type Seat,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import {
  HANSHIN_11F_OUTLINE,
  HANSHIN_12F_ROOF_OUTLINE,
  HANSHIN_8F_OUTLINE,
  HANSHIN_9F_OUTLINE,
  HANSHIN_CEIL_SPECS,
  HANSHIN_LEVELS,
  HANSHIN_UPPER_PIERS,
  HANSHIN_UPPER_RAMPS,
  inHanshinCoreClearance,
  type Box2D,
} from './hanshinUpperCore.ts'

// ============================================================================
// Wave 1 — Hanshin Department Store Umeda Main Store Upper Floors
//   8F Event Hall & Art Gallery (y = 29.5)
//   9F Hanshin Daishokudo: 8 Signature Restaurants + HANSHIN FOOD HALL (y = 33.0)
//   11F Umeda South Hall / Sky Lobby East Transfer Vestibule (y = 45.0)
//   12F Open-Air Rooftop Plaza & Hanjo Inari Shrine (y = 51.0)
//
// Pure Node-safe geometry & collision contract (ZERO Three.js / DOM imports;
// runnable under Node 24 --experimental-strip-types).
// Verified against 2026-12-15 18:18 JST official Hanshin floor maps & photos.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export const HANSHIN_8F_Y = HANSHIN_LEVELS.F8 // 29.5
export const HANSHIN_9F_Y = HANSHIN_LEVELS.F9 // 33
export const HANSHIN_11F_Y = HANSHIN_LEVELS.F11 // 45
export const HANSHIN_12F_Y = HANSHIN_LEVELS.F12 // 51

export type HanshinFaceDir = 'north' | 'south' | 'east' | 'west'
export type HanshinUpperStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type Hanshin8fZoneSpec = {
  readonly id: string
  readonly name: string
  readonly jp: string
  readonly sub: string
  readonly kind: 'boutique' | 'gallery' | 'jewelry' | 'sleep' | 'gift' | 'service' | 'restroom'
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: HanshinFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly accent: string
  readonly staffed?: boolean
}

export type Hanshin8fEventIslandSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly theme: 'winter' | 'osechi' | 'craft'
  readonly labelJp: string
  readonly labelEn: string
}

export type Hanshin9fVenueSpec = {
  readonly id: string
  readonly zone: 'restaurant' | 'foodHall' | 'cafe' | 'premium' | 'restroom'
  readonly name: string
  readonly jp: string
  readonly sub: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: HanshinFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly accent: string
  readonly theme:
    | 'yakiniku'
    | 'sushi'
    | 'soba'
    | 'washoku'
    | 'grill'
    | 'udon'
    | 'unagi'
    | 'chinese'
    | 'harami'
    | 'italian'
    | 'kushi'
    | 'curry'
    | 'vietnam'
    | 'okonomi'
    | 'asian'
    | 'starbucks'
    | 'premium'
    | 'restroom'
  readonly norenText?: string
  readonly staffed?: boolean
}

export type Hanshin9fTableSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly kind: 'hallTable' | 'sbuxTable' | 'alcoveTable'
}

export type Hanshin9fPlanterSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly yaw: number
}

export type Hanshin9fBarSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly seatCount: number
  readonly kind: 'northView' | 'botaniBar'
}

export type HanshinLinearBenchSpec = {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly length: number
  readonly depth: number
  /** Local +Z is the seated gaze direction. */
  readonly yaw: number
  readonly seatCount: number
  readonly underGlow: boolean
  readonly seatPrefix: string
}

export type HanshinRingBenchSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly outerR: number
  readonly innerR: number
  readonly seatCount: number
  readonly seatPrefix: string
  readonly treeKind: number
}

export type HanshinRoofPlanterSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly treeCount: number
  readonly seed: number
}

export type Hanshin11fWallSpec = {
  readonly id: string
  readonly kind: 'officeScreen' | 'southHallFacade' | 'northGlass' | 'kiosk'
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: HanshinFaceDir
}

// ============================================================================
// Escalator Well Cutouts (Single Source of Truth for Art Floor/Ceiling Holes)
// ============================================================================

export function boxToRing(b: Box2D, pad = 0): Point[] {
  return [
    [b.x0 - pad, b.z0 - pad],
    [b.x1 + pad, b.z0 - pad],
    [b.x1 + pad, b.z1 + pad],
    [b.x0 - pad, b.z1 + pad],
  ]
}

export const HANSHIN_UPPER_WELLS = {
  /** Floor holes where 7F->8F escalators emerge into 8F floor (y=29.5) */
  f8FloorHoles: [
    { x0: 67.6, x1: 77.4, z0: 190.1, z1: 193.7 } as Box2D,
    { x0: 102.0, x1: 111.8, z0: 224.6, z1: 228.2 } as Box2D,
  ],
  /** Ceiling holes in 8F ceiling (y=32.65) for 8F->9F escalators */
  f8CeilHoles: [
    { x0: 67.6, x1: 77.4, z0: 194.1, z1: 197.7 } as Box2D,
    { x0: 102.0, x1: 111.8, z0: 230.2, z1: 233.8 } as Box2D,
  ],
  /** Floor holes in 9F floor overlay (y=33) where 8F->9F escalators arrive */
  f9FloorHoles: [
    { x0: 67.6, x1: 77.4, z0: 194.1, z1: 197.7 } as Box2D,
    { x0: 102.0, x1: 111.8, z0: 230.2, z1: 233.8 } as Box2D,
  ],
  /** Ceiling hole in 9F ceiling (y=38.2) for 9F->11F single uphill escalator */
  f9CeilHoles: [{ x0: 123.9, x1: 127.1, z0: 244.2, z1: 270.0 } as Box2D],
  /** Floor hole in 11F floor overlay (y=45) matching exact floors.json escalator cutout */
  f11FloorHoles: [{ x0: 124.45, x1: 126.55, z0: 245.0, z1: 269.0 } as Box2D],
} as const

// ============================================================================
// Floorplan, Seats, Staff & Meeting Points Builders
// ============================================================================

export const hanshinUpperPlan = floorplan()
export const hanshinUpperSeats: Seat[] = []
const staffList: HanshinUpperStaffSpec[] = []
const meetingList: Spawn[] = []

const g = hanshinUpperPlan.at()

// 1. Lay all 4 walkable slabs strictly matching hanshinUpperCore.ts outlines
g.polygon(HANSHIN_8F_Y, HANSHIN_8F_OUTLINE as Point[], 'mall')
g.polygon(HANSHIN_9F_Y, HANSHIN_9F_OUTLINE as Point[], 'mall')
g.polygon(HANSHIN_11F_Y, HANSHIN_11F_OUTLINE as Point[], 'gallery')
g.polygon(HANSHIN_12F_Y, HANSHIN_12F_ROOF_OUTLINE as Point[], 'roofGarden')

// 2. Register all 5 escalators from HANSHIN_UPPER_RAMPS
export const hanshinUpperRamps: Ramp[] = []
for (const spec of HANSHIN_UPPER_RAMPS) {
  const flight = g.stairs(
    spec.fromY,
    spec.x0,
    spec.z0,
    spec.x1,
    spec.z1,
    spec.w,
    spec.paired ? 'pair' : true,
    spec.toY - spec.fromY,
  )
  if (spec.direction) flight.direction = spec.direction
  hanshinUpperRamps.push(flight)
}

// Helper to add axis-aligned block collider
function addBoxCollider(y: number, x0: number, x1: number, z0: number, z1: number, h: number) {
  g.block(y, (x0 + x1) * 0.5, (z0 + z1) * 0.5, x1 - x0, z1 - z0, 0, h)
}

function addLinearBenchSeats(spec: HanshinLinearBenchSpec) {
  const site: Site = { x: spec.x, z: spec.z, yaw: spec.yaw }
  const usable = Math.max(0.8, spec.length - 0.85)
  const pitch = spec.seatCount > 1 ? usable / (spec.seatCount - 1) : 0
  // Seat cushion lies inside the bench collider; stand sits 0.92 m in front (+v)
  const seatV = spec.depth * 0.14
  const standV = spec.depth * 0.5 + 0.62
  for (let i = 0; i < spec.seatCount; i++) {
    const u = spec.seatCount > 1 ? -usable * 0.5 + i * pitch : 0
    hanshinUpperSeats.push(chair(site, `${spec.seatPrefix}:${i}`, spec.y, u, seatV, 0, 0.46, u, standV))
  }
}

function addRingBenchSeats(spec: HanshinRingBenchSpec) {
  const seatR = spec.outerR - 0.3
  const standR = spec.outerR + 0.66
  for (let i = 0; i < spec.seatCount; i++) {
    const ang = (i / spec.seatCount) * pi * 2 + 0.22
    const sx = spec.x + Math.sin(ang) * seatR
    const sz = spec.z + Math.cos(ang) * seatR
    const ax = spec.x + Math.sin(ang) * standR
    const az = spec.z + Math.cos(ang) * standR
    hanshinUpperSeats.push({
      id: `${spec.seatPrefix}:${i}`,
      x: sx,
      y: HANSHIN_12F_Y,
      z: sz,
      yaw: ang,
      height: 0.46,
      stand: { x: ax, y: HANSHIN_12F_Y, z: az },
    })
  }
}

// ============================================================================
// 3. Structural Piers on 8F & 9F (Strictly Cleared of Lifts, Escalators & Edges)
// ============================================================================

function safePiersFor(outline: readonly Point[], floorY: number): readonly Point[] {
  const out: Point[] = []
  for (const [px, pz] of HANSHIN_UPPER_PIERS) {
    if (inHanshinCoreClearance(px, pz, floorY, 0.8)) continue
    const ring = outline as Point[]
    // Verify pier footprint + 0.9 m margin sits cleanly inside outline
    if (
      inRing(ring, px - 0.9, pz - 0.9) &&
      inRing(ring, px + 0.9, pz - 0.9) &&
      inRing(ring, px + 0.9, pz + 0.9) &&
      inRing(ring, px - 0.9, pz + 0.9)
    ) {
      out.push([px, pz])
    }
  }
  return out
}

export const HANSHIN_8F_PIERS: readonly Point[] = safePiersFor(HANSHIN_8F_OUTLINE, HANSHIN_8F_Y)
export const HANSHIN_9F_PIERS: readonly Point[] = safePiersFor(HANSHIN_9F_OUTLINE, HANSHIN_9F_Y)

for (const [px, pz] of HANSHIN_8F_PIERS) {
  g.block(HANSHIN_8F_Y, px, pz, 0.98, 0.98, 0, HANSHIN_CEIL_SPECS.F8.ceilY - HANSHIN_8F_Y)
}
for (const [px, pz] of HANSHIN_9F_PIERS) {
  g.block(HANSHIN_9F_Y, px, pz, 0.98, 0.98, 0, HANSHIN_CEIL_SPECS.F9.ceilY - HANSHIN_9F_Y)
}

// ============================================================================
// 4. 8F (y = 29.5) — 催場 (Event Hall), Ladies' Formal, ART GALLERY & Jewelry
// ============================================================================

const H8 = 3.05

export const HANSHIN_8F_ZONES: readonly Hanshin8fZoneSpec[] = [
  // Far-NW Restroom Block (clears West Lift [44.4..53.4])
  {
    id: 'hs8fRestroomNW',
    name: 'Restrooms',
    jp: 'トイレ・多目的トイレ',
    sub: 'RESTROOM',
    kind: 'restroom',
    x0: 23.2,
    x1: 32.5,
    z0: 188.4,
    z1: 199.0,
    height: H8,
    front: 'east',
    fasciaBg: '#3f464d',
    fasciaFg: '#f5f2ea',
    accent: '#c7aa7c',
  },
  // North-Central Boutique Band (between West Esc x<=82.3 and Central Lift x>=100.0; north of pier [89.71,195.4])
  {
    id: 'hs8fChifure',
    name: 'Formal & Chifure',
    jp: 'フォーマル・ちふれ・フォンテーヌ',
    sub: 'LADIES FORMAL & BEAUTY',
    kind: 'boutique',
    x0: 84.0,
    x1: 98.2,
    z0: 188.2,
    z1: 192.4,
    height: H8,
    front: 'south',
    fasciaBg: '#ede5da',
    fasciaFg: '#3b332c',
    accent: '#b48a6c',
    staffed: true,
  },
  // West Ladies' Apparel & Formal Boutiques
  {
    id: 'hs8fRossa',
    name: 'Rossa · Formal Salon',
    jp: 'ロッサ・婦人フォーマル',
    sub: 'ELEGANT LADIES WEAR',
    kind: 'boutique',
    x0: 23.6,
    x1: 35.5,
    z0: 202.5,
    z1: 211.5,
    height: H8,
    front: 'east',
    fasciaBg: '#f3ece4',
    fasciaFg: '#3c312b',
    accent: '#c48f82',
    staffed: true,
  },
  {
    id: 'hs8fMcgregor',
    name: 'McGREGOR · B-Three',
    jp: 'マックレガー・ビースリー',
    sub: 'CASUAL & STRETCH PANTS',
    kind: 'boutique',
    x0: 23.6,
    x1: 35.5,
    z0: 214.0,
    z1: 223.5,
    height: H8,
    front: 'east',
    fasciaBg: '#ebe4dc',
    fasciaFg: '#2d3138',
    accent: '#7a8ea3',
  },
  {
    id: 'hs8fCustomerService',
    name: 'Halmek · Customer Service',
    jp: 'ハルメク・お客様相談室',
    sub: 'CUSTOMER DESK & HALMEK',
    kind: 'service',
    x0: 23.6,
    x1: 38.5,
    z0: 226.8,
    z1: 235.8,
    height: H8,
    front: 'north',
    fasciaBg: '#e8e0d3',
    fasciaFg: '#342c24',
    accent: '#9c8056',
    staffed: true,
  },
  // South-East Wing — Fine Art, Jewelry & ART GALLERY (2025-12 renewal)
  {
    id: 'hs8fJewelry',
    name: 'Jewelry & Chikanko · Antiques',
    jp: '宝飾品・芝翫香・書画骨董',
    sub: 'FINE JEWELRY & ANTIQUES',
    kind: 'jewelry',
    x0: 124.2,
    x1: 135.2,
    z0: 263.5,
    z1: 281.5,
    height: H8,
    front: 'east',
    fasciaBg: '#272a2e',
    fasciaFg: '#f4e6ca',
    accent: '#cfa968',
    staffed: true,
  },
  {
    id: 'hs8fArtGallery',
    name: 'ART GALLERY',
    jp: 'アートギャラリー',
    sub: 'CONTEMPORARY ART & EXHIBITION',
    kind: 'gallery',
    x0: 145.5,
    x1: 155.8,
    z0: 268.0,
    z1: 291.5,
    height: H8,
    front: 'west',
    fasciaBg: '#f6f4ef',
    fasciaFg: '#1f2226',
    accent: '#c59c62',
    staffed: true,
  },
  // Far-South Wing — Brain Sleep & Gift Salon / Midorikai
  {
    id: 'hs8fBrainSleep',
    name: 'BRAIN SLEEP · Well Sleep Clinic',
    jp: 'ブレインスリープ・ウェルスリープ',
    sub: 'SLEEP TECH & WELLNESS',
    kind: 'sleep',
    x0: 125.4,
    x1: 137.0,
    z0: 294.5,
    z1: 311.0,
    height: H8,
    front: 'east',
    fasciaBg: '#e4eef4',
    fasciaFg: '#1c3244',
    accent: '#5693b8',
  },
  {
    id: 'hs8fGiftCounter',
    name: 'Gift Counter · Hanshin Midorikai',
    jp: 'ご進物カウンター・阪神みどり会',
    sub: 'GIFT CERTIFICATES & SALON',
    kind: 'gift',
    x0: 145.5,
    x1: 155.5,
    z0: 295.0,
    z1: 310.5,
    height: H8,
    front: 'west',
    fasciaBg: '#eee5d8',
    fasciaFg: '#3a3026',
    accent: '#1a5242',
    staffed: true,
  },
]

for (const z of HANSHIN_8F_ZONES) {
  addBoxCollider(HANSHIN_8F_Y, z.x0, z.x1, z.z0, z.z1, z.height)
}

// 8F Open Event Hall (催場) Seasonal Winter Fair & Osechi Exhibition Islands
export const HANSHIN_8F_ISLANDS: readonly Hanshin8fEventIslandSpec[] = [
  {
    id: 'hs8fEventOsechi',
    x: 71.0,
    z: 204.2,
    w: 11.5,
    d: 2.8,
    h: 1.55,
    theme: 'osechi',
    labelJp: 'おせち・歳暮 ご予約承り',
    labelEn: 'NEW YEAR OSECHI & WINTER GIFTS',
  },
  {
    id: 'hs8fEventWestA',
    x: 56.0,
    z: 211.5,
    w: 11.0,
    d: 4.2,
    h: 1.8,
    theme: 'winter',
    labelJp: '阪神 大催事場 ウィンターフェア',
    labelEn: 'HANSHIN 8F WINTER MARKET',
  },
  {
    id: 'hs8fEventMidA',
    x: 76.5,
    z: 212.5,
    w: 12.0,
    d: 4.2,
    h: 1.8,
    theme: 'winter',
    labelJp: '冬のクラフト＆グルメ展',
    labelEn: 'WINTER CRAFT & GOURMET FAIR',
  },
  {
    id: 'hs8fEventEastA',
    x: 103.0,
    z: 211.5,
    w: 12.5,
    d: 4.2,
    h: 1.8,
    theme: 'craft',
    labelJp: '阪神 催場 ギャラリー＆雑貨',
    labelEn: 'SEASONAL EXHIBITION PAVILION',
  },
  {
    id: 'hs8fEventPickup',
    x: 68.0,
    z: 229.5,
    w: 14.0,
    d: 3.4,
    h: 1.45,
    theme: 'osechi',
    labelJp: '催事商品お渡し場・特設カウンター',
    labelEn: 'EVENT PICKUP & CONCIERGE',
  },
  {
    id: 'hs8fEventSouthPop',
    x: 136.0,
    z: 249.0,
    w: 8.4,
    d: 3.6,
    h: 1.65,
    theme: 'craft',
    labelJp: 'アート＆冬の贈り物 特設ステージ',
    labelEn: 'ART & GIFT POP-UP STAGE',
  },
]

for (const isl of HANSHIN_8F_ISLANDS) {
  g.block(HANSHIN_8F_Y, isl.x, isl.z, isl.w, isl.d, 0, isl.h)
}

// 8F Panoramic Oak Resting Benches along NE Midosuji Window Curve (4 interactive seats)
export const HANSHIN_8F_BENCHES: readonly HanshinLinearBenchSpec[] = [
  {
    id: 'hs8fBenchN',
    y: HANSHIN_8F_Y,
    x: 122.0,
    z: 204.0,
    length: 3.2,
    depth: 0.72,
    yaw: -0.68,
    seatCount: 2,
    underGlow: false,
    seatPrefix: 'hsTop:8fBenchN',
  },
  {
    id: 'hs8fBenchE',
    y: HANSHIN_8F_Y,
    x: 137.0,
    z: 220.5,
    length: 3.2,
    depth: 0.72,
    yaw: -1.02,
    seatCount: 2,
    underGlow: false,
    seatPrefix: 'hsTop:8fBenchE',
  },
]

for (const b of HANSHIN_8F_BENCHES) {
  g.block(b.y, b.x, b.z, b.length, b.depth, b.yaw, 0.56)
  addLinearBenchSeats(b)
}

// ============================================================================
// 5. 9F (y = 33.0) — 阪神大食堂 (8 West Restaurants + HANSHIN FOOD HALL)
// ============================================================================

const H9 = 4.6

// Iconic Central Circular Stone-Mosaic Plaza & Hanging Double-Ring Sign Center
export const HANSHIN_9F_FOOD_RING = {
  x: 115.5,
  z: 212.5,
  outerR: 4.15,
  innerR: 3.25,
  plazaR: 5.4,
  ringY: HANSHIN_9F_Y + 3.55,
  ceilY: HANSHIN_CEIL_SPECS.F9.ceilY,
} as const

// 9F VACAN Restaurant Directory / Crowd Status Kiosk (standing between Restaurant St. & Food Hall)
export const HANSHIN_9F_VACAN_KIOSK = {
  x: 82.0,
  z: 214.0,
  w: 1.4,
  d: 0.65,
  h: 1.85,
  yaw: 0,
} as const
g.block(HANSHIN_9F_Y, HANSHIN_9F_VACAN_KIOSK.x, HANSHIN_9F_VACAN_KIOSK.z, 1.4, 0.65, 0, 1.85)

export const HANSHIN_9F_VENUES: readonly Hanshin9fVenueSpec[] = [
  // ---- NW Service & Restroom Block ----
  {
    id: 'hs9fRestroomNW',
    zone: 'restroom',
    name: 'Restrooms & Lockers',
    jp: 'トイレ・冷蔵ロッカー',
    sub: 'RESTROOM & LOCKERS',
    x0: 23.2,
    x1: 32.0,
    z0: 188.4,
    z1: 198.5,
    height: H9,
    front: 'east',
    fasciaBg: '#363a3e',
    fasciaFg: '#f4f0e8',
    accent: '#c29f6e',
    theme: 'restroom',
  },

  // ---- WEST SIDE: 8 Iconic Independent Heritage Restaurants (レストラン街) ----
  {
    id: 'hs9fDosanjin',
    zone: 'restaurant',
    name: 'Dosanjin Soba',
    jp: '土山人',
    sub: 'ARTISAN HANDMADE SOBA',
    x0: 34.5,
    x1: 43.2,
    z0: 188.4,
    z1: 196.8,
    height: H9,
    front: 'south',
    fasciaBg: '#231f1c',
    fasciaFg: '#f5efe2',
    accent: '#a9895d',
    theme: 'soba',
    norenText: '土山人',
  },
  {
    id: 'hs9fShokudoen',
    zone: 'restaurant',
    name: 'Shokudoen Yakiniku',
    jp: '食道園',
    sub: 'OSAKA HERITAGE YAKINIKU',
    x0: 54.5,
    x1: 66.2,
    z0: 201.5,
    z1: 209.0,
    height: H9,
    front: 'south',
    fasciaBg: '#1d1917',
    fasciaFg: '#f4e7ce',
    accent: '#a32c24',
    theme: 'yakiniku',
    staffed: true,
  },
  {
    id: 'hs9fHanedaIchiba',
    zone: 'restaurant',
    name: 'Haneda Ichiba Sushi',
    jp: '超速鮮魚寿司 羽田市場',
    sub: 'AIR-FLOWN FRESH SUSHI',
    x0: 68.8,
    x1: 80.5,
    z0: 201.5,
    z1: 209.0,
    height: H9,
    front: 'south',
    fasciaBg: '#222b36',
    fasciaFg: '#faf6ee',
    accent: '#d4a65a',
    theme: 'sushi',
    norenText: '羽田市場',
    staffed: true,
  },
  {
    id: 'hs9fIchiroku',
    zone: 'restaurant',
    name: 'Ichiroku Saryo',
    jp: '一六茶寮',
    sub: 'WASHOKU · ICHIJYU ROKU-SAI',
    x0: 23.6,
    x1: 35.5,
    z0: 202.5,
    z1: 213.5,
    height: H9,
    front: 'east',
    fasciaBg: '#efe7da',
    fasciaFg: '#2a221c',
    accent: '#b43528',
    theme: 'washoku',
    norenText: '一六茶寮',
  },
  {
    id: 'hs9fMimiu',
    zone: 'restaurant',
    name: 'Mimiu Udon-Suki',
    jp: '美々卯',
    sub: 'UDON-SUKI & JAPANESE CUISINE',
    x0: 23.6,
    x1: 35.5,
    z0: 218.5,
    z1: 231.5,
    height: H9,
    front: 'east',
    fasciaBg: '#202833',
    fasciaFg: '#f7f2e8',
    accent: '#c8a870',
    theme: 'udon',
    norenText: '美々卯',
    staffed: true,
  },
  {
    id: 'hs9fHarijyu',
    zone: 'restaurant',
    name: 'Harijyu Grill',
    jp: 'はり重グリル',
    sub: 'CLASSIC OSAKA YOSHOKU GRILL',
    x0: 49.0,
    x1: 62.5,
    z0: 216.0,
    z1: 223.2,
    height: H9,
    front: 'north',
    fasciaBg: '#4c2620',
    fasciaFg: '#f6ebd8',
    accent: '#d4af6e',
    theme: 'grill',
    staffed: true,
  },
  {
    id: 'hs9fUoi',
    zone: 'restaurant',
    name: 'Sumiyaki Unagi Uoi',
    jp: '炭焼きうなぎの魚伊',
    sub: 'CHARCOAL-GRILLED EEL',
    x0: 49.0,
    x1: 62.5,
    z0: 229.8,
    z1: 236.0,
    height: H9,
    front: 'north',
    fasciaBg: '#1f1d1b',
    fasciaFg: '#f5eee0',
    accent: '#b83226',
    theme: 'unagi',
    norenText: '魚伊',
  },
  {
    id: 'hs9fLaoFuuTsai',
    zone: 'restaurant',
    name: 'KOBE Lao Fuu Tsai',
    jp: '老虎菜',
    sub: 'MODERN CHINESE CUISINE',
    x0: 65.5,
    x1: 79.2,
    z0: 229.8,
    z1: 236.0,
    height: H9,
    front: 'north',
    fasciaBg: '#2c221d',
    fasciaFg: '#f4e6cc',
    accent: '#c44b2b',
    theme: 'chinese',
  },

  // ---- CENTER & EAST: 8 HANSHIN FOOD HALL Stalls ----
  {
    id: 'hs9fKachuka',
    zone: 'foodHall',
    name: 'Kachuka Shaochu',
    jp: '華中華小厨',
    sub: 'DIM SUM & CHINESE KITCHEN',
    x0: 84.5,
    x1: 92.2,
    z0: 201.5,
    z1: 206.6,
    height: 3.6,
    front: 'south',
    fasciaBg: '#1e1f22',
    fasciaFg: '#f8f4ec',
    accent: '#c94632',
    theme: 'chinese',
    staffed: true,
  },
  {
    id: 'hs9fLacerba',
    zone: 'foodHall',
    name: 'Tablo Lacerba',
    jp: 'タブロ∈ラチェルバ',
    sub: 'ITALIAN PASTA & GRILL',
    x0: 93.0,
    x1: 101.8,
    z0: 201.5,
    z1: 206.6,
    height: 3.6,
    front: 'south',
    fasciaBg: '#232426',
    fasciaFg: '#f8f4ec',
    accent: '#c7975c',
    theme: 'italian',
  },
  {
    id: 'hs9fHarami',
    zone: 'foodHall',
    name: 'Kitashinchi Harami',
    jp: '北新地はらみ',
    sub: 'CHARCOAL BEEF HARAMI BOWL',
    x0: 113.5,
    x1: 122.2,
    z0: 199.5,
    z1: 204.2,
    height: 3.6,
    front: 'south',
    fasciaBg: '#1c1d1f',
    fasciaFg: '#faf7f0',
    accent: '#d8b26e',
    theme: 'harami',
    norenText: '北新地 肉',
    staffed: true,
  },
  {
    id: 'hs9fRiveGauche',
    zone: 'foodHall',
    name: 'RIVE GAUCHE',
    jp: 'リヴゴーシュ',
    sub: 'VIETNAMESE PHO & BANH MI',
    x0: 123.5,
    x1: 131.5,
    z0: 207.5,
    z1: 212.0,
    height: 3.6,
    front: 'south',
    fasciaBg: '#1d2124',
    fasciaFg: '#f8f5ef',
    accent: '#6f9c74',
    theme: 'vietnam',
    staffed: true,
  },
  {
    id: 'hs9fChibo',
    zone: 'foodHall',
    name: "Chibo's kitchen",
    jp: '千房 チボウズキッチン',
    sub: 'OSAKA OKONOMIYAKI & YAKISOBA',
    x0: 83.2,
    x1: 92.2,
    z0: 219.5,
    z1: 224.2,
    height: 3.6,
    front: 'north',
    fasciaBg: '#221d1a',
    fasciaFg: '#fbf3e2',
    accent: '#cf502b',
    theme: 'okonomi',
    staffed: true,
  },
  {
    id: 'hs9fTonbo',
    zone: 'foodHall',
    name: 'Tonbo Agemonoten',
    jp: '蜻蛉揚物店 北新地again',
    sub: 'ARTISAN KUSHIAGE FRYING BAR',
    x0: 82.0,
    x1: 88.2,
    z0: 231.5,
    z1: 236.0,
    height: 3.6,
    front: 'north',
    fasciaBg: '#1f2224',
    fasciaFg: '#f8f4ea',
    accent: '#c99b52',
    theme: 'kushi',
  },
  {
    id: 'hs9fAsianRepublic',
    zone: 'foodHall',
    name: 'ASIAN REPUBLIC',
    jp: 'アジアン・リパブリック',
    sub: 'THAI & ASIAN STREET PLATES',
    x0: 133.5,
    x1: 140.2,
    z0: 220.5,
    z1: 226.5,
    height: 3.6,
    front: 'west',
    fasciaBg: '#242321',
    fasciaFg: '#faf3e4',
    accent: '#d68232',
    theme: 'asian',
  },
  {
    id: 'hs9fBotaniCurry',
    zone: 'foodHall',
    name: 'BOTANI:CURRY',
    jp: 'ボタニカリー',
    sub: 'SIGNATURE OSAKA SPICE CURRY',
    x0: 144.8,
    x1: 151.8,
    z0: 254.5,
    z1: 264.8,
    height: 3.9,
    front: 'west',
    fasciaBg: '#252628',
    fasciaFg: '#f7f5ed',
    accent: '#e3c85c',
    theme: 'curry',
    staffed: true,
  },

  // ---- SE WING: Starbucks, Premium Room & Restrooms ----
  {
    id: 'hs9fStarbucks',
    zone: 'cafe',
    name: 'STARBUCKS COFFEE',
    jp: 'スターバックス コーヒー',
    sub: 'SPECIALTY COFFEE STORE',
    x0: 141.5,
    x1: 148.6,
    z0: 240.0,
    z1: 249.5,
    height: 3.9,
    front: 'west',
    fasciaBg: '#1e3932',
    fasciaFg: '#f5f2eb',
    accent: '#00704a',
    theme: 'starbucks',
    staffed: true,
  },
  {
    id: 'hs9fPremiumRoom',
    zone: 'premium',
    name: 'PREMIUM ROOM',
    jp: 'プレミアムルーム（予約制）',
    sub: 'RESERVED PRIVATE DINING LOUNGE',
    x0: 124.2,
    x1: 136.5,
    z0: 275.5,
    z1: 281.2,
    height: H9,
    front: 'north',
    fasciaBg: '#2b241d',
    fasciaFg: '#efe0c2',
    accent: '#c9a66c',
    theme: 'premium',
  },
  {
    id: 'hs9fRestroomSE',
    zone: 'restroom',
    name: 'Restrooms & Baby Room',
    jp: '授乳室・トイレ',
    sub: 'NURSING ROOM & RESTROOM',
    x0: 145.5,
    x1: 156.5,
    z0: 271.5,
    z1: 281.2,
    height: H9,
    front: 'west',
    fasciaBg: '#3c3a37',
    fasciaFg: '#f4f0e8',
    accent: '#c4a678',
    theme: 'restroom',
  },
]

for (const v of HANSHIN_9F_VENUES) {
  addBoxCollider(HANSHIN_9F_Y, v.x0, v.x1, v.z0, v.z1, v.height)
}

// 9F Dark-Framed Translucent Glass Partition flanking the 9F->11F Escalator East Edge
// (strictly outside hall9to11 clear zone x in [122.0..129.0])
export const HANSHIN_9F_ESC_SCREEN = {
  x0: 129.5,
  x1: 129.9,
  z0: 245.0,
  z1: 268.5,
  h: 4.5,
} as const
addBoxCollider(
  HANSHIN_9F_Y,
  HANSHIN_9F_ESC_SCREEN.x0,
  HANSHIN_9F_ESC_SCREEN.x1,
  HANSHIN_9F_ESC_SCREEN.z0,
  HANSHIN_9F_ESC_SCREEN.z1,
  HANSHIN_9F_ESC_SCREEN.h,
)

// 9F Oak Raised Planter Dividers on Black Iron Legs (9f_daishokudo_saito_02.jpg)
export const HANSHIN_9F_PLANTERS: readonly Hanshin9fPlanterSpec[] = [
  { id: 'hs9fPlanterNW', x: 105.0, z: 207.8, w: 3.6, d: 0.72, yaw: 0 },
  { id: 'hs9fPlanterNE', x: 124.2, z: 215.2, w: 3.6, d: 0.72, yaw: 0.32 },
  { id: 'hs9fPlanterSW', x: 100.8, z: 218.5, w: 3.4, d: 0.72, yaw: 0 },
  { id: 'hs9fPlanterSE', x: 127.0, z: 225.0, w: 3.4, d: 0.72, yaw: 0 },
]
for (const pl of HANSHIN_9F_PLANTERS) {
  g.block(HANSHIN_9F_Y, pl.x, pl.z, pl.w, pl.d, pl.yaw, 1.35)
}

// 9F Food Hall Shared Dining Tables + Starbucks Lounge Tables + Restaurant Alcove Seats
export const HANSHIN_9F_TABLES: readonly Hanshin9fTableSpec[] = [
  // 4 Food Hall communal dining islands (each 4 interactive seats = 16 seats)
  { id: 'hs9fHallT1', x: 96.5, z: 212.5, w: 2.6, d: 1.1, yaw: 0, kind: 'hallTable' },
  { id: 'hs9fHallT2', x: 104.5, z: 212.5, w: 2.6, d: 1.1, yaw: 0, kind: 'hallTable' },
  { id: 'hs9fHallT3', x: 125.0, z: 219.5, w: 2.6, d: 1.1, yaw: 0, kind: 'hallTable' },
  { id: 'hs9fHallT4', x: 121.0, z: 229.0, w: 2.6, d: 1.1, yaw: 0, kind: 'hallTable' },
  // 2 Starbucks lounge tables in SE corridor (each 2 seats = 4 seats)
  { id: 'hs9fSbuxT1', x: 136.5, z: 242.5, w: 1.4, d: 0.9, yaw: 0, kind: 'sbuxTable' },
  { id: 'hs9fSbuxT2', x: 136.5, z: 247.5, w: 1.4, d: 0.9, yaw: 0, kind: 'sbuxTable' },
]

for (const tb of HANSHIN_9F_TABLES) {
  // Register table + tucked chairs as unified collision footprint
  const colD = tb.kind === 'hallTable' ? tb.d + 0.72 : tb.d + 0.68
  g.block(HANSHIN_9F_Y, tb.x, tb.z, tb.w, colD, tb.yaw, 0.78)
  const site: Site = { x: tb.x, z: tb.z, yaw: tb.yaw }
  if (tb.kind === 'hallTable') {
    let idx = 0
    for (const side of [-1, 1] as const) {
      for (const ux of [-0.66, 0.66]) {
        const seatV = side * (tb.d * 0.5 + 0.16)
        const standV = side * (colD * 0.5 + 0.62)
        // Seated guest faces toward table center: side=+1 gazes -Z (pi), side=-1 gazes +Z (0)
        hanshinUpperSeats.push(
          chair(site, `hsTop:${tb.id}:${idx++}`, HANSHIN_9F_Y, ux, seatV, side > 0 ? pi : 0, 0.47, ux, standV),
        )
      }
    }
  } else {
    // 2 seats facing east/west along Starbucks corridor
    for (const [j, side] of ([-1, 1] as const).entries()) {
      const seatV = side * (tb.d * 0.5 + 0.14)
      const standV = side * (colD * 0.5 + 0.6)
      hanshinUpperSeats.push(
        chair(site, `hsTop:${tb.id}:${j}`, HANSHIN_9F_Y, 0, seatV, side > 0 ? pi : 0, 0.47, 0, standV),
      )
    }
  }
}

// 9F Panoramic North Window Counter Bar (5 seats gazing North -Z over JR Osaka Great Roof!)
// + Botani:Curry Counter Bar (5 stools gazing East +X into the spice curry kitchen!)
export const HANSHIN_9F_BARS: readonly Hanshin9fBarSpec[] = [
  {
    id: 'hs9fNorthBar',
    x: 91.0,
    z: 189.2,
    w: 9.2,
    d: 0.96,
    yaw: pi, // Local +Z = North (-Z) toward JR Osaka Station windows!
    seatCount: 5,
    kind: 'northView',
  },
  {
    id: 'hs9fBotaniBar',
    x: 143.6,
    z: 259.4,
    w: 7.4,
    d: 0.92,
    yaw: halfPi, // Local +Z = East (+X) toward Botani:Curry kitchen!
    seatCount: 5,
    kind: 'botaniBar',
  },
]

for (const bar of HANSHIN_9F_BARS) {
  g.block(HANSHIN_9F_Y, bar.x, bar.z, bar.w, bar.d, bar.yaw, 1.05)
  const site: Site = { x: bar.x, z: bar.z, yaw: bar.yaw }
  const usable = bar.w - 1.4
  const step = usable / (bar.seatCount - 1)
  // Stools sit on the BACK side of the counter (-v) gazing +v toward the window / kitchen
  const seatV = -(bar.d * 0.5 - 0.18)
  const standV = -(bar.d * 0.5 + 0.64)
  for (let i = 0; i < bar.seatCount; i++) {
    const u = -usable * 0.5 + i * step
    hanshinUpperSeats.push(chair(site, `hsTop:${bar.id}:${i}`, HANSHIN_9F_Y, u, seatV, 0, 0.54, u, standV))
  }
}

// 9F West Restaurant Walk-In Banquette Alcoves (Harijyu Grill & Mimiu — 4 seats)
export const HANSHIN_9F_ALCOVE_BENCHES: readonly HanshinLinearBenchSpec[] = [
  {
    id: 'hs9fHarijyuBench',
    y: HANSHIN_9F_Y,
    x: 55.8,
    z: 215.2,
    length: 3.0,
    depth: 0.7,
    yaw: pi, // faces North into Restaurant Street
    seatCount: 2,
    underGlow: false,
    seatPrefix: 'hsTop:9fHarijyu',
  },
  {
    id: 'hs9fMimiuBench',
    y: HANSHIN_9F_Y,
    x: 36.3,
    z: 225.0,
    length: 3.0,
    depth: 0.7,
    yaw: halfPi, // faces East into West Restaurant Promenade
    seatCount: 2,
    underGlow: false,
    seatPrefix: 'hsTop:9fMimiu',
  },
]

for (const b of HANSHIN_9F_ALCOVE_BENCHES) {
  g.block(b.y, b.x, b.z, b.length, b.depth, b.yaw, 0.56)
  addLinearBenchSeats(b)
}

// ============================================================================
// 6. 11F (y = 45.0) — 梅田サウスホール / スカイロビー 公共联络厅
// ============================================================================

const H11 = 4.7

export const HANSHIN_11F_WALLS: readonly Hanshin11fWallSpec[] = [
  // West Office Sky Lobby fluted white-ceramic security boundary screen (non-public 12F-38F office core)
  {
    id: 'hs11fOfficeScreen',
    kind: 'officeScreen',
    x0: 116.4,
    x1: 117.4,
    z0: 226.2,
    z1: 236.4,
    height: H11,
    front: 'east',
  },
  // South Umeda South Hall (梅田サウスホール) oak-and-black-steel acoustic portal wall
  {
    id: 'hs11fSouthHallWall',
    kind: 'southHallFacade',
    x0: 123.0,
    x1: 154.8,
    z0: 274.6,
    z1: 275.6,
    height: H11,
    front: 'north',
  },
  // North Sky Lobby Glass Overlook Partition
  {
    id: 'hs11fNorthWall',
    kind: 'northGlass',
    x0: 117.8,
    x1: 142.8,
    z0: 225.4,
    z1: 226.0,
    height: H11,
    front: 'south',
  },
  // Sleek angled black digital hall directory kiosk (11f_sky_lobby_south_hall_saito_01.jpg)
  {
    id: 'hs11fDirectoryKiosk',
    kind: 'kiosk',
    x0: 118.4,
    x1: 119.5,
    z0: 231.0,
    z1: 234.0,
    height: 1.55,
    front: 'east',
  },
]

for (const w of HANSHIN_11F_WALLS) {
  addBoxCollider(HANSHIN_11F_Y, w.x0, w.x1, w.z0, w.z1, w.height)
}

// Engine Landing rails automatically guard the 9F->11F escalator opening in floors.json;
// no duplicate outer rail colliders are needed here.

// 11F Matte-Black Cylindrical Structural Columns along East Panorama Window (11f_9f_escalator_down_saito_03.jpg)
export const HANSHIN_11F_COLUMNS: readonly Point[] = [
  [144.2, 238.5],
  [147.8, 251.5],
  [150.5, 264.5],
  [131.5, 255.0],
]
for (const [cx, cz] of HANSHIN_11F_COLUMNS) {
  g.block(HANSHIN_11F_Y, cx, cz, 1.05, 1.05, 0, H11)
}

// 11F East Panorama Window Lounge Benches (4 seats overlooking Midosuji & Hankyu!)
export const HANSHIN_11F_BENCHES: readonly HanshinLinearBenchSpec[] = [
  {
    id: 'hs11fBenchN',
    y: HANSHIN_11F_Y,
    x: 145.0,
    z: 245.5,
    length: 3.2,
    depth: 0.72,
    yaw: -halfPi + 0.3, // faces W-NW into foyer
    seatCount: 2,
    underGlow: false,
    seatPrefix: 'hsTop:11fBenchN',
  },
  {
    id: 'hs11fBenchS',
    y: HANSHIN_11F_Y,
    x: 148.5,
    z: 258.5,
    length: 3.2,
    depth: 0.72,
    yaw: -halfPi + 0.2,
    seatCount: 2,
    underGlow: false,
    seatPrefix: 'hsTop:11fBenchS',
  },
]
for (const b of HANSHIN_11F_BENCHES) {
  g.block(b.y, b.x, b.z, b.length, b.depth, b.yaw, 0.54)
  addLinearBenchSeats(b)
}

// ============================================================================
// 7. 12F (y = 51.0) — 露天屋上広場 (Open-Air Rooftop Plaza & Hanjo Inari Shrine)
// ============================================================================

// 12F Dark-Glass Elevator Pavilion Annex & Rooftop Restroom Block
// Strictly clears HANSHIN_EAST_LIFT.clearBox [130.0..138.0] x [230.6..236.4] (+0.8 pad -> [129.2..138.8] x [229.8..237.2])!
export const HANSHIN_12F_PAVILION = {
  /** South restroom & service pavilion wing behind dark smoked-glass mullions */
  restroomBlock: { x0: 132.5, x1: 142.8, z0: 238.8, z1: 246.2 } as Box2D,
  /** East smoked-glass shroud wall behind East Glass Lift C/D */
  eastShroud: { x0: 139.5, x1: 142.8, z0: 229.6, z1: 238.8 } as Box2D,
  /** North smoked-glass pavilion wing framing lift entrance */
  northWing: { x0: 132.5, x1: 142.8, z0: 226.8, z1: 229.4 } as Box2D,
  height: 4.15,
} as const

addBoxCollider(
  HANSHIN_12F_Y,
  HANSHIN_12F_PAVILION.restroomBlock.x0,
  HANSHIN_12F_PAVILION.restroomBlock.x1,
  HANSHIN_12F_PAVILION.restroomBlock.z0,
  HANSHIN_12F_PAVILION.restroomBlock.z1,
  HANSHIN_12F_PAVILION.height,
)
addBoxCollider(
  HANSHIN_12F_Y,
  HANSHIN_12F_PAVILION.eastShroud.x0,
  HANSHIN_12F_PAVILION.eastShroud.x1,
  HANSHIN_12F_PAVILION.eastShroud.z0,
  HANSHIN_12F_PAVILION.eastShroud.z1,
  HANSHIN_12F_PAVILION.height,
)
addBoxCollider(
  HANSHIN_12F_Y,
  HANSHIN_12F_PAVILION.northWing.x0,
  HANSHIN_12F_PAVILION.northWing.x1,
  HANSHIN_12F_PAVILION.northWing.z0,
  HANSHIN_12F_PAVILION.northWing.z1,
  HANSHIN_12F_PAVILION.height,
)

// 12F Two Iconic Circular Tree-Planter Ring Benches with Continuous 2700K Warm Amber Glow
export const HANSHIN_12F_RING_BENCHES: readonly HanshinRingBenchSpec[] = [
  {
    id: 'hs12fRingN',
    x: 118.2,
    z: 215.5,
    outerR: 3.1,
    innerR: 2.05,
    seatCount: 8,
    seatPrefix: 'hsTop:12fRingN',
    treeKind: 0,
  },
  {
    id: 'hs12fRingS',
    x: 139.5,
    z: 268.0,
    outerR: 3.0,
    innerR: 1.98,
    seatCount: 6,
    seatPrefix: 'hsTop:12fRingS',
    treeKind: 2,
  },
]

for (const rb of HANSHIN_12F_RING_BENCHES) {
  // Approximate circular ring bench with an octagonal footprint collider
  const oct: Point[] = []
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * pi * 2
    oct.push([rb.x + Math.cos(a) * rb.outerR, rb.z + Math.sin(a) * rb.outerR])
  }
  hanshinUpperPlan.fixtures.push({
    y: HANSHIN_12F_Y,
    ring: oct,
    x0: rb.x - rb.outerR,
    x1: rb.x + rb.outerR,
    z0: rb.z - rb.outerR,
    z1: rb.z + rb.outerR,
    height: 1.2,
  })
  addRingBenchSeats(rb)
}

// 12F Cantilevered Linear Wood Viewing Benches with Continuous 2700K Warm Amber Floor-Wash Strips
// (16 seats across 5 panoramic benches -> 14 ring + 16 linear = 30 rooftop seats!)
export const HANSHIN_12F_LINEAR_BENCHES: readonly HanshinLinearBenchSpec[] = [
  // NE Panorama Bench facing Hankyu & HEP FIVE Ferris Wheel
  {
    id: 'hs12fBenchNE',
    y: HANSHIN_12F_Y,
    x: 129.0,
    z: 208.0,
    length: 5.8,
    depth: 0.78,
    yaw: 0.74, // faces NE over Hankyu & HEP FIVE
    seatCount: 4,
    underGlow: true,
    seatPrefix: 'hsTop:12fBenchNE',
  },
  // West-North Garden Bench backing office-tower planter berm (faces East)
  {
    id: 'hs12fBenchWN',
    y: HANSHIN_12F_Y,
    x: 109.2,
    z: 203.0,
    length: 5.2,
    depth: 0.78,
    yaw: halfPi,
    seatCount: 3,
    underGlow: true,
    seatPrefix: 'hsTop:12fBenchWN',
  },
  // West-Central Garden Bench backing office-tower planter berm (faces East)
  {
    id: 'hs12fBenchWC',
    y: HANSHIN_12F_Y,
    x: 109.2,
    z: 226.5,
    length: 5.2,
    depth: 0.78,
    yaw: halfPi,
    seatCount: 3,
    underGlow: true,
    seatPrefix: 'hsTop:12fBenchWC',
  },
  // East-Mid Midosuji Overlook Bench (faces West into plaza, backing east glass railing)
  {
    id: 'hs12fBenchEM',
    y: HANSHIN_12F_Y,
    x: 151.0,
    z: 256.5,
    length: 5.4,
    depth: 0.78,
    yaw: -halfPi - 0.3,
    seatCount: 3,
    underGlow: true,
    seatPrefix: 'hsTop:12fBenchEM',
  },
  // South-West Terrace Bench facing East toward Shrine & Plaza
  {
    id: 'hs12fBenchSW',
    y: HANSHIN_12F_Y,
    x: 129.0,
    z: 288.0,
    length: 5.4,
    depth: 0.78,
    yaw: halfPi,
    seatCount: 3,
    underGlow: true,
    seatPrefix: 'hsTop:12fBenchSW',
  },
]

for (const b of HANSHIN_12F_LINEAR_BENCHES) {
  g.block(b.y, b.x, b.z, b.length, b.depth, b.yaw, 0.56)
  addLinearBenchSeats(b)
}

// 12F Native Rokko / Yodogawa Winter Grove Planter Beds (with concrete curbs + 2700K toe-kick strips)
export const HANSHIN_12F_PLANTERS: readonly HanshinRoofPlanterSpec[] = [
  // Continuous lush grove along Twin Towers South office tower wall (x ~ 105.5, strictly z >= 199.5)
  { id: 'hs12fGroveW1', x: 106.0, z: 205.8, w: 2.6, d: 11.4, yaw: 0, treeCount: 3, seed: 1201 },
  { id: 'hs12fGroveW2', x: 106.0, z: 226.0, w: 2.6, d: 15.0, yaw: 0, treeCount: 3, seed: 1202 },
  // North terrace triangular pocket grove
  { id: 'hs12fGroveN', x: 112.5, z: 194.5, w: 6.4, d: 2.6, yaw: -0.32, treeCount: 2, seed: 1203 },
  // South-west wing perimeter grove
  { id: 'hs12fGroveSW1', x: 125.6, z: 256.0, w: 2.4, d: 15.0, yaw: 0, treeCount: 3, seed: 1204 },
  { id: 'hs12fGroveSW2', x: 125.6, z: 286.0, w: 2.4, d: 15.0, yaw: 0, treeCount: 3, seed: 1205 },
  { id: 'hs12fGroveSW3', x: 126.5, z: 314.0, w: 2.8, d: 11.0, yaw: 0, treeCount: 2, seed: 1206 },
  // East-south wing garden bed north of shrine
  { id: 'hs12fGroveSE', x: 157.8, z: 284.5, w: 2.4, d: 12.0, yaw: -0.26, treeCount: 2, seed: 1207 },
  // South tip native shrub & winter zelkova grove
  { id: 'hs12fGroveTip', x: 147.0, z: 320.2, w: 15.5, d: 2.8, yaw: -0.05, treeCount: 3, seed: 1208 },
]

for (const pl of HANSHIN_12F_PLANTERS) {
  g.block(HANSHIN_12F_Y, pl.x, pl.z, pl.w, pl.d, pl.yaw, 1.3)
}

// 12F 繁昌稲荷大明神 (Hanjo Inari Rooftop Shrine) — Iconic Vermilion Torii, Granite Podium, Tamagaki & Honden!
// Faces North (-Z) at (148.5, 304.0): visitors approach smoothly from North plaza, bow beneath the vermilion torii
// at z = 297.2, and view the illuminated Honden sanctuary framed against Osaka Umeda Twin Towers South!
export const HANSHIN_12F_SHRINE = {
  cx: 148.5,
  /** Torii gate axis Z (open walkable archway between the two posts!) */
  toriiZ: 297.2,
  toriiSpan: 3.3,
  toriiHeight: 4.15,
  /** Raised granite podium & Honden sanctuary (non-walkable sacred enclosure) */
  sanctuaryBox: { x0: 144.6, x1: 152.4, z0: 299.4, z1: 309.4 } as Box2D,
  /** Offering box (saisenbako) & front steps Z */
  stepsZ: 299.4,
  hondenZ: 305.4,
} as const

// Torii left/right pillar colliders (archway center remains 100% open & walkable!)
g.block(HANSHIN_12F_Y, HANSHIN_12F_SHRINE.cx - HANSHIN_12F_SHRINE.toriiSpan * 0.5, HANSHIN_12F_SHRINE.toriiZ, 0.44, 0.44, 0, 4.1)
g.block(HANSHIN_12F_Y, HANSHIN_12F_SHRINE.cx + HANSHIN_12F_SHRINE.toriiSpan * 0.5, HANSHIN_12F_SHRINE.toriiZ, 0.44, 0.44, 0, 4.1)
// Sacred sanctuary podium + tamagaki + honden solid collider (interior non-walkable per AGENTS.md)
addBoxCollider(
  HANSHIN_12F_Y,
  HANSHIN_12F_SHRINE.sanctuaryBox.x0,
  HANSHIN_12F_SHRINE.sanctuaryBox.x1,
  HANSHIN_12F_SHRINE.sanctuaryBox.z0,
  HANSHIN_12F_SHRINE.sanctuaryBox.z1,
  3.8,
)

// ============================================================================
// 8. Curated Bilingual & Japanese Destination Pins (21 Pins Across 8F/9F/11F/12F)
// ============================================================================

// ---- 8F Pins (4) ----
g.pin(
  HANSHIN_8F_Y,
  89.0,
  214.0,
  'hanshin8fEventHall',
  'mall',
  '阪神百货 8F 大催事场',
  'Hanshin 8F Event Hall',
  '阪神梅田本店 8F 催場',
  '阪神梅田本店八楼北中段的开放式大型催事场，以浅橡木地坪、大原木圆柱与明亮轨道射灯承接冬季主题展与岁暮特卖。',
  'Expansive open-plan event hall on the eighth floor of Hanshin Umeda Main Store with pale oak flooring, timber columns, and seasonal winter fair pavilions.',
  {
    aliases: ['催場', '阪神催事场', '8F催事场', 'Event Hall'],
  },
)

g.pin(
  HANSHIN_8F_Y,
  140.4,
  278.5,
  'hanshin8fArtGallery',
  'mall',
  '阪神百货 8F 艺术画廊・珠宝',
  'Hanshin 8F Art Gallery & Jewelry',
  '8F アートギャラリー・宝飾',
  '八楼东南翼焕新开放的艺术画廊策展空间，西侧毗邻芝翫香、高级珠宝及书画骨董专柜。',
  'Renewed museum-white Art Gallery on the southeast wing of Hanshin 8F, facing fine jewelry, Chikanko, and antique art counters.',
  {
    arrival: [orientedRect(HANSHIN_8F_Y, 140.4, 278.5, 7.2, 10.0, 0)],
    aliases: ['アートギャラリー', 'ART GALLERY', '芝翫香', '画廊'],
  },
)

g.pin(
  HANSHIN_8F_Y,
  40.5,
  214.0,
  'hanshin8fLadies',
  'mall',
  '阪神百货 8F 优雅女装・客服咨询',
  "Hanshin 8F Ladies' Formal & Service",
  '8F 婦人服・お客様相談室',
  '八楼西侧的优雅女装、正装礼服品牌廊道与顾客咨询室，邻近西侧电梯厅。',
  'West-wing corridor on Hanshin 8F featuring ladies formal wear, Rossa, McGregor, Halmek, and the customer service desk.',
  {
    arrival: [orientedRect(HANSHIN_8F_Y, 40.5, 214.0, 6.0, 10.0, 0)],
    aliases: ['婦人服', 'お客様相談室', 'ロッサ', 'ハルメク'],
  },
)

g.pin(
  HANSHIN_8F_Y,
  141.2,
  302.5,
  'hanshin8fGiftSalon',
  'mall',
  '阪神百货 8F 礼品专柜・Brain Sleep',
  'Hanshin 8F Gift Counter & Brain Sleep',
  '8F ご進物カウンター・ブレインスリープ',
  '八楼南翼的礼品礼券服务台、阪神绿会沙龙及 Brain Sleep 睡眠科技体验区。',
  'South-wing service zone on Hanshin 8F housing the Gift Counter, Hanshin Midorikai salon, and Brain Sleep showroom.',
  {
    arrival: [orientedRect(HANSHIN_8F_Y, 141.2, 302.5, 6.0, 8.0, 0)],
    aliases: ['ご進物', 'ブレインスリープ', '阪神みどり会', '商品券'],
  },
)

// ---- 9F 阪神大食堂 Pins (12) ----
g.pin(
  HANSHIN_9F_Y,
  83.5,
  212.5,
  'hanshin9fDaishokudo',
  'mall',
  '阪神百货 9F 阪神大食堂',
  'Hanshin 9F Daishokudo Dining',
  '9F 阪神大食堂',
  '汇集西侧八家关西名店独立餐厅与东侧大型绿植美食大厅的旗舰美食楼层，并设有直望大阪站大屋顶的北侧观景吧台。',
  'Flagship ninth-floor dining hall uniting eight renowned Kansai sit-down restaurants on the west with the lush Hanshin Food Hall and JR Osaka overlook on the east.',
  {
    aliases: ['阪神大食堂', '9F食堂', 'Daishokudo'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  115.5,
  212.5,
  'hanshin9fFoodHall',
  'mall',
  '9F 阪神美食大厅',
  '9F HANSHIN FOOD HALL',
  '9F 阪神フードホール',
  '九楼中东侧的标志性开放美食大厅，圆形石材拼花广场上方悬吊双环黑铁绿植架与立体发光字，周围汇聚八家人气名店档口与原木绿植餐区。',
  'Signature open-plan food hall on Hanshin 9F crowned by suspended black-iron greenery rings and glowing signage above a circular stone mosaic plaza.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 115.5, 212.5, 9.0, 9.0, 0)],
    aliases: ['フードホール', 'FOOD HALL', '美食广场', '美食大厅'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  60.4,
  212.2,
  'hanshin9fShokudoen',
  'mall',
  '9F 食道园（烤肉）',
  '9F Shokudoen Yakiniku',
  '9F 食道園（焼肉）',
  '大阪老字号烤肉名店食道园，位于九楼西侧餐厅街北段。',
  'Historic Osaka yakiniku restaurant Shokudoen on the north promenade of Hanshin 9F Restaurant Street.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 60.4, 212.2, 8.0, 4.0, 0)],
    aliases: ['食道園', '焼肉', 'Shokudoen'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  74.5,
  212.2,
  'hanshin9fHanedaSushi',
  'mall',
  '9F 超速鲜鱼寿司 羽田市场',
  '9F Haneda Ichiba Sushi',
  '9F 超速鮮魚寿司 羽田市場',
  '主打日本各地空运直达鲜鱼的寿司名店，位于食道园东侧。',
  'Fresh air-flown sushi restaurant Haneda Ichiba along the north dining promenade of Hanshin 9F.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 74.5, 212.2, 8.0, 4.0, 0)],
    aliases: ['羽田市場', '超速鮮魚寿司', '寿司'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  55.8,
  213.2,
  'hanshin9fHarijyu',
  'mall',
  '9F 播重西餐（Harijyu Grill）',
  '9F Harijyu Grill',
  '9F はり重グリル',
  '大阪百年黑毛和牛洋食老铺播重西餐，配有温暖红砖与黄铜门头及外侧候位席。',
  'Century-old Osaka western-style grill Harijyu Grill featuring classic brick and brass facades in Hanshin 9F Restaurant Street.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 55.8, 213.2, 8.0, 4.0, 0)],
    aliases: ['はり重', 'はり重グリル', '洋食'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  40.0,
  225.0,
  'hanshin9fMimiu',
  'mall',
  '9F 美美卯・一六茶寮・土山人',
  '9F Mimiu · Ichiroku Saryo · Dosanjin',
  '9F 美々卯・一六茶寮・土山人',
  '九楼西翼和食名店街，汇集乌冬火锅名店美美卯、一汁六菜和食一六茶寮与自家制粉荞麦面土山人。',
  'West Japanese dining gallery on Hanshin 9F pairing Mimiu udon-suki, Ichiroku Saryo washoku, and Dosanjin handmade soba.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 40.0, 225.0, 6.0, 12.0, 0)],
    aliases: ['美々卯', '一六茶寮', '土山人', 'うどんすき', 'そば'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  64.0,
  226.5,
  'hanshin9fUoi',
  'mall',
  '9F 炭烤鳗鱼 鱼伊・老虎菜',
  '9F Uoi Charcoal Unagi & Lao Fuu Tsai',
  '9F 炭焼きうなぎの魚伊・老虎菜',
  '九楼南西餐厅廊道，相邻设有关西风炭烤鳗鱼老店鱼伊与神户创意中华料理名店老虎菜。',
  'Southwest dining lane on Hanshin 9F uniting Kansai-style charcoal eel specialist Uoi and modern Kobe Chinese restaurant Lao Fuu Tsai.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 64.0, 226.5, 14.0, 4.5, 0)],
    aliases: ['魚伊', 'うなぎ', '老虎菜', 'ラオフーツァイ'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  139.0,
  259.4,
  'hanshin9fBotaniCurry',
  'mall',
  '9F Botani:Curry 香料咖喱',
  '9F Botani:Curry Spice Curry',
  '9F ボタニカリー',
  '大阪人气香料咖喱名店，深蜂蜜木纹吊顶下设有标志性圆形马赛克瓷砖厨房与发光吧台坐席，西侧即为通往 11F 的跨层扶梯。',
  'Acclaimed Osaka spice curry counter under a warm honey-timber ceiling with mosaic tilework and bar seating beside the 11F connecting escalator.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 139.0, 259.4, 6.0, 8.0, 0)],
    aliases: ['ボタニカリー', 'Botani:Curry', '香料咖喱', 'カレー'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  88.0,
  216.2,
  'hanshin9fChibo',
  'mall',
  '9F 千房大阪烧・蜻蛉炸串',
  "9F Chibo's Kitchen & Tonbo Kushiage",
  '9F 千房 チボウズキッチン・蜻蛉揚物店',
  '美食大厅西缘的人气铁板大阪烧千房 Chibo’s kitchen 与北新地风味炸串蜻蛉扬物店。',
  'West edge of Hanshin Food Hall featuring Chibo okonomiyaki kitchen and Kitashinchi-style kushiage counter Tonbo Agemonoten.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 88.0, 216.2, 8.0, 5.0, 0)],
    aliases: ['千房', 'チボウズキッチン', '蜻蛉揚物店', '串揚げ'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  121.0,
  207.2,
  'hanshin9fHarami',
  'mall',
  '9F 北新地牛膈肌重・Rive Gauche',
  '9F Kitashinchi Harami & Rive Gauche',
  '9F 北新地はらみ・リヴゴーシュ',
  '美食大厅东北弧廊的炭烤牛膈肌专门店北新地はらみ与越南料理 Rive Gauche，毗邻华中华小厨、Tablo Lacerba 与 Asian Republic。',
  'Northeast arc of Hanshin Food Hall featuring charcoal beef specialist Kitashinchi Harami, Vietnamese kitchen Rive Gauche, and Asian Republic.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 121.0, 207.2, 10.0, 5.0, 0)],
    aliases: ['北新地はらみ', 'リヴゴーシュ', 'タブロ', '華中華小厨', 'アジアン・リパブリック'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  134.0,
  245.0,
  'hanshin9fStarbucks',
  'mall',
  '9F 星巴克（阪神大食堂）',
  '9F Starbucks Coffee (Hanshin)',
  '9F スターバックス コーヒー',
  '位于九楼东南翼、毗邻东侧观光电梯与 11F 联络扶梯的星巴克咖啡馆，南侧即为预约制 Premium Room。',
  'Starbucks Coffee in the southeast wing of Hanshin 9F beside the East Glass Lift, 11F escalator, and private Premium Room.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 134.0, 245.0, 6.0, 8.0, 0)],
    aliases: ['スタバ', 'スターバックス', 'Starbucks', 'プレミアムルーム'],
  },
)

g.pin(
  HANSHIN_9F_Y,
  91.0,
  191.5,
  'hanshin9fNorthView',
  'view',
  '9F 大阪站北侧观景吧台',
  '9F JR Osaka Station North View Counter',
  '9F 北側展望カウンター',
  '沿九楼北侧落地玻璃窗设置的木质观景吧台，落座即可直眺 JR 大阪站大屋顶与梅田北区蓝调夜景。',
  'Timber window counter along the north glazing of Hanshin 9F with direct panoramic views over JR Osaka Station Great Roof and Umeda twilight lights.',
  {
    arrival: [orientedRect(HANSHIN_9F_Y, 91.0, 191.5, 9.5, 3.0, 0)],
    aliases: ['展望カウンター', '大阪站景观', '北窗吧台'],
  },
)

// ---- 11F Pins (2) ----
g.pin(
  HANSHIN_11F_Y,
  134.0,
  262.0,
  'hanshin11fSouthHall',
  'mall',
  '11F 梅田南大厅・空中联络厅',
  '11F Umeda South Hall & Sky Lobby',
  '11F 梅田サウスホール・スカイロビー',
  '大阪梅田双子塔南楼十一层挑空联络厅，承接九楼跨层扶梯上口，东侧为御堂筋落地观景幕墙，南侧为梅田南大厅礼堂门廊，西侧为办公空中大堂隔离幕墙。',
  'High-ceiling 11F transfer vestibule of Osaka Umeda Twin Towers South linking the 9F uphill escalator, Umeda South Hall foyer, Midosuji overlook, and East Glass Lift.',
  {
    aliases: ['梅田サウスホール', 'スカイロビー', '11F联络厅', 'Umeda South Hall'],
  },
)

g.pin(
  HANSHIN_11F_Y,
  129.0,
  233.5,
  'hanshin11fGlassLift',
  'mall',
  '11F 东侧观光电梯厅（通往 12F 屋上）',
  '11F East Panoramic Glass Lift (to 12F Roof)',
  '11F 東側シースルーエレベーター',
  '位于十一楼东翼北段的透明观光电梯前厅，乘东侧电梯可直上十二楼露天屋上广场或返回九楼以下各层。',
  'East transparent elevator vestibule on 11F connecting directly up to the 12F Open-Air Rooftop Plaza and down to 9F–B1F.',
  {
    arrival: [orientedRect(HANSHIN_11F_Y, 128.5, 233.5, 4.2, 5.2, 0)],
    aliases: ['シースルーエレベーター', '东侧电梯', '11F电梯厅'],
  },
)

// ---- 12F 屋上広場 Pins (3) ----
g.pin(
  HANSHIN_12F_Y,
  125.0,
  222.5,
  'hanshin12fRoofPlaza',
  'view',
  '12F 阪神露天屋上广场',
  'Hanshin 12F Open-Air Rooftop Plaza',
  '12F 阪神梅田本店 屋上広場',
  '免费对外开放的十二层高空露天屋上庭园（10:00–20:00），铺设浅米木塑甲板与 2700K 暖琥珀洗地发光长凳、圆形树池环凳及六甲原生冬景乔灌木。',
  'Public open-air 12F rooftop terrace (10:00–20:00) featuring pale timber-composite decking, 2700K amber-lit circular tree benches, native winter groves, and panoramic Umeda twilight views.',
  {
    aliases: ['屋上広場', '屋上庭園', '阪神屋上', '12F屋上', 'Rooftop Plaza'],
  },
)

g.pin(
  HANSHIN_12F_Y,
  148.5,
  295.0,
  'hanshin12fInariShrine',
  'view',
  '12F 繁昌稻荷大明神（屋上神社）',
  '12F Hanjo Inari Rooftop Shrine',
  '12F 繁昌稲荷大明神',
  '坐落于十二楼屋上广场东南庭园的屋上稻荷神社，朱红明神鸟居配黑笠木与金色神额，后方为花岗岩基台、玉垣朱栅、灯笼与木造社殿。',
  'Rooftop Shinto sanctuary on Hanshin 12F crowned by a vermilion Myojin torii with black cap and gilded plaque before a granite podium, tamagaki fence, lanterns, and timber honden.',
  {
    arrival: [orientedRect(HANSHIN_12F_Y, 148.5, 295.0, 8.0, 5.5, 0)],
    aliases: ['繁昌稲荷', '繁昌稲荷大明神', '屋上神社', 'Inari Shrine', '鸟居'],
  },
)

g.pin(
  HANSHIN_12F_Y,
  134.5,
  214.0,
  'hanshin12fNorthOverlook',
  'view',
  '12F 屋上夜景展望露台',
  '12F Rooftop Twilight Overlook Terrace',
  '12F 屋上夜景テラス',
  '面向御堂筋与东北侧的 1.35 米透明玻璃防风观景露台，配底部暖光洗地悬挑长凳，可远眺阪急百货、HEP FIVE 摩天轮与大阪站夜色。',
  'Northeast glass-balustrade twilight overlook on 12F with amber-washed cantilevered timber benches facing Hankyu Department Store, HEP FIVE Ferris wheel, and Midosuji.',
  {
    arrival: [orientedRect(HANSHIN_12F_Y, 134.5, 214.0, 8.0, 8.0, 0)],
    aliases: ['夜景テラス', '展望露台', '12F夜景'],
  },
)

// ============================================================================
// 9. Pedestrian Circulation Lanes (Strictly Inside Outlines & Clear of Solids)
// ============================================================================

// 8F Lanes
g.lane(HANSHIN_8F_Y, 40.5, 200.0, 40.5, 224.0, 6)
g.lane(HANSHIN_8F_Y, 40.5, 200.5, 118.0, 200.5, 10)
g.lane(HANSHIN_8F_Y, 42.0, 221.5, 122.0, 221.5, 10)
g.lane(HANSHIN_8F_Y, 122.0, 221.5, 128.0, 238.0, 5)
g.lane(HANSHIN_8F_Y, 138.8, 260.0, 138.8, 308.0, 7)

// 9F Lanes
g.lane(HANSHIN_9F_Y, 40.5, 200.0, 40.5, 232.0, 7)
g.lane(HANSHIN_9F_Y, 42.0, 212.5, 92.0, 212.5, 10)
g.lane(HANSHIN_9F_Y, 48.0, 226.5, 86.0, 226.5, 7)
g.lane(HANSHIN_9F_Y, 108.0, 212.5, 128.0, 212.5, 8)
g.lane(HANSHIN_9F_Y, 117.5, 213.5, 117.5, 233.5, 6)
g.lane(HANSHIN_9F_Y, 133.5, 239.0, 133.5, 270.0, 7)

// 11F Lanes
g.lane(HANSHIN_11F_Y, 134.5, 234.0, 138.0, 271.5, 6)
g.lane(HANSHIN_11F_Y, 125.5, 271.5, 144.0, 271.5, 4)

// 12F Rooftop Lanes
g.lane(HANSHIN_12F_Y, 126.5, 214.0, 126.5, 235.0, 6)
g.lane(HANSHIN_12F_Y, 113.5, 207.0, 113.5, 234.0, 5)
g.lane(HANSHIN_12F_Y, 128.0, 235.0, 133.5, 268.0, 6)
g.lane(HANSHIN_12F_Y, 134.5, 274.0, 148.5, 294.5, 6)

// ============================================================================
// 10. Recessed Staff & Scenic Walkable Meeting Points
// ============================================================================

// All staff stand strictly inside rear service pockets of solid counters (0 waist clipping)
staffList.push(
  // 8F Staff
  { x: 91.0, y: HANSHIN_8F_Y, z: 190.2, yaw: 0, role: 'retail' }, // Chifure / Formal
  { x: 32.0, y: HANSHIN_8F_Y, z: 207.0, yaw: halfPi, role: 'retail' }, // Rossa
  { x: 31.0, y: HANSHIN_8F_Y, z: 231.0, yaw: pi, role: 'retail' }, // Customer Service
  { x: 132.5, y: HANSHIN_8F_Y, z: 272.5, yaw: halfPi, role: 'retail' }, // Jewelry & Chikanko
  { x: 148.5, y: HANSHIN_8F_Y, z: 279.0, yaw: -halfPi, role: 'retail' }, // ART GALLERY curator
  { x: 148.5, y: HANSHIN_8F_Y, z: 302.5, yaw: -halfPi, role: 'retail' }, // Gift Counter
  // 9F Staff
  { x: 60.4, y: HANSHIN_9F_Y, z: 205.5, yaw: 0, role: 'food' }, // Shokudoen host
  { x: 74.5, y: HANSHIN_9F_Y, z: 205.5, yaw: 0, role: 'food' }, // Haneda Ichiba chef
  { x: 55.8, y: HANSHIN_9F_Y, z: 219.5, yaw: pi, role: 'food' }, // Harijyu Grill
  { x: 32.0, y: HANSHIN_9F_Y, z: 225.0, yaw: halfPi, role: 'food' }, // Mimiu
  { x: 88.2, y: HANSHIN_9F_Y, z: 204.2, yaw: 0, role: 'food' }, // Kachuka Shaochu
  { x: 117.8, y: HANSHIN_9F_Y, z: 201.8, yaw: 0, role: 'food' }, // Kitashinchi Harami
  { x: 127.5, y: HANSHIN_9F_Y, z: 209.6, yaw: 0, role: 'food' }, // Rive Gauche
  { x: 87.8, y: HANSHIN_9F_Y, z: 221.8, yaw: pi, role: 'food' }, // Chibo's kitchen
  { x: 148.2, y: HANSHIN_9F_Y, z: 259.4, yaw: -halfPi, role: 'food' }, // Botani:Curry chef
  { x: 145.0, y: HANSHIN_9F_Y, z: 244.8, yaw: -halfPi, role: 'food' }, // Starbucks barista
)

meetingList.push(
  // 8F
  { x: 89.0, y: HANSHIN_8F_Y, z: 214.0, yaw: 0 },
  { x: 140.4, y: HANSHIN_8F_Y, z: 278.5, yaw: halfPi },
  // 9F
  { x: 115.5, y: HANSHIN_9F_Y, z: 212.5, yaw: -halfPi },
  { x: 66.0, y: HANSHIN_9F_Y, z: 212.5, yaw: -halfPi },
  { x: 91.0, y: HANSHIN_9F_Y, z: 191.5, yaw: pi },
  { x: 138.0, y: HANSHIN_9F_Y, z: 259.4, yaw: halfPi },
  // 11F
  { x: 134.0, y: HANSHIN_11F_Y, z: 262.0, yaw: pi },
  { x: 129.0, y: HANSHIN_11F_Y, z: 233.5, yaw: halfPi },
  // 12F Rooftop
  { x: 124.5, y: HANSHIN_12F_Y, z: 222.0, yaw: -0.6 },
  { x: 134.5, y: HANSHIN_12F_Y, z: 214.0, yaw: 0.7 },
  { x: 148.5, y: HANSHIN_12F_Y, z: 294.5, yaw: 0 },
)

export const hanshinUpperStaff: readonly HanshinUpperStaffSpec[] = staffList
export const hanshinUpperMeetingPoints: readonly Spawn[] = meetingList

// Canonical aliases matching sibling layout modules
export const hanshinUpperAreas: readonly Area[] = hanshinUpperPlan.areas
export const hanshinUpperObstacles: readonly Rect[] = hanshinUpperPlan.fixtures
export const hanshinUpperLanes: readonly Lane[] = hanshinUpperPlan.lanes
export const hanshinUpperPlaces: readonly Place[] = hanshinUpperPlan.pins
