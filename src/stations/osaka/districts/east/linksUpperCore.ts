import { inRing, localPoint, type Point } from '../../../../core/world.ts'
import { hoshi } from './linksLayout.ts'

// ============================================================================
// Single Source of Truth — LINKS UMEDA / Yodobashi Umeda (3F–8F)
//   + Hotel Hankyu RESPIRE OSAKA (9F Sky Lobby, Grigliato CUOCA & Garden)
// Pure Node-safe geometry constants (ZERO Three.js / Canvas / DOM imports).
//
// Coordinate frames:
//   World frame:
//     -Z = North (Grand Front / Shibata)
//     +Z = South (JR Osaka Station / Carillon Plaza)
//     +X = East  (Hankyu / HEP)
//     -X = West  (Grand Front South / West Promenade)
//   hoshi frame ({ x: 146.86, z: -204.65, yaw: -0.398 }):
//     +u = ESE along LINKS North / RESPIRE tower long axis
//     -u = WNW toward Grand Front
//     -v = NNE toward linksC north curtain wall & Japanese Sky Garden
//     +v = SSW toward Yodobashi South existing store
// ============================================================================

export type Box2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type LinksRampSpec = {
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

export function hoshiPoint(u: number, v: number): Point {
  return localPoint(hoshi.x, hoshi.z, hoshi.yaw, u, v)
}

export function worldToHoshi(x: number, z: number): Point {
  const dx = x - hoshi.x
  const dz = z - hoshi.z
  const c = Math.cos(hoshi.yaw)
  const s = Math.sin(hoshi.yaw)
  return [c * dx - s * dz, s * dx + c * dz]
}

export const LINKS_LEVELS = {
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
} as const

export const LINKS_CEIL_SPECS = {
  F3: { floorY: 12, ceilY: 14.66, cameraClear: 2.38, topY: 15, maxShopH: 2.54 },
  F4: { floorY: 15, ceilY: 17.66, cameraClear: 2.38, topY: 18, maxShopH: 2.54 },
  F5: { floorY: 18, ceilY: 21.6, cameraClear: 3.3, topY: 22, maxShopH: 3.38 },
  F6: { floorY: 22, ceilY: 25.6, cameraClear: 3.3, topY: 26, maxShopH: 3.38 },
  F7: { floorY: 26, ceilY: 29.15, cameraClear: 2.85, topY: 29.5, maxShopH: 2.98 },
  F8: { floorY: 29.5, ceilY: 32.65, cameraClear: 2.85, topY: 33, maxShopH: 2.98 },
  F9: { floorY: 33, ceilY: 38.4, cameraClear: 4.95, topY: 38.8, maxShopH: 5.1 },
} as const

// 3F–8F combined Yodobashi South + LINKS North walkable outline.
// Strictly inset >= 1.5 m inside (southOutline U newFront), respecting the west
// exterior notch at [86, -184.7] so interior floors never clip exterior stone cladding.
export const LINKS_UPPER_OUTLINE: readonly Point[] = [
  [69.72, -138.42],
  [70.04, -132.0],
  [70.77, -129.84],
  [71.95, -127.67],
  [73.67, -125.4],
  [75.52, -123.82],
  [77.61, -122.64],
  [80.0, -121.63],
  [82.68, -121.0],
  [176.06, -121.1],
  [181.69, -122.05],
  [185.53, -123.46],
  [189.88, -125.92],
  [194.06, -129.43],
  [197.33, -133.37],
  [200.45, -137.87],
  [204.19, -144.16],
  [207.34, -150.55],
  [209.19, -155.13],
  [209.92, -157.59],
  [210.09, -159.87],
  [209.39, -162.82],
  [207.91, -165.53],
  [206.3, -167.14],
  [204.23, -168.43],
  [201.76, -169.2],
  [198.48, -169.2],
  [192.21, -167.83],
  [193.26, -176.31],
  [199.16, -177.69],
  [202.08, -179.58],
  [204.38, -182.77],
  [205.52, -185.74],
  [205.69, -188.87],
  [204.5, -194.27],
  [202.76, -196.92],
  [198.47, -199.57],
  [107.07, -237.89],
  [103.32, -238.93],
  [101.46, -238.36],
  [97.59, -235.3],
  [94.19, -230.21],
  [90.91, -223.36],
  [82.7, -190.43],
  [87.8, -187.5],
  [87.8, -182.8],
  [80.8, -183.1],
  [79.13, -180.91],
  [73.59, -158.47],
  [73.29, -151.35],
]

// Architectural boundary polyline separating Yodobashi South existing store from
// LINKS North tower on 3F–8F (open connector aisle with ceiling/lighting transition).
export const LINKS_SEAM_POLYLINE: readonly Point[] = [
  [86.0, -184.7],
  [121.4, -184.8],
  [157.6, -169.3],
  [192.8, -169.5],
]

// 9F Hotel Hankyu RESPIRE OSAKA full podium roof inset inside newFront (y = 33.0, deck at 32.92).
export const RESPIRE_9F_PODIUM_OUTLINE: readonly Point[] = [
  [192.65, -171.01],
  [193.35, -176.22],
  [199.2, -177.6],
  [202.15, -179.51],
  [204.47, -182.72],
  [205.62, -185.72],
  [205.79, -188.88],
  [204.59, -194.31],
  [202.83, -197.0],
  [198.51, -199.66],
  [107.11, -237.98],
  [103.32, -239.04],
  [101.41, -238.45],
  [97.52, -235.37],
  [94.11, -230.26],
  [90.82, -223.39],
  [82.7, -190.43],
  [84.23, -187.83],
  [86.48, -186.2],
  [121.71, -186.3],
  [157.9, -170.8],
  [192.61, -171.0],
]

// 9F walkable perimeter: U-shaped Open-Air Japanese Sky Garden (West + North + East)
// + Main Indoor Hotel Hall (Lobby, Front Desk, Grigliato CUOCA, Banquet Foyer)
// + SW Hotel Shuttle Lift Vestibule (excludes south non-public mechanical deck).
export const RESPIRE_9F_WALK_OUTLINE: readonly Point[] = [
  // East garden outer corner -> North garden edge -> West garden outer corner (follows newFront inset)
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
  // Step in along SW garden southern boundary to the SW shuttle lift vestibule
  hoshiPoint(-43.0, 10.2),
  hoshiPoint(-43.0, 20.0),
  hoshiPoint(-35.2, 20.0),
  hoshiPoint(-35.2, 10.3),
  // Main hotel south wall (v = +10.3) -> east garden southern return
  hoshiPoint(42.2, 10.3),
  hoshiPoint(53.2, 10.3),
]

// 9F Indoor ceiling & climate-controlled hall envelope in hoshi local coords:
// Main roofLine footprint (u in [-41.2, 42.2], v in [-11.2, 10.3]) + SW shuttle lift hall.
export const RESPIRE_9F_INDOOR_OUTLINE: readonly Point[] = [
  hoshiPoint(-41.2, -11.2),
  hoshiPoint(42.2, -11.2),
  hoshiPoint(42.2, 10.3),
  hoshiPoint(-35.2, 10.3),
  hoshiPoint(-35.2, 20.0),
  hoshiPoint(-43.0, 20.0),
  hoshiPoint(-43.0, 10.3),
  hoshiPoint(-41.2, 10.3),
]

// 2 Interactive Public Elevator Cores
// 1) Central LINKS UMEDA / Yodobashi Lift extended from B1–2F to B1–8F (9 stops)
export const LINKS_MAIN_LIFT = {
  x: 166.0,
  z: -165.0,
  yaw: 0, // opens +Z south into main concourse
  width: 2.86,
  depth: 3.44,
  approach: 1.54,
  levels: [-6, 0, 6, 12, 15, 18, 22, 26, 29.5] as readonly number[],
  numbers: [-1, 1, 2, 3, 4, 5, 6, 7, 8] as readonly number[],
  clearBox: { x0: 163.2, x1: 168.8, z0: -167.8, z1: -160.2 } as Box2D,
} as const

// 2) Hotel Hankyu RESPIRE OSAKA Express Shuttle Lift (1F, 2F, 8F, 9F — 4 public stops;
//    skips 3F–6F retail & restricts 7F to hotel guests per real 2026 floor guides)
const [rx, rz] = hoshiPoint(-39.5, 17.5)
export const RESPIRE_EXPRESS_LIFT = {
  x: +rx.toFixed(2),
  z: +rz.toFixed(2),
  hoshiU: -39.5,
  hoshiV: 17.5,
  yaw: hoshi.yaw + Math.PI, // faces -v north into 1F/2F foyer, 8F hotel portal & 9F Sky Lobby
  width: 3.4,
  depth: 2.9,
  approach: 1.55,
  levels: [0, 6, 29.5, 33] as readonly number[],
  numbers: [1, 2, 8, 9] as readonly number[],
  // Continuous structural shaft floors (solid non-interactive core on 3F–7F)
  passThroughLevels: [12, 15, 18, 22, 26] as readonly number[],
  clearBox: { x0: 99.6, x1: 108.4, z0: -210.0, z1: -200.4 } as Box2D,
} as const

// Escalator banks (all slopes strictly <= 25 deg < 38 deg Recast limit)
// Bank 1: Yodobashi South-Central (x=143.3 & 147.8)
// Bank 2: Yodobashi/LINKS East (x=179.0 & 183.5)
// Bank 3: LINKS North Signature 4-Lane Stacked Bank (hoshi frame v=16.0 & 11.5)
// Bank 4: Hotel Hankyu RESPIRE 8F <-> 9F Dedicated Escalator (hoshi frame v=-8.2)
function hoshiRamp(
  id: string,
  fromY: number,
  toY: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  w = 1.55,
): LinksRampSpec {
  const [x0, z0] = hoshiPoint(u0, v0)
  const [x1, z1] = hoshiPoint(u1, v1)
  return {
    id,
    fromY,
    toY,
    x0: +x0.toFixed(2),
    z0: +z0.toFixed(2),
    x1: +x1.toFixed(2),
    z1: +z1.toFixed(2),
    w,
    paired: true,
  }
}

// 2F -> 3F -> 4F -> 5F ramps (owned by w2-links-mid / linksMidLayout.ts)
export const LINKS_MID_RAMPS: readonly LinksRampSpec[] = [
  // 2F -> 3F (rise 6.0 m, run 13.0–13.5 m, verified 0 hits on 2F)
  { id: 'lk-2f-3f-south', fromY: 6, toY: 12, x0: 143.3, z0: -156.0, x1: 143.3, z1: -169.0, w: 1.55, paired: true },
  { id: 'lk-2f-3f-east', fromY: 6, toY: 12, x0: 179.0, z0: -166.0, x1: 179.0, z1: -153.0, w: 1.55, paired: true },
  hoshiRamp('lk-2f-3f-north', 6, 12, 13.25, 16.0, 26.75, 16.0, 1.55),
  // 3F -> 4F (rise 3.0 m, run 7.4–7.6 m)
  { id: 'lk-3f-4f-south', fromY: 12, toY: 15, x0: 147.8, z0: -166.0, x1: 147.8, z1: -158.6, w: 1.55, paired: true },
  { id: 'lk-3f-4f-east', fromY: 12, toY: 15, x0: 183.5, z0: -155.8, x1: 183.5, z1: -163.2, w: 1.55, paired: true },
  hoshiRamp('lk-3f-4f-north', 12, 15, 24.0, 11.5, 16.4, 11.5, 1.55),
  // 4F -> 5F (rise 3.0 m, run 7.4–7.6 m)
  { id: 'lk-4f-5f-south', fromY: 15, toY: 18, x0: 143.3, z0: -158.6, x1: 143.3, z1: -166.0, w: 1.55, paired: true },
  { id: 'lk-4f-5f-east', fromY: 15, toY: 18, x0: 179.0, z0: -163.2, x1: 179.0, z1: -155.8, w: 1.55, paired: true },
  hoshiRamp('lk-4f-5f-north', 15, 18, 16.4, 16.0, 24.0, 16.0, 1.55),
]

// 5F -> 6F -> 7F -> 8F ramps (owned by w2-links-upper / linksUpperLayout.ts)
export const LINKS_UPPER_RAMPS: readonly LinksRampSpec[] = [
  // 5F -> 6F (rise 4.0 m, run 9.6–9.8 m)
  { id: 'lk-5f-6f-south', fromY: 18, toY: 22, x0: 147.8, z0: -167.2, x1: 147.8, z1: -157.6, w: 1.55, paired: true },
  { id: 'lk-5f-6f-east', fromY: 18, toY: 22, x0: 183.5, z0: -154.6, x1: 183.5, z1: -164.2, w: 1.55, paired: true },
  hoshiRamp('lk-5f-6f-north', 18, 22, 25.2, 11.5, 15.4, 11.5, 1.55),
  // 6F -> 7F (rise 4.0 m, run 9.6–9.8 m)
  { id: 'lk-6f-7f-south', fromY: 22, toY: 26, x0: 143.3, z0: -157.6, x1: 143.3, z1: -167.2, w: 1.55, paired: true },
  { id: 'lk-6f-7f-east', fromY: 22, toY: 26, x0: 179.0, z0: -164.2, x1: 179.0, z1: -154.6, w: 1.55, paired: true },
  hoshiRamp('lk-6f-7f-north', 22, 26, 15.4, 16.0, 25.2, 16.0, 1.55),
  // 7F -> 8F (rise 3.5 m, run 8.6–8.8 m)
  { id: 'lk-7f-8f-south', fromY: 26, toY: 29.5, x0: 147.8, z0: -166.6, x1: 147.8, z1: -158.0, w: 1.55, paired: true },
  { id: 'lk-7f-8f-east', fromY: 26, toY: 29.5, x0: 183.5, z0: -155.2, x1: 183.5, z1: -163.8, w: 1.55, paired: true },
  hoshiRamp('lk-7f-8f-north', 26, 29.5, 24.6, 11.5, 15.8, 11.5, 1.55),
]

// 8F <-> 9F dedicated Hotel Hankyu RESPIRE escalator (owned by w2-links-respire / linksRespireLayout.ts)
export const RESPIRE_8F_9F_RAMPS: readonly LinksRampSpec[] = [
  hoshiRamp('lk-8f-9f-respire', 29.5, 33, -13.0, -8.2, -4.0, -8.2, 1.5),
]

// 2F ceiling cutout polygons for links.ts (y=11.82 flat slab & y=11.23 timber ceiling slats)
function rampCutPoly(r: LinksRampSpec, padAlong = 0.55, padSide = 0.3): Point[] {
  const dx = r.x1 - r.x0
  const dz = r.z1 - r.z0
  const len = Math.hypot(dx, dz)
  const ux = dx / len
  const uz = dz / len
  const nx = -uz
  const nz = ux
  const hw = r.w + padSide
  const ax = r.x0 - ux * padAlong
  const az = r.z0 - uz * padAlong
  const bx = r.x1 + ux * padAlong
  const bz = r.z1 + uz * padAlong
  return [
    [+(ax - nx * hw).toFixed(2), +(az - nz * hw).toFixed(2)],
    [+(ax + nx * hw).toFixed(2), +(az + nz * hw).toFixed(2)],
    [+(bx + nx * hw).toFixed(2), +(bz + nz * hw).toFixed(2)],
    [+(bx - nx * hw).toFixed(2), +(bz - nz * hw).toFixed(2)],
  ]
}

export const LINKS_2F_CEIL_CUTS: readonly Point[][] = LINKS_MID_RAMPS.filter((r) => r.fromY === 6).map((r) =>
  rampCutPoly(r),
)

// Axis-aligned / local clearance zones so no shelf, table, or column intrudes into lifts/escalators
export const LINKS_CLEAR_BOXES = {
  mainLift: LINKS_MAIN_LIFT.clearBox,
  respireLift: RESPIRE_EXPRESS_LIFT.clearBox,
  southEsc: { x0: 140.4, x1: 150.8, z0: -171.6, z1: -153.4 } as Box2D,
  eastEsc: { x0: 176.0, x1: 186.4, z0: -168.6, z1: -150.6 } as Box2D,
  northEsc: { x0: 149.8, x1: 169.8, z0: -191.5, z1: -175.8 } as Box2D,
  respireEsc: { x0: 134.8, x1: 149.8, z0: -220.4, z1: -210.6 } as Box2D,
} as const

// Structural column grid inside 3F–8F aligned with existing Yodobashi piers (strictly clear of all shafts)
export const LINKS_UPPER_PIERS: readonly Point[] = [
  // Yodobashi South two rows (excluding x=180.36 at z=-169.86 near East esc)
  [85.2, -134.56],
  [99.8, -134.56],
  [112.6, -134.56],
  [125.4, -134.56],
  [137.8, -134.56],
  [150.9, -134.56],
  [169.06, -134.56],
  [180.36, -134.56],
  [85.2, -169.86],
  [99.8, -169.86],
  [112.6, -169.86],
  [125.4, -169.86],
  [137.8, -169.86],
  // LINKS North structural piers (hoshi frame aligned with RESPIRE tower columns)
  hoshiPoint(-32, -4),
  hoshiPoint(-18, -4),
  hoshiPoint(-4, -4),
  hoshiPoint(10, -4),
  hoshiPoint(26, -4),
  hoshiPoint(40, -4),
  hoshiPoint(-24, 10),
  hoshiPoint(-6, 10),
  hoshiPoint(38, 10),
]

export function inBox2D(b: Box2D, x: number, z: number, pad = 0): boolean {
  return x >= b.x0 - pad && x <= b.x1 + pad && z >= b.z0 - pad && z <= b.z1 + pad
}

export function inLinksCoreClearance(x: number, z: number, floorY: number, pad = 0.6): boolean {
  if (inBox2D(LINKS_CLEAR_BOXES.mainLift, x, z, pad)) return true
  if (inBox2D(LINKS_CLEAR_BOXES.respireLift, x, z, pad)) return true
  if (floorY >= 12 && floorY <= 29.5) {
    if (inBox2D(LINKS_CLEAR_BOXES.southEsc, x, z, pad)) return true
    if (inBox2D(LINKS_CLEAR_BOXES.eastEsc, x, z, pad)) return true
    if (inBox2D(LINKS_CLEAR_BOXES.northEsc, x, z, pad)) return true
  }
  if ((floorY === 29.5 || floorY === 33) && inBox2D(LINKS_CLEAR_BOXES.respireEsc, x, z, pad)) return true
  return false
}

export function inLinksUpperOutline(x: number, z: number): boolean {
  return inRing(LINKS_UPPER_OUTLINE as Point[], x, z)
}

export function inRespireWalkOutline(x: number, z: number): boolean {
  return inRing(RESPIRE_9F_WALK_OUTLINE as Point[], x, z)
}

export function inRespireIndoorOutline(x: number, z: number): boolean {
  return inRing(RESPIRE_9F_INDOOR_OUTLINE as Point[], x, z)
}
