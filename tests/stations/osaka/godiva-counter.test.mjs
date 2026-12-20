import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'

const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { Shop, wood } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { glow } = await import('../../../src/core/art.ts')
const { godivaCounter } = await import('../../../src/stations/osaka/districts/underground/godivaCounter.ts')

const scene = new Scene()
const room = new Shop(scene)
const counter = room.at({ x: 8.2, z: -5.1, yaw: 0.67 }).at({ x: 1.8, z: -3.5, yaw: -1.95 })
const frame = new Matrix4().makeRotationY(counter.yaw).setPosition(counter.x, 0, counter.z)
const inverse = frame.clone().invert()
godivaCounter(counter)
assert.equal(scene.children.length, 0, 'the shop owns compilation')
room.compile()
scene.updateMatrixWorld()

function cast(x, y, z, direction, far) {
  const origin = new Vector3(x, y, z).applyMatrix4(frame)
  const ray = new Raycaster(origin, new Vector3(...direction).transformDirection(frame), 0, far)
  return ray.intersectObject(scene)
}
const front = (x, y) => cast(x, y, 0.2, [0, 0, -1], 1.1)
const opaque = (hit) => !hit.object.material.transparent
const print = (hit) => hit?.object.material.alphaTest > 0 && hit.object.material.map?.isCanvasTexture

test('The installed counter, stock, signs and handles stay inside the fit-out and batch together', () => {
  const bounds = new Box3()
  const point = new Vector3()
  const matrix = new Matrix4()
  let triangles = 0,
    draws = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    draws++
    const g = o.geometry
    triangles += ((g.index?.count ?? g.attributes.position.count) * o.count) / 3
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, matrix)
      matrix.premultiply(o.matrixWorld).premultiply(inverse)
      for (let v = 0; v < g.attributes.position.count; v++)
        bounds.expandByPoint(point.fromBufferAttribute(g.attributes.position, v).applyMatrix4(matrix))
    }
  })
  const { min, max } = bounds
  assert.ok(min.x >= -3.802 && max.x <= 3.802 && max.x - min.x > 7.5, JSON.stringify(bounds))
  assert.ok(min.z >= -0.839 && max.z <= 0.00001 && max.z > -0.03, JSON.stringify(bounds))
  assert.ok(Math.abs(min.y) < 0.00001 && max.y <= 1.76, JSON.stringify(bounds))
  assert.ok(draws <= 24 && triangles <= 80000, JSON.stringify({ draws, triangles }))
})

test('The guest sees a recessed wood plinth, lettering, an idle register and a distinct pickup ledge', () => {
  const timber = front(-1, 0.52).find(opaque)
  assert.ok(timber?.object.material === wood)
  assert.ok(front(-1, 0.1).find(opaque)?.distance > timber.distance + 0.04)
  assert.ok(print(front(2.08, 0.54).find(opaque)))
  assert.ok(print(front(-0.2, 1.24).find(opaque)))
  assert.ok(front(0.125, 1.14).find(opaque), 'paper above the receipt printer')
  assert.ok(front(-2.93, 1.07).some(print), 'branded cup')
  const lid = cast(-2.93, 1.5, -0.25, [0, -1, 0], 0.45).find(opaque)
  assert.ok(lid && lid.point.y > 1.11 && lid.point.y < 1.23)
  assert.ok(words.has('GODIVA café') && words.has('お渡し口'))
})

test('The vitrine is glazed on the front, top and end, with lighting and individual printed cards', () => {
  const clear = (hit) => {
    const m = hit?.object.material
    assert.ok(m?.transparent && m.opacity > 0 && m.opacity < 0.15 && !m.depthWrite)
  }
  clear(cast(3.78, 1.14, -0.3, [-1, 0, 0], 0.12)[0])
  for (const x of [0.88, 1.68, 2.48, 3.28]) {
    clear(front(x, 1.1)[0])
    clear(cast(x, 1.75, -0.35, [0, -1, 0], 0.6)[0])
    assert.ok(cast(x, 1.1, -0.09, [0, 1, 0], 0.4).some((h) => h.object.material === glow))
    assert.ok(print(front(x, 0.93).find(opaque)), 'card at ' + x)
  }
  for (const name of ['クレープロール', 'ティラミス', 'ショートケーキ', 'ダークチョコレートとオレンジ'])
    assert.ok(words.has(name), name)
  assert.doesNotMatch([...words].join(' '), /[¥￥円]|[0-9]/)
})

test('Each of three stepped rows has cut rolls and layered parfaits under their own glass rims', () => {
  for (let row = 0; row < 3; row++) {
    const z = -0.23 - row * 0.2,
      base = 0.9 + row * 0.024
    const roll = cast(0.88, base + 0.054, z + 0.09, [0, 0, -1], 0.18)
    assert.ok(roll.filter(opaque).length >= 3, 'crêpe, cream and filling')
    for (const center of [1.68, 2.48, 3.28]) {
      for (const x of [center - 0.3, center, center + 0.3]) {
        const side = cast(x, base + 0.042, z + 0.08, [0, 0, -1], 0.08)
        assert.ok(side[0]?.object.material.transparent && side.some(opaque), [x, z])
        const layers = cast(x, base + 0.16, z + 0.018, [0, -1, 0], 0.159).filter(opaque)
        const levels = new Set(layers.map((hit) => hit.point.y.toFixed(3)))
        assert.ok(levels.size >= 4, 'missing layers at ' + [x, z])
        assert.ok(layers[0].point.y > base + 0.08 && layers[0].point.y < base + 0.14)
      }
    }
  }
})

test('Glass lips surround the toppings; the shortcake carries cut fruit and the wafers face the guest', () => {
  for (const x of [1.68, 2.48, 3.28]) {
    const lip = cast(x + 0.054, 1.15, -0.23, [0, -1, 0], 0.16).find(opaque)
    assert.ok(lip && lip.point.y > 0.996, 'unrimmed glass at ' + x)
    const emblem = cast(x, 1.009, -0.14, [0, 0, -1], 0.12).find(opaque)
    assert.ok(print(emblem), 'missing wafer print at ' + x)
  }
  const fruit = cast(2.48, 0.958, -0.14, [0, 0, -1], 0.09)
  assert.ok(fruit.some((h) => h.object.geometry.attributes.color && h.object.material.vertexColors))
})
