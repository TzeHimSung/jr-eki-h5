import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { searchRank } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'
import { contains, inArrival } from '../../../src/core/world.ts'
import {
  eastDiningBounds, eastDiningDoors, eastDiningPlan, eastDiningSeats, eastDiningStaff, eastDiningViews,
} from '../../../src/stations/osaka/station/eastDiningLayout.ts'

const { x0, x1, z0, z1 } = eastDiningBounds
const { fixtures, pins } = eastDiningPlan
const open = (x, z, radius = 0.36) => !fixtures.some(f => contains(f, x, z, radius))
const stops = (x, z, y = 0) => pins.filter(p => inArrival({ x, y, z }, p.arrival)).map(p => p.id)

test('Central Court 22, 21 and 20: only the two dining rooms open west, never through the JR wall', () => {
  assert.deepEqual(eastDiningBounds, { x0:53.01, x1:61.797, z0:15.916, z1:42.214, y:0 })
  assert.equal(eastDiningPlan.areas.length + eastDiningPlan.ramps.length, 0)
  for (const r of fixtures) {
    assert.ok(r.x0 >= x0 && r.x1 <= x1 && r.z0 >= z0 && r.z1 <= z1)
    assert.ok(r.y === 0 && r.height > 0 && r.height <= 4.17)
  }
  const [pasta, curry] = eastDiningDoors
  assert.equal(eastDiningDoors.length, 2)
  assert.ok(26 < pasta.z && pasta.z < 29 && 32 < curry.z && curry.z < 35)
  for (const door of eastDiningDoors) {
    assert.equal(door.yaw, -Math.PI / 2)
    for (let x = x0 - 1.2; x < door.x + 1.1; x += 0.04) assert.ok(open(x, door.z, 0.66))
    assert.deepEqual(stops(x0 - 0.68, door.z), [])
  }
  for (let z = z0 + 0.01; z < z1; z += 0.057) {
    assert.ok(!open(x1 - 0.07, z, 0))
    assert.equal(open(x0 + 0.12, z, 0), eastDiningDoors.some(d => Math.abs(z - d.z) < d.width / 2))
  }
  for (let x = x0 + 0.01; x < x1; x += 0.057)
    for (const z of [z0 + 0.08, 18, 30.1, z1 - 0.08]) assert.ok(!open(x, z, 0))
  for (const [name, x, y, z] of eastDiningViews) assert.ok(y === 0 && open(x, z), name)
})

test('Trilingual destinations distinguish the two counters, restaurant visits and Goemon checkout', () => {
  const names = {
    centralDelicius: ['Delicius', 'デリチュース', '芝士蛋糕'],
    centralGoemon: ['Goemon', '洋麺屋五右衛門', '五右卫门'],
    centralGoemonCheckout: ['Goemon checkout', '五右衛門 レジ', '五右卫门收银台'],
    centralPiccolo: ['Piccolo', 'ピッコロ', '皮科洛咖喱'],
    centralPiccoloTakeout: ['Piccolo takeout', 'ピッコロ テイクアウト', '皮科洛外带'],
  }
  assert.deepEqual(pins.map(p => p.id).sort(), Object.keys(names).sort())
  for (const p of pins) {
    assert.ok(open(p.x, p.z, 0.66), p.id)
    assert.deepEqual(stops(p.x, p.z), [p.id])
    assert.deepEqual(stops(p.x, p.z, 6), [])
    for (const name of [p.name.en, p.name['zh-CN'], p.jp, ...names[p.id]]) {
      const term = name.normalize('NFKC').toLowerCase()
      assert.deepEqual(pins.filter(q => searchRank(q, term) === 0), [p], name)
    }
  }
  assert.deepEqual(stops(52.01, 17.96), ['centralDelicius'])
  assert.deepEqual(stops(52.01, 35.59), ['centralPiccoloTakeout'])
  assert.deepEqual(stops(54.6, 27.45), ['centralGoemon'])
  assert.deepEqual(stops(56.47, 27.89), ['centralGoemonCheckout'])
  assert.deepEqual(stops(54.63, 33.86), ['centralPiccolo'])
  assert.ok(eastDiningStaff.length >= 4)
  for (const s of eastDiningStaff) {
    assert.equal(s.role, 'food')
    assert.ok(!open(s.x, s.z, 0))
    assert.deepEqual(stops(s.x, s.z), [])
  }
})

test('All table and counter seats connect back to the west doors via a 1.32 m clear aisle', () => {
  const world = { seats:eastDiningSeats, lifts:[], paid:() => false, walkY:(x,y,z,r) => open(x,z,r) ? y : undefined }
  const free = new Set()
  // A 5 cm lattice starts in the public passage. A seat's return point
  // need not lie on the centreline, but it must adjoin one directly.
  const cell = (i, j) => i * 1000 + j
  for (let i = 0; 52 + i / 20 < x1; i++) for (let j = 0; 16 + j / 20 < z1; j++) {
    const x = 52 + i / 20, z = 16 + j / 20
    if (open(x, z, 0.66)) free.add(cell(i, j))
    if (x > 53.6 && open(x,z)) assert.equal(stops(x,z).length, 1, 'arrival at ' + [x,z])
  }
  const queue = [0]
  free.delete(0)
  for (const k of queue) for (const step of [-1,1,-1000,1000]) if (free.delete(k+step)) queue.push(k+step)
  const aisles = new Set(queue)
  assert.equal(new Set(eastDiningSeats.map(s => s.id)).size, 77)
  for (const [name, count] of [['centralGoemon',35], ['centralPiccolo',42]]) {
    const seats = eastDiningSeats.filter(s => s.id.startsWith(name + ':'))
    assert.equal(seats.length, count)
    for (const s of seats) {
      assert.ok(!open(s.x, s.z, 0))
      const { x, z } = s.stand
      assert.ok(open(x,z,0.4), s.id)
      assert.deepEqual(stops(x,z), [name])
      assert.equal(seatAt(world, s.stand), s)
      const i = Math.round((x - 52) * 20), j = Math.round((z - 16) * 20)
      let connected = false
      for (let d = -7; d <= 7; d++)
        if (aisles.has(cell(i + d,j)) || aisles.has(cell(i,j + d))) connected = true
      assert.ok(connected, 'no return aisle at ' + s.id)
    }
  }
})

test('West-facing cases, sliding doors, staff clearances and seat heights match their fixtures', async t => {
  const words = []
  const ctx = new Proxy({ fillText(s) { words.push(s) } }, { get:(o,k) => o[k] ?? (() => ctx) })
  const prior = globalThis.document
  t.after(() => { if (prior) globalThis.document = prior; else delete globalThis.document })
  globalThis.document = { createElement:() => ({ getContext:() => ctx }) }
  const { eastDiningArt } = await import('../../../src/stations/osaka/station/eastDiningArt.ts')
  const scene = new Scene()
  const update = eastDiningArt(scene)
  const ray = (x,y,z,dx,dy,dz,len) =>
    new Raycaster(new Vector3(x,y,z), new Vector3(dx,dy,dz), 0, len).intersectObject(scene)
  const move = (x,y,z) => {
    update({ x,y,z }, 8)
    scene.updateMatrixWorld(true)
    const { min,max } = new Box3().setFromObject(scene)
    assert.ok(min.x >= x0 && min.y >= 0 && min.z >= z0, min.toArray().join())
    assert.ok(max.x <= x1 && Math.abs(max.y-4.17) < 0.0005 && max.z <= z1, max.toArray().join())
  }
  for (const d of eastDiningDoors) {
    const leaf = scene.getObjectByName(d.id + ' automatic door')
    assert.ok(leaf)
    for (const [x,y] of [[49.5,0], [d.x,6]]) {
      move(x,y,d.z)
      assert.ok(ray(x0-0.5,1.53,d.z+0.27,1,0,0,1.2)[0]?.object.material.transparent)
    }
    for (const side of [-1,1]) {
      move(d.x+side*0.58, 0, d.z)
      for (const dy of [0.32,1.035,1.54,2.13]) for (const dz of [-0.69,0,0.69])
        assert.equal(ray(x0-0.7,dy,d.z+dz,1,0,0,2.37).length, 0, 'door ' + [d.id,side,dy,dz])
      for (const slider of leaf.children.filter(o => o.userData.slideOpenX !== undefined))
        assert.equal(slider.position.x, slider.userData.slideOpenX)
    }
  }
  const floors = new Set()
  for (const p of pins.filter(p => p.x > x0)) {
    const floor = ray(p.x,0.4,p.z,0,-1,0,0.45)[0]
    assert.ok(Math.abs(floor.point.y - 0.026) < 0.0005)
    floors.add(floor.object.material.map)
    assert.ok(ray(p.x,1.4,p.z,0,1,0,2.78).length)
  }
  assert.equal(floors.size, 2, 'Goemon dark wood and Piccolo light tile')
  for (const z of [17.32,18.68,21.55,22.83]) {
    assert.ok(ray(52.55,1.06,z,1,0,0,1.25).some(hit => hit.object.material.transparent), 'case at ' + z)
    assert.ok(ray(52.55,0.38,z,1,0,0,1.25).length)
  }
  for (const z of [17.96,22.2,27.45,33.86,35.59]) {
    const m = ray(52.55,3.08,z,1,0,0,1.2)[0]?.object.material
    assert.ok(m?.map && m.isMeshBasicMaterial, 'visible sign at ' + z)
  }
  for (const y of [0.71,1,1.61]) {
    const banner = ray(52.55,y,26.17,1,0,0,1.2)[0]?.object.material
    assert.ok(banner?.map && banner.isMeshBasicMaterial, 'stone base hides Goemon curtain at ' + y)
  }
  for (const z of [19.93,24.312,30.1,36.32,42.119])
    assert.ok(ray(52.55,1.52,z,1,0,0,0.92).length, 'unsealed frontage at ' + z)
  for (let z = z0 + 0.06; z < z1; z += 0.367)
    assert.ok(ray(x1+0.3,1.52,z,-1,0,0,0.49).length, 'unsealed rear at ' + z)
  assert.ok(ray(52.55,0.75,35.59,1,0,0,1.25).length, 'takeaway window')
  assert.ok(ray(56.47,0.8,27.89,0,0,1,1.2).length, 'checkout counter')
  for (const s of eastDiningStaff) for (const y of [0.32,0.98,1.52]) {
    assert.equal(ray(s.x-0.226,y,s.z,1,0,0,0.452).length, 0)
    assert.equal(ray(s.x,y,s.z-0.226,0,0,1,0.452).length, 0)
  }
  for (const s of eastDiningSeats)
    assert.ok(Math.abs(ray(s.x,1.09,s.z,0,-1,0,0.88)[0].point.y - s.height) < 0.003, s.id)
  for (const word of ['Delicius','洋麺屋','五右衛門','お会計','piccolo','ピッコロ','TAKE OUT'])
    assert.ok(words.some(w => w.includes(word)), word)
  // Ignore floor shadows and the operable leaves. Fixed stock and chair
  // backs must stay inside their own collision outlines, including trim.
  const point = new Vector3(), matrix = new Matrix4()
  scene.traverse(mesh => {
    if (!mesh.isInstancedMesh || mesh.material.transparent || mesh.parent.userData.slideOpenX !== undefined) return
    const positions = mesh.geometry.attributes.position
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i,matrix)
      matrix.premultiply(mesh.matrixWorld)
      for (let j = 0; j < positions.count; j++) {
        point.fromBufferAttribute(positions,j).applyMatrix4(matrix)
        if (point.y > 0.05 && point.y < 2.15 && open(point.x,point.z,0.018))
          assert.fail('intrusion at ' + point.toArray())
      }
    }
  })
})
