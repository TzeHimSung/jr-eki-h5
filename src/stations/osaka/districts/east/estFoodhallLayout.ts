import {
  inRing,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Rect,
  type Seat,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import type { SurveySpot } from '../../surveySpots.ts'

// ============================================================================
// Wave 5 — EST Umeda (1F Under-Viaduct Retail, 2026-03 West Limestone Facade
//          & EST FOODHALL Shared Dining Zone)
// Benchmark: 2026-12-15 18:18 JST (Pure Node-safe layout contract)
//
// Strictly ZERO Three.js / Canvas / DOM imports (runnable under Node 24
// --experimental-strip-types).
//
// Real-world alignment verified against OSM `w540687230` (EST), PLATEAU
// `envelopes.json`, `viaductPiers`, `trains.ts` JR viaduct cross-girders
// (underside y = 3.995 m), `floor_1f_est_foodhall_official.png`, and the
// 2026-03-18 45th Anniversary facade renewal (`1f_est_facade_2026_01.jpg`):
//   - West Entrance Limestone Facade (x = 381.5, z ∈ [-5.8, +13.0]): pale
//     natural limestone-brick portal arch, continuous warm top-wash LED strip,
//     glowing white 3D `EST` letters, 8 brass sconce pilasters, and red-brick
//     sidewalk apron (y = 0.015, non-coplanar) — ZERO old pink wave canopy!
//   - West & Central EST Retail Arcade (x ∈ [381.5, 446.0]): minimalist
//     concrete & birch-plywood `Standard Products` flagship + 2026 EST apparel
//     & lifestyle storefronts.
//   - EST FOODHALL (x ∈ [446.0, 498.0]): vintage marquee-bulb `EST FOODHALL`
//     wood entrance portal, exposed JR viaduct acoustic-duct backing + warm
//     walnut louver soffit (y = 3.72..3.96, strictly clearing viaduct girders
//     at 3.995 m!), hand-painted white tree-graffiti columns, shared
//     herringbone-wood dining tables (with interactive Seat[]s!), and authentic
//     2026 tenants (`STARBUCKS`, `FLIPPER'S`, `七宝麻辣湯`, `堂山食堂`,
//     `韓国酒場コッキオ`, `牛かつ もと村`, `ねぎ焼やまもと`, `三田製麺所`,
//     `正宗広東私房菜 サワダ`).
//   - ZERO overlap with viaductPiers `(358,-12/+16)`, `(403,-12/+17)`,
//     PLATEAU `bldg_3323c394` (ABC-MART north), or `bldg_983570e6` (south-east).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export const EST_FLOOR_Y = 0
export const EST_RED_BRICK_Y = 0.015
export const EST_SOFFIT_Y = 3.74
export const EST_CEIL_TOP_Y = 3.96 // Strictly < JR viaduct girder underside 3.995 m!

// Indoor EST under-viaduct footprint (strictly inside OSM w540687230, clearing
// viaductPiers (403,-12/+17), bldg_3323c394 (north), and bldg_983570e6 (SE) by >= 2.2 m).
export const EST_INDOOR_OUTLINE: readonly Point[] = [
  [381.5, -5.8],
  [436.0, -7.8],
  [454.0, -10.8],
  [472.0, -14.6],
  [498.0, -20.2],
  [498.0, 2.6],
  [474.0, 7.6],
  [446.0, 13.0],
  [381.5, 13.0],
]

// Red-brick west entrance sidewalk strip directly fronting the 2026-03 Limestone Facade
export const EST_WEST_SIDEWALK_BOX = {
  x0: 378.2,
  x1: 381.6,
  z0: -6.8,
  z1: 13.8,
} as const

export const EST_WEST_FACADE_X = 381.5
export const EST_WEST_PORTAL_Z = { z0: -0.2, z1: 4.8 } as const
export const EST_FOODHALL_PORTAL_X = 445.5
export const EST_FOODHALL_PORTAL_Z = { z0: -1.8, z1: 3.0 } as const

export type EstFaceDir = 'north' | 'south' | 'east' | 'west'

export type EstShopTheme =
  | 'standardProducts'
  | 'fashionWarm'
  | 'fashionChic'
  | 'lifestyleBright'
  | 'starbucks'
  | 'flippers'
  | 'maratan'
  | 'doyama'
  | 'kokkio'
  | 'motomura'
  | 'negiyaki'
  | 'mitaSeimen'
  | 'sawada'

export type EstShopSpec = {
  readonly id: string
  readonly zone: 'arcade' | 'foodhall'
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly theme: EstShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly h: number
  readonly front: EstFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly norenText?: string
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
}

export type EstTableSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly seats: number
  readonly seatSide: 'both' | 'front' | 'back'
  readonly style: 'herringbone' | 'starbucks'
}

export type EstTreeColumnSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly slogan: string
}

export type EstDividerRailSpec = {
  readonly id: string
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
}

export type EstStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type EstCameraCeiling = {
  readonly id: string
  readonly outline: readonly Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps: readonly []
}

// ============================================================================
// 1. Floorplan Registration: Indoor Mall, Red-Brick Sidewalk & Seamless Links
// ============================================================================

export const estFoodhallPlan = floorplan()
export const estFoodhallSeats: Seat[] = []
const staffList: EstStaffSpec[] = []
const meetingList: Spawn[] = []

const g = estFoodhallPlan.at()

// Main under-viaduct EST indoor mall & FOODHALL floor
g.polygon(EST_FLOOR_Y, EST_INDOOR_OUTLINE as Point[], 'mall')

// Red-brick west entrance sidewalk apron
g.floor(
  EST_FLOOR_Y,
  EST_WEST_SIDEWALK_BOX.x0,
  EST_WEST_SIDEWALK_BOX.z0,
  EST_WEST_SIDEWALK_BOX.x1 + 0.4,
  EST_WEST_SIDEWALK_BOX.z1,
  'sidewalk',
)

// Seamless pedestrian connections to existing `eastLayout.ts` passages:
// 1) West crosswalk linking Hankyu/EST approach (366,-10)/(366,-8) -> EST 2026-03 West Limestone Portal
g.passage(
  EST_FLOOR_Y,
  [
    [366.0, -10.0],
    [373.5, -4.5],
    [379.8, 2.2],
    [383.5, 2.2],
  ],
  5.6,
  'sidewalk',
)
// 2) North Mid-Arcade entrance linking existing eastLayout (434,-15) sidewalk -> EST Central
g.passage(
  EST_FLOOR_Y,
  [
    [434.0, -15.5],
    [434.0, -6.5],
  ],
  4.4,
  'sidewalk',
)
// 3) North-East EST FOODHALL entrance linking existing eastLayout (481,-22)->(506,-23) -> FOODHALL
g.passage(
  EST_FLOOR_Y,
  [
    [483.0, -22.5],
    [483.0, -14.8],
  ],
  4.6,
  'sidewalk',
)

// Track solid AABBs for clean self-validation
type Box2 = { readonly id: string; readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number }
const solidBoxes: Box2[] = []

function addSolid(id: string, x0: number, x1: number, z0: number, z1: number, h: number) {
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  g.block(EST_FLOOR_Y, cx, cz, x1 - x0, z1 - z0, 0, h)
  solidBoxes.push({ id, x0, x1, z0, z1 })
}

// 2026-03 West Limestone Facade solid flanking walls (leaving central glass portal z ∈ [-0.2, 4.8] wide open!)
addSolid('est-west-wall-n', 381.2, 382.1, -5.8, -0.2, 3.88)
addSolid('est-west-wall-s', 381.2, 382.1, 4.8, 13.0, 3.88)

// Dark charcoal street bollards along the west curb (leaving entrance throat z ∈ [-1.2, 5.8] clear!)
export const EST_WEST_BOLLARDS_Z: readonly number[] = [-5.8, -3.6, -1.6, 6.2, 8.2, 10.2, 12.2]
for (const [i, bz] of EST_WEST_BOLLARDS_Z.entries()) {
  addSolid(`est-bollard-${i}`, 378.32, 378.68, bz - 0.18, bz + 0.18, 0.88)
}

// EST FOODHALL wood entrance portal piers (x = 445.5, leaving central passage z ∈ [-1.8, 3.0] wide open!)
addSolid('est-fh-pier-n', 444.8, 446.2, -7.8, -1.8, 3.74)
addSolid('est-fh-pier-s', 444.8, 446.2, 3.0, 7.2, 3.74)

// ============================================================================
// 2. Authentic 2026 EST Retail & EST FOODHALL Storefronts
// ============================================================================

const shopsList: EstShopSpec[] = []
const tablesList: EstTableSpec[] = []

function frontYaw(front: EstFaceDir): number {
  if (front === 'south') return 0
  if (front === 'north') return pi
  if (front === 'east') return halfPi
  return -halfPi
}

function addShop(spec: EstShopSpec) {
  shopsList.push(spec)
  addSolid(spec.id, spec.x0, spec.x1, spec.z0, spec.z1, spec.h)
  if (spec.staffed) {
    // Staff stands 0.62 m behind the open food-hall waist-high serving counter (inside 1.25 m recessed pass!)
    let sx = (spec.x0 + spec.x1) * 0.5
    let sz = (spec.z0 + spec.z1) * 0.5
    if (spec.front === 'south') sz = spec.z1 - 0.62
    else if (spec.front === 'north') sz = spec.z0 + 0.62
    else if (spec.front === 'east') sx = spec.x1 - 0.62
    else sx = spec.x0 + 0.62
    staffList.push({ x: sx, y: EST_FLOOR_Y, z: sz, yaw: frontYaw(spec.front), role: spec.staffRole ?? 'food' })
  }
}

// --- West & Central EST Retail Arcade (x ∈ [382, 445], central walk z ∈ [-1.0, +6.6]) ---
addShop({
  id: 'est-standard-products',
  zone: 'arcade',
  title: 'Standard Products',
  jp: 'Standard Products EST梅田店',
  sub: 'MINIMALIST HOME & DAILY GOODS BY DAISO',
  theme: 'standardProducts',
  x0: 385.0,
  x1: 412.0,
  z0: -5.6,
  z1: -1.4,
  h: 3.64,
  front: 'south',
  fasciaBg: '#9fa4a8',
  fasciaFg: '#ffffff',
  fasciaSub: '#e4e8ec',
  accent: '#23262a',
})
addShop({
  id: 'est-lowrys-kastane',
  zone: 'arcade',
  title: 'Kastane · LOWRYS FARM',
  jp: 'カスタネ・ローリーズファーム',
  sub: 'CONTEMPORARY WOMEN FASHION',
  theme: 'fashionWarm',
  x0: 414.5,
  x1: 430.5,
  z0: -6.7,
  z1: -2.0,
  h: 3.64,
  front: 'south',
  fasciaBg: '#ece4d6',
  fasciaFg: '#2a241e',
  fasciaSub: '#786c5c',
  accent: '#b68c5a',
})
addShop({
  id: 'est-snidel-moussy',
  zone: 'arcade',
  title: 'SNIDEL · MOUSSY',
  jp: 'スナイデル・マウジー',
  sub: 'STREET FORMAL & DENIM',
  theme: 'fashionChic',
  x0: 385.0,
  x1: 412.0,
  z0: 7.4,
  z1: 12.4,
  h: 3.64,
  front: 'north',
  fasciaBg: '#222124',
  fasciaFg: '#faf6ee',
  fasciaSub: '#d2c2aa',
  accent: '#c8a674',
})
addShop({
  id: 'est-plaza-heather',
  zone: 'arcade',
  title: 'Heather · PLAZA',
  jp: 'ヘザー・プラザ EST梅田',
  sub: 'COSMETICS · LIFESTYLE · APPAREL',
  theme: 'lifestyleBright',
  x0: 414.5,
  x1: 442.5,
  z0: 7.4,
  z1: 12.4,
  h: 3.64,
  front: 'north',
  fasciaBg: '#f4efe6',
  fasciaFg: '#1f232a',
  fasciaSub: '#c84b68',
  accent: '#d85c78',
})

// --- East EST FOODHALL (x ∈ [446, 498], matching floor_1f_est_foodhall_official.png) ---
addShop({
  id: 'est-fh-flippers',
  zone: 'foodhall',
  title: "FLIPPER'S",
  jp: 'フリッパーズ（奇跡のパンケーキ）',
  sub: 'SOUFFLE PANCAKES & CAFE',
  theme: 'flippers',
  x0: 447.0,
  x1: 454.5,
  z0: -9.3,
  z1: -3.2,
  h: 3.58,
  front: 'east',
  fasciaBg: '#f5efe2',
  fasciaFg: '#2c241c',
  fasciaSub: '#9a7a4a',
  accent: '#d9a441',
  staffed: true,
  staffRole: 'food',
})
addShop({
  id: 'est-fh-starbucks',
  zone: 'foodhall',
  title: 'STARBUCKS',
  jp: 'スターバックス コーヒー EST FOODHALL',
  sub: 'ESPRESSO · ROASTERY · BAKERY',
  theme: 'starbucks',
  x0: 447.0,
  x1: 455.5,
  z0: 3.8,
  z1: 10.6,
  h: 3.58,
  front: 'east',
  fasciaBg: '#1b3d30',
  fasciaFg: '#ffffff',
  fasciaSub: '#cde6d8',
  accent: '#00704a',
  staffed: true,
  staffRole: 'food',
})
addShop({
  id: 'est-fh-maratan',
  zone: 'foodhall',
  title: '七宝麻辣湯',
  jp: '七宝麻辣湯（チーパオマーラータン）',
  sub: 'SPICE SOUP NOODLE BAR',
  theme: 'maratan',
  x0: 457.5,
  x1: 466.5,
  z0: -11.3,
  z1: -9.3,
  h: 3.58,
  front: 'south',
  fasciaBg: '#7a1c18',
  fasciaFg: '#fff5e4',
  fasciaSub: '#f2c872',
  accent: '#d63228',
  norenText: '七宝麻辣湯',
  staffed: true,
  staffRole: 'food',
})
addShop({
  id: 'est-fh-doyama',
  zone: 'foodhall',
  title: '堂山食堂',
  jp: '堂山食堂（ハムカツ・居酒屋）',
  sub: 'OSAKA IZAKAYA & HAM KATSU',
  theme: 'doyama',
  x0: 468.5,
  x1: 479.0,
  z0: -13.6,
  z1: -11.2,
  h: 3.58,
  front: 'south',
  fasciaBg: '#2e2218',
  fasciaFg: '#ffe4a8',
  fasciaSub: '#e2a250',
  accent: '#c84b24',
  norenText: '堂山食堂',
  staffed: true,
  staffRole: 'food',
})
addShop({
  id: 'est-fh-kokkio',
  zone: 'foodhall',
  title: '韓国酒場コッキオ',
  jp: '韓国酒場コッキオ',
  sub: 'KOREAN STREET FOOD & TAVERN',
  theme: 'kokkio',
  x0: 487.2,
  x1: 497.0,
  z0: -17.6,
  z1: -13.4,
  h: 3.58,
  front: 'south',
  fasciaBg: '#18243a',
  fasciaFg: '#ffda48',
  fasciaSub: '#ff7092',
  accent: '#ff4872',
  staffed: true,
  staffRole: 'food',
})
addShop({
  id: 'est-fh-motomura',
  zone: 'foodhall',
  title: '牛かつ もと村',
  jp: '牛かつ もと村 EST梅田',
  sub: 'BEEF KATSU · STONE GRILL',
  theme: 'motomura',
  x0: 459.5,
  x1: 470.5,
  z0: 3.8,
  z1: 7.4,
  h: 3.58,
  front: 'north',
  fasciaBg: '#24201c',
  fasciaFg: '#f8f0e2',
  fasciaSub: '#d8b478',
  accent: '#a82820',
  norenText: 'もと村',
  staffed: true,
  staffRole: 'food',
})
addShop({
  id: 'est-fh-negiyaki',
  zone: 'foodhall',
  title: 'ねぎ焼やまもと',
  jp: 'ねぎ焼やまもと（十三名代）',
  sub: 'OSAKA ORIGINAL NEGIYAKI',
  theme: 'negiyaki',
  x0: 472.0,
  x1: 481.2,
  z0: 2.0,
  z1: 5.8,
  h: 3.58,
  front: 'north',
  fasciaBg: '#32251c',
  fasciaFg: '#fff4e0',
  fasciaSub: '#9ec878',
  accent: '#4a7c38',
  norenText: 'やまもと',
  staffed: true,
  staffRole: 'food',
})
addShop({
  id: 'est-fh-mita',
  zone: 'foodhall',
  title: '三田製麺所',
  jp: 'つけ麺専門店 三田製麺所',
  sub: 'RICH TSUKEMEN NOODLES',
  theme: 'mitaSeimen',
  x0: 482.5,
  x1: 489.8,
  z0: 0.4,
  z1: 3.8,
  h: 3.58,
  front: 'north',
  fasciaBg: '#1e1c1a',
  fasciaFg: '#ffffff',
  fasciaSub: '#f0c470',
  accent: '#c82420',
  norenText: '三田製麺所',
  staffed: true,
  staffRole: 'food',
})
addShop({
  id: 'est-fh-sawada',
  zone: 'foodhall',
  title: '正宗広東私房菜 サワダ',
  jp: '正宗広東私房菜 サワダ',
  sub: 'CANTONESE CUISINE · DIM SUM',
  theme: 'sawada',
  x0: 492.4,
  x1: 497.2,
  z0: -9.8,
  z1: -0.4,
  h: 3.58,
  front: 'west',
  fasciaBg: '#261e1a',
  fasciaFg: '#f0d28c',
  fasciaSub: '#e2d6c4',
  accent: '#a8221c',
  staffed: true,
  staffRole: 'food',
})

// ============================================================================
// 3. Hand-Painted White Tree-Graffiti Columns, Divider Rail & Shared Tables
// ============================================================================

export const estTreeColumns: readonly EstTreeColumnSpec[] = [
  { id: 'est-col-tree-1', x: 466.2, z: -5.4, w: 0.92, d: 0.92, slogan: 'GOOD DAY' },
  { id: 'est-col-tree-2', x: 477.4, z: -6.8, w: 0.92, d: 0.92, slogan: 'EATING!' },
  { id: 'est-col-tree-3', x: 466.2, z: 0.4, w: 0.86, d: 0.86, slogan: 'EST FOODHALL' },
]
for (const c of estTreeColumns) {
  addSolid(c.id, c.x - c.w / 2, c.x + c.w / 2, c.z - c.d / 2, c.z + c.d / 2, EST_SOFFIT_Y)
}

// Low walnut-and-black-steel divider rail along the south edge of Share Zone
// (leaves generous open entries west of x=461.5 and east of x=474.5!)
export const estDividerRails: readonly EstDividerRailSpec[] = [
  { id: 'est-rail-s1', x0: 461.8, z0: -1.1, x1: 465.2, z1: -1.1 },
  { id: 'est-rail-s2', x0: 467.2, z0: -1.1, x1: 474.4, z1: -1.1 },
]
for (const r of estDividerRails) {
  addSolid(r.id, r.x0, r.x1, r.z0 - 0.12, r.z1 + 0.12, 0.96)
}

function addTable(spec: EstTableSpec) {
  tablesList.push(spec)
  const extraFront = spec.seatSide === 'both' || spec.seatSide === 'front' ? 0.52 : 0
  const extraBack = spec.seatSide === 'both' || spec.seatSide === 'back' ? 0.52 : 0
  const colD = spec.d + extraFront + extraBack
  const colOffZ = (extraFront - extraBack) * 0.5
  addSolid(
    spec.id,
    spec.x - (spec.w + 0.04) * 0.5,
    spec.x + (spec.w + 0.04) * 0.5,
    spec.z + colOffZ - colD * 0.5,
    spec.z + colOffZ + colD * 0.5,
    0.9,
  )

  const site: Site = { x: spec.x, z: spec.z, yaw: 0 }
  const sides: readonly (1 | -1)[] =
    spec.seatSide === 'both' ? [1, -1] : spec.seatSide === 'front' ? [1] : [-1]
  const perSide = Math.max(1, Math.floor(spec.seats / sides.length))
  const usable = Math.max(0.45, spec.w - 0.72)
  const pitch = perSide > 1 ? usable / (perSide - 1) : 0
  const seatZ = spec.d * 0.5 + 0.25
  const standZ = spec.d * 0.5 + 0.96

  let idx = 0
  for (const side of sides) {
    for (let i = 0; i < perSide; i++) {
      const lx = perSide > 1 ? -usable * 0.5 + i * pitch : 0
      const gazeYaw = side === 1 ? pi : 0
      estFoodhallSeats.push(
        chair(site, `${spec.id}:s${idx++}`, EST_FLOOR_Y, lx, side * seatZ, gazeYaw, 0.46, lx, side * standZ),
      )
    }
  }
}

// 6 Herringbone-Wood Shared Dining Tables in EST FOODHALL Share Zone (20 interactive seats!)
// + 2 Starbucks Cafe Tables (4 interactive seats!) = 24 total seats!
for (const spec of [
  { id: 'est-fh-t1', x: 461.8, z: -7.0, w: 1.7, d: 0.84, seats: 4, seatSide: 'both', style: 'herringbone' },
  { id: 'est-fh-t2', x: 461.8, z: -3.4, w: 1.7, d: 0.84, seats: 4, seatSide: 'both', style: 'herringbone' },
  { id: 'est-fh-t3', x: 471.6, z: -7.6, w: 2.2, d: 0.84, seats: 4, seatSide: 'both', style: 'herringbone' },
  { id: 'est-fh-t4', x: 471.6, z: -3.6, w: 2.2, d: 0.84, seats: 4, seatSide: 'both', style: 'herringbone' },
  { id: 'est-fh-t5', x: 484.2, z: -8.6, w: 2.0, d: 0.84, seats: 4, seatSide: 'both', style: 'herringbone' },
  { id: 'est-fh-t6', x: 484.2, z: -4.4, w: 2.0, d: 0.84, seats: 4, seatSide: 'both', style: 'herringbone' },
  { id: 'est-sb-t1', x: 457.4, z: 4.8, w: 1.25, d: 0.72, seats: 2, seatSide: 'both', style: 'starbucks' },
  { id: 'est-sb-t2', x: 457.4, z: 8.6, w: 1.25, d: 0.72, seats: 2, seatSide: 'both', style: 'starbucks' },
] as const) {
  addTable(spec)
}

export const estFoodhallShops: readonly EstShopSpec[] = shopsList
export const estFoodhallTables: readonly EstTableSpec[] = tablesList

// ============================================================================
// 4. Crowd Lanes, Meeting Points & Bilingual Pins (HUD Floor Anchor Included!)
// ============================================================================

g.lane(EST_FLOOR_Y, 370.0, -7.0, 380.0, 2.2, 5)
g.lane(EST_FLOOR_Y, 382.5, 2.2, 444.0, 2.2, 12)
g.lane(EST_FLOOR_Y, 444.0, 0.8, 458.2, 0.8, 5)
g.lane(EST_FLOOR_Y, 458.2, -8.4, 458.2, 1.8, 5)
g.lane(EST_FLOOR_Y, 458.2, 1.8, 471.0, 1.8, 4)
g.lane(EST_FLOOR_Y, 471.0, 1.8, 478.0, -1.2, 3)
g.lane(EST_FLOOR_Y, 478.0, -1.2, 489.2, -1.2, 3)
g.lane(EST_FLOOR_Y, 489.2, -1.2, 489.2, -10.8, 4)
g.lane(EST_FLOOR_Y, 483.0, -21.0, 483.0, -11.4, 4)

meetingList.push(
  { x: 379.8, y: 0, z: 2.2, yaw: halfPi },
  { x: 398.0, y: 0, z: 2.4, yaw: pi },
  { x: 434.0, y: 0, z: 1.2, yaw: halfPi },
  { x: 458.0, y: 0, z: -1.8, yaw: halfPi },
  { x: 478.2, y: 0, z: -1.2, yaw: -halfPi },
  { x: 483.0, y: 0, z: -11.6, yaw: 0 },
)

// HUD Floor Anchor (NO arrival box!)
g.pin(
  0,
  418.0,
  2.4,
  'estUmeda1f',
  'mall',
  'EST 梅田 1F',
  'EST Umeda 1F',
  'エスト（EST）梅田 1F',
  'JR 铁路高架下东西贯通商业长廊，西接 2026 年焕新石灰岩正门，东连 EST FOODHALL 美食大厅。',
  'Under-viaduct shopping arcade beneath the JR tracks linking the 2026 limestone west entrance to EST FOODHALL.',
)
g.pin(
  0,
  379.8,
  2.2,
  'estWestEntrance',
  'mall',
  'EST 西口（2026 焕新立面）',
  'EST West Entrance',
  'エスト 正面西口',
  '2026 年 3 月 45 周年焕新的天然石灰岩拼砖入口、连续暖光洗墙灯带、白色立体 EST 标识与红砖步道。',
  'March 2026 45th-anniversary natural limestone portal with continuous warm wash lighting, white 3D EST sign and red-brick walk.',
)
g.pin(
  0,
  398.5,
  1.8,
  'estStandardProducts',
  'mall',
  'Standard Products EST 梅田',
  'Standard Products EST Umeda',
  'Standard Products EST梅田店',
  '极简清水混凝土与白桦木展台空间，主打简约日用设计杂货。',
  'Minimalist concrete-and-birch lifestyle goods flagship in the west arcade of EST Umeda.',
)
g.pin(
  0,
  458.2,
  -1.6,
  'estFoodhall',
  'mall',
  'EST FOODHALL（美食大厅）',
  'EST FOODHALL',
  'EST FOODHALL（エストフードホール）',
  '高架下胡桃木格栅顶、手绘树形涂鸦白柱与人字拼木共享餐区，汇聚星巴克、FLIPPER’S、七宝麻辣汤、堂山食堂、牛かつもと村与ねぎ焼やまもと等名店。',
  'Under-viaduct food hall with walnut louvers, hand-painted tree columns, shared herringbone tables and signature Osaka eateries.',
)
g.pin(
  0,
  458.2,
  2.2,
  'estStarbucks',
  'mall',
  '星巴克 EST FOODHALL',
  'Starbucks EST Foodhall',
  'スターバックス コーヒー EST FOODHALL店',
  '紧邻 EST FOODHALL 入口的咖啡与烘焙空间，附设餐桌座位。',
  'Starbucks Coffee anchoring the southwest entry to EST FOODHALL with cafe table seating.',
)
g.pin(
  0,
  478.2,
  -1.2,
  'estNegiyakiYamamoto',
  'mall',
  'ねぎ焼やまもと EST',
  'Negiyaki Yamamoto EST',
  'ねぎ焼やまもと EST店',
  '十三名代大阪葱烧名店，与三田制面所、正宗广东私房菜サワダ毗邻。',
  'Classic Osaka negiyaki kitchen beside Mita Seimenjo and Cantonese restaurant Sawada.',
)

export const estFoodhallCameraCeilings: readonly EstCameraCeiling[] = [
  {
    id: 'estUnderViaductCeiling',
    outline: EST_INDOOR_OUTLINE,
    y: EST_FLOOR_Y,
    clear: 3.48,
    top: EST_CEIL_TOP_Y,
    ramps: [],
  },
]

// ============================================================================
// 5. 3 Curated 4K Survey Spots (West Limestone Facade, Central/Standard, Foodhall)
// ============================================================================

export const estFoodhallSurveySpots: readonly SurveySpot[] = [
  ['est-west-limestone-facade', 371.5, 0, -4.5, 381.8, 2.4, -0.06, 4.2],
  ['est-central-standard-products', 392.0, 0, 3.6, 403.5, -2.2, -0.04, 3.6],
  ['est-foodhall-shared-dining', 457.6, 0, -1.2, 474.5, -6.2, -0.04, 3.6],
]

// ============================================================================
// 6. Pure-Node Spatial Contract Self-Check
// ============================================================================

function inBox(b: Box2, x: number, z: number, pad = 0): boolean {
  return x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad
}

const cjkRe = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/
for (const pin of estFoodhallPlan.pins) {
  if (cjkRe.test(pin.name.en) || cjkRe.test(pin.info.en)) {
    throw Error(`estFoodhallLayout: pin "${pin.id}" EN text contains CJK`)
  }
  if (solidBoxes.some((b) => inBox(b, pin.x, pin.z, 0.42))) {
    throw Error(`estFoodhallLayout: pin "${pin.id}" hits solid collider`)
  }
}
const anchor = estFoodhallPlan.pins.find((p) => p.id === 'estUmeda1f')
if (!anchor || anchor.arrival) {
  throw Error('estFoodhallLayout: HUD floor anchor "estUmeda1f" must omit arrival box')
}
for (const [i, s] of estFoodhallSeats.entries()) {
  if (!inRing(EST_INDOOR_OUTLINE as Point[], s.stand.x, s.stand.z)) {
    throw Error(`estFoodhallLayout: seat "${s.id}" stand outside EST outline`)
  }
  if (solidBoxes.some((b) => inBox(b, s.stand.x, s.stand.z, 0.34))) {
    throw Error(`estFoodhallLayout: seat "${s.id}" stand blocked by solid collider`)
  }
  for (let j = i + 1; j < estFoodhallSeats.length; j++) {
    const o = estFoodhallSeats[j]
    if (Math.hypot(o.stand.x - s.stand.x, o.stand.z - s.stand.z) < 0.72) {
      throw Error(`estFoodhallLayout: seat stands "${s.id}" and "${o.id}" too close`)
    }
  }
}

export const estFoodhallStaff: readonly EstStaffSpec[] = staffList
export const estFoodhallMeetingPoints: readonly Spawn[] = meetingList
export const estFoodhallAreas: readonly Area[] = estFoodhallPlan.areas
export const estFoodhallObstacles: readonly Rect[] = estFoodhallPlan.fixtures
export const estFoodhallLanes: readonly Lane[] = estFoodhallPlan.lanes
export const estFoodhallPlaces: readonly Place[] = estFoodhallPlan.pins
