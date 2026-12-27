import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { searchRank } from '../../../src/core/map.ts'
import { contains, footprint, inArrival } from '../../../src/core/world.ts'
import {
  paletteBounds, paletteOutline, palettePlan, paletteStaff, paletteViews,
} from '../../../src/stations/osaka/station/laPaletteLayout.ts'

const x0=10, x1=38.496, z0=40.66, z1=48.986
const open=(x,z,r=0.36)=>!palettePlan.fixtures.some(f=>contains(f,x,z,r))
const stops=(x,z,y=0)=>palettePlan.pins.filter(p=>inArrival({x,z,y},p.arrival)).map(p=>p.id)

test('Central Court 28: both north openings connect around the display, not into the stairs or rear shops',()=>{
  assert.deepEqual(paletteBounds,{x0,x1,z0,z1,y:0})
  assert.equal(palettePlan.areas.length+palettePlan.ramps.length,0)
  for (const f of palettePlan.fixtures) {
    assert.equal(f.y,0)
    assert.ok(f.x0>=x0 && f.x1<=x1 && f.z0>=z0 && f.z1<=z1 && f.height>0 && f.height<=4.17)
  }
  const aisle=(...points)=>{
    for (let i=1;i<points.length;i++) {
      const [x,z]=points[i-1], [u,v]=points[i]
      const n=Math.ceil(Math.hypot(u-x,v-z)/0.05)
      for (let k=0;k<=n;k++) {
        const a=x+(u-x)*k/n, b=z+(v-z)*k/n
        assert.ok(open(a,b,0.675),'aisle under 1.35 m at '+[a,b])
      }
    }
  }
  aisle([18.55,40],[18.55,41.52],[18.07,42.84],[18.07,44.54],
    [22.95,44.54],[22.95,42.56],[25.62,42.56],[25.62,40])
  aisle([20.99,40],[20.99,41.52],[21.47,42.84],[21.47,44.54])
  aisle([11.52,42.29],[16.84,42.29],[16.84,46.3],[11.52,46.3],[11.52,42.29])
  aisle([14.17,42.29],[14.17,46.3],[18.68,46.3],[18.68,47.41],[36.98,47.41],
    [36.98,42.84],[31.36,42.84],[31.36,44.45],[28.25,44.45],[28.25,47.41])
  for (const x of [22.95,25.62,32.17,34.76]) aisle([x,42.84],[x,47.41])
  for (let x=x0+0.02;x<x1;x+=0.05) assert.ok(!open(x,z1-0.1,0.01))
  for (let z=z0+0.01;z<z1;z+=0.05) {
    assert.ok(!open(x0+0.1,z,0.01))
    if (z>=42.1) assert.ok(!open(x1-0.1,z,0.01))
  }
  for (const x of [10.5,13,16.64,22.92,29.16,31,35]) assert.ok(!open(x,z0+0.1,0))
  assert.ok(!open(19.77,42.84,0))
  for (const [name,x,y,z] of paletteViews) {
    assert.equal(y,0,name)
    assert.ok(open(x,z),name)
  }
})

test('Shop, till and both rental machines have unique trilingual searches and customer-side stops',()=>{
  const aliases={
    laPalette:['La Palette','ラ・パレット','生活杂货'],
    laPaletteCashier:['La Palette checkout','ラ・パレット レジ','La Palette 收银台'],
    laPaletteWifiBox:['WiFiBOX','レンタルWiFi','移动 Wi-Fi'],
    laPaletteChargeSpot:['ChargeSPOT','チャージスポット','共享充电宝'],
  }
  assert.deepEqual(palettePlan.pins.map(p=>p.id).sort(),Object.keys(aliases).sort())
  for (const p of palettePlan.pins) {
    for (const term of [p.name.en,p.name['zh-CN'],p.jp,...aliases[p.id]]) {
      const q=term.normalize('NFKC').toLowerCase()
      assert.deepEqual(palettePlan.pins.filter(f=>searchRank(f,q)===0),[p],term)
    }
    assert.ok(open(p.x,p.z,0.675),p.id)
    assert.deepEqual(stops(p.x,p.z),[p.id])
    assert.deepEqual(stops(p.x,p.z,-6),[])
  }
  assert.deepEqual(stops(28.98,42.78),['laPaletteWifiBox'])
  assert.deepEqual(stops(29.89,42.78),['laPaletteChargeSpot'])
  assert.deepEqual(stops(16.24,46.3),['laPaletteCashier'])
  for (const [x,z] of [[19.77,42.84],[21.4,40.71],[25.62,40.71],[38,41.1],[29.38,41.93]])
    assert.deepEqual(stops(x,z),[])
  assert.ok(paletteStaff.length>0)
  for (const s of paletteStaff) {
    assert.equal(s.role,'retail')
    assert.ok(!open(s.x,s.z,0))
    assert.deepEqual(stops(s.x,s.z),[])
  }
})

test('The whole sales floor is reachable and there are no double or missed arrivals',()=>{
  assert.ok(paletteOutline?.length)
  const floor=footprint(0,paletteOutline)
  const free=new Set()
  for (let i=0;x0+i/10<x1;i++) for (let j=3;z0+j/10<z1;j++) {
    const x=x0+i/10, z=z0+j/10
    if (!contains(floor,x,z) || !open(x,z)) continue
    assert.equal(stops(x,z).length,1,'arrival at '+[x,z])
    free.add(i*100+j)
  }
  const queue=[15603]
  assert.ok(free.delete(queue[0]))
  for (const id of queue) for (const step of [1,-1,100,-100]) if (free.delete(id+step)) queue.push(id+step)
  assert.equal(free.size,0)
})

test('The open bays, round endcap, staffed desk and rental machines match their physical footprints',async t=>{
  const words=[]
  const ctx=new Proxy({fillText(s){words.push(s)}},{get:(obj,k)=>obj[k]??(()=>ctx)})
  const previous=globalThis.document
  t.after(()=>{ if (previous) globalThis.document=previous; else delete globalThis.document })
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const scene=new Scene()
  const {laPaletteArt}=await import('../../../src/stations/osaka/station/laPaletteArt.ts')
  const visit=laPaletteArt(scene)
  const ray=(x,y,z,dx,dy,dz,len)=>
    new Raycaster(new Vector3(x,y,z),new Vector3(dx,dy,dz),0,len).intersectObject(scene)
  for (const p of palettePlan.pins) {
    visit(p,10)
    scene.updateMatrixWorld(true)
    const floor=ray(p.x,0.4,p.z,0,-1,0,0.44)[0]
    assert.ok(floor && Math.abs(floor.point.y-0.026)<0.0005,p.id)
    assert.ok(ray(p.x,1.5,p.z,0,1,0,2.66).length,p.id)
  }
  const {min,max}=new Box3().setFromObject(scene)
  assert.ok(min.x>=x0 && min.y>=0 && min.z>=z0,min.toArray().join())
  assert.ok(max.x<=x1 && max.z<=z1 && Math.abs(max.y-4.17)<0.0005,max.toArray().join())
  // Check the transformed vertices, not world-aligned boxes around the
  // curved shelves. Allow 12 mm for trim and printed shelf tickets.
  const matrix=new Matrix4(), point=new Vector3()
  scene.traverse(mesh=>{
    if (!mesh.isInstancedMesh) return
    const vertices=mesh.geometry.attributes.position
    for (let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,matrix)
      matrix.premultiply(mesh.matrixWorld)
      for (let j=0;j<vertices.count;j++) {
        point.fromBufferAttribute(vertices,j).applyMatrix4(matrix)
        if (point.y>0.035 && point.y<2.14 && open(point.x,point.z,0.012))
          assert.fail('model intrudes into aisle at '+point.toArray())
      }
    }
  })
  for (const y of [0.32,1.12,1.67,2.12]) {
    for (const x of [18.38,20.96,24.55,26.66])
      assert.equal(ray(x,y,40.12,0,0,1,2.97).length,0,'entry blocked at '+[x,y])
    for (const x of [10.37,16.71,22.92,29.56,35.22]) assert.ok(ray(x,y,40.24,0,0,1,0.69).length)
    for (const x of [11.48,17.81,25.66,37.48]) assert.ok(ray(x,y,49.41,0,0,-1,0.81).length)
    for (const z of [42.104,43.8,48.892]) {
      assert.ok(ray(9.58,y,z,1,0,0,0.72).length)
      assert.ok(ray(39.1,y,z,-1,0,0,0.87).length)
    }
  }
  for (const x of [35.598,35.603,36.93,38.267,38.283])
    assert.ok(ray(x,1.72,40.48,0,0,1,1.85).length,'open splay at '+x)
  for (const x of [13.2,32.6])
    assert.ok(ray(x,2.03,40.32,0,0,1,0.7)[0]?.object.material.transparent)
  for (const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]) {
    const hit=ray(19.77+dx*1.37,0.218,42.84+dz*1.37,-dx,0,-dz,1.23)[0]
    assert.ok(hit && Math.abs(hit.distance-0.46)<0.036,'round display at '+[dx,dz])
  }
  for (const x of [29.056,29.944]) for (const y of [0.56,1.114])
    assert.ok(ray(x,y,43.03,0,0,-1,1.37).length,'rental terminal at '+[x,y])
  for (const staff of paletteStaff) {
    assert.ok(ray(staff.x,0.94,46.3,0,0,1,1).length)
    for (const h of [0.32,0.94,1.52]) {
      assert.equal(ray(staff.x-0.23,h,staff.z,1,0,0,0.46).length,0)
      assert.equal(ray(staff.x,h,staff.z-0.22,0,0,1,0.44).length,0)
    }
  }
  for (const word of ['La Palette','WiFiBOX','ChargeSPOT','レジ','マルシェ','文具'])
    assert.ok(words.some(s=>s.includes(word)),word)
})
