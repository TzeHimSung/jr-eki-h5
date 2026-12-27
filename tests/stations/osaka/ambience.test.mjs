import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as osaka from '../../../src/stations/osaka/world.ts'

test('Only a nearby gate or the actual adjacent train produces local audio cues', () => {
  assert.equal(typeof osaka.ambience, 'function')
  const t1 = osaka.tracks[0].firstDeparture
  const parked = osaka.ambience({ x: 1, y: 6, z: 44 }, t1 - 15)
  assert.equal(parked.platform, 1)
  assert.equal(parked.doors, 1)
  const leaving = osaka.ambience({ x: 1, y: 6, z: 44 }, t1 + 5)
  assert.equal(leaving.doors, 0)
  const central = osaka.gates.find((g) => g.id === 'central')
  assert.ok(osaka.ambience({ ...central, z: central.z + central.guidance.v }, 0).gate)
  assert.equal(osaka.ambience(central, 0).gate, false, 'no chime from the sealed partition')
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

test('Wood decks, cinema carpet, ice rink, dining halls, carillon bells and winter trees emit strictly local cues', () => {
  const pin = (id) => osaka.places.find((p) => p.id === id)
  // Cinema lobby carpet & roof-garden timber decks get distinct footstep surfaces
  assert.equal(osaka.ambience(pin('cinema'), 0).floor, 'carpet')
  assert.equal(osaka.ambience(pin('yawaragi'), 0).floor, 'wood')
  assert.equal(osaka.ambience(pin('kaze'), 0).floor, 'wood')

  // Umeda Ice Rink Tsurun-Tsurun skate cue stays strictly local on ground floor
  const rink = osaka.ambience(pin('umedaIceRink'), 0)
  assert.ok((rink.rink ?? 0) > 0.4, 'expected rink cue at Umeda Ice Rink')
  assert.equal(osaka.ambience({ ...pin('umedaIceRink'), y: -6 }, 0).rink, 0, 'no rink cue underground')
  assert.equal(osaka.ambience(osaka.start, 0).rink, 0)

  // Food halls & dining districts trigger dining murmur only on their active floor
  for (const id of ['umedaFoodHall', 'timeOutMarket', 'snackPark', 'lucuaDining', 'barchica3']) {
    const a = osaka.ambience(pin(id), 0)
    assert.ok((a.dining ?? 0) > 0.3, 'expected dining cue at ' + id)
  }
  assert.equal(osaka.ambience(pin('track1'), 0).dining, 0, 'no dining murmur on JR platform 1')
  assert.equal(osaka.ambience(osaka.start, 0).dining, 0)

  // Carillon Plaza & 5F Toki-no-Hiroba Gold Clock emit carillon chime locally
  assert.ok((osaka.ambience(pin('carillonPlaza'), 0).carillon ?? 0) > 0.8)
  assert.ok((osaka.ambience(pin('tokiPlaza'), 0).carillon ?? 0) > 0.8)
  assert.equal(osaka.ambience(pin('sakurabashiGate'), 0).carillon, 0)

  // Dec 2026 winter illumination landmarks emit festive sparkle strictly locally
  for (const id of ['tokiPlaza', 'skyChristmas', 'kitte', 'diamorSnowFantasy', 'nuChayamachi']) {
    assert.ok((osaka.ambience(pin(id), 0).festive ?? 0) > 0.25, 'expected festive cue at ' + id)
  }
  assert.equal(osaka.ambience(pin('track21'), 0).festive, 0)
})
