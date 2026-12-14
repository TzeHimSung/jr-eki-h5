import type { Pos, WalkMap } from './world.ts'
type Vertex = Pos & { links: Vertex[]; next?: Vertex }
function key(x: number, y: number, z: number) {
  return ((y * 2 + 16) * 512 + z + 240) * 512 + x
}
export function makeGuide(world: WalkMap) {
  const { areas, ramps, walkY, rampY } = world
  let graph: Map<number, Vertex>
  function build() {
    graph = new Map()
    function tile(x: number, y: number, z: number) {
      if (walkY(x, y, z, 0.4) !== y) return
      graph.set(key(x, y, z), { x, y, z, links: [] })
    }
    for (const a of areas)
      for (let x = a.x0 + 1; x < a.x1; x++) for (let z = a.z0 + 1; z < a.z1; z++) tile(x, a.y, z)
    // Include shared boundaries. Single-height surfaces can overlap on the same plan.
    for (const a of areas)
      for (let x = a.x0; x <= a.x1; x++)
        for (let z = a.z0; z <= a.z1; z++) {
          if (x !== a.x0 && x !== a.x1 && z !== a.z0 && z !== a.z1) continue
          if (
            [
              [0.35, 0],
              [-0.35, 0],
              [0, 0.35],
              [0, -0.35],
            ].every(([dx, dz]) => walkY(x + dx, a.y, z + dz, 0.4) != null)
          )
            tile(x, a.y, z)
        }
    for (const r of ramps)
      for (let x = r.x - r.w + 1; x < r.x + r.w; x++)
        for (let z = Math.min(r.from, r.to); z <= Math.max(r.from, r.to); z++) tile(x, rampY(r, z), z)
    for (const v of graph.values()) {
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
      ])
        for (const dy of dz ? [0, -0.5, 0.5] : [0]) {
          const b = graph.get(key(v.x + dx, v.y + dy, v.z + dz))
          if (!b || walkY(v.x + dx / 2, v.y, v.z + dz / 2, 0.4) !== v.y + dy / 2) continue
          v.links.push(b)
          b.links.push(v)
        }
    }
  }
  function near(p: Pos) {
    let best: Vertex | undefined,
      dist = Infinity
    for (let dx = -2; dx <= 2; dx++)
      for (let dz = -2; dz <= 2; dz++)
        for (let dy = -2; dy <= 2; dy++) {
          const v = graph.get(key(Math.round(p.x) + dx, (Math.round(p.y * 2) + dy) / 2, Math.round(p.z) + dz))
          if (!v) continue
          const d = (v.x - p.x) ** 2 + (v.z - p.z) ** 2 + 4 * (v.y - p.y) ** 2
          if (d < dist) {
            best = v
            dist = d
          }
        }
    return best
  }
  return function guide(goal: Pos) {
    if (!graph) build()
    const dest = near(goal)
    if (!dest) throw Error('Destination is outside the public path')
    for (const v of graph.values()) v.next = undefined
    const q = [dest]
    dest.next = dest
    for (let i = 0; i < q.length; i++)
      for (const n of q[i].links) {
        if (n.next) continue
        n.next = q[i]
        q.push(n)
      }
    return (p: Pos): Pos[] => {
      let curr = near(p)
      if (!curr?.next) return []
      const route = [p]
      while (curr && curr !== dest) {
        route.push({ x: curr.x, y: curr.y, z: curr.z })
        curr = curr.next
      }
      route.push(goal)
      return route
    }
  }
}
