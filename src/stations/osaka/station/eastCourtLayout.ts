import { floorplan } from '../../../kit/floorplan.ts'

export const courtPlan = floorplan()
const g = courtPlan.at()
const east = Math.PI / 2,
  west = -east,
  back = 155.74

// The station extends east of the escalator well. The shops face the
// internal passages, not the 1F bus loading lane outside the viaduct.
g.floor(0, 148, -56.31, back, 36.42, 'hall')
export const eastCourt = [
  { id: 8, name: 'ブックスタジオ 大阪店', x: 163.59, z: -61.885, yaw: west, width: 8.15, depth: 7.94 },
  { id: 9, name: 'エピソード 大阪店', x: 152.192, z: -41.87, yaw: west, width: 10.84, depth: 3.498 },
  {
    id: 10,
    name: 'いかりスーパーマーケット JR大阪駅店',
    x: 129.57,
    z: -26.85,
    yaw: west,
    width: 19.2,
    depth: 26.12,
  },
  { id: 11, name: 'デリカフェ・キッチン 大阪mido', x: 129.57, z: -5.25, yaw: west, width: 24, depth: 18.28 },
  { id: 12, name: '麺家 大阪みどう店', x: 150.53, z: 11.39, yaw: west, width: 9.28, depth: 5.16 },
  {
    id: 13,
    name: 'セブン-イレブン ハートイン JR大阪駅御堂筋南口店',
    x: 139.62,
    z: 32.53,
    yaw: west,
    width: 7.78,
    depth: 16.07,
  },
  { id: 14, name: '551蓬莱 JR大阪駅御堂筋口店', x: 113.53, z: 43.05, yaw: east, width: 5.38, depth: 5.28 },
] as const
export type CourtShop = (typeof eastCourt)[number]
export const deli = eastCourt[3]
export const bakery = courtPlan.at(deli)
export const cafeDoor = -3.75
export const cafeGlass = [
  [-12, cafeDoor - 1.57],
  [cafeDoor + 1.57, 12],
] as const
for (const s of eastCourt)
  if (s.id !== 11) courtPlan.at(s).block(0, 0, -s.depth / 2, s.width, s.depth, 0, 3.988)
for (const [a, b] of cafeGlass) bakery.block(0, (a + b) / 2, -0.14, b - a, 0.26, 0, 3.95)
for (const side of [-1, 1]) bakery.block(0, side * 11.88, -deli.depth / 2, 0.24, deli.depth, 0, 3.98)
bakery.block(0, 0, -deli.depth + 0.096, deli.width, 0.192, 0, 3.98)
// Solid service bays behind the cafe and exit 9 entrance wall.
export const backRooms = [
  [147.85, -17.25, 155.69, 6.75],
  [150.53, 16.03, 155.69, 28.64],
  [146.1, 28.32, 150.53, 28.64],
] as const
for (const [x, z, X, Z] of backRooms) g.block(0, (x + X) / 2, (z + Z) / 2, X - x, Z - z, 0, 3.99)

// 5-42 and 5-38 are the street grid references in OSM, not the Metro
// exit numbers. Umeda 9 is a paired escalator. 8 by the buses is a stair.
g.floor(-6, 137.41, 14.68, 156.77, 34.9, 'subway')
g.stairs(-6, 148.2, 28.3, 148.2, 16.3, 1.6, 'pair')
export const metro9 = courtPlan.ramps[0]
export const lawson = { x: 143.37, y: -6, z: 23.58, yaw: east, width: 9.27, depth: 5.844 }
courtPlan.at(lawson).block(-6, 0, -lawson.depth / 2, lawson.width, lawson.depth, 0, 3.52)
export const cheeks = [
  [145.99, 146.58],
  [149.82, 150.53],
] as const
for (const [x, X] of cheeks) g.block(0, (x + X) / 2, 22.183, X - x, 12.306, 0, 3.98)

export const portals = [
  { jp: '御堂筋北口', en: 'Midosuji North Gate', x: 145.175, z: -46.3, width: 9.5, yaw: Math.PI },
  { jp: '御堂筋南口', en: 'Midosuji South Gate', x: 136.37, z: 41.32, width: 13.18, yaw: 0 },
]
for (const site of portals) {
  const p = courtPlan.at(site)
  for (const side of [-1, 0, 1]) p.block(0, (side * site.width) / 2, 0, 1.36, 0.824, 0, 4)
}
g.pin(
  0,
  115.45,
  43.05,
  'midoHorai',
  'mall',
  '551 蓬莱·御堂筋口',
  '551 Horai · Midosuji',
  '551蓬莱 JR大阪駅御堂筋口店',
  '御堂筋南口附近的外带柜台，位于检票区外。向南可到巴士站和地下铁 8 号口。',
  'The takeaway counter outside the gates near Midosuji South. The bus bays and Metro exit 8 are just to the south.',
)
g.lane(0, 128.02, -46.22, 128.02, 34.83, 11)
g.lane(0, 120.49, 12.992, 148.32, 12.992, 6)

// DELI CAFE has its own upper seating room under the tracks. It does
// not share the neighbouring paid M2 floor or a doorway to the platforms.
export const loftEdge = 6.37
export const stairU = 8.86
bakery.floor(3, -12, -deli.depth, 12, -loftEdge, 'gallery')
bakery.stairs(0, stairU, -6.6, stairU, -12.6, 1.371, false, 3)
export const deliStair = courtPlan.ramps[1]
for (const s of [-1, 1])
  bakery.block(3, s * 11.88, -(deli.depth + loftEdge) / 2, 0.24, deli.depth - loftEdge, 0, 2.64)
bakery.block(3, 0, -deli.depth + 0.096, deli.width, 0.192, 0, 2.64)
bakery.block(3, 0, -loftEdge - 0.08, deli.width, 0.14, 0, 1.16)

function unit(y: number, x: number, z: number, w: number, d: number, yaw = 0, h = 1.12) {
  bakery.block(y, x, z, w, d, yaw, h)
  return { x, y, z, w, d, yaw }
}
export const bakeTable = unit(0, -3.79, -5.66, 4.61, 1.93, 0, 1.74)
export const coffeeBar = unit(0, -10.037, -10.384, 13.62, 3.391, east, 2.77)
export const smokingBooth = unit(3, 9.411, -16.67, 4.64, 2.821, 0, 2.581)
export type CafeSeat = ReturnType<typeof unit> & { seats: number; bar: boolean }
export const cafeSeats: CafeSeat[] = []
function seats(y: number, x: number, z: number, n: number, w = 2.13, yaw = 0, bar = false) {
  const d = bar ? 1.36 : n === 2 ? 0.941 : 1.61
  cafeSeats.push({ ...unit(y, x, z, w, d, yaw), seats: n, bar })
}
// Use the operator's total. The exact split and individual tables are
// estimates based on the window counter and wide centre aisles in photos.
seats(0, -8.76, -1.071, 6, 5.36, 0, true)
seats(0, 4.78, -1.071, 11, 11.83, 0, true)
for (const u of [0.59, 4.37]) seats(0, u, -5.61, 2)
for (const u of [-5.36, -1.86, 1.64, 5.14]) for (const v of [-9.66, -12.73, -15.8]) seats(0, u, v, 4)
for (const u of [-9.92, -6.36, -2.8, 0.76, 4.32]) for (const v of [-7.92, -10.98, -14.04]) seats(3, u, v, 4)
seats(3, -2.08, -17.18, 16, 17.4, Math.PI, true)
export const cafeStaff = [-4.84, -1.537, 1.43, 4.728].map((u, i) => {
  const [x, z] = bakery.point(coffeeBar.x - 0.081, coffeeBar.z - u)
  return { x, z, y: 0, yaw: deli.yaw + coffeeBar.yaw + 0.06 * i - 0.083, role: 'food' as const }
})
bakery.pin(
  0,
  -3.71,
  -3.103,
  'deliMido',
  'mall',
  'DELI CAFE 御堂筋店',
  'DELI CAFE Kitchen Osaka mido',
  'デリカフェ・キッチン 大阪mido',
  '御堂筋口检票区外正对面的面包咖啡店。进门后左边是点单台，右边有店内楼梯。',
  'Bakery opposite the Midosuji ticket gates. The counter is on your left and the stairs to the seating loft on your right.',
)
bakery.pin(
  3,
  6.31,
  -9.512,
  'deliLoft',
  'mall',
  'DELI CAFE 楼上座席',
  'DELI CAFE · upper seating',
  'デリカフェ・キッチン 大阪mido 2階席',
  '从面包店内上楼，栏杆下方是店内的面包柜。这里不通站台。',
  'Use the internal bakery stairs. The gallery overlooks the bread counter and has no access to the platforms.',
)
bakery.lane(0, -7.207, -3.166, 8.77, -3.166, 4)
bakery.lane(0, -7.227, -4.12, -7.227, -15.16, 2)
bakery.lane(3, -9.42, -9.46, 5.7, -9.46, 3)
