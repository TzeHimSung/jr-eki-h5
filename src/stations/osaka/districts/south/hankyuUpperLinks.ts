import { inRing, localPoint, type Point, type Ramp } from '../../../../core/world.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { arcade } from '../east/eastLayout.ts'

// ============================================================================
// Single Source of Truth — Hankyu Department Store Umeda Main Store 9F & 10F
// Pure Node-safe layout contract (ZERO Three.js / Canvas / DOM imports).
//
// Coordinate frame: `arcade` = { x: 284, z: 39, yaw: -0.532 }
//   +u = ESE (コンコース側 / Concourse side)
//   -u = WNW (JR側 / JR Osaka Station side)
//   -v = NNE (阪急電車側 / Hankyu Terminal side)
//   +v = SSW (御堂筋側・阪神側 / Midosuji & Hanshin side)
//
// 2026-12-15 official floor orientation:
//   9F  (y = 33): 祝祭広場 (Festival Plaza & Grand Staircase), 催場 (Event Hall),
//                 ア・ル・ロイック, 丸福珈琲店, スターバックス(ティー&カフェ),
//                 アートビジョン, 阪急うめだギャラリー, 阪急うめだホール, アートステージ
//   10F (y = 39): うめだスーク (Umeda SOUQ — North/East), ギフトサロン (NW),
//                 HANKYU BEAUTY MAISON (South, 2026-11-11 renovation),
//                 クリスタルサロン (SE, members-only closed lounge),
//                 Atrium Overlook Gallery surrounding the open 9F Festival Plaza void.
// ============================================================================

export type LocalBox = {
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
}

export type HankyuEscalatorSpec = {
  readonly id: 'concourse' | 'hanshin'
  readonly fromUV: readonly [u: number, v: number]
  readonly toUV: readonly [u: number, v: number]
  readonly w: number
  readonly wellUV: LocalBox
  readonly labelJp: string
  readonly labelEn: string
}

// Elevations & vertical clearances (metres, world Y)
export const HANKYU_9F_Y = 33
export const HANKYU_10F_Y = 39
export const HANKYU_9F_CEIL_LOCAL_Y = 4.8
export const HANKYU_9F_CEIL_Y = HANKYU_9F_Y + HANKYU_9F_CEIL_LOCAL_Y // 37.8
export const HANKYU_9F_WELL_TOP_Y = 38.98 // seals cleanly under 10F slab (y = 39)
export const HANKYU_9F_CAMERA_CLEAR = 4.25 // for cameraCeilings.ts room(..., 33, 4.25, 39, ...)
export const HANKYU_10F_CEIL_LOCAL_Y = 4.8
export const HANKYU_10F_CEIL_Y = HANKYU_10F_Y + HANKYU_10F_CEIL_LOCAL_Y // 43.8
export const HANKYU_10F_CAMERA_CLEAR = 4.25 // for cameraCeilings.ts room(..., 39, 4.25, 44.6, ...)
export const HANKYU_ATRIUM_ROOF_Y = 55.6 // 22.6 m above 9F, 4-storey ivory ceiling (cleanly under 13F y = 56.0 slab)
export const HANKYU_ATRIUM_COVE_Y = 55.0 // warm perimeter indirect ceiling cove

// Shared building frame & local <-> world coordinate helpers
export const hankyuSite: Site = arcade

const cosYaw = Math.cos(arcade.yaw)
const sinYaw = Math.sin(arcade.yaw)

export function hankyuLocal(u: number, v: number): Point {
  return localPoint(arcade.x, arcade.z, arcade.yaw, u, v)
}

export function worldToHankyu(x: number, z: number): Point {
  const dx = x - arcade.x
  const dz = z - arcade.z
  return [cosYaw * dx - sinYaw * dz, sinYaw * dx + cosYaw * dz]
}

export function inLocalBox(box: LocalBox, u: number, v: number, pad = 0): boolean {
  return u >= box.u0 - pad && u <= box.u1 + pad && v >= box.v0 - pad && v <= box.v1 + pad
}

export function localBoxRingUV(box: LocalBox): Point[] {
  return [
    [box.u0, box.v0],
    [box.u1, box.v0],
    [box.u1, box.v1],
    [box.u0, box.v1],
  ]
}

export function localBoxToWorldRing(box: LocalBox): Point[] {
  return localBoxRingUV(box).map(([u, v]) => hankyuLocal(u, v))
}

// Verified 15-vertex safe interior envelope inside flagshipTower.ts hollow podium shell
// (y in [11.46, 64.22]). Every vertex & edge maintains >= 2.0 m clearance inside the
// exterior stone curtain wall and its <= 1.48 m perimeter backing piers (~9,916 m^2).
export const hankyuUpperOutlineUV: readonly Point[] = [
  [-69.0, 38.0],
  [-61.5, 62.0],
  [-44.5, 115.0],
  [-40.5, 127.0],
  [-34.5, 134.5],
  [-21.5, 148.0],
  [-15.5, 150.5],
  [13.0, 146.5],
  [31.0, 144.0],
  [37.5, 138.0],
  [44.5, 98.5],
  [44.5, 93.8],
  [7.0, 93.8],
  [7.0, -6.5],
  [1.0, -7.2],
]

export const hankyuUpperOutline: Point[] = hankyuUpperOutlineUV.map(([u, v]) => hankyuLocal(u, v))

export function inHankyuUpperOutlineUV(u: number, v: number): boolean {
  return inRing(hankyuUpperOutlineUV as Point[], u, v)
}

export function inHankyuUpperOutline(x: number, z: number): boolean {
  return inRing(hankyuUpperOutline, x, z)
}

// Central Festival Plaza (祝祭広場) 4-storey atrium void (28 m x 48 m = 1,344 m^2).
// Cut out of the 10F/11F/12F floor slabs in tools.ts (`if (y === 39 || y === 45 || y === 51) cuts.push([HANKYU_ATRIUM_VOID])`)
// and skipped by 9F–12F ceiling tiles so visitors look straight up to the 55.6 m atrium roof.
export const HANKYU_ATRIUM_VOID_BOX_UV: LocalBox = { u0: -39.0, u1: -11.0, v0: 38.0, v1: 86.0 }
export const HANKYU_ATRIUM_VOID_UV: readonly Point[] = localBoxRingUV(HANKYU_ATRIUM_VOID_BOX_UV)
export const HANKYU_ATRIUM_VOID: Point[] = HANKYU_ATRIUM_VOID_UV.map(([u, v]) => hankyuLocal(u, v))

export function inHankyuAtriumVoidUV(u: number, v: number, pad = 0): boolean {
  return inLocalBox(HANKYU_ATRIUM_VOID_BOX_UV, u, v, pad)
}

export function inHankyuAtriumVoid(x: number, z: number, pad = 0): boolean {
  const [u, v] = worldToHankyu(x, z)
  return inLocalBox(HANKYU_ATRIUM_VOID_BOX_UV, u, v, pad)
}

// West JR-side tall window bay along the sloped west wall between [-61.5, 62] and [-44.5, 115]
// (Marufuku Coffee 9F window terrace & 10F west daylight gallery overlooking JR Osaka Station).
export const HANKYU_JR_WINDOW_BAY = {
  fromUV: [-57.33, 75.0] as readonly [u: number, v: number],
  toUV: [-50.27, 97.0] as readonly [u: number, v: number],
  width: 23.1,
  y0: 33.4,
  y1: 44.2,
} as const

export const HANKYU_JR_WINDOW_BAY_UV: readonly Point[] = [
  [-57.33, 75.0],
  [-55.13, 75.0],
  [-48.07, 97.0],
  [-50.27, 97.0],
]

// JR-Side Elevator Bank (`hankyuDeptLift` in deptStoreLiftLayout.ts):
// Shaft at arcade (-49, 61) facing +u, landing at (-46.11, 61).
// Keep HANKYU_LIFT_CLEAR_9F and HANKYU_LIFT_CLEAR_10F 100% free of shops, tables or columns.
export const HANKYU_LIFT_POS_UV: readonly [u: number, v: number] = [-49.0, 61.0]
export const HANKYU_LIFT_LANDING_UV: readonly [u: number, v: number] = [-46.11, 61.0]
export const HANKYU_LIFT_SHAFT_UV: LocalBox = { u0: -50.4, u1: -47.6, v0: 59.6, v1: 62.4 }
export const HANKYU_LIFT_CLEAR_9F: LocalBox = { u0: -51.5, u1: -41.2, v0: 56.2, v1: 65.8 }
export const HANKYU_LIFT_CLEAR_10F: LocalBox = { u0: -51.5, u1: -41.2, v0: 56.2, v1: 65.8 }

// Two Hankyu signature deep-plum standing elevator guide pillars flanking the lobby threshold
// (collision blocks 0.38 x 0.38 m, h = 2.34 m are registered below in hankyuUpperLinksPlan).
export const HANKYU_GUIDE_PILLARS_UV: readonly (readonly [u: number, v: number])[] = [
  [-42.0, 56.8],
  [-42.0, 65.2],
]

export function inHankyuLiftClearUV(u: number, v: number, pad = 0): boolean {
  return inLocalBox(HANKYU_LIFT_CLEAR_9F, u, v, pad)
}

// ============================================================================
// Iconic 9F -> 10F Festival Plaza Grand Staircase (祝祭広場 大階段)
// Walkable central stair: u in [-29.5, -20.5] (w = 4.5 -> 9.0 m wide),
// rising north from v = 51.0 (y = 33) to v = 38.0 (y = 39) inside the atrium void.
//
// CRITICAL RAPIER RULE FOR 9F AUTHOR:
// Do NOT place tall 9F fixtures inside HANKYU_STAIR_WALK_CLEAR_UV!
// HANKYU_STAIR_UNDERFILL_BOX_UV (h = 2.1 -> world y = 33..35.1) is already registered
// in hankyuUpperLinksPlan to close the 9F navmesh beneath the upper half of the steps
// while clearing the climbing player capsule by >= 0.51 m vertically.
// Place the 9F rear backstage wall inside HANKYU_STAIR_BACK_WALL_BOX_UV (h <= 5.8,
// stopping below the 10F slab at y = 39) and tiered amphitheatre seating flanks
// inside HANKYU_STAIR_SEAT_WEST_UV and HANKYU_STAIR_SEAT_EAST_UV.
// ============================================================================
export const HANKYU_GRAND_STAIR = {
  fromUV: [-25.0, 51.0] as readonly [u: number, v: number],
  toUV: [-25.0, 38.0] as readonly [u: number, v: number],
  w: 4.5,
  rise: 6,
} as const

export const HANKYU_STAIR_WALK_CLEAR_UV: LocalBox = { u0: -29.6, u1: -20.4, v0: 37.4, v1: 51.6 }
export const HANKYU_STAIR_UNDERFILL_BOX_UV: LocalBox = { u0: -29.8, u1: -20.2, v0: 37.0, v1: 45.3 }
export const HANKYU_STAIR_BACKSTAGE_BOX_UV: LocalBox = { u0: -34.0, u1: -16.0, v0: 33.5, v1: 49.5 }
export const HANKYU_STAIR_BACK_WALL_BOX_UV: LocalBox = { u0: -34.0, u1: -16.0, v0: 33.5, v1: 37.2 }
export const HANKYU_STAIR_SEAT_WEST_UV: LocalBox = { u0: -34.0, u1: -29.7, v0: 37.2, v1: 51.0 }
export const HANKYU_STAIR_SEAT_EAST_UV: LocalBox = { u0: -20.3, u1: -16.0, v0: 37.2, v1: 51.0 }

// Two paired 9F <-> 10F public escalators (w = 1.85 -> 3.70 m total width, 12.0 m horizontal run)
export const HANKYU_UPPER_ESCALATORS: readonly HankyuEscalatorSpec[] = [
  {
    id: 'concourse',
    fromUV: [-6.5, 50.0],
    toUV: [-6.5, 38.0],
    w: 1.85,
    wellUV: { u0: -8.35, u1: -4.65, v0: 38.0, v1: 50.0 },
    labelJp: 'コンコース側エスカレーター（9F–10F）',
    labelEn: 'Concourse-Side Escalators (9F–10F)',
  },
  {
    id: 'hanshin',
    fromUV: [-25.0, 96.0],
    toUV: [-25.0, 108.0],
    w: 1.85,
    wellUV: { u0: -26.85, u1: -23.15, v0: 96.0, v1: 108.0 },
    labelJp: '阪神側エスカレーター（9F–10F）',
    labelEn: 'Hanshin-Side Escalators (9F–10F)',
  },
] as const

export const HANKYU_ESCALATOR_WELLS_UV: readonly LocalBox[] = HANKYU_UPPER_ESCALATORS.map((e) => e.wellUV)

export function inHankyuEscalatorWellUV(u: number, v: number, pad = 0): boolean {
  for (const w of HANKYU_ESCALATOR_WELLS_UV) {
    if (inLocalBox(w, u, v, pad)) return true
  }
  return false
}

export function inHankyuEscalatorWell(x: number, z: number, pad = 0): boolean {
  const [u, v] = worldToHankyu(x, z)
  return inHankyuEscalatorWellUV(u, v, pad)
}

// ============================================================================
// Floorplan registering shared vertical links (Grand Staircase + 2 paired escalators),
// under-stair 9F navmesh filler, and 4 standing elevator guide pillar collision blocks.
// ============================================================================
export const hankyuUpperLinksPlan = floorplan()
const linksAt = hankyuUpperLinksPlan.at(hankyuSite)

// 1. Festival Plaza Grand Staircase (index 0)
linksAt.stairs(
  HANKYU_9F_Y,
  HANKYU_GRAND_STAIR.fromUV[0],
  HANKYU_GRAND_STAIR.fromUV[1],
  HANKYU_GRAND_STAIR.toUV[0],
  HANKYU_GRAND_STAIR.toUV[1],
  HANKYU_GRAND_STAIR.w,
  false,
  HANKYU_GRAND_STAIR.rise,
)

// 2. Paired 9F <-> 10F escalators (indices 1..2)
for (const esc of HANKYU_UPPER_ESCALATORS) {
  linksAt.stairs(HANKYU_9F_Y, esc.fromUV[0], esc.fromUV[1], esc.toUV[0], esc.toUV[1], esc.w, 'pair', 6)
}

// 3. Low under-stair filler block (h = 2.1 m -> y = 33.0..35.1) sealing the 9F navmesh
//    cavity under the upper half of the Grand Staircase while clearing ramp walkers by >= 0.51 m.
linksAt.block(
  HANKYU_9F_Y,
  (HANKYU_STAIR_UNDERFILL_BOX_UV.u0 + HANKYU_STAIR_UNDERFILL_BOX_UV.u1) / 2,
  (HANKYU_STAIR_UNDERFILL_BOX_UV.v0 + HANKYU_STAIR_UNDERFILL_BOX_UV.v1) / 2,
  HANKYU_STAIR_UNDERFILL_BOX_UV.u1 - HANKYU_STAIR_UNDERFILL_BOX_UV.u0,
  HANKYU_STAIR_UNDERFILL_BOX_UV.v1 - HANKYU_STAIR_UNDERFILL_BOX_UV.v0,
  0,
  2.1,
)

// 4. Matching collision blocks for the 4 standing plum elevator guide pillars (2 on 9F, 2 on 10F)
for (const y of [HANKYU_9F_Y, HANKYU_10F_Y]) {
  for (const [u, v] of HANKYU_GUIDE_PILLARS_UV) {
    linksAt.block(y, u, v, 0.38, 0.38, 0, 2.34)
  }
}

export const hankyuUpperRamps: readonly Ramp[] = hankyuUpperLinksPlan.ramps
export const hankyuGrandStairRamp: Ramp = hankyuUpperLinksPlan.ramps[0]
export const hankyuEscalatorRamps: readonly Ramp[] = hankyuUpperLinksPlan.ramps.slice(1)
