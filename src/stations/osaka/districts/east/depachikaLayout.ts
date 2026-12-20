import { localPoint, type Point } from '../../../../core/world.ts'
import { arcade } from './eastLayout.ts'
import { curtain, floorplan } from '../../../../kit/floorplan.ts'
import { counterStaff, shops } from '../interiors/retailRows.ts'
import type { CaseKind, FoodCase } from './depachikaCases.ts'

// The department's service wing crosses underneath the tall 1F window
// arcade. Neither its outline nor its doors coincide with the upper floors.
export const foodPlan = floorplan()
const a = foodPlan.at(arcade),
  ground = foodPlan.at()
const { building, fronts: foodEdges } = curtain(foodPlan)
export { foodEdges }
export const foodOutline: Point[] = [
  [-66.1, 39.5],
  [-17, 8.5],
  [-5.28, 8.5],
  [-5.28, 55.2],
  [36, 55.2],
  [41.16, 59.2],
  [41.16, 70.9],
  [36, 75.9],
  [-5.28, 75.9],
  [-5.28, 129.5],
  [-15.4, 137.77],
  [-28.4, 137.77],
  [-37.35, 130.16],
  [-42.16, 120.4],
  [-46.79, 90.3],
  [-49.1, 89.74],
  [-49.1, 65.62],
  [-57.93, 65.62],
  [-62.2, 61.11],
  [-66.1, 51.21],
]
building(arcade, foodOutline, -6, [
  [0, -36.85, 6.42],
  [5, 65.45, 5.33],
  [9, -10.71, 5.86],
  [11, -32.5, 5.86],
  [19, 44.07, 5.7],
])
export const entries = foodEdges.filter((e) => e.open).map((e, i) => ({ ...e, number: [5, 6, 1, 2, 3][i] }))
for (const { x, z, length, yaw } of entries)
  for (const side of [-1, 1]) {
    const [u, v] = localPoint(x, z, yaw, side * (length / 2 - 0.281), 0)
    a.block(-6, u, v, 0.579, 0.461, yaw)
  }
a.passage(
  -6,
  [
    [-63.72, 44.07],
    [-69.11, 44.07],
    [-74.07, 37.72],
    [-82.7, 38.1],
  ],
  8.4,
  'subway',
)
a.passage(
  -6,
  [
    [-35.21, 23.64],
    [-40.69, 12.34],
  ],
  7.96,
  'subway',
)
a.passage(
  -6,
  [
    [37.2, 65.45],
    [47.21, 65.45],
    [51.76, 63.5],
    [64.2, 63.5],
  ],
  6.04,
  'subway',
)
a.passage(
  -6,
  [
    [-30.11, 131.71],
    [-37.52, 141.18],
    [-33.12, 147.06],
  ],
  8.28,
  'subway',
)
a.passage(
  -6,
  [
    [-13.61, 131.67],
    [-4.88, 142.88],
    [4.7, 143.3],
  ],
  8.66,
  'subway',
)
// The 1F escalator landings are immediately below the corresponding 2F
// flights. Both directions use the same longitudinal grade.
a.stairs(-6, -22.41, 34.85, -22.41, 24.91, 2.021, true)
a.stairs(-6, -42.72, 90.09, -42.72, 76, 2.41, true)
a.lane(-6, -64.24, 44.18, -47.11, 44.18, 6)
a.lane(-6, -46.24, 62.97, 38.8, 62.97, 16)
a.lane(-6, -28.65, 77.21, -28.65, 121.85, 11)
a.lane(-6, -36.68, 51.91, -36.68, 28.61, 8)
a.lane(-6, -7.91, 78.31, -7.91, 123.61, 8)
a.pin(
  -6,
  -26.48,
  65.19,
  'hankyuFood',
  'mall',
  '阪急百货食品馆',
  'Hankyu Food Hall',
  '阪急うめだ本店 地下1階 食品',
  '北侧有和菓子、蛋糕和面包，南侧是熟食和便当。东面的细长通道经过海外顾客柜台，通往 6 号门。',
  'Japanese sweets, cakes and bread are on the north side. Prepared dishes and bentos are to the south. Door 6 is beyond the international service desks in the east wing.',
)

// Sun Plaza B1 runs between the M16 junction and Whity without passing
// through the store. Do not bring back tenants from the 2012 opening list.
const { row, rows: sunRows } = shops(foodPlan)
export { sunRows }
const origin = { x: 0, z: 0, yaw: 0 }
const pi = Math.PI,
  west = -pi / 2,
  east = pi / 2
ground.pin(
  -6,
  244.36,
  29.35,
  'sunStreet',
  'mall',
  '阪急太阳广场地下街',
  'Hankyu Sun Plaza Passage',
  '阪急サン広場地下通り',
  '阪急百货北侧的地下通道。向西到地铁梅田站中改札，东端连着 Whity 梅田。',
  'The arcade north of the store runs from the central Umeda Metro gates in the west to Whity Umeda in the east.',
)
ground.lane(-6, 198, 29.17, 294, 29.17, 20)
ground.lane(-6, 299, 29.8, 351, 41.31, 9)
row(origin, -6, 215.5, 25.65, 8.57, 0.01, 4.52, [['りそな銀行 ATM', 'atm', '#1e7556']], 3.807)
row(
  origin,
  -6,
  278.99,
  25.33,
  29.43,
  0.01,
  6.35,
  [
    ['ぼてぢゅう', 'bento', '#804322'],
    ['らーめん 古潭', 'bento', '#aa4027'],
    ['すしまる', 'bento', '#403e34'],
  ],
  3.85,
  ['grill', 'ramen', 'fish'],
)
row(origin, -6, 313.2, 28.62, 20.5, -0.22, 7.11, [['STARBUCKS', 'coffee', '#333837']], 3.81)
row(origin, -6, 308.77, 35.82, 13.82, pi - 0.22, 5.7, [['若水', 'bento', '#7d542e']], 3.88, ['udon'])
for (const r of sunRows) {
  const { x, z, yaw, length: w, depth: d } = r
  ground.polygon(
    -6,
    [
      localPoint(x, z, yaw, -w / 2, 0),
      localPoint(x, z, yaw, w / 2, 0),
      localPoint(x, z, yaw, w / 2, -d),
      localPoint(x, z, yaw, -w / 2, -d),
    ],
    'subway',
  )
}

export const foodCases: FoodCase[] = []
type Product = [name: string, kind: CaseKind, color?: number]
function run(x: number, z: number, length: number, yaw: number, goods: Product[], depth = 2.77) {
  const width = length / goods.length
  for (const [i, [name, kind, color]] of goods.entries()) {
    const [X, Z] = localPoint(x, z, yaw, (i + 0.5) * width - length / 2, 0)
    foodCases.push({ x: X, z: Z, width: width - 0.024, depth, name, kind, color, yaw })
  }
  a.block(-6, x, z, length - 0.018, depth - 0.008, yaw)
}

// Concourse side. Shallow cases form a back-to-back island at the top
// of the confectionery aisle. The large named bays are representative.
run(-20.46, 13.48, 6.1, 0.56, [['とらや', 'wagashi', 0x2f2a27]])
run(-11.03, 10.16, 10.66, 0, [
  ['たねや', 'wagashi'],
  ['たねや茶屋', 'tea'],
])
run(-28.41, 19.012, 10.55, 0.56, [
  ['赤福', 'wagashi', 0x77333c],
  ['辻利兵衛本店', 'tea'],
  ['小布施堂', 'wagashi'],
])
run(-7.06, 29.1, 22.5, west, [
  ['叶匠壽庵', 'wagashi'],
  ['桂新堂', 'gift'],
  ['仙太郎', 'wagashi'],
])
run(-13.86, 28.87, 20.32, east, [
  ['緑寿庵清水', 'gift'],
  ['鎌倉紅谷', 'gift'],
  ['鶴屋八幡', 'wagashi'],
  ['鶴屋吉信', 'wagashi'],
])
run(-16.65, 26.11, 14.53, west, [
  ['鼓月', 'wagashi'],
  ['京煎堂', 'gift'],
  ['まめ新', 'wagashi'],
  ['珍々堂', 'wagashi'],
])
run(-14.81, 47.75, 12.96, east, [
  ['日本の銘菓撰', 'wagashi'],
  ['銘菓銘品', 'gift'],
])
run(-7.06, 49.21, 8.96, west, [['フードステージ', 'wagashi']])
run(-28.3, 38.78, 20.14, east, [
  ['モンシェール', 'cake'],
  ['チューリップローズ', 'gift'],
  ['ねんりん家', 'cake'],
  ['一心堂', 'wagashi'],
])
run(-31.1, 38.78, 20.14, west, [
  ['ハッピーターンズ', 'gift'],
  ['タネビッツ', 'gift'],
  ['コロロ', 'gift'],
  ['モンロワール', 'chocolate'],
])
run(-41.36, 40.7, 18.55, east, [
  ['チーズガーデン', 'cake'],
  ['ユーハイム', 'cake'],
  ['神戸風月堂', 'gift'],
  ['本高砂屋', 'gift'],
])
run(-44.16, 40.7, 18.55, west, [
  ['黒船', 'gift'],
  ['足立音衛門', 'cake'],
  ['五感', 'cake'],
  ['アトリエうかい サンティール', 'gift', 0x59c6cb],
])
run(-55.08, 47.93, 14.1, pi, [
  ['ネスプレッソ', 'tea'],
  ['アンデルセン', 'bakery'],
  ['デニッシュハート', 'bakery'],
])
run(-54.65, 53.62, 13.22, pi, [
  ['ヒビカ', 'cake'],
  ['ビスキュイテリエ ブルトンヌ', 'gift'],
])
run(-43.68, 56.87, 9.08, 0, [
  ['マサヒコ オズミ パリ', 'cake'],
  ['ラ・メゾン・デュ・ショコラ', 'chocolate'],
])
run(-32.34, 56.87, 10.69, 0, [
  ['バトンドール', 'gift'],
  ['ゴディバ', 'chocolate', 0x6f482c],
])
run(-20.46, 56.87, 9.95, 0, [
  ['ツリーテラス', 'gift'],
  ['キムラフルーツ ジュースバー', 'tea'],
])
run(-42.92, 69.8, 10.32, pi, [
  ['アンリ・シャルパンティエ', 'cake'],
  ['グラマシーニューヨーク', 'cake'],
])
run(-31.14, 69.8, 9.67, pi, [
  ['フォション', 'tea'],
  ['カフェタナカ', 'gift'],
])
run(-19.33, 69.8, 9.73, pi, [
  ['タルティン', 'gift'],
  ['ザ・テイラー', 'chocolate'],
])

// The two lower sections run in different directions, the long aisle
// between them providing the route to the Midosuji side.
run(-33.75, 91.71, 27.63, east, [
  ['グランカルビー', 'gift'],
  ['ザ・キャラメルクラウン', 'gift'],
  ['新宿高野', 'cake'],
  ['カサネオ', 'cake'],
  ['シーキューブ', 'cake'],
])
run(-36.55, 91.71, 27.63, west, [
  ['ケントハウス', 'cake'],
  ['ロダス', 'cake'],
  ['グラモウディーズ', 'gift'],
  ['ア・ラ・カンパーニュ', 'cake'],
])
run(-33.84, 112.11, 8.12, east, [['シュガーバターの木', 'gift']])
run(-22.02, 88.12, 19.73, east, [
  ['かつくら', 'bento'],
  ['三田屋', 'deli'],
  ['RF1', 'deli'],
  ['ガストロノミ', 'deli'],
])
run(-24.82, 88.12, 19.73, west, [
  ['柿の葉すし本舗たなか', 'bento'],
  ['嶋屋', 'deli'],
  ['パリヤ', 'bento'],
  ['銀閣寺大西', 'bento'],
])
run(-22.02, 111.91, 20.55, east, [
  ['いとはん', 'deli'],
  ['スープストックトーキョー', 'deli'],
  ['ジーズメニュー', 'deli'],
])
run(-24.82, 111.91, 20.55, west, [
  ['北野坂', 'deli'],
  ['サラパラ', 'deli'],
  ['カレーパンノヒ', 'bakery'],
  ['コロッケのいろは', 'deli'],
])
run(-12.09, 90.37, 24.32, west, [
  ['551蓬莱', 'deli', 0xbf2318],
  ['大阪王', 'deli'],
  ['妻家房', 'deli'],
  ['四陸', 'deli'],
  ['銀座アスター', 'deli'],
])
run(-12.09, 115.07, 19.96, west, [
  ['すし萬', 'bento'],
  ['銀座ハゲ天', 'bento'],
  ['なだ万', 'bento'],
  ['美濃吉', 'bento'],
])
run(-21.23, 135.84, 10.75, pi, [['サントノーレ', 'bakery']])

// Overseas visitor service, lockers and collection desks in the east wing.
run(
  22.34,
  57.64,
  24.08,
  0,
  [
    ['海外お客様カウンター', 'service'],
    ['免税承り', 'service'],
    ['サービスカウンター', 'service'],
  ],
  3.08,
)
run(
  23.49,
  73.56,
  20.78,
  pi,
  [
    ['外貨両替機', 'service'],
    ['オンラインストア店舗お渡し場', 'service'],
  ],
  3.16,
)
run(-32.2, 124.38, 7.45, 0.61, [['インフォメーション', 'service']], 2.88)
export const foodLifts = [
  { x: -55.44, z: 63.49, yaw: pi, area: 'JR側' },
  { x: -34.87, z: 119.76, yaw: east, area: '阪神側' },
  { x: 5.91, z: 57.39, yaw: 0, area: 'コンコース側' },
]
for (const { x, z, yaw } of foodLifts) a.block(-6, x, z, 4.79, 3.52, yaw)
export const foodPiers: Point[] = [
  [-46.76, 53.23],
  [-37.12, 54.34],
  [-34.82, 35.37],
  [-24.63, 52.23],
  [-10.92, 56.28],
  [-38.02, 75.39],
  [-27.73, 74.2],
  [-15.92, 73.66],
  [-29.82, 100.36],
  [-16.89, 99.63],
  [-29.82, 117.84],
  [-16.89, 126.62],
  [-6.03, 65.41],
  [9.21, 70.19],
  [36.55, 59.67],
]
for (const [x, z] of foodPiers) a.block(-6, x, z, 0.875, 0.875)
export const lockerBays: Point[] = [
  [6.23, 74.54],
  [8.82, 74.54],
  [11.41, 74.54],
]
for (const [x, z] of lockerBays) a.block(-6, x, z, 2.57, 0.837)
export const foodStaff = [
  ...counterStaff(sunRows),
  ...foodCases
    .filter((c, i) => i % 3 === 1 || c.kind === 'service')
    .map((c) => {
      const [x, z] = a.point(...localPoint(c.x, c.z, c.yaw, 0, -0.19))
      return { x, y: -6, z, yaw: arcade.yaw + c.yaw, role: 'food' as const }
    }),
]
