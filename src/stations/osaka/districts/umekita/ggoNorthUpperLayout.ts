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
import { canopy, jamSite } from './ggoLayout.ts'

// ============================================================================
// Phase 3 — Grand Green Osaka North 3F: JAM BASE (J1–J6), Blooming Kitchen,
// Blooming Camp, JAM-STUDIO 301–308 & J6 Rooftop Park-Overlook Terrace.
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// directly loadable under Node --experimental-strip-types).
//
// Verified 2026-12-15 (Tuesday) 18:18 JST reality (official 3F floor map,
// Blooming Camp 3D axonometric drawing, and dated 2025-2026 JAM BASE photos
// archived in references/osaka/02_umekita-north/grand-green-osaka/):
//   - Elevation: y = 12 (indoor ceiling y = 17.52, roof cap y = 18.48 meeting
//     PLATEAU e5c9ed82 podiumHeight = 18.5 seamlessly with 0 floating slabs).
//   - Shared anchors in jamSite = { x: 1.9, z: -434.7, yaw: -0.39 }:
//       * Existing EV2 jamBaseLift (extended 1F-3F by u3-shell-lifts):
//         center (-28.0, -32.0), doors facing -u, landing at (-30.89, -32.0).
//       * North 2F->3F paired escalator ESC2 (well hole cut in grandGreen.ts):
//         (-34.0, -36.5) -> (-34.0, -49.3), half = 1.72, paired = true,
//         well u in [-36.2, -31.8], v in [-50.0, -35.8] (3.8 m south of EV2!).
//   - Exact architectural decomposition of canopy (verified against PLATEAU):
//       * GGO_NORTH_3F_INDOOR_RING: covers 100% of PLATEAU 4F+ above y = 18.5
//         (0 m^2 uncovered overhang) and terminates along the diagonal J5
//         terrace wall [-42.97, -77.17] -> [-57.55, -62.95].
//       * GGO_NORTH_3F_TERRACE_RING: SW 36.5 x 36.5 m tilted wing hosting the
//         J6 Event Square glass pavilion (flat roof y = 16.4) & wrap-around
//         timber-deck park-overlook terrace — 0 m^2 PLATEAU above y = 18.5
//         -> 100% OPEN TWILIGHT SKY!
// ============================================================================

export const GGO_NORTH_3F_Y = 12
export const GGO_NORTH_3F_CEIL_CLEAR = 5.15
export const GGO_NORTH_3F_CEIL_TOP = 18.5

/** Exact rotated local frame of the 36.54 m x 36.54 m J6 rooftop terrace square inside jamSite. */
export const j6Site = {
  u: -62.56,
  v: -74.16,
  yaw: -0.4316,
} as const

/** Convert J6 local (a, b) -> jamSite local (u, v). */
export function j6ToJam(a: number, b: number): Point {
  return localPoint(j6Site.u, j6Site.v, j6Site.yaw, a, b)
}

/** Convert jamSite local (u, v) -> world (x, z). */
export function jamToWorld(u: number, v: number): Point {
  return localPoint(jamSite.x, jamSite.z, jamSite.yaw, u, v)
}

/** Convert J6 local (a, b) -> world (x, z). */
export function j6ToWorld(a: number, b: number): Point {
  const [u, v] = j6ToJam(a, b)
  return jamToWorld(u, v)
}

/**
 * Shared North 2F->3F paired escalator ESC2 parameters (matching u3-shell-lifts
 * ceiling hole cut in grandGreen.ts).
 */
export const GGO_NORTH_3F_ESC2 = {
  u0: -34.0,
  v0: -36.5,
  u1: -34.0,
  v1: -49.3,
  half: 1.72,
  well: { u0: -36.2, u1: -31.8, v0: -50.0, v1: -35.8 },
} as const

/** Exact indoor JAM BASE 3F envelope in jamSite (u, v) matching PLATEAU e5c9ed82 4F+. */
export const GGO_NORTH_3F_INDOOR_RING: Point[] = [
  ...canopy.slice(0, 11),
  [-42.97, -77.17],
  [-57.55, -62.95],
  ...canopy.slice(17),
]

/**
 * Exact SW open-sky J6 rooftop terrace polygon in jamSite (u, v).
 * Verified 0 m^2 overlap with PLATEAU e5c9ed82 4F+ above y = 18.5.
 */
export const GGO_NORTH_3F_TERRACE_RING: Point[] = [
  [-42.97, -77.17],
  canopy[11],
  canopy[12],
  canopy[13],
  canopy[14],
  canopy[15],
  canopy[16],
  [-57.55, -62.95],
]

/** Shared J5 Connect -> J6 Rooftop Terrace transition edge & open automatic glass portal. */
export const GGO_NORTH_3F_TERRACE_GATE = {
  p0: [-42.97, -77.17] as Point,
  p1: [-57.55, -62.95] as Point,
  portalHalfWidth: 3.1, // 6.2 m wide open portal centered at [-50.26, -70.06]
} as const

export type GgoNorth3fFixtureKind =
  | 'j1Studio'
  | 'j2Studio'
  | 'j3CafeCounter'
  | 'j3Bleachers'
  | 'j3BistroCluster'
  | 'ev2ConcretePylon'
  | 'j4ReceptionDesk'
  | 'j4PlanterIsland'
  | 'j4CollabIsland'
  | 'jamStudioCore'
  | 'jamStudioOffice'
  | 'corridorLoungeBench'
  | 'j5WorkTable'
  | 'concretePier'
  | 'j6EventPavilion'
  | 'j6TerracePlanter'
  | 'j6TerraceBench'

export type GgoNorth3fFixtureSpec = {
  readonly id: string
  readonly kind: GgoNorth3fFixtureKind
  /** Center in jamSite local (u, v). */
  readonly u: number
  readonly v: number
  readonly w: number
  readonly d: number
  /** Rotation relative to jamSite.yaw (radians). */
  readonly yaw: number
  readonly height: number
  /** Optional unit label (e.g. '301'..'308') or variant index. */
  readonly unit?: string
  readonly variant?: number
  /** Set true when placed in J6 open-sky terrace frame (a, b also recorded). */
  readonly j6?: readonly [a: number, b: number]
}

export type GgoNorth3fStaffSpec = Spawn & { readonly role: 'food' | 'retail' }

export type GgoNorth3fCameraCeiling = {
  readonly id: string
  readonly y: 12
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

// ----------------------------------------------------------------------------
// 1. Floorplan Registration: 3F Walkable Slab, Perimeter Walls & ESC2 Ramp
// ----------------------------------------------------------------------------

export const ggoNorthUpperPlan = floorplan()
const n = ggoNorthUpperPlan.at(jamSite)
const pi = Math.PI
const halfPi = pi / 2

// Continuous walkable 3F slab across indoor JAM BASE + SW J6 Rooftop Terrace
n.polygon(GGO_NORTH_3F_Y, canopy, 'gallery')

// Register paired bidirectional 2F -> 3F escalator ESC2 (well hole cut in grandGreen.ts)
n.stairs(
  6,
  GGO_NORTH_3F_ESC2.u0,
  GGO_NORTH_3F_ESC2.v0,
  GGO_NORTH_3F_ESC2.u1,
  GGO_NORTH_3F_ESC2.v1,
  GGO_NORTH_3F_ESC2.half,
  'pair',
  6,
)

export const ggoNorth2fEscalatorRamps: readonly Ramp[] = ggoNorthUpperPlan.ramps

// Perimeter walls around indoor JAM BASE 3F (full height 6.4 m, skipping edge 11
// which is the shared J5 -> J6 terrace glass wall with a 6.2 m open portal)
wallRuns(GGO_NORTH_3F_INDOOR_RING, (u, v, yaw, len, idx) => {
  if (idx === 11) {
    // Split shared transition wall around the 6.2 m wide central portal
    const flank = (len - GGO_NORTH_3F_TERRACE_GATE.portalHalfWidth * 2) / 2
    if (flank > 0.2) {
      const offset = GGO_NORTH_3F_TERRACE_GATE.portalHalfWidth + flank / 2
      for (const s of [-1, 1]) {
        const [fu, fv] = localPoint(u, v, yaw, s * offset, 0)
        n.block(GGO_NORTH_3F_Y, fu, fv, flank, 0.22, yaw, 6.4)
      }
    }
    return
  }
  n.block(GGO_NORTH_3F_Y, u, v, len, 0.22, yaw, 6.4)
})

// Frameless glass balustrades around the open-sky J6 terrace outer edges
// (height 1.25 m so the camera looks freely out over Umekita Park & Grand Green South!)
wallRuns(GGO_NORTH_3F_TERRACE_RING, (u, v, yaw, len, idx) => {
  // Edge 0 ([-42.97,-77.17]->canopy[11]), edge 6 (canopy[16]->[-57.55,-62.95]),
  // and edge 7 ([-57.55,-62.95]->[-42.97,-77.17]) border J5 indoor walls already handled.
  if (idx === 0 || idx === 6 || idx === 7) return
  n.block(GGO_NORTH_3F_Y, u, v, len, 0.18, yaw, 1.25)
})

// ----------------------------------------------------------------------------
// 2. Structured 3F Fixtures & Architectural Zones (All Verified Inside canopy)
// ----------------------------------------------------------------------------

function j6Fixture(
  id: string,
  kind: GgoNorth3fFixtureKind,
  a: number,
  b: number,
  w: number,
  d: number,
  height: number,
  variant?: number,
): GgoNorth3fFixtureSpec {
  const [u, v] = j6ToJam(a, b)
  return { id, kind, u, v, w, d, yaw: j6Site.yaw, height, variant, j6: [a, b] }
}

const jamStudioSpecs: GgoNorth3fFixtureSpec[] = Array.from({ length: 8 }, (_, i) => {
  const unit = String(301 + i)
  const w = 3.85
  const u = -27.5 + i * w
  return {
    id: `jamStudio${unit}`,
    kind: 'jamStudioOffice' as const,
    u,
    v: -64.0,
    w: w - 0.04,
    d: 9.0,
    yaw: 0,
    height: 5.4,
    unit,
    variant: i,
  }
})

const j5Angle = Math.atan2(-57.55 - -44.75, -62.95 - -49.81) // diagonal axis along J5 Connect

export const ggoNorth3fFixtures: readonly GgoNorth3fFixtureSpec[] = [
  // ---- J1 & J2: 株式会社トータルメディア開発研究所 (NE Glazed Creative Studios) ----
  {
    id: 'j1TotalMedia',
    kind: 'j1Studio',
    u: -6.5,
    v: -5.8,
    w: 11.0,
    d: 22.8,
    yaw: 0,
    height: 5.4,
  },
  {
    id: 'j2TotalMedia',
    kind: 'j2Studio',
    u: -20.8,
    v: -1.8,
    w: 12.6,
    d: 15.8,
    yaw: 0,
    height: 5.4,
  },

  // ---- J3: Blooming Kitchen by SAKURA internet (OPEN & LIT 10:00–20:00) ----
  // Curved warm timber café bar & share kitchen island (baristas inside!)
  {
    id: 'j3CafeCounter',
    kind: 'j3CafeCounter',
    u: -21.7,
    v: -25.8,
    w: 5.8,
    d: 5.8,
    yaw: 0,
    height: 3.6,
  },
  // Iconic warm oak wood bleacher amphitheater steps facing west toward gallery
  {
    id: 'j3Bleachers',
    kind: 'j3Bleachers',
    u: -13.4,
    v: -27.0,
    w: 5.2,
    d: 9.0,
    yaw: 0,
    height: 2.6,
  },
  // Compact café bistro seating bay tucked neatly north of the J3 counter
  {
    id: 'j3BistroNorth',
    kind: 'j3BistroCluster',
    u: -21.5,
    v: -20.1,
    w: 4.8,
    d: 1.6,
    yaw: 0,
    height: 0.9,
  },

  // ---- EV2 Architectural Concrete Core & Striped Accent Wall (south of lift shaft) ----
  // Strictly clear of jamBaseLift shaft (v in [-33.33, -30.67]) & landing (u in [-31.8, -29.33])
  {
    id: 'ev2ConcretePylon',
    kind: 'ev2ConcretePylon',
    u: -27.0,
    v: -36.4,
    w: 4.4,
    d: 4.8,
    yaw: 0,
    height: 5.45,
  },

  // ---- J4: Blooming Camp by SAKURA internet — Reception & Open Communication Area ----
  // Curved perforated-wood reception desk & acoustic feature wall (staff inside!;
  // positioned cleanly SW of the ESC2 top landing u in [-36.5,-31.5], v in [-52.2,-49.3])
  {
    id: 'j4ReceptionDesk',
    kind: 'j4ReceptionDesk',
    u: -41.8,
    v: -53.2,
    w: 6.2,
    d: 2.8,
    yaw: 0,
    height: 3.6,
  },
  // Mitered two-tone oak/walnut indoor planter island brimming with greenery
  {
    id: 'j4PlanterIsland',
    kind: 'j4PlanterIsland',
    u: -26.8,
    v: -51.0,
    w: 5.4,
    d: 2.0,
    yaw: 0,
    height: 1.15,
  },
  // Open collaboration vibrant round tables & birch stools on charcoal woven carpet
  {
    id: 'j4CollabIsland',
    kind: 'j4CollabIsland',
    u: -28.0,
    v: -55.2,
    w: 6.2,
    d: 2.2,
    yaw: 0,
    height: 0.88,
  },

  // ---- Central JAM BASE Striped Service Core & Gallery Seating ----
  {
    id: 'jamStudioCore',
    kind: 'jamStudioCore',
    u: -11.5,
    v: -48.2,
    w: 19.6,
    d: 9.2,
    yaw: 0,
    height: 5.45,
  },
  {
    id: 'corridorBenchNorth',
    kind: 'corridorLoungeBench',
    u: -14.0,
    v: -37.8,
    w: 5.8,
    d: 1.5,
    yaw: 0,
    height: 0.85,
  },

  // ---- JAM-STUDIO 301–308 (8 Glass-Partitioned Private Offices) ----
  ...jamStudioSpecs,

  // ---- J5: Connect Coworking Bridge Gallery (diagonal worktables along edges) ----
  {
    id: 'j5WorkTableNW',
    kind: 'j5WorkTable',
    u: -49.4,
    v: -57.6,
    w: 1.6,
    d: 5.4,
    yaw: j5Angle,
    height: 0.92,
    variant: 0,
  },
  {
    id: 'j5WorkTableSE',
    kind: 'j5WorkTable',
    u: -39.5,
    v: -67.8,
    w: 1.6,
    d: 4.8,
    yaw: j5Angle,
    height: 0.92,
    variant: 1,
  },

  // ---- Raw Concrete Structural Piers with Stenciled "3" Numerals ----
  {
    id: 'pierNW',
    kind: 'concretePier',
    u: -35.8,
    v: -18.5,
    w: 0.96,
    d: 0.96,
    yaw: 0,
    height: 5.45,
    variant: 0,
  },
  {
    id: 'pierNorthMid',
    kind: 'concretePier',
    u: -15.5,
    v: -16.8,
    w: 0.96,
    d: 0.96,
    yaw: 0,
    height: 5.45,
    variant: 1,
  },
  {
    id: 'pierWestMid',
    kind: 'concretePier',
    u: -42.0,
    v: -34.0,
    w: 0.96,
    d: 0.96,
    yaw: 0,
    height: 5.45,
    variant: 2,
  },

  // ---- J6: Event Square Glass Pavilion & Wrap-Around Rooftop Terrace (OPEN SKY!) ----
  // Sleek 15 x 15 m glass Event Square pavilion (flat dark-steel roof y = 16.4)
  j6Fixture('j6EventPavilion', 'j6EventPavilion', -1.3, -2.1, 15.0, 15.0, 4.4),

  // Raised mitered concrete/oak perimeter planters framing park-overlook viewing bays
  j6Fixture('j6PlanterSWWest', 'j6TerracePlanter', -11.0, 16.4, 9.6, 1.8, 1.15, 0),
  j6Fixture('j6PlanterSWEast', 'j6TerracePlanter', 6.0, 16.4, 9.6, 1.8, 1.15, 1),
  j6Fixture('j6PlanterNWNorth', 'j6TerracePlanter', -16.4, -9.8, 1.8, 9.8, 1.15, 2),
  j6Fixture('j6PlanterNWSouth', 'j6TerracePlanter', -16.4, 8.8, 1.8, 9.8, 1.15, 3),
  j6Fixture('j6PlanterNE', 'j6TerracePlanter', -2.0, -16.4, 22.0, 1.8, 1.15, 4),

  // Timber park-view benches neatly tucked alongside planters
  j6Fixture('j6BenchSWWest', 'j6TerraceBench', -11.0, 14.5, 4.4, 0.86, 0.52, 0),
  j6Fixture('j6BenchSWEast', 'j6TerraceBench', 6.0, 14.5, 4.4, 0.86, 0.52, 1),
  j6Fixture('j6BenchNW', 'j6TerraceBench', -14.5, -9.8, 0.86, 4.4, 0.52, 2),
] as const

// Register every fixture collider into ggoNorthUpperPlan
for (const f of ggoNorth3fFixtures) {
  n.block(GGO_NORTH_3F_Y, f.u, f.v, f.w, f.d, f.yaw, f.height)
}

// ----------------------------------------------------------------------------
// 3. Curated 3F Destination Pins (EXACTLY 3 Pins — Complete Trilingual Copy)
// ----------------------------------------------------------------------------

n.pin(
  GGO_NORTH_3F_Y,
  -26.2,
  -22.2,
  'bloomingKitchen3f',
  'mall',
  'Grand Green 北馆 3F Blooming Kitchen',
  'Grand Green North 3F Blooming Kitchen',
  'JAM BASE 3階 Blooming Kitchen by SAKURA internet',
  'JAM BASE 三层中央的共享厨房与咖啡空间（10:00–20:00 营业），拥有弧形原木吧台、工业风吊灯与阶梯式木质看台座席。',
  'Open-access cafe and share kitchen at the heart of JAM BASE 3F (open 10:00-20:00), featuring a curved warm timber bar, industrial pendants, and tiered oak bleacher seating.',
)

n.pin(
  GGO_NORTH_3F_Y,
  -34.0,
  -51.6,
  'bloomingCamp3f',
  'mall',
  'Grand Green 北馆 3F Blooming Camp',
  'Grand Green North 3F Blooming Camp',
  'JAM BASE 3階 Blooming Camp by SAKURA internet',
  '由樱花互联网运营的开放创新基地（工作日 10:00–20:00），设弧形穿孔木前台、室内橡木绿植花坛与开放交流区，南通 J6 屋顶露台。',
  'Open innovation hub operated by SAKURA internet on 3F (weekdays 10:00-20:00), pairing a curved perforated-wood reception desk, oak planter islands, and open collaboration space leading out to J6.',
)

const [terracePinU, terracePinV] = j6ToJam(-2.2, 11.4)
n.pin(
  GGO_NORTH_3F_Y,
  terracePinU,
  terracePinV,
  'jamBase3fTerrace',
  'view',
  'Grand Green 北馆 3F J6 屋顶公园露台',
  'Grand Green North 3F J6 Rooftop Terrace',
  'JAM BASE 3階 J6 屋上公園テラス',
  '环绕 J6 玻璃活动馆的露天实木甲板露台，配低矮暖光庭院灯、绿植花坛与无框玻璃护栏，俯瞰梅北公园与 Grand Green 南馆暮色天际线。',
  'Open-sky timber-deck rooftop terrace wrapping the J6 Event Square glass pavilion with raised planters, warm bollards, oak benches, and frameless glass railings overlooking Umekita Park and Grand Green South.',
)

// ----------------------------------------------------------------------------
// 4. Pedestrian Crowd Lanes (Strictly Clear of All Fixtures & ESC2 Well)
// ----------------------------------------------------------------------------

n.lane(GGO_NORTH_3F_Y, -30.6, -48.5, -30.6, -16.5, 6) // Main N-S concourse past EV2 & J3
n.lane(GGO_NORTH_3F_Y, -33.0, -15.5, -14.0, -15.5, 4) // North gallery between J2 & J3
n.lane(GGO_NORTH_3F_Y, -37.5, -51.0, -31.2, -51.0, 4) // ESC2 top arrival plaza & J4 reception forecourt
n.lane(GGO_NORTH_3F_Y, -29.8, -46.2, -23.0, -46.2, 3) // Central connector north of J4 planter island
n.lane(GGO_NORTH_3F_Y, -25.0, -57.6, -1.5, -57.6, 6) // JAM-STUDIO 301-308 east-west corridor
n.lane(GGO_NORTH_3F_Y, -36.5, -55.0, -50.2, -70.0, 5) // J4 -> J5 Connect -> J6 terrace portal
const [tLaneA0U, tLaneA0V] = j6ToJam(-11.8, 10.6)
const [tLaneA1U, tLaneA1V] = j6ToJam(9.5, 10.6)
const [tLaneB0U, tLaneB0V] = j6ToJam(-12.2, -10.0)
const [tLaneB1U, tLaneB1V] = j6ToJam(-12.2, 9.5)
n.lane(GGO_NORTH_3F_Y, tLaneA0U, tLaneA0V, tLaneA1U, tLaneA1V, 5) // J6 SW park-overlook timber deck
n.lane(GGO_NORTH_3F_Y, tLaneB0U, tLaneB0V, tLaneB1U, tLaneB1V, 4) // J6 NW Sky Building overlook deck

// ----------------------------------------------------------------------------
// 5. Behind-Counter Staff & Verified Walkable Meeting Points
// ----------------------------------------------------------------------------

function jamStaff(u: number, v: number, localYaw: number, role: 'food' | 'retail'): GgoNorth3fStaffSpec {
  const [x, z] = jamToWorld(u, v)
  return { x, y: GGO_NORTH_3F_Y, z, yaw: jamSite.yaw + localYaw, role }
}

function jamSpawn(u: number, v: number, localYaw: number): Spawn {
  const [x, z] = jamToWorld(u, v)
  return { x, y: GGO_NORTH_3F_Y, z, yaw: jamSite.yaw + localYaw }
}

export const ggoNorthUpperStaff: GgoNorth3fStaffSpec[] = [
  // J3 Blooming Kitchen baristas (strictly inside j3CafeCounter u in [-24.6, -18.8], v in [-28.7, -22.9])
  jamStaff(-21.2, -24.4, 0, 'food'),
  jamStaff(-23.2, -26.2, -halfPi, 'food'),
  // J4 Blooming Camp reception staff (strictly inside j4ReceptionDesk u in [-44.9, -38.7], v in [-54.6, -51.8])
  jamStaff(-41.8, -53.2, 0, 'retail'),
]

const [j6Meet1U, j6Meet1V] = j6ToJam(-2.2, 11.4)
const [j6Meet2U, j6Meet2V] = j6ToJam(-11.8, 1.5)
const [j6Meet3U, j6Meet3V] = j6ToJam(3.5, 11.8)

export const ggoNorthUpperMeetingPoints: Spawn[] = [
  jamSpawn(-30.6, -34.2, halfPi), // EV2 elevator lobby
  jamSpawn(-34.0, -51.2, pi), // ESC2 top landing / J4 reception approach
  jamSpawn(-26.4, -24.5, halfPi), // J3 Blooming Kitchen bar forecourt
  jamSpawn(-17.4, -27.2, halfPi), // J3 amphitheater wood bleachers overlook
  jamSpawn(-35.2, -52.4, halfPi), // J4 Blooming Camp open communication hub
  jamSpawn(-16.0, -57.6, pi), // JAM-STUDIO 301-308 glass gallery
  jamSpawn(-44.8, -63.0, j5Angle), // J5 Connect coworking bridge gallery
  jamSpawn(j6Meet1U, j6Meet1V, j6Site.yaw), // J6 SW park-overlook timber terrace
  jamSpawn(j6Meet2U, j6Meet2V, j6Site.yaw - halfPi), // J6 NW Sky Building overlook terrace
  jamSpawn(j6Meet3U, j6Meet3V, j6Site.yaw + pi), // J6 Event Square pavilion overlook
]

// ----------------------------------------------------------------------------
// 6. Camera Ceiling Spec (Indoor JAM BASE 3F ONLY — NO ceiling over J6 Terrace!)
// ----------------------------------------------------------------------------

export const ggoNorthUpperCameraCeilings: readonly GgoNorth3fCameraCeiling[] = [
  {
    id: 'ggoNorth3fIndoorCeiling',
    y: GGO_NORTH_3F_Y,
    clear: GGO_NORTH_3F_CEIL_CLEAR,
    top: GGO_NORTH_3F_CEIL_TOP,
    outline: GGO_NORTH_3F_INDOOR_RING.map(([u, v]) => jamToWorld(u, v)),
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 7. Curated 4K Survey Spots (5 Spots for u3-integrator -> surveySpots.ts)
// ----------------------------------------------------------------------------

function jamSpot(
  name: string,
  u: number,
  v: number,
  tu: number,
  tv: number,
  pitch = -0.04,
  d = 3.2,
): SurveySpot {
  const [x, z] = jamToWorld(u, v)
  const [tx, tz] = jamToWorld(tu, tv)
  return [name, Number(x.toFixed(2)), GGO_NORTH_3F_Y, Number(z.toFixed(2)), Number(tx.toFixed(2)), Number(tz.toFixed(2)), pitch, d]
}

function j6Spot(
  name: string,
  a: number,
  b: number,
  ta: number,
  tb: number,
  pitch = -0.04,
  d = 3.4,
): SurveySpot {
  const [x, z] = j6ToWorld(a, b)
  const [tx, tz] = j6ToWorld(ta, tb)
  return [name, Number(x.toFixed(2)), GGO_NORTH_3F_Y, Number(z.toFixed(2)), Number(tx.toFixed(2)), Number(tz.toFixed(2)), pitch, d]
}

export const ggoNorthUpperSurveySpots: readonly SurveySpot[] = [
  // 1. EV2 lift 3F lobby + bold concrete "3" numeral + ESC2 glass corridor
  jamSpot('jam-base-3f-lift', -30.8, -27.6, -28.0, -33.2, -0.04, 3.0),
  // 2. J3 Blooming Kitchen curved timber cafe bar, barista, pendants & oak bleachers
  jamSpot('jam-base-3f-blooming-kitchen', -27.5, -23.5, -15.5, -26.8, -0.03, 3.4),
  // 3. J4 Blooming Camp reception desk, staff, mitered oak planter island & J5 beyond
  jamSpot('jam-base-3f-blooming-camp', -33.8, -52.6, -42.0, -56.2, -0.03, 2.6),
  // 4. J6 SW timber-deck terrace framing the glowing Event Square glass pavilion & planters
  j6Spot('jam-base-3f-terrace-j6', -4.5, 11.8, 0.5, -1.0, -0.04, 3.6),
  // 5. J6 SW terrace angled UPWARD across pavilion & parapet to verify 100% open sky & 0 floating PLATEAU
  j6Spot('jam-base-3f-terrace-sky', -11.5, 11.5, 3.5, 2.5, -0.34, 3.6),
] as const

// Canonical aliases matching OSC layout conventions
export const ggoNorthUpperAreas: readonly Area[] = ggoNorthUpperPlan.areas
export const ggoNorthUpperObstacles: readonly Rect[] = ggoNorthUpperPlan.fixtures
export const ggoNorthUpperLanes: readonly Lane[] = ggoNorthUpperPlan.lanes
export const ggoNorthUpperPlaces: readonly Place[] = ggoNorthUpperPlan.pins
