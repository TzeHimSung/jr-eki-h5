import { controller } from '../src/core/controller.ts'
import * as osaka from '../src/stations/osaka/world.ts'
import { Group, PerspectiveCamera } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeGuide } from '../src/core/route.ts'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
const { places, start, ramps, walkY } = osaka
const place = (id) => places.find((p) => p.id === id)
const player = async (t) => {
  const c = await controller({ root: new Group(), animate() {} }, new PerspectiveCamera(), osaka)
  t.after(() => c.dispose())
  return c
}
test('Running is a persistent mode, not a held movement key', async (t) => {
  const c = await player(t)
  assert.equal(c.running, false)
  function advance() {
    c.warp(start.x, start.y, start.z)
    c.keys.add('KeyW')
    for (let i = 0; i < 60; i++) c.frame(1 / 60, i / 60)
    return c.p.z - start.z
  }
  assert.ok(advance() < 2.6)
  c.toggleRun()
  c.reset()
  assert.equal(c.running, true)
  assert.ok(advance() > 5)
  c.toggleRun()
  assert.ok(advance() < 2.6)
})
test('All tracks including B2 have distinct waiting spots; track beds are excluded', () => {
  assert.ok(osaka.floorNames.includes('B2'))
  assert.equal(places.filter((p) => p.id.startsWith('track')).length, 15)
  for (const p of places) assert.equal(walkY(p.x, p.y, p.z), p.y, p.id)
  for (const t of osaka.tracks) assert.equal(walkY(t.x, t.y, t.z), undefined, t.number)
})
test('The south and Eki Marche gate lanes are open, but not their housings or the north pier bases', () => {
  for (const id of ['southTicketGate', 'ekiMarcheGate']) assert.ok(place(id), id)
  for (const [x, z] of [
    [-37.6, -77],
    [-31.4, -77],
    [-25.2, -77],
    [-14, -320],
    [-24, 0],
    [36, 46],
  ])
    assert.equal(walkY(x, 0, z), undefined, [x, z].join(','))
  for (const [x, z] of [
    [-24, 0.81],
    [36.81, 46],
  ])
    assert.equal(walkY(x, 0, z), 0)
})
test('Rapier can climb and descend every flight at walking and running speed', async (t) => {
  const c = await player(t)
  for (const fast of [false, true]) {
    if (fast) c.toggleRun()
    for (const r of ramps)
      for (const dir of [1, -1]) {
        const a = dir > 0 ? r.from : r.to,
          b = dir > 0 ? r.to : r.from
        c.warp(a.x, a.y, a.z, Math.atan2(b.x - a.x, a.z - b.z))
        c.keys.add('KeyW')
        for (let i = 0; i < Math.ceil(((r.length + 1) * 60) / (fast ? 5.8 : 2.5)); i++)
          c.frame(1 / 60, i / 60)
        assert.ok(
          Math.abs(c.p.y - b.y) < 0.05 &&
            c.p.distanceTo(b) < 1.5 &&
            (c.p.x - b.x) * r.dx * dir + (c.p.z - b.z) * r.dz * dir > 0.15,
          JSON.stringify({ a, b, fast, stopped: c.p }),
        )
      }
  }
})
test('North plaza faces the station, turning around heads toward Grand Front', async (t) => {
  const c = await player(t)
  assert.equal(osaka.zone(c.p).id, 'atriumPlaza')
  assert.equal(c.yaw, Math.PI)
  c.toggleRun()
  for (const dir of [1, -1]) {
    c.warp(start.x, start.y, start.z, dir > 0 ? Math.PI : 0)
    c.keys.add('KeyW')
    for (let i = 0; i < 60 * 13; i++) c.frame(1 / 60, i / 60)
    assert.equal(osaka.zone(c.p).id, dir > 0 ? 'tokiPlaza' : 'grandFrontSouth')
  }
})
test('Looking up never puts the camera below a floor with a staircase opening', async (t) => {
  const cam = new PerspectiveCamera()
  const c = await controller({ root: new Group(), animate() {} }, cam, osaka)
  t.after(() => c.dispose())
  for (const name of ['atriumPlaza', 'track1', 'track21', 'northSouthBridge', 'hankyuStation']) {
    const a = place(name)
    c.warp(a.x, a.y, a.z, Math.PI / 2)
    c.turn(0, -700)
    for (let j = 0; j < 90; j++) c.frame(1 / 60, j / 60)
    assert.ok(cam.position.y > a.y + 0.15, name)
  }
})
test('All navigation legs work on foot, with no public shortcut through a ticket gate', async (t) => {
  const c = await player(t)
  const guide = await makeGuide(osaka, async (url) =>
    gunzipSync(await readFile(new URL('../public/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  function follow(a, b) {
    c.warp(a.x, a.y, a.z)
    const path = guide(b)(c.p.clone())
    assert.ok(path.length, a.id + ' to ' + b.id)
    for (let i = 1; i < path.length; i++) {
      const u = path[i - 1],
        v = path[i]
      const n = Math.ceil(Math.hypot(v.x - u.x, v.z - u.z) / 0.095)
      for (let j = 0; j < n; j++) c.step((v.x - u.x) / n, (v.z - u.z) / n)
      assert.ok(c.p.distanceTo(v) < 0.18, JSON.stringify({ from: a.id, to: b.id, i, u, v, stopped: c.p }))
      if (!osaka.paid(a) && !osaka.paid(b)) assert.ok(!osaka.paid(v), b.id)
    }
  }
  for (const p of places) follow(start, p)
  const trip = [
    'atriumPlaza',
    'bridgeGate',
    'track1',
    'track2',
    'westGate',
    'track21',
    'umekitaGate',
    'grandFrontSouth',
  ]
  for (let i = 1; i < trip.length; i++) follow(place(trip[i - 1]), place(trip[i]))
  const all = places.filter((p) => p.id.startsWith('track'))
  for (const a of places)
    for (const b of places) {
      if (a === b) continue
      const path = guide(b)(a)
      assert.ok(path.length, a.id + ' to ' + b.id)
      const crossings = path.filter((p, j) => j > 0 && osaka.paid(p) !== osaka.paid(path[j - 1])).length
      assert.equal(crossings, Number(osaka.paid(a) !== osaka.paid(b)), a.id + ' to ' + b.id + ' gate count')
    }
  for (const a of all.filter((a) => a.y < 0)) {
    const b = place('southTicketGate')
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      follow(from, to)
    }
  }
})
