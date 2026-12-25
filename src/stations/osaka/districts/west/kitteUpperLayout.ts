import type { Area, Lane, Place, Point, Ramp, Rect, Spawn } from '../../../../core/world.ts'
import { floorplan, wallRuns } from '../../../../kit/floorplan.ts'
import type { SurveySpot } from '../../surveySpots.ts'

// ============================================================================
// Phase 2 — KITTE Osaka Upper Floors:
//   - 4F Dining Ring & 4F AxCROSS Preserved-Wing Digital Gallery (y = 18)
//   - 5F Fine Dining Spanning OVER the 1F–4F Grand Atrium (y = 22)
//   - 6F SkyシアターMBS Curved Foyer, GiGO Arcade Café Osaka & STARBUCKS (y = 26)
//   - 3F -> 4F -> 5F -> 6F Paired Bidirectional Escalators (w = 2.4, moving: 'pair')
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// directly loadable under Node --experimental-strip-types).
//
// Verified 2026-12-15 18:18 JST reality (official KITTE Osaka tenant rosters,
// Elevator Journal No. 52 specs, SkyシアターMBS 1F lobby map, and archived
// 2024-2026 real photos under references/osaka/05_west-nishi-umeda/kitte-osaka/):
//   - Elevation mapping (registered in world.ts:kitteFloor):
//       4F -> y = 18 (height 4.0 m, y in [18, 22])
//       5F -> y = 22 (height 4.0 m, y in [22, 26])
//       6F -> y = 26 (height 6.0 m double-height theater foyer, y in [26, 32])
//   - Coordinate handshake with kitteLift (owned by @u2-shell-lift):
//       shaft at (-234.80, y, 99.50), w = 2.84, d = 3.36, east doors x = -233.12,
//       landing at (-231.58, y, 99.50) across 4F, 5F, 6F.
//       East landing apron x in [-233.2, -228.5] x z in [95.5, 103.5] is 100% clear,
//       and shaft envelope x in [-237.0, -233.0] x z in [97.4, 101.6] has 0 overlapping props.
//   - 6F is 100% indoor (no public outdoor balcony/terrace; 9F lawn garden is office-only).
// ============================================================================

export type KitteUpperFloorY = 18 | 22 | 26
export type KitteFaceDir = 'north' | 'south' | 'east' | 'west'

export type KitteBounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type KitteEscalatorSpec = {
  readonly id: 'esc3to4' | 'esc4to5' | 'esc5to6'
  readonly fromY: 12 | 18 | 22
  readonly toY: 18 | 22 | 26
  readonly fromFloor: '3F' | '4F' | '5F'
  readonly toFloor: '4F' | '5F' | '6F'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly rise: 4 | 6
  readonly well: KitteBounds2D
}

export type KitteShopStyle =
  | 'daruma'
  | 'kawahara'
  | 'kohaku'
  | 'tsumugi'
  | 'warmCedar'
  | 'yakisugi'
  | 'bistroBrick'
  | 'darkYakiniku'
  | 'modernTimber'
  | 'yoshoku'
  | 'italian'
  | 'ramenBar'
  | 'tsukada'
  | 'donBao'
  | 'kagaya'
  | 'benjamin'
  | 'fineSlate'
  | 'fineTimber'
  | 'coastalNavy'
  | 'terracottaGarden'
  | 'champagneBar'
  | 'boxCafe'
  | 'dressyCafe'
  | 'ashiyaCafe'
  | 'clinicWhite'
  | 'ridingClub'
  | 'facilityPortal'

export type KitteUpperShopSpec = {
  readonly id: string
  readonly y: KitteUpperFloorY
  readonly name: string
  readonly sub: string
  readonly style: KitteShopStyle
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: KitteFaceDir
  readonly secondaryFront?: KitteFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly accent?: string
}

export type KitteUpperFixtureKind =
  | 'axCrossWall'
  | 'atriumColumn'
  | 'skyTheaterDrum'
  | 'skyTheaterPortalPier'
  | 'skyTheaterStair'
  | 'skyTheaterCafe'
  | 'skyTheaterLockers'
  | 'skyTheaterOttoman'
  | 'starbucksCounter'
  | 'starbucksTable'
  | 'gigoFrontPier'
  | 'gigoWall'
  | 'gigoBarCounter'
  | 'gigoBarTable'
  | 'gigoCraneBank'
  | 'gigoArcadeWall'

export type KitteUpperFixtureSpec = {
  readonly id: string
  readonly y: KitteUpperFloorY
  readonly kind: KitteUpperFixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front?: KitteFaceDir
  readonly variant?: number
}

export type KitteUpperStaffSpec = Spawn & { readonly role: 'food' | 'retail' }

export type KitteUpperCameraCeiling = {
  readonly id: string
  readonly y: 12 | 18 | 22 | 26
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

export const KITTE_3F_Y = 12
export const KITTE_4F_Y = 18
export const KITTE_5F_Y = 22
export const KITTE_6F_Y = 26

export const KITTE_UPPER_OUTLINE: Point[] = [
  [-300, 51],
  [-179.5, 51],
  [-179.5, 98],
  [-203, 98],
  [-203, 112],
  [-300, 112],
]

/** 27 x 23 m Grand Atrium vertical void rising through 1F–4F, capped at 5F soffit (y = 21.85). */
export const KITTE_ATRIUM_VOID: Point[] = [
  [-230, 58],
  [-203, 58],
  [-203, 81],
  [-230, 81],
]

/** Walkable 4F AxCROSS preserved-wing digital gallery atop the 1939 Osaka Central Post Office. */
export const KITTE_AXCROSS_BOUNDS: KitteBounds2D = {
  x0: -225.0,
  x1: -207.0,
  z0: 81.5,
  z1: 97.5,
}

/** Protected kitteLift shaft & open east landing apron across 4F, 5F, 6F (owned by @u2-shell-lift). */
export const KITTE_LIFT_SHAFT_EXCLUSION: KitteBounds2D = {
  x0: -237.0,
  x1: -233.0,
  z0: 97.4,
  z1: 101.6,
}

export const KITTE_LIFT_APRON: KitteBounds2D = {
  x0: -233.2,
  x1: -228.5,
  z0: 95.5,
  z1: 103.5,
}

/** Exact paired bidirectional escalator flights connecting 3F -> 4F -> 5F -> 6F. */
export const kitteUpperEscalators: readonly KitteEscalatorSpec[] = [
  {
    id: 'esc3to4',
    fromY: 12,
    toY: 18,
    fromFloor: '3F',
    toFloor: '4F',
    from: [-234.0, 64.8],
    to: [-234.0, 76.8],
    w: 2.4,
    rise: 6,
    well: { x0: -236.4, x1: -231.6, z0: 64.8, z1: 76.8 },
  },
  {
    id: 'esc4to5',
    fromY: 18,
    toY: 22,
    fromFloor: '4F',
    toFloor: '5F',
    from: [-199.4, 78.2],
    to: [-199.4, 68.2],
    w: 2.4,
    rise: 4,
    well: { x0: -201.8, x1: -197.0, z0: 68.2, z1: 78.2 },
  },
  {
    id: 'esc5to6',
    fromY: 22,
    toY: 26,
    fromFloor: '5F',
    toFloor: '6F',
    from: [-234.0, 65.8],
    to: [-234.0, 75.8],
    w: 2.4,
    rise: 4,
    well: { x0: -236.4, x1: -231.6, z0: 65.8, z1: 75.8 },
  },
] as const

// ----------------------------------------------------------------------------
// 1. Floorplan Registration: 4F Ring, 5F & 6F Full Slabs, Perimeter Walls & Escalators
// ----------------------------------------------------------------------------

export const kitteUpperPlan = floorplan()
const at = kitteUpperPlan.at()
const pi = Math.PI
const halfPi = pi / 2

// 4F (y = 18): Same 4-slab perimeter ring as 2F/3F wrapping the 27 x 23 m Grand Atrium void.
at.floor(KITTE_4F_Y, -300, 51, -179.5, 58, 'gallery')
at.floor(KITTE_4F_Y, -300, 58, -230, 112, 'gallery')
at.floor(KITTE_4F_Y, -203, 58, -179.5, 98, 'gallery')
at.floor(KITTE_4F_Y, -230, 81, -203, 112, 'gallery')

// 5F (y = 22) & 6F (y = 26): Continuous full slabs spanning OVER the 1F–4F Atrium (0 atrium void!).
at.polygon(KITTE_5F_Y, KITTE_UPPER_OUTLINE, 'gallery')
at.polygon(KITTE_6F_Y, KITTE_UPPER_OUTLINE, 'gallery')

// Continuous perimeter collision walls along outer footprint edge on all 3 upper levels.
for (const [y, h] of [
  [KITTE_4F_Y, 3.9],
  [KITTE_5F_Y, 3.9],
  [KITTE_6F_Y, 5.9],
] as const) {
  wallRuns(KITTE_UPPER_OUTLINE, (x, z, yaw, w) => at.block(y, x, z, w, 0.18, yaw, h))
}

// Register all 3 paired bidirectional escalators (3F -> 4F -> 5F -> 6F)
for (const esc of kitteUpperEscalators) {
  at.stairs(esc.fromY, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', esc.rise)
}

export const kitte3fEscalatorRamps: readonly Ramp[] = kitteUpperPlan.ramps.filter((r) => r.from.y === 12)
export const kitte4fEscalatorRamps: readonly Ramp[] = kitteUpperPlan.ramps.filter((r) => r.from.y === 18)
export const kitte5fEscalatorRamps: readonly Ramp[] = kitteUpperPlan.ramps.filter((r) => r.from.y === 22)

/** Explicit 3F ceiling cutout spec for cameraCeilings.ts & kitte.ts handshake. */
export const kitte3fCeilingCutouts = {
  atriumVoid: KITTE_ATRIUM_VOID,
  esc3to4Well: kitteUpperEscalators[0].well,
  ramps: kitte3fEscalatorRamps,
} as const

// ----------------------------------------------------------------------------
// 2. Verified 2026-12-15 Upper-Floor Tenants (4F: 16, 5F: 14, 6F perimeter: 7)
// ----------------------------------------------------------------------------

export const kitteUpperShops: readonly KitteUpperShopSpec[] = [
  // ---- 4F (y = 18): 16 Verified 2026-12-15 Dining Tenants + SW Restroom Core ----
  // NW Island North-Facing Row (onto panoramic North Window Promenade z in [51.2, 58.2])
  {
    id: 'k4_tarekatsu',
    y: 18,
    name: '新潟カツ丼タレカツ',
    sub: 'NIIGATA TAREKATSU',
    style: 'modernTimber',
    x0: -290.0,
    x1: -278.0,
    z0: 58.2,
    z1: 63.2,
    height: 3.85,
    front: 'north',
    fasciaBg: '#273549',
    fasciaFg: '#f7f3ea',
    accent: '#d8b474',
  },
  {
    id: 'k4_mengami',
    y: 18,
    name: '小麦の麺神',
    sub: 'KOMUGI NO MENGAMI',
    style: 'ramenBar',
    x0: -278.0,
    x1: -266.0,
    z0: 58.2,
    z1: 63.2,
    height: 3.85,
    front: 'north',
    fasciaBg: '#23201e',
    fasciaFg: '#f7ead4',
    accent: '#d98a3c',
  },
  {
    id: 'k4_capricciosa',
    y: 18,
    name: 'カプリチョーザ',
    sub: 'CAPRICCIOSA ITALIAN',
    style: 'italian',
    x0: -266.0,
    x1: -254.0,
    z0: 58.2,
    z1: 63.2,
    height: 3.85,
    front: 'north',
    fasciaBg: '#1f4d36',
    fasciaFg: '#fbf6ea',
    accent: '#c4452b',
  },
  {
    id: 'k4_cocoichi',
    y: 18,
    name: 'CoCo ICHIBANYA WORLD',
    sub: 'CURRY HOUSE',
    style: 'modernTimber',
    x0: -254.0,
    x1: -242.0,
    z0: 58.2,
    z1: 63.2,
    height: 3.85,
    front: 'north',
    fasciaBg: '#4c2e1c',
    fasciaFg: '#ffe49e',
    accent: '#e2a32b',
  },

  // NW Island South-Facing Row (Hero 4F Dining Corridor north side, z in [68.2, 76.2])
  {
    id: 'k4_tsumugi',
    y: 18,
    name: '和カフェTsumugi',
    sub: 'WA CAFE TSUMUGI',
    style: 'tsumugi',
    x0: -290.0,
    x1: -278.0,
    z0: 63.2,
    z1: 68.2,
    height: 3.85,
    front: 'south',
    fasciaBg: '#2b3e52',
    fasciaFg: '#f8f5ed',
    accent: '#c9d7e0',
  },
  {
    id: 'k4_yukari',
    y: 18,
    name: 'お好み焼ゆかり',
    sub: 'OKONOMIYAKI YUKARI',
    style: 'warmCedar',
    x0: -278.0,
    x1: -266.0,
    z0: 63.2,
    z1: 68.2,
    height: 3.85,
    front: 'south',
    fasciaBg: '#3a2219',
    fasciaFg: '#fdf4e3',
    accent: '#cf482b',
  },
  {
    id: 'k4_kawahara',
    y: 18,
    name: 'うなぎ川はら',
    sub: 'UNAGI KAWAHARA',
    style: 'kawahara',
    x0: -266.0,
    x1: -254.0,
    z0: 63.2,
    z1: 68.2,
    height: 3.85,
    front: 'south',
    fasciaBg: '#7a4f2d',
    fasciaFg: '#fff8ec',
    accent: '#586985',
  },
  {
    id: 'k4_aburiya',
    y: 18,
    name: '黒毛和牛焼肉 ABURIYA arata',
    sub: 'KUROGE WAGYU YAKINIKU',
    style: 'darkYakiniku',
    x0: -254.0,
    x1: -242.0,
    z0: 63.2,
    z1: 68.2,
    height: 3.85,
    front: 'south',
    secondaryFront: 'east',
    fasciaBg: '#1c1917',
    fasciaFg: '#ebd3a4',
    accent: '#c4985a',
  },

  // SW Mid Island North-Facing Row (Hero 4F Dining Corridor south side, facing z = 76.2!)
  {
    id: 'k4_tsuruhann',
    y: 18,
    name: 'めん処つるはん',
    sub: 'UDON & SOBA TSURUHAN',
    style: 'modernTimber',
    x0: -290.0,
    x1: -278.0,
    z0: 76.2,
    z1: 86.2,
    height: 3.85,
    front: 'north',
    fasciaBg: '#3f3228',
    fasciaFg: '#faf4e8',
    accent: '#d4b480',
  },
  {
    id: 'k4_taimeiken',
    y: 18,
    name: '日本橋三代目たいめいけん',
    sub: 'NIHONBASHI TAIMEIKEN',
    style: 'yoshoku',
    x0: -278.0,
    x1: -266.0,
    z0: 76.2,
    z1: 86.2,
    height: 3.85,
    front: 'north',
    fasciaBg: '#6e2022',
    fasciaFg: '#fcf6ea',
    accent: '#e4c385',
  },
  {
    id: 'k4_daruma',
    y: 18,
    name: '串かつだるま',
    sub: 'OSAKA SHINSEKAI DARUMA',
    style: 'daruma',
    x0: -266.0,
    x1: -254.0,
    z0: 76.2,
    z1: 86.2,
    height: 3.85,
    front: 'north',
    fasciaBg: '#9f1d22',
    fasciaFg: '#ffffff',
    accent: '#23364f',
  },
  {
    id: 'k4_kohaku',
    y: 18,
    name: 'ブラッスリー 赤白 Kōhaku',
    sub: 'BRASSERIE FRENCH ODEN',
    style: 'kohaku',
    x0: -254.0,
    x1: -242.0,
    z0: 76.2,
    z1: 86.2,
    height: 3.85,
    front: 'north',
    secondaryFront: 'east',
    fasciaBg: '#22201e',
    fasciaFg: '#f8f2e4',
    accent: '#b6352f',
  },

  // 4F East Wing (facing west onto East Atrium Gallery, clear of 4F->5F escalator)
  {
    id: 'k4_myojinmaru',
    y: 18,
    name: '明神丸',
    sub: 'TOSA WARAYAKI MYOJINMARU',
    style: 'yakisugi',
    x0: -193.5,
    x1: -179.9,
    z0: 58.5,
    z1: 71.0,
    height: 3.85,
    front: 'west',
    fasciaBg: '#1c1b1a',
    fasciaFg: '#f8f1e2',
    accent: '#d65a28',
  },
  {
    id: 'k4_kirincity',
    y: 18,
    name: 'キリンシティ',
    sub: 'KIRIN CITY BEER RESTAURANT',
    style: 'bistroBrick',
    x0: -193.5,
    x1: -179.9,
    z0: 71.0,
    z1: 84.0,
    height: 3.85,
    front: 'west',
    fasciaBg: '#5e241f',
    fasciaFg: '#f9e9c8',
    accent: '#d4a656',
  },
  {
    id: 'k4_takonotetsu',
    y: 18,
    name: '蛸之徹',
    sub: 'OSAKA TAKOYAKI TAKONOTETSU',
    style: 'warmCedar',
    x0: -193.5,
    x1: -179.9,
    z0: 84.0,
    z1: 97.2,
    height: 3.85,
    front: 'west',
    fasciaBg: '#3d241c',
    fasciaFg: '#fff3df',
    accent: '#d43a2e',
  },

  // 4F South Wing (clear of kitteLift shaft & apron [-237.0, -228.5] x [95.5, 103.5]!)
  {
    id: 'k4_kyukoku',
    y: 18,
    name: '九州酒場九国',
    sub: 'KYUSHU SAKABA KYUKOKU',
    style: 'warmCedar',
    x0: -227.5,
    x1: -203.6,
    z0: 104.2,
    z1: 111.5,
    height: 3.85,
    front: 'north',
    fasciaBg: '#2c221b',
    fasciaFg: '#fcecd2',
    accent: '#c98d44',
  },
  {
    id: 'k4_restroom',
    y: 18,
    name: '化粧室 · 喫煙室',
    sub: 'RESTROOMS · SMOKING ROOM',
    style: 'facilityPortal',
    x0: -292.0,
    x1: -240.0,
    z0: 102.5,
    z1: 111.5,
    height: 3.85,
    front: 'north',
    fasciaBg: '#2e2a26',
    fasciaFg: '#f4efe6',
    accent: '#c9ae7c',
  },

  // ---- 5F (y = 22): 14 Verified 2026-12-15 Fine Dining Tenants + SW Restroom Core ----
  // Central Fine-Dining Pavilion Island spanning OVER the 1F–4F Atrium (x in [-226, -207] x z in [64, 78])
  {
    id: 'k5_donbao',
    y: 22,
    name: '東寶 DON BAO',
    sub: 'MODERN ASIAN DINING',
    style: 'donBao',
    x0: -226.0,
    x1: -216.5,
    z0: 64.0,
    z1: 78.0,
    height: 3.7,
    front: 'south',
    secondaryFront: 'west',
    fasciaBg: '#281d18',
    fasciaFg: '#f8e6c4',
    accent: '#c43b2b',
  },
  {
    id: 'k5_kagaya',
    y: 22,
    name: '日本料理 加賀屋',
    sub: 'JAPANESE KAISEKI KAGAYA',
    style: 'kagaya',
    x0: -216.5,
    x1: -207.0,
    z0: 64.0,
    z1: 78.0,
    height: 3.7,
    front: 'south',
    secondaryFront: 'east',
    fasciaBg: '#26211c',
    fasciaFg: '#f6ebd4',
    accent: '#d6b676',
  },
  // South-Central Hero Fine-Dining Pavilion facing north onto 3-tone striped stone promenade
  {
    id: 'k5_tsukada',
    y: 22,
    name: 'すき焼 しゃぶしゃぶ つかだ',
    sub: 'SUKIYAKI SHABU-SHABU TSUKADA',
    style: 'tsukada',
    x0: -225.0,
    x1: -211.0,
    z0: 86.5,
    z1: 94.5,
    height: 3.7,
    front: 'north',
    fasciaBg: '#36271d',
    fasciaFg: '#faf5ec',
    accent: '#d8b982',
  },
  // North Panoramic Perimeter Fine Dining
  {
    id: 'k5_benjamin',
    y: 22,
    name: 'ベンジャミン ステーキハウス',
    sub: 'BENJAMIN STEAK HOUSE NEW YORK',
    style: 'benjamin',
    x0: -286.0,
    x1: -264.0,
    z0: 51.4,
    z1: 57.5,
    height: 3.7,
    front: 'south',
    fasciaBg: '#1b1715',
    fasciaFg: '#ebd098',
    accent: '#c59954',
  },
  {
    id: 'k5_bakuroichidai',
    y: 22,
    name: '飛騨牛一頭家 馬喰一代',
    sub: 'HIDA BEEF BAKUROICHIDAI',
    style: 'fineSlate',
    x0: -264.0,
    x1: -242.0,
    z0: 51.4,
    z1: 57.5,
    height: 3.7,
    front: 'south',
    fasciaBg: '#221e1c',
    fasciaFg: '#f5e8ce',
    accent: '#c7a46c',
  },
  {
    id: 'k5_oysterhouse',
    y: 22,
    name: 'オイスターハウス',
    sub: 'THE OYSTER HOUSE',
    style: 'coastalNavy',
    x0: -226.0,
    x1: -206.0,
    z0: 51.4,
    z1: 57.5,
    height: 3.7,
    front: 'south',
    fasciaBg: '#192a3b',
    fasciaFg: '#f5f1e6',
    accent: '#d4b882',
  },
  // West Wing Fine Dining Islands
  {
    id: 'k5_chikuyotei',
    y: 22,
    name: 'うなぎ 竹葉亭',
    sub: 'UNAGI CHIKUYOTEI',
    style: 'fineTimber',
    x0: -286.0,
    x1: -264.0,
    z0: 64.0,
    z1: 71.5,
    height: 3.7,
    front: 'south',
    fasciaBg: '#231f1c',
    fasciaFg: '#f8f0df',
    accent: '#b8945e',
  },
  {
    id: 'k5_kantaro',
    y: 22,
    name: 'グルメ回転寿司 函太郎',
    sub: 'HAKODATE SUSHI KANTARO',
    style: 'fineTimber',
    x0: -264.0,
    x1: -242.0,
    z0: 64.0,
    z1: 71.5,
    height: 3.7,
    front: 'south',
    fasciaBg: '#1b2738',
    fasciaFg: '#f8f5ec',
    accent: '#d4b472',
  },
  {
    id: 'k5_ooyama',
    y: 22,
    name: '博多もつ鍋おおやま',
    sub: 'HAKATA MOTSUNABE OOYAMA',
    style: 'fineTimber',
    x0: -286.0,
    x1: -264.0,
    z0: 86.5,
    z1: 94.5,
    height: 3.7,
    front: 'north',
    fasciaBg: '#312018',
    fasciaFg: '#faedd8',
    accent: '#cf8e48',
  },
  {
    id: 'k5_yamachan',
    y: 22,
    name: 'ワンランク上の世界の山ちゃん 山',
    sub: 'YAMA PREMIUM DINING',
    style: 'fineSlate',
    x0: -264.0,
    x1: -242.0,
    z0: 86.5,
    z1: 94.5,
    height: 3.7,
    front: 'north',
    fasciaBg: '#1a1918',
    fasciaFg: '#f0d494',
    accent: '#c9a050',
  },
  // East Wing Fine Dining
  {
    id: 'k5_kanazawakatsuzo',
    y: 22,
    name: '金沢かつぞう',
    sub: 'KANAZAWA KATSUZO',
    style: 'fineTimber',
    x0: -193.5,
    x1: -179.9,
    z0: 58.0,
    z1: 70.5,
    height: 3.7,
    front: 'west',
    fasciaBg: '#2a2219',
    fasciaFg: '#f7e5be',
    accent: '#d8b25c',
  },
  {
    id: 'k5_dipgarden',
    y: 22,
    name: 'ディップガーデンテラス',
    sub: 'DIP GARDEN TERRACE',
    style: 'terracottaGarden',
    x0: -193.5,
    x1: -179.9,
    z0: 70.5,
    z1: 83.8,
    height: 3.7,
    front: 'west',
    fasciaBg: '#4c2c20',
    fasciaFg: '#fbf1e0',
    accent: '#6f9162',
  },
  {
    id: 'k5_indish',
    y: 22,
    name: 'IN DISH',
    sub: 'BISTRO & WINE LOUNGE',
    style: 'champagneBar',
    x0: -193.5,
    x1: -179.9,
    z0: 83.8,
    z1: 97.2,
    height: 3.7,
    front: 'west',
    fasciaBg: '#2b2824',
    fasciaFg: '#f6efe4',
    accent: '#cfb382',
  },
  // South Wing Fine Dining (clear of kitteLift!)
  {
    id: 'k5_awamushi',
    y: 22,
    name: '泡蒸酒房',
    sub: 'AWAMUSHI SHUBO',
    style: 'champagneBar',
    x0: -227.5,
    x1: -203.6,
    z0: 104.2,
    z1: 111.5,
    height: 3.7,
    front: 'north',
    fasciaBg: '#2f2720',
    fasciaFg: '#f9f0de',
    accent: '#d8ba84',
  },
  {
    id: 'k5_restroom',
    y: 22,
    name: '化粧室 · 喫煙室',
    sub: 'RESTROOMS · SMOKING ROOM',
    style: 'facilityPortal',
    x0: -292.0,
    x1: -240.0,
    z0: 103.0,
    z1: 111.5,
    height: 3.7,
    front: 'north',
    fasciaBg: '#24211f',
    fasciaFg: '#eee8dc',
    accent: '#c2a46d',
  },

  // ---- 6F (y = 26): Supporting Cafes, Clinics & Facilities (Hero Sky Theater / Starbucks / GiGO in fixtures!) ----
  {
    id: 'k6_boxcafe',
    y: 26,
    name: 'BOX cafe&space',
    sub: 'COLLABORATION CAFE',
    style: 'boxCafe',
    x0: -225.5,
    x1: -216.5,
    z0: 87.0,
    z1: 94.5,
    height: 4.3,
    front: 'north',
    fasciaBg: '#23262b',
    fasciaFg: '#ffffff',
    accent: '#e8b648',
  },
  {
    id: 'k6_dressycafe',
    y: 26,
    name: 'DRESSY CAFE',
    sub: 'FLORAL TEA & PATISSERIE',
    style: 'dressyCafe',
    x0: -216.5,
    x1: -208.5,
    z0: 87.0,
    z1: 94.5,
    height: 4.3,
    front: 'north',
    fasciaBg: '#efe4de',
    fasciaFg: '#3e2f2b',
    accent: '#d6a49c',
  },
  {
    id: 'k6_ashiyacafe',
    y: 26,
    name: 'アシヤカフェ',
    sub: 'ASHIYA CAFE',
    style: 'ashiyaCafe',
    x0: -227.5,
    x1: -216.0,
    z0: 104.2,
    z1: 111.5,
    height: 4.3,
    front: 'north',
    fasciaBg: '#3c2e24',
    fasciaFg: '#fbf5eb',
    accent: '#d6b47c',
  },
  {
    id: 'k6_iclclinic',
    y: 26,
    name: 'ICLクリニック',
    sub: 'VISION CLINIC OSAKA',
    style: 'clinicWhite',
    x0: -216.0,
    x1: -209.8,
    z0: 104.2,
    z1: 111.5,
    height: 4.3,
    front: 'north',
    fasciaBg: '#edf2f6',
    fasciaFg: '#1f3548',
    accent: '#4d8bb5',
  },
  {
    id: 'k6_sherieclinic',
    y: 26,
    name: 'SHERIE CLINIC',
    sub: 'MEDICAL SKIN CLINIC',
    style: 'clinicWhite',
    x0: -209.8,
    x1: -203.6,
    z0: 104.2,
    z1: 111.5,
    height: 4.3,
    front: 'north',
    fasciaBg: '#f4efe9',
    fasciaFg: '#382f2a',
    accent: '#c9a67d',
  },
  {
    id: 'k6_ridingclub',
    y: 26,
    name: '乗馬倶楽部銀座',
    sub: 'RIDING CLUB GINZA',
    style: 'ridingClub',
    x0: -192.0,
    x1: -179.9,
    z0: 51.4,
    z1: 57.2,
    height: 4.4,
    front: 'west',
    fasciaBg: '#1c3328',
    fasciaFg: '#f4e6c4',
    accent: '#c9a45a',
  },
  {
    id: 'k6_ponereclinic',
    y: 26,
    name: 'ポネレクリニック大阪',
    sub: 'PONERE CLINIC OSAKA',
    style: 'clinicWhite',
    x0: -202.5,
    x1: -193.0,
    z0: 91.4,
    z1: 97.4,
    height: 4.4,
    front: 'north',
    fasciaBg: '#f2f0ec',
    fasciaFg: '#2d3136',
    accent: '#98a6b0',
  },
  {
    id: 'k6_facilities',
    y: 26,
    name: '喫煙室 · 授乳室 · 化粧室',
    sub: 'SMOKING · NURSING · RESTROOMS',
    style: 'facilityPortal',
    x0: -193.0,
    x1: -179.9,
    z0: 91.4,
    z1: 97.4,
    height: 4.4,
    front: 'north',
    fasciaBg: '#1e2126',
    fasciaFg: '#ffffff',
    accent: '#d6dce2',
  },
] as const

// ----------------------------------------------------------------------------
// 3. Structured Hero Architectural Fixtures & Colliders (4F AxCROSS, 6F Sky Theater / Starbucks / GiGO)
// ----------------------------------------------------------------------------

export const kitteUpperFixtures: readonly KitteUpperFixtureSpec[] = [
  // ---- 4F: AxCROSS Preserved-Wing Digital Projection Wall & Atrium Columns ----
  {
    id: 'axCrossProjectionWall',
    y: 18,
    kind: 'axCrossWall',
    x0: -225.2,
    x1: -206.8,
    z0: 96.2,
    z1: 97.4,
    height: 3.85,
    front: 'north',
  },
  { id: 'col4NW', y: 18, kind: 'atriumColumn', x0: -234.43, x1: -233.57, z0: 54.77, z1: 55.63, height: 3.85 },
  { id: 'col4NE', y: 18, kind: 'atriumColumn', x0: -200.43, x1: -199.57, z0: 54.77, z1: 55.63, height: 3.85 },

  // ---- 5F: Clean Structural Columns (strictly clear of escalators & striped promenade) ----
  { id: 'col5NW', y: 22, kind: 'atriumColumn', x0: -234.43, x1: -233.57, z0: 54.77, z1: 55.63, height: 3.72 },
  { id: 'col5NE', y: 22, kind: 'atriumColumn', x0: -200.43, x1: -199.57, z0: 54.77, z1: 55.63, height: 3.72 },

  // ---- 6F: SkyシアターMBS Grand Curved Foyer (NW Wing) ----
  // Closed auditorium theater drum south of z = 86 (ticket doors 1-4 扉 on north face)
  {
    id: 'skyTheaterDrum',
    y: 26,
    kind: 'skyTheaterDrum',
    x0: -299.5,
    x1: -242.0,
    z0: 86.0,
    z1: 111.5,
    height: 5.7,
    front: 'north',
  },
  // Grand foyer portal piers framing the 20 m wide SkyシアターMBS entry
  {
    id: 'skyPortalNorth',
    y: 26,
    kind: 'skyTheaterPortalPier',
    x0: -242.6,
    x1: -241.6,
    z0: 51.4,
    z1: 59.5,
    height: 5.7,
    variant: 0,
  },
  {
    id: 'skyPortalSouth',
    y: 26,
    kind: 'skyTheaterPortalPier',
    x0: -242.6,
    x1: -241.6,
    z0: 79.5,
    z1: 86.0,
    height: 5.7,
    variant: 1,
  },
  // Sweeping decorative white curved grand staircase rising along NW glazing toward closed 7F balcony
  {
    id: 'skyGrandStair',
    y: 26,
    kind: 'skyTheaterStair',
    x0: -294.5,
    x1: -267.5,
    z0: 52.4,
    z1: 62.6,
    height: 5.2,
    front: 'east',
  },
  // Recessed white CAFE bar inside SE corner of Sky Theater foyer (staff stands behind counter!)
  {
    id: 'skyCafeBar',
    y: 26,
    kind: 'skyTheaterCafe',
    x0: -254.0,
    x1: -243.5,
    z0: 80.8,
    z1: 85.8,
    height: 3.6,
    front: 'north',
  },
  // 100-yen coin lockers & theater restroom return along west wall
  {
    id: 'skyLockers',
    y: 26,
    kind: 'skyTheaterLockers',
    x0: -299.4,
    x1: -295.4,
    z0: 72.0,
    z1: 85.6,
    height: 4.0,
    front: 'east',
  },
  // Circular yellow & white upholstered ottomans near glazing
  { id: 'skyOttoman1', y: 26, kind: 'skyTheaterOttoman', x0: -262.0, x1: -260.4, z0: 55.4, z1: 57.0, height: 0.52, variant: 0 },
  { id: 'skyOttoman2', y: 26, kind: 'skyTheaterOttoman', x0: -276.8, x1: -275.2, z0: 67.7, z1: 69.3, height: 0.52, variant: 1 },
  { id: 'skyOttoman3', y: 26, kind: 'skyTheaterOttoman', x0: -289.8, x1: -288.2, z0: 74.0, z1: 75.6, height: 0.52, variant: 2 },

  // ---- 6F: Open STARBUCKS (607) Island Bar & 3 Oval Light-Oak Communal Tables ----
  {
    id: 'starbucksIslandBar',
    y: 26,
    kind: 'starbucksCounter',
    x0: -224.2,
    x1: -212.2,
    z0: 56.2,
    z1: 60.8,
    height: 3.4,
    front: 'south',
  },
  { id: 'sbxOvalTable1', y: 26, kind: 'starbucksTable', x0: -224.2, x1: -221.4, z0: 63.3, z1: 64.5, height: 0.92, variant: 0 },
  { id: 'sbxOvalTable2', y: 26, kind: 'starbucksTable', x0: -219.6, x1: -216.8, z0: 63.3, z1: 64.5, height: 0.92, variant: 1 },
  { id: 'sbxOvalTable3', y: 26, kind: 'starbucksTable', x0: -215.0, x1: -212.2, z0: 63.3, z1: 64.5, height: 0.92, variant: 2 },

  // ---- 6F: Walk-In GiGO Arcade Café Osaka (605) Dual Portal Frontage & Interior ----
  // Matte-black dual frontage piers opening west onto concourse (North portal z=[60.2,68.8], South portal z=[73.4,83.0])
  { id: 'gigoPierNorth', y: 26, kind: 'gigoFrontPier', x0: -204.8, x1: -203.4, z0: 58.0, z1: 60.2, height: 5.6, variant: 0 },
  { id: 'gigoPierCenter', y: 26, kind: 'gigoFrontPier', x0: -204.8, x1: -203.4, z0: 68.8, z1: 73.4, height: 5.6, variant: 1 },
  { id: 'gigoPierSouth', y: 26, kind: 'gigoFrontPier', x0: -204.8, x1: -203.4, z0: 83.0, z1: 86.8, height: 5.6, variant: 2 },
  // Enclosing north & south walls of walk-in GiGO venue
  { id: 'gigoWallNorth', y: 26, kind: 'gigoWall', x0: -204.8, x1: -179.9, z0: 57.6, z1: 58.6, height: 5.6, front: 'south', variant: 0 },
  { id: 'gigoWallSouth', y: 26, kind: 'gigoWall', x0: -204.8, x1: -179.9, z0: 86.2, z1: 87.2, height: 5.6, front: 'north', variant: 1 },
  // North half: Warm Red-Brick Bar Counter (bartender strictly inside!) & 2 Bar Tables
  { id: 'gigoBarCounter', y: 26, kind: 'gigoBarCounter', x0: -198.5, x1: -187.5, z0: 60.2, z1: 62.6, height: 1.15, front: 'south' },
  { id: 'gigoBarTable1', y: 26, kind: 'gigoBarTable', x0: -197.5, x1: -195.5, z0: 65.8, z1: 67.2, height: 0.82, variant: 0 },
  { id: 'gigoBarTable2', y: 26, kind: 'gigoBarTable', x0: -191.5, x1: -189.5, z0: 65.8, z1: 67.2, height: 0.82, variant: 1 },
  // South half: Electric Blue/Cyan UFO Catcher Crane Bank & East PONG / Darts / Pinball Showcase
  { id: 'gigoCraneBank', y: 26, kind: 'gigoCraneBank', x0: -200.4, x1: -195.2, z0: 75.8, z1: 79.8, height: 2.05, front: 'west' },
  { id: 'gigoArcadeWall', y: 26, kind: 'gigoArcadeWall', x0: -187.0, x1: -180.4, z0: 74.0, z1: 84.8, height: 2.25, front: 'west' },
] as const

// Register every shop & architectural fixture collider into kitteUpperPlan
for (const s of kitteUpperShops) {
  at.block(s.y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}
for (const f of kitteUpperFixtures) {
  at.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// ----------------------------------------------------------------------------
// 4. 6 Curated Upper-Floor Destination Pins (Unique IDs, Trilingual, 0 CJK in en)
// ----------------------------------------------------------------------------

at.pin(
  KITTE_4F_Y,
  -258.0,
  72.2,
  'kitte4fDining',
  'mall',
  'KITTE 大阪 4F 餐饮美食街',
  'KITTE Osaka 4F Dining Ring',
  'KITTE大阪 4F レストランフロア',
  '环绕四层挑空中庭的 4F 美食回廊，云集串炸达摩、鳗鱼川原、法式关东煮赤白、御好烧由加利、日本桥三代目泰明轩与和咖啡 Tsumugi 等大阪与全国人气名店。',
  'Fourth-floor dining ring wrapping the Grand Atrium with Kushikatsu Daruma, Unagi Kawahara, Brasserie Kohaku, Okonomiyaki Yukari, Taimeiken, and Wa Cafe Tsumugi.',
)

at.pin(
  KITTE_4F_Y,
  -216.0,
  88.5,
  'kitteAxCross4f',
  'view',
  'KITTE 大阪 4F AxCROSS 历史保存展廊',
  'KITTE Osaka 4F AxCROSS Gallery',
  'KITTE大阪 4F AxCROSS（旧大阪中央郵便局保存空間）',
  '坐落于 1939 年旧大阪中央邮局保存体正上方的 4F 开放艺术展廊，北侧玻璃护栏俯瞰 1F–4F 四层中庭，南墙铺设 18 米宽蓝色数字水波光影投影。',
  'Fourth-floor open heritage gallery atop the preserved 1939 Osaka Central Post Office, pairing a frameless glass overlook above the four-story Grand Atrium with an 18-meter blue digital projection wall.',
)

at.pin(
  KITTE_5F_Y,
  -218.0,
  82.2,
  'kitte5fFineDining',
  'mall',
  'KITTE 大阪 5F 精品会席与名店餐饮',
  'KITTE Osaka 5F Fine Dining',
  'KITTE大阪 5F プレミアムダイニング',
  '凌跨于四层中庭顶板之上的 5F 精品餐饮层。暗炭褐顶棚与暖金灯槽映衬三色条纹石材主道，汇聚寿喜烧塚田、东宝 DON BAO、加贺屋与本杰明牛排馆等高端餐厅。',
  'Fifth-floor fine dining gallery spanning directly over the four-story atrium under charcoal coffers and warm gold coves, home to Sukiyaki Tsukada, Don Bao, Kagaya, and Benjamin Steak House.',
)

at.pin(
  KITTE_6F_Y,
  -260.0,
  70.5,
  'kitteSkyTheaterMbs',
  'view',
  'Sky シアター MBS（6F 剧场门厅）',
  'Sky Theater MBS (6F Foyer)',
  'SkyシアターMBS（6F 1階ロビー）',
  '拥有 1,289 席的 6F 剧场双层挑高全景门厅。草坪绿地毯、沿西北落地幕墙盘升的纯白弧形大楼梯与交织环状白光吊灯构筑通透空间，观众入口止于 1–4 号检票扉。',
  'Double-height panoramic foyer for the 1,289-seat Sky Theater MBS on 6F, featuring lawn-green carpet, a sculptural curved white staircase along full-height glazing, intertwined LED ring chandeliers, and closed auditorium portals.',
)

at.pin(
  KITTE_6F_Y,
  -207.2,
  76.5,
  'kitteGigo6f',
  'mall',
  'GiGO Arcade Café Osaka（KITTE 6F）',
  'GiGO Arcade Cafe Osaka (KITTE 6F)',
  'GiGO Arcade Café Osaka（KITTE大阪 6F）',
  'KITTE 大阪 6F 东翼步入式电玩餐吧，双口哑光黑门头配黄底线灯箱：北侧为暖光红砖串灯酒吧餐区，南侧为电光蓝霓虹娃娃机、PONG 桌台与飞镖弹珠游艺区。',
  'Walk-in arcade bar and cafe on the 6F east wing framed by dual matte-black portals with yellow-underlined signage, combining a warm red-brick string-lit bar with neon crane machines, PONG tables, darts, and pinball.',
)

at.pin(
  KITTE_6F_Y,
  -218.0,
  68.8,
  'kitteStarbucks6f',
  'mall',
  '星巴克 KITTE 大阪 6F 店',
  'Starbucks KITTE Osaka 6F',
  'スターバックス コーヒー KITTE大阪6階店',
  '位于 6F 中央明亮通廊的开放式星巴克，标志性橄榄绿悬挑门楣下设蜂蜜橡木弧形中岛咖啡吧与三张椭圆浅木共享长桌，紧邻 5F–6F 扶梯口与剧场门厅。',
  'Open concourse Starbucks on 6F beneath a cantilevered olive-green fascia, pairing a curved honey-oak island coffee bar with three oval timber communal tables beside the 5F-6F escalator and theater entry.',
)

// ----------------------------------------------------------------------------
// 5. Pedestrian Crowd Lanes (Strictly Clear of All Shops, Wells & Lifts!)
// ----------------------------------------------------------------------------

// 4F Lanes
at.lane(KITTE_4F_Y, -288.0, 54.8, -195.0, 54.8, 8) // North window & atrium gallery
at.lane(KITTE_4F_Y, -288.0, 72.2, -240.0, 72.2, 10) // Hero 4F dining corridor (Kawahara / Daruma)
at.lane(KITTE_4F_Y, -288.0, 91.0, -231.0, 91.0, 7) // SW dining promenade -> Lift & AxCROSS
at.lane(KITTE_4F_Y, -225.0, 88.5, -205.0, 88.5, 6) // 4F AxCROSS digital gallery promenade
at.lane(KITTE_4F_Y, -230.0, 100.5, -206.0, 100.5, 5) // South lift corridor -> Kyukoku
at.lane(KITTE_4F_Y, -195.4, 58.0, -195.4, 95.5, 6) // East atrium corridor (east of 4F->5F escalator)

// 5F Lanes
at.lane(KITTE_5F_Y, -286.0, 60.8, -195.5, 60.8, 8) // North fine-dining promenade
at.lane(KITTE_5F_Y, -286.0, 82.2, -195.5, 82.2, 10) // Hero 5F 3-tone striped stone promenade
at.lane(KITTE_5F_Y, -238.5, 60.8, -238.5, 96.5, 6) // West promenade west of 5F->6F escalator
at.lane(KITTE_5F_Y, -229.0, 60.8, -229.0, 100.0, 6) // Central promenade east of 5F->6F -> Lift
at.lane(KITTE_5F_Y, -204.5, 60.8, -204.5, 96.0, 6) // East-central gallery west of 4F->5F well
at.lane(KITTE_5F_Y, -230.0, 99.5, -206.0, 99.5, 5) // South lift corridor -> Awamushi

// 6F Lanes
at.lane(KITTE_6F_Y, -288.0, 70.5, -242.0, 70.5, 8) // SkyシアターMBS curved foyer sweep
at.lane(KITTE_6F_Y, -239.0, 60.0, -239.0, 83.0, 6) // Sky Theater forecourt west of 5F->6F well
at.lane(KITTE_6F_Y, -230.0, 79.0, -206.5, 79.0, 8) // Central concourse (5F->6F -> GiGO)
at.lane(KITTE_6F_Y, -228.5, 68.5, -206.5, 68.5, 7) // Starbucks open concourse promenade
at.lane(KITTE_6F_Y, -230.0, 99.5, -206.0, 99.5, 5) // 6F lift lobby -> Ashiya Cafe & Clinics
at.lane(KITTE_6F_Y, -202.0, 64.5, -184.0, 64.5, 4) // Walk-in GiGO north red-brick bar aisle
at.lane(KITTE_6F_Y, -193.2, 64.5, -193.2, 83.5, 4) // Walk-in GiGO bar-to-arcade interior aisle

// ----------------------------------------------------------------------------
// 6. Behind-Counter Staff (Strictly Inside Colliders) & 10 Walkable Meeting Points
// ----------------------------------------------------------------------------

export const kitteUpperStaff: readonly KitteUpperStaffSpec[] = [
  // 4F Dining Staff (inside Daruma, Kawahara & Kohaku footprints)
  { x: -260.0, y: KITTE_4F_Y, z: 77.8, yaw: pi, role: 'food' },
  { x: -260.0, y: KITTE_4F_Y, z: 66.8, yaw: 0, role: 'food' },
  { x: -248.0, y: KITTE_4F_Y, z: 77.8, yaw: pi, role: 'food' },
  // 5F Fine Dining Staff (inside Tsukada, DON BAO & Kagaya footprints)
  { x: -218.0, y: KITTE_5F_Y, z: 88.2, yaw: pi, role: 'food' },
  { x: -221.0, y: KITTE_5F_Y, z: 76.2, yaw: 0, role: 'food' },
  { x: -211.5, y: KITTE_5F_Y, z: 76.2, yaw: 0, role: 'food' },
  // 6F Staff (2 Starbucks baristas, Sky Theater CAFE bar staff, GiGO bartender & arcade attendant)
  { x: -220.4, y: KITTE_6F_Y, z: 58.6, yaw: 0, role: 'food' },
  { x: -215.6, y: KITTE_6F_Y, z: 58.6, yaw: 0, role: 'food' },
  { x: -248.8, y: KITTE_6F_Y, z: 82.8, yaw: pi, role: 'food' },
  { x: -193.0, y: KITTE_6F_Y, z: 61.4, yaw: 0, role: 'food' },
  { x: -197.8, y: KITTE_6F_Y, z: 77.8, yaw: -halfPi, role: 'retail' },
] as const

export const kitteUpperMeetingPoints: readonly Spawn[] = [
  // 4F (3 spots)
  { x: -258.0, y: KITTE_4F_Y, z: 72.2, yaw: halfPi }, // 4F Hero Dining Corridor (Kawahara / Daruma)
  { x: -216.0, y: KITTE_4F_Y, z: 88.5, yaw: 0 }, // 4F AxCROSS digital gallery facing blue projection wall
  { x: -216.0, y: KITTE_4F_Y, z: 55.2, yaw: 0 }, // 4F North Atrium overlook
  // 5F (3 spots)
  { x: -218.0, y: KITTE_5F_Y, z: 82.2, yaw: -halfPi }, // 5F Fine Dining striped stone promenade
  { x: -252.0, y: KITTE_5F_Y, z: 60.8, yaw: pi }, // 5F North Steakhouse & Bakuroichidai promenade
  { x: -229.0, y: KITTE_5F_Y, z: 71.0, yaw: halfPi }, // 5F Central gallery between 5F->6F & DON BAO
  // 6F (4 spots)
  { x: -260.0, y: KITTE_6F_Y, z: 70.5, yaw: -1.1 }, // 6F SkyシアターMBS curved foyer
  { x: -218.0, y: KITTE_6F_Y, z: 68.8, yaw: pi }, // 6F STARBUCKS open concourse
  { x: -207.2, y: KITTE_6F_Y, z: 76.5, yaw: halfPi }, // 6F GiGO Arcade Cafe dual portal forecourt
  { x: -229.8, y: KITTE_6F_Y, z: 99.5, yaw: -halfPi }, // 6F kitteLift bronze lobby forecourt
] as const

// ----------------------------------------------------------------------------
// 7. Camera Ceilings (3F–6F) & 8 Curated 4K Survey Spots (for @u2-integrator)
// ----------------------------------------------------------------------------

export const kitteUpperCameraCeilings: readonly KitteUpperCameraCeiling[] = [
  {
    id: 'kitte3fPerimeterCeiling',
    y: KITTE_3F_Y,
    clear: 5.35,
    top: 18.0,
    outline: KITTE_UPPER_OUTLINE,
    holes: [KITTE_ATRIUM_VOID],
    ramps: kitte3fEscalatorRamps,
  },
  {
    id: 'kitte4fRingCeiling',
    y: KITTE_4F_Y,
    clear: 3.55,
    top: 22.0,
    outline: KITTE_UPPER_OUTLINE,
    holes: [KITTE_ATRIUM_VOID],
    ramps: kitte4fEscalatorRamps,
  },
  {
    id: 'kitte5fFullCeiling',
    y: KITTE_5F_Y,
    clear: 3.55,
    top: 26.0,
    outline: KITTE_UPPER_OUTLINE,
    holes: [],
    ramps: kitte5fEscalatorRamps,
  },
  {
    id: 'kitte6fFullCeiling',
    y: KITTE_6F_Y,
    clear: 5.45,
    top: 32.0,
    outline: KITTE_UPPER_OUTLINE,
    holes: [],
    ramps: [],
  },
] as const

export const kitteUpperSurveySpots: readonly SurveySpot[] = [
  // 8 curated 4K Phase 2 upper-floor & 2F canopy inspection spots
  ['kitte-4f-atrium-axcross', -229.0, 18, 83.0, -210.0, 88.0, -0.02, 3.0],
  ['kitte-4f-dining-corridor', -268.0, 18, 72.6, -250.0, 71.8, -0.02, 3.0],
  ['kitte-5f-fine-dining', -207.5, 22, 82.4, -232.0, 77.5, -0.02, 3.2],
  ['kitte-6f-sky-theater-foyer', -246.0, 26, 63.5, -278.0, 76.5, -0.06, 3.2],
  ['kitte-6f-gigo-arcade-cafe', -213.5, 26, 68.5, -195.0, 74.5, -0.02, 3.2],
  ['kitte-6f-starbucks-concourse', -226.0, 26, 68.5, -214.5, 59.5, -0.02, 3.0],
  ['kitte-6f-lift-lobby', -227.5, 26, 98.4, -233.1, 99.5, -0.03, 3.2],
  ['kitte-2f-red-canopy', -243.5, 6, 76.5, -268.0, 76.5, -0.14, 3.2],
] as const

// Canonical aliases matching OSC / INOGATE layout conventions
export const kitteUpperAreas: readonly Area[] = kitteUpperPlan.areas
export const kitteUpperObstacles: readonly Rect[] = kitteUpperPlan.fixtures
export const kitteUpperRamps: readonly Ramp[] = kitteUpperPlan.ramps
export const kitteUpperLanes: readonly Lane[] = kitteUpperPlan.lanes
export const kitteUpperPlaces: readonly Place[] = kitteUpperPlan.pins
