import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { midoPaidFacilities } from '../../../src/stations/osaka/station/midoSouthDetailsLayout.ts'
import { southLine } from '../../../src/stations/osaka/station/jrGateLayout.ts'

const pin = id=>w.places.find(p=>p.id===id)
const p=(x,z,y=0)=>({x,y,z})
const check=(id,paid)=>{
  const a=pin(id)
  assert.ok(a?.arrival,id)
  assert.equal(w.paid(a),paid,id)
  assert.equal(w.walkY(a.x,a.y,a.z,.36),a.y,id)
  assert.equal(w.zone(a),a,id)
  for (const name of [a.jp,a.name['zh-CN'],a.name.en]){
    const word=name.normalize('NFKC').toLowerCase()
    assert.equal(w.places.filter(s=>searchRank(s,word)===0).length,1,id+' '+name)
  }
  return a
}
async function routes(t) {
  const guide=await makeGuide(w,async file=>gunzipSync(readFileSync('public/stations/osaka/'+file)))
  t.after(guide.dispose)
  return (start,end)=>{
    const a=typeof start==='string'?pin(start):start
    const b=typeof end==='string'?pin(end):end
    const route=guide(b)(a)
    assert.ok(route.length&&atDestination(w,route.at(-1),b),a.id+' to '+b.id)
    assert.equal(route.slice(1).filter((s,i)=>w.paid(s)!==w.paid(route[i])).length,
      Number(w.paid(a)!==w.paid(b)),a.id+' to '+b.id)
    return route
  }
}

test('The restaurant corner belongs to Central Court, never to the Midosuji paid hall',()=>{
  for(let z=16;z<45.9;z+=.099) {
    for(const x of [53.875,57.5,61.6])assert.equal(w.paid(p(x,z)),false,[x,z].join())
    assert.equal(w.walkY(61.96,0,z,.14),undefined,'continuous east wall '+z)
    assert.ok(w.paid(p(62.623,z)))
  }
  for(let x=53;x<62;x+=.19)assert.equal(w.walkY(x,0,15.72,.15),undefined)
  assert.ok(w.paid(p(56.7,11.7)),'paid Menya remains above the turn')
  assert.ok(w.paid(p(66.8,45.5)))
  assert.ok(!w.paid(p(66.8,47.2)))
  assert.equal(w.fareWalls.some(f=>f.y===0 && f.x0<53&&f.x1>53&&f.z1>18&&f.z0<40),false)
  assert.ok(southLine.x-southLine.max>61.7)
})

test('Inside South Gate, the east fare machines are opposite the west stamp and near the AED',async t=>{
  const walk=await routes(t)
  const stamp=pin('southStationStamp')
  const aed=check('southGatePublicAed',false)
  assert.ok(stamp.x<southLine.x&&stamp.z<southLine.z&&aed.x>southLine.x&&aed.z>southLine.z)
  for (const i of [1,2,3]) {
    const f=check('midoPaidFareSouth'+i,true)
    assert.ok(f.x>southLine.x && f.z<southLine.z && Math.hypot(f.x-aed.x,f.z-aed.z)<8)
    assert.ok(!atDestination(w,p(f.x,47.1),f))
    for(const q of [stamp,'midoPlatforms',aed,'courtPharmacy']){
      walk(q,f)
      walk(f,q)
    }
  }
})

test('The five paid counters are not public shops. The noodle bar has an indoor queue, a standing bar and fourteen seats',async t=>{
  const walk=await routes(t)
  const {midoPaid}=await import('../../../src/stations/osaka/station/jrStandsLayout.ts')
  const {localPoint}=await import('../../../src/core/world.ts')
  const ids=['midoBento','midoKioskNorth','midoKioskSouth','midoEdoya','menyaOsaka','midoLapoppo']
  for(const [i,s] of midoPaid.entries()) {
    const a=check(ids[i],true)
    for(const q of ['centralCourt','midoPaidBenchWestN','midoPlatforms','southStationStamp']){
      walk(q,a)
      walk(a,q)
    }
    const [x,z]=localPoint(s.x,s.z,s.yaw,0,-s.depth*0.82)
    assert.equal(w.walkY(x,0,z,.3),undefined)
    assert.ok(!atDestination(w,p(x,z),a))
    if(s.kind!=='menya'){
      assert.equal(w.walkY(s.x,0,s.z,.32),undefined)
      assert.ok(!atDestination(w,p(s.x,s.z),a))
    }
  }
  const main=pin(ids[4])
  for(const term of ['麺家','menya','面家']){
    const exact=w.places.filter(q=>searchRank(q,term)===0)
    assert.deepEqual(exact.map(q=>q.id),[main.id],term+' must lead inside before suggesting a machine')
  }
  const bar=check('menyaStanding',true)
  for(const id of ['menyaTicket1','menyaTicket2','menyaPickup','menyaReturn','menyaWater','menyaStanding']){
    const a=check(id,true)
    assert.ok(!atDestination(w,a,main))
    walk(main,a)
    walk(a,'southTicketGate')
    walk(a,'midoKioskNorth')
  }
  const stools=w.seats.filter(s=>s.id.startsWith(main.id+':'))
  assert.equal(stools.length,14)
  for(const s of stools) {
    assert.equal(seatAt(w,s.stand),s)
    assert.ok(w.paid(s)&&w.paid(s.stand))
    assert.equal(w.walkY(s.x,0,s.z,.12),undefined)
    walk(s.stand,'midoPlatforms')
    walk(s.stand,'menyaStanding')
  }
  assert.ok(!seatAt(w,bar))
})

test('All restaurant entrances face the Central East Passage. No west kitchen or convenience-store shortcut',async t=>{
  const walk=await routes(t)
  const bank=['centralDelicius','centralGoemon','centralGoemonCheckout','centralPiccolo','centralPiccoloTakeout']
  for (const id of bank){
    const a=check(id,false)
    walk(w.start,a)
    for (const b of ['centralCourt','midoPaidBenchWestS','midoPlatforms','centralStairsEast',...bank.filter(z=>z!==id)]){
      walk(a,b)
      walk(b,a)
    }
    assert.equal(atDestination(w,p(62.6,a.z),a),false)
  }
  for(const [id,z] of [['centralGoemon',27.45],['centralPiccolo',33.86]]) {
    for(let x=49.5;x<54.78;x+=.084)assert.equal(w.walkY(x,0,z,.36),0,id+' doorway '+x)
    assert.ok(!atDestination(w,p(52.866,z),pin(id)))
  }
  assert.equal(w.walkY(53.31,0,35.59,.15),undefined,'no path through the takeout hatch')
  assert.equal(w.walkY(53.334,0,17.96,.15),undefined)
  const {eastDiningSeats}=await import('../../../src/stations/osaka/station/eastDiningLayout.ts')
  assert.equal(eastDiningSeats.length,77)
  for(const seat of eastDiningSeats){
    assert.ok(w.seats.includes(seat))
    assert.equal(seatAt(w,seat.stand),seat,seat.id)
    assert.ok(!w.paid(seat))
    walk(seat.stand,'centralEastPassage')
    walk(seat.stand,'midoPaidBenchWestS')
  }
})

test('All three paid hall benches are usable from the front and the west drinks banks face the passenger aisles',async t=>{
  const walk=await routes(t)
  for (const f of midoPaidFacilities) {
    if(f.kind==='bench'){
      const b=check(f.id,true)
      assert.ok(seatAt(w,b))
      const seats=w.seats.filter(a=>a.id.startsWith(f.id+':'))
      assert.equal(seats.length,6)
      for(const s of seats){
        assert.equal(seatAt(w,s.stand),s,s.id)
        assert.ok(w.paid(s.stand)&&w.zone(s.stand)===b,s.id)
        assert.equal(w.walkY(s.x,s.y,s.z,.05),undefined,s.id)
        walk(s.stand,'midoPlatforms')
      }
      walk(w.start,b)
    }
    if(f.kind==='curico') {
      for (const suffix of [1,2,3,'bin']) {
        const a=check(f.id+'_'+suffix,true)
        assert.ok(a.x>f.x)
        walk('midoPlatforms',a)
        walk(a,'midoPlatforms')
      }
    }
  }
})
