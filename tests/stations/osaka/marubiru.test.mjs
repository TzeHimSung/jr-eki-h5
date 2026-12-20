import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, rampPoint, inRing } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { streetPosts } from '../../../src/stations/osaka/city/streetPosts.ts'
import { trafficModel } from '../../../src/stations/osaka/city/traffic.ts'
import { marubiruFence } from '../../../src/stations/osaka/districts/west/westLayout.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }

const site = data.walkways.find((p) => p.id === 'n9284646617')
const yaw = Math.atan2(34.2, 22.3)
const at = (u, v) => localPoint(site.x, site.z, yaw, u, v)
const ground = ([x, z], c = 0.3) => w.walkY(x, 0, z, c)
const place = (id) => w.places.find((p) => p.id === id)
const d31 = data.walkways.find((q) => q.id === 'w623086752')
const flight = w.ramps.find((r) => r.to.x === d31.points[0][0] && r.to.z === d31.points[0][1])

test('the street stair west of the Diamor rotunda follows w623086752, not the D-41 exit to the south', () => {
  assert.ok(flight && !flight.moving)
  const r = flight
  assert.deepEqual(
    [
      [r.to.x, r.to.z],
      [r.from.x, r.from.z],
    ],
    d31.points,
  )
  assert.deepEqual([r.from.y, r.to.y], [-6, 0])
  for (const q of [-0.78, 0, 0.78])
    for (let i = 0; i <= 100; i++) {
      const a = rampPoint(r, (r.length * i) / 100, q)
      assert.ok(Math.abs(w.walkY(a.x, a.y, a.z) - a.y) < 0.01, JSON.stringify(a))
    }
  assert.ok(place('diamor31').jp.includes('D-31'))
  for (const z of [256.47, 256.87, 257.27]) {
    for (let x = -60; x < -36; x += 0.1)
      assert.equal(ground([x, z]), 0, 'through footway behind the well ' + [x, z])
  }
})

test('the open pavement has no auto-generated glass partition through the north work wall', () => {
  const lines = []
  for (const area of w.areas) {
    if (
      area.y !== 0 ||
      area.z0 > 258.9 ||
      area.z1 < 258.1 ||
      area.x0 > -44 ||
      area.x1 < -59 ||
      !w.enclosure(area)
    )
      continue
    w.boundary(area, (x, z, X, Z) => {
      if (
        Math.abs(z - 258.37) < 0.51 &&
        Math.abs(Z - z) < 0.6 &&
        Math.min(x, X) < -44 &&
        Math.max(x, X) > -59
      )
        lines.push([x, z, X, Z])
    })
  }
  assert.deepEqual(lines, [])
})

test('the Itami stop has its own pole on the kerb, not a generic sign on the through tactile line', () => {
  const posts = streetPosts(data, trafficModel(data).lanes).busStops.filter((p) => p.id === site.id)
  assert.equal(posts.length, 1)
  assert.equal(posts[0].ref, 'U3')
  const { x, z } = posts[0]
  const [a, b] = localPoint(0, 0, -yaw, x - site.x, z - site.z)
  assert.ok(a < -8 && a > -12 && b < -3 && b > -3.7)
  assert.equal(w.walkY(x, 0, z), undefined)
  assert.ok(place('marubiruBus').jp.includes('伊丹'))
  for (let u = -28; u < 9; u += 0.1) {
    for (const v of [-0.45, -0.822, -1.32]) assert.equal(ground(at(u, v), 0.425), 0, 'pavement ' + [u, v])
    // South of the stop the lay-by tapers back to the two through lanes.
    const taper = Math.max(0, -15.412 - u) * 0.1667
    for (const v of [-4.32 - taper, -5.72 - taper, -7.8, -9.2])
      assert.equal(
        ground(at(u, v), 0.06),
        undefined,
        'no walking under the bus or through the street ' + [u, v],
      )
  }
  for (const v of [-3.11, -2.31, -1.81]) assert.equal(ground(at(-11.55, v)), 0)
})

test('the two zebra crossings to and from Hilton lead to uninterrupted pavements', () => {
  for (const id of ['w549515443', 'w549515449']) {
    const [[x, z], [X, Z]] = data.crosswalks.find((a) => a.id === id).points
    for (let i = -12; i <= 112; i++) {
      const u = x + ((X - x) * i) / 100,
        v = z + ((Z - z) * i) / 100
      assert.equal(ground([u, v], 0.45), 0, 'crossing ' + [id, u, v])
      if (i > 35 && i < 65) assert.equal(w.surfaceAt(u, 0, v)?.style, 'cross')
    }
  }
})

test('guidance follows D-31 from the rotunda and cannot cut through the construction site or the coach', async (t) => {
  const guide = await makeGuide(w, async (file) => gunzipSync(readFileSync('public/stations/osaka/' + file)))
  t.after(guide.dispose)
  const toBus = guide(place('marubiruBus'))(flight.to)
  const length = toBus
    .slice(1)
    .reduce((total, { x, z }, i) => total + Math.hypot(x - toBus[i].x, z - toBus[i].z), 0)
  assert.ok(length > 54 && length < 66, 'operator gives approximately 60 m from D-31: ' + length)
  for (const id of ['marubiruBus', 'diamor31']) {
    const end = place(id)
    assert.ok(end && w.walkY(end.x, 0, end.z, 0.494) === 0, id)
    for (const from of ['diamor', 'ekimae1', 'hiltonEast', 'sakurabashiGate', 'marubiru']) {
      const start = place(from)
      for (const [a, b] of [
        [start, end],
        [end, start],
      ]) {
        const route = guide(b)(a)
        const name = a.id + ' to ' + b.id
        assert.ok(route.length && !route.some(w.paid), name)
        if (from === 'diamor')
          assert.ok(
            route.some((q) => Math.hypot(q.x + 51.2, q.z - 254.4) < 1.7 && Math.abs(q.y) < 0.52),
            name + ' via D-31',
          )
        for (const q of route.filter((q) => q.y === 0)) {
          assert.ok(!inRing(marubiruFence, q.x, q.z), name)
          const [u, v] = localPoint(0, 0, -yaw, q.x - site.x, q.z - site.z)
          assert.ok(u < -13.1 || u > 9 || v > -4.02 || v < -10.7, name)
        }
      }
    }
  }
})
