import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Scene, Vector3 } from 'three'
import { areas, lanes, ramps } from '../../../src/stations/osaka/layout.ts'
import { inRing, onRamp, within } from '../../../src/core/world.ts'
import { northFixtures } from '../../../src/stations/osaka/districts/north/northFixtures.ts'

// Canvas is only used for sign textures. Exercise the actual batched geometry.
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const scene = new Scene()
const { northDistrict } = await import('../../../src/stations/osaka/districts/north/northDistrict.ts')
const { grandFront } = await import('../../../src/stations/osaka/districts/umekita/grandFront.ts')
const { grandGreenArt } = await import('../../../src/stations/osaka/districts/umekita/grandGreen.ts')
const { inogateArt } = await import('../../../src/stations/osaka/districts/west/inogate.ts')
const inogate = inogateArt(scene)
const { linksDistrict } = await import('../../../src/stations/osaka/districts/east/links.ts')
const links = linksDistrict(scene)
const campus = grandGreenArt(scene)
const update = northDistrict(scene)
const front = grandFront(scene)
front({ x: 0, y: 0, z: -260 })
scene.updateMatrixWorld()

test('the retail decks have solid street-level frontages without blocking the arcades', () => {
  for (const [x, z, dx, dz, length] of [
    [-24, -207, 1, 0, 18],
    [15, -350, 1, 0, 14],
    [102, -113, 0, -1, 9],
    // x in [-223.8, -215.4] opens into the 1F Shuttle EV Hall archway; probe the flanking NW stone pier.
    [-224.4, -80, 0, 1, 11],
    [33, -109, 0, 1, 11],
    [-244, -194, -1, 0, 22],
  ]) {
    const ray = new Raycaster(new Vector3(x, 1.6, z), new Vector3(dx, 0, dz), 0, length)
    assert.ok(ray.intersectObject(scene).length, 'missing frontage at ' + [x, z])
  }
  for (const [x, z, dx, dz, length] of [
    [-38, -188, 0, -1, 77],
    [-38, -265, 34, -68, 76],
    // The Inogate pilotis follow the sloping north wall. Stay inside
    // the columns, then follow the measured w1320007646 arcade.
    [-246, -75.44, 18.3, -1.96, Math.hypot(18.3, 1.96)],
    [-227.7, -77.4, 46.8, -3.1, Math.hypot(46.8, 3.1)],
  ]) {
    const ray = new Raycaster(new Vector3(x, 1.6, z), new Vector3(dx, 0, dz).normalize(), 0, length)
    assert.equal(ray.intersectObject(scene).length, 0, 'blocked arcade at ' + [x, z])
  }
})

test('Grand Front preserves the cross streets under the cantilever', () => {
  for (const [x, z, dx, dz, length] of [
    [42, -266, -5, -2, 5],
    [32, -142, -4, -2, 4],
    [25, -312, -5, -2, 5],
  ]) {
    const ray = new Raycaster(new Vector3(x, 1.4, z), new Vector3(dx, 0, dz).normalize(), 0, length)
    assert.equal(ray.intersectObject(scene).length, 0, 'blocked footway at ' + [x, z])
  }
})

test('park paths reach the landmark with their paving facing upwards', () => {
  for (const [x, z] of [
    [-169, -221],
    [-179, -297],
    [-179, -148],
  ]) {
    const ray = new Raycaster(new Vector3(x, 0.5, z), new Vector3(0, -1, 0), 0, 0.5)
    const paving = ray.intersectObject(scene)[0]
    assert.ok(paving?.face.normal.y > 0.99)
    assert.ok(paving.object.material.map, 'missing paving texture')
  }
})

test('north fixtures leave landings, pedestrian spines and park landmarks free', () => {
  for (const a of northFixtures) {
    assert.equal(a.y, 0)
    for (const [x, z] of [
      [-169, -221],
      [-64, -155],
    ])
      assert.ok(!within(a, x, z, 2))
    for (const [, x, z, X, Z] of lanes.filter((l) => l[0] === 0)) {
      const n = Math.ceil(Math.hypot(X - x, Z - z))
      for (let j = 0; j <= n; j++)
        assert.ok(!within(a, x + ((X - x) * j) / n, z + ((Z - z) * j) / n, 0.8), JSON.stringify(a))
    }
    for (const x of [a.x0, a.x1])
      for (const z of [a.z0, a.z1]) {
        assert.ok(!ramps.some((r) => (r.from.y === 0 || r.to.y === 0) && onRamp(r, x, z, 1)))
        assert.ok(!areas.some((p) => p.y === 0 && p.ring && inRing(p.ring, x, z)), JSON.stringify(a))
      }
  }
})

test('north scenery batches its geometry and disappears underground and across town', () => {
  assert.equal(typeof update, 'function')
  inogate({ x: -220, y: -6, z: -73 })
  front({ x: -154, y: -6, z: -193 })
  campus(0, { x: 291, y: -12, z: 310 })
  links(0, { x: 291, y: -12, z: 310 })
  const visible = () => {
    let count = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) count++
    })
    return count
  }
  update({ x: -169, y: 0, z: -221 })
  assert.ok(visible() > 0 && visible() < 120)
  update({ x: -121, y: -6, z: -160 })
  assert.equal(visible(), 0)
  update({ x: 305, y: 0, z: 402 })
  assert.equal(visible(), 0)
})
