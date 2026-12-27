import type { Pos, QueueSpot } from '../../../core/world.ts'
import { formationDoors, jrVariants, surroundingDepartures, trackAt, tracks } from './rail.ts'

// Select common waiting lanes. Each possible position is next to a
// vestibule, and the entire path between positions must be on clear floor.
export function platformQueues(clear: (p: Pos) => boolean) {
  const result: QueueSpot[] = []
  for (const t of tracks) {
    const variants = jrVariants.get(t.number)!
    const patterns = variants.map((v) => formationDoors(t, v))
    const small = patterns.reduce((a, b) => a.length < b.length ? a : b)
    const used: number[][] = []
    let last = NaN, from = 0, to = 0, departure = 0
    function timetable(time: number) {
      if (last === time) return
      last = time
      const { prev, next } = surroundingDepartures(t.number, time)
      from = variants.findIndex((v) => v.cars === prev.trip.cars && v.stock === prev.trip.stock)
      to = variants.findIndex((v) => v.cars === next.trip.cars && v.stock === next.trip.stock)
      departure = prev.departure
    }
    for (const { s } of small) {
      const stops = patterns.map((doors) =>
        doors.reduce((a, b) => Math.abs(a.s - s) <= Math.abs(b.s - s) ? a : b).s)
      if (used.some((a) => a.some((x, i) => Math.abs(x - stops[i]) < 29))) continue
      const lo = Math.min(...stops), hi = Math.max(...stops)
      if (hi - lo > 14) continue
      const n = Math.max(1, Math.ceil((hi - lo) / 0.2))
      const start = result.length
      for (const [u, v] of [[-1.04, 3.37], [1.04, 3.37], [-1.04, 4.1]]) {
        const at = (x: number) => {
          const point = trackAt(t, x + u, t.side * v)
          return { ...point, yaw: point.yaw + (t.side < 0 ? 0 : Math.PI) }
        }
        let open = true
        for (let i = 0; i <= n; ++i)
          if (!clear(at(lo + (hi - lo) * i / n))) {
            open = false
            break
          }
        if (!open) continue
        if (hi === lo) {
          result.push(at(lo))
          continue
        }
        const poses = stops.map(at)
        const delay = 3 + (result.length % 4) * 0.62
        const align: NonNullable<QueueSpot['align']> = (time, out) => {
          timetable(time)
          const ds = stops[to] - stops[from]
          const duration = 1 + Math.abs(ds) * 1.13
          const f = Math.max(0, Math.min(1, (time - departure - delay) / duration))
          const moving = ds !== 0 && f > 0 && f < 1
          const p = moving ? at(stops[from] + ds * f * f * (3 - 2 * f)) : poses[f < 1 ? from : to]
          out.x = p.x
          out.z = p.z
          out.speed = Math.abs(ds) * 6 * f * (1-f) / duration
          out.yaw = p.yaw + Math.sign(ds) * -t.side * Math.PI/2 * Math.min(1, 6*f, 6-6*f)
        }
        const a = { ...poses[0], speed: 0 }
        align(0, a)
        result.push({ x: a.x, y: a.y, z: a.z, yaw: a.yaw, reach: hi-lo, align })
      }
      if (start !== result.length) used.push(stops)
    }
  }
  return result
}
