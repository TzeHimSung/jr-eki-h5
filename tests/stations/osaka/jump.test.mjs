import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { controller } from '../../../src/core/controller.ts'
import * as osaka from '../../../src/stations/osaka/world.ts'
import { landing } from '../../../src/core/lift.ts'

async function player(t, world = osaka) {
  const root = new Group(), camera = new PerspectiveCamera()
  const c = await controller({ root, animate() {} }, camera, world)
  t.after(() => c.dispose())
  return { c, camera, root }
}

test('中庭原地单跳保持导航锚点，暂停、落地和站内回位不残留腾空状态', async (t) => {
  const { c, camera, root } = await player(t)
  const origin = c.p.clone()
  assert.equal(c.p, root.position)
  for (const dt of [1 / 60, 1 / 24, 0.085]) {
    c.frame(0, 0)
    const base = camera.position.y
    assert.ok(c.jump())
    let top = 0, cameraRise = 0, impacts = 0
    for (let time = 0; time < 1.4; time += dt) {
      const sound = c.frame(dt, time)
      if (sound === 'land') impacts++
      if (c.jumpHeight > 0) {
        assert.equal(c.jump(), false)
        assert.equal(sound, undefined)
        if (top === 0) {
          const height = c.jumpHeight
          c.reset()
          c.frame(0, time)
          assert.equal(c.jumpHeight, height)
        }
      }
      top = Math.max(top, c.jumpHeight)
      cameraRise = Math.max(cameraRise, camera.position.y - base)
      assert.ok(c.p.distanceTo(origin) < 1e-6)
    }
    assert.ok(top > 0.53 && top < 0.7)
    assert.ok(cameraRise > 0.08 && cameraRise < 0.32)
    assert.equal(impacts, 1)
    assert.equal(c.jumping, false)
    assert.equal(c.jumpHeight, 0)
  }
  c.jump()
  for (let i = 1; i <= 12; i++) c.frame(1 / 30, i / 30)
  assert.ok(c.jumpHeight > 0.3)
  c.warp(origin.x, origin.y, origin.z)
  assert.equal(c.jumpHeight, 0)
  assert.equal(c.jumping, false)
})

test('跑跳松键后保留惯性，无法越过低矮护栏，传感器顶棚限制起跳', async (t) => {
  const corridor = {
    ...osaka, start: { x: 0, y: 0, z: 0, yaw: 0 },
    areas: [], obstacles: [], fixtures: [{ x0: -1, x1: 1, y: 0, z0: -3, z1: -2.9, height: 0.4 }],
    buildings: [], wallEdges: [], ramps: [], surfaces: [], lifts: [],
    walkY: () => 0, walkwaySpeed: () => [0, 0],
    cameraCeilings: [{ y: 2.12, top: 2.3, rings: [[[4, -4], [6, -4], [6, 4], [4, 4], [4, -4]]] }],
  }
  const { c } = await player(t, corridor)
  c.toggleRun()
  c.keys.add('KeyW')
  for (let i = 0; i < 5; i++) c.frame(1 / 30, i / 30)
  assert.ok(c.jump())
  let released
  for (let i = 5; i < 45; i++) {
    c.frame(1 / 30, i / 30)
    if (released === undefined && c.jumpHeight > 0) {
      c.keys.clear()
      released = c.p.z
    }
    assert.ok(c.p.z > -2.9)
  }
  assert.ok(c.p.z < released - 0.8)
  assert.ok(c.running)
  c.warp(5, 0, 0)
  assert.ok(c.jump())
  let top = 0
  for (let i = 0; i < 45; i++) {
    c.frame(1 / 30, i / 30)
    top = Math.max(top, c.jumpHeight)
  }
  assert.ok(top > 0.1 && top < 0.33)
  assert.equal(c.jumpHeight, 0)
})

test('乘梯与跳跃互斥', async (t) => {
  const { c } = await player(t)
  const lift = osaka.lifts[0], [from, to] = lift.levels
  const p = landing(lift, from)
  c.warp(p.x, p.y, p.z)
  assert.ok(c.jump())
  assert.equal(c.takeLift(to), false)
  c.warp(p.x, p.y, p.z)
  assert.ok(c.takeLift(to))
  assert.equal(c.jump(), false)
})
