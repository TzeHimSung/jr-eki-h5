import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3, Box3 } from 'three'
import { visualProbe } from '../../../tools/clearance.mjs'
import { contains, indexAt, localPoint, onRamp, rampPoint } from '../../../src/core/world.ts'
import { floorplan } from '../../../src/kit/floorplan.ts'
import {
  barchica,
  barchicaFronts,
  barchicaStaff,
  barchicaTenants,
} from '../../../src/stations/osaka/districts/west/barchicaLayout.ts'

const approach = floorplan()
approach.at().stairs(6, -216.11, -70.37, -228.61, -70.37, 1.87, true)
const flights = [...approach.ramps, ...barchica.ramps]
const fixtures = indexAt(barchica.fixtures, (a) => a, 1.5)
const clear = (x, y, z, r = 0.42) =>
  barchica.areas.some((a) => a.y === y && !a.paid && contains(a, x, z)) &&
  !fixtures(x, z).some((f) => f.y === y && contains(f, x, z, r)) &&
  !flights.some((t) => (t.from.y === y || t.to.y === y) && onRamp(t, x, z, r))

test('BARCHICA03 leases on 15 December: 45 named shops, two empty shutters, no private address', () => {
  const numbers = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => i + a)
  const active = [
    301,
    303,
    304,
    305,
    306,
    ...numbers(401, 408),
    ...numbers(410, 421),
    ...numbers(501, 506),
    ...numbers(509, 522),
  ]
  assert.deepEqual(Object.keys(barchicaTenants).map(Number), active)
  assert.equal(barchicaTenants[513][0], '餃子酒飯 大阪王')
  assert.equal(barchicaTenants[511][0], '炭火焼鳥 鶏えん')
  assert.equal(barchicaTenants[407][0], 'だしとまき')
  assert.equal(barchicaTenants[303][0], 'TASCAフジマル食堂')
  const fronts = barchicaFronts.filter((f) => typeof f.use === 'number')
  assert.deepEqual(
    fronts.map((f) => f.use).sort((a, b) => a - b),
    [...active, 507, 508].sort((a, b) => a - b),
  )
  for (const { use, y } of fronts) assert.equal(y, 3 + 3 * Math.floor(use / 100), String(use))
  for (const ids of [
    [301, 303, 304],
    [306, 305],
    numbers(401, 408),
    numbers(410, 413),
    [421, 420, 419, 418, 417, 416],
    [522, ...numbers(501, 510)],
    [521, 520, 519, 518, 517, 516, 515],
  ]) {
    const positions = ids.map((id) => fronts.find((f) => f.use === id).x)
    assert.deepEqual(
      positions,
      [...positions].sort((a, b) => a - b),
      ids.join(),
    )
  }
})

test('Each escalator reaches a clear landing and a connected public aisle to every frontage', () => {
  assert.deepEqual(
    barchica.pins.map((p) => p.y),
    [12, 15, 18],
  )
  assert.deepEqual(
    barchica.ramps.map((r) => [r.from.y, r.to.y, r.moving]),
    [
      [12, 15, true],
      [15, 18, true],
    ],
  )
  for (const flight of flights) {
    const y = flight.to.y,
      start = rampPoint(flight, flight.length + 1.6)
    for (const s of [-0.75, 0, 0.75]) {
      for (const d of [1, 1.6, 2.5]) {
        const { x, z } = rampPoint(flight, flight.length + d, flight.w * s)
        assert.ok(clear(x, y, z, 0.65), [x, y, z].join())
      }
    }
    // Flood only walkable hall areas, not the stair apertures or leased interiors.
    const key = (x, z) => Math.round(x * 2) * 1000 + Math.round(z * 2)
    const reached = new Set(),
      queue = [[start.x, start.z]]
    for (const [x, z] of queue) {
      if (reached.has(key(x, z)) || !clear(x, y, z)) continue
      reached.add(key(x, z))
      queue.push([x + 0.5, z], [x - 0.5, z], [x, z + 0.5], [x, z - 0.5])
    }
    const check = (x, z, id) => {
      assert.ok(clear(x, y, z), id + ' blocked')
      assert.ok(reached.has(key(x, z)), id + ' isolated')
    }
    for (const p of barchica.pins.filter((p) => p.y === y)) {
      for (const lang of ['zh-CN', 'en']) assert.ok(p.name[lang] && p.info[lang] && p.jp)
      assert.ok(clear(p.x, y, p.z, 0.95), p.id)
      check(p.x, p.z, p.id)
    }
    for (const f of barchicaFronts.filter((f) => f.y === y && typeof f.use === 'number')) {
      check(...localPoint(f.x, f.z, f.yaw, 0, 1.08), f.use)
    }
    const next = barchica.ramps.find((r) => r.from.y === y)
    if (next) {
      const { x, z } = rampPoint(next, -1.6)
      check(x, z, 'onward flight ' + y)
    }
  }
})

test('Dining staff stay behind the counters and crowd lanes clear the occupied bays and stair holes', () => {
  for (const y of [12, 15, 18]) {
    assert.ok(barchica.lanes.some((a) => a[0] === y))
    assert.ok(barchicaStaff.some((s) => s.y === y && s.role === 'food'))
  }
  for (const { x, y, z } of barchicaStaff)
    assert.ok(fixtures(x, z).some((f) => f.y === y && contains(f, x, z)))
  for (const [y, x, z, X, Z] of barchica.lanes) {
    for (let i = 0; i <= 80; i++)
      assert.ok(clear(x + ((X - x) * i) / 80, y, z + ((Z - z) * i) / 80, 0.59), [x, y, z, i].join())
  }
})

const lettering = new Set()
const context = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (s) => lettering.add(s) : () => context) })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { barchicaArt } = await import('../../../src/stations/osaka/districts/west/barchica.ts')
const scene = new Scene(),
  update = barchicaArt(scene)
scene.updateMatrixWorld(true)
const ray = (x, y, z, dx, dy, dz, d) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize(), 0, d).intersectObject(scene)

test('The podium has three glazed storeys, local shop lettering, solid empty bays and a closed roof', () => {
  const bounds = new Box3().setFromObject(scene)
  assert.ok(Math.abs(bounds.max.y - 22.05) < 0.1 && bounds.min.y >= 11.81)
  assert.ok(
    bounds.min.x >= -305.94 && bounds.max.x <= -181 && bounds.min.z >= -85.56 && bounds.max.z <= -51.7,
  )
  for (const [name] of Object.values(barchicaTenants)) assert.ok(lettering.has(name), name)
  for (const f of barchicaFronts.filter((f) => [507, 508].includes(f.use))) {
    assert.ok(ray(f.x, 19.6, f.z + 0.7, 0, 0, -1, 1).some((hit) => !hit.object.material.transparent))
  }
  for (const y of [12, 15, 18]) {
    for (const [x, z, u, v] of [
      [-229, -79.2, 0, -1],
      [-241, -53, 0, 1],
      [-182, -70, 1, 0],
      [-305, -67, -1, 0],
    ]) {
      assert.ok(
        ray(x, y + 1.51, z, u, 0, v, 2.7).some((h) => h.object.material.transparent),
        [x, y, z].join(),
      )
    }
  }
  assert.ok(ray(-231, 20, -76, 0, 1, 0, 3).some((h) => Math.abs(h.point.y - 21.85) < 0.03))
  update({ x: -223, y: 18, z: -69 })
  let meshes = 0
  scene.traverseVisible((o) => {
    if (o.isMesh) meshes++
  })
  assert.ok(meshes > 0 && meshes < 200, 'unbatched units: ' + meshes)
  update({ x: 0, y: -6, z: 0 })
  scene.traverseVisible((o) => assert.ok(!o.isMesh))
})

test('No beam, soffit, sign or stock across either escalator lane or the public approaches', () => {
  for (const r of flights) {
    for (const offset of [-0.77, 0, 0.77])
      for (const h of [0.56, 1.59, 2.08]) {
        const a = rampPoint(r, 0, r.w * offset),
          dx = r.to.x - r.from.x,
          dy = r.to.y - r.from.y
        const hit = ray(a.x, a.y + h, a.z, dx, dy, 0, Math.hypot(dx, dy))[0]
        assert.ok(!hit, JSON.stringify([r.from, offset, h, hit?.point]))
      }
  }
  const audit = visualProbe(scene, update)
  for (const [y, x, z, X, Z] of [...barchica.lanes, [12, -216, -68.6, -197, -68.6]]) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.5)
    const p = (i) => ({ x: x + ((X - x) * i) / n, y, z: z + ((Z - z) * i) / n })
    for (let i = 1; i <= n; i++) audit.scan(p(i - 1), p(i), 'dining aisle')
  }
  for (const y of [12, 15, 18])
    for (let x = -296; x < -181; x += 0.4)
      for (let z = -85; z < -58; z += 0.4) {
        if (clear(x, y, z, 0.31)) audit.scan({ x, y, z }, { x, y, z }, 'clear floor')
      }
  assert.deepEqual([...audit.hits.values()], [])
})

test('The two lower galleries have lit ceiling rafts and the high 5F room has exposed services and twin round bars', () => {
  for (const [x, y, z, lo, hi] of [
    [-260, 12, -67, 2.27, 2.82],
    [-265, 15, -67.9, 2.27, 2.82],
    [-226, 18, -75.8, 3.22, 4.55],
  ]) {
    assert.ok(ray(x, y + lo, z, 0, 1, 0, hi - lo).length, [x, y, z].join())
  }
  for (const x of [-218.65, -214.35]) {
    for (const s of [-1, 1]) assert.ok(ray(x, 18.84, -69.18 + s * 2.67, 0, 0, -s, 0.77).length)
    assert.ok(barchicaStaff.some((p) => p.y === 18 && Math.hypot(p.x - x, p.z + 69.18) < 1.3))
  }
})

test('Printed noren stay in front of the timber lintel, and glazed island seats have a roof', () => {
  for (const id of [403, 407, 412, 505]) {
    const f = barchicaFronts.find((a) => a.use === id)
    const [x, z] = localPoint(f.x, f.z, f.yaw, 0.131, 0.49)
    const firstBox = (h) =>
      ray(x, f.y + h, z, -Math.sin(f.yaw), 0, -Math.cos(f.yaw), 0.61).find(
        (hit) => hit.object.geometry.type === 'BoxGeometry',
      )
    const lower = firstBox(1.95),
      upper = firstBox(2.34)
    assert.ok(
      lower && upper && lower.object === upper.object && lower.instanceId === upper.instanceId,
      id + ' partly hidden',
    )
  }
  assert.ok(ray(-250.43, 20.61, -66.27, 0, 1, 0, 0.64).length)
})

test('Osaka Oh serves dumplings, and the corner at Stand Fuji has a public-facing menu', () => {
  const oh = barchicaFronts.find((f) => f.use === 513)
  const [x, z] = localPoint(oh.x, oh.z, oh.yaw, -1.33, -0.84)
  assert.ok(ray(x, oh.y + 1.25, z, 0, -1, 0, 0.12).length)
  const turn = barchicaFronts[barchicaFronts.findIndex((f) => f.use === 406) + 1]
  const [a, c] = localPoint(turn.x, turn.z, turn.yaw, 0, 0.8)
  assert.ok(
    ray(a, turn.y + 1.39, c, -Math.sin(turn.yaw), 0, -Math.cos(turn.yaw), 0.8).some(
      (hit) => hit.object.material.map?.isCanvasTexture,
    ),
  )
})

test('Staff are visible above serving counters, BLUE YARD has a low stage and record racks', () => {
  for (const { x, y, z, yaw } of barchicaStaff) {
    const [a, b] = localPoint(x, z, yaw, 0, 2.49)
    const through = (h) =>
      ray(a, y + h, b, x - a, 0, z - b, 2.45).find((hit) => !hit.object.material.transparent)
    assert.ok(through(0.8) && !through(1.56), [x, y, z].join())
    for (const d of [-0.22, 0, 0.22]) {
      const [u, v] = localPoint(x, z, yaw, d, 0)
      assert.equal(ray(u, y + 0.07, v, 0, 1, 0, 1.91).length, 0, [x, y, z].join())
    }
  }
  assert.ok(ray(-197, 12.11, -70.8, 1, 0, 0, 1.3).length)
  assert.ok(ray(-206.47, 12.83, -64.5, 0, 0, 1, 1.01).length)
  assert.ok(ray(-193.24, 14.45, -65, 0, 1, 0, 0.38).length, 'pendants have timber soffits')
  const entry = barchicaFronts.find((f) => f.use === 522)
  assert.ok(ray(entry.x, 19.59, entry.z + 0.64, 0, 0, -1, 0.82).length, 'discreet entrance at unit 522')
})
