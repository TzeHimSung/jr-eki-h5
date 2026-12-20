import { floorplan } from '../../../../kit/floorplan.ts'
export const lucua = floorplan()
const east = lucua.at()

type Kind = 'fashion' | 'jewels' | 'cosmetics' | 'leather' | 'shoes' | 'cases' | 'macarons' | 'cakes'
type Bay = { x0: number; x1: number; z0: number; z1: number; name: string; kind: Kind; island: boolean }
export const lucuaBays: Bay[] = []
function bay(name: string, kind: Kind, x0: number, x1: number, island = false) {
  const [z0, z1] = island ? [-73.22, -69.52] : [-82.15, -77.49]
  lucuaBays.push({ name, kind, x0, x1, z0, z1, island })
  east.block(0, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, 3.91)
}
// West (atrium) to east (Midosuji). The two doors onto the JR
// passage separate the islands from the two escalator banks.
export const northEntry = [30.735, 34.865] as const
bay("UNITED ARROWS WOMEN'S STORE", 'fashion', 19.47, northEntry[0])
bay("UNITED ARROWS WOMEN'S STORE", 'fashion', northEntry[1], 41.32)
bay('Garland of Dew', 'jewels', 41.32, 47.97)
bay('Davines', 'cosmetics', 47.97, 55.83)
bay('IL BISONTE', 'leather', 55.83, 79.32)
bay('ARTIDA OUD', 'jewels', 79.32, 85.67)
bay('CONVERSE TOKYO', 'shoes', 85.67, 107.88)
bay('ajew / A SCENE', 'cases', 51.08, 60.51, true)
bay('LADURÉE', 'macarons', 60.51, 70.33, true)
bay('Daniel', 'cakes', 74.81, 80.26, true)

east.stairs(0, 34.26, -71.41, 45.86, -71.41, 1.714, 'pair')
east.stairs(0, 94.31, -71.41, 82.71, -71.41, 1.714, 'pair')
east.pin(
  0,
  72.53,
  -75.44,
  'lucua1',
  'mall',
  'LUCUA 东馆 1F',
  'LUCUA East 1F',
  'ルクア 1F',
  '中央北口与御堂筋北口之间的一楼店铺街。甜点柜旁的通道通向车站，两端的扶梯可到二楼。',
  'The shopping aisle between Central North and Midosuji North. The openings by the sweets counters lead to JR, and both escalator banks go to 2F.',
)
east.lane(0, 22.62, -75.746, 106.51, -75.746, 13)
east.lane(6, 23.59, -74.93, 96.84, -74.93, 11)

// The JR passage runs along the south face, not inside the lease line.
export const entranceZ = -69.52
export const entryGlass = [
  [19.47, 22.56],
  [28.21, 46.18],
  [80.26, 107.88],
] as const
export const lucuaDoors = [
  [22.56, 28.21],
  [46.18, 51.08],
  [70.33, 74.81],
] as const
for (const [a, b] of entryGlass) east.block(0, (a + b) / 2, entranceZ, b - a, 0.256, 0, 4.014)
