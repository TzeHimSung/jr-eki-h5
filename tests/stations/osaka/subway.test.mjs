import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import * as world from '../../../src/stations/osaka/world.ts'
const pin = (id) => world.places.find((p) => p.id === id)
test('Public B1 reaches the actual Izumi Plaza, Whity, Diamor, food hall and the six public interiors', async (t) => {
  const guide = await makeGuide(world, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const [id, y] of Object.entries({
    izumi: -6,
    nomoka: -6,
    whity: -6,
    diamor: -6,
    hanshinStation: -6,
    hanshinStore: -6,
    nishi: -6,
    higashi: -6,
    metroUmeda: -6,
    kitashinchi: -6,
    appleUmeda: 6,
    muji: 6,
    teaCafe: 6,
    kinokuniya: 0,
    theCorner: 0,
    snackPark: -6,
  })) {
    const p = pin(id)
    assert.ok(p, id)
    assert.equal(p.y, y)
    assert.equal(world.walkY(p.x, y, p.z), y, id)
    const path = guide(p)(world.start)
    assert.ok(path.length && !path.some(world.paid), id + ' from entry')
  }
  assert.ok(pin('whity').z > 160 && pin('hanshinStore').z > 185)
  assert.ok(pin('izumi').x > 435 && pin('izumi').z > 303)
  for (const id of ['diamor', 'kitashinchi', 'nishi', 'garden', 'higashi', 'metroUmeda', 'snackPark']) {
    const path = guide(pin(id))(pin('izumi'))
    assert.ok(path.length && path.every((p) => p.y === -6), id + ' has a continuous underground transfer')
  }
})
test('Physical entrances correspond to the Whity M and Kitashinchi D/E stairs, not surface teleports', () => {
  for (const [x, z] of [
    [458.8, 337.7],
    [473.6, 310.3],
    [-44.7, 340.6],
    [12.6, 357.9],
  ]) {
    assert.ok(
      world.ramps.some((r) => r.from.y === -6 && r.to.y === 0 && Math.hypot(x - r.to.x, z - r.to.z) < 1.1),
      [x, z].join(),
    )
  }
  assert.equal(world.walkY(449, -6, 319), undefined)
  assert.equal(world.walkY(-4, -6, 250), undefined)
})
test('Market Street has an unbroken public center line between the retail runs', () => {
  for (let x = 8; x < 144; x += 0.25)
    assert.equal(world.walkY(x, -6, 250 + (x + 4) * 0.0125), -6, x + ' on Market Street')
  assert.equal(world.walkY(172, -6, -7), undefined, 'M16 platform side')
})
