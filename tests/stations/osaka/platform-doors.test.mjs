import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, Raycaster, Scene, Vector3 } from 'three'
import * as rail from '../../../src/stations/osaka/rail/rail.ts'
import { jrTimetable } from '../../../src/stations/osaka/rail/timetable.ts'

const track = (n) => rail.tracks.find((t) => t.number === n)
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const scene = new Scene()
const update = transport(scene)
const departure = (n, cars) => jrTimetable.get(n).find((r) => r.cars === cars).relSec
const look = (t, time) => {
  const p = rail.trackAt(t, 0, t.side * 4)
  update(time, { x: p.x, y: t.y, z: p.z })
  scene.updateMatrixWorld(true)
  const meshes = []
  scene.getObjectByName('track-' + t.number).traverseVisible((m) => {
    if (m.isMesh) meshes.push(m)
  })
  return (s, y) => {
    const a = rail.trackAt(t, s, t.side * 2.27)
    const b = rail.trackAt(t, s, t.side * 1.53)
    const d = new Vector3(b.x-a.x, 0, b.z-a.z)
    const ray = new Raycaster(new Vector3(a.x, t.y+y, a.z), d.clone().normalize(), 0, d.length())
    return ray.intersectObjects(meshes, false)[0]
  }
}

test('5/8: alternating wide and narrow cabinets flank the three doors without obstructing them', () => {
  for (const t of [track(5), track(8)]) {
    const posts = rail.ropeCabinets(t)
    assert.equal(posts.length, 25)
    const gaps = posts.slice(1).map((p,i) => p.x-posts[i].x-(p.width+posts[i].width)/2)
    assert.ok(Math.min(...gaps)>3.8)
    assert.ok(Math.max(...gaps)>12 && Math.max(...gaps)<13.9)
    for (const x of rail.doorCenters(t)) {
      assert.ok(posts.every((p) => Math.abs(p.x-x)-p.width/2>1.15))
    }
    assert.equal(posts.some((p) => p.width>1 && p.x>100 && p.x<119), t.number===5)
  }
})

test('5/8: the five cables lift only along the berthed consist; short stops leave the ends protected', () => {
  for (const t of [track(5),track(8)]) {
    for (const cars of [12,8,12]) {
      const d = departure(t.number, cars)
      for (const dt of [-35,-12,4]) {
        const hit = look(t,d+dt)
        for (const x of [-110,-50,10,110]) {
          const open = Math.abs(x)<cars*10 && dt===-12
          for (let j=0;j<5;j++) {
            const y = 0.29+j*0.238
            assert.equal(!!hit(x,y), !open, [t.number,cars,x,dt,j].join('/'))
            assert.equal(!!hit(x,y+1.953), open)
          }
        }
      }
    }
  }
})

test('5/8: round cables and both swaged ends belong to the full-stroke group, not the telescoping sleeve', () => {
  for (const t of [track(5), track(8)]) {
    const m = new Matrix4()
    const count = (rail.ropeCabinets(t).length - 1) * 5
    let ropes = 0, fittings = 0
    scene.getObjectByName('track-' + t.number).traverse(o => {
      if (o.parent?.userData.liftOpenY !== 1.953 || o.geometry?.type !== 'CylinderGeometry') return
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m)
        const { x, y, z } = new Vector3().setFromMatrixScale(m)
        assert.ok(Math.abs(m.elements[5]) < 1e-5 && Math.abs(x - z) < 1e-5)
        if (y > 3) {
          assert.ok(Math.abs(x - 0.026) < 1e-5)
          assert.equal(o.material.name, 'JR painted steel')
          ropes++
        } else if (x > 0.026 && o.material.metalness > 0.5) fittings++
      }
    })
    assert.equal(ropes, count)
    assert.ok(fittings >= 4 * count)
  }
})

test('21: only the active doors light up, and their gaskets and frosted stripes retract with the glass', () => {
  const t = track(21)
  for (const cars of [6, 9]) {
    const d = departure(21, cars)
    const openings = rail.formationDoors(t, rail.trainState(t, d - 8).activeTrip)
    for (const [dt, color] of [[-8, 0x2be888], [-2, 0xffb224], [-0.5, 0xe8342e]]) {
      const hit = look(t, d + dt)
      let strips = 0
      scene.getObjectByName('track-21').traverseVisible(o => {
        if (o.material?.name !== 'Umekita Track 21 PSD door status lamp') return
        assert.equal(o.material.color.getHex(), color)
        assert.ok(o.material.userData.reactive > 0)
        strips += o.count
      })
      assert.equal(strips, openings.length)
      if (dt === -8) for (const { s } of openings) {
        for (const y of [0.5, 1.38, 1.62, 2.25]) assert.ok(!hit(s, y))
      }
    }
  }
  const seals = [], bands = []
  scene.getObjectByName('track-21').traverse(o => {
    if (!o.userData.slideReach) return
    if (o.material.name === 'JR matte rubber') seals.push(o)
    if (o.material.name === 'JR frosted glass') bands.push(o)
  })
  assert.ok(seals.length && bands.length)
})

test('21: the moving pockets only open at actual six- and nine-car vestibules, including after swaps', () => {
  const t = track(21)
  for (const cars of [6, 9, 6]) {
    const d = departure(21,cars)
    const { activeTrip: trip } = rail.trainState(t,d-10)
    const doors = Array.from({ length: cars }, (_, i) =>
      rail.variantCarDoors(t,trip.stock,cars,i).map(dx => (i-(cars-1)/2)*rail.carLength+dx)).flat()
    assert.equal(doors.length, cars===6 ? 7 : 16)
    for (const dt of [-45, -12, 5]) {
      const hit = look(t,d+dt)
      for (const s of doors) {
        for (const u of [-0.79, 0, 0.79])
          assert.equal(!hit(s+u,1.23), dt===-12, [cars,s,u,dt].join('/'))
      }
      for (let s = -105; s<=105; s+=0.5) {
        if (dt===-12 && doors.some(x=>Math.abs(s-x)<1.13)) continue
        assert.ok(hit(s,1.27), [cars,s,dt,'unprotected platform'].join('/'))
      }
    }
  }
})

test('21: ten blocks each have five active portrait units. Motion warnings follow the same clock as doors', () => {
  const t = track(21)
  const d = departure(21,6)
  const screens = []
  const lit = (o) => o.material?.userData?.signMeta?.role === 'umekita-psd-portrait'
  look(t,d-8)
  scene.getObjectByName('track-21').traverseVisible((m) => { if (lit(m)) screens.push(m) })
  const panel = screens[0]?.material
  assert.equal(screens.reduce((n,m) => n + m.count,0), 50)
  const first = panel.map.version
  look(t,d-8)
  assert.equal(panel.map.version, first)
  look(t,d-2.7)
  assert.ok(panel.map.version > first, 'warning as the doors start closing')
  const moving = panel.map.version
  look(t,d-2.6)
  assert.equal(panel.map.version,moving, 'no per-frame texture churn')
  look(t,d-0.6)
  assert.ok(panel.map.version > moving)
})

test('The base Kuroshio has its Green cab towards Shirahama and the extra vestibule in car four', () => {
  for (const n of [21,24]) {
    const t=track(n)
    const k = rail.formationDoors(t,{stock:'287-ocean',cars:6})
    assert.deepEqual(k.map(s => s.car),[1,2,3,4,4,5,6])
    assert.deepEqual(k.map(s => Math.round(s.s*10)),[-573,-373,-173,27,173,227,427])
    const h = rail.formationDoors(t,{stock:'281',cars:9})
    assert.equal(h.at(-1).car,1)
    assert.equal(h[0].car,9)
  }
})

test('White triangles 3-8 are in the same place for both formations without fouling either buffer', () => {
  const t=track(22)
  const short = rail.formationDoors(t,{stock:'221',cars:6})
  const long = rail.formationDoors(t,{stock:'221',cars:8})
  assert.deepEqual(short.map(q=>q.s),long.slice(6).map(q=>q.s))
  assert.deepEqual(rail.doorCenters(t),short.map(q=>q.s))
  const carAt = (t,cars,i) => rail.berthOffset(t,cars) + (i-(cars-1)/2)*rail.carLength
  assert.ok(carAt(t,8,0)-10 > t.start+9.6+16)
  for (const n of [22,23]) {
    const t = track(n)
    const s = rail.trainState(t,departure(n,6)-10)
    look(t,s.departure-10)
    const train = scene.getObjectByName('train-'+n)
    const p = rail.trackAt(t,20)
    assert.ok(Math.hypot(train.position.x-p.x,train.position.z-p.z)<0.02,'live train centre')
  }
})

test('Queueing passengers line up with the actual stock and can change positions on foot without crossing a well', async () => {
  const w = await import('../../../src/stations/osaka/world.ts')
  const { pedestrians } = await import('../../../src/core/pedestrians.ts')
  const { step } = pedestrians({ ...w, lanes:[], staff:[], meetingPoints:[], ramps:[] })
  const start = step(0,w.start)
  const nearby = new Map()
  for (const t of rail.tracks) {
    const people = start.filter(a => {
      const d = rail.nearestOnTrack(t,a.x,a.z).cross*t.side
      return t.y===a.y && d>3.2 && d<4.26
    })
    assert.ok(people.length>=2,'at least one pair on '+t.number)
    nearby.set(t,people)
  }
  assert.equal([...nearby.values()].flat().length,w.queues.length)
  for(const [t,people] of nearby) {
    const seen = new Set()
    let change
    let previous
    for (const trip of jrTimetable.get(t.number)) {
      const key = trip.stock + ':' + trip.cars
      if (previous && !change && previous.stock!==trip.stock) change = previous.relSec
      previous=trip
      if (seen.has(key)) continue
      seen.add(key)
      const doors = rail.formationDoors(t,trip)
      step(0,w.start,Infinity,trip.relSec-10)
      for(const a of people) {
        const d = rail.nearestOnTrack(t,a.x,a.z)
        const gap = Math.min(...doors.map(q=>Math.abs(q.s-d.along)))
        assert.ok(gap>0.7 && gap<1.16,[t.number,key,d.along,gap].join('/'))
        assert.equal(a.speed,0)
        assert.equal(w.walkY(a.x,a.y,a.z,0.4),a.y)
      }
    }
    if (!change) continue
    let last
    for(let i=0;i<=115;i++) {
      step(0.2,w.start,Infinity,change+i*0.2)
      for(const [j,a] of people.entries()) {
        assert.equal(w.walkY(a.x,a.y,a.z,0.38),a.y)
        if(last) assert.ok(Math.hypot(a.x-last[j].x,a.z-last[j].z)<0.31)
      }
      last=people.map(({x,z})=>({x,z}))
    }
  }
})
