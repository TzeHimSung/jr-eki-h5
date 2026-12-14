import type { Area, Pos, Place, Rect, Ramp, Lane, Spawn } from '../../core/world.ts'
export type { Pos } from '../../core/world.ts'

// Metres, Y up. Local X follows the tracks towards Kyoto, Z the south concourse.
export const levels = [-6, 0, 6, 12, 18]
export const floorNames = ['B1', '1F', '2F', '3F', '5F']
export const floorIndex = (y: number) => Math.max(0, Math.min(4, Math.round((y + 6) / 6)))
// 2F Atrium Plaza, looking south (+Z) into the station, away from Grand Front.
export const start: Spawn = { x: 0, y: 6, z: -79, yaw: Math.PI }
export const tokiPlaza: Spawn = { x: -3.5, y: 18, z: 17, yaw: 0.035 }
export const areas: Area[] = []
export const obstacles: Rect[] = []
export const fixtures: Rect[] = []
function post(y: number, x: number, z: number, r: number) {
  fixtures.push({ x0: x - r, z0: z - r, x1: x + r, z1: z + r, y })
}
for (let i = 0; i < 4; i++) {
  const a = (i * Math.PI) / 2 + 0.785
  post(-6, -2 + Math.sin(a) * 11, 127 + Math.cos(a) * 11, 0.32)
}
for (let i = 0; i < 7; i++) for (const x of [108, 129]) post(0, x, -20 + i * 7, 0.24)
for (let i = 0; i < 5; i++) post(0, -144 + i * 10, -112, 0.2)
for (const x of [-142, -122, -102, -82])
  for (const z of [-115, -72]) fixtures.push({ x0: x - 1.63, z0: z - 0.06, x1: x + 1.63, z1: z + 0.62, y: 0 })
for (const s of [-1, 1]) {
  for (let i = 0; i < 7; i++) post(0, -146 + i * 14, -91 + 25 * s, 0.1)
  for (const z of [-28, -6, 9, 23]) post(18, s * 10.62, z, 0.46)
}
export const ramps: Ramp[] = []
export const places: Place[] = []
function add(y: number, x0: number, z0: number, x1: number, z1: number, style = 'deck') {
  areas.push({ x0, x1, z0, z1, y, style })
}
function shop(y: number, x0: number, z0: number, x1: number, z1: number) {
  obstacles.push({ x0, x1, z0, z1, y })
}
function at(y: number, x: number, z: number, name: string, jp: string, info: string, kind = 'mall') {
  places.push({ x, y, z, name, jp, info, kind })
}
function ramp(y: number, x: number, from: number, to: number, w = 4) {
  ramps.push({ x, from, to, y, w })
}
// The sky plaza, south/north connecting bridge and its two landings.
add(18, -11, -34, 11, 34, 'plaza')
ramp(12, 0, -46, -34)
add(12, -10, -52, 10, 50, 'bridge')
ramp(6, 0, -64, -52)
ramp(6, 0, 62, 50)
at(
  18,
  0,
  8,
  '时空广场',
  '時空の広場',
  '抬头是钢架大屋顶。沿栏杆可以望见列车进出大阪站，向北下楼可到南北连络桥。',
  'view',
)
at(12, 0, -4, '南北连络桥', '南北連絡橋・連絡橋口', '北端通向 LUCUA 和中央北口，南端通向大丸梅田店。', 'rail')
shop(18, 4, 2, 6, 4)
shop(18, -6, -23, -4, -21)
for (const x of [-10, 8]) for (const z of [-15, 17, 26]) shop(18, x, z, x + 2, z + 3)
// 2F. Arrival halls and the outdoor concourse.
add(6, -80, -86, 62, -62, 'mall')
add(6, -80, -62, -16, -42, 'mall')
add(6, 16, -62, 62, -42, 'mall')
add(6, -16, -62, -5, -61)
add(6, 5, -62, 16, -61)
add(6, -34, 62, 34, 80, 'mall')
ramp(0, -11, -49, -61)
ramp(0, 11, 50, 62)
add(6, -12, -114, 6, -86)
add(6, -31, -156, 15, -114, 'mall')
add(6, -19, -175, -6, -156)
add(6, -35, -214, 12, -175, 'mall')
add(6, 33, -111, 44, -86)
add(6, 25, -151, 73, -111, 'mall')
add(6, 62, -78, 105, -66)
add(6, 105, -106, 136, -55, 'mall')
add(6, -110, -78, -80, -66)
add(6, -130, -83, -110, -57, 'mall')
ramp(0, 117, -43, -55)
ramp(0, -94, -54, -66)
ramp(0, -23, -98, -86)
at(
  6,
  0,
  -75,
  '中央北口 · 中庭广场',
  'アトリウム広場',
  '这里是大阪站二楼北广场。向南进入车站，向北沿空中步道前往 Grand Front 南馆。',
  'view',
)
at(6, 52, -72, '钟琴广场', 'カリヨン広場', '沿东侧天桥可到阪急大阪梅田站，北侧步道通往友都八喜。', 'view')
at(6, -41, -56, 'LUCUA 1100', 'ルクア イーレ', '大阪站北楼西馆，向西经过连接通道可到 INOGATE。')
at(6, 33, -56, 'LUCUA', 'ルクア大阪', '大阪站北楼东馆，向东可达钟琴广场。')
at(
  6,
  -4,
  -129,
  'Grand Front 南馆',
  'グランフロント大阪 南館',
  '从大阪站中央北口过连桥，穿过南馆主通廊，继续向北进入北馆。',
)
at(6, -14, -195, 'Grand Front 北馆', 'グランフロント大阪 北館', '连桥以北的挑空中庭，连接知识之都的公共空间。')
at(
  6,
  44,
  -126,
  'LINKS UMEDA',
  'ヨドバシ梅田',
  '友都八喜梅田大楼与 LINKS UMEDA 购物区。沿南侧连桥回到车站北楼。',
)
at(6, 116, -75, '阪急大阪梅田站', '阪急 大阪梅田駅', '二楼中央检票口，向南下到地面层可以前往阪急百货。', 'rail')
at(6, -119, -70, 'INOGATE 大阪', 'イノゲート大阪', '沿连接步道向东回到 LUCUA，向南下楼抵达西口。')
at(6, 0, 70, '南门连廊', 'サウスゲートビル', '沿北侧扶梯上楼到南北连络桥，或下楼前往大丸。', 'rail')
// 1F. Passages flank the ticketed area, rather than going through the tracks.
add(0, -77, -49, 78, 50, 'hall')
add(0, -35, 50, -7, 68, 'mall')
add(0, -122, -26, -77, 43, 'hall')
add(0, -132, 43, -79, 79, 'mall')
add(0, -108, -54, -84, -26, 'hall')
add(0, -155, -126, -56, -54, 'park')
add(0, -56, -113, -16, -91, 'square')
add(0, 78, -18, 107, -4, 'cross')
add(0, 107, -43, 130, 40, 'hall')
add(0, 130, -26, 165, 31, 'mall')
add(0, 78, 30, 107, 40, 'cross')
for (const x of [-52, 13]) shop(0, x, -31, x + 38, 30)
shop(0, -78, -22, -67, 26)
shop(0, -108, 2, -96, 25)
fixtures.push({ x0: 113.91, z0: -23, x1: 114.09, z1: 11, y: 0 })
at(
  0,
  0,
  0,
  'JR 大阪站中央口',
  '大阪駅 中央口',
  '北侧上楼前往 Grand Front，沿南侧通道下楼前往阪神和 DIAMOR。',
  'rail',
)
at(0, 62, -10, '御堂筋口', '御堂筋口', '由东侧人行横道前往阪急梅田本店。', 'rail')
at(0, -60, 22, '樱桥口', '桜橋口', '车站西南侧的出入口，沿南侧站厅可返回中央口。', 'rail')
at(0, -90, 4, '西口', '大阪駅 西口', '北侧连接 INOGATE，南侧紧邻 KITTE 大阪。', 'rail')
at(0, -105, 60, 'KITTE 大阪', 'ＫＩＴＴＥ大阪', '走进西口旁的中庭，沿北侧通道回到大阪站。')
at(0, -14, 58, '大丸梅田店', '大丸梅田店', '位于大阪站南楼，旁边是前往阪神百货的地下通道。')
at(0, 141, 1, '阪急百货梅田本店', '阪急うめだ本店', '南北大厅沿街陈列橱窗，北侧连接阪急车站。')
at(0, -40, -102, '梅北广场', 'うめきた広場', 'Grand Front 南馆前的露天广场，西侧是梅北公园。', 'view')
at(
  0,
  -107,
  -95,
  'Grand Green Osaka',
  'うめきた公園',
  '梅北公园的草坪、散步道与大屋顶，向东可回梅北广场。',
  'view',
)
// Basement, including a second way to return from Hankyu.
add(-6, -11, 62, 6, 110, 'underground')
ramp(-6, -2, 62, 50)
add(-6, 6, 71, 70, 99, 'underground')
add(-6, 60, 52, 126, 71, 'underground')
add(-6, 110, 40, 126, 52, 'underground')
ramp(-6, 98, 52, 40)
add(-6, -24, 110, 20, 144, 'underground')
at(
  -6,
  -2,
  81,
  '阪神大阪梅田站',
  '阪神 大阪梅田駅 百貨店口',
  '检票口对面是阪神百货。沿通道继续往南到 DIAMOR。',
  'rail',
)
at(-6, 24, 85, '阪神梅田本店', '阪神梅田本店', '地下一层的食品街，向东的地下通路通往御堂筋方向。')
at(
  -6,
  -2,
  128,
  'DIAMOR 大阪',
  'ディアモール大阪 円形広場',
  '日光穹顶下的圆形广场，北侧通道通往阪神和 JR 大阪站。',
  'view',
)
// Windows, stalls and seating. Footprints are shared by rendering, map, routing and collision.
for (const [x, z, w, d] of [
  [-80, -86, 52, 5],
  [17, -86, 15, 5],
  [45, -86, 17, 5],
  [-80, -47, 64, 5],
  [16, -47, 46, 5],
  [-31, -156, 6, 32],
  [9, -156, 6, 32],
  [-31, -120, 14, 6],
  [3, -120, 12, 6],
  [-35, -214, 47, 6],
  [-35, -208, 6, 33],
  [6, -208, 6, 33],
  [25, -151, 48, 6],
  [25, -145, 5, 34],
  [68, -145, 5, 34],
  [130, -106, 6, 51],
  [105, -106, 25, 5],
  [-130, -83, 6, 26],
  [-34, 75, 68, 5],
])
  shop(6, x, z, x + w, z + d)
for (const [x, z, w, d] of [
  [-132, 72, 53, 7],
  [-132, 43, 6, 29],
  [-85, 43, 6, 29],
  [159, -26, 6, 57],
  [130, -26, 29, 6],
  [130, 25, 29, 6],
  [-35, 62, 28, 6],
  [125, -42, 5, 17],
])
  shop(0, x, z, x + w, z + d)
for (const [x, z, w, d] of [
  [8, 71, 48, 5],
  [8, 94, 62, 5],
  [-24, 110, 5, 34],
  [15, 110, 5, 34],
  [-19, 139, 34, 5],
  [60, 52, 30, 4],
])
  shop(-6, x, z, x + w, z + d)
export function within(a: Rect, x: number, z: number, pad = 0) {
  return x >= a.x0 - pad && x <= a.x1 + pad && z >= a.z0 - pad && z <= a.z1 + pad
}
export function rampY(r: Ramp, z: number) {
  return r.y + (6 * (z - r.from)) / (r.to - r.from)
}
export function onRamp(r: Ramp, x: number, z: number, pad = 0) {
  return (
    Math.abs(x - r.x) <= r.w + pad && z >= Math.min(r.from, r.to) - pad && z <= Math.max(r.from, r.to) + pad
  )
}
export function walkY(x: number, y: number, z: number, clearance = 0.32): number | undefined {
  for (const r of ramps) {
    if (onRamp(r, x, z)) {
      const h = rampY(r, z)
      if (Math.abs(y - h) < 0.52 && Math.abs(x - r.x) < r.w - clearance) return h
    }
  }
  const h = levels[floorIndex(y)]
  if (Math.abs(y - h) > 0.53 || !areas.some((a) => a.y === h && within(a, x, z))) return
  if (
    obstacles.some((a) => a.y === h && within(a, x, z, clearance)) ||
    fixtures.some((a) => a.y === h && within(a, x, z, clearance))
  )
    return
  // Allow the lower concourse beneath a staircase only where there is headroom.
  if (ramps.some((r) => onRamp(r, x, z) && r.y === h && rampY(r, z) - h < 2.4)) return
  return h
}
// Find actual outer edges of the union of public walkways. No walls at shared entrances.
export function boundary(
  a: Rect,
  callback: (x: number, z: number, X: number, Z: number, rotation: number) => void,
) {
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      dx = Math.round(Math.sin(angle)),
      dz = Math.round(Math.cos(angle))
    const n = i % 2 ? a.z1 - a.z0 : a.x1 - a.x0
    const x = i === 1 ? a.x1 : a.x0,
      z = i === 0 ? a.z1 : a.z0
    let start = -1
    for (let j = 0; j <= n; j++) {
      const u = x + Math.abs(dz) * (j + 0.5) + dx * 0.2,
        v = z + Math.abs(dx) * (j + 0.5) + dz * 0.2
      const covered =
        areas.some((o) => o.y === a.y && within(o, u, v)) ||
        ramps.some((r) => (r.y === a.y || r.y + 6 === a.y) && onRamp(r, u, v, 0.21))
      if (j < n && !covered) {
        if (start < 0) start = j
        continue
      }
      if (start >= 0) {
        callback(
          x + Math.abs(dz) * start,
          z + Math.abs(dx) * start,
          x + Math.abs(dz) * j,
          z + Math.abs(dx) * j,
          angle,
        )
        start = -1
      }
    }
  }
}
export const lanes: Lane[] = [
  [18, -6, 12, -6, -18, 3],
  [18, 2, 29, 2, -28, 5],
  [18, -7, -26, 6, -26, 2],
  [12, -6, -43, -6, 39, 6],
  [6, -65, -71, 120, -71, 13],
  [6, -3, -148, -3, -74, 7],
  [6, 39, -132, 39, -75, 5],
  [6, -12, -200, -12, -132, 6],
  [0, 3, -44, 3, 42, 9],
  [0, -109, 36, 122, 36, 12],
  [0, 119, -34, 119, 33, 8],
  [0, -59, -36, -59, 34, 5],
  [0, 61, -38, 61, 41, 6],
  [0, -97, -114, -97, -61, 4],
  [-6, -2, 64, -2, 136, 6],
  [-6, 1, 84, 65, 84, 7],
  [6, -31, 69, 31, 69, 4],
  [0, -123, 56, -93, 56, 4],
]
export const mapLabels: [string, number, number][] = [
  ['梅北', -103, -138],
  ['大阪駅', -28, 1],
  ['梅田', 167, 60],
  ['西梅田', -114, 106],
]
export const miniLabels = ['LUCUA', '南门连廊', '樱桥口', '御堂筋口']
export function walkwaySpeed(p: Pos) {
  return p.y === 0 && Math.abs(p.x - 114) < 1.87 && p.z > -23 && p.z < 11 ? 0.83 * Math.sign(p.x - 114) : 0
}
export function enclosure(a: Area) {
  if (a.y > 6) return
  const indoor = ['underground', 'mall', 'hall'].includes(a.style)
  const height = indoor ? (a.y === 0 ? 3.66 : 5.3) : 1.05
  const atrium =
    (a.y === 6 && (a.z1 <= -110 || (a.x0 === -80 && a.z1 === -62))) ||
    a.x0 === -132 ||
    (a.y < 0 && a.z1 === 144)
  return { indoor, height, atrium }
}

export function nearest(p: Pos) {
  let best = places[0],
    d = Infinity
  for (const a of places) {
    if (floorIndex(a.y) !== floorIndex(p.y)) continue
    const dist = Math.hypot(a.x - p.x, (a.y - p.y) * 8, a.z - p.z)
    if (dist < d) {
      d = dist
      best = a
    }
  }
  return best
}
export function zone(p: Pos) {
  const floor = levels[floorIndex(p.y)]
  if (floor === 18) return places[0]
  return nearest({ ...p, y: floor })
}
