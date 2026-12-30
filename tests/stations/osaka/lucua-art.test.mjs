import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, Raycaster, PerspectiveCamera, Group, MeshStandardMaterial } from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { lucua, lucuaDoors } from '../../../src/stations/osaka/districts/north/lucuaLayout.ts'
import { rampPoint, along, beltCenter } from '../../../src/core/world.ts'
import { controller } from '../../../src/core/controller.ts'
import { cameraClip } from '../../../src/core/cameraClip.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { ground } = await import('../../../src/stations/osaka/station/environment.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const { preparePosters } = await import('../../../src/stations/osaka/signage/posters.ts')
const { storefronts } = await import('../../../src/stations/osaka/districts/interiors/shops.ts')
const scene = new Scene(),
  meshes = []
preparePosters()
const display = halls(scene),
  rail = transport(scene)
const updateStation = station(scene)
function approachDoor(x,z) {
  updateStation(0, {x,y:0,z})
  scene.updateMatrixWorld(true)
}
ground(scene, new MeshStandardMaterial())
storefronts(scene)
async function build() {
  const { lucuaArt } = await import('../../../src/stations/osaka/districts/north/lucua.ts')
  const show = lucuaArt(scene)
  scene.traverse((o) => {
    if (o.isMesh) meshes.push(o)
  })
  scene.updateMatrixWorld(true)
  return show
}
let view
const fixtures = async () => (view ??= await build())
function ray(start, dir, len) {
  return new Raycaster(new Vector3(...start), new Vector3(...dir), 0, len)
    .intersectObjects(meshes, false)
    .filter((h) => !h.object.material.transparent)
}

test('Each entrance is visible from the JR passage, with light lettering above and open headroom through the glass', async () => {
  await fixtures()
  for (const [left, right] of lucuaDoors) {
    const x = (left + right) / 2
    approachDoor(x,-68.9)
    const header = ray([x, 3.413, -65.27], [0, 0, -1], 5.4)[0]
    assert.equal(header?.object.material.name, 'LUCUA doorway', JSON.stringify(header?.point))
    for (const d of [-0.9, 0, 0.9])
      for (const h of [0.6, 1.189, 1.97]) {
        const r = new Raycaster(new Vector3(x + d, h, -64.29), new Vector3(0, 0, -1), 0, 11.16)
        assert.equal(r.intersectObjects(meshes, false).length, 0, [x, d, h].join())
      }
  }
})

test('Isolated soffit slots line up with both openings; only glass flanks the landing and there is no daylight through the bus ceiling', async () => {
  await fixtures()
  for (const r of lucua.ramps) {
    for (const u of [4.12, 7.94, 10.38]) {
      for (const d of [-0.84, -0.48, 0.48, 0.84]) {
        const p = rampPoint(r, u, d * r.w)
        const hits = ray([p.x, p.y + 1.392, p.z], [0, 1, 0], Math.max(0.8, 6.23 - (p.y + 1.392)))
        assert.ok(!hits.length, JSON.stringify([r.from, p, hits[0]?.point]))
      }
      const p = rampPoint(r, u)
      for (const s of [-1, 1]) {
        const edge = ray([p.x, 2.74, p.z + s * (r.w + 0.396)], [0, 1, 0], 1.57)
        assert.ok(edge.length, JSON.stringify([p, s]))
      }
    }
  }
  for (const z of [-81.76, -75.22, -68.16, -65.249])
    for (let x = 22.07; x < 107; x += 3.125)
      assert.ok(ray([x, 3.51, z], [0, 1, 0], 0.91).length, [x, z].join())
})

test('Both approaches have an unobstructed route at standing height and neither belt carries passengers through a sign', async () => {
  await fixtures()
  for (const r of lucua.ramps)
    for (const dir of [-1, 1]) {
      for (const h of [0.561, 1.14, 1.59, 1.979]) {
        for (const d of [-0.23, 0, 0.23]) {
          const lane = beltCenter(r, dir) + d
          const eyes = (t) => {
            const p = rampPoint(r, t, lane)
            return new Vector3(p.x, Math.min(6, Math.max(0, p.y)) + h, p.z)
          }
          for (const [t, next] of [
            [-1.523, 0],
            [0, r.length],
            [r.length, r.length + 1.523],
          ]) {
            const start = eyes(t),
              stroke = eyes(next).sub(start)
            const hit = ray(start.toArray(), stroke.clone().normalize().toArray(), stroke.length())[0]
            assert.ok(!hit, JSON.stringify([r.from, h, dir, d, t, hit?.point]))
          }
        }
      }
    }
})

test('A rider sees the same building throughout the 1F-2F transfer, with the shoulder camera clear after stepping off', async (t) => {
  const show = await fixtures()
  const cast = cameraClip(scene)
  const cam = new PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    root = new Group()
  const c = await controller({ root, animate() {} }, cam, w)
  t.after(() => c.dispose())
  for (const r of lucua.ramps)
    for (const d of [-1, 1]) {
      const origin = rampPoint(r, d > 0 ? -1 : r.length + 1, beltCenter(r, d))
      c.warp(origin.x, d > 0 ? 0 : 6, origin.z, Math.atan2(d * r.dx, -d * r.dz))
      c.keys.add('KeyW')
      let arrived = false
      for (let i = 0; i < 250; i++) {
        c.frame(1 / 30, i / 30)
        show(c.p)
        display(i / 30, c.p)
        rail(i / 30, c.p)
        c.constrainCamera(cast)
        assert.equal(scene.getObjectByName('LUCUA East shops')?.visible, true)
        assert.equal(scene.getObjectByName('LUCUA East gallery')?.visible, true)
        assert.ok(root.visible, JSON.stringify([r.from, d, c.p, cam.position]))
        if (d * (along(r, c.p.x, c.p.z) - (d > 0 ? r.length : 0)) > 0.87) {
          arrived = true
          break
        }
      }
      c.keys.clear()
      assert.ok(arrived, JSON.stringify(c.p))
    }
  show({ x: -355, y: 6, z: 64 })
  assert.equal(scene.getObjectByName('LUCUA East shops').visible, false)
})

test('The hanging JR blades leave the doorway and all three southern shop names visible straight on', async () => {
  await fixtures()
  for (const x of [25.383, 48.628, 72.57, 55.795, 65.417, 77.53]) {
    for (const d of [-0.66, 0, 0.66]) {
      const a = new Vector3(x + d, 1.63, -64.145)
      const dir = new Vector3(x + d, 3.423, -69.63).sub(a)
      const hits = ray(a.toArray(), dir.clone().normalize().toArray(), dir.length())
      assert.ok(!hits.some((h) => h.point.z > -69.348), JSON.stringify([x, d, hits[0]?.point]))
    }
  }
})

test('The floor indicators are attached over each approach, not floating across the inclined part of the well', async () => {
  await fixtures()
  for (const r of lucua.ramps)
    for (const d of [-1, 1]) {
      const start = rampPoint(r, d > 0 ? -3.12 : r.length + 3.12)
      const h = (d > 0 ? 0 : 6) + 3.03
      const hits = ray([start.x, h, start.z], [r.dx * d, 0, r.dz * d], 3.11)
      assert.equal(hits[0]?.object.material.name, d > 0 ? 'LUCUA to 2F' : 'LUCUA to 1F')
    }
})

test('The northern shop returns frame the route out to the bus apron without glazing across the door', async () => {
  await fixtures()
  approachDoor(32.82,-81.72)
  for (const x of [31.55, 32.72, 34.08])
    for (const y of [0.51, 1.095, 1.81, 2.081]) {
      const hits = new Raycaster(new Vector3(x, y, -75.45), new Vector3(0, 0, -1), 0, 9.835).intersectObjects(
        meshes,
        false,
      )
      assert.equal(hits.length, 0, JSON.stringify(hits[0]?.point))
    }
  assert.equal(ray([32.73, 3.423, -85.1], [0, 0, 1], 4.2)[0]?.object.material.name, 'LUCUA doorway')
})
