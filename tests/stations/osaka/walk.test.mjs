import { controller } from '../../../src/core/controller.ts'
import * as osaka from '../../../src/stations/osaka/world.ts'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeGuide } from '../../../src/core/route.ts'
import { liftStep } from '../../../src/core/lift.ts'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
const { places, start, ramps, walkY } = osaka
import { platformAt, platforms, trackAt } from '../../../src/stations/osaka/rail/rail.ts'
import { inRing, rampPoint, along, beltDirections, beltCenter } from '../../../src/core/world.ts'
const place = (id) => places.find((p) => p.id === id)
test('Public landmark walks are on the transport map, not background labels', () => {
  for (const id of [
    'hepFive',
    'hepNavio',
    'skyBuilding',
    'skyGarden',
    'umekitaForest',
    'hirameki',
    'umekitaGreenPlace',
    'northPark',
    'grandGreenNorth',
  ]) {
    const p = place(id)
    assert.ok(p, id)
    assert.equal(walkY(p.x, p.y, p.z), p.y, id)
    assert.ok(!osaka.paid(p), id)
  }
  for (const [x, z] of [
    [-120, -444],
    [-90, -416],
  ])
    assert.equal(walkY(x, 0, z), undefined, 'water at ' + x)
})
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
  assert.equal(osaka.gates.length, 8)
  for (const g of osaka.gates) {
    const at = (x, z) => ({
      x: g.x + Math.cos(g.yaw) * x + Math.sin(g.yaw) * z,
      y: g.y,
      z: g.z + Math.cos(g.yaw) * z - Math.sin(g.yaw) * x,
    })
    for (let i = -4; i <= 4; i++) {
      const { x, y, z } = at(0, i * 1.62)
      assert.equal(walkY(x, y, z), undefined, g.name + ' ticket machine ' + i)
      if (i === 4) break
      const a = at(0, (i + 0.5) * 1.62)
      assert.equal(walkY(a.x, y, a.z), y, g.name + ' lane ' + i)
      assert.ok(osaka.ambience(a, 0).gate, g.name + ' chime')
    }
    assert.ok(!osaka.paid(at(g.sign * 2, 0.81)), g.name + ' public side')
    assert.ok(osaka.paid(at(-g.sign * 2, 0.81)), g.name + ' ticketed side')
  }
  for (const [x, z] of [
    [-37.6, -77],
    [-31.4, -77],
    [-25.2, -77],
    [-7.7, -141],
  ])
    assert.equal(walkY(x, 0, z), undefined, [x, z].join(','))
  const gate = (name) => osaka.gates.find((g) => g.name === name)
  assert.ok(gate('中央口').x < 0 && gate('中央口').sign === 1)
  assert.ok(gate('御堂筋口').x > 90 && gate('南口').x > 50)
  assert.ok(gate('西口').x < -166 && gate('桜橋口').z >= 30)
  assert.ok(gate('うめきた地下口').yaw > 0.35)
})
test('Fares, signs and audio follow the platform polygons, not straight bounding boxes', () => {
  assert.ok(osaka.paid(place('westTransfer')))
  for (const p of platforms) {
    const a = osaka.areas.find((a) => a.style === 'platform' && a.ring === p.points)
    assert.ok(a, p.number + ' platform shape')
    for (let x = p.from + 8; x < p.to - 6; x += 16) {
      const q = platformAt(p, x)
      assert.ok(osaka.paid(q) && inRing(a.ring, x, q.z), String(p.number))
    }
    const byPlatform = ramps.filter((r) => r.platform === p.number)
    assert.ok(byPlatform.length >= (p.y > 0 ? 4 : 2), 'island ' + p.number)
    if (p.y > 0) assert.ok(byPlatform.some((r) => r.to.y === 12))
  }
  for (const t of osaka.tracks) {
    for (const d of [-0.73 * t.halfLength, 0, 0.68 * t.halfLength]) {
      const a = trackAt(t, d, t.side * 3.15)
      assert.equal(osaka.zone(a).id, 'track' + t.number)
      assert.equal(osaka.ambience(a, 0).platform, t.number)
      const rail = trackAt(t, d)
      assert.equal(walkY(rail.x, t.y, rail.z), undefined)
    }
  }
  for (const p of osaka.queues) {
    assert.ok(osaka.paid(p))
    assert.equal(walkY(p.x, p.y, p.z, 0.35), p.y)
  }
  assert.ok(osaka.queues.length >= osaka.tracks.length * 2)
})
test('Rapier traverses every flight in all supported directions at walking and running speed', async (t) => {
  const c = await player(t)
  for (const fast of [false, true]) {
    if (fast) c.toggleRun()
    for (const r of ramps)
      for (const dir of r.direction ? [r.direction] : [1, -1]) {
        const side = r.paired ? (dir * r.w) / 2 : 0
        const a = rampPoint(r, dir > 0 ? 0 : r.length, side),
          b = rampPoint(r, dir > 0 ? r.length : 0, side)
        c.warp(a.x, a.y, a.z, Math.atan2(b.x - a.x, a.z - b.z))
        c.keys.add('KeyW')
        const speed = (fast ? 5.8 : 2.5) + (r.paired || r.direction ? 1.03 : 0)
        for (let i = 0; i < Math.ceil(((r.length + 1) * 60) / speed); i++) c.frame(1 / 60, i / 60)
        assert.ok(
          Math.abs(c.p.y - b.y) < 0.05 &&
            c.p.distanceTo(b) < 1.5 &&
            (c.p.x - b.x) * r.dx * dir + (c.p.z - b.z) * r.dz * dir > 0.15,
          JSON.stringify({ a, b, fast, stopped: c.p }),
        )
      }
  }
})
test('Both escalator belts can be boarded and exited past their newels', async (t) => {
  const c = await player(t)
  const blocked = []
  for (const r of ramps) {
    if (!r.moving) continue
    for (const direction of beltDirections(r)) {
      const side = beltCenter(r, direction)
      const from = rampPoint(r, direction > 0 ? -0.92 : r.length + 0.92, side)
      const start = direction > 0 ? r.from : r.to
      const end = direction > 0 ? r.to : r.from
      c.warp(from.x, start.y, from.z, Math.atan2(direction * r.dx, -direction * r.dz))
      c.keys.add('KeyW')
      for (let j = 0; j < Math.ceil(((r.length + 2.95) * 60) / 3.53); j++) c.frame(1 / 60, j / 60)
      const exit = along(r, c.p.x, c.p.z) - (direction > 0 ? r.length : 0)
      if (Math.abs(c.p.y - end.y) > 0.05 || direction * exit < 0.34)
        blocked.push({ start, end, stopped: c.p.toArray() })
    }
  }
  assert.deepEqual(blocked, [])
})
test('North approach has two side ascents and separate down escalators, not a straight 5F shortcut', async (t) => {
  const c = await player(t)
  assert.equal(osaka.zone(c.p).id, 'atriumPlaza')
  assert.ok(start.z <= -103 && start.x > 1 && Math.cos(c.yaw) < -0.9)
  const up = ramps.filter(
    (r) =>
      r.from.y === 6 &&
      r.to.y === 12 &&
      !r.platform &&
      Math.abs(r.from.x) < 30 &&
      r.from.z < -70 &&
      r.from.z > -105 &&
      r.moving,
  )
  const down = ramps.filter(
    (r) => r.from.y === 0 && r.to.y === 6 && r.to.z < -77 && r.to.z > -88 && Math.abs(r.to.x) < 20,
  )
  assert.equal(up.length, 2)
  assert.ok(
    ramps.some(
      (r) =>
        r.from.y === 6 && r.to.y === 12 && !r.moving && r.from.x < -21 && r.from.z < -80 && r.from.z > -105,
    ),
  )
  assert.deepEqual(
    osaka.clocks.map((c) => [c.x, c.z]),
    [
      [0, -24],
      [0, 24],
    ],
  )
  for (const [x, y, z] of [
    [13.7, 18, -24],
    [10.4, 18, -9],
    [-13.5, 18, 37.5],
    [15.85, 6, -76.5],
    [15.85, 0, -76.5],
  ])
    assert.equal(walkY(x, y, z), undefined)
  assert.equal(walkY(0, 18, 37.5), 18, 'between the four illuminated posts')
  assert.equal(down.length, 2)
  for (const [x, z] of [
    [-14.15, -82.4],
    [6.65, -82.4],
  ])
    assert.ok(down.some((r) => Math.hypot(x - r.to.x, z - r.to.z) < 1))
  c.toggleRun()
  c.keys.add('KeyW')
  for (let i = 0; i < 530; i++) c.frame(1 / 60, i / 60)
  assert.ok(c.p.y <= 6, 'the centre is an atrium, not a ramp')
  c.warp(start.x, start.y, start.z, 0)
  c.keys.add('KeyW')
  for (let i = 0; i < 560; i++) c.frame(1 / 60, i / 60)
  assert.equal(osaka.zone(c.p).id, 'grandFrontSouth')
})
test('Both Hankyu moving walkways follow their angled rails, opposite ways, without a movement key', async (t) => {
  const { movingWalk } = await import('../../../src/stations/osaka/districts/east/eastLayout.ts')
  assert.ok(movingWalk)
  const c = await player(t)
  const { x, z, yaw } = movingWalk
  for (const s of [-1, 1]) {
    c.warp(x + Math.cos(yaw) * s * 0.87, 0, z - Math.sin(yaw) * s * 0.87, 0)
    const start = c.p.clone()
    for (let i = 0; i < 120; i++) c.frame(1 / 60, i / 60)
    const delta = c.p.clone().sub(start)
    assert.ok(Math.abs(delta.length() - 1.66) < 0.04)
    assert.ok(delta.z * s > 1.3 && delta.x * s < -0.4)
  }
  assert.equal(osaka.walkY(x, 0, z), undefined)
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
    assert.ok(cam.position.y > a.y + 1, name + ' view should not drop to the floor')
    assert.ok(cam.getWorldDirection(new Vector3()).y > 0.95, name + ' a tower overhead must be visible')
  }
})
test('All navigation legs work on foot, with no public shortcut through a ticket gate', async (t) => {
  const c = await player(t)
  const guide = await makeGuide(osaka, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  function follow(a, b) {
    c.warp(a.x, a.y, a.z)
    const path = guide(b)(c.p.clone())
    assert.ok(path.length, a.id + ' to ' + b.id)
    for (let i = 1; i < path.length; i++) {
      const u = path[i - 1],
        v = path[i]
      if (Math.abs(v.y - u.y) > 0.45) {
        assert.ok(liftStep(osaka, u, v) && c.takeLift(v.y), a.id + ' to ' + b.id)
        for (let k = 0; k < 900 && c.ride; k++) c.frame(1 / 30, k / 30)
        assert.ok(!c.ride && c.p.distanceTo(v) < 0.05)
        continue
      }
      const n = Math.ceil(Math.hypot(v.x - u.x, v.z - u.z) / 0.095)
      for (let j = 0; j < n; j++) c.step((v.x - u.x) / n, (v.z - u.z) / n)
      assert.ok(c.p.distanceTo(v) < 0.18, JSON.stringify({ from: a.id, to: b.id, i, u, v, stopped: c.p }))
      if (!osaka.paid(a) && !osaka.paid(b)) assert.ok(!osaka.paid(v), b.id)
    }
  }
  for (const p of places) follow(start, p)
  for (const [a, b] of [
    ['tokiPlaza', 'hepFive'],
    ['westGate', 'skyBuilding'],
    ['skyBuilding', 'nuChayamachi'],
  ]) {
    follow(place(a), place(b))
    follow(place(b), place(a))
  }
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
