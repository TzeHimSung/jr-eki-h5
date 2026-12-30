import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { Scene, Raycaster, Vector3 } from 'three'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltLanding, across, onRamp, rampPoint } from '../../../src/core/world.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { southGateLiftU } from '../../../src/stations/osaka/lifts/southGateLiftULayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const pin = (id) => {
  const p = w.places.find(p => p.id === id)
  assert.ok(p, id)
  return p
}
async function navigation(t) {
  const guide = await makeGuide(w, async url => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))))
  t.after(guide.dispose)
  return (start, end) => {
    const path = guide(end)(start)
    assert.ok(path.length > 1, [start.id, end.id].join(' to '))
    assert.ok(path.every(q => !w.paid(q)), end.id + ' via paid hall')
    if (end.id) assert.ok(atDestination(w, path.at(-1), end), end.id)
    return path
  }
}

test('The west pair connects B1 to the plaza, the inner pair connects the plaza to 2F', async t => {
  const go = await navigation(t)
  for (const [lo, hi] of [['southGateEsc73B1','southGateEsc73'],['southGateEsc61','southGateEsc61Upper']]) {
    const a = pin(lo), b = pin(hi)
    const r = w.ramps.find(q => q.from.x === a.x && q.from.y === a.y && q.to.y === b.y && q.paired)
    assert.ok(r && r.dz < -0.99)
    for (const d of [-1, 1]) {
      const board = beltLanding(r,d,false), leave = beltLanding(r,d,true)
      for (const p of [board,leave]) assert.equal(w.walkY(p.x,p.y,p.z,0.4),p.y)
      assert.equal(Math.sign(across(r,board.x,board.z)), d)
      const path = d > 0 ? go(a,b) : go(b,a)
      const flight = path.filter(p => p.y > a.y && p.y < b.y)
      assert.ok(flight.length > 12)
      assert.ok(flight.every(p => onRamp(r,p.x,p.z) && Math.sign(across(r,p.x,p.z)) === d), lo)
    }
  }
  const door = pin('centralSouthExit1')
  const plaza = pin('southGatePlaza')
  assert.equal(door.y,0)
  assert.ok(go(pin('tabidachi'),plaza).every(p => p.y >= 0 && p.y <= 0.36))
  assert.ok(go(plaza,door).every(p => p.y === 0))
  assert.equal(w.zone({x:door.x,y:0,z:66.6}),pin('tabidachiHokuriku'))
  for (const z of [68,79,89,94]) {
    const inHall = { x: door.x, y: 0, z }
    assert.equal(w.zone(inHall), door, 'public aisle, not a department store')
    assert.equal(atDestination(w, inHall, door), false)
  }
  assert.ok(go(pin('southGateEsc73'),pin('southGateEsc61')).every(p => p.y === 0))
})

test('Both outer stairs turn on their own landing; the through escalator has no 1F stop', async t => {
  const go = await navigation(t)
  for (const [number, turn] of [[72,-1], [74,1]]) {
    const id = 'southPlazaStair' + number
    const foot = pin(id + 'B1')
    const top = pin(id)
    const lower = w.ramps.find(r => !r.moving && r.from.y === -6 && r.from.x === foot.x && r.dz < -0.99)
    assert.ok(lower && lower.to.y < 0)
    const upper = w.ramps.find(r => r.from.y === lower.to.y && r.to.z === top.z && r.dx === turn)
    assert.ok(upper && !upper.moving && upper.to.y === 0)
    assert.ok(!w.levels.includes(lower.to.y))
    const corner = { x: lower.to.x, y: lower.to.y, z: upper.from.z }
    assert.equal(w.walkY(corner.x, corner.y, corner.z, 0.41), corner.y)
    assert.equal(w.walkY(corner.x, 0, corner.z, 0.3), undefined)
    for(const [a,b] of [[foot,top],[top,foot]]){
      const path=go(a,b)
      assert.ok(path.some(p=>p.y===corner.y && Math.hypot(p.x-corner.x,p.z-corner.z)<1.47))
      for(const r of [lower,upper]){
        assert.ok(path.some(p=>onRamp(r,p.x,p.z) && p.y>r.from.y && p.y<r.to.y))
        for (const offset of [-0.47,0,0.47]) for (let j=0;j<=40;j++) {
          const p=rampPoint(r,r.length*j/40,offset)
          assert.ok(Math.abs(w.walkY(p.x,p.y,p.z,0.34) - p.y) < 0.001, JSON.stringify(p))
        }
      }
    }
  }
})

test('The two inner stair entrances connect the central B1 hall to the hotel and Water Clock sides of 1F', async t => {
  const go = await navigation(t)
  for (const [number, side] of [[70,-1], [71,1]]) {
    const id = 'southPlazaStair' + number
    const foot = pin(id + 'B1'), top = pin(id)
    const r = w.ramps.find(q => !q.moving && q.from.z === foot.z && q.from.y === -6 && q.to.y === 0 && q.dx === side)
    assert.ok(r, id)
    assert.ok(side * foot.x > 0 && Math.abs(foot.x) < 10.5)
    assert.ok(side < 0 ? top.x > pin('granvia').x : top.x > pin('waterClock').x)
    for (const [a,b] of [[foot,top],[top,foot]]) {
      const path = go(a,b)
      const slope = path.filter(p => p.y !== a.y && p.y !== b.y)
      assert.ok(slope.length > 12 && slope.every(p => onRamp(r,p.x,p.z)), id)
      assert.ok(slope.every(p => w.zone(p).id === (w.floorLabel(p)==='1F' ? id : id+'B1')))
    }
    assert.ok(go(pin('daimaruB1'), foot).every(p=>p.y===-6))
    assert.ok(go(top, pin('southGatePlaza')).every(p=>p.y===0))
  }
})

test('The street has continuous glass around both turns and across the ends of the through well', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { plazaTurns } = await import('../../../src/stations/osaka/station/southPlazaLayout.ts')
  const { escalator62Spec: { groundEnclosure: enc } } = await import('../../../src/stations/osaka/station/midoSouthDetailsLayout.ts')
  const { southPlazaArt } = await import('../../../src/stations/osaka/station/southPlazaArt.ts')
  const scene = new Scene()
  southPlazaArt(scene)
  scene.updateMatrixWorld(true)
  function panel(x,z,dx,dz) {
    for(const y of [.34,.81]) {
      const hits=new Raycaster(new Vector3(x-dx*.21,y,z-dz*.21),new Vector3(dx,0,dz),0,.42).intersectObject(scene)
      assert.ok(hits.some(h=>h.object.material.userData.glazing), [x,y,z].join(', '))
    }
  }
  for (const {opening:o, upper, side} of plazaTurns) {
    for (const z of [o.z0,o.z1]) panel((o.x0+o.x1)/2,z,0,1)
    panel(side===1?o.x0:o.x1,upper.from.z,1,0)
    panel(upper.from.x,o.z1-.39,-1,0)
  }
  for (const d of [-1,1]) panel(enc.x,enc.z+d*enc.d/2,0,d)
})

test('Plaza flight labels follow the landing and never leak to shops above or below the steps', async () => {
  const { plaza61, plaza73, steps72, steps74 } = await import('../../../src/stations/osaka/station/southPlazaLayout.ts')
  const { escalator62 } = await import('../../../src/stations/osaka/station/midoSouthDetailsLayout.ts')
  for (const [ramps, low, high] of [
    [[plaza61], 'southGateEsc61', 'southGateEsc61Upper'],
    [[escalator62], 'southGateEsc62B1', 'southGateEsc62'],
    [[plaza73], 'southGateEsc73B1', 'southGateEsc73'],
    [[steps72.lower,steps72.upper], 'southPlazaStair72B1', 'southPlazaStair72'],
    [[steps74.lower,steps74.upper], 'southPlazaStair74B1', 'southPlazaStair74'],
  ]) {
    for (const r of ramps) for (const u of [.12,.43,.62,.85]) {
      const p = rampPoint(r,r.length*u,.65)
      const expected = w.floorLabel(p) === w.floorLabel(pin(low)) ? low : high
      assert.equal(w.zone(p).id, expected, JSON.stringify(p))
      assert.ok(!atDestination(w,p,pin(expected)))
    }
  }
  for (const r of [plaza61,escalator62]) {
    const q = {x:r.from.x,y:0,z:111.2}
    assert.equal(w.walkY(q.x,0,q.z),0)
    assert.ok(!w.zone(q).id.startsWith('southGateEsc'), 'public path under the bank')
  }
})

test('The plaza lift is west of the west bank, facing the public passage at all three levels', async t => {
  const l = southGateLiftU, go = await navigation(t)
  assert.ok(l.x < 0 && l.x < pin('southGateEsc73').x)
  assert.deepEqual(l.levels,[-6,0,6])
  for(const y of l.levels){
    const p = landing(l,y)
    assert.ok(p.z < l.z && Math.abs(p.x - l.x) < 0.01)
    assert.equal(liftAt(w,p),l)
    assert.equal(liftAt(w,{...p,z:2*l.z-p.z}),undefined)
    assert.equal(w.walkY(p.x,y,p.z,0.45),y)
    const ref = pin(y===0?'waterClock':y===6?'southGate':'daimaruB1')
    assert.ok(go(p,ref).every(q=>q.y===y))
    assert.ok(go(ref,p).every(q=>q.y===y))
  }
  const ride = go(pin('southGatePlazaLiftB1'),pin('southGatePlazaLift2'))
  assert.ok(ride.some((q,i)=>i && liftStep(w,ride[i-1],q)?.lift===l))
  for(let x=-18.8; x<-12.5; x+=0.1) assert.equal(w.walkY(x,-6,111.72,.4),-6,'lift lobby + '+x)
  assert.equal(w.walkY(-18.8,-6,109.6),undefined,'no shortcut through the adjacent shop')
})
