import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Phase 10: Tokyo Metro 6-Station Underground Mega-Interchange Network (strictly public paid: false!)
// 1. Otemachi 5-Line Mega-Hub (B1 y = -6: M18 Marunouchi, T09 Tozai, C11 Chiyoda, Z08 Hanzomon, I09 Toei Mita)
//    + 1F Otemachi Tower "Otemachi Forest (大手町の森)" Forecourt & Hinomaru Marunouchi Shuttle Bus Stop!
// 2. Nijubashimae <Marunouchi> Station (C10 Chiyoda Line) & Marunouchi Brick Square B1 Artery
//    closing the 526 m continuous Marunouchi West underground corridor (Otemachi -> OAZO -> Shin-Maru ->
//    Gyoko -> Maru Bldg -> Nijubashimae C10 -> Brick Square B1 -> Tokyo Intl Forum B1 -> Yurakucho Y18)!
// 3. Tokyo Metro / Toei Yurakucho Station (Y18 Yurakucho / I08 Mita) B1 Concourse south of International Forum
// 4. Yaesu East B1 Metro Gateways: Nihombashi (G11/T10/A13) north of TOFROM & Kyobashi (G10) south of Midtown!

export const METRO_INTERCHANGE_BOUNDS = {
  otemachiB1: { y: -6, x0: -194, x1: -142, z0: -246, z1: -184 },
  otemachiForest1f: { y: 0, x0: -194, x1: -142, z0: -222, z1: -184 },
  nijubashimaeB1: { y: -6, x0: -188, x1: -158, z0: 88, z1: 186 },
  brickSquareB1Link: { y: -6, x0: -188, x1: -136, z0: 186, z1: 206 },
  yurakuchoB1: { y: -6, x0: -136, x1: -86, z0: 246, z1: 278 },
  nihombashiB1: { y: -6, x0: 314, x1: 370, z0: -114, z1: -78 },
  kyobashiB1: { y: -6, x0: 314, x1: 370, z0: 80, z1: 118 },
} as const

export const metroInterchangeAreas: Area[] = [
  // 1. Otemachi 5-Line B1 Grand Concourse & 1F Otemachi Forest Forecourt
  { ...METRO_INTERCHANGE_BOUNDS.otemachiB1, style: 'underground', paid: false },
  { ...METRO_INTERCHANGE_BOUNDS.otemachiForest1f, style: 'square', paid: false },
  // 2. Nijubashimae (C10) & Brick Square B1 Continuous Marunouchi West Artery
  { ...METRO_INTERCHANGE_BOUNDS.nijubashimaeB1, style: 'underground', paid: false },
  { ...METRO_INTERCHANGE_BOUNDS.brickSquareB1Link, style: 'underground', paid: false },
  // 3. Yurakucho (Y18 / I08) B1 Concourse south of Tokyo International Forum
  { ...METRO_INTERCHANGE_BOUNDS.yurakuchoB1, style: 'underground', paid: false },
  // 4. Nihombashi (G11/T10/A13) & Kyobashi (G10) East Yaesu B1 Gateways
  { ...METRO_INTERCHANGE_BOUNDS.nihombashiB1, style: 'underground', paid: false },
  { ...METRO_INTERCHANGE_BOUNDS.kyobashiB1, style: 'underground', paid: false },
]

// Non-passable Tokyo Metro / Toei Subway ticket-gate islands (per non-JR metro convention!)
export const METRO_GATE_ISLANDS: readonly (Rect & {
  readonly id: string
  readonly station: 'otemachi-north' | 'otemachi-west' | 'nijubashimae' | 'yurakucho' | 'nihombashi' | 'kyobashi'
})[] = [
  // Otemachi Tozai/Hanzomon/Mita North Gate Island
  { id: 'otemachi-north', station: 'otemachi-north', y: -6, x0: -180, z0: -242, x1: -156, z1: -232, height: 3.7 },
  // Otemachi Marunouchi/Chiyoda West Gate Island
  { id: 'otemachi-west', station: 'otemachi-west', y: -6, x0: -192, z0: -220, x1: -180, z1: -198, height: 3.7 },
  // Nijubashimae <Marunouchi> Chiyoda Line C10 West Gate Island
  { id: 'nijubashimae', station: 'nijubashimae', y: -6, x0: -186, z0: 118, x1: -176, z1: 142, height: 3.7 },
  // Yurakucho Line Y18 / Mita Line I08 South Gate Island
  { id: 'yurakucho', station: 'yurakucho', y: -6, x0: -124, z0: 266, x1: -98, z1: 276, height: 3.7 },
  // Nihombashi Ginza/Tozai/Asakusa East Gate Island
  { id: 'nihombashi', station: 'nihombashi', y: -6, x0: 350, z0: -110, x1: 366, z1: -88, height: 3.7 },
  // Kyobashi Ginza Line G10 East Gate Island
  { id: 'kyobashi', station: 'kyobashi', y: -6, x0: 350, z0: 90, x1: 366, z1: 112, height: 3.7 },
]

export const metroInterchangeObstacles: Rect[] = METRO_GATE_ISLANDS.map(({ y, x0, z0, x1, z1, height }) => ({
  y,
  x0,
  z0,
  x1,
  z1,
  height,
}))

// 1F Otemachi Forest (大手町の森) urban woodland planters + Hinomaru Marunouchi Shuttle Bus Stop Totem
export const OTEMACHI_FOREST_PLANTERS: readonly Rect[] = [
  { y: 0, x0: -184, x1: -166, z0: -216, z1: -206, height: 0.54 },
  { y: 0, x0: -184, x1: -166, z0: -198, z1: -190, height: 0.54 },
]

export const OTEMACHI_SHUTTLE_STOP = {
  y: 0,
  x: -190.5,
  z: -198,
  w: 0.66,
  d: 0.96,
  h: 2.35,
} as const

export const metroInterchangeFixtures: Rect[] = [
  ...OTEMACHI_FOREST_PLANTERS.map((p) => ({ ...p })),
  {
    y: 0,
    x0: OTEMACHI_SHUTTLE_STOP.x - OTEMACHI_SHUTTLE_STOP.w / 2,
    x1: OTEMACHI_SHUTTLE_STOP.x + OTEMACHI_SHUTTLE_STOP.w / 2,
    z0: OTEMACHI_SHUTTLE_STOP.z - OTEMACHI_SHUTTLE_STOP.d / 2,
    z1: OTEMACHI_SHUTTLE_STOP.z + OTEMACHI_SHUTTLE_STOP.d / 2,
    height: OTEMACHI_SHUTTLE_STOP.h,
  },
]

export const metroInterchangeSeats: Seat[] = []

export const metroInterchangeBenches: readonly {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  // 1F Otemachi Forest wooden grove benches
  { id: 'otemachiForestN', y: 0, x: -175, z: -205.1, yaw: 0 },
  { id: 'otemachiForestS', y: 0, x: -175, z: -198.9, yaw: Math.PI },
  // B1 Otemachi 5-Line Hub concourse rest bench
  { id: 'otemachiB1Wait', y: -6, x: -166, z: -214, yaw: Math.PI },
  // B1 Nijubashimae C10 & Yurakucho Y18 concourse benches
  { id: 'nijubashimaeWait', y: -6, x: -161.2, z: 130, yaw: -Math.PI / 2 },
  { id: 'yurakuchoWait', y: -6, x: -91, z: 262, yaw: -Math.PI / 2 },
  // B1 Nihombashi & Kyobashi East Yaesu benches
  { id: 'nihombashiWait', y: -6, x: 320, z: -98, yaw: Math.PI / 2 },
]

for (const bench of metroInterchangeBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  metroInterchangeFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    metroInterchangeSeats.push(chair(site, `metro:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// Public B1 <-> 1F Mixed Escalator + Stair ascending from Otemachi 5-Line Hub directly into Otemachi Forest 1F!
export const metroInterchangeRamps: Ramp[] = [makeRamp(-6, -152, -196, -152, -208.5, 2.4, 6, 'mixed')]

export const metroInterchangeLanes: Lane[] = [
  // Otemachi B1 5-Line Concourse & 1F Otemachi Forest
  [-6, -166, -226, -166, -184, 14],
  [-6, -176, -226, -148, -226, 10],
  [0, -160, -218, -160, -186, 10],
  // Nijubashimae C10 -> Brick Square B1 -> Forum B1 -> Yurakucho Y18
  [-6, -168, 92, -168, 196, 16],
  [-6, -180, 196, -136, 196, 10],
  [-6, -110, 246, -110, 260, 10],
  // Nihombashi G11/T10 & Kyobashi G10 B1 Gateways
  [-6, 330, -108, 330, -78, 10],
  [-6, 330, 80, 330, 112, 10],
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

export const metroInterchangePlaces: Place[] = [
  place(
    'otemachiMegaHubB1',
    -6,
    -166,
    -224,
    'rail',
    '东京 Metro 大手町站五线枢纽（B1 检票大厅）',
    'Tokyo Metro Otemachi 5-Line Hub (B1 Concourse)',
    '大手町駅（M18・T09・C11・Z08・I09）',
    '日本最大地下换乘枢纽之一的大手町站 B1 公共检票大厅，汇集丸之内线（M18）、东西线（T09）、千代田线（C11）、半藏门线（Z08）与都营三田线（I09），北接大手町之森。',
    'Grand B1 concourse of Tokyo’s iconic 5-line Otemachi interchange linking Marunouchi (M18), Tozai (T09), Chiyoda (C11), Hanzomon (Z08), and Toei Mita (I09) lines.',
  ),
  place(
    'otemachiForest1f',
    0,
    -175,
    -202,
    'view',
    '大手町之森・大手町大厦 1F 广场',
    'Otemachi Forest & The Otemachi Tower Plaza',
    '大手町の森・大手町タワー',
    '丸之内北端被桦木与榉树环抱的都市森林广场，设有日之丸「丸之内免费巡回巴士」大手町塔站牌与木质林间座椅。',
    'Lush urban woodland plaza at The Otemachi Tower featuring birch and zelkova groves, timber benches, and the crimson Hinomaru Marunouchi Shuttle bus stop.',
  ),
  place(
    'nijubashimaeC10B1',
    -6,
    -168,
    130,
    'rail',
    '东京 Metro 二重桥前〈丸之内〉站（C10 地下连廊）',
    'Tokyo Metro Nijubashimae <Marunouchi> (C10 B1)',
    '二重橋前〈丸の内〉駅（C10 千代田線）',
    '贯通丸大厦与三菱一号馆 Brick Square 的丸之内西侧地下大动脉，正对东京 Metro 千代田线二重桥前（C10）检票口。',
    'Emerald-accented Chiyoda Line (C10) underground concourse seamlessly connecting Marunouchi Building south into Brick Square and International Forum.',
  ),
  place(
    'yurakuchoMetroB1',
    -6,
    -110,
    258,
    'rail',
    '东京 Metro 有乐町站（Y18・I08 地下大厅）',
    'Tokyo Metro Yurakucho Station (Y18 / I08 B1)',
    '有楽町駅（Y18 有楽町線・I08 三田線）',
    '紧邻东京国际论坛 B1 南侧的东京 Metro 有乐町线（Y18）与都营三田线日比谷/有乐町换乘检票大厅，可全天候地下步行直通东京站与大手町。',
    'Gold-accented Yurakucho Line (Y18) and Toei Mita Line (I08) underground concourse directly south of Tokyo International Forum.',
  ),
  place(
    'nihombashiMetroB1',
    -6,
    330,
    -96,
    'rail',
    '东京 Metro・都营 日本桥站（G11・T10・A13 地下口）',
    'Tokyo Metro / Toei Nihombashi Station (G11/T10/A13)',
    '日本橋駅（G11 銀座線・T10 東西線・A13 浅草線）',
    '自 TOFROM YAESU 与八重洲地下街向东北延伸的日本桥站地下直连大厅，换乘银座线（G11）、东西线（T10）与浅草线（A13）。',
    'Northeastern Yaechika underground gateway connecting TOFROM YAESU directly to Ginza (G11), Tozai (T10), and Toei Asakusa (A13) lines at Nihombashi.',
  ),
  place(
    'kyobashiMetroB1',
    -6,
    330,
    98,
    'rail',
    '东京 Metro 京桥站（G10 银座线地下口）',
    'Tokyo Metro Kyobashi Station (G10 Ginza Line B1)',
    '京橋駅（G10 銀座線・明治屋方面）',
    '自东京中城八重洲向南直连银座线京桥站（G10）的暖砖风格地下连廊与检票口，直通明治屋与银座一丁目方向。',
    'Warm brick-trimmed southern Yaechika underground concourse linking Tokyo Midtown Yaesu directly to Ginza Line Kyobashi Station (G10).',
  ),
]
