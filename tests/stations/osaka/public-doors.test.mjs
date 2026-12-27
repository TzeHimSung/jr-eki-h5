import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3, Raycaster } from 'three'
import { localPoint } from '../../../src/core/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { automaticDoor } = await import('../../../src/stations/osaka/station/publicDoor.ts')

test('Shop and service doors clear their whole opening in both directions, not adjacent bays or other floors', () => {
  for (const yaw of [0,-Math.PI/2,Math.PI,0.55]) {
    for (const pocket of [undefined,1,-1]) {
      const spec = { id:'store', x:32.2, y:-6, z:2.4, width: pocket ? 1.32 : 2.1, height:2.33, yaw, pocket }
      const parent = new Group()
      const move = automaticDoor(parent,spec)
      const point = (u,v) => {
        const [x,z] = localPoint(spec.x,spec.z,yaw,u,v)
        return { x,z,y:spec.y }
      }
      const blocked = (u) => {
        parent.updateMatrixWorld(true)
        const a=point(u,0.56), b=point(u,-0.56)
        const hits = new Raycaster(new Vector3(a.x,a.y+1.23,a.z),
          new Vector3(b.x-a.x,0,b.z-a.z).normalize(),0,1.12).intersectObject(parent,true)
        return !!hits.length
      }
      const leaves = []
      parent.traverse((o) => { if (o.userData.slideOpenX != null) leaves.push(o) })
      assert.equal(leaves.length,pocket ? 1 : 2)
      const center = spec.width * 0.19
      for (const p of [point(0,3.7),point(spec.width/2 + 0.12,-0.5),point(0,-1.78),{...point(0,0),y:spec.y+3}]) {
        move(p)
        assert.ok(blocked(center))
        assert.ok(leaves.every((l)=>l.position.x===l.userData.slideClosedX))
      }
      for (const s of [-1,1]) {
        move(point(0,s*1.42))
        assert.ok(leaves.every(l=>Math.abs(l.position.x-l.userData.slideClosedX)>0.008))
        for (const u of [-0.32,0,0.32]) {
          move(point(u,s*0.46))
          for (const dx of [0.04,-0.36,0.36]) assert.ok(!blocked(dx*spec.width))
        }
      }
    }
  }
})

test('Closed accessible WC door protects privacy and still clears the aisle when open', () => {
  const group = new Group()
  const door=automaticDoor(group,{id:'wc',x:0,y:0,z:0,yaw:0,width:1.41,pocket:1,opaque:0x607747})
  const hidden=()=>{
    group.updateMatrixWorld(true)
    const hits=new Raycaster(new Vector3(0.2,1.56,1),new Vector3(0,0,-1),0,2).intersectObject(group,true)
    return hits.some(h=>!h.object.material.transparent)
  }
  assert.ok(hidden())
  door({x:0,y:0,z:0.4})
  assert.ok(!hidden())
  door({x:0,y:0,z:-2.42})
  assert.ok(hidden())
})
