import * as T from 'three'
import { actorPose, humanSkeleton } from './human.ts'
import { random } from './random.ts'
import type { pedestrians } from './pedestrians.ts'
import type { Pos } from './world.ts'
import type { LiftRide } from './lift.ts'
import type { RenderSettings } from './resolution.ts'

type Walker = ReturnType<typeof pedestrians>['agents'][number]
export function costumes(agents: Walker[], profiles: number) {
  // The simulation, render worker and GPU must agree on actor IDs even if
  // some unrelated scene textures finish in a different order.
  const rand = random(7462)
  const palettes = [
    0xe5dfd3, 0x724536, 0x2b333b, 0x5f4c54, 0x38383a, 0xd1cabd, 0x71584a, 0x3b484e, 0x714148, 0x3b4058,
    0x202838, 0x444e47, 0x3c584e, 0xb6a691, 0x8d7666,
  ]
  return agents.map((a) => {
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
      style,
      color,
      phase: rand() * Math.PI * 2,
      rate: 5.9 + 1.4 * Math.min(1, a.targetSpeed),
    }
  })
}
export type Costume = ReturnType<typeof costumes>[number]

// One transferable allocation makes the round trip main -> render -> device
// -> main. The first record is the player. Every other record contains
// id, position, yaw, speed, distance², cycle, tier, then a matrix or a pose.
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
  eye: number[]
  rotation: number[]
  layers: number
  boom: { assisted: boolean; revision: number; target: number }
  ride?: LiftRide
  liftIndex: number
  trail: Pos[]
}
export interface Frame extends ViewSnapshot {
  id: number
  count: number
  data: Float32Array<ArrayBuffer>
  cars: Float32Array<ArrayBuffer>
  inspect: boolean
  prepMs: number
}

export function packWalkers(data: Float32Array, actors: Walker[], p: Pos, distance: number) {
  let count = 0
  for (const a of actors) {
    const dy = a.y - p.y
    if (Math.abs(dy) >= 5.82) continue
    const d2 = (a.x - p.x) ** 2 + (a.z - p.z) ** 2 + 4 * dy * dy
    if (d2 >= distance * distance || d2 <= 1.24) continue
    const offset = ++count * stride
    data[offset] = a.index
    data[offset + 1] = a.x
    data[offset + 2] = a.y
    data[offset + 3] = a.z
    data[offset + 4] = a.yaw
    data[offset + 5] = a.ramp || a.hold > 0 ? 0 : a.speed
    data[offset + 6] = d2
  }
  return count
}

export function animator(looks: Costume[], lod = true) {
  const tiers = new Int8Array(looks.length).fill(-1)
  const { bones } = humanSkeleton()
  const transform = new T.Matrix4(),
    scale = new T.Vector3()
  let previousTime = 0,
    phase = 0,
    pace = 0
  function pose(data: Float32Array, start: number, cycle: number, speed: number, t: number, gear: number) {
    actorPose(bones, cycle, speed, t, gear)
    data[start++] = bones[0].position.y
    for (const bone of bones) {
      bone.quaternion.toArray(data, start)
      start += 4
    }
  }
  return (data: Float32Array, count: number, time: number, speed: number) => {
    const dt = time - previousTime
    previousTime = time
    pace = T.MathUtils.damp(pace, speed, 12, dt)
    const run = T.MathUtils.clamp((pace - 2) / 3, 0, 1)
    phase += dt * (5.9 + run * 4.7 + Math.min(1, pace) * 1.4)
    pose(data, poseOffset, phase, pace, time, 0)
    for (let i = 1; i <= count; i++) {
      const k = i * stride,
        id = data[k],
        look = looks[id]
      const d2 = data[k + 6],
        old = tiers[id]
      const near = old === 0 ? 17 : 15
      const medium = old === 1 ? 43 : 40
      const far = old === 2 ? 85 : 80
      const tier = !lod || d2 < near * near ? 0 : d2 < medium * medium ? 1 : d2 < far * far ? 2 : 3
      const cycle = look.phase + time * look.rate
      data[k + 7] = cycle
      data[k + 8] = tiers[id] = tier
      if (!tier) pose(data, k + poseOffset, cycle, data[k + 5], time + id, look.gear)
      else if (tier < 3) {
        const s = look.size
        transform.makeRotationY(data[k + 4]).scale(scale.set(s * look.width, s, s))
        transform.setPosition(data[k + 1], data[k + 2] - 0.067, data[k + 3])
        transform.toArray(data, k + poseOffset)
      }
    }
  }
}
