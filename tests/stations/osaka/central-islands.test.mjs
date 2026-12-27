import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { searchRank } from '../../../src/core/map.ts'
import { contains, inArrival } from '../../../src/core/world.ts'
import { islandBounds, islandsPlan, islandsStaff, islandViews } from '../../../src/stations/osaka/station/centralIslandsLayout.ts'

const pin = (id) => islandsPlan.pins.find((p) => p.id === id)
const open = (x, z, radius = 0.37) => !islandsPlan.fixtures.some((s) => contains(s, x, z, radius))
const reached = (id, x, z, y = 0) => inArrival({ x, z, y }, pin(id).arrival)

test('Central islands: the December pop-up, two counters and the vending recess have distinct trilingual stops', () => {
  const { north, south } = islandBounds
  const area = (north.x1 - north.x0) * (north.z1 - north.z0)
  assert.ok(Math.abs(area - 33) < 1)
  assert.ok(north.z1 < -20.8 && south.z0 > 18)
  assert.equal(islandsPlan.areas.length, 0)
  assert.equal(islandsPlan.ramps.length, 0)
  for (const id of ['centralAlamode', 'centralAlamodePhoto', 'centralAlamodeDraw', 'centralA1', 'centralCourtHorai', 'centralIslandDrink']) {
    const p = pin(id)
    assert.equal(p.y, 0)
    assert.ok(open(p.x, p.z), id)
    for (const q of islandsPlan.pins) assert.equal(inArrival(q, p.arrival), p === q, id + ' / ' + q.id)
    assert.ok(!reached(id, p.x, p.z, 3))
    for (const s of [p.name.en, p.name['zh-CN'], p.jp]) {
      const term = s.normalize('NFKC').toLowerCase()
      assert.deepEqual(
        islandsPlan.pins.filter((q) => searchRank(q, term) === 0),
        [p],
      )
    }
    assert.doesNotMatch(p.name.en + p.info.en, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u)
  }
  assert.match(pin('centralAlamode').jp, /シルバニアファミリー/)
  assert.match(pin('centralAlamode').info.en, /2026/)
  assert.match(pin('centralCourtHorai').jp, /チルド|冷蔵/)
  for (const p of islandsStaff) {
    assert.ok(!open(p.x, p.z, 0))
    assert.ok(islandsPlan.pins.every((q) => !inArrival(p, q.arrival)))
  }
  for (const [tag, x, y, z] of islandViews) {
    assert.equal(y, 0)
    assert.ok(open(x, z, 0.31), tag)
  }
})

test('West side entries reach the show floor without crossing a display, the office or the back wall', () => {
  const p = pin('centralAlamode')
  for (let x = -5.2; x <= p.x; x += 0.075) assert.ok(open(x, p.z))
  assert.ok(!reached(p.id, -4.84, p.z))
  assert.ok(!reached(p.id, -0.41, p.z))
  for (let z = -31.1; z <= -23.1; z += 0.09) assert.ok(!open(-0.64, z, 0.09))
  assert.ok(!open(-4.63, -25.88))
  assert.ok(!open(-4.64, -29.84))
  assert.ok(!reached(p.id, -4.29, -25.78))
  const q = pin('centralAlamodePhoto')
  for (let i = 0; i <= 24; i++) assert.ok(open(p.x + ((q.x - p.x) * i) / 24, p.z + ((q.z - p.z) * i) / 24))
})

test('551 chilled goods and A-1 share a solid island; the queue and vending sides do not overlap', () => {
  const { south } = islandBounds
  const a = pin('centralA1'),
    h = pin('centralCourtHorai'),
    d = pin('centralIslandDrink')
  assert.ok(a.z < south.z0 && h.x < south.x0 && d.z > south.z1)
  assert.ok(reached(a.id, south.x0 - 1.1, 22.1))
  assert.ok(!reached(h.id, south.x1 + 0.5, h.z))
  assert.ok(!reached(d.id, h.x, h.z))
  for (let x = south.x0; x < south.x1; x += 0.16)
    for (let z = south.z0; z < south.z1; z += 0.15) {
      assert.ok(!open(x, z, 0.03))
      assert.ok(!reached(a.id, x, z) && !reached(h.id, x, z) && !reached(d.id, x, z))
    }
})

test('The actual exhibits, counter glazing and cases leave staff and the two customer aisles clear', async () => {
  const texts = []
  const ctx = new Proxy({ fillText: (s) => texts.push(String(s)) }, { get: (o, k) => o[k] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { centralIslandsArt } = await import('../../../src/stations/osaka/station/centralIslandsArt.ts')
  const scene = new Scene()
  const update = centralIslandsArt(scene)
  const front = pin('centralAlamode')
  update(front, 0)
  scene.updateMatrixWorld(true)
  const hit = (x, y, z, dx, dz, distance) => {
    const ray = new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz).normalize(), 0, distance)
    return ray.intersectObject(scene)
  }
  for (const dz of [-0.34, 0, 0.34]) {
    for (const y of [0.34, 0.95, 1.42, 1.86]) {
      assert.equal(hit(-5.5, y, front.z + dz, 1, 0, 2.55).length, 0)
      assert.equal(hit(-3.281 + dz, y, -22.49, 0, -1, 2.79).length, 0)
    }
  }
  for (const s of islandsStaff)
    for (const y of [0.33, 0.792, 1.54])
      assert.equal(hit(s.x - 0.194, y, s.z, 1, 0, 0.388).length, 0, 'staff body must clear desk')
  for (const [id, dx, dz] of [
    ['centralA1', 0, 1],
    ['centralCourtHorai', 1, 0],
    ['centralIslandDrink', 0, -1],
  ]) {
    const p = pin(id)
    assert.ok(hit(p.x, 0.73, p.z, dx, dz, 1.685).length, id + ' needs a physical face')
  }
  const text = texts.join(' ')
  for (const s of ['EKIMARU', 'シルバニアファミリー', 'わくわくくじ', 'A-1 BAKERY', 'Kiosk', '551', 'チルド', 'DRINK'])
    assert.ok(text.includes(s), s)
  // Keep the projecting menu rails and the rounded case inside the
  // collision envelope at hand and shoulder heights.
  for (const box of Object.values(islandBounds)) {
    for (const y of [0.764, 1.046, 1.54]) {
      for (let z = box.z0 + 0.085; z < box.z1; z += 0.157)
        assert.equal(hit(box.x0 - 0.31, y, z, 1, 0, 0.23).length, 0, 'west margin ' + z)
      for (let x = box.x0 + 0.092; x < box.x1; x += 0.151)
        assert.equal(hit(x, y, box.z1 + 0.31, 0, -1, 0.23).length, 0, 'south margin ' + x)
    }
  }
  const screens = []
  scene.traverse((m) => {
    if (m.material?.name === 'Ekimaru dates') screens.push(m.material)
  })
  assert.ok(screens.length)
  const card = screens[0].map
  const initial = card.version
  update(front, 0.2)
  assert.equal(card.version, initial)
  update(front, 13)
  assert.ok(card.version > initial)
  update(front, 0)
  assert.equal(screens[0].map, card)
})

test('Both rear elevations retain the cladding and illuminated exhibits rather than offering a through route', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { centralIslandsArt } = await import('../../../src/stations/osaka/station/centralIslandsArt.ts')
  const scene = new Scene()
  const update = centralIslandsArt(scene)
  scene.updateMatrixWorld(true)
  for (const wall of Object.values(islandBounds)) {
    const hits = []
    update({ x: wall.x1 + 1, y: 0, z: (wall.z0 + wall.z1) / 2 }, 0)
    for (let z = wall.z0 + 0.19; z < wall.z1 - 0.19; z += 0.11) {
      const ray = new Raycaster(new Vector3(wall.x1 + 0.86, 1.5, z), new Vector3(-1, 0, 0), 0, 1)
      const hit = ray.intersectObject(scene)[0]
      assert.ok(hit, 'hole at z=' + z)
      hits.push(hit)
    }
    const labels = hits.filter((h) => h.object.material.map?.isCanvasTexture && h.object.material.isMeshBasicMaterial)
    assert.ok(labels.length >= 17, 'legible wall exhibits')
  }
})
