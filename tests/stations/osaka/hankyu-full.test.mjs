import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import {
  HANKYU_13F_ROOFTOP_DECK_WORLD,
  HANKYU_DEPT_LIFT_LEVELS,
  hankyuLocal,
} from '../../../src/stations/osaka/districts/south/hankyuMidCore.ts'
import {
  hankyuMidLowPlan,
  hankyuMidLowSeats,
  hankyuMidLowStaff,
} from '../../../src/stations/osaka/districts/south/hankyuMidLowLayout.ts'
import {
  hankyuMidHighPlan,
  hankyuMidHighSeats,
  hankyuMidHighStaff,
} from '../../../src/stations/osaka/districts/south/hankyuMidHighLayout.ts'
import {
  hankyuTopPlan,
  hankyuTopSeats,
  hankyuTopStaff,
} from '../../../src/stations/osaka/districts/south/hankyuTopLayout.ts'
import { hankyuDeptLift } from '../../../src/stations/osaka/lifts/deptStoreLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const readNav = async (file) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + file, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Wave 3 Hankyu Contracts: 3F-8F & 11F-13F pins, seats, staff, B2-13F lift, local floor labels & locked winter rooftop', () => {
  const allPins = [...hankyuMidLowPlan.pins, ...hankyuMidHighPlan.pins, ...hankyuTopPlan.pins]
  assert.ok(allPins.length >= 34, `expected >= 34 Wave 3 Hankyu pins, got ${allPins.length}`)

  for (const p of allPins) {
    assert.equal(w.walkY(p.x, p.y, p.z), p.y, `pin ${p.id} not walkable at y=${p.y}`)
    assert.equal(w.paid(p), false, `pin ${p.id} must be public`)
    assert.ok(p.name['zh-CN'].length > 0 && p.name.en.length > 0 && p.jp.length > 0, `missing names on ${p.id}`)
    assert.ok(!/[\u3040-\u30ff\u4e00-\u9fff]/.test(p.name.en), `CJK leaked into EN name on ${p.id}: ${p.name.en}`)
    assert.ok(!/chandelier/i.test(p.name.en + p.jp + p.name['zh-CN']), `closed Chandelier Table leaked on ${p.id}`)
  }

  // HUD Floor Anchor Rule: every new floor has an anchor pin WITHOUT narrow arrival box
  for (const id of [
    'hankyu3fBeyondWorld',
    'hankyu4fShoesGallery',
    'hankyu5fLuxury',
    'hankyu6fLuxury',
    'hankyu7fComfortQ',
    'hankyu8fGreenAge',
    'hankyu11fKidsKimono',
    'hankyu12fShukusaiDining',
    'hankyu13fDining',
  ]) {
    const p = pin(id)
    assert.ok(p, `missing floor anchor pin ${id}`)
    assert.equal(p.arrival, undefined, `floor anchor ${id} must omit arrival box`)
  }

  // Local building floor labels on normalized 12F (y=51) and 13F (y=56)
  assert.equal(w.floorLabel(pin('hankyu11fKidsKimono')), '11F')
  assert.equal(w.floorLabel(pin('hankyu12fShukusaiDining')), '12F')
  assert.equal(w.floorLabel(pin('hankyu13fDining')), '13F')
  assert.equal(w.floorLabel(pin('hankyu13fAlPompiere')), '13F')

  // Seats & staff counts and walkable seat stands
  assert.ok(hankyuMidLowSeats.length >= 20, `hankyuMidLowSeats=${hankyuMidLowSeats.length}`)
  assert.ok(hankyuMidHighSeats.length >= 30, `hankyuMidHighSeats=${hankyuMidHighSeats.length}`)
  assert.ok(hankyuTopSeats.length >= 20, `hankyuTopSeats=${hankyuTopSeats.length}`)
  assert.ok(hankyuMidLowStaff.length + hankyuMidHighStaff.length + hankyuTopStaff.length >= 90)
  for (const s of [...hankyuMidLowSeats, ...hankyuMidHighSeats, ...hankyuTopSeats]) {
    assert.equal(w.walkY(s.stand.x, s.y, s.stand.z), s.y, `seat ${s.id} stand not walkable`)
  }

  // Extended 15-stop Hankyu Dept Lift (B2-13F)
  assert.deepEqual(hankyuDeptLift.levels, HANKYU_DEPT_LIFT_LEVELS)
  assert.equal(hankyuDeptLift.levels.length, 15)
  for (const y of hankyuDeptLift.levels) {
    const p = landing(hankyuDeptLift, y)
    assert.equal(w.walkY(p.x, y, p.z, 0.45), y, `hankyuDeptLift landing y=${y} blocked`)
    assert.equal(liftAt(w, p), hankyuDeptLift, `hankyuDeptLift landing y=${y} fails liftAt`)
    assert.equal(w.walkY(hankyuDeptLift.x, y, hankyuDeptLift.z), undefined, `hankyuDeptLift shaft y=${y} must be solid`)
  }

  // 13F winter-closed open-air Rooftop Plaza must be strictly non-walkable (visual-only)
  const roofCenter = HANKYU_13F_ROOFTOP_DECK_WORLD.reduce(
    (acc, [x, z]) => [acc[0] + x / HANKYU_13F_ROOFTOP_DECK_WORLD.length, acc[1] + z / HANKYU_13F_ROOFTOP_DECK_WORLD.length],
    [0, 0],
  )
  assert.equal(w.walkY(roofCenter[0], 56, roofCenter[1]), undefined, '13F rooftop center must be unwalkable')
  const [dhX, dhZ] = hankyuLocal(-29, 50)
  assert.equal(w.walkY(dhX, 56, dhZ), undefined, '13F Diamond Hall must be unwalkable')
  const [shrineX, shrineZ] = hankyuLocal(-18, 32)
  assert.equal(w.walkY(shrineX, 56, shrineZ), undefined, '13F Inari Shrine must be unwalkable')

  // Ambience: 8F GREEN AGE wood floor, 12F/13F dining sound, 11F/12F atrium festive sound
  assert.equal(w.ambience(pin('hankyu8fGreenAge'), 0).floor, 'wood')
  assert.ok(w.ambience(pin('hankyu12fShukusaiDining'), 0).dining > 0, '12F Shukusai Dining must emit dining ambience')
  assert.ok(w.ambience(pin('hankyu13fDining'), 0).dining > 0, '13F Dining must emit dining ambience')
  assert.ok(w.ambience(pin('hankyu11fKidsKimono'), 0).festive > 0, '11F atrium must hear festive plaza ambience')
})

test('Wave 3 Hankyu Routing: full 2F-13F reachability, 15-stop lift ride, 0 fare crossings & Detour budget < 45k', async (t) => {
  const guide = await makeGuide(w, readNav)
  t.after(guide.dispose)

  const publicLegs = [
    ['atriumPlaza', 'hankyu3fBeyondWorld'],
    ['hankyu3fBeyondWorld', 'hankyu3fMarniCafe'],
    ['hankyu3fMarniCafe', 'hankyu4fShoesGallery'],
    ['hankyu4fShoesGallery', 'hankyu4fBicerin'],
    ['hankyu4fBicerin', 'hankyu5fLuxury'],
    ['hankyu5fLuxury', 'hankyu5fBvlgariCafe'],
    ['hankyu5fBvlgariCafe', 'hankyu6fDucasse'],
    ['hankyu6fDucasse', 'hankyu6fHermes'],
    ['hankyu6fHermes', 'hankyu7fComfortQ'],
    ['hankyu7fComfortQ', 'hankyu7fMeissenCafe'],
    ['hankyu7fMeissenCafe', 'hankyu8fGreenAge'],
    ['hankyu8fGreenAge', 'hankyu8fArtGallery'],
    ['hankyu8fArtGallery', 'hankyuFestivalPlaza'],
    ['hankyuUmedaSouq', 'hankyu11fKidsKimono'],
    ['hankyu11fKidsKimono', 'hankyu11fKimonoSalon'],
    ['hankyu11fKimonoSalon', 'hankyu12fShukusaiDining'],
    ['hankyu12fShukusaiDining', 'hankyu12fDinTaiFung'],
    ['hankyu12fDinTaiFung', 'hankyu13fDining'],
    ['hankyu13fDining', 'hankyu13fAlPompiere'],
    ['hankyu13fAlPompiere', 'hankyu13fPinePiles'],
    ['hankyu13fPinePiles', 'hankyu13fRooftopView'],
    // Cross-Umeda complex-to-complex public routes (0 JR gates, incl. lift-connected 20F)
    ['hanshin12fInariShrine', 'hankyu13fAlPompiere'],
    ['respire9fGardenNorth', 'hankyu8fGreenAge'],
    ['gfoInterCon20fLobby', 'hankyu13fDining'],
  ]

  for (const [aId, bId] of publicLegs) {
    const a = pin(aId),
      b = pin(bId)
    assert.ok(a && b, `missing pin ${aId} or ${bId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public route ${aId} -> ${bId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `${aId} -> ${bId} crossed JR paid area`)
  }

  // Lift shortcut from B2/1F to 13F uses hankyuDeptLift directly
  const liftPath = guide(pin('hankyu13fRooftopView'))(pin('hankyuDeptLift1'))
  const rides = liftPath.slice(1).map((p, i) => liftStep(w, liftPath[i], p)).filter(Boolean)
  assert.ok(
    rides.some((r) => r.lift === hankyuDeptLift),
    'hankyuDeptLift1 -> hankyu13fRooftopView should ride hankyuDeptLift',
  )

  // Public -> Paid JR route crosses exactly 1 gate
  const toTrack = guide(pin('track1'))(pin('hankyu13fDining'))
  assert.ok(toTrack.length >= 2, 'no route hankyu13fDining -> track1')
  const gateCrossings = toTrack.filter((pt, i) => i > 0 && w.paid(pt) !== w.paid(toTrack[i - 1])).length
  assert.equal(gateCrossings, 1, `expected 1 JR gate crossing, got ${gateCrossings}`)

  // Detour uint16 A* worst-case budget check (< 45,000 nodes & 0x0008 isolation)
  const { init, importNavMesh, NavMeshQuery } = await import('recast-navigation')
  const { navZoneMask } = await import('../../../src/core/world.ts')
  await init()
  const pubMesh = importNavMesh(new Uint8Array(await readNav('public.nav'))).navMesh
  try {
    let has0008 = 0
    for (let i = 0; i < pubMesh.getMaxTiles(); i++) {
      const tile = pubMesh.getTile(i)
      const header = tile?.header?.()
      if (!header || header.polyCount() <= 0) continue
      for (let j = 0; j < header.polyCount(); j++) {
        if (tile.polys(j).flags() === 0x0008) has0008++
      }
    }
    assert.ok(has0008 > 0, 'public.nav missing 0x0008 Hankyu 3F-13F polygons')

    const pairs = [
      ['nomoka', 'gfoNorth6fUmekitaFloor'],
      ['hanshin12fInariShrine', 'respire9fGardenNorth'],
      ['hanshin12fInariShrine', 'hankyu13fAlPompiere'],
      ['respire9fGardenNorth', 'hankyu8fGreenAge'],
      ['gfoNorth6fUmekitaFloor', 'hankyu13fDining'],
      ['atriumPlaza', 'hankyu13fRooftopView'],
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
