import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { atDestination } from '../../../src/core/map.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const pin = (id) => {
  const p = w.places.find((p) => p.id === id)
  assert.ok(p, id)
  assert.equal(w.walkY(p.x, p.y, p.z, 0.347), p.y, id)
  assert.ok(atDestination(w, p, p), id)
  return p
}

test('Both ends of the bridge retain their own lockers, machines, AED, accessible and screened washrooms', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const outside = [
    'skyEastLockers',
    'skyWestWC',
    'oscInfo3f',
    'oscAed',
    'bridgeAeon',
    'bridgeKiosk',
    'bridgeRecycle',
    'publicEastVending1',
    'publicEastBin',
    'skyWestBench1',
    'skyEastDeckBench',
  ]
  const inside = [
    'bridgeLockerW',
    'bridgePaidAed',
    'bridgeFare1',
    'bridgeFare2',
    'bridgeCharge1',
    'bridgeCharge2',
    'paidCuricoNW1',
    'paidCuricoSW2',
    'paidCuricoNorth3',
    'paidBenchN',
    'paidBenchIsland',
  ]
  for (const side of ['Women', 'Men']) {
    const id = 'bridgePaid' + side,
      outer = 'skyWest' + side
    inside.push(id + 'AccessibleRestroom', id + 'BabyChanging', id + 'Ostomy', id + 'Restroom')
    outside.push(outer + 'AccessibleRestroom', outer + 'AdultChanging', outer + 'Ostomy', outer + 'Restroom')
  }
  for (const id of [...inside, ...outside]) {
    const p = pin(id),
      paid = inside.includes(id)
    assert.equal(w.paid(p), paid, id)
    assert.equal(w.zone(p).id, id, id)
    for (const other of ['northSouthBridge', 'track11']) {
      const node = pin(other)
      for (const [a, b] of [
        [p, node],
        [node, p],
      ]) {
        const route = guide(b)(a)
        assert.ok(route.length > 1, a.id + ' -> ' + b.id)
        let last = w.paid(a),
          n = 0
        for (const q of route)
          if (w.paid(q) !== last) {
            n++
            last = !last
          }
        assert.equal(n, Number(w.paid(a) !== w.paid(b)), a.id + ' -> ' + b.id)
      }
    }
  }
  assert.ok(!atDestination(w, pin('bridgeLockerW'), pin('skyEastLockers')))
  assert.ok(!atDestination(w, pin('bridgePaidWomenRestroom'), pin('skyWestWC')))
})

test('Benches face the open aisle; a seated visitor can stand without entering the railings', async () => {
  const { bridgeSeats } = await import('../../../src/stations/osaka/station/bridgeServiceLayout.ts')
  assert.ok(bridgeSeats.length >= 60)
  for (const s of bridgeSeats) {
    assert.ok(w.seats.includes(s), s.id)
    assert.equal(w.walkY(s.x, s.y, s.z, 0.08), undefined, s.id)
    assert.equal(seatAt(w, s.stand), s, s.id)
    const bench = pin(s.id.split(':')[0])
    assert.ok(atDestination(w, s.stand, bench), s.id)
    assert.equal(w.zone(s.stand), bench, s.id)
    assert.equal(w.paid(bench), w.paid(s), s.id)
    assert.equal(w.paid(s.stand), w.paid(s), s.id)
    assert.ok((s.stand.x - s.x) * Math.sin(s.yaw) + (s.stand.z - s.z) * Math.cos(s.yaw) > 0.5, s.id)
  }
  for (const id of ['paidBenchIsland', 'paidBenchN', 'bridgeWestBench2', 'skyEastDeckBench', 'skyWestBench3'])
    assert.ok(seatAt(w, pin(id)), id)
})
