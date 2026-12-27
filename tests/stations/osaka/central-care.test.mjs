import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3 } from 'three'
import { floorplan } from '../../../src/kit/floorplan.ts'
import { inArrival, contains, localPoint } from '../../../src/core/world.ts'
import { searchRank } from '../../../src/core/map.ts'
import {
  centralCarePlan as plan, centralCareViews, centralAccessible, careSuite,
} from '../../../src/stations/osaka/station/centralCareLayout.ts'

const at = (x,z,y=0) => ({x,y,z})
const free = (p, pad = 0.38, fixtures = plan.fixtures) =>
  !fixtures.some((r) => p.y === r.y && contains(r,p.x,p.z,pad))
const pin = (id) => plan.pins.find((p) => p.id === id)
const aisles = {
  centralWomenRestroom: [[47,-38.2],[44.98,-38.2],[44.98,-40.16],[42.66,-40.16]],
  centralAccessibleRestroom: [[47,-35.79],[43.52,-35.79],[43.52,-34.64]],
  centralMenRestroom: [[47,-31.05],[44.98,-31.05],[44.98,-28.94],[42.66,-28.94]],
}

test('East side of the ticket hall: distinct trilingual rooms entered only from the public passage', () => {
  assert.equal(plan.areas.length,0)
  assert.deepEqual(plan.pins.map((p) => p.id).sort(),
    [...Object.keys(aisles),'centralAdultChanging','centralOstomy'].sort())
  for (const p of plan.pins) {
    assert.ok(free(p),p.id)
    for (const label of [p.jp,p.name.en,p.name['zh-CN']]) {
      const term = label.normalize('NFKC').toLowerCase()
      assert.deepEqual(plan.pins.filter(q=>searchRank(q,term)===0),[p])
    }
    assert.doesNotMatch(p.name.en + p.info.en,/\p{Script=Han}|\p{Script=Katakana}|\p{Script=Hiragana}/u)
    for (const q of plan.pins) assert.equal(inArrival(p,q.arrival),p===q)
    assert.ok(!inArrival({...p,y:3},p.arrival))
    for (const q of Object.values(aisles))
      assert.ok(!inArrival(at(...q[0]),p.arrival))
  }
  for (const [id,path] of Object.entries(aisles)) {
    for (let i=1;i<path.length;++i) {
      const [x,z]=path[i-1], [X,Z]=path[i]
      for(let k=0;k<=50;++k) assert.ok(free(at(x+(X-x)*k/50,z+(Z-z)*k/50)),id)
    }
    assert.ok(inArrival(at(...path.at(-1)),pin(id).arrival))
  }
  for (const [name,x,y,z] of centralCareViews) assert.ok(free(at(x,z,y),0.3),name)
  for (let x=39.94;x<45.9;x+=0.09)
    for(const z of [-42.34,-26.08]) assert.ok(!free(at(x,z),0.1))
  for (let z=-42.3;z<-26.08;z+=0.09) assert.ok(!free(at(39.89,z),0.1))
  for (const z of [-40.2,-28.8]) assert.ok(!free(at(40.72,z),0.1),'private cubicles')
})

test('Accessible suite rotates its furniture, approach and destinations as one unit', () => {
  const copy = floorplan()
  const spec = {...centralAccessible.site,x:100,y:12,z:35,yaw:-0.61,
    mirror:true,finish:'charcoal',changing:'infant'}
  const suite = careSuite(copy,spec)
  assert.equal(copy.pins.length,3)
  for(const p of copy.pins) {
    assert.equal(p.y,12)
    assert.ok(free(p,0.36,copy.fixtures))
    assert.ok(inArrival(p,p.arrival))
  }
  for (const side of [-1,1]) {
    const [x,z]=localPoint(suite.door.x,suite.door.z,suite.door.yaw,0,0.54*side)
    assert.ok(free(at(x,z,12),0.36,copy.fixtures))
  }
})

test('The opaque slider responds from either side and the built washroom paths are clear at both eye and knee level', async () => {
  const ctx = new Proxy({}, {get:()=>()=>ctx})
  globalThis.document = { createElement:()=>({getContext:()=>ctx}) }
  const { centralCareArt } = await import('../../../src/stations/osaka/station/centralCareArt.ts')
  const scene = new Scene()
  const update = centralCareArt(scene)
  const move = (p) => {
    update(p)
    scene.updateMatrixWorld(true)
  }
  const hit = (from,to,h) => {
    const a = new Vector3(from[0],h,from[1]), b = new Vector3(to[0],h,to[1]).sub(a)
    return new Raycaster(a,b.clone().normalize(),0,b.length()).intersectObject(scene,true)[0]
  }
  const {x,z} = centralAccessible.door
  const scan = () => hit([x+1,z],[x-1,z],1.58)
  for (const p of [at(x+0.44,z),at(x-0.31,z)]) {
    move(p)
    assert.equal(scan(),undefined)
  }
  for (const p of [at(x+0.34,z,3),at(x-0.48,-38.2),at(x-3,z)]) {
    move(p)
    assert.equal(scan()?.object.material.transparent,false)
  }
  move(at(x,z))
  for (const path of Object.values(aisles)) {
    for (let i=1;i<path.length;++i)
      for(const h of [0.25,1.57]) assert.ok(!hit(path[i-1],path[i],h),path[i])
  }
  for(const p of plan.pins) {
    const q = new Raycaster(new Vector3(p.x,1.56,p.z),new Vector3(0,-1,0),0,1.65)
    const y = q.intersectObject(scene,true)[0]?.point.y
    assert.ok(y>0&&y<0.05,p.id+' floor')
  }
  assert.ok(hit([43.02,-40.16],[43.02,-42.1],0.75))
  assert.ok(hit([43.02,-28.94],[43.02,-26.19],0.75))
  assert.ok(hit([42.66,-40.16],[41.26,-40.16],1.2),'closed cubicle')
  assert.ok(hit([41.6,-35.99],[40,-35.99],0.4),'toilet bowl')
  assert.ok(hit([42.53,-33.42],[42.53,-32.16],0.725),'adult care bench')
})
