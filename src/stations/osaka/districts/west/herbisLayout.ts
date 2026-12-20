import { floorplan } from '../../../../kit/floorplan.ts'
import { localPoint, type Point } from '../../../../core/world.ts'

// The three marked positions face the bus-only loop north of PLAZA ENT.
// Local u increases east towards the public lift; v heads into the lobby.
export const herbisAxis = { x: -259.6, z: 158, yaw: 0.1165 }
export const herbisPlan = floorplan()
const g = herbisPlan.at(herbisAxis)
export const herbisAt = g.point
export function inHerbis(x: number, z: number) {
  return localPoint(0, 0, -herbisAxis.yaw, x - herbisAxis.x, z - herbisAxis.z)
}
export const herbisBays = (
  [
    ['n14028749757', -279.3, 160.1],
    ['n14028749758', -259.6, 158],
    ['n14028749759', -238.7, 155.4],
  ] as const
).map(([id, x, z], k) => {
  const [u, v] = inHerbis(x, z)
  return { id, u, v, no: k + 1 }
})

export const officeU = -3.455
export const busFront = 4.615
export const herbisEntry = { u: 3.316, half: 1.116 }
export const guideU = herbisEntry.u + 2
export const bayBench = { u: 17.958, v: -0.236 }
export const entWallID = 'bldg_7db6a1f4'
export const busCoach = { u: -13.51, v: -2.21, y: -0.087 }
export const busKerb = -0.672

// Project the measured bus loop (w180597225) to its edges. The northern
// pedestrian line cannot also serve as a pavement through the parked coach.
const lane: Point[] = [
  [-32.36, -13.11],
  [-26.35, -3.172],
  [-23.614, busKerb],
  [24.972, busKerb],
  [31.108, -6.782],
  [37.55, -12.661],
  [31.08, -15.64],
  [13, -9.5],
  [-15.417, -9.5],
  [-22.581, -17.962],
]
export const herbisRoad = lane.map(([u, v]) => g.point(u, v))

// Only the bus level recedes. The first public terrace and tower keep the
// surveyed outline. The extra depth is occupied by the new waiting room.
export const waiting = { left: 0.101, right: 11.786, back: 11.981 }
export const entCut: Point[] = [
  g.point(-22.82, -1),
  g.point(29.645, -1),
  [-229.79, 157.68], // exact return at the eastern survey vertex
  g.point(29.645, busFront),
  g.point(waiting.right, busFront),
  g.point(waiting.right, waiting.back),
  g.point(waiting.left, waiting.back),
  g.point(waiting.left, busFront),
  g.point(-22.82, busFront),
]
export function terminalRun(id: string, i: number) {
  return id === '7db6a1f4' && i >= 9 && i <= 12
}

g.floor(0, -28, busKerb, 32.43, busFront + 0.14, 'sidewalk')
g.floor(0, waiting.left - 0.01, busFront - 0.3, waiting.right + 0.01, waiting.back + 0.01, 'gallery')
export const terminalRails: [number, number][] = [
  [-23.661, -19.472],
  [-16.312, -12.941],
  [-10.167, 0.24],
  [3.528, 6.33],
  [9.148, 21.329],
  [24.173, 24.962],
]
export const busRailing = terminalRails.map(([a, c]) => ({
  x: (a + c) / 2,
  z: busKerb + 0.095,
  yaw: 0,
  length: c - a,
}))
const bend = 5.093
busRailing.push({
  x: 24.962 + bend / 2,
  z: busKerb + 0.095 - bend / 2,
  yaw: Math.PI / 4,
  length: Math.SQRT2 * bend,
})
for (const { x, z, yaw, length } of busRailing) g.block(0, x, z, length + 0.083, 0.094, yaw, 0.973)
export const lobbyGlass: [number, number][] = [
  [waiting.left, herbisEntry.u - herbisEntry.half],
  [herbisEntry.u + herbisEntry.half, waiting.right],
]
for (const [a, c] of lobbyGlass) g.block(0, (a + c) / 2, busFront, c - a, 0.198, 0, 3.265)
g.block(0, 8.3, 8.53, 3.99, 1.217, 0, 1.045)
g.block(0, 3.932, 11.616, 6.66, 0.753, 0, 2.292)
g.block(0, 8.85, 11.523, 2.722, 0.937, 0, 2.1)
g.block(0, officeU, 4.469, 4.98, 0.42, 0, 1.133)
g.block(0, -8.817, 4.51, 3.097, 0.369, 0, 2.585)
g.block(0, -19.61, 4.327, 3.786, 0.64, 0, 2.535)
g.block(0, 26.614, 3.304, 0.493, 0.493, 0, 3.6)
g.block(0, guideU, 4.213, 0.87, 0.49, 0, 1.99)
g.block(0, bayBench.u, bayBench.v, 1.912, 0.523, 0, 0.864)

export const busStaff = [-1.122, 1.122].map((offset) => {
  const [x, z] = g.point(officeU + offset, busFront + 1.044)
  return { x, z, y: 0, yaw: herbisAxis.yaw + Math.PI, role: 'retail' as const }
})
export const busQueues = [
  [-17.84, 0.314, -2.58],
  [-17.101, 0.354, -2.45],
  [-16.32, 0.382, -2.393],
  [-9.42, 3.527, 0.041],
  [-3.902, 3.421, 0.171],
  [19.654, 2.813, -0.452],
].map(([u, v, a]) => {
  const [x, z] = g.point(u, v)
  return { x, z, y: 0, yaw: herbisAxis.yaw + a }
})

g.lane(0, -22.32, 1.38, 27.168, 1.38, 7)
g.pin(
  0,
  -18.258,
  1.31,
  'herbisBus',
  'rail',
  'HERBIS 大阪 · 机场巴士',
  'Herbis Osaka Airport Bus',
  'ハービス大阪 B1 空港バスのりば',
  '北侧 1 号乘车处，关西机场巴士。这里与车道平齐，在 HERBIS 馆内标为 B1。',
  'Stand 1 for the Kansai airport bus, beside the street. This level is marked B1 at Herbis.',
)
g.pin(
  0,
  4.117,
  8.61,
  'herbisLobby',
  'rail',
  'HERBIS 巴士候车厅',
  'Herbis Bus Waiting Room',
  'ハービス大阪 B1 バス待合ロビー',
  '巴士总站内的候车区，售票窗口和机场巴士售票机在门外。',
  'The waiting lobby opens onto the bus stands and ticket windows.',
)
g.pin(
  0,
  23.184,
  2.447,
  'herbisEnt',
  'mall',
  'HERBIS PLAZA ENT',
  'Herbis Plaza ENT',
  'ハービスPLAZA ENT B1',
  '面向 KITTE 的巴士总站入口。地下通道连接花园大道，沿街向西抵达 HERBIS 大阪。',
  'The terminal entrance faces KITTE. Continue west to Herbis Osaka or descend to Garden Avenue.',
)
