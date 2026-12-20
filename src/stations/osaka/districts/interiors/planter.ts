import { Batch, glow, random, solid, steel } from '../../../../core/art.ts'
import { localPoint } from '../../../../core/world.ts'
import type { greeneryKit } from '../umekita/parkFlora.ts'

// Use the same botanicals on terrace planters and street verges. Geometry
// stays instanced even along the stepped and oblique parts of the podium.
export function planter(
  b: Batch,
  plants: ReturnType<typeof greeneryKit>,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  yaw: number,
  seed: number,
  tree = 0.47,
  lit = 0,
) {
  const randomize = random(5861 + seed * 45)
  const { mat, trees, lights, lightMat, grass, shrubbery } = plants
  b.block(x, y + 0.207, z, width - 0.19, 0.408, depth - 0.16, 0x37383b, steel, yaw)
  b.block(x, y + 0.312, z, width, 0.451, depth, 0xaba794, solid, yaw)
  b.block(x, y + 0.552, z, width - 0.225, 0.039, depth - 0.156, 0x302b22, solid, yaw)
  for (const d of [-1, 1]) {
    const [a, c] = localPoint(x, z, yaw, 0, (depth * 0.5 - 0.02) * d)
    b.block(a, y + 0.493, c, width, 0.123, 0.14, 0xcac8be, solid, yaw)
    b.block(a, y + 0.104, c, width - 0.12, 0.026, 0.051, 0xe7b378, glow, yaw)
  }
  if (tree > 0) {
    const count = Math.max(1, Math.floor(width / 5.5))
    for (let i = 0; i < count; i++) {
      const [u, v] = localPoint(x, z, yaw, ((i + 0.5) / count - 0.5) * width, (randomize() - 0.5) * 0.29)
      const s = tree * (0.83 + 0.28 * randomize())
      const kind = i % 3 === 1 ? 3 : 0
      const treeYaw = randomize() * 6
      b.block(u, y + 0.556, v, s, s, s, 0xf7ffcf, mat, treeYaw, 0, 0, trees[kind])
      if (lit) b.block(u, y + 0.556, v, s, s, s, lit, lightMat, treeYaw, 0, 0, lights[kind])
      b.pipe(u + 0.21, y + 0.51, v, u, y + 1.91 * s + 0.53, v, 0.042, 0x795638)
      b.pipe(u - 0.21, y + 0.51, v, u, y + 1.91 * s + 0.53, v, 0.042, 0x795638)
    }
  }
  const n = Math.ceil(width * 1.88)
  for (let i = 0; i < n; i++) {
    const [u, v] = localPoint(
      x,
      z,
      yaw,
      ((i + 0.5) / n - 0.5) * (width - 0.3),
      (randomize() - 0.5) * (depth - 0.42),
    )
    const s = 0.57 + randomize() * 0.412
    const tall = i % 5 === 0
    b.block(
      u,
      y + 0.55,
      v,
      s,
      tall ? s : s * 0.79,
      s,
      tall ? 0xc5b77a : 0xb1c781,
      mat,
      randomize() * 6,
      0,
      0,
      tall ? grass : shrubbery,
    )
  }
}
