import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {atDestination, mapLevels} from '../../../src/core/map.ts'
import {makeGuide} from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import {crostEntrances} from '../../../src/stations/osaka/districts/underground/crostLayout.ts'

const pin=id=>w.places.find(p=>p.id===id)
const pt=(x,z,y=0)=>({x,z,y})
const top=0.36
const strip=(a,b,n=50,r=.36)=>{
  const line=[]
  let y=a.y
  for(let i=0;i<=n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
    const floor=w.walkY(x,y,z,r)
    assert.ok(floor!==undefined,'blocked at '+[x,y,z])
    assert.ok(Math.abs(y-floor)<0.09,'height discontinuity at '+[x,y,z,floor])
    y=floor
    assert.equal(w.floorLabel({x,y,z}),'1F')
    assert.ok(!w.paid({x,y,z}))
    line.push(y)
  }
  assert.equal(y,b.y)
  return line
}

test('The steps flanking the CROST entrance and the taxi steps are on 1F, not underground flights',()=>{
  const west=pt(-13.22,43.8), east=pt(7.36,43.1), taxi=pt(41.4,59.308)
  for(const [a,b] of [[west,pt(west.x,54,top)],[east,pt(east.x,55,top)],[taxi,pt(30,taxi.z,top)]]){
    const up=strip(a,b,112)
    assert.ok(up.every((v,i)=>!i||v>=up[i-1]))
    assert.ok(up.filter(v=>v>0&&v<top).length>8)
    strip(b,a,112)
  }
  // The bell and four benches now occupy the middle of the old straight
  // trace. Connect the same two ends by the aisle in front of the seats.
  const bell = pin('tabidachi')
  assert.equal(w.walkY(bell.x,top,54.41),undefined)
  strip(pt(-25,54.41),pt(-9.2,54.41,top),110)
  strip(pt(-9.2,54.41,top),pt(-9.2,bell.z,top))
  strip(pt(-9.2,bell.z,top),pt(3,bell.z,top),88)
  strip(pt(3,bell.z,top),pt(3,54.41,top))
  strip(pt(3,54.41,top),pt(7,54.41,top))
  strip(pt(4.128,57.893,top),pt(32.3,57.893,top),161)
  strip(pt(14,57.978,top),pt(14,61.977),64)
  strip(pt(-6,56.28,top),pt(-6,61.84),56)
  for(const x of [-6,0,11,17])
    for(let z=60.73;z<62;z+=0.14)assert.equal(w.walkY(x,0,z),0,'south hall threshold '+[x,z])
  for(const r of crostEntrances) {
    for(const f of r.flights) {
      assert.equal(f.to.y,0)
      for(const dx of f.moving?[-f.w/2,f.w/2]:[0]) {
        assert.equal(w.walkY(f.to.x+dx,0,f.to.z-0.61),0)
        assert.equal(w.walkY(f.from.x+dx,-6,f.from.z+0.56),-6)
      }
    }
  }
})

test('The slope to the south building sills meets both diagonals of the rendered paving',async t=>{
  const previous=globalThis.document
  const ctx=new Proxy({},{get:()=>()=>ctx})
  t.after(()=>{ if(previous)globalThis.document=previous;else delete globalThis.document })
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const {Raycaster,Scene,Vector3}=await import('three')
  const {southCourtArt}=await import('../../../src/stations/osaka/station/southCourtArt.ts')
  const {courtLip:q}=await import('../../../src/stations/osaka/station/southCourtLayout.ts')
  const scene=new Scene()
  const visit=southCourtArt(scene)
  visit(pt(22.545,59.348,0.18))
  scene.updateMatrixWorld(true)
  for(const [a,b] of [[q.tie0,q.tie1],[q.taper,q.west]]) {
    for(const i of [0.25,0.5,0.75])for(const j of [0.25,0.5,0.75]){
      const x=a+i*(b-a),z=q.crest+j*(q.flat-q.crest)
      const y=w.walkY(x,0,z,.36)
      assert.ok(y!==undefined)
      const ray=new Raycaster(new Vector3(x,0.9,z),new Vector3(0,-1,0),0,1)
      const hit=ray.intersectObject(scene,true)[0]
      assert.ok(hit && Math.abs(hit.point.y-y-0.019)<0.001,[x,z,y,hit?.point.y].join(','))
    }
  }
})

test('La Palette visitors can choose either opening but the 1F cross-aisle bypasses the shop',async t=>{
  const guide=await makeGuide(w,async file=>gunzipSync(readFileSync('public/stations/osaka/'+file)))
  t.after(guide.dispose)
  const ids=['laPalette','laPaletteCashier','laPaletteChargeSpot','laPaletteWifiBox']
  for (const id of ids) {
    const p=pin(id)
    assert.ok(p?.arrival && w.zone(p)===p && w.walkY(p.x,p.y,p.z,0.36)===0,id)
    for (const q of [pin('centralCourt'),pin('courtFoxyLash'),pin('courtPharmacy'),...ids.filter(z=>z!==id).map(pin)]) {
      const path=guide(p)(q)
      assert.ok(path.length && atDestination(w,path.at(-1),p),q.id+' to '+id)
      assert.ok(path.every(a=>!w.paid(a)))
      assert.ok(guide(q)(p).length)
    }
  }
  for (const p of guide(pin('courtPrescription'))(pin('centralCourtHorai'))) {
    assert.ok(ids.every(id=>!atDestination(w,p,pin(id))))
  }
})

test('The south stores open only to the public edge of their own level and stop short of staff areas',async t=>{
  const guide=await makeGuide(w,async file=>gunzipSync(readFileSync('public/stations/osaka/'+file)))
  t.after(guide.dispose)
  const levels=mapLevels(w)
  for(const [x,z] of [[25.27,59.7],[40.3,59.4],[13.01,58.414]]) {
    const y=w.walkY(x,0,z)
    assert.equal(w.zone(pt(x,z,y)).id,'centralCourtSouth')
  }
  for (const a of [pt(-8.59,41.76),pt(27.884,56.516)]) {
    assert.equal(w.walkY(a.x,0,a.z,0.3)===undefined||guide(pin('centralConcourse'))({...a,y:w.walkY(a.x,0,a.z)}).length>0,true)
  }
  const ids=['courtIndex','courtFoxyLash','courtOpaque']
  const points=ids.map(pin)
  for(const [i,p] of points.entries()){
    assert.ok(p?.arrival,ids[i])
    assert.equal(p.y,i===2?0:top)
    assert.ok(levels.byLevel.get(0).includes(p))
    assert.equal(w.walkY(p.x,p.y,p.z,.36),p.y)
    assert.equal(w.zone(p),p)
    assert.equal(w.paid(p),false)
    for(const q of points)assert.equal(atDestination(w,q,p),q===p)
    for(const q of [pin('centralConcourse'),pin('centralTaxiSteps'),pin('centralCourt'),pin('courtPharmacy'),...points.filter(q=>p!==q)]){
      for(const [origin,end] of [[p,q],[q,p]]){
        const route=guide(end)(origin)
        assert.ok(route.length && atDestination(w,route.at(-1),end),origin.id+' to '+end.id)
        assert.ok(route.every(v=>!w.paid(v)&&w.floorLabel(v)==='1F'))
      }
    }
  }
  strip(pt(8.55,54.937,top),pt(12.051,54.937,top))
  strip(pt(14.09,58.193,w.walkY(14.09,0,58.193)),pt(14.09,55.718,top))
  strip(pt(25.233,59.387,top),pt(25.233,55.784,top))
  strip(pt(40.717,59.005),pt(40.717,54.739))
  strip(pt(49.58,54.294),pt(44.843,54.294))
  for(const x of [10.52,16.2,20.61,23.14,27.98,32.27,37.129]) assert.equal(w.walkY(x,0,49.122),undefined)
  for(const x of [10.02,22.086,28.957,38.426,41.372]) assert.equal(w.walkY(x,0,51.202),undefined)
  for(let z=49.25;z<=53.16;z+=.17)assert.equal(w.walkY(25.24,top,z),undefined,'non-public treatment rooms')
  const outside=[pt(9.04,55.03,top),pt(25.363,57.757,top),pt(47.458,54.462)]
  for(const [i,q] of outside.entries()){
    assert.equal(w.walkY(q.x,q.y,q.z,.3),q.y)
    assert.ok(!atDestination(w,q,points[i]))
    assert.ok(!atDestination(w,{...points[i],y:6},points[i]))
  }
  for(const x of [16.99,22.27,26.881,32.861,39.07,46.32])assert.equal(w.walkY(x,0,57.101,0.242),undefined)
})

test('The labelled 1F stair landings are reachable both ways without descending through the adjacent well',async t=>{
  const guide=await makeGuide(w,async file=>gunzipSync(readFileSync('public/stations/osaka/'+file)))
  t.after(guide.dispose)
  for(const id of ['centralStairsWest','centralStairsEast','centralTaxiSteps']) {
    const a=pin(id)
    assert.ok(a && w.walkY(a.x,a.y,a.z,.36)===a.y,id)
    assert.equal(w.zone(a),a)
    for(const b of [pin('centralConcourse'),pin('southCashLockers'),pin('centralCourt')]){
      for(const [origin,end] of [[a,b],[b,a]]) {
        const path=guide(end)(origin)
        assert.ok(path.length && atDestination(w,path.at(-1),end),origin.id+' to '+end.id)
        assert.ok(path.every(q=>!w.paid(q)&&w.floorLabel(q)==='1F'))
      }
    }
  }
})
