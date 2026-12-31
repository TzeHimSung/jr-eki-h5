import {
  localPoint,
  orientedRect,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Pos,
  type Ramp,
  type Rect,
  type Seat,
  type Wall,
} from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'
import type { TicketGate } from '../../station/concourseLayout.ts'

// Deep Underground JR Lines at Tokyo Station:
// 1. Yokosuka · Sobu Rapid Line (B2 Mid-Hall y=-12, B4 Concourse y=-18, B5 Deep Platforms 1-4 y=-24)
// 2. Keiyo · Musashino Line (B2 Moving Walkway Corridor & 2 JR Gates y=-12, B4 Deep E-W Platforms 1-4 y=-18)
export const DEEP_ZONES = {
  // Yokosuka-Sobu (Paid)
  sobuB2Hall: { y: -12, x0: -16, x1: 22, z0: -42, z1: 32 },
  sobuB4Concourse: { y: -18, x0: -34, x1: 18, z0: -86, z1: 86 },
  sobuPlat12: { y: -24, x0: -24.8, x1: -15.2, z0: -100, z1: 100 },
  sobuPlat34: { y: -24, x0: -5.8, x1: 3.8, z0: -100, z1: 100 },
  // Keiyo Line (Paid transfer + B2 gates + Public bypass + B4 E-W platforms)
  keiyo1fVestibule: { y: 0, x0: 31, x1: 56, z0: 93, z1: 110 },
  keiyoB1Vestibule: { y: -6, x0: 31, x1: 62, z0: 90, z1: 128 },
  keiyoB2Corridor: { y: -12, x0: 31, x1: 62, z0: 96, z1: 212 },
  keiyoB2PaidConcourse: { y: -12, x0: -24, x1: 68, z0: 212, z1: 240 },
  keiyoB2MarunouchiPub: { y: -12, x0: -58, x1: -24, z0: 164, z1: 256 },
  keiyoB2YaesuPub: { y: -12, x0: 68, x1: 92, z0: 212, z1: 256 },
  keiyoB2SouthPubBypass: { y: -12, x0: -24, x1: 68, z0: 242, z1: 256 },
  keiyoPlat12: { y: -18, x0: -56, x1: 114, z0: 211.2, z1: 220.8 },
  keiyoPlat34: { y: -18, x0: -56, x1: 114, z0: 231.2, z1: 240.8 },
} as const

// Three sequential pairs of bidirectional moving walkways along the Keiyo B2 transfer corridor
export type MovingBelt = {
  readonly id: string
  readonly y: number
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly vz: number
}

export const keiyoMovingBelts: readonly MovingBelt[] = [
  // West lane: Southbound (+Z toward Keiyo Platforms, +1.25 m/s)
  { id: 'keiyo-belt-s1', y: -12, x0: 36.0, x1: 39.0, z0: 131, z1: 151, vz: 1.25 },
  { id: 'keiyo-belt-s2', y: -12, x0: 36.0, x1: 39.0, z0: 157, z1: 177, vz: 1.25 },
  { id: 'keiyo-belt-s3', y: -12, x0: 36.0, x1: 39.0, z0: 183, z1: 203, vz: 1.25 },
  // East lane: Northbound (-Z back toward 1F/B1 Concourse, -1.25 m/s)
  { id: 'keiyo-belt-n1', y: -12, x0: 54.0, x1: 57.0, z0: 131, z1: 151, vz: -1.25 },
  { id: 'keiyo-belt-n2', y: -12, x0: 54.0, x1: 57.0, z0: 157, z1: 177, vz: -1.25 },
  { id: 'keiyo-belt-n3', y: -12, x0: 54.0, x1: 57.0, z0: 183, z1: 203, vz: -1.25 },
]

export function deepWalkwaySpeed(p: Pos): Point {
  if (Math.abs(p.y + 12) > 0.35) return [0, 0]
  for (const b of keiyoMovingBelts) {
    if (p.x >= b.x0 && p.x <= b.x1 && p.z >= b.z0 && p.z <= b.z1) {
      return [0, b.vz]
    }
  }
  return [0, 0]
}

export const deepAreas: Area[] = [
  // Sobu B2, B4, B5 (Paid)
  { ...DEEP_ZONES.sobuB2Hall, style: 'paid', paid: true },
  { ...DEEP_ZONES.sobuB4Concourse, style: 'paid', paid: true },
  { ...DEEP_ZONES.sobuPlat12, style: 'platform', paid: true },
  { ...DEEP_ZONES.sobuPlat34, style: 'platform', paid: true },
  // Keiyo 1F/B1/B2 Paid Transfer + B4 Deep E-W Platforms
  { ...DEEP_ZONES.keiyo1fVestibule, style: 'paid', paid: true },
  { ...DEEP_ZONES.keiyoB1Vestibule, style: 'paid', paid: true },
  { ...DEEP_ZONES.keiyoB2Corridor, style: 'paid', paid: true },
  { ...DEEP_ZONES.keiyoB2PaidConcourse, style: 'paid', paid: true },
  { ...DEEP_ZONES.keiyoPlat12, style: 'platform', paid: true },
  { ...DEEP_ZONES.keiyoPlat34, style: 'platform', paid: true },
  // Keiyo B2 Public Forecourts & South Bypass Corridor (0 gate crossings back to KITTE / Marunouchi!)
  { ...DEEP_ZONES.keiyoB2MarunouchiPub, style: 'underground', paid: false },
  { ...DEEP_ZONES.keiyoB2YaesuPub, style: 'underground', paid: false },
  { ...DEEP_ZONES.keiyoB2SouthPubBypass, style: 'underground', paid: false },
]

export const deepObstacles: Rect[] = []
export const deepFixtures: Rect[] = []
export const deepGates: TicketGate[] = []
export const deepFareWalls: Rect[] = []
export const deepSeats: Seat[] = []

function addDeepGate(
  id: string,
  y: number,
  x: number,
  z: number,
  name: string,
  zh: string,
  en: string,
  sign: 1 | -1,
  min: number,
  max: number,
  yaw = 0,
) {
  deepGates.push({ id, x, y, z, name, zh, en, sign, min, max, yaw })
  function part(mid: number, w: number, d: number, height: number, offset = 0) {
    const [X, Z] = localPoint(x, z, yaw, offset, mid)
    deepFixtures.push({ ...orientedRect(y, X, Z, w, d, yaw), height })
  }
  for (let i = -4; i <= 4; i++) part(i * 1.62, 1.64, 0.32, 1.11)
  for (const side of [-1, 1] as const) {
    const end = side < 0 ? min : max
    const limit = Math.abs(end)
    const boothInner = 6.64
    const boothOuter = Math.min(limit, 7.9)
    if (boothOuter > boothInner + 0.05) {
      part(((boothInner + boothOuter) / 2) * side, 1.5, boothOuter - boothInner, 3.2)
    }
    if (limit > boothOuter + 0.05) {
      part(((boothOuter + limit) / 2) * side, 0.44, limit - boothOuter + 0.24, 2.5)
    }
  }
}

// 2 New JR Ticket Gates on Keiyo B2 (y = -12), matching official JR East Keiyo Line map!
addDeepGate('keiyoMarunouchiGate', -12, -24, 226, '京葉地下丸の内口', '京叶地下丸之内口', 'Keiyo UG Marunouchi Gate', 1, -14.2, 14.2)
addDeepGate('keiyoYaesuGate', -12, 68, 226, '京葉地下八重洲口', '京叶地下八重洲口', 'Keiyo UG Yaesu Gate', -1, -14.2, 14.2)

// Moving walkway slim glass-and-steel side balustrades along each belt segment (strictly outside belt [x0, x1]!)
for (const belt of keiyoMovingBelts) {
  for (const sx of [belt.x0 - 0.12, belt.x1 + 0.12]) {
    deepFixtures.push({
      y: belt.y,
      x0: sx - 0.1,
      x1: sx + 0.1,
      z0: belt.z0 + 0.15,
      z1: belt.z1 - 0.15,
      height: 1.05,
    })
  }
}

// Deep concourse waiting benches (Sobu B4 Concourse & Keiyo B2 Paid Concourse)
export const deepBenches: readonly {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  { id: 'sobuB4North', y: -18, x: -10.5, z: -34, yaw: 0 },
  { id: 'sobuB4South', y: -18, x: -10.5, z: 34, yaw: Math.PI },
  { id: 'keiyoB2Center', y: -12, x: 21, z: 226, yaw: 0 },
]

for (const bench of deepBenches) {
  deepFixtures.push({
    y: bench.y,
    x0: bench.x - 1.8,
    x1: bench.x + 1.8,
    z0: bench.z - 0.35,
    z1: bench.z + 0.35,
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    deepSeats.push(chair(site, `deep:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
  }
}

function makeRamp(
  y: number,
  x: number,
  z: number,
  X: number,
  Z: number,
  w: number,
  h: number,
  mode: 'stair' | 'paired' | 'mixed',
  platform?: number,
): Ramp {
  const length = Math.hypot(X - x, Z - z)
  return {
    from: { x, y, z },
    to: { x: X, y: y + h, z: Z },
    w,
    length,
    dx: (X - x) / length,
    dz: (Z - z) / length,
    moving: mode !== 'stair',
    ...(mode === 'paired' ? { paired: true } : {}),
    ...(platform !== undefined ? { platform } : {}),
  }
}

// All Deep Underground Ramps & Escalators (every single one uses proven 6 m rise over 12.5 m run = 25.6 deg!)
export const deepRamps: Ramp[] = [
  // --- Yokosuka · Sobu Rapid Line (Paid) ---
  // B1 (-6) <-> B2 (-12): Grand Escalator directly beneath the 338" Marunouchi LED Vision!
  makeRamp(-12, 9.5, -30.5, 9.5, -18.0, 3.0, 6, 'mixed'),
  // B2 (-12) <-> B4 (-18): Twin transfer banks cleanly clear of B4->B5 platform stairwells
  makeRamp(-18, 9.5, 4, 9.5, -8.5, 2.6, 6, 'mixed'),
  makeRamp(-18, -10.5, 4, -10.5, -8.5, 2.4, 6, 'mixed'),
  // B4 (-18) <-> B5 (-24): Sobu Island 1-2 (x = -20) — 3 banks
  makeRamp(-24, -20, -64, -20, -51.5, 1.65, 6, 'paired', 101),
  makeRamp(-24, -20, -20, -20, -7.5, 1.6, 6, 'stair', 101),
  makeRamp(-24, -20, 64, -20, 51.5, 1.65, 6, 'paired', 101),
  // B4 (-18) <-> B5 (-24): Sobu Island 3-4 (x = -1) — 3 banks
  makeRamp(-24, -1, -64, -1, -51.5, 1.65, 6, 'paired', 103),
  makeRamp(-24, -1, -20, -1, -7.5, 1.6, 6, 'stair', 103),
  makeRamp(-24, -1, 64, -1, 51.5, 1.65, 6, 'paired', 103),

  // --- Keiyo Line (Paid Transfer + B4 Deep E-W Platforms) ---
  // 1F (0) <-> B1 (-6) South Passage Keiyo Vestibule
  makeRamp(-6, 48, 107, 48, 94.5, 2.6, 6, 'mixed'),
  // B1 (-6) <-> B2 (-12) Descent to Keiyo Moving Walkway Corridor
  makeRamp(-12, 48, 125, 48, 112.5, 2.8, 6, 'mixed'),
  // B2 (-12) <-> B4 (-18): Keiyo Island 1-2 (z = 216, East-West!) — 2 banks
  makeRamp(-18, -10, 216, 2.5, 216, 1.65, 6, 'paired', 201),
  makeRamp(-18, 52, 216, 39.5, 216, 1.6, 6, 'stair', 201),
  // B2 (-12) <-> B4 (-18): Keiyo Island 3-4 (z = 236, East-West!) — 2 banks
  makeRamp(-18, -10, 236, 2.5, 236, 1.65, 6, 'paired', 203),
  makeRamp(-18, 52, 236, 39.5, 236, 1.6, 6, 'stair', 203),

  // --- Public Art Road B1 (-6) <-> Keiyo Marunouchi Public Forecourt B2 (-12) ---
  makeRamp(-12, -49, 182, -49, 169.5, 2.6, 6, 'mixed'),
]

// Collision platform edges for the 4 deep underground island platforms (preventing walking onto tracks!)
export function deepPlatformEdges(): Wall[] {
  const walls: Wall[] = []
  const addRectEdges = (y: number, x0: number, x1: number, z0: number, z1: number) => {
    const h = 1.25
    const width = 0.24
    // North, South, West, East platform perimeter rails
    walls.push(
      { x: x0, z: z0, X: x1, Z: z0, y, h, width },
      { x: x0, z: z1, X: x1, Z: z1, y, h, width },
      { x: x0, z: z0, X: x0, Z: z1, y, h, width },
      { x: x1, z: z0, X: x1, Z: z1, y, h, width },
    )
  }
  const s12 = DEEP_ZONES.sobuPlat12
  const s34 = DEEP_ZONES.sobuPlat34
  const k12 = DEEP_ZONES.keiyoPlat12
  const k34 = DEEP_ZONES.keiyoPlat34
  addRectEdges(s12.y, s12.x0, s12.x1, s12.z0, s12.z1)
  addRectEdges(s34.y, s34.x0, s34.x1, s34.z0, s34.z1)
  addRectEdges(k12.y, k12.x0, k12.x1, k12.z0, k12.z1)
  addRectEdges(k34.y, k34.x0, k34.x1, k34.z0, k34.z1)
  return walls
}

export const deepLanes: Lane[] = [
  // Sobu B2 & B4 Concourses
  [-12, 0, -34, 0, 24, 8],
  [-18, -10.5, -76, -10.5, 76, 18],
  [-18, 9.5, -76, 9.5, 76, 14],
  // Sobu B5 Platforms 1-4
  [-24, -23.1, -88, -23.1, 88, 12],
  [-24, -16.9, -88, -16.9, 88, 12],
  [-24, -4.1, -88, -4.1, 88, 12],
  [-24, 2.1, -88, 2.1, 88, 12],
  // Keiyo B2 Moving Walkway Center Promenade & Concourse
  [-12, 46.5, 128, 46.5, 208, 16],
  [-12, -16, 226, 60, 226, 14],
  [-12, -46, 188, -46, 248, 10],
  [-12, -18, 249, 82, 249, 10],
  // Keiyo B4 E-W Platforms 1-4
  [-18, -48, 212.9, 106, 212.9, 12],
  [-18, -48, 219.1, 106, 219.1, 12],
  [-18, -48, 232.9, 106, 232.9, 12],
  [-18, -48, 239.1, 106, 239.1, 12],
]

function place(
  id: string,
  y: number,
  x: number,
  z: number,
  kind: Place['kind'],
  zh: string,
  en: string,
  jp: string,
  infoZh: string,
  infoEn: string,
): Place {
  return {
    id,
    x,
    y,
    z,
    kind,
    jp,
    name: { 'zh-CN': zh, en },
    info: { 'zh-CN': infoZh, en: infoEn },
  }
}

export const deepPlaces: Place[] = [
  place(
    'sobuB2Hall',
    -12,
    0,
    -18,
    'rail',
    '总武线 B2 换乘中庭',
    'Sobu Line B2 Mid-Transfer Hall',
    '総武地下連絡中階（B2F）',
    '位于 338 寸丸之内 LED 大屏下方的总武线深层换乘中转层，连接 B1 GRANSTA 与 B4 总武地下站厅。',
    'Intermediate transfer hall beneath the 338-inch Marunouchi LED Vision linking B1 GRANSTA and B4 Sobu Concourse.',
  ),
  place(
    'sobuB4Concourse',
    -18,
    -10.5,
    18,
    'rail',
    '总武地下 B4F 站厅',
    'Sobu Underground B4F Concourse',
    '総武地下コンコース（B4F）',
    '丸之内广场深层地下 4 层的横须贺·总武快速线与成田特快（N’EX）换乘大厅，直通 B5 地下 1–4 番站台。',
    'Deep B4F concourse beneath Marunouchi Plaza serving Yokosuka-Sobu Rapid and Narita Express B5F platforms.',
  ),
  place(
    'sobuTrack1',
    -24,
    -23.0,
    0,
    'rail',
    '总武地下 1 番站台（横须贺线）',
    'Sobu UG Platform 1 (Yokosuka Line)',
    '総武地下1番線 横須賀線',
    '横须贺线（下行）往品川・横滨・大船・镰仓・久里滨方向（E235 系 1000 番台）。',
    'Yokosuka Line southbound for Shinagawa, Yokohama, Kamakura, and Kurihama.',
  ),
  place(
    'sobuTrack2',
    -24,
    -17.0,
    0,
    'rail',
    '总武地下 2 番站台（横须贺・总武快速）',
    'Sobu UG Platform 2 (Yokosuka / Sobu Rapid)',
    '総武地下2番線 横須賀・総武快速線',
    '横须贺线・总武快速线及特急「しおさい」发车站台，往横滨・逗子・铫子方向。',
    'Yokosuka / Sobu Rapid and Shiosai Limited Express platform.',
  ),
  place(
    'sobuTrack3',
    -24,
    -4.0,
    0,
    'rail',
    '总武地下 3 番站台（总武快速・成田特快）',
    'Sobu UG Platform 3 (Sobu Rapid / N’EX)',
    '総武地下3番線 総武快速線・成田エクスプレス',
    '总武快速线及成田特快 N’EX 往千叶・成田机场方向发车站台。',
    'Sobu Rapid Line and Narita Express (N’EX) platform for Chiba and Narita Airport.',
  ),
  place(
    'sobuTrack4',
    -24,
    2.0,
    0,
    'rail',
    '总武地下 4 番站台（成田特快 N’EX）',
    'Sobu UG Platform 4 (Narita Express N’EX)',
    '総武地下4番線 成田エクスプレス・総武快速線',
    '成田特快 N’EX（E259 系）往成田机场第 1・2 候机楼及千叶・君津方向主力站台。',
    'Primary Narita Express (N’EX) E259 platform for Narita Airport Terminals 1 & 2 and Chiba.',
  ),
  place(
    'keiyoMovingWalkway',
    -12,
    46.5,
    167,
    'rail',
    '京叶联络通路（自动人行道）',
    'Keiyo Moving Walkway Corridor',
    '京葉連絡通路（動く歩道）',
    '连接东京站南通路与京叶地下站厅的标志性地下长廊，设有三段双向自动人行道（動く歩道）。',
    'Iconic subterranean transfer corridor equipped with three sequential pairs of moving walkways to the Keiyo Line.',
  ),
  place(
    'keiyoB2Concourse',
    -12,
    21,
    220,
    'rail',
    '京叶地下 B2F 站厅',
    'Keiyo Underground B2F Concourse',
    '京葉地下コンコース（B2F）',
    '京叶线与武藏野线换乘大厅，两侧衔接京叶地下丸之内口与京叶地下八重洲口，下行直达 B4 站台。',
    'B2F Keiyo & Musashino Line concourse flanked by Keiyo UG Marunouchi and Yaesu Gates above B4F platforms.',
  ),
  place(
    'keiyoMarunouchiGate',
    -12,
    -30,
    226,
    'rail',
    '京叶地下丸之内口',
    'Keiyo UG Marunouchi Gate',
    '京葉地下丸の内口',
    '京叶地下站厅西侧 JR 检票口，外连丸之内地下艺术走廊、KITTE 丸之内与东京国际论坛方向。',
    'Western B2 JR ticket gate of the Keiyo concourse linking to Art Road, KITTE Marunouchi, and Tokyo International Forum.',
  ),
  place(
    'keiyoYaesuGate',
    -12,
    74,
    226,
    'rail',
    '京叶地下八重洲口',
    'Keiyo UG Yaesu Gate',
    '京葉地下八重洲口',
    '京叶地下站厅东侧 JR 检票口，经南侧免票连廊可与丸之内侧互通。',
    'Eastern B2 JR ticket gate of the Keiyo concourse with fare-free south bypass to the Marunouchi side.',
  ),
  place(
    'keiyoTrack1',
    -18,
    28,
    213.0,
    'rail',
    '京叶地下 1 番站台（京叶快速・特急）',
    'Keiyo UG Platform 1 (Keiyo Rapid / Express)',
    '京葉地下1番線 京葉線・特急わかしお',
    '京叶线快速及特急「わかしお」「さざなみ」往舞滨（东京迪士尼度假区）・苏我・安房鸭川方向。',
    'Keiyo Rapid and Wakashio/Sazanami Express platform for Maihama (Tokyo Disney Resort) and Soga.',
  ),
  place(
    'keiyoTrack2',
    -18,
    28,
    219.0,
    'rail',
    '京叶地下 2 番站台（京叶线）',
    'Keiyo UG Platform 2 (Keiyo Line)',
    '京葉地下2番線 京葉線',
    '京叶线普通・快速（E233 系 5000 番台深红涂装）往新木场・舞滨・海滨幕张・苏我方向。',
    'Keiyo Line E233-5000 platform for Shin-Kiba, Maihama, Kaihimmakuhari, and Soga.',
  ),
  place(
    'keiyoTrack3',
    -18,
    28,
    233.0,
    'rail',
    '京叶地下 3 番站台（武藏野线）',
    'Keiyo UG Platform 3 (Musashino Line)',
    '京葉地下3番線 武蔵野線',
    '武藏野线直通列车往舞滨・西船桥・新松户・府中本町方向。',
    'Musashino Line through-service platform for Maihama, Nishi-Funabashi, and Fuchuhommachi.',
  ),
  place(
    'keiyoTrack4',
    -18,
    28,
    239.0,
    'rail',
    '京叶地下 4 番站台（京叶线）',
    'Keiyo UG Platform 4 (Keiyo Line)',
    '京葉地下4番線 京葉線',
    '京叶线始发站台（TYO JE 01），往八丁堀・舞滨・海滨幕张・苏我方向。',
    'Keiyo Line originating platform (TYO JE 01) for Hatchobori, Maihama, and Soga.',
  ),
]
