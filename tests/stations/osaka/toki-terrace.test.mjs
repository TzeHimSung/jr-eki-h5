import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { seatAt } from '../../../src/core/seating.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const pin = (id) => w.places.find((p) => p.id === id)
test('Toki has a west service hatch, seated winter terrace and a south-east festival grand, not a path into the kiosk', () => {
  for (const id of [
    'delSole',
    'delSolePickup',
    'delSoleWinter',
    'delSoleSquare',
    'delSoleRail',
    'tokiPiano',
    'tokiGold',
    'tokiSilver',
    'tokiLawn',
  ]) {
    const p = pin(id)
    assert.ok(p, id)
    assert.equal(p.y, 18)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.35), 18, id)
    assert.equal(w.paid(p), false)
    assert.equal(w.zone(p)?.id, id)
  }
  assert.equal(w.walkY(14.2, 18, -24, 0.17), undefined)
  const clerk = w.staff.find((q) => q.y === 18 && q.x > 13.7 && q.x < 15.4 && q.z > -25 && q.z < -23)
  assert.equal(clerk?.role, 'food')
  assert.ok(Math.sin(clerk.yaw) < -0.95 && w.walkY(clerk.x, 18, clerk.z, 0.09) === undefined)
  assert.ok(pin('delSole').x < 12.8 && pin('delSole').z < -20)
  assert.ok(pin('tokiPiano').x > pin('delSoleWinter').x && pin('tokiPiano').z > pin('delSoleSquare').z)
  for (const id of ['delSoleWinter', 'delSoleSquare', 'delSoleRail', 'tokiPiano', 'tokiLawn'])
    assert.ok(seatAt(w, pin(id)), id)
  assert.equal(w.seats.filter((s) => s.id.startsWith('delSole:')).length, 80)
})

test('Every terrace chair and lawn bench has an actual public approach and return from the clock', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const seats = w.seats.filter((s) => s.id.startsWith('toki:') || s.id.startsWith('delSole:'))
  assert.ok(seats.length > 119)
  const errors = []
  for (const seat of seats) {
    const q = seat.stand
    if (
      w.walkY(q.x, 18, q.z, 0.347) !== 18 ||
      w.walkY(seat.x, 18, seat.z, 0.09) !== undefined ||
      seatAt(w, q) !== seat
    ) {
      errors.push(seat.id + ':standing')
      continue
    }
    const a = guide(q)(pin('tokiGold')),
      b = guide(pin('tokiGold'))(q)
    if (!a.length || !b.length || seatAt(w, a.at(-1)) !== seat || [...a, ...b].some((p) => p.y !== 18 || w.paid(p)))
      errors.push(seat.id + ':path')
  }
  assert.deepEqual(errors, [])
})
