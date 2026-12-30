import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { controller } from '../../../src/core/controller.ts'
import { atDestination } from '../../../src/core/map.ts'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import * as w from '../../../src/stations/osaka/world.ts'

const pin = id => w.places.find((p) => p.id === id)
const read = async (file) => gunzipSync(readFileSync('public/stations/osaka/' + file))
const here = (c, p) => c.warp(p.x, p.y, p.z, 0)

test('A paid seat can be reached by search, occupied and left without moving the route origin into a bench', async (t) => {
  const p = pin('bench_21_m1')
  assert.ok(p?.arrival)
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const path = guide(p)(w.start)
  assert.ok(path.length && atDestination(w, path.at(-1), p))
  assert.equal(path.slice(1).filter((q, i) => w.paid(q) !== w.paid(path[i])).length, 1)
  const root = new Group(), cam = new PerspectiveCamera()
  const c = await controller({root, animate() {}}, cam, w)
  t.after(c.dispose)
  const tick = (frames) => {
    for (let i = 0; i < frames; i++) {
      assert.equal(c.frame(1/60, i/60), undefined)
      assert.ok(cam.position.toArray().every(Number.isFinite))
    }
  }
  assert.equal(c.toggleSeat(), false)
  c.toggleRun()
  here(c, p)
  const seat = c.nearbySeat()
  assert.ok(seat)
  assert.equal(seat.y, -12)
  assert.ok(w.paid(seat))
  assert.ok(c.jump())
  assert.equal(c.nearbySeat(), undefined)
  assert.equal(c.toggleSeat(), false)
  here(c, p)
  const start = c.p.clone()
  assert.ok(c.toggleSeat())
  const pose = c.playerPose()
  tick(15)
  const mid = c.viewPosition.clone()
  tick(36)
  assert.ok(c.seated)
  assert.equal(c.seated, seat)
  assert.equal(c.nearbySeat(), undefined)
  assert.ok(c.p.equals(start))
  assert.ok(mid.distanceTo(start) > 0.05 && mid.distanceTo(seat) > 0.05)
  assert.ok(c.viewPosition.distanceTo(seat) < 0.001)
  assert.ok(Math.abs(root.rotation.y - seat.yaw) < 0.01)
  assert.ok(c.boom.aimY > p.y + 1 && c.boom.aimY < p.y + 1.33)
  assert.notDeepEqual(c.playerPose(), pose)
  c.keys.add('KeyW')
  c.turn(300, -60)
  tick(24)
  assert.ok(c.p.equals(start))
  assert.equal(c.jump(), false)
  assert.equal(c.takeLift(-6), false)
  assert.ok(!c.step(1,0))
  c.reset()
  assert.equal(c.seated, seat, 'blur and paused menus do not abandon the chair')
  assert.ok(c.toggleSeat())
  tick(60)
  assert.ok(!c.seated)
  assert.ok(c.running)
  assert.ok(c.p.equals(start) && c.viewPosition.equals(start))
  assert.ok(w.paid(c.p) && w.walkY(c.p.x, c.p.y, c.p.z) === p.y)
  assert.ok(guide(pin('track1'))(c.p).every(w.paid))
  assert.ok(c.toggleSeat())
  tick(40)
  here(c, w.start)
  assert.ok(!c.seated && c.p.distanceTo(w.start) < 0.001)
  assert.equal(c.nearbySeat(), undefined)
})

test('The seated shoulder rig clears padded headrests and stays inside the Platform 11 glazing', async (t) => {
  const { waitingRoom11: room, waitingSeats } = await import('../../../src/stations/osaka/rail/waitingRoomLayout.ts')
  const root = new Group(), cam = new PerspectiveCamera()
  const c = await controller({root, animate() {}}, cam, w)
  t.after(c.dispose)
  for (const seat of waitingSeats) {
    here(c, seat.stand)
    assert.ok(c.toggleSeat())
    for (const angle of [Math.PI / 2, 0, -Math.PI / 2, Math.PI]) {
      c.turn((angle - c.yaw)/0.0028, 0)
      for (let i = 0; i < 56; ++i) c.frame(1/60, i/60)
      const { x, y, z } = cam.position
      assert.ok(x > room.x0 && x < room.x1 && z > room.z0 && z < room.z1)
      assert.ok(y > room.y + 1.16 && y < room.y + room.height)
      const along = angle === Math.PI/2 ? seat.x - room.x0 : angle === -Math.PI/2 ? room.x1 - seat.x : 0
      if (along > 3) assert.ok(root.visible && cam.position.distanceTo(seat) > 2, seat.id)
    }
  }
})

test('A seated view stays inside the restaurant when the automatic glass door closes',async()=>{
  const {seatView}=await import('../../../src/core/seating.ts')
  const {piccolo,goemon,eastDiningDoors}=await import('../../../src/stations/osaka/station/eastDiningLayout.ts')
  const {parfait,deli,cafeDoors}=await import('../../../src/stations/osaka/station/courtDiningLayout.ts')
  const {menyaSeats,menyaDoor}=await import('../../../src/stations/osaka/station/menyaLayout.ts')
  for (const [chairs,door] of [
    [piccolo.seats,eastDiningDoors[1]],[goemon.seats,eastDiningDoors[0]],
    [menyaSeats,menyaDoor],[parfait.seats,cafeDoors[1]],[deli.seats.filter(s=>s.z>9),cafeDoors[0]],
  ]) {
    let examples=0
    for(const seat of chairs){
      for(const du of [-.53,0,.53]){
        const v={x:door.x-seat.x+du*Math.cos(door.yaw),z:door.z-seat.z-du*Math.sin(door.yaw)}
        const d=Math.hypot(v.x,v.z)
        if (d>4.65)continue
        const eye={...seat,y:seat.height+0.842}
        const length=seatView(seat,eye,{x:v.x/d,y:0,z:v.z/d},4.85)
        assert.ok(length>0.15 && length < d-0.15,seat.id+' camera '+length+' through door at '+d)
        examples++
      }
    }
    assert.ok(examples,door.id)
  }
})

test('Cafe guests step around the back of a window chair, then retrace the arc to the same aisle',async t=>{
  const { northCourtSeats }=await import('../../../src/stations/osaka/station/courtDiningLayout.ts')
  const c=await controller({root:new Group(),animate(){}},new PerspectiveCamera(),w)
  t.after(c.dispose)
  const offsets=(p,s)=>{
    const dx=p.x-s.x, dz=p.z-s.z
    return [dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw),dx*Math.sin(s.yaw)+dz*Math.cos(s.yaw)]
  }
  const chairs=northCourtSeats.filter(s=>offsets(s.stand,s)[1] < -0.71)
  assert.equal(chairs.length,19)
  for(const s of chairs) {
    here(c,s.stand)
    for(const sit of [true,false]) {
      assert.ok(c.toggleSeat(),s.id)
      let passed=false
      for(let i=0;i<112;i++){
        c.frame(1/120,i/120)
        const p=c.viewPosition
        const [u,v]=offsets(p,s)
        if(v < -0.141 && v > -0.301){
          assert.ok(Math.abs(u)>0.28 && Math.abs(u)<0.426,s.id+' crossed its back: '+[u,v])
          passed=true
        }
        for(const other of chairs) {
          const [dx,dz]=offsets(p,other)
          assert.ok(Math.abs(dx)>0.254 || Math.abs(dz+0.219)>0.054,'back of '+other.id)
        }
      }
      assert.ok(passed)
      assert.ok(c.viewPosition.distanceTo(sit?s:s.stand)<0.001)
    }
  }
})


test('Central, West, Umekita and both Station Booths have seats reached from the same ticket zone',async t=>{
  const {seatAt}=await import('../../../src/core/seating.ts')
  const { hallSeats }=await import('../../../src/stations/osaka/station/hallSeating.ts')
  const guide=await makeGuide(w,read)
  t.after(guide.dispose)
  const ids=["midoPaidBenchWestN","midoPaidBenchWestS","midoPaidBenchNorth","centralPaidBenchN","centralPaidBenchMidN","centralPaidBenchS","centralPaidBenchE","westPaidBenchN","westPaidBenchMidS","westPaidBenchS","umekitaWestSeats","umekitaLaboSeats","umekitaBenchNorth","umekitaBenchSouth","umekitaBooth1","umekitaBooth2"]
  for (const id of ids) {
    const p=pin(id)
    assert.ok(p?.arrival,id)
    assert.equal(w.zone(p).id,p.id)
    assert.ok(seatAt(w,p),id)
    const path=guide(p)(w.start)
    assert.ok(path.length && atDestination(w,path.at(-1),p))
    const num=path.slice(1).filter((q,i)=>w.paid(q)!==w.paid(path[i])).length
    assert.equal(num,Number(w.paid(p)))
  }
  assert.ok(hallSeats.length>=89)
  for (const s of hallSeats) {
    assert.ok(w.seats.includes(s))
    assert.equal(w.walkY(s.stand.x,s.y,s.stand.z,0.36),s.y,s.id)
    assert.equal(w.paid(s),w.paid(s.stand),s.id)
    assert.equal(w.walkY(s.x,s.y,s.z,0.05),undefined,s.id)
    assert.equal(seatAt(w,s.stand),s,s.id)
    assert.ok(ids.includes(w.zone(s.stand).id),s.id)
  }
})

test('An aisle destination remains selectable after the guide projects it onto the baked mesh', async (t) => {
  const { seatAt } = await import('../../../src/core/seating.ts')
  const { laboExhibit } = await import('../../../src/stations/osaka/station/laboExhibit.ts')
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const misses = []
  for (const seat of w.seats) {
    if (seat.occupied) continue
    const { stand, id } = seat
    const inbound = guide(stand)(w.start)
    const end = inbound.at(-1)
    if (!end || seatAt(w, end) !== seat || laboExhibit.at(end)) misses.push(id + ' arrival')
    if (seatAt(w, stand) !== seat || !guide(w.start)(stand).length) misses.push(id + ' return')
    if (w.paid(w.zone(stand)) !== w.paid(seat)) misses.push(id + ' zone')
  }
  assert.deepEqual(misses, [])
})

test('Every open platform bench has its own pin and a reachable standing point for every cushion', async (t) => {
  const { seatAt } = await import('../../../src/core/seating.ts')
  const { platformFixtures } = await import('../../../src/stations/osaka/rail/railProfiles.ts')
  const { platformBenches } = await import('../../../src/stations/osaka/rail/platformAmenitiesLayout.ts')
  const { platformSeats, benchStops } = await import('../../../src/stations/osaka/rail/platformSeating.ts')
  assert.equal(benchStops.size, platformFixtures.length + platformBenches.length)
  assert.equal(platformSeats.length, benchStops.size * 8)
  assert.equal(new Set(platformSeats.map((s) => s.id)).size, platformSeats.length)
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [id, n] of benchStops) {
    const bench = pin(id)
    assert.ok(bench?.arrival && w.paid(bench) && w.zone(bench) === bench, id)
    const stops = w.departures(bench, 0, 'en')
    const island = n === 11 ? [n] : [n, n+1]
    assert.ok(stops?.rows.length)
    assert.deepEqual(new Set(stops.rows.map((s) => s.track)), new Set(island.map((k) => 'Tr. ' + k)), id)
    assert.ok(seatAt(w, bench), id)
    for (const track of island) {
      const p = pin('track' + track)
      for (const path of [guide(bench)(p), guide(p)(bench)])
        assert.ok(path.length && path.every((q) => q.y === bench.y && w.paid(q)), id + ' from ' + track)
    }
  }
  for (const s of platformSeats) {
    const a = s.stand
    assert.equal(w.walkY(a.x, a.y, a.z, 0.36), a.y, s.id)
    assert.ok(w.paid(a))
    assert.equal(seatAt(w, a), s, s.id)
    assert.equal(seatAt(w, { ...a, y: a.y + 0.2 }), undefined)
    assert.ok(w.walkY(s.x, s.y, s.z, 0.15) === undefined, 'seat is not a walkable shortcut')
  }
})

test('Seat approach is local to its aisle, not through glass, a gate line or the deck above', async () => {
  const { seatAt } = await import('../../../src/core/seating.ts')
  const stand = { x: 0, y: 0, z: 0.85 }
  const seat = { id: 'test', x: 0, y: 0, z: 0, stand, height: 0.48, yaw: 0 }
  const world = { seats: [seat], paid: () => false, walkY: () => 0, lifts: [] }
  assert.equal(seatAt(world, stand), seat)
  assert.equal(seatAt(world, { ...stand, y: 6 }), undefined)
  assert.equal(seatAt(world, { ...stand, z: -0.81 }), undefined)
  const p = { ...stand, x: 0.5 }
  assert.equal(seatAt({ ...world, walkY: (x) => x > 0.16 && x < 0.29 ? undefined : 0 }, p), undefined)
  assert.equal(seatAt({ ...world, paid: (q) => q.x > 0.32 }, p), undefined)
  assert.equal(seatAt({ ...world, seats: [{ ...seat, occupied: true }] }, stand), undefined)
})

test('Sitting next to a call box shows the seats and departure board, then restores the exact origin', async (t) => {
  const device = pin('emg_fix_5_80')
  const c = await controller({root:new Group(), animate() {}}, new PerspectiveCamera(), w)
  t.after(c.dispose)
  here(c,device)
  assert.equal(w.zone(c.placePoint),device)
  assert.ok(c.toggleSeat())
  for (let i=0; i<60; ++i) c.frame(1/60, i/60)
  assert.equal(w.zone(c.p),device)
  const bench = w.zone(c.placePoint)
  assert.equal(bench,pin('columnSeats_5_80'))
  assert.ok(w.departures(bench, 60, 'en')?.rows.length)
  c.toggleSeat()
  for (let i=0; i<60; ++i) c.frame(1/60, 1+i/60)
  assert.equal(w.zone(c.placePoint),device)
})

test('Every pair has legroom between cushions, without the plinth cutting across shoes or calves', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const { Raycaster, Scene, Vector3 } = await import('three')
  const scene = new Scene()
  const tick = transport(scene)
  for (const id of ['bench_1_br', 'columnSeats_5_80']) {
    const bench = pin(id)
    tick(0,bench)
    scene.updateMatrixWorld(true)
    const solids = []
    scene.traverseVisible((o) => {
      if (o.isInstancedMesh && o.geometry.type === 'BoxGeometry') solids.push(o)
    })
    const seats = w.seats.filter(s => s.id.startsWith(id+':'))
    assert.equal(seats.length, 8)
    for (const s of seats) {
      for (const reach of [0.32,0.4,0.48]) {
        const a = new Vector3(s.x + reach*Math.sin(s.yaw),s.y+0.38,s.z+reach*Math.cos(s.yaw))
        const hit = new Raycaster(a, new Vector3(0,-1,0), 0, 0.348).intersectObjects(solids,false)
        assert.equal(hit.length,0,s.id+' forward '+reach)
      }
    }
  }
})
