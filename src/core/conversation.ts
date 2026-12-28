import { MathUtils } from 'three'
import type { Pos, Spawn, WalkMap } from './world.ts'

export type SocialRole = {
  circle: number
  seat: number
  yaw: number[]
  pitch: number[]
}
type Cue = { yaw: number; pitch: number; speaking: number; listening: number }
const { smoothstep, lerp } = MathUtils

// Resolve real sight lines once, before transferring the outfits. A missing
// spot (e.g. a pillar) must not leave friends addressing an empty space.
export function castGroups(
  agents: Spawn[],
  looks: { size: number; gear: number; profile: number; social?: SocialRole }[],
  profiles: number,
) {
  const groups = new Map<number, number[]>()
  for (let i = 0; i < agents.length; i++) {
    const id = agents[i].conversation
    if (id === undefined) continue
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id)!.push(i)
  }
  for (const [circle, ids] of groups) {
    if (ids.length < 2) continue
    const used = new Set<number>()
    for (const [seat, id] of ids.entries()) {
      // Give friends different faces and free hands without changing the
      // random wardrobe sequence of the other passengers.
      const look = looks[id]
      if (used.size < profiles) {
        while (used.has(look.profile)) look.profile = (look.profile + 1) % profiles
      }
      used.add(look.profile)
      if (look.gear !== 4) look.gear = 0
      const a = agents[id], yaw = [], pitch = []
      for (let target of ids) {
        // Address the next person when speaking. Otherwise follow the speaker.
        if (target === id) target = ids[(seat + 1) % ids.length]
        const b = agents[target], x = b.x - a.x, z = b.z - a.z
        const angle = Math.atan2(x, z) - a.yaw
        yaw.push(Math.atan2(Math.sin(angle), Math.cos(angle)))
        pitch.push(Math.atan2(a.y - b.y + 15.6 * (looks[id].size - looks[target].size), Math.hypot(x, z)))
      }
      look.social = { circle, seat, yaw, pitch }
    }
  }
}

// Both workers sample the simulation clock. The speaking face, hand stroke
// and listener's response stay together even if a queued frame is dropped.
function turnAt(circle: number, time: number) {
  const t = time * (0.29 + (circle % 4) * 0.017) + circle * 1.71
  return t + 0.12 * Math.sin(t * 2.13)
}

function pauseBefore(turn: number, size: number) {
  return turn % (size + 1) === 0 ? 0.35 : 0.1
}

export function conversationCue(role: SocialRole, time: number, out: Cue) {
  const { circle, seat, yaw, pitch } = role
  const turns = turnAt(circle, time)
  const i = Math.floor(turns), phase = turns - i
  const current = i % yaw.length, prev = (current + yaw.length - 1) % yaw.length
  const blend = smoothstep(phase, 0, 0.15)
  const pause = pauseBefore(i, yaw.length)
  const strength = smoothstep(phase, pause, pause + 0.12) * (1 - smoothstep(phase, 0.82, 0.96))
  out.yaw = lerp(yaw[prev], yaw[current], blend)
  out.pitch = lerp(pitch[prev], pitch[current], blend)
  out.speaking = current === seat ? strength : 0
  out.listening = current === seat ? 0 : strength
  return out
}

// Let the next speaker start a short exchange when the visitor walks up.
// Don't loop the same captions while the visitor lingers beside the group.
export function overheard(groups: WalkMap['conversations']) {
  let current: number | undefined, first = 0
  return (p: Pos, time: number) => {
    if (!groups) return
    for (const group of groups) {
      const radius = current === group.id ? 5.2 : 4.4
      if (Math.abs(group.y - p.y) > 0.75 || (p.x - group.x) ** 2 + (p.z - group.z) ** 2 > radius ** 2)
        continue
      const turn = turnAt(group.id, time)
      if (current !== group.id) {
        current = group.id
        first = Math.ceil(turn - 0.32)
      }
      const index = Math.floor(turn) - first
      if (index < 0 || index >= group.lines.length) return
      const phase = turn % 1
      if (phase < pauseBefore(Math.floor(turn), group.lines.length) || phase > 0.97) return
      return group.lines[index]
    }
    current = undefined
  }
}
