import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { contains, inArrival } from '../../../src/core/world.ts'
import { searchRank } from '../../../src/core/map.ts'
import {
  entreeBounds, entreePlan, entreeStaff, entreeViews,
} from '../../../src/stations/osaka/station/entreeLayout.ts'

const { x0, x1, z0, z1 } = entreeBounds
const open = (x, z, pad=0.36) => !entreePlan.fixtures.some(s=>contains(s,x,z,pad))
const pin = id => entreePlan.pins.find(p=>p.id===id)
const stops = (x,z,y=0) => entreePlan.pins.filter(p=>inArrival({x,y,z},p.arrival)).map(p=>p.id)

test('Two west shopfronts and one north entrance lead into one sales floor', () => {
  assert.equal(entreePlan.areas.length,0)
  assert.equal(entreePlan.ramps.length,0)
  for (let dz=-1.48;dz<=1.48;dz+=0.08) for (let x=x0-0.8;x<15.77;x+=0.16)
    assert.ok(open(x,16.2+dz),[x,16.2+dz])
  for (let dx=-0.9;dx<=0.9;dx+=0.08) for (let z=z0-0.8;z<16.5;z+=0.16)
    assert.ok(open(15.8+dx,z),[15.8+dx,z])
  for (let dz=-1.02;dz<=1.02;dz+=0.08) for (let x=x0-0.8;x<15.77;x+=0.16)
    assert.ok(open(x,26.86+dz),[x,26.86+dz])
  for(let x=x0+0.14;x<x1;x+=0.09) assert.ok(!open(x,z1-0.15,0.02))
  for(let z=z0+0.14;z<z1;z+=0.09) assert.ok(!open(x1-0.15,z,0.02))
  assert.deepEqual(stops(9.98,16.2),[])
  assert.deepEqual(stops(9.98,26.86),[])
  assert.deepEqual(stops(15.8,8.98),[])
  assert.deepEqual(stops(12.5,19.8),['entreMarche'])
  assert.ok(open(12.5,19.8))
  for(const [name,x,y,z] of entreeViews) {
    assert.equal(y,0)
    assert.ok(open(x,z),name)
  }
})

test('Travel services, convenience aisles and gifts have distinct trilingual destinations behind the threshold',()=>{
  for(const id of ['entreMarche','entreeHeartin','entreeCashier','entreeAkafuku','entreeHenri',
    'entreeAtm1','entreeAtm2','entreeExchange','entreeMicrowave','entreeCoffee']) {
    const p=pin(id)
    assert.ok(p,id)
    assert.ok(open(p.x,p.z,0.49),id)
    assert.deepEqual(stops(p.x,p.z),[id])
    assert.deepEqual(stops(p.x,p.z,3),[])
    for (const s of [p.name.en,p.name['zh-CN'],p.jp]) {
      const term=s.normalize('NFKC').toLowerCase()
      assert.deepEqual(entreePlan.pins.filter(q=>searchRank(q,term)===0),[p])
    }
    assert.doesNotMatch(p.name.en+p.info.en,/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]/u)
  }
  assert.equal(pin('entreMarche').jp,'アントレマルシェ大阪店')
  assert.ok(pin('entreeAtm1').z > pin('entreeExchange').z)
  assert.ok(pin('entreeAtm2').z > pin('entreeExchange').z)
  assert.ok(pin('entreeMicrowave').z > pin('entreeCoffee').z)
  const left=pin('entreeHenri'),right=pin('entreeAkafuku')
  assert.ok(right.z-left.z>=1.15)
  for (const p of [left,right]) {
    assert.deepEqual(stops(p.x+0.518,p.z),[p.id])
    assert.ok(!stops(20.981,p.z).includes(p.id))
  }
  assert.ok(entreeStaff.length>=2)
  for(const s of entreeStaff) {
    assert.ok(!open(s.x,s.z,0))
    assert.deepEqual(stops(s.x,s.z),[])
  }
})

test('Shelf returns and the back of the checkout do not create inaccessible islands',()=>{
  const size=0.1
  const free = new Set()
  for(let i=3;x0+i*size<x1-0.29;i++)
    for(let j=3;z0+j*size<z1-0.29;j++) {
      const x=x0+i*size,z=z0+j*size
      if(!open(x,z,0.384)) continue
      free.add(i*1000+j)
      if(x>x0+0.45 && z>z0+0.45) assert.equal(stops(x,z).length,1,x+','+z)
    }
  const queue=[58072]
  assert.ok(free.delete(queue[0]))
  for (const p of queue) for (const d of [-1,1,-1000,1000]) if(free.delete(p+d)) queue.push(p+d)
  assert.ok(queue.length>15200)
  assert.equal(free.size,0)
})

test('Open shopfronts, closed service sides and equipment fronts are physically present at eye level',async(t)=>{
  const words=[]
  const ctx=new Proxy({fillText(s){words.push(s)}},{get:(o,k)=>o[k]??(()=>ctx)})
  const previous = globalThis.document
  t.after(()=>{ if(previous) globalThis.document=previous; else delete globalThis.document })
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  const {entreeArt}=await import('../../../src/stations/osaka/station/entreeArt.ts')
  const scene=new Scene()
  const update=entreeArt(scene)
  update(pin('entreMarche'),0)
  scene.updateMatrixWorld(true)
  const { min, max }=new Box3().setFromObject(scene)
  assert.ok(min.x>=x0 && min.y>=0 && min.z>=z0)
  assert.ok(max.x<=x1 && max.y<=4.19 && max.z<=z1)
  const ceiling=new Raycaster(new Vector3(13.01,1,16.2),new Vector3(0,1,0)).intersectObject(scene)[0]
  assert.ok(ceiling && Math.abs(ceiling.point.y-4.02)<0.002)
  const ray=(x,y,z,dx,dz,length)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,0,dz),0,length).intersectObject(scene)
  for(const h of [0.32,1.07,1.68,2.12]) {
    for(const offset of [-0.73,0,0.73]) {
      assert.equal(ray(x0-0.7,h,16.2+offset,1,0,6.3).length,0)
      assert.equal(ray(x0-0.7,h,26.86+offset,1,0,6.3).length,0)
      assert.equal(ray(15.8+offset,h,z0-0.7,0,1,7.91).length,0)
    }
    assert.ok(ray(15.8,h,z1+0.7,0,-1,1.12).length)
    assert.ok(ray(x1+0.8,h,20,-1,0,1.24).length)
  }
  for(const id of ['entreeExchange','entreeAtm1','entreeAtm2','entreeMicrowave','entreeCoffee']) {
    const p=pin(id)
    assert.ok(ray(p.x,1.225,p.z,-1,0,1.87).length,id)
  }
  for (const s of entreeStaff) for(const y of [0.32,0.92,1.514]) {
    assert.equal(ray(s.x-0.202,y,s.z,1,0,0.404).length,0)
    assert.equal(ray(s.x,y,s.z-0.18,0,1,0.36).length,0)
  }
  const text=words.join(' ')
  for(const s of ['OSAKA','Entrée Marché','おみやげ','7-ELEVEN','CASHIER','赤福','MONEY EXCHANGE','Seven Bank','COFFEE',
    'HENRI CHARPENTIER','えびすフィナンシェ','Rice ball','Bento','Frozen souvenirs','Chilled drinks'])
    assert.ok(text.includes(s),s)
})
