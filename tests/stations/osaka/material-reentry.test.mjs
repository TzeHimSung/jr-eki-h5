import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Scene } from 'three'
import { disposeScene } from '../../../src/core/lifecycle.ts'

test('Fallback visits repaint shared shop finishes after teardown, never transient screens or live canvases', async (t) => {
  const previous = globalThis.document
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  let allocations = 0
  globalThis.document = {
    createElement() {
      allocations++
      const surface = { paints: 0, getContext: () => ctx }
      const ctx = new Proxy({}, {
        get: () => () => {
          surface.paints++
          return ctx
        },
      })
      return surface
    },
  }
  const art = await import('../../../src/core/art.ts')
  const { Shop, wood } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
  const trim = wood.clone()
  const original = wood.map
  for (let visit = 0; visit < 3; visit++) {
    const before = allocations
    art.restoreModuleCanvases()
    const scene = new Scene()
    const shop = new Shop(scene)
    shop.block(0, 1, 0, 1, 1, 1, 0xffffff, trim)
    shop.light(0, 1, 0, 1, 1)
    art.contact(shop, 0, 0, 0, 1, 1)
    art.halo(scene, 0, 1, 0, 1)
    shop.finish()
    assert.equal(wood.map, original)
    assert.equal(trim.map, wood.map)
    const surfaces = scene.children.map((m) => m.material.map.image)
    assert.equal(surfaces.length, 4)
    for (const surface of surfaces) assert.ok(surface.width && surface.height && surface.paints, 'visit ' + visit)
    art.restoreModuleCanvases()
    assert.equal(allocations - before, visit ? surfaces.length : 0)
    const screen = shop.screen(512, 128, 1, () => {})
    shop.wall(0, 2, 0, 1, 0.25, 0, screen)
    shop.finish()
    const beforeExit = allocations
    disposeScene(scene, { dispose() {}, forceContextLoss() {} })
    art.resetArt()
    for (const surface of [...surfaces, screen.map.image]) assert.deepEqual([surface.width, surface.height], [0, 0])
    assert.equal(allocations, beforeExit, 'exiting should not rebuild canvases')
  }
})
