import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { landing, LiftRide } from '../../../src/core/lift.ts'
import { localPoint } from '../../../src/core/world.ts'
import { jrLifts } from '../../../src/stations/osaka/lifts/jrLiftLayout.ts'
import { westLifts } from '../../../src/stations/osaka/lifts/westLiftLayout.ts'
import { atriumLift } from '../../../src/stations/osaka/lifts/atriumLiftLayout.ts'
import { southGateBridgeLift } from '../../../src/stations/osaka/lifts/southGateBridgeLiftLayout.ts'
import { transferLifts } from '../../../src/stations/osaka/station/westTransferLayout.ts'
import { southExpress } from '../../../src/stations/osaka/districts/south/sunLayout.ts'
const ink = []
const ctx = new Proxy({ fillText: (s) => ink.push(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const mounts = async () => {
  const { stationLifts } = await import('../../../src/stations/osaka/lifts/jrLiftArt.ts')
  const scene = new T.Scene(),
    draw = stationLifts(scene)
  function update(p, s) {
    draw(0, p, s)
    scene.updateMatrixWorld(true)
  }
  const cabin = scene.getObjectByName('JR platform cabin'),
    south = scene.getObjectByName('South express cabin')
  return { scene, cabin, south, update }
}
function ray(root, b, y, u, h, from = 2.7, to = 0.64) {
  const s = b.shaft.sides[b.levels.indexOf(y)]
  const [x, z] = localPoint(b.x, b.z, b.shaft.yaw, u, s * from)
  const [X, Z] = localPoint(b.x, b.z, b.shaft.yaw, u, s * to)
  const origin = new T.Vector3(x, y + h, z),
    d = new T.Vector3(X, y + h, Z).sub(origin)
  const rc = new T.Raycaster(origin, d.clone().normalize(), 0, d.length())
  rc.layers.enableAll()
  return rc.intersectObject(root)[0]
}
const portal = (scene, b, y) => scene.getObjectByName('JR lift ' + b.ref + ' ' + y)
const allJR = [...jrLifts, ...westLifts, ...transferLifts]
test('Hall lanterns clear the door heads and grooved sills finish 8 mm above each landing', async () => {
  const { scene, update } = await mounts()
  for (const [bank, name, height] of [
    [jrLifts[4], 'JR lift O 3', 2.28],
    [atriumLift, 'Atrium observation lift 1F', 2.38],
    [southGateBridgeLift, 'South Gate Bridge lift 3H', 2.38],
  ]) {
    const g = scene.getObjectByName(name)
    const y = g.position.y
    update(landing(bank, y))
    const lamp = ray(g, bank, y, 0, height, bank.shaft.depth / 2 + 0.6)
    assert.ok(lamp?.object.material.map?.isCanvasTexture && lamp.object.material.userData.reactive, name)
    const heights = new Set()
    for (let i = 0; i < 90; ++i) {
      const start = g.localToWorld(new T.Vector3(0, 0.08, bank.shaft.depth / 2 + i * 0.001))
      const [top] = new T.Raycaster(start, new T.Vector3(0, -1, 0), 0, 0.08).intersectObject(g)
      assert.ok(top, name)
      heights.add(Math.round((top.point.y - y) * 1000))
    }
    assert.equal(Math.max(...heights), 8, name)
    assert.ok(Math.min(...heights) > 0 && heights.size > 1, name)
  }
})

test('JR platform and passage lifts have a solid rear return, a signed header and a level waiting pad', async () => {
  const { scene, update, cabin, south } = await mounts()
  for (const b of allJR)
    for (const y of b.levels) {
      update(landing(b, y))
      assert.ok(!cabin.visible && !south.visible)
      const g = portal(scene, b, y)
      assert.ok(g?.visible)
      for (const u of [-0.42, -0.18, -0.00014, 0, 0.00014, 0.19, 0.42]) {
        for (const h of [0.39, 1.04, 1.51, 2.067]) {
          const front = ray(g, b, y, u, h),
            rear = ray(g, b, y, u, h, -2.43, -0.698)
          assert.ok(front && front.distance < 1.388, JSON.stringify([b.ref, y, u, h]))
          assert.ok(rear && rear.distance < 1.21, JSON.stringify([b.ref, y, u, h]))
        }
      }
      const header = ray(g, b, y, 0, 2.427)
      assert.ok(header?.object.material.map?.isCanvasTexture, JSON.stringify([b.ref, y, header?.point]))
      const p = landing(b, y)
      const rc = new T.Raycaster(new T.Vector3(p.x, y + 0.32, p.z), new T.Vector3(0, -1, 0), 0.04, 0.31)
      assert.ok(rc.intersectObject(g).length, g.name)
      assert.ok(!ink.includes(b.ref), 'diagram letters are not on the station sign')
    }
  update({ x: -360, y: 0, z: 520 })
  assert.ok(allJR.every((b) => b.levels.every((y) => !portal(scene, b, y).visible)))
  for (const b of transferLifts) for (const label of b.signs) assert.ok(ink.includes(label), label)
})
test('A docked platform car and only its active landing open on the correct side of the shaft', async () => {
  const { scene, update, cabin, south } = await mounts()
  for (const b of allJR)
    for (const from of b.levels)
      for (const to of b.levels) {
        if (from === to) continue
        const s = new LiftRide(b, landing(b, from), to)
        s.advance(1.068)
        for (const y of [from, to]) {
          if (y === to) s.advance(4.16 + 1.36 + Math.abs(to - from) / 7.3)
          update(s, s)
          assert.ok(cabin.visible && !south.visible && s.open > 0.99)
          const g = portal(scene, b, y)
          for (const u of [-0.501, 0, 0.501]) {
            for (const h of [0.118, 1.55, 2.127]) {
              for (const item of [cabin, g]) {
                const hit = ray(item, b, y, u, h)
                assert.ok(!hit, JSON.stringify([b.ref, y, u, h, item.name, hit?.point]))
              }
              assert.ok(ray(cabin, b, y, u, h, -2.54, -0.65))
            }
          }
          for (const z of b.levels) if (z !== y) assert.ok(ray(portal(scene, b, z), b, z, 0.2, 1.53))
        }
      }
})
test('Switching lift families keeps exactly one moving cabin on the isolated layer, with the served floor in view', async () => {
  const { scene, update, cabin, south } = await mounts()
  for (const b of [jrLifts[4], southExpress, ...transferLifts, jrLifts[5]]) {
    const ride = new LiftRide(b, landing(b, b.levels[0]), b.levels.at(-1))
    ride.advance(4.71)
    update(ride, ride)
    assert.ok(ride.moving && ride.open === 0)
    const current = b === southExpress ? south : cabin
    assert.ok(current.visible)
    assert.ok(!(b === southExpress ? cabin : south).visible)
    let count = 0
    current.traverseVisible((o) => {
      if (o.isMesh) {
        count++
        assert.equal(o.layers.mask, 2)
      }
    })
    assert.ok(count > 4)
    if (b !== southExpress) {
      assert.ok(current.position.distanceTo(new T.Vector3(b.x, ride.y, b.z)) < 0.001)
      const rc = new T.Raycaster(
        new T.Vector3(ride.x, ride.y + 1.55, ride.z),
        new T.Vector3(Math.sin(ride.yaw), 0, -Math.cos(ride.yaw)),
        0,
        1.495,
      )
      rc.layers.set(1)
      assert.ok(rc.intersectObject(current)[0])
    }
  }
  update(landing(jrLifts[0], 0))
  assert.ok(!scene.getObjectByName('JR platform cabin').visible)
})

test('Overhead views see a closed shaft on every served level with a clear lintel at the waiting marker', async () => {
  const { scene, update } = await mounts()
  let stops = 0
  for (const b of allJR)
    for (const y of b.levels) {
      stops++
      const p = landing(b, y)
      update(p)
      const g = portal(scene, b, y)
      const roof = y + (y === 6 ? 3.658 : y === 3 ? 2.636 : y === -12 ? 4.62 : b.levels.includes(3) ? 2.82 : 4.051)
      const rc = new T.Raycaster()
      for (const u of [-0.94, 0, 0.98])
        for (const v of [-1.21, 0, 1.29]) {
          const [x, z] = localPoint(b.x, b.z, b.shaft.yaw, u, v)
          rc.set(new T.Vector3(x, roof + 0.375, z), new T.Vector3(0, -1, 0))
          const h = rc.intersectObject(g)[0]
          assert.ok(Math.abs(h?.point.y - roof) < 0.033, JSON.stringify([b.ref, y, u, v, h?.point]))
        }
      rc.set(new T.Vector3(p.x, y + 1.7, p.z), new T.Vector3(0, 1, 0))
      assert.equal(rc.intersectObject(g).length, 0, g.name)
    }
  assert.equal(stops, 33)
})
