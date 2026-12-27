import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { atDestination, routeSummary, searchRank } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { inArrival, inRing } from '../../../src/core/world.ts'
import { waitingRoom11, waitingSeats } from '../../../src/stations/osaka/rail/waitingRoomLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const pos = (x, z) => ({ x, y: 6, z })
const pin = (id) => {
  const hits = w.places.filter((p) => p.id === id)
  assert.equal(hits.length, 1, id)
  assert.ok(hits[0].arrival?.length, 'missing customer-side arrival: ' + id)
  return hits[0]
}

test('Platform 11: waiting inside, charging and making a call have distinct trilingual destinations', () => {
  const places = ['waitingRoom11', 'charging11', 'publicPhone11'].map(pin)
  for (const p of places) {
    assert.ok(w.paid(p) && p.y === 6)
    assert.equal(w.zone(p), p)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.38), 6)
    assert.ok(atDestination(w, p, p))
    assert.equal(atDestination(w, { ...p, y: 12 }, p), false)
    for (const name of [p.jp, p.name['zh-CN'], p.name.en]) {
      const term = name.normalize('NFKC').toLowerCase()
      assert.deepEqual(w.places.filter((q) => searchRank(q, term) === 0), [p])
    }
  }
  const [room, charging, phone] = places
  assert.doesNotMatch(room.info.en, /exclusive|thunderbird/i)
  assert.ok(charging.x < phone.x)
  for (const [p, expected] of [
    [pos(-131, -55.69), [room]], [pos(-119.56, -54.8), [room]],
    [pos(-119.56, -53.52), []], [pos(-125, -53.26), []],
    [charging, [charging]], [phone, [phone]],
  ]) assert.deepEqual(places.filter((q) => atDestination(w, p, q)), expected)
})

test('Platform 11: only the east end of the south glazing admits a passenger in either direction', () => {
  const path = [[-115, -52], [-119.56, -52], [-119.56, -55.68], [-132, -55.68]]
  for (const walk of [path, path.toReversed()]) {
    for (let i = 1; i < walk.length; i++) {
      const [x, z] = walk[i - 1], [X, Z] = walk[i]
      const steps = Math.ceil(Math.hypot(X - x, Z - z) / 0.075)
      for (let j = 0; j <= steps; j++) {
        const p = pos(x + (X - x) * j / steps, z + (Z - z) * j / steps)
        assert.equal(w.walkY(p.x, 6, p.z, 0.38), 6, JSON.stringify(p))
        assert.ok(w.paid(p))
      }
    }
  }
  const room = pin('waitingRoom11')
  for (const [x, z] of [
    [-132.91, -55.68], [-117.21, -55.68], [-128, -57.43],
    [-131, -53.92], [-125, -53.92], [-118.35, -53.92],
    [-118, -54.3], [-114.85, -55.05], [-115.98, -55.05],
  ]) {
    assert.equal(w.walkY(x, 6, z, 0.05), undefined, 'walked through ' + [x, z])
    assert.ok(!inArrival(pos(x, z), room.arrival), 'arrival in solid ' + [x, z])
  }
})

test('Platform 11: both rows face the aisle and every seat has a distinct clear stand', () => {
  const seats = w.seats.filter((s) => s.y === 6 && s.x > -133 && s.x < -117.15 && s.z < -53.84 && s.z > -57.52)
  assert.ok(seats.length >= 20)
  assert.deepEqual(seats, waitingSeats)
  assert.equal(new Set(seats.map((s) => s.id)).size, seats.length)
  assert.deepEqual(new Set(seats.map((s) => s.yaw)), new Set([0, Math.PI]))
  const room = pin('waitingRoom11')
  for (const s of seats) {
    const p = s.stand
    assert.ok((p.z - s.z) * Math.cos(s.yaw) > 0.7)
    assert.ok(s.height >= 0.45 && s.height <= 0.49)
    assert.equal(w.walkY(s.x, 6, s.z, 0.05), undefined)
    assert.equal(w.walkY(p.x, 6, p.z, 0.38), 6, s.id)
    assert.ok(atDestination(w, p, room))
    assert.equal(seatAt(w, p), s)
    assert.equal(seatAt(w, pos(p.x, -53.38)), undefined)
  }
})

test('The guide crosses one ticket gate from the atrium and leaves through the same slider for the payphone', async (t) => {
  const guide = await makeGuide(w, async (name) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url))))
  t.after(guide.dispose)
  const waiting = pin('waitingRoom11')
  const enter = guide(waiting)(w.start)
  assert.ok(enter.length > 1 && atDestination(w, enter.at(-1), waiting))
  assert.equal(routeSummary(w, enter).gateCrossings, 1)
  const { door } = waitingRoom11
  const through = (p) => p.y === 6 && Math.abs(p.x - door.x) < door.width / 2 && Math.abs(p.z - door.z) < 0.3
  assert.ok(enter.some(through))
  for (const destination of [pin('publicPhone11'), pin('charging11')]) {
    const leave = guide(destination)(enter.at(-1))
    assert.ok(leave.some(through) && leave.every(w.paid))
    assert.ok(atDestination(w, leave.at(-1), destination))
  }
})

test('Platform 11: one moving panel clears the approach in both directions without sensing through glass', async (t) => {
  const painted = []
  const ctx = new Proxy({
    measureText: (s) => ({ width: s.length * 10 }),
    fillText: (s) => painted.push(s),
  }, { get: (o, k) => o[k] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => { delete globalThis.document })
  const { waitingRoom } = await import('../../../src/stations/osaka/rail/waitingRoom.ts')
  const scene = new T.Scene()
  const tick = waitingRoom(scene)
  const leaves = []
  scene.traverse((o) => { if (Number.isFinite(o.userData.slideOpenX)) leaves.push(o) })
  assert.equal(leaves.length, 1)
  const [leaf] = leaves
  const { slideClosedX, slideOpenX } = leaf.userData
  const { door, recess } = waitingRoom11
  assert.ok(slideOpenX - slideClosedX >= door.width)
  function hit(x, h, z, dx, dy, dz, range, opaque = false) {
    const direction = new T.Vector3(dx, dy, dz).normalize()
    return new T.Raycaster(new T.Vector3(x, 6 + h, z), direction, 0.005, range)
      .intersectObject(scene).find((h) => !opaque || !h.object.material.transparent)
  }
  for (const side of [-1, 1]) {
    const from = (dz, dx = 0, dy = 0) => {
      tick(0, { x: door.x + dx, y: 6 + dy, z: door.z + side * dz })
      scene.updateMatrixWorld(true)
      return leaf.position.x
    }
    assert.equal(from(3.3), slideClosedX)
    assert.ok(hit(door.x, 1.57, door.z + side, 0, 0, -side, 2)?.object.material.transparent)
    const partway = from(1.34)
    assert.ok(partway > slideClosedX && partway < slideOpenX)
    assert.equal(from(0.45), slideOpenX)
    for (const x of [-0.56, 0, 0.56]) {
      for (const h of [0.25, 1.17, 1.6, 1.93])
        assert.ok(!hit(door.x + x, h, door.z + side, 0, 0, -side, 2), 'blocked at ' + [side, x, h])
    }
    assert.equal(from(0.55, -1.12), slideClosedX)
    assert.equal(from(0.55, 1.12), slideClosedX)
    assert.equal(from(0.38, 0, 3), slideClosedX)
    const z = door.z + side * 0.53
    for (const x of [door.x - 0.32, door.x, door.x + 0.32]) {
      const stud = hit(x, 1.57, z, 0, -1, 0, 1.59)
      const pad = hit(x + 0.03, 1.57, z, 0, -1, 0, 1.59)
      assert.ok(stud && pad && stud.point.y > pad.point.y, 'missing raised warning tile')
    }
  }
  tick(0, pos(door.x, door.z))
  scene.updateMatrixWorld(true)
  for (const name of ['待合室', '公衆電話', '携帯充電']) assert.ok(painted.includes(name), name)
  assert.ok(!hit(-119.56, 1.62, -55.68, -1, 0, 0, 12.6), 'blocked central aisle')
  const ceiling = w.cameraCeilings.find((c) => c.y > 9 && c.top < 9.6 && inRing(c.rings[0], -125, -55.68))
  assert.ok(ceiling && ceiling.top >= 9.3 && ceiling.y < ceiling.top)
  const soffit = hit(-125, 1.62, -55.68, 0, 1, 0, 2)
  assert.ok(soffit && soffit.point.y >= ceiling.y && soffit.point.y < ceiling.top)
  assert.ok(hit(-125, 1.6, -55.68, 0, 0, -1, 2, true)?.object.material.map, 'missing north panelling')
  assert.equal(hit(-125, 1.6, -55.68, 0, 0, 1, 2)?.object.material.name, 'Platform 11 fritted glass')
  const tile = hit(-125, 1.6, -55.54, 0, -1, 0, 1.61)
  assert.ok(tile?.object.material.roughness < 0.32, 'missing polished floor')
  assert.ok(hit(-125, 1.6, -55.68, 0, -1, 0, 1.61)?.point.y < tile.point.y, 'missing tile joint')
  for (const s of waitingSeats) {
    const cushion = hit(s.x, 1.15, s.z, 0, -1, 0, 1)
    assert.ok(cushion && Math.abs(cushion.point.y - s.y - s.height) < 0.01, s.id)
  }
  for (const x of [recess.phoneX, recess.chargingX]) {
    const device = hit(x, 1.57, -53.56, 0, -0.36, -1, 2)
    assert.ok(device && device.point.z > recess.counter - 0.35, 'empty recess: ' + x)
  }
})
