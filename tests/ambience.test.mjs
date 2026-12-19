import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as osaka from '../src/stations/osaka/world.ts'

test('Only a nearby gate or the actual adjacent train produces local audio cues', () => {
  assert.equal(typeof osaka.ambience, 'function')
  const t1 = osaka.tracks[0].firstDeparture
  const parked = osaka.ambience({ x: 1, y: 6, z: 44 }, t1 - 15)
  assert.equal(parked.platform, 1)
  assert.equal(parked.doors, 1)
  const leaving = osaka.ambience({ x: 1, y: 6, z: 44 }, t1 + 5)
  assert.equal(leaving.doors, 0)
  assert.ok(leaving.speed > 0)
  assert.ok(
    osaka.ambience(
      osaka.gates.find((g) => g.name === '中央口'),
      0,
    ).gate,
  )
  assert.equal(osaka.ambience({ x: 0, y: 6, z: -95 }, 0).platform, undefined)
  assert.equal(
    osaka.ambience(
      osaka.places.find((p) => p.id === 'track21'),
      0,
    ).platform,
    21,
  )
})
test('Surface changes, nearby cascades and directional vehicles stay local to the listener', () => {
  const source = osaka.streetMap
  source.vehicle = { x: 172, z: 40, speed: 9.7 }
  const feet = { x: 163, y: 0, z: 40 }
  const a = osaka.ambience(feet, 2, 0)
  assert.equal(a.floor, 'asphalt')
  assert.ok(a.traffic > 0.12 && a.trafficPan > 0.2)
  assert.ok(osaka.ambience(feet, 2, Math.PI).trafficPan < -0.2)
  assert.equal(osaka.ambience({ ...feet, y: -6 }, 2).traffic, 0)
  const falls = osaka.ambience({ x: -69, y: 0, z: -407 }, 0)
  assert.ok(falls.water > 0.6 && falls.traffic === 0)
  assert.equal(osaka.ambience({ x: -129, y: 0, z: -452 }, 0).water, 0)
  assert.equal(osaka.ambience(osaka.start, 0).water, 0)
  const t = osaka.places.find((p) => p.id === 'track5')
  assert.equal(osaka.ambience(t, 0).floor, 'platform')
  const ramp = osaka.ramps[0]
  assert.equal(osaka.ambience(ramp.from, 0).floor, 'steps')
  source.vehicle = undefined
})
