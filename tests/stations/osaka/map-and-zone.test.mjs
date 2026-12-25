import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pedestrians } from '../../../src/core/pedestrians.ts'
import { liftAt } from '../../../src/core/lift.ts'
import { liftMarkers, matchesPlace, routeSummary } from '../../../src/core/map.ts'
import { zh } from '../../../src/i18n/zh-CN.ts'
import { en } from '../../../src/i18n/en.ts'
import { transferLockers } from '../../../src/stations/osaka/station/midoLandingLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

test('every Osaka destination has unique IDs, complete zh/en/jp copy, walkable footing and self-consistent zone()', () => {
  const ids = new Set()
  const zhNames = new Set()
  const enNames = new Set()
  for (const p of w.places) {
    assert.ok(!ids.has(p.id), 'duplicate id ' + p.id)
    ids.add(p.id)
    assert.ok(p.name['zh-CN']?.trim(), 'empty zh name ' + p.id)
    assert.ok(p.name.en?.trim(), 'empty en name ' + p.id)
    assert.ok(p.jp?.trim(), 'empty jp name ' + p.id)
    assert.ok(p.info['zh-CN']?.trim() && p.info.en?.trim(), 'empty info ' + p.id)
    assert.ok(!zhNames.has(p.name['zh-CN']), 'duplicate zh name ' + p.name['zh-CN'])
    assert.ok(!enNames.has(p.name.en), 'duplicate en name ' + p.name.en)
    zhNames.add(p.name['zh-CN'])
    enNames.add(p.name.en)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, 'unwalkable place ' + p.id)
    if (!p.id.startsWith('track') && !liftAt(w, p)) {
      assert.equal(w.zone(p).id, p.id, 'zone mismatch at own pin ' + p.id)
    }
  }
})

test('zone() enforces ticket-zone coherence and favors same-floor neighboring shops near lockers and mezzanines', () => {
  // Public spaces never leak paid-only JR lifts or paid-only cafes
  assert.equal(w.paid(w.zone({ x: 11, y: 12, z: -70 })), false, 'public 3F bridge should not show paid expressCafe')
  assert.equal(w.paid(w.zone({ x: 158, y: 6, z: 57 })), false, 'public SE footbridge should not show paid jrLift3Platform')
  assert.equal(w.paid(w.zone({ x: 108, y: 0, z: -72 })), false, 'public north sidewalk should not show paid jrLift11')

  // Paid JR concourses never leak outside public malls or bus terminals
  assert.equal(w.zone({ x: -186, y: 0, z: 38 }).id, 'westGate', 'paid West 1F south should not show KITTE')
  assert.equal(w.zone({ x: -189, y: 0, z: -53 }).id, 'westPaidRestrooms', 'paid West 1F north should not show westArt')
  assert.equal(w.paid(w.zone({ x: -189, y: 0, z: -53 })), true, 'paid West 1F north must stay inside paid zone')
  assert.equal(w.zone({ x: -101, y: 3, z: -53 }).id, 'sakurabashiM2Restroom', 'paid Sakurabashi M2 should stay on M2, not leak jrBus')
  assert.equal(w.paid(w.zone({ x: -101, y: 3, z: -53 })), true, 'paid Sakurabashi M2 must stay inside paid zone')

  // Loop M2 lockers display neighboring QB HOUSE rather than a distant lift or 1F South Gate
  for (const locker of transferLockers.slice(1)) {
    const p = { x: locker.x, y: 3, z: locker.z - 1.2 }
    assert.equal(w.zone(p).id, 'qbHouse', 'transfer lockers should show neighboring qbHouse')
  }

  // Sakurabashi-Central M2 cross-passage shows its M2 zone instead of 1F gates
  assert.equal(w.zone({ x: -99, y: 3, z: 27 }).id, 'a1BakeryM2')
  assert.equal(w.zone({ x: -46, y: 3, z: 27 }).id, 'sakurabashiM2')

  // In-platform shop pin wins right in front of the shop without displacing the rest of platform 11
  const bento = w.places.find((p) => p.id === 'bento11')
  assert.equal(w.zone(bento).id, 'bento11')
  assert.equal(w.zone({ x: -11.5, y: 6, z: -53.02 }).id, 'track11')
})

test('map UI distinguishes map slab elevation in #selection from local building floorLabel() on canvas and search pills', () => {
  const mapSource = readFileSync(new URL('../../../src/core/map.ts', import.meta.url), 'utf8')
  assert.ok(!mapSource.includes('floorNames[floorIndex(p.y'), 'map canvas/list should use world.floorLabel(p)')
  assert.ok(
    mapSource.includes("selected.querySelector('small')!.textContent = floorNames[floorIndex(choice.y)]"),
    '#selection small must preserve map slab elevation alongside choice.jp local floor name (AGENTS.md / herbis-lift.mjs)',
  )
  for (const [id, expected] of [
    ['herbisLiftB2', 'B2'],
    ['herbisLiftB1', 'B1'],
    ['herbisLift1', '1F'],
    ['herbisBus', 'B1'],
    ['herbisOffice', '1F'],
    ['garden', 'B1'],
    ['kitteThird', '3F'],
  ]) {
    const p = w.places.find((x) => x.id === id)
    assert.ok(p, 'missing pin ' + id)
    assert.equal(w.floorLabel(p), expected, id)
  }
})

test('zh-CN and en dictionaries keep identical keys and interpolation placeholders', () => {
  const zhKeys = Object.keys(zh).sort()
  const enKeys = Object.keys(en).sort()
  assert.deepEqual(enKeys, zhKeys)
  const placeholders = (s) => [...s.matchAll(/\{[a-zA-Z0-9_]+\}/g)].map((m) => m[0]).sort()
  for (const k of zhKeys) {
    assert.ok(zh[k].trim().length > 0 && en[k].trim().length > 0, k)
    assert.deepEqual(placeholders(en[k]), placeholders(zh[k]), 'placeholder mismatch for ' + k)
  }
})

test('all spawned non-staff pedestrians stand or ride on valid walkable surfaces', () => {
  const { agents } = pedestrians(w)
  assert.ok(agents.length > 2400)
  for (const a of agents) {
    if (a.role) continue
    const wy = w.walkY(a.x, a.y, a.z, 0.25)
    if (a.ramp) assert.notEqual(wy, undefined, 'escalator rider off ramp ' + JSON.stringify(a))
    else assert.equal(wy, a.y, 'pedestrian obstructed ' + JSON.stringify([a.x, a.y, a.z, a.waiting]))
  }
})

test('2D map liftMarkers() exposes all interactive landings per floor with public vs paid classification', () => {
  const totalLandings = w.levels.reduce((sum, y) => sum + liftMarkers(w, y).length, 0)
  assert.equal(totalLandings, w.lifts.reduce((sum, l) => sum + l.levels.length, 0))
  const level11 = liftMarkers(w, 45)
  assert.equal(level11.length, 3)
  assert.ok(level11.every((m) => !m.paid))
  const level2 = liftMarkers(w, 6)
  assert.ok(level2.some((m) => !m.paid) && level2.some((m) => m.paid))
})

test('2D map category filters and search terms combine cleanly across all 5 filter tabs', () => {
  const liftPlaces = w.places.filter((p) => !!liftAt(w, p))
  assert.ok(liftPlaces.length >= 50)
  const mall = w.places.find((p) => p.id === 'lucua')
  const cinemaLift = w.places.find((p) => p.id === 'cinemaLift11')
  assert.ok(mall && cinemaLift)
  assert.equal(matchesPlace(mall, false, 'all', 'lucua', ''), true)
  assert.equal(matchesPlace(mall, false, 'mall', 'lucua', 'luc'), true)
  assert.equal(matchesPlace(mall, false, 'rail', 'lucua', ''), false)
  assert.equal(matchesPlace(mall, false, 'lift', 'lucua', ''), false)
  assert.equal(matchesPlace(cinemaLift, true, 'lift', 'north gate cinema lift', 'cinema'), true)
  assert.equal(matchesPlace(cinemaLift, true, 'lift', 'north gate cinema lift', 'herbis'), false)
  assert.equal(matchesPlace(cinemaLift, true, 'mall', 'north gate cinema lift', ''), false)
})

test('2D map routeSummary() computes walking distance, ETA, lift rides, and gate crossings', () => {
  const from = w.places.find((p) => p.id === 'cinemaLift10')
  const to = w.places.find((p) => p.id === 'cinemaLift11')
  assert.ok(from && to)
  const s = routeSummary(w, [
    { x: from.x, y: from.y, z: from.z - 20 },
    from,
    to,
    { x: to.x, y: to.y, z: to.z - 80 },
  ])
  assert.equal(s.liftCount, 1)
  assert.equal(s.gateCrossings, 0)
  assert.ok(s.distanceM >= 100 && s.distanceM <= 115)
  assert.ok(s.walkMin >= 1)
  const mapSource = readFileSync(new URL('../../../src/core/map.ts', import.meta.url), 'utf8')
  assert.ok(mapSource.includes('preview = p ? (p === dest ? route : guide(p)(c.p)) : []'))
  assert.ok(mapSource.includes('#6ee2ff'))
})
