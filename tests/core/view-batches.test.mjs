import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
const solid = new T.MeshStandardMaterial()
import { viewBatches } from '../../src/core/viewBatches.ts'

test('Main-view batches preserve culling, instance colours, world transforms and shadow visibility', () => {
  const scene = new T.Scene(), g = new T.BoxGeometry()
  const source = Array.from({ length: 8 }, (_, i) => {
    const parent = new T.Group()
    parent.position.set(i - 3, 0, -10)
    const obj = new T.InstancedMesh(g, solid, 1)
    obj.setColorAt(0, new T.Color(i / 8, 1, 0))
    obj.castShadow = true
    parent.add(obj)
    scene.add(parent)
    return obj
  })
  source[1].parent.visible = false
  source[4].position.z = 50
  source[6].userData.vertexMotion = true
  source[7].instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.updateMatrixWorld(true)
  const camera = new T.PerspectiveCamera(60, 1, .1, 100)
  const f = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  function draw() {
    const out = []
    scene.traverseVisible(o => {
      if (o.isMesh && o.intersectsFrustum(f)) out.push(o)
    })
    return out
  }
  const expected = draw()
  const batches = viewBatches(scene, [solid])
  const main = () => batches.render(draw)
  const combined = main()
  assert.equal(combined.length, 3)
  const group = combined.at(-1)
  assert.equal(group.count, 4)
  assert.equal(group.castShadow, false)
  assert.equal(group.instanceMatrix.array[12], -3)
  assert.equal(group.instanceMatrix.array[28], -1)
  assert.equal(group.instanceColor.array[3], 0.25)
  assert.deepEqual(draw(), expected)
  assert.deepEqual(batches.render(() => { draw(); return draw() }), expected)
  source[1].parent.visible = true
  source[0].parent.position.y += 2
  scene.updateMatrixWorld(true)
  main()
  assert.equal(group.count, 5)
  assert.equal(group.instanceMatrix.array[13], 2)
  assert.equal(batches.stats.saved, 4)
  assert.throws(() => batches.render(() => { throw Error('cancel') }))
  assert.equal(draw().length, 7)
})
