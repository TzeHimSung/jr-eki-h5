import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Frustum, Matrix4, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { obstacles } from '../../../src/stations/osaka/layout.ts'

// Only the Canvas2D surface is stubbed; these checks use the rendered geometry.
const context = new Proxy({}, { get: () => () => context })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { preparePosters } = await import('../../../src/stations/osaka/signage/posters.ts')
const { storefronts } = await import('../../../src/stations/osaka/districts/interiors/shops.ts')
test('Station leases are attached to their host floor and shopfront, independent of iteration order', async () => {
  const { stationLeases } = await import('../../../src/stations/osaka/station/stationLeases.ts')
  for (const obstacle of obstacles) {
    const leases = stationLeases[obstacle.directory]
    assert.ok(leases, JSON.stringify(obstacle))
    assert.equal(obstacle.y, leases.y)
  }
  for (const [district, name] of [
    ['northEast', 'CLANE'],
    ['northWest', 'KALDI COFFEE FARM'],
    ['southCosmetics', 'SHISEIDO'],
    ['southTimepieces', 'OMEGA'],
    ['ekiMarket', 'BIO-RAL'],
    ['barchica', '猿田彦珈琲'],
    ['links', 'UNIQLO'],
  ]) {
    assert.ok(
      stationLeases[district].stores.some((a) => a[0] === name),
      name,
    )
  }
  const a = new Scene()
  assert.equal(retail.printAtlas(a), retail.printAtlas(a))
  assert.notEqual(retail.printAtlas(a), retail.printAtlas(new Scene()))
})
const retail = await import('../../../src/stations/osaka/districts/interiors/retail-print.ts')
test('Named fascias share one sheet without fictitious leases or invented price tickets', () => {
  const labels = [
    ['カスカード', 'bakery'],
    ['タリーズコーヒー', 'coffee'],
    ['成城石井', 'bento'],
  ]
  const sheet = retail.storeSigns(labels)
  const print = new retail.Prints(sheet)
  for (const [name, key] of labels) {
    print.select(name)
    print.add(key, 'sign', 0, 5, 0, 0, 4, 0.7)
  }
  let submitted = 0
  print.flush(
    {
      block(...args) {
        const geometry = args.at(-1)
        assert.equal(geometry.getAttribute('position').count, 12)
        submitted++
      },
    },
    null,
  )
  assert.equal(submitted, 1)
  assert.equal(sheet.names.length, 3)
  assert.throws(() => print.select('Unknown lease'))
  assert.ok(Object.values(retail.tenants).every((r) => !r.some((x) => typeof x === 'number')))
})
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

// The rotated Grand Front displays have their own glazing/merchandise
// depth checks in grand-art.test.mjs.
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
