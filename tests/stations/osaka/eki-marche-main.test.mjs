import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as w from '../../../src/stations/osaka/world.ts'
import * as l from '../../../src/stations/osaka/districts/station/ekiMarcheLayout.ts'
import { crostTenants } from '../../../src/stations/osaka/districts/underground/crostLayout.ts'
import { umestTenants } from '../../../src/stations/osaka/station/westGateLayout.ts'
import { atDestination, matchesPlace, searchRank } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'

const area = (x, z) => ({ x, y: 0, z })
function destination(id) {
  const p = w.places.find((p) => p.id === id)
  assert.ok(p, id)
  assert.equal(p.y, 0, id)
  assert.equal(w.walkY(p.x, 0, p.z, 0.34), 0, id)
  assert.equal(w.paid(p), false, id)
  assert.ok(p.arrival?.length && atDestination(w, p, p), id)
  assert.equal(w.zone(p)?.id, id)
  return p
}

// Enter picks the first result after a stable sort of the station-wide list.
const normalize = (word) => word.trim().normalize('NFKC').toLowerCase()
const destinations = w.places.map((p) => {
  const names = [p.name['zh-CN'], p.name.en, p.jp, ...(p.aliases ?? [])]
  return { p, text: normalize(names.join('\n')) }
})
function search(word) {
  const term = normalize(word)
  return destinations
    .filter(({ p, text }) => matchesPlace(p, false, 'all', text, term))
    .map(({ p }) => p)
    .sort((a, b) => searchRank(a, term) - searchRank(b, term))
    .map((p) => p.id)
}

for (const [id, floor, terms] of [
  [
    'ekiMarche',
    '1F',
    [
      'エキマルシェ大阪', 'エキマルシェ', 'EKI MARCHÉ', 'EKI MARCHE', 'EKIMARCHÉ', 'Ekimarche',
      'EKI MARCHÉ OSAKA', 'EKI MARCHE Osaka', 'EKIMARCHEOSAKA', 'EKIMARCHÉ 大阪', 'EKI MARCHE大阪',
    ],
  ],
  ['ekiMarcheGate', '1F', ['エキマルシェ大阪口', 'EKI MARCHÉ Osaka Gate', 'EKIMARCHE大阪口', 'EKI MARCHÉ 大阪口']],
  ['umest', '1F', ['UMEST', 'ウメスト', 'エキマルシェ大阪UMEST', 'エキマルシェ大阪ウメスト', 'EKIMARCHE Osaka UMEST']],
  ['crost', 'B1', ['CROST', 'クロスト', 'CROST Osaka', 'クロスト大阪', 'エキマルシェ大阪クロスト', 'エキマルシェ大阪 CROST']],
]) {
  test('Searching for ' + id + ' selects the concourse, not a constituent shop or device', () => {
    const target = w.places.find((p) => p.id === id)
    assert.equal(w.floorLabel(target), floor)
    assert.equal(w.zone(target), target)
    for (const q of [...terms, target.name['zh-CN'], target.name.en, target.jp]) {
      assert.equal(search(q)[0], id, q)
    }
  })
}

test('A hall search still finds the tenants; the shop code wins over its checkout and exchange', () => {
  const tenants = l.ekiMarcheTenants.filter((t) => t.state !== 'unlisted')
  const matches = search('エキマルシェ大阪')
  for (const t of tenants) {
    assert.ok(matches.includes(t.id), t.id)
    assert.equal(search(t.code)[0], t.id, t.code)
  }
  for (const [query, children] of [
    ['EKI MARCHÉ', ['ekiR17', 'ekiF14', 'ekiWestAtm', 'ekiWestAed', 'ekiSevenExchange']],
    ['EKI MARCHE', ['ekiWomen', 'ekiNursing']],
    ['F17', ['ekiBioralTill']],
    ['G02', ['ekiSevenExchange', 'ekiSevenTill']],
    ['UMEST', ['umest101', 'umest102Paid']],
    ['クロスト大阪', ['crost09Anker', 'crost10SevenEleven']],
  ]) {
    const ids = search(query)
    for (const id of children) assert.ok(ids.includes(id), query + ' / ' + id)
  }
})

test('UMEST unit searches prefer the public shop without hiding a paid window', () => {
  for (const { code } of umestTenants) {
    const id = 'umest' + code
    for (const q of ['UMEST ' + code, 'UMEST' + code, 'ウメスト ' + code, 'ウメスト' + code]) {
      const ids = search(q)
      assert.equal(ids[0], id, q)
      if (code === '101' || code === '102') {
        assert.ok(ids.includes(id + 'Paid'), q)
        for (const sub of [' 改札内', ' 闸内', ' paid']) assert.equal(search(q + sub)[0], id + 'Paid', q + sub)
        for (const sub of [' 改札外', ' 闸外', ' outside']) assert.equal(search(q + sub)[0], id, q + sub)
      } else assert.ok(!ids.includes(id + 'Paid'))
    }
  }
})

test('CROST numbers are scoped to the B1 directory, even when 1 also matches 10 through 15', () => {
  for (const { id, num } of crostTenants) {
    const p = w.places.find((p) => p.id === id)
    assert.equal(w.floorLabel(p), 'B1')
    for (const n of new Set([String(num), String(num).padStart(2, '0')])) {
      for (const prefix of ['CROST ', 'CROST', 'クロスト ', 'クロスト']) {
        assert.equal(search(prefix + n)[0], id, prefix + n)
      }
      assert.notEqual(searchRank(p, n), 0, 'bare station numbers must not select a shop')
    }
  }
})

test('The overhead M2 restaurant bay cuts the oak ceiling, not the JR gate approach', () => {
  const at = (b, x, z) => b.x0 <= x && x <= b.x1 && b.z0 <= z && z <= b.z1
  for (const x of [-66, -62, -59]) {
    assert.ok(l.ekiLowDeck.some((b) => at(b, x, 4)))
    assert.ok(l.ekiHighBays.oak.every((b) => !at(b, x, 4)))
    assert.equal(w.walkY(x, 0, 4, 0.4), 0)
  }
})

test('EKI MARCHE: F11 is a physical bay, not a made-up tenant or the scheduled Hiroba pop-up', () => {
  const unknown = l.ekiMarcheTenants.find((t) => t.code === 'F11')
  assert.equal(unknown.state, 'unlisted')
  assert.ok(!unknown.en && !unknown.jp)
  assert.equal(w.walkY((unknown.x0 + unknown.x1) / 2, 0, (unknown.z0 + unknown.z1) / 2, 0.27), undefined)
  assert.ok(!w.places.some((p) => p.id === 'ekiF11'))
  const stall = destination('ekiHirobaMaisen')
  assert.match(stall.jp, /まい泉/)
  assert.ok(stall.z > unknown.z1 && stall.z < 4)
  const plaza = l.ekiMarchePlan.pins.find((p) => p.id === 'ekiMaruHiroba')
  assert.ok(plaza && !atDestination(w, stall, plaza))
  assert.ok(l.hirobaDining.seats.length >= 12)
  for (const seat of l.hirobaDining.seats) {
    assert.equal(seatAt(w, seat.stand), seat, seat.id)
    assert.equal(w.zone(seat.stand)?.id, plaza.id)
    assert.ok(atDestination(w, seat.stand, plaza), seat.id)
  }
})

const slot = (code) => l.ekiMarcheTenants.find((t) => t.code === code)
const west = ['R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08']
test('All 49 listed shop codes lead to the correct customer floor or serving edge, not behind the counter', () => {
  const active = l.ekiMarcheTenants.filter((t) => t.state !== 'unlisted')
  assert.equal(active.length, 49)
  assert.equal(new Set(active.map((t) => t.id)).size, 49)
  assert.ok(!slot('F03') && !slot('F04') && !slot('R25'))
  for (const t of active) {
    const p = destination(t.id)
    assert.ok(p.aliases.includes(t.code), t.code)
    const inside = t.x0 < p.x && p.x < t.x1 && t.z0 < p.z && p.z < t.z1
    assert.equal(inside, !['counter', 'machine'].includes(t.use), t.code)
    assert.equal(atDestination(w, area(-45, 4), p), false, t.code)
    for (const other of active)
      if (other !== t) {
        const q = w.places.find((q) => q.id === other.id)
        assert.ok(!atDestination(w, q, p), t.code + ' also accepts ' + other.code)
      }
  }
  assert.equal(slot('G01').id, 'ekiDonki')
  assert.equal(slot('F17').id, 'ekiMarcheBioral')
  assert.ok(slot('S04').x1 < -74.77 && slot('G05').x0 > -72.23)
  assert.ok(slot('S04').z0 > 44 && slot('G05').z0 > 44)
  assert.ok(slot('F15').x1 < -66.3 && slot('F16').x0 > -66.3)
})

test('Walk-in dining, including both Romantei locations, has usable seats; stands and takeout do not', () => {
  const seatless = ['F02', 'F05', 'F06', 'F08', 'F09', 'F10', 'F12', 'F14', 'S01', 'S04', 'R23']
  const seatsFor = (t) => l.ekiMarcheSeats.filter((s) => s.id.startsWith(t.id + ':'))
  const withSeats = l.ekiMarcheTenants.filter((t) => t.use === 'dining' || ['F01', 'F18'].includes(t.code))
  assert.ok(withSeats.length >= 25)
  assert.equal(seatsFor(slot('R12')).length, 7)
  for (const code of seatless) assert.equal(seatsFor(slot(code)).length, 0, code)
  for (const t of withSeats) {
    const p = destination(t.id),
      seats = seatsFor(t)
    assert.ok(seats.length >= 2, t.code)
    assert.ok(seatAt(w, p), t.code + ' pin must offer a seat')
    for (const s of seats) {
      assert.equal(seatAt(w, s.stand)?.id, s.id)
      assert.equal(w.walkY(s.x, s.y, s.z, 0.12), undefined, s.id)
      assert.ok(!w.paid(s.stand) && !w.paid(s), s.id)
      assert.ok(atDestination(w, s.stand, p), s.id)
      assert.equal(w.zone(s.stand)?.id, p.id, s.id)
    }
  }
  for (const t of west.map(slot)) assert.ok(t.x1 < -75.3)
  assert.equal(new Set(l.ekiMarcheSeats.map((s) => s.id)).size, l.ekiMarcheSeats.length)
})

test('Numbered entrances and west sidewalk are public; the north-facing shops are independent rooms', () => {
  assert.equal(l.ekiEntrances.length, 6)
  for (const e of l.ekiEntrances) {
    const p = destination(e.id)
    assert.ok(w.walkY(e.x, 0, e.z, 0.4) === 0)
    assert.ok(!w.paid(p))
  }
  for (let z = -60; z < 30; z += 0.42) {
    assert.equal(w.walkY(-80.7, 0, z, 0.33), 0, 'blocked west sidewalk ' + z)
    assert.ok(!w.paid(area(-80.7, z)))
  }
  for (const code of ['S03', 'G04']) {
    const u = slot(code)
    assert.equal(u.face, 'N')
    assert.equal(w.walkY((u.x0 + u.x1) / 2, 0, u.z1 - 0.08, 0.32), undefined, code + ' shortcut')
  }
  assert.ok(slot('S01').face === 'W')
})

test('The west service passage is not a through route to the lottery or the disabled cubicle', () => {
  const powder = destination('ekiPowder'),
    women = destination('ekiWomen'),
    men = destination('ekiMen')
  const accessible = destination('ekiAccessible'),
    nursing = destination('ekiNursing')
  const smoking = destination('ekiSmoking')
  assert.ok(women.x < -75.3 && powder.x < -75.3 && nursing.x < -75.3 && men.x > -75.3 && smoking.x > -75.3)
  assert.match(accessible.info.en, /closed/i)
  assert.equal(w.walkY(-77.8, 0, accessible.z, 0.32), undefined)
  assert.equal(w.walkY(-78.72, 0, women.z, 0.32), undefined)
  assert.ok(!atDestination(w, destination('ekiS01'), women))
  assert.ok(seatAt(w, powder))
  assert.ok(!atDestination(w, smoking, men))
  for (const id of [
    'ekiWestAtm',
    'ekiWestAed',
    'ekiNorthInfo',
    'ekiInfoAtm',
    'ekiInfoAed',
    'ekiCapsules',
    'ekiFrozen',
  ])
    destination(id)
  assert.ok(!l.ekiMarchePlan.pins.some((p) => /冷藏寄存|保冷ロッカー/.test(p.jp + p.name['zh-CN'])))
})

test('The ATM and foreign exchange unit in G02 have distinct approaches from the till and the JR counter', () => {
  const devices = ['ekiSevenAtm', 'ekiSevenExchange', 'ekiSevenTill'].map(destination)
  const seven = destination('ekiG02')
  for (const machine of devices) {
    assert.equal(atDestination(w, machine, seven), false, machine.id)
    assert.ok(machine.x > slot('G02').x0 && machine.z < slot('G02').z1)
    for (const other of devices) assert.equal(atDestination(w, machine, other), machine === other)
  }
  const info = destination('ekiNorthInfo')
  assert.ok(info.z > devices[0].z && info.x < -48 && info.z < 0)
})

test('Glass storefronts and customer doors are present on both sides; corners retract clear of the aisle', async () => {
  const T = await import('three')
  const ctx = new Proxy(
    {},
    { get: (o, key) => o[key] ?? (key === 'measureText' ? () => ({ width: 61 }) : () => ctx) },
  )
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { ekiMarcheArt } = await import('../../../src/stations/osaka/districts/station/ekiMarcheArt.ts')
  const scene = new T.Scene(),
    tick = ekiMarcheArt(scene)
  const { localPoint } = await import('../../../src/core/world.ts')
  const at = (f, u, v) => {
    const [x, z] = localPoint(f.x, f.z, f.yaw, u, v)
    return area(x, z)
  }
  const checkGlass = (f, h, depth = 0.2) => {
    const near = at(f, 0, depth),
      direction = new T.Vector3(-Math.sin(f.yaw), 0, -Math.cos(f.yaw)).multiplyScalar(Math.sign(depth))
    const cast = new T.Raycaster(new T.Vector3(near.x, h, near.z), direction, 0, Math.abs(depth) * 2)
    return cast.intersectObject(scene, true).some((hit) => hit.object.material.userData.glazing)
  }
  scene.updateMatrixWorld(true)
  for (const code of ['R16', 'F18', 'G01', 'R01', 'R12', 'S03']) {
    const fit = l.ekiShopFits.find((f) => f.tenant.code === code)
    const panel = fit.panels.find((p) => p.face === fit.tenant.face && p.finish === 'glass')
    assert.ok(panel, 'no glazed return ' + code)
    for (const d of [-0.17, 0.17]) assert.ok(checkGlass(panel, 1.792, d), code + ' panel ' + d)
    if (['G01', 'R01'].includes(code)) assert.equal(fit.doors.length, 2, code)
    for (const door of fit.doors)
      if (door.automatic) {
        const root = scene.getObjectByName(door.id + ' automatic door')
        for (const d of [3.5, 0.52, -0.44, -3.5]) {
          tick(at(door, 0, d), 11)
          scene.updateMatrixWorld(true)
          const shut = Math.abs(d) > 2.5
          const leaf = root.children.filter((m) => m.userData.slideOpenX !== undefined)
          assert.ok(leaf.length >= 2)
          for (const pane of leaf) {
            const x = pane.userData[shut ? 'slideClosedX' : 'slideOpenX']
            assert.ok(Math.abs(pane.position.x - x) < 1e-5, door.id)
          }
          assert.equal(checkGlass({ ...at(door, 0.237, 0), yaw: door.yaw }, 1.535), shut, door.id)
        }
      }
  }
  const carousel = scene.getObjectByName('Ganko sushi conveyor')
  assert.ok(carousel.children.length > 4)
  tick(destination('ekiR06'), 1)
  const before = carousel.children[0].position.clone()
  tick(destination('ekiR06'), 2)
  assert.ok(carousel.children[0].position.distanceTo(before) > 0.12)
})

test('All Eki Marche rooms connect back to the six outside approaches, without using a paid shortcut', async (t) => {
  const { gunzipSync } = await import('node:zlib')
  const { readFile } = await import('node:fs/promises')
  const { makeGuide } = await import('../../../src/core/route.ts')
  const read = async (file) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + file, import.meta.url)))
  const route = await makeGuide(w, read)
  t.after(route.dispose)
  const gate = w.places.find((p) => p.id === 'ekiMarcheGate')
  const hall = w.places.find((p) => p.id === 'ekiMarche')
  const paid = w.places.find((p) => p.id === 'ekiMaruSweets')
  function check(start, end) {
    const path = route(end)(start)
    assert.ok(path.length > 1, start.id + ' -> ' + end.id)
    let crossings = 0
    for (let j = 1; j < path.length; j++) if (w.paid(path[j]) !== w.paid(path[j - 1])) crossings++
    assert.equal(crossings, Number(w.paid(start) !== w.paid(end)), start.id + ' -> ' + end.id)
    return path
  }
  for (const p of l.ekiMarchePlan.pins) {
    if (p === paid) continue
    check(gate, p)
    check(p, hall)
  }
  for (const s of l.ekiMarcheSeats) {
    const p = { ...s.stand, id: s.id }
    check(hall, p)
    check(p, hall)
  }
  for (const door of l.ekiEntrances) {
    const p = destination(door.id)
    check(paid, p)
    check(p, paid)
    const path = check(gate, p)
    for (const q of path)
      for (const code of ['R01', 'G01']) {
        const unit = slot(code)
        assert.ok(
          q.x < unit.x0 || q.x > unit.x1 || q.z < unit.z0 || q.z > unit.z1,
          'through ' + code + ' to ' + door.id,
        )
      }
  }
})

test('Both halves of the supermarket serve customers without closing the path to Entrance 2', () => {
  const till = destination('ekiBioralTill')
  const market = destination('ekiMarcheBioral')
  assert.ok(till.x > -55 && till.z > 11.6 && till.z < 23.2)
  assert.ok(!atDestination(w, till, market))
  assert.ok(atDestination(w, area(-51.14, 16.2), market))
  for (let z = 11.5; z < 30; z += 0.175) {
    const walk = z < 24.6 ? -58.2 : l.ekiEntrances[1].x
    for (const x of [walk, -55]) assert.equal(w.walkY(x, 0, z, 0.34), 0, x + ',' + z)
    assert.ok(!atDestination(w, area(-55, z), market))
  }
})

test('Sakurabashi paid concourse: both bench sides, office window and vendor faces use the right fare zone', () => {
  const publicGate = w.places.find((a) => a.id === 'sakuraOffice')
  const paidPin = (id) => {
    const p = w.places.find((a) => a.id === id)
    assert.ok(p && p.arrival?.length && atDestination(w, p, p), id)
    assert.ok(w.paid(p) && !atDestination(w, publicGate, p), id)
    assert.equal(w.zone(p)?.id, p.id)
    return p
  }
  const office = paidPin('sakuraPaidWindow')
  assert.equal(w.walkY(office.x - 2.5, 0, office.z, 0.2), undefined, 'do not enter the station office')
  for (const a of l.sakuraPaidBenches) {
    const p = paidPin(a.id),
      seats = w.seats.filter((s) => s.id.startsWith(a.id + ':'))
    assert.equal(seats.length, 12)
    assert.ok(seatAt(w, p), p.id)
    assert.ok(!atDestination(w, area(a.x, a.z), p))
    for (const s of seats) {
      assert.ok(w.paid(s.stand) && w.paid(s))
      assert.ok(Math.sign(s.stand.x - a.x) === Math.sign(s.x - a.x))
      assert.equal(w.zone(s.stand)?.id, p.id, s.id)
      assert.equal(seatAt(w, s.stand)?.id, s.id)
      assert.ok(atDestination(w, s.stand, p))
    }
  }
  for (const bank of l.sakuraDrinks) {
    const machines = bank.machines.map((m) => paidPin(m.id))
    const bin = paidPin(bank.bin.id)
    for (const machine of machines) {
      assert.ok(!atDestination(w, bin, machine))
      assert.ok(machine.x < bank.x0)
      for (const alt of machines) assert.equal(atDestination(w, alt, machine), alt === machine)
    }
  }
})

test('The paid concourse stays Sakurabashi when stepping off a bench or away from the guide', () => {
  const hall = w.places.find((p) => p.id === 'sakuraHall1f')
  for (const p of [area(-103, -51), area(-97.64, -28.72), area(-93.212, -10.28), area(-110, -6)]) {
    assert.equal(w.zone(p)?.id, 'sakuraHall1f')
    assert.ok(w.paid(p) && w.walkY(p.x, 0, p.z, 0.3) === 0)
  }
  assert.ok(hall && w.zone(hall) === hall && w.paid(hall))
  assert.notEqual(w.zone(area(-103, 37.72))?.id, hall.id)
})

test('R22 tasting machine: five visible bottles behind glass, with open cup recesses below', async () => {
  const T = await import('three')
  const ctx = new Proxy({}, { get: (o, key) => o[key] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { Shop } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
  const { shopFurniture } = await import('../../../src/stations/osaka/districts/station/ekiMarcheDining.ts')
  const fit = l.ekiShopFits.find((s) => s.tenant.code === 'R22')
  const scene = new T.Group(), b = new Shop(scene)
  shopFurniture(scene, b, fit)
  b.compile()
  scene.updateMatrixWorld(true)
  const machine = b.at(fit.site).at(fit.fittings.find((f) => f.kind === 'tasting'))
  const direction = new T.Vector3(-Math.sin(machine.yaw), 0, -Math.cos(machine.yaw))
  for (let i = -2; i <= 2; i++) {
    const [x, z] = machine.point(i * 0.176, 1.2)
    assert.equal(w.walkY(x, 0, z, 0.296), 0)
    const ray = (h) => new T.Raycaster(new T.Vector3(x, h, z), direction, 0, 1.1).intersectObject(scene)
    const neck = ray(1.436)
    assert.ok(neck[0]?.object.material.userData.glazing, 'bottle window ' + i)
    assert.equal(neck.find((hit) => !hit.object.material.transparent)?.object.geometry.type, 'CylinderGeometry')
    assert.equal(ray(0.856)[0]?.object.geometry.type, 'CylinderGeometry', 'cup ' + i)
  }
})
