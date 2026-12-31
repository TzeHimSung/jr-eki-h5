import type { Batch } from '../../../../core/art.ts'
import { localPoint } from '../../../../core/world.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

export function tactile(b: Batch, x: number, z: number, X: number, Z: number, y = 0) {
  const angle = Math.atan2(X - x, Z - z),
    len = Math.hypot(X - x, Z - z)
  const { tactilePbr } = jrPbr()
  b.block((x + X) / 2, y + 0.02, (z + Z) / 2, 0.337, 0.018, len, 0xf1f432, tactilePbr, angle)
  for (let k = -2; k <= 2; k++) {
    const [u, v] = localPoint(x, z, angle, k * 0.066, len / 2)
    b.block(u, y + 0.034, v, 0.026, 0.014, len - 0.028, 0xffff58, tactilePbr, angle)
  }
}
