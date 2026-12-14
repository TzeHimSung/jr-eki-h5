import { init, importNavMesh, NavMeshQuery } from 'recast-navigation'
import type { Pos, WalkMap } from './world.ts'

async function fetchMesh(name: string) {
  const response = await fetch('./' + name)
  if (!response.ok) throw Error('Navigation mesh: ' + response.status)
  const stream = response.body!.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
export async function makeGuide(world: WalkMap, load = fetchMesh) {
  const [full, publicOnly] = await Promise.all([load('station.nav'), load('public.nav'), init()])
  const meshes = [full, publicOnly].map((bytes) => importNavMesh(bytes).navMesh)
  const queries = meshes.map((m) => new NavMeshQuery(m, { maxNodes: 32768 }))
  // A gate lane is area 1 in the station bake. Detours on the public
  // concourse should be cheaper than exiting and entering a second time.
  queries[0].defaultFilter.setAreaCost(1, 18)
  function guide(goal: Pos) {
    return (p: Pos): Pos[] => {
      const query = queries[world.paid(p) || world.paid(goal) ? 0 : 1]
      const { success, path } = query.computePath(p, goal, {
        halfExtents: { x: 2, y: 0.82, z: 2 },
        maxPathPolys: 4096,
        maxStraightPathPoints: 2048,
      })
      if (!success || !path.length) return []
      const end = path.at(-1)!
      if (Math.hypot(end.x - goal.x, end.y - goal.y, end.z - goal.z) > 1) return []
      // The funnel skips coplanar turns in XZ, including straight flights.
      // Lift samples onto the exact same surface the player uses.
      const points: Pos[] = [{ x: p.x, y: p.y, z: p.z }]
      let height = p.y
      for (const b of path) {
        const a = points.at(-1)!
        const count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.7)
        for (let j = 1; j <= count; j++) {
          const x = a.x + ((b.x - a.x) * j) / count,
            z = a.z + ((b.z - a.z) * j) / count
          const h = world.walkY(x, height, z, 0.26)
          if (h === undefined) return []
          height = h
          points.push({ x, y: h, z })
        }
      }
      return Math.abs(height - goal.y) < 0.35 ? points : []
    }
  }
  return Object.assign(guide, {
    dispose() {
      queries.forEach((q) => q.destroy())
      meshes.forEach((m) => m.destroy())
    },
  })
}
