import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, PerspectiveCamera } from 'three'
import { controller } from '../../src/core/controller.ts'
import { humanSkeleton } from '../../src/core/human.ts'
import { travellerMotion } from '../../src/core/locomotion.ts'
import { travellerScale } from '../../src/core/playerPose.ts'
import { pedestrians } from '../../src/core/pedestrians.ts'
import { contains, orientedRect } from '../../src/core/world.ts'

async function player(t, fixtures = []) {
  const root = new Group()
  const c = await controller({ root, animate() {} }, new PerspectiveCamera(), {
    start: { x: 0, y: 0, z: 0, yaw: 0 },
    fixtures, obstacles: [], areas: [], buildings: [], wallEdges: [], ramps: [], cameraCeilings: [],
    surfaces: [{ y: 0, rings: [[[-8, -8], [8, -8], [8, 8], [-8, 8], [-8, -8]]] }],
    walkY: (x, y, z) => fixtures.some(f => contains(f, x, z, 0.3)) ? undefined : y,
    walkwaySpeed: () => [0, 0],
  })
  t.after(c.dispose)
  return { c, root }
}

test('Straight input glances along an oblique wall, turns the body and stops at the corner', async t => {
  const wall = orientedRect(0, 0, -1, 12, 0.22, Math.PI / 4)
  const end = orientedRect(0, 2, 0, 0.2, 12, 0)
  const { c, root } = await player(t, [wall, end])
  c.keys.add('KeyW')
  for (let i = 0; i < 120; i++) {
    c.frame(1 / 60, i / 60)
    assert.ok(![wall, end].some(f => contains(f, c.p.x, c.p.z, 0.3)))
    if (i === 60) {
      assert.ok(c.p.x > 0.88, 'should keep tangent speed')
      assert.ok(Math.abs(root.rotation.y - 3 * Math.PI / 4) < 0.08)
    }
  }
  assert.ok(c.p.x > 1.51 && c.p.x <= 1.6)
  c.keys.clear()
  c.keys.add('KeyS')
  const atCorner = c.p.z
  c.frame(1 / 60, 2)
  assert.ok(c.p.z > atCorner, 'no stored velocity pushing into the wall')
})

test('Releasing run brakes promptly and reversing never snaps the body around', async t => {
  const { c, root } = await player(t)
  c.toggleRun()
  c.keys.add('KeyW')
  for (let i = 0; i < 30; i++) c.frame(1 / 60, i / 60)
  const before = c.p.z
  c.keys.clear()
  for (let i = 30; i < 60; i++) c.frame(1 / 60, i / 60)
  const braking = before - c.p.z
  assert.ok(braking > 0.1 && braking < 0.24, 'braking distance ' + braking)
  const start = c.p.z
  c.keys.add('KeyS')
  for (let i = 60; i < 90; i++) {
    const angle = root.rotation.y
    c.frame(1 / 60, i / 60)
    assert.ok(Math.abs(angle - root.rotation.y) <= 0.21, 'yaw step at frame ' + i)
    if (i === 65) assert.ok(c.p.z - start < 0.18, 'avoid sprinting backwards during the pivot')
  }
  assert.ok(Math.cos(root.rotation.y) > 0.99)
})

test('A running reversal starts on intent, commits to one side and eases into the next stride', async t => {
  for (const hz of [30, 60, 120]) {
    const { c, root } = await player(t)
    const dt = 1 / hz
    c.toggleRun()
    c.keys.add('KeyW')
    c.frame(dt, 0)
    assert.equal(c.motionState, 'start')
    for (let i = 1; i < hz / 2; i++) c.frame(dt, i * dt)
    assert.equal(c.motionState, 'run')
    c.keys.delete('KeyW')
    c.keys.add('KeyS')
    const before = root.rotation.y, z = c.p.z
    let side, peak = 0, first = 0
    for (let i = 0; i < hz / 2; i++) {
      const yaw = root.rotation.y
      c.turn(((i % 2 ? -1 : 1) * 0.018 - c.yaw) / 0.0028, 0)
      c.frame(dt, 0.5 + i * dt)
      const delta = root.rotation.y - yaw
      if (!i) {
        side = Math.sign(delta)
        first = Math.abs(delta)
        assert.ok(first > 0 && c.p.z < z, 'body starts turning before forward momentum runs out')
        assert.equal(c.motionState, 'pivot')
      }
      if (i * dt < 0.24) assert.ok(side * delta >= 0)
      peak = Math.max(peak, Math.abs(delta))
    }
    assert.ok(peak < 12 * dt && first < 0.78 * peak)
    assert.ok(Math.abs(Math.abs(root.rotation.y - before) - Math.PI) < 0.045)
    assert.equal(c.motionState, 'run')
    c.keys.clear()
    c.frame(dt, 1)
    assert.equal(c.motionState, 'brake')
    for (let i = 1; i < hz / 2; i++) c.frame(dt, 1 + i * dt)
    assert.equal(c.motionState, 'idle')
  }
})

test('A turn can be redirected, paused or cancelled without steering the idle body with the camera', async t => {
  const { c, root } = await player(t)
  const dt = 1 / 60
  const standing = c.playerPose()
  c.frame(dt, 0)
  assert.deepEqual(c.playerPose(), standing)
  c.keys.add('KeyS')
  for (let i = 0; i < 5; i++) c.frame(dt, i * dt)
  const yaw = root.rotation.y, pose = c.playerPose()
  c.frame(0, 4 * dt)
  assert.equal(root.rotation.y, yaw)
  assert.deepEqual(c.playerPose(), pose)
  c.keys.clear()
  c.keys.add('KeyW')
  for (let i = 5; i < 31; i++) c.frame(dt, i * dt)
  assert.ok(Math.cos(root.rotation.y) < -0.999)
  assert.equal(c.motionState, 'walk')
  c.keys.clear()
  c.keys.add('KeyD')
  c.frame(0.085, 0.6)
  assert.equal(c.motionState, 'turn')
  c.reset()
  const facing = root.rotation.y
  c.turn(620, 0)
  for (let i = 0; i < 24; i++) c.frame(dt, 0.6 + i * dt)
  assert.equal(root.rotation.y, facing)
  assert.equal(c.motionState, 'idle')
  c.keys.add('KeyS')
  for (let i = 0; i < 7; i++) c.frame(dt, 1 + i * dt)
  c.warp(1, 0, 2, 0.9)
  c.frame(0, 1.1)
  assert.deepEqual(c.playerPose(), standing)
  c.frame(dt, 1.1)
  assert.equal(root.rotation.y, Math.PI - 0.9)
})

test('Weight shifts forward on push-off and back on braking while the head stays level', () => {
  const rig = humanSkeleton(true)
  const pose = travellerMotion(rig.bones, travellerScale)
  const [, chest, head] = rig.bones
  for (let i = 1; i <= 6; i++) pose(1 / 60, i * 0.4, i / 60)
  const lean = chest.rotation.x
  const gaze = lean + head.rotation.x
  for (let i = 5; i >= 0; i--) pose(1 / 60, i * 0.4, (12 - i) / 60)
  assert.ok(lean - chest.rotation.x > 0.1)
  assert.ok(Math.abs(gaze - chest.rotation.x - head.rotation.x) < 0.08)
  rig.dispose()
})

function stream() {
  const group = pedestrians({
    lanes: [[0, 0, 0, 24, 0, 5]], queues: [], meetingPoints: [], staff: [], ramps: [],
    walkY: (x, y) => y,
  })
  return group
}

test('A passer-by anticipates a head-on sprint without jumping aside or stepping off the floor', () => {
  for (const hz of [30, 60]) {
    const { agents, step } = stream()
    const a = agents.find(person => person.direction > 0)
    const p = { x: a.x + 9, z: a.z, y: a.y }
    let clearance = Infinity
    for (let i = 0; i < 3 * hz; i++) {
      const z = a.z
      step(1 / hz, p)
      clearance = Math.min(clearance, Math.hypot(a.x - p.x, a.z - p.z))
      assert.ok(Math.abs(a.z - z) <= 1.45 / hz)
      p.x -= 5.8 / hz
    }
    assert.ok(clearance > 1.1, 'closest approach ' + clearance)
    assert.ok(Math.abs(a.shift) < 0.2, 'returns to lane after passing')
  }
})

test('An angled sprint from either end leaves room for a continuous sidestep', () => {
  for (const hz of [30, 60]) for (const offset of [9, -9]) {
    for (const vz of [-2, -1, -0.6, -0.3, 0.3, 0.6, 1, 2]) {
      const { agents, step } = stream()
      const a = agents.find(person => person.direction > 0)
      const vx = -Math.sign(offset) * Math.sqrt(5.8 ** 2 - vz ** 2)
      const eta = offset / (a.speed - vx)
      const p = { x: a.x + offset, y: a.y, z: a.z - eta * vz }
      let closest = Infinity, previous = 0, reversals = 0
      for (let i = 0; i < (eta + 0.6) * hz; i++) {
        const shift = a.shift
        step(1 / hz, p)
        closest = Math.min(closest, Math.hypot(a.x - p.x, a.z - p.z))
        const change = a.shift - shift
        assert.ok(Math.abs(change) <= 1.3 / hz)
        if (Math.abs(change) > 0.002) {
          if (previous * change < 0) reversals++
          previous = change
        }
        p.x += vx / hz
        p.z += vz / hz
      }
      const trace = JSON.stringify({ hz, offset, vz, closest, reversals })
      assert.ok(closest > 1, trace)
      assert.ok(reversals <= 1, trace)
    }
  }
})

test('Slow lateral input near the lane centre cannot flip the passing side every few ticks', () => {
  for (const offset of [0, 0.08, 0.16, 0.22]) {
    const { agents, step } = stream()
    const a = agents.find(person => person.direction > 0)
    const lane = a.z
    const p = { x: a.x + 2.3, y: a.y, z: lane - offset }
    let travel = 0
    for (let i = 0; i < 90; i++) {
      p.z = lane - offset + 0.015 * Math.sin(i * 0.5)
      const before = a.shift
      step(1 / 60, p)
      travel += Math.abs(a.shift - before)
    }
    assert.ok(Math.abs(a.shift) > 0.9 && travel < 1.35, JSON.stringify({ offset, travel }))
  }
})

test('A pedestrian yields to a player crossing at a right angle without following them sideways', () => {
  for (const speed of [-5.8, 2.5]) {
    const { agents, step } = stream()
    const a = agents.find(person => person.direction > 0)
    const p = { x: a.x + a.speed * 1.25, y: a.y, z: a.z - speed * 1.25 }
    for (let i = 0; i < 165; i++) {
      step(1 / 60, p)
      assert.ok(Math.hypot(a.x - p.x, a.z - p.z) > 0.8)
      assert.equal(a.shift, 0)
      p.z += speed / 60
    }
    assert.ok(a.x > p.x, 'resumes walking once the crossing clears')
  }
})

test('At a lane end a pedestrian turns during the pause, before taking the first return step', () => {
  const { agents, step } = stream()
  const a = agents[0]
  const p = { x: 1, y: 0, z: 6 }
  for (let i = 0; i < 1800 && a.hold <= 0; i++) step(1 / 60, p)
  assert.ok(a.hold > 0)
  while (a.hold > 0) step(1 / 60, p)
  assert.ok(Math.sin(a.yaw) * a.direction > 0.95)
})

test('When a queue blocks a narrow aisle, the walker yields and turns instead of squeezing through', () => {
  const queue = { x: 16, y: 0, z: 0.68, yaw: 0 }
  const { agents, step } = pedestrians({
    lanes: [[0, 0, 0, 24, 0, 5]], queues: [queue], meetingPoints: [], staff: [], ramps: [],
    walkY: (x, y, z) => z >= 0 && Math.abs(z - queue.z) > 0.23 ? undefined : y,
  })
  const a = agents[0]
  for (let i = 0; i < 420; i++) {
    step(1 / 60, { x: 16, y: 0, z: 4 })
    assert.ok(Math.abs(a.z - queue.z) <= 0.23)
    assert.ok(Math.hypot(a.x - queue.x, a.z - queue.z) > 0.55)
  }
  assert.ok(a.direction > 0 && a.x > queue.x + 1)
})

test('At right angles a pair of pedestrians take turns without cutting through one another', () => {
  const { agents, step } = pedestrians({
    lanes: [[0, 0, 0, 24, 0, 5], [0, 12, -12, 12, 12, 5]],
    queues: [], meetingPoints: [], staff: [], ramps: [], walkY: (x, y) => y,
  })
  const [a, b] = agents.filter(p => p.direction > 0)
  const x = b.x, z = a.z
  a.x = x - 3
  a.along = a.x - a.path.x
  b.z = z - 3
  b.along = b.z - b.path.z
  a.speed = b.speed = a.targetSpeed = b.targetSpeed = 1.3
  for (let i = 0; i < 300; i++) {
    step(1 / 60, { x: 12, y: 0, z: 7 })
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.55)
  }
  assert.ok(a.x > x + 1 && b.z > z + 1)
})
