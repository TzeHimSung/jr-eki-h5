import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import {
  tracks,
  trainState,
  clockText,
  doorCenters,
  trackFrame,
  ropePosts,
  barrierExtent,
  headlightEnd,
} from '../src/stations/osaka/rail.ts'

test('Osaka has 11 elevated and 4 underground tracks, each facing its island', () => {
  assert.deepEqual(
    tracks.map((t) => t.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 21, 22, 23, 24],
  )
  for (const t of tracks) {
    const underground = t.number >= 21
    assert.equal(t.y, underground ? -12 : 6)
    assert.equal(t.axis, underground ? 'z' : 'x')
    assert.equal(t.halfLength, underground ? 120 : 150)
    assert.equal(t[t.axis], underground ? -160 : 0)
    const center = underground
      ? [-134, -150][Math.floor((t.number - 21) / 2)]
      : [42, 26, 10, -6, -22, -38][Math.floor((t.number - 1) / 2)]
    assert.equal((underground ? t.x : t.z) + 6 * t.side, center)
  }
})

test('safety barriers and boarding positions match each train formation', () => {
  const numbers = (kind) => tracks.filter((t) => t.barrier === kind).map((t) => t.number)
  assert.deepEqual(numbers('sliding'), [1, 2, 6, 7])
  assert.deepEqual(numbers('rope'), [5, 8])
  assert.deepEqual(numbers('screen'), [21])
  for (const t of tracks) {
    const centers = doorCenters(t)
    assert.equal(centers.length, t.cars * t.doors.length)
    if (t.barrier === 'sliding') assert.equal(t.doors.length, t.number <= 2 ? 3 : 4)
    for (const [i, x] of centers.entries()) {
      assert.ok(Math.abs(x) + 1 < t.halfLength)
      if (i) assert.ok(x - centers[i - 1] > 3)
    }
  }
})

test('both orientations align the train doorway and platform aperture at each stop', () => {
  for (const t of tracks) {
    const { yaw, side } = trackFrame(t)
    const cross = t.axis === 'x' ? 'z' : 'x'
    for (const x of doorCenters(t)) {
      const center = (z) => new Vector3(x, 0, side * z).applyAxisAngle(new Vector3(0, 1, 0), yaw)
      const train = center(1.45)
      const gate = center(1.8)
      assert.ok(Math.abs(train[t.axis] - x) < 1e-6)
      assert.ok(Math.abs(gate[t.axis] - x) < 1e-6)
      assert.ok(Math.abs(train[cross] - t.side * 1.45) < 1e-6)
      assert.ok(Math.abs(gate[cross] - t.side * 1.8) < 1e-6)
    }
  }
})

test('rope posts stay between boarding positions, and the glass wall covers all of track 21', () => {
  for (const t of tracks.filter((t) => t.barrier === 'rope')) {
    const posts = ropePosts(t)
    assert.equal(posts[0], -barrierExtent(t))
    assert.equal(posts.at(-1), barrierExtent(t))
    for (const x of doorCenters(t)) {
      const nearest = Math.min(...posts.map((p) => Math.abs(p - x)))
      assert.ok(nearest > 1.2 && nearest < 5, 'obstructed doorway on track ' + t.number + ' at ' + x)
    }
  }
  const screen = tracks.find((t) => t.number === 21)
  assert.equal(barrierExtent(screen), screen.halfLength)
})

test('turning trains switch headlights during dwell, never while arriving or departing', () => {
  for (const t of tracks) {
    const first = t.firstDeparture
    const incoming = t.stock === 'east' ? -t.direction : t.direction
    assert.equal(headlightEnd(t, first - 39), incoming)
    assert.equal(headlightEnd(t, first - 29), incoming)
    assert.equal(headlightEnd(t, first - 6), t.direction)
    assert.equal(headlightEnd(t, first + 2), t.direction)
  }
})

test('platform clock and next departure roll over on the same simulation clock', () => {
  assert.equal(clockText(0), '18:18')
  assert.equal(clockText(59.99), '18:18')
  assert.equal(clockText(60), '18:19')
  assert.equal(clockText(342 * 60), '00:00')
  for (const t of tracks) {
    const departure = trainState(t, 0).departure
    assert.ok(departure > 0)
    assert.equal(trainState(t, departure - 0.01).departure, departure)
    assert.equal(trainState(t, departure - 1).doors, 0)
    assert.equal(trainState(t, departure - 8).doors, 1)
    assert.equal(trainState(t, departure + 1).phase, 'depart')
    assert.equal(trainState(t, departure + 1).departure, departure + t.period)
  }
})

test('trains brake to the berth, open only when stopped, then accelerate away', () => {
  for (const t of tracks) {
    const phases = new Set()
    let previous = trainState(t, 0)
    let opening = false
    let closing = false
    for (let time = 0.25; time <= t.period; time += 0.25) {
      const s = trainState(t, time)
      phases.add(s.phase)
      assert.ok(s.doors >= 0 && s.doors <= 1)
      if (s.doors > 0) {
        assert.equal(s.phase, 'stopped')
        assert.equal(s.offset, 0)
        assert.equal(s.speed, 0)
      }
      if (s.doors > 0 && s.doors < 1) {
        opening ||= s.doors > previous.doors
        closing ||= s.doors < previous.doors
      }
      if (s.phase === 'approach' && previous.phase === s.phase) {
        assert.ok(s.speed < previous.speed && Math.abs(s.offset) < Math.abs(previous.offset))
      }
      if (s.phase === 'depart' && previous.phase === s.phase) {
        assert.ok(s.speed > previous.speed && t.direction * (s.offset - previous.offset) > 0)
      }
      previous = s
    }
    assert.deepEqual(phases, new Set(['approach', 'stopped', 'depart', 'away']))
    assert.ok(opening && closing)
  }
})
