import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { atDestination } from '../../../src/core/map.ts'
import * as map from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { inArrival, localPoint } from '../../../src/core/world.ts'
import { menyaOsakaCutSpec } from '../../../src/stations/osaka/station/midoSouthDetailsLayout.ts'
import { crostPharmacy, crostTenants } from '../../../src/stations/osaka/districts/underground/crostLayout.ts'
import { umestTenants } from '../../../src/stations/osaka/station/westGateLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const read = async (name) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url)))
const pin = (id) => {
  const p = w.places.find((a) => a.id === id)
  assert.ok(p, 'missing independent destination: ' + id)
  return p
}

test('Midosuji Menya: arrival is inside the standing room, never in the hall or behind the counter', () => {
  const p = pin('menyaOsaka')
  const site = menyaOsakaCutSpec.center
  for (const [v, expected] of [[2.4, false], [0.62, false], [-1.6, true], [-2.2, true], [-4.05, false]]) {
    const [x, z] = localPoint(site.x, site.z, site.yaw, 0, v)
    const q = { x, y: 0, z }
    assert.equal(w.walkY(x, 0, z) === 0, v !== -4.05)
    assert.equal(atDestination(w, q, p), expected, 'local v=' + v)
    if (expected) assert.equal(w.zone(q), p)
  }
  assert.ok(p.x < site.x && w.paid(p))
})

test('CROST 11 has a walk-through customer aisle and UMEST 103 stops at the counter', async (t) => {
  const drug = crostTenants.find((s) => s.num === 11)
  const akafuku = umestTenants.find((s) => s.code === '103')
  const shop = pin(drug.id)
  const counter = pin('umest103')
  assert.match(shop.name['zh-CN'], /松本清/)
  assert.match(shop.jp, /マツモトキヨシ/)
  assert.match(counter.jp, /赤福/)
  assert.ok(shop.z > drug.z0 && shop.z < drug.z1 - 1)
  assert.ok(counter.x < akafuku.x0 && counter.z > akafuku.z0 && counter.z < akafuku.z1)
  for (const p of [shop, counter]) {
    assert.equal(w.paid(p), false)
    assert.equal(w.zone(p), p)
    assert.equal(atDestination(w, p, p), true)
    assert.equal(atDestination(w, { ...p, y: p.y + 6 }, p), false)
  }
  for (let z = drug.z1 + 1; z > shop.z; z -= 0.1)
    assert.equal(w.walkY(shop.x, shop.y, z, 0.35), shop.y, 'shop doorway z=' + z)
  assert.equal(atDestination(w, { ...shop, z: drug.z1 + 0.3 }, shop), false)
  const { stands, room, checkout } = crostPharmacy
  for (const fixture of [...stands, checkout]) {
    const q = { x: room.site.x + fixture.x, y: shop.y, z: room.site.z + fixture.z }
    assert.equal(w.walkY(q.x, q.y, q.z), undefined)
    assert.equal(inArrival(q, shop.arrival), false)
    assert.notEqual(w.zone(q), shop)
    assert.equal(atDestination(w, q, shop), false)
  }
  assert.equal(w.walkY(akafuku.x0 + 1, 0, counter.z), undefined)
  assert.equal(atDestination(w, { ...counter, x: akafuku.x0 + 1 }, counter), false)
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [a, b] of [[w.start, shop], [shop, counter], [counter, shop], [shop, w.start]]) {
    const path = guide(b)(a)
    assert.ok(path.length > 1, a.id + ' -> ' + b.id)
    assert.ok(path.every((q) => !w.paid(q)), 'no paid shortcut')
    if (b !== w.start) assert.ok(atDestination(w, path.at(-1), b))
  }
})

test('An overview pin cannot be reached across a storefront, a locker back or a washroom wall', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [id, x, z] of [
    ['umestUnderViaduct', -172.65, 11.7],
    ['westSkyCorridor', -69.5, -54.18],
    ['midoLockers', 131.23, -54.513],
  ]) {
    const p = pin(id)
    const wrongSide = { x, y: p.y, z }
    assert.equal(w.walkY(x, p.y, z), p.y, id)
    assert.ok(Math.hypot(x - p.x, z - p.z) < 2.7, id)
    assert.equal(atDestination(w, wrongSide, p), false, id)
    const route = guide(p)(wrongSide)
    assert.ok(route.length > 1 && route.every(q => !w.paid(q)), id)
    assert.ok(atDestination(w, route.at(-1), p), id)
    assert.ok(map.floorMarkers([p], 1, true).includes(p), id)
  }
})

test('search ranks a store before an arcade mentioning it; selected targets survive map decluttering', () => {
  const arcade = pin('crostEast')
  const store = { ...arcade, id: 'unit', x: arcade.x + 2, jp: 'Anker Store', arrival: [] }
  const farther = { ...store, x: arcade.x + 12 }
  const pins = [arcade, store, farther]
  assert.ok(map.searchRank(store, 'anker') < map.searchRank(arcade, 'anker'))
  assert.deepEqual(map.floorMarkers(pins, 2, false), [arcade])
  assert.deepEqual(map.floorMarkers(pins, 6, false), [arcade, farther])
  assert.ok(map.floorMarkers(pins, 1, true, undefined, store).includes(store))
  assert.ok(map.floorMarkers(pins, 2, false, store).includes(store))
  assert.ok(map.floorMarkers(pins, 2, false, undefined, undefined, new Set([store])).includes(store))
})

test('a district name selects the district rather than one of its tenants or Crosta luggage storage', () => {
  for (const [term, id] of [['umest','umest'], ['crost','crost'], ['matsumotokiyoshi','crost11Matsukiyo']]) {
    assert.equal(map.searchRank(pin(id), term), 0, term)
    assert.equal(w.places.find(p => map.searchRank(p, term) === 0)?.id, id)
  }
})

test('only the nearest floor is presented when two secondary destinations coincide on the atlas', () => {
  const below = { ...pin('umest'), y: 0 }
  const above = { ...below, id: 'high', y: 76 }
  assert.deepEqual(map.otherFloorMarkers([above, below], 6, 8), [below])
})
