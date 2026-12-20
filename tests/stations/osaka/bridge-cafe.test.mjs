import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import * as r from '../../../src/stations/osaka/station/jrStandsLayout.ts'
import { localPoint } from '../../../src/core/world.ts'
import { tracks, trackAt } from '../../../src/stations/osaka/rail/rail.ts'

function point(u, v) {
  const { x, z, yaw } = r.express
  const [X, Z] = localPoint(x, z, yaw, u, v)
  return { x: X, y: 12, z: Z }
}
function ok(p) {
  assert.equal(w.walkY(p.x, p.y, p.z, 0.35), 12, JSON.stringify(p))
  assert.ok(w.paid(p))
}
test('The 3F Express is centered over 8 and 9, not another public-side cafe', () => {
  assert.ok(r.express)
  const { x, z, width, depth, y } = r.express
  assert.match(r.express.name, /デリカフェエキスプレス/)
  assert.ok(x > 18 && x + depth < 34 && x + depth > 33.1 && y === 12)
  for (const n of [8, 9]) {
    const axis = trackAt(tracks[n - 1], x + 12).z
    assert.ok(Math.abs(z - axis) < 3)
  }
  const stairs = w.ramps.filter((a) => a.platform && a.to.y === 12)
  const p7 = stairs.find((a) => a.platform === 7),
    p9 = stairs.find((a) => a.platform === 9)
  assert.ok(z - width / 2 > p9.to.z + p9.w + 1.12)
  assert.ok(z + width / 2 < p7.to.z - p7.w - 1.12)
  for (const q of [point(0, -depth + 0.1), point(width / 2 - 0.1, -5), point(-width / 2 + 0.1, -5)])
    assert.equal(w.walkY(q.x, q.y, q.z, 0.05), undefined)
})

test('All 22 seats occupy closed space; two rows of four flank the open window bay', () => {
  const seats = r.expressSeats
  assert.ok(seats)
  const n = (bar) => seats.filter((f) => f.window === bar).reduce((a, f) => a + f.seats, 0)
  assert.equal(n(true), 8)
  assert.equal(n(false), 14)
  assert.deepEqual(
    seats.filter((f) => f.window).map((f) => f.seats),
    [4, 4],
  )
  for (const f of seats) {
    const p = point(f.x, f.z)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.1), undefined)
  }
  for (let i = 0; i <= 70; i++) {
    ok(point(r.expressDoor, 1.5 - i * 0.16))
    ok(point(0, -9.81 - i * 0.029))
  }
})

test('The guide reaches the railway view via the actual door in each direction', async (t) => {
  const cafe = w.places.find((p) => p.id === 'expressCafe')
  assert.ok(cafe?.jp.includes('エキスプレス') && cafe.name.en.includes('Express'))
  ok(cafe)
  const door = point(r.expressDoor, 0)
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const id of ['bridgeGate', 'track9', 'track8', 'track1', 'bento11', 'deliMido']) {
    const start = w.places.find((p) => p.id === id)
    for (const [a, b] of [
      [start, cafe],
      [cafe, start],
    ]) {
      const path = guide(b)(a)
      assert.ok(
        path.length &&
          path.some((v) => Math.abs(v.x - door.x) < 0.33 && Math.abs(v.z - door.z) < 1.19 && v.y === 12),
        id,
      )
      assert.equal(
        path.filter((q, i) => i && w.paid(q) !== w.paid(path[i - 1])).length,
        Number(!w.paid(start)),
      )
    }
  }
})
