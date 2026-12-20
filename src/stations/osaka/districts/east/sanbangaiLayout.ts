import { localPoint } from '../../../../core/world.ts'
import { hankyu } from './eastLayout.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { shops } from '../interiors/retailRows.ts'
import type { Lease } from '../interiors/retail-print.ts'

// Between the two M16 concourses the railway occupies the middle of
// the block. The free B1 route goes round the east side via Sanbangai
// South and the Petit Champ / North Mall junction under the Hankyu line.
export const southB1 = floorplan()
const k = southB1.at(hankyu),
  g = southB1.at()
const { row, rows: passageRows } = shops(southB1)
export { passageRows }
const pi = Math.PI
k.passage(
  -6,
  [
    [-72.31, -30.28],
    [-49, -27.56],
    [-34, -27.56],
    [35, -27.56],
    [59, -27.56],
  ],
  11.83,
  'subway',
)
k.passage(
  -6,
  [
    [-27.27, 18.11],
    [-27.27, -27.56],
  ],
  12.11,
  'subway',
)
k.passage(
  -6,
  [
    [-45.61, -26],
    [-45.61, -126.41],
    [-45.61, -206],
    [23.56, -206],
  ],
  10.87,
  'subway',
)
k.passage(
  -6,
  [
    [-45.61, -126.41],
    [58, -126.41],
  ],
  10.87,
  'subway',
)
k.passage(
  -6,
  [
    [-45.61, -168],
    [23.56, -168],
  ],
  11.2,
  'subway',
)
k.passage(
  -6,
  [
    [-45.61, -86.6],
    [57, -86.6],
  ],
  10.9,
  'subway',
)
k.passage(
  -6,
  [
    [23.56, -206],
    [23.56, -126.41],
    [23.56, -86.6],
    [23.56, -26],
  ],
  14.23,
  'subway',
)
k.passage(
  -6,
  [
    [-45.61, -52.78],
    [25, -52.78],
    [57.48, -52.78],
  ],
  10.74,
  'subway',
)
k.stairs(-6, 25.64, -56.85, 25.64, -44.68, 1.87, true)
// Paired escalator connecting Sanbangai North B1 directly to Sanbangai North 1F concourse.
k.stairs(-6, 23.56, -188.5, 23.56, -176.5, 1.87, true)
k.lane(-6, -56.47, -27.17, 57.46, -27.17, 18)
k.lane(-6, -41.5, -201, -41.5, -26.2, 20)
k.lane(-6, -41.64, -86.72, 51.7, -86.72, 12)
k.lane(-6, 18.8, -163, 18.8, -30.04, 14)
k.lane(-6, -41, -168, 19, -168, 12)
k.lane(-6, -41, -206, 19, -206, 10)
k.pin(
  -6,
  -3.2,
  -27.51,
  'sanbangaiB1',
  'mall',
  '阪急三番街南馆 B1',
  'Sanbangai South B1',
  '阪急三番街 南館 地下1階',
  '阪急车站楼下的服饰街。向西是御堂筋线北改札，向东可以进入 Whity 梅田的プチシャン。',
  'Below the Hankyu terminal, between the Midosuji Line north concourse and Whity Umeda at Petit Champ.',
)
k.pin(
  -6,
  -11,
  -168,
  'sanbangaiNorthB1',
  'mall',
  '阪急三番街北馆 B1 · KIDDY LAND',
  'Sanbangai North B1 · Kiddy Land',
  '阪急三番街 北館 B1F キデイランド',
  '聚集キデイランド大阪梅田店、史努比、米菲、橡子共和国等动漫与角色周边的地下街。',
  'Character and hobby underground avenue home to Kiddy Land Osaka Umeda, Snoopy Town, miffy style and Donguri Republic.',
)
k.pin(
  -6,
  -22,
  -206,
  'popondetta',
  'mall',
  'ポポンデッタ 铁道模型店',
  'Popondetta Model Trains',
  '鉄道模型の店 ポポンデッタ 阪急三番街',
  '位于阪急三番街北馆 B1 的大型铁道模型与 N 比例实景沙盘专卖店，毗邻ユザワヤ与カワチ画材。',
  'Model railway and N-gauge diorama specialty store in Sanbangai North B1 beside Yuzawaya and Kawachi Art.',
)
k.pin(
  -6,
  58.01,
  -67.25,
  'petitChamp',
  'mall',
  'Whity 梅田 Petit Champ',
  'Whity Petit Champ',
  'ホワイティうめだ プチシャン',
  '这条商店街沿茶屋町一侧延伸，靠近阪急三番街和 YANMAR 总部大楼。',
  'The northern arm of Whity leads towards Chayamachi, beside the Sanbangai and Yanmar buildings.',
)
g.pin(
  -6,
  329.1,
  96.53,
  'whityNorth',
  'mall',
  'Whity 梅田北街',
  'Whity North Mall',
  'ホワイティうめだ ノースモール',
  '从阪急百货与 HEP 之间的地下街前往东梅田方向，沿途有多家餐馆和咖啡馆。',
  'This underground street runs between the Hankyu and HEP blocks towards Higashi-Umeda.',
)

// Leave full crosswalks between the leased sections. The diagrams
// establish the side and order, not survey-grade individual bay widths.
function run(site: Site, u: number, v: number, l: number, a: number, d: number, stores: Lease[]) {
  row(site, -6, u, v, l, a, d, stores, 3.82)
  const s = southB1.at(site)
  const ends = [-l / 2, l / 2].map((i) => localPoint(u, v, a, i, 0))
  const back = [l / 2, -l / 2].map((i) => localPoint(u, v, a, i, -d))
  s.polygon(-6, [...ends, ...back], 'subway')
}
run(hankyu, -9.65, -32.67, 56.32, 0, 7.72, [
  ['HARBS', 'patisserie', '#4e392c'],
  ['MISCH MASCH', 'dress'],
  ['Heartdance', 'jewelry'],
  ['MITSUMINE', 'tailor'],
  ['銀座ワシントン', 'shoes'],
  ['NOLLEY’S sophi', 'dress'],
])
run(hankyu, 0.75, -21.9, 41.7, pi, 8.84, [
  ['ROPE’ PICNIC', 'dress'],
  ['JINS', 'glasses'],
  ['STRAWBERRY-FIELDS', 'dress'],
  ['上島珈琲店', 'coffee', '#5a3929'],
])
run(hankyu, -40.42, -104.87, 27.54, -pi / 2, 7.22, [
  ['FABRIC TOKYO', 'tailor'],
  ['Rouge vif la cle', 'dress'],
  ['Samansa Mos2', 'knit'],
])
run(hankyu, -14.16, -81.71, 53.11, pi, 9.43, [
  ['NATURAL BEAUTY BASIC', 'dress'],
  ['AIMER', 'dress'],
  ['TUNIC', 'knit'],
  ['Coquelicot', 'dress'],
  ['Honeys', 'dress'],
  ['PORTLAND', 'knit'],
])
run(hankyu, -14.18, -57.87, 53.24, 0, 10.66, [
  ['きものやまと', 'dress'],
  ['Green Label Relaxing', 'tailor'],
  ['鈴乃屋', 'dress'],
  ['intimissimi', 'knit'],
])
export const passageIslands = [
  [-9.65, -43.77, 56.31, 7.2],
  [-14.18, -70.39, 53.17, 3.66],
  [-21, -104.8, 24, 27.4],
  [-11, -147.15, 52, 12.6],
  [-11, -187.0, 52, 8.9],
]
for (const [u, v, w, d] of passageIslands) {
  k.block(-6, u, v, w, d)
}
// Hankyu Sanbangai North B1 verified character, hobby & lifestyle tenants (h-sanbangai.com).
run(hankyu, -11, -131.8, 52, 0, 9, [
  ['ちいかわらんど', 'lifestyle', '#e88aa1', '#ffffff'],
  ['リラックマストア', 'lifestyle', '#8c5636', '#fff6e0'],
  ['すみっコぐらしshop', 'lifestyle', '#5b9ea6', '#ffffff'],
])
run(hankyu, -11, -162.5, 52, pi, 9, [
  ['KIDDY LAND 大阪梅田店', 'lifestyle', '#d9282f', '#ffffff'],
  ['スヌーピータウンショップ', 'lifestyle', '#1f3b6e', '#fff9e8'],
  ['miffy style', 'lifestyle', '#e6861e', '#ffffff'],
  ['どんぐり共和国', 'plants', '#2b5438', '#fff7e6'],
])
run(hankyu, -11, -173.5, 52, 0, 9, [
  ['ウルトラマンワールドM78', 'exhibit', '#1d2945', '#f5e2a8'],
  ['hololive official shop', 'exhibit', '#2388c9', '#ffffff'],
  ['サンリオギフトゲート', 'lifestyle', '#c9436b', '#ffffff'],
  ['キャラパーク', 'lifestyle', '#3e5469', '#fff6e0'],
])
run(hankyu, -11, -200.5, 52, pi, 9, [
  ['ポポンデッタ 阪急三番街', 'exhibit', '#1a4a7a', '#fff5dc'],
  ['ユザワヤ', 'lifestyle', '#942937', '#fff6e4'],
  ['カワチ画材', 'books', '#2b3c4d', '#f8f1df'],
  ['ニトリ デコホーム', 'lifestyle', '#1b7a6e', '#ffffff'],
])
run(hankyu, -11, -211.5, 52, 0, 7.2, [
  ['宇奈とと', 'bento', '#4a261c', '#ffe7b8'],
  ['らーめん古潭', 'bento', '#63221d', '#ffeed2'],
  ['UMEDA FOOD HALL 連絡口', 'bento', '#2c3238', '#f5dfb0'],
])
run(hankyu, 63.43, -107.05, 43.71, -pi / 2, 6.61, [
  ['アイシティ', 'glasses'],
  ['au Style', 'electronics'],
  ['Tools', 'books'],
  ['NATURAL KITCHEN', 'lifestyle'],
])
run(hankyu, 63.49, -66.02, 29.45, -pi / 2, 5.88, [
  ['BRICK HOUSE', 'tailor'],
  ['コクミン', 'pharmacy'],
  ['nooto', 'dress'],
  ['美スギ', 'perfume'],
])
run(hankyu, 52.28, -104.77, 25.84, pi / 2, 6.11, [
  ['MAUA', 'dress'],
  ['エフワン', 'tailor'],
  ['和み庵', 'lounge'],
])
run(hankyu, 52.24, -68.77, 21.38, pi / 2, 6.18, [
  ['B-THREE', 'dress'],
  ['保険クリニック', 'lounge'],
])
run(hankyu, 63.58, -6.77, 30.62, -pi / 2, 5.86, [
  ['きりん寺', 'bento'],
  ['串かつだるま', 'bento'],
  ['Bechamel Cafe', 'coffee'],
])
run(hankyu, 52.8, 6.21, 48.47, pi / 2, 7.22, [
  ['すし酒場 さしす', 'bento'],
  ['赤白', 'spirits'],
  ['堂山食堂', 'bento'],
  ['丼丼亭', 'bento'],
])
k.passage(
  -6,
  [
    [58.32, -143],
    [58.32, 29.61],
    [60.96, 54.23],
  ],
  12.02,
  'subway',
)

export const northMall = { x: 270, z: 177, yaw: Math.atan2(91, 67) }
const w = southB1.at(northMall)
w.floor(-6, -1, -6.64, 113, 6.69, 'subway')
run(northMall, 33.38, -5.65, 49.76, 0, 5.61, [
  ['VIE DE FRANCE', 'bakery', '#244f89'],
  ['KIEFEL', 'coffee'],
  ['きしめん あまの', 'bento'],
  ['赤垣屋', 'spirits'],
  ['天はな', 'bento'],
])
run(northMall, 85.16, -5.71, 34.14, 0, 6.16, [
  ['CAFE 英國屋', 'coffee'],
  ['Quark', 'watches'],
  ['串かつ料理 活', 'bento'],
])
run(northMall, 24.06, 5.82, 33.5, pi, 5.6, [
  ['サーティワン', 'patisserie'],
  ['七津屋', 'spirits'],
  ['あいち', 'bento'],
])
run(northMall, 79.28, 5.74, 40.05, pi, 6.53, [
  ['チケット７', 'exchange'],
  ['御膳', 'bento'],
  ['TULLY’S COFFEE &TEA', 'coffee'],
])
