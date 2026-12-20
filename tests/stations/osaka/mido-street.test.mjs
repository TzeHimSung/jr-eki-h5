import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { beltCenter, rampPoint, contains, localPoint } from '../../../src/core/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
import { cityBays } from '../../../src/stations/osaka/city/forecourtLayout.ts'
const site = () => import('../../../src/stations/osaka/station/midoStreetLayout.ts')
const line = (id) => data.walkways.find((a) => a.id === 'w' + id)
function open(p, r = 0.355) {
  assert.ok(Math.abs(w.walkY(p.x, p.y, p.z, r) - p.y) < 0.001, JSON.stringify(p))
  assert.ok(!w.paid(p))
}
function approach(r, d, v) {
  const p = rampPoint(r, d, v)
  p.y = Math.max(r.from.y, Math.min(p.y, r.to.y))
  return p
}

test('The Hankyu crossing has two measured belts beside the stairs, not a staircase between the belts', () => {
  const banks = w.ramps.filter((r) => r.from.y === 0 && Math.hypot(r.from.x - 148, r.from.z - 46) < 6.3)
  assert.equal(banks.length, 2)
  const escalator = banks.find((r) => r.moving),
    stairs = banks.find((r) => !r.moving)
  assert.ok(escalator.paired && stairs)
  for (const id of [879781078, 879781079, 496684910]) {
    const { points, conveying } = line(id)
    const d = conveying === 'no' ? 0 : conveying === 'forward' ? 1 : -1
    const r = d ? escalator : stairs,
      lane = d ? beltCenter(r, d) : 0
    for (const [i, v] of [0, r.length].entries()) {
      const p = rampPoint(r, v, lane)
      assert.ok(Math.hypot(p.x - points[i][0], p.z - points[i][1]) < 0.115, [id, i])
    }
    for (const u of d ? [lane - 0.274, lane, lane + 0.274] : [-1.21, 0, 1.21])
      for (let i = -9; i <= 88; i++) open(approach(r, (r.length * i) / 80, u))
  }
})
test('The south apron reaches the road without blocking the crosswalk, the fixed stair, or bays 10 and 11', async () => {
  const { southColumns, screen, southExit } = await site()
  assert.ok(southColumns.length >= 2)
  assert.ok(
    screen.x > 152 &&
      screen.x < 159 &&
      screen.y > 5.68 &&
      screen.z > 41 &&
      screen.z < 47 &&
      Math.sin(screen.yaw) > 0.995,
  )
  for (const { x, z, w: span } of southColumns) {
    assert.equal(w.walkY(x, 0, z, 0.08), undefined)
    assert.ok(
      w.fixtures.some(
        (f) => f.y === 0 && contains(f, x, z, 0) && f.height > 3.1 && f.x1 - f.x0 >= span - 0.01,
      ),
    )
  }
  for (const z of [39.02, 39.68, 40.12]) {
    for (let x = 139; x < 156.6; x += 0.092) open({ x, y: 0, z })
  }
  for (const a of cityBays.filter((q) => q.number >= 10)) open({ ...a, y: 0 })
  const pin = w.places.find((p) => p.id === 'midoSouthExit')
  assert.ok(pin?.jp.includes('御堂筋南口') && Math.hypot(pin.x - southExit.x, pin.z - southExit.z) < 4)
  open(pin)
  for (const [x, z] of [
    [160.286, 49.63],
    [167, 44.62],
    [161, 59.15],
    [164.9, 50.6],
  ])
    assert.equal(w.walkY(x, 0, z, 0.05), undefined)
})

test('The forecourt, both stair approaches and the Hankyu footbridge stay on the public network', async (t) => {
  const { midoFlights } = await site()
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const pin = (id) => w.places.find((p) => p.id === id)
  for (const r of midoFlights)
    for (const dir of [-1, 1]) {
      const u = r.moving ? beltCenter(r, dir) : 0
      const base = approach(r, -1.474, u),
        top = approach(r, r.length + 1.443, u)
      for (const [start, end] of [
        [base, pin('midoSouthExit')],
        [top, base],
        [base, top],
        [base, pin('midosujiGate')],
        [top, pin('midoHorai')],
      ]) {
        const path = guide(end)(start)
        assert.ok(path.length && !path.some(w.paid), JSON.stringify([start, end]))
      }
    }
})

test('The two directions of Route 176 stop for the actual Hankyu crossing, independently of the bus junction', async () => {
  const { trafficModel, laneAt, signalState, project, masts } = await import(
    '../../../src/stations/osaka/city/traffic.ts'
  )
  const model = trafficModel(data)
  const poles = masts(data, model.lanes)
  for (const [name, ref, cross] of [
    ['176 North', 'n13789673291', 'n3375274227'],
    ['176 South', 'n13789673292', 'n3375274226'],
  ]) {
    const lane = model.lanes.find((q) => q.name === name)
    const control = lane.stops.find((p) => p.source === ref)
    assert.ok(control, ref)
    assert.ok(poles.some((p) => p.stop === control))
    const node = data.walkways.find((q) => q.id === cross)
    const setback = project(lane.points, node.x, node.z).s - control.s
    assert.ok(setback >= 9 && setback < 15, JSON.stringify([ref, setback]))
    assert.equal(control.phase, 0)
    if (name === '176 North') assert.ok(lane.stops.some((p) => p.source === 'n13962672030'))
  }
  const paused = new Set()
  for (let i = 1; i < 1650; i++) {
    const t = i / 10
    model.advance(t)
    if (signalState(1, t) !== 'green' || t % 66 < 35.5) continue
    for (const c of model.cars.filter((q) => q.lane.name.startsWith('176 '))) {
      const a = laneAt(c.lane, c.s)
      if (a.x < 152 || a.x > 195 || a.z < 10 || a.z > 70) continue
      const z = a.x < 176 ? 39.52 : 41.617
      const dist = Math.abs(a.z - z) - c.radius
      assert.ok(dist > 2.9, JSON.stringify([t, c.lane.name, c.kind, a]))
      if (c.speed < 0.2) paused.add(c.lane.name)
    }
  }
  assert.equal(paused.size, 2)
})

test('A tiled service pier supports the south end of the display, outside both walkways', async () => {
  const { pylon, screen } = await site()
  assert.ok(pylon && pylon.z > screen.z + 2.65 && pylon.width < 1.4 && pylon.height > 8.3)
  assert.equal(w.walkY(pylon.x, 0, pylon.z, 0.04), undefined)
  for (let i = 0; i < 32; i++) open({ x: 150.61 + i * 0.2, y: 0, z: 44.462 })
})

test('The colonnade follows w1344331874 past G, 11 and 10, and has a public route to both gates', async (t) => {
  const { eastCurb, dropOff } = await site()
  assert.ok(eastCurb && dropOff)
  assert.equal(dropOff.ref, 'G')
  const pole = data.walkways.find((p) => p.id === 'n7998621263')
  assert.ok(Math.hypot(pole.x - dropOff.x, pole.z - dropOff.z) < 0.01)
  for (let i = 0; i <= 280; i++) {
    const z = 38.5 - i * 0.306
    const x = 159.1 + ((38.5 - z) * 20.6) / 100.4
    assert.ok(Math.abs(eastCurb(z) - x) < 0.05)
    for (const u of [-0.54, 0, 0.54]) open({ x: x + u, y: 0, z })
  }
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const start = { x: 158.23, y: 0, z: -56.57 },
    end = { x: 158.36, y: 0, z: 37.411 }
  const waypoint = { x: eastCurb(-19), y: 0, z: -19 }
  for (const p of [start, end, waypoint]) open(p)
  for (const q of [start, end, ...cityBays.slice(9).map((p) => ({ ...p, y: 0 }))])
    for (const [a, b] of [
      [q, waypoint],
      [waypoint, q],
    ]) {
      const path = guide(b)(a)
      assert.ok(
        path.length && path.every((p) => p.x > 153 && !w.paid(p) && p.y === 0),
        JSON.stringify([a, b]),
      )
    }
})

test('Alighting G uses the surveyed platform reference but its sign foot rests on the sidewalk', async () => {
  const { streetPosts } = await import('../../../src/stations/osaka/city/streetPosts.ts')
  const { trafficModel } = await import('../../../src/stations/osaka/city/traffic.ts')
  const { eastCurb, dropOff } = await site()
  const mast = streetPosts(data, trafficModel(data).lanes).busStops.find((p) => p.id === dropOff.id)
  assert.ok(mast)
  assert.ok(Math.abs(mast.z - dropOff.z) < 0.15)
  assert.ok(mast.x < eastCurb(mast.z) - 1.25)
  for (const x of [-0.24, 0, 0.24])
    for (const z of [-0.19, 0.19]) {
      const [u, v] = localPoint(mast.x, mast.z, mast.yaw, x, z)
      assert.equal(w.surfaceAt(u, 0, v)?.style, 'sidewalk')
    }
  assert.ok(w.fixtures.some((f) => f.y === 0 && contains(f, mast.x, mast.z)))
})
