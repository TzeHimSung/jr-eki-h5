import type { Group } from 'three'
import { Batch, glow, railing, steel, steelGray, warm } from '../../../core/art.ts'
import { prayerLanding, prayerPier, steps59 } from './southCornerStairs.ts'

// The return beside the prayer roof is open to the street. Keep the
// glass at handrail height and leave the east edge clear of the top tread.
export function southCornerStairsArt(parent: Group) {
  const b = new Batch(parent)
  const { x0, x1, z0, z1, y } = prayerLanding
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2
  const width = x1 - x0, depth = z1 - z0
  const pier = prayerPier, baseZ = (pier.z0 + pier.z1) / 2
  const pierWidth = pier.x1 - pier.x0, pierDepth = pier.z1 - pier.z0
  const fascia = 0x545d64, satin = 0xc7cbc9
  b.block(x, pier.height! / 2, baseZ, pierWidth, pier.height!, pierDepth, 0xb6b4ad)
  for (const h of [0.18, 1.23, 2.36, 3.49, 4.62, 5.26])
    b.block(x, h, baseZ, pierWidth + 0.013, h < 0.2 ? 0.36 : 0.022, pierDepth + 0.013, fascia, steel)
  b.block(x, y - 0.35, z, width, 0.64, depth, 0xbdbcb8)
  b.block(x, y - 0.67, baseZ, width - 0.24, 0.25, 0.58, fascia, steel)
  for (const edge of [x0, x1]) {
    b.block(edge, y - 0.345, z, 0.083, 0.638, depth, satin, steel)
    b.block(edge, y - 0.507, z, 0.094, 0.041, depth, fascia, steel)
    b.block(edge + Math.sign(x - edge) * 0.23, y - 0.679, z, 0.088, 0.033, depth - 0.31, warm, glow)
  }
  b.block(x, y - 0.345, z1 + 0.021, width + 0.082, 0.638, 0.055, satin, steel)
  const north = z0 + 0.12
  const mouth = steps59.to.z - steps59.w
  railing(b, x0, y, north, x0, z1)
  railing(b, x0 + 0.056, y, z1, x1, z1)
  railing(b, x1, y, north, x1, mouth)
  b.pipe(x0, y + 0.78, z1 - 0.039, x1, y + 0.78, z1 - 0.039, 0.039, steelGray, steel)
  b.finish()
}
