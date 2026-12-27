import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4, Vector3 } from 'three'
import { frameQueue, gpuFrameLimit } from '../../../src/core/frameQueue.ts'
import { renderFrames } from '../../../src/core/renderFrames.ts'
import { MessageChannel, receiveMessageOnPort } from 'node:worker_threads'
import { animator, packWalkers, motionStride, poseOffset, stride } from '../../../src/core/frameData.ts'
import { interactionPose } from '../../../src/core/interactionPose.ts'
import { actorPose, humanSkeleton } from '../../../src/core/human.ts'
import { bakeOsakaCity as bakeCity, cityTransfers } from '../../../src/stations/osaka/city/cityProfile.ts'

test('A slow device receives only the newest pose and keeps a requested readback', () => {
  const deliveries = []
  const q = frameQueue((id, inspect) => deliveries.push([id, inspect]))
  q.request()
  for (let i = 0; i < 500; i++) q.request(i === 75)
  assert.deepEqual(deliveries, [[1, false]])
  assert.equal(q.complete(22), false)
  assert.equal(q.complete(1), true)
  assert.deepEqual(deliveries, [
    [1, false],
    [501, true],
  ])
  q.request()
  assert.equal(q.complete(1), false)
  q.complete(501)
  assert.deepEqual(deliveries.at(-1), [502, false])
  q.request()
  q.close()
  assert.equal(q.complete(502), false)
  q.request()
  assert.equal(deliveries.length, 3)
})

test('A slow GPU holds the next receipt until the older of two submissions completes', async () => {
  const jobs = []
  const errors = []
  const afterSubmit = gpuFrameLimit(() => {
    const job = Promise.withResolvers()
    jobs.push(job)
    return job.promise
  }, error => errors.push(error))

  assert.equal(afterSubmit(false), undefined)
  assert.equal(jobs.length, 0)
  assert.equal(afterSubmit(true), undefined)
  let released = false
  const wait = afterSubmit(true).then(() => { released = true })
  await Promise.resolve()
  assert.equal(released, false)
  jobs[0].resolve()
  await wait
  assert.equal(released, true)
  // A resize to a single band drains the last outstanding fence once.
  const drain = afterSubmit(false)
  const reason = Error('GPU lost')
  jobs[1].reject(reason)
  await drain
  assert.deepEqual(errors, [reason])
  assert.equal(afterSubmit(false), undefined)
  assert.equal(jobs.length, 2)
})

test('Late GPU notifications can lend one frame slot, never a fourth', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const jobs = []
  const afterSubmit = gpuFrameLimit(() => {
    const job = Promise.withResolvers()
    jobs.push(job)
    return job.promise
  }, assert.fail)
  assert.equal(afterSubmit(true), undefined)
  let releases = 0
  const submit = () => afterSubmit(true).then(() => { releases++ })
  const second = submit()
  t.mock.timers.tick(10)
  await Promise.resolve()
  assert.equal(releases, 0)
  t.mock.timers.tick(20)
  await Promise.resolve()
  assert.equal(releases, 1)
  await second
  const third = submit()
  t.mock.timers.tick(200)
  await Promise.resolve()
  assert.equal(releases, 1)
  jobs[0].resolve()
  await third
  assert.equal(releases, 2)
  const fourth = submit()
  t.mock.timers.tick(200)
  await Promise.resolve()
  assert.equal(releases, 2)
  jobs[1].resolve()
  await fourth
  let drained = false
  const drain = afterSubmit(false).then(() => { drained = true })
  jobs[2].resolve()
  t.mock.timers.tick(200)
  await Promise.resolve()
  assert.equal(drained, false)
  jobs[3].resolve()
  await drain
  assert.equal(drained, true)
  assert.equal(afterSubmit(false), undefined)
  assert.equal(jobs.length, 4)
})

test('An early GPU completion cancels its timer without waking the next frame', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const jobs = []
  const afterSubmit = gpuFrameLimit(() => {
    const job = Promise.withResolvers()
    jobs.push(job)
    return job.promise
  }, assert.fail)
  afterSubmit(true)
  const second = afterSubmit(true)
  t.mock.timers.tick(15)
  jobs[0].resolve()
  await second
  let released = false
  const third = afterSubmit(true).then(() => { released = true })
  t.mock.timers.tick(12)
  await Promise.resolve()
  assert.equal(released, false)
  jobs[1].resolve()
  await third
  jobs[2].resolve()
  await afterSubmit(false)
})

test('Copied motion records isolate the player, 11-bone poses and instanced LOD transforms', () => {
  const looks = [0, 3, 1, 6].map((gear) => ({
    gear,
    size: 0.1,
    width: 1.04,
    rate: 6.9,
    phase: 0.3,
  }))
  const agents = looks.map((_, index) => ({
    x: 0,
    y: 0,
    z: [6, 10, 24, 65][index],
    yaw: 0.35,
    speed: 0.82,
    index,
  }))
  const prepare = animator(looks)
  const scratch = new Float32Array(100 * motionStride)
  const p = { x: 0, y: 0, z: 0 }
  const motion = packWalkers(scratch, agents, p, 150)
  assert.equal(motion.byteLength, 4 * 7 * 4)
  assert.equal(motion.buffer.byteLength, motion.byteLength)
  const render = structuredClone(motion)
  motion.fill(NaN)
  const { data, count } = prepare(render, 0.125, 2.5)
  assert.equal(count, 4)
  const device = structuredClone(data)
  assert.equal(data.length, (count + 1) * stride)
  data.fill(NaN)
  assert.ok(device[poseOffset] > 8)
  assert.deepEqual(
    agents.map(({ index }) => device[(index + 1) * stride + 8]),
    [0, 0, 1, 2],
  )
  const { bones } = humanSkeleton()
  assert.equal(poseOffset + 1 + bones.length * 4, stride)
  for (const id of [0, 1]) {
    actorPose(bones, 0.3 + 0.125 * 6.9, 0.82, 0.125 + id, looks[id].gear)
    if (looks[id].gear === 3) interactionPose(bones, 3, 0.125, id, 0, 0, 0, 0)
    const at = (id + 1) * stride + poseOffset
    assert.ok(Math.abs(bones[0].position.y - device[at]) < 1e-5)
    for (const [i, bone] of bones.entries()) {
      const start = at + 1 + i * 4
      const values = bone.quaternion.toArray()
      assert.ok(values.every((q, j) => Math.abs(q - device[start + j]) < 1e-6))
    }
  }
  const m = new Matrix4().fromArray(device, 3 * stride + poseOffset)
  assert.ok(new Vector3().setFromMatrixPosition(m).distanceTo(new Vector3(0, -0.067, 24)) < 1e-5)
  assert.equal(packWalkers(scratch, agents, p, 55).length, 3 * motionStride)
  assert.equal(packWalkers(scratch, agents, { ...p, y: 12 }, 150).length, 0)
  assert.equal(prepare(new Float32Array(), 0.25, 0).data.length, stride)
})

test('Render advances past a stalled device and hands off only the newest complete private copy', (t) => {
  const { port1, port2 } = new MessageChannel()
  t.after(() => {
    port1.close()
    port2.close()
  })
  const looks = [{ gear: 0, size: 0.1, width: 1, rate: 6.9, phase: 0 }]
  const stage = renderFrames(looks, (frame) => port1.postMessage(frame))
  const input = (id) => ({
    id,
    time: id / 60,
    speed: 1,
    inspect: id === 11,
    eye: [id, 0, 0],
    display: { width: id },
    cars: new Float32Array([id, 0, 0]),
    motion: new Float32Array([0, id, 0, 3, 0, 0, 9]),
  })
  const source = input(1)
  stage.prepare(source)
  // Sender may immediately overwrite its own buffers after postMessage.
  source.eye[0] = source.cars[0] = source.motion[1] = -1
  assert.equal(source.cars.byteLength, 12)
  for (const id of [3, 5, 11, 15, 20, 4]) stage.prepare(input(id))
  const take = () => receiveMessageOnPort(port2)?.message
  const first = take()
  assert.deepEqual([first.id, first.cars[0], first.eye[0], first.data[stride + 1]], [1, 1, 1, 1])
  assert.equal(first.motion, undefined)
  assert.equal(take(), undefined)
  assert.equal(stage.submitted(15), false)
  assert.equal(take(), undefined)
  assert.equal(stage.submitted(1), true)
  const last = take()
  assert.deepEqual(
    [last.id, last.cars[0], last.eye[0], last.data[stride + 1], last.display.width],
    [20, 20, 20, 20, 20],
  )
  assert.equal(last.inspect, true)
  assert.equal(stage.submitted(1), false)
  assert.equal(take(), undefined)
  stage.prepare(input(22))
  stage.submitted(20)
  assert.equal(take().inspect, false)
  assert.equal(take(), undefined)
})

test('A panorama upload transfers shared cell and proxy buffers exactly once', async () => {
  const data = await bakeCity({
    city: { buildings: [], roads: [] },
    far: [
      [
        55,
        [
          [95, 287],
          [120, 287],
          [120, 300],
          [95, 300],
        ],
      ],
    ],
  })
  const buffers = cityTransfers(data)
  assert.ok(buffers.length > 0)
  const copy = structuredClone(data, { transfer: buffers })
  assert.ok(buffers.every((a) => a.byteLength === 0))
  const [cell] = copy.tiles.values(),
    [proxy] = copy.proxies.values()
  assert.ok(cell.length > 0 && proxy.length > 0)
  assert.equal(cell[0].position.buffer, proxy[0].position.buffer)
  for (const part of cell) {
    assert.equal(part.normal.length, part.position.length)
    assert.equal(part.front.length, part.position.length)
    assert.ok(part.sphere[3] > 0)
    assert.ok(part.index.every((i) => i * 3 < part.position.length))
  }
})

test('Transferred poses alternate only on a matching device receipt, even across skipped frames', (t) => {
  const { port1, port2 } = new MessageChannel()
  t.after(() => { port1.close(); port2.close() })
  const looks = [{ gear: 0, size: 0.1, width: 1, rate: 6.9, phase: 0 }]
  const stage = renderFrames(looks, (frame) => {
    port1.postMessage(frame, [frame.data.buffer])
    assert.equal(frame.data.byteLength, 0)
  })
  function input(id, empty = false) {
    stage.prepare({
      id, time: id / 60, speed: 1, inspect: id === 2,
      motion: empty ? new Float32Array() : new Float32Array([0, id, 0, 3, 0, 0, 9]),
    })
  }
  const take = () => receiveMessageOnPort(port2)?.message
  function receipt(frame) {
    const poses = frame.data.buffer
    port2.postMessage({ id: frame.id, poses }, [poses])
    assert.equal(poses.byteLength, 0)
    const reply = receiveMessageOnPort(port1).message
    assert.equal(stage.submitted(reply.id, reply.poses), true)
    return reply.poses
  }
  input(1)
  const first = take()
  input(2)
  input(3, true)
  assert.equal(first.data[stride + 1], 1)
  assert.equal(take(), undefined)
  assert.equal(stage.submitted(3, new ArrayBuffer(first.data.buffer.byteLength)), false)
  const returned = receipt(first)
  const latest = take()
  assert.equal(latest.id, 3)
  assert.equal(latest.inspect, true)
  assert.equal(latest.data.length, stride)
  assert.equal(latest.data.buffer.byteLength, 2 * stride * 4)
  assert.equal(stage.submitted(1, new ArrayBuffer(returned.byteLength)), false)
  input(4)
  assert.ok(returned.byteLength)
  const next = receipt(latest)
  assert.equal(returned.byteLength, 0)
  const fourth = take()
  assert.equal(fourth.data[stride + 1], 4)
  input(5)
  receipt(fourth)
  assert.equal(next.byteLength, 0)
  assert.equal(take().data[stride + 1], 5)
})
