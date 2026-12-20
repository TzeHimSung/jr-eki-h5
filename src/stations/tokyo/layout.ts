import type { Area, Lane, Ramp, Rect } from '../../core/world.ts'
import type { LiftBank } from '../../core/lift.ts'

// Skeleton floor table; replace with surveyed metric elevations when Tokyo Station is built.
export const levels = [-20, -10, -5, 0, 6, 12]
export const floorNames = ['B4', 'B2', 'B1', '1F', '2F', '3F']

export const areas: Area[] = []
export const fixtures: Rect[] = []
export const obstacles: Rect[] = []
export const ramps: Ramp[] = []
export const lanes: Lane[] = []
export const lifts: LiftBank[] = []
