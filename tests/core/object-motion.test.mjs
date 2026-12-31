import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { objectMotion, motionSource, trackMovingParts, packVelocity } from '../../src/core/objectMotion.ts'

function face() {
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute([1, 2, 3, 4, 5, 6], 3))
  body.setAttribute('skinIndex', new T.Uint16BufferAttribute([1, 0, 0, 0, 0, 1, 0, 0], 4))
  body.setAttribute('skinWeight', new T.Float32BufferAttribute([0.75, 0.25, 0, 0, 1, 0, 0, 0], 4))
  body.morphTargetsRelative = true
  body.morphAttributes.position = [0, 1, 2, 3, 4, 5].map(i =>
    new T.Float32BufferAttribute([0, i === 2 ? -0.125 : 0, i === 5 ? 0.25 : 0, 0, 0, 0], 3))
  return body
}

test('Only moving facial vertices store sparse relative deltas, retaining the original 24-byte stride', () => {
  const buffer = new ArrayBuffer(2 * 24)
  const deltas = packVelocity(face(), buffer)
  assert.deepEqual([...deltas], [0, -0.125, 0, 2, 0, 0, 0.25, 5])
  const words = new Uint32Array(buffer)
  assert.equal(words[5] >>> 24, 2)
  assert.equal(words[11], 0)
  assert.deepEqual([...new Uint16Array(buffer, 12, 2)], [1, 0])
  assert.equal(new Float32Array(buffer)[4], 0.75)
  const plain = face()
  plain.morphAttributes = {}
  assert.equal(packVelocity(plain, new ArrayBuffer(48)), undefined)
})

test('Changing only expression weights moves a fixed skeleton across reused rigs and reordered draws', () => {
  const motion = objectMotion(new T.Scene()), a = {}, b = {}, body = face()
  const palette = new Float32Array(32)
  new T.Matrix4().toArray(palette)
  new T.Matrix4().toArray(palette, 16)
  const weights = [0, 0, 0, 0, 0, 0]
  function record(id, jaw, gaze) {
    weights[2] = jaw
    weights[5] = gaze
    motion.skin(id, body, palette, 0, 2, undefined, weights)
  }
  motion.begin()
  record(a, 0.25, -0.25)
  record(b, 0.75, 0.5)
  assert.equal(motion.bytes, 0)
  motion.begin()
  record(b, 1, 0.5)
  record(a, 0.25, 0)
  assert.equal(motion.batch().length, 1)
  assert.deepEqual([...motion.offsets.slice(0, 2)], [1, 4])
  assert.equal(motion.bytes, 6 * 32 * 4)
  assert.deepEqual([2, 18, 101, 117].map(i => motion.transforms[i]), [1, 0.75, 0, -0.25])
  motion.begin()
  record(a, 0.25, 0)
  assert.equal(motion.bytes, 0, 'unchanged face')
  motion.begin()
  record(b, 0, 0)
  assert.equal(motion.bytes, 0, 'absence resets face history')
  motion.begin()
  record(b, 0.5, 0)
  assert.equal(motion.transforms[18], 0)
  assert.equal(motion.draws.length, 1)
})

test('The extra face row triggers dynamic capacity growth and still guards the hard ceiling', () => {
  const motion = objectMotion(new T.Scene()),
    body = face(),
    id = {}
  const initialCapacity = motion.transforms.length / 32
  const palette = new Float32Array(initialCapacity * 16)
  const weights = [0, 0, 0, 0, 0, 0]
  motion.begin()
  motion.skin(id, body, palette, 0, initialCapacity, undefined, weights)
  assert.equal(motion.stats.dropped, 0)
  assert.equal(motion.stats.capacity, initialCapacity * 2)
  motion.begin()
  weights[0] = 1
  motion.skin(id, body, palette, 0, initialCapacity, undefined, weights)
  assert.equal(motion.draws.length, 1)

  const huge = new Float32Array(40000 * 16)
  motion.begin()
  motion.skin({}, body, huge, 0, 40000, undefined, weights)
  assert.equal(motion.stats.dropped, 1, 'drops cleanly past hard maxSlots')
})

test('Conveyor records continuous step motion across periodic wrap-around without spikes', () => {
  const motion = objectMotion(new T.Scene())
  const tread = new T.BoxGeometry()
  const curr = new T.Matrix4().makeTranslation(0, 0.125, 0.25)
  const prev = new T.Matrix4().makeTranslation(0, 0.0, 0.0)
  motion.begin()
  motion.conveyor(tread, curr, prev)
  assert.equal(motion.draws.length, 1)
  assert.equal(motion.stats.conveyor, 1)
  assert.equal(motion.transforms[13], 0.125)
  assert.equal(motion.transforms[14], 0.25)
  assert.equal(motion.transforms[29], 0.0)
  assert.equal(motion.transforms[30], 0.0)
  // Stationary conveyor is ignored.
  motion.begin()
  motion.conveyor(tread, curr, curr)
  assert.equal(motion.draws.length, 0)
})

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

test('Baked crowd motion batches world matrices and pose rows by geometry, not visible slot', () => {
  const motion = objectMotion(new T.Scene())
  const medium = new T.BoxGeometry(), low = new T.BoxGeometry(), world = new T.Matrix4()
  const a = {}, b = {}, c = {}
  const put = (id, geo, x, row) => motion.crowd(id, geo, world.makeTranslation(x, 0, 0), row)
  motion.prepareCrowd(medium, 1) // Exercise growth with an existing record.
  motion.begin()
  put(a, medium, 1, 31)
  put(b, medium, 2, 32)
  put(c, low, 3, 7)
  assert.equal(motion.crowdBatches.length, 0)
  motion.begin()
  put(b, medium, 2.5, 32)
  put(c, low, 3.5, 8)
  put(a, medium, 1, 0)
  put(a, medium, 5, 4)
  const [batch, other] = motion.crowdBatches
  assert.equal(batch.geometry, medium)
  assert.equal(other.geometry, low)
  assert.deepEqual([batch.count, other.count], [2, 1])
  const { records } = batch
  assert.deepEqual([12, 28, 32, 33, 46, 62, 66, 67].map(i => records[i]), [2.5, 2, 32, 32, 1, 1, 0, 31])
  assert.deepEqual([12, 28, 32, 33].map(i => other.records[i]), [3.5, 3, 8, 7])
  assert.equal(motion.bytes, 0, 'no joint upload for crowd-only frames')
  assert.deepEqual([motion.stats.instances, motion.stats.draws, motion.stats.movingFrames], [3, 2, 1])

  motion.begin()
  put(a, medium, 1, 0)
  put(b, low, 2.6, 3)
  put(c, low, 12, 9)
  assert.equal(motion.crowdBatches.length, 0, 'static, LOD switch and teleport skip velocity')
  motion.begin()
  put(a, medium, 1.25, 1)
  assert.equal(motion.crowdBatches[0].records, records)
  assert.equal(batch.count, 1)
  assert.deepEqual([12, 28, 32, 33].map(i => records[i]), [1.25, 1, 1, 0])
  motion.conveyor(low, world, new T.Matrix4())
  motion.batch()
  assert.deepEqual([motion.stats.instances, motion.stats.draws, motion.stats.movingFrames], [2, 2, 2])
  motion.begin()
  put(c, low, 12.5, 10)
  assert.equal(motion.crowdBatches.length, 0, 'absence invalidates history')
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
