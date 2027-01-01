import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as w from '../../../src/stations/osaka/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { contains, localPoint, rampPoint } from '../../../src/core/world.ts'
import ways from '../../../public/stations/osaka/walkways.json' with { type: 'json' }
const pin = (id) => w.places.find((p) => p.id === id)
const projected = (lng, lat) => {
  const a = (lng - 135.496) * 91590,
    b = (34.7025 - lat) * 110936
  return [a * 0.853 - b * 0.523 + 12, a * 0.523 + b * 0.853 - 5]
}

test('The Carillon feature shares the recorded clock position, leaving the 5 by 5 metre event apron open', async () => {
  const { carillonClock } = await import('../../../src/stations/osaka/districts/north/carillonLayout.ts')
  const [x, z] = projected(135.4967933, 34.7036658)
  assert.ok(Math.hypot(x - carillonClock.x, z - carillonClock.z) < 0.09)
  assert.equal(w.walkY(x, 6, z), undefined)
  assert.ok(w.fixtures.some((f) => f.y === 6 && contains(f, x, z)))
  for (const d of [0, 1, -1]) assert.equal(w.walkY(102 + d, 6, -84.8, 0.37), 6)
  assert.equal(w.walkY(102, 6, -89, 0.37), undefined)
  const plaza = pin('carillonPlaza')
  assert.ok(plaza.x < x && plaza.z > z && Math.hypot(plaza.x - x, plaza.z - z) < 9.6)
  for (let i = -10; i <= 10; i++)
    for (let j = -10; j <= 10; j++) {
      const a = plaza.x + i * 0.25,
        b = plaza.z + j * 0.25
      assert.equal(w.walkY(a, 6, b, 0.31), 6, [a, b].join())
      assert.ok(!w.paid({ x: a, y: 6, z: b }))
    }
})

test('The tactile route branches onto the public Carillon deck and the LUCUA return instead of terminating above a street', () => {
  for (const id of ['w496684940', 'w974021328', 'w548973590', 'w850398035', 'w974021327', 'w1313244362']) {
    const { points, y } = ways.paths.find((p) => p.id === id)
    assert.equal(y, 6)
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.125)
      for (let j = 0; j <= n; j++) {
        const a = x + ((X - x) * j) / n,
          b = z + ((Z - z) * j) / n
        assert.equal(w.walkY(a, y, b, 0.32), y, id + ' ' + [a, b])
        assert.ok(w.surfaceAt(a, y, b), id + ' no tile ' + [a, b])
      }
    }
  }
})

test('The lower plaza stays under the clock. The public guide can take the whole atrium walk and the Midosuji flight to the event area', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const plaza = pin('carillonPlaza')
  const { northFlight: r } = await import('../../../src/stations/osaka/station/midoNorthLayout.ts')
  assert.ok(w.ramps.includes(r))
  const from = rampPoint(r, -1.15)
  from.y = 0
  const back = rampPoint(r, r.length + 1.15)
  back.y = 6
  for (const origin of [pin('atriumPlaza'), pin('hankyuStation'), pin('lucua'), pin('teaCafe'), back, from]) {
    for (const [a, b] of [
      [origin, plaza],
      [plaza, origin],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && path.every((p) => !w.paid(p)), JSON.stringify([a, b]))
      if (origin === from) assert.ok(path.some((p) => p.y > 1 && p.y < 5 && p.x > 148 && p.z < -60))
      else
        assert.ok(
          path.every((p) => p.y === 6),
          JSON.stringify([origin.id, path.filter((p) => p.y !== 6).slice(0, 3)]),
        )
    }
  }
})

test('The recorded cafe lies inside the tea shop immediately south of the return to the east entrance', async () => {
  const { tea } = await import('../../../src/stations/osaka/districts/interiors/interiorLayout.ts')
  const [x, z] = projected(135.4966701, 34.7034882)
  const [u, v] = localPoint(0, 0, -tea.site.yaw, x - tea.site.x, z - tea.site.z)
  assert.ok(Math.abs(u) < tea.w / 2 && v < 0 && v > -tea.d, JSON.stringify([x, z, u, v]))
  const p = pin('teaCafe')
  assert.ok(Math.hypot(p.x - x, p.z - z) < 1.9)
  assert.equal(w.walkY(p.x, p.y, p.z, 0.36), 6)
  for (const n of [-1, 0, 1]) {
    const [a, b] = localPoint(tea.site.x, tea.site.z, tea.site.yaw, n, 1.72)
    assert.equal(w.walkY(a, 6, b, 0.42), 6)
    assert.ok(
      a > 128 && a < 130 && Math.abs(b + 65.16) < 1.12,
      'The tea shop faces east across the patio, not across the LUCUA return',
    )
  }
})

test('The tea room keeps the published area, the lateral tea bar and the current 34 seats including the outside tables', async () => {
  const { tea, teaBar, teaBench, teaWindow, teaSeats, teaGifts } = await import(
    '../../../src/stations/osaka/districts/interiors/interiorLayout.ts'
  )
  const { cafePatio } = await import('../../../src/stations/osaka/districts/north/carillonLayout.ts')
  assert.ok(Math.abs(tea.w * tea.d - 133.22) < 0.005)
  assert.ok(tea.site.yaw === Math.PI / 2 && teaBar.x > 2.8 && teaBar.yaw === -Math.PI / 2)
  assert.ok(teaGifts.x > 0 && teaWindow.x < -3.48)
  assert.ok(tea.windows.some((f) => f.w > 11 && Math.abs(f.yaw) === Math.PI / 2))
  assert.equal(teaBench.seats + teaWindow.seats + teaSeats.length * 2 + cafePatio.length * 3, 34)
  for (const { x, z } of cafePatio) {
    assert.ok(x > tea.site.x && x < 131.29)
    assert.equal(w.walkY(x, 6, z), undefined)
    assert.ok(Math.abs(z - tea.site.z) > 2.45)
    assert.equal(w.walkY(132.61, 6, z, 0.41), 6)
  }
  for (let v = -10.8; v < 1.8; v += 0.23) {
    const [x, z] = localPoint(tea.site.x, tea.site.z, tea.site.yaw, 0.308, v)
    assert.equal(w.walkY(x, 6, z, 0.34), 6, [x, z].join())
  }
})

test('The east shop returns and Midosuji elevator core end at the plaza, leaving one continuous aisle', () => {
  for (const [x, z] of [
    [112, -79],
    [118, -78.34],
    [125.7, -77.07],
    [106.17, -63.61],
    [140.93, -70.88],
  ])
    assert.equal(w.walkY(x, 6, z), undefined, [x, z].join())
  for (let x = 97; x < 136.1; x += 0.136) assert.equal(w.walkY(x, 6, -72.92, 0.433), 6, x)
  for (let z = -83; z < -61; z += 0.145) assert.equal(w.walkY(133.334, 6, z, 0.441), 6, z)
})

test('The two eastern door jambs do not occupy otherwise walkable tiles, including the return beside the tea shop', () => {
  for (const z of [-75.789, -75.612, -70.39, -70.555]) {
    assert.equal(w.walkY(126.91, 6, z, 0.16), undefined)
  }
  for (let z = -75.01; z <= -70.99; z += 0.08) assert.equal(w.walkY(126.91, 6, z, 0.32), 6, z)
})

test('Visitors can pass the four clipped corners of the bench without walking through its points', () => {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      assert.equal(w.walkY(141.6 + a * 1.7, 6, -77.3 + b * 1.7, 0.31), 6)
      assert.equal(w.walkY(141.6 + a * 1.29, 6, -77.3 + b * 1.29, 0.31), 6)
      assert.equal(w.walkY(141.6 + a * 1.371, 6, -77.3, 0.031), undefined)
      assert.equal(w.walkY(141.6, 6, -77.3 + b * 1.37, 0.031), undefined)
    }
})
