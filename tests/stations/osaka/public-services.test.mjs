import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const pin = id => w.places.find(p=>p.id===id)
const point = (x,z,y=0) => ({x,y,z})
const ground = (x,z) => w.walkY(x,0,z,0.32)===0
const route = async t => {
  const guide = await makeGuide(w,async f=>gunzipSync(readFileSync('public/stations/osaka/'+f)))
  t.after(guide.dispose)
  return (from,to) => {
    const start = typeof from === 'string' ? pin(from) : from
    const p = pin(to)
    const walk = guide(p)(start)
    assert.ok(walk.length && atDestination(w,walk.at(-1),p),to)
    const changes = walk.slice(1).filter((q,i)=>w.paid(q)!==w.paid(walk[i]))
    assert.equal(changes.length,Number(w.paid(p)!==w.paid(start)),to)
    return walk
  }
}
function assertPin(id,paid=false,y=0) {
  const p=pin(id)
  assert.ok(p?.arrival,id)
  assert.equal(p.y,y,id)
  assert.equal(w.paid(p),paid,id)
  assert.equal(w.walkY(p.x,p.y,p.z,0.36),p.y,id)
  assert.equal(w.zone(p).id,id)
  assert.ok(atDestination(w,p,p))
  assert.ok(!atDestination(w,{...p,y:y+3},p))
  for(const name of [p.jp,p.name['zh-CN'],p.name.en]) {
    const term=name.normalize('NFKC').toLowerCase()
    assert.equal(searchRank(p,term),0)
    assert.equal(w.places.filter(q=>searchRank(q,term)===0).length,1,name)
  }
  return p
}

test('Central Gate: information, TiS, ticketing and luggage are four distinct public rooms',async t=>{
  const walk=await route(t)
  for(const id of ["travelServiceCenter","tourismCounter","railInfoCentral","tourismKiosk","tisOsaka","tisJrPass","tisWifiBox","tisTravelex","tisXA1","tisXA2","centralCrosta","centralMidori","centralMachineW1","centralMachineW2","centralMachineW3","centralMachineW4","centralMachineH1","centralMachineH2","centralMachineH3","centralMachineH4","centralMachineE1","centralMachineE2","centralMachineE3","centralWindow1","centralWindow2","centralWindow3","centralWindow4","centralWindow5","centralWindow6","centralWindow7"]) {
    const p=assertPin(id)
    assert.doesNotMatch(p.jp+p.info.en+p.name.en,/プラス|Machine Plus|Lost & Found/)
    walk(w.start,id)
    if(id!=='centralMidori') walk(id,'centralMidori')
  }
  assert.ok(!atDestination(w,point(9.42,-30.4),pin('travelServiceCenter')))
  assert.ok(!atDestination(w,point(35.2,-43.6),pin('centralCrosta')))
  assert.ok(!atDestination(w,pin('tisXA1'),pin('tisXA2')))
  for(const [a,b] of [['tisOsaka','travelServiceCenter'],['travelServiceCenter','centralMidori']]) {
    for(const [from,to] of [[a,b],[b,a]]) assert.ok(walk(from,to).some(p=>p.x<10),[from,to])
  }
  const tour = walk('travelServiceCenter','centralCrosta')
  assert.ok(tour.some(p=>p.x<10 && p.z < -43))
  assert.ok(tour.some(p=>p.x>32 && p.z < -43))
  for(const z of [-40.1,-35.86,-30.4]) assert.ok(ground(10.32,z))
  for(const [x,z] of [[10.4,-38],[10.42,-24.4],[15,-33.5],[15,-21.5],[35,-37.3],
      [20,-35],[20,-40],[38,-24.2],[15.5,-42.4],[39.78,-39]]) assert.ok(!ground(x,z),[x,z])
})

test('The five public doorways are live and the central machine labels do not advertise a Plus service', async () => {
  const words=[]
  const ctx=new Proxy({fillText(text){words.push(String(text))}},{get:(obj,k)=>obj[k]??(()=>ctx)})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const {Scene}=await import('three')
  const {centralServiceHall}=await import('../../../src/stations/osaka/station/centralServiceHall.ts')
  const {centralDoors}=await import('../../../src/stations/osaka/station/centralServiceLayout.ts')
  const {localPoint}=await import('../../../src/core/world.ts')
  const root=new Scene()
  const update=centralServiceHall(root)
  assert.equal(centralDoors.length,5)
  for(const d of centralDoors) {
    const slider=root.getObjectByName(d.id+' automatic door')
    assert.ok(slider,d.id)
    const leaves=slider.children.filter(m=>m.userData.slideOpenX!=null)
    assert.equal(leaves.length,2)
    for(const [u,v,open] of [[0,0.48,true],[d.width/2+0.31,0.22,false],[0,-0.5,true],[0,3,false]]) {
      const [x,z]=localPoint(d.x,d.z,d.yaw,u,v)
      update(point(x,z))
      assert.ok(leaves.every(m=>Math.abs(m.position.x-m.userData[open?'slideOpenX':'slideClosedX'])<0.003),d.id)
    }
  }
  const text=words.join(' ')
  for(const name of ['Travelex','日本旅行','JR E-Ticket exchange','XA1','XA2','みどりの窓口','Crosta'])
    assert.ok(text.includes(name),name)
  assert.doesNotMatch(text,/みどりの券売機プラス|Ticket Machine Plus|Clinic/)
})

test('The TiS door facing LUCUA is usable, the display and ticket-office east frontage are not doors',async t=>{
  const walk=await route(t)
  for (const [a,b] of [['tisOsaka','centralCrosta'],['centralCrosta','tisOsaka']]) {
    const path=walk(a,b)
    assert.ok(path.some(p=>p.x>11 && p.x<15.9 && Math.abs(p.z+42.48)<0.31))
    assert.ok(!path.some(p=>p.x<10))
  }
  assert.ok(!ground(17.5,-42.43))
  assert.ok(!ground(45.4,-17.91))
  assert.ok(walk('centralMidori','centralCrosta').some(p=>p.z>-13.1))
})

test('Door-to-door routes terminate inside each of the four public DotHealth pods and allow a return',async t=>{
  const walk=await route(t)
  for (const base of ['dotHealthPod','umekitaDotHealth']) {
    const lower = base==='umekitaDotHealth'
    const seat = lower ? 'umekitaLaboSeats' : 'dotHealthSeats'
    for(const i of [1,2]){
      const id = base + i
      assertPin(id,lower,lower ? -6 : 0)
      for(const [a,b] of [[seat,id],[id,seat],[id,base+(3-i)]]) {
        const path=walk(a,b)
        assert.ok(path.every(q=>q.y===pin(id).y && w.paid(q)===lower))
      }
    }
  }
})

test('The Central Court junctions, the long concourse and the east aisle have their own landmarks',async t=>{
  const walk=await route(t)
  for(const [id,points] of [
    ['centralConcourse',[[4,-52],[3,-26],[4,17],[4.2,30.5]]],
    ['centralTicketAisle',[[21.6,-4.3],[36,5]]],
    ['centralEastPassage',[[47.63,-28],[49.5,-5],[49.5,17],[49.5,39]]],
    ['centralCourt',[[14.7,36],[30.45,37.61],[39.9,38.7]]],
  ]) {
    assert.ok(pin(id) && !pin(id).arrival,id)
    assert.equal(w.zone(pin(id)).id,id)
    for(const [x,z] of points) {
      assert.ok(ground(x,z))
      assert.equal(w.zone(point(x,z)).id,id)
    }
    for (const dest of ['centralMidori','deliCafeCentral','courtPrescription']) {
      walk(id,dest)
      walk(dest,id)
    }
  }
})

test('The pharmacy serves the east passage and the north prescription approach, not a shortcut between them',async t=>{
  const walk=await route(t)
  const a=assertPin('courtPharmacy'),b=assertPin('courtPrescription')
  const {pharmacySeats}=await import('../../../src/stations/osaka/station/courtPharmacyLayout.ts')
  const {seatAt}=await import('../../../src/core/seating.ts')
  for(const s of pharmacySeats){
    assert.ok(w.seats.includes(s))
    assert.equal(seatAt(w,s.stand),s)
    assert.equal(w.zone(s.stand),b)
    walk(s.stand,'centralMidori')
  }
  for(const p of walk(a,b.id)) assert.ok(p.x<47.07 && p.x>41.44 && p.z>40.71)
  for(const p of walk(point(41.97,37.25),'southTicketGate'))assert.ok(!atDestination(w,p,a)&&!atDestination(w,p,b))
  for(const p of [a,b]){
    walk(w.start,p.id)
    walk(p,'southCashLockers')
  }
})

test('The two stamp desks sit on opposite sides of the ticket line, beside their own gate',async t=>{
  const walk=await route(t)
  const a=assertPin('centralStationStamp')
  const b=assertPin('southStationStamp',true)
  assert.ok(a.x > -17 && a.x < -12 && a.z>-3 && a.z<2)
  assert.ok(b.x>68 && b.x<74 && b.z<46 && b.z>40)
  for(const [from,to] of [['centralMidori','centralStationStamp'],['centralStationStamp','southStationStamp'],
    ['southStationStamp','track2'],['southStationStamp','centralStationStamp']]) walk(from,to)
  assert.ok(!atDestination(w,point(a.x-4,a.z),a))
  assert.ok(!atDestination(w,point(b.x,48),b))
})

test('The public ATM room and L locker aisle face the passage, not Crosta or the paid Midosuji hall',async t=>{
  const walk=await route(t)
  for (const id of ["centralPikuraku","centralAtmCommon","centralAtmTickets","centralMachineW4","centralAtmSmbc","centralAtmMizuho","centralAtmResona","centralAtmMufg","centralLockerL1","centralLockerL2","centralLockerLCash"]) {
    const p=assertPin(id)
    walk('centralMidori',id)
    const out=walk(id,'centralCrosta')
    assert.ok(!out.some(q=>w.paid(q)))
    if (p.x>48) {
      assert.ok(!atDestination(w,point(48,p.z),p))
      assert.ok(out.some(q=>q.x<50 && q.z<-37))
    }
  }
  for (const id of ['centralAtmSmbc','centralAtmMizuho','centralAtmResona','centralAtmMufg']) {
    const p=pin(id)
    assert.ok(p.x>50 && p.x<52.5)
    assert.ok(!ground(50.08,p.z) || Math.abs(p.z+36)<1.1)
    assert.ok(walk(id,'centralMidori').some(q=>q.x>49.7&&q.x<50.3&&Math.abs(q.z+36)<1.1))
  }
  for (const id of ['centralLockerL2','centralLockerLCash'])
    assert.ok(walk('centralMidori',id).some(q=>q.z < -26.6 && q.x>50.45))
})

test('Around the central ticket hall each walk-in space keeps its name and the back passage stays outside',async t=>{
  const walk=await route(t)
  const ids=['centralWomenRestroom','centralAccessibleRestroom','centralMenRestroom','centralAdultChanging','centralOstomy']
  for(const id of ids) {
    const p=assertPin(id)
    assert.ok(p.x<45.7&&p.x>=39.8)
    assert.ok(!atDestination(w,point(46.75,p.z),p))
    for(const from of ['centralAtmSmbc','centralMidori','centralCrosta']) {
      assert.ok(walk(from,id).some(q=>q.x>46.01))
      assert.ok(walk(id,from).some(q=>q.x>46.01))
    }
  }
  for(const [x,z,id] of [[40.97,-21.4,'centralMidori'],[16.1,-28,'travelServiceCenter'],
    [15.91,-39.4,'tisOsaka'],[11.7,-40,'tisOsaka'],[32.42,-38.34,'centralCrosta']]) {
    assert.equal(w.zone(point(x,z)).id,id)
    assert.ok(atDestination(w,point(x,z),pin(id)))
  }
  for(const id of ['centralMidori','centralCrosta','travelServiceCenter','tisOsaka']) {
    for(const q of w.places.filter(p=>p!==pin(id)))assert.ok(!atDestination(w,q,pin(id)),id+' includes '+q.id)
  }
})

test('Lost luggage: take both short flights, stay outside the gates and enter from the north', async t=>{
  const p=assertPin('osakaLostProperty')
  assert.ok(p.x < -38 && p.z < -60)
  const walk=await route(t)
  const here = point(-21.32,-68.1)
  const centre = point(-31.23,-68.1,-0.72)
  for (const path of [walk(here,p.id),walk('centralStationStamp',p.id),walk(p.id,'centralStationStamp')]) {
    assert.ok(path.some(q=>q.y < -0.63),JSON.stringify(path.slice(-26)))
    for (let i=1;i<path.length;++i) {
      assert.ok(Math.abs(path[i].y-path[i-1].y)<0.31)
      assert.equal(w.floorLabel(path[i]),'1F')
    }
    assert.ok(path.some(q=>Math.abs(q.z+66.16)<0.31 && Math.abs(q.x+44.17)<1.33))
  }
  for(const dest of [p.id,'centralCrosta'])walk(centre,dest)
  assert.ok(!atDestination(w,point(-44.17,-66.95),p))
  assert.ok(!atDestination(w,point(-44.17,-61),p))
  for (const z of [-65.8,-70.24]) assert.ok(!ground(-32,z))
  assert.ok(!ground(-43.7,-60.83))
  assert.ok(w.walkY(-31.23,-6,-70,0.3)===-6,'separate basement remains usable')
})

test('Gate windows, collection and ticket machine positions are independently searchable from the public side',async t=>{
  const walk=await route(t)
  const ids=["centralNorthInfo","centralSouthInfo","centralNorthPickup1","centralSouthPickup1","centralNorthPickup2","centralSouthPickup2","westOffice","sakuraOffice","midoNorthDesk","midoSouthDesk","bridgeInfo","southCashLockers","midoNorthTicket1","midoNorthTicket2","midoNorthTicket3","midoNorthTicket4","midoNorthTicket5","midoSouthTicket1","midoSouthTicket2","midoSouthTicket3","midoSouthTicket4","midoSouthTicket5","westTicket1","westTicket2","westTicket3","westTicket4","westTicket5","sakuraTicket1","sakuraTicket2","sakuraTicket3","sakuraTicket4","sakuraTicket5","bridgeTicket1","bridgeTicket2","bridgeTicket3","bridgeTicket4","bridgeTicket5"]
  const machines=[]
  for(const id of ids) {
    const p=assertPin(id,false,id.startsWith('bridge')?12:0)
    for(const a of machines) assert.ok(!atDestination(w,a,p) && !atDestination(w,p,a),[a.id,p.id])
    machines.push(p)
    assert.ok(!p.jp.includes('プラス'))
    walk(w.start,id)
    walk(id,'track1')
  }
  assert.ok(pin('centralNorthPickup1').z < pin('centralNorthPickup2').z)
  assert.ok(pin('centralSouthPickup1').z > pin('centralSouthPickup2').z)
  assert.ok(pin('sakuraTicket1').x < -102)
  assert.ok(pin('westTicket1').x < -201)
  assert.ok(pin('westTicket1').z > -5)
  assert.ok(pin('bridgeTicket1').z < 2.46)
})

test('The Central and West paid halls expose their own fare services, lockers and equipment without regating',async t=>{
  const walk=await route(t)
  const targets=["centralPaidAedWest","centralPaidBrochures","centralPaidCuricoNE_1","centralPaidCuricoNE_2","centralPaidCuricoNE_3","centralPaidCuricoNE_bin","centralPaidCuricoSW_1","centralPaidCuricoSW_2","centralPaidCuricoSW_bin","lockerR1","lockerR2","centralNorthFare1","centralNorthFare2","centralSouthFare1","centralSouthFare2","westPaidAed","westPaidStaffOffice","westPaidFare1","westPaidFare2","westPaidFare3","westPaidFare4","westPaidCuricoN_1","westPaidCuricoN_2","westPaidCuricoN_3","westPaidCuricoN_bin","westPaidCuricoSE_1","westPaidCuricoSE_2","westPaidCuricoSE_bin"]
  for (const id of targets) {
    assertPin(id,true)
    assert.ok(walk('track5',id).every(w.paid))
    assert.ok(walk(id,'track11').every(w.paid))
  }
  assert.ok(pin('lockerR1').z < -36 && pin('lockerR2').z < -36)
  assert.ok(pin('centralNorthFare1').x<-17 && pin('centralNorthFare1').z<0)
  assert.ok(pin('centralSouthFare1').x<-17 && pin('centralSouthFare1').z>0)
  const {facilityBanks}=await import('../../../src/stations/osaka/station/concourseFacilityLayout.ts')
  assert.equal(facilityBanks.some(f=>f.y===0&&f.kind==='restroom'),false,'restrooms in the mezzanines are not ground-level portals')
})

test('The temporary shop and A-1 / 551 island are separate destinations west of Central Court',async t=>{
  const walk=await route(t)
  const ids=["centralAlamode","centralAlamodePhoto","centralAlamodeDraw","centralA1","centralCourtHorai","centralIslandDrink"]
  for(const id of ids) {
    const p=assertPin(id)
    assert.ok(p.x<3 && p.x> -9,id)
    assert.ok(walk(w.start,id).every(q=>!w.paid(q)))
    assert.ok(walk(id,'centralCrosta').every(q=>!w.paid(q)))
  }
  for(const z of [-25.8,-27.1,-29]) assert.ok(!ground(-0.6,z))
  for(const z of [20.8,24,27.6]) assert.ok(!ground(-2.3,z))
  for (let z=-39;z<35;z+=0.25) assert.ok(ground(2.6,z),'aisle behind the kiosks '+z)
  assert.equal(pin('centralCourtHorai').x< -5,true)
  assert.ok(!atDestination(w,point(0.31,27.4),pin('centralCourtHorai')))
  const steps=walk('centralStationStamp','centralCrosta')
  assert.ok(!steps.some(q=>atDestination(w,q,pin('centralAlamode'))))
})

test('Central Court: private counters, two cafes with real entrances, and access from the public hall', async t=>{
  const walk=await route(t)
  const ids=["entreMarche","entreeHeartin","entreeAtm1","entreeAtm2","entreeExchange","entreeCoffee","entreeMicrowave","entreeCashier","entreeAkafuku","entreeHenri","centralBento","deliCafeCentral","deliTerrace","deliSmoking","karafuneyaCentral","karafuneyaCapsule","karafuneyaDrinkBar","karafuneyaOrder","deliBakery"]
  for (const id of ids){
    const p=assertPin(id)
    walk(w.start,id)
    walk(id,'centralMidori')
    assert.ok(!atDestination(w,{...p,y:3},p))
  }
  for(const [a,b] of [['centralBento','deliCafeCentral'],['deliCafeCentral','karafuneyaCentral'],['entreMarche','centralBento']]){
    for (const path of [walk(a,b),walk(b,a)]) assert.ok(path.some(p=>p.z < 9 || p.z>34 || p.x>46))
  }
  const cafe=pin('deliCafeCentral')
  for (const [id,words] of [
    ['centralBento',['旅弁当大阪中央口店']],
    ['karafuneyaCentral',['からふね屋 CAFE','からふね屋 CAFE 大阪店','からふね屋CAFE']],
    ['karafuneyaDrinkBar',['ドリンクバー','Drink Bar']],
    ['centralAlamodeDraw',['わくわくくじ','抽签']],
    ['centralAlamode',['EKIMARU À LA MODE','エキマル ア・ラ・モード 中央改札前']],
    ['entreMarche',['アントレ マルシェ']],
  ]) for(const word of words) assert.equal(searchRank(pin(id),word.toLowerCase()),0,word)
  assert.ok(cafe.x>26 && cafe.x<38)
  const kara=walk('centralMidori','karafuneyaCentral')
  assert.ok(kara.some(p=>p.x>46 && p.z>15))
  assert.ok(!atDestination(w,point(46.77,17.4),pin('karafuneyaCentral')))
  assert.ok(!ground(46.34,19.02),'capsule kiosk at the side of the door')
  assert.ok(!atDestination(w,point(45.29,19.02),pin('karafuneyaCapsule')))
  const south=walk(point(32.3,37.7),'deliCafeCentral')
  assert.ok(south.some(p=>Math.abs(p.x-32.4)<1.38 && Math.abs(p.z-33.9)<0.4))
  assert.ok(!atDestination(w,point(28.36,10.65),pin('centralBento')))
  assert.ok(!ground(28.36,10.65))
})

test('Central Court tables: approach each individual chair along a real aisle, outside the tabletops',async t => {
  const walk=await route(t)
  const { deli, parfait }=await import('../../../src/stations/osaka/station/courtDiningLayout.ts')
  const {seatAt}=await import('../../../src/core/seating.ts')
  const windows=deli.seats.filter(a=>a.z<9)
  assert.equal(windows.length,10)
  assert.ok(windows.every(a=>a.x>30.3 && a.x<34.41))
  for(const a of windows)assert.ok(windows.some(b=>b.x===a.x&&Math.cos(b.yaw-a.yaw)<-0.95))
  for(const room of [deli, parfait]) {
    assert.equal(room.seats.length,room===deli?145:62)
    for(const seat of room.seats) {
      const a=seat.stand
      assert.equal(w.walkY(a.x,0,a.z,0.36),0,seat.id)
      assert.ok(!w.paid(a) && !w.paid(seat))
      assert.equal(seatAt(w,a),seat)
      walk(a,'centralMidori')
      walk(a,'centralCourtHorai')
      assert.equal(w.walkY(seat.x,0,seat.z,0.05),undefined,seat.id)
      assert.ok(w.seats.includes(seat))
      assert.ok([room.id,'deliTerrace'].includes(w.zone(a).id),seat.id+' at '+w.zone(a).id)
    }
  }
})
