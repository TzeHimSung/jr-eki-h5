import * as T from 'three'
import type { CameraCast } from './cameraClip.ts'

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
