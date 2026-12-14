import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { ramps, start } from '../src/stations/osaka/layout.ts'

// Exercise the actual meshes, transforms and ray hits without a GPU. The browser
// checks cover the pixels; here CanvasTexture only needs a drawing surface.
const context = new Proxy({}, { get: () => () => context })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { station } = await import('../src/stations/osaka/station.ts')
const scene = new Scene()
const update = station(scene)
scene.updateMatrixWorld()
const meshes = []
scene.traverse((o) => {
  if (o.isMesh) meshes.push(o)
})

test('station clocks advance clockwise from the evening train clock', () => {
  assert.equal(typeof update, 'function')
  for (const t of [0, 60, 342 * 60]) {
    update(t, start)
    const seconds = (18 * 60 + 18) * 60 + t
    for (const face of ['Light', 'Gold', 'Silver', 'Carillon']) {
      for (const [hand, period] of [
        ['minute', 3600],
        ['hour', 43200],
      ]) {
        const angle = scene.getObjectByName(face + ' ' + hand).rotation.z
        const error = angle + (2 * Math.PI * seconds) / period
        assert.ok(Math.abs(Math.cos(error) - 1) < 1e-7, face + ' ' + hand)
      }
    }
  }
})

test('single-span Osaka roof covers the tracks and rises toward the North Gate', () => {
  const roof = scene.getObjectByName('Dome roof')
  assert.ok(roof)
  const size = new Box3().setFromObject(roof).getSize(new Vector3())
  assert.ok(Math.abs(size.x - 180) < 2 && Math.abs(size.z - 100) < 2)
  const height = (z) =>
    new Raycaster(new Vector3(0, 18, z), new Vector3(0, 1, 0)).intersectObject(roof)[0].point.y
  assert.ok(height(-40) > height(40) + 10)
})

test('station cladding and rails leave all bridge and plaza escalator entrances open', () => {
  for (const { from, to, dx, dz, w } of ramps.filter((r) => r.to.y >= 12)) {
    for (const { x, y, z } of [from, to]) {
      for (const off of [0, 0.73 * w, -0.73 * w]) {
        const ray = new Raycaster(
          new Vector3(x - dx + dz * off, y + 0.87, z - dz - dx * off),
          new Vector3(dx, 0, dz),
          0,
          2,
        )
        assert.equal(ray.intersectObjects(meshes, false).length, 0, 'blocked landing at ' + [x, y, z, off])
      }
    }
  }
})

test('arrival view keeps both LED screens and the light clock visible', () => {
  const eye = new Vector3(start.x, start.y + 1.57, start.z - 4.84)
  for (const [x, y, z] of [
    [0, 13.62, -79.55],
    [-12, 12.38, -80.776],
    [12, 12.38, -80.776],
  ]) {
    const aim = new Vector3(x, y, z).sub(eye)
    const d = aim.length()
    const hits = new Raycaster(eye, aim.normalize()).intersectObjects(meshes, false)
    assert.ok(Math.abs(hits[0].distance - d) < 0.32, 'obscured landmark at x = ' + x)
  }
})

test('both gate buildings face the tracks and shelter the malls', () => {
  for (const sign of [-1, 1]) {
    const ray = new Raycaster(new Vector3(41, 23, 0), new Vector3(0, 0, sign), 45, 60)
    assert.ok(ray.intersectObjects(meshes, false).length)
    const up = new Raycaster(new Vector3(41, 7.75, 88 * sign), new Vector3(0, 1, 0), 1, 6)
    assert.ok(up.intersectObjects(meshes, false).length)
  }
})

test('5F has a sightline into both gate galleries, with headroom along each incline', () => {
  for (const { from, dx, dz, length } of ramps.filter((r) => r.to.y === 18)) {
    const view = new Raycaster(new Vector3(from.x, 19.62, 0), new Vector3(0, 0, -dz), 41.9, 62)
    assert.equal(view.intersectObjects(meshes, false).length, 0, 'solid wall across gallery')
    for (let i = 0; i <= length; i += 2) {
      const p = new Vector3(from.x + dx * i, from.y + (6 * i) / length + 0.3, from.z + dz * i)
      const headroom = new Raycaster(p, new Vector3(0, 1, 0), 0, 2.35)
      assert.equal(headroom.intersectObjects(meshes, false).length, 0, 'low ceiling at z=' + p.z)
    }
  }
})
