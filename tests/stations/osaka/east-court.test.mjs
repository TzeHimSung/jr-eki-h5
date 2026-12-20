import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, beltCenter, rampPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const court = () => import('../../../src/stations/osaka/station/eastCourtLayout.ts')
function at({ x, y = 0, z, yaw }, u, v) {
  const [X, Z] = localPoint(x, z, yaw, u, v)
  return { x: X, y, z: Z }
}
function clear(p, r = 0.34) {
  assert.equal(w.walkY(p.x, p.y, p.z, r), p.y, JSON.stringify(p))
  assert.ok(!w.paid(p), JSON.stringify(p))
}
function closed(p) {
  assert.equal(w.walkY(p.x, p.y, p.z, 0.08), undefined, JSON.stringify(p))
}
test('The placeholder shops and their invisible obstacles are gone from East Court', () => {
  assert.deepEqual(
    w.obstacles.filter((o) => ['eastCourt', 'midosuji'].includes(o.directory)),
    [],
  )
  clear({ x: 138, y: 0, z: 11 })
  clear({ x: 129.8, y: 0, z: -9 })
})

test('North books, Episode, Ikari, Deli Cafe and south counters face the right public aisles', async () => {
  const { eastCourt } = await court()
  assert.deepEqual(
    eastCourt.map((s) => s.id),
    [8, 9, 10, 11, 12, 13, 14],
  )
  const [books, cosmetics, market, deli, noodles, seven, buns] = eastCourt
  for (const [i, pattern] of [
    /ブックスタジオ/,
    /エピソード/,
    /いかり/,
    /デリカフェ/,
    /麺家/,
    /ハートイン/,
    /551/,
  ].entries())
    assert.match(eastCourt[i].name, pattern)
  assert.ok(books.x > 163 && books.z < -57 && Math.sin(books.yaw) < -0.99)
  assert.ok(cosmetics.z < market.z && market.z < deli.z && noodles.z < seven.z && buns.z > seven.z)
  assert.ok(buns.x < 115 && Math.sin(buns.yaw) > 0.99)
  for (const s of [cosmetics, market, deli, noodles, seven]) assert.ok(s.x > 128 && Math.sin(s.yaw) < -0.99)
  for (const s of eastCourt) {
    for (const u of [-0.41, 0, 0.41]) {
      clear(at(s, u * s.width, 0.804))
      if (s !== deli) closed(at(s, u * s.width, -1))
    }
  }
  clear(at(deli, -3.75, -0.44))
  for (const u of [-10, -8, 0, 6, 10]) closed(at(deli, u, -0.14))
})

test('Exit 9 at the head of the East Court escalators is not the stair by the south bus apron', async () => {
  const stairs = w.ramps.find((r) => r.from.y === -6 && r.to.x === 128.4 && r.to.z === 46.9)
  const esc = w.ramps.find((r) => r.from.y === -6 && Math.hypot(r.to.x - 148.2, r.to.z - 16.3) < 0.16)
  assert.ok(esc?.moving && esc.paired && esc.dz < -0.99, 'exit 9 escalators')
  assert.ok(stairs && !stairs.moving, 'exit 8 stairs')
  for (const d of [-1, 1]) {
    for (const v of [1, 2, 3.3]) {
      clear({ ...rampPoint(esc, -v, beltCenter(esc, d)), y: -6 })
      clear({ ...rampPoint(esc, esc.length + v, beltCenter(esc, d)), y: 0 })
    }
  }
  for (let i = 0; i < 105; i++) clear({ x: 123 + i * 0.24, y: 0, z: 12.29 })
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  try {
    const a = w.places.find((p) => p.id === 'midosujiGate'),
      b = w.places.find((p) => p.id === 'metroUmeda')
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const steps = guide(to)(from)
      assert.ok(steps.length && steps.every((p) => !w.paid(p)))
      assert.ok(
        steps.some((p) => Math.abs(p.x - 148.2) < 1.6 && p.z > 16 && p.z < 29),
        'wrong metro entrance: ' + JSON.stringify(steps.slice(0, 14)),
      )
    }
  } finally {
    guide.dispose()
  }
})

test('The public JR passages retain the tactile aisle, open folds, ticket machines and bus crossing', async () => {
  const { portals } = await court()
  assert.deepEqual(
    portals.map((p) => p.jp),
    ['御堂筋北口', '御堂筋南口'],
  )
  for (const portal of portals) {
    for (const u of [0, portal.width / 2, -portal.width / 2]) closed(at(portal, u, 0))
    for (const d of [-1, 1]) for (let v = -2; v <= 2; v += 0.21) clear(at(portal, (portal.width * d) / 4, v))
  }
  for (let z = -59; z < 56; z += 0.16) clear({ x: 120, y: 0, z })
  for (const z of w.midoTicketEnds) for (let i = -3; i <= 3; i++) clear({ x: 109.81, y: 0, z: z + i })
  for (let x = 139; x < 156; x += 0.2) clear({ x, y: 0, z: 40.12 })
})

test('The B1 Lawson marks the west side of the exit 9 turn, with a free landing outside the Metro gates', async () => {
  const { lawson } = await court()
  assert.ok(lawson && lawson.y === -6 && lawson.x < 146 && lawson.z > 17 && lawson.z < 30)
  for (const u of [-2, 0, 2]) {
    closed(at(lawson, u, -1))
    clear(at(lawson, u, 1))
  }
})
