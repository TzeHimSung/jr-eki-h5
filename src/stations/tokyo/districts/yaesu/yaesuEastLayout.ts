import type { Area, DepartureBoard, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// East Yaesu Redevelopment (2026-12 Authentic State):
// - Walkable 1F Sotobori-dori Crosswalks & East Yaesu Grand Promenade (x: [214, 314])
// - 2026 TOFROM YAESU TOWER (B2 Bus Terminal Area A, B1 Waiting/Info, 1F Penetration Passageway, 2F Lounge)
// - Tokyo Midtown Yaesu (B2 Bus Terminal Area B, B1 Retail/Bus Lobby, 1F Galleria, 2F Yaesu Public)
// - YAESU CORE 2026-12 Under-Construction Frontage & Official Notice Board (south promenade)
export const YAESU_EAST_BOUNDS = {
  promenade1f: { x0: 296, x1: 314, z0: -108, z1: 128 },
  tofrom: { x0: 314, x1: 370, z0: -78, z1: -26 },
  midtown: { x0: 314, x1: 370, z0: 28, z1: 80 },
} as const

export const yaesuEastAreas: Area[] = [
  // 1F (y = 0): 3 Grand Signalized Pedestrian Crosswalks bridging Sotobori-dori from GrandRoof (x=214) to East Yaesu (x=296)
  { y: 0, x0: 214, z0: -62, x1: 296, z1: -46, style: 'square', paid: false },
  { y: 0, x0: 214, z0: -10, x1: 296, z1: 10, style: 'square', paid: false },
  { y: 0, x0: 214, z0: 46, x1: 296, z1: 62, style: 'square', paid: false },
  // 1F (y = 0): East Yaesu Boulevard Promenade fronting TOFROM YAESU, Tokyo Midtown Yaesu & YAESU CORE
  { y: 0, x0: 296, z0: -108, x1: 314, z1: 128, style: 'square', paid: false },

  // --- 2026 TOFROM YAESU TOWER & Bus Terminal Tokyo Yaesu Phase 2 (Area A) ---
  // B1 links directly west at x = 304, z in [-64, -48] to Yaechika North Cross!
  { y: -6, x0: 304, z0: -78, x1: 370, z1: -26, style: 'underground', paid: false },
  { y: -12, x0: 314, z0: -78, x1: 370, z1: -26, style: 'underground', paid: false },
  { y: 0, x0: 314, z0: -78, x1: 370, z1: -26, style: 'hall', paid: false },
  { y: 6, x0: 314, z0: -78, x1: 370, z1: -26, style: 'hall', paid: false },

  // --- Tokyo Midtown Yaesu & Bus Terminal Tokyo Yaesu Phase 1 (Area B) ---
  // B1 links directly west at x = 304, z in [48, 64] to Yaechika South Cross!
  { y: -6, x0: 304, z0: 28, x1: 370, z1: 80, style: 'underground', paid: false },
  { y: -12, x0: 314, z0: 28, x1: 370, z1: 80, style: 'underground', paid: false },
  { y: 0, x0: 314, z0: 28, x1: 370, z1: 80, style: 'hall', paid: false },
  { y: 6, x0: 314, z0: 28, x1: 370, z1: 80, style: 'hall', paid: false },
]

export const yaesuEastObstacles: Rect[] = [
  // B1 Bus Terminal Area A Ticket Counter & Tokyo Tourist Information Center Yaesu
  { y: -6, x0: 344, z0: -74, x1: 364, z1: -62, height: 3.6 },
  // B1 Bus Terminal Area B Ticket Desk & Midtown Yaesu B1 Retail Kiosk
  { y: -6, x0: 344, z0: 64, x1: 364, z1: 76, height: 3.6 },
  // B2 Bus Terminal Area A Slate Numbered Boarding Piers (Gates 1-6 along east boarding glass)
  { y: -12, x0: 358, z0: -69, x1: 362, z1: -65, height: 3.8 },
  { y: -12, x0: 358, z0: -54, x1: 362, z1: -50, height: 3.8 },
  { y: -12, x0: 358, z0: -39, x1: 362, z1: -35, height: 3.8 },
  // B2 Bus Terminal Area B Slate Numbered Boarding Piers (Gates 11-16 along east boarding glass)
  { y: -12, x0: 358, z0: 35, x1: 362, z1: 39, height: 3.8 },
  { y: -12, x0: 358, z0: 50, x1: 362, z1: 54, height: 3.8 },
  { y: -12, x0: 358, z0: 65, x1: 362, z1: 69, height: 3.8 },
  // 1F TOFROM YAESU & Midtown Yaesu Boutique Pavilions
  { y: 0, x0: 340, z0: -44, x1: 358, z1: -32, height: 3.8 },
  { y: 0, x0: 340, z0: 34, x1: 358, z1: 46, height: 3.8 },
]

export const yaesuEastFixtures: Rect[] = []
export const yaesuEastSeats: Seat[] = []

// Iconic Circular Cedar Bench & Illuminated Lightbox Island inside Midtown Yaesu 2F Yaesu Public (matching 1f_45f_midtown_yaesu_10.jpg!)
export const YAESU_PUBLIC_HUB = { y: 6, x0: 336, x1: 344, z0: 46, z1: 54, height: 3.4 } as const
yaesuEastFixtures.push({ ...YAESU_PUBLIC_HUB })

// Interactive Waiting & Lounge Benches across Bus Terminal Area A/B, TOFROM 1F/2F & Midtown Yaesu 2F
export const yaesuEastBenches: readonly {
  readonly id: string
  readonly y: number
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  // Bus Terminal Area A B1 & B2 Waiting Rows
  { id: 'btAreaAB1Wait', y: -6, x: 348, z: -48, yaw: Math.PI },
  { id: 'btAreaAB2Wait', y: -12, x: 345, z: -52, yaw: Math.PI / 2 },
  // Bus Terminal Area B B1 & B2 Waiting Rows
  { id: 'btAreaBB1Wait', y: -6, x: 348, z: 48, yaw: 0 },
  { id: 'btAreaBB2Wait', y: -12, x: 345, z: 52, yaw: Math.PI / 2 },
  // TOFROM YAESU 1F Penetration Passageway & 2F Sofa Lounge
  { id: 'tofrom1fLounge', y: 0, x: 338, z: -52, yaw: 0 },
  { id: 'tofrom2fSofa', y: 6, x: 326, z: -52, yaw: -Math.PI / 2 },
  // Tokyo Midtown Yaesu 2F Yaesu Public Seating
  { id: 'yaesuPublicNorth', y: 6, x: 340, z: 45.1, yaw: Math.PI },
  { id: 'yaesuPublicSouth', y: 6, x: 340, z: 54.9, yaw: 0 },
]

for (const bench of yaesuEastBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  yaesuEastFixtures.push({
    y: bench.y,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    yaesuEastSeats.push(chair(site, `yaesueast:${bench.id}:${idx}`, bench.y, u, 0, 0, 0.46, u, 0.94))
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

// 6 Public Escalator + Stair Banks connecting B2 <-> B1 <-> 1F <-> 2F inside TOFROM YAESU & Midtown Yaesu
export const yaesuEastRamps: Ramp[] = [
  // TOFROM YAESU & Bus Terminal Area A (z in [-78, -26])
  makeRamp(-12, 330, -68, 330, -55.5, 2.4, 6, 'mixed'),
  makeRamp(-6, 330, -44, 330, -31.5, 2.4, 6, 'mixed'),
  makeRamp(0, 354, -68, 354, -55.5, 2.4, 6, 'mixed'),
  // Tokyo Midtown Yaesu & Bus Terminal Area B (z in [28, 80])
  makeRamp(-12, 330, 68, 330, 55.5, 2.4, 6, 'mixed'),
  makeRamp(-6, 330, 44, 330, 31.5, 2.4, 6, 'mixed'),
  makeRamp(0, 354, 68, 354, 55.5, 2.4, 6, 'mixed'),
]

export const yaesuEastLanes: Lane[] = [
  // Sotobori-dori 1F Crosswalks & East Boulevard Promenade
  [0, 220, -54, 304, -54, 12],
  [0, 220, 0, 304, 0, 14],
  [0, 220, 54, 304, 54, 12],
  [0, 305, -100, 305, 118, 22],
  // TOFROM YAESU & Bus Terminal Area A
  [-6, 310, -54, 364, -54, 12],
  [-12, 340, -72, 340, -32, 12],
  [0, 320, -60, 364, -60, 12],
  [6, 324, -72, 324, -32, 10],
  // Tokyo Midtown Yaesu & Bus Terminal Area B
  [-6, 310, 54, 364, 54, 12],
  [-12, 340, 34, 340, 74, 12],
  [0, 320, 60, 364, 60, 12],
  [6, 324, 34, 324, 74, 12],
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

export const yaesuEastPlaces: Place[] = [
  place(
    'sotoboriPromenade',
    0,
    305,
    0,
    'view',
    '外堀通八重洲东侧大道',
    'Sotobori-dori East Yaesu Promenade',
    '外堀通り・八重洲東側プロムナード',
    '跨越外堀通连接 GrandRoof 与东侧再开发综合体的宽阔人行大道，北邻 2026 新开业 TOFROM YAESU，南接东京中城八重洲与在建 YAESU CORE。',
    'Grand pedestrian boulevard across Sotobori-dori linking GrandRoof with TOFROM YAESU, Tokyo Midtown Yaesu, and the YAESU CORE site.',
  ),
  place(
    'tofromYaesu1f',
    0,
    340,
    -60,
    'mall',
    'TOFROM YAESU 1F 贯通光墙通廊',
    'TOFROM YAESU 1F Penetration Passageway',
    'TOFROM YAESU 1F 貫通通路',
    '2026 年 9 月全新开业的八重洲一丁目东 51 层旗舰综合体 1F 公共通廊，以几何暖光饰面墙与折面镜面吊顶为标志。',
    'Newly opened September 2026 ground-floor public gallery inside TOFROM YAESU Tower featuring backlit patchwork relief walls and faceted ceilings.',
  ),
  place(
    'tofromYaesu2f',
    6,
    338,
    -52,
    'mall',
    'TOFROM YAESU 2F 樱花通露台休息区',
    'TOFROM YAESU 2F Terrace Lounge',
    'TOFROM YAESU 2F テラスラウンジ',
    '俯瞰外堀通与东京站 GrandRoof 的 2F 商业休息长廊，提供舒适沙发座椅与精品餐饮。',
    'Elevated 2F public lounge and dining gallery inside TOFROM YAESU overlooking Sotobori-dori and GrandRoof.',
  ),
  place(
    'busTerminalAreaAB1',
    -6,
    338,
    -56,
    'rail',
    '巴士总站东京八重洲 地下A区（B1 售票与旅游问讯）',
    'Bus Terminal Tokyo Yaesu Area A (B1 Ticketing & Info)',
    'バスターミナル東京八重洲 地下Aエリア（B1F）',
    '2026 年 3 月开业的第 2 期巴士总站 B1 候车与东京观光信息中心八重洲，直连八重洲地下街。',
    'Phase 2 underground bus concourse (opened March 2026) housing ticketing desks, Tokyo Tourist Info Center, and waiting lounge directly off Yaechika.',
  ),
  place(
    'busTerminalAreaAB2',
    -12,
    350,
    -52,
    'rail',
    '巴士总站东京八重洲 地下A区（B2 1–6 号乘车泊位）',
    'Bus Terminal Tokyo Yaesu Area A (B2 Gates 1–6)',
    'バスターミナル東京八重洲 地下Aエリア（B2F 1–6番）',
    'TOFROM YAESU 地下二层的全封闭玻璃幕墙高速巴士发车月台，开往成田机场、幕张、千叶及东北方向。',
    'Climate-controlled B2 express coach boarding concourse (Gates 1–6) under TOFROM YAESU serving Narita Airport, Chiba, and Tohoku.',
  ),
  place(
    'midtownYaesu1f',
    0,
    340,
    60,
    'mall',
    '东京中城八重洲 1F 商业中庭',
    'Tokyo Midtown Yaesu 1F Galleria',
    '東京ミッドタウン八重洲 1F ガレリア',
    '三井不动产 45 层复合超高层商业裙楼 1F 挑空入口大厅，汇聚日本匠心工艺品牌与精品咖啡。',
    'Refined 1F retail galleria of the 45-story Tokyo Midtown Yaesu showcasing Japanese craft boutiques and cafes.',
  ),
  place(
    'yaesuPublic2f',
    6,
    330,
    50,
    'mall',
    '东京中城八重洲 2F Yaesu Public',
    'Tokyo Midtown Yaesu 2F Yaesu Public',
    '東京ミッドタウン八重洲 2F ヤエスパブリック',
    '以纯白灯箱集群与环形木椅为地标的自由公共美食餐饮空间，透过全景幕墙可眺望东京站八重洲口。',
    'Vibrant 2F public food hall and social terrace famed for its glowing white Japanese lightbox cluster and panoramic views of Yaesu.',
  ),
  place(
    'busTerminalAreaBB1',
    -6,
    338,
    56,
    'rail',
    '巴士总站东京八重洲 地下B区（B1 候车大厅）',
    'Bus Terminal Tokyo Yaesu Area B (B1 Waiting Hall)',
    'バスターミナル東京八重洲 地下Bエリア（B1F）',
    '东京中城八重洲地下一层的第 1 期高速巴士总站候车与购票层，直连八重洲地下街。',
    'Phase 1 underground bus terminal B1 waiting hall and ticketing concourse beneath Tokyo Midtown Yaesu.',
  ),
  place(
    'busTerminalAreaBB2',
    -12,
    350,
    52,
    'rail',
    '巴士总站东京八重洲 地下B区（B2 11–16 号乘车泊位）',
    'Bus Terminal Tokyo Yaesu Area B (B2 Gates 11–16)',
    'バスターミナル東京八重洲 地下Bエリア（B2F 11–16番）',
    '全天候高速长途巴士发车大厅（11–16 号泊位），石材编号柱配蓝屏班次表，开往羽田机场、箱根、富士山与关西方向。',
    'B2 highway coach boarding concourse (Gates 11–16) with dark-slate numbered piers, live departure screens, and coaches for Haneda, Mt. Fuji, and Kansai.',
  ),
  place(
    'yaesuCoreSite',
    0,
    305,
    114,
    'view',
    'YAESU CORE（八重洲二丁目中地区・2026 施工现况）',
    'YAESU CORE (2026 Construction Site Frontage)',
    'YAESU CORE（八重洲二丁目中地区 建設現場）',
    '八重洲二丁目中地区 227 米 43 层再开发项目 2026 年 12 月在建实景，可见钢构塔吊、围挡与正式建筑计划公告牌（预计 2029 年竣工）。',
    'Authentic December 2026 active construction frontage of the 227 m / 43F YAESU CORE redevelopment (scheduled completion 2029).',
  ),
]

function formatBusClock(secFrom1818: number): string {
  const total = Math.floor(18 * 60 + 18 + secFrom1818 / 60) % (24 * 60)
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function busTerminalDepartures(
  placeItem: Place,
  time: number,
  locale: 'zh-CN' | 'en',
): DepartureBoard | undefined {
  if (placeItem.id === 'busTerminalAreaAB1' || placeItem.id === 'busTerminalAreaAB2') {
    const entries = [
      { gate: 'A-1', svc: 'TYO-NRT', zh: '成田机场（第1·2·3航站楼）', en: 'Narita Airport T1/T2/T3', min: 4, col: '#0077cc' },
      { gate: 'A-2', svc: '高速巴士', zh: '木更津・袖浦（经东京湾跨海公路）', en: 'Kisarazu / Aqua-Line Express', min: 9, col: '#008866' },
      { gate: 'A-4', svc: '高速巴士', zh: '幕张展览馆・海滨幕张', en: 'Makuhari Messe / Kaihimmakuhari', min: 14, col: '#1864aa' },
      { gate: 'A-6', svc: 'JR 高速', zh: '水户・仙台（东北高速）', en: 'Mito / Sendai Highway Express', min: 22, col: '#009944' },
    ]
    return {
      heading:
        locale === 'zh-CN'
          ? '巴士总站东京八重洲 地下 A 区 发车（TOFROM YAESU）'
          : 'Bus Terminal Tokyo Yaesu Area A Departures',
      rows: entries.map((e) => ({
        track: e.gate,
        service: e.svc,
        destination: locale === 'zh-CN' ? e.zh : e.en,
        time: formatBusClock(time + e.min * 60),
        color: e.col,
      })),
    }
  }
  if (placeItem.id === 'busTerminalAreaBB1' || placeItem.id === 'busTerminalAreaBB2') {
    const entries = [
      { gate: 'B-11', svc: 'JR 高速', zh: '河口湖・富士山（富士急直达）', en: 'Kawaguchiko / Mt. Fuji Express', min: 6, col: '#0072bc' },
      { gate: 'B-12', svc: '机场大巴', zh: '羽田机场（第1·2·3航站楼）', en: 'Haneda Airport T1/T2/T3', min: 10, col: '#e85d22' },
      { gate: 'B-14', svc: 'JR 东名', zh: '御殿场奥特莱斯・箱根桃源台', en: 'Gotemba Outlets / Hakone', min: 17, col: '#00805a' },
      { gate: 'B-16', svc: 'Dream', zh: '京都・大阪（Grand Dream 号）', en: 'Kyoto / Osaka (Grand Dream)', min: 28, col: '#c9252f' },
    ]
    return {
      heading:
        locale === 'zh-CN'
          ? '巴士总站东京八重洲 地下 B 区 发车（东京中城八重洲）'
          : 'Bus Terminal Tokyo Yaesu Area B Departures',
      rows: entries.map((e) => ({
        track: e.gate,
        service: e.svc,
        destination: locale === 'zh-CN' ? e.zh : e.en,
        time: formatBusClock(time + e.min * 60),
        color: e.col,
      })),
    }
  }
  return undefined
}
