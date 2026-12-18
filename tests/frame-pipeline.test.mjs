import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4, Vector3 } from 'three'
import { frameQueue } from '../src/core/frameQueue.ts'
import { animator, packWalkers, poseOffset, stride } from '../src/core/frameData.ts'
import { actorPose, humanSkeleton } from '../src/core/human.ts'
import { bakeCity, cityTransfers } from '../src/stations/osaka/cityBake.ts'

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

test('Transferred frame records isolate the player, 11-bone poses and instanced LOD transforms', () => {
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
  const source = new Float32Array((looks.length + 1) * stride)
  const p = { x: 0, y: 0, z: 0 }
  const count = packWalkers(source, agents, p, 150)
  assert.equal(count, 4)
  const render = structuredClone(source, { transfer: [source.buffer] })
  assert.equal(source.byteLength, 0)
  prepare(render, count, 0.125, 2.5)
  const device = structuredClone(render, { transfer: [render.buffer] })
  assert.equal(render.byteLength, 0)
  assert.ok(device[poseOffset] > 8)
  assert.deepEqual(
    agents.map(({ index }) => device[(index + 1) * stride + 8]),
    [0, 0, 1, 2],
  )
  const { bones } = humanSkeleton()
  assert.equal(poseOffset + 1 + bones.length * 4, stride)
  for (const id of [0, 1]) {
    actorPose(bones, 0.3 + 0.125 * 6.9, 0.82, 0.125 + id, looks[id].gear)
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
  const reuse = structuredClone(device, { transfer: [device.buffer] })
  assert.equal(packWalkers(reuse, agents, p, 55), 3)
  assert.equal(packWalkers(reuse, agents, { ...p, y: 12 }, 150), 0)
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
