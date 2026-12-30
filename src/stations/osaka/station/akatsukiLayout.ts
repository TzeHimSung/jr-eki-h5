import { orientedRect } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import type { SurveySpot } from '../surveySpots.ts'
import { atriumFlights, atriumWell } from './skyCorridorLayout.ts'

// JR plan p.5 and OSC North 1F: the meeting island sits between 47/48,
// not between the adjoining B1 wells and not on the 2F Atrium deck.
const west = atriumFlights[2].from
const east = atriumFlights[3].from
export const akatsukiSite = { x: (west.x + east.x) / 2, z: west.z - 3.05, yaw: 0 }
const { x, z } = akatsukiSite
export const akatsukiPlan = floorplan()
const g = akatsukiPlan.at(akatsukiSite)

// Three long planters flank the monument on each face. The shorter end
// runs return around the corners, leaving a shallow step in the footprint.
export const akatsukiBed = { front: 4.176, side: 3.396, rim: 0.493, height: 0.465 }
const { front, side, rim } = akatsukiBed
g.block(0, 0, 0, front, side + 2 * rim, 0, 2.996)
for (const sign of [-1, 1])
  g.block(0, (sign * (front + rim)) / 2, 0, rim, side, 0, akatsukiBed.height)

g.pin(
  0,
  0,
  4.54,
  'akatsukiPlaza',
  'view',
  '晓之广场',
  'Akatsuki Plaza',
  '暁の広場',
  '北门大楼一层，通往中庭广场的两组扶梯之间。会田雄亮的《暁に立つ》从深蓝过渡到日出时的红色。',
  'On 1F between the escalators to Atrium Plaza. Yusuke Aida’s Standing at Dawn shifts from deep blue to sunrise red.',
  {
    arrival: [{ ...orientedRect(0, x, z, 10.6, 10.8, 0), exclude: akatsukiPlan.fixtures }],
    aliases: [
      '暁に立つ',
      'あかつきの広場',
      '暁（あかつき）の広場',
      '會田雄亮',
      '会田雄亮',
      '晓广场',
      '曉之廣場',
      'Akatsuki Square',
      'Akatsuki no Hiroba',
      'Standing at Dawn',
      'Yusuke Aida',
    ],
  },
)

// The glazed threshold is under the north edge of the Atrium, south
// of the bus waiting seats. Twelve visible lights are grouped into three
// paired openings here; the exact leaf hardware is an approximation.
export const akatsukiPortal = {
  x,
  z: atriumWell.z0,
  yaw: 0,
  pitch: 3.76,
  opening: 1.84,
  height: 2.224,
  lintel: 2.701,
  top: 3.886,
  pier: 0.962,
  cabinet: 3.632,
}
const { pitch, opening, height, top, pier, cabinet } = akatsukiPortal
const facade = akatsukiPlan.at(akatsukiPortal)
export const akatsukiDoors = [-1, 0, 1].map((side, i) => ({
  id: 'akatsuki-' + (i + 1),
  x: x + side * pitch,
  y: 0,
  z: akatsukiPortal.z,
  yaw: 0,
  width: opening,
  height,
  trim: 0xb8bab9,
  stripe: 0x527391,
}))

export const akatsukiPiers = [-1, 1].map((sign) => {
  const u = sign * (pitch * 1.5 + pier / 2)
  const offset = 0.304 + cabinet / 2
  facade.block(0, sign * pitch / 2, 0, pitch - opening, 0.29, 0, top)
  facade.block(0, sign * (pitch * 1.25 + opening / 4), 0, (pitch - opening) / 2, 0.29, 0, top)
  facade.block(0, u, 0, pier, 0.608, 0, top)
  facade.block(0, u, offset, 0.39, cabinet, 0, 2.45)
  return { sign, u, offset }
})

// Stop at the public side of the threshold. The kerb and bus bays
// beyond this short forecourt are not part of the station exit.
facade.pin(
  0,
  0,
  -1.95,
  'centralNorthExit1',
  'rail',
  '中央北口 · JR 高速巴士',
  'Central North Exit · JR Highway Bus',
  '中央北口 JR高速バス連絡口',
  '一层晓之广场北侧玻璃门外。沿候车廊向西可到 JR 高速巴士售票中心，回到站内可前往中央口。',
  'On 1F outside the north doors of Akatsuki Plaza. The JR highway bus ticket centre is west along the arcade.',
  {
    aliases: ['中央北口 1F', '1F 中央北口', '中央北口 1階', '中央北出口', 'Central North Exit', 'Central North Gate 1F'],
    arrival: [orientedRect(0, x, akatsukiPortal.z - 3.643, 3 * pitch, 6.887, 0)],
  },
)

export const akatsukiViews: readonly SurveySpot[] = [
  ['akatsuki-south', x - 1.17, 0, z + 5.24, x + 3.31, z, -0.035, 2.79],
  ['akatsuki-glaze', x + 1.1, 0, z + 3.05, x - 3.1, z + 0.29, -0.24, 2.11],
  ['akatsuki-west', x - 4.11, 0, z + 2.87, x + 1.04, z + 2.15, -0.012, 2.28],
  ['akatsuki-north', x + 0.81, 0, z - 5.15, x - 3.1, z, -0.035, 2.48],
  ['akatsuki-vision', x + 1.37, 0, z + 9.76, x + 2.77, akatsukiPortal.z, -0.142, 3.57],
  ['akatsuki-doors', x - 3.763, 0, z - 3.25, x - 1.03, akatsukiPortal.z, -0.096, 2.28],
  ['akatsuki-bus-return', x + 1.05, 0, akatsukiPortal.z - 4.61, x - 0.717, akatsukiPortal.z, -0.095, 2.18],
]
