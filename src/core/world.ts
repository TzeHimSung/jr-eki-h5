import type { Localized } from '../i18n/index.ts'
import type { LiftBank } from './lift.ts'

export type Pos = { x: number; y: number; z: number }
export type Ambience = {
  gate: boolean
  indoor: boolean
  floor: 'stone' | 'asphalt' | 'platform' | 'steps' | 'park' | 'wood' | 'carpet'
  traffic: number
  trafficPan: number
  water: number
  outside: number
  rink?: number
  dining?: number
  carillon?: number
  festive?: number
  platform?: number
  line?: string
  speed: number
  doors: number
  pan: number
}
export type Spawn = Pos & { yaw: number }
export type Point = [number, number]
export type Rect = {
  x0: number
  z0: number
  x1: number
  z1: number
  y: number
  ring?: Point[]
  height?: number
}
export type Wall = { x: number; z: number; X: number; Z: number; y: number; h: number; width: number }
export function wallBounds({ x, z, X, Z, y, width }: Wall) {
  return orientedRect(y, (x + X) / 2, (z + Z) / 2, Math.hypot(X - x, Z - z), width, Math.atan2(z - Z, X - x))
}
export type Area = Rect & { style: string; paid?: boolean }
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
  paired?: boolean
  platform?: number
  // A lone moving belt next to independent stairs (no centre divider).
  direction?: 1 | -1
}
export type Lane = [y: number, x: number, z: number, endX: number, endZ: number, count: number]

// Measured to the tread, including 0.56 m for the inclined steel underframe.
export const underpassHeight = 2.56
export const newelHalfWidth = 0.075
// Stringers flare out slightly below the handrail at the last tread.
export const railMargin = (r: Ramp) => (r.moving ? 0.086 : 0.053)

// A mixed bank has two belts around the central stair. Smaller
// openings take a pair of belts or just one beside a separate stair.
export const railOffsets = (r: Ramp) =>
  !r.moving || r.direction ? [-1, 1] : r.paired ? [-1, 0, 1] : [-1, -0.5, 0.5, 1]
export const beltDirections = (r: Ramp) => (!r.moving ? [] : r.direction ? [r.direction] : [-1, 1])
export const beltHalfWidth = (r: Ramp) => r.w * (r.direction ? 1 : r.paired ? 0.5 : 0.25)
export const beltCenter = (r: Ramp, d: number) => (r.direction ? 0 : (r.w - beltHalfWidth(r)) * d)
export function beltAt(r: Ramp, lane: number) {
  return r.direction ?? (r.moving && (r.paired || Math.abs(lane) > r.w * 0.5) ? Math.sign(lane) : 0)
}

export function beltLanding(r: Ramp, d: number, arrival: boolean) {
  const upper = arrival === d > 0
  const p = rampPoint(r, upper ? r.length + 1.03 : -1.03, beltCenter(r, d))
  p.y = upper ? r.to.y : r.from.y
  return p
}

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
// A long sidewalk has thousands of edges and many courtyards. Only the
// edges crossing the current two-metre band can affect the even-odd test.
export function pavingIndex(rings: Point[][]) {
  const bands = new Map<number, number[]>()
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i],
        [c, d] = ring[j]
      if (b === d) continue
      const last = Math.floor(Math.max(b, d) / 2)
      for (let k = Math.floor(Math.min(b, d) / 2); k <= last; k++) {
        if (!bands.has(k)) bands.set(k, [])
        bands.get(k)!.push(a, b, c, d)
      }
    }
  }
  return (x: number, z: number) => {
    const edges = bands.get(Math.floor(z / 2))
    if (!edges) return false
    let inside = false
    for (let i = 0; i < edges.length; i += 4) {
      const a = edges[i],
        b = edges[i + 1],
        c = edges[i + 2],
        d = edges[i + 3]
      if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
    }
    return inside
  }
}
export function footprint(y: number, ring: Point[]): Rect {
  const xs = ring.map((p) => p[0]),
    zs = ring.map((p) => p[1])
  return { y, ring, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }
}
// Three.js rotation about the vertical axis; +X is parallel to a track,
// +Z points toward the platform on its right.
export function localPoint(x: number, z: number, yaw: number, u: number, v: number): Point {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  return [x + c * u + s * v, z - s * u + c * v]
}
export function orientedRect(y: number, x: number, z: number, w: number, d: number, yaw: number): Rect {
  if (!yaw) return { y, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }
  return footprint(
    y,
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => localPoint(x, z, yaw, (a * w) / 2, (b * d) / 2)),
  )
}
export function contains(a: Rect, x: number, z: number, pad = 0) {
  if (!within(a, x, z, pad)) return false
  if (!a.ring)
    return !pad || Math.hypot(Math.max(a.x0 - x, 0, x - a.x1), Math.max(a.z0 - z, 0, z - a.z1)) < pad
  if (inRing(a.ring, x, z)) return true
  if (!pad) return false
  for (let i = 0, j = a.ring.length - 1; i < a.ring.length; j = i++) {
    const [u, v] = a.ring[i],
      [U, V] = a.ring[j]
    const dx = U - u,
      dz = V - v
    const t = Math.min(1, Math.max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)))
    if ((x - u - dx * t) ** 2 + (z - v - dz * t) ** 2 < pad * pad) return true
  }
  return false
}

// Spatial bins keep corridor, platform and map queries local when the camera
// crosses from one block to another. All coordinates are in metres.
export function indexAt<T>(items: T[], bounds: (item: T) => Rect, margin = 0, cellSize = 20) {
  const cells = new Map<number, T[]>(),
    empty: T[] = []
  const cell = (x: number) => Math.floor(x / cellSize)
  for (const item of items) {
    const a = bounds(item)
    for (let x = cell(a.x0 - margin); x <= cell(a.x1 + margin); x++)
      for (let z = cell(a.z0 - margin); z <= cell(a.z1 + margin); z++) {
        const k = x * 4096 + z
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k)!.push(item)
      }
  }
  return (x: number, z: number) => cells.get(cell(x) * 4096 + cell(z)) ?? empty
}
export type CityEnvelope = Rect & { ring: Point[]; top: number; id: string }
export type StreetMap = {
  roads: { points: Point[]; width: number }[]
  parks: { points: Point[]; type: string }[]
  vehicle?: { x: number; z: number; speed: number }
}
export type DepartureRow = {
  track: string
  service: string
  destination: string
  time?: string
  cars?: number
  color: string
  boarding?: boolean
  minutes?: number
}
export type DepartureBoard = {
  heading: string
  rows: DepartureRow[]
}
export type NavZone = {
  readonly flag: number
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
  readonly yMin?: number
  readonly yMax?: number
  readonly publicOnly?: boolean
}
export function inNavZone(zone: NavZone, x: number, y: number, z: number, pad = 0) {
  if (zone.yMin !== undefined && y < zone.yMin - pad) return false
  if (zone.yMax !== undefined && y > zone.yMax + pad) return false
  return x >= zone.x0 - pad && x <= zone.x1 + pad && z >= zone.z0 - pad && z <= zone.z1 + pad
}
export function navZoneMask(zones: readonly NavZone[] | undefined, p: Pos, pad = 2.5) {
  if (!zones?.length) return 0xffff
  let mask = 0x0001
  for (const zone of zones) {
    if (inNavZone(zone, p.x, p.y, p.z, pad)) mask |= zone.flag
  }
  return mask
}
export interface WalkMap {
  start: Spawn & { pitch?: number }
  lifts: LiftBank[]
  levels: number[]
  floorNames: string[]
  floorLabel(p: Pos): string
  navZones?: readonly NavZone[]
  places: Place[]
  areas: Area[]
  surfaces: Surface[]
  wallEdges: Wall[]
  cameraCeilings: { y: number; top: number; rings: Point[][] }[]
  obstacles: Rect[]
  fixtures: Rect[]
  ramps: Ramp[]
  lanes: Lane[]
  mapLabels: [Localized, number, number][]
  miniLabels: string[]
  tracks: (Pos & { number: number; path: Point[] })[]
  queues: Spawn[]
  meetingPoints: Spawn[]
  staff: (Spawn & { role: 'food' | 'retail' })[]
  buildings: CityEnvelope[]
  streetMap: StreetMap
  floorIndex(y: number, at?: Pick<Pos, 'x' | 'z'>): number
  zone(p: Pos): Place
  paid(p: Pos): boolean
  walkY(x: number, y: number, z: number, clearance?: number): number | undefined
  walkwaySpeed(p: Pos): Point
  ambience(p: Pos, time: number, yaw?: number): Ambience
  enclosure(a: Area): { indoor: boolean; height: number; atrium: boolean } | undefined
  boundary(a: Area, callback: (x: number, z: number, X: number, Z: number, rotation: number) => void): void
  departures?(place: Place, time: number, locale: 'zh-CN' | 'en'): DepartureBoard | undefined
}
