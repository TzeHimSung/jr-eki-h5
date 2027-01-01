import { inRing, type Point } from '../../../../core/world.ts'
import {
  HANKYU_ATRIUM_VOID,
  HANKYU_ATRIUM_VOID_BOX_UV,
  HANKYU_ATRIUM_VOID_UV,
  HANKYU_GUIDE_PILLARS_UV,
  HANKYU_JR_WINDOW_BAY,
  HANKYU_LIFT_CLEAR_9F,
  HANKYU_LIFT_LANDING_UV,
  HANKYU_LIFT_POS_UV,
  HANKYU_LIFT_SHAFT_UV,
  hankyuLocal,
  hankyuSite,
  hankyuUpperOutline,
  hankyuUpperOutlineUV,
  inHankyuAtriumVoidUV,
  inHankyuLiftClearUV,
  inHankyuUpperOutlineUV,
  inLocalBox,
  localBoxRingUV,
  localBoxToWorldRing,
  worldToHankyu,
  type LocalBox,
} from './hankyuUpperLinks.ts'

// ============================================================================
// Single Source of Truth — Hankyu Department Store Umeda Main Store
// Wave 3 Multi-Floor Closure: 3F–8F & 11F–13F (+ 13F Winter-Closed Visual Roof)
// Pure Node-safe geometry contract (ZERO Three.js / Canvas / DOM imports).
//
// Coordinate frame: `hankyuSite` (= arcade: { x: 284, z: 39, yaw: -0.532 })
//   +u = ESE (コンコース側 / Concourse side)
//   -u = WNW (JR側 / JR Osaka Station side)
//   -v = NNE (阪急電車側 / Hankyu Terminal side)
//   +v = SSW (御堂筋側・阪神側 / Midosuji & Hanshin side)
// ============================================================================

export {
  HANKYU_ATRIUM_VOID,
  HANKYU_ATRIUM_VOID_BOX_UV,
  HANKYU_ATRIUM_VOID_UV,
  HANKYU_GUIDE_PILLARS_UV,
  HANKYU_JR_WINDOW_BAY,
  HANKYU_LIFT_CLEAR_9F,
  HANKYU_LIFT_LANDING_UV,
  HANKYU_LIFT_POS_UV,
  HANKYU_LIFT_SHAFT_UV,
  hankyuLocal,
  hankyuSite,
  hankyuUpperOutline,
  hankyuUpperOutlineUV,
  inHankyuAtriumVoidUV,
  inHankyuLiftClearUV,
  inHankyuUpperOutlineUV,
  inLocalBox,
  localBoxRingUV,
  localBoxToWorldRing,
  worldToHankyu,
  type LocalBox,
}

export type HankyuMidRampSpec = {
  readonly id: string
  readonly bank: 'hanshin' | 'concourse' | 'midosuji' | 'west' | 'connector'
  readonly fromY: number
  readonly toY: number
  readonly fromUV: readonly [u: number, v: number]
  readonly toUV: readonly [u: number, v: number]
  readonly w: number
  readonly paired: true
  readonly wellUV: LocalBox
  readonly labelJp: string
  readonly labelEn: string
}

export const HANKYU_ALL_LEVELS = {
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
  F10: 39,
  F11: 45,
  F12: 51,
  F13: 56,
} as const

// Every ceiling strictly < nextFloorY - 0.549 so upper escalator underframes NEVER poke through!
export const HANKYU_CEIL_SPECS = {
  F3: { floorY: 12, ceilY: 14.42, localCeilY: 2.42, cameraClear: 2.26, topY: 15, maxShopH: 2.34 },
  F4: { floorY: 15, ceilY: 17.42, localCeilY: 2.42, cameraClear: 2.26, topY: 18, maxShopH: 2.34 },
  F5: { floorY: 18, ceilY: 21.4, localCeilY: 3.4, cameraClear: 3.15, topY: 22, maxShopH: 3.28 },
  F6: { floorY: 22, ceilY: 25.4, localCeilY: 3.4, cameraClear: 3.15, topY: 26, maxShopH: 3.28 },
  F7: { floorY: 26, ceilY: 28.92, localCeilY: 2.92, cameraClear: 2.72, topY: 29.5, maxShopH: 2.82 },
  F8: { floorY: 29.5, ceilY: 32.42, localCeilY: 2.92, cameraClear: 2.72, topY: 33, maxShopH: 2.82 },
  F11: { floorY: 45, ceilY: 49.8, localCeilY: 4.8, cameraClear: 4.25, topY: 51, maxShopH: 4.55 },
  F12: { floorY: 51, ceilY: 55.1, localCeilY: 4.1, cameraClear: 3.65, topY: 56, maxShopH: 3.92 },
  F13: { floorY: 56, ceilY: 60.2, localCeilY: 4.2, cameraClear: 3.75, topY: 61, maxShopH: 4.02 },
} as const

// Raised 4-storey Festival Plaza Atrium ceiling (9F y=33 -> 12F ceiling y=55.6, cleanly under 13F y=56.0 slab)
export const HANKYU_ATRIUM_4F_ROOF_Y = 55.6
export const HANKYU_ATRIUM_4F_COVE_Y = 55.0

// Per-floor Hankyu JR-Side Elevator shaft height strictly below every ceiling underside
export function hankyuLiftShaftHeight(y: number): number {
  if (y === -12) return 4.0
  if (y === -6) return 4.2
  if (y === 0 || y === 6) return 5.32
  if (y === 12 || y === 15) return 2.39
  if (y === 18 || y === 22) return 3.36
  if (y === 26 || y === 29.5) return 2.88
  if (y === 33 || y === 39 || y === 45) return 4.76
  if (y === 51) return 4.06
  if (y === 56) return 4.16
  return 3.36
}

export const HANKYU_DEPT_LIFT_LEVELS: readonly number[] = [
  -12, -6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33, 39, 45, 51, 56,
]
export const HANKYU_DEPT_LIFT_NUMBERS: readonly number[] = [
  -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
]

// Helper to compute exact axis-aligned LocalBox well for a paired escalator along U or V
function wellFor(fromUV: readonly [number, number], toUV: readonly [number, number], w: number): LocalBox {
  const [u0, v0] = fromUV
  const [u1, v1] = toUV
  if (Math.abs(u1 - u0) < 0.01) {
    return {
      u0: +(u0 - w).toFixed(2),
      u1: +(u0 + w).toFixed(2),
      v0: Math.min(v0, v1),
      v1: Math.max(v0, v1),
    }
  }
  return {
    u0: Math.min(u0, u1),
    u1: Math.max(u0, u1),
    v0: +(v0 - w).toFixed(2),
    v1: +(v0 + w).toFixed(2),
  }
}

function makeRamp(
  id: string,
  bank: HankyuMidRampSpec['bank'],
  fromY: number,
  toY: number,
  fromUV: readonly [number, number],
  toUV: readonly [number, number],
  w: number,
  labelJp: string,
  labelEn: string,
): HankyuMidRampSpec {
  return {
    id,
    bank,
    fromY,
    toY,
    fromUV,
    toUV,
    w,
    paired: true,
    wellUV: wellFor(fromUV, toUV, w),
    labelJp,
    labelEn,
  }
}

// 1. Mid-Low Escalators: 2F->3F->4F->5F (owned by w3-hankyu-midlow / hankyuMidLowLayout.ts)
export const HANKYU_MIDLOW_RAMPS: readonly HankyuMidRampSpec[] = [
  // 2F -> 3F (verified 324/324 & 333/333 clear on 2F flagshipLayout.ts)
  makeRamp('hk-2f-3f-hanshin', 'hanshin', 6, 12, [-31.5, 100.0], [-31.5, 113.0], 1.65, '阪神側エスカレーター（2F–3F）', 'Hanshin-Side Escalators (2F–3F)'),
  makeRamp('hk-2f-3f-midosuji', 'midosuji', 6, 12, [-2.0, 127.0], [11.0, 127.0], 1.65, '御堂筋側エスカレーター（2F–3F）', 'Midosuji-Side Escalators (2F–3F)'),
  // 3F -> 4F (rise 3.0 m, run 7.6 m)
  makeRamp('hk-3f-4f-hanshin', 'hanshin', 12, 15, [-25.0, 113.0], [-25.0, 105.4], 1.65, '阪神側エスカレーター（3F–4F）', 'Hanshin-Side Escalators (3F–4F)'),
  makeRamp('hk-3f-4f-concourse', 'concourse', 12, 15, [-6.5, 50.0], [-6.5, 42.4], 1.65, 'コンコース側エスカレーター（3F–4F）', 'Concourse-Side Escalators (3F–4F)'),
  makeRamp('hk-3f-4f-midosuji', 'midosuji', 12, 15, [9.0, 131.8], [1.4, 131.8], 1.65, '御堂筋側エスカレーター（3F–4F）', 'Midosuji-Side Escalators (3F–4F)'),
  // 4F -> 5F (rise 3.0 m, run 7.6 m)
  makeRamp('hk-4f-5f-hanshin', 'hanshin', 15, 18, [-31.5, 105.4], [-31.5, 113.0], 1.65, '阪神側エスカレーター（4F–5F）', 'Hanshin-Side Escalators (4F–5F)'),
  makeRamp('hk-4f-5f-concourse', 'concourse', 15, 18, [-1.8, 42.4], [-1.8, 50.0], 1.65, 'コンコース側エスカレーター（4F–5F）', 'Concourse-Side Escalators (4F–5F)'),
  makeRamp('hk-4f-5f-midosuji', 'midosuji', 15, 18, [1.4, 127.0], [9.0, 127.0], 1.65, '御堂筋側エスカレーター（4F–5F）', 'Midosuji-Side Escalators (4F–5F)'),
]

// 2. Mid-High Escalators: 5F->6F->7F->8F->9F (owned by w3-hankyu-midhigh / hankyuMidHighLayout.ts)
export const HANKYU_MIDHIGH_RAMPS: readonly HankyuMidRampSpec[] = [
  // 5F -> 6F (rise 4.0 m, run 9.6 m)
  makeRamp('hk-5f-6f-hanshin', 'hanshin', 18, 22, [-25.0, 114.0], [-25.0, 104.4], 1.65, '阪神側エスカレーター（5F–6F）', 'Hanshin-Side Escalators (5F–6F)'),
  makeRamp('hk-5f-6f-concourse', 'concourse', 18, 22, [-6.5, 51.0], [-6.5, 41.4], 1.65, 'コンコース側エスカレーター（5F–6F）', 'Concourse-Side Escalators (5F–6F)'),
  makeRamp('hk-5f-6f-midosuji', 'midosuji', 18, 22, [10.0, 131.8], [0.4, 131.8], 1.65, '御堂筋側エスカレーター（5F–6F）', 'Midosuji-Side Escalators (5F–6F)'),
  // 6F -> 7F (rise 4.0 m, run 9.6 m)
  makeRamp('hk-6f-7f-hanshin', 'hanshin', 22, 26, [-31.5, 104.4], [-31.5, 114.0], 1.65, '阪神側エスカレーター（6F–7F）', 'Hanshin-Side Escalators (6F–7F)'),
  makeRamp('hk-6f-7f-concourse', 'concourse', 22, 26, [-1.8, 41.4], [-1.8, 51.0], 1.65, 'コンコース側エスカレーター（6F–7F）', 'Concourse-Side Escalators (6F–7F)'),
  makeRamp('hk-6f-7f-midosuji', 'midosuji', 22, 26, [0.4, 127.0], [10.0, 127.0], 1.65, '御堂筋側エスカレーター（6F–7F）', 'Midosuji-Side Escalators (6F–7F)'),
  // 7F -> 8F (rise 3.5 m, run 8.6 m)
  makeRamp('hk-7f-8f-hanshin', 'hanshin', 26, 29.5, [-25.0, 113.5], [-25.0, 104.9], 1.65, '阪神側エスカレーター（7F–8F）', 'Hanshin-Side Escalators (7F–8F)'),
  makeRamp('hk-7f-8f-concourse', 'concourse', 26, 29.5, [-6.5, 50.5], [-6.5, 41.9], 1.65, 'コンコース側エスカレーター（7F–8F）', 'Concourse-Side Escalators (7F–8F)'),
  makeRamp('hk-7f-8f-midosuji', 'midosuji', 26, 29.5, [9.5, 131.8], [0.9, 131.8], 1.65, '御堂筋側エスカレーター（7F–8F）', 'Midosuji-Side Escalators (7F–8F)'),
  // 8F -> 9F (rise 3.5 m, run 8.6 m; verified 261/261 & 243/243 clear on 9F Festival Plaza)
  makeRamp('hk-8f-9f-hanshin', 'hanshin', 29.5, 33, [-25.0, 126.0], [-25.0, 117.4], 1.65, '阪神側エスカレーター（8F–9F）', 'Hanshin-Side Escalators (8F–9F)'),
  makeRamp('hk-8f-9f-concourse', 'concourse', 29.5, 33, [-6.5, 64.0], [-6.5, 55.4], 1.65, 'コンコース側エスカレーター（8F–9F）', 'Concourse-Side Escalators (8F–9F)'),
]

// 3. Top Escalators: 10F->11F->12F->13F (owned by w3-hankyu-top / hankyuTopLayout.ts)
export const HANKYU_TOP_RAMPS: readonly HankyuMidRampSpec[] = [
  // 10F -> 11F (rise 6.0 m, run 12.0 m; verified 315/315 & 350/350 clear on 10F Souq/Beauty)
  makeRamp('hk-10f-11f-hanshin', 'hanshin', 39, 45, [-25.0, 113.0], [-25.0, 125.0], 1.65, '阪神側エスカレーター（10F–11F）', 'Hanshin-Side Escalators (10F–11F)'),
  makeRamp('hk-10f-11f-west', 'west', 39, 45, [-43.2, 69.0], [-43.2, 81.0], 1.6, 'JR側エスカレーター（10F–11F）', 'JR-Side Escalators (10F–11F)'),
  // 11F -> 12F (rise 6.0 m, run 12.0 m; stacked cleanly over 9F->10F Concourse & Hanshin axes)
  makeRamp('hk-11f-12f-concourse', 'concourse', 45, 51, [-6.5, 50.0], [-6.5, 38.0], 1.65, 'コンコース側エスカレーター（11F–12F）', 'Concourse-Side Escalators (11F–12F)'),
  makeRamp('hk-11f-12f-hanshin', 'hanshin', 45, 51, [-25.0, 96.0], [-25.0, 108.0], 1.65, '阪神側エスカレーター（11F–12F）', 'Hanshin-Side Escalators (11F–12F)'),
  // 12F -> 13F (rise 5.0 m, run 11.0 m; real-world East-West connector south of atrium)
  makeRamp('hk-12f-13f-connector', 'connector', 51, 56, [-16.5, 91.5], [-5.5, 91.5], 1.65, '12F–13F 連絡エスカレーター', '12F–13F Connector Escalators'),
]

export const HANKYU_ALL_WAVE3_RAMPS: readonly HankyuMidRampSpec[] = [
  ...HANKYU_MIDLOW_RAMPS,
  ...HANKYU_MIDHIGH_RAMPS,
  ...HANKYU_TOP_RAMPS,
]

// 2F ceiling cut boxes (for flagship.ts y=11.31 roof & flagshipTower.ts y=11.457 soot)
export const HANKYU_2F_CEIL_CUTS_UV: readonly LocalBox[] = HANKYU_MIDLOW_RAMPS
  .filter((r) => r.fromY === 6)
  .map((r) => ({
    u0: r.wellUV.u0 - 0.12,
    u1: r.wellUV.u1 + 0.12,
    v0: r.wellUV.v0 - 0.12,
    v1: r.wellUV.v1 + 0.12,
  }))

export const HANKYU_2F_CEIL_CUTS_WORLD: readonly Point[][] = HANKYU_2F_CEIL_CUTS_UV.map(localBoxToWorldRing)

// 10F ceiling cut boxes (for hankyu10fSouqArt.ts y=43.80 ceiling)
export const HANKYU_10F_CEIL_CUTS_UV: readonly LocalBox[] = HANKYU_TOP_RAMPS
  .filter((r) => r.fromY === 39)
  .map((r) => ({
    u0: r.wellUV.u0 - 0.12,
    u1: r.wellUV.u1 + 0.12,
    v0: r.wellUV.v0 - 0.12,
    v1: r.wellUV.v1 + 0.12,
  }))

// Helper returning all escalator wells (departing OR arriving) that affect a floor Y
export function hankyuWellsOnFloor(floorY: number): readonly LocalBox[] {
  return HANKYU_ALL_WAVE3_RAMPS
    .filter((r) => r.fromY === floorY || r.toY === floorY)
    .map((r) => r.wellUV)
}

export function hankyuDepartingWells(floorY: number): readonly LocalBox[] {
  return HANKYU_ALL_WAVE3_RAMPS.filter((r) => r.fromY === floorY).map((r) => r.wellUV)
}

export function inAnyLocalBox(boxes: readonly LocalBox[], u: number, v: number, pad = 0): boolean {
  for (const b of boxes) if (inLocalBox(b, u, v, pad)) return true
  return false
}

// 12F SE non-public back-of-house wing (matches 10F Crystal Salon u >= 11.8, v >= 94.2 & real 12F map)
export const HANKYU_12F_SE_CLOSED_UV: readonly Point[] = [
  [11.8, 94.2],
  [44.0, 94.2],
  [44.0, 98.4],
  [37.1, 137.7],
  [30.8, 143.5],
  [13.0, 146.0],
  [11.8, 146.0],
]

// 13F Walkable Indoor U-Shaped Outline (y = 56, 6 operating restaurants + JR Lift West Gallery + East Gallery):
// Wraps around the central/north winter-closed open-air Rooftop Plaza (屋上広場) with locked glass walls.
// Strictly inside hankyuUpperOutlineUV (>= 2.0 m inside flagshipTower podium).
export const HANKYU_13F_INDOOR_OUTLINE_UV: readonly Point[] = [
  [-62.0, 54.0],
  [-61.5, 62.0],
  [-44.5, 115.0],
  [-40.5, 127.0],
  [-34.5, 134.5],
  [-21.5, 148.0],
  [-15.5, 150.5],
  [11.8, 146.7],
  [11.8, 93.8],
  [7.0, 93.8],
  [7.0, 12.0],
  [-12.0, 12.0],
  [-12.0, 88.5],
  [-40.5, 88.5],
  [-40.5, 54.0],
]

export const HANKYU_13F_INDOOR_OUTLINE: Point[] = HANKYU_13F_INDOOR_OUTLINE_UV.map(([u, v]) => hankyuLocal(u, v))

export function inHankyu13fIndoorUV(u: number, v: number): boolean {
  return inRing(HANKYU_13F_INDOOR_OUTLINE_UV as Point[], u, v)
}

// 13F Visual-Only Winter-Closed Open-Air Rooftop Courtyard (屋上広場, 18:18 JST Dec closed outdoors)
// Strictly north of flagshipTower office tower (v >= 97.1) and strictly inside podium (y=64.22 roof cutout!).
export const HANKYU_13F_ROOFTOP_DECK_UV: readonly Point[] = [
  [-40.5, 24.0],
  [-12.0, 12.0],
  [-12.0, 88.5],
  [-40.5, 88.5],
]

export const HANKYU_13F_ROOFTOP_DECK_WORLD: Point[] = HANKYU_13F_ROOFTOP_DECK_UV.map(([u, v]) => hankyuLocal(u, v))

// Shared structural column grid for 3F–8F (strictly clear of lift lobby & all escalator wells + landings)
export const HANKYU_MID_COLUMNS_UV: readonly (readonly [u: number, v: number])[] = [
  [-49.5, 39.5],
  [-36.5, 32.0],
  [-18.0, 26.0],
  [-18.0, 44.0],
  [-18.0, 62.0],
  [-18.0, 80.0],
  [-36.5, 76.0],
  [-36.5, 92.0],
  [-15.5, 102.0],
  [-15.5, 120.0],
  [2.5, 82.0],
  [18.5, 106.0],
  [18.5, 124.0],
]
