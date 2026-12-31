import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// KITTE Marunouchi (JP Tower / Preserved 1931 Tokyo Central Post Office + Kengo Kuma Atrium + 6F KITTE Garden Observatory)
// Strictly public (paid: false), linking directly to B1 kitteLink (x=-76, z:[84,128]) & 1F Marunouchi South Plaza (x=-68).
export const KITTE_BOUNDS = {
  x0: -130,
  x1: -76,
  z0: 84,
  z1: 148,
  voidX0: -118,
  voidX1: -92,
  voidZ0: 96,
  voidZ1: 134,
} as const

export const kitteAreas: Area[] = [
  // B1 (y = -6): KITTE GRANCHE B1 Food Hall continuing seamlessly west from kitteLink (x = -76)
  { y: -6, x0: -130, z0: 84, x1: -76, z1: 128, style: 'underground', paid: false },
  // 1F (y = 0): Marunouchi South Crosswalk Apron linking x = -68 Forecourt into KITTE 1F East Entrance
  { y: 0, x0: -76, z0: 88, x1: -68, z1: 144, style: 'square', paid: false },
  // 1F (y = 0): KITTE Iconic 6-Story Sunlit Atrium Hall
  { y: 0, x0: -130, z0: 84, x1: -76, z1: 148, style: 'hall', paid: false },
  // 2F (y = 6): Hollow Perimeter Gallery Ring overlooking the 1F Atrium Void (x:[-118,-92], z:[96,134])
  { y: 6, x0: -92, z0: 84, x1: -76, z1: 148, style: 'hall', paid: false },
  { y: 6, x0: -130, z0: 84, x1: -118, z1: 148, style: 'hall', paid: false },
  { y: 6, x0: -118, z0: 84, x1: -92, z1: 96, style: 'hall', paid: false },
  { y: 6, x0: -118, z0: 134, x1: -92, z1: 148, style: 'hall', paid: false },
  // 6F (y = 22): KITTE Garden Open-Air Rooftop Observatory overlooking Marunouchi Red Brick Station & Tracks!
  { y: 22, x0: -130, z0: 84, x1: -76, z1: 148, style: 'deck', paid: false },
]

export const kitteObstacles: Rect[] = [
  // B1 KITTE GRANCHE deli & patisserie shop islands (leaving wide central hall around lift & escalator)
  { y: -6, x0: -112, z0: 88, x1: -96, z1: 98, height: 3.7 },
  { y: -6, x0: -112, z0: 114, x1: -96, z1: 124, height: 3.7 },
  // 1F KITTE Atrium preserved Post Office heritage boutique islands on South/North wings
  { y: 0, x0: -114, z0: 138, x1: -96, z1: 146, height: 3.8 },
  // 2F Intermediatheque Museum & Former Postmaster Heritage Display Pavilion (West-North corner)
  { y: 6, x0: -112, z0: 138, x1: -96, z1: 146, height: 3.8 },
]

export const kitteFixtures: Rect[] = []
export const kitteSeats: Seat[] = []

// 6F KITTE Garden Central Rooftop Lawn & Ornamental Planter Bed (x:[-118,-94], z:[106,134])
// Leaves generous 18 m East overlook terrace & 22 m North panoramic terrace facing Tokyo Station!
export const KITTE_ROOF_LAWN = { y: 22, x0: -118, x1: -94, z0: 106, z1: 134, height: 0.56 } as const
kitteFixtures.push({ ...KITTE_ROOF_LAWN })

// 1F Atrium Central Information & Exhibition Sculpture Pedestal
export const KITTE_ATRIUM_ISLAND = { y: 0, x0: -108, x1: -102, z0: 112, z1: 118, height: 1.05 } as const
kitteFixtures.push({ ...KITTE_ATRIUM_ISLAND })

// Interactive cedar viewing benches on 6F KITTE Garden + 1F Atrium rest benches
export const kitteBenches: readonly {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  // 6F KITTE Garden East overlook benches (facing +X East directly toward Marunouchi South Dome & Shinkansen!)
  { id: 'gardenEast1', y: 22, x: -93.1, z: 113, yaw: Math.PI / 2 },
  { id: 'gardenEast2', y: 22, x: -93.1, z: 127, yaw: Math.PI / 2 },
  // 6F KITTE Garden North overlook benches (facing -Z North toward Marunouchi Central Plaza & Brick Facade!)
  { id: 'gardenNorth1', y: 22, x: -112, z: 105.1, yaw: Math.PI },
  { id: 'gardenNorth2', y: 22, x: -100, z: 105.1, yaw: Math.PI },
  // 1F KITTE Atrium cedar lounge benches flanking the atrium floor
  { id: 'atrium1fNorth', y: 0, x: -105, z: 96, yaw: 0 },
  { id: 'atrium1fSouth', y: 0, x: -105, z: 131, yaw: Math.PI },
]

for (const bench of kitteBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  kitteFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    kitteSeats.push(chair(site, `kitte:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// Public escalators/stairs inside KITTE East Gallery (x = -84, strictly clear of 2F Atrium Void x <= -92!)
export const kitteRamps: Ramp[] = [
  // B1 (-6) <-> 1F (0): KITTE GRANCHE <-> 1F Atrium
  makeRamp(-6, -84, 100, -84, 112.5, 2.4, 6, 'mixed'),
  // 1F (0) <-> 2F (6): 1F Atrium <-> 2F Gallery & Intermediatheque
  makeRamp(0, -84, 128, -84, 140.5, 2.4, 6, 'mixed'),
]

export const kitteLanes: Lane[] = [
  [-6, -118, 106, -78, 106, 12],
  [0, -116, 104, -72, 104, 14],
  [0, -116, 124, -72, 124, 12],
  [6, -84, 90, -84, 122, 10],
  [6, -124, 92, -124, 142, 10],
  [22, -84, 92, -84, 142, 14],
  [22, -122, 94, -84, 94, 12],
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

export const kittePlaces: Place[] = [
  place(
    'kitteGrancheB1',
    -6,
    -104,
    106,
    'mall',
    'KITTE GRANCHÉ（B1 美食街）',
    'KITTE GRANCHE (B1 Food Hall)',
    'キッテ グランシェ（B1F）',
    '直连丸之内地下通道的 KITTE 丸之内 B1 美食甜点区，汇集日本全国各地人气伴手礼与便当。',
    'Subterranean B1 food hall inside KITTE Marunouchi featuring regional Japanese delis and confectioners.',
  ),
  place(
    'kitteAtrium1f',
    0,
    -105,
    104,
    'view',
    'KITTE 丸之内 1F 中庭大厅',
    'KITTE Marunouchi 1F Atrium',
    'KITTE丸の内 1F アトリウム',
    '保留 1931 年旧东京中央邮局白色瓷砖柱廊、结合隈研吾木格与玻璃天窗打造的标志性五层挑空中庭。',
    'Iconic multi-story sunlit atrium pairing the preserved 1931 Tokyo Central Post Office colonnade with Kengo Kuma’s timber and glass gallery.',
  ),
  place(
    'kitteGallery2f',
    6,
    -105,
    90,
    'mall',
    'KITTE 2F 环廊・Intermediatheque 博物馆',
    'KITTE 2F Gallery & Intermediatheque',
    'KITTE 2F ギャラリー・インターメディアテク',
    '俯瞰 1F 挑空中庭的 2F 磨砂玻璃木质环廊，毗邻东京大学综合研究博物馆 Intermediatheque 与旧局长室展陈。',
    'Frosted-glass and warm cedar 2F atrium balcony beside the University of Tokyo Intermediatheque museum and heritage exhibits.',
  ),
  place(
    'kitteGarden6f',
    22,
    -84,
    94,
    'view',
    'KITTE Garden 6F 屋顶观景台',
    'KITTE Garden 6F Rooftop Observatory',
    'KITTEガーデン（6F 屋上庭園）',
    '东京站丸之内南侧最负盛名的免费屋顶木栈庭园，高程 22 米平视丸之内南穹顶、全景俯瞰 335 米红砖站舍与 20 条在来线/新干线站台。',
    'Tokyo Station’s premier free 6F wooden boardwalk roof garden (22 m elevation) overlooking the Marunouchi South Dome, 335 m red-brick facade, and all 20 elevated JR & Shinkansen tracks.',
  ),
]
