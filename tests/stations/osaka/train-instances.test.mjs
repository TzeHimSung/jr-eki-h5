import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bindCars, gpuCarBatches } from '../../../src/stations/osaka/rail/railMotion.ts'
import { tracks, carAt, carLength, trackAt } from '../../../src/stations/osaka/rail/rail.ts'
import { tightenBatchBounds } from '../../../src/core/batchBounds.ts'
import { disposeScene } from '../../../src/core/lifecycle.ts'

function compile(material, source = T.ShaderLib.standard.vertexShader) {
  const shader = { vertexShader: source, uniforms: {} }
  material.onBeforeCompile(shader)
  assert.match(shader.vertexShader, /#define instanceMatrix/)
  return shader.uniforms
}

test('GPU batches keep their rest matrices and match the CPU rig on curves, at endpoints and with both door slides', () => {
  const source = new T.MeshStandardMaterial()
  source.onBeforeCompile = (s) => {
    s.uniforms.surface = { value: 1 }
  }
  const key = source.customProgramCacheKey()
  const keys = new Set()
  for (const t of tracks) {
    const group = new T.Group()
    const n = t.cars * 3
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), source, n)
    group.add(mesh)
    const half = (t.cars * carLength) / 2
    for (let i = 0; i < n; i++) {
      const x = (Math.floor(i / 3) + 0.5) * carLength - half + [-10.1, 0, 9.98][i % 3]
      mesh.setMatrixAt(
        i,
        new T.Matrix4()
          .makeRotationY(i)
          .scale(new T.Vector3(1, 2, 3))
          .setPosition(x, 2, -1),
      )
    }
    const cpu = group.clone()
    const reference = bindCars(cpu, t.cars)
    const pose = gpuCarBatches()(group, t.cars)
    const base = mesh.instanceMatrix.array.slice()
    tightenBatchBounds(mesh)
    assert.equal(mesh.boundingBox, null, 'a rest box would clip bent cars')
    assert.notEqual(mesh.material, source)
    assert.equal(mesh.material.color, source.color)
    assert.equal(source.customProgramCacheKey(), key)
    keys.add(mesh.material.customProgramCacheKey())
    const uniforms = compile(mesh.material)
    assert.equal(uniforms.surface.value, 1)
    const depth = compile(mesh.customDepthMaterial, T.ShaderLib.depth.vertexShader)
    assert.equal(uniforms.railPose.value, depth.railPose.value)
    for (const [offset, slide] of [
      [-355, 0],
      [0, -0.659],
      [0, 0.659],
      [410, 0],
    ]) {
      const mid = trackAt(t, offset)
      const frames = Array.from({ length: t.cars }, (_, i) => {
        const p = carAt(t, offset + (i + 0.5) * carLength - half)
        return new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x - mid.x, 0, p.z - mid.z)
      })
      reference(frames, slide)
      pose(frames, slide)
      const bounds = new T.Box3()
      mesh.intersectsFrustum({
        intersectsBox(box) {
          bounds.copy(box)
          return true
        },
      })
      for (let i = 0; i < n; i++) {
        const m = new T.Matrix4()
        mesh.getMatrixAt(i, m)
        const car = m.elements[3]
        m.elements[3] = 0
        const [c, s, x, z] = uniforms.railPose.value.image.data.slice(car * 4, car * 4 + 4)
        const frame = new T.Matrix4().set(c, 0, -s, x, 0, 1, 0, 0, s, 0, c, z, 0, 0, 0, 1)
        m.premultiply(frame)
        const expected = new T.Matrix4()
        cpu.children[0].getMatrixAt(i, expected)
        const part = new T.Box3()
          .setFromBufferAttribute(mesh.geometry.attributes.position)
          .applyMatrix4(expected)
        assert.ok(bounds.containsBox(part), 'every posed part must remain in the culling volume')
        m.elements.forEach((v, k) => assert.ok(Math.abs(v - expected.elements[k]) < 0.00004))
      }
      assert.equal(mesh.instanceMatrix.version, 0)
      assert.deepEqual(mesh.instanceMatrix.array, base)
    }
  }
  assert.equal(keys.size, 1, 'one program variant across all train lengths')
})

test('different trains share programs but never poses, and release their depth materials on exit', () => {
  const scene = new T.Scene()
  const source = new T.MeshBasicMaterial()
  const bind = gpuCarBatches()
  const rigs = [1, 2].map((offset) => {
    const group = new T.Group()
    scene.add(group)
    for (let i = 0; i < 2; i++) group.add(new T.InstancedMesh(new T.BoxGeometry(), source, 1))
    bind(group, 1)([new T.Matrix4().makeTranslation(offset, 0, 0)])
    assert.equal(group.children[0].material, group.children[1].material)
    return group.children[0]
  })
  assert.equal(rigs[0].material, rigs[1].material)
  const palette = compile(rigs[0].material).railPose.value
  assert.equal(palette.image.data[2], 1)
  assert.equal(palette.image.data[6], 2)
  assert.equal(rigs[1].instanceMatrix.array[3], 1)
  let released = 0
  rigs[0].customDepthMaterial.addEventListener('dispose', () => released++)
  palette.addEventListener('dispose', () => released++)
  disposeScene(scene, { dispose() {}, forceContextLoss() {} })
  assert.equal(released, 2)
})

test('test each pass independently against the moving train instead of its long rest sphere', () => {
  const group = new T.Group()
  const mesh = new T.InstancedMesh(new T.BoxGeometry(19, 4, 3), new T.MeshBasicMaterial(), 2)
  group.add(mesh)
  const frames = [-10, 10].map((x, i) => {
    const frame = new T.Matrix4().makeTranslation(x, 0, 0)
    mesh.setMatrixAt(i, frame)
    return frame
  })
  const pose = gpuCarBatches()(group, 2)
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 50)
  const frustum = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  pose(frames)
  group.position.set(0, 8, -20)
  group.updateMatrixWorld()
  assert.ok(!mesh.intersectsFrustum(frustum))
  group.position.y = 0
  group.updateMatrixWorld()
  assert.ok(mesh.intersectsFrustum(frustum))
  for (const frame of frames) frame.elements[14] += 30
  pose(frames)
  assert.ok(!mesh.intersectsFrustum(frustum))
})
