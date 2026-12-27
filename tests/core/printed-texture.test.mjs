import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { printedAtlas, advanceAtlas, needsPrint, printedTexture, withDeferredPrints, resizeSign } from '../../src/core/printedTexture.ts'
import { textureStream } from '../../src/core/runtime/textureStream.ts'
import { disposeScene } from '../../src/core/lifecycle.ts'

test('only a device build may defer static ink, including first upload, clones, resizing and teardown', async t => {
  const writes = []
  const previous = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({ scale() {} }) }) }
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  const print = (name, whole = false) => printedTexture(1024, 512, () => writes.push(name), whole)
  print('eager')
  const [atlas, sign, unused] = await withDeferredPrints(async () =>
    [print('atlas'), print('sign', true), print('unused')])
  assert.deepEqual(writes, ['eager'])
  assert.equal(atlas.source.data.width, 1024)
  const copy = atlas.clone()
  assert.equal(copy.image, atlas.image)
  resizeSign(atlas, 2)
  assert.equal(atlas.image.width, 1024)
  resizeSign(sign, 2)
  assert.equal(sign.image.width, 256)
  resizeSign(sign, 0)
  assert.equal(sign.image.width, 1024)
  const scene = new T.Scene()
  scene.add(new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ map: unused })))
  disposeScene(scene, { dispose() {}, forceContextLoss() {} })
  assert.equal(unused.source.data.width, 0)
  await assert.rejects(withDeferredPrints(async () => { throw Error('cancelled') }))
  print('restored')
  assert.deepEqual(writes, ['eager', 'atlas', 'sign', 'sign', 'restored'])
})

test('preparing neighbouring platforms is bounded and camera turns never repaint their ink', async t => {
  const previous = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({ scale() {} }) }) }
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  const controller = new AbortController()
  const renderer = {
    capabilities: { maxTextureSize: 4096 },
    initTexture(map) {
      void map.image
      map.onUpdate?.(map)
    },
  }
  const stream = textureStream(renderer, controller.signal)
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.1, 300)
  const p = new T.Vector3()
  let count = 0
  const maps = await withDeferredPrints(async () =>
    Array.from({ length: 256 }, () => printedTexture(1024, 320, () => count++, true)),
  )
  const plane = new T.PlaneGeometry(1, 0.3)
  // A text-heavy directory just beyond the normal range should prepare
  // its ink too, even when there is no spare allowance for a GPU upload.
  const directory = maps.at(-1)
  directory.userData.prepaint = true
  for (const map of maps) {
    const mesh = new T.Mesh(plane, new T.MeshBasicMaterial({ map }))
    mesh.position.z = map === directory ? -185 : -100
    mesh.updateMatrixWorld()
    stream.track(mesh)
  }
  stream.density(camera, 2160, p)
  assert.equal(count, 0)
  stream.prepareSigns(p)
  assert.equal(count, 256)
  assert.equal(needsPrint(directory), false)
  assert.equal(directory.source.data.width, 256)
  assert.equal(typeof directory.onUpdate, 'function')
  assert.ok(stream.stats.preparedBytes > 19 * 1024 ** 2)
  assert.ok(stream.stats.preparedBytes <= 20 * 1024 ** 2)
  assert.equal(stream.stats.residentBytes, stream.stats.preparedBytes)
  camera.position.set(9, 0, 0)
  stream.density(camera, 2160, p)
  assert.equal(stream.stats.promotions, 0)
  p.z = -98
  stream.density(camera, 2160, p)
  assert.equal(stream.stats.residentBytes, 0)
  assert.equal(maps[0].image.width, 1024)
  assert.equal(count, 257)
  controller.abort()
})

test('Advancing through a row of resident signs spreads promotions, jumping resolves all immediately', async t => {
  const original = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({ scale() {} }) }) }
  t.after(() => {
    if (original) globalThis.document = original
    else delete globalThis.document
  })
  const controller = new AbortController()
  const renderer = {
    capabilities: { maxTextureSize: 4096 },
    initTexture(map) { void map.image; map.onUpdate?.(map) },
  }
  const stream = textureStream(renderer, controller.signal)
  const camera = new T.PerspectiveCamera(56, 16 / 9, .1, 500)
  const p = new T.Vector3()
  const signs = await withDeferredPrints(async () =>
    Array.from({ length: 6 }, () => printedTexture(1024, 320, () => {}, true)),
  )
  for (const map of signs) {
    const mesh = new T.Mesh(new T.PlaneGeometry(1, 0.3), new T.MeshBasicMaterial({ map }))
    mesh.position.z = -24
    mesh.updateMatrixWorld()
    stream.track(mesh)
  }
  stream.density(camera, 1440, p)
  for (const map of signs) renderer.initTexture(map)
  assert.equal(signs[0].image.width, 256)
  p.z = -3.8
  stream.density(camera, 1440, p)
  assert.ok(signs.every(m => m.image.width === 256))
  p.z = -5.8
  for (let i = 1; i <= signs.length; i++) {
    stream.density(camera, 1440, p)
    assert.equal(signs.filter(m => m.image.width === 512).length, i)
  }
  p.z = -23
  stream.density(camera, 1440, p)
  assert.ok(signs.every(m => m.image.width === 1024))
  controller.abort()
})

test('an atlas paints incrementally but a draw or clone always gets all the remaining panels', async t => {
  const prev = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({}) }) }
  t.after(() => { if (prev) globalThis.document = prev; else delete globalThis.document })
  const ink = []
  const make = () => printedAtlas(2048, 960, ['a', 'b', 'c'], (_, key) => ink.push(key))
  const a = await withDeferredPrints(async () => make())
  const copy = a.clone()
  assert.equal(advanceAtlas(a, 0), true)
  assert.deepEqual(ink, ['a'])
  assert.equal(needsPrint(copy), true)
  assert.equal(advanceAtlas(copy, 0), true)
  assert.deepEqual(ink, ['a', 'b'])
  assert.equal(copy.image, a.image)
  assert.equal(advanceAtlas(a, 0), false)
  assert.deepEqual(ink, ['a', 'b', 'c'])
  make()
  assert.deepEqual(ink, ['a', 'b', 'c', 'a', 'b', 'c'])
})

test('painting a predicted atlas and uploading its first strip use separate frames', async t => {
  const prev = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({}) }) }
  t.after(() => { if (prev) globalThis.document = prev; else delete globalThis.document })
  const controller = new AbortController()
  let copies = 0
  const stream = textureStream({
    capabilities: { maxTextureSize: 4096 },
    initTexture() {},
    copyTextureToTexture() { copies++ },
  }, controller.signal)
  const camera = new T.PerspectiveCamera()
  const p = new T.Vector3()
  let ink = 0
  const map = await withDeferredPrints(async () => printedAtlas(2048, 960, [0], () => ink++))
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ map }))
  mesh.position.z = -10
  mesh.updateMatrixWorld()
  stream.track(mesh)
  stream.step(camera, p, 0, true)
  assert.equal(ink, 0)
  stream.step(camera, p, 0.1, false)
  assert.equal(ink, 1)
  assert.equal(copies, 0)
  stream.step(camera, p, 0.2, false)
  assert.equal(copies, 1)
  controller.abort()
  assert.equal(map.onUpdate, null)
})

test('FSR defers walking sign changes until submission, yields once when busy and flushes on jumps', async t => {
  const previous = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({ scale() {} }) }) }
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  const controller = new AbortController()
  t.after(() => controller.abort())
  let uploads = 0, strips = 0
  const renderer = {
    capabilities: { maxTextureSize: 4096 },
    initTexture(map) {
      void map.image
      if (map.source.dataReady) {
        uploads++
        map.onUpdate?.(map)
      }
    },
    copyTextureToTexture() { strips++ },
  }
  const stream = textureStream(renderer, controller.signal)
  const camera = new T.PerspectiveCamera(56, 16 / 9, .1, 500)
  const p = new T.Vector3()
  const maps = await withDeferredPrints(async () =>
    Array.from({ length: 3 }, () => printedTexture(1024, 320, () => {}, true)),
  )
  const track = map => {
    const mesh = new T.Mesh(new T.PlaneGeometry(1, .3), new T.MeshBasicMaterial({ map }))
    mesh.position.z = -24
    mesh.updateMatrixWorld()
    stream.track(mesh)
  }
  maps.forEach(track)
  const density = (height = 1440) => stream.density(camera, height, p, true)
  const widths = () => maps.map(m => m.source.data.width)
  density()
  maps.forEach(m => renderer.initTexture(m))
  assert.deepEqual(widths(), [256, 256, 256])
  p.z = -3.8
  density()
  stream.step(camera, p, 0, false)
  p.z = -5.8
  density()
  assert.deepEqual(widths(), [256, 256, 256])
  stream.step(camera, p, .2, true)
  assert.equal(uploads, 3)
  density()
  stream.step(camera, p, .25, true)
  assert.deepEqual(widths(), [512, 256, 256])
  assert.equal(uploads, 4)
  track(new T.CanvasTexture({ width: 1536, height: 1024 }))
  density()
  stream.step(camera, p, .3, false)
  assert.equal(strips, 0)
  assert.equal(stream.stats.signFrames, 2)
  density()
  p.z = -23
  density()
  assert.deepEqual(widths(), [1024, 1024, 1024])
  stream.step(camera, p, .4, false)
  assert.equal(strips, 1)
  assert.equal(stream.stats.signFrames, 2)
  p.z = 0
  density()
  assert.deepEqual(widths(), [256, 256, 256])
  density(2880)
  assert.deepEqual(widths(), [512, 512, 512])
})

test('FSR spreads first use of eligible distant signs over free frames within the shared entry budget', async t => {
  const prev = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({ scale() {} }) }) }
  t.after(() => { if (prev) globalThis.document = prev; else delete globalThis.document })
  const controller = new AbortController()
  t.after(() => controller.abort())
  const painted = []
  const stream = textureStream({
    capabilities: { maxTextureSize: 4096 },
    initTexture(map) {
      void map.image
      map.onUpdate?.(map)
    },
  }, controller.signal)
  const camera = new T.PerspectiveCamera(56, 16 / 9, .1, 500)
  const p = new T.Vector3()
  const plane = new T.PlaneGeometry(1, .3)
  const hidden = new T.Group()
  hidden.visible = false
  const maps = await withDeferredPrints(async () =>
    Array.from({ length: 200 }, (_, i) => printedTexture(1024, 320, () => painted.push(i), true)),
  )
  maps.forEach((map, i) => {
    const mesh = new T.Mesh(plane, new T.MeshBasicMaterial({ map }))
    if (i === 1) hidden.add(mesh)
    if (i === 2) mesh.visible = false
    mesh.position.z = i === 0 ? -95 : -175
    mesh.updateMatrixWorld()
    stream.track(mesh)
  })
  stream.density(camera, 2160, p)
  stream.prepareSigns(p)
  const bytes = stream.stats.preparedBytes
  assert.equal(bytes, Math.ceil(256 * 80 * 4 * 4 / 3))
  stream.step(camera, p, 0, false)
  assert.deepEqual(painted, [0])
  p.z = -2
  stream.density(camera, 2160, p, true)
  stream.step(camera, p, .2, true)
  assert.deepEqual(painted, [0])
  stream.density(camera, 2160, p, true)
  stream.step(camera, p, .3, false)
  assert.deepEqual(painted, [0, 3])
  stream.step(camera, p, .4, false)
  assert.deepEqual(painted, [0, 3, 4])
  for (let i = 1; i <= 200; i++) stream.step(camera, p, i, false)
  const cap = 20 * 1024 ** 2
  assert.equal(painted.length, Math.floor(cap / bytes))
  assert.equal(stream.stats.signPreloads, painted.length - 1)
  assert.equal(stream.stats.preparedBytes, stream.stats.residentBytes)
  assert.ok(stream.stats.preparedBytes <= cap)
  assert.ok(needsPrint(maps[1]) && needsPrint(maps[2]) && needsPrint(maps.at(-1)))
  void maps.at(-1).image
  assert.equal(painted.at(-1), maps.length - 1)
})
