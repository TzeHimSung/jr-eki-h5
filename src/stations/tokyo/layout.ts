import type { Area, Lane, Ramp, Rect, Seat } from '../../core/world.ts'
import type { LiftBank } from '../../core/lift.ts'
import {
  imperialWestAreas,
  imperialWestFixtures,
  imperialWestLanes,
  imperialWestObstacles,
  imperialWestSeats,
} from './districts/marunouchi/imperialWestLayout.ts'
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
  marunouchiSpineAreas,
  marunouchiSpineFixtures,
  marunouchiSpineLanes,
  marunouchiSpineObstacles,
  marunouchiSpineRamps,
  marunouchiSpineSeats,
} from './districts/marunouchi/marunouchiSpineLayout.ts'
import {
  stationHeritageAreas,
  stationHeritageFixtures,
  stationHeritageLanes,
  stationHeritageObstacles,
  stationHeritageRamps,
  stationHeritageSeats,
} from './districts/marunouchi/stationHeritageLayout.ts'
import {
  tokiaAreas,
  tokiaFixtures,
  tokiaLanes,
  tokiaObstacles,
  tokiaRamps,
  tokiaSeats,
} from './districts/marunouchi/tokiaLayout.ts'
import {
  tokiwabashiTerraceAreas,
  tokiwabashiTerraceFixtures,
  tokiwabashiTerraceLanes,
  tokiwabashiTerraceObstacles,
  tokiwabashiTerraceRamps,
  tokiwabashiTerraceSeats,
} from './districts/north/tokiwabashiTerraceLayout.ts'
import {
  torchNorthAreas,
  torchNorthFixtures,
  torchNorthLanes,
  torchNorthObstacles,
  torchNorthSeats,
} from './districts/north/torchNihombashiLayout.ts'
import {
  metroInterchangeAreas,
  metroInterchangeFixtures,
  metroInterchangeLanes,
  metroInterchangeObstacles,
  metroInterchangeRamps,
  metroInterchangeSeats,
} from './districts/underground/metroInterchangeLayout.ts'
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
  granTokyoSouthAreas,
  granTokyoSouthFixtures,
  granTokyoSouthLanes,
  granTokyoSouthObstacles,
  granTokyoSouthRamps,
  granTokyoSouthSeats,
} from './districts/yaesu/granTokyoSouthLayout.ts'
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
  platformAmenitiesFixtures,
  platformAmenitiesSeats,
} from './station/platformAmenitiesLayout.ts'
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
  ...granTokyoSouthAreas,
  ...yaesuEastAreas,
  ...firstAveAreas,
  ...marunouchiAreas,
  ...kitteAreas,
  ...maruShinMaruAreas,
  ...nakadoriOazoForumAreas,
  ...tokiaAreas,
  ...stationHeritageAreas,
  ...marunouchiSpineAreas,
  ...imperialWestAreas,
  ...torchNorthAreas,
  ...tokiwabashiTerraceAreas,
  ...metroInterchangeAreas,
  ...deepAreas,
  ...tokyoLiftPlan.areas,
]
export const obstacles: Rect[] = [
  ...concourseObstacles,
  ...yaesuDeckObstacles,
  ...daimaruObstacles,
  ...granTokyoSouthObstacles,
  ...yaesuEastObstacles,
  ...firstAveObstacles,
  ...marunouchiObstacles,
  ...kitteObstacles,
  ...maruShinMaruObstacles,
  ...nakadoriOazoForumObstacles,
  ...tokiaObstacles,
  ...stationHeritageObstacles,
  ...marunouchiSpineObstacles,
  ...imperialWestObstacles,
  ...torchNorthObstacles,
  ...tokiwabashiTerraceObstacles,
  ...metroInterchangeObstacles,
  ...deepObstacles,
]
export const fixtures: Rect[] = [
  ...concourseFixtures,
  ...yaesuDeckFixtures,
  ...daimaruFixtures,
  ...granTokyoSouthFixtures,
  ...yaesuEastFixtures,
  ...firstAveFixtures,
  ...marunouchiFixtures,
  ...kitteFixtures,
  ...maruShinMaruFixtures,
  ...nakadoriOazoForumFixtures,
  ...tokiaFixtures,
  ...stationHeritageFixtures,
  ...marunouchiSpineFixtures,
  ...imperialWestFixtures,
  ...torchNorthFixtures,
  ...tokiwabashiTerraceFixtures,
  ...metroInterchangeFixtures,
  ...deepFixtures,
  ...platformAmenitiesFixtures,
  ...tokyoLiftPlan.fixtures,
]
export const ramps: Ramp[] = [
  ...concourseRamps,
  ...yaesuDeckRamps,
  ...daimaruRamps,
  ...granTokyoSouthRamps,
  ...yaesuEastRamps,
  ...firstAveRamps,
  ...marunouchiRamps,
  ...kitteRamps,
  ...maruShinMaruRamps,
  ...nakadoriOazoForumRamps,
  ...tokiaRamps,
  ...stationHeritageRamps,
  ...marunouchiSpineRamps,
  ...tokiwabashiTerraceRamps,
  ...metroInterchangeRamps,
  ...deepRamps,
  ...tokyoLiftPlan.ramps,
]
export const lanes: Lane[] = [
  ...concourseLanes,
  ...yaesuDeckLanes,
  ...daimaruLanes,
  ...granTokyoSouthLanes,
  ...yaesuEastLanes,
  ...firstAveLanes,
  ...marunouchiLanes,
  ...kitteLanes,
  ...maruShinMaruLanes,
  ...nakadoriOazoForumLanes,
  ...tokiaLanes,
  ...stationHeritageLanes,
  ...marunouchiSpineLanes,
  ...imperialWestLanes,
  ...torchNorthLanes,
  ...tokiwabashiTerraceLanes,
  ...metroInterchangeLanes,
  ...deepLanes,
  ...tokyoLiftPlan.lanes,
]
export const lifts: LiftBank[] = [...tokyoLifts]
export const seats: Seat[] = [
  ...yaesuDeckSeats,
  ...daimaruSeats,
  ...granTokyoSouthSeats,
  ...yaesuEastSeats,
  ...firstAveSeats,
  ...marunouchiSeats,
  ...kitteSeats,
  ...maruShinMaruSeats,
  ...nakadoriOazoForumSeats,
  ...tokiaSeats,
  ...stationHeritageSeats,
  ...marunouchiSpineSeats,
  ...imperialWestSeats,
  ...torchNorthSeats,
  ...tokiwabashiTerraceSeats,
  ...metroInterchangeSeats,
  ...deepSeats,
  ...platformAmenitiesSeats,
]
export const gates: TicketGate[] = [...concourseGates, ...deepGates]
export const fareWalls: Rect[] = [...concourseFareWalls, ...deepFareWalls]
