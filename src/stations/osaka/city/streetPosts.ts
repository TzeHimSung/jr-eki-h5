import { localPoint, orientedRect } from '../../../core/world.ts'
import { arterial, project, masts, poleClear, roadWidth, type Drive } from './traffic.ts'
import { dropOff, eastCurb } from '../station/midoStreetLayout.ts'
import { herbisAxis, herbisBays } from '../districts/west/herbisLayout.ts'
import { maruAt, u3, u3Pole } from '../districts/west/marubiruLayout.ts'
import { cityBays } from './forecourtLayout.ts'
import type { UrbanData } from '../../../kit/city/types.ts'

// OSM tags the boarding positions inside the shop footprint. Keep their
// longitudinal order and project the totems to the same western kerb.
const westArcadeStops = new Set(['n3059628053','n3059628055','n14089314030'])

// Project furniture onto the actual kerb once per way. The navigation
// bake and the drawing pass consume the same plan, including exclusions
// around crossings and the separate station bus loops.
export function streetPosts(data: UrbanData, lanes: Drive[]) {
  const roads = data.street.filter(arterial)
  const junctions = data.walkways.filter((a) => a.type === 'traffic_signals')
  const nearCross = (x: number, z: number, r: number) =>
    junctions.some((p) => Math.abs(x - p.x) < r && Math.abs(z - p.z) < r)
  const lights: { x: number; z: number; yaw: number }[] = []
  for (const road of roads) {
    const h = roadWidth(road) / 2
    let total = 0,
      next = 17
    for (let i = 1; i < road.points.length; i++) {
      const [x, z] = road.points[i - 1],
        [X, Z] = road.points[i]
      const length = Math.hypot(X - x, Z - z)
      if (length < 0.05) continue
      const yaw = Math.atan2(X - x, Z - z)
      for (; next < total + length; next += 29) {
        const [a, b] = localPoint(x, z, yaw, h + 0.08, next - total)
        if (!nearCross(a, b, 7.6) && poleClear(lanes, a, b)) lights.push({ x: a, z: b, yaw })
      }
      total += length
    }
  }
  const stops = data.walkways.filter((p) => p.type === 'bus_stop' && p.name && Math.hypot(p.x, p.z) < 630)
  const busStops = stops.flatMap((p) => {
    const { x, z } = p
    // The alighting-only D marker and its footprint belong to the
    // Midosuji North hall. A second kerb sign would overlap both.
    if (p.id === 'n5359174879') return []
    if (p.id === u3.id) {
      const [a, b] = maruAt(u3Pole.u, u3Pole.v)
      return [{ ...p, x: a, z: b, yaw: u3.yaw, ref: 'U3' }]
    }
    if (herbisBays.some((a) => a.id === p.id)) return [{ ...p, yaw: herbisAxis.yaw - Math.PI / 2 }]
    if ((Math.abs(x) < 148 && Math.abs(z) < 134) || cityBays.some((b) => Math.hypot(x - b.x, z - b.z) < 3))
      return []
    if (stops.some((o) => o.id < p.id && Math.hypot(o.x - x, o.z - z) < 2.3)) return []
    const road = roads.map((t) => project(t.points, x, z)).sort((a, b) => a.distance - b.distance)[0]
    // G's survey point marks the kerb. Its pole stands on the inside
    // edge of the footway like the signs at the neighbouring stops.
    const postX = p.id === dropOff.id ? eastCurb(z) - 1.78 : westArcadeStops.has(p.id) ? -169.51 : x
    return [{ ...p, x: postX, yaw: Math.atan2(road.dx, road.dz) }]
  })
  const signals = masts(data, lanes)
  return { nearCross, lights, busStops, signals }
}

// Compact obstacle records are baked with the exact transforms of the bases.
export function postBases({ lights, busStops, signals }: ReturnType<typeof streetPosts>) {
  return [
    ...lights.map((p) => [p.x, p.z, 0.196, 0.196, 0]),
    ...busStops.map((p) => [p.x, p.z, p.id === u3.id ? u3Pole.width : 0.47, 0.366, p.yaw]),
    ...signals.map((p) => [p.sx, p.sz, 0.224, 0.224, 0]),
  ].map((row) => row.map((n) => Math.round(n * 100000) / 100000))
}

export function postObstacles(bases: number[][]) {
  return bases.map(([x, z, w, d, yaw]) => orientedRect(0, x, z, w, d, yaw))
}
