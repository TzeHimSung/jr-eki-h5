import {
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
import { hoshi } from './linksLayout.ts'
import {
  LINKS_CEIL_SPECS,
  LINKS_LEVELS,
  RESPIRE_8F_9F_RAMPS,
  RESPIRE_9F_INDOOR_OUTLINE,
  RESPIRE_9F_PODIUM_OUTLINE,
  RESPIRE_9F_WALK_OUTLINE,
  hoshiPoint,
  inRespireIndoorOutline,
  inRespireWalkOutline,
} from './linksUpperCore.ts'

// ============================================================================
// Wave 2 Part C — Hotel Hankyu RESPIRE OSAKA 9F (y = 33.0)
//   - 735 m² Japanese-Modern Main Sky Lobby (Front Desk, 4 Monumental Fluted
//     Bronze Columns, Crimson Concierge Drum, Modular Lounge Sofas, Self
//     Check-In Kiosks, Non-Enterable 12F-35F Guest Lift Gallery, 8F<->9F
//     Escalator, SW Shuttle Lift Vestibule)
//   - 560 m² Grigliato CUOCA Italian Wood-Fired Restaurant (Open Show Kitchen,
//     Wood-Fired Oven, Wine Cellar Screens, Walk-In Garden-View Dining)
//   - East Banquet Room (Non-Enterable) & Walkable North Garden Foyer
//   - U-Shaped Open-Air Illuminated Japanese Sky Garden (West, North & East
//     — 100% OPEN SKY, ZERO CEILING, 4 Wide 3.6 m Open Garden Doors)
//
// Pure Node-safe geometry & collision contract (ZERO Three.js / Canvas / DOM;
// directly runnable under Node 24 --experimental-strip-types).
// Verified against 2026-12-15 18:18 JST official floor map & dated photos in
// references/osaka/03_east-hankyu-chayamachi/links-yodobashi/.
// ============================================================================

export { RESPIRE_9F_INDOOR_OUTLINE }

const pi = Math.PI
const halfPi = pi / 2

export const RESPIRE_9F_Y = LINKS_LEVELS.F9 // 33
export const RESPIRE_9F_CEIL_Y = LINKS_CEIL_SPECS.F9.ceilY // 38.4
export const RESPIRE_9F_HEIGHT = RESPIRE_9F_CEIL_Y - RESPIRE_9F_Y // 5.4

/** Local v coordinate separating North Window Timber Gallery from Main Lobby/CUOCA stone floor. */
export const RESPIRE_9F_GALLERY_SPLIT_V = -6.55

/** Exact floor cutout around the 8F <-> 9F dedicated hotel escalator well (hoshi UV). */
export const RESPIRE_9F_ESC_WELL_UV = {
  u0: -13.35,
  u1: -3.65,
  v0: -9.8,
  v1: -6.65,
} as const

export type BoxUV = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type RespireStaffSpec = Spawn & {
  readonly role: 'retail' | 'food'
}

export type RespireCameraCeiling = {
  readonly id: string
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly holes: Point[][]
  readonly ramps: readonly Ramp[]
}

export type RespireCurtainSegmentSpec = {
  readonly id: string
  readonly side: 'west' | 'north' | 'east'
  readonly kind: 'glass' | 'door' | 'solidWall'
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly labelJp?: string
  readonly labelEn?: string
}

export type RespireColumnSpec = {
  readonly id: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly artSide: 'west' | 'east'
  readonly artTheme: 'plum' | 'maple' | 'bamboo' | 'goldWave'
  readonly lanternCorner: readonly [du: number, dv: number]
}

export type RespireLoungeSofaSpec = {
  readonly id: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly rugRadius: number
  readonly palette: 'crimson' | 'plum' | 'terracotta'
}

export type RespireDiningTableSpec = {
  readonly id: string
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  readonly row: 'north' | 'south'
}

export type RespireGardenBedSpec = {
  readonly id: string
  readonly zone: 'north' | 'west' | 'east'
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly curbH: number
  readonly treeCount: number
  readonly mapleKind: number
  readonly seed: number
  readonly isIsland?: boolean
}

export type RespireGardenBenchSpec = {
  readonly id: string
  readonly u: number
  readonly v: number
  readonly length: number
  readonly depth: number
  /** Local gaze yaw in hoshi frame: 0 = +v (south), pi = -v (north), +pi/2 = +u (east), -pi/2 = -u (west). */
  readonly localYaw: number
  readonly seatCount: number
}

export type RespireLanternSpec = {
  readonly id: string
  readonly u: number
  readonly v: number
  readonly scale?: number
}

// ----------------------------------------------------------------------------
// 1. Outdoor Ambience Switch & Disjoint Surface Polygons (Zero Overlap)
// ----------------------------------------------------------------------------

/**
 * Returns true when world point (x, z) lies inside the U-shaped open-air
 * Japanese Sky Garden on 9F (walkable outline minus indoor climate envelope).
 */
export function isRespire9fOutdoor(x: number, z: number): boolean {
  return inRespireWalkOutline(x, z) && !inRespireIndoorOutline(x, z)
}

/**
 * Single non-hole polygon for the U-shaped Open-Air Japanese Sky Garden
 * (RESPIRE_9F_WALK_OUTLINE \ RESPIRE_9F_INDOOR_OUTLINE) — zero overlap with
 * indoor floor finishes and zero self-intersecting hole edges.
 */
export const RESPIRE_9F_GARDEN_OUTLINE: readonly Point[] = [
  hoshiPoint(42.2, 10.3),
  hoshiPoint(53.2, 10.3),
  hoshiPoint(54.0, 8.0),
  hoshiPoint(58.0, 4.8),
  hoshiPoint(60.6, 1.5),
  hoshiPoint(61.4, -2.5),
  hoshiPoint(61.1, -6.2),
  hoshiPoint(59.6, -9.8),
  hoshiPoint(56.4, -13.6),
  hoshiPoint(53.0, -15.2),
  hoshiPoint(48.5, -15.5),
  hoshiPoint(-48.5, -15.4),
  hoshiPoint(-52.8, -14.8),
  hoshiPoint(-55.2, -13.0),
  hoshiPoint(-57.3, -8.5),
  hoshiPoint(-58.2, -2.6),
  hoshiPoint(-58.4, 4.4),
  hoshiPoint(-57.2, 10.2),
  hoshiPoint(-41.2, 10.2),
  hoshiPoint(-41.2, -11.2),
  hoshiPoint(42.2, -11.2),
]

/**
 * Non-walkable South Mechanical Terrace polygon covering the portion of
 * RESPIRE_9F_PODIUM_OUTLINE south of RESPIRE_9F_WALK_OUTLINE so no bare slab
 * edge is visible from the garden, lobby, or neighboring Umeda skyscrapers.
 */
export const RESPIRE_9F_MECH_TERRACE_OUTLINE: readonly Point[] = [
  hoshiPoint(-57.2, 10.25),
  RESPIRE_9F_PODIUM_OUTLINE[16],
  RESPIRE_9F_PODIUM_OUTLINE[17],
  RESPIRE_9F_PODIUM_OUTLINE[18],
  RESPIRE_9F_PODIUM_OUTLINE[19],
  RESPIRE_9F_PODIUM_OUTLINE[20],
  RESPIRE_9F_PODIUM_OUTLINE[21],
  hoshiPoint(53.2, 10.35),
  hoshiPoint(42.2, 10.35),
  hoshiPoint(-35.15, 10.35),
  hoshiPoint(-35.15, 20.05),
  hoshiPoint(-43.05, 20.05),
  hoshiPoint(-43.05, 10.25),
]

// ----------------------------------------------------------------------------
// 2. Perimeter Glazing & 4 Wide Open 3.6 m Garden Doors
// ----------------------------------------------------------------------------

export const RESPIRE_9F_CURTAIN_WALLS: readonly RespireCurtainSegmentSpec[] = [
  // West Glass Curtain Wall (u = -41.2, v in [-11.2, 10.3])
  { id: 'curtainW_N', side: 'west', kind: 'glass', u0: -41.3, u1: -41.1, v0: -11.2, v1: -3.8 },
  {
    id: 'doorGardenWest',
    side: 'west',
    kind: 'door',
    u0: -41.3,
    u1: -41.1,
    v0: -3.8,
    v1: -0.2,
    labelJp: '日本庭園（西）',
    labelEn: 'JAPANESE GARDEN WEST',
  },
  { id: 'curtainW_S', side: 'west', kind: 'glass', u0: -41.3, u1: -41.1, v0: -0.2, v1: 10.15 },

  // North Glass Curtain Wall (v = -11.2, u in [-41.2, 42.2])
  { id: 'curtainN_W', side: 'north', kind: 'glass', u0: -41.2, u1: -21.5, v0: -11.3, v1: -11.1 },
  {
    id: 'doorGardenNorthLobby',
    side: 'north',
    kind: 'door',
    u0: -21.5,
    u1: -17.9,
    v0: -11.3,
    v1: -11.1,
    labelJp: '日本庭園',
    labelEn: 'JAPANESE GARDEN',
  },
  { id: 'curtainN_Mid', side: 'north', kind: 'glass', u0: -17.9, u1: 14.0, v0: -11.3, v1: -11.1 },
  {
    id: 'doorGardenNorthCuoca',
    side: 'north',
    kind: 'door',
    u0: 14.0,
    u1: 17.6,
    v0: -11.3,
    v1: -11.1,
    labelJp: '日本庭園・テラス',
    labelEn: 'GARDEN WALK',
  },
  { id: 'curtainN_E', side: 'north', kind: 'glass', u0: 17.6, u1: 42.2, v0: -11.3, v1: -11.1 },

  // East Glass Curtain Wall (u = 42.2, v in [-11.2, 10.3])
  { id: 'curtainE_N', side: 'east', kind: 'glass', u0: 42.1, u1: 42.3, v0: -11.2, v1: -8.5 },
  {
    id: 'doorGardenEast',
    side: 'east',
    kind: 'door',
    u0: 42.1,
    u1: 42.3,
    v0: -8.5,
    v1: -4.9,
    labelJp: '日本庭園（東）',
    labelEn: 'JAPANESE GARDEN EAST',
  },
  { id: 'curtainE_Mid', side: 'east', kind: 'glass', u0: 42.1, u1: 42.3, v0: -4.9, v1: -1.8 },
  // Solid banquet backing along east flank v in [-1.8, 10.3]
  { id: 'curtainE_Banquet', side: 'east', kind: 'solidWall', u0: 42.1, u1: 42.3, v0: -1.8, v1: 10.3 },
]

// ----------------------------------------------------------------------------
// 3. Main Sky Lobby Architectural & Furniture Specs
// ----------------------------------------------------------------------------

// 4 signature monumental fluted bronze bevelled columns aligned at v = -3.6.
// Columns 3 (u = -17.2) & 4 (u = -1.8) frame the 8F<->9F escalator (u in [-13,-4],
// v = -8.2) cleanly while staying strictly outside LINKS_CLEAR_BOXES.respireEsc
// and preserving >= 2.25 m clear walkable aisle south of the escalator!
export const RESPIRE_9F_COLUMNS: readonly RespireColumnSpec[] = [
  { id: 'col1', u: -34.0, v: -3.6, w: 2.1, d: 1.7, artSide: 'west', artTheme: 'plum', lanternCorner: [1.3, 0.55] },
  { id: 'col2', u: -25.8, v: -3.6, w: 2.1, d: 1.7, artSide: 'west', artTheme: 'maple', lanternCorner: [1.3, 0.55] },
  { id: 'col3', u: -17.2, v: -3.6, w: 2.1, d: 1.7, artSide: 'west', artTheme: 'bamboo', lanternCorner: [-1.3, 0.55] },
  { id: 'col4', u: -1.8, v: -3.6, w: 2.1, d: 1.7, artSide: 'east', artTheme: 'goldWave', lanternCorner: [-1.3, 0.55] },
]

export const RESPIRE_9F_CONCIERGE_DRUM = {
  id: 'conciergeDrum',
  u: -37.2,
  v: -6.8,
  radius: 1.2,
  height: 0.92,
} as const

export const RESPIRE_9F_FRONT_DESK = {
  id: 'frontDesk',
  /** Full recessed architectural niche including side cheeks. */
  u0: -33.0,
  u1: -15.0,
  v0: 6.18,
  v1: 10.24,
  /** Main check-in counter bar + flush front luggage stands (solid collider; staff stand behind at v = 8.45). */
  counter: { u0: -32.4, u1: -15.6, v0: 6.18, v1: 7.55 } as BoxUV,
  rearWall: { u0: -32.4, u1: -15.6, v0: 9.75, v1: 10.24 } as BoxUV,
  westCheek: { u0: -33.0, u1: -32.4, v0: 6.6, v1: 10.24 } as BoxUV,
  eastCheek: { u0: -15.6, u1: -15.0, v0: 6.6, v1: 10.24 } as BoxUV,
  /** Check-in stanchion accent bays flanking a 5.0 m wide open central check-in approach. */
  stanchionRuns: [
    { u0: -30.2, u1: -26.4, v: 5.25 },
    { u0: -21.6, u1: -17.8, v: 5.25 },
  ] as readonly { readonly u0: number; readonly u1: number; readonly v: number }[],
} as const

export const RESPIRE_9F_SELF_CHECKIN: BoxUV = {
  u0: -14.6,
  u1: -11.4,
  v0: 8.6,
  v1: 10.2,
}

export const RESPIRE_9F_GUEST_LIFTS = {
  id: 'guestLiftBank',
  /** Single solid non-enterable block covering the recessed 8-door 12F-35F guest lift alcove. */
  u0: -10.6,
  u1: -1.2,
  v0: 5.2,
  v1: 10.2,
  alcoveU0: -7.5,
  alcoveU1: -4.3,
} as const

export const RESPIRE_9F_RESTROOM_WALL: BoxUV = {
  u0: -1.2,
  u1: 1.4,
  v0: 7.4,
  v1: 10.2,
}

export const RESPIRE_9F_LOUNGE_SOFAS: readonly RespireLoungeSofaSpec[] = [
  { id: 'loungeWest', u: -27.5, v: 0.7, w: 4.2, d: 1.8, rugRadius: 3.05, palette: 'plum' },
  { id: 'loungeCenter', u: -19.5, v: 0.7, w: 4.2, d: 1.8, rugRadius: 3.05, palette: 'crimson' },
  { id: 'loungeEast', u: -11.5, v: 0.7, w: 4.2, d: 1.8, rugRadius: 3.05, palette: 'terracotta' },
]

export const RESPIRE_9F_NORTH_WINDOW_BENCH = {
  id: 'lobbyWindowBench',
  u: -30.5,
  v: -10.52,
  length: 3.2,
  depth: 0.68,
  seatCount: 2,
} as const

// ----------------------------------------------------------------------------
// 4. Grigliato CUOCA Italian Wood-Fired Restaurant & East Banquet / Foyer
// ----------------------------------------------------------------------------

// Portal from Lobby -> CUOCA leaves u = 1.5, v in [-5.0, +2.0] (7.0 m wide!)
// AND north window gallery v in [-11.0, -7.5] (3.5 m wide!) 100% open.
export const RESPIRE_9F_CUOCA_SCREENS = {
  /** Signature rounded-corner dark-bronze & marble glass pavilion pier north of entry. */
  nwCornerPavilion: { u0: 1.5, u1: 2.9, v0: -7.4, v1: -5.2 } as BoxUV,
  /** South glazed bronze partition with vertical Grigliato CUOCA brand sign. */
  swGlassPartition: { u0: 1.5, u1: 2.4, v0: 2.2, v1: 9.9 } as BoxUV,
  /** Compact walnut host stand tucked right inside southern threshold. */
  hostStand: { u0: 2.6, u1: 3.5, v0: 1.5, v1: 2.3 } as BoxUV,
  /** Tall walnut & backlit wine-cellar screen separating CUOCA from Banquet Hall. */
  eastWineWall: { u0: 27.3, u1: 28.1, v0: -2.0, v1: 10.2 } as BoxUV,
} as const

export const RESPIRE_9F_CUOCA_KITCHEN = {
  u0: 5.0,
  u1: 25.5,
  v0: 6.2,
  v1: 10.24,
  counter: { u0: 5.0, u1: 25.5, v0: 6.2, v1: 7.4 } as BoxUV,
  westCheek: { u0: 5.0, u1: 5.8, v0: 6.2, v1: 10.24 } as BoxUV,
  eastCheek: { u0: 24.7, u1: 25.5, v0: 6.2, v1: 10.24 } as BoxUV,
  ovenBlock: { u0: 12.4, u1: 18.0, v0: 8.65, v1: 10.24 } as BoxUV,
  westWineBack: { u0: 5.8, u1: 12.4, v0: 9.65, v1: 10.24 } as BoxUV,
  eastWineBack: { u0: 18.0, u1: 24.7, v0: 9.65, v1: 10.24 } as BoxUV,
  ovenU: 15.2,
  ovenW: 5.4,
} as const

// 8 warm walnut dining tables leaving wide >= 2.4 m aisles and a clear 4.0 m
// north-south garden corridor aligned with the North CUOCA Garden Door (u in [14.0, 17.6]).
export const RESPIRE_9F_CUOCA_TABLES: readonly RespireDiningTableSpec[] = [
  { id: 'cuocaN1', u: 6.4, v: -5.0, w: 1.5, d: 1.1, row: 'north' },
  { id: 'cuocaN2', u: 10.6, v: -5.0, w: 1.5, d: 1.1, row: 'north' },
  { id: 'cuocaN3', u: 20.6, v: -5.0, w: 1.5, d: 1.1, row: 'north' },
  { id: 'cuocaN4', u: 24.6, v: -5.0, w: 1.5, d: 1.1, row: 'north' },
  { id: 'cuocaS1', u: 6.4, v: 2.0, w: 1.5, d: 1.1, row: 'south' },
  { id: 'cuocaS2', u: 10.6, v: 2.0, w: 1.5, d: 1.1, row: 'south' },
  { id: 'cuocaS3', u: 20.6, v: 2.0, w: 1.5, d: 1.1, row: 'south' },
  { id: 'cuocaS4', u: 24.6, v: 2.0, w: 1.5, d: 1.1, row: 'south' },
]

export const RESPIRE_9F_BANQUET_HALL = {
  id: 'banquetHall',
  u0: 28.4,
  u1: 41.9,
  v0: -1.8,
  v1: 10.2,
  doubleDoorUs: [32.0, 38.2] as readonly number[],
} as const

export const RESPIRE_9F_FOYER_CONSOLE: BoxUV = {
  u0: 33.7,
  u1: 36.3,
  v0: -2.65,
  v1: -1.95,
}

export const RESPIRE_9F_FOYER_BENCH = {
  id: 'foyerBench',
  u: 34.5,
  v: -10.45,
  length: 2.6,
  depth: 0.72,
  seatCount: 2,
} as const

// ----------------------------------------------------------------------------
// 5. U-Shaped Open-Air Illuminated Japanese Sky Garden Specs
// ----------------------------------------------------------------------------

// All beds stay strictly inside RESPIRE_9F_WALK_OUTLINE and preserve a continuous
// >= 2.3 m flagstone walking path around the entire West -> North -> East U-garden
// and through all 4 open garden doors!
export const RESPIRE_9F_GARDEN_BEDS: readonly RespireGardenBedSpec[] = [
  // North outer perimeter raised beds (v in [-15.10, -14.22]; leaves v in [-14.20, -11.20] = 3.0 m clear!)
  { id: 'bedN1', zone: 'north', u0: -46.0, u1: -33.5, v0: -15.1, v1: -14.22, curbH: 0.34, treeCount: 3, mapleKind: 1, seed: 9011 },
  { id: 'bedN2', zone: 'north', u0: -31.5, u1: -19.0, v0: -15.1, v1: -14.22, curbH: 0.34, treeCount: 3, mapleKind: 2, seed: 9012 },
  { id: 'bedN3', zone: 'north', u0: -17.0, u1: -8.2, v0: -15.1, v1: -14.22, curbH: 0.34, treeCount: 3, mapleKind: 0, seed: 9013 },
  { id: 'bedN4', zone: 'north', u0: -1.6, u1: 12.5, v0: -15.1, v1: -14.22, curbH: 0.34, treeCount: 3, mapleKind: 1, seed: 9014 },
  { id: 'bedN5', zone: 'north', u0: 15.0, u1: 28.5, v0: -15.1, v1: -14.22, curbH: 0.34, treeCount: 3, mapleKind: 3, seed: 9015 },
  { id: 'bedN6', zone: 'north', u0: 31.0, u1: 45.5, v0: -15.1, v1: -14.22, curbH: 0.34, treeCount: 3, mapleKind: 2, seed: 9016 },

  // West Plaza perimeter groves & sculptural Japanese maple centerpiece island
  { id: 'bedW_NW', zone: 'west', u0: -55.4, u1: -52.8, v0: -10.5, v1: -4.2, curbH: 0.38, treeCount: 3, mapleKind: 1, seed: 9021 },
  { id: 'bedW_Mid', zone: 'west', u0: -56.8, u1: -53.6, v0: -2.4, v1: 4.4, curbH: 0.38, treeCount: 3, mapleKind: 2, seed: 9022 },
  { id: 'bedW_SW', zone: 'west', u0: -55.2, u1: -45.4, v0: 6.8, v1: 9.4, curbH: 0.38, treeCount: 3, mapleKind: 0, seed: 9023 },
  {
    id: 'bedW_Island',
    zone: 'west',
    u0: -50.2,
    u1: -46.8,
    v0: -7.4,
    v1: -4.2,
    curbH: 0.36,
    treeCount: 2,
    mapleKind: 1,
    seed: 9024,
    isIsland: true,
  },

  // East Courtyard perimeter groves & sculptural Japanese maple centerpiece island
  { id: 'bedE_NE', zone: 'east', u0: 54.0, u1: 57.6, v0: -11.4, v1: -5.6, curbH: 0.38, treeCount: 3, mapleKind: 2, seed: 9031 },
  { id: 'bedE_Mid', zone: 'east', u0: 55.6, u1: 59.4, v0: -3.8, v1: 2.2, curbH: 0.38, treeCount: 3, mapleKind: 1, seed: 9032 },
  { id: 'bedE_SE', zone: 'east', u0: 46.0, u1: 53.0, v0: 6.8, v1: 9.4, curbH: 0.38, treeCount: 3, mapleKind: 0, seed: 9033 },
  {
    id: 'bedE_Island',
    zone: 'east',
    u0: 48.2,
    u1: 51.8,
    v0: 0.4,
    v1: 3.6,
    curbH: 0.36,
    treeCount: 2,
    mapleKind: 1,
    seed: 9034,
    isIsland: true,
  },
]

export const RESPIRE_9F_GARDEN_BENCHES: readonly RespireGardenBenchSpec[] = [
  // West Garden Plaza benches (facing into open sunlit/illuminated stone courtyard)
  { id: 'benchW1', u: -44.0, v: 3.4, length: 2.6, depth: 0.68, localYaw: -halfPi, seatCount: 2 },
  { id: 'benchW2', u: -50.8, v: 2.6, length: 2.6, depth: 0.68, localYaw: halfPi, seatCount: 2 },
  // East Garden Courtyard benches
  { id: 'benchE1', u: 44.5, v: -1.6, length: 2.6, depth: 0.68, localYaw: halfPi, seatCount: 2 },
  { id: 'benchE2', u: 45.2, v: 4.5, length: 2.6, depth: 0.68, localYaw: pi, seatCount: 2 },
]

// 22 warm 2700K Japanese stone/bronze path lanterns (行灯) nestled strictly along
// planting-bed curb borders (NEVER intruding into the >= 2.3 m flagstone promenade).
export const RESPIRE_9F_GARDEN_LANTERNS: readonly RespireLanternSpec[] = [
  // North garden walk lanterns (tucked cleanly along north bed curb edge v = -13.98)
  { id: 'lanN1', u: -44.5, v: -13.98 },
  { id: 'lanN2', u: -35.0, v: -13.98 },
  { id: 'lanN3', u: -25.5, v: -13.98 },
  { id: 'lanN4', u: -16.0, v: -13.98 },
  { id: 'lanN5', u: -8.6, v: -13.98 },
  { id: 'lanN6', u: -1.2, v: -13.98 },
  { id: 'lanN7', u: 7.5, v: -13.98 },
  { id: 'lanN8', u: 18.5, v: -13.98 },
  { id: 'lanN9', u: 28.5, v: -13.98 },
  { id: 'lanN10', u: 40.5, v: -13.98 },
  // West plaza lanterns (hugging bed curbs)
  { id: 'lanW1', u: -52.5, v: -9.0 },
  { id: 'lanW2', u: -52.5, v: -5.2 },
  { id: 'lanW3', u: -53.2, v: -0.5 },
  { id: 'lanW4', u: -53.2, v: 3.4 },
  { id: 'lanW5', u: -49.5, v: 6.5 },
  { id: 'lanW6', u: -46.5, v: -4.0 },
  // East courtyard lanterns (hugging bed curbs)
  { id: 'lanE1', u: 53.7, v: -10.2 },
  { id: 'lanE2', u: 53.7, v: -6.4 },
  { id: 'lanE3', u: 55.2, v: -2.0 },
  { id: 'lanE4', u: 55.2, v: 1.6 },
  { id: 'lanE5', u: 49.5, v: 6.5 },
  { id: 'lanE6', u: 47.9, v: 0.6 },
]

// White river-pebble border strips (玉砂利) hugging the exterior glass facade base
// strictly between the 4 wide open garden doors (purely visual at floor + 0.050 m).
export const RESPIRE_9F_PEBBLE_STRIPS: readonly BoxUV[] = [
  // West facade base
  { u0: -41.78, u1: -41.28, v0: -11.0, v1: -4.0 },
  { u0: -41.78, u1: -41.28, v0: 0.0, v1: 9.8 },
  // North facade base
  { u0: -41.0, u1: -21.7, v0: -11.78, v1: -11.28 },
  { u0: -17.7, u1: 13.8, v0: -11.78, v1: -11.28 },
  { u0: 17.8, u1: 42.0, v0: -11.78, v1: -11.28 },
  // East facade base
  { u0: 42.28, u1: 42.78, v0: -11.0, v1: -8.7 },
  { u0: 42.28, u1: 42.78, v0: -4.7, v1: 9.8 },
]

// ----------------------------------------------------------------------------
// 6. Floorplan Assembly, Colliders, Escalator, Interactive Seats & Pins
// ----------------------------------------------------------------------------

export const linksRespirePlan = floorplan()
export const linksRespireSeats: Seat[] = []

const worldPlan = linksRespirePlan.at()
const h = linksRespirePlan.at(hoshi)

// A. Walkable 9F slab (entire U-shaped Japanese Garden + Sky Lobby + CUOCA + Foyer + SW Lift Vestibule)
worldPlan.polygon(RESPIRE_9F_Y, RESPIRE_9F_WALK_OUTLINE as Point[], 'gallery')

// B. Dedicated 8F <-> 9F Hotel Escalator (registered via paired stairs; engine builds landing rails!)
export const linksRespireEscalatorRamps: Ramp[] = []
for (const r of RESPIRE_8F_9F_RAMPS) {
  const flight = worldPlan.stairs(
    r.fromY,
    r.x0,
    r.z0,
    r.x1,
    r.z1,
    r.w,
    r.paired ? 'pair' : true,
    r.toY - r.fromY,
  )
  if (r.direction) flight.direction = r.direction
  linksRespireEscalatorRamps.push(flight)
}

function addBlockUV(box: BoxUV, height: number) {
  h.block(
    RESPIRE_9F_Y,
    (box.u0 + box.u1) * 0.5,
    (box.v0 + box.v1) * 0.5,
    box.u1 - box.u0,
    box.v1 - box.v0,
    0,
    height,
  )
}

// C. Perimeter glazing colliders (SKIP all 4 wide open 3.6 m garden doors!)
for (const seg of RESPIRE_9F_CURTAIN_WALLS) {
  if (seg.kind === 'door') continue
  addBlockUV(seg, RESPIRE_9F_HEIGHT)
}
// SW Garden <-> SW Shuttle Lift Vestibule step return wall (u in [-42.95, -41.1], v in [10.22, 10.50])
addBlockUV({ u0: -42.95, u1: -41.1, v0: 10.22, v1: 10.5 }, RESPIRE_9F_HEIGHT)

// D. Main Sky Lobby colliders (4 fluted columns + adjacent vertical floor lanterns)
for (const col of RESPIRE_9F_COLUMNS) {
  h.block(RESPIRE_9F_Y, col.u, col.v, col.w, col.d, 0, RESPIRE_9F_HEIGHT)
  h.block(
    RESPIRE_9F_Y,
    col.u + col.lanternCorner[0],
    col.v + col.lanternCorner[1],
    0.42,
    0.42,
    0,
    1.16,
  )
}

// Circular crimson concierge / brochure drum
h.block(
  RESPIRE_9F_Y,
  RESPIRE_9F_CONCIERGE_DRUM.u,
  RESPIRE_9F_CONCIERGE_DRUM.v,
  RESPIRE_9F_CONCIERGE_DRUM.radius * 2,
  RESPIRE_9F_CONCIERGE_DRUM.radius * 2,
  0,
  RESPIRE_9F_CONCIERGE_DRUM.height,
)

// Front Desk counter + side enclosure cheeks + rear backlit mural wall + non-public staff pocket collider
addBlockUV(RESPIRE_9F_FRONT_DESK.counter, 1.12)
addBlockUV({ u0: -32.4, u1: -15.6, v0: 7.55, v1: 9.75 }, 0.95)
addBlockUV(RESPIRE_9F_FRONT_DESK.rearWall, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_FRONT_DESK.westCheek, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_FRONT_DESK.eastCheek, RESPIRE_9F_HEIGHT)
// Stanchion check-in accent bars (short 3.8 m ribbons flanking 5.0 m wide open central check-in gap)
for (const run of RESPIRE_9F_FRONT_DESK.stanchionRuns) {
  h.block(RESPIRE_9F_Y, (run.u0 + run.u1) * 0.5, run.v, run.u1 - run.u0 + 0.3, 0.32, 0, 0.96)
}

// Self-check-in kiosk bank
addBlockUV(RESPIRE_9F_SELF_CHECKIN, 1.75)

// Non-enterable 12F-35F Guest Room Lift Bank (single solid block!)
addBlockUV(RESPIRE_9F_GUEST_LIFTS, RESPIRE_9F_HEIGHT)

// Restroom / Smoking alcove backing wall
addBlockUV(RESPIRE_9F_RESTROOM_WALL, RESPIRE_9F_HEIGHT)

// Lobby modular lounge sofas + flanking round side tables + 12 interactive seats
for (const sofa of RESPIRE_9F_LOUNGE_SOFAS) {
  h.block(RESPIRE_9F_Y, sofa.u, sofa.v, sofa.w, sofa.d, 0, 0.88)
  for (const su of [-1, 1] as const) {
    h.block(RESPIRE_9F_Y, sofa.u + su * (sofa.w * 0.5 + 0.36), sofa.v, 0.52, 0.52, 0, 0.62)
  }
  const seatOffsets = [-1.15, 1.15] as const
  for (let i = 0; i < seatOffsets.length; i++) {
    const su = sofa.u + seatOffsets[i]
    // North-facing (-v) seat overlooking the Japanese garden
    linksRespireSeats.push(
      chair(hoshi, `${sofa.id}:n${i}`, RESPIRE_9F_Y, su, sofa.v - 0.45, pi, 0.45, su, sofa.v - sofa.d * 0.5 - 0.65),
    )
    // South-facing (+v) seat facing the warm Front Desk & plum-blossom mural
    linksRespireSeats.push(
      chair(hoshi, `${sofa.id}:s${i}`, RESPIRE_9F_Y, su, sofa.v + 0.45, 0, 0.45, su, sofa.v + sofa.d * 0.5 + 0.65),
    )
  }
}

// North window low oak viewing bench + 2 seats facing south/garden
h.block(
  RESPIRE_9F_Y,
  RESPIRE_9F_NORTH_WINDOW_BENCH.u,
  RESPIRE_9F_NORTH_WINDOW_BENCH.v,
  RESPIRE_9F_NORTH_WINDOW_BENCH.length,
  RESPIRE_9F_NORTH_WINDOW_BENCH.depth,
  0,
  0.46,
)
for (const [i, du] of [-0.75, 0.75].entries()) {
  const su = RESPIRE_9F_NORTH_WINDOW_BENCH.u + du
  linksRespireSeats.push(
    chair(
      hoshi,
      `${RESPIRE_9F_NORTH_WINDOW_BENCH.id}:${i}`,
      RESPIRE_9F_Y,
      su,
      RESPIRE_9F_NORTH_WINDOW_BENCH.v + 0.08,
      0,
      0.46,
      su,
      RESPIRE_9F_NORTH_WINDOW_BENCH.v + RESPIRE_9F_NORTH_WINDOW_BENCH.depth * 0.5 + 0.62,
    ),
  )
}

// E. Grigliato CUOCA colliders & 16 interactive dining seats
addBlockUV(RESPIRE_9F_CUOCA_SCREENS.nwCornerPavilion, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_CUOCA_SCREENS.swGlassPartition, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_CUOCA_SCREENS.hostStand, 1.12)
addBlockUV(RESPIRE_9F_CUOCA_SCREENS.eastWineWall, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_CUOCA_KITCHEN.counter, 1.15)
addBlockUV({ u0: 5.8, u1: 24.7, v0: 7.4, v1: 9.65 }, 0.95)
addBlockUV(RESPIRE_9F_CUOCA_KITCHEN.westCheek, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_CUOCA_KITCHEN.eastCheek, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_CUOCA_KITCHEN.ovenBlock, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_CUOCA_KITCHEN.westWineBack, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_CUOCA_KITCHEN.eastWineBack, RESPIRE_9F_HEIGHT)

for (const tbl of RESPIRE_9F_CUOCA_TABLES) {
  // Single compact collider covers table + both tucked north/south dining chairs (v +/- 0.84)
  h.block(RESPIRE_9F_Y, tbl.u, tbl.v, tbl.w, 1.68, 0, 0.92)
  // North seat sits on -v side facing +v (south toward table & glowing show kitchen); stand sits 0.48 m outside collider
  linksRespireSeats.push(
    chair(hoshi, `${tbl.id}:n`, RESPIRE_9F_Y, tbl.u, tbl.v - 0.6, 0, 0.46, tbl.u, tbl.v - 1.32),
  )
  // South seat sits on +v side facing -v (north toward table & illuminated Japanese garden!); stand sits 0.48 m outside collider
  linksRespireSeats.push(
    chair(hoshi, `${tbl.id}:s`, RESPIRE_9F_Y, tbl.u, tbl.v + 0.6, pi, 0.46, tbl.u, tbl.v + 1.32),
  )
}

// F. East Banquet Hall (solid private room) & Garden Foyer furniture + 2 seats
addBlockUV(RESPIRE_9F_BANQUET_HALL, RESPIRE_9F_HEIGHT)
addBlockUV(RESPIRE_9F_FOYER_CONSOLE, 0.88)
h.block(
  RESPIRE_9F_Y,
  RESPIRE_9F_FOYER_BENCH.u,
  RESPIRE_9F_FOYER_BENCH.v,
  RESPIRE_9F_FOYER_BENCH.length,
  RESPIRE_9F_FOYER_BENCH.depth,
  0,
  0.46,
)
for (const [i, du] of [-0.65, 0.65].entries()) {
  const su = RESPIRE_9F_FOYER_BENCH.u + du
  linksRespireSeats.push(
    chair(
      hoshi,
      `${RESPIRE_9F_FOYER_BENCH.id}:${i}`,
      RESPIRE_9F_Y,
      su,
      RESPIRE_9F_FOYER_BENCH.v + 0.1,
      0,
      0.46,
      su,
      RESPIRE_9F_FOYER_BENCH.v + RESPIRE_9F_FOYER_BENCH.depth * 0.5 + 0.62,
    ),
  )
}

// G. Outdoor Japanese Sky Garden planting-bed curbs & 4 timber/stone benches (8 seats)
for (const bed of RESPIRE_9F_GARDEN_BEDS) {
  addBlockUV(bed, bed.curbH + 1.4)
}

for (const bench of RESPIRE_9F_GARDEN_BENCHES) {
  // Orient collider along localYaw: local +X = length, local +Z = depth (gaze direction)
  const [bx, bz] = hoshiPoint(bench.u, bench.v)
  const worldYaw = hoshi.yaw + bench.localYaw
  linksRespirePlan.fixtures.push({
    ...orientedRect(RESPIRE_9F_Y, bx, bz, bench.length, bench.depth, worldYaw),
    height: 0.48,
  })
  const site = { x: bx, z: bz, yaw: worldYaw }
  const usable = Math.max(0.8, bench.length - 0.9)
  const pitch = bench.seatCount > 1 ? usable / (bench.seatCount - 1) : 0
  for (let i = 0; i < bench.seatCount; i++) {
    const lu = bench.seatCount > 1 ? -usable * 0.5 + i * pitch : 0
    linksRespireSeats.push(
      chair(site, `${bench.id}:${i}`, RESPIRE_9F_Y, lu, bench.depth * 0.12, 0, 0.46, lu, bench.depth * 0.5 + 0.62),
    )
  }
}

// ----------------------------------------------------------------------------
// 7. Curated 9F Pins (HUD Floor Anchor Rule: respire9fLobby MUST have NO arrival!)
// ----------------------------------------------------------------------------

function arrivalUV(u: number, v: number, w: number, d: number) {
  const [x, z] = hoshiPoint(u, v)
  return [orientedRect(RESPIRE_9F_Y, x, z, w, d, hoshi.yaw)]
}

// Main 9F Floor Anchor Pin — NO arrival box!
h.pin(
  RESPIRE_9F_Y,
  -22.0,
  3.8,
  'respire9fLobby',
  'mall',
  '9F 大阪阪急龙仕柏酒店 空中大堂',
  '9F Hotel Hankyu RESPIRE OSAKA Sky Lobby',
  '9F ホテル阪急レスパイア大阪 ロビー・フロント',
  'LINKS UMEDA 九层高空现代日式酒店大堂，设有橡木梅花背光前台、四根铜色棱柱、朱漆圆桌与沙发休憩区，并经四座玻璃门直通露天日本庭园。',
  'Japanese-modern 9F sky lobby of Hotel Hankyu RESPIRE OSAKA featuring warm oak reception, fluted bronze columns, modular lounge seating, and direct doors to the open-air Japanese garden.',
  {
    aliases: [
      'ホテル阪急レスパイア大阪',
      'レスパイア大阪',
      'Hotel Hankyu RESPIRE OSAKA',
      'RESPIRE',
      '大阪阪急龙仕柏酒店',
      '9Fロビー',
      '9F大堂',
      'フロント',
    ],
  },
)

h.pin(
  RESPIRE_9F_Y,
  13.0,
  -1.2,
  'respire9fCuoca',
  'mall',
  '9F Grigliato CUÓCA 意大利窑烤餐厅',
  '9F Grigliato CUÓCA Italian Wood-Fired Grill',
  '9F レストラン「グリリアート クオッカ」',
  '晚间营业至 22:00 的开放式厨房意大利窑烤餐厅，配备柴火烤炉、酒架墙与全景落地窗，可边用餐边欣赏夜色下的露天日本庭园。',
  'Open-kitchen Italian wood-fired restaurant (dinner until 22:00) featuring a glowing hearth grill, wine-rack gallery, globe pendants, and floor-to-ceiling views of the illuminated Japanese garden.',
  {
    arrival: arrivalUV(14.5, -0.8, 25.0, 15.0),
    aliases: [
      'Grigliato CUOCA',
      'Grigliato CUÓCA',
      'グリリアート クオッカ',
      'クオッカ',
      '意大利餐厅',
      '窑烤餐厅',
    ],
  },
)

h.pin(
  RESPIRE_9F_Y,
  0.0,
  -13.0,
  'respire9fGardenNorth',
  'view',
  '9F 露天空中日本庭园（北侧回廊）',
  '9F Illuminated Japanese Sky Garden (North Walk)',
  '9F 日本庭園（北側散策路）',
  '环绕九层酒店北侧的露天高空日本庭园，铺设浅灰石板步道与玉砂利边带，2700K 和风行灯照亮冬日红叶与常绿灌木，抬眼即见梅田夜空。',
  'Open-air north garden promenade wrapping Hotel Hankyu RESPIRE 9F with granite flagstones, white river pebbles, 2700K Japanese lanterns, and backlit autumn-winter maples under the Osaka night sky.',
  {
    arrival: arrivalUV(0.0, -13.0, 86.0, 4.0),
    aliases: ['日本庭園', '空中日本庭园', 'RESPIRE日本庭园', 'Japanese Sky Garden', '屋上庭園'],
  },
)

h.pin(
  RESPIRE_9F_Y,
  -46.5,
  -1.5,
  'respire9fGardenWest',
  'view',
  '9F 日本庭园 西侧石庭广场',
  '9F Japanese Sky Garden · West Stone Plaza',
  '9F 日本庭園 西側広場',
  '紧邻大堂西侧玻璃门的高空石庭广场，设有石砌苔藓枫树景岛、木石观景长椅与深古铜格栅围屏，可静赏 Grand Front 方向夜色。',
  'Open-air west stone courtyard beside the lobby glass doors with a sculptural moss-and-maple island, illuminated lanterns, timber viewing benches, and horizontal bronze privacy louvers.',
  {
    arrival: arrivalUV(-49.0, -1.5, 16.0, 22.0),
    aliases: ['西側日本庭園', '西庭园广场', 'West Sky Garden'],
  },
)

h.pin(
  RESPIRE_9F_Y,
  47.2,
  -5.8,
  'respire9fGardenEast',
  'view',
  '9F 日本庭园 东侧中庭・宴会前厅',
  '9F Japanese Sky Garden · East Courtyard & Foyer',
  '9F 日本庭園 東側中庭・ホワイエ',
  '自东侧宴会厅前厅（ホワイエ）直出的高空静谧中庭，花岗岩步道环绕夜灯枫树景岛与休憩长椅，与东侧宴会厅及柴桥景致相映。',
  'Tranquil open-air east garden courtyard opening directly from the Banquet Foyer with flagstone paths, illuminated winter maple island, stone lanterns, and twilight benches.',
  {
    arrival: arrivalUV(50.5, -1.5, 16.5, 22.0),
    aliases: ['東側日本庭園', '东庭园', 'ホワイエ', 'バンケットルーム', 'Banquet Foyer', 'East Sky Garden'],
  },
)

h.pin(
  RESPIRE_9F_Y,
  -5.9,
  3.8,
  'respire9fGuestLifts',
  'mall',
  '9F 客室专用电梯厅（12F–35F）',
  '9F Guest Room Elevators (12F–35F Guests Only)',
  '9F ゲストフロア行きエレベーター（12F–35F）',
  '面向大堂南侧的内凹式客室电梯廊，以朱漆木格栅、梅花背光画与八座拉丝青铜电梯门组成，仅限入住 12F–35F 宾客刷卡通行。',
  'Recessed bronze, crimson-lacquer, and plum-blossom guest elevator gallery serving floors 12F–35F (hotel guests only; non-enterable).',
  {
    arrival: arrivalUV(-5.9, 3.8, 8.8, 2.4),
    aliases: ['ゲストフロア行きエレベーター', '客室エレベーター', '客室电梯', 'Guest Lifts', '12F-35F'],
  },
)

// ----------------------------------------------------------------------------
// 8. Pedestrian Circulation Lanes (Strictly Clear of Obstacles & Cores)
// ----------------------------------------------------------------------------

// Lobby SW Shuttle Lift approach -> Front Desk boulevard -> CUOCA -> Foyer
h.lane(RESPIRE_9F_Y, -39.0, 12.5, -39.0, 3.8, 4)
h.lane(RESPIRE_9F_Y, -39.0, 3.8, -4.0, 3.8, 8)
// Lobby mid aisle (between columns & lounge sofas) -> CUOCA main entrance -> CUOCA center
h.lane(RESPIRE_9F_Y, -39.0, -1.6, 25.5, -1.6, 8)
// North window timber gallery -> East Foyer -> East Garden Door
h.lane(RESPIRE_9F_Y, -35.0, -8.8, -16.5, -8.8, 4)
h.lane(RESPIRE_9F_Y, -1.5, -8.8, 39.5, -8.8, 6)
// Through all 4 wide open Garden Doors
h.lane(RESPIRE_9F_Y, -38.5, -2.0, -45.5, -2.0, 4) // West Garden Door
h.lane(RESPIRE_9F_Y, -19.7, -8.5, -19.7, -13.2, 4) // North Lobby Garden Door
h.lane(RESPIRE_9F_Y, 15.8, -8.5, 15.8, -13.2, 4) // North CUOCA Garden Door
h.lane(RESPIRE_9F_Y, 39.0, -6.7, 46.5, -6.7, 4) // East Foyer Garden Door
// Continuous U-Shaped Japanese Sky Garden promenade
h.lane(RESPIRE_9F_Y, -45.5, 4.2, -45.5, -13.0, 5) // West Plaza North-South
h.lane(RESPIRE_9F_Y, -45.5, -13.0, 46.5, -13.0, 8) // North Garden Walk
h.lane(RESPIRE_9F_Y, 46.5, -13.0, 46.5, 3.2, 5) // East Courtyard North-South

// ----------------------------------------------------------------------------
// 9. Recessed Staff (Behind Solid Counters) & Walkable Meeting Points
// ----------------------------------------------------------------------------

function hoshiSpawn(u: number, v: number, localYaw: number): Spawn {
  const [x, z] = hoshiPoint(u, v)
  return { x, y: RESPIRE_9F_Y, z, yaw: hoshi.yaw + localYaw }
}

export const linksRespireStaff: readonly RespireStaffSpec[] = [
  // 3 uniformed Front Desk reception staff behind warm oak counter facing north (-v)
  { ...hoshiSpawn(-29.0, 8.45, pi), role: 'retail' },
  { ...hoshiSpawn(-24.0, 8.45, pi), role: 'retail' },
  { ...hoshiSpawn(-19.0, 8.45, pi), role: 'retail' },
  // 3 uniformed Grigliato CUOCA wood-fired chefs & servers behind show kitchen counter facing north (-v)
  { ...hoshiSpawn(8.8, 8.05, pi), role: 'food' },
  { ...hoshiSpawn(15.2, 8.05, pi), role: 'food' },
  { ...hoshiSpawn(21.6, 8.05, pi), role: 'food' },
]

export const linksRespireMeetingPoints: readonly Spawn[] = [
  hoshiSpawn(-22.0, 3.8, pi), // Main Sky Lobby center facing north garden
  hoshiSpawn(-38.0, -2.0, -halfPi), // West Garden Door threshold
  hoshiSpawn(13.0, -1.2, 0), // Grigliato CUOCA dining room center
  hoshiSpawn(35.0, -6.5, halfPi), // East Banquet Garden Foyer
  hoshiSpawn(-45.5, -1.5, -halfPi), // West Japanese Sky Garden Plaza
  hoshiSpawn(0.0, -13.0, halfPi), // North Japanese Sky Garden Promenade
  hoshiSpawn(46.5, -5.8, pi), // East Japanese Sky Garden Courtyard
]

// ----------------------------------------------------------------------------
// 10. Camera Ceiling — STRICTLY INDOOR ONLY (ZERO Ceiling Over Open-Air Garden!)
// ----------------------------------------------------------------------------

export const linksRespireCameraCeilings: readonly RespireCameraCeiling[] = [
  {
    id: 'respire9fIndoorCeiling',
    y: LINKS_CEIL_SPECS.F9.floorY,
    clear: LINKS_CEIL_SPECS.F9.cameraClear,
    top: LINKS_CEIL_SPECS.F9.topY,
    outline: [...RESPIRE_9F_INDOOR_OUTLINE],
    holes: [],
    ramps: [],
  },
]

// Canonical aliases matching sibling layout modules
export const linksRespireAreas: readonly Area[] = linksRespirePlan.areas
export const linksRespireObstacles: readonly Rect[] = linksRespirePlan.fixtures
export const linksRespireRamps: readonly Ramp[] = linksRespirePlan.ramps
export const linksRespireLanes: readonly Lane[] = linksRespirePlan.lanes
export const linksRespirePlaces: readonly Place[] = linksRespirePlan.pins
