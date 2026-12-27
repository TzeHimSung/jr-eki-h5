import { orientedRect, type Point, type Seat } from '../../../core/world.ts'
import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'

type Plan = ReturnType<typeof floorplan>
type PodSite = Site & { id: string; y: number; index: number; area: 'central' | 'umekita' }
export type HealthPod = ReturnType<typeof healthPod>

// The assembly is centred on the shell, +Z pointing into the public aisle.
// Its right-hand manual leaf rests open, including the sweep-side obstacle.
export function healthPod(plan: Plan, site: PodSite) {
  const { y, id, index, area } = site
  const g = plan.at(site)
  const w = 1.93, d = 2.06, h = 2.52
  const wall = 0.132, front = d/2 - 0.067
  const u = -0.078, opening = 1.43
  const hinge = u + opening/2, edge = u - opening/2
  const leafYaw = Math.PI * 0.551, leafWidth = opening - 0.036
  const leaf = {
    u: hinge - Math.cos(leafYaw) * leafWidth/2,
    v: front + 0.045 + Math.sin(leafYaw) * leafWidth/2,
    w: leafWidth, d: 0.086, h: 2.01, yaw: leafYaw,
  }
  for (const sign of [-1,1]) g.block(y,sign*(w-wall)/2,0,wall,d,0,h)
  const back = -0.61
  g.block(y,0,(back-d/2)/2,w,back+d/2,0,h)
  g.block(y,(-w/2+edge)/2,front,edge+w/2,wall,0,h)
  g.block(y,(w/2+hinge)/2,front,w/2-hinge,wall,0,h)
  g.block(y,leaf.u,leaf.v,leaf.w,leaf.d,leaf.yaw,leaf.h)
  const [x,z] = g.point(u,0.16)
  const central = area === 'central'
  const no = String(index).padStart(2,'0')
  g.pin(y,u,0.16,id,'rail',
    (central ? '中央' : '梅北地下口') + ' DotHealth 体测舱 ' + no,
    'DotHealth Pod ' + no + (central ? ' · Central Concourse' : ' · Umekita Gate'),
    (central ? '中央コンコース' : 'うめきた地下口 改札内') + ' カラダ測定ポッド ' + no,
    (central ? '位于中央厅 DotHealth OSAKA 店内。' : '位于梅北地下口检票内。') + '白色独立舱，门口设蓝色灯箱。',
    (central ? 'Inside DotHealth OSAKA off the Central Concourse.' : 'Inside the paid area at Umekita Gate.') +
      ' White walk-in booth with a blue lightbox.',
    { arrival: [orientedRect(y,x,z,opening,1.18,site.yaw)], aliases: ['体测', '体測', 'カラダ測定ポッド', 'body measurement'] })
  return { ...site, w, d, h, wall, front, opening, hinge, edge, leaf, back, no }
}

export const dotHealthPlan = floorplan()
const g = dotHealthPlan.at()
const y = 0
export const dotHealthEntry = {
  id: 'dotHealthOsaka', x: 26.5, y, z: -42.67, width: 2.08, yaw: Math.PI,
  trim: 0xe2e8ea, height: 2.42, stripe: 0xdde8f8,
}

// The two blue fascias are not two entrances. The west bay carries the
// screen only. The return beside TiS is closed and separate from Crosta.
export const healthRoom = {
  x0: 23.02, x1: 29.98, z0: -42.98, z1: -26.05, h: 4.02, wall: 0.16,
  display: { x0: 15.92, x1: 21.98, z: -42.58 },
  desk: { x0: 26.31, x1: 29.82, z0: -39.31, z1: -37.12 },
  scan: { x0: 23.18, x1: 24.94, z0: -33.53, z1: -31.18 },
  curtains: -28.44,
}
const { x0, x1, z0, z1, wall, h, desk, scan, curtains } = healthRoom
const entry = dotHealthEntry
const box = (x0: number,z0: number,x1: number,z1: number,height = h) =>
  g.block(y,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,0,height)
for (const x of [x0,x1-wall]) box(x,z0,x+wall,z1)
box(x0+wall,z0,entry.x-entry.width/2,entry.z+0.14)
box(entry.x+entry.width/2,z0,x1-wall,entry.z+0.14)
box(desk.x0,desk.z0,desk.x1,desk.z1,2.65)
box(scan.x0,scan.z0,scan.x1,scan.z1,1.06)
box(x0+wall,curtains,x1-wall,z1)
box(x0+wall,-37.43,24.35,-37.17)
const enclosure: Point[] = [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]

export const dotHealthSeats: Seat[] = []
for (const [i,z] of [-40.24,-39.43,-38.62].entries()) {
  const seat = chair({x:23.68,z,yaw:Math.PI/2},'dotHealthSeats:' + i,y,0,0,0,0.47,0,0.91)
  seat.enclosure = enclosure
  dotHealthSeats.push(seat)
  g.block(y,seat.x,seat.z,0.548,0.548,0,seat.height)
}
export const dotHealthStaff = [
  { x: 27.66, y, z: -38.13, yaw: Math.PI, role: 'retail' as const },
  { x: 23.84, y, z: -32.16, yaw: Math.PI/2, role: 'retail' as const },
]
g.pin(y,24.59,-39.43,'dotHealthSeats','rail',
  'DotHealth OSAKA 等候座位','DotHealth OSAKA Waiting Seats','DotHealth OSAKA 待合席',
  '接待台对面靠墙的灰色圆凳。','Grey upholstered stools beside the white partition opposite reception.',
  { arrival: [orientedRect(y,24.5,-39.43,1,2.34,0)] })

export const dotHealthPods = [-35,-32.3].map((z,i) => healthPod(dotHealthPlan,{
  x: 28.89, y, z, yaw: -Math.PI/2, index: i+1, id: 'dotHealthPod'+(i+1), area: 'central',
}))
const [first,second] = dotHealthPods
const podFront = first.x-first.d/2
box(podFront,desk.z1,x1-wall,first.z-first.w/2,first.h)
box(podFront,first.z+first.w/2,x1-wall,second.z-second.w/2,second.h)

// Wacoal's 2026-11-10 release confirms two scanners from Dec 2. The
// exhibition aisle is public; the changing areas behind the curtains are not.
g.pin(y,25.84,-32.16,'dotHealthScanbe','rail',
  'SCANBE 期间咨询台','SCANBE Event Reception','SCANBE 期間限定 受付',
  'DotHealth OSAKA 店内的活动咨询台。活动期为 2026 年 12 月 2 日至 2027 年 2 月 28 日。',
  'Event reception inside DotHealth OSAKA, 2 December 2026 to 28 February 2027.',
  { arrival: [orientedRect(y,25.81,-32.35,1.54,2.34,0)], aliases: ['ワコール','Wacoal','华歌尔'] })
export const scanRooms = [24.84,28.16]
for (const [i,x] of scanRooms.entries()) {
  const n = String(i+1)
  g.pin(y,x,curtains-1.02,'dotHealthScanbe'+n,'rail',
    'SCANBE '+n+' 号间门前','SCANBE Booth '+n+' Entrance','SCANBE 計測室 '+n+' 入口',
    '期间展区南侧第 '+n+' 间的帘外等候处，内侧是私人空间。',
    'Waiting point outside curtain '+n+' at the south end of the exhibition area. The booth is private.',
    { arrival: [orientedRect(y,x,curtains-1.18,2.34,1.68,0)] })
}

// Aisles still belong to the store, but never count a neighbouring
// terminal, stool or closed counter as this general destination.
const exclude = [
  ...dotHealthPlan.fixtures,
  ...dotHealthPlan.pins.flatMap((p) => p.arrival ?? []),
]
g.pin(y,26.88,-40.28,entry.id,'rail',
  'DotHealth OSAKA 中央厅','DotHealth OSAKA · Central Concourse','中央コンコース DotHealth OSAKA',
  '中央厅北侧蓝白色门店，入口朝向 LUCUA。白色接待台后方是两台独立体测舱。',
  'Blue and white storefront facing LUCUA. Two individual booths beyond the white reception counter.',
  {
    arrival: [{ x0: x0+wall, x1: x1-wall, z0: entry.z+0.34, z1: curtains, y, exclude }],
    aliases: ['DotHealth','DotHealth OSAKA','ドットヘルス','健康测量'],
  })

export const dotHealthViews = [
  ['central-dothealth-front',23.84,0,-46.54,27.19,-42.52,-0.122,2.4],
  ['central-dothealth-lobby',26.08,0,-41.74,27.94,-37.22,-0.025,1.43],
  ['central-dothealth-pods',25.38,0,-36.55,29.22,-34.42,-0.012,1.36],
  ['central-dothealth-scanbe',25.85,0,-31.45,26.88,-27.95,-0.055,1.42],
] as const
