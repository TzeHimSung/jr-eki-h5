import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Frustum, Matrix4, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { obstacles } from '../src/stations/osaka/layout.ts'

// Only the Canvas2D surface is stubbed; these checks use the rendered geometry.
const context = new Proxy({}, { get: () => () => context })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { preparePosters } = await import('../src/stations/osaka/posters.ts')
const { storefronts } = await import('../src/stations/osaka/shops.ts')
preparePosters()
const scene = new Scene()
storefronts(scene)
scene.updateMatrixWorld()
const meshes = []
scene.traverse((o) => {
  if (o.isMesh) meshes.push(o)
})

test('retail geometry is contained within the collision footprints on every floor', () => {
  const used = new Set()
  const matrix = new Matrix4(),
    box = new Box3()
  for (const mesh of meshes) {
    assert.ok(mesh.isInstancedMesh)
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix.premultiply(mesh.matrixWorld))
      const shop = obstacles.find(
        (r) =>
          box.min.y >= r.y - 0.001 &&
          box.max.y < r.y + 5.12 &&
          box.min.x >= r.x0 - 0.001 &&
          box.max.x <= r.x1 + 0.001 &&
          box.min.z >= r.z0 - 0.001 &&
          box.max.z <= r.z1 + 0.001,
      )
      assert.ok(shop, 'outside footprint: ' + JSON.stringify(box))
      used.add(shop)
    }
  }
  assert.equal(used.size, obstacles.length)
})

test('both Grand Front windows have real depth from glazing through merchandise to a rear wall', () => {
  for (const [x, dir] of [
    [-14, -1],
    [34, 1],
  ]) {
    const layers = new Set()
    for (const dz of [-1.5, -0.7, 0, 0.7, 1.5]) {
      const ray = new Raycaster(new Vector3(x - dir, 7.25, -168 + dz), new Vector3(dir, 0, 0), 1, 3.8)
      for (const hit of ray.intersectObjects(meshes)) {
        const depth = hit.distance - 1
        if (hit.object.material.transparent && depth < 0.2) layers.add('glass')
        if (
          hit.object.userData.drawDistance === 36 &&
          !hit.object.material.transparent &&
          hit.object.geometry.type !== 'BoxGeometry' &&
          depth > 0.3 &&
          depth < 1.6
        )
          layers.add('display')
        if (!hit.object.material.transparent && depth > 2) layers.add('back')
      }
    }
    assert.deepEqual(layers, new Set(['glass', 'display', 'back']), 'incomplete window at x=' + x)
  }
})

test('aisle views stay below 130 retail submissions after distance and frustum culling', () => {
  const camera = new PerspectiveCamera(65, 16 / 9, 0.1, 700)
  for (const [x, y, z] of [
    [0, 6, -95],
    [0, 6, -166],
    [0, 0, 1],
    [242, 0, 15],
    [60, -6, 140],
  ]) {
    const eye = new Vector3(x, y, z)
    camera.position.set(x, y + 2.2, z)
    for (let i = 0; i < 8; i++) {
      camera.rotation.y = (i * Math.PI) / 4
      camera.updateMatrixWorld()
      const frustum = new Frustum().setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      const count = meshes.filter(
        (m) =>
          frustum.intersectsObject(m) &&
          m.boundingSphere.distanceToPoint(eye) < (m.userData.drawDistance ?? Infinity),
      ).length
      assert.ok(count < 130, count + ' draws at ' + eye.toArray())
    }
  }
})
