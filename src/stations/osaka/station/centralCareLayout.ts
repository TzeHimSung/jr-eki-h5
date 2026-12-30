import { orientedRect, type Pos, type Rect } from '../../../core/world.ts'
import { floorplan, type Site } from '../../../kit/floorplan.ts'

type Plan = ReturnType<typeof floorplan>
type SuiteSite = Site & Pos & {
  id: string
  label: readonly [string, string, string]
  width: number
  depth: number
  h: number
  mirror?: boolean
  finish: 'checker' | 'charcoal' | 'light'
  changing: 'adult' | 'infant' | 'adultAndDressing'
}
export type CareSuite = ReturnType<typeof careSuite>

// Front centre, +Z into the public corridor. OSC hitoyasa guide p.3:
// on 1F the folding rail is at the left facing the bowl; the men's
// paid-side unit is mirrored. The privacy slider retracts inside the room.
export function careSuite(plan: Plan, site: SuiteSite) {
  const { id, width, depth, h, y, label: [zh, en, jp] } = site
  const g = plan.at(site)
  const solids: Rect[] = []
  function box(u: number, v: number, w: number, d: number, height = h) {
    solids.push(g.block(y, u, v, w, d, 0, height))
    return { u, v, w, d, height }
  }
  const area = (u: number, v: number, w: number, d: number) =>
    orientedRect(y, ...g.point(u, v), w, d, site.yaw)
  const side = site.mirror ? -1 : 1
  const wall = 0.14, half = width / 2, inner = half - wall, back = -depth + wall
  const opening = Math.min(1.75, (width - 0.86) / 2)
  const centre = side * (inner - 0.13 - opening / 2)
  const [x,z] = g.point(centre,-0.22)
  const door = {
    x, y, z, id: id + 'AccessibleRestroom', yaw: site.yaw, width: opening, height: 2.25,
    inner: 1.46, outer: 2.44, pocket: site.mirror ? 1 as const : -1 as const,
    opaque: 0xd9e6d6, trim: 0x707e82, stripe: 0x308072,
  }
  const left = centre - opening/2, right = centre + opening/2
  const walls = [
    box(0, -depth + wall/2, width, wall),
    ...[-1,1].map((d) => box(d * (half - wall/2), back/2, wall, -back)),
    box((left - inner)/2, -wall/2, inner+left, wall),
    box((right + inner)/2, -wall/2, inner-right, wall),
  ]
  const bowl = box(side*(inner-0.75), back+0.481, 1.327, 0.962, 0.96)
  const wash = box(side*(inner-0.246), back+1.685, 0.492, 1.88, 1.08)
  const ostomy = box(-side*(inner-1), back+0.312, 0.823, 0.624, 1.1)
  const changing = box(-side*(inner-0.342), -depth*0.46, 0.684, site.changing==='infant' ? 0.94 : 1.792, 1.02)
  const mat = site.changing==='adultAndDressing' ? box(-side*(inner-0.403), -0.481, 0.806, 0.32, 0.9) : undefined

  const service = (kind: string, u: number, v: number, w: number, d: number,
    title: string, titleEn: string, titleJp: string, aliases: string[]) => {
    const rect = area(u,v,w,d)
    g.pin(y,u,v,id+kind,'rail',zh+' · '+title,en+' · '+titleEn,jp+' '+titleJp,
      '无障碍洗手间内的'+title+'。', titleEn+' inside the accessible restroom.',
      {arrival:[{...rect,exclude:solids}],aliases})
    return rect
  }
  const infant = site.changing==='infant'
  const changingPoint = service(infant ? 'BabyChanging' : 'AdultChanging',
    -side*(inner-1.391), changing.v, 1.18, 1.28,
    infant ? '换尿布台' : '成人护理台', infant ? 'Baby Changing Table' : 'Adult Changing Bench',
    infant ? 'おむつ交換台' : '大型多目的シート', infant ? ['尿布台','おむつ替え'] : ['多用途台','介護ベッド'])
  // In a short room the extended changing bench reaches the basin's
  // approach. Stand beside its end, clear of both fixtures.
  const basinV=back+1.278
  const approachU=basinV>changing.v-changing.d/2-0.32 ? -side*(inner-1.238) : ostomy.u
  const ostomyPoint = service('Ostomy',approachU,basinV,1.16,1.05,
    '造口清洗台','Ostomy Basin','オストメイト用設備',['オストメイト','ostomate'])
  g.pin(y,side*0.38,-1.337,door.id,'rail',zh+' · 无障碍洗手间',
    en+' · Accessible Restroom',jp+' 車椅子対応トイレ',
    '独立移门内有扶手、造口清洗台和'+(infant ? '换尿布台。' : '大型护理台。'),
    'Sliding door, grab bars, ostomy basin and '+(infant ? 'baby changing table.' : 'adult changing bench.'),
    {arrival:[{...area(0,(back-0.32)/2,2*inner,-back-0.32),exclude:[...solids,changingPoint,ostomyPoint]}],
      aliases:['バリアフリートイレ','多機能トイレ','无障碍卫生间','轮椅','Accessible WC']})
  return { site, door, centre, side, inner, back, walls, bowl, wash, ostomy, changing, mat }
}

export const centralCarePlan = floorplan()
const g = centralCarePlan.at()
const h = 4.1
export const centralAccessible = careSuite(centralCarePlan, {
  x:44.8, y:0, z:-34.5, yaw:Math.PI/2, width:4.88, depth:5, h,
  id:'central', label:['中央售票厅东侧','Central Ticket Hall East','中央きっぷうりば裏 改札外'],
  finish:'checker',changing:'adult',
})

// JR's 1F navigation views show three separate openings. A return screen
// behind each open entrance shields the private cubicles. The room sizes,
// number of basins and stall spacing are scaled to the ticket-office shell.
const { width, z } = centralAccessible.site
const north = z-width/2, south = z+width/2
const wall = (x0: number, x1: number, z0: number, z1: number, height = h) => {
  const rect = { x0, x1, z0, z1, height, y:0 }
  centralCarePlan.fixtures.push(rect)
  return rect
}
export const careReturns = [
  wall(39.8,45.91,-42.42,-42.25),
  wall(39.8,45.91,-26.17,-26),
  wall(44.8,45.91,north,north+0.14),
  wall(44.8,45.91,south-0.14,south),
  wall(44.8,44.96,north+0.14,-36.68),
  wall(44.8,44.96,-34.9,south-0.14),
]
function washroom(women: boolean) {
  const z0 = women ? -42.25 : south, z1 = women ? north : -26.17
  const portal = women ? -38.2 : -31.05
  const width = 1.88
  const walls = [
    wall(45.71,45.91,z0,portal-width/2),
    wall(45.71,45.91,portal+width/2,z1),
    women ? wall(43.88,44.049,-39.216,z1) : wall(43.88,44.049,z0,-29.91),
  ]
  const rear = wall(39.8,41.48,z0,z1)
  const sinks = women ? wall(41.57,44.47,z0,z0+0.599,1.04) : wall(41.57,44.47,z1-0.599,z1,1.04)
  const basins = { ...sinks, count:3, dir:women ? 1 as const : -1 as const }
  const vanity = women ? wall(41.57,43.8,z1-0.319,z1,1) : undefined
  const urinals = women ? undefined : wall(41.57,43.81,z0,z0+0.581,1.22)
  const exclude = [rear,...walls,sinks,...(vanity ? [vanity] : []),...(urinals ? [urinals] : [])]
  const id = women ? 'centralWomenRestroom' : 'centralMenRestroom'
  g.pin(0,42.66,women ? -40.16 : -28.94,id,'rail',
    '中央售票厅东侧 · '+(women ? '女洗手间' : '男洗手间'),
    'Central Ticket Hall East · '+(women ? "Women's" : "Men's")+' Restroom',
    '中央きっぷうりば裏 改札外 '+(women ? '女子トイレ' : '男子トイレ'),
    '闸外东侧通路'+(women ? '北' : '南')+'侧入口，绕过隔墙进入洗手区。',
    'Public wash area inside the '+(women ? 'north' : 'south')+' entrance behind the central ticket office.',
    {arrival:[{x0:rear.x1,x1:45.52,y:0,z0,z1,exclude}],
      aliases:women ? ['中央女厕','女性トイレ'] : ['中央男厕','男性トイレ']})
  return { id, women, walls, rear, basins, vanity, urinals, z0, z1, portal, width }
}

export const centralWashrooms = [washroom(true),washroom(false)]
export const centralCareViews = [
  ['central-care-east',47.85,0,-36.99,44.7,-34.88,-0.035,1.62],
  ['central-care-women',43.19,0,-39.92,42.26,-42.29,0.04,1.56],
  ['central-care-accessible',43.57,0,-34.26,40.4,-35.18,0.181,1.18],
  ['central-care-inside-out',42.53,0,-34.78,45.6,-35.74,0.045,1.24],
  ['central-care-men',42.63,0,-29.72,44.12,-26.58,0.09,1.42],
] as const
