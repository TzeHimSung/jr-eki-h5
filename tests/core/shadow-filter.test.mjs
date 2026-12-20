import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { withStationPCF } from '../../src/core/shadows.ts'
import { tightenBatchBounds } from '../../src/core/batchBounds.ts'

test('Station PCF retains depth bias in both conventions and restores the renderer after an exception', () => {
  const key = 'shadowmap_pars_fragment'
  const native = T.ShaderChunk[key]
  assert.throws(
    () =>
      withStationPCF(() => {
        const source = T.ShaderChunk[key]
        const start = source.indexOf('float getShadow( sampler2DShadow')
        assert.ok(start >= 0)
        const block = source.slice(start, source.indexOf('#elif defined( SHADOWMAP_TYPE_VSM', start))
        assert.doesNotMatch(block, /gl_FragCoord|vogelDiskSample/)
        assert.match(block, /shadowCoord.z -= shadowBias/)
        assert.match(block, /shadowCoord.z \+= shadowBias/)
        assert.match(block, /shadowRadius < 1.0/)
        assert.equal((block.match(/texture\s*\(/g) ?? []).length, 5) // single or four, in separate branches
        assert.match(block, /mix\( 1.0, shadow, shadowIntensity \)/)
        throw Error('interrupted shader compile')
      }),
    /interrupted shader compile/,
  )
  assert.equal(T.ShaderChunk[key], native)
})

test('Paired PCF samples reconstruct a separable 3x3 kernel continuously across texel boundaries', () => {
  const visibility = [0, 1, 0, 0, 1, 1, 0, 1, 0]
  const hardware = (x) => {
    const i = Math.floor(x)
    return visibility[i] + (visibility[i + 1] - visibility[i]) * (x - i)
  }
  for (const weight of [0.5, 1]) {
    for (let j = 0; j <= 512; j++) {
      const x = 2 + j / 128,
        base = Math.floor(x),
        f = x - base
      const a = 1 + weight - f,
        b = weight + f
      const left = base - (weight * (1 - f)) / a
      const right = base + 1 + (weight * f) / b
      const paired = (a * hardware(left) + b * hardware(right)) / (a + b)
      const reference = (weight * hardware(x - 1) + hardware(x) + weight * hardware(x + 1)) / (1 + 2 * weight)
      assert.ok(Math.abs(paired - reference) < 1e-6)
    }
  }
})

function blocks() {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 2)
  for (const i of [0, 1]) mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(i ? 14 : -14, 0, 0))
  mesh.computeBoundingSphere()
  mesh.updateMatrixWorld()
  return mesh
}
const view = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().makeOrthographic(-1, 1, 1, -1, 0.1, 20))

test('Thin batches reject false sphere hits but keep the last visible instance after a parent moves', () => {
  const mesh = blocks()
  const parent = new T.Group()
  parent.add(mesh)
  parent.position.set(0, 8, -10)
  parent.updateMatrixWorld()
  assert.equal(mesh.intersectsFrustum(view), true)
  tightenBatchBounds(mesh)
  assert.equal(mesh.intersectsFrustum(view), false)
  parent.rotation.z = Math.PI / 2
  parent.position.y = 14
  parent.updateMatrixWorld()
  assert.equal(mesh.intersectsFrustum(view), true)
  parent.rotation.z = 0
  parent.updateMatrixWorld()
  assert.equal(mesh.intersectsFrustum(view), false)
})

test('Dynamic, resized or rewritten instances never use an obsolete static bound', () => {
  for (const mode of ['dynamic', 'matrix', 'count']) {
    const mesh = blocks()
    mesh.position.set(0, 6, -10)
    mesh.updateMatrixWorld()
    if (mode === 'dynamic') mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    tightenBatchBounds(mesh)
    if (mode !== 'dynamic') assert.equal(mesh.intersectsFrustum(view), false)
    mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, -6, 0))
    mesh.computeBoundingSphere()
    if (mode === 'matrix') mesh.instanceMatrix.needsUpdate = true
    if (mode === 'count') mesh.count = 1
    assert.ok(mesh.intersectsFrustum(view))
  }
})
