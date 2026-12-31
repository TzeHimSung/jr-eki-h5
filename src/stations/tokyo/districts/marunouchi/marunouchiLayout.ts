import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Marunouchi Station Central Plaza West Extension (1F), GRANSTA MARUNOUCHI (B1),
// Tokyo Metro Marunouchi Line M17 Concourse (B1), Gyoko Underground Gallery (B1),
// and direct B1 portals to Shin-Marunouchi Bldg, Marunouchi Bldg, KITTE Marunouchi & Art Road.
export const MARUNOUCHI_WEST_ZONES = {
  plazaWest1f: { y: 0, x0: -114, x1: -68, z0: -64, z1: 64 },
  metroM17: { y: -6, x0: -88, x1: -44, z0: -48, z1: 48 },
  gyokoGallery: { y: -6, x0: -144, x1: -88, z0: -14, z1: 14 },
  shinMaruWing: { y: -6, x0: -132, x1: -108, z0: -56, z1: -14 },
  maruBldgWing: { y: -6, x0: -132, x1: -108, z0: 14, z1: 56 },
  kitteLink: { y: -6, x0: -76, x1: -44, z0: 64, z1: 128 },
  artRoadSouth: { y: -6, x0: -58, x1: -38, z0: 128, z1: 186 },
} as const

export const marunouchiAreas: Area[] = [
  // 1F Marunouchi Central Plaza West Extension (2017 ceremonial granite square along Gyoko-dori axis)
  { y: 0, x0: -114, z0: -64, x1: -68, z1: 64, style: 'square', paid: false },
  // B1 Tokyo Metro Marunouchi Line M17 Concourse (unsealing Phase-1 Portal C at x = -44)
  { y: -6, x0: -88, z0: -48, x1: -44, z1: 48, style: 'underground', paid: false },
  // B1 Gyoko Underground Gallery (directly beneath Gyoko-dori ceremonial boulevard)
  { y: -6, x0: -144, z0: -14, x1: -88, z1: 14, style: 'underground', paid: false },
  // B1 Shin-Marunouchi Building / Otemachi North Wing
  { y: -6, x0: -132, z0: -56, x1: -108, z1: -14, style: 'underground', paid: false },
  // B1 Marunouchi Building / Nijubashimae South Wing
  { y: -6, x0: -132, z0: 14, x1: -108, z1: 56, style: 'underground', paid: false },
  // B1 KITTE Marunouchi (JP Tower) Direct Link West of Wheel Plaza
  { y: -6, x0: -76, z0: 64, x1: -44, z1: 128, style: 'underground', paid: false },
  // B1 Marunouchi Underground Art Road heading South toward Keiyo Line Public Forecourt
  { y: -6, x0: -58, z0: 128, x1: -38, z1: 186, style: 'underground', paid: false },
]

export const marunouchiObstacles: Rect[] = [
  // Non-passable Tokyo Metro Marunouchi Line M17 Central Gate Island (strictly per non-JR metro convention)
  { y: -6, x0: -73, z0: -10, x1: -63, z1: 10, height: 3.7 },
  // Echika fit Tokyo B1 retail boutiques along M17 concourse north & south margins
  { y: -6, x0: -62, z0: -45, x1: -48, z1: -36, height: 3.7 },
  { y: -6, x0: -62, z0: 36, x1: -48, z1: 45, height: 3.7 },
  // GRANSTA MARUNOUCHI red-brick accented public boutiques along B1 Marunouchi UG passage
  { y: -6, x0: -42, z0: -92, x1: -35, z1: -64, height: 3.7 },
  { y: -6, x0: -42, z0: 36, x1: -35, z1: 56, height: 3.7 },
]

export const marunouchiFixtures: Rect[] = []
export const marunouchiSeats: Seat[] = []

// 1F Marunouchi Central Plaza reflecting water mirror & twin manicured lawn beds
export const MARUNOUCHI_WATER_BASIN = { y: 0, x0: -100, x1: -88, z0: -4.5, z1: 4.5, height: 0.25 } as const
export const MARUNOUCHI_LAWNS = [
  { y: 0, x0: -106, x1: -74, z0: -54, z1: -32, height: 0.52 },
  { y: 0, x0: -106, x1: -74, z0: 32, z1: 54, height: 0.52 },
] as const

marunouchiFixtures.push(
  { ...MARUNOUCHI_WATER_BASIN },
  ...MARUNOUCHI_LAWNS.map((l) => ({ ...l })),
)

// Iconic Gyoko Underground Gallery white cylindrical drum columns (matching b1_gyoko_underground_01.jpg!)
export const gyokoDrumColumns: readonly number[] = [-96, -106, -116, -126, -136]
for (const cx of gyokoDrumColumns) {
  marunouchiFixtures.push({
    y: -6,
    x0: cx - 0.65,
    x1: cx + 0.65,
    z0: 8.2 - 0.65,
    z1: 8.2 + 0.65,
    height: 3.9,
  })
}

// 1F Marunouchi Central Plaza granite viewing benches + B1 Gyoko Gallery benches
export const marunouchiBenches: readonly {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  // Facing South across central Gyoko-dori axis (along north lawn curb)
  { id: 'plazaNorth1', y: 0, x: -96, z: -31.1, yaw: 0 },
  { id: 'plazaNorth2', y: 0, x: -82, z: -31.1, yaw: 0 },
  // Facing North across central Gyoko-dori axis (along south lawn curb)
  { id: 'plazaSouth1', y: 0, x: -96, z: 31.1, yaw: Math.PI },
  { id: 'plazaSouth2', y: 0, x: -82, z: 31.1, yaw: Math.PI },
  // Facing East directly toward the 335 m Red Brick Marunouchi Building!
  { id: 'plazaWestNorth', y: 0, x: -110.5, z: -14, yaw: Math.PI / 2 },
  { id: 'plazaWestSouth', y: 0, x: -110.5, z: 14, yaw: Math.PI / 2 },
  // B1 Gyoko Underground Gallery rest benches
  { id: 'gyokoBench1', y: -6, x: -101, z: 8.2, yaw: Math.PI },
  { id: 'gyokoBench2', y: -6, x: -121, z: 8.2, yaw: Math.PI },
]

for (const bench of marunouchiBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  marunouchiFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    marunouchiSeats.push(chair(site, `marunouchi:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// 2 Public B1 <-> 1F Escalator + Stair Banks linking Metro M17 Concourse directly up to Marunouchi Central Plaza
export const marunouchiRamps: Ramp[] = [
  makeRamp(-6, -82, -24, -82, -11.5, 2.5, 6, 'mixed'),
  makeRamp(-6, -82, 24, -82, 11.5, 2.5, 6, 'mixed'),
]

export const marunouchiLanes: Lane[] = [
  // 1F Marunouchi Central Plaza West Promenade
  [0, -108, -22, -68, -22, 10],
  [0, -108, 22, -68, 22, 10],
  [0, -108, -56, -108, 56, 14],
  // B1 Metro M17 & Gyoko Underground Gallery
  [-6, -86, -22, -44, -22, 12],
  [-6, -86, 22, -44, 22, 12],
  [-6, -138, 0, -88, 0, 14],
  [-6, -120, -52, -120, 52, 12],
  // B1 KITTE Marunouchi Link & Art Road South
  [-6, -64, 70, -64, 120, 10],
  [-6, -49, 124, -49, 170, 8],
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

export const marunouchiPlaces: Place[] = [
  place(
    'marunouchiCentralSquare',
    0,
    -105,
    0,
    'view',
    '丸之内中央广场（行幸通）',
    'Marunouchi Central Square (Gyoko-dori)',
    '丸の内中央広場・行幸通り',
    '2017 年整备竣工的丸之内站前中央城市广场，经水景镜池与双侧草坪远望 335 米复原红砖站舍全貌。',
    'Ceremonial Marunouchi Central Square along Gyoko-dori with reflecting basin, twin lawns, and panoramic views of the 335 m brick facade.',
  ),
  place(
    'granstaMarunouchi',
    -6,
    -30,
    -76,
    'mall',
    'GRANSTA MARUNOUCHI（丸之内地下）',
    'GRANSTA MARUNOUCHI',
    'グランスタ丸の内',
    '丸之内地下自由通路闸外商业街，以红砖呼应历史站舍，汇聚精品超市与意式美食店铺。',
    'Fare-free B1 Marunouchi underground retail gallery featuring brick-trimmed boutiques and gourmet delis.',
  ),
  place(
    'metroMarunouchiM17',
    -6,
    -56,
    0,
    'rail',
    '东京 Metro 丸之内线 东京站（M17）',
    'Tokyo Metro Marunouchi Line Tokyo Sta. (M17)',
    '東京メトロ 丸ノ内線 東京駅（M17）',
    '紧邻丸之内地下中央口的东京 Metro 丸之内线中央检票大厅，1 番往银座・新宿・荻洼方向，2 番往大手町・池袋方向。',
    'Tokyo Metro Marunouchi Line (M17) central concourse: Track 1 for Ginza/Shinjuku/Ogikubo, Track 2 for Otemachi/Ikebukuro.',
  ),
  place(
    'echikaFitTokyo',
    -6,
    -54,
    28,
    'mall',
    'Echika fit 东京',
    'Echika fit Tokyo',
    'Echika fit 東京',
    '位于东京 Metro 丸之内线东京站检票口旁的站厅商业区，提供咖啡烘焙与通勤精选小物。',
    'Compact Tokyo Metro B1 concourse retail arcade right beside the Marunouchi Line M17 gates.',
  ),
  place(
    'gyokoUgGallery',
    -6,
    -116,
    0,
    'view',
    '行幸地下画廊',
    'Gyoko Underground Gallery',
    '行幸地下ギャラリー',
    '纵贯行幸通地下的公共艺术长廊，北列玻璃展柜与南列白色圆柱相映，直通丸大厦、新丸大厦与皇居外苑方向。',
    'Subterranean cultural gallery beneath Gyoko-dori lined with backlit exhibition cases and white cylindrical columns.',
  ),
  place(
    'shinMaruB1Portal',
    -6,
    -120,
    -48,
    'mall',
    '新丸大厦 B1 / 大手町方向口',
    'Shin-Marunouchi Bldg B1 / Otemachi Link',
    '新丸の内ビルディング B1・大手町駅方面',
    '由行幸地下画廊向北直连新丸大厦 B1 商业层及东京 Metro 大手町五线枢纽的地下通道入口。',
    'Northern B1 portal linking Gyoko Underground Gallery to Shin-Marunouchi Building and Otemachi 5-line Metro hub.',
  ),
  place(
    'maruBldgB1Portal',
    -6,
    -120,
    48,
    'mall',
    '丸大厦 B1 / 二重桥前方向口',
    'Marunouchi Bldg B1 / Nijubashimae Link',
    '丸の内ビルディング B1・二重橋前方面',
    '由行幸地下画廊向南直连丸大厦 B1 商业区与千代田线二重桥前〈丸之内〉站（C10）的地下入口。',
    'Southern B1 portal linking Gyoko Underground Gallery to Marunouchi Building and Nijubashimae Station (C10).',
  ),
  place(
    'kitteMarunouchiB1',
    -6,
    -66,
    96,
    'mall',
    'KITTE 丸之内（JP Tower B1）',
    'KITTE Marunouchi (JP Tower B1)',
    'KITTE丸の内・JPタワー B1（KITTE GRANCHÉ）',
    '由动轮广场向西直连旧东京中央邮局保存再生地标 KITTE 丸之内 B1 美食街与木格中庭的公共入口。',
    'Direct B1 public portal west of Wheel Plaza into KITTE Marunouchi (JP Tower) and KITTE GRANCHÉ.',
  ),
]
