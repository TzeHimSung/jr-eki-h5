import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { textureStream, visibleNear } from '../../src/core/runtime/textureStream.ts'

function setup() {
  const controller = new AbortController()
  const copies = []
  const versions = new Map()
  const renderer = {
    capabilities: { maxTextureSize: 4096 },
    initTexture(map) {
      if (versions.get(map) === map.version) return
      versions.set(map, map.version)
      map.onUpdate?.(map)
    },
    copyTextureToTexture(src, dst, box, offset) {
      assert.equal(src.image, dst.image)
      assert.equal(versions.get(dst), dst.version)
      copies.push({
        y: offset.y,
        start: box.min.y,
        rows: box.max.y - box.min.y,
        mip: dst.mipmapsAutoUpdate,
        map: dst,
      })
    },
  }
  const stream = textureStream(renderer, controller.signal)
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.1, 500)
  const p = new T.Vector3()
  const step = (time, busy = false) => stream.step(camera, p, time, busy)
  function add(z = -25, map = new T.CanvasTexture({ width: 1536, height: 1531 })) {
    const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map }))
    mesh.position.z = z
    mesh.updateMatrixWorld()
    mesh.geometry.computeBoundingSphere()
    stream.track(mesh)
    return map
  }
  return { controller, copies, versions, stream, renderer, add, step, p, camera }
}

test('stream an atlas once, with one bounded strip per free frame and mip generation at completion', () => {
  const { stream, add, step, versions, copies } = setup()
  const map = add()
  add(-23, map)
  const warm = add(-12)
  warm.onUpdate(warm)
  step(0, true)
  assert.equal(copies.length, 0)
  for (let i = 1; i <= 18; i++) {
    const n = copies.length
    step(i * 0.05)
    assert.ok(copies.length - n <= 1)
  }
  assert.equal(stream.stats.streamed, 1)
  assert.equal(versions.get(map), map.version)
  assert.equal(map.onUpdate, null)
  let total = 0
  for (const part of copies) {
    assert.equal(part.map, map)
    assert.equal(part.start, total)
    assert.equal(part.y, total)
    assert.ok(part.rows * map.image.width * 4 <= 2 * 1024 * 1024)
    total += part.rows
    assert.equal(part.mip, total === map.image.height)
  }
  assert.equal(total, map.image.height)
  assert.equal(stream.stats.bytes, total * map.image.width * 4)
})

test('a turn into a partial texture always gets a complete regular upload, including later live updates', () => {
  const { renderer, versions, add, step, copies, stream } = setup()
  const map = add()
  step(0)
  assert.equal(copies.length, 1)
  assert.equal(map.source.dataReady, true)
  assert.equal(map.mipmapsAutoUpdate, true)
  assert.notEqual(versions.get(map), map.version)
  renderer.initTexture(map)
  assert.equal(stream.stats.fallback, 1)
  map.needsUpdate = true
  step(0.25)
  assert.equal(copies.length, 1)
  assert.notEqual(versions.get(map), map.version)
})

test('do not stream far or rear maps, restart stale images via normal drawing and detach on abort', () => {
  const { camera, controller, add, step, copies } = setup()
  const far = add(-700)
  const rear = add(30)
  step(0)
  assert.equal(copies.length, 0)
  camera.rotation.y = Math.PI
  step(0.4)
  assert.equal(copies[0].map, rear)
  rear.needsUpdate = true
  step(0.5)
  assert.equal(copies.length, 1)
  controller.abort()
  assert.equal(far.onUpdate, null)
  assert.equal(rear.onUpdate, null)
  step(0.6)
  assert.equal(copies.length, 1)
})

test('return the prefetch budget on actual use and only evict untouched predictions', () => {
  const { p, stream, step, controller } = setup()
  const mats = []
  let drawn = 0
  const original = () => drawn++
  const disposed = []
  for (let i = 0; i < 5; i++) {
    const map = new T.CanvasTexture({ width: 2048, height: 2048 })
    const m = new T.MeshBasicMaterial({ map })
    const mesh = new T.Mesh(new T.BoxGeometry(), m)
    mesh.position.z = -20 - i
    mesh.updateMatrixWorld()
    m.onBeforeRender = original
    map.addEventListener('dispose', () => disposed.push(i))
    mats.push(m)
    stream.track(mesh)
  }
  for (let i = 0; i < 40; i++) step(i * 0.05)
  assert.equal(stream.stats.streamed, 2)
  mats[0].onBeforeRender()
  assert.equal(drawn, 1)
  assert.equal(mats[0].onBeforeRender, original)
  for (let i = 40; i < 60; i++) step(i * 0.05)
  assert.equal(stream.stats.streamed, 3)
  assert.equal(stream.stats.used, 1)
  p.x = 40
  step(3.1)
  assert.deepEqual(disposed, [1, 2])
  controller.abort()
  assert.ok(mats.every((m) => m.onBeforeRender === original && m.map.onUpdate === null))
})

test('keep existing callbacks and renderer-owned texture types intact', () => {
  const { add, step, copies, stream } = setup()
  const map = new T.CanvasTexture({ width: 1536, height: 1024 })
  const update = () => {}
  map.onUpdate = update
  add(-2, map)
  add(-4, new T.Texture({ width: 2048, height: 1024 }))
  add(-3, new T.CanvasTexture({ width: 8000, height: 1024 }))
  add(-5, new T.CanvasTexture({ width: 128, height: 32 }))
  step(0)
  assert.equal(stream.stats.tracked, 0)
  assert.equal(copies.length, 0)
  assert.equal(map.onUpdate, update)
})

test('predict entry into a hidden zone without changing the actual visibility', () => {
  const { p, step, copies, stream } = setup()
  const group = new T.Group()
  const mesh = new T.Mesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture({ width: 1024, height: 1024 }) }),
  )
  group.add(mesh)
  group.position.z = -100
  group.updateMatrixWorld()
  const show = visibleNear(group, (pos) => pos.z < -3)
  show(p)
  stream.track(mesh)
  step(0)
  assert.equal(copies.length, 0)
  p.z = -1
  step(0.4)
  assert.equal(copies.length, 1)
  assert.equal(group.visible, false)
  p.z = -4
  show(p)
  assert.equal(group.visible, true)
})

test('under texture pressure retire only long-hidden static maps and reload them when a zone reopens', () => {
  const { stream, step, renderer, controller, versions } = setup()
  const hidden = new T.Group()
  const shared = new T.Group()
  const bind = (group, map) => {
    const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map }))
    group.add(mesh)
    stream.track(mesh)
  }
  const disposed = []
  const maps = Array.from({ length: 18 }, (_, i) => {
    const size = i === 2 ? 512 : 4096
    const map = new T.CanvasTexture({ width: size, height: size })
    bind(hidden, map)
    if (i === 0) bind(shared, map)
    map.addEventListener('dispose', () => {
      disposed.push(i)
      versions.delete(map)
    })
    if (i === 3) stream.prime(map)
    else renderer.initTexture(map)
    return map
  })
  maps[1].needsUpdate = true
  step(0, true)
  hidden.visible = false
  step(1, true)
  assert.deepEqual(disposed, [])
  hidden.visible = true
  step(2, true)
  hidden.visible = false
  step(3, true)
  step(3.5, true)
  assert.deepEqual(disposed, [])
  step(6, true)
  assert.ok(disposed.length > 0 && disposed.length < maps.length)
  assert.ok(!disposed.includes(0) && !disposed.includes(1))
  assert.ok(!disposed.includes(3), 'keep explicitly primed cutouts ready for the first approach')
  assert.ok(disposed.includes(2), 'smaller static signs also contribute to residency')
  const map = maps[disposed.find((i) => i !== 2)]
  assert.equal(map.image.width, 4096)
  assert.equal(typeof map.onUpdate, 'function')
  hidden.visible = true
  renderer.initTexture(map)
  assert.equal(map.onUpdate, null)
  assert.equal(versions.get(map), map.version)
  controller.abort()
  assert.ok(maps.every((m) => m.onUpdate === null))
})

test('A nearby atlas behind an inactive floor needs an activation prediction to prefetch', () => {
  const { step, copies, stream } = setup()
  const group = new T.Group()
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({
    map: new T.CanvasTexture({ width: 2048, height: 1184 }),
  }))
  group.add(mesh)
  group.position.set(0, 6, -10)
  group.visible = false
  group.updateMatrixWorld()
  stream.track(mesh)
  step(0)
  assert.equal(copies.length, 0)
  group.visible = true
  step(0.4)
  assert.equal(copies.length, 1)
})

test('approaching a closed group spreads its small textures over free frames without revealing it', () => {
  const { step, copies, stream, p, renderer, controller } = setup()
  const group = new T.Group()
  const show = visibleNear(group, eye => eye.z < -3)
  show(p)
  const maps = Array.from({ length: 6 }, () => {
    const map = new T.CanvasTexture({ width: 512, height: 512 })
    const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map }))
    group.add(mesh)
    stream.track(mesh)
    return map
  })
  group.position.z = -20
  group.updateMatrixWorld()
  step(0)
  assert.equal(copies.length, 0)
  p.z = -1
  step(0.4)
  assert.equal(copies.length, 1)
  assert.equal(group.visible, false)
  step(0.42, true)
  assert.equal(copies.length, 1)
  const [demand, changed] = maps.filter(m => m !== copies[0].map)
  renderer.initTexture(demand)
  changed.needsUpdate = true
  for (let i = 1; i <= 5; i++) {
    const n = copies.length
    step(0.42 + i / 50)
    assert.ok(copies.length <= n + 1)
  }
  assert.equal(new Set(copies.map(c => c.map)).size, 4)
  assert.ok(!copies.some(c => c.map === demand || c.map === changed))
  assert.equal(group.visible, false)
  controller.abort()
  assert.ok(maps.every(m => m.onUpdate === null))
})
