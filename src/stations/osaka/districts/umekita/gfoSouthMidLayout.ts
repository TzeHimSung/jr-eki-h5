import {
  inRing,
  localPoint,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan, wallRuns } from '../../../../kit/floorplan.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import {
  GFO_ESCALATOR_WELLS,
  GFO_LEVELS,
  GFO_LIFT_SHAFTS,
  GFO_SLAB_METRICS,
  SOUTH_UPPER_RING,
  southWing,
} from './gfoCoreLayout.ts'

// ============================================================================
// Phase 1B — Grand Front Osaka South 3F–6F Pure-Node Spatial & Collision Contract
//   - 3F (y = 12, H = 3.0 m): Fashion & Select Gallery + Wishbone Atrium Base
//   - 4F (y = 15, H = 3.0 m): Lifestyle, Outdoor & Fragrance + Walk-In JINS &
//                             Open-Front NOSE SHOP (2026-03)
//   - 5F (y = 18, H = 4.0 m): Outdoor Flagship Floor (Walk-In THE NORTH FACE+
//                             w/ 141 CUSTOMS & PLAY EARTH ADVENTURE DESK) +
//                             Walkable 5F Aerial Bridge cutting through the
//                             43 m white Wishbone Y-fork!
//   - 6F (y = 22, H = 4.0 m): Open Walk-In 紀伊國屋書店 グランフロント大阪店,
//                             伊東屋 (topdrawer), Starbucks, @aroma, 土屋鞄製造所,
//                             PARIS MIKI & NW Curved Free Twilight Overlook Lounge
//
// ZERO Three.js / core/art.ts imports — directly loadable under Node
// `--experimental-strip-types`. Baseline date: 2026-12-15 18:18 JST twilight.
// ============================================================================

export type GfoSouthMidFloorNum = 3 | 4 | 5 | 6
export type GfoSouthMidFloorY = 12 | 15 | 18 | 22
export type GfoFaceDir = '+u' | '-u' | '+v' | '-v'

export type GfoBoxUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GfoSouthMidEscalatorSpec = {
  readonly id: 'esc2to3' | 'esc3to4' | 'esc4to5' | 'esc5to6'
  readonly bank: 'south' | 'north'
  readonly fromFloor: 2 | 3 | 4 | 5
  readonly toFloor: 3 | 4 | 5 | 6
  readonly fromY: 6 | 12 | 15 | 18
  readonly toY: 12 | 15 | 18 | 22
  readonly rise: 3 | 4 | 6
  readonly from: readonly [u: number, v: number]
  readonly to: readonly [u: number, v: number]
  readonly w: number
  readonly well: GfoBoxUV
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export type GfoSouthMidShopStyle =
  | 'ships'
  | 'greenLabel'
  | 'bshop'
  | 'kagure'
  | 'stevenAlan'
  | 'mhl'
  | 'briefing'
  | 'kaneko'
  | 'afternoonTea'
  | 'urDoors'
  | 'arcteryx'
  | 'mammut'
  | 'marimekko'
  | 'nestRobe'
  | 'yanuk'
  | 'columbia'
  | 'montbell'
  | 'gregory'
  | 'chums'
  | 'cotopaxi'
  | 'newBalance'
  | 'descente'
  | 'jsFurniture'
  | 'tenerita'
  | 'p2Pet'
  | 'itoya'
  | 'starbucks'
  | 'aroma'
  | 'tsuchiya'
  | 'parisMiki'
  | 'restroom'

export type GfoSouthMidShopSpec = {
  readonly id: string
  readonly floor: GfoSouthMidFloorNum
  readonly y: GfoSouthMidFloorY
  readonly name: string
  readonly sub: string
  readonly style: GfoSouthMidShopStyle
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  readonly front: GfoFaceDir
  readonly secondaryFront?: GfoFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly accent: string
}

export type GfoSouthMidFixtureKind =
  | 'jinsBlock'
  | 'jinsCounter'
  | 'jinsWall'
  | 'noseDrumWall'
  | 'noseCounter'
  | 'noseBustTable'
  | 'tnfWall'
  | 'tnfTable'
  | 'tnfRack'
  | 'tnfCustomsDesk'
  | 'tnfAdventureDesk'
  | 'kinoPortalPier'
  | 'kinoBookcase'
  | 'kinoFlatTable'
  | 'kinoCashier'
  | 'kinoWallShelf'
  | 'overlookSofa'
  | 'overlookTable'
  | 'overlookBench'
  | 'overlookPlanter'
  | 'overlookPlaque'
  | 'wishbonePlinth'
  | 'galleryColumn'

export type GfoSouthMidFixtureSpec = {
  readonly id: string
  readonly floor: GfoSouthMidFloorNum
  readonly y: GfoSouthMidFloorY
  readonly kind: GfoSouthMidFixtureKind
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly height: number
  readonly label?: string
  readonly sub?: string
  readonly variant?: number
}

export type GfoSouthMidStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type GfoSouthMidCameraCeiling = {
  readonly id: string
  readonly y: GfoSouthMidFloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

// ----------------------------------------------------------------------------
// 1. Canonical Floor Elevations, Ceiling Metrics & Local <-> World Helpers
// ----------------------------------------------------------------------------

export const GFO_SOUTH_3F_Y: GfoSouthMidFloorY = GFO_LEVELS['3F'] // 12
export const GFO_SOUTH_4F_Y: GfoSouthMidFloorY = GFO_LEVELS['4F'] // 15
export const GFO_SOUTH_5F_Y: GfoSouthMidFloorY = GFO_LEVELS['5F'] // 18
export const GFO_SOUTH_6F_Y: GfoSouthMidFloorY = GFO_LEVELS['6F'] // 22

export const GFO_SOUTH_MID_FLOORS: readonly GfoSouthMidFloorNum[] = [3, 4, 5, 6] as const

export const GFO_SOUTH_MID_CEILINGS: Readonly<
  Record<
    GfoSouthMidFloorNum,
    {
      readonly y: GfoSouthMidFloorY
      readonly ceilingY: number
      readonly ceilingTopY: number
      readonly shopH: number
      readonly cameraClear: number
      readonly cameraTop: number
    }
  >
> = {
  3: {
    y: 12,
    ceilingY: GFO_SLAB_METRICS['3F'].ceilingY!, // 14.62
    ceilingTopY: 14.66, // <= slabBottomY 14.68
    shopH: 2.56,
    cameraClear: GFO_SLAB_METRICS['3F'].cameraClear!, // 2.46
    cameraTop: 15.0,
  },
  4: {
    y: 15,
    ceilingY: GFO_SLAB_METRICS['4F'].ceilingY!, // 17.62
    ceilingTopY: 17.66, // <= slabBottomY 17.68
    shopH: 2.56,
    cameraClear: GFO_SLAB_METRICS['4F'].cameraClear!, // 2.46
    cameraTop: 18.0,
  },
  5: {
    y: 18,
    ceilingY: GFO_SLAB_METRICS['5F'].ceilingY!, // 21.56
    ceilingTopY: 21.62, // <= slabBottomY 21.64
    shopH: 3.48,
    cameraClear: GFO_SLAB_METRICS['5F'].cameraClear!, // 3.32
    cameraTop: 22.0,
  },
  6: {
    y: 22,
    ceilingY: GFO_SLAB_METRICS['6F'].ceilingY!, // 25.56
    ceilingTopY: 25.62, // <= slabBottomY 25.64
    shopH: 3.48,
    cameraClear: GFO_SLAB_METRICS['6F'].cameraClear!, // 3.32
    cameraTop: 26.0,
  },
} as const

export function southToWorld(u: number, v: number): Point {
  return localPoint(southWing.x, southWing.z, southWing.yaw, u, v)
}

export function ringToWorld(ring: readonly Point[]): Point[] {
  return ring.map(([u, v]) => southToWorld(u, v))
}

export function boxToRingUV(b: GfoBoxUV, pad = 0): Point[] {
  return [
    [b.u0 - pad, b.v0 - pad],
    [b.u1 + pad, b.v0 - pad],
    [b.u1 + pad, b.v1 + pad],
    [b.u0 - pad, b.v1 + pad],
  ]
}

// ----------------------------------------------------------------------------
// 2. Signature Wishbone Atrium Void (3F–6F), 5F Aerial Bridge & NW Overlook
// ----------------------------------------------------------------------------

// 12-vertex chamfered oval atrium void inside u in [-12.0, +4.0], v in [-48.0, -26.0]
// (100% clear of southCentralBankSouth/North, grandFrontSouthLift & gfoSouthEastLift).
export const GFO_SOUTH_WISHBONE_CENTER = { u: -4.0, v: -37.0 } as const

export const GFO_SOUTH_WISHBONE_VOID_UV: readonly Point[] = [
  [-8.4, -48.0],
  [0.4, -48.0],
  [2.8, -46.8],
  [4.0, -44.2],
  [4.0, -29.8],
  [2.8, -27.2],
  [0.4, -26.0],
  [-8.4, -26.0],
  [-10.8, -27.2],
  [-12.0, -29.8],
  [-12.0, -44.2],
  [-10.8, -46.8],
]

export const GFO_SOUTH_WISHBONE_VOID_WORLD: Point[] = ringToWorld(GFO_SOUTH_WISHBONE_VOID_UV)

// Walkable 5F Aerial Bridge cutting straight through the white Wishbone Y-fork at y = 18.
// Bridge deck spans u in [-12.0, +4.0], v in [-39.0, -35.0] (4.0 m clear walking width),
// leaving Twin South & North Atrium Voids cleanly open so visitors look DOWN to 3F/4F & UP to 6F!
export const GFO_SOUTH_5F_BRIDGE_UV: GfoBoxUV = {
  u0: -12.05,
  u1: 4.05,
  v0: -39.0,
  v1: -35.0,
}

export const GFO_SOUTH_5F_VOID_NORTH_UV: readonly Point[] = [
  [-8.4, -48.0],
  [0.4, -48.0],
  [2.8, -46.8],
  [4.0, -44.2],
  [4.0, -39.0],
  [-12.0, -39.0],
  [-12.0, -44.2],
  [-10.8, -46.8],
]

export const GFO_SOUTH_5F_VOID_SOUTH_UV: readonly Point[] = [
  [-12.0, -35.0],
  [4.0, -35.0],
  [4.0, -29.8],
  [2.8, -27.2],
  [0.4, -26.0],
  [-8.4, -26.0],
  [-10.8, -27.2],
  [-12.0, -29.8],
]

// Exact southEdge indices forming the 6F NW Curved Free Observation Lounge panoramic window
// overlooking Grand Green Osaka & Umeda Sky Building (y in [22, 26] — integrator skips opaque
// grandFront.ts panes on these edges at 6F so the twilight vista stays 100% unobstructed!).
export const gfoSouth6fOverlookFacadeEdges = {
  y0: 22,
  y1: 26,
  edgeIndices: [12, 13, 14] as const,
} as const

// NW Curved Free Observation Lounge bounds on 6F
export const GFO_SOUTH_6F_OVERLOOK_BOUNDS: GfoBoxUV = {
  u0: -55.0,
  u1: -34.0,
  v0: -107.0,
  v1: -73.0,
}

// Hero 4F Walk-In JINS & Open-Front NOSE SHOP, 5F Walk-In THE NORTH FACE+, 6F Walk-In Kinokuniya bounds
export const GFO_SOUTH_4F_JINS_BOUNDS: GfoBoxUV = { u0: -19.5, u1: -4.5, v0: -87.5, v1: -71.8 }
export const GFO_SOUTH_4F_NOSE_BOUNDS: GfoBoxUV = { u0: 11.5, u1: 24.5, v0: -63.0, v1: -51.0 }
export const GFO_SOUTH_5F_TNF_BOUNDS: GfoBoxUV = { u0: -51.5, u1: -35.5, v0: -96.0, v1: -73.0 }
export const GFO_SOUTH_6F_KINO_BOUNDS: GfoBoxUV = { u0: -22.5, u1: 24.5, v0: -106.5, v1: -53.5 }

// ----------------------------------------------------------------------------
// 3. Stacked Paired Escalators (2F <-> 3F <-> 4F <-> 5F <-> 6F)
//    Alternating strictly inside GFO_ESCALATOR_WELLS.southCentralBankSouth &
//    southCentralBankNorth — 100% clear of 2F grandLayout rows & both lifts!
// ----------------------------------------------------------------------------

const ESC_U = -27.75
const ESC_W = 1.72 // paired total width 3.44 m -> u in [-29.47, -26.03] inside [-30.5, -25.0]

export const GFO_SOUTH_MID_ESCALATORS: readonly GfoSouthMidEscalatorSpec[] = [
  {
    id: 'esc2to3',
    bank: 'south',
    fromFloor: 2,
    toFloor: 3,
    fromY: 6,
    toY: 12,
    rise: 6,
    from: [ESC_U, -50.5],
    to: [ESC_U, -62.5],
    w: ESC_W,
    well: { u0: ESC_U - ESC_W, u1: ESC_U + ESC_W, v0: -62.5, v1: -50.5 },
    upJp: '3F ファッション・セレクト・ウィッシュボーン',
    upEn: '3F Fashion · Select · Wishbone Atrium',
    downJp: '2F 創造のみち・Apple 梅田・連絡デッキ',
    downEn: '2F Sozo-no-michi · Apple Umeda · Decks',
  },
  {
    id: 'esc3to4',
    bank: 'north',
    fromFloor: 3,
    toFloor: 4,
    fromY: 12,
    toY: 15,
    rise: 3,
    from: [ESC_U, -73.0],
    to: [ESC_U, -80.2],
    w: ESC_W,
    well: { u0: ESC_U - ESC_W, u1: ESC_U + ESC_W, v0: -80.2, v1: -73.0 },
    upJp: '4F JINS・NOSE SHOP・ライフスタイル',
    upEn: '4F JINS · NOSE SHOP · Outdoor & Style',
    downJp: '3F SHIPS・Bshop・かぐれ・金子眼鏡店',
    downEn: '3F SHIPS · Bshop · Kagure · Kaneko Optical',
  },
  {
    id: 'esc4to5',
    bank: 'south',
    fromFloor: 4,
    toFloor: 5,
    fromY: 15,
    toY: 18,
    rise: 3,
    from: [ESC_U, -60.6],
    to: [ESC_U, -53.4],
    w: ESC_W,
    well: { u0: ESC_U - ESC_W, u1: ESC_U + ESC_W, v0: -60.6, v1: -53.4 },
    upJp: '5F THE NORTH FACE+・ウィッシュボーン連橋',
    upEn: '5F THE NORTH FACE+ · Wishbone Bridge',
    downJp: '4F JINS・NOSE SHOP・ARC’TERYX',
    downEn: "4F JINS · NOSE SHOP · ARC'TERYX",
  },
  {
    id: 'esc5to6',
    bank: 'north',
    fromFloor: 5,
    toFloor: 6,
    fromY: 18,
    toY: 22,
    rise: 4,
    from: [ESC_U, -72.6],
    to: [ESC_U, -81.4],
    w: ESC_W,
    well: { u0: ESC_U - ESC_W, u1: ESC_U + ESC_W, v0: -81.4, v1: -72.6 },
    upJp: '6F 紀伊國屋書店・伊東屋・西北展望ラウンジ',
    upEn: '6F Kinokuniya · Itoya · NW Overlook',
    downJp: '5F THE NORTH FACE+・mont-bell・連橋',
    downEn: '5F THE NORTH FACE+ · mont-bell · Bridge',
  },
] as const

// Reserved Phase 2 (6F -> 7F) escalator envelope in southCentralBankSouth so 6F stays 100% future-proof.
export const GFO_SOUTH_6F_FUTURE_ESC_WELL: GfoBoxUV = GFO_ESCALATOR_WELLS.southCentralBankSouth.well

// Exact 2F soffit cutout polygon in southWing local coords for Phase 1 integrator -> grandFront.ts
export const gfoSouth2fSoffitCuts: readonly Point[][] = [boxToRingUV(GFO_SOUTH_MID_ESCALATORS[0].well, 0.22)]

// ----------------------------------------------------------------------------
// 4. Half-Plane Polygon Clipping for Exact Ring Decomposition Around Wishbone Void
// ----------------------------------------------------------------------------

function clipHalfPlane(poly: readonly Point[], keep: (p: Point) => boolean, intersect: (a: Point, b: Point) => Point): Point[] {
  const out: Point[] = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const ka = keep(a)
    const kb = keep(b)
    if (ka && kb) {
      out.push(b)
    } else if (ka && !kb) {
      out.push(intersect(a, b))
    } else if (!ka && kb) {
      out.push(intersect(a, b), b)
    }
  }
  return out
}

function clipVMin(poly: readonly Point[], vMin: number): Point[] {
  return clipHalfPlane(
    poly,
    (p) => p[1] >= vMin,
    (a, b) => {
      const t = (vMin - a[1]) / (b[1] - a[1])
      return [a[0] + (b[0] - a[0]) * t, vMin]
    },
  )
}

function clipVMax(poly: readonly Point[], vMax: number): Point[] {
  return clipHalfPlane(
    poly,
    (p) => p[1] <= vMax,
    (a, b) => {
      const t = (vMax - a[1]) / (b[1] - a[1])
      return [a[0] + (b[0] - a[0]) * t, vMax]
    },
  )
}

function clipUMax(poly: readonly Point[], uMax: number): Point[] {
  return clipHalfPlane(
    poly,
    (p) => p[0] <= uMax,
    (a, b) => {
      const t = (uMax - a[0]) / (b[0] - a[0])
      return [uMax, a[1] + (b[1] - a[1]) * t]
    },
  )
}

function clipUMin(poly: readonly Point[], uMin: number): Point[] {
  return clipHalfPlane(
    poly,
    (p) => p[0] >= uMin,
    (a, b) => {
      const t = (uMin - a[0]) / (b[0] - a[0])
      return [uMin, a[1] + (b[1] - a[1]) * t]
    },
  )
}

// 4 disjoint slabs whose pc.union in bakeOsaka equals SOUTH_UPPER_RING \ GFO_SOUTH_WISHBONE_VOID_UV
// (with tiny 0.02 m weld overlap at v = -48 and v = -26 strictly outside the void opening!)
const SOUTH_RING_SLAB_SOUTH: Point[] = clipVMin(SOUTH_UPPER_RING, -26.0)
const SOUTH_RING_SLAB_NORTH: Point[] = clipVMax(SOUTH_UPPER_RING, -48.0)

// Mid-West slab: west of u = -8.4, v in [-48.02, -25.98], with curved NW/SW Wishbone corners preserved!
const midBand = clipVMin(clipVMax(SOUTH_UPPER_RING, -25.98), -48.02)
const midWestWest = clipUMax(midBand, -12.0)
const SOUTH_RING_SLAB_MID_WEST: Point[] = (() => {
  // Replace the straight east boundary [-12, -25.98] -> [-12, -48.02] with the exact NW/SW corner fillets
  // by tracing the west curve from v = -48.02 to v = -25.98, then stepping along the Wishbone west perimeter.
  const westEdgePts = midWestWest.filter(([u]) => u < -12.01)
  // Sort westEdgePts from north (v = -48.02) to south (v = -25.98)
  westEdgePts.sort((a, b) => a[1] - b[1])
  return [
    ...westEdgePts,
    [-8.4, -25.98],
    [-10.8, -27.2],
    [-12.0, -29.8],
    [-12.0, -44.2],
    [-10.8, -46.8],
    [-8.4, -48.02],
  ]
})()

const midEastEast = clipUMin(midBand, 4.0)
const SOUTH_RING_SLAB_MID_EAST: Point[] = (() => {
  const eastEdgePts = midEastEast.filter(([u]) => u > 4.01)
  // Sort eastEdgePts from south (v = -25.98) to north (v = -48.02)
  eastEdgePts.sort((a, b) => b[1] - a[1])
  return [
    ...eastEdgePts,
    [0.4, -48.02],
    [2.8, -46.8],
    [4.0, -44.2],
    [4.0, -29.8],
    [2.8, -27.2],
    [0.4, -25.98],
  ]
})()

export const GFO_SOUTH_ATRIUM_RING_SLABS_UV: readonly Point[][] = [
  SOUTH_RING_SLAB_SOUTH,
  SOUTH_RING_SLAB_NORTH,
  SOUTH_RING_SLAB_MID_WEST,
  SOUTH_RING_SLAB_MID_EAST,
]

// ----------------------------------------------------------------------------
// 5. Verified 2026-12-15 Perimeter & Island Tenant Roster (3F–6F)
//    3F: 9 retail + 1 north service core (NO ZARA / NO TOMORROWLAND)
//    4F: 7 perimeter/island + walk-in JINS & open-front NOSE SHOP + 1 core
//    5F: 9 perimeter/island + walk-in THE NORTH FACE+ + 5F Wishbone Bridge + 1 core
//    6F: 5 retail + open walk-in 紀伊國屋書店 + NW Twilight Overlook + 1 west service bay
// ----------------------------------------------------------------------------

export const GFO_SOUTH_MID_SHOPS: readonly GfoSouthMidShopSpec[] = [
  // ========================== 3F (y = 12, H = 2.56 m) ==========================
  {
    id: 'g3_ships',
    floor: 3,
    y: 12,
    name: 'SHIPS',
    sub: 'STYLISH STANDARD · SELECT',
    style: 'ships',
    u0: 14.5,
    u1: 29.0,
    v0: -23.0,
    v1: -5.0,
    height: 2.56,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#1c2838',
    fasciaFg: '#f8f5ee',
    accent: '#c8a670',
  },
  {
    id: 'g3_green_label',
    floor: 3,
    y: 12,
    name: 'UNITED ARROWS green label relaxing',
    sub: 'BE HAPPY · CONTEMPORARY STYLE',
    style: 'greenLabel',
    u0: -1.5,
    u1: 11.5,
    v0: -14.0,
    v1: 5.5,
    height: 2.56,
    front: '-v',
    secondaryFront: '-u',
    fasciaBg: '#f3efe6',
    fasciaFg: '#28362a',
    accent: '#5d7c52',
  },
  {
    id: 'g3_bshop',
    floor: 3,
    y: 12,
    name: 'Bshop',
    sub: 'EVERYDAY ESSENTIAL WEAR',
    style: 'bshop',
    u0: 14.5,
    u1: 28.0,
    v0: -48.0,
    v1: -27.0,
    height: 2.56,
    front: '-u',
    fasciaBg: '#f2eee6',
    fasciaFg: '#232428',
    accent: '#7c766c',
  },
  {
    id: 'g3_kagure',
    floor: 3,
    y: 12,
    name: 'かぐれ',
    sub: 'KAGURE · NATURAL & CRAFT (2026 OPEN)',
    style: 'kagure',
    u0: -33.5,
    u1: -20.5,
    v0: -46.5,
    v1: -34.5,
    height: 2.56,
    front: '+u',
    fasciaBg: '#ece5d8',
    fasciaFg: '#3a342c',
    accent: '#8d7a62',
  },
  {
    id: 'g3_steven_alan',
    floor: 3,
    y: 12,
    name: 'STEVEN ALAN',
    sub: 'NEW YORK · TAILORED CASUAL',
    style: 'stevenAlan',
    u0: 13.5,
    u1: 24.5,
    v0: -93.0,
    v1: -76.0,
    height: 2.56,
    front: '-u',
    fasciaBg: '#2b2622',
    fasciaFg: '#f5efe4',
    accent: '#b4946c',
  },
  {
    id: 'g3_mhl',
    floor: 3,
    y: 12,
    name: 'MHL.',
    sub: 'MARGARET HOWELL · LONDON',
    style: 'mhl',
    u0: -18.5,
    u1: -6.5,
    v0: -88.0,
    v1: -72.2,
    height: 2.56,
    front: '+u',
    secondaryFront: '+v',
    fasciaBg: '#e8e4dc',
    fasciaFg: '#222426',
    accent: '#595d62',
  },
  {
    id: 'g3_briefing',
    floor: 3,
    y: 12,
    name: 'BRIEFING',
    sub: 'DURABLE FUNCTIONAL BEAUTY · BAGS',
    style: 'briefing',
    u0: 8.5,
    u1: 22.5,
    v0: -107.5,
    v1: -96.5,
    height: 2.56,
    front: '+v',
    secondaryFront: '-u',
    fasciaBg: '#1d1f23',
    fasciaFg: '#f6f6f4',
    accent: '#c8342d',
  },
  {
    id: 'g3_kaneko',
    floor: 3,
    y: 12,
    name: '金子眼鏡店',
    sub: 'KANEKO OPTICAL · SABAE CRAFTSMANSHIP',
    style: 'kaneko',
    u0: -44.5,
    u1: -32.0,
    v0: -106.5,
    v1: -94.0,
    height: 2.56,
    front: '+v',
    secondaryFront: '+u',
    fasciaBg: '#2d2620',
    fasciaFg: '#f7eee0',
    accent: '#c8a672',
  },
  {
    id: 'g3_afternoon_tea',
    floor: 3,
    y: 12,
    name: 'Afternoon Tea TEAROOM',
    sub: 'TEA, SWEETS & SEASONAL PASTA',
    style: 'afternoonTea',
    u0: -51.0,
    u1: -37.5,
    v0: -89.0,
    v1: -73.0,
    height: 2.56,
    front: '+u',
    fasciaBg: '#f4ece2',
    fasciaFg: '#4c3a32',
    accent: '#c68c74',
  },
  {
    id: 'g3_restroom',
    floor: 3,
    y: 12,
    name: '化粧室 · パウダールーム',
    sub: 'RESTROOMS · POWDER ROOM · 3F',
    style: 'restroom',
    u0: -24.0,
    u1: -6.0,
    v0: -109.5,
    v1: -101.0,
    height: 2.56,
    front: '+v',
    fasciaBg: '#34302c',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },

  // ========================== 4F (y = 15, H = 2.56 m) ==========================
  // (Plus Walk-In JINS at [-19.5, -4.5] x [-79.5, -63.5] & Open-Front NOSE SHOP at [11.5, 24.5] x [-63.0, -51.0])
  {
    id: 'g4_ur_doors',
    floor: 4,
    y: 15,
    name: 'URBAN RESEARCH DOORS',
    sub: 'LIVING, APPAREL & CRAFT GOODS',
    style: 'urDoors',
    u0: 14.5,
    u1: 29.0,
    v0: -24.0,
    v1: -5.0,
    height: 2.56,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#39322b',
    fasciaFg: '#f7f1e6',
    accent: '#b68c5e',
  },
  {
    id: 'g4_arcteryx',
    floor: 4,
    y: 15,
    name: "ARC'TERYX",
    sub: 'COAST MOUNTAINS · ALPINE TECHNICAL',
    style: 'arcteryx',
    u0: 14.5,
    u1: 28.0,
    v0: -46.5,
    v1: -28.0,
    height: 2.56,
    front: '-u',
    fasciaBg: '#1d2024',
    fasciaFg: '#ffffff',
    accent: '#8fa0ad',
  },
  {
    id: 'g4_mammut',
    floor: 4,
    y: 15,
    name: 'MAMMUT',
    sub: 'SWISS 1862 · ALPINE & OUTDOOR',
    style: 'mammut',
    u0: -1.5,
    u1: 11.5,
    v0: -14.0,
    v1: 5.5,
    height: 2.56,
    front: '-v',
    secondaryFront: '-u',
    fasciaBg: '#1e1f22',
    fasciaFg: '#ffffff',
    accent: '#dc3226',
  },
  {
    id: 'g4_marimekko',
    floor: 4,
    y: 15,
    name: 'Marimekko',
    sub: 'HELSINKI · PRINT DESIGN & HOME',
    style: 'marimekko',
    u0: -33.5,
    u1: -20.5,
    v0: -46.5,
    v1: -34.5,
    height: 2.56,
    front: '+u',
    fasciaBg: '#f8f7f4',
    fasciaFg: '#1b1b1d',
    accent: '#d64538',
  },
  {
    id: 'g4_nest_robe',
    floor: 4,
    y: 15,
    name: 'nest Robe / CONFECT',
    sub: 'SLOW MADE IN JAPAN · LINEN WEAR',
    style: 'nestRobe',
    u0: 13.5,
    u1: 24.5,
    v0: -93.0,
    v1: -76.0,
    height: 2.56,
    front: '-u',
    fasciaBg: '#ece6da',
    fasciaFg: '#322d27',
    accent: '#9c8a72',
  },
  {
    id: 'g4_yanuk',
    floor: 4,
    y: 15,
    name: 'YANUK',
    sub: 'LOS ANGELES · DENIM & LIFESTYLE',
    style: 'yanuk',
    u0: 8.5,
    u1: 22.5,
    v0: -107.5,
    v1: -96.5,
    height: 2.56,
    front: '+v',
    secondaryFront: '-u',
    fasciaBg: '#223247',
    fasciaFg: '#f8f5ee',
    accent: '#b4c6dc',
  },
  {
    id: 'g4_columbia',
    floor: 4,
    y: 15,
    name: 'Columbia / MOUNTAIN HARDWEAR',
    sub: 'PORTLAND OUTDOOR & MOUNTAIN GEAR',
    style: 'columbia',
    u0: -51.0,
    u1: -37.5,
    v0: -91.0,
    v1: -73.0,
    height: 2.56,
    front: '+u',
    fasciaBg: '#243548',
    fasciaFg: '#f4f7fa',
    accent: '#5ea4d8',
  },
  {
    id: 'g4_restroom',
    floor: 4,
    y: 15,
    name: '化粧室 · 授乳室',
    sub: 'RESTROOMS · NURSING ROOM · 4F',
    style: 'restroom',
    u0: -24.0,
    u1: -6.0,
    v0: -109.5,
    v1: -101.0,
    height: 2.56,
    front: '+v',
    fasciaBg: '#34302c',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },

  // ========================== 5F (y = 18, H = 3.48 m) ==========================
  // (Plus Walk-In THE NORTH FACE+ at [-51.5, -35.5] x [-96.0, -73.0] & Walkable 5F Wishbone Bridge)
  {
    id: 'g5_montbell',
    floor: 5,
    y: 18,
    name: 'mont-bell',
    sub: 'FUNCTION IS BEAUTY · OUTDOOR GEAR',
    style: 'montbell',
    u0: -18.5,
    u1: -6.5,
    v0: -89.5,
    v1: -72.2,
    height: 3.48,
    front: '-u',
    secondaryFront: '+v',
    fasciaBg: '#5a3a24',
    fasciaFg: '#f7ffff',
    accent: '#7cdbf5',
  },
  {
    id: 'g5_gregory',
    floor: 5,
    y: 18,
    name: 'GREGORY',
    sub: 'PACKS & ALPINE CARRY SINCE 1977',
    style: 'gregory',
    u0: 14.5,
    u1: 28.0,
    v0: -48.0,
    v1: -37.5,
    height: 3.48,
    front: '-u',
    fasciaBg: '#2e3830',
    fasciaFg: '#f6f2e8',
    accent: '#c7964c',
  },
  {
    id: 'g5_chums',
    floor: 5,
    y: 18,
    name: 'CHUMS',
    sub: 'HANG WITH YOUR CHUMS · CAMP & GEAR',
    style: 'chums',
    u0: 14.5,
    u1: 28.0,
    v0: -36.5,
    v1: -26.5,
    height: 3.48,
    front: '-u',
    fasciaBg: '#c9332b',
    fasciaFg: '#ffffff',
    accent: '#f7e5c4',
  },
  {
    id: 'g5_cotopaxi',
    floor: 5,
    y: 18,
    name: 'Cotopaxi OSAKA',
    sub: 'GEAR FOR GOOD · COLORFUL PACKS',
    style: 'cotopaxi',
    u0: 14.5,
    u1: 28.5,
    v0: -25.0,
    v1: -14.5,
    height: 3.48,
    front: '-u',
    fasciaBg: '#1c3b54',
    fasciaFg: '#fff8ec',
    accent: '#f2a429',
  },
  {
    id: 'g5_new_balance',
    floor: 5,
    y: 18,
    name: 'New Balance',
    sub: 'GRAND FRONT OSAKA (2025-04 OPEN)',
    style: 'newBalance',
    u0: 14.5,
    u1: 29.0,
    v0: -13.5,
    v1: 4.5,
    height: 3.48,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#f2f2f0',
    fasciaFg: '#1b1d20',
    accent: '#cf1f2e',
  },
  {
    id: 'g5_descente',
    floor: 5,
    y: 18,
    name: 'DESCENTE',
    sub: 'ALLTERRAIN · DESIGN THAT MOVES',
    style: 'descente',
    u0: 13.5,
    u1: 24.5,
    v0: -93.0,
    v1: -76.0,
    height: 3.48,
    front: '-u',
    fasciaBg: '#1c1e22',
    fasciaFg: '#ffffff',
    accent: '#9ca4ae',
  },
  {
    id: 'g5_js_furniture',
    floor: 5,
    y: 18,
    name: 'JOURNAL STANDARD FURNITURE',
    sub: 'INTERIOR, SOFAS & VINTAGE LIVING',
    style: 'jsFurniture',
    u0: -1.5,
    u1: 11.5,
    v0: -14.0,
    v1: 5.5,
    height: 3.48,
    front: '-v',
    secondaryFront: '-u',
    fasciaBg: '#362d26',
    fasciaFg: '#f5ece0',
    accent: '#c2925c',
  },
  {
    id: 'g5_tenerita',
    floor: 5,
    y: 18,
    name: 'TENERITA',
    sub: 'ORGANIC COTTON TOWELS & HOME',
    style: 'tenerita',
    u0: -33.5,
    u1: -20.5,
    v0: -46.5,
    v1: -34.5,
    height: 3.48,
    front: '+u',
    fasciaBg: '#f4efe7',
    fasciaFg: '#3a342e',
    accent: '#c4b094',
  },
  {
    id: 'g5_p2_pet',
    floor: 5,
    y: 18,
    name: 'P2 DOG&CAT',
    sub: 'NATURAL PET LIFESTYLE & GROOMING',
    style: 'p2Pet',
    u0: 8.5,
    u1: 22.5,
    v0: -107.5,
    v1: -96.5,
    height: 3.48,
    front: '+v',
    secondaryFront: '-u',
    fasciaBg: '#344c3c',
    fasciaFg: '#faf6ec',
    accent: '#d6ae6c',
  },
  {
    id: 'g5_restroom',
    floor: 5,
    y: 18,
    name: '化粧室 · パウダールーム',
    sub: 'RESTROOMS · POWDER ROOM · 5F',
    style: 'restroom',
    u0: -24.0,
    u1: -6.0,
    v0: -109.5,
    v1: -101.0,
    height: 3.48,
    front: '+v',
    fasciaBg: '#34302c',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },

  // ========================== 6F (y = 22, H = 3.48 m) ==========================
  // (Plus Open Walk-In 紀伊國屋書店 heart of 6F & NW Curved Free Twilight Overlook Lounge!)
  {
    id: 'g6_itoya',
    floor: 6,
    y: 22,
    name: '伊東屋 topdrawer',
    sub: 'GINZA ITOYA · FINE STATIONERY & PENS',
    style: 'itoya',
    u0: 14.5,
    u1: 27.5,
    v0: -63.5,
    v1: -49.5,
    height: 3.48,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#f5f0e6',
    fasciaFg: '#24201e',
    accent: '#c82828',
  },
  {
    id: 'g6_starbucks',
    floor: 6,
    y: 22,
    name: 'STARBUCKS',
    sub: 'BOOK & CAFE · GRAND FRONT SOUTH 6F',
    style: 'starbucks',
    u0: 14.5,
    u1: 28.0,
    v0: -45.5,
    v1: -27.5,
    height: 3.48,
    front: '-u',
    fasciaBg: '#1c3c2e',
    fasciaFg: '#faf5ea',
    accent: '#c6985e',
  },
  {
    id: 'g6_aroma',
    floor: 6,
    y: 22,
    name: '@aroma',
    sub: 'NATURAL ESSENTIAL OIL & DIFFUSERS',
    style: 'aroma',
    u0: 14.5,
    u1: 28.5,
    v0: -25.5,
    v1: -14.5,
    height: 3.48,
    front: '-u',
    fasciaBg: '#f3efe8',
    fasciaFg: '#2a2826',
    accent: '#8da38c',
  },
  {
    id: 'g6_tsuchiya',
    floor: 6,
    y: 22,
    name: '土屋鞄製造所 童具店',
    sub: 'TSUCHIYA KABAN · LEATHER CRAFT',
    style: 'tsuchiya',
    u0: 14.5,
    u1: 29.0,
    v0: -13.5,
    v1: 4.5,
    height: 3.48,
    front: '-u',
    secondaryFront: '-v',
    fasciaBg: '#4c3828',
    fasciaFg: '#faf3e6',
    accent: '#d4a874',
  },
  {
    id: 'g6_paris_miki',
    floor: 6,
    y: 22,
    name: 'PARIS MIKI',
    sub: 'OPTICAL SALON & BESPOKE EYEWEAR',
    style: 'parisMiki',
    u0: -1.5,
    u1: 11.5,
    v0: -14.0,
    v1: 5.5,
    height: 3.48,
    front: '-v',
    secondaryFront: '-u',
    fasciaBg: '#2a2622',
    fasciaFg: '#f7eedd',
    accent: '#cfa86c',
  },
  {
    id: 'g6_restroom',
    floor: 6,
    y: 22,
    name: '化粧室 · 休憩ギャラリー',
    sub: 'RESTROOMS · 6F READING GALLERY',
    style: 'restroom',
    u0: -33.5,
    u1: -20.5,
    v0: -46.5,
    v1: -34.5,
    height: 3.48,
    front: '+u',
    fasciaBg: '#34302c',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },
] as const

// ----------------------------------------------------------------------------
// 6. Hero Walk-In Interior Fixtures (3F Wishbone, 4F JINS/NOSE SHOP, 5F TNF+,
//    6F Kinokuniya Open Bookstore & 6F NW Curved Twilight Overlook Lounge)
// ----------------------------------------------------------------------------

export const GFO_SOUTH_MID_FIXTURES: readonly GfoSouthMidFixtureSpec[] = [
  // ---- 3F: Wishbone Structural Column Base Plinth (centered in 3F atrium plaza) ----
  {
    id: 'g3_wishbone_plinth',
    floor: 3,
    y: 12,
    kind: 'wishbonePlinth',
    u: GFO_SOUTH_WISHBONE_CENTER.u,
    v: GFO_SOUTH_WISHBONE_CENTER.v,
    w: 2.7,
    d: 2.7,
    yaw: 0,
    height: 2.6,
  },

  // ---- 4F: Walk-In JINS (u in [-19.5, -4.5], v in [-87.5, -71.8], open south +v & west -u!) ----
  // Pale butter-yellow north & east back walls
  { id: 'g4_jins_wall_n', floor: 4, y: 15, kind: 'jinsWall', u: -12.0, v: -87.2, w: 15.0, d: 0.45, yaw: 0, height: 2.56 },
  { id: 'g4_jins_wall_e', floor: 4, y: 15, kind: 'jinsWall', u: -4.8, v: -79.6, w: 0.45, d: 15.6, yaw: 0, height: 2.56 },
  // Modular knotty pine-plywood eyewear display blocks (generous >= 2.2 m walkable aisles!)
  { id: 'g4_jins_blk_1', floor: 4, y: 15, kind: 'jinsBlock', u: -15.4, v: -74.8, w: 2.8, d: 1.15, yaw: 0, height: 1.04, variant: 0 },
  { id: 'g4_jins_blk_2', floor: 4, y: 15, kind: 'jinsBlock', u: -9.8, v: -74.8, w: 2.8, d: 1.15, yaw: 0, height: 1.18, variant: 1 },
  { id: 'g4_jins_blk_3', floor: 4, y: 15, kind: 'jinsBlock', u: -15.4, v: -79.2, w: 2.8, d: 1.15, yaw: 0, height: 1.12, variant: 2 },
  { id: 'g4_jins_blk_4', floor: 4, y: 15, kind: 'jinsBlock', u: -9.8, v: -79.2, w: 2.8, d: 1.15, yaw: 0, height: 1.04, variant: 0 },
  // JINS optician / pickup counter along north-east corner (staff stands strictly inside!)
  { id: 'g4_jins_counter', floor: 4, y: 15, kind: 'jinsCounter', u: -9.8, v: -84.5, w: 6.2, d: 2.4, yaw: 0, height: 1.06 },

  // ---- 4F: Open-Front NOSE SHOP (2026-03, u in [11.5, 24.5], v in [-63.0, -51.0], facing -u west!) ----
  // Side & back black/emerald architectural shell enclosing the curved emerald drum
  { id: 'g4_nose_wall_n', floor: 4, y: 15, kind: 'noseDrumWall', u: 18.0, v: -62.6, w: 12.8, d: 0.6, yaw: 0, height: 2.56, variant: 0 },
  { id: 'g4_nose_wall_s', floor: 4, y: 15, kind: 'noseDrumWall', u: 18.0, v: -51.4, w: 12.8, d: 0.6, yaw: 0, height: 2.56, variant: 0 },
  { id: 'g4_nose_wall_e', floor: 4, y: 15, kind: 'noseDrumWall', u: 24.1, v: -57.0, w: 0.7, d: 11.4, yaw: 0, height: 2.56, variant: 1 },
  // Front curved emerald drum wings flanking the 4.2 m walk-in opening (v in [-59.1, -54.9])
  { id: 'g4_nose_drum_s', floor: 4, y: 15, kind: 'noseDrumWall', u: 13.4, v: -53.2, w: 1.6, d: 3.1, yaw: 0.28, height: 2.42, variant: 2 },
  { id: 'g4_nose_drum_n', floor: 4, y: 15, kind: 'noseDrumWall', u: 13.4, v: -60.8, w: 1.6, d: 3.1, yaw: -0.28, height: 2.42, variant: 3 },
  // Classical white sculpted bust + thin white circular fragrance sampling table on north front apron
  { id: 'g4_nose_bust_tbl', floor: 4, y: 15, kind: 'noseBustTable', u: 12.3, v: -59.5, w: 0.9, d: 0.9, yaw: 0, height: 1.05 },
  // Interior mint-lit fragrance bar & staff counter inside the emerald drum
  { id: 'g4_nose_counter', floor: 4, y: 15, kind: 'noseCounter', u: 21.0, v: -57.0, w: 3.2, d: 6.4, yaw: 0, height: 1.08 },

  // ---- 5F: Walk-In THE NORTH FACE+ 220-Tsubo Flagship (u in [-51.5, -35.5], v in [-96.0, -73.0], open +u east!) ----
  { id: 'g5_tnf_wall_w', floor: 5, y: 18, kind: 'tnfWall', u: -51.1, v: -84.5, w: 0.6, d: 22.8, yaw: 0, height: 3.48 },
  { id: 'g5_tnf_wall_n', floor: 5, y: 18, kind: 'tnfWall', u: -43.5, v: -95.6, w: 15.6, d: 0.6, yaw: 0, height: 3.48 },
  { id: 'g5_tnf_wall_s', floor: 5, y: 18, kind: 'tnfWall', u: -43.5, v: -73.4, w: 15.6, d: 0.6, yaw: 0, height: 3.48 },
  // 141 CUSTOMS bespoke customization desk (north interior bay — staff inside!)
  { id: 'g5_tnf_141', floor: 5, y: 18, kind: 'tnfCustomsDesk', u: -47.6, v: -91.4, w: 4.8, d: 2.6, yaw: 0, height: 1.08, label: '141 CUSTOMS' },
  // PLAY EARTH ADVENTURE DESK consultation bar (south interior bay — staff inside!)
  { id: 'g5_tnf_adventure', floor: 5, y: 18, kind: 'tnfAdventureDesk', u: -47.6, v: -77.6, w: 4.8, d: 2.6, yaw: 0, height: 1.08, label: 'PLAY EARTH ADVENTURE DESK' },
  // Walkable interior alpine gear tables & hanging shell-jacket racks (>= 2.6 m aisles!)
  { id: 'g5_tnf_tbl_1', floor: 5, y: 18, kind: 'tnfTable', u: -41.0, v: -89.8, w: 3.2, d: 1.5, yaw: 0, height: 0.92, variant: 0 },
  { id: 'g5_tnf_tbl_2', floor: 5, y: 18, kind: 'tnfTable', u: -41.0, v: -84.5, w: 3.2, d: 1.5, yaw: 0, height: 0.92, variant: 1 },
  { id: 'g5_tnf_tbl_3', floor: 5, y: 18, kind: 'tnfTable', u: -41.0, v: -79.2, w: 3.2, d: 1.5, yaw: 0, height: 0.92, variant: 2 },
  { id: 'g5_tnf_rack_1', floor: 5, y: 18, kind: 'tnfRack', u: -46.8, v: -84.5, w: 2.4, d: 4.2, yaw: 0, height: 1.65, variant: 0 },

  // ---- 6F: Open Walk-In 紀伊國屋書店 グランフロント大阪店 (Heart of 6F!) ----
  // Portal flanking piers along south entrance (leaving wide 14.5 m walk-in mouth u in [-15.8, +0.5]!)
  { id: 'g6_kino_pier_w', floor: 6, y: 22, kind: 'kinoPortalPier', u: -18.2, v: -53.8, w: 3.2, d: 0.85, yaw: 0, height: 3.48 },
  { id: 'g6_kino_pier_e', floor: 6, y: 22, kind: 'kinoPortalPier', u: 2.2, v: -53.8, w: 2.8, d: 0.85, yaw: 0, height: 3.48 },
  // Front new-release & fair flat oak display tables (inside entrance plaza)
  { id: 'g6_kino_flat_1', floor: 6, y: 22, kind: 'kinoFlatTable', u: -13.6, v: -59.2, w: 3.4, d: 1.6, yaw: 0, height: 0.88, variant: 0 },
  { id: 'g6_kino_flat_2', floor: 6, y: 22, kind: 'kinoFlatTable', u: -7.5, v: -59.2, w: 3.4, d: 1.6, yaw: 0, height: 0.88, variant: 1 },
  { id: 'g6_kino_flat_3', floor: 6, y: 22, kind: 'kinoFlatTable', u: -1.4, v: -59.2, w: 3.4, d: 1.6, yaw: 0, height: 0.88, variant: 2 },
  // West Bookcase Rows (4 double-sided pale-oak rows with crisp black aisle signs F13/F14/文学/ビジネス)
  { id: 'g6_kino_rack_w1', floor: 6, y: 22, kind: 'kinoBookcase', u: -13.5, v: -75.6, w: 10.0, d: 0.86, yaw: 0, height: 1.92, label: 'F13', sub: 'コミック', variant: 0 },
  { id: 'g6_kino_rack_w2', floor: 6, y: 22, kind: 'kinoBookcase', u: -13.5, v: -79.8, w: 10.0, d: 0.86, yaw: 0, height: 1.92, label: 'F14', sub: 'コミック', variant: 1 },
  { id: 'g6_kino_rack_w3', floor: 6, y: 22, kind: 'kinoBookcase', u: -13.5, v: -84.0, w: 10.0, d: 0.86, yaw: 0, height: 1.92, label: 'B08', sub: '文学・新刊', variant: 2 },
  { id: 'g6_kino_rack_w4', floor: 6, y: 22, kind: 'kinoBookcase', u: -13.5, v: -88.2, w: 10.0, d: 0.86, yaw: 0, height: 1.92, label: 'C12', sub: 'ビジネス・IT', variant: 3 },
  // East Bookcase Rows (clear north of gfoSouthEastLift shaft u in [6.87, 9.53], v in [-71.33, -68.67]!)
  { id: 'g6_kino_rack_e1', floor: 6, y: 22, kind: 'kinoBookcase', u: 16.5, v: -77.2, w: 8.8, d: 0.86, yaw: 0, height: 1.92, label: 'D04', sub: '人文・芸術', variant: 0 },
  { id: 'g6_kino_rack_e2', floor: 6, y: 22, kind: 'kinoBookcase', u: 16.5, v: -81.6, w: 8.8, d: 0.86, yaw: 0, height: 1.92, label: 'D05', sub: '建築・デザイン', variant: 1 },
  { id: 'g6_kino_rack_e3', floor: 6, y: 22, kind: 'kinoBookcase', u: 16.5, v: -86.0, w: 8.8, d: 0.86, yaw: 0, height: 1.92, label: 'E02', sub: '洋書・雑誌', variant: 2 },
  { id: 'g6_kino_rack_e4', floor: 6, y: 22, kind: 'kinoBookcase', u: 16.5, v: -90.4, w: 8.8, d: 0.86, yaw: 0, height: 1.92, label: 'E03', sub: '語学・旅行', variant: 3 },
  // Central Cashier Island (レジ / CASHIER — 2 bookstore clerks stand strictly inside!)
  { id: 'g6_kino_cashier', floor: 6, y: 22, kind: 'kinoCashier', u: 0.0, v: -96.2, w: 8.2, d: 3.4, yaw: 0, height: 1.06, label: 'お会計 · CASHIER' },
  // Tall North Perimeter Wall Bookcase Bank (v = -107.2)
  { id: 'g6_kino_wall_n1', floor: 6, y: 22, kind: 'kinoWallShelf', u: -11.5, v: -107.2, w: 16.0, d: 1.1, yaw: 0, height: 2.85, variant: 0 },
  { id: 'g6_kino_wall_n2', floor: 6, y: 22, kind: 'kinoWallShelf', u: 10.5, v: -107.2, w: 16.0, d: 1.1, yaw: 0, height: 2.85, variant: 1 },

  // ---- 6F: NW Curved Free Twilight Observation Lounge (u in [-55, -34], v in [-107, -73]) ----
  // 4 espresso-brown rolled-arm leather sofas facing WNW out the curved panoramic windows!
  { id: 'g6_ov_sofa_1', floor: 6, y: 22, kind: 'overlookSofa', u: -48.6, v: -78.2, w: 2.25, d: 0.96, yaw: -Math.PI / 2 - 0.14, height: 0.84 },
  { id: 'g6_ov_sofa_2', floor: 6, y: 22, kind: 'overlookSofa', u: -49.6, v: -84.2, w: 2.25, d: 0.96, yaw: -Math.PI / 2 - 0.08, height: 0.84 },
  { id: 'g6_ov_sofa_3', floor: 6, y: 22, kind: 'overlookSofa', u: -50.2, v: -90.6, w: 2.25, d: 0.96, yaw: -Math.PI / 2 + 0.04, height: 0.84 },
  { id: 'g6_ov_sofa_4', floor: 6, y: 22, kind: 'overlookSofa', u: -49.6, v: -96.8, w: 2.25, d: 0.96, yaw: -Math.PI / 2 + 0.18, height: 0.84 },
  // Slatted-oak black-steel round side tables paired beside sofas
  { id: 'g6_ov_tbl_1', floor: 6, y: 22, kind: 'overlookTable', u: -50.1, v: -80.4, w: 0.54, d: 0.54, yaw: 0, height: 0.56 },
  { id: 'g6_ov_tbl_2', floor: 6, y: 22, kind: 'overlookTable', u: -51.1, v: -86.4, w: 0.54, d: 0.54, yaw: 0, height: 0.56 },
  { id: 'g6_ov_tbl_3', floor: 6, y: 22, kind: 'overlookTable', u: -51.5, v: -92.8, w: 0.54, d: 0.54, yaw: 0, height: 0.56 },
  { id: 'g6_ov_tbl_4', floor: 6, y: 22, kind: 'overlookTable', u: -50.6, v: -99.2, w: 0.54, d: 0.54, yaw: 0, height: 0.56 },
  // Warm oak reading bench along northern curve + potted ficus planters flanking curtain ends + plaque
  { id: 'g6_ov_bench_n', floor: 6, y: 22, kind: 'overlookBench', u: -47.8, v: -102.6, w: 2.8, d: 0.72, yaw: -Math.PI / 2 + 0.34, height: 0.48 },
  { id: 'g6_ov_planter_s', floor: 6, y: 22, kind: 'overlookPlanter', u: -50.8, v: -74.6, w: 0.92, d: 0.92, yaw: 0, height: 1.95 },
  { id: 'g6_ov_planter_n', floor: 6, y: 22, kind: 'overlookPlanter', u: -49.6, v: -105.6, w: 0.92, d: 0.92, yaw: 0, height: 1.95 },
  { id: 'g6_ov_plaque', floor: 6, y: 22, kind: 'overlookPlaque', u: -52.4, v: -88.2, w: 0.58, d: 0.38, yaw: Math.PI / 2, height: 1.32 },
] as const

// Structural gallery columns shared neatly on 3F–6F (100% clear of promenades, lifts, escalators & voids)
export const GFO_SOUTH_MID_COLUMNS_UV: readonly (readonly [u: number, v: number])[] = [
  [-17.2, -26.5],
  [9.2, -26.5],
  [9.2, -48.5],
  [-17.2, -48.5],
  [9.2, -17.5],
  [-18.0, -17.5],
  [9.2, -93.5],
  [-33.0, -90.5],
] as const

// ----------------------------------------------------------------------------
// 7. Floorplan Registration: Slabs, Escalators, Perimeter Walls, Balustrades,
//    Shops, Hero Fixtures, Crowd Lanes & 8 Trilingual Destination Pins
// ----------------------------------------------------------------------------

export const gfoSouthMidPlan = floorplan()
const s = gfoSouthMidPlan.at(southWing)
const pi = Math.PI
const halfPi = pi / 2

// 7A. Walkable Floor Slabs (strictly style: 'gallery')
// 3F: Solid full SOUTH_UPPER_RING (base of Wishbone Atrium above sealed 2F Sozo-no-michi soffit)
s.polygon(GFO_SOUTH_3F_Y, [...SOUTH_UPPER_RING], 'gallery')

// 4F & 6F: 4-slab decomposition around the 12-vertex Wishbone Atrium Void
for (const y of [GFO_SOUTH_4F_Y, GFO_SOUTH_6F_Y] as const) {
  for (const slab of GFO_SOUTH_ATRIUM_RING_SLABS_UV) {
    s.polygon(y, slab, 'gallery')
  }
}

// 5F: 4-slab decomposition around the Wishbone Void + Walkable 5F Aerial Bridge through Y-fork!
for (const slab of GFO_SOUTH_ATRIUM_RING_SLABS_UV) {
  s.polygon(GFO_SOUTH_5F_Y, slab, 'gallery')
}
s.floor(
  GFO_SOUTH_5F_Y,
  GFO_SOUTH_5F_BRIDGE_UV.u0,
  GFO_SOUTH_5F_BRIDGE_UV.v0,
  GFO_SOUTH_5F_BRIDGE_UV.u1,
  GFO_SOUTH_5F_BRIDGE_UV.v1,
  'gallery',
)

// 7B. Stacked Paired Escalators (2F->3F, 3F->4F, 4F->5F, 5F->6F)
for (const esc of GFO_SOUTH_MID_ESCALATORS) {
  s.stairs(esc.fromY, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', esc.rise)
}

export const gfoSouth2fEscalatorRamps: readonly Ramp[] = [gfoSouthMidPlan.ramps[0]]
export const gfoSouth3fEscalatorRamps: readonly Ramp[] = [gfoSouthMidPlan.ramps[1]]
export const gfoSouth4fEscalatorRamps: readonly Ramp[] = [gfoSouthMidPlan.ramps[2]]
export const gfoSouth5fEscalatorRamps: readonly Ramp[] = [gfoSouthMidPlan.ramps[3]]

// 7C. Perimeter Collision Walls Inset Cleanly Inside grandFront.ts Exterior Panes (-0.71 m)
// (Placed at inset = 0.88 m so players never clip into exterior facade glass or panes.)
const PERIMETER_INSET = 0.88
for (const floor of GFO_SOUTH_MID_FLOORS) {
  const { y, shopH } = GFO_SOUTH_MID_CEILINGS[floor]
  wallRuns([...SOUTH_UPPER_RING], (mx, mz, yaw, len) => {
    // Outward normal of SOUTH_UPPER_RING edge in southWing local frame is (+sin(yaw), +cos(yaw))
    // Wait: wallRuns computes yaw = atan2(z - Z, X - x) + (area > 0 ? PI : 0).
    // Verify inward offset direction using centroid (-10, -55) test!
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const testIn = inRing([...SOUTH_UPPER_RING], mx - nx * PERIMETER_INSET, mz - nz * PERIMETER_INSET)
    const sign = testIn ? -1 : 1
    s.block(y, mx + sign * nx * PERIMETER_INSET, mz + sign * nz * PERIMETER_INSET, len, 0.24, yaw, shopH)
  })
}

// 7D. Wishbone Atrium Glass Balustrade Colliders on 4F, 5F (both voids + 5F Bridge rails), & 6F
function addBalustradeCollisions(y: GfoSouthMidFloorY, ring: readonly Point[]) {
  wallRuns([...ring], (mx, mz, yaw, len) => {
    // Offset 0.14 m outward from the void hole so collision matches the glass balustrade centerline
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const testOut = !inRing([...ring], mx + nx * 0.14, mz + nz * 0.14)
    const sign = testOut ? 1 : -1
    s.block(y, mx + sign * nx * 0.14, mz + sign * nz * 0.14, len, 0.16, yaw, 1.18)
  })
}
addBalustradeCollisions(GFO_SOUTH_4F_Y, GFO_SOUTH_WISHBONE_VOID_UV)
addBalustradeCollisions(GFO_SOUTH_6F_Y, GFO_SOUTH_WISHBONE_VOID_UV)
addBalustradeCollisions(GFO_SOUTH_5F_Y, GFO_SOUTH_5F_VOID_NORTH_UV)
addBalustradeCollisions(GFO_SOUTH_5F_Y, GFO_SOUTH_5F_VOID_SOUTH_UV)

// 7E. Register All Shop, Hero Fixture & Gallery Column Colliders
for (const shop of GFO_SOUTH_MID_SHOPS) {
  s.block(
    shop.y,
    (shop.u0 + shop.u1) * 0.5,
    (shop.v0 + shop.v1) * 0.5,
    shop.u1 - shop.u0,
    shop.v1 - shop.v0,
    0,
    shop.height,
  )
}

for (const fx of GFO_SOUTH_MID_FIXTURES) {
  s.block(fx.y, fx.u, fx.v, fx.w, fx.d, fx.yaw, fx.height)
}
// Free-standing art without its own fixture spec: JINS pine eyewear shelves on the
// east wall, the NOSE SHOP portal posts and the 6F overlook curtain stacks.
s.block(GFO_SOUTH_4F_Y, -5.25, -78.85, 0.46, 11.5, 0, 2.3)
for (const pv of [-59.1, -54.9]) s.block(GFO_SOUTH_4F_Y, GFO_SOUTH_4F_NOSE_BOUNDS.u0 + 0.18, pv, 0.2, 0.2, 0, 2.5)
for (const [cu, cv, cyaw] of [
  [-51.8, -73.6, 0.18],
  [-51.4, -106.4, -0.32],
] as const)
  s.block(GFO_SOUTH_6F_Y, cu, cv, 1.25, 0.42, cyaw, 3.44)

for (const floor of GFO_SOUTH_MID_FLOORS) {
  const { y, shopH } = GFO_SOUTH_MID_CEILINGS[floor]
  for (const [cu, cv] of GFO_SOUTH_MID_COLUMNS_UV) {
    // Keep 6F NW Overlook & Kinokuniya column rhythm crisp and clear of all shops/fixtures
    if (floor === 6 && cu === -33.0 && cv === -90.5) continue
    s.block(y, cu, cv, 0.86, 0.86, 0, shopH)
  }
}

// ----------------------------------------------------------------------------
// 8. Eight Curated Trilingual Destination Pins (0 CJK in `en`!)
// ----------------------------------------------------------------------------

s.pin(
  GFO_SOUTH_3F_Y,
  -4.0,
  -31.0,
  'gfoSouth3f',
  'mall',
  'Grand Front 南馆 3F 时尚艺廊与 Wishbone 中庭',
  'Grand Front South 3F · Fashion Gallery & Wishbone Atrium',
  'グランフロント大阪 南館 3F ファッションギャラリー',
  'Grand Front 大阪南馆三层时尚买手廊与 43 米白色 Y 形结构柱 Wishbone 中庭基座，汇聚 SHIPS、UNITED ARROWS green label relaxing、Bshop、かぐれ、MHL.、BRIEFING、金子眼鏡店与 Afternoon Tea TEAROOM。',
  'Third-floor fashion and select gallery wrapping the 43 m white Y-shaped Wishbone structural column, anchored by SHIPS, UNITED ARROWS green label relaxing, Bshop, Kagure, STEVEN ALAN, MHL., BRIEFING, Kaneko Optical, and Afternoon Tea TEAROOM.',
)

s.pin(
  GFO_SOUTH_4F_Y,
  9.2,
  -57.0,
  'gfoSouth4fNoseShop',
  'mall',
  'Grand Front 南馆 4F NOSE SHOP 香水买手店',
  'Grand Front South 4F · NOSE SHOP',
  'グランフロント大阪 南館 4F NOSE SHOP',
  '2026 年 3 月新开的小众沙龙香水专门店：标志性深翠绿弧形内墙、薄荷绿发光招牌、巨型白色立体鼻子浮雕与古典雕像试香桌，开放式步入空间陈列世界各地独立香氛。',
  'Niche fragrance flagship opened in March 2026 on South 4F, distinguished by its curved emerald-green drum walls, mint-glowing portal sign, sculptural white nose relief, classical bust sampling table, and open-front perfume bar.',
)

s.pin(
  GFO_SOUTH_4F_Y,
  -12.5,
  -69.5,
  'gfoSouth4fJins',
  'mall',
  'Grand Front 南馆 4F JINS 眼镜旗舰店',
  'Grand Front South 4F · JINS Flagship',
  'グランフロント大阪 南館 4F JINS',
  '建筑师中村龙治操刀设计的开放步入式眼镜旗舰空间，以淡奶油黄墙面、模数化松木胶合板陈列块、悬垂黑色串灯与入口鲜红立体 JINS 标志构筑轻快明亮的选镜体验。',
  'Open walk-in eyewear flagship designed by Ryuji Nakamura on South 4F, pairing modular pine plywood display blocks, pale yellow perimeter walls, draped black catenary string lights, and a floating red 3D JINS sign.',
)

s.pin(
  GFO_SOUTH_5F_Y,
  -34.0,
  -84.5,
  'gfoSouth5fNorthFace',
  'mall',
  'Grand Front 南馆 5F THE NORTH FACE+ 旗舰店',
  'Grand Front South 5F · THE NORTH FACE+',
  'グランフロント大阪 南館 5F THE NORTH FACE+',
  '占地约 220 坪的户外复合旗舰店，内设专属定制工坊 141 CUSTOMS 与自然探索咨询台 PLAY EARTH ADVENTURE DESK，周边汇集 mont-bell、GREGORY、CHUMS、Cotopaxi OSAKA 与 New Balance。',
  'Expansive 220-tsubo outdoor lifestyle flagship on South 5F housing the 141 CUSTOMS studio and PLAY EARTH ADVENTURE DESK, flanked across the floor by mont-bell, GREGORY, CHUMS, Cotopaxi OSAKA, New Balance, and DESCENTE.',
)

s.pin(
  GFO_SOUTH_5F_Y,
  -4.0,
  -37.0,
  'gfoSouth5fWishbone',
  'view',
  'Grand Front 南馆 5F Wishbone 空中连桥',
  'Grand Front South 5F · Wishbone Aerial Bridge',
  'グランフロント大阪 南館 5F ウィッシュボーン空中ブリッジ',
  '径直穿过 43 米白色 Y 形结构柱 Wishbone 分叉中央的五层玻璃护栏空中连桥，桥底镶嵌双条线性暖光灯带，可纵览 3F–6F 四层挑空弧形回廊与竖向白色百叶幕墙。',
  'Walkable fifth-floor glazed aerial bridge slicing directly through the twin arms of the 43 m white Wishbone column, accented underneath by twin linear LED strips with sweeping views across the 3F-6F curved atrium galleries.',
)

s.pin(
  GFO_SOUTH_6F_Y,
  -7.5,
  -51.8,
  'gfoSouth6fKinokuniya',
  'mall',
  'Grand Front 南馆 6F 纪伊国屋书店',
  'Grand Front South 6F · Kinokuniya Bookstore',
  '紀伊國屋書店 グランフロント大阪店 6F',
  '横跨南馆六层核心的开放步入式大型书店，以浅橡木门楣、亮蓝背光「紀伊國屋書店」招牌与文学名言墙为标志，店内设浅橡木书架长廊、新书平展台、F13/F14 黑色分类吊牌与中央收银岛。',
  'Flagship open walk-in bookstore anchoring South 6F, greeted by an engineered oak portal with its bright blue backlit Kinokuniya sign and literary quote band, pale oak and cream stone aisles, organized bookcase rows, flat display tables, and central cashier island.',
)

s.pin(
  GFO_SOUTH_6F_Y,
  11.5,
  -56.5,
  'gfoSouth6fItoya',
  'mall',
  'Grand Front 南馆 6F 伊东屋 topdrawer 文具',
  'Grand Front South 6F · Itoya topdrawer',
  '伊東屋 topdrawer グランフロント大阪店 6F',
  '紧邻纪伊国屋书店的银座伊东屋精选文具专门店，以标志性红色回形针徽标、温润橡木与象牙石展柜呈现钢笔、手账与桌面设计精品。',
  'Ginza Itoya curated stationery boutique adjoining Kinokuniya on South 6F, featuring its signature red paperclip emblem and warm oak-and-limestone showcases for fountain pens, notebooks, and desk tools.',
)

s.pin(
  GFO_SOUTH_6F_Y,
  -44.8,
  -86.5,
  'gfoSouth6fOverlook',
  'view',
  'Grand Front 南馆 6F 西北暮色免费展望廊',
  'Grand Front South 6F · NW Twilight Overlook Lounge',
  'グランフロント大阪 南館 6F 北西無料展望ラウンジ',
  '沿南馆六层西北弧形全景落地玻璃展开的免费休憩展望廊，铺设暖色地毯与沿窗翠绿草坪带，配深棕色休闲沙发与木纹小圆桌，暮色中可无遮挡远眺 Grand Green 大阪公园与梅田蓝天大厦。',
  'Free curved panoramic observation lounge along the northwest glazing of South 6F, pairing an artificial turf carpet edge, warm espresso lounge sofas, and slatted oak side tables facing twilight views over Grand Green Osaka.',
)

// ----------------------------------------------------------------------------
// 9. Pedestrian Crowd Lanes (100% Clear of Voids, Escalators, Lifts & Fixtures)
// ----------------------------------------------------------------------------

// 3F Lanes
s.lane(12, -4.0, -20.5, 11.2, -20.5, 7) // South Wishbone forecourt
s.lane(12, 10.8, -54.0, 10.8, -24.0, 8) // East atrium promenade
s.lane(12, -15.4, -54.0, -15.4, -24.0, 7) // West atrium promenade
s.lane(12, -30.0, -68.0, 3.2, -68.0, 9) // Unbroken central E-W lift & escalator boulevard
s.lane(12, 2.0, -96.0, 2.0, -54.0, 9) // North-South Sozo spine
s.lane(12, -34.5, -88.5, -34.5, -72.0, 5) // West Afternoon Tea promenade

// 4F Lanes
s.lane(15, -4.0, -21.0, 11.2, -21.0, 6) // South atrium gallery
s.lane(15, 9.2, -62.0, 9.2, -25.0, 8) // East atrium & NOSE SHOP promenade
s.lane(15, -15.4, -54.0, -15.4, -25.0, 6) // West atrium gallery
s.lane(15, -30.0, -68.0, 3.2, -68.0, 9) // JINS south open threshold & central lift boulevard
s.lane(15, -22.2, -88.0, -22.2, -63.0, 6) // JINS west open threshold & escalator hall
s.lane(15, 2.0, -95.0, 2.0, -54.0, 8) // East-Central north-south promenade

// 5F Lanes
s.lane(18, -14.5, -37.0, 7.5, -37.0, 8) // 5F Wishbone Aerial Bridge crossing!
s.lane(18, 10.8, -60.0, 10.8, -22.0, 8) // East outdoor gallery (GREGORY/CHUMS/Cotopaxi/NB)
s.lane(18, -15.4, -55.0, -15.4, -24.0, 6) // West atrium gallery
s.lane(18, -33.6, -88.5, -33.6, -73.0, 8) // THE NORTH FACE+ open frontage promenade
s.lane(18, -30.0, -68.0, 3.2, -68.0, 8) // Unbroken central lift boulevard
s.lane(18, 2.0, -95.0, 2.0, -54.0, 8) // North-South spine

// 6F Lanes
s.lane(22, 10.8, -62.0, 10.8, -22.0, 8) // East gallery (Itoya/Starbucks/@aroma/Tsuchiya)
s.lane(22, -15.4, -52.0, -15.4, -24.0, 6) // West atrium gallery
s.lane(22, -16.0, -51.5, 10.5, -51.5, 9) // Kinokuniya grand oak portal forecourt
s.lane(22, -3.5, -91.5, -3.5, -55.0, 9) // Kinokuniya central main browsing aisle
s.lane(22, -23.0, -92.0, -23.0, -66.0, 6) // West bookstore / escalator arrival gallery
s.lane(22, -44.2, -101.0, -44.2, -75.0, 7) // 6F NW Curved Twilight Overlook promenade

// ----------------------------------------------------------------------------
// 10. Recessed Behind-Counter Staff (Strictly Inside Colliders!) & Meeting Points
// ----------------------------------------------------------------------------

function spawnAt(y: GfoSouthMidFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = southToWorld(u, v)
  return { x, y, z, yaw: southWing.yaw + localYaw }
}

export const gfoSouthMidStaff: readonly GfoSouthMidStaffSpec[] = [
  // 3F Afternoon Tea TEAROOM host (inside g3_afternoon_tea [-51, -37.5] x [-89, -73])
  { ...spawnAt(12, -39.2, -81.0, halfPi), role: 'food' },
  // 3F SHIPS stylist (inside g3_ships [14.5, 29] x [-23, -5])
  { ...spawnAt(12, 16.2, -14.0, -halfPi), role: 'retail' },
  // 4F JINS optician (inside g4_jins_counter [-12.9, -6.7] x [-85.7, -83.3])
  { ...spawnAt(15, -9.8, -84.5, 0), role: 'retail' },
  // 4F NOSE SHOP fragrance specialist (inside g4_nose_counter [19.4, 22.6] x [-60.2, -53.8])
  { ...spawnAt(15, 21.0, -57.0, -halfPi), role: 'retail' },
  // 5F THE NORTH FACE+ 141 CUSTOMS & PLAY EARTH ADVENTURE DESK specialists
  { ...spawnAt(18, -47.6, -91.4, halfPi), role: 'retail' },
  { ...spawnAt(18, -47.6, -77.6, halfPi), role: 'retail' },
  // 6F Kinokuniya central cashier clerks (inside g6_kino_cashier [-4.1, +4.1] x [-97.9, -94.5])
  { ...spawnAt(22, -1.8, -96.2, 0), role: 'retail' },
  { ...spawnAt(22, 1.8, -96.2, 0), role: 'retail' },
  // 6F Itoya topdrawer & Starbucks baristas (inside shop colliders)
  { ...spawnAt(22, 16.2, -56.5, -halfPi), role: 'retail' },
  { ...spawnAt(22, 16.2, -36.5, -halfPi), role: 'food' },
] as const

export const gfoSouthMidMeetingPoints: readonly Spawn[] = [
  spawnAt(12, -4.0, -31.0, pi), // 3F Wishbone Atrium base looking north/up
  spawnAt(12, -27.75, -66.0, pi), // 3F Central lift & escalator lobby
  spawnAt(15, -12.5, -69.5, pi), // 4F JINS open-front entrance
  spawnAt(15, 9.2, -57.0, halfPi), // 4F NOSE SHOP emerald drum entrance
  spawnAt(18, -4.0, -37.0, halfPi), // 5F Wishbone Aerial Bridge center
  spawnAt(18, -34.0, -84.5, -halfPi), // 5F THE NORTH FACE+ 220-tsubo flagship frontage
  spawnAt(22, -7.5, -51.8, pi), // 6F Kinokuniya grand oak portal forecourt
  spawnAt(22, -4.0, -81.5, pi), // 6F Kinokuniya central aisle between F13/F14 & D04/D05
  spawnAt(22, 11.5, -56.5, halfPi), // 6F Itoya topdrawer stationery boutique
  spawnAt(22, -44.8, -86.5, -halfPi), // 6F NW Curved Free Twilight Overlook Lounge
] as const

// ----------------------------------------------------------------------------
// 11. Camera Ceilings (World Coords — Wishbone Atrium Void Open on 3F–5F!)
// ----------------------------------------------------------------------------

const SOUTH_UPPER_WORLD: Point[] = ringToWorld(SOUTH_UPPER_RING)

export const gfoSouthMidCameraCeilings: readonly GfoSouthMidCameraCeiling[] = [
  {
    id: 'gfoSouth3fCeiling',
    y: GFO_SOUTH_3F_Y,
    clear: GFO_SOUTH_MID_CEILINGS[3].cameraClear,
    top: GFO_SOUTH_MID_CEILINGS[3].cameraTop,
    outline: SOUTH_UPPER_WORLD,
    holes: [GFO_SOUTH_WISHBONE_VOID_WORLD],
    ramps: gfoSouth3fEscalatorRamps,
  },
  {
    id: 'gfoSouth4fCeiling',
    y: GFO_SOUTH_4F_Y,
    clear: GFO_SOUTH_MID_CEILINGS[4].cameraClear,
    top: GFO_SOUTH_MID_CEILINGS[4].cameraTop,
    outline: SOUTH_UPPER_WORLD,
    holes: [GFO_SOUTH_WISHBONE_VOID_WORLD],
    ramps: gfoSouth4fEscalatorRamps,
  },
  {
    id: 'gfoSouth5fCeiling',
    y: GFO_SOUTH_5F_Y,
    clear: GFO_SOUTH_MID_CEILINGS[5].cameraClear,
    top: GFO_SOUTH_MID_CEILINGS[5].cameraTop,
    outline: SOUTH_UPPER_WORLD,
    holes: [GFO_SOUTH_WISHBONE_VOID_WORLD],
    ramps: gfoSouth5fEscalatorRamps,
  },
  {
    // 6F ceiling spans continuously across the entire floor including the 6F atrium skylight cap!
    id: 'gfoSouth6fCeiling',
    y: GFO_SOUTH_6F_Y,
    clear: GFO_SOUTH_MID_CEILINGS[6].cameraClear,
    top: GFO_SOUTH_MID_CEILINGS[6].cameraTop,
    outline: SOUTH_UPPER_WORLD,
    holes: [],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 12. Curated 4K Survey Spots (Ready for Phase 1 Integrator -> surveySpots.ts)
// ----------------------------------------------------------------------------

function spotAt(
  name: string,
  y: GfoSouthMidFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch: number,
  d: number,
): SurveySpot {
  const [x, z] = southToWorld(u, v)
  const [tx, tz] = southToWorld(tu, tv)
  return [name, Number(x.toFixed(2)), y, Number(z.toFixed(2)), Number(tx.toFixed(2)), Number(tz.toFixed(2)), pitch, d]
}

export const gfoSouthMidSurveySpots: readonly SurveySpot[] = [
  spotAt('gfo-south-3f-wishbone-up', 12, -4.0, -29.0, -4.0, -37.5, -0.34, 3.0),
  spotAt('gfo-south-4f-jins', 15, -11.2, -68.8, -10.8, -83.0, -0.02, 2.8),
  spotAt('gfo-south-4f-nose-shop', 15, 8.6, -57.0, 20.5, -57.0, -0.02, 2.8),
  spotAt('gfo-south-5f-wishbone-bridge', 18, -11.5, -37.0, 4.0, -37.0, -0.04, 3.2),
  spotAt('gfo-south-5f-north-face', 18, -32.8, -84.5, -48.0, -84.5, -0.03, 3.0),
  spotAt('gfo-south-6f-kinokuniya-portal', 22, -7.5, -50.2, -7.5, -68.0, -0.03, 3.2),
  spotAt('gfo-south-6f-kinokuniya-aisles', 22, -4.0, -76.5, -14.0, -83.0, -0.02, 2.8),
  spotAt('gfo-south-6f-nw-overlook', 22, -44.2, -85.0, -56.0, -87.5, -0.03, 3.0),
] as const

// Export protected lift shaft envelopes for art alignment (single source from gfoCoreLayout.ts)
export const GFO_SOUTH_MID_LIFT_SHAFTS = [
  GFO_LIFT_SHAFTS.grandFrontSouthLift,
  GFO_LIFT_SHAFTS.gfoSouthEastLift,
] as const

// Canonical aliases matching OSC / GGO district layout conventions
export const gfoSouthMidAreas: readonly Area[] = gfoSouthMidPlan.areas
export const gfoSouthMidObstacles: readonly Rect[] = gfoSouthMidPlan.fixtures
export const gfoSouthMidRamps: readonly Ramp[] = gfoSouthMidPlan.ramps
export const gfoSouthMidLanes: readonly Lane[] = gfoSouthMidPlan.lanes
export const gfoSouthMidPlaces: readonly Place[] = gfoSouthMidPlan.pins
