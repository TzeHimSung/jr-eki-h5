import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { localPoint, rampPoint, onRamp } from '../../../src/core/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { shopRuns } from '../../../src/stations/osaka/districts/underground/shoppingLanes.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
const pin = (id) => w.places.find((p) => p.id === id)
const mouths = [
  [-12.2, 212.1],
  [4.2, 212.4],
  [-17.9, 233.1],
]
const wells = mouths.map(([x, z]) =>
  w.ramps.find((r) => r.to.y === 0 && Math.hypot(r.to.x - x, r.to.z - z) < 0.125),
)
test('D-23 and D-24 follow the centres of w618802492 / 490, D-27 returns diagonally from the plaza', () => {
  assert.ok(wells.every(Boolean))
  const [a, b, c] = wells
  assert.deepEqual([a.from.x, a.from.z, b.from.x, b.from.z], [-12.1, 203.2, 4.4, 203.55])
  assert.deepEqual([c.from.x, c.from.z, c.to.x, c.to.z], [-23.2, 239.4, -17.9, 233.1])
  for (const [i, r] of wells.entries()) {
    const marker = data.walkways.find((a) => a.ref === ['D-23', 'D-24', 'D-27'][i])
    const d = Math.hypot(marker.x - r.to.x, marker.z - r.to.z)
    assert.ok(i === 2 ? d < 0.05 : d > 1.38 && d < 1.573)
    assert.ok(!r.moving && r.w >= 1.21)
    for (const u of [-0.796, 0, 0.796]) {
      for (let j = 0; j <= 72; j++) {
        const q = rampPoint(r, (r.length * j) / 72, u)
        assert.ok(Math.abs(w.walkY(q.x, q.y, q.z) - q.y) < 0.014, JSON.stringify(q))
        if (j >= 35) assert.equal(w.walkY(q.x, -6, q.z, 0.129), undefined, 'no B1 below the street steps')
      }
      for (const v of [-0.542, r.length + 0.611]) {
        const { x, z } = rampPoint(r, v, u)
        const y = v < 0 ? -6 : 0
        assert.equal(w.walkY(x, y, z, 0.344), y, JSON.stringify([x, y, z]))
      }
    }
  }
})
test('the station-front crossing joins both streets without leaving the roadway under the west exits walkable', () => {
  for (let z = 197; z < 235; z += 0.17) {
    for (const x of [-8, -6, -4]) assert.equal(w.walkY(x, 0, z, 0.11), undefined, [x, z])
    for (const x of [-15.551, 1.289, 7.813]) assert.equal(w.walkY(x, 0, z, 0.4), 0, [x, z])
  }
  const road = data.crosswalks.find((a) => a.id === 'w549515448')
  const [[x, z], [X, Z]] = road.points
  for (let i = 0; i <= 100; i++) {
    const u = x + ((X - x) * i) / 100,
      v = z + ((Z - z) * i) / 100
    assert.equal(w.walkY(u, 0, v, 0.339), 0, [u, v])
    if (i > 36 && i < 61) assert.equal(w.surfaceAt(u, 0, v)?.style, 'cross')
  }
})

const at = (u, v, c = 0.302) => {
  const [x, z] = localPoint(-10.12, 230, Math.PI / 2, u, v)
  return w.walkY(x, -6, z, c)
}
test('November shopfronts open onto the Hanshin approach and leave two entrances to the south cap store', () => {
  assert.ok(pin('newEraSouth')?.jp.includes('ニューエラ'))
  const brands = shopRuns.flatMap((r) => r.tenants.map(([s]) => s))
  for (const name of ['le.coeur blanc', 'CHARLES & KEITH']) assert.ok(brands.includes(name), name)
  for (let i = 197; i < 239; i += 0.218) {
    for (const x of [-8.936, -6.721, -4.42, -1, 0.875])
      assert.equal(w.walkY(x, -6, i, 0.49), -6, 'through aisle ' + [x, i])
  }
  for (const x of [-4.775, -4.148, 4.273, 4.71]) {
    for (let v = 0.7; v >= -3.815; v -= 0.1) assert.equal(at(x, v, 0.351), -6, [x, v])
  }
  for (const y of [-1.122, -3.875])
    for (let x = -5.31; x < 5.31; x += 0.095) assert.equal(at(x, y, 0.296), -6, [x, y])
  for (const [u, v] of [
    [0, 0],
    [6.523, -2.5],
    [-6.311, -3.56],
    [2.346, -2.472],
    [-2.075, -2.43],
    [4.33, -4.73],
    [-1.291, -5.584],
  ]) {
    assert.equal(at(u, v), undefined, 'solid ' + [u, v])
  }
})

test('the rotunda and the public JR network reach each street well, ATM and shop without fare or closed galleries', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const id of ['newEraSouth', 'diamor27', 'diamor23', 'diamor24']) {
    const q = pin(id)
    assert.ok(q && w.walkY(q.x, q.y, q.z, 0.412) === q.y, id)
    for (const other of [
      'diamor',
      'hanshinStation',
      'centralGate',
      'diamor31',
      'diamorCasual',
      'marubiruBus',
    ]) {
      const a = pin(other)
      for (const [u, v] of [
        [a, q],
        [q, a],
      ]) {
        const path = guide(v)(u)
        assert.ok(path.length && !path.some(w.paid), u.id + ' -> ' + v.id)
      }
    }
  }
  for (const r of wells) {
    const a = { ...rampPoint(r, -1), y: -6 },
      b = { ...rampPoint(r, r.length + 1), y: 0 }
    for (const [u, v] of [
      [a, b],
      [b, a],
    ]) {
      const path = guide(v)(u)
      assert.ok(
        path.some((p) => onRamp(r, p.x, p.z) && p.y < -1.5 && p.y > -4.4),
        JSON.stringify([u, v]),
      )
    }
  }
})

test('the covered western stair has no unrouteable strip on the road, and the Hanshin pavement leads past real seating', () => {
  for (let i = 204; i <= 211; i++) assert.equal(w.walkY(-10.237, 0, i), undefined, 'D-23 curb at ' + i)
  for (const z of [200.93, 208.44, 219.14, 231.495]) {
    assert.equal(w.walkY(10.711, 0, z), undefined)
    assert.equal(w.walkY(9.061, 0, z, 0.366), 0)
    assert.equal(w.walkY(12.908, 0, z, 0.389), 0)
  }
})
