import type { Point, Rect } from '../../../../core/world.ts'

// Centre, width and depth of the raised beds. Keep the lawn spines,
// diagonals to the transit stops and the stair opening clear.
export const beds = [
  [-244, -255, 4, 15],
  [-130, -132, 8, 5],
  [-104, -137, 8, 5],
  [-215, -248, 7, 3],
]
export const parkBenches: Point[] = [
  [-150, -275],
  [-100, -275],
  [-100, -172],
]
export const lanterns: Point[] = [
  [-183, -324],
  [-183, -273],
  [-183, -121],
  [-245, -278],
  [-153, -298],
  [-58, -114],
]
export const guides: Point[] = [
  [-36, -124],
  [-70, -160],
  [-161, -130],
  [-106, -266],
]
const base = (x: number, z: number, w: number, d: number): Rect => ({
  x0: x - w / 2,
  z0: z - d / 2,
  x1: x + w / 2,
  z1: z + d / 2,
  y: 0,
})
export const northFixtures: Rect[] = [
  ...beds.map(([x, z, w, d]) => base(x, z, w, d)),
  ...lanterns.map(([x, z]) => base(x, z, 0.34, 0.34)),
  ...guides.map(([x, z]) => base(x, z, 1.48, 0.28)),
]
