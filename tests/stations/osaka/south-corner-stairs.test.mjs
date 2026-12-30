import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { Raycaster, Scene, Vector3 } from 'three'
import { rampPoint } from '../../../src/core/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { prayer } from '../../../src/stations/osaka/station/southGateLayout.ts'
import { steps59, steps60, steps63 } from '../../../src/stations/osaka/station/southCornerStairs.ts'

const courtFlights = [steps59, steps60, steps63]
const overlook = { x: -59.74, y: 6, z: 123.98 }
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('South Gate has three public stairs beside the prayer room and the southeast corner, clear at both ends', () => {
  assert.ok(steps59.dx < -0.99 && steps59.from.z > prayer.z + prayer.d)
  assert.ok(steps60.dx > 0 && steps60.dz < 0 && steps60.from.z < prayer.z)
  assert.ok(steps63.from.x > 0 && steps63.dx < 0 && steps63.dz < 0)
  for (const r of courtFlights) {
    assert.ok(w.ramps.includes(r) && !r.moving && r.from.y === 0 && r.to.y === 6)
    for (const u of [-0.54, 0, 0.54]) {
      for (const run of [-1.05, 0.03, r.length / 2, r.length - 0.03, r.length + 1.05]) {
        const p = rampPoint(r, run, u * r.w)
        if (run < 0) p.y = r.from.y
        if (run > r.length) p.y = r.to.y
        assert.ok(Math.abs(w.walkY(p.x, p.y, p.z, 0.32) - p.y) < 0.01, JSON.stringify(p))
        assert.equal(w.paid(p), false)
      }
    }
  }
  const door = w.places.find((p) => p.id === 'southPrayer')
  assert.equal(w.walkY(door.x, 0, door.z, 0.4), 0)
  assert.equal(w.walkY(prayer.x, 0, prayer.z + 0.5), undefined)
})

test('Both directions use the local public flight, and the west return rejoins the 2F through passage', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const r of courtFlights) {
    const foot = { ...rampPoint(r, -1.05), y: 0 }
    const top = { ...rampPoint(r, r.length + 1.05), y: 6 }
    for (const [a, b] of [[foot, top], [top, foot]]) {
      const path = guide(b)(a)
      assert.ok(path.some((p) => p.y > 1 && p.y < 5 && w.onRamp(r, p.x, p.z)), JSON.stringify([a, b]))
      assert.ok(path.every((p) => !w.paid(p)))
    }
  }
  const aisle = { x: -61.28, y: 6, z: 113.65 }
  for (const [a, b] of [[aisle, overlook], [overlook, aisle]]) {
    const path = guide(b)(a)
    assert.ok(path.length && path.every((p) => p.y === 6 && !w.paid(p)))
  }
})

test('All three fixed stairs have sloping glass on both outer edges, leaving the tread centre open', async () => {
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new Scene()
  const show = transport(scene)
  for (const r of courtFlights) {
    show(0, r.from)
    scene.updateMatrixWorld(true)
    const panes = []
    scene.traverseVisible((o) => {
      if (o.material?.userData.glazing) panes.push(o)
    })
    for (const t of [0.1, 0.49, 0.88]) {
      for (const side of [-1, 0, 1]) {
        const p = rampPoint(r, t * r.length, side * r.w)
        for (const sign of [-1, 1]) {
          const dir = new Vector3(r.dz * sign, 0, -r.dx * sign)
          const eye = new Vector3(p.x, p.y + 0.57, p.z).addScaledVector(dir, -0.13)
          const hits = new Raycaster(eye, dir, 0, 0.26).intersectObjects(panes, false)
          assert.equal(hits.length > 0, side !== 0, JSON.stringify(p))
        }
      }
    }
  }
})

test('The 2F west landing overlooks the actual pebble roof without opening the prayer room', async () => {
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const scene = new Scene()
  southGate(scene)(overlook)
  scene.updateMatrixWorld(true)
  assert.equal(w.walkY(overlook.x, 6, overlook.z, 0.32), 6)
  assert.equal(w.walkY(steps59.to.x - 0.1, 6, overlook.z, 0.32), undefined)
  const eye = new Vector3(overlook.x, 7.62, overlook.z)
  const dir = new Vector3(prayer.x, prayer.h - 0.24, prayer.z + prayer.d / 2).sub(eye)
  const ray = new Raycaster(eye, dir.clone().normalize(), 0, dir.length())
  const first = ray.intersectObject(scene).find((h) => !h.object.material.transparent)
  assert.ok(first?.object.material.map && Math.abs(first.point.y - (prayer.h - 0.129)) < 0.01)
  const edge = new Raycaster(new Vector3(overlook.x, 6.59, overlook.z), new Vector3(1, 0, 0), 0, 1)
  assert.ok(edge.intersectObject(scene).some((h) => h.object.material.userData.glazing))
})
