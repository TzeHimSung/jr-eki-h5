import type { Area, Lane, Ramp, Rect } from '../../core/world.ts'
import type { LiftBank } from '../../core/lift.ts'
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
  fareWalls,
  gates,
} from './station/concourseLayout.ts'

export const levels: number[] = [...TOKYO_LEVELS]
export const floorNames: string[] = [...TOKYO_FLOOR_NAMES]
export const start = { ...TOKYO_SPAWN }

export const areas: Area[] = [...concourseAreas, ...tokyoLiftPlan.areas]
export const obstacles: Rect[] = [...concourseObstacles]
export const fixtures: Rect[] = [...concourseFixtures, ...tokyoLiftPlan.fixtures]
export const ramps: Ramp[] = [...concourseRamps, ...tokyoLiftPlan.ramps]
export const lanes: Lane[] = [...concourseLanes, ...tokyoLiftPlan.lanes]
export const lifts: LiftBank[] = [...tokyoLifts]

export { gates, fareWalls }
