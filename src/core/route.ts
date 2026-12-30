import { fetchMesh } from './navigationData.ts'
import { init, importNavMesh, NavMeshQuery } from 'recast-navigation'
import { landing, liftAt, liftStep } from './lift.ts'
import {
  across,
  along,
  beltAt,
  beltCenter,
  beltHalfWidth,
  beltLanding,
  guideStep,
  inArrival,
  localPoint,
  ticketLanding,
  navZoneMask,
  rampY,
  railMargin,
  type Place,
  type Pos,
  type Ramp,
  type WalkMap,
} from './world.ts'

function clearNewel(escalators: Ramp[], p: Pos) {
  for (const r of escalators) {
    const t = along(r, p.x, p.z)
    if (t < -0.89 || t > r.length + 0.89) continue
    const lane = across(r, p.x, p.z),
      direction = beltAt(r, lane)
    if (!direction || Math.abs(lane - beltCenter(r, direction)) >= beltHalfWidth(r) - railMargin(r)) continue
    // Someone standing between the posts is already on the landing.
    // Snap outwards first, otherwise Detour may pick the central stair
    // on the other side of the handrail as its nearest polygon.
    if (t <= 0 || t >= r.length) {
      const high = t >= r.length
      if (p.y === (high ? r.to.y : r.from.y)) return beltLanding(r, direction, high === direction > 0)
    } else if (Math.abs(rampY(r, p.x, p.z) - p.y) < 0.13) {
      return beltLanding(r, direction, true)
    }
  }
}

// After entering a ticket throat, leave through its own end. Detour
// otherwise snaps to the apron, sometimes choosing an adjacent cabinet.
function clearTicketLane(world: WalkMap, p: Pos, paid: boolean) {
  if (!world.ticketLines) return
  for (const gate of world.ticketLines) {
    if (gate.y !== p.y) continue
    const [u, v] = localPoint(0, 0, -gate.yaw, p.x - gate.x, p.z - gate.z)
    const side = paid ? -gate.sign : gate.sign
    if (Math.abs(u) > 2.15 || u * side > 1.14) continue
    // Only commit if the capsule already fits between the casings.
    // Approaching off-axis still requires a turn in front of the gate.
    const lane = gate.passages.find((a) => Math.abs(v - a.v) + 0.3 < a.clearWidth * 0.5)
    if (lane) return ticketLanding(gate, lane.v, side)
  }
}

export interface NavFiles {
  readonly full: string
  readonly publicOnly: string
}

export async function makeGuide(
  world: WalkMap,
  load = fetchMesh,
  navFiles: NavFiles = { full: 'station.nav', publicOnly: 'public.nav' },
) {
  const [full, publicOnly] = await Promise.all([load(navFiles.full), load(navFiles.publicOnly), init()])
  const meshes = [full, publicOnly].map((bytes) => importNavMesh(bytes).navMesh)
  // Detour's uint16 dtNodeIndex hard maximum is 65535 (65536 fails init with DT_INVALID_PARAM).
  const queries = meshes.map((m) => new NavMeshQuery(m, { maxNodes: 65535 }))
  // A gate lane is area 1 in the station bake. Staying inside the fare
  // zone must always beat exiting and re-entering through a second gate.
  queries[0].defaultFilter.setAreaCost(1, 50)
  for (const q of queries) q.defaultFilter.setAreaCost(5, 4)
  const escalators = world.ramps.filter((r) => r.moving)
  function guide(goal: Pos & Pick<Place, 'arrival'>) {
    // A direct vertical edge has no walking approach inside the shaft.
    // Include waiting, boarding and exiting on ordinary platform walks,
    // but favour the cars when navigating to a lift landing explicitly.
    const toLift = Boolean(liftAt(world, goal))
    const goalMask = navZoneMask(world.navZones, goal)
    const goalPaid = world.paid(goal)
    return (p: Pos): Pos[] => {
      const origin = clearNewel(escalators, p) ?? clearTicketLane(world, p, goalPaid) ?? p
      const query = queries[world.paid(origin) || goalPaid ? 0 : 1]
      // The query is shared by active guides; select the cost and zone mask per call.
      // A lift landing is an explicit step-free destination. Do not
      // replace the first leg of a change of cars with a nearby stair.
      query.defaultFilter.setAreaCost(2, toLift ? 12 : 2.36)
      query.defaultFilter.setAreaCost(3, toLift ? 12 : 1.79)
      query.defaultFilter.setAreaCost(4, toLift ? 2 : 10.5)
      const mask = world.navZones?.length ? navZoneMask(world.navZones, origin) | goalMask : 0xffff
      const opts = {
        halfExtents: { x: 2, y: 0.82, z: 2 },
        maxPathPolys: 4096,
        maxStraightPathPoints: 2048,
      }
      query.defaultFilter.includeFlags = mask
      let { success, path } = query.computePath(origin, goal, opts)
      let end = path.at(-1)
      if (
        mask !== 0xffff &&
        (!success || !path.length || !end || Math.hypot(end.x - goal.x, end.y - goal.y, end.z - goal.z) > 1)
      ) {
        query.defaultFilter.includeFlags = 0xffff
        ;({ success, path } = query.computePath(origin, goal, opts))
        end = path.at(-1)
      }
      if (!success || !path.length || !end) return []
      if (Math.hypot(end.x - goal.x, end.y - goal.y, end.z - goal.z) > 1) return []
      // The funnel skips coplanar turns in XZ, including straight flights.
      // Lift samples onto the exact same surface the player uses.
      const points: Pos[] = [{ x: p.x, y: p.y, z: p.z }]
      let height = p.y
      for (const b of origin === p ? path : [origin, ...path]) {
        const a = points.at(-1)!
        const change = liftStep(world, a, b)
        if (change) {
          // Consecutive links in one shaft are a single ride. Keep actual
          // changes of car (e.g. a walking transfer between lifts) intact.
          const previous = points.length > 1 ? liftStep(world, points[points.length - 2], a) : undefined
          if (previous?.lift === change.lift && previous.from !== change.to) points.pop()
          height = change.to
          points.push(landing(change.lift, height))
          continue
        }
        // Even at the 38 degree bake limit a sample must rise less than
        // walkY's 45 cm floor tolerance (including straight stair flights).
        const count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / guideStep)
        for (let j = 1; j <= count; j++) {
          const x = a.x + ((b.x - a.x) * j) / count,
            z = a.z + ((b.z - a.z) * j) / count
          const h = world.walkY(x, height, z)
          if (h === undefined) return []
          height = h
          points.push({ x, y: h, z })
        }
      }
      // Detour may snap a point to a nearby polygon on the opposite side of a shop window.
      const last = points[points.length - 1]
      if (goal.arrival && (!inArrival(last, goal.arrival) || world.paid(last) !== world.paid(goal))) return []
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
