import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// Set the convention before the first cull (and on the camera clones used
// by Reflector). The renderer would otherwise change it at the first draw.
class ReversedCamera extends T.PerspectiveCamera {
  override get reversedDepth() {
    return true
  }
}

export function walkCamera(reversed: boolean) {
  const Camera = reversed ? ReversedCamera : T.PerspectiveCamera
  return new Camera(56, 1, 0.065, 1350)
}

// Reflector constructs its oblique near plane for the GL [-1, 1] interval.
// In a reversed [0, 1] frustum the mirror must map to z=w, the far corner
// to z=0. Only the depth row changes; the reflected UVs stay intact.
export function clipReflection(camera: T.PerspectiveCamera, plane: T.Plane) {
  const matrix = camera.projectionMatrix
  const m = matrix.elements
  const { x, y, z } = plane.normal
  const qx = (Math.sign(x) + m[8]) / m[0]
  const qy = (Math.sign(y) + m[9]) / m[5]
  const scale = 1 / Math.max(1e-6, x * qx + y * qy - z + plane.constant / camera.far)
  m[2] = -x * scale
  m[6] = -y * scale
  m[10] = -1 - z * scale
  m[14] = -plane.constant * scale
  camera.projectionMatrixInverse.copy(matrix).invert()
}

export function prepareDepth(scene: T.Scene, camera: T.PerspectiveCamera) {
  if (!camera.reversedDepth) return
  const mirrors = new WeakMap<T.Camera, Reflector>()
  scene.traverse((o) => {
    if (o instanceof Reflector) mirrors.set(o.getReflectionCamera(camera), o)
  })
  const localToEye = new T.Matrix4()
  const plane = new T.Plane()
  scene.onBeforeRender = (_renderer, _scene, eye) => {
    const mirror = mirrors.get(eye)
    if (!mirror || !(eye instanceof T.PerspectiveCamera)) return
    localToEye.multiplyMatrices(eye.matrixWorldInverse, mirror.matrixWorld)
    plane.setComponents(0, 0, 1, 0).applyMatrix4(localToEye)
    clipReflection(eye, plane)
  }
}
