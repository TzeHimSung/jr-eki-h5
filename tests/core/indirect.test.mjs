import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { indirectLight } from '../../src/core/indirect.ts'

test('indirect light keeps the previous receiver only while view and resolution are continuous', () => {
  const camera = new T.PerspectiveCamera(55,16/9,.15,400)
  const hdr = new T.WebGLRenderTarget(2560, 1440)
  const bounce = indirectLight(camera, hdr, true)
  function tick(floor = 6, revision = 0) {
    camera.updateMatrixWorld()
    bounce.prepare(floor, revision)
    assert.notEqual(bounce.target.texture, bounce.material.uniforms.oldLight.value)
    return bounce.material.uniforms.reuse.value
  }
  assert.equal(tick(), false)
  const first = bounce.target
  assert.equal(first.width, 1280)
  camera.position.z += .05
  assert.equal(tick(), true)
  assert.equal(bounce.material.uniforms.oldLight.value, first.texture)
  assert.ok(Math.abs(bounce.material.uniforms.fromView.value.elements[15] + .05) < .0001)
  assert.equal(tick(12), false)
  assert.equal(tick(12, 4), false)
  assert.equal(tick(12, 4), true)
  bounce.reset()
  assert.equal(tick(12, 4), false)
  assert.equal(tick(12, 4), true)
  camera.position.x = 5
  assert.equal(tick(12, 4), false)
  camera.rotation.y += Math.PI / 3
  assert.equal(tick(12, 4), false)
  camera.layers.set(1)
  assert.equal(tick(12, 4), false)
  hdr.setSize(1707, 960)
  assert.equal(tick(12, 4), false)
  assert.equal(bounce.target.width, 853)
  assert.equal(tick(12, 4), true)
  const plain = indirectLight(camera, hdr)
  plain.prepare(null, 0)
  const only = plain.target
  plain.prepare(null, 0)
  assert.equal(plain.target, only)
  assert.equal(plain.stats.reused, 0)
  plain.dispose()
  bounce.dispose()
  hdr.dispose()
})
