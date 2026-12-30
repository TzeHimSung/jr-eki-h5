import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {makeGuide} from '../../../src/core/route.ts'
import {atDestination,searchRank} from '../../../src/core/map.ts'
import {seatAt} from '../../../src/core/seating.ts'
import {contains,rampPoint} from '../../../src/core/world.ts'
import {Scene,Raycaster,Vector3} from 'three'
import * as w from '../../../src/stations/osaka/world.ts'

const p = (x,z,y=0)=>({x,y,z})
const pin = id=>w.places.find(s=>s.id===id)
const open = (q,r=0.34)=>w.walkY(q.x,q.y,q.z,r)===q.y
const west = ['midoHeartNorth','midoHeartNorthTill','midoHeartNorthCopy','midoHeartNorthExchange','midoHeartNorthAtm']
const east = ['jrNorthCoffee','jrNorthCoffeeOrder','jrNorthCoffeePickup','jrNorthCoffeeWindow','jrNorthCoffeeTable']

test('The north retail recess is public. The opposite bench and both approaches to 11 remain paid',()=>{
  assert.equal(w.paid(p(57,-55)),false)
  for (let x=40; x<108; x+=0.27) assert.ok(open(p(x,-65)), 'LUCUA aisle at '+x)
  for (let z=-61;z<-43;z+=0.152) assert.ok(open(p(49.5,z)), 'east passage at '+z)
  for(const key of [...east,...west,'jrNorthLottery']){
    const q=pin(key)
    assert.ok(q?.arrival,key)
    assert.equal(w.zone(q),q)
    assert.ok(!w.paid(q) && open(q),key)
    for(const name of [q.jp,q.name.en,q.name['zh-CN']]){
      const keyword=name.normalize('NFKC').toLowerCase()
      assert.equal(w.places.filter(a=>searchRank(a,keyword)===0).length,1,name)
    }
    assert.ok(!atDestination(w,{...q,y:3},q))
    for (const other of [...east,...west,'jrNorthLottery']) if(other!==key) assert.ok(!atDestination(w,pin(other),q),key)
  }
  const [,,,fx,atm]=west.map(pin)
  assert.ok(pin(west[2]).x<fx.x && fx.x<atm.x)
  assert.ok(pin('jrNorthLottery').x<53)
  for(const id of ['midoPaidBenchNorth','jrLift11','midoPaidBenchWestN']) {
    const q=pin(id)
    assert.ok(open(q,0.29) && w.paid(q),id)
  }
  const bench=pin('midoPaidBenchNorth')
  assert.ok(seatAt(w,bench))
  const flights=w.ramps.filter(r=>r.from.y===3 && r.to.y===6 && r.platform===11 && r.from.x>50)
  assert.equal(flights.length,2)
  for(const r of flights) for(let i=0;i<=12;i++) {
    const q=rampPoint(r,i*r.length/12)
    for(const wall of w.fixtures) {
      if(wall.y===0 && contains(wall,q.x,q.z,0.33))
        assert.ok((wall.height??2.4)<=q.y-0.38,'north boundary through stair 45: '+JSON.stringify(wall))
    }
  }
  assert.ok(!atDestination(w,bench,pin('jrNorthCoffee')))
  for(let z=-59.7;z<-50.2;z+=0.092) assert.ok(!open(p(53.129,z),0.136),'false door '+z)
})

test('Enter and leave from the corridor, not through side glazing, the cafe back wall or JR paid space',async t=>{
  const guide = await makeGuide(w,async url=>gunzipSync(readFileSync('public/stations/osaka/'+url)))
  t.after(guide.dispose)
  const check=(a,b)=>{
    const route=guide(b)(a)
    assert.ok(route.length>1 && atDestination(w,route.at(-1),b),a.id+' -> '+b.id)
    assert.equal(route.slice(1).filter((s,i)=>w.paid(s)!==w.paid(route[i])).length,Number(w.paid(a)!==w.paid(b)))
    return route
  }
  for(const key of [...east,...west]) {
    const q=pin(key)
    assert.ok(q,key)
    for(const other of ['midoPaidBenchNorth','jrLift11','midoNorthExit','jrNorthLottery','bookStudio','centralEastPassage','track11']) {
      const r=pin(other)
      for(const path of [check(q,r),check(r,q)]) {
        const entry=path.find(p=>Math.abs(p.z+60)<0.31 && p.x>53 && p.x<78 && p.y===0)
        assert.ok(entry,key+' via north entrance to '+other)
        assert.equal(entry.x<63,west.includes(key))
      }
    }
  }
  const chairs=w.seats.filter(s=>s.id.startsWith('jrNorthCoffee:'))
  const northExit=pin('midoNorthExit')
  assert.equal(chairs.length,61)
  for(const s of chairs) {
    assert.ok(!w.paid(s)&&!open(s,0.08),s.id)
    assert.equal(seatAt(w,s.stand),s,s.id)
    const stand={...s.stand,id:s.id}
    const end=check(northExit,stand).at(-1)
    assert.equal(seatAt(w,end),s,'projected arrival at '+s.id)
    check(stand,northExit)
  }
  for(const id of ['jrNorthCoffeeWindow','jrNorthCoffeeTable']) assert.ok(seatAt(w,pin(id)),id)
})

test('Both doors line up with the north aisle, the west return is sealed and service stops face their equipment', async t=>{
  const previous=globalThis.document
  const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>ctx)})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>{if(previous) globalThis.document=previous; else delete globalThis.document})
  const {jrNorthShopsArt}=await import('../../../src/stations/osaka/station/jrNorthShopsArt.ts')
  const scene=new Scene()
  const update=jrNorthShopsArt(scene)
  const ray=(x,y,z,dx,dy,dz,distance)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz),0,distance).intersectObject(scene)
  for (const key of ['midoHeartNorth','jrNorthCoffee']){
    const {x}=pin(key)
    for(const dz of [0.54,-0.45]){
      update({x,y:0,z:-60+dz},0)
      scene.updateMatrixWorld()
      for (const u of [-0.53,0,0.53]) for(const y of [0.44,1.077,1.69])
        assert.ok(!ray(x+u,y,-60.52,0,0,1,2.11).length,key+' at '+[u,y])
    }
    update({x,y:6,z:-60},2)
    scene.updateMatrixWorld()
    assert.ok(ray(x+0.32,1.551,-61,0,0,1,1.65)[0]?.object.material.transparent,key)
  }
  for (const key of west.slice(2)) {
    const a=pin(key)
    assert.ok(ray(a.x,0.62,a.z,0,0,-1,1.54).length,key)
  }
  assert.ok(ray(52,1.46,-58.49,1,0,0,1.6).length)
  for (const s of w.seats.filter(a=>a.id.startsWith('jrNorthCoffee:'))){
    const hit=ray(s.x,1.058,s.z,0,-1,0,0.899)[0]
    assert.ok(hit && Math.abs(hit.point.y-s.height)<0.015,s.id)
  }
})
