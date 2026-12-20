import { pavingIndex, within, indexAt, onRamp, type Ramp, type Surface, type Wall } from '../core/world.ts'

// Use this same lookup in the walk map and the navigation bake. A
// survey threshold with an extra vertex can differ by 0.1 mm after
// rounding; never extend a free edge or fill a stairwell to hide it.
export function floorLookup(surfaces: Surface[], levels: number[]) {
  const floors = levels.map((y) =>
    indexAt(
      surfaces.filter((s) => s.y === y).map((s) => ({ ...s, covers: pavingIndex(s.rings) })),
      (s) => s,
    ),
  )
  function tileAt(i: number, x: number, z: number) {
    for (const tile of floors[i](x, z)) {
      if (within(tile, x, z) && tile.covers(x, z)) return tile
    }
  }
  return (i: number, x: number, z: number) => {
    const surface = tileAt(i, x, z)
    if (surface) return surface
    const eps = 0.00016
    const west = tileAt(i, x - eps, z)
    if (west) {
      const east = tileAt(i, x + eps, z)
      if (east && west !== east) return west
    }
    const north = tileAt(i, x, z - eps)
    if (north) {
      const south = tileAt(i, x, z + eps)
      if (south && south !== north) return north
    }
  }
}

export function exposedEdges(
  surfaces: Surface[],
  ramps: Ramp[],
  surfaceAt: (x: number, y: number, z: number) => unknown,
  mode: 'panels' | 'rims' | 'street' = 'panels',
  panelLevels: readonly number[] = [-6, 3, 6, 12],
): Wall[] {
  const edges: Wall[] = []
  const nearby = indexAt(
    ramps,
    (r) => ({
      x0: Math.min(r.from.x, r.to.x) - r.w,
      z0: Math.min(r.from.z, r.to.z) - r.w,
      x1: Math.max(r.from.x, r.to.x) + r.w,
      z1: Math.max(r.from.z, r.to.z) + r.w,
      y: r.from.y,
    }),
    0.61,
  )
  // Enclosed corridors have their own facade art. Only the exposed
  // concrete decks and B1 tunnels below use the repeating panel renderer.
  for (const y of new Set(surfaces.map((s) => s.y))) {
    // The B1 light strip and the upper balustrade frame set the thickness.
    const h = y >= 0 ? 1.1 : 4.4,
      width = y > 0 ? 0.15 : 0.14
    for (const s of surfaces) {
      if (s.y !== y || s.style === 'platform') continue
      const street = ['sidewalk', 'cross', 'park'].includes(s.style)
      if (street !== (mode === 'street')) continue
      const panels =
        panelLevels.includes(y) &&
        (s.style === 'subway' || s.style === 'footbridge' || (y === -6 && s.style === 'gallery'))
      if (panels !== (mode === 'panels')) continue
      for (const ring of s.rings)
        for (let i = 1; i < ring.length; i++) {
          const [x, z] = ring[i - 1],
            [X, Z] = ring[i]
          const len = Math.hypot(X - x, Z - z)
          if (len < 0.1) continue
          const dx = (X - x) / len,
            dz = (Z - z) / len
          const exposed = (t: number) => {
            const a = x + dx * t,
              c = z + dz * t
            // The wider probe bridges hairline gaps. The close probe catches
            // a shared edge where one paving strip is thinner than the wall.
            const joined = (d: number) =>
              surfaceAt(a + dz * d, y, c - dx * d) && surfaceAt(a - dz * d, y, c + dx * d)
            return (
              (street || !joined(0.14)) &&
              !joined(0.001) &&
              !nearby(a, c).some((r) => (r.from.y === y || r.to.y === y) && onRamp(r, a, c, 0.28))
            )
          }
          // Refine only changes of state. Rounding a wall end to the sampling
          // grid can run a panel 10 cm into an angled passage or stair mouth.
          const cut = (free: number, joined: number) => {
            while (Math.abs(joined - free) > 0.001) {
              const mid = (free + joined) / 2
              if (exposed(mid)) free = mid
              else joined = mid
            }
            return free
          }
          const steps = Math.ceil(len / 0.205),
            step = len / steps
          let start = exposed(0) ? 0 : -1,
            previous = 0
          for (let j = 0; j <= steps; j++) {
            const t = j === steps ? len : (j + 0.5) * step
            const outside = exposed(t)
            if (outside && start < 0) start = cut(t, previous)
            if (start >= 0 && (!outside || j === steps)) {
              const end = outside ? t : cut(previous, t)
              if (end - start >= 0.087)
                edges.push({
                  x: x + dx * start,
                  z: z + dz * start,
                  X: x + dx * end,
                  Z: z + dz * end,
                  y,
                  h,
                  width,
                })
              start = -1
            }
            previous = t
          }
        }
    }
  }
  return edges
}
