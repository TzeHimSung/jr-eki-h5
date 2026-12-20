import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { contains } from '../../../src/core/world.ts'

const pin = (id) => w.places.find((p) => p.id === id)
test('KITTE, the west subterranean avenue and Ekimae passages open on the public side', async (t) => {
  const guide = await makeGuide(w, async (file) => gunzipSync(readFileSync('public/stations/osaka/' + file)))
  t.after(guide.dispose)
  for (const [id, y] of Object.entries({
    kitte: 0,
    kitteJapan: 6,
    postOffice: 0,
    inogate: 6,
    herbisEnt: 0,
    herbisOsaka: 0,
    hiltonWest: -6,
    hiltonEast: -6,
    garden: -6,
    nishi: -6,
    kitashinchi: -6,
    marubiru: 0,
    ekimae1: -6,
    ekimae2: -6,
    ekimae3: -6,
    ekimae4: -6,
  })) {
    const p = pin(id)
    assert.ok(p, id)
    assert.equal(p.y, y, id)
    assert.equal(w.walkY(p.x, p.y, p.z), p.y, id)
    for (const [a, b] of [
      [pin('westGate'), p],
      [p, pin('garden')],
    ]) {
      if (a === b) continue
      const route = guide(b)(a)
      assert.ok(route.length && !route.some(w.paid), a.id + ' to ' + b.id)
    }
  }
  assert.ok(pin('kitte').x < -205)
  assert.ok(pin('garden').z > 132)
  assert.ok(pin('nishi').x < -147)
  assert.ok(pin('herbisOsaka').x < -450)
})
test('The Marubiru worksite is closed and the old hotel is not part of the skyline', () => {
  assert.equal(w.walkY(-68, 0, 278), undefined)
  assert.ok(!w.buildings.some((a) => a.top > 90 && contains(a, -64, 281)))
})
test('The post office facade and 1F atrium stay free of overlapping slabs', () => {
  assert.equal(w.walkY(-216, 0, 65), 0)
  for (const y of [6, 12]) assert.equal(w.walkY(-216, y, 65), undefined)
  assert.equal(w.walkY(-216, 0, 84), undefined)
})
