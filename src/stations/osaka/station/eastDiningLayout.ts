import type { Rect, Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { customerArea, encloseSeats, diningArea } from './diningLayout.ts'

export const eastDiningPlan = floorplan()
export const eastDiningBounds: Rect = { x0:53.01, x1:61.797, z0:15.916, z1:42.214, y:0 }
const { x0, x1, z0, z1 } = eastDiningBounds
const west = -Math.PI/2
export const goemon = diningArea(eastDiningPlan, 'centralGoemon', 0)
export const piccolo = diningArea(eastDiningPlan, 'centralPiccolo', 0)
export const eastDiningDoors = [
  { id:goemon.id, x:53.45, y:0, z:27.45, yaw:west, width:1.87, height:2.43, trim:0x5a5147, stripe:0xad3725 },
  // Retract left, not through the neighbouring takeaway window.
  { id:piccolo.id, x:53.45, y:0, z:33.86, yaw:west, width:1.92, height:2.43, trim:0x634731, stripe:0xe4d1ac, pocket:-1 },
] as const
const [pasta, curry] = eastDiningDoors
const room = (x0:number, x1:number, z0:number, z1:number) => ({ x0, x1, z0, z1, y:0 })
function solid(x0:number, x1:number, z0:number, z1:number, height=4.17) {
  const r = { ...room(x0, x1, z0, z1), height }
  eastDiningPlan.fixtures.push(r)
  return r
}

// Daily Service Net 1F, unpaid side. Looking east from the passage, the
// cake counter is on the left, then Goemon's display and its entrance.
export const eastDiningBack = solid(61.62, x1, z0, z1)
const rear = eastDiningBack.x0
export const delicius = solid(x0, rear, z0, 19.93)
export const northPartition = solid(x0, rear, delicius.z1, 20.11)
export const middlePartition = solid(x0, rear, 30.016, 30.18)
export const southPartition = solid(x0, rear, 42.042, z1)
export const pastaDisplay = solid(x0, 54.104, northPartition.z1, 24.312)
export const pastaLeft = solid(x0, pastaDisplay.x1, pastaDisplay.z1, pasta.z-pasta.width/2)
export const pastaRight = solid(x0, pasta.x, pasta.z+pasta.width/2, middlePartition.z0)
export const pastaTill = solid(55.45, 57.52, 28.63, middlePartition.z0, 1.33)
export const curryLeft = solid(x0, curry.x, middlePartition.z1, curry.z-curry.width/2)
export const curryWindow = solid(x0, 55.37, curry.z+curry.width/2, 36.32)
export const curryRight = solid(x0, curry.x, curryWindow.z1, southPartition.z0)
export const curryKitchen = solid(curry.x, rear, middlePartition.z1, 31.69, 1.37)

// The photographs locate the long bars and the groups of facing seats;
// individual pitches and table positions are fitted to the shared aisles.
goemon.table(57.852, 20.69, 'counter', 9, 0, 1, 0.727)
goemon.table(59.40, 29.41, 'counter', 6, Math.PI, 1, 0.612)
for (const z of [23.72, 25.73]) {
  goemon.table(54.504, z, 'table')
  for (const x of [56.88, 59.52]) goemon.table(x, z, 'table', 4, 0, 1, 0.624)
}
piccolo.table(57.62, curryKitchen.z1+0.566, 'counter', 12, 0, 1, 0.602)
for (const [i,z] of [36.66, 38.715, 40.71].entries()) {
  // Keep the near-left pair of tables out of the takeaway work area.
  if (i) {
    piccolo.table(53.837, z, 'table')
    piccolo.table(56.216, z, 'table', 4, 0, 1, 0.619)
  }
  piccolo.table(58.845, z, 'table', 4, 0, 1, 0.619)
  piccolo.table(61.218, z, 'table', 2, 0, -1)
}
encloseSeats(goemon.seats, room(pasta.x, rear, northPartition.z1, middlePartition.z0))
encloseSeats(piccolo.seats, room(curry.x, rear, middlePartition.z1, southPartition.z0))
export const eastDiningSeats = [...goemon.seats, ...piccolo.seats]
export const eastDiningStaff: (Spawn & { role:'food' })[] = [
  { x:54.42, y:0, z:16.89, yaw:west, role:'food' },
  { x:56.51, y:0, z:29.59, yaw:Math.PI, role:'food' },
  { x:54.44, y:0, z:35.58, yaw:west, role:'food' },
  { x:56.04, y:0, z:31.14, yaw:0, role:'food' },
  { x:59.38, y:0, z:31.14, yaw:0, role:'food' },
]

const g = eastDiningPlan.at()
g.pin(0, 52.008, 17.96, 'centralDelicius', 'mall', 'Delicius 大阪店 · 芝士蛋糕', 'Delicius Osaka · Cake Counter',
  'デリチュース 大阪店', '中央商业厅东侧的双段弧面蛋糕柜，沿通道购买。',
  'Two curved pastry cases facing the passage, immediately north of Goemon.',
  { arrival:[room(51.24, 52.92, 16.19, 19.7)], aliases:['Delicius','デリチュース','デリチュース大阪店','芝士蛋糕','cheesecake'] })
g.pin(0, 56.47, 27.89, 'centralGoemonCheckout', 'mall', '五右卫门 · 收银台', 'Goemon · Checkout',
  '洋麺屋五右衛門 レジ', '进店靠右，黄色木饰柜台前。', 'At the yellow counter on the right after entering Goemon.',
  { arrival:[room(pastaTill.x0, pastaTill.x1, 27.56, pastaTill.z0-0.01)],
    aliases:['Goemon checkout','五右衛門 レジ','五右卫门收银台'] })
g.pin(0, 54.86, pasta.z, goemon.id, 'mall', '洋面屋五右卫门 · 大阪站店', 'Yomenya Goemon · Osaka Station',
  '洋麺屋大阪駅店', '通道东侧、红色样品橱窗右边的蓝色招牌下。内有木质吧台与对座。',
  'Japanese spaghetti restaurant under the blue sign to the right of the red display case.',
  { arrival:[customerArea(eastDiningPlan, room(pasta.x+0.12, rear, northPartition.z1, middlePartition.z0))],
    aliases:['Goemon','洋麺屋五右衛門','五右衛門','五右卫门','五右卫门意面','Yomenya Goemon'] })
g.pin(0, 54.85, curry.z, piccolo.id, 'mall', '皮科洛咖喱 · JR 大阪站店', 'Piccolo Curry · JR Osaka Station',
  'ピッコロカリー JR大阪駅店', '外带柜左侧的玻璃门内。左侧是长吧台，右侧是小桌席。',
  'Glass entrance left of the takeaway window. The long counter is on the left, paired tables on the right.',
  { arrival:[customerArea(eastDiningPlan, room(curry.x+0.12, rear, middlePartition.z1, southPartition.z0))],
    aliases:['Piccolo','Piccolo Curry','ピッコロ','ピッコロJR大阪駅店','ピッコロ JR大阪駅店','ピッコロカリー','皮科洛咖喱'] })
g.pin(0, 52.004, 35.59, 'centralPiccoloTakeout', 'mall', '皮科洛咖喱 · 外带柜', 'Piccolo Curry · Takeout Window',
  'ピッコロ テイクアウト', '玻璃门右边亮着 TAKE OUT 灯牌的临街柜台。', 'Under the TAKE OUT sign to the right of the entrance.',
  { arrival:[room(51.3, 52.92, curryWindow.z0+0.05, curryWindow.z1-0.05)],
    aliases:['Piccolo takeout','Piccolo takeaway','ピッコロ お持ち帰り','皮科洛外带'] })

export const eastDiningViews = [
  ['central-delicius', 49.385, 0, 17.446, 53.94, 18.062, -0.034, 1.74],
  ['central-goemon-front', 48.161, 0, 29.407, 53.71, 24.91, -0.082, 2.16],
  ['central-goemon-checkout', 54.39, 0, 27.32, 56.42, 28.96, 0.054, 1.22],
  ['central-goemon-room', 55.576, 0, 24.36, 58.716, 20.96, 0.077, 1.319],
  ['central-goemon-out', 59.646, 0, 27.629, 53.18, 27.32, 0.012, 1.53],
  ['central-piccolo-front', 49.639, 0, 36.136, 53.44, 34.387, -0.121, 1.926],
  ['central-piccolo-counter', 54.46, 0, 33.966, 60.906, 34.034, 0.046, 1.014],
  ['central-piccolo-out', 60.266, 0, 34.404, 53.013, 33.924, 0.044, 1.21],
] as const
