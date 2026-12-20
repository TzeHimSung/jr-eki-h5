import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, contains } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
import { trafficModel } from '../../../src/stations/osaka/city/traffic.ts'
import { streetPosts } from '../../../src/stations/osaka/city/streetPosts.ts'

test('the active three bays on the ENT side, unlike the former UMEGLE posts, retain their local refs', () => {
  const active = streetPosts(data, trafficModel(data).lanes).busStops
  const sites = active.filter((p) => p.name === 'ハービス大阪').sort((a, b) => a.x - b.x)
  assert.deepEqual(
    sites.map((p) => [p.id, p.ref, p.x, p.z]),
    [
      ['n14028749757', '1', -279.3, 160.1],
      ['n14028749758', '2', -259.6, 158],
      ['n14028749759', '3', -238.7, 155.4],
    ],
  )
  const published = data.walkways.filter((a) => a.type === 'bus_stop')
  assert.ok(published.some((a) => a.id === 'n9284646617'))
  assert.ok(
    !published.some((a) =>
      ['n1839329769', 'n4779167102', 'n4779167110', 'n11099142912', 'n11099142913'].includes(a.id),
    ),
  )
})
const at = (x, z) => {
  const [X, Z] = localPoint(-259.6, 158, 0.1165, x, z)
  return { x: X, y: 0, z: Z }
}
const floor = (x, z, c = 0.31) => {
  const p = at(x, z)
  return w.walkY(p.x, p.y, p.z, c)
}
const place = (id) => w.places.find((p) => p.id === id)
test('pedestrians follow the concourse behind the stops instead of the restricted service drive', () => {
  for (let i = -275; i < 314; i++) {
    for (const z of [0.914, 1.43, 2.144]) assert.equal(floor(i * 0.1, z), 0, JSON.stringify([i * 0.1, z]))
  }
  for (let i = -215; i < 231; i++) {
    for (const z of [-1.011, -2.357, -4.913])
      assert.equal(floor(i * 0.1, z, 0.09), undefined, 'bus-only lane at ' + [i * 0.1, z])
  }
  const bays = data.walkways.filter((p) => p.name === 'ハービス大阪')
  for (const p of bays) {
    assert.equal(w.walkY(p.x, 0, p.z), undefined)
    assert.equal(w.walkY(p.x, 0, p.z + 1.04), 0)
  }
})
test('the terminal is a recess in the real HERBIS podium, not a tunnel through the rest of the tower', () => {
  const tower = w.buildings.find((b) => b.id.startsWith('bldg_7db6a1f4'))
  assert.ok(tower.y >= 5 && tower.top > 150)
  assert.equal(floor(-7, 3.567), 0)
  assert.equal(floor(-7, 5.12), undefined)
  for (const x of [2.785, 3.314, 3.885])
    for (let i = 16; i < 104; i++) assert.equal(floor(x, i * 0.1), 0, 'lobby aisle ' + [x, i])
  for (const [u, v] of [
    [7.142, 4.61],
    [0.7, 4.62],
    [8.48, 8.575],
    [3, 11.637],
    [4.1, 12.447],
    [-3.447, 4.519],
  ])
    assert.equal(floor(u, v), undefined, 'solid ' + [u, v])
})
test('both JR approaches and the westward walk use the public network and reach the concourse, waiting seats and stand 1', async (t) => {
  const guide = await makeGuide(w, async (file) => gunzipSync(readFileSync('public/stations/osaka/' + file)))
  t.after(guide.dispose)
  for (const id of ['herbisEnt', 'herbisBus', 'herbisLobby']) {
    const p = place(id)
    assert.ok(p && p.y === 0 && w.walkY(p.x, p.y, p.z, 0.37) === 0, id)
    for (const start of ['garden', 'sakurabashiGate', 'westGate', 'herbisOsaka']) {
      for (const [a, b] of [
        [place(start), p],
        [p, place(start)],
      ]) {
        const route = guide(b)(a)
        assert.ok(route.length && !route.some(w.paid), a.id + ' to ' + b.id)
        for (const q of route.filter((q) => q.y === 0)) {
          const [u, v] = localPoint(0, 0, -0.1165, q.x + 259.6, q.z - 158)
          assert.ok(Math.abs(u) > 21.4 || v > -0.61 || v < -8, 'no shortcuts via the bus lane')
        }
      }
    }
  }
})

test('the recessed wall returns meet the surveyed vertices without short slivers', () => {
  const outline = w.buildings.find((b) => b.id === 'herbis-street').ring
  for (const [i, [x, z]] of outline.entries()) {
    const [X, Z] = outline[(i + 1) % outline.length]
    assert.ok(Math.hypot(X - x, Z - z) > 0.018, 'sub-centimetre edge at ' + [x, z])
  }
})
