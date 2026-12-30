import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import * as crossing from '../../../src/stations/osaka/station/jrCrossingLayout.ts'
import * as mezz from '../../../src/stations/osaka/station/jrMezzanine.ts'
import * as loop from '../../../src/stations/osaka/station/midoLandingLayout.ts'

const words = new Set()
const ctx = new Proxy({ fillText: (text) => words.add(text) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
function place(id) {
  const p = w.places.find((p) => p.id === id)
  assert.ok(p, id)
  assert.equal(w.walkY(p.x, p.y, p.z, 0.35), p.y, id)
  assert.equal(w.floorLabel(p), 'M2', id)
  assert.ok(w.paid(p), id)
  assert.ok(p.arrival?.length && atDestination(w, p, p), id)
  assert.equal(w.zone(p), p, id)
  for (const name of [...Object.values(p.name), p.jp])
    assert.equal(searchRank(p, name.normalize('NFKC').toLowerCase()), 0, name)
  assert.ok(!atDestination(w, { ...p, y: 0 }, p), id)
  return p
}
const pos = (s, u, v, y = 3) => {
  const [x, z] = localPoint(s.x, s.z, s.yaw, u, v)
  return { x, z, y }
}
function open(p) {
  assert.equal(w.walkY(p.x, p.y, p.z, 0.334), p.y, JSON.stringify(p))
  assert.ok(w.paid(p))
}
function closed(p) {
  assert.equal(w.walkY(p.x, p.y, p.z, 0.052), undefined, JSON.stringify(p))
}
const crossingIds = [
  'a1BakeryM2',
  'sakuraHeart',
  'sakuraHeartTill',
  'sakuraHeartExchange',
  'sakuraHeartCold',
  'shiotsuru',
  'shiotsuruBooth',
  'shiotsuruStools',
  'm2Onigiri',
  'm2Rapo',
  'm2Bagel',
  'm2BagelTill',
  'm2BagelCoffee',
]

test('The paid M2 merchants have distinct approaches and no early opening for bay 3', () => {
  const stops = crossingIds.map(place)
  for (const p of stops)
    for (const q of stops) if (p !== q) assert.ok(!atDestination(w, q, p), p.id + ' overlaps ' + q.id)
  assert.ok(!w.places.some((p) => p.jp.includes('せんちゃん')))
  for (const k of ['bakery', 'potato', 'rice']) {
    const s = crossing.crossingShops.find((s) => s.kind === k)
    closed({ x: (s.x0 + s.x1) / 2, y: 3, z: (s.z0 + s.z1) / 2 })
  }
  const { market, bagel } = crossing
  assert.equal(market.doors.length, 2)
  for (const a of [market, bagel]) {
    for (const door of a.doors) for (let v = 0.61; v >= -1.35; v -= 0.1) open(pos(a.site, door.x, v))
    for (const sign of [-1, 1]) closed(pos(a.site, sign * (a.site.width / 2 - 0.1), -1.4))
    closed(pos(a.site, 0, -a.site.depth + 0.12))
    assert.ok(!atDestination(w, pos(a.site, 0, 0.39), place(a.id)))
  }
})

test('Shiotsuru: twin short approaches, bar, two rear booths and a sealed kitchen above the public hall', () => {
  const shop = place('shiotsuru')
  const { shiotsuru: s, crossingSeats } = crossing
  const { shiotsuruBay: bay } = mezz
  assert.equal(crossingSeats.length, 27)
  assert.equal(s.booths.length, 2)
  for (const door of s.doors) {
    let last = 3
    for (let v = 0.51; v >= -1.2; v -= 0.035) {
      const p = pos(s.site, door.x, v, last)
      const h = w.walkY(p.x, p.y, p.z, 0.32)
      assert.ok(h >= last && h - last < 0.05, 'stair at ' + v)
      assert.ok(w.paid({ ...p, y: h }))
      last = h
    }
    assert.equal(last, shop.y)
    assert.ok(last > 3.1)
  }
  closed(pos(s.site, 0, -0.27))
  closed(pos(s.site, 0, -5.62))
  const below = { x: (bay.x0 + bay.x1) / 2, y: 0, z: (bay.z0 + bay.z1) / 2 }
  assert.equal(w.walkY(below.x, 0, below.z, 0.35), 0)
  assert.ok(!w.paid(below))
  assert.ok(!atDestination(w, below, shop))
  for (const seat of crossingSeats) {
    const stand = seat.stand
    open(stand)
    closed(seat)
    assert.equal(seatAt(w, stand), seat, seat.id)
    assert.ok(seat.enclosure && seat.y === shop.y)
  }
  for (const id of ['shiotsuruStools', 'shiotsuruBooth']) assert.ok(seatAt(w, place(id)))
})

test('Glazing opens on both sides of each M2 convenience door, not through the currency machine or dining sample case', async () => {
  const { jrCrossing } = await import('../../../src/stations/osaka/station/jrCrossing.ts')
  const scene = new T.Group()
  const update = jrCrossing(scene)
  const s = crossing.market.site
  const from = (site, u, v) => pos(site, u, v)
  function cast(site, u, y, d) {
    const p = from(site, u, 0.62)
    return new T.Raycaster(
      new T.Vector3(p.x, y, p.z),
      new T.Vector3(-Math.sin(site.yaw), 0, -Math.cos(site.yaw)),
      0,
      d,
    ).intersectObject(scene, true)
  }
  for (const a of crossing.market.doors) {
    for (const v of [3, 0.45, -0.563, -2.2]) {
      update(12, from(s, a.x, v))
      scene.updateMatrixWorld(true)
      for (const u of [-0.5, 0, 0.5]) {
        const hits = cast(s, a.x + u, 4.49, 1.62)
        if (Math.abs(v) < 1) assert.equal(hits.length, 0, 'door should slide fully clear')
        else if (u)
          assert.ok(
            hits.some((h) => h.object.material.userData.glazing),
            'missing closed glass',
          )
      }
    }
  }
  for (const word of ['お会計', 'しおつる', 'SMART EXCHANGE', 'CAPSULE COFFEE']) assert.ok(words.has(word), word)
  const room = crossing.shiotsuru
  for (const a of room.doors)
    for (const h of [0.37, 1.47, 1.887])
      assert.equal(cast(room.site, a.x, 3 + h, 3.57).length, 0, 'both restaurant entries')
  assert.ok(cast(room.site, 0, 3.9, 1.21).some((h) => h.object.material.userData.glazing))
})

test('M2 shop visits stay on the paid crossing, never using the Eki Marche hall directly below', async (t) => {
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  const anchors = ['sakuraStairsM2', 'centralLoopM2'].map((id) => w.places.find((p) => p.id === id))
  for (const seat of crossing.crossingSeats) {
    for (const a of anchors) {
      const approach = guide(seat.stand)(a)
      assert.ok(approach.length, seat.id)
      assert.equal(seatAt(w, approach.at(-1))?.id, seat.id, 'walk-in approach to ' + seat.id)
      assert.ok(guide(a)(seat.stand).length, seat.id)
    }
  }
  for (const id of crossingIds) {
    const dest = place(id)
    for (const a of anchors)
      for (const path of [guide(dest)(a), guide(a)(dest)])
        assert.ok(path.length && path.every((q) => w.paid(q) && w.floorLabel(q) === 'M2'), [a.id, id].join('→'))
  }
})

test('Loop M2 QB HOUSE: use the glazed entry, ticket machine and waiting bench, not the stylist stations', async (t) => {
  const door = place('qbHouse'),
    pay = place('m2QbTicket'),
    bench = place('m2QbWaiting')
  assert.ok(!atDestination(w, pay, door) && !atDestination(w, bench, door))
  const { qb, qbM2Seats, qbFront } = loop
  const u = qbFront.centre - qb.width / 2
  assert.ok(door.z > qb.z && bench.z > door.z)
  for (let v = 0.81; v > -1.98; v -= 0.07) open(pos(qb, u, v))
  for (const v of [-0.17, -0.872, -1.607, -2.912]) closed(pos(qb, 0.341, v))
  assert.equal(qbM2Seats.length, 5)
  for (const s of qbM2Seats) {
    open(s.stand)
    closed(s)
    assert.equal(seatAt(w, s.stand), s, s.id)
    assert.ok(s.enclosure)
  }
  assert.equal(seatAt(w, bench), qbM2Seats[2])
  assert.ok(!seatAt(w, { ...bench, z: qb.z - 0.39 }))
  const { midoLandingArt } = await import('../../../src/stations/osaka/station/midoLanding.ts')
  const scene = new T.Scene(),
    tick = midoLandingArt(scene)
  const root = scene.getObjectByName('Midosuji QB House')
  for (const [v, open] of [
    [3, false],
    [0.43, true],
    [-0.76, true],
    [-2.56, false],
  ]) {
    tick(pos(qb, u, v))
    scene.updateMatrixWorld(true)
    const point = pos(qb, u, 0.681)
    const cast = new T.Raycaster(new T.Vector3(point.x, 4.583, point.z), new T.Vector3(0, 0, 1), 0, 1.105)
    const hits = cast.intersectObject(root, true)
    if (open) assert.equal(hits.length, 0, 'door completely withdrawn')
    else
      assert.ok(
        hits.some((h) => h.object.material.userData.glazing),
        'closed glass leaf',
      )
  }
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  const lift = w.places.find((p) => p.id === 'jrLift1')
  for (const s of qbM2Seats) assert.equal(seatAt(w, guide(s.stand)(lift).at(-1)), s, s.id)
  for (const p of [door, pay, bench])
    for (const path of [guide(p)(lift), guide(lift)(p)])
      assert.ok(path.length && path.every((q) => w.paid(q) && q.y === 3), p.id)
})
