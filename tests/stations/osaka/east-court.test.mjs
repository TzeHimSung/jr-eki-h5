import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { localPoint, beltCenter, rampPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const court = () => import('../../../src/stations/osaka/station/eastCourtLayout.ts')
function at({ x, y = 0, z, yaw }, u, v) {
  const [X, Z] = localPoint(x, z, yaw, u, v)
  return { x: X, y, z: Z }
}
function clear(p, r = 0.34) {
  assert.equal(w.walkY(p.x, p.y, p.z, r), p.y, JSON.stringify(p))
  assert.ok(!w.paid(p), JSON.stringify(p))
}
function closed(p) {
  assert.equal(w.walkY(p.x, p.y, p.z, 0.08), undefined, JSON.stringify(p))
}
test('The placeholder shops and their invisible obstacles are gone from East Court', () => {
  assert.deepEqual(
    w.obstacles.filter((o) => ['eastCourt', 'midosuji'].includes(o.directory)),
    [],
  )
  clear({ x: 138, y: 0, z: 11 })
  clear({ x: 129.8, y: 0, z: -9 })
})

test('North books, Episode, Ikari, Deli Cafe and south counters face the right public aisles', async () => {
  const { eastCourt } = await court()
  assert.deepEqual(
    eastCourt.map((s) => s.id),
    [8, 9, 10, 11, 12, 13, 14],
  )
  const [books, cosmetics, market, deli, noodles, seven, buns] = eastCourt
  for (const [i, pattern] of [
    /ブックスタジオ/,
    /エピソード/,
    /いかり/,
    /デリカフェ/,
    /麺家/,
    /ハートイン/,
    /551/,
  ].entries())
    assert.match(eastCourt[i].name, pattern)
  assert.ok(books.x > 163 && books.z < -57 && Math.sin(books.yaw) < -0.99)
  assert.ok(cosmetics.z < market.z && market.z < deli.z && noodles.z < seven.z && buns.z > seven.z)
  assert.ok(buns.x < 115 && Math.sin(buns.yaw) > 0.99)
  for (const s of [cosmetics, market, deli, noodles, seven]) assert.ok(s.x > 128 && Math.sin(s.yaw) < -0.99)
  for (const s of eastCourt) {
    for (const u of [-0.41, 0, 0.41]) {
      clear(at(s, u * s.width, 0.804))
      if ((s === noodles || s===market) && u === 0) clear(at(s, 0, -1))
      else if (s !== deli) closed(at(s, u * s.width, -0.132))
    }
  }
  clear(at(deli, -3.75, -0.44))
  for (const u of [-10, -8, 0, 6, 10]) closed(at(deli, u, -0.14))
})

test('East Court north: enter the bookstore at the recessed south end, pass the two episode doors and turn behind the Ikari island', async t => {
  const {eastCourt:[books,episode,market]} = await court()
  const pin = id=>w.places.find(p=>p.id===id)
  const guide = await makeGuide(w, async url=>gunzipSync(await readFile('public/stations/osaka/'+url)))
  t.after(guide.dispose)
  const sites = [
    [books,[2.4065],'bookStudio',['bookStudioTravel','bookStudioTill']],
    [episode,[-2.7,2.7],'midoEpisode',['midoEpisodeAccessories','midoEpisodeCosmetics']],
    [market,[0],'midoIkari',['midoIkariWine','midoIkariBakery','midoIkariDeli','midoIkariCheckout']],
  ]
  for(const [s,doors,id,places] of sites) {
    for(const u of doors) for(let v=0.74;v>=-1.79;v-=0.065) clear(at(s,u,v),0.48)
    for (const k of [id,...places]) {
      const p=pin(k)
      assert.ok(p?.arrival,k)
      clear(p)
      assert.equal(w.zone(p),p)
      assert.equal(atDestination(w,p,pin(id)),k===id)
      assert.ok(!atDestination(w,at(s,doors[0],0.12),p))
      for(const name of [p.jp,p.name['zh-CN'],p.name.en]) {
        const term=name.normalize('NFKC').toLowerCase()
        assert.equal(w.places.filter(s=>searchRank(s,term)===0).length,1,name)
      }
      for (const dest of ['midoNorthExit','deliMido','midoPlatforms','metroUmeda']) {
        const q=pin(dest)
        for(const path of [guide(q)(p),guide(p)(q)]) {
          assert.ok(path.length, k+' to '+dest)
          assert.ok(path.some(a=>a.y===0 && Math.abs(a.x-s.x)<0.46 && doors.some(u=>Math.abs(a.z-s.z-u)<1.25)), k)
          assert.equal(path.slice(1).filter((a,j)=>w.paid(a)!==w.paid(path[j])).length, Number(w.paid(q)))
        }
      }
    }
  }
  for (const u of [-2.14,-0.1]) closed(at(books,u,-0.42))
  for(const u of [-4.43,0,4.43]) closed(at(episode,u,-0.41))
  for (let v=0.8;v<25;v+=0.2) closed(at(market,-9.401,-v))
  for (const u of [-2.7,2.7]) {
    const outside=at(episode,u,0.804)
    const stop=pin(u<0?'midoEpisodeAccessories':'midoEpisodeCosmetics')
    const path=guide(stop)(outside)
    assert.ok(path.length && path.every(p=>Math.sign(p.z-episode.z)===Math.sign(u)))
  }
})

test('East Court 12 and 13: walk through real doors, not sample cases, escalator walls or the outer Heart-in display', async t => {
  const {eastCourt} = await court()
  const [,,,,noodles,seven] = eastCourt
  const pin = id => w.places.find(p=>p.id===id)
  const guide = await makeGuide(w, async url => gunzipSync(await readFile('public/stations/osaka/'+url)))
  t.after(guide.dispose)
  const north = pin('deliMido'), metro = pin('metroUmeda')
  const paid = pin('menyaStanding')
  const doors = [
    [noodles,0,'midoMenyaPublic',['midoMenyaPublicTicket','midoMenyaPublicReturn','midoMenyaPublicPickup','midoMenyaPublicTables','midoMenyaPublicStanding']],
    [seven,-1.46,'midoHeartSouth',['midoHeartSouthTill']],
  ]
  for(const [shop,u,id,sub] of doors) {
    for (let v=1.02; v>=-1.9; v-=0.09) clear(at(shop,u,v),0.45)
    const entry = pin(id)
    assert.ok(entry?.arrival)
    assert.ok(!atDestination(w,at(shop,u,0.19),entry))
    for(const key of [id,...sub]) {
      const stop = pin(key)
      assert.ok(stop?.arrival,key)
      clear(stop)
      assert.equal(w.zone(stop),stop)
      assert.equal(atDestination(w,stop,entry),stop===entry)
      assert.ok(!atDestination(w,{...stop,y:3},stop))
      for (const other of [north,metro,paid,pin('midoHorai')]) {
        for (const [a,b] of [[other,stop],[stop,other]]) {
          const path=guide(b)(a)
          assert.ok(path.length&&atDestination(w,path.at(-1),b),a.id+' -> '+b.id)
          assert.equal(path.slice(1).filter((p,i)=>w.paid(path[i])!==w.paid(p)).length,Number(w.paid(other)))
          assert.ok(path.some(p=>Math.abs(p.x-shop.x)<0.47 && Math.abs(p.z-shop.z-u)<1.17 && p.y===0))
        }
      }
    }
  }
  closed(at(noodles,1.78,-0.38))
  closed(at(noodles,-1.91,-0.18))
  for(let v=1;v<15.3;v+=0.44) closed(at(seven,3.289,-v))
  const seats=w.seats.filter(s=>s.id.startsWith('midoMenyaPublic:'))
  assert.equal(seats.length,6)
  for(const s of seats) {
    clear(s.stand,0.32)
    assert.equal(seatAt(w,s.stand),s)
    const end = guide(s.stand)(w.start).at(-1)
    assert.ok(end && seatAt(w,end)===s, 'atrium approach to '+s.id)
    assert.ok(guide(w.start)(s.stand).length, 'return from '+s.id)
    assert.ok(guide(north)(s.stand).length)
  }
  assert.ok(seatAt(w,pin('midoMenyaPublicTables')))
  assert.ok(!seatAt(w,pin('midoMenyaPublicStanding')))
  assert.equal(searchRank(pin('midoMenyaPublic'),'麺家 大阪みどう店'),0)
  assert.equal(w.places.filter(p=>searchRank(p,'麺家')===0).length,1)
})

test('Exit 9 at the head of the East Court escalators is not the stair by the south bus apron', async () => {
  const stairs = w.ramps.find((r) => r.from.y === -6 && r.to.x === 128.4 && r.to.z === 46.9)
  const esc = w.ramps.find((r) => r.from.y === -6 && Math.hypot(r.to.x - 148.2, r.to.z - 16.3) < 0.16)
  assert.ok(esc?.moving && esc.paired && esc.dz < -0.99, 'exit 9 escalators')
  assert.ok(stairs && !stairs.moving, 'exit 8 stairs')
  for (const d of [-1, 1]) {
    for (const v of [1, 2, 3.3]) {
      clear({ ...rampPoint(esc, -v, beltCenter(esc, d)), y: -6 })
      clear({ ...rampPoint(esc, esc.length + v, beltCenter(esc, d)), y: 0 })
    }
  }
  for (let i = 0; i < 105; i++) clear({ x: 123 + i * 0.24, y: 0, z: 12.29 })
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  try {
    const a = w.places.find((p) => p.id === 'midosujiGate'),
      b = w.places.find((p) => p.id === 'metroUmeda')
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const steps = guide(to)(from)
      assert.ok(steps.length && steps.every((p) => !w.paid(p)))
      assert.ok(
        steps.some((p) => Math.abs(p.x - 148.2) < 1.6 && p.z > 16 && p.z < 29),
        'wrong metro entrance: ' + JSON.stringify(steps.slice(0, 14)),
      )
    }
  } finally {
    guide.dispose()
  }
})

test('The public JR passages retain the tactile aisle, open folds, ticket machines and bus crossing', async () => {
  const { portals } = await court()
  assert.deepEqual(
    portals.map((p) => p.jp),
    ['御堂筋北口', '御堂筋南口'],
  )
  for (const portal of portals) {
    for (const u of [0, portal.width / 2, -portal.width / 2]) closed(at(portal, u, 0))
    for (const d of [-1, 1]) for (let v = -2; v <= 2; v += 0.21) clear(at(portal, (portal.width * d) / 4, v))
  }
  for (let z = -59; z < 56; z += 0.16) clear({ x: 120, y: 0, z })
  for (const z of w.midoTicketEnds) for (let i = -3; i <= 3; i++) clear({ x: 109.81, y: 0, z: z + i })
  for (let x = 139; x < 156; x += 0.2) clear({ x, y: 0, z: 40.12 })
})

test('The B1 Lawson marks the west side of the exit 9 turn, with a free landing outside the Metro gates', async () => {
  const { lawson } = await court()
  assert.ok(lawson && lawson.y === -6 && lawson.x < 146 && lawson.z > 17 && lawson.z < 30)
  for (const u of [-2, 0, 2]) {
    closed(at(lawson, u, -1))
    clear(at(lawson, u, 1))
  }
})
