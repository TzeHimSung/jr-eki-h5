import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { objectMotion, motionSource, trackMovingParts } from '../../src/core/objectMotion.ts'

test('Motion follows actor identities across reordered batches and skips stale or discontinuous poses', () => {
  const scene = new T.Scene(), body = new T.BoxGeometry(), model = new T.Matrix4()
  const a = {}, b = {}
  const motion = objectMotion(scene)
  assert.equal(motionSource(scene), motion)
  const pose = (actor, x) => motion.rigid(actor, body, model.makeTranslation(x, 0, 0))
  motion.begin()
  pose(a, 4)
  pose(b, 9)
  assert.equal(motion.draws.length, 0)
  motion.begin()
  pose(b, 9.5)
  pose(a, 4.25)
  assert.equal(motion.draws.length, 2)
  assert.deepEqual([12, 28, 44, 60].map(i => motion.transforms[i]), [9.5, 9, 4.25, 4])
  motion.begin()
  pose(b, 9.5)
  assert.equal(motion.draws.length, 0, 'stationary surfaces use camera reprojection')
  motion.begin()
  pose(a, 5)
  pose(b, -80)
  assert.equal(motion.draws.length, 0, 'no history across an absence or vehicle respawn')
  motion.begin()
  motion.rigid(a, new T.BoxGeometry(), model.makeTranslation(5.01, 0, 0))
  assert.equal(motion.draws.length, 0, 'LOD switch')
})

test('Skinning keeps the preceding submitted palette, including the parent and pose row', () => {
  const motion = objectMotion(new T.Scene())
  const body = new T.BoxGeometry(), id = {}, root = new T.Matrix4()
  const pose = new Float32Array(48)
  new T.Matrix4().toArray(pose, 16)
  for (const x of [1, 1.5]) {
    motion.begin()
    new T.Matrix4().makeTranslation(0, x, 0).toArray(pose, 32)
    motion.skin(id, body, pose, 16, 2, root.makeTranslation(x, 0, 0))
  }
  assert.equal(motion.draws.length, 1)
  assert.deepEqual([12, 28, 44, 45, 60, 61].map(i => motion.transforms[i]), [1.5, 1, 1.5, 1.5, 1, 1])
})

test('A mirror draw cannot overwrite the previous player view of an instanced sliding door', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const motion = objectMotion(scene)
  const door = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1)
  const matrix = new T.Matrix4()
  let originalCalls = 0
  door.onBeforeRender = () => originalCalls++
  trackMovingParts(door, camera, motion)
  for (const x of [1, 1.25]) {
    motion.begin()
    door.setMatrixAt(0, matrix.makeTranslation(3, 0, 0))
    door.onBeforeRender(null, scene, camera.clone(), door.geometry, door.material)
    door.setMatrixAt(0, matrix.makeTranslation(x, 0, 0))
    door.onBeforeRender(null, scene, camera, door.geometry, door.material)
  }
  assert.equal(originalCalls, 4)
  assert.equal(motion.draws.length, 1)
  assert.equal(motion.transforms[12], 1.25)
  assert.equal(motion.transforms[28], 1)
})

test('Motion draws batch by geometry while preserving the per-instance palette offsets', () => {
  const a = new T.BoxGeometry(), b = new T.PlaneGeometry()
  const motion = objectMotion(new T.Scene())
  const ids = [{}, {}, {}]
  for (let frame = 0; frame <= 1; frame++) {
    motion.begin()
    for (const [index, body] of [a, b, a].entries())
      motion.rigid(ids[index], body, new T.Matrix4().makeTranslation(frame, index, 0))
  }
  const grouped = motion.batch()
  assert.equal(grouped.length, 2)
  assert.deepEqual(grouped.map(g => [g.start, g.count]), [[0, 2], [2, 1]])
  assert.deepEqual([...motion.offsets.slice(0, 3)], [0, 2, 1])
  motion.begin()
  assert.equal(motion.batch().length, 0)
})
