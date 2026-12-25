import type { Place, Point, Ramp, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { subtractRects, type Bounds2D, type LucuaEastFaceDir } from './lucuaEastMidLayout.ts'

// ============================================================================
// Phase 2 — LUCUA East Wing 7F–9F Interiors & Twin Escalator Stacks (6F->10F)
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports).
//
// Verified 2026-12-15 reality (official LUCUA East 7F–9F floor maps & photos):
//   - Hollow L-shaped interior envelope aligned to #261:
//       NW Lobe:   x ∈ [20.2, 40.6], z ∈ [-103.2, -52.2]
//       Main East: x ∈ [40.6, 115.8], z ∈ [-82.6, -52.2]
//   - Floor elevations & strict ceiling clearances (<= y_above - 0.22 m):
//       7F (y=26.0): ceiling underside 29.22, top 29.28, wallH 3.18
//       8F (y=29.5): ceiling underside 32.72, top 32.78, wallH 3.18
//       9F (y=33.0): ceiling underside 38.62, top 38.70, wallH 5.56 (6.0 m loft!)
//   - Twin paired escalator stacks (6F->7F->8F->9F->10F):
//       6F->9F along z = -71.41 (w = 1.66); 9F->10F shifted south to z = -65.85
//       (w = 1.62) to clear 10F North Dining Row cleanly.
//   - 7F joins 7F Atrium bridge & atriumLift7 lobby at x=20.2, z∈[-76.0,-65.43],
//     keeping ray [10,27.22,-68.16]->[29,27.22,-68.16] 100% open.
//   - 8F & 9F have NO cross-wing bridge (glazed Atrium overlook only).
//   - lucuaEastAtrium lift shaft/apron & carillonLift East mouth 100% clear on 7F–9F.
// ============================================================================

export type LucuaEastUpperFloorY = 26 | 29.5 | 33

export type LucuaEastUpperEscalatorSpec = {
  readonly id:
    | 'west6to7'
    | 'east6to7'
    | 'west7to8'
    | 'east7to8'
    | 'west8to9'
    | 'east8to9'
    | 'west9to10'
    | 'east9to10'
  readonly bank: 'west' | 'east'
  readonly fromY: 22 | 26 | 29.5 | 33
  readonly toY: 26 | 29.5 | 33 | 39
  readonly fromFloor: '6F' | '7F' | '8F' | '9F'
  readonly toFloor: '7F' | '8F' | '9F' | '10F'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly rise: number
}

export type LucuaEastUpperShopTheme =
  | 'urbanResearch'
  | 'wiredCafe'
  | 'wash'
  | 'muji2024'
  | 'donguri'
  | 'kikiBakery'
  | 'moomin'
  | 'threeCoins'
  | 'francfranc'
  | 'babyRoom'
  | 'loft9f'
  | 'lucuaHall'
  | 'baseyard'
  | 'starbucks9f'
  | 'infoDesk9f'
  | 'boutiqueDark'
  | 'boutiqueWarm'
  | 'boutiqueIvory'
  | 'boutiqueStreet'
  | 'boutiquePastel'
  | 'boutiqueSport'
  | 'boutiqueClinical'

export type LucuaEastUpperShopSpec = {
  readonly id: string
  readonly y: LucuaEastUpperFloorY
  readonly name: string
  readonly jp: string
  readonly sub: string
  readonly theme: LucuaEastUpperShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: LucuaEastFaceDir
  readonly secondaryFront?: LucuaEastFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  readonly island?: boolean
  readonly walkIn?: boolean
}

export type LucuaEastUpperFixtureKind =
  | 'urMossPillar'
  | 'urConcretePlinth'
  | 'wiredPillar'
  | 'wiredBanquette'
  | 'wiredWindowBar'
  | 'wiredLoungeTable'
  | 'wiredCafeTable'
  | 'threeCoinsTable'
  | 'moominCabinet'
  | 'mujiApparelIsland'
  | 'mujiDisplayTable'
  | 'donguriTotoroMound'
  | 'donguriTreePillar'
  | 'donguriBirchTable'
  | 'donguriBirchShelf'
  | 'francfrancTable'
  | 'hallPortalJamb'
  | 'hallPillar'
  | 'hallArtEasel'
  | 'baseyardCounter'
  | 'baseyardCrateTable'
  | 'baseyardRack'
  | 'loftPortalJamb'
  | 'loftGondola'
  | 'sbuxTable'
  | 'infoCounter'
  | 'column'
  | 'perimeterWall'

export type LucuaEastUpperFixtureSpec = {
  readonly id: string
  readonly y: LucuaEastUpperFloorY
  readonly kind: LucuaEastUpperFixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly solid?: boolean
}

export type LucuaEastUpperCameraCeiling = {
  readonly id: string
  readonly y: LucuaEastUpperFloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type LucuaEastUpperStaffSpec = Spawn & { readonly role: 'food' | 'retail' }

// ----------------------------------------------------------------------------
// 1. Floor Elevations, Ceiling Heights, Envelopes & Lift Clearances (#261)
// ----------------------------------------------------------------------------

export const LUCUA_EAST_6F_Y = 22
export const LUCUA_EAST_7F_Y = 26
export const LUCUA_EAST_8F_Y = 29.5
export const LUCUA_EAST_9F_Y = 33
export const LUCUA_EAST_10F_Y = 39

export const LUCUA_EAST_UPPER_CEIL_Y: Record<LucuaEastUpperFloorY, number> = {
  26: 29.22, // 8F at 29.50 (auto-soffit 29.34) -> 0.28 m plenum
  29.5: 32.72, // 9F at 33.00 (auto-soffit 32.84) -> 0.28 m plenum
  33: 38.62, // 10F at 39.00 (auto-soffit 38.84) -> 6.0 m loft!
}

export const LUCUA_EAST_UPPER_CEIL_TOP: Record<LucuaEastUpperFloorY, number> = {
  26: 29.28,
  29.5: 32.78,
  33: 38.7,
}

export const LUCUA_EAST_UPPER_ATRIUM_SHAFT: Bounds2D = { x0: 24.7, x1: 27.7, z0: -85.0, z1: -82.1 }
export const LUCUA_EAST_UPPER_ATRIUM_APRON: Bounds2D = { x0: 21.7, x1: 24.7, z0: -85.4, z1: -81.7 }
export const LUCUA_EAST_UPPER_CARILLON_CLEAR: Bounds2D = { x0: 112.0, x1: 115.8, z0: -75.7, z1: -71.5 }

const L_ENVELOPE: readonly Bounds2D[] = [
  { x0: 20.2, x1: 40.6, z0: -103.2, z1: -52.2 },
  { x0: 40.6, x1: 115.8, z0: -82.6, z1: -52.2 },
] as const

export const LUCUA_EAST_UPPER_ENVELOPES: Record<LucuaEastUpperFloorY, readonly Bounds2D[]> = {
  26: L_ENVELOPE,
  29.5: L_ENVELOPE,
  33: L_ENVELOPE,
}

// Seamless 7F threshold slab joining 7F Atrium bridge & atriumLift7 lobby (x=20.2, z∈[-76.0,-65.43])
export const LUCUA_EAST_7F_BRIDGE_THRESHOLD: Bounds2D = {
  x0: 19.8,
  x1: 20.3,
  z0: -76.0,
  z1: -65.43,
}

// ----------------------------------------------------------------------------
// 2. Twin Paired Escalator Stacks (6F->7F->8F->9F->10F, exact #261 coords)
// ----------------------------------------------------------------------------

export const UPPER_ESC_Z_6_TO_9 = -71.41
export const UPPER_ESC_Z_9_TO_10 = -65.85

export const lucuaEastUpperEscalators: readonly LucuaEastUpperEscalatorSpec[] = [
  // West Stack
  {
    id: 'west6to7',
    bank: 'west',
    fromY: 22,
    toY: 26,
    fromFloor: '6F',
    toFloor: '7F',
    from: [47.2, UPPER_ESC_Z_6_TO_9],
    to: [55.2, UPPER_ESC_Z_6_TO_9],
    w: 1.66,
    rise: 4,
  },
  {
    id: 'west7to8',
    bank: 'west',
    fromY: 26,
    toY: 29.5,
    fromFloor: '7F',
    toFloor: '8F',
    from: [43.6, UPPER_ESC_Z_6_TO_9],
    to: [36.6, UPPER_ESC_Z_6_TO_9],
    w: 1.66,
    rise: 3.5,
  },
  {
    id: 'west8to9',
    bank: 'west',
    fromY: 29.5,
    toY: 33,
    fromFloor: '8F',
    toFloor: '9F',
    from: [47.2, UPPER_ESC_Z_6_TO_9],
    to: [54.2, UPPER_ESC_Z_6_TO_9],
    w: 1.66,
    rise: 3.5,
  },
  {
    id: 'west9to10',
    bank: 'west',
    fromY: 33,
    toY: 39,
    fromFloor: '9F',
    toFloor: '10F',
    from: [43.0, UPPER_ESC_Z_9_TO_10],
    to: [55.0, UPPER_ESC_Z_9_TO_10],
    w: 1.62,
    rise: 6,
  },
  // East Stack
  {
    id: 'east6to7',
    bank: 'east',
    fromY: 22,
    toY: 26,
    fromFloor: '6F',
    toFloor: '7F',
    from: [92.8, UPPER_ESC_Z_6_TO_9],
    to: [100.8, UPPER_ESC_Z_6_TO_9],
    w: 1.66,
    rise: 4,
  },
  {
    id: 'east7to8',
    bank: 'east',
    fromY: 26,
    toY: 29.5,
    fromFloor: '7F',
    toFloor: '8F',
    from: [89.2, UPPER_ESC_Z_6_TO_9],
    to: [82.2, UPPER_ESC_Z_6_TO_9],
    w: 1.66,
    rise: 3.5,
  },
  {
    id: 'east8to9',
    bank: 'east',
    fromY: 29.5,
    toY: 33,
    fromFloor: '8F',
    toFloor: '9F',
    from: [92.8, UPPER_ESC_Z_6_TO_9],
    to: [99.8, UPPER_ESC_Z_6_TO_9],
    w: 1.66,
    rise: 3.5,
  },
  {
    id: 'east9to10',
    bank: 'east',
    fromY: 33,
    toY: 39,
    fromFloor: '9F',
    toFloor: '10F',
    from: [80.0, UPPER_ESC_Z_9_TO_10],
    to: [92.0, UPPER_ESC_Z_9_TO_10],
    w: 1.62,
    rise: 6,
  },
] as const

export function upperEscalatorWellBox(e: LucuaEastUpperEscalatorSpec, pad = 0): Bounds2D {
  return {
    x0: Math.min(e.from[0], e.to[0]) - pad,
    x1: Math.max(e.from[0], e.to[0]) + pad,
    z0: Math.min(e.from[1], e.to[1]) - e.w - pad,
    z1: Math.max(e.from[1], e.to[1]) + e.w + pad,
  }
}

export const lucuaEastUpperPlan = floorplan()
const g = lucuaEastUpperPlan.at()
const pi = Math.PI
const halfPi = pi / 2

for (const e of lucuaEastUpperEscalators) {
  g.stairs(e.fromY, e.from[0], e.from[1], e.to[0], e.to[1], e.w, 'pair', e.rise)
}
export const lucuaEastUpperRamps: readonly Ramp[] = lucuaEastUpperPlan.ramps
export const lucuaEastUpper6fRamps: readonly Ramp[] = lucuaEastUpperRamps.filter((r) => r.from.y === 22)

// Cleanly split walkable 'gallery' floor slabs for 7F, 8F, 9F (zero slabs crossing arriving escalator wells)
export const lucuaEastUpperFloorSlabs: Record<LucuaEastUpperFloorY, readonly Bounds2D[]> = {
  26: subtractRects(
    LUCUA_EAST_UPPER_ENVELOPES[26],
    lucuaEastUpperEscalators.filter((e) => e.toY === 26).map((e) => upperEscalatorWellBox(e, 0)),
  ),
  29.5: subtractRects(
    LUCUA_EAST_UPPER_ENVELOPES[29.5],
    lucuaEastUpperEscalators.filter((e) => e.toY === 29.5).map((e) => upperEscalatorWellBox(e, 0)),
  ),
  33: subtractRects(
    LUCUA_EAST_UPPER_ENVELOPES[33],
    lucuaEastUpperEscalators.filter((e) => e.toY === 33).map((e) => upperEscalatorWellBox(e, 0)),
  ),
}

// Ceiling holes per floor (ascending escalator wells + lucuaEastAtrium shaft cavity)
export const lucuaEastUpperCeilHoles: Record<LucuaEastUpperFloorY, readonly Bounds2D[]> = {
  26: [
    ...lucuaEastUpperEscalators.filter((e) => e.fromY === 26).map((e) => upperEscalatorWellBox(e, 0.04)),
    LUCUA_EAST_UPPER_ATRIUM_SHAFT,
  ],
  29.5: [
    ...lucuaEastUpperEscalators.filter((e) => e.fromY === 29.5).map((e) => upperEscalatorWellBox(e, 0.04)),
    LUCUA_EAST_UPPER_ATRIUM_SHAFT,
  ],
  33: [
    ...lucuaEastUpperEscalators.filter((e) => e.fromY === 33).map((e) => upperEscalatorWellBox(e, 0.04)),
    LUCUA_EAST_UPPER_ATRIUM_SHAFT,
  ],
}

for (const y of [26, 29.5, 33] as const) {
  for (const r of lucuaEastUpperFloorSlabs[y]) {
    g.floor(y, r.x0, r.z0, r.x1, r.z1, 'gallery')
  }
}
g.floor(
  26,
  LUCUA_EAST_7F_BRIDGE_THRESHOLD.x0,
  LUCUA_EAST_7F_BRIDGE_THRESHOLD.z0,
  LUCUA_EAST_7F_BRIDGE_THRESHOLD.x1,
  LUCUA_EAST_7F_BRIDGE_THRESHOLD.z1,
  'gallery',
)

// ----------------------------------------------------------------------------
// 3. Verified 2026-12-15 Retail Store Volumes (7F, 8F, 9F)
//    - All outer backs inset >= 0.16 m from perimeter skins.
//    - 7F keeps ray [10,27.22,-68.16]->[29,27.22,-68.16] & bridge mouth open.
//    - 7F FREAK'S STORE MEN'S stays >= 2.2 m clear west of west7to8 (x0=36.6).
//    - All 3 floors keep lucuaEastAtrium & carillonLift aprons 100% clear.
// ----------------------------------------------------------------------------

export const lucuaEastUpperShops: readonly LucuaEastUpperShopSpec[] = [
  // ============================ 7F (y = 26, H = 3.18) ============================
  // NW Lobe — URBAN RESEARCH Store (walk-in court x∈[23.8,37.0], z∈[-95.2,-86.6])
  {
    id: '7f-ur-back',
    y: 26,
    name: 'URBAN RESEARCH Store',
    jp: 'アーバンリサーチ ストア',
    sub: 'MEN · WOMEN · LIFESTYLE',
    theme: 'urbanResearch',
    x0: 20.4,
    x1: 40.4,
    z0: -103.0,
    z1: -95.2,
    height: 3.18,
    front: 'south',
    fasciaBg: '#3e3d3a',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2cec6',
    accent: '#4a7a32',
    walkIn: true,
  },
  {
    id: '7f-ur-west',
    y: 26,
    name: 'URBAN RESEARCH WOMEN',
    jp: 'アーバンリサーチ ウィメンズ',
    sub: 'CONTEMPORARY WARDROBE',
    theme: 'urbanResearch',
    x0: 20.4,
    x1: 23.8,
    z0: -95.2,
    z1: -87.4,
    height: 3.18,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#3e3d3a',
    fasciaFg: '#ffffff',
    accent: '#4a7a32',
  },
  {
    id: '7f-ur-east',
    y: 26,
    name: 'URBAN RESEARCH MEN',
    jp: 'アーバンリサーチ メンズ',
    sub: 'SELECT · GOODS',
    theme: 'urbanResearch',
    x0: 37.0,
    x1: 40.4,
    z0: -95.2,
    z1: -87.4,
    height: 3.18,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#3e3d3a',
    fasciaFg: '#ffffff',
    accent: '#4a7a32',
  },
  // 7F West-North of bridge — FREAK'S STORE MEN'S (exact floor_7f_lucua_east_ja.webp position,
  // clears lucuaEastAtrium apron z1=-81.7 by 1.7 m, atriumLift7 z0=-76.0, and west7to8 x0=36.6 by 9.4 m!)
  {
    id: '7f-freaks-store',
    y: 26,
    name: "FREAK'S STORE MEN'S",
    jp: 'フリークス ストア メンズ',
    sub: 'AMERICAN CASUAL & OUTDOOR',
    theme: 'boutiqueWarm',
    x0: 20.4,
    x1: 27.2,
    z0: -80.0,
    z1: -76.2,
    height: 3.18,
    front: 'south',
    secondaryFront: 'east',
    fasciaBg: '#272420',
    fasciaFg: '#faf6ec',
    fasciaSub: '#d6bc90',
    accent: '#c59768',
  },
  // 7F North Row (z ∈ [-82.4, -76.6], starting cleanly at x0=31.0 east of NW promenade!)
  {
    id: '7f-poker-face',
    y: 26,
    name: 'POKER FACE',
    jp: 'ポーカーフェイス',
    sub: 'OPTICAL SELECT SHOP',
    theme: 'boutiqueDark',
    x0: 31.0,
    x1: 43.2,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#202124',
    fasciaFg: '#f6f5f0',
    fasciaSub: '#b8b2a6',
  },
  {
    id: '7f-wash',
    y: 26,
    name: 'WASH',
    jp: 'ウォッシュ',
    sub: 'SHOES & LEATHER SELECT',
    theme: 'wash',
    x0: 43.4,
    x1: 54.6,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#202c46',
    fasciaFg: '#ffffff',
    fasciaSub: '#d4dce8',
  },
  {
    id: '7f-adam-et-rope-homme',
    y: 26,
    name: 'ADAM ET ROPÉ HOMME',
    jp: 'アダム エ ロペ オム',
    sub: 'CONTEMPORARY MENSWEAR',
    theme: 'boutiqueIvory',
    x0: 54.8,
    x1: 65.8,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#ece7de',
    fasciaFg: '#1f2022',
    fasciaSub: '#6a6359',
  },
  {
    id: '7f-lhp-luis',
    y: 26,
    name: "LHP · Lui's",
    jp: 'エルエイチピー・ルイス',
    sub: 'MODE & URBAN STREET',
    theme: 'boutiqueStreet',
    x0: 66.0,
    x1: 81.4,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#1c1d20',
    fasciaFg: '#f5f4f0',
    fasciaSub: '#a6acb4',
    accent: '#c8a464',
  },
  {
    id: '7f-huf-masterpiece',
    y: 26,
    name: 'HUF · master-piece',
    jp: 'ハフ・マスターピース',
    sub: 'SKATE STREET & JAPAN BAGS',
    theme: 'boutiqueDark',
    x0: 81.6,
    x1: 95.8,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#252629',
    fasciaFg: '#f8f5ee',
    fasciaSub: '#c5a26d',
    accent: '#4a7a5c',
  },
  {
    id: '7f-salomon',
    y: 26,
    name: 'SALOMON STORE',
    jp: 'サロモン ストア',
    sub: 'SPORTSTYLE · TRAIL · OUTDOOR',
    theme: 'boutiqueSport',
    x0: 96.0,
    x1: 109.2,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#181a1d',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2d8e0',
    accent: '#e0422a',
  },
  // 7F Central Islands (clear of west6to7 x1=55.2 and east7to8 x0=82.2)
  {
    id: '7f-anbys',
    y: 26,
    name: 'UNBY GENERAL GOODS',
    jp: 'アンバイ ジェネラルグッズストア',
    sub: 'BAGS & GENERAL GOODS',
    theme: 'boutiqueWarm',
    x0: 59.0,
    x1: 68.2,
    z0: -72.7,
    z1: -70.1,
    height: 2.96,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#36302a',
    fasciaFg: '#f5eee2',
    accent: '#c59768',
    island: true,
  },
  {
    id: '7f-garni-junks',
    y: 26,
    name: "GARNI · JUNK'S",
    jp: 'ガルニ・ジャンクス',
    sub: 'SILVER JEWELRY & WATCHES',
    theme: 'boutiqueDark',
    x0: 70.2,
    x1: 79.4,
    z0: -72.7,
    z1: -70.1,
    height: 2.96,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#222428',
    fasciaFg: '#f4f2ec',
    accent: '#9f815c',
    island: true,
  },
  // 7F SW Walk-In Hero Cafe — WIRED CAFE (open seating x∈[20.4,33.6], z∈[-64.2,-52.5], 3.94 m south of -68.16 ray!)
  {
    id: '7f-wired-counter',
    y: 26,
    name: 'WIRED CAFE',
    jp: 'ワイアードカフェ',
    sub: 'COFFEE · FOOD · LOUNGE',
    theme: 'wiredCafe',
    x0: 33.6,
    x1: 37.6,
    z0: -63.4,
    z1: -55.2,
    height: 3.18,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#2e2d2b',
    fasciaFg: '#f8ebd2',
    fasciaSub: '#d8b468',
    accent: '#d8a836',
    walkIn: true,
  },
  // 7F South Row (z ∈ [-63.2, -52.5], facing North)
  {
    id: '7f-lee',
    y: 26,
    name: 'Lee',
    jp: 'リー',
    sub: 'HERITAGE DENIM & WORKWEAR',
    theme: 'boutiqueWarm',
    x0: 38.0,
    x1: 47.4,
    z0: -63.2,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#233046',
    fasciaFg: '#f8f2e4',
    fasciaSub: '#d4a65e',
    accent: '#c89242',
  },
  {
    id: '7f-fred-perry',
    y: 26,
    name: 'FRED PERRY',
    jp: 'フレッドペリー',
    sub: 'BRITISH SUBCULTURE & HERITAGE',
    theme: 'boutiqueDark',
    x0: 47.6,
    x1: 59.6,
    z0: -63.2,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#1b1d1e',
    fasciaFg: '#f5ebd4',
    fasciaSub: '#c9a664',
    accent: '#c9a664',
  },
  {
    id: '7f-hare',
    y: 26,
    name: 'HARE',
    jp: 'ハレ',
    sub: 'TOKYO MODERN MODE',
    theme: 'boutiqueStreet',
    x0: 59.8,
    x1: 75.8,
    z0: -63.2,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#26272a',
    fasciaFg: '#ffffff',
    fasciaSub: '#aeb2b8',
  },
  {
    id: '7f-maison-special',
    y: 26,
    name: "MAISON SPECIAL MEN'S",
    jp: 'メゾンスペシャル メンズ',
    sub: 'CRAFT & CONTEMPORARY',
    theme: 'boutiqueIvory',
    x0: 76.0,
    x1: 90.0,
    z0: -63.2,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#e8e5de',
    fasciaFg: '#191b1f',
    fasciaSub: '#5a5f68',
    accent: '#2a4a8c',
  },
  {
    id: '7f-takeo-kikuchi',
    y: 26,
    name: 'tk.TAKEO KIKUCHI',
    jp: 'ティーケー タケオキクチ',
    sub: 'TOKYO TAILORING & CASUAL',
    theme: 'boutiqueDark',
    x0: 90.2,
    x1: 101.6,
    z0: -63.2,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#2a2623',
    fasciaFg: '#f6efe4',
    fasciaSub: '#c5a882',
  },
  // 7F East Flagship — STUDIOUS MENS (south of carillonLift East mouth z=-71.5!)
  {
    id: '7f-studious-mens',
    y: 26,
    name: 'STUDIOUS MENS',
    jp: 'ステュディオス メンズ',
    sub: 'FROM JAPAN TO THE WORLD',
    theme: 'boutiqueDark',
    x0: 105.6,
    x1: 115.6,
    z0: -70.2,
    z1: -52.5,
    height: 3.18,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#1e1f22',
    fasciaFg: '#f7f4ec',
    fasciaSub: '#c4b8a6',
    accent: '#9f815c',
  },

  // ============================ 8F (y = 29.5, H = 3.18) ============================
  // NW Lobe — 3COINS+plus (walk-in court x∈[23.8,37.0], z∈[-96.0,-86.6])
  {
    id: '8f-3coins-back',
    y: 29.5,
    name: '3COINS+plus',
    jp: 'スリーコインズ プラス',
    sub: 'DAILY LIFESTYLE & HOME GOODS',
    theme: 'threeCoins',
    x0: 20.4,
    x1: 40.4,
    z0: -103.0,
    z1: -96.0,
    height: 3.18,
    front: 'south',
    fasciaBg: '#9ca2a8',
    fasciaFg: '#ffffff',
    fasciaSub: '#eef4d0',
    accent: '#a8be38',
    walkIn: true,
  },
  {
    id: '8f-3coins-west',
    y: 29.5,
    name: '3COINS+plus LIVING',
    jp: 'スリーコインズ プラス リビング',
    sub: 'KITCHEN · STORAGE',
    theme: 'threeCoins',
    x0: 20.4,
    x1: 23.8,
    z0: -96.0,
    z1: -87.4,
    height: 3.18,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#9ca2a8',
    fasciaFg: '#ffffff',
    accent: '#a8be38',
  },
  {
    id: '8f-3coins-east',
    y: 29.5,
    name: '3COINS+plus GOODS',
    jp: 'スリーコインズ プラス 雑貨',
    sub: 'ACCESSORIES · SEASONAL',
    theme: 'threeCoins',
    x0: 37.0,
    x1: 40.4,
    z0: -96.0,
    z1: -87.4,
    height: 3.18,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#9ca2a8',
    fasciaFg: '#ffffff',
    accent: '#a8be38',
  },
  // 8F North Row (z ∈ [-82.4, -76.6], starting at x0=31.0 east of NW promenade)
  {
    id: '8f-lupicia',
    y: 29.5,
    name: 'LUPICIA',
    jp: 'ルピシア',
    sub: 'WORLD TEA SPECIALTY',
    theme: 'boutiqueIvory',
    x0: 31.0,
    x1: 42.8,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#f6f3ec',
    fasciaFg: '#2e4a38',
    fasciaSub: '#70685c',
    accent: '#4a7a5c',
  },
  {
    id: '8f-afternoon-remix',
    y: 29.5,
    name: 'MATOEL · Afternoon Tea REMIX',
    jp: 'マトエル・アフタヌーンティー リミックス',
    sub: 'HOME & GIFT LIVING',
    theme: 'boutiquePastel',
    x0: 43.0,
    x1: 57.8,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#f5efe9',
    fasciaFg: '#3b332e',
    fasciaSub: '#84756c',
    accent: '#d4a89c',
  },
  // 8F North Walk-In Hero — MOOMIN SHOP OSAKA (walk-in x∈[59.2,70.8], z∈[-80.4,-76.6])
  {
    id: '8f-moomin-back',
    y: 29.5,
    name: 'MOOMIN SHOP OSAKA',
    jp: 'ムーミンショップ オオサカ',
    sub: 'OFFICIAL MOOMIN LIFESTYLE',
    theme: 'moomin',
    x0: 58.0,
    x1: 72.0,
    z0: -82.4,
    z1: -80.4,
    height: 3.18,
    front: 'south',
    fasciaBg: '#9c948a',
    fasciaFg: '#232422',
    fasciaSub: '#4b5d4e',
    accent: '#4b5d4e',
    walkIn: true,
  },
  {
    id: '8f-moomin-west',
    y: 29.5,
    name: 'MOOMIN SHOP',
    jp: 'ムーミンショップ',
    sub: 'BOTANICAL GALLERY',
    theme: 'moomin',
    x0: 58.0,
    x1: 59.2,
    z0: -80.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    secondaryFront: 'east',
    fasciaBg: '#4b5d4e',
    fasciaFg: '#f6f4ee',
  },
  {
    id: '8f-moomin-east',
    y: 29.5,
    name: 'MOOMIN SHOP',
    jp: 'ムーミンショップ',
    sub: 'TABLEWARE & GOODS',
    theme: 'moomin',
    x0: 70.8,
    x1: 72.0,
    z0: -80.4,
    z1: -76.6,
    height: 3.18,
    front: 'west',
    secondaryFront: 'south',
    fasciaBg: '#4b5d4e',
    fasciaFg: '#f6f4ee',
  },
  {
    id: '8f-owndays',
    y: 29.5,
    name: 'OWNDAYS',
    jp: 'オンデーズ',
    sub: 'EYEWEAR STUDIO',
    theme: 'boutiqueIvory',
    x0: 72.2,
    x1: 84.4,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#1c1d1f',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8ccd0',
  },
  {
    id: '8f-cath-kidston',
    y: 29.5,
    name: 'Cath Kidston · Cosme Re:Make',
    jp: 'キャス キッドソン・コスメ リメイク',
    sub: 'LONDON PRINTS & K-BEAUTY',
    theme: 'boutiquePastel',
    x0: 84.6,
    x1: 97.6,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#f6eff1',
    fasciaFg: '#3c2e38',
    fasciaSub: '#8e6c7c',
    accent: '#d67890',
  },
  {
    id: '8f-lush',
    y: 29.5,
    name: 'LUSH',
    jp: 'ラッシュ',
    sub: 'FRESH HANDMADE COSMETICS',
    theme: 'boutiqueDark',
    x0: 97.8,
    x1: 109.2,
    z0: -82.4,
    z1: -76.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#151618',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2e28c',
    accent: '#98c448',
  },
  // 8F Central Islands (strictly clear of west8to9 x1=54.2 and east7to8 x0=82.2)
  {
    id: '8f-cene-truc',
    y: 29.5,
    name: 'CENE · TRUC',
    jp: 'セネ・トラック',
    sub: 'ACCESSORIES',
    theme: 'boutiqueIvory',
    x0: 57.4,
    x1: 63.4,
    z0: -72.7,
    z1: -70.1,
    height: 2.96,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f4f0e8',
    fasciaFg: '#2a2724',
    island: true,
  },
  {
    id: '8f-marks-web',
    y: 29.5,
    name: 'MARKS&WEB',
    jp: 'マークスアンドウェブ',
    sub: 'BOTANICAL CARE',
    theme: 'boutiqueWarm',
    x0: 64.4,
    x1: 70.6,
    z0: -72.7,
    z1: -70.1,
    height: 2.96,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#ece7dd',
    fasciaFg: '#2b2824',
    accent: '#6a7c5e',
    island: true,
  },
  {
    id: '8f-flora-notis',
    y: 29.5,
    name: 'Flora Notis JILL STUART',
    jp: 'フローラノーティス ジルスチュアート',
    sub: 'BOTANICAL FRAGRANCE',
    theme: 'boutiquePastel',
    x0: 71.6,
    x1: 78.4,
    z0: -72.7,
    z1: -70.1,
    height: 2.96,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f8f0f2',
    fasciaFg: '#4c3840',
    accent: '#e2a8b8',
    island: true,
  },
  // 8F Large SW Walk-In Hero — 無印良品 (MUJI) 2024-10 Women's Apparel & Cosmetics Renewal!
  // Open walk-in select-shop court x∈[22.8,51.8], z∈[-65.0,-54.4]
  {
    id: '8f-muji-back',
    y: 29.5,
    name: '無印良品 MUJI',
    jp: '無印良品',
    sub: '2024 RENEWAL · APPAREL & SKINCARE',
    theme: 'muji2024',
    x0: 20.4,
    x1: 52.0,
    z0: -54.4,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#cfc7bc',
    fasciaFg: '#2e2b27',
    fasciaSub: '#6b645c',
    accent: '#e8e3dc',
    walkIn: true,
  },
  {
    id: '8f-muji-skincare',
    y: 29.5,
    name: 'MUJI SKINCARE',
    jp: '無印良品 ヘルス＆ビューティー',
    sub: 'NATURAL SKINCARE & AROMA',
    theme: 'muji2024',
    x0: 20.4,
    x1: 22.8,
    z0: -64.8,
    z1: -54.4,
    height: 3.18,
    front: 'east',
    secondaryFront: 'north',
    fasciaBg: '#e8e3dc',
    fasciaFg: '#2e2b27',
  },
  // 8F South Row — Flower Miffy, Ghibli Donguri Republic (+ Kiki's Bakery), MARY QUANT, enherb
  {
    id: '8f-flower-miffy',
    y: 29.5,
    name: 'Flower Miffy',
    jp: 'フラワーミッフィー',
    sub: 'FLOWERS & MIFFY GOODS',
    theme: 'boutiquePastel',
    x0: 52.2,
    x1: 62.0,
    z0: -63.4,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#fbf8f2',
    fasciaFg: '#d65d28',
    fasciaSub: '#4a5a42',
    accent: '#e8823c',
  },
  {
    id: '8f-donguri-back',
    y: 29.5,
    name: 'ジブリがいっぱい どんぐり共和国',
    jp: 'ジブリがいっぱい どんぐり共和国',
    sub: 'STUDIO GHIBLI OFFICIAL SHOP',
    theme: 'donguri',
    x0: 62.2,
    x1: 76.4,
    z0: -54.4,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#7b4a26',
    fasciaFg: '#64d658',
    fasciaSub: '#f6ebd2',
    accent: '#3e8a36',
    walkIn: true,
  },
  {
    id: '8f-donguri-kiki',
    y: 29.5,
    name: "KIKI'S BAKERY · Donguri",
    jp: 'グーチョキパン店・どんぐり共和国',
    sub: 'GHIBLI CHARACTER GOODS',
    theme: 'kikiBakery',
    x0: 76.4,
    x1: 82.0,
    z0: -63.4,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#1f5b42',
    fasciaFg: '#f6eed8',
    fasciaSub: '#b8e0c8',
    accent: '#248854',
  },
  {
    id: '8f-mary-quant',
    y: 29.5,
    name: 'une nana cool · MARY QUANT',
    jp: 'ウンナナクール・マリークヮント',
    sub: 'COSMETICS & DAILY LIVING',
    theme: 'boutiqueDark',
    x0: 82.2,
    x1: 93.4,
    z0: -63.4,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#1b1b1e',
    fasciaFg: '#ffffff',
    fasciaSub: '#d8b4c4',
    accent: '#f0b8c8',
  },
  {
    id: '8f-enherb-fernanda',
    y: 29.5,
    name: 'enherb · FERNANDA',
    jp: 'エンハーブ・フェルナンダ',
    sub: 'HERBAL TEA & BODY FRAGRANCE',
    theme: 'boutiquePastel',
    x0: 93.6,
    x1: 101.6,
    z0: -63.4,
    z1: -52.5,
    height: 3.18,
    front: 'north',
    fasciaBg: '#f4efe8',
    fasciaFg: '#3c4a36',
    fasciaSub: '#7e7068',
    accent: '#7aa468',
  },
  // 8F East Flagship — Francfranc (walk-in x∈[105.6,112.4], z∈[-68.8,-56.0]) + 8F Baby Room
  {
    id: '8f-francfranc-back',
    y: 29.5,
    name: 'Francfranc',
    jp: 'フランフラン',
    sub: 'INTERIOR · LIGHTING · HOME DECOR',
    theme: 'francfranc',
    x0: 112.4,
    x1: 115.6,
    z0: -70.2,
    z1: -55.6,
    height: 3.18,
    front: 'west',
    fasciaBg: '#f7edf0',
    fasciaFg: '#282326',
    fasciaSub: '#9a7a7e',
    accent: '#d6a468',
    walkIn: true,
  },
  {
    id: '8f-francfranc-n',
    y: 29.5,
    name: 'Francfranc',
    jp: 'フランフラン',
    sub: 'INTERIOR DESIGN',
    theme: 'francfranc',
    x0: 105.6,
    x1: 112.4,
    z0: -70.2,
    z1: -68.8,
    height: 3.18,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#f7edf0',
    fasciaFg: '#282326',
    accent: '#d6a468',
  },
  {
    id: '8f-baby-room',
    y: 29.5,
    name: '8F Baby Room',
    jp: 'ベビー休憩室・授乳室',
    sub: 'NURSING & FAMILY CARE',
    theme: 'babyRoom',
    x0: 105.6,
    x1: 115.6,
    z0: -55.4,
    z1: -52.5,
    height: 3.18,
    front: 'west',
    fasciaBg: '#f4f0e8',
    fasciaFg: '#3a4654',
    fasciaSub: '#766e66',
    accent: '#e2889c',
  },

  // ============================ 9F (y = 33, H = 5.56 LOFT!) ============================
  // NW Lobe — LUCUA HALL (315 m² bright white open event gallery x∈[21.2,39.6], z∈[-102.2,-87.0])
  {
    id: '9f-lucua-hall-back',
    y: 33,
    name: 'LUCUA HALL',
    jp: 'ルクアホール',
    sub: 'EXHIBITION & EVENT GALLERY',
    theme: 'lucuaHall',
    x0: 20.4,
    x1: 40.4,
    z0: -103.0,
    z1: -102.2,
    height: 5.56,
    front: 'south',
    fasciaBg: '#8a3b1e',
    fasciaFg: '#ffffff',
    accent: '#f05a8e',
    walkIn: true,
  },
  {
    id: '9f-lucua-hall-west',
    y: 33,
    name: 'LUCUA HALL',
    jp: 'ルクアホール',
    sub: 'GALLERY WEST',
    theme: 'lucuaHall',
    x0: 20.4,
    x1: 21.2,
    z0: -102.2,
    z1: -87.0,
    height: 5.56,
    front: 'east',
    fasciaBg: '#f4f5f6',
    fasciaFg: '#282a2e',
  },
  {
    id: '9f-lucua-hall-east',
    y: 33,
    name: 'LUCUA HALL',
    jp: 'ルクアホール',
    sub: 'GALLERY EAST',
    theme: 'lucuaHall',
    x0: 39.6,
    x1: 40.4,
    z0: -102.2,
    z1: -87.0,
    height: 5.56,
    front: 'west',
    fasciaBg: '#f4f5f6',
    fasciaFg: '#282a2e',
  },
  // 9F North Row (z ∈ [-82.4, -76.6], starting at x0=31.0 east of NW promenade)
  {
    id: '9f-nijiyura-neue',
    y: 33,
    name: 'NIJIYURA · Neue Giftik',
    jp: '注染手ぬぐい にじゆら・ノイエ ギフティック',
    sub: 'JAPANESE CRAFT & GIFT STATIONERY',
    theme: 'boutiqueWarm',
    x0: 31.0,
    x1: 48.0,
    z0: -82.4,
    z1: -76.6,
    height: 5.56,
    front: 'south',
    fasciaBg: '#f2ebe0',
    fasciaFg: '#2c2520',
    fasciaSub: '#78685a',
    accent: '#c26c48',
  },
  {
    id: '9f-yogibo',
    y: 33,
    name: 'Yogibo Store',
    jp: 'ヨギボー ストア',
    sub: 'COMFORT LOUNGE & BEANBAGS',
    theme: 'boutiqueIvory',
    x0: 48.2,
    x1: 60.4,
    z0: -82.4,
    z1: -76.6,
    height: 5.56,
    front: 'south',
    fasciaBg: '#f7f8fa',
    fasciaFg: '#202630',
    fasciaSub: '#5a6674',
    accent: '#42a8dc',
  },
  {
    id: '9f-birthday-bar',
    y: 33,
    name: 'BIRTHDAY BAR',
    jp: 'バースデイ・バー',
    sub: '365 DAYS GIFT SELECT',
    theme: 'boutiquePastel',
    x0: 60.6,
    x1: 77.8,
    z0: -82.4,
    z1: -76.6,
    height: 5.56,
    front: 'south',
    fasciaBg: '#f4ede4',
    fasciaFg: '#352b26',
    fasciaSub: '#8c6d5a',
    accent: '#d6825c',
  },
  // 9F North Walk-In Hero — baseyard tokyo (open gallery x∈[79.4,104.6], z∈[-80.8,-76.4])
  {
    id: '9f-baseyard-back',
    y: 33,
    name: 'baseyard tokyo',
    jp: 'ベースヤード トーキョー',
    sub: 'POP CULTURE · ART · FASHION',
    theme: 'baseyard',
    x0: 78.0,
    x1: 106.0,
    z0: -82.4,
    z1: -80.8,
    height: 5.56,
    front: 'south',
    fasciaBg: '#5a5c5b',
    fasciaFg: '#ffffff',
    accent: '#e86a17',
    walkIn: true,
  },
  {
    id: '9f-baseyard-west',
    y: 33,
    name: 'baseyard tokyo',
    jp: 'ベースヤード トーキョー',
    sub: 'CULTURE GALLERY',
    theme: 'baseyard',
    x0: 78.0,
    x1: 79.4,
    z0: -80.8,
    z1: -76.4,
    height: 5.56,
    front: 'south',
    secondaryFront: 'east',
    fasciaBg: '#5a5c5b',
    fasciaFg: '#ffffff',
  },
  {
    id: '9f-baseyard-east',
    y: 33,
    name: 'baseyard tokyo',
    jp: 'ベースヤード トーキョー',
    sub: 'POP-UP STUDIO',
    theme: 'baseyard',
    x0: 104.6,
    x1: 106.0,
    z0: -80.8,
    z1: -76.4,
    height: 5.56,
    front: 'south',
    secondaryFront: 'west',
    fasciaBg: '#5a5c5b',
    fasciaFg: '#ffffff',
  },
  // 9F Massive SW Walk-In Hero — LUCUA Osaka LOFT (bright LOFT yellow #FFD400, open court x∈[22.4,58.6], z∈[-61.8,-54.2])
  {
    id: '9f-loft-back',
    y: 33,
    name: 'LUCUA Osaka LOFT',
    jp: 'ルクア大阪ロフト',
    sub: 'STATIONERY · HEALTH & BEAUTY · HOME',
    theme: 'loft9f',
    x0: 20.4,
    x1: 59.0,
    z0: -54.2,
    z1: -52.5,
    height: 5.56,
    front: 'north',
    fasciaBg: '#ffd400',
    fasciaFg: '#141414',
    fasciaSub: '#2b2b2b',
    accent: '#141414',
    walkIn: true,
  },
  {
    id: '9f-loft-west',
    y: 33,
    name: 'LOFT STATIONERY',
    jp: 'ロフト 文具・バラエティ',
    sub: 'DESIGN & WRITING',
    theme: 'loft9f',
    x0: 20.4,
    x1: 22.4,
    z0: -61.8,
    z1: -54.2,
    height: 5.56,
    front: 'east',
    secondaryFront: 'north',
    fasciaBg: '#ffd400',
    fasciaFg: '#141414',
  },
  // 9F South Walk-In Hero — Starbucks Coffee 9F (seating court x∈[59.4,73.2], z∈[-61.8,-55.6])
  {
    id: '9f-sbux-bar',
    y: 33,
    name: 'STARBUCKS COFFEE',
    jp: 'スターバックス コーヒー 9F',
    sub: 'ESPRESSO · FRAPPUCCINO · LOUNGE',
    theme: 'starbucks9f',
    x0: 59.4,
    x1: 73.2,
    z0: -55.6,
    z1: -52.5,
    height: 5.56,
    front: 'north',
    fasciaBg: '#1e4d3b',
    fasciaFg: '#ffffff',
    fasciaSub: '#d4e8dc',
    accent: '#00704a',
    walkIn: true,
  },
  {
    id: '9f-tom-jerry',
    y: 33,
    name: 'Tom & Jerry Market',
    jp: 'トムジェリマーケット',
    sub: 'CLASSIC CHARACTER GOODS',
    theme: 'boutiqueWarm',
    x0: 73.4,
    x1: 83.2,
    z0: -61.8,
    z1: -52.5,
    height: 5.56,
    front: 'north',
    fasciaBg: '#f6ebd2',
    fasciaFg: '#1d4c8c',
    fasciaSub: '#c84228',
    accent: '#f0b828',
  },
  // Red LUCUA 9F Information Desk Alcove (walk-in recessed counter x∈[83.4,92.2], z∈[-61.8,-55.4])
  {
    id: '9f-info-back',
    y: 33,
    name: 'LUCUA 9F Information',
    jp: 'インフォメーション 9F',
    sub: 'VISITOR GUIDE & TAX-FREE COUNTER',
    theme: 'infoDesk9f',
    x0: 83.4,
    x1: 92.2,
    z0: -55.4,
    z1: -52.5,
    height: 5.56,
    front: 'north',
    fasciaBg: '#c81e4b',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe2ec',
    accent: '#ffffff',
    walkIn: true,
  },
  {
    id: '9f-eye-clinic',
    y: 33,
    name: 'TCS Contact · Fujimoto Eye Clinic',
    jp: 'コンタクトレンズ TCS・フジモト眼科',
    sub: 'EYE CARE & CONTACT LENSES',
    theme: 'boutiqueClinical',
    x0: 92.4,
    x1: 101.6,
    z0: -61.8,
    z1: -52.5,
    height: 5.56,
    front: 'north',
    fasciaBg: '#f3f7fa',
    fasciaFg: '#224464',
    fasciaSub: '#5a748c',
    accent: '#3a84b8',
  },
  // 9F East Anchors (south of carillonLift East mouth z=-71.5!)
  {
    id: '9f-furusho',
    y: 33,
    name: 'FURUSHO · IN&YANG',
    jp: 'フルショウ・インアンドヤング',
    sub: 'HAIR SALON & BEAUTY',
    theme: 'boutiqueIvory',
    x0: 105.6,
    x1: 115.6,
    z0: -70.2,
    z1: -59.8,
    height: 5.56,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#f2eee6',
    fasciaFg: '#252422',
    fasciaSub: '#70685e',
    accent: '#9f815c',
  },
  {
    id: '9f-ondo',
    y: 33,
    name: 'ONDO',
    jp: 'オンド',
    sub: 'RELAXATION & BODY CARE',
    theme: 'boutiqueWarm',
    x0: 105.6,
    x1: 115.6,
    z0: -59.6,
    z1: -52.5,
    height: 5.56,
    front: 'west',
    fasciaBg: '#ebe4d8',
    fasciaFg: '#352e27',
    fasciaSub: '#7b6c5a',
  },
] as const

for (const s of lucuaEastUpperShops) {
  g.block(s.y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

// ----------------------------------------------------------------------------
// 4. Collided Walk-In Furniture, Display Islands, Hero Landmarks & Columns
//    ZERO uncollided body-height props; >= 1.8 m open paths inside flagships.
// ----------------------------------------------------------------------------

export const lucuaEastUpperFixtures: readonly LucuaEastUpperFixtureSpec[] = [
  // === 7F URBAN RESEARCH Store (NW Lobe) ===
  { id: '7f-ur-pillar', y: 26, kind: 'urMossPillar', x0: 29.7, x1: 31.3, z0: -88.6, z1: -87.0, height: 3.18 },
  { id: '7f-ur-plinth-w', y: 26, kind: 'urConcretePlinth', x0: 25.4, x1: 27.8, z0: -92.4, z1: -90.8, height: 0.92 },
  { id: '7f-ur-plinth-e', y: 26, kind: 'urConcretePlinth', x0: 33.0, x1: 35.4, z0: -92.4, z1: -90.8, height: 0.92 },

  // === 7F WIRED CAFE (SW Atrium Overlook) ===
  // Closes dead floor cavity behind WIRED CAFE west Atrium glass (northRoofLayout 19.47..34.71), keeping z<-65.43 bridge open
  { id: '7f-wired-west-glass-wall', y: 26, kind: 'perimeterWall', x0: 19.47, x1: 20.36, z0: -65.43, z1: -52.2, height: 3.18 },
  { id: '7f-wired-pillar', y: 26, kind: 'wiredPillar', x0: 25.0, x1: 26.2, z0: -59.4, z1: -58.2, height: 3.18 },
  { id: '7f-wired-banquette', y: 26, kind: 'wiredBanquette', x0: 20.6, x1: 21.7, z0: -62.4, z1: -54.0, height: 0.96 },
  { id: '7f-wired-south-bar', y: 26, kind: 'wiredWindowBar', x0: 22.8, x1: 32.8, z0: -53.4, z1: -52.55, height: 0.86 },
  { id: '7f-wired-table-1', y: 26, kind: 'wiredCafeTable', x0: 22.6, x1: 24.0, z0: -61.4, z1: -60.2, height: 0.8 },
  { id: '7f-wired-table-2', y: 26, kind: 'wiredCafeTable', x0: 22.6, x1: 24.0, z0: -56.4, z1: -55.2, height: 0.8 },
  { id: '7f-wired-lounge-1', y: 26, kind: 'wiredLoungeTable', x0: 28.0, x1: 30.6, z0: -61.5, z1: -59.7, height: 0.88 },
  { id: '7f-wired-lounge-2', y: 26, kind: 'wiredLoungeTable', x0: 28.0, x1: 30.6, z0: -57.3, z1: -55.5, height: 0.88 },

  // === 8F 3COINS+plus (NW Lobe) ===
  { id: '8f-3coins-table-w', y: 29.5, kind: 'threeCoinsTable', x0: 26.2, x1: 29.2, z0: -92.4, z1: -90.6, height: 1.04 },
  { id: '8f-3coins-table-e', y: 29.5, kind: 'threeCoinsTable', x0: 31.6, x1: 34.6, z0: -92.4, z1: -90.6, height: 1.04 },

  // === 8F MOOMIN SHOP OSAKA (North Walk-In) ===
  { id: '8f-moomin-cab-w', y: 29.5, kind: 'moominCabinet', x0: 60.6, x1: 64.2, z0: -78.8, z1: -77.6, height: 0.94 },
  { id: '8f-moomin-cab-e', y: 29.5, kind: 'moominCabinet', x0: 65.8, x1: 69.4, z0: -78.8, z1: -77.6, height: 0.94 },

  // === 8F 無印良品 (MUJI) 2024 Renewal (SW Walk-In Flagship) ===
  { id: '8f-muji-island-1', y: 29.5, kind: 'mujiApparelIsland', x0: 28.0, x1: 31.2, z0: -60.4, z1: -58.8, height: 2.18 },
  { id: '8f-muji-island-2', y: 29.5, kind: 'mujiApparelIsland', x0: 35.2, x1: 38.4, z0: -60.4, z1: -58.8, height: 2.18 },
  { id: '8f-muji-island-3', y: 29.5, kind: 'mujiApparelIsland', x0: 42.4, x1: 45.6, z0: -60.4, z1: -58.8, height: 2.18 },
  { id: '8f-muji-table-1', y: 29.5, kind: 'mujiDisplayTable', x0: 24.8, x1: 27.6, z0: -63.4, z1: -62.0, height: 0.88 },
  { id: '8f-muji-table-2', y: 29.5, kind: 'mujiDisplayTable', x0: 39.0, x1: 41.8, z0: -63.4, z1: -62.0, height: 0.88 },
  { id: '8f-muji-table-3', y: 29.5, kind: 'mujiDisplayTable', x0: 47.4, x1: 50.2, z0: -61.4, z1: -59.6, height: 0.88 },

  // === 8F ジブリがいっぱい どんぐり共和国 (South-Center Walk-In Showpiece) ===
  { id: '8f-donguri-totoro', y: 29.5, kind: 'donguriTotoroMound', x0: 62.6, x1: 68.0, z0: -62.8, z1: -58.0, height: 2.68 },
  { id: '8f-donguri-tree', y: 29.5, kind: 'donguriTreePillar', x0: 68.6, x1: 70.0, z0: -57.6, z1: -56.2, height: 3.18 },
  { id: '8f-donguri-table-1', y: 29.5, kind: 'donguriBirchTable', x0: 71.4, x1: 74.8, z0: -61.8, z1: -60.2, height: 0.94 },
  { id: '8f-donguri-shelf-1', y: 29.5, kind: 'donguriBirchShelf', x0: 71.4, x1: 74.8, z0: -58.0, z1: -56.4, height: 1.24 },

  // === 8F Francfranc (East Walk-In Flagship) ===
  { id: '8f-francfranc-table-1', y: 29.5, kind: 'francfrancTable', x0: 108.0, x1: 110.2, z0: -66.2, z1: -63.4, height: 0.94 },
  { id: '8f-francfranc-table-2', y: 29.5, kind: 'francfrancTable', x0: 108.0, x1: 110.2, z0: -61.0, z1: -58.2, height: 0.94 },

  // === 9F LUCUA HALL (NW Lobe 315 m² Gallery) ===
  { id: '9f-hall-jamb-w', y: 33, kind: 'hallPortalJamb', x0: 20.4, x1: 21.6, z0: -87.3, z1: -86.6, height: 5.56 },
  { id: '9f-hall-jamb-e', y: 33, kind: 'hallPortalJamb', x0: 39.2, x1: 40.4, z0: -87.3, z1: -86.6, height: 5.56 },
  { id: '9f-hall-pillar', y: 33, kind: 'hallPillar', x0: 34.2, x1: 35.6, z0: -91.6, z1: -90.2, height: 5.56 },
  { id: '9f-hall-easel-1', y: 33, kind: 'hallArtEasel', x0: 24.8, x1: 29.2, z0: -97.0, z1: -96.3, height: 2.3 },
  { id: '9f-hall-easel-2', y: 33, kind: 'hallArtEasel', x0: 31.4, x1: 35.8, z0: -99.0, z1: -98.3, height: 2.3 },

  // === 9F baseyard tokyo (North Concrete Portal + Orange Milk-Crate Displays) ===
  { id: '9f-baseyard-counter', y: 33, kind: 'baseyardCounter', x0: 89.0, x1: 99.6, z0: -80.6, z1: -79.5, height: 1.06 },
  { id: '9f-baseyard-crates-1', y: 33, kind: 'baseyardCrateTable', x0: 86.0, x1: 91.0, z0: -78.2, z1: -77.1, height: 0.96 },
  { id: '9f-baseyard-crates-2', y: 33, kind: 'baseyardCrateTable', x0: 93.4, x1: 96.4, z0: -78.2, z1: -77.1, height: 0.96 },
  { id: '9f-baseyard-rack', y: 33, kind: 'baseyardRack', x0: 81.0, x1: 83.6, z0: -78.4, z1: -77.4, height: 1.66 },

  // === 9F LUCUA Osaka LOFT (SW Bright-Yellow 6.0 m Loft Flagship) ===
  { id: '9f-loft-jamb-w', y: 33, kind: 'loftPortalJamb', x0: 20.4, x1: 21.8, z0: -62.0, z1: -61.4, height: 5.56 },
  { id: '9f-loft-jamb-e', y: 33, kind: 'loftPortalJamb', x0: 58.0, x1: 59.0, z0: -62.0, z1: -61.4, height: 5.56 },
  { id: '9f-loft-gondola-1', y: 33, kind: 'loftGondola', x0: 25.4, x1: 29.6, z0: -59.4, z1: -57.6, height: 1.46 },
  { id: '9f-loft-gondola-2', y: 33, kind: 'loftGondola', x0: 32.4, x1: 36.6, z0: -59.4, z1: -57.6, height: 1.46 },
  { id: '9f-loft-gondola-3', y: 33, kind: 'loftGondola', x0: 39.4, x1: 43.6, z0: -59.4, z1: -57.6, height: 1.46 },
  { id: '9f-loft-gondola-4', y: 33, kind: 'loftGondola', x0: 46.4, x1: 50.6, z0: -59.4, z1: -57.6, height: 1.46 },
  { id: '9f-loft-gondola-5', y: 33, kind: 'loftGondola', x0: 53.0, x1: 56.6, z0: -59.4, z1: -57.6, height: 1.46 },

  // === 9F Starbucks Coffee & Red LUCUA 9F Information Desk ===
  { id: '9f-sbux-table-1', y: 33, kind: 'sbuxTable', x0: 61.2, x1: 63.0, z0: -60.2, z1: -58.6, height: 0.8 },
  { id: '9f-sbux-table-2', y: 33, kind: 'sbuxTable', x0: 65.0, x1: 66.8, z0: -60.2, z1: -58.6, height: 0.8 },
  { id: '9f-sbux-table-3', y: 33, kind: 'sbuxTable', x0: 68.8, x1: 70.6, z0: -60.2, z1: -58.6, height: 0.8 },
  { id: '9f-sbux-table-4', y: 33, kind: 'sbuxTable', x0: 65.0, x1: 66.8, z0: -57.6, z1: -56.2, height: 0.8 },
  { id: '9f-info-counter', y: 33, kind: 'infoCounter', x0: 85.0, x1: 90.6, z0: -59.4, z1: -57.8, height: 1.06 },

  // === NE Floor-Guide Wall Backing (strictly north of carillonLift clear mouth z0 = -75.7) ===
  ...([26, 29.5, 33] as const).map(
    (y): LucuaEastUpperFixtureSpec => ({
      id: `${y}-ne-guide-wall`,
      y,
      kind: 'perimeterWall',
      x0: 115.54,
      x1: 115.8,
      z0: -82.5,
      z1: -76.0,
      height: LUCUA_EAST_UPPER_CEIL_Y[y] - y - 0.04,
    }),
  ),

  // === Corridor Structural Columns (tucked cleanly at demising piers, >= 0.06 m south of z=-76.6) ===
  ...(
    [
      [26, [43.3, 65.9, 81.5, 95.9]],
      [29.5, [42.9, 57.4, 84.5, 97.7]],
      [33, [48.1, 60.5, 77.3, 106.8]],
    ] as readonly [LucuaEastUpperFloorY, readonly number[]][]
  ).flatMap(([y, xs]): LucuaEastUpperFixtureSpec[] =>
    xs.map((cx, i) => ({
      id: `${y}-col-${i + 1}`,
      y,
      kind: 'column',
      x0: cx - 0.28,
      x1: cx + 0.28,
      z0: -76.54,
      z1: -75.98,
      height: LUCUA_EAST_UPPER_CEIL_Y[y] - y - 0.04,
    })),
  ),
] as const

for (const f of lucuaEastUpperFixtures) {
  if (f.solid === false) continue
  g.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// ----------------------------------------------------------------------------
// 5. Camera Ceilings for 7F–9F (Exact #261 Clearances + Ascending Escalator Wells)
// ----------------------------------------------------------------------------

const outline7f9f: Point[] = [
  [20.2, -103.2],
  [40.6, -103.2],
  [40.6, -82.6],
  [115.8, -82.6],
  [115.8, -52.2],
  [20.2, -52.2],
]

export const lucuaEastUpperCameraCeilings: readonly LucuaEastUpperCameraCeiling[] = [
  {
    id: 'lucuaEast7fCeiling',
    y: 26,
    clear: 3.06,
    top: 29.5,
    outline: outline7f9f,
    ramps: lucuaEastUpperRamps.filter((r) => r.from.y === 26),
  },
  {
    id: 'lucuaEast8fCeiling',
    y: 29.5,
    clear: 3.06,
    top: 33.0,
    outline: outline7f9f,
    ramps: lucuaEastUpperRamps.filter((r) => r.from.y === 29.5),
  },
  {
    id: 'lucuaEast9fCeiling',
    y: 33,
    clear: 5.45,
    top: 39.0,
    outline: outline7f9f,
    ramps: lucuaEastUpperRamps.filter((r) => r.from.y === 33),
  },
] as const

// ----------------------------------------------------------------------------
// 6. Four Concise Searchable Landmark Pins (ZERO CJK in English copy!)
// ----------------------------------------------------------------------------

g.pin(
  26,
  28.2,
  -65.0,
  'lucuaEastWired7f',
  'mall',
  'WIRED CAFE / URBAN RESEARCH（LUCUA 东馆 7F）',
  'WIRED CAFE & URBAN RESEARCH (LUCUA East 7F)',
  'ワイアードカフェ・アーバンリサーチ ストア（ルクア 7F）',
  '衔接七层中庭连廊的 LUCUA 东馆七层男士与精选楼层，南侧为标志性蜘蛛灯吊饰与复古沙发环绕的 WIRED CAFE，西北中庭翼为苔藓灯柱地标 URBAN RESEARCH Store。',
  'Men and unisex select floor of LUCUA East 7F directly off the 7F Atrium bridge, pairing the spider-chandelier WIRED CAFE lounge on the southwest overlook with URBAN RESEARCH Store in the northwest wing.',
)

g.pin(
  29.5,
  35.6,
  -66.0,
  'lucuaEastMuji8f',
  'mall',
  '无印良品 MUJI（LUCUA 东馆 8F）',
  'MUJI (LUCUA East 8F)',
  '無印良品（ルクア 8F）',
  '2024 年 10 月全新焕新开幕的 LUCUA 东馆八层无印良品大型旗舰店，采用暖白与石灰色竖纹选品店空间语言，汇集服饰陈列岛与发光护肤品专墙，北邻 3COINS+plus。',
  'Flagship MUJI store renewed in October 2024 at the southwest wing of LUCUA East 8F, showcasing a warm-white and stone-greige select-shop palette, monolithic apparel islands and backlit skincare wall.',
)

g.pin(
  29.5,
  72.0,
  -66.2,
  'lucuaEastDonguri8f',
  'mall',
  '橡子共和国 / Francfranc（LUCUA 东馆 8F）',
  'Donguri Republic & Francfranc (LUCUA East 8F)',
  'どんぐり共和国・フランフラン（ルクア 8F）',
  '位于 LUCUA 东馆八层南侧的生活方式核心区，汇集带森林拱门与巨型龙猫造景的吉卜力橡子共和国、魔女琪琪面包屋立面，以及东端 Francfranc 家居旗舰店与北侧姆明专卖店。',
  'Lifestyle showcase corridor on LUCUA East 8F anchored by Studio Ghibli Donguri Republic with its leafy forest arch, giant sleeping Totoro and Kiki bakery storefront, flanked by MOOMIN SHOP and Francfranc.',
)

g.pin(
  33,
  36.0,
  -65.8,
  'lucuaEastLoft9f',
  'mall',
  'LUCUA 大阪 LOFT / LUCUA HALL（LUCUA 东馆 9F）',
  'LUCUA Osaka LOFT & LUCUA HALL (LUCUA East 9F)',
  'ルクア大阪ロフト・ルクアホール（ルクア 9F）',
  '六米挑高空间打造的 LUCUA 东馆九层文化与杂货旗舰层，西南侧为标志性亮黄色门头的 LUCUA 大阪 LOFT，西北侧为红柚木门框的 LUCUA HALL 展演大厅，北侧设 baseyard tokyo 与九层星巴克。',
  'Six-meter loft floor on LUCUA East 9F anchored by the bright-yellow LUCUA Osaka LOFT flagship, the reddish-teak LUCUA HALL exhibition gallery in the northwest wing, baseyard tokyo and Starbucks 9F.',
)

export const lucuaEastUpperPlaces: readonly Place[] = lucuaEastUpperPlan.pins

// ----------------------------------------------------------------------------
// 7. Pedestrian Circulation Lanes (strictly clear of escalators, shops & lifts)
// ----------------------------------------------------------------------------

// 7F & 8F Main North & South Aisles + East/West cross connectors
for (const y of [26, 29.5] as const) {
  g.lane(y, 29.5, -74.85, 111.5, -74.85, 10)
  g.lane(y, 28.5, -66.6, 102.5, -66.6, 10)
  g.lane(y, 103.2, -74.8, 103.2, -62.5, 4)
}
// 7F West Atrium foyer connecting bridge (-68.16) north to URBAN RESEARCH & south to WIRED CAFE
g.lane(26, 29.2, -86.0, 29.2, -65.5, 4)
// 8F NW promenade to 3COINS+plus & SW promenade to MUJI
g.lane(29.5, 29.4, -86.2, 29.4, -66.4, 4)

// 9F Circulation (routed cleanly around z=-71.41 arriving wells & z=-65.85 9F->10F escalators!)
g.lane(33, 29.5, -74.85, 111.5, -74.85, 10)
g.lane(33, 28.5, -68.6, 102.5, -68.6, 8)
g.lane(33, 24.5, -63.0, 102.5, -63.0, 8)
g.lane(33, 29.4, -94.0, 29.4, -63.0, 5)
g.lane(33, 66.5, -74.8, 66.5, -62.5, 5)
g.lane(33, 103.2, -74.8, 103.2, -62.5, 4)

// ----------------------------------------------------------------------------
// 8. Store Staff & Evening Shopper Meeting Points
//    - Staff strictly inside shop/counter collision boxes (walkY === undefined).
//    - Meeting points strictly in open walkable concourses (walkY === y).
// ----------------------------------------------------------------------------

export const lucuaEastUpperStaff: readonly LucuaEastUpperStaffSpec[] = [
  // 7F
  { x: 30.4, y: 26, z: -96.2, yaw: 0, role: 'retail' },
  { x: 35.4, y: 26, z: -59.2, yaw: -halfPi, role: 'food' },
  { x: 49.0, y: 26, z: -77.8, yaw: 0, role: 'retail' },
  { x: 102.6, y: 26, z: -77.8, yaw: 0, role: 'retail' },
  { x: 106.8, y: 26, z: -61.5, yaw: -halfPi, role: 'retail' },
  // 8F
  { x: 30.4, y: 29.5, z: -97.0, yaw: 0, role: 'retail' },
  { x: 21.6, y: 29.5, z: -59.6, yaw: halfPi, role: 'retail' },
  { x: 65.0, y: 29.5, z: -81.2, yaw: 0, role: 'retail' },
  { x: 73.0, y: 29.5, z: -53.6, yaw: pi, role: 'retail' },
  { x: 113.6, y: 29.5, z: -62.4, yaw: -halfPi, role: 'retail' },
  // 9F
  { x: 40.0, y: 33, z: -53.4, yaw: pi, role: 'retail' },
  { x: 66.0, y: 33, z: -54.4, yaw: pi, role: 'food' },
  { x: 87.8, y: 33, z: -58.6, yaw: pi, role: 'retail' },
  { x: 94.2, y: 33, z: -80.0, yaw: 0, role: 'retail' },
  { x: 106.8, y: 33, z: -65.0, yaw: -halfPi, role: 'retail' },
] as const

export const lucuaEastUpperMeetingPoints: readonly Spawn[] = [
  // 7F: URBAN RESEARCH entrance, WIRED CAFE foyer, WASH / North corridor, STUDIOUS foyer
  { x: 29.0, y: 26, z: -86.0, yaw: pi },
  { x: 26.8, y: 26, z: -63.2, yaw: 0 },
  { x: 49.0, y: 26, z: -74.8, yaw: pi },
  { x: 103.2, y: 26, z: -65.4, yaw: halfPi },
  // 8F: 3COINS+plus entrance, MUJI select court, Donguri Republic Totoro front, MOOMIN / Francfranc
  { x: 30.4, y: 29.5, z: -86.0, yaw: pi },
  { x: 33.4, y: 29.5, z: -63.0, yaw: 0 },
  { x: 69.8, y: 29.5, z: -65.2, yaw: 0 },
  { x: 65.0, y: 29.5, z: -75.0, yaw: pi },
  { x: 103.6, y: 29.5, z: -63.8, yaw: halfPi },
  // 9F: LUCUA HALL portal, LOFT yellow plaza, baseyard tokyo front, Starbucks 9F / Info desk
  { x: 30.4, y: 33, z: -85.4, yaw: pi },
  { x: 34.4, y: 33, z: -63.0, yaw: 0 },
  { x: 92.0, y: 33, z: -74.8, yaw: pi },
  { x: 66.2, y: 33, z: -62.8, yaw: 0 },
] as const
