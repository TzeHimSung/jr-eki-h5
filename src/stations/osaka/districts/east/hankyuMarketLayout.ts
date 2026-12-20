import { localPoint, type Point } from '../../../../core/world.ts'
import { arcade } from './eastLayout.ts'
import { floorplan, wallRuns } from '../../../../kit/floorplan.ts'
import type { FoodCase } from './depachikaCases.ts'
import type { FreshCase } from './freshCases.ts'

export const marketPlan = floorplan()
const a = marketPlan.at(arcade)
const east = Math.PI / 2,
  west = -east,
  north = Math.PI
// The lower basement has no independent through entrance. Its short
// southern leg fits just one flight next to the fruit and flower counters.
export const basement: Point[] = [
  [-68.49, 44.65],
  [-68.49, 36.37],
  [-52.94, 25.32],
  [-52.94, 18.81],
  [-27.53, 2.21],
  [-2.12, 2.21],
  [-2.12, 69.76],
  [-7.81, 76.21],
  [-22.9, 76.21],
  [-22.9, 82.15],
  [-33.82, 82.15],
  [-33.82, 96.24],
  [-46.72, 96.24],
  [-46.72, 87.65],
  [-51.44, 87.65],
  [-51.44, 62.68],
  [-64.03, 62.68],
]
a.polygon(-12, basement, 'gallery')
wallRuns(basement, (x, z, yaw, length) => a.block(-12, x, z, length, 0.17, yaw))
a.stairs(-12, -22.41, 34.85, -22.41, 24.91, 2.021, true)
a.stairs(-12, -42.72, 90.09, -42.72, 76, 2.41, true)
a.stairs(-12, -49.82, 31.96, -61.31, 39.22, 1.836, true)

export const fresh: FreshCase[] = [],
  brands: FoodCase[] = []
function place<T extends FoodCase | FreshCase>(
  array: T[],
  x: number,
  z: number,
  length: number,
  yaw: number,
  depth: number,
  goods: [string, NoInfer<T['kind']>][],
) {
  const width = length / goods.length
  for (const [i, [name, kind]] of goods.entries()) {
    const [u, v] = localPoint(x, z, yaw, (i + 0.5) * width - length / 2, 0)
    array.push({ x: u, z: v, width: width - 0.028, depth: depth - 0.016, yaw, name, kind } as T)
  }
  a.block(-12, x, z, length, depth, yaw)
}

// The Communal Food Market follows the diagonal on the Hankyu side.
// The wine and sake banks face each other around the oblique escalator.
place(brands, -40.57, 14.88, 25.41, 0.579, 2.836, [
  ['エシレ・マルシェ オ ブール', 'bakery'],
  ['森半 TEASQUARE 梅田', 'tea'],
  ['アトリエ ヨーグルト フォー シーズンズ', 'cake'],
  ['フラベド', 'gift'],
])
place(brands, -21.06, 4.18, 10.69, 0, 2.81, [
  ['京らく製あん所', 'wagashi'],
  ['ミールミィ', 'gift'],
])
place(brands, -10.06, 4.18, 10.83, 0, 2.81, [
  ['馬渡はちみつ', 'gift'],
  ['オスヤ', 'tea'],
])
place(fresh, -4.08, 25.22, 33.3, west, 3.26, [
  ['山本海苔', 'grocery'],
  ['柿安', 'grocery'],
  ['丹波屋', 'grocery'],
  ['小倉屋山本', 'grocery'],
  ['不室屋', 'grocery'],
  ['西友', 'grocery'],
])
place(brands, -17.61, 13.8, 17.6, 0, 2.98, [
  ['ロイヤルフレーバー', 'tea'],
  ['ピーナッツショップ・ドレ', 'gift'],
  ['富澤商店', 'gift'],
])
place(brands, -13.24, 29.28, 18.61, west, 2.972, [
  ['日本の味', 'gift'],
  ['京のれん', 'gift'],
  ['一保堂', 'tea'],
  ['食品ギフト', 'gift'],
])
place(fresh, -53.83, 40.18, 14.2, 0.564, 2.91, [
  ['ワイン', 'wine'],
  ['洋酒', 'wine'],
])
place(fresh, -58.54, 48.26, 13.63, north, 2.86, [
  ['日本酒・焼酎', 'sake'],
  ['日本酒', 'sake'],
])

// Back-to-back world food and bakery displays, then daily provisions
// between the fish section on the east and the butchers on the JR side.
place(brands, -39.81, 33.55, 17.26, west, 2.93, [
  ['アントニオズデリ', 'deli'],
  ['ワールドサラダシェフズデリ', 'deli'],
  ['オリーヴォ', 'gift'],
  ['ベジテリア・RF1', 'deli'],
])
place(brands, -36.85, 33.55, 17.26, east, 2.93, [
  ['ル・ブーランジェ・ドゥ・モンジュ', 'bakery'],
  ['ルピシア', 'tea'],
])
place(fresh, -29.51, 34.11, 15.75, east, 2.98, [
  ['ワールドクラフトビールバー', 'wine'],
  ['ワインバー', 'wine'],
  ['ミスター・カンソ・ショップ', 'grocery'],
])
place(fresh, -34.62, 51.61, 15.37, 0, 2.96, [
  ['西利', 'grocery'],
  ['土井志ば漬', 'grocery'],
  ['米処四代目 益屋', 'grocery'],
])
place(fresh, -23.44, 52.07, 8.54, west, 3.08, [['北野エース', 'grocery']])
place(fresh, -49.44, 72.14, 17.99, east, 2.92, [
  ['つの田', 'meat'],
  ['鳥芳', 'meat'],
  ['あしや竹園', 'meat'],
])
place(fresh, -49.44, 84.43, 5.07, east, 2.91, [['フロリスト・メリー', 'flower']])
place(fresh, -4.01, 56.97, 23.09, west, 3.27, [
  ['まぐろ寺本', 'fish'],
  ['西浅', 'fish'],
  ['魚の北辰', 'fish'],
])
place(fresh, -13.29, 57.48, 22.69, east, 2.83, [
  ['魚屋の鮨', 'sushi'],
  ['さんつね', 'fish'],
  ['かね清', 'salmon'],
  ['黒門三平', 'salmon'],
])
place(fresh, -16.14, 57.48, 22.69, west, 2.83, [
  ['塩干魚 大一', 'fish'],
  ['いそ路', 'fish'],
  ['魚の北辰', 'fish'],
])
place(fresh, -31.74, 63.25, 16.58, 0, 3.58, [
  ['京都 八百一', 'produce'],
  ['京都錦 かね松', 'produce'],
])
place(fresh, -31.74, 59.64, 16.58, north, 3.58, [
  ['クック1/2', 'produce'],
  ['やおいちのおかず', 'grocery'],
])
place(fresh, -31.77, 79.74, 16.18, north, 3.54, [
  ['キムラフルーツ', 'kimura'],
  ['キムラフルーツ', 'kimura'],
])

export const lowerLift = { x: -60.88, z: 59.79 }
a.block(-12, lowerLift.x, lowerLift.z, 4.79, 3.65)
export const chilledLockers = { x: -64.16, z: 53.44, yaw: east }
a.block(-12, chilledLockers.x, chilledLockers.z, 4.17, 0.88, east)
export const piers: Point[] = [
  [-57.16, 53.46],
  [-48.83, 24.91],
  [-39.05, 21.4],
  [-27.89, 11.04],
  [-9.42, 18.53],
  [-17.57, 39.67],
  [-27.34, 45.93],
  [-44.46, 53.82],
  [-21.84, 64.33],
  [-15.09, 72.81],
  [-39.38, 72.28],
  [-35.29, 89.17],
]
for (const [x, z] of piers) a.block(-12, x, z, 0.812, 0.812)
a.pin(
  -12,
  -33.11,
  45.24,
  'hankyuMarket',
  'mall',
  '阪急百货生鲜市场',
  'Hankyu Fresh Market',
  '阪急うめだ本店 地下2階 食品',
  '这里是阪急食品馆的地下二层。北侧供应茶、面包和进口食品，JR 一侧有酒类与肉铺，东侧是鲜鱼柜。',
  'The lower food floor has teas, bread and imports toward Hankyu, wine and butchers on the JR side and fresh fish along the east wall.',
)
a.pin(
  -12,
  -32.17,
  73.28,
  'kimuraFruit',
  'mall',
  '木村水果阪急本店',
  'Kimura Fruit',
  'キムラフルーツ うめだ本店',
  '水果礼盒在生鲜市场的南端，旁边的扶梯通向楼上阪神一侧。现榨果汁柜在 B1。',
  'The gift fruit displays are at the south end of the market beside the Hanshin-side escalators. The juice stand is a floor above, on B1.',
)
a.lane(-12, -42.94, 69.76, -9.78, 69.76, 11)
a.lane(-12, -31.81, 74.62, -31.81, 67.55, 4)
a.lane(-12, -44.19, 29.6, -44.19, 52.32, 6)
a.lane(-12, -45.86, 44.16, -6.92, 44.16, 12)
a.lane(-12, -9.63, 19.91, -9.63, 68.56, 15)
a.lane(-12, -19.37, 40.89, -19.37, 66, 6)
a.lane(-12, -31.42, 17.72, -31.42, 22.54, 3)
export const marketStaff = [
  ...brands,
  ...fresh.filter((f) => ['kimura', 'salmon', 'fish', 'sushi', 'meat'].includes(f.kind)),
]
  .filter((f, i) => i % 2 === 0 || f.kind === 'kimura')
  .map((f) => {
    const [x, z] = a.point(...localPoint(f.x, f.z, f.yaw, 0, -0.11))
    return { x, z, y: -12, yaw: arcade.yaw + f.yaw, role: 'food' as const }
  })
