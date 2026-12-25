import type { Area, Lane, Place, Point, Ramp, Rect, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

// ============================================================================
// Phase 5 — LUCUA SOUTH 10F–11F ("LUCUA キャラクターズワールド")
// Full Character-World Retail Interiors, Official "coming soon" Hoardings,
// 8F->10F "9F 改装中" Hoarding Pass-Through Shafts & 10F->11F Escalators.
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// runnable under Node --experimental-strip-types).
//
// Verified 2026-12-15 reality (official LUCUA SOUTH 10F [2026/11/20] &
// 11F [2026/12/04] maps + 12 visually audited archived 2026-11/12 photos):
//   - 10F (y = 33, clear 5.48 m): NW walk-in THE★JOJO WORLD OSAKA + IGGY CAFE,
//     Central-West walk-in namco crane-game hall, Far-NE walk-in GUNDAM HEAD LAB,
//     East Bandai Cluster (GUNDAM CARD GAME Official Shop w/ play tables,
//     BANDAI CANDY, ぬいこれ SHOP, 一番くじ公式ショップ), East Restrooms,
//     South Wing official "coming soon" hoarding & SE Curved Glass Rest Overlook.
//   - 11F (y = 39, clear 5.48 m): Center walk-in ちいかわパークストア,
//     N-Center EVANGELION STORE OSAKA, S-Center walk-in サンリオ ハローステージ,
//     SW walk-in TAMASHII NATIONS STORE OSAKA (12/2 NEW) beside #31-33,
//     Far-West walk-in ナガノマーケット UMEDA, NW SUKI PLACE, West Esc キャラコレ
//     + B-SIDE LABEL + twin ガチャワールド, Center-S にしむらゆうじ購買部,
//     SW STRICT-G, NE & SE official "coming soon" hoardings preserving wide
//     corridor linking East Esc <-> East Lift #7-10 <-> SE Curved Glass Overlook.
//   - All walkable slabs use style: 'gallery' and stay strictly inside the
//     proven Phase 4 envelope (0 exterior protrusion).
// ============================================================================

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type Lucua1011FloorY = 33 | 39
export type LucuaFaceDir = 'north' | 'south' | 'east' | 'west'

export type Lucua1011EscalatorSpec = {
  readonly id:
    | 'east8to10'
    | 'south8to10'
    | 'west8to10'
    | 'east10to11'
    | 'south10to11'
    | 'west10to11'
  readonly stack: 'east' | 'south' | 'west'
  readonly fromY: 26 | 33
  readonly toY: 33 | 39
  readonly fromFloor: '8F' | '10F'
  readonly toFloor: '10F' | '11F'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly rise: 6 | 7
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export type Lucua1011ShopTheme =
  | 'bandaiCandy'
  | 'nuikorePastel'
  | 'ichibanKuji'
  | 'bandaiGallery'
  | 'restroomPortal'
  | 'sukiPlace'
  | 'evaNerv'
  | 'characolle'
  | 'bsideSticker'
  | 'gachaWorld'
  | 'nishimuraCoop'
  | 'strictG'

export type Lucua1011ShopSpec = {
  readonly id: string
  readonly y: Lucua1011FloorY
  readonly name: string
  readonly jp: string
  readonly sub: string
  readonly theme: Lucua1011ShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: LucuaFaceDir
  readonly secondaryFront?: LucuaFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
}

export type Lucua1011HoardingSpec = {
  readonly id: string
  readonly y: Lucua1011FloorY
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly faces: readonly LucuaFaceDir[]
  readonly floorLabel: '10F' | '11F'
  readonly teaserFace?: LucuaFaceDir
}

export type Lucua1011FixtureKind =
  | 'expressCore'
  | 'perimeterWall'
  | 'column'
  | 'guideMonolith'
  | 'panoramicBench'
  // 10F Hero props
  | 'jojoNorthWall'
  | 'jojoCrimsonAlcove'
  | 'jojoHeroMonolith'
  | 'jojoMerchWall'
  | 'iggyKitchenWall'
  | 'iggyCounter'
  | 'iggyCafeTable'
  | 'namcoPortalPier'
  | 'namcoCraneIsland'
  | 'namcoWestBank'
  | 'gundamHeadPedestal'
  | 'gundamBlueprintWall'
  | 'gundamStoryStand'
  | 'gundamCardWall'
  | 'gundamCardDisplay'
  | 'gundamCardTable'
  // 11F Hero props
  | 'chiikawaBackWall'
  | 'chiikawaNorthShelf'
  | 'chiikawaArchPier'
  | 'chiikawaPodiums'
  | 'sanrioStagePlinth'
  | 'sanrioBackWall'
  | 'tamashiiCoreWall'
  | 'tamashiiStatueMecha'
  | 'tamashiiStatueHero'
  | 'tamashiiVitrineSouth'
  | 'tamashiiAlcoveWall'
  | 'naganoPodium'
  | 'naganoDrawerIsland'
  | 'naganoBackWall'

export type Lucua1011FixtureSpec = {
  readonly id: string
  readonly y: Lucua1011FloorY
  readonly kind: Lucua1011FixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front?: LucuaFaceDir
  readonly solid?: boolean
}

export type Lucua1011CameraCeiling = {
  readonly id: string
  readonly y: Lucua1011FloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type Lucua1011StaffSpec = Spawn & { readonly role: 'retail' | 'food' }

// ----------------------------------------------------------------------------
// 1. Floor Elevations, Strict Ceiling Heights & Walkable Envelopes
// ----------------------------------------------------------------------------

export const LUCUA_10F_Y: Lucua1011FloorY = 33
export const LUCUA_11F_Y: Lucua1011FloorY = 39

export const LUCUA_1011_FLOORS: readonly Lucua1011FloorY[] = [
  LUCUA_10F_Y,
  LUCUA_11F_Y,
] as const

// Ceiling underside & top strictly <= y_above - 0.42 m (auto-soffit sits at y_above - 0.16)
export const LUCUA_1011_CEILINGS: Readonly<
  Record<
    Lucua1011FloorY,
    {
      readonly underside: number
      readonly top: number
      readonly clear: number
      readonly cameraClear: number
      readonly cameraTop: number
    }
  >
> = {
  33: { underside: 38.48, top: 38.58, clear: 5.48, cameraClear: 5.25, cameraTop: 38.8 },
  39: { underside: 44.48, top: 44.58, clear: 5.48, cameraClear: 5.25, cameraTop: 44.8 },
} as const

// Exact walkable envelopes shared across 10F & 11F (identical proven Phase 4 footprint!)
export const LUCUA_1011_MAIN_RECT: Bounds2D = {
  x0: -62.2,
  x1: 57.5,
  z0: 63.4,
  z1: 103.4,
}

export const LUCUA_1011_SOUTH_BAY: Bounds2D = {
  x0: -49.5,
  x1: 16.0,
  z0: 103.4,
  z1: 111.4,
}

export const LUCUA_1011_SW_ALCOVE: Bounds2D = {
  x0: -62.2,
  x1: -49.5,
  z0: 103.4,
  z1: 119.2,
}

export const LUCUA_1011_SE_STEPPED_WING: Bounds2D = {
  x0: 16.0,
  x1: 38.03,
  z0: 103.4,
  z1: 119.26,
}

// Exact 12-vertex SE Curved Glass Polygon (>= 0.55 m inset inside corner() glass!)
export const LUCUA_1011_SE_CURVED_POLY: readonly Point[] = [
  [38.03, 97.5],
  [57.5, 97.5],
  [58.35, 98.2],
  [58.42, 105.43],
  [58.3, 109.13],
  [57.39, 112.46],
  [55.62, 115.09],
  [53.59, 116.88],
  [50.94, 118.36],
  [48.0, 119.14],
  [44.62, 119.24],
  [38.03, 119.26],
] as const

// Disjoint 13-vertex SE Curved Glass ceiling cap polygon (strictly outside MAIN_RECT & SE_STEPPED_WING!)
export const LUCUA_1011_SE_CURVED_CEIL_POLY: readonly Point[] = [
  [38.03, 103.4],
  [57.5, 103.4],
  [57.5, 97.5],
  [58.35, 98.2],
  [58.42, 105.43],
  [58.3, 109.13],
  [57.39, 112.46],
  [55.62, 115.09],
  [53.59, 116.88],
  [50.94, 118.36],
  [48.0, 119.14],
  [44.62, 119.24],
  [38.03, 119.26],
] as const

// Protected lift shafts & aprons (100% clear of all shops, fixtures & hoardings!)
export const LUCUA_1011_LIFT_ZONES = {
  eastShaft: { x0: 46.0, x1: 48.4, z0: 93.8, z1: 96.2 } as Bounds2D,
  eastApron: { x0: 43.1, x1: 46.0, z0: 93.4, z1: 96.6 } as Bounds2D,
  southExtShaft: { x0: -19.55, x1: -17.35, z0: 104.07, z1: 106.43 } as Bounds2D,
  southExtApron: { x0: -20.0, x1: -16.9, z0: 101.2, z1: 104.07 } as Bounds2D,
  expressShaft: { x0: 8.55, x1: 11.45, z0: 80.55, z1: 83.45 } as Bounds2D,
} as const

// Exact stacked 11F->12F escalator ceiling holes (owned by lucuaSouth1213Layout; cut cleanly out of 11F ceiling!)
export const LUCUA_11F_TO_12F_CEIL_HOLES: readonly Bounds2D[] = [
  { x0: 18.24, x1: 29.38, z0: 76.84, z1: 80.72 }, // East 11F->12F
  { x0: -14.76, x1: -4.01, z0: 98.94, z1: 102.9 }, // South 11F->12F
  { x0: -35.82, x1: -25.08, z0: 82.53, z1: 85.47 }, // West 11F->12F
] as const

// ----------------------------------------------------------------------------
// 2. All 6 Paired Escalator Flights (8F->10F & 10F->11F — Exact #334 Coords!)
//    Note: JP lines use pure Japanese (no duplicated English); zero forbidden
//    bare numbers (36-46 / 56-58).
// ----------------------------------------------------------------------------

export const lucuaSouth1011Escalators: readonly Lucua1011EscalatorSpec[] = [
  // East Stack (z = 78.78, w = 1.821)
  {
    id: 'east8to10',
    stack: 'east',
    fromY: 26,
    toY: 33,
    fromFloor: '8F',
    toFloor: '10F',
    from: [29.26, 78.78],
    to: [18.36, 78.78],
    w: 1.821,
    rise: 7,
    upJp: 'ルクア サウス・ジョジョ・ナムコ・ガンダム',
    upEn: 'LUCUA SOUTH · JOJO · namco · Gundam',
    downJp: '大丸梅田店 紳士服・ゴルフ・蘭館・展望廊',
    downEn: "Daimaru Men's · Golf · Rankan · Overlook",
  },
  {
    id: 'east10to11',
    stack: 'east',
    fromY: 33,
    toY: 39,
    fromFloor: '10F',
    toFloor: '11F',
    from: [29.26, 78.78],
    to: [18.36, 78.78],
    w: 1.821,
    rise: 6,
    upJp: 'ちいかわ・サンリオ・魂ネイションズ・エヴァ',
    upEn: 'Chiikawa · Sanrio · TAMASHII · EVA · Nagano',
    downJp: 'ジョジョ・ナムコ・ガンダム・一番くじ',
    downEn: 'JOJO WORLD · namco · Gundam · Ichiban Kuji',
  },

  // South Stack (z = 100.92, w = 1.864)
  {
    id: 'south8to10',
    stack: 'south',
    fromY: 26,
    toY: 33,
    fromFloor: '8F',
    toFloor: '10F',
    from: [-14.64, 100.92],
    to: [-4.13, 100.92],
    w: 1.864,
    rise: 7,
    upJp: 'ルクア サウス・ジョジョ・ナムコ・ガンダム',
    upEn: 'LUCUA SOUTH · JOJO · namco · Gundam',
    downJp: '大丸梅田店 紳士服・ゴルフ・蘭館・展望廊',
    downEn: "Daimaru Men's · Golf · Rankan · Overlook",
  },
  {
    id: 'south10to11',
    stack: 'south',
    fromY: 33,
    toY: 39,
    fromFloor: '10F',
    toFloor: '11F',
    from: [-14.64, 100.92],
    to: [-4.13, 100.92],
    w: 1.864,
    rise: 6,
    upJp: 'ちいかわ・サンリオ・魂ネイションズ・エヴァ',
    upEn: 'Chiikawa · Sanrio · TAMASHII · EVA · Nagano',
    downJp: 'ジョジョ・ナムコ・ガンダム・一番くじ',
    downEn: 'JOJO WORLD · namco · Gundam · Ichiban Kuji',
  },

  // West Stack (z = 84.00, w = 1.350)
  {
    id: 'west8to10',
    stack: 'west',
    fromY: 26,
    toY: 33,
    fromFloor: '8F',
    toFloor: '10F',
    from: [-25.2, 84.0],
    to: [-35.7, 84.0],
    w: 1.35,
    rise: 7,
    upJp: 'ジョジョワールド・イギーカフェ・ナムコ',
    upEn: 'JOJO WORLD · IGGY CAFE · namco',
    downJp: '大丸梅田店 紳士服・旅行かばん・くつ・蘭館',
    downEn: "Daimaru Men's · Luggage · Shoes · Rankan",
  },
  {
    id: 'west10to11',
    stack: 'west',
    fromY: 33,
    toY: 39,
    fromFloor: '10F',
    toFloor: '11F',
    from: [-25.2, 84.0],
    to: [-35.7, 84.0],
    w: 1.35,
    rise: 6,
    upJp: 'ナガノマーケット・ガチャ・魂ネイションズ',
    upEn: 'Nagano Market · Gacha World · TAMASHII',
    downJp: 'ジョジョワールド・イギーカフェ・ナムコ',
    downEn: 'JOJO WORLD · IGGY CAFE · namco',
  },
] as const

export function lucua1011EscalatorWellBox(e: Lucua1011EscalatorSpec, pad = 0): Bounds2D {
  return {
    x0: Math.min(e.from[0], e.to[0]) - pad,
    x1: Math.max(e.from[0], e.to[0]) + pad,
    z0: Math.min(e.from[1], e.to[1]) - e.w - pad,
    z1: Math.max(e.from[1], e.to[1]) + e.w + pad,
  }
}

export function subtractLucua1011Rects(rects: readonly Bounds2D[], holes: readonly Bounds2D[]): Bounds2D[] {
  let out = [...rects]
  for (const h of holes) {
    const next: Bounds2D[] = []
    for (const r of out) {
      if (r.x1 <= h.x0 + 0.01 || r.x0 >= h.x1 - 0.01 || r.z1 <= h.z0 + 0.01 || r.z0 >= h.z1 - 0.01) {
        next.push(r)
        continue
      }
      if (r.x0 < h.x0 - 0.01) next.push({ x0: r.x0, x1: h.x0, z0: r.z0, z1: r.z1 })
      if (r.x1 > h.x1 + 0.01) next.push({ x0: h.x1, x1: r.x1, z0: r.z0, z1: r.z1 })
      const mx0 = Math.max(r.x0, h.x0)
      const mx1 = Math.min(r.x1, h.x1)
      if (mx1 - mx0 > 0.02) {
        if (r.z0 < h.z0 - 0.01) next.push({ x0: mx0, x1: mx1, z0: r.z0, z1: h.z0 })
        if (r.z1 > h.z1 + 0.01) next.push({ x0: mx0, x1: mx1, z0: h.z1, z1: r.z1 })
      }
    }
    out = next
  }
  return out
}

// ----------------------------------------------------------------------------
// 3. Floorplan Registration: 6 Escalators + Cleanly Split 10F & 11F Slabs
// ----------------------------------------------------------------------------

export const lucuaSouth1011Plan = floorplan()
const g = lucuaSouth1011Plan.at()
const pi = Math.PI
const halfPi = pi / 2

for (const e of lucuaSouth1011Escalators) {
  g.stairs(e.fromY, e.from[0], e.from[1], e.to[0], e.to[1], e.w, 'pair', e.rise)
}

export const lucuaSouth1011Ramps: readonly Ramp[] = lucuaSouth1011Plan.ramps
export const lucuaSouth8to10Ramps: readonly Ramp[] = lucuaSouth1011Ramps.filter(
  (r) => r.from.y === 26 && r.to.y === 33,
)
export const lucuaSouth10to11Ramps: readonly Ramp[] = lucuaSouth1011Ramps.filter(
  (r) => r.from.y === 33 && r.to.y === 39,
)

// Register 10F & 11F walkable gallery slabs (cutting incoming escalator wells cleanly!)
export const lucua1011MainSlabsByY: Record<Lucua1011FloorY, readonly Bounds2D[]> = {
  33: subtractLucua1011Rects(
    [LUCUA_1011_MAIN_RECT],
    lucuaSouth1011Escalators.filter((e) => e.toY === 33).map((e) => lucua1011EscalatorWellBox(e, 0)),
  ),
  39: subtractLucua1011Rects(
    [LUCUA_1011_MAIN_RECT],
    lucuaSouth1011Escalators.filter((e) => e.toY === 39).map((e) => lucua1011EscalatorWellBox(e, 0)),
  ),
}

for (const y of LUCUA_1011_FLOORS) {
  for (const r of lucua1011MainSlabsByY[y]) {
    g.floor(y, r.x0, r.z0, r.x1, r.z1, 'gallery')
  }
  g.floor(
    y,
    LUCUA_1011_SOUTH_BAY.x0,
    LUCUA_1011_SOUTH_BAY.z0,
    LUCUA_1011_SOUTH_BAY.x1,
    LUCUA_1011_SOUTH_BAY.z1,
    'gallery',
  )
  g.floor(
    y,
    LUCUA_1011_SW_ALCOVE.x0,
    LUCUA_1011_SW_ALCOVE.z0,
    LUCUA_1011_SW_ALCOVE.x1,
    LUCUA_1011_SW_ALCOVE.z1,
    'gallery',
  )
  g.floor(
    y,
    LUCUA_1011_SE_STEPPED_WING.x0,
    LUCUA_1011_SE_STEPPED_WING.z0,
    LUCUA_1011_SE_STEPPED_WING.x1,
    LUCUA_1011_SE_STEPPED_WING.z1,
    'gallery',
  )
  g.polygon(y, [...LUCUA_1011_SE_CURVED_POLY], 'gallery')
}

// ----------------------------------------------------------------------------
// 4. 10F & 11F Retail Shop Bays (Non-Walk-In Character Boutiques & Services)
//    Hero walk-in worlds (JOJO/IGGY, namco, GUNDAM HEAD LAB, GUNDAM CARD GAME,
//    Chiikawa, Sanrio, TAMASHII NATIONS, Nagano Market) are modeled as open
//    walk-in architectural pavilions via lucua1011Fixtures below!
// ----------------------------------------------------------------------------

export const lucua1011Shops: readonly Lucua1011ShopSpec[] = [
  // ============================ 10F (y = 33) EAST BANDAI CLUSTER & SERVICES ============================
  {
    id: '10f-bandai-candy',
    y: 33,
    name: 'BANDAI CANDY OFFICIAL SHOP',
    jp: 'バンダイキャンディオフィシャルショップ',
    sub: 'SHOKUGAN · COLLECTIBLE TREATS & FIGURES',
    theme: 'bandaiCandy',
    x0: 34.2,
    x1: 41.0,
    z0: 76.4,
    z1: 81.2,
    height: 4.1,
    front: 'west',
    secondaryFront: 'east',
    fasciaBg: '#f07818',
    fasciaFg: '#ffffff',
    fasciaSub: '#fff0d8',
    accent: '#ffffff',
  },
  {
    id: '10f-nuikore',
    y: 33,
    name: 'ぬいこれ SHOP',
    jp: 'ぬいこれショップ',
    sub: 'PLUSH COLLECTION · BANDAI NAMCO',
    theme: 'nuikorePastel',
    x0: 34.2,
    x1: 41.0,
    z0: 82.8,
    z1: 87.6,
    height: 4.1,
    front: 'west',
    secondaryFront: 'east',
    fasciaBg: '#e8f6fc',
    fasciaFg: '#1f4e78',
    fasciaSub: '#5a8cb4',
    accent: '#6ec4ee',
  },
  {
    id: '10f-ichibankuji',
    y: 33,
    name: '一番くじ公式ショップ',
    jp: '一番くじ公式ショップ',
    sub: 'ICHIBAN KUJI OFFICIAL PRIZE GALLERY',
    theme: 'ichibanKuji',
    x0: 33.4,
    x1: 40.4,
    z0: 89.2,
    z1: 95.2,
    height: 4.1,
    front: 'west',
    secondaryFront: 'east',
    fasciaBg: '#d91e2a',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe8ea',
    accent: '#f6d244',
  },
  {
    id: '10f-bandai-gallery',
    y: 33,
    name: 'BANDAI NAMCO CROSS GALLERY',
    jp: 'バンダイナムコ クロスギャラリー',
    sub: 'CHARACTER EXHIBITION & CAPSULE LOUNGE',
    theme: 'bandaiGallery',
    x0: 50.4,
    x1: 56.8,
    z0: 75.8,
    z1: 84.4,
    height: 4.1,
    front: 'west',
    fasciaBg: '#1e2636',
    fasciaFg: '#ffffff',
    fasciaSub: '#9ec8e8',
    accent: '#e85a1c',
  },
  {
    id: '10f-restrooms',
    y: 33,
    name: 'RESTROOMS',
    jp: '化粧室',
    sub: 'MEN & WOMEN RESTROOMS',
    theme: 'restroomPortal',
    x0: 50.4,
    x1: 56.8,
    z0: 86.0,
    z1: 92.4,
    height: 4.1,
    front: 'west',
    fasciaBg: '#2b2d32',
    fasciaFg: '#faf6ee',
    fasciaSub: '#d4c09a',
    accent: '#e85a1c',
  },

  // ============================ 11F (y = 39) CHARACTERS WORLD BOUTIQUES ============================
  {
    id: '11f-suki-place',
    y: 39,
    name: 'SUKI PLACE',
    jp: 'スキプレイス',
    sub: 'TRENDY CHARACTER & LIFESTYLE POP-UP',
    theme: 'sukiPlace',
    x0: -45.6,
    x1: -24.4,
    z0: 63.8,
    z1: 69.8,
    height: 4.1,
    front: 'south',
    fasciaBg: '#fff3ec',
    fasciaFg: '#2c2220',
    fasciaSub: '#c95c3c',
    accent: '#f07850',
  },
  {
    id: '11f-eva-store',
    y: 39,
    name: 'EVANGELION STORE OSAKA',
    jp: 'エヴァンゲリオンストア オオサカ',
    sub: 'NERV OFFICIAL TOKYO-01 · OSAKA BRANCH',
    theme: 'evaNerv',
    x0: -17.4,
    x1: 6.2,
    z0: 63.8,
    z1: 69.2,
    height: 4.2,
    front: 'south',
    fasciaBg: '#ecece8',
    fasciaFg: '#16181c',
    fasciaSub: '#1f8a4c',
    accent: '#1f8a4c',
  },
  {
    id: '11f-characolle',
    y: 39,
    name: 'キャラコレ',
    jp: 'キャラコレ',
    sub: 'CHARA COLLE · CHARACTER SELECT',
    theme: 'characolle',
    x0: -35.6,
    x1: -25.2,
    z0: 86.6,
    z1: 89.2,
    height: 3.9,
    front: 'south',
    secondaryFront: 'west',
    fasciaBg: '#ff5c7c',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe8ee',
    accent: '#ffe048',
  },
  {
    id: '11f-bside-label',
    y: 39,
    name: 'B-SIDE LABEL',
    jp: 'ビーサイドレーベル',
    sub: 'POP ART STICKERS · OSAKA ORIGINAL',
    theme: 'bsideSticker',
    x0: -43.4,
    x1: -24.8,
    z0: 91.6,
    z1: 95.0,
    height: 3.9,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1b1c20',
    fasciaFg: '#ffda2b',
    fasciaSub: '#ffffff',
    accent: '#e62432',
  },
  {
    id: '11f-gacha-west',
    y: 39,
    name: 'ガチャワールド',
    jp: 'ガチャワールド',
    sub: 'GACHA WORLD · CAPSULE TOY ZONE',
    theme: 'gachaWorld',
    x0: -61.4,
    x1: -48.6,
    z0: 96.6,
    z1: 102.2,
    height: 3.9,
    front: 'east',
    secondaryFront: 'north',
    fasciaBg: '#1fa2e8',
    fasciaFg: '#ffffff',
    fasciaSub: '#e4f8ff',
    accent: '#ffe03b',
  },
  {
    id: '11f-gacha-south',
    y: 39,
    name: 'ガチャワールド',
    jp: 'ガチャワールド',
    sub: 'GACHA WORLD · DOUBLE-TIERED CAPSULE BANKS',
    theme: 'gachaWorld',
    x0: -43.4,
    x1: -24.8,
    z0: 97.6,
    z1: 101.6,
    height: 3.9,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1fa2e8',
    fasciaFg: '#ffffff',
    fasciaSub: '#e4f8ff',
    accent: '#ffe03b',
  },
  {
    id: '11f-nishimura-yuji',
    y: 39,
    name: 'にしむらゆうじ購買部 本店 大阪',
    jp: 'にしむらゆうじ購買部 本店 大阪',
    sub: 'STUDIO UG · CHARACTER CO-OP STORE',
    theme: 'nishimuraCoop',
    x0: -15.6,
    x1: 5.2,
    z0: 88.8,
    z1: 95.8,
    height: 3.9,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f6efe0',
    fasciaFg: '#324834',
    fasciaSub: '#7a5c3c',
    accent: '#3e7a48',
  },
  {
    id: '11f-strict-g',
    y: 39,
    name: 'STRICT-G',
    jp: 'ストリクトジー',
    sub: 'GUNDAM APPAREL · TOKYO & OSAKA',
    theme: 'strictG',
    x0: -16.0,
    x1: -8.2,
    z0: 104.8,
    z1: 110.9,
    height: 4.2,
    front: 'north',
    fasciaBg: '#1448a8',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8e0ff',
    accent: '#ffffff',
  },
  {
    id: '11f-restrooms',
    y: 39,
    name: 'RESTROOMS',
    jp: '化粧室',
    sub: 'MEN · WOMEN · ACCESSIBLE RESTROOMS',
    theme: 'restroomPortal',
    x0: 50.4,
    x1: 56.8,
    z0: 86.0,
    z1: 92.4,
    height: 4.1,
    front: 'west',
    fasciaBg: '#2b2d32',
    fasciaFg: '#faf6ee',
    fasciaSub: '#d4c09a',
    accent: '#e85a1c',
  },
] as const

for (const s of lucua1011Shops) {
  g.block(s.y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

// ----------------------------------------------------------------------------
// 5. Official LUCUA SOUTH "coming soon" Architectural Hoarding Zones
//    Strictly respects #31-33 north apron & shaft, #7-10 East Lift apron &
//    SE Curved Glass Overlook!
// ----------------------------------------------------------------------------

export const lucua1011Hoardings: readonly Lucua1011HoardingSpec[] = [
  // 10F South Wing "coming soon" (z >= 104.6, wrapping cleanly around #31-33 shaft & leaving SE Overlook open!)
  {
    id: '10f-cs-sw-alcove',
    y: 33,
    x0: -61.8,
    x1: -49.8,
    z0: 104.6,
    z1: 118.8,
    height: 5.42,
    faces: ['north'],
    floorLabel: '10F',
  },
  {
    id: '10f-cs-south-w',
    y: 33,
    x0: -49.7,
    x1: -20.6,
    z0: 104.6,
    z1: 110.9,
    height: 5.42,
    faces: ['north', 'east'],
    floorLabel: '10F',
    teaserFace: 'north',
  },
  {
    id: '10f-cs-south-lift-back',
    y: 33,
    x0: -20.4,
    x1: -16.5,
    z0: 106.8,
    z1: 110.9,
    height: 5.42,
    faces: ['north'],
    floorLabel: '10F',
  },
  {
    id: '10f-cs-south-c',
    y: 33,
    x0: -16.3,
    x1: 15.6,
    z0: 104.6,
    z1: 110.9,
    height: 5.42,
    faces: ['north', 'west'],
    floorLabel: '10F',
    teaserFace: 'north',
  },
  {
    id: '10f-cs-se-wing',
    y: 33,
    x0: 16.5,
    x1: 36.8,
    z0: 106.6,
    z1: 118.8,
    height: 5.42,
    faces: ['north', 'east'],
    floorLabel: '10F',
  },

  // 11F NE & SE Wings "coming soon" (preserving wide corridor East Esc <-> East Lift #7-10 <-> SE Overlook!)
  {
    id: '11f-cs-ne-north',
    y: 39,
    x0: 33.6,
    x1: 56.8,
    z0: 63.8,
    z1: 84.6,
    height: 5.42,
    faces: ['west', 'south'],
    floorLabel: '11F',
    teaserFace: 'west',
  },
  {
    id: '11f-cs-ne-mid',
    y: 39,
    x0: 33.6,
    x1: 41.2,
    z0: 84.64,
    z1: 91.2,
    height: 5.42,
    faces: ['west', 'south', 'east'],
    floorLabel: '11F',
  },
  {
    id: '11f-cs-se-wing',
    y: 39,
    x0: 16.6,
    x1: 36.8,
    z0: 105.4,
    z1: 118.8,
    height: 5.42,
    faces: ['north', 'east'],
    floorLabel: '11F',
    teaserFace: 'north',
  },
] as const

for (const h of lucua1011Hoardings) {
  g.block(h.y, (h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2, h.x1 - h.x0, h.z1 - h.z0, 0, h.height)
}

// ----------------------------------------------------------------------------
// 6. Interior Fixtures, Walk-In Hero Pavilions, Express Core, Columns,
//    Grounded Seating, Panoramic Benches & Inset Perimeter Walls
// ----------------------------------------------------------------------------

function makeCommonFloorFixtures(y: Lucua1011FloorY): Lucua1011FixtureSpec[] {
  const ceilH = LUCUA_1011_CEILINGS[y].clear - 0.02
  const f = y === 33 ? '10f' : '11f'
  return [
    // southLocalLift express core wrap (stops 1F/2F/14F-16F only -> clean LUCUA Characters World pillar!)
    { id: `${f}-express-core`, y, kind: 'expressCore', x0: 8.55, x1: 11.45, z0: 80.55, z1: 83.45, height: ceilH, solid: true },

    // Structural architectural columns (strictly clear of lanes, wells, lift aprons & hero pavilions)
    { id: `${f}-col-nw1`, y, kind: 'column', x0: -22.6, x1: -21.8, z0: 75.6, z1: 76.4, height: ceilH, solid: true },
    { id: `${f}-col-ne1`, y, kind: 'column', x0: 14.2, x1: 15.0, z0: 73.4, z1: 74.2, height: ceilH, solid: true },
    { id: `${f}-col-se1`, y, kind: 'column', x0: 41.6, x1: 42.4, z0: 100.4, z1: 101.2, height: ceilH, solid: true },
    { id: `${f}-col-s1`, y, kind: 'column', x0: 15.2, x1: 16.0, z0: 99.8, z1: 100.6, height: ceilH, solid: true },

    // Bilingual Floor Guide Monoliths (Central Spine & East Lift Approach)
    { id: `${f}-guide-center`, y, kind: 'guideMonolith', x0: 14.2, x1: 15.4, z0: 84.4, z1: 84.8, height: 2.16, front: 'south', solid: true },
    { id: `${f}-guide-east`, y, kind: 'guideMonolith', x0: 41.8, x1: 42.2, z0: 94.3, z1: 95.7, height: 2.16, front: 'east', solid: true },

    // SE Curved Glass Rest Overlook Benches (strictly grounded, leaving >= 2.0 m glass promenade!)
    { id: `${f}-se-bench-s`, y, kind: 'panoramicBench', x0: 45.8, x1: 50.8, z0: 115.2, z1: 116.3, height: 0.78, solid: true },
    { id: `${f}-se-bench-e`, y, kind: 'panoramicBench', x0: 54.0, x1: 55.1, z0: 104.0, z1: 109.2, height: 0.78, solid: true },

    // Outer perimeter enclosure walls inset 0.04 m inside slab edges (truncated at corners -> 0 coplanar!)
    { id: `${f}-wall-north`, y, kind: 'perimeterWall', x0: -62.16, x1: 57.46, z0: 63.44, z1: 63.62, height: ceilH, solid: true },
    { id: `${f}-wall-west`, y, kind: 'perimeterWall', x0: -62.16, x1: -61.98, z0: 63.64, z1: 119.16, height: ceilH, solid: true },
    { id: `${f}-wall-east`, y, kind: 'perimeterWall', x0: 57.28, x1: 57.46, z0: 63.64, z1: 97.46, height: ceilH, solid: true },
    { id: `${f}-wall-south-c`, y, kind: 'perimeterWall', x0: -49.46, x1: 15.96, z0: 111.18, z1: 111.36, height: ceilH, solid: true },
    { id: `${f}-wall-sw-e`, y, kind: 'perimeterWall', x0: -49.68, x1: -49.5, z0: 111.38, z1: 119.16, height: ceilH, solid: true },
    { id: `${f}-wall-se-w`, y, kind: 'perimeterWall', x0: 16.02, x1: 16.2, z0: 111.38, z1: 119.22, height: ceilH, solid: true },
    { id: `${f}-wall-se-s`, y, kind: 'perimeterWall', x0: 16.22, x1: 38.0, z0: 119.04, z1: 119.22, height: ceilH, solid: true },
  ]
}

export const lucua1011Fixtures: readonly Lucua1011FixtureSpec[] = [
  ...makeCommonFloorFixtures(33),
  ...makeCommonFloorFixtures(39),

  // ============================ 10F HERO WALK-IN SETPIECES ============================
  // 1. NW THE★JOJO WORLD OSAKA + IGGY CAFE (walk-in obsidian & canary-yellow pavilion!)
  { id: '10f-jojo-north-wall', y: 33, kind: 'jojoNorthWall', x0: -61.4, x1: -36.0, z0: 63.8, z1: 66.8, height: 4.3, front: 'south', solid: true },
  { id: '10f-jojo-crimson-alcove', y: 33, kind: 'jojoCrimsonAlcove', x0: -61.4, x1: -55.4, z0: 69.6, z1: 78.8, height: 4.3, front: 'east', solid: true },
  { id: '10f-jojo-hero-monolith', y: 33, kind: 'jojoHeroMonolith', x0: -34.2, x1: -26.2, z0: 71.8, z1: 73.2, height: 3.6, front: 'south', solid: true },
  { id: '10f-jojo-merch-w', y: 33, kind: 'jojoMerchWall', x0: -51.4, x1: -40.6, z0: 73.6, z1: 75.4, height: 2.6, front: 'south', solid: true },

  // Adjoining IGGY CAFE (canary-yellow #F5C829 counter, checkered tile wall, crimson cove & grounded seating!)
  { id: '10f-iggy-kitchen', y: 33, kind: 'iggyKitchenWall', x0: -22.6, x1: -9.8, z0: 63.8, z1: 66.8, height: 4.3, front: 'south', solid: true },
  { id: '10f-iggy-counter', y: 33, kind: 'iggyCounter', x0: -21.4, x1: -14.8, z0: 67.4, z1: 69.2, height: 1.48, front: 'south', solid: true },
  { id: '10f-iggy-table-1', y: 33, kind: 'iggyCafeTable', x0: -13.4, x1: -11.4, z0: 69.8, z1: 71.4, height: 0.86, solid: true },
  { id: '10f-iggy-table-2', y: 33, kind: 'iggyCafeTable', x0: -19.2, x1: -17.2, z0: 71.8, z1: 73.4, height: 0.86, solid: true },

  // 2. Central-West Mega namco (chunky red squared portals + 4 walk-through illuminated crane-game islands!)
  { id: '10f-namco-pier-en', y: 33, kind: 'namcoPortalPier', x0: 4.1, x1: 4.9, z0: 87.2, z1: 88.0, height: 4.1, solid: true },
  { id: '10f-namco-pier-es', y: 33, kind: 'namcoPortalPier', x0: 4.1, x1: 4.9, z0: 95.2, z1: 96.0, height: 4.1, solid: true },
  { id: '10f-namco-pier-nw', y: 33, kind: 'namcoPortalPier', x0: -22.4, x1: -21.6, z0: 86.8, z1: 87.6, height: 4.1, solid: true },
  { id: '10f-namco-pier-ne', y: 33, kind: 'namcoPortalPier', x0: -13.4, x1: -12.6, z0: 86.8, z1: 87.6, height: 4.1, solid: true },
  { id: '10f-namco-crane-1', y: 33, kind: 'namcoCraneIsland', x0: -54.8, x1: -45.6, z0: 90.2, z1: 93.4, height: 2.38, solid: true },
  { id: '10f-namco-crane-2', y: 33, kind: 'namcoCraneIsland', x0: -41.4, x1: -32.2, z0: 90.2, z1: 93.4, height: 2.38, solid: true },
  { id: '10f-namco-crane-3', y: 33, kind: 'namcoCraneIsland', x0: -27.8, x1: -18.6, z0: 90.2, z1: 93.4, height: 2.38, solid: true },
  { id: '10f-namco-crane-4', y: 33, kind: 'namcoCraneIsland', x0: -13.6, x1: -4.4, z0: 90.2, z1: 93.4, height: 2.38, solid: true },
  { id: '10f-namco-crane-east', y: 33, kind: 'namcoCraneIsland', x0: -2.4, x1: 1.4, z0: 90.2, z1: 93.4, height: 2.38, solid: true },
  { id: '10f-namco-west-bank', y: 33, kind: 'namcoWestBank', x0: -61.4, x1: -58.4, z0: 87.4, z1: 97.4, height: 2.48, front: 'east', solid: true },

  // 3. Far-NE GUNDAM HEAD LAB (2.2 m mecha-head bust on beveled octagonal pedestal + steel-navy blueprint wall!)
  { id: '10f-gundam-blueprint', y: 33, kind: 'gundamBlueprintWall', x0: 39.8, x1: 51.8, z0: 63.9, z1: 65.2, height: 3.3, front: 'south', solid: true },
  { id: '10f-gundam-head', y: 33, kind: 'gundamHeadPedestal', x0: 43.2, x1: 48.4, z0: 66.8, z1: 70.6, height: 2.95, front: 'south', solid: true },
  { id: '10f-gundam-story', y: 33, kind: 'gundamStoryStand', x0: 52.8, x1: 54.4, z0: 67.8, z1: 68.8, height: 2.55, front: 'south', solid: true },

  // 4. North of East Esc: ガンダムカードゲーム公式ショップ (ice-cyan header, card display & grounded play tables!)
  { id: '10f-gundam-card-wall', y: 33, kind: 'gundamCardWall', x0: 18.2, x1: 32.6, z0: 63.8, z1: 66.8, height: 4.1, front: 'south', solid: true },
  { id: '10f-gundam-card-disp', y: 33, kind: 'gundamCardDisplay', x0: 20.6, x1: 23.0, z0: 68.6, z1: 69.6, height: 2.25, front: 'south', solid: true },
  { id: '10f-gundam-card-t1', y: 33, kind: 'gundamCardTable', x0: 25.4, x1: 28.0, z0: 68.6, z1: 70.2, height: 0.86, solid: true },
  { id: '10f-gundam-card-t2', y: 33, kind: 'gundamCardTable', x0: 29.6, x1: 32.2, z0: 68.6, z1: 70.2, height: 0.86, solid: true },

  // ============================ 11F HERO WALK-IN SETPIECES ============================
  // 1. Center Hero: ちいかわパークストア (glowing warm-white bear-ear arch, brick wainscot & pastel mascot podiums!)
  { id: '11f-chiikawa-back', y: 39, kind: 'chiikawaBackWall', x0: -15.6, x1: -14.2, z0: 73.2, z1: 83.6, height: 4.2, front: 'east', solid: true },
  { id: '11f-chiikawa-shelf-n', y: 39, kind: 'chiikawaNorthShelf', x0: -13.4, x1: 2.6, z0: 72.8, z1: 74.0, height: 2.8, front: 'south', solid: true },
  { id: '11f-chiikawa-pier-en', y: 39, kind: 'chiikawaArchPier', x0: 4.2, x1: 5.0, z0: 75.8, z1: 76.5, height: 3.4, solid: true },
  { id: '11f-chiikawa-pier-es', y: 39, kind: 'chiikawaArchPier', x0: 4.2, x1: 5.0, z0: 81.1, z1: 81.8, height: 3.4, solid: true },
  { id: '11f-chiikawa-pier-sw', y: 39, kind: 'chiikawaArchPier', x0: -9.4, x1: -8.7, z0: 83.8, z1: 84.6, height: 3.4, solid: true },
  { id: '11f-chiikawa-pier-se', y: 39, kind: 'chiikawaArchPier', x0: -3.3, x1: -2.6, z0: 83.8, z1: 84.6, height: 3.4, solid: true },
  { id: '11f-chiikawa-podiums', y: 39, kind: 'chiikawaPodiums', x0: 0.2, x1: 1.8, z0: 76.2, z1: 81.4, height: 2.25, front: 'east', solid: true },

  // 2. S-Center Hero: サンリオ ハローステージ (matte-black LED stage plinth + pastel ceiling mural + white bays!)
  { id: '11f-sanrio-stage', y: 39, kind: 'sanrioStagePlinth', x0: -4.4, x1: 1.2, z0: 104.9, z1: 106.4, height: 2.4, front: 'north', solid: true },
  { id: '11f-sanrio-back', y: 39, kind: 'sanrioBackWall', x0: -6.8, x1: 14.4, z0: 108.0, z1: 110.9, height: 4.2, front: 'north', solid: true },

  // 3. SW Corner Hero (beside #31-33!): TAMASHII NATIONS STORE OSAKA (cantilevered dark drum + collector vitrines!)
  { id: '11f-tamashii-core', y: 39, kind: 'tamashiiCoreWall', x0: -31.2, x1: -25.4, z0: 106.6, z1: 108.8, height: 3.8, front: 'north', solid: true },
  { id: '11f-tamashii-mecha', y: 39, kind: 'tamashiiStatueMecha', x0: -24.4, x1: -22.6, z0: 105.4, z1: 107.0, height: 2.45, front: 'north', solid: true },
  { id: '11f-tamashii-hero', y: 39, kind: 'tamashiiStatueHero', x0: -34.4, x1: -32.4, z0: 106.6, z1: 108.2, height: 2.15, front: 'north', solid: true },
  { id: '11f-tamashii-vitrines', y: 39, kind: 'tamashiiVitrineSouth', x0: -49.2, x1: -37.2, z0: 108.8, z1: 110.8, height: 3.2, front: 'north', solid: true },
  { id: '11f-tamashii-alcove-w', y: 39, kind: 'tamashiiAlcoveWall', x0: -61.4, x1: -58.8, z0: 105.8, z1: 118.4, height: 3.6, front: 'east', solid: true },
  { id: '11f-tamashii-alcove-s', y: 39, kind: 'tamashiiAlcoveWall', x0: -58.4, x1: -50.4, z0: 116.4, z1: 118.6, height: 3.6, front: 'north', solid: true },

  // 4. Far-West Hero: ナガノマーケット UMEDA (all-white gallery, sky-blue bear-ear drawer islands & bear podium!)
  { id: '11f-nagano-wall-w', y: 39, kind: 'naganoBackWall', x0: -61.5, x1: -59.5, z0: 73.6, z1: 93.4, height: 4.1, front: 'east', solid: true },
  { id: '11f-nagano-podium', y: 39, kind: 'naganoPodium', x0: -54.8, x1: -51.8, z0: 82.0, z1: 85.0, height: 2.55, front: 'east', solid: true },
  { id: '11f-nagano-drawer-n', y: 39, kind: 'naganoDrawerIsland', x0: -56.4, x1: -50.8, z0: 76.2, z1: 78.2, height: 2.2, front: 'east', solid: true },
  { id: '11f-nagano-drawer-s', y: 39, kind: 'naganoDrawerIsland', x0: -56.4, x1: -50.8, z0: 88.6, z1: 90.6, height: 2.2, front: 'east', solid: true },
] as const

for (const f of lucua1011Fixtures) {
  if (f.solid === false) continue
  g.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// ----------------------------------------------------------------------------
// 7. Camera Ceilings (10F passes 10F->11F ramps; Stage 2 wires 11F->12F ramps!)
// ----------------------------------------------------------------------------

function rectOutline(b: Bounds2D): Point[] {
  return [
    [b.x0, b.z0],
    [b.x1, b.z0],
    [b.x1, b.z1],
    [b.x0, b.z1],
  ]
}

export const lucuaSouth1011CameraCeilings: readonly Lucua1011CameraCeiling[] = [
  // 10F (y = 33, clear = 5.25, top = 38.80, passing 10F->11F ramps!)
  {
    id: 'lucuaSouth10fMainCeiling',
    y: 33,
    clear: LUCUA_1011_CEILINGS[33].cameraClear,
    top: LUCUA_1011_CEILINGS[33].cameraTop,
    outline: rectOutline(LUCUA_1011_MAIN_RECT),
    ramps: lucuaSouth10to11Ramps,
  },
  {
    id: 'lucuaSouth10fSouthBayCeiling',
    y: 33,
    clear: LUCUA_1011_CEILINGS[33].cameraClear,
    top: LUCUA_1011_CEILINGS[33].cameraTop,
    outline: rectOutline(LUCUA_1011_SOUTH_BAY),
    ramps: [],
  },
  {
    id: 'lucuaSouth10fSwAlcoveCeiling',
    y: 33,
    clear: LUCUA_1011_CEILINGS[33].cameraClear,
    top: LUCUA_1011_CEILINGS[33].cameraTop,
    outline: rectOutline(LUCUA_1011_SW_ALCOVE),
    ramps: [],
  },
  {
    id: 'lucuaSouth10fSeWingCeiling',
    y: 33,
    clear: LUCUA_1011_CEILINGS[33].cameraClear,
    top: LUCUA_1011_CEILINGS[33].cameraTop,
    outline: rectOutline(LUCUA_1011_SE_STEPPED_WING),
    ramps: [],
  },
  {
    id: 'lucuaSouth10fSeCurvedCeiling',
    y: 33,
    clear: LUCUA_1011_CEILINGS[33].cameraClear,
    top: LUCUA_1011_CEILINGS[33].cameraTop,
    outline: [...LUCUA_1011_SE_CURVED_POLY],
    ramps: [],
  },

  // 11F (y = 39, clear = 5.25, top = 44.80; Stage 2 attaches lucuaSouth11to12Ramps in cameraCeilings.ts!)
  {
    id: 'lucuaSouth11fMainCeiling',
    y: 39,
    clear: LUCUA_1011_CEILINGS[39].cameraClear,
    top: LUCUA_1011_CEILINGS[39].cameraTop,
    outline: rectOutline(LUCUA_1011_MAIN_RECT),
    ramps: [],
  },
  {
    id: 'lucuaSouth11fSouthBayCeiling',
    y: 39,
    clear: LUCUA_1011_CEILINGS[39].cameraClear,
    top: LUCUA_1011_CEILINGS[39].cameraTop,
    outline: rectOutline(LUCUA_1011_SOUTH_BAY),
    ramps: [],
  },
  {
    id: 'lucuaSouth11fSwAlcoveCeiling',
    y: 39,
    clear: LUCUA_1011_CEILINGS[39].cameraClear,
    top: LUCUA_1011_CEILINGS[39].cameraTop,
    outline: rectOutline(LUCUA_1011_SW_ALCOVE),
    ramps: [],
  },
  {
    id: 'lucuaSouth11fSeWingCeiling',
    y: 39,
    clear: LUCUA_1011_CEILINGS[39].cameraClear,
    top: LUCUA_1011_CEILINGS[39].cameraTop,
    outline: rectOutline(LUCUA_1011_SE_STEPPED_WING),
    ramps: [],
  },
  {
    id: 'lucuaSouth11fSeCurvedCeiling',
    y: 39,
    clear: LUCUA_1011_CEILINGS[39].cameraClear,
    top: LUCUA_1011_CEILINGS[39].cameraTop,
    outline: [...LUCUA_1011_SE_CURVED_POLY],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 8. Two Concise Searchable Landmark Pins (Protecting Global Stops Budget;
//    ZERO CJK in English copy!)
// ----------------------------------------------------------------------------

g.pin(
  LUCUA_10F_Y,
  0.0,
  82.0,
  'lucuaSouth10f',
  'mall',
  'LUCUA SOUTH 10F JOJO WORLD・namco・高达',
  'LUCUA SOUTH 10F JOJO WORLD · namco · Gundam',
  '10F ルクア サウス JOJO WORLD・namco・ガンダム',
  'ルクア サウス十层角色主题世界，汇聚西北区暗黑哥特风 THE★JOJO WORLD OSAKA 与明黄 IGGY CAFE、中西部大型 namco 娃娃机游艺厅、东北角 GUNDAM HEAD LAB 机甲头部展座及万代官方店铺集群。',
  'LUCUA SOUTH 10F Characters World floor featuring THE JOJO WORLD OSAKA and IGGY CAFE in the northwest, a sprawling namco crane-game hall, the GUNDAM HEAD LAB bust in the northeast, and the East Bandai retail cluster.',
)

g.pin(
  LUCUA_11F_Y,
  7.4,
  86.6,
  'lucuaSouth11f',
  'mall',
  'LUCUA SOUTH 11F 吉伊卡哇・三丽鸥・TAMASHII',
  'LUCUA SOUTH 11F Chiikawa · Sanrio · TAMASHII',
  '11F ルクア サウス ちいかわ・サンリオ・TAMASHII',
  '深炭灰天顶搭配明快浅灰步道的ルクア サウス十一层角色世界，坐落中央熊耳拱门ちいかわパークストア、南侧舞台风サンリオ ハローステージ、西南角 TAMASHII NATIONS、EVANGELION STORE、ナガノマーケット及扭蛋世界。',
  'Dark-ceiling LUCUA SOUTH 11F Characters World anchoring Chiikawa Park Store, Sanrio Hello Stage, TAMASHII NATIONS STORE OSAKA, EVANGELION STORE OSAKA, Nagano Market Umeda, STRICT-G and Gacha World.',
)

// ----------------------------------------------------------------------------
// 9. Pedestrian Circulation Lanes (100% Clear of Shops, Hoardings, Wells & Lifts!)
// ----------------------------------------------------------------------------

// 10F Lanes
g.lane(33, -46.0, 78.6, 14.0, 78.6, 10) // North-Central E-W Boulevard (JOJO/IGGY -> Central -> East Esc)
g.lane(33, -52.0, 88.9, 12.6, 88.9, 9) // namco North arcade promenade through East red portal
g.lane(33, -52.0, 97.2, 43.8, 97.2, 12) // South-Central Grand Promenade (namco -> South Esc -> Ichiban Kuji -> East Lift!)
g.lane(33, 12.6, 68.0, 12.6, 97.2, 8) // Central-East N-S Spine (clear of Express Core [8.55,11.45] & East Esc [18.36,29.26])
g.lane(33, 31.6, 73.6, 31.6, 97.2, 7) // East Esc Foot -> Bandai Cluster -> South Promenade
g.lane(33, 44.2, 74.6, 44.2, 112.0, 8) // GUNDAM HEAD LAB -> East Lift #7-10 -> SE Curved Glass Overlook!
g.lane(33, 18.0, 104.8, 49.0, 104.8, 6) // South Corridor -> SE Curved Glass Overlook

// 11F Lanes
g.lane(39, -45.0, 71.2, 31.4, 71.2, 10) // North E-W Grand Corridor (SUKI/Nagano -> EVA -> Chiikawa -> NE)
g.lane(39, -45.4, 71.2, -45.4, 103.0, 8) // West N-S Promenade (Nagano Market -> Gacha World -> TAMASHII!)
g.lane(39, -20.2, 71.2, -20.2, 102.6, 8) // West-Central N-S Spine (West Esc -> B-SIDE -> South Ext Lift #31-33!)
g.lane(39, -18.0, 86.6, 31.6, 86.6, 9) // Mid-Floor E-W Corridor (Chiikawa South -> Nishimura -> East Esc)
g.lane(39, -45.4, 103.0, -17.0, 103.0, 6) // TAMASHII -> South Ext Lift #31-33 North Apron
g.lane(39, -17.0, 97.4, 43.8, 97.4, 10) // Center-South -> East Lift #7-10 Promenade
g.lane(39, -15.6, 103.8, 43.8, 103.8, 8) // STRICT-G / Sanrio Hello Stage -> SE Curved Glass Overlook
g.lane(39, 31.6, 72.0, 31.6, 103.8, 8) // East Esc Foot N-S Link
g.lane(39, 43.8, 86.0, 43.8, 112.0, 7) // East Lift #7-10 -> SE Curved Glass Overlook!

// ----------------------------------------------------------------------------
// 10. Store Staff (Strictly Inside Colliders; Recessed Counters = 0 Clipping!)
//     & Walkable Meeting Points
// ----------------------------------------------------------------------------

export const lucuaSouth1011Staff: readonly Lucua1011StaffSpec[] = [
  // 10F Staff (recessed behind IGGY CAFE & GUNDAM CARD GAME counters, + Bandai shops & JOJO/namco!)
  { x: -18.1, y: 33, z: 67.82, yaw: 0, role: 'food' }, // IGGY CAFE barista behind recessed yellow counter
  { x: 25.4, y: 33, z: 65.86, yaw: 0, role: 'retail' }, // GUNDAM CARD GAME counter staff behind recessed desk
  { x: 37.6, y: 33, z: 78.8, yaw: -halfPi, role: 'retail' }, // BANDAI CANDY
  { x: 37.6, y: 33, z: 85.2, yaw: -halfPi, role: 'retail' }, // ぬいこれ SHOP
  { x: 36.9, y: 33, z: 92.2, yaw: -halfPi, role: 'retail' }, // 一番くじ公式ショップ
  { x: -46.0, y: 33, z: 74.5, yaw: 0, role: 'retail' }, // JOJO WORLD merch desk
  { x: -59.9, y: 33, z: 92.4, yaw: halfPi, role: 'retail' }, // namco prize desk

  // 11F Staff (inside Chiikawa, Sanrio, TAMASHII, EVA, Nagano, STRICT-G & Nishimura counters!)
  { x: -5.4, y: 39, z: 73.4, yaw: 0, role: 'retail' }, // ちいかわパークストア
  { x: 3.8, y: 39, z: 109.4, yaw: pi, role: 'retail' }, // サンリオ ハローステージ
  { x: -43.7, y: 39, z: 109.8, yaw: pi, role: 'retail' }, // TAMASHII NATIONS
  { x: -5.6, y: 39, z: 66.5, yaw: 0, role: 'retail' }, // EVANGELION STORE OSAKA
  { x: -60.5, y: 39, z: 83.5, yaw: halfPi, role: 'retail' }, // ナガノマーケット UMEDA
  { x: -12.1, y: 39, z: 107.8, yaw: pi, role: 'retail' }, // STRICT-G
  { x: -5.2, y: 39, z: 92.3, yaw: pi, role: 'retail' }, // にしむらゆうじ購買部
] as const

export const lucuaSouth1011MeetingPoints: readonly Spawn[] = [
  // 10F: JOJO WORLD entry, IGGY CAFE forecourt, namco red portal, GUNDAM HEAD LAB plaza, East Bandai & SE Overlook
  { x: -30.2, y: 33, z: 77.6, yaw: pi },
  { x: -16.8, y: 33, z: 76.2, yaw: pi },
  { x: 7.4, y: 33, z: 91.8, yaw: -halfPi },
  { x: 45.8, y: 33, z: 74.2, yaw: pi },
  { x: 31.6, y: 33, z: 88.0, yaw: halfPi },
  { x: 49.5, y: 33, z: 111.5, yaw: 0.7 },

  // 11F: Chiikawa bear-ear arch, EVA store front, Sanrio stage, TAMASHII drum, Nagano Market & SE Overlook
  { x: 7.4, y: 39, z: 78.8, yaw: -halfPi },
  { x: -5.6, y: 39, z: 71.2, yaw: pi },
  { x: -1.6, y: 39, z: 103.2, yaw: 0 },
  { x: -24.0, y: 39, z: 102.6, yaw: 0.35 },
  { x: -47.4, y: 39, z: 83.5, yaw: -halfPi },
  { x: 49.5, y: 39, z: 111.5, yaw: 0.7 },
] as const

// ----------------------------------------------------------------------------
// 11. Canonical Export Aliases
// ----------------------------------------------------------------------------

export const lucuaSouth1011Areas: readonly Area[] = lucuaSouth1011Plan.areas
export const lucuaSouth1011Obstacles: readonly Rect[] = lucuaSouth1011Plan.fixtures
export const lucuaSouth1011Lanes: readonly Lane[] = lucuaSouth1011Plan.lanes
export const lucuaSouth1011Places: readonly Place[] = lucuaSouth1011Plan.pins
