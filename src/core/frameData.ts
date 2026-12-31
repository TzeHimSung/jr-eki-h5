import * as T from 'three'
import { actorPose, humanSkeleton } from './human.ts'
import { castGroups, conversationCue, type SocialRole } from './conversation.ts'
import { interactionPose } from './interactionPose.ts'
import type { ExhibitFrame } from './exhibit.ts'
import { random } from './random.ts'
import type { pedestrians } from './pedestrians.ts'
import type { Pos } from './world.ts'
import type { LiftRide } from './lift.ts'
import type { RenderSettings } from './resolution.ts'

type Walker = ReturnType<typeof pedestrians>['agents'][number]
const strideAngle = (2 * Math.PI) / 13.2
export function costumes(agents: Walker[], profiles: number) {
  // The simulation, render worker and GPU must agree on actor IDs even if
  // some unrelated scene textures finish in a different order.
  const rand = random(7462)
  const palettes = [
    0xe5dfd3, 0x724536, 0x2b333b, 0x5f4c54, 0x38383a, 0xd1cabd, 0x71584a, 0x3b484e, 0x714148, 0x3b4058,
    0x202838, 0x444e47, 0x3c584e, 0xb6a691, 0x8d7666,
  ]
  const looks = agents.map((a) => {
    const style = Math.floor(rand() * 325)
    const gear =
      a.role === 'food'
        ? 5
        : a.role
          ? 6
          : a.ramp
            ? 0
            : a.waiting && rand() < 0.44
              ? 3
              : [0, 0, 0, 0, 1, 2, 2, 4, 4][Math.floor(rand() * 9)]
    const profile = a.role ? (style % 2 === 0 ? 0 : 3 % profiles) : Math.floor(rand() * profiles)
    const color =
      a.role === 'food' ? 0xf0efed : a.role ? 0x345275 : palettes[Math.floor(rand() * palettes.length)]
    const size = 0.095 + rand() * 0.015,
      width = 0.9 + rand() * 0.21
    return {
      profile,
      size,
      width,
      gear,
      social: undefined as SocialRole | undefined,
      style,
      color,
      phase: rand() * Math.PI * 2,
      rate: (strideAngle * a.targetSpeed) / size,
    }
  })
  castGroups(agents, looks, profiles)
  return looks
}
export type Costume = ReturnType<typeof costumes>[number]

// Logic sends only id, x/y/z, yaw, speed and squared distance per candidate.
// Slot zero stays reserved for the one-based walker layout. The player's
// pose travels separately in ViewSnapshot.player.
export const motionStride = 7
export const stride = 54
export const poseOffset = 9
export interface ViewSnapshot {
  time: number
  display: RenderSettings
  aspect: number
  distance: number
  p: Pos
  yaw: number
  speed: number
  player: Float32Array<ArrayBuffer>
  eye: number[]
  rotation: number[]
  layers: number
  boom: { assisted: boolean; revision: number; target: number; aimY: number }
  ride?: LiftRide
  liftIndex: number
  trail: Pos[]
  exhibit?: ExhibitFrame
}
// The render worker forwards the scalar ride state untouched. Stations
// resolve liftIndex against their own banks before invoking lift art.
export type WireSnapshot<T extends ViewSnapshot> = Omit<T, 'ride'> & {
  ride?: Pick<LiftRide, 'car' | 'from' | 'to' | 'y' | 'floor' | 'open' | 'moving'>
}
interface FrameHeader extends ViewSnapshot {
  id: number
  cars: Float32Array<ArrayBuffer>
  inspect: boolean
}

export interface MotionFrame extends FrameHeader {
  motion: Float32Array<ArrayBuffer>
}

export interface Frame extends FrameHeader {
  count: number
  data: Float32Array<ArrayBuffer>
  prepMs: number
}

export function packWalkers(data: Float32Array<ArrayBuffer>, actors: Walker[], p: Pos, distance: number) {
  let count = 0
  for (const a of actors) {
    const dy = a.y - p.y
    if (Math.abs(dy) >= 5.82) continue
    const d2 = (a.x - p.x) ** 2 + (a.z - p.z) ** 2 + 4 * dy * dy
    if (d2 >= distance * distance || d2 <= 0.36 ** 2) continue
    const offset = count++ * motionStride
    data[offset] = a.index
    data[offset + 1] = a.x
    data[offset + 2] = a.y
    data[offset + 3] = a.z
    data[offset + 4] = a.yaw
    data[offset + 5] = a.ramp || a.hold > 0 ? 0 : a.speed
    data[offset + 6] = d2
  }
  // postMessage clones the backing store of a view. A subarray would also
  // serialize every inactive actor beyond the end of the visible range.
  return data.slice(0, count * motionStride)
}

export function animator(looks: Costume[], lod = true) {
  const tiers = new Int8Array(looks.length).fill(-1)
  const gait = looks.map(() => ({ x: 0, z: 0, cycle: 0, pace: 0 }))
  const { bones } = humanSkeleton()
  const restHeight = bones[0].position.y
  const transform = new T.Matrix4(),
    scale = new T.Vector3()
  let previousTime = 0
  const cue = { yaw: 0, pitch: 0, speaking: 0, listening: 0 }
  function pose(data: Float32Array, start: number, cycle: number, speed: number, time: number, id: number, player?: Pos) {
    const look = looks[id]
    actorPose(bones, cycle, speed, time + id, look.gear)
    if (look.social) {
      conversationCue(look.social, time, cue)
      interactionPose(bones, look.gear, time, id, cue.yaw, cue.pitch, cue.speaking, cue.listening, true)
    } else {
      let yaw = 0, pitch = 0
      const k = start - poseOffset
      if (player && look.gear !== 3 && data[k + 6] < 16) {
        const dx = player.x - data[k + 1], dz = player.z - data[k + 3]
        const dy = player.y - data[k + 2]
        const angle = Math.atan2(dx, dz) - data[k + 4]
        // A brief glance at a passer-by in front, never a 180° head turn.
        const interest = T.MathUtils.smoothstep(Math.sin(time * 1.43 + id * 2.7), 0.18, 0.95)
          * T.MathUtils.smoothstep(Math.cos(angle), 0, 0.63)
          * (1 - T.MathUtils.smoothstep(data[k + 6], 5, 16))
          * (1 - T.MathUtils.smoothstep(Math.abs(dy), 0.25, 0.8))
        yaw = Math.sin(angle) * 0.64 * interest
        pitch = (15.6 * look.size - 1.65 - dy) * 0.35 * interest
      }
      if (yaw || pitch || look.gear === 3 || look.gear >= 5)
        interactionPose(bones, look.gear, time, id, yaw, pitch, 0, 0)
    }
    data[start++] = bones[0].position.y
    for (const bone of bones) {
      bone.quaternion.toArray(data, start)
      start += 4
    }
  }
  let data = new Float32Array()
  return (motion: Float32Array, time: number, _speed: number, storage?: ArrayBuffer, player?: Pos) => {
    const count = motion.length / motionStride
    const size = (count + 1) * stride
    if (storage) {
      if (data.buffer !== storage || data.length !== size) data = new Float32Array(storage, 0, size)
    } else if (data.length !== size) {
      // Standalone snapshots retain a valid bind record. The worker's
      // supplied storage never needs a second player animation.
      data = new Float32Array(size)
      data[poseOffset] = restHeight
      for (let i = 0; i < bones.length; i++) data[poseOffset + 4 + 4 * i] = 1
    }
    const dt = time - previousTime
    const settle = 1 - Math.exp(-19 * dt)
    previousTime = time
    for (let i = 1; i <= count; i++) {
      const k = i * stride
      const source = (i - 1) * motionStride
      for (let j = 0; j < motionStride; j++) data[k + j] = motion[source + j]
      const id = data[k],
        look = looks[id]
      const d2 = data[k + 6],
        old = tiers[id]
      const near = old === 0 ? 17 : 15
      const medium = old === 1 ? 43 : 40
      const far = old === 2 ? 85 : 80
      const tier = !lod || d2 < near * near ? 0 : d2 < medium * medium ? 1 : d2 < far * far ? 2 : 3
      // 按行人编号跟踪步幅，避免排序、模型切档和渲染跳帧改变落脚时机。
      const step = gait[id], x = data[k + 1], z = data[k + 3], speed = data[k + 5]
      if (old < 0) {
        step.cycle = look.phase + time * look.rate
        step.pace = speed
      } else {
        // 扶梯带动的位移与候车停留不计步。
        if (speed > 0 && dt > 0) {
          const distance = Math.hypot(x - step.x, z - step.z)
          step.cycle = (step.cycle + (distance * strideAngle) / look.size) % (2 * Math.PI)
        }
        step.pace += (speed - step.pace) * settle
      }
      step.x = x
      step.z = z
      data[k + 7] = step.cycle
      data[k + 8] = tiers[id] = tier
      if (!tier) pose(data, k + poseOffset, step.cycle, step.pace, time, id, player)
      else if (tier < 3) {
        const s = look.size
        transform.makeRotationY(data[k + 4]).scale(scale.set(s * look.width, s, s))
        transform.setPosition(data[k + 1], data[k + 2] - 0.067, data[k + 3])
        transform.toArray(data, k + poseOffset)
      }
    }
    return { data, count }
  }
}
