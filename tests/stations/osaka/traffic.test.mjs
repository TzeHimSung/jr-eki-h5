import { test } from 'node:test'
import assert from 'node:assert/strict'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
import * as w from '../../../src/stations/osaka/world.ts'
import { onRamp } from '../../../src/core/world.ts'
import * as spatial from '../../../src/core/world.ts'
import { fleet, laneAt, trafficModel, signalState } from '../../../src/stations/osaka/city/traffic.ts'
import * as traffic from '../../../src/stations/osaka/city/traffic.ts'

test('Crossings and moving traffic are based on surveyed approaches, not straight stand-in streets', () => {
  const { lanes } = trafficModel(data)
  assert.ok(data.crosswalks.length >= 165)
  assert.ok(lanes.length >= 6)
  for (const lane of lanes) {
    assert.ok(lane.length > 680, lane.name)
    for (let i = 1; i < lane.path.length; i++) {
      const a = lane.path[i - 1],
        b = lane.path[i]
      assert.ok(b.s > a.s)
      assert.ok(Math.hypot(b.x - a.x, b.z - a.z) < 26)
    }
    assert.ok(lane.stops.length > 0, lane.name)
    assert.ok(lane.stops.every((s) => s.source.startsWith('n')))
  }
  const north = lanes.find((a) => a.name === '176 North'),
    south = lanes.find((a) => a.name === '176 South')
  const crossing = (a) => a.path.find((p) => p.z < -135 && p.z > -210)
  for (const a of [north, south]) {
    const p = crossing(a)
    const b = laneAt(a, p.s)
    assert.ok(Math.abs(Math.cos(b.yaw)) > 0.85)
    const dx = b.x - p.x,
      dz = b.z - p.z
    assert.ok(dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw) > 1.1)
  }
  assert.ok(Math.cos(laneAt(north, crossing(north).s).yaw) < 0)
  assert.ok(Math.cos(laneAt(south, crossing(south).s).yaw) > 0)
})
test('Station road stays west of Sakura, outside the West Gate, with two real crossings', () => {
  for (const z of [-29, 3, 21]) {
    assert.ok(!w.paid({ x: -163, y: 0, z }))
    assert.equal(w.walkY(-162, 0, z), undefined)
  }
  for (const [x, z] of [
    [-173, 42.5],
    [-158, 42.7],
    [-158, -80.4],
    [177, 40.9],
  ]) {
    assert.equal(w.walkY(x, 0, z), 0)
    assert.ok(!w.paid({ x, y: 0, z }))
  }
  assert.equal(w.walkY(174, 0, -11), undefined)
  for (const r of w.ramps.filter((r) => r.from.y === 0 && r.platform))
    for (let z = -58; z <= 42; z += 2) {
      for (const x of [-162, -151]) assert.ok(!onRamp(r, x, z, 2))
    }
})
test('Traffic brakes before a red and resumes on green, never reversing or overtaking the next vehicle', () => {
  const m = trafficModel(data)
  let stopped = false,
    resumed = false
  for (let i = 0; i < 1200; i++) {
    const t = i / 10
    const before = m.cars.map((c) => c.s)
    m.advance(t)
    assert.ok(signalState(0, t) !== 'green' || signalState(1, t) !== 'green')
    for (const [j, c] of m.cars.entries()) {
      const gap = ((c.lead.s - c.s + c.lane.length) % c.lane.length) - c.radius - c.lead.radius
      assert.ok(gap > 0.4, c.lane.name + ' ' + gap)
      assert.ok((c.s - before[j] + c.lane.length) % c.lane.length < 1.9)
      for (const stop of c.lane.stops) {
        const d = stop.s - c.s - c.radius
        if (signalState(stop.phase, t) === 'red') {
          if (d >= 0 && d < 1.85 && c.speed < 0.1) stopped = true
          if (before[j] + c.radius <= stop.s) assert.ok(d >= -1e-7)
        } else if (d < 0 && d > -1.6 && c.speed > 0.7) resumed = true
      }
    }
  }
  assert.ok(stopped && resumed)
})
test('No drive intersects a paid hall, a fixed obstacle or the visible base of a city building', () => {
  const { lanes } = trafficModel(data)
  const { contains, indexAt } = spatial
  const near = indexAt(
    [...w.obstacles, ...w.fixtures, ...w.buildings].filter((f) => f.y >= 0 && f.y < 3.1),
    (a) => a,
    2,
  )
  for (const lane of lanes)
    for (let s = 0; s < lane.length; s += 1.3) {
      const p = laneAt(lane, s)
      if (Math.hypot(p.x, p.z) > 565) continue
      assert.ok(!w.paid({ ...p, y: 0 }), lane.name + ' station gate')
      const hit = near(p.x, p.z).find((f) => contains(f, p.x, p.z, 1.2))
      assert.ok(!hit, JSON.stringify([lane.name, p, hit?.x0, hit?.z0]))
    }
})
test('Vehicle footprints remain separate through merges, bends and crossing junctions', () => {
  const model = trafficModel(data)
  const travel = model.cars.map(() => 0)
  function separated(a, b) {
    if (Math.abs(a.x - b.x) > 12 || Math.abs(a.z - b.z) > 12) return true
    const u = b.x - a.x,
      v = b.z - a.z
    const c = Math.abs(a.c * b.c + a.s * b.s),
      s = Math.abs(a.c * b.s - b.c * a.s)
    return (
      Math.abs(u * a.c - v * a.s) >= a.w + b.w * c + b.d * s ||
      Math.abs(u * a.s + v * a.c) >= a.d + b.d * c + b.w * s ||
      Math.abs(u * b.c - v * b.s) >= b.w + a.w * c + a.d * s ||
      Math.abs(u * b.s + v * b.c) >= b.d + a.d * c + a.w * s
    )
  }
  for (let i = 0; i < 1321; i++) {
    model.advance(i * 0.1)
    const poses = model.cars.map((car, k) => {
      travel[k] += car.speed * 0.1
      const p = laneAt(car.lane, car.s)
      return { ...p, s: Math.sin(p.yaw), c: Math.cos(p.yaw), w: fleet[car.kind][0] / 2, d: car.radius }
    })
    for (let j = 0; j < poses.length; j++)
      for (let k = 0; k < j; k++)
        if (!separated(poses[j], poses[k])) {
          assert.fail(
            JSON.stringify([i * 0.1, model.cars[j].lane.name, model.cars[k].lane.name, poses[j], poses[k]]),
          )
        }
  }
  assert.ok(Math.min(...travel) > 62, 'a junction did not release its queue: ' + Math.min(...travel))
})
test('Signal poles are outside adjacent moving lanes and painted markings follow dogleg crossings', () => {
  const { lanes } = trafficModel(data)
  const masts = traffic.masts(data, lanes)
  assert.ok(masts.length >= 31)
  for (const { sx, sz } of masts)
    for (const lane of lanes) {
      const s = traffic.project(lane.points, sx, sz).s,
        q = laneAt(lane, s)
      assert.ok(Math.hypot(q.x - sx, q.z - sz) > 2.2, [lane.name, sx, sz].join())
    }
  assert.ok(!traffic.poleClear(lanes, -13.394, -318.439))
  const dogleg = data.crosswalks.find((a) => a.id === 'w1320007642')
  const stripes = traffic.crosswalkPaint(dogleg.points)
  assert.ok(stripes.some((a) => Math.hypot(a.x + 178, a.z + 87.7) < 0.54))
  for (const a of stripes) assert.ok(traffic.project(dogleg.points, a.x, a.z).distance < 0.002)
})
test('A pedestrian who takes another small step at the stop line still has priority', () => {
  const m = trafficModel(data)
  const p = { x: -165.27, y: 0, z: 42.6 }
  m.advance(7.35, p)
  const taxi = m.cars.find(
    (c) => c.lane.name === 'Umeda North' && c.speed < 0.1 && Math.abs(laneAt(c.lane, c.s).z - 46.28) < 0.4,
  )
  assert.ok(taxi)
  const s = taxi.s
  p.z += 0.04
  m.advance(9.35, p)
  assert.equal(taxi.s, s)
  m.advance(11.35, { ...p, x: p.x - 8 })
  assert.ok(taxi.s > s)
})
