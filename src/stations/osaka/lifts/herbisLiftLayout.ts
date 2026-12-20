import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint, type Point, type Pos } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { herbisAxis, inHerbis } from '../districts/west/herbisLayout.ts'

// Local level numbers deliberately differ from the station map. The
// street bus stops are B1; the gate-free underground cross street is B2.
export const herbisLift: LiftBank & { ref: '6-71'; shaft: NonNullable<LiftBank['shaft']> } = {
  ref: '6-71',
  x: -227.1,
  z: 152.2,
  offset: 0,
  levels: [-6, 0, 6],
  numbers: [-2, -1, 1],
  shaft: { yaw: herbisAxis.yaw + Math.PI / 2, width: 2.72, depth: 3.04, approach: 1.54, sides: [1, -1, -1] },
  name: { 'zh-CN': 'HERBIS · 6-71 电梯', en: 'Herbis · Lift 6-71' },
  stops: [
    { 'zh-CN': '花园大道・JR 大阪站', en: 'Garden Avenue / JR Osaka' },
    { 'zh-CN': '机场巴士・高速巴士', en: 'Airport & expressway buses' },
    { 'zh-CN': '办公楼入口・露台', en: 'Office entrance / Terrace' },
  ],
}
export const herbisLink = floorplan()
const g = herbisLink.at()
const axial = herbisLink.at(herbisAxis)
const b = herbisLift
const names = [
  ['花园大道', 'Garden Avenue', 'ガーデンアベニュー'],
  ['巴士总站', 'Bus Terminal', 'バスのりば'],
  ['露台', 'Terrace', 'オフィス入口'],
]
for (const [i, y] of b.levels.entries()) {
  const h = y === 6 ? 3.89 : 6
  g.block(y, b.x, b.z, b.shaft.width, b.shaft.depth, b.shaft.yaw, h)
  const p = landing(b, y)
  const title = liftFloor(b.numbers[i])
  const [zh, en, jp] = names[i]
  g.pin(
    y,
    p.x,
    p.z,
    'herbisLift' + title.replace('F', ''),
    'rail',
    'HERBIS ' + zh + '电梯',
    'Herbis Lift · ' + en,
    '6-71 ハービス ' + title + ' ' + jp,
    '6-71 贯通电梯。HERBIS 的 B2 与 KITTE 的 B1 相通，B1 是街面的巴士乘车处，1F 是上方步道。',
    'Lift 6-71: Herbis B2 connects to KITTE B1. Herbis B1 serves the street bus terminal and 1F the upper walk.',
  )
}

// OSM w1322885759/60 and the two independent ways out at 6-71. Keep
// the street mouth of w1314094124 but lengthen the run for the 6 m rise.
g.passage(
  -6,
  [
    [-227.1, 152.2],
    [-217.8, 152],
    [-208.7, 152],
  ],
  6.47,
  'subway',
)
g.floor(-6, -229.5, 146.74, -211.85, 156.86, 'subway')
g.passage(
  -6,
  [
    [-217.8, 152],
    [-217.8, 160.44],
    [-218.13, 165.48],
  ],
  5.3,
  'subway',
)
g.stairs(-6, -214.39, 152, -204.5, 151.9, 1.203)
g.floor(0, -216.033, 148.53, -202.58, 156.01, 'sidewalk')
export const alcoveDepth = 2.108
const reveal = herbisLink.at({ ...b, yaw: b.shaft.yaw })
for (const d of [-1, 1]) reveal.block(-6, d * 3.513, alcoveDepth - 3.07, 4.306, 6.14, 0, 4.305)
reveal.block(-6, 0, -2.91, 2.734, 2.781, 0, 4.3)
export const archColumns = [-220.52, -214.82]
for (const x of archColumns) g.block(-6, x, 146.976, 2.091, 1.248, 0, 4.328)
export const galleryGate = { x: -217.8, z: 157.283, half: 1.27 }
for (const d of [-1, 1]) g.block(-6, galleryGate.x + d * 1.967, galleryGate.z, 1.392, 0.186, 0, 3.97)
const [u, v] = inHerbis(b.x, b.z)
axial.floor(0, u - 5.67, v - 2.016, u + 2.716, v + 2.819, 'sidewalk')

// Only the public perimeter and the vestibule of the office block are
// modelled here. Do not use a mall-floor rectangle across the rental units.
export const terraceRing: Point[] = [
  [-22.593, -0.716],
  [24.311, -0.716],
  [29.07, -4.261],
  [37.44, -4.261],
  [37.44, 4.41],
  [29.71, 3.288],
  [17.29, 2.479],
  [6.94, 2.16],
  [-22.593, 3.384],
]
axial.polygon(6, terraceRing, 'footbridge')
export const office = { x: -16.516, z: 2.983, yaw: Math.PI + 0.04107 }
const [ox, oz] = localPoint(office.x, office.z, office.yaw, 0, 0.412)
axial.block(6, ox, oz, 6.631, 0.849, office.yaw, 4.217)
export const borders = [-20.32, -11.186, -4.377, 3.369, 10.768, 18.387]
for (const x of borders) axial.block(6, x, -0.486, 1.46, 0.378, 0, 1.176)

axial.pin(
  6,
  -16.516,
  0.747,
  'herbisOffice',
  'mall',
  'HERBIS ENT 办公楼入口',
  'Herbis ENT Office Terrace',
  'ハービスENT オフィスタワー 1F 入口',
  '巴士总站上方的 1F 公共步道。东侧的 6-71 电梯通往巴士站和花园大道，不开放办公楼内部。',
  'The 1F public terrace above the bus terminal. Lift 6-71 at the east end serves the bus stops and Garden Avenue. Offices are private.',
)
axial.lane(6, -19.8, 0.541, 26.1, 0.536, 5)

export function onHerbisTerrace(x: number, z: number) {
  if (x < -291 || x > -217 || z < 143 || z > 169) return false
  const [a, c] = inHerbis(x, z)
  return a > -22.73 && a < 37.6 && c > -4.48 && c < 4.54
}

export function herbisFloor(p: Pos) {
  if (Math.abs(p.x - b.x) > 64 || Math.abs(p.z - b.z) > 25) return
  const [a, c] = inHerbis(p.x, p.z)
  if (p.y === -6 && a > 30 && a < 44.55 && c > -6.16 && c < 3.994) return 'B2'
  if (p.y === 0 && a > -23.625 && a < 35.36 && c < 12.165 && c > (a > 25 ? -4.064 : -0.716)) return 'B1'
  if (p.y === 6 && a > -23.067 && a < 38.15 && c > -4.91 && c < 5.047) return '1F'
}
