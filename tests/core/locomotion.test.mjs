import test from 'node:test'
import { playerMotion } from '../../src/core/playerPose.ts'
import { renderFrames } from '../../src/core/renderFrames.ts'
import { Jump, jumpPeak } from '../../src/core/jump.ts'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Texture, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// 直接取主角蒙皮后的鞋底。只替换纹理转码，保留原模型、关节与权重。
async function traveller(t) {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.self = globalThis
  const { peopleLoader } = await import('../../src/core/people.ts')
  t.mock.method(GLTFLoader.prototype, 'loadAsync', async function (path) {
    const data = await readFile('public/' + path)
    return this.parseAsync(Uint8Array.from(data).buffer, '')
  })
  const load = peopleLoader({ isKTX2Loader: true, parse: (_, done) => done(new Texture()) })
  const create = await load('traveller')
  const hero = create(true)
  const player = playerMotion()
  const mesh = hero.root.children[0].children.find((m) => m.isSkinnedMesh)
  const { position, uv } = mesh.geometry.attributes
  const shoes = [[], []]
  for (let i = 0; i < position.count; i++) {
    if (uv.getX(i) < 1 / 3 && uv.getY(i) >= 0.5 && position.getY(i) < 0.5)
      shoes[Number(position.getX(i) > 0)].push({ i, p: new Vector3() })
  }
  assert.ok(shoes.every((s) => s.length > 50))
  const prev = new Vector3()
  let time = 0
  const dt = 1 / 60
  function frame(speed, jump, seated) {
    hero.root.position.z += speed * dt
    time += dt
    const step = player.animate(dt, speed, time, 0, jump, seated)
    hero.applyPose(player.snapshot(jump?.height ?? 0), 0)
    hero.root.updateMatrixWorld(true)
    const feet = shoes.map((shoe) => {
      let y = Infinity, slip = 0, previousY = 0
      for (const { i, p } of shoe) {
        prev.copy(p)
        mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
        if (p.y < y) {
          y = p.y
          previousY = prev.y
          slip = Math.hypot(p.x - prev.x, p.z - prev.z)
        }
      }
      return { y, slip, previousY }
    })
    const [pelvis, chest] = mesh.skeleton.bones
    const shade = hero.root.children.find((child) => child.isMesh)
    return { mesh, feet, step, hips: pelvis.matrixWorld.elements[13], yaw: chest.rotation.y,
      shadowY: shade.position.y, opacity: shade.material.opacity }
  }
  return frame
}

for (const speed of [2.5, 5.8]) {
  test(`主角 ${speed} m/s 落脚稳，行走有支撑、跑步有腾空，收步后双脚站稳`, async (t) => {
    const frame = await traveller(t)
    const running = speed > 3
    let contacts = 0
    for (let i = 0; i < 60; i++) frame(speed)
    let lowest = Infinity, maxAir = -Infinity, clearance = 0, sliding = 0, support = 0
    for (let i = 0; i < 120; i++) {
      const { feet, step } = frame(speed)
      const floor = Math.min(feet[0].y, feet[1].y)
      if (step) {
        assert.equal(step, running ? 'run' : 'walk')
        assert.ok(floor < 0.01, '脚步声应和着地同步')
        contacts++
      }
      lowest = Math.min(lowest, floor)
      maxAir = Math.max(maxAir, floor)
      for (const { y, slip } of feet) {
        clearance = Math.max(clearance, y)
        if (y < 0.012) {
          sliding += slip
          support++
        }
      }
    }
    assert.ok(contacts >= 5 && contacts <= 8)
    assert.ok(lowest > -0.01, '穿地 ' + lowest)
    assert.ok(running ? maxAir > 0.03 : maxAir < 0.013, '腾空高度 ' + maxAir)
    assert.ok(clearance > (running ? 0.22 : 0.045), '摆动脚净空 ' + clearance)
    assert.ok(support > 45 && sliding / support < 0.005, '支撑期每帧滑动 ' + sliding / support)
    for (let i = 0; i < 36; i++) assert.equal(frame(0).step, undefined)
    assert.ok(frame(0).feet.every(({ y }) => Math.abs(y) < 0.01))
  })
}

test('连续走跑切换时，已落地的脚不会随着步幅变化瞬移', async (t) => {
  const frame = await traveller(t)
  let speed = 0, samples = 0, total = 0
  for (let k = 0; k < 12; k++) {
    const target = k % 2 ? 5.8 : 2.5
    // 在不同落脚阶段切换，沿用控制器的加减速曲线。
    for (let i = 0; i < 35 + k; i++) {
      speed += (target - speed) * (1 - Math.exp(-16 / 60))
      const { feet } = frame(speed)
      if (!k || i > 15) continue
      for (const foot of feet) {
        if (foot.y > 0.007 || foot.previousY > 0.007) continue
        total += foot.slip
        samples++
      }
    }
  }
  assert.ok(samples > 50 && total / samples < 0.005, '变速时支撑脚每帧滑动 ' + total / samples)
})

test('跳跃时双脚离地，空中换步不扭腰，触地压膝且接触阴影留在地面', async (t) => {
  const frame = await traveller(t)
  // 同一速度在左右脚交替承重的不同瞬间起跳。
  for (const speed of [0, 2.5, 2.5, 5.8, 5.8, 5.8]) {
    for (let i = 0; i < 41; i++) frame(speed)
    const before = frame(speed)
    const jump = new Jump(jumpPeak, speed)
    let lowest = Infinity, crouch = Infinity, air = 0, recovery = Infinity
    let last = before, twist = 0, landed = false
    for (let i = 0; i < 85; i++) {
      const event = jump.advance(1 / 60, jumpPeak)
      if (event === 'done') break
      const pose = frame(speed, jump)
      const floor = Math.min(...pose.feet.map(({ y }) => y))
      lowest = Math.min(lowest, floor)
      assert.equal(pose.shadowY, before.shadowY)
      if (jump.stage === 'gather') crouch = Math.min(crouch, pose.hips)
      if (jump.stage === 'flight') {
        air = Math.max(air, floor)
        assert.equal(pose.step, undefined)
        if (jump.height > 0.5) {
          assert.ok(pose.opacity < 0.65)
          twist = Math.max(twist, Math.abs(pose.yaw - last.yaw))
        }
      }
      if (event === 'land') {
        assert.ok(Math.abs(floor) < 0.012, '触地时鞋底高度 ' + floor)
        assert.equal(pose.opacity, before.opacity)
        landed = true
      }
      if (landed) recovery = Math.min(recovery, pose.hips)
      last = pose
    }
    assert.ok(landed && lowest > -0.012 && air > jumpPeak + 0.06)
    assert.ok(crouch < 0.84 && recovery < 0.84)
    assert.ok(twist < 0.1, '空中换步时胸部单帧扭转 ' + twist)
  }
})

test('落座后骨盆贴合座面、鞋底贴地，坐下和起身不产生脚步声', async (t) => {
  const frame = await traveller(t)
  const standing = frame(0)
  for (const height of [0.43, 0.478, 0.52]) {
    for (let j = 1; j <= 60; j++) {
      const amount = Math.min(1, j / 30)
      const p = frame(0, undefined, { height, amount })
      assert.equal(p.step, undefined)
      for (const foot of p.feet) assert.ok(Math.abs(foot.y) < 0.019, String(foot.y))
      if (j >= 30) assert.ok(p.hips > height + 0.06 && p.hips < height + 0.14, String(p.hips))
    }
    for (let j = 29; j >= 0; --j) assert.equal(frame(0, undefined, { height, amount: j/30 }).step, undefined)
    assert.ok(Math.abs(frame(0).hips - standing.hips) < 0.01)
  }
})

test('在餐桌和吧台前落座，双臂不穿过桌板', async t => {
  const frame = await traveller(t)
  const p = new Vector3()
  for (let n = 0; n < 300; n++) {
    const {mesh} = frame(0, undefined, {height:0.49, amount:1})
    if (n % 30) continue
    // Coordinates relative to the cushion centre. Test full skinning and
    // breathing, not just the elbow joints.
    let inside = 0
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
      if (Math.abs(p.x) < 0.4 && p.z >= 0.296 && p.y >= 0.682 && p.y <= 0.784) inside++
    }
    assert.equal(inside, 0, 'seated frame ' + n)
  }
})

test('主角快照跟随最新绘制帧，保留跳高、骨盆和双踝，不覆盖行人记录', () => {
  const player = playerMotion()
  const delivered = []
  const queue = renderFrames([], (frame) => delivered.push(structuredClone(frame)))
  for (const id of [1, 2, 3]) {
    player.animate(1 / 60, 5.8, id / 60)
    const pose = player.snapshot(id / 8)
    queue.prepare({ id, time: id / 60, speed: 5.8, player: pose, motion: new Float32Array() })
  }
  queue.submitted(1)
  assert.deepEqual(delivered.map((f) => f.id), [1, 3])
  assert.deepEqual(delivered.map((f) => f.player[0]), [0.125, 0.375])
  const latest = delivered[1]
  assert.equal(latest.player.length, 56)
  assert.equal(latest.count, 0)
  assert.deepEqual(latest.player, player.snapshot(0.375))
  assert.notEqual(latest.player.buffer, latest.data.buffer)
})
