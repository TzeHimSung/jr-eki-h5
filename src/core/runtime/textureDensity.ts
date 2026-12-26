import * as T from 'three'

// Compare the projected bounding diameter to the long edge of a whole sign.
// Leave a 4 m margin for the next check and require extra headroom before
// dropping a level. Atlas subrects and repeating materials are not eligible.
export function projectedMip(
  bounds: readonly T.Sphere[],
  eye: T.Vector3,
  focalPixels: number,
  longEdge: number,
  current: number,
  boom = 0,
) {
  if (!bounds.length) return 0
  let ratio = 0
  for (const { center, radius } of bounds) {
    const range = eye.distanceTo(center) - radius - 4 - boom
    if (range <= 0 || radius <= 0) return 0
    ratio = Math.max(ratio, (2 * radius * focalPixels) / (range * longEdge))
    if (ratio > 0.42) return 0
  }
  if (ratio < (current >= 2 ? 0.21 : 0.15)) return 2
  if (ratio < (current >= 1 ? 0.42 : 0.3)) return 1
  return 0
}
