import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3, Box3 } from 'three'
import { rampPoint, localPoint } from '../../../src/core/world.ts'
import { walkY, surfaceAt, places, buildings } from '../../../src/stations/osaka/world.ts'
import paths from '../../../public/stations/osaka/walkways.json' with { type: 'json' }
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('Green Place deck follows the west LUCUA exit and the opening between buildings', () => {
  for (const way of ['w1347368424', 'w1347368423', 'w1388246368', 'w1313936488']) {
    const line = paths.paths.find((a) => a.id === way)
    assert.equal(line.y, 6)
    for (let i = 1; i < line.points.length; i++) {
      const [x, z] = line.points[i - 1],
        [X, Z] = line.points[i]
      for (let k = 0; k <= 24; k++)
        assert.equal(
          walkY(x + ((X - x) * k) / 24, 6, z + ((Z - z) * k) / 24, 0.43),
          6,
          way + ' #' + i + ' ' + k,
        )
    }
  }
  assert.equal(
    buildings.find((b) => b.id.startsWith('bldg_d0fa55a3')),
    undefined,
  )
  assert.equal(walkY(-157, 6, -109), undefined, 'no diagonal shortcut across the arterial')
  for (const [id, y] of Object.entries({ umekitaGreenPlace: 6, greenFoodCourt: 6, midoribe: 12 })) {
    const p = places.find((p) => p.id === id)
    assert.equal(p?.y, y, id)
    assert.equal(walkY(p.x, y, p.z, 0.69), y, id)
  }
})

test('Shop leases and the outdoor stairs serve all three Green Place levels', async () => {
  const { greenPlace, greenPlaceRows } = await import('../../../src/stations/osaka/districts/umekita/greenPlaceLayout.ts')
  const tenant = new Map(greenPlaceRows.flatMap((r) => r.stores.map((a) => [a[0], r.y])))
  for (const [label, y] of [
    ['KITH OSAKA', 0],
    ['LE PINEAU', 0],
    ['R Baker', 6],
    ['丸亀製麺', 6],
    ['ミスタードーナツ', 6],
    ['THE PUBLIC PLUM', 12],
    ['焼肉うしごろ', 12],
  ])
    assert.equal(tenant.get(label), y, label)
  assert.ok(greenPlace.ramps.some((r) => r.from.x === -87.8 && r.to.z === -244.9))
  assert.ok(greenPlace.ramps.some((r) => r.from.y === 6 && r.to.y === 12))
  for (const r of greenPlace.ramps) {
    const p = rampPoint(r, r.length / 2)
    assert.ok(!surfaceAt(p.x, r.to.y, p.z), 'no slab across an open staircase')
  }
})

test('No steel posts across the Aoba Plaza ramp, glass food court or JR pedestrian link', async () => {
  const { greenPlace, foodWing, bridge } = await import('../../../src/stations/osaka/districts/umekita/greenPlaceLayout.ts')
  const { greenPlaceArt } = await import('../../../src/stations/osaka/districts/umekita/greenPlace.ts')
  const scene = new Scene(),
    update = greenPlaceArt(scene)
  scene.updateMatrixWorld(true)
  for (const r of greenPlace.ramps) {
    for (const h of [0.56, 1.59]) {
      const { x, y, z } = r.from,
        delta = new Vector3(r.to.x - x, 6, r.to.z - z),
        length = delta.length()
      const hit = new Raycaster(new Vector3(x, y + h, z), delta.normalize(), 0, length).intersectObject(
        scene,
      )[0]
      assert.ok(!hit, JSON.stringify([r.from, hit?.point]))
    }
  }
  const [x, z] = localPoint(foodWing.x, foodWing.z, foodWing.yaw, 8.14, 3)
  const layers = new Raycaster(
    new Vector3(x, 7.5, z),
    new Vector3(-Math.cos(foodWing.yaw), 0, Math.sin(foodWing.yaw)),
    0,
    18,
  ).intersectObject(scene)
  assert.ok(layers.some((hit) => hit.distance < 1.4 && hit.object.material.transparent))
  assert.ok(layers.some((hit) => hit.distance > 14 && !hit.object.material.transparent))
  const box = new Box3().setFromObject(scene.getObjectByName('Green Place'))
  assert.ok(box.max.y >= 17.1 && box.min.y < 0.12)
  for (const [i, [X, Z]] of bridge.entries()) {
    if (!i) continue
    const [x, z] = bridge[i - 1]
    for (let j = 0; j < 16; j++)
      assert.equal(walkY(x + ((X - x) * j) / 16, 6, z + ((Z - z) * j) / 16, 0.54), 6)
    const hit = new Raycaster(
      new Vector3(x, 7.6, z),
      new Vector3(X - x, 0, Z - z).normalize(),
      0,
      Math.hypot(X - x, Z - z),
    ).intersectObject(scene)[0]
    assert.ok(!hit, JSON.stringify(hit?.point))
  }
  update({ x: 58, y: -12, z: 8 })
  let n = 0
  scene.traverseVisible((o) => {
    if (o.isMesh) n++
  })
  assert.equal(n, 0)
})
test('Each ordering window has a clear view to a server behind a real counter', async () => {
  const { greenPlaceArt } = await import('../../../src/stations/osaka/districts/umekita/greenPlace.ts')
  const { staff } = await import('../../../src/stations/osaka/world.ts')
  const scene = new Scene()
  greenPlaceArt(scene)
  scene.updateMatrixWorld(true)
  const team = staff.filter((p) => p.x < -181 && p.x > -216 && p.z > -185 && p.z < -134 && p.y === 6)
  assert.equal(team.length, 5)
  for (const p of team) {
    assert.equal(walkY(p.x, p.y, p.z), undefined)
    const dir = new Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw))
    const eye = new Vector3(p.x, p.y + 1.49, p.z).addScaledVector(dir, -2.47)
    const visible = (h) => new Raycaster(eye.clone().setY(p.y + h), dir, 0, 2.42).intersectObject(scene)
    assert.ok(!visible(1.52).find((hit) => !hit.object.material.transparent), JSON.stringify(p))
    assert.ok(
      visible(0.69).find((hit) => !hit.object.material.transparent),
      JSON.stringify(p),
    )
    for (const d of [-0.22, 0, 0.22]) {
      const [x, z] = localPoint(p.x, p.z, p.yaw, d, 0)
      assert.equal(
        new Raycaster(new Vector3(x, 6.07, z), new Vector3(0, 1, 0), 0, 1.92).intersectObject(scene).length,
        0,
      )
    }
  }
})

test('Unit 107 has a closed metallic shutter on the south face of the east 1F tenancy block', async () => {
  const { greenPlaceArt } = await import('../../../src/stations/osaka/districts/umekita/greenPlace.ts')
  const { hill } = await import('../../../src/stations/osaka/districts/umekita/greenPlaceLayout.ts')
  const scene = new Scene()
  const update = greenPlaceArt(scene)
  const [px, pz] = localPoint(hill.x, hill.z, hill.yaw, 34.81, 8.2)
  assert.equal(walkY(px, 0, pz, 0.45), 0, 'south promenade outside unit 107 stays walkable')
  update({ x: px, y: 0, z: pz })
  scene.updateMatrixWorld(true)
  const [tx, tz] = localPoint(hill.x, hill.z, hill.yaw, 34.81, 6.35)
  const dir = new Vector3(tx - px, 0, tz - pz).normalize()
  const hits = new Raycaster(new Vector3(px, 1.56, pz), dir, 0, 3).intersectObject(scene)
  assert.ok(
    hits.some((h) => h.object.material?.name === 'Green Place Unit 107 notice'),
    'missing Unit 107 closed shutter notice',
  )
})
