import { localPoint, type Spawn } from '../../../../core/world.ts'
import { hankyu } from '../east/eastLayout.ts'
import { northWing, southWing } from '../umekita/grandLayout.ts'
import { teaDoor } from '../north/carillonLayout.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

export const interiors = floorplan()
export type Stand = { x: number; z: number; w: number; d: number; yaw: number }
export type Room = ReturnType<typeof room>
const side = Math.PI / 2

// A shop's local +Z faces the customer in the outside passage. Perspective,
// collisions, navigation and people use the same rotated frame, including all
// the oblique bookcases and individual segments of the curved shopfront.
function room(
  id: string,
  x: number,
  y: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  h: number,
  radius = 0,
) {
  const site = { x, z, yaw }
  const at = interiors.at(site),
    walls: Stand[] = [],
    windows: Stand[] = [],
    doors: Stand[] = []
  function block(x: number, z: number, w: number, d: number, yaw = 0): Stand {
    at.block(y, x, z, w, d, yaw)
    return { x, z, w, d, yaw }
  }
  function wall(x: number, z: number, w: number, yaw = 0) {
    walls.push(block(x, z, w, 0.2, yaw))
  }
  function pane(x: number, z: number, w: number, yaw = 0) {
    windows.push(block(x, z, w, 0.12, yaw))
  }
  function door(x: number, z: number, w: number, yaw = 0) {
    doors.push({ x, z, w, d: 0.16, yaw })
  }
  function front(opening: number, west?: { z: number; w: number }) {
    door(0, -0.18, opening)
    for (const s of [-1, 1]) {
      const end = w / 2 - 0.14 - radius
      pane((s * (end + opening / 2)) / 2, -0.18, end - opening / 2)
      if (radius) {
        const step = side / 12
        for (let i = 0; i < 12; i++) {
          const a = step * (i + 0.5)
          pane(
            s * (end + radius * Math.sin(a)),
            -0.18 - radius * (1 - Math.cos(a)),
            2 * radius * Math.tan(step / 2),
            s * a,
          )
        }
      }
      const x = s * (w / 2 - 0.12),
        start = -0.18 - radius
      if (s < 0 && west) {
        const near = west.z + west.w / 2,
          far = west.z - west.w / 2
        wall(x, (near + start) / 2, start - near, side)
        door(x + 0.06, west.z, west.w, -side)
        wall(x, (far - d) / 2, d + far, side)
      } else wall(x, (start - d) / 2, d + start, -s * side)
    }
  }
  function lane(x: number, z: number, X: number, Z: number, n: number) {
    at.lane(y, x, z, X, Z, n)
  }
  function pin(x: number, z: number, zh: string, en: string, jp: string, info: string, detail: string) {
    at.pin(y, x, z, id, 'mall', zh, en, jp, info, detail)
  }
  wall(0, -d + 0.12, w - 0.04)
  return { id, site, y, w, d, h, radius, walls, windows, doors, block, wall, pane, door, lane, pin, front }
}

// Grand Front South and North have distinct building axes. The 2F entrance
// position, not a multi-floor tenant centroid, sets each shop's frame.
const [ax, az] = interiors.at(southWing).point(17.8, 7.8)
export const apple = room('appleUmeda', ax, 6, az, southWing.yaw, 27, 35, 5.16, 3.6)
const westDoor = { z: -13.95, w: 3.3 }
apple.front(6, westDoor)
export const appleTables: Stand[] = [],
  avenues: Stand[] = []
for (const s of [-1, 1]) {
  for (const z of [-6.3, -11.4, -16.5, -21.6, -26.7]) appleTables.push(apple.block(s * 6.18, z, 4.42, 1.72))
}
for (const [begin, end] of [
  [-4.19, westDoor.z + westDoor.w / 2],
  [westDoor.z - westDoor.w / 2, -30.65],
]) {
  avenues.push(apple.block(-12.72, (begin + end) / 2, begin - end, 1.12, side))
}
avenues.push(apple.block(12.72, -17.42, 26.46, 1.12, -side))
export const genius = apple.block(-4.65, -33, 14.8, 3.94)
export const pickup = apple.block(7.52, -33.34, 9.48, 3.3)
apple.lane(-0.72, -2.3, -0.72, -28.9, 5)
apple.lane(-13.1, westDoor.z, 10.51, westDoor.z, 4)
apple.lane(9.95, -27, 9.95, -4.8, 3)
apple.pin(
  0,
  -17.56,
  'Apple 梅田',
  'Apple Umeda',
  'Apple 梅田',
  '大阪 GRAND FRONT 南馆二楼。弧形玻璃幕墙内是产品体验桌，店内设有 Genius Bar 和取货柜台。',
  'On 2F of Grand Front Osaka South. Behind the curved glazing are product tables, the Genius Bar and Apple Pickup.',
)

const [mx, mz] = interiors.at(northWing).point(-5.5, -25.8)
export const muji = room('muji', mx, 6, mz, side + northWing.yaw, 41, 38, 5.18)
muji.front(8)
export const stage = muji.block(9.56, -4.25, 8.1, 5.42)
export const forms = muji.block(-9.54, -4.3, 7.55, 4.84)
export const clothing: Stand[] = [],
  folded: Stand[] = [],
  textiles: Stand[] = []
for (const s of [-1, 1]) {
  textiles.push(muji.block(s * 19.66, -18, 32.22, 1.19, -s * side))
  for (const [i, z] of [-9.72, -14.39, -20.65, -25.4, -30.15].entries()) {
    folded.push(muji.block(s * (i % 2 ? 14 : 6.42), z, 4.72, 1.75))
    clothing.push(muji.block(s * (i % 2 ? 6.42 : 14), z, 4.38, 1.08))
  }
}
export const fitting = muji.block(-10.06, -36.03, 19.32, 3.9)
export const register = muji.block(9.7, -36.03, 20.1, 3.9)
muji.lane(1.18, -2.9, 1.18, -31.9, 5)
muji.lane(-17.87, -17.77, 17.67, -17.77, 5)
muji.lane(-10.31, -31.49, -10.31, -8.06, 3)
muji.pin(
  0,
  -17.78,
  '无印良品 大阪 GRAND FRONT',
  'MUJI Grand Front Osaka',
  '無印良品 グランフロント大阪',
  '北馆二楼的入口展台与服装卖场。穿过冬装陈列区可到衣架、针织衫和 ReMUJI 专区。',
  'The entrance stage and apparel floor on 2F of the North Building, with winter clothing, knitwear and ReMUJI.',
)

// A corner shop looking east over the small outdoor tables. The long
// glazed elevation faces the tracks; the bar runs down the other side.
export const tea = room('teaCafe', teaDoor.x, 6, teaDoor.z, teaDoor.yaw, teaDoor.width, teaDoor.depth, 5.04)
tea.door(0, -0.18, 3.22)
const flank = tea.w / 2 - 0.14
for (const d of [-1, 1]) tea.pane(d * (flank + 1.61) * 0.5, -0.18, flank - 1.61)
tea.pane(-flank, -(tea.d - 0.034) / 2, tea.d - 0.394, -side)
tea.wall(flank, -(tea.d + 0.18) / 2, tea.d - 0.18, -side)
export const teaBar = tea.block(3.267, -7.61, 10.421, 3.144, -side)
export const teaGifts = tea.block(3.34, -1.026, 2.82, 0.908)
export const teaWindow = { ...tea.block(-4.195, -5.985, 10.388, 1.346, -side), seats: 10 }
export const teaSeats = [-3.327, -5.476, -7.625, -9.774].map((z) => tea.block(-1.27, z, 2.074, 1))
export const teaBench = { ...tea.block(-1.408, -12.127, 4.371, 1.325, Math.PI), seats: 4 }
tea.lane(0.63, -0.894, 0.63, -10.72, 2)
tea.lane(-2.92, -2.407, -2.92, -10.719, 1)
tea.pin(
  0.799,
  -5.18,
  '星巴克 茶饮与咖啡',
  'Starbucks Tea & Café',
  'スターバックス ティー ＆ カフェ ルクア 2階店',
  '面向钟琴广场的 LUCUA 二楼茶饮店。红茶色墙面前是 TEAVANA 茶叶展示和低吧台。',
  'On LUCUA 2F facing Carillon Plaza. A low tea bar and a row of TEAVANA jars stand against the black-tea-coloured wall.',
)

// Kinokuniya Umeda Main Store floor guide: two diagonal entrances from
// the Kobe/Kyoto sides of BIGMAN lead to the east-west cross-aisle.
const [bx, bz] = interiors.at(hankyu).point(0, -95)
export const books = room('kinokuniya', bx, 0, bz, hankyu.yaw, 42, 39, 5.16)
export const racks: Stand[] = [],
  tables: Stand[] = [],
  cashiers: Stand[] = []
books.pane(0, -0.18, 24.4)
for (const s of [-1, 1]) {
  books.door(s * 14.5, -0.18, 4.6)
  books.pane(s * 18.84, -0.18, 4.08)
  books.door(s * 20.82, -25, 4.8, s * side)
  books.wall(s * 20.88, -11.39, 22.42, -s * side)
  books.wall(s * 20.88, -33.2, 11.6, -s * side)
  cashiers.push(books.block(s * 18.86, -3.62, 3.72, 4.2, Math.PI))
  for (const [i, z] of [-6.6, -11.57, -16.54, -21.51].entries()) {
    const x = 14.5 + (z + 4) * 0.55
    if (i < 3) tables.push(books.block(s * (x - 3.83), z, 3.28, 1.27, s * 0.51))
    for (let j = 0; j <= i; j++) {
      const column = i === 0 ? 1 : j
      racks.push(books.block(s * (18.24 - column * 2.64), z + (i === 3 ? 1 : 0), 3.36, 0.86, s * side))
    }
  }
  for (const x of [4.65, 8.64, 12.63, 16.62]) {
    for (const z of [-29.65, -35.5]) racks.push(books.block(s * x, z, 4.14, 0.91, s * side))
  }
  books.lane(s * 14.45, -4.2, s * 3.24, -24.86, 5)
}
for (const x of [-8, -2.7, 2.7, 8]) tables.push(books.block(x, -1.86, 4.2, 1.46))
tables.push(books.block(0, -21.93, 3.63, 1.27))
for (const z of [-6.22, -9.59, -12.96]) racks.push(books.block(0, z, 5.28, 0.94))
cashiers.push(books.block(0, -29.09, 5.01, 3.04))
books.lane(-19.75, -25, 19.75, -25, 7)
books.pin(
  -2.14,
  -18.84,
  '纪伊国屋书店 梅田本店',
  'Kinokuniya Umeda',
  '紀伊國屋書店 梅田本店',
  '阪急三番街南馆一楼。BIGMAN 两侧的入口分别通往杂志和新书区，斜向通道在店内连接东西两侧出入口。',
  'Sanbangai South, 1F. The magazine and new release entrances by BIGMAN lead to the cross-aisle between Jizo Yokocho and Chayamachi.',
)

export const corner = room('theCorner', -282, 0, 50.8, Math.PI, 32, 14.2, 5.1)
corner.front(4.8)
export const kitchen = corner.block(0, -12.04, 20.1, 4.27)
export const dining: Stand[] = []
for (const s of [-1, 1]) {
  for (const x of [5.07, 9.28, 13.48]) {
    for (const z of [-3.22, -7.37]) dining.push(corner.block(s * x, z, 2.16, 2.27))
  }
}
export const booth = corner.block(13, -12.02, 5.83, 4.32)
export const cellar = corner.block(-13, -12.02, 5.83, 4.32)
corner.lane(0, -1, 0, -8.6, 2)
corner.lane(-14.6, -5.28, 14.6, -5.28, 3)
corner.pin(
  0,
  -6.75,
  'THE CORNER 披萨与咖啡',
  'THE CORNER Pizzeria & Café',
  'THE CORNER Pizzeria&Café',
  'KITTE 大阪一楼 101 号店。穿过餐桌之间的过道，可看到开放式厨房的石窑。',
  'Restaurant 101 on KITTE Osaka 1F. The central aisle between the tables leads to a view of the stone pizza oven.',
)

// Approximate the five islands on the department store's B1 Snack Park
// plan. Yaw points from the back of a stall towards its serving counter.
export const snack = room('snackPark', 143, -6, 273, Math.PI, 32, 44, 4.54)
snack.front(7.6)
export const stalls = [
  { ...snack.block(-9.86, -8, 4.95, 4.8), name: 'カドヤ食堂', food: '中華そば' },
  { ...snack.block(-4.91, -8, 4.95, 4.8), name: 'たまご丸', food: 'オムライスとカレー' },
  {
    ...snack.block(-9.86, -12.8, 4.95, 4.8, Math.PI),
    name: '牛角焼肉食堂＆ホルモン酒場',
    food: '焼肉・ホルモン',
  },
  { ...snack.block(-4.91, -12.8, 4.95, 4.8, Math.PI), name: '大阪本場 中央市場藤味', food: 'うどん' },
  { ...snack.block(7.9, -8.35, 5.7, 4.9, -side), name: 'えきそば', food: 'そば' },
  { ...snack.block(7.9, -14.05, 5.7, 4.9, -side), name: 'ふじたま', food: '明石焼き・たこ焼き' },
  { ...snack.block(12.74, -28.25, 6.5, 5.55, -side), name: 'ローマ軒', food: '焼きスパ' },
  { ...snack.block(12.74, -34.75, 6.5, 5.55, -side), name: '寿司 魚がし日本一', food: '寿司' },
  { ...snack.block(1.69, -28.48, 9.02, 4.51), name: '海鮮丼の駅前', food: '海鮮丼' },
  {
    ...snack.block(3.945, -33, 4.51, 4.53, Math.PI),
    name: '元祖ちょぼやき本舗',
    food: 'ちょぼ焼き・たこ焼き',
  },
  {
    ...snack.block(-0.565, -33, 4.51, 4.53, Math.PI),
    name: 'お好み焼きおフクさん',
    food: 'お好み焼き・焼きそば',
  },
  { ...snack.block(-12.97, -25.84, 4.84, 6.12), name: 'うまかラーメン', food: 'ラーメン' },
  { ...snack.block(-8.13, -25.84, 4.84, 6.12), name: '天ぷらの山', food: '天丼' },
  { ...snack.block(-10.55, -31.47, 9.68, 5.14, Math.PI), name: '阪神名物 いか焼き', food: 'いか焼き' },
]
export const standing: Stand[] = []
for (const x of [-10, -4.88, 4.82, 10.61]) standing.push(snack.block(x, -19.43, 4.06, 0.88))
for (const x of [-11.54, -5.79, 0, 5.79, 11.54]) standing.push(snack.block(x, -41.67, 4.94, 0.83))
for (const z of [-4.23, -10.08, -15.93]) standing.push(snack.block(14.54, z, 4.88, 0.93, -side))
snack.lane(0.6, -2, 0.6, -24.36, 6)
snack.lane(-14.2, -21.38, 14.3, -21.38, 5)
snack.lane(8.02, -23.5, 8.02, -39.17, 3)
snack.lane(-13.15, -39.15, 13.04, -39.15, 4)
snack.pin(
  0,
  -20.74,
  '阪神小吃公园',
  'Hanshin Snack Park',
  '阪神梅田本店 スナックパーク',
  '阪神梅田本店地下一楼。站食台之间分布着鱿鱼烧、乌冬面、海鲜盖饭等小吃摊位。',
  'On B1 of Hanshin Umeda Main Store, standing counters are surrounded by stalls serving ikayaki, udon and seafood rice bowls.',
)

// Only staff stand inside these counter footprints. The forward axis of the
// character is +Z, towards customers, rather than the camera's -Z.
export const staff: (Spawn & { role: 'food' | 'retail' })[] = []
function behind(room: Room, f: Stand, u: number, v: number, turn = 0) {
  const { site, y } = room
  const [x, z] = localPoint(site.x, site.z, site.yaw, ...localPoint(f.x, f.z, f.yaw, u, v))
  const role = room === snack || room === corner || room === tea ? 'food' : 'retail'
  staff.push({ x, z, y, yaw: site.yaw + f.yaw + turn, role })
}
behind(apple, genius, -5.53, -0.61, 0.08)
behind(apple, genius, 1.97, -0.61, -0.09)
behind(apple, pickup, -2.46, -0.61, 0.08)
for (const x of [-4.65, 1.51, 7.85]) behind(muji, register, x, 0.31, x * 0.013)
for (const x of [-3.716, -1.184, 1.366, 3.966]) behind(tea, teaBar, x, 0.021, -x * 0.039)
for (const [i, f] of cashiers.entries()) behind(books, f, i ? -0.69 : 0.79, -0.189)
for (const x of [-7.34, -2.48, 3.01, 7.53]) behind(corner, kitchen, x, 0.412, x * 0.032)
for (const f of stalls) {
  behind(snack, f, 1.478 - f.w / 2, f.d / 2 - 1.812, 0.075)
  if (f.w > 8) behind(snack, f, f.w / 2 - 1.69, f.d / 2 - 2.1, -0.147)
}
