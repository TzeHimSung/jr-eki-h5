import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Marunouchi West Core Complexes (strictly public paid: false):
// - Gyoko-dori West Ceremonial Extension (x: [-194, -114], z: [-22, 22])
// - Shin-Marunouchi Building (新丸ビル, B1 / 1F / 7F Marunouchi House Terrace y = 26 m)
// - Tokyo Metro Otemachi Station (5-Line Hub: M18/T09/C11/Z08/I09) Direct B1 Passage
// - Marunouchi Building (丸ビル, B1 Maruchika / 1F Maru Cube Atrium / 5F Panoramic Terrace y = 22 m)
export const SHIN_MARU_BOUNDS = { x0: -194, x1: -142, z0: -88, z1: -36 } as const
export const MARU_BLDG_BOUNDS = { x0: -194, x1: -142, z0: 36, z1: 88 } as const

export const maruShinMaruAreas: Area[] = [
  // 1F Gyoko-dori West Ceremonial Promenade & Daimyo-Koji Entrance Plazas
  { y: 0, x0: -194, z0: -22, x1: -114, z1: 22, style: 'square', paid: false },
  { y: 0, x0: -142, z0: -78, x1: -114, z1: -22, style: 'square', paid: false },
  { y: 0, x0: -142, z0: 22, x1: -114, z1: 78, style: 'square', paid: false },

  // Shin-Marunouchi Building (B1 Gourmet + B1 Link from Gyoko North + Otemachi B1 Passage, 1F Atrium, 7F Terrace y=26!)
  { y: -6, x0: -142, z0: -80, x1: -108, z1: -56, style: 'underground', paid: false },
  { y: -6, ...SHIN_MARU_BOUNDS, style: 'underground', paid: false },
  { y: -6, x0: -178, z0: -130, x1: -158, z1: -88, style: 'underground', paid: false },
  { y: 0, ...SHIN_MARU_BOUNDS, style: 'hall', paid: false },
  { y: 26, ...SHIN_MARU_BOUNDS, style: 'deck', paid: false },

  // Marunouchi Building (B1 Maruchika + B1 Link from Gyoko South, 1F Maru Cube Atrium, 5F Terrace y=22!)
  { y: -6, x0: -142, z0: 56, x1: -108, z1: 80, style: 'underground', paid: false },
  { y: -6, ...MARU_BLDG_BOUNDS, style: 'underground', paid: false },
  { y: 0, ...MARU_BLDG_BOUNDS, style: 'hall', paid: false },
  { y: 22, ...MARU_BLDG_BOUNDS, style: 'deck', paid: false },
]

export const maruShinMaruObstacles: Rect[] = [
  // Shin-Marunouchi B1 Gourmet Island & 1F Actus Lifestyle Boutique Pavilion
  { y: -6, x0: -178, z0: -52, x1: -160, z1: -42, height: 3.7 },
  { y: 0, x0: -178, z0: -84, x1: -160, z1: -74, height: 3.7 },
  // Shin-Marunouchi 7F Marunouchi House Bar & Sculptural Gallery Alcove (matching 7f_shinmaru_official_03.webp!)
  { y: 26, x0: -178, z0: -82, x1: -162, z1: -72, height: 3.7 },
  { y: 26, x0: -178, z0: -52, x1: -162, z1: -42, height: 3.7 },
  // Marunouchi Building B1 Maruchika Island & 5F Terrace Dining Pavilions
  { y: -6, x0: -178, z0: 42, x1: -160, z1: 52, height: 3.7 },
  { y: 22, x0: -178, z0: 42, x1: -162, z1: 52, height: 3.7 },
  { y: 22, x0: -178, z0: 72, x1: -162, z1: 82, height: 3.7 },
]

export const maruShinMaruFixtures: Rect[] = []
export const maruShinMaruSeats: Seat[] = []

// 1F Maru Cube Central Winter Illumination Tree Pedestal
export const MARU_CUBE_PEDESTAL = { y: 0, x0: -171, x1: -165, z0: 59, z1: 65, height: 1.05 } as const
maruShinMaruFixtures.push({ ...MARU_CUBE_PEDESTAL })

// 7F Shin-Maru & 5F Maru Bldg Rooftop Terrace Planter Beds
export const SHIN_MARU_TERRACE_PLANTERS: readonly Rect[] = [
  { y: 26, x0: -157, x1: -153, z0: -82, z1: -70, height: 0.54 },
  { y: 26, x0: -157, x1: -153, z0: -54, z1: -42, height: 0.54 },
  { y: 22, x0: -157, x1: -153, z0: 42, z1: 54, height: 0.54 },
  { y: 22, x0: -157, x1: -153, z0: 70, z1: 82, height: 0.54 },
]
for (const pl of SHIN_MARU_TERRACE_PLANTERS) maruShinMaruFixtures.push({ ...pl })

// Interactive viewing benches on 7F Shin-Maru Terrace, 5F Marubiru Terrace, & 1F Gyoko-dori West!
export const maruShinMaruBenches: readonly {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  // 7F Shin-Marunouchi Terrace East overlook benches (facing +X East directly at 335 m Tokyo Station!)
  { id: 'shinMaru7fNorth', y: 26, x: -151.6, z: -76, yaw: Math.PI / 2 },
  { id: 'shinMaru7fSouth', y: 26, x: -151.6, z: -48, yaw: Math.PI / 2 },
  // 5F Marunouchi Building Terrace East overlook benches (facing +X East toward South Dome!)
  { id: 'maruBldg5fNorth', y: 22, x: -151.6, z: 48, yaw: Math.PI / 2 },
  { id: 'maruBldg5fSouth', y: 22, x: -151.6, z: 76, yaw: Math.PI / 2 },
  // 1F Gyoko-dori West flanking ceremonial plaza benches
  { id: 'gyokoWestNorth', y: 0, x: -158, z: -18, yaw: 0 },
  { id: 'gyokoWestSouth', y: 0, x: -158, z: 18, yaw: Math.PI },
]

for (const bench of maruShinMaruBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  maruShinMaruFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    maruShinMaruSeats.push(chair(site, `marushinmaru:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// 2 Public Escalators linking B1 <-> 1F inside Shin-Marunouchi Building & Marunouchi Building
export const maruShinMaruRamps: Ramp[] = [
  makeRamp(-6, -152, -76, -152, -63.5, 2.4, 6, 'mixed'),
  makeRamp(-6, -152, 76, -152, 63.5, 2.4, 6, 'mixed'),
]

export const maruShinMaruLanes: Lane[] = [
  // 1F Gyoko-dori West & Daimyo-Koji Plazas
  [0, -190, 0, -118, 0, 14],
  [0, -128, -72, -128, 72, 12],
  // Shin-Marunouchi B1, 1F, 7F Terrace & Otemachi B1 Passage
  [-6, -186, -62, -116, -62, 10],
  [-6, -168, -124, -168, -88, 10],
  [0, -188, -58, -144, -58, 10],
  [26, -147, -82, -147, -42, 8],
  // Marunouchi Building B1, 1F Maru Cube & 5F Terrace
  [-6, -186, 62, -116, 62, 10],
  [0, -188, 48, -144, 48, 10],
  [22, -147, 42, -147, 82, 8],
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

export const maruShinMaruPlaces: Place[] = [
  place(
    'gyokoDoriWest',
    0,
    -158,
    0,
    'view',
    '行幸通西段（皇居正轴）',
    'Gyoko-dori West Ceremonial Axis',
    '行幸通り（丸ビル・新丸ビル間）',
    '位于丸大厦与新丸大厦之间的东京站—皇居礼仪中轴大道，贯通大名小路直达丸之内仲通。',
    'Ceremonial avenue linking Tokyo Station and the Imperial Palace between Marunouchi and Shin-Marunouchi Buildings.',
  ),
  place(
    'shinMaruB1',
    -6,
    -168,
    -62,
    'mall',
    '新丸大厦 B1 美食长廊',
    'Shin-Marunouchi Bldg B1 Arcade',
    '新丸の内ビルディング B1F',
    '由行幸地下画廊直入的新丸大厦地下商业层，北连大手町站 5 线地下枢纽与丸之内 OAZO。',
    'Shin-Marunouchi Building B1 dining arcade connecting Gyoko Gallery directly north to Otemachi Hub and OAZO.',
  ),
  place(
    'shinMaruAtrium1f',
    0,
    -168,
    -58,
    'mall',
    '新丸之内大厦 1F 中庭大厅',
    'Shin-Marunouchi Bldg 1F Atrium',
    '新丸の内ビルディング 1F アトリウム',
    'Michael Hopkins 设计的经典现代主义暖陶色商业空间，东西贯通行幸广场与丸之内仲通。',
    'Michael Hopkins-designed architectural hall with warm terracotta galleries linking Tokyo Station and Marunouchi Nakadori.',
  ),
  place(
    'shinMaruTerrace7f',
    26,
    -148,
    -62,
    'view',
    '新丸大厦 7F 丸之内露台（东京站全景）',
    'Shin-Maru 7F Marunouchi House Terrace',
    '新丸ビル 7F 丸の内ハウス テラス',
    '东京站最负盛名的 7F 免费全景屋顶露台（26 m 高程），坐拥 335 m 丸之内红砖站舍与行幸通正面全景。',
    'Iconic free 7F Marunouchi House panoramic terrace (26 m) framing the full 335 m red-brick Tokyo Station facade.',
  ),
  place(
    'otemachiMetroHubB1',
    -6,
    -168,
    -110,
    'rail',
    '大手町站 5 线地下枢纽口',
    'Otemachi Metro 5-Line Hub Gateway',
    '大手町駅（5路線乗換口）',
    '衔接丸之内线（M18）、东西线（T09）、千代田线（C11）、半藏门线（Z08）与都营三田线（I09）的日本最大地铁地下枢纽入口。',
    'Underground gateway to Japan’s largest 5-line subway interchange (Marunouchi M18, Tozai T09, Chiyoda C11, Hanzomon Z08, Mita I09).',
  ),
  place(
    'maruBldgB1',
    -6,
    -168,
    62,
    'mall',
    '丸大厦 B1 Maruchika・二重桥前口',
    'Marunouchi Bldg B1 Maruchika & C10 Gate',
    '丸の内ビルディング B1F マルチカ',
    '由行幸地下画廊直通的丸大厦地下美食街（マルチカ），西侧衔接东京 Metro 千代田线二重桥前站（C10）。',
    'Marunouchi Building B1 Maruchika food hall linking Gyoko Gallery directly to Tokyo Metro Nijubashimae Station (C10).',
  ),
  place(
    'maruCube1f',
    0,
    -168,
    48,
    'mall',
    '丸大厦 1F Maru Cube 挑空中庭',
    'Marunouchi Bldg 1F Maru Cube Atrium',
    '丸ビル 1F マルキューブ',
    '丸大厦标志性 5 层挑空方盒中庭（Maru Cube），冬季陈设香槟金灯光圣诞树艺术装置，东西直通丸之内仲通。',
    'Iconic 5-story Maru Cube atrium featuring a champagne-gold winter centerpiece linking Station Plaza and Marunouchi Nakadori.',
  ),
  place(
    'maruBldgTerrace5f',
    22,
    -148,
    62,
    'view',
    '丸大厦 5F 观景露台（南穹顶眺望）',
    'Marunouchi Bldg 5F Observatory Terrace',
    '丸ビル 5F 展望テラス',
    '丸大厦 5F 免费户外观景露台，与北侧新丸大厦 7F 及南侧 KITTE 6F 共同构成东京站三大经典高空机位。',
    'Marunouchi Building’s free 5F outdoor terrace overlooking Tokyo Station’s South Dome and ceremonial forecourt.',
  ),
]
