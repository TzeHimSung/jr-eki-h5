import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { Texture, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { animator, motionStride, packWalkers, poseOffset, stride } from '../../src/core/frameData.ts'
import { actorPose, humanPose, humanSkeleton } from '../../src/core/human.ts'

const look = { phase: 0.23, rate: 6, size: 0.1, width: 1, gear: 0 }
const origin = { x: 0, y: 0, z: 0 }

test('路人按各自移动距离迈步，经过不同精度档位和暂停后保持步相', () => {
  const actors = [0, 1].map((index) => ({ index, x: 0, y: 0, z: 0, yaw: 0, speed: 1.32, hold: 0 }))
  const scratch = new Float32Array(actors.length * motionStride)
  const prepare = animator([look, look])
  function frame(time, distance) {
    const motion = packWalkers(scratch, actors, { ...origin, z: -distance }, 150)
    const { data } = prepare(motion, time, 0)
    const cycles = []
    for (let i = 1; i <= actors.length; i++) cycles[data[i * stride]] = data[i * stride + 7]
    return cycles
  }
  const first = frame(0, 7)
  actors[0].z = 0.33
  actors[1].z = 0.165
  actors[1].speed /= 2
  actors.reverse()
  const moved = frame(0.25, 25)
  assert.ok(Math.abs(moved[0] - first[0] - Math.PI / 2) < 0.001)
  assert.ok(Math.abs(moved[1] - first[1] - Math.PI / 4) < 0.001)
  actors[0].hold = 1
  actors[1].ramp = {}
  actors[1].z += 0.32
  assert.deepEqual(frame(0.55, 56), moved)
  assert.deepEqual(frame(0.9, 100), moved)
  actors[0].hold = 0
  actors[1].ramp = undefined
  assert.deepEqual(frame(0.9, 7), moved)
})

test('匀速走一圈时换脚不突降，经过首尾接缝也不急停', () => {
  const rig = humanSkeleton()
  // 每秒 60 帧，分别覆盖正常步行和避让时的小步慢走。
  for (const frames of [60, 108]) {
    const speed = 13.2 * look.size * 60 / frames
    const y = []
    for (let i = 0; i < frames; i++) {
      actorPose(rig.bones, i * 2 * Math.PI / frames, speed, i / 60, 0)
      y.push(rig.bones[0].position.y * look.size)
    }
    const dy = y.map((h, i) => h - y[(i + frames - 1) % frames])
    const drop = -Math.min(...dy)
    const change = Math.max(...dy.map((d, i) => Math.abs(d - dy[(i + frames - 1) % frames])))
    assert.ok(drop < 0.0065, speed + ' m/s 时单帧最大下落 ' + drop)
    assert.ok(change < 0.0025, speed + ' m/s 时相邻两帧竖直位移的最大变化 ' + change)
  }
  rig.dispose()
})

test('路人双脚在站立、落地和摆动时均朝前略向外', () => {
  const rig = humanSkeleton()
  const forward = new Vector3()
  for (const walk of [0, 0.5, 1]) {
    for (let i = 0; i < 64; i++) {
      humanPose(rig.bones, i * Math.PI / 32, walk, 0, 0)
      rig.bones[0].updateMatrixWorld(true)
      // 行人的鞋与小腿共用骨骼，鞋跟指向前掌为局部 +Z。
      for (const side of [1, -1]) {
        forward.set(0, 0, 1).transformDirection(rig.bones[side === 1 ? 4 : 8].matrixWorld)
        const angle = Math.atan2(side * forward.x, forward.z)
        assert.ok(angle > 0.025 && angle < 0.2, '脚尖向外的弧度 ' + angle)
      }
    }
  }
  rig.dispose()
})

test('五种路人蒙皮在步行和静立时贴地，摆动脚有净空、支撑脚少滑动', async (t) => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.self = globalThis
  t.after(() => {
    delete globalThis.document
    delete globalThis.self
  })
  const { peopleLoader } = await import('../../src/core/people.ts')
  t.mock.method(GLTFLoader.prototype, 'loadAsync', async function (path) {
    const src = await readFile('public/' + path)
    return this.parseAsync(Uint8Array.from(src).buffer, '')
  })
  const load = peopleLoader({ isKTX2Loader: true, parse: (_, done) => done(new Texture()) })
  const models = ['office', 'pedestrian', 'commuter', 'tailored', 'visitor']
  for (const [index, name] of models.entries()) {
    const size = 0.095 + 0.015 * index / (models.length - 1)
    const create = await load(name)
    const person = create()
    person.body.scale.setScalar(size)
    const mesh = person.body.children.find((o) => o.isSkinnedMesh)
    const { position, skinIndex } = mesh.geometry.attributes
    const shoes = [[], []]
    for (let i = 0; i < position.count; i++) {
      const bone = skinIndex.getX(i)
      if (position.getY(i) < 1.4 && (bone === 4 || bone === 8))
        shoes[Number(bone === 8)].push({ i, point: new Vector3() })
    }
    assert.ok(shoes.every((shoe) => shoe.length > 50))
    const prepare = animator([{ ...look, size }])
    const previous = new Vector3()
    let worst = 0, lift = 0, slip = 0, contacts = 0
    for (let frame = 0; frame <= 120; frame++) {
      const speed = frame ? 13.2 * size : 0
      const z = speed * frame / 60
      const { data } = prepare(new Float32Array([0, 0, 0, z, 0, speed, 36]), frame / 60, 0)
      person.root.position.z = z
      person.applyPose(data, stride + poseOffset)
      person.root.updateMatrixWorld(true)
      if (frame === 60 || frame === 90) {
        const { bones } = mesh.skeleton
        const wrist = new Vector3(1.53, -1.71, 2.35).applyMatrix4(bones[6].matrixWorld)
        const ankle = new Vector3(0.59, -3.7, -0.26).applyMatrix4(bones[4].matrixWorld)
        assert.ok((ankle.z - z) * (wrist.z - z) < -0.015, name + ' 同侧手脚应反向摆动')
      }
      let floor = Infinity
      for (const shoe of shoes) {
        let y = Infinity, slide = 0, before = 0
        for (const { i, point } of shoe) {
          previous.copy(point)
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld)
          if (point.y < y) {
            y = point.y
            before = previous.y
            slide = Math.hypot(point.x - previous.x, point.z - previous.z)
          }
        }
        floor = Math.min(y, floor)
        lift = Math.max(lift, y)
        if (frame > 30 && y < 0.01 && before < 0.01) {
          slip += slide
          contacts++
        }
      }
      worst = Math.max(worst, Math.abs(floor))
    }
    assert.ok(worst < 0.012, name + ' 鞋底离地偏差 ' + worst)
    assert.ok(lift > 0.045 && lift < 0.16, name + ' 摆动脚净空 ' + lift)
    assert.ok(contacts >= 75 && slip / contacts < 0.005, name + ' 每帧滑动 ' + slip / contacts)
  }
})
