import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import {
  beltCenter,
  beltLanding,
  beltDirections,
  localPoint,
  across,
  along,
  rampPoint,
  onRamp,
} from '../../../src/core/world.ts'
import {
  platforms,
  platformAt,
  platformFixtures,
  trackAt,
  tracks,
  doorCenters,
} from '../../../src/stations/osaka/rail/rail.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { pedestrians } from '../../../src/core/pedestrians.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const layout = () => import('../../../src/stations/osaka/station/midoBeltsLayout.ts')
const place = (id) => w.places.find((p) => p.id === id)
const direct = w.ramps.filter((r) => r.platform && r.from.x > 50 && r.from.y === 0 && r.to.y === 6)
function clear(q, d = 0.34) {
  assert.ok(Math.abs(w.walkY(q.x, q.y, q.z, d) - q.y) < 0.001, JSON.stringify(q))
  assert.ok(w.paid(q))
}
function street(b, u, v, y = 0) {
  const [x, z] = localPoint(b.x, b.z, b.yaw, u, v)
  return { x, y, z }
}

test('The numbered openings 36 to 43 follow four islands with three western and two eastern belts each', async () => {
  assert.equal(direct.flatMap(beltDirections).length, 20)
  const { escalatorBanks } = await layout()
  assert.deepEqual(
    escalatorBanks.map((b) => b.id),
    [36, 37, 38, 39, 40, 41, 42, 43],
  )
  for (const [i, bank] of escalatorBanks.entries()) {
    const island = platforms.find((p) => p.number === 9 - 2 * Math.floor(i / 2))
    assert.equal(bank.platform, island.number)
    assert.equal(bank.ramps.flatMap(beltDirections).length, i % 2 ? 2 : 3)
    if (bank.id === 37) {
      assert.deepEqual(bank.ramps.map((r) => r.direction), [-1, -1])
    } else {
      assert.ok(bank.ramps.some((r) => r.paired))
      const pair = bank.ramps.find((r) => r.paired)
      assert.ok(beltLanding(pair, 1, false).z > beltLanding(pair, -1, true).z)
    }
    for (const r of bank.ramps) {
      assert.ok(direct.includes(r) && r.platform === bank.platform && r.moving && (r.paired || r.direction))
      assert.ok(Math.abs(r.to.x - (i % 2 ? 84 : 64)) < 0.633)
      for (const d of beltDirections(r)) {
        const u = beltCenter(r, d),
          q = rampPoint(r, r.length, u)
        const f = platformAt(island, q.x)
        assert.ok(Math.abs(q.z - f.z) < f.width / 2 - 1.951, JSON.stringify([q, f]))
        for (const side of [-0.16, 0, 0.16]) {
          for (let k = 0; k <= 48; k++) clear(rampPoint(r, (r.length * k) / 48, u + side))
          clear({ ...rampPoint(r, -1.372, u + side), y: 0 })
          clear({ ...rampPoint(r, r.length + 1.372, u + side), y: 6 })
        }
      }
      for (let i = 1; i < 24; i++) {
        const q = rampPoint(r, (i * r.length) / 24)
        assert.equal(w.surfaceAt(q.x, 6, q.z), undefined)
      }
    }
    for (const x of [-1, 1])
      for (const v of [1, 4, 8, 11]) {
        const { x: a, z: c } = street(bank, x * bank.halfWidth, v)
        assert.equal(w.walkY(a, 0, c, 0.116), undefined)
        assert.equal(w.walkY(a, 6, c, 0.121), undefined)
        clear(street(bank, x * (bank.halfWidth + 0.67), v, 6))
      }
  }
})
test('The 12-car markers for carriage 10 and 11 align with the western and eastern upper landings; the furniture is between openings', async () => {
  const { escalatorBanks } = await layout()
  for (const number of [5, 8, 10]) {
    const t = tracks.find((q) => q.number === number)
    assert.equal(t.cars, 12)
    const doors = doorCenters(t)
    const island = number % 2 ? number : number - 1
    const rows = escalatorBanks.filter((b) => b.platform === island)
    for (const [i, bank] of rows.entries()) {
      const d = trackAt(t, doors[(10 + i) * t.doors.length - 1])
      assert.ok(Math.abs(d.x - bank.ramps[0].to.x) < 1.61, JSON.stringify([number, d.x, i]))
    }
    const bay = platformFixtures.find((f) => f.number === island && f.x > 62 && f.x < 96)
    assert.ok(bay && bay.x > 78.4 && bay.x < 81.19)
  }
})
test('The station-only mesh lets each moving lane finish before rerouting, without descending through the paid concourse', async (t) => {
  const { escalatorBanks } = await layout()
  const guide = await makeGuide(w, async (name) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const b of escalatorBanks) {
    for (const r of b.ramps)
      for (const d of beltDirections(r)) {
        const dest = d > 0 ? place('track' + r.platform) : place('midoBento')
        const x = rampPoint(r, r.length * 0.31, beltCenter(r, d))
        const path = guide(dest)(x)
        const flat = path.find((p) => Math.abs(p.y - (d === 1 ? 6 : 0)) < 0.015)
        assert.ok(flat && path.every((p) => w.paid(p)))
        assert.ok(Math.abs(across(r, flat.x, flat.z) - beltCenter(r, d)) < 0.16)
        const route = guide(beltLanding(r, d, true))(beltLanding(r, d, false))
        assert.ok(
          route.length &&
            route
              .filter((q) => q.y > 0.15 && q.y < 5.85)
              .every((q) => onRamp(r, q.x, q.z) && Math.abs(across(r, q.x, q.z) - beltCenter(r, d)) < 0.1),
          JSON.stringify([b.id, d]),
        )
      }
  }
})
test('Two red indicators at 37: return to 9/10 goes by the other bank or lift, never against a belt', async (t) => {
  const { escalatorBanks } = await layout()
  const bank = escalatorBanks.find((b) => b.id === 37)
  const guide = await makeGuide(w, async (name) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const r of bank.ramps) {
    const bottom = beltLanding(r, -1, true)
    const top = beltLanding(r, -1, false)
    const route = guide(top)(bottom)
    assert.ok(route.length > 1 && route.every(w.paid))
    assert.ok(!route.some((p) => p.y > 0.05 && p.y < 5.95 && bank.ramps.some((a) => onRamp(a,p.x,p.z))))
    const back = guide(bottom)(top)
    assert.ok(back.some((p) => p.y > 1 && p.y < 5 && onRamp(r,p.x,p.z)))
  }
})
test('Step-free side walks and the Midosuji shop grid remain distinct from the moving banks', async () => {
  const { amenities } = await layout()
  assert.equal(amenities.length, 2)
  for (const [i, a] of amenities.entries()) {
    assert.ok(i === 0 ? a.z > -32 && a.z < -20 : a.z > -13 && a.z < -3)
    assert.equal(a.women, i === 0)
    for (let k = 0; k < 24; k++) clear(street(a, a.opening, 2 - k * 0.15))
    const back = street(a, a.opening, -a.lobby - 0.23)
    assert.equal(w.walkY(back.x, 0, back.z, 0.03), undefined)
  }
  for (const z of [-14.67, -13.1, -11.35])
    for (let k = 0; k < 119; k++) clear({ x: 80.1 + k * 0.218, y: 0, z })
  for (const r of direct)
    for (const d of beltDirections(r)) {
      const p = beltLanding(r, d, true)
      assert.ok(Math.abs(along(r, p.x, p.z) - (d === 1 ? r.length + 1.03 : -1.03)) < 0.001)
    }
})
test('The moving crowd rides all 20 belts in their actual direction and never occupies the opposite side of a single belt', () => {
  const pop = pedestrians(w)
  const riders = pop.agents.filter((a) => direct.includes(a.ramp))
  assert.equal(riders.length, 40)
  for (const r of direct)
    for (const d of beltDirections(r)) {
      const list = riders.filter((a) => a.ramp === r && a.direction === d)
      assert.equal(list.length, 2)
      for (const q of list) assert.ok(Math.abs(across(r, q.x, q.z) - beltCenter(r, d)) < 0.0001)
    }
})

test('The HUD follows the actual paid landing instead of naming LUCUA or the cafe halfway up', () => {
  const marker = place('midoPlatforms')
  assert.ok(marker && marker.y === 0)
  clear(marker)
  assert.equal(w.zone(marker).id, marker.id)
  for (const r of direct)
    for (const d of beltDirections(r))
      for (const f of [0.01, 0.311, 0.493, 0.509, 0.587, 0.693, 0.981]) {
        const p = rampPoint(r, r.length * f, beltCenter(r, d))
        const label = w.zone(p)
        assert.ok(w.paid(label), JSON.stringify([p, label.id]))
        assert.equal(label.y, w.levels[w.floorIndex(p.y, p)])
        if (f < 0.5) assert.equal(label.id, marker.id)
        else
          assert.ok(
            [r.platform, r.platform + 1].some((n) => label.id === 'track' + n),
            label.id,
          )
      }
})

test('The map shows only actual departures, coalescing adjacent arrows at normal zoom', async () => {
  const { rampArrows } = await import('../../../src/core/map.ts')
  const { escalatorBanks } = await layout()
  for (const r of w.ramps.filter((r) => r.direction)) {
    for (const y of [r.from.y, r.to.y]) {
      const markers = rampArrows([r], y, 10)
      const departs = r.direction === 1 ? y === r.from.y : y === r.to.y
      assert.equal(markers.length, Number(departs))
      if (departs) assert.equal(markers[0].label, r.direction === 1 ? '↑' : '↓')
    }
  }
  for (const floor of [0, 6]) {
    const near = rampArrows(direct, floor, 2.65)
    assert.equal(near.length, escalatorBanks.length - (floor ? 0 : 1))
    assert.ok(near.every((m) => m.label === (floor ? '↓' : '↑')))
    const close = rampArrows(direct, floor, 15)
    assert.equal(close.length, floor ? 13 : 7)
    assert.equal(rampArrows(direct, floor, 1.1).length, 0)
  }
})

test('The 1F comb, newel and warning pad keep the rider inside the Midosuji transfer hall', () => {
  for (const r of direct)
    for (const d of beltDirections(r)) {
      for (const v of [-0.01, -0.63, -1.03, -1.241, -1.41]) {
        const p = { ...rampPoint(r, v, beltCenter(r, d)), y: 0 }
        clear(p)
        assert.equal(w.zone(p).id, 'midoPlatforms', JSON.stringify([r.from, d, v, w.zone(p).id]))
      }
    }
  for (const id of ['midoBento', 'midoHorai', 'midosujiGate', 'southTicketGate']) {
    const p = place(id)
    assert.equal(w.zone(p).id, p.id)
  }
})
