import type { Point, Pos, StreetMap } from '../../core/world.ts'
import type { Street, UrbanData } from './urbanData.ts'

// Signed OSM way IDs, in driving order. Negative means the returning
// direction of a *two-way* road. Split carriageways have their own IDs.
const routeSpecs = [
  [
    '176 North',
    [
      485150928, 172476868, 1501623159, 850436190, 850436192, 1008762537, 857971103, 858049484, 857971104,
      555472027, -1008762536, -1063529050, -882193655, -172345664, -1473775434, 172345672,
    ],
  ],
  [
    '176 South',
    [
      615797035, 724662763, 1473775434, 172345664, 882193655, 1063529050, 1008762536, 970529501, 1008762535,
      850436188, 850418184, 255178455, 1363501997, 32538144,
    ],
  ],
  [
    'Umeda North',
    [1101024776, 1073769361, 1101024779, 1073769364, 1011009038, 1562141047, 1347368445, 1314389102],
  ],
  [
    'Umeda South',
    [220190712, 1347368441, 87365328, 1011009036, 485150924, 1073769363, 1011009021, 1011009028],
  ],
  [
    'Yotsubashi - Ogimachi',
    [
      173464865, 1101022364, 1101022363, 173601367, 1011009015, 1501623157, 1501623152, 1501623155,
      1501623154, 484696635, 724662764, -1069584114, 874525545, 1011000495, 724662765,
    ],
  ],
  [
    'Ogimachi - Herbis',
    [
      -724662765, -1011000495, -874525545, 1069584114, 1061700554, 1073769370, 555472031, 1011009011,
      87365344, 1011009021, 1011009028,
    ],
  ],
  ['Kujo East', [-133147955, -255180001, 1347675257, 1347368445, 35261977, 485150919, 172345672]],
  [
    'Kujo West',
    [
      172345662, 724662763, 1473775434, 788888924, 1421514227, 1347368441, 1347675243, 1347675256, 255180001,
      133147955,
    ],
  ],
] as const

export function arterial(road: Street) {
  return routeSpecs.some(([, ids]) => ids.some((n) => 'w' + Math.abs(n) === road.id))
}
// The streets around the Marubiru site have formal crossings
// but do not carry the animated arterial traffic.
export function markedRoad(road: Street) {
  return road.id === 'w44394396' || road.id === 'w1011009031' || road.id === 'w1501623156' || arterial(road)
}
export function roadWidth(r: Street) {
  return Math.min(r.lanes * 3.12 + 0.42, r.oneway === 'yes' ? 14.8 : 22)
}
type Waypoint = { x: number; z: number; s: number; offset: number; source: string }
type Stop = { phase: number; source: string; s: number; name: string }
type Junction = { owner?: Vehicle }
type Section = { junction: Junction; entrance: number; exit: number }
export type Drive = {
  name: string
  length: number
  path: Waypoint[]
  points: Point[]
  stops: Stop[]
  sections: Section[]
}
export type Vehicle = {
  lane: Drive
  kind: keyof typeof fleet
  speed: number
  limit: number
  radius: number
  s: number
  lead: Vehicle
}
export const fleet = {
  Taxi: [1.79, 4.64],
  Wagon: [1.84, 4.75],
  Compact: [1.67, 3.78],
  Minivan: [1.86, 4.89],
  Bus: [2.42, 10.62],
  LowFloor: [2.42, 10.62],
  Coach: [2.49, 11.94],
} satisfies Record<string, [number, number]>

// Local +Z follows the centreline. Its left normal (+X) is the Japanese
// driving side. Smooth the heading across OSM vertices using the wheelbase.
function sample(lane: Drive, d: number) {
  const last = lane.path.length - 1
  let low = 0,
    high = last
  while (high - low > 1) {
    const m = (low + high) >> 1
    if (lane.path[m].s <= d) low = m
    else high = m
  }
  const a = lane.path[low],
    b = lane.path[high]
  const t = (d - a.s) / (b.s - a.s)
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    offset: a.offset + (b.offset - a.offset) * Math.min(1, Math.max(0, t)),
  }
}
export function laneAt(lane: Drive, d: number) {
  const a = sample(lane, d - 2.4),
    b = sample(lane, d + 2.4),
    p = sample(lane, d)
  const yaw = Math.atan2(b.x - a.x, b.z - a.z)
  return { x: p.x + Math.cos(yaw) * p.offset, z: p.z - Math.sin(yaw) * p.offset, yaw }
}

export function project(path: Point[], x: number, z: number) {
  let distance = Infinity,
    s = 0,
    dx = 0,
    dz = 0,
    length = 0,
    X = 0,
    Z = 0
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1],
      [c, d] = path[i]
    const u = c - a,
      v = d - b,
      l = Math.hypot(u, v)
    if (l < 0.001) continue
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (l * l)))
    const dist = (x - a - u * t) ** 2 + (z - b - v * t) ** 2
    if (dist < distance) {
      distance = dist
      s = length + t * l
      dx = u / l
      dz = v / l
      X = a + t * u
      Z = b + t * v
    }
    length += l
  }
  return { x: X, z: Z, distance: Math.sqrt(distance), s, length, dx, dz }
}

function itineraries(data: UrbanData) {
  const streets = new Map(data.street.map((r) => [r.id, r]))
  const signals = data.walkways.filter((p) => p.type === 'traffic_signals')
  // Reserve the interior of the tight junctions where separate directed
  // ways in the source share a node or cross on a turn.
  const junctions = [
    [-163, 134.6, 16],
    [-158, -104, 22],
    [-23, -315, 17],
    [259, -212, 20],
    [-122, 160, 12],
    [164, 169, 25],
    [230, 209, 11],
  ].map(([x, z, r]) => ({ x, z, r, junction: {} as Junction }))
  return routeSpecs.map(([name, ids], i) => {
    const path: Waypoint[] = []
    let length = 0
    for (const [k, id] of ids.entries()) {
      const r = streets.get('w' + Math.abs(id))
      if (!r || (id < 0 && r.oneway === 'yes')) throw Error('Invalid direction: ' + id)
      let points = id < 0 ? r.points.slice().reverse() : r.points
      const next = ids[k + 1]
      if (next) {
        const following = streets.get('w' + Math.abs(next))!
        const [x, z] = following.points.at(next < 0 ? -1 : 0)!
        const joint = points.findIndex(([u, v]) => u === x && v === z)
        if (joint > 0) points = points.slice(0, joint + 1)
      }
      // Repeated ways carry their two services in neighbouring lanes.
      const shared =
        id === 172345662 || routeSpecs.some(([, ways], j) => j !== i && ways.some((way) => way === id))
      const offset =
        r.oneway === 'yes'
          ? r.lanes === 1
            ? 0
            : shared
              ? i > 4
                ? -1.68
                : 1.68
              : 1.47
          : shared && i > 4
            ? 1.54
            : Math.min(4.55, roadWidth(r) * 0.24)
      for (const [x, z] of points) {
        const a = path.at(-1)
        if (!a) {
          path.push({ x, z, s: 0, offset, source: r.id })
          continue
        }
        const len = Math.hypot(x - a.x, z - a.z)
        if (len < 0.02) continue
        const n = Math.ceil(len / 12)
        for (let j = 1; j <= n; j++)
          path.push({
            x: a.x + ((x - a.x) * j) / n,
            z: a.z + ((z - a.z) * j) / n,
            s: length + (len * j) / n,
            offset,
            source: r.id,
          })
        length += len
      }
    }
    // The approach spur joins the outside lane before the first shared node.
    if (name === '176 South') {
      const merge = path.find((p) => p.source === 'w724662763')!.s
      for (const p of path)
        if (p.source === 'w615797035') p.offset = 1.68 * Math.max(0, Math.min(1, (p.s - merge + 27) / 18))
    }
    // First build all projected stop lines. Merge clustered OSM signal
    // poles at the same intersection rather than braking twice.
    const points = path.map((p) => [p.x, p.z] as Point)
    const candidates = signals
      .map((p) => ({ p, ...project(points, p.x, p.z) }))
      .filter((a) => a.distance < 10.5)
      .sort((a, b) => a.s - b.s)
    const stops: Stop[] = []
    for (const { p, s, dx } of candidates) {
      // The two poles at Hankyu are already 11–14 m upstream of
      // the crossing. The northern approach also passes a distinct
      // bus-loop signal less than 45 m before this one.
      const crossing = p.id === 'n13789673291' || p.id === 'n13789673292'
      const stop = crossing ? s : s - 12
      if (stop < 36 || stop > length - 29 || stop - (stops.at(-1)?.s ?? -100) < (crossing ? 33 : 45)) continue
      const phase = Math.abs(dx) > 0.8 ? 1 : 0
      stops.push({ s: stop, phase, source: p.id, name: p.name ?? '' })
    }
    const sections: Section[] = []
    for (const { x, z, r, junction } of junctions) {
      const q = project(points, x, z)
      if (q.distance > r) continue
      const entrance = q.s - r,
        exit = q.s + r
      sections.push({ junction, entrance, exit })
      for (const signal of stops) if (signal.s >= entrance - 2 && signal.s < exit + 7) signal.s = entrance - 1
    }
    for (let k = stops.length - 1; k > 0; k--) if (stops[k].s - stops[k - 1].s < 33) stops.splice(k - 1, 1)
    const lane = { name, length, path, points, stops, sections }
    for (const stop of stops) stop.phase = Math.abs(Math.sin(laneAt(lane, stop.s).yaw)) > 0.8 ? 1 : 0
    return lane
  })
}

// Illustrative signal programme. Opposing directions share a phase, with a
// short all-red interval. No live traffic feed is needed in the walkthrough.
export function signalState(phase: number, time: number) {
  const t = (((time + 33 * phase) % 66) + 66) % 66
  return t < 26 ? 'green' : t < 29 ? 'amber' : 'red'
}
export function trafficModel(data: UrbanData) {
  const lanes = itineraries(data)
  const cars: Vehicle[] = []
  const kinds = [
    'Taxi',
    'Compact',
    'Wagon',
    'Taxi',
    'Minivan',
    'LowFloor',
    'Wagon',
    'Compact',
    'Taxi',
    'Bus',
    'Wagon',
    'Minivan',
  ] as const
  for (const [i, lane] of lanes.entries()) {
    const n = Math.floor(lane.length / 83),
      row: Vehicle[] = []
    for (let j = 0; j < n; j++) {
      const kind = kinds[(j * 5 + 7 * i) % kinds.length]
      const radius = fleet[kind][1] / 2
      const s = ((j + 0.31 + (i % 3) * 0.2) * lane.length) / n
      if (lane.sections.some((a) => s + radius + 1 > a.entrance && s - radius - 1 < a.exit)) continue
      row.push({
        lane,
        s,
        kind,
        radius,
        speed: 6,
        limit: radius > 3 ? 8.9 : 9.4 + ((j + 7 * i) % 5) * 0.73,
      } as Vehicle)
    }
    for (const [j, c] of row.entries()) c.lead = row[(j + 1) % row.length]
    cars.push(...row)
  }
  let last = -32
  function advance(time: number, player?: Pos) {
    const pause = new Map<Drive, number>()
    if (player && Math.abs(player.y) < 0.65) {
      for (const lane of lanes) {
        const a = project(lane.points, player.x, player.z)
        if (a.distance > 10) continue
        const b = laneAt(lane, a.s)
        if (Math.hypot(player.x - b.x, player.z - b.z) < 2) pause.set(lane, a.s)
      }
    }
    while (last < time) {
      const dt = Math.min(0.1, time - last)
      last += dt
      for (const c of cars) {
        const { lane, radius, s, lead } = c
        const space = ((lead.s - s + lane.length) % lane.length) - lead.radius - radius
        let gap = space - 1.36
        const user = pause.get(lane)
        if (user !== undefined && user >= s) gap = Math.min(gap, user - s - radius - 1.36)
        for (const stop of lane.stops) {
          const d = stop.s - s - radius
          if (d < -0.01) continue
          if (d > 62) break
          if (signalState(stop.phase, last) !== 'green') gap = Math.min(gap, d - 0.25)
          break
        }
        for (const a of lane.sections) {
          const { junction } = a
          if (s > a.entrance - 23 && s < a.exit) gap = Math.min(gap, space - 4.96)
          if (junction.owner === c) {
            if (s - radius > a.exit) junction.owner = undefined
            continue
          }
          const d = a.entrance - s - radius
          if (d < -0.1 || d > 60) continue
          if (junction.owner && junction.owner.lane !== lane) gap = Math.min(gap, d - 0.12)
          else if (d < 1.75 && gap > d) junction.owner = c
        }
        const target = Math.min(c.limit, Math.sqrt(Math.max(0, 5.4 * gap)))
        c.speed = Math.max(c.speed - 3.42 * dt, Math.min(c.speed + 1.86 * dt, target))
        c.speed = Math.max(0, Math.min(c.speed, gap / dt))
        c.s = (s + dt * c.speed) % lane.length
      }
    }
  }
  advance(0)
  return { lanes, cars, advance }
}

export function crosswalkPaint(points: Point[]) {
  const parts = points
    .slice(1)
    .map(([X, Z], i) => {
      const [x, z] = points[i],
        length = Math.hypot(X - x, Z - z)
      return { x, z, length, yaw: Math.atan2(X - x, Z - z) }
    })
    .filter((p) => p.length > 0.001)
  const length = parts.reduce((s, p) => s + p.length, 0),
    n = Math.round(length / 0.97)
  if (n < 2) return []
  let i = 0,
    start = 0
  return Array.from({ length: n }, (_, j) => {
    const s = (length * (j + 0.5)) / n
    while (s > start + parts[i].length) start += parts[i++].length
    const { x, z, yaw } = parts[i]
    return { x: x + Math.sin(yaw) * (s - start), z: z + Math.cos(yaw) * (s - start), yaw }
  })
}

export function poleClear(lanes: Drive[], x: number, z: number) {
  return lanes.every((lane) => {
    const { s } = project(lane.points, x, z)
    const a = laneAt(lane, s)
    return Math.hypot(a.x - x, a.z - z) > 2.43
  })
}

export function masts(data: UrbanData, lanes: Drive[]) {
  const road = new Map(data.street.map((r) => [r.id, r]))
  const result: { x: number; z: number; sx: number; sz: number; yaw: number; h: number; stop: Stop }[] = []
  for (const lane of lanes)
    for (const stop of lane.stops) {
      const center = sample(lane, stop.s)
      const { x, z, yaw } = laneAt(lane, stop.s)
      const source = road.get(lane.path.find((p) => p.s >= stop.s)!.source)!
      const h = roadWidth(source) / 2
      if (Math.hypot(x, z) > 759) continue
      // Extend the arm from the curb, not from the offset travelled lane.
      // Shared approaches use one support for the bank of lights.
      for (const offset of [0.43, 1.89, 3.24]) {
        const sx = center.x + (h + offset) * Math.cos(yaw) + 0.92 * Math.sin(yaw)
        const sz = center.z - (h + offset) * Math.sin(yaw) + 0.92 * Math.cos(yaw)
        if (result.some((m) => Math.hypot(m.sx - sx, m.sz - sz) < 3.5)) break
        if (poleClear(lanes, sx, sz)) {
          result.push({ x, z, yaw, sx, sz, h, stop })
          break
        }
      }
    }
  return result
}

// Keep the cars, crossing decisions and the nearest audio source on the
// simulation clock. Frames sent to the GPU may be skipped without skipping AI.
export function advanceTraffic(
  model: ReturnType<typeof trafficModel>,
  map: StreetMap,
  cars: Float32Array,
  time: number,
  p: Pos,
) {
  model.advance(time, p)
  map.vehicle = undefined
  if (p.y < -1) return
  let nearest = 55 ** 2
  for (let i = 0; i < model.cars.length; i++) {
    const { lane, s, speed } = model.cars[i]
    const { x, z, yaw } = laneAt(lane, s)
    const distance = (x - p.x) ** 2 + (z - p.z) ** 2
    if (distance < nearest) {
      nearest = distance
      map.vehicle = { x, z, speed }
    }
    cars[3 * i] = x
    cars[3 * i + 1] = z
    cars[3 * i + 2] = yaw
  }
}
