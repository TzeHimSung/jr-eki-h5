import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { carAt, carLength, jrTimetable, tracks, variantCarDoors } from '../../../src/stations/osaka/rail/rail.ts'
import { gpuCarBatches } from '../../../src/stations/osaka/rail/railMotion.ts'

globalThis.document = {
  createElement() {
    const words = []
    const ctx = new Proxy({ fillText: s => words.push(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
    return { words, getContext: () => ctx }
  },
}
const { resetArt, restoreModuleCanvases } = await import('../../../src/core/art.ts')
const { carriages } = await import('../../../src/stations/osaka/rail/carriages.ts')
const { roofEquipment } = await import('../../../src/stations/osaka/rail/railRoofs.ts')

function consist(stock, bind) {
  const t = tracks.find(t => jrTimetable.get(t.number).some(trip => trip.stock === stock))
  const trip = jrTimetable.get(t.number).find(trip => trip.stock === stock)
  const scene = new T.Scene()
  const update = carriages(scene, t, bind)
  const half = trip.cars * carLength / 2
  function move(direction, along = 0, near = true) {
    update({ phase: 'stopped', offset: 0, doors: 1, fade: 1, activeTrip: trip }, direction, along, 3, near)
    scene.updateMatrixWorld(true)
  }
  move(1)
  const root = scene.getObjectByName(`consist-${t.number}-${stock}-${trip.cars}`)
  const [body, far] = root.children
  return { scene, t, half, trip, body, far, move }
}

function meshes(group, visible = false) {
  const result = []
  group[visible ? 'traverseVisible' : 'traverse'](m => { if (m.isInstancedMesh) result.push(m) })
  return result
}

test('the actual 15 liveries have the right cab equipment, door displays and unchanged single-draw far shell', () => {
  const stocks = new Set([...jrTimetable.values()].flatMap(list => list.map(t => t.stock)))
  assert.equal(stocks.size, 15)
  const screens = new Set()
  for (const stock of stocks) {
    const { t, trip, body, far } = consist(stock)
    const { cars } = trip
    const parts = meshes(body)
    const count = predicate => parts.filter(predicate).reduce((n, m) => n + m.count, 0)
    const wings = ['223-6000', '225-main', '225-loop', '321', '323', '287-ocean', '287-red', '289-blue', '683'].includes(stock)
    const split = roofEquipment(stock, cars, t.number).split
    const wingCount = wings ? (split ? 8 : 4) : 0
    assert.equal(count(m => m.geometry.name === 'Cab wing'), wingCount, stock)
    const halo = parts.find(m => m.material.blending === T.AdditiveBlending)
    assert.ok(halo?.material.transparent && !halo.material.depthWrite && halo.material.depthTest, stock)
    assert.equal(halo.count, wings && stock !== '289-blue' ? 12 : 8, stock)
    const lcd = ['225-main', '225-loop', '321', '323', '287-red', '287-ocean', '281'].includes(stock)
    const doors = Array.from({ length: cars }, (_, i) => variantCarDoors(t, stock, cars, i).length)
    const headers = parts.filter(m => m.material.name === 'WEST VISION')
    assert.equal(headers.length, lcd ? cars : 0, stock)
    headers.forEach((m, i) => {
      screens.add(m.material.map)
      assert.equal(m.count, 2 * doors[i], stock)
      assert.equal(m.geometry.index.count, 12, 'two independent LCD faces')
      assert.ok(m.parent.parent.name.startsWith('car-'))
    })
    assert.equal(parts.some(m => m.material.name === 'JR frosted glass'), ['321', '323'].includes(stock))
    assert.ok(parts.some(m => m.material.name === 'JR matte rubber'))
    assert.ok(parts.some(m => m.material.name === 'JR painted steel'))
    if (far) {
      assert.equal(far.children.length, 1)
      assert.equal(far.children[0].count, cars * 14 + 6)
      assert.equal(far.children[0].material.map, null)
    }
  }
  assert.equal(screens.size, 1)
  const [{ image }] = screens
  assert.ok(image.words.includes('大阪') && image.words.includes('Osaka'))
  assert.ok(image.width * image.height <= 512 * 512)
})

test('streamlined windscreens are exposed and rake back from distinct fairings on both end cars', () => {
  const rakes = []
  for (const stock of ['281', 'hot7000']) {
    const { body, t, half } = consist(stock)
    const parts = body.children.filter(m => m.isInstancedMesh && !m.material.transparent)
    for (const d of [-1, 1]) {
      const center = carAt(t, d * (half - carLength / 2))
      const forward = new T.Vector3(d * Math.cos(center.yaw), 0, -d * Math.sin(center.yaw))
      const hit = y => {
        const origin = new T.Vector3(center.x, y, center.z).addScaledVector(forward, 13)
        return new T.Raycaster(origin, forward.clone().negate()).intersectObjects(parts, false)[0]
      }
      const glass = hit(1.65)
      assert.equal(glass.object.material.name, 'Panoramic windscreen', stock)
      const rake = hit(2.25).distance - hit(0.57).distance
      assert.ok(rake > 0.7 && rake < 1.6, stock + ' rake ' + rake)
      rakes.push(rake)
    }
    assert.ok(Math.abs(rakes.at(-1) - rakes.at(-2)) < 0.001)
  }
  assert.ok(Math.abs(rakes[0] - rakes[2]) > 0.12)
})

test('the four outer rubber lips project past the painted cheeks and leave the cab width unchanged', () => {
  for (const stock of ['323', '683']) {
    const { body, t, half } = consist(stock)
    const parts = body.children.filter(m => m.isInstancedMesh)
    const wings = parts.find(m => m.geometry.name === 'Cab wing')
    const bumper = parts.find(m => m.geometry.name === 'Wing bumper')
    const face = parts.find(m => m.material.map?.image.width === 768 && m.material.map.image.height === 672)
    wings.geometry.computeBoundingBox()
    const span = wings.geometry.boundingBox.getSize(new T.Vector3())
    assert.ok(Math.abs(span.y - 1.95) < 0.02 && span.z > 0.05)
    for (const d of [-1, 1]) {
      const p = carAt(t, d * (half - carLength / 2))
      const axis = new T.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw))
      const cross = new T.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw))
      for (const side of [-1, 1]) {
        const start = new T.Vector3(p.x, 1.2, p.z).addScaledVector(axis, d * 12)
        const ray = new T.Raycaster(start.addScaledVector(cross, side * 1.321), axis.clone().multiplyScalar(-d), 0, 4)
        const lip = ray.intersectObject(bumper)[0].distance
        assert.ok(lip < ray.intersectObject(wings)[0].distance)
        assert.ok(Math.abs(ray.intersectObject(face)[0].distance - lip - 0.28) < 0.04)
        ray.ray.origin.addScaledVector(cross, side * 0.14)
        assert.equal(ray.intersectObjects([wings, bumper]).length, 0)
      }
    }
  }
})

test('both ends of a coupled set leave every passenger opening clear on the platform side', () => {
  for (const stock of ['287-red', '225-loop', '223-6000', '281', 'hot7000']) {
    const { t, half, trip, body } = consist(stock)
    const parts = meshes(body, true)
    for (let i = 0; i < trip.cars; i++) {
      const p = carAt(t, (i + 0.5) * carLength - half)
      const out = new T.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(t.side)
      for (const dx of variantCarDoors(t, stock, trip.cars, i)) {
        for (const u of [dx - 0.43, dx, dx + 0.43]) {
          const eye = new T.Vector3(p.x + u * Math.cos(p.yaw), 1.42, p.z - u * Math.sin(p.yaw))
          const ray = new T.Raycaster(eye.addScaledVector(out, 2), out.clone().negate(), 0, 0.74)
          assert.equal(ray.intersectObjects(parts, false).length, 0, stock + ' car ' + i + ' door ' + u)
        }
      }
    }
  }
})

test('both LCD faces are readable through the open centre door, not behind the header or an ad', () => {
  const { t, body } = consist('323')
  const p = carAt(t, 10)
  const across = new T.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(t.side)
  for (const dx of [-0.205, 0.205]) {
    const eye = new T.Vector3(p.x + dx * Math.cos(p.yaw), 1.62, p.z - dx * Math.sin(p.yaw))
    const target = eye.clone().setY(2.224).addScaledVector(across, -1.093)
    eye.addScaledVector(across, 2.7)
    const ray = new T.Raycaster(eye, target.sub(eye).normalize())
    const hit = ray.intersectObjects(meshes(body, true), false)[0]
    assert.equal(hit.object.material.name, 'WEST VISION')
  }
})

test('antenna feet sit on the cab crown even where the two units are recessed for coupling', () => {
  for (const stock of ['287-red', '225-loop', '281', 'hot7000']) {
    const { body } = consist(stock)
    const parts = body.children.filter(m => m.isInstancedMesh)
    const m = new T.Matrix4()
    let found = 0
    for (const part of parts) {
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, m)
        if (Math.abs(m.elements[13] - 3.1695) > 0.001) continue
        const p = new T.Vector3().setFromMatrixPosition(m.premultiply(part.matrixWorld))
        const below = new T.Raycaster(p.setY(2.79), new T.Vector3(0, -1, 0), 0, 0.09)
        assert.ok(below.intersectObjects(parts, false).length, stock + ' floating aerial ' + found)
        found++
      }
    }
    assert.ok(found >= 2)
  }
})

test('GPU lamps and halos reverse in place; a change of deck or distance hides all car fittings', () => {
  const { body, far, move, half } = consist('323', gpuCarBatches())
  const halo = body.children.find(m => m.material?.blending === T.AdditiveBlending)
  const lens = body.children.find(m => m.material?.name === 'Cab lens')
  const color = new T.Color()
  for (const direction of [-1, 1]) {
    move(direction)
    for (const m of [halo, lens]) {
      let white = 0, red = 0
      for (let i = 0; i < m.count; i++) {
        m.getColorAt(i, color)
        const west = m.instanceMatrix.array[16 * i + 3] === m.instanceMatrix.array[3]
        if (color.g > 0.5) {
          assert.equal(west, direction < 0)
          white++
        } else if (color.r > 0.5) {
          assert.equal(west, direction > 0)
          red++
        }
      }
      assert.deepEqual([white, red], [6, 4], 'upper beams stay dark on the trailing cab')
    }
  }
  const cards = () => meshes(body, true).filter(m => m.material.name === 'Hanging cards')
  assert.equal(cards().length, 2)
  move(1, 0, false)
  assert.equal(cards().length, 0)
  move(1, half + 30)
  assert.equal(cards().length, 0)
  move(1, half + 360)
  assert.ok(far.visible && !body.visible)
})

test('cab halo, ads and header atlas survive disposal and a fallback return without per-car canvases', () => {
  let previous
  for (let i = 0; i < 2; i++) {
    restoreModuleCanvases()
    const { scene, body } = consist('323')
    const maps = new Set(meshes(body).filter(m => m.material.blending === T.AdditiveBlending ||
      ['WEST VISION', 'Hanging cards'].includes(m.material.name)).map(m => m.material.map))
    assert.equal(maps.size, 3)
    if (previous) for (const map of maps) assert.ok(previous.has(map))
    previous = maps
    for (const m of maps) assert.ok(m.image.width && m.image.height)
    disposeScene(scene, { dispose() {}, forceContextLoss() {} })
    resetArt()
    for (const m of maps) assert.equal(m.image.width, 0)
  }
})
