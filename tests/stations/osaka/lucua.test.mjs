import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as world from '../../../src/stations/osaka/world.ts'
import { onRamp, rampPoint, across, along, rampY, underpassHeight } from '../../../src/core/world.ts'
import { stationLeases } from '../../../src/stations/osaka/station/stationLeases.ts'

test('Nine 1F tenants follow the east building guide, with two entrances between three south counters', async () => {
  const { lucuaBays } = await import('../../../src/stations/osaka/districts/north/lucuaLayout.ts')
  const north = lucuaBays.filter((b) => !b.island),
    south = lucuaBays.filter((b) => b.island)
  assert.deepEqual(
    north.map((b) => b.name),
    [
      "UNITED ARROWS WOMEN'S STORE",
      "UNITED ARROWS WOMEN'S STORE",
      'Garland of Dew',
      'Davines',
      'IL BISONTE',
      'ARTIDA OUD',
      'CONVERSE TOKYO',
    ],
  )
  assert.deepEqual(
    south.map((b) => b.name),
    ['ajew / A SCENE', 'LADURÉE', 'Daniel'],
  )
  assert.ok(south[0].x0 > 45 && south[1].x1 + 3.16 < south[2].x0)
  for (const b of lucuaBays) {
    const x = (b.x0 + b.x1) / 2
    assert.equal(world.walkY(x, 0, (b.z0 + b.z1) * 0.5), undefined, b.name)
    assert.equal(world.walkY(x, 0, b.z1 + 0.89, 0.35), 0, b.name)
    assert.equal(world.walkY(x, 0, b.z0 - 0.89, 0.35), 0, b.name)
  }
  for (const x of [48.5, 72.44])
    for (let z = -75.5; z < -64; z += 0.228) assert.equal(world.walkY(x, 0, z, 0.35), 0, [x, z].join())
})

test('Between Carillon and the atrium, the ground, shop aisles, elevated passage and bus apron stay open', () => {
  for (const [y, z, start, end] of [
    [0, -85, 20, 108],
    [0, -75.38, 19, 107],
    [0, -65, 19, 118],
    [6, -88, 15, 39],
    [6, -84.8, 41.5, 99],
    [6, -75.86, 20, 98],
  ]) {
    for (let x = start; x <= end; x += 0.17) assert.equal(world.walkY(x, y, z, 0.37), y, [x, y, z].join())
  }
  for (const id of ['carillonPlaza', 'lucua', 'teaCafe', 'atriumPlaza', 'jrBus']) {
    const p = world.places.find((p) => p.id === id)
    assert.equal(world.walkY(p.x, p.y, p.z, 0.32), p.y, id)
  }
})

test('The east and west pairs connect the two retail floors, not the station escalators up to 3F', () => {
  const banks = world.ramps.filter(
    (r) =>
      r.from.y === 0 && r.to.y === 6 && r.from.x > 27 && r.from.x < 99 && r.from.z < -64 && r.from.z > -82,
  )
  assert.equal(banks.length, 2)
  for (const r of banks) {
    assert.ok(r.paired && r.moving && Math.abs(r.dx) > 0.99)
    for (const d of [-1, 1])
      for (const end of [-1, 1]) {
        for (const a of [0.86, 1.24, 1.81]) {
          const p = rampPoint(r, end === 1 ? r.length + a : -a, d * r.w * 0.5)
          const y = end === 1 ? 6 : 0
          assert.equal(world.walkY(p.x, y, p.z, 0.32), y, JSON.stringify(p))
          assert.equal(world.paid({ ...p, y }), false)
        }
      }
  }
})

test('The public 2F passage runs outside the north shop backs. The CLANE return and the west Lululemon frontage face the correct aisles', () => {
  const rows = world.obstacles.filter(
    (o) => o.y === 6 && o.x0 > 18 && o.x0 < 105 && o.z0 < -57 && o.z0 >= -104,
  )
  const names = (r) => stationLeases[r.directory].stores.map((s) => s[0])
  const south = rows.find((r) => names(r).includes('CLANE'))
  assert.ok(south && south.z0 > -69 && stationLeases[south.directory].face === 2)
  assert.deepEqual(names(south), ['ROKU OSAKA', '365', 'CLANE', 'MAISON SPECIAL'])
  const northern = rows.find((r) => names(r).includes('CITYSHOP'))
  assert.ok(
    northern && northern.z1 < -76.55 && northern.z0 > -82.4 && stationLeases[northern.directory].face === 0,
  )
  assert.deepEqual(names(northern), [
    'PAPABUBBLE',
    'BYREDO',
    'Ameri VINTAGE',
    'CITYSHOP',
    'OMMO',
    'DECOUVERTE',
    'FRAY I.D',
    'ATTISESSION',
    'Mila Owen',
  ])
  const outside = rows.find((r) => names(r).includes('lululemon'))
  assert.ok(outside && outside.x1 < 45 && outside.z1 < -95)
  assert.equal(world.walkY(99, 6, -85.0), 6, 'Carillon-facing east connecting walkway stays open')
  assert.equal(world.walkY(99, 6, -99), undefined, 'Open air north of real 2F connecting walkway')
  for (const z of [-83, -78.3, -74, -68.2]) assert.equal(world.walkY(19.23, 6, z, 0.3), 6)
})

test('Visitors can enter from the central passage and follow a retail escalator to the right level, without crossing a gate', async (t) => {
  const { makeGuide } = await import('../../../src/core/route.ts')
  const { readFile } = await import('node:fs/promises')
  const { gunzipSync } = await import('node:zlib')
  const { lucua } = await import('../../../src/stations/osaka/districts/north/lucuaLayout.ts')
  const pin = (id) => world.places.find((p) => p.id === id)
  const ground = pin('lucua1')
  assert.equal(ground?.y, 0)
  assert.equal(world.walkY(ground.x, ground.y, ground.z, 0.34), 0)
  assert.ok(ground.info.en.includes('2F') && ground.info['zh-CN'].includes('御堂筋'))
  const guide = await makeGuide(world, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const from of [
    'centralGate',
    'midosujiGate',
    'jrBus',
    'lucua',
    'teaCafe',
    'carillonPlaza',
    'atriumPlaza',
  ]) {
    for (const [a, b] of [
      [ground, pin(from)],
      [pin(from), ground],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length, from)
      assert.ok(
        path.every((p) => !world.paid(p)),
        from,
      )
      if (from === 'lucua' || from === 'teaCafe') {
        const alongBank = []
        for (const r of lucua.ramps)
          for (const p of path) {
            if (!onRamp(r, p.x, p.z) || along(r, p.x, p.z) < 0.34 || along(r, p.x, p.z) > r.length - 0.34)
              continue
            const dy = rampY(r, p.x, p.z) - p.y
            // The public path can go under the high end before boarding.
            if (Math.abs(dy) < 0.09) alongBank.push(across(r, p.x, p.z))
            else assert.ok(dy >= underpassHeight, JSON.stringify([p, dy]))
          }
        assert.ok(
          alongBank.length > 8 && alongBank.every((v) => v * (b.y - a.y) > 0.1),
          JSON.stringify([a.id, b.id, alongBank]),
        )
      }
    }
  }
})

test('Both lower and upper belt axes pass through the correct apertures and stop on real tiles', async () => {
  const { lucua } = await import('../../../src/stations/osaka/districts/north/lucuaLayout.ts')
  for (const r of lucua.ramps)
    for (const dir of [-1, 1]) {
      for (const offset of [0.24, 0.5, 0.78, 0.87]) {
        const xz = (t) => rampPoint(r, t, r.w * dir * offset)
        for (let t = 0.1; t < r.length; t += 0.36) {
          const p = xz(t)
          assert.equal(world.surfaceAt(p.x, 6, p.z), undefined, JSON.stringify(p))
        }
        for (const [t, y] of [
          [-1.4, 0],
          [r.length + 1.4, 6],
        ]) {
          const p = xz(t)
          assert.ok(world.surfaceAt(p.x, y, p.z))
        }
      }
    }
})

test('The surveyed north through route w974021327 is not occupied by the retail return', async () => {
  const { default: walkways } = await import('../../../public/stations/osaka/walkways.json', { with: { type: 'json' } })
  const { points, y } = walkways.paths.find((p) => p.id === 'w974021327')
  const [[x, z], [X, Z]] = points
  assert.equal(y, 6)
  for (let i = 0; i <= 260; i++) {
    const t = i / 260,
      a = x + t * (X - x),
      b = z + t * (Z - z)
    assert.equal(world.walkY(a, y, b, 0.42), y, [a, b].join())
  }
})

test('The frontage stops at the doors onto the JR aisle, not at an imaginary corridor through the returns', () => {
  for (const x of [20.68, 31.21, 36.14, 43.82, 81.26, 90.24, 101.53]) {
    assert.equal(world.walkY(x, 0, -69.514), undefined, x)
    assert.equal(world.walkY(x, 0, -68.63, 0.38), 0, x)
  }
  for (const x of [25.33, 48.5, 72.44])
    for (let z = -68.31; z >= -74.24; z -= 0.11) assert.equal(world.walkY(x, 0, z, 0.401), 0, [x, z].join())
})

test('The west bank and coach apron are joined between the two UNITED ARROWS windows', async (t) => {
  const { makeGuide } = await import('../../../src/core/route.ts')
  const { readFile } = await import('node:fs/promises')
  const { gunzipSync } = await import('node:zlib')
  for (const x of [31.48, 32.74, 34.02])
    for (let z = -85; z <= -74; z += 0.16) assert.equal(world.walkY(x, 0, z, 0.365), 0, [x, z].join())
  const guide = await makeGuide(world, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const a = { x: 32.754, y: 0, z: -85.23 },
    b = { x: 32.754, y: 0, z: -75.41 }
  for (const path of [guide(b)(a), guide(a)(b)]) {
    assert.ok(
      path.length && path.every((p) => p.x >= 31.16 && p.x <= 34.18 && p.y === 0),
      JSON.stringify(path.slice(0, 7)),
    )
  }
})
