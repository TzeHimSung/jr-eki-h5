import {
  footprint,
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
import { upperEdge } from './barchicaLayout.ts'

// ============================================================================
// Phase 1 — INOGATE Osaka 6F Sky Lobby, UMEKITA SCOPE, TSUTAYA BOOKSTORE &
// STARBUCKS, SHARE LOUNGE, 6F Sky Garden & 5F -> 6F ESCAホール Escalator.
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// directly loadable under Node --experimental-strip-types).
//
// Verified 2026-12-15 18:18 JST reality (official 6F floor guide, JR West /
// Obayashi architectural section & floor plans, and 25+ dated 2024-2026 photos
// archived in references/osaka/05_west-nishi-umeda/inogate-osaka/):
//   - Elevation: y = 22 (6.0 m double-height loft beneath y = 28.5 PLATEAU cap)
//   - Footprint: reuses upperEdge from barchicaLayout.ts
//       x in [-305.67, -181.27] x z in [-85.30, -51.96]
//   - 5F -> 6F ESCAホール paired bidirectional escalator:
//       (-236.20, 18, -66.32) -> (-225.20, 22, -66.32), w = 1.87, moving = 'pair'
//   - Handshake with inogateOfficeShuttleLift (EV3-EV6, owned by inogateLiftLayout):
//       shaft at (-219.60, 22, -62.28), north doors at z = -63.61,
//       landing at (-219.60, 22, -65.13).
//       Approach apron x in [-224.8, -214.4] x z in [-68.0, -63.61] is 100% clear.
//   - West -> East functional zones (100% public walk-in except paid SHARE LOUNGE
//     behind reception/snack counter x = -203.5 & office-secured EV10-13 / EV14-17):
//       1. Far West: 6F Sky Garden (x in [-305.5, -287.5], open sky well, 8:00-22:00)
//       2. West-Center: TSUTAYA BOOKSTORE & STARBUCKS (x in [-286.6, -242.5])
//       3. Center: Sky Lobby 1, ESCAホール & UMEKITA SCOPE (x in [-242.5, -206.0])
//       4. East: Sky Lobby 2, SHARE LOUNGE (paid boundary x = -203.5) & East 廊下2
//          (public corridor to Restroom & Smoking Room)
// ============================================================================

export type Inogate6fBounds = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type Inogate6fFace = 'north' | 'south' | 'east' | 'west'

export type Inogate6fFixtureKind =
  | 'skyGardenCenterPlanter'
  | 'skyGardenWestPlanter'
  | 'skyGardenNorthPlanter'
  | 'skyGardenTrainCounter'
  | 'vestibuleWall'
  | 'swServiceCore'
  | 'tsutayaNorthCounter'
  | 'tsutayaBookcase'
  | 'tsutayaOakTable'
  | 'tsutayaSofaNook'
  | 'tsutayaRegisterDesk'
  | 'starbucksCounter'
  | 'starbucksCafeTable'
  | 'umekitaScope'
  | 'skyLobbyBench'
  | 'skyLobbyColumn'
  | 'evBankLow'
  | 'evBankMid'
  | 'evBankShuttleFlank'
  | 'evBankShuttleRear'
  | 'evBankHigh'
  | 'eastRestroomCore'
  | 'eastCorridorEndCore'
  | 'shareLoungePaidZone'

export type Inogate6fFixtureSpec = {
  readonly id: string
  readonly kind: Inogate6fFixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front?: Inogate6fFace
  readonly variant?: number
  /** Polygon override when fixture follows oblique north facade. */
  readonly ring?: readonly Point[]
}

export type Inogate6fStaffSpec = Spawn & { readonly role: 'food' | 'retail' }

export type Inogate6fCameraCeiling = {
  readonly id: string
  readonly y: 22
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export const INOGATE_6F_Y = 22
export const INOGATE_6F_CEIL_CLEAR = 5.15
export const INOGATE_6F_CEIL_TOP = 28.5
export const INOGATE_6F_SKY_GARDEN_SPLIT_X = -287.5

/** Exact oblique north curtain-wall Z coordinate along upperEdge. */
export function inogateNorthZ(x: number): number {
  if (x <= -185.44) return -72.39 - ((x + 305.67) * 12.84) / 120.23
  return -85.23 - ((x + 185.44) * 0.07) / 4.17
}

/**
 * Indoor roof polygon for camera ceilings & indoor roof slab (x in [-287.5, -181.27]),
 * explicitly excluding the open Sky Garden sky well (x < -287.5).
 */
export const inogate6fCeilingRing: Point[] = [
  [INOGATE_6F_SKY_GARDEN_SPLIT_X, Number(inogateNorthZ(INOGATE_6F_SKY_GARDEN_SPLIT_X).toFixed(2))],
  [-185.44, -85.23],
  [-181.27, -85.3],
  [-181.41, -61.17],
  [-183.76, -61.16],
  [-183.76, -57.73],
  [-198.77, -57.73],
  [-198.76, -51.99],
  [INOGATE_6F_SKY_GARDEN_SPLIT_X, -51.96],
]

/** Exact 5F -> 6F ESCAホール well opening coordinates (matches barchica.ts roof hole). */
export const INOGATE_6F_ESCALATOR_WELL: Inogate6fBounds = {
  x0: -236.2,
  x1: -225.2,
  z0: -68.19,
  z1: -64.45,
}

/** Protected EV3-EV6 Shuttle Lift center shaft & open approach apron (owned by inogateLiftLayout). */
export const INOGATE_6F_SHUTTLE_APRON: Inogate6fBounds = {
  x0: -224.8,
  x1: -214.4,
  z0: -68.0,
  z1: -63.61,
}

export const INOGATE_6F_SHUTTLE_SHAFT_EXCLUSION: Inogate6fBounds = {
  x0: -224.2,
  x1: -215.0,
  z0: -63.61,
  z1: -55.0,
}

/** Exact paid SHARE LOUNGE oblique polygon behind the x = -203.5 reception / snack boundary. */
export const SHARE_LOUNGE_PAID_RING: readonly Point[] = [
  [-203.5, Number((inogateNorthZ(-203.5) + 0.16).toFixed(2))],
  [-185.44, -85.07],
  [-181.45, -85.14],
  [-181.55, -64.4],
  [-203.5, -64.4],
]

// ----------------------------------------------------------------------------
// 1. Floorplan Registration: 6F Slab, Perimeter Collision & 5F -> 6F Escalator
// ----------------------------------------------------------------------------

export const inogate6fPlan = floorplan()
const at = inogate6fPlan.at()
const pi = Math.PI
const halfPi = pi / 2

// Full 6F walkable polygon (reuses surveyed upperEdge from barchicaLayout.ts)
at.polygon(INOGATE_6F_Y, upperEdge, 'gallery')

// Continuous perimeter collision walls along upperEdge (width 0.18 m)
wallRuns(upperEdge, (x, z, yaw, w) => at.block(INOGATE_6F_Y, x, z, w, 0.18, yaw))

// 5F -> 6F ESCAホール paired bidirectional escalator rising EASTWARD
// from 5F open aisle (-236.20, 18, -66.32) to 6F Sky Lobby 1 (-225.20, 22, -66.32).
at.stairs(18, -236.2, -66.32, -225.2, -66.32, 1.87, 'pair', 4)

/** Exported ramp list for cameraCeilings.ts 5F roof cutout. */
export const inogate6fEscalatorRamps: readonly Ramp[] = inogate6fPlan.ramps

// ----------------------------------------------------------------------------
// 2. Structured 6F Fixtures & Zone Colliders (West -> East)
// ----------------------------------------------------------------------------

export const inogate6fFixtures: readonly Inogate6fFixtureSpec[] = [
  // ---- Zone 1: Far West 6F Sky Garden (x in [-305.5, -287.5]) ----
  {
    id: 'sgCenterPlanter',
    kind: 'skyGardenCenterPlanter',
    x0: -298.8,
    x1: -293.0,
    z0: -67.8,
    z1: -62.4,
    height: 1.05,
  },
  {
    id: 'sgWestPlanter1',
    kind: 'skyGardenWestPlanter',
    x0: -304.2,
    x1: -302.9,
    z0: -70.2,
    z1: -68.6,
    height: 1.25,
    front: 'east',
    variant: 0,
  },
  {
    id: 'sgWestPlanter2',
    kind: 'skyGardenWestPlanter',
    x0: -304.2,
    x1: -302.9,
    z0: -66.4,
    z1: -64.8,
    height: 1.25,
    front: 'east',
    variant: 1,
  },
  {
    id: 'sgWestPlanter3',
    kind: 'skyGardenWestPlanter',
    x0: -304.2,
    x1: -302.9,
    z0: -62.4,
    z1: -60.8,
    height: 1.25,
    front: 'east',
    variant: 2,
  },
  {
    id: 'sgNorthPlanter',
    kind: 'skyGardenNorthPlanter',
    x0: -292.6,
    x1: -288.6,
    z0: -73.4,
    z1: -71.3,
    height: 1.05,
    front: 'south',
  },
  {
    id: 'sgTrainCounterWest',
    kind: 'skyGardenTrainCounter',
    x0: -302.5,
    x1: -294.2,
    z0: -57.6,
    z1: -56.4,
    height: 1.02,
    front: 'south',
    variant: 0,
  },
  {
    id: 'sgTrainCounterEast',
    kind: 'skyGardenTrainCounter',
    x0: -292.4,
    x1: -288.4,
    z0: -53.9,
    z1: -52.4,
    height: 1.02,
    front: 'south',
    variant: 1,
  },
  // Ribbed-stone & glass 風除室 vestibule divider (open doorway z in [-65.2, -61.2])
  {
    id: 'vestibuleNorthWall',
    kind: 'vestibuleWall',
    x0: -288.0,
    x1: -286.7,
    z0: -74.15,
    z1: -65.2,
    height: 5.4,
    variant: 0,
  },
  {
    id: 'vestibuleSouthWall',
    kind: 'vestibuleWall',
    x0: -288.0,
    x1: -286.7,
    z0: -61.2,
    z1: -52.1,
    height: 5.4,
    variant: 1,
  },

  // ---- Zone 2: West-Center TSUTAYA BOOKSTORE & STARBUCKS (x in [-286.6, -242.5]) ----
  // Far-SW back-of-house service core (サービスEV / 事務室)
  {
    id: 'swServiceCore',
    kind: 'swServiceCore',
    x0: -286.65,
    x1: -271.5,
    z0: -58.5,
    z1: -52.1,
    height: 5.4,
    front: 'north',
  },
  // North panoramic Grand Green reading counters (stepped cleanly inside north oblique wall)
  {
    id: 'tsNorthCounter1',
    kind: 'tsutayaNorthCounter',
    x0: -284.5,
    x1: -276.2,
    z0: -74.2,
    z1: -73.2,
    height: 0.98,
    front: 'north',
    variant: 0,
  },
  {
    id: 'tsNorthCounter2',
    kind: 'tsutayaNorthCounter',
    x0: -274.2,
    x1: -265.2,
    z0: -75.3,
    z1: -74.3,
    height: 0.98,
    front: 'north',
    variant: 1,
  },
  {
    id: 'tsNorthCounter3',
    kind: 'tsutayaNorthCounter',
    x0: -263.2,
    x1: -253.6,
    z0: -76.5,
    z1: -75.5,
    height: 0.98,
    front: 'north',
    variant: 2,
  },
  // Tall matte-black illuminated bookcase rows (generous >= 2.2 m aisles!)
  {
    id: 'tsBooksWest',
    kind: 'tsutayaBookcase',
    x0: -284.6,
    x1: -280.6,
    z0: -70.6,
    z1: -69.5,
    height: 3.15,
    variant: 0,
  },
  {
    id: 'tsSofaNookWest',
    kind: 'tsutayaSofaNook',
    x0: -283.8,
    x1: -280.4,
    z0: -67.3,
    z1: -65.7,
    height: 0.88,
    front: 'north',
    variant: 0,
  },
  {
    id: 'tsBooksMidW',
    kind: 'tsutayaBookcase',
    x0: -277.6,
    x1: -271.8,
    z0: -71.0,
    z1: -69.9,
    height: 3.15,
    variant: 1,
  },
  {
    id: 'tsOakTableW',
    kind: 'tsutayaOakTable',
    x0: -276.6,
    x1: -272.6,
    z0: -67.7,
    z1: -66.0,
    height: 0.96,
    variant: 0,
  },
  {
    id: 'tsBooksMidE',
    kind: 'tsutayaBookcase',
    x0: -268.8,
    x1: -263.0,
    z0: -72.0,
    z1: -70.9,
    height: 3.15,
    variant: 2,
  },
  {
    id: 'tsSofaNookEast',
    kind: 'tsutayaSofaNook',
    x0: -268.0,
    x1: -263.4,
    z0: -68.7,
    z1: -66.9,
    height: 0.88,
    front: 'south',
    variant: 1,
  },
  // Flagship east bookcase carrying the backlit TSUTAYA BOOKSTORE header facing east
  {
    id: 'tsBooksFeature',
    kind: 'tsutayaBookcase',
    x0: -260.0,
    x1: -254.2,
    z0: -72.8,
    z1: -71.6,
    height: 3.35,
    front: 'east',
    variant: 3,
  },
  {
    id: 'tsOakTableE',
    kind: 'tsutayaOakTable',
    x0: -260.0,
    x1: -256.4,
    z0: -69.3,
    z1: -67.6,
    height: 0.96,
    variant: 1,
  },
  // Compact TSUTAYA checkout desk (clerk stands recessed inside facing west)
  {
    id: 'tsRegisterDesk',
    kind: 'tsutayaRegisterDesk',
    x0: -254.4,
    x1: -252.6,
    z0: -70.2,
    z1: -68.0,
    height: 1.05,
    front: 'west',
  },
  // Starbucks curved coffee bar counter (baristas strictly inside!)
  {
    id: 'sbxCounter',
    kind: 'starbucksCounter',
    x0: -250.2,
    x1: -243.4,
    z0: -69.2,
    z1: -65.2,
    height: 3.45,
    front: 'south',
  },
  // Starbucks north communal café table & chairs
  {
    id: 'sbxCafeTablesN',
    kind: 'starbucksCafeTable',
    x0: -250.2,
    x1: -244.4,
    z0: -75.4,
    z1: -73.2,
    height: 0.9,
  },

  // ---- Zone 3: Center Sky Lobby 1 & ESCAホール (x in [-242.5, -206.0]) ----
  // Hero unmanned ~7 m C-curved UMEKITA SCOPE loop kiosk
  {
    id: 'umekitaScope',
    kind: 'umekitaScope',
    x0: -219.5,
    x1: -212.5,
    z0: -74.4,
    z1: -71.4,
    height: 2.38,
    front: 'south',
  },
  // North modular dark-grey lounge bench islands overlooking Grand Green
  {
    id: 'skyBenchWest',
    kind: 'skyLobbyBench',
    x0: -233.0,
    x1: -227.4,
    z0: -77.6,
    z1: -75.6,
    height: 0.86,
    variant: 0,
  },
  {
    id: 'skyBenchEast',
    kind: 'skyLobbyBench',
    x0: -211.6,
    x1: -206.8,
    z0: -79.0,
    z1: -76.8,
    height: 0.86,
    variant: 1,
  },
  // Glossy matte-black structural steel columns clear of all aisles & survey sightlines
  {
    id: 'colSkyW',
    kind: 'skyLobbyColumn',
    x0: -239.38,
    x1: -238.62,
    z0: -74.38,
    z1: -73.62,
    height: 5.4,
  },
  {
    id: 'colSkyNW',
    kind: 'skyLobbyColumn',
    x0: -223.18,
    x1: -222.42,
    z0: -76.88,
    z1: -76.12,
    height: 5.4,
  },
  {
    id: 'colSkyNE',
    kind: 'skyLobbyColumn',
    x0: -210.78,
    x1: -210.02,
    z0: -74.38,
    z1: -73.62,
    height: 5.4,
  },

  // ---- South EV Banks along z in [-62.4, -52.1] (West -> East) ----
  // 1. EV7-EV9 (Low-Rise 1-6 / 9-11): clear glass sliding doors + ribbed stone piers
  {
    id: 'evBankLow',
    kind: 'evBankLow',
    x0: -267.0,
    x1: -256.0,
    z0: -62.4,
    z1: -52.1,
    height: 5.4,
    front: 'north',
  },
  // 2. EV10-EV13 (Mid-Rise 12-17): office security glass doors + ICOCA card-reader post
  {
    id: 'evBankMid',
    kind: 'evBankMid',
    x0: -247.0,
    x1: -233.0,
    z0: -62.4,
    z1: -52.1,
    height: 5.4,
    front: 'north',
  },
  // 3. EV3-EV6 (Shuttle 1-2-6): rear core behind inogateOfficeShuttleLift's 6F bank
  //    monolith [-224.01, -215.19] x [-63.61, -60.95] (zero overlap with lift blocks/doors!)
  {
    id: 'evBankShuttleRear',
    kind: 'evBankShuttleRear',
    x0: -224.0,
    x1: -215.2,
    z0: -60.92,
    z1: -52.1,
    height: 5.4,
  },
  // 4. EV14-EV17 (High-Rise 17-22): office security glass doors + ICOCA card-reader post
  //    Strictly west of upperEdge south step x = -198.77 so it fits cleanly inside z = -51.99!
  {
    id: 'evBankHigh',
    kind: 'evBankHigh',
    x0: -207.8,
    x1: -198.9,
    z0: -60.8,
    z1: -52.1,
    height: 5.4,
    front: 'north',
  },

  // ---- Zone 4: East Sky Lobby 2, Paid SHARE LOUNGE & East 廊下2 (x in [-206.0, -181.3]) ----
  // Public Restroom (多目的トイレ / MWC1 / WWC1) & Smoking Room (喫煙室) portal wall along 廊下2 south
  {
    id: 'eastRestroomCore',
    kind: 'eastRestroomCore',
    x0: -198.6,
    x1: -183.9,
    z0: -59.8,
    z1: -57.85,
    height: 5.4,
    front: 'north',
  },
  // East mechanical return terminating 廊下2 cleanly at x = -183.76
  {
    id: 'eastCorridorEndCore',
    kind: 'eastCorridorEndCore',
    x0: -183.76,
    x1: -181.55,
    z0: -64.4,
    z1: -61.3,
    height: 5.4,
    front: 'west',
  },
  // Paid 120-seat SHARE LOUNGE interior behind x = -203.5 reception & snack L-counter boundary
  {
    id: 'shareLoungePaid',
    kind: 'shareLoungePaidZone',
    x0: -203.5,
    x1: -181.45,
    z0: -85.14,
    z1: -64.4,
    height: 5.4,
    front: 'west',
    ring: SHARE_LOUNGE_PAID_RING,
  },
] as const

// Register every fixture collider into inogate6fPlan
for (const f of inogate6fFixtures) {
  if (f.ring) {
    const rect = footprint(INOGATE_6F_Y, [...f.ring])
    rect.height = f.height
    inogate6fPlan.fixtures.push(rect)
  } else {
    at.block(INOGATE_6F_Y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
  }
}

// ----------------------------------------------------------------------------
// 3. Curated 6F Destination Pins (4 Pins — Complete Trilingual Copy, 0 CJK in en)
// ----------------------------------------------------------------------------

at.pin(
  INOGATE_6F_Y,
  -216.2,
  -68.4,
  'inogateSkyLobby',
  'view',
  'INOGATE 大阪 6F 空中大堂 · UMEKITA SCOPE',
  'INOGATE Osaka 6F Sky Lobby · UMEKITA SCOPE',
  'イノゲート大阪 6階 スカイロビー・UMEKITA SCOPE',
  '挑高木格栅顶的 6 层办公空中大堂。中央设有弧形白壳透明屏互动装置 UMEKITA SCOPE，北望梅北公园，南侧直通 1F/2F/6F 穿梭电梯与 JR 铁道观景窗。',
  'Double-height timber-slatted office sky lobby on 6F featuring the curved transparent-OLED UMEKITA SCOPE kiosk, Grand Green north views, the 1F/2F/6F shuttle lift hall, and south Train View windows.',
)

at.pin(
  INOGATE_6F_Y,
  -261.6,
  -65.4,
  'inogateTsutaya',
  'mall',
  'INOGATE 大阪 6F TSUTAYA BOOKSTORE・星巴克',
  'INOGATE Osaka 6F TSUTAYA BOOKSTORE & Starbucks',
  'TSUTAYA BOOKSTORE・スターバックス イノゲート大阪',
  '免票步入式书店与咖啡复合空间。黑色镜面天花下排布带暖光书架、橄榄绒沙发阅读角、北向全景窗吧台以及弧形木饰星巴克咖啡吧。',
  'Open walk-in Book and Cafe gallery beneath glossy dark ceiling panels, pairing backlit matte-black bookcases, olive-velvet sofa nooks, panoramic north reading seats, and a curved Starbucks coffee counter.',
)

at.pin(
  INOGATE_6F_Y,
  -205.4,
  -70.6,
  'inogateShareLounge',
  'mall',
  'INOGATE 大阪 6F SHARE LOUNGE',
  'INOGATE Osaka 6F SHARE LOUNGE',
  'SHARE LOUNGE イノゲート大阪',
  '位于 6 层东翼的 120 座付费共享办公酒廊入口，接待台与条纹暗木零食吧后方一览大理石沙发区、核桃木单人专注席及东端双景会议室。',
  'Reception forecourt for the 120-seat paid SHARE LOUNGE on the 6F east wing, looking past the ribbed-wood snack bar and check-in counter toward marble lounge sofas, walnut focus booths, and corner glass meeting rooms.',
)

at.pin(
  INOGATE_6F_Y,
  -291.2,
  -62.5,
  'inogateSkyGarden',
  'view',
  'INOGATE 大阪 6F 空中花园 Sky Garden',
  'INOGATE Osaka 6F Sky Garden',
  'イノゲート大阪 6階 スカイガーデン',
  '穿过风除室自动玻璃门抵达的 6 层西端半露天木纹露台（8:00–22:00 开放），配有镀锌钢花坛、暖光冬日乔木、白色悬挑长椅与俯瞰 JR 1–11 号线的列车观景吧台。',
  'Semi-outdoor west terrace deck accessed through the ribbed-stone glass vestibule (open 8:00-22:00), featuring galvanized steel planters with up-lit winter trees, cantilevered white benches, and a south Train View counter overlooking JR Tracks 1-11.',
)

// ----------------------------------------------------------------------------
// 4. Pedestrian Crowd Lanes (Strictly Clear of All Fixtures & Escalator Well)
// ----------------------------------------------------------------------------

at.lane(INOGATE_6F_Y, -285.5, -63.6, -242.5, -63.6, 8) // 廊下3: Sky Garden vestibule <-> TSUTAYA <-> Starbucks
at.lane(INOGATE_6F_Y, -284.0, -72.0, -255.0, -74.0, 5) // TSUTAYA north Grand Green window reading promenade
at.lane(INOGATE_6F_Y, -241.5, -70.4, -222.5, -70.4, 6) // Sky Lobby 1 west-to-center promenade (north of escalator)
at.lane(INOGATE_6F_Y, -222.5, -69.0, -205.5, -69.0, 6) // Sky Lobby 1 <-> UMEKITA SCOPE <-> SHARE LOUNGE forecourt
at.lane(INOGATE_6F_Y, -228.8, -62.5, -228.8, -54.2, 3) // South Train View bay between EV10-13 & EV3-6
at.lane(INOGATE_6F_Y, -205.5, -62.2, -185.5, -62.2, 4) // East 廊下2 to public Restroom & Smoking Room
at.lane(INOGATE_6F_Y, -290.8, -69.2, -290.8, -55.8, 4) // Sky Garden east deck promenade
at.lane(INOGATE_6F_Y, -300.8, -70.0, -300.8, -59.5, 3) // Sky Garden west deck promenade

// ----------------------------------------------------------------------------
// 5. Behind-Counter Staff & Scenic Walkable Meeting Points
// ----------------------------------------------------------------------------

export const inogate6fStaff: (Spawn & { role: 'food' | 'retail' })[] = [
  // Starbucks Baristas (strictly inside sbxCounter [-250.2, -243.4] x [-69.2, -65.2])
  { x: -248.0, y: INOGATE_6F_Y, z: -66.2, yaw: 0, role: 'food' },
  { x: -245.2, y: INOGATE_6F_Y, z: -68.0, yaw: pi, role: 'food' },
  // TSUTAYA Bookstore Checkout Clerk (strictly inside tsRegisterDesk [-254.4, -252.6] x [-70.2, -68.0])
  { x: -253.5, y: INOGATE_6F_Y, z: -69.1, yaw: -halfPi, role: 'retail' },
  // SHARE LOUNGE Reception & Snack Bar Staff (strictly inside shareLoungePaid x >= -203.5)
  { x: -201.9, y: INOGATE_6F_Y, z: -68.4, yaw: -halfPi, role: 'retail' },
  { x: -201.9, y: INOGATE_6F_Y, z: -75.6, yaw: -halfPi, role: 'retail' },
]

export const inogate6fMeetingPoints: Spawn[] = [
  { x: -216.2, y: INOGATE_6F_Y, z: -68.4, yaw: pi }, // Sky Lobby facing UMEKITA SCOPE
  { x: -222.6, y: INOGATE_6F_Y, z: -66.3, yaw: halfPi }, // ESCAホール east upper landing
  { x: -219.6, y: INOGATE_6F_Y, z: -67.2, yaw: pi }, // Shuttle EV3-6 archway north apron
  { x: -261.6, y: INOGATE_6F_Y, z: -65.4, yaw: -halfPi }, // TSUTAYA BOOKSTORE central gallery
  { x: -246.8, y: INOGATE_6F_Y, z: -63.8, yaw: pi }, // Starbucks counter south forecourt
  { x: -228.8, y: INOGATE_6F_Y, z: -55.0, yaw: 0 }, // South Train View overlook (Tracks 1-11)
  { x: -205.4, y: INOGATE_6F_Y, z: -70.6, yaw: halfPi }, // SHARE LOUNGE reception forecourt
  { x: -291.2, y: INOGATE_6F_Y, z: -62.5, yaw: -halfPi }, // 6F Sky Garden timber deck
]

// ----------------------------------------------------------------------------
// 6. Camera Ceiling Spec & Recommended 4K Survey Spots (for @u1-integrator)
// ----------------------------------------------------------------------------

export const inogate6fCameraCeilings: readonly Inogate6fCameraCeiling[] = [
  {
    id: 'inogate6fIndoorCeiling',
    y: INOGATE_6F_Y,
    clear: INOGATE_6F_CEIL_CLEAR,
    top: INOGATE_6F_CEIL_TOP,
    outline: inogate6fCeilingRing,
    ramps: [],
  },
] as const

export const inogate6fSurveySpots: readonly SurveySpot[] = [
  // 9 INOGATE 6F spots covering every functional zone & key sightline
  ['inogate-6f-sky-lobby-scope', -215.0, 22, -66.5, -217.5, -73.0, -0.04, 3.2],
  ['inogate-6f-esca-hall-view', -235.2, 22, -72.2, -217.5, -67.2, -0.01, 3.2],
  ['inogate-6f-shuttle-archway', -219.6, 22, -67.6, -219.6, -62.3, -0.02, 2.8],
  ['inogate-6f-starbucks-ev-corridor', -241.6, 22, -64.2, -249.0, -66.0, -0.02, 2.8],
  ['inogate-6f-tsutaya-bookstore', -252.2, 22, -64.6, -268.0, -70.0, -0.02, 3.2],
  ['inogate-6f-share-lounge-entry', -207.2, 22, -70.0, -192.0, -73.0, -0.02, 3.4],
  ['inogate-6f-east-corridor-wc', -202.8, 22, -62.2, -186.0, -62.2, 0.0, 3.2],
  ['inogate-6f-sky-garden-deck', -291.6, 22, -63.0, -299.5, -66.8, -0.04, 2.8],
  ['inogate-6f-sky-garden-trainview', -299.0, 22, -60.0, -295.0, -52.0, 0.06, 3.0],
  // 2 permanent 1F & 2F Office Shuttle EV portal spots for regression coverage
  ['inogate-1f-shuttle-ev', -219.6, 0, -69.2, -219.6, -63.6, -0.02, 3.2],
  ['inogate-2f-shuttle-ev', -215.2, 6, -66.2, -220.0, -63.6, -0.02, 3.0],
  // 2 BARCHICA03 3F BLUE YARD & 5F 立呑めがね堂 spots requested for Phase 1 coverage
  ['barchica-3f-blue-yard', -212.5, 12, -68.6, -193.2, -70.8, -0.02, 3.2],
  ['barchica-5f-meganedo', -222.8, 18, -72.8, -214.0, -69.2, 0.0, 3.0],
] as const

// Canonical aliases matching OSC layout conventions
export const inogate6fAreas: readonly Area[] = inogate6fPlan.areas
export const inogate6fObstacles: readonly Rect[] = inogate6fPlan.fixtures
export const inogate6fLanes: readonly Lane[] = inogate6fPlan.lanes
export const inogate6fPlaces: readonly Place[] = inogate6fPlan.pins
