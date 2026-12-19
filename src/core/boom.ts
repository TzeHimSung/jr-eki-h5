import * as T from 'three'
import type { CameraCast } from './cameraClip.ts'

// Both collision worlds use the same forecast, each with its own history.
// Only shorten the requested arm. The current sweep always has final say.
export function predictBoom(probe: CameraCast) {
  const previous = new T.Vector3(),
    velocity = new T.Vector3()
  const aim = new T.Vector3(),
    ray = new T.Vector3()
  let lastTime = NaN,
    lastAngle = 0,
    lastRate = 0,
    lastRevision = -1
  return (origin: T.Vector3, direction: T.Vector3, length: number, time: number, revision: number) => {
    const dt = time - lastTime
    const angle = Math.atan2(direction.x, direction.z)
    const turn = angle - lastAngle
    const continuous = revision === lastRevision && dt > 0 && dt < 0.085
    const rate = continuous ? Math.atan2(Math.sin(turn), Math.cos(turn)) / dt : 0
    const reversed = lastRate * rate < 0 && Math.abs(lastRate) > 0.12 && Math.abs(rate) > 0.12
    velocity.subVectors(origin, previous)
    previous.copy(origin)
    lastTime = time
    lastAngle = angle
    lastRevision = revision
    lastRate = Math.abs(rate) > 6 ? 0 : rate
    if (!continuous || reversed || Math.abs(rate) > 6 || velocity.lengthSq() > (8 * dt) ** 2 || length < 0.5)
      return length

    velocity.multiplyScalar(1 / dt)
    const horizontal = Math.hypot(direction.x, direction.z)
    const speed = velocity.length() + horizontal * length * Math.abs(rate)
    if (speed < 0.25) return length
    // Allow 13 m/s to pull in. Beyond this horizon even a hit at the
    // shoulder would not affect this frame. Slow walks need fewer probes.
    const pull = 13
    const horizon = Math.min(0.21, (length - 0.2) / pull)
    const steps = Math.min(4, Math.ceil((speed * horizon) / 0.45))
    for (let i = 1; i <= steps; i++) {
      const ahead = (horizon * i) / steps
      const margin = pull * ahead
      const reach = length - margin
      if (reach < 0.19) break
      const yaw = angle + rate * ahead
      aim.copy(origin).addScaledVector(velocity, ahead)
      ray.set(horizontal * Math.sin(yaw), direction.y, horizontal * Math.cos(yaw))
      const hit = probe(aim, ray, reach)
      if (hit < reach) length = hit + margin
    }
    return length
  }
}

// The controller resolves the physics sweep. The final retraction must see
// the *displayed* doors, escalator steps and hanging signs in the device scene.
export function cameraBoom(camera: T.PerspectiveCamera) {
  const highAim = new T.Vector3(),
    highRay = new T.Vector3()
  return (cast: CameraCast, aim: T.Vector3, offset: T.Vector3, actual: number, assisted: boolean) => {
    const near = camera.near
    const height = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * near
    const radius = Math.max(0.122, Math.hypot(near, height * camera.aspect, height) + 0.01)
    let limit = Math.max(0.19, cast(aim, offset, actual, radius))
    // An upward grade lifts the centre of the screen above the shoulder.
    // As the camera contracts, this line moves with it, so the first hit
    // on the original ray isn't the correct boom length.
    if (assisted && limit > 1.04) {
      camera.getWorldDirection(highRay).negate()
      const blocked = (d: number) => {
        highAim.copy(aim).addScaledVector(offset, d).addScaledVector(highRay, -d)
        return cast(highAim, highRay, d, radius) < d
      }
      if (blocked(limit)) {
        let near = 0.19,
          far = limit
        for (let i = 0; i < 6; i++) {
          const d = (near + far) * 0.5
          if (blocked(d)) far = d
          else near = d
        }
        limit = near
      }
    }
    return Math.min(limit, actual)
  }
}
