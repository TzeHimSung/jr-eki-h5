import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { midoBank } from '../districts/north/carillonLayout.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// Car #3 (i = 2, east-center bay) of the 4-car North Gate Building
// Midosuji-side elevator bank (御堂筋側 エレベーター) facing south onto
// Carillon Plaza 2F, Midosuji North 1F, B1 North Underground Concourse,
// B2 LUCUA Barchica east end, carved 3F–9F LUCUA East elevator lobbies
// opening west into LUCUA East (x <= 115.8), and the 10F L-shaped Carillon
// hall opening west onto 10F LUCUA Dining East promenade at z ∈ [-63.3, -60.5].
export const carillonLiftX = midoBank.x0 + ((midoBank.x1 - midoBank.x0) * 2.5) / 4
export const carillonLiftDepth = 3.9
export const carillonLiftZ = midoBank.z1 - carillonLiftDepth / 2

// Exact carved 3F–9F elevator hall pocket opening West (-X) at x = 115.6 into LUCUA East
export const CARILLON_UPPER_LOBBY_BOUNDS = {
  x0: 115.6,
  x1: 124.4,
  z0: -75.7,
  z1: -71.5,
} as const

export const CARILLON_UPPER_SHAFT_BOX = {
  x0: 115.6,
  x1: 124.4,
  z0: -79.6,
  z1: -75.7,
} as const

// Exact carved 10F Carillon elevator hall (x1 capped <= 124.12 west of pink LUCUA sign)
// opening West (-X) through the split x = 116.16 doorway at z ∈ [-63.3, -60.5].
export const CARILLON_10F_HALL_BOUNDS = {
  x0: 116.16,
  x1: 123.94,
  z0: -75.7,
  z1: -60.5,
} as const

export const CARILLON_10F_SHAFT_BOX = {
  x0: 116.16,
  x1: 124.08,
  z0: -79.6,
  z1: -75.7,
} as const

export const CARILLON_10F_PORTAL_Z = {
  z0: -63.3,
  z1: -60.5,
} as const

export const carillonLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: carillonLiftX,
  z: carillonLiftZ,
  offset: 0,
  levels: [-12, -6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33, 39],
  numbers: [-2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  shaft: { yaw: 0, width: 2.74, depth: carillonLiftDepth, approach: 1.54, sides: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  name: { 'zh-CN': '御堂筋侧钟琴电梯', en: 'Midosuji-side Carillon Lift' },
  stops: [
    { 'zh-CN': '地下二层 · LUCUA バルチカ', en: 'B2 · LUCUA Barchica' },
    { 'zh-CN': '北地下通道 · 御堂筋线梅田站北口', en: 'North Underground · Midosuji Line North Gate' },
    { 'zh-CN': '御堂筋北口 · LUCUA 东馆 1F', en: 'Midosuji North Gate · LUCUA East 1F' },
    { 'zh-CN': '钟琴广场 · LUCUA 2F', en: 'Carillon Plaza · LUCUA 2F' },
    { 'zh-CN': 'LUCUA 东馆 3F · 御堂筋侧', en: 'LUCUA East 3F · Midosuji Side' },
    { 'zh-CN': 'LUCUA 东馆 4F · 御堂筋侧', en: 'LUCUA East 4F · Midosuji Side' },
    { 'zh-CN': 'LUCUA 东馆 5F · 御堂筋侧', en: 'LUCUA East 5F · Midosuji Side' },
    { 'zh-CN': 'LUCUA 东馆 6F · 御堂筋侧', en: 'LUCUA East 6F · Midosuji Side' },
    { 'zh-CN': 'LUCUA 东馆 7F · 御堂筋侧', en: 'LUCUA East 7F · Midosuji Side' },
    { 'zh-CN': 'LUCUA 东馆 8F · 御堂筋侧', en: 'LUCUA East 8F · Midosuji Side' },
    { 'zh-CN': 'LUCUA 东馆 9F · 御堂筋侧', en: 'LUCUA East 9F · Midosuji Side' },
    { 'zh-CN': 'LUCUA 餐饮层 10F · 御堂筋侧', en: 'LUCUA Dining 10F · Midosuji Side' },
  ],
}

export const carillonLiftPlan = floorplan()
const g = carillonLiftPlan.at()

// 2F (y = 6) already carries the full 4-car midoBank collision block in
// carillonLayout.ts. Keep 1F core block and B2/B1 shaft seals untouched.
g.block(
  0,
  (midoBank.x0 + midoBank.x1) / 2,
  (midoBank.z0 + midoBank.z1) / 2,
  midoBank.x1 - midoBank.x0,
  midoBank.z1 - midoBank.z0,
  0,
  5.1,
)
for (const y of [-12, -6]) {
  g.block(
    y,
    carillonLift.x,
    carillonLift.z,
    carillonLift.shaft.width,
    carillonLift.shaft.depth,
    0,
    4.34,
  )
}
// 3F–9F carved elevator hall floors (opening West at x = 115.6 into LUCUA East)
// and matching 3-car upper shaft collision blocks immediately north of the lobby.
for (const y of [12, 15, 18, 22, 26, 29.5, 33]) {
  const h = y <= 15 ? 2.74 : y === 18 ? 3.54 : y === 22 ? 3.26 : y <= 29.5 ? 3.2 : 5.56
  g.floor(
    y,
    CARILLON_UPPER_LOBBY_BOUNDS.x0,
    CARILLON_UPPER_LOBBY_BOUNDS.z0,
    CARILLON_UPPER_LOBBY_BOUNDS.x1,
    CARILLON_UPPER_LOBBY_BOUNDS.z1,
    'gallery',
  )
  g.block(
    y,
    (CARILLON_UPPER_SHAFT_BOX.x0 + CARILLON_UPPER_SHAFT_BOX.x1) / 2,
    (CARILLON_UPPER_SHAFT_BOX.z0 + CARILLON_UPPER_SHAFT_BOX.z1) / 2,
    CARILLON_UPPER_SHAFT_BOX.x1 - CARILLON_UPPER_SHAFT_BOX.x0,
    CARILLON_UPPER_SHAFT_BOX.z1 - CARILLON_UPPER_SHAFT_BOX.z0,
    0,
    h,
  )
}
// 10F bright L-shaped Carillon elevator hall opening West onto 10F East Dining
// promenade through z ∈ [-63.3, -60.5], capped east at x1 <= 124.12.
g.floor(
  39,
  CARILLON_10F_HALL_BOUNDS.x0,
  CARILLON_10F_HALL_BOUNDS.z0,
  CARILLON_10F_HALL_BOUNDS.x1,
  CARILLON_10F_HALL_BOUNDS.z1,
  'gallery',
)
g.floor(39, 115.9, CARILLON_10F_PORTAL_Z.z0, 116.3, CARILLON_10F_PORTAL_Z.z1, 'gallery')
g.block(
  39,
  (CARILLON_10F_SHAFT_BOX.x0 + CARILLON_10F_SHAFT_BOX.x1) / 2,
  (CARILLON_10F_SHAFT_BOX.z0 + CARILLON_10F_SHAFT_BOX.z1) / 2,
  CARILLON_10F_SHAFT_BOX.x1 - CARILLON_10F_SHAFT_BOX.x0,
  CARILLON_10F_SHAFT_BOX.z1 - CARILLON_10F_SHAFT_BOX.z0,
  0,
  4.18,
)
// 10F hall east & south enclosure walls (west wall is provided by northRoofLayout upperEdges split at z∈[-63.3,-60.5])
g.block(39, (123.94 + 124.12) / 2, (-75.7 + -60.48) / 2, 0.18, 15.22, 0, 4.18)
g.block(39, (116.16 + 124.12) / 2, (-60.5 + -60.38) / 2, 7.96, 0.12, 0, 4.18)

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-12]: [
    'carillonLiftB2',
    '御堂筋侧电梯 B2',
    'Midosuji-side Lift · B2',
    'ノースゲートビルディング 御堂筋側エレベーター B2',
    'LUCUA バルチカ（Barchica）东端尽头的御堂筋侧电梯厅，可无障碍直上 B1 御堂筋线梅田站北口、1F 御堂筋北口、2F 钟琴广场及 LUCUA 东馆 3F–10F。',
    'B2 lobby of the Midosuji-side elevator bank at the east end of LUCUA Barchica, serving B1 Midosuji Line North Gate, 1F Midosuji North, 2F Carillon Plaza and LUCUA East 3F-10F.',
  ],
  [-6]: [
    'carillonLiftB1',
    '御堂筋侧电梯 B1',
    'Midosuji-side Lift · B1',
    'ノースゲートビルディング 御堂筋側エレベーター B1',
    '北地下通道北侧的御堂筋侧电梯口，邻近御堂筋线梅田站北改札与 LINKS B1，无障碍直达 1F 御堂筋北口、2F 钟琴广场及 LUCUA 东馆 3F–10F。',
    'B1 lobby of the Midosuji-side elevator bank near Midosuji Line North Gate and LINKS B1, serving 1F Midosuji North, 2F Carillon Plaza and LUCUA East 3F-10F.',
  ],
  0: [
    'carillonLift1',
    '御堂筋侧电梯 1F',
    'Midosuji-side Lift · 1F',
    'ノースゲートビルディング 御堂筋側エレベーター 1F',
    'LUCUA 东馆一楼与 JR 御堂筋北口之间的四联电梯厅，无障碍直达 B2–B1 地下层、2F 钟琴广场与 LUCUA 东馆 3F–10F。',
    '1F four-car elevator lobby between LUCUA East 1F and JR Midosuji North Gate, serving B2-B1 Underground, 2F Carillon Plaza and LUCUA East 3F-10F.',
  ],
  6: [
    'carillonLift2',
    '御堂筋侧电梯 2F',
    'Midosuji-side Lift · 2F',
    'ノースゲートビルディング 御堂筋側エレベーター 2F',
    '钟琴广场西侧、星巴克茶饮店正对面的御堂筋侧电梯，可无障碍直达 B2–1F 与 LUCUA 东馆 3F–10F。',
    '2F Carillon Plaza elevator bank opposite Starbucks Tea & Cafe, serving B2-1F and LUCUA East 3F-10F.',
  ],
  12: [
    'carillonLift3',
    '御堂筋侧电梯 3F',
    'Midosuji-side Lift · 3F',
    'ノースゲートビルディング 御堂筋側エレベーター 3F',
    'LUCUA 东馆三层东北角（JOURNAL STANDARD 旁）的御堂筋侧电梯厅，向西直通三层商铺廊道，可无障碍直达 B2–2F 及 4F–10F。',
    '3F Midosuji-side elevator lobby at the northeast corner of LUCUA East beside JOURNAL STANDARD, opening west into the 3F shopping corridor and serving B2-10F.',
  ],
  15: [
    'carillonLift4',
    '御堂筋侧电梯 4F',
    'Midosuji-side Lift · 4F',
    'ノースゲートビルディング 御堂筋側エレベーター 4F',
    'LUCUA 东馆四层东北角（EDIFICE 旁）的御堂筋侧电梯厅，向西直通四层女装与精品廊道，可无障碍往返 B2–10F。',
    '4F Midosuji-side elevator lobby at the northeast corner of LUCUA East beside EDIFICE, opening west into the 4F retail gallery and serving B2-10F.',
  ],
  18: [
    'carillonLift5',
    '御堂筋侧电梯 5F',
    'Midosuji-side Lift · 5F',
    'ノースゲートビルディング 御堂筋側エレベーター 5F',
    'LUCUA 东馆五层东北角（DIESEL 旁）的御堂筋侧电梯厅，向西连接五层潮流廊道与时空广场入口，可无障碍直达 B2–10F。',
    '5F Midosuji-side elevator lobby at the northeast corner of LUCUA East beside DIESEL, connecting west to the 5F fashion concourse and Toki-no-Hiroba, serving B2-10F.',
  ],
  22: [
    'carillonLift6',
    '御堂筋侧电梯 6F',
    'Midosuji-side Lift · 6F',
    'ノースゲートビルディング 御堂筋側エレベーター 6F',
    'LUCUA 东馆六层东北角的御堂筋侧电梯厅，向西步入六层潮流与杂货廊道，可无障碍往返 B2–10F。',
    '6F Midosuji-side elevator lobby at the northeast corner of LUCUA East opening west into the 6F fashion and lifestyle concourse, serving B2-10F.',
  ],
  26: [
    'carillonLift7',
    '御堂筋侧电梯 7F',
    'Midosuji-side Lift · 7F',
    'ノースゲートビルディング 御堂筋側エレベーター 7F',
    'LUCUA 东馆七层东北角（SALOMON 与男装区旁）的御堂筋侧电梯厅，向西直通七层廊道与中庭连廊，可无障碍直达 B2–10F。',
    '7F Midosuji-side elevator lobby at the northeast corner of LUCUA East near SALOMON and menswear, opening west into the 7F concourse and serving B2-10F.',
  ],
  29.5: [
    'carillonLift8',
    '御堂筋侧电梯 8F',
    'Midosuji-side Lift · 8F',
    'ノースゲートビルディング 御堂筋側エレベーター 8F',
    'LUCUA 东馆八层东北角（Francfranc 与生活杂货区旁）的御堂筋侧电梯厅，向西步入无印良品与橡子共和国楼层，服务 B2–10F。',
    '8F Midosuji-side elevator lobby at the northeast corner of LUCUA East beside Francfranc, opening west to the MUJI and lifestyle floor and serving B2-10F.',
  ],
  33: [
    'carillonLift9',
    '御堂筋侧电梯 9F',
    'Midosuji-side Lift · 9F',
    'ノースゲートビルディング 御堂筋側エレベーター 9F',
    'LUCUA 东馆九层东北角（LUCUA Osaka LOFT 与 baseyard tokyo 同层）的挑高电梯厅，可无障碍直达 B2–10F。',
    '9F Midosuji-side elevator lobby at the northeast corner of LUCUA East on the loft-ceiling floor of LUCUA Osaka LOFT and baseyard tokyo, serving B2-10F.',
  ],
  39: [
    'carillonLift10',
    '御堂筋侧电梯 10F',
    'Midosuji-side Lift · 10F',
    'ノースゲートビルディング 御堂筋側エレベーター 10F',
    'LUCUA 餐饮层 10F 东端的御堂筋侧钟琴电梯厅，向南转西直通十层东侧餐饮大道，可无障碍直达 B2–9F 各楼层。',
    '10F Midosuji-side Carillon elevator hall at the east end of LUCUA Dining, turning west onto the 10F East Dining promenade and serving B2-10F.',
  ],
}

for (const y of carillonLift.levels) {
  const p = landing(carillonLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(carillonLift.numbers[carillonLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
