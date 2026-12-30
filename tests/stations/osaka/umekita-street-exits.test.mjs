import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { beltAt, beltCenter, localPoint, rampPoint } from '../../../src/core/world.ts'
import { atDestination } from '../../../src/core/map.ts'
import { umekitaFrame as frame } from '../../../src/stations/osaka/station/jrGateLayout.ts'
import { umekitaMachines } from '../../../src/stations/osaka/station/umekitaServiceLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const local = (p) => localPoint(0, 0, -frame.yaw, p.x - frame.x, p.z - frame.z)
const pt = (u, v, y = -6) => {
  const [x, z] = localPoint(frame.x, frame.z, frame.yaw, u, v)
  return { x, z, y }
}
const exits = w.ramps.filter((r) => {
  if (r.from.y !== -6 || r.to.y !== 0) return false
  const [u, v] = local(r.from)
  return u > 0 && u < 36 && v > -24 && v < 40
})
function stop(id) {
  const q = w.places.find((t) => t.id === id)
  assert.ok(q, id)
  assert.equal(w.walkY(q.x, q.y, q.z, 0.32), q.y, id)
  assert.ok(!w.paid(q), id)
  assert.ok(w.zone(q) === q, id)
  return q
}

test('Outside Umekita there are two street exits: the existing right-hand bank and the left fixed stair', () => {
  assert.equal(exits.length, 2)
  const one = exits.find((r) => r.moving),
    two = exits.find((r) => !r.moving)
  assert.ok(one && two)
  assert.deepEqual(one.from, { x: -173, y: -6, z: -159 })
  assert.deepEqual(one.to, { x: -158.2, y: 0, z: -169.2 })
  assert.ok(local(one.from)[1] > 0 && local(two.from)[1] < -16)
  assert.ok(local(two.to)[0] < local(two.from)[0], 'turn left from the underground corridor')
  assert.equal(beltAt(one, 0), 0)
  assert.equal(beltAt(one, beltCenter(one, -1)), -1)
  assert.equal(beltAt(one, beltCenter(one, 1)), 1)
  assert.equal(beltAt(two, 0.72), 0)
  for (const [i, r] of [one, two].entries()) {
    const lower = stop('umekitaExit' + (i + 1)),
      upper = stop('umekitaExit' + (i + 1) + 'Street')
    assert.equal(lower.y, -6)
    assert.equal(upper.y, 0)
    assert.ok(lower.aliases.includes(i ? '12-1' : '12-4'))
    assert.ok(upper.aliases.includes(i ? '12-1' : '12-4'))
    assert.ok(!atDestination(w, lower, upper))
    const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
    assert.ok(d(lower, r.from) < 1.89 && d(upper, r.to) < 1.89)
    for (let j = 0; j <= 50; j++) {
      const p = rampPoint(r, (r.length * j) / 50)
      assert.equal(w.paid(p), false)
      const y = w.walkY(p.x, p.y, p.z, 0.29)
      assert.ok(Math.abs(y - p.y) < 0.021, [r.from.x, j, p.x, p.z])
    }
  }
})

test('The north ground walk and the underground link run past the new stair, not into it', () => {
  for (const [u, v0, v1, y] of [
    [15.74, -30, -11, -6],
    [5.5, -16.72, -3.43, -6],
    [0.79, -24.1, -16.1, 0],
  ]) {
    for (let v = v0; v <= v1; v += 0.176) {
      const p = pt(u, v, y)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.31), p.y, [u, v, y])
      assert.ok(!w.paid(p))
    }
  }
  // The path to the SPACER locker goes under the upper flight.
  // Keep both sides open, also on the plaza above the concourse.
  for (const y of [-6, 0])
    for (const v of [-15.54, -20.08])
      for (let u = 2.45; u <= 16.8; u += 0.17) {
        const p = pt(u, v, y)
        assert.equal(w.walkY(p.x, p.y, p.z, 0.43), y, [u, v, y])
        assert.ok(!w.paid(p))
      }
  for (const id of [
    'umekitaOffice',
    ...umekitaMachines.map((t) => t.id),
    'umekitaLockerOutside',
    'umekitaBooth1',
    'umekitaBooth2',
    'greenPlaceLiftB1',
    'greenPlaceLift1',
  ])
    stop(id)
})

test('Both ramps work from the public hall and in reverse, while the Grand Green route stays on B1', async (t) => {
  const guide = await makeGuide(w, async (f) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url))),
  )
  t.after(guide.dispose)
  function walk(a, b) {
    const route = guide(b)(a)
    assert.ok(route.length > 1, a.id + ' to ' + b.id)
    for (const p of route) assert.ok(!w.paid(p))
    return route
  }
  for (const ref of [1, 2]) {
    const r = exits.find((r) => r.moving === (ref === 1))
    const bottom = stop('umekitaExit' + ref),
      top = stop('umekitaExit' + ref + 'Street')
    for (const path of [walk(bottom, top), walk(top, bottom)]) {
      const mid = rampPoint(r, r.length / 2)
      assert.ok(path.some((p) => Math.hypot(p.x - mid.x, p.z - mid.z) < r.w && Math.abs(p.y + 3) < 0.35))
    }
  }
  const booth = stop('umekitaLockerOutside'),
    ggo = stop('ggoLiftB1')
  for (const route of [walk(booth, ggo), walk(ggo, booth)]) for (const p of route) assert.equal(p.y, -6)
})

test('The public exits have independent yellow signs, return signs and two-sided glass at the street landing', async () => {
  const ctx = new Proxy({}, { get: (o, k) => o[k] ?? (k === 'measureText' ? () => ({ width: 64 }) : () => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { umekitaExitArt } = await import('../../../src/stations/osaka/station/umekitaExitArt.ts')
  const scene = new T.Scene(),
    show = umekitaExitArt(scene)
  scene.updateMatrixWorld(true)
  for (const r of exits) {
    const no = r.moving ? 1 : 2
    const all = [],
      glass = []
    show(r.from)
    scene.traverseVisible((m) => {
      const meta = m.material?.userData?.signMeta
      if (meta?.key.startsWith('umekita-street-' + no)) all.push(meta)
      if (m.material?.userData?.glazing) glass.push(m)
    })
    assert.ok(all.some((a) => a.texts.includes(no === 1 ? '12-4' : '12-1')))
    assert.ok(all.some((a) => a.texts.includes('うめきた地下口')))
    for (const s of [-1, 1]) {
      const q = rampPoint(r, r.length - 1.57, s * (r.w + 0.625))
      const ray = new T.Raycaster(new T.Vector3(q.x, 1.615, q.z), new T.Vector3(-s * r.dz, 0, s * r.dx), 0, 1.18)
      assert.ok(ray.intersectObjects(glass, false).length, 'missing exit ' + no + ' glass')
    }
    for (const p of [r.from, r.to]) {
      show(p)
      assert.ok(scene.getObjectByName('Umekita street ' + no).visible)
    }
  }
  show({ x: 180, y: 0, z: 20 })
  for (const n of [1, 2]) assert.ok(!scene.getObjectByName('Umekita street ' + n).visible)
})

test('The outdoor paving and dark guide strips stop at the actual stair cutout on all three sides', async () => {
  const ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { parkPaths } = await import('../../../src/stations/osaka/districts/umekita/parkPaving.ts')
  const root = new T.Scene()
  parkPaths(root)
  root.updateMatrixWorld(true)
  function stone(r, t, d) {
    const { x, z } = rampPoint(r, t, d)
    return new T.Raycaster(new T.Vector3(x, 0.7, z), new T.Vector3(0, -1, 0), 0, 0.73).intersectObject(root, true)
  }
  for (const r of exits) {
    for (const df of [-0.97, -0.56, 0, 0.56, 0.97])
      for (let i = 0; i < 19; i++) {
        const t = r.length * (0.02 + i / 19)
        assert.equal(stone(r, t, r.w * df).length, 0, 'hidden steps at ' + [r.from.x, t, df])
      }
  }
  const two = exits.find((r) => !r.moving)
  const apron = stone(two, 4, -two.w - 0.45)
  assert.ok(apron.length > 0, 'the adjacent walk must keep its stone finish')
  for (const { point, uv } of apron) {
    assert.ok(Math.abs(point.x / 3.2 - uv.x) < 0.00002)
    assert.ok(Math.abs(point.z / 3.2 - uv.y) < 0.00002)
  }
})
