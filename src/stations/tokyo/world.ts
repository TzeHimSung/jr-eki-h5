import type {
  Ambience,
  Area,
  CityEnvelope,
  Place,
  Point,
  Pos,
  Rect,
  Spawn,
  StreetMap,
  Surface,
  WalkMap,
  Wall,
} from '../../core/world.ts'
import { areas, fixtures, floorNames, lanes, levels, lifts, obstacles, ramps } from './layout.ts'
import { marunouchiCentral, places } from './places.ts'

export * from './layout.ts'
export { places }

export const start: WalkMap['start'] = { x: 0, y: 0, z: 0, yaw: 0 }
export const surfaces: Surface[] = []
export const wallEdges: Wall[] = []
export const cameraCeilings: WalkMap['cameraCeilings'] = []
export const mapLabels: WalkMap['mapLabels'] = []
export const miniLabels: string[] = []
export const tracks: WalkMap['tracks'] = []
export const queues: Spawn[] = []
export const meetingPoints: Spawn[] = []
export const staff: WalkMap['staff'] = []
export const buildings: CityEnvelope[] = []
export const streetMap: StreetMap = { roads: [], parks: [] }
export const solidLevels: Rect[][] = levels.map(() => [])

export function floorIndex(y: number, _at?: Pick<Pos, 'x' | 'z'>) {
  let best = 0
  let bestDist = Infinity
  for (let i = 0; i < levels.length; i++) {
    const d = Math.abs(levels[i] - y)
    if (d < bestDist) {
      bestDist = d
      best = i
    }
  }
  return best
}

export function floorLabel(p: Pos) {
  return floorNames[floorIndex(p.y, p)] ?? '1F'
}

export function zone(_p: Pos): Place {
  return marunouchiCentral
}

export function paid(_p: Pos) {
  return false
}

export function walkY(_x: number, _y: number, _z: number, _clearance?: number): number | undefined {
  return undefined
}

export function walkwaySpeed(_p: Pos): Point {
  return [0, 0]
}

export function ambience(_p: Pos, _time: number, _yaw?: number): Ambience {
  return {
    gate: false,
    indoor: false,
    floor: 'stone',
    traffic: 0,
    trafficPan: 0,
    water: 0,
    outside: 1,
    speed: 0,
    doors: 0,
    pan: 0,
  }
}

export function enclosure(_a: Area): { indoor: boolean; height: number; atrium: boolean } | undefined {
  return undefined
}

export function boundary(
  _a: Area,
  _callback: (x: number, z: number, X: number, Z: number, rotation: number) => void,
) {}

// Compile-time check ensuring this module satisfies WalkMap.
export const tokyoWorld: WalkMap & { readonly solidLevels: Rect[][] } = {
  start,
  lifts,
  levels,
  floorNames,
  floorLabel,
  places,
  areas,
  surfaces,
  wallEdges,
  cameraCeilings,
  obstacles,
  fixtures,
  ramps,
  lanes,
  mapLabels,
  miniLabels,
  tracks,
  queues,
  meetingPoints,
  staff,
  buildings,
  streetMap,
  solidLevels,
  floorIndex,
  zone,
  paid,
  walkY,
  walkwaySpeed,
  ambience,
  enclosure,
  boundary,
}
