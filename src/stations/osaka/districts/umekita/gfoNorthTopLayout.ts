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
  atriumEdge,
  GFO_ESCALATOR_WELLS,
  GFO_LEVELS,
  GFO_LIFT_SHAFTS,
  GFO_SLAB_METRICS,
  NORTH_9F_TERRACE_RING,
  NORTH_TOWER_B_RING,
  NORTH_UPPER_RING,
  northWing,
} from './gfoCoreLayout.ts'

// ============================================================================
// Phase 4A — Grand Front Osaka North 6F & 9F Pure-Node Spatial & Collision Contract
//   - 6F (y = 22.0, H = 4.0 m, ceilingY = 25.56):
//       UMEKITA FLOOR (ウメキタフロア) 2020-Renewal Night Dining & Shared Lounge:
//         1. Main Entrance Shared Lounge (dark exposed-service ceiling, brushed-
//            bronze backlit cornice, concentric LED halo rings, B&W diagonal
//            marble rug, round wood-slat shared bar)
//         2. Window Area (West — hanging black-steel plant trellises, matte-black
//            dome pendants, grey/white diagonal tiles, faceted white-stone window
//            bar overlooking Umeda Sky Building & Grand Green twilight skyline)
//         3. Rojiura (路地裏 Back-Alley — warm antique brick/stone inlay, stepped
//            warm-timber soffit, warm amber wire-cage lanterns, aged sage-grey
//            walls w/ backlit copper screens)
//         4. All 14 Verified Stalls + Landmarks: 近畿大学水産研究所 (3D sculpted
//            white ocean-wave plaster fascia), お好み焼 清十郎 (black ribbed wall
//            + brass title + spatula-fan crest), NORTH tRunk, 中華サワキチ,
//            地酒蔵大阪, MAMMA PARMA, muse umekita winebar & grill, MEAT LAB.8129,
//            産直市場 西国いちばんや, 日本酒バル さわら, La Cazuela -roja-,
//            楽韓堂, SUSHIBAR 華美, 一献三菜 + GRAVITY RESEARCH UMEDA &
//            コイズミ ライティングラボ大阪.
//       Paired 5F→6F Escalator in GFO_ESCALATOR_WELLS.northKnowledgePlazaWest.
//   - 7F–8F (y = 26.0..33.0): Visual-only illuminated Knowledge Salon & Office
//       atrium curtain walls strictly OUTSIDE atriumEdge (0 walkable floors).
//   - 9F (y = 33.0):
//       * Open-Sky 北館テラスガーデン (style: 'roofGarden', ZERO overhead roof!):
//           Raised glass-and-steel Knowledge Plaza skylight dome parapet around
//           atriumEdge, pale granite promenade, circular brushed-steel planter
//           rings w/ evergreen trees, white stone benches, warm bollard &
//           recessed uplights, dark glass twilight balustrade overlooking Umeda
//           Sky Building, The Westin Osaka, Grand Green North & Tower C.
//       * 9F East Glass Penthouse Vestibule enclosing grandFrontNorthLift
//           (12, -92) roofed cleanly at y = 37.8 with open north & south glazed
//           portals onto Terrace Garden & straight into Tower B 9F Sky Lobby.
//       * Tower B 9F Office Sky Lobby (inside NORTH_TOWER_B_RING, ceiling 37.8):
//           warm stone floor, reception desk, clinics directory, café/convenience
//           frontages & non-passable 10F+ office security turnstile gates.
//
// ZERO Three.js / core/art.ts imports — directly loadable under Node
// `--experimental-strip-types`. Baseline date: 2026-12-15 18:18 JST twilight.
// ============================================================================

export type GfoNorthTopFloorNum = 6 | 9
export type GfoNorthTopFloorY = 22 | 33
export type GfoFaceDir = '+u' | '-u' | '+v' | '-v'

export type GfoBoxUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GfoNorthTopEscalatorSpec = {
  readonly id: 'esc5to6'
  readonly bank: 'west'
  readonly fromFloor: 5
  readonly toFloor: 6
  readonly fromY: 18
  readonly toY: 22
  readonly rise: 4
  readonly from: readonly [u: number, v: number]
  readonly to: readonly [u: number, v: number]
  readonly w: number
  readonly well: GfoBoxUV
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export type GfoNorthTopShopStyle =
  | 'northTrunk'
  | 'sawakichi'
  | 'jizakegura'
  | 'mammaParma'
  | 'museUmekita'
  | 'meatLab'
  | 'saigoku'
  | 'sawara'
  | 'laCazuela'
  | 'rakkando'
  | 'hanabi'
  | 'ikkonsansai'
  | 'gravityResearch'
  | 'koizumiLighting'
  | 'sakurajujiClinic'
  | 'restroom'
  | 'towerCCore'
  | 'towerBClinic'
  | 'towerBCafe'
  | 'towerBConvenience'

export type GfoNorthTopShopSpec = {
  readonly id: string
  readonly floor: GfoNorthTopFloorNum
  readonly y: GfoNorthTopFloorY
  readonly name: string
  readonly sub: string
  readonly style: GfoNorthTopShopStyle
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

export type GfoNorthTopFixtureKind =
  | 'kindaiWall'
  | 'kindaiCounter'
  | 'kindaiTable'
  | 'seijuroWall'
  | 'seijuroCounter'
  | 'seijuroTable'
  | 'umekitaRoundBar'
  | 'umekitaLoungeTable'
  | 'umekitaGuideBoard'
  | 'windowFacetedBar'
  | 'windowDiningTable'
  | 'windowSofa'
  | 'rojiuraTable'
  | 'towerBOfficeCore'
  | 'towerBGateBank'
  | 'towerBReception'
  | 'towerBDirectoryKiosk'
  | 'towerBLoungePod'
  | 'terracePlanterRing'
  | 'terraceBerm'
  | 'terraceWhiteBench'
  | 'terraceTimberDeck'
  | 'vestibuleBench'

export type GfoNorthTopFixtureSpec = {
  readonly id: string
  readonly floor: GfoNorthTopFloorNum
  readonly y: GfoNorthTopFloorY
  readonly kind: GfoNorthTopFixtureKind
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

export type GfoNorthTopStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type GfoNorthTopCameraCeiling = {
  readonly id: string
  readonly y: GfoNorthTopFloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

export type GfoNorthDoorPortalSpec = {
  readonly id:
    | 'towerBNorthEastPortal'
    | 'towerBNorthWestPortal'
    | 'towerBWestPortal'
    | 'vestibuleSouthPortal'
    | 'vestibuleNorthPortal'
  readonly edgeAxis: 'v' | 'u'
  readonly center: readonly [u: number, v: number]
  readonly width: number
  readonly bridgeBox?: GfoBoxUV
  readonly labelJp: string
  readonly labelEn: string
}

// ----------------------------------------------------------------------------
// 1. Canonical Floor Elevations, Ceiling Metrics & Local <-> World Helpers
// ----------------------------------------------------------------------------

export const GFO_NORTH_6F_Y: GfoNorthTopFloorY = GFO_LEVELS['6F'] // 22
export const GFO_NORTH_9F_Y: GfoNorthTopFloorY = GFO_LEVELS['9F'] // 33

export const GFO_NORTH_6F_CEILING = {
  y: GFO_NORTH_6F_Y,
  ceilingY: GFO_SLAB_METRICS['6F'].ceilingY!, // 25.56
  ceilingTopY: 25.62, // <= slabBottomY 25.64
  shopH: 3.48,
  cameraClear: GFO_SLAB_METRICS['6F'].cameraClear!, // 3.32
  cameraTop: 26.0,
} as const

export const GFO_NORTH_9F_INDOOR_CEILING_Y = 37.8 as const
export const GFO_NORTH_9F_INDOOR_CAMERA_CLEAR = 4.45 as const
export const GFO_NORTH_9F_INDOOR_CAMERA_TOP = 38.2 as const

// Signal for Phase 4 integrator -> grandFront.ts: lift opaque towerB office panes
// cleanly above 9F Tower B Office Sky Lobby ceiling (y >= 37.85) so 9F glazing stays 100% clear!
export const gfoNorth9fTowerBCollarMinY = 37.85 as const

// Exact northEdge indices forming the 6F UMEKITA FLOOR West Window Area panoramic glass
// overlooking Umeda Sky Building & Grand Green Osaka (u = -49, v in [-88, +4]):
// integrator omits opaque grandFront.ts panes at y in [22, 26] on these edges!
export const gfoNorth6fWindowEdges = {
  y0: 22,
  y1: 26,
  edgeIndices: [13, 14, 15] as const,
} as const

export function northToWorld(u: number, v: number): Point {
  return localPoint(northWing.x, northWing.z, northWing.yaw, u, v)
}

export function ringToWorld(ring: readonly Point[]): Point[] {
  return ring.map(([u, v]) => northToWorld(u, v))
}

export function boxToRingUV(b: GfoBoxUV, pad = 0): Point[] {
  return [
    [b.u0 - pad, b.v0 - pad],
    [b.u1 + pad, b.v0 - pad],
    [b.u1 + pad, b.v1 + pad],
    [b.u0 - pad, b.v1 + pad],
  ]
}

// Four iconic Knowledge Plaza full-height drum columns (rendered in grandFront.ts y = 0..34.8;
// registered here for 6F collision so visitors never walk through them on 6F!).
export const GFO_NORTH_DRUM_COLUMNS_UV: readonly (readonly [u: number, v: number])[] = [
  [-26, -108],
  [-23, -80],
  [8, -78],
  [8, -104],
] as const

// Protected lift shaft envelopes on North 6F & 9F (single source from gfoCoreLayout.ts).
export const GFO_NORTH_6F_LIFT_SHAFTS = [
  GFO_LIFT_SHAFTS.grandFrontNorthLift,
  GFO_LIFT_SHAFTS.gfoNorthWestLift,
  GFO_LIFT_SHAFTS.interContinentalLift,
] as const

export const GFO_NORTH_9F_LIFT_SHAFTS = [GFO_LIFT_SHAFTS.grandFrontNorthLift] as const

// ----------------------------------------------------------------------------
// 2. Paired 5F -> 6F Escalator in GFO_ESCALATOR_WELLS.northKnowledgePlazaWest
//    Well envelope: u in [-42.5, -36.5], v in [-104.0, -88.0].
//    Flight: u = -39.5, v: -100.0 -> -90.5 (paired w = 1.72 -> u in [-41.22, -37.78]).
// ----------------------------------------------------------------------------

const ESC_W = 1.72

export const GFO_NORTH_TOP_ESCALATOR: GfoNorthTopEscalatorSpec = {
  id: 'esc5to6',
  bank: 'west',
  fromFloor: 5,
  toFloor: 6,
  fromY: 18,
  toY: 22,
  rise: 4,
  from: [-39.5, -100.0],
  to: [-39.5, -90.5],
  w: ESC_W,
  well: {
    u0: -39.5 - ESC_W,
    u1: -39.5 + ESC_W,
    v0: -100.0,
    v1: -90.5,
  },
  upJp: '6F ウメキタフロア・近畿大学水産研究所・お好み焼 清十郎',
  upEn: '6F UMEKITA FLOOR · Kindai Fisheries · Okonomiyaki Seijuro',
  downJp: '5F HDC大阪・好日山荘・島村楽器 クラシック',
  downEn: '5F HDC Osaka · Kojitusanso · Shimamura Music',
} as const

// Exported for Phase 4 integrator -> gfoNorthMidArt.ts (cleanly punches 5F ceiling over 5F->6F flight!)
export const gfoNorth5fSoffitCuts: readonly Point[][] = [boxToRingUV(GFO_NORTH_TOP_ESCALATOR.well, 0.16)]

// Verify compile-time alignment with gfoCoreLayout.ts well bounds
void GFO_ESCALATOR_WELLS.northKnowledgePlazaWest

// ----------------------------------------------------------------------------
// 3. Clean Floor Slab Decomposition Around atriumEdge (6F & 9F)
// ----------------------------------------------------------------------------

const NORTH_6F_SLAB_SOUTH: Point[] = [
  [-49, 4],
  [30, 4],
  [30, -78],
  [-49, -78],
]

const NORTH_6F_SLAB_NORTH: Point[] = [
  [-49, -112],
  [29, -112],
  [28, -113],
  [28, -182],
  [-32, -182],
  [-32, -188],
  [-49, -188],
]

const NORTH_6F_SLAB_MID_WEST: Point[] = [
  [-49, -77.98],
  [-17, -77.98],
  [-17, -78],
  [-23, -84],
  [-23, -112.02],
  [-49, -112.02],
]

const NORTH_6F_SLAB_MID_EAST: Point[] = [
  [5, -77.98],
  [30, -77.98],
  [30, -111],
  [28.98, -112.02],
  [5, -112.02],
  [5, -112],
  [7, -110],
  [7, -80],
  [5, -78],
]

export const GFO_NORTH_6F_SLABS_UV: readonly Point[][] = [
  NORTH_6F_SLAB_SOUTH,
  NORTH_6F_SLAB_NORTH,
  NORTH_6F_SLAB_MID_WEST,
  NORTH_6F_SLAB_MID_EAST,
]

// 9F East Glass Penthouse Vestibule enclosing grandFrontNorthLift (12, -92)
// West glass wall at u = 7.45 looks straight into Knowledge Plaza skylight dome (u = 7.0)!
export const GFO_NORTH_9F_VESTIBULE_BOX: GfoBoxUV = {
  u0: 7.45,
  u1: 19.5,
  v0: -99.5,
  v1: -78.5,
}

export const GFO_NORTH_9F_VESTIBULE_RING_UV: readonly Point[] = boxToRingUV(GFO_NORTH_9F_VESTIBULE_BOX)

// 9F Open-Sky Terrace Garden slabs strictly decomposed around atriumEdge (skylight dome unwalkable!)
const NORTH_9F_SLAB_SOUTH_COURTYARD: Point[] = [
  [-48.4, 3.0],
  [-32.1, 3.0],
  [-31.8, -64.1],
  [29.2, -64.1],
  [29.2, -78.0],
  [-48.4, -78.0],
]

const NORTH_9F_SLAB_WEST_PROMENADE: Point[] = [
  [-48.4, -77.98],
  [-17.0, -77.98],
  [-17.0, -78.0],
  [-23.0, -84.0],
  [-23.0, -112.02],
  [-48.4, -112.02],
]

const NORTH_9F_SLAB_NORTH_PROMENADE: Point[] = [
  [-48.4, -112.0],
  [28.3, -112.0],
  [27.4, -113.0],
  [27.4, -124.1],
  [-15.9, -124.1],
  [-15.6, -180.5],
  [-31.5, -180.5],
  [-31.5, -186.8],
  [-48.4, -186.8],
]

// East skylight side slab (contains the enclosed East Glass Penthouse Vestibule & east terrace rim)
const NORTH_9F_SLAB_EAST_SIDE: Point[] = [
  [5.0, -77.98],
  [29.2, -77.98],
  [29.2, -111.0],
  [28.3, -112.02],
  [5.0, -112.02],
  [5.0, -112.0],
  [7.0, -110.0],
  [7.0, -80.0],
  [5.0, -78.0],
]

// Purely outdoor open-sky east-north / east-rim strip excluding the roofed penthouse vestibule
const NORTH_9F_OUTDOOR_EAST_NORTH: Point[] = [
  [5.0, -99.5],
  [29.2, -99.5],
  [29.2, -111.0],
  [28.3, -112.02],
  [5.0, -112.02],
  [5.0, -112.0],
  [7.0, -110.0],
  [7.0, -99.5],
]

const NORTH_9F_OUTDOOR_EAST_RIM: Point[] = [
  [19.5, -77.98],
  [29.2, -77.98],
  [29.2, -99.52],
  [19.5, -99.52],
]

export const GFO_NORTH_9F_SLABS_UV: readonly Point[][] = [
  NORTH_9F_SLAB_SOUTH_COURTYARD,
  NORTH_9F_SLAB_WEST_PROMENADE,
  NORTH_9F_SLAB_NORTH_PROMENADE,
  NORTH_9F_SLAB_EAST_SIDE,
]

// 9F Doorway Portals bridging Tower B Sky Lobby <-> Terrace Garden and Vestibule <-> Terrace Garden
export const GFO_NORTH_9F_TOWER_B_PORTALS: readonly GfoNorthDoorPortalSpec[] = [
  {
    id: 'towerBNorthEastPortal',
    edgeAxis: 'v',
    center: [12.0, -63.8],
    width: 8.0,
    bridgeBox: { u0: 8.0, u1: 16.0, v0: -65.2, v1: -62.2 },
    labelJp: '北館テラスガーデン・北館エレベーター',
    labelEn: 'North Terrace Garden & North Lift',
  },
  {
    id: 'towerBNorthWestPortal',
    edgeAxis: 'v',
    center: [-16.0, -63.8],
    width: 7.5,
    bridgeBox: { u0: -19.75, u1: -12.25, v0: -65.2, v1: -62.2 },
    labelJp: '北館テラスガーデン（スカイライト広場）',
    labelEn: 'North Terrace Garden (Skylight Court)',
  },
  {
    id: 'towerBWestPortal',
    edgeAxis: 'u',
    center: [-31.5, -34.0],
    width: 7.2,
    bridgeBox: { u0: -33.0, u1: -30.0, v0: -37.6, v1: -30.4 },
    labelJp: '西テラス展望プロムナード（梅田スカイビル方面）',
    labelEn: 'West Terrace Promenade (Umeda Sky Bldg View)',
  },
] as const

export const GFO_NORTH_9F_VESTIBULE_PORTALS: readonly GfoNorthDoorPortalSpec[] = [
  {
    id: 'vestibuleSouthPortal',
    edgeAxis: 'v',
    center: [12.5, -78.5],
    width: 7.6,
    labelJp: '南テラス・タワーB スカイロビー',
    labelEn: 'South Terrace & Tower B Sky Lobby',
  },
  {
    id: 'vestibuleNorthPortal',
    edgeAxis: 'v',
    center: [12.5, -99.5],
    width: 7.6,
    labelJp: '北館テラスガーデン・西展望プロムナード',
    labelEn: 'North Terrace Garden & West Promenade',
  },
] as const

// Classify NORTH_9F_TERRACE_RING edges into Outer Open-Sky Balustrade Rim vs Tower C Solid Base Wall
// (Edges 1 & 2 face Tower B and are built by Tower B's glazed curtain wall with open terrace portals!)
export const GFO_NORTH_9F_TERRACE_OUTER_EDGES: readonly (readonly [Point, Point])[] = (() => {
  const out: [Point, Point][] = []
  const n = NORTH_9F_TERRACE_RING.length
  for (let i = 0; i < n; i++) {
    if (i === 1 || i === 2 || i === 6 || i === 7) continue
    out.push([NORTH_9F_TERRACE_RING[i], NORTH_9F_TERRACE_RING[(i + 1) % n]])
  }
  return out
})()

export const GFO_NORTH_9F_TOWER_C_WALL_EDGES: readonly (readonly [Point, Point])[] = [
  [NORTH_9F_TERRACE_RING[6], NORTH_9F_TERRACE_RING[7]],
  [NORTH_9F_TERRACE_RING[7], NORTH_9F_TERRACE_RING[8]],
] as const

// ----------------------------------------------------------------------------
// 4. Key 6F UMEKITA FLOOR Feature Zone Envelopes
// ----------------------------------------------------------------------------

// Hero Open-Front Walk-In Flagships
export const GFO_NORTH_6F_KINDAI_BOUNDS: GfoBoxUV = { u0: -24.5, u1: -3.5, v0: -70.5, v1: -56.0 }
export const GFO_NORTH_6F_SEIJURO_BOUNDS: GfoBoxUV = { u0: 12.0, u1: 28.0, v0: -25.0, v1: -10.5 }

// 2020-Renewal Signature Zones
export const GFO_NORTH_6F_MAIN_LOUNGE_BOUNDS: GfoBoxUV = { u0: -21.0, u1: 2.5, v0: -49.5, v1: -30.5 }
export const GFO_NORTH_6F_WINDOW_AREA_BOUNDS: GfoBoxUV = { u0: -47.8, u1: -31.8, v0: -64.0, v1: -7.5 }
export const GFO_NORTH_6F_ROJIURA_BOUNDS: GfoBoxUV = { u0: -22.5, u1: 6.5, v0: -19.2, v1: -6.4 }

// Central Round Wood-Slat Shared Bar inside Main Entrance Lounge
export const GFO_NORTH_6F_ROUND_BAR = { u: -9.5, v: -40.0, radius: 2.45 } as const

// ----------------------------------------------------------------------------
// 5. Verified 2026-12-15 Tenant Roster: Remaining 12 UMEKITA FLOOR Stalls
//    (+ Walk-In 近畿大学水産研究所 & お好み焼 清十郎 = ALL 14 Stalls!)
//    + GRAVITY RESEARCH UMEDA + コイズミ ライティングラボ大阪 + Tower B 9F
// ----------------------------------------------------------------------------

export const GFO_NORTH_TOP_SHOPS: readonly GfoNorthTopShopSpec[] = [
  // ================ 6F UMEKITA FLOOR — South Perimeter Row (5 Stalls) ================
  {
    id: 'gn6_north_trunk',
    floor: 6,
    y: 22,
    name: 'NORTH tRunk',
    sub: 'CRAFT BEER · NEW YORK BISTRO & BURGERS',
    style: 'northTrunk',
    u0: -45.5,
    u1: -32.0,
    v0: -5.8,
    v1: 2.6,
    height: 3.48,
    front: '-v',
    fasciaBg: '#23201d',
    fasciaFg: '#f8f2e4',
    accent: '#d89b48',
  },
  {
    id: 'gn6_sawakichi',
    floor: 6,
    y: 22,
    name: '中華サワキチ',
    sub: 'CHUKA SAWAKICHI · SICHUAN MOTSU & MAPO',
    style: 'sawakichi',
    u0: -30.0,
    u1: -18.5,
    v0: -5.8,
    v1: 2.6,
    height: 3.48,
    front: '-v',
    fasciaBg: '#6e1f1c',
    fasciaFg: '#fdf4e4',
    accent: '#e2a648',
  },
  {
    id: 'gn6_jizakegura',
    floor: 6,
    y: 22,
    name: '地酒蔵大阪',
    sub: 'JIZAKEGURA OSAKA · CRAFT SAKE & ODEN BAR',
    style: 'jizakegura',
    u0: -17.5,
    u1: -6.0,
    v0: -5.8,
    v1: 2.6,
    height: 3.48,
    front: '-v',
    fasciaBg: '#2b241d',
    fasciaFg: '#f7f0e2',
    accent: '#c89b5a',
  },
  {
    id: 'gn6_mamma_parma',
    floor: 6,
    y: 22,
    name: 'MAMMA PARMA',
    sub: 'PROSCIUTTO DI PARMA & ITALIAN WINE BAR',
    style: 'mammaParma',
    u0: -5.0,
    u1: 6.5,
    v0: -5.8,
    v1: 2.6,
    height: 3.48,
    front: '-v',
    fasciaBg: '#5e2820',
    fasciaFg: '#fcf5e6',
    accent: '#d4a652',
  },
  {
    id: 'gn6_muse_umekita',
    floor: 6,
    y: 22,
    name: 'muse umekita winebar & grill',
    sub: 'TWILIGHT WINE BAR & CHARCOAL GRILL',
    style: 'museUmekita',
    u0: 7.5,
    u1: 27.5,
    v0: -5.8,
    v1: 2.6,
    height: 3.48,
    front: '-v',
    secondaryFront: '-u',
    fasciaBg: '#1e1f24',
    fasciaFg: '#f4ece0',
    accent: '#c8a062',
  },

  // ================ 6F UMEKITA FLOOR — East Row (3 Stalls + Walk-In 清十郎) ================
  {
    id: 'gn6_meat_lab',
    floor: 6,
    y: 22,
    name: 'MEAT LAB.8129',
    sub: 'DRY-AGED STEAK & CRAFT BUTCHER GRILL',
    style: 'meatLab',
    u0: 12.0,
    u1: 28.0,
    v0: -41.5,
    v1: -26.5,
    height: 3.48,
    front: '-u',
    fasciaBg: '#221e1c',
    fasciaFg: '#fff5e4',
    accent: '#c8482c',
  },
  {
    id: 'gn6_saigoku',
    floor: 6,
    y: 22,
    name: '産直市場 西国いちばんや',
    sub: 'SAIGOKU ICHIBANYA · FARM & SEAFOOD ROBATA',
    style: 'saigoku',
    u0: 12.0,
    u1: 28.0,
    v0: -56.0,
    v1: -43.0,
    height: 3.48,
    front: '-u',
    fasciaBg: '#29303b',
    fasciaFg: '#faf3e4',
    accent: '#d6a45c',
  },
  {
    id: 'gn6_sawara',
    floor: 6,
    y: 22,
    name: '日本酒バル さわら',
    sub: 'SAKE BAR SAWARA · SEASONAL SASHIMI & SAKE',
    style: 'sawara',
    u0: 12.0,
    u1: 28.0,
    v0: -71.5,
    v1: -57.5,
    height: 3.48,
    front: '-u',
    fasciaBg: '#2d261f',
    fasciaFg: '#f8f2e4',
    accent: '#c49658',
  },

  // ================ 6F UMEKITA FLOOR — Mid-West Window Spine (2 Stalls) ================
  {
    id: 'gn6_la_cazuela',
    floor: 6,
    y: 22,
    name: 'La Cazuela -roja-',
    sub: 'SPANISH TAPAS · PAELLA & SANGRIA BAR',
    style: 'laCazuela',
    u0: -31.0,
    u1: -24.5,
    v0: -46.5,
    v1: -35.5,
    height: 3.48,
    front: '-u',
    secondaryFront: '+u',
    fasciaBg: '#7a261d',
    fasciaFg: '#fdf6e8',
    accent: '#e4b054',
  },
  {
    id: 'gn6_rakkando',
    floor: 6,
    y: 22,
    name: '楽韓堂',
    sub: 'RAKKANDO · KOREAN GRILL & SAMGYEOPSAL',
    style: 'rakkando',
    u0: -31.0,
    u1: -24.5,
    v0: -34.5,
    v1: -24.5,
    height: 3.48,
    front: '-u',
    secondaryFront: '+u',
    fasciaBg: '#262320',
    fasciaFg: '#f8efe0',
    accent: '#d85c38',
  },

  // ================ 6F UMEKITA FLOOR — Rojiura North Pavilion (2 Stalls) ================
  // Faces +v directly onto the brick Rojiura Back-Alley (aged sage-grey walls + backlit copper screens!)
  {
    id: 'gn6_hanabi',
    floor: 6,
    y: 22,
    name: 'SUSHIBAR 華美',
    sub: 'SUSHIBAR HANABI · MODERN EDOMAE & WINE',
    style: 'hanabi',
    u0: -18.5,
    u1: -8.5,
    v0: -25.5,
    v1: -19.5,
    height: 3.48,
    front: '+v',
    secondaryFront: '-v',
    fasciaBg: '#232624',
    fasciaFg: '#f7f1e4',
    accent: '#c89e5a',
  },
  {
    id: 'gn6_ikkonsansai',
    floor: 6,
    y: 22,
    name: '一献三菜',
    sub: 'IKKON SANSAI · WASHOKU & CRAFT SAKE PAIRING',
    style: 'ikkonsansai',
    u0: -7.5,
    u1: 3.0,
    v0: -25.5,
    v1: -19.5,
    height: 3.48,
    front: '+v',
    secondaryFront: '-v',
    fasciaBg: '#2a2621',
    fasciaFg: '#f7f0e2',
    accent: '#b88e52',
  },

  // ================ 6F Knowledge Plaza Neighbor Landmarks ================
  // East of Knowledge Plaza (4.17 m clear east of grandFrontNorthLift shaft u1 = 13.33!)
  {
    id: 'gn6_gravity_research',
    floor: 6,
    y: 22,
    name: 'GRAVITY RESEARCH UMEDA',
    sub: 'INDOOR BOULDERING & CLIMBING GYM · NORTH 6F',
    style: 'gravityResearch',
    u0: 17.5,
    u1: 28.0,
    v0: -111.0,
    v1: -82.0,
    height: 3.48,
    front: '-u',
    fasciaBg: '#1c2026',
    fasciaFg: '#ffffff',
    accent: '#e65228',
  },
  // West-North of Knowledge Plaza (14 m clear north of 5F->6F escalator!)
  {
    id: 'gn6_koizumi_lighting',
    floor: 6,
    y: 22,
    name: 'コイズミ ライティングラボ大阪',
    sub: 'KOIZUMI LIGHTING LAB OSAKA · ARCHITECTURAL LIGHT',
    style: 'koizumiLighting',
    u0: -46.8,
    u1: -32.0,
    v0: -134.0,
    v1: -114.0,
    height: 3.48,
    front: '+u',
    secondaryFront: '+v',
    fasciaBg: '#1a1c20',
    fasciaFg: '#f8f6f0',
    accent: '#f0c46c',
  },
  // North 6F Sakurajuji Clinic & Restrooms & Tower C BOH Core (enclosing interContinentalLift (-6,-160)!)
  {
    id: 'gn6_sakurajuji_clinic',
    floor: 6,
    y: 22,
    name: '桜十字グランフロント大阪クリニック',
    sub: 'SAKURAJUJI MEDICAL CLINIC · NORTH 6F',
    style: 'sakurajujiClinic',
    u0: -12.0,
    u1: 26.2,
    v0: -136.0,
    v1: -120.0,
    height: 3.48,
    front: '+v',
    fasciaBg: '#ebe6dc',
    fasciaFg: '#28323a',
    accent: '#4a8e8a',
  },
  {
    id: 'gn6_restroom',
    floor: 6,
    y: 22,
    name: '化粧室 · パウダールーム',
    sub: 'RESTROOMS · POWDER ROOM · NORTH 6F',
    style: 'restroom',
    u0: -46.8,
    u1: -32.0,
    v0: -158.0,
    v1: -142.0,
    height: 3.48,
    front: '+u',
    fasciaBg: '#2c2a28',
    fasciaFg: '#f5efe4',
    accent: '#c2a67c',
  },
  // Solid Tower C BOH Core enclosing interContinentalLift (-6, -160) — NO 6F hotel shuttle doors!
  {
    id: 'gn6_tower_c_core',
    floor: 6,
    y: 22,
    name: 'TOWER C · KNOWLEDGE CAPITAL',
    sub: 'OFFICE & HOTEL EXPRESS CORE (NO 6F ACCESS)',
    style: 'towerCCore',
    u0: -12.0,
    u1: 26.2,
    v0: -179.5,
    v1: -142.0,
    height: 3.48,
    front: '-u',
    fasciaBg: '#26282c',
    fasciaFg: '#dcd8ce',
    accent: '#8c7e6a',
  },

  // ================ 9F Tower B Office Sky Lobby South Amenities (y = 33, H = 4.50 m) ================
  {
    id: 'gn9_tower_b_clinic',
    floor: 9,
    y: 33,
    name: 'グランフロント大阪 タワーB クリニック',
    sub: 'TOWER B 9F MEDICAL & DENTAL CLINIC SUITE',
    style: 'towerBClinic',
    u0: -29.8,
    u1: -4.5,
    v0: -12.8,
    v1: -4.2,
    height: 4.5,
    front: '-v',
    fasciaBg: '#ebe6dc',
    fasciaFg: '#263038',
    accent: '#3e848e',
  },
  {
    id: 'gn9_tower_b_cafe',
    floor: 9,
    y: 33,
    name: 'タリーズコーヒー タワーB 9F',
    sub: 'SKY LOBBY SPECIALTY COFFEE & LOUNGE',
    style: 'towerBCafe',
    u0: 2.5,
    u1: 14.5,
    v0: -12.8,
    v1: -4.2,
    height: 4.5,
    front: '-v',
    fasciaBg: '#2e241d',
    fasciaFg: '#faf3e6',
    accent: '#2c7246',
  },
  {
    id: 'gn9_tower_b_conv',
    floor: 9,
    y: 33,
    name: 'セブン-イレブン タワーB 9F',
    sub: 'CONVENIENCE STORE · TOWER B SKY LOBBY 9F',
    style: 'towerBConvenience',
    u0: 15.5,
    u1: 26.2,
    v0: -12.8,
    v1: -4.2,
    height: 4.5,
    front: '-v',
    fasciaBg: '#242220',
    fasciaFg: '#faf8f2',
    accent: '#e87822',
  },
] as const

// ----------------------------------------------------------------------------
// 6. Hero Walk-In Interior & Open-Sky Rooftop Garden Fixtures (6F & 9F)
// ----------------------------------------------------------------------------

export const GFO_NORTH_TOP_FIXTURES: readonly GfoNorthTopFixtureSpec[] = [
  // ---- 6F HERO 1: Open Walk-In 近畿大学水産研究所 (u in [-24.5, -3.5], v in [-70.5, -56.0]) ----
  { id: 'gn6_kindai_wall_w', floor: 6, y: 22, kind: 'kindaiWall', u: -24.2, v: -63.25, w: 0.55, d: 14.2, yaw: 0, height: 3.48 },
  { id: 'gn6_kindai_wall_e', floor: 6, y: 22, kind: 'kindaiWall', u: -3.8, v: -63.25, w: 0.55, d: 14.2, yaw: 0, height: 3.48 },
  // Open warm-timber Kindai seafood bar & kitchen island (recessed chefs strictly inside!)
  { id: 'gn6_kindai_counter', floor: 6, y: 22, kind: 'kindaiCounter', u: -14.0, v: -64.0, w: 11.4, d: 3.6, yaw: 0, height: 1.08, label: '近畿大学水産研究所' },
  // Grounded timber seafood tasting tables along south open mouth
  { id: 'gn6_kindai_tbl_w', floor: 6, y: 22, kind: 'kindaiTable', u: -18.5, v: -59.0, w: 2.2, d: 1.1, yaw: 0, height: 0.76 },
  { id: 'gn6_kindai_tbl_e', floor: 6, y: 22, kind: 'kindaiTable', u: -9.5, v: -59.0, w: 2.2, d: 1.1, yaw: 0, height: 0.76 },

  // ---- 6F HERO 2: Open Walk-In お好み焼 清十郎 (u in [12.0, 28.0], v in [-25.0, -10.5]) ----
  { id: 'gn6_seijuro_wall_e', floor: 6, y: 22, kind: 'seijuroWall', u: 27.7, v: -17.75, w: 0.55, d: 14.4, yaw: 0, height: 3.48 },
  { id: 'gn6_seijuro_wall_n', floor: 6, y: 22, kind: 'seijuroWall', u: 20.0, v: -24.75, w: 15.8, d: 0.5, yaw: 0, height: 3.48 },
  { id: 'gn6_seijuro_wall_s', floor: 6, y: 22, kind: 'seijuroWall', u: 20.0, v: -10.75, w: 15.8, d: 0.5, yaw: 0, height: 3.48 },
  // Front teppan order & grill counter (staff strictly inside!)
  { id: 'gn6_seijuro_counter', floor: 6, y: 22, kind: 'seijuroCounter', u: 22.8, v: -17.75, w: 4.0, d: 8.8, yaw: 0, height: 1.06, label: 'お好み焼 清十郎' },
  // Open teppanyaki dining tables inside Seijuro
  { id: 'gn6_seijuro_tbl_n', floor: 6, y: 22, kind: 'seijuroTable', u: 16.5, v: -20.8, w: 2.2, d: 1.3, yaw: 0, height: 0.76 },
  { id: 'gn6_seijuro_tbl_s', floor: 6, y: 22, kind: 'seijuroTable', u: 16.5, v: -14.7, w: 2.2, d: 1.3, yaw: 0, height: 0.76 },

  // ---- 6F ZONE 1: Main Entrance Shared Lounge (B&W Diagonal Marble Rug + Round Wood-Slat Bar!) ----
  {
    id: 'gn6_round_bar',
    floor: 6,
    y: 22,
    kind: 'umekitaRoundBar',
    u: GFO_NORTH_6F_ROUND_BAR.u,
    v: GFO_NORTH_6F_ROUND_BAR.v,
    w: GFO_NORTH_6F_ROUND_BAR.radius * 2,
    d: GFO_NORTH_6F_ROUND_BAR.radius * 2,
    yaw: 0,
    height: 1.08,
    label: 'UMEKITA FLOOR BAR',
  },
  // 4 shared high-top cocktail tables surrounding the round bar (generous >= 3.2 m aisles!)
  { id: 'gn6_lounge_tbl_nw', floor: 6, y: 22, kind: 'umekitaLoungeTable', u: -15.6, v: -45.2, w: 2.1, d: 2.1, yaw: 0, height: 0.92, variant: 0 },
  { id: 'gn6_lounge_tbl_ne', floor: 6, y: 22, kind: 'umekitaLoungeTable', u: -3.4, v: -45.2, w: 2.1, d: 2.1, yaw: 0, height: 0.92, variant: 1 },
  { id: 'gn6_lounge_tbl_sw', floor: 6, y: 22, kind: 'umekitaLoungeTable', u: -15.6, v: -34.8, w: 2.1, d: 2.1, yaw: 0, height: 0.92, variant: 1 },
  { id: 'gn6_lounge_tbl_se', floor: 6, y: 22, kind: 'umekitaLoungeTable', u: -3.4, v: -34.8, w: 2.1, d: 2.1, yaw: 0, height: 0.92, variant: 0 },
  // Illuminated UMEKITA FLOOR 14-Stall Square Directory Board at east entry threshold
  { id: 'gn6_umekita_guide', floor: 6, y: 22, kind: 'umekitaGuideBoard', u: 7.2, v: -52.5, w: 1.0, d: 2.6, yaw: 0, height: 2.25, label: 'UMEKITA FLOOR' },

  // ---- 6F ZONE 2: Window Area (West — Faceted White-Stone Bar + Plant Trellis Twilight Tables!) ----
  // Iconic faceted white-stone window bar tucked along La Cazuela / Rakkando west front (recessed bartender inside!)
  { id: 'gn6_window_bar', floor: 6, y: 22, kind: 'windowFacetedBar', u: -33.2, v: -36.0, w: 3.4, d: 11.4, yaw: 0, height: 1.08, label: 'WINDOW BAR' },
  // Twilight viewing tables facing west glass (-u) toward Umeda Sky Building & Grand Green Osaka
  { id: 'gn6_window_tbl_1', floor: 6, y: 22, kind: 'windowDiningTable', u: -44.2, v: -54.0, w: 2.2, d: 1.5, yaw: 0, height: 0.76 },
  { id: 'gn6_window_tbl_2', floor: 6, y: 22, kind: 'windowDiningTable', u: -44.2, v: -43.0, w: 2.2, d: 1.5, yaw: 0, height: 0.76 },
  { id: 'gn6_window_tbl_3', floor: 6, y: 22, kind: 'windowDiningTable', u: -44.2, v: -31.0, w: 2.2, d: 1.5, yaw: 0, height: 0.76 },
  { id: 'gn6_window_sofa_s', floor: 6, y: 22, kind: 'windowSofa', u: -44.2, v: -18.5, w: 2.4, d: 4.6, yaw: 0, height: 0.82 },

  // ---- 6F ZONE 3: Rojiura (路地裏 Back-Alley Shared Izakaya Tables hugging sage-grey north wall!) ----
  { id: 'gn6_rojiura_tbl_1', floor: 6, y: 22, kind: 'rojiuraTable', u: -15.0, v: -17.6, w: 3.6, d: 1.8, yaw: 0, height: 0.76 },
  { id: 'gn6_rojiura_tbl_2', floor: 6, y: 22, kind: 'rojiuraTable', u: -8.0, v: -17.6, w: 3.6, d: 1.8, yaw: 0, height: 0.76 },
  { id: 'gn6_rojiura_tbl_3', floor: 6, y: 22, kind: 'rojiuraTable', u: -0.5, v: -17.6, w: 3.6, d: 1.8, yaw: 0, height: 0.76 },

  // ---- 9F TOWER B OFFICE SKY LOBBY (inside NORTH_TOWER_B_RING, y = 33) ----
  // Central non-public Tower B 10F–38F Office Elevator Core (matches maps/floor_9f_north_kc_ja.png!)
  { id: 'gn9_tower_b_core', floor: 9, y: 33, kind: 'towerBOfficeCore', u: -1.5, v: -27.5, w: 29.0, d: 13.0, yaw: 0, height: 4.74 },
  // Sleek stainless & glass non-passable 10F+ office security turnstile gate banks along north face of core
  { id: 'gn9_tower_b_gates_w', floor: 9, y: 33, kind: 'towerBGateBank', u: -9.5, v: -36.5, w: 13.0, d: 1.2, yaw: 0, height: 1.45, label: 'BANK A · 10F–23F' },
  { id: 'gn9_tower_b_gates_e', floor: 9, y: 33, kind: 'towerBGateBank', u: 6.5, v: -36.5, w: 13.0, d: 1.2, yaw: 0, height: 1.45, label: 'BANK B · 24F–38F' },
  // Tower B 9F Reception / Concierge Desk (staff strictly inside!)
  { id: 'gn9_tower_b_reception', floor: 9, y: 33, kind: 'towerBReception', u: -1.5, v: -47.5, w: 6.4, d: 2.4, yaw: 0, height: 1.08, label: 'TOWER B RECEPTION' },
  // Clinics & Tower B Sky Lobby Square Directory Kiosk (multi-line canvas painter!)
  { id: 'gn9_tower_b_directory', floor: 9, y: 33, kind: 'towerBDirectoryKiosk', u: -15.5, v: -47.5, w: 2.2, d: 1.0, yaw: 0, height: 2.25, label: 'TOWER B 9F GUIDE' },
  // Panoramic Sky Lobby seating pods along north terrace-facing glass (matches floor_9f_north_kc_ja.png!)
  { id: 'gn9_tower_b_pod_1', floor: 9, y: 33, kind: 'towerBLoungePod', u: -23.5, v: -56.5, w: 3.2, d: 2.0, yaw: 0, height: 0.78 },
  { id: 'gn9_tower_b_pod_2', floor: 9, y: 33, kind: 'towerBLoungePod', u: -7.5, v: -56.5, w: 3.2, d: 2.0, yaw: 0, height: 0.78 },
  { id: 'gn9_tower_b_pod_3', floor: 9, y: 33, kind: 'towerBLoungePod', u: 3.5, v: -56.5, w: 3.2, d: 2.0, yaw: 0, height: 0.78 },
  { id: 'gn9_tower_b_pod_4', floor: 9, y: 33, kind: 'towerBLoungePod', u: 20.5, v: -56.5, w: 3.2, d: 2.0, yaw: 0, height: 0.78 },
  // 9F East Glass Penthouse Vestibule waiting bench (east side of vestibule, clear of lift landing!)
  { id: 'gn9_vestibule_bench', floor: 9, y: 33, kind: 'vestibuleBench', u: 17.6, v: -89.0, w: 0.9, d: 4.4, yaw: 0, height: 0.48 },

  // ---- 9F OPEN-SKY 北館テラスガーデン (y = 33, ZERO OVERHEAD ROOF!) ----
  // Signature Row of Circular Brushed-Steel Planter Rings w/ Evergreen Trees beside Skylight Dome!
  // (9f_north_terrace_skylight_04.jpg!)
  { id: 'gn9_ring_w1', floor: 9, y: 33, kind: 'terracePlanterRing', u: -25.4, v: -86.0, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 0 },
  { id: 'gn9_ring_w2', floor: 9, y: 33, kind: 'terracePlanterRing', u: -25.4, v: -93.0, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 1 },
  { id: 'gn9_ring_w3', floor: 9, y: 33, kind: 'terracePlanterRing', u: -25.4, v: -100.0, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 2 },
  { id: 'gn9_ring_w4', floor: 9, y: 33, kind: 'terracePlanterRing', u: -25.4, v: -107.0, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 3 },
  { id: 'gn9_ring_s1', floor: 9, y: 33, kind: 'terracePlanterRing', u: -13.0, v: -75.4, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 1 },
  { id: 'gn9_ring_s2', floor: 9, y: 33, kind: 'terracePlanterRing', u: -5.5, v: -75.4, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 2 },
  { id: 'gn9_ring_s3', floor: 9, y: 33, kind: 'terracePlanterRing', u: 2.0, v: -75.4, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 0 },
  { id: 'gn9_ring_n1', floor: 9, y: 33, kind: 'terracePlanterRing', u: -14.0, v: -115.0, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 3 },
  { id: 'gn9_ring_n2', floor: 9, y: 33, kind: 'terracePlanterRing', u: -4.0, v: -115.0, w: 2.0, d: 2.0, yaw: 0, height: 0.72, variant: 0 },

  // Lush West & NW Open-Sky Garden Berms w/ Evergreen Trees, Grasses & Warm Bollard Lamps!
  // (9f_north_terrace_tower_c_05.jpg & 9f_north_terrace_garden_night_03.jpg — generous >= 4.5 m promenades!)
  { id: 'gn9_berm_sw', floor: 9, y: 33, kind: 'terraceBerm', u: -44.2, v: -20.0, w: 4.8, d: 18.0, yaw: 0, height: 0.52, variant: 0 },
  { id: 'gn9_berm_w_mid_s', floor: 9, y: 33, kind: 'terraceBerm', u: -44.2, v: -55.0, w: 4.8, d: 18.0, yaw: 0, height: 0.52, variant: 1 },
  { id: 'gn9_berm_w_skylight', floor: 9, y: 33, kind: 'terraceBerm', u: -44.2, v: -96.0, w: 4.8, d: 22.0, yaw: 0, height: 0.52, variant: 2 },
  { id: 'gn9_berm_w_north', floor: 9, y: 33, kind: 'terraceBerm', u: -44.2, v: -146.0, w: 4.8, d: 26.0, yaw: 0, height: 0.52, variant: 3 },
  { id: 'gn9_berm_nw_tip', floor: 9, y: 33, kind: 'terraceBerm', u: -39.5, v: -178.0, w: 9.6, d: 8.4, yaw: 0, height: 0.52, variant: 4 },
  { id: 'gn9_berm_east_s', floor: 9, y: 33, kind: 'terraceBerm', u: 24.4, v: -71.0, w: 5.2, d: 8.6, yaw: 0, height: 0.52, variant: 5 },
  { id: 'gn9_berm_east_n', floor: 9, y: 33, kind: 'terraceBerm', u: 24.4, v: -116.0, w: 5.2, d: 8.2, yaw: 0, height: 0.52, variant: 6 },

  // Signature Stepped Timber & Low Stone Viewing Bench beside South Skylight (9f_north_terrace_skylight_04.jpg!)
  { id: 'gn9_timber_deck_s', floor: 9, y: 33, kind: 'terraceTimberDeck', u: -32.2, v: -71.2, w: 6.2, d: 3.4, yaw: 0, height: 0.56 },

  // Sleek Monolithic White-Stone Twilight Viewing Benches (9f_north_terrace_tower_c_05.jpg!)
  { id: 'gn9_bench_w1', floor: 9, y: 33, kind: 'terraceWhiteBench', u: -39.4, v: -88.0, w: 0.84, d: 5.4, yaw: 0, height: 0.48 },
  { id: 'gn9_bench_w2', floor: 9, y: 33, kind: 'terraceWhiteBench', u: -39.4, v: -104.0, w: 0.84, d: 5.4, yaw: 0, height: 0.48 },
  { id: 'gn9_bench_w3', floor: 9, y: 33, kind: 'terraceWhiteBench', u: -39.4, v: -140.0, w: 0.84, d: 5.4, yaw: 0, height: 0.48 },
  { id: 'gn9_bench_w4', floor: 9, y: 33, kind: 'terraceWhiteBench', u: -39.4, v: -48.0, w: 0.84, d: 5.4, yaw: 0, height: 0.48 },
  { id: 'gn9_bench_n1', floor: 9, y: 33, kind: 'terraceWhiteBench', u: -2.0, v: -120.2, w: 5.6, d: 0.84, yaw: 0, height: 0.48 },
  { id: 'gn9_bench_s1', floor: 9, y: 33, kind: 'terraceWhiteBench', u: -4.0, v: -68.2, w: 5.6, d: 0.84, yaw: 0, height: 0.48 },
] as const

// Structural 6F gallery columns outside Knowledge Plaza (100% clear of all lanes, bars, lifts & escalators!)
export const GFO_NORTH_6F_COLUMNS_UV: readonly (readonly [u: number, v: number])[] = [
  [5.8, -14.0],
  [5.8, -36.0],
  [5.8, -62.0],
  [-45.0, -140.0],
  [-15.0, -140.0],
] as const

// ----------------------------------------------------------------------------
// 7. Floorplan Registration: Slabs, 5F->6F Escalator, Perimeter Walls, Atrium
//    Balustrades, 9F Skylight Dome Parapet, Tower B & Vestibule Glazed Portals,
//    All Shops, Hero Fixtures, Crowd Lanes & 7 Curated Trilingual Pins
// ----------------------------------------------------------------------------

export const gfoNorthTopPlan = floorplan()
const n = gfoNorthTopPlan.at(northWing)
const pi = Math.PI
const halfPi = pi / 2

// 7A. 6F Walkable Floor Slabs (strictly decomposed around atriumEdge!)
for (const slab of GFO_NORTH_6F_SLABS_UV) {
  n.polygon(GFO_NORTH_6F_Y, slab, 'gallery')
}

// 7B. 9F Walkable Floor Slabs:
//   - Open-Sky Terrace Garden (4 slabs cleanly decomposed around atriumEdge -> 'roofGarden')
//   - Indoor Tower B Sky Lobby (NORTH_TOWER_B_RING -> 'gallery')
//   - Seamless doorway threshold bridge slabs welding Tower B <-> Terrace Garden!
for (const slab of GFO_NORTH_9F_SLABS_UV) {
  n.polygon(GFO_NORTH_9F_Y, slab, 'roofGarden')
}
n.polygon(GFO_NORTH_9F_Y, [...NORTH_TOWER_B_RING], 'gallery')
for (const portal of GFO_NORTH_9F_TOWER_B_PORTALS) {
  if (portal.bridgeBox) {
    const b = portal.bridgeBox
    n.floor(GFO_NORTH_9F_Y, b.u0, b.v0, b.u1, b.v1, 'roofGarden')
  }
}

// 7C. Paired 5F -> 6F Escalator in GFO_ESCALATOR_WELLS.northKnowledgePlazaWest
{
  const esc = GFO_NORTH_TOP_ESCALATOR
  n.stairs(esc.fromY, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', esc.rise)
}

export const gfoNorth5fEscalatorRamps: readonly Ramp[] = [gfoNorthTopPlan.ramps[0]]

// 7D. 6F Perimeter Collision Walls Inset 0.88 m inside NORTH_UPPER_RING
const PERIMETER_INSET = 0.88
wallRuns([...NORTH_UPPER_RING], (mx, mz, yaw, len) => {
  const nx = Math.sin(yaw)
  const nz = Math.cos(yaw)
  const sign = inRing([...NORTH_UPPER_RING], mx - nx * PERIMETER_INSET, mz - nz * PERIMETER_INSET) ? -1 : 1
  n.block(GFO_NORTH_6F_Y, mx + sign * nx * PERIMETER_INSET, mz + sign * nz * PERIMETER_INSET, len, 0.24, yaw, GFO_NORTH_6F_CEILING.shopH)
})

// 7E. 6F Knowledge Plaza Atrium Glass Balustrade Colliders + 9F Skylight Dome Parapet Colliders
for (const [y, h] of [
  [GFO_NORTH_6F_Y, 1.18],
  [GFO_NORTH_9F_Y, 2.25],
] as const) {
  wallRuns([...atriumEdge], (mx, mz, yaw, len) => {
    const nx = Math.sin(yaw)
    const nz = Math.cos(yaw)
    const sign = !inRing([...atriumEdge], mx + nx * 0.14, mz + nz * 0.14) ? 1 : -1
    n.block(y, mx + sign * nx * 0.14, mz + sign * nz * 0.14, len, 0.2, yaw, h)
  })
}

// 7F. 6F Arriving 5F->6F Escalator Well Guardrail Colliders (south exit v = -90.5 OPEN!)
{
  const { u0, u1, v0, v1 } = GFO_NORTH_TOP_ESCALATOR.well
  const lenV = v1 - v0
  const midV = (v0 + v1) * 0.5
  const midU = (u0 + u1) * 0.5
  n.block(GFO_NORTH_6F_Y, u0 - 0.1, midV, 0.16, lenV, 0, 1.16)
  n.block(GFO_NORTH_6F_Y, u1 + 0.1, midV, 0.16, lenV, 0, 1.16)
  // Close north end (v0 = -100.0) since flight arrives heading south (+v) at v1 = -90.5!
  n.block(GFO_NORTH_6F_Y, midU, v0 - 0.1, u1 - u0 + 0.24, 0.16, 0, 1.16)
}

// 7G. 9F Clipped Glazed Curtain-Wall Colliders (Tower B + East Glass Penthouse Vestibule)
function addClippedWallSegments(
  y: GfoNorthTopFloorY,
  a: Point,
  b: Point,
  height: number,
  thickness: number,
  cutoutPortals: readonly GfoNorthDoorPortalSpec[],
) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz)
  if (len < 0.12) return
  const yaw = Math.atan2(-dz, dx)
  const cuts: [number, number][] = []
  for (const portal of cutoutPortals) {
    const [pu, pv] = portal.center
    const tProj = Math.max(0, Math.min(1, ((pu - a[0]) * dx + (pv - a[1]) * dz) / (len * len)))
    const closestU = a[0] + dx * tProj
    const closestV = a[1] + dz * tProj
    if (Math.hypot(closestU - pu, closestV - pv) < 1.35) {
      const halfT = (portal.width * 0.5) / len
      cuts.push([Math.max(0, tProj - halfT), Math.min(1, tProj + halfT)])
    }
  }
  cuts.sort((x, y2) => x[0] - y2[0])
  let cursor = 0
  const spans: [number, number][] = []
  for (const [c0, c1] of cuts) {
    if (c0 > cursor + 0.01) spans.push([cursor, c0])
    cursor = Math.max(cursor, c1)
  }
  if (cursor < 1 - 0.01) spans.push([cursor, 1])

  for (const [t0, t1] of spans) {
    const segLen = (t1 - t0) * len
    if (segLen < 0.15) continue
    const tMid = (t0 + t1) * 0.5
    n.block(y, a[0] + dx * tMid, a[1] + dz * tMid, segLen, thickness, yaw, height)
  }
}

for (let i = 0; i < NORTH_TOWER_B_RING.length; i++) {
  const a = NORTH_TOWER_B_RING[i]
  const b = NORTH_TOWER_B_RING[(i + 1) % NORTH_TOWER_B_RING.length]
  addClippedWallSegments(GFO_NORTH_9F_Y, a, b, 4.74, 0.28, GFO_NORTH_9F_TOWER_B_PORTALS)
}

for (let i = 0; i < GFO_NORTH_9F_VESTIBULE_RING_UV.length; i++) {
  const a = GFO_NORTH_9F_VESTIBULE_RING_UV[i]
  const b = GFO_NORTH_9F_VESTIBULE_RING_UV[(i + 1) % GFO_NORTH_9F_VESTIBULE_RING_UV.length]
  addClippedWallSegments(GFO_NORTH_9F_Y, a, b, 4.74, 0.22, GFO_NORTH_9F_VESTIBULE_PORTALS)
}

// 7H. 9F Open-Sky Terrace Garden Outer Balustrade & Tower C Base Wall Colliders
for (const [a, b] of GFO_NORTH_9F_TERRACE_OUTER_EDGES) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz)
  if (len < 0.1) continue
  const yaw = Math.atan2(-dz, dx)
  const mx = (a[0] + b[0]) * 0.5
  const mz = (a[1] + b[1]) * 0.5
  const nx = Math.sin(yaw)
  const nz = Math.cos(yaw)
  const sign = inRing([...NORTH_9F_TERRACE_RING], mx - nx * 0.42, mz - nz * 0.42) ? -1 : 1
  n.block(GFO_NORTH_9F_Y, mx + sign * nx * 0.42, mz + sign * nz * 0.42, len, 0.24, yaw, 1.24)
}

for (const [a, b] of GFO_NORTH_9F_TOWER_C_WALL_EDGES) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz)
  if (len < 0.1) continue
  const yaw = Math.atan2(-dz, dx)
  n.block(GFO_NORTH_9F_Y, (a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, len, 0.34, yaw, 4.8)
}

// 7I. Register 6F Drum Columns, 6F Gallery Columns, Seijuro Entry Lightboxes, All Shop & Hero Fixture Colliders
for (const [du, dv] of GFO_NORTH_DRUM_COLUMNS_UV) {
  n.block(GFO_NORTH_6F_Y, du, dv, 1.66, 1.66, 0, GFO_NORTH_6F_CEILING.shopH)
}
for (const mv of [GFO_NORTH_6F_SEIJURO_BOUNDS.v0 + 1.4, GFO_NORTH_6F_SEIJURO_BOUNDS.v1 - 1.4]) {
  n.block(GFO_NORTH_6F_Y, GFO_NORTH_6F_SEIJURO_BOUNDS.u0 + 0.24, mv, 0.34, 1.66, 0, 2.45)
}
for (const [cu, cv] of GFO_NORTH_6F_COLUMNS_UV) {
  n.block(GFO_NORTH_6F_Y, cu, cv, 0.82, 0.82, 0, GFO_NORTH_6F_CEILING.shopH)
}

for (const shop of GFO_NORTH_TOP_SHOPS) {
  n.block(
    shop.y,
    (shop.u0 + shop.u1) * 0.5,
    (shop.v0 + shop.v1) * 0.5,
    shop.u1 - shop.u0,
    shop.v1 - shop.v0,
    0,
    shop.height,
  )
}

for (const fx of GFO_NORTH_TOP_FIXTURES) {
  n.block(fx.y, fx.u, fx.v, fx.w, fx.d, fx.yaw, fx.height)
}

// ----------------------------------------------------------------------------
// 8. Eight Curated Trilingual Destination Pins (ZERO CJK in `en`!)
// ----------------------------------------------------------------------------

n.pin(
  GFO_NORTH_6F_Y,
  -13.2,
  -47.2,
  'gfoNorth6fUmekitaFloor',
  'mall',
  '北馆 6F ウメキタフロア（UMEKITA FLOOR 夜间美食共享酒廊）',
  'Grand Front North 6F · UMEKITA FLOOR Night Dining & Lounge',
  'グランフロント大阪 北館 6F ウメキタフロア',
  '北馆六层汇聚 14 家特色餐酒馆的夜间开放式共享美食楼层，2020 年焕新打造主入口青铜光环共享吧台、西侧暮色窗景酒廊与暖灯路地里小巷三大风格空间，可跨店点餐自由落座。',
  'Sixth-floor late-night dining hall and shared lounge uniting 14 eclectic eateries across three 2020-renewal zones: the brushed-bronze halo and round wood-slat bar Main Entrance, the twilight skyline Window Area, and the amber-lantern Rojiura back-alley.',
)

n.pin(
  GFO_NORTH_6F_Y,
  -14.0,
  -57.2,
  'gfoNorth6fKindai',
  'mall',
  '北馆 6F 近畿大学水产研究所（Kindai Fisheries）',
  'Grand Front North 6F · Kindai University Aquaculture Restaurant',
  '近畿大学水産研究所 グランフロント大阪 北館 6F',
  '近畿大学直营的完全养殖鲜鱼专门餐厅，入口矗立着标志性纯白立体海浪浮雕石膏门头与暖光射灯，呈献近大金枪鱼与纪州海味料理。',
  'Flagship seafood dining room operated by Kindai University Aquaculture Research Institute at the UMEKITA FLOOR gateway, distinguished by its sculpted white ocean-wave plaster fascia, black spotlight soffit, and open timber sushi counter.',
)

n.pin(
  GFO_NORTH_6F_Y,
  -12.0,
  -14.2,
  'gfoNorth6fRojiura',
  'mall',
  '北馆 6F ウメキタフロア 路地里美食小巷（Rojiura）',
  'Grand Front North 6F · UMEKITA FLOOR Rojiura Back-Alley',
  'ウメキタフロア 路地裏エリア 北館 6F',
  'UMEKITA FLOOR 南侧充满夜间烟火气的复古砖石美食小巷，头顶阶梯木格栅吊顶与两排暖琥珀铁艺笼灯，串联地酒藏大阪、SUSHIBAR 华美、一献三菜与各色居酒屋吧台。',
  'Intimate brick-inlaid back-alley dining lane along the southern wing of UMEKITA FLOOR beneath stepped timber soffits and dual rows of amber wire-cage lanterns, linking Jizakegura Osaka, SUSHIBAR Hanabi, Ikkonsansai, and craft izakaya counters.',
)

n.pin(
  GFO_NORTH_6F_Y,
  9.2,
  -17.8,
  'gfoNorth6fSeijuro',
  'mall',
  '北馆 6F 大阪烧 清十郎（お好み焼 清十郎）',
  'Grand Front North 6F · Okonomiyaki Seijuro',
  'お好み焼 清十郎 ウメキタフロア 北館 6F',
  '位于ウメキタフロア东侧的人气铁板大阪烧专门店，以黑色竖纹护墙、暖木黄铜门头、双扇形铁铲家纹与热气腾腾的铁板吧台展现正宗大阪风味。',
  'Popular Osaka okonomiyaki and teppanyaki stall inside UMEKITA FLOOR, framed by dark ribbed paneling, a warm timber fascia with brass lettering, twin fanned-spatula crests, and a glowing order counter.',
)

n.pin(
  GFO_NORTH_6F_Y,
  -39.2,
  -36.0,
  'gfoNorth6fWindowLounge',
  'view',
  '北馆 6F ウメキタフロア 西侧暮色窗景酒廊',
  'Grand Front North 6F · UMEKITA FLOOR West Window Lounge',
  'ウメキタフロア ウィンドウエリア 北館 6F',
  '面向梅北西侧落地玻璃幕墙的暮色共享酒廊，垂挂黑色铁艺绿植花架与哑光黑吊灯，搭配切面白色石材吧台与灰白斜格地砖，可近距离眺望梅田蓝天大厦与 Grand Green 大阪夜景。',
  'Panoramic west-facing twilight lounge inside UMEKITA FLOOR with overhead black-steel plant trellises, matte-black dome pendants, grey-and-white diagonal floor tiles, and a faceted white-stone bar overlooking Umeda Sky Building and Grand Green Osaka.',
)

n.pin(
  GFO_NORTH_9F_Y,
  -11.0,
  -70.5,
  'gfoNorth9fTerrace',
  'view',
  'Grand Front 北馆 9F 露天屋顶花园（北馆テラスガーデン）',
  'Grand Front North 9F · Open-Sky Terrace Garden',
  'グランフロント大阪 北館 9F テラスガーデン',
  '位于北馆九层、100% 露天无顶的空中屋顶花园，环绕知识广场巨型玻璃采光天窗穹顶铺设浅色花岗岩漫步道、圆形拉丝钢乔木花池、纯白石材长椅与暖光庭院矮灯。',
  '100% open-sky rooftop terrace garden crowning Grand Front North 9F with zero overhead roof, wrapping the glowing Knowledge Plaza skylight dome with pale granite walks, circular steel tree planters, monolithic white stone benches, and warm twilight bollards.',
)

n.pin(
  GFO_NORTH_9F_Y,
  -36.0,
  -96.0,
  'gfoNorth9fTerraceWest',
  'view',
  'Grand Front 北馆 9F 西侧天空观景长廊',
  'Grand Front North 9F · West Skyline Overlook Promenade',
  '北館テラスガーデン 西展望プロムナード 9F',
  '北馆露台花园西侧全敞开式暮色观景步道，隔着深色玻璃护栏与常绿植栽草坡无遮挡眺望梅田蓝天大厦、大阪威斯汀酒店、Grand Green 大阪北公园与北馆塔楼 C。',
  'Unobstructed open-sky west viewing promenade along North 9F Terrace Garden framed by sleek dark glass balustrades and evergreen lawn berms looking straight toward Umeda Sky Building, The Westin Osaka, Grand Green North, and Tower C.',
)

n.pin(
  GFO_NORTH_9F_Y,
  -1.5,
  -51.5,
  'gfoNorth9fTowerB',
  'mall',
  'Grand Front 北馆 9F 塔楼 B 空中办公大堂',
  'Grand Front North 9F · Tower B Office Sky Lobby',
  'グランフロント大阪 北館 タワーB 9F オフィススカイロビー',
  '直通九层露天露台花园的北馆塔楼 B 空中办公大堂，设全景落地玻璃休息区、综合接待前台、楼层诊所导览台、医疗诊所、咖啡与便利店，以及通往 10F–38F 办公层的玻璃安全翼闸。',
  'Ninth-floor office sky lobby inside North Tower B connecting directly to the open-sky Terrace Garden through three wide glass portals, featuring warm stone flooring, concierge reception, clinics directory, cafe, convenience store, and non-passable 10F-38F office security turnstiles.',
)

// ----------------------------------------------------------------------------
// 9. Pedestrian Crowd Lanes (100% Clear of Voids, Escalators, Lifts & Fixtures)
// ----------------------------------------------------------------------------

// 6F Lanes
n.lane(22, -33.0, -74.0, 10.5, -74.0, 9) // Knowledge Plaza 6F South Promenade (between Kindai & atrium)
n.lane(22, -33.0, -110.0, -33.0, -82.0, 6) // Knowledge Plaza 6F West Promenade (clear of esc5to6)
n.lane(22, 15.2, -108.0, 15.2, -80.0, 6) // Knowledge Plaza 6F East Promenade (between lift & Gravity Research)
n.lane(22, -28.0, -116.5, 22.0, -116.5, 8) // Knowledge Plaza 6F North Promenade
n.lane(22, -39.5, -60.0, -39.5, -10.0, 8) // UMEKITA FLOOR Window Area west twilight promenade
n.lane(22, 8.2, -68.0, 8.2, -10.0, 9) // UMEKITA FLOOR East Main Boulevard past Seijuro, Meat Lab & Sawara
n.lane(22, -21.0, -52.5, 6.5, -52.5, 8) // UMEKITA FLOOR Grand Entry Threshold below Kindai wave fascia
n.lane(22, -22.0, -11.5, 6.0, -11.5, 8) // UMEKITA FLOOR Rojiura Back-Alley brick lane

// 9F Lanes (Open-Sky Terrace Garden + East Lift Vestibule + Tower B Sky Lobby)
n.lane(33, -36.5, -166.0, -36.5, -12.0, 9) // West Open-Sky Skyline Promenade overlooking Umeda Sky Bldg
n.lane(33, -34.0, -70.5, 16.0, -70.5, 8) // South Skylight Courtyard linking West Deck, Tower B & Lift Vestibule
n.lane(33, -32.0, -117.5, 16.0, -117.5, 7) // North Skylight Courtyard overlooking Tower C
n.lane(33, 9.5, -98.0, 9.5, -79.5, 5) // 9F East Glass Penthouse Vestibule beside skylight & lift
n.lane(33, -24.0, -51.5, 16.0, -51.5, 8) // Tower B 9F North Panoramic Sky Lobby hall
n.lane(33, -24.0, -40.5, 16.0, -40.5, 6) // Tower B 9F Reception & Security Gate Promenade
n.lane(33, -24.0, -17.0, 16.0, -17.0, 5) // Tower B 9F South Clinic, Cafe & Convenience Gallery

// ----------------------------------------------------------------------------
// 10. Recessed Behind-Counter Staff (Strictly Inside Colliders!) & Meeting Points
// ----------------------------------------------------------------------------

function spawnAt(y: GfoNorthTopFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = northToWorld(u, v)
  return { x, y, z, yaw: northWing.yaw + localYaw }
}

export const gfoNorthTopStaff: readonly GfoNorthTopStaffSpec[] = [
  // 6F 近畿大学水産研究所 sushi/seafood chefs (inside gn6_kindai_counter [-19.7, -8.3] x [-65.8, -62.2])
  { ...spawnAt(22, -16.2, -64.0, 0), role: 'food' },
  { ...spawnAt(22, -11.8, -64.0, 0), role: 'food' },
  // 6F Main Entrance Round Wood-Slat Shared Bar bartender (inside gn6_round_bar r = 2.45 at (-9.5, -40.0))
  { ...spawnAt(22, -9.5, -40.0, pi), role: 'food' },
  // 6F Window Area Faceted White-Stone Bar bartender (inside gn6_window_bar [-34.9, -31.5] x [-41.7, -30.3])
  { ...spawnAt(22, -33.2, -36.0, -halfPi), role: 'food' },
  // 6F お好み焼 清十郎 teppan grill chef (inside gn6_seijuro_counter [20.8, 24.8] x [-22.15, -13.35])
  { ...spawnAt(22, 22.8, -17.75, -halfPi), role: 'food' },
  // 6F GRAVITY RESEARCH UMEDA & KOIZUMI Lighting Lab hosts (inside shop colliders)
  { ...spawnAt(22, 19.2, -96.5, -halfPi), role: 'retail' },
  { ...spawnAt(22, -34.0, -124.0, halfPi), role: 'retail' },
  // 9F Tower B Office Sky Lobby concierge (inside gn9_tower_b_reception [-4.7, +1.7] x [-48.7, -46.3])
  { ...spawnAt(33, -1.5, -47.5, pi), role: 'retail' },
  // 9F Tower B Cafe barista & Clinic receptionist (inside south shop colliders)
  { ...spawnAt(33, 8.5, -10.5, pi), role: 'food' },
  { ...spawnAt(33, -16.5, -10.5, pi), role: 'retail' },
] as const

export const gfoNorthTopMeetingPoints: readonly Spawn[] = [
  spawnAt(22, -9.5, -51.5, 0), // 6F UMEKITA FLOOR Main Entrance bronze halo & round bar
  spawnAt(22, -14.0, -54.2, pi), // 6F 近畿大学水産研究所 sculpted wave fascia
  spawnAt(22, 9.2, -17.8, halfPi), // 6F お好み焼 清十郎 teppan flagship
  spawnAt(22, -39.2, -36.0, -halfPi), // 6F Window Area twilight lounge
  spawnAt(22, -12.0, -11.5, pi), // 6F Rojiura back-alley amber lanterns
  spawnAt(22, 15.0, -96.0, halfPi), // 6F Knowledge Plaza East & GRAVITY RESEARCH UMEDA
  spawnAt(33, -11.0, -70.5, pi), // 9F Open-Sky 北館テラスガーデン skylight courtyard
  spawnAt(33, -36.0, -96.0, -halfPi), // 9F Open-Sky West Skyline Overlook (Umeda Sky Bldg)
  spawnAt(33, -1.5, -51.5, 0), // 9F Tower B Office Sky Lobby reception & gates
  spawnAt(33, 9.5, -86.5, pi), // 9F East Glass Penthouse Vestibule & North Lift
] as const

// ----------------------------------------------------------------------------
// 11. Camera Ceilings & Open-Sky 9F Outdoor Rings
//     CRITICAL: ZERO camera ceiling over Open-Sky 北館テラスガーデン!
// ----------------------------------------------------------------------------

const NORTH_UPPER_WORLD: Point[] = ringToWorld(NORTH_UPPER_RING)
const ATRIUM_VOID_WORLD: Point[] = ringToWorld(atriumEdge)
const NORTH_TOWER_B_WORLD: Point[] = ringToWorld(NORTH_TOWER_B_RING)
const NORTH_9F_VESTIBULE_WORLD: Point[] = ringToWorld(GFO_NORTH_9F_VESTIBULE_RING_UV)

// Exported for Phase 4 integrator -> world.ts `indoor: false` & `zone(p) = gfoNorth9fTerrace`!
// Strictly excludes Tower B indoor lobby & East Glass Penthouse Vestibule!
export const gfoNorth9fOutdoorRings: readonly Point[][] = [
  ringToWorld(NORTH_9F_SLAB_SOUTH_COURTYARD),
  ringToWorld(NORTH_9F_SLAB_WEST_PROMENADE),
  ringToWorld(NORTH_9F_SLAB_NORTH_PROMENADE),
  ringToWorld(NORTH_9F_OUTDOOR_EAST_NORTH),
  ringToWorld(NORTH_9F_OUTDOOR_EAST_RIM),
]

export const gfoNorthTopCameraCeilings: readonly GfoNorthTopCameraCeiling[] = [
  {
    id: 'gfoNorth6fCeiling',
    y: GFO_NORTH_6F_Y,
    clear: GFO_NORTH_6F_CEILING.cameraClear,
    top: GFO_NORTH_6F_CEILING.cameraTop,
    outline: NORTH_UPPER_WORLD,
    holes: [ATRIUM_VOID_WORLD],
    ramps: [],
  },
  {
    // 9F indoor ceiling STRICTLY bounded by NORTH_TOWER_B_RING
    id: 'gfoNorth9fTowerBCeiling',
    y: GFO_NORTH_9F_Y,
    clear: GFO_NORTH_9F_INDOOR_CAMERA_CLEAR,
    top: GFO_NORTH_9F_INDOOR_CAMERA_TOP,
    outline: NORTH_TOWER_B_WORLD,
    holes: [],
    ramps: [],
  },
  {
    // 9F indoor ceiling STRICTLY bounded by East Glass Penthouse Vestibule (enclosing grandFrontNorthLift!)
    id: 'gfoNorth9fVestibuleCeiling',
    y: GFO_NORTH_9F_Y,
    clear: GFO_NORTH_9F_INDOOR_CAMERA_CLEAR,
    top: GFO_NORTH_9F_INDOOR_CAMERA_TOP,
    outline: NORTH_9F_VESTIBULE_WORLD,
    holes: [],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 12. Ten Curated 4K Survey Spots (Ready for Phase 4 Integrator -> surveySpots.ts)
// ----------------------------------------------------------------------------

function spotAt(
  name: string,
  y: GfoNorthTopFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch: number,
  d: number,
): SurveySpot {
  const [x, z] = northToWorld(u, v)
  const [tx, tz] = northToWorld(tu, tv)
  return [name, Number(x.toFixed(2)), y, Number(z.toFixed(2)), Number(tx.toFixed(2)), Number(tz.toFixed(2)), pitch, d]
}

export const gfoNorthTopSurveySpots: readonly SurveySpot[] = [
  // 1. 6F UMEKITA FLOOR Main Entrance (brushed-bronze halo, concentric LED rings, B&W diagonal marble rug & round bar)
  spotAt('gfo-north-6f-umekita-entrance', 22, -16.5, -51.5, -7.5, -37.0, -0.02, 3.0),
  // 2. 6F 近畿大学水産研究所 (3D white sculpted ocean-wave plaster fascia + UMEKITA FLOOR portal sign)
  spotAt('gfo-north-6f-kindai', 22, -15.5, -52.8, -14.0, -64.5, 0.02, 2.8),
  // 3. 6F お好み焼 清十郎 (black ribbed wall, brass title, dual fanned-spatula crests & open teppan counter)
  spotAt('gfo-north-6f-seijuro', 22, 7.8, -17.8, 22.0, -17.8, -0.01, 2.8),
  // 4. 6F Rojiura Back-Alley (antique brick inlay, stepped timber soffit, amber wire-cage lanterns & sage-grey copper screens)
  spotAt('gfo-north-6f-rojiura', 22, -22.0, -11.8, 2.0, -14.5, -0.02, 2.8),
  // 5. 6F Window Area Twilight Lounge (hanging black-steel plant trellises, dome pendants, faceted white-stone bar & Umeda Sky Bldg vista)
  spotAt('gfo-north-6f-window-lounge', 22, -39.2, -52.0, -40.5, -24.0, -0.02, 3.0),
  // 6. 6F Knowledge Plaza Top Rim (looking across 7F–8F illuminated atrium facades & y = 35.1 skylight dome!)
  spotAt('gfo-north-6f-atrium-top', 22, -10.0, -74.5, -6.0, -108.0, 0.14, 3.0),
  // 7. 9F Open-Sky 北館テラスガーデン Skylight Courtyard (raised glass skylight dome, circular steel tree planters & Tower B)
  spotAt('gfo-north-9f-terrace-skylight', 33, -26.8, -70.5, -8.0, -96.0, -0.02, 3.4),
  // 8. 9F Open-Sky West Skyline Promenade (overlooking Umeda Sky Building, The Westin Osaka, Grand Green North & Tower C)
  spotAt('gfo-north-9f-terrace-west', 33, -35.8, -94.0, -62.0, -108.0, -0.02, 3.4),
  // 9. 9F Tower B Office Sky Lobby (reception desk, clinics directory, seating pods & non-passable 10F+ turnstile gates)
  spotAt('gfo-north-9f-tower-b-skylobby', 33, -12.0, -52.5, -1.5, -34.0, -0.02, 3.2),
  // 10. 9F East Glass Penthouse Vestibule (enclosing grandFrontNorthLift looking out onto skylight & South Terrace Garden)
  spotAt('gfo-north-9f-lift-vestibule', 33, 9.4, -85.0, 12.0, -95.0, -0.02, 2.8),
] as const

// Canonical aliases matching OSC / GFO district layout conventions
export const gfoNorthTopAreas: readonly Area[] = gfoNorthTopPlan.areas
export const gfoNorthTopObstacles: readonly Rect[] = gfoNorthTopPlan.fixtures
export const gfoNorthTopRamps: readonly Ramp[] = gfoNorthTopPlan.ramps
export const gfoNorthTopLanes: readonly Lane[] = gfoNorthTopPlan.lanes
export const gfoNorthTopPlaces: readonly Place[] = gfoNorthTopPlan.pins
