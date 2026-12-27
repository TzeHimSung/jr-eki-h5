import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { actorPose, humanSkeleton } from '../../src/core/human.ts'
import { interactionPose, palmOffset } from '../../src/core/interactionPose.ts'

// Measure the same palm socket the prop renderer uses, in chest space.
function hand(bones, side) {
  const i = side > 0 ? 5 : 9
  const shoulder = bones[i], elbow = bones[i + 1]
  return palmOffset(new Vector3(), side).applyQuaternion(elbow.quaternion).add(elbow.position)
    .applyQuaternion(shoulder.quaternion).add(shoulder.position)
}

test('手机保持在胸前视野内，手臂逆解跟随肩宽，肘部朝外且不锁死', () => {
  const { bones } = humanSkeleton()
  for (const width of [1.68, 1.94]) {
    bones[5].position.x = width
    for (let i = 0; i < 200; i++) {
      const t = i / 24
      actorPose(bones, t, 0, t, 3)
      interactionPose(bones, 3, t, 27, 0, 0, 0, 0)
      const palm = hand(bones, 1)
      const arm = bones[6].position.clone().applyQuaternion(bones[5].quaternion)
      const elbow = arm.clone().add(bones[5].position)
      assert.ok(palm.x > 0.7 && palm.x < 1.35 && palm.y > 0.95 && palm.y < 1.65)
      assert.ok(palm.z > 3.3 && palm.z < 3.9)
      assert.ok(elbow.x > 2 && elbow.y < palm.y)
      const bend = arm.angleTo(palm.sub(elbow))
      assert.ok(bend > 0.5 && bend < 2.4)
      assert.ok(bones[2].rotation.x > 0.4 && bones[2].rotation.y > 0.08)
    }
  }
})

test('交谈时用空手示意，切换到倾听时朝向同伴并点头，脚步不受影响', () => {
  const { bones } = humanSkeleton()
  let far = 0, high = -Infinity, low = Infinity, previous
  for (let i = 0; i < 480; i++) {
    const t = i / 60, talk = Math.min(1, t, Math.max(0, 4 - t))
    actorPose(bones, t, 0, t, 2)
    const bag = hand(bones, 1), hip = bones[3].quaternion.clone()
    interactionPose(bones, 2, t, 18, -0.65, 0, talk, 1 - talk)
    assert.ok(bag.distanceTo(hand(bones, 1)) < 1e-6)
    assert.ok(hip.equals(bones[3].quaternion))
    const palm = hand(bones, -1)
    assert.ok(palm.x < -1.3)
    if (previous) assert.ok(palm.distanceTo(previous) < 0.25)
    previous = palm
    far = Math.max(far, palm.z)
    assert.ok(bones[2].rotation.y < -0.34)
    if (t > 4) {
      high = Math.max(high, bones[2].rotation.x)
      low = Math.min(low, bones[2].rotation.x)
    }
  }
  assert.ok(far > 3.5 && high - low > 0.09)
})

test('店员示意柜台的动作连续，交谈权重从零起步时手掌不跳变', () => {
  const { bones } = humanSkeleton()
  for (const gear of [5, 6]) {
    let low = Infinity, high = -Infinity
    for (let i = 0; i < 120; i++) {
      const t = i / 12
      actorPose(bones, 0, 0, t, gear)
      interactionPose(bones, gear, t, gear, 0, 0, 0, 0)
      const palm = hand(bones, 1)
      high = Math.max(high, palm.y)
      low = Math.min(low, palm.y)
      actorPose(bones, 0, 0, t, gear)
      interactionPose(bones, gear, t, gear, 0, 0, 0.001, 0)
      assert.ok(palm.distanceTo(hand(bones, 1)) < 0.01)
    }
    assert.ok(high - low > 1.5)
  }
})

test('交谈的四种站姿保留自然的手势过渡，切换发言人时手臂不翻转', () => {
  const rig = humanSkeleton()
  for (let seed = 0; seed < 4; seed++) {
    let previous
    for (let i = 0; i < 720; i++) {
      const time = i / 60
      const talk = Math.max(0, Math.sin(time * 1.8))
      actorPose(rig.bones, 0, 0, time, 0)
      interactionPose(rig.bones, 0, time, seed, Math.sin(time), 0, talk, 1 - talk, true)
      const palms = [-1, 1].map(side => hand(rig.bones, side))
      if (previous) for (const [j, palm] of palms.entries())
        assert.ok(palm.distanceTo(previous[j]) < 0.35, 'seed ' + seed + ', frame ' + i)
      previous = palms
    }
  }
  rig.dispose()
})
