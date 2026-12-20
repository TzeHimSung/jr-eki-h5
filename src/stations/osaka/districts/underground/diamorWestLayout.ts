import { footprint, type Point } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { diamond } from './diamorLayout.ts'
import { cafeAxis, leftAt } from './godivaLayout.ts'

export const servicePlan = floorplan()
const g = servicePlan.at()

// Corner between the café's angled banquette wall and the southern
// branch. The locker bank is recessed into the bevel by n14330885760.
export const cocoEdge: Point[] = [
  [-27.98, 252.825],
  [-15.5, 250.192],
  [-15.187, 253.421],
  [-14.141, 256.704],
  [-24.59, 256.704],
]
export const cocoDoors = [-21.651, -18.234]
export const display = { x: -21.425, z: 254.495, width: 2.361, depth: 1.211 }
export const chinaPod = { x: -16.874, z: 254.273, r: 0.755 }
export const cocoDesk = { x: -24.017, z: 254.743, yaw: Math.PI / 2 }
export const lockerRun = { x: -26.285, z: 254.7645, yaw: Math.atan2(-3.879, 3.39) }
const north = { x: -21.028, z: cafeAxis.z - leftAt(cafeAxis.x + 21.028), yaw: Math.atan(0.211) }
const east = servicePlan.at(north)
export const bays = Array.from({ length: 5 }, (_, i) => {
  const [x, z] = east.point((i - 2) * 1.608, 0.671)
  return { x, z, yaw: north.yaw }
})
export const cocoFronts: [Point, Point][] = [
  [cocoEdge[1], cocoEdge[2]],
  [cocoEdge[2], cocoEdge[3]],
  [cocoEdge[3], [cocoDoors[1], cocoEdge[3][1]]],
  [[cocoDoors[0], cocoEdge[4][1]], cocoEdge[4]],
]
for (const [[x, z], [X, Z]] of cocoFronts)
  g.block(
    -6,
    (x + X) * 0.5,
    (z + Z) * 0.5,
    Math.hypot(X - x, Z - z) + 0.03,
    0.159,
    Math.atan2(z - Z, X - x),
    3.795,
  )
east.block(-6, 0, 0.352, 8.061, 0.713, 0, 2.854)
g.block(-6, display.x, display.z, display.width, display.depth, 0, 1.462)
servicePlan.fixtures.push({
  ...footprint(
    -6,
    Array.from(
      { length: 24 },
      (_, i): Point => [
        chinaPod.x + Math.cos((i * Math.PI) / 12) * chinaPod.r,
        chinaPod.z + Math.sin((i * Math.PI) / 12) * chinaPod.r,
      ],
    ),
  ),
  height: 1.425,
})
g.block(-6, cocoDesk.x - 0.456, cocoDesk.z, 1.398, 1.481, 0, 1.277)
const bank = servicePlan.at(lockerRun)
bank.block(-6, 0, -0.353, 5.217, 0.771, 0, 3.788)
export const rearPier = { x: -31.318, z: 247.586, width: 1.348, depth: 10.848 }
g.block(-6, rearPier.x, rearPier.z, rearPier.width, rearPier.depth, 0, 4.248)
export const serviceClerk = { x: -24.833, z: 254.681, y: -6, yaw: cocoDesk.yaw, role: 'retail' as const }

g.pin(
  -6,
  -19.084,
  254.482,
  'cocole',
  'mall',
  'CocoLe 西洋餐具',
  'CocoLe by le-noble',
  'ココール バイ ル・ノーブル',
  '圆形广场西南侧的餐具店。斜墙外是寄存柜，朝南通往休闲街和 D-33。',
  'A tableware shop southwest of the rotunda. Luggage lockers face the west passage beside the shop.',
)

// Only the public lobby is open. The private facilities terminate at
// their signed entrances; no route goes through the demolition site.
g.floor(-6, -40.864, 247.887, -33.658, 253.211, 'subway')
export const serviceColumns = [-39.968, -34.586]
for (const u of serviceColumns) g.block(-6, u, 252.034, 1.765, 1.124, 0, 3.826)
g.block(-6, -40.222, 250.038, 1.244, 2.978, 0, 2.899)
g.block(-6, -34.123, 249.461, 0.938, 3.143, 0, 3.187)
for (const x of [-38.418, -36.004]) g.block(-6, x, 248.028, 1.36, 0.286, 0, 2.912)
g.block(-6, -39.547, 250.024, 0.192, 1.916, 0, 2.872)
g.block(-6, -34.639, 249.459, 0.183, 1.916, 0, 2.872)
g.pin(
  -6,
  -37.085,
  250.31,
  'diamorWest',
  'view',
  'DIAMOR 西侧服务区',
  'Diamor West Amenities',
  '円形広場横 トイレ・授乳室・コインロッカー',
  'D-31 出口旁的公共前厅。设有无障碍洗手间和婴儿室入口，寄存柜在往圆形广场的通道旁。',
  'The lobby by D-31 serves the accessible restroom and baby room. Lockers are along the passage back to the rotunda.',
)

// The short face doubles back around the back of the D-33 structure.
// No storefront links the landing to the far side of the hoarding.
const pop = servicePlan.at(diamond)
// Close the redundant triangle behind D-33 at the return from D-31.
export const westReturn: Point[] = [[-32.016, 258.278], pop.point(-2.114, -3.086)]
servicePlan.fixtures.push({
  ...footprint(-6, [...westReturn, pop.point(-2.075, 13.126)]),
  height: 4.281,
})
// Reserve the projecting panels and handles on the public side of the return.
const [[x, z], [X, Z]] = westReturn
const returnWall = servicePlan.at({ x: (x + X) / 2, z: (z + Z) / 2, yaw: Math.PI + Math.atan2(z - Z, X - x) })
returnWall.block(-6, 0, 0.067, Math.hypot(X - x, Z - z) + 0.075, 0.207, 0, 2.628)
pop.block(-6, 0.75, -3.003, 5.855, 0.239, 0, 4.16)
pop.pin(
  -6,
  3.361,
  -5.123,
  'diamorPopup',
  'mall',
  'DIAMOR and. 快闪店',
  'Diamor and. Pop-up Shop',
  'ディアモール アンド 小さいふ。クアトロガッツ',
  '休闲街北端的限时店。场景日期为 2026 年 12 月 15 日，橱窗里是小型皮夹。',
  'The north end of Casual Street. This display follows the December 2026 compact wallet pop-up.',
)
