import type { Platform } from './rail.ts'
import { onRamp, rampPoint, rampY, underpassHeight, type Ramp, type Wall } from '../../core/world.ts'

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
      const end = r.length * Math.min(1, underpassHeight / (y - r.from.y))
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

export function platformEdges(platforms: Platform[]) {
  const limits: Wall[] = []
  // The train centre lies 1.61 m beyond the paving, but a door panel or
  // rope standard at 1.804 m projects into the platform, as does its cap.
  for (const { points, y } of platforms) {
    const n = points.length
    for (let i = 0; i < n; i++) {
      const [x, z] = points[i],
        [X, Z] = points[(i + 1) % n]
      const end = i === n / 2 - 1 || i === n - 1
      limits.push({ x, z, X, Z, y, h: end ? 1.23 : 1.41, width: end ? 0.136 : 0.748 })
    }
  }
  return limits
}
