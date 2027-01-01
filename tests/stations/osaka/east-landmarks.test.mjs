import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import {
  hepFivePlan,
  hepFiveSeats,
  hepFiveStaff,
} from '../../../src/stations/osaka/districts/east/hepFiveLayout.ts'
import {
  hepNavioPlan,
  hepNavioSeats,
  hepNavioStaff,
} from '../../../src/stations/osaka/districts/east/hepNavioLayout.ts'
import {
  nuChayamachiPlan,
  nuChayamachiSeats,
  nuChayamachiStaff,
} from '../../../src/stations/osaka/districts/east/nuChayamachiLayout.ts'
import {
  estFoodhallPlan,
  estFoodhallSeats,
  estFoodhallStaff,
} from '../../../src/stations/osaka/districts/east/estFoodhallLayout.ts'
import {
  eastLandmarkLiftPlan,
  eastLandmarkLifts,
  hepFiveGlassLift,
  hepNavioLift,
  nuChayamachiLift,
} from '../../../src/stations/osaka/lifts/eastLandmarkLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const readNav = async (file) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + file, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Wave 5 East Landmarks Contracts: HEP FIVE B1-7F, HEP NAVIO B1-5F, NU B1-6F, EST 1F & 3 Lifts', () => {
  const allPins = [
    ...hepFivePlan.pins,
    ...hepNavioPlan.pins,
    ...nuChayamachiPlan.pins,
    ...estFoodhallPlan.pins,
    ...eastLandmarkLiftPlan.pins,
  ]
  assert.ok(allPins.length >= 75, `expected >= 75 Wave 5 pins, got ${allPins.length}`)

  for (const p of allPins) {
    assert.equal(w.walkY(p.x, p.y, p.z), p.y, `pin ${p.id} not walkable at y=${p.y}`)
    assert.equal(w.paid(p), false, `pin ${p.id} must be public`)
    assert.ok(p.name['zh-CN'].length > 0 && p.name.en.length > 0 && p.jp.length > 0, `missing names on ${p.id}`)
    assert.ok(!/[\u3040-\u30ff\u4e00-\u9fff]/.test(p.name.en), `CJK leaked into EN name on ${p.id}: ${p.name.en}`)
  }

  // HUD Floor Anchors (no narrow arrival box) on every new floor
  for (const id of [
    'hepFiveB1', 'hepFive2f', 'hepFive3f', 'hepFive4f', 'hepFive5f', 'hepFive6f', 'hepFive7f',
    'hepNavioB1', 'hepNavio2f', 'hepNavio3f', 'hepNavio4f', 'hepNavio5f',
    'nuB1Main', 'nu2fMain', 'nu3fMain', 'nu4fMain', 'nu5fMain', 'nu6fMain',
    'estUmeda1f',
  ]) {
    const p = pin(id)
    assert.ok(p, `missing floor anchor pin ${id}`)
    assert.equal(p.arrival, undefined, `floor anchor ${id} must omit arrival box`)
  }

  // Strict 2026-12-15 factual checks:
  // 1) TOWER VINYL relocated from 3F to 4F on 2025-02-07 -> strictly y=15 (4F)
  const vinyl = pin('nu4fTowerVinyl')
  assert.equal(vinyl?.y, 15, 'TOWER VINYL must be on 4F (y=15)')
  assert.equal(w.floorLabel(vinyl), '4F')
  assert.equal(w.floorLabel(pin('nu3fAnimate')), '3F')
  assert.equal(w.floorLabel(pin('nu6fTowerRecords')), '6F')
  assert.equal(w.floorLabel(pin('hepFiveFerrisBoarding')), '7F')

  // 2) HEP FIVE 7F Ferris wheel pit / gondolas at axle (418.65, 49.65) strictly non-enterable
  assert.equal(w.walkY(418.65, 26, 49.65), undefined, 'Ferris wheel axle pit must be unwalkable at 7F')

  // 3) All 3 commercial lift banks (20 stops) pass landing, liftAt, solid shaft & opposite-side rejection
  assert.equal(eastLandmarkLifts.length, 3)
  assert.deepEqual(hepFiveGlassLift.levels, [0, 6, 12, 15, 18, 22, 26])
  assert.deepEqual(hepNavioLift.levels, [-6, 0, 6, 12, 15, 18])
  assert.deepEqual(nuChayamachiLift.levels, [-6, 0, 6, 12, 15, 18, 22])
  for (const bank of eastLandmarkLifts) {
    for (const y of bank.levels) {
      const lp = landing(bank, y)
      assert.equal(w.walkY(lp.x, y, lp.z, 0.45), y, `${bank.name.en} landing y=${y} blocked`)
      assert.equal(liftAt(w, lp), bank, `${bank.name.en} landing y=${y} fails liftAt`)
      assert.equal(w.walkY(bank.x, y, bank.z), undefined, `${bank.name.en} shaft y=${y} must be solid`)
      const back = { x: bank.x - (lp.x - bank.x), y, z: bank.z - (lp.z - bank.z) }
      assert.notEqual(liftAt(w, back), bank, `${bank.name.en} opposite side y=${y} must not summon`)
    }
  }

  // Seats & staff checks
  assert.ok(hepFiveSeats.length >= 16 && hepNavioSeats.length >= 16 && nuChayamachiSeats.length >= 20 && estFoodhallSeats.length >= 20)
  assert.ok(hepFiveStaff.length + hepNavioStaff.length + nuChayamachiStaff.length + estFoodhallStaff.length >= 80)
  for (const s of [...hepFiveSeats, ...hepNavioSeats, ...nuChayamachiSeats, ...estFoodhallSeats]) {
    assert.equal(w.walkY(s.stand.x, s.y, s.stand.z), s.y, `seat ${s.id} stand not walkable`)
  }
})

test('Wave 5 East Landmarks Routing: Whity<->HEP B1 links, full vertical lift/escalator rides, 0 fare crossings & Detour < 45k', async () => {
  const guide = await makeGuide(w, readNav)
  const publicLegs = [
    ['whitySunnyTerrace', 'hepFiveB1'],
    ['hepFiveB1', 'hepFiveBeamsStreet'],
    ['hepFiveBeamsStreet', 'hepFive6fMunyugurumi' in {} ? 'hepFiveMunyugurumi' : 'hepFiveMunyugurumi'],
    ['hepFiveMunyugurumi', 'hepFiveTamlo'],
    ['hepFiveTamlo', 'hepFiveFerrisBoarding'],
    ['whitySunnyTerrace', 'hepNavioB1'],
    ['hepNavioB1', 'hepNavio1fStage1'],
    ['hepNavio1fStage1', 'hepNavio3fJimmyChooCafe'],
    ['hepNavio3fJimmyChooCafe', 'hepNavio4fLondonTeaRoom'],
    ['hepNavio4fLondonTeaRoom', 'hepNavio5fGarage'],
    ['nuChayamachi', 'nuB1Feelcycle'],
    ['nuChayamachi', 'nu3fAnimate'],
    ['nu3fAnimate', 'nu4fTowerVinyl'],
    ['nu4fTowerVinyl', 'nu4fGiGO'],
    ['nu4fGiGO', 'nu6fTowerRecords'],
    ['atriumPlaza', 'estWestEntrance'],
    ['estWestEntrance', 'estStandardProducts'],
    ['estStandardProducts', 'estFoodhall'],
  ]
  for (const [aId, bId] of publicLegs) {
    const a = pin(aId),
      b = pin(bId)
    assert.ok(a && b, `missing pin ${aId} or ${bId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public path ${aId} -> ${bId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `${aId} -> ${bId} crossed into JR paid zone`)
  }

  // Lift shortcut rides on all 3 Wave 5 banks
  for (const [bank, fromId, toId] of [
    [hepFiveGlassLift, 'hepFiveLift1', 'hepFiveLift7'],
    [hepNavioLift, 'hepNavioLiftB1', 'hepNavioLift5'],
    [nuChayamachiLift, 'nuChayamachiLiftB1', 'nuChayamachiLift6'],
  ]) {
    const lp = guide(pin(toId))(pin(fromId))
    const rides = lp.slice(1).map((p, i) => liftStep(w, lp[i], p)).filter(Boolean)
    assert.ok(
      rides.some((r) => r.lift === bank),
      `${fromId} -> ${toId} should ride ${bank.name.en}`,
    )
  }

  // Worst-case Detour uint16 A* budget check (< 45,000 nodes)
  const { init, importNavMesh, NavMeshQuery } = await import('recast-navigation')
  const { navZoneMask } = await import('../../../src/core/world.ts')
  await init()
  const pubMesh = importNavMesh(new Uint8Array(await readNav('public.nav'))).navMesh
  try {
    const pairs = [
      ['hepFiveFerrisBoarding', 'skyBuilding'],
      ['hepNavio5fGarage', 'gfoNorth6fUmekitaFloor'],
      ['nu6fTowerRecords', 'hankyu13fDining'],
      ['estFoodhall', 'hanshin12fInariShrine'],
      ['hepFiveTamlo', 'nu4fTowerVinyl'],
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
