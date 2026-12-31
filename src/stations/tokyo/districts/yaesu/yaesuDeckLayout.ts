import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Canonical bounds for Yaesu GrandRoof 2F Pedestrian Deck, GranRoof Garden & Daimaru Tokyo Concourse Interface.
// All zones sit strictly on the public East side (x >= 185.5), well clear of paid Shinkansen Track 18-19 (x <= 181).
export const GRANDROOF_DECK = {
  y: 6,
  x0: 185.5,
  x1: 207.5,
  z0: -118,
  z1: 118,
} as const

export const yaesuDeckAreas: Area[] = [
  // 236 m Walkable GrandRoof 2F Pedestrian Deck directly beneath Helmut Jahn's 234 m PTFE Sail
  {
    y: GRANDROOF_DECK.y,
    x0: GRANDROOF_DECK.x0,
    z0: GRANDROOF_DECK.z0,
    x1: GRANDROOF_DECK.x1,
    z1: GRANDROOF_DECK.z1,
    style: 'deck',
    paid: false,
  },
]

export const yaesuDeckObstacles: Rect[] = []
export const yaesuDeckFixtures: Rect[] = []
export const yaesuDeckSeats: Seat[] = []

function addPlanterAndBench(id: string, x: number, z: number, faceEast: boolean) {
  // Raised GranRoof Garden landscaped timber-and-stone planter (3.0 x 7.2 m)
  yaesuDeckFixtures.push({
    y: 6,
    x0: x - 1.5,
    x1: x + 1.5,
    z0: z - 3.6,
    z1: z + 3.6,
    height: 1.05,
  })
  // Integrated cedar bench flush along the outer promenade face of the planter
  const dir = faceEast ? 1 : -1
  const benchX = x + dir * 1.78
  yaesuDeckFixtures.push({
    y: 6,
    x0: benchX - 0.28,
    x1: benchX + 0.28,
    z0: z - 2.4,
    z1: z + 2.4,
    height: 0.46,
  })
  const site = { x: benchX, z, yaw: faceEast ? Math.PI / 2 : -Math.PI / 2 }
  for (const [idx, dz] of [-1.4, 0, 1.4].entries()) {
    yaesuDeckSeats.push(chair(site, `granroof:${id}:${idx}`, 6, dz, 0, 0, 0.46, dz, 0.92))
  }
}

// 4 GranRoof Garden landscaped planter terraces + sit-down viewing benches along the 2F deck
export const grandRoofPlanters: readonly {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly faceEast: boolean
}[] = [
  { id: 'north', x: 194.5, z: -96, faceEast: true },
  { id: 'centerNorth', x: 194.5, z: -4, faceEast: true },
  { id: 'centerSouth', x: 194.5, z: 46, faceEast: true },
  { id: 'south', x: 194.5, z: 96, faceEast: true },
]

for (const p of grandRoofPlanters) {
  addPlanterAndBench(p.id, p.x, p.z, p.faceEast)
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

// 3 Public 1F <-> 2F GrandRoof Escalator + Stair Banks along x = 202.2
// Cleanly clear of 1F Yaesu Gates (x = 184), B1<->1F ramps (x = 195), and yaesuCentralLift (196, -18).
export const yaesuDeckRamps: Ramp[] = [
  // North GrandRoof bank (Daimaru Tokyo 1F <-> 2F GrandRoof North)
  makeRamp(0, 202.2, -62, 202.2, -74.5, 2.6, 6, 'mixed'),
  // Central GrandRoof bank (Yaesu Central <-> 2F GrandRoof Deck Center)
  makeRamp(0, 202.2, -32, 202.2, -44.5, 2.6, 6, 'mixed'),
  // South GrandRoof bank (Yaesu South <-> 2F GrandRoof South Garden & GranTokyo South)
  makeRamp(0, 202.2, 62, 202.2, 74.5, 2.6, 6, 'mixed'),
]

export const yaesuDeckLanes: Lane[] = [
  [6, 189.2, -110, 189.2, 110, 22],
  [6, 205.8, -110, 205.8, 110, 14],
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

export const yaesuDeckPlaces: Place[] = [
  place(
    'grandRoofDeck',
    6,
    189.5,
    0,
    'view',
    '八重洲 GrandRoof 2F 步行甲板',
    'Yaesu GrandRoof 2F Pedestrian Deck',
    'グランルーフ 2F ペデストリアンデッキ',
    '全长 234 米白色光之帆膜结构下的 2F 空中步廊，东望外堀通、2026 新开业 TOFROM YAESU、东京中城八重洲与在建 YAESU CORE。',
    '234 m elevated promenade beneath the translucent white GrandRoof sail overlooking Sotobori-dori, TOFROM YAESU, Midtown Yaesu, and YAESU CORE.',
  ),
  place(
    'grandRoofGardenNorth',
    6,
    189.5,
    -96,
    'view',
    'GranRoof 北花园露台',
    'GranRoof North Garden Terrace',
    'グランルーフガーデン（北）',
    '位于 2F 步行甲板北侧的阶梯绿植花园与木质休憩长椅，直连大丸东京店 2F 与 GranTokyo 北塔。',
    'Landscaped northern deck garden with timber seating overlooking Yaesu North and linking directly to Daimaru Tokyo 2F.',
  ),
  place(
    'grandRoofGardenSouth',
    6,
    189.5,
    96,
    'view',
    'GranRoof 南花园露台',
    'GranRoof South Garden Terrace',
    'グランルーフガーデン（南）',
    '2F 甲板南端的绿意休憩露台，可坐下远眺东京中城八重洲与八重洲二丁目在建工地，毗邻 GranTokyo 南塔。',
    'Southern landscaped terrace with seating overlooking Tokyo Midtown Yaesu and GranTokyo South Tower.',
  ),
  place(
    'daimaruTokyo1f',
    0,
    206,
    -116,
    'mall',
    '大丸东京店 1F 入口',
    'Daimaru Tokyo 1F Entrance',
    '大丸東京店 1F（八重洲北口）',
    '直结八重洲北口与 GranTokyo 北塔裙楼的大丸东京店 1F 旗舰入口，以和洋甜点与伴手礼闻名。',
    'Ground-floor Yaesu North flagship entrance of Daimaru Tokyo Department Store inside GranTokyo North Tower.',
  ),
  place(
    'daimaruTokyo2f',
    6,
    194,
    -113,
    'mall',
    '大丸东京店 2F 甲板直连口',
    'Daimaru Tokyo 2F Deck Portal',
    '大丸東京店 2F ペデストリアンデッキ連絡口',
    'GrandRoof 2F 步行甲板北端直通大丸东京店 2F 化妆品与国际精品区的室内外连廊入口。',
    'Direct 2F pedestrian deck portal entering Daimaru Tokyo’s 2F cosmetics and luxury boutiques.',
  ),
  place(
    'granTokyoSouth2f',
    6,
    194,
    113,
    'mall',
    'GranTokyo 南塔 2F 入口',
    'GranTokyo South Tower 2F Portal',
    'グラントウキョウサウスタワー 2F 入口',
    'GrandRoof 2F 步行甲板南端直通 GranTokyo 南塔办公大堂与商业层的空中门厅。',
    'Southern 2F pedestrian deck portal connecting into GranTokyo South Tower.',
  ),
]
