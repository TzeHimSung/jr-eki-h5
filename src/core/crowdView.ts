import type { Pos } from './world.ts'

const shoulderHeight = 1.38,
  radius = 0.31,
  height = 1.95,
  fade = 0.2
const epsilon = 1e-10 // Keep exact tangencies stable in world coordinates.

// Clamp the nearest point in plan to the part of the arm between shoes
// and head. Testing only the projected centre misses rims on steep flights.
function intersects(foot: Pos, eye: Pos, other: Pos, t: number, pad: number) {
  const shoulder = foot.y + shoulderHeight
  const low = other.y - pad,
    high = other.y + height + pad
  if (Math.max(shoulder, eye.y) < low || Math.min(shoulder, eye.y) > high) return false
  const dy = eye.y - shoulder
  const y = shoulder + dy * t
  if (y < low) t = (low - shoulder) / dy
  if (y > high) t = (high - shoulder) / dy
  const x = foot.x - other.x + (eye.x - foot.x) * t
  const z = foot.z - other.z + (eye.z - foot.z) * t
  return x * x + z * z <= (radius + pad) ** 2
}

export function shoulderVisibility(foot: Pos, eye: Pos, other: Pos): number {
  const dx = eye.x - foot.x,
    dz = eye.z - foot.z
  const span = dx * dx + dz * dz
  if (span + (eye.y - (foot.y + shoulderHeight)) ** 2 <= 1.04 ** 2) return 1
  const dot = (other.x - foot.x) * dx + (other.z - foot.z) * dz
  const t = span ? Math.max(0, Math.min(1, dot / span)) : 0
  if (!intersects(foot, eye, other, t, fade - epsilon)) return 1
  if (intersects(foot, eye, other, t, epsilon)) return 0

  // Only a grazing body reaches here. Grow the cylinder equally at its
  // sides and flat ends so a shallow view also fades over the crown.
  let lo = 0,
    hi = 1
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2
    if (intersects(foot, eye, other, t, mid * fade + epsilon)) hi = mid
    else lo = mid
  }
  return hi * hi * (3 - 2 * hi)
}
