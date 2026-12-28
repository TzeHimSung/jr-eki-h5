import { contains, onRamp, orientedRect, rampY, type Spawn, type Pos } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { eastDiningBounds } from './eastDiningLayout.ts'

export const southPassage = floorplan()
const g = southPassage.at()

// Both ends of this public stair face the arcade to the south. The shorter
// flight rises north from QB HOUSE, then turns right under the 1F slab.
const front = 51.56
const turnZ = 42.48
const halfY = -4.35
const footZ = 45.31
const lower = g.stairs(-6, 57.893, footZ, 57.893, turnZ, 1.32, false, halfY + 6)
const upper = g.stairs(halfY, 60.697, turnZ, 60.697, front, 1.197, false, -halfY)
const landing = { x0: lower.to.x - lower.w, x1: upper.from.x + upper.w, z0: turnZ - 2.38, z1: turnZ, y: halfY }
g.floor(landing.y, landing.x0, landing.z0, landing.x1, landing.z1, 'subway')
const passage = { x0: landing.x0, x1: lower.from.x + lower.w, z0: footZ, z1: 52.1, y: -6 }
g.floor(-6, passage.x0 - 0.2, passage.z0, passage.x1 + 0.2, passage.z1, 'subway')
export const southReturn = { upper, lower, landing, passage }

// From the JR gate this is the *other* way down, on the left, between
// the takeaway wing and Metro exit 8. Both runs point southeast.
export const southMetro = g.stairs(-6, 116.18, 58.17, 107.32, 50.22, 2.48)
southMetro.landings = { count: 1, length: 1.36 }
g.polygon(-6, [[92.36, 52.7], [110.5, 52.7], [123.9, 49.6], [125.3, 52.71],
  [125.3, 60.56], [117.24, 65.26], [111.12, 64.88], [100.54, 60.47], [92.36, 60.47]], 'subway')

g.pin(-6, lower.from.x, footZ + 0.945, 'crostSouthStair', 'mall',
  'CROST 南口折返楼梯', 'CROST South Gate Stairs', 'クロスト 南口階段',
  'QB HOUSE 与 SUIT SELECT 之间。上短阶后向右折返，出口在华夫饼柜旁。',
  'Between QB House and Suit Select. Turn right on the landing for the waffle counter outside JR South Gate.',
  { arrival: [orientedRect(-6, lower.from.x, footZ + 0.945, 2.35, 1.75, 0)], aliases: ['CROST stairs', '南口小梯', 'マネケン横階段'] })
const foot = southMetro.from
const x = foot.x - southMetro.dx * 1.53, z = foot.z - southMetro.dz * 1.53
g.pin(-6, x, z, 'southMetroSteps', 'rail',
  '南口东侧楼梯 · 往御堂筋线', 'South Gate East Stairs for the Midosuji Line', '南口東側階段 地下鉄御堂筋線方面',
  '从 JR 南口出闸左转下两段宽阶。地下沿通道向东往地铁，向西是 CROST 东街。',
  'Take the wide stairs left of the JR South Gate exit. The Metro passage is east and CROST is west.',
  { arrival: [orientedRect(-6, x, z, 4.52, 2.71, Math.atan2(southMetro.dx, southMetro.dz))],
    aliases: ['南口斜梯', 'South Gate Metro stairs', '南口 地下鉄方面'] })

// 15 and 16 back onto a locker recess facing the gate. 17-19 back
// onto the restaurant kitchens, with no public passage through the row.
const westEdge = upper.from.x - upper.w - 0.075
const eastEdge = landing.x1 + 0.094
const depth = 2.602
const back = front - depth
const west = 51.27
const westBack = eastDiningBounds.z1
const h = 3.234
export const counterBack = g.block(0, (west + westEdge)/2, (back + westBack)/2, westEdge-west, back-westBack, 0, h)

type Names = [zh: string, en: string, jp: string]
function windowBay(num: number, id: string, start: number, end: number, names: Names, aliases: string[], zh: string, en: string) {
  const x = (start + end) / 2, w = end - start
  const z = front - depth / 2
  const bay = { id, num, x, z, w, d: depth, y: 0, h, yaw: 0 }
  g.block(0, x, z, w, depth, 0, h)
  g.pin(0, x, front + 1.138, id, 'mall', names[0]+' · 南口', names[1]+' · South Gate', names[2]+' JR大阪駅店',
    zh, en, { arrival: [orientedRect(0, x, front + 1.015, w - 0.16, 1.8, 0)], aliases: [...names, ...aliases] })
  return bay
}

export const mannekenCounter = windowBay(16, 'mannekenOsaka', eastEdge, 65.968,
  ['玛内肯比利时华夫饼', 'Manneken Belgian Waffles', 'マネケン'], ['Manneken','华夫饼','比利时华夫饼','マネケンJR大阪駅店'],
  '从南口出闸右转，经过银座西川面包柜。招牌转角旁的小楼梯下通 CROST。',
  'Turn right out of the JR South Gate, past Ginza Nishikawa. The stairs beside the waffle counter lead to CROST.')
export const southWindows = [
  windowBay(15, 'southGinza', 65.968, 68.83,
    ['银座西川吐司','Ginza Nishikawa','銀座に志かわ'], ['銀座に志かわ 大阪駅店','食パン','银座吐司'],
    '南口闸外西侧的吐司柜，布帘朝向南廊，背后是寄存柜。',
    'The bread counter just west of the gates. Look for its split cloth curtain facing the south passage.'),
  mannekenCounter,
  windowBay(17, 'southGozasoro', 56.775, westEdge,
    ['御座候回转烧','Gozasoro','御座候'], ['回转烧','御座候 大阪駅店','回転焼き','Gozasourou'],
    '南口小楼梯西侧，隔着柜面可以看到红豆与白豆回转烧的烤盘。',
    'Griddles for red and white bean cakes are just behind the counter west of the CROST stairs.'),
  windowBay(18, 'southKannonya', 54.088, 56.775,
    ['观音屋芝士蛋糕','Kannonya','観音屋'], ['观音屋','観音屋JR大阪駅店','デンマークチーズケーキ'],
    '南口外的红白格芝士蛋糕柜，在御座候与泡芙工房之间。',
    'A red and white cheesecake counter between Gozasoro and Beard Papa\'s outside the gates.'),
  windowBay(19, 'southBeardPapa', west, 54.088,
    ['贝儿爸爸泡芙',"Beard Papa's",'ビアードパパ'], ['泡芙','贝儿爸爸','Beard Papa','ビアードパパの作り立て工房'],
    '靠中央厅东侧通道的黄色招牌泡芙柜。向东经过小梯可到南口。',
    'The yellow cream puff counter by Central Court. Continue east past the stairs to JR South Gate.'),
]
export const southWindowStaff = southWindows.map(s => ({
  x:s.x+0.316, z:s.z-0.01, y:s.y, yaw:s.yaw, role:'food' as const,
}))
export const southQueue: Spawn[] = [mannekenCounter, southWindows[2]].map(s => ({
  x:s.x-0.51, z:front+0.82, y:0, yaw:Math.PI,
}))
const [stairPin, metroPin] = southPassage.pins
const apron = { x0: west, x1: eastEdge+8, y: 0, z0: front, z1: front+4.62 }
export function southPassageZone(p: Pos, gate: typeof stairPin) {
  if (p.y === apron.y && contains(apron,p.x,p.z)) return gate
  if (p.y >= 0 || p.y < -6) return
  if (p.y === landing.y && contains(landing,p.x,p.z)) return stairPin
  if (p.y === passage.y && contains(passage,p.x,p.z)) return stairPin
  for (const r of southPassage.ramps)
    if (onRamp(r,p.x,p.z) && Math.abs(rampY(r,p.x,p.z)-p.y) < 0.1) return r === southMetro ? metroPin : stairPin
}
export const southPassageViews = [
  ['south-windows-west', 57.921, 0, 55.6, 53.867, front, -0.062, 1.96],
  ['mido-manneken-south', 61.29, 0, 54.81, 64.71, front, -0.08, 1.71],
  ['south-stair-down', upper.to.x, 0, front + 1.32, upper.to.x, turnZ, 0.35, 1.48],
  ['south-stair-up', lower.from.x, -6, 50.328, lower.from.x, turnZ, -0.032, 1.0],
  ['crost-qb-return', 63.2, -6, 47.13, 58.9, 47.13, -0.035, 1.04],
  ['crost-shirts-east', 62.4, -6, 55.11, 67.68, 51.31, -0.017, 1.7],
  ['crost-shirts-aisle', 68.421, -6, 50.61, 62.617, 49.842, 0.014, 0.972],
  ['south-metro-sign', 103.419, 0, 49.21, 108.16, 50.13, -0.123, 2.05],
  ['south-stair-turn', lower.to.x, halfY, turnZ-1.18, upper.from.x, turnZ+0.5, -0.06, 0.92],
  ['south-stair-lockers', 70.433, 0, 48.036, 64.098, 47.548, 0.034, 1.2],
  ['south-metro-down', 105.81, 0, 48.93, foot.x, foot.z, 0.317, 1.68],
  ['south-metro-up', 117.9, -6, 59.662, 107.32, 50.22, -0.159, 2.13],
] as const
