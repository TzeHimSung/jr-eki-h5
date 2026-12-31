import type { Area, Lane, Ramp, Rect, Seat } from '../../core/world.ts'
import type { LiftBank } from '../../core/lift.ts'
import {
  kitteAreas,
  kitteFixtures,
  kitteLanes,
  kitteObstacles,
  kitteRamps,
  kitteSeats,
} from './districts/marunouchi/kitteLayout.ts'
import {
  maruShinMaruAreas,
  maruShinMaruFixtures,
  maruShinMaruLanes,
  maruShinMaruObstacles,
  maruShinMaruRamps,
  maruShinMaruSeats,
} from './districts/marunouchi/maruShinMaruLayout.ts'
import {
  marunouchiAreas,
  marunouchiFixtures,
  marunouchiLanes,
  marunouchiObstacles,
  marunouchiRamps,
  marunouchiSeats,
} from './districts/marunouchi/marunouchiLayout.ts'
import {
  nakadoriOazoForumAreas,
  nakadoriOazoForumFixtures,
  nakadoriOazoForumLanes,
  nakadoriOazoForumObstacles,
  nakadoriOazoForumRamps,
  nakadoriOazoForumSeats,
} from './districts/marunouchi/nakadoriOazoForumLayout.ts'
import {
  torchNorthAreas,
  torchNorthFixtures,
  torchNorthLanes,
  torchNorthObstacles,
  torchNorthSeats,
} from './districts/north/torchNihombashiLayout.ts'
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
  daimaruAreas,
  daimaruFixtures,
  daimaruLanes,
  daimaruObstacles,
  daimaruRamps,
  daimaruSeats,
} from './districts/yaesu/daimaruLayout.ts'
import {
  yaesuDeckAreas,
  yaesuDeckFixtures,
  yaesuDeckLanes,
  yaesuDeckObstacles,
  yaesuDeckRamps,
  yaesuDeckSeats,
} from './districts/yaesu/yaesuDeckLayout.ts'
import {
  yaesuEastAreas,
  yaesuEastFixtures,
  yaesuEastLanes,
  yaesuEastObstacles,
  yaesuEastRamps,
  yaesuEastSeats,
} from './districts/yaesu/yaesuEastLayout.ts'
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
  ...daimaruAreas,
  ...yaesuEastAreas,
  ...firstAveAreas,
  ...marunouchiAreas,
  ...kitteAreas,
  ...maruShinMaruAreas,
  ...nakadoriOazoForumAreas,
  ...torchNorthAreas,
  ...deepAreas,
  ...tokyoLiftPlan.areas,
]
export const obstacles: Rect[] = [
  ...concourseObstacles,
  ...yaesuDeckObstacles,
  ...daimaruObstacles,
  ...yaesuEastObstacles,
  ...firstAveObstacles,
  ...marunouchiObstacles,
  ...kitteObstacles,
  ...maruShinMaruObstacles,
  ...nakadoriOazoForumObstacles,
  ...torchNorthObstacles,
  ...deepObstacles,
]
export const fixtures: Rect[] = [
  ...concourseFixtures,
  ...yaesuDeckFixtures,
  ...daimaruFixtures,
  ...yaesuEastFixtures,
  ...firstAveFixtures,
  ...marunouchiFixtures,
  ...kitteFixtures,
  ...maruShinMaruFixtures,
  ...nakadoriOazoForumFixtures,
  ...torchNorthFixtures,
  ...deepFixtures,
  ...tokyoLiftPlan.fixtures,
]
export const ramps: Ramp[] = [
  ...concourseRamps,
  ...yaesuDeckRamps,
  ...daimaruRamps,
  ...yaesuEastRamps,
  ...firstAveRamps,
  ...marunouchiRamps,
  ...kitteRamps,
  ...maruShinMaruRamps,
  ...nakadoriOazoForumRamps,
  ...deepRamps,
  ...tokyoLiftPlan.ramps,
]
export const lanes: Lane[] = [
  ...concourseLanes,
  ...yaesuDeckLanes,
  ...daimaruLanes,
  ...yaesuEastLanes,
  ...firstAveLanes,
  ...marunouchiLanes,
  ...kitteLanes,
  ...maruShinMaruLanes,
  ...nakadoriOazoForumLanes,
  ...torchNorthLanes,
  ...deepLanes,
  ...tokyoLiftPlan.lanes,
]
export const lifts: LiftBank[] = [...tokyoLifts]
export const seats: Seat[] = [
  ...yaesuDeckSeats,
  ...daimaruSeats,
  ...yaesuEastSeats,
  ...firstAveSeats,
  ...marunouchiSeats,
  ...kitteSeats,
  ...maruShinMaruSeats,
  ...nakadoriOazoForumSeats,
  ...torchNorthSeats,
  ...deepSeats,
]
export const gates: TicketGate[] = [...concourseGates, ...deepGates]
export const fareWalls: Rect[] = [...concourseFareWalls, ...deepFareWalls]
