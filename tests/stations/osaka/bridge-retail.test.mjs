import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint } from '../../../src/core/world.ts'
import { atDestination } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import * as retail from '../../../src/stations/osaka/station/jrStandsLayout.ts'
import { platforms, platformAt, tracks, trackAt, nearestOnTrack } from '../../../src/stations/osaka/rail/rail.ts'

const at = (s, u, v) => {
  const [x, z] = localPoint(s.x, s.z, s.yaw, u, v)
  return { x, y: s.y, z }
}
const pin = (id) => w.places.find((q) => q.id === id)

test('Bridge customers enter the correct shop and reach the till or machines, never from the other side of the glass',async(t)=>{
  const guide=await makeGuide(w,async url=>gunzipSync(await readFile(new URL('../../../public/stations/osaka/'+url,import.meta.url))))
  t.after(guide.dispose)
  for (const [id,paid,items] of [
    ['bridgeHeart',false,['Till','Cold','Atm']],
    ['bridgeHeartPaid',true,['Till','Exchange','Atm','Snacks']],
    ['bridgeIicot',true,['Till','Accessories','Cosmetics']],
  ]) {
    const shop=pin(id)
    assert.ok(shop,id)
    open(shop,paid)
    assert.ok(atDestination(w,shop,shop))
    for(const suffix of items){
      const p=pin(id+suffix)
      assert.ok(p,id+suffix)
      open(p,paid)
      assert.equal(w.zone(p)?.id,p.id)
      assert.ok(atDestination(w,p,p)&&!atDestination(w,p,shop),p.id)
      for(const [a,b] of [[p,shop],[shop,p]]){
        const path=guide(b)(a)
        assert.ok(path.length>1&&path.every(q=>w.paid(q)===paid),a.id+' to '+b.id)
      }
    }
    assert.ok(!atDestination(w,at(id==='bridgeHeart'?retail.bridgePublic:retail.bridgePaid[id==='bridgeIicot'?0:1],0,.61),shop))
  }
  const seats=w.seats.filter(s=>s.id.startsWith('expressCafe:'))
  assert.equal(seats.length,22)
  for(const seat of seats){
    open(seat.stand)
    assert.equal(seatAt(w,seat.stand),seat,seat.id)
    assert.equal(w.walkY(seat.x,seat.y,seat.z,.07),undefined)
    const via=guide(seat.stand)(pin('expressCounter'))
    assert.ok(via.length>1&&seatAt(w,via.at(-1))===seat,seat.id+' beyond the aisle')
    assert.ok(guide(pin('expressCounter'))(seat.stand).length>1,seat.id+' no way back')
  }
  assert.ok(seatAt(w,pin('expressWindowSeat')))
  assert.ok(seatAt(w,pin('expressTableSeat')))
  open(pin('expressCounter'))
})
function open(p, paid = true) {
  assert.equal(w.walkY(p.x, p.y, p.z, 0.36), p.y, JSON.stringify(p))
  assert.equal(w.paid(p), paid, JSON.stringify(p))
}
function kiosk(s, paid = true) {
  for (const u of [-1, 0, 1]) {
    for (const v of [0.68, 1.54]) open(at(s, u * (s.width / 2 - 0.24), v), paid)
    for (const v of [-0.161, -s.depth + 0.172]) {
      const p = at(s, u * (s.width / 2 - 0.18), v)
      assert.ok(w.paid(p) === paid)
      assert.equal(w.walkY(p.x, p.y, p.z, 0.1), undefined, s.name)
    }
  }
}

test('Bridge Gate puts two different Heart-ins on opposite sides of the glass, iicot across the paid aisle', () => {
  const { bridgePublic, bridgePaid, express } = retail
  assert.ok(bridgePublic && bridgePaid && express)
  // Daily Service Net's 3F plan numbers only one public and two paid
  // retail units, in addition to the independently operated cafe.
  assert.deepEqual([bridgePublic.id, express.id, ...bridgePaid.map(a=>a.id)], [1,1,2,3])
  const [iicot, inside] = bridgePaid
  for(const s of [bridgePublic,iicot,inside,express]) assert.equal(s.y,12)
  assert.match(bridgePublic.name, /ハートイン/)
  assert.match(iicot.name, /イイコット/)
  assert.match(inside.name, /ハートイン/)
  assert.ok(bridgePublic.x<6 && Math.abs(bridgePublic.z-express.z)<2 && bridgePublic.yaw<0)
  assert.ok(iicot.x > 24 && inside.x < 14 && iicot.yaw < 0 && inside.yaw > 0)
  assert.ok(inside.z > 23 && inside.z < 36 && Math.abs(iicot.z - inside.z) < 1)
  const sky = w.ramps.find((r) => r.from.y === 12 && r.to.y === 18 && r.from.z < 0 && r.from.x === 0)
  const under = ((bridgePublic.z - bridgePublic.width / 2 - sky.from.z) * 6) / sky.length - 0.56
  assert.ok(under > bridgePublic.height + 0.034, 'shop roof cuts through the steps to Toki')
  for(const [s,paid] of [[bridgePublic,false],[inside,true],[iicot,true]]){
    for (const u of [-1,0,1]) {
      open(at(s,u*(s.width/2-.24),.86),paid)
      const back=at(s,u*(s.width/2-.18),-s.depth+.163)
      assert.equal(w.paid(back),paid)
      assert.equal(w.walkY(back.x,back.y,back.z,.1),undefined,s.name)
    }
    for(const side of [-1,1]) {
      const q=at(s,side*(s.width/2-.1),-s.depth/2)
      assert.equal(w.walkY(q.x,q.y,q.z,.11),undefined)
    }
  }
  for (let z = -44; z <= 44; z += 0.21) open({ x: -2, y: 12, z }, false)

  // The paid aisle turns around the cafe and the west pair of wells,
  // not straight through escalators 5, 7, 9, 11 and 13.
  const aisle = [[26.43, -54], [26.43, -39], [10.85, -39], [10.85, -32], [17.52, -32],
    [17.52, -20.26], [26.43, -20.26], [26.43, 44]]
  for (let i = 1; i < aisle.length; i++) {
    const [x, z] = aisle[i - 1], [X, Z] = aisle[i]
    for (let j = 0; j <= 450; j++) open({ x: x + (X - x) * j / 450, y: 12, z: z + (Z - z) * j / 450 })
  }
  for (const r of w.ramps.filter((r) => r.platform && r.to.y === 12)) {
    for (const offset of [-1.14, -0.84, 0, 0.84, 1.14]) {
      const limit = r.paired && offset === 0 ? 1.2 : !r.moving && Math.abs(offset) > r.w - 0.42 ? 0.7 : 0.45
      for (let d = limit; d <= 2.3; d += 0.09)
        open({ x: r.to.x + d * r.dx, y: 12, z: r.to.z + offset })
    }
  }
})

test('Two platform kiosks follow the back wall of 11 and leave stairs, seats and the train side unobstructed', () => {
  const { platformShops } = retail
  assert.ok(platformShops)
  const [seven, bento] = platformShops
  assert.deepEqual(
    platformShops.map((s) => s.id),
    [1, 2],
  )
  assert.match(seven.name, /ハートイン/)
  assert.match(bento.name, /旅弁当/)
  assert.ok(seven.x < -101 && seven.x > -140 && bento.x > -95 && bento.x < -34)
  const p = platforms.find((a) => a.number === 11),
    t = tracks.find((a) => a.number === 11)
  for (const s of platformShops) {
    assert.equal(s.y, 6)
    const f = platformAt(p, s.x)
    assert.ok(Math.abs(f.yaw - s.yaw) < 0.00002)
    kiosk(s)
    for (const i of [-1, 1]) {
      const a = at(s, (i * s.width) / 2, -s.depth),
        f = platformAt(p, a.x)
      const inset = a.z - f.z + f.width / 2
      assert.ok(inset > 0.21 && inset < 0.52, inset)
      const edge = at(s, (i * s.width) / 2, 0)
      assert.ok(nearestOnTrack(t, edge.x, edge.z).cross < -5.25)
    }
  }
  for (let x = -122; x <= -35; x += 0.172) for (const u of [1.984, 2.39, 2.812]) open(platformAt(p, x, u))
  const stop = pin('bento11')
  open(stop)
  assert.ok(stop.jp.includes('11番') && stop.name.en.includes('11') && stop.y === 6)
  assert.ok(Math.hypot(stop.x - bento.x, stop.z - bento.z) < 3.11)
  for (const { x, z } of w.queues.filter((p) => p.y === 6 && p.z < -48)) {
    const a = nearestOnTrack(t, x, z)
    assert.ok(trackAt(t, a.along).z > z)
    open({ x, y: 6, z })
  }
})

test('No one has to leave JR to walk from a train to the paid counters, or enter JR to get to the public Heart-in', async (t) => {
  const { bridgePublic, bridgePaid, platformShops } = retail
  assert.ok(bridgePublic && bridgePaid && platformShops)
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const s of [bridgePublic, ...bridgePaid, ...platformShops]) {
    const dest = at(s, 0, 1.344)
    for (const id of ['bridgeGate', 'northSouthBridge', 'track1', 'track8', 'track11', 'bento11']) {
      const start = pin(id)
      for (const [a, b] of [
        [start, dest],
        [dest, start],
      ]) {
        const path = guide(b)(a)
        assert.ok(path.length, id + s.name)
        const pts = [a, ...path, b]
        assert.equal(
          pts.filter((v, i) => i && w.paid(v) !== w.paid(pts[i - 1])).length,
          Number(w.paid(a) !== w.paid(b)),
          id + s.name,
        )
      }
    }
  }
})
