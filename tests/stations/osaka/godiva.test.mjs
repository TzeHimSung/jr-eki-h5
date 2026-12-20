import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { inRing } from '../../../src/core/world.ts'
import { marubiruFence } from '../../../src/stations/osaka/districts/west/westLayout.ts'

const local = (u, d) => ({ x: -15.5 - d, y: -6, z: 248.025 - u })
const at = (u, d, c = 0.3) => w.walkY(-15.5 - d, -6, 248.025 - u, c)
const place = (id) => w.places.find((p) => p.id === id)

test('the 83m placeholder through the demolished Marubiru is no longer a westbound subway connection', () => {
  for (const x of [-87, -72, -55, -43.7])
    for (const z of [262, 266, 268.4]) {
      assert.equal(w.walkY(x, -6, z, 0.128), undefined, [x, z])
    }
  const p = place('godiva')
  assert.ok(p && p.y === -6 && p.jp.includes('ゴディバカフェ'))
  assert.equal(p.name.en, 'GODIVA café DIAMOR OSAKA')
  assert.equal(p.jp, 'ゴディバカフェ ディアモール大阪')
  assert.ok(Math.hypot(p.x + 20.8, p.z - 246.7) < 2.64)
  assert.equal(w.walkY(p.x, -6, p.z, 0.518), -6)
})

test('the café footprint and dining plan account for the full area, counter seating and every seat, outside the queue', async () => {
  const { cafeShape, settings } = await import('../../../src/stations/osaka/districts/underground/godivaLayout.ts')
  const area = cafeShape.reduce((a, [x, z], i) => {
    const [X, Z] = cafeShape[(i + 1) % cafeShape.length]
    return a + (x * Z - X * z) * 0.5
  }, 0)
  assert.ok(Math.abs(Math.abs(area) - 130.86) < 0.025, area)
  assert.equal(settings.length, 44)
  assert.equal(settings.filter((p) => p.power).length, 12)
  assert.equal(settings.filter((p) => p.kind === 'counter').length, 12)
  for (const [i, p] of settings.entries()) {
    assert.ok(inRing(cafeShape, p.x, p.z), i)
    assert.equal(at(p.x, -p.z, 0.06), undefined, i)
    const n = settings.slice(i + 1)
    assert.ok(!n.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.523), 'seat separation ' + i)
  }
})

test('the rotunda opens into the order line and the two seating aisles, but the counters and live kitchen remain closed', () => {
  for (let d = -1.544; d < 7.32; d += 0.064)
    for (const x of [-0.202, 0.408, 1.057]) assert.equal(at(x, d, 0.328), -6, 'entry ' + [x, d])
  for (let d = 7; d < 12.94; d += 0.055)
    assert.equal(at(-1.351 - 0.174 * (d - 7), d, 0.337), -6, 'banquette aisle ' + d)
  for (let d = 7; d < 10.89; d += 0.055) assert.equal(at(1.261, d, 0.349), -6, 'counter aisle ' + d)
  for (let x = -3.709; x < 5.08; x += 0.037) assert.equal(at(x, 13.294, 0.304), -6, 'rear aisle ' + x)
  for (const [u, d] of [
    [2.241, 3.431],
    [3.131, 5.361],
    [1.998, 9.823],
    [4.774, 7.411],
    [-2.457, 4.61],
    [0.637, 14.046],
    [-0.379, 9.526],
  ])
    assert.equal(at(u, d), undefined, [u, d])
})

test('visitors reach the counter and the back row from every approach without walking through the former hotel', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const point = place('godiva')
  const { cafeShape } = await import('../../../src/stations/osaka/districts/underground/godivaLayout.ts')
  assert.ok(point)
  for (const id of [
    'diamor',
    'diamor27',
    'diamor31',
    'kitashinchi',
    'marubiruBus',
    'newEraSouth',
    'diamorCasual',
    'hiltonEast',
    'hanshinStation',
  ]) {
    const origin = place(id)
    for (const [a, b] of [
      [origin, point],
      [point, origin],
      [origin, local(-1.982, 13.291)],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && !path.some(w.paid), id)
      for (const q of path) {
        if (q.y === -6 && q.x < -43.2) assert.ok(!inRing(marubiruFence, q.x, q.z), id + ' via works')
        const d = -15.5 - q.x
        if (q.y === -6 && inRing(cafeShape, 248.025 - q.z, -d)) {
          assert.ok(d > 10.756 || d < 3.15 || q.z > 246.136, 'not behind the counter')
        }
      }
    }
  }
})

test('the long bar is reachable at both ends, not only at the middle of its 12 powered seats', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const target = place('godiva')
  for (let i = 0; i < 12; i++) {
    const p = local(0.142 + (i - 5.5) * 0.745, 13.272)
    assert.equal(w.walkY(p.x, -6, p.z), -6)
    assert.ok(guide(p)(target).length && guide(target)(p).length, 'seat ' + i)
  }
})

test('the bar ends and the turns around the small tables leave no walkable islands off the guide', async (t) => {
  const { cafeShape } = await import('../../../src/stations/osaka/districts/underground/godivaLayout.ts')
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const target = place('godiva')
  let seen = 0
  for (let d = 0.087; d < 15.15; d += 0.131) {
    for (let u = -5.193; u < 5.88; u += 0.131) {
      if (!inRing(cafeShape, u, -d) || at(u, d) !== -6) continue
      seen++
      const point = local(u, d)
      assert.ok(guide(target)(point).length && guide(point)(target).length, JSON.stringify([u, d]))
    }
  }
  assert.ok(seen > 2180)
})

test('both projecting glass sidelights reject players from inside and outside the shop',()=>{
  for(const u of [-1.725,1.486,1.7]){
    for(const d of [-.373,.373]){
      assert.equal(at(u,d),undefined)
      assert.equal(at(u,d*1.5),-6)
    }
  }
})
