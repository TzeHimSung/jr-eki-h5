import type { Area, Lane, Place, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// North Tokyo Station Extension (2026-12 Authentic State):
// - Yaesu North -> Nihombashi Exit Promenade (passing Tekko Building & Sapia Tower, strictly east of Shinkansen tracks x<=183)
// - TOKYO TORCH Park (urban open-air lawn plaza, illuminated Koi Pond, Tokiwabashi Tower entrance)
// - Up-close viewing terrace of the rising 2026-12 Torch Tower (~277 m / 50F under construction) & official notice board!
export const TORCH_NORTH_BOUNDS = {
  connector: { x0: 214, x1: 234, z0: -134, z1: -108 },
  nihombashiPromenade: { x0: 194, x1: 234, z0: -242, z1: -134 },
  torchPark: { x0: 196, x1: 246, z0: -354, z1: -242 },
} as const

export const torchNorthAreas: Area[] = [
  // Clean connector off 1F Yaesu North (x=214, z:[-130,-108]) clearing Daimaru 1F Portal (x:[196,212], z=-130.22)!
  { y: 0, x0: 214, z0: -134, x1: 234, z1: -108, style: 'square', paid: false },
  // Nihombashi Exit Plaza & Tekko Building / Sapia Tower Promenade
  { y: 0, x0: 194, z0: -242, x1: 234, z1: -134, style: 'square', paid: false },
  // TOKYO TORCH Park (facing Tokiwabashi Tower east & 277 m Torch Tower construction site north!)
  { y: 0, x0: 196, z0: -354, x1: 246, z1: -242, style: 'square', paid: false },
]

export const torchNorthObstacles: Rect[] = []
export const torchNorthFixtures: Rect[] = []
export const torchNorthSeats: Seat[] = []

// Iconic TOKYO TORCH Park Koi Pond & Illuminated Terrace Basin (x:[212,230], z:[-308,-288])
export const TORCH_KOI_POND = { y: 0, x0: 212, x1: 230, z0: -308, z1: -288, height: 0.36 } as const
// Twin Urban Park Green Lawn Beds inside TOKYO TORCH Park
export const TORCH_LAWNS = [
  { y: 0, x0: 204, x1: 218, z0: -272, z1: -256, height: 0.46 },
  { y: 0, x0: 224, x1: 238, z0: -336, z1: -320, height: 0.46 },
] as const

torchNorthFixtures.push({ ...TORCH_KOI_POND }, ...TORCH_LAWNS.map((l) => ({ ...l })))

// Interactive Timber Park Viewing Benches (facing Koi Pond & looking North up at Torch Tower!)
export const torchParkBenches: readonly {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  { id: 'koiWest', x: 211.1, z: -298, yaw: -Math.PI / 2 },
  { id: 'koiEast', x: 230.9, z: -298, yaw: Math.PI / 2 },
  { id: 'torchView1', x: 212, z: -342, yaw: Math.PI },
  { id: 'torchView2', x: 228, z: -342, yaw: Math.PI },
]

for (const bench of torchParkBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  torchNorthFixtures.push({
    y: 0,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    torchNorthSeats.push(chair(site, `torch:${bench.id}:${idx}`, 0, u, 0, 0, 0.46, u, 0.94))
  }
}

export const torchNorthLanes: Lane[] = [
  [0, 224, -114, 224, -242, 16],
  [0, 204, -142, 204, -236, 12],
  [0, 204, -248, 204, -346, 12],
  [0, 238, -248, 238, -314, 12],
]

function place(
  id: string,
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
    y: 0,
    z,
    kind,
    jp,
    name: { 'zh-CN': zh, en },
    info: { 'zh-CN': infoZh, en: infoEn },
  }
}

export const torchNorthPlaces: Place[] = [
  place(
    'tekkoBuilding',
    224,
    -162,
    'mall',
    '铁钢大厦（八重洲北・高速巴士）',
    'Tekko Building (Yaesu North)',
    '鉄鋼ビルディング',
    '紧邻东京站八重洲北口与日本桥口的现代化办公商业大厦，南楼地下与 1F 设有羽田/成田机场高速巴士发车站。',
    'Landmark office and retail complex north of GranTokyo North housing airport limousine coach terminals.',
  ),
  place(
    'nihombashiExitSapia',
    214,
    -218,
    'view',
    '东京站日本桥口・Sapia Tower 广场',
    'Tokyo Station Nihombashi Exit & Sapia Tower',
    '東京駅 日本橋口・サピアタワー',
    '新干线北端出站口毗邻的日本桥口站前广场与 35 层 Sapia Tower，向北步行即达常盘桥 TOKYO TORCH 街区。',
    'Northern Shinkansen gateway plaza beside Sapia Tower linking Tokyo Station northward into Tokiwabashi and TOKYO TORCH.',
  ),
  place(
    'tokyoTorchPark',
    221,
    -278,
    'view',
    'TOKYO TORCH Park（常盘桥锦鲤广场）',
    'TOKYO TORCH Park (Koi Pond Plaza)',
    'TOKYO TORCH Park（常盤橋タワー前広場）',
    '三菱地所常盘桥再开发核心开放广场，拥有标志性夜光锦鲤水池、草坪木椅与常盘桥大厦 1F 商业露台。',
    'Expansive open-air plaza fronting Tokiwabashi Tower featuring an illuminated koi pond, lawns, and timber seating.',
  ),
  place(
    'torchTower2026Site',
    220,
    -348,
    'view',
    'Torch Tower（2026 施工现况・50F / 277m）',
    'Torch Tower (2026 Construction View · 277 m)',
    'Torch Tower（建設現場・2026年12月現況）',
    '日本未来第一高楼（规划 385 米 62 层，2028 年竣工）2026 年 12 月真实在建观景前沿，可近距离仰望约 277 米钢骨青色安全网与 4 台红白动臂塔吊。',
    'Authentic December 2026 viewing terrace right beneath Japan’s future tallest skyscraper (385 m / 62F), standing at ~277 m with cyan safety mesh and 4 luffing cranes.',
  ),
]
