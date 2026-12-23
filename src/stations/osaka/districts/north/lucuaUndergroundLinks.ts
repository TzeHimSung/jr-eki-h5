import type { Point, Ramp } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type LucuaEscalatorSpec = {
  readonly id: 'farWest' | 'midWest' | 'midEast' | 'east'
  readonly zone: 'foodHall' | 'barchica'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly labelJp: string
  readonly labelEn: string
}

// ============================================================================
// Single Source of Truth — North Gate LUCUA & LUCUA 1100 Underground Bounds
// Pure Node-safe layout contract (zero Three.js / Canvas / DOM imports).
// (2026-12-15 official floor plan orientation:
//   B1F: West = LUCUA 1100, East = LUCUA East
//   B2F: West = LUCUA FOOD HALL (Kitchen & Market + 15 shops),
//        Central-East wide + East narrow alley = LUCUA Barchica (26 shops))
// ============================================================================

export const LUCUA_B1_Y = -6
export const LUCUA_B1_CEIL_LOCAL_Y = 4.12 // matches stationUnderpass.ts (world y = -1.88)

export const LUCUA_B2_Y = -12
export const LUCUA_B2_CEIL_LOCAL_Y = 4.35 // world y = -7.65 (matches UMEDA FOOD HALL B2)
export const LUCUA_B2_CEIL_WORLD_Y = LUCUA_B2_Y + LUCUA_B2_CEIL_LOCAL_Y // -7.65
export const LUCUA_B2_WELL_TOP_WORLD_Y = -6.02 // seals cleanly under B1 slab (y = -6)
export const LUCUA_B2_CAMERA_CLEAR = 3.65 // for cameraCeilings.ts room(..., -12, 3.65, -6, ...)

// B1F (y = -6, style: 'subway') footprints
// Note: x1 = -22.5 (overlapping 0.5 m into the existing [-23, -13] west escalator bay,
// still 2.07 m clear of the -18.65 escalator rail) and z1 = -103.5 keep every
// polygon-clipping union edge strictly transverse to rotated passages.
export const LUCUA_B1_WEST_BOUNDS: Bounds2D = { x0: -112, x1: -22.5, z0: -104, z1: -64 }
export const LUCUA_B1_WEST_NORTH_LINK: Bounds2D = { x0: -64, x1: -50, z0: -117, z1: -103.5 }
export const LUCUA_B1_WEST_EAST_SOUTH_SEAM: Bounds2D = { x0: -24.5, x1: -19, z0: -78, z1: -66 }
export const LUCUA_B1_WEST_EAST_NORTH_SEAM: Bounds2D = { x0: -26, x1: -7.5, z0: -101.5, z1: -92.5 }
export const LUCUA_B1_EAST_BOUNDS: Bounds2D = { x0: 19, x1: 118, z0: -93, z1: -76 }
export const LUCUA_B1_EAST_NORTH_STRIP: Bounds2D = { x0: 22, x1: 112, z0: -104.5, z1: -101 }

// B2F (y = -12, style: 'gallery') footprints
export const LUCUA_B2_FOODHALL_BOUNDS: Bounds2D = { x0: -112, x1: -16, z0: -104, z1: -64 }
export const LUCUA_B2_BARCHICA_WIDE_BOUNDS: Bounds2D = { x0: -16, x1: 24, z0: -104, z1: -64 }
export const LUCUA_B2_BARCHICA_ALLEY_BOUNDS: Bounds2D = { x0: 24, x1: 118, z0: -96, z1: -72 }
export const LUCUA_B2_BARCHICA_EAST_FLARE: Bounds2D = { x0: 118, x1: 126, z0: -96, z1: -69.5 }

// Unified 10-vertex perimeter of all B2F walkable areas for cameraCeilings.ts
export const lucuaB2Outline: Point[] = [
  [LUCUA_B2_FOODHALL_BOUNDS.x0, LUCUA_B2_FOODHALL_BOUNDS.z0], // (-112, -104)
  [LUCUA_B2_BARCHICA_WIDE_BOUNDS.x1, LUCUA_B2_BARCHICA_WIDE_BOUNDS.z0], // (24, -104)
  [LUCUA_B2_BARCHICA_ALLEY_BOUNDS.x0, LUCUA_B2_BARCHICA_ALLEY_BOUNDS.z0], // (24, -96)
  [LUCUA_B2_BARCHICA_EAST_FLARE.x1, LUCUA_B2_BARCHICA_EAST_FLARE.z0], // (126, -96)
  [LUCUA_B2_BARCHICA_EAST_FLARE.x1, LUCUA_B2_BARCHICA_EAST_FLARE.z1], // (126, -69.5)
  [LUCUA_B2_BARCHICA_EAST_FLARE.x0, LUCUA_B2_BARCHICA_EAST_FLARE.z1], // (118, -69.5)
  [LUCUA_B2_BARCHICA_ALLEY_BOUNDS.x1, LUCUA_B2_BARCHICA_ALLEY_BOUNDS.z1], // (118, -72)
  [LUCUA_B2_BARCHICA_ALLEY_BOUNDS.x0, LUCUA_B2_BARCHICA_ALLEY_BOUNDS.z1], // (24, -72)
  [LUCUA_B2_BARCHICA_WIDE_BOUNDS.x1, LUCUA_B2_BARCHICA_WIDE_BOUNDS.z1], // (24, -64)
  [LUCUA_B2_FOODHALL_BOUNDS.x0, LUCUA_B2_FOODHALL_BOUNDS.z1], // (-112, -64)
]

// Mandatory lift shaft & landing exclusion zones (keep 100% free of shops/tables/pillars)
export const ATRIUM_LIFT_SHAFT_BOX: Bounds2D = { x0: 13.9, x1: 17.8, z0: -74.79, z1: -71.88 }
export const ATRIUM_LIFT_B1_CLEAR: Bounds2D = { x0: 13.5, x1: 23.0, z0: -76.5, z1: -70.0 }
export const ATRIUM_LIFT_B2_CLEAR: Bounds2D = { x0: 13.5, x1: 24.5, z0: -77.5, z1: -69.5 }

export const CARILLON_LIFT_SHAFT_BOX: Bounds2D = { x0: 121.28, x1: 124.02, z0: -79.59, z1: -75.68 }
export const CARILLON_LIFT_B1_CLEAR: Bounds2D = { x0: 119.0, x1: 126.5, z0: -79.8, z1: -69.5 }
export const CARILLON_LIFT_B2_CLEAR: Bounds2D = { x0: 118.5, x1: 126.0, z0: -80.2, z1: -69.5 }

// Four paired B2 (-12) -> B1 (-6) public escalators (w = 1.72, horizontal length = 11.6 m)
export const LUCUA_B2_ESCALATORS: readonly LucuaEscalatorSpec[] = [
  {
    id: 'farWest',
    zone: 'foodHall',
    from: [-96.0, -84.0],
    to: [-84.4, -84.0],
    w: 1.72,
    labelJp: 'キッチン＆マーケット 扶梯',
    labelEn: 'Kitchen & Market Escalators',
  },
  {
    id: 'midWest',
    zone: 'foodHall',
    from: [-56.0, -84.0],
    to: [-44.4, -84.0],
    w: 1.72,
    labelJp: 'ルクア フードホール 扶梯',
    labelEn: 'LUCUA Food Hall Escalators',
  },
  {
    id: 'midEast',
    zone: 'barchica',
    from: [34.26, -84.5],
    to: [45.86, -84.5],
    w: 1.72,
    labelJp: 'バルチカ西・ルクア B1 扶梯',
    labelEn: 'Barchica West / LUCUA East B1 Escalators',
  },
  {
    id: 'east',
    zone: 'barchica',
    from: [94.31, -84.5],
    to: [82.71, -84.5],
    w: 1.72,
    labelJp: 'バルチカ東・ルクア B1 扶梯',
    labelEn: 'Barchica East / LUCUA East B1 Escalators',
  },
] as const

export const lucuaUndergroundLinksPlan = floorplan()
const linksAt = lucuaUndergroundLinksPlan.at()
for (const esc of LUCUA_B2_ESCALATORS) {
  linksAt.stairs(LUCUA_B2_Y, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', 6)
}

export const lucuaB2Ramps: readonly Ramp[] = lucuaUndergroundLinksPlan.ramps

// Exact axis-aligned B1 cutout / B2 ceiling well rectangles for each B2->B1 escalator
export const LUCUA_B2_WELL_HOLES: readonly Bounds2D[] = LUCUA_B2_ESCALATORS.map((e) => ({
  x0: Math.min(e.from[0], e.to[0]),
  x1: Math.max(e.from[0], e.to[0]),
  z0: Math.min(e.from[1], e.to[1]) - e.w,
  z1: Math.max(e.from[1], e.to[1]) + e.w,
}))

// Helper for B1/B2 art authors to skip ceiling tiles cleanly over B2->B1 escalator wells
export function inLucuaB2Well(x: number, z: number, pad = 0): boolean {
  for (const h of LUCUA_B2_WELL_HOLES) {
    if (x >= h.x0 - pad && x <= h.x1 + pad && z >= h.z0 - pad && z <= h.z1 + pad) return true
  }
  return false
}
