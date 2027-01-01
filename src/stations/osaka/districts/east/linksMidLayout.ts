import {
  localPoint,
  onRamp,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
  type Seat,
  type Spawn,
} from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'
import { hoshi } from './linksLayout.ts'
import {
  hoshiPoint,
  inLinksCoreClearance,
  inLinksUpperOutline,
  LINKS_CEIL_SPECS,
  LINKS_LEVELS,
  LINKS_MID_RAMPS,
  LINKS_UPPER_OUTLINE,
  LINKS_UPPER_PIERS,
  LINKS_UPPER_RAMPS,
  type LinksRampSpec,
} from './linksUpperCore.ts'

// ============================================================================
// Wave 2 Part A — LINKS UMEDA & Yodobashi Multimedia Umeda 3F–5F (y = 12, 15, 18)
// Pure Node-safe spatial, collision, seating, pin & crowd contract
// (ZERO Three.js / Canvas / DOM imports; runnable under --experimental-strip-types).
//
// Verified 2026-12-15 18:18 JST reality (2026-08-20 official 3F–5F SVG floor maps
// + archived interior photos):
//   - Dual-wing architecture connected seamlessly across LINKS_SEAM_POLYLINE:
//       * North LINKS Wing (hoshi rotated frame, yaw = -0.398): warm ivory retail
//         tiles, matte warm-ivory soffits & warm cove lighting.
//       * South Yodobashi Wing (world axis-aligned frame, yaw = 0): crisp cool-white
//         electronics terrazzo tiles, industrial ceiling grid & cool linear LEDs.
//   - 3F (y = 12, ceilY = 14.66, maxShopH = 2.54):
//       * North LINKS: GU flagship (walk-in East mega-bay + NE annex), JINS,
//         3COINS, LuckRack, 貴和製作所, earth music&ecology, お直しラボ.
//       * South Yodobashi: TV・レコーダー (4K OLED demo walls), オーディオ・サウンドバー,
//         イヤホン・ヘッドホン, アウトドア・DIY, スーツケース・トラベル, CD・DVD・BD.
//   - 4F (y = 15, ceilY = 17.66, maxShopH = 2.54):
//       * North LINKS: SUPER SPORTS XEBIO flagship (real 2026 location is 4F!),
//         ABC-MART GRAND STAGE (walk-in East flagship w/ illuminated sneaker wall),
//         GLOBAL WORK, graniph, AZUL BY MOUSSY, walk-in Gong cha bubble tea cafe
//         with interactive chair(...) seating.
//       * South Yodobashi: 冷蔵庫・洗濯機, エアコン・季節家電, 調理家電, 照明器具,
//         マッサージチェア・美容健康, 寝具.
//   - 5F (y = 18, ceilY = 21.60, maxShopH = 3.38):
//       * North LINKS: DAISO west mega-store (pink triple-chevron signage & stocked
//         100-yen shelving rows), モーリーファンタジー / スキッズガーデン (Mollyfantasy
//         east walk-in family arcade w/ claw machines & rhythm cabinets), Honeys,
//         coca, サンキューマート, animate Import Shop, Quick Garage.
//       * South Yodobashi: ガチャガチャの森 (dense capsule rows), おもちゃ・知育玩具,
//         鉄道模型・プラモデル, TVゲーム・eスポーツ, 電子ピアノ・楽器, コミック・書籍.
// ============================================================================

export type LinksMidFloorY = 12 | 15 | 18
export type LinksFaceDir = 'north' | 'south' | 'east' | 'west'
export type LinksFrame = 'world' | 'hoshi'
export type LinksWing = 'links' | 'yodobashi'

export const LINKS_MID_FLOORS: readonly LinksMidFloorY[] = [
  LINKS_LEVELS.F3,
  LINKS_LEVELS.F4,
  LINKS_LEVELS.F5,
] as const

export const LINKS_MID_CEIL_BY_Y: Readonly<
  Record<
    LinksMidFloorY,
    {
      readonly ceilY: number
      readonly cameraClear: number
      readonly topY: number
      readonly maxShopH: number
    }
  >
> = {
  12: {
    ceilY: LINKS_CEIL_SPECS.F3.ceilY,
    cameraClear: LINKS_CEIL_SPECS.F3.cameraClear,
    topY: LINKS_CEIL_SPECS.F3.topY,
    maxShopH: LINKS_CEIL_SPECS.F3.maxShopH,
  },
  15: {
    ceilY: LINKS_CEIL_SPECS.F4.ceilY,
    cameraClear: LINKS_CEIL_SPECS.F4.cameraClear,
    topY: LINKS_CEIL_SPECS.F4.topY,
    maxShopH: LINKS_CEIL_SPECS.F4.maxShopH,
  },
  18: {
    ceilY: LINKS_CEIL_SPECS.F5.ceilY,
    cameraClear: LINKS_CEIL_SPECS.F5.cameraClear,
    topY: LINKS_CEIL_SPECS.F5.topY,
    maxShopH: LINKS_CEIL_SPECS.F5.maxShopH,
  },
}

export type LinksShopTheme =
  | 'guNavy'
  | 'jinsWhite'
  | 'threeCoins'
  | 'luckRack'
  | 'kiwaCraft'
  | 'earthSage'
  | 'onaoshiLab'
  | 'linksFashion'
  | 'xebioSports'
  | 'abcMart'
  | 'globalWork'
  | 'graniph'
  | 'azulDark'
  | 'daisoPink'
  | 'mollyArcade'
  | 'skidsGarden'
  | 'honeysCream'
  | 'cocaMinimal'
  | 'thankYouMart'
  | 'animateBlue'
  | 'quickGarage'
  | 'yodoTvWall'
  | 'yodoAudio'
  | 'yodoHeadphone'
  | 'yodoOutdoorDiy'
  | 'yodoLuggage'
  | 'yodoMedia'
  | 'yodoFridgeWash'
  | 'yodoAcSeasonal'
  | 'yodoKitchen'
  | 'yodoLighting'
  | 'yodoMassage'
  | 'yodoBedding'
  | 'yodoGachagacha'
  | 'yodoToys'
  | 'yodoModels'
  | 'yodoGaming'
  | 'yodoPiano'
  | 'yodoBooks'

export type LinksMidShopSpec = {
  readonly id: string
  readonly y: LinksMidFloorY
  readonly frame: LinksFrame
  readonly wing: LinksWing
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly theme: LinksShopTheme
  /** In `frame` local coordinates: (u0..u1, v0..v1) for 'hoshi', or (x0..x1, z0..z1) for 'world'. */
  readonly a0: number
  readonly a1: number
  readonly b0: number
  readonly b1: number
  readonly height: number
  readonly front: LinksFaceDir
  readonly secondaryFront?: LinksFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
  /** Open-sightline island showcase vs full-height wall/flagship bay. */
  readonly lowIsland?: boolean
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
}

export type LinksMidPropKind =
  | 'gongchaCounter'
  | 'abcSneakerWall'
  | 'daisoGondola'
  | 'mollyClawBank'
  | 'mollyArcadeRow'
  | 'yodoTvDemoWall'
  | 'yodoGachaBank'
  | 'guideMonolith'

export type LinksMidPropSpec = {
  readonly id: string
  readonly y: LinksMidFloorY
  readonly frame: LinksFrame
  readonly wing: LinksWing
  readonly kind: LinksMidPropKind
  readonly a0: number
  readonly a1: number
  readonly b0: number
  readonly b1: number
  readonly height: number
  readonly front: LinksFaceDir
  readonly label?: string
  readonly sub?: string
  readonly staffed?: boolean
  readonly staffRole?: 'retail' | 'food'
}

export type LinksCafeTableSpec = {
  readonly id: string
  readonly y: LinksMidFloorY
  readonly frame: LinksFrame
  readonly a: number
  readonly b: number
  readonly axis: 'u' | 'v'
}

export type LinksBenchSpec = {
  readonly id: string
  readonly y: LinksMidFloorY
  readonly frame: LinksFrame
  readonly wing: LinksWing
  readonly a: number
  readonly b: number
  readonly w: number
  readonly d: number
  readonly localYaw: number
}

export type LinksMidStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

const pi = Math.PI
const halfPi = pi / 2

// ============================================================================
// 1. Floorplan Registration: 3 Combined Floor Slabs & All 9 LINKS_MID_RAMPS
// ============================================================================

export const linksMidPlan = floorplan()
const gw = linksMidPlan.at()
const gh = linksMidPlan.at(hoshi)

for (const y of LINKS_MID_FLOORS) {
  gw.polygon(y, LINKS_UPPER_OUTLINE as Point[], 'mall')
}

// Register all 9 paired escalators (2F->3F, 3F->4F, 4F->5F) from linksUpperCore.ts
for (const r of LINKS_MID_RAMPS) {
  gw.stairs(r.fromY, r.x0, r.z0, r.x1, r.z1, r.w, r.paired ? 'pair' : true, r.toY - r.fromY)
}
export const linksMidRamps: readonly Ramp[] = linksMidPlan.ramps

function toRamp(r: LinksRampSpec): Ramp {
  const length = Math.hypot(r.x1 - r.x0, r.z1 - r.z0)
  return {
    from: { x: r.x0, y: r.fromY, z: r.z0 },
    to: { x: r.x1, y: r.toY, z: r.z1 },
    dx: (r.x1 - r.x0) / length,
    dz: (r.z1 - r.z0) / length,
    w: r.w,
    length,
    moving: true,
    paired: !!r.paired,
  }
}

// Outgoing 5F->6F escalators (needed for 5F visual ceiling holes & linksMidCameraCeilings!)
export const links5fOutgoingRamps: readonly Ramp[] = LINKS_UPPER_RAMPS.filter((r) => r.fromY === 18).map(toRamp)

// Camera ceiling definitions for 3F, 4F, and 5F with exact outgoing escalator cutouts
export const linksMidCameraCeilings: readonly {
  readonly id: string
  readonly outline: readonly Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
}[] = [
  {
    id: 'links3fCeiling',
    outline: LINKS_UPPER_OUTLINE,
    y: LINKS_CEIL_SPECS.F3.floorY,
    clear: LINKS_CEIL_SPECS.F3.cameraClear,
    top: LINKS_CEIL_SPECS.F3.topY,
    ramps: linksMidRamps.filter((r) => r.from.y === 12),
  },
  {
    id: 'links4fCeiling',
    outline: LINKS_UPPER_OUTLINE,
    y: LINKS_CEIL_SPECS.F4.floorY,
    clear: LINKS_CEIL_SPECS.F4.cameraClear,
    top: LINKS_CEIL_SPECS.F4.topY,
    ramps: linksMidRamps.filter((r) => r.from.y === 15),
  },
  {
    id: 'links5fCeiling',
    outline: LINKS_UPPER_OUTLINE,
    y: LINKS_CEIL_SPECS.F5.floorY,
    clear: LINKS_CEIL_SPECS.F5.cameraClear,
    top: LINKS_CEIL_SPECS.F5.topY,
    ramps: links5fOutgoingRamps,
  },
]

// ============================================================================
// 2. Structural Piers (All 22 LINKS_UPPER_PIERS across 3F–5F) & OBB Tracking
// ============================================================================

type TrackedObb = {
  readonly id: string
  readonly y: LinksMidFloorY
  readonly cx: number
  readonly cz: number
  readonly hw: number
  readonly hd: number
  readonly yaw: number
  readonly isPier?: boolean
}

const trackedObbs: TrackedObb[] = []

function registerObb(
  id: string,
  y: LinksMidFloorY,
  frame: LinksFrame,
  a0: number,
  a1: number,
  b0: number,
  b1: number,
  height: number,
  localYaw = 0,
  isPier = false,
) {
  const ca = (a0 + a1) / 2
  const cb = (b0 + b1) / 2
  const w = a1 - a0
  const d = b1 - b0
  const [cx, cz] = frame === 'hoshi' ? hoshiPoint(ca, cb) : [ca, cb]
  const yaw = (frame === 'hoshi' ? hoshi.yaw : 0) + localYaw
  trackedObbs.push({ id, y, cx, cz, hw: w / 2, hd: d / 2, yaw, isPier })
  if (frame === 'hoshi') {
    gh.block(y, ca, cb, w, d, localYaw, height)
  } else {
    gw.block(y, ca, cb, w, d, localYaw, height)
  }
}

export const linksMidPiersByY: Readonly<Record<LinksMidFloorY, readonly Point[]>> = {
  12: LINKS_UPPER_PIERS.filter(([x, z]) => !inLinksCoreClearance(x, z, 12, 0.7)),
  15: LINKS_UPPER_PIERS.filter(([x, z]) => !inLinksCoreClearance(x, z, 15, 0.7)),
  18: LINKS_UPPER_PIERS.filter(([x, z]) => !inLinksCoreClearance(x, z, 18, 0.7)),
}

for (const y of LINKS_MID_FLOORS) {
  const pierH = LINKS_MID_CEIL_BY_Y[y].ceilY - y - 0.04
  for (const [idx, [px, pz]] of linksMidPiersByY[y].entries()) {
    const isNorth = idx >= 13
    const yaw = isNorth ? hoshi.yaw : 0
    trackedObbs.push({ id: `pier-${y}-${idx}`, y, cx: px, cz: pz, hw: 0.48, hd: 0.48, yaw, isPier: true })
    gw.block(y, px, pz, 0.96, 0.96, yaw, pierH)
  }
}

// ============================================================================
// 3. Authentic 3F–5F Shops & Department Zones (2026-08-20 Official Maps)
// ============================================================================

export const linksMidShops: readonly LinksMidShopSpec[] = [
  // ==========================================================================
  // 3F (y = 12, ceilY = 14.66, maxShopH = 2.54)
  // ==========================================================================
  // --- 3F North LINKS Wing (hoshi frame) ---
  {
    id: '3f-kiwa',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: '貴和製作所',
    jp: '貴和製作所',
    sub: 'BEADS & HANDMADE ACCESSORIES',
    theme: 'kiwaCraft',
    a0: -53.5,
    a1: -46.8,
    b0: -7.5,
    b1: 6.8,
    height: 2.5,
    front: 'east',
    fasciaBg: '#f4efe6',
    fasciaFg: '#2e2620',
    fasciaSub: '#786a5c',
    accent: '#c8a264',
    staffed: true,
  },
  {
    id: '3f-luckrack',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'LuckRack',
    jp: 'ラックラック',
    sub: 'OFF-PRICE FASHION & LIFESTYLE',
    theme: 'luckRack',
    a0: -44.0,
    a1: -24.5,
    b0: -13.2,
    b1: -7.4,
    height: 2.5,
    front: 'south',
    fasciaBg: '#1c5a6e',
    fasciaFg: '#ffffff',
    fasciaSub: '#bfe4ec',
    accent: '#54c4d8',
  },
  {
    id: '3f-3coins',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: '3COINS',
    jp: 'スリーコインズ',
    sub: 'DAILY GOODS · HOME & ACCESSORIES',
    theme: 'threeCoins',
    a0: -21.5,
    a1: -6.5,
    b0: -13.2,
    b1: -7.4,
    height: 2.5,
    front: 'south',
    fasciaBg: '#f6f3eb',
    fasciaFg: '#1f362e',
    fasciaSub: '#5a766c',
    accent: '#68a888',
    staffed: true,
  },
  {
    id: '3f-gu-north',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'GU',
    jp: 'ジーユー（レディース・メンズ）',
    sub: 'YOUR FREEDOM · FASHION FLAGSHIP',
    theme: 'guNavy',
    a0: -3.5,
    a1: 27.0,
    b0: -13.2,
    b1: -7.4,
    height: 2.52,
    front: 'south',
    fasciaBg: '#0d2466',
    fasciaFg: '#ffe000',
    fasciaSub: '#e4ecff',
    accent: '#ffe000',
    staffed: true,
  },
  {
    id: '3f-gu-east-north',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'GU  LINKS UMEDA',
    jp: 'ジーユー 旗艦店',
    sub: 'DENIM · KNITWEAR · OUTERWEAR',
    theme: 'guNavy',
    a0: 34.5,
    a1: 50.5,
    b0: -13.0,
    b1: -7.4,
    height: 2.52,
    front: 'south',
    fasciaBg: '#0d2466',
    fasciaFg: '#ffe000',
    fasciaSub: '#ffffff',
    accent: '#ffe000',
  },
  {
    id: '3f-gu-east-wall',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'GU',
    jp: 'ジーユー コーディネート',
    sub: 'SEASONAL COLLECTION · FITTING',
    theme: 'guNavy',
    a0: 46.8,
    a1: 53.5,
    b0: -4.2,
    b1: 4.5,
    height: 2.52,
    front: 'west',
    fasciaBg: '#0d2466',
    fasciaFg: '#ffe000',
    fasciaSub: '#dce8ff',
    accent: '#ffe000',
  },
  {
    id: '3f-gu-island',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'GU  SEASONAL PICKS',
    jp: 'ジーユー ウィンター',
    sub: 'HEAVY SWEAT · HEAT PADDED',
    theme: 'guNavy',
    a0: 35.0,
    a1: 42.8,
    b0: -0.6,
    b1: 5.8,
    height: 2.46,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#0d2466',
    fasciaFg: '#ffe000',
    fasciaSub: '#ffffff',
    accent: '#ffe000',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '3f-jins',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'JINS',
    jp: 'ジンズ',
    sub: 'EYEWEAR · 30-MIN LENS CRAFTING',
    theme: 'jinsWhite',
    a0: -30.5,
    a1: -17.0,
    b0: 0.2,
    b1: 6.8,
    height: 2.46,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f8f7f4',
    fasciaFg: '#1b1d20',
    fasciaSub: '#c82026',
    accent: '#d41e24',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '3f-earth',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'earth music&ecology',
    jp: 'アース ミュージック＆エコロジー',
    sub: 'NATURAL GARMENTS · WOMEN',
    theme: 'earthSage',
    a0: -13.0,
    a1: 4.5,
    b0: 0.2,
    b1: 6.8,
    height: 2.46,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#eef0e6',
    fasciaFg: '#2d3a2e',
    fasciaSub: '#687a68',
    accent: '#88a682',
    lowIsland: true,
  },
  {
    id: '3f-onaoshi',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'Onaoshi lab.  お直しラボ',
    jp: '洋服・バッグのお直し お直しラボ',
    sub: 'GARMENT ALTERATION & BAG REPAIR',
    theme: 'onaoshiLab',
    a0: -28.0,
    a1: -16.5,
    b0: 13.8,
    b1: 19.6,
    height: 2.48,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#242220',
    fasciaFg: '#faf7f0',
    fasciaSub: '#d2c8b8',
    accent: '#c89b60',
    staffed: true,
  },
  {
    id: '3f-fun-lupis',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    title: 'FUN · LUPIS',
    jp: 'ファン・ルピス',
    sub: 'TREND APPAREL & ACCESSORIES',
    theme: 'linksFashion',
    a0: -12.0,
    a1: 3.5,
    b0: 13.8,
    b1: 19.6,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f2ece2',
    fasciaFg: '#282422',
    fasciaSub: '#786e64',
    accent: '#c49c68',
    lowIsland: true,
  },

  // --- 3F South Yodobashi Wing (world frame) ---
  {
    id: '3f-yodo-diy',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'アウトドア・DIY',
    jp: 'キャンプ・DIY・カー用品',
    sub: 'CAMPING · OUTDOOR · DIY TOOLS',
    theme: 'yodoOutdoorDiy',
    a0: 90.0,
    a1: 108.0,
    b0: -179.8,
    b1: -174.0,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1c242b',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffd24a',
    accent: '#b51724',
  },
  {
    id: '3f-yodo-camp',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'キャンプ・アウトドア',
    jp: 'キャンプ用品・テント・ランタン',
    sub: 'TENTS · LANTERNS · COOLERS',
    theme: 'yodoOutdoorDiy',
    a0: 79.5,
    a1: 95.5,
    b0: -156.2,
    b1: -150.6,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#22382b',
    fasciaFg: '#ffffff',
    fasciaSub: '#cfe6d2',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '3f-yodo-travel-n',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'スーツケース・トラベル',
    jp: 'スーツケース・トラベル用品',
    sub: 'SUITCASES · TRAVEL BAGS · ADAPTERS',
    theme: 'yodoLuggage',
    a0: 103.0,
    a1: 134.5,
    b0: -165.8,
    b1: -160.4,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1a2028',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2dce6',
    accent: '#b51724',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '3f-yodo-travel-s',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'トラベルバッグ・キャリー',
    jp: 'ビジネスバッグ・スーツケース',
    sub: 'CARRY-ON · RIMOWA · SAMSONITE',
    theme: 'yodoLuggage',
    a0: 103.0,
    a1: 134.5,
    b0: -156.2,
    b1: -150.6,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#222832',
    fasciaFg: '#ffffff',
    fasciaSub: '#cfd6e0',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '3f-yodo-media',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'CD・DVD・BD',
    jp: '音楽・映像ソフト CD / DVD / Blu-ray',
    sub: 'MUSIC · FILMS · ANIME BLU-RAY',
    theme: 'yodoMedia',
    a0: 88.5,
    a1: 114.5,
    b0: -130.8,
    b1: -125.0,
    height: 2.48,
    front: 'north',
    fasciaBg: '#b51724',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe2e4',
    accent: '#181a1f',
    lowIsland: true,
  },
  {
    id: '3f-yodo-projector',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'TV・レコーダー・プロジェクター',
    jp: 'プロジェクター・テレビ台・ケーブル',
    sub: 'HOME THEATER · 4K PROJECTORS',
    theme: 'yodoTvWall',
    a0: 114.0,
    a1: 133.5,
    b0: -179.8,
    b1: -174.0,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#12151a',
    fasciaFg: '#ffffff',
    fasciaSub: '#9ad4ff',
    accent: '#b51724',
  },
  {
    id: '3f-yodo-tv-south',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'TV・レコーダー',
    jp: '4K 有機ELテレビ・ブルーレイレコーダー',
    sub: '4K OLED · MINI-LED · BLU-RAY',
    theme: 'yodoTvWall',
    a0: 154.5,
    a1: 172.0,
    b0: -142.8,
    b1: -137.8,
    height: 2.48,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#10141a',
    fasciaFg: '#ffffff',
    fasciaSub: '#90d0ff',
    accent: '#b51724',
    staffed: true,
  },
  {
    id: '3f-yodo-audio-c',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'オーディオ・サウンドバー',
    jp: '単品オーディオ・サウンドバー・スピーカー',
    sub: 'HI-FI AUDIO · SOUNDBARS · AMPS',
    theme: 'yodoAudio',
    a0: 121.0,
    a1: 146.0,
    b0: -130.8,
    b1: -125.0,
    height: 2.48,
    front: 'north',
    fasciaBg: '#1a1c20',
    fasciaFg: '#ffffff',
    fasciaSub: '#d8c290',
    accent: '#b51724',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '3f-yodo-audio-e',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'ハイレゾ・単品オーディオ',
    jp: '高級スピーカー・レコードプレーヤー',
    sub: 'TOWER SPEAKERS · TURNTABLES',
    theme: 'yodoAudio',
    a0: 153.5,
    a1: 176.5,
    b0: -130.8,
    b1: -125.0,
    height: 2.48,
    front: 'north',
    fasciaBg: '#1f1c1a',
    fasciaFg: '#f8f4ec',
    fasciaSub: '#d8be88',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '3f-yodo-headphone-n',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'イヤホン・ヘッドホン',
    jp: 'マイク・イヤホン・ヘッドホン試聴コーナー',
    sub: 'HEADPHONES · HI-RES · STUDIO MICS',
    theme: 'yodoHeadphone',
    a0: 190.5,
    a1: 202.5,
    b0: -163.5,
    b1: -152.0,
    height: 2.48,
    front: 'west',
    fasciaBg: '#141820',
    fasciaFg: '#ffffff',
    fasciaSub: '#7ce0ff',
    accent: '#b51724',
    staffed: true,
  },
  {
    id: '3f-yodo-headphone-s',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    title: 'ワイヤレスイヤホン',
    jp: '完全ワイヤレス・ノイズキャンセリング',
    sub: 'TRUE WIRELESS · ANC EARBUDS',
    theme: 'yodoHeadphone',
    a0: 185.0,
    a1: 197.5,
    b0: -144.2,
    b1: -138.0,
    height: 2.48,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#161b24',
    fasciaFg: '#ffffff',
    fasciaSub: '#8ae4ff',
    accent: '#b51724',
    lowIsland: true,
  },

  // ==========================================================================
  // 4F (y = 15, ceilY = 17.66, maxShopH = 2.54)
  // ==========================================================================
  // --- 4F North LINKS Wing (hoshi frame) ---
  {
    id: '4f-globalwork',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    title: 'GLOBAL WORK',
    jp: 'グローバルワーク',
    sub: 'EVERYDAY CASUAL · MEN & WOMEN',
    theme: 'globalWork',
    a0: -53.5,
    a1: -46.8,
    b0: -7.5,
    b1: 6.8,
    height: 2.5,
    front: 'east',
    fasciaBg: '#f6f4ee',
    fasciaFg: '#142648',
    fasciaSub: '#4a5e82',
    accent: '#184490',
    staffed: true,
  },
  {
    id: '4f-graniph',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    title: 'graniph',
    jp: 'グラニフ',
    sub: 'GRAPHIC LIFE STORE · ART TEES',
    theme: 'graniph',
    a0: -43.5,
    a1: -16.5,
    b0: -13.2,
    b1: -7.4,
    height: 2.5,
    front: 'south',
    fasciaBg: '#f6f4f0',
    fasciaFg: '#d62028',
    fasciaSub: '#30343a',
    accent: '#d62028',
    staffed: true,
  },
  {
    id: '4f-azul',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    title: 'AZUL BY MOUSSY',
    jp: 'アズール バイ マウジー',
    sub: 'MODERN COOL STREETWEAR',
    theme: 'azulDark',
    a0: -11.5,
    a1: 23.0,
    b0: -13.2,
    b1: -7.4,
    height: 2.5,
    front: 'south',
    fasciaBg: '#1c1d20',
    fasciaFg: '#f8f8f6',
    fasciaSub: '#b8bcc4',
    accent: '#dce0e6',
    staffed: true,
  },
  {
    id: '4f-xebio-north',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    title: 'SUPER SPORTS XEBIO',
    jp: 'スーパースポーツゼビオ（ランニング・サッカー）',
    sub: 'ATHLETIC GEAR · RUNNING · TEAM SPORTS',
    theme: 'xebioSports',
    a0: -13.0,
    a1: 5.0,
    b0: 0.2,
    b1: 6.8,
    height: 2.48,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#0047a0',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe040',
    accent: '#e02428',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '4f-xebio-south',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    title: 'SUPER SPORTS XEBIO',
    jp: 'スーパースポーツゼビオ 旗艦売場',
    sub: 'BASKETBALL · TENNIS · TRAINING',
    theme: 'xebioSports',
    a0: -23.5,
    a1: 4.5,
    b0: 13.8,
    b1: 20.0,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#0047a0',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe040',
    accent: '#e02428',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '4f-abcmart-north',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    title: 'ABC-MART  GRAND STAGE',
    jp: 'ABCマート グランドステージ',
    sub: 'LIMITED SNEAKERS & STREET APPAREL',
    theme: 'abcMart',
    a0: 34.5,
    a1: 50.5,
    b0: -13.0,
    b1: -7.4,
    height: 2.52,
    front: 'south',
    fasciaBg: '#161719',
    fasciaFg: '#ffffff',
    fasciaSub: '#a8e054',
    accent: '#98d840',
    staffed: true,
  },
  {
    id: '4f-abcmart-island',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    title: 'ABC-MART  GRAND STAGE',
    jp: 'グランドステージ スニーカーギャラリー',
    sub: 'NIKE · ADIDAS · CONVERSE · NEW BALANCE',
    theme: 'abcMart',
    a0: 35.0,
    a1: 42.8,
    b0: -0.6,
    b1: 5.8,
    height: 2.46,
    front: 'west',
    secondaryFront: 'north',
    fasciaBg: '#161719',
    fasciaFg: '#ffffff',
    fasciaSub: '#a8e054',
    accent: '#98d840',
    lowIsland: true,
  },

  // --- 4F South Yodobashi Wing (world frame) ---
  {
    id: '4f-yodo-lighting-n',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '照明器具',
    jp: 'LEDシーリングライト・ペンダント照明',
    sub: 'LED CEILING LIGHTS · PENDANTS · BULBS',
    theme: 'yodoLighting',
    a0: 79.5,
    a1: 95.5,
    b0: -156.2,
    b1: -150.6,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1e2228',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe89c',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '4f-yodo-lighting-s',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '電球・防災・電源タップ',
    jp: '照明器具・ポータブル電源・防災グッズ',
    sub: 'SMART LIGHTING · POWER STATIONS',
    theme: 'yodoLighting',
    a0: 78.5,
    a1: 95.5,
    b0: -142.8,
    b1: -137.8,
    height: 2.48,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1e2228',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe89c',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '4f-yodo-massage',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: 'マッサージチェア・美容健康',
    jp: 'マッサージチェア・フィットネス・理美容',
    sub: 'MASSAGE CHAIRS · FITNESS · BEAUTY',
    theme: 'yodoMassage',
    a0: 90.0,
    a1: 108.0,
    b0: -179.8,
    b1: -174.0,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#2b2420',
    fasciaFg: '#faf6ee',
    fasciaSub: '#e2c8a4',
    accent: '#b51724',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '4f-yodo-bedding',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '寝具',
    jp: '枕・マットレス・リカバリーウェア',
    sub: 'PILLOWS · MATTRESSES · RECOVERY WEAR',
    theme: 'yodoBedding',
    a0: 114.0,
    a1: 133.5,
    b0: -179.8,
    b1: -174.0,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#26364c',
    fasciaFg: '#ffffff',
    fasciaSub: '#cde0f8',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '4f-yodo-washer',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '冷蔵庫・洗濯機',
    jp: 'ドラム式洗濯乾燥機・縦型洗濯機',
    sub: 'DRUM WASHERS · DRYERS · LAUNDRY',
    theme: 'yodoFridgeWash',
    a0: 103.0,
    a1: 134.5,
    b0: -165.8,
    b1: -160.4,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#182436',
    fasciaFg: '#ffffff',
    fasciaSub: '#b8d8f8',
    accent: '#b51724',
    staffed: true,
  },
  {
    id: '4f-yodo-fridge',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '冷蔵庫・冷凍庫',
    jp: '大型冷蔵庫・省エネ冷蔵庫コーナー',
    sub: 'MULTI-DOOR REFRIGERATORS · FREEZERS',
    theme: 'yodoFridgeWash',
    a0: 103.0,
    a1: 134.5,
    b0: -156.2,
    b1: -150.6,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#16202e',
    fasciaFg: '#ffffff',
    fasciaSub: '#c0dcf6',
    accent: '#b51724',
  },
  {
    id: '4f-yodo-kitchen-w',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '調理家電',
    jp: 'オーブンレンジ・トースター・ホットプレート',
    sub: 'OVENS · TOASTERS · COOKWARE',
    theme: 'yodoKitchen',
    a0: 88.5,
    a1: 114.5,
    b0: -130.8,
    b1: -125.0,
    height: 2.48,
    front: 'north',
    fasciaBg: '#b51724',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe8d8',
    accent: '#181a1f',
    lowIsland: true,
  },
  {
    id: '4f-yodo-kitchen-c',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '炊飯器・調理家電',
    jp: '高級炊飯器・コーヒーメーカー・ミキサー',
    sub: 'RICE COOKERS · ESPRESSO · BLENDERS',
    theme: 'yodoKitchen',
    a0: 121.0,
    a1: 146.0,
    b0: -130.8,
    b1: -125.0,
    height: 2.48,
    front: 'north',
    fasciaBg: '#24201e',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffdca8',
    accent: '#b51724',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '4f-yodo-kitchen-mid',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: 'キッチン家電・空気清浄機',
    jp: '炊飯器・加湿器・空気清浄機',
    sub: 'KITCHEN · AIR PURIFIERS · HUMIDIFIERS',
    theme: 'yodoKitchen',
    a0: 154.5,
    a1: 172.0,
    b0: -156.2,
    b1: -150.6,
    height: 2.48,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1c242e',
    fasciaFg: '#ffffff',
    fasciaSub: '#cfe4f8',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '4f-yodo-ac-mid',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: 'エアコン・季節家電',
    jp: 'エアコン・省エネ冷暖房・サーキュレーター',
    sub: 'AIR CONDITIONERS · HEATERS · FANS',
    theme: 'yodoAcSeasonal',
    a0: 154.5,
    a1: 172.0,
    b0: -142.8,
    b1: -137.8,
    height: 2.48,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#0c4076',
    fasciaFg: '#ffffff',
    fasciaSub: '#cce8ff',
    accent: '#b51724',
    staffed: true,
  },
  {
    id: '4f-yodo-ac-east',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '季節家電・空気清浄機',
    jp: '加湿器・暖房機・掃除機コーナー',
    sub: 'SEASONAL APPLIANCES · VACUUMS',
    theme: 'yodoAcSeasonal',
    a0: 190.5,
    a1: 202.5,
    b0: -163.5,
    b1: -152.0,
    height: 2.48,
    front: 'west',
    fasciaBg: '#0f3c6c',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8e4ff',
    accent: '#b51724',
  },
  {
    id: '4f-yodo-vacuum',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    title: '掃除機・ロボット掃除機',
    jp: 'コードレス掃除機・ロボット掃除機',
    sub: 'CORDLESS & ROBOT VACUUMS',
    theme: 'yodoAcSeasonal',
    a0: 185.0,
    a1: 197.5,
    b0: -144.2,
    b1: -138.0,
    height: 2.48,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#1c2430',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8dcf2',
    accent: '#b51724',
    lowIsland: true,
  },

  // ==========================================================================
  // 5F (y = 18, ceilY = 21.60, maxShopH = 3.38)
  // ==========================================================================
  // --- 5F North LINKS Wing (hoshi frame) ---
  {
    id: '5f-daiso-west',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'DAISO  ダイソー',
    jp: 'ダイソー 西日本最大級フロア',
    sub: '100 YEN VARIETY · LIVING · KITCHEN · CRAFT',
    theme: 'daisoPink',
    a0: -53.5,
    a1: -46.8,
    b0: -8.5,
    b1: 6.8,
    height: 3.12,
    front: 'east',
    fasciaBg: '#e6007e',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe0f0',
    accent: '#ffffff',
    staffed: true,
  },
  {
    id: '5f-daiso-nw',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'DAISO',
    jp: 'ダイソー 文具・収納・インテリア',
    sub: 'STATIONERY · STORAGE · DECOR',
    theme: 'daisoPink',
    a0: -44.0,
    a1: -31.5,
    b0: -13.2,
    b1: -7.4,
    height: 3.12,
    front: 'south',
    fasciaBg: '#e6007e',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe4f2',
    accent: '#ffffff',
  },
  {
    id: '5f-animate',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'animate Import Shop',
    jp: 'アニメイト インポートショップ',
    sub: 'ANIME GOODS · CHARACTER MERCH',
    theme: 'animateBlue',
    a0: -28.0,
    a1: -11.5,
    b0: -13.2,
    b1: -7.4,
    height: 3.06,
    front: 'south',
    fasciaBg: '#0b52b0',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2e8ff',
    accent: '#ffcf24',
    staffed: true,
  },
  {
    id: '5f-quickgarage',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'Quick Garage',
    jp: 'クイックガレージ（Apple 正規サービス）',
    sub: 'APPLE AUTHORIZED SERVICE PROVIDER',
    theme: 'quickGarage',
    a0: -7.5,
    a1: 5.5,
    b0: -13.2,
    b1: -7.4,
    height: 3.06,
    front: 'south',
    fasciaBg: '#222428',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8cdd4',
    accent: '#e8eaee',
    staffed: true,
  },
  {
    id: '5f-thankyoumart-n',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'サンキューマート',
    jp: 'サンキューマート（390円ショップ）',
    sub: 'THANK YOU MART · POP VARIETY',
    theme: 'thankYouMart',
    a0: 9.5,
    a1: 26.5,
    b0: -13.2,
    b1: -7.4,
    height: 3.06,
    front: 'south',
    fasciaBg: '#ffd400',
    fasciaFg: '#1e1810',
    fasciaSub: '#d41c64',
    accent: '#e82470',
  },
  {
    id: '5f-honeys',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'Honeys',
    jp: 'ハニーズ',
    sub: 'LADIES FASHION · EVERYDAY TRENDS',
    theme: 'honeysCream',
    a0: -30.5,
    a1: -17.0,
    b0: 0.2,
    b1: 6.8,
    height: 2.9,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f6f0e6',
    fasciaFg: '#2c1e1c',
    fasciaSub: '#8e4850',
    accent: '#a84452',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '5f-coca',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'coca',
    jp: 'コカ',
    sub: 'ADULT CASUAL · RELAXED SILHOUETTE',
    theme: 'cocaMinimal',
    a0: -13.0,
    a1: 4.5,
    b0: 0.2,
    b1: 6.8,
    height: 2.9,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f4f2ec',
    fasciaFg: '#1e1e1e',
    fasciaSub: '#6c6a66',
    accent: '#303030',
    lowIsland: true,
  },
  {
    id: '5f-molly-print',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'Mollyfantasy  PRINT STUDIO',
    jp: 'モーリーファンタジー プリントシール機',
    sub: 'PURIKURA · PHOTO BOOTHS · CAPSULES',
    theme: 'mollyArcade',
    a0: -26.5,
    a1: -13.5,
    b0: 13.8,
    b1: 19.6,
    height: 2.96,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1c7c48',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe864',
    accent: '#f6c820',
  },
  {
    id: '5f-skids-north',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    title: 'SKiDS GARDEN  スキッズガーデン',
    jp: 'モーリーファンタジー・スキッズガーデン',
    sub: 'KIDS INDOOR PLAYGROUND & FAMILY ARCADE',
    theme: 'skidsGarden',
    a0: 34.5,
    a1: 50.5,
    b0: -13.0,
    b1: -7.4,
    height: 3.18,
    front: 'south',
    fasciaBg: '#f6faf0',
    fasciaFg: '#1c7c42',
    fasciaSub: '#e85224',
    accent: '#f4c018',
    staffed: true,
  },

  // --- 5F South Yodobashi Wing (world frame) ---
  {
    id: '5f-yodo-tcg',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: 'トレーディングカード・ミニ四駆',
    jp: 'トレカ・ミニ四駆・ホビー',
    sub: 'TRADING CARDS · MINI 4WD · HOBBY',
    theme: 'yodoToys',
    a0: 90.0,
    a1: 108.0,
    b0: -179.8,
    b1: -174.0,
    height: 3.04,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#b51724',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe478',
    accent: '#ffd020',
    lowIsland: true,
  },
  {
    id: '5f-yodo-toys-n',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: 'おもちゃ・知育玩具',
    jp: 'キャラクター玩具・ブロック・キッズトイ',
    sub: 'CHARACTER TOYS · LEGO · KIDS',
    theme: 'yodoToys',
    a0: 103.0,
    a1: 134.5,
    b0: -165.8,
    b1: -160.4,
    height: 3.02,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#e8681c',
    fasciaFg: '#ffffff',
    fasciaSub: '#fff0c8',
    accent: '#ffd228',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '5f-yodo-toys-s',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: '知育玩具・ファミリーゲーム',
    jp: '知育玩具・ボードゲーム・ジグソーパズル',
    sub: 'EDUCATIONAL TOYS · PUZZLES · GAMES',
    theme: 'yodoToys',
    a0: 103.0,
    a1: 134.5,
    b0: -156.2,
    b1: -150.6,
    height: 3.02,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1d78c2',
    fasciaFg: '#ffffff',
    fasciaSub: '#d8f0ff',
    accent: '#ffd228',
    lowIsland: true,
  },
  {
    id: '5f-yodo-piano-n',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: '電子ピアノ・楽器',
    jp: '電子ピアノ・シンセサイザー・デジタル楽器',
    sub: 'DIGITAL PIANOS · SYNTHS · INSTRUMENTS',
    theme: 'yodoPiano',
    a0: 114.0,
    a1: 133.5,
    b0: -179.8,
    b1: -174.0,
    height: 3.04,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#221c18',
    fasciaFg: '#faf6ee',
    fasciaSub: '#d8c094',
    accent: '#c8a264',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '5f-yodo-piano-s',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: '電子ピアノ試奏コーナー',
    jp: '電子ピアノ・キーボード・防音マット',
    sub: 'YAMAHA · ROLAND · KAWAI DEMO',
    theme: 'yodoPiano',
    a0: 88.5,
    a1: 114.5,
    b0: -130.8,
    b1: -125.0,
    height: 3.04,
    front: 'north',
    fasciaBg: '#261e1a',
    fasciaFg: '#faf6ee',
    fasciaSub: '#d8c298',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '5f-yodo-models-n',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: '鉄道模型・プラモデル',
    jp: 'Nゲージ鉄道模型・ガンプラ・工作工具',
    sub: 'N-GAUGE RAILWAYS · GUNPLA · MODEL KITS',
    theme: 'yodoModels',
    a0: 154.5,
    a1: 172.0,
    b0: -156.2,
    b1: -150.6,
    height: 3.04,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#162844',
    fasciaFg: '#ffffff',
    fasciaSub: '#9ad4ff',
    accent: '#b51724',
    lowIsland: true,
    staffed: true,
  },
  {
    id: '5f-yodo-models-s',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: 'プラモデル・フィギュア',
    jp: 'キャラクタープラモデル・スケールモデル',
    sub: 'PLASTIC MODELS · FIGURES · PAINTS',
    theme: 'yodoModels',
    a0: 154.5,
    a1: 172.0,
    b0: -142.8,
    b1: -137.8,
    height: 3.04,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1c2432',
    fasciaFg: '#ffffff',
    fasciaSub: '#cfdcf0',
    accent: '#b51724',
    lowIsland: true,
  },
  {
    id: '5f-yodo-puzzle-s',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: '知育玩具・キャラクターグッズ',
    jp: 'ぬいぐるみ・ボードゲーム・幼児玩具',
    sub: 'PLUSH · BOARD GAMES · FAMILY',
    theme: 'yodoToys',
    a0: 121.0,
    a1: 146.0,
    b0: -130.8,
    b1: -125.0,
    height: 3.02,
    front: 'north',
    fasciaBg: '#1b6aa8',
    fasciaFg: '#ffffff',
    fasciaSub: '#daf0ff',
    accent: '#ffd228',
    lowIsland: true,
  },
  {
    id: '5f-yodo-books',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: 'コミック・書籍',
    jp: 'コミック・ライトノベル・攻略本・雑誌',
    sub: 'MANGA · COMICS · ART BOOKS · GUIDES',
    theme: 'yodoBooks',
    a0: 190.5,
    a1: 202.5,
    b0: -163.5,
    b1: -152.0,
    height: 3.08,
    front: 'west',
    fasciaBg: '#3c2c20',
    fasciaFg: '#faf6ee',
    fasciaSub: '#e2cca4',
    accent: '#b51724',
    staffed: true,
  },
  {
    id: '5f-yodo-gaming-e',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: 'TVゲーム・eスポーツ',
    jp: 'TVゲーム・ゲーミングPC・eスポーツ',
    sub: 'CONSOLE GAMING · ESPORTS ARENA',
    theme: 'yodoGaming',
    a0: 185.0,
    a1: 197.5,
    b0: -144.2,
    b1: -138.0,
    height: 3.06,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#101420',
    fasciaFg: '#ffffff',
    fasciaSub: '#4ee4ff',
    accent: '#e01e5a',
    staffed: true,
  },
  {
    id: '5f-yodo-gaming-s',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    title: 'TVゲームソフト・周辺機器',
    jp: 'Nintendo Switch・PS5・コントローラー',
    sub: 'SWITCH · PS5 · CONTROLLERS',
    theme: 'yodoGaming',
    a0: 153.5,
    a1: 176.5,
    b0: -130.8,
    b1: -125.0,
    height: 3.04,
    front: 'north',
    fasciaBg: '#141824',
    fasciaFg: '#ffffff',
    fasciaSub: '#70e0ff',
    accent: '#b51724',
    lowIsland: true,
  },
] as const

for (const s of linksMidShops) {
  registerObb(s.id, s.y, s.frame, s.a0, s.a1, s.b0, s.b1, s.height)
}

// ============================================================================
// 4. Flagship Architectural Props (TV Demo Wall, Sneaker Wall, Gong cha,
//    DAISO 100-Yen Rows, Mollyfantasy Claw/Arcade Banks, Gachagacha Rows)
// ============================================================================

export const linksMidProps: readonly LinksMidPropSpec[] = [
  // --- 3F Hero TV Demo Wall (Yodobashi Center-East) + Floor Guides ---
  {
    id: '3f-yodo-tv-hero',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    kind: 'yodoTvDemoWall',
    a0: 154.5,
    a1: 172.0,
    b0: -156.2,
    b1: -150.6,
    height: 2.5,
    front: 'south',
    label: '4K OLED TV · レコーダー',
    sub: 'BRAVIA · VIERA · REGZA · AQUOS DEMO WALL',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: '3f-guide-north',
    y: 12,
    frame: 'hoshi',
    wing: 'links',
    kind: 'guideMonolith',
    a0: -1.5,
    a1: -0.1,
    b0: 23.2,
    b1: 24.1,
    height: 2.1,
    front: 'south',
  },
  {
    id: '3f-guide-south',
    y: 12,
    frame: 'world',
    wing: 'yodobashi',
    kind: 'guideMonolith',
    a0: 138.8,
    a1: 140.0,
    b0: -149.5,
    b1: -148.6,
    height: 2.1,
    front: 'south',
  },

  // --- 4F Walk-In Gong cha Counter + ABC-MART Illuminated Sneaker Wall + Guides ---
  {
    id: '4f-gongcha-counter',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    kind: 'gongchaCounter',
    a0: -31.2,
    a1: -26.2,
    b0: 0.2,
    b1: 6.8,
    height: 2.48,
    front: 'east',
    label: 'Gong cha  貢茶',
    sub: 'TAIWANESE BREWED TEA · TAPIOCA',
    staffed: true,
    staffRole: 'food',
  },
  {
    id: '4f-abcmart-sneaker-wall',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    kind: 'abcSneakerWall',
    a0: 46.8,
    a1: 53.5,
    b0: -4.2,
    b1: 4.6,
    height: 2.52,
    front: 'west',
    label: 'ABC-MART GRAND STAGE',
    sub: 'SNEAKER GALLERY WALL',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: '4f-guide-north',
    y: 15,
    frame: 'hoshi',
    wing: 'links',
    kind: 'guideMonolith',
    a0: -1.5,
    a1: -0.1,
    b0: 23.2,
    b1: 24.1,
    height: 2.1,
    front: 'south',
  },
  {
    id: '4f-guide-south',
    y: 15,
    frame: 'world',
    wing: 'yodobashi',
    kind: 'guideMonolith',
    a0: 138.8,
    a1: 140.0,
    b0: -149.5,
    b1: -148.6,
    height: 2.1,
    front: 'south',
  },

  // --- 5F DAISO 100-Yen Shelving Rows + Mollyfantasy Claw & Arcade Banks + Gachagacha Forest ---
  {
    id: '5f-daiso-row-1',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    kind: 'daisoGondola',
    a0: -43.2,
    a1: -36.0,
    b0: -0.4,
    b1: 1.9,
    height: 1.95,
    front: 'north',
    label: 'DAISO  キッチン・収納',
    sub: '100 YEN KITCHEN & STORAGE',
  },
  {
    id: '5f-daiso-row-2',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    kind: 'daisoGondola',
    a0: -43.2,
    a1: -36.0,
    b0: 4.5,
    b1: 6.8,
    height: 1.95,
    front: 'south',
    label: 'DAISO  文具・DIY・コスメ',
    sub: '100 YEN STATIONERY & CRAFT',
  },
  {
    id: '5f-molly-claws',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    kind: 'mollyClawBank',
    a0: 35.0,
    a1: 42.8,
    b0: -0.6,
    b1: 5.8,
    height: 2.35,
    front: 'west',
    label: 'Mollyfantasy  UFO CATCHER',
    sub: 'CRANE GAMES · PLUSH PRIZES',
  },
  {
    id: '5f-molly-arcade',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    kind: 'mollyArcadeRow',
    a0: 46.8,
    a1: 53.5,
    b0: -4.2,
    b1: 4.6,
    height: 2.65,
    front: 'west',
    label: 'Mollyfantasy  ARCADE',
    sub: 'RHYTHM · MEDAL · FAMILY GAMES',
    staffed: true,
    staffRole: 'retail',
  },
  {
    id: '5f-yodo-gacha-1',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    kind: 'yodoGachaBank',
    a0: 79.5,
    a1: 95.5,
    b0: -156.2,
    b1: -150.8,
    height: 2.15,
    front: 'south',
    label: 'ガチャガチャの森',
    sub: 'CAPSULE TOY JUNGLE · 800+ MACHINES',
  },
  {
    id: '5f-yodo-gacha-2',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    kind: 'yodoGachaBank',
    a0: 78.5,
    a1: 95.5,
    b0: -142.8,
    b1: -138.0,
    height: 2.15,
    front: 'north',
    label: 'ガチャガチャの森  カプセルトイ',
    sub: 'ANIME · MINIATURES · FIGURES',
  },
  {
    id: '5f-guide-north',
    y: 18,
    frame: 'hoshi',
    wing: 'links',
    kind: 'guideMonolith',
    a0: -1.5,
    a1: -0.1,
    b0: 23.2,
    b1: 24.1,
    height: 2.1,
    front: 'south',
  },
  {
    id: '5f-guide-south',
    y: 18,
    frame: 'world',
    wing: 'yodobashi',
    kind: 'guideMonolith',
    a0: 138.8,
    a1: 140.0,
    b0: -149.5,
    b1: -148.6,
    height: 2.1,
    front: 'south',
  },
] as const

for (const prop of linksMidProps) {
  registerObb(prop.id, prop.y, prop.frame, prop.a0, prop.a1, prop.b0, prop.b1, prop.height)
}

// ============================================================================
// 5. Walk-In 4F Gong cha Cafe Tables (8 seats) & 3F–5F Corridor Benches (12 seats)
//    -> 20 Interactive Sittable Seats (prefix 'lkMid:')
// ============================================================================

export const linksMidCafeTables: readonly LinksCafeTableSpec[] = [
  // 4F Walk-in Gong cha Bubble Tea Seating Lounge (hoshi frame, strictly east of counter [-31.2..-26.2],
  // west of XEBIO [-13..+5], between v=0.4 and v=6.6, leaving wide circulation around every table!)
  { id: '4f-gc-t1', y: 15, frame: 'hoshi', a: -22.2, b: 1.5, axis: 'u' },
  { id: '4f-gc-t2', y: 15, frame: 'hoshi', a: -22.2, b: 5.5, axis: 'u' },
  { id: '4f-gc-t3', y: 15, frame: 'hoshi', a: -17.2, b: 1.5, axis: 'u' },
  { id: '4f-gc-t4', y: 15, frame: 'hoshi', a: -17.2, b: 5.5, axis: 'u' },
] as const

export const linksMidBenches: readonly LinksBenchSpec[] = [
  // 3F Benches (LINKS North promenade + Yodobashi South boulevard)
  { id: '3f-bench-links', y: 12, frame: 'hoshi', wing: 'links', a: 2.5, b: -4.2, w: 2.0, d: 0.66, localYaw: 0 },
  { id: '3f-bench-yodo', y: 12, frame: 'world', wing: 'yodobashi', a: 162.5, b: -134.5, w: 2.0, d: 0.66, localYaw: pi },
  // 4F Benches
  { id: '4f-bench-links', y: 15, frame: 'hoshi', wing: 'links', a: 2.5, b: -4.2, w: 2.0, d: 0.66, localYaw: 0 },
  { id: '4f-bench-yodo', y: 15, frame: 'world', wing: 'yodobashi', a: 162.5, b: -134.5, w: 2.0, d: 0.66, localYaw: pi },
  // 5F Benches
  { id: '5f-bench-links', y: 18, frame: 'hoshi', wing: 'links', a: 2.5, b: -4.2, w: 2.0, d: 0.66, localYaw: 0 },
  { id: '5f-bench-yodo', y: 18, frame: 'world', wing: 'yodobashi', a: 162.5, b: -134.5, w: 2.0, d: 0.66, localYaw: pi },
] as const

export const linksMidSeats: Seat[] = []

// Register Gong cha cafe table colliders + 2 sittable chairs per table
for (const t of linksMidCafeTables) {
  const w = t.axis === 'u' ? 1.72 : 0.88
  const d = t.axis === 'u' ? 0.88 : 1.72
  registerObb(t.id, t.y, t.frame, t.a - w / 2, t.a + w / 2, t.b - d / 2, t.b + d / 2, 0.92)
  const [wx, wz] = t.frame === 'hoshi' ? hoshiPoint(t.a, t.b) : [t.a, t.b]
  const site = { x: wx, z: wz, yaw: t.frame === 'hoshi' ? hoshi.yaw : 0 }
  if (t.axis === 'u') {
    // Cushions at +/-0.56 m (0.30 m inside +/-0.86 collider edge); stands at +/-1.38 m (0.52 m clear!)
    linksMidSeats.push(
      chair(site, `lkMid:${t.id}:w`, t.y, -0.56, 0, halfPi, 0.48, -1.38, 0),
      chair(site, `lkMid:${t.id}:e`, t.y, 0.56, 0, -halfPi, 0.48, 1.38, 0),
    )
  } else {
    linksMidSeats.push(
      chair(site, `lkMid:${t.id}:n`, t.y, 0, -0.56, 0, 0.48, 0, -1.38),
      chair(site, `lkMid:${t.id}:s`, t.y, 0, 0.56, pi, 0.48, 0, 1.38),
    )
  }
}

// Register corridor rest benches + 2 sittable bench cushions each
for (const b of linksMidBenches) {
  registerObb(b.id, b.y, b.frame, b.a - b.w / 2, b.a + b.w / 2, b.b - b.d / 2, b.b + b.d / 2, 0.54, b.localYaw)
  const [wx, wz] = b.frame === 'hoshi' ? hoshiPoint(b.a, b.b) : [b.a, b.b]
  const site = { x: wx, z: wz, yaw: (b.frame === 'hoshi' ? hoshi.yaw : 0) + b.localYaw }
  for (const [j, u] of [-0.48, 0.48].entries()) {
    // Stand sits 0.90 m forward along bench local +Z (0.57 m clear of bench front edge d/2 = 0.33!)
    linksMidSeats.push(chair(site, `lkMid:${b.id}:${j}`, b.y, u, 0, 0, 0.47, u, 0.9))
  }
}

// ============================================================================
// 6. Twenty Rich Bilingual/Japanese Searchable Destination Pins (3F–5F)
//    HUD Floor Anchor Rule: links3fMain, links4fMain, links5fMain (and all 20
//    zone pins) omit narrow `arrival` boxes so corridors never fall back to
//    another building! ZERO CJK characters in English copy!
// ============================================================================

// ---- 3F (y = 12, 6 pins) ----
gw.pin(
  12,
  134.5,
  -180.5,
  'links3fMain',
  'mall',
  'LINKS UMEDA・友都八喜 3F',
  'LINKS UMEDA & Yodobashi 3F',
  'LINKS UMEDA・ヨドバシカメラ 3F',
  '连接 LINKS UMEDA 北栋时尚生活卖场与友都八喜南栋电视音响卖场的三层中央连廊，暖白商街与冷白家电区在此自然交汇。',
  'Central 3F connector bridging the warm-ivory LINKS UMEDA fashion wing and the bright cool-white Yodobashi Multimedia TV and audio floor.',
)
gh.pin(
  12,
  37.5,
  -5.5,
  'links3fGu',
  'mall',
  'LINKS 3F GU 旗舰店',
  'LINKS 3F GU Flagship',
  'LINKS UMEDA 3F GU（ジーユー）',
  '占据 LINKS 三层东翼与东北长廊的 GU 大型旗舰店，深海蓝与明黄店招下陈列秋冬针织、牛仔与步入式试衣长廊。',
  'Expansive walk-in GU flagship anchoring the east and northeast wings of LINKS UMEDA 3F beneath signature navy-and-yellow signage.',
)
gh.pin(
  12,
  -23.5,
  -2.2,
  'links3fJins3coins',
  'mall',
  'LINKS 3F JINS・3COINS・LuckRack',
  'LINKS 3F JINS · 3COINS · LuckRack',
  '3F JINS・3COINS・LuckRack',
  '三层北西生活杂货与眼镜街区，集结极简白色 JINS 眼镜岛台、3COINS 居家杂货与 LuckRack 折扣时尚卖场。',
  'Northwest lifestyle corridor on LINKS 3F featuring the minimalist JINS eyewear island, 3COINS everyday goods and LuckRack off-price fashion.',
)
gh.pin(
  12,
  -22.0,
  11.8,
  'links3fKiwaOnaoshi',
  'mall',
  'LINKS 3F 贵和制作所・earth・お直しラボ',
  'LINKS 3F Kiwa · earth · Onaoshi Lab',
  '3F 貴和製作所・earth music&ecology・お直しラボ',
  '三层西侧与中南通道汇集手工珠饰专卖店贵和制作所、earth music&ecology 女装及原木柜台服饰修改工坊お直しラボ。',
  'West and south-central LINKS 3F boutiques combining Kiwa Seisakujo craft beads, earth music&ecology apparel and the Onaoshi lab. tailoring studio.',
)
gw.pin(
  12,
  163.5,
  -146.5,
  'yodobashi3fTvAudio',
  'mall',
  '友都八喜 3F 电视・音响・耳机卖场',
  'Yodobashi 3F TV, Audio & Headphones',
  'ヨドバシ梅田 3F テレビ・オーディオ・イヤホン',
  '友都八喜三层东半区旗舰影音卖场，拥有 4K 有机 EL 电视演示墙、蓝光录像机、回音壁高保真音响与东翼耳机试听长台。',
  'East half of Yodobashi Umeda 3F showcasing 4K OLED television demo walls, Blu-ray recorders, hi-fi soundbars and the east headphone listening bar.',
)
gw.pin(
  12,
  118.5,
  -146.5,
  'yodobashi3fTravelOutdoor',
  'mall',
  '友都八喜 3F 旅行箱包・露营・影音碟片',
  'Yodobashi 3F Luggage, Camping & Media',
  'ヨドバシ梅田 3F トラベル・キャンプ・CD/DVD',
  '友都八喜三层西半区卖场，陈列多色硬壳拉杆箱、西端露营账篷与 DIY 工具区，以及南廊 CD・DVD・蓝光影音软体卖场。',
  'West half of Yodobashi Umeda 3F featuring hard-shell suitcases, outdoor camping and DIY gear on the west end and CD/DVD/Blu-ray media aisles.',
)

// ---- 4F (y = 15, 7 pins) ----
gw.pin(
  15,
  134.5,
  -180.5,
  'links4fMain',
  'mall',
  'LINKS UMEDA・友都八喜 4F',
  'LINKS UMEDA & Yodobashi 4F',
  'LINKS UMEDA・ヨドバシカメラ 4F',
  '连接 LINKS 四层大型运动球鞋街区与友都八喜生活白电卖场的中央连廊，北通 XEBIO 与贡茶，南接冰箱空调与按摩椅体验区。',
  'Central 4F connector joining the LINKS UMEDA sports and sneaker wing with Yodobashi Umeda major home appliances and wellness floor.',
)
gh.pin(
  15,
  -5.5,
  -2.2,
  'links4fXebio',
  'mall',
  'LINKS 4F SUPER SPORTS XEBIO 旗舰店',
  'LINKS 4F SUPER SPORTS XEBIO',
  '4F スーパースポーツゼビオ',
  '位于四层北栋正中的大型综合运动用品旗舰店，原木与球场绿陈列岛台涵盖跑步、足球、篮球、网球及健身装备。',
  'Flagship SUPER SPORTS XEBIO occupying central LINKS UMEDA 4F with wood-and-turf athletic islands for running, football, basketball and training gear.',
)
gh.pin(
  15,
  38.0,
  -5.5,
  'links4fAbcMart',
  'mall',
  'LINKS 4F ABC-MART GRAND STAGE',
  'LINKS 4F ABC-MART GRAND STAGE',
  '4F ABCマート グランドステージ',
  '占据四层东翼的工业风旗舰球鞋概念店，暗灰混凝土地坪搭配发光多层球鞋展示墙，呈现各大运动品牌限定鞋款。',
  'Walk-in flagship ABC-MART GRAND STAGE in east LINKS 4F with dark concrete flooring, black ceiling trusses and a multi-tier illuminated sneaker gallery wall.',
)
gh.pin(
  15,
  -24.8,
  3.5,
  'links4fGongCha',
  'mall',
  'LINKS 4F 贡茶 Gong cha',
  'LINKS 4F Gong cha Tea Cafe',
  '4F ゴンチャ（Gong cha）',
  '四层西中步入式台湾现泡茶饮店，暖木吧台、红白店招与明净吧台座位区可供漫游途中驻足小憩。',
  'Walk-in Gong cha bubble tea shop on west-central LINKS UMEDA 4F featuring a warm oak service counter, backlit menu board and interactive table seating.',
)
gh.pin(
  15,
  -30.0,
  -2.2,
  'links4fFashion',
  'mall',
  'LINKS 4F GLOBAL WORK・graniph・AZUL',
  'LINKS 4F GLOBAL WORK · graniph · AZUL',
  '4F GLOBAL WORK・graniph・AZUL BY MOUSSY',
  '四层北廊潮流服饰长廊，汇聚西端 GLOBAL WORK 休闲装、graniph 艺术印花 T 恤与 AZUL BY MOUSSY 都市街头男装女装。',
  'North corridor apparel row on LINKS 4F uniting GLOBAL WORK casual wear, graniph graphic tees and AZUL BY MOUSSY contemporary streetwear.',
)
gw.pin(
  15,
  118.5,
  -146.5,
  'yodobashi4fAppliances',
  'mall',
  '友都八喜 4F 冰箱・洗衣机・厨房家电',
  'Yodobashi 4F Home & Kitchen Appliances',
  'ヨドバシ梅田 4F 冷蔵庫・洗濯機・調理家電',
  '友都八喜四层大型白电与厨电卖场，排列多门节能冰箱、滚筒洗烘一体机，以及南廊电饭煲、烤箱与精品咖啡机展台。',
  'Major white-goods and kitchen floor on Yodobashi 4F lined with multi-door refrigerators, front-load drum washers, rice cookers and espresso machines.',
)
gw.pin(
  15,
  163.5,
  -146.5,
  'yodobashi4fWellnessAc',
  'mall',
  '友都八喜 4F 按摩椅・空调・照明寝具',
  'Yodobashi 4F Massage Chairs, AC & Lighting',
  'ヨドバシ梅田 4F エアコン・照明・マッサージチェア',
  '涵盖东翼壁挂空调与空气净化器展墙、西翼 LED 吸顶灯照明展区，以及北西高端按摩椅与睡眠寝具体验角。',
  'East-wing air conditioner and purifier walls, west-wing LED lighting gallery and northwest massage chair and recovery bedding zone on Yodobashi 4F.',
)

// ---- 5F (y = 18, 7 pins) ----
gw.pin(
  18,
  134.5,
  -180.5,
  'links5fMain',
  'mall',
  'LINKS UMEDA・友都八喜 5F',
  'LINKS UMEDA & Yodobashi 5F',
  'LINKS UMEDA・ヨドバシカメラ 5F',
  '挑高宽敞的五层连廊枢纽，北通 DAISO 旗舰店与莫莉幻想亲子游乐园，南接友都八喜扭蛋森林、玩具模型与主机电竞大卖场。',
  'High-ceiling 5F connector linking LINKS UMEDA DAISO and Mollyfantasy in the north with Yodobashi Umeda toys, gachapon, models and gaming in the south.',
)
gh.pin(
  18,
  -44.8,
  2.8,
  'links5fDaiso',
  'mall',
  'LINKS 5F DAISO 大创旗舰店',
  'LINKS 5F DAISO Mega-Store',
  '5F ダイソー（DAISO）',
  '占据五层北西翼的大型步入式 DAISO 百元店，标志性玫红三折箭头灯箱、原木格栅门头与整齐满载的日用文具收纳货架。',
  'West-wing walk-in DAISO mega-store on LINKS 5F framed by vivid magenta chevron signage, natural timber portal slats and stocked 100-yen shelving rows.',
)
gh.pin(
  18,
  38.0,
  -5.5,
  'links5fMollyfantasy',
  'mall',
  'LINKS 5F 莫莉幻想・亲子乐园',
  'LINKS 5F Mollyfantasy & SKiDS GARDEN',
  '5F モーリーファンタジー・スキッズガーデン',
  '五层东翼森林主题家庭游艺区，暖木地板与垂吊绿叶天花下排布娃娃机阵列、音游街机柜与 SKiDS GARDEN 儿童乐园。',
  'Forest-themed east family amusement center on LINKS 5F beneath lush hanging leaf beams, packed with UFO catcher crane banks, rhythm cabinets and SKiDS GARDEN.',
)
gh.pin(
  18,
  -10.0,
  -2.2,
  'links5fFashionSubculture',
  'mall',
  'LINKS 5F Honeys・coca・animate・390Mart',
  'LINKS 5F Honeys · coca · animate · 390Mart',
  '5F Honeys・coca・アニメイト・サンキューマート',
  '五层中北时尚与二次元杂货长廊，云集 Honeys、coca 休闲服饰、animate Import Shop 动漫周边、サンキューマート 与 Quick Garage 苹果维修中心。',
  'Central-north corridor on LINKS 5F gathering Honeys, coca apparel, animate Import Shop, Thank You Mart pop variety and Quick Garage service center.',
)
gw.pin(
  18,
  100.0,
  -146.5,
  'yodobashi5fGachagacha',
  'mall',
  '友都八喜 5F 扭蛋森林・玩具专区',
  'Yodobashi 5F Gachagacha & Toys',
  'ヨドバシ梅田 5F ガチャガチャの森・おもちゃ',
  '五层西南成排伫立的双层扭蛋机森林与大型儿童知育玩具区，彩色扭蛋舱、积木桌与卡牌迷你四驱车专柜人气鼎盛。',
  'Southwest rows of double-deck gachapon capsule machines alongside character toys, building blocks, trading cards and Mini 4WD aisles on Yodobashi 5F.',
)
gw.pin(
  18,
  163.5,
  -146.5,
  'yodobashi5fHobbyModels',
  'mall',
  '友都八喜 5F 铁道模型・拼装模型・乐器',
  'Yodobashi 5F Model Trains, Gunpla & Pianos',
  'ヨドバシ梅田 5F 鉄道模型・プラモデル・電子ピアノ',
  '五层中东专业模型与乐器区，拥有玻璃罩 N 轨铁道模型沙盘、高耸钢普拉拼装货架及中南侧电子钢琴试奏区。',
  'Central-east hobby and instrument hall on Yodobashi 5F featuring an N-gauge model railway diorama, towering plastic model kit walls and digital pianos.',
)
gw.pin(
  18,
  181.5,
  -146.5,
  'yodobashi5fGamesComics',
  'mall',
  '友都八喜 5F 主机游戏・电竞・漫画书籍',
  'Yodobashi 5F Video Games, Esports & Manga',
  'ヨドバシ梅田 5F TVゲーム・eスポーツ・コミック',
  '五层东翼霓虹光影的主机游戏与电竞体验舱，毗邻友都八喜本馆唯一的漫画与书籍专架，陈列热门单行本与攻略画集。',
  'East-wing console gaming and esports showcase on Yodobashi 5F adjacent to the manga, comic and art-book shelving gallery.',
)

// ============================================================================
// 7. Store Staff (Strictly INSIDE Solid Colliders >= 0.30 m from All 4 Edges!)
// ============================================================================

function faceLocalYaw(dir: LinksFaceDir): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

const staffList: LinksMidStaffSpec[] = []

for (const s of linksMidShops) {
  if (!s.staffed) continue
  const ca = (s.a0 + s.a1) / 2
  const cb = (s.b0 + s.b1) / 2
  const [x, z] = s.frame === 'hoshi' ? hoshiPoint(ca, cb) : [ca, cb]
  const yaw = (s.frame === 'hoshi' ? hoshi.yaw : 0) + faceLocalYaw(s.front)
  staffList.push({ x, y: s.y, z, yaw, role: s.staffRole ?? 'retail' })
}

for (const prop of linksMidProps) {
  if (!prop.staffed) continue
  let sa = (prop.a0 + prop.a1) / 2
  let sb = (prop.b0 + prop.b1) / 2
  if (prop.kind === 'gongchaCounter') {
    // Barista stands cleanly inside the west work area behind the east service counter
    sa = prop.a0 + 1.35
  }
  const [x, z] = prop.frame === 'hoshi' ? hoshiPoint(sa, sb) : [sa, sb]
  const yaw = (prop.frame === 'hoshi' ? hoshi.yaw : 0) + faceLocalYaw(prop.front)
  staffList.push({ x, y: prop.y, z, yaw, role: prop.staffRole ?? 'retail' })
}

export const linksMidStaff: readonly LinksMidStaffSpec[] = staffList

// ============================================================================
// 8. Standing Shoppers / Meeting Points (Strictly on Clear Walkable Floor!)
// ============================================================================

function hoshiSpawn(y: LinksMidFloorY, u: number, v: number, localYaw: number): Spawn {
  const [x, z] = hoshiPoint(u, v)
  return { x, y, z, yaw: hoshi.yaw + localYaw }
}

export const linksMidMeetingPoints: readonly Spawn[] = [
  // 3F (5 shoppers)
  hoshiSpawn(12, 36.5, -6.2, halfPi), // Browsing GU Flagship
  hoshiSpawn(12, -23.5, -1.6, 0), // Viewing JINS eyewear
  hoshiSpawn(12, -22.5, 11.6, 0), // Checking Onaoshi lab.
  { x: 163.5, y: 12, z: -147.8, yaw: pi }, // Admiring 4K OLED TV Demo Wall
  { x: 187.8, y: 12, z: -158.0, yaw: halfPi }, // Testing headphones at East bar
  // 4F (5 shoppers)
  hoshiSpawn(15, -4.5, -1.8, 0), // Entering SUPER SPORTS XEBIO
  hoshiSpawn(15, 44.5, 0.2, halfPi), // Admiring ABC-MART sneaker gallery wall
  hoshiSpawn(15, -24.8, 3.6, -halfPi), // Ordering bubble tea at Gong cha
  { x: 118.5, y: 15, z: -147.8, yaw: pi }, // Comparing refrigerators
  { x: 99.0, y: 15, z: -172.0, yaw: pi }, // Viewing massage chairs
  // 5F (5 shoppers)
  hoshiSpawn(18, -44.8, 3.2, -halfPi), // Walking into DAISO West Mega-Store
  hoshiSpawn(18, 44.6, 0.4, halfPi), // Watching rhythm games in Mollyfantasy
  hoshiSpawn(18, 33.4, 2.8, halfPi), // Playing UFO Catcher claw machines
  { x: 87.5, y: 18, z: -146.5, yaw: pi }, // Browsing Gachagacha capsule jungle
  { x: 163.5, y: 18, z: -147.8, yaw: pi }, // Admiring N-gauge model train diorama
] as const

// ============================================================================
// 9. Pedestrian Crowd Lanes (Strictly Clear of All Solids, Wells & Lifts!)
// ============================================================================

for (const y of LINKS_MID_FLOORS) {
  // --- North LINKS Wing Lanes (hoshi frame) ---
  // North Main Mall Boulevard (v = -1.6, strictly south of Pier Row A v=-4.0 & north of Islands v=0.2)
  gh.lane(y, -44.0, -1.6, 44.5, -1.6, 12)
  // Upper North Promenade along North Shop Fronts (v = -5.8, between North Row v1=-7.4 & Pier Row A v=-4.0)
  gh.lane(y, -43.5, -5.8, 44.5, -5.8, 10)
  // South-Central LINKS Gallery (v = 11.8, between Pier Row B v=10.0 & South-Center bays v0=13.8)
  gh.lane(y, -28.0, 11.8, 4.5, 11.8, 6)
  // West-Central Cross Aisle (u = -15.0, cleanly between West/Center bays)
  gh.lane(y, -15.0, -6.2, -15.0, 12.0, 5)
  // East Flagship Walk-In Aisle (u = 44.8, cleanly between Island a1=42.8 & Feature Wall a0=46.8)
  gh.lane(y, 44.8, -6.0, 44.8, 6.2, 5)

  // --- South Yodobashi Wing Lanes (world frame) ---
  // Grand Yodobashi E-W Boulevard (z = -146.5, full building width from West to East!)
  gw.lane(y, 81.0, -146.5, 196.0, -146.5, 14)
  // West-Mid E-W Aisle (z = -158.4, cleanly between z1=-160.4 & z0=-156.2)
  gw.lane(y, 82.0, -158.4, 136.0, -158.4, 8)
  // West-North Connector Boulevard (z = -172.0, cleanly between Pier Row -169.86 & North Seam Bays -174.0)
  gw.lane(y, 88.0, -172.0, 136.0, -172.0, 8)
  // South Promenade along South Showcase Row (z = -132.6, between Pier Row -134.56 & South Wall Row -130.8)
  gw.lane(y, 88.0, -132.6, 178.0, -132.6, 10)
  // West-Central N-S Spine (x = 99.2, cleanly between Y1 a1=96.0 & Y2 a0=103.0, staying clear of piers x=99.8!)
  gw.lane(y, 98.2, -167.0, 98.2, -137.0, 6)
  // Central-West N-S Connector (x = 136.8, cleanly east of Y2 a1=134.5 & west of southEsc x0=140.4)
  gw.lane(y, 136.8, -182.0, 136.8, -137.5, 7)
  // East-Central N-S Gallery (x = 173.8, cleanly between Y4 a1=172.0 & eastEsc x0=176.0)
  gw.lane(y, 173.8, -158.0, 173.8, -136.5, 5)
  // Far-East N-S Aisle (x = 188.6, cleanly east of eastEsc x1=186.4 & west of Y5 a0=190.5)
  gw.lane(y, 188.6, -164.0, 188.6, -146.5, 4)
}

// ============================================================================
// 10. Load-Time Geometric Integrity Assertions (Self-Verifying Single Source)
//     Verifies EVERY OBB, pier, seat, staff, pin, meeting point & crowd lane:
//       - Strictly >= 0.80 m inside LINKS_UPPER_OUTLINE
//       - Strictly outside inLinksCoreClearance(x, z, y, 0.70)
//       - Zero OBB-OBB overlaps on the same floor (exact 2D SAT)
//       - All seats, staff, pins, meeting points & lanes verified!
// ============================================================================

function distToOutlineEdge(px: number, pz: number): number {
  let minD = Infinity
  for (let i = 0; i < LINKS_UPPER_OUTLINE.length; i++) {
    const [ax, az] = LINKS_UPPER_OUTLINE[i]
    const [bx, bz] = LINKS_UPPER_OUTLINE[(i + 1) % LINKS_UPPER_OUTLINE.length]
    const dx = bx - ax
    const dz = bz - az
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)))
    const d = Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
    if (d < minD) minD = d
  }
  return minD
}

function obbCorners(o: TrackedObb, pad = 0): readonly Point[] {
  const c = Math.cos(o.yaw)
  const s = Math.sin(o.yaw)
  const hw = o.hw + pad
  const hd = o.hd + pad
  // localPoint(cx, cz, yaw, u, v) = [cx + u*c + v*s, cz - u*s + v*c]
  return [
    [o.cx - hw * c - hd * s, o.cz + hw * s - hd * c],
    [o.cx + hw * c - hd * s, o.cz - hw * s - hd * c],
    [o.cx + hw * c + hd * s, o.cz - hw * s + hd * c],
    [o.cx - hw * c + hd * s, o.cz + hw * s + hd * c],
  ]
}

function obbOverlapSat(a: TrackedObb, b: TrackedObb, pad = 0.02): boolean {
  const ca = obbCorners(a, pad / 2)
  const cb = obbCorners(b, pad / 2)
  const axes: readonly Point[] = [
    [Math.cos(a.yaw), -Math.sin(a.yaw)],
    [Math.sin(a.yaw), Math.cos(a.yaw)],
    [Math.cos(b.yaw), -Math.sin(b.yaw)],
    [Math.sin(b.yaw), Math.cos(b.yaw)],
  ]
  for (const [ax, az] of axes) {
    let minA = Infinity
    let maxA = -Infinity
    for (const [px, pz] of ca) {
      const p = px * ax + pz * az
      if (p < minA) minA = p
      if (p > maxA) maxA = p
    }
    let minB = Infinity
    let maxB = -Infinity
    for (const [px, pz] of cb) {
      const p = px * ax + pz * az
      if (p < minB) minB = p
      if (p > maxB) maxB = p
    }
    if (maxA <= minB || maxB <= minA) return false
  }
  return true
}

function pointInObb(o: TrackedObb, px: number, pz: number, pad = 0): boolean {
  const dx = px - o.cx
  const dz = pz - o.cz
  const c = Math.cos(o.yaw)
  const s = Math.sin(o.yaw)
  const u = dx * c - dz * s
  const v = dx * s + dz * c
  return Math.abs(u) <= o.hw + pad && Math.abs(v) <= o.hd + pad
}

const allRelevantRamps: readonly Ramp[] = [...linksMidRamps, ...links5fOutgoingRamps]

// 10A. Verify every solid OBB against outline (>= 0.80 m), core clearance (pad = 0.70), ramps & pairwise SAT
for (const [i, box] of trackedObbs.entries()) {
  const c = Math.cos(box.yaw)
  const s = Math.sin(box.yaw)
  // Dense perimeter + interior sample grid so thin core boxes can never sneak between corners
  const stepsU = Math.max(2, Math.ceil((box.hw * 2) / 2.5))
  const stepsV = Math.max(2, Math.ceil((box.hd * 2) / 2.5))
  for (let iu = 0; iu <= stepsU; iu++) {
    const u = -box.hw + (iu / stepsU) * (box.hw * 2)
    for (let iv = 0; iv <= stepsV; iv++) {
      const v = -box.hd + (iv / stepsV) * (box.hd * 2)
      const sx = box.cx + u * c + v * s
      const sz = box.cz - u * s + v * c
      if (!inLinksUpperOutline(sx, sz) || distToOutlineEdge(sx, sz) < 0.8) {
        throw Error(
          `linksMidLayout: box "${box.id}" (y=${box.y}) point (${sx.toFixed(2)}, ${sz.toFixed(2)}) violates >=0.8m outline margin (dist=${distToOutlineEdge(sx, sz).toFixed(2)})`,
        )
      }
      if (inLinksCoreClearance(sx, sz, box.y, 0.7)) {
        throw Error(
          `linksMidLayout: box "${box.id}" (y=${box.y}) point (${sx.toFixed(2)}, ${sz.toFixed(2)}) intrudes on inLinksCoreClearance(pad=0.7)`,
        )
      }
      for (const r of allRelevantRamps) {
        if (r.from.y !== box.y && r.to.y !== box.y) continue
        if (onRamp(r, sx, sz, 0.5)) {
          throw Error(`linksMidLayout: box "${box.id}" (y=${box.y}) intrudes on escalator ramp`)
        }
      }
    }
  }
  for (let j = i + 1; j < trackedObbs.length; j++) {
    const other = trackedObbs[j]
    if (other.y !== box.y) continue
    if (obbOverlapSat(box, other, 0.02)) {
      throw Error(`linksMidLayout: boxes "${box.id}" and "${other.id}" overlap on y=${box.y}`)
    }
  }
}

function assertWalkable(labelName: string, x: number, y: LinksMidFloorY, z: number, clear: number) {
  if (!inLinksUpperOutline(x, z) || distToOutlineEdge(x, z) < 0.8) {
    throw Error(`linksMidLayout: ${labelName} (${x.toFixed(2)}, ${z.toFixed(2)}) y=${y} violates outline margin`)
  }
  for (const box of trackedObbs) {
    if (box.y !== y) continue
    if (pointInObb(box, x, z, clear)) {
      throw Error(
        `linksMidLayout: ${labelName} (${x.toFixed(2)}, ${z.toFixed(2)}) y=${y} collides with "${box.id}" (clear=${clear})`,
      )
    }
  }
  for (const r of allRelevantRamps) {
    if (r.from.y !== y && r.to.y !== y) continue
    if (onRamp(r, x, z, clear + 0.35)) {
      throw Error(`linksMidLayout: ${labelName} (${x.toFixed(2)}, ${z.toFixed(2)}) y=${y} intrudes on escalator well`)
    }
  }
}

// 10B. Verify all 20 Seats
const seenSeatIds = new Set<string>()
for (const [i, s] of linksMidSeats.entries()) {
  if (seenSeatIds.has(s.id)) throw Error(`linksMidLayout: duplicate seat id "${s.id}"`)
  seenSeatIds.add(s.id)
  const fy = s.y as LinksMidFloorY
  const insideSolid = trackedObbs.some((b) => b.y === fy && pointInObb(b, s.x, s.z, -0.14))
  if (!insideSolid) {
    throw Error(`linksMidLayout: seat "${s.id}" cushion must sit >=0.14 m inside its solid table/bench collider`)
  }
  assertWalkable(`seat.stand(${s.id})`, s.stand.x, fy, s.stand.z, 0.42)
  if (inLinksCoreClearance(s.stand.x, s.stand.z, fy, 0.7)) {
    throw Error(`linksMidLayout: seat.stand(${s.id}) intrudes on core clearance`)
  }
  const dStand = Math.hypot(s.stand.x - s.x, s.stand.z - s.z)
  if (dStand > 1.25) {
    throw Error(`linksMidLayout: seat "${s.id}" stand distance ${dStand.toFixed(2)} m > 1.25 m`)
  }
  for (let j = i + 1; j < linksMidSeats.length; j++) {
    const o = linksMidSeats[j]
    if (o.y !== s.y) continue
    const sep = Math.hypot(o.stand.x - s.stand.x, o.stand.z - s.stand.z)
    if (sep < 0.85) {
      throw Error(`linksMidLayout: seat stands "${s.id}" and "${o.id}" too close (${sep.toFixed(2)} m < 0.85 m)`)
    }
  }
}

// 10C. Verify all Staff strictly inside solid colliders (>= 0.30 m inset)
for (const [i, st] of linksMidStaff.entries()) {
  const fy = st.y as LinksMidFloorY
  const inside = trackedObbs.some((b) => b.y === fy && pointInObb(b, st.x, st.z, -0.3))
  if (!inside) {
    throw Error(`linksMidLayout: staff #${i} (${st.x.toFixed(2)}, ${st.z.toFixed(2)}) y=${st.y} not >=0.30 m inside a solid collider`)
  }
}

// 10D. Verify all MeetingPoints, Pins & Floor Anchor Rule
for (const [i, mp] of linksMidMeetingPoints.entries()) {
  assertWalkable(`meetingPoint #${i}`, mp.x, mp.y as LinksMidFloorY, mp.z, 0.42)
  if (inLinksCoreClearance(mp.x, mp.z, mp.y, 0.7)) {
    throw Error(`linksMidLayout: meetingPoint #${i} intrudes on core clearance`)
  }
}
const cjkRe = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/
for (const pin of linksMidPlan.pins) {
  assertWalkable(`pin "${pin.id}"`, pin.x, pin.y as LinksMidFloorY, pin.z, 0.55)
  if (inLinksCoreClearance(pin.x, pin.z, pin.y, 0.7)) {
    throw Error(`linksMidLayout: pin "${pin.id}" intrudes on core clearance`)
  }
  if (cjkRe.test(pin.name.en) || cjkRe.test(pin.info.en)) {
    throw Error(`linksMidLayout: pin "${pin.id}" English text contains CJK characters`)
  }
}
for (const anchorId of ['links3fMain', 'links4fMain', 'links5fMain'] as const) {
  const anchor = linksMidPlan.pins.find((p) => p.id === anchorId)
  if (!anchor || anchor.arrival) {
    throw Error(`linksMidLayout: HUD floor anchor "${anchorId}" must exist without a narrow arrival box`)
  }
}

// 10E. Verify every crowd lane segment stays >= 0.50 m clear of every box, >= 0.80 m from outline & outside core clearance
for (const [idx, [ly, x0, z0, x1, z1]] of linksMidPlan.lanes.entries()) {
  const fy = ly as LinksMidFloorY
  const steps = Math.max(8, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.75))
  for (let k = 0; k <= steps; k++) {
    const t = k / steps
    const lx = x0 + (x1 - x0) * t
    const lz = z0 + (z1 - z0) * t
    assertWalkable(`lane #${idx} t=${t.toFixed(2)}`, lx, fy, lz, 0.5)
    if (inLinksCoreClearance(lx, lz, fy, 0.7)) {
      throw Error(`linksMidLayout: lane #${idx} t=${t.toFixed(2)} intrudes on inLinksCoreClearance(pad=0.7)`)
    }
  }
}

void localPoint

// Canonical export aliases
export const linksMidAreas: readonly Area[] = linksMidPlan.areas
export const linksMidObstacles: readonly Rect[] = linksMidPlan.fixtures
export const linksMidLanes: readonly Lane[] = linksMidPlan.lanes
export const linksMidPlaces: readonly Place[] = linksMidPlan.pins
