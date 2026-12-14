import type { Localized } from '../i18n/index.ts'

export type Pos = { x: number; y: number; z: number }
export type Spawn = Pos & { yaw: number }
export type Rect = { x0: number; z0: number; x1: number; z1: number; y: number }
export type Area = Rect & { style: string }
export type Place = Pos & {
  id: string
  name: Localized
  jp: string
  info: Localized
  kind: 'mall' | 'rail' | 'view'
}
export type Ramp = { x: number; from: number; to: number; y: number; w: number }
export type Lane = [y: number, x: number, z: number, endX: number, endZ: number, count: number]

// A station supplies the same walkable surfaces to the camera, pathfinder, crowds and map.
export interface WalkMap {
  start: Spawn
  levels: number[]
  floorNames: string[]
  places: Place[]
  areas: Area[]
  obstacles: Rect[]
  fixtures: Rect[]
  ramps: Ramp[]
  lanes: Lane[]
  mapLabels: [Localized, number, number][]
  miniLabels: string[]
  floorIndex(y: number): number
  zone(p: Pos): Place
  onRamp(r: Ramp, x: number, z: number): boolean
  rampY(r: Ramp, z: number): number
  walkY(x: number, y: number, z: number, clearance?: number): number | undefined
  walkwaySpeed(p: Pos): number
  enclosure(a: Area): { indoor: boolean; height: number; atrium: boolean } | undefined
  boundary(a: Rect, callback: (x: number, z: number, X: number, Z: number, rotation: number) => void): void
}
