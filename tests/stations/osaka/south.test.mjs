import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import paths from '../../../public/stations/osaka/walkways.json' with { type: 'json' }
const pin = (id) => w.places.find((a) => a.id === id)
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('South Gate aligns the indoor cross passage with the clock court and outdoor footways', () => {
  for (const id of ['w330561968', 'w555438802', 'w1305504565', 'w496684904', 'w330561971', 'w330561972']) {
    const p = paths.paths.find((a) => a.id === id)
    for (let i = 1; i < p.points.length; i++) {
      const [x, z] = p.points[i - 1],
        [X, Z] = p.points[i]
      for (let j = 0; j <= 70; j++) {
        const u = x + ((X - x) * j) / 70,
          v = z + ((Z - z) * j) / 70
        assert.ok(Math.abs(w.walkY(u, p.y, v, 0.41) - p.y) < 0.01, id + ' ' + [u, v])
      }
    }
  }
  const q = pin('waterClock')
  assert.ok(q.y === 0 && q.x > 5 && q.z > 101 && q.z < 117, 'wall clock on the east of the plaza')
  assert.ok(w.ambience(q, 0).water > 0.12)
  assert.ok(pin('granvia')?.y === 0)
})
test('The central aisle is level around the exhibition, with one CROST bank behind the bell', async t => {
  // Both sides of the December installation meet the same flat arcade.
  for (const x of [-12.34, 3.69]) {
    for (let z = 60.2; z < 68; z += 0.12)
      assert.equal(w.walkY(x, 0, z, 0.45), 0, '1F bypass ' + [x, z])
  }
  for (const z of [60.88,62.9,67.35])
    for (let x = -12.34; x < 3.69; x += 0.12)
      assert.equal(w.walkY(x, 0, z, 0.45), 0, '1F cross-aisle ' + [x, z])
  for (let z = 67.35; z <= 100; z += 0.25) {
    const x = z < 85 ? -3.1 : -5.5
    assert.equal(w.walkY(x, 0, z, 0.41), 0, '1F at ' + z)
  }
  const guide = await makeGuide(w, async name => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const path = guide(pin('waterClock'))(pin('tabidachi'))
  assert.ok(path.length && path.every(p => p.y >= 0 && p.y <= 0.36 && !w.paid(p)))
  const stairs = w.ramps.filter(r => r.from.y === -6 && r.to.y === 0 && Math.abs(r.from.x) < 9 && r.from.z > 33 && r.from.z < 90)
  assert.equal(stairs.length, 3)
  assert.equal(stairs.filter(r => r.paired).length, 1)
  for (const r of stairs) assert.ok(r.to.z < pin('tabidachi').z)
  const connector = guide(pin('tabidachi'))(pin('crostSouthConnector'))
  assert.ok(connector.length && connector.every(p => !w.paid(p)))
})

test('The direct B1 escalator rises north to the 2F promenade and never opens at street level', async t => {
  const { escalator62: pair, escalator62Spec: spec } = await import('../../../src/stations/osaka/station/midoSouthDetailsLayout.ts')
  const { beltLanding } = await import('../../../src/core/world.ts')
  const src = pin('southGateEsc62B1'), dest = pin('southGateEsc62')
  assert.ok(pair.paired && pair.from.y === -6 && pair.to.y === 6 && pair.dz < -0.99)
  assert.ok(src.z > pair.from.z && dest.z < pair.to.z)
  assert.ok(beltLanding(pair, 1, false).x < pair.from.x, 'ascend on the left facing the station')
  assert.equal(w.walkY(pair.from.x, 0, spec.groundEnclosure.z), undefined)
  const guide = await makeGuide(w, async name => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const [a,b,d] of [[src,dest,1],[dest,src,-1]]) {
    const path = guide(b)(a)
    assert.ok(path.length && path.every(p => !w.paid(p)))
    assert.ok(path.some(p => Math.abs(p.y) < 0.4 && Math.abs(p.x - pair.from.x) < pair.w))
    assert.ok(path.every((p,i) => !i || (p.y-path[i-1].y)*d >= -0.001))
  }
})

test('The JP Tower and Midosuji decks meet a through 2F route even with closed shop backs', async (t) => {
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  for (const [a, b] of [
    ['granvia', 'waterClock'],
    ['waterClock', 'granvia'],
  ]) {
    const foyer = guide(pin(b))(pin(a))
    assert.ok(foyer.length && foyer.every((q) => q.y === 0 && !w.paid(q)))
  }
  for (const [a, b] of [
    ['southGate', 'kitteJapan'],
    ['kitteJapan', 'hanshinDeck'],
  ]) {
    const path = guide(pin(b))(pin(a))
    assert.ok(path.length)
    assert.ok(
      path.every((p) => p.y === 6 && !w.paid(p)),
      a + ' to ' + b + ' via another floor',
    )
    assert.ok(path.some((p) => p.x < -101 && p.z >= 98 && p.z < 111))
  }
})

test('The water wall is 6.5 by 3.9 metres and uses the common station minute, not a two-sided kiosk', async () => {
  const { waterFrame, waterCurtain } = await import('../../../src/stations/osaka/station/waterCurtain.ts')
  const scene = new T.Scene(),
    tick = waterCurtain(scene)
  scene.updateMatrixWorld()
  const shell = scene.getObjectByName('South Gate water clock')
  const dims = new T.Box3().setFromObject(shell).getSize(new T.Vector3())
  assert.ok(Math.abs(dims.x - 6.5) < 0.05 && Math.abs(dims.y - 3.9) < 0.09, dims.toArray())
  assert.ok(dims.z > 0.481 && dims.z < 1.8)
  const pinClock = pin('waterClock')
  assert.equal(w.walkY(waterFrame.x, 0, waterFrame.z), undefined)
  const curtain = shell.getObjectByName('Water curtain')
  assert.ok(curtain)
  for (const [time, expected] of [
    [0, '18:18'],
    [59.97, '18:18'],
    [60, '18:19'],
    [60 * 60 * 6, '00:18'],
  ]) {
    tick(time)
    assert.equal(curtain.userData.clock, expected)
    assert.equal(curtain.material.uniforms.seconds.value, time)
    assert.equal(curtain.visible, time < 6 * 3600)
  }
  for (const [minute, on] of [
    [341, true],
    [342, false],
    [701, false],
    [702, true],
    [1782, false],
  ]) {
    const time = minute * 60
    tick(time)
    assert.equal(curtain.visible, on, minute)
    assert.equal(w.ambience(pinClock, time).water > 0, on, minute)
  }
  assert.ok(
    new T.Raycaster(
      new T.Vector3(pinClock.x, 1.73, pinClock.z),
      new T.Vector3(0, 0, -1),
      0,
      12,
    ).intersectObject(curtain).length,
  )
})

test('Southern through routes clear storefronts and KITTE glass at knee and eye height', async () => {
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const { westDistrict } = await import('../../../src/stations/osaka/districts/west/west.ts')
  const scene = new T.Scene()
  southGate(scene)
  westDistrict(scene)
  scene.updateMatrixWorld(true)
  const clear = (x, y, z, X, Y, Z) => {
    const axis = new T.Vector3(X - x, Y - y, Z - z),
      len = axis.length()
    for (const h of [0.68, 1.64]) {
      const ray = new T.Raycaster(new T.Vector3(x, y + h, z), axis.clone().normalize(), 0, len)
      const hit = ray.intersectObject(scene)[0]
      assert.ok(!hit, JSON.stringify([[x, y, z], [X, Y, Z], hit?.point]))
    }
  }
  clear(-5.8, 0, 121.9, -5.5, 0, 96.5)
  clear(-44.2, 0, 110.9, 44.4, 0, 111.5)
  clear(-199, 6, 101.2, -199, 6, 91)
  clear(-193.9, 6, 101.2, -110.4, 6, 101.5)
  clear(-110.4, 6, 101.5, -63.9, 6, 113.6)
  clear(-63.9, 6, 113.6, 56.5, 6, 116.6)
  for (const r of w.ramps.filter(
    (r) => r.from.x >= -67 && r.from.x < 61 && r.from.z > 52 && r.from.z < 132,
  )) {
    const { x, y, z } = r.from
    for (const d of [-0.77, 0, 0.77]) {
      const dx = d * r.w * r.dz,
        dz = -d * r.w * r.dx
      clear(x + dx, y, z + dz, r.to.x + dx, r.to.y, r.to.z + dz)
    }
  }
})
test('Granvia forecourt reaches the lift hall; the original postal facade is solid on both galleries', async () => {
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const scene = new T.Scene()
  southGate(scene)
  scene.updateMatrixWorld(true)
  for (let z = 106.9; z > 86.8; z -= 0.18) {
    assert.equal(w.walkY(-35.3, 0, z, 0.55), 0, 'west entrance ' + z)
  }
  const ray = new T.Raycaster(new T.Vector3(-35.3, 1.53, 106.9), new T.Vector3(0, 0, -1), 0, 20)
  assert.equal(ray.intersectObject(scene).length, 0)
  assert.ok(scene.getObjectByName('Granvia lift lobby'))
  for (let x = -61.5; x <= -50.5; x += 0.19) assert.equal(w.walkY(x, 0, 78.5, 0.4), 0, 'taxi side ' + x)
  const westEntry = new T.Raycaster(new T.Vector3(-61.5, 1.59, 78.5), new T.Vector3(1, 0, 0), 0, 11)
  assert.equal(westEntry.intersectObject(scene).length, 0)
  for (const y of [6, 12])
    for (const x of [-224.74, -218.92, -213.1, -207.28]) {
      assert.equal(w.walkY(x, y, 81.41), undefined, 'overshoot at the KITTE facade')
    }
})
test('Hanging signs reverse lateral arrows and do not point travellers forward from both sides', async () => {
  const { board, hanging } = await import('../../../src/core/art.ts')
  const call = (arrow, opposite) => {
    const faces = []
    const b = {
      block() {},
      wall(x, y, z, w, h, yaw, m) {
        faces.push(m)
      },
    }
    hanging(b, 0, 3, 0, 'JR', 'Station', arrow, 0, 5, '#e4b82c', opposite)
    return faces
  }
  const expected = (arrow, jp = 'JR', en = 'Station') => board(jp, en, '#111e2a', '#fffdf3', '#e4b82c', arrow)
  const east = call('→')
  assert.equal(east[0], expected('←'))
  assert.equal(east[1], expected('→'))
  assert.equal(call('↑')[0], expected(''))
  assert.equal(call('↑', ['大阪', 'Osaka', '↑'])[0], expected('↑', '大阪', 'Osaka'))
})
test('Only the escalator and deck exits are open on the exposed South Gate upper floor', async () => {
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const scene = new T.Scene()
  southGate(scene)
  scene.updateMatrixWorld()
  for (const [x, z, dx, dz] of [
    [-34, 62.1, 0, -1],
    [14, 62.1, 0, -1],
    [45.3, 62.1, 0, -1],
    [50.3, 119.2, 0.35, 1],
  ]) {
    const hits = new T.Raycaster(
      new T.Vector3(x, 7.64, z),
      new T.Vector3(dx, 0, dz).normalize(),
      0,
      1.8,
    ).intersectObject(scene)
    assert.ok(
      hits.some((h) => h.object.material.transparent),
      JSON.stringify([x, z]),
    )
  }
})
