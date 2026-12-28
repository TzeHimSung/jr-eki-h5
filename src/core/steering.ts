import { MathUtils } from 'three'

type State = 'idle' | 'start' | 'walk' | 'run' | 'brake' | 'turn' | 'pivot' | 'air'

// Reused in simulation only. The render worker still receives the resolved
// bone pose, never a second clock or a second copy of the state machine.
export type GroundMotion = {
  state: State
  turn: number
  lead: number
  dx: number
  dz: number
}

const { clamp, damp, smoothstep } = MathUtils
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export function steering() {
  const motion: GroundMotion = { state: 'idle', turn: 0, lead: 0, dx: 0, dz: 0 }
  let rate = 0, age = 0
  function reset() {
    motion.state = 'idle'
    rate = age = motion.turn = motion.lead = motion.dx = motion.dz = 0
  }

  // Brake through a reversal, then open up the stride once the new
  // direction is in front. A shallow bend keeps the full walking speed.
  function stride(facing: number) {
    const planting = motion.state === 'pivot' || facing < -0.37
    return planting ? 0.035 + 0.965 * smoothstep(facing, 0.36, 0.89)
      : 0.035 + 0.965 * smoothstep(facing, -0.46, 0.66)
  }

  function update(dt: number, yaw: number, x: number, z: number, dx: number, dz: number, speed: number, air: boolean) {
    if (!dt) return 0
    const previous = motion.state
    const moving = x !== 0 || z !== 0
    let error = moving ? wrap(Math.atan2(x, z) - yaw) : 0
    // Keep the chosen shoulder through a noisy ±π crossing. A genuine
    // change of direction can interrupt a pivot on the very next tick.
    if (previous === 'pivot' && Math.abs(error) > 2.88 && rate * error < 0)
      error -= Math.sign(error) * 2 * Math.PI
    const angle = Math.abs(error)
    let state: State
    if (air) state = 'air'
    else if (!moving) state = speed > 0.075 || Math.abs(rate) > 0.15 ? 'brake' : 'idle'
    else if (angle > (previous === 'pivot' ? 0.62 : 1.95)) state = 'pivot'
    else if (angle > (previous === 'turn' ? 0.13 : 0.42)) state = 'turn'
    else if (previous === 'idle' || (previous === 'start' && age < 0.09)) state = 'start'
    else state = speed > (previous === 'run' ? 2.85 : 3.3) ? 'run' : 'walk'
    motion.state = state
    age = state === previous ? age + dt : dt

    // Integrate the angular response at a bounded step even on a slow
    // display. Do not replay collision checks or advance footsteps here.
    const n = Math.ceil(dt * 120), h = dt / n
    let turn = 0
    for (let i = 0; i < n; i++) {
      const remaining = error - turn
      const target = moving ? clamp(remaining * 18, -11.4, 11.4) : 0
      const next = damp(rate, target, 38, h)
      const delta = (rate + next) * 0.5 * h
      rate = next
      if (moving && delta * remaining >= 0 && Math.abs(delta) >= Math.abs(remaining)) {
        turn = error
        rate = 0
        break
      }
      turn += delta
    }
    if (state === 'idle') rate = turn = 0
    motion.turn = turn
    motion.lead = damp(motion.lead, air ? 0 : clamp(error / 1.55, -1, 1), 22, dt)
    const sn = Math.sin(yaw + turn), cs = Math.cos(yaw + turn)
    motion.dx = cs * dx - sn * dz
    motion.dz = sn * dx + cs * dz
    return turn
  }
  return { motion, stride, update, reset }
}
