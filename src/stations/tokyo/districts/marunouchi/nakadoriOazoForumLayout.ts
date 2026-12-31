import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Marunouchi West Grand Boulevard & Cultural District (strictly public paid: false):
// 1. Marunouchi Nakadori Champagne-Gold Winter Illumination Boulevard (丸の内仲通り, 432 m!)
// 2. Marunouchi OAZO OO Plaza & Maruzen Flagship (B1-1F, connected east to Marunouchi North & south to Otemachi B1!)
// 3. Mitsubishi Ichigokan Museum & Marunouchi Brick Square Red-Brick Courtyard
// 4. Tokyo International Forum (Rafael Viñoly Sculptural Glass Hall B1-1F, connected to Art Road South!)
export const NAKADORI_BOUNDS = { x0: -214, x1: -194, z0: -184, z1: 248 } as const
export const OAZO_BOUNDS = { x0: -194, x1: -138, z0: -184, z1: -130 } as const
export const BRICK_SQUARE_BOUNDS = { x0: -194, x1: -136, z0: 182, z1: 236 } as const
export const INTL_FORUM_BOUNDS = { x0: -136, x1: -68, z0: 186, z1: 256 } as const

export const nakadoriOazoForumAreas: Area[] = [
  // 1F Marunouchi Nakadori 432 m Champagne-Gold Illumination Pedestrian Boulevard
  { y: 0, ...NAKADORI_BOUNDS, style: 'square', paid: false },
  // 1F Direct North-West Crosswalk Link from Marunouchi Forecourt (-68) to OAZO (-138)
  { y: 0, x0: -138, z0: -156, x1: -68, z1: -136, style: 'square', paid: false },
  // Marunouchi OAZO (1F OO Plaza & B1 Gourmet Gallery, joined to Otemachi B1 Passage at z = -130!)
  { y: 0, ...OAZO_BOUNDS, style: 'hall', paid: false },
  { y: -6, ...OAZO_BOUNDS, style: 'underground', paid: false },
  // 1F Mitsubishi Ichigokan Museum & Marunouchi Brick Square Red-Brick Courtyard
  { y: 0, ...BRICK_SQUARE_BOUNDS, style: 'square', paid: false },
  // Tokyo International Forum Glass Hall (1F Boat-Hull Atrium + B1 Concourse + B1 Link to Art Road South!)
  { y: 0, ...INTL_FORUM_BOUNDS, style: 'hall', paid: false },
  { y: -6, x0: -136, z0: 186, x1: -68, z1: 246, style: 'underground', paid: false },
  { y: -6, x0: -68, z0: 186, x1: -38, z1: 206, style: 'underground', paid: false },
]

export const nakadoriOazoForumObstacles: Rect[] = [
  // Marunouchi OAZO 1F Maruzen Flagship Bookstore Pavilion & B1 Book Gallery
  { y: 0, x0: -186, z0: -182, x1: -160, z1: -172, height: 3.8 },
  { y: -6, x0: -186, z0: -180, x1: -160, z1: -170, height: 3.7 },
]

// Iconic monumental pale-granite cylindrical columns in OAZO OO Plaza (matching 1f_oazo_official_01.webp!)
export const OAZO_COLUMNS: readonly [number, number][] = [
  [-178, -162],
  [-158, -162],
  [-178, -142],
  [-158, -142],
]

// Champagne-gold winter illumination zelkova tree planters lining Marunouchi Nakadori (leaving all building portals clear!)
export const NAKADORI_TREES: readonly [number, number][] = [
  [-211.6, -158],
  [-211.6, -112],
  [-211.6, -62],
  [-211.6, -24],
  [-211.6, 24],
  [-211.6, 62],
  [-211.6, 112],
  [-211.6, 160],
  [-211.6, 208],
  [-196.4, -112],
  [-196.4, -26],
  [-196.4, 26],
  [-196.4, 112],
  [-196.4, 160],
]

export const ICHIGOKAN_GARDEN = { y: 0, x0: -180, x1: -158, z0: 198, z1: 220, height: 0.54 } as const
export const FORUM_INFO_DESK = { y: 0, x0: -108, x1: -96, z0: 230, z1: 236, height: 1.05 } as const

export const nakadoriOazoForumFixtures: Rect[] = [
  ...OAZO_COLUMNS.map(([x, z]) => ({ y: 0, x0: x - 1.15, x1: x + 1.15, z0: z - 1.15, z1: z + 1.15, height: 11.5 })),
  ...NAKADORI_TREES.map(([x, z]) => ({ y: 0, x0: x - 1.05, x1: x + 1.05, z0: z - 1.05, z1: z + 1.05, height: 0.56 })),
  { ...ICHIGOKAN_GARDEN },
  { ...FORUM_INFO_DESK },
]

export const nakadoriOazoForumSeats: Seat[] = []

export const nakadoriBenches: readonly {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  // Marunouchi Nakadori champagne-gold illumination street benches (facing East into pedestrian street!)
  { id: 'nakadoriNorth', y: 0, x: -210.2, z: -88, yaw: Math.PI / 2 },
  { id: 'nakadoriCenter', y: 0, x: -210.2, z: 0, yaw: Math.PI / 2 },
  { id: 'nakadoriSouth', y: 0, x: -210.2, z: 88, yaw: Math.PI / 2 },
  { id: 'nakadoriBrick', y: 0, x: -210.2, z: 184, yaw: Math.PI / 2 },
  // Brick Square & Mitsubishi Ichigokan Courtyard café benches
  { id: 'brickSqWest', y: 0, x: -184.5, z: 209, yaw: Math.PI / 2 },
  { id: 'brickSqNorth', y: 0, x: -169, z: 193.5, yaw: 0 },
  // Tokyo International Forum 1F Glass Hall viewing benches
  { id: 'forumWest', y: 0, x: -120, z: 222, yaw: Math.PI / 2 },
  { id: 'forumEast', y: 0, x: -84, z: 222, yaw: -Math.PI / 2 },
]

for (const bench of nakadoriBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  nakadoriOazoForumFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    nakadoriOazoForumSeats.push(chair(site, `nakadori:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// 2 Public Escalator + Stair Banks connecting B1 <-> 1F in Marunouchi OAZO & Tokyo International Forum!
export const nakadoriOazoForumRamps: Ramp[] = [
  makeRamp(-6, -148, -142, -148, -154.5, 2.4, 6, 'mixed'),
  makeRamp(-6, -102, 200, -102, 212.5, 2.6, 6, 'mixed'),
]

export const nakadoriOazoForumLanes: Lane[] = [
  // Marunouchi Nakadori 432 m boulevard
  [0, -204, -176, -204, 240, 18],
  // OAZO 1F & East Link + B1
  [0, -186, -146, -72, -146, 12],
  [-6, -186, -156, -144, -156, 10],
  // Brick Square & Tokyo International Forum 1F/B1
  [0, -190, 226, -76, 226, 12],
  [0, -102, 218, -102, 250, 10],
  [-6, -130, 196, -44, 196, 12],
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

export const nakadoriOazoForumPlaces: Place[] = [
  place(
    'marunouchiNakadori',
    0,
    -204,
    0,
    'view',
    '丸之内仲通（冬季香槟金灯光大道）',
    'Marunouchi Nakadori Illumination Street',
    '丸の内仲通り（イルミネーション）',
    '全长贯通大丸有核心区的石板林荫大道，每年 12 月点亮标志性香槟金色冬季行道树灯光与街角咖啡座。',
    'Marunouchi’s signature Belgian-cobblestone avenue lined with champagne-gold winter illuminated trees and outdoor cafés.',
  ),
  place(
    'marunouchiOazo1f',
    0,
    -168,
    -156,
    'mall',
    '丸之内 OAZO・OO 广场（丸善总店）',
    'Marunouchi OAZO OO Plaza & Maruzen',
    '丸の内オアゾ ○○広場・丸善本店',
    '直连丸之内北口与大手町的宏伟挑空广场，标志性粗花岗岩圆柱与丸善丸之内本店旗舰书店坐落于此。',
    'Grand skylit OO Plaza featuring monumental granite columns and the flagship Maruzen Marunouchi Main Bookstore.',
  ),
  place(
    'marunouchiOazoB1',
    -6,
    -168,
    -156,
    'mall',
    '丸之内 OAZO B1 美食街',
    'Marunouchi OAZO B1 Dining Gallery',
    '丸の内オアゾ B1F レストラン街',
    '丸之内 OAZO 地下 1 层商业美食走廊，向南直通大手町站 5 线地下枢纽与新丸大厦 B1。',
    'Underground dining gallery beneath Marunouchi OAZO connected directly south to Otemachi Hub and Shin-Marunouchi B1.',
  ),
  place(
    'brickSquareIchigokan',
    0,
    -187,
    209,
    'view',
    '三菱一号馆美术馆・Brick Square 红砖庭院',
    'Mitsubishi Ichigokan Museum & Brick Square',
    '三菱一号館美術館・ブリックスクエア',
    '复原 1894 年 Josiah Conder 设计的英式红砖美术馆与丸之内 Brick Square 夜间绿植中庭，紧邻丸之内仲通南段。',
    'Restored 1894 Queen Anne Revival red-brick museum enclosing the lantern-lit Marunouchi Brick Square garden courtyard.',
  ),
  place(
    'tokyoIntlForum1f',
    0,
    -102,
    222,
    'view',
    '东京国际论坛 1F 玻璃船体大厅',
    'Tokyo International Forum Glass Hall (1F)',
    '東京国際フォーラム ガラス棟 1F',
    '建筑大师 Rafael Viñoly 设计的标志性船体白色钢桁架玻璃中庭，横跨空中玻璃天桥并俯瞰 B1 艺术连廊。',
    'Rafael Viñoly’s iconic soaring white steel-truss boat-hull glass atrium crossed by dramatic suspended glass skybridges.',
  ),
  place(
    'tokyoIntlForumB1',
    -6,
    -102,
    222,
    'rail',
    '东京国际论坛 B1 大厅・有乐町连廊',
    'Tokyo International Forum B1 & Yurakucho Link',
    '東京国際フォーラム B1F・有楽町駅方面',
    '直连丸之内地下艺术走廊与京叶地下丸之内口的 B1 玻璃大厅底层空间，向南衔接 JR/Metro 有乐町站（Y18）。',
    'B1 concourse linking Marunouchi Art Road and Keiyo UG Marunouchi Gate south toward JR & Metro Yurakucho Station (Y18).',
  ),
]
