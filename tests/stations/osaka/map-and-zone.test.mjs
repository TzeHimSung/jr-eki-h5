import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pedestrians } from '../../../src/core/pedestrians.ts'
import { liftAt } from '../../../src/core/lift.ts'
import { atDestination, liftMarkers, matchesPlace, routeSummary, selectionFloor } from '../../../src/core/map.ts'
import { getLocale, setLocale } from '../../../src/i18n/index.ts'
import { zh } from '../../../src/i18n/zh-CN.ts'
import { en } from '../../../src/i18n/en.ts'
import { transferLockers } from '../../../src/stations/osaka/station/midoLandingLayout.ts'
import { atriumLift } from '../../../src/stations/osaka/lifts/atriumLiftLayout.ts'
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

test('Walking between exact stops keeps the current hall, not the nearest shop through a wall or another floor', () => {
  const hall = w.places.find(p => p.id === 'bridgeHall3f')
  const approach = { x: 22.006, y: 10.917, z: 1.621 }
  assert.ok(!atDestination(w, approach, hall), 'not yet on the 3F cross-aisle')
  for (const [x, y, z, id] of [
    [-62.498, 0, -42.845, 'ekiMarche'], [-80.555, 0, -39.791, 'ekiMarche'],
    [-72.148, 0, 43.027, 'ekiMarche'], [-53, 0, 4, 'ekiMarcheGate'],
    [81.21, 3, 40.42, 'midoLoopM2'], [99.71, 3, 39.314, 'midoLoopM2'],
    [104.887, 3, 31.1, 'midoLoopM2'], [10, 12, -29, 'bridgeHall3f'],
    [23, 12, -42, 'bridgeHall3f'], [23, 12, 29, 'bridgeHall3f'],
  ]) {
    const p = { x, y, z }
    assert.equal(w.walkY(x,y,z,.3),y,JSON.stringify(p))
    const place = w.zone(p)
    assert.equal(place.id,id,JSON.stringify(p))
    assert.equal(place.y,y)
    assert.equal(w.paid(place),w.paid(p))
    if(w.paid(p)) assert.ok(w.departures(place,0,'en')?.rows.length)
  }
})

test('zone() enforces ticket-zone coherence and favors same-floor neighboring shops near lockers and mezzanines', () => {
  // Public spaces never leak paid-only JR lifts or paid-only cafes
  assert.equal(w.paid(w.zone({ x: 11, y: 12, z: -70 })), false, 'public 3F bridge should not show paid expressCafe')
  assert.equal(w.paid(w.zone({ x: 158, y: 6, z: 57 })), false, 'public SE footbridge should not show paid jrLift3Platform')
  assert.equal(w.paid(w.zone({ x: 108, y: 0, z: -72 })), false, 'public north sidewalk should not show paid jrLift11')

  // Paid JR concourses never leak outside public malls or bus terminals
  assert.equal(w.zone({ x: -186, y: 0, z: 38 }).id, 'westGate', 'paid West 1F south should not show KITTE')
  const northWestHall = { x: -189, y: 0, z: -53 }
  assert.equal(w.zone(northWestHall).id, 'westGate', 'the paid hall is not the restroom or the public plaza')
  assert.equal(w.paid(northWestHall), true, 'paid West 1F north must stay inside paid zone')
  assert.equal(w.zone({ x: -101, y: 3, z: -53 }).id, 'sakuraNorthM2', 'paid Sakurabashi M2 should stay on M2, not leak jrBus')
  for (const [x,y,z,id] of [
    [-107,3,19,'sakuraStairsM2'], [-36.8,3,35,'centralLoopM2'], [-74,3,36,'sakuraLoopM2'],
    [-36,3,-3,'centralPassageM2'], [-38,3.24,-53,'centralNorthM2'],
    [-33,0,0.42,'centralPlatforms'],
  ]) {
    assert.equal(w.zone({x,y,z}).id, id)
    const stop = w.places.find((a) => a.id === id)
    assert.ok(stop && w.paid(stop) && w.walkY(stop.x,stop.y,stop.z,0.38) === stop.y)
  }
  assert.equal(w.paid(w.zone({ x: -101, y: 3, z: -53 })), true, 'paid Sakurabashi M2 must stay inside paid zone')

  // The locker consoles supersede the old nearest-shop fallback.
  for (const locker of transferLockers) {
    const p = { x: locker.x, y: 3, z: locker.z - 1.2 }
    assert.equal(w.zone(p).id, locker.id, 'the selected locker must be in this mezzanine')
  }

  // Sakurabashi-Central M2 cross-passage shows its M2 zone instead of 1F gates
  assert.equal(w.zone({ x: -99, y: 3, z: 11.6 }).id, 'a1BakeryM2')
  assert.equal(w.zone({ x: -46, y: 3, z: 11.6 }).id, 'sakurabashiM2')

  // In-platform shop pin wins right in front of the shop without displacing the rest of platform 11
  const bento = w.places.find((p) => p.id === 'bento11')
  assert.equal(w.zone(bento).id, 'bento11')
  assert.equal(w.zone({ x: -11.5, y: 6, z: -53.02 }).id, 'track11')
})

test('A full Chinese, English or Japanese name cannot be hijacked by another destination alias', () => {
  const official = new Map()
  const key = name => name.trim().normalize('NFKC').toLowerCase()
  for (const p of w.places) {
    for (const name of [p.name['zh-CN'], p.name.en, p.jp]) {
      const other = official.get(key(name))
      assert.ok(!other || other === p, name + ': ' + other?.id + ' and ' + p.id)
      official.set(key(name), p)
    }
  }
  for (const p of w.places) {
    for (const alias of p.aliases ?? []) {
      const exact = official.get(key(alias))
      assert.ok(!exact || exact === p, alias + ': ' + p.id + ' shadows ' + exact?.id)
    }
  }
})

test('Map selections retain the active slab and distinguish local building floors in both languages', () => {
  const mapSource = readFileSync(new URL('../../../src/core/map.ts', import.meta.url), 'utf8')
  assert.ok(!mapSource.includes('floorNames[floorIndex(p.y'), 'map canvas/list should use world.floorLabel(p)')
  const prev = getLocale()
  try {
    for (const locale of ['zh-CN', 'en']) {
      setLocale(locale)
      for (const [id, slab, local] of [
        ['deliLoft', 'M2', '2F'],
        ['deliMidoBooth', 'M2', '2F'],
        ['midoLoopM2', 'M2', 'M2'],
        ['herbisLiftB1', '1F', 'B1'],
        ['bridgeHall3f', '3F', '3F'],
      ]) {
        const place = w.places.find(p => p.id === id)
        const prefix = locale === 'zh-CN' ? '楼内 ' : 'Local floor: '
        assert.equal(selectionFloor(w, place), slab === local ? slab : slab + ' · ' + prefix + local, id)
      }
    }
  } finally {
    setLocale(prev)
  }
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
  assert.equal(level11.length, 6)
  assert.ok(level11.some((m) => m.lift === atriumLift))
  assert.ok(!liftMarkers(w, 26).some((m) => m.lift === atriumLift))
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

test('An elevated section of a concourse is still one map floor, not a ghost marker on a new level', async () => {
  const { mapLevels, otherFloorMarkers }=await import('../../../src/core/map.ts')
  const a={...w.places[0],id:'ticketSide',x:4,y:0,z:39}
  const b={...a,id:'topStep',x:6,y:0.36,z:59,arrival:[]}
  const c={...a,id:'under',x:45,y:-6,z:54}
  const places=[a,b,c]
  const { byLevel, floorOf }=mapLevels({places,levels:w.levels,floorIndex:w.floorIndex})
  assert.equal(floorOf(b),0)
  assert.deepEqual(byLevel.get(0),[a,b])
  assert.deepEqual(byLevel.get(-6),[c])
  assert.deepEqual(otherFloorMarkers(places,0,7,b,floorOf),[c])
  assert.equal(b.y,0.36,'the guide still needs the actual arrival height')
})

test('zone() keeps JR Highway Bus Terminal belt and Sakurabashi West east sidewalk accurately labeled', () => {
  for (const [x, z, expected] of [
    [-108, -106, 'jrBus'],
    [-36, -86.5, 'jrBus'],
    [10, -98, 'jrBus'],
    [100, -95, 'jrBusArrivalEast'],
    [-132, 12, 'sakurabashiGate'],
    [-136, 44, 'sakurabashiGate'],
    [-144, 20, 'sakurabashiGate'],
  ]) {
    const place = w.zone({ x, y: 0, z })
    assert.equal(place.id, expected, `zone mismatch at (${x}, 0, ${z}): got ${place.id}`)
    assert.equal(w.paid(place), false)
  }
})
