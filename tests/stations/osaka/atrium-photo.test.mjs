import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { controller } from '../../../src/core/controller.ts'
import { across, beltAt, beltCenter, rampPoint } from '../../../src/core/world.ts'
import * as world from '../../../src/stations/osaka/world.ts'

globalThis.document = {
  createElement() {
    const words = []
    const ctx = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (s) => words.push(s) : () => ctx) })
    return { getContext: () => ctx, words }
  },
}
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const { lightClock } = await import('../../../src/stations/osaka/station/atrium.ts')
const scene = new Scene()
const tick = station(scene)
tick(1, { x: -3.75, y: 6, z: -97 })
scene.updateMatrixWorld(true)
const meshes = []
scene.traverse((o) => {
  if (o.isMesh) meshes.push(o)
})
const look = (at, dir, end) =>
  new Raycaster(new Vector3(...at), new Vector3(...dir), 0, end).intersectObjects(meshes, false)
const up = [0, 1, 0]

test('one atlas feeds both large screens, with no repeated texture uploads between programmes', () => {
  const screens = meshes.find((o) => o.material.name === 'O-Vision')
  assert.equal(screens.count, 2)
  const { map } = screens.material
  const before = map.version
  const frames = [0, 17, 26, 30].map((time) => {
    tick(time)
    return map.offset.y
  })
  assert.equal(new Set(frames).size, 3)
  assert.equal(frames[3], frames[0])
  assert.equal(map.version, before)
  assert.equal(map.image.width / (map.image.height * map.repeat.y), 16 / 9)
})

test('5F gold lighting is confined to the clock base and follows the evening hours', () => {
  const strings = meshes.filter((o) => o.material.name === 'Toki gold lights')
  assert.equal(strings.length, 1, 'single batch, not one lamp or light source per bulb')
  const [bulbs] = strings
  const { x, z } = world.clocks.find((q) => q.gold)
  const m = new Matrix4()
  for (let i = 0; i < bulbs.count; i++) {
    bulbs.getMatrixAt(i, m)
    const pos = new Vector3().setFromMatrixPosition(m)
    assert.ok(Math.hypot(pos.x - x, pos.z - z) < 1.64 && pos.y < 24.29 && pos.y > 18)
  }
  const lit = () => bulbs.material.color.r > 1
  for (const [minute, expected] of [
    [0, true],
    [281, true],
    [282, false],
    [1361, false],
    [1362, true],
  ]) {
    tick(minute * 60)
    assert.equal(lit(), expected)
  }
  tick(0)
})

test('the lower signs point down to 1F; the outer signs direct visitors up to the bridge', () => {
  const banks = world.ramps.filter((r) => r.moving && (r.from.z === -82.4 || r.to.z === -82.4))
  assert.equal(banks.length, 4)
  for (const r of banks) {
    const d = r.from.y === 6 ? 1 : -1
    const q = rampPoint(r, d === 1 ? 0 : r.length, beltCenter(r, d))
    const hit = look([q.x, 9.03, -86], [0, 0, 1], 4.7)[0]
    const words = hit?.object.material.map?.image.words ?? []
    const arrows = hit?.object.material.userData.signMeta?.arrows ?? []
    for (const item of d === 1 ? ['連絡橋口', '3F'] : ['中央口', '1F'])
      assert.ok(words.includes(item), [q.x, item, ...words].join())
    assert.ok(arrows.includes(d === 1 ? 'up' : 'down'), [q.x, ...arrows].join())
    const m = new Matrix4()
    hit.object.getMatrixAt(hit.instanceId, m)
    assert.equal(beltAt(r, across(r, m.elements[12], m.elements[14])), d)
  }
})

test('bridge directions are mounted on the lined edge rather than suspended in empty air', async () => {
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const signs = new Scene()
  halls(signs)
  signs.updateMatrixWorld(true)
  const from = new Vector3(0, 15.63, -62)
  const hit = new Raycaster(from, new Vector3(0, 0, 1), 0, 5).intersectObject(signs)
  assert.equal(hit.length, 0, 'oval opening should be unobstructed')
  for (const x of [-12.76, 7.27]) {
    const plates = new Raycaster(new Vector3(x, 15.38, -69), new Vector3(0, 0, 1), 0, 6).intersectObject(
      signs,
    )
    const dir = x < 0 ? 'upLeft' : 'upRight'
    const frontMat = plates[0]?.object.material
    const front = frontMat?.map?.image.words ?? []
    assert.ok(front.includes('連絡橋口 ・ 時空の広場') && frontMat?.userData.signMeta?.arrows?.includes(dir))
    const backHit = new Raycaster(new Vector3(x, 15.38, -62), new Vector3(0, 0, -1), 0, 6).intersectObject(signs)[0]
    const back = backHit?.object.material.map?.image.words ?? []
    assert.ok(
      back.includes('中央北口・アトリウム広場') && backHit?.object.material.userData.signMeta?.arrows?.includes(dir),
      back.join(),
    )
    assert.ok(look([x, 16.5, -65.72], up, 0.4).length)
  }
})

test('both entering and returning frame the overhead crossing without cropping the traveller', async (t) => {
  const camera = new PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const c = await controller({ root: new Group(), animate() {} }, camera, world)
  t.after(() => c.dispose())
  for (const [fov, aspect] of [
    [56, 16 / 9],
    [53, 3440 / 1440],
    [56, 390 / 844],
  ]) {
    camera.fov = fov
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    c.frame(0, 0)
    camera.updateMatrixWorld()
    const rail = new Vector3(-3.75, 27.13, -76).project(camera)
    const clock = new Vector3().copy(lightClock).project(camera)
    const feet = c.p.clone().project(camera)
    assert.ok(rail.y < 0.77 && rail.y > 0.49, 'cropped overhead view: ' + rail.y)
    assert.ok(feet.y > -0.87 && feet.y < -0.53, 'cropped feet: ' + feet.y)
    assert.ok(Math.abs(clock.x) < 0.46 && clock.y > -0.18)
    c.turn(27, 82)
    const { x, y, z, yaw } = world.start
    c.warp(x, y, z, yaw)
  }
})

test('the two upper walkways have different lined undersides, with the oval open to the main stair', () => {
  for (const x of [-8.1, -1.18, 5.38]) {
    for (const [y, z, finish] of [
      [14.1, -68.62, 'Atrium graphite soffit'],
      [20.2, -73.82, 'Atrium silver soffit'],
      [28.2, -82.02, 'Atrium vaulted lining'],
    ]) {
      const hit = look([x, y, z], up, 12)[0]
      assert.equal(hit?.object.material.name, finish, [x, y, z, hit?.point.y].join())
      assert.ok(hit.object.material.map.image.width >= 1024)
    }
  }
  for (const x of [-3, 0, 3]) {
    assert.equal(look([x, 14.3, -58.5], up, 3.88).length, 0, 'do not cap the oval opening')
  }
})

test('the light clock sits low against the warm metal fascia, with paired display strips above it', () => {
  const { x, y, z } = lightClock
  assert.ok(y > 10.9 && y < 11.27)
  for (const s of [-1, 1]) {
    const seam = look([x + s * 4.76, y, z - 0.31], [0, 0, 1], 1)[0]
    assert.equal(seam.object.material.name, 'Atrium champagne panels')
    assert.ok(seam.point.z > z && seam.point.z < z + 0.66)
    const panel = look([x + s * 8.53, 12.56, -74], [0, 0, 1], 4.5)[0]
    assert.equal(panel?.object.material.name, 'Atrium season prints')
  }
  const fascia = look([x + 1.3, 10, -71.51], [0, 0, 1], 0.9)
  assert.equal(fascia.length, 0, 'clear underneath, no stage or tarpaulin across the passage')
})

test('the lift has a fluted return, and lit windows and fin screens have depth on opposite sides', () => {
  const skin = look([17.22, 20.62, -85], [0, 0, 1], 4)[0]
  assert.equal(skin?.object.material.name, 'Atrium lift grille')
  const sky = look([14.61, 20.62, -85], [0, 0, 1], 4)[0]
  assert.ok(sky.object.material.transparent)
  const east = look([12, 22.21, -86.11], [1, 0, 0], 9)
  const glass = east.find((h) => h.object.material.transparent)
  const window = east.find((h) => h.object.material.name === 'Atrium east rooms')
  assert.ok(glass && window && window.distance - glass.distance > 0.22, 'retail recess behind glass')
  const fins = look([-23, 22.16, -84.86], [-1, 0, 0], 4.6)
  assert.ok(fins.some((h) => h.object.material.name === 'Atrium west fins'))
})
