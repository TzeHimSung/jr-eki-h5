import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { rampPoint, beltCenter, contains, localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { eastCourt, portals } from '../../../src/stations/osaka/station/eastCourtLayout.ts'
import { eastCurb } from '../../../src/stations/osaka/station/midoStreetLayout.ts'
import osm from '../../../public/stations/osaka/street.json' with { type: 'json' }

function clear(p, r = 0.356) {
  assert.ok(Math.abs(w.walkY(p.x, p.y, p.z, r) - p.y) < 0.0001, JSON.stringify(p))
  assert.ok(!w.paid(p))
}
const at = (s, u, v) => localPoint(s.x, s.z, s.yaw, u, v)
const pin = (id) => w.places.find((p) => p.id === id)
const north = () => import('../../../src/stations/osaka/station/midoNorthLayout.ts')
test('The entire covered arcade reaches the northern turn, without a floor-to-roof LOD1 obstacle', () => {
  for (const id of ['lod1_174:-59', 'lod1_161:-51']) assert.ok(!w.buildings.some((b) => b.id === id), id)
  for (let j = 0; j <= 502; j++)
    for (const dir of [-1, 0, 1]) {
      const z = 38.5 - j * 0.2
      clear({ x: eastCurb(z) + dir * 0.54, z, y: 0 })
    }
  for (let j = 0; j <= 96; j++) {
    const t = j / 96
    clear({ x: 179.7 + t * 2.9, z: -61.9 - t * 13.9, y: 0 })
    clear({ x: 142.8 + t * 0.9, z: -46.3 - t * 34.9, y: 0 })
  }
})

test('The double doorway, corner return and bookshop register the north approach rather than the old painted book wall', async () => {
  const [books] = eastCourt
  const shop = osm.shops.find((p) => p.id === 'n8987123751')
  const counter = osm.shops.find((p) => p.id === 'n14144667536')
  const door = osm.walkways.find((p) => p.id === 'n5178004149')
  const near = (q, xy) => Math.hypot(q.x - xy[0], q.z - xy[1])
  assert.ok(near(shop, [books.x, books.z]) < 2.87 && Math.sin(books.yaw) < -0.995)
  const gate = portals[0]
  assert.ok(near(door, at(gate, gate.width / 4, 0)) < 0.17)
  clear({ ...door, y: 0 })
  const { upperRoof, returnFront } = await north()
  assert.ok(upperRoof.height >= 8.09 && upperRoof.points.length >= 9)
  assert.ok(contains(returnFront, counter.x, counter.z))
  assert.ok(w.fixtures.includes(returnFront))
  assert.equal(w.walkY(counter.x, 0, counter.z, 0.15), undefined)
  // The OSM marker sits on the recessed entrance, not a solid window.
  clear({x:shop.x+0.4,y:0,z:shop.z})
  assert.equal(w.walkY(shop.x+0.4,0,shop.z-1.5,0.25),undefined)
  const p = pin('midoNorthExit')
  assert.ok(p?.jp.includes('御堂筋北口') && near(p, [door.x, door.z]) < 4.05)
  clear(p)
})

test('The Carillon stairs have a centre flight between the measured up/down belts', async () => {
  const { northFlight } = await north()
  assert.ok(w.ramps.includes(northFlight) && northFlight.moving && !northFlight.paired)
  const step = (id) => osm.walkways.find((a) => a.id === 'w' + id)
  for (const [dir, id] of [
    [1, 553431474],
    [-1, 557024424],
  ]) {
    const path = step(id)
    assert.equal(path.conveying, dir === 1 ? 'forward' : 'backward')
    for (const [i, v] of [0, northFlight.length].entries()) {
      const q = rampPoint(northFlight, v, beltCenter(northFlight, dir))
      assert.ok(Math.hypot(q.x - path.points[i][0], q.z - path.points[i][1]) < 0.094, JSON.stringify(q))
    }
  }
  for (const id of [330561954, 1313244364]) {
    const stepLine = step(id)
    for (let i = 0; i < 2; i++) {
      const p = i ? northFlight.to : northFlight.from
      assert.ok(
        Math.hypot(p.x - stepLine.points[i][0], p.z - stepLine.points[i][1]) < northFlight.w * 0.5 - 0.431,
      )
    }
  }
  for (const u of [-0.75, 0, 0.75]) {
    for (let i = -8; i <= 84; i++) {
      const d = (i / 76) * northFlight.length
      const a = rampPoint(northFlight, d, u * northFlight.w)
      a.y = Math.max(0, Math.min(a.y, 6))
      clear(a)
    }
  }
})

test('From the northern walk and railway entrance there is no detour back out to the street or through the gates', async (t) => {
  const start = { x: eastCurb(-35), z: -35, y: 0 }
  const end = { x: 180.89, z: -67.52, y: 0 }
  const guide = await makeGuide(w, async (u) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + u, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const [a, b] of [
    [start, end],
    [end, start],
  ]) {
    const path = guide(b)(a)
    assert.ok(
      path.length && path.every((q) => q.x >= 172 && q.x < 183.6 && q.y === 0 && !w.paid(q)),
      path.length,
    )
  }
  const main = pin('midoNorthExit')
  for (const other of [
    'midoSouthExit',
    'midosujiGate',
    'midoBus',
    'deliMido',
    'carillonPlaza',
    'teaCafe',
    'hankyuStation',
  ]) {
    const station = pin(other)
    for (const [a, b] of [
      [main, station],
      [station, main],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && path.every((q) => !w.paid(q)), other)
    }
  }
})

test('A shop and equipment room support the old cantilevers without sinking the upper silhouette', async () => {
  const { episodeCorner, bookReturn, upperRoof } = await north()
  const outline = bookReturn
  for (const ray of [
    [163.83, -60.53],
    [162.3, -50.76],
    [175.73, -55.42],
  ]) {
    assert.equal(w.walkY(ray[0], 0, ray[1], 0.18), undefined)
  }
  assert.equal(upperRoof.points.length, 10)
  assert.equal(outline.length, 6)
  assert.equal(episodeCorner.length, 4)
})

test('JR stair 79 follows the street entrance under the north bridge to the public side of M16', async (t) => {
  const { northMetro } = await north()
  const entrance = osm.walkways.find((p) => p.id === 'n3512355893')
  assert.ok(northMetro && !northMetro.moving && northMetro.from.y === -6 && northMetro.to.y === 0)
  assert.ok(Math.hypot(northMetro.to.x - entrance.x, northMetro.to.z - entrance.z) < 0.13)
  assert.ok(northMetro.from.x > 168 && Math.abs(northMetro.from.z + 80.96) < 0.3)
  for (const d of [-0.69, 0, 0.69]) {
    for (let i = 0; i < 33; i++) clear(rampPoint(northMetro, (northMetro.length * i) / 32, d * northMetro.w))
    clear({ ...rampPoint(northMetro, -1.33, d * northMetro.w), y: -6 })
    clear({ ...rampPoint(northMetro, northMetro.length + 1.16, d * northMetro.w), y: 0 })
  }
  const guide = await makeGuide(w, async (u) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + u, import.meta.url))),
  )
  t.after(guide.dispose)
  const m = pin('metroNorth'),
    street = { ...rampPoint(northMetro, northMetro.length + 1.18), y: 0 }
  for (const [a, b] of [
    [m, street],
    [street, m],
  ]) {
    const pts = guide(b)(a)
    assert.ok(pts.length && pts.every((q) => !w.paid(q)))
    assert.ok(pts.some((q) => Math.abs(q.y + 3) < 0.32 && Math.abs(q.x - 164.6) < 0.82))
  }
})

test('North gate services use surveyed public sites and leave clearance for a visitor and through lane', async () => {
  const { northLockers, northDrinks, northMaps, postBox, busD } = await north()
  assert.equal(northLockers?.length, 7)
  assert.deepEqual(
    northLockers.map((s) => s.ref),
    ['B-1', 'B-2', 'B-3', 'B-4', 'B-5', 'B-6', 'B-7'],
  )
  for (const [i, s] of northLockers.entries()) {
    assert.ok(Math.abs(s.x - [128, 128.9, 129.9, 131.2, 132.4, 133.6, 135.2][i]) < 0.135)
    assert.ok(Math.abs(s.z - (i === 6 ? -52.4 : -53.8)) < 0.125)
  }
  for (const q of [...northLockers, ...northDrinks, ...northMaps, postBox, busD]) {
    assert.equal(w.walkY(q.x, q.y, q.z, 0.1), undefined, JSON.stringify(q))
    const [x, z] = at(q, 0, q.depth * 0.5 + 0.791)
    clear({ x, y: q.y, z })
  }
  assert.equal(busD.ref, 'D')
  assert.equal(northMaps.filter((p) => p.y === 6).length, 2)
  assert.ok(Math.hypot(postBox.x - 161, postBox.z + 84.3) < 0.27)
  for (const node of osm.walkways.filter((v) => ['n14144667513', 'n14144667537'].includes(v.id)))
    assert.ok(northDrinks.some((p) => Math.hypot(p.x - node.x, p.z - node.z) < 0.15))
})

test('The arcade opens inside both gate leaves and the bookshop side window has a collision footprint', () => {
  const portal = portals[0]
  for (const s of [-1, 1])
    for (let i = 0; i < 48; i++) {
      const [x, z] = at(portal, (s * portal.width) / 4, -i * 0.154)
      clear({ x, y: 0, z })
    }
  for (let x = 164.062; x < 171.301; x += 0.164) {
    assert.equal(w.walkY(x, 0, -57.439, 0.08), undefined, 'display at ' + x)
    // The book return turns 90 degrees at the eastern jamb.
    if (x < 171.14) clear({ x, y: 0, z: -56.771 })
  }
})
