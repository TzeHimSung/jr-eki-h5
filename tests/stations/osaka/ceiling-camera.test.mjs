import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { controller } from '../../../src/core/controller.ts'
import { rampPoint } from '../../../src/core/world.ts'
import { marketPlan } from '../../../src/stations/osaka/districts/east/hankyuMarketLayout.ts'
import { foodPlan } from '../../../src/stations/osaka/districts/east/depachikaLayout.ts'
import { transfers } from '../../../src/stations/osaka/districts/underground/transferLayout.ts'
import * as station from '../../../src/stations/osaka/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const body = async (t) => {
  const camera = new PerspectiveCamera()
  const c = await controller({ root: new Group(), animate() {} }, camera, station)
  t.after(() => c.dispose())
  return { c, camera }
}

test('A high look-down view stays below the suspended ceiling, not merely below the next floor', async (t) => {
  const { camera, c } = await body(t)
  for (const [id, h] of [
    ['kimuraFruit', 4.08],
    ['hankyuMarket', 4.08],
    ['hanshinEast', 4.04],
    ['mixJuice', 4.04],
    ['hankyuFood', 3.85],
    ['sunStreet', 3.81],
    ['deliLoft', 2.51],
    ['expressCafe', 3.82],
    ['linksC', 3.41],
    ['linksA', 3.06],
    ['metroUmeda', 3.67],
    ['higashi', 3.77],
    ['southDining14', 3.5],
    ['southDining16', 4.38],
    ['capsules', 4.29],
  ]) {
    const { x, y, z } = station.places.find((p) => p.id === id)
    for (const a of [0, 1.57, 3.14, -1.57]) {
      c.warp(x, y, z, a)
      c.turn(0, 300)
      for (let i = 0; i < 90; i++) c.frame(1 / 60, i / 60)
      assert.ok(camera.position.y < y + h - 0.05, id + ' ' + JSON.stringify(camera.position))
    }
  }
})

test('Riding from the market to 1F does not put the camera through a ceiling or a well trim', async (t) => {
  const { camera, c } = await body(t)
  const scene = new Scene()
  const { hankyuMarket } = await import('../../../src/stations/osaka/districts/east/hankyuMarket.ts')
  const { depachika } = await import('../../../src/stations/osaka/districts/east/depachika.ts')
  hankyuMarket(scene)
  depachika(scene)
  scene.updateMatrixWorld(true)
  const ceilings = ['Hankyu B2 soffit', 'Hankyu B1 soffit'].map((name) => scene.getObjectByName(name))
  assert.ok(ceilings.every((g) => g?.children.length))
  const ray = new Raycaster()
  for (const r of [...marketPlan.ramps, ...foodPlan.ramps])
    for (const lane of [0, 0.75]) {
      const p = rampPoint(r, -0.9, lane * r.w)
      c.warp(p.x, r.from.y, p.z, Math.atan2(r.dx, -r.dz))
      c.keys.add('KeyW')
      for (let i = 0; i < 480; i++) {
        c.frame(1 / 60, i / 60)
        if (i % 6 && i !== 60) continue
        const target = new Vector3(c.p.x, c.p.y + 1.38, c.p.z)
        ray.far = camera.position.distanceTo(target) - 0.01
        ray.set(camera.position, target.sub(camera.position).normalize())
        const hit = ray.intersectObjects(ceilings, true)[0]
        assert.ok(!hit, JSON.stringify([r.from, lane, i, camera.position, hit?.point]))
        if (c.p.y >= r.to.y) break
      }
    }
})

test('A sloped camera can rise through the real ceiling cutout while changing storeys', async (t) => {
  const { camera, c } = await body(t)
  for (const r of [
    ...marketPlan.ramps,
    ...foodPlan.ramps,
    ...transfers.ramps.filter((r) => r.from.y === -12),
  ]) {
    const p = rampPoint(r, r.length * 0.67)
    c.warp(p.x, p.y, p.z, Math.atan2(r.dx, -r.dz))
    for (let j = 0; j < 20; j++) c.frame(1 / 60, j / 60)
    assert.ok(camera.position.distanceTo(c.p) > 2.35, JSON.stringify([p, camera.position]))
  }
})

test('Walking through the atrium and dining storeys keeps the sightline clear of the signs and curved soffit', async (t) => {
  const { c, camera } = await body(t)
  const { northRoof } = await import('../../../src/stations/osaka/districts/north/northRoofLayout.ts')
  const { upperDistrict } = await import('../../../src/stations/osaka/districts/north/northRoof.ts')
  const { station: building } = await import('../../../src/stations/osaka/station/station.ts')
  const { sunDecks } = await import('../../../src/stations/osaka/districts/south/sunLayout.ts')
  const { southTerraces } = await import('../../../src/stations/osaka/districts/south/sun.ts')
  const scene = new Scene(),
    view = upperDistrict(scene),
    tower = building(scene),
    southern = southTerraces(scene)
  scene.updateMatrixWorld(true)
  const ray = new Raycaster(),
    hits = []
  for (const r of [...northRoof.ramps, ...sunDecks.ramps])
    for (const d of [1, -1]) {
      const p = rampPoint(r, d > 0 ? -1.03 : r.length + 1.03, d * r.w * 0.5)
      c.warp(p.x, d > 0 ? r.from.y : r.to.y, p.z, Math.atan2(d * r.dx, -d * r.dz))
      c.keys.add('KeyW')
      for (let i = 0; i < 450; i++) {
        c.frame(1 / 30, i / 30)
        if (i % 5) continue
        view(i / 30, c.p)
        tower(i / 30, c.p)
        southern(i / 30, c.p)
        const target = c.p.clone().add(new Vector3(0, 1.38, 0))
        ray.far = camera.position.distanceTo(target) - 0.015
        ray.set(camera.position, target.sub(camera.position).normalize())
        const meshes = []
        scene.traverseVisible((o) => {
          if (o.isMesh && !o.material.transparent) meshes.push(o)
        })
        const obstruction = ray.intersectObjects(meshes, false)[0]
        if (obstruction) {
          hits.push([r.from.y, r.from.x, d, i, obstruction.point.toArray().map((n) => +n.toFixed(2))])
          break
        }
        if (c.p.y === (d === 1 ? r.to.y : r.from.y)) break
      }
    }
  assert.deepEqual(hits, [])
})

test('A high boom stops in front of the transom or sign where public passages meet', async (t) => {
  const { c, camera } = await body(t)
  const { upperDistrict } = await import('../../../src/stations/osaka/districts/north/northRoof.ts')
  const scene = new Scene(),
    tick = upperDistrict(scene)
  scene.updateMatrixWorld(true)
  for (const [x, y, z, yaw] of [
    [-66.2, 45, -93.33, Math.PI],
    [3, 26, -73.6, 1.57],
    [33, 39, -66, 1.57],
  ]) {
    c.warp(x, y, z, yaw)
    c.turn(0, (0.62 - 0.068) / 0.0025)
    for (let i = 0; i < 20; i++) c.frame(1 / 30, i / 30)
    tick(0, c.p)
    const meshes = []
    scene.traverseVisible((o) => {
      if (o.isMesh && !o.material.transparent) meshes.push(o)
    })
    const target = c.p.clone().add(new Vector3(0, 1.38, 0))
    const distance = target.distanceTo(camera.position)
    const ray = new Raycaster(camera.position, target.sub(camera.position).normalize(), 0, distance - 0.01)
    const hit = ray.intersectObjects(meshes, false)[0]
    assert.ok(!hit, JSON.stringify([c.p, hit?.point]))
    assert.ok(distance > 1.1)
  }
})

test('Clipped hedges on the observation terrace stay outside the view from the shoulder', async (t) => {
  const { camera, c } = await body(t)
  c.warp(46.07, 65, 110.62, 2.673)
  c.turn(0, (-0.028 - 0.068) / 0.0025)
  for (let i = 0; i < 40; i++) c.frame(1 / 60, i / 60)
  assert.ok(camera.position.z > 109.4, JSON.stringify(camera.position))
})

test('A steep camera on either side of the restaurant lift stays below the ceiling and in front of the LED wall', async (t) => {
  const { camera, c } = await body(t)
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const { southTerraces } = await import('../../../src/stations/osaka/districts/south/sun.ts')
  const { southLiftArt } = await import('../../../src/stations/osaka/lifts/southLiftArt.ts')
  const scene = new Scene(),
    gate = southGate(scene),
    roof = southTerraces(scene),
    lift = southLiftArt(scene)
  scene.updateMatrixWorld(true)
  const blocked = []
  for (const y of [0, 56, 65]) {
    const p = { x: 50.54, y, z: 67.64 }
    gate(p)
    roof(0, p)
    lift(0, p)
    const objects = []
    scene.traverseVisible((o) => {
      if (o.isMesh && !o.material.transparent) objects.push(o)
    })
    for (const x of [p.x - 1.64, p.x, p.x + 1.64])
      for (const z of [p.z, p.z + 1.12]) {
        for (const yaw of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
          for (const tilt of [0.41, 0.58, 0.84, 1.17]) {
            c.warp(x, y, z, yaw)
            c.turn(0, (tilt - 0.068) / 0.0025)
            for (let j = 0; j < 9; j++) c.frame(1 / 30, j / 30)
            const dir = c.p
              .clone()
              .add(new Vector3(0, 1.38, 0))
              .sub(camera.position)
            const ray = new Raycaster(camera.position, dir.clone().normalize(), 0, dir.length() - 0.01)
            const hit = ray.intersectObjects(objects, false)[0]
            if (hit) blocked.push([y, x, z, yaw, tilt, hit.point.toArray().map((a) => +a.toFixed(3))])
          }
        }
      }
  }
  assert.deepEqual(blocked, [])
})
