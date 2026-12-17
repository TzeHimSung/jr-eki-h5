import {
  beltCenter,
  beltDirections,
  rampPoint,
  type Pos,
  type Ramp,
  type Spawn,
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
  hold: number
  shift: number
  along: number
  yaw: number
  belt: number
  ramp?: Ramp
  role?: 'food' | 'retail'
}
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const walkingDensity = 0.45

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
  function person(path: Span, y: number, along: number, direction: number, wait?: Spawn, ramp?: Ramp) {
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

  function step(dt: number, player: Pos) {
    // Only neighbors sharing a floor can influence a passing decision.
    const nearby = new Map<number, Walker[]>()
    const key = (x: number, z: number) => Math.floor(x / 2.5) * 1024 + Math.floor(z / 2.5)
    for (const a of agents) {
      if (Math.abs(a.y - player.y) > 9 || Math.abs(a.x - player.x) > 66 || Math.abs(a.z - player.z) > 66)
        continue
      const id = key(a.x, a.z)
      if (!nearby.has(id)) nearby.set(id, [])
      nearby.get(id)!.push(a)
    }
    for (const a of agents) {
      if (a.waiting) continue
      const path = a.path
      if (a.ramp) {
        a.along = (a.along + dt * a.direction * 1.03 + path.length) % path.length
        const p = rampPoint(a.ramp, a.along, a.belt)
        a.x = p.x
        a.y = p.y
        a.z = p.z
        continue
      }
      if (a.hold > 0) {
        a.hold -= dt
        continue
      }
      const { dx, dz } = path
      const local =
        Math.abs(a.x - player.x) < 65 && Math.abs(a.z - player.z) < 65 && Math.abs(a.y - player.y) < 8
      let preferred = 0,
        pace = a.targetSpeed
      if (local) {
        const avoid = (p: Pos) => {
          const rx = p.x - a.x,
            rz = p.z - a.z
          const front = (dx * rx + dz * rz) * a.direction
          const side = dz * rx - dx * rz
          if (front < -0.05 || front > 2.3 || Math.abs(side) > 0.81 || Math.abs(a.y - p.y) > 0.74) return
          // In oncoming traffic each walker keeps left. At crossings leave
          // room for the player, rather than attaching to their direction.
          const bias = Math.abs(side) < 0.18 ? a.direction : -Math.sign(side)
          preferred += bias * Math.min(0.81, (2.4 - front) * 0.69)
          pace = Math.min(pace, a.targetSpeed * clamp((front + Math.abs(side) - 0.33) * 0.84, 0.09, 1))
        }
        avoid(player)
        const id = key(a.x, a.z)
        for (let j = -1; j <= 1; j++)
          for (let k = -1; k <= 1; k++) {
            const cell = nearby.get(id + 1024 * j + k)
            if (cell) for (const b of cell) if (a !== b) avoid(b)
          }
      }
      a.speed += (pace - a.speed) * Math.min(dt * 6, 1)
      const shift = a.shift + clamp(clamp(preferred, -0.94, 0.94) - a.shift, -dt * 0.91, dt * 0.91)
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
      } else if (Math.abs(a.shift) > 0.007) {
        // Ease back toward the clear centre before trying the corner again.
        const amount = clamp(a.shift, -dt, dt)
        if (world.walkY(a.x - dz * amount, a.y, a.z + dx * amount, 0.29) === a.y) {
          a.x -= dz * amount
          a.z += dx * amount
          a.shift -= amount
        } else a.direction *= -1
      } else a.direction *= -1
      if (a.along === 0 || a.along === path.length) {
        a.direction = a.along === 0 ? 1 : -1
        a.hold = 0.56 + random() * 2.19
        a.speed = 0
      }
      const theta = Math.atan2(dx * a.direction, dz * a.direction) - a.yaw
      a.yaw += Math.atan2(Math.sin(theta), Math.cos(theta)) * Math.min(1, dt * 5.9)
    }
  }
  return { agents, step }
}
