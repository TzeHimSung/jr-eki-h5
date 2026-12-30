import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { inArrival, localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import * as c from '../../../src/stations/osaka/districts/underground/crostLayout.ts'

const read = async (name) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url)))
const pin = (id) => {
  const p = w.places.find((a) => a.id === id)
  assert.ok(p, 'missing ' + id)
  return p
}
const unit = (n) => c.crostTenants.find((s) => s.num === n)
const arcade = (p) => ({ x: p.x, y: -6, z: c.CROST_AISLE })

test('CROST offers a separate reachable sales floor or reception for every numbered unit, not the passing arcade', () => {
  for (const shop of c.crostTenants) {
    const p = pin(shop.id)
    assert.ok(p.x > shop.x0 && p.x < shop.x1 && p.z > shop.z0 && p.z < shop.z1, shop.id)
    assert.equal(p.y, -6)
    assert.ok(!atDestination(w, arcade(p), p), p.id)
    assert.ok(!atDestination(w, { ...p, y: 0 }, p), p.id)
  }
  for (const p of c.crostPlan.pins.filter((p) => p.arrival)) {
    assert.equal(w.walkY(p.x, p.y, p.z, 0.36), -6, p.id)
    assert.equal(w.paid(p), false, p.id)
    assert.equal(w.zone(p).id, p.id)
    assert.deepEqual(
      w.places.filter((a) => a.arrival && atDestination(w, p, a)).map((a) => a.id),
      [p.id],
    )
  }
  assert.ok(pin('crostAed').x > unit(8).x1 && pin('crostAed').x < unit(7).x0)
  assert.notEqual(pin('crost10Atm1').x, pin('crost10Atm2').x)
})

test('CROST rear treatment suites and counters stay outside both the route and the arrival area', () => {
  for (const n of [1, 5, 6, 7]) {
    const s = unit(n),
      p = pin(s.id)
    const rear = { x: (s.x0 + s.x1) / 2, z: s.z0 + 0.82, y: -6 }
    assert.equal(w.walkY(rear.x, -6, rear.z, 0.22), undefined, p.id)
    assert.ok(!inArrival(rear, p.arrival), p.id)
  }
  const dental = unit(6)
  const front = dental.z1 - 0.1
  assert.equal(w.walkY(dental.x0 + 0.68, -6, front, 0.27), undefined, 'frosted left window')
  assert.equal(w.walkY(dental.x1 - 0.96, -6, front, 0.37), -6, 'right-hand patient entrance')
  const entry = unit(15)
  assert.equal(w.walkY(entry.x1, -6, 46.25, 0.34), -6, 'landing faces the east entry')
  assert.equal(w.walkY(entry.x1, -6, 36.5, 0.34), -6, 'north return joins the dining room')
})

test('Two-sided snack shelf at Heart-in, one sliding entry and one open frontage; CROST diners have real seats', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const main = pin('crostEast')
  const returnToArcade = guide(main)
  for (const p of c.crostPlan.pins.filter((p) => p.arrival))
    for (const [a, b] of [
      [main, p],
      [p, main],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length > 1 && path.every((q) => q.y === -6 && !w.paid(q)), a.id + ' to ' + b.id)
      assert.ok(atDestination(w, path.at(-1), b), b.id)
    }
  for (const [n, count] of [
    [5, 3],
    [6, 6],
    [13, 53],
    [14, 40],
    [15, 144],
  ]) {
    const s = unit(n)
    const seats = w.seats.filter((a) => a.id.startsWith(s.id + ':'))
    assert.equal(seats.length, count, s.id)
    for (const seat of seats) {
      assert.equal(w.walkY(seat.x, -6, seat.z, 0.11), undefined, seat.id + ' sitting')
      assert.equal(w.walkY(seat.stand.x, -6, seat.stand.z, 0.34), -6, seat.id + ' standing')
      assert.equal(seatAt(w, seat.stand)?.id, seat.id)
      assert.ok(!w.paid(seat.stand) && seat.enclosure?.length >= 4)
      for (const route of [returnToArcade(seat.stand), guide(seat.stand)(main)]) {
        assert.ok(route.length > 1 && route.every((p) => p.y === -6 && !w.paid(p)), seat.id)
      }
    }
  }
  const seven = unit(10)
  for (const id of [
    'crost05VolksTry',
    'crost06ThinkToothWaiting',
    'crost13GoroppeBar',
    'crost14AraumadoBar',
    'crost15McDonaldsCounter',
  ]) {
    const stop = pin(id)
    assert.ok(seatAt(w, stop), id)
  }
  assert.equal(seatAt(w, pin('crost15McDonaldsPickup')), undefined)
  const center = (seven.x0 + seven.x1) / 2
  for (const dx of [-4.88, -2.26, 3.25]) assert.equal(w.walkY(center + dx, -6, seven.z1 - 0.5, 0.36), -6)
  assert.equal(w.walkY(center - 3.57, -6, seven.z1 - 0.6, 0.22), undefined, 'merchandise stand')
})

test('Shop openings match the model at shoulder and shin height; the sliders return to their own pockets', async () => {
  const context = new Proxy({}, { get: (o, k) => o[k] ?? (() => context) })
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  const { crostArt } = await import('../../../src/stations/osaka/districts/underground/crostArt.ts')
  const scene = new T.Scene()
  const update = crostArt(scene)
  function ray(x, z, y, yaw, range) {
    const meshes = []
    scene.traverseVisible((m) => {
      if (m.isMesh) meshes.push(m)
    })
    return new T.Raycaster(
      new T.Vector3(x, y, z),
      new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      range,
    ).intersectObjects(meshes, false)
  }
  const locations = [
    ...c.crostRetailRooms.flatMap((r) =>
      r.openings.map((o) => ({
        id: r.id,
        x: r.site.x + o.u,
        z: r.site.z,
        yaw: 0,
        u: r.shop.num === 10 && !o.sliding ? -1.271 : 0,
      })),
    ),
    ...[c.crostDiners.ramen, c.crostDiners.grill].map((r) => ({ id: r.a.id, x: r.entry, z: r.a.z1, yaw: 0, u: 0 })),
    { ...c.crostDiners.burger.entrance, u: 0 },
  ]
  for (const a of locations) {
    const [x, z] = localPoint(a.x, a.z, a.yaw, a.u, 0.65)
    update({ x, y: -6, z })
    scene.updateMatrixWorld(true)
    for (const h of [0.28, 1.59]) assert.equal(ray(x, z, -6 + h, a.yaw, 1.47).length, 0, a.id + ' entrance ' + a.u)
  }
  const doors = [...c.crostRetailRooms.flatMap((r) => r.doors), c.crostDiners.burger.entrance]
  for (const d of doors) {
    for (const v of [3.56, -0.54, 0.54, -3.56]) {
      const [x, z] = localPoint(d.x, d.z, d.yaw, 0, v)
      update({ x, y: -6, z })
      scene.updateMatrixWorld(true)
      const [X, Z] = localPoint(d.x, d.z, d.yaw, -0.262, 0.41)
      const glazing = ray(X, Z, -4.5, d.yaw, 0.88).some((h) => h.object.material.userData.glazing)
      assert.equal(glazing, Math.abs(v) > 2, d.id + ' sliding glass at ' + v)
    }
  }
  for (const a of c.crostRetailRooms) {
    update(pin(a.id))
    scene.updateMatrixWorld(true)
    for (const p of a.panes.filter((p) => p.w > 0.62)) {
      const hits = ray(a.site.x + p.u + 0.09, a.site.z + 0.55, -4.48, 0, 0.87)
      assert.ok(
        hits.some((h) => h.object.material.userData.glazing),
        a.id + ' glass returns',
      )
    }
  }
})

test('The arcade menu cycle shares two channels between the order screens and counter without uploads from other floors', async () => {
  const context = new Proxy({}, { get: (o, k) => o[k] ?? (() => context) })
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  const { crostArt } = await import('../../../src/stations/osaka/districts/underground/crostArt.ts')
  const scene = new T.Scene(),
    update = crostArt(scene),
    maps = new Set()
  scene.traverse((m) => {
    if (m.material?.name === 'CROST food menu') maps.add(m.material.map)
  })
  assert.equal(maps.size, 2)
  const versions = () => [...maps].map((m) => m.version)
  const a = versions()
  update(pin('crost15McDonaldsOrder'), 1)
  assert.deepEqual(versions(), a)
  update(pin('crost15McDonaldsOrder'), 11)
  assert.deepEqual(
    versions(),
    a.map((n) => n + 1),
  )
  update(w.start, 25)
  update(pin('crostEast'), 25)
  assert.deepEqual(
    versions(),
    a.map((n) => n + 1),
  )
  update(pin('crost15McDonaldsPickup'), 25)
  assert.deepEqual(
    versions(),
    a.map((n) => n + 2),
  )
})
