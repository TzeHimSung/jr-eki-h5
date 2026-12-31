import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Marunouchi 335 m Red-Brick Station Building — Walkable 1F & 2F Heritage Interiors (strictly public paid: false!):
// 1. North End Wing (z: [-165, -125], x: [-22, -2]): Tokyo Station Gallery (1F Entrance & 2F Exposed 1914 Brick Hall)
//    + 2F Marunouchi North Dome Overlook Balcony (z: [-125, -119.5], x: [-17.4, -10.6])!
// 2. South End Wing (z: [125, 165], x: [-22, -2]): The Tokyo Station Hotel (1F Classic European Lobby & 2F Gallery)
//    + 2F Marunouchi South Dome Overlook Balcony (z: [119.5, 125], x: [-17.4, -10.6])!
export const HERITAGE_WINGS = {
  gallery1f: { y: 0, x0: -22, x1: -2, z0: -165, z1: -125 },
  gallery1fDomeArch: { y: 0, x0: -17.4, x1: -10.6, z0: -125, z1: -123 },
  gallery1fPlazaPortal: { y: 0, x0: -24, x1: -22, z0: -150, z1: -142 },
  gallery2f: { y: 6, x0: -22, x1: -2, z0: -165, z1: -125 },
  gallery2fBalcony: { y: 6, x0: -17.4, x1: -10.6, z0: -125, z1: -119.5 },

  hotel1f: { y: 0, x0: -22, x1: -2, z0: 125, z1: 165 },
  hotel1fDomeArch: { y: 0, x0: -17.4, x1: -10.6, z0: 123, z1: 125 },
  hotel1fPlazaPortal: { y: 0, x0: -24, x1: -22, z0: 142, z1: 150 },
  hotel2f: { y: 6, x0: -22, x1: -2, z0: 125, z1: 165 },
  hotel2fBalcony: { y: 6, x0: -17.4, x1: -10.6, z0: 119.5, z1: 125 },
} as const

export const stationHeritageAreas: Area[] = [
  { ...HERITAGE_WINGS.gallery1f, style: 'hall', paid: false },
  { ...HERITAGE_WINGS.gallery1fDomeArch, style: 'hall', paid: false },
  { ...HERITAGE_WINGS.gallery1fPlazaPortal, style: 'hall', paid: false },
  { ...HERITAGE_WINGS.gallery2f, style: 'hall', paid: false },
  { ...HERITAGE_WINGS.gallery2fBalcony, style: 'hall', paid: false },

  { ...HERITAGE_WINGS.hotel1f, style: 'hall', paid: false },
  { ...HERITAGE_WINGS.hotel1fDomeArch, style: 'hall', paid: false },
  { ...HERITAGE_WINGS.hotel1fPlazaPortal, style: 'hall', paid: false },
  { ...HERITAGE_WINGS.hotel2f, style: 'hall', paid: false },
  { ...HERITAGE_WINGS.hotel2fBalcony, style: 'hall', paid: false },
]

export type HeritagePavilion = Rect & {
  readonly id: string
  readonly theme: 'gallery-shop' | 'gallery-art' | 'hotel-desk' | 'hotel-fireplace' | 'hotel-vitrine'
}

export const heritagePavilions: HeritagePavilion[] = [
  // Tokyo Station Gallery 1F Museum Ticket & Art Bookshop Counter
  { id: 'galleryShop1f', theme: 'gallery-shop', y: 0, x0: -9.5, z0: -134, x1: -3.2, z1: -127, height: 3.4 },
  // Tokyo Station Gallery 2F Freestanding Curatorial Exhibition Partition Wall (1914 blueprints & modern art!)
  { id: 'galleryWall2f', theme: 'gallery-art', y: 6, x0: -16.8, z0: -157, x1: -15.4, z1: -145, height: 3.4 },
  // The Tokyo Station Hotel 1F Grand Concierge & Reception Desk
  { id: 'hotelReception1f', theme: 'hotel-desk', y: 0, x0: -9.5, z0: 127, x1: -3.2, z1: 134, height: 3.4 },
  // The Tokyo Station Hotel 1F Carved Limestone Fireplace & Gilt Mirror Chimney Breast (matching kajima_hotel01_atrium.jpg!)
  { id: 'hotelFireplace1f', theme: 'hotel-fireplace', y: 0, x0: -21.9, z0: 130, x1: -20.2, z1: 138, height: 4.4 },
  // The Tokyo Station Hotel 2F Classic Heritage Showcase Vitrine
  { id: 'hotelCabinet2f', theme: 'hotel-vitrine', y: 6, x0: -21.8, z0: 145, x1: -19.8, z1: 155, height: 3.4 },
]

export const stationHeritageObstacles: Rect[] = [...heritagePavilions]
export const stationHeritageFixtures: Rect[] = []
export const stationHeritageSeats: Seat[] = []

export const heritageBenches: readonly {
  readonly id: string
  readonly kind: 'gallery' | 'hotel'
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}[] = [
  // Tokyo Station Gallery oak & leather museum benches (9 interactive seats)
  { id: 'gallery1fBench', kind: 'gallery', x: -14, y: 0, z: -156, yaw: 0 },
  { id: 'gallery2fWest', kind: 'gallery', x: -19.4, y: 6, z: -151, yaw: Math.PI / 2 },
  { id: 'gallery2fCenter', kind: 'gallery', x: -12.4, y: 6, z: -151, yaw: -Math.PI / 2 },
  // The Tokyo Station Hotel plush royal-blue velvet European lounge sofas (9 interactive seats)
  { id: 'hotel1fFireplace', kind: 'hotel', x: -16.2, y: 0, z: 134, yaw: -Math.PI / 2 },
  { id: 'hotel1fLounge', kind: 'hotel', x: -14, y: 0, z: 158, yaw: Math.PI },
  { id: 'hotel2fCorridor', kind: 'hotel', x: -14, y: 6, z: 151, yaw: -Math.PI / 2 },
]

for (const bench of heritageBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  stationHeritageFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.42),
    x1: bench.x + (alongX ? 1.8 : 0.42),
    z0: bench.z - (alongX ? 0.42 : 1.8),
    z1: bench.z + (alongX ? 0.42 : 1.8),
    height: bench.kind === 'hotel' ? 0.82 : 0.48,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    stationHeritageSeats.push(
      chair(site, `${bench.kind}:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.98),
    )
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
): Ramp {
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

// Twin Grand Heritage Staircases inside the North (Gallery) & South (Hotel) Red-Brick Wings (1F -> 2F, slope 25.6 deg)
export const stationHeritageRamps: Ramp[] = [
  makeRamp(0, -6.5, -154, -6.5, -141.5, 2.2, 6),
  makeRamp(0, -6.5, 154, -6.5, 141.5, 2.2, 6),
]

export const stationHeritageLanes: Lane[] = [
  // Tokyo Station Gallery 1F & 2F museum strolling lanes
  [0, -14, -152, -14, -124, 8],
  [6, -11.5, -160, -11.5, -126, 8],
  // The Tokyo Station Hotel 1F Lobby & 2F Classic Gallery lanes
  [0, -14, 124, -14, 152, 8],
  [6, -11.5, 126, -11.5, 160, 8],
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

export const stationHeritagePlaces: Place[] = [
  place(
    'tokyoStationGallery1f',
    0,
    -14,
    -146,
    'view',
    '东京站画廊 1F 红砖中庭',
    'Tokyo Station Gallery 1F Brick Atrium',
    '東京ステーションギャラリー 1F エントランス',
    '丸之内北翼百年历史美术馆一层入口中庭，可从丸之内北广场与北穹顶直入，并沿红砖阶梯登临二层展厅。',
    'Ground-floor museum atrium inside the Marunouchi North Wing of the 1914 red-brick building, linking North Plaza and North Dome to the 2F brick galleries.',
  ),
  place(
    'tokyoStationGallery2f',
    6,
    -12,
    -136,
    'view',
    '东京站画廊 2F 百年红砖展厅',
    'Tokyo Station Gallery 2F 1914 Brick Hall',
    '東京ステーションギャラリー 2F 展示室',
    '保留 1914 年辰野金吾原砌裸露红砖结构墙面的二层艺术展厅，陈列东京站复原建筑图纸与现当代铁路艺术展品。',
    'Second-floor exhibition hall showcasing the authentic exposed 1914 Tatsuno red-brick masonry walls alongside historical station blueprints and modern art.',
  ),
  place(
    'northDomeBalcony2f',
    6,
    -14,
    -121.2,
    'view',
    '丸之内北穹顶 2F 回廊观景台',
    'Marunouchi North Dome 2F Balcony',
    '丸の内北ドーム 2F 回廊',
    '从东京站画廊 2F 步出的八角穹顶二层历史回廊，可平视十二干支浮雕、展翅白鹰与 22 米复原穹顶天顶。',
    'Second-floor architectural gallery balcony opening directly into the 22 m Marunouchi North Dome for close-up views of the zodiac medallions and eagles.',
  ),
  place(
    'tokyoStationHotel1f',
    0,
    -14,
    146,
    'mall',
    '东京站大饭店 1F 经典欧式大堂',
    'The Tokyo Station Hotel 1F Classic Lobby',
    '東京ステーションホテル 1F ロビー',
    '创立于 1915 年的日本重要文化财传奇欧式酒店大堂，配备菱格大理石地面、暖金藻井水晶吊灯、石雕壁炉与皇家蓝丝绒座椅。',
    'Historic 1915 European classic hotel lobby inside the Marunouchi South Wing featuring checkered travertine marble, crystal chandeliers, carved fireplace, and velvet seating.',
  ),
  place(
    'tokyoStationHotel2f',
    6,
    -12,
    136,
    'view',
    '东京站大饭店 2F 典雅长廊',
    'The Tokyo Station Hotel 2F Classic Gallery',
    '東京ステーションホテル 2F 回廊',
    '沿丸之内红砖南翼展开的欧式典雅二层回廊，陈列 1914 年复原历史文物并直通丸之内南穹顶二层酒店观景回廊。',
    'Refined 2F European classic corridor along the Marunouchi South Wing featuring heritage vitrines and leading straight onto the South Dome hotel balcony.',
  ),
  place(
    'southDomeBalcony2f',
    6,
    -14,
    121.2,
    'view',
    '丸之内南穹顶 2F 酒店回廊观景台',
    'Marunouchi South Dome 2F Hotel Balcony',
    '丸の内南ドーム 2F ホテル回廊',
    '东京站大饭店最具代表性的二层八角穹顶观景回廊，俯瞰丸之内南穹顶人流并近赏丰臣秀吉头盔与十二干支浮雕。',
    'Signature 2F dome-side balcony of The Tokyo Station Hotel overlooking Marunouchi South Dome concourse below and the gilded octagonal cupola above.',
  ),
]
