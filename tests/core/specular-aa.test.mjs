import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withStationSpecularAA } from '../../src/core/specularAA.ts'

test('Station Specular AA injects normal-variance & distance roughness AA into lights_physical_fragment and restores on error', () => {
  const key = 'lights_physical_fragment'
  const native = T.ShaderChunk[key]
  assert.throws(
    () =>
      withStationSpecularAA(() => {
        const source = T.ShaderChunk[key]
        assert.notEqual(source, native)
        assert.match(source, /dFdx\(\s*normal\s*\)/)
        assert.match(source, /dFdy\(\s*normal\s*\)/)
        assert.match(source, /dFdx\(\s*vViewPosition\s*\)/)
        assert.match(source, /aaNormVar/)
        assert.match(source, /aaDistVar/)
        // Nested call is idempotent and does not double-inject.
        withStationSpecularAA(() => {
          assert.equal(T.ShaderChunk[key], source)
        })
        assert.equal(T.ShaderChunk[key], source)
        throw Error('interrupted physical shader compile')
      }),
    /interrupted physical shader compile/,
  )
  assert.equal(T.ShaderChunk[key], native)
})
