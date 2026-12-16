import type { Localized } from '../i18n/index.ts'
import type { Pos, WalkMap } from './world.ts'

export type LiftBank = {
  x: number
  z: number
  offset: number
  levels: number[]
  numbers: number[]
  name: Localized
  stops: Localized[]
}

export const landing = (lift: LiftBank, y: number): Pos => ({ x: lift.x, y, z: lift.z + 2.28 })

export function liftAt(world: WalkMap, p: Pos) {
  return world.lifts.find(
    (b) =>
      b.levels.includes(p.y) &&
      Math.abs(p.x - b.x) < b.offset * 2 + 0.09 &&
      p.z > b.z + 0.21 &&
      p.z < b.z + 4.17,
  )
}

// Accept only snapped vertices at the same public landing. Never turn an
// arbitrary jump between stacked concourses into a ride.
export function liftStep(world: WalkMap, a: Pos, b: Pos) {
  if (Math.abs(a.y - b.y) < 1) return
  for (const lift of world.lifts) {
    const at = (p: Pos) => Math.hypot(p.x - lift.x, p.z - lift.z - 2.28) < 0.21
    if (!at(a) || !at(b)) continue
    const from = lift.levels.find((h) => Math.abs(h - a.y) < 0.17)
    const to = lift.levels.find((h) => Math.abs(h - b.y) < 0.17)
    if (from !== undefined && to !== undefined && from !== to) return { lift, from, to }
  }
}

const smooth = (t: number, duration: number) => {
  const x = Math.min(1, Math.max(0, t / duration))
  return x * x * (3 - 2 * x)
}
const mix = (a: number, b: number, f: number) => (f === 0 ? a : f === 1 ? b : a + (b - a) * f)
export const cabinLayer = 1

export class LiftRide {
  lift: LiftBank
  car: number
  from: number
  to: number
  elapsed = 0
  y: number
  floor: number
  open = 0
  moving = false
  finished = false
  x: number
  z: number
  yaw = 0
  pitch = 0
  private start: Pos
  private duration: number

  constructor(lift: LiftBank, p: Pos, to: number) {
    this.lift = lift
    this.from = this.y = p.y
    this.to = to
    this.x = p.x
    this.z = p.z
    this.start = { x: p.x, y: p.y, z: p.z }
    this.car = p.x < lift.x ? -1 : 1
    this.floor = lift.numbers[lift.levels.indexOf(p.y)]
    this.duration = 1.36 + Math.abs(to - p.y) / 7.3
  }

  advance(dt: number) {
    const t = (this.elapsed += dt)
    const lift = this.lift,
      arrived = t - 4.16 - this.duration
    const entry = smooth(t - 0.86, 1.42)
    const turn = smooth(t - 2.28, 1.064)
    const exit = smooth(arrived - 1.02, 1.59)
    const drive = smooth(t - 4.16, this.duration)
    const door =
      smooth(t - 0.08, 0.76) -
      smooth(t - 3.347, 0.739) +
      smooth(arrived - 0.14, 0.791) -
      smooth(arrived - 2.74, 0.716)
    this.open = door
    this.y = mix(this.from, this.to, drive)
    this.moving = drive > 0 && drive < 1
    const first = lift.numbers[lift.levels.indexOf(this.from)]
    const last = lift.numbers[lift.levels.indexOf(this.to)]
    this.floor = Math.round(mix(first, last, drive))
    const center = lift.x + lift.offset * this.car
    const end = landing(lift, this.to)
    this.x = mix(mix(this.start.x, center, smooth(t, 0.79)), end.x, smooth(arrived - 2.03, 1.066))
    this.z = mix(mix(this.start.z, lift.z - 1.89, entry), end.z, exit)
    this.yaw = Math.PI * turn
    this.pitch = 0.178 * (turn - exit)
    this.finished = arrived >= 3.48
  }
}
