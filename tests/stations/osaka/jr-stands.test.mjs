import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, rampPoint, beltCenter, beltDirections } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { stationLeases } from '../../../src/stations/osaka/station/stationLeases.ts'

const layout = () => import('../../../src/stations/osaka/station/jrStandsLayout.ts')
const place = (id) => w.places.find((p) => p.id === id)
function point({ x, y, z, yaw }, u, v) {
  const [X, Z] = localPoint(x, z, yaw, u, v)
  return { x: X, y, z: Z }
}
function clear(p, paid, r = 0.36) {
  assert.equal(w.walkY(p.x, p.y, p.z, r), p.y, JSON.stringify(p))
  assert.equal(w.paid(p), paid, JSON.stringify(p))
}
function checkBooth(s, paid) {
  for (const u of [-1, 0, 1]) {
    const x = u * (s.width / 2 - 0.14)
    for (const v of [-0.15, -s.depth * 0.5, -s.depth + 0.15]) {
      const p = point(s, x, v)
      if (s.kind === 'menya' && u === 0 && v > -2.6) {
        clear(p, paid, 0.25)
      } else {
        assert.equal(w.walkY(p.x, p.y, p.z, 0.061), undefined, s.name)
      }
    }
    for (const v of [0.54, 1.1, 1.65]) clear(point(s, x, v), paid)
  }
}

test('East Court does not put the Midosuji ekiben on the public side', () => {
  for (const shop of w.obstacles.filter((o) => o.y === 0 && o.x0 >= 108 && o.z0 < 46 && o.z1 > -60))
    assert.ok(!stationLeases[shop.directory].stores.some(([name]) => name.includes('旅弁当')), shop.directory)
})

test('The six JR booths are in the paid hall and in the correct stair bays', async () => {
  const { midoPaid } = await layout()
  assert.deepEqual(
    midoPaid.map((s) => s.id),
    [1, 2, 3, 4, 5, 6],
  )
  const [bento, north, south, warabi, soba, pie] = midoPaid
  assert.deepEqual(
    midoPaid.map((s) => s.kind),
    ['bento', 'kiosk', 'kiosk', 'warabi', 'menya', 'potato'],
  )
  assert.ok(north.x > bento.x && north.z < -17 && bento.z < -17)
  assert.ok(south.x > warabi.x && south.z > 23 && south.z < 39)
  assert.ok(Math.abs(pie.x - warabi.x) < 3 && Math.abs(pie.x - bento.x) < 3 && pie.z > -14 && pie.z < 1)
  assert.ok(soba.x < 63 && warabi.z > 5 && warabi.z < 17 && Math.abs(warabi.z - soba.z) < 4)
  for (const s of midoPaid) {
    assert.equal(s.y, 0)
    checkBooth(s, true)
  }
})

test('Through lines for all six stairs and the cross-aisle from Midosuji stay unobstructed', () => {
  const starts = w.ramps.filter((r) => r.from.y === 0 && r.platform && r.from.x > 58)
  assert.deepEqual(
    [...new Set(starts.map((r) => r.platform))].sort((a, b) => a - b),
    [1, 3, 5, 7, 9, 11],
  )
  for (const r of starts) {
    const [x, z] = localPoint(r.from.x, r.from.z, Math.atan2(r.dx, r.dz), r.paired ? r.w * 0.5 : 0, -1.482)
    clear({ x, y: 0, z }, true)
    if (r.to.y !== 6) continue
    for (const d of beltDirections(r))
      for (let i = 0; i < 22; i++) {
        const p = rampPoint(r, -0.5 - i * 0.21, beltCenter(r, d))
        clear({ ...p, y: 0 }, true)
      }
  }
  for (const x of [79.3, 80.4, 81.3])
    for (let i = 0; i <= 480; i++) clear({ x, y: 0, z: -53.1 + i * 0.2 }, true)
  for (const z of [-14.67, -13.1, -11.35])
    for (let i = 0; i <= 131; i++) clear({ x: 80.1 + i * 0.2, y: 0, z }, true)
})

async function guideFor(t) {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  return guide
}

function directions(guide, booth, ids, paid) {
  const target = point(booth, 0, 1.27)
  for (const id of ids) {
    const start = place(id)
    for (const [a, b] of [
      [target, start],
      [start, target],
    ]) {
      const steps = guide(b)(a)
      const p = [a, ...steps, b]
      assert.ok(steps.length, [id, booth.name].join())
      assert.equal(
        p.filter((q, i) => i && w.paid(q) !== w.paid(p[i - 1])).length,
        Number(w.paid(start) !== paid),
        [id, booth.name].join(),
      )
    }
  }
}

test('The paid food aisle is routable from both ticket lines and the platforms without leaving the station', async (t) => {
  const { midoPaid } = await layout()
  const stop = place('midoBento')
  assert.ok(stop && stop.y === 0 && stop.jp.includes('旅弁当') && stop.name.en.includes('Midosuji'))
  clear(stop, true)
  assert.ok(Math.hypot(stop.x - midoPaid[0].x, stop.z - midoPaid[0].z) < 3.5)
  const guide = await guideFor(t)
  for (const s of midoPaid)
    directions(guide, s, ['midosujiGate', 'southTicketGate', 'track1', 'track11', 'track5'], true)
})
