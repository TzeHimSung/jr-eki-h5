import { localPoint, orientedRect, rampPoint, type Point, type Pos } from '../../../core/world.ts'
import { landing } from '../../../core/lift.ts'
import { umekitaPlatformLifts } from '../lifts/westLiftLayout.ts'
import { greenPlaceLift } from '../lifts/umekitaNorthLiftLayout.ts'
import { umekitaCareApproach } from './umekitaCareLayout.ts'
import { transferJunction } from './westTransferLayout.ts'
import { umekitaPortals } from './umekitaAccess.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { healthPod } from './dotHealthLayout.ts'
import { umekitaFrame as frame, umekitaLine } from './jrGateLayout.ts'
import { umekitaFare, umekitaPaidLocker, umekitaWestBench, farePositions } from './concourseFacilityLayout.ts'

const { y } = umekitaLine
export const servicePlan = floorplan()
const at = servicePlan.at(frame)

// Across the passage from the south end of the moving water wall.
export const umekitaHealthPods = [9.82, 11.79].map((v,i) => {
  const [x,z] = at.point(-62.16,v)
  return healthPod(servicePlan,{x,y,z,yaw:frame.yaw-Math.PI/2,index:i+1,area:'umekita',id:'umekitaDotHealth'+(i+1)})
})
const box = (u: number, v: number, w: number, d: number) => {
  const [x, z] = at.point(u, v)
  return orientedRect(y, x, z, w, d, frame.yaw)
}
function stop(id: string, u: number, v: number, w: number, d: number, zh: string, en: string, jp: string,
  detail: string, english: string, aliases?: string[]) {
  at.pin(y, u, v, id, 'rail', zh, en, jp, detail, english, { arrival: [box(u, v, w, d)], aliases })
}

// Looking out through the gates, the work booths are on the left and
// the staffed office and ticket machines on the right. All are on B1.
export const umekitaOffice = { u: 0, v: umekitaLine.pierV + 2.54, w: 1.81, d: 3.73 }
export const umekitaTicketWall = umekitaOffice.v + umekitaOffice.d / 2 + 3.3
const office = umekitaOffice
at.block(y, office.u, office.v, office.w, office.d, 0, 3.26)
at.block(y, 0.28, umekitaTicketWall, 0.84, 6.55, 0, 3.94)
stop('umekitaOffice', 2.01, office.v, 1.75, 3.12, '梅北地下口站务室（闸外）',
  'Umekita Station Office · Outside', 'うめきた地下口 改札外 駅事務室',
  '闸外售票区与宽通道之间的站务窗口。', 'At the public window beside the ticket machines and the wide gate.')
stop('umekitaGateDesk', -2.01, office.v, 1.75, 3.12, '梅北地下口人工通道（闸内）',
  'Umekita Staffed Gate · Inside', 'うめきた地下口 改札内 有人通路',
  '站务窗口的检票内一侧，邻近精算机。', 'The paid side of the staffed gate, beside the fare adjustment machines.')

// t increases to the right as viewed from the ticket hall.
export const umekitaMachines = [
  { t: -2.52, id: 'umekitaInfoKiosk', kind: 'info', zh: 'AI 案内所', jp: 'AI案内所', en: 'AI Information', color: 0x253096 },
  { t: -1.27, id: 'umekitaTicketPlus', kind: 'plus', zh: '绿色售票机 Plus', jp: 'みどりの券売機プラス', en: 'Ticket Machine Plus', color: 0x46b348 },
  { t: -0.02, id: 'umekitaMidori', kind: 'midori', zh: '绿色售票机', jp: 'みどりの券売機', en: 'Reserved Seat Machine', color: 0x60b52d },
  { t: 1.31, id: 'umekitaTicket2', kind: 'regular', zh: '普通售票机 2', jp: '自動券売機 2', en: 'Ticket Machine 2', color: 0xc84174 },
  { t: 2.5, id: 'umekitaTicket1', kind: 'regular', zh: '普通售票机 1', jp: '自動券売機 1', en: 'Ticket Machine 1', color: 0x1759a6 },
] as const
for (const a of umekitaMachines) {
  const info = a.kind === 'info'
  const aliases = info ? ['AyumI', 'AI-Information', '梅北问讯']
    : a.kind === 'regular' ? ['きっぷうりば'] : ['e5489', 'EXサービス', '指定席']
  if (a.kind === 'midori') aliases.push('定期券', '定期票', 'Commuter Pass')
  stop(a.id, 1.92, umekitaTicketWall - a.t, 1.96, 1.13,
    '梅北地下口 ' + a.zh, 'Umekita · ' + a.en, 'うめきた地下口 ' + a.jp,
    info ? '检票外售票区最左端的蓝色问讯终端，紧邻绿色售票机 Plus。' : '梅北地下口检票外，站务室旁的售票机。',
    info ? 'The blue information terminal to the left of Ticket Machine Plus.' : 'In the public ticket hall beside the station office.',
    aliases)
}

export const smartLocker = { u: 0.98, v: -16.76, w: 1.14, d: 3.42, h: 2.14 }
at.block(y, smartLocker.u, smartLocker.v, smartLocker.w, smartLocker.d, 0, smartLocker.h)
stop('umekitaLockerOutside', smartLocker.u + 1.72, smartLocker.v, 1.82, 3.12,
  '梅北地下口 SPACER 智能柜（闸外）', 'Umekita SPACER Lockers · Outside', 'うめきた地下口 改札外 スマートロッカー',
  '出闸左转，工作舱旁的橙白色寄存柜。', 'Orange and white lockers past the work booths to the left of the exit.',
  ['コインのいらないコインロッカー', 'pikuraku', 'ピクラク'])
stop('umekitaPublicMap', 34.5, 2.5, 1.64, 5.34, '梅北地下口周边地图',
  'Umekita Area Map', 'うめきた地下口 改札外 周辺案内図',
  '检票外，朝向闸机的背光导览图。', 'Backlit area directory facing the gates in the public concourse.')

const locker = umekitaPaidLocker
stop('umekitaLockerInside', locker.x, locker.z + 1.68, locker.w - 0.2, 1.98,
  '梅北 21、22 番寄存柜（闸内）', 'Umekita Lockers · Inside by Platforms 21 & 22', 'うめきた地下口 改札内 21・22番のりば横 ロッカー',
  '21、22 番楼梯旁，沿大厅可前往西口联络通道。', 'Beside the stairs to platforms 21 and 22 on the way to the West Gate transfer.')
for (const [i, t] of farePositions(umekitaFare).entries()) {
  const n = i + 1
  stop('umekitaFare' + n, umekitaFare.x - 1.6, umekitaFare.z + t, 1.58, 1.11, '梅北地下口精算机 ' + n,
    'Umekita Fare Adjustment ' + n, 'うめきた地下口 のりこし精算機 ' + n,
    '检票内人工通道旁的黄色精算机。', 'Yellow fare machine beside the staffed gate inside the ticketed area.')
}
// Keep the full row, including the half-pitch at each end, within reach
// of a seat. The longer approach to the unpaid benches limits the outer edge.
export function umekitaBenchRow(id: string, seatU: number, standU: number, v: number, count: number, pitch: number) {
  const u = standU + Math.sign(seatU - standU) * 0.16
  return { id, seatU, standU, v, count, pitch, u, arrival: box(u, v, 0.6, count * pitch) }
}
const west = umekitaWestBench
export const westBenchRow = umekitaBenchRow(west.id, west.x + 0.076, west.x + 1.244, west.z, 8, 0.632)
at.pin(y, westBenchRow.u, westBenchRow.v, 'umekitaWestSeats', 'rail',
  '梅北闸内西侧长椅', 'Umekita West Benches · Inside', 'うめきた地下口 改札内 西側ベンチ',
  '通往西口联络通道一侧的长椅。', 'On the way to the West Gate transfer passage.',
  { arrival: [westBenchRow.arrival] })

// Model both publicly rentable booths, not a third one inside the gate.
// The pocket doors retract within the outside casing. A visitor never
// needs to pass through the chair, desk, neighbouring pod or partition.
export const workBooths = [2, 1].map((number) => {
  const id = 'umekitaBooth' + number
  const v = umekitaLine.pierV * -1 - 2.43 - (2 - number) * 2.97
  const back = 0.86, front = 4.05, half = 1.37, opening = 1.74
  const desk = { u: back + 0.407, v, w: 0.596, d: 2.31 }
  const seat = { u: back + 1.32, v: v - 0.57, w: 0.69, d: 0.662 }
  const walls = [
    at.block(y, back + 0.066, v, 0.132, half * 2, 0, 2.56),
    at.block(y, desk.u, v, desk.w, desk.d, 0, 0.85),
    at.block(y, seat.u, seat.v, seat.w, seat.d, 0, 1.18),
  ]
  for (const d of [-1, 1]) {
    walls.push(at.block(y, (back + front) / 2, v + d * (half - 0.073), front - back, 0.146, 0, 2.56))
    const width = half - opening / 2
    walls.push(at.block(y, front - 0.132, v + d * (half - width / 2), 0.34, width, 0, 2.56))
  }
  const stand = { u: seat.u, v: v + 0.34 }
  const approach = { u: stand.u + 0.18, v: stand.v + 0.06 }
  const area = box(approach.u, approach.v, 0.7, 0.64)
  at.pin(y, approach.u, approach.v, id, 'rail', '梅北 STATION BOOTH 工作舱 ' + number,
    'Umekita · Station Booth ' + number, 'うめきた地下口 ステーションブース ' + number,
    '检票外单人工作舱，配有座椅、电源和桌面。实际使用需付费。', 'Single-person workspace with desk and power outside the gate. A paid facility in the station.',
    { arrival: [{ ...area, exclude: walls }], aliases: ['STATION WORK', '工作间', 'STATION BOOTH ' + number] })
  const ceiling = {
    id, y, clear: 2.4, top: y + 2.56,
    outline: [at.point(back, v - half), at.point(front, v - half), at.point(front, v + half), at.point(back, v + half)],
  }
  return { id, number, front, back, half, v, opening, seat, stand, desk, ceiling }
})
export type WorkBooth = (typeof workBooths)[number]
export function workDoor(b: WorkBooth, p: Pos) {
  if (Math.abs(p.y - y) > 0.16) return 0
  const [u, v] = localPoint(0, 0, -frame.yaw, p.x - frame.x, p.z - frame.z)
  const lateral = (b.half - Math.abs(v - b.v)) / 0.43
  const depth = (u < b.front ? 1.46 : 1.94) - Math.abs(u - b.front)
  const t = Math.max(0, Math.min(1, lateral, depth / 0.82))
  return t * t * (3 - 2 * t)
}

type Run = Point[]
const asLocal = (p: Pick<Pos, 'x' | 'z'>): Point =>
  localPoint(0, 0, -frame.yaw, p.x - frame.x, p.z - frame.z)
const guideV = umekitaLine.guidance.v
const [ad, ae] = umekitaPlatformLifts.map((l) => asLocal(landing(l, y)))
const publicLift = asLocal(landing(greenPlaceLift, y))
const ac = asLocal(transferJunction(1))
const paidRuns: Run[] = [
  [[-1.61, guideV], [-59.68, guideV]],
  [[ad[0] + 1.48, guideV], [ad[0] + 1.48, ad[1]], ad],
  [[ae[0], guideV], ae],
  [[-26.4, guideV], [-26.4, ac[1]], ac],
]
for (const { steps, ref } of umekitaPortals) {
  const junction = asLocal(rampPoint(steps, steps.length + 1.87))
  const pad = asLocal(rampPoint(steps, steps.length + 0.77))
  paidRuns.push([[junction[0], guideV], junction, pad])
  if (ref === '97') paidRuns.push([junction, umekitaCareApproach])
}

const publicRuns: Run[] = [
  [[1.61, guideV], [8.62, guideV], [8.62, -3.27], [5.5, -3.27], [5.5, publicLift[1]], publicLift],
  [[5.5, publicLift[1]], [5.5, smartLocker.v], [2.83, smartLocker.v]],
  [[3, guideV], [3, umekitaTicketWall], [1.9, umekitaTicketWall]],
  [[3, office.v], [1.94, office.v]],
  [[8.62, guideV], [8.62, 8.65], [3, 8.65]],
]
export const umekitaGuidance = [{ paid: true, runs: paidRuns }, { paid: false, runs: publicRuns }]
