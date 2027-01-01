import {
  localPoint,
  orientedRect,
  rampPoint,
  type Lane,
  type Place,
  type Point,
  type Rect,
  type Seat,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import type { SurveySpot } from '../../surveySpots.ts'
import { izumi, izumiColumns, underground } from './undergroundLayout.ts'

// ============================================================================
// Wave 4 — Whity Umeda B1 Underground Deep Completion & Izumi Surface Canopies
//          Benchmark: 2026-12-15 18:18 JST (Pure Node-safe layout contract)
//
// Zero Three.js / Canvas / DOM imports — safe under `node --experimental-strip-types`.
//
// Architectural & Spatial Invariants:
//   1. B1 floor is y = -6.000 (rendered at -5.997); all floor inlays sit at
//      y = -5.985 (strictly non-coplanar).
//   2. B1 structural soffit sits at y = -1.70 (enclosure -1.66); all custom
//      ceiling geometry in whityDepthArt.ts stays strictly inside y in [-2.05, -1.72].
//   3. Zero overlap with existing sanbangaiLayout/sanbangaiArcades (Petit Champs
//      middle rows & North Mall 1 mid corridor), eastMall, nomoka, transferLayout
//      (M16 / T20 gates, lockers, videoPiers), depachikaLayout (Hankyu Doors 1–2),
//      or Wave 4 w4-underground-lifts #7 Izumi EV (east side between M-13 & M-14).
//   4. Sunny Terrace HEP FIVE B1 east portal leaves >= 9.0 m open doorway for
//      Wave 5 HEP FIVE B1 connection.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

export const WHITY_B1_Y = -6
export const WHITY_SURFACE_Y = 0
export const WHITY_INLAY_Y = -5.985
export const WHITY_CEIL_MIN_Y = -2.05
export const WHITY_CEIL_MAX_Y = -1.72

export type WhityZoneId =
  | 'sunnyTerrace'
  | 'petitChamps'
  | 'northMall1'
  | 'northMall2'
  | 'centerMall'
  | 'faruru'
  | 'mikke'
  | 'southMall'
  | 'izumi'

export type WhityShopStyle =
  | 'ankerFlagship'
  | 'cafeWarm'
  | 'cafeBreak'
  | 'izakayaWood'
  | 'sweetsBoutique'
  | 'fashionClean'
  | 'eyewearBright'
  | 'pharmacyBright'
  | 'bookstoreWarm'
  | 'flowerShop'
  | 'lushBlack'
  | 'musicCraft'
  | 'lotteryRed'

export type WhityShopSpec = {
  readonly id: string
  readonly zone: WhityZoneId
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly x: number
  readonly z: number
  /** Front normal faces along local +Z of `yaw`; width spans local X, depth spans local Z. */
  readonly yaw: number
  readonly width: number
  readonly depth: number
  readonly height: number
  readonly style: WhityShopStyle
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly staffed?: boolean
  readonly staffRole?: 'food' | 'retail'
}

export type WhityColumnStyle = 'goldBanded' | 'blackLightbox' | 'silverRing' | 'brownTanimachi'

export type WhityColumnSpec = {
  readonly id: string
  readonly zone: WhityZoneId
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly w: number
  readonly d: number
  readonly height: number
  readonly style: WhityColumnStyle
  readonly labelJp?: string
  readonly labelEn?: string
  readonly arrow?: 'left' | 'right' | 'up'
}

export type WhityBenchSpec = {
  readonly id: string
  readonly zone: WhityZoneId
  readonly x: number
  readonly z: number
  /** Front of bench faces local +Z of `yaw`. */
  readonly yaw: number
  readonly width: number
  readonly depth: number
}

export type WhityPortalSpec = {
  readonly id: string
  readonly zone: WhityZoneId
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly span: number
  readonly style:
    | 'hepFive'
    | 'petitChamps'
    | 'petitNorthLed'
    | 'northMall1'
    | 'northMall2'
    | 'centerNeon'
    | 'faruru'
    | 'mikke'
    | 'southMall'
  readonly jp: string
  readonly en: string
  readonly sub?: string
  readonly pierOffset?: number
  readonly pierW?: number
  readonly pierD?: number
}

export type WhityCorridorSpan = {
  readonly id: string
  readonly zone: WhityZoneId
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
  readonly width: number
}

export type WhityIzumiPlanterSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly w: number
  readonly d: number
  readonly arch: boolean
}

export type WhityIzumiCanopySpec = {
  readonly id: string
  readonly code: 'M-14' | 'M-13' | 'M-9' | 'M-10'
  readonly titleJp: string
  readonly titleEn: string
  readonly fromX: number
  readonly fromZ: number
  readonly toX: number
  readonly toZ: number
  readonly dx: number
  readonly dz: number
  readonly yaw: number
  readonly halfW: number
  readonly length: number
  /** Post centers strictly outside the stair well at y = 0. */
  readonly posts: readonly { readonly x: number; readonly z: number; readonly t: number; readonly side: -1 | 1 }[]
}

// Helper for aligning elements along a corridor segment [x0,z0] -> [x1,z1]
function segFrame(x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  const yaw = Math.atan2(x1 - x0, z1 - z0)
  return {
    len,
    yaw,
    at: (u: number, v: number): Point => localPoint(x0, z0, yaw, u, v),
    /**
     * Builds a wall-flush shop bay on side (-1 = right of travel, +1 = left of travel)
     * with its outer back edge at `wallDist` from centerline and front face facing inward.
     */
    shop: (
      id: string,
      zone: WhityZoneId,
      side: -1 | 1,
      vMid: number,
      width: number,
      depth: number,
      wallDist: number,
      jp: string,
      en: string,
      sub: string,
      style: WhityShopStyle,
      bg: string,
      fg: string,
      accent: string,
      staffed = false,
      staffRole: 'food' | 'retail' = 'retail',
    ): WhityShopSpec => {
      const [x, z] = localPoint(x0, z0, yaw, side * (wallDist - depth / 2), vMid)
      const faceYaw = yaw - side * halfPi
      return {
        id,
        zone,
        jp,
        en,
        sub,
        x,
        z,
        yaw: faceYaw,
        width,
        depth,
        height: 3.88,
        style,
        bg,
        fg,
        accent,
        staffed,
        staffRole,
      }
    },
  }
}

// ============================================================================
// 1. Canonical Zone Corridor Frames
// ============================================================================
const segSunnyHep = segFrame(354, 42, 364, 36)
const segPetitSouth = segFrame(354, 42, 386, -53)
const segPetitNorth = segFrame(406, -101, 421, -152)
const segNM1South = segFrame(247, 209, 270, 177)
const segNM1North = segFrame(337, 86, 354, 42)
const segNM2 = segFrame(278, 172, 336, 151)
const segCenterWest = segFrame(151, 173, 205, 193)
const segCenterEast = segFrame(205, 193, 247, 209)
const segFaruruEW1 = segFrame(170, 146, 192, 154)
const segFaruruEW2 = segFrame(192, 154, 215, 165)
const segFaruruNS = segFrame(215, 165, 205, 193)
const segMikkeNS = segFrame(205, 193, 198, 260)
const segMikkeEW = segFrame(158, 252, 198, 260)
const segSouthN1 = segFrame(247, 209, 228, 230)
const segSouthN2 = segFrame(228, 230, 216, 267)
const segSouthMain = segFrame(216, 267, 188, 377)

// ============================================================================
// 2. Sunny Terrace Landmark Spec (Santa Village Island, Info Desk + AED, Grid)
// ============================================================================
export const SUNNY_TERRACE_CENTER = { x: 354.0, z: 39.6, yaw: segSunnyHep.yaw } as const

// Compact 2.1 x 2.1 m seasonal festive showcase island leaving >= 3.5 m circulation all around
export const sunnySantaVillage = {
  x: 354.0,
  z: 39.6,
  yaw: segSunnyHep.yaw,
  w: 2.1,
  d: 2.1,
  height: 2.65,
} as const

// Curved i Information Counter + AED tucked cleanly in the NW Sunny Terrace wall niche
export const sunnyInfoCounter = {
  x: 351.8,
  z: 33.4,
  yaw: halfPi,
  w: 3.4,
  d: 0.98,
  height: 2.45,
} as const

// ============================================================================
// 3. Columns Across Sunny Terrace, Center Mall, FARURU & South Mall
// ============================================================================
export const whityDepthColumns: readonly WhityColumnSpec[] = [
  // Zone 1 — Sunny Terrace: 3 signature gold-banded white round columns
  {
    id: 'sunnyColNW',
    zone: 'sunnyTerrace',
    x: 348.2,
    z: 38.2,
    yaw: segSunnyHep.yaw,
    w: 0.86,
    d: 0.86,
    height: 4.02,
    style: 'goldBanded',
  },
  {
    id: 'sunnyColSW',
    zone: 'sunnyTerrace',
    x: 348.4,
    z: 44.6,
    yaw: segSunnyHep.yaw,
    w: 0.86,
    d: 0.86,
    height: 4.02,
    style: 'goldBanded',
  },
  {
    id: 'sunnyColNE',
    zone: 'sunnyTerrace',
    x: 356.6,
    z: 35.4,
    yaw: segSunnyHep.yaw,
    w: 0.86,
    d: 0.86,
    height: 4.02,
    style: 'goldBanded',
  },

  // Zone 4 — Center Mall: 3 black Whity digital lightbox columns (south side of 13 m wide corridor)
  ...([20, 34] as const).map((v, i) => {
    const [x, z] = segCenterWest.at(-2.55, v)
    return {
      id: `centerLightboxW${i + 1}`,
      zone: 'centerMall' as const,
      x,
      z,
      yaw: segCenterWest.yaw,
      w: 0.64,
      d: 0.94,
      height: 3.18,
      style: 'blackLightbox' as const,
      labelJp: i === 0 ? 'Whity うめだ' : 'クリスマス2026',
      labelEn: i === 0 ? 'WHITY UMEDA' : 'HAPPY CHRISTMAS TOWN',
    }
  }),
  (() => {
    const [x, z] = segCenterEast.at(-2.55, 22)
    return {
      id: 'centerLightboxE1',
      zone: 'centerMall' as const,
      x,
      z,
      yaw: segCenterEast.yaw,
      w: 0.64,
      d: 0.94,
      height: 3.18,
      style: 'blackLightbox' as const,
      labelJp: '泉の広場・東梅田',
      labelEn: 'IZUMI / HIGASHI-UMEDA',
    }
  })(),

  // Zone 5 — FARURU: 3 silver-ringed white round columns (offset cleanly leaving >= 6.8 m clear aisle)
  (() => {
    const [x, z] = segFaruruEW1.at(2.8, 13)
    return {
      id: 'faruruCol1',
      zone: 'faruru' as const,
      x,
      z,
      yaw: segFaruruEW1.yaw,
      w: 0.84,
      d: 0.84,
      height: 4.02,
      style: 'silverRing' as const,
    }
  })(),
  (() => {
    const [x, z] = segFaruruEW2.at(-3.1, 12)
    return {
      id: 'faruruCol2',
      zone: 'faruru' as const,
      x,
      z,
      yaw: segFaruruEW2.yaw,
      w: 0.84,
      d: 0.84,
      height: 4.02,
      style: 'silverRing' as const,
    }
  })(),
  (() => {
    const [x, z] = segFaruruNS.at(2.85, 14.5)
    return {
      id: 'faruruCol3',
      zone: 'faruru' as const,
      x,
      z,
      yaw: segFaruruNS.yaw,
      w: 0.84,
      d: 0.84,
      height: 4.02,
      style: 'silverRing' as const,
    }
  })(),

  // Zone 7 — South Mall: 3 brown circular-ring columns for Tanimachi Line 東梅田駅
  (() => {
    const [x, z] = segSouthN1.at(3.4, 16)
    return {
      id: 'southColT20A',
      zone: 'southMall' as const,
      x,
      z,
      yaw: segSouthN1.yaw,
      w: 0.86,
      d: 0.86,
      height: 4.02,
      style: 'brownTanimachi' as const,
      labelJp: '地下鉄 谷町線 東梅田駅',
      labelEn: 'Higashi-Umeda Sta.',
      arrow: 'up' as const,
    }
  })(),
  (() => {
    const [x, z] = segSouthN2.at(3.3, 10)
    return {
      id: 'southColT20B',
      zone: 'southMall' as const,
      x,
      z,
      yaw: segSouthN2.yaw,
      w: 0.86,
      d: 0.86,
      height: 4.02,
      style: 'brownTanimachi' as const,
      labelJp: '地下鉄 谷町線 東梅田駅',
      labelEn: 'Higashi-Umeda Sta.',
      arrow: 'left' as const,
    }
  })(),
  (() => {
    const [x, z] = segSouthN2.at(3.4, 24)
    return {
      id: 'southColT20C',
      zone: 'southMall' as const,
      x,
      z,
      yaw: segSouthN2.yaw,
      w: 0.86,
      d: 0.86,
      height: 4.02,
      style: 'brownTanimachi' as const,
      labelJp: '地下鉄 谷町線 東梅田駅',
      labelEn: 'Higashi-Umeda Sta.',
      arrow: 'left' as const,
    }
  })(),
]

// ============================================================================
// 4. Overhead Glowing Portals & Archways (Strictly Headroom >= 3.12 m,
//    Every Beam & Pier Strictly >= 0.40 m Clear of All Shopfront Fascias!)
// ============================================================================
export const whityDepthPortals: readonly WhityPortalSpec[] = [
  // Zone 1 — Sunny Terrace east-side HEP FIVE B1 portal archway (open 8.62 m >= 8.5 m for Wave 5,
  // positioned cleanly east of Petit Champs view & sunnyColNE)
  (() => {
    const [x, z] = segSunnyHep.at(0, 9.6)
    return {
      id: 'portalHepFiveB1',
      zone: 'sunnyTerrace' as const,
      x,
      z,
      yaw: segSunnyHep.yaw,
      span: 9.7,
      style: 'hepFive' as const,
      jp: 'HEP FIVE  B1  ENTRANCE',
      en: 'at HEP FIVE  H-28 / H-30',
      sub: 'ヘップファイブ 地下入口',
      pierOffset: 4.6,
      pierW: 0.58,
      pierD: 0.58,
    }
  })(),
  // Zone 2 — Petit Champs south purple-pink/white Whity プチシャン portal header
  (() => {
    const [x, z] = segPetitSouth.at(0, 16.0)
    return {
      id: 'portalPetitSouth',
      zone: 'petitChamps' as const,
      x,
      z,
      yaw: segPetitSouth.yaw,
      span: 8.6,
      style: 'petitChamps' as const,
      jp: 'Whity  プチシャン',
      en: 'SHOPPING TOWN  PETIT CHAMPS',
      pierOffset: 4.5,
      pierW: 0.46,
      pierD: 0.46,
    }
  })(),
  // Zone 2 — Petit Champs North Plaza orange dot-matrix LED landmark
  (() => {
    const [x, z] = segPetitNorth.at(0, 48.2)
    return {
      id: 'portalPetitNorthLed',
      zone: 'petitChamps' as const,
      x,
      z,
      yaw: segPetitNorth.yaw,
      span: 8.4,
      style: 'petitNorthLed' as const,
      jp: 'プチシャン北広場',
      en: 'H-1 NU茶屋町・阪急三番街  |  H-2 ヤンマー・大阪工大',
    }
  })(),
  // Zone 3 — North Mall 1 glowing portal beams (strictly clear of nm1VieDeFrance / nm1Akagakiya)
  (() => {
    const [x, z] = segNM1South.at(0, 14.8)
    return {
      id: 'portalNorthMall1South',
      zone: 'northMall1' as const,
      x,
      z,
      yaw: segNM1South.yaw,
      span: 8.4,
      style: 'northMall1' as const,
      jp: 'NORTH MALL 1',
      en: 'ノースモール 1  ·  グルメ・カフェ',
    }
  })(),
  (() => {
    const [x, z] = segNM1North.at(0, 39.8)
    return {
      id: 'portalNorthMall1North',
      zone: 'northMall1' as const,
      x,
      z,
      yaw: segNM1North.yaw,
      span: 8.4,
      style: 'northMall1' as const,
      jp: 'NORTH MALL 1',
      en: 'サニーテラス・HEP FIVE 方面',
    }
  })(),
  // Zone 3 — North Mall 2 glowing portal beam
  (() => {
    const [x, z] = segNM2.at(0, 24.5)
    return {
      id: 'portalNorthMall2',
      zone: 'northMall2' as const,
      x,
      z,
      yaw: segNM2.yaw,
      span: 9.2,
      style: 'northMall2' as const,
      jp: 'NORTH MALL 2',
      en: 'ノースモール 2  ·  OSビル・阪急東通方面',
    }
  })(),
  // Zone 4 — Center Mall west pink-purple neon wireframe WHITY UMEDA portal
  (() => {
    const [x, z] = segCenterWest.at(0, 12.5)
    return {
      id: 'portalCenterNeon',
      zone: 'centerMall' as const,
      x,
      z,
      yaw: segCenterWest.yaw,
      span: 9.4,
      style: 'centerNeon' as const,
      jp: 'WHITY UMEDA',
      en: 'ホワイティうめだ  センターモール',
    }
  })(),
  // Zone 5 — FARURU metallic portal headers (center junction + west approach)
  (() => {
    const [x, z] = segFaruruNS.at(0, 22.8)
    return {
      id: 'portalFaruruSouth',
      zone: 'faruru' as const,
      x,
      z,
      yaw: segFaruruNS.yaw,
      span: 7.8,
      style: 'faruru' as const,
      jp: 'FARURU',
      en: 'ファルル  ·  WHITE FOREST 2026',
    }
  })(),
  (() => {
    const [x, z] = segFaruruEW1.at(0, 11.0)
    return {
      id: 'portalFaruruWest',
      zone: 'faruru' as const,
      x,
      z,
      yaw: segFaruruEW1.yaw,
      span: 8.2,
      style: 'faruru' as const,
      jp: 'FARURU',
      en: '阪急百貨店・センターモール方面',
    }
  })(),
  // Zone 6 — mikke portals (north Center Mall mouth + west DIAMOR mouth, strictly clear of mkHistoire)
  (() => {
    const [x, z] = segMikkeNS.at(0, 9.6)
    return {
      id: 'portalMikkeNorth',
      zone: 'mikke' as const,
      x,
      z,
      yaw: segMikkeNS.yaw,
      span: 7.8,
      style: 'mikke' as const,
      jp: 'mikke',
      en: 'ミッケ  ·  FASHION & LIFESTYLE · ANKER STORE',
    }
  })(),
  (() => {
    const [x, z] = segMikkeEW.at(0, 11.2)
    return {
      id: 'portalMikkeWest',
      zone: 'mikke' as const,
      x,
      z,
      yaw: segMikkeEW.yaw,
      span: 7.8,
      style: 'mikke' as const,
      jp: 'mikke',
      en: 'ミッケ  ·  サウスモール・東梅田駅方面',
    }
  })(),
  // Zone 7 — South Mall glowing portal beam (strictly north & laterally clear of smInfoLottery!)
  (() => {
    const [x, z] = segSouthN1.at(0, 5.8)
    return {
      id: 'portalSouthMall',
      zone: 'southMall' as const,
      x,
      z,
      yaw: segSouthN1.yaw,
      span: 8.4,
      style: 'southMall' as const,
      jp: 'SOUTH MALL',
      en: 'サウスモール  ·  谷町線 東梅田駅・大阪駅前第4ビル',
    }
  })(),
]

// ============================================================================
// 5. Wall-Flush Authentic 2026 Shopfront Bays Across All Whity Zones
//    Strictly placed in open wall stretches (ZERO overlap with existing
//    sanbangaiLayout passageRows, depachikaLayout doors, or T20 gates/lockers;
//    central clear aisle >= 5.4 m everywhere, typically 8–11 m!).
// ============================================================================
export const whityDepthShops: readonly WhityShopSpec[] = [
  // ---- Zone 2: Petit Champs (open south entry z=20..34, mid-west z=-48..-32, north plaza z=-151..-132) ----
  segPetitSouth.shop(
    'pcKokumin',
    'petitChamps',
    -1,
    21.0,
    6.2,
    0.85,
    5.65,
    'コクミン プチシャン店',
    'KoKuMiN DRUGSTORE',
    '医薬品・コスメ・日用品',
    'pharmacyBright',
    '#15559c',
    '#ffffff',
    '#f2c94c',
  ),
  segPetitSouth.shop(
    'pcBrickHouse',
    'petitChamps',
    1,
    21.0,
    6.2,
    0.85,
    5.65,
    'BRICK HOUSE',
    'BRICK HOUSE SHIRTS',
    '東京シャツ・ドレスシャツ',
    'fashionClean',
    '#1f2d42',
    '#f8f5ee',
    '#d0a968',
  ),
  segPetitSouth.shop(
    'pcQsic',
    'petitChamps',
    1,
    80.0,
    6.2,
    0.85,
    5.65,
    '中古楽器専門店 Qsic',
    'QSIC MUSIC INSTRUMENTS',
    'ギター・エフェクター・楽器買取',
    'musicCraft',
    '#1e2026',
    '#fff6e4',
    '#e37a32',
    true,
    'retail',
  ),
  segPetitSouth.shop(
    'pcAuStyle',
    'petitChamps',
    1,
    87.0,
    6.2,
    0.85,
    5.65,
    'au Style プチシャン',
    'au Style UMEDA',
    'スマートフォン・UQモバイル',
    'eyewearBright',
    '#eb5505',
    '#ffffff',
    '#ffd9b3',
  ),
  segPetitNorth.shop(
    'pcEyeCity',
    'petitChamps',
    -1,
    36.0,
    6.0,
    0.85,
    5.65,
    'アイシティ',
    'eyecity CONTACT LENS',
    'コンタクトレンズ専門店',
    'eyewearBright',
    '#0077c0',
    '#ffffff',
    '#7fd3f7',
  ),
  segPetitNorth.shop(
    'pcTools',
    'petitChamps',
    -1,
    43.0,
    6.2,
    0.85,
    5.65,
    'Tools 梅田店',
    'TOOLS ART & DESIGN',
    'コピック・画材・デザイン文具',
    'musicCraft',
    '#2a2b30',
    '#ffffff',
    '#e43b44',
  ),
  segPetitNorth.shop(
    'pcNaturalKitchen',
    'petitChamps',
    1,
    37.5,
    6.4,
    0.85,
    5.65,
    'NATURAL KITCHEN',
    'NATURAL KITCHEN &',
    'ナチュラル雑貨・キッチン小物',
    'sweetsBoutique',
    '#f4efe4',
    '#4a3a2c',
    '#8ca878',
  ),
  segPetitNorth.shop(
    'pcMisugi',
    'petitChamps',
    1,
    44.5,
    6.0,
    0.85,
    5.65,
    '美スギ プチシャン店',
    'MISUGI COSMETICS',
    'コスメ・スキンケア専門店',
    'sweetsBoutique',
    '#3e2534',
    '#fff5f8',
    '#e89bb8',
  ),

  // ---- Zone 3: North Mall 1 (South hub approach & North Sunny Terrace segment) ----
  segNM1South.shop(
    'nm1VieDeFrance',
    'northMall1',
    1,
    21.0,
    7.2,
    0.85,
    5.7,
    'VIE DE FRANCE',
    'VIE DE FRANCE BAKERY',
    '焼きたてパン・ベーカリーカフェ',
    'cafeWarm',
    '#1c3c6e',
    '#ffffff',
    '#e6b968',
  ),
  segNM1South.shop(
    'nm1Kiefel',
    'northMall1',
    1,
    29.0,
    6.8,
    0.85,
    5.7,
    'KIEFEL カフェ',
    'KIEFEL COFFEE',
    '自家焙煎コーヒー・スイーツ',
    'cafeWarm',
    '#4a2b1d',
    '#fff5e4',
    '#d9a45c',
  ),
  segNM1South.shop(
    'nm1Tullys',
    'northMall1',
    -1,
    22.5,
    7.2,
    0.85,
    5.7,
    'タリーズコーヒー & TEA',
    "TULLY'S COFFEE & TEA",
    'スペシャルティコーヒー・紅茶',
    'cafeWarm',
    '#274534',
    '#fff8ec',
    '#d69c46',
  ),
  segNM1North.shop(
    'nm1Katsu',
    'northMall1',
    1,
    9.0,
    6.4,
    0.85,
    5.65,
    '串かつ料理 活',
    'KUSHIKATSU KATSU',
    '旬の創作串かつ専門店',
    'izakayaWood',
    '#2c221c',
    '#fff3dc',
    '#d9843b',
  ),
  segNM1North.shop(
    'nm1Misdo',
    'northMall1',
    1,
    16.0,
    6.4,
    0.85,
    5.65,
    'ミスタードーナツ',
    'mister Donut',
    'ドーナツ・飲茶・カフェ',
    'cafeWarm',
    '#7c2d1f',
    '#fff7e8',
    '#f2b644',
  ),
  segNM1North.shop(
    'nm1Amano',
    'northMall1',
    1,
    23.0,
    6.4,
    0.85,
    5.65,
    'きしめん あまの',
    'KISHIMEN AMANO',
    '手打きしめん・うどん',
    'izakayaWood',
    '#2e3848',
    '#fbf5e8',
    '#d4b06a',
  ),
  segNM1North.shop(
    'nm1Yukari',
    'northMall1',
    1,
    29.5,
    6.0,
    0.85,
    5.65,
    'お好み焼 ゆかり',
    'OKONOMIYAKI YUKARI',
    '大阪名物 お好み焼・鉄板焼',
    'izakayaWood',
    '#5e1e1a',
    '#fff5e4',
    '#e4a846',
  ),
  segNM1North.shop(
    'nm1Akagakiya',
    'northMall1',
    1,
    35.8,
    5.8,
    0.85,
    5.65,
    '赤垣屋 梅田店',
    'AKAGAKIYA STANDING BAR',
    '大阪老舗 大衆立呑み処',
    'izakayaWood',
    '#3d211b',
    '#fff4de',
    '#e06236',
  ),
  segNM1North.shop(
    'nm1Doutor',
    'northMall1',
    -1,
    11.0,
    7.0,
    0.85,
    5.65,
    'ドトールコーヒーショップ',
    'DOUTOR COFFEE SHOP',
    'ミラノサンド・珈琲',
    'cafeWarm',
    '#3c2a1e',
    '#ffe052',
    '#f2c94c',
  ),
  segNM1North.shop(
    'nm1Sushikin',
    'northMall1',
    -1,
    19.0,
    7.0,
    0.85,
    5.65,
    '梅田酒場 すし金',
    'SUSHIKIN IZAKAYA',
    '寿司・海鮮酒場',
    'izakayaWood',
    '#1f2d3a',
    '#fff5e4',
    '#d69c46',
  ),

  // ---- Zone 3: North Mall 2 (14 m wide gourmet wing, open east of x = 296 -> v in [22..59]) ----
  segNM2.shop(
    'nm2Sashisu',
    'northMall2',
    1,
    30.0,
    8.2,
    0.9,
    6.8,
    'すし酒場 さしす',
    'SUSHI SAKABA SASHISU',
    '行列の絶えない大衆寿司酒場',
    'izakayaWood',
    '#1f3246',
    '#fff8ec',
    '#e0b458',
    true,
    'food',
  ),
  segNM2.shop(
    'nm2Doyama',
    'northMall2',
    1,
    39.2,
    8.2,
    0.9,
    6.8,
    '堂山食堂',
    'DOYAMA SHOKUDO',
    '名物ハムカツ・大衆食堂酒場',
    'izakayaWood',
    '#5c241c',
    '#fff5e2',
    '#e8983c',
  ),
  segNM2.shop(
    'nm2Uochika',
    'northMall2',
    1,
    48.4,
    8.0,
    0.9,
    6.8,
    'ウオチカ。',
    'UOCHIKA SEAFOOD BAR',
    '鮮魚バル・日本酒と小料理',
    'izakayaWood',
    '#233a3d',
    '#f8f5ec',
    '#7cc4c0',
  ),
  segNM2.shop(
    'nm2Kouhaku',
    'northMall2',
    -1,
    30.0,
    8.2,
    0.9,
    6.8,
    'フレンチおでん 赤白',
    'KOUHAKU FRENCH ODEN',
    'ワイン＆フレンチおでん',
    'cafeWarm',
    '#541a24',
    '#fff8ee',
    '#e4bf74',
    true,
    'food',
  ),
  segNM2.shop(
    'nm2Daruma',
    'northMall2',
    -1,
    39.2,
    8.2,
    0.9,
    6.8,
    '大阪新世界 串かつだるま',
    'KUSHIKATSU DARUMA',
    '昭和四年創業・元祖串かつ',
    'izakayaWood',
    '#8c1c1e',
    '#fff9e8',
    '#f5c842',
  ),
  segNM2.shop(
    'nm2Bechamel',
    'northMall2',
    -1,
    48.4,
    8.0,
    0.9,
    6.8,
    'Bechamel Cafe',
    'BECHAMEL CAFE',
    '白ドリア＆カフェ・スイーツ',
    'sweetsBoutique',
    '#f5efe6',
    '#342a24',
    '#c89658',
  ),

  // ---- Zone 4: Center Mall (13 m wide corridor: west [151,173]->[205,193] & east [205,193]->[247,209]) ----
  segCenterWest.shop(
    'cmLindt',
    'centerMall',
    1,
    21.0,
    8.2,
    0.9,
    6.3,
    'リンツ ショコラ ブティック',
    'Lindt CHOCOLAT BOUTIQUE',
    'リンドール・スイスプレミアムチョコ',
    'sweetsBoutique',
    '#2a1a1c',
    '#f6dfb0',
    '#d4a84f',
  ),
  segCenterWest.shop(
    'cmWeDonut',
    'centerMall',
    1,
    30.5,
    8.8,
    0.9,
    6.3,
    'We♡donut × TAKAGI COFFEE',
    'WE LOVE DONUT × TAKAGI COFFEE',
    '生ドーナツ＆自家焙煎珈琲',
    'cafeWarm',
    '#2e2124',
    '#fff4f6',
    '#f082a8',
    true,
    'food',
  ),
  segCenterWest.shop(
    'cmPiccolo',
    'centerMall',
    -1,
    21.5,
    7.8,
    0.9,
    6.3,
    'カリーショップ piccoLo',
    'CURRY SHOP PICCOLO',
    '伝統の大阪欧風カリー',
    'cafeWarm',
    '#4d261a',
    '#fff6e4',
    '#e4a844',
  ),
  segCenterWest.shop(
    'cmRivale',
    'centerMall',
    -1,
    31.0,
    8.2,
    0.9,
    6.3,
    '喫茶 リバーレ',
    'CAFE RIVALE',
    'モーニング・ワッフル・珈琲',
    'cafeWarm',
    '#342922',
    '#f8f0e2',
    '#c89c62',
  ),
  segCenterEast.shop(
    'cmAfternoonTea',
    'centerMall',
    1,
    14.5,
    8.4,
    0.9,
    6.3,
    'Afternoon Tea TEAROOM',
    'AFTERNOON TEA TEAROOM / LIVING',
    '紅茶・季節スイーツ＆生活雑貨',
    'sweetsBoutique',
    '#ece7dc',
    '#2e3a32',
    '#6c8c74',
    true,
    'food',
  ),
  segCenterEast.shop(
    'cmMitsuya',
    'centerMall',
    1,
    24.0,
    8.2,
    0.9,
    6.3,
    '心斎橋ミツヤ',
    'SHINSAIBASHI MITSUYA',
    '大阪老舗洋食・あんみつ・パフェ',
    'cafeWarm',
    '#3f221d',
    '#fff6e6',
    '#d99c4e',
  ),
  segCenterEast.shop(
    'cmCafeBreak',
    'centerMall',
    -1,
    19.0,
    10.4,
    0.9,
    6.3,
    'CAFE BREAK',
    'CAFE BREAK  ·  CAKE & COFFEE',
    'ショーケースケーキ＆スペシャリティ珈琲',
    'cafeBreak',
    '#1b1c1f',
    '#ffffff',
    '#e8c474',
    true,
    'food',
  ),

  // ---- Zone 5: FARURU (south walls of EW arm clear of Hankyu Doors 1–2, plus both sides of NS arm) ----
  segFaruruEW1.shop(
    'faLush',
    'faruru',
    -1,
    16.5,
    6.2,
    0.85,
    5.65,
    'LUSH ホワイティうめだ店',
    'LUSH FRESH HANDMADE COSMETICS',
    'バスボム・ナチュラルコスメ',
    'lushBlack',
    '#141517',
    '#ffffff',
    '#82d65a',
    true,
    'retail',
  ),
  segFaruruEW2.shop(
    'faDhc',
    'faruru',
    -1,
    6.5,
    5.8,
    0.85,
    5.65,
    'DHC 直営店',
    'DHC BEAUTY & HEALTH',
    '化粧品・健康食品',
    'fashionClean',
    '#1d3560',
    '#ffffff',
    '#8fb8e6',
  ),
  segFaruruEW2.shop(
    'faZoff',
    'faruru',
    -1,
    13.2,
    6.2,
    0.85,
    5.65,
    'Zoff ホワイティうめだ店',
    'Zoff EYEWEAR',
    'メガネ・サングラス・ブルーライトカット',
    'eyewearBright',
    '#005bb5',
    '#ffffff',
    '#66c2ff',
  ),
  segFaruruEW2.shop(
    'faMeganeIchiba',
    'faruru',
    -1,
    19.8,
    5.8,
    0.85,
    5.65,
    '眼鏡市場',
    'MEGANE ICHIBA',
    'メガネ・補聴器・コンタクト',
    'eyewearBright',
    '#1d2a44',
    '#ffffff',
    '#e04838',
  ),
  segFaruruNS.shop(
    'faDoClasse',
    'faruru',
    -1,
    9.2,
    6.6,
    0.82,
    5.25,
    'DoCLASSE',
    'DoCLASSE FASHION',
    '大人のレディースファッション',
    'fashionClean',
    '#f2ede4',
    '#2a2622',
    '#9c8266',
  ),
  segFaruruNS.shop(
    'faKokumin',
    'faruru',
    -1,
    16.6,
    6.6,
    0.82,
    5.25,
    'コクミン FARURU店',
    'KoKuMiN FARURU',
    'ドラッグ・コスメ・日用品',
    'pharmacyBright',
    '#175296',
    '#ffffff',
    '#f2c94c',
  ),
  segFaruruNS.shop(
    'faRegal',
    'faruru',
    1,
    9.2,
    6.6,
    0.82,
    5.25,
    'REGAL SHOES',
    'REGAL SHOES UMEDA',
    'ビジネス・カジュアルレザーシューズ',
    'fashionClean',
    '#29221d',
    '#f6efe2',
    '#c8a264',
  ),
  segFaruruNS.shop(
    'faTezukuri',
    'faruru',
    1,
    16.6,
    6.6,
    0.82,
    5.25,
    '手作市場',
    'TEZUKURI ICHIBA',
    'ハンドメイドアクセサリー・雑貨',
    'sweetsBoutique',
    '#f6f1e8',
    '#3d322a',
    '#d48e68',
  ),

  // ---- Zone 6: mikke (Flagship Anker Store Select + fashion/lifestyle boutiques) ----
  segMikkeNS.shop(
    'mkSenseOfPlace',
    'mikke',
    -1,
    15.5,
    9.0,
    0.82,
    5.25,
    'SENSE OF PLACE',
    'SENSE OF PLACE by URBAN RESEARCH',
    'トレンドカジュアルファッション',
    'fashionClean',
    '#ece9e2',
    '#242426',
    '#7c766e',
  ),
  segMikkeNS.shop(
    'mkEarPapillonner',
    'mikke',
    -1,
    26.0,
    8.6,
    0.82,
    5.25,
    'ear PAPILLONNER',
    'ear PAPILLONNER BAGS',
    'バッグ・アクセサリー・セレクト雑貨',
    'fashionClean',
    '#2a2729',
    '#f8f4ec',
    '#cfa86c',
  ),
  segMikkeNS.shop(
    'mkTocco',
    'mikke',
    -1,
    36.5,
    8.6,
    0.82,
    5.25,
    'tocco closet',
    'tocco closet',
    'フェミニンレディースファッション',
    'sweetsBoutique',
    '#f7eff0',
    '#4a3238',
    '#e4a4b4',
  ),
  segMikkeNS.shop(
    'mkHirameki',
    'mikke',
    -1,
    47.0,
    8.6,
    0.82,
    5.25,
    'HIRAMEKI.',
    'HIRAMEKI. LEATHER CRAFT',
    'アートレザー財布・革小物',
    'fashionClean',
    '#4e3528',
    '#fbf3e4',
    '#d8a85c',
  ),
  segMikkeNS.shop(
    'mkTutuanna',
    'mikke',
    1,
    16.0,
    8.6,
    0.82,
    5.25,
    'tutuanna',
    'tutuanna SOCKS & INNER',
    '靴下・インナー・ルームウェア',
    'sweetsBoutique',
    '#f5edf0',
    '#3c2a30',
    '#e07a9c',
  ),
  segMikkeNS.shop(
    'mkBleuBleuet',
    'mikke',
    1,
    26.5,
    8.6,
    0.82,
    5.25,
    'Bleu Bleuet',
    'BLEU BLEUET GENERAL STORE',
    'ライフスタイル雑貨・ギフト',
    'fashionClean',
    '#243e5c',
    '#ffffff',
    '#8cb8df',
  ),
  // FLAGSHIP 2025-03-07 Anker Store Select ホワイティうめだ (bright cyan wall & soundcore/NEBULA vitrines!)
  segMikkeNS.shop(
    'mkAnkerStore',
    'mikke',
    1,
    43.0,
    10.4,
    0.92,
    5.25,
    'Anker Store Select ホワイティうめだ',
    'ANKER STORE SELECT · soundcore · NEBULA',
    '充電機器・オーディオ・プロジェクター直営店',
    'ankerFlagship',
    '#00a9e0',
    '#ffffff',
    '#0077b6',
    true,
    'retail',
  ),
  segMikkeEW.shop(
    'mkHistoire',
    'mikke',
    1,
    17.0,
    7.8,
    0.82,
    5.25,
    'Histoire',
    'HISTOIRE ACCESSORIES',
    'ヘアアクセサリー・ピアス・雑貨',
    'sweetsBoutique',
    '#f4efe8',
    '#3b332e',
    '#c8a26e',
  ),
  segMikkeEW.shop(
    'mkBeBirth',
    'mikke',
    -1,
    22.5,
    8.2,
    0.82,
    5.25,
    'BE BIRTH 美スギ',
    'BE BIRTH MISUGI',
    'セレクトコスメ・ビューティー',
    'sweetsBoutique',
    '#3c2632',
    '#fff5f8',
    '#e496b2',
  ),

  // ---- Zone 7: South Mall (Red 案内所・宝くじ + 旭屋書店 + 阪神ドラッグ + 丹青堂 + 花直園芸 + SANRINO) ----
  segSouthN1.shop(
    'smInfoLottery',
    'southMall',
    -1,
    11.5,
    8.2,
    0.85,
    5.65,
    '案内所・宝くじ 夢ステーション',
    'INFORMATION & LOTTERY',
    'ホワイティうめだ案内所・宝くじ売場',
    'lotteryRed',
    '#c81e2c',
    '#ffffff',
    '#ffd43b',
    true,
    'retail',
  ),
  segSouthN2.shop(
    'smHanshinDrug',
    'southMall',
    -1,
    9.5,
    8.4,
    0.85,
    5.65,
    '阪神ドラッグ',
    'HANSHIN DRUG',
    '処方せん・医薬品・日用品',
    'pharmacyBright',
    '#146642',
    '#ffffff',
    '#9ae0b4',
  ),
  segSouthN2.shop(
    'smAsahiyaBooks',
    'southMall',
    -1,
    20.0,
    9.6,
    0.85,
    5.65,
    '旭屋書店 梅田地下街店',
    'ASAHIYA BOOKSTORE UMEDA',
    '新刊・ビジネス・人文・コミック',
    'bookstoreWarm',
    '#203658',
    '#fff7e6',
    '#d9a959',
    true,
    'retail',
  ),
  segSouthMain.shop(
    'smSanrino',
    'southMall',
    -1,
    42.0,
    8.0,
    0.85,
    5.65,
    'SANRINO',
    'SANRINO FASHION',
    'レディスファッション・雑貨',
    'fashionClean',
    '#342e32',
    '#faf4ec',
    '#d4a678',
  ),
  segSouthMain.shop(
    'smTanseido',
    'southMall',
    -1,
    83.5,
    8.6,
    0.85,
    5.65,
    '書道用品 丹青堂',
    'TANSEIDO CALLIGRAPHY',
    '筆・墨・硯・和紙・書道専門店',
    'bookstoreWarm',
    '#2c241d',
    '#f8f0dc',
    '#c89c52',
  ),
  segSouthMain.shop(
    'smHananao',
    'southMall',
    -1,
    94.5,
    8.6,
    0.85,
    5.65,
    '花直園芸',
    'HANANAO FLOWER SHOP',
    '生花・ブーケ・季節の鉢物',
    'flowerShop',
    '#244a34',
    '#fff8ec',
    '#f2a2b8',
  ),
]

// ============================================================================
// 6. Ceiling Span Specs (Strictly Clear of sanbangaiArcades & T20 Ceilings!)
// ============================================================================
export const whityCeilingSpans: readonly WhityCorridorSpan[] = [
  // Petit Champs uncovered south entry & north plaza (sanbangaiArcades covers z in [-144.5, 21.2])
  { id: 'ceilPetitSouth', zone: 'petitChamps', x0: 356.0, z0: 36.0, x1: 359.8, z1: 22.4, width: 10.6 },
  { id: 'ceilPetitNorth', zone: 'petitChamps', x0: 419.0, z0: -145.0, x1: 421.4, z1: -153.2, width: 10.6 },
  // North Mall 1 uncovered south entry & north Sunny Terrace segment (sanbangaiArcades covers [270.3,176.6]->[336.1,87.2])
  { id: 'ceilNM1South', zone: 'northMall1', x0: 252.5, z0: 201.4, x1: 268.8, z1: 178.7, width: 11.2 },
  { id: 'ceilNM1North', zone: 'northMall1', x0: 337.2, z0: 85.4, x1: 351.2, z1: 49.2, width: 11.0 },
  // North Mall 2 full open gourmet corridor
  { id: 'ceilNM2', zone: 'northMall2', x0: 295.0, z0: 165.8, x1: 335.5, z1: 151.2, width: 13.4 },
  // Center Mall west (charcoal diagonal LED + cloud pods) & east (sculptural oval light domes)
  { id: 'ceilCenterWest', zone: 'centerMall', x0: 158.0, z0: 175.6, x1: 199.5, z1: 191.0, width: 12.2 },
  { id: 'ceilCenterEast', zone: 'centerMall', x0: 209.5, z0: 194.7, x1: 242.5, z1: 207.3, width: 12.2 },
  // FARURU white sloped baffle / linear light soffit
  { id: 'ceilFaruruEW1', zone: 'faruru', x0: 171.0, z0: 146.4, x1: 192.0, z1: 154.0, width: 11.0 },
  { id: 'ceilFaruruEW2', zone: 'faruru', x0: 192.0, z0: 154.0, x1: 214.0, z1: 164.5, width: 11.0 },
  { id: 'ceilFaruruNS', zone: 'faruru', x0: 213.5, z0: 169.0, x1: 206.5, z1: 189.0, width: 10.4 },
  // mikke modern white soffit with recessed downlights
  { id: 'ceilMikkeNS', zone: 'mikke', x0: 204.2, z0: 200.5, x1: 198.6, z1: 254.0, width: 10.4 },
  { id: 'ceilMikkeEW', zone: 'mikke', x0: 164.0, z0: 253.2, x1: 195.0, z1: 259.4, width: 10.2 },
  // South Mall north approach (strictly north of T20 ceiling z ~ 238)
  { id: 'ceilSouthN', zone: 'southMall', x0: 243.5, z0: 212.8, x1: 227.5, z1: 230.5, width: 11.4 },
]

// ============================================================================
// 7. Izumi-no-Hiroba Winter "Sweets Wonderland" Accents (West/SW Bays ONLY!)
//    Strictly x < 450 so >= 9 m clear of w4-underground-lifts #7 Izumi EV
//    between M-13 & M-14 on the east side!
// ============================================================================
function izumiWorld(lx: number, lz: number): Point {
  return localPoint(izumi.x, izumi.z, izumi.yaw, lx, lz)
}

function midIzumiCols(a: number, b: number, pushOut = 0.35): { x: number; z: number; yaw: number } {
  const [ax, az] = izumiColumns[a]
  const [bx, bz] = izumiColumns[b]
  const mx = (ax + bx) * 0.5
  const mz = (az + bz) * 0.5
  const r = Math.hypot(mx, mz) || 1
  const lx = mx + (mx / r) * pushOut
  const lz = mz + (mz / r) * pushOut
  const [x, z] = izumiWorld(lx, lz)
  // Face inward toward Water Tree (0, 0) in izumi local frame
  const yaw = izumi.yaw + Math.atan2(-lx, -lz)
  return { x, z, yaw }
}

export const whityIzumiPlanters: readonly WhityIzumiPlanterSpec[] = [
  // Bay between col 4 (N) & col 5 (NW) — well clear of M-10 stair and #7 east EV
  { id: 'izumiSweetNW', ...midIzumiCols(4, 5, 0.2), w: 1.8, d: 0.84, arch: true },
  // Bay between col 6 (W) & col 7 (SW) — framing SW perimeter
  { id: 'izumiSweetWSW', ...midIzumiCols(6, 7, 0.2), w: 1.8, d: 0.84, arch: true },
  // Bay between col 7 (SW) & col 0 (S) — pushed gently outward so benches sit cleanly beside it
  { id: 'izumiSweetSW', ...midIzumiCols(7, 0, 1.85), w: 1.8, d: 0.84, arch: true },
]

// ============================================================================
// 8. Izumi-no-Hiroba 1F Surface Exit Canopies (y = 0)
//    Derived directly from the 4 Izumi stairs in undergroundLayout.ts:285-288.
// ============================================================================
const izumiStairSpecs: readonly {
  readonly code: 'M-14' | 'M-13' | 'M-9' | 'M-10'
  readonly titleJp: string
  readonly titleEn: string
  readonly fromX: number
  readonly fromZ: number
  readonly toX: number
  readonly toZ: number
}[] = [
  {
    code: 'M-14',
    titleJp: '泉の広場  M-14 出口',
    titleEn: 'WHITY UMEDA · IZUMI NO HIROBA  EXIT M-14',
    fromX: 454.6,
    fromZ: 327.3,
    toX: 458.8,
    toZ: 337.7,
  },
  {
    code: 'M-13',
    titleJp: '泉の広場  M-13 出口',
    titleEn: 'WHITY UMEDA · IZUMI NO HIROBA  EXIT M-13',
    fromX: 463.8,
    fromZ: 311.0,
    toX: 473.6,
    toZ: 310.3,
  },
  {
    code: 'M-9',
    titleJp: '泉の広場  M-9 出口',
    titleEn: 'WHITY UMEDA · IZUMI NO HIROBA  EXIT M-9',
    fromX: 433.1,
    fromZ: 318.0,
    toX: 422.8,
    toZ: 321.3,
  },
  {
    code: 'M-10',
    titleJp: '泉の広場  M-10 出口',
    titleEn: 'WHITY UMEDA · IZUMI NO HIROBA  EXIT M-10',
    fromX: 443.0,
    fromZ: 303.0,
    toX: 438.9,
    toZ: 293.2,
  },
]

export const whityIzumiCanopies: readonly WhityIzumiCanopySpec[] = izumiStairSpecs.map((spec) => {
  const r = underground.ramps.find(
    (flight) =>
      flight.from.y === WHITY_B1_Y &&
      Math.hypot(flight.from.x - spec.fromX, flight.from.z - spec.fromZ) < 0.5 &&
      Math.hypot(flight.to.x - spec.toX, flight.to.z - spec.toZ) < 0.5,
  )
  if (!r) throw new Error(`whityDepthLayout: missing Izumi stair ${spec.code}`)
  const yaw = Math.atan2(r.dx, r.dz)
  const postOffset = r.w + 0.34
  const ts = [0.85, r.length * 0.54, r.length + 0.24] as const
  const posts = ts.flatMap((t) =>
    ([-1, 1] as const).map((side) => {
      const p = rampPoint(r, t, side * postOffset)
      return { x: p.x, z: p.z, t, side }
    }),
  )
  return {
    id: `izumiCanopy${spec.code.replace('-', '')}`,
    code: spec.code,
    titleJp: spec.titleJp,
    titleEn: spec.titleEn,
    fromX: r.from.x,
    fromZ: r.from.z,
    toX: r.to.x,
    toZ: r.to.z,
    dx: r.dx,
    dz: r.dz,
    yaw,
    halfW: r.w,
    length: r.length,
    posts,
  }
})

// ============================================================================
// 9. Rest Benches & Interactive Seats (Sunny Terrace, Center Mall, Izumi SW)
// ============================================================================
export const whityDepthBenches: readonly WhityBenchSpec[] = [
  // Sunny Terrace SE perimeter benches tucked cleanly along the diagonal wall facing Santa Village
  { id: 'sunnyBench1', zone: 'sunnyTerrace', x: 355.8, z: 45.2, yaw: segSunnyHep.yaw - halfPi, width: 1.85, depth: 0.56 },
  { id: 'sunnyBench2', zone: 'sunnyTerrace', x: 352.6, z: 47.6, yaw: segSunnyHep.yaw - halfPi, width: 1.85, depth: 0.56 },
  // Center Mall benches tucked neatly between black Whity digital lightbox columns (facing north promenade)
  (() => {
    const [x, z] = segCenterWest.at(-2.55, 27.0)
    return {
      id: 'centerBench1',
      zone: 'centerMall' as const,
      x,
      z,
      yaw: segCenterWest.yaw - halfPi,
      width: 1.85,
      depth: 0.56,
    }
  })(),
  (() => {
    const [x, z] = segCenterEast.at(-2.55, 15.0)
    return {
      id: 'centerBench2',
      zone: 'centerMall' as const,
      x,
      z,
      yaw: segCenterEast.yaw - halfPi,
      width: 1.85,
      depth: 0.56,
    }
  })(),
  // Izumi-no-Hiroba SW perimeter benches facing Water Tree (strictly west of x = 448, far from #7 EV!)
  (() => {
    const [x, z] = izumiWorld(-2.4, 9.8)
    return {
      id: 'izumiBench1',
      zone: 'izumi' as const,
      x,
      z,
      yaw: izumi.yaw + Math.atan2(2.4, -9.8),
      width: 1.85,
      depth: 0.56,
    }
  })(),
  (() => {
    const [x, z] = izumiWorld(2.2, 9.8)
    return {
      id: 'izumiBench2',
      zone: 'izumi' as const,
      x,
      z,
      yaw: izumi.yaw + Math.atan2(-2.2, -9.8),
      width: 1.85,
      depth: 0.56,
    }
  })(),
]

export const whityDepthSeats: Seat[] = whityDepthBenches.flatMap((b) =>
  ([-0.48, 0.48] as const).map((uOff, i): Seat => {
    const [sx, sz] = localPoint(b.x, b.z, b.yaw, uOff, 0.04)
    const [stX, stZ] = localPoint(b.x, b.z, b.yaw, uOff, 0.88)
    return {
      id: `whity:${b.id}:${i}`,
      x: sx,
      y: WHITY_B1_Y,
      z: sz,
      yaw: b.yaw,
      height: 0.46,
      stand: { x: stX, y: WHITY_B1_Y, z: stZ },
    }
  }),
)

// ============================================================================
// 10. Floorplan Registration (Colliders, Apron, Pins, Bidirectional Lanes)
// ============================================================================
export const whityDepthPlan = floorplan()
const g = whityDepthPlan.at()

// 10a. Seamless B1 subway apron sweeping cleanly south of the existing northMall
//      shop corner (283.5, 177.9) so North Mall 2 links wide-open to Whity Hub on bake.
g.passage(
  WHITY_B1_Y,
  [
    [272, 181],
    [289, 176],
    [304, 163],
  ],
  10.0,
  'subway',
)

// 10b. Sunny Terrace showcase island & i Information Counter + AED colliders
g.block(
  WHITY_B1_Y,
  sunnySantaVillage.x,
  sunnySantaVillage.z,
  sunnySantaVillage.w,
  sunnySantaVillage.d,
  sunnySantaVillage.yaw,
  sunnySantaVillage.height,
)
g.block(
  WHITY_B1_Y,
  sunnyInfoCounter.x,
  sunnyInfoCounter.z,
  sunnyInfoCounter.w,
  sunnyInfoCounter.d,
  sunnyInfoCounter.yaw,
  sunnyInfoCounter.height,
)

// 10c. All structural columns & digital lightbox monoliths
for (const col of whityDepthColumns) {
  g.block(WHITY_B1_Y, col.x, col.z, col.w, col.d, col.yaw, col.height)
}

// 10d. Portal side piers ONLY (leaving central doorways wide open, >= 9.0 m for HEP FIVE B1!)
for (const p of whityDepthPortals) {
  if (!p.pierOffset || !p.pierW || !p.pierD) continue
  for (const side of [-1, 1] as const) {
    const [px, pz] = localPoint(p.x, p.z, p.yaw, side * p.pierOffset, 0)
    g.block(WHITY_B1_Y, px, pz, p.pierW, p.pierD, p.yaw, 3.92)
  }
}

// 10e. Wall-flush 2026 shopfront bays (1:1 collision with visual geometry)
for (const s of whityDepthShops) {
  g.block(WHITY_B1_Y, s.x, s.z, s.width, s.depth, s.yaw, s.height)
}

// 10f. Rest benches (low height 0.48 m so camera sees cleanly over them)
for (const b of whityDepthBenches) {
  g.block(WHITY_B1_Y, b.x, b.z, b.width, b.depth, b.yaw, 0.48)
}

// 10g. Izumi-no-Hiroba winter Sweets Wonderland planter bases (west/SW bays only)
for (const pl of whityIzumiPlanters) {
  g.block(WHITY_B1_Y, pl.x, pl.z, pl.w, pl.d, pl.yaw, 0.92)
}

// 10h. Izumi-no-Hiroba 1F Surface Exit Canopy structural posts, side rain-screens & rear gable (y = 0, strictly outside stair wells!)
for (const c of whityIzumiCanopies) {
  for (const post of c.posts) {
    g.block(WHITY_SURFACE_Y, post.x, post.z, 0.24, 0.24, c.yaw, 3.3)
  }
  const sideOff = c.halfW + 0.34
  const startT = 0.65
  const wallLen = c.length - 0.15 - startT
  const wallMidT = (startT + (c.length - 0.15)) * 0.5
  for (const side of [-1, 1] as const) {
    const [wx, wz] = localPoint(c.fromX, c.fromZ, c.yaw, side * sideOff, wallMidT)
    g.block(WHITY_SURFACE_Y, wx, wz, 0.2, wallLen, c.yaw, 3.1)
  }
  const canopySpan = sideOff * 2 + 0.38
  const [rx, rz] = localPoint(c.fromX, c.fromZ, c.yaw, 0, startT)
  g.block(WHITY_SURFACE_Y, rx, rz, canopySpan, 0.2, c.yaw, 3.1)
}

// 10i. Clear Bidirectional Pedestrian Crowd Lanes
const addBidiLane = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  halfSep: number,
  count: number,
) => {
  const f = segFrame(x0, z0, x1, z1)
  const [a0x, a0z] = f.at(halfSep, 0)
  const [a1x, a1z] = f.at(halfSep, f.len)
  const [b0x, b0z] = f.at(-halfSep, f.len)
  const [b1x, b1z] = f.at(-halfSep, 0)
  g.lane(WHITY_B1_Y, a0x, a0z, a1x, a1z, count)
  g.lane(WHITY_B1_Y, b0x, b0z, b1x, b1z, count)
}

// Sunny Terrace -> Petit Champs (northbound & southbound)
addBidiLane(357.5, 31.5, 384.0, -47.0, 1.35, 10)
addBidiLane(387.5, -57.0, 416.0, -142.0, 1.35, 10)
// North Mall 1 North Segment -> Sunny Terrace
addBidiLane(338.5, 82.0, 350.0, 52.0, 1.35, 8)
// North Mall 2 Gourmet Street
addBidiLane(300.0, 164.0, 333.0, 152.0, 1.65, 10)
// Center Mall (offset slightly north of lightbox columns so lanes glide cleanly!)
g.lane(WHITY_B1_Y, 163.0, 176.2, 202.0, 190.8, 10)
g.lane(WHITY_B1_Y, 201.0, 192.6, 162.0, 178.0, 10)
g.lane(WHITY_B1_Y, 211.0, 194.2, 241.0, 205.5, 9)
g.lane(WHITY_B1_Y, 240.0, 207.2, 210.0, 196.0, 9)
// FARURU E-W & N-S
addBidiLane(176.0, 148.5, 212.0, 163.5, 1.0, 8)
addBidiLane(213.2, 169.5, 206.5, 189.0, 1.0, 6)
// mikke N-S & E-W
addBidiLane(204.2, 200.0, 198.8, 254.0, 1.35, 10)
addBidiLane(167.0, 253.8, 195.0, 259.4, 1.25, 8)
// South Mall North Approach (follows the bend at [228, 230] cleanly)
addBidiLane(243.5, 212.8, 229.5, 228.5, 1.0, 6)
addBidiLane(227.6, 231.5, 222.5, 247.5, 1.0, 6)

// 10j. Curated Bilingual Searchable Pins (Unique IDs, Disjoint Arrival Zones)
g.pin(
  WHITY_B1_Y,
  354.2,
  36.4,
  'whitySunnyTerrace',
  'view',
  'Whity 梅田 Sunny Terrace（阳光露台）',
  'Whity Umeda Sunny Terrace',
  'ホワイティうめだ サニーテラス',
  '位于 Petit Champs 与 North Mall 1 北端交汇处的标志广场，配备方形磨砂光天井、三道金箍白圆柱与黑白方格地坪嵌边；东侧直通 HEP FIVE B1 入口，冬季呈献 2026 圣诞主题 Santa Village 展陈。',
  'Luminous grid-ceiling junction between Petit Champs and North Mall 1 with gold-banded columns, checkered border tiles, HEP FIVE B1 portal, Information/AED counter, and the Winter 2026 Santa Village showcase.',
  {
    arrival: [orientedRect(WHITY_B1_Y, 354.2, 36.4, 7.0, 5.0, segSunnyHep.yaw)],
    aliases: ['サニーテラス', 'Sunny Terrace', 'HEP FIVE 入口', 'サンタビレッジ'],
  },
)

g.pin(
  WHITY_B1_Y,
  417.5,
  -142.5,
  'whityPetitNorthPlaza',
  'mall',
  'Whity 梅田 Petit Champs 北广场',
  'Whity Petit Champs North Plaza',
  'ホワイティうめだ プチシャン北広場',
  'Petit Champs 北端广场，入口门梁装有标志性橙色点阵 LED 招牌，衔接阪急三番街、NU 茶屋町与洋马总部大楼方向出口（H-1 / H-2）。',
  'Northern plaza of Petit Champs marked by its amber dot-matrix LED landmark, linking toward Hankyu Sanbangai, NU Chayamachi, and Yanmar/OIT exits H-1 & H-2.',
  {
    arrival: [orientedRect(WHITY_B1_Y, 417.5, -142.5, 6.0, 6.0, segPetitNorth.yaw)],
    aliases: ['プチシャン北広場', 'プチシャンモール', 'Petit Champs', 'Qsic', 'Tools'],
  },
)

g.pin(
  WHITY_B1_Y,
  315.5,
  158.4,
  'whityNorthMall2',
  'mall',
  'Whity 梅田 North Mall 2 美食街',
  'Whity North Mall 2 Dining Street',
  'ホワイティうめだ ノースモール2',
  '通往梅田 OS 大楼与阪急东通的餐饮支廊，汇聚すし酒場 さしす、赤白法式关东煮、串かつだるま、堂山食堂与 Bechamel Cafe 等人气名店。',
  'Gourmet east spur toward Umeda OS Building and Hankyu Higashi-dori featuring Sushi Sakaba Sashisu, Kouhaku French Oden, Kushikatsu Daruma, Doyama Shokudo, and Bechamel Cafe.',
  {
    arrival: [orientedRect(WHITY_B1_Y, 315.5, 158.4, 12.0, 6.0, segNM2.yaw)],
    aliases: ['ノースモール2', 'North Mall 2', 'さしす', '赤白', '串かつだるま', '堂山食堂'],
  },
)

g.pin(
  WHITY_B1_Y,
  222.5,
  199.8,
  'whityCenterMall',
  'mall',
  'Whity 梅田 Center Mall（中央大街）',
  'Whity Umeda Center Mall',
  'ホワイティうめだ センターモール',
  '衔接御堂筋线梅田站南改札与东梅田枢纽的主廊，西口设粉紫霓虹线框 WHITY UMEDA 与云朵光顶，中段配椭圆肋条光穹顶、黑色数字灯箱柱及 Afternoon Tea、CAFE BREAK、心斋桥ミツヤ、瑞士莲等名店。',
  'Main Whity promenade linking Midosuji Umeda South Gate and the central hub, featuring the neon wireframe WHITY UMEDA entrance, cloud soffit, ribbed oval light domes, digital columns, Afternoon Tea, CAFE BREAK, and Lindt.',
  {
    arrival: [orientedRect(WHITY_B1_Y, 222.5, 199.8, 10.0, 5.5, segCenterEast.yaw)],
    aliases: ['センターモール', 'Center Mall', 'Afternoon Tea', 'CAFE BREAK', 'リンツ', '心斎橋ミツヤ'],
  },
)

g.pin(
  WHITY_B1_Y,
  209.5,
  178.0,
  'whityFaruru',
  'mall',
  'Whity 梅田 FARURU（法尔鲁街）',
  'Whity Umeda FARURU',
  'ホワイティうめだ FARURU（ファルル）',
  '紧贴阪急百货地下一层的明亮购物廊，以白色斜板光顶、银环白柱与冬季 White Forest 灯饰为特色，汇聚 LUSH、Zoff、眼鏡市場、DHC、DoCLASSE、REGAL SHOES 与手作市场。',
  'Bright retail gallery bordering Hankyu Department Store B1 with sloped white light baffles, silver-ringed columns, White Forest winter accents, LUSH, Zoff, DHC, DoCLASSE, and REGAL SHOES.',
  {
    arrival: [orientedRect(WHITY_B1_Y, 209.5, 178.0, 6.0, 8.0, segFaruruNS.yaw)],
    aliases: ['FARURU', 'ファルル', 'LUSH', 'Zoff', '眼鏡市場', 'REGAL SHOES'],
  },
)

g.pin(
  WHITY_B1_Y,
  201.4,
  225.5,
  'whityMikke',
  'mall',
  'Whity 梅田 mikke（时尚杂货街）',
  'Whity Umeda mikke',
  'ホワイティうめだ mikke（ミッケ）',
  '铺设米黄与灰褐斜菱形人字拼地砖的时尚杂货区，连通中心大街、阪神百货与 DIAMOR 方向，汇聚 SENSE OF PLACE、ear PAPILLONNER、tutuanna、tocco closet、Bleu Bleuet 与 HIRAMEKI.。',
  'Fashion and lifestyle avenue distinguished by its beige-and-taupe diamond herringbone floor inlay, home to SENSE OF PLACE, ear PAPILLONNER, tutuanna, tocco closet, Bleu Bleuet, and HIRAMEKI.',
  {
    arrival: [orientedRect(WHITY_B1_Y, 201.4, 225.5, 6.0, 8.0, segMikkeNS.yaw)],
    aliases: ['mikke', 'ミッケ', 'SENSE OF PLACE', 'tutuanna', 'Bleu Bleuet'],
  },
)

g.pin(
  WHITY_B1_Y,
  200.4,
  236.0,
  'whityAnkerStore',
  'mall',
  'Anker Store Select ホワイティうめだ',
  'Anker Store Select Whity Umeda',
  'Anker Store Select ホワイティうめだ',
  '2025 年 3 月开业于 mikke 区的安克直营精选店，以标志性亮蓝墙面与金属圆台展示 Anker 充电产品、soundcore 音频及 NEBULA 智能投影仪。',
  'Anker direct flagship store opened March 2025 in Whity mikke showcasing Anker charging gear, soundcore audio wall, and NEBULA projectors in signature cyan-and-steel displays.',
  {
    arrival: [orientedRect(WHITY_B1_Y, 200.4, 236.0, 5.5, 6.5, segMikkeNS.yaw)],
    aliases: ['Anker', 'アンカー', 'soundcore', 'NEBULA'],
  },
)

g.pin(
  WHITY_B1_Y,
  229.0,
  229.0,
  'whitySouthMall',
  'mall',
  'Whity 梅田 South Mall（南街 · 东梅田）',
  'Whity Umeda South Mall',
  'ホワイティうめだ サウスモール',
  '自中心枢纽红底「案内所・宝くじ」门头向南延伸至谷町线东梅田站，沿途设褐色圆环东梅田站柱标，汇聚旭屋书店梅田地下街店、阪神药妆、丹青堂与花直园艺。',
  'Southern corridor leading from the red Information & Lottery hub toward Tanimachi Line Higashi-Umeda Station with brown station-ring columns, Asahiya Bookstore, Hanshin Drug, Tanseido, and Hananao.',
  {
    arrival: [orientedRect(WHITY_B1_Y, 229.0, 229.0, 7.0, 7.0, segSouthN1.yaw)],
    aliases: ['サウスモール', 'South Mall', '旭屋書店', '阪神ドラッグ', '案内所・宝くじ'],
  },
)

g.pin(
  WHITY_SURFACE_Y,
  459.5,
  340.5,
  'whityIzumiCanopyM14',
  'rail',
  '泉之广场 M-14 地面出口雨棚',
  'Izumi no Hiroba Exit M-14 Canopy',
  'ホワイティうめだ 泉の広場 M-14出入口',
  '深古铜金属与玻璃雨棚围合的泉之广场 M-14 地面出口，下楼直达 Whity 梅田泉之广场 Water Tree 与 NOMOKA 餐饮街。',
  'Glass-and-dark-bronze street exit canopy for Izumi no Hiroba M-14 descending directly to Whity Umeda Water Tree and NOMOKA.',
  {
    arrival: [orientedRect(WHITY_SURFACE_Y, 459.5, 340.5, 4.2, 3.4, whityIzumiCanopies[0].yaw)],
    aliases: ['M-14', '泉の広場 地上出口', 'Izumi Canopy'],
  },
)

// ============================================================================
// 11. Staff Behind Counters & Evening Visitors / Meeting Points
// ============================================================================
export const whityDepthStaff: readonly (Spawn & { role: 'food' | 'retail' })[] = [
  // Sunny Terrace i Information Counter receptionist
  (() => {
    const [x, z] = localPoint(sunnyInfoCounter.x, sunnyInfoCounter.z, sunnyInfoCounter.yaw, 0, -0.22)
    return { x, y: WHITY_B1_Y, z, yaw: sunnyInfoCounter.yaw, role: 'retail' as const }
  })(),
  // Staffed flagship shops (Anker, CAFE BREAK, Afternoon Tea, We♡donut, LUSH, Sashisu, Kouhaku, Qsic, Info/Lottery, Asahiya)
  ...whityDepthShops
    .filter((s) => s.staffed)
    .map((s) => {
      const [x, z] = localPoint(s.x, s.z, s.yaw, 0, -0.14)
      return {
        x,
        y: WHITY_B1_Y,
        z,
        yaw: s.yaw,
        role: s.staffRole ?? ('retail' as const),
      }
    }),
]

export const whityDepthMeetingPoints: readonly Spawn[] = [
  // Admiring Sunny Terrace 2026 Santa Village festive showcase island
  { x: 351.2, y: WHITY_B1_Y, z: 39.2, yaw: Math.atan2(354.0 - 351.2, 39.6 - 39.2) },
  { x: 353.8, y: WHITY_B1_Y, z: 36.8, yaw: Math.atan2(354.0 - 353.8, 39.6 - 36.8) },
  { x: 356.8, y: WHITY_B1_Y, z: 39.6, yaw: Math.atan2(354.0 - 356.8, 39.6 - 39.6) },
  { x: 354.4, y: WHITY_B1_Y, z: 42.4, yaw: Math.atan2(354.0 - 354.4, 39.6 - 42.4) },
  // Browsing Sunny Terrace Information Desk
  { x: 353.4, y: WHITY_B1_Y, z: 33.4, yaw: -halfPi },
  // Admiring flagship Anker Store Select ホワイティうめだ in mikke
  { x: 201.4, y: WHITY_B1_Y, z: 234.5, yaw: halfPi },
  { x: 201.3, y: WHITY_B1_Y, z: 237.2, yaw: halfPi },
  { x: 201.1, y: WHITY_B1_Y, z: 239.5, yaw: halfPi },
  // Browsing mikke SENSE OF PLACE / ear PAPILLONNER
  { x: 199.6, y: WHITY_B1_Y, z: 215.5, yaw: -halfPi },
  // Center Mall CAFE BREAK & Afternoon Tea visitors
  { x: 223.8, y: WHITY_B1_Y, z: 202.2, yaw: segCenterEast.yaw + halfPi },
  { x: 218.5, y: WHITY_B1_Y, z: 196.2, yaw: segCenterEast.yaw - halfPi },
  { x: 179.0, y: WHITY_B1_Y, z: 181.2, yaw: segCenterWest.yaw - halfPi },
  // FARURU White Forest & Zoff shoppers
  { x: 203.2, y: WHITY_B1_Y, z: 162.2, yaw: segFaruruEW2.yaw + halfPi },
  { x: 208.8, y: WHITY_B1_Y, z: 176.2, yaw: segFaruruNS.yaw + halfPi },
  // North Mall 2 dining queue (Sashisu / Kouhaku)
  { x: 306.8, y: WHITY_B1_Y, z: 160.2, yaw: segNM2.yaw - halfPi },
  { x: 308.0, y: WHITY_B1_Y, z: 163.2, yaw: segNM2.yaw + halfPi },
  // Petit Champs North Plaza LED landmark
  { x: 417.6, y: WHITY_B1_Y, z: -141.0, yaw: segPetitNorth.yaw },
  // South Mall Asahiya Bookstore & Red Info/Lottery
  { x: 224.2, y: WHITY_B1_Y, z: 247.8, yaw: segSouthN2.yaw + halfPi },
  // Izumi-no-Hiroba SW perimeter admiring Water Tree & Sweets Wonderland
  (() => {
    const [x, z] = izumiWorld(-5.6, 5.8)
    return { x, y: WHITY_B1_Y, z, yaw: izumi.yaw + Math.atan2(5.6, -5.8) }
  })(),
  (() => {
    const [x, z] = izumiWorld(-6.2, -5.4)
    return { x, y: WHITY_B1_Y, z, yaw: izumi.yaw + Math.atan2(6.2, 5.4) }
  })(),
]

// ============================================================================
// 12. Curated 4K Survey Spots (Every Spot Verified Walkable & Unobstructed)
// ============================================================================
export const whityDepthSurveySpots: readonly SurveySpot[] = [
  // 1. Sunny Terrace: luminous frosted grid ceiling, 3 gold-banded columns, checkered border, Santa Village & HEP FIVE B1 portal
  ['whity-sunny-terrace', 350.2, WHITY_B1_Y, 36.8, 361.4, 38.6, -0.04, 3.4],
  // 2. Petit Champs: purple-pink Whity プチシャン portal header, silver-grey linear soffit & shops (clear of HEP FIVE pier!)
  ['whity-petit-champs', 357.5, WHITY_B1_Y, 31.0, 363.6, 12.2, -0.04, 3.2],
  // 3. North Mall 1 & 2: high-contrast NORTH MALL 1 arched portal, ribbed luminous ceiling coves & dining facades
  ['whity-north-mall', 252.8, WHITY_B1_Y, 201.4, 268.0, 179.0, -0.05, 3.5],
  // 4. Center Mall: charcoal cloud ceiling, ribbed oval domes, black Whity digital lightbox columns & CAFE BREAK / Afternoon Tea
  ['whity-center-mall', 213.0, WHITY_B1_Y, 195.0, 232.0, 203.2, -0.04, 3.5],
  // 5. FARURU: metallic FARURU portal, white sloped baffle soffit, silver-ringed columns, White Forest winter accents & Zoff/LUSH
  ['whity-faruru', 206.5, WHITY_B1_Y, 189.2, 212.2, 172.0, -0.04, 3.4],
  // 6. mikke / Anker Store Select: diamond herringbone floor inlay + bright cyan flagship Anker Store Select
  ['whity-mikke-anker', 199.8, WHITY_B1_Y, 224.0, 203.6, 237.5, -0.03, 3.3],
  // 7. South Mall: red 案内所・宝くじ, SOUTH MALL glowing beam, brown Tanimachi 東梅田駅 columns & Asahiya Bookstore
  ['whity-south-mall', 246.2, WHITY_B1_Y, 209.6, 227.5, 231.0, -0.04, 3.5],
  // 8. Izumi-no-Hiroba 1F Exit Canopy M-14: architectural glass-and-dark-bronze surface exit canopy (clear of #7 EV)
  ['whity-izumi-canopy', 459.4, WHITY_SURFACE_Y, 341.2, 456.8, 333.2, -0.06, 3.6],
]

export const whityDepthLanes: readonly Lane[] = whityDepthPlan.lanes
export const whityDepthPins: readonly Place[] = whityDepthPlan.pins
export const whityDepthFixtures: readonly Rect[] = whityDepthPlan.fixtures
