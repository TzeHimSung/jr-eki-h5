import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Scene, Vector3 } from 'three'
import { rampPoint } from '../../../src/core/world.ts'
import { southReturn, southWindowStaff, southWindows, southMetro } from '../../../src/stations/osaka/station/southPassageLayout.ts'
import { crostQb, crostShirts } from '../../../src/stations/osaka/districts/underground/crostLayout.ts'

test('South passage: occupied windows, two open stairwells, a solid turn and customer-side doors on B1', async t => {
  const previous = globalThis.document
  const ctx = new Proxy({}, {get:(o,k) => o[k] ?? (()=>ctx)})
  globalThis.document = {createElement:()=>({getContext:()=>ctx})}
  t.after(()=>{ if(previous) globalThis.document=previous; else delete globalThis.document })
  const { southPassageArt } = await import('../../../src/stations/osaka/station/southPassageArt.ts')
  const { crostArt } = await import('../../../src/stations/osaka/districts/underground/crostArt.ts')
  const scene = new Scene()
  const { upper, lower, landing } = southReturn
  southPassageArt(scene)(upper.from)
  crostArt(scene)(lower.from)
  scene.updateMatrixWorld(true)
  const ray = (x,y,z,dx,dy,dz,len) =>
    new Raycaster(new Vector3(x,y,z), new Vector3(dx,dy,dz), 0, len).intersectObject(scene)
  for (const s of southWindows) {
    const front = s.z+s.d/2
    assert.ok(ray(s.x,0.62,front+1,0,0,-1,1.48).length, 'missing counter '+s.id)
    assert.ok(ray(s.x,2.85,front+1,0,0,-1,1.35).some(hit => hit.object.material.map), 'missing fascia '+s.id)
  }
  for (const p of southWindowStaff) {
    for(const y of [0.38, 1.05, 1.59]) assert.equal(ray(p.x,y,p.z-0.22,0,0,1,0.44).length,0,'staff '+p.x)
  }
  for (const r of [upper,lower,southMetro]) {
    for (let n=0;n<=20;n++) for (const offset of [-0.52,0.52]) {
      const pos = rampPoint(r,r.length*n/20,offset)
      assert.ok(!ray(pos.x,pos.y+0.29,pos.z,0,1,0,1.86).length,'overhang '+JSON.stringify(pos))
    }
  }
  for(let x=landing.x0+0.38;x<landing.x1-0.38;x+=0.4) {
    const z=landing.z1-0.92
    const face = ray(x,landing.y+0.17,z,0,-1,0,0.25)[0]
    assert.ok(face && Math.abs(face.point.y-landing.y)<0.035,'turning slab')
    assert.ok(!ray(x,landing.y+0.17,z,0,1,0,2).length,'blocked turn')
  }
  const q = crostQb.room.site, s = crostShirts.room.site
  for(const h of [2.975,3.17,3.238,3.415])
    assert.ok(ray(s.x,-6+h,s.z+2,0,0,-1,2.2)[0]?.object.material.map, 'shirt shop sign behind lintel at '+h)
  for(const dy of [0.45,1.3,1.97]) {
    assert.equal(ray(q.x-1,-6+dy,q.z,1,0,0,2.45).length,0,'QB must face west')
    assert.equal(ray(s.x,-6+dy,s.z+1,0,0,-1,2.35).length,0,'shirt shop must face south')
    assert.ok(ray(s.x,-6+dy,s.z-1,0,0,-1,2.5).length, 'no shortcut into QB')
  }
})
