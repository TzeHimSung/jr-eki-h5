import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import type { Place } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// ============================================================================
// Pure-Node Layout Specification for the Hotel Granvia Osaka Express Lift Bank
// (Cars A–E: 1F Hotel Lobby <-> 19F Sky Lobby & Front Desk, 2 stops).
//
// Vertical alignment contract (#364):
//   - Live rideable Car C center: x = -48.10, z = 89.25 (yaw = +PI/2, opens East +X)
//   - Shaft AABB: x ∈ [-49.40, -46.80], z ∈ [87.95, 90.55]
//   - Landing on BOTH 1F (y = 0) & 19F (y = 76): (-45.30, y, 89.25)
//   - 5-car symmetrical Express Bank A–E (2.65 m pitch) across z ∈ [83.20, 95.60]:
//     A = 83.95, B = 86.60, C = 89.25 (LIVE), D = 91.90, E = 94.55
//   - 1F housing: x ∈ [-58.46, -46.80], z ∈ [83.20, 97.42], h = 4.80 m
//     (100% inside existing southGateLayout.ts liftLobby core [-58.52, -46.77] × [83.17, 97.45])
//   - 19F housing: x ∈ [-54.80, -46.80], z ∈ [83.20, 95.60], h = 5.50 m
//     (flush inside 19F Sky Lobby tower envelope [-61.80, +57.00] × [61.40, 95.60])
//
// ZERO Three.js / core/art.ts imports so tools/bake.mjs loads this directly
// under Node --experimental-strip-types.
// ============================================================================

export type Box2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type GranviaExpressLift = LiftBank & {
  readonly id: 'granviaExpress'
  readonly jpTitle: string
  readonly jpShort: string
  readonly enTitle: string
  readonly rangeLabel: string
  readonly shaft: NonNullable<LiftBank['shaft']>
}

export type GranviaExpressCarSpec = {
  readonly id: 'A' | 'B' | 'C' | 'D' | 'E'
  readonly z: number
  readonly live: boolean
}

export const GRANVIA_EXPRESS_CARS: readonly GranviaExpressCarSpec[] = [
  { id: 'A', z: 83.95, live: false },
  { id: 'B', z: 86.6, live: false },
  { id: 'C', z: 89.25, live: true },
  { id: 'D', z: 91.9, live: false },
  { id: 'E', z: 94.55, live: false },
] as const

export const GRANVIA_EXPRESS_SHAFT_BOX: Box2D = {
  x0: -49.4,
  x1: -46.8,
  z0: 87.95,
  z1: 90.55,
} as const

export const GRANVIA_1F_LIFT_HOUSING_BOX: Box2D = {
  x0: -58.46,
  x1: -46.8,
  z0: 83.2,
  z1: 97.42,
} as const

export const GRANVIA_19F_LIFT_HOUSING_BOX: Box2D = {
  x0: -54.8,
  x1: -46.8,
  z0: 83.2,
  z1: 95.6,
} as const

export const GRANVIA_LIFT_APRON_19F: Box2D = {
  x0: -46.8,
  x1: -42.5,
  z0: 83.0,
  z1: 95.3,
} as const

export const granviaExpressLift: GranviaExpressLift = {
  id: 'granviaExpress',
  jpTitle: 'ホテルグランヴィア大阪 直通エレベーター',
  jpShort: '直通エレベーター A–E',
  enTitle: 'Hotel Granvia Osaka Express Elevator',
  rangeLabel: '1F・19F',
  x: -48.1,
  z: 89.25,
  offset: 0,
  levels: [0, 76],
  numbers: [1, 19],
  shaft: { yaw: Math.PI / 2, width: 2.6, depth: 2.6, approach: 1.5, sides: [1, 1] },
  name: {
    'zh-CN': '格兰维亚大酒店 直通电梯 (A–E)',
    en: 'Hotel Granvia Osaka Express Elevator (A-E)',
  },
  stops: [
    {
      'zh-CN': '格兰维亚大酒店 1F · 酒店大堂 / IGNITE / 茶廊 / 南门广场',
      en: 'Hotel Granvia 1F · Lobby · IGNITE · Tea Lounge · South Gate',
    },
    {
      'zh-CN': '格兰维亚大酒店 19F · 空中大堂 / 前台 / Riverhead 酒廊 / 餐厅层',
      en: 'Hotel Granvia 19F · Sky Lobby · Front Desk · Riverhead · Dining',
    },
  ],
}

export function granviaExpressLiftShaftHeight(y: number): number {
  return y === 0 ? 4.8 : 5.5
}

export const granviaExpressLiftPlan = floorplan()
const g = granviaExpressLiftPlan.at()

// 19F Express Bank A–E housing wings flanking the live Car C shaft recess:
//   - West main core: [-54.80, -49.40] × [83.20, 95.60]
//   - North wing (Cars A & B): [-49.40, -46.80] × [83.20, 87.95]
//   - South wing (Cars D & E): [-49.40, -46.80] × [90.55, 95.60]
// Plus the closed Car C shaft obstacle on both 1F and 19F so walking players
// cannot walk through closed doors when not riding (LiftRide teleports into
// the carved 3D cabin recess cleanly during rides).
g.block(76, -52.1, 89.4, 5.4, 12.4, 0, 5.5)
g.block(76, -48.1, 85.575, 2.6, 4.75, 0, 5.5)
g.block(76, -48.1, 93.075, 2.6, 5.05, 0, 5.5)

for (const y of granviaExpressLift.levels) {
  g.block(
    y,
    granviaExpressLift.x,
    granviaExpressLift.z,
    granviaExpressLift.shaft.width,
    granviaExpressLift.shaft.depth,
    granviaExpressLift.shaft.yaw,
    granviaExpressLiftShaftHeight(y),
  )
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  0: [
    'granviaExpressLift1f',
    '格兰维亚大酒店 直通电梯 1F',
    'Hotel Granvia Osaka Express Elevator · 1F',
    'ホテルグランヴィア大阪 直通エレベーター 1F',
    '大阪格兰维亚大酒店 1F 大堂的 A–E 五联直通高速电梯厅，无障碍直达 19F 空中大堂、酒店前台、Riverhead 酒廊与高空餐厅层。',
    '1F lobby hall of the Hotel Granvia Osaka Express Elevator Bank (Cars A-E), providing direct step-free service to the 19F Sky Lobby, Front Desk, Lounge Riverhead, and signature dining.',
  ],
  76: [
    'granviaExpressLift19f',
    '格兰维亚大酒店 直通电梯 19F',
    'Hotel Granvia Osaka Express Elevator · 19F',
    'ホテルグランヴィア大阪 直通エレベーター 19F',
    '大阪格兰维亚大酒店 19F 空中大堂的 A–E 五联直通高速电梯厅，紧邻酒店前台、礼宾处与南北全景长廊，可无障碍直下 1F 大堂与大阪站南门广场。',
    '19F Sky Lobby hall of the Hotel Granvia Osaka Express Elevator Bank (Cars A-E) beside the Front Desk and panoramic concourse, descending step-free to the 1F Hotel Lobby and South Gate Plaza.',
  ],
}

for (const y of granviaExpressLift.levels) {
  const p = landing(granviaExpressLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(granviaExpressLift.numbers[granviaExpressLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp.includes(code) ? jp : `${jp} ${code}`, zhInfo, enInfo)
}

export const granviaExpressLiftPlaces: readonly Place[] = granviaExpressLiftPlan.pins
