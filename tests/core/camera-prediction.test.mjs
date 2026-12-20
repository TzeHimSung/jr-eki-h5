import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, PerspectiveCamera } from 'three'
import { predictBoom, cameraBoom } from '../../src/core/boom.ts'

const ray = (a) => new Vector3(Math.sin(a), 0, Math.cos(a))
const origin = new Vector3()

test('anticipate a wall during rotation with bounded casts and never delay an immediate hit', () => {
  const wall = (p, dir, length) => (dir.x >= Math.sin(0.48) ? Math.min(1.35, length) : length)
  let count = 0
  const look = predictBoom((...args) => {
    count++
    return wall(...args)
  })
  const retract = cameraBoom(new PerspectiveCamera(56, 16 / 9, 0.065, 100))
  let prior = 4.85
  let began = false
  for (let i = 0; i < 14; i++) {
    const t = i / 30,
      dir = ray(t * 1.9)
    count = 0
    const requested = look(origin, dir, 4.85, t, 0)
    const actual = retract(wall, origin, dir, requested, false)
    if (t * 1.9 < 0.48 && actual < 4.85) began = true
    assert.ok(count <= 4)
    assert.ok(actual <= wall(origin, dir, 4.85))
    assert.ok(prior - actual < 1, 'camera should start retracting before impact')
    prior = actual
  }
  assert.ok(began)
  assert.equal(prior, 1.35)
  assert.equal(
    retract(() => 0.33, origin, ray(0), 4.85, false),
    0.33,
  )
})

test('do not carry motion across a reset, pause, large turn or an abrupt reversal', () => {
  let queries = 0
  const look = predictBoom(() => {
    queries++
    return 0.2
  })
  const run = (angle, time, revision = 0) => look(origin, ray(angle), 4.85, time, revision)
  assert.equal(run(0, 0), 4.85)
  assert.equal(run(0, 0.03), 4.85)
  assert.equal(run(0.06, 0.03), 4.85)
  assert.equal(run(0.1, 0.6), 4.85)
  assert.equal(run(0.2, 0.63, 1), 4.85)
  assert.equal(run(2.7, 0.66, 1), 4.85)
  assert.equal(queries, 0)
  assert.ok(run(2.76, 0.69, 1) < 4.85)
  queries = 0
  assert.equal(run(2.71, 0.72, 1), 4.85)
  assert.equal(queries, 0)
})

test('translation and yaw wrapping use current motion without mutating the input or lengthening the arm', () => {
  const calls = []
  const look = predictBoom((p, n, d) => {
    calls.push([p.clone(), n.clone(), d])
    return d
  })
  look(origin, ray(Math.PI - 0.03), 4.85, 1, 0)
  const p = new Vector3(0.1, 0, 0),
    dir = ray(-Math.PI + 0.03)
  assert.equal(look(p, dir, 4.85, 1.04, 0), 4.85)
  assert.ok(calls.length > 0 && calls.length <= 4)
  for (const [a, n, d] of calls) {
    assert.ok(a.x > p.x && a.x <= 0.626)
    assert.ok(n.x < dir.x)
    assert.ok(Math.abs(n.length() - 1) < 1e-8)
    assert.ok(d > 0 && d < 4.85)
  }
  assert.deepEqual(p.toArray(), [0.1, 0, 0])
  assert.ok(dir.equals(ray(-Math.PI + 0.03)))
  calls.length = 0
  assert.equal(look(new Vector3(0.18, 0, 0), dir, 1.4, 1.08, 0), 1.4)
  assert.ok(calls.length > 0)
})
