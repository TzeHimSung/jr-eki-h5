import {
  footprint,
  inRing,
  localPoint,
  onRamp,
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
import { floorplan } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import { navio, navioPlan } from '../umekita/landmarkLayout.ts'

// ============================================================================
// Wave 5 — HEP NAVIO / Hankyu Men's Osaka (B1F–5F: y = -6, 0, 6, 12, 15, 18)
// Benchmark: 2026-12-15 18:18 JST (verified against 2026-12 official B1F–5F
// floor maps and official interior photography).
//
// Pure Node-safe layout, collision, seating, pin, cameraCeiling & crowd
// contract (ZERO Three.js / Canvas / DOM imports; safe under
// `node --experimental-strip-types`).
//
// Spatial & Architectural Guarantees:
//   1. Coordinate frame: `navio = { x: 345.5, z: 97.2, yaw: -2.2421 }`
//      - +u = SW toward pointed ship's bow & SW main elevator hall
//      - -u = NE toward broad flagship apex
//      - +v = NW out the main facade toward forecourt & Whity North Mall 1
//      - -v = SE deep into the triangular department store interior
//   2. ALL walkable floor polygons strictly inset >= 1.90 m inside `navioPlan`
//      (clearing `hep.ts` exterior skin 1.08 m and 1F `mallFacades` 1.08 m).
//   3. B1F (`y = -6`) trims the SW south edge cleanly clear of Whity North
//      Mall 2 and joins Whity North Mall 1 directly via an open 7.6 m passage
//      at `u ∈ [-5.8, +1.8], v ∈ [-2.5, +11.0]` (world H-40 ~ [337, 86],
//      strictly in the 20 m open gap between `nm1Doutor` and `northMall` SE).
//   4. Open 3-storey Entrance Atrium (`1F–3F`): `u ∈ [-6.0, +6.0], v ∈ [-15.8, -1.9]`
//      stays open on 1F ceiling, 2F floor/ceiling, and 3F floor around `hep.ts`'s
//      64 hanging vertical light rods (`u ∈ [-2.5, 2.5], v ∈ [-14, -6], y = 6..13.28`).
//   5. SW Elevator Core (`hepNavioLift` B1–5F, locked by `w5-east-lifts` #89):
//      shaft `u ∈ [50.70, 53.30], v ∈ [-8.50, -5.90]`, landing `(49.20, -7.20)`,
//      clear walkable SW lobby `u ∈ [44.5, 50.7], v ∈ [-10.0, -4.2]` on all 6 levels.
//   6. Central Crossed Paired Escalators (`B1 ↔ 1F ↔ 2F ↔ 3F ↔ 4F ↔ 5F`) on
//      parallel axes `v = -25.0` and `v = -31.6`, strictly <= 25.5 deg slope,
//      zero ceiling headroom collisions, strict `top < nextFloorY - 0.549`.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export type HepNavioFloorY = -6 | 0 | 6 | 12 | 15 | 18
export type HepNavioFaceDir = 'N' | 'S' | 'E' | 'W'

export const HEP_NAVIO_FLOORS: readonly HepNavioFloorY[] = [-6, 0, 6, 12, 15, 18] as const

export type HepNavioBoxUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type HepNavioCeilSpec = {
  readonly floorY: HepNavioFloorY
  readonly code: 'B1F' | '1F' | '2F' | '3F' | '4F' | '5F'
  readonly ceilY: number
  readonly topY: number
  readonly localCeilY: number
  readonly localTopY: number
  readonly cameraClear: number
  readonly cameraTop: number
  readonly maxShopH: number
}

// Strictly obeys `topY < nextFloorY - 0.549` on every inter-storey slab!
export const HEP_NAVIO_CEIL_SPECS: Readonly<Record<HepNavioFloorY, HepNavioCeilSpec>> = {
  [-6]: {
    floorY: -6,
    code: 'B1F',
    ceilY: -1.82,
    topY: -0.6,
    localCeilY: 4.18,
    localTopY: 5.4,
    cameraClear: 3.92,
    cameraTop: -0.6,
    maxShopH: 3.94,
  },
  0: {
    floorY: 0,
    code: '1F',
    ceilY: 5.08,
    topY: 5.42,
    localCeilY: 5.08,
    localTopY: 5.42,
    cameraClear: 4.82,
    cameraTop: 5.42,
    maxShopH: 4.74,
  },
  6: {
    floorY: 6,
    code: '2F',
    ceilY: 11.08,
    topY: 11.42,
    localCeilY: 5.08,
    localTopY: 5.42,
    cameraClear: 4.82,
    cameraTop: 11.42,
    maxShopH: 4.74,
  },
  12: {
    floorY: 12,
    code: '3F',
    ceilY: 14.32,
    topY: 14.44,
    localCeilY: 2.32,
    localTopY: 2.44,
    cameraClear: 2.45,
    cameraTop: 15.0,
    maxShopH: 2.24,
  },
  15: {
    floorY: 15,
    code: '4F',
    ceilY: 17.32,
    topY: 17.44,
    localCeilY: 2.32,
    localTopY: 2.44,
    cameraClear: 2.45,
    cameraTop: 18.0,
    maxShopH: 2.24,
  },
  18: {
    floorY: 18,
    code: '5F',
    ceilY: 21.2,
    topY: 21.48,
    localCeilY: 3.2,
    localTopY: 3.48,
    cameraClear: 3.02,
    cameraTop: 21.55,
    maxShopH: 3.02,
  },
} as const

// ============================================================================
// 1. Frame Helpers & Exact Inset Footprints (Strictly >= 1.90 m inside navioPlan)
// ============================================================================

const cosN = Math.cos(navio.yaw)
const sinN = Math.sin(navio.yaw)

export function navioToWorld(u: number, v: number): Point {
  return localPoint(navio.x, navio.z, navio.yaw, u, v)
}

export function worldToNavio(x: number, z: number): Point {
  const dx = x - navio.x
  const dz = z - navio.z
  return [cosN * dx - sinN * dz, sinN * dx + cosN * dz]
}

export function navioRingToWorld(ring: readonly Point[]): Point[] {
  return ring.map(([u, v]) => navioToWorld(u, v))
}

export function boxToUVRing(b: HepNavioBoxUV, pad = 0): Point[] {
  return [
    [b.u0 - pad, b.v0 - pad],
    [b.u1 + pad, b.v0 - pad],
    [b.u1 + pad, b.v1 + pad],
    [b.u0 - pad, b.v1 + pad],
  ]
}

export function inBoxUV(b: HepNavioBoxUV, u: number, v: number, pad = 0): boolean {
  return u >= b.u0 - pad && u <= b.u1 + pad && v >= b.v0 - pad && v <= b.v1 + pad
}

// Main 1F / 4F / 5F outline (strictly >= 1.90 m inside navioPlan)
export const NAVIO_MAIN_UV: readonly Point[] = [
  [57.5, -1.9],
  [-37.8, -1.9],
  [-44.0, -28.6],
  [-36.2, -30.2],
  [-41.0, -56.4],
  [-7.5, -64.6],
  [57.5, -10.8],
]

// Open 3-storey Entrance Atrium U-notch on 2F & 3F floors (and 1F & 2F ceilings)
export const NAVIO_ATRIUM_VOID_UV: HepNavioBoxUV = {
  u0: -6.0,
  u1: 6.0,
  v0: -15.8,
  v1: -1.9,
}

export const NAVIO_ATRIUM_NOTCH_UV: readonly Point[] = [
  [57.5, -1.9],
  [6.0, -1.9],
  [6.0, -15.8],
  [-6.0, -15.8],
  [-6.0, -1.9],
  [-37.8, -1.9],
  [-44.0, -28.6],
  [-36.2, -30.2],
  [-41.0, -56.4],
  [-7.5, -64.6],
  [57.5, -10.8],
]

// B1F outline: trims the SW south edge clear of Whity North Mall 2 while
// retaining full access to the SW elevator hall at (49.20, -7.20).
export const NAVIO_B1_UV: readonly Point[] = [
  [56.0, -1.9],
  [-37.8, -1.9],
  [-44.0, -28.6],
  [-36.2, -30.2],
  [-41.0, -56.4],
  [-7.5, -64.6],
  [35.0, -27.2],
  [43.5, -17.2],
  [56.0, -10.4],
]

// Direct B1 passage connecting HEP NAVIO B1 northwest side into Whity North Mall 1
// near H-40 ([337, 86]), cleanly centered in the 20 m gap between nm1Doutor & northMall SE.
export const NAVIO_B1_WHITY_LINK_UV: HepNavioBoxUV = {
  u0: -5.8,
  u1: 1.8,
  v0: -2.5,
  v1: 11.0,
}

// SW Main Elevator Core (`hepNavioLift`, B1–5F, locked by w5-east-lifts #89)
export const NAVIO_LIFT_SHAFT_UV: HepNavioBoxUV = {
  u0: 50.7,
  u1: 53.3,
  v0: -8.5,
  v1: -5.9,
}

export const NAVIO_LIFT_LANDING_UV: Point = [49.2, -7.2]

export const NAVIO_LIFT_CLEAR_UV: HepNavioBoxUV = {
  u0: 44.5,
  u1: 54.0,
  v0: -10.2,
  v1: -4.2,
}

// World-space bounding box of the entire NAVIO interior for per-floor visibility culling
export const NAVIO_WORLD_BOUNDS = (() => {
  const pts = [
    ...navioRingToWorld(NAVIO_MAIN_UV),
    ...navioRingToWorld(boxToUVRing(NAVIO_B1_WHITY_LINK_UV)),
  ]
  return {
    x0: Math.min(...pts.map((p) => p[0])),
    x1: Math.max(...pts.map((p) => p[0])),
    z0: Math.min(...pts.map((p) => p[1])),
    z1: Math.max(...pts.map((p) => p[1])),
  }
})()

export function outlineForFloorUV(y: HepNavioFloorY): readonly Point[] {
  if (y === -6) return NAVIO_B1_UV
  if (y === 6 || y === 12) return NAVIO_ATRIUM_NOTCH_UV
  return NAVIO_MAIN_UV
}

export function ceilingOutlineForFloorUV(y: HepNavioFloorY): readonly Point[] {
  if (y === -6) return NAVIO_B1_UV
  if (y === 0 || y === 6) return NAVIO_ATRIUM_NOTCH_UV
  return NAVIO_MAIN_UV
}

// ============================================================================
// 2. Central Crossed Paired Escalators (B1 ↔ 1F ↔ 2F ↔ 3F ↔ 4F ↔ 5F)
// ============================================================================

export type HepNavioRampSpec = {
  readonly id: string
  readonly fromY: HepNavioFloorY
  readonly toY: HepNavioFloorY
  readonly fromUV: Point
  readonly toUV: Point
  readonly w: number
  readonly wellUV: HepNavioBoxUV
  readonly labelJp: string
  readonly labelEn: string
}

function makeEscalator(
  id: string,
  fromY: HepNavioFloorY,
  toY: HepNavioFloorY,
  uFrom: number,
  uTo: number,
  vAxis: number,
  w: number,
  labelJp: string,
  labelEn: string,
): HepNavioRampSpec {
  return {
    id,
    fromY,
    toY,
    fromUV: [uFrom, vAxis],
    toUV: [uTo, vAxis],
    w,
    wellUV: {
      u0: Math.min(uFrom, uTo),
      u1: Math.max(uFrom, uTo),
      v0: +(vAxis - w).toFixed(2),
      v1: +(vAxis + w).toFixed(2),
    },
    labelJp,
    labelEn,
  }
}

export const HEP_NAVIO_RAMP_SPECS: readonly HepNavioRampSpec[] = [
  makeEscalator(
    'navio-esc-b1-1f',
    -6,
    0,
    7.5,
    -5.1,
    -25.0,
    1.65,
    '中央エスカレーター（B1F–1F）',
    'Central Escalators (B1F–1F)',
  ),
  makeEscalator(
    'navio-esc-1f-2f',
    0,
    6,
    -5.1,
    7.5,
    -31.6,
    1.65,
    '中央エスカレーター（1F–2F）',
    'Central Escalators (1F–2F)',
  ),
  makeEscalator(
    'navio-esc-2f-3f',
    6,
    12,
    7.5,
    -5.1,
    -25.0,
    1.65,
    '中央エスカレーター（2F–3F）',
    'Central Escalators (2F–3F)',
  ),
  makeEscalator(
    'navio-esc-3f-4f',
    12,
    15,
    -2.4,
    4.8,
    -31.6,
    1.65,
    '中央エスカレーター（3F–4F）',
    'Central Escalators (3F–4F)',
  ),
  makeEscalator(
    'navio-esc-4f-5f',
    15,
    18,
    4.8,
    -2.4,
    -25.0,
    1.65,
    '中央エスカレーター（4F–5F）',
    'Central Escalators (4F–5F)',
  ),
]

export function hepNavioWellsOnFloor(y: HepNavioFloorY): readonly HepNavioBoxUV[] {
  return HEP_NAVIO_RAMP_SPECS.filter((r) => r.fromY === y || r.toY === y).map((r) => r.wellUV)
}

export function hepNavioDepartingWells(y: HepNavioFloorY): readonly HepNavioBoxUV[] {
  return HEP_NAVIO_RAMP_SPECS.filter((r) => r.fromY === y).map((r) => r.wellUV)
}

// ============================================================================
// 3. Shared Architectural Column Grid (10 Columns Vertically Aligned B1–5F)
// ============================================================================

export const HEP_NAVIO_COLUMNS_UV: readonly Point[] = [
  [-24.0, -16.8],
  [-12.0, -16.8],
  [12.0, -16.8],
  [24.0, -16.8],
  [-24.0, -36.0],
  [-12.0, -36.0],
  [12.0, -36.0],
  [-23.5, -50.4],
  [-11.5, -50.4],
  [42.5, -12.0],
]

export const HEP_NAVIO_COLUMN_SIZE = 0.84

// ============================================================================
// 4. Boutique, Feature, Cafe, Restroom & Counter Specifications (B1F–5F)
// ============================================================================

export type HepNavioShopStyle =
  | 'darkMarble'
  | 'champagneStone'
  | 'walnutTailor'
  | 'beautyTravertine'
  | 'eyewearOak'
  | 'lvBronze'
  | 'diorPearl'
  | 'pradaCeladon'
  | 'gucciEmerald'
  | 'rimowaMetal'
  | 'yslNoir'
  | 'margielaWhite'
  | 'celineGold'
  | 'loeweOak'
  | 'bottegaWalnut'
  | 'cdgObsidian'
  | 'cucinelliSand'
  | 'armaniTaupe'
  | 'loroKummel'
  | 'yohjiBlack'
  | 'theRowPlaster'
  | 'jamesPerseTeak'
  | 'ralphMahogany'
  | 'brooksNavy'
  | 'bossCharcoal'
  | 'thirdStyleWood'
  | 'garageNeon'
  | 'bapeStreet'
  | 'kenzoCrimson'
  | 'isseyPleats'
  | 'undercoverDark'
  | 'taxRefundBlue'
  | 'serviceDesk'
  | 'membersClosed'
  | 'restroomClosed'
  | 'stagePlinth'
  | 'infoDesk'

export type HepNavioShopSpec = {
  readonly id: string
  readonly y: HepNavioFloorY
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  /** Primary facing direction in navio UV: 'N' (+v), 'S' (-v), 'E' (-u), 'W' (+u). */
  readonly face: HepNavioFaceDir
  readonly secondaryFace?: HepNavioFaceDir
  readonly style: HepNavioShopStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly lowIsland?: boolean
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
}

export type HepNavioCafeZone = 'jimmyChoo' | 'londonTea'

export type HepNavioCafeCounterSpec = {
  readonly id: string
  readonly y: HepNavioFloorY
  readonly zone: HepNavioCafeZone
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  readonly face: HepNavioFaceDir
  readonly bg: string
  readonly fg: string
  readonly accent: string
}

export type HepNavioCafeTableSpec = {
  readonly id: string
  readonly y: HepNavioFloorY
  readonly zone: HepNavioCafeZone
  readonly u: number
  readonly v: number
  /** Seat pair sits along 'u' or 'v' around the table. */
  readonly axis: 'u' | 'v'
}

export type HepNavioBenchSpec = {
  readonly id: string
  readonly y: HepNavioFloorY
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly face: 'N' | 'S'
  readonly style: 'luxuryLeather' | 'garageMetal'
}

export type HepNavioGuideSpec = {
  readonly id: string
  readonly y: HepNavioFloorY
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly height: number
  readonly face: HepNavioFaceDir
}

export type HepNavioStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type HepNavioCameraCeiling = {
  readonly id: string
  readonly outline: Point[]
  readonly y: HepNavioFloorY
  readonly clear: number
  readonly top: number
  readonly ramps: Ramp[]
  readonly holes?: Point[][]
}

function shop(
  id: string,
  y: HepNavioFloorY,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  face: HepNavioFaceDir,
  title: string,
  jp: string,
  sub: string,
  style: HepNavioShopStyle,
  bg: string,
  fg: string,
  accent: string,
  opts?: {
    secondaryFace?: HepNavioFaceDir
    lowIsland?: boolean
    staffed?: boolean
    staffRole?: 'retail' | 'food'
    height?: number
  },
): HepNavioShopSpec {
  const maxH = HEP_NAVIO_CEIL_SPECS[y].maxShopH
  const defaultH = opts?.lowIsland ? Math.min(1.42, maxH) : maxH
  return {
    id,
    y,
    title,
    jp,
    sub,
    u0,
    u1,
    v0,
    v1,
    height: Math.min(opts?.height ?? defaultH, maxH),
    face,
    secondaryFace: opts?.secondaryFace,
    style,
    bg,
    fg,
    accent,
    lowIsland: opts?.lowIsland,
    staffed: opts?.staffed,
    staffRole: opts?.staffRole,
  }
}

export const hepNavioShops: readonly HepNavioShopSpec[] = [
  // ==========================================================================
  // B1F (y = -6): Men's Beauty, Fragrance, Eyewear & Contemporary Casual
  // ==========================================================================
  shop(
    'b1PaulSmith',
    -6,
    -22.0,
    -9.0,
    -9.2,
    -3.2,
    'S',
    'Paul Smith',
    'ポール・スミス',
    'MEN’S TAILORING & CONTEMPORARY',
    'walnutTailor',
    '#1b2330',
    '#f6f2e8',
    '#c89c52',
    { staffed: true },
  ),
  shop(
    'b1Tomorrowland',
    -6,
    8.5,
    23.0,
    -9.2,
    -3.2,
    'S',
    'THE STORE TOMORROWLAND',
    'ザ ストア トゥモローランド',
    'CONTEMPORARY SELECT · B1F',
    'champagneStone',
    '#28231e',
    '#f7f0e2',
    '#d0ae74',
    { staffed: true },
  ),
  shop(
    'b1Veilance',
    -6,
    26.0,
    37.5,
    -9.2,
    -3.2,
    'S',
    'VEILANCE',
    'ヴェイランス',
    'TECHNICAL ARCHITECTURAL OUTERWEAR',
    'darkMarble',
    '#1c1f24',
    '#eef1f5',
    '#8b97a4',
  ),
  shop(
    'b1Aoure',
    -6,
    -35.5,
    -25.5,
    -13.8,
    -4.2,
    'W',
    'AOURE',
    'アウール',
    'CONTEMPORARY URBAN WARDROBE',
    'champagneStone',
    '#e8dfd1',
    '#26221e',
    '#a88c62',
    { secondaryFace: 'S' },
  ),
  shop(
    'b1MensBeauty',
    -6,
    -35.0,
    -26.5,
    -27.5,
    -19.5,
    'W',
    'MEN’S BEAUTY · CREED / MFK',
    'メンズビューティー・フレグランス',
    'COSMETICS · FRAGRANCE · GROOMING BARBER',
    'beautyTravertine',
    '#2a221c',
    '#f7e9cc',
    '#d8b674',
    { staffed: true },
  ),
  shop(
    'b1Eyewear',
    -6,
    -21.5,
    -12.5,
    -28.5,
    -21.5,
    'N',
    'EYEWEAR GALLERY',
    'アイウェア・眼鏡・サングラス',
    'BESPOKE FRAMES · LENS CUSTOM FACTORY',
    'eyewearOak',
    '#efe6d8',
    '#2d251e',
    '#b88c52',
    { secondaryFace: 'W', lowIsland: true, staffed: true },
  ),
  shop(
    'b1Apc',
    -6,
    13.5,
    24.0,
    -28.5,
    -21.5,
    'N',
    'A.P.C.',
    'アー・ペー・セー',
    'PARISIAN MINIMAL DENIM & CASUAL',
    'champagneStone',
    '#ece9e2',
    '#222428',
    '#9a8466',
    { secondaryFace: 'E' },
  ),
  shop(
    'b1CalvinKlein',
    -6,
    27.0,
    36.0,
    -22.5,
    -16.2,
    'N',
    'Calvin Klein',
    'カルバン・クライン',
    'MODERN UNDERWEAR & CASUAL',
    'darkMarble',
    '#17181b',
    '#ffffff',
    '#b6bcc4',
  ),
  shop(
    'b1MargaretHowell',
    -6,
    14.0,
    23.5,
    -35.5,
    -30.2,
    'S',
    'MARGARET HOWELL',
    'マーガレット・ハウエル',
    'BRITISH MODERN TAILORING',
    'champagneStone',
    '#edeae2',
    '#2b2a28',
    '#8c8478',
    { secondaryFace: 'E' },
  ),
  shop(
    'b1Theory',
    -6,
    -2.5,
    9.5,
    -46.5,
    -39.8,
    'N',
    'Theory',
    'セオリー',
    'NEW YORK MODERN MENSWEAR',
    'darkMarble',
    '#1d1f23',
    '#f4f2ec',
    '#c6b89e',
    { staffed: true },
  ),
  shop(
    'b1Underwear',
    -6,
    -21.5,
    -13.5,
    -46.5,
    -39.8,
    'N',
    'UNDERWEAR & HOMEWEAR',
    'アンダーウェア・ソックス・ホームウェア',
    'LOUNGEWEAR · HANDKERCHIEFS · GIFTS',
    'eyewearOak',
    '#e7dfd2',
    '#2c251f',
    '#b69464',
    { lowIsland: true },
  ),
  shop(
    'b1TakeoKikuchi',
    -6,
    -35.8,
    -28.5,
    -47.5,
    -37.0,
    'W',
    'TAKEO KIKUCHI',
    'タケオキクチ · 40カラッツ&525',
    'TOKYO HERITAGE MENSWEAR',
    'walnutTailor',
    '#2a221d',
    '#f6eee0',
    '#c9a268',
    { staffed: true },
  ),
  shop(
    'b1VivienneWestwood',
    -6,
    -22.0,
    -12.5,
    -57.5,
    -52.2,
    'N',
    'Vivienne Westwood MAN',
    'ヴィヴィアン・ウエストウッドマン',
    'BRITISH AVANT-GARDE TAILORING',
    'darkMarble',
    '#281d22',
    '#f8efe0',
    '#d8b062',
  ),
  shop(
    'b1TimeHouse',
    -6,
    -10.0,
    -2.5,
    -57.5,
    -52.2,
    'N',
    'THE TIME HOUSE',
    'ザ タイム ハウス（時計）',
    'WATCHES · STRAPS · SERVICE',
    'walnutTailor',
    '#20242b',
    '#f4ecd8',
    '#c8a66a',
  ),
  shop(
    'b1Restrooms',
    -6,
    -34.5,
    -26.5,
    -56.2,
    -51.8,
    'N',
    'RESTROOMS',
    '化粧室 · ベビーシート',
    'MEN’S / WOMEN’S RESTROOMS',
    'restroomClosed',
    '#2b2826',
    '#f4eee4',
    '#bfa274',
  ),

  // ==========================================================================
  // 1F (y = 0): Flagship Luxury Hall, STAGE 1, Accessories World & Info Desk
  // ==========================================================================
  shop(
    'f1Stage1',
    0,
    10.0,
    17.5,
    -13.8,
    -9.6,
    'E',
    'STAGE 1',
    'ステージ 1 · イベントスペース',
    'SEASONAL LUXURY POP-UP · 2026 WINTER',
    'stagePlinth',
    '#1c1a18',
    '#f8ecd0',
    '#d9b56e',
    { secondaryFace: 'S', lowIsland: true, height: 2.8 },
  ),
  shop(
    'f1InfoDesk',
    0,
    -13.8,
    -8.4,
    -13.4,
    -10.4,
    'S',
    'INFORMATION',
    'インフォメーション · 総合案内',
    'CONCIERGE · FLOOR GUIDE · TAX-FREE INFO',
    'infoDesk',
    '#221d19',
    '#f9eed6',
    '#d4b270',
    { lowIsland: true, height: 1.25, staffed: true },
  ),
  shop(
    'f1Berluti',
    0,
    10.5,
    24.0,
    -7.4,
    -2.8,
    'S',
    'Berluti',
    'ベルルッティ',
    'PARIS · VENEZIA LEATHER & BESPOKE SHOES',
    'walnutTailor',
    '#2d1f18',
    '#f7e9d2',
    '#c89c62',
    { staffed: true },
  ),
  shop(
    'f1Stage2',
    0,
    27.5,
    38.5,
    -7.4,
    -2.8,
    'S',
    'STAGE 2 · HANKYU MEN’S',
    'ステージ 2 · ポップアップ',
    'CURATED FLAGSHIP EXHIBITION',
    'darkMarble',
    '#1b1c20',
    '#f5edd8',
    '#cfa864',
  ),
  shop(
    'f1Montblanc',
    0,
    -22.5,
    -10.5,
    -7.4,
    -2.8,
    'S',
    'MONTBLANC',
    'モンブラン',
    'WRITING INSTRUMENTS · LEATHER · TIMEPIECES',
    'darkMarble',
    '#16171a',
    '#ffffff',
    '#d0d4da',
  ),
  shop(
    'f1Valextra',
    0,
    -35.2,
    -24.8,
    -8.4,
    -2.8,
    'S',
    'Valextra',
    'ヴァレクストラ',
    'MILANO · ARCHITECTURAL LEATHER GOODS',
    'champagneStone',
    '#f2ede4',
    '#22201e',
    '#b89c70',
  ),
  shop(
    'f1Dior',
    0,
    -39.0,
    -30.0,
    -22.8,
    -12.5,
    'W',
    'DIOR',
    'ディオール',
    'PARIS · MEN’S FLAGSHIP BOUTIQUE',
    'diorPearl',
    '#eae7e2',
    '#1f1e1c',
    '#bfa882',
    { staffed: true },
  ),
  shop(
    'f1Prada',
    0,
    -34.5,
    -25.5,
    -32.2,
    -24.8,
    'W',
    'PRADA',
    'プラダ',
    'MILANO · LEATHER GOODS & FOOTWEAR',
    'pradaCeladon',
    '#d5e0d4',
    '#1a1d1b',
    '#2c302e',
    { staffed: true },
  ),
  shop(
    'f1Gucci',
    0,
    -36.0,
    -28.0,
    -44.5,
    -34.8,
    'W',
    'GUCCI',
    'グッチ',
    'FIRENZE · BAGS · LEATHER · ACCESSORIES',
    'gucciEmerald',
    '#1c3028',
    '#f6ebd2',
    '#d2ae6c',
    { staffed: true },
  ),
  shop(
    'f1LouisVuitton',
    0,
    13.5,
    25.5,
    -29.5,
    -21.0,
    'N',
    'LOUIS VUITTON',
    'ルイ・ヴィトン',
    'PARIS · MEN’S FLAGSHIP SALON',
    'lvBronze',
    '#2c1f19',
    '#f8ebd0',
    '#d6b06e',
    { secondaryFace: 'E', staffed: true },
  ),
  shop(
    'f1LvAnnex',
    0,
    -1.0,
    10.5,
    -46.5,
    -39.2,
    'N',
    'LOUIS VUITTON · LEATHER',
    'ルイ・ヴィトン · レザーグッズ',
    'TRUNKS · BAGS · SMALL LEATHER GOODS',
    'lvBronze',
    '#2a1d17',
    '#f8ebd0',
    '#d6b06e',
  ),
  shop(
    'f1AccessoriesWorld',
    0,
    -21.5,
    -12.5,
    -29.0,
    -21.0,
    'N',
    'MEN’S ACCESSORIES WORLD',
    'メンズアクセサリーワールド',
    'DUNHILL · COACH · TUMI · FELISI · BAO BAO',
    'champagneStone',
    '#24201c',
    '#f5ead4',
    '#d4b476',
    { secondaryFace: 'W', lowIsland: true, staffed: true },
  ),
  shop(
    'f1SneakerEdit',
    0,
    -21.5,
    -13.5,
    -46.5,
    -39.8,
    'N',
    'PARABOOT · SALOMON',
    'パラブーツ・サロモン・スニーカー',
    'DESIGNER FOOTWEAR & LEATHER CARE',
    'eyewearOak',
    '#ece5d8',
    '#26221e',
    '#b69464',
    { lowIsland: true },
  ),
  shop(
    'f1Rimowa',
    0,
    -10.5,
    -1.5,
    -57.8,
    -51.8,
    'N',
    'RIMOWA',
    'リモワ',
    'COLOGNE 1898 · GROOVED ALUMINIUM LUGGAGE',
    'rimowaMetal',
    '#d8dce0',
    '#1c1f24',
    '#8c949e',
    { staffed: true },
  ),
  shop(
    'f1MensShoes',
    0,
    -23.0,
    -12.5,
    -57.8,
    -51.8,
    'N',
    'JOHN LOBB · J.M. WESTON',
    '紳士靴 · ジョンロブ・ウエストン',
    'CHRISTIAN LOUBOUTIN · SHOE REPAIR STUDIO',
    'walnutTailor',
    '#2c1f1a',
    '#f7ebd6',
    '#cfa866',
    { staffed: true },
  ),
  shop(
    'f1Louboutin',
    0,
    -35.0,
    -26.2,
    -55.5,
    -48.0,
    'W',
    'Christian Louboutin',
    'クリスチャン ルブタン',
    'PARIS · LUXURY FOOTWEAR & LEATHER',
    'darkMarble',
    '#261519',
    '#fff2e4',
    '#cf2434',
  ),

  // ==========================================================================
  // 2F (y = 6): International Luxury Boutiques + Atrium Overlook Balcony
  // ==========================================================================
  shop(
    'f2ThomBrowne',
    6,
    27.5,
    38.5,
    -8.2,
    -2.8,
    'S',
    'THOM BROWNE',
    'トム ブラウン',
    'NEW YORK · ARCHITECTURAL TAILORING',
    'champagneStone',
    '#e4e5e7',
    '#22252a',
    '#5c6470',
  ),
  shop(
    'f2Gucci',
    6,
    10.5,
    24.0,
    -8.2,
    -2.8,
    'S',
    'GUCCI',
    'グッチ',
    'READY-TO-WEAR & TAILORING · 2F',
    'gucciEmerald',
    '#1c3028',
    '#f6ebd2',
    '#d2ae6c',
    { staffed: true },
  ),
  shop(
    'f2Burberry',
    6,
    -22.5,
    -10.5,
    -8.2,
    -2.8,
    'S',
    'BURBERRY',
    'バーバリー',
    'LONDON · TRENCH HERITAGE & OUTERWEAR',
    'champagneStone',
    '#dfd4c2',
    '#26201a',
    '#a4845a',
    { staffed: true },
  ),
  shop(
    'f2Moncler',
    6,
    -35.2,
    -24.8,
    -9.2,
    -2.8,
    'S',
    'MONCLER',
    'モンクレール',
    'ALPINE LUXURY DOWN & GENIUS COLLECTIONS',
    'darkMarble',
    '#1d2128',
    '#f5f7fa',
    '#b8c2cc',
    { staffed: true },
  ),
  shop(
    'f2SaintLaurent',
    6,
    -39.0,
    -30.0,
    -22.8,
    -12.5,
    'W',
    'SAINT LAURENT',
    'サンローラン',
    'PARIS · RIVE DROITE MEN’S FLAGSHIP',
    'yslNoir',
    '#141416',
    '#ffffff',
    '#d6d4ce',
    { staffed: true },
  ),
  shop(
    'f2Prada',
    6,
    -34.5,
    -25.5,
    -32.2,
    -24.8,
    'W',
    'PRADA',
    'プラダ',
    'MILANO · READY-TO-WEAR SALON',
    'pradaCeladon',
    '#d5e0d4',
    '#1a1d1b',
    '#2c302e',
  ),
  shop(
    'f2Balenciaga',
    6,
    -36.0,
    -28.0,
    -44.8,
    -34.8,
    'W',
    'BALENCIAGA',
    'バレンシアガ',
    'PARIS · AVANT-GARDE COUTURE & STREET',
    'rimowaMetal',
    '#24262a',
    '#f2f4f6',
    '#9aa2ac',
    { staffed: true },
  ),
  shop(
    'f2MaisonMargiela',
    6,
    -21.5,
    -12.5,
    -28.5,
    -21.2,
    'N',
    'Maison Margiela',
    'メゾン マルジェラ',
    'PARIS · ATELIER DECONSTRUCTIONIST GALLERY',
    'margielaWhite',
    '#f5f4f0',
    '#1c1c1e',
    '#c8c6c0',
    { secondaryFace: 'W', staffed: true },
  ),
  shop(
    'f2Celine',
    6,
    13.5,
    25.0,
    -29.0,
    -21.2,
    'N',
    'CELINE',
    'セリーヌ',
    'PARIS · HAUTE MAROQUINERIE & MEN’S',
    'celineGold',
    '#1c1a18',
    '#f6ecd4',
    '#d4b26c',
    { secondaryFace: 'E', staffed: true },
  ),
  shop(
    'f2Loewe',
    6,
    -1.0,
    10.5,
    -46.5,
    -39.4,
    'N',
    'LOEWE',
    'ロエベ',
    'MADRID 1846 · CRAFTED LEATHER & KNITWEAR',
    'loeweOak',
    '#ede4d6',
    '#2a221c',
    '#b88e58',
    { staffed: true },
  ),
  shop(
    'f2BottegaVeneta',
    6,
    -21.5,
    -13.0,
    -46.5,
    -39.4,
    'N',
    'BOTTEGA VENETA',
    'ボッテガ・ヴェネタ',
    'VICENZA · INTRECCIATO CRAFT SALON',
    'bottegaWalnut',
    '#34261c',
    '#f5ece0',
    '#4d7c4f',
  ),
  shop(
    'f2Cdg',
    6,
    -23.0,
    -12.5,
    -57.8,
    -52.0,
    'N',
    'COMME des GARÇONS',
    'コム デ ギャルソン',
    'TOKYO · HOMME PLUS & PLAY',
    'cdgObsidian',
    '#141517',
    '#ffffff',
    '#d82c34',
    { staffed: true },
  ),
  shop(
    'f2Fendi',
    6,
    -10.5,
    -1.5,
    -57.8,
    -52.0,
    'N',
    'FENDI · DOLCE & GABBANA',
    'フェンディ・ドルチェ＆ガッバーナ',
    'ROMA · MILANO LUXURY MAISONS',
    'champagneStone',
    '#2b241d',
    '#f6e4bc',
    '#e2b858',
  ),
  shop(
    'f2Restrooms',
    6,
    -34.5,
    -26.5,
    -56.0,
    -51.5,
    'N',
    'RESTROOMS',
    '化粧室 · ベビーシート',
    '2F RESTROOMS',
    'restroomClosed',
    '#2b2826',
    '#f4eee4',
    '#bfa274',
  ),

  // ==========================================================================
  // 3F (y = 12): Designer Tailoring, JIMMY CHOO CAFÉ & Closed Members Lounge
  // ==========================================================================
  shop(
    'f3Zegna',
    12,
    27.5,
    38.5,
    -8.2,
    -2.8,
    'S',
    'ZEGNA',
    'ゼニア',
    'OASI ZEGNA · ITALIAN LUXURY TAILORING',
    'walnutTailor',
    '#2a221c',
    '#f5ece0',
    '#c8a26a',
    { staffed: true },
  ),
  shop(
    'f3TomFord',
    12,
    26.5,
    35.5,
    -21.5,
    -15.8,
    'N',
    'TOM FORD',
    'トム フォード',
    'EVENINGWEAR · SUITING · PRIVATE BLEND',
    'yslNoir',
    '#151517',
    '#f2ede4',
    '#b8a074',
  ),
  shop(
    'f3Ferragamo',
    12,
    10.5,
    24.0,
    -8.2,
    -2.8,
    'S',
    'FERRAGAMO · dunhill',
    'フェラガモ・ダンヒル',
    'TAILORING & LEATHER HERITAGE',
    'champagneStone',
    '#2b2420',
    '#f6eee0',
    '#cfa96e',
  ),
  shop(
    'f3AmiParis',
    12,
    -22.5,
    -10.5,
    -8.2,
    -2.8,
    'S',
    'AMI PARIS',
    'アミ・パリス',
    'PARISIAN EFFORTLESS LUXURY',
    'loeweOak',
    '#efe9de',
    '#201e1c',
    '#c82830',
  ),
  shop(
    'f3TheRow',
    12,
    -35.2,
    -24.8,
    -9.2,
    -2.8,
    'S',
    'THE ROW',
    'ザ・ロウ',
    'QUIET ARCHITECTURAL TAILORING',
    'theRowPlaster',
    '#f0ece4',
    '#2c2a26',
    '#bfb8ac',
    { staffed: true },
  ),
  shop(
    'f3YohjiYamamoto',
    12,
    -39.0,
    -30.0,
    -22.8,
    -12.5,
    'W',
    'Yohji Yamamoto',
    'ヨウジヤマモト',
    'POUR HOMME · AVANT-GARDE DRAPERY',
    'yohjiBlack',
    '#121315',
    '#ffffff',
    '#9a9ea6',
    { staffed: true },
  ),
  shop(
    'f3JamesPerse',
    12,
    -34.5,
    -25.5,
    -32.2,
    -24.8,
    'W',
    'JAMES PERSE',
    'ジェームス パース（2026-10 NEW）',
    'LOS ANGELES · REFINED COASTAL LUXURY',
    'jamesPerseTeak',
    '#e8dfd2',
    '#282420',
    '#a6845c',
    { staffed: true },
  ),
  shop(
    'f3JilSander',
    12,
    -36.0,
    -28.0,
    -44.8,
    -34.8,
    'W',
    'JIL SANDER · ETRO',
    'ジルサンダー・エトロ',
    'PURE MINIMALISM & ITALIAN PAISLEY',
    'theRowPlaster',
    '#f2f0ec',
    '#1e1f22',
    '#9e9890',
  ),
  shop(
    'f3JimmyChooBoutique',
    12,
    -21.5,
    -12.5,
    -28.5,
    -21.2,
    'N',
    'JIMMY CHOO',
    'ジミー チュウ',
    'LONDON · LUXURY FOOTWEAR & BAGS',
    'celineGold',
    '#282220',
    '#f8ecd8',
    '#d8b67c',
    { secondaryFace: 'S' },
  ),
  shop(
    'f3BrunelloCucinelli',
    12,
    13.5,
    25.0,
    -29.0,
    -21.2,
    'N',
    'BRUNELLO CUCINELLI',
    'ブルネロ クチネリ',
    'SOLOMEO · CASHMERE & ITALIAN SARTORIAL',
    'cucinelliSand',
    '#ebe3d5',
    '#2e2822',
    '#b89c74',
    { secondaryFace: 'E', staffed: true },
  ),
  shop(
    'f3GiorgioArmani',
    12,
    -1.0,
    10.5,
    -46.5,
    -39.4,
    'N',
    'GIORGIO ARMANI',
    'ジョルジオ アルマーニ',
    'MILANO · MADE TO MEASURE SALON',
    'armaniTaupe',
    '#2e2a28',
    '#f4efe8',
    '#b8a898',
    { staffed: true },
  ),
  shop(
    'f3LoroPiana',
    12,
    -10.5,
    -1.5,
    -57.8,
    -52.0,
    'N',
    'Loro Piana',
    'ロロ・ピアーナ',
    'FINE VICUÑA, CASHMERE & STORM SYSTEM',
    'loroKummel',
    '#5c2c24',
    '#f8efe2',
    '#d6b47a',
    { staffed: true },
  ),
  // Closed visual-only Members Lounge portal (STRICTLY NON-ENTERABLE!)
  shop(
    'f3MembersLoungeClosed',
    12,
    -23.0,
    -12.5,
    -57.8,
    -52.2,
    'N',
    'MEMBERS LOUNGE',
    'メンバーズラウンジ（会員専用）',
    'PRIVATE SALON · MEMBERS ONLY',
    'membersClosed',
    '#211a16',
    '#ecd9b2',
    '#c69f62',
  ),
  shop(
    'f3Restrooms',
    12,
    -34.5,
    -26.5,
    -56.0,
    -51.5,
    'N',
    'RESTROOMS',
    '化粧室 · AED',
    '3F RESTROOMS',
    'restroomClosed',
    '#2b2826',
    '#f4eee4',
    '#bfa274',
  ),

  // ==========================================================================
  // 4F (y = 15): Classic Suiting, Bespoke Tailoring & SE LONDON TEA ROOM
  // ==========================================================================
  shop(
    'f4MackintoshLondon',
    15,
    27.5,
    38.5,
    -8.2,
    -2.8,
    'S',
    'MACKINTOSH LONDON',
    'マッキントッシュ ロンドン',
    'SCOTTISH HERITAGE COATS & TAILORING',
    'walnutTailor',
    '#22272f',
    '#f5f0e6',
    '#c49e64',
  ),
  shop(
    'f4MackintoshPhil',
    15,
    10.5,
    24.0,
    -8.2,
    -2.8,
    'S',
    'MACKINTOSH PHILOSOPHY',
    'マッキントッシュ フィロソフィー',
    'BRITISH CONTEMPORARY SUITING',
    'brooksNavy',
    '#1f2d3e',
    '#f4efe4',
    '#cfa86c',
  ),
  shop(
    'f4JPress',
    15,
    -6.0,
    6.0,
    -8.2,
    -2.8,
    'S',
    'J.PRESS',
    'J.プレス · アイビートラッド',
    'NEW HAVEN 1902 · AMERICAN TRADITIONAL',
    'ralphMahogany',
    '#2c1f1a',
    '#f6ebd6',
    '#c8a25e',
  ),
  shop(
    'f4BrooksBrothers',
    15,
    -22.5,
    -10.5,
    -8.2,
    -2.8,
    'S',
    'Brooks Brothers',
    'ブルックス ブラザーズ',
    'ESTABLISHED 1818 · CLASSIC SUITING',
    'brooksNavy',
    '#182840',
    '#f8f2e4',
    '#d6b46e',
    { staffed: true },
  ),
  shop(
    'f4PoloRalphLauren',
    15,
    -35.2,
    -24.8,
    -9.2,
    -2.8,
    'S',
    'POLO RALPH LAUREN',
    'ポロ ラルフ ローレン',
    'HERITAGE TAILORING & CLUB STYLE',
    'ralphMahogany',
    '#1b3328',
    '#f7ecd2',
    '#d4b06a',
    { staffed: true },
  ),
  shop(
    'f4Kashiyama',
    15,
    -39.0,
    -30.0,
    -22.8,
    -12.5,
    'W',
    'KASHIYAMA PREMIUM',
    'オーダーサロン カシヤマ プレミアム',
    'BESPOKE MADE-TO-MEASURE & FORMAL SALON',
    'walnutTailor',
    '#231b16',
    '#f8ebd0',
    '#d8b472',
    { staffed: true },
  ),
  shop(
    'f4Lardini',
    15,
    -34.5,
    -25.5,
    -32.2,
    -24.8,
    'W',
    'LARDINI',
    'ラルディーニ',
    'FILOTTRANO · ITALIAN SARTORIAL JACKETS',
    'cucinelliSand',
    '#e8dfd0',
    '#2a241e',
    '#b89660',
    { staffed: true },
  ),
  shop(
    'f4PaulStuart',
    15,
    -36.0,
    -28.0,
    -44.8,
    -34.8,
    'W',
    'Paul Stuart · SLOWEAR',
    'ポール・スチュアート・スローウェア',
    'MADISON AVENUE CLASSIC TAILORING',
    'walnutTailor',
    '#28201b',
    '#f5ece0',
    '#c8a468',
  ),
  shop(
    'f4ThirdStyle',
    15,
    -21.5,
    -12.5,
    -28.5,
    -21.2,
    'N',
    '3rd STYLE',
    'サード スタイル · 紳士服飾雑貨',
    'TAGLIATORE · JOHN SMEDLEY · EMMETI',
    'thirdStyleWood',
    '#f2ede4',
    '#231e1a',
    '#b88e56',
    { secondaryFace: 'W', lowIsland: true, staffed: true },
  ),
  shop(
    'f4EmporioArmani',
    15,
    13.5,
    25.0,
    -29.0,
    -21.2,
    'N',
    'EMPORIO ARMANI',
    'エンポリオ アルマーニ',
    'CONTEMPORARY ITALIAN SUITING',
    'armaniTaupe',
    '#24262b',
    '#f4f2ec',
    '#b8bcc4',
    { secondaryFace: 'E' },
  ),
  shop(
    'f4Strasburgo',
    15,
    26.5,
    35.5,
    -21.5,
    -15.8,
    'N',
    'STRASBURGO',
    'ストラスブルゴ',
    'ARTISANAL SARTORIAL SELECT',
    'champagneStone',
    '#ece3d4',
    '#2a231d',
    '#b8925c',
  ),
  shop(
    'f4Boss',
    15,
    -1.0,
    10.5,
    -46.5,
    -39.4,
    'N',
    'BOSS',
    'ボス',
    'METZINGEN · PRECISION TAILORING',
    'bossCharcoal',
    '#1c1d20',
    '#f5f0e6',
    '#c9a672',
    { staffed: true },
  ),
  shop(
    'f4Funny',
    15,
    -35.0,
    -26.2,
    -55.5,
    -48.5,
    'W',
    'FUNNY',
    'ファニー · ウエスタン＆レザー',
    'BESPOKE LEATHER CRAFT & SILVERWARE',
    'ralphMahogany',
    '#342018',
    '#f6e8d2',
    '#d2a45e',
  ),

  // ==========================================================================
  // 5F (y = 18): GARAGE D.EDIT, Avant-Garde Gallery, TAX REFUND & Service
  // ==========================================================================
  shop(
    'f5Bape',
    18,
    27.5,
    38.5,
    -8.2,
    -2.8,
    'S',
    'A BATHING APE®',
    'ア ベイシング エイプ',
    'TOKYO STREETWEAR ICON · BAPE®',
    'bapeStreet',
    '#1d2220',
    '#f5f2e6',
    '#d2a648',
  ),
  shop(
    'f5NHoolywood',
    18,
    14.0,
    24.5,
    -8.2,
    -2.8,
    'S',
    'N.HOOLYWOOD · C.P. COMPANY',
    'N.ハリウッド・C.P.カンパニー',
    'CONTEMPORARY ARCHIVE & UTILITY',
    'darkMarble',
    '#202328',
    '#f2f4f6',
    '#9aa6b2',
  ),
  shop(
    'f5Kenzo',
    18,
    1.5,
    11.5,
    -8.2,
    -2.8,
    'S',
    'KENZO',
    'ケンゾー',
    'PARIS · TOKYO BOLD DESIGNER',
    'kenzoCrimson',
    '#7c1c22',
    '#ffffff',
    '#f2c84b',
    { staffed: true },
  ),
  shop(
    'f5Kolor',
    18,
    -11.0,
    -1.0,
    -8.2,
    -2.8,
    'S',
    'kolor',
    'カラー',
    'HYBRID TEXTILE & ARCHITECTURAL TAILORING',
    'rimowaMetal',
    '#2c3036',
    '#f4f2ec',
    '#e49a3a',
  ),
  shop(
    'f5Undercover',
    18,
    -23.5,
    -13.5,
    -8.2,
    -2.8,
    'S',
    'UNDERCOVER',
    'アンダーカバー',
    'WE MAKE NOISE NOT CLOTHES',
    'undercoverDark',
    '#141416',
    '#ffffff',
    '#c83232',
    { staffed: true },
  ),
  shop(
    'f5Y3',
    18,
    -35.2,
    -26.0,
    -9.2,
    -2.8,
    'S',
    'Y-3',
    'ワイスリー',
    'YOHJI YAMAMOTO × ADIDAS AVANT-GARDE SPORT',
    'yohjiBlack',
    '#121316',
    '#ffffff',
    '#d8dce2',
    { staffed: true },
  ),
  shop(
    'f5JunyaWatanabe',
    18,
    -39.0,
    -30.0,
    -22.8,
    -12.5,
    'W',
    'JUNYA WATANABE MAN',
    'ジュンヤ ワタナベ マン',
    'COMME des GARÇONS HOMME',
    'cdgObsidian',
    '#181a1e',
    '#f4f4f2',
    '#b8bec6',
  ),
  shop(
    'f5Diesel',
    18,
    -34.5,
    -25.5,
    -32.2,
    -24.8,
    'W',
    'DIESEL',
    'ディーゼル',
    'FOR SUCCESSFUL LIVING · DENIM LAB',
    'kenzoCrimson',
    '#b41822',
    '#ffffff',
    '#e0e4e8',
  ),
  shop(
    'f5HommePlisse',
    18,
    -36.0,
    -28.0,
    -44.8,
    -34.8,
    'W',
    'HOMME PLISSÉ ISSEY MIYAKE',
    'オム プリッセ イッセイ ミヤケ',
    'ARCHITECTURAL PLEATED MENSWEAR',
    'isseyPleats',
    '#eceef0',
    '#1c1f24',
    '#7c8490',
    { staffed: true },
  ),
  shop(
    'f5MaisonKitsune',
    18,
    -21.5,
    -12.5,
    -28.5,
    -21.2,
    'N',
    'Maison Kitsuné',
    'メゾン キツネ',
    'PARIS – TOKYO CONTEMPORARY',
    'loeweOak',
    '#f0e6d8',
    '#2a221c',
    '#c8643c',
    { secondaryFace: 'W' },
  ),
  // Signature GARAGE D.EDIT neon corrugated metallic centerpiece (official photo 02!)
  shop(
    'f5GarageDEdit',
    18,
    -21.0,
    -11.0,
    -46.8,
    -39.4,
    'N',
    'GARAGE D.EDIT',
    'ガラージュ D.EDIT',
    'AURALEE · COMOLI · WACKO MARIA · DESIGNER SELECT',
    'garageNeon',
    '#20222a',
    '#f6e4ff',
    '#e066ff',
    { secondaryFace: 'W', staffed: true },
  ),
  shop(
    'f5Neighborhood',
    18,
    13.5,
    24.5,
    -29.0,
    -21.2,
    'N',
    'NEIGHBORHOOD · RRL',
    'ネイバーフッド・ダブルアールエル',
    'CRAFT WITH PRIDE · HERITAGE DENIM',
    'bapeStreet',
    '#1c1d1f',
    '#f2ede2',
    '#b89c6a',
    { secondaryFace: 'E' },
  ),
  shop(
    'f5LargeTall',
    18,
    0.5,
    10.5,
    -46.5,
    -39.4,
    'N',
    'L&T · BIG & TALL',
    '大きいサイズの紳士服 L&T',
    'JOSEPH ABBOUD · BOSS · POLO RALPH LAUREN',
    'champagneStone',
    '#262930',
    '#f4f0e8',
    '#c4a872',
  ),
  // SW TAX REFUND (Global Blue) counter right beside SW lift corridor
  shop(
    'f5TaxRefund',
    18,
    31.5,
    40.5,
    -18.8,
    -14.2,
    'N',
    'TAX REFUND · Global Blue',
    '免税カウンター（グローバルブルー）',
    'TAX-FREE PROCEDURE · PASSPORT & RECEIPTS',
    'taxRefundBlue',
    '#004289',
    '#ffffff',
    '#4eb4f5',
    { height: 2.65, staffed: true },
  ),
  // SE Service Counter & Accessible Restrooms
  shop(
    'f5ServiceCounter',
    18,
    -22.5,
    -11.5,
    -58.2,
    -52.8,
    'N',
    'SERVICE COUNTER',
    'サービスカウンター · リペア・お渡し',
    'ALTERATIONS · ONLINE PICKUP · POINT CARD',
    'serviceDesk',
    '#26211c',
    '#f6ecd6',
    '#d2ae6e',
    { height: 2.65, staffed: true },
  ),
  shop(
    'f5RestroomsAccessible',
    18,
    -35.0,
    -26.2,
    -55.8,
    -50.8,
    'N',
    'ACCESSIBLE RESTROOMS',
    'ゆったりトイレ・オストメイト・化粧室',
    'MULTIPURPOSE · OSTOMATE · BABY CARE',
    'restroomClosed',
    '#1f3246',
    '#ffffff',
    '#74bde8',
  ),
]

// ============================================================================
// 5. Walkable Cafe Salons: 3F JIMMY CHOO CAFÉ & 4F LONDON TEA ROOM
// ============================================================================

export const hepNavioCafeCounters: readonly HepNavioCafeCounterSpec[] = [
  {
    id: 'cafeCounterJimmyChoo',
    y: 12,
    zone: 'jimmyChoo',
    title: 'JIMMY CHOO CAFÉ',
    jp: 'ジミー チュウ カフェ',
    sub: 'CHAMPAGNE · ESPRESSO · PATISSERIE · 3F',
    u0: -22.5,
    u1: -14.5,
    v0: -47.8,
    v1: -45.6,
    height: 2.24,
    face: 'N',
    bg: '#261f1e',
    fg: '#f9ecd4',
    accent: '#dfb97a',
  },
  {
    id: 'cafeCounterLondonTea',
    y: 15,
    zone: 'londonTea',
    title: 'LONDON TEA ROOM',
    jp: 'ロンドン ティールーム',
    sub: 'ROYAL MILK TEA · SCONES · EST. 1983 · 4F SE',
    u0: -22.5,
    u1: -13.5,
    v0: -59.5,
    v1: -57.2,
    height: 2.24,
    face: 'N',
    bg: '#3a1a1c',
    fg: '#f8edd8',
    accent: '#d6ae66',
  },
]

export const hepNavioCafeTables: readonly HepNavioCafeTableSpec[] = [
  // 3F JIMMY CHOO CAFÉ open lounge (u ∈ [-22.5, -13.5], v ∈ [-44.5, -38.5])
  { id: 'jcTable1', y: 12, zone: 'jimmyChoo', u: -20.6, v: -42.8, axis: 'v' },
  { id: 'jcTable2', y: 12, zone: 'jimmyChoo', u: -15.8, v: -42.8, axis: 'v' },
  { id: 'jcTable3', y: 12, zone: 'jimmyChoo', u: -20.6, v: -39.2, axis: 'v' },
  { id: 'jcTable4', y: 12, zone: 'jimmyChoo', u: -15.8, v: -39.2, axis: 'v' },

  // 4F LONDON TEA ROOM vintage SE mahogany salon (u ∈ [-22.0, -7.5], v ∈ [-55.5, -49.5])
  { id: 'ltTable1', y: 15, zone: 'londonTea', u: -20.2, v: -54.2, axis: 'v' },
  { id: 'ltTable2', y: 15, zone: 'londonTea', u: -14.8, v: -54.2, axis: 'v' },
  { id: 'ltTable3', y: 15, zone: 'londonTea', u: -20.2, v: -50.6, axis: 'v' },
  { id: 'ltTable4', y: 15, zone: 'londonTea', u: -14.8, v: -50.6, axis: 'v' },
]

// ============================================================================
// 6. Gallery Rest Benches & Floor Guide Monoliths
// ============================================================================

export const hepNavioBenches: readonly HepNavioBenchSpec[] = [
  // 2F SW Rest Space (matching official 2F map レストスペース)
  { id: 'bench2fSw1', y: 6, u: 37.0, v: -16.8, w: 3.2, d: 0.96, face: 'N', style: 'luxuryLeather' },
  { id: 'bench2fSw2', y: 6, u: 31.0, v: -16.8, w: 3.2, d: 0.96, face: 'N', style: 'luxuryLeather' },
  // 5F Gallery Benches
  { id: 'bench5fEast', y: 18, u: -17.0, v: -14.2, w: 3.2, d: 0.96, face: 'S', style: 'garageMetal' },
  { id: 'bench5fWest', y: 18, u: 17.5, v: -14.2, w: 3.2, d: 0.96, face: 'S', style: 'garageMetal' },
]

export const hepNavioGuides: readonly HepNavioGuideSpec[] = [
  { id: 'guideB1', y: -6, u: 5.2, v: -14.2, w: 1.5, d: 0.44, height: 2.35, face: 'N' },
  { id: 'guide1F', y: 0, u: 41.5, v: -7.2, w: 0.44, d: 1.5, height: 2.35, face: 'W' },
  { id: 'guide2F', y: 6, u: 41.5, v: -7.2, w: 0.44, d: 1.5, height: 2.35, face: 'W' },
  { id: 'guide3F', y: 12, u: 41.5, v: -7.2, w: 0.44, d: 1.5, height: 2.12, face: 'W' },
  { id: 'guide4F', y: 15, u: 41.5, v: -7.2, w: 0.44, d: 1.5, height: 2.12, face: 'W' },
  { id: 'guide5F', y: 18, u: 41.5, v: -7.2, w: 0.44, d: 1.5, height: 2.35, face: 'W' },
]

// ============================================================================
// 7. Floorplan Assembly (Slabs, Escalators, Colliders, Lanes & Pins)
// ============================================================================

export const hepNavioPlan = floorplan()
const fn = hepNavioPlan.at(navio)

// 7A. Walkable Floor Slabs (B1–5F) + B1 Direct Whity North Mall 1 Link
fn.polygon(-6, NAVIO_B1_UV as Point[], 'gallery')
fn.floor(
  -6,
  NAVIO_B1_WHITY_LINK_UV.u0,
  NAVIO_B1_WHITY_LINK_UV.v0,
  NAVIO_B1_WHITY_LINK_UV.u1,
  NAVIO_B1_WHITY_LINK_UV.v1,
  'gallery',
)
fn.polygon(0, NAVIO_MAIN_UV as Point[], 'gallery')
fn.polygon(6, NAVIO_ATRIUM_NOTCH_UV as Point[], 'gallery')
fn.polygon(12, NAVIO_ATRIUM_NOTCH_UV as Point[], 'gallery')
fn.polygon(15, NAVIO_MAIN_UV as Point[], 'gallery')
fn.polygon(18, NAVIO_MAIN_UV as Point[], 'gallery')

// 7B. Central Crossed Paired Escalators (B1 ↔ 1F ↔ 2F ↔ 3F ↔ 4F ↔ 5F)
export const hepNavioRampsByFloor = new Map<HepNavioFloorY, Ramp[]>()
for (const y of HEP_NAVIO_FLOORS) hepNavioRampsByFloor.set(y, [])

for (const r of HEP_NAVIO_RAMP_SPECS) {
  const flight = fn.stairs(
    r.fromY,
    r.fromUV[0],
    r.fromUV[1],
    r.toUV[0],
    r.toUV[1],
    r.w,
    'pair',
    r.toY - r.fromY,
  )
  hepNavioRampsByFloor.get(r.fromY)!.push(flight)
}

// 7C. Tracked UV OBB Colliders for 1:1 Spatial Self-Verification
type TrackedBoxUV = {
  readonly id: string
  readonly y: HepNavioFloorY
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly kind: 'column' | 'shop' | 'counter' | 'table' | 'bench' | 'guide'
}

const trackedBoxes: TrackedBoxUV[] = []

function registerCollider(
  id: string,
  y: HepNavioFloorY,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  height: number,
  kind: TrackedBoxUV['kind'],
) {
  fn.block(y, (u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0, 0, height)
  trackedBoxes.push({ id, y, u0, u1, v0, v1, kind })
}

// Columns (10 per floor across B1–5F)
for (const y of HEP_NAVIO_FLOORS) {
  const colH = Math.min(HEP_NAVIO_CEIL_SPECS[y].localCeilY - 0.04, 4.95)
  const hs = HEP_NAVIO_COLUMN_SIZE / 2
  for (const [idx, [cu, cv]] of HEP_NAVIO_COLUMNS_UV.entries()) {
    registerCollider(`col-${y}-${idx}`, y, cu - hs, cu + hs, cv - hs, cv + hs, colH, 'column')
  }
}

// Shops, Flagships, STAGE 1, Info Desk, Tax Refund, Service Counter, Members Lounge & Restrooms
for (const s of hepNavioShops) {
  registerCollider(s.id, s.y, s.u0, s.u1, s.v0, s.v1, s.height, 'shop')
}

// Cafe Counters (Jimmy Choo Cafe & London Tea Room)
for (const c of hepNavioCafeCounters) {
  registerCollider(c.id, c.y, c.u0, c.u1, c.v0, c.v1, c.height, 'counter')
}

// Cafe Tables + Chair Footprints (solid collider strictly wraps table + seated chairs!)
for (const t of hepNavioCafeTables) {
  const hw = t.axis === 'u' ? 1.04 : 0.62
  const hd = t.axis === 'u' ? 0.62 : 1.04
  registerCollider(t.id, t.y, t.u - hw, t.u + hw, t.v - hd, t.v + hd, 0.88, 'table')
}

// Rest Benches
for (const b of hepNavioBenches) {
  registerCollider(b.id, b.y, b.u - b.w / 2, b.u + b.w / 2, b.v - b.d / 2, b.v + b.d / 2, 0.92, 'bench')
}

// Floor Guide Monoliths
for (const g of hepNavioGuides) {
  registerCollider(g.id, g.y, g.u - g.w / 2, g.u + g.w / 2, g.v - g.d / 2, g.v + g.d / 2, g.height, 'guide')
}

// ============================================================================
// 8. Interactive Seats (24 Seats: 2F Rest Space, 3F Jimmy Choo Cafe,
//    4F London Tea Room & 5F Gallery Benches)
// ============================================================================

const builtSeats: Seat[] = []

for (const t of hepNavioCafeTables) {
  const seatH = 0.46
  if (t.axis === 'v') {
    // North chair faces South (-v -> yaw = pi), South chair faces North (+v -> yaw = 0)
    builtSeats.push(
      chair(navio, `${t.id}_n`, t.y, t.u, t.v + 0.64, pi, seatH, t.u + 1.15, t.v + 0.64),
      chair(navio, `${t.id}_s`, t.y, t.u, t.v - 0.64, 0, seatH, t.u - 1.15, t.v - 0.64),
    )
  } else {
    builtSeats.push(
      chair(navio, `${t.id}_w`, t.y, t.u + 0.64, t.v, -halfPi, seatH, t.u + 0.64, t.v + 1.15),
      chair(navio, `${t.id}_e`, t.y, t.u - 0.64, t.v, halfPi, seatH, t.u - 0.64, t.v - 1.15),
    )
  }
}

for (const b of hepNavioBenches) {
  const faceYaw = b.face === 'N' ? 0 : pi
  const standOff = b.face === 'N' ? b.d / 2 + 0.56 : -(b.d / 2 + 0.56)
  for (const [k, du] of [-0.72, 0.72].entries()) {
    builtSeats.push(
      chair(navio, `${b.id}_${k + 1}`, b.y, b.u + du, b.v, faceYaw, 0.45, b.u + du, b.v + standOff),
    )
  }
}

export const hepNavioSeats: readonly Seat[] = builtSeats

// ============================================================================
// 9. Boutique, Concierge, Cafe & Tax Refund Staff (Strictly Inside Colliders)
// ============================================================================

function faceDirToLocalYaw(face: HepNavioFaceDir): number {
  if (face === 'N') return 0
  if (face === 'S') return pi
  if (face === 'W') return halfPi
  return -halfPi
}

const builtStaff: HepNavioStaffSpec[] = []

for (const s of hepNavioShops) {
  if (!s.staffed) continue
  const [x, z] = navioToWorld((s.u0 + s.u1) / 2, (s.v0 + s.v1) / 2)
  builtStaff.push({
    x,
    y: s.y,
    z,
    yaw: navio.yaw + faceDirToLocalYaw(s.face),
    role: s.staffRole ?? 'retail',
  })
}

for (const c of hepNavioCafeCounters) {
  for (const f of [0.32, 0.68]) {
    const u = c.u0 + (c.u1 - c.u0) * f
    const v = (c.v0 + c.v1) / 2
    const [x, z] = navioToWorld(u, v)
    builtStaff.push({
      x,
      y: c.y,
      z,
      yaw: navio.yaw + faceDirToLocalYaw(c.face),
      role: 'food',
    })
  }
}

export const hepNavioStaff: readonly HepNavioStaffSpec[] = builtStaff

// ============================================================================
// 10. Crowd Lanes & Curated Meeting Points (All Floors B1F–5F)
// ============================================================================

// B1F lanes (including direct pedestrian stream through Whity North Mall 1 H-40 link!)
fn.lane(-6, -2.0, 9.5, -2.0, -17.5, 10)
fn.lane(-6, 47.0, -7.2, 40.0, -10.0, 4)
fn.lane(-6, 38.0, -10.5, 10.0, -18.5, 9)
fn.lane(-6, -26.0, -18.8, 10.0, -18.8, 10)
fn.lane(-6, -25.5, -18.8, -25.5, -48.0, 8)
fn.lane(-6, -22.0, -37.2, 10.0, -37.2, 9)
fn.lane(-6, -22.0, -48.5, 4.0, -48.5, 6)

// 1F lanes (Main entrance atrium -> STAGE 1 -> Luxury Flagships -> SW Lift Hall)
fn.lane(0, 0.0, -4.5, 0.0, -18.5, 9)
fn.lane(0, 47.0, -7.2, 40.0, -10.5, 5)
fn.lane(0, 38.0, -10.5, 19.5, -15.5, 7)
fn.lane(0, -27.0, -18.6, 10.5, -18.6, 11)
fn.lane(0, -25.0, -18.6, -25.0, -48.0, 9)
fn.lane(0, -22.0, -37.2, 10.5, -37.2, 9)
fn.lane(0, -22.0, -48.5, 2.0, -48.5, 7)

// 2F lanes (Atrium Overlook Promenade & International Luxury Galleries)
fn.lane(6, 47.0, -7.2, 40.0, -10.5, 4)
fn.lane(6, 37.0, -10.5, 9.5, -18.5, 8)
fn.lane(6, -27.0, -18.6, 10.5, -18.6, 11)
fn.lane(6, -25.0, -18.6, -25.0, -48.0, 8)
fn.lane(6, -22.0, -37.2, 10.5, -37.2, 9)
fn.lane(6, -22.0, -48.5, 2.0, -48.5, 7)

// 3F lanes (Atrium Overlook, Designer Salons & Jimmy Choo Cafe Promenade)
fn.lane(12, 47.0, -7.2, 40.0, -10.5, 4)
fn.lane(12, 37.0, -10.5, 9.5, -18.5, 8)
fn.lane(12, -27.0, -18.6, 10.5, -18.6, 10)
fn.lane(12, -25.0, -18.6, -25.0, -48.0, 8)
fn.lane(12, -22.0, -37.2, 10.5, -37.2, 9)
fn.lane(12, -22.0, -49.1, 2.0, -49.1, 7)

// 4F lanes (Classic Suiting, 3rd STYLE & SE London Tea Room Promenade)
fn.lane(15, 47.0, -7.2, 40.0, -10.5, 4)
fn.lane(15, 37.0, -10.5, 9.5, -18.5, 8)
fn.lane(15, -27.0, -18.6, 10.5, -18.6, 10)
fn.lane(15, -25.0, -18.6, -25.0, -47.5, 8)
fn.lane(15, -22.0, -37.2, 10.5, -37.2, 9)
fn.lane(15, -23.0, -47.8, -5.0, -47.8, 6)

// 5F lanes (GARAGE D.EDIT, Avant-Garde Row, SW Tax Refund & SE Service Counter)
fn.lane(18, 47.0, -7.2, 40.0, -10.5, 4)
fn.lane(18, 37.0, -10.8, 9.5, -18.6, 8)
fn.lane(18, -27.0, -18.6, 10.5, -18.6, 10)
fn.lane(18, -25.0, -18.6, -25.0, -48.0, 8)
fn.lane(18, -22.0, -37.2, 10.5, -37.2, 9)
fn.lane(18, -22.0, -48.8, 2.0, -48.8, 7)

function meetingAt(y: HepNavioFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = navioToWorld(u, v)
  return { x, y, z, yaw: navio.yaw + localYaw }
}

export const hepNavioMeetingPoints: readonly Spawn[] = [
  meetingAt(-6, -2.0, -13.0, pi), // B1F Whity Link Arrival Hall
  meetingAt(-6, -24.0, -24.0, halfPi), // B1F Men's Beauty & Eyewear Promenade
  meetingAt(0, 6.2, -13.0, -halfPi), // 1F Entrance Atrium & STAGE 1
  meetingAt(0, -10.5, -18.8, 0), // 1F Information & Central Promenade
  meetingAt(6, 0.0, -18.5, 0), // 2F Atrium Overlook Balcony
  meetingAt(6, -26.0, -22.0, -halfPi), // 2F Saint Laurent / Moncler Corner
  meetingAt(12, 0.0, -18.5, 0), // 3F Atrium Overlook Balcony
  meetingAt(12, -18.2, -37.2, pi), // 3F JIMMY CHOO CAFÉ Entrance
  meetingAt(15, 0.0, -18.5, pi), // 4F Classic Suiting Central Hall
  meetingAt(15, -17.5, -47.8, pi), // 4F LONDON TEA ROOM Entrance
  meetingAt(18, -16.0, -37.2, pi), // 5F GARAGE D.EDIT Gallery
  meetingAt(18, 36.0, -11.2, pi), // 5F TAX REFUND (Global Blue) Lounge
]

// ============================================================================
// 11. Curated Trilingual Search Pins (HUD Floor Anchor WITHOUT arrival on
//     EVERY floor B1, 1F, 2F, 3F, 4F, 5F + Landmark/Cafe/Service Pins!)
// ============================================================================

function arrivalUV(y: HepNavioFloorY, u0: number, u1: number, v0: number, v1: number): Rect {
  const [x, z] = navioToWorld((u0 + u1) / 2, (v0 + v1) / 2)
  return orientedRect(y, x, z, u1 - u0, v1 - v0, navio.yaw)
}

// --- B1F Pins ---
// Main Floor Anchor (NO arrival!)
fn.pin(
  -6,
  -2.0,
  -14.5,
  'hepNavioB1',
  'mall',
  '阪急男士馆 OSAKA B1F · Whity 直连',
  "Hankyu Men's Osaka B1F · Whity Link",
  '阪急メンズ大阪 B1F（ホワイティ直結）',
  '由 Whity 梅田 North Mall 1（H-40 旁）直通进入阪急男士馆地下一层，汇聚男士美妆香氛、眼镜画廊与 Paul Smith、TOMORROWLAND、A.P.C.、Theory 等当代休闲品牌。',
  "Direct B1F link from Whity Umeda North Mall 1 (near H-40) into Hankyu Men's Osaka basement, featuring Men's Beauty, Eyewear Gallery, Paul Smith, TOMORROWLAND, A.P.C. and Theory.",
)
fn.pin(
  -6,
  -2.0,
  3.0,
  'hepNavioB1WhityPortal',
  'mall',
  'HEP NAVIO B1 Whity 北街联络口',
  'HEP NAVIO B1 Whity North Mall Link',
  'HEPナビオ B1F ホワイティ連絡口',
  '衔接 Whity 梅田ノースモール 1 与阪急男士馆 B1F 的无障碍地下通道，可经中央交叉扶梯或西南侧主电梯直上 1F–5F。',
  "Step-free underground connector between Whity Umeda North Mall 1 and Hankyu Men's Osaka B1F, leading to the central escalators and SW main lift.",
  { arrival: [arrivalUV(-6, -5.6, 1.6, -2.0, 7.0)] },
)
fn.pin(
  -6,
  -24.2,
  -24.0,
  'hepNavioB1Beauty',
  'mall',
  '阪急男士馆 B1F 美妆香氛与眼镜馆',
  "Hankyu Men's B1F Beauty & Eyewear",
  '阪急メンズ大阪 B1F メンズビューティー・アイウェア',
  '以浅色洞石香氛展柜（CREED、Maison Francis Kurkdjian）与原木圆桌眼镜画廊为核心的男士理容精品区。',
  "Dedicated men's fragrance, grooming, and optical gallery featuring travertine perfume vitrines and warm oak eyewear display tables.",
  { arrival: [arrivalUV(-6, -26.2, -21.8, -28.0, -19.5)] },
)

// --- 1F Pins (existing `hepNavio` at (356,106) preserved; plus 1F anchor & landmarks) ---
// Main Floor Anchor (NO arrival!)
fn.pin(
  0,
  6.8,
  -13.8,
  'hepNavio1fStage1',
  'mall',
  '阪急男士馆 OSAKA 1F · STAGE 1 旗舰大堂',
  "Hankyu Men's Osaka 1F · STAGE 1",
  '阪急メンズ大阪 1F ステージ1',
  '三层挑高玻璃入口中庭与悬吊灯柱下方的一层奢品旗舰大厅，环绕 STAGE 1 活动展台、Louis Vuitton、Berluti、Dior、Prada、Gucci、RIMOWA 与男士配饰世界。',
  "Flagship luxury ground hall beneath the 3-storey entrance light sculpture, centered on the STAGE 1 event plinth and surrounded by Louis Vuitton, Berluti, Dior, Prada, Gucci, and RIMOWA.",
)
fn.pin(
  0,
  10.8,
  -25.0,
  'hepNavio1fLv',
  'mall',
  'Louis Vuitton 阪急男士馆 1F',
  "Louis Vuitton Hankyu Men's 1F",
  'ルイ・ヴィトン 阪急メンズ大阪 1F',
  '深胡桃木与香槟铜打造的 Louis Vuitton 男士旗舰沙龙，面向一层中央大堂与扶梯厅。',
  "Louis Vuitton men's flagship boutique finished in dark walnut and champagne bronze beside the 1F central hall.",
  { arrival: [arrivalUV(0, 9.8, 13.2, -29.0, -21.0)] },
)
fn.pin(
  0,
  -27.2,
  -18.8,
  'hepNavio1fDiorPrada',
  'mall',
  'Dior · Prada · Gucci 1F 精品区',
  'Dior, Prada & Gucci 1F Flagships',
  'ディオール・プラダ・グッチ 1F',
  '一层东北翼国际顶级奢侈品牌旗舰集群，汇集 Dior、Prada、Gucci、Valextra 与 Montblanc。',
  'Northeast 1F luxury maison cluster uniting Dior, Prada, Gucci, Valextra, and Montblanc.',
  { arrival: [arrivalUV(0, -30.0, -25.2, -32.0, -14.0)] },
)
fn.pin(
  0,
  -11.0,
  -15.2,
  'hepNavio1fInfo',
  'mall',
  '阪急男士馆 1F 咨询台与配饰世界',
  "Hankyu Men's 1F Info & Accessories World",
  '阪急メンズ大阪 1F インフォメーション・アクセサリー',
  '提供双语导览与免税指引的一层咨询台，紧邻 2026 年焕新的男士配饰世界（dunhill、COACH、TUMI、RIMOWA）。',
  "1F bilingual information concierge beside the renewed Men's Accessories World featuring dunhill, COACH, TUMI, and RIMOWA.",
  { arrival: [arrivalUV(0, -14.0, -8.2, -16.8, -13.6)] },
)

// --- 2F Pins ---
// Main Floor Anchor (NO arrival!)
fn.pin(
  6,
  0.0,
  -18.2,
  'hepNavio2f',
  'mall',
  '阪急男士馆 OSAKA 2F · 国际顶奢精品廊',
  "Hankyu Men's Osaka 2F · International Luxury",
  '阪急メンズ大阪 2F インターナショナルブティック',
  '环绕三层挑空悬吊灯柱的玻璃观景回廊，全层荟萃 Saint Laurent、Moncler、Burberry、CELINE、LOEWE、Bottega Veneta、Maison Margiela、COMME des GARÇONS 与 BALENCIAGA。',
  'Second-floor glass balcony overlooking the 3-storey entrance light sculpture, home to Saint Laurent, Moncler, Burberry, CELINE, LOEWE, Bottega Veneta, Maison Margiela, COMME des GARÇONS, and BALENCIAGA.',
)
fn.pin(
  6,
  -27.2,
  -18.8,
  'hepNavio2fSaintLaurent',
  'mall',
  'Saint Laurent · Moncler · Burberry 2F',
  'Saint Laurent, Moncler & Burberry 2F',
  'サンローラン・モンクレール・バーバリー 2F',
  '二层东北翼顶级男装旗舰廊，以黑白纹理大理石与拉丝古铜框架呈现巴黎与伦敦奢品沙龙。',
  'Northeast 2F luxury runway housing Saint Laurent, Moncler, Burberry, Prada, and BALENCIAGA.',
  { arrival: [arrivalUV(6, -30.0, -25.2, -23.0, -13.0)] },
)
fn.pin(
  6,
  10.8,
  -25.0,
  'hepNavio2fCelineLoewe',
  'mall',
  'CELINE · LOEWE · Bottega Veneta 2F',
  'CELINE, LOEWE & Bottega Veneta 2F',
  'セリーヌ・ロエベ・ボッテガ・ヴェネタ 2F',
  '二层中南区国际精品沙龙群，毗邻中央交叉扶梯与 Maison Margiela、COMME des GARÇONS。',
  'Central-south 2F luxury salons uniting CELINE, LOEWE, Bottega Veneta, Maison Margiela, and COMME des GARÇONS.',
  { arrival: [arrivalUV(6, 9.8, 13.2, -29.0, -21.0)] },
)

// --- 3F Pins ---
// Main Floor Anchor (NO arrival!)
fn.pin(
  12,
  0.0,
  -18.2,
  'hepNavio3f',
  'mall',
  '阪急男士馆 OSAKA 3F · 设计师与高级定制',
  "Hankyu Men's Osaka 3F · Designer & Tailoring",
  '阪急メンズ大阪 3F デザイナーズ＆テーラリング',
  '汇聚 Brunello Cucinelli、Giorgio Armani、Loro Piana、THE ROW、Yohji Yamamoto、ZEGNA 与 2026 年 10 月新开 JAMES PERSE，并设 JIMMY CHOO CAFÉ 咖啡沙龙。',
  'Third-floor designer tailoring gallery uniting Brunello Cucinelli, Giorgio Armani, Loro Piana, THE ROW, Yohji Yamamoto, ZEGNA, JAMES PERSE (opened Oct 2026), and JIMMY CHOO CAFÉ.',
)
fn.pin(
  12,
  -18.2,
  -37.2,
  'hepNavio3fJimmyChooCafe',
  'mall',
  'JIMMY CHOO CAFÉ 阪急男士馆 3F',
  'JIMMY CHOO CAFÉ · 3F',
  'ジミー チュウ カフェ 阪急メンズ大阪 3F',
  '位于阪急男士馆三层中东侧的奢华香槟铜与丝绒咖啡沙龙，可步入落座品尝意式浓缩、甜点与香槟。',
  'Walk-in champagne-bronze and velvet luxury cafe lounge on 3F offering espresso, pastries, and seated bistro tables.',
  { arrival: [arrivalUV(12, -23.0, -13.5, -45.2, -36.6)] },
)
fn.pin(
  12,
  -23.5,
  -27.5,
  'hepNavio3fJamesPerse',
  'mall',
  'JAMES PERSE · THE ROW · Yohji Yamamoto 3F',
  'JAMES PERSE, THE ROW & Yohji Yamamoto 3F',
  'ジェームス パース・ザ・ロウ・ヨウジヤマモト 3F',
  '三层东北设计师集群，含 2026 年 10 月全新开幕的 JAMES PERSE 与 Yohji Yamamoto、THE ROW、AMI PARIS。',
  'Northeast 3F designer cluster featuring the October 2026 JAMES PERSE boutique alongside THE ROW, Yohji Yamamoto, and AMI PARIS.',
  { arrival: [arrivalUV(12, -25.0, -22.2, -32.0, -23.0)] },
)

// --- 4F Pins ---
// Main Floor Anchor (NO arrival!)
fn.pin(
  15,
  0.0,
  -18.2,
  'hepNavio4f',
  'mall',
  '阪急男士馆 OSAKA 4F · 经典西服与定制沙龙',
  "Hankyu Men's Osaka 4F · Classic Suiting",
  '阪急メンズ大阪 4F クラシック・オーダースーツ',
  '铺设温润拼花实木地板的四层绅士西服与定制楼层，集结 Polo Ralph Lauren、Brooks Brothers、LARDINI、BOSS、KASHIYAMA PREMIUM 及东南角伦敦茶室。',
  'Fourth-floor classic suiting and bespoke tailoring gallery with warm parquet floors, featuring Polo Ralph Lauren, Brooks Brothers, LARDINI, BOSS, KASHIYAMA PREMIUM, and LONDON TEA ROOM.',
)
fn.pin(
  15,
  -17.5,
  -48.2,
  'hepNavio4fLondonTeaRoom',
  'mall',
  'LONDON TEA ROOM 伦敦茶室 4F',
  'LONDON TEA ROOM · 4F',
  'ロンドン ティールーム 阪急メンズ大阪 4F',
  '1983 年创立于大阪的英伦红木与黄铜复古茶室，位于四层东南角，可步入体验招牌皇家奶茶与英式司康。',
  'Beloved Osaka vintage British mahogany and brass tea salon tucked in the 4F SE corner, serving signature royal milk tea and scones.',
  { arrival: [arrivalUV(15, -23.0, -12.0, -56.8, -47.2)] },
)
fn.pin(
  15,
  -27.2,
  -18.8,
  'hepNavio4fKashiyama',
  'mall',
  'KASHIYAMA PREMIUM 高级定制沙龙 4F',
  'KASHIYAMA PREMIUM Bespoke Salon 4F',
  'オーダーサロン カシヤマ プレミアム 4F',
  '位于四层东北角的量体裁衣定制沙龙，毗邻 Polo Ralph Lauren、Brooks Brothers 与 LARDINI。',
  'Bespoke made-to-measure tailoring and formalwear salon in the 4F northeast corner beside Polo Ralph Lauren, Brooks Brothers, and LARDINI.',
  { arrival: [arrivalUV(15, -30.0, -25.2, -23.0, -13.0)] },
)

// --- 5F Pins ---
// Main Floor Anchor (NO arrival!)
fn.pin(
  18,
  0.0,
  -18.2,
  'hepNavio5f',
  'mall',
  '阪急男士馆 OSAKA 5F · GARAGE D.EDIT 潮奢',
  "Hankyu Men's Osaka 5F · GARAGE D.EDIT",
  '阪急メンズ大阪 5F ガラージュ D.EDIT',
  '以波纹金属墙与紫粉霓虹为标志的五层前卫潮奢买手楼层，汇聚 GARAGE D.EDIT、Y-3、UNDERCOVER、kolor、KENZO、BAPE、HOMME PLISSÉ 及西南侧 Global Blue 免税柜台。',
  'Fifth-floor avant-garde designer gallery anchored by the metallic neon GARAGE D.EDIT edit, Y-3, UNDERCOVER, kolor, KENZO, BAPE, HOMME PLISSÉ, and the SW Global Blue Tax Refund desk.',
)
fn.pin(
  18,
  -16.0,
  -37.2,
  'hepNavio5fGarage',
  'mall',
  'GARAGE D.EDIT 前卫买手画廊 5F',
  'GARAGE D.EDIT Gallery · 5F',
  'ガラージュ D.EDIT 阪急メンズ大阪 5F',
  '汇集 AURALEE、COMOLI、WACKO MARIA 等精选前卫设计师品牌的标志性波纹铝板与霓虹买手空间。',
  'Signature corrugated-aluminum and violet-neon contemporary edit curating AURALEE, COMOLI, WACKO MARIA, and leading avant-garde labels.',
  { arrival: [arrivalUV(18, -22.0, -10.5, -39.2, -35.8)] },
)
fn.pin(
  18,
  36.0,
  -11.5,
  'hepNavio5fTaxRefund',
  'mall',
  'TAX REFUND 免税柜台 (Global Blue) 5F',
  'TAX REFUND (Global Blue) · 5F',
  '免税カウンター TAX REFUND 5F',
  '位于阪急男士馆五层西南电梯厅旁的 Global Blue 退税专柜，为海外访客集中办理全馆免税退税手续。',
  "Global Blue tax-free refund counter positioned right beside the 5F SW elevator hall for all Hankyu Men's Osaka purchases.",
  { arrival: [arrivalUV(18, 31.2, 40.8, -14.0, -10.2)] },
)
fn.pin(
  18,
  -17.0,
  -50.2,
  'hepNavio5fService',
  'mall',
  '阪急男士馆 5F 服务台与无障碍卫生间',
  "Hankyu Men's 5F Service Counter & Restrooms",
  '阪急メンズ大阪 5F サービスカウンター・ゆったりトイレ',
  '五层东南侧服务柜台（西服修改取件、线上提货、失物招领）及配备造口与无障碍设施的多功能卫生间。',
  '5F southeast Service Counter for alterations, online pickups, and loyalty assistance beside accessible multipurpose restrooms.',
  { arrival: [arrivalUV(18, -23.0, -11.2, -52.5, -48.5)] },
)

// ============================================================================
// 12. Camera Ceilings (World Space — Exact Escalator Wells & Atrium Holes)
// ============================================================================

const MAIN_WORLD_OUTLINE = navioRingToWorld(NAVIO_MAIN_UV)
const ATRIUM_NOTCH_WORLD_OUTLINE = navioRingToWorld(NAVIO_ATRIUM_NOTCH_UV)
const B1_WORLD_OUTLINE = navioRingToWorld(NAVIO_B1_UV)
const B1_LINK_WORLD_OUTLINE = navioRingToWorld([
  [NAVIO_B1_WHITY_LINK_UV.u0, -1.9],
  [NAVIO_B1_WHITY_LINK_UV.u1, -1.9],
  [NAVIO_B1_WHITY_LINK_UV.u1, 8.0],
  [NAVIO_B1_WHITY_LINK_UV.u0, 8.0],
])
const LIFT_HOLE_WORLD = navioRingToWorld(boxToUVRing(NAVIO_LIFT_SHAFT_UV, 0.04))

export const hepNavioCameraCeilings: readonly HepNavioCameraCeiling[] = [
  {
    id: 'hepNavioB1Ceiling',
    y: -6,
    clear: HEP_NAVIO_CEIL_SPECS[-6].cameraClear,
    top: HEP_NAVIO_CEIL_SPECS[-6].cameraTop,
    outline: B1_WORLD_OUTLINE,
    ramps: hepNavioRampsByFloor.get(-6)!,
    holes: [LIFT_HOLE_WORLD],
  },
  {
    id: 'hepNavioB1WhityLinkCeiling',
    y: -6,
    clear: HEP_NAVIO_CEIL_SPECS[-6].cameraClear,
    top: HEP_NAVIO_CEIL_SPECS[-6].cameraTop,
    outline: B1_LINK_WORLD_OUTLINE,
    ramps: [],
  },
  {
    id: 'hepNavio1fCeiling',
    y: 0,
    clear: HEP_NAVIO_CEIL_SPECS[0].cameraClear,
    top: HEP_NAVIO_CEIL_SPECS[0].cameraTop,
    outline: ATRIUM_NOTCH_WORLD_OUTLINE,
    ramps: hepNavioRampsByFloor.get(0)!,
    holes: [LIFT_HOLE_WORLD],
  },
  {
    id: 'hepNavio2fCeiling',
    y: 6,
    clear: HEP_NAVIO_CEIL_SPECS[6].cameraClear,
    top: HEP_NAVIO_CEIL_SPECS[6].cameraTop,
    outline: ATRIUM_NOTCH_WORLD_OUTLINE,
    ramps: hepNavioRampsByFloor.get(6)!,
    holes: [LIFT_HOLE_WORLD],
  },
  {
    id: 'hepNavio3fCeiling',
    y: 12,
    clear: HEP_NAVIO_CEIL_SPECS[12].cameraClear,
    top: HEP_NAVIO_CEIL_SPECS[12].cameraTop,
    outline: MAIN_WORLD_OUTLINE,
    ramps: hepNavioRampsByFloor.get(12)!,
    holes: [LIFT_HOLE_WORLD],
  },
  {
    id: 'hepNavio4fCeiling',
    y: 15,
    clear: HEP_NAVIO_CEIL_SPECS[15].cameraClear,
    top: HEP_NAVIO_CEIL_SPECS[15].cameraTop,
    outline: MAIN_WORLD_OUTLINE,
    ramps: hepNavioRampsByFloor.get(15)!,
    holes: [LIFT_HOLE_WORLD],
  },
  {
    id: 'hepNavio5fCeiling',
    y: 18,
    clear: HEP_NAVIO_CEIL_SPECS[18].cameraClear,
    top: HEP_NAVIO_CEIL_SPECS[18].cameraTop,
    outline: MAIN_WORLD_OUTLINE,
    ramps: [],
    holes: [LIFT_HOLE_WORLD],
  },
]

// ============================================================================
// 13. Six Curated 4K Survey Spots (One Per Floor B1F–5F)
// ============================================================================

function navioSpot(
  name: string,
  y: HepNavioFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch = -0.04,
  dist = 3.2,
): SurveySpot {
  const [x, z] = navioToWorld(u, v)
  const [tx, tz] = navioToWorld(tu, tv)
  return [name, +x.toFixed(2), y, +z.toFixed(2), +tx.toFixed(2), +tz.toFixed(2), pitch, dist]
}

export const hepNavioSurveySpots: readonly SurveySpot[] = [
  // 1. B1F Whity Link arrival looking into Paul Smith, Men's Beauty & Eyewear Gallery
  navioSpot('hep-navio-b1-whity', -6, -2.0, -3.5, -18.5, -22.5, -0.04, 3.4),
  // 2. 1F Luxury Flagship Hall under 3-storey hanging light rods looking toward STAGE 1 & Louis Vuitton
  navioSpot('hep-navio-1f-stage1', 0, -2.5, -11.5, 13.5, -14.5, -0.14, 3.4),
  // 3. 2F Atrium Overlook balcony framing 3-storey hanging lights & International Luxury Boutiques
  navioSpot('hep-navio-2f-overlook', 6, 0.0, -18.4, 0.0, -7.5, -0.06, 3.2),
  // 4. 3F Designer Tailoring & walkable JIMMY CHOO CAFÉ velvet/brass salon
  navioSpot('hep-navio-3f-jimmy-choo', 12, -18.0, -37.2, -18.5, -46.8, -0.02, 2.8),
  // 5. 4F Classic Suiting & SE LONDON TEA ROOM mahogany British salon
  navioSpot('hep-navio-4f-london-tea', 15, -17.5, -47.8, -18.0, -58.2, -0.02, 2.8),
  // 6. 5F GARAGE D.EDIT neon corrugated metallic gallery & avant-garde corridor
  navioSpot('hep-navio-5f-garage-edit', 18, -16.0, -36.6, -16.0, -45.5, -0.03, 3.2),
]

// ============================================================================
// 14. Pure-Node Spatial Integrity & Contract Self-Audit
// ============================================================================

const navioPlanUV: Point[] = navioPlan.map(([x, z]) => worldToNavio(x, z))

function distToPolyUV(poly: readonly Point[], u: number, v: number): number {
  let best = Infinity
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % poly.length]
    const dx = x2 - x1
    const dy = y2 - y1
    const l2 = dx * dx + dy * dy
    const t = Math.max(0, Math.min(1, ((u - x1) * dx + (v - y1) * dy) / l2))
    const d = Math.hypot(u - (x1 + t * dx), v - (y1 + t * dy))
    if (d < best) best = d
  }
  return best
}

function inFloorWalkableUV(y: HepNavioFloorY, u: number, v: number): boolean {
  const poly = outlineForFloorUV(y)
  if (inRing(poly as Point[], u, v)) return true
  if (y === -6 && inBoxUV(NAVIO_B1_WHITY_LINK_UV, u, v, 0)) return true
  return false
}

// 14A. Verify every floor outline sits strictly >= 1.65 m inside navioPlan
for (const [label, poly] of [
  ['NAVIO_MAIN_UV', NAVIO_MAIN_UV],
  ['NAVIO_ATRIUM_NOTCH_UV', NAVIO_ATRIUM_NOTCH_UV],
  ['NAVIO_B1_UV', NAVIO_B1_UV],
] as const) {
  for (let i = 0; i < poly.length; i++) {
    const [u1, v1] = poly[i]
    const [u2, v2] = poly[(i + 1) % poly.length]
    for (let k = 0; k <= 16; k++) {
      const u = u1 + ((u2 - u1) * k) / 16
      const v = v1 + ((v2 - v1) * k) / 16
      const inside = inRing(navioPlanUV, u, v)
      const d = inside ? distToPolyUV(navioPlanUV, u, v) : -distToPolyUV(navioPlanUV, u, v)
      if (d < 1.65) {
        throw Error(
          `hepNavioLayout: ${label} edge ${i} UV (${u.toFixed(2)}, ${v.toFixed(2)}) violates >=1.65 m inset inside navioPlan (d=${d.toFixed(2)})`,
        )
      }
    }
  }
}

// 14B. Verify ceiling clearance rule `topY < nextFloorY - 0.549`
const nextFloorByY: Partial<Record<HepNavioFloorY, number>> = {
  [-6]: 0,
  0: 6,
  6: 12,
  12: 15,
  15: 18,
}
for (const y of HEP_NAVIO_FLOORS) {
  const spec = HEP_NAVIO_CEIL_SPECS[y]
  const nextY = nextFloorByY[y]
  if (nextY !== undefined && !(spec.topY < nextY - 0.549)) {
    throw Error(
      `hepNavioLayout: floor y=${y} topY=${spec.topY} violates top < nextFloorY - 0.549 (${(nextY - 0.549).toFixed(3)})`,
    )
  }
  if (!(spec.floorY + spec.cameraClear < spec.cameraTop)) {
    throw Error(`hepNavioLayout: floor y=${y} cameraClear exceeds cameraTop`)
  }
}

// 14C. Verify every tracked collider box clears outline, lift lobby, escalators (+2.6 m apron) & pairwise
for (const [i, b] of trackedBoxes.entries()) {
  const poly = outlineForFloorUV(b.y)
  const corners: readonly Point[] = [
    [b.u0, b.v0],
    [b.u1, b.v0],
    [b.u1, b.v1],
    [b.u0, b.v1],
    [(b.u0 + b.u1) / 2, (b.v0 + b.v1) / 2],
  ]
  for (const [u, v] of corners) {
    if (!inRing(poly as Point[], u, v) || distToPolyUV(poly, u, v) < 0.35) {
      throw Error(
        `hepNavioLayout: collider "${b.id}" (y=${b.y}) UV (${u.toFixed(2)}, ${v.toFixed(2)}) violates >=0.35 m outline margin (dist=${distToPolyUV(poly, u, v).toFixed(2)})`,
      )
    }
    if (inBoxUV(NAVIO_LIFT_CLEAR_UV, u, v, 0.1)) {
      throw Error(
        `hepNavioLayout: collider "${b.id}" (y=${b.y}) intrudes on SW hepNavioLift clear lobby`,
      )
    }
    if (b.y === -6 && inBoxUV(NAVIO_B1_WHITY_LINK_UV, u, v, 0.45)) {
      throw Error(`hepNavioLayout: B1 collider "${b.id}" intrudes on Whity North Mall 1 link`)
    }
  }
  for (const r of hepNavioPlan.ramps) {
    if (r.from.y !== b.y && r.to.y !== b.y) continue
    const stepsU = Math.max(2, Math.ceil((b.u1 - b.u0) / 1.5))
    const stepsV = Math.max(2, Math.ceil((b.v1 - b.v0) / 1.5))
    for (let iu = 0; iu <= stepsU; iu++) {
      const u = b.u0 + ((b.u1 - b.u0) * iu) / stepsU
      for (let iv = 0; iv <= stepsV; iv++) {
        const v = b.v0 + ((b.v1 - b.v0) * iv) / stepsV
        const [wx, wz] = navioToWorld(u, v)
        if (onRamp(r, wx, wz, b.kind === 'column' ? 0.5 : 2.2)) {
          throw Error(
            `hepNavioLayout: collider "${b.id}" (y=${b.y}) intrudes on escalator ramp landing`,
          )
        }
      }
    }
  }
  for (let j = i + 1; j < trackedBoxes.length; j++) {
    const o = trackedBoxes[j]
    if (o.y !== b.y) continue
    const pad = 0.08
    if (b.u0 < o.u1 + pad && b.u1 + pad > o.u0 && b.v0 < o.v1 + pad && b.v1 + pad > o.v0) {
      throw Error(`hepNavioLayout: colliders "${b.id}" and "${o.id}" overlap on y=${b.y}`)
    }
  }
}

function assertPointWalkable(tag: string, x: number, y: HepNavioFloorY, z: number, clear: number) {
  const [u, v] = worldToNavio(x, z)
  if (!inFloorWalkableUV(y, u, v)) {
    throw Error(`hepNavioLayout: ${tag} UV (${u.toFixed(2)}, ${v.toFixed(2)}) y=${y} is outside walkable slab`)
  }
  if (inBoxUV(NAVIO_LIFT_SHAFT_UV, u, v, clear)) {
    throw Error(`hepNavioLayout: ${tag} UV (${u.toFixed(2)}, ${v.toFixed(2)}) y=${y} hits lift shaft`)
  }
  for (const r of hepNavioPlan.ramps) {
    if ((r.from.y === y || r.to.y === y) && onRamp(r, x, z, clear)) {
      throw Error(`hepNavioLayout: ${tag} UV (${u.toFixed(2)}, ${v.toFixed(2)}) y=${y} hits escalator well`)
    }
  }
  for (const b of trackedBoxes) {
    if (b.y !== y) continue
    if (inBoxUV(b, u, v, clear)) {
      throw Error(
        `hepNavioLayout: ${tag} UV (${u.toFixed(2)}, ${v.toFixed(2)}) y=${y} hits collider "${b.id}"`,
      )
    }
  }
}

// 14D. Verify all Seats, Staff, MeetingPoints, Lanes, SurveySpots & Pins
const seenSeatIds = new Set<string>()
for (const [i, s] of hepNavioSeats.entries()) {
  if (seenSeatIds.has(s.id)) throw Error(`hepNavioLayout: duplicate seat "${s.id}"`)
  seenSeatIds.add(s.id)
  const fy = s.y as HepNavioFloorY
  const [su, sv] = worldToNavio(s.x, s.z)
  if (!trackedBoxes.some((b) => b.y === fy && inBoxUV(b, su, sv, -0.14))) {
    throw Error(`hepNavioLayout: seat "${s.id}" cushion must sit >=0.14 m inside solid collider`)
  }
  assertPointWalkable(`seat.stand(${s.id})`, s.stand.x, fy, s.stand.z, 0.4)
  if (Math.hypot(s.stand.x - s.x, s.stand.z - s.z) > 1.25) {
    throw Error(`hepNavioLayout: seat "${s.id}" stand too far from cushion`)
  }
  for (let j = i + 1; j < hepNavioSeats.length; j++) {
    const o = hepNavioSeats[j]
    if (o.y !== s.y) continue
    const d = Math.hypot(o.stand.x - s.stand.x, o.stand.z - s.stand.z)
    if (d < 0.85) {
      throw Error(`hepNavioLayout: seat stands "${s.id}" & "${o.id}" too close (${d.toFixed(2)} m)`)
    }
  }
}

for (const [i, st] of hepNavioStaff.entries()) {
  const fy = st.y as HepNavioFloorY
  const [su, sv] = worldToNavio(st.x, st.z)
  if (!trackedBoxes.some((b) => b.y === fy && inBoxUV(b, su, sv, -0.3))) {
    throw Error(`hepNavioLayout: staff #${i} y=${fy} UV (${su.toFixed(2)}, ${sv.toFixed(2)}) not inside collider`)
  }
}

for (const [i, mp] of hepNavioMeetingPoints.entries()) {
  assertPointWalkable(`meetingPoint #${i}`, mp.x, mp.y as HepNavioFloorY, mp.z, 0.45)
}

for (const [idx, [ly, x0, z0, x1, z1]] of hepNavioPlan.lanes.entries()) {
  const fy = ly as HepNavioFloorY
  const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.7))
  for (let k = 0; k <= steps; k++) {
    const t = k / steps
    assertPointWalkable(`lane #${idx}`, x0 + (x1 - x0) * t, fy, z0 + (z1 - z0) * t, 0.42)
  }
}

for (const [name, x, y, z] of hepNavioSurveySpots) {
  assertPointWalkable(`surveySpot "${name}"`, x, y as HepNavioFloorY, z, 0.35)
}

const cjkRe = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/
const seenPinIds = new Set<string>()
for (const pin of hepNavioPlan.pins) {
  if (seenPinIds.has(pin.id)) throw Error(`hepNavioLayout: duplicate pin "${pin.id}"`)
  seenPinIds.add(pin.id)
  assertPointWalkable(`pin "${pin.id}"`, pin.x, pin.y as HepNavioFloorY, pin.z, 0.48)
  if (cjkRe.test(pin.name.en) || cjkRe.test(pin.info.en)) {
    throw Error(`hepNavioLayout: pin "${pin.id}" English text contains CJK/kana`)
  }
}

// HUD Floor Anchor Rule: >= 1 anchor pin WITHOUT arrival on EVERY floor B1, 1F, 2F, 3F, 4F, 5F
for (const y of HEP_NAVIO_FLOORS) {
  const anchors = hepNavioPlan.pins.filter((p) => p.y === y && p.arrival === undefined)
  if (anchors.length < 1) {
    throw Error(`hepNavioLayout: floor y=${y} missing main floor-anchor pin WITHOUT arrival`)
  }
}

// Verify SW Lift Landing (49.20, -7.20) is 100% open & walkable on ALL 6 floors!
const [liftLandX, liftLandZ] = navioToWorld(NAVIO_LIFT_LANDING_UV[0], NAVIO_LIFT_LANDING_UV[1])
for (const y of HEP_NAVIO_FLOORS) {
  assertPointWalkable(`hepNavioLift landing y=${y}`, liftLandX, y, liftLandZ, 0.5)
}

// Suppress unused helper imports if needed
void footprint

// Canonical export aliases
export const hepNavioAreas: readonly Area[] = hepNavioPlan.areas
export const hepNavioObstacles: readonly Rect[] = hepNavioPlan.fixtures
export const hepNavioLanes: readonly Lane[] = hepNavioPlan.lanes
export const hepNavioPlaces: readonly Place[] = hepNavioPlan.pins
