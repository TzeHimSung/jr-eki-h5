import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Phase 11: Complete 335 m 1914 Marunouchi Red-Brick 2F Grand Heritage Spine (strictly public paid: false!)
// + Walkable 1F Tokaido Shinkansen Grand Waiting Lounge (paid: true) + 4 Historic 0 km Railway Milestones!
//
// 1. Central 2F Heritage Spine (x: [-22, -2], z: [-93, +93]):
//    - North-Central Wing (z: [-93, -28]): TORAYA TOKYO (虎屋東京 2F 百年红砖和菓子茶寮)
//      opening north onto North Dome 2F South Inner Balcony (z: [-96.5, -93])!
//    - Central Pavilion (z: [-28, +28]): The Tokyo Station Hotel 2F Grand Central Lounge & Imperial Axis Gallery
//      with panoramic 2F arched windows looking straight west down Gyoko-dori to the Imperial Palace!
//    - South-Central Wing (z: [+28, +93]): The Tokyo Station Hotel Bar Oak & Heritage Corridor
//      opening south onto South Dome 2F North Inner Balcony (z: [93, 96.5])!
// 2. Walkable 1F Tokaido Shinkansen Grand Waiting Lounge (x: [145, 153], z: [-54, -32], y = 0, paid: true)
// 3. 4 Historic 0 km Railway Milestones (0キロポスト) on Platforms 1-2, 9-10, 14-15 & 20-21!

export const MARUNOUCHI_SPINE_BOUNDS = {
  spine2f: { y: 6, x0: -22, x1: -2, z0: -93, z1: 93 },
  northDomeInnerBalcony: { y: 6, x0: -17.4, x1: -10.6, z0: -96.5, z1: -93 },
  southDomeInnerBalcony: { y: 6, x0: -17.4, x1: -10.6, z0: 93, z1: 96.5 },
  shinkansen1fLounge: { y: 0, x0: 145, x1: 153, z0: -54, z1: -32 },
} as const

export const marunouchiSpineAreas: Area[] = [
  { ...MARUNOUCHI_SPINE_BOUNDS.spine2f, style: 'hall', paid: false },
  { ...MARUNOUCHI_SPINE_BOUNDS.northDomeInnerBalcony, style: 'hall', paid: false },
  { ...MARUNOUCHI_SPINE_BOUNDS.southDomeInnerBalcony, style: 'hall', paid: false },
]

export type SpinePavilion = Rect & {
  readonly id: string
  readonly theme: 'toraya' | 'bar-oak' | 'photo-wall'
}

export const spinePavilions: SpinePavilion[] = [
  // TORAYA TOKYO 2F Wagashi Salon Counter & Red-Brick Tea Alcove (North-Central Wing)
  { id: 'torayaCounter2f', theme: 'toraya', y: 6, x0: -9.2, z0: -72, x1: -2.4, z1: -54, height: 3.4 },
  // The Tokyo Station Hotel 2F Historical Photo Archive Screen (Central Pavilion East Wall)
  { id: 'hotelArchiveWall2f', theme: 'photo-wall', y: 6, x0: -4.2, z0: -10, x1: -2.2, z1: 10, height: 3.5 },
  // The Tokyo Station Hotel Bar Oak Mahogany Spirits Counter (South-Central Wing)
  { id: 'barOakCounter2f', theme: 'bar-oak', y: 6, x0: -9.2, z0: 54, x1: -2.4, z1: 72, height: 3.4 },
]

export const marunouchiSpineObstacles: Rect[] = [...spinePavilions]

// 4 Historic Tokyo Station 0 km Railway Milestones (0キロポスト) on Elevated Platforms
export const ZERO_KM_MILESTONES: readonly {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly z: number
  readonly lineJp: string
  readonly lineEn: string
  readonly accent: string
  readonly accentHex: number
}[] = [
  { id: 'zeroKmChuo', x: 12, y: 10, z: 100, lineJp: '中央線 0 km 起点', lineEn: 'CHUO LINE 0 km ORIGIN', accent: '#f15a22', accentHex: 0xf15a22 },
  { id: 'zeroKmTokaido', x: 84, y: 6, z: 112, lineJp: '東海道本線 0 km 起点', lineEn: 'TOKAIDO LINE 0 km ORIGIN', accent: '#f68b1e', accentHex: 0xf68b1e },
  { id: 'zeroKmTohokuShk', x: 104, y: 6, z: 112, lineJp: '東北新幹線 0 km 起点', lineEn: 'TOHOKU SHINKANSEN 0 km', accent: '#008c45', accentHex: 0x008c45 },
  { id: 'zeroKmTokaidoShk', x: 140, y: 6, z: 112, lineJp: '東海道新幹線 0 km 起点', lineEn: 'TOKAIDO SHINKANSEN 0 km', accent: '#0066cc', accentHex: 0x0066cc },
]

export const marunouchiSpineFixtures: Rect[] = []
export const marunouchiSpineSeats: Seat[] = []

// 1. Register 4 Historic 0 km Railway Milestones
for (const m of ZERO_KM_MILESTONES) {
  marunouchiSpineFixtures.push({
    y: m.y,
    x0: m.x - 0.48,
    x1: m.x + 0.48,
    z0: m.z - 0.48,
    z1: m.z + 0.48,
    height: 1.95,
  })
}

// 2. Register Walkable 1F Tokaido Shinkansen Grand Waiting Lounge glazed perimeter walls (open 4 m E/W portals at z:[-45,-41]!)
{
  const L = MARUNOUCHI_SPINE_BOUNDS.shinkansen1fLounge
  const t = 0.2
  // North & South end walls
  marunouchiSpineFixtures.push(
    { y: 0, x0: L.x0, x1: L.x1, z0: L.z0, z1: L.z0 + t, height: 3.9 },
    { y: 0, x0: L.x0, x1: L.x1, z0: L.z1 - t, z1: L.z1, height: 3.9 },
  )
  // West & East glazed side panels leaving 4.4 m open doorways at z in [-45.2, -40.8]
  for (const [wx0, wx1] of [
    [L.x0, L.x0 + t],
    [L.x1 - t, L.x1],
  ] as const) {
    marunouchiSpineFixtures.push(
      { y: 0, x0: wx0, x1: wx1, z0: L.z0, z1: -45.2, height: 3.9 },
      { y: 0, x0: wx0, x1: wx1, z0: -40.8, z1: L.z1, height: 3.9 },
    )
  }
}

// 3. Interactive Seating: Toraya Tokyo tea salon, Hotel 2F Grand Central Lounge, Bar Oak & 1F Shinkansen Waiting Lounge!
export const spineBenches: readonly {
  readonly id: string
  readonly kind: 'toraya' | 'lounge' | 'bar' | 'shk1f'
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  // TORAYA TOKYO 2F Wagashi Tea Salon benches (6 seats)
  { id: 'torayaNorth', kind: 'toraya', y: 6, x: -16.5, z: -67, yaw: Math.PI / 2 },
  { id: 'torayaSouth', kind: 'toraya', y: 6, x: -16.5, z: -59, yaw: Math.PI / 2 },
  // The Tokyo Station Hotel 2F Grand Central Lounge royal-blue velvet sofas facing West out over Gyoko-dori! (6 seats)
  { id: 'imperialNorth', kind: 'lounge', y: 6, x: -14.2, z: -4.2, yaw: -Math.PI / 2 },
  { id: 'imperialSouth', kind: 'lounge', y: 6, x: -14.2, z: 4.2, yaw: -Math.PI / 2 },
  // Bar Oak 2F Velvet Banquettes (6 seats)
  { id: 'barOakNorth', kind: 'bar', y: 6, x: -16.5, z: 59, yaw: Math.PI / 2 },
  { id: 'barOakSouth', kind: 'bar', y: 6, x: -16.5, z: 67, yaw: Math.PI / 2 },
  // Walkable 1F Tokaido Shinkansen Grand Waiting Lounge warm oak benches (6 paid seats!)
  { id: 'shk1fNorth', kind: 'shk1f', y: 0, x: 149, z: -51.6, yaw: 0 },
  { id: 'shk1fSouth', kind: 'shk1f', y: 0, x: 149, z: -34.4, yaw: Math.PI },
]

for (const bench of spineBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  marunouchiSpineFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.42),
    x1: bench.x + (alongX ? 1.8 : 0.42),
    z0: bench.z - (alongX ? 0.42 : 1.8),
    z1: bench.z + (alongX ? 0.42 : 1.8),
    height: bench.kind === 'shk1f' ? 0.48 : 0.82,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    const prefix = bench.kind === 'shk1f' ? 'lounge' : 'spine'
    marunouchiSpineSeats.push(chair(site, `${prefix}:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.98))
  }
}

function makeRamp(y: number, x: number, z: number, X: number, Z: number, w: number, h: number): Ramp {
  const length = Math.hypot(X - x, Z - z)
  return {
    from: { x, y, z },
    to: { x: X, y: y + h, z: Z },
    w,
    length,
    dx: (X - x) / length,
    dz: (Z - z) / length,
    moving: false,
  }
}

// Twin Grand Heritage Staircases ascending from 1F Marunouchi Central Gate Hall (strictly public, clear of z = 0!)
// straight up into the 2F Imperial Axis Grand Central Lounge!
export const marunouchiSpineRamps: Ramp[] = [
  makeRamp(0, -11.5, -23.0, -11.5, -10.5, 2.0, 6),
  makeRamp(0, -11.5, 23.0, -11.5, 10.5, 2.0, 6),
]

export const marunouchiSpineLanes: Lane[] = [
  [6, -15.5, -88, -15.5, -24, 12],
  [6, -18.5, -24, -18.5, 24, 10],
  [6, -15.5, 24, -15.5, 88, 12],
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

export const marunouchiSpinePlaces: Place[] = [
  place(
    'hotelImperialLounge2f',
    6,
    -18,
    0,
    'view',
    '东京站大饭店 2F 中央皇居轴线贵宾廊',
    'Tokyo Station Hotel 2F Imperial Axis Grand Lounge',
    '東京ステーションホテル 2F 中央ラウンジ（皇居軸線）',
    '坐落于丸之内红砖站舍正中二层、正对皇室御车寄上方的经典欧式贵宾酒廊，透过高大落地拱窗直望行幸通与皇居护城河。',
    'Grand 2F European classic lounge positioned directly above the Imperial Portico with crystal chandeliers, navy geometric carpeting, and panoramic arched windows straight down Gyoko-dori.',
  ),
  place(
    'torayaTokyo2f',
    6,
    -13.5,
    -63,
    'mall',
    '虎屋东京（TORAYA TOKYO 2F 红砖茶寮）',
    'TORAYA TOKYO 2F Heritage Red-Brick Tea Salon',
    'TORAYA TOKYO（虎屋菓寮 2F）',
    '百年老铺虎屋设于丸之内红砖北中翼二层的典雅和菓子茶寮，将 1914 年原砌红砖与京都黑漆茶席融为一体。',
    'Renowned Kyoto wagashi house Toraya’s flagship 2F salon set against exposed 1914 red-brick arches inside the Marunouchi North-Central Wing.',
  ),
  place(
    'barOakTokyo2f',
    6,
    -13.5,
    63,
    'mall',
    '东京站大饭店 Bar Oak（2F 经典橡木酒吧）',
    'The Tokyo Station Hotel 2F Bar Oak',
    '東京ステーションホテル 2F バー「オーク」',
    '沿丸之内红砖南中翼展开的经典欧式红砖橡木酒吧，以温润桃花心木吧台、琥珀酒柜与传奇调酒「东京站」闻名。',
    'Timeless 2F heritage mahogany bar inside The Tokyo Station Hotel’s South-Central Wing famous for exposed 1914 masonry and its signature Tokyo Station cocktail.',
  ),
  place(
    'northDomeSouthBalcony2f',
    6,
    -14,
    -94.8,
    'view',
    '丸之内北穹顶 2F 南侧内回廊',
    'Marunouchi North Dome 2F South Balcony',
    '丸の内北ドーム 2F 南側回廊',
    '自虎屋东京二层红砖廊向北步出的八角穹顶南侧回廊，隔空与北侧东京站画廊二层回廊遥相呼应。',
    'Inner southern 2F balcony of Marunouchi North Dome accessed via the central red-brick spine, looking straight across the 22 m cupola toward Tokyo Station Gallery.',
  ),
  place(
    'southDomeNorthBalcony2f',
    6,
    -14,
    94.8,
    'view',
    '丸之内南穹顶 2F 北侧内回廊',
    'Marunouchi South Dome 2F North Balcony',
    '丸の内南ドーム 2F 北側回廊',
    '自 Bar Oak 二层历史长廊向南步出的八角穹顶北侧回廊，平视十二干支浮雕并俯瞰南穹顶熙攘人流。',
    'Inner northern 2F balcony of Marunouchi South Dome looking south across the gilded cupola toward The Tokyo Station Hotel South Wing.',
  ),
  place(
    'shinkansenWaitingLounge1f',
    0,
    149,
    -43,
    'rail',
    '东海道新干线 1F 玻璃候车大厅',
    'Tokaido Shinkansen 1F Grand Waiting Lounge',
    '東海道新幹線 1F 待合室',
    '位于东海道新干线中央检票大厅内的可步入式全透明玻璃候车室，配备暖木长椅与实时新干线发车显示屏。',
    'Walk-in glazed 1F Shinkansen waiting lounge inside the Tokaido Shinkansen concourse offering warm timber seating and live departure monitors.',
  ),
  place(
    'zeroKmTokaidoMonument',
    6,
    136.8,
    112,
    'view',
    '东海道新干线 0 公里起点里程碑（0キロポスト）',
    'Tokaido Shinkansen 0 km Origin Milestone',
    '東海道新幹線 0キロポスト',
    '矗立于东海道新干线 14・15 番线南端的日本铁道 0 公里起点纪念碑，同期在中央线 1–2、东海道本线 9–10 与东北新干线 20–21 番线均设有专属 0 km 里程碑。',
    'Iconic 0 km railway origin monument on Tokaido Shinkansen Platform 14-15, paired with authentic 0 km milestones across Chuo, Tokaido Main, and Tohoku Shinkansen platforms.',
  ),
]
