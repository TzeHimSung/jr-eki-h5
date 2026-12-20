import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { rampPoint, beltCenter, beltLanding, across, localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import * as l from '../../../src/stations/osaka/districts/east/linksLayout.ts'
import data from '../../../public/stations/osaka/walkways.json' with { type: 'json' }
import osm from '../../../public/stations/osaka/street.json' with { type: 'json' }

function clear(q, r = 0.34) {
  assert.ok(Math.abs(w.walkY(q.x, q.y, q.z, r) - q.y) < 0.01, JSON.stringify(q))
  assert.ok(!w.paid(q))
}
function entrance(id) {
  const { x, z } = osm.walkways.find((p) => p.id === 'n' + id)
  return l.linksPlan.ramps.find((r) => r.to.y === 0 && Math.hypot(r.to.x - x, r.to.z - z) < 0.104)
}
const point = (u, v, y = 0) => {
  const [x, z] = l.linksPlan.at(l.visionSite).point(u, v)
  return { x, y, z }
}
const pin = (id) => w.places.find((q) => q.id === id)
test('Street grid stairs 3-2 and 3-4 are separate M16 exits 4 and 5, not the shop escalators', () => {
  assert.equal(entrance(5916069661), l.exitFour)
  assert.equal(entrance(5916069662), l.exitFive)
  for (const r of [l.exitFour, l.exitFive]) {
    assert.ok(r && !r.moving && r.from.y === -6 && r.w > 1.26)
    for (let j = 0; j <= 76; j++)
      for (const s of [-0.6, 0, 0.6]) clear(rampPoint(r, (r.length * j) / 76, s * r.w))
    for (const d of [1, 1.5, 2]) {
      clear({ ...rampPoint(r, -d), y: -6 })
      clear({ ...rampPoint(r, r.length + d), y: 0 })
    }
  }
  for (const id of [794334803, 794334807, 794334808]) {
    const { points } = data.paths.find((a) => a.id === 'w' + id)
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        [X, Z] = points[j]
      for (let i = 0; i <= 32; i++) clear({ x: x + ((X - x) * i) / 32, y: 0, z: z + ((Z - z) * i) / 32 })
    }
  }
})
test('Inside the LINKS opening the two escalators are left of the fixed steps looking up, with free aprons', () => {
  const r = l.visionBelts,
    s = l.exitFive
  assert.ok(r?.moving && r.paired && s && !s.moving)
  assert.ok(Math.abs(r.length - s.length) < 0.005 && Math.abs(r.dz - s.dz) < 0.001)
  const offset = across(s, r.to.x, r.to.z)
  assert.ok(offset >= s.w + r.w - 0.004 && offset < s.w + r.w + 0.46, offset)
  for (const d of [1, -1]) {
    const lane = beltCenter(r, d)
    for (const edge of [-0.73, 0, 0.73]) {
      const dx = lane + edge * (r.w * 0.5 - 0.4)
      for (let j = 0; j <= 68; j++) {
        const p = rampPoint(r, (j * r.length) / 68, dx)
        clear(p)
        assert.ok(across(s, p.x, p.z) > s.w)
      }
    }
    for (const arrival of [false, true]) clear(beltLanding(r, d, arrival))
  }
  for (const u of [-4.61, -3.34, -1.07, 0, 2.137, 3.44]) {
    clear(point(u, -15.06))
    clear(point(u, -0.129, -6))
  }
  for (const p of [l.exitFive.to, l.visionBelts.to]) assert.ok(Math.hypot(p.x - 202.7, p.z + 153.4) < 5.1)
})
test('An actual public route connects M16 North and each stair, with no diversion up the sales floors', async (t) => {
  const guide = await makeGuide(w, async (file) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + file, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const [id, stair] of [
    ['metro4', l.exitFour],
    ['metro5', l.exitFive],
  ]) {
    const start = pin('metroNorth'),
      end = pin(id)
    assert.ok(end && end.y === 0)
    clear(end)
    for (const [a, b] of [
      [start, end],
      [end, start],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && path.every((q) => q.y <= 0.04 && q.y >= -6.005 && !w.paid(q)))
      const hits = path.filter((q) => Math.abs(q.y + 3) < 1.24)
      assert.ok(hits.length && hits.every((q) => Math.hypot(q.x - stair.to.x, q.z - stair.to.z) < 11.5), id)
    }
  }
})
test('The two pub lanes finish north of the 5 entrance and the B1 tenants follow the two mapped clusters', () => {
  assert.ok(pin('oishii').z < -167)
  for (const [x, z, name] of [
    [204.1, -175.2, 'ボトルバード'],
    [207.8, -180.5, 'ニューすしセンター200'],
    [210.9, -176.9, '竹乃屋'],
    [209.4, -189.8, '焼肉ジャパン'],
    [203.6, -189.6, 'うまいもん酒場 源喜'],
  ]) {
    const row = l.linksRows.find((q) => q.y === -6 && q.stores.some(([s]) => s === name))
    assert.ok(row, name)
    const i = row.stores.findIndex(([s]) => s === name)
    const [X, Z] = localPoint(row.site.x, row.site.z, row.site.yaw, row.x, row.z)
    const [a, b] = localPoint(
      X,
      Z,
      row.site.yaw + row.yaw,
      row.length * ((i + 0.5) / row.stores.length - 0.5),
      -row.depth / 2,
    )
    assert.ok(Math.hypot(x - a, z - b) < 4.2, JSON.stringify([name, a, b]))
  }
  for (const u of [-4.41, 4.26])
    for (let v = -11; v < 12; v += 0.3) {
      const [x, z] = l.linksPlan.at(l.oishii).point(u, v)
      clear({ x, y: -6, z })
    }
})
