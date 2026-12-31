import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// GranTokyo South Tower (グラントウキョウサウスタワー — 1F Lobby & 2F Yaesu Panorama Gallery, strictly public paid: false):
// Exact southern architectural counterpart to Daimaru Tokyo (GranTokyo North Tower), unsealing the South End of
// Yaesu GrandRoof 2F Deck (z = +118) into a glazed 2F Skybridge and sunlit 2F East Observation Lounge overlooking
// Tokyo Midtown Yaesu and the active 2026-12 YAESU CORE construction site!
export const GRANTOKYO_SOUTH_BOUNDS = {
  f1Entry: { y: 0, x0: 214, x1: 234, z0: 76, z1: 124 },
  f1Main: { y: 0, x0: 234, x1: 276, z0: 76, z1: 126 },
  f2Bridge: { y: 6, x0: 188, x1: 234, z0: 118, z1: 130 },
  f2Main: { y: 6, x0: 234, x1: 276, z0: 76, z1: 126 },
} as const

export const granTokyoSouthAreas: Area[] = [
  { ...GRANTOKYO_SOUTH_BOUNDS.f1Entry, style: 'hall', paid: false },
  { ...GRANTOKYO_SOUTH_BOUNDS.f1Main, style: 'hall', paid: false },
  { ...GRANTOKYO_SOUTH_BOUNDS.f2Bridge, style: 'hall', paid: false },
  { ...GRANTOKYO_SOUTH_BOUNDS.f2Main, style: 'hall', paid: false },
]

export type GranTokyoPavilion = Rect & {
  readonly id: string
  readonly theme: 'lobby' | 'mobility'
}

export const granTokyoPavilions: GranTokyoPavilion[] = [
  // 1F JR Highway Bus Waiting & Cafe Pavilion
  { id: 'granTokyo1fBusCafe', theme: 'lobby', y: 0, x0: 242, z0: 94, x1: 254, z1: 108, height: 3.3 },
  // 2F Mobility & Architecture Exhibition Pavilion (BMW / Yaesu Urban Model Showcase)
  { id: 'granTokyo2fGallery', theme: 'mobility', y: 6, x0: 242, z0: 94, x1: 254, z1: 108, height: 3.3 },
]

export const granTokyoSouthObstacles: Rect[] = [...granTokyoPavilions]
export const granTokyoSouthFixtures: Rect[] = []
export const granTokyoSouthSeats: Seat[] = []

// Interactive panoramic benches on 1F Lobby, 2F Skybridge & 2F East Observation Window
export const granTokyoSouthBenches: readonly {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}[] = [
  { id: 'f1BusWait', x: 224, y: 0, z: 100, yaw: Math.PI / 2 },
  { id: 'f1LobbySouth', x: 248, y: 0, z: 118.5, yaw: Math.PI },
  { id: 'f2Skybridge', x: 214, y: 6, z: 127.8, yaw: Math.PI },
  { id: 'f2PanoramaEast', x: 269, y: 6, z: 84, yaw: Math.PI / 2 },
]

for (const bench of granTokyoSouthBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  granTokyoSouthFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.36),
    x1: bench.x + (alongX ? 1.8 : 0.36),
    z0: bench.z - (alongX ? 0.36 : 1.8),
    z1: bench.z + (alongX ? 0.36 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    granTokyoSouthSeats.push(chair(site, `grantokyo:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// Interior GranTokyo South Tower 1F <-> 2F Mixed Escalator + Stair Bank
export const granTokyoSouthRamps: Ramp[] = [
  makeRamp(0, 266, 104, 266, 92, 2.6, 6, 'mixed'),
]

export const granTokyoSouthLanes: Lane[] = [
  [0, 217, 84, 270, 84, 10],
  [0, 217, 114, 270, 114, 10],
  [6, 194, 123, 270, 123, 12],
  [6, 258, 84, 258, 120, 10],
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

export const granTokyoSouthPlaces: Place[] = [
  place(
    'granTokyoSouth1f',
    0,
    240,
    86,
    'mall',
    'GranTokyo 南塔 1F 大堂・八重洲南高速巴士候车区',
    'GranTokyo South Tower 1F Lobby & Bus Lounge',
    'グラントウキョウサウスタワー 1F ロビー',
    '紧邻八重洲南口高速巴士发车区的现代玻璃挑空大堂，提供宽敞候车咖啡座与直上 2F 观景廊的扶梯。',
    'Sleek 1F glazed lobby of GranTokyo South Tower beside the Yaesu South highway bus bays with direct escalator up to the 2F Skybridge.',
  ),
  place(
    'granTokyoSkybridge2f',
    6,
    214,
    122,
    'view',
    'GranTokyo 南塔 2F 玻璃空中连廊',
    'GranTokyo South 2F Glazed Skybridge',
    'グラントウキョウサウスタワー 2F 連絡スカイブリッジ',
    '由八重洲 GrandRoof 2F 南花园无缝延伸进入 GranTokyo 南塔的全景玻璃连廊，与北侧大丸 2F 连廊对称呼应。',
    'Panoramic 2F glazed skybridge seamlessly continuing south off Yaesu GrandRoof Deck into GranTokyo South Tower.',
  ),
  place(
    'granTokyoOverlook2f',
    6,
    258,
    84,
    'view',
    'GranTokyo 南塔 2F 东望观景廊',
    'GranTokyo South 2F Yaesu Panorama Gallery',
    'グラントウキョウサウスタワー 2F パノラマギャラリー',
    '透过 GranTokyo 南塔 2F 东侧全落地玻璃幕墙，正对俯瞰东京中城八重洲与 2026-12 在建 YAESU CORE 塔吊工地。',
    'Elevated 2F glass panorama gallery inside GranTokyo South Tower looking straight across Sotobori-dori at Tokyo Midtown Yaesu and the rising YAESU CORE 2026 site.',
  ),
]
