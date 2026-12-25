import type { Area, Lane, Place, Point, Ramp, Rect, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

// ============================================================================
// Phase 4 — Daimaru Umeda 6F–8F Full Retail Interiors, SW Flagship Cafes
// (HARBS / Cacao Sampaka / Coffee Salon Rankan), SE Curved Glass Panoramic
// Overlook, 9 Paired 3F–8F Escalators & Authentic 4F/5F Renovation Hoarding
// Pass-Through Shafts.
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// runnable under Node --experimental-strip-types).
//
// Verified 2026-12-15 reality (official Daimaru Umeda 6F–8F maps dated
// 2026/11/17 & 2026/12/10 + 18 visually audited archived photos):
//   - 6F (y = 18): At-grade walk-through from 5F Toki-no-Hiroba via [-2.95, 2.95]
//     x [61.92, 63.45] portal; EXPO 2025 Official Store, TOP TOY, Ladies' Fashion
//     core, SW walk-in HARBS cafe & SE panoramic glass lounge.
//   - 7F (y = 22): NE walk-in Art Gallery Umeda, mofusand pop-up, Luxury Handbags,
//     Kids & Gift, SE Event Hall, Baby Salon & VIP Counter, SW walk-in Cacao
//     Sampaka & SE glass lounge.
//   - 8F (y = 26): East Golf & Outdoor, Central-West Men's / Bags / Luggage / Shoes,
//     SW walk-in Coffee Salon Rankan & SE Curved Glass Panoramic Overlook.
//   - All walkable slabs use style: 'gallery' and stay strictly z >= 63.40
//     (except 6F Toki threshold z >= 61.92) so southGateFloor() displays 6F/7F/8F
//     with zero exterior protrusion and zero regressions on 5F Toki-no-Hiroba.
// ============================================================================

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type DaimaruMidFloorY = 18 | 22 | 26
export type DaimaruFaceDir = 'north' | 'south' | 'east' | 'west'

export type DaimaruMidEscalatorSpec = {
  readonly id:
    | 'east3to6'
    | 'east6to7'
    | 'east7to8'
    | 'south3to6'
    | 'south6to7'
    | 'south7to8'
    | 'west3to6'
    | 'west6to7'
    | 'west7to8'
  readonly stack: 'east' | 'south' | 'west'
  readonly fromY: 12 | 18 | 22
  readonly toY: 18 | 22 | 26
  readonly fromFloor: '3F' | '6F' | '7F'
  readonly toFloor: '6F' | '7F' | '8F'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly rise: 4 | 6
  readonly stackedAbove: boolean
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export type DaimaruMidShopTheme =
  | 'minimalIvory'
  | 'champagneBronze'
  | 'warmWalnut'
  | 'charcoalGallery'
  | 'paulSmith'
  | 'frenchNavy'
  | 'softBlush'
  | 'heritageGreen'
  | 'britCheck'
  | 'boldWhite'
  | 'tommyNavy'
  | 'mikiRed'
  | 'pastelMint'
  | 'golfNavy'
  | 'outdoorTimber'
  | 'forestOlive'
  | 'lacosteGreen'
  | 'porterOrange'
  | 'tumiSlate'
  | 'luggageSilver'
  | 'shoeMahogany'
  | 'eventGallery'
  | 'restroomPortal'
  | 'babySalon'
  | 'vipLounge'

export type DaimaruMidShopSpec = {
  readonly id: string
  readonly y: DaimaruMidFloorY
  readonly name: string
  readonly jp: string
  readonly sub: string
  readonly theme: DaimaruMidShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: DaimaruFaceDir
  readonly secondaryFront?: DaimaruFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
}

export type DaimaruMidFixtureKind =
  | 'expressCore'
  | 'perimeterWall'
  | 'tokiPortalJamb'
  | 'column'
  | 'guideMonolith'
  | 'panoramicBench'
  | 'overlookPlaque'
  // 6F Hero props
  | 'expoBackWall'
  | 'expoSideShelf'
  | 'expoPavilionPlinth'
  | 'expoBannerStand'
  | 'topToyShowcase'
  | 'topToyMascotPlinth'
  | 'harbsPortalPier'
  | 'harbsVitrine'
  | 'harbsBoxCredenza'
  | 'harbsCafeTable'
  // 7F Hero props
  | 'artGalleryWall'
  | 'artGalleryCabinet'
  | 'artGalleryPlinth'
  | 'mofusandIsland'
  | 'mofusandStandee'
  | 'cacaoHeroWall'
  | 'cacaoSlatWall'
  | 'cacaoCornerVitrine'
  | 'cacaoPralineCounter'
  | 'cacaoMenuStand'
  | 'cacaoCafeTable'
  | 'cacaoWindowCounter'
  // 8F Hero props
  | 'rankanPortalPier'
  | 'rankanCounter'
  | 'rankanDivider'
  | 'rankanBanquette'
  | 'rankanCafeTable'
  | 'golfDisplayIsland'

export type DaimaruMidFixtureSpec = {
  readonly id: string
  readonly y: DaimaruMidFloorY
  readonly kind: DaimaruMidFixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front?: DaimaruFaceDir
  readonly solid?: boolean
}

export type DaimaruMidCameraCeiling = {
  readonly id: string
  readonly y: DaimaruMidFloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type DaimaruMidStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

// ----------------------------------------------------------------------------
// 1. Floor Elevations, Strict Ceiling Heights & Walkable Envelopes
// ----------------------------------------------------------------------------

export const DAIMARU_6F_Y: DaimaruMidFloorY = 18
export const DAIMARU_7F_Y: DaimaruMidFloorY = 22
export const DAIMARU_8F_Y: DaimaruMidFloorY = 26

export const DAIMARU_MID_FLOORS: readonly DaimaruMidFloorY[] = [
  DAIMARU_6F_Y,
  DAIMARU_7F_Y,
  DAIMARU_8F_Y,
] as const

// Ceiling underside & top strictly <= y_above - 0.22 m (auto-soffit sits at y_above - 0.16)
export const DAIMARU_MID_CEILINGS: Readonly<
  Record<
    DaimaruMidFloorY,
    {
      readonly underside: number
      readonly top: number
      readonly clear: number
      readonly cameraClear: number
      readonly cameraTop: number
    }
  >
> = {
  18: { underside: 21.62, top: 21.72, clear: 3.62, cameraClear: 3.45, cameraTop: 22.0 },
  22: { underside: 25.62, top: 25.72, clear: 3.62, cameraClear: 3.45, cameraTop: 26.0 },
  26: { underside: 29.66, top: 29.8, clear: 3.66, cameraClear: 3.48, cameraTop: 30.0 },
} as const

// Exact walkable rectangular envelopes shared across 6F, 7F, 8F (ZERO exterior protrusion!)
export const DAIMARU_MID_MAIN_RECT: Bounds2D = {
  x0: -62.2,
  x1: 57.5,
  z0: 63.4,
  z1: 103.4,
}

// 6F ONLY Toki-no-Hiroba walk-through threshold (merges cleanly into tokiPlazaLayout at z = 62.0;
// strictly z >= 61.92 > 61.0 so world.ts:southGateFloor switches 5F -> 6F cleanly!)
export const DAIMARU_6F_TOKI_THRESHOLD: Bounds2D = {
  x0: -2.95,
  x1: 2.95,
  z0: 61.92,
  z1: 63.45,
}

export const DAIMARU_MID_SOUTH_BAY: Bounds2D = {
  x0: -49.5,
  x1: 16.0,
  z0: 103.4,
  z1: 111.4,
}

export const DAIMARU_MID_SW_CAFE_ALCOVE: Bounds2D = {
  x0: -62.2,
  x1: -49.5,
  z0: 103.4,
  z1: 119.2,
}

export const DAIMARU_MID_SE_STEPPED_WING: Bounds2D = {
  x0: 16.0,
  x1: 38.03,
  z0: 103.4,
  z1: 119.26,
}

// Exact 12-vertex SE Curved Glass Panoramic Polygon (>= 0.55 m inset inside corner() glass!)
export const DAIMARU_MID_SE_CURVED_POLY: readonly Point[] = [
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

// Disjoint SE Curved Glass ceiling cap polygon (strictly outside MAIN_RECT & SE_STEPPED_WING -> 0 coplanar!)
export const DAIMARU_MID_SE_CURVED_CEIL_POLY: readonly Point[] = [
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

// Protected lift shafts & aprons across 6F–8F (100% clear of all shops & fixtures!)
export const DAIMARU_MID_LIFT_ZONES = {
  eastShaft: { x0: 46.0, x1: 48.4, z0: 93.8, z1: 96.2 } as Bounds2D,
  eastApron: { x0: 43.1, x1: 46.0, z0: 93.4, z1: 96.6 } as Bounds2D,
  southExtShaft: { x0: -19.55, x1: -17.35, z0: 104.07, z1: 106.43 } as Bounds2D,
  southExtApron: { x0: -20.0, x1: -16.9, z0: 101.2, z1: 104.07 } as Bounds2D,
  expressShaft: { x0: 8.67, x1: 11.33, z0: 80.67, z1: 83.33 } as Bounds2D,
} as const

// Reserved Phase 5 8F->10F (9F 改装中) open zones on 8F (100% free of shops/fixtures!)
export const daimaru8fFutureEscZones: readonly (Bounds2D & { readonly id: string })[] = [
  { id: 'futureEast8to10', x0: 17.5, x1: 30.2, z0: 76.5, z1: 81.1 },
  { id: 'futureSouth8to10', x0: -15.6, x1: -3.2, z0: 98.6, z1: 103.3 },
  { id: 'futureWest8to10', x0: -37.0, x1: -24.5, z0: 82.1, z1: 85.9 },
] as const

// ----------------------------------------------------------------------------
// 2. All 9 Paired 3F–8F Escalator Flights (Exact #312 Coordinates)
// ----------------------------------------------------------------------------

export const daimaruMidEscalators: readonly DaimaruMidEscalatorSpec[] = [
  // East Stack (z = 78.78, w = 1.821 — vertically aligned w/ 14F–16F sunLayout!)
  {
    id: 'east3to6',
    stack: 'east',
    fromY: 12,
    toY: 18,
    fromFloor: '3F',
    toFloor: '6F',
    from: [29.26, 78.78],
    to: [18.36, 78.78],
    w: 1.821,
    rise: 6,
    stackedAbove: true,
    upJp: '婦人服・催事・カフェ・時空の広場連絡口',
    upEn: 'Ladies · EXPO 2025 · TOP TOY · HARBS',
    downJp: 'ブティック・ジュエリー・免税',
    downEn: 'Boutiques · Fine Jewelry · Tax-Free',
  },
  {
    id: 'east6to7',
    stack: 'east',
    fromY: 18,
    toY: 22,
    fromFloor: '6F',
    toFloor: '7F',
    from: [29.26, 78.78],
    to: [18.36, 78.78],
    w: 1.821,
    rise: 4,
    stackedAbove: true,
    upJp: 'アートギャラリー・バッグ・こども服・カフェ',
    upEn: 'Art Gallery · Handbags · Kids · Cafe',
    downJp: '婦人服・キャラクター・カフェ',
    downEn: 'Ladies · EXPO 2025 · TOP TOY · HARBS',
  },
  {
    id: 'east7to8',
    stack: 'east',
    fromY: 22,
    toY: 26,
    fromFloor: '7F',
    toFloor: '8F',
    from: [29.26, 78.78],
    to: [18.36, 78.78],
    w: 1.821,
    rise: 4,
    stackedAbove: false,
    upJp: '紳士服・ゴルフ・アウトドア・蘭館・展望廊',
    upEn: "Men's · Golf · Outdoor · Rankan · View",
    downJp: 'アートギャラリー・バッグ・カフェ',
    downEn: 'Art Gallery · mofusand · Cacao Sampaka',
  },

  // South Stack (z = 100.92, w = 1.864 — vertically aligned w/ 14F–16F sunLayout!)
  {
    id: 'south3to6',
    stack: 'south',
    fromY: 12,
    toY: 18,
    fromFloor: '3F',
    toFloor: '6F',
    from: [-14.64, 100.92],
    to: [-4.13, 100.92],
    w: 1.864,
    rise: 6,
    stackedAbove: true,
    upJp: '婦人服・催事・カフェ・時空の広場連絡口',
    upEn: 'Ladies · EXPO 2025 · TOP TOY · HARBS',
    downJp: 'ブティック・ジュエリー・免税',
    downEn: 'Boutiques · Fine Jewelry · Tax-Free',
  },
  {
    id: 'south6to7',
    stack: 'south',
    fromY: 18,
    toY: 22,
    fromFloor: '6F',
    toFloor: '7F',
    from: [-14.64, 100.92],
    to: [-4.13, 100.92],
    w: 1.864,
    rise: 4,
    stackedAbove: true,
    upJp: 'アートギャラリー・バッグ・こども服・カフェ',
    upEn: 'Art Gallery · Handbags · Kids · Cafe',
    downJp: '婦人服・キャラクター・カフェ',
    downEn: 'Ladies · EXPO 2025 · TOP TOY · HARBS',
  },
  {
    id: 'south7to8',
    stack: 'south',
    fromY: 22,
    toY: 26,
    fromFloor: '7F',
    toFloor: '8F',
    from: [-14.64, 100.92],
    to: [-4.13, 100.92],
    w: 1.864,
    rise: 4,
    stackedAbove: false,
    upJp: '紳士服・ゴルフ・アウトドア・蘭館・展望廊',
    upEn: "Men's · Golf · Outdoor · Rankan · View",
    downJp: 'アートギャラリー・バッグ・カフェ',
    downEn: 'Art Gallery · mofusand · Cacao Sampaka',
  },

  // West Stack (z = 84.0, w = 1.35 — foot x = -25.2 sits 0.80 m east of west2to3 hole on solid 3F floor!)
  {
    id: 'west3to6',
    stack: 'west',
    fromY: 12,
    toY: 18,
    fromFloor: '3F',
    toFloor: '6F',
    from: [-25.2, 84.0],
    to: [-35.7, 84.0],
    w: 1.35,
    rise: 6,
    stackedAbove: true,
    upJp: '婦人服・公式ストア・ハーブス・連絡口',
    upEn: 'Ladies · EXPO 2025 · HARBS · Toki Link',
    downJp: 'ブティック・ジュエリー・免税',
    downEn: 'Boutiques · Fine Jewelry · Tax-Free',
  },
  {
    id: 'west6to7',
    stack: 'west',
    fromY: 18,
    toY: 22,
    fromFloor: '6F',
    toFloor: '7F',
    from: [-25.2, 84.0],
    to: [-35.7, 84.0],
    w: 1.35,
    rise: 4,
    stackedAbove: true,
    upJp: 'こども服・バッグ・カカオサンパカ',
    upEn: 'Kids · Handbags · Cacao Sampaka',
    downJp: '婦人服・公式ストア・ハーブス',
    downEn: 'Ladies · EXPO 2025 · HARBS',
  },
  {
    id: 'west7to8',
    stack: 'west',
    fromY: 22,
    toY: 26,
    fromFloor: '7F',
    toFloor: '8F',
    from: [-25.2, 84.0],
    to: [-35.7, 84.0],
    w: 1.35,
    rise: 4,
    stackedAbove: false,
    upJp: '紳士服・旅行かばん・くつ・蘭館',
    upEn: "Men's · Luggage · Shoes · Coffee Rankan",
    downJp: 'こども服・バッグ・カカオサンパカ',
    downEn: 'Kids · Handbags · Cacao Sampaka',
  },
] as const

export function midEscalatorWellBox(e: DaimaruMidEscalatorSpec, pad = 0): Bounds2D {
  return {
    x0: Math.min(e.from[0], e.to[0]) - pad,
    x1: Math.max(e.from[0], e.to[0]) + pad,
    z0: Math.min(e.from[1], e.to[1]) - e.w - pad,
    z1: Math.max(e.from[1], e.to[1]) + e.w + pad,
  }
}

export function subtractMidRects(rects: readonly Bounds2D[], holes: readonly Bounds2D[]): Bounds2D[] {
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
// 3. Floorplan Registration: 9 Escalators + Cleanly Split 6F/7F/8F Slabs
// ----------------------------------------------------------------------------

export const daimaruMidPlan = floorplan()
const g = daimaruMidPlan.at()
const pi = Math.PI
const halfPi = pi / 2

for (const e of daimaruMidEscalators) {
  g.stairs(e.fromY, e.from[0], e.from[1], e.to[0], e.to[1], e.w, 'pair', e.rise)
}

export const daimaruMidRamps: readonly Ramp[] = daimaruMidPlan.ramps
export const daimaruMid3to6Ramps: readonly Ramp[] = daimaruMidRamps.filter((r) => r.from.y === 12 && r.to.y === 18)
export const daimaruMid6to7Ramps: readonly Ramp[] = daimaruMidRamps.filter((r) => r.from.y === 18 && r.to.y === 22)
export const daimaruMid7to8Ramps: readonly Ramp[] = daimaruMidRamps.filter((r) => r.from.y === 22 && r.to.y === 26)

// Register 6F, 7F, 8F walkable gallery slabs (cutting incoming escalator wells cleanly!)
export const daimaruMidMainSlabsByY: Record<DaimaruMidFloorY, readonly Bounds2D[]> = {
  18: subtractMidRects(
    [DAIMARU_MID_MAIN_RECT],
    daimaruMidEscalators.filter((e) => e.toY === 18).map((e) => midEscalatorWellBox(e, 0)),
  ),
  22: subtractMidRects(
    [DAIMARU_MID_MAIN_RECT],
    daimaruMidEscalators.filter((e) => e.toY === 22).map((e) => midEscalatorWellBox(e, 0)),
  ),
  26: subtractMidRects(
    [DAIMARU_MID_MAIN_RECT],
    daimaruMidEscalators.filter((e) => e.toY === 26).map((e) => midEscalatorWellBox(e, 0)),
  ),
}

for (const y of DAIMARU_MID_FLOORS) {
  for (const r of daimaruMidMainSlabsByY[y]) {
    g.floor(y, r.x0, r.z0, r.x1, r.z1, 'gallery')
  }
  g.floor(
    y,
    DAIMARU_MID_SOUTH_BAY.x0,
    DAIMARU_MID_SOUTH_BAY.z0,
    DAIMARU_MID_SOUTH_BAY.x1,
    DAIMARU_MID_SOUTH_BAY.z1,
    'gallery',
  )
  g.floor(
    y,
    DAIMARU_MID_SW_CAFE_ALCOVE.x0,
    DAIMARU_MID_SW_CAFE_ALCOVE.z0,
    DAIMARU_MID_SW_CAFE_ALCOVE.x1,
    DAIMARU_MID_SW_CAFE_ALCOVE.z1,
    'gallery',
  )
  g.floor(
    y,
    DAIMARU_MID_SE_STEPPED_WING.x0,
    DAIMARU_MID_SE_STEPPED_WING.z0,
    DAIMARU_MID_SE_STEPPED_WING.x1,
    DAIMARU_MID_SE_STEPPED_WING.z1,
    'gallery',
  )
  g.polygon(y, [...DAIMARU_MID_SE_CURVED_POLY], 'gallery')
}

// 6F ONLY Toki-no-Hiroba at-grade walk-through threshold
g.floor(
  DAIMARU_6F_Y,
  DAIMARU_6F_TOKI_THRESHOLD.x0,
  DAIMARU_6F_TOKI_THRESHOLD.z0,
  DAIMARU_6F_TOKI_THRESHOLD.x1,
  DAIMARU_6F_TOKI_THRESHOLD.z1,
  'gallery',
)

// ----------------------------------------------------------------------------
// 4. 6F / 7F / 8F Retail Boutique & Service Bays
//    Strictly respects:
//      - 0 exterior protrusion (inset inside walkable envelopes & perimeter walls)
//      - 100% clear East/South/West escalators & run-outs
//      - 100% clear East Lift (#7-10) & South Ext Lift (#31-33) shafts & aprons
//      - 100% clear southLocalLift express shaft [8.55, 11.45] x [80.55, 83.45]
//      - 100% clear Central N-S Boulevard x ∈ [-3.5, +3.5] from Toki portal
//      - 100% clear Phase 5 reserved 8F->10F escalator zones on 8F
// ----------------------------------------------------------------------------

export const daimaruMidShops: readonly DaimaruMidShopSpec[] = [
  // ============================ 6F (y = 18) LADIES' FASHION & SERVICES ============================
  // North / JR Row (z ∈ [63.8, 68.4], clears 6F Toki portal [-4.5, +4.5])
  {
    id: '6f-theory',
    y: 18,
    name: 'Theory',
    jp: 'セオリー',
    sub: 'NEW YORK · CONTEMPORARY FASHION',
    theme: 'minimalIvory',
    x0: -58.2,
    x1: -45.2,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#f6f4ef',
    fasciaFg: '#1f2124',
    fasciaSub: '#72757c',
    accent: '#2c2f34',
  },
  {
    id: '6f-untitled',
    y: 18,
    name: 'UNTITLED',
    jp: 'アンタイトル',
    sub: 'MODERN CAREER STYLE',
    theme: 'champagneBronze',
    x0: -41.6,
    x1: -28.6,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#efe8db',
    fasciaFg: '#2a241f',
    fasciaSub: '#7a6c5a',
    accent: '#b89462',
  },
  {
    id: '6f-23ku',
    y: 18,
    name: '23区',
    jp: 'ニジュウサンク',
    sub: 'SIMPLE & BASIC TOKYO',
    theme: 'warmWalnut',
    x0: -25.0,
    x1: -11.4,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#f3ede3',
    fasciaFg: '#2f2722',
    fasciaSub: '#7e6c5a',
    accent: '#7a5a42',
  },
  {
    id: '6f-michel-klein',
    y: 18,
    name: 'MICHEL KLEIN',
    jp: 'ミッシェルクラン',
    sub: 'PARIS · LADIES FASHION',
    theme: 'minimalIvory',
    x0: 7.4,
    x1: 19.6,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#f4f1ea',
    fasciaFg: '#222428',
    fasciaSub: '#6b6f76',
    accent: '#8f7b64',
  },
  {
    id: '6f-icb',
    y: 18,
    name: 'ICB',
    jp: 'アイシービー',
    sub: 'INTERNATIONAL CONCEPT BRAND',
    theme: 'charcoalGallery',
    x0: 23.0,
    x1: 35.0,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#25282e',
    fasciaFg: '#ffffff',
    fasciaSub: '#bfc5cc',
    accent: '#b4bcc4',
  },
  {
    id: '6f-paul-smith',
    y: 18,
    name: 'Paul Smith',
    jp: 'ポール・スミス',
    sub: 'WOMEN · LONDON',
    theme: 'paulSmith',
    x0: 38.4,
    x1: 51.2,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#262322',
    fasciaFg: '#ffffff',
    fasciaSub: '#d8cfc0',
    accent: '#d45a3a',
  },
  // West Wing Ladies' Boutiques
  {
    id: '6f-lanvin',
    y: 18,
    name: 'LANVIN COLLECTION',
    jp: 'ランバン コレクション',
    sub: 'PARIS · ELEGANCE',
    theme: 'frenchNavy',
    x0: -61.5,
    x1: -54.0,
    z0: 74.0,
    z1: 86.0,
    height: 3.44,
    front: 'east',
    fasciaBg: '#1d2b44',
    fasciaFg: '#f8f3ea',
    fasciaSub: '#c8b48c',
    accent: '#c8a86a',
  },
  {
    id: '6f-tocca',
    y: 18,
    name: 'TOCCA',
    jp: 'トッカ',
    sub: 'NEW YORK · DRESS & FRAGRANCE',
    theme: 'softBlush',
    x0: -61.5,
    x1: -54.0,
    z0: 89.2,
    z1: 100.2,
    height: 3.44,
    front: 'east',
    fasciaBg: '#f6eae8',
    fasciaFg: '#3a2c2b',
    fasciaSub: '#8c6e6a',
    accent: '#c9a672',
  },
  // Central & East-Central Career Fashion (clear of EXPO 2025, TOP TOY, Lifts & Escalators)
  {
    id: '6f-jpress',
    y: 18,
    name: 'J.PRESS',
    jp: 'ジェイプレス',
    sub: 'LADIES · NEW HAVEN',
    theme: 'frenchNavy',
    x0: -18.5,
    x1: -5.5,
    z0: 75.0,
    z1: 79.4,
    height: 3.36,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1e2c44',
    fasciaFg: '#faf6ee',
    fasciaSub: '#c9b48a',
    accent: '#c9a45c',
  },
  {
    id: '6f-reflect',
    y: 18,
    name: 'Reflect',
    jp: 'リフレクト',
    sub: 'CONTEMPORARY CAREER',
    theme: 'champagneBronze',
    x0: -11.6,
    x1: -5.0,
    z0: 88.2,
    z1: 94.0,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f2ebe0',
    fasciaFg: '#2c2520',
    fasciaSub: '#7a6d5e',
    accent: '#c4a26c',
  },
  {
    id: '6f-lounie',
    y: 18,
    name: 'LOUNIE',
    jp: 'ルーニィ',
    sub: 'TOKYO LADIES STYLE',
    theme: 'minimalIvory',
    x0: 5.2,
    x1: 13.8,
    z0: 88.2,
    z1: 94.0,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f6f3ec',
    fasciaFg: '#282422',
    fasciaSub: '#7a726a',
    accent: '#b49464',
  },
  {
    id: '6f-indivi',
    y: 18,
    name: 'INDIVI',
    jp: 'インディヴィ',
    sub: 'SHARP MODERN FASHION',
    theme: 'minimalIvory',
    x0: 18.6,
    x1: 30.8,
    z0: 83.2,
    z1: 88.6,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f4f2ed',
    fasciaFg: '#1f2226',
    fasciaSub: '#6a6e76',
    accent: '#2c3038',
  },
  {
    id: '6f-ined',
    y: 18,
    name: 'INED',
    jp: 'イネド',
    sub: 'FEMININE TAILORING',
    theme: 'champagneBronze',
    x0: 33.8,
    x1: 40.6,
    z0: 82.0,
    z1: 93.4,
    height: 3.36,
    front: 'west',
    secondaryFront: 'east',
    fasciaBg: '#f2ece2',
    fasciaFg: '#2b241f',
    fasciaSub: '#7e7060',
    accent: '#c2a06a',
  },
  // South Expansion & SE Stepped Wing (z ∈ [106.8, 111.0] + SE [113.6, 118.8])
  {
    id: '6f-ys',
    y: 18,
    name: "Y's",
    jp: 'ワイズ',
    sub: 'YOHJI YAMAMOTO · TOKYO',
    theme: 'charcoalGallery',
    x0: -45.0,
    x1: -34.0,
    z0: 106.8,
    z1: 111.0,
    height: 3.44,
    front: 'north',
    fasciaBg: '#1c1e22',
    fasciaFg: '#ffffff',
    fasciaSub: '#aeb4bc',
    accent: '#8c949e',
  },
  {
    id: '6f-zucca',
    y: 18,
    name: 'ZUCCa',
    jp: 'ズッカ',
    sub: 'CABANE DE ZUCCa',
    theme: 'minimalIvory',
    x0: -31.5,
    x1: -22.0,
    z0: 106.8,
    z1: 111.0,
    height: 3.44,
    front: 'north',
    fasciaBg: '#f3f1ec',
    fasciaFg: '#202226',
    fasciaSub: '#72757c',
    accent: '#3e4248',
  },
  {
    id: '6f-nolleys',
    y: 18,
    name: "NOLLEY'S",
    jp: 'ノーリーズ',
    sub: 'TRADITIONAL & CHIC',
    theme: 'warmWalnut',
    x0: -13.5,
    x1: -1.5,
    z0: 106.8,
    z1: 111.0,
    height: 3.44,
    front: 'north',
    fasciaBg: '#f0e8dc',
    fasciaFg: '#2d2520',
    fasciaSub: '#7c6a58',
    accent: '#8a6446',
  },
  {
    id: '6f-event',
    y: 18,
    name: '6F EVENT SPACE',
    jp: 'イベントスペース',
    sub: 'SEASONAL POP-UP GALLERY',
    theme: 'eventGallery',
    x0: 1.5,
    x1: 14.5,
    z0: 106.8,
    z1: 111.0,
    height: 3.44,
    front: 'north',
    fasciaBg: '#f6f2ea',
    fasciaFg: '#2c2520',
    fasciaSub: '#847462',
    accent: '#d6b87c',
  },
  {
    id: '6f-luxe-armoire',
    y: 18,
    name: 'LUXE ARMOIRE CAPRICE',
    jp: 'リュクス アーモワール カプリス',
    sub: 'EUROPEAN SELECT BOUTIQUE',
    theme: 'softBlush',
    x0: 19.0,
    x1: 34.5,
    z0: 113.6,
    z1: 118.8,
    height: 3.44,
    front: 'north',
    fasciaBg: '#f4ebe4',
    fasciaFg: '#322925',
    fasciaSub: '#827166',
    accent: '#c49d68',
  },
  // Far-East Service Zone (east of East Lift #7-10)
  {
    id: '6f-restrooms',
    y: 18,
    name: 'RESTROOMS · LOUNGE',
    jp: '化粧室 ・ 休憩所',
    sub: 'POWDER ROOM · REST AREA',
    theme: 'restroomPortal',
    x0: 50.4,
    x1: 57.0,
    z0: 86.0,
    z1: 92.6,
    height: 3.44,
    front: 'west',
    fasciaBg: '#3a322c',
    fasciaFg: '#faf6ee',
    fasciaSub: '#d8c49a',
    accent: '#d6b87c',
  },

  // ============================ 7F (y = 22) ART · BAGS · KIDS · GIFT ============================
  // North / JR Row (z ∈ [63.8, 68.4])
  {
    id: '7f-tory-burch',
    y: 22,
    name: 'TORY BURCH',
    jp: 'トリーバーチ',
    sub: 'NEW YORK · HANDBAGS & SHOES',
    theme: 'champagneBronze',
    x0: -58.2,
    x1: -45.2,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#f3ece0',
    fasciaFg: '#2d231b',
    fasciaSub: '#a86432',
    accent: '#c68846',
  },
  {
    id: '7f-jiyuku',
    y: 22,
    name: '自由区',
    jp: 'ジユウク',
    sub: 'REFINED DAILY WARDROBE',
    theme: 'minimalIvory',
    x0: -41.6,
    x1: -28.6,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#f0eae0',
    fasciaFg: '#2b2520',
    fasciaSub: '#7a7064',
    accent: '#b49c7c',
  },
  {
    id: '7f-crestbridge',
    y: 22,
    name: 'BLUE / BLACK LABEL',
    jp: 'クレストブリッジ',
    sub: 'CRESTBRIDGE · BRITISH CONTEMPORARY',
    theme: 'britCheck',
    x0: -25.0,
    x1: -11.4,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#272524',
    fasciaFg: '#f8f4ec',
    fasciaSub: '#d4b88c',
    accent: '#a8262e',
  },
  {
    id: '7f-epoca-uomo',
    y: 22,
    name: 'EPOCA UOMO',
    jp: 'エポカ ウォモ',
    sub: 'MILANO MODERN TAILORING',
    theme: 'charcoalGallery',
    x0: 7.4,
    x1: 19.6,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#222428',
    fasciaFg: '#ffffff',
    fasciaSub: '#c4bca8',
    accent: '#c2a46c',
  },
  {
    id: '7f-paul-smith',
    y: 22,
    name: 'Paul Smith',
    jp: 'ポール・スミス',
    sub: 'BAGS & LEATHER ACCESSORIES',
    theme: 'paulSmith',
    x0: 23.0,
    x1: 35.0,
    z0: 63.8,
    z1: 68.4,
    height: 3.44,
    front: 'south',
    fasciaBg: '#262322',
    fasciaFg: '#ffffff',
    fasciaSub: '#d8cfc0',
    accent: '#d45a3a',
  },
  // West Kids, Heritage & Gift
  {
    id: '7f-polo-ralph',
    y: 22,
    name: 'POLO RALPH LAUREN',
    jp: 'ポロ ラルフ ローレン',
    sub: 'CHILDRENSWEAR · HERITAGE',
    theme: 'warmWalnut',
    x0: -61.5,
    x1: -54.0,
    z0: 74.0,
    z1: 86.0,
    height: 3.44,
    front: 'east',
    fasciaBg: '#1c2b44',
    fasciaFg: '#f8f4eb',
    fasciaSub: '#d4ba88',
    accent: '#b89458',
  },
  {
    id: '7f-miki-house',
    y: 22,
    name: 'MIKI HOUSE',
    jp: 'ミキハウス',
    sub: 'BABY & KIDS APPAREL',
    theme: 'mikiRed',
    x0: -61.5,
    x1: -54.0,
    z0: 89.2,
    z1: 100.2,
    height: 3.44,
    front: 'east',
    fasciaBg: '#f8f4ec',
    fasciaFg: '#c82028',
    fasciaSub: '#5a4e46',
    accent: '#d62828',
  },
  {
    id: '7f-gift-optical',
    y: 22,
    name: 'OPTICAL · WATCH · GIFT',
    jp: 'メガネ ・ 時計 ・ ギフトセンター',
    sub: 'EYEWEAR · SERVICE COUNTER',
    theme: 'champagneBronze',
    x0: -44.5,
    x1: -36.5,
    z0: 88.8,
    z1: 94.4,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f1eae0',
    fasciaFg: '#2d2620',
    fasciaSub: '#786b5c',
    accent: '#c4a26a',
  },
  {
    id: '7f-petit-main',
    y: 22,
    name: 'petit main',
    jp: 'プティマイン',
    sub: 'KIDS & BABY SELECT',
    theme: 'pastelMint',
    x0: -34.5,
    x1: -24.5,
    z0: 88.8,
    z1: 94.4,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f6f2ea',
    fasciaFg: '#3a342e',
    fasciaSub: '#729486',
    accent: '#98c4b4',
  },
  // Central Luxury Handbags & Fashion Islands
  {
    id: '7f-coach',
    y: 22,
    name: 'COACH',
    jp: 'コーチ',
    sub: 'NEW YORK · HANDBAGS',
    theme: 'warmWalnut',
    x0: -18.5,
    x1: -5.5,
    z0: 75.0,
    z1: 79.4,
    height: 3.36,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#463529',
    fasciaFg: '#f8efe0',
    fasciaSub: '#d6b47c',
    accent: '#c8a05c',
  },
  {
    id: '7f-longchamp',
    y: 22,
    name: 'LONGCHAMP',
    jp: 'ロンシャン',
    sub: 'PARIS 1948 · LEATHER GOODS',
    theme: 'heritageGreen',
    x0: -18.5,
    x1: -5.5,
    z0: 88.6,
    z1: 94.4,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1e4836',
    fasciaFg: '#f8f5ee',
    fasciaSub: '#b8d4c4',
    accent: '#c9a664',
  },
  {
    id: '7f-marc-jacobs',
    y: 22,
    name: 'MARC JACOBS',
    jp: 'マーク ジェイコブス',
    sub: 'NEW YORK · BAGS & ACCESSORIES',
    theme: 'boldWhite',
    x0: 5.2,
    x1: 13.8,
    z0: 88.2,
    z1: 94.0,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f7f7f5',
    fasciaFg: '#14161a',
    fasciaSub: '#5e626a',
    accent: '#181a1e',
  },
  {
    id: '7f-tommy-hilfiger',
    y: 22,
    name: 'TOMMY HILFIGER',
    jp: 'トミー ヒルフィガー',
    sub: 'CLASSIC AMERICAN COOL',
    theme: 'tommyNavy',
    x0: 18.6,
    x1: 30.8,
    z0: 83.2,
    z1: 88.6,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#18294a',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2d8e4',
    accent: '#c8202c',
  },
  {
    id: '7f-takeo-kikuchi',
    y: 22,
    name: 'TAKEO KIKUCHI',
    jp: 'タケオキクチ',
    sub: 'TOKYO MEN & BAGS',
    theme: 'warmWalnut',
    x0: 33.8,
    x1: 40.6,
    z0: 86.8,
    z1: 93.4,
    height: 3.36,
    front: 'west',
    secondaryFront: 'east',
    fasciaBg: '#2e2620',
    fasciaFg: '#f8f2e8',
    fasciaSub: '#c8b69c',
    accent: '#a87e52',
  },
  // South Expansion & SE Event Hall
  {
    id: '7f-gift-salon',
    y: 22,
    name: 'GIFT SALON',
    jp: 'ギフトサロン ・ 進物承り',
    sub: 'SEASONAL GIFTS · BRIDAL',
    theme: 'champagneBronze',
    x0: -45.0,
    x1: -23.0,
    z0: 106.8,
    z1: 111.0,
    height: 3.44,
    front: 'north',
    fasciaBg: '#f2ece2',
    fasciaFg: '#2c2520',
    fasciaSub: '#7c6e5e',
    accent: '#c8a66c',
  },
  {
    id: '7f-agnes-b',
    y: 22,
    name: 'agnès b. VOYAGE',
    jp: 'アニエスベー ボヤージュ',
    sub: 'PARIS · BAGS & LEATHER',
    theme: 'boldWhite',
    x0: -13.5,
    x1: -1.5,
    z0: 106.8,
    z1: 111.0,
    height: 3.44,
    front: 'north',
    fasciaBg: '#181a1e',
    fasciaFg: '#ffffff',
    fasciaSub: '#c4c8ce',
    accent: '#ffffff',
  },
  {
    id: '7f-event-hall-s',
    y: 22,
    name: '7F SPECIAL EVENT',
    jp: '特設会場',
    sub: 'EXHIBITION · POP-UP HALL',
    theme: 'eventGallery',
    x0: 1.5,
    x1: 14.5,
    z0: 106.8,
    z1: 111.0,
    height: 3.44,
    front: 'north',
    fasciaBg: '#f5f2eb',
    fasciaFg: '#26221e',
    fasciaSub: '#7a7064',
    accent: '#c4a26a',
  },
  {
    id: '7f-event-hall-se',
    y: 22,
    name: 'EXHIBITION COURT',
    jp: '南東特設会場 ・ ティル ザ ラウンジ',
    sub: 'FEATURED FAIR · SE GLASS GALLERY',
    theme: 'eventGallery',
    x0: 19.0,
    x1: 34.5,
    z0: 113.6,
    z1: 118.8,
    height: 3.44,
    front: 'north',
    fasciaBg: '#f3efe6',
    fasciaFg: '#2b2520',
    fasciaSub: '#7c7062',
    accent: '#c8a66c',
  },
  // Far-East VIP & Baby Salon Services (East of Art Gallery Umeda & East Lift)
  {
    id: '7f-vip-salon',
    y: 22,
    name: 'VIP CONCIERGE',
    jp: '外商お得意様カウンター',
    sub: 'PERSONAL SHOPPING · SALON',
    theme: 'vipLounge',
    x0: 49.6,
    x1: 57.0,
    z0: 74.0,
    z1: 82.0,
    height: 3.44,
    front: 'west',
    fasciaBg: '#2e241d',
    fasciaFg: '#f8f0e2',
    fasciaSub: '#d4b884',
    accent: '#c8a05c',
  },
  {
    id: '7f-baby-salon',
    y: 22,
    name: 'BABY SALON · RESTROOMS',
    jp: 'ベビーサロン (授乳室) ・ 化粧室',
    sub: 'NURSING ROOM · FAMILY RESTROOM',
    theme: 'babySalon',
    x0: 50.4,
    x1: 57.0,
    z0: 86.0,
    z1: 92.6,
    height: 3.44,
    front: 'west',
    fasciaBg: '#f5ede4',
    fasciaFg: '#3a3028',
    fasciaSub: '#7c6a5c',
    accent: '#d89a8c',
  },

  // ============================ 8F (y = 26) MEN'S · GOLF · OUTDOOR ============================
  // North / JR Row (z ∈ [63.8, 68.4])
  {
    id: '8f-mackintosh',
    y: 26,
    name: 'MACKINTOSH',
    jp: 'マッキントッシュ ロンドン',
    sub: 'LONDON · PHILOSOPHY & OUTERWEAR',
    theme: 'charcoalGallery',
    x0: -58.2,
    x1: -45.2,
    z0: 63.8,
    z1: 68.4,
    height: 3.48,
    front: 'south',
    fasciaBg: '#22262e',
    fasciaFg: '#f6f3ec',
    fasciaSub: '#b8bec8',
    accent: '#9c8664',
  },
  {
    id: '8f-tumi',
    y: 26,
    name: 'TUMI',
    jp: 'トゥミ',
    sub: 'BUSINESS & TRAVEL LUGGAGE',
    theme: 'tumiSlate',
    x0: -41.6,
    x1: -28.6,
    z0: 63.8,
    z1: 68.4,
    height: 3.48,
    front: 'south',
    fasciaBg: '#1c1e22',
    fasciaFg: '#ffffff',
    fasciaSub: '#d0d4da',
    accent: '#c82028',
  },
  {
    id: '8f-columbia',
    y: 26,
    name: 'Columbia',
    jp: 'コロンビア',
    sub: 'OUTDOOR APPAREL · GEAR',
    theme: 'outdoorTimber',
    x0: -25.0,
    x1: -11.4,
    z0: 63.8,
    z1: 68.4,
    height: 3.48,
    front: 'south',
    fasciaBg: '#1d324c',
    fasciaFg: '#ffffff',
    fasciaSub: '#a8cbe6',
    accent: '#3e84bc',
  },
  {
    id: '8f-aigle',
    y: 26,
    name: 'AIGLE',
    jp: 'エーグル',
    sub: 'FRENCH OUTDOOR · SINCE 1853',
    theme: 'forestOlive',
    x0: 7.4,
    x1: 19.6,
    z0: 63.8,
    z1: 68.4,
    height: 3.48,
    front: 'south',
    fasciaBg: '#2b4634',
    fasciaFg: '#f8f5ee',
    fasciaSub: '#c4d6c8',
    accent: '#c9a66c',
  },
  {
    id: '8f-lacoste',
    y: 26,
    name: 'LACOSTE',
    jp: 'ラコステ',
    sub: 'PARIS · SPORT & POLO',
    theme: 'lacosteGreen',
    x0: 23.0,
    x1: 35.0,
    z0: 63.8,
    z1: 68.4,
    height: 3.48,
    front: 'south',
    fasciaBg: '#145c38',
    fasciaFg: '#ffffff',
    fasciaSub: '#cce6d6',
    accent: '#ffffff',
  },
  {
    id: '8f-pearly-gates',
    y: 26,
    name: 'PEARLY GATES',
    jp: 'パーリーゲイツ',
    sub: 'GOLF APPAREL & CADDY BAGS',
    theme: 'golfNavy',
    x0: 38.4,
    x1: 51.2,
    z0: 63.8,
    z1: 68.4,
    height: 3.48,
    front: 'south',
    fasciaBg: '#1b2a4a',
    fasciaFg: '#ffffff',
    fasciaSub: '#f0d878',
    accent: '#e6c858',
  },
  // West Luggage & Travel
  {
    id: '8f-samsonite',
    y: 26,
    name: 'Samsonite',
    jp: 'サムソナイト',
    sub: 'TRAVEL LUGGAGE · BUSINESS BAGS',
    theme: 'luggageSilver',
    x0: -61.5,
    x1: -54.0,
    z0: 74.0,
    z1: 86.0,
    height: 3.48,
    front: 'east',
    fasciaBg: '#242932',
    fasciaFg: '#ffffff',
    fasciaSub: '#b8c4d4',
    accent: '#4e84c4',
  },
  {
    id: '8f-zero-halliburton',
    y: 26,
    name: 'ZERO HALLIBURTON · ACE',
    jp: 'ゼロハリバートン ・ エース',
    sub: 'ALUMINUM CASES · TRAVEL',
    theme: 'luggageSilver',
    x0: -61.5,
    x1: -54.0,
    z0: 89.2,
    z1: 100.2,
    height: 3.48,
    front: 'east',
    fasciaBg: '#2a2d32',
    fasciaFg: '#f4f6f8',
    fasciaSub: '#b6bcc4',
    accent: '#c4cad2',
  },
  // Central-West Men's Designer, Leather & Goods (100% clear of futureWest8to10 [-37, -24.5]x[82.1, 85.9]!)
  {
    id: '8f-yohji',
    y: 26,
    name: 'Yohji Yamamoto',
    jp: 'ヨウジヤマモト',
    sub: 'POUR HOMME · TOKYO',
    theme: 'charcoalGallery',
    x0: -44.5,
    x1: -36.5,
    z0: 88.8,
    z1: 94.4,
    height: 3.4,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#181a1e',
    fasciaFg: '#ffffff',
    fasciaSub: '#a8aeb6',
    accent: '#787e86',
  },
  {
    id: '8f-coach-mens',
    y: 26,
    name: "COACH MEN'S",
    jp: 'コーチ メンズ',
    sub: 'LEATHER BAGS & OUTERWEAR',
    theme: 'warmWalnut',
    x0: -34.5,
    x1: -24.5,
    z0: 88.8,
    z1: 94.4,
    height: 3.4,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#3e2d22',
    fasciaFg: '#f8efe0',
    fasciaSub: '#d4b47c',
    accent: '#c49e5c',
  },
  {
    id: '8f-porter',
    y: 26,
    name: 'PORTER · YOSHIDA',
    jp: 'ポーター ・ 吉田かばん',
    sub: 'TOKYO · MADE IN JAPAN',
    theme: 'porterOrange',
    x0: -18.5,
    x1: -5.5,
    z0: 75.0,
    z1: 79.4,
    height: 3.4,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#202226',
    fasciaFg: '#ffffff',
    fasciaSub: '#f0945a',
    accent: '#d9581a',
  },
  {
    id: '8f-mens-goods',
    y: 26,
    name: "MEN'S GOODS",
    jp: '紳士雑貨 ・ シャツ ・ ネクタイ',
    sub: 'SHIRTS · TIES · LEATHER',
    theme: 'warmWalnut',
    x0: -18.5,
    x1: -5.5,
    z0: 88.6,
    z1: 94.4,
    height: 3.4,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#322822',
    fasciaFg: '#f8f2e8',
    fasciaSub: '#d2be9e',
    accent: '#c4a068',
  },
  {
    id: '8f-mens-suits',
    y: 26,
    name: 'BUSINESS WEAR',
    jp: 'ビジネスウエア ・ スーツ',
    sub: 'TAILORED SUITS · JACKETS',
    theme: 'charcoalGallery',
    x0: 5.2,
    x1: 13.8,
    z0: 88.2,
    z1: 94.0,
    height: 3.4,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#242830',
    fasciaFg: '#f6f3ec',
    fasciaSub: '#c0c6d0',
    accent: '#b89a64',
  },
  // East Golf Zone (100% clear of futureEast8to10 [17.5, 30.2]x[76.5, 81.1]!)
  {
    id: '8f-adidas-golf',
    y: 26,
    name: 'adidas Golf',
    jp: 'アディダスゴルフ',
    sub: 'PERFORMANCE GOLF APPAREL',
    theme: 'golfNavy',
    x0: 18.6,
    x1: 30.4,
    z0: 71.8,
    z1: 75.4,
    height: 3.36,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1b2a4a',
    fasciaFg: '#ffffff',
    fasciaSub: '#b8cce8',
    accent: '#c8d6ea',
  },
  {
    id: '8f-nb-golf',
    y: 26,
    name: 'New Balance Golf',
    jp: 'ニューバランス ゴルフ',
    sub: 'GOLF WEAR · FOOTWEAR',
    theme: 'golfNavy',
    x0: 18.6,
    x1: 30.8,
    z0: 83.2,
    z1: 88.6,
    height: 3.4,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#1b2a4a',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8d4e8',
    accent: '#d43838',
  },
  {
    id: '8f-boss-golf',
    y: 26,
    name: 'BOSS GOLF · WAAC',
    jp: 'ボス ゴルフ ・ ワック',
    sub: 'MODERN GOLF COLLECTION',
    theme: 'golfNavy',
    x0: 33.8,
    x1: 40.6,
    z0: 82.0,
    z1: 93.4,
    height: 3.4,
    front: 'west',
    secondaryFront: 'east',
    fasciaBg: '#1b2a4a',
    fasciaFg: '#ffffff',
    fasciaSub: '#d2c29c',
    accent: '#c8aa6e',
  },
  // South Expansion Men's Shoes & Golf Wing
  {
    id: '8f-regal',
    y: 26,
    name: 'REGAL',
    jp: 'リーガル',
    sub: 'DRESS SHOES · LEATHER CARE',
    theme: 'shoeMahogany',
    x0: -45.0,
    x1: -34.0,
    z0: 106.8,
    z1: 111.0,
    height: 3.48,
    front: 'north',
    fasciaBg: '#3a241c',
    fasciaFg: '#faf2e6',
    fasciaSub: '#d4b484',
    accent: '#c2985c',
  },
  {
    id: '8f-scotch-grain',
    y: 26,
    name: 'SCOTCH GRAIN · MAGNANNI',
    jp: 'スコッチグレイン ・ マグナーニ',
    sub: 'GOODYEAR WELTED SHOES',
    theme: 'shoeMahogany',
    x0: -31.5,
    x1: -22.0,
    z0: 106.8,
    z1: 111.0,
    height: 3.48,
    front: 'north',
    fasciaBg: '#34261e',
    fasciaFg: '#f8f0e4',
    fasciaSub: '#ccb28c',
    accent: '#b89058',
  },
  {
    id: '8f-mens-shoes',
    y: 26,
    name: "MEN'S SHOES",
    jp: '紳士くつ売場',
    sub: 'BUSINESS & CASUAL FOOTWEAR',
    theme: 'warmWalnut',
    x0: -13.5,
    x1: -1.5,
    z0: 106.8,
    z1: 111.0,
    height: 3.48,
    front: 'north',
    fasciaBg: '#2e251f',
    fasciaFg: '#f8f3eb',
    fasciaSub: '#d0bc9c',
    accent: '#c2a06c',
  },
  {
    id: '8f-golf-clubs',
    y: 26,
    name: 'GOLF GEAR & CLUBS',
    jp: 'ゴルフギア ・ クラブ',
    sub: 'ADABAT · CASTELBAJAC · FITTING',
    theme: 'golfNavy',
    x0: 1.5,
    x1: 14.5,
    z0: 106.8,
    z1: 111.0,
    height: 3.48,
    front: 'north',
    fasciaBg: '#1b2a4a',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8d6ea',
    accent: '#c9a664',
  },
  {
    id: '8f-master-bunny',
    y: 26,
    name: 'MASTER BUNNY · Jack Bunny',
    jp: 'マスターバニー ・ ジャックバニー',
    sub: 'GOLF STYLE GALLERY',
    theme: 'golfNavy',
    x0: 19.0,
    x1: 34.5,
    z0: 113.6,
    z1: 118.8,
    height: 3.48,
    front: 'north',
    fasciaBg: '#1b2a4a',
    fasciaFg: '#ffffff',
    fasciaSub: '#e2c87c',
    accent: '#d8b65c',
  },
  {
    id: '8f-restrooms',
    y: 26,
    name: 'RESTROOMS',
    jp: '化粧室',
    sub: 'MEN & WOMEN RESTROOMS',
    theme: 'restroomPortal',
    x0: 50.4,
    x1: 57.0,
    z0: 86.0,
    z1: 92.6,
    height: 3.48,
    front: 'west',
    fasciaBg: '#2b2826',
    fasciaFg: '#faf6ee',
    fasciaSub: '#d4c09a',
    accent: '#c8a66c',
  },
] as const

for (const s of daimaruMidShops) {
  g.block(s.y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

// ----------------------------------------------------------------------------
// 5. Interior Fixtures, Walk-In Hero Setpieces, Express Core, Columns,
//    Grounded Cafe Seating, Panoramic Benches & Inset Perimeter Walls
// ----------------------------------------------------------------------------

function makeCommonFloorFixtures(y: DaimaruMidFloorY): DaimaruMidFixtureSpec[] {
  const ceilH = DAIMARU_MID_CEILINGS[y].clear - 0.02
  const f = y === 18 ? '6f' : y === 22 ? '7f' : '8f'
  const list: DaimaruMidFixtureSpec[] = [
    // southLocalLift express core wrap (stops 1F/2F/14F/15F/16F only -> clean travertine/bronze pillar)
    { id: `${f}-express-core`, y, kind: 'expressCore', x0: 8.55, x1: 11.45, z0: 80.55, z1: 83.45, height: ceilH, solid: true },

    // Structural mirror/bronze-trimmed columns (strictly clear of lanes, wells, lift aprons & reserved 8F zones)
    { id: `${f}-col-nw1`, y, kind: 'column', x0: -43.8, x1: -43.0, z0: 71.2, z1: 72.0, height: ceilH, solid: true },
    { id: `${f}-col-nw2`, y, kind: 'column', x0: -26.8, x1: -26.0, z0: 71.2, z1: 72.0, height: ceilH, solid: true },
    { id: `${f}-col-ne1`, y, kind: 'column', x0: 14.4, x1: 15.2, z0: 71.2, z1: 72.0, height: ceilH, solid: true },
    { id: `${f}-col-ne2`, y, kind: 'column', x0: 46.2, x1: 47.0, z0: 71.4, z1: 72.2, height: ceilH, solid: true },
    { id: `${f}-col-sw1`, y, kind: 'column', x0: -51.6, x1: -50.8, z0: 87.2, z1: 88.0, height: ceilH, solid: true },
    { id: `${f}-col-se1`, y, kind: 'column', x0: 35.8, x1: 36.6, z0: 99.6, z1: 100.4, height: ceilH, solid: true },
    { id: `${f}-col-s1`, y, kind: 'column', x0: 16.4, x1: 17.2, z0: 100.0, z1: 100.8, height: ceilH, solid: true },

    // Bilingual Floor Guide Monoliths (East Gallery & Central North Welcome)
    { id: `${f}-guide-north`, y, kind: 'guideMonolith', x0: 3.7, x1: 4.9, z0: 65.4, z1: 65.8, height: 2.08, front: 'south', solid: true },
    { id: `${f}-guide-east`, y, kind: 'guideMonolith', x0: 41.2, x1: 41.6, z0: 94.3, z1: 95.7, height: 2.08, front: 'east', solid: true },

    // SE Curved Glass Panoramic Benches (strictly grounded, leaving >= 2.0 m promenade right next to curved glass!)
    { id: `${f}-se-bench-s`, y, kind: 'panoramicBench', x0: 45.8, x1: 50.8, z0: 115.2, z1: 116.3, height: 0.78, solid: true },
    { id: `${f}-se-bench-e`, y, kind: 'panoramicBench', x0: 54.0, x1: 55.1, z0: 104.0, z1: 109.2, height: 0.78, solid: true },

    // Perimeter enclosure walls inset 0.04 m inside slab edges (truncated cleanly at corners -> 0 coplanar!)
    // West main wall (x ∈ [-62.16, -61.98], z ∈ [63.64, 119.16])
    { id: `${f}-wall-west`, y, kind: 'perimeterWall', x0: -62.16, x1: -61.98, z0: 63.64, z1: 119.16, height: ceilH, solid: true },
    // East main wall north of curved glass arc (x ∈ [57.28, 57.46], z ∈ [63.64, 97.46])
    { id: `${f}-wall-east`, y, kind: 'perimeterWall', x0: 57.28, x1: 57.46, z0: 63.64, z1: 97.46, height: ceilH, solid: true },
    // South center expansion wall (z ∈ [111.18, 111.36], x ∈ [-49.46, 15.96])
    { id: `${f}-wall-south-c`, y, kind: 'perimeterWall', x0: -49.46, x1: 15.96, z0: 111.18, z1: 111.36, height: ceilH, solid: true },
    // SW alcove east step-return wall (x ∈ [-49.68, -49.50], z ∈ [111.38, 119.16])
    { id: `${f}-wall-sw-e`, y, kind: 'perimeterWall', x0: -49.68, x1: -49.5, z0: 111.38, z1: 119.16, height: ceilH, solid: true },
    // SE stepped wing west step-return wall (x ∈ [16.02, 16.20], z ∈ [111.38, 119.22])
    { id: `${f}-wall-se-w`, y, kind: 'perimeterWall', x0: 16.02, x1: 16.2, z0: 111.38, z1: 119.22, height: ceilH, solid: true },
    // SE stepped wing south wall (z ∈ [119.04, 119.22], x ∈ [16.22, 38.00])
    { id: `${f}-wall-se-s`, y, kind: 'perimeterWall', x0: 16.22, x1: 38.0, z0: 119.04, z1: 119.22, height: ceilH, solid: true },
  ]

  // North perimeter wall (on 6F split around [-2.95, +2.95] Toki-no-Hiroba portal; on 7F/8F continuous!)
  if (y === 18) {
    list.push(
      { id: '6f-wall-north-w', y: 18, kind: 'perimeterWall', x0: -62.16, x1: -3.26, z0: 63.44, z1: 63.62, height: ceilH, solid: true },
      { id: '6f-wall-north-e', y: 18, kind: 'perimeterWall', x0: 3.26, x1: 57.46, z0: 63.44, z1: 63.62, height: ceilH, solid: true },
      { id: '6f-toki-jamb-w', y: 18, kind: 'tokiPortalJamb', x0: -3.24, x1: -2.96, z0: 63.36, z1: 63.68, height: ceilH, solid: true },
      { id: '6f-toki-jamb-e', y: 18, kind: 'tokiPortalJamb', x0: 2.96, x1: 3.24, z0: 63.36, z1: 63.68, height: ceilH, solid: true },
    )
  } else {
    list.push({
      id: `${f}-wall-north`,
      y,
      kind: 'perimeterWall',
      x0: -62.16,
      x1: 57.46,
      z0: 63.44,
      z1: 63.62,
      height: ceilH,
      solid: true,
    })
  }
  return list
}

export const daimaruMidFixtures: readonly DaimaruMidFixtureSpec[] = [
  ...makeCommonFloorFixtures(18),
  ...makeCommonFloorFixtures(22),
  ...makeCommonFloorFixtures(26),

  // ============================ 6F HERO SETPIECES ============================
  // EXPO 2025 Official Store Daimaru Umeda (walk-in pavilion x ∈ [-24.6, -14.4], z ∈ [88.0, 95.4])
  { id: '6f-expo-back', y: 18, kind: 'expoBackWall', x0: -24.6, x1: -14.4, z0: 94.0, z1: 95.4, height: 3.44, front: 'north', solid: true },
  { id: '6f-expo-shelf-w', y: 18, kind: 'expoSideShelf', x0: -24.6, x1: -23.7, z0: 88.4, z1: 93.8, height: 2.38, front: 'east', solid: true },
  { id: '6f-expo-shelf-e', y: 18, kind: 'expoSideShelf', x0: -15.3, x1: -14.4, z0: 88.4, z1: 93.8, height: 2.38, front: 'west', solid: true },
  { id: '6f-expo-plinth', y: 18, kind: 'expoPavilionPlinth', x0: -21.0, x1: -18.0, z0: 89.4, z1: 91.4, height: 3.2, front: 'north', solid: true },
  { id: '6f-expo-banner', y: 18, kind: 'expoBannerStand', x0: -24.5, x1: -23.4, z0: 87.2, z1: 87.9, height: 2.58, front: 'north', solid: true },

  // TOP TOY Pastel Showcase Island & Giant Cute Plush Mascot (north of East Esc)
  { id: '6f-toptoy-island', y: 18, kind: 'topToyShowcase', x0: 19.6, x1: 30.2, z0: 72.2, z1: 75.2, height: 2.95, front: 'north', solid: true },
  { id: '6f-toptoy-mascot', y: 18, kind: 'topToyMascotPlinth', x0: 17.6, x1: 19.0, z0: 73.0, z1: 74.4, height: 2.25, front: 'west', solid: true },

  // SW Flagship HARBS Fresh Cake & Cafe (walk-in SW alcove [-62.2, -49.5] x [103.4, 119.2])
  { id: '6f-harbs-pier-w', y: 18, kind: 'harbsPortalPier', x0: -61.8, x1: -60.8, z0: 103.7, z1: 104.2, height: 3.44, solid: true },
  { id: '6f-harbs-pier-e', y: 18, kind: 'harbsPortalPier', x0: -50.6, x1: -49.8, z0: 103.7, z1: 104.2, height: 3.44, solid: true },
  { id: '6f-harbs-vitrine', y: 18, kind: 'harbsVitrine', x0: -55.0, x1: -50.4, z0: 105.2, z1: 107.0, height: 1.48, front: 'north', solid: true },
  { id: '6f-harbs-credenza', y: 18, kind: 'harbsBoxCredenza', x0: -55.0, x1: -50.2, z0: 109.6, z1: 110.9, height: 2.48, front: 'north', solid: true },
  { id: '6f-harbs-table-w', y: 18, kind: 'harbsCafeTable', x0: -60.6, x1: -58.6, z0: 110.2, z1: 111.8, height: 0.86, solid: true },
  { id: '6f-harbs-table-sw', y: 18, kind: 'harbsCafeTable', x0: -60.6, x1: -58.6, z0: 114.6, z1: 116.2, height: 0.86, solid: true },
  { id: '6f-harbs-table-se', y: 18, kind: 'harbsCafeTable', x0: -54.8, x1: -52.8, z0: 114.6, z1: 116.2, height: 0.86, solid: true },

  // ============================ 7F HERO SETPIECES ============================
  // NE Walk-In Art Gallery Umeda (x ∈ [34.0, 44.6], z ∈ [71.8, 84.8])
  { id: '7f-art-wall-n', y: 22, kind: 'artGalleryWall', x0: 34.0, x1: 44.6, z0: 71.8, z1: 72.18, height: 3.44, front: 'south', solid: true },
  { id: '7f-art-wall-e', y: 22, kind: 'artGalleryWall', x0: 44.22, x1: 44.6, z0: 72.2, z1: 84.8, height: 3.44, front: 'west', solid: true },
  { id: '7f-art-wall-s', y: 22, kind: 'artGalleryWall', x0: 37.2, x1: 44.2, z0: 84.42, z1: 84.8, height: 3.44, front: 'north', solid: true },
  { id: '7f-art-cab-n', y: 22, kind: 'artGalleryCabinet', x0: 35.4, x1: 43.2, z0: 72.24, z1: 73.14, height: 0.94, front: 'south', solid: true },
  { id: '7f-art-cab-e', y: 22, kind: 'artGalleryCabinet', x0: 43.26, x1: 44.16, z0: 74.6, z1: 83.2, height: 0.94, front: 'west', solid: true },
  { id: '7f-art-plinth-c', y: 22, kind: 'artGalleryPlinth', x0: 38.0, x1: 40.0, z0: 77.4, z1: 79.2, height: 1.56, solid: true },

  // mofusand もふもふストア出張所 (north of East Esc)
  { id: '7f-mofusand-island', y: 22, kind: 'mofusandIsland', x0: 19.6, x1: 30.2, z0: 72.2, z1: 75.2, height: 2.86, front: 'north', solid: true },
  { id: '7f-mofusand-standee', y: 22, kind: 'mofusandStandee', x0: 17.6, x1: 19.0, z0: 73.0, z1: 74.4, height: 1.95, front: 'west', solid: true },

  // SW Flagship Cacao Sampaka Chocolateria & Cafe ([-62.2, -49.5] x [103.4, 119.2])
  { id: '7f-cacao-hero-wall', y: 22, kind: 'cacaoHeroWall', x0: -57.2, x1: -50.2, z0: 108.0, z1: 108.8, height: 3.44, front: 'north', solid: true },
  { id: '7f-cacao-slat-w', y: 22, kind: 'cacaoSlatWall', x0: -61.88, x1: -61.3, z0: 104.2, z1: 116.8, height: 3.44, front: 'east', solid: true },
  { id: '7f-cacao-corner-vit', y: 22, kind: 'cacaoCornerVitrine', x0: -50.8, x1: -49.8, z0: 103.9, z1: 107.6, height: 3.36, front: 'west', solid: true },
  { id: '7f-cacao-counter', y: 22, kind: 'cacaoPralineCounter', x0: -56.4, x1: -51.4, z0: 105.0, z1: 106.4, height: 1.38, front: 'north', solid: true },
  { id: '7f-cacao-menu', y: 22, kind: 'cacaoMenuStand', x0: -58.8, x1: -57.9, z0: 104.0, z1: 104.7, height: 1.56, front: 'north', solid: true },
  { id: '7f-cacao-table-w', y: 22, kind: 'cacaoCafeTable', x0: -60.2, x1: -58.2, z0: 111.0, z1: 112.6, height: 0.86, solid: true },
  { id: '7f-cacao-table-c', y: 22, kind: 'cacaoCafeTable', x0: -55.4, x1: -53.4, z0: 111.4, z1: 113.0, height: 0.86, solid: true },
  { id: '7f-cacao-table-s', y: 22, kind: 'cacaoCafeTable', x0: -58.4, x1: -56.4, z0: 114.2, z1: 115.8, height: 0.86, solid: true },
  { id: '7f-cacao-window-bar', y: 22, kind: 'cacaoWindowCounter', x0: -61.2, x1: -50.4, z0: 117.2, z1: 118.8, height: 1.08, front: 'north', solid: true },

  // ============================ 8F HERO SETPIECES ============================
  // East Golf Centerpiece Apparel & Caddy-Bag Display Island (south of New Balance Golf, clear of lanes!)
  { id: '8f-golf-island', y: 26, kind: 'golfDisplayIsland', x0: 21.8, x1: 28.4, z0: 91.6, z1: 93.8, height: 1.88, front: 'south', solid: true },

  // SW Flagship Coffee Salon Rankan ([-62.2, -49.5] x [103.4, 119.2])
  { id: '8f-rankan-pier-w', y: 26, kind: 'rankanPortalPier', x0: -61.8, x1: -60.2, z0: 103.7, z1: 104.3, height: 3.48, solid: true },
  { id: '8f-rankan-pier-e', y: 26, kind: 'rankanPortalPier', x0: -51.6, x1: -49.8, z0: 103.7, z1: 104.3, height: 3.48, solid: true },
  { id: '8f-rankan-counter', y: 26, kind: 'rankanCounter', x0: -54.0, x1: -50.8, z0: 105.6, z1: 107.4, height: 1.44, front: 'north', solid: true },
  { id: '8f-rankan-banquette', y: 26, kind: 'rankanBanquette', x0: -61.6, x1: -60.5, z0: 105.4, z1: 109.4, height: 0.92, front: 'east', solid: true },
  { id: '8f-rankan-div-c', y: 26, kind: 'rankanDivider', x0: -57.2, x1: -51.6, z0: 110.2, z1: 110.7, height: 1.08, solid: true },
  { id: '8f-rankan-table-w', y: 26, kind: 'rankanCafeTable', x0: -60.4, x1: -58.4, z0: 112.4, z1: 114.0, height: 0.86, solid: true },
  { id: '8f-rankan-table-sw', y: 26, kind: 'rankanCafeTable', x0: -60.4, x1: -58.4, z0: 115.6, z1: 117.2, height: 0.86, solid: true },
  { id: '8f-rankan-table-se', y: 26, kind: 'rankanCafeTable', x0: -54.8, x1: -52.8, z0: 114.2, z1: 115.8, height: 0.86, solid: true },

  // 8F SE Curved Glass Panoramic Overlook Extra Bench & Low Viewing Rail Plaque
  { id: '8f-se-bench-w', y: 26, kind: 'panoramicBench', x0: 40.0, x1: 44.2, z0: 115.2, z1: 116.3, height: 0.78, solid: true },
  { id: '8f-overlook-plaque', y: 26, kind: 'overlookPlaque', x0: 41.2, x1: 42.4, z0: 104.2, z1: 104.6, height: 1.02, front: 'north', solid: true },
] as const

for (const f of daimaruMidFixtures) {
  if (f.solid === false) continue
  g.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// ----------------------------------------------------------------------------
// 6. Camera Ceilings (6F / 7F / 8F; 6F passes 6F->7F ramps, 7F passes 7F->8F!)
// ----------------------------------------------------------------------------

function rectOutline(b: Bounds2D): Point[] {
  return [
    [b.x0, b.z0],
    [b.x1, b.z0],
    [b.x1, b.z1],
    [b.x0, b.z1],
  ]
}

export const daimaruMidCameraCeilings: readonly DaimaruMidCameraCeiling[] = [
  // 6F (y = 18, clear = 3.45, top = 22.0)
  {
    id: 'daimaru6fMainCeiling',
    y: 18,
    clear: DAIMARU_MID_CEILINGS[18].cameraClear,
    top: DAIMARU_MID_CEILINGS[18].cameraTop,
    outline: rectOutline(DAIMARU_MID_MAIN_RECT),
    ramps: daimaruMid6to7Ramps,
  },
  {
    id: 'daimaru6fTokiThresholdCeiling',
    y: 18,
    clear: DAIMARU_MID_CEILINGS[18].cameraClear,
    top: DAIMARU_MID_CEILINGS[18].cameraTop,
    outline: rectOutline(DAIMARU_6F_TOKI_THRESHOLD),
    ramps: [],
  },
  {
    id: 'daimaru6fSouthBayCeiling',
    y: 18,
    clear: DAIMARU_MID_CEILINGS[18].cameraClear,
    top: DAIMARU_MID_CEILINGS[18].cameraTop,
    outline: rectOutline(DAIMARU_MID_SOUTH_BAY),
    ramps: [],
  },
  {
    id: 'daimaru6fSwCafeCeiling',
    y: 18,
    clear: DAIMARU_MID_CEILINGS[18].cameraClear,
    top: DAIMARU_MID_CEILINGS[18].cameraTop,
    outline: rectOutline(DAIMARU_MID_SW_CAFE_ALCOVE),
    ramps: [],
  },
  {
    id: 'daimaru6fSeWingCeiling',
    y: 18,
    clear: DAIMARU_MID_CEILINGS[18].cameraClear,
    top: DAIMARU_MID_CEILINGS[18].cameraTop,
    outline: rectOutline(DAIMARU_MID_SE_STEPPED_WING),
    ramps: [],
  },
  {
    id: 'daimaru6fSeCurvedCeiling',
    y: 18,
    clear: DAIMARU_MID_CEILINGS[18].cameraClear,
    top: DAIMARU_MID_CEILINGS[18].cameraTop,
    outline: [...DAIMARU_MID_SE_CURVED_POLY],
    ramps: [],
  },

  // 7F (y = 22, clear = 3.45, top = 26.0)
  {
    id: 'daimaru7fMainCeiling',
    y: 22,
    clear: DAIMARU_MID_CEILINGS[22].cameraClear,
    top: DAIMARU_MID_CEILINGS[22].cameraTop,
    outline: rectOutline(DAIMARU_MID_MAIN_RECT),
    ramps: daimaruMid7to8Ramps,
  },
  {
    id: 'daimaru7fSouthBayCeiling',
    y: 22,
    clear: DAIMARU_MID_CEILINGS[22].cameraClear,
    top: DAIMARU_MID_CEILINGS[22].cameraTop,
    outline: rectOutline(DAIMARU_MID_SOUTH_BAY),
    ramps: [],
  },
  {
    id: 'daimaru7fSwCafeCeiling',
    y: 22,
    clear: DAIMARU_MID_CEILINGS[22].cameraClear,
    top: DAIMARU_MID_CEILINGS[22].cameraTop,
    outline: rectOutline(DAIMARU_MID_SW_CAFE_ALCOVE),
    ramps: [],
  },
  {
    id: 'daimaru7fSeWingCeiling',
    y: 22,
    clear: DAIMARU_MID_CEILINGS[22].cameraClear,
    top: DAIMARU_MID_CEILINGS[22].cameraTop,
    outline: rectOutline(DAIMARU_MID_SE_STEPPED_WING),
    ramps: [],
  },
  {
    id: 'daimaru7fSeCurvedCeiling',
    y: 22,
    clear: DAIMARU_MID_CEILINGS[22].cameraClear,
    top: DAIMARU_MID_CEILINGS[22].cameraTop,
    outline: [...DAIMARU_MID_SE_CURVED_POLY],
    ramps: [],
  },

  // 8F (y = 26, clear = 3.48, top = 30.0, ramps: [])
  {
    id: 'daimaru8fMainCeiling',
    y: 26,
    clear: DAIMARU_MID_CEILINGS[26].cameraClear,
    top: DAIMARU_MID_CEILINGS[26].cameraTop,
    outline: rectOutline(DAIMARU_MID_MAIN_RECT),
    ramps: [],
  },
  {
    id: 'daimaru8fSouthBayCeiling',
    y: 26,
    clear: DAIMARU_MID_CEILINGS[26].cameraClear,
    top: DAIMARU_MID_CEILINGS[26].cameraTop,
    outline: rectOutline(DAIMARU_MID_SOUTH_BAY),
    ramps: [],
  },
  {
    id: 'daimaru8fSwCafeCeiling',
    y: 26,
    clear: DAIMARU_MID_CEILINGS[26].cameraClear,
    top: DAIMARU_MID_CEILINGS[26].cameraTop,
    outline: rectOutline(DAIMARU_MID_SW_CAFE_ALCOVE),
    ramps: [],
  },
  {
    id: 'daimaru8fSeWingCeiling',
    y: 26,
    clear: DAIMARU_MID_CEILINGS[26].cameraClear,
    top: DAIMARU_MID_CEILINGS[26].cameraTop,
    outline: rectOutline(DAIMARU_MID_SE_STEPPED_WING),
    ramps: [],
  },
  {
    id: 'daimaru8fSeCurvedCeiling',
    y: 26,
    clear: DAIMARU_MID_CEILINGS[26].cameraClear,
    top: DAIMARU_MID_CEILINGS[26].cameraTop,
    outline: [...DAIMARU_MID_SE_CURVED_POLY],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 7. Four Concise Searchable Landmark Pins (ZERO CJK in English copy!)
// ----------------------------------------------------------------------------

g.pin(
  DAIMARU_6F_Y,
  -14.0,
  86.6,
  'daimaruExpo6f',
  'mall',
  '大丸梅田店 6F EXPO 2025・HARBS / 联络口',
  'Daimaru Umeda 6F EXPO 2025 · HARBS · Toki Link',
  '6F EXPO 2025・ハーブス / 時空の広場連絡口',
  '与 JR 五层时空广场平层直通的大丸梅田店六层，汇聚 EXPO 2025 官方商店、TOP TOY 潮玩展岛、都市女装专柜以及西南角经典鲜果蛋糕咖啡馆 HARBS。',
  'At-grade 6F sales floor linked directly to 5F Toki-no-Hiroba Plaza, featuring the EXPO 2025 Official Store, TOP TOY showcase, ladies’ fashion boutiques and the southwest HARBS fresh-cake cafe.',
)

g.pin(
  DAIMARU_7F_Y,
  32.4,
  79.0,
  'daimaruArtGallery7f',
  'mall',
  '大丸梅田店 7F 美术画廊・mofusand・可可三巴卡',
  'Daimaru Umeda 7F Art Gallery · mofusand · Cacao Sampaka',
  '7F アートギャラリー・mofusand・カカオサンパカ',
  '大丸梅田店七层艺术与礼赠楼层，拥有东北侧开放式美术画廊、东扶梯北侧 mofusand 主题快闪岛、名品手袋童装区、育婴室与西南角西班牙皇室巧克力咖啡馆。',
  'Art, luxury handbags and family floor on Daimaru Umeda 7F, anchoring Art Gallery Umeda, the mofusand pop-up, kids and gift salons, Baby Salon and the southwest Cacao Sampaka chocolateria.',
)

g.pin(
  DAIMARU_8F_Y,
  15.0,
  86.6,
  'daimaruMensGolf8f',
  'mall',
  '大丸梅田店 8F 男士・高尔夫・兰馆咖啡',
  "Daimaru Umeda 8F Men's · Golf · Coffee Salon Rankan",
  '8F メンズ・ゴルフ・コーヒーサロン 蘭館',
  '以温润浅橡木地板与深海蓝门楣打造的八层绅士与运动户外空间，集结高尔夫名店、潮流男装箱包鞋履区与西南角经典复古吃茶店兰馆咖啡。',
  'Timber-and-navy 8F men’s fashion, golf, outdoor and luggage hall featuring Japanese and international brands alongside the classic southwest kissaten Coffee Salon Rankan.',
)

g.pin(
  DAIMARU_8F_Y,
  49.5,
  111.5,
  'daimaruSeOverlook8f',
  'view',
  '大丸梅田店 8F 东南全景展望廊 / 御堂筋景观',
  'Daimaru Umeda 8F SE Panoramic Overlook · Midosuji View',
  '8F 南東パノラマ展望廊 / 御堂筋ビュー',
  '大丸梅田店八层东南弧形落地玻璃全景展望长廊，视野开阔无遮挡，可临窗远眺御堂筋大街与阪神百货店梅田总店的都市街景。',
  'Unobstructed wrap-around curved-glass viewing gallery on Daimaru Umeda 8F overlooking Midosuji Boulevard and Hanshin Department Store.',
)

// ----------------------------------------------------------------------------
// 8. Pedestrian Circulation Lanes (Strictly Clear of Shops, Wells & Lifts!)
// ----------------------------------------------------------------------------

for (const y of DAIMARU_MID_FLOORS) {
  // North E-W Grand Corridor (z = 70.0, strictly south of North Row z1=68.4 & north of TOP TOY/mofusand/adidas z0=71.8)
  g.lane(y, -50.0, 70.0, 46.0, 70.0, 12)
  // Central N-S Welcome Boulevard (x = 0.0, straight from 6F Toki portal z=62.5 to z=96.5!)
  g.lane(y, 0.0, y === 18 ? 62.5 : 70.0, 0.0, 96.5, 9)
  // South-Central E-W Promenade (z = 96.8, spanning SW Cafe approach past South Esc & East Lift to SE Overlook!)
  g.lane(y, -52.0, 96.8, 43.8, 96.8, 12)
  // West N-S Gallery straight into SW Flagship Cafe Alcove (x = -48.0, z = 70.0..104.5)
  g.lane(y, -48.0, 70.0, -48.0, 104.5, 7)
  // East N-S Gallery past East Lift (#7-10) straight into SE Curved Glass Overlook (x = 43.8, z = 86.0..112.0)
  g.lane(y, 43.8, 86.0, 43.8, 112.0, 7)
  // South-East Wing to Curved Glass Overlook Promenade (z = 109.5, x = 18.0..51.0)
  g.lane(y, 18.0, 109.5, 51.0, 109.5, 6)
  // South-West Expansion Promenade (z = 104.8, x = -46.0..-21.5, clear of South Ext Lift shaft!)
  g.lane(y, -46.0, 104.8, -21.5, 104.8, 5)
}

// ----------------------------------------------------------------------------
// 9. Store Staff (Strictly Inside Counter/Shop Colliders) & Meeting Points
// ----------------------------------------------------------------------------

export const daimaruMidStaff: readonly DaimaruMidStaffSpec[] = [
  // 6F Staff (inside EXPO 2025 back counter, TOP TOY island, HARBS vitrine & boutiques)
  { x: -19.5, y: 18, z: 94.7, yaw: pi, role: 'retail' },
  { x: 24.9, y: 18, z: 73.7, yaw: pi, role: 'retail' },
  { x: -52.7, y: 18, z: 106.62, yaw: pi, role: 'food' },
  { x: 24.7, y: 18, z: 85.9, yaw: pi, role: 'retail' },
  { x: -35.1, y: 18, z: 66.1, yaw: 0, role: 'retail' },
  { x: 44.8, y: 18, z: 66.1, yaw: 0, role: 'retail' },

  // 7F Staff (inside Art Gallery cabinet, mofusand island, Cacao Sampaka counter, COACH, Longchamp)
  { x: 39.2, y: 22, z: 72.54, yaw: 0, role: 'retail' },
  { x: 24.9, y: 22, z: 73.7, yaw: pi, role: 'retail' },
  { x: -53.9, y: 22, z: 106.12, yaw: pi, role: 'food' },
  { x: -12.0, y: 22, z: 77.2, yaw: 0, role: 'retail' },
  { x: -12.0, y: 22, z: 91.5, yaw: pi, role: 'retail' },
  { x: 53.3, y: 22, z: 78.0, yaw: -halfPi, role: 'retail' },

  // 8F Staff (inside adidas Golf, New Balance Golf, PEARLY GATES, Porter, Coffee Salon Rankan counter)
  { x: 24.5, y: 26, z: 73.6, yaw: pi, role: 'retail' },
  { x: 24.7, y: 26, z: 85.9, yaw: pi, role: 'retail' },
  { x: 44.8, y: 26, z: 66.1, yaw: 0, role: 'retail' },
  { x: -12.0, y: 26, z: 77.2, yaw: 0, role: 'retail' },
  { x: -52.4, y: 26, z: 106.96, yaw: pi, role: 'food' },
  { x: -39.5, y: 26, z: 108.9, yaw: pi, role: 'retail' },
] as const

export const daimaruMidMeetingPoints: readonly Spawn[] = [
  // 6F: Toki welcome vestibule, EXPO 2025 forecourt, TOP TOY view, HARBS entrance & SE glass lounge
  { x: 0.0, y: 18, z: 66.2, yaw: 0 },
  { x: -19.5, y: 18, z: 86.8, yaw: 0 },
  { x: 16.0, y: 18, z: 73.7, yaw: halfPi },
  { x: -56.2, y: 18, z: 103.0, yaw: 0 },
  { x: 49.0, y: 18, z: 111.0, yaw: 0.6 },

  // 7F: Art Gallery Umeda portal, mofusand corridor, Cacao Sampaka approach, Central luxury bags & SE lounge
  { x: 32.5, y: 22, z: 79.0, yaw: halfPi },
  { x: 16.0, y: 22, z: 73.7, yaw: halfPi },
  { x: -56.0, y: 22, z: 103.0, yaw: 0 },
  { x: 0.0, y: 22, z: 88.0, yaw: -halfPi },
  { x: 49.0, y: 22, z: 111.0, yaw: 0.6 },

  // 8F: Golf corridor, Men's central hall, Coffee Salon Rankan arch & SE Curved Glass Panoramic Overlook
  { x: 32.0, y: 26, z: 86.8, yaw: -halfPi },
  { x: 0.0, y: 26, z: 88.0, yaw: halfPi },
  { x: -56.5, y: 26, z: 102.6, yaw: 0 },
  { x: 49.5, y: 26, z: 111.5, yaw: 0.72 },
  { x: 54.0, y: 26, z: 102.0, yaw: 1.2 },
] as const

// ----------------------------------------------------------------------------
// 10. Canonical Export Aliases
// ----------------------------------------------------------------------------

export const daimaruMidAreas: readonly Area[] = daimaruMidPlan.areas
export const daimaruMidObstacles: readonly Rect[] = daimaruMidPlan.fixtures
export const daimaruMidLanes: readonly Lane[] = daimaruMidPlan.lanes
export const daimaruMidPlaces: readonly Place[] = daimaruMidPlan.pins
