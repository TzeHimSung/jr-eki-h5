import { localPoint, type Point, type Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { shops } from '../interiors/retailRows.ts'

export const northDining = floorplan()
const a = northDining.at(),
  pi = Math.PI,
  west = -pi / 2,
  east = pi / 2
const base = { x: 0, z: 0, yaw: 0 }
const { row, rows: activeUpperRows } = shops(northDining)
// Keep legacy 7F upperRows metadata (bills, WIRED CAFE, iittala, tandey oak,
// FREAK’S STORE, Lee) exported without adding 4.4 m tall y=26 collision blocks
// to northDining — Phase 2 7F layouts/art own the 3.18 m tall 7F retail shops.
const { row: legacy7fRow, rows: legacy7fRows } = shops(floorplan())

// At each end of the 7F gallery only the bays facing the landing are
// included. They belong to different buildings and face across the void.
legacy7fRow(
  base,
  26,
  -34.61,
  -77.53,
  15.91,
  0,
  6.82,
  [
    ['iittala', 'lifestyle'],
    ['tandey oak', 'dress'],
  ],
  4.43,
)
legacy7fRow(base, 26, -34.53, -68.78, 15.86, pi, 6.46, [['bills', 'coffee', '#f1e9d4', '#594738']], 4.42)
legacy7fRow(base, 26, 27.12, -72.26, 14.92, 0, 5.93, [['FREAK’S STORE', 'tailor']], 4.46)
legacy7fRow(
  base,
  26,
  27.12,
  -63.67,
  14.92,
  pi,
  4.91,
  [
    ['Lee', 'tailor'],
    ['WIRED CAFE', 'coffee', '#393b39'],
  ],
  4.47,
)

// The 11F west escalator arrives in front of JTB; the other two public
// ascents lead to the lawn and the cinema on opposite sides of the lift.
row(base, 45, -76.42, -75.83, 17.86, pi, 3.35, [['JTB', 'lounge', '#b32032']], 4.32)
row(base, 45, -85.42, -84.03, 22.77, east, 5.04, [['JTB ウエディングプラザ大阪', 'lounge', '#923747']], 4.32)
row(base, 45, -62.99, -82.18, 9.74, pi, 3.17, [['FamilyMart', 'grocery', '#f9fdf2', '#008077']], 4.33)
row(base, 45, -37.99, -82.19, 11.97, pi, 9.71, [['TULLY’S COFFEE', 'coffee', '#4a2822']], 4.36)
row(base, 45, -51.64, -77.37, 9.62, west, 7.54, [['KONAMI SPORTS CLUB', 'lounge', '#a50d2d']], 4.32)
export const upperRows = [...legacy7fRows, ...activeUpperRows]
a.pin(
  45,
  -62.26,
  -88.5,
  'supportPlaza',
  'mall',
  '支援广场',
  'Support Plaza',
  'サポートプラザ',
  '风之广场靠西的室内通道，连接旅行社、咖啡店、便利店与运动俱乐部入口。',
  'The indoor passage on the west side of Wind Plaza links a travel agency, a cafe, a convenience store and the entrance to the sports club.',
)
a.lane(45, -72.03, -86.21, -36.12, -86.21, 12)

// LUCUA Dining 2026-11-18 plan. Keep the long east dining street and
// west court separate. The front of each room is local Z = 0.
export type DiningKind =
  | 'grill'
  | 'hotpot'
  | 'beer'
  | 'fried'
  | 'cafe'
  | 'chinese'
  | 'eel'
  | 'noodles'
  | 'sushi'
  | 'seafood'
  | 'italian'
  | 'pancake'
  | 'korean'
  | 'curry'
  | 'western'
type DiningName = [name: string, kind: DiningKind, dish: string, ink: number]
export type Restaurant = {
  x: number
  z: number
  yaw: number
  width: number
  depth: number
  name: string
  kind: DiningKind
  dish: string
  ink: number
}
export function diningFloor(plan: ReturnType<typeof floorplan>, y: number) {
  const a = plan.at()
  const restaurants: Restaurant[] = []
  const diningStaff: (Spawn & { role: 'food' })[] = []
  function run(x: number, z: number, yaw: number, length: number, depth: number, names: DiningName[]) {
    const width = length / names.length
    const [X, Z] = localPoint(x, z, yaw, 0, -depth / 2)
    a.block(y, X, Z, length, depth, yaw, y === 56 ? 3.63 : 4.04)
    for (const [i, [name, kind, dish, ink]] of names.entries()) {
      const [u, v] = localPoint(x, z, yaw, (i + 0.5 - names.length * 0.5) * width, 0)
      restaurants.push({ x: u, z: v, width: width - 0.041, depth: depth - 0.041, yaw, name, kind, dish, ink })
      if (restaurants.length % 2 || kind === 'sushi') {
        const [U, V] = localPoint(u, v, yaw, -width * 0.142, -1.62)
        diningStaff.push({ x: U, y, z: V, yaw, role: 'food' })
      }
    }
  }
  return { restaurants, diningStaff, run }
}
const { restaurants, diningStaff, run } = diningFloor(northDining, 39)
export { restaurants, diningStaff }
run(-97.84, -78.01, east, 51.74, 21.92, [
  ['ウルフギャング・ステーキハウス', 'grill', '熟成ステーキ', 0x321e1a],
  ['博多もつ鍋 おおやま', 'hotpot', 'もつ鍋', 0x623725],
  ['叙々苑', 'grill', '焼肉', 0x281e21],
])
run(-72.4, -96.22, 0, 27.2, 7.48, [
  ['炭焼牛たん東山', 'grill', '牛たん定食', 0x363f31],
  ['セルベサ・ジャパン', 'beer', 'ビール', 0x2c4842],
])
run(-45.8, -96.22, 0, 25.21, 7.48, [['旬 s', 'fried', '串揚げ', 0x412d1e]])
run(-50.45, -77.86, 0, 31.9, 10.1, [
  ['サロン 卵と私', 'western', 'オムライス', 0x78552e],
  ['手づくりハンバーグの店 とくら', 'grill', 'ハンバーグ', 0x7a3822],
])
run(-72.27, -61.64, pi, 47.31, 9.49, [
  ['美々卯', 'hotpot', 'うどんすき', 0x46352d],
  ['芦屋 天がゆ', 'fried', '天ぷら', 0x4e3422],
  ['中国名菜 陳麻婆豆腐', 'chinese', '麻婆豆腐', 0x8c251a],
])
run(-32.27, -61.08, pi, 31.15, 8.79, [
  ['とんかつ まい泉', 'fried', 'とんかつ', 0x132e49],
  ['うなぎ徳', 'eel', 'うな重', 0x33322a],
  ['モリタ屋', 'grill', '牛肉料理', 0x453234],
])
run(12.24, -58.82, pi, 29.88, 6.62, [
  ['ザ プラチナム', 'western', 'ビュッフェ', 0x3c3c3a],
  ['鼎泰豐', 'chinese', '小籠包', 0x8b2513],
])
run(-4.93, -94.92, pi, 10.16, 7.16, [['鮨処 音羽', 'sushi', 'にぎり鮨', 0x594635]])
run(7.92, -94.92, pi, 13.06, 7.16, [['カフェ ラ・ポーズ', 'cafe', 'フレンチパンケーキ', 0x624436]])
run(-24.2, -80.28, east, 14.89, 3.2, [['丸福珈琲店', 'cafe', '珈琲', 0x4a251f]])
run(-13.54, -67.22, 0, 13.64, 9.69, [['金沢まいもん寿司', 'sushi', '北陸の寿司', 0x3e271d]])
run(-8.94, -81.64, west, 9.42, 6.22, [['大阪新世界元祖串かつ だるま', 'fried', '串かつ', 0xa03722]])
run(7.42, -66.32, west, 9.47, 5.24, [['カフェ ＆ バール アルバータ', 'cafe', 'カフェ', 0x293834]])
run(21.55, -73.41, west, 15.61, 8.74, [
  ['石臼挽き二八そば そばしき', 'noodles', '蕎麦', 0x343b32],
  ['ラヴァーニャ', 'italian', 'パスタ', 0x623a25],
])
run(31.72, -93.42, 0, 17.16, 5.98, [
  ['月島もんじゃ もへじ', 'pancake', 'もんじゃ焼', 0x81492f],
  ['浪花ろばた 頂鯛', 'seafood', '炉端焼', 0x64191c],
])
run(65.16, -71.21, 0, 65.82, 11.68, [
  ['どうとんぼり神座', 'noodles', 'おいしいラーメン', 0x923427],
  ['島パスタ ミケ', 'italian', '島パスタ', 0x296668],
  ['北海道スープカレー スアゲ', 'curry', 'スープカレー', 0x773421],
  ['洋食 クアトロ', 'western', '洋食', 0x244552],
  ['牛かつ もと村', 'fried', '牛かつ', 0x2c2522],
])
run(102.12, -75.01, west, 15.61, 13.82, [['エイスシー オイスター バー＆グリル', 'seafood', '牡蠣', 0x223e54]])
run(72.49, -60.34, pi, 85.33, 8.07, [
  ['エキ ポンテベッキオ ア オオサカ', 'italian', 'ピッツァ', 0x6e261c],
  ['すき焼き しゃぶしゃぶ萬野', 'hotpot', 'すき焼き', 0x302218],
  ['博多天ぷら たかお', 'fried', '天ぷら', 0x85603a],
  ['大阪生野 桃太郎', 'pancake', 'お好み焼き', 0x462f28],
  ['韓国料理ビビム', 'korean', '石焼ビビンバ', 0x7d2d2d],
])

export const diningColumns: Point[] = [
  [-94.49, -91.56],
  [-94.47, -64.89],
  [-68.8, -90.41],
  [-69.06, -75.8],
  [-44.28, -74.48],
  [-35.4, -93.37],
  [-29.62, -70.17],
  [-18.07, -91.62],
  [-4.19, -72.68],
  [11.72, -84.14],
  [18.26, -92.2],
  [31.81, -69.94],
  [49.9, -62.05],
  [68.42, -69.76],
  [86.61, -62.29],
  [99.91, -69.49],
]
for (const [x, z] of diningColumns) a.block(39, x, z, 0.882, 0.903)
a.lane(39, -92.43, -68.5, -24.49, -68.5, 18)
a.lane(39, -89.21, -91.93, -24.52, -91.93, 13)
a.lane(39, 17, -63.1, 98.81, -63.1, 20)
a.lane(39, 32.61, -68.5, 97, -68.5, 14)
a.lane(39, -20.72, -94.34, -20.92, -77.2, 6)
a.lane(39, 19.61, -89.36, 19.69, -63.94, 8)
a.lane(39, -84.91, -69.8, -84.78, -90.11, 6)
