import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { searchRank } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { contains, footprint, inArrival } from '../../../src/core/world.ts'
import {
  pharmacyBounds, pharmacyOutline, pharmacyPlan, pharmacySeats, pharmacyStaff, pharmacyViews,
} from '../../../src/stations/osaka/station/courtPharmacyLayout.ts'

const { x0, x1, z0, z1 } = pharmacyBounds
const open = (x,z,pad=0.36) => !pharmacyPlan.fixtures.some(f=>contains(f,x,z,pad))
const stops = (x,z,y=0) => pharmacyPlan.pins.filter(p=>inArrival({x,y,z},p.arrival)).map(p=>p.id)

test('Central Court 27: the east shopfront and north prescription door connect around the oval island',()=>{
  assert.deepEqual(pharmacyBounds,{x0:41.37,x1:47.14,z0:40.66,z1:50.893,y:0})
  assert.equal(pharmacyPlan.areas.length,0)
  assert.equal(pharmacyPlan.ramps.length,0)
  for(const f of pharmacyPlan.fixtures) {
    assert.ok(f.x0>=x0 && f.z0>=z0 && f.x1<=x1 && f.z1<=z1)
    assert.ok(f.height>0 && f.height<=4.195)
  }
  // Walk the two entrances and both sides of the island with clearance
  // for a 1.52 m aisle, not just a point that fits between fixtures.
  const aisle = (...path)=>{
    for(let i=1;i<path.length;i++) {
      const [x,z]=path[i-1], [u,v]=path[i]
      const n=Math.ceil(Math.hypot(u-x,v-z)/0.05)
      for(let j=0;j<=n;j++) {
        const a=x+(u-x)*j/n, b=z+(v-z)*j/n
        assert.ok(open(a,b,0.76),'narrow aisle at '+[a,b])
      }
    }
  }
  aisle([43.385,39.6],[43.385,42.34],[44.46,42.34],[44.46,45.78],
    [42.84,45.78],[42.84,49.3],[45.68,49.3],[45.92,47.52],[48.37,47.52])
  aisle([44.46,45.78],[45.689,45.78],[45.92,47.52])
  for(let x=x0+0.02;x<x1;x+=0.053) assert.ok(!open(x,z1-0.1,0.01))
  for(let z=42.2;z<z1;z+=0.053) assert.ok(!open(x0+0.1,z,0.01))
  for(const [name,x,y,z] of pharmacyViews) {
    assert.equal(y,0,name)
    assert.ok(open(x,z),name)
  }
})

test('Drugstore and prescription searches resolve to distinct customer areas, not corridors or staff',()=>{
  const aliases = {
    courtPharmacy:['ココカラファイン薬局JR大阪駅店','Cocokara Fine','药妆店'],
    courtPrescription:['処方せん受付','prescriptions','处方药'],
  }
  assert.deepEqual(pharmacyPlan.pins.map(p=>p.id).sort(),Object.keys(aliases))
  for(const p of pharmacyPlan.pins) {
    assert.ok(open(p.x,p.z,0.6),p.id)
    for(const name of [p.jp,p.name['zh-CN'],p.name.en,...aliases[p.id]]) {
      const term=name.normalize('NFKC').toLowerCase()
      assert.deepEqual(pharmacyPlan.pins.filter(q=>searchRank(q,term)===0),[p],name)
    }
    assert.deepEqual(stops(p.x,p.z),[p.id])
    assert.deepEqual(stops(p.x,p.z,-6),[])
  }
  for(const [x,z] of [[43.385,40.73],[46.99,47.52],[44.32,47.52],[41.48,40.78],[42.76,43.53]])
    assert.deepEqual(stops(x,z),[])
  assert.deepEqual(stops(42.46,42.5),['courtPrescription'])
  assert.deepEqual(stops(42.81,48.64),['courtPharmacy'])
  assert.ok(pharmacyStaff.length>=1)
  for(const p of pharmacyStaff) {
    assert.ok(!open(p.x,p.z,0))
    assert.deepEqual(stops(p.x,p.z),[])
  }
  // Whole shop, not just the pins: no unreachable slivers or double arrivals.
  const free = new Set(), room=footprint(0,pharmacyOutline)
  for(let i=0;x0+i/10<x1-0.3;i++) for(let j=0;z0+j/10<z1;j++) {
    const x=x0+i/10, z=z0+j/10
    if(!contains(room,x,z) || !open(x,z) || z<z0+0.3) continue
    assert.equal(stops(x,z).length,1,'customer area at '+[x,z])
    free.add(i*1000+j)
  }
  const entrance=pharmacyPlan.pins.find(p=>p.id==='courtPharmacy')
  const queue=[Math.round((entrance.x-x0)*10)*1000+Math.round((entrance.z-z0)*10)]
  assert.ok(free.delete(queue[0]))
  for(const cell of queue) for(const step of [-1,1,-1000,1000]) if(free.delete(cell+step)) queue.push(cell+step)
  assert.equal(free.size,0)
})

test('Three chairs inside the north window are usable from the waiting aisle, never from outside',()=>{
  const world={seats:pharmacySeats,lifts:[],paid:()=>false,walkY:(x,y,z,pad)=>open(x,z,pad)?y:undefined}
  assert.equal(pharmacySeats.length,3)
  for(const seat of pharmacySeats) {
    assert.ok(seat.x>44.22 && seat.z<41.7 && seat.yaw===0)
    assert.ok(!open(seat.x,seat.z,0))
    assert.ok(open(seat.stand.x,seat.stand.z,0.36))
    assert.deepEqual(stops(seat.stand.x,seat.stand.z),['courtPrescription'])
    assert.equal(seatAt(world,seat.stand),seat)
    assert.equal(seatAt(world,{...seat.stand,z:z0-0.4}),undefined)
  }
})

test('The rendered north door slides behind the fixed window; east stays open and the counter stays solid',async t=>{
  const words=[]
  const ctx=new Proxy({fillText(s){words.push(s)}},{get:(o,k)=>o[k]??(()=>ctx)})
  const previous=globalThis.document
  t.after(()=>{ if(previous) globalThis.document=previous; else delete globalThis.document })
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const {courtPharmacyArt}=await import('../../../src/stations/osaka/station/courtPharmacyArt.ts')
  const scene=new Scene()
  const update=courtPharmacyArt(scene)
  const visit=(x,z,y=0)=>{
    update({x,y,z},7)
    scene.updateMatrixWorld(true)
    const { min,max }=new Box3().setFromObject(scene)
    assert.ok(min.x>=x0 && min.y>=0 && min.z>=z0,min.toArray().join())
    assert.ok(max.x<=x1 && Math.abs(max.y-4.17)<0.001 && max.z<=z1,max.toArray().join())
  }
  const ray=(x,y,z,dx,dy,dz,len)=>
    new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz),0,len).intersectObject(scene)
  visit(49.5,47.52)
  const leaves=[]
  scene.traverse(o=>{if(o.userData.slideOpenX!==undefined) leaves.push(o)})
  assert.equal(leaves.length,1)
  assert.ok(ray(43.385,1.47,40.24,0,0,1,1)[0].object.material.transparent)
  for(const x of [42.29,46.599]) for(const y of [0.75,1.014,1.68]) {
    const face=ray(x,y,40.24,0,0,1,0.7)[0]?.object.material
    assert.ok(face?.isMeshBasicMaterial && face.map,'vertical lightbox obscured at '+[x,y])
  }
  // The stone plinth is outside, not on the angled inner wall.
  const inside=h=>ray(42.67,h,41.54,-1,0,0,1.2)[0]?.object.material.id
  assert.ok(inside(0.67)!==undefined)
  assert.equal(inside(0.67),inside(1.52))
  // Check joints at the splay, jambs and end of the north window.
  for(const x of [42.03,42.543,46.34]) assert.ok(ray(x,1.68,40.49,0,0,1,0.42).length,'north joint at '+x)
  for(const z of [40.872,45.284,49.756]) assert.ok(ray(47.37,1.68,z,-1,0,0,0.46).length,'east joint at '+z)
  assert.ok(ray(41.124,1.68,42.127,1,0,0,0.48).length)
  for(const z of [40.152,41.38]) {
    visit(43.385,z)
    for(const dx of [-0.62,0,0.62]) assert.equal(ray(43.385+dx,1.47,40.24,0,0,1,1).length,0)
    assert.ok(ray(45.306,1.47,40.24,0,0,1,1).filter(m=>m.object.material.transparent).length>=2)
  }
  visit(43.385,40.41,6)
  assert.equal(leaves[0].position.x,leaves[0].userData.slideClosedX)
  visit(45.92,47.52)
  for(const h of [0.34,1.064,1.677,2.11]) {
    for(const offset of [-0.814,0,0.814])
      assert.equal(ray(47.84,h,47.52+offset,-1,0,0,2.58).length,0)
    assert.equal(ray(44.46,h,42.16,0,0,1,3.65).length,0)
    assert.ok(ray(41.08,h,47.52,1,0,0,0.61).length)
    assert.ok(ray(44.32,h,51.21,0,0,-1,0.63).length)
  }
  for(const p of pharmacyPlan.pins) {
    assert.ok(Math.abs(ray(p.x,0.35,p.z,0,-1,0,0.4)[0].point.y-0.026)<0.0005)
    assert.ok(ray(p.x,1.47,p.z,0,1,0,2.74).length)
  }
  for(const [dx,dz,radius] of [[0,1,0.931],[0,-1,0.931],[1,0,0.649],[-1,0,0.649]]) {
    const hits=ray(44.32+dx*1.42,0.463,47.52+dz*1.42,-dx,0,-dz,1.42)
    assert.ok(hits.length && Math.abs(1.42-hits[0].distance-radius)<0.052,'oval plinth at '+[dx,dz])
  }
  for(const [x,z,dx,dz] of [[42.84,47.52,-1,0],[44.58,49.3,0,1],[45.768,49.299,1,0],[45.402,42.46,0,1]])
    assert.ok(ray(x,1.214,z,dx,0,dz,1.22).length,'stock at '+[x,z])
  for(const s of pharmacySeats) assert.ok(Math.abs(ray(s.x,1.1,s.z,0,-1,0,0.9)[0].point.y-s.height)<0.003)
  for(const p of pharmacyStaff) {
    assert.ok(ray(p.x,0.916,42.39,0,0,1,1.11).length)
    for(const h of [0.31,0.96,1.56]) {
      assert.equal(ray(p.x-0.222,h,p.z,1,0,0,0.444).length,0)
      assert.equal(ray(p.x,h,p.z-0.213,0,0,1,0.426).length,0)
    }
  }
  for(const word of ['ココカラファイン薬局','処方せん受付','Prescriptions','お会計','Cashier','衛生用品','日用品','マスク'])
    assert.ok(words.some(s=>s.includes(word)),word)
})
