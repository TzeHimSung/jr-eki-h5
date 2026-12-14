import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as osaka from '../src/stations/osaka/world.ts'

test('Only a nearby gate or the actual adjacent train produces local audio cues', () => {
  assert.equal(typeof osaka.ambience, 'function')
  const parked = osaka.ambience({ x: 1, y: 6, z: 44 }, 0)
  assert.equal(parked.platform, 1)
  assert.equal(parked.doors, 1)
  const leaving = osaka.ambience({ x: 1, y: 6, z: 44 }, 24)
  assert.equal(leaving.doors, 0)
  assert.ok(leaving.speed > 0)
  assert.ok(osaka.ambience({ x: 10, y: 0, z: 0.2 }, 0).gate)
  assert.equal(osaka.ambience({ x: 0, y: 6, z: -95 }, 0).platform, undefined)
  assert.equal(osaka.ambience({ x: -131, y: -12, z: -140 }, 0).platform, 21)
})
