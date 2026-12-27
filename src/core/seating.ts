import { liftAt } from './lift.ts'
import type { Pos, Seat, WalkMap } from './world.ts'

// A closed sliding door is passable in the walking mesh. When seated
// keep the camera sphere inside the room's convex perimeter as well.
export function seatView(seat: Seat, eye: Pos, ray: Pos, distance: number) {
  const ring = seat.enclosure
  if (!ring) return distance
  for (let i = 0; i < ring.length; ++i) {
    const [x, z] = ring[i], [u, v] = ring[(i + 1) % ring.length]
    const dx = u - x, dz = v - z
    const edge = dx * (eye.z - z) - dz * (eye.x - x)
    const direction = dx * ray.z - dz * ray.x
    if (edge * direction < 0)
      distance = Math.min(distance, (Math.abs(edge) - 0.22 * Math.hypot(dx, dz)) / Math.abs(direction))
  }
  return Math.max(distance, 0.2)
}

// Reach a seat from its aisle, never by walking through the seat back.
// The resting pose is over furniture, so navigation retains a separate,
// walkable return point and never has to project a route out of a solid.
export function seatAt(world: WalkMap, p: Pos) {
  if (!world.seats?.length || liftAt(world, p)) return
  let nearest: Seat | undefined
  let best = 0.7
  for (const seat of world.seats) {
    if (seat.occupied || Math.abs(p.y - seat.y) > 0.015) continue
    const a = seat.stand
    if (Math.abs(p.x - a.x) > best || Math.abs(p.z - a.z) > best) continue
    const distance = Math.hypot(p.x - a.x, p.z - a.z)
    if (distance >= best || Math.hypot(p.x - seat.x, p.z - seat.z) > 1.51) continue
    const paid = world.paid(p)
    if (world.paid(a) !== paid || world.paid(seat) !== paid) continue
    if (world.walkY(a.x, a.y, a.z, 0.3) !== a.y) continue
    const n = Math.ceil(distance / 0.075)
    let clear = true
    for (let i = 0; i < n; ++i) {
      const x = p.x + (a.x - p.x) * i/n, z = p.z + (a.z - p.z) * i/n
      if (world.walkY(x, p.y, z, 0.27) !== p.y || world.paid({x, y: p.y, z}) !== paid) {
        clear = false
        break
      }
    }
    if (clear) {
      best = distance
      nearest = seat
    }
  }
  return nearest
}
