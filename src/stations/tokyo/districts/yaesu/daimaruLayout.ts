import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Daimaru Tokyo Department Store (大丸東京店 inside GranTokyo North Tower Podium, B1 / 1F / 2F):
// - B1 (y = -6): Unseals First Avenue North (x = 214, z:[-112,-80]) AND Yaechika 1st Ave (z = -80, x:[222,238])
//   into the gleaming Hoppe Town bento & patisserie food hall (x:[214,260], z:[-112,-80]).
// - 1F (y = 0): Walkable Daimaru 1F Sweets & Confectionery Gallery (x:[214,276], z:[-124,-76]),
//   opening seamlessly West to 1F Yaesu North Promenade (x = 214) & North to Nihombashi Connector (z = -108).
// - 2F (y = 6): Unseals GrandRoof 2F North Portal (z = -118) via a sunlit 2F Skybridge (x:[188,234], z:[-130,-118])
//   directly into Daimaru 2F Luxury Cosmetics & Boutique Gallery (x:[234,276], z:[-126,-76]).
export const DAIMARU_BOUNDS = {
  b1: { y: -6, x0: 214, x1: 260, z0: -112, z1: -80 },
  f1Entry: { y: 0, x0: 214, x1: 234, z0: -108, z1: -76 },
  f1Main: { y: 0, x0: 234, x1: 276, z0: -124, z1: -76 },
  f2Bridge: { y: 6, x0: 188, x1: 234, z0: -130, z1: -118 },
  f2Main: { y: 6, x0: 234, x1: 276, z0: -126, z1: -76 },
} as const

export const daimaruAreas: Area[] = [
  // B1 Hoppe Town Food Hall (unseals First Avenue North x=214 & Yaechika Ave 1 z=-80)
  { ...DAIMARU_BOUNDS.b1, style: 'underground', paid: false },
  // 1F Daimaru Sweets & Confectionery Gallery (seamlessly connects Yaesu Promenade x=214 & Nihombashi Link x=234/z=-108)
  { ...DAIMARU_BOUNDS.f1Entry, style: 'hall', paid: false },
  { ...DAIMARU_BOUNDS.f1Main, style: 'hall', paid: false },
  // 2F GrandRoof North -> Daimaru 2F Glazed Skybridge & Luxury Cosmetics Gallery
  { ...DAIMARU_BOUNDS.f2Bridge, style: 'hall', paid: false },
  { ...DAIMARU_BOUNDS.f2Main, style: 'hall', paid: false },
]

export type DaimaruShowcase = Rect & {
  readonly id: string
  readonly theme: 'bento' | 'patisserie' | 'sweets' | 'cosmetics'
}

export const daimaruShowcases: DaimaruShowcase[] = [
  // B1 Hoppe Town: low illuminated bento & wagashi depachika showcase islands (wide >= 6 m aisles!)
  { id: 'hoppeBento', theme: 'bento', y: -6, x0: 219, z0: -102, x1: 229, z1: -90, height: 1.48 },
  { id: 'hoppePatisserie', theme: 'patisserie', y: -6, x0: 247, z0: -96, x1: 255, z1: -86, height: 1.48 },
  // 1F Daimaru Confectionery & Gift Boutiques (keeping B1->1F ramp x=238 & 1F->2F ramp x=266 wide clear!)
  { id: 'sweetsWest', theme: 'sweets', y: 0, x0: 220, z0: -100, x1: 228, z1: -86, height: 3.1 },
  { id: 'sweetsEast', theme: 'sweets', y: 0, x0: 248, z0: -94, x1: 256, z1: -82, height: 3.1 },
  // 2F Daimaru Luxury Cosmetics & International Boutique Islands
  { id: 'cosmeticsWest', theme: 'cosmetics', y: 6, x0: 240, z0: -104, x1: 248, z1: -88, height: 3.3 },
]

export const daimaruObstacles: Rect[] = [...daimaruShowcases]
export const daimaruFixtures: Rect[] = []
export const daimaruSeats: Seat[] = []

// Interactive luxury department store benches on B1, 1F, and 2F
export const daimaruBenches: readonly {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}[] = [
  { id: 'b1Lounge', x: 230, y: -6, z: -108.5, yaw: 0 },
  { id: 'f1Atrium', x: 244, y: 0, z: -119.5, yaw: 0 },
  { id: 'f2Skybridge', x: 214, y: 6, z: -127.8, yaw: 0 },
  { id: 'f2Cosmetics', x: 252, y: 6, z: -80.5, yaw: Math.PI },
]

for (const bench of daimaruBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  daimaruFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.36),
    x1: bench.x + (alongX ? 1.8 : 0.36),
    z0: bench.z - (alongX ? 0.36 : 1.8),
    z1: bench.z + (alongX ? 0.36 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    daimaruSeats.push(chair(site, `daimaru:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// 2 Interior Daimaru Tokyo Escalator + Stair Banks (B1 <-> 1F and 1F <-> 2F)
// Strictly inside Daimaru bounds, >= 6 m clear of all showcases and daimaruLift (256, -107.5)!
export const daimaruRamps: Ramp[] = [
  makeRamp(-6, 238, -102, 238, -90, 2.6, 6, 'mixed'),
  makeRamp(0, 266, -104, 266, -92, 2.6, 6, 'mixed'),
]

export const daimaruLanes: Lane[] = [
  // B1 Hoppe Town shopping promenades
  [-6, 217, -106, 256, -106, 12],
  [-6, 217, -84, 256, -84, 12],
  [-6, 232, -108, 232, -82, 10],
  // 1F Daimaru Sweets Gallery
  [0, 217, -104, 272, -104, 12],
  [0, 217, -80, 272, -80, 12],
  [0, 240, -118, 240, -80, 10],
  // 2F Skybridge & Luxury Cosmetics Gallery
  [6, 194, -123, 270, -123, 14],
  [6, 254, -120, 254, -84, 10],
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

export const daimaruPlaces: Place[] = [
  place(
    'daimaruHoppeHall',
    -6,
    243,
    -106,
    'mall',
    '大丸东京 B1 ほっぺタウン（便当长廊）',
    'Daimaru B1 Hoppe Town Bento Gallery',
    '大丸東京店 B1F ほっぺタウン 弁当ストリート',
    '大丸东京店地下一层的室内百货美食大厅，直通东京站一番街与八重洲地下街，陈列近千款现做便当与和洋甜品。',
    'Walkable B1 depachika food hall inside Daimaru Tokyo linking First Avenue and Yaechika, lined with illuminated bento and patisserie counters.',
  ),
  place(
    'daimaruSweetsGallery1f',
    0,
    242,
    -112,
    'mall',
    '大丸东京店 1F 甜点礼盒大厅',
    'Daimaru Tokyo 1F Confectionery Gallery',
    '大丸東京店 1F ほっぺタウン 和洋菓子',
    '位于 GranTokyo 北塔 1F 裙楼的大丸东京店甜品与伴手礼主厅，无缝衔接八重洲北口与日本桥口步道。',
    'Sunlit 1F department gallery inside GranTokyo North Tower showcasing Tokyo’s premier patisserie and gift boutiques.',
  ),
  place(
    'daimaruSkybridge2f',
    6,
    214,
    -122,
    'view',
    '大丸东京 2F 玻璃空中连廊',
    'Daimaru Tokyo 2F Glazed Skybridge',
    '大丸東京店 2F 連絡スカイブリッジ',
    '由八重洲 GrandRoof 2F 北端无缝延伸至大丸东京店 2F 的全景玻璃空中连廊，俯瞰外堀通与日本桥口街景。',
    'Glass-walled 2F skybridge connecting Yaesu GrandRoof North Deck straight into Daimaru Tokyo 2F above Yaesu North.',
  ),
  place(
    'daimaruLuxury2f',
    6,
    255,
    -96,
    'mall',
    '大丸东京店 2F 国际美妆精品廊',
    'Daimaru Tokyo 2F Luxury & Cosmetics',
    '大丸東京店 2F 化粧品・インターナショナルブティック',
    '香槟金挑高吊顶与大理石柱廊环绕的大丸东京店 2F 化妆品与国际精品大厅，可乘电梯或扶梯直达 B1 美食街。',
    'Champagne-gold 2F cosmetics and luxury boutique hall inside Daimaru Tokyo with direct escalator and lift access to 1F and B1.',
  ),
]
