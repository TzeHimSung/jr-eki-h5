import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { along, across, onRamp, rampY, rampPoint, type WalkMap } from './world.ts'
import type { Person } from './people.ts'
import { tessellate } from './surface.ts'

const ready = RAPIER.init()
export async function controller(hero: Person, camera: T.PerspectiveCamera, station: WalkMap) {
  const { areas, fixtures, obstacles, boundary, ramps, walkY, start } = station
  await ready
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 })
  function collider(x: number, y: number, z: number, w: number, h: number, d: number) {
    return world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z))
  }
  for (const a of [...obstacles, ...fixtures]) {
    const h = obstacles.includes(a) ? 4 : 2.4
    collider((a.x0 + a.x1) / 2, a.y + h / 2, (a.z0 + a.z1) / 2, a.x1 - a.x0, h, a.z1 - a.z0)
  }
  for (const r of ramps) {
    const mid = rampPoint(r, r.length / 2)
    const rise = r.to.y - r.from.y
    const rotation = new T.Quaternion().setFromEuler(
      new T.Euler(-Math.atan2(rise, r.length), Math.atan2(r.dx, r.dz), 0, 'YXZ'),
    )
    const slope = collider(mid.x, mid.y - 0.23, mid.z, r.w * 2, 0.34, Math.hypot(r.length, rise))
    slope.setRotation(rotation)
    slope.setSensor(true)
    for (const sign of [-1, 1]) {
      const p = rampPoint(r, r.length / 2, sign * r.w)
      const rail = collider(p.x, p.y + 0.5, p.z, 0.12, 1.03, Math.hypot(r.length, rise))
      rail.setRotation(rotation)
      rail.setSensor(true)
    }
  }
  const vertices: number[] = [],
    indices: number[] = []
  for (const s of station.surfaces) {
    const { points, faces } = tessellate(s)
    const start = vertices.length / 3
    for (const { x, y } of points) vertices.push(x, s.y, -y)
    for (const [a, b, c] of faces) indices.push(start + a, start + b, start + c)
  }
  world
    .createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(vertices), new Uint32Array(indices)))
    .setSensor(true)
  for (const a of areas) {
    if (a.style === 'platform') {
      const w = a.x1 - a.x0,
        d = a.z1 - a.z0
      for (const s of [-1, 1])
        collider(
          (a.x0 + a.x1) / 2 + (d > w ? (s * w) / 2 : 0),
          a.y + 1.5,
          (a.z0 + a.z1) / 2 + (w > d ? (s * d) / 2 : 0),
          w > d ? w : 0.15,
          3,
          d > w ? d : 0.15,
        ).setSensor(true)
    }

    const shell = station.enclosure(a)
    if (!shell) continue
    const { indoor: inside, height: h, atrium } = shell
    boundary(a, (x, z, X, Z) => {
      collider(
        (x + X) / 2,
        a.y + h / 2,
        (z + Z) / 2,
        Math.abs(x - X) || 0.12,
        h,
        Math.abs(z - Z) || 0.12,
      ).setSensor(true)
    })
    if (
      inside &&
      !atrium &&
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
  const p = hero.root.position
  const keys = new Set<string>()
  let running = false
  const aim = new T.Vector3(),
    offset = new T.Vector3(),
    velocity = new T.Vector3()
  let yaw = start.yaw,
    pitch = 0.068,
    distance = 4.85,
    actual = distance,
    tilt = pitch
  function warp(x: number, y: number, z: number, angle = start.yaw) {
    p.set(x, y, z)
    hero.root.rotation.y = Math.PI - angle
    velocity.set(0, 0, 0)
    yaw = angle
    pitch = x === start.x && y === start.y && z === start.z ? -0.048 : 0.068
    tilt = pitch
    keys.clear()
    actual = distance
  }
  warp(start.x, start.y, start.z)
  function step(dx: number, dz: number) {
    const x = p.x + dx,
      z = p.z + dz,
      y = walkY(x, p.y, z)
    if (y == null) return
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
  }
  function frame(dt: number, t: number) {
    const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
      z = Number(keys.has('KeyS')) - Number(keys.has('KeyW'))
    const v = new T.Vector3(x, 0, z).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), -yaw)
    const speed = running ? 5.8 : 2.5
    velocity.lerp(v.multiplyScalar(speed), 1 - Math.exp(-dt * 16))
    if (velocity.length() > 0.1) {
      const a = Math.atan2(velocity.x, velocity.z) - hero.root.rotation.y
      hero.root.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 14))
    }
    const r = ramps.find((a) => onRamp(a, p.x, p.z) && Math.abs(rampY(a, p.x, p.z) - p.y) < 0.2)
    let belt = 0
    if (
      r?.moving &&
      Math.abs(across(r, p.x, p.z)) > r.w * 0.5 &&
      along(r, p.x, p.z) > 0.15 &&
      along(r, p.x, p.z) < r.length - 0.15
    )
      belt = 1.03 * Math.sign(across(r, p.x, p.z))
    const beltX = (r?.dx ?? 0) * belt,
      beltZ = (r?.dz ?? 0) * belt + station.walkwaySpeed(p)
    const n = Math.max(1, Math.ceil(((speed + 1) * dt) / 0.12))
    const previous = p.clone()
    for (let i = 0; i < n; i++) {
      step(((velocity.x + beltX) * dt) / n, 0)
      step(0, ((velocity.z + beltZ) * dt) / n)
    }
    hero.animate(dt, dt ? Math.max(0, p.distanceTo(previous) / dt - Math.hypot(beltX, beltZ)) : 0, t)
    aim.set(p.x, p.y + 1.38, p.z)
    let slope = 0
    for (const a of ramps) {
      const progress = along(a, p.x, p.z)
      if (Math.abs(across(a, p.x, p.z)) > a.w + 1 || progress < -3 || progress > a.length + 3) continue
      const h = rampPoint(a, T.MathUtils.clamp(progress, 0, a.length)).y
      if (Math.abs(h - p.y) > 0.55) continue
      const ease = Math.min(1, (progress + 3) / 3, (a.length + 3 - progress) / 3)
      slope = Math.max(slope, ease * (a.dx * Math.sin(yaw) - a.dz * Math.cos(yaw)))
    }
    tilt = T.MathUtils.damp(tilt, pitch + Math.max(0, 0.52 - pitch) * slope, 10, dt)
    offset.set(-Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt))
    const hit = world.castShape(aim, rotation, offset, cameraBall, 0.01, distance, true)
    const target = hit ? Math.max(0.28, hit.time_of_impact - 0.06) : distance
    actual = target < actual ? target : T.MathUtils.damp(actual, target, 9, dt)
    camera.position.copy(aim).addScaledVector(offset, actual)
    camera.lookAt(aim)
    hero.root.visible = actual > 1.04
  }
  return {
    dispose: () => world.free(),
    p,
    keys,
    get running() {
      return running
    },
    toggleRun() {
      running = !running
    },
    warp,
    step,
    frame,
    get yaw() {
      return yaw
    },
    turn: (x: number, y: number) => {
      yaw += x * 0.0028
      pitch = T.MathUtils.clamp(pitch + y * 0.0025, -0.61, 1.17)
    },
    zoom: (d: number) => {
      distance = T.MathUtils.clamp(distance + d * 0.005, 2, 9)
    },
    reset: () => {
      keys.clear()
      velocity.set(0, 0, 0)
    },
  }
}
export type Controller = Awaited<ReturnType<typeof controller>>
