import type { Localized } from '../i18n/index.ts'
import { localPoint, type Pos, type WalkMap } from './world.ts'

export type LiftBank = {
  x: number
  z: number
  offset: number
  levels: number[]
  numbers: number[]
  // Some buildings use split-level identifiers on the car and at the doors.
  displayCodes?: Readonly<Partial<Record<number, string>>>
  name: Localized
  stops: Localized[]
  // A through car is anchored at the shaft centre. Each landing
  // opens at one of its two ends (+Z or -Z in the car's frame).
  shaft?: { yaw: number; width: number; depth: number; approach: number; sides: (1 | -1)[] }
}

export function liftFloor(number: number) {
  if (number < 0) return 'B' + -number
  return number === 1.5 ? 'M2' : number + 'F'
}

export function liftDisplay(bank: LiftBank, number: number) {
  return bank.displayCodes?.[number] ?? liftFloor(number)
}

export function landing(lift: LiftBank, y: number): Pos {
  const { shaft } = lift
  if (!shaft) return { x: lift.x, y, z: lift.z + 2.28 }
  const side = shaft.sides[lift.levels.indexOf(y)]
  const [x, z] = localPoint(lift.x, lift.z, shaft.yaw, 0, side * (shaft.depth / 2 + shaft.approach))
  return { x, y, z }
}

export function liftAt(world: Pick<WalkMap, 'lifts'>, p: Pos) {
  return world.lifts.find((b) => {
    const i = b.levels.indexOf(p.y)
    if (i < 0) return false
    const { shaft } = b
    if (!shaft) return Math.abs(p.x - b.x) < b.offset * 2 + 0.09 && p.z > b.z + 0.21 && p.z < b.z + 4.17
    const [u, v] = localPoint(0, 0, -shaft.yaw, p.x - b.x, p.z - b.z)
    const reach = shaft.sides[i] * v - shaft.depth * 0.5
    return Math.abs(u) < shaft.width * 0.5 - 0.14 && reach > 0.21 && reach < shaft.approach + 1.04
  })
}

// A lift link can have different XZ endpoints, but both must match
// the served faces of the very same shaft.
export function liftStep(world: WalkMap, a: Pos, b: Pos) {
  if (Math.abs(a.y - b.y) < 1) return
  for (const lift of world.lifts) {
    const at = (p: Pos) => {
      const y = lift.levels.find((h) => Math.abs(h - p.y) < 0.17)
      if (y === undefined) return
      const q = landing(lift, y)
      if (Math.hypot(p.x - q.x, p.z - q.z) < 0.21) return y
    }
    const from = at(a)
    if (from === undefined) continue
    const to = at(b)
    if (to !== undefined && from !== to) return { lift, from, to }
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
  private u: number
  private v: number
  private exitV: number
  private entryAngle: number
  private reverse: boolean
  private duration: number

  constructor(lift: LiftBank, p: Pos, to: number) {
    this.lift = lift
    this.from = this.y = p.y
    this.to = to
    this.x = p.x
    this.z = p.z
    const { shaft } = lift
    const yaw = shaft?.yaw ?? 0
    const side = shaft?.sides[lift.levels.indexOf(p.y)] ?? 1
    const out = shaft?.sides[lift.levels.indexOf(to)] ?? 1
    ;[this.u, this.v] = localPoint(0, 0, -yaw, p.x - lift.x, p.z - lift.z)
    this.exitV = shaft ? out * (shaft.depth / 2 + shaft.approach) : 2.28
    this.reverse = side === out
    this.entryAngle = (side === 1 ? 0 : Math.PI) - yaw
    this.yaw = this.entryAngle
    this.car = shaft ? 0 : p.x < lift.x ? -1 : 1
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
    const first = lift.levels.indexOf(this.from),
      last = lift.levels.indexOf(this.to)
    this.floor = lift.shaft
      ? lift.numbers[Math.round(mix(first, last, drive))]
      : Math.round(mix(lift.numbers[first], lift.numbers[last], drive))
    const u = mix(mix(this.u, lift.offset * this.car, smooth(t, 0.79)), 0, smooth(arrived - 2.03, 1.066))
    const v = mix(mix(this.v, lift.shaft ? 0 : -1.89, entry), this.exitV, exit)
    ;[this.x, this.z] = localPoint(lift.x, lift.z, lift.shaft?.yaw ?? 0, u, v)
    this.yaw = this.entryAngle + (this.reverse ? Math.PI * turn : 0)
    this.pitch = 0.178 * (turn - exit)
    this.finished = arrived >= 3.48
  }
}

export type LiftKeyAction =
  | { type: 'focus'; index: number }
  | { type: 'pick'; index: number }
  | undefined

// Pure keyboard navigation resolver for the elevator floor selector modal:
// supports Tab / Shift+Tab, ArrowUp / ArrowDown, Home / End, and 1..9 quick floor picks.
export function liftKeyAction(
  code: string,
  shift: boolean,
  activeIndex: number,
  enabledCount: number,
  floorCount: number,
): LiftKeyAction {
  if (enabledCount > 0) {
    if (code === 'Tab' || code === 'ArrowDown' || code === 'ArrowUp') {
      const step = code === 'ArrowUp' || (code === 'Tab' && shift) ? -1 : 1
      const base = activeIndex >= 0 ? activeIndex : step > 0 ? -1 : 0
      return { type: 'focus', index: (base + enabledCount + step) % enabledCount }
    }
    if (code === 'Home') return { type: 'focus', index: 0 }
    if (code === 'End') return { type: 'focus', index: enabledCount - 1 }
  }
  const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code)
  if (digit) {
    const idx = Number(digit[1]) - 1
    if (idx >= 0 && idx < floorCount) return { type: 'pick', index: idx }
  }
  return undefined
}
