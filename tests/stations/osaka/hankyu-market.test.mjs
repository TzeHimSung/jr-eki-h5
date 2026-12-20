import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Scene, Raycaster, Vector3 } from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, inRing, onRamp, rampPoint } from '../../../src/core/world.ts'
import { arcade, east } from '../../../src/stations/osaka/districts/east/eastLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const market = () => import('../../../src/stations/osaka/districts/east/hankyuMarketLayout.ts')
const { point } = east.at(arcade)
const pin = (id) => w.places.find((a) => a.id === id)
const load = () => makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))

test('B2 Hankyu is linked only by three real B1 store banks, without a through-route under the subway', async (t) => {
  const fruit = pin('kimuraFruit'),
    lower = pin('hankyuMarket')
  assert.equal(lower?.y, -12)
  assert.equal(fruit?.y, -12)
  const { marketPlan } = await market()
  assert.equal(marketPlan.ramps.length, 3)
  for (const r of marketPlan.ramps) {
    assert.ok(r.moving && r.from.y === -12 && r.to.y === -6)
    assert.ok(w.ramps.includes(r))
    for (const d of [-0.78, 0, 0.78]) {
      for (const end of [-0.85, r.length + 0.85]) {
        const p = rampPoint(r, end, r.w * d)
        const y = end < 0 ? -12 : -6
        assert.equal(w.walkY(p.x, y, p.z, 0.33), y, [p.x, y, p.z].join())
      }
    }
  }
  const guide = await load()
  t.after(guide.dispose)
  for (const id of [
    'hankyuBeauty',
    'hankyuFood',
    'hankyuAccessories',
    'metroUmeda',
    'sunStreet',
    'mixJuice',
    'whityNorth',
  ]) {
    for (const [a, b] of [
      [pin(id), fruit],
      [lower, pin(id)],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && path.every((p) => !w.paid(p)), id)
      assert.ok(path.some((p) => p.y === -6))
      assert.ok(
        path.some((p) => marketPlan.ramps.some((r) => onRamp(r, p.x, p.z) && p.y < -7.2 && p.y > -11)),
      )
    }
  }
  const cellar = guide(fruit)(lower)
  assert.ok(cellar.length && cellar.every((q) => q.y === -12))
})
test('The steel underside of a moving stair leaves full standing headroom wherever a shopper can pass beneath', async () => {
  const { marketPlan } = await market()
  for (const r of marketPlan.ramps) {
    const q = rampPoint(r, (r.length * 2.34) / 6)
    assert.equal(w.walkY(q.x, -12, q.z), undefined, 'low headroom ' + JSON.stringify(q))
    const p = rampPoint(r, (r.length * 3.1) / 6)
    assert.equal(w.walkY(p.x, -12, p.z), -12)
  }
})
test('A shopper beneath an escalator can get public directions without being snapped onto the flight', async (t) => {
  const { marketPlan } = await market()
  const guide = await load()
  t.after(guide.dispose)
  for (const r of marketPlan.ramps) {
    for (const k of [0.51, 0.6, 0.84]) {
      const p = { ...rampPoint(r, r.length * k), y: -12 }
      assert.equal(w.walkY(p.x, -12, p.z), -12)
      for (const id of ['hankyuMarket', 'kimuraFruit', 'hankyuFood']) {
        const path = guide(pin(id))(p)
        assert.ok(path.length && path[0].y === -12, JSON.stringify([id, p]))
        if (id !== 'hankyuFood') assert.ok(path.every((q) => q.y === -12))
      }
    }
  }
})
test('All B2 counters are on their correct side, with walkable frontage and no access to the railway', async (t) => {
  const { fresh, brands, basement } = await market()
  const cases = [...fresh, ...brands]
  const item = (name) => cases.find((o) => o.name === name)
  assert.ok(item('黒門三平').x > item('鳥芳').x)
  assert.ok(item('森半 TEASQUARE 梅田').z < item('キムラフルーツ').z)
  assert.ok(item('京都 八百一').z < item('キムラフルーツ').z)
  assert.ok(item('日本酒・焼酎').x < item('北野エース').x)
  const guide = await load()
  t.after(guide.dispose)
  for (const c of cases) {
    const { x, z, width, depth, yaw, name } = c
    const [X, Z] = point(x, z)
    assert.equal(w.walkY(X, -12, Z), undefined, name)
    for (const sx of [-0.499, 0.499])
      for (const sz of [-0.499, 0.499]) {
        const corner = localPoint(x, z, yaw, sx * width, sz * depth)
        assert.ok(inRing(basement, ...corner), name + ' outside B2')
      }
    for (const dx of [-0.31, 0, 0.31]) {
      const [u, v] = point(...localPoint(x, z, yaw, dx * width, depth / 2 + 0.94))
      assert.equal(w.walkY(u, -12, v, 0.32), -12, name + ' blocked frontage')
      const a = { x: u, y: -12, z: v }
      const path = guide(pin('hankyuMarket'))(a)
      assert.ok(path.length && path.every((q) => q.y === -12), name + ' not connected')
    }
  }
})

test('The lower store has a closed roof and a clear view up through the three stair openings', async () => {
  const { marketPlan } = await market()
  const { hankyuMarket } = await import('../../../src/stations/osaka/districts/east/hankyuMarket.ts')
  const scene = new Scene()
  const show = hankyuMarket(scene)
  show(pin('hankyuMarket'))
  scene.updateMatrixWorld(true)
  const cast = (a, b) => {
    const v = b.clone().sub(a),
      distance = v.length()
    return new Raycaster(a, v.normalize(), 0, distance).intersectObject(scene)[0]
  }
  for (const id of ['kimuraFruit', 'hankyuMarket']) {
    const { x, z } = pin(id)
    const roof = cast(new Vector3(x, -10.42, z), new Vector3(x, -6, z))
    assert.ok(roof && roof.point.y > -9.56, id)
  }
  for (const r of marketPlan.ramps)
    for (const ratio of [-0.76, 0, 0.76]) {
      const a = rampPoint(r, 0, r.w * ratio),
        b = rampPoint(r, r.length, r.w * ratio)
      for (const h of [0.63, 1.66, 1.95]) {
        const hit = cast(new Vector3(a.x, a.y + h, a.z), new Vector3(b.x, b.y + h, b.z))
        assert.ok(!hit, JSON.stringify([r.from, ratio, hit?.point]))
      }
    }
  const hall = scene.getObjectByName('Hankyu market B2')
  assert.ok(hall.visible)
  show(w.start)
  assert.equal(hall.visible, false)
})

test('The diagonal flight goes down to B2 without cutting a hole in the B1 ceiling', async () => {
  const { marketPlan } = await market()
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const scene = new Scene()
  wayfinding(scene)
  scene.updateMatrixWorld(true)
  const r = marketPlan.ramps.find((r) => Math.abs(r.dx) > 0.75)
  for (let d = 0.24; d < r.length; d += 0.56) {
    const p = rampPoint(r, d)
    const hit = new Raycaster(new Vector3(p.x, -3.92, p.z), new Vector3(0, 1, 0), 0, 3.63).intersectObject(
      scene,
    )[0]
    assert.ok(hit, JSON.stringify(p))
  }
})
