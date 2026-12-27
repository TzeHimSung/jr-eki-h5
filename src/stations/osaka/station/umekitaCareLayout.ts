import { orientedRect, type Point } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { umekitaFrame, umekitaLine } from './jrGateLayout.ts'

// B1 beside stair 97. The JR plan and Travel Watch entrance photo establish
// the single open side and the staggered red / blue screens. Rear dimensions
// are approximate; fixture counts follow the June 2025 NatsuTV survey.
export const umekitaCarePlan = floorplan()
const at = umekitaCarePlan.at(umekitaFrame)
const { y } = umekitaLine
export const umekitaCare = { x0: -56.8, x1: -39.54, z0: -23.6, z1: -9.22, h: 2.55 } as const
const { x0, x1, z0, z1, h } = umekitaCare
export const umekitaCareCeiling = {
  id: 'umekitaCareCeiling', y, clear: h - 0.08, top: y + 4.3,
  outline: [at.point(x0, z0), at.point(x1, z0), at.point(x1, z1), at.point(x0, z1)],
}

function box(x0: number, x1: number, z0: number, z1: number, height: number = h) {
  at.block(y, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, height)
  return { x0, x1, z0, z1 }
}

export const umekitaCareWalls = {
  rear: box(x0, -54.9, z0, z1),
  north: box(-54.9, -46.42, z0, -23.42),
  south: box(-54.9, -43.12, -9.4, z1),
  pillar: box(-43.12, x1, -10.32, z1),
  near: box(-43.48, x1, z0, -14.68),
  far: box(-46.42, -43.48, z0, -16.75),
  end: box(-48.43, -46.42, -23.42, -21.1),
  divider: box(-54.9, -48.61, -16.34, -16.16),
  blue: box(-48.61, -48.43, -18.42, -12.68),
  screen: box(-48.43, -45.14, -12.86, -12.68),
  red: box(-45.14, -44.96, -12.86, -11.31),
}
const { rear, north, south, pillar, near, far, end, divider, blue, screen, red } = umekitaCareWalls
export const umekitaCareApproach: Point = [-38, (pillar.z0 + near.z1) / 2]
export const umekitaBasins = [
  { ...box(-53.45, -48.95, divider.z1, -15.58, 0.96), count: 5, dir: 1 },
  { ...box(-53, -49.4, -16.92, divider.z0, 0.96), count: 4, dir: -1 },
] as const
export const umekitaUrinals = { ...box(-54.67, -48.7, north.z1, -22.85, 1.2), count: 7 }
export const umekitaDoors = [
  { x: -41.75, z: near.z1, zh: '入口侧', jp: '手前', en: 'Entrance Side' },
  { x: (far.x0 + far.x1) / 2, z: far.z1, zh: '里侧', jp: '奥', en: 'Inner Door' },
] as const
export const umekitaStallCounts = { women: 6, men: 5, accessible: umekitaDoors.length } as const

// There is already a paid floor under the entire room. Transform arrival
// polygons just once; using the rotated room's AABB would cross both walls.
function area(x0: number, x1: number, z0: number, z1: number) {
  const [x, z] = at.point((x0 + x1) / 2, (z0 + z1) / 2)
  return { ...orientedRect(y, x, z, x1 - x0, z1 - z0, umekitaFrame.yaw), exclude: umekitaCarePlan.fixtures }
}
const women = [
  area(rear.x1, blue.x0, divider.z1, south.z0),
  area(blue.x0, red.x1, screen.z1, south.z0),
]
const men = [
  area(rear.x1, blue.x0, north.z1, divider.z0),
  area(blue.x0, far.x0, end.z1, far.z1),
]
const doors = umekitaDoors.map(({ x, z }) => area(x - 0.72, x + 0.72, z, z + 0.98))
const lobby = area(blue.x1, x1 - 0.18, far.z1, south.z0)
at.pin(y, -41.26, umekitaCareApproach[1], 'umekitaSensorRestrooms', 'rail',
  '梅北地下口感应洗手间', 'Umekita B1 Sensor Restrooms', 'うめきた地下口改札内 お手洗い・トイレDX',
  '洗手间前厅在通往 23、24 番站台的 97 号梯旁，入口左侧有银杏灯柱，上方有三块空位显示屏。',
  'The lobby beside stair 97 for platforms 23 and 24, under three occupancy displays next to the ginkgo sign.',
  { arrival: [{ ...lobby, exclude: [...lobby.exclude, ...doors, ...women, ...men] }],
    aliases: ['梅北洗手间', '梅北卫生间', '梅北地下口 传感器洗手间', 'うめきたトイレ', 'Umekita toilets'] })
at.pin(y, -51.2, -14.3, 'umekitaWomenRestroom', 'rail',
  '梅北地下口女洗手间', "Umekita Women's Restroom", 'うめきた地下口改札内 女性トイレ',
  '从红色标识左侧绕过隔墙，盥洗区有五个洗手盆。',
  'Turn left at the red sign and follow the partition around to the five washbasins.',
  { arrival: women, aliases: ['梅北女厕', '女子トイレ', "women's WC"] })
at.pin(y, -51.2, -18.2, 'umekitaMenRestroom', 'rail',
  '梅北地下口男洗手间', "Umekita Men's Restroom", 'うめきた地下口改札内 男性トイレ',
  '在前厅深处的蓝色标识前右转，绕过隔墙后有四个洗手盆。',
  'Turn right at the blue sign at the back of the lobby and follow the partition around to the four washbasins.',
  { arrival: men, aliases: ['梅北男厕', '男子トイレ', "men's WC"] })
for (const [i, door] of umekitaDoors.entries()) {
  at.pin(y, door.x, door.z + 0.68, 'umekitaAccessibleRestroom' + (i + 1), 'rail',
    '梅北地下口无障碍洗手间（' + door.zh + '）', 'Umekita Accessible Restroom · ' + door.en,
    'うめきた地下口改札内 バリアフリートイレ（' + door.jp + '）',
    '从银杏灯柱进入前厅，右手边第' + (i + 1) + '扇绿色移门前。',
    'At the ' + (i ? 'second' : 'first') + ' green sliding door on the right after the ginkgo sign.',
    { arrival: [doors[i]], aliases: ['梅北无障碍卫生间', '多機能トイレ', '車いす', 'accessible WC'] })
}
