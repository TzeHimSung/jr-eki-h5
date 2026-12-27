import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Scene, Vector3 } from 'three'
import { floorplan } from '../../../src/kit/floorplan.ts'
import { contains, inArrival, localPoint } from '../../../src/core/world.ts'
import { searchRank } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import {
  dotHealthEntry, dotHealthPlan, dotHealthSeats, dotHealthStaff, dotHealthPods, healthPod,
} from '../../../src/stations/osaka/station/dotHealthLayout.ts'

const pin = (id) => dotHealthPlan.pins.find((p) => p.id === id)
const clear = (plan, p, pad = 0.36) =>
  !plan.fixtures.some((f) => f.y === p.y && contains(f, p.x, p.z, pad))

test('DotHealth: a single north entrance, distinct customer stops and no cut through TiS or the ticket office', () => {
  const plan = dotHealthPlan
  assert.equal(plan.areas.length, 0, 'use the existing station floor')
  const ids = ['dotHealthOsaka', 'dotHealthSeats', 'dotHealthPod1', 'dotHealthPod2',
    'dotHealthScanbe', 'dotHealthScanbe1', 'dotHealthScanbe2']
  assert.deepEqual(plan.pins.map((p) => p.id).sort(), ids.sort())
  for (const p of plan.pins) {
    assert.equal(p.y, 0)
    assert.ok(clear(plan, p), p.id)
    for (const name of [p.name['zh-CN'], p.name.en, p.jp]) {
      const term = name.normalize('NFKC').toLowerCase()
      assert.deepEqual(plan.pins.filter((q) => searchRank(q, term) === 0), [p])
    }
    assert.doesNotMatch(p.name.en + p.info.en, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u)
    for (const q of plan.pins) assert.equal(inArrival(q, p.arrival), p === q, p.id + ' / ' + q.id)
    assert.equal(inArrival({...p, y: -6}, p.arrival), false)
    assert.equal(inArrival({...dotHealthEntry, z: -43.47}, p.arrival), false)
  }
  const shop = pin('dotHealthOsaka')
  for (const [x,z] of [[25.38,-36.55],[25.79,-37.88],[26.78,-30.83],[25.9,-40.2],[27.97,-35.16]])
    assert.ok(inArrival({x,z,y:0},shop.arrival), 'shop aisle at ' + [x,z])
  for (const [x,z] of [[22.34,-36.55],[26.5,-42.72],[24.81,-27.04],[28.96,-34.77]])
    assert.ok(!inArrival({x,z,y:0},shop.arrival), 'outside or separate area ' + [x,z])
  for (const x of [23.11, 29.89]) {
    for (let z = -42.6; z < -26.11; z += 0.11)
      assert.ok(!clear(plan, {x, y:0, z}, 0.01), 'side wall at ' + [x,z])
  }
  for (let x = 23.17; x < 29.84; x += 0.1) {
    assert.ok(!clear(plan, {x, y:0, z:-26.13}, 0.02), 'closed south side')
    if (Math.abs(x-dotHealthEntry.x) > dotHealthEntry.width/2+0.08)
      assert.ok(!clear(plan, {...dotHealthEntry, x}, 0.02))
  }
  assert.ok(dotHealthStaff.length >= 2)
  for (const p of dotHealthStaff) {
    assert.ok(!clear(plan,p,0))
    for (const q of plan.pins) assert.equal(inArrival(p,q.arrival),false)
  }
  const world = { seats:dotHealthSeats, lifts:[], paid:() => false,
    walkY:(x,y,z,pad) => clear(plan,{x,y,z},pad) ? y : undefined }
  assert.equal(dotHealthSeats.length,3)
  for (const s of dotHealthSeats) {
    assert.ok(!clear(plan,s,0))
    assert.ok(clear(plan,s.stand))
    assert.ok(inArrival(s.stand,pin('dotHealthSeats').arrival))
    assert.equal(seatAt(world,s.stand),s)
  }
})

test('Both white pods and a rotated underground copy have clear thresholds, solid rear panels and a real hinged leaf', () => {
  const lower = floorplan()
  const third = healthPod(lower,{ x:-37, y:-6, z:42, yaw:0.54, index:1, area:'umekita', id:'testPod' })
  const inPod = (s,u,v) => {
    const [x,z] = localPoint(s.x,s.z,s.yaw,u,v)
    return {x,y:s.y,z}
  }
  assert.equal(dotHealthPods.length,2)
  for (const pod of [...dotHealthPods,third]) {
    const plan = pod===third ? lower : dotHealthPlan
    const p = plan.pins.find((s) => s.id===pod.id)
    assert.ok(clear(plan,p))
    assert.equal(p.y,pod.y)
    assert.ok(inArrival(p,p.arrival))
    assert.ok(!inArrival(inPod(pod,-0.14,1.01),p.arrival))
    assert.ok(!inArrival(inPod(pod,-0.14,-1.1),p.arrival))
    for (let v = 0.1; v < 2.2; v += 0.05) assert.ok(clear(plan,inPod(pod,-0.14,v)))
    assert.ok(!clear(plan,inPod(pod,0,-0.88),0.02))
    assert.ok(!clear(plan,inPod(pod,pod.leaf.u,pod.leaf.v),0.035))
  }
})

test('The central frontage opens on both approaches, not behind a wall or on another floor', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({getContext: () => ctx}) }
  const { dotHealthArt } = await import('../../../src/stations/osaka/station/dotHealthArt.ts')
  const scene = new Scene()
  const update = dotHealthArt(scene)
  const entry = dotHealthEntry
  const view = (p) => {
    update(p)
    scene.updateMatrixWorld(true)
    return scene.getObjectByName(entry.id+' automatic door').children.filter((m) => m.userData.slideOpenX !== undefined)
  }
  for (const p of [{...entry,z:entry.z-0.5}, {...entry,z:entry.z+0.56}]) {
    const leaves = view(p)
    assert.equal(leaves.length,2)
    for (const m of leaves) assert.equal(m.position.x,m.userData.slideOpenX)
    const ray = new Raycaster(new Vector3(entry.x,1.45,entry.z-1),new Vector3(0,0,1),0,2)
    assert.equal(ray.intersectObject(scene).length,0)
  }
  for (const p of [{...entry,y:6}, {...entry,x:entry.x+1.33}, pin('dotHealthPod1')]) {
    for (const m of view(p)) assert.equal(m.position.x,m.userData.slideClosedX)
  }
  const materials = []
  scene.traverse((m) => { if(m.material?.userData?.signMeta) materials.push(m.material.userData.signMeta) })
  const words = materials.flatMap((m) => m.texts ?? []).join(' ')
  assert.match(words,/DotHealth/)
  assert.match(words,/SCANBE/)
  assert.match(words,/カラダ測定ポッド/)
  assert.doesNotMatch(words,/Clinic|診療所|クリニック/)
})

test('West display repeats by simulation time and the walk-in pod has no obstruction at eye or shoulder height', async () => {
  const { dotHealthArt } = await import('../../../src/stations/osaka/station/dotHealthArt.ts')
  const scene = new Scene()
  const tick = dotHealthArt(scene)
  const p = pin('dotHealthPod1')
  const display = (seconds) => {
    tick(p,seconds)
    const visible = []
    scene.traverseVisible((m) => {
      if (m.material?.userData?.signMeta?.role === 'dothealth-display') visible.push(m.material)
    })
    assert.equal(visible.length,1)
    return visible[0]
  }
  const initial = display(0)
  assert.equal(display(0), initial)
  assert.notEqual(display(8), initial)
  assert.equal(display(12), initial)
  scene.updateMatrixWorld(true)
  for (const pod of dotHealthPods) {
    const place = pin(pod.id)
    const to = new Vector3(place.x,1.52,place.z)
    for (const shoulder of [-0.31,0,0.31]) {
      const start = to.clone().add(new Vector3(-1.96,0,shoulder))
      const hit = new Raycaster(start,new Vector3(1,0,0),0,1.99).intersectObject(scene)
      assert.equal(hit.length,0, pod.id+' entry')
    }
    const panel = new Raycaster(to,new Vector3(1,0,0),0,1.3).intersectObject(scene)
    assert.equal(panel[0]?.object.material.userData.signMeta?.role,'dothealth-terminal')
  }
})
