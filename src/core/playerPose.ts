import type { Bone } from 'three'
import { humanSkeleton } from './human.ts'
import { travellerMotion } from './locomotion.ts'

export const travellerScale = 0.106

// 脚掌锁定、走跑切换和触地声依赖连续的逻辑帧。设备可以跳过绘制，但不能跳过这些状态。
export function playerMotion() {
  const { bones } = humanSkeleton(true)
  const animate = travellerMotion(bones, travellerScale)
  return {
    animate,
    resetTurn: animate.resetTurn,
    snapshot(height: number) {
      // 独立于行人的 11 骨姿态。每次交给帧队列的快照都带有双踝和完整骨盆位置。
      const data = new Float32Array(4 + 4 * bones.length)
      data[0] = height
      bones[0].position.toArray(data, 1)
      for (let i = 0; i < bones.length; i++) bones[i].quaternion.toArray(data, 4 + 4 * i)
      return data
    },
  }
}

export function applyPlayerPose(bones: Bone[], pose: Float32Array) {
  bones[0].position.fromArray(pose, 1)
  for (let i = 0; i < bones.length; i++) bones[i].quaternion.fromArray(pose, 4 + 4 * i)
  return pose[0]
}
