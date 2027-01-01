import {
  footprint,
  localPoint,
  orientedRect,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
  type Seat,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan, wallRuns } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import { five, sitePoint } from '../umekita/landmarkLayout.ts'

// ============================================================================
// Wave 5 — HEP FIVE Multi-Floor Interior (B1F, 1F–6F Red-Whale Atrium,
//          7F TAMLO Food Floor & Ferris Wheel Boarding Lobby)
//          Benchmark: 2026-12-15 18:18 JST (Pure Node-safe layout contract)
//
// ZERO Three.js / Canvas / DOM imports — safe under `node --experimental-strip-types`.
//
// Architectural & Spatial Invariants:
//   1. Coordinate frame: `five` = { x: 378, z: 49, yaw: Math.atan2(-0.77, -0.638) }
//        +v = WNW (out of front entrance toward forecourt & Whity Sunny Terrace)
//        -v = ESE (deeper into HEP FIVE)
//        +u = SSW (toward HEP NAVIO / angled south exterior wall)
//        -u = NNE (toward north facade & rotating 52-cabin red Ferris wheel)
//   2. ALL interior walkable slabs inset >= 1.85 m inside `fivePlan` (well clear
//      of `hep.ts` 1.08 m exterior wall & `mallFacades` 1.852 m collider).
//   3. Locked handshake with `w5-east-lifts` (#89) `hepFiveGlassLift` (1F–7F):
//        - Combined twin shaft box: five local u ∈ [-13.90, -9.00], v ∈ [-4.50, -2.10]
//        - Open walkable lobby (1F–7F): u ∈ [-14.2, -8.8], v ∈ [-8.2, -4.5]
//        - Active Car A landing: (-10.20, -5.95); B1 unaffected (starts at 1F).
//   4. Open 6-storey Red-Whale Atrium (1F–6F):
//        - 2F–6F walkable U-shaped ring gallery wraps cleanly around the whale
//          void [6.2, -2.0] -> [3.9, -20.5] -> [-6.6, -20.5] -> [-6.6, -2.0],
//          preserving >= 2.65 m south balcony width & >= 0.75 m clearance to all
//          whale hull/fin geometry in `hep.ts`.
//        - 7F spans over the atrium; 3 sleek circular cafe cable-anchor islands
//          sheath `hep.ts`'s 6 whale cables at (±0.64, -5.5 / -10.0 / -16.2).
//   5. 7F Ferris Wheel safety boundary:
//        - Rotating 52-cabin wheel in `hep.ts` has axle (418.65, 49.65), y = 68.5,
//          r = 37.5, lowest gondola y ≈ 28.29..30.48 at rz = 0.
//        - Entire 7F walkable polygon stays strictly at axle rz >= +3.50 behind
//          a full-height clear-glass safety barrier + luminous floor trough;
//          gondolas remain strictly non-enterable.
//   6. B1F (`y = -6`) uses `style: 'mall'` and welds directly into Whity Sunny
//      Terrace through `portalHepFiveB1` (0 overlap with Whity fixtures).
//   7. Ceiling clearance rule: every visual ceiling top < nextFloorY - 0.549.
//   8. HUD Floor Anchor Rule: >= 1 floor-anchor pin WITHOUT `arrival` box on
//      EVERY floor (B1, 1F, 2F, 3F, 4F, 5F, 6F, 7F).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export const HEP_FIVE_SITE = five
export const HEP_FERRIS_AXLE = {
  x: 418.65,
  z: 49.65,
  yaw: -Math.atan2(35.1, 70.8),
} as const

export const HEP_FIVE_LEVELS = {
  B1: -6,
  F1: 0,
  F2: 6,
  F3: 12,
  F4: 15,
  F5: 18,
  F6: 22,
  F7: 26,
} as const

export type HepFiveFloorY = -6 | 0 | 6 | 12 | 15 | 18 | 22 | 26
export type HepFiveFaceDir = '+u' | '-u' | '+v' | '-v'

export const HEP_FIVE_ALL_FLOORS: readonly HepFiveFloorY[] = [-6, 0, 6, 12, 15, 18, 22, 26]
export const HEP_FIVE_ATRIUM_RING_FLOORS: readonly HepFiveFloorY[] = [6, 12, 15, 18, 22]

export type HepFiveCeilSpec = {
  readonly floorY: HepFiveFloorY
  readonly label: 'B1' | '1F' | '2F' | '3F' | '4F' | '5F' | '6F' | '7F'
  readonly ceilY: number
  readonly visualTopY: number
  readonly cameraClear: number
  readonly cameraTopY: number
  readonly maxShopH: number
}

export const HEP_FIVE_CEIL_SPECS: Readonly<Record<HepFiveFloorY, HepFiveCeilSpec>> = {
  [-6]: {
    floorY: -6,
    label: 'B1',
    ceilY: -1.82,
    visualTopY: -0.6,
    cameraClear: 4.18,
    cameraTopY: -0.6,
    maxShopH: 4.06,
  },
  0: {
    floorY: 0,
    label: '1F',
    ceilY: 5.08,
    visualTopY: 5.42,
    cameraClear: 5.08,
    cameraTopY: 5.42,
    maxShopH: 4.92,
  },
  6: {
    floorY: 6,
    label: '2F',
    ceilY: 11.08,
    visualTopY: 11.42,
    cameraClear: 5.08,
    cameraTopY: 11.42,
    maxShopH: 4.92,
  },
  12: {
    floorY: 12,
    label: '3F',
    ceilY: 14.32,
    visualTopY: 14.44,
    cameraClear: 2.45,
    cameraTopY: 14.95,
    maxShopH: 2.24,
  },
  15: {
    floorY: 15,
    label: '4F',
    ceilY: 17.32,
    visualTopY: 17.44,
    cameraClear: 2.45,
    cameraTopY: 17.95,
    maxShopH: 2.24,
  },
  18: {
    floorY: 18,
    label: '5F',
    ceilY: 21.12,
    visualTopY: 21.42,
    cameraClear: 3.12,
    cameraTopY: 21.42,
    maxShopH: 3.0,
  },
  22: {
    floorY: 22,
    label: '6F',
    ceilY: 25.12,
    visualTopY: 25.42,
    cameraClear: 3.12,
    cameraTopY: 25.42,
    maxShopH: 3.0,
  },
  26: {
    floorY: 26,
    label: '7F',
    ceilY: 30.8,
    visualTopY: 31.15,
    cameraClear: 4.7,
    cameraTopY: 31.15,
    maxShopH: 4.45,
  },
}

const cosFive = Math.cos(five.yaw)
const sinFive = Math.sin(five.yaw)

export function hepFiveToWorld(u: number, v: number): Point {
  return sitePoint(five, u, v)
}

export function worldToHepFive(x: number, z: number): Point {
  const dx = x - five.x
  const dz = z - five.z
  return [cosFive * dx - sinFive * dz, sinFive * dx + cosFive * dz]
}

export function ferrisToWorld(rx: number, rz: number): Point {
  return localPoint(HEP_FERRIS_AXLE.x, HEP_FERRIS_AXLE.z, HEP_FERRIS_AXLE.yaw, rx, rz)
}

export function ferrisToHepFive(rx: number, rz: number): Point {
  const [wx, wz] = ferrisToWorld(rx, rz)
  const [u, v] = worldToHepFive(wx, wz)
  return [+u.toFixed(3), +v.toFixed(3)]
}

// ============================================================================
// 1. Protected Cores & Canonical Multi-Floor Outlines (five local u, v)
// ============================================================================

/** Locked `hepFiveGlassLift` twin shaft & landing coordinates (`w5-east-lifts` #89). */
export const HEP_FIVE_LIFT_SHAFT_UV = { u0: -13.9, u1: -9.0, v0: -4.5, v1: -2.1 } as const
export const HEP_FIVE_LIFT_HOLE_UV = { u0: -14.0, u1: -8.9, v0: -4.6, v1: -2.0 } as const
export const HEP_FIVE_LIFT_LOBBY_UV = { u0: -14.2, u1: -8.8, v0: -8.2, v1: -4.5 } as const

/** Open 6-storey Red-Whale Atrium void (tapered south edge mirrors angled south wall). */
export const HEP_FIVE_ATRIUM_VOID_UV: readonly Point[] = [
  [6.2, -2.0],
  [3.9, -20.5],
  [-6.6, -20.5],
  [-6.6, -2.0],
]

/** 3 walkable atrium balustrade runs on 2F–6F (South, Rear, North). */
export const HEP_FIVE_ATRIUM_RAILS_UV: readonly (readonly [Point, Point])[] = [
  [
    [6.2, -2.0],
    [3.9, -20.5],
  ],
  [
    [3.9, -20.5],
    [-6.6, -20.5],
  ],
  [
    [-6.6, -20.5],
    [-6.6, -2.0],
  ],
]

/** 4 iconic white cylindrical atrium mega-columns aligned across 1F–6F. */
export const HEP_FIVE_ATRIUM_COLUMNS_UV: readonly Point[] = [
  [-7.25, -11.4],
  [-7.25, -20.4],
  [4.55, -20.4],
  [5.75, -11.4],
]

/** Main interior footprint for 1F (`y = 0`), inset >= 1.91 m inside `fivePlan`. */
export const HEP_FIVE_1F_UV: readonly Point[] = [
  [10.9, -2.0],
  [-20.0, -2.0],
  [-28.0, -10.5],
  [-28.0, -42.5],
  [-24.4, -43.5],
  [-0.5, -48.6],
]

/** 1F visual overlay & ceiling outline (indented cleanly around `hepFiveGlassLift` shaft). */
export const HEP_FIVE_1F_VISUAL_UV: readonly Point[] = [
  [10.9, -2.0],
  [-8.9, -2.0],
  [-8.9, -4.6],
  [-14.0, -4.6],
  [-14.0, -2.0],
  [-20.0, -2.0],
  [-28.0, -10.5],
  [-28.0, -42.5],
  [-24.4, -43.5],
  [-0.5, -48.6],
]

/** 2F–6F walkable U-shaped ring outline wrapping the Red-Whale Atrium void. */
export const HEP_FIVE_RING_UV: readonly Point[] = [
  [10.9, -2.0],
  [6.2, -2.0],
  [3.9, -20.5],
  [-6.6, -20.5],
  [-6.6, -2.0],
  [-20.0, -2.0],
  [-28.0, -10.5],
  [-28.0, -42.5],
  [-24.4, -43.5],
  [-0.5, -48.6],
]

/** 2F–6F visual floor & 1F–5F ceiling outline (indented around both Atrium void & Glass Lift shaft). */
export const HEP_FIVE_RING_VISUAL_UV: readonly Point[] = [
  [10.9, -2.0],
  [6.2, -2.0],
  [3.9, -20.5],
  [-6.6, -20.5],
  [-6.6, -2.0],
  [-8.9, -2.0],
  [-8.9, -4.6],
  [-14.0, -4.6],
  [-14.0, -2.0],
  [-20.0, -2.0],
  [-28.0, -10.5],
  [-28.0, -42.5],
  [-24.4, -43.5],
  [-0.5, -48.6],
]

/** Exact seam points on Whity Sunny Terrace's eastern stub edge behind `portalHepFiveB1`. */
export const WHITY_SEAM_SOUTH_UV: Point = [-5.4, 11.77]
export const WHITY_SEAM_NORTH_UV: Point = [-8.42, 20.35]

/**
 * B1F walkable polygon (`style: 'mall'`): extends 2.5 m inside Whity Sunny Terrace's
 * subway stub behind `portalHepFiveB1` (strictly clear of both portal piers & Petit Champs)
 * so `bake` pc.union/difference welds seamlessly with zero step or gap.
 */
export const HEP_FIVE_B1_WALK_UV: readonly Point[] = [
  [10.9, -2.0],
  [-3.2, -2.0],
  [-5.1, 11.0],
  [-3.04, 12.6],
  [-6.06, 21.18],
  [-8.55, 20.3],
  [-10.8, 13.8],
  [-12.2, -2.0],
  [-20.0, -2.0],
  [-28.0, -10.5],
  [-28.0, -42.5],
  [-24.4, -43.5],
  [-0.5, -48.6],
]

/**
 * B1F interior finish & wall polygon stopping cleanly along Whity's stub edge
 * (`WHITY_SEAM_SOUTH_UV -> WHITY_SEAM_NORTH_UV`) so visual floor overlays & ceilings
 * have zero z-fighting with Whity Sunny Terrace. Edge index 2 is the open Whity doorway!
 */
export const HEP_FIVE_B1_INTERIOR_UV: readonly Point[] = [
  [10.9, -2.0],
  [-3.2, -2.0],
  WHITY_SEAM_SOUTH_UV,
  WHITY_SEAM_NORTH_UV,
  [-10.8, 13.8],
  [-12.2, -2.0],
  [-20.0, -2.0],
  [-28.0, -10.5],
  [-28.0, -42.5],
  [-24.4, -43.5],
  [-0.5, -48.6],
]

/** 7F Ferris wheel full-height glass safety barrier endpoints along `axle rz = +3.50`. */
export const FERRIS_BARRIER_FRONT_UV: Point = ferrisToHepFive(-18.0, 3.5)
export const FERRIS_BARRIER_REAR_UV: Point = ferrisToHepFive(11.5, 3.5)
export const FERRIS_SKYLIGHT_FRONT_UV: Point = ferrisToHepFive(-18.0, 9.2)
export const FERRIS_SKYLIGHT_REAR_UV: Point = ferrisToHepFive(11.5, 9.2)

/** 7F walkable polygon: strictly at `axle rz >= +3.50` behind the glass safety barrier. */
export const HEP_FIVE_7F_UV: readonly Point[] = [
  [10.9, -2.0],
  [-14.8, -2.0],
  FERRIS_BARRIER_FRONT_UV,
  FERRIS_BARRIER_REAR_UV,
  [-0.5, -48.6],
]

/** 7F visual floor overlay outline (indented cleanly around `hepFiveGlassLift` shaft). */
export const HEP_FIVE_7F_VISUAL_UV: readonly Point[] = [
  [10.9, -2.0],
  [-8.9, -2.0],
  [-8.9, -4.6],
  [-14.0, -4.6],
  [-14.0, -2.0],
  [-14.8, -2.0],
  FERRIS_BARRIER_FRONT_UV,
  FERRIS_BARRIER_REAR_UV,
  [-0.5, -48.6],
]

/**
 * 7F solid TAMLO ceiling outline (`y = 30.80`): stops back at `axle rz = +9.2` so the
 * Ferris Wheel Boarding Lobby and TAMLO Stepped Stadium Lounge open upward under a
 * panoramic skylight directly toward the rotating red Ferris wheel trusses & gondolas.
 */
export const HEP_FIVE_7F_SOLID_CEIL_UV: readonly Point[] = [
  [10.9, -2.0],
  [-8.9, -2.0],
  [-8.9, -4.6],
  [-14.0, -4.6],
  [-14.0, -2.0],
  [-14.8, -2.0],
  FERRIS_SKYLIGHT_FRONT_UV,
  FERRIS_SKYLIGHT_REAR_UV,
  [-0.5, -48.6],
]

// ============================================================================
// 2. Paired Crossed Escalator Core (B1 <-> 1F <-> 2F <-> 3F <-> 4F <-> 5F <-> 6F <-> 7F)
// ============================================================================

export type HepFiveEscalatorSpec = {
  readonly id: string
  readonly fromY: HepFiveFloorY
  readonly toY: HepFiveFloorY
  readonly fromFloor: string
  readonly toFloor: string
  readonly u: number
  readonly v0: number
  readonly v1: number
  readonly w: number
  /** Well rectangle in `five` local (u, v) cut from upper floor visual slab & lower ceiling. */
  readonly wellUV: { readonly u0: number; readonly u1: number; readonly v0: number; readonly v1: number }
}

function escSpec(
  id: string,
  fromY: HepFiveFloorY,
  toY: HepFiveFloorY,
  fromFloor: string,
  toFloor: string,
  u: number,
  v0: number,
  v1: number,
  w = 1.75,
): HepFiveEscalatorSpec {
  return {
    id,
    fromY,
    toY,
    fromFloor,
    toFloor,
    u,
    v0,
    v1,
    w,
    wellUV: {
      u0: u - w,
      u1: u + w,
      v0: Math.min(v0, v1),
      v1: Math.max(v0, v1),
    },
  }
}

export const hepFiveEscalators: readonly HepFiveEscalatorSpec[] = [
  escSpec('hepEscB1to1F', -6, 0, 'B1', '1F', -10.5, -36.0, -23.0),
  escSpec('hepEsc1Fto2F', 0, 6, '1F', '2F', -4.5, -23.0, -36.0),
  escSpec('hepEsc2Fto3F', 6, 12, '2F', '3F', -10.5, -36.0, -23.0),
  escSpec('hepEsc3Fto4F', 12, 15, '3F', '4F', -4.5, -23.5, -30.7),
  escSpec('hepEsc4Fto5F', 15, 18, '4F', '5F', -10.5, -30.7, -23.5),
  escSpec('hepEsc5Fto6F', 18, 22, '5F', '6F', -4.5, -23.5, -32.5),
  escSpec('hepEsc6Fto7F', 22, 26, '6F', '7F', -10.5, -32.5, -23.5),
]

// ============================================================================
// 3. Structured Shopfronts & Architectural Hero Fixtures (B1F–7F)
// ============================================================================

export type HepFiveShopStyle =
  | 'taxFreeBlue'
  | 'cosmeticsPink'
  | 'chiikawaKawaii'
  | 'fashionWarm'
  | 'fashionClean'
  | 'shoeCoral'
  | 'beamsBrick'
  | 'sheltterDark'
  | 'streetYellow'
  | 'modeMono'
  | 'seoulBeige'
  | 'accessoryGold'
  | 'nikoTimber'
  | 'brutalistSteel'
  | 'neonVintage'
  | 'munyugurumiPatio'
  | 'dressChampagne'
  | 'starbucksGreen'
  | 'boxCafeWhite'
  | 'maruburgBlack'
  | 'pomuAmber'
  | 'cheeseHoney'
  | 'marionPink'

export type HepFiveShopSpec = {
  readonly id: string
  readonly y: HepFiveFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly style: HepFiveShopStyle
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  readonly front: HepFiveFaceDir
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly staffed?: boolean
  readonly staffRole?: 'food' | 'retail'
}

export type HepFiveFixtureKind =
  | 'taxFreeCounter'
  | 'infoCounter1F'
  | 'munyugurumiIsland'
  | 'munyugurumiStandee'
  | 'tamloNeonBar'
  | 'tamloCableIsland'
  | 'tamloStadiumTier1'
  | 'tamloStadiumTier2'
  | 'ferrisTicketBooth'
  | 'ferrisWaitingBench'
  | 'atriumBench'
  | 'tamloBistroTable'

export type HepFiveFixtureSpec = {
  readonly id: string
  readonly y: HepFiveFloorY
  readonly kind: HepFiveFixtureKind
  /** Frame: 'five' (default) or 'ferris' (axle-aligned for 7F wheel deck & TAMLO steps). */
  readonly frame: 'five' | 'ferris'
  readonly a0: number
  readonly a1: number
  readonly b0: number
  readonly b1: number
  readonly height: number
  readonly front: HepFiveFaceDir
  readonly title?: string
  readonly sub?: string
  readonly staffed?: boolean
  readonly staffRole?: 'food' | 'retail'
}

const H = HEP_FIVE_CEIL_SPECS

export const hepFiveShops: readonly HepFiveShopSpec[] = [
  // -------------------- B1F (y = -6, maxShopH = 4.06) --------------------
  {
    id: 'b1AinzTulpe',
    y: -6,
    title: 'AINZ&TULPE',
    jp: 'アインズ&トルペ',
    sub: 'COSMETICS & BEAUTY',
    style: 'cosmeticsPink',
    u0: -26.8,
    u1: -19.2,
    v0: -24.5,
    v1: -12.0,
    height: 3.96,
    front: '+u',
    bg: '#ffffff',
    fg: '#d81b60',
    accent: '#f48fb1',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'b1Chiikawa',
    y: -6,
    title: 'magical chiikawa store',
    jp: 'まじかるちいかわストア',
    sub: 'OFFICIAL CHARACTER SHOP',
    style: 'chiikawaKawaii',
    u0: -26.8,
    u1: -19.2,
    v0: -38.0,
    v1: -26.2,
    height: 3.96,
    front: '+u',
    bg: '#fff0f6',
    fg: '#c2185b',
    accent: '#ff80ab',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'b1RetroGirl',
    y: -6,
    title: 'RETRO GIRL',
    jp: 'レトロガール',
    sub: 'GIRLY CASUAL FASHION',
    style: 'fashionWarm',
    u0: 1.4,
    u1: 5.0,
    v0: -24.0,
    v1: -13.0,
    height: 3.96,
    front: '-u',
    bg: '#f7efe6',
    fg: '#4a3529',
    accent: '#c87f5a',
  },
  {
    id: 'b1Archives',
    y: -6,
    title: 'archives',
    jp: 'アルシーヴ',
    sub: 'FEMININE DAILY WEAR',
    style: 'fashionClean',
    u0: -7.5,
    u1: -0.6,
    v0: -46.8,
    v1: -42.5,
    height: 3.96,
    front: '+v',
    bg: '#ece8df',
    fg: '#33302c',
    accent: '#9ca894',
  },
  {
    id: 'b1OrientalTraffic',
    y: -6,
    title: 'ORiental TRaffic',
    jp: 'オリエンタルトラフィック',
    sub: 'LADIES SHOES & BOOTS',
    style: 'shoeCoral',
    u0: -23.0,
    u1: -14.2,
    v0: -42.6,
    v1: -39.4,
    height: 3.96,
    front: '+v',
    bg: '#d9483b',
    fg: '#ffffff',
    accent: '#ffd0c4',
  },

  // -------------------- 1F (y = 0, maxShopH = 4.92) --------------------
  {
    id: 'f1BeamsStreet',
    y: 0,
    title: 'BEAMS STREET',
    jp: 'ビームス ストリート 梅田',
    sub: 'FLAGSHIP SELECT SHOP · 1F',
    style: 'beamsBrick',
    u0: -26.8,
    u1: -19.0,
    v0: -23.8,
    v1: -11.4,
    height: 4.84,
    front: '+u',
    bg: '#2b2420',
    fg: '#ffffff',
    accent: '#f06423',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'f1Sheltter',
    y: 0,
    title: "SHEL'TTER",
    jp: 'シェルター',
    sub: 'SELECT FASHION BOUTIQUE',
    style: 'sheltterDark',
    u0: -26.8,
    u1: -19.0,
    v0: -38.0,
    v1: -25.8,
    height: 4.84,
    front: '+u',
    bg: '#181a1e',
    fg: '#f8f5ef',
    accent: '#d6c39c',
  },
  {
    id: 'f1CommonGull',
    y: 0,
    title: 'common gull products',
    jp: 'コモンガルプロダクツ',
    sub: 'CONTEMPORARY STREETWEAR',
    style: 'fashionClean',
    u0: -2.2,
    u1: 1.0,
    v0: -41.0,
    v1: -31.5,
    height: 4.84,
    front: '-u',
    bg: '#f2f1ed',
    fg: '#1f2226',
    accent: '#6c7a89',
  },
  {
    id: 'f1DrMartens',
    y: 0,
    title: 'Dr. Martens',
    jp: 'ドクターマーチン',
    sub: 'BOOTS & FOOTWEAR',
    style: 'sheltterDark',
    u0: -23.0,
    u1: -14.2,
    v0: -42.6,
    v1: -39.4,
    height: 4.84,
    front: '+v',
    bg: '#141416',
    fg: '#ffd22b',
    accent: '#ffd22b',
  },
  {
    id: 'f1Emoda',
    y: 0,
    title: 'EMODA',
    jp: 'エモダ',
    sub: 'MODE & STREET',
    style: 'modeMono',
    u0: -11.5,
    u1: -2.8,
    v0: -45.7,
    v1: -42.3,
    height: 4.84,
    front: '+v',
    bg: '#f5f3ee',
    fg: '#18181c',
    accent: '#2c2c34',
  },

  // -------------------- 2F (y = 6, maxShopH = 4.92) --------------------
  {
    id: 'f2SuperSpinns',
    y: 6,
    title: 'SUPER SPINNS',
    jp: 'スーパースピンズ',
    sub: 'YOUTH STREET & VINTAGE',
    style: 'streetYellow',
    u0: -26.8,
    u1: -18.8,
    v0: -24.0,
    v1: -11.5,
    height: 4.84,
    front: '+u',
    bg: '#ffd426',
    fg: '#161618',
    accent: '#e01229',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'f2Emoda',
    y: 6,
    title: 'EMODA',
    jp: 'エモダ 2F',
    sub: 'MONOCHROME MODE',
    style: 'modeMono',
    u0: -26.8,
    u1: -18.8,
    v0: -38.0,
    v1: -26.0,
    height: 4.84,
    front: '+u',
    bg: '#1b1b1f',
    fg: '#ffffff',
    accent: '#d6d8de',
  },
  {
    id: 'f2Moussy',
    y: 6,
    title: 'MOUSSY',
    jp: 'マウジー',
    sub: 'DENIM & STREET STYLE',
    style: 'sheltterDark',
    u0: -2.2,
    u1: 1.0,
    v0: -41.0,
    v1: -31.5,
    height: 4.84,
    front: '-u',
    bg: '#212328',
    fg: '#f7f5f0',
    accent: '#c2a678',
  },
  {
    id: 'f2Resexxy',
    y: 6,
    title: 'RESEXXY',
    jp: 'リゼクシー',
    sub: 'GLAMOROUS MODE',
    style: 'fashionWarm',
    u0: -23.0,
    u1: -14.2,
    v0: -42.6,
    v1: -39.4,
    height: 4.84,
    front: '+v',
    bg: '#efe7dd',
    fg: '#2e2420',
    accent: '#b48a64',
  },
  {
    id: 'f2Dazzlin',
    y: 6,
    title: 'dazzlin',
    jp: 'ダズリン',
    sub: 'SWEET FEMININE',
    style: 'fashionClean',
    u0: -11.5,
    u1: -2.8,
    v0: -45.7,
    v1: -42.3,
    height: 4.84,
    front: '+v',
    bg: '#faf4f0',
    fg: '#5c3c40',
    accent: '#e2a3b0',
  },

  // -------------------- 3F (y = 12, maxShopH = 2.24) --------------------
  {
    id: 'f3RayCassin',
    y: 12,
    title: 'RAY CASSIN',
    jp: 'レイカズン',
    sub: 'NATURAL CASUAL',
    style: 'fashionWarm',
    u0: -26.8,
    u1: -18.8,
    v0: -24.0,
    v1: -11.5,
    height: H[12].maxShopH,
    front: '+u',
    bg: '#f2e8dc',
    fg: '#423228',
    accent: '#c58e6e',
  },
  {
    id: 'f3Beidelli',
    y: 12,
    title: 'BEIDELLI',
    jp: 'ベイデリー',
    sub: 'SEOUL TREND FASHION',
    style: 'seoulBeige',
    u0: -26.8,
    u1: -18.8,
    v0: -38.0,
    v1: -26.0,
    height: H[12].maxShopH,
    front: '+u',
    bg: '#e8e0d4',
    fg: '#1f1d1b',
    accent: '#232325',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'f3Ingni',
    y: 12,
    title: 'INGNI',
    jp: 'イング',
    sub: 'SWEET CASUAL',
    style: 'fashionClean',
    u0: -2.2,
    u1: 1.0,
    v0: -41.0,
    v1: -31.5,
    height: H[12].maxShopH,
    front: '-u',
    bg: '#fff8f6',
    fg: '#3c2b30',
    accent: '#e0899c',
  },
  {
    id: 'f3MajesticLegon',
    y: 12,
    title: 'MAJESTIC LEGON',
    jp: 'マジェスティックレゴン',
    sub: 'GIRLY WARDROBE',
    style: 'fashionWarm',
    u0: -23.0,
    u1: -14.2,
    v0: -42.6,
    v1: -39.4,
    height: H[12].maxShopH,
    front: '+v',
    bg: '#f5ece4',
    fg: '#553a34',
    accent: '#d6a498',
  },
  {
    id: 'f3NiceClaup',
    y: 12,
    title: 'one after another NICE CLAUP',
    jp: 'ナイスクラップ',
    sub: 'TREND APPAREL',
    style: 'fashionClean',
    u0: -11.5,
    u1: -2.8,
    v0: -45.7,
    v1: -42.3,
    height: H[12].maxShopH,
    front: '+v',
    bg: '#f7f3ed',
    fg: '#3a302d',
    accent: '#c4a68e',
  },

  // -------------------- 4F (y = 15, maxShopH = 2.24) --------------------
  {
    id: 'f4Lattice',
    y: 15,
    title: 'Lattice',
    jp: 'ラティス',
    sub: 'ACCESSORIES & BAGS',
    style: 'accessoryGold',
    u0: -26.8,
    u1: -18.8,
    v0: -24.0,
    v1: -11.5,
    height: H[15].maxShopH,
    front: '+u',
    bg: '#fbf7f0',
    fg: '#4c3c2c',
    accent: '#d2b274',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'f4NikoAnd',
    y: 15,
    title: 'niko and ...',
    jp: 'ニコアンド',
    sub: 'FASHION & LIFESTYLE GOODS',
    style: 'nikoTimber',
    u0: -26.8,
    u1: -18.8,
    v0: -38.0,
    v1: -26.0,
    height: H[15].maxShopH,
    front: '+u',
    bg: '#233c36',
    fg: '#fbf6e6',
    accent: '#c59768',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'f4Wego',
    y: 15,
    title: 'WEGO',
    jp: 'ウィゴー',
    sub: 'TOKYO STREET STYLE',
    style: 'streetYellow',
    u0: -2.2,
    u1: 1.0,
    v0: -41.0,
    v1: -31.5,
    height: H[15].maxShopH,
    front: '-u',
    bg: '#e62429',
    fg: '#ffffff',
    accent: '#ffd43b',
  },
  {
    id: 'f4ThreeCoins',
    y: 15,
    title: '3COINS+plus',
    jp: 'スリーコインズプラス',
    sub: 'DAILY GOODS & LIFESTYLE',
    style: 'fashionClean',
    u0: -23.0,
    u1: -14.2,
    v0: -42.6,
    v1: -39.4,
    height: H[15].maxShopH,
    front: '+v',
    bg: '#f2f0ec',
    fg: '#2c3035',
    accent: '#6abf9a',
  },
  {
    id: 'f4Mystic',
    y: 15,
    title: 'mystic',
    jp: 'ミスティック',
    sub: 'CASUAL CHIC',
    style: 'seoulBeige',
    u0: -11.5,
    u1: -2.8,
    v0: -45.7,
    v1: -42.3,
    height: H[15].maxShopH,
    front: '+v',
    bg: '#ebe4da',
    fg: '#342d28',
    accent: '#a99178',
  },

  // -------------------- 5F (y = 18, maxShopH = 3.00) --------------------
  {
    id: 'f5Chikashitsu',
    y: 18,
    title: 'Chikashitsu +',
    jp: 'チカシツプラス',
    sub: 'SEOUL UNISEX STREETWEAR',
    style: 'brutalistSteel',
    u0: -26.8,
    u1: -18.8,
    v0: -24.0,
    v1: -11.5,
    height: 2.94,
    front: '+u',
    bg: '#26292e',
    fg: '#f2f4f7',
    accent: '#8f98a6',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'f5MeltingPot',
    y: 18,
    title: 'MELTING POT',
    jp: 'メルティングポット',
    sub: 'VINTAGE & SELECT STREET',
    style: 'neonVintage',
    u0: -26.8,
    u1: -18.8,
    v0: -38.0,
    v1: -26.0,
    height: 2.94,
    front: '+u',
    bg: '#1c1826',
    fg: '#ff66d9',
    accent: '#4deeea',
  },
  {
    id: 'f5Pressing',
    y: 18,
    title: 'PRESSING',
    jp: 'プレッシング',
    sub: 'KOREAN STREET SELECT',
    style: 'brutalistSteel',
    u0: -2.2,
    u1: 1.0,
    v0: -41.0,
    v1: -31.5,
    height: 2.94,
    front: '-u',
    bg: '#1d1f24',
    fg: '#ffffff',
    accent: '#e01229',
  },
  {
    id: 'f5Agem9',
    y: 18,
    title: "A'GEM/9",
    jp: 'エージェムナイン',
    sub: 'SUBCULTURE STREET',
    style: 'neonVintage',
    u0: -23.0,
    u1: -14.2,
    v0: -42.6,
    v1: -39.4,
    height: 2.94,
    front: '+v',
    bg: '#1a1820',
    fg: '#f4f0ff',
    accent: '#a970ff',
  },
  {
    id: 'f5Xgirl',
    y: 18,
    title: 'X-girl',
    jp: 'エックスガール',
    sub: 'REAL GIRLS CLOTHING',
    style: 'sheltterDark',
    u0: -11.5,
    u1: -2.8,
    v0: -45.7,
    v1: -42.3,
    height: 2.94,
    front: '+v',
    bg: '#14171c',
    fg: '#ffffff',
    accent: '#ff4f79',
  },

  // -------------------- 6F (y = 22, maxShopH = 3.00) --------------------
  {
    id: 'f6Munyugurumi',
    y: 22,
    title: 'Munyugurumi Patio',
    jp: 'むにゅぐるみパティオ',
    sub: 'KThingS CHARACTER PLUSH & GOODS',
    style: 'munyugurumiPatio',
    u0: -26.8,
    u1: -20.2,
    v0: -24.5,
    v1: -11.5,
    height: 2.94,
    front: '+u',
    bg: '#f2e4ff',
    fg: '#5e3c82',
    accent: '#ff8ec8',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'f6Luluti',
    y: 22,
    title: 'LULUTI',
    jp: 'ルルティ',
    sub: 'PARTY DRESS RENTAL SALON',
    style: 'dressChampagne',
    u0: -26.8,
    u1: -19.2,
    v0: -38.0,
    v1: -26.2,
    height: 2.94,
    front: '+u',
    bg: '#f7efe8',
    fg: '#52403a',
    accent: '#d8b494',
  },
  {
    id: 'f6Maimu',
    y: 22,
    title: 'MAIMU HAKAMA',
    jp: 'マイム 袴レンタル',
    sub: 'GRADUATION HAKAMA & KIMONO',
    style: 'fashionWarm',
    u0: -2.2,
    u1: 1.0,
    v0: -41.0,
    v1: -31.5,
    height: 2.94,
    front: '-u',
    bg: '#f7e6ea',
    fg: '#7a283b',
    accent: '#d46b84',
  },
  {
    id: 'f6CharacterPop',
    y: 22,
    title: 'CHARACTER GOODS GALLERY',
    jp: 'キャラクター雑貨ギャラリー',
    sub: 'ANIME · PLUSH · CAPSULE TOYS',
    style: 'chiikawaKawaii',
    u0: -23.0,
    u1: -14.2,
    v0: -42.6,
    v1: -39.4,
    height: 2.94,
    front: '+v',
    bg: '#eaf7ff',
    fg: '#215880',
    accent: '#5bc0eb',
  },
  {
    id: 'f6KawaiiSweets',
    y: 22,
    title: 'KAWAII GOODS STUDIO',
    jp: 'カワイイ雑貨スタジオ',
    sub: 'GIFT · STATIONERY · PHOTO',
    style: 'accessoryGold',
    u0: -11.5,
    u1: -2.8,
    v0: -45.7,
    v1: -42.3,
    height: 2.94,
    front: '+v',
    bg: '#fff3f8',
    fg: '#6b2c4e',
    accent: '#ff9bc2',
  },

  // -------------------- 7F TAMLO Food Floor (y = 26, maxShopH = 4.45) --------------------
  {
    id: 'f7Starbucks',
    y: 26,
    title: 'STARBUCKS',
    jp: 'スターバックス コーヒー',
    sub: 'COFFEE · ESPRESSO · TAMLO 7F',
    style: 'starbucksGreen',
    u0: 4.0,
    u1: 8.5,
    v0: -9.8,
    v1: -2.6,
    height: 4.35,
    front: '-u',
    bg: '#00704a',
    fg: '#ffffff',
    accent: '#cba258',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'f7BoxCafe',
    y: 26,
    title: 'BOX cafe&space',
    jp: 'ボックス カフェアンドスペース',
    sub: 'COLLABORATION THEME CAFE',
    style: 'boxCafeWhite',
    u0: -5.8,
    u1: 2.4,
    v0: -4.8,
    v1: -2.4,
    height: 4.35,
    front: '-v',
    bg: '#f7f5f0',
    fg: '#222428',
    accent: '#ff7fb0',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'f7Maruburg',
    y: 26,
    title: 'ハンバーグキッチン マルバーグ',
    jp: 'ハンバーグキッチン マルバーグ',
    sub: 'HAMBURG STEAK KITCHEN · TAMLO',
    style: 'maruburgBlack',
    u0: 2.2,
    u1: 6.2,
    v0: -19.2,
    v1: -11.4,
    height: 4.35,
    front: '-u',
    bg: '#1c1b1a',
    fg: '#ffffff',
    accent: '#e08b3e',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'f7Pomunoki',
    y: 26,
    title: 'ポムの樹',
    jp: '創作オムライス ポムの樹',
    sub: 'OMURICE & WESTERN DINING',
    style: 'pomuAmber',
    u0: 0.2,
    u1: 3.9,
    v0: -28.8,
    v1: -21.0,
    height: 4.35,
    front: '-u',
    bg: '#8a231c',
    fg: '#fff7e6',
    accent: '#f0b849',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'f7CheeseHoney',
    y: 26,
    title: 'Cheeseとはちみつ',
    jp: 'Cheeseとはちみつ',
    sub: 'CHEESE & HONEY SWEETS CAFE',
    style: 'cheeseHoney',
    u0: -2.2,
    u1: 1.5,
    v0: -38.6,
    v1: -30.8,
    height: 4.35,
    front: '-u',
    bg: '#f7c948',
    fg: '#3c260d',
    accent: '#ffffff',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'f7MarionCrepes',
    y: 26,
    title: 'マリオンクレープ',
    jp: 'マリオンクレープ HEP FIVE店',
    sub: 'HARAJUKU CREPES & SWEETS',
    style: 'marionPink',
    u0: -9.8,
    u1: -2.2,
    v0: -46.0,
    v1: -42.6,
    height: 4.35,
    front: '+v',
    bg: '#f26a8d',
    fg: '#ffffff',
    accent: '#ffe3ec',
    staffed: true,
    staffRole: 'food',
  },
]

// ============================================================================
// 4. Architectural Hero Fixtures, Counters, Benches & 7F Landmarks
// ============================================================================

export const hepFiveFixtures: readonly HepFiveFixtureSpec[] = [
  // B1F Global Blue TAX-FREE COUNTER (bright arrival concourse facing Whity Sunny Terrace entry)
  {
    id: 'b1TaxFreeCounter',
    y: -6,
    kind: 'taxFreeCounter',
    frame: 'five',
    a0: 1.4,
    a1: 7.4,
    b0: -9.6,
    b1: -5.8,
    height: 3.1,
    front: '-u',
    title: 'TAX-FREE COUNTER · Global Blue',
    sub: '免税カウンター / Enjoy the journey',
    staffed: true,
    staffRole: 'retail',
  },

  // 1F INFORMATION Counter centered at (-6.8, -5.2) — clear of Glass Lift lobby & 1F entrance
  {
    id: 'f1InfoCounter',
    y: 0,
    kind: 'infoCounter1F',
    frame: 'five',
    a0: -7.7,
    a1: -5.9,
    b0: -6.3,
    b1: -4.1,
    height: 2.35,
    front: '+u',
    title: 'INFORMATION',
    sub: 'インフォメーション · 1F',
    staffed: true,
    staffRole: 'retail',
  },

  // 3F & 5F Atrium Overlook Seating Benches facing the Red Whale sculpture
  {
    id: 'f3AtriumBench',
    y: 12,
    kind: 'atriumBench',
    frame: 'five',
    a0: -14.8,
    a1: -13.9,
    b0: -18.2,
    b1: -13.4,
    height: 0.48,
    front: '+u',
  },
  {
    id: 'f5AtriumBench',
    y: 18,
    kind: 'atriumBench',
    frame: 'five',
    a0: -14.8,
    a1: -13.9,
    b0: -18.2,
    b1: -13.4,
    height: 0.48,
    front: '+u',
  },

  // 6F Munyugurumi Patio freestanding plush display island & portrait LED standee
  {
    id: 'f6MunyuIsland',
    y: 22,
    kind: 'munyugurumiIsland',
    frame: 'five',
    a0: -17.6,
    a1: -15.4,
    b0: -21.2,
    b1: -15.2,
    height: 1.55,
    front: '+u',
    title: 'むにゅぐるみパティオ',
    sub: 'KThingS Presents',
  },
  {
    id: 'f6MunyuStandee',
    y: 22,
    kind: 'munyugurumiStandee',
    frame: 'five',
    a0: -17.2,
    a1: -16.2,
    b0: -14.4,
    b1: -13.8,
    height: 1.65,
    front: '+v',
  },
  {
    id: 'f6AtriumBench',
    y: 22,
    kind: 'atriumBench',
    frame: 'five',
    a0: -12.0,
    a1: -11.1,
    b0: -19.2,
    b1: -15.0,
    height: 0.48,
    front: '+u',
  },

  // 7F TAMLO Whale-Cable Anchor Cafe Islands sheathing `hep.ts`'s 6 whale cables at (±0.64, -5.5/-10/-16.2)
  {
    id: 'f7CableIslandFront',
    y: 26,
    kind: 'tamloCableIsland',
    frame: 'five',
    a0: -1.15,
    a1: 1.15,
    b0: -6.1,
    b1: -5.0,
    height: 0.98,
    front: '-u',
  },
  {
    id: 'f7CableIslandMid',
    y: 26,
    kind: 'tamloCableIsland',
    frame: 'five',
    a0: -1.15,
    a1: 1.15,
    b0: -10.55,
    b1: -9.45,
    height: 0.98,
    front: '-u',
  },
  {
    id: 'f7CableIslandRear',
    y: 26,
    kind: 'tamloCableIsland',
    frame: 'five',
    a0: -1.15,
    a1: 1.15,
    b0: -16.75,
    b1: -15.65,
    height: 0.98,
    front: '-u',
  },

  // 7F TAMLO Pink Neon Round Mirror Bar Counter + tucked stainless barstools beside 6F->7F escalator
  {
    id: 'f7TamloNeonBar',
    y: 26,
    kind: 'tamloNeonBar',
    frame: 'five',
    a0: -7.9,
    a1: -6.2,
    b0: -31.8,
    b1: -24.2,
    height: 2.35,
    front: '+u',
    title: 'EAT & MEET TAMLO',
    sub: '7F FOOD FLOOR BAR',
  },

  // 7F TAMLO Round Bistro Cafe Tables + flanking blush chairs opposite the Pink Neon Bar
  {
    id: 'f7TamloTable1',
    y: 26,
    kind: 'tamloBistroTable',
    frame: 'five',
    a0: -4.2,
    a1: -1.8,
    b0: -26.4,
    b1: -25.4,
    height: 0.76,
    front: '-u',
  },
  {
    id: 'f7TamloTable2',
    y: 26,
    kind: 'tamloBistroTable',
    frame: 'five',
    a0: -4.2,
    a1: -1.8,
    b0: -29.6,
    b1: -28.6,
    height: 0.76,
    front: '-u',
  },
  {
    id: 'f7TamloTable3',
    y: 26,
    kind: 'tamloBistroTable',
    frame: 'five',
    a0: -4.2,
    a1: -1.8,
    b0: -14.2,
    b1: -13.2,
    height: 0.76,
    front: '-u',
  },

  // 7F TAMLO White-Tile Stepped Stadium Lounge (aligned parallel to Ferris wheel glass barrier,
  // leaving a generous 2.26 m clear panoramic promenade along rz ∈ [3.59, 5.85] for Recast seating!)
  // Tier 1 (lower bench + oak side tables facing -rz straight at the rotating red Ferris wheel)
  {
    id: 'f7TamloStadiumLower',
    y: 26,
    kind: 'tamloStadiumTier1',
    frame: 'ferris',
    a0: -14.0,
    a1: -5.2,
    b0: 5.85,
    b1: 7.25,
    height: 0.56,
    front: '-v',
  },
  // Tier 2 (elevated white-tile deck + diagonal steel lattice + sculptural `TAM LO` sign)
  {
    id: 'f7TamloStadiumUpper',
    y: 26,
    kind: 'tamloStadiumTier2',
    frame: 'ferris',
    a0: -14.0,
    a1: -5.2,
    b0: 7.3,
    b1: 8.65,
    height: 2.35,
    front: '-v',
    title: 'TAMLO',
    sub: 'EAT & MEET',
  },

  // 7F Ferris Wheel Boarding Lobby Ticket Booth (`¥800 / 15 min` · 観覧車チケット売場)
  {
    id: 'f7FerrisTicketBooth',
    y: 26,
    kind: 'ferrisTicketBooth',
    frame: 'ferris',
    a0: 4.6,
    a1: 9.2,
    b0: 10.6,
    b1: 13.0,
    height: 3.1,
    front: '-v',
    title: 'FERRIS WHEEL TICKET',
    sub: '観覧車チケット売場 · ¥800 / 15 min',
    staffed: true,
    staffRole: 'retail',
  },

  // 7F Ferris Wheel Boarding Waiting Bench facing the passing red gondolas
  {
    id: 'f7FerrisWaitingBench',
    y: 26,
    kind: 'ferrisWaitingBench',
    frame: 'ferris',
    a0: -1.4,
    a1: 2.6,
    b0: 10.8,
    b1: 11.7,
    height: 0.48,
    front: '-v',
  },
]

// ============================================================================
// 5. Floorplan Assembly (Slabs, Escalators, Perimeter Walls, Balustrades,
//    Fixtures, Bilingual Wayfinding Pins & Pedestrian Crowd Lanes)
// ============================================================================

export const hepFivePlan = floorplan()
const f = hepFivePlan.at(five)
const fw = hepFivePlan.at(HEP_FERRIS_AXLE)

// 5A. Walkable Floor Slabs (B1 = 'mall' for seamless Whity weld; 1F–7F = 'gallery')
f.polygon(-6, [...HEP_FIVE_B1_WALK_UV], 'mall')
f.polygon(0, [...HEP_FIVE_1F_UV], 'gallery')
for (const y of HEP_FIVE_ATRIUM_RING_FLOORS) {
  f.polygon(y, [...HEP_FIVE_RING_UV], 'gallery')
}
f.polygon(26, [...HEP_FIVE_7F_UV], 'gallery')

// 5B. All 7 Paired Bidirectional Escalators (B1 <-> 1F <-> 2F <-> 3F <-> 4F <-> 5F <-> 6F <-> 7F)
for (const e of hepFiveEscalators) {
  f.stairs(e.fromY, e.u, e.v0, e.u, e.v1, e.w, 'pair', e.toY - e.fromY)
}
export const hepFiveRamps: readonly Ramp[] = [...hepFivePlan.ramps]

// 5C. Perimeter Enclosure Walls, Atrium Balustrades, Escalator Guardrails & 7F Glass Wheel Barrier
function addSegmentedFrontWall(y: HepFiveFloorY, uStart: number, uEnd: number, h: number, skipRanges: readonly [number, number][]) {
  // uStart > uEnd (travels right-to-left along v = -2.0)
  const cuts = [...skipRanges].sort((a, b) => b[1] - a[1])
  let cursor = uStart
  for (const [lo, hi] of cuts) {
    if (cursor > hi + 0.05) {
      const len = cursor - hi
      f.block(y, (cursor + hi) * 0.5, -1.96, len, 0.22, 0, h)
    }
    cursor = Math.min(cursor, lo)
  }
  if (cursor > uEnd + 0.05) {
    const len = cursor - uEnd
    f.block(y, (cursor + uEnd) * 0.5, -1.96, len, 0.22, 0, h)
  }
}

// B1F perimeter walls (edge index 2 = open Whity Sunny Terrace doorway -> skipped!)
wallRuns([...HEP_FIVE_B1_INTERIOR_UV], (mx, mz, yaw, len, edgeIdx) => {
  if (edgeIdx === 2) return
  f.block(-6, mx, mz, len, 0.22, yaw, 4.1)
})

// 1F perimeter walls (front edge index 0 opens for 1F entrance [-4.7, +4.7] & Glass Lift [-14.0, -8.9])
wallRuns([...HEP_FIVE_1F_UV], (mx, mz, yaw, len, edgeIdx) => {
  if (edgeIdx === 0) {
    addSegmentedFrontWall(0, 10.9, -20.0, 4.95, [
      [-4.7, 4.7],
      [-14.0, -8.9],
    ])
    return
  }
  f.block(0, mx, mz, len, 0.22, yaw, 4.95)
})

// 2F–6F perimeter walls (solid walls on outer edges, 1.12 m glass balustrades on atrium rim edges 1, 2, 3,
// and skip Glass Lift opening [-14.0, -8.9] along north front edge 4!)
for (const y of HEP_FIVE_ATRIUM_RING_FLOORS) {
  const wallH = HEP_FIVE_CEIL_SPECS[y].maxShopH + 0.04
  wallRuns([...HEP_FIVE_RING_UV], (mx, mz, yaw, len, edgeIdx) => {
    if (edgeIdx === 1 || edgeIdx === 2 || edgeIdx === 3) {
      f.block(y, mx, mz, len, 0.14, yaw, 1.12)
      return
    }
    if (edgeIdx === 4) {
      addSegmentedFrontWall(y, -6.6, -20.0, wallH, [[-14.0, -8.9]])
      return
    }
    f.block(y, mx, mz, len, 0.22, yaw, wallH)
  })
}

// 7F perimeter walls:
//   - edge 0 (front): skip Glass Lift [-14.0, -8.9]
//   - edge 1 & 2 (Ferris wheel side along axle rz = +3.50): full-height 3.4 m clear glass safety barrier!
wallRuns([...HEP_FIVE_7F_UV], (mx, mz, yaw, len, edgeIdx) => {
  if (edgeIdx === 0) {
    addSegmentedFrontWall(26, 10.9, -14.8, 4.45, [[-14.0, -8.9]])
    return
  }
  const isWheelGlass = edgeIdx === 1 || edgeIdx === 2
  f.block(26, mx, mz, len, isWheelGlass ? 0.18 : 0.22, yaw, isWheelGlass ? 3.4 : 4.45)
})

// 4 white cylindrical atrium mega-columns aligned across 1F–6F
for (const y of [0, 6, 12, 15, 18, 22] as const) {
  const colH = HEP_FIVE_CEIL_SPECS[y].ceilY - y - 0.04
  for (const [cu, cv] of HEP_FIVE_ATRIUM_COLUMNS_UV) {
    f.block(y, cu, cv, 1.04, 1.04, 0, colH)
  }
}

// 3-sided safety guardrails around every incoming escalator well on its upper floor (toY)
// (sides u = u0 - 0.10 & u = u1 + 0.10, plus closed rear head end opposite exit!)
for (const e of hepFiveEscalators) {
  const y = e.toY
  const { u0, u1, v0, v1 } = e.wellUV
  const lenV = v1 - v0
  const midV = (v0 + v1) * 0.5
  f.block(y, u0 - 0.09, midV, 0.14, lenV + 0.16, 0, 1.12)
  f.block(y, u1 + 0.09, midV, 0.14, lenV + 0.16, 0, 1.12)
  // Closed back end is at e.v0 (the lower-floor entry end of the flight; riders exit at e.v1!)
  const closedV = e.v0 < e.v1 ? v0 - 0.09 : v1 + 0.09
  f.block(y, e.u, closedV, u1 - u0 + 0.32, 0.14, 0, 1.12)
}

// 5D. Register Shopfront & Hero Fixture Colliders
for (const s of hepFiveShops) {
  f.block(s.y, (s.u0 + s.u1) * 0.5, (s.v0 + s.v1) * 0.5, s.u1 - s.u0, s.v1 - s.v0, 0, s.height)
}
for (const fx of hepFiveFixtures) {
  const builder = fx.frame === 'ferris' ? fw : f
  builder.block(
    fx.y,
    (fx.a0 + fx.a1) * 0.5,
    (fx.b0 + fx.b1) * 0.5,
    fx.a1 - fx.a0,
    fx.b1 - fx.b0,
    0,
    fx.height,
  )
}

// 5E. Curated Bilingual Wayfinding Pins
//     HUD FLOOR ANCHOR RULE: >= 1 floor-anchor pin WITHOUT `arrival` box on EVERY floor B1–7F!
function arrivalBoxFive(y: HepFiveFloorY, u: number, v: number, w: number, d: number): Rect {
  const [x, z] = hepFiveToWorld(u, v)
  return orientedRect(y, x, z, w, d, five.yaw)
}
function arrivalBoxFerris(y: HepFiveFloorY, rx: number, rz: number, w: number, d: number): Rect {
  const [x, z] = ferrisToWorld(rx, rz)
  return orientedRect(y, x, z, w, d, HEP_FERRIS_AXLE.yaw)
}

// B1F Anchor (NO arrival!) + Venue Pins
f.pin(
  -6,
  -7.5,
  -15.5,
  'hepFiveB1',
  'mall',
  'HEP FIVE B1F（地下时尚与美妆层）',
  'HEP FIVE B1F Fashion & Cosmetics',
  'HEP FIVE B1F',
  '与 Whity 梅田 Sunny Terrace 无缝直连的 HEP FIVE 地下一层商街，汇聚 Global Blue 免税服务台、AINZ&TULPE 美妆旗舰、magical chiikawa store、RETRO GIRL 与 ORiental TRaffic。',
  'HEP FIVE B1F directly linked to Whity Umeda Sunny Terrace, featuring the Global Blue Tax-Free Counter, AINZ&TULPE cosmetics, magical chiikawa store, RETRO GIRL, and ORiental TRaffic.',
  { aliases: ['ヘップファイブ B1', 'HEP FIVE B1F', 'Whity 連絡口'] },
)
f.pin(
  -6,
  -0.4,
  -7.7,
  'hepFiveTaxFree',
  'mall',
  'HEP FIVE B1 免税服务台（Global Blue）',
  'HEP FIVE B1 Tax-Free Counter (Global Blue)',
  'HEP FIVE B1F 免税カウンター（Global Blue）',
  '位于 HEP FIVE B1 Whity 入口正前方的 Global Blue 蓝白免税退税专柜，支持馆内购物一站式免税办理与多语种导览服务。',
  'Global Blue Tax-Free Counter immediately inside the HEP FIVE B1 Whity Sunny Terrace entrance offering one-stop tax-free refund processing and multilingual assistance.',
  {
    arrival: [arrivalBoxFive(-6, -0.4, -7.7, 3.4, 4.6)],
    aliases: ['TAX-FREE COUNTER', 'Global Blue', '免税カウンター', '退税'],
  },
)
f.pin(
  -6,
  -16.5,
  -32.0,
  'hepFiveChiikawa',
  'mall',
  'magical chiikawa store（HEP FIVE B1）',
  'magical chiikawa store (HEP FIVE B1)',
  'まじかるちいかわストア HEP FIVE店',
  '人气角色魔法吉伊卡哇官方专卖店，粉白缎带拱门与梦幻展陈带来限定周边与文具杂货。',
  'Official magical chiikawa character boutique on HEP FIVE B1F featuring pastel ribbon portals and limited-edition merchandise.',
  {
    arrival: [arrivalBoxFive(-6, -16.5, -32.0, 4.4, 8.0)],
    aliases: ['ちいかわ', 'chiikawa', '吉伊卡哇'],
  },
)

// 1F Anchor (NO arrival!) + Venue Pin
f.pin(
  0,
  -1.0,
  -16.8,
  'hepFiveRedWhaleAtrium',
  'view',
  'HEP FIVE 1F 红鲸挑空中庭',
  'HEP FIVE 1F Red Whale Atrium',
  'HEP FIVE 1F 赤いクジラ吹き抜けアトリウム',
  '贯通 1F 至 6F 的 HEP FIVE 标志性六层大挑空，头顶悬吊石井龙也设计的约 20 米红色亲子鲸鱼雕塑，环绕 1F 咨询台、BEAMS STREET 旗舰店、双联透明观光电梯与交叉扶梯。',
  'Iconic six-storey HEP FIVE atrium crowned by Tatsuya Ishii’s 20-metre suspended red whale sculpture, surrounded by the 1F Information desk, BEAMS STREET flagship, twin glass lifts, and crossed escalators.',
  { aliases: ['赤いクジラ', 'Red Whale Atrium', '红鲸鱼', 'HEP FIVE 中庭'] },
)
f.pin(
  0,
  -16.4,
  -17.6,
  'hepFiveBeamsStreet',
  'mall',
  'BEAMS STREET（HEP FIVE 1F）',
  'BEAMS STREET (HEP FIVE 1F)',
  'ビームス ストリート 梅田（HEP FIVE 1F）',
  '位于 HEP FIVE 1F 西北主廊的 BEAMS STREET 旗舰店，以暖色砖墙门面、拉丝钢剧场灯泡雨棚与通透玻璃橱窗呈现街头潮流服饰。',
  'BEAMS STREET flagship on HEP FIVE 1F distinguished by its warm brick portal, brushed-steel theater-bulb marquee, and curated street fashion.',
  {
    arrival: [arrivalBoxFive(0, -16.4, -17.6, 4.4, 9.0)],
    aliases: ['BEAMS', 'BEAMS STREET', 'ビームス'],
  },
)

// 2F Anchor (NO arrival!)
f.pin(
  6,
  -10.2,
  -15.5,
  'hepFive2f',
  'mall',
  'HEP FIVE 2F（街头与摩登女装层）',
  'HEP FIVE 2F Street & Mode Fashion',
  'HEP FIVE 2F（SUPER SPINNS / EMODA）',
  '环绕红鲸挑空中庭的二层潮流女装与街头服饰楼层，汇聚 SUPER SPINNS、EMODA、MOUSSY、RESEXXY 与 dazzlin，可沿透明玻璃护栏近距离仰望红鲸腹部。',
  'Second-floor youth fashion ring gallery around the Red Whale Atrium featuring SUPER SPINNS, EMODA, MOUSSY, RESEXXY, and dazzlin.',
  { aliases: ['SUPER SPINNS', 'EMODA', 'MOUSSY', 'HEP FIVE 2F'] },
)

// 3F Anchor (NO arrival!)
f.pin(
  12,
  -10.2,
  -15.5,
  'hepFive3f',
  'mall',
  'HEP FIVE 3F（休闲时尚 · 红鲸平视廊）',
  'HEP FIVE 3F Fashion & Red Whale Overlook',
  'HEP FIVE 3F（RAY CASSIN / BEIDELLI）',
  '与悬吊红色大鲸鱼几乎等高的三层环廊，汇聚 RAY CASSIN、BEIDELLI、INGNI 与 MAJESTIC LEGON，设有直面红鲸侧影的中庭休憩长椅。',
  'Third-floor gallery standing eye-level with the suspended Red Whale sculpture, home to RAY CASSIN, BEIDELLI, INGNI, and MAJESTIC LEGON.',
  { aliases: ['RAY CASSIN', 'BEIDELLI', 'INGNI', 'HEP FIVE 3F'] },
)

// 4F Anchor (NO arrival!)
f.pin(
  15,
  -10.2,
  -15.5,
  'hepFive4f',
  'mall',
  'HEP FIVE 4F（饰品与生活方式层）',
  'HEP FIVE 4F Accessories & Lifestyle',
  'HEP FIVE 4F（Lattice / niko and ...）',
  '汇聚 Lattice 饰品、niko and ... 生活方式旗舰、WEGO 与 3COINS+plus 的四层时尚杂货环廊。',
  'Fourth-floor accessories and lifestyle ring gallery featuring Lattice, niko and ..., WEGO, and 3COINS+plus.',
  { aliases: ['Lattice', 'niko and', 'WEGO', 'HEP FIVE 4F'] },
)

// 5F Anchor (NO arrival!)
f.pin(
  18,
  -10.2,
  -15.5,
  'hepFive5f',
  'mall',
  'HEP FIVE 5F（街头买手与复古层）',
  'HEP FIVE 5F Streetwear Select Floor',
  'HEP FIVE 5F（Chikashitsu + / MELTING POT）',
  '集结首尔街头买手店 Chikashitsu +、MELTING POT、PRESSING、A\'GEM/9 与 X-girl 的五层潮流楼层，俯瞰中庭红鲸与下方穿梭人潮。',
  'Fifth-floor streetwear and vintage select gallery featuring Chikashitsu +, MELTING POT, PRESSING, A\'GEM/9, and X-girl overlooking the Red Whale Atrium.',
  { aliases: ['Chikashitsu +', 'MELTING POT', 'X-girl', 'HEP FIVE 5F'] },
)

// 6F Anchor (NO arrival!) + Venue Pin
f.pin(
  22,
  -9.8,
  -16.5,
  'hepFive6f',
  'mall',
  'HEP FIVE 6F（角色杂货 · 中庭顶层俯瞰廊）',
  'HEP FIVE 6F Character Floor & Top Atrium Overlook',
  'HEP FIVE 6F（むにゅぐるみパティオ / LULUTI）',
  '铺设彩色三角碎拼白水磨石地坪与银色金属条板顶的六层环廊，汇聚 Munyugurumi Patio 角色杂货与 LULUTI 礼服沙龙，可自红鲸中庭最上沿俯瞰巨鲸脊背。',
  'Sixth-floor gallery with colorful confetti terrazzo flooring and silver louvered ceilings, housing Munyugurumi Patio and LULUTI alongside the top overlook above the Red Whale.',
  { aliases: ['LULUTI', 'HEP FIVE 6F', '中庭顶层'] },
)
f.pin(
  22,
  -14.2,
  -18.0,
  'hepFiveMunyugurumi',
  'mall',
  'Munyugurumi Patio（HEP FIVE 6F）',
  'Munyugurumi Patio (HEP FIVE 6F)',
  'むにゅぐるみパティオ（HEP FIVE 6F）',
  'KThingS 企划的角色毛绒与杂货旗舰展区，在 6F 彩点水磨石地面与薰衣草色吊牌下陈列琳琅满目的三丽鸥及人气动画毛绒周边。',
  'KThingS character plush and lifestyle boutique on HEP FIVE 6F set on signature confetti terrazzo with pastel displays and digital standees.',
  {
    arrival: [arrivalBoxFive(22, -14.2, -18.0, 5.2, 8.2)],
    aliases: ['むにゅぐるみパティオ', 'Munyugurumi', 'KThingS'],
  },
)

// 7F Anchor (NO arrival!) + Dual Flagship Venue Pins (TAMLO + Ferris Wheel Boarding Lobby)
f.pin(
  26,
  -7.5,
  -16.5,
  'hepFive7f',
  'mall',
  'HEP FIVE 7F（TAMLO 美食层 · 摩天轮大厅）',
  'HEP FIVE 7F TAMLO & Ferris Wheel Floor',
  'HEP FIVE 7F（TAMLO・観覧車）',
  '跨越六层挑空顶部的 HEP FIVE 七层双地标楼层，融合乃村工艺社设计的 TAMLO 美食广场（白瓷砖阶梯看台、粉霓虹圆镜吧台与金属飘带吊灯）以及红色大摩天轮 7F 乘车大厅。',
  'Signature seventh-floor destination combining the TAMLO dining hall (white-tile stepped lounge, pink neon mirror bar, ribbon pendants) with the HEP FIVE Ferris Wheel 7F Boarding Lobby.',
  { aliases: ['HEP FIVE 7F', 'タムロ', '観覧車乗り場'] },
)
f.pin(
  26,
  -9.5,
  -21.5,
  'hepFiveTamlo',
  'mall',
  'TAMLO 美食楼层（HEP FIVE 7F）',
  'TAMLO Food Floor (HEP FIVE 7F)',
  'TAMLO（タムロ）HEP FIVE 7F',
  '“EAT & MEET”主题美食楼层，汇聚 STARBUCKS、BOX cafe&space、ポムの樹、ハンバーグキッチン マルバーグ、Cheeseとはちみつ 与 マリオンクレープ，紧邻直面红摩天轮钢桁架的白瓷砖阶梯看台与扶梯旁粉霓虹圆镜吧台。',
  'EAT & MEET food floor featuring STARBUCKS, BOX cafe&space, Pomunoki, Maruburg, Cheese & Honey, and Marion Crepes alongside the white-tile stepped stadium lounge and pink neon mirror bar.',
  {
    arrival: [arrivalBoxFive(26, -7.2, -22.8, 11.5, 10.4)],
    aliases: ['TAMLO', 'タムロ', 'マルバーグ', 'ポムの樹', 'BOX cafe&space', 'マリオンクレープ'],
  },
)
const [fwLobbyPinU, fwLobbyPinV] = ferrisToHepFive(2.0, 7.2)
f.pin(
  26,
  fwLobbyPinU,
  fwLobbyPinV,
  'hepFiveFerrisBoarding',
  'view',
  'HEP FIVE 摩天轮 7F 乘车大厅',
  'HEP FIVE Ferris Wheel 7F Boarding Lobby',
  'HEP FIVE 観覧車 7F 乗場ロビー',
  '位于 HEP FIVE 7F 东侧的红色大摩天轮乘车大厅（票价 ¥800 / 一周约 15 分钟），温润原木甲板、通高透明安全玻璃隔断与发光地槽近距离面向缓缓转动的 52 座红色吊舱与夜景灯火（吊舱区仅限隔玻璃观赏，不可穿入）。',
  'Warm timber 7F boarding lobby for the iconic 52-cabin red HEP FIVE Ferris Wheel (¥800 / 15 min) with ticket booth, glowing floor trough, and full-height glass safety barrier overlooking the rotating gondolas.',
  {
    arrival: [arrivalBoxFerris(26, 2.0, 7.2, 11.0, 6.2)],
    aliases: ['Ferris Wheel Boarding Lobby', '観覧車', '摩天轮乘车大厅', '観覧車チケット'],
  },
)

// 5F. Pedestrian Crowd Lanes (100% Clear of Fixtures, Atrium Void, Lift Shafts & Escalator Wells)
// B1F
f.lane(-6, -7.2, 15.0, -7.2, -21.0, 7) // Whity Sunny Terrace entry -> B1 main concourse
f.lane(-6, -15.6, -10.5, -15.6, -37.5, 7) // AINZ&TULPE & magical chiikawa aisle
f.lane(-6, -15.5, -37.8, -1.0, -37.8, 5) // Rear B1 cross-gallery
f.lane(-6, -1.0, -11.5, -1.0, -36.5, 6) // Tax-Free -> RETRO GIRL -> archives
// 1F
f.lane(0, 0.0, -4.0, 0.0, -21.8, 8) // Entrance through Red Whale Atrium plaza
f.lane(0, -15.8, -10.5, -15.8, -37.5, 7) // Glass Lift lobby -> BEAMS STREET -> SHEL'TTER
f.lane(0, -15.5, -21.9, 2.5, -21.9, 6) // Rear atrium cross promenade
// 2F–6F
for (const y of HEP_FIVE_ATRIUM_RING_FLOORS) {
  f.lane(y, -10.2, -9.0, -10.2, -21.8, 6) // North atrium overlook gallery
  f.lane(y, y === 22 ? -14.2 : -15.8, -11.0, y === 22 ? -14.2 : -15.8, -37.5, 6) // Main west retail avenue
  f.lane(y, -15.5, -21.9, 2.5, -21.9, 5) // Rear atrium whale-viewing balcony
  f.lane(y, 8.2, -4.5, 5.4, -19.2, 3) // South atrium balcony
}
// 7F TAMLO & Ferris Wheel Boarding Lobby
f.lane(26, -10.2, -9.0, -10.2, -21.5, 6) // Glass lift lobby -> TAMLO central promenade
f.lane(26, -5.2, -7.5, -5.2, -37.5, 8) // TAMLO dining hall spine (BOX cafe -> Neon Bar -> Cheese/Marion)
const [fwL0u, fwL0v] = ferrisToHepFive(-10.0, 4.8)
const [fwL1u, fwL1v] = ferrisToHepFive(8.0, 5.4)
f.lane(26, fwL0u, fwL0v, fwL1u, fwL1v, 6) // TAMLO Stadium Promenade -> Ferris Wheel Boarding Deck

// ============================================================================
// 6. Interactive Seating (`Seat[]`) — Verified Walkable Stand Points!
// ============================================================================

export const hepFiveSeats: readonly Seat[] = [
  // 3F, 5F, 6F Atrium Overlook Benches facing +u toward the giant Red Whale
  chair(five, 'hepFive3fWhaleSeat1', 12, -14.1, -14.8, halfPi, 0.46, -13.1, -14.8),
  chair(five, 'hepFive3fWhaleSeat2', 12, -14.1, -16.8, halfPi, 0.46, -13.1, -16.8),
  chair(five, 'hepFive5fWhaleSeat1', 18, -14.1, -14.8, halfPi, 0.46, -13.1, -14.8),
  chair(five, 'hepFive5fWhaleSeat2', 18, -14.1, -16.8, halfPi, 0.46, -13.1, -16.8),
  chair(five, 'hepFive6fWhaleSeat1', 22, -11.3, -16.4, halfPi, 0.46, -10.3, -16.4),
  chair(five, 'hepFive6fWhaleSeat2', 22, -11.3, -18.0, halfPi, 0.46, -10.3, -18.0),

  // 7F TAMLO White-Tile Stepped Stadium Lounge facing -rz directly onto the rotating Ferris wheel!
  // Stand sits at rz = 5.00 (>= 0.85 m from bench front 5.85 AND 1.41 m from wheel barrier 3.59;
  // seat at rz = 6.05 gives exact 1.05 m approach distance for clean Recast navmesh selection!)
  chair(HEP_FERRIS_AXLE, 'hepFiveTamloStadium1', 26, -12.6, 6.05, pi, 0.48, -12.6, 5.0),
  chair(HEP_FERRIS_AXLE, 'hepFiveTamloStadium2', 26, -10.4, 6.05, pi, 0.48, -10.4, 5.0),
  chair(HEP_FERRIS_AXLE, 'hepFiveTamloStadium3', 26, -8.2, 6.05, pi, 0.48, -8.2, 5.0),
  chair(HEP_FERRIS_AXLE, 'hepFiveTamloStadium4', 26, -6.2, 6.05, pi, 0.48, -6.2, 5.0),

  // 7F TAMLO Pink Neon Round Mirror Bar Stools (facing -u toward the glowing mirrors)
  chair(five, 'hepFiveTamloBar1', 26, -6.5, -25.4, -halfPi, 0.68, -5.55, -25.4),
  chair(five, 'hepFiveTamloBar2', 26, -6.5, -27.2, -halfPi, 0.68, -5.55, -27.2),
  chair(five, 'hepFiveTamloBar3', 26, -6.5, -29.0, -halfPi, 0.68, -5.55, -29.0),
  chair(five, 'hepFiveTamloBar4', 26, -6.5, -30.6, -halfPi, 0.68, -5.55, -30.6),

  // 7F TAMLO Bistro Round Tables (blush chairs facing table centers)
  chair(five, 'hepFiveTamloBistro1', 26, -3.95, -25.9, halfPi, 0.46, -4.75, -25.9),
  chair(five, 'hepFiveTamloBistro2', 26, -2.05, -25.9, -halfPi, 0.46, -1.25, -25.9),
  chair(five, 'hepFiveTamloBistro3', 26, -3.95, -29.1, halfPi, 0.46, -4.75, -29.1),
  chair(five, 'hepFiveTamloBistro4', 26, -2.05, -29.1, -halfPi, 0.46, -1.25, -29.1),

  // 7F Ferris Wheel Boarding Lobby Waiting Bench facing -rz toward the passing red gondolas
  chair(HEP_FERRIS_AXLE, 'hepFiveFerrisBench1', 26, -0.4, 11.1, pi, 0.46, -0.4, 10.1),
  chair(HEP_FERRIS_AXLE, 'hepFiveFerrisBench2', 26, 1.4, 11.1, pi, 0.46, 1.4, 10.1),
]

// ============================================================================
// 7. Staff Behind Counters & Evening Visitors / Meeting Points
// ============================================================================

function faceYaw(dir: HepFiveFaceDir): number {
  switch (dir) {
    case '+v':
      return 0
    case '-v':
      return pi
    case '+u':
      return halfPi
    case '-u':
      return -halfPi
  }
}

export const hepFiveStaff: readonly (Spawn & { readonly role: 'food' | 'retail' })[] = [
  ...hepFiveShops
    .filter((s) => s.staffed)
    .map((s) => {
      const cu = (s.u0 + s.u1) * 0.5
      const cv = (s.v0 + s.v1) * 0.5
      const u = s.front === '+u' ? s.u1 - 0.55 : s.front === '-u' ? s.u0 + 0.55 : cu
      const v = s.front === '+v' ? s.v1 - 0.55 : s.front === '-v' ? s.v0 + 0.55 : cv
      const [x, z] = hepFiveToWorld(u, v)
      return { x, y: s.y, z, yaw: five.yaw + faceYaw(s.front), role: s.staffRole ?? ('retail' as const) }
    }),
  ...hepFiveFixtures
    .filter((fx) => fx.staffed)
    .map((fx) => {
      const ca = (fx.a0 + fx.a1) * 0.5
      const cb = (fx.b0 + fx.b1) * 0.5
      const a = fx.front === '+u' ? fx.a1 - 0.42 : fx.front === '-u' ? fx.a0 + 0.42 : ca
      const b = fx.front === '+v' ? fx.b1 - 0.42 : fx.front === '-v' ? fx.b0 + 0.42 : cb
      const [x, z] = fx.frame === 'ferris' ? ferrisToWorld(a, b) : hepFiveToWorld(a, b)
      const baseYaw = fx.frame === 'ferris' ? HEP_FERRIS_AXLE.yaw : five.yaw
      return { x, y: fx.y, z, yaw: baseYaw + faceYaw(fx.front), role: fx.staffRole ?? ('retail' as const) }
    }),
]

function meetFive(y: HepFiveFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = hepFiveToWorld(u, v)
  return { x, y, z, yaw: five.yaw + localYaw }
}
function meetFerris(y: HepFiveFloorY, rx: number, rz: number, localYaw: number): Spawn {
  const [x, z] = ferrisToWorld(rx, rz)
  return { x, y, z, yaw: HEP_FERRIS_AXLE.yaw + localYaw }
}

export const hepFiveMeetingPoints: readonly Spawn[] = [
  // B1F: Tax-Free Counter queue & magical chiikawa browsers
  meetFive(-6, 0.2, -7.2, halfPi),
  meetFive(-6, 0.2, -8.4, halfPi),
  meetFive(-6, -17.8, -31.5, -halfPi),
  meetFive(-6, -17.8, -18.0, -halfPi),
  // 1F: Red Whale sightseers, Info counter visitors & BEAMS STREET browsers
  meetFive(0, -1.5, -13.0, 0.35),
  meetFive(0, 1.8, -14.8, -0.45),
  meetFive(0, -4.6, -5.2, -halfPi),
  meetFive(0, -17.6, -16.8, -halfPi),
  meetFive(0, -17.6, -19.2, -halfPi),
  // 2F–5F: Atrium overlook rail sightseers looking at the Red Whale
  meetFive(6, -7.8, -12.8, halfPi),
  meetFive(6, -1.5, -21.8, 0),
  meetFive(12, -7.8, -10.5, halfPi),
  meetFive(12, -1.8, -21.8, 0),
  meetFive(15, -7.8, -14.0, halfPi),
  meetFive(18, -7.8, -12.5, halfPi),
  // 6F: Munyugurumi Patio browsers & top whale overlook
  meetFive(22, -14.2, -18.5, -halfPi),
  meetFive(22, -18.8, -17.2, -halfPi),
  meetFive(22, -1.5, -21.8, 0),
  meetFive(22, -7.8, -14.2, halfPi),
  // 7F TAMLO & Ferris Wheel Boarding Lobby evening visitors
  meetFive(26, -5.2, -26.5, -halfPi),
  meetFive(26, 0.9, -14.0, halfPi),
  meetFive(26, 2.8, -6.2, halfPi),
  meetFerris(26, -9.5, 4.85, pi),
  meetFerris(26, 0.5, 5.2, pi),
  meetFerris(26, 3.2, 5.4, pi),
  meetFerris(26, 6.8, 9.2, 0),
]

// ============================================================================
// 8. Camera Ceilings (`hepFiveCameraCeilings`) — Exact Cutouts for Atrium,
//    Glass Lift Shaft, Outgoing Escalators & 7F Open Ferris Wheel Skylight!
// ============================================================================

export type HepFiveCameraCeiling = {
  readonly id: string
  readonly outline: Point[]
  readonly y: HepFiveFloorY
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
  readonly holes: Point[][]
}

function toWorldRing(uv: readonly Point[]): Point[] {
  return uv.map(([u, v]) => hepFiveToWorld(u, v))
}

const rampsFrom = (y: HepFiveFloorY) => hepFiveRamps.filter((r) => r.from.y === y)

export const hepFiveCameraCeilings: readonly HepFiveCameraCeiling[] = [
  {
    id: 'hepFiveB1Ceiling',
    outline: toWorldRing(HEP_FIVE_B1_INTERIOR_UV),
    y: -6,
    clear: H[-6].cameraClear,
    top: H[-6].cameraTopY,
    ramps: rampsFrom(-6),
    holes: [],
  },
  {
    id: 'hepFive1fCeiling',
    outline: toWorldRing(HEP_FIVE_RING_VISUAL_UV),
    y: 0,
    clear: H[0].cameraClear,
    top: H[0].cameraTopY,
    ramps: rampsFrom(0),
    holes: [],
  },
  {
    id: 'hepFive2fCeiling',
    outline: toWorldRing(HEP_FIVE_RING_VISUAL_UV),
    y: 6,
    clear: H[6].cameraClear,
    top: H[6].cameraTopY,
    ramps: rampsFrom(6),
    holes: [],
  },
  {
    id: 'hepFive3fCeiling',
    outline: toWorldRing(HEP_FIVE_RING_VISUAL_UV),
    y: 12,
    clear: H[12].cameraClear,
    top: H[12].cameraTopY,
    ramps: rampsFrom(12),
    holes: [],
  },
  {
    id: 'hepFive4fCeiling',
    outline: toWorldRing(HEP_FIVE_RING_VISUAL_UV),
    y: 15,
    clear: H[15].cameraClear,
    top: H[15].cameraTopY,
    ramps: rampsFrom(15),
    holes: [],
  },
  {
    id: 'hepFive5fCeiling',
    outline: toWorldRing(HEP_FIVE_RING_VISUAL_UV),
    y: 18,
    clear: H[18].cameraClear,
    top: H[18].cameraTopY,
    ramps: rampsFrom(18),
    holes: [],
  },
  {
    // 6F ceiling spans OVER the 6-storey Red-Whale Atrium (only Glass Lift & 6F->7F esc cut out!)
    id: 'hepFive6fCeiling',
    outline: toWorldRing(HEP_FIVE_1F_VISUAL_UV),
    y: 22,
    clear: H[22].cameraClear,
    top: H[22].cameraTopY,
    ramps: rampsFrom(22),
    holes: [],
  },
  {
    // 7F solid TAMLO ceiling leaves the Ferris Wheel boarding deck & TAMLO stadium open to the wheel skylight
    id: 'hepFive7fCeiling',
    outline: toWorldRing(HEP_FIVE_7F_SOLID_CEIL_UV),
    y: 26,
    clear: H[26].cameraClear,
    top: H[26].cameraTopY,
    ramps: [],
    holes: [],
  },
]

// ============================================================================
// 9. Curated 4K Survey Spots (8 Views Covering B1 Whity Link/Tax-Free, 1F BEAMS/
//    Whale Atrium, 3F & 5F Whale Overlooks, 6F Munyugurumi/Top Overlook,
//    7F TAMLO Stadium Steps, 7F TAMLO Neon Bar, 7F Ferris Wheel Boarding Lobby)
// ============================================================================

function spotFive(
  name: string,
  y: HepFiveFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch = -0.04,
  d = 3.2,
): SurveySpot {
  const [x, z] = hepFiveToWorld(u, v)
  const [tx, tz] = hepFiveToWorld(tu, tv)
  return [name, x, y, z, tx, tz, pitch, d]
}

function spotFerris(
  name: string,
  y: HepFiveFloorY,
  rx: number,
  rz: number,
  trx: number,
  trz: number,
  pitch = -0.08,
  d = 3.2,
): SurveySpot {
  const [x, z] = ferrisToWorld(rx, rz)
  const [tx, tz] = ferrisToWorld(trx, trz)
  return [name, x, y, z, tx, tz, pitch, d]
}

export const hepFiveSurveySpots: readonly SurveySpot[] = [
  // 1. B1F Whity Sunny Terrace entry -> Global Blue Tax-Free Counter & B1 concourse
  spotFive('hep-five-b1-whity-taxfree', -6, -6.5, -3.5, 4.0, -7.8, -0.04, 3.3),
  // 2. 1F BEAMS STREET flagship (brick theater-bulb marquee) & Red-Whale Atrium view
  spotFive('hep-five-1f-beams-atrium', 0, -11.5, -10.0, -21.5, -17.5, -0.05, 3.2),
  // 3. 3F Eye-Level Atrium Overlook directly facing the giant suspended Red Whale sculpture
  spotFive('hep-five-3f-whale-overlook', 12, -9.2, -16.8, -0.4, -10.2, -0.04, 2.4),
  // 4. 5F Upper Atrium Overlook down onto the Red Whale, 6-storey galleries & crossed escalators
  spotFive('hep-five-5f-whale-overlook', 18, -9.2, -18.0, -0.4, -10.0, 0.16, 2.8),
  // 5. 6F Munyugurumi Patio confetti terrazzo floor & top atrium overlook above the Red Whale
  spotFive('hep-five-6f-munyugurumi-whale', 22, -10.6, -12.2, -18.5, -18.5, -0.04, 3.0),
  // 6. 7F TAMLO White-Tile Stepped Stadium Lounge with oak side tables facing the rotating Red Ferris Wheel
  spotFerris('hep-five-7f-tamlo-stadium', 26, -3.5, 8.8, -10.5, 1.5, -0.1, 3.1),
  // 7. 7F TAMLO Pink Neon Round Mirror Bar Counter beside escalator & sculptural ribbon ceiling pendants
  spotFive('hep-five-7f-tamlo-neon-bar', 26, -2.6, -21.5, -7.2, -28.0, -0.04, 3.2),
  // 8. 7F Ferris Wheel Boarding Lobby — warm oak deck, ticket booth, glowing floor trough & rotating gondolas
  spotFerris('hep-five-7f-ferris-boarding', 26, 6.2, 8.2, -1.5, 0.0, -0.12, 3.2),
]

export const hepFiveLanes: readonly Lane[] = hepFivePlan.lanes
export const hepFivePins: readonly Place[] = hepFivePlan.pins
export const hepFiveFixturesColliders: readonly Rect[] = hepFivePlan.fixtures
export const hepFiveAreas = hepFivePlan.areas
export { footprint }
