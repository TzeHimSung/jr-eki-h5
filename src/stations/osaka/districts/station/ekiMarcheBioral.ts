import type { Group } from 'three'
import { glass, glow, steel } from '../../../../core/art.ts'
import { Shop, glaze, plaque, terminal, wood } from '../interiors/interiorArt.ts'
import { bioralCase, bioralTill } from './ekiMarcheLayout.ts'

const side = Math.PI / 2
const charcoal = 0x282725,
  ash = 0xbf915d,
  cream = 0xfff9e7,
  metal = 0xc6c7c4
const packets = [0xb28246, 0x507342, 0xf6dfbf, 0x8e4b37, 0x998343, 0xc77146]
const aisleTags = [
  plaque('有機野菜', 'PRODUCE', '#eef1e1', '#45582d', 115, 51),
  plaque('お惣菜', 'DELI', '#eee6d3', '#32261c', 115, 51),
  plaque('飲料', 'DRINKS', '#eff2eb', '#2b4946', 115, 51),
  plaque('食品', 'GROCERY', '#bea572', '#312f29', 115, 51),
  plaque('ベーカリー', 'BAKERY', '#f9ecd4', '#6a482c', 115, 51),
]
const sell = plaque('お会計', 'CHECKOUT', '#212624', '#fff7e8', 233, 86)

function paperTray(p: Shop, x: number, y: number, z: number, n: number) {
  p.block(x, y + 0.021, z, 0.267, 0.043, 0.208, charcoal, glaze)
  p.block(x - 0.059, y + 0.074, z, 0.127, 0.081, 0.176, cream)
  p.block(x + 0.054, y + 0.062, z - 0.036, 0.099, 0.072, 0.081, packets[n % 6])
  p.oval(x + 0.064, y + 0.081, z + 0.05, 0.086, 0.078, 0.083, n % 2 ? 0xb76134 : 0x68873e)
  p.block(x, y + 0.125, z, 0.263, 0.018, 0.205, 0xb6dddb, glass)
  p.block(x, y + 0.132, z, 0.041, 0.017, 0.214, 0xf3e6c4)
}

function freezers(b: Shop, x: number, z: number, yaw: number, west: boolean) {
  const p = b.at({ x, z, yaw }),
    width = 11.2
  // Keep opaque metal backs and ducts behind the stock. The clear doors
  // sit between the aisle and real shelves, never over a flat billboard.
  p.block(0, 0.144, -0.216, width, 0.245, 0.435, charcoal, steel)
  p.block(0, 1.989, -0.21, width, 0.063, 0.422, charcoal, steel)
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) * 1.333
    const kind = west ? (i < 3 ? 0 : 1) : i < 3 ? 2 : i < 5 ? 3 : 4
    p.block(u, 1.115, -0.441, 1.328, 1.669, 0.048, 0x4e463a)
    for (let j = 0; j < 5; j++) {
      const y = 0.327 + j * 0.328
      p.block(u, y - 0.034, -0.234, 1.326, 0.044, 0.35, metal, steel)
      p.block(u, y - 0.04, -0.053, 1.328, 0.055, 0.021, charcoal)
      p.stamp(aisleTags[kind], u, y - 0.041, -0.037, 0.168, 0.059)
      for (let k = 0; k < 5; k++) {
        const a = u + (k - 2) * 0.236
        const tone = packets[(i + j + k) % packets.length]
        if (kind === 0) {
          p.block(a, y + 0.042, -0.19, 0.221, 0.079, 0.212, ash, wood)
          p.oval(a, y + 0.156, -0.192, 0.187, 0.172, 0.151, k % 2 ? 0x89a259 : 0x658334)
          p.oval(a + 0.046, y + 0.198, -0.161, 0.071, 0.163, 0.086, 0xafb86a)
        } else if (kind === 1) {
          p.block(a, y + 0.039, -0.199, 0.22, 0.067, 0.202, i % 2 ? 0x574c3f : 0x7e6738)
          p.soft(a, y + 0.108, -0.188, 0.197, 0.107, 0.179, tone)
          p.block(a, y + 0.067, -0.091, 0.067, 0.107, 0.018, cream)
        } else if (kind === 2) {
          p.round(a, y + 0.116, -0.178, 0.142, 0.209, tone, glaze)
          p.round(a, y + 0.239, -0.178, 0.078, 0.06, cream, steel)
          p.block(a, y + 0.099, -0.107, 0.087, 0.053, 0.012, cream)
        } else if (kind === 3) {
          p.block(a, y + 0.106, -0.17, 0.188, 0.198, 0.178, tone)
          p.block(a, y + 0.144, -0.071, 0.109, 0.081, 0.015, cream)
        } else {
          p.oval(a, y + 0.071, -0.177, 0.201, 0.129, 0.213, k % 2 ? 0xbc7d37 : 0xe2ae6f)
          p.oval(a, y + 0.139, -0.177, 0.118, 0.025, 0.043, 0xf4c689)
        }
      }
    }
    p.block(u, 1.917, -0.111, 1.276, 0.034, 0.123, 0xfff4d2, glow)
    p.block(u, 1.121, -0.017, 1.307, 1.717, 0.022, 0xc1dce0, glass)
    p.block(u + 0.625, 1.122, 0.008, 0.029, 1.758, 0.082, metal, steel)
    p.block(u + 0.547, 1.072, 0.02, 0.031, 0.419, 0.063, charcoal, steel)
  }
  for (const s of [-1, 1]) p.block(s * 5.461, 1.116, -0.225, 0.256, 1.729, 0.462, 0x413427, wood)
}

export function bioralInterior(group: Group) {
  const b = new Shop(group)
  freezers(b, -63.827, 17.4, side, true)
  freezers(b, -50.369, 17.6, -side, false)
  const stand = b.at(bioralCase),
    w = bioralCase.w,
    d = bioralCase.d
  stand.block(0, 0.496, 0, w - 0.027, 0.952, d - 0.048, 0x42362c, wood)
  stand.block(0, 0.987, 0, w - 0.011, 0.05, d - 0.036, cream)
  for (const s of [-1, 1]) {
    for (let j = -4; j <= 4; j++) paperTray(stand, 0.323 * j, 1.016, s * 0.247, j + 6)
    stand.block(0, 1.147, s * (d / 2 - 0.032), w - 0.063, 0.257, 0.023, 0xc8e0dd, glass)
    stand.stamp(aisleTags[1], 0, 0.673, s * (d / 2 - 0.016), 1.012, 0.309, s === 1 ? 0 : Math.PI)
    stand.block(s * (w / 2 - 0.034), 1.145, 0, 0.033, 0.258, d - 0.083, metal, steel)
  }
  stand.block(0, 1.277, 0, w - 0.026, 0.028, d - 0.045, 0xe0ece7, glass)

  const f = b.at(bioralTill),
    u = bioralTill.w
  f.block(0, 0.523, 0.493, u - 0.035, 0.983, 0.629, ash, wood)
  f.block(0, 1.013, 0.493, u, 0.065, 0.674, 0xebe4d9)
  f.block(0, 0.881, 0.811, u - 0.151, 0.026, 0.049, 0xffebaf, glow)
  f.block(0, 0.179, 0.819, u - 0.088, 0.211, 0.012, 0x3e332a)
  f.stamp(sell, 0, 0.551, 0.82, 1.036, 0.359)
  terminal(f, -0.607, 1.051, 0.597, sell)
  f.block(0.63, 1.137, 0.482, 0.373, 0.166, 0.225, metal, steel)
  f.block(0.63, 1.218, 0.516, 0.219, 0.015, 0.095, charcoal, steel)
  f.block(0, 0.381, -0.694, u - 0.048, 0.718, 0.244, 0x4f4334, wood)
  f.block(0, 2.317, 0.476, 1.823, 0.495, 0.118, charcoal, steel)
  f.stamp(sell, 0, 2.318, 0.541, 1.677, 0.434)
  for (const s of [-1, 1]) f.block(s * 0.719, 3.128, 0.476, 0.021, 1.125, 0.021, metal, steel)
  return b.compile()
}
