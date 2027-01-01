import { controller } from '../../../src/core/controller.ts'
import * as osaka from '../../../src/stations/osaka/world.ts'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeGuide } from '../../../src/core/route.ts'
import { liftStep } from '../../../src/core/lift.ts'
import { readFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { gunzipSync } from 'node:zlib'
import { Worker } from 'node:worker_threads'
const { places, start, ramps, walkY } = osaka
import { platformAt, platforms, trackAt } from '../../../src/stations/osaka/rail/rail.ts'
import { inRing, localPoint, rampPoint, along, beltDirections, beltCenter } from '../../../src/core/world.ts'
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
    for (const v of g.cabinets) {
      const { x, y, z } = at(0, v)
      assert.equal(walkY(x, y, z), undefined, g.name + ' ticket machine ' + v)
      assert.equal(osaka.ambience(at(0, v), 0).gate, false, g.name + ' no chime inside housing')
    }
    for (const gap of g.barriers) {
      const { x, y, z } = at(0, gap.v)
      assert.equal(walkY(x, y, z), undefined, g.name + ' closed partition')
      assert.equal(osaka.ambience(at(0, gap.v), 0).gate, false)
    }
    for (const { v } of g.passages) {
      const a = at(0, v)
      assert.equal(walkY(a.x, g.y, a.z, 0.35), g.y, g.name + ' lane ' + v)
      assert.ok(osaka.ambience(a, 0).gate, g.name + ' chime')
      assert.ok(!osaka.paid(at(g.sign * 2, v)), g.name + ' public side')
      assert.ok(osaka.paid(at(-g.sign * 2, v)), g.name + ' ticketed side')
    }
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
test('Each real ticket passage is traversable in both directions without changing lanes', async (t) => {
  const c = await player(t)
  const guide = await makeGuide(osaka, async (f) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url))),
  )
  t.after(guide.dispose)
  const failures = []
  for (const [x, goal] of [[-15.7, 'track7'], [-15.5, 'track7'], [-18.3, 'centralGate']]) {
    const p = { x, y: 0, z: -9.93 }
    assert.equal(walkY(x, 0, p.z, 0.34), 0)
    const route = guide(place(goal))(p)
    assert.ok(route.length > 1, 'offset entry ' + x)
    for (let j = 1; j < route.length && j <= 10; j++) {
      const a = route[j - 1], b = route[j]
      if (a.y !== 0 || b.y !== 0) break
      for (let i = 0; i <= 12; i++) {
        const u = a.x + (b.x - a.x) * i / 12, v = a.z + (b.z - a.z) * i / 12
        assert.equal(walkY(u, 0, v), 0, 'near ticket case ' + JSON.stringify({ u, v }))
      }
    }
  }
  for (const g of osaka.gates) {
    const at = (u, v) => {
      const [x, z] = localPoint(g.x, g.z, g.yaw, u, v)
      return { x, y: g.y, z }
    }
    for (const lane of g.passages) {
      for (const dir of [1, -1]) {
        const a = at(-2.1 * dir, lane.v)
        const b = at(2.1 * dir, lane.v)
        const path = guide(b)(a)
        for (const distance of [2.1, 0.36, -0.36]) {
          const current = at(-distance * dir, lane.v)
          const continued = guide(b)(current)
          assert.ok(continued.length, g.id)
          assert.ok(continued.every((q) =>
            Math.abs(localPoint(0, 0, -g.yaw, q.x - g.x, q.z - g.z)[1] - lane.v) < 0.2),
          `${g.id} lane ${lane.v} at ${distance}: guidance changed lanes between the cases`)
          assert.equal(continued.filter((q, i) => i && osaka.paid(q) !== osaka.paid(continued[i - 1])).length,
            Number(osaka.paid(current) !== osaka.paid(b)))
        }
        const gates = path.filter((p, i) => i && osaka.paid(path[i - 1]) !== osaka.paid(p))
        c.warp(a.x, a.y, a.z, Math.atan2(b.x - a.x, a.z - b.z))
        c.keys.add('KeyW')
        let last = osaka.paid(c.p)
        let changes = 0
        for (let i = 0; i < 102; i++) {
          c.frame(1 / 60, i / 60)
          const next = osaka.paid(c.p)
          if (next !== last) changes++
          last = next
        }
        if (c.p.distanceTo(b) > 0.19 || changes !== 1 || gates.length !== 1 ||
            Math.hypot(gates[0].x - b.x, gates[0].z - b.z) > 2.62) {
          failures.push([g.id, +lane.v.toFixed(2), dir, changes, gates.length, +c.p.distanceTo(b).toFixed(2)])
        }
      }
    }
  }
  assert.deepEqual(failures, [])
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
        const side = r.paired ? beltCenter(r, dir) : r.centerRail ? dir * r.w / 2 : 0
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
test('A red escalator end refuses reverse entry on foot and at a run; turning back cannot defeat the belt', async (t) => {
  const c = await player(t)
  const r37 = (await import('../../../src/stations/osaka/station/midoBeltsLayout.ts'))
    .escalatorBanks.find((b) => b.id === 37).ramps
  const cases = [...r37, ...osaka.westBanks.get(81), ...osaka.westBanks.get(82), osaka.centralBanks.get(33),
    ramps.find((r) => r.moving && !r.direction && !r.paired && r.from.y === -12)]
  for (const fast of [false, true]) {
    if (fast) c.toggleRun()
    for (const r of cases.filter(Boolean)) for (const d of beltDirections(r)) {
      const x = beltCenter(r, d)
      const end = d > 0 ? r.to : r.from
      const yaw = Math.atan2(-d * r.dx, d * r.dz)
      const a = rampPoint(r, d > 0 ? r.length + 1.01 : -1.01, x)
      c.warp(a.x, end.y, a.z, yaw)
      c.keys.add('KeyW')
      for (let j = 0; j < 60; j++) c.frame(1/30, j/30)
      assert.equal(c.p.y, end.y, JSON.stringify({fast, end, position: c.p}))
      const mid = rampPoint(r, r.length / 2, x)
      c.warp(mid.x, mid.y, mid.z, yaw)
      c.keys.add('KeyW')
      for (let j = 0; j < 30; j++) c.frame(1/30, j/30)
      assert.ok((along(r, c.p.x, c.p.z) - r.length / 2) * d > 0.85)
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
  const workers = Math.max(1, Math.min(12, availableParallelism()))
  const navBase = new URL('../../../public/stations/osaka/', import.meta.url).href
  const worldHref = new URL('../../../src/stations/osaka/world.ts', import.meta.url).href
  const routeHref = new URL('../../../src/core/route.ts', import.meta.url).href
  const workerCode = `
    import { parentPort, workerData } from 'node:worker_threads';
    import { readFile } from 'node:fs/promises';
    import { gunzipSync } from 'node:zlib';
    const osaka = await import(workerData.worldHref);
    const { makeGuide } = await import(workerData.routeHref);
    const guide = await makeGuide(osaka, async (url) =>
      gunzipSync(await readFile(new URL(url, workerData.navBase))),
    );
    try {
      const { places } = osaka;
      const paidFlags = places.map((p) => osaka.paid(p));
      for (let i = workerData.start; i < workerData.end; i++) {
        const a = places[i], pa = paidFlags[i];
        for (let j = 0; j < places.length; j++) {
          if (i === j) continue;
          const b = places[j];
          const path = guide(b)(a);
          if (!path.length) throw new Error(a.id + ' to ' + b.id);
          let crossings = 0, prev = osaka.paid(path[0]);
          for (let k = 1; k < path.length; k++) {
            const cur = osaka.paid(path[k]);
            if (cur !== prev) { crossings++; prev = cur; }
          }
          const expected = Number(pa !== paidFlags[j]);
          if (crossings !== expected) throw new Error(a.id + ' to ' + b.id + ' gate count: ' + crossings + ' !== ' + expected);
        }
      }
      parentPort.postMessage({ ok: true });
    } finally {
      guide.dispose();
    }
  `
  const chunk = Math.ceil(places.length / workers)
  await Promise.all(
    Array.from({ length: workers }, (_, idx) => {
      const s = idx * chunk,
        e = Math.min(places.length, s + chunk)
      if (s >= e) return Promise.resolve()
      return new Promise((resolve, reject) => {
        const w = new Worker(workerCode, {
          eval: true,
          workerData: { start: s, end: e, worldHref, routeHref, navBase },
          execArgv: ['--experimental-strip-types'],
        })
        w.once('message', resolve)
        w.once('error', reject)
        w.once('exit', (code) => {
          if (code !== 0) reject(new Error(`walk matrix worker exited with code ${code}`))
        })
      })
    }),
  )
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
