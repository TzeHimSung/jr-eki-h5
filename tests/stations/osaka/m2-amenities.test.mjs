import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import * as facilities from '../../../src/stations/osaka/station/m2AmenitiesLayout.ts'
import { transferLockers } from '../../../src/stations/osaka/station/midoLandingLayout.ts'
import { liftAt } from '../../../src/core/lift.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { beltCenter, localPoint, rampPoint } from '../../../src/core/world.ts'

const labels = new Set()
const ctx = new Proxy({ fillText: (s) => labels.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

function stop(id) {
  const p = w.places.find((p) => p.id === id)
  assert.ok(p?.arrival, id)
  assert.equal(w.walkY(p.x, p.y, p.z, 0.335), p.y, id)
  assert.equal(w.floorLabel(p), 'M2', id)
  assert.ok(w.paid(p) && atDestination(w, p, p), id)
  assert.equal(w.zone(p), p, id)
  for (const code of [p.name['zh-CN'], p.name.en, p.jp])
    assert.equal(searchRank(p, code.normalize('NFKC').toLowerCase()), 0, id)
  for (const y of [0, 6]) assert.ok(!atDestination(w, { ...p, y }, p), id)
  return p
}

test('Locker letters follow the actual concourses and do not land inside the cabinet or beside another bank', () => {
  const banks = [...facilities.m2LockerBanks, ...transferLockers]
  assert.deepEqual(banks.map((a) => a.ref).sort(), [
    'Q-1',
    'Q-2',
    'Q-3',
    'S-1',
    'S-2',
    'S-3',
    'U-1',
    'U-2',
    'V-1',
    'V-2',
    'X-1',
    'X-2',
  ])
  for (const a of banks) {
    const p = stop(a.id)
    assert.ok(p.jp.includes(a.ref) && p.name.en.includes(a.ref))
    assert.equal(w.walkY(a.x, 3, a.z, 0.03), undefined, a.id)
    assert.ok(!atDestination(w, { x: a.x, y: 3, z: a.z }, p), a.id)
    for (const b of banks) if (a !== b) assert.ok(!atDestination(w, stop(b.id), p), a.id)
  }
  assert.ok(stop('sakuraLockersV1').z < stop('sakurabashiM2Restroom').z)
  assert.ok(stop('centralLockersX1').z < w.places.find((p) => p.id === 'centralNorthM2').z)
  assert.ok(stop('midoLockersQ3').x < stop('midoLockersQ1').x)
})

test('The Q-3 locker and platform lift have distinct first arrivals in both directions', async (t) => {
  const locker = stop('midoLockersQ3')
  const lift = w.places.find((p) => p.id === 'jrLift1')
  const bank = liftAt(w, lift)
  assert.ok(bank)
  const corner = { x: 78.89, y: 3, z: 42.52 }
  assert.equal(w.walkY(corner.x, corner.y, corner.z), corner.y)
  assert.equal(liftAt(w, corner), bank)
  assert.ok(!atDestination(w, corner, locker))
  assert.equal(w.zone(corner), lift)

  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  for (const [from, to] of [[lift, locker], [locker, lift]]) {
    const path = guide(to)(from)
    // The overlap was between two guide samples, not at either endpoint.
    const steps = path.slice(1).flatMap((b, i) =>
      Array.from({ length: 20 }, (_, j) => new T.Vector3().copy(path[i]).lerp(b, (j + 1) / 20)),
    )
    const first = steps.find((q) => atDestination(w, q, to))
    assert.ok(first, to.id)
    for (const q of [first, steps.at(-1)]) {
      assert.ok(atDestination(w, q, to) && !atDestination(w, q, from), to.id)
      assert.equal(w.zone(q), to)
      assert.equal(liftAt(w, q), to === lift ? bank : undefined)
    }
  }
})

test('The six 1F stairheads point arriving riders toward a gate, not into the fare wall', async () => {
  const { m2AmenitiesArt } = await import('../../../src/stations/osaka/station/m2AmenitiesArt.ts')
  const scene = new T.Scene()
  const update = m2AmenitiesArt(scene)
  scene.updateMatrixWorld(true)
  for (const [ref, turn] of [[51, 'up'], [52, 'right'], [53, 'up'], [54, 'up'], [55, 'right'], ['north', 'right']]) {
    const [r] = w.mezzanineBanks.get(ref)
    const sign = rampPoint(r, -0.82)
    const target = new T.Vector3(sign.x, ref === 55 ? 2.43 : 2.84, sign.z)
    for (const down of [false, true]) {
      const p = rampPoint(r, down ? 2 : -3.8, r.moving ? beltCenter(r, down ? -1 : 1) : 0)
      if (!down) p.y = 0
      assert.equal(w.walkY(p.x, p.y, p.z, 0.335), p.y)
      update(0, p)
      const eye = new T.Vector3(p.x, p.y + 1.61, p.z)
      const hit = new T.Raycaster(eye, target.clone().sub(eye).normalize(), 0, 5).intersectObject(scene)[0]
      const meta = hit?.object.material.userData.signMeta
      assert.deepEqual(meta?.arrows, [down ? turn : 'up'], 'M2 connection ' + ref)
      if (down) assert.ok(meta.texts.includes(ref === 51 ? '桜橋出口' : '中央出口'))
      else assert.equal(meta.theme, 'jrDark')
    }
    if (turn === 'right') {
      const offset = r.moving ? beltCenter(r, -1) : 0
      for (let d = 0; d <= 5; d += 0.25) {
        const { x, z } = rampPoint(r, -1.03, offset + d)
        assert.equal(w.walkY(x, 0, z, 0.335), 0, 'clear right turn at ' + ref)
      }
    }
  }
})

test('The paid M2 washroom doors lead to short privacy returns, not a through route or a room behind them', () => {
  const names = ['sakuraM2WomenWC', 'sakuraM2MenWC', 'centralM2WomenWC', 'centralM2MenWC']
  for (const id of names) {
    const p = stop(id)
    assert.equal(w.walkY(p.x - 0.92, p.y, p.z, 0.04), undefined, id)
    assert.ok(!atDestination(w, { ...p, x: p.x + 1.92 }, p), id)
  }
  assert.ok(
    stop(names[2]).z < w.mezzanineBanks.get(21)[0].from.z && stop(names[3]).z > w.mezzanineBanks.get(21)[0].from.z,
  )
})

test('Bench pins offer seating immediately; every seat has a free, paid stand point', () => {
  for (const bench of facilities.m2Benches) {
    const p = stop(bench.id)
    const seats = w.seats.filter((s) => s.id.startsWith(bench.id + ':'))
    assert.ok(seats.length >= 3, bench.id)
    for (const seat of seats) {
      assert.equal(w.walkY(seat.stand.x, seat.y, seat.stand.z, 0.342), seat.y, seat.id)
      assert.equal(w.walkY(seat.x, seat.y, seat.z, 0.09), undefined, seat.id)
      assert.equal(seatAt(w, seat.stand), seat, seat.id)
      assert.ok(atDestination(w, seat.stand, p) && w.paid(seat.stand), seat.id)
    }
    for (let i = 0; i < 12; i++) {
      const q = { x: p.x + Math.cos((i * Math.PI) / 6) * 0.265, z: p.z + Math.sin((i * Math.PI) / 6) * 0.265, y: p.y }
      assert.ok(atDestination(w, q, p) && seatAt(w, q), bench.id)
    }
  }
})

test('CURICO, locker consoles and restrooms are visible, with screens timed only in their own halls', async () => {
  const { m2AmenitiesArt } = await import('../../../src/stations/osaka/station/m2AmenitiesArt.ts')
  const { midoLandingArt } = await import('../../../src/stations/osaka/station/midoLanding.ts')
  const scene = new T.Scene(),
    update = m2AmenitiesArt(scene),
    east = midoLandingArt(scene)
  function sample(p, centre, h) {
    update(1, p)
    east(p, 1)
    scene.updateMatrixWorld(true)
    const meshes = []
    scene.traverseVisible((m) => {
      if (m.isMesh) meshes.push(m)
    })
    const from = new T.Vector3(p.x, p.y + h, p.z),
      vector = new T.Vector3(centre.x - p.x, 0, centre.z - p.z)
    return new T.Raycaster(from, vector.clone().normalize(), 0, vector.length() + 0.02).intersectObjects(
      meshes,
      false,
    )
  }
  for (const v of facilities.m2VendingBanks) {
    const devices = facilities.vendingPositions(v)
    assert.equal(devices.length, v.count + 1)
    for (const [i, a] of devices.entries()) {
      const p = stop(a.id),
        [x, z] = localPoint(v.x, v.z, a.yaw, a.u, 0)
      const hits = sample(p, { x, z }, i === v.count ? 0.52 : 1.13)
      assert.ok(hits.length, a.id)
      if (i < v.count) {
        assert.ok(
          hits.some((h) => h.object.material.userData.glazing),
          a.id + ' glass',
        )
        assert.ok(
          hits.some((h) => h.object.material.userData.signMeta?.role === 'vending-display'),
          a.id,
        )
      }
    }
  }
  for (const a of [...facilities.m2LockerBanks, ...transferLockers]) {
    const p = stop(a.id)
    const hits = sample(p, a, 1.354)
    assert.ok(
      hits.some((h) => h.object.material.map?.isCanvasTexture),
      a.id,
    )
  }
  for (const code of ['V-1', 'X-1', 'Q-2', 'ICOCA', 'お手洗']) assert.ok(labels.has(code), code)
  const screens = []
  scene.traverse((o) => {
    if (o.material?.name === 'M2 locker console') screens.push(o.material.map)
  })
  assert.ok(screens.length)
  const tick = (t, p) => {
    update(t, p)
    east(p, t)
  }
  const observer = stop('sakuraLockersU1')
  tick(0, observer)
  const start = screens.map((m) => m.version)
  tick(18, { x: 350, y: 0, z: 140 })
  assert.deepEqual(
    screens.map((m) => m.version),
    start,
  )
  tick(25, observer)
  assert.ok(screens.some((m, i) => m.version > start[i]))
})

test('All local M2 stops have a reversible same-ticket route from their own mezzanine', async (t) => {
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  const stops = [...facilities.m2AmenitiesPlan.pins, ...transferLockers.map((a) => stop(a.id))]
  for (const seat of facilities.m2Seats) {
    const bench = stop(seat.id.split(':')[0])
    const path = guide(seat.stand)(bench)
    assert.ok(path.length, seat.id)
    assert.equal(seatAt(w, path.at(-1))?.id, seat.id, 'walking approach ' + seat.id)
  }
  for (const p of stops) {
    const id = p.x < 0 ? 'sakuraStairsM2' : p.z > 0 ? 'jrLift1' : 'midoEleven'
    const local = w.places.find((s) => s.id === id)
    for (const path of [guide(local)(p), guide(p)(local)])
      assert.ok(path.length && path.every((q) => w.paid(q) && w.floorLabel(q) === 'M2'), p.id)
  }
})
