import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { linksMidPlan, linksMidSeats, linksMidStaff } from '../../../src/stations/osaka/districts/east/linksMidLayout.ts'
import {
  linksUpperPlan,
  linksUpperSeats,
  linksUpperStaff,
} from '../../../src/stations/osaka/districts/east/linksUpperLayout.ts'
import {
  isRespire9fOutdoor,
  linksRespirePlan,
  linksRespireSeats,
  linksRespireStaff,
} from '../../../src/stations/osaka/districts/east/linksRespireLayout.ts'
import { linksLift, linksLifts, respireLift } from '../../../src/stations/osaka/lifts/linksLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const readNav = async (file) =>
  gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + file, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Wave 2 LINKS & RESPIRE Contracts: 3F-9F pins, lifts, seats, staff, HUD anchors and 9F sky garden ambience', () => {
  const allPins = [...linksMidPlan.pins, ...linksUpperPlan.pins, ...linksRespirePlan.pins]
  assert.ok(allPins.length >= 45, `expected >= 45 Wave 2 pins, got ${allPins.length}`)

  // Every pin is walkable, public, and has complete bilingual copy without CJK in EN
  for (const p of allPins) {
    assert.equal(w.walkY(p.x, p.y, p.z), p.y, `pin ${p.id} not walkable at y=${p.y}`)
    assert.equal(w.paid(p), false, `pin ${p.id} must be public`)
    assert.ok(p.name['zh-CN'].length > 0 && p.name.en.length > 0 && p.jp.length > 0, `missing names on ${p.id}`)
    assert.ok(!/[\u3040-\u30ff\u4e00-\u9fff]/.test(p.name.en), `CJK leaked into EN name on ${p.id}: ${p.name.en}`)
  }

  // HUD Floor Anchor Rule: main floor anchors must have NO narrow arrival box so corridors never mislabel
  for (const id of ['links3fMain', 'links4fMain', 'links5fMain', 'links6fMain', 'links7fMain', 'links8fDining', 'respire9fLobby']) {
    const p = pin(id)
    assert.ok(p, `missing floor anchor pin ${id}`)
    assert.equal(p.arrival, undefined, `floor anchor ${id} must omit arrival box`)
  }

  // Seats & staff counts and clearances
  assert.ok(linksMidSeats.length >= 16, `linksMidSeats=${linksMidSeats.length}`)
  assert.ok(linksUpperSeats.length >= 40, `linksUpperSeats=${linksUpperSeats.length}`)
  assert.ok(linksRespireSeats.length >= 30, `linksRespireSeats=${linksRespireSeats.length}`)
  assert.ok(linksMidStaff.length + linksUpperStaff.length + linksRespireStaff.length >= 50)
  for (const s of [...linksMidSeats, ...linksUpperSeats, ...linksRespireSeats]) {
    assert.equal(w.walkY(s.stand.x, s.y, s.stand.z), s.y, `seat ${s.id} stand not walkable`)
  }

  // Extended LINKS lift (B1-8F) & RESPIRE express shuttle lift (1F, 2F, 8F, 9F; skips 3F-7F)
  assert.ok(linksLifts.includes(linksLift) && linksLifts.includes(respireLift))
  assert.deepEqual(linksLift.levels, [-6, 0, 6, 12, 15, 18, 22, 26, 29.5])
  assert.deepEqual(respireLift.levels, [0, 6, 29.5, 33])
  for (const lift of linksLifts) {
    for (const y of lift.levels) {
      const p = landing(lift, y)
      assert.equal(w.walkY(p.x, y, p.z, 0.45), y, `${lift.name.en} landing y=${y} blocked`)
      assert.equal(liftAt(w, p), lift, `${lift.name.en} landing y=${y} fails liftAt`)
      assert.equal(w.walkY(lift.x, y, lift.z), undefined, `${lift.name.en} shaft y=${y} must be solid`)
    }
  }
  // RESPIRE pass-through shaft stays solid and non-interactive on 3F-7F
  for (const y of [12, 15, 18, 22, 26]) {
    assert.equal(w.walkY(respireLift.x, y, respireLift.z), undefined, `respireLift shaft y=${y} must be solid`)
    assert.equal(liftAt(w, { x: respireLift.x, y, z: respireLift.z }), undefined)
  }

  // 9F Hotel Hankyu RESPIRE ambience: indoor lobby vs open-air illuminated Japanese Sky Garden
  const lobby = pin('respire9fLobby')
  const cuoca = pin('respire9fCuoca')
  const gNorth = pin('respire9fGardenNorth')
  const gWest = pin('respire9fGardenWest')
  const gEast = pin('respire9fGardenEast')
  const dining8 = pin('links8fDining')
  assert.equal(w.floorLabel(lobby), '9F')
  assert.equal(isRespire9fOutdoor(lobby.x, lobby.z), false)
  assert.equal(w.ambience(lobby, 0).indoor, true)
  assert.ok(w.ambience(cuoca, 0).dining > 0, '9F Grigliato CUOCA must emit dining ambience')
  assert.ok(w.ambience(dining8, 0).dining > 0, '8F LINKS DINING must emit dining ambience')
  for (const g of [gNorth, gWest, gEast]) {
    assert.equal(isRespire9fOutdoor(g.x, g.z), true, `${g.id} must be outdoor`)
    assert.equal(w.ambience(g, 0).indoor, false, `${g.id} ambience must be outdoor`)
    assert.equal(w.ambience(g, 0).outside, 1, `${g.id} outside must be 1`)
  }
})

test('Wave 2 LINKS & RESPIRE Routing: full 2F-9F reachability, open RESPIRE portal, 0 fare crossings & Detour budget < 45k', async (t) => {
  const guide = await makeGuide(w, readNav)
  t.after(guide.dispose)

  const publicLegs = [
    ['atriumPlaza', 'links3fGu'],
    ['links3fGu', 'yodobashi3fTvAudio'],
    ['yodobashi3fTvAudio', 'links4fXebio'],
    ['links4fXebio', 'links4fGongCha'],
    ['links4fGongCha', 'links5fDaiso'],
    ['links5fDaiso', 'yodobashi5fGachagacha'],
    ['yodobashi5fGachagacha', 'links6fIshiiSports'],
    ['links6fIshiiSports', 'links7fNitori'],
    ['links7fNitori', 'links8fDining'],
    ['links8fDining', 'links8fWeWork'],
    ['links8fWeWork', 'respire9fLobby'],
    ['respire9fLobby', 'respire9fCuoca'],
    ['respire9fCuoca', 'respire9fGardenNorth'],
    ['respire9fGardenNorth', 'respire9fGardenWest'],
    ['respire9fGardenWest', 'respire9fGardenEast'],
    // Direct 2F west RESPIRE kumiko portal -> respireLift -> 9F Lobby
    ['respire', 'respire9fLobby'],
    ['respire9fLobby', 'respire'],
    // Cross-complex Umeda route without crossing any JR gate
    ['hanshin12fInariShrine', 'respire9fGardenNorth'],
    ['nomoka', 'respire9fGardenEast'],
  ]

  for (const [aId, bId] of publicLegs) {
    const a = pin(aId),
      b = pin(bId)
    assert.ok(a && b, `missing pin ${aId} or ${bId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no public route ${aId} -> ${bId}`)
    for (const pt of path) assert.equal(w.paid(pt), false, `${aId} -> ${bId} crossed JR paid area`)
  }

  // Verify respire -> respire9fLobby uses respireLift directly
  const directPath = guide(pin('respire9fLobby'))(pin('respire'))
  const directRides = directPath.slice(1).map((p, i) => liftStep(w, directPath[i], p)).filter(Boolean)
  assert.ok(
    directRides.some((r) => r.lift === respireLift),
    '2F RESPIRE entrance -> 9F Sky Lobby should board respireLift',
  )

  // Public -> Paid JR route crosses exactly 1 gate
  const toTrack = guide(pin('track1'))(pin('respire9fGardenNorth'))
  assert.ok(toTrack.length >= 2, 'no route respire9fGardenNorth -> track1')
  const gateCrossings = toTrack.filter((pt, i) => i > 0 && w.paid(pt) !== w.paid(toTrack[i - 1])).length
  assert.equal(gateCrossings, 1, `expected 1 JR gate crossing, got ${gateCrossings}`)

  // Detour uint16 A* worst-case budget check (< 45,000 nodes on public.nav & 0x0080 isolation)
  const { init, importNavMesh, NavMeshQuery } = await import('recast-navigation')
  const { navZoneMask } = await import('../../../src/core/world.ts')
  await init()
  const pubMesh = importNavMesh(new Uint8Array(await readNav('public.nav'))).navMesh
  try {
    let has0080 = 0
    for (let i = 0; i < pubMesh.getMaxTiles(); i++) {
      const tile = pubMesh.getTile(i)
      const header = tile?.header?.()
      if (!header || header.polyCount() <= 0) continue
      for (let j = 0; j < header.polyCount(); j++) {
        if (tile.polys(j).flags() === 0x0080) has0080++
      }
    }
    assert.ok(has0080 > 0, 'public.nav missing 0x0080 LINKS/RESPIRE 3F-9F polygons')

    const pairs = [
      ['nomoka', 'gfoNorth6fUmekitaFloor'],
      ['nomoka', 'respire9fGardenEast'],
      ['hanshin12fInariShrine', 'respire9fGardenNorth'],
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
