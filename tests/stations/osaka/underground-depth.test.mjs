import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import {
  whityDepthPlan,
  whityDepthSeats,
  whityDepthStaff,
} from '../../../src/stations/osaka/districts/underground/whityDepthLayout.ts'
import {
  diamorDepthPlan,
  diamorDepthSeats,
  diamorDepthStaff,
} from '../../../src/stations/osaka/districts/underground/diamorDepthLayout.ts'
import {
  diamorEv1Lift,
  diamorEv3Lift,
  diamorEv4Lift,
  undergroundPublicLiftPlan,
  undergroundPublicLifts,
  whityIzumiLift,
} from '../../../src/stations/osaka/lifts/undergroundPublicLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const readNav = async (file) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + file, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Wave 4 Underground Contracts: Whity 10 zones, DIAMOR East Wing 61-69, 4 real B1-1F lifts, zero FIORE/Valeria/#22', () => {
  const allPins = [
    ...whityDepthPlan.pins,
    ...diamorDepthPlan.pins,
    ...undergroundPublicLiftPlan.pins,
  ]
  assert.ok(allPins.length >= 23, `expected >= 23 Wave 4 pins, got ${allPins.length}`)

  for (const p of allPins) {
    assert.equal(w.walkY(p.x, p.y, p.z), p.y, `pin ${p.id} not walkable at y=${p.y}`)
    assert.equal(w.paid(p), false, `pin ${p.id} must be public`)
    assert.ok(p.name['zh-CN'].length > 0 && p.name.en.length > 0 && p.jp.length > 0, `missing names on ${p.id}`)
    assert.ok(!/[\u3040-\u30ff\u4e00-\u9fff]/.test(p.name.en), `CJK leaked into EN name on ${p.id}: ${p.name.en}`)
  }

  // Strict 2026-12-15 factual guardrails: NO closed DIAMOR FIORE, NO non-existent Valeria, NO parking-only #22 to 1F
  for (const p of w.places) {
    const text = `${p.id} ${p.name.en} ${p.name['zh-CN']} ${p.jp}`
    assert.ok(!/\bfiore\b|フィオレ|\bvaleria\b|ヴァレリア/i.test(text), `disallowed DIAMOR name leaked: ${text}`)
  }
  assert.equal(undergroundPublicLifts.length, 4)
  for (const bank of undergroundPublicLifts) {
    assert.deepEqual(bank.levels, [-6, 0], `underground public lift ${bank.name.en} must connect B1(-6) <-> 1F(0)`)
    assert.ok(!/#22|parking|駐車場/i.test(bank.name.en + bank.name['zh-CN']), `parking lift #22 leaked: ${bank.name.en}`)
    for (let i = 0; i < bank.levels.length; i++) {
      const y = bank.levels[i]
      const lp = landing(bank, y)
      assert.equal(w.walkY(lp.x, y, lp.z, 0.45), y, `lift ${bank.name.en} landing y=${y} blocked`)
      assert.equal(liftAt(w, lp), bank, `lift ${bank.name.en} landing y=${y} fails liftAt`)
      assert.equal(w.walkY(bank.x, y, bank.z), undefined, `lift ${bank.name.en} shaft y=${y} must be solid`)
      // Opposite non-opening side must NOT summon the lift
      const back = {
        x: bank.x - (lp.x - bank.x),
        y,
        z: bank.z - (lp.z - bank.z),
      }
      assert.notEqual(liftAt(w, back), bank, `lift ${bank.name.en} opposite side at y=${y} must not summon`)
    }
  }

  // Seats & staff walkable checks
  assert.ok(whityDepthSeats.length >= 10 && diamorDepthSeats.length >= 10)
  assert.ok(whityDepthStaff.length + diamorDepthStaff.length >= 15)
  for (const s of [...whityDepthSeats, ...diamorDepthSeats]) {
    assert.equal(w.walkY(s.stand.x, s.y, s.stand.z), s.y, `seat ${s.id} stand not walkable`)
  }
})

test('Wave 4 Underground Routing: public reachability, B1<->1F lift rides, 0 fare crossings & Detour budget < 45k', async () => {
  const guide = await makeGuide(w, readNav)
  const publicLegs = [
    ['atriumPlaza', 'whitySunnyTerrace'],
    ['whitySunnyTerrace', 'whityPetitNorthPlaza'],
    ['whityCenterMall', 'whityAnkerStore'],
    ['whitySouthMall', 'izumi'],
    ['izumi', 'whityIzumiLift1F'],
    ['diamor', 'diamorMarketPortal'],
    ['diamor', 'diamorVarietyOrihica'],
    ['diamor', 'diamorMilanRestrooms'],
    ['diamor', 'diamorSaintMarc'],
    ['diamorSaintMarc', 'diamorPoliceBox'],
    ['diamorPoliceBox', 'diamorEv4Lift1F'],
    ['diamorEv1LiftB1', 'diamorEv1Lift1F'],
    ['diamorEv3LiftB1', 'diamorEv3Lift1F'],
  ]
  for (const [fromId, toId] of publicLegs) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `missing pin for leg ${fromId} -> ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public path ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public route ${fromId} -> ${toId} crossed into JR paid zone`)
    }
  }

  // Verify all 4 real B1 <-> 1F lifts are ridden directly by route guidance
  for (const [bank, b1Id, f1Id] of [
    [whityIzumiLift, 'whityIzumiLiftB1', 'whityIzumiLift1F'],
    [diamorEv1Lift, 'diamorEv1LiftB1', 'diamorEv1Lift1F'],
    [diamorEv3Lift, 'diamorEv3LiftB1', 'diamorEv3Lift1F'],
    [diamorEv4Lift, 'diamorEv4LiftB1', 'diamorEv4Lift1F'],
  ]) {
    const liftPath = guide(pin(f1Id))(pin(b1Id))
    const rides = liftPath.slice(1).map((p, i) => liftStep(w, liftPath[i], p)).filter(Boolean)
    assert.ok(
      rides.some((r) => r.lift === bank),
      `${b1Id} -> ${f1Id} should ride ${bank.name.en}`,
    )
  }

  // Worst-case Detour uint16 A* budget check (< 45,000 nodes)
  const { init, importNavMesh, NavMeshQuery } = await import('recast-navigation')
  const { navZoneMask } = await import('../../../src/core/world.ts')
  await init()
  const pubMesh = importNavMesh(new Uint8Array(await readNav('public.nav'))).navMesh
  try {
    const pairs = [
      ['whitySunnyTerrace', 'skyBuilding'],
      ['whityAnkerStore', 'gfoNorth6fUmekitaFloor'],
      ['diamorPoliceBox', 'hankyu13fDining'],
      ['diamorSaintMarc', 'respire9fGardenNorth'],
      ['whityIzumiLift1F', 'skyBuilding'],
    ]
    for (const [aId, bId] of pairs) {
      const a = pin(aId),
        b = pin(bId)
      const mask = navZoneMask(w.navZones, a) | navZoneMask(w.navZones, b)
      const q = new NavMeshQuery(pubMesh, { maxNodes: 45000 })
      q.defaultFilter.includeFlags = mask
      q.defaultFilter.setAreaCost(1, 50)
      q.defaultFilter.setAreaCost(2, 2.36)
      q.defaultFilter.setAreaCost(3, 1.79)
      q.defaultFilter.setAreaCost(4, 10.5)
      const res = q.computePath(a, b, {
        halfExtents: { x: 2, y: 0.82, z: 2 },
        maxPathPolys: 4096,
        maxStraightPathPoints: 2048,
      })
      q.destroy()
      const end = res.path?.at(-1)
      assert.ok(
        res.success && end && Math.hypot(end.x - b.x, end.y - b.y, end.z - b.z) <= 1,
        `public.nav ${aId} -> ${bId} exceeded 45,000 nodes (mask=0x${mask.toString(16)})`,
      )
    }
  } finally {
    pubMesh.destroy()
  }
})
