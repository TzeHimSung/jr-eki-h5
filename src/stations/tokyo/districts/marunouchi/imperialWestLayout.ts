import type { Area, Lane, Place, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Phase 8: Imperial Palace Outer Garden (Wadakura Moat & Fountain Park), Gyoko-dori Royal Axis West,
// Marunouchi Terrace Pergola & Marunouchi Nijubashi Square (strictly public paid: false, y = 0)!
// Extends Tokyo Station's walkable Marunouchi realm seamlessly west of Nakadori (x = -214) all the way
// to x = -364 at the illuminated Edo Castle stone walls of Wadakura Moat!
export const IMPERIAL_WEST_BOUNDS = {
  gyokoWest: { y: 0, x0: -318, x1: -214, z0: -19, z1: 19 },
  wadakuraPark: { y: 0, x0: -364, x1: -318, z0: -84, z1: 84 },
  marunouchiTerrace: { y: 0, x0: -246, x1: -214, z0: -84, z1: -44 },
  nijubashiSquare: { y: 0, x0: -246, x1: -214, z0: 44, z1: 84 },
} as const

export const imperialWestAreas: Area[] = [
  { ...IMPERIAL_WEST_BOUNDS.gyokoWest, style: 'square', paid: false },
  { ...IMPERIAL_WEST_BOUNDS.wadakuraPark, style: 'square', paid: false },
  { ...IMPERIAL_WEST_BOUNDS.marunouchiTerrace, style: 'square', paid: false },
  { ...IMPERIAL_WEST_BOUNDS.nijubashiSquare, style: 'hall', paid: false },
]

export const WADAKURA_FOUNTAIN_POOL = {
  y: 0,
  x0: -350,
  x1: -328,
  z0: -52,
  z1: -26,
  height: 0.65,
} as const

export const WADAKURA_PINE_GARDEN = {
  y: 0,
  x0: -350,
  x1: -328,
  z0: 26,
  z1: 52,
  height: 0.56,
} as const

export const TERRACE_PLANTER = {
  y: 0,
  x0: -229,
  x1: -222,
  z0: -68,
  z1: -56,
  height: 0.56,
} as const

export type ImperialPavilion = Rect & {
  readonly id: string
  readonly theme: 'terrace-cafe' | 'nijubashi-boutique'
}

export const imperialPavilions: ImperialPavilion[] = [
  { id: 'terraceCafe', theme: 'terrace-cafe', y: 0, x0: -245, z0: -82, x1: -234, z1: -64, height: 3.8 },
  { id: 'nijubashiBoutique', theme: 'nijubashi-boutique', y: 0, x0: -245, z0: 54, x1: -232, z1: 76, height: 3.8 },
]

export const imperialWestObstacles: Rect[] = [...imperialPavilions]
export const imperialWestFixtures: Rect[] = [
  { ...WADAKURA_FOUNTAIN_POOL },
  { ...WADAKURA_PINE_GARDEN },
  { ...TERRACE_PLANTER },
]
export const imperialWestSeats: Seat[] = []

export const imperialWestBenches: readonly {
  readonly id: string
  readonly prefix: 'imperial' | 'terrace' | 'nijubashi'
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}[] = [
  // Wadakura Fountain Park benches overlooking the illuminated fountain, Edo Castle moat & Tokyo Station axis!
  { id: 'wadakuraFountain', prefix: 'imperial', x: -339, y: 0, z: -22.5, yaw: Math.PI },
  { id: 'wadakuraMoatNorth', prefix: 'imperial', x: -360.5, y: 0, z: -12, yaw: -Math.PI / 2 },
  { id: 'wadakuraMoatSouth', prefix: 'imperial', x: -360.5, y: 0, z: 12, yaw: -Math.PI / 2 },
  { id: 'wadakuraPineSouth', prefix: 'imperial', x: -339, y: 0, z: 22.5, yaw: 0 },
  // Marunouchi Terrace walnut pergola bench
  { id: 'pergolaSouth', prefix: 'terrace', x: -225.5, y: 0, z: -52.5, yaw: Math.PI },
  // Nijubashi Square European terrace bench
  { id: 'arcadeEast', prefix: 'nijubashi', x: -225.5, y: 0, z: 65, yaw: -Math.PI / 2 },
]

for (const bench of imperialWestBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  imperialWestFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.36),
    x1: bench.x + (alongX ? 1.8 : 0.36),
    z0: bench.z - (alongX ? 0.36 : 1.8),
    z1: bench.z + (alongX ? 0.36 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    imperialWestSeats.push(chair(site, `${bench.prefix}:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
  }
}

export const imperialWestLanes: Lane[] = [
  // Gyoko-dori West ceremonial pedestrian boulevard (Nakadori <-> Wadakura Fountain Park)
  [0, -356, -8, -216, -8, 16],
  [0, -356, 8, -216, 8, 16],
  // Wadakura Moat waterfront promenade
  [0, -356, -76, -356, 76, 14],
  [0, -323, -76, -323, 76, 10],
  // Marunouchi Terrace & Nijubashi Square loops
  [0, -226, -80, -226, -70, 8],
  [0, -222, 48, -222, 80, 8],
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

export const imperialWestPlaces: Place[] = [
  place(
    'gyokoDoriImperialAxis',
    0,
    -276,
    0,
    'view',
    '行幸通西段（皇居御道）',
    'Gyoko-dori Royal Axis West',
    '行幸通り（皇居前）',
    '笔直连接东京站中央皇室玄关与皇居和田仓门的 73 米宽银杏林荫御道，夜幕下向东可远眺 335 米红砖站舍与摩天楼群对称轴线。',
    'Grand 73 m ginkgo-lined ceremonial avenue linking Tokyo Station’s Imperial Portico directly west across Hibiya-dori to Wadakura Gate.',
  ),
  place(
    'wadakuraFountainPark',
    0,
    -339,
    -14,
    'view',
    '皇居外苑・和田仓喷水公园',
    'Wadakura Fountain Park (Imperial Palace)',
    '皇居外苑 和田倉噴水公園',
    '为纪念皇室大婚而建的皇居外苑水景名园，夜间点亮 8.5 米高雕塑喷泉与水幕落瀑，毗邻黑松庭园与和田仓桥。',
    'Imperial Palace Outer Garden’s illuminated fountain park featuring rising evening water plumes, cascading stone weir, and sculpted black pines.',
  ),
  place(
    'wadakuraMoatOverlook',
    0,
    -356,
    0,
    'view',
    '和田仓濠・江户城石垣观景台',
    'Wadakura Moat & Edo Castle Stone Wall',
    '和田倉濠・江戸城石垣',
    '伫立和田仓濠水岸与木造拟宝珠和田仓桥畔，西望江户城古老石垣、白墙巽橹与黑松倒影，回首东望行幸通尽头的东京站红砖站舍。',
    'Waterfront promenade beside historic wooden Wadakura Bridge overlooking Edo Castle’s illuminated stone moat walls, black pines, and back east down Gyoko-dori.',
  ),
  place(
    'marunouchiTerrace1f',
    0,
    -226,
    -74,
    'mall',
    '丸之内露台（Marunouchi Terrace）',
    'Marunouchi Terrace Outdoor Pergola',
    '丸の内テラス',
    '坐落于丸之内仲通西侧的开放式建筑钢构露台，标志性陶土橙三角遮阳帆与胡桃木花池长椅营造惬意的夜色咖啡街角。',
    'Open-air architectural steel pergola along west Marunouchi Nakadori crowned with terracotta shade sails, walnut planters, and evening cafés.',
  ),
  place(
    'nijubashiSquare1f',
    0,
    -224,
    56,
    'mall',
    '丸之内二重桥广场（Nijubashi Square）',
    'Marunouchi Nijubashi Square',
    '二重橋スクエア',
    '与丸大厦隔仲通相望的欧式石灰岩双层柱廊精品商街，汇聚巴黎风情街角咖啡座与高端时装名店。',
    'Classic European-limestone double-height luxury arcade across Nakadori from Marunouchi Building with Parisian cafés and boutiques.',
  ),
]
