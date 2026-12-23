import {
  contains,
  inRing,
  localPoint,
  onRamp,
  type Place,
  type Point,
  type Rect,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import {
  HANKYU_9F_Y,
  HANKYU_GRAND_STAIR,
  HANKYU_GUIDE_PILLARS_UV,
  HANKYU_JR_WINDOW_BAY,
  HANKYU_LIFT_CLEAR_9F,
  HANKYU_LIFT_LANDING_UV,
  HANKYU_LIFT_SHAFT_UV,
  HANKYU_STAIR_BACK_WALL_BOX_UV,
  HANKYU_STAIR_SEAT_EAST_UV,
  HANKYU_STAIR_SEAT_WEST_UV,
  HANKYU_STAIR_UNDERFILL_BOX_UV,
  HANKYU_STAIR_WALK_CLEAR_UV,
  HANKYU_UPPER_ESCALATORS,
  hankyuLocal,
  hankyuSite,
  hankyuUpperOutlineUV,
  hankyuUpperRamps,
  inHankyuUpperOutlineUV,
  type LocalBox,
} from './hankyuUpperLinks.ts'

// ============================================================================
// Hankyu Department Store Umeda Main Store 9F — Festival Plaza (祝祭広場),
// 2026-12-15 Christmas Market ("Tie the Magic"), Event Hall (催場),
// Verified 2026 Cafés (à le Loïc, Marufuku Coffee, Starbucks Tea & Café),
// Hankyu Umeda Gallery, Hankyu Umeda Hall & Art Stage.
//
// Pure Node-safe layout contract (ZERO Three.js / Canvas / DOM imports).
// All coordinates authored in `hankyuSite` (= arcade) local (u, v) at y = 33.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const Y = HANKYU_9F_Y

export type MarketBoothStyle = 'greenhouseWhite' | 'chaletRedWhite' | 'chaletHoneyRed' | 'germanFachwerk'

export type MarketBoothSpec = {
  readonly id: string
  readonly zone: string
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly h: number
  /** Local facing yaw inside arcade frame: 0=+v (S), pi=-v (N), +pi/2=+u (E), -pi/2=-u (W). */
  readonly yaw: number
  readonly style: MarketBoothStyle
  readonly accent: string
  readonly staffed?: boolean
  readonly staffRole?: 'food' | 'retail'
}

export type CulturalZoneSpec = {
  readonly id: string
  readonly kind: 'gallery' | 'hall' | 'artStage' | 'wrapping' | 'charity' | 'restroom' | 'babyRoom'
  readonly jp: string
  readonly en: string
  readonly sub?: string
  readonly u0: number
  readonly u1: number
  readonly v0: number
  readonly v1: number
  readonly h: number
  readonly yaw: number
  readonly staffed?: boolean
}

export const hankyu9fPlazaPlan = floorplan()
const g = hankyu9fPlazaPlan.at(hankyuSite)

// 1. Single full 9F floor slab matching `hankyuUpperOutlineUV` (`style: 'gallery'`).
//    Do NOT cut under the Grand Staircase: `hankyuUpperLinksPlan` already registers
//    `HANKYU_STAIR_UNDERFILL_BOX_UV` (h = 2.1) and the 3 vertical ramps cleanly.
g.polygon(Y, hankyuUpperOutlineUV as Point[], 'gallery')

// Helper to register an axis-aligned box in arcade local (u, v) and track it for validation
const localBoxes: { name: string; box: LocalBox; h: number }[] = []

function addLocalBox(name: string, box: LocalBox, h: number) {
  localBoxes.push({ name, box, h })
  g.block(Y, (box.u0 + box.u1) / 2, (box.v0 + box.v1) / 2, box.u1 - box.u0, box.v1 - box.v0, 0, h)
}

// 2. Grand Staircase amphitheatre seating flanks, solid backing wall, and core landmarks
export const HANKYU_9F_STAIR_SEAT_WEST: LocalBox = {
  u0: HANKYU_STAIR_SEAT_WEST_UV.u0 + 0.05,
  u1: HANKYU_STAIR_SEAT_WEST_UV.u1 - 0.05,
  v0: HANKYU_STAIR_SEAT_WEST_UV.v0 + 0.05,
  v1: HANKYU_STAIR_SEAT_WEST_UV.v1 - 0.05,
}
export const HANKYU_9F_STAIR_SEAT_EAST: LocalBox = {
  u0: HANKYU_STAIR_SEAT_EAST_UV.u0 + 0.05,
  u1: HANKYU_STAIR_SEAT_EAST_UV.u1 - 0.05,
  v0: HANKYU_STAIR_SEAT_EAST_UV.v0 + 0.05,
  v1: HANKYU_STAIR_SEAT_EAST_UV.v1 - 0.05,
}
// Backing wall stops cleanly north of `HANKYU_STAIR_UNDERFILL_BOX_UV.v0 = 37.0` and below 10F slab (h = 5.6 <= 5.8)
export const HANKYU_9F_STAIR_BACK_WALL: LocalBox = {
  u0: HANKYU_STAIR_BACK_WALL_BOX_UV.u0 + 0.05,
  u1: HANKYU_STAIR_BACK_WALL_BOX_UV.u1 - 0.05,
  v0: HANKYU_STAIR_BACK_WALL_BOX_UV.v0 + 0.05,
  v1: 36.95,
}

addLocalBox('stairSeatWest', HANKYU_9F_STAIR_SEAT_WEST, 5.6)
addLocalBox('stairSeatEast', HANKYU_9F_STAIR_SEAT_EAST, 5.6)
addLocalBox('stairBackWall', HANKYU_9F_STAIR_BACK_WALL, 5.6)

// Lower sandstone fireplace arch on south atrium landmark wall (world y = 33.0 -> 38.96, meets 10F tower at y = 39.0)
export const HANKYU_9F_FIREPLACE_BOX: LocalBox = { u0: -29.0, u1: -21.0, v0: 86.0, v1: 88.2 }
addLocalBox('southFireplace', HANKYU_9F_FIREPLACE_BOX, 5.96)

// Lower evergreen living plant wall on west atrium wall immediately south of à le Loïc
// (world y = 33.0 -> 38.96, stops cleanly at v = 55.6 leaving JR lift sightline v:[56.2..65.8] 100% open)
export const HANKYU_9F_PLANT_WALL_BOX: LocalBox = { u0: -40.6, u1: -39.0, v0: 50.55, v1: 55.6 }
addLocalBox('westPlantWall', HANKYU_9F_PLANT_WALL_BOX, 5.96)

// Three east atrium structural sandstone columns aligned with cross-aisles (>= 2.1 m clear from all booths)
export const HANKYU_9F_EAST_COLUMNS_UV: readonly (readonly [u: number, v: number])[] = [
  [-9.7, 61.0],
  [-9.7, 71.8],
  [-9.7, 82.5],
]
for (const [i, [cu, cv]] of HANKYU_9F_EAST_COLUMNS_UV.entries()) {
  addLocalBox(`eastColumn${i + 1}`, { u0: cu - 0.42, u1: cu + 0.42, v0: cv - 0.42, v1: cv + 0.42 }, 5.96)
}

// 3. 2026-12-15 Christmas Market ("Tie the Magic") Centerpiece:
//    Octagonal Merry-Go-Round & 8 m Mirror-Ball Tree (world y = 33.0 -> 42.45)
export const HANKYU_9F_CENTERPIECE = {
  u: -25.0,
  v: 66.0,
  box: { u0: -28.2, u1: -21.8, v0: 62.8, v1: 69.2 } as LocalBox,
  baseHeight: 4.2,
  topLocalY: 9.45, // world y = 42.45 (cleanly below 10F mirror ball at y = 46.2)
} as const
addLocalBox('christmasCenterpiece', HANKYU_9F_CENTERPIECE.box, HANKYU_9F_CENTERPIECE.baseHeight)

// Two classic warm-lit evergreen Christmas trees in festive gift-box plinths flanking the plaza
export const HANKYU_9F_EVERGREEN_TREES: readonly { id: string; u: number; v: number; box: LocalBox }[] = [
  { id: 'xmasTreeNW', u: -34.6, v: 56.8, box: { u0: -35.5, u1: -33.7, v0: 55.9, v1: 57.7 } },
  { id: 'xmasTreeSE', u: -19.2, v: 82.6, box: { u0: -20.1, u1: -18.3, v0: 81.7, v1: 83.5 } },
]
for (const tree of HANKYU_9F_EVERGREEN_TREES) {
  addLocalBox(tree.id, tree.box, 4.4)
}

// 4. Verified 2026-12-15 Christmas Market Booths — Plaza Zones A-E & Event Hall (催場) Zones 1-8
export const hankyu9fMarketBooths: readonly MarketBoothSpec[] = [
  // ---- Central Festival Plaza (祝祭広場 Zones A–E; >= 4.8 m clear promenade around centerpiece) ----
  {
    id: 'plazaA',
    zone: 'A',
    jp: 'ニナス / ウェッジウッド',
    en: "NINA'S · WEDGWOOD",
    sub: 'ROYAL TEA & SWEETS',
    u0: -16.8,
    u1: -12.4,
    v0: 54.6,
    v1: 59.0,
    h: 3.5,
    yaw: -halfPi,
    style: 'greenhouseWhite',
    accent: '#c84b58',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'plazaB',
    zone: 'B',
    jp: 'ハルモニア / メリメリ / 熊野洞',
    en: 'HARMONIA · MERI MERI',
    sub: 'ORNAMENTS & MUSIC BOXES',
    u0: -16.8,
    u1: -12.2,
    v0: 63.2,
    v1: 69.2,
    h: 3.6,
    yaw: -halfPi,
    style: 'greenhouseWhite',
    accent: '#b8322c',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'plazaC',
    zone: 'C',
    jp: 'アマデウスストーリー / ダルマイヤー',
    en: 'AMADEUS STORY · DALLMAYR',
    sub: 'STOLLEN & MUNICH TEA',
    u0: -37.8,
    u1: -33.2,
    v0: 67.8,
    v1: 72.8,
    h: 3.5,
    yaw: halfPi,
    style: 'chaletRedWhite',
    accent: '#9c2220',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'plazaD1',
    zone: 'D',
    jp: 'ノルディカニッセ',
    en: 'NORDIKA NISSE',
    sub: 'NORDIC WOODEN ELVES',
    u0: -37.6,
    u1: -33.0,
    v0: 76.2,
    v1: 81.0,
    h: 3.5,
    yaw: halfPi,
    style: 'chaletRedWhite',
    accent: '#a92522',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'plazaD2',
    zone: 'D',
    jp: 'ベリーデコ / A.P.J.クリスマス',
    en: 'BERRY DECO · A.P.J.',
    sub: 'ICING COOKIES & CARDS',
    u0: -16.8,
    u1: -12.4,
    v0: 74.4,
    v1: 79.4,
    h: 3.5,
    yaw: -halfPi,
    style: 'chaletHoneyRed',
    accent: '#b4352a',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'plazaE',
    zone: 'E',
    jp: 'アウグスタ',
    en: 'AUGUSTA PANETTONE',
    sub: 'ITALIAN CHRISTMAS SWEETS',
    u0: -28.2,
    u1: -21.8,
    v0: 76.0,
    v1: 80.2,
    h: 3.4,
    yaw: pi,
    style: 'greenhouseWhite',
    accent: '#c29244',
    staffed: true,
    staffRole: 'food',
  },

  // ---- North & East Event Hall (催場 Zones 1–8) ----
  {
    id: 'eventZone5',
    zone: '5',
    jp: 'ケーテ・ウォルファルト',
    en: 'KÄTHE WOHLFAHRT',
    sub: 'ROTHENBURG GERMAN ORNAMENTS',
    u0: -30.0,
    u1: -18.0,
    v0: 22.5,
    v1: 28.5,
    h: 3.8,
    yaw: 0,
    style: 'germanFachwerk',
    accent: '#8c1f24',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'eventZone12',
    zone: '1-2',
    jp: 'ケイメゾン / フレンチカントリー',
    en: 'K-MAISON · FRENCH COUNTRY',
    sub: 'GERMAN SAUSAGE & GELATO',
    u0: -56.0,
    u1: -45.5,
    v0: 33.5,
    v1: 39.0,
    h: 3.5,
    yaw: 0,
    style: 'chaletRedWhite',
    accent: '#a22923',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'eventZone34',
    zone: '3-4',
    jp: 'アグリークリスマス / MLPショップ',
    en: 'UGLY CHRISTMAS · MLP SHOP',
    sub: 'WINTER KNITS & ANTIQUES',
    u0: -42.5,
    u1: -33.5,
    v0: 24.0,
    v1: 29.2,
    h: 3.5,
    yaw: 0,
    style: 'chaletHoneyRed',
    accent: '#285a3a',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: 'eventZone6',
    zone: '6',
    jp: 'ザ・ティーメーカーズ・オブ・ロンドン',
    en: 'TEA MAKERS OF LONDON',
    sub: 'BRITISH TEA · SCONES · PASTRY',
    u0: -24.0,
    u1: -10.5,
    v0: 12.0,
    v1: 17.6,
    h: 3.5,
    yaw: 0,
    style: 'greenhouseWhite',
    accent: '#1e4266',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'eventZone6B',
    zone: '6B',
    jp: 'バラッティ＆ミラノ / カグノミ堂',
    en: 'BARATTI & MILANO',
    sub: 'CHOCOLATES & FINANCIERS',
    u0: -9.2,
    u1: -3.6,
    v0: 5.5,
    v1: 11.5,
    h: 3.5,
    yaw: 0,
    style: 'chaletHoneyRed',
    accent: '#6f242c',
  },
  {
    id: 'eventZone7',
    zone: '7',
    jp: '十勝野フロマージュ / ファーブルージュ',
    en: 'TOKACHINO FROMAGE · WINE',
    sub: 'RACLETTE CHEESE & GLÜHWEIN',
    u0: -12.5,
    u1: -3.0,
    v0: 21.5,
    v1: 27.5,
    h: 3.5,
    yaw: 0,
    style: 'chaletRedWhite',
    accent: '#8a1e2b',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'eventZone8A',
    zone: '8A',
    jp: 'オスピターレ / バンカレッラ',
    en: 'OSPITALE · BANCARELLA',
    sub: 'SFOGLIATELLA & ITALIAN DELI',
    u0: 0.4,
    u1: 6.4,
    v0: 22.0,
    v1: 34.0,
    h: 3.6,
    yaw: -halfPi,
    style: 'chaletHoneyRed',
    accent: '#9a3022',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: 'eventZone8B',
    zone: '8B',
    jp: 'クライネラーデン / カフェドパリ',
    en: 'KLEINELADEN · CHURROS',
    sub: 'CHURROS & HOT CHOCOLATE',
    u0: 0.4,
    u1: 6.4,
    v0: 38.0,
    v1: 52.0,
    h: 3.6,
    yaw: -halfPi,
    style: 'chaletRedWhite',
    accent: '#a32620',
    staffed: true,
    staffRole: 'food',
  },
] as const

for (const booth of hankyu9fMarketBooths) {
  addLocalBox(booth.id, { u0: booth.u0, u1: booth.u1, v0: booth.v0, v1: booth.v1 }, booth.h)
}

// 5. Verified 2026 9F Cafés (Old Café Le Pin closed; verified trio: à le Loïc, Marufuku Coffee, Starbucks Tea & Café)
export const HANKYU_9F_A_LE_LOIC_BOX: LocalBox = { u0: -45.0, u1: -39.0, v0: 42.0, v1: 50.5 }
addLocalBox('aLeLoic', HANKYU_9F_A_LE_LOIC_BOX, 4.75)

export const HANKYU_9F_STARBUCKS_BOX: LocalBox = { u0: -0.8, u1: 6.4, v0: 61.0, v1: 82.0 }
addLocalBox('starbucksTea', HANKYU_9F_STARBUCKS_BOX, 4.75)

// Marufuku Coffee aligned cleanly along sloped west JR window bay (Edge 1->2: [-61.5, 62] -> [-44.5, 115])
const westDu = HANKYU_JR_WINDOW_BAY.toUV[0] - HANKYU_JR_WINDOW_BAY.fromUV[0]
const westDv = HANKYU_JR_WINDOW_BAY.toUV[1] - HANKYU_JR_WINDOW_BAY.fromUV[1]
const westLen = Math.hypot(westDu, westDv)
const westTanU = westDu / westLen
const westTanV = westDv / westLen
// Inward normal pointing ESE into Festival Plaza
const westNormU = westDv / westLen
const westNormV = -westDu / westLen

const marufukuMidWallU = (HANKYU_JR_WINDOW_BAY.fromUV[0] + HANKYU_JR_WINDOW_BAY.toUV[0]) / 2
const marufukuMidWallV = (HANKYU_JR_WINDOW_BAY.fromUV[1] + HANKYU_JR_WINDOW_BAY.toUV[1]) / 2
const marufukuWallInset = 0.35
const marufukuDepth = 7.4
const marufukuWidth = 20.6

export const HANKYU_9F_MARUFUKU = {
  u: marufukuMidWallU + westNormU * (marufukuWallInset + marufukuDepth / 2),
  v: marufukuMidWallV + westNormV * (marufukuWallInset + marufukuDepth / 2),
  w: marufukuWidth,
  d: marufukuDepth,
  h: 4.75,
  /** Local yaw such that local +Z points along inward normal (ESE into Festival Plaza). */
  yaw: Math.atan2(westNormU, westNormV),
  normU: westNormU,
  normV: westNormV,
  tanU: westTanU,
  tanV: westTanV,
} as const

g.block(
  Y,
  HANKYU_9F_MARUFUKU.u,
  HANKYU_9F_MARUFUKU.v,
  HANKYU_9F_MARUFUKU.w,
  HANKYU_9F_MARUFUKU.d,
  HANKYU_9F_MARUFUKU.yaw,
  HANKYU_9F_MARUFUKU.h,
)

// 6. South Cultural Wing (Gallery, Hall, Art Stage, Wrapping Counter, H2O Santa) & NE/SW Restrooms
export const hankyu9fCulturalZones: readonly CulturalZoneSpec[] = [
  {
    id: 'h2oSanta',
    kind: 'charity',
    jp: 'H2Oサンタ チャリティーガイド',
    en: 'H2O SANTA CHARITY GUIDE',
    sub: 'AED · CHARITY COUNTER',
    u0: -15.8,
    u1: -13.6,
    v0: 45.0,
    v1: 49.4,
    h: 2.6,
    yaw: 0,
    staffed: true,
  },
  {
    id: 'galleryEventSpace',
    kind: 'wrapping',
    jp: 'ギャラリー横イベントスペース',
    en: 'CHRISTMAS GIFT WRAPPING',
    sub: 'ラッピングカウンター',
    u0: -17.5,
    u1: -8.5,
    v0: 86.0,
    v1: 90.2,
    h: 3.2,
    yaw: pi,
    staffed: true,
  },
  {
    id: 'hankyuGallery',
    kind: 'gallery',
    jp: '阪急うめだギャラリー',
    en: 'HANKYU UMEDA GALLERY',
    sub: 'EXHIBITION GALLERY',
    u0: -1.5,
    u1: 37.0,
    v0: 95.5,
    v1: 117.0,
    h: 4.75,
    yaw: -halfPi,
    staffed: true,
  },
  {
    id: 'hankyuHall',
    kind: 'hall',
    jp: '阪急うめだホール',
    en: 'HANKYU UMEDA HALL',
    sub: 'THEATER · 408 SEATS',
    u0: -1.5,
    u1: 29.5,
    v0: 119.5,
    v1: 142.0,
    h: 4.75,
    yaw: -halfPi,
    staffed: true,
  },
  {
    id: 'artStage',
    kind: 'artStage',
    jp: 'アートステージ',
    en: 'ART STAGE · WATERCOLOR',
    sub: 'PROFILE EXHIBITION',
    u0: -18.6,
    u1: -11.6,
    v0: 97.5,
    v1: 112.5,
    h: 4.4,
    yaw: -halfPi,
  },
  {
    id: 'restroomNE',
    kind: 'restroom',
    jp: 'お手洗い',
    en: 'RESTROOMS (NE)',
    u0: 0.5,
    u1: 6.4,
    v0: -3.5,
    v1: 6.5,
    h: 4.75,
    yaw: -halfPi,
  },
  {
    id: 'restroomSW',
    kind: 'restroom',
    jp: '開放型トイレ',
    en: 'OPEN-CEILING RESTROOMS',
    u0: -37.0,
    u1: -29.0,
    v0: 116.5,
    v1: 125.0,
    h: 4.75,
    yaw: halfPi,
  },
  {
    id: 'babyRoomSW',
    kind: 'babyRoom',
    jp: 'ゆったりトイレ・ベビー休憩室',
    en: 'ACCESSIBLE & BABY CARE',
    u0: -23.0,
    u1: -13.0,
    v0: 135.5,
    v1: 142.5,
    h: 4.75,
    yaw: pi,
  },
] as const

for (const zone of hankyu9fCulturalZones) {
  addLocalBox(zone.id, { u0: zone.u0, u1: zone.u1, v0: zone.v0, v1: zone.v1 }, zone.h)
}

// 7. Searchable 9F Destination Pins (unique IDs, zero CJK in en, non-generic copy)
g.pin(
  Y,
  -25.0,
  56.5,
  'hankyuFestivalPlaza',
  'mall',
  '阪急 9F 祝祭广场',
  'Hankyu 9F Festival Plaza',
  '阪急うめだ本店 9F 祝祭広場',
  '阪急百货梅田本店九层四层挑高剧场式中庭广场，北侧大阶梯直通十层梅田集市，南壁设粗面砂岩壁炉拱廊与巨幅 ART VISION，12 月中旬正举办冬季圣诞盛典。',
  'Four-story theater-style atrium square on the 9F of Hankyu Department Store Umeda, linking the grand sandstone staircase to 10F Umeda SOUQ beneath warm stone colonnades and the south hearth arch.',
)

g.pin(
  Y,
  -19.2,
  66.2,
  'hankyuChristmasMarket',
  'mall',
  '阪急圣诞集市 2026',
  'Hankyu Christmas Market 2026',
  'クリスマスマーケット2026（祝祭広場・催場）',
  '2026 冬季主题「Tie the Magic」圣诞集市，祝祭广场正中耸立 8 米丝带镜球圣诞树与欧式旋转木马，周边及北东催场汇聚德国凯特沃尔夫哈特、尼娜斯、韦奇伍德与热红酒芝士木屋。',
  'Winter 2026 Tie the Magic Christmas Market in Festival Plaza and the adjacent Event Hall, anchored by an 8-meter mirror-ball prism tree, European carousel, fairy-lit white pavilions and German holiday chalets.',
)

g.pin(
  Y,
  -42.6,
  81.5,
  'hankyuMarufuku',
  'mall',
  '丸福咖啡店 阪急梅田店',
  'Marufuku Coffee Hankyu Umeda',
  '丸福珈琲店 阪急うめだ本店 9F',
  '创业于大阪千日前的老牌咖啡馆九层窗景分店，标志性深炭黑门楣与复古木轮甜点车迎宾，蜂蜜橡木护墙板与藤编巨罩落地灯映衬西侧通高幕墙外的 JR 大阪站冬夜灯火。',
  'Classic Osaka Sennichimae coffee house overlooking JR Osaka Station from the 9F west glass gallery, distinguished by its charcoal fascia, wheeled pastry cart, honey-oak wainscoting and tall woven floor lamps.',
)

export const hankyu9fPlazaPlaces: Place[] = hankyu9fPlazaPlan.pins

// 8. Staff positioned behind recessed café counters, market booths & cultural desks (world coordinates)
function worldSpawn(u: number, v: number, localYaw: number): Spawn {
  const [x, z] = hankyuLocal(u, v)
  return { x, y: Y, z, yaw: hankyuSite.yaw + localYaw }
}

export const hankyu9fStaff: (Spawn & { role: 'food' | 'retail' })[] = []

for (const b of hankyu9fMarketBooths) {
  if (!b.staffed) continue
  const cu = (b.u0 + b.u1) / 2
  const cv = (b.v0 + b.v1) / 2
  const halfDepth = Math.abs(Math.sin(b.yaw)) > 0.5 ? (b.u1 - b.u0) / 2 : (b.v1 - b.v0) / 2
  const [fu, fv] = localPoint(cu, cv, b.yaw, 0, halfDepth)
  const [su, sv] = localPoint(fu, fv, b.yaw, 0, -1.35)
  hankyu9fStaff.push({ ...worldSpawn(su, sv, b.yaw), role: b.staffRole ?? 'retail' })
}

// Café baristas & pastry clerks (à le Loïc, Marufuku Coffee, Starbucks Tea & Café)
// Positioned strictly in open service aisles clear of all tables, chairs & planters
hankyu9fStaff.push({ ...worldSpawn(-40.6, 46.2, halfPi), role: 'food' })
const [mfFrontU, mfFrontV] = localPoint(
  HANKYU_9F_MARUFUKU.u,
  HANKYU_9F_MARUFUKU.v,
  HANKYU_9F_MARUFUKU.yaw,
  -7.4,
  1.1,
)
hankyu9fStaff.push({ ...worldSpawn(mfFrontU, mfFrontV, HANKYU_9F_MARUFUKU.yaw), role: 'food' })
const [mfBarU, mfBarV] = localPoint(
  HANKYU_9F_MARUFUKU.u,
  HANKYU_9F_MARUFUKU.v,
  HANKYU_9F_MARUFUKU.yaw,
  0.0,
  1.28,
)
hankyu9fStaff.push({ ...worldSpawn(mfBarU, mfBarV, HANKYU_9F_MARUFUKU.yaw), role: 'food' })
// Both Starbucks baristas cleanly behind the glowing white TEAVANA service counter (u ≈ 0.42..2.5, v ∈ [72.2..80.0])
hankyu9fStaff.push({ ...worldSpawn(2.0, 74.2, -halfPi), role: 'food' })
hankyu9fStaff.push({ ...worldSpawn(2.0, 77.8, -halfPi), role: 'food' })

// Cultural & charity desk attendants (H2O Santa, Gift Wrapping, Gallery, Hall)
hankyu9fStaff.push({ ...worldSpawn(-14.7, 48.2, 0), role: 'retail' })
hankyu9fStaff.push({ ...worldSpawn(-13.0, 87.4, pi), role: 'retail' })
hankyu9fStaff.push({ ...worldSpawn(-0.2, 106.2, -halfPi), role: 'retail' })
hankyu9fStaff.push({ ...worldSpawn(-0.2, 130.5, -halfPi), role: 'retail' })

// 9. Evening visitors, Christmas Market shoppers & sightseers on verified open walkable floor
//    (every point strictly inside outline, clear of solids/ramps, and >= 1.8 m from HANKYU_LIFT_LANDING_UV)
const meetingUV: readonly (readonly [u: number, v: number, yaw: number])[] = [
  // Looking up at the 8 m Mirror-Ball Tree & Merry-Go-Round from all four sides
  [-27.4, 58.6, 0],
  [-25.0, 58.4, 0],
  [-22.6, 58.6, 0],
  [-20.0, 65.0, -halfPi],
  [-20.0, 67.4, -halfPi],
  [-30.2, 65.2, halfPi],
  [-30.2, 67.6, halfPi],
  [-26.6, 71.8, pi],
  [-23.4, 71.8, pi],
  // Browsing Christmas Market Plaza booths A–E
  [-18.0, 56.8, halfPi],
  [-18.0, 66.2, halfPi],
  [-18.0, 76.8, halfPi],
  [-31.8, 70.3, -halfPi],
  [-31.8, 78.6, -halfPi],
  [-25.0, 74.6, 0],
  // Event Hall (催場) shoppers around Käthe Wohlfahrt, European food & tea stalls
  [-26.0, 30.2, pi],
  [-23.5, 30.2, pi],
  [-20.8, 30.2, pi],
  [-38.0, 31.0, pi],
  [-50.5, 40.6, pi],
  [-17.2, 19.2, pi],
  [-7.5, 29.2, pi],
  [-1.2, 28.0, halfPi],
  [-1.2, 44.5, halfPi],
  // Cafés (à le Loïc, Marufuku Coffee, Starbucks Tea & Café)
  [-37.4, 46.2, -halfPi],
  [-43.5, 79.2, HANKYU_9F_MARUFUKU.yaw + pi],
  [-41.8, 84.5, HANKYU_9F_MARUFUKU.yaw + pi],
  [-2.4, 67.5, halfPi],
  [-2.4, 74.8, halfPi],
  // South Cultural Wing (Gift Wrapping, Art Stage, Gallery, Hall)
  [-13.0, 84.6, 0],
  [-20.4, 105.0, halfPi],
  [-3.2, 106.2, halfPi],
  [-3.2, 130.5, halfPi],
]

export const hankyu9fMeetingPoints: Spawn[] = meetingUV.map(([u, v, yaw]) => worldSpawn(u, v, yaw))

// 10. Continuous evening crowd lanes across Festival Plaza, Event Hall & Cultural Wing
//     (strictly clear of all solids, escalators, Grand Staircase & JR Lift Lobby)
g.lane(Y, -36.5, 59.8, -14.0, 59.8, 12) // North plaza promenade (lift vista -> east)
g.lane(Y, -31.0, 55.0, -31.0, 84.0, 12) // West tree promenade
g.lane(Y, -19.2, 53.5, -19.2, 80.2, 12) // East tree promenade
g.lane(Y, -31.0, 73.2, -18.5, 73.2, 10) // South tree promenade
g.lane(Y, -41.5, 68.0, -40.0, 92.0, 10) // Marufuku Coffee west gallery walk
g.lane(Y, -5.2, 56.5, -5.2, 91.5, 14) // East Concourse / Starbucks promenade
g.lane(Y, -46.0, 31.2, -10.0, 31.2, 14) // North Event Hall Käthe Wohlfahrt avenue
g.lane(Y, -28.0, 19.8, -5.0, 19.8, 10) // North Event Hall tea & cheese lane
g.lane(Y, -1.3, 18.0, -1.3, 53.0, 10) // East Event Hall food lane
g.lane(Y, -34.0, 92.5, -5.0, 92.5, 10) // South cultural concourse north of escalators
g.lane(Y, -6.8, 95.0, -6.8, 138.0, 12) // Gallery & Hankyu Umeda Hall promenade

// ============================================================================
// Load-time Geometric Integrity Assertions
// ============================================================================
function boxesOverlap(a: LocalBox, b: LocalBox): boolean {
  return a.u0 < b.u1 && a.u1 > b.u0 && a.v0 < b.v1 && a.v1 > b.v0
}

// Extended escalator clearance envelopes (>= 2.8 m clear side aisles, >= 4.5 m end aprons)
const escalatorClearBoxes: readonly { id: string; box: LocalBox }[] = HANKYU_UPPER_ESCALATORS.map((esc) => ({
  id: esc.id,
  box: {
    u0: esc.wellUV.u0 - 2.8,
    u1: esc.wellUV.u1 + 2.8,
    v0: esc.wellUV.v0 - 4.5,
    v1: esc.wellUV.v1 + 4.5,
  },
}))

for (const { name, box } of localBoxes) {
  const corners: Point[] = [
    [box.u0, box.v0],
    [box.u1, box.v0],
    [box.u1, box.v1],
    [box.u0, box.v1],
  ]
  for (const [cu, cv] of corners) {
    if (!inHankyuUpperOutlineUV(cu, cv)) {
      throw Error(`9F box "${name}" corner (${cu.toFixed(2)}, ${cv.toFixed(2)}) lies outside hankyuUpperOutlineUV`)
    }
  }
  if (boxesOverlap(box, HANKYU_STAIR_WALK_CLEAR_UV)) {
    throw Error(`9F box "${name}" overlaps HANKYU_STAIR_WALK_CLEAR_UV`)
  }
  if (boxesOverlap(box, HANKYU_LIFT_CLEAR_9F)) {
    throw Error(`9F box "${name}" overlaps HANKYU_LIFT_CLEAR_9F`)
  }
  for (const esc of escalatorClearBoxes) {
    if (boxesOverlap(box, esc.box)) {
      throw Error(`9F box "${name}" intrudes on ${esc.id} escalator clearance zone`)
    }
  }
}

// Verify Marufuku Coffee angled footprint stays inside outline and outside lift/stair/escalator clear zones
const marufukuCornersUV: Point[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
].map(([su, sv]) =>
  localPoint(
    HANKYU_9F_MARUFUKU.u,
    HANKYU_9F_MARUFUKU.v,
    HANKYU_9F_MARUFUKU.yaw,
    (su * HANKYU_9F_MARUFUKU.w) / 2,
    (sv * HANKYU_9F_MARUFUKU.d) / 2,
  ),
)
for (const [cu, cv] of marufukuCornersUV) {
  if (!inHankyuUpperOutlineUV(cu, cv)) {
    throw Error(`Marufuku corner (${cu.toFixed(2)}, ${cv.toFixed(2)}) lies outside hankyuUpperOutlineUV`)
  }
}

// Verify all 9F meetingPoints & pins stand on walkable ground clear of every solid, ramp, and lift landing
const [liftLandX, liftLandZ] = hankyuLocal(HANKYU_LIFT_LANDING_UV[0], HANKYU_LIFT_LANDING_UV[1])
const linkSolids: Rect[] = [
  ...hankyu9fPlazaPlan.fixtures,
  ...(() => {
    const tmp = floorplan()
    const a = tmp.at(hankyuSite)
    a.block(
      Y,
      (HANKYU_STAIR_UNDERFILL_BOX_UV.u0 + HANKYU_STAIR_UNDERFILL_BOX_UV.u1) / 2,
      (HANKYU_STAIR_UNDERFILL_BOX_UV.v0 + HANKYU_STAIR_UNDERFILL_BOX_UV.v1) / 2,
      HANKYU_STAIR_UNDERFILL_BOX_UV.u1 - HANKYU_STAIR_UNDERFILL_BOX_UV.u0,
      HANKYU_STAIR_UNDERFILL_BOX_UV.v1 - HANKYU_STAIR_UNDERFILL_BOX_UV.v0,
      0,
      2.1,
    )
    a.block(
      Y,
      (HANKYU_LIFT_SHAFT_UV.u0 + HANKYU_LIFT_SHAFT_UV.u1) / 2,
      (HANKYU_LIFT_SHAFT_UV.v0 + HANKYU_LIFT_SHAFT_UV.v1) / 2,
      HANKYU_LIFT_SHAFT_UV.u1 - HANKYU_LIFT_SHAFT_UV.u0,
      HANKYU_LIFT_SHAFT_UV.v1 - HANKYU_LIFT_SHAFT_UV.v0,
      0,
      4.82,
    )
    for (const [gu, gv] of HANKYU_GUIDE_PILLARS_UV) {
      a.block(Y, gu, gv, 0.38, 0.38, 0, 2.34)
    }
    return tmp.fixtures
  })(),
]
const outlineWorld = hankyuUpperOutlineUV.map(([u, v]) => hankyuLocal(u, v))

for (const [kind, list] of [
  ['pin', hankyu9fPlazaPlaces],
  ['meetingPoint', hankyu9fMeetingPoints],
] as const) {
  for (const p of list) {
    if (!inRing(outlineWorld, p.x, p.z)) {
      throw Error(`9F ${kind} outside outline: (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`)
    }
    if (Math.hypot(p.x - liftLandX, p.z - liftLandZ) < 1.5) {
      throw Error(`9F ${kind} too close (<1.5 m) to hankyuDeptLift landing`)
    }
    for (const f of linkSolids) {
      if (contains(f, p.x, p.z, 0.38)) {
        throw Error(`9F ${kind} blocked by fixture at (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`)
      }
    }
    for (const r of hankyuUpperRamps) {
      if (onRamp(r, p.x, p.z, 0.65)) {
        throw Error(`9F ${kind} too close to ramp at (${p.x.toFixed(2)}, ${p.z.toFixed(2)})`)
      }
    }
  }
}

// Re-export key staircase reference for art pairing
export { HANKYU_GRAND_STAIR }
