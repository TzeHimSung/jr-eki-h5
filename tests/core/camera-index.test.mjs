import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cameraIndex } from '../../src/core/cameraIndex.ts'

function build(...objects) {
  const scene = new T.Scene()
  scene.add(...objects)
  scene.updateMatrixWorld(true)
  return cameraIndex(scene)
}

function hits(index, start, end = start, radius = 0) {
  const found = []
  index.each(start, end, radius, (mesh, i) => found.push([mesh.id, i]))
  return found.sort(([a], [b]) => a - b)
}

test('A diagonal boom finds one intermediate instance under a scaled, rotated parent', () => {
  const wing = new T.Group()
  wing.position.set(-4, 3, 7)
  wing.rotation.y = Math.PI / 2
  wing.scale.set(2, 3, 0.5)
  const signs = new T.InstancedMesh(new T.BoxGeometry(0.01, 0.1, 0.4), undefined, 4)
  signs.position.set(1, 1, 0)
  signs.setMatrixAt(0, new T.Matrix4().makeTranslation(-3, 0, -12))
  signs.setMatrixAt(1, new T.Matrix4())
  signs.setMatrixAt(2, new T.Matrix4().makeTranslation(0, 2, 0))
  signs.setMatrixAt(3, new T.Matrix4().makeTranslation(-2, 0, 12))
  wing.add(signs)
  const index = build(wing),
    a = new T.Vector3(-16, 6, -7),
    b = new T.Vector3(8, 6, 17)
  assert.equal(index.count, 4)
  assert.deepEqual(hits(index, a, b), [[signs.id, 1]])
  assert.deepEqual(hits(index, b, a), [[signs.id, 1]])
})

test('The lens radius reaches sheets, wires and sloping custom geometry across a cell boundary', () => {
  const sheet = new T.Mesh(new T.PlaneGeometry(1, 2)),
    wire = new T.Mesh(new T.CylinderGeometry(0.001, 0.001, 3)),
    ramp = new T.Mesh(new T.BufferGeometry())
  sheet.rotation.y = Math.PI / 2
  sheet.position.x = wire.position.x = 4.01
  ramp.geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([4.01, -1, -1, 4.02, 1, -1, 4.01, 0, 1], 3),
  )
  const index = build(sheet, wire, ramp),
    p = new T.Vector3(3.99, 0, 0),
    expected = [sheet, wire, ramp].map((mesh) => [mesh.id, -1])
  assert.deepEqual(hits(index, p), [])
  assert.deepEqual(hits(index, p, p, 0.021), expected)
  assert.deepEqual(hits(index, p, new T.Vector3(4.01, 0, 0)), expected)
})

test('Visibility, material arrays, layers and ancestor exclusions are evaluated at query time', () => {
  const deck = new T.Group(),
    glass = new T.MeshBasicMaterial({ transparent: true, opacity: 0.27 }),
    solid = new T.MeshBasicMaterial(),
    sign = new T.Mesh(new T.BoxGeometry(), [glass, solid])
  deck.visible = false
  deck.add(sign)
  const index = build(deck, new T.SkinnedMesh(new T.BoxGeometry())),
    query = () => hits(index, new T.Vector3())
  assert.deepEqual(query(), [])
  deck.visible = true
  assert.deepEqual(query(), [[sign.id, -1]])
  sign.layers.set(1)
  assert.deepEqual(query(), [])
  sign.layers.enable(0)
  solid.visible = false
  assert.deepEqual(query(), [])
  solid.visible = true
  solid.transparent = true
  assert.deepEqual(query(), [])
  solid.transparent = false
  deck.name = 'train-4'
  assert.deepEqual(query(), [])
  deck.name = ''
  deck.userData.cameraIgnore = true
  assert.deepEqual(query(), [])
  deck.userData.cameraIgnore = false
  sign.userData.cameraIgnore = true
  assert.deepEqual(query(), [])
  sign.userData.cameraIgnore = false
  assert.deepEqual(query(), [[sign.id, -1]])
})

test('Permanent exclusions do not occupy the grid, but an initially hidden solid can return', () => {
  const train = new T.Group(),
    ignored = new T.Group(),
    body = new T.SkinnedMesh(new T.BoxGeometry()),
    glass = new T.MeshBasicMaterial({ transparent: true }),
    solid = new T.MeshBasicMaterial({ visible: false }),
    sign = new T.Mesh(new T.BoxGeometry(), [glass, solid])
  train.name = 'train-8'
  train.add(new T.Mesh(new T.BoxGeometry()))
  ignored.userData.cameraIgnore = true
  ignored.add(new T.InstancedMesh(new T.BoxGeometry(), undefined, 3))
  body.add(new T.Mesh(new T.BoxGeometry()))
  sign.visible = false
  const index = build(train, ignored, body, new T.Mesh(new T.BoxGeometry(), [glass]), sign)
  assert.equal(index.count, 1)
  sign.visible = solid.visible = true
  assert.deepEqual(hits(index, new T.Vector3()), [[sign.id, -1]])
})

test('The full door travel is indexed in parent coordinates without moving the closed leaf', () => {
  const frame = new T.Group(),
    door = new T.Group(),
    panel = new T.Mesh(new T.BoxGeometry(0.1, 1, 0.1))
  frame.rotation.set(0, Math.PI / 2, 0.3)
  frame.scale.set(2, 0.4, 1)
  door.position.x = 10
  door.userData.slideOpenX = 0
  panel.position.set(0.4, 1, 0.1)
  frame.add(door)
  door.add(panel)
  const index = build(frame)
  assert.equal(door.position.x, 10)
  for (const x of [10, 5, 0]) {
    door.position.x = x
    assert.deepEqual(hits(index, panel.getWorldPosition(new T.Vector3())), [[panel.id, -1]])
  }
})

test('Rising supports are indexed over the full stroke even when the first pose is partway up', () => {
  const base = new T.Group(),
    rise = new T.Group()
  const rail = new T.Mesh(new T.BoxGeometry(0.18, 0.15, 0.12))
  base.rotation.set(0.17, -0.23, 0.51)
  base.scale.set(0.91, 1.9, 0.7)
  rise.userData.liftOpenY = 1.953
  rise.position.y = 0.85
  rise.add(rail)
  base.add(rise)
  const index = build(base)
  for (const y of [0.85, 1.953, 0]) {
    rise.position.y = y
    assert.deepEqual(hits(index, rail.getWorldPosition(new T.Vector3())), [[rail.id, -1]])
  }
})

test('City-scale slabs and sky occupy bounded space and visit at most once', () => {
  const slab = new T.Mesh(new T.BoxGeometry(1e6, 0.1, 1e6)),
    sky = new T.Mesh(new T.SphereGeometry(1e5, 8, 4)),
    index = build(slab, sky)
  assert.deepEqual(hits(index, new T.Vector3(-9, 1, 0), new T.Vector3(9, 1, 0)), [[sky.id, -1]])
  assert.deepEqual(hits(index, new T.Vector3(0, 2, 0), new T.Vector3(0, -2, 0)), [
    [slab.id, -1],
    [sky.id, -1],
  ])
})

test('A long sweep through sparse cells cannot revisit a local candidate', () => {
  const post = new T.Mesh(new T.BoxGeometry()),
    index = build(post)
  assert.deepEqual(hits(index, new T.Vector3(-2e4, 0, 0), new T.Vector3(2e4, 0, 0)), [[post.id, -1]])
})

test('Multiple boom rays refresh moving doors once per pose, ordinary queries still see live transforms', () => {
  const door = new T.Group()
  door.userData.slideOpenX = 2
  const panel = new T.Mesh(new T.BoxGeometry())
  door.add(panel)
  const index = build(door)
  let updates = 0
  const update = door.updateWorldMatrix
  door.updateWorldMatrix = function (...args) {
    updates++
    update.apply(this, args)
  }
  const p = new T.Vector3()
  const positions = []
  const check = (mesh) => positions.push(mesh.matrixWorld.elements[12])
  for (const x of [0.5, 1.5]) {
    door.position.x = x
    const sample = index.snapshot()
    for (let i = 0; i < 4; i++) sample(p, p, 0.1, check)
  }
  assert.equal(updates, 2)
  door.position.x = 2
  index.each(p, p, 0.1, check)
  assert.deepEqual(positions, [0.5, 0.5, 0.5, 0.5, 1.5, 1.5, 1.5, 1.5, 2])
})
