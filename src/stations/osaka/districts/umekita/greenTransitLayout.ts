import { footprint, localPoint, type Point } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

export const greenTransit = floorplan()
const g = greenTransit.at()

// The service road w1347675247 curls around an island. The passenger
// pavement continues all the way to the undercroft of Green Place.
export const rotary: Point[] = [
  [-281.86, -111.52],
  [-282.17, -118.46],
  [-281.07, -123.47],
  [-278.36, -128.25],
  [-273.94, -132.37],
  [-262.54, -141.39],
  [-254.57, -146.01],
  [-246.83, -150.15],
  [-237.84, -155.13],
  [-232.12, -157.67],
  [-227.46, -158.56],
  [-223.44, -158.32],
  [-219.15, -156.86],
  [-215.11, -154.24],
  [-211.14, -150.82],
  [-208.61, -147.31],
  [-206.31, -142.55],
  [-205.46, -138.11],
  [-205.64, -133.86],
  [-207.68, -128.53],
  [-211.34, -124.17],
  [-215.57, -121.19],
  [-220.66, -119.58],
  [-234.74, -118.61],
  [-242.51, -118.66],
  [-249.38, -120.24],
  [-254.64, -122.45],
  [-259.03, -125.13],
  [-262.8, -127.53],
  [-265.2, -128.46],
  [-267.74, -128.35],
  [-269.99, -127.09],
  [-272.75, -123.75],
  [-274.11, -120.7],
  [-274.31, -117.21],
  [-274.09, -112.2],
]
greenTransit.fixtures.push(footprint(0, rotary))
g.polygon(0, rotary, 'sidewalk')
g.passage(
  0,
  [
    [-288, -108.4],
    [-262.4, -110.04],
    [-228.93, -113.95],
    [-186.4, -116.79],
  ],
  3.86,
)
g.passage(
  0,
  [
    [-241.2, -157.58],
    [-230.56, -162.29],
    [-219.61, -161.88],
    [-204.76, -143.12],
    [-200.21, -139.01],
  ],
  6.83,
)
g.lane(0, -238, -115.89, -209.87, -118.92, 4)
g.lane(0, -202.66, -145.29, -196.84, -129.31, 4)
g.pin(
  0,
  -201.49,
  -140.42,
  'greenBuses',
  'rail',
  '梅北包车乘降处',
  'Green Place Coach Stop',
  'うめきたグリーンプレイス バス駐車場',
  '梅北地下口上方的团体巴士乘降区。车辆在回车场中央停放，北楼一侧另有 JR 高速巴士总站。',
  'Charter coaches call here above the Umekita entrance. The JR highway bus terminal is separate, at North Gate Building.',
)
g.pin(
  0,
  -231.5,
  -115.9,
  'greenTaxi',
  'rail',
  '梅北出租车站',
  'Green Place Taxi Stand',
  'うめきたグリーンプレイス タクシーのりば',
  '沿站前广场南缘的雨棚候车，向东可进入梅北地下口。',
  'A covered waiting area on the station side of the rotary. The Umekita underground entrance is to the east.',
)

// Times lists six large bays, not six departures. Leave three vacant.
// The east side is a separate loading zone; there is no permanent Expo bus.
export const standSite = { x: -229.5, z: -137, yaw: 0.13 }
export const bayWidth = 3.69
export const coachStands = Array.from({ length: 6 }, (_, i) => {
  const { x, z, yaw } = standSite
  const [a, b] = localPoint(x, z, yaw, bayWidth * (i - 2.5), 0)
  return { x: a, z: b, yaw, number: i + 1 }
})
type KerbVehicle = [
  kind: 'Coach' | 'Minivan' | 'Wagon' | 'Taxi',
  x: number,
  z: number,
  yaw: number,
  display: string,
]
export const pickups: KerbVehicle[] = [
  ...coachStands
    .filter((_, i) => i === 0 || i === 2 || i === 5)
    .map(({ x, z, yaw }): KerbVehicle => ['Coach', x, z, yaw, '貸切']),
  ['Coach', -211.56, -141.99, 0.406, '貸切'],
  ['Taxi', -225.69, -121.97, -1.476, 'TAXI'],
  ['Taxi', -232.43, -121.41, -1.497, 'TAXI'],
  ['Wagon', -241.82, -150.34, 2.06, ''],
  ['Minivan', -249.84, -145.72, 2.08, ''],
]

export const shelters = [
  { x: -230.11, z: -117.43, yaw: 0.063, bays: 6, title: 'タクシーのりば', english: 'TAXI' },
  { x: -241.54, z: -155.69, yaw: 0.498, bays: 4, title: '一般車乗降場', english: 'Drop-off / Pick-up' },
  { x: -206.48, z: -146.98, yaw: -1.126, bays: 4, title: 'バス乗降場', english: 'Charter Bus' },
]
export const shelterColumns: Point[][] = []
for (const { x, z, yaw, bays } of shelters) {
  const posts: Point[] = []
  for (let j = 0; j <= bays; j++) {
    const p = localPoint(x, z, yaw, (j - bays / 2) * 4.06, 0)
    posts.push(p)
    g.block(0, ...p, 0.211, 0.211, yaw)
  }
  shelterColumns.push(posts)
}
