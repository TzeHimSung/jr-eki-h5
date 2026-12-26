import { localPoint, type Point } from '../../../../core/world.ts'
import type { Site } from '../../../../kit/floorplan.ts'
import { atriumEdge, forestTreeCenter, northEdge, northWing, southEdge, southWing } from './grandLayout.ts'

// ============================================================================
// Grand Front Osaka (Phases 0–5) — Pure-Node Shared Core Spatial Contract
//
// Single source of truth for elevations, slab/ceiling clearances, PLATEAU
// Tower A/B/C footprints, B1–9F / IC 20F floor & terrace rings, dual-core
// vertical lift shafts, and escalator well envelopes.
//
// ZERO Three.js / core/art.ts imports — directly loadable under Node
// `--experimental-strip-types`.
// ============================================================================

export { atriumEdge, forestTreeCenter, northEdge, northWing, southEdge, southWing }

export const GFO_LEVELS = {
  B1: -6,
  '1F': 0,
  '2F': 6,
  '3F': 12,
  '4F': 15,
  '5F': 18,
  '6F': 22,
  '7F': 26,
  '8F': 29.5,
  '9F': 33,
  IC20: 76,
} as const

export type GfoFloorKey = keyof typeof GFO_LEVELS
export type GfoFloorY = (typeof GFO_LEVELS)[GfoFloorKey]

// Real story spandrel elevations for outer perimeter curtain-wall mullions & rails.
export const GFO_SOUTH_SPANDREL_LEVELS = [12, 15, 18, 22, 26, 29.5, 33] as const
export const GFO_NORTH_SPANDREL_LEVELS = [12, 15, 18, 22, 26, 29.5, 33, 35.1] as const

// PLATEAU cityProfile podiumHeight cuts & exterior perimeter / tower collar spans.
// South 947f6fc4 uses 49.1 (eliminating the two southern-podium rooftop penthouses
// at y=48.88 and y=49.03 so 0 floating slabs remain above South 9F Terrace Garden).
// North 99632e72 uses 82.0 (leaving North 9F Terrace Garden open-sky and InterContinental
// 20F Sky Lobby panoramic windows unobstructed while keeping Towers B & C above 82.0).
export const GFO_PLATEAU_PODIUM = {
  south: 49.1,
  north: 82.0,
} as const

export const GFO_ENVELOPE_TOP = {
  south: 33.0,
  north: 35.1,
} as const

export const GFO_TOWER_COLLARS = {
  towerA: { y0: 33.05, y1: 49.15, plateauY: GFO_PLATEAU_PODIUM.south },
  towerB: { y0: 35.15, y1: 82.05, plateauY: GFO_PLATEAU_PODIUM.north },
  towerCShaft: { y0: 35.15, y1: 75.95 },
  towerCSkyLobby: { y0: 76.0, y1: 82.05, plateauY: GFO_PLATEAU_PODIUM.north },
} as const

// Minimum vertical clearance (>= 0.04 m) enforced between every floor slab,
// suspended soffit, and upper story floor surface to guarantee zero coplanar overlaps.
export const GFO_SLAB_CLEARANCE = 0.06 as const

export type GfoSlabMetric = {
  readonly y: GfoFloorY
  readonly nextY: number | null
  readonly storyHeight: number | null
  readonly ceilingY: number | null
  readonly cameraClear: number | null
  readonly slabBottomY: number | null
  readonly slabTopY: number | null
}

export const GFO_SLAB_METRICS: Readonly<Record<GfoFloorKey, GfoSlabMetric>> = {
  B1: {
    y: -6,
    nextY: 0,
    storyHeight: 6.0,
    ceilingY: -1.82,
    cameraClear: 3.56,
    slabBottomY: -0.48,
    slabTopY: -0.08,
  },
  '1F': {
    y: 0,
    nextY: 6,
    storyHeight: 6.0,
    ceilingY: 5.32,
    cameraClear: 4.85,
    slabBottomY: 5.52,
    slabTopY: 5.92,
  },
  '2F': {
    y: 6,
    nextY: 12,
    storyHeight: 6.0,
    // Leaves >= 5.25 m clear above 2F so Apple Umeda (h=5.16) & MUJI (h=5.18) stay unobstructed.
    ceilingY: 11.45,
    cameraClear: 5.05,
    slabBottomY: 11.55,
    slabTopY: 11.92,
  },
  '3F': {
    y: 12,
    nextY: 15,
    storyHeight: 3.0,
    ceilingY: 14.62,
    cameraClear: 2.46,
    slabBottomY: 14.68,
    slabTopY: 14.94,
  },
  '4F': {
    y: 15,
    nextY: 18,
    storyHeight: 3.0,
    ceilingY: 17.62,
    cameraClear: 2.46,
    slabBottomY: 17.68,
    slabTopY: 17.94,
  },
  '5F': {
    y: 18,
    nextY: 22,
    storyHeight: 4.0,
    ceilingY: 21.56,
    cameraClear: 3.32,
    slabBottomY: 21.64,
    slabTopY: 21.94,
  },
  '6F': {
    y: 22,
    nextY: 26,
    storyHeight: 4.0,
    ceilingY: 25.56,
    cameraClear: 3.32,
    slabBottomY: 25.64,
    slabTopY: 25.94,
  },
  '7F': {
    y: 26,
    nextY: 29.5,
    storyHeight: 3.5,
    ceilingY: 29.08,
    cameraClear: 2.86,
    slabBottomY: 29.16,
    slabTopY: 29.44,
  },
  '8F': {
    y: 29.5,
    nextY: 33,
    storyHeight: 3.5,
    ceilingY: 32.58,
    cameraClear: 2.86,
    slabBottomY: 32.66,
    slabTopY: 32.94,
  },
  '9F': {
    // Open-sky South & North 9F Terrace Gardens (no solid roof over outdoor terrace zones).
    y: 33,
    nextY: null,
    storyHeight: null,
    ceilingY: null,
    cameraClear: null,
    slabBottomY: null,
    slabTopY: null,
  },
  IC20: {
    y: 76,
    nextY: 82,
    storyHeight: 6.0,
    ceilingY: 81.48,
    cameraClear: 5.05,
    slabBottomY: 81.58,
    slabTopY: 81.94,
  },
}

// ============================================================================
// South Building Footprints (southWing local coordinates)
// ============================================================================

// South B1 retail & Umekita Cellar east-opening continuation.
// Southwest vertices (-15.2, -7.0) -> (-9.0, 8.5) -> (-5.8, 10.5) overlap
// plazaLayout.ts Umekita Cellar's east boundary cleanly so bake pc.union welds
// South B1 to Umekita Cellar with zero seam, while staying >= 14 m south of North B1.
export const SOUTH_B1_CELLAR_PORTAL: readonly [Point, Point] = [
  [-15.2, -7.0],
  [-5.8, 10.5],
]

export const SOUTH_B1_RING: readonly Point[] = [
  [-5.8, 10.5],
  [31.5, 10.5],
  [31.5, -28.0],
  [30.0, -52.0],
  [27.5, -54.0],
  [25.5, -104.0],
  [24.5, -107.5],
  [21.0, -110.0],
  [-47.0, -111.5],
  [-51.0, -110.5],
  [-53.0, -106.5],
  [-54.5, -99.0],
  [-54.5, -88.0],
  [-52.5, -73.0],
  [-50.5, -63.0],
  [-47.5, -54.0],
  [-45.0, -47.0],
  [-41.5, -40.0],
  [-34.5, -32.0],
  [-28.5, -24.0],
  [-21.0, -15.0],
  [-15.2, -7.0],
  [-9.0, 8.5],
]

// South Building 3F–8F walkable indoor envelope (exact southEdge).
export const SOUTH_UPPER_RING: readonly Point[] = southEdge

// Signature Sozo-no-michi longitudinal spine slot (u in [-5.77, 4.16], v in [-104, 0.85]).
export const SOUTH_SOZO_SLOT: readonly Point[] = [
  [-5.77, 0.85],
  [4.16, 0.85],
  [4.16, -104.0],
  [-5.77, -104.0],
]

// Exact PLATEAU 947f6fc4 Tower A shaft cross-section measured at y = 49.1
// in southWing local coordinates (all 4 corner fillets preserved, < 0.05 m from PLATEAU).
export const SOUTH_TOWER_A_RING: readonly Point[] = [
  [-37.31, -46.77],
  [15.16, -44.8],
  [16.29, -44.81],
  [17.29, -45.09],
  [18.09, -45.61],
  [18.67, -46.38],
  [19.05, -47.37],
  [19.15, -48.44],
  [21.25, -100.91],
  [21.2, -102.15],
  [20.9, -103.15],
  [20.37, -103.96],
  [19.62, -104.56],
  [18.64, -104.92],
  [17.41, -105.08],
  [-34.93, -107.12],
  [-36.16, -107.06],
  [-37.18, -106.77],
  [-37.98, -106.24],
  [-38.56, -105.5],
  [-38.93, -104.52],
  [-39.09, -103.28],
  [-41.15, -50.93],
  [-41.08, -49.71],
  [-40.79, -48.69],
  [-40.26, -47.89],
  [-39.51, -47.3],
  [-38.52, -46.93],
]

// South Building 9F Terrace Garden open-sky deck at y = 33 (wraps the south & west
// roof deck outside Tower A, overlooking Umekita Plaza & Osaka Station with 100% open sky).
export const SOUTH_9F_TERRACE_RING: readonly Point[] = [
  [-5.8, 10.0],
  [32.6, 10.0],
  [32.6, -28.0],
  [31.4, -52.0],
  [28.5, -54.0],
  [26.6, -102.5],
  [21.6, -102.5],
  [19.6, -48.2],
  [18.2, -45.2],
  [15.2, -44.3],
  [-37.5, -46.3],
  [-40.8, -47.6],
  [-41.7, -50.9],
  [-39.6, -103.5],
  [-47.5, -103.5],
  [-54.5, -98.5],
  [-54.5, -88.0],
  [-52.8, -73.0],
  [-51.0, -63.0],
  [-48.2, -54.0],
  [-45.8, -47.0],
  [-42.4, -40.0],
  [-35.4, -32.0],
  [-29.5, -24.0],
  [-20.6, -15.0],
  [-10.8, -7.0],
  [-6.0, -3.0],
]

// ============================================================================
// North Building Footprints (northWing local coordinates)
// ============================================================================

// North B1 (Knowledge Capital Event Lab & North B1 retail).
// Strictly isolated underground from South B1 (world z <= -296 vs South B1 z >= -285).
export const NORTH_B1_RING: readonly Point[] = [
  [-47.5, 2.5],
  [28.5, 2.5],
  [28.5, -110.5],
  [26.5, -112.5],
  [26.5, -180.0],
  [-31.5, -180.0],
  [-31.5, -186.0],
  [-47.5, -186.0],
]

// North Building 3F–6F walkable indoor envelope (exact northEdge, with atriumEdge void).
export const NORTH_UPPER_RING: readonly Point[] = northEdge

// Exact PLATEAU 99632e72 Tower B (south office tower) cross-section measured at y = 82.0
// in northWing local coordinates (0.00 m deviation from PLATEAU).
export const NORTH_TOWER_B_RING: readonly Point[] = [
  [-31.63, -3.03],
  [-3.93, -3.38],
  [5.86, -3.33],
  [27.46, -3.25],
  [27.93, -63.38],
  [-31.26, -63.72],
]

// Exact PLATEAU 99632e72 Tower C (InterContinental Osaka) cross-section measured at y = 82.0
// in northWing local coordinates (< 0.01 m deviation from PLATEAU).
export const NORTH_TOWER_C_RING: readonly Point[] = [
  [28.4, -124.63],
  [28.72, -177.79],
  [-15.1, -178.18],
  [-15.42, -124.73],
]

// North Building 9F Terrace Garden open-sky deck at y = 33 (wraps Knowledge Plaza skylight
// between Tower B v=-63.72 and Tower C v=-124.63, plus west viewing promenade over Umekita Park).
export const NORTH_9F_TERRACE_RING: readonly Point[] = [
  [-48.4, 3.0],
  [-32.1, 3.0],
  [-31.8, -64.1],
  [29.2, -64.1],
  [29.2, -111.0],
  [27.4, -113.0],
  [27.4, -124.1],
  [-15.9, -124.1],
  [-15.6, -180.5],
  [-31.5, -180.5],
  [-31.5, -186.8],
  [-48.4, -186.8],
]

// World AABB of North Tower C (actual world corners x in [93.46, 154.46], z in [-480.14, -414.07])
// with >= 5.4 m margin on all sides, used by world.ts:grandFrontFloor(p) for y = 76 -> '20F'.
export const GFO_IC20_WORLD_BOUNDS = {
  x0: 88,
  x1: 160,
  z0: -486,
  z1: -408,
} as const

// ============================================================================
// Canonical Vertical Lift Shafts (Dual-Core + Umekita Cellar + InterContinental)
// & Escalator Well Envelopes — 100% clear of existing 1F/2F rows, Apple, MUJI,
// Knowledge Plaza atriumEdge/columns/Evergreen Forest Tree & Umekita Cellar shops.
// ============================================================================

export type GfoWingId = 'south' | 'north' | 'plaza'

export type GfoLocalBox = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type GfoLiftShaftSpec = {
  readonly id:
    | 'grandFrontSouthLift'
    | 'gfoSouthEastLift'
    | 'grandFrontNorthLift'
    | 'gfoNorthWestLift'
    | 'umekitaCellarLift'
    | 'interContinentalLift'
  readonly wing: GfoWingId
  /** Local (u, v) in wing frame for 'south'/'north'; world (x, z) for 'plaza'. */
  readonly u: number
  readonly v: number
  /** Yaw offset relative to wing frame (world yaw for 'plaza'). */
  readonly localYaw: number
  readonly width: number
  readonly depth: number
  readonly approach: number
  readonly targetLevels: readonly GfoFloorY[]
  readonly shaftBox: GfoLocalBox
  readonly landingBox: GfoLocalBox
}

export type GfoEscalatorWellSpec = {
  readonly id:
    | 'southB1To1f'
    | 'southCentralBankSouth'
    | 'southCentralBankNorth'
    | 'northB1To1f'
    | 'northKnowledgePlazaEast'
    | 'northKnowledgePlazaWest'
  readonly wing: 'south' | 'north'
  readonly fromY: GfoFloorY
  readonly toY: GfoFloorY
  readonly well: GfoLocalBox
}

export function gfoWingSite(wing: GfoWingId): Site {
  if (wing === 'south') return southWing
  if (wing === 'north') return northWing
  return { x: 0, z: 0, yaw: 0 }
}

export function gfoWingToWorld(wing: GfoWingId, u: number, v: number): Point {
  const site = gfoWingSite(wing)
  return localPoint(site.x, site.z, site.yaw, u, v)
}

function makeLiftSpec(
  id: GfoLiftShaftSpec['id'],
  wing: GfoWingId,
  u: number,
  v: number,
  localYaw: number,
  width: number,
  depth: number,
  approach: number,
  targetLevels: readonly GfoFloorY[],
): GfoLiftShaftSpec {
  const hw = width / 2
  const hd = depth / 2
  const dx = Math.sin(localYaw)
  const dz = Math.cos(localYaw)
  const lu = u + dx * (hd + approach)
  const lv = v + dz * (hd + approach)
  return {
    id,
    wing,
    u,
    v,
    localYaw,
    width,
    depth,
    approach,
    targetLevels,
    shaftBox: { u0: u - hw, u1: u + hw, v0: v - hd, v1: v + hd },
    landingBox: { u0: lu - 1.2, u1: lu + 1.2, v0: lv - 1.2, v1: lv + 1.2 },
  }
}

export const GFO_LIFT_SHAFTS = {
  // Existing South West core (faces +u east into South gallery; B1–9F)
  grandFrontSouthLift: makeLiftSpec(
    'grandFrontSouthLift',
    'south',
    -33.0,
    -68.0,
    Math.PI / 2,
    2.66,
    2.66,
    1.56,
    [-6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33],
  ),
  // New South East core (faces -u west onto Sozo-no-michi between COACH & Qu'il fait bon,
  // west of 1F ESTNATION u=11.0; B1–9F)
  gfoSouthEastLift: makeLiftSpec(
    'gfoSouthEastLift',
    'south',
    8.2,
    -70.0,
    -Math.PI / 2,
    2.66,
    2.66,
    1.56,
    [-6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33],
  ),
  // Existing North East Knowledge Plaza core (faces -u west into atrium; B1–6F + 9F Terrace Garden)
  grandFrontNorthLift: makeLiftSpec(
    'grandFrontNorthLift',
    'north',
    12.0,
    -92.0,
    -Math.PI / 2,
    2.66,
    2.66,
    1.56,
    [-6, 0, 6, 12, 15, 18, 22, 33],
  ),
  // New North West core (faces +u east, clear of Iori, The Lab., MUJI, west doors & 1F-2F escalator; B1–6F)
  gfoNorthWestLift: makeLiftSpec(
    'gfoNorthWestLift',
    'north',
    -42.0,
    -78.0,
    Math.PI / 2,
    2.66,
    2.66,
    1.56,
    [-6, 0, 6, 12, 15, 18, 22],
  ),
  // New Umekita Cellar public lift (world coords, faces north -z into Umekita Cellar / Umekita Plaza; B1–1F)
  umekitaCellarLift: makeLiftSpec(
    'umekitaCellarLift',
    'plaza',
    -68.0,
    -129.5,
    Math.PI,
    2.66,
    2.66,
    1.56,
    [-6, 0],
  ),
  // New InterContinental Osaka express shuttle inside Tower C north end (v in [-175, -135],
  // faces -u west into the North 1F/2F wide hall & arrives inside 20F Sky Lobby; 1F, 2F, 20F)
  interContinentalLift: makeLiftSpec(
    'interContinentalLift',
    'north',
    -6.0,
    -160.0,
    -Math.PI / 2,
    2.84,
    2.84,
    1.6,
    [0, 6, 76],
  ),
} as const satisfies Record<GfoLiftShaftSpec['id'], GfoLiftShaftSpec>

export const GFO_ESCALATOR_WELLS = {
  southB1To1f: {
    id: 'southB1To1f',
    wing: 'south',
    fromY: -6,
    toY: 0,
    well: { u0: -13.0, u1: -7.4, v0: -58.0, v1: -45.0 },
  },
  // Stacked 2F–9F South central escalator banks flanking grandFrontSouthLift (clear of 1F/2F rows & Apple)
  southCentralBankSouth: {
    id: 'southCentralBankSouth',
    wing: 'south',
    fromY: 6,
    toY: 33,
    well: { u0: -30.5, u1: -25.0, v0: -63.0, v1: -50.0 },
  },
  southCentralBankNorth: {
    id: 'southCentralBankNorth',
    wing: 'south',
    fromY: 6,
    toY: 33,
    well: { u0: -30.5, u1: -25.0, v0: -82.0, v1: -72.0 },
  },
  northB1To1f: {
    id: 'northB1To1f',
    wing: 'north',
    fromY: -6,
    toY: 0,
    well: { u0: -18.0, u1: -11.5, v0: -74.0, v1: -61.0 },
  },
  // Knowledge Plaza 2F–6F criss-cross escalator wells flanking atriumEdge (clear of MUJI, tree & columns)
  northKnowledgePlazaEast: {
    id: 'northKnowledgePlazaEast',
    wing: 'north',
    fromY: 6,
    toY: 22,
    well: { u0: 19.5, u1: 25.5, v0: -104.0, v1: -88.0 },
  },
  northKnowledgePlazaWest: {
    id: 'northKnowledgePlazaWest',
    wing: 'north',
    fromY: 6,
    toY: 22,
    well: { u0: -42.5, u1: -36.5, v0: -104.0, v1: -88.0 },
  },
} as const satisfies Record<GfoEscalatorWellSpec['id'], GfoEscalatorWellSpec>
