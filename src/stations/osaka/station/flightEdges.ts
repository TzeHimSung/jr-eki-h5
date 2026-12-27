import { platformAt, type Platform } from '../rail/rail.ts'
import { westDeckFor } from '../lifts/westLiftLayout.ts'
import {
  across,
  localPoint,
  onRamp,
  rampPoint,
  runAtRise,
  rampY,
  underpassHeight,
  type Ramp,
  type Wall,
} from '../../../core/world.ts'

// The guard around a drop is almost never an entire rectangle. Adjacent
// balconies and stacked flights can each cover part of the same well.
export function landingEdges(ramps: Ramp[], surfaceAt: (x: number, y: number, z: number) => unknown) {
  const top: Wall[] = [],
    bottom: Wall[] = []
  for (const r of ramps) {
    const y = r.to.y
    const open = (u: number, v: number, U: number, V: number) => {
      const p = rampPoint(r, v, u),
        q = rampPoint(r, V, U)
      return (
        surfaceAt(q.x, y, q.z) &&
        !surfaceAt(p.x, y, p.z) &&
        !ramps.some(
          (o) =>
            o !== r &&
            (o.to.y === y || o.from.y === y) &&
            onRamp(o, q.x, q.z, 0.17) &&
            rampY(o, q.x, q.z) - y < underpassHeight,
        )
      )
    }
    const add = (u: number, v: number, U: number, V: number) => {
      const p = rampPoint(r, v, u),
        q = rampPoint(r, V, U)
      top.push({ x: p.x, z: p.z, X: q.x, Z: q.z, y, h: 1.12, width: 0.119 })
    }
    const length = r.length - 0.351,
      n = Math.ceil(length / 0.35)
    for (const d of [-1, 1]) {
      const u = d * (r.w - 0.018)
      let start = -1
      for (let j = 0; j <= n; j++) {
        const v = ((j + 0.5) * length) / n
        if (j < n && open(u - d * 0.137, v, u + d * 0.201, v)) {
          if (start < 0) start = j
        } else if (start >= 0) {
          add(u, (start * length) / n, u, (j * length) / n)
          start = -1
        }
      }
      // The end nearest the lower landing has a floor-height stringer.
      // Beyond the last low tread the passage under the flight stays open.
      const end = Math.min(r.length, runAtRise(r, underpassHeight))
      const p = rampPoint(r, 0, d * r.w),
        q = rampPoint(r, end, d * r.w)
      bottom.push({ x: p.x, z: p.z, X: q.x, Z: q.z, y: r.from.y, h: 1, width: r.moving ? 0.164 : 0.105 })
    }
    const start = rampPoint(r, 0.197)
    if (open(0, 0.197, 0, -0.206) && !ramps.some((o) => o.from.y === y && onRamp(o, start.x, start.z)))
      add(-r.w, 0.041, r.w, 0.041)
  }
  return { top, bottom }
}

// Two short islands end directly above the west stair and continue onto
// paid 2F lift walkways. Stop both the fence and barrier at real openings.
export function fenceSpans(p: Platform, x: number, ramps: Ramp[]): [number, number][] {
  const f = platformAt(p, x)
  const deck = x === p.from ? westDeckFor(p.number) : undefined
  let spans: [number, number][] = [[-f.width / 2, f.width / 2]]
  const subtract = (lo: number, hi: number) => {
    const next: [number, number][] = []
    for (const [a, b] of spans) {
      if (hi <= a || lo >= b) {
        next.push([a, b])
        continue
      }
      if (lo > a + 0.25) next.push([a, lo])
      if (hi < b - 0.25) next.push([hi, b])
    }
    spans = next
  }
  if (deck) {
    const cos = Math.cos(f.yaw)
    subtract((deck.z0 - f.z) / cos, (deck.z1 - f.z) / cos)
  }
  const stairs = ramps.filter((r) => r.platform === p.number && r.to.y === p.y && r.from.x < x && r.to.x > x)
  for (const stair of stairs) {
    const delta = stair.dz * Math.sin(f.yaw) - stair.dx * Math.cos(f.yaw)
    const mid = -across(stair, f.x, f.z) / delta,
      radius = (stair.w + 0.058) / Math.abs(delta)
    subtract(mid - radius, mid + radius)
  }
  return spans
}

export function platformEdges(platforms: Platform[], ramps: Ramp[]) {
  const limits: Wall[] = []
  // The train centre lies 1.61 m beyond the paving, but a door panel or
  // rope standard at 1.804 m projects into the platform, as does its cap.
  for (const p of platforms) {
    const { points, y } = p
    const n = points.length
    for (let i = 0; i < n; i++) {
      const [x, z] = points[i],
        [X, Z] = points[(i + 1) % n]
      if (i !== n / 2 - 1 && i !== n - 1) limits.push({ x, z, X, Z, y, h: 3, width: 0.748 })
    }
    for (const end of [p.from, p.to]) {
      const f = platformAt(p, end)
      for (const [a, b] of fenceSpans(p, end, ramps)) {
        const [x, z] = localPoint(f.x, f.z, f.yaw, 0, a)
        const [X, Z] = localPoint(f.x, f.z, f.yaw, 0, b)
        limits.push({ x, z, X, Z, y, h: 1.23, width: 0.136 })
      }
    }
  }
  return limits
}
