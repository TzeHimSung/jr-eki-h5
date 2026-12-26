import { test } from 'node:test'
import assert from 'node:assert/strict'
import { landing } from '../../../src/core/lift.ts'
import { pedestrians } from '../../../src/core/pedestrians.ts'
import * as w from '../../../src/stations/osaka/world.ts'

test('All stationary queues and meeting points stand on walkable ground clear of every lift landing', () => {
  for (const [kind, list] of [
    ['queue', w.queues],
    ['meetingPoint', w.meetingPoints],
  ]) {
    for (const q of list) {
      assert.equal(w.walkY(q.x, q.y, q.z, 0.35), q.y, `blocked ${kind} at ${JSON.stringify(q)}`)
      for (const bank of w.lifts) {
        for (const y of bank.levels) {
          if (q.y !== y) continue
          const lp = landing(bank, y)
          assert.ok(
            Math.hypot(q.x - lp.x, q.z - lp.z) >= 1.35,
            `${kind} too close to ${bank.name.en} on y=${y}`,
          )
        }
      }
    }
  }
})

test('New 2026 landmarks and food hall host evening visitors and uniformed kitchen staff', () => {
  const crowd = pedestrians(w)
  assert.ok(crowd.agents.length >= 2550, `expected lively crowd, got ${crowd.agents.length}`)
  const foodHallStaff = w.staff.filter((s) => s.y === -12 && s.x > 250 && s.z < -150 && s.role === 'food')
  assert.equal(foodHallStaff.length, 17, 'expected 17 uniformed kitchen clerks across UMEDA FOOD HALL B2')

  const near = (id, radius) => {
    const pin = w.places.find((p) => p.id === id)
    assert.ok(pin, 'missing pin ' + id)
    return crowd.agents.filter((a) => a.y === pin.y && Math.hypot(a.x - pin.x, a.z - pin.z) < radius).length
  }
  assert.ok(near('brickMuseum', 14) >= 5, 'Hankyu Brick Museum should have evening viewers')
  assert.ok(near('umedaIceRink', 18) >= 8, 'Umeda Ice Rink should have evening spectators & walkers')
  assert.ok(near('tedHyber', 8) >= 2, 'TED HYBER should have evening sightseers')
  assert.ok(near('umedaFoodHall', 35) >= 20, 'UMEDA FOOD HALL B2 should have evening diners & chefs')
  assert.ok(near('diamorSnowFantasy', 12) >= 4, 'DIAMOR Snow Fantasy tree should have evening viewers')
})

test('All 291 Osaka/Umeda places and 40 lifts have unique IDs, complete non-generic bilingual copy, and self-consistent zone()', () => {
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/
  const ids = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), 'duplicate place id: ' + p.id)
    ids.add(p.id)
    assert.ok(p.name['zh-CN']?.trim(), 'missing zh-CN name: ' + p.id)
    assert.ok(p.name.en?.trim(), 'missing en name: ' + p.id)
    assert.ok(!cjk.test(p.name.en), 'CJK/Kana in en name: ' + p.id + ' -> ' + p.name.en)
    assert.ok(p.jp?.trim(), 'missing jp name: ' + p.id)
    assert.ok(p.info?.['zh-CN']?.trim(), 'missing zh-CN info: ' + p.id)
    assert.ok(p.info?.en?.trim(), 'missing en info: ' + p.id)
    assert.ok(!cjk.test(p.info.en), 'CJK/Kana in en info: ' + p.id + ' -> ' + p.info.en)
    assert.ok(!p.info['zh-CN'].includes('大阪站及梅田步行网络'), 'generic zh-CN placeholder info: ' + p.id)
    assert.ok(!p.info.en.includes('Umeda walking network'), 'generic en placeholder info: ' + p.id)
    const z = w.zone(p)
    assert.equal(z.id, p.id, `zone(${p.id}) resolved to ${z.id}`)
  }
  assert.ok(w.places.length >= 297)
  assert.ok(w.lifts.length >= 55, `expected >= 55 lifts, got ${w.lifts.length}`)
  for (const bank of w.lifts) {
    assert.ok(bank.name['zh-CN']?.trim(), 'missing lift zh-CN name: ' + bank.id)
    assert.ok(bank.name.en?.trim(), 'missing lift en name: ' + bank.id)
    assert.ok(!cjk.test(bank.name.en), 'CJK/Kana in lift en name: ' + bank.id)
    for (const s of bank.stops) {
      if (s.label) assert.ok(!cjk.test(s.label.en), 'CJK/Kana in lift stop label: ' + bank.id)
    }
  }
})
