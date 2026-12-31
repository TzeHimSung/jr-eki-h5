import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Tokyo Building TOKIA (東京ビル TOKIA — Marunouchi South, strictly public paid: false):
// Fills the 62 m x 38 m urban block x:[-130,-68], z:[148,186] bridging KITTE Marunouchi (z=148),
// Marunouchi South Plaza (x=-68), Art Road South (B1 x=-58), and Tokyo International Forum (z=186)!
// Features an authentic open-air 20 m x 18 m B1 Sunken Plaza Well (matching 1f_tokia_building_05.jpg)
// with a wide grand illuminated granite staircase descending from 1F directly to the B1 dining courtyard!
export const TOKIA_BOUNDS = {
  x0: -130,
  x1: -68,
  z0: 148,
  z1: 186,
} as const

// Open-air Sunken Plaza courtyard void punched cleanly out of 1F AND out of B1 soffits.json!
export const TOKIA_SUNKEN_WELL = {
  y: -6,
  x0: -106,
  x1: -86,
  z0: 159,
  z1: 177,
} as const

export const tokiaAreas: Area[] = [
  // 1F (y = 0): Hollow 4-sided promenade rim framing the open-air B1 Sunken Plaza Well [-106,-86] x [159,177]
  { y: 0, x0: -130, z0: 148, x1: -68, z1: 159, style: 'square', paid: false },
  { y: 0, x0: -130, z0: 177, x1: -68, z1: 186, style: 'square', paid: false },
  { y: 0, x0: -130, z0: 159, x1: -106, z1: 177, style: 'hall', paid: false },
  { y: 0, x0: -86, z0: 159, x1: -68, z1: 177, style: 'square', paid: false },
  // B1 (y = -6): Sunken Courtyard & B1 Gourmet Dining Arcade (connecting South into Intl Forum B1 at z=186!)
  { y: -6, x0: -130, z0: 148, x1: -68, z1: 186, style: 'underground', paid: false },
  // B1 East Connector into Marunouchi Art Road South (unsealing x = -58, z:[158,176]!)
  { y: -6, x0: -68, z0: 158, x1: -58, z1: 176, style: 'underground', paid: false },
]

export type TokiaPavilion = Rect & {
  readonly id: string
  readonly theme: 'viron' | 'kiji' | 'curry'
}

export const tokiaPavilions: TokiaPavilion[] = [
  // 1F West Galleria: iconic Parisian VIRON Boulangerie & COTTON CLUB jazz marquee (matching 1f_tokia_official_01.webp!)
  { id: 'vironCottonClub', theme: 'viron', y: 0, x0: -129, z0: 158, x1: -120, z1: 178, height: 3.8 },
  // B1 Gourmet Arcade: Okonomiyaki Kiji & Marunouchi B1 dining bistros flanking the sunken plaza
  { id: 'kijiB1', theme: 'kiji', y: -6, x0: -129, z0: 154, x1: -120, z1: 168, height: 3.7 },
  { id: 'curryB1', theme: 'curry', y: -6, x0: -84, z0: 150, x1: -72, z1: 157, height: 3.7 },
]

export const tokiaObstacles: Rect[] = [...tokiaPavilions]
export const tokiaFixtures: Rect[] = []
export const tokiaSeats: Seat[] = []

// Interactive courtyard & terrace benches on B1 Sunken Plaza and 1F Overlook Rim
export const tokiaBenches: readonly {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}[] = [
  { id: 'sunkenNorth', x: -102, y: -6, z: 161.5, yaw: 0 },
  { id: 'sunkenSouth', x: -102, y: -6, z: 174.5, yaw: Math.PI },
  { id: 'terraceEast', x: -74, y: 0, z: 168, yaw: -Math.PI / 2 },
  { id: 'terraceNorth', x: -96, y: 0, z: 153.5, yaw: 0 },
]

for (const bench of tokiaBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  tokiaFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.36),
    x1: bench.x + (alongX ? 1.8 : 0.36),
    z0: bench.z - (alongX ? 0.36 : 1.8),
    z1: bench.z + (alongX ? 0.36 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    tokiaSeats.push(chair(site, `tokia:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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
  }
}

// 1. Iconic wide open-air Sunken Plaza Grand Staircase descending westward from 1F East Rim (x=-86) into B1 Courtyard!
// 2. Covered TOKIA West Galleria Escalator + Stair Bank (x=-114) for effortless B1 <-> 1F flow!
export const tokiaRamps: Ramp[] = [
  makeRamp(-6, -98.5, 168, -86, 168, 3.2, 6, 'stair'),
  makeRamp(-6, -114, 162, -114, 174.5, 2.4, 6, 'mixed'),
]

export const tokiaLanes: Lane[] = [
  // 1F Perimeter Promenades linking KITTE <-> TOKIA <-> Intl Forum
  [0, -124, 153, -74, 153, 12],
  [0, -124, 181, -74, 181, 12],
  [0, -78, 152, -78, 182, 10],
  // B1 Sunken Courtyard & Art Road / Intl Forum Links
  [-6, -118, 172, -62, 172, 12],
  [-6, -104, 156, -104, 182, 10],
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

export const tokiaPlaces: Place[] = [
  place(
    'tokiaSunkenPlazaB1',
    -6,
    -102,
    168,
    'view',
    '东京大厦 TOKIA B1 露天沉降广场',
    'Tokyo Building TOKIA B1 Sunken Plaza',
    '東京ビル TOKIA B1F サンクンプラザ',
    '串联 KITTE、丸之内地下艺术走廊与东京国际论坛的标志性露天沉降广场，宽大灯光石阶直通 1F 夜空庭院。',
    'Iconic open-air B1 Sunken Plaza of Tokyo Building TOKIA with illuminated granite staircase rising directly to 1F between KITTE and International Forum.',
  ),
  place(
    'tokiaB1Dining',
    -6,
    -114,
    154,
    'mall',
    'TOKIA B1 美食街（大阪烧 きじ・印度咖喱）',
    'TOKIA B1 Gourmet Arcade (Kiji & Cafes)',
    '東京ビル TOKIA B1F レストラン街',
    '环绕 TOKIA 露天沉降广场的人气地下餐饮区，汇聚大阪烧名店「きじ」、印度咖喱与精酿餐酒馆。',
    'Lively B1 subterranean dining arcade encircling TOKIA’s sunken courtyard, famed for Okonomiyaki Kiji and Tokyo bistros.',
  ),
  place(
    'tokiaGalleria1f',
    0,
    -112,
    154,
    'mall',
    '东京大厦 TOKIA 1F 长廊（VIRON · COTTON CLUB）',
    'Tokyo Building TOKIA 1F Galleria (VIRON / Cotton Club)',
    '東京ビル TOKIA 1F ガレリア（VIRON・コットンクラブ）',
    '丸之内南侧巴黎风情红砖烘焙名店 VIRON 与传奇爵士俱乐部 COTTON CLUB 入口长廊，毗邻露天沉降广场。',
    'Marunouchi South galleria home to Parisian boulangerie VIRON and the glowing jazz marquee of COTTON CLUB overlooking the sunken terrace.',
  ),
]
