import { footprint, localPoint, type Point, type Spawn } from '../../../../core/world.ts'
import { floorplan, wallRuns, type Site } from '../../../../kit/floorplan.ts'

export const barchica = floorplan()
type Use = number | 'screen' | 'window' | 'lift' | 'wc' | 'directory' | 'tables'
export type Frontage = Site & { y: number; w: number; use: Use }
export const barchicaFronts: Frontage[] = []
export const barchicaStaff: (Spawn & { role: 'food' })[] = []
// Public unit numbers and order: https://barchica03.com/floorguide/ (2026-12-15).
// 507 and 508 are shuttered; the unlisted members' bar has no public address.
export const barchicaTenants: Record<number, [name: string, category: string]> = {
  301: ['XIRINGUITO Escribà', 'スペイン料理'],
  303: ['TASCAフジマル食堂', 'ポルトガル料理・ワインバー'],
  304: ['BLUE YARD', 'カフェ・ダイニング'],
  305: ['SAMBOA Osaka Terminal', 'Bar'],
  306: ['らぁ麺 鴨と葱', 'ラーメン'],
  401: ['さかふね', '日本酒・創作和食'],
  402: ['四川酒家 福龍', '中華料理'],
  403: ['天ぷら大吉', '天ぷら居酒屋'],
  404: ['小さな韓国 あぷろ03', '韓国料理'],
  405: ['仙台名物 牛たん炭火焼 𠮷次', '牛たん・ずんだカフェ'],
  406: ['スタンドふじ', '海鮮'],
  407: ['だしとまき', 'だし割烹'],
  408: ['夕霧そば 瓢亭', '蕎麦'],
  410: ['有罪（YU-ZAI）', 'ラーメン'],
  411: ['大阪葱焼商店', 'ねぎ焼き'],
  412: ['寿司赤酢 遊', '寿司'],
  413: ['梅蘭', '中華料理'],
  414: ['沖縄酒場ハイサイ', '沖縄料理'],
  415: ['和ル一誠', '和食バル'],
  416: ['大衆イタリアン ブドウヤ', '大衆イタリアン'],
  417: ['サル食堂', 'トンテキ・洋食・生ビール'],
  418: ['ひもの野郎', '干物と全国の日本酒'],
  419: ['フランダーステイル', 'ビアレストラン'],
  420: ['餃子酒場 満太郎', '餃子・焼豚・焼売'],
  421: ['堂山食堂', '居酒屋'],
  501: ['産直鮨 一石三鳥', '寿司'],
  502: ['博多串焼き バッテンよかとぉ', '博多串焼き'],
  503: ['イタリアンバール ラ・ピニャータ', 'イタリアン'],
  504: ['天ぷらと。すしいち second', 'すし・天ぷら'],
  505: ['鉄板神社', '鉄板焼き・創作串焼き'],
  506: ['アゲダチ', '揚げ物'],
  509: ['黒毛和牛 吟味屋', '焼肉・ステーキ'],
  510: ['囲炉裏屋 炭えん', '居酒屋'],
  511: ['炭火焼鳥 鶏えん', '焼鳥・鶏料理'],
  512: ['おでんと、アジフライ。', '居酒屋'],
  513: ['餃子酒飯 大阪王', '餃子・中華'],
  514: ['立呑めがね堂', '立呑み居酒屋'],
  515: ['かこも 晴', '立呑み居酒屋'],
  516: ['串かつ ぶらり横丁七福神', '串かつ専門店'],
  517: ['わすれな草別邸 酒処すずめ', '和食居酒屋'],
  518: ['漁師酒場あらき', '海鮮居酒屋'],
  519: ['ヒロカワテーラー', '立呑み居酒屋'],
  520: ['いしもん03', '大衆割烹'],
  521: ['乃ノ家', 'ホルモン・もつ煮・豚足'],
  522: ['乙', '焼鳥'],
}

export const upperEdge: Point[] = [
  [-305.67, -72.39],
  [-185.44, -85.23],
  [-181.27, -85.3],
  [-181.41, -61.17],
  [-183.76, -61.16],
  [-183.76, -57.73],
  [-198.77, -57.73],
  [-198.76, -51.99],
  [-292.98, -51.96],
  [-292.98, -56.1],
  [-305.67, -56.1],
]
const at = barchica.at()
const north = (x: number) => -72.39 - ((x + 305.67) * 12.84) / 120.23
for (const y of [12, 15, 18]) {
  at.polygon(y, upperEdge, 'gallery')
  wallRuns(upperEdge, (x, z, yaw, w) => at.block(y, x, z, w, 0.18, yaw))
}
at.stairs(12, -235.65, -66.32, -227.35, -66.32, 1.87, true, 3)
at.stairs(15, -225.4, -70.37, -233.7, -70.37, 1.87, true, 3)

// Trace the public face clockwise with the aisle on the right. Continue
// along the surveyed shell to exclude the stock rooms, not the whole floor.
type Edge = [Use, number, number]
function row(y: number, start: Point, front: Edge[], rear: Point[] = []) {
  const path = [start]
  for (const [use, X, Z] of front) {
    const [x, z] = path.at(-1)!
    barchicaFronts.push({
      y,
      x: (x + X) / 2,
      z: (z + Z) / 2,
      yaw: Math.atan2(z - Z, X - x),
      w: Math.hypot(x - X, z - Z),
      use,
    })
    path.push([X, Z])
  }
  barchica.fixtures.push(footprint(y, [...path, ...rear]))
}
const west: Point[] = [upperEdge[0], [-305.67, -63.4]]
const east: Point[] = [upperEdge[2], upperEdge[1], ...west]
const south = upperEdge.slice(3)
const lobby: Edge[] = [
  ['screen', -243.8, -60.95],
  ['wc', -251.38, -60.95],
  ['screen', -251.38, -63.4],
  ['screen', -253.56, -63.4],
  ['screen', -253.56, -60.15],
  ['lift', -259.89, -60.15],
  ['screen', -259.89, -63.4],
]

// The 3F diagram starts further east. The curved entrance to 304 opens
// into the cafe, listening room and window seats instead of a closed bay.
row(
  12,
  [-276.8, -63.4],
  [
    ['directory', -276.8, -66.93],
    ['tables', -267.35, -66.93],
    ['screen', -264.8, -69.12],
    [301, -247.6, -69.12],
    ['screen', -246.73, -72.18],
    ['screen', -244.35, -74.98],
    [303, -222.6, -74.98],
    ['screen', -217.7, -74.98],
    ['screen', -217.7, north(-217.7)],
  ],
  west,
)
row(
  12,
  upperEdge[3],
  [
    ['screen', -184.25, -62.61],
    ['screen', -222.7, -62.61],
    [305, -233.68, -62.61],
    ['screen', -235.26, -62.61],
    [306, -243.8, -62.61],
    ...lobby,
    ['screen', -276.8, -63.4],
  ],
  [[-305.67, -63.4], ...south.slice(1).reverse()],
)

row(
  15,
  [-293.6, -63.4],
  [
    [401, -293.6, -67.43],
    ['screen', -291.12, -67.43],
    [402, -284.11, -67.43],
    ['screen', -282.2, -69.44],
    [403, -269.38, -69.44],
    [404, -260.87, -69.44],
    [405, -252.86, -69.44],
    [406, -247.91, -69.44],
    ['screen', -244.06, -75.03],
    [407, -234.6, -75.03],
    [408, -218.45, -75.03],
    [410, -212.62, -75.03],
    ['screen', -210.34, -77.27],
    [411, -202.23, -77.27],
    [412, -194.65, -77.27],
    [413, -194.65, -66.43],
  ],
  [[-181.38, -66.43], ...east],
)
row(
  15,
  [-194.65, -66.43],
  [
    ['screen', -202.98, -66.43],
    [416, -210.04, -63.22],
    [417, -217, -63.22],
    ['directory', -222.7, -62.61],
    [418, -233.68, -62.61],
    ['screen', -235.26, -62.61],
    [419, -243.8, -62.61],
    ...lobby,
    ['screen', -263.35, -63.4],
    ['screen', -263.35, -66.35],
    [420, -276.5, -66.35],
    [421, -280.2, -66.35],
    ['screen', -282.94, -63.4],
    ['screen', -293.6, -63.4],
  ],
  [[-305.67, -63.4], ...south.slice().reverse(), [-181.38, -66.43]],
)

row(
  18,
  [-296, -63.4],
  [
    ['screen', -296, -67.9],
    [522, -292.54, -67.9],
    ['screen', -292.54, -66.35],
    [501, -284.35, -66.35],
    ['screen', -282.67, -68.16],
    [502, -269.87, -68.16],
    ['screen', -269.87, -71.17],
    [503, -258.9, -71.17],
    ['screen', -258.9, -72.85],
    [504, -248.51, -72.85],
    ['screen', -248.51, -71.24],
    [505, -238.33, -71.24],
    ['screen', -238.33, north(-238.33) + 0.18],
    ['window', -218.35, north(-218.35) + 0.18],
    ['screen', -218.35, -74.54],
    [506, -212.15, -74.54],
    ['screen', -210.05, -78.53],
    [507, -201.94, -78.53],
    [508, -194.47, -78.53],
    [509, -194.47, -73.7],
    [510, -194.47, -63.78],
  ],
  [[-181.39, -63.78], ...east],
)
row(
  18,
  [-194.47, -63.78],
  [
    ['screen', -202.98, -64.08],
    [515, -210.94, -64.08],
    [516, -217, -63.32],
    ['directory', -222.7, -63.32],
    [517, -233.68, -63.32],
    ['screen', -235.26, -63.32],
    [518, -243.8, -63.32],
    ...lobby,
    ['screen', -258.9, -63.4],
    ['screen', -258.9, -68.46],
    [520, -267.5, -68.46],
    ['screen', -267.5, -65.68],
    ['screen', -275.31, -65.68],
    [521, -281.15, -65.68],
    ['screen', -282.94, -63.4],
    ['screen', -296, -63.4],
  ],
  [[-305.67, -63.4], ...south.slice().reverse(), [-181.39, -63.78]],
)

// Standalone restaurants have public return faces. The three east units
// on 5F are a single island with counters on three different sides.
function island(y: number, id: number, x: number, z: number, X: number, Z: number) {
  row(
    y,
    [x, z],
    [
      ['screen', x, Z],
      [id, X, Z],
      ['screen', X, z],
      ['tables', x, z],
    ],
  )
}
island(15, 414, -207.96, -74.47, -197.32, -69.1)
island(15, 415, -220.04, -72.04, -210.34, -66.82)
island(18, 519, -255.44, -70.27, -245.42, -65.47)
row(
  18,
  [-210.06, -75.94],
  [
    ['screen', -210.06, -66.43],
    [513, -201.94, -66.43],
    ['screen', -197.05, -66.43],
    [511, -197.05, -75.94],
    ['screen', -201.94, -75.94],
    [512, -210.06, -75.94],
  ],
)
export const twinBar = { x: -216.5, z: -69.18, r: 2.15 }
for (const s of [-1, 1]) {
  const { x, z, r } = twinBar
  barchicaStaff.push({ x: x + s * (r + 1.08), y: 18, z, yaw: (s * Math.PI) / 2, role: 'food' })
  barchica.fixtures.push(
    footprint(
      18,
      Array.from({ length: 24 }, (_, i) => {
        const a = (i * Math.PI) / 12
        return [x + s * r + Math.cos(a) * r, z + Math.sin(a) * r] as Point
      }),
    ),
  )
}
barchicaFronts.push({
  y: 18,
  x: twinBar.x - 2 * twinBar.r,
  z: twinBar.z,
  yaw: -Math.PI / 2,
  w: 4.3,
  use: 514,
})

export const stage = { x: -193.24, z: -70.8 }
at.block(12, stage.x, stage.z, 5.16, 3.8)
export const cafe = { x: -206.4, z: -73.95, yaw: -Math.PI / 2, w: 6.7, y: 12, use: 304 }
barchicaFronts.push(cafe)
at.block(12, cafe.x + 1.82, cafe.z, 3.64, cafe.w)
export const records = { x: -206.47, z: -63.19, w: 9.68 }
at.block(12, records.x, records.z, records.w, 1.14)
export const banquettes: Site[] = []
for (const x of [-198, -193, -188]) {
  for (const z of [-65, -77.1]) {
    const yaw = z === -65 ? Math.PI : 0
    banquettes.push({ x, z, yaw })
    at.block(12, x, z, 4.86, 2.15, yaw)
  }
}
for (const x of [-214, -209, -204, -199, -194, -189, -184]) {
  const z = north(x) + 1.54
  banquettes.push({ x, z, yaw: 0.1064 })
  at.block(12, x, z, 4.86, 2.15, 0.1064)
}
export const palms: Point[] = [
  [-214, -73.8],
  [-213.15, -64.05],
  [-201.21, -72.33],
  [-184.4, -68.39],
  [-184.4, -77.1],
]
for (const [x, z] of palms) at.block(12, x, z, 0.73, 0.73)

const busy = [
  301, 303, 304, 305, 306, 403, 406, 408, 410, 415, 418, 419, 420, 502, 505, 510, 511, 513, 516, 517, 518,
  519, 521,
]
for (const f of barchicaFronts) {
  if (typeof f.use !== 'number' || !busy.includes(f.use)) continue
  const [x, z] = localPoint(f.x, f.z, f.yaw, 0, -1.54)
  barchicaStaff.push({ x, z, y: f.y, yaw: f.yaw, role: 'food' })
}
at.lane(12, -275.2, -65.25, -238.2, -65.25, 8)
at.lane(12, -243, -73.49, -216.37, -73.49, 6)
at.lane(12, -213.9, -68.38, -198.4, -68.38, 4)
at.lane(15, -281.66, -67.89, -237.28, -67.89, 10)
at.lane(15, -243.49, -73.62, -213.3, -73.62, 6)
at.lane(15, -219.64, -65.14, -209.93, -65.14, 4)
at.lane(18, -294.1, -64.83, -283.22, -64.83, 2)
at.lane(18, -269.09, -69.81, -257.11, -69.81, 4)
at.lane(18, -244.43, -65.81, -214.35, -64.94, 8)
at.lane(18, -236.32, -73.37, -213.57, -73.37, 6)
at.pin(
  12,
  -214.56,
  -68.6,
  'barchica3',
  'mall',
  'バルチカ03 三层 · BLUE YARD',
  'BARCHICA03 3F · BLUE YARD',
  'バルチカ03 3階 BLUE YARD',
  '弧形入口后是咖啡吧、唱片架和设有中央舞台的餐厅。',
  'A curved entrance leads to the cafe, record bins and central stage at BLUE YARD.',
)
at.pin(
  15,
  -242.25,
  -69.27,
  'barchica4',
  'mall',
  'バルチカ03 四层餐饮街',
  'BARCHICA03 4F · Restaurants',
  'バルチカ03 4階',
  '扶梯西侧的餐饮街通往天妇罗大吉和川菜馆福龙。',
  'West of the escalators, the restaurant aisle leads to Tempura Daikichi and Sichuan restaurant Fukuryu.',
)
at.pin(
  18,
  -223.15,
  -67.65,
  'barchica5',
  'mall',
  'バルチカ03 五层酒馆街',
  'BARCHICA03 5F · Bar Alley',
  'バルチカ03 5階 横丁',
  '立饮吧的双环柜台东侧是大阪王，北侧临窗可以看到梅北公园。',
  'Osaka Oh lies east of Meganedo’s twin counters. The north windows look onto Umekita Park.',
)
