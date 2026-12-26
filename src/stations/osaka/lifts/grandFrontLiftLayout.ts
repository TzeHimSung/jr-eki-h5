import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import {
  GFO_LIFT_SHAFTS,
  GFO_SLAB_METRICS,
  gfoWingToWorld,
  northWing,
  southWing,
} from '../districts/umekita/gfoCoreLayout.ts'

// ============================================================================
// Pure-Node Layout Specification for Grand Front Osaka Public Elevator Banks
// (Phase 5B):
//   1. grandFrontSouthLift  : South West core (-33, -68), faces +u east, B1–9F
//   2. gfoSouthEastLift     : South East core (8.2, -70), faces -u west, B1–9F
//   3. grandFrontNorthLift  : North East Knowledge Plaza (12, -92), faces -u west, B1–6F, 9F (skip-stop across 7F–8F)
//   4. gfoNorthWestLift     : North West core (-42, -78), faces +u east, B1–6F
//   5. umekitaCellarLift    : Umekita Plaza world (-68.0, -129.5), faces -z north, B1–1F
//   6. interContinentalLift : North Tower C (-6, -160), faces -u west, 1F, 2F <-> 20F Express Shuttle
//
// Single source of truth: exact coordinates & dimensions imported from
// GFO_LIFT_SHAFTS and GFO_SLAB_METRICS in gfoCoreLayout.ts.
// ZERO Three.js / core/art.ts imports — loadable directly under Node
// `--experimental-strip-types`.
// ============================================================================

export type GrandFrontLift = LiftBank & { shaft: NonNullable<LiftBank['shaft']> }

const southWestSpec = GFO_LIFT_SHAFTS.grandFrontSouthLift
const southEastSpec = GFO_LIFT_SHAFTS.gfoSouthEastLift
const northEastSpec = GFO_LIFT_SHAFTS.grandFrontNorthLift
const northWestSpec = GFO_LIFT_SHAFTS.gfoNorthWestLift
const cellarSpec = GFO_LIFT_SHAFTS.umekitaCellarLift
const interConSpec = GFO_LIFT_SHAFTS.interContinentalLift

const [sx, sz] = gfoWingToWorld(southWestSpec.wing, southWestSpec.u, southWestSpec.v)
const [sex, sez] = gfoWingToWorld(southEastSpec.wing, southEastSpec.u, southEastSpec.v)
const [nx, nz] = gfoWingToWorld(northEastSpec.wing, northEastSpec.u, northEastSpec.v)
const [nwx, nwz] = gfoWingToWorld(northWestSpec.wing, northWestSpec.u, northWestSpec.v)
const [cx, cz] = gfoWingToWorld(cellarSpec.wing, cellarSpec.u, cellarSpec.v)
const [icx, icz] = gfoWingToWorld(interConSpec.wing, interConSpec.u, interConSpec.v)

export const grandFrontSouthYaw = southWing.yaw + southWestSpec.localYaw // faces +u (east)
export const gfoSouthEastYaw = southWing.yaw + southEastSpec.localYaw // faces -u (west)
export const grandFrontNorthYaw = northWing.yaw + northEastSpec.localYaw // faces -u (west into Knowledge Plaza)
export const gfoNorthWestYaw = northWing.yaw + northWestSpec.localYaw // faces +u (east into North West gallery)
export const umekitaCellarYaw = cellarSpec.localYaw // Math.PI, faces -z (north into Umekita Plaza / Cellar)
export const interContinentalYaw = northWing.yaw + interConSpec.localYaw // faces -u (west into Tower C / North hall)

const SLAB_BY_Y = new Map<number, (typeof GFO_SLAB_METRICS)[keyof typeof GFO_SLAB_METRICS]>(
  Object.values(GFO_SLAB_METRICS).map((m) => [m.y, m]),
)

// Story-adaptive collision/fixture block height derived from GFO_SLAB_METRICS
// so every shaft block stays strictly <= storyHeight - 0.14 (and <= ceilingY - y)
// and never collides across thin 3.0 m floors (3F/4F).
export function gfoLiftBlockHeight(y: number, isPlazaPavilion = false): number {
  if (isPlazaPavilion && y === 0) return 3.6
  if (y === 26 || y === 29.5) return 3.04
  if (y === 33) return 4.4
  if (y === 76) return 5.38
  const m = SLAB_BY_Y.get(y)
  if (!m || m.storyHeight === null) return 3.6
  const maxByStory = Number((m.storyHeight - 0.14).toFixed(2))
  if (m.ceilingY !== null) {
    const clearH = Number((m.ceilingY - m.y).toFixed(2))
    return Math.min(5.32, maxByStory, clearH)
  }
  return Math.min(5.32, maxByStory)
}

export const grandFrontSouthLift: GrandFrontLift = {
  x: sx,
  z: sz,
  offset: 0,
  levels: [-6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33],
  numbers: [-1, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  shaft: {
    yaw: grandFrontSouthYaw,
    width: southWestSpec.width,
    depth: southWestSpec.depth,
    approach: southWestSpec.approach,
    sides: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  name: { 'zh-CN': 'Grand Front 南馆电梯', en: 'Grand Front South Lift' },
  stops: [
    {
      'zh-CN': '南馆 B1 · りくろー陸カフェfika · KEYUCA · 梅北地下直连',
      en: 'South Building B1 · Rikuro Cafe fika · KEYUCA · Umekita Cellar',
    },
    {
      'zh-CN': '南馆一层 · AUX BACCHANALES · 银杏并木',
      en: 'South Building 1F · Shopping Gallery & Plaza',
    },
    {
      'zh-CN': '南馆二层 · 主廊 · 空中连桥',
      en: 'South Building 2F · Promenade & Skybridges',
    },
    {
      'zh-CN': '南馆三层 · 时尚精品 · 生活杂货',
      en: 'South Building 3F · Fashion & Lifestyle',
    },
    {
      'zh-CN': '南馆四层 · JINS · NOSE SHOP · 潮流选物',
      en: 'South Building 4F · JINS · NOSE SHOP · Select Shops',
    },
    {
      'zh-CN': '南馆五层 · THE NORTH FACE+ · Wishbone 连桥',
      en: 'South Building 5F · THE NORTH FACE+ · Wishbone Bridge',
    },
    {
      'zh-CN': '南馆六层 · 纪伊国屋书店 · 伊东屋 · 西北展望廊',
      en: 'South Building 6F · Kinokuniya · Itoya · NW Overlook',
    },
    {
      'zh-CN': '南馆七层 · うめきたダイニング · RUBIN · LA BODEGA',
      en: 'South Building 7F · Umekita Dining · RUBIN · LA BODEGA',
    },
    {
      'zh-CN': '南馆八层 · うめきたダイニング · 魚匠 銀平 · 村かみ',
      en: 'South Building 8F · Umekita Dining · Gimpei · Murakami',
    },
    {
      'zh-CN': '南馆九层 · 南館テラスガーデン · THE COSMOPOLITAN · Tower A スカイロビー',
      en: 'South Building 9F · Terrace Garden · THE COSMOPOLITAN · Tower A Sky Lobby',
    },
  ],
}

export const gfoSouthEastLift: GrandFrontLift = {
  x: sex,
  z: sez,
  offset: 0,
  levels: [-6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33],
  numbers: [-1, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  shaft: {
    yaw: gfoSouthEastYaw,
    width: southEastSpec.width,
    depth: southEastSpec.depth,
    approach: southEastSpec.approach,
    sides: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  name: { 'zh-CN': 'Grand Front 南馆东电梯', en: 'Grand Front South East Lift' },
  stops: [
    {
      'zh-CN': '南馆 B1 · 东侧美食杂货 · 梅北地下直连',
      en: 'South Building B1 · East Market & Umekita Cellar Link',
    },
    {
      'zh-CN': '南馆一层 · ESTNATION · 银杏并木东侧',
      en: 'South Building 1F · ESTNATION · East Gallery',
    },
    {
      'zh-CN': '南馆二层 · 创造之道 · COACH · Qu’il fait bon',
      en: 'South Building 2F · Sozo-no-michi · COACH · Patisserie',
    },
    {
      'zh-CN': '南馆三层 · 东廊精品 · 服饰配饰',
      en: 'South Building 3F · East Gallery Boutiques',
    },
    {
      'zh-CN': '南馆四层 · JINS · NOSE SHOP · 东侧回廊',
      en: 'South Building 4F · JINS · NOSE SHOP · East Gallery',
    },
    {
      'zh-CN': '南馆五层 · THE NORTH FACE+ · 户外运动 · 连桥',
      en: 'South Building 5F · THE NORTH FACE+ · Outdoor & Bridge',
    },
    {
      'zh-CN': '南馆六层 · 纪伊国屋书店 · 伊东屋 · 书香中廊',
      en: 'South Building 6F · Kinokuniya · Itoya · Book Gallery',
    },
    {
      'zh-CN': '南馆七层 · うめきたダイニング · RUBIN · LA BODEGA · 白雲台',
      en: 'South Building 7F · Umekita Dining · RUBIN · LA BODEGA · Hakuundai',
    },
    {
      'zh-CN': '南馆八层 · うめきたダイニング · 魚匠 銀平 · 村かみ',
      en: 'South Building 8F · Umekita Dining · Gimpei · Murakami',
    },
    {
      'zh-CN': '南馆九层 · 南館テラスガーデン · THE COSMOPOLITAN · Tower A スカイロビー',
      en: 'South Building 9F · Terrace Garden · THE COSMOPOLITAN · Tower A Sky Lobby',
    },
  ],
}

export const grandFrontNorthLift: GrandFrontLift = {
  x: nx,
  z: nz,
  offset: 0,
  levels: [-6, 0, 6, 12, 15, 18, 22, 33],
  numbers: [-1, 1, 2, 3, 4, 5, 6, 9],
  shaft: {
    yaw: grandFrontNorthYaw,
    width: northEastSpec.width,
    depth: northEastSpec.depth,
    approach: northEastSpec.approach,
    sides: [1, 1, 1, 1, 1, 1, 1, 1],
  },
  name: { 'zh-CN': 'Grand Front 北馆电梯', en: 'Grand Front North Lift' },
  stops: [
    {
      'zh-CN': '北馆 B1 · Event Lab · 世界啤酒博物馆 · 世界葡萄酒博物馆',
      en: 'North Building B1 · Event Lab · World Beer & Wine Museum',
    },
    { 'zh-CN': '北馆一层 · 知识广场中庭 · 森林圣诞树', en: 'North Building 1F · Knowledge Plaza Atrium' },
    { 'zh-CN': '北馆二层 · 知识之都 · 连廊', en: 'North Building 2F · Knowledge Capital & Links' },
    {
      'zh-CN': '北馆三层 · 无印良品 · 生活美学 · 中庭东廊',
      en: 'North Building 3F · MUJI · Lifestyle & Atrium East Gallery',
    },
    {
      'zh-CN': '北馆四层 · 无印良品 · Café&Meal MUJI · SHIMANO SQUARE',
      en: 'North Building 4F · MUJI · Cafe&Meal MUJI · SHIMANO SQUARE',
    },
    {
      'zh-CN': '北馆五层 · HDC 大阪 · 生活住宅设计展示厅',
      en: 'North Building 5F · HDC Osaka · Living & Design Showrooms',
    },
    {
      'zh-CN': '北馆六层 · UMEKITA FLOOR · 近畿大学水产研究所',
      en: 'North Building 6F · UMEKITA FLOOR · Kindai University Fisheries',
    },
    {
      'zh-CN': '北馆九层 · 北馆露台花园 · Tower B 天空大堂',
      en: 'North Building 9F · North Terrace Garden · Tower B Sky Lobby',
    },
  ],
}

export const gfoNorthWestLift: GrandFrontLift = {
  x: nwx,
  z: nwz,
  offset: 0,
  levels: [-6, 0, 6, 12, 15, 18, 22],
  numbers: [-1, 1, 2, 3, 4, 5, 6],
  shaft: {
    yaw: gfoNorthWestYaw,
    width: northWestSpec.width,
    depth: northWestSpec.depth,
    approach: northWestSpec.approach,
    sides: [1, 1, 1, 1, 1, 1, 1],
  },
  name: { 'zh-CN': 'Grand Front 北馆西电梯', en: 'Grand Front North West Lift' },
  stops: [
    {
      'zh-CN': '北馆 B1 · Event Lab · 美食酒廊西侧',
      en: 'North Building B1 · Event Lab · West Dining Hall',
    },
    {
      'zh-CN': '北馆一层 · 知识广场西侧 · 梅北公园入口',
      en: 'North Building 1F · Knowledge Plaza West · Umekita Park Entry',
    },
    {
      'zh-CN': '北馆二层 · 伊织 · The Lab. · 西侧回廊',
      en: 'North Building 2F · Iori · The Lab. · West Gallery',
    },
    {
      'zh-CN': '北馆三层 · 无印良品西侧 · 好日山庄 · 户外生活',
      en: 'North Building 3F · MUJI West · Kojitsu Sanso · Outdoor & Home',
    },
    {
      'zh-CN': '北馆四层 · 无印良品 · SHIMANO SQUARE · 西侧回廊',
      en: 'North Building 4F · MUJI · SHIMANO SQUARE · West Gallery',
    },
    {
      'zh-CN': '北馆五层 · HDC 大阪 · TOTO · 住宅设计展厅',
      en: 'North Building 5F · HDC Osaka · TOTO · Home Design Showrooms',
    },
    {
      'zh-CN': '北馆六层 · UMEKITA FLOOR 西窗酒廊',
      en: 'North Building 6F · UMEKITA FLOOR West Window Lounge',
    },
  ],
}

export const umekitaCellarLift: GrandFrontLift = {
  x: cx,
  z: cz,
  offset: 0,
  levels: [-6, 0],
  numbers: [-1, 1],
  shaft: {
    yaw: umekitaCellarYaw,
    width: cellarSpec.width,
    depth: cellarSpec.depth,
    approach: cellarSpec.approach,
    sides: [1, 1],
  },
  name: { 'zh-CN': '梅北地下广场无障碍电梯', en: 'Umekita Cellar Barrier-Free Lift' },
  stops: [
    {
      'zh-CN': '梅北地下美食广场 · 南馆 B1 直连',
      en: 'Umekita Cellar B1 · South Building Link',
    },
    {
      'zh-CN': '梅北广场 · JR 大阪站北口 · 阶梯水景',
      en: 'Umekita Plaza 1F · JR Osaka Station · Cascade',
    },
  ],
}

export const interContinentalLift: GrandFrontLift = {
  x: icx,
  z: icz,
  offset: 0,
  levels: [0, 6, 76],
  numbers: [1, 2, 20],
  shaft: {
    yaw: interContinentalYaw,
    width: interConSpec.width,
    depth: interConSpec.depth,
    approach: interConSpec.approach,
    sides: [1, 1, 1],
  },
  name: { 'zh-CN': '大阪洲际酒店直达电梯', en: 'InterContinental Osaka Express Lift' },
  stops: [
    {
      'zh-CN': '1F 洲际酒店入口 · STRESSED 甜品店',
      en: '1F InterContinental Arrival · STRESSED Patisserie',
    },
    {
      'zh-CN': '2F Grand Front 北馆连廊',
      en: '2F Grand Front North Building Link',
    },
    {
      'zh-CN': '20F 洲际酒店空中大堂 · NOKA · Pierre · adee',
      en: '20F InterContinental Sky Lobby · NOKA · Pierre · adee',
    },
  ],
}

export const grandFrontLifts = [
  grandFrontSouthLift,
  gfoSouthEastLift,
  grandFrontNorthLift,
  gfoNorthWestLift,
  umekitaCellarLift,
  interContinentalLift,
] as const

export const grandFrontLiftPlan = floorplan()
const g = grandFrontLiftPlan.at()
for (const lift of grandFrontLifts) {
  const isPlaza = lift === umekitaCellarLift
  for (const y of lift.levels) {
    g.block(
      y,
      lift.x,
      lift.z,
      lift.shaft.width,
      lift.shaft.depth,
      lift.shaft.yaw,
      gfoLiftBlockHeight(y, isPlaza),
    )
  }
}

type StopEntry = [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]

const stopCopy: Record<
  'southWest' | 'southEast' | 'north' | 'northWest' | 'cellar' | 'interContinental',
  Record<number, StopEntry>
> = {
  southWest: {
    [-6]: [
      'gfoSouthLiftB1',
      'Grand Front 南馆电梯 B1',
      'Grand Front South Lift · B1',
      'グランフロント大阪 南館 西エレベーター B1',
      'Grand Front 大阪南馆地下一层西侧电梯厅，紧邻 りくろー陸カフェfika、KEYUCA 与梅北地下美食广场连通口，无障碍直达 1F–6F。',
      'B1 west elevator lobby inside Grand Front Osaka South near Rikuro Cafe fika, KEYUCA and the Umekita Cellar connection, with step-free service up to 6F.',
    ],
    0: [
      'gfoSouthLift1',
      'Grand Front 南馆电梯 1F',
      'Grand Front South Lift · 1F',
      'グランフロント大阪 南館 エレベーター 1F',
      'Grand Front 大阪南馆一层西侧回廊电梯，紧邻 AUX BACCHANALES 与西侧入口，可无障碍直达 B1 地下美食层与 2F–6F 各商业层。',
      '1F west gallery elevator inside Grand Front Osaka South Building near AUX BACCHANALES, offering step-free service across B1 and 2F-6F.',
    ],
    6: [
      'gfoSouthLift2',
      'Grand Front 南馆电梯 2F',
      'Grand Front South Lift · 2F',
      'グランフロント大阪 南館 エレベーター 2F',
      'Grand Front 大阪南馆二层精品长廊电梯厅，通往 COACH、BEAMS HOUSE 与南北空中连桥，可无障碍换乘至 B1–1F 及 3F–6F。',
      '2F boutique gallery elevator lobby in Grand Front Osaka South connecting COACH, BEAMS HOUSE and the skybridges directly with B1-1F and 3F-6F.',
    ],
    12: [
      'gfoSouthLift3',
      'Grand Front 南馆电梯 3F',
      'Grand Front South Lift · 3F',
      'グランフロント大阪 南館 西エレベーター 3F',
      'Grand Front 大阪南馆三层西侧电梯厅，通往时尚服饰与生活杂货回廊，无障碍往返 B1–2F 及 4F–6F。',
      '3F west elevator lobby in Grand Front Osaka South serving the fashion and lifestyle gallery, with step-free access to B1-2F and 4F-6F.',
    ],
    15: [
      'gfoSouthLift4',
      'Grand Front 南馆电梯 4F',
      'Grand Front South Lift · 4F',
      'グランフロント大阪 南館 西エレベーター 4F',
      'Grand Front 大阪南馆四层西侧电梯厅，邻近 JINS、NOSE SHOP 与潮流生活选物区，无障碍直达 B1–3F 及 5F–6F。',
      '4F west elevator lobby in Grand Front Osaka South near JINS, NOSE SHOP and select lifestyle boutiques, serving B1-3F and 5F-6F.',
    ],
    18: [
      'gfoSouthLift5',
      'Grand Front 南馆电梯 5F',
      'Grand Front South Lift · 5F',
      'グランフロント大阪 南館 西エレベーター 5F',
      'Grand Front 大阪南馆五层西侧电梯厅，毗邻 THE NORTH FACE+ 与 Wishbone 空中连桥入口方向，无障碍直达 B1–4F 及 6F 书店层。',
      '5F west elevator lobby in Grand Front Osaka South beside THE NORTH FACE+ and the Wishbone Bridge approach, serving B1-4F and 6F.',
    ],
    22: [
      'gfoSouthLift6',
      'Grand Front 南馆电梯 6F',
      'Grand Front South Lift · 6F',
      'グランフロント大阪 南館 西エレベーター 6F',
      'Grand Front 大阪南馆六层西侧电梯厅，直通纪伊国屋书店、伊东屋文具与西北展望廊，可无障碍往返 B1–5F 及 7F–9F 餐饮露台层。',
      '6F west elevator lobby in Grand Front Osaka South opening to Kinokuniya Bookstore, Itoya stationery and the northwest overlook gallery, serving B1-5F and 7F-9F.',
    ],
    26: [
      'gfoSouthLift7',
      'Grand Front 南馆电梯 7F',
      'Grand Front South Lift · 7F',
      'グランフロント大阪 南館 西エレベーター 7F',
      'Grand Front 大阪南馆七层西侧电梯厅，直通うめきたダイニング美食街、THE CITY BAKERY BRASSERIE RUBIN 与 Bar Español LA BODEGA，无障碍连通 B1–9F。',
      '7F west elevator lobby in Grand Front Osaka South opening onto Umekita Dining near THE CITY BAKERY BRASSERIE RUBIN and Bar Espanol LA BODEGA, serving B1-9F.',
    ],
    29.5: [
      'gfoSouthLift8',
      'Grand Front 南馆电梯 8F',
      'Grand Front South Lift · 8F',
      'グランフロント大阪 南館 西エレベーター 8F',
      'Grand Front 大阪南馆八层西侧电梯厅，通往うめきたダイニング高阶餐厅区（魚匠 銀平、神戸牛ステーキ 村かみ等），无障碍直达 B1–9F。',
      '8F west elevator lobby in Grand Front Osaka South serving the upper Umekita Dining gallery including Gimpei and Steak Murakami, with step-free service across B1-9F.',
    ],
    33: [
      'gfoSouthLift9',
      'Grand Front 南馆电梯 9F',
      'Grand Front South Lift · 9F',
      'グランフロント大阪 南館 西エレベーター 9F',
      'Grand Front 大阪南馆九层西侧电梯厅，位于 Tower A 天空大堂内，穿出玻璃门即达露天南馆露台花园与 THE COSMOPOLITAN 餐厅，无障碍直下 B1–8F。',
      '9F west elevator lobby inside Tower A Sky Lobby in Grand Front Osaka South, stepping directly out to the open-sky South Terrace Garden and THE COSMOPOLITAN, serving B1-8F.',
    ],
  },
  southEast: {
    [-6]: [
      'gfoSouthEastLiftB1',
      'Grand Front 南馆东电梯 B1',
      'Grand Front South East Lift · B1',
      'グランフロント大阪 南館 東エレベーター B1',
      'Grand Front 大阪南馆地下一层东侧电梯厅，连通南馆 B1 甜点杂货区与梅北地下美食广场，无障碍直达 1F–6F。',
      'B1 east elevator lobby in Grand Front Osaka South linking the B1 sweets and lifestyle floor with Umekita Cellar and 1F-6F.',
    ],
    0: [
      'gfoSouthEastLift1',
      'Grand Front 南馆东电梯 1F',
      'Grand Front South East Lift · 1F',
      'グランフロント大阪 南館 東エレベーター 1F',
      'Grand Front 大阪南馆一层东侧回廊电梯，紧邻 ESTNATION 与银杏并木东侧主廊，无障碍往返 B1 与 2F–6F。',
      '1F east gallery elevator in Grand Front Osaka South beside ESTNATION and the east concourse, offering step-free service across B1 and 2F-6F.',
    ],
    6: [
      'gfoSouthEastLift2',
      'Grand Front 南馆东电梯 2F',
      'Grand Front South East Lift · 2F',
      'グランフロント大阪 南館 東エレベーター 2F',
      'Grand Front 大阪南馆二层东侧「创造之道」电梯厅，位于 COACH 与 Qu’il fait bon 之间，无障碍连通 B1–1F 与 3F–6F。',
      '2F east elevator lobby off Sozo-no-michi in Grand Front Osaka South between COACH and Qu’il fait bon, serving B1-1F and 3F-6F.',
    ],
    12: [
      'gfoSouthEastLift3',
      'Grand Front 南馆东电梯 3F',
      'Grand Front South East Lift · 3F',
      'グランフロント大阪 南館 東エレベーター 3F',
      'Grand Front 大阪南馆三层东侧电梯厅，连通三层东廊精品区与双核步行环线，无障碍直达 B1–2F 及 4F–6F。',
      '3F east elevator lobby in Grand Front Osaka South serving the east boutique gallery and dual-core loop across B1-2F and 4F-6F.',
    ],
    15: [
      'gfoSouthEastLift4',
      'Grand Front 南馆东电梯 4F',
      'Grand Front South East Lift · 4F',
      'グランフロント大阪 南館 東エレベーター 4F',
      'Grand Front 大阪南馆四层东侧电梯厅，通往 JINS、NOSE SHOP 及东侧潮流回廊，无障碍往返 B1–3F 及 5F–6F。',
      '4F east elevator lobby in Grand Front Osaka South connecting JINS, NOSE SHOP and the east lifestyle gallery with B1-3F and 5F-6F.',
    ],
    18: [
      'gfoSouthEastLift5',
      'Grand Front 南馆东电梯 5F',
      'Grand Front South East Lift · 5F',
      'グランフロント大阪 南館 東エレベーター 5F',
      'Grand Front 大阪南馆五层东侧电梯厅，服务户外运动、THE NORTH FACE+ 与东侧品牌回廊，无障碍直达 B1–4F 及 6F。',
      '5F east elevator lobby in Grand Front Osaka South serving the outdoor gallery, THE NORTH FACE+ and east promenade across B1-4F and 6F.',
    ],
    22: [
      'gfoSouthEastLift6',
      'Grand Front 南馆东电梯 6F',
      'Grand Front South East Lift · 6F',
      'グランフロント大阪 南館 東エレベーター 6F',
      'Grand Front 大阪南馆六层东侧电梯厅，紧邻纪伊国屋书店与伊东屋东侧书廊，无障碍往返 B1–5F 及 7F–9F 餐饮与露台层。',
      '6F east elevator lobby in Grand Front Osaka South beside Kinokuniya Bookstore and Itoya east gallery, with step-free service across B1-5F and 7F-9F.',
    ],
    26: [
      'gfoSouthEastLift7',
      'Grand Front 南馆东电梯 7F',
      'Grand Front South East Lift · 7F',
      'グランフロント大阪 南館 東エレベーター 7F',
      'Grand Front 大阪南馆七层东侧电梯厅，直达うめきたダイニング七层东侧餐饮回廊（白雲台、喜助、石月等），无障碍连通 B1–9F。',
      '7F east elevator lobby in Grand Front Osaka South opening onto the east Umekita Dining gallery including Hakuundai, Kisuke and Ishizuki, serving B1-9F.',
    ],
    29.5: [
      'gfoSouthEastLift8',
      'Grand Front 南馆东电梯 8F',
      'Grand Front South East Lift · 8F',
      'グランフロント大阪 南館 東エレベーター 8F',
      'Grand Front 大阪南馆八层东侧电梯厅，直通うめきたダイニング八层晚间餐厅廊（魚匠 銀平、村かみ、JOE’S SHANGHAI 等），无障碍连通 B1–9F。',
      "8F east elevator lobby in Grand Front Osaka South serving the east Umekita Dining gallery including Gimpei, Murakami and JOE'S SHANGHAI, across B1-9F.",
    ],
    33: [
      'gfoSouthEastLift9',
      'Grand Front 南馆东电梯 9F',
      'Grand Front South East Lift · 9F',
      'グランフロント大阪 南館 東エレベーター 9F',
      'Grand Front 大阪南馆九层东侧电梯厅，位于 Tower A 天空大堂东侧，紧邻 ファミマ!!、南馆露台花园与 THE COSMOPOLITAN 餐厅，无障碍连通 B1–8F。',
      '9F east elevator lobby inside Tower A Sky Lobby in Grand Front Osaka South near Famima!!, the South Terrace Garden and THE COSMOPOLITAN, serving B1-8F.',
    ],
  },
  north: {
    [-6]: [
      'gfoNorthLiftB1',
      'Grand Front 北馆电梯 B1',
      'Grand Front North Lift · B1',
      'グランフロント大阪 北館 東エレベーター B1',
      'Grand Front 大阪北馆地下一层东侧电梯厅，紧邻 Event Lab 展演大厅、世界啤酒博物馆与世界葡萄酒博物馆，无障碍直达 1F–6F 及 9F 北馆露台花园（越层不停 7F–8F）。',
      'B1 east elevator lobby in Grand Front Osaka North near the Event Lab hall, World Beer Museum and World Wine Museum, with step-free service to 1F-6F and skip-stop access to 9F North Terrace Garden.',
    ],
    0: [
      'gfoNorthLift1',
      'Grand Front 北馆电梯 1F',
      'Grand Front North Lift · 1F',
      'グランフロント大阪 北館 エレベーター 1F',
      'Grand Front 大阪北馆一层知识广场东侧电梯，正对 7 层挑空中庭与 12.8 米 Evergreen Forest Tree 圣诞树，可无障碍直达 B1、2F–6F 及 9F 露台花园。',
      '1F Knowledge Plaza east elevator in Grand Front Osaka North facing the seven-storey atrium and Evergreen Forest Tree, with step-free service across B1, 2F-6F and 9F Terrace Garden.',
    ],
    6: [
      'gfoNorthLift2',
      'Grand Front 北馆电梯 2F',
      'Grand Front North Lift · 2F',
      'グランフロント大阪 北館 エレベーター 2F',
      'Grand Front 大阪北馆二层知识广场俯瞰回廊电梯，可眺望中庭圣诞树并直通南馆连桥、Grand Green 北馆连廊与 B1/1F/3F–6F 及 9F。',
      '2F Knowledge Plaza overlook gallery elevator in Grand Front Osaka North, linking the skybridges and Knowledge Capital with B1, 1F, 3F-6F and 9F.',
    ],
    12: [
      'gfoNorthLift3',
      'Grand Front 北馆电梯 3F',
      'Grand Front North Lift · 3F',
      'グランフロント大阪 北館 東エレベーター 3F',
      'Grand Front 大阪北馆三层知识广场东侧电梯厅，毗邻无印良品三层家居展区与中庭眺望回廊，无障碍往返 B1–2F、4F–6F 及 9F。',
      '3F Knowledge Plaza east elevator lobby in Grand Front Osaka North beside MUJI 3F and the atrium overlook gallery, serving B1-2F, 4F-6F and 9F.',
    ],
    15: [
      'gfoNorthLift4',
      'Grand Front 北馆电梯 4F',
      'Grand Front North Lift · 4F',
      'グランフロント大阪 北館 東エレベーター 4F',
      'Grand Front 大阪北馆四层东侧电梯厅，直通无印良品旗舰店四层、Café&Meal MUJI 与 SHIMANO SQUARE，无障碍往返 B1–3F、5F–6F 及 9F。',
      '4F east elevator lobby in Grand Front Osaka North opening onto MUJI 4F, Cafe&Meal MUJI and SHIMANO SQUARE, with step-free service across B1-3F, 5F-6F and 9F.',
    ],
    18: [
      'gfoNorthLift5',
      'Grand Front 北馆电梯 5F',
      'Grand Front North Lift · 5F',
      'グランフロント大阪 北館 東エレベーター 5F',
      'Grand Front 大阪北馆五层东侧电梯厅，直达 HDC 大阪生活住宅设计展厅与知识广场高层中庭回廊，无障碍直通 B1–4F、6F UMEKITA FLOOR 及 9F 露台花园。',
      '5F east elevator lobby in Grand Front Osaka North serving HDC Osaka living and design showrooms and the upper Knowledge Plaza gallery, connecting B1-4F, 6F UMEKITA FLOOR and 9F Terrace Garden.',
    ],
    22: [
      'gfoNorthLift6',
      'Grand Front 北馆电梯 6F',
      'Grand Front North Lift · 6F',
      'グランフロント大阪 北館 東エレベーター 6F',
      'Grand Front 大阪北馆六层东侧电梯厅，直通 UMEKITA FLOOR（ウメキタフロア）深夜餐饮酒廊与近畿大学水产研究所，无障碍往返 B1–5F 并越层直达 9F 北馆露台花园与 Tower B 天空大堂。',
      '6F east elevator lobby in Grand Front Osaka North opening onto UMEKITA FLOOR evening dining lounge and Kindai University Fisheries, with step-free service across B1-5F and skip-stop express access to 9F North Terrace Garden and Tower B Sky Lobby.',
    ],
    33: [
      'gfoNorthLift9',
      'Grand Front 北馆电梯 9F',
      'Grand Front North Lift · 9F',
      'グランフロント大阪 北館 東エレベーター 9F',
      'Grand Front 大阪北馆九层东侧玻璃玄关电梯厅，越层跨过非公开 7F–8F 直达露天北馆露台花园与 Tower B 天空大堂，可眺望知识广场天窗穹顶与梅田夜景，无障碍直下 B1–6F。',
      '9F east glass penthouse elevator lobby in Grand Front Osaka North, arriving skip-stop past non-public 7F-8F at the open-sky North Terrace Garden and Tower B Sky Lobby overlooking the Knowledge Plaza skylight dome, descending step-free to B1-6F.',
    ],
  },
  northWest: {
    [-6]: [
      'gfoNorthWestLiftB1',
      'Grand Front 北馆西电梯 B1',
      'Grand Front North West Lift · B1',
      'グランフロント大阪 北館 西エレベーター B1',
      'Grand Front 大阪北馆地下一层西侧电梯厅，毗邻 Event Lab 西侧展演口与地下餐饮酒廊，可无障碍直达 1F–6F。',
      'B1 west elevator lobby in Grand Front Osaka North beside the Event Lab west access and basement dining hall, offering step-free service to 1F-6F.',
    ],
    0: [
      'gfoNorthWestLift1',
      'Grand Front 北馆西电梯 1F',
      'Grand Front North West Lift · 1F',
      'グランフロント大阪 北館 西エレベーター 1F',
      'Grand Front 大阪北馆一层西侧电梯厅，邻近知识广场西翼与梅北公园连通道，可无障碍往返 B1 与 2F–6F。',
      '1F west elevator lobby in Grand Front Osaka North near the west side of Knowledge Plaza and the Umekita Park entrance, serving B1 and 2F-6F.',
    ],
    6: [
      'gfoNorthWestLift2',
      'Grand Front 北馆西电梯 2F',
      'Grand Front North West Lift · 2F',
      'グランフロント大阪 北館 西エレベーター 2F',
      'Grand Front 大阪北馆二层西侧电梯厅，位于伊织与 The Lab. 之间的西回廊，可无障碍换乘至 B1–1F 及 3F–6F。',
      '2F west elevator lobby in Grand Front Osaka North along the west gallery between Iori and The Lab., connecting B1-1F and 3F-6F.',
    ],
    12: [
      'gfoNorthWestLift3',
      'Grand Front 北馆西电梯 3F',
      'Grand Front North West Lift · 3F',
      'グランフロント大阪 北館 西エレベーター 3F',
      'Grand Front 大阪北馆三层西侧电梯厅，紧邻无印良品三层西翼与好日山庄户外装备廊，无障碍往返 B1–2F 及 4F–6F。',
      '3F west elevator lobby in Grand Front Osaka North beside MUJI 3F west wing and Kojitsu Sanso outdoor gear gallery, serving B1-2F and 4F-6F.',
    ],
    15: [
      'gfoNorthWestLift4',
      'Grand Front 北馆西电梯 4F',
      'Grand Front North West Lift · 4F',
      'グランフロント大阪 北館 西エレベーター 4F',
      'Grand Front 大阪北馆四层西侧电梯厅，直通无印良品四层、SHIMANO SQUARE 与西侧回廊，无障碍往返 B1–3F 及 5F–6F。',
      '4F west elevator lobby in Grand Front Osaka North connecting MUJI 4F, SHIMANO SQUARE and the west gallery with B1-3F and 5F-6F.',
    ],
    18: [
      'gfoNorthWestLift5',
      'Grand Front 北馆西电梯 5F',
      'Grand Front North West Lift · 5F',
      'グランフロント大阪 北館 西エレベーター 5F',
      'Grand Front 大阪北馆五层西侧电梯厅，直达 HDC 大阪与 TOTO 住宅设计展厅西翼，无障碍往返 B1–4F 及 6F UMEKITA FLOOR 西窗酒廊。',
      '5F west elevator lobby in Grand Front Osaka North opening onto the west wing of HDC Osaka and TOTO home design showrooms, connecting B1-4F and 6F UMEKITA FLOOR West Window Lounge.',
    ],
    22: [
      'gfoNorthWestLift6',
      'Grand Front 北馆西电梯 6F',
      'Grand Front North West Lift · 6F',
      'グランフロント大阪 北館 西エレベーター 6F',
      'Grand Front 大阪北馆六层西侧电梯厅，紧邻 UMEKITA FLOOR 西窗共享酒廊与观景吧台，透过全景落地窗眺望梅田蓝天大厦与梅北公园，无障碍直下 B1–5F。',
      '6F west elevator lobby in Grand Front Osaka North beside the UMEKITA FLOOR West Window Lounge and panoramic counter overlooking Umeda Sky Building and Grand Green, descending step-free to B1-5F.',
    ],
  },
  cellar: {
    [-6]: [
      'umekitaCellarLiftB1',
      '梅北地下广场无障碍电梯 B1',
      'Umekita Cellar Lift · B1',
      'うめきたセラー エレベーター B1',
      '梅北广场地下美食街（Umekita Cellar）无障碍电梯，邻近地下连廊与 Grand Front 南馆 B1 入口，直达 1F 梅北露天广场。',
      'Barrier-free B1 elevator in Umekita Cellar near the underground concourse and Grand Front South B1 entry, rising directly to 1F Umekita Plaza.',
    ],
    0: [
      'umekitaCellarLift1',
      '梅北地下广场无障碍电梯 1F',
      'Umekita Cellar Lift · 1F',
      'うめきた広場 エレベーター 1F',
      '梅北广场一层独立玻璃亭无障碍电梯，面向阶梯水景与梅北广场北侧步道，可无障碍直下 B1 梅北地下美食广场与南馆 B1。',
      'Standalone glazed 1F elevator pavilion on Umekita Plaza facing the stepped cascade and plaza promenade, providing step-free access down to B1 Umekita Cellar.',
    ],
  },
  interContinental: {
    0: [
      'gfoInterConLift1',
      '大阪洲际酒店直达电梯 1F',
      'InterContinental Osaka Lift · 1F',
      'インターコンチネンタルホテル大阪 直通エレベーター 1F',
      '大阪洲际酒店（Tower C）一层迎宾大厅直达电梯厅，毗邻 STRESSED 甜品店与 Grand Front 北馆一层北端，无障碍高速直达 2F 北馆连廊与 20F 洲际空中大堂。',
      '1F arrival elevator hall for InterContinental Osaka (Tower C) beside STRESSED patisserie and the north end of Grand Front North 1F, running express step-free to 2F North Building and the 20F Sky Lobby.',
    ],
    6: [
      'gfoInterConLift2',
      '大阪洲际酒店直达电梯 2F',
      'InterContinental Osaka Lift · 2F',
      'インターコンチネンタルホテル大阪 直通エレベーター 2F',
      'Grand Front 大阪北馆二层北端洲际酒店直达电梯厅，邻近 SUNTORY WHISKY HOUSE 与知识之都连廊，可无障碍直下 1F STRESSED 甜品店或直达 20F 洲际空中大堂。',
      '2F Grand Front North Building express elevator hall near SUNTORY WHISKY HOUSE and Knowledge Capital, providing step-free access down to 1F STRESSED and express ascent to the 20F InterContinental Sky Lobby.',
    ],
    76: [
      'gfoInterConLift20',
      '大阪洲际酒店直达电梯 20F',
      'InterContinental Osaka Lift · 20F',
      'インターコンチネンタルホテル大阪 直通エレベーター 20F',
      '大阪洲际酒店二十层（76 m）空中大堂电梯厅，出梯即达洲际礼宾大堂、NOKA Roast & Grill、Pierre 法式餐厅、adee 酒廊与 3-60 大堂吧，高速直下 2F 北馆连廊与 1F 入口。',
      '20F Sky Lobby (76 m) express elevator hall of InterContinental Osaka opening directly onto reception, NOKA Roast & Grill, Pierre, adee bar and 3-60 Lounge, with step-free express service down to 2F and 1F.',
    ],
  },
}

for (const [key, lift] of [
  ['southWest', grandFrontSouthLift],
  ['southEast', gfoSouthEastLift],
  ['north', grandFrontNorthLift],
  ['northWest', gfoNorthWestLift],
  ['cellar', umekitaCellarLift],
  ['interContinental', interContinentalLift],
] as const) {
  for (const y of lift.levels) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[key][y]
    const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
    g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
  }
}
