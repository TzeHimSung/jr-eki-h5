import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { AnimatedGroup } = await import('../../src/core/art.ts')
test('A culled crowd rig skips the matrix traversal but catches up when it returns', () => {
  const scene = new T.Scene(),
    v = new AnimatedGroup(),
    bone = new T.Bone()
  v.add(bone)
  scene.add(v)
  scene.updateMatrixWorld(true)
  v.visible = false
  v.position.set(110, 0, 41)
  bone.position.set(1, 2, 3)
  scene.updateMatrixWorld()
  assert.equal(bone.matrixWorld.elements[12], 0)
  v.visible = true
  scene.updateMatrixWorld()
  assert.deepEqual(bone.matrixWorld.elements.slice(12, 15), [111, 2, 44])
})
