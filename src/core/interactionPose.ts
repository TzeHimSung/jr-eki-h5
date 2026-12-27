import { type Bone, MathUtils, Quaternion, Vector3 } from 'three'

// The fitted crowd rig ends at the forearm. Use the same point in its
// bind frame both to aim the hand and to attach a carried item.
export function palmOffset(out: Vector3, side: number) {
  return out.set(1.53 * side, -1.71, 2.35)
}

// One synchronous pose at a time, including when the worker reuses a rig.
const aim = new Vector3(), elbow = new Vector3(), bind = new Vector3()
const upper = new Quaternion(), lower = new Quaternion()
const { clamp, smoothstep } = MathUtils

// All targets are in the chest's local space, in model units (~10 cm).
function reach(bones: Bone[], side: number, x: number, y: number, z: number, weight: number) {
  const i = side > 0 ? 5 : 9
  const shoulder = bones[i], forearm = bones[i + 1]
  const a = forearm.position.length(), b = palmOffset(bind, side).length()
  aim.set(x, y, z).sub(shoulder.position)
  const d = clamp(aim.length(), Math.abs(a - b) + 0.1, a + b - 0.03)
  aim.normalize()
  // The elbow lies on the intersection circle of the two reach spheres.
  // Project an outward/downward pole onto that plane to pick a stable bend.
  const along = (a * a + d * d - b * b) / (2 * d)
  elbow.set(0.58 * side, -1, -0.35)
  elbow.addScaledVector(aim, -elbow.dot(aim)).setLength(Math.sqrt(a * a - along * along))
  elbow.addScaledVector(aim, along)
  aim.multiplyScalar(d).sub(elbow).normalize()
  upper.setFromUnitVectors(bind.copy(forearm.position).normalize(), elbow.normalize())
  aim.applyQuaternion(lower.copy(upper).invert())
  lower.setFromUnitVectors(palmOffset(bind, side).normalize(), aim)
  shoulder.quaternion.slerp(upper, weight)
  forearm.quaternion.slerp(lower, weight)
}

// Layer over a fresh actorPose. No persistent per-rig state: a different
// person may occupy this rig after a distance or camera change.
export function interactionPose(
  bones: Bone[], gear: number, time: number, seed: number,
  gazeYaw: number, gazePitch: number, speaking: number, listening: number, inGroup = false,
) {
  const chest = bones[1].rotation, head = bones[2].rotation
  const social = Math.min(1, speaking + listening)
  const yaw = clamp(gazeYaw, -1.05, 1.05), pitch = clamp(gazePitch, -0.48, 0.48)
  const t = time + seed * 1.618
  if (gear === 3) {
    // Keep the device in front of the sternum. Lower it to address a partner.
    const glance = 1 - social
    reach(bones, 1, 1.02 + 0.09 * Math.sin(1.2 * t), 0.25 + glance + 0.09 * Math.sin(2.2 * t), 3.62, 1)
    head.x = -0.025 + 0.54 * glance
    head.y = 0.25 * glance
  }
  chest.y += 0.21 * yaw
  head.y += 0.79 * yaw
  head.x += pitch
  if (inGroup) {
    // Start the gesture from the person's own resting posture. The pole
    // of each bent arm stays outside the coat, even during a speaker change.
    const shift = 0.036 * Math.sin(1.12 * t) + (seed % 2 ? 0.026 : -0.026)
    chest.z += shift
    head.z -= 0.7 * shift
    chest.y += 0.042 * Math.sin(0.78 * t)
    const rest = 0.91 + 0.08 * Math.sin(0.8 * t)
    if (seed % 4 === 0) {
      reach(bones, 1, 0.23, -0.91, 2.42, rest)
      reach(bones, -1, -0.25, -1.13, 2.23, rest)
    } else if (seed % 4 === 1) {
      reach(bones, 1, 1.26, 1.36, 2.03, rest)
    } else if (seed % 4 === 2) {
      reach(bones, -1, -2.22, -1.6, 0.93, rest)
    }
  }
  if (gear >= 5 && social < 1) {
    // Staff periodically indicate the counter, with staggered timing.
    const offer = smoothstep(Math.sin(0.92 * t), 0.24, 0.94)
    reach(bones, 1, 2.3 + 0.85 * offer, 0.15 + 1.9 * offer, 3.2 + 0.88 * offer, 1 - social)
  }
  if (listening > 0) {
    const nod = smoothstep(Math.sin(2.4 * t), 0.15, 1) * (0.5 + 0.5 * Math.cos(10 * t))
    head.x += 0.145 * listening * nod
    head.z += 0.052 * listening * Math.sin(1.47 * t)
  }
  if (speaking > 0) {
    // Only gesture with a free hand. Most of the stroke is in the
    // forearm, with a slower lateral sweep towards the listener.
    const side = (gear >= 1 && gear <= 3) || seed % 2 ? -1 : 1
    const sweep = Math.sin(2.1 * t)
    const beat = 0.5 + 0.5 * Math.sin(5.2 * t + sweep)
    chest.x += speaking * (0.02 + 0.027 * beat)
    head.x -= 0.045 * speaking * beat
    const emphasis = inGroup ? 0.65 * Math.sin(1.32 * t) : 0
    reach(bones, side, side * (2.18 + 0.38 * sweep + emphasis) + 0.6 * yaw,
      0.16 + beat + 0.25 * sweep - emphasis, 3.52 + 0.67 * beat, speaking)
  }
}
