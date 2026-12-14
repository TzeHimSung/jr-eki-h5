import type { Localized } from '../i18n/index.ts'

export type Pos = { x: number; y: number; z: number }
export type Ambience = {
  gate: boolean
  indoor: boolean
  platform?: number
  line?: string
  speed: number
  doors: number
  pan: number
}
export type Spawn = Pos & { yaw: number }
export type Point = [number, number]
export type Rect = { x0: number; z0: number; x1: number; z1: number; y: number }
export type Area = Rect & { style: string; paid?: boolean; ring?: Point[] }
export type Surface = Rect & { rings: Point[][]; style: string }
export type Place = Pos & {
  id: string
  name: Localized
  jp: string
  info: Localized
  kind: 'mall' | 'rail' | 'view'
}
export type Ramp = {
  from: Pos
  to: Pos
  w: number
  length: number
  dx: number
  dz: number
  moving: boolean
}
export type Lane = [y: number, x: number, z: number, endX: number, endZ: number, count: number]

export function rampPoint(r: Ramp, distance: number, offset = 0): Pos {
  return {
    x: r.from.x + r.dx * distance + r.dz * offset,
    z: r.from.z + r.dz * distance - r.dx * offset,
    y: r.from.y + ((r.to.y - r.from.y) * distance) / r.length,
  }
}
export const along = (r: Ramp, x: number, z: number) => (x - r.from.x) * r.dx + (z - r.from.z) * r.dz
export const across = (r: Ramp, x: number, z: number) => (x - r.from.x) * r.dz - (z - r.from.z) * r.dx
export function onRamp(r: Ramp, x: number, z: number, pad = 0) {
  const t = along(r, x, z)
  return t >= -pad && t <= r.length + pad && Math.abs(across(r, x, z)) <= r.w + pad
}
export function rampY(r: Ramp, x: number, z: number) {
  return r.from.y + ((r.to.y - r.from.y) * along(r, x, z)) / r.length
}
export function within(a: Rect, x: number, z: number, pad = 0) {
  return x >= a.x0 - pad && x <= a.x1 + pad && z >= a.z0 - pad && z <= a.z1 + pad
}
export function inRing(ring: Point[], x: number, z: number) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j]
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
  }
  return inside
}
export interface WalkMap {
  start: Spawn
  levels: number[]
  floorNames: string[]
  places: Place[]
  areas: Area[]
  surfaces: Surface[]
  obstacles: Rect[]
  fixtures: Rect[]
  ramps: Ramp[]
  lanes: Lane[]
  mapLabels: [Localized, number, number][]
  miniLabels: string[]
  tracks: { number: number; x: number; y: number; z: number; axis: 'x' | 'z'; halfLength: number }[]
  floorIndex(y: number): number
  zone(p: Pos): Place
  paid(p: Pos): boolean
  walkY(x: number, y: number, z: number, clearance?: number): number | undefined
  walkwaySpeed(p: Pos): number
  ambience(p: Pos, time: number): Ambience
  enclosure(a: Area): { indoor: boolean; height: number; atrium: boolean } | undefined
  boundary(a: Area, callback: (x: number, z: number, X: number, Z: number, rotation: number) => void): void
}
