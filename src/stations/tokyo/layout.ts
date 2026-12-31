import type { Area, Lane, Ramp, Rect, Seat } from '../../core/world.ts'
import type { LiftBank } from '../../core/lift.ts'
import {
  marunouchiAreas,
  marunouchiFixtures,
  marunouchiLanes,
  marunouchiObstacles,
  marunouchiRamps,
  marunouchiSeats,
} from './districts/marunouchi/marunouchiLayout.ts'
import {
  deepAreas,
  deepFareWalls,
  deepFixtures,
  deepGates,
  deepLanes,
  deepObstacles,
  deepRamps,
  deepSeats,
} from './districts/underground/deepLinesLayout.ts'
import {
  firstAveAreas,
  firstAveFixtures,
  firstAveLanes,
  firstAveObstacles,
  firstAveRamps,
  firstAveSeats,
} from './districts/underground/firstAvenueYaechikaLayout.ts'
import {
  yaesuDeckAreas,
  yaesuDeckFixtures,
  yaesuDeckLanes,
  yaesuDeckObstacles,
  yaesuDeckRamps,
  yaesuDeckSeats,
} from './districts/yaesu/yaesuDeckLayout.ts'
import { tokyoLiftPlan, tokyoLifts } from './lifts/index.ts'
import {
  TOKYO_FLOOR_NAMES,
  TOKYO_LEVELS,
  TOKYO_SPAWN,
  concourseAreas,
  concourseFixtures,
  concourseLanes,
  concourseObstacles,
  concourseRamps,
  fareWalls as concourseFareWalls,
  gates as concourseGates,
  type TicketGate,
} from './station/concourseLayout.ts'

export const levels: number[] = [...TOKYO_LEVELS]
export const floorNames: string[] = [...TOKYO_FLOOR_NAMES]
export const start = { ...TOKYO_SPAWN }

export const areas: Area[] = [
  ...concourseAreas,
  ...yaesuDeckAreas,
  ...firstAveAreas,
  ...marunouchiAreas,
  ...deepAreas,
  ...tokyoLiftPlan.areas,
]
export const obstacles: Rect[] = [
  ...concourseObstacles,
  ...yaesuDeckObstacles,
  ...firstAveObstacles,
  ...marunouchiObstacles,
  ...deepObstacles,
]
export const fixtures: Rect[] = [
  ...concourseFixtures,
  ...yaesuDeckFixtures,
  ...firstAveFixtures,
  ...marunouchiFixtures,
  ...deepFixtures,
  ...tokyoLiftPlan.fixtures,
]
export const ramps: Ramp[] = [
  ...concourseRamps,
  ...yaesuDeckRamps,
  ...firstAveRamps,
  ...marunouchiRamps,
  ...deepRamps,
  ...tokyoLiftPlan.ramps,
]
export const lanes: Lane[] = [
  ...concourseLanes,
  ...yaesuDeckLanes,
  ...firstAveLanes,
  ...marunouchiLanes,
  ...deepLanes,
  ...tokyoLiftPlan.lanes,
]
export const lifts: LiftBank[] = [...tokyoLifts]
export const seats: Seat[] = [
  ...yaesuDeckSeats,
  ...firstAveSeats,
  ...marunouchiSeats,
  ...deepSeats,
]
export const gates: TicketGate[] = [...concourseGates, ...deepGates]
export const fareWalls: Rect[] = [...concourseFareWalls, ...deepFareWalls]
