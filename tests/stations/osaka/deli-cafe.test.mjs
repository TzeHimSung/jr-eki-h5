import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { localPoint, rampPoint, contains } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import * as site from '../../../src/stations/osaka/station/eastCourtLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
function pos(u, v, y = 0) {
  const [x, z] = site.bakery.point(u, v)
  return { x, y, z }
}
function clear(p, r = 0.348) {
  assert.ok(Math.abs(w.walkY(p.x, p.y, p.z, r) - p.y) < 1e-6, JSON.stringify(p))
  assert.ok(!w.paid(p), JSON.stringify(p))
}

test('The bakery door, bread island and counter aisle lead to a public dining loft, not the JR tracks', () => {
  const stair = site.deliStair
  assert.ok(stair && w.ramps.includes(stair) && stair.from.y === 0 && stair.to.y === 3 && !stair.moving)
  for (let i = 0; i <= 30; i++) {
    const t = i / 30
    for (const u of [-0.88, 0, 0.88]) {
      clear(pos(site.cafeDoor + u, 1.5 - 4.61 * t))
      clear(rampPoint(stair, t * stair.length, u), 0.305)
    }
    clear(pos(-7.37, -2.86 - 12.51 * t))
    clear(pos(-7.37 + t * 16.23, -3.16))
    clear(pos(8.86, -3.16 - t * 3.01))
    clear(pos(8.86 - t * 2.63, -13.68, 3))
    clear(pos(6.23, -13.68 + t * 6.41, 3))
  }
  for (const id of ['deliMido', 'deliLoft']) {
    const p = pin(id)
    assert.ok(p?.jp.includes('デリカフェ') && p.name.en.includes('DELI CAFE'), id)
    assert.equal(p.y, id === 'deliMido' ? 0 : 3)
    clear(p)
    assert.equal(w.zone(p).id, id)
  }
})

test('All 145 seats and the bakehouse use registered fixtures, with serving staff behind the bar', () => {
  const { cafeSeats, bakeTable, coffeeBar, cafeStaff } = site
  assert.ok(cafeSeats?.length)
  const seats = (y) => cafeSeats.filter((s) => s.y === y).reduce((n, s) => n + s.seats, 0)
  assert.equal(seats(0) + seats(3), 145)
  assert.ok(seats(3) > 60 && seats(0) > 60)
  for (const s of [...cafeSeats, bakeTable, coffeeBar]) {
    const p = pos(s.x, s.z, s.y)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.1), undefined)
    assert.ok(
      w.fixtures.some((f) => f.y === s.y && contains(f, p.x, p.z)),
      JSON.stringify(s),
    )
  }
  assert.ok(cafeStaff.length >= 3)
  for (const p of cafeStaff) {
    assert.ok(w.staff.includes(p) && p.role === 'food')
    assert.ok(Math.cos(p.yaw) > 0.95, 'staff face the cafe, not the end of the counter')
    assert.equal(w.walkY(p.x, p.y, p.z, 0.22), undefined)
  }
})

test('Mido bakery: reach each table from the aisle and distinguish service, the loft and the paid M2', async t => {
  const guide = await makeGuide(w, async url => gunzipSync(await readFile('public/stations/osaka/'+url)))
  t.after(guide.dispose)
  const ground = pin('deliMido'), loft = pin('deliLoft')
  assert.ok(ground.arrival && loft.arrival)
  assert.equal(w.floorLabel(loft),'2F')
  assert.ok(seatAt(w,loft)?.id.startsWith('deliLoft:'))
  assert.ok(seatAt(w,pin('deliMidoWindow'))?.id.startsWith('deliMido:'))
  assert.equal(seatAt(w,pin('deliMidoReturn')),undefined)
  assert.equal(w.floorNames[w.floorIndex(loft.y)],'M2')
  assert.equal(w.floorLabel(pin('jrLift3Transfer')), 'M2')
  assert.ok(!atDestination(w,pos(site.cafeDoor,0.12),ground))
  assert.ok(!atDestination(w,{...loft,y:0},loft))
  for (const id of ['deliMidoBakery','deliMidoTill','deliMidoReturn','deliMidoBooth']) {
    const stop = pin(id)
    assert.ok(stop?.arrival,id)
    clear(stop)
    assert.equal(w.zone(stop),stop)
    assert.equal(atDestination(w,stop,stop.y===3?loft:ground),false)
    for (const route of [guide(stop)(ground),guide(ground)(stop)]) assert.ok(route.length && route.every(q=>!w.paid(q)))
  }
  const seats = w.seats.filter(s => s.id.startsWith('deliMido:') || s.id.startsWith('deliLoft:'))
  assert.equal(new Set(seats.map(s => s.id)).size,145)
  for (const s of seats) {
    clear(s.stand,0.3)
    assert.equal(w.walkY(s.x,s.y,s.z,0.09),undefined,s.id)
    assert.equal(seatAt(w,s.stand),s,s.id)
    assert.ok(!w.paid(s))
    const end = guide(s.stand)(w.start).at(-1)
    assert.ok(end && seatAt(w,end)===s, 'atrium approach to '+s.id)
    assert.ok(guide(w.start)(s.stand).length, 'return from '+s.id)
    const path = guide(ground)(s.stand)
    assert.ok(path.length && path.every(p=>!w.paid(p)),s.id)
    if (s.y===3) {
      assert.equal(w.floorLabel(s.stand),'2F')
      assert.ok(path.some(q=>q.y>1 && q.y<2 && w.onRamp(site.deliStair,q.x,q.z)),s.id)
    }
  }
})

test('Deli customers can reach the upper room from the bakery, the subway or a train, via the internal stairs', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const top = pin('deliLoft')
  assert.ok(top)
  for (const id of ['metroUmeda', 'midosujiGate', 'midoHorai', 'deliMido', 'track7', 'track11']) {
    const start = pin(id)
    for (const [from, to] of [
      [start, top],
      [top, start],
    ]) {
      const pts = guide(to)(from)
      assert.ok(pts.length, id)
      assert.equal(
        pts.filter((q, i) => i && w.paid(q) !== w.paid(pts[i - 1])).length,
        Number(w.paid(start)),
        id,
      )
      assert.ok(
        pts.some((p) => p.y > 1 && p.y < 2 && p.x > 134 && p.z > 1),
        id + ' loft stairs',
      )
      if (id !== 'deliMido')
        assert.ok(
          pts.some(
            (p) => Math.abs(p.x - site.deli.x) < 0.36 && Math.abs(p.z + 9) < 1.22 && Math.abs(p.y) < 0.08,
          ),
          id + ' doorway',
        )
    }
  }
})
