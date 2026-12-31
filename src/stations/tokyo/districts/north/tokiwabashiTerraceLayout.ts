import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Phase 10: Walkable Tokiwabashi Tower "TOKYO TORCH Terrace" (1F Dining Lobby + 2F y = 6 Terrace & Koi Pond Overlook)
// Seamlessly connects flush to TOKYO TORCH Park East (x = 246, z: [-328, -280]), placing the 2F open-air
// timber overlook deck right above the illuminated Koi Pond with an unobstructed upward vista of rising 277 m Torch Tower!
export const TOKIWABASHI_TERRACE_BOUNDS = {
  f1Lobby: { y: 0, x0: 246, x1: 290, z0: -328, z1: -280 },
  f2Terrace: { y: 6, x0: 246, x1: 290, z0: -328, z1: -280 },
  f2IndoorX0: 262,
} as const

export const tokiwabashiTerraceAreas: Area[] = [
  // 1F Tokiwabashi Tower TOKYO TORCH Terrace Lobby & Bistro Arcade
  { ...TOKIWABASHI_TERRACE_BOUNDS.f1Lobby, style: 'hall', paid: false },
  // 2F Open-Air West Overlook Deck (x:[246,262]) + Indoor Dining Gallery (x:[262,290])
  { y: 6, x0: 246, z0: -328, x1: 262, z1: -280, style: 'deck', paid: false },
  { y: 6, x0: 262, z0: -328, x1: 290, z1: -280, style: 'hall', paid: false },
]

export const tokiwabashiTerraceObstacles: Rect[] = [
  // 1F & 2F Tokiwabashi Tower Dining Pavilions along the east structural core
  { y: 0, x0: 274, z0: -324, x1: 288, z1: -310, height: 3.7 },
  { y: 6, x0: 274, z0: -324, x1: 288, z1: -310, height: 3.7 },
]

export const TOKIWABASHI_PLANTERS: readonly Rect[] = [
  { y: 6, x0: 256, x1: 260, z0: -324, z1: -314, height: 0.54 },
  { y: 6, x0: 256, x1: 260, z0: -294, z1: -284, height: 0.54 },
]

export const tokiwabashiTerraceFixtures: Rect[] = TOKIWABASHI_PLANTERS.map((p) => ({ ...p }))
export const tokiwabashiTerraceSeats: Seat[] = []

// 12 interactive seats: 2F Koi Pond & Torch Tower Overlook Balcony benches + 1F Atrium Café benches!
export const tokiwabashiBenches: readonly {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  // 2F Open-Air Balcony facing West (-X) across the Koi Pond & NW toward 277 m Torch Tower!
  { id: 'terrace2fNorth', y: 6, x: 254.6, z: -319, yaw: -Math.PI / 2 },
  { id: 'terrace2fSouth', y: 6, x: 254.6, z: -289, yaw: -Math.PI / 2 },
  // 2F North Overlook Bench facing straight North (-Z) up at the 277 m Torch Tower & 4 cranes!
  { id: 'terrace2fTorch', y: 6, x: 252, z: -325.2, yaw: Math.PI },
  // 1F TOKYO TORCH Terrace Dining Atrium Lounge Bench
  { id: 'lobby1fLounge', y: 0, x: 264, z: -304, yaw: -Math.PI / 2 },
]

for (const bench of tokiwabashiBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  tokiwabashiTerraceFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    tokiwabashiTerraceSeats.push(chair(site, `tokiwabashi:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// Public 1F -> 2F Mixed Escalator + Stair ascending inside Tokiwabashi Tower to TOKYO TORCH Terrace 2F!
export const tokiwabashiTerraceRamps: Ramp[] = [makeRamp(0, 278, -288, 278, -300.5, 2.4, 6, 'mixed')]

export const tokiwabashiTerraceLanes: Lane[] = [
  [0, 254, -322, 254, -286, 10],
  [0, 250, -304, 272, -304, 8],
  [6, 250, -322, 250, -286, 10],
  [6, 266, -322, 266, -286, 8],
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

export const tokiwabashiTerracePlaces: Place[] = [
  place(
    'tokiwabashiTower1f',
    0,
    258,
    -304,
    'mall',
    '常盘桥大厦 1F（TOKYO TORCH Terrace）',
    'Tokiwabashi Tower 1F (TOKYO TORCH Terrace)',
    '常盤橋タワー 1F（TOKYO TORCH Terrace）',
    '212 米常盘桥大厦低层古铜色玻璃商业裙楼 1F 餐饮通廊，无缝连通 TOKYO TORCH 锦鲤水池广场，可乘扶梯直上 2F 露台。',
    'Warm bronze-framed ground-floor dining atrium inside 212 m Tokiwabashi Tower opening directly onto TOKYO TORCH Park’s koi pond.',
  ),
  place(
    'tokyoTorchTerrace2f',
    6,
    250,
    -304,
    'view',
    'TOKYO TORCH Terrace 2F 锦鲤池观景露台',
    'TOKYO TORCH Terrace 2F Koi Pond Overlook',
    'TOKYO TORCH Terrace 2F テラス展望デッキ',
    '常盘桥大厦 2F 开放式木质观景餐饮露台，俯瞰下方夜光锦鲤水池与草坪，正北无遮挡仰望约 277 米在建 Torch Tower 及 4 台红白塔吊。',
    'Open-air 2nd-floor timber dining terrace overlooking the illuminated koi pond below with unobstructed views north up to the rising 277 m Torch Tower.',
  ),
]
