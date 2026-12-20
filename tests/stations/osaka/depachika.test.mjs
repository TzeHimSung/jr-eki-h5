import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { inRing, localPoint, rampPoint } from '../../../src/core/world.ts'
import { arcade, east } from '../../../src/stations/osaka/districts/east/eastLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const plan = () => import('../../../src/stations/osaka/districts/east/depachikaLayout.ts')
const { point } = east.at(arcade)
const pos = (id) => w.places.find((p) => p.id === id)

test('The Hankyu food floor is below the bridal and accessories hall and accessible without using the metro', async (t) => {
  const hall = pos('hankyuFood')
  assert.equal(hall?.y, -6)
  assert.equal(pos('sunStreet')?.y, -6)
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const id of [
    'sunStreet',
    'whityNorth',
    'metroUmeda',
    'ekimo',
    'higashiNorth',
    'metroSouth',
    'hankyuAccessories',
    'hankyuBeauty',
  ]) {
    for (const [from, to] of [
      [hall, pos(id)],
      [pos(id), hall],
    ]) {
      const path = guide(to)(from)
      assert.ok(
        path.length && path.every((q) => q.y <= Math.max(from.y, to.y) + 0.05 && q.y >= -6.06 && !w.paid(q)),
        id,
      )
    }
  }
})
test('The five public B1 entries, the eastern service wing and the passage to Whity keep clear thresholds', async () => {
  const { entries } = await plan()
  assert.deepEqual(entries.map((e) => e.number).sort(), [1, 2, 3, 5, 6])
  for (const e of entries) {
    const [X, Z] = point(e.x, e.z)
    for (const side of [-1, 1]) {
      const [x, z] = localPoint(X, Z, arcade.yaw + e.yaw, side * (e.length / 2 - 0.535), 0)
      assert.equal(w.walkY(x, -6, z, 0.12), undefined, 'Recessed glass and handle of door ' + e.number)
    }
    for (const offset of [-0.32, 0, 0.32])
      for (let j = -8; j <= 8; j++) {
        const [x, z] = localPoint(X, Z, arcade.yaw + e.yaw, e.length * offset, j * 0.3)
        assert.equal(w.walkY(x, -6, z, 0.32), -6, JSON.stringify([e.number, x, z]))
      }
    if (e.number === 6) assert.ok(e.x > 25)
    if (e.number === 3) assert.ok(e.x < -60)
    if (e.number === 5) assert.ok(e.z < 25)
    if (e.number <= 2) assert.ok(e.z > 120)
  }
})

test('The department escalators serve both the concourse and Hanshin sides without blocking aisles', async () => {
  const { foodPlan } = await plan()
  const flights = foodPlan.ramps.filter((r) => r.from.y === -6 && r.to.y === 0)
  assert.ok(flights.filter((r) => r.moving).length >= 2)
  for (const r of flights) {
    for (const offset of [-0.747, 0, 0.747])
      for (const d of [-1.12, -0.45, r.length + 0.45, r.length + 1.12]) {
        const { x, z } = rampPoint(r, d, r.w * offset)
        const y = d < 0 ? -6 : 0
        assert.equal(w.walkY(x, y, z, 0.32), y, JSON.stringify([x, y, z, offset]))
      }
  }
})

test('Japanese sweets, pastries, prepared food and bentos occupy distinct B1 counters', async (t) => {
  const { foodCases, foodOutline, foodLifts } = await plan()
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  const hall = pos('hankyuFood')
  const counter = (name) => foodCases.find((q) => q.name === name)
  assert.ok(foodCases.length >= 63)
  assert.ok(counter('とらや').z < counter('551蓬莱').z)
  assert.ok(counter('五感').x < counter('仙太郎').x)
  assert.ok(counter('アンデルセン').x < counter('五感').x)
  assert.ok(counter('グランカルビー').z > counter('五感').z)
  assert.ok(counter('RF1').z > counter('日本の銘菓撰').z)
  for (const c of foodCases) {
    const { x, z, width, depth, yaw, name } = c
    const [X, Z] = point(x, z)
    assert.equal(w.walkY(X, -6, Z), undefined, name)
    for (const sx of [-0.496, 0.496])
      for (const sz of [-0.496, 0.496]) {
        const corner = localPoint(x, z, yaw, sx * width, sz * depth)
        assert.ok(inRing(foodOutline, ...corner), name + ': ' + corner)
        for (const lift of foodLifts) {
          const [u, v] = localPoint(0, 0, -lift.yaw, corner[0] - lift.x, corner[1] - lift.z)
          assert.ok(Math.abs(u) > 2.4 || Math.abs(v) > 1.87, name + ' overlaps ' + lift.area)
        }
      }
    for (const side of [-0.23, 0, 0.23])
      for (const clearance of [0.75, 1.1]) {
        const [u, v] = localPoint(X, Z, arcade.yaw + yaw, width * side, depth / 2 + clearance)
        assert.equal(w.walkY(u, -6, v, 0.32), -6, name + ' at ' + [u, v])
        const customer = { x: u, y: -6, z: v }
        assert.ok(guide(hall)(customer).length && guide(customer)(hall).length, name + ' aisle')
      }
  }
})
