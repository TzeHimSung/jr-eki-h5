import { inRing, type Point } from '../../../../core/world.ts'

// ============================================================================
// Single Source of Truth — Hanshin Department Store Umeda Main Store
// Multi-Floor Expansion Core Contract (B2F, 3F–9F, 11F Sky Lobby & 12F Roof)
// Pure Node-safe geometry constants (ZERO Three.js / Canvas / DOM imports).
//
// World axes (aligned with hanshinLayout.ts towerBase):
//   -Z = North (JR Osaka Station / Midosuji North)
//   +Z = South (Road underpass -> South Terrace -> Ekimae 4)
//   +X = East  (Midosuji / Hankyu)
//   -X = West  (West Plaza / DIAMOR)
// ============================================================================

export type Box2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type HanshinRampSpec = {
  readonly id: string
  readonly fromY: number
  readonly toY: number
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
  readonly w: number
  readonly paired?: boolean
  readonly direction?: 1 | -1
}

export const HANSHIN_LEVELS = {
  B2: -12,
  B1: -6,
  F1: 0,
  F2: 6,
  F3: 12,
  F4: 15,
  F5: 18,
  F6: 22,
  F7: 26,
  F8: 29.5,
  F9: 33,
  F11: 45,
  F12: 51,
} as const

export const HANSHIN_CEIL_SPECS = {
  B2: { floorY: -12, ceilY: -7.6, cameraClear: 3.9, topY: -6 },
  F3: { floorY: 12, ceilY: 14.66, cameraClear: 2.38, topY: 15 },
  F4: { floorY: 15, ceilY: 17.66, cameraClear: 2.38, topY: 18 },
  F5: { floorY: 18, ceilY: 21.6, cameraClear: 3.3, topY: 22 },
  F6: { floorY: 22, ceilY: 25.6, cameraClear: 3.3, topY: 26 },
  F7: { floorY: 26, ceilY: 29.15, cameraClear: 2.85, topY: 29.5 },
  F8: { floorY: 29.5, ceilY: 32.65, cameraClear: 2.85, topY: 33 },
  F9: { floorY: 33, ceilY: 38.2, cameraClear: 4.6, topY: 39 },
  F11: { floorY: 45, ceilY: 49.8, cameraClear: 4.25, topY: 51 },
} as const

// Safe inset floor outlines strictly inside towerBase (x in [20.1,170.5], z in [185.0,340.7])
// clearing hanshinTower.ts folded porcelain petals and exterior glazing by >= 1.6 m.

// B2F: Hanshin Bar Yokocho (north block only, no south wing; links north-east to Hanshin East Gate B2)
export const HANSHIN_B2_OUTLINE: readonly Point[] = [
  [22.5, 187.2],
  [143.5, 187.2],
  [143.5, 237.2],
  [22.5, 237.2],
]

// B2F NE connector portal from Hanshin Bar Yokocho (z=187.2) to Hanshin Station East Gate eastHall (z=178.81)
// Clears existing eastHall lantern columns at (128.87, 173.74) and (137.96, 173.74).
export const HANSHIN_B2_EAST_PORTAL: Box2D = {
  x0: 119.5,
  x1: 126.5,
  z0: 178.2,
  z1: 187.8,
}

// 3F–7F: Full boomerang department store footprint (including west end over 1F office lobby & south wing over road)
export const HANSHIN_MID_OUTLINE: readonly Point[] = [
  [22.2, 187.2],
  [93.5, 187.0],
  [106.0, 189.2],
  [115.0, 193.2],
  [124.2, 198.6],
  [131.0, 205.2],
  [136.5, 212.5],
  [141.4, 220.4],
  [144.8, 229.0],
  [149.2, 241.5],
  [156.2, 263.0],
  [166.2, 298.8],
  [166.6, 304.8],
  [161.2, 323.5],
  [124.0, 321.0],
  [122.4, 261.0],
  [122.6, 237.6],
  [22.2, 237.2],
]

// 8F: Full boomerang footprint (slightly recessed at far south; south escalator & south lift omitted per 2026 floor plan)
export const HANSHIN_8F_OUTLINE: readonly Point[] = [
  [22.2, 187.2],
  [93.5, 187.0],
  [106.0, 189.2],
  [115.0, 193.2],
  [124.2, 198.6],
  [131.0, 205.2],
  [136.5, 212.5],
  [141.4, 220.4],
  [144.8, 229.0],
  [149.2, 241.5],
  [155.8, 263.0],
  [164.0, 296.0],
  [158.0, 316.0],
  [124.0, 314.0],
  [122.4, 261.0],
  [122.6, 237.6],
  [22.2, 237.2],
]

// 9F: Hanshin Daishokudo (truncated south wing ending ~15-20 m south of East Lifts, z <= 283)
export const HANSHIN_9F_OUTLINE: readonly Point[] = [
  [22.2, 187.2],
  [93.5, 187.0],
  [106.0, 189.2],
  [115.0, 193.2],
  [124.2, 198.6],
  [131.0, 205.2],
  [136.5, 212.5],
  [141.4, 220.4],
  [144.8, 229.0],
  [149.2, 241.5],
  [155.6, 263.0],
  [159.0, 282.5],
  [122.6, 282.5],
  [122.6, 237.6],
  [22.2, 237.2],
]

// 11F: Umeda South Hall / Sky Lobby east transfer vestibule (linking 9F->11F escalator to East Glass Lift C/D -> 12F Roof)
// Follows towerBase west step at (121.1, 240.4) -> (120.6, 261.1) with >= 1.8 m interior inset.
export const HANSHIN_11F_OUTLINE: readonly Point[] = [
  [116.0, 225.0],
  [144.0, 225.0],
  [152.0, 248.0],
  [156.5, 276.0],
  [122.6, 276.0],
  [122.6, 237.2],
  [116.0, 237.2],
]

// 12F: Open-air Rooftop Plaza (屋上広場, y = 51, roofHeight = 50.95)
// Strictly clears Twin Towers South office shaft (x in [21.45, 101.03], z in [185.61, 237.83]).
export const HANSHIN_12F_ROOF_OUTLINE: readonly Point[] = [
  [103.5, 188.5],
  [115.5, 192.8],
  [125.0, 198.2],
  [132.2, 205.0],
  [138.0, 212.8],
  [143.0, 221.2],
  [146.5, 230.0],
  [151.0, 242.0],
  [157.8, 263.5],
  [167.2, 298.5],
  [167.4, 304.8],
  [161.5, 326.0],
  [123.5, 324.0],
  [123.0, 240.0],
  [103.5, 239.5],
]

// 3 Interactive Public Elevator Cores (exact coordinates verified collision-free across B2–12F)
export const HANSHIN_WEST_LIFT = {
  x: 48.9,
  z: 191.2,
  yaw: 0, // opens +Z into sales floor
  width: 4.3,
  depth: 3.29,
  approach: 1.55,
  levels: [-6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33] as readonly number[],
  numbers: [-1, 1, 2, 3, 4, 5, 6, 7, 8, 9] as readonly number[],
  clearBox: { x0: 45.2, x1: 52.6, z0: 188.8, z1: 196.4 } as Box2D,
} as const

export const HANSHIN_CENTRAL_LIFT = {
  x: 104.2,
  z: 195.5,
  yaw: Math.PI, // opens -Z (north) — preserves existing B1-2F lift orientation
  width: 4.298,
  depth: 3.29,
  approach: 1.55,
  levels: [-12, -6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33] as readonly number[],
  numbers: [-2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9] as readonly number[],
  clearBox: { x0: 100.8, x1: 107.6, z0: 190.4, z1: 198.2 } as Box2D,
} as const

export const HANSHIN_EAST_LIFT = {
  x: 134.8,
  z: 235.4,
  yaw: -Math.PI / 2, // opens -X (west) into store / 11F lobby / 12F roof plaza
  width: 3.0,
  depth: 3.0,
  approach: 1.55,
  levels: [-6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33, 45, 51] as readonly number[],
  numbers: [-1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12] as readonly number[],
  clearBox: { x0: 129.5, x1: 137.4, z0: 232.6, z1: 238.2 } as Box2D,
} as const

export const HANSHIN_LIFT_CLEAR_BOXES: readonly Box2D[] = [
  HANSHIN_WEST_LIFT.clearBox,
  HANSHIN_CENTRAL_LIFT.clearBox,
  HANSHIN_EAST_LIFT.clearBox,
]

// Escalator banks (all slopes strictly <= 27 deg < 38 deg Recast limit)
// B2 <-> B1 paired escalators (placed strictly clear of B1 foodStands & existing B1->1F escalator)
export const HANSHIN_B2_RAMPS: readonly HanshinRampSpec[] = [
  { id: 'hs-b2-west', fromY: -12, toY: -6, x0: 64.6, z0: 190.5, x1: 78.6, z1: 190.5, w: 1.55, paired: true },
  { id: 'hs-b2-mid', fromY: -12, toY: -6, x0: 67.0, z0: 216.0, x1: 81.0, z1: 216.0, w: 1.55, paired: true },
]

// 2F -> 3F -> 4F -> 5F -> 6F -> 7F stacked paired escalators (West, Central, and South banks)
export const HANSHIN_MID_RAMPS: readonly HanshinRampSpec[] = [
  // 2F -> 3F (verified 0 hits against existing 2F rows/counters/piers)
  { id: 'hs-2f-3f-west', fromY: 6, toY: 12, x0: 64.6, z0: 195.9, x1: 78.1, z1: 195.9, w: 1.55, paired: true },
  { id: 'hs-2f-3f-mid', fromY: 6, toY: 12, x0: 99.0, z0: 232.0, x1: 112.5, z1: 232.0, w: 1.55, paired: true },
  { id: 'hs-2f-3f-south', fromY: 6, toY: 12, x0: 132.2, z0: 294.2, x1: 132.2, z1: 307.7, w: 1.55, paired: true },
  // 3F -> 4F (rise 3 m, run 7.4 m)
  { id: 'hs-3f-4f-west', fromY: 12, toY: 15, x0: 76.0, z0: 191.9, x1: 68.6, z1: 191.9, w: 1.55, paired: true },
  { id: 'hs-3f-4f-mid', fromY: 12, toY: 15, x0: 110.5, z0: 226.4, x1: 103.1, z1: 226.4, w: 1.55, paired: true },
  { id: 'hs-3f-4f-south', fromY: 12, toY: 15, x0: 137.5, z0: 305.0, x1: 137.5, z1: 297.6, w: 1.55, paired: true },
  // 4F -> 5F (rise 3 m, run 7.4 m)
  { id: 'hs-4f-5f-west', fromY: 15, toY: 18, x0: 68.6, z0: 195.9, x1: 76.0, z1: 195.9, w: 1.55, paired: true },
  { id: 'hs-4f-5f-mid', fromY: 15, toY: 18, x0: 103.1, z0: 232.0, x1: 110.5, z1: 232.0, w: 1.55, paired: true },
  { id: 'hs-4f-5f-south', fromY: 15, toY: 18, x0: 132.2, z0: 297.6, x1: 132.2, z1: 305.0, w: 1.55, paired: true },
  // 5F -> 6F (rise 4 m, run 9.6 m)
  { id: 'hs-5f-6f-west', fromY: 18, toY: 22, x0: 77.2, z0: 191.9, x1: 67.6, z1: 191.9, w: 1.55, paired: true },
  { id: 'hs-5f-6f-mid', fromY: 18, toY: 22, x0: 111.6, z0: 226.4, x1: 102.0, z1: 226.4, w: 1.55, paired: true },
  { id: 'hs-5f-6f-south', fromY: 18, toY: 22, x0: 137.5, z0: 306.0, x1: 137.5, z1: 296.4, w: 1.55, paired: true },
  // 6F -> 7F (rise 4 m, run 9.6 m)
  { id: 'hs-6f-7f-west', fromY: 22, toY: 26, x0: 67.6, z0: 195.9, x1: 77.2, z1: 195.9, w: 1.55, paired: true },
  { id: 'hs-6f-7f-mid', fromY: 22, toY: 26, x0: 102.0, z0: 232.0, x1: 111.6, z1: 232.0, w: 1.55, paired: true },
  { id: 'hs-6f-7f-south', fromY: 22, toY: 26, x0: 132.2, z0: 296.4, x1: 132.2, z1: 306.0, w: 1.55, paired: true },
]

// 7F -> 8F -> 9F (West & Central banks only; South bank terminates at 7F per real floor plans)
// + 9F -> 11F single up-escalator skipping 10F mechanical floor (rise 12 m, run 24 m = 26.6 deg)
export const HANSHIN_UPPER_RAMPS: readonly HanshinRampSpec[] = [
  // 7F -> 8F (rise 3.5 m, run 8.6 m)
  { id: 'hs-7f-8f-west', fromY: 26, toY: 29.5, x0: 76.8, z0: 191.9, x1: 68.2, z1: 191.9, w: 1.55, paired: true },
  { id: 'hs-7f-8f-mid', fromY: 26, toY: 29.5, x0: 111.2, z0: 226.4, x1: 102.6, z1: 226.4, w: 1.55, paired: true },
  // 8F -> 9F (rise 3.5 m, run 8.6 m)
  { id: 'hs-8f-9f-west', fromY: 29.5, toY: 33, x0: 68.2, z0: 195.9, x1: 76.8, z1: 195.9, w: 1.55, paired: true },
  { id: 'hs-8f-9f-mid', fromY: 29.5, toY: 33, x0: 102.6, z0: 232.0, x1: 111.2, z1: 232.0, w: 1.55, paired: true },
  // 9F -> 11F link escalator (uphill only per real Hanshin Umeda South Hall link; return via hanshinEastLift)
  { id: 'hs-9f-11f-hall', fromY: 33, toY: 45, x0: 125.5, z0: 245.0, x1: 125.5, z1: 269.0, w: 1.05, direction: 1 },
]

// 2F ceiling cutout rectangles for hanshin.ts (y=11.33) and hanshinTower.ts soffit (y=11.383)
// so players riding the 3 new 2F->3F escalators clear the 2F ceiling cleanly.
export const HANSHIN_2F_CEIL_CUTS: readonly Point[][] = [
  [
    [64.1, 194.1],
    [78.6, 194.1],
    [78.6, 197.7],
    [64.1, 197.7],
  ],
  [
    [98.5, 230.2],
    [113.0, 230.2],
    [113.0, 233.8],
    [98.5, 233.8],
  ],
  [
    [130.4, 293.7],
    [134.0, 293.7],
    [134.0, 308.2],
    [130.4, 308.2],
  ],
]

// Escalator clearance zones (keep shelves/tables/columns outside these boxes on respective floors)
export const HANSHIN_ESCALATOR_CLEAR_ZONES = {
  west: { x0: 61.5, x1: 81.5, z0: 189.2, z1: 198.5 } as Box2D,
  mid: { x0: 96.0, x1: 115.5, z0: 223.8, z1: 234.6 } as Box2D,
  south: { x0: 129.8, x1: 140.2, z0: 291.5, z1: 310.5 } as Box2D,
  hall9to11: { x0: 122.8, x1: 128.2, z0: 241.5, z1: 272.5 } as Box2D,
} as const

// Structural column grid aligned with existing 1F/2F piers inside 3F–9F
export const HANSHIN_UPPER_PIERS: readonly Point[] = [
  [45.0, 228.0],
  [51.21, 195.7],
  [89.71, 195.4],
  [90.15, 229.23],
  [110.38, 196.64],
  [130.91, 218.42],
  [140.81, 267.14],
  [128.78, 287.51],
  [148.22, 314.41],
]

export function inBox2D(b: Box2D, x: number, z: number, pad = 0): boolean {
  return x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad
}

export function inHanshinCoreClearance(x: number, z: number, floorY: number, pad = 0.6): boolean {
  for (const box of HANSHIN_LIFT_CLEAR_BOXES) {
    if (inBox2D(box, x, z, pad)) return true
  }
  if (floorY >= 12 && floorY <= 33) {
    if (inBox2D(HANSHIN_ESCALATOR_CLEAR_ZONES.west, x, z, pad)) return true
    if (inBox2D(HANSHIN_ESCALATOR_CLEAR_ZONES.mid, x, z, pad)) return true
  }
  if (floorY >= 12 && floorY <= 26 && inBox2D(HANSHIN_ESCALATOR_CLEAR_ZONES.south, x, z, pad)) return true
  if ((floorY === 33 || floorY === 45) && inBox2D(HANSHIN_ESCALATOR_CLEAR_ZONES.hall9to11, x, z, pad)) return true
  return false
}

export function inHanshinOutline(outline: readonly Point[], x: number, z: number): boolean {
  return inRing(outline as Point[], x, z)
}
