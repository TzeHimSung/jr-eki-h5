import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, rampPoint, onRamp } from '../../../src/core/world.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
import * as w from '../../../src/stations/osaka/world.ts'
import { shopRuns } from '../../../src/stations/osaka/districts/underground/shoppingLanes.ts'
const axis = Math.atan2(-38.5, 59.1)
const pt = (u, v) => localPoint(-23.6, 266.3, axis, u, v)
const pin = (id) => w.places.find((p) => p.id === id)
const yAt = (u, y, v, c = 0.3) => {
  const [x, z] = pt(u, v)
  return w.walkY(x, y, z, c)
}
const stair = (ref) => {
  const q = data.walkways.find((a) => a.type === 'subway_entrance' && a.ref === ref)
  return w.ramps.find((r) => r.to.x === q.x && r.to.z === q.z && r.to.y === 0 && r.from.y === -6)
}
const refs = ['D-33', 'D-39', 'D-41']
test('the Marubiru street stairs keep three distinct mapped wells, and the south pair rise toward each other', () => {
  for (const ref of refs) {
    const r = stair(ref)
    assert.ok(r && !r.moving, ref)
    if (ref === 'D-33') assert.ok(Math.hypot(r.from.x + 28.769, r.from.z - 274.235) < 0.05)
    else {
      const s = data.walkways.find((a) => a.id === (ref === 'D-39' ? 'w618802442' : 'w618802441'))
      assert.ok(s.points.some(([x, z]) => x === r.from.x && z === r.from.z))
    }
    for (const u of [-0.814, 0, 0.814]) {
      for (let i = 0; i <= 120; i++) {
        const a = rampPoint(r, (r.length * i) / 120, u)
        assert.ok(Math.abs(w.walkY(a.x, a.y, a.z) - a.y) < 0.01, ref + ' ' + JSON.stringify(a))
      }
      for (const t of [-0.364, r.length + 0.36]) {
        const a = rampPoint(r, t, u)
        const y = t < 0 ? -6 : 0
        assert.equal(w.walkY(a.x, y, a.z), y, ref + ' ' + JSON.stringify(a))
      }
    }
  }
})
test('the uphill gates do not close the west footway, and w1011009031 is a road except at the two zebra crossings', () => {
  for (let i = -61; i <= 718; i++) {
    const v = i / 10
    for (const u of [-2.23, -1.912]) assert.equal(yAt(u, 0, v, 0.414), 0, 'west footway ' + [u, v])
    for (const u of [5, 6.8, 8.4]) assert.equal(yAt(u, 0, v, 0.04), undefined, 'road ' + [u, v])
  }
  for (const z of [12.73, 18.246, 21.837, 65.249, 68.61]) {
    assert.equal(yAt(0.4, 0, z), undefined, 'air grilles ' + z)
    assert.equal(yAt(2.858, 0, z), 0, 'outer curb walk ' + z)
  }
  for (const id of ['w549515437', 'w549515446', 'w549515447']) {
    const [[x, z], [X, Z]] = data.crosswalks.find((a) => a.id === id).points
    for (let i = 0; i <= 100; i++) {
      const a = x + ((X - x) * i) / 100,
        b = z + ((Z - z) * i) / 100
      assert.equal(w.walkY(a, 0, b, 0.342), 0, id + ' ' + [a, b])
      if (i > 37 && i < 63) assert.equal(w.surfaceAt(a, 0, b)?.style, 'cross')
    }
  }
})
test('Casual Street fronts flank both exits; the former fashion display cannot run through either stair', () => {
  const names = shopRuns.flatMap((r) => r.tenants.map(([name]) => name))
  for (const name of [
    '12Twelve Agenda',
    'URBAN RESEARCH ROSSO',
    'Stola.',
    'YECCA VECCA',
    'Jil Purple',
    'Te chichi',
  ])
    assert.equal(names.filter((n) => n === name).length, 1, name)
  for (const z of [6.97, 14.27, 21.57, 28.87, 36.17, 43.47, 50.77, 58.07, 65.37]) {
    assert.equal(yAt(12.475, -6, z), undefined, 'column in the blind arcade ' + z)
    assert.equal(yAt(13.921, -6, z, 0.443), -6, 'space behind column ' + z)
  }
  assert.ok(!names.some((n) => n.includes('JILL by JILL STUART')))
  for (let v = 0; v < 70; v += 0.1)
    for (const u of [7.2, 9.354, 11.092])
      assert.equal(yAt(u, -6, v, 0.413), -6, 'shop fronts clear at ' + [u, v])
  for (const v of [11.116, 48.043]) {
    for (let u = 0.112; u < 9.6; u += 0.107)
      assert.equal(yAt(u, -6, v, 0.418), -6, 'stair corridor ' + [u, v])
  }
  for (const v of [15.5, 23.7, 28, 67.458]) {
    assert.equal(yAt(2.86, -6, v), undefined, 'no dead strip behind retail stock at ' + v)
  }
  for (const ref of refs) {
    const r = stair(ref)
    for (let i = 20; i <= 99; i++) {
      const p = rampPoint(r, (r.length * i) / 100)
      assert.equal(w.walkY(p.x, -6, p.z, 0.05), undefined, ref + ' has no entrance beneath the steps: ' + i)
    }
  }
})
test('guided approaches from the rotunda, D-31, the working airport stop and Kitashinchi stay on the public network', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const id of ['diamor33', 'diamorCasual', 'diamor39']) {
    const site = pin(id)
    assert.ok(site && w.walkY(site.x, site.y, site.z, 0.417) === site.y, id)
    for (const from of ['diamor', 'diamor31', 'marubiruBus', 'kitashinchi', 'ekimae1']) {
      const other = pin(from)
      assert.ok(other, from)
      for (const [a, b] of [
        [other, site],
        [site, other],
      ]) {
        const path = guide(b)(a)
        assert.ok(path.length && !path.some(w.paid), a.id + ' to ' + b.id)
      }
    }
  }
  for (const ref of refs) {
    const r = stair(ref)
    for (const [a, b] of [
      [rampPoint(r, -1.165), rampPoint(r, r.length + 0.986)],
      [rampPoint(r, r.length + 0.986), rampPoint(r, -1.165)],
    ]) {
      for (const p of [a, b]) p.y = p.y < -3 ? -6 : 0
      const path = guide(b)(a)
      assert.ok(
        path.some((p) => onRamp(r, p.x, p.z) && p.y < -2 && p.y > -4),
        ref,
      )
    }
  }
})

test('the sharp mall junction under the D-33 side street has a continuous approach from Ekimae 4', () => {
  for (const v of [12.62, 12.843, 13.047]) {
    for (let u = 13.7; u <= 16.1; u += 0.018) assert.equal(yAt(u, -6, v), -6, JSON.stringify([u, v]))
  }
})

test('the two curb returns close the unrouteable strips behind the south parapets, not the public side', () => {
  for (const [x, v, X, V] of [
    [3.38, 33, 3.52, 44],
    [3.61, 53, 3.845, 64.4],
  ]) {
    for (let i = 0; i <= 80; i++) {
      const f = 0.16 + (0.68 * i) / 80
      assert.equal(yAt(x + (X - x) * f, 0, v + (V - v) * f), undefined, 'rear ledge ' + [x, v, f])
      assert.equal(yAt(-0.43, 0, v + (V - v) * f), 0)
    }
    for (const f of [0, 1]) assert.equal(yAt(x + (X - x) * f, 0, v + (V - v) * f), 0)
  }
})
