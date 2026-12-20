import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3, Box3, InstancedMesh, Matrix4 } from 'three'
import { contains, localPoint, inRing, rampPoint } from '../../../src/core/world.ts'
import {
  walkY,
  ambience,
  places,
  fixtures,
  surfaceAt,
  buildings,
  ramps,
} from '../../../src/stations/osaka/world.ts'
import { readFileSync } from 'node:fs'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('SHIP is a grounded venue, not the old LOD2 shell suspended above the plaza', () => {
  assert.equal(
    buildings.find((a) => a.id.startsWith('bldg_5d13efbc')),
    undefined,
  )
  for (const x of [-15, -7, 3, 14, 20]) {
    const p = localPoint(-75.5, -173, 0.99, x, 0)
    assert.ok(fixtures.some((f) => f.y === 0 && contains(f, ...p)))
    const [u, v] = localPoint(-75.5, -173, 0.99, x, 9)
    assert.equal(walkY(u, 0, v), 0)
  }
  for (const [x, z] of [
    [-64, -155],
    [-51, -163],
    [-54, -175],
    [-34, -174],
    [-43, -144],
  ]) {
    assert.equal(walkY(x, 0, z), 0)
  }
})
test('The stepped cascade in the sunken garden stays below 1F with a public B1 route', () => {
  const p = places.find((p) => p.id === 'umekitaCellar')
  assert.ok(p && p.y === -6 && walkY(p.x, p.y, p.z, 0.6) === p.y)
  assert.equal(walkY(-81, 0, -144), undefined)
  assert.equal(walkY(-88, -6, -144), undefined)
  assert.equal(walkY(-74, -6, -144), -6)
  assert.ok(ambience({ x: -75, y: -6, z: -145 }, 0).water > 0.42)
  assert.equal(ambience({ x: -75, y: -12, z: -145 }, 0).water, 0)
  assert.ok(surfaceAt(-53, -6, -149) && surfaceAt(-65, -6, -179))
  const rings = JSON.parse(readFileSync('src/stations/osaka/generated/soffits.json'))
  assert.ok(
    !rings.some(
      ([exterior, ...holes]) => inRing(exterior, -81, -144) && !holes.some((h) => inRing(h, -81, -144)),
    ),
  )
})
test('The triangulated city base and survey roads do not close over the B1 stair mouths', async () => {
  const { triangulate } = await import('../../../src/stations/osaka/city/cityProfile.ts')
  const { ground, clipped } = JSON.parse(readFileSync('src/stations/osaka/generated/subgrade.json'))
  const flat = (r) => r.map(([x, z]) => [x, -0.18, z])
  const triangles = [...ground, ...Object.values(clipped).flat()].flatMap(([r, ...holes]) => {
    const { indices, points } = triangulate(flat(r), holes.map(flat))
    const triangles = []
    for (let i = 0; i < indices.length; i += 3)
      triangles.push(indices.slice(i, i + 3).map((j) => [points[j].x, points[j].z]))
    return triangles
  })
  for (const r of ramps.filter((r) => r.to.y === 0)) {
    for (const t of [0.38, 0.71, 0.97]) {
      const { x, z } = rampPoint(r, r.length * t, 0)
      assert.ok(!triangles.some((ring) => inRing(ring, x, z)), JSON.stringify(r.from))
    }
  }
  assert.ok(!triangles.some((ring) => inRing(ring, -81, -144)))
  assert.ok(triangles.some((ring) => inRing(ring, -74, -154)))
})
test('SHIP glazing, tapering frames, sunken cascade and Cellar stair clearance', async () => {
  const { plaza } = await import('../../../src/stations/osaka/districts/umekita/plazaLayout.ts')
  const { umekitaPlaza } = await import('../../../src/stations/osaka/districts/umekita/umekitaPlaza.ts')
  const scene = new Scene()
  const tick = umekitaPlaza(scene)
  scene.updateMatrixWorld(true)
  const ship = scene.getObjectByName('Umekita SHIP')
  const bounds = new Box3().setFromObject(ship)
  assert.ok(bounds.min.y < 0.14 && bounds.max.y > 12 && bounds.max.y < 14)
  const [x, z] = localPoint(-75.5, -173, 0.99, 4, 10)
  for (const h of [1.47, 8.19]) {
    const hits = new Raycaster(
      new Vector3(x, h, z),
      new Vector3(-Math.sin(0.99), 0, -Math.cos(0.99)),
      0,
      12,
    ).intersectObject(ship)
    assert.ok(hits.some((i) => i.object.material.transparent))
  }
  for (const r of plaza.ramps) {
    const a = r.from,
      b = r.to,
      dir = new Vector3(b.x - a.x, 6, b.z - a.z),
      len = dir.length()
    for (const h of [0.66, 1.7]) {
      const hit = new Raycaster(new Vector3(a.x, a.y + h, a.z), dir.normalize(), 0, len).intersectObject(
        scene,
      )[0]
      assert.ok(!hit, JSON.stringify([r.from, hit?.point]))
    }
  }
  const jet = scene.getObjectByName('Cellar cascade')
  assert.ok(new Box3().setFromObject(jet).min.y < -5.6)
  tick(1, { x: -74, y: -6, z: -144 })
  assert.ok(jet.visible)
  tick(2, { x: 98, y: -12, z: -44 })
  let visible = 0
  scene.traverseVisible((o) => {
    if (o.isMesh) visible++
  })
  assert.equal(visible, 0)
})

test('TED HYBER stands ~3.5 m tall at the cascade headwater with animated water arc and walkable viewing pin', async () => {
  const { umekitaPlaza } = await import('../../../src/stations/osaka/districts/umekita/umekitaPlaza.ts')
  const pin = places.find((p) => p.id === 'tedHyber')
  assert.ok(pin && pin.y === 0 && walkY(pin.x, 0, pin.z, 0.5) === 0, 'tedHyber pin must be walkable')
  const scene = new Scene()
  const tick = umekitaPlaza(scene)
  tick(0, { x: pin.x, y: 0, z: pin.z })
  scene.updateMatrixWorld(true)
  const bear = scene.getObjectByName('TED HYBER')
  assert.ok(bear && bear.visible)
  const box = new Box3().setFromObject(bear)
  assert.ok(box.max.y >= 3.3 && box.max.y <= 3.9, `expected ~3.5 m bear height, got ${box.max.y}`)
  const arc = scene.getObjectByName('TED HYBER water arc')
  assert.ok(arc instanceof InstancedMesh && arc.count === 22, 'water arc should be GPU-instanced')
  const m0 = new Matrix4()
  const m1 = new Matrix4()
  arc.getMatrixAt(0, m0)
  const y0 = new Vector3().setFromMatrixPosition(m0).y
  tick(0.4, { x: pin.x, y: 0, z: pin.z })
  arc.getMatrixAt(0, m1)
  assert.notEqual(new Vector3().setFromMatrixPosition(m1).y, y0, 'water arc should animate')
})

test('Umeda Ice Rink Tsurun-Tsurun occupies the Umekita Plaza oval with open skater entry gates, chalet and animated skaters', async () => {
  const { umekitaPlaza } = await import('../../../src/stations/osaka/districts/umekita/umekitaPlaza.ts')
  const { iceRinkSite } = await import('../../../src/stations/osaka/districts/umekita/plazaLayout.ts')
  const pin = places.find((p) => p.id === 'umedaIceRink')
  assert.ok(pin && pin.y === 0 && walkY(pin.x, 0, pin.z, 0.5) === 0, 'umedaIceRink pin must be walkable')
  // South & west 3.4 m skater entry gates and interior ice remain walkable; dasher wall blocks crossing
  for (const [u, v] of [
    [0, 6.5],
    [-11.5, 0],
    [0, 0],
  ]) {
    const [x, z] = localPoint(iceRinkSite.x, iceRinkSite.z, iceRinkSite.yaw, u, v)
    assert.equal(walkY(x, 0, z, 0.35), 0, `expected open gate/ice at (${u}, ${v})`)
  }
  const [wx, wz] = localPoint(iceRinkSite.x, iceRinkSite.z, iceRinkSite.yaw, 0, -6.5)
  assert.equal(walkY(wx, 0, wz, 0.1), undefined, 'north dasher board must be solid')

  const scene = new Scene()
  const tick = umekitaPlaza(scene)
  tick(0, { x: pin.x, y: 0, z: pin.z })
  scene.updateMatrixWorld(true)
  const rink = scene.getObjectByName('Umeda Ice Rink')
  assert.ok(rink && rink.visible)
  const skaters = rink.getObjectByName('Umeda Ice Rink skaters')
  assert.ok(skaters instanceof InstancedMesh && skaters.count === 8, 'expected 8 GPU-instanced skaters on the rink')
  const m0 = new Matrix4()
  const m1 = new Matrix4()
  skaters.getMatrixAt(0, m0)
  const p0 = new Vector3().setFromMatrixPosition(m0)
  tick(1.2, { x: pin.x, y: 0, z: pin.z })
  skaters.getMatrixAt(0, m1)
  const p1 = new Vector3().setFromMatrixPosition(m1)
  assert.ok(p1.distanceTo(p0) > 1.5, 'skaters should glide across the ice')
  tick(2.0, { x: pin.x, y: -6, z: pin.z })
  assert.equal(rink.visible, false, 'ice rink must cull underground')
})
