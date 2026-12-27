import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'

const root = new URL('../../public/shared/maps/atlas/', import.meta.url)
const span = 6400
const layers = ['shinkansen', 'jr', 'rail', 'motorway', 'trunk', 'road', 'block', 'river', 'water', 'park']

function load(key) {
  const url = new URL(`${key}.bin`, root)
  assert.ok(existsSync(url), `Missing offline atlas: ${key}`)
  return JSON.parse(gunzipSync(readFileSync(url)))
}

function local(lon, lat) {
  const x = Math.round((lon - 122) * 9000), y = Math.round((46 - lat) * 11100)
  const tile = load(`${Math.floor(x / span)}-${Math.floor(y / span)}`)
  return { tile, x, y }
}

test('The lightweight country map has both rail networks without detailed road layers', () => {
  const japan = load('japan'), overview = load('overview')
  for (const layer of ['shinkansen', 'jr']) {
    assert.ok(japan[layer].startsWith('M'))
    assert.ok(japan[layer].length < overview[layer].length)
  }
  for (const layer of ['trunk', 'road', 'block']) assert.equal(japan[layer], undefined)
})

test('The offline atlas indexes every tile and keeps paths and highway shields within its bounds', () => {
  const overview = load('overview')
  const files = readdirSync(root).filter((name) => /^\d+-\d+\.bin$/.test(name)).map((name) => name.slice(0, -4))
  assert.deepEqual([...overview.tiles].sort(), files.sort())
  for (const layer of ['shinkansen', 'jr', 'motorway', 'trunk', 'river', 'water']) assert.ok(overview[layer], layer)
  assert.ok(overview.refs.some(([, , ref]) => ref === 'E1'))
  assert.ok(overview.refs.some(([, , ref]) => ref === '1'))
  for (const key of overview.tiles) {
    const [col, row] = key.split('-').map(Number)
    const inside = (x, y) => x >= col * span && x <= (col + 1) * span && y >= row * span && y <= (row + 1) * span
    const { refs = [], land, places, ...paths } = load(key)
    assert.ok(Object.keys(paths).length || land || places?.length, key)
    for (const [x, y, ref] of refs) {
      assert.ok(inside(x, y), key)
      assert.match(ref, /^[A-Z]?\d{1,3}[A-Z]?$/)
    }
    for (const [layer, path] of Object.entries(paths)) {
      assert.ok(layers.includes(layer) && path.startsWith('M') && path.includes('L'), `${key}: ${layer}`)
      if (layer === 'park' || layer === 'water') assert.ok(path.endsWith('Z'))
      let parsed = 0
      for (const [command, x, y] of path.matchAll(/[ML](\d+),(\d+)Z?/gy)) {
        if (!inside(+x, +y)) assert.fail(`${key}: ${layer} at ${x},${y}`)
        parsed += command.length
      }
      assert.equal(parsed, path.length, `${key}: malformed ${layer} path`)
    }
  }
})

test('Railway layers distinguish operating Shinkansen lines from conventional tracks and test routes', () => {
  function near(lon, lat, layer, distance) {
    const { tile, x, y } = local(lon, lat)
    let previous
    for (const [, op, a, b] of (tile[layer] ?? '').matchAll(/([ML])(\d+),(\d+)/g)) {
      if (op === 'L') {
        const [u, v] = previous
        const dx = a - u, dy = b - v
        const t = Math.min(1, Math.max(0, ((x - u) * dx + (y - v) * dy) / (dx ** 2 + dy ** 2)))
        if (Math.hypot(x - u - dx * t, y - v - dy * t) < distance) return true
      }
      previous = [+a, +b]
    }
    return false
  }
  assert.ok(near(135.5002, 34.7335, 'shinkansen', 25))
  assert.ok(near(135.4955732, 34.7022133, 'jr', 15))
  assert.ok(!near(135.4955732, 34.7022133, 'shinkansen', 150))
  assert.ok(near(139.7667060, 35.6812546, 'shinkansen', 25))
  assert.ok(near(139.7005142, 35.6902618, 'jr', 15))
  assert.ok(near(141.3508, 43.0686, 'jr', 20))
  assert.ok(!near(141.3508, 43.0686, 'shinkansen', 150))
  assert.ok(!near(138.9251503, 35.583234, 'shinkansen', 50), 'Yamanashi test track')
  assert.ok(near(140.327, 38.249, 'shinkansen', 30), 'Yamagata shared tracks')
  assert.ok(near(140.1296, 39.7168, 'shinkansen', 30), 'Akita shared tracks')
  assert.ok(near(140.7216313, 39.7000519, 'shinkansen', 5), 'Komachi shares the Tazawako Line')
})

test('Every guide city has streets, water and green spaces near its centre', () => {
  const cities = JSON.parse(readFileSync(new URL('../../tools/menu-cities.json', import.meta.url)))
  assert.equal(cities.length, 60)
  for (const { id, lon, lat } of cities) {
    const { tile, x, y } = local(lon, lat)
    for (const layer of ['road', 'block', 'water', 'park']) {
      let localPoints = 0
      for (const [, a, b] of (tile[layer] ?? '').matchAll(/[ML](\d+),(\d+)/g)) {
        if (Math.hypot(a - x, b - y) < 300 && ++localPoints >= 20) break
      }
      assert.ok(localPoints >= 20, `${id}: missing ${layer}`)
    }
  }
})
