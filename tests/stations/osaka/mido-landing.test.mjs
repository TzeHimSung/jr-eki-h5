import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { platforms, platformAt } from '../../../src/stations/osaka/rail/rail.ts'
import * as map from '../../../src/core/world.ts'
const load = () => import('../../../src/stations/osaka/station/midoLandingLayout.ts')
const pin = (id) => w.places.find((p) => p.id === id)
function clear(p, r = 0.332) {
  assert.ok(
    Math.abs(w.walkY(p.x, p.y, p.z, r) - p.y) < 0.0002,
    JSON.stringify([p, w.walkY(p.x, p.y, p.z, r)]),
  )
  assert.ok(w.paid(p), JSON.stringify(p))
}
const guideFor = async (t) => {
  const guide = await makeGuide(w, async (name) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url))),
  )
  t.after(guide.dispose)
  return guide
}
test('The loop line and 11 have their own continuous paid M2 landings, not isolated stubs or the cafe loft', () => {
  for (let x = 65; x < 103; x += 0.173)
    clear({ x, y: 3, z: 39.123 + Math.max(0, (68 - x) / 3) + Math.max(0, Math.min(1, (x - 81) / 7)) })
  for (let z = 17.891; z < 40; z += 0.131) clear({ x: 105.05, y: 3, z })
  for (let x = 79.45; x < 90.124; x += 0.16) clear({ x, y: 3, z: -53.851 })
  for (let z = -40; z < 6; z += 0.125) {
    // The new 1F-2F belts pass through this height; only a level
    // surface would imply a false direct M2 crossing.
    assert.equal(w.surfaceAt(90, 3, z), undefined, 'no false paid crossing')
    assert.equal(w.walkY(81, 3, z), undefined, 'no M2 connection between wells')
  }
  assert.equal(w.walkY(113, 3, 22), undefined)
  assert.ok(!w.paid(pin('deliLoft')))
})
test('JR stairs 44 to 46 and 56 to 58 meet their actual mezzanine, with fixed treads and the adjacent belts', async () => {
  const { midoBanks } = await load()
  for (const [id, no, y, count] of [
    [44, 1, 3, 1],
    [46, 1, 3, 1],
    [45, 11, 3, 2],
    [56, 11, 0, 2],
    [57, 1, 0, 2],
    [58, 1, 0, 2],
  ]) {
    const bank = midoBanks.find((b) => b.id === id)
    assert.equal(bank?.platform, no)
    const stairs = bank.ramps.filter((r) => !r.moving || (!r.paired && !r.direction))
    assert.equal(stairs.length, id === 58 ? 3 : 1, id)
    if (id === 56 || id === 57 || id === 45) {
      const pair = bank.ramps.find((a) => a.paired)
      const up = map.beltLanding(pair, 1, false)
      const down = map.beltLanding(pair, -1, true)
      assert.ok(id === 45 ? up.z > down.z : up.x < down.x, 'ascending belt beside the stairs at ' + id)
    }
    if (id === 58) {
      const lanes = [...bank.ramps].sort((a,b) => a.from.x - b.from.x)
      assert.deepEqual(lanes.map((r) => r.direction ?? 0), [-1, 0, 0, 0, 1])
      assert.ok(lanes[2].w > lanes[1].w && lanes[2].w > lanes[3].w)
      for (const i of [1, 2]) {
        for (const t of [0.05, 0.5, 0.95]) {
          const a = map.rampPoint(lanes[i], lanes[i].length * t, lanes[i].w)
          const b = map.rampPoint(lanes[i+1], lanes[i+1].length * t, -lanes[i+1].w)
          assert.equal(w.walkY((a.x+b.x)/2, a.y, a.z, 0.31), undefined, 'fixed dividers at the loop approach')
        }
      }
    }
    const r = stairs[0]
    if (y === 0) assert.ok(id === 56 ? r.dz < -0.99 : r.dz > 0.99, id)
    else assert.ok(r.dx < -0.97, id)
    const moving = bank.ramps.filter((r) => r.moving)
    assert.equal(moving.flatMap(map.beltDirections).length, count, id)
    assert.ok(
      bank.ramps.every((q) => w.ramps.includes(q) && q.platform === no && q.from.y === y && q.to.y === y + 3),
    )
    for (const q of bank.ramps) {
      const lanes = q.moving
        ? map.beltDirections(q).map((d) => map.beltCenter(q, d))
        : [0, -0.51 * q.w, 0.51 * q.w]
      if (q.moving && !q.direction && !q.paired) lanes.push(0)
      for (const u of lanes) {
        for (let i = 0; i <= 27; i++) clear(map.rampPoint(q, (i * q.length) / 27, u))
        for (const d of [0.69, 1.071, 1.471]) {
          clear({ ...map.rampPoint(q, -d, u), y })
          clear({ ...map.rampPoint(q, q.length + d, u), y: y + 3 })
        }
        if (y === 3) {
          const island = platforms.find((p) => p.number === no)
          const a = map.rampPoint(q, q.length, u),
            b = platformAt(island, a.x)
          assert.ok(Math.abs(a.z - b.z) < b.width / 2 - 1.33, id)
        }
      }
    }
  }
})
test('The QB shop is the southern return of the paid gallery, facing the eastern stairs to 1/2', async () => {
  const { qb, qbFront } = await load()
  const door = pin('qbHouse')
  assert.ok(door && door.jp.includes('QB') && door.y === 3)
  clear(door)
  assert.ok(qb.x > 91 && qb.z > 40 && qb.id === 8)
  for (let i = -8; i <= 8; i++) {
    const u = (i * qb.width) / 17
    const at = (v) => map.localPoint(qb.x, qb.z, qb.yaw, u, v)
    const [x, z] = at(0.846)
    clear({ x, y: 3, z })
    for (const v of [-0.132, -qb.depth + 0.116]) {
      const [x, z] = at(v)
      const clearance=Math.abs(u+qb.width/2-qbFront.centre)
      if (v>-.2 && clearance<qbFront.leaf/2-0.3) clear({x,y:3,z},0.3)
      else assert.equal(w.walkY(x, 3, z), undefined)
    }
  }
})
test('A single direction belt has no fake central rail, never takes navigation backwards and can resume mid-ride', async (t) => {
  const { midoBanks } = await load()
  const guide = await guideFor(t)
  const singles = midoBanks.flatMap((b) => b.ramps).filter((r) => r.direction)
  assert.equal(singles.length, 4)
  assert.deepEqual(singles.map((r) => r.direction).sort(), [-1, -1, 1, 1])
  for (const r of singles) {
    const ride = map.rampPoint(r, r.length * 0.38)
    assert.deepEqual(map.railOffsets(r), [-1, 1])
    assert.equal(map.beltCenter(r, r.direction), 0)
    clear(ride)
    for (const id of ['track1', 'midosujiGate']) {
      const path = guide(pin(id))(ride)
      const end = path.find((q) => Math.abs(q.y - (r.direction > 0 ? r.to.y : r.from.y)) < 0.001)
      assert.ok(end && Math.abs(map.across(r, end.x, end.z)) < 0.07, id)
    }
    const from = map.beltLanding(r, r.direction, false),
      to = map.beltLanding(r, r.direction, true)
    const reverse = guide(from)(to)
    assert.ok(
      reverse.length && reverse.every((q) => Math.abs(q.y - (r.to.y + r.from.y) / 2) > 1.2 || !map.onRamp(r, q.x, q.z)),
      r.from,
    )
  }
})
test('M2 to shops and platforms stays inside; from a public gate it crosses the fare line exactly once', async (t) => {
  const guide = await guideFor(t)
  for (const [id, other] of [
    ['qbHouse', 'track1'],
    ['qbHouse', 'midoBento'],
    ['qbHouse', 'southTicketGate'],
    ['qbHouse', 'midosujiGate'],
    ['midoEleven', 'track11'],
    ['midoEleven', 'midoBento'],
    ['midoEleven', 'midosujiGate'],
    ['midoEleven', 'qbHouse'],
  ]) {
    const from = pin(id),
      to = pin(other)
    assert.ok(from && to, id + other)
    for (const [p, q] of [
      [from, to],
      [to, from],
    ]) {
      const steps = guide(q)(p)
      assert.ok(steps.length, id + ' ' + other)
      assert.equal(
        steps.filter((s, i) => i && w.paid(s) !== w.paid(steps[i - 1])).length,
        Number(w.paid(p) !== w.paid(q)),
      )
      if (other.startsWith('track')) assert.ok(steps.every((s) => s.y >= 2.999))
    }
  }
})

test('Neighboring escalators and independent stairs share a single void with no strip of upper floor between them', async () => {
  const { midoBanks } = await load()
  for (const bank of midoBanks) {
    if (bank.ramps.length !== 2) continue
    const [a, b] = bank.ramps,
      d = Math.sign(map.across(a, b.from.x, b.from.z))
    for (let i = 1; i < 76; i++) {
      const p = map.rampPoint(a, (a.length * i) / 76, d * a.w),
        q = map.rampPoint(b, (b.length * i) / 76, -d * b.w)
      const x = 0.5 * (p.x + q.x),
        z = 0.5 * (p.z + q.z)
      assert.equal(w.walkY(x, a.to.y, z, 0.3), undefined, JSON.stringify([bank.id, x, z]))
      assert.equal(w.surfaceAt(x, a.to.y, z), undefined)
    }
  }
})
