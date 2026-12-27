import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera } from 'three'
import { controller } from '../../../src/core/controller.ts'
import { makeGuide } from '../../../src/core/route.ts'
import {
  rampPoint,
  across,
  along,
  onRamp,
  rampY,
  beltCenter,
  beltLanding,
  beltDirections,
  beltHalfWidth,
} from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const pin = (id) => w.places.find((q) => q.id === id)
const load = async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  return guide
}

test('The real side path around the oval north opening connects 5F with 7F and 10F', async (t) => {
  const guide = await load(t)
  assert.equal(w.floorNames[w.levels.indexOf(26)], '7F')
  assert.equal(w.floorNames[w.levels.indexOf(39)], '10F')
  assert.equal(w.floorNames[w.levels.indexOf(45)], '11F')
  assert.equal(w.walkY(0, 18, -56), undefined, 'the court is open below')
  for (const sign of [-1, 1])
    for (let z = -40; z >= -51; z -= 0.21) {
      assert.equal(w.walkY(sign * 14.38, 18, z, 0.31), 18, 'flank walkway')
    }
  const up = guide(pin('yawaragi'))(pin('tokiPlaza'))
  assert.ok(up.length && up.every((p) => p.y >= 18 && !w.paid(p)))
  assert.ok(up.some((p) => Math.abs(p.y - 26) < 0.01 && p.z < -71 && p.z > -77))
  assert.ok(up.filter((p) => p.z < -44 && p.z > -55).every((q) => Math.abs(q.x) > 11))
  for (const id of ['gateGallery', 'lucuaDining', 'yawaragi', 'kaze']) {
    const stop = pin(id)
    assert.ok(stop, id)
    assert.equal(w.walkY(stop.x, stop.y, stop.z, 0.42), stop.y)
    for (const [start, end] of [
      [w.start, stop],
      [stop, w.start],
    ]) {
      const path = guide(end)(start)
      assert.ok(path.length && path.every((q) => !w.paid(q)), id)
    }
  }
  const fourteenth = w.levels[w.floorNames.indexOf('14F')]
  assert.ok(!w.areas.some((a) => a.y === fourteenth && a.z0 < 0), 'the north roof farm closes at 18:00')
})

test('Paired escalators have separate up/down guidance and no invented middle stair', async (t) => {
  const guide = await load(t)
  const banks = w.ramps.filter((r) => r.paired)
  assert.ok(banks.length >= 4)
  for (const r of banks) {
    const middle = rampPoint(r, r.length / 2)
    assert.equal(w.walkY(middle.x, middle.y, middle.z), undefined)
    for (const d of [-1, 1]) {
      const a = rampPoint(r, d === 1 ? -1.14 : r.length + 1.14, 0)
      const b = rampPoint(r, d === 1 ? r.length + 1.14 : -1.14, 0)
      a.y = d === 1 ? r.from.y : r.to.y
      b.y = d === 1 ? r.to.y : r.from.y
      const path = guide(b)(a)
      assert.ok(path.length, 'no bridge at ' + JSON.stringify(r))
      const inFlight = path.filter((q) => onRamp(r, q.x, q.z) && Math.abs(rampY(r, q.x, q.z) - q.y) < 0.1)
      assert.ok(
        inFlight.length > 5 && inFlight.every((q) => Math.abs(across(r, q.x, q.z) - beltCenter(r, d)) < 0.15),
        JSON.stringify([r, d]),
      )
      const riding = rampPoint(r, r.length * 0.43, beltCenter(r, d))
      const part = guide(b)(riding)
      assert.ok(
        part.length && part.slice(1).every((q, i) => (q.y - part[i].y) * d >= -0.0001),
        'resume routing aboard',
      )
      assert.ok(guide(a)(riding).length, 'routing back must use the opposite belt')
    }
  }
})

test('After boarding a belt, releasing W still carries the visitor to a level landing', async (t) => {
  const root = new Group(),
    camera = new PerspectiveCamera()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())
  for (const r of w.ramps.filter((r) => r.moving))
    for (const d of beltDirections(r)) {
      const q = rampPoint(r, d === 1 ? 0.5 : r.length - 0.5, beltCenter(r, d))
      c.warp(q.x, q.y, q.z, Math.atan2(r.dx * d, -r.dz * d))
      const steps = Math.ceil(r.length * 30)
      for (let i = 0; i < steps; i++) c.frame(1 / 30, i / 30)
      const target = d > 0 ? r.to : r.from
      assert.equal(c.p.y, target.y, JSON.stringify([target, c.p]))
      assert.ok(d * (along(r, c.p.x, c.p.z) - (d > 0 ? r.length : 0)) >= -0.001)
    }
})

test('LUCUA Dining has the active 37 names from both wings, with entrances reachable above the atrium', async (t) => {
  const { restaurants, upperRows } = await import('../../../src/stations/osaka/districts/north/northDiningLayout.ts')
  const guide = await load(t)
  const { localPoint } = await import('../../../src/core/world.ts')
  assert.equal(restaurants.length, 37)
  assert.equal(new Set(restaurants.map((s) => s.name)).size, 37)
  const daruma = restaurants.find((r) => r.name.endsWith('だるま'))
  const sushi = restaurants.find((r) => r.name === '金沢まいもん寿司')
  assert.ok(daruma.z < sushi.z && sushi.yaw === 0)
  assert.equal(w.walkY(-117, 39, -103), undefined, 'no public passage behind Jojoen')
  assert.equal(w.walkY(-117, 39, -53), undefined, 'no public passage behind Wolfgang')
  assert.equal(w.walkY(-8.3, 39, -75.52), undefined, 'back-to-back restaurants')
  for (const name of [
    '叙々苑',
    '金沢まいもん寿司',
    '鼎泰豐',
    '洋食 クアトロ',
    '島パスタ ミケ',
    '美々卯',
    '牛かつ もと村',
  ])
    assert.ok(
      restaurants.some((r) => r.name === name),
      name,
    )
  for (const r of restaurants) {
    const [X, Z] = localPoint(r.x, r.z, r.yaw, 0, -1.88)
    assert.equal(w.walkY(X, 39, Z), undefined, r.name)
    const [x, z] = localPoint(r.x, r.z, r.yaw, 0, 1.44)
    assert.equal(w.walkY(x, 39, z, 0.33), 39, r.name)
    const path = guide(pin('lucuaDining'))({ x, y: 39, z })
    assert.ok(path.length && path.every((q) => q.y === 39), r.name)
  }
  for (const [y, name] of [
    [45, 'FamilyMart'],
    [45, 'TULLY’S COFFEE'],
    [45, 'JTB'],
    [26, 'bills'],
    [26, 'WIRED CAFE'],
  ])
    assert.ok(
      upperRows.some((r) => r.y === y && r.stores.some(([s]) => s === name)),
      name,
    )
})
test('Three separate 10F banks lead up to Wind Plaza, the support services and the cinema lobby', async (t) => {
  const guide = await load(t)
  const banks = w.ramps.filter((r) => r.paired && r.to.y === 45 && r.from.y === 39 && r.from.z < 0)
  assert.equal(banks.length, 3)
  const cinema = pin('cinema')
  assert.equal(cinema.y, 45)
  for (const id of ['kaze', 'cinema', 'supportPlaza']) {
    const target = pin(id)
    assert.ok(target, id)
    for (const q of [pin('kaze'), cinema]) {
      const path = guide(target)(q)
      assert.ok(path.length && path.every((o) => o.y === 45), id)
    }
  }
  for (const r of banks) {
    const p = rampPoint(r, r.length + 1.4, 0.87)
    const upper = { ...p, y: 45 }
    assert.equal(w.walkY(p.x, 45, p.z, 0.45), 45)
    assert.ok(guide(cinema)(upper).length)
  }
})
test('JTB is straight ahead from the west dining escalators; the sports club is on the left turn', async (t) => {
  const guide = await load(t)
  const { upperRows } = await import('../../../src/stations/osaka/districts/north/northDiningLayout.ts')
  const row = (name) => upperRows.find((r) => r.stores.some((c) => c[0] === name))
  const gym = row('KONAMI SPORTS CLUB')
  const bank = w.ramps.find((r) => r.paired && r.from.y === 39 && r.from.x < -70)
  const counter = row('JTB')
  assert.ok(Math.abs(counter.x - bank.to.x) < 1.5 && counter.z > bank.to.z)
  assert.ok(gym.x > bank.to.x && Math.sin(gym.yaw) < -0.9)
  const arrival = { ...bank.to, x: bank.to.x + 0.91, z: bank.to.z + 1.24 }
  const door = { x: gym.x - 1.24, y: 45, z: gym.z }
  for (let x = arrival.x; x < door.x; x += 0.12)
    assert.equal(w.walkY(x, 45, door.z, 0.34), 45, 'turn left toward the club at ' + x)
  const path = guide(door)(arrival)
  assert.ok(path.length && path.every((p) => p.y === 45))
  const lawn = guide(door)(pin('kaze'))
  assert.ok(lawn.length && lawn.every((p) => p.y === 45))
})
test('Navigation can start aboard every mixed, paired and single belt', async (t) => {
  const guide = await load(t)
  const bad = []
  for (const r of w.ramps.filter((a) => a.moving))
    for (const d of beltDirections(r)) {
      const p = rampPoint(r, r.length * 0.43, beltCenter(r, d))
      for (const id of ['cinema', 'tokiPlaza']) {
        const path = guide(pin(id))(p)
        const exit = path.find((q) => (d === 1 ? q.y === r.to.y : q.y === r.from.y))
        if (!path.length || !exit || Math.abs(across(r, exit.x, exit.z) - beltCenter(r, d)) > 0.32)
          bad.push([r.from, d, id])
      }
    }
  assert.equal(bad.length, 0, JSON.stringify(bad.slice(0, 4)))
})
test('Neither side of an escalator can pinch a rider at the landing post', async (t) => {
  const c = await controller({ root: new Group(), animate() {} }, new PerspectiveCamera(), w)
  t.after(() => c.dispose())
  const blocked = []
  for (const r of w.ramps.filter((a) => a.moving))
    for (const d of beltDirections(r))
      for (const key of ['KeyA', 'KeyD']) {
        const p = beltLanding(r, d, false)
        c.warp(p.x, p.y, p.z, Math.atan2(d * r.dx, -d * r.dz))
        c.keys.add('KeyW')
        for (let j = 0; j < Math.min(80, Math.floor(r.length * 9)); j++) c.frame(1 / 60, j / 60)
        c.keys.clear()
        c.keys.add(key)
        for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
        c.keys.clear()
        for (let j = 0; j < r.length * 30; j++) c.frame(1 / 30, j / 30)
        const stop = d === 1 ? r.to.y : r.from.y
        if (Math.abs(c.p.y - stop) > 0.0001) blocked.push([r.from, d, key, c.p.y])
      }
  assert.equal(blocked.length, 0, JSON.stringify(blocked.slice(0, 4)))
})
test('The upper and lower landing cover the full usable width of each belt, not just its centre', () => {
  const holes = []
  for (const r of w.ramps.filter((r) => r.moving))
    for (const d of beltDirections(r)) {
      const usable = beltHalfWidth(r) - 0.391
      for (const f of [-1, -0.5, 0, 0.5, 1])
        for (const extension of [0.03, 0.39, 0.64])
          for (const upper of [true, false]) {
            const q = rampPoint(r, upper ? r.length + extension : -extension, beltCenter(r, d) + f * usable)
            const y = upper ? r.to.y : r.from.y
            if (w.walkY(q.x, y, q.z) !== y) holes.push([r.to, d, f, extension, upper])
          }
    }
  assert.equal(holes.length, 0, JSON.stringify(holes.slice(0, 5)))
})

test('Staying still at an escalator exit keeps navigation alive and on the correct side of the newel', async (t) => {
  const toStart = (await load(t))(w.start)
  const c = await controller({ root: new Group(), animate() {} }, new PerspectiveCamera(), w)
  t.after(() => c.dispose())
  const lost = []
  for (const r of w.ramps.filter((r) => r.moving))
    for (const d of beltDirections(r)) {
      const p = rampPoint(r, d > 0 ? r.length - 0.6 : 0.6, beltCenter(r, d))
      c.warp(p.x, p.y, p.z, Math.atan2(d * r.dx, -d * r.dz))
      for (let j = 0; j < 76; j++) c.frame(1 / 60, j / 60)
      assert.equal(c.p.y, d > 0 ? r.to.y : r.from.y)
      const path = toStart(c.p)
      if (!path.length) lost.push([r.from, d])
      else
        assert.ok(
          path
            .slice(0, 3)
            .every(
              (q) =>
                q.y === c.p.y &&
                (r.direction
                  ? Math.abs(across(r, q.x, q.z)) < r.w - 0.3
                  : Math.sign(across(r, q.x, q.z)) === Math.sign(beltCenter(r, d))),
            ),
        )
    }
  assert.equal(lost.length, 0, JSON.stringify(lost.slice(0, 3)))
})

test('An approach inside either pair of landing posts first joins the flat concourse, not the adjacent stair', async (t) => {
  const guide = (await load(t))(w.start),
    bad = []
  for (const r of w.ramps.filter((r) => r.moving))
    for (const d of beltDirections(r))
      for (const high of [true, false]) {
        const spread = beltHalfWidth(r) - 0.391
        for (const extension of [0.002, 0.337, 0.713])
          for (const side of [-1, 0, 1]) {
            const p = rampPoint(r, high ? r.length + extension : -extension, beltCenter(r, d) + side * spread)
            p.y = high ? r.to.y : r.from.y
            if (w.walkY(p.x, p.y, p.z) !== p.y) continue
            const path = guide(p)
            if (
              !path.length ||
              path[1]?.y !== p.y ||
              (r.direction
                ? Math.abs(across(r, path[1].x, path[1].z)) > r.w - 0.3
                : Math.sign(across(r, path[1].x, path[1].z)) !== Math.sign(beltCenter(r, d)))
            )
              bad.push([r.from, high, d, side, extension])
          }
      }
  assert.equal(bad.length, 0, JSON.stringify(bad.slice(0, 3)))
})
