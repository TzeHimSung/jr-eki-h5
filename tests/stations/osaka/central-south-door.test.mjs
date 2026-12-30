import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { walkY } from '../../../src/stations/osaka/world.ts'
import walkways from '../../../public/stations/osaka/walkways.json' with { type: 'json' }
import {
  centralSouthDoorOpening,
  centralSouthDoorPlan,
  centralSouthDoorViews,
  centralSouthLeaves,
  centralSouthReturns,
} from '../../../src/stations/osaka/station/centralSouthDoorLayout.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
const scene = new Scene()
southGate(scene)({ x: -5.5, y: 0, z: 96.5 })
scene.updateMatrixWorld(true)
const cast = (x, y, z, dx, dz, length) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz), 0, length).intersectObject(scene)[0]

test('Central South Exit has a glazed transom over each open bay and different signs on each face', () => {
  for (const side of [-1, 1]) {
    for (const x of [-9.1, -5.5, -1.9]) {
      const hit = cast(x, 3.29, 96.5 - side, 0, side, 2)
      assert.ok(hit?.object.material.userData.glazing, 'missing upper light at ' + [x, side])
    }
    const sign = cast(-5.5, 4.197, 96.5 - side, 0, side, 2)
    const texts = sign?.object.material.userData.signMeta?.texts ?? []
    assert.ok(texts.includes(side > 0 ? 'South Central Exit' : 'Osaka Station'), [side, ...texts].join())
  }
})

test('The three upper lights meet their pivot jambs without slots through to the street', () => {
  const { x, z, outerHinge } = centralSouthDoorOpening
  const root = scene.getObjectByName('JR South Central Exit')
  for (let u = -outerHinge; u <= outerHinge; u += 0.012) {
    const ray = new Raycaster(new Vector3(x + u, 3.194, z - 0.4), new Vector3(0, 0, 1), 0, 0.8)
    assert.ok(ray.intersectObject(root).length, 'gap above ' + (x + u))
  }
})

test('The six manual leaves have side-facing glass, pulls on both faces and real occupied footprints', () => {
  assert.equal(centralSouthLeaves.length, 6)
  for (const { x, hinge, tip, handle } of centralSouthLeaves) {
    const mid = (hinge + tip) / 2
    for (const side of [-1, 1]) {
      const glass = cast(x + side * 0.114, 1.196, mid, -side, 0, 0.15)
      assert.ok(glass?.object.material.userData.glazing, [x, side, mid].join())
      const pull = cast(x + side * 0.114, 1.196, handle, -side, 0, 0.15)
      assert.ok(pull && !pull.object.material.transparent && pull.distance < 0.06, 'pull ' + [x, side])
    }
    for (const z of [hinge, mid, tip]) assert.equal(walkY(x, 0, z, 0.05), undefined, 'walked through leaf ' + [x, z])
  }
  for (const { pane } of centralSouthReturns) {
    assert.equal(walkY(pane, 0, 96.5, 0.05), undefined)
    assert.ok(cast(pane + 0.38, 1.56, 95.8, 0, 1, 1)?.object.material.userData.glazing)
  }
})

test('The public north-south route and all three openings clear the player on both approaches', () => {
  const path = walkways.paths.find((p) => p.id === 'w330561968')
  assert.deepEqual(path.points.at(-1), [-5.5, 96.5])
  for (const x of [-9.1, -6.7, -6, -5.5, -4.3, -1.9]) {
    for (let i = -8; i <= 12; i++) assert.equal(walkY(x, 0, 96.5 + i * 0.2, 0.41), 0, [x, i].join())
    for (const y of [0.21, 1.07, 1.63, 2.16]) assert.ok(!cast(x, y, 94.5, 0, 1, 4.4), [x, y].join())
  }
  for (const [name, x, y, z] of centralSouthDoorViews) assert.equal(walkY(x, y, z, 0.41), y, name)
})

test('Hardware below the lintel stays inside the registered footprints', () => {
  const matrix = new Matrix4(), bounds = new Box3()
  const { fixtures } = centralSouthDoorPlan
  scene.getObjectByName('JR South Central Exit').traverse((o) => {
    if (!o.isInstancedMesh) return
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, matrix)
      bounds.copy(o.geometry.boundingBox).applyMatrix4(matrix.premultiply(o.matrixWorld))
      if (bounds.min.y > 2.6) continue
      for (const x of [bounds.min.x, bounds.max.x])
        for (const z of [bounds.min.z, bounds.max.z])
          assert.ok(fixtures.some((f) =>
            f.x0 - 1e-5 <= x && f.x1 + 1e-5 >= x && f.z0 - 1e-5 <= z && f.z1 + 1e-5 >= z,
          ), 'unprotected corner ' + [x, z])
    }
  })
})
