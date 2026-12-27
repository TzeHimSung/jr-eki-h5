import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { along, across, beltAt, onRamp, rampY, rampPoint, rampSections, type Seat, type WalkMap } from './world.ts'
import { seatAt, seatView } from './seating.ts'
import type { CameraCast } from './cameraClip.ts'
import { cameraBoom, predictBoom } from './boom.ts'
import { Jump, jumpPeak } from './jump.ts'
import { playerMotion } from './playerPose.ts'
import { steering } from './steering.ts'
import { tessellate } from './surface.ts'
import { cabinLayer, liftAt, LiftRide } from './lift.ts'

const ready = RAPIER.init()
type Player = { root: T.Group; animate(dt: number, speed: number, time: number): void }
export async function controller(hero: Player, camera: T.PerspectiveCamera, station: WalkMap) {
  const { areas, fixtures, obstacles, boundary, ramps, walkY, start } = station
  await ready
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 })
  function collider(x: number, y: number, z: number, w: number, h: number, d: number) {
    return world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z))
  }
  function perimeter(a: WalkMap['fixtures'][number], h: number) {
    const ring = a.ring!
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [X, Z] = ring[(i + 1) % ring.length]
      const length = Math.hypot(X - x, Z - z)
      if (length < 0.001) continue
      const edge = collider((x + X) / 2, a.y + h / 2, (z + Z) / 2, length, h, 0.022)
      edge.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(z - Z, X - x)))
    }
  }
  for (const a of [...obstacles, ...fixtures]) {
    const h = a.height ?? (obstacles.includes(a) ? 4 : 2.4)
    if (a.ring) {
      perimeter(a, h)
      continue
    }
    collider((a.x0 + a.x1) / 2, a.y + h / 2, (a.z0 + a.z1) / 2, a.x1 - a.x0, h, a.z1 - a.z0)
  }
  for (const r of ramps.flatMap(rampSections)) {
    const mid = rampPoint(r, r.length / 2)
    const rise = r.to.y - r.from.y
    const rotation = new T.Quaternion().setFromEuler(
      new T.Euler(-Math.atan2(rise, r.length), Math.atan2(r.dx, r.dz), 0, 'YXZ'),
    )
    const slope = collider(mid.x, mid.y - 0.23, mid.z, r.w * 2, 0.34, Math.hypot(r.length, rise))
    slope.setRotation(rotation)
    slope.setSensor(true)
    for (const sign of r.centerRail ? [-1, 0, 1] : [-1, 1]) {
      const p = rampPoint(r, r.length / 2, sign * r.w)
      const rail = collider(p.x, p.y + 0.5, p.z, 0.12, 1.03, Math.hypot(r.length, rise))
      rail.setRotation(rotation)
      rail.setSensor(true)
    }
  }
  const vertices: number[] = [],
    indices: number[] = []
  for (const s of [...station.surfaces, ...station.cameraCeilings]) {
    const { points, faces } = tessellate(s)
    const start = vertices.length / 3
    for (const { x, y } of points) vertices.push(x, s.y, -y)
    for (const [a, b, c] of faces) indices.push(start + a, start + b, start + c)
    if ('top' in s) {
      // Close the plenum around each shaft too. A slanting camera can
      // otherwise enter it sideways above the plane of the false ceiling.
      for (const ring of s.rings) {
        const first = vertices.length / 3
        for (const [x, z] of ring) vertices.push(x, s.y, z, x, s.top, z)
        for (let i = 1; i < ring.length; i++) {
          const a = first + 2 * (i - 1)
          if (ring[i][0] === ring[i - 1][0] && ring[i][1] === ring[i - 1][1]) continue
          indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
        }
      }
    }
  }
  for (const { x, z, X, Z, y, h } of station.wallEdges) {
    const a = vertices.length / 3
    vertices.push(x, y, z, x, y + h, z, X, y, Z, X, y + h, Z)
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
  }
  // Wall strips share a single Rapier mesh with the floors. Using large
  // convex volumes here would also hide the camera in doorways and courtyards.
  for (const { y, top, ring } of station.buildings) {
    if (y > 24) continue
    const first = vertices.length / 3
    for (const [x, z] of ring) vertices.push(x, y, z, x, Math.min(top, 25), z)
    for (let i = 0; i < ring.length; i++) {
      const a = first + i * 2,
        b = first + ((i + 1) % ring.length) * 2
      if (ring[i][0] === ring[(i + 1) % ring.length][0] && ring[i][1] === ring[(i + 1) % ring.length][1])
        continue
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  world
    .createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(vertices), new Uint32Array(indices)))
    .setSensor(true)
  for (const a of areas) {
    const shell = station.enclosure(a)
    if (!shell) continue
    const { indoor: inside, height: h, atrium } = shell
    boundary(a, (x, z, X, Z) => {
      const wall = collider((x + X) / 2, a.y + h / 2, (z + Z) / 2, Math.hypot(x - X, z - Z), h, 0.12)
      wall.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(z - Z, X - x)))
      wall.setSensor(true)
    })
    if (
      inside &&
      !atrium &&
      !a.ring &&
      !areas.some(
        (m) => m.y > a.y && m.y < a.y + h && m.x1 > a.x0 && m.x0 < a.x1 && m.z1 > a.z0 && m.z0 < a.z1,
      ) &&
      !ramps.some(
        (r) =>
          r.from.y === a.y && r.from.x >= a.x0 && r.from.x <= a.x1 && r.from.z >= a.z0 && r.from.z <= a.z1,
      )
    ) {
      collider((a.x0 + a.x1) / 2, a.y + h, (a.z0 + a.z1) / 2, a.x1 - a.x0, 0.23, a.z1 - a.z0).setSensor(true)
    }
  }
  world.step()
  const shape = new RAPIER.Capsule(0.54, 0.27),
    cameraBall = new RAPIER.Ball(0.17)
  const rotation = { x: 0, y: 0, z: 0, w: 1 }
  const player = playerMotion()
  const facing = steering()
  const p = hero.root.position
  const keys = new Set<string>()
  let running = false
  let jump: Jump | undefined
  const up = new T.Vector3(0, 1, 0)
  function headroom(x: number, y: number, z: number) {
    // 头顶约 1.8 米。顶棚、楼板和梯段也参与扫球，不能排除传感器。
    const hit = world.castShape({ x, y: y + 1.66, z }, rotation, up, cameraBall, 0.01, jumpPeak, true)
    return hit ? hit.time_of_impact : jumpPeak
  }
  let ride: LiftRide | undefined
  const aim = new T.Vector3(),
    offset = new T.Vector3(),
    retract = cameraBoom(camera),
    intent = new T.Vector3(),
    velocity = new T.Vector3()
  function sweep(origin: T.Vector3, dir: T.Vector3, reach: number) {
    const hit = world.castShape(origin, rotation, dir, cameraBall, 0.01, reach, true)
    return hit ? Math.max(0.28, hit.time_of_impact - 0.06) : reach
  }
  const predict = predictBoom(sweep)
  let yaw = start.yaw,
    pitch = 0.068,
    distance = 4.85,
    actual = distance,
    tilt = pitch,
    assisted = false,
    target = distance,
    revision = 0
  const seatedPoint = new T.Vector3()
  let sitting: { seat: Seat; turn: number; phase: number; leaving: boolean } | undefined
  function nearbySeat() {
    return ride || jump || sitting ? undefined : seatAt(station, p)
  }
  function stop(stand = false) {
    velocity.set(0, 0, 0)
    keys.clear()
    facing.reset()
    player.resetTurn(stand)
  }
  function toggleSeat() {
    if (sitting) {
      if (sitting.leaving) return false
      sitting.leaving = true
    } else {
      const seat = nearbySeat()
      if (!seat) return false
      const a = hero.root.rotation.y - seat.yaw
      sitting = { seat, phase: 0, turn: Math.atan2(Math.sin(a), Math.cos(a)), leaving: false }
      seatedPoint.copy(p)
    }
    stop()
    revision++
    return true
  }

  function warp(x: number, y: number, z: number, angle = start.yaw) {
    revision++
    ride = undefined
    sitting = undefined
    jump = undefined
    camera.layers.set(0)
    hero.root.visible = true
    p.set(x, y, z)
    hero.root.rotation.y = Math.PI - angle
    stop(true)
    yaw = angle
    const atStart = x === start.x && y === start.y && z === start.z
    pitch = atStart && start.pitch !== undefined ? start.pitch : 0.068
    tilt = pitch
    assisted = false
    actual = distance
  }
  function takeLift(to: number) {
    const bank = liftAt(station, p)
    if (ride || jump || sitting || !bank || to === p.y || !bank.levels.includes(to)) return false
    stop()
    ride = new LiftRide(bank, p, to)
    return true
  }
  warp(start.x, start.y, start.z)
  const moving = ramps.filter((r) => r.moving)
  function escalator(x: number, y: number, z: number) {
    return moving.find((r) => onRamp(r, x, z) && Math.abs(rampY(r, x, z) - y) < 0.02)
  }
  function step(dx: number, dz: number) {
    if (sitting) return
    const x = p.x + dx,
      z = p.z + dz,
      y = walkY(x, p.y, z)
    if (y == null) return
    // Only a change of grade can board a belt. Crossing the apron
    // sideways, or passing underneath it, remains unrestricted.
    if (Math.abs(y - p.y) > 0.00001) {
      const r = escalator(x, y, z)
      if (r && beltAt(r, across(r, x, z)) * (y - p.y) < 0) return
    }
    if (jump && jump.height > 0 && headroom(x, y, z) < jump.height) return
    if (
      world.intersectionWithShape(
        { x, y: y + 0.91, z },
        rotation,
        shape,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      )
    )
      return
    p.set(x, y, z)
    return true
  }
  // Only query a contact normal on a rejected step. Walkability and belt
  // direction still have final say over the projected displacement.
  function slide(dx: number, dz: number) {
    const hit = world.castShape(
      { x: p.x, y: p.y + 0.91, z: p.z }, rotation, { x: dx, y: 0, z: dz }, shape,
      0.03, 1, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
    )
    if (hit) {
      const { x, z } = hit.normal1
      const normal = x * x + z * z
      const tangent = z * dx - x * dz
      if (normal > 0.5 && Math.abs(tangent) > 0.0001 &&
          step(z * tangent / normal, -x * tangent / normal)) return
    }
    // Some boundaries (e.g. a ramp landing) exist only in walkY.
    if (dx && dz) {
      step(dx, 0)
      step(0, dz)
    }
  }
  function frame(dt: number, t: number) {
    if (ride) {
      keys.clear()
      const previousX = p.x,
        previousZ = p.z
      ride.advance(dt)
      const { x, y, z, moving } = ride
      p.set(x, y, z)
      if (!ride.finished) {
        // Inside the closed cabin only its own shell is visible. Intervening
        // storeys have ordinary solid floors, not holes into a lift shaft.
        camera.layers.set(0)
        if (moving) camera.layers.set(cabinLayer)
        else camera.layers.enable(cabinLayer)
        hero.root.visible = false
        yaw = ride.yaw
        hero.root.rotation.y = Math.PI - yaw
        const speed = dt ? Math.hypot(x - previousX, z - previousZ) / dt : 0
        hero.animate(dt, speed, t)
        player.animate(dt, speed, t)
        camera.position.set(x, y + 1.55, z)
        camera.rotation.set(ride.pitch, -yaw, 0, 'YXZ')
        return
      }
      warp(x, y, z, ride.yaw)
    }
    if (sitting) {
      const { seat, turn, leaving } = sitting
      keys.clear()
      const sidestep = seat.sidestep ?? 0
      const t0 = sitting.phase + (leaving ? -dt : dt) / (sidestep ? 0.86 : 0.61)
      sitting.phase = T.MathUtils.clamp(t0, 0, 1)
      const amount = T.MathUtils.smoothstep(t0, sidestep ? 0.53 : 0.18, 1)
      // Move onto the clear side of this chair first. Reverse the same
      // motion to return the visitor to the exact point they came from.
      seatedPoint.copy(p).lerp(seat.stand, T.MathUtils.smoothstep(t0, 0, 0.3))
      seatedPoint.lerp(seat, T.MathUtils.smoothstep(t0, 0.27, sidestep ? 0.85 : 0.95))
      // Rear-approach seats need a sideways turn through the gap between backs.
      const bend = sidestep ? T.MathUtils.smoothstep(t0, 0.22, 0.48) - T.MathUtils.smoothstep(t0, 0.745, 1) : 0
      seatedPoint.x += Math.cos(seat.yaw) * sidestep * bend
      seatedPoint.z -= Math.sin(seat.yaw) * sidestep * bend
      hero.root.rotation.y = seat.yaw + turn * (1 - T.MathUtils.smoothstep(t0, 0, 0.6)) - Math.sign(sidestep) * 1.23 * bend
      hero.animate(dt, 0, t)
      player.animate(dt, 0, t, 0, undefined, { amount, height: seat.height })
      aim.copy(seatedPoint)
      // Keep the sweep sphere above the padded back, including on a
      // desk chair where the headrest is higher than a platform bench.
      aim.y += T.MathUtils.lerp(1.38, seat.height + 0.842, amount)
      followCamera(dt, t, pitch)
      if (leaving && t0 <= 0) sitting = undefined
      return
    }
    const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
      z = Number(keys.has('KeyS')) - Number(keys.has('KeyW'))
    const v = intent.set(x, 0, z).normalize().applyAxisAngle(up, -yaw)
    const speed = running ? 5.8 : 2.5
    // 空中保留起跳惯性，允许小幅调整方向。松开移动键后逐渐减速。
    const air = jump?.stage === 'flight'
    const response = air ? (x || z ? 3.2 : 0.65) : !(x || z) ? 23 : velocity.dot(v) < -0.1 ? 26 : 16
    const heading = hero.root.rotation.y
    const stride = air ? 1 : facing.stride(v.x * Math.sin(heading) + v.z * Math.cos(heading))
    velocity.lerp(v.multiplyScalar(speed * stride), 1 - Math.exp(-dt * response))
    const r = escalator(p.x, p.y, p.z)
    let belt = 0
    if (r) {
      const lane = across(r, p.x, p.z),
        progress = along(r, p.x, p.z)
      const direction = beltAt(r, lane)
      const boarded = direction > 0 ? progress > 0.15 : progress < r.length - 0.15
      if (direction && boarded) {
        belt = 1.03 * direction
        const alongBelt = velocity.x * r.dx + velocity.z * r.dz
        if (direction * alongBelt < 0) {
          velocity.x -= r.dx * alongBelt
          velocity.z -= r.dz * alongBelt
        }
      }
    }
    const [carryX, carryZ] = station.walkwaySpeed(p)
    const beltX = (r?.dx ?? 0) * belt + carryX,
      beltZ = (r?.dz ?? 0) * belt + carryZ
    const event = jump?.advance(dt, jump.stage === 'land' ? 0 : headroom(p.x, p.y, p.z))
    if (event === 'done') jump = undefined
    const maxSpeed = jump ? Math.hypot(velocity.x + beltX, velocity.z + beltZ) : speed + 1
    const n = Math.max(1, Math.ceil((maxSpeed * dt) / 0.12))
    const previousX = p.x, previousZ = p.z
    let blocked = false
    for (let i = 0; i < n; i++) {
      const dx = ((velocity.x + beltX) * dt) / n,
        dz = ((velocity.z + beltZ) * dt) / n
      if ((dx || dz) && !step(dx, dz)) {
        blocked = true
        slide(dx, dz)
      }
    }
    // 以相对传送带的水平位移驱动步态。扶梯带来的高度差不应触发迈步。
    const travelledX = p.x - previousX - beltX * dt, travelledZ = p.z - previousZ - beltZ * dt
    const travel = Math.hypot(travelledX, travelledZ)
    // Do not bank momentum against a wall or keep looking straight into
    // it while sliding. Never count a blocked conveyor as reverse thrust.
    if (blocked && dt && !beltX && !beltZ) velocity.set(travelledX / dt, 0, travelledZ / dt)
    const pace = dt ? Math.min(velocity.length(), travel / dt) : 0
    // Look into a turn before the old velocity has died away. On contact
    // use the actual slide, never the attempted motion through a wall.
    const tangent = air || blocked || !!belt
    const direction = tangent ? velocity : v
    const active = tangent ? pace > 0.1 : x || z
    const turn = facing.update(dt, heading, active ? direction.x : 0, active ? direction.z : 0,
      travelledX, travelledZ, pace, !!air)
    hero.root.rotation.y += turn
    hero.animate(dt, pace, t)
    const footstep = dt ? player.animate(dt, pace, t, turn / dt, jump, undefined, facing.motion) : undefined
    aim.set(p.x, p.y + 1.38 + (jump?.height ?? 0) * 0.3, p.z)
    let correction = 0
    for (const a of ramps) {
      const progress = along(a, p.x, p.z)
      if (Math.abs(across(a, p.x, p.z)) > a.w + 1 || progress < -3 || progress > a.length + 3) continue
      const h = rampPoint(a, T.MathUtils.clamp(progress, 0, a.length)).y
      if (Math.abs(h - p.y) > 0.55) continue
      const ease = Math.min(1, (progress + 3) / 3, (a.length + 3 - progress) / 3)
      const direction = a.dx * Math.sin(yaw) - a.dz * Math.cos(yaw)
      const grade = Math.atan2(a.to.y - a.from.y, a.length)
      const amount = -direction * grade * ease * (direction > 0 ? 0.565 : 0.94)
      if (Math.abs(amount) > Math.abs(correction)) correction = amount
    }
    // Face up the flight on ascent and look over the lip on descent.
    // A view already tilted toward an upper gallery needs less automatic
    // lift on an incline. Don't add the full grade to that upward angle.
    const desired =
      correction < 0 ? Math.min(pitch, Math.max(pitch, -0.048) + correction) : pitch + correction
    followCamera(dt, t, desired)
    return event === 'land' ? 'land' : footstep
  }

  function followCamera(dt: number, t: number, desired: number) {
    tilt = T.MathUtils.damp(tilt, T.MathUtils.clamp(desired, -1.45, 1.17), 10, dt)
    // Above the horizon pivot the lens, not the entire camera boom. Otherwise
    // looking at the sky garden drives the camera into the paving.
    const boom = Math.max(-0.035, tilt)
    offset.set(-Math.sin(yaw) * Math.cos(boom), Math.sin(boom), Math.cos(yaw) * Math.cos(boom))
    const reach = sitting ? seatView(sitting.seat, aim, offset, distance) : distance
    target = predict(aim, offset, sweep(aim, offset, reach), t, revision)
    actual = target < actual ? target : T.MathUtils.damp(actual, target, 9, dt)
    camera.position.copy(aim).addScaledVector(offset, actual)
    camera.lookAt(aim)
    assisted = desired < pitch && tilt < -0.035
    camera.rotateX(boom - tilt)
    hero.root.visible = actual > 1.04
  }
  function constrainCamera(cast: CameraCast) {
    if (ride) return
    const limit = retract(cast, aim, offset, actual, assisted)
    if (limit >= actual) return
    actual = limit
    camera.position.copy(aim).addScaledVector(offset, actual)
    hero.root.visible = actual > 1.04
  }
  return {
    constrainCamera,
    nearbySeat,
    toggleSeat,
    get seated() {
      return sitting?.seat
    },
    // Keep routing from the original safe spot, but show the seat's
    // location even if the action was started beside a different POI.
    get placePoint() {
      return sitting?.seat.stand ?? p
    },
    get viewPosition() {
      return sitting ? seatedPoint : p
    },
    get boom() {
      return { assisted, revision, target, aimY: ride ? p.y + 1.38 : aim.y }
    },
    dispose: () => world.free(),
    p,
    keys,
    get running() {
      return running
    },
    jump() {
      if (jump || ride || sitting) return false
      const clearance = headroom(p.x, p.y, p.z)
      if (clearance < 0.12) return false
      jump = new Jump(clearance, velocity.length())
      return true
    },
    get jumping() {
      return !!jump
    },
    playerPose() {
      return player.snapshot(jump?.height ?? 0)
    },
    get jumpHeight() {
      return jump?.height ?? 0
    },
    toggleRun() {
      running = !running
    },
    warp,
    takeLift,
    get ride() {
      return ride
    },
    step,
    frame,
    get motionState() {
      return ride ? 'lift' : sitting ? 'seat' : facing.motion.state
    },
    get yaw() {
      return yaw
    },
    get pitch() {
      return pitch
    },
    turn: (x: number, y: number) => {
      yaw += x * 0.0028
      pitch = T.MathUtils.clamp(pitch + y * 0.0025, -1.45, 1.17)
    },
    zoom: (d: number) => {
      distance = T.MathUtils.clamp(distance + d * 0.005, 2, 9)
    },
    reset: () => stop(),
  }
}
export type Controller = Awaited<ReturnType<typeof controller>>
