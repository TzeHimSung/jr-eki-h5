import {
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
import { courts, gateTower, parkTower, southSite } from './ggoLayout.ts'

// ============================================================================
// Phase 3 — Grand Green Osaka South Upper & Park Tower Expansion:
//   - Park Tower 1F (y = 0): Waldorf Astoria Osaka 1F Grand Entrance & Arrival
//     Foyer (public up to Hotel Guests Only shuttle lift stanchions) + 1F
//     interior concourse & S1/S2/S3/S4/S6 storefronts (clear of ZARA & Kitsune)
//   - Park Tower 2F (y = 6): V-Truss Skybridge framing, Split-Face Travertine
//     Tunnel, Double-Height Park Tower Office Lobby Grand Hall (A/B/C lift
//     banks non-public), O1 Famima!!, S1 Savoir, & S6 Tully's framing
//   - Gate Tower 3F (y = 12, v > 0): S1 Umekita Onsen Ren Wellbeing Park
//     public arrival foyer, rounded-arch portal, glazed reception atrium
//     (public stops at reception desk & spa security gates), open-sky North
//     Viewing Terrace & Outdoor Heated Twilight Infinity Pool (100% open sky!)
//   - Park Tower 3F (y = 12, v < 0): UMEKITA GRANDTABLES fine dining (S2-S7,
//     with S4 RUTH'S CHRIS directly above 1F-2F ZARA) + non-public Nijiiro
//     Nursery
//   - 3F Enclosed V-Truss Glazed Skybridge linking Gate Tower 3F <-> Park Tower 3F
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// directly loadable under Node --experimental-strip-types).
// Baseline date: 2026-12-15 18:18 JST twilight.
// ============================================================================

export const GGO_SOUTH_1F_Y = 0
export const GGO_SOUTH_2F_Y = 6
export const GGO_SOUTH_3F_Y = 12

export type GgoSouthFloorY = 0 | 6 | 12
export type GgoFaceDir = '+u' | '-u' | '+v' | '-v'

export type GgoBoundsUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GgoSouthEscalatorSpec = {
  readonly id: 'gate2to3' | 'park1to2' | 'park2to3'
  readonly fromY: 0 | 6
  readonly toY: 6 | 12
  readonly u0: number
  readonly v0: number
  readonly u1: number
  readonly v1: number
  readonly half: number
  readonly well: GgoBoundsUV
}

export type GgoSouthShopStyle =
  | 'kaiseki'
  | 'chefTable'
  | 'yakitori'
  | 'chineseLuxury'
  | 'hermanMiller'
  | 'famima'
  | 'savoir'
  | 'unafuji'
  | 'sawamura'
  | 'ruthsChris'
  | 'brianza'
  | 'wabi'
  | 'endo'
  | 'nursery'

export type GgoSouthShopSpec = {
  readonly id: string
  readonly code: string
  readonly y: GgoSouthFloorY
  readonly name: string
  readonly sub: string
  readonly style: GgoSouthShopStyle
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly height: number
  readonly front: GgoFaceDir
  readonly secondaryFront?: GgoFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly accent?: string
}

export type GgoSouthUpperStaffSpec = Spawn & {
  readonly role: 'food' | 'retail'
}

export type GgoSouthUpperCameraCeiling = {
  readonly id: string
  readonly y: 0 | 6 | 12
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

// ----------------------------------------------------------------------------
// 1. Shared Anchor Coordinates (Strictly Aligned with @u3-shell-lifts)
// ----------------------------------------------------------------------------

export const GGO_GATE_LIFT_ANCHOR = { u: -21.8, v: 12.1, landingV: 9.21 } as const
export const GGO_PARK_LIFT_ANCHOR = { u: -42.0, v: -30.0, landingV: -27.11 } as const

export const GGO_SOUTH_ESCALATORS: readonly GgoSouthEscalatorSpec[] = [
  {
    id: 'gate2to3',
    fromY: 6,
    toY: 12,
    u0: -33.5,
    v0: 15.8,
    u1: -45.5,
    v1: 15.8,
    half: 1.72,
    well: { u0: -46.2, u1: -32.8, v0: 13.6, v1: 18.0 },
  },
  {
    id: 'park1to2',
    fromY: 0,
    toY: 6,
    u0: -38.0,
    v0: -36.5,
    u1: -50.8,
    v1: -36.5,
    half: 1.72,
    well: { u0: -51.6, u1: -37.2, v0: -38.7, v1: -34.3 },
  },
  {
    id: 'park2to3',
    fromY: 6,
    toY: 12,
    u0: -38.0,
    v0: -42.0,
    u1: -50.8,
    v1: -42.0,
    half: 1.72,
    well: { u0: -51.6, u1: -37.2, v0: -44.2, v1: -39.8 },
  },
] as const

export const GGO_PARK_1F_WALDORF_BOUNDS: GgoBoundsUV = {
  u0: -150.0,
  u1: -112.0,
  v0: -24.0,
  v1: 4.0,
}

export const GGO_PARK_2F_LOBBY_BOUNDS: GgoBoundsUV = {
  u0: -105.0,
  u1: -58.0,
  v0: -46.0,
  v1: -18.0,
}

export const GGO_PARK_2F_TUNNEL_BOUNDS: GgoBoundsUV = {
  u0: -62.0,
  u1: -52.0,
  v0: -22.5,
  v1: -16.5,
}

/** Gate Tower 3F full deck outline in southSite (u, v) — strictly inside gateTower. */
export const GGO_GATE_3F_OUTLINE: readonly Point[] = [
  [-56.0, 10.8],
  [-32.6, 11.2],
  [-31.1, 3.9],
  [2.4, 10.3],
  [0.7, 19.3],
  [1.9, 19.7],
  [-0.9, 34.2],
  [-2.0, 34.5],
  [-4.1, 45.2],
  [-56.0, 45.2],
]

/**
 * Gate Tower 3F indoor ceiling outline — strictly u <= -19.4 ONLY!
 * Leaves the entire NE/east North Viewing Terrace & Outdoor Heated Infinity Pool
 * (u > -19.4) 100% OPEN TO THE TWILIGHT SKY (0 roof slab, 0 camera ceiling).
 */
export const GGO_GATE_3F_INDOOR_OUTLINE: readonly Point[] = [
  [-56.0, 10.8],
  [-32.6, 11.2],
  [-31.1, 3.9],
  [-19.4, 6.2],
  [-19.4, 45.2],
  [-56.0, 45.2],
]

/** Park Tower 3F walkable & dining outline in southSite (u, v) — strictly inside parkTower. */
export const GGO_PARK_3F_OUTLINE: readonly Point[] = [
  [-74.0, -54.0],
  [-12.0, -54.0],
  [2.4, -44.2],
  [8.0, -43.4],
  [6.8, -11.6],
  [-28.5, -13.1],
  [-28.5, -14.5],
  [-40.5, -7.6],
  [-42.8, -11.3],
  [-44.6, -14.0],
  [-56.0, -9.2],
  [-74.0, -14.0],
]

/** 3F Enclosed V-Truss Skybridge walkable polygon overlapping cleanly into both 3F towers. */
export const GGO_SOUTH_3F_BRIDGE_OUTLINE: readonly Point[] = [
  [-39.1, 12.6],
  [-32.7, 12.6],
  [-45.9, -14.8],
  [-51.1, -12.8],
]

/** Visual shell ring for the 3F Skybridge spanning cleanly between the two tower facades. */
export const GGO_SOUTH_3F_BRIDGE_SHELL: readonly Point[] = courts[0]

/**
 * Outdoor Heated Infinity Pool reference frame in southSite (u, v).
 * Oriented parallel to gateTower east edges 11/13/15 (slope du/dv = -0.1985 -> yaw = -0.196 rad).
 */
export const GGO_GATE_3F_POOL_FRAME = {
  centerU: -9.8,
  centerV: 27.6,
  yaw: -0.196,
  poolLength: 21.8,
  poolWidth: 8.2,
} as const

// ----------------------------------------------------------------------------
// 2. Floorplan Registration (3F Slabs, Perimeter Walls, Escalators & Colliders)
// ----------------------------------------------------------------------------

export const ggoSouthUpperPlan = floorplan()
const s = ggoSouthUpperPlan.at(southSite)
const pi = Math.PI
const halfPi = pi / 2

function toWorld(u: number, v: number): Point {
  return localPoint(southSite.x, southSite.z, southSite.yaw, u, v)
}

function ringToWorld(ring: readonly Point[]): Point[] {
  return ring.map(([u, v]) => toWorld(u, v))
}

function addBoxCollider(y: GgoSouthFloorY, u0: number, u1: number, v0: number, v1: number, height: number) {
  s.block(y, (u0 + u1) * 0.5, (v0 + v1) * 0.5, Math.abs(u1 - u0), Math.abs(v1 - v0), 0, height)
}

// 3F (y = 12) walkable slabs: Gate Tower 3F, Park Tower 3F, and 3F Skybridge
s.polygon(GGO_SOUTH_3F_Y, [...GGO_GATE_3F_OUTLINE], 'gallery')
s.polygon(GGO_SOUTH_3F_Y, [...GGO_PARK_3F_OUTLINE], 'gallery')
s.polygon(GGO_SOUTH_3F_Y, [...GGO_SOUTH_3F_BRIDGE_OUTLINE], 'footbridge')

// Register all 3 paired bidirectional escalators (Gate 2F->3F, Park 1F->2F, Park 2F->3F)
for (const esc of GGO_SOUTH_ESCALATORS) {
  s.stairs(esc.fromY, esc.u0, esc.v0, esc.u1, esc.v1, esc.half, 'pair', esc.toY - esc.fromY)
}

export const ggoGate2fEscalatorRamps: readonly Ramp[] = [ggoSouthUpperPlan.ramps[0]]
export const ggoPark1fEscalatorRamps: readonly Ramp[] = [ggoSouthUpperPlan.ramps[1]]
export const ggoPark2fEscalatorRamps: readonly Ramp[] = [ggoSouthUpperPlan.ramps[2]]

// Helper to emit perimeter walls along a ring while leaving exact measured portal gaps open.
function addSplitPerimeterWalls(
  y: GgoSouthFloorY,
  ring: readonly Point[],
  height: number,
  openings: readonly { edge: number; uMin: number; uMax: number }[],
) {
  wallRuns([...ring], (mx, mz, yaw, len, edgeIdx) => {
    const [u0, v0] = ring[edgeIdx]
    const [u1, v1] = ring[(edgeIdx + 1) % ring.length]
    const gap = openings.find((o) => o.edge === edgeIdx)
    if (!gap) {
      s.block(y, mx, mz, len, 0.22, yaw, height)
      return
    }
    const du = u1 - u0
    if (Math.abs(du) < 0.01) {
      s.block(y, mx, mz, len, 0.22, yaw, height)
      return
    }
    const tA = Math.max(0, Math.min(1, (gap.uMin - u0) / du))
    const tB = Math.max(0, Math.min(1, (gap.uMax - u0) / du))
    const lo = Math.min(tA, tB)
    const hi = Math.max(tA, tB)
    for (const [a, b] of [
      [0, lo],
      [hi, 1],
    ] as const) {
      if (b - a < 0.01) continue
      const segLen = (b - a) * len
      const su = u0 + du * ((a + b) * 0.5)
      const sv = v0 + (v1 - v0) * ((a + b) * 0.5)
      s.block(y, su, sv, segLen, 0.22, yaw, height)
    }
  })
}

// Gate Tower 3F outer perimeter walls — open at edge 0 (u in [-39.4, -32.6]) for 3F Skybridge
addSplitPerimeterWalls(GGO_SOUTH_3F_Y, GGO_GATE_3F_OUTLINE, 5.4, [{ edge: 0, uMin: -39.4, uMax: -32.6 }])

// Park Tower 3F outer perimeter walls — open at edge 9 ([-44.6,-14.0]->[-56.0,-9.2], u in [-51.4, -45.6]) for 3F Skybridge
addSplitPerimeterWalls(GGO_SOUTH_3F_Y, GGO_PARK_3F_OUTLINE, 5.4, [{ edge: 9, uMin: -51.4, uMax: -45.6 }])

// 2F & 3F Skybridge long-edge side collision walls (edges 1 & 3 only; ends 0 & 2 stay open)
wallRuns([...courts[0]], (mx, mz, yaw, len, edgeIdx) => {
  if (edgeIdx === 1 || edgeIdx === 3) {
    s.block(GGO_SOUTH_2F_Y, mx, mz, len, 0.22, yaw, 5.0)
  }
})
// Interior double-door portal piers inset inside Park Tower 2F bridge landing (clear of 5.0 m Edge 14 doorway!)
for (const side of [-1, 1]) {
  const [du, dv] = localPoint(-49.2, -13.1, -2.63, side * 2.95, 0)
  s.block(GGO_SOUTH_2F_Y, du, dv, 0.72, 0.22, -2.63, 4.7)
}
wallRuns([...GGO_SOUTH_3F_BRIDGE_SHELL], (mx, mz, yaw, len, edgeIdx) => {
  if (edgeIdx === 1 || edgeIdx === 3) {
    s.block(GGO_SOUTH_3F_Y, mx, mz, len, 0.22, yaw, 5.2)
  }
})

// ----------------------------------------------------------------------------
// 3. Verified 2026-12-15 Additional Storefronts (1F Park, 2F Park, 3F Grandtables)
//    All strictly clear of existing ggoRows (ZARA, Kitsune/Sanyo, Tully's),
//    ggoLift, ggoParkTowerLift, and all 3 escalators.
// ----------------------------------------------------------------------------

export const GGO_SOUTH_UPPER_SHOPS: readonly GgoSouthShopSpec[] = [
  // ---- Park Tower 1F (y = 0): Additional Fine Dining & Design Flagships ----
  {
    id: 'p1_s1_noguchi',
    code: 'S1',
    y: 0,
    name: '野口',
    sub: 'NOGUCHI · JAPANESE CUISINE',
    style: 'kaiseki',
    u0: -106.0,
    u1: -98.0,
    v0: -34.0,
    v1: -28.0,
    height: 5.2,
    front: '+v',
    fasciaBg: '#231f1b',
    fasciaFg: '#f4ead7',
    accent: '#c2a069',
  },
  {
    id: 'p1_s2_chefstable',
    code: 'S2',
    y: 0,
    name: '秘密のシェフズテーブルO',
    sub: "CHEF'S TABLE O",
    style: 'chefTable',
    u0: -97.6,
    u1: -89.4,
    v0: -34.0,
    v1: -28.0,
    height: 5.2,
    front: '+v',
    fasciaBg: '#1d2226',
    fasciaFg: '#f2e8d4',
    accent: '#b68a52',
  },
  {
    id: 'p1_s3_sugata',
    code: 'S3',
    y: 0,
    name: '象 SUGATA',
    sub: 'YAKITORI DINING',
    style: 'yakitori',
    u0: -85.0,
    u1: -76.0,
    v0: -34.0,
    v1: -28.0,
    height: 5.2,
    front: '+v',
    fasciaBg: '#26201c',
    fasciaFg: '#f6eee0',
    accent: '#c78c56',
  },
  {
    id: 'p1_s4_ifu',
    code: 'S4',
    y: 0,
    name: 'IFU 黄家鮑翅',
    sub: 'CANTONESE FINE DINING',
    style: 'chineseLuxury',
    u0: -75.6,
    u1: -66.4,
    v0: -34.0,
    v1: -28.0,
    height: 5.2,
    front: '+v',
    fasciaBg: '#2a1b1b',
    fasciaFg: '#f7e7c8',
    accent: '#d4a85c',
  },
  {
    id: 'p1_s6_hermanmiller',
    code: 'S6',
    y: 0,
    name: 'ハーマンミラーストア 梅田',
    sub: 'Herman Miller Store Umeda',
    style: 'hermanMiller',
    u0: -66.0,
    u1: -55.0,
    v0: -34.0,
    v1: -28.0,
    height: 5.2,
    front: '+v',
    fasciaBg: '#23262b',
    fasciaFg: '#f8f6f0',
    accent: '#d94c38',
  },

  // ---- Park Tower 2F (y = 6): Office Lobby Convenience & Salon ----
  {
    id: 'p2_o1_famima',
    code: 'O1',
    y: 6,
    name: 'ファミマ!!',
    sub: 'Famima!! GRAND GREEN OSAKA',
    style: 'famima',
    u0: -108.5,
    u1: -103.0,
    v0: -42.0,
    v1: -32.0,
    height: 5.1,
    front: '+u',
    fasciaBg: '#26211d',
    fasciaFg: '#f7f5ee',
    accent: '#239e58',
  },
  {
    id: 'p2_s1_savoir',
    code: 'S1',
    y: 6,
    name: 'Savoir',
    sub: 'HAIR SALON · PARK TOWER 2F',
    style: 'savoir',
    u0: -114.0,
    u1: -104.0,
    v0: -25.0,
    v1: -18.5,
    height: 5.1,
    front: '+u',
    fasciaBg: '#2a2623',
    fasciaFg: '#f4ede1',
    accent: '#c8b08a',
  },

  // ---- Park Tower 3F (y = 12): UMEKITA GRANDTABLES (S2-S7) & Non-Public Nursery ----
  {
    id: 'p3_nursery',
    code: '',
    y: 12,
    name: 'にじいろ保育園うめきた',
    sub: 'NIJIIRO NURSERY · STAFF & FAMILIES ONLY',
    style: 'nursery',
    u0: -72.0,
    u1: -54.0,
    v0: -26.0,
    v1: -15.0,
    height: 5.2,
    front: '+u',
    secondaryFront: '-v',
    fasciaBg: '#393e44',
    fasciaFg: '#ece9e1',
    accent: '#9eb19d',
  },
  {
    id: 'p3_s2_unafuji',
    code: 'S2',
    y: 12,
    name: '炭焼 うな富士',
    sub: 'SUMIYAKI UNAFUJI · UNAGI',
    style: 'unafuji',
    u0: -43.5,
    u1: -34.0,
    v0: -22.0,
    v1: -14.5,
    height: 5.2,
    front: '-v',
    fasciaBg: '#201e1c',
    fasciaFg: '#f6ebd4',
    accent: '#c99b56',
  },
  {
    id: 'p3_s3_sawamura',
    code: 'S3',
    y: 12,
    name: '鮨 澤むら',
    sub: 'SUSHI SAWAMURA',
    style: 'sawamura',
    u0: -33.6,
    u1: -26.0,
    v0: -22.0,
    v1: -14.5,
    height: 5.2,
    front: '-v',
    fasciaBg: '#27231e',
    fasciaFg: '#f7f1e3',
    accent: '#d8be8f',
  },
  {
    id: 'p3_s4_ruthschris',
    code: 'S4',
    y: 12,
    name: "RUTH'S CHRIS STEAK HOUSE",
    sub: 'NEW ORLEANS · OSAKA',
    style: 'ruthsChris',
    u0: -24.5,
    u1: 4.5,
    v0: -22.5,
    v1: -13.4,
    height: 5.2,
    front: '-v',
    fasciaBg: '#1b1918',
    fasciaFg: '#ffffff',
    accent: '#e03c1f',
  },
  {
    id: 'p3_s5_brianza',
    code: 'S5',
    y: 12,
    name: 'BRIANZA OSAKA',
    sub: 'ITALIAN DINING & WINE',
    style: 'brianza',
    u0: -7.5,
    u1: 4.5,
    v0: -41.5,
    v1: -28.5,
    height: 5.2,
    front: '-u',
    secondaryFront: '+v',
    fasciaBg: '#2d1f1a',
    fasciaFg: '#f8efe2',
    accent: '#c76a45',
  },
  {
    id: 'p3_s6_wabi',
    code: 'S6',
    y: 12,
    name: '和牛茶懐石 わ美',
    sub: 'WAGYU CHA-KAISEKI WABI',
    style: 'wabi',
    u0: -23.0,
    u1: -13.0,
    v0: -43.0,
    v1: -31.0,
    height: 5.2,
    front: '+v',
    fasciaBg: '#1e1d1b',
    fasciaFg: '#f3ebd8',
    accent: '#b79764',
  },
  {
    id: 'p3_s7_endo',
    code: 'S7',
    y: 12,
    name: '京都祇園 天ぷら圓堂',
    sub: 'KYOTO GION TEMPURA ENDO',
    style: 'endo',
    u0: -33.5,
    u1: -23.5,
    v0: -42.5,
    v1: -31.0,
    height: 5.2,
    front: '+v',
    fasciaBg: '#231f1a',
    fasciaFg: '#f7efe0',
    accent: '#cca86e',
  },
] as const

for (const shop of GGO_SOUTH_UPPER_SHOPS) {
  addBoxCollider(shop.y, shop.u0, shop.u1, shop.v0, shop.v1, shop.height)
}

// ----------------------------------------------------------------------------
// 4. Interior Architectural Obstacles & Public-Boundary Barriers
// ----------------------------------------------------------------------------

// ---- Park Tower 1F (y = 0): Waldorf Astoria Arrival Foyer ----
// North Art Deco portal flank piers & glazing (leaving wide 6.0 m center arrival open: u in [-135, -129]!)
addBoxCollider(0, -144.0, -135.0, -23.6, -22.4, 5.3)
addBoxCollider(0, -129.0, -120.0, -23.6, -22.4, 5.3)
// East & West Art Deco timber lattice walls (east has wide 8.0 m open concourse portal v in [-20, -12]!)
addBoxCollider(0, -149.2, -148.0, -22.4, 3.8, 5.2)
addBoxCollider(0, -114.0, -112.8, -11.6, 3.8, 5.2)
// Sculptural Jun Kaneko Dango plinth & bonsai stone trough (ample >= 5 m circulation all around)
addBoxCollider(0, -133.2, -130.8, -12.2, -9.8, 2.8)
addBoxCollider(0, -125.0, -123.0, -11.8, -10.2, 1.8)
// Waldorf Welcome Concierge desk (behind-desk concierge staff sits inside!)
addBoxCollider(0, -121.6, -118.4, -4.1, -2.9, 1.15)
// Non-public Hotel Guests Only (29F Reception) shuttle lifts & dark-bronze rope stanchions
addBoxCollider(0, -143.0, -123.0, -0.2, 4.2, 5.2)

// ---- Park Tower 2F (y = 6): Tunnel, Office Lobby Grand Hall & A/B/C Banks ----
// Split-face warm limestone/travertine portal tunnel walls (5.2 m clear center walk-through v in [-22.1, -16.9]!)
addBoxCollider(6, -62.0, -52.0, -23.1, -22.1, 5.1)
addBoxCollider(6, -62.0, -52.0, -16.9, -15.9, 5.1)
// South fluted ivory/oak/sage Grand Hall wall — aligns flush with tunnel south wall (v in [-16.9,-15.9]),
// leaving the entire v in [-22.1,-16.9] tunnel opening 100% unobstructed straight into the Grand Hall!
addBoxCollider(6, -104.0, -62.0, -16.9, -15.9, 5.2)
// North split-face travertine wall + dark-bronze security-gated A/B/C office lift alcoves (non-public!)
addBoxCollider(6, -103.5, -58.5, -46.8, -44.2, 5.2)
// Sculptural organic stone/timber bench + indoor ficus tree islands (strictly v in [-28.8, -25.2], clear of v=-32 aisle!)
addBoxCollider(6, -78.2, -73.8, -28.6, -25.4, 3.4)
addBoxCollider(6, -92.2, -87.8, -28.6, -25.4, 3.4)

// ---- Gate Tower 3F (y = 12): S1 Umekita Onsen Ren Public Foyer & Paid Spa Boundary ----
// Warm oak-slat lift lobby feature wall + 2 front potted palms (u in [-25.9,-24.4], v in [10.5,19.3])
addBoxCollider(12, -25.9, -24.4, 10.5, 19.3, 5.2)
// Potted palm framing right side of backlit lotus crest (u = -36.2, v = 18.2) & floor directory stand beside escalator
addBoxCollider(12, -36.8, -35.6, 17.6, 19.3, 2.2)
addBoxCollider(12, -45.5, -42.9, 18.7, 19.3, 2.3)
// West back-of-house / Hotel Gran Respire closed spa wing behind arrival hall
addBoxCollider(12, -55.8, -46.8, 19.4, 44.8, 5.2)
// Cream plaster rounded-arch portal wall at v = 19.8 (wide 6.0 m open arch u in [-31.0, -25.0]!)
addBoxCollider(12, -46.8, -31.0, 19.3, 20.3, 5.2)
addBoxCollider(12, -25.0, -19.4, 19.3, 20.3, 5.2)
// Accessible glass/stainless ramp feature neatly tucked along left flank of portal (clear of central walking lane!)
addBoxCollider(12, -41.2, -32.2, 20.3, 22.8, 1.4)
// Double-height reception atrium glass wall along u = -19.4 separating indoor foyer from outdoor pool terrace
// (leaves wide 4.2 m open doorway v in [9.6, 13.8] out to the public Open-Sky North Viewing Terrace!)
addBoxCollider(12, -19.7, -19.1, 13.8, 44.8, 5.4)
// Honed limestone reception desk (2 spa receptionists stand inside!)
addBoxCollider(12, -34.5, -26.5, 29.2, 31.2, 1.2)
// Glass spa security gates & entire paid bathing / indoor pool zone south of v = 30.2 (public stops cleanly here!)
addBoxCollider(12, -46.8, -34.5, 29.8, 44.8, 5.2)
addBoxCollider(12, -34.5, -26.5, 31.2, 44.8, 5.2)
addBoxCollider(12, -26.5, -19.7, 29.8, 44.8, 5.2)
// Paid Outdoor Heated Infinity Pool & Twilight Terrace south of v = 14.6 (100% blocked from public entry;
// visible over the low frameless glass boundary from the public North Viewing Terrace & through atrium glass!)
addBoxCollider(12, -19.1, 1.8, 14.6, 44.8, 1.25)

// ---- Park Tower 3F (y = 12): North Back-of-House Core & Restroom Wall ----
addBoxCollider(12, -73.8, -37.0, -53.8, -46.2, 5.2)
addBoxCollider(12, -36.5, -12.0, -53.8, -47.5, 5.2)

// ----------------------------------------------------------------------------
// 5. Curated Wayfinding Pins (STRICTLY 5 Pins per Budget)
// ----------------------------------------------------------------------------

s.pin(
  GGO_SOUTH_1F_Y,
  -132.0,
  -16.5,
  'waldorfAstoriaOsaka',
  'mall',
  '大阪华尔道夫酒店 1F 入口前厅',
  'Waldorf Astoria Osaka · 1F Arrival Foyer',
  'ウォルドーフ・アストリア大阪 1F エントランス',
  'Grand Green 大阪南馆 Park Tower 1F 西北角的奢华酒店迎宾前厅，以同心阶梯装饰艺术青铜木大门、暖琥珀灯带门廊、金子润陶瓷雕塑与盆景松为标志；酒店专用高速电梯通往 29F 空中大堂（非公开区域）。',
  'Art Deco ground-floor arrival foyer at the northwest corner of Park Tower featuring stepped bronze-wood grand doors, amber cove soffit, Jun Kaneko ceramic Dango sculpture, and non-public shuttle lifts to the 29F hotel reception.',
)

s.pin(
  GGO_SOUTH_2F_Y,
  -74.0,
  -35.0,
  'ggoParkTowerLobby',
  'mall',
  '南馆 Park Tower 2F 办公大堂',
  'Grand Green Park Tower · 2F Office Lobby',
  'グラングリーン大阪 パークタワーオフィスロビー 2F',
  '由跨中庭斜桁架天桥穿过自然面石灰石拱廊抵达的挑高办公大堂：南侧为象牙白、橡木与鼠尾草绿竖向韵律墙，北侧为石材墙面与 A/B/C 闸机办公梯厅，西端设 Famima!! 便利店。',
  'Double-height office lobby grand hall reached via the V-truss skybridge and split-face travertine portal, pairing fluted ivory-oak-sage fins with travertine A/B/C security-gated lift banks, organic curved benches, and Famima!!.',
)

s.pin(
  GGO_SOUTH_3F_Y,
  -28.0,
  24.5,
  'umekitaOnsenRen',
  'mall',
  '梅北温泉 莲 Wellbeing Park 3F 前厅',
  'Umekita Onsen Ren · 3F Public Foyer',
  'うめきた温泉 蓮 Wellbeing Park 3F',
  '位于南馆 Gate Tower 3F 的都市型健康温泉设施公共前厅，经温润橡木电梯厅与圆拱奶油灰泥门廊进入挑高绿植接待大厅；东侧露天观景台可近观面向梅北公园的暮色温水无边泳池（入馆闸机及泳池区为付费专用）。',
  'Public arrival foyer of S1 Umekita Onsen Ren on Gate Tower 3F, featuring an oak-slat lift hall, rounded cream plaster archway with backlit lotus crest, living green wall reception atrium, and open-sky park overlook onto the twilight heated infinity pool.',
)

s.pin(
  GGO_SOUTH_3F_Y,
  -20.0,
  -26.5,
  'umekitaGrandtables',
  'mall',
  'UMEKITA GRANDTABLES 3F 精致餐饮街',
  'UMEKITA GRANDTABLES · Park Tower 3F',
  'うめきたグランドテーブルズ 3F',
  '南馆 Park Tower 3F 高端餐饮长廊，汇聚炭烧鳗鱼うな富士、鮨 澤むら、RUTH’S CHRIS 牛排馆、BRIANZA OSAKA、和牛茶怀石わ美与京都祇园天妇罗圆堂六家名店。',
  'Park Tower 3F fine-dining promenade uniting six signature restaurants — Sumiyaki Unafuji, Sushi Sawamura, Ruth’s Chris Steak House, Brianza Osaka, Wagyu Cha-Kaiseki Wabi, and Kyoto Gion Tempura Endo.',
)

s.pin(
  GGO_SOUTH_3F_Y,
  -42.2,
  -0.5,
  'ggoSouth3fBridge',
  'mall',
  'Grand Green 南馆 3F 空中连桥',
  'Grand Green South · 3F V-Truss Skybridge',
  'グラングリーン大阪 南館 3F 連絡ブリッジ',
  '凌跨南馆露天中庭的全封闭斜钢桁架玻璃空中连桥，直接贯通东侧 Gate Tower 3F「うめきた温泉 蓮」与西侧 Park Tower 3F「UMEKITA GRANDTABLES」。',
  'Enclosed diagonal steel V-truss glazed skybridge spanning the South courtyard to link Gate Tower 3F (Umekita Onsen Ren) directly with Park Tower 3F (UMEKITA GRANDTABLES).',
)

// ----------------------------------------------------------------------------
// 6. Pedestrian Crowd Lanes (100% Clear of Obstacles, Lifts & Escalator Wells)
// ----------------------------------------------------------------------------

// 1F Park Tower Lanes
s.lane(0, -138.0, -20.5, -138.0, -4.0, 5) // Waldorf arrival spine (clear west of Dango plinth)
s.lane(0, -124.0, -16.0, -45.0, -23.5, 9) // Waldorf -> 1F retail promenade -> West-1 lift
s.lane(0, -54.0, -24.0, -32.0, -36.5, 6) // Lift apron -> 1F->2F escalator approach

// 2F Park Tower Lanes
s.lane(6, -64.0, -33.5, -99.0, -33.5, 10) // Office Lobby Grand Hall main sweep
s.lane(6, -49.0, -19.5, -66.0, -19.5, 5) // Split-face travertine portal tunnel straight into Grand Hall
s.lane(6, -54.5, -36.5, -54.5, -24.5, 5) // Escalator / office lobby north-south connector
s.lane(6, -48.5, -13.0, -42.0, -26.0, 5) // 2F bridge landing -> West-1 lift apron

// 3F Gate Tower, Skybridge & Park Tower Lanes
s.lane(12, -48.0, 12.2, -22.0, 11.2, 6) // Gate Tower 3F arrival & lift corridor
s.lane(12, -28.0, 12.0, -28.0, 27.2, 6) // Rounded-arch portal -> Onsen Ren reception atrium
s.lane(12, -21.0, 11.4, -8.5, 11.8, 4) // Open-sky North Viewing Terrace overlook
s.lane(12, -36.0, 10.6, -48.4, -12.0, 6) // 3F Enclosed V-Truss Skybridge
s.lane(12, -48.5, -14.0, -48.5, -38.0, 6) // Park Tower 3F Skybridge -> 2F->3F escalator top
s.lane(12, -44.0, -26.2, -10.5, -26.2, 9) // UMEKITA GRANDTABLES hero fine-dining promenade

// ----------------------------------------------------------------------------
// 7. Behind-Counter Staff (Strictly Inside Colliders) & 8 Walkable Meeting Points
// ----------------------------------------------------------------------------

function spawnAt(y: GgoSouthFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = toWorld(u, v)
  return { x, y, z, yaw: southSite.yaw + localYaw }
}

export const ggoSouthUpperStaff: readonly GgoSouthUpperStaffSpec[] = [
  // 1F Waldorf Astoria welcome concierge (inside concierge desk u in [-121.6,-118.4], v in [-4.1,-2.9])
  { ...spawnAt(0, -120.0, -3.5, pi), role: 'retail' },
  // 1F S6 Herman Miller showroom attendant (inside S6 collider u in [-66,-55], v in [-34,-28])
  { ...spawnAt(0, -60.5, -29.8, 0), role: 'retail' },
  // 2F O1 Famima!! clerk (inside O1 collider u in [-108.5,-103], v in [-42,-32])
  { ...spawnAt(6, -104.8, -37.0, halfPi), role: 'retail' },
  // 3F S1 Umekita Onsen Ren receptionists (inside honed limestone desk u in [-34.5,-26.5], v in [29.2,31.2])
  { ...spawnAt(12, -32.2, 30.2, pi), role: 'retail' },
  { ...spawnAt(12, -28.8, 30.2, pi), role: 'retail' },
  // 3F UMEKITA GRANDTABLES fine-dining hosts (strictly inside S4, S6, S5 colliders)
  { ...spawnAt(12, -10.0, -20.8, pi), role: 'food' },
  { ...spawnAt(12, -18.0, -32.8, 0), role: 'food' },
  { ...spawnAt(12, -5.8, -35.0, -halfPi), role: 'food' },
] as const

export const ggoSouthUpperMeetingPoints: readonly Spawn[] = [
  spawnAt(0, -132.0, -15.5, 0), // 1F Waldorf Astoria Arrival Foyer
  spawnAt(0, -54.0, -23.0, pi), // 1F Park Tower Concourse near lift & shops
  spawnAt(6, -74.0, -35.0, -halfPi), // 2F Park Tower Office Lobby Grand Hall
  spawnAt(6, -49.0, -19.5, -halfPi), // 2F Bridge landing / Limestone tunnel threshold
  spawnAt(12, -28.0, 24.5, 0), // 3F S1 Umekita Onsen Ren Reception Foyer
  spawnAt(12, -11.0, 12.0, 0), // 3F S1 Ren Open-Sky North Pool Overlook Terrace
  spawnAt(12, -42.2, -0.5, -2.63), // 3F South V-Truss Skybridge center
  spawnAt(12, -20.0, -26.5, halfPi), // 3F UMEKITA GRANDTABLES fine-dining promenade
] as const

// ----------------------------------------------------------------------------
// 8. Camera Ceilings (World Coords — ZERO Ceiling Over S1 Ren Open-Sky Pool!)
// ----------------------------------------------------------------------------

export const ggoSouthUpperCameraCeilings: readonly GgoSouthUpperCameraCeiling[] = [
  {
    id: 'ggoParkTower1fCeiling',
    y: GGO_SOUTH_1F_Y,
    clear: 5.15,
    top: 6.0,
    outline: ringToWorld(parkTower),
    holes: [],
    ramps: ggoPark1fEscalatorRamps,
  },
  {
    id: 'ggoParkTower2fCeiling',
    y: GGO_SOUTH_2F_Y,
    clear: 5.05,
    top: 12.0,
    outline: ringToWorld(parkTower),
    holes: [],
    ramps: ggoPark2fEscalatorRamps,
  },
  {
    // Strictly u <= -19.4 indoor S1 Ren foyer ONLY — leaves NE/east North Viewing
    // Terrace & Outdoor Heated Infinity Pool 100% OPEN SKY for upward camera views!
    id: 'ggoGateTower3fRenIndoorCeiling',
    y: GGO_SOUTH_3F_Y,
    clear: 5.1,
    top: 18.0,
    outline: ringToWorld(GGO_GATE_3F_INDOOR_OUTLINE),
    holes: [],
    ramps: [],
  },
  {
    id: 'ggoParkTower3fCeiling',
    y: GGO_SOUTH_3F_Y,
    clear: 5.1,
    top: 19.5,
    outline: ringToWorld(GGO_PARK_3F_OUTLINE),
    holes: [],
    ramps: [],
  },
  {
    id: 'ggoSouth3fBridgeCeiling',
    y: GGO_SOUTH_3F_Y,
    clear: 4.95,
    top: 17.6,
    outline: ringToWorld(GGO_SOUTH_3F_BRIDGE_SHELL),
    holes: [],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 9. Eight Curated 4K Survey Spots (World Coordinates, Verified Clear Booms)
// ----------------------------------------------------------------------------

function spotAt(
  name: string,
  y: GgoSouthFloorY,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch: number,
  d: number,
): SurveySpot {
  const [x, z] = toWorld(u, v)
  const [tx, tz] = toWorld(tu, tv)
  return [name, Number(x.toFixed(2)), y, Number(z.toFixed(2)), Number(tx.toFixed(2)), Number(tz.toFixed(2)), pitch, d]
}

export const ggoSouthUpperSurveySpots: readonly SurveySpot[] = [
  spotAt('ggo-waldorf-1f', 0, -129.4, -31.0, -132.5, -5.0, -0.05, 2.8),
  spotAt('ggo-park-1f-concourse', 0, -36.5, -21.5, -64.0, -29.5, -0.02, 3.0),
  spotAt('ggo-park-2f-office-lobby', 6, -64.0, -32.0, -98.0, -32.0, -0.03, 3.2),
  spotAt('ggo-south-2f-bridge', 6, -40.5, 2.5, -48.5, -15.0, -0.02, 3.0),
  spotAt('ggo-3f-onsen-ren-foyer', 12, -27.5, 12.2, -29.2, 31.0, -0.03, 2.8),
  spotAt('ggo-3f-onsen-ren-pool-sky', 12, -9.5, 13.2, -11.2, 30.0, -0.08, 2.4),
  spotAt('ggo-3f-skybridge', 12, -40.0, 3.5, -48.5, -14.0, -0.02, 3.0),
  spotAt('ggo-3f-grandtables', 12, -35.5, -26.5, -10.0, -26.5, -0.02, 3.0),
] as const

// Canonical aliases matching Phase 1-2 district layout conventions
export const ggoSouthUpperAreas: readonly Area[] = ggoSouthUpperPlan.areas
export const ggoSouthUpperObstacles: readonly Rect[] = ggoSouthUpperPlan.fixtures
export const ggoSouthUpperRamps: readonly Ramp[] = ggoSouthUpperPlan.ramps
export const ggoSouthUpperLanes: readonly Lane[] = ggoSouthUpperPlan.lanes
export const ggoSouthUpperPlaces: readonly Place[] = ggoSouthUpperPlan.pins
