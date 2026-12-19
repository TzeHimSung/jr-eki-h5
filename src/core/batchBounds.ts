import * as T from 'three'

// A long platform can have a sphere as tall as the whole station. Test the
// same conservative box against each light, mirror and view frustum, never
// the eye's visibility flag against the light (offscreen casters matter).
export function tightenBatchBounds(mesh: T.InstancedMesh) {
  const { geometry, instanceMatrix, count } = mesh
  if (
    !mesh.frustumCulled ||
    !count ||
    instanceMatrix.usage !== T.StaticDrawUsage ||
    !mesh.boundingSphere ||
    mesh.boundingSphere.radius < 3 ||
    mesh.userData.vertexMotion ||
    mesh.morphTexture ||
    Array.isArray(mesh.material) ||
    mesh.material instanceof T.ShaderMaterial ||
    ('displacementMap' in mesh.material && mesh.material.displacementMap)
  )
    return
  mesh.computeBoundingBox()
  const local = mesh.boundingBox!
  const previous = mesh.matrixWorld.clone()
  const world = local.clone().applyMatrix4(previous)
  const version = instanceMatrix.version
  const sphereTest = mesh.intersectsFrustum
  mesh.intersectsFrustum = function (frustum) {
    if (!sphereTest.call(this, frustum)) return false
    if (
      this.count !== count ||
      this.geometry !== geometry ||
      this.instanceMatrix !== instanceMatrix ||
      instanceMatrix.version !== version ||
      instanceMatrix.usage !== T.StaticDrawUsage
    )
      return true
    // Doors and lift cars move the parent even for immutable instance data.
    if (!previous.equals(this.matrixWorld)) {
      previous.copy(this.matrixWorld)
      world.copy(local).applyMatrix4(previous)
    }
    return frustum.intersectsBox(world)
  }
}
