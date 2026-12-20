import { localPoint, type Point } from '../../../../core/world.ts'
import { hankyu } from './eastLayout.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { shops, type Dish } from '../interiors/retailRows.ts'
import type { Lease } from '../interiors/retail-print.ts'

// Hankyu Sanbangai North B2F — UMEDA FOOD HALL (ウメダフードホール).
// Verified 2026 kitchen & cafe roster across four perimeter wings around a
// central dining hall with bar pergola, connected to Sanbangai North B1 by
// twin paired up/down escalators on the west and east spines.
export const foodHallPlan = floorplan()
const k = foodHallPlan.at(hankyu)
const { row, rows: foodHallRows } = shops(foodHallPlan)
export { foodHallRows }
const pi = Math.PI

// Grand B2 dining hall floor slab directly beneath Sanbangai North B1.
k.floor(-12, -51.5, -216, 30.5, -141, 'gallery')

// Twin paired B2 <-> B1 escalators landing cleanly onto Sanbangai North B1's
// west (u = -45.61) and east (u = 23.56) main concourse spines.
k.stairs(-12, -45.61, -192, -45.61, -180, 1.82, 'pair')
k.stairs(-12, 23.56, -158, 23.56, -146, 1.82, 'pair')

function kitchen(u: number, v: number, l: number, a: number, d: number, stores: Lease[], meals: Dish[]) {
  row(hankyu, -12, u, v, l, a, d, stores, 4.15, meals)
  const ends = [-l / 2, l / 2].map((i) => localPoint(u, v, a, i, 0))
  const back = [l / 2, -l / 2].map((i) => localPoint(u, v, a, i, -d))
  k.polygon(-12, [...ends, ...back], 'gallery')
}

// North noodle & seafood wing (6 kitchens, facing south into dining hall)
kitchen(
  -11,
  -210.2,
  66,
  0,
  5.4,
  [
    ['宮武讃岐うどん', 'bento', '#efe4ce', '#32251d'],
    ['どうとんぼり神座', 'bento', '#923427', '#fff5e4'],
    ['四川辣麺', 'bento', '#8a201b', '#ffe9b8'],
    ['舎鈴', 'bento', '#28303b', '#f6efe0'],
    ['らーめん玉', 'bento', '#3d281f', '#ffe7be'],
    ['大阪・堂島 とろ家', 'bento', '#1b3854', '#f7f2e5'],
  ],
  ['udon', 'ramen', 'ramen', 'ramen', 'ramen', 'seafood'],
)

// South meat & Asian wing (5 kitchens, facing north into dining hall)
kitchen(
  -16,
  -146.8,
  54,
  pi,
  5.4,
  [
    ['みそかつ 矢場とん', 'bento', '#b52d23', '#fff7e6'],
    ['1ポンドステーキ タケル', 'bento', '#2e2624', '#f5c86b'],
    ['仙台牛たん 三代目 文治', 'bento', '#42332a', '#f5e8d0'],
    ['ダパイダン105', 'bento', '#a62b26', '#ffebba'],
    ['越南路（エツナンルー）', 'bento', '#1e614a', '#fff8e6'],
  ],
  ['grill', 'steak', 'grill', 'chinese', 'thai'],
)

// East bar, Italian & cafe wing (4 kitchens, facing west into dining hall)
kitchen(
  25.5,
  -187,
  40,
  -pi / 2,
  4.6,
  [
    ['リ・エント楽韓堂', 'bento', '#592424', '#ffebcc'],
    ['イタリアンダイニング ペスカ', 'bento', '#2a4d3c', '#fff7e8'],
    ['ラグー', 'bento', '#3d2c28', '#f2dfc2'],
    ['BURN SIDE ST CAFE', 'coffee', '#3b2b22', '#f8efe0'],
  ],
  ['korean', 'pizza', 'grill', 'coffee'],
)

// West sweets & bakery cafe wing (2 kitchens, facing east into dining hall)
kitchen(
  -46.8,
  -161.5,
  24,
  pi / 2,
  4.5,
  [
    ['YORKYS Creperie / sucréuf', 'patisserie', '#f7ede0', '#6e3928'],
    ['&COFFEE MAISON KAYSER', 'coffee', '#2b2421', '#e8caa0'],
  ],
  ['cakes', 'coffee'],
)

// Central bar pergola island + 8 spacious dining seating clusters.
export const hallBar = { u: -11, v: -178, w: 8.6, d: 5.2 }
k.block(-12, hallBar.u, hallBar.v, hallBar.w, hallBar.d, 0, 3.6)

export const diningBays: { u: number; v: number; w: number; d: number; kind: 'booth' | 'long' }[] = [
  { u: -29, v: -195, w: 6.8, d: 3.6, kind: 'long' },
  { u: -11, v: -195, w: 6.8, d: 3.6, kind: 'booth' },
  { u: 7, v: -195, w: 6.8, d: 3.6, kind: 'long' },
  { u: -29, v: -178, w: 6.8, d: 3.6, kind: 'booth' },
  { u: 7, v: -178, w: 6.8, d: 3.6, kind: 'booth' },
  { u: -29, v: -161, w: 6.8, d: 3.6, kind: 'long' },
  { u: -11, v: -161, w: 6.8, d: 3.6, kind: 'booth' },
  { u: 7, v: -161, w: 6.8, d: 3.6, kind: 'long' },
]
for (const bay of diningBays) {
  k.block(-12, bay.u, bay.v, bay.w, bay.d, 0, 1.35)
}

// Structural brick-and-timber piers flanking the central dining aisles.
export const hallColumns: Point[] = [
  [-38, -202],
  [-20, -202],
  [-2, -202],
  [16, -202],
  [-38, -170],
  [-20, -170],
  [-2, -170],
  [16, -170],
  [-38, -153],
  [-20, -153],
  [-2, -153],
  [16, -153],
]
for (const [u, v] of hallColumns) {
  k.block(-12, u, v, 0.96, 0.96, 0, 4.35)
}

// Searchable B2 destination pins & lively dining hall pedestrian lanes.
k.pin(
  -12,
  -11,
  -185.5,
  'umedaFoodHall',
  'mall',
  '梅田美食大厅 UMEDA FOOD HALL',
  'UMEDA FOOD HALL (Sanbangai B2)',
  '阪急三番街 北館 B2F ウメダフードホール',
  '阪急三番街北馆地下二层的大型开放式美食大厅，汇集神座拉面、宫武赞岐乌冬、矢场猪排、YORKYS 可丽饼等 18 家餐饮与甜品名店。',
  'Spacious food hall in Hankyu Sanbangai North B2 featuring 18 kitchens and cafes including Kamukura Ramen, Miyatake Udon, Yabaton, and YORKYS Creperie.',
)
k.pin(
  -12,
  -36,
  -161.5,
  'umedaFoodHallSweets',
  'mall',
  'UMEDA FOOD HALL 甜品咖啡区',
  'UMEDA FOOD HALL Cafe & Sweets',
  'ウメダフードホール カフェ・スイーツゾーン',
  '美食大厅西侧的甜品与烘焙咖啡区，有 YORKYS Creperie 可丽饼和 MAISON KAYSER 咖啡。',
  'West sweets and cafe corner of UMEDA FOOD HALL with YORKYS Creperie and &COFFEE MAISON KAYSER.',
)

k.lane(-12, -39, -205.5, 19, -205.5, 14)
k.lane(-12, -39, -151.5, 16, -151.5, 12)
k.lane(-12, -39, -187, 19, -187, 12)
k.lane(-12, -39, -169, 19, -169, 10)
k.lane(-12, -20, -205, -20, -152, 8)
k.lane(-12, -2, -205, -2, -152, 8)
k.lane(-12, 19, -205, 19, -162, 8)
