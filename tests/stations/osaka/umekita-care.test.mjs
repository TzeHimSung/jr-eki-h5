import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { atDestination, routeSummary, searchRank } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { inArrival, localPoint } from '../../../src/core/world.ts'
import { umekitaFrame as site } from '../../../src/stations/osaka/station/jrGateLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const ids = [
  'umekitaSensorRestrooms', 'umekitaWomenRestroom', 'umekitaMenRestroom',
  'umekitaAccessibleRestroom1', 'umekitaAccessibleRestroom2',
]
const point = (u, v) => {
  const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
  return { x, y: -6, z }
}
const pin = (id) => {
  const p = w.places.find((q) => q.id === id)
  assert.ok(p?.arrival?.length, 'missing independent arrival: ' + id)
  return p
}

test('Umekita 97: the lobby, two wash areas and both sliding doors have distinct trilingual destinations', () => {
  const places = ids.map(pin)
  for (const p of places) {
    assert.ok(w.paid(p))
    assert.equal(w.zone(p), p)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.38), -6)
    assert.equal(atDestination(w, { ...p, y: -12 }, p), false)
    for (const name of [p.name['zh-CN'], p.jp, p.name.en]) {
      const term = name.normalize('NFKC').toLowerCase()
      assert.deepEqual(w.places.filter((q) => searchRank(q, term) === 0).map((q) => q.id), [p.id])
      assert.doesNotMatch(name, /哺乳|授乳|ベビーケア|nursing/i)
    }
  }
  for (const [u, v, i] of [
    [-38, -12.5, -1], [-40.8, -12.5, 0], [-44.95, -15.1, 0],
    [-51, -14.3, 1], [-51, -18, 2], [-41.75, -14, 3], [-44.95, -16.07, 4],
  ]) {
    const q = point(u, v)
    assert.deepEqual(places.filter((p) => atDestination(w, q, p)).map((p) => p.id),
      i < 0 ? [] : [ids[i]], 'wrong arrival at ' + [u, v])
    if (i >= 0) assert.equal(w.zone(q), places[i])
  }
})

const walks = [
  [[-38, -12.5], [-43.9, -12.5], [-43.9, -10.35], [-50, -10.35], [-50, -14.3], [-54, -14.3], [-54, -10]],
  [[-38, -12.5], [-42, -12.5], [-42, -13.6], [-47.4, -13.6], [-47.4, -19.8], [-54, -19.8], [-54, -21.9]],
  [[-41.75, -12.5], [-41.75, -14]], [[-44.95, -13.6], [-44.95, -16.07]],
]
test('Umekita 97: both turns admit a walking capsule but cubicles, screens and the other three sides are solid', () => {
  for (const path of walks) {
    for (let i = 1; i < path.length; i++) {
      const [u, v] = path[i - 1], [U, V] = path[i]
      const steps = Math.ceil(Math.hypot(U - u, V - v) * 10)
      for (let j = 0; j <= steps; j++) {
        const p = point(u + (U - u) * j / steps, v + (V - v) * j / steps)
        assert.equal(w.walkY(p.x, p.y, p.z, 0.38), -6, JSON.stringify(p))
        assert.ok(w.paid(p))
      }
    }
  }
  for (const [u, v] of [
    [-39.7, -9.85], [-45, -12.1], [-46.3, -12.75], [-48.5, -13.95], [-51, -16.25],
    [-41.75, -15], [-44.95, -17.25], [-55.6, -12], [-55.6, -19],
    [-51, -15.9], [-51, -16.7], [-51, -23.15], [-50, -23.51], [-50, -9.3],
  ]) {
    const q = point(u, v)
    assert.equal(w.walkY(q.x, q.y, q.z, 0.05), undefined, 'walked through ' + [u, v])
    assert.ok(ids.every((id) => !inArrival(q, pin(id).arrival)), 'arrival in solid ' + [u, v])
  }
})

test('Umekita 97: guide enters from the atrium and returns to the paid hall through the same mouth', async (t) => {
  const guide = await makeGuide(w, async (name) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url))))
  t.after(guide.dispose)
  const hall = w.places.find((p) => p.id === 'jrWestLaboWall')
  const throughPortal = ({ x, y, z }) => {
    const [u, v] = localPoint(0, 0, -site.yaw, x - site.x, z - site.z)
    return y === -6 && Math.abs(u + 39.54) < 0.4 && v > -14.68 && v < -10.32
  }
  for (const id of ids) {
    const dest = pin(id)
    const enter = guide(dest)(w.start), leave = guide(hall)(dest)
    assert.ok(enter.length > 1 && leave.length > 1, id)
    assert.equal(routeSummary(w, enter).gateCrossings, 1, id)
    assert.ok(atDestination(w, enter.at(-1), dest), id)
    assert.ok(enter.some(throughPortal) && leave.some(throughPortal), 'missed east doorway: ' + id)
    assert.ok(leave.every((p) => p.y === -6 && w.paid(p)), id)
  }
})

test('Umekita 97: the lit portal, accessible doors and nine recessed basins match the walking lines', async () => {
  const ctx = new Proxy({ measureText: (s) => ({ width: s.length * 10 }) }, { get: (o, k) => o[k] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
  const scene = new T.Scene()
  umekitaLaboArt(scene)(0, point(-38, -12.5))
  scene.updateMatrixWorld(true)
  const root = scene.getObjectByName('Umekita B1 JR WEST LABO and Amenities')
  function hit(u, h, v, du, dh, dv, far) {
    const origin = new T.Vector3(u, h, v).applyMatrix4(root.matrixWorld)
    const dir = new T.Vector3(du, dh, dv).transformDirection(root.matrixWorld)
    return new T.Raycaster(origin, dir, 0.01, far).intersectObject(root, true)[0]
  }
  assert.equal(hit(-38, 1.5, -9.85, -1, 0, 0, 2)?.object.material.name, 'Umekita sensor restroom ginkgo pillar')
  for (const [v, kind] of [[-11.06, 'women'], [-12.5, 'men'], [-13.94, 'accessible']])
    assert.equal(hit(-38, 2.86, v, -1, 0, 0, 2)?.object.material.name, 'Umekita restroom occupancy LCD ' + kind)
  for (const [u, v, kind] of [[-44.96, -12.085, 'women'], [-48.43, -13.94, 'men']])
    assert.equal(hit(-34.8, 1.6, -12.5, u + 34.8, 0, v + 12.5, 15)?.object.material.name,
      'Umekita ' + kind + ' screen', 'the staggered signs must both be visible from the hall')
  for (const path of walks) {
    for (let i = 1; i < path.length; i++) {
      const [u, v] = path[i - 1], [U, V] = path[i]
      for (const h of [0.25, 1.55]) {
        assert.ok(!hit(u, h, v, U - u, 0, V - v, Math.hypot(U - u, V - v)), 'art blocks ' + path[i])
      }
    }
  }
  for (const [u, v] of [[-41.75, -14], [-44.95, -16.07]])
    assert.equal(hit(u, 1.5, v, 0, 0, -1, 0.74)?.object.material.name, 'Umekita accessible sliding door')
  for (const [start, end, count] of [[-23.42, -16.34, 5], [-16.16, -9.4, 6]]) {
    for (let i = 0; i < count; i++) {
      const v = start + (i + 0.5) * (end - start) / count
      assert.ok(hit(-54, 2.3, v, -1, 0, 0, 0.86)?.object.material.isMeshBasicMaterial,
        'missing cubicle indicator at ' + v)
    }
  }
  for (const [x, v, n] of [[-53, -15.825, 5], [-52.55, -16.675, 4]]) {
    for (let i = 0; i < n; i++) {
      const depth = (offset) => hit(x + i * 0.9 + offset, 1.5, v, 0, -1, 0, 1)?.distance
      assert.ok(depth(0.245) < 0.75 && depth(0.09) > depth(0.245) + 0.06, 'missing recessed basin ' + [i, v])
    }
  }
})
