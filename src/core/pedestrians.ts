import {
  beltCenter,
  beltDirections,
  rampPoint,
  type Pos,
  type Ramp,
  type QueueSpot,
  type WalkMap,
} from './world.ts'

type Span = { x: number; z: number; dx: number; dz: number; length: number }
type Walker = Pos & {
  index: number
  path: Span
  speed: number
  direction: number
  targetSpeed: number
  waiting: boolean
  queue?: QueueSpot
  hold: number
  shift: number
  along: number
  yaw: number
  belt: number
  ramp?: Ramp
  role?: 'food' | 'retail'
  conversation?: number
}
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const walkingDensity = 0.45
const passingSpace = 1.23

// Predict from the player's actual movement or the other walker's lane.
// Accumulate requests in the walker's existing state, without allocating
// a closure and a list of contacts for every local walker on every tick.
function avoid(a: Walker, s: { pace: number; preferred: number }, p: Pos, vx: number, vz: number, other?: Walker) {
  if (Math.abs(a.y - p.y) > 0.74) return
  const { dx, dz } = a.path
  const rx = p.x - a.x, rz = p.z - a.z
  const front = (dx * rx + dz * rz) * a.direction
  const side = dz * rx - dx * rz
  const forward = (vx * dx + vz * dz) * a.direction
  const closing = a.targetSpeed - forward
  if (front < Math.min(-0.75, closing * 1.2) || front > Math.max(2.3, closing * 1.2)) return
  const sideways = dz * vx - dx * vz
  if (Math.abs(sideways) > 0.55 && (other || Math.abs(sideways) > Math.abs(forward))) {
    // Cross traffic: let the person already crossing finish.
    // Stable priority resolves two simultaneous arrivals.
    const eta = -side / sideways
    if (eta < 0 || eta > 1.35 || Math.abs(front - closing * eta) >= 1) return
    const crossing = front + forward * eta
    if (crossing <= 0 || (other && a.index < other.index && crossing < other.speed * eta + 0.6)) return
    s.pace = Math.min(s.pace, Math.max(0, crossing - 0.87) / (eta + 0.25))
    return
  }
  // For a diagonal approach or an overtake, choose the passing side at
  // the predicted meeting point. Keep that target briefly after passing.
  const eta = !other && Math.abs(forward) > 0.55 && Math.abs(closing) > 0.55
    ? clamp(front / closing, -0.2, 1.2) : 0
  const lane = side + a.shift + sideways * eta
  const clearance = other ? 0.83 : passingSpace
  if (!other && Math.abs(lane) < 0.22) {
    // Use a wider margin to abandon a side than to choose one. Small
    // input corrections near the centre should not reverse the sidestep.
    const first = Math.abs(lane) < 0.08 ? a.direction : -Math.sign(lane)
    const bias = Math.abs(a.shift) > 0.015 ? Math.sign(a.shift) : first
    s.preferred += clamp(lane + bias * clearance, -clearance, clearance)
  } else if (Math.abs(lane) < clearance) {
    const bias = Math.abs(lane) < 0.16 ? a.direction : -Math.sign(lane)
    s.preferred += bias * (clearance - Math.abs(lane))
  }
  // Reserve shoulder room even if a sidestep is obstructed.
  if (front >= 0 && Math.abs(side) < 0.67) {
    const room = front - Math.sqrt(0.67 ** 2 - side ** 2)
    s.pace = Math.min(s.pace, Math.max(0, room) * 2)
  }
}

// During a stop, finish the half turn before taking a step in the new
// direction. During a sidestep, angle the shoulders into the detour.
function turn(a: Walker, dt: number, response: number, lateral = 0) {
  const { dx, dz } = a.path
  const heading = Math.atan2(dx * a.direction, dz * a.direction)
  const theta = heading + clamp(lateral * a.direction * 0.43, -0.54, 0.54) - a.yaw
  const delta = Math.atan2(Math.sin(theta), Math.cos(theta)) * response
  a.yaw += clamp(delta, -dt * 8.5, dt * 8.5)
}

// Clip a crowd lane into uninterrupted spans once. Do not let somebody
// disappear into a wall and emerge on the far side half a minute later.
function clearSpans(world: WalkMap, y: number, x: number, z: number, X: number, Z: number, side: number) {
  const length = Math.hypot(X - x, Z - z)
  const dx = (X - x) / length,
    dz = (Z - z) / length
  const n = Math.ceil(length / 0.26),
    paths: Span[] = []
  const u = x + side * dz,
    v = z - side * dx
  let start = -1
  for (let j = 0; j <= n; j++) {
    const s = (j * length) / n
    const open = world.walkY(u + s * dx, y, v + s * dz, 0.56) === y
    if (open && start < 0) start = s
    else if ((!open || j === n) && start >= 0) {
      if (s - start > 3.6)
        paths.push({
          x: u + (start + 0.46) * dx,
          z: v + (start + 0.46) * dz,
          dx,
          dz,
          length: s - start - 1.06,
        })
      start = -1
    }
  }
  return paths
}

export function pedestrians(world: WalkMap) {
  const agents: Walker[] = []
  let seed = 1947
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function person(path: Span, y: number, along: number, direction: number, wait?: QueueSpot, ramp?: Ramp) {
    const { x, z, dx, dz } = path
    const speed = wait ? 0 : ramp ? 1.03 : 0.92 + random() * 0.68
    const belt = ramp ? beltCenter(ramp, direction) : 0
    const p = ramp ? rampPoint(ramp, along, belt) : { x: x + dx * along, y, z: z + dz * along }
    agents.push({
      ...p,
      path,
      index: agents.length,
      speed,
      targetSpeed: speed,
      along,
      direction,
      waiting: !!wait,
      queue: wait?.align ? wait : undefined,
      conversation: wait?.conversation,
      hold: 0,
      shift: 0,
      ramp,
      belt,
      yaw: wait?.yaw ?? Math.atan2(dx * direction, dz * direction),
    })
  }
  for (const d of [-1, 1]) {
    // Carry rounding errors across spans so short, split lanes get their share in both directions.
    let remainder = 0
    for (const [y, x, z, X, Z, n] of world.lanes) {
      const paths = clearSpans(world, y, x, z, X, Z, d * 0.68)
      const total = paths.reduce((s, a) => s + a.length, 0)
      for (const path of paths) {
        remainder += walkingDensity * Math.min(path.length / 3, (path.length * n) / (total * 2))
        const count = Math.round(remainder)
        remainder -= count
        for (let j = 0; j < count; j++)
          person(path, y, (path.length * (j + 0.14 + random() * 0.72)) / count, d)
      }
    }
  }
  for (const q of [...world.queues, ...world.meetingPoints]) {
    const span = { x: q.x, z: q.z, dx: 0, dz: 0, length: 0 }
    person(span, q.y, 0, 1, q)
  }
  for (const q of world.staff) {
    person({ x: q.x, z: q.z, dx: 0, dz: 0, length: 0 }, q.y, 0, 1, q)
    agents.at(-1)!.role = q.role
  }
  for (const ramp of world.ramps.filter((a) => a.moving)) {
    const path = { ...ramp.from, dx: ramp.dx, dz: ramp.dz, length: ramp.length }
    for (const dir of beltDirections(ramp))
      for (let j = 0; j < 2; j++)
        person(path, ramp.from.y, (j + random()) * 0.5 * ramp.length, dir, undefined, ramp)
  }

  // Cache whole lane extents, not just current positions. A passenger walking
  // into the view from the far end of a long platform must still be scheduled.
  let cellX = NaN,
    cellY = NaN,
    cellZ = NaN,
    range = 0,
    time = 0
  let scheduled = agents
  const state = agents.map((a) => ({
    last: 0, steerAt: 0, preferred: 0, pace: a.targetSpeed, blocked: 0, next: undefined as Walker | undefined,
  }))
  // Reuse the spatial hash and link actors through their per-visit state.
  const nearby = new Map<number, Walker>()
  const key = (x: number, z: number) => Math.floor(x / 2.5) * 1024 + Math.floor(z / 2.5)
  let lastX = NaN, lastZ = NaN, vx = 0, vz = 0
  function step(dt: number, player: Pos, radius = Infinity, clock = time + dt) {
    time += dt
    const response = 1 - Math.exp(-dt * 8)
    // Ignore warps. A running player can close six metres before the
    // walker has finished stepping aside.
    const continuous = dt > 0 && (player.x - lastX) ** 2 + (player.z - lastZ) ** 2 < (8 * dt) ** 2
    // Smooth once per tick so input noise isn't amplified by projection.
    const blend = 1 - Math.exp(-dt * 18)
    vx = continuous ? vx + ((player.x - lastX) / dt - vx) * blend : 0
    vz = continuous ? vz + ((player.z - lastZ) / dt - vz) * blend : 0
    lastX = player.x
    lastZ = player.z
    const x = Math.round(player.x / 24) * 24
    const z = Math.round(player.z / 24) * 24
    const y = Math.round(player.y / 3) * 3
    if (radius !== range || (Number.isFinite(radius) && (x !== cellX || y !== cellY || z !== cellZ))) {
      cellX = x
      cellY = y
      cellZ = z
      range = radius
      const reach = Math.max(radius, 43) + 15
      scheduled = !Number.isFinite(radius)
        ? agents
        : agents.filter((a) => {
            if (a.ramp) {
              if (a.ramp.to.y < y - 10 || a.ramp.from.y > y + 10) return false
            } else if (Math.abs(a.y - y) > 10) return false
            const lane = a.path, extent = reach + (a.queue?.reach ?? 0)
            const endX = lane.x + lane.length * lane.dx,
              endZ = lane.z + lane.length * lane.dz
            return (
              Math.min(lane.x, endX) <= x + extent &&
              Math.max(lane.x, endX) >= x - extent &&
              Math.min(lane.z, endZ) <= z + extent &&
              Math.max(lane.z, endZ) >= z - extent
            )
          })
    }
    // Only neighbors sharing a floor can influence a passing decision.
    nearby.clear()
    for (const a of scheduled) {
      if (a.queue?.align) a.queue.align(clock, a)
      else if (!a.waiting) {
        const s = state[a.index]
        const elapsed = time - s.last
        s.last = time
        const path = a.path
        if (a.ramp) {
          const distance = a.along + elapsed * a.direction * 1.03
          a.along = ((distance % path.length) + path.length) % path.length
          const point = rampPoint(a.ramp, a.along, a.belt)
          a.x = point.x
          a.y = point.y
          a.z = point.z
        } else if (elapsed > dt + 1e-6) {
          // Fold elapsed travel back onto the clear span after returning to a
          // dormant cell. Never replay missed frames or extrapolate through walls.
          const length = path.length
          const before = a.direction > 0 ? a.along : 2 * length - a.along
          const travel = before + Math.max(0, elapsed - dt - a.hold) * a.targetSpeed
          const at = travel % (2 * length)
          a.direction = at < length ? 1 : -1
          a.along = Math.min(at, 2 * length - at)
          a.shift = 0
          a.hold = Math.max(0, a.hold - elapsed + dt)
          a.x = path.x + path.dx * a.along
          a.z = path.z + path.dz * a.along
          a.yaw = Math.atan2(path.dx * a.direction, path.dz * a.direction)
          s.steerAt = 0
          s.blocked = 0
        }
      }
      if (Math.abs(a.y - player.y) > 8 || Math.abs(a.x - player.x) > 43 || Math.abs(a.z - player.z) > 43)
        continue
      const id = key(a.x, a.z)
      state[a.index].next = nearby.get(id)
      nearby.set(id, a)
    }
    for (const a of scheduled) {
      if (a.waiting || a.ramp) continue
      const path = a.path
      if (a.hold > 0) {
        a.hold -= dt
        turn(a, dt, response)
        continue
      }
      const { dx, dz } = path
      const d2 = (a.x - player.x) ** 2 + (a.z - player.z) ** 2 + 4 * (a.y - player.y) ** 2
      const local = d2 < 40 ** 2 && Math.abs(a.y - player.y) < 6
      const s = state[a.index]
      if (local && time >= s.steerAt) {
        s.preferred = 0
        s.pace = a.targetSpeed
        avoid(a, s, player, vx, vz)
        const id = key(a.x, a.z)
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++) {
            for (let b = nearby.get(id + 1024 * j + k); b; b = state[b.index].next) {
              if (a === b) continue
              const speed = b.direction * b.speed
              avoid(a, s, b, b.path.dx * speed, b.path.dz * speed, b)
            }
          }
        s.steerAt = time + 1 / (d2 < 15 ** 2 ? 30 : 15)
      }
      const preferred = local ? clamp(s.preferred, -passingSpace, passingSpace) : 0
      const pace = local ? s.pace : a.targetSpeed
      a.speed += (pace - a.speed) * response
      const oldShift = a.shift
      // Ignore small target jitter but always finish a full step or return to centre.
      const settled = preferred !== 0 && Math.abs(preferred) < passingSpace && Math.abs(preferred - oldShift) < 0.04
      const shift = settled ? oldShift : oldShift + clamp(preferred - oldShift, -dt * 1.28, dt * 1.28)
      const t = clamp(a.along + a.direction * a.speed * dt, 0, path.length)
      const x = path.x + t * dx,
        z = path.z + t * dz
      // On the centre line clearSpans checked within 0.13 m at 0.56 m clearance.
      // Keep probing until a previous sidestep has eased all the way back.
      if ((!local && a.shift === 0) || world.walkY(x + dz * shift, a.y, z - dx * shift, 0.39) === a.y) {
        a.along = t
        a.shift = shift
        a.x = x + dz * shift
        a.z = z - dx * shift
      } else if (world.walkY(x + dz * a.shift, a.y, z - dx * a.shift, 0.39) === a.y) {
        // No room to step farther out. Keep the current line, braking
        // before the obstacle rather than bouncing off the wall.
        a.along = t
        a.x = x + dz * a.shift
        a.z = z - dx * a.shift
      } else if (Math.abs(a.shift) > 0.007) {
        // Ease back toward the clear centre before trying the corner again.
        const amount = clamp(a.shift, -dt, dt)
        if (world.walkY(a.x - dz * amount, a.y, a.z + dx * amount, 0.29) === a.y) {
          a.x -= dz * amount
          a.z += dx * amount
          a.shift -= amount
        } else a.direction *= -1
      } else a.direction *= -1
      s.blocked = a.speed < 0.09 && pace < 0.1 ? s.blocked + dt : 0
      if (a.along === 0 || a.along === path.length || s.blocked > 0.8) {
        a.direction = a.along === 0 ? 1 : a.along === path.length ? -1 : -a.direction
        a.hold = 0.56 + random() * 2.19
        a.speed = 0
        s.blocked = 0
      }
      turn(a, dt, response, dt ? (a.shift - oldShift) / dt : 0)
    }
    return scheduled
  }
  return { agents, step }
}
