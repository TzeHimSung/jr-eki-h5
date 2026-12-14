import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { areas, obstacles, fixtures, boundary, ramps, onRamp, walkY, start } from './world.ts'
import type { Person } from './people.ts'

export async function controller(hero: Person, camera: T.PerspectiveCamera) {
  await RAPIER.init()
  const world = new RAPIER.World({ x: 0, y: 0, z: 0 })
  function collider(x: number, y: number, z: number, w: number, h: number, d: number) {
    return world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z))
  }
  for (const a of [...areas, ...obstacles]) {
    const h = obstacles.includes(a) ? 4.65 : -0.43
    collider((a.x0 + a.x1) / 2, a.y + h / 2, (a.z0 + a.z1) / 2, a.x1 - a.x0, Math.abs(h), a.z1 - a.z0)
  }
  for (const a of fixtures)
    collider((a.x0 + a.x1) / 2, a.y + 1.6, (a.z0 + a.z1) / 2, a.x1 - a.x0, 3.2, a.z1 - a.z0)
  // Only the camera sweeps these sloped solids. Feet stay on the exact moving surface.
  for (const r of ramps) {
    const angle = -Math.sign(r.to - r.from) * Math.atan(0.5)
    const rotation = { x: Math.sin(angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) }
    const z = (r.from + r.to) * 0.5
    const slope = collider(r.x, r.y + 2.78, z, r.w * 2, 0.38, 13.41)
    slope.setRotation(rotation)
    slope.setSensor(true)
    for (const sign of [-1, 1]) {
      const side = collider(r.x + sign * r.w, r.y + 3.45, z, 0.2, 1.12, 13.45)
      side.setRotation(rotation)
      side.setSensor(true)
    }
  }
  for (const a of areas) {
    if (a.y > 6) continue
    const inside = ['underground', 'mall', 'hall'].includes(a.style)
    const h = inside ? (a.y === 0 ? 3.66 : 5.3) : 1.05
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
    const atrium =
      (a.y === 6 && (a.z1 <= -110 || (a.x0 === -80 && a.z1 === -62))) || a.x0 === -132 || a.z1 === 144
    if (inside && !atrium) {
      collider((a.x0 + a.x1) / 2, a.y + h, (a.z0 + a.z1) / 2, a.x1 - a.x0, 0.23, a.z1 - a.z0).setSensor(true)
    }
  }
  world.step()
  const shape = new RAPIER.Capsule(0.54, 0.27),
    cameraBall = new RAPIER.Ball(0.17)
  const rotation = { x: 0, y: 0, z: 0, w: 1 }
  const p = hero.root.position
  const keys = new Set<string>()
  const aim = new T.Vector3(),
    offset = new T.Vector3(),
    velocity = new T.Vector3()
  let yaw = 0.035,
    pitch = 0.068,
    distance = 4.85,
    actual = distance,
    tilt = pitch
  function warp(x: number, y: number, z: number, angle = 0.035) {
    p.set(x, y, z)
    hero.root.rotation.y = Math.PI - angle
    velocity.set(0, 0, 0)
    yaw = angle
    pitch = 0.068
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
    const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.8 : 2.5
    velocity.lerp(v.multiplyScalar(speed), 1 - Math.exp(-dt * 16))
    if (velocity.length() > 0.1) {
      const a = Math.atan2(velocity.x, velocity.z) - hero.root.rotation.y
      hero.root.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 14))
    }
    const r = ramps.find(
      (a) => onRamp(a, p.x, p.z) && Math.abs(a.y + (6 * (p.z - a.from)) / (a.to - a.from) - p.y) < 0.15,
    )
    let lift = 0
    if (r && Math.abs(p.x - r.x) > 1.98 && Math.abs(p.z - r.from) > 0.15 && Math.abs(p.z - r.to) > 0.15) {
      lift = Math.sign(r.to - r.from) * Math.sign(p.x - r.x) * 1.03
    }
    const n = Math.max(1, Math.ceil(((speed + 1) * dt) / 0.12))
    const previous = p.clone()
    // Autowalk in the Hankyu arcade.
    if (p.y === 0 && Math.abs(p.x - 114) < 1.87 && p.z > -23 && p.z < 11) lift = 0.83 * Math.sign(p.x - 114)
    for (let i = 0; i < n; i++) {
      step((velocity.x * dt) / n, 0)
      step(0, ((velocity.z + lift) * dt) / n)
    }
    hero.animate(dt, dt ? Math.max(0, p.distanceTo(previous) / dt - Math.abs(lift)) : 0, t)
    aim.set(p.x, p.y + 1.24, p.z)
    let slope = 0
    for (const a of ramps) {
      const sign = Math.sign(a.to - a.from)
      if (Math.abs(p.x - a.x) > a.w + 1.5 || p.y < a.y - 0.1 || p.y > a.y + 6.1) continue
      const progress = (p.z - a.from) * sign
      if (progress > -4 && progress < 17 && Math.abs(p.y - a.y - T.MathUtils.clamp(progress / 2, 0, 6)) < 1) {
        const ease = Math.min(1, (progress + 4) / 3, (17 - progress) / 4)
        slope = Math.max(slope, ease * Math.max(0, sign * Math.cos(yaw)))
      }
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
    p,
    keys,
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
