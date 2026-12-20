import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { drawingSurface, context2D } from '../../src/core/canvas.ts'
import { disposeScene } from '../../src/core/lifecycle.ts'

test('release owned canvas storage on scene teardown only, preserving borrowed canvases and shared texture use', (t) => {
  const previous = globalThis.document
  globalThis.document = {
    createElement: () => ({
      getContext(type, options) {
        assert.equal(type, '2d')
        assert.equal(options?.willReadFrequently, true)
        return {}
      },
    }),
  }
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  const surface = drawingSurface(1024, 1024)
  context2D(surface)
  const borrowed = { width: 512, height: 512 }
  const owned = new T.CanvasTexture(surface)
  const scene = new T.Scene()
  for (const map of [owned, owned.clone(), new T.CanvasTexture(borrowed)])
    scene.add(new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ map })))
  owned.dispose() // speculative eviction can be followed by a real draw
  assert.equal(surface.width, 1024)
  disposeScene(scene, { dispose() {}, forceContextLoss() {} })
  assert.deepEqual([surface.width, surface.height], [0, 0])
  assert.deepEqual([borrowed.width, borrowed.height], [512, 512])
})
