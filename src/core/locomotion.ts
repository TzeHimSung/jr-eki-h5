import { type Bone, Euler, MathUtils, Quaternion, Vector3 } from 'three'
import type { Jump } from './jump.ts'
import type { GroundMotion } from './steering.ts'

export type Footstep = 'walk' | 'run' | 'land'

type RestPose = { amount: number; height: number }
type AirPose = { blend: number; tuck: number; lead: number; align: boolean }
type TurnPose = { phase: number; weight: number; advance: number; planting: boolean; align: boolean; ground?: GroundMotion }

const { lerp, damp, smoothstep, clamp } = MathUtils
const tau = 2 * Math.PI
const down = new Vector3(0, -1, 0)
const lateral = new Vector3(1, 0, 0)

// 腾空段按离地到下次落脚的时间归一化。切线以整个摆动段为单位。
function hermite(t: number, a: number, b: number, da: number, db: number) {
  return lerp(a, b, t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * da - t * db)
}

function angle(a: number, b: number, distance: number) {
  return Math.acos(clamp((a * a + distance * distance - b * b) / (2 * a * distance), -1, 1))
}

function leg(bones: Bone[], side: number, scale: number) {
  const i = side > 0 ? 3 : 7
  const thigh = bones[i], shin = bones[i + 1], foot = bones[side > 0 ? 11 : 12]
  const upper = shin.position.length() * scale, lower = foot.position.length() * scale
  // 模型静置时腿向外张。把每段的绑定方向对齐到竖直轴，再在人体矢状面内弯曲。
  const bind = (link: Bone) => new Quaternion().setFromUnitVectors(link.position.clone().normalize(), down)
  const hipBind = bind(shin), kneeBind = bind(foot)
  const delta = new Vector3(), axis = new Quaternion(), bend = new Quaternion()
  const upperQ = new Quaternion(), lowerQ = new Quaternion()
  const angles = new Euler()

  let previous = 1, planted = 0, release: number | undefined
  let footX = side * 0.117, footZ = 0.008, heading = 0, steering = false
  function pose(phase: number, run: number, weight: number, stride: number, distanceMoved: number,
                air: AirPose, seat: number, turn: TurnPose, dt: number) {
    const strike = lerp(0.385, 0.3, run)
    const toeOff = strike - 0.91
    // 每次触地锁定落点。变速只影响下一次迈步，支撑脚按实际位移后移。
    if (air.align || turn.align || phase < previous || weight < 0.001) {
      planted = strike - stride * phase
      release = undefined
    } else {
      planted -= distanceMoved
    }
    previous = phase
    if (release === undefined && planted <= toeOff) release = phase - (toeOff - planted) / stride
    const heel = lerp(-0.26, -0.085, run)
    const push = lerp(0.69, 1.03, run)
    let z: number, pitch: number, lift = 0
    if (release === undefined) {
      const t = (strike - planted) / (strike - toeOff)
      z = planted
      pitch = heel * (1 - smoothstep(t, 0, 0.21)) + push * smoothstep(t, lerp(0.59, 0.38, run), 1)
    } else {
      // 后蹬、折膝收脚、越过支撑腿、向前伸小腿；落地前已开始回扒。
      const t = (phase - release) / (1 - release)
      const travel = stride * (1 - release)
      const pass = lerp(0.49, 0.52, run)
      const through = lerp(-0.03, -0.095, run)
      const swing = lerp(1.82, 2.35, run)
      z = t < pass
        ? hermite(t / pass, toeOff, through, -travel * pass, swing * pass)
        : hermite((t - pass) / (1 - pass), through, strike, swing * (1 - pass), -travel * (1 - pass))
      const peak = lerp(0.8, 1.23, run)
      pitch = lerp(push, peak, smoothstep(t, 0, 0.21))
        + (heel - peak) * smoothstep(t, 0.21, 0.84)
      lift = lerp(0.061, 0.273, run) * Math.sin(Math.PI * t) * (1 + 0.28 * Math.cos(Math.PI * t))
    }

    // 鞋底轮廓的后跟、前掌、鞋尖。绕接地点滚动时，踝关节也会向前移动。
    pitch *= weight
    lift *= weight
    z = lerp(0.008, z, weight)
    if (air.blend > 0) {
      // 原地跳双腿收拢，跑跳向前提膝，后脚折向身后。落地前伸腿、放平脚掌。
      const front = side === air.lead
      const split = weight * (0.72 + 0.28 * run)
      const reach = front ? 0.045 + 0.20 * split : -0.155 - 0.17 * split
      z = lerp(z, reach, air.blend)
      pitch = lerp(pitch, front ? 0.32 - 0.18 * split : 0.53 + 0.43 * split, air.blend)
      lift = lerp(lift, (front ? 0.18 + 0.097 * split : 0.13 + 0.046 * split) * air.tuck, air.blend)
    }
    if (seat) {
      z = lerp(z, 0.434, seat)
      pitch *= 1 - seat
      lift *= 1 - seat
    }
    const width = lerp(0.117, lerp(0.079, 0.057, run), weight)
    let x = side * width
    const ground = turn.ground
    if (ground && turn.weight > 0) {
      // Alternate short steps rather than running a forward stride backwards.
      const cycle = (turn.phase + (side > 0 ? 0 : 0.5)) % 1
      const swing = Math.sin(Math.PI * Math.max(0, 2 * cycle - 1))
      x = lerp(x, side * 0.122, turn.weight)
      z = lerp(z, 0.012, turn.weight)
      lift = lerp(lift, 0.063 * swing * swing, turn.weight)
      pitch *= 1 - turn.weight
    }
    if (ground && (Math.abs(ground.turn) > 0.0001 || steering)) {
      // Inverse root motion keeps a support point on the floor in world
      // space. Release it in the swing, never let a foot cross the other
      // leg or wind the ankle up when a turn is interrupted.
      const sn = Math.sin(ground.turn), cs = Math.cos(ground.turn)
      const lockX = cs * footX - sn * footZ - ground.dx
      const lockZ = sn * footX + cs * footZ - ground.dz
      // Release the trailing shoe a little earlier in a running cut,
      // before the planted ankle reaches its rotational limit.
      const unwind = smoothstep(Math.abs(heading - ground.turn), 0.82, 1.18)
      lift += 0.036 * unwind * run * (1 - turn.weight)
      const free = smoothstep(lift, 0.011, 0.05)
      const settle = ground.state === 'idle' || ground.state === 'brake' ? 18 : 0
      const hold = Math.exp(-dt * (92 * free + settle))
      // Aim the swinging shoe into the upcoming turn before contact.
      z += (0.032 - turn.advance * x) * turn.weight
      const adjustX = clamp(side * lockX, 0.024, 0.27) * side - x
      const adjustZ = clamp(lockZ - z, -0.26, 0.26)
      x += adjustX * hold
      z += adjustZ * hold
      heading = lerp(turn.advance * turn.weight, clamp(heading - ground.turn, -1.25, 1.25), hold)
      steering = Math.abs(heading) + hold * (Math.abs(adjustX) + Math.abs(adjustZ)) > 0.001
    } else {
      steering = false
      heading = 0
    }
    footX = x
    footZ = z
    const c = Math.cos(pitch), s = Math.sin(pitch)
    const height = Math.max(0.094 * c - 0.059 * s, 0.106 * c + 0.124 * s,
      0.098 * c + 0.19 * s, 0.083 * c + 0.208 * s)
    const roll = pitch * (0.104 + 0.066 * Math.max(0, pitch))
    const pelvis = bones[0]
    delta.copy(thigh.position).applyQuaternion(pelvis.quaternion).add(pelvis.position).multiplyScalar(-scale)
    delta.x += x + roll * Math.sin(heading)
    delta.y += height + lift
    delta.z += z + roll * Math.cos(heading)

    // 双骨骼逆解。把世界朝向转回各关节的局部旋转，鞋底独立于胫骨。
    const distance = Math.min(upper + lower - 0.001, delta.length())
    axis.setFromUnitVectors(down, delta.normalize())
    upperQ.copy(axis).multiply(bend.setFromAxisAngle(lateral, -angle(upper, lower, distance))).multiply(hipBind)
    lowerQ.copy(axis).multiply(bend.setFromAxisAngle(lateral, angle(lower, upper, distance))).multiply(kneeBind)
    thigh.quaternion.copy(pelvis.quaternion).invert().multiply(upperQ)
    shin.quaternion.copy(upperQ).invert().multiply(lowerQ)
    foot.quaternion.copy(lowerQ).invert().multiply(bend.setFromEuler(angles.set(pitch, heading, -side * 0.14, 'YXZ')))
  }
  function reset() {
    steering = false
    heading = 0
    footX = side * 0.117
    footZ = 0.008
  }
  return { pose, reset }
}

// 主角以米为单位求解，位移只由控制器负责。人群沿用轻量动画。
export function travellerMotion(bones: Bone[], scale: number) {
  const [hips, chest, head] = bones
  const left = leg(bones, 1, scale), right = leg(bones, -1, scale)
  const forearm = new Quaternion(), elbow = new Quaternion()
  const angles = new Euler()
  let phase = 0.23, weight = 0, run = 0, lean = 0
  let previousSpeed = 0, pitch = 0
  const air: AirPose = { blend: 0, tuck: 0, lead: 1, align: false }
  const pivot: TurnPose = { phase: 0, weight: 0, advance: 0, planting: false, align: false }
  let flying = false, crouch = 0, drive = 0
  function resetTurn(stand = false) {
    left.reset()
    right.reset()
    pivot.weight = pivot.phase = lean = 0
    pivot.planting = pivot.align = false
    pivot.ground = undefined
    if (stand) {
      // The first station view is drawn with dt = 0, before any ticks.
      flying = false
      weight = run = previousSpeed = pitch = 0
      animate(0, 0, 0)
    }
  }

  function arm(i: number, side: number, angle: number) {
    // 手臂和对侧大腿同向，肘部稍晚到达。跑步前摆时屈肘，后摆时打开。
    const counter = side * air.lead * weight
    const back = lerp(side * Math.cos(angle + 0.2 + run * 0.33) * weight, counter, air.blend)
    const swing = lerp(0.055 + run * 0.018 + back * lerp(0.37, 0.74, run),
      -0.67 + counter * 0.84, drive) + crouch * (0.7 - 0.42 * weight)
    const flex = lerp(0.22 + weight * 0.11 + run * 1.06
      - side * Math.cos(angle - 0.21) * weight * lerp(0.13, 0.22, run), 0.78 - counter * 0.32, drive)
    bones[i].rotation.set(swing, 0, -side * (0.39 - 0.06 * run - 0.28 * drive - 0.16 * crouch), 'XZY')
    forearm.setFromEuler(angles.set(swing, -side * (0.05 + 0.09 * run - back * 0.09), side * 0.025, 'XYZ'))
    forearm.multiply(elbow.setFromEuler(angles.set(0.8 - flex, 0, -side * 0.73)))
    bones[i + 1].quaternion.copy(bones[i].quaternion).invert().multiply(forearm)
  }

  function animate(dt: number, speed: number, time: number, turn = 0, jump?: Jump, rest?: RestPose,
                   ground?: GroundMotion): Footstep | undefined {
    pivot.ground = jump || rest ? undefined : ground
    const state = pivot.ground?.state
    const lead = pivot.ground?.lead ?? 0
    const planting = state === 'pivot' || (state === 'turn' && speed < 1.45 && Math.abs(lead) > 0.31)
    if (planting && !pivot.planting) {
      // Keep the current support leg on the ground. From rest, lift
      // the inside foot first. Neither the camera nor a belt can step it.
      pivot.phase = (weight > 0.4 ? phase >= 0.5 : turn > 0) ? 0.5 : 0
    }
    pivot.align = !planting && pivot.planting && !!pivot.ground
    // Match the gait to the foot that is already supporting the body.
    // A walking stride needs a slightly later toe-off than a running one.
    if (pivot.align) phase = (pivot.phase < 0.5 ? 0 : 0.5) + lerp(0.34, 0.28, smoothstep(speed, 1.5, 2.4))
    pivot.advance = clamp(turn * 0.063, -0.62, 0.62)
    pivot.planting = planting
    pivot.weight = pivot.ground ? damp(pivot.weight, planting ? 1 : 0, planting ? 32 : 24, dt) : 0
    if (!planting && pivot.weight < 0.002) pivot.weight = 0
    if (planting) pivot.phase = (pivot.phase + Math.max(2.5 * dt, Math.abs(turn) * dt / 2.25)) % 1
    weight = damp(weight, planting ? 0 : smoothstep(speed, 0.05, 2.15), state === 'start' ? 21 : 18, dt)
    run = damp(run, planting ? 0 : smoothstep(speed, 2.65, 5.45), 13, dt)
    lean = damp(lean, clamp(turn * 0.035, -0.16, 0.16) * weight, 9, dt)
    // 按实际前进速度的变化转移重心，头部反向补偿。起跳和落座各自控制前倾。
    const acceleration = dt && !jump && !rest ? (speed - previousSpeed) / dt : 0
    pitch = damp(pitch, clamp(acceleration * 0.006, -0.11, 0.13), 12, dt)
    previousSpeed = speed
    if (weight < 0.001 && speed < 0.05 && !pivot.weight) phase = 0.23
    const stride = lerp(1.72, 3.2, run)
    const progress = jump?.progress ?? 0
    const inAir = jump?.stage === 'flight'
    if (inAir && !flying) air.lead = Math.cos((phase + 0.12) * tau) >= 0 ? 1 : -1
    // 起跳后暂缓步态时钟，在双脚收起时把步相对到下一次着地。
    air.align = inAir && progress >= 0.45
    air.blend = inAir ? smoothstep(progress, 0, 0.26) * (1 - smoothstep(progress, 0.68, 1)) : 0
    air.tuck = inAir ? Math.sin(Math.PI * progress) : 0
    drive = inAir ? smoothstep(progress, 0, 0.24) * (1 - smoothstep(progress, 0.48, 1)) : 0
    crouch = 0
    if (jump && !inAir) {
      const lowest = jump.stage === 'gather' ? 0.57 : 0.32
      crouch = smoothstep(progress, 0, lowest) * (1 - smoothstep(progress, lowest, 1))
    }
    const travel = inAir || flying || planting ? 0 : dt * speed
    flying = inAir
    const next = phase + travel / stride
    const contact = Math.floor(2 * next) !== Math.floor(2 * phase)
    phase = air.align ? (air.lead === 1 ? 0 : 0.5) : next % 1
    const angle = phase * tau
    // 飞行中按抬膝侧带动肩髋，避免对齐落脚相位时上身突然反转。
    const sway = Math.sin(angle) * weight * (1 - air.blend)
    const twist = lerp(Math.cos(angle + run * 0.34), 0.78 * air.lead, air.blend) * weight
    const breath = Math.sin(time * 2.3) * (1 - weight)
    // 走路在越过支撑脚时最高，跑步在触地承重时最低。
    const walkY = 0.897 - 0.038 * Math.cos(2 * angle - 0.37)
    const runY = 0.855 - 0.039 * Math.cos(2 * angle - 1.65)
    const standing = lerp(0.941, lerp(walkY, runY, run), weight)
    const compression = crouch * (0.132 - 0.028 * weight - 0.032 * run) * (jump?.stage === 'land' ? 1.15 : 1)
    hips.position.set(sway * lerp(0.027, 0.012, run),
      lerp(standing, 0.91, air.blend) - compression, 0.012 - 0.05 * crouch).divideScalar(scale)
    hips.rotation.set(0, -twist * lerp(0.115, 0.16, run), 0.042 * sway)
    chest.rotation.set(
      0.034 + 0.042 * weight + 0.17 * run + 0.011 * breath + weight * 0.017 * Math.sin(2 * angle) * (1 - air.blend),
      twist * lerp(0.225, 0.34, run),
      -0.068 * sway - lean, 'YXZ',
    )
    const idle = (1 - weight) * (1 - air.blend) * (1 - Math.abs(lead))
    const glance = smoothstep(Math.sin(time * 0.79), 0.06, 0.88) * Math.sin(time * 1.21)
    head.rotation.set(-0.02 - 0.16 * run + 0.029 * idle * Math.sin(time * 1.54),
      -0.09 * twist + idle * (0.057 * Math.sin(time * 0.87) + 0.25 * glance) + lean,
      0.022 * sway + 0.72 * lean - 0.029 * idle * glance)
    chest.rotation.x += 0.34 * crouch + 0.078 * air.blend + pitch
    head.rotation.x -= 0.23 * crouch + 0.047 * air.blend + 0.78 * pitch
    // Look ahead of the chest. Hips lag behind the turn and transfer
    // weight over the foot that stays down during a change of direction.
    hips.rotation.y -= 0.13 * lead
    chest.rotation.y += 0.33 * lead
    head.rotation.y += 0.4 * lead
    hips.position.x += 0.021 * Math.sin(tau * pivot.phase) * pivot.weight / scale
    hips.position.y -= 0.058 * pivot.weight / scale
    const seat = rest?.amount ?? 0
    if (seat && rest) {
      // Solve the knees to the same shoe contacts as the standing pose.
      // The extra lean is transient, as weight passes over the feet.
      hips.position.y = lerp(hips.position.y, (rest.height + 0.116) / scale, seat)
      hips.position.z = lerp(hips.position.z, 0.075 / scale, seat)
      chest.rotation.x += seat * 0.138 + 0.24 * Math.sin(seat * Math.PI)
      head.rotation.x -= seat * 0.123
    }
    left.pose(phase, run, weight, stride, travel, air, seat, pivot, dt)
    right.pose((phase + 0.5) % 1, run, weight, stride, travel, air, seat, pivot, dt)
    arm(5, 1, angle)
    arm(9, -1, angle)
    if (seat) {
      for (const i of [5, 9]) {
        const side = i === 5 ? 1 : -1
        // Rest the forearms above the lap, behind the table edge.
        bones[i].quaternion.slerp(elbow.setFromEuler(angles.set(0.56, 0, -side * 0.51, 'XZY')), seat)
        bones[i + 1].quaternion.slerp(elbow.setFromEuler(angles.set(-0.62, 0, -side * 1.04, 'XYZ')), seat)
      }
    }
    if (!jump && contact && weight > 0.3) return run > 0.5 ? 'run' : 'walk'
  }
  return Object.assign(animate, { resetTurn })
}
