import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { contains } from '../../../src/core/world.ts'
import * as eastMap from '../../../src/stations/osaka/districts/east/eastLayout.ts'

const pin = (id) => w.places.find((a) => a.id === id)
test('Hankyu departure rows remain fixed until the listed train departs', () => {
  for (const line of [0, 1, 2]) {
    const a = eastMap.departures(line, 0)
    assert.ok(a[0].time >= 120)
    assert.deepEqual(eastMap.departures(line, 60), a)
    assert.deepEqual(eastMap.departures(line, a[0].time).slice(0, 2), a.slice(1))
  }
})
test('The diagonal link, BIGMAN and both Sanbangai wings connect to the public side of the three Hankyu gates', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const expected = {
    hankyuStation: 6,
    bigman: 0,
    sanbangaiSouth: 0,
    sanbangaiNorth: 0,
    hankyuThird: 12,
    chayamachiGate: 6,
    nuChayamachi: 0,
    hankyuStore: 0,
  }
  for (const [id, y] of Object.entries(expected)) {
    const p = pin(id)
    assert.ok(p, id)
    assert.equal(p.y, y, id)
    assert.equal(w.walkY(p.x, p.y, p.z), y, id)
    assert.ok(!w.paid(p))
    const route = guide(p)(w.start)
    assert.ok(route.length && !route.some(w.paid), 'public access to ' + id)
  }
  assert.ok(pin('bigman').z < -75 && pin('bigman').x > 315)
  assert.ok(pin('chayamachiGate').z < -175 && pin('nuChayamachi').x > 465)
  assert.ok(pin('hankyuStore').z > 53)
  assert.ok(
    !w.areas.some((a) => a.y === 6 && contains(a, 220, -82)),
    'no old straight crossing over Route 176',
  )
})
test('The pedestrian bridge follows OSM on both sides of Route 176 and has working ground exits', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const [x, y, z] of [
    [159.5, 6, -80.3],
    [239, 6, -53.3],
    [256.1, 6, -43],
    [266.2, 0, -37.6],
    [394.3, 0, -43],
    [400.1, 0, -59.1],
    [403.8, -6, -45.8],
  ]) {
    assert.ok(guide({ x, y, z })(w.start).length, 'disconnected ' + [x, y, z])
  }
  assert.ok(w.ramps.some((a) => a.to.y === 6 && Math.hypot(a.to.x - 255.7, a.to.z + 42) < 0.35))
})

test('The angled Hankyu return leaves the eastern JR approach outside the 2F concourse', async () => {
  const { trackAt } = await import('../../../src/stations/osaka/rail/rail.ts')
  for (const t of w.tracks.filter((t) => t.number >= 9 && t.number <= 11)) {
    for (let u = 310; u < 411; u += 0.48)
      for (const s of [-1.515, 0, 1.515]) {
        const { x, z } = trackAt(t, u, s)
        assert.notEqual(w.walkY(x, 6, z), 6, JSON.stringify([t.number, x, z]))
      }
  }
})
