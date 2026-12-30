import type { Area, Lane, Place, Point, Ramp, Rect, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

// ============================================================================
// Phase 3 — Daimaru Umeda 1F–2F Interior Completions (Protecting Hotel Granvia),
// Full 3F (y = 12, 6.0 m International Luxury Boutiques, Fine Jewelry & Tax-Free)
// & 5 Paired 1F–3F Escalator Flights.
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// runnable under Node --experimental-strip-types).
//
// Verified 2026-12-15 reality (official Daimaru Umeda 1F–3F maps & 2026 photos):
//   - 1F (y = 0): Strictly East of x = -33.5 (100% clear of Hotel Granvia foyer
//     [-60.0,-31.1]x[76.0,104.0], granvia1fLockers, south.test.mjs corridors,
//     existing daimaruRows/watchIslands/lifts & East/West B1->1F escalators).
//   - 2F (y = 6): Freestanding luxury beauty islands (CHANEL, YSL BEAUTY, SK-II,
//     Clé de Peau Beauté, Dior, LANCÔME) + overhead canopies over beautyIslands
//     + SW STARBUCKS COFFEE brushed-stainless/oak terrace lounge (strictly north
//     of z = 111.0 to protect the 2F outdoor deck walk z = 113.6..116.6).
//   - 3F (y = 12, 6.0 m slab-to-slab up to 6F y = 18; ceil underside y = 17.14,
//     top 17.24, cameraCeiling clear = 4.92, top = 18.0):
//       * Main Floor:           [-63.8, +51.4] x [74.5, 103.4]
//       * South Expansion Wing: [-48.4, +19.2] x [103.4, 111.4]
//       * East North-Vestibule: [+6.0,  +51.4] x [56.8, 74.5]  (joins JR Bridge +6.0)
//       * West North-Vestibule: [-58.0, -12.0] x [56.8, 74.5]  (joins JR Bridge -12.0)
//       * Central [-12.2, +6.2] x [56.8, 74.5] remains 100% untouched (JR 3F Bridge).
//   - All walkable slabs use style: 'gallery'.
// ============================================================================

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type DaimaruFaceDir = 'north' | 'south' | 'east' | 'west'

export type DaimaruLowEscalatorSpec = {
  readonly id: 'west1to2' | 'east1to2' | 'east2to3' | 'west2to3' | 'cent2to3'
  readonly fromY: 0 | 6
  readonly toY: 6 | 12
  readonly fromFloor: '1F' | '2F'
  readonly toFloor: '2F' | '3F'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly rise: number
  readonly upperSignOffset?: number
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export type Daimaru1fFeatureKind =
  | 'rolexPortal'
  | 'infoDesk'
  | 'accessoriesIsland'
  | 'umbrellaIsland'
  | 'omegaPortal'

export type Daimaru1fFeatureSpec = {
  readonly id: string
  readonly kind: Daimaru1fFeatureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly title: string
  readonly jp: string
  readonly sub: string
  readonly front: DaimaruFaceDir
}

export type Daimaru2fCounterTheme = 'blackGloss' | 'ivoryChampagne'

export type Daimaru2fCounterSpec = {
  readonly id: string
  readonly brand: string
  readonly jp: string
  readonly sub: string
  readonly theme: Daimaru2fCounterTheme
  readonly accent: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: DaimaruFaceDir
}

export type Daimaru2fCanopySpec = {
  readonly id: string
  readonly brand: string
  readonly sub: string
  readonly theme: Daimaru2fCounterTheme
  readonly accent: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
}

export type Daimaru2fStarbucksPropSpec = {
  readonly id: string
  readonly kind: 'bistroSet' | 'menuPodium' | 'chalkboard' | 'portalJamb'
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
}

export type Daimaru3fShopTheme =
  | 'royalAsscher'
  | 'starJewelry'
  | 'tasaki'
  | 'swarovski'
  | 'ponteVecchio'
  | 'gucci'
  | 'prada'
  | 'miuMiu'
  | 'bottegaVeneta'
  | 'burberry'
  | 'loewe'
  | 'diesel'
  | 'balenciaga'
  | 'coach'
  | 'mcm'
  | 'agete'
  | 'taxFree'

export type Daimaru3fShopSpec = {
  readonly id: string
  readonly name: string
  readonly jp: string
  readonly sub: string
  readonly theme: Daimaru3fShopTheme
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
  readonly walkIn?: boolean
}

export type Daimaru3fFixtureKind =
  | 'starJewelryVitrine'
  | 'royalAsscherVitrine'
  | 'taxFreeKiosk'
  | 'loungeBench'
  | 'courtPlanterBench'
  | 'column'
  | 'guideMonolith'
  | 'portalJamb'
  | 'perimeterWall'
  | 'windowSill'

export type Daimaru3fFixtureSpec = {
  readonly id: string
  readonly kind: Daimaru3fFixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front?: DaimaruFaceDir
  readonly solid?: boolean
}

export type Daimaru3fPortalSpec = {
  readonly id: 'jrBridgeEast3f' | 'jrBridgeWest3f'
  readonly x: number
  readonly z0: number
  readonly z1: number
  readonly outwardNormalX: -1 | 1
}

export type DaimaruLowCameraCeiling = {
  readonly id: string
  readonly y: 12
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type DaimaruLowStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

// ----------------------------------------------------------------------------
// 1. Floor Elevations, Strict Ceiling Heights & Protected Exclusion Zones
// ----------------------------------------------------------------------------

export const DAIMARU_1F_Y = 0
export const DAIMARU_2F_Y = 6
export const DAIMARU_3F_Y = 12

// 3F is 6.0 m slab-to-slab up to 6F (y = 18.0):
// ceiling underside y = 17.14 (5.14 m clear), top y = 17.24, camera clear = 4.92
export const DAIMARU_3F_CEIL_Y = 17.14
export const DAIMARU_3F_CEIL_TOP_Y = 17.24
export const DAIMARU_3F_CAMERA_CLEAR = 4.92
export const DAIMARU_3F_CAMERA_TOP = 18.0

// Exact 1F Hotel Granvia protection limit: all Phase 3 1F additions stay > -33.5
export const DAIMARU_1F_GRANVIA_MIN_X = -33.5

// Exact 3F walkable footprint rectangles (zero exterior protrusion; central
// [-12.2, +6.2] x [56.8, 74.5] stays completely untouched for JR 3F Bridge).
export const DAIMARU_3F_ENVELOPES: readonly Bounds2D[] = [
  // Main 3F floor
  { x0: -63.8, x1: 51.4, z0: 74.5, z1: 103.4 },
  // South Expansion Wing (unlocked by southElevation.ts i===0 hollowing)
  { x0: -48.4, x1: 19.2, z0: 103.4, z1: 111.4 },
  // East North-Vestibule (joining opened JR 3F Bridge East portal at x = +6.0)
  { x0: 6.0, x1: 51.4, z0: 56.8, z1: 74.5 },
  // West North-Vestibule (joining opened JR 3F Bridge West portal at x = -12.0)
  { x0: -58.0, x1: -12.0, z0: 56.8, z1: 74.5 },
] as const

// Seamless 0.08 m threshold strips strictly inside the two 5.0 m JR Bridge portals
// so polyclip merges our 3F vestibules cleanly with publicDeck [-12, 6] x [-59, 62].
export const DAIMARU_3F_BRIDGE_THRESHOLDS: readonly Bounds2D[] = [
  { x0: 5.92, x1: 6.08, z0: 56.8, z1: 61.5 },
  { x0: -12.08, x1: -11.92, z0: 56.8, z1: 61.5 },
] as const

// Protected Phase 3 lift shafts & landing aprons (owned by osc3-south-lifts-shell)
export const DAIMARU_3F_LIFT_ZONES = {
  eastShaft: { x0: 46.0, x1: 48.4, z0: 93.8, z1: 96.2 } as Bounds2D,
  eastApron: { x0: 43.1, x1: 46.0, z0: 93.4, z1: 96.6 } as Bounds2D,
  southExtShaft: { x0: -19.55, x1: -17.35, z0: 104.07, z1: 106.43 } as Bounds2D,
  southExtApron: { x0: -20.0, x1: -16.9, z0: 101.2, z1: 104.07 } as Bounds2D,
  shuttle34Shaft: { x0: -5.4, x1: -3.0, z0: 96.3, z1: 98.7 } as Bounds2D,
  shuttle34Apron: { x0: -5.8, x1: -2.6, z0: 93.4, z1: 96.3 } as Bounds2D,
} as const

// Reserved Phase 4 3F->6F escalator headroom & floor zones (100% open!)
export const daimaru3fFutureEscZones: readonly (Bounds2D & { readonly id: string })[] = [
  { id: 'futureEast3to6', x0: 18.0, x1: 30.0, z0: 76.8, z1: 80.8 },
  { id: 'futureSouth3to6', x0: -16.0, x1: -3.0, z0: 98.8, z1: 103.0 },
  { id: 'futureWest3to6', x0: -37.0, x1: -25.0, z0: 81.8, z1: 86.0 },
] as const

// Twin JR南北連絡橋口 welcome portals (5.0 m clear openings off JR 3F Bridge)
export const daimaru3fPortals: readonly Daimaru3fPortalSpec[] = [
  { id: 'jrBridgeEast3f', x: 6.24, z0: 56.8, z1: 61.5, outwardNormalX: -1 },
  { id: 'jrBridgeWest3f', x: -12.24, z0: 56.8, z1: 61.5, outwardNormalX: 1 },
] as const

// ----------------------------------------------------------------------------
// 2. Paired 1F–3F Escalator Flights
// ----------------------------------------------------------------------------

export const daimaruLowEscalators: readonly DaimaruLowEscalatorSpec[] = [
  {
    id: 'west1to2',
    fromY: 0,
    toY: 6,
    fromFloor: '1F',
    toFloor: '2F',
    from: [-18.5, 84.0],
    to: [-8.5, 84.0],
    w: 1.35,
    rise: 6,
    upJp: '化粧品・カフェ',
    upEn: 'Cosmetics · Cafe',
    downJp: '婦人洋品・時計・中央コンコース',
    downEn: 'Accessories · Watches · Concourse',
  },
  {
    // The Dec 1 and Nov 17 plans are east-up. Fit the east bank north
    // of the watch aisle; the return on 2F clears the cosmetics frontage.
    id: 'east1to2',
    fromY: 0,
    toY: 6,
    fromFloor: '1F',
    toFloor: '2F',
    from: [10.05, 76.0],
    to: [19.55, 76.0],
    w: 1.35,
    rise: 6,
    upperSignOffset: -1, // Over the well, not against the 2F cosmetics frontage.
    upJp: '化粧品・カフェ',
    upEn: 'Cosmetics · Cafe',
    downJp: '婦人洋品・時計・中央コンコース',
    downEn: 'Accessories · Watches · Concourse',
  },
  {
    id: 'east2to3',
    fromY: 6,
    toY: 12,
    fromFloor: '2F',
    toFloor: '3F',
    from: [29.2, 83.6],
    to: [18.4, 83.6],
    w: 1.45,
    rise: 6,
    upJp: 'ジュエリー・免税カウンター',
    upEn: 'Fine Jewelry · Tax-Free',
    downJp: '化粧品・スターバックス',
    downEn: 'Cosmetics · Cafe',
  },
  {
    id: 'west2to3',
    fromY: 6,
    toY: 12,
    fromFloor: '2F',
    toFloor: '3F',
    from: [-26.0, 84.0],
    to: [-36.5, 84.0],
    w: 1.35,
    rise: 6,
    upJp: 'インターナショナルブティック',
    upEn: 'International Boutiques',
    downJp: '化粧品・スターバックス',
    downEn: 'Cosmetics · Cafe',
  },
  {
    id: 'cent2to3',
    fromY: 6,
    toY: 12,
    fromFloor: '2F',
    toFloor: '3F',
    from: [-11.5, 91.8],
    to: [-1.5, 91.8],
    w: 1.45,
    rise: 6,
    upJp: 'ブティック・JR南北連絡橋口',
    upEn: 'Boutiques · JR Bridge Exit',
    downJp: '化粧品・中央コンコース',
    downEn: 'Cosmetics · Central Concourse',
  },
] as const

export function escalatorWellBox(e: DaimaruLowEscalatorSpec, pad = 0): Bounds2D {
  return {
    x0: Math.min(e.from[0], e.to[0]) - pad,
    x1: Math.max(e.from[0], e.to[0]) + pad,
    z0: Math.min(e.from[1], e.to[1]) - e.w - pad,
    z1: Math.max(e.from[1], e.to[1]) + e.w + pad,
  }
}

export function subtractRects(rects: readonly Bounds2D[], holes: readonly Bounds2D[]): Bounds2D[] {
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
// 3. Floorplan Registration: Paired Escalators + Cleanly Split 3F Gallery Slabs
// ----------------------------------------------------------------------------

export const daimaruLowPlan = floorplan()
const g = daimaruLowPlan.at()
const pi = Math.PI
const halfPi = pi / 2

for (const e of daimaruLowEscalators) {
  g.stairs(e.fromY, e.from[0], e.from[1], e.to[0], e.to[1], e.w, 'pair', e.rise)
}
export const daimaruLowRamps: readonly Ramp[] = daimaruLowPlan.ramps

// Split 3F walkable floor slabs cleanly around the three 2F->3F escalator wells
export const daimaruLowFloor3Slabs: readonly Bounds2D[] = subtractRects(
  DAIMARU_3F_ENVELOPES,
  daimaruLowEscalators.filter((e) => e.toY === 12).map((e) => escalatorWellBox(e, 0)),
)

for (const r of daimaruLowFloor3Slabs) {
  g.floor(DAIMARU_3F_Y, r.x0, r.z0, r.x1, r.z1, 'gallery')
}
for (const t of DAIMARU_3F_BRIDGE_THRESHOLDS) {
  g.floor(DAIMARU_3F_Y, t.x0, t.z0, t.x1, t.z1, 'gallery')
}

// ----------------------------------------------------------------------------
// 4. 1F (y = 0) Daimaru Interior Polish — Strictly East of x = -33.5
//    Preserves Hotel Granvia foyer, granvia1fLockers, existing daimaruRows,
//    watchIslands, lifts, East/West B1->1F escalators & all south.test.mjs lanes.
// ----------------------------------------------------------------------------

// Existing southGateLayout.ts arcPillars strictly east of x = -33.5 (receive
// Art-Deco vertical frosted-glass wall sconces matching 1f_daimaru_west_omega_concourse_2023.jpg)
export const daimaru1fSconcePillars: readonly (readonly [number, number])[] = [
  [-18.47, 71.8],
  [5.28, 71.8],
  [-18.47, 91.66],
  [5.28, 91.66],
  [43.68, 91.66],
  [50.73, 71.8],
] as const

export const daimaru1fFeatures: readonly Daimaru1fFeatureSpec[] = [
  // East ROLEX architectural travertine portal, dark-bronze louvered frieze & glowing emerald vitrines
  // Flush 0.04 m proud of Row 0 south face (z = 72.80), clearing z = 79.0 lane by 5.46 m
  {
    id: '1f-rolex-portal',
    kind: 'rolexPortal',
    x0: 20.4,
    x1: 40.0,
    z0: 72.84,
    z1: 73.54,
    height: 4.54,
    title: 'ROLEX',
    jp: 'ロレックス ブティック 大丸梅田',
    sub: 'OFFICIAL ROLEX RETAILER',
    front: 'south',
  },
  // Central-East ? Information, Stroller Rental & AED Concierge Desk + Bilingual Floor Guide
  // Clears x=-5.76 lane (7.3 m), x=8.7 lane (3.1 m), southLocalLift (3.1 m), z=79 lane (4.4 m)
  {
    id: '1f-info-desk',
    kind: 'infoDesk',
    x0: 1.6,
    x1: 5.6,
    z0: 83.4,
    z1: 85.2,
    height: 2.08,
    title: 'INFORMATION',
    jp: 'ご案内所 ・ AED',
    sub: 'CONCIERGE · FLOOR GUIDE · AED',
    front: 'north',
  },
  // East Ladies' Accessories, Handbags & Event Space Gallery Island
  // Clears East_B1_1F (x1=25.77 -> 4.8 m), watchIslands (z1=84.11 -> 2.9 m), Row 1/Row 2 (>= 3.0 m)
  {
    id: '1f-east-accessories',
    kind: 'accessoriesIsland',
    x0: 30.6,
    x1: 37.8,
    z0: 87.0,
    z1: 89.0,
    height: 1.54,
    title: 'ACCESSORIES & HANDBAGS',
    jp: '婦人洋品・ハンドバッグ',
    sub: 'EVENT SPACE · LADIES ACCESSORIES',
    front: 'north',
  },
  // South-East Umbrellas, Silk Scarves & Hats Showcase + Cashier Island
  // Clears Row 2 (x1=32.60 -> 1.2 m), South Door (x0=37.64 -> 0.84 m), East Lift apron (6.3 m)
  {
    id: '1f-east-umbrellas',
    kind: 'umbrellaIsland',
    x0: 33.8,
    x1: 36.8,
    z0: 93.6,
    z1: 98.0,
    height: 1.48,
    title: 'PARASOLS & SCARVES',
    jp: 'かさ・パラソル・ハンカチ',
    sub: 'UMBRELLAS · HATS · REGISTER',
    front: 'east',
  },
  // Subtle OMEGA brass-framed showcase portal & zebrawood vitrines strictly east of x = -33.5
  // Flush 0.04 m proud of Row 4 north face (z = 91.94), clearing West_B1_1F (z1=89.60) by 1.90 m
  {
    id: '1f-omega-portal',
    kind: 'omegaPortal',
    x0: -31.0,
    x1: -19.6,
    z0: 91.48,
    z1: 91.9,
    height: 4.56,
    title: 'OMEGA',
    jp: 'オメガ ブティック 大丸梅田',
    sub: 'SWISS WATCHMAKING SINCE 1848',
    front: 'north',
  },
] as const

for (const f of daimaru1fFeatures) {
  g.block(
    DAIMARU_1F_Y,
    (f.x0 + f.x1) / 2,
    (f.z0 + f.z1) / 2,
    f.x1 - f.x0,
    f.z1 - f.z0,
    0,
    f.height,
  )
}

// ----------------------------------------------------------------------------
// 5. 2F (y = 6) Cosmetics Grand Hall Completions & SW Starbucks Terrace Lounge
//    Strictly clear of existing daimaruRows, beautyIslands, lifts, escalators,
//    z = 86.3..87.0 E-W lane, x = 1.0 N-S lane & z >= 111.0 2F deck walk.
// ----------------------------------------------------------------------------

export const daimaru2fCounters: readonly Daimaru2fCounterSpec[] = [
  // Monochrome black-gloss CHANEL island (Central-East Cosmetics Court)
  {
    id: '2f-chanel',
    brand: 'CHANEL',
    jp: 'シャネル',
    sub: 'FRAGRANCE & BEAUTY',
    theme: 'blackGloss',
    accent: '#f5f2ec',
    x0: 11.4,
    x1: 17.6,
    z0: 89.4,
    z1: 91.5,
    height: 1.42,
    front: 'north',
  },
  // Monochrome black-gloss & gold YSL BEAUTY island (Far-West Cosmetics Court)
  {
    id: '2f-ysl',
    brand: 'YSL BEAUTY',
    jp: 'イヴ・サンローラン・ボーテ',
    sub: 'COUTURE MAKEUP · FRAGRANCE',
    theme: 'blackGloss',
    accent: '#d8b46e',
    x0: -53.0,
    x1: -46.8,
    z0: 90.1,
    z1: 92.1,
    height: 1.42,
    front: 'north',
  },
  // Ivory-champagne & crimson SK-II island (North-West Beauty Gallery)
  {
    id: '2f-skii',
    brand: 'SK-II',
    jp: 'エスケーツー',
    sub: 'PITERA SKINCARE SALON',
    theme: 'ivoryChampagne',
    accent: '#9c1c30',
    x0: -39.4,
    x1: -33.0,
    z0: 65.2,
    z1: 67.4,
    height: 1.42,
    front: 'south',
  },
  // Ivory-champagne & gold Clé de Peau Beauté island (North-West Beauty Gallery)
  {
    id: '2f-cledepeau',
    brand: 'Clé de Peau Beauté',
    jp: 'クレ・ド・ポー ボーテ',
    sub: 'RADIANCE SKINCARE · MAKEUP',
    theme: 'ivoryChampagne',
    accent: '#c8a664',
    x0: -29.4,
    x1: -23.0,
    z0: 65.2,
    z1: 67.4,
    height: 1.42,
    front: 'south',
  },
  // Monochrome black-gloss & silver Dior island (North-East Beauty Gallery)
  {
    id: '2f-dior-north',
    brand: 'Dior',
    jp: 'ディオール ビューティー',
    sub: 'PARFUMS CHRISTIAN DIOR',
    theme: 'blackGloss',
    accent: '#d8dce2',
    x0: 31.2,
    x1: 37.8,
    z0: 64.0,
    z1: 66.0,
    height: 1.42,
    front: 'south',
  },
  // Ivory-champagne & rose-gold LANCÔME island (Central-South Cosmetics Court)
  {
    id: '2f-lancome',
    brand: 'LANCÔME',
    jp: 'ランコム',
    sub: 'PARIS · SKINCARE & PERFUME',
    theme: 'ivoryChampagne',
    accent: '#c88c94',
    x0: -11.4,
    x1: -7.6,
    z0: 98.2,
    z1: 100.4,
    height: 1.42,
    front: 'north',
  },
] as const

// Overhead floating canopies suspended cleanly above the 5 existing southGateLayout.ts beautyIslands
export const daimaru2fCanopies: readonly Daimaru2fCanopySpec[] = [
  { id: '2f-canopy-rmk', brand: 'RMK', sub: 'TOKYO MAKEUP', theme: 'blackGloss', accent: '#dfe3e8', x: -27.13, z: 91.12, w: 6.4, d: 1.6 },
  { id: '2f-canopy-shiseido', brand: 'SHISEIDO', sub: 'GINZA TOKYO', theme: 'ivoryChampagne', accent: '#b81c30', x: -40.13, z: 91.12, w: 6.4, d: 1.6 },
  { id: '2f-canopy-dior', brand: 'Dior', sub: 'BEAUTÉ', theme: 'blackGloss', accent: '#e2e5ea', x: 23.41, z: 90.3, w: 6.4, d: 1.6 },
  { id: '2f-canopy-nars', brand: 'NARS', sub: 'MODERN AUDACIOUS BEAUTY', theme: 'blackGloss', accent: '#ffffff', x: 37.17, z: 90.3, w: 6.4, d: 1.6 },
  { id: '2f-canopy-east', brand: 'COSMETICS', sub: '2F 化粧品フロア · BEAUTY HALL', theme: 'ivoryChampagne', accent: '#c9a66b', x: 46.71, z: 90.3, w: 6.2, d: 1.6 },
] as const

// 2F Cosmetics bilingual floor guide monolith (East-Center, strictly clear of pillars & lanes)
export const daimaru2fGuideMonolith: Bounds2D & { readonly height: number } = {
  x0: 7.4,
  x1: 8.2,
  z0: 92.0,
  z1: 92.4,
  height: 2.08,
}

// SW STARBUCKS COFFEE brushed-stainless portal & grounded terrace cafe furniture
// Strictly inside z ∈ [104.12, 109.20] (north of z = 111.0, > 4.4 m clear of 2F outdoor deck walk!)
export const daimaru2fStarbucksProps: readonly Daimaru2fStarbucksPropSpec[] = [
  // Brushed-stainless portal flanking jambs proud of Row 9 (z = 104.10)
  { id: '2f-sbux-jamb-w', kind: 'portalJamb', x0: -54.5, x1: -53.95, z0: 104.12, z1: 104.42, height: 4.42 },
  { id: '2f-sbux-jamb-e', kind: 'portalJamb', x0: -49.65, x1: -49.1, z0: 104.12, z1: 104.42, height: 4.42 },
  // Black menu podium stand & A-frame chalkboard easel (2f_daimaru_sw_starbucks_deck_2023.jpg)
  { id: '2f-sbux-podium', kind: 'menuPodium', x0: -56.7, x1: -56.1, z0: 105.9, z1: 106.45, height: 1.24 },
  { id: '2f-sbux-chalkboard', kind: 'chalkboard', x0: -55.15, x1: -54.5, z0: 105.85, z1: 106.45, height: 1.16 },
  // Three grounded bistro table + twin chair clusters overlooking 2F deck
  { id: '2f-sbux-bistro-w', kind: 'bistroSet', x0: -57.6, x1: -56.0, z0: 107.9, z1: 109.1, height: 0.84 },
  { id: '2f-sbux-bistro-c', kind: 'bistroSet', x0: -53.0, x1: -51.4, z0: 108.0, z1: 109.2, height: 0.84 },
  { id: '2f-sbux-bistro-e', kind: 'bistroSet', x0: -48.0, x1: -46.4, z0: 107.9, z1: 109.1, height: 0.84 },
] as const

for (const c of daimaru2fCounters) {
  g.block(
    DAIMARU_2F_Y,
    (c.x0 + c.x1) / 2,
    (c.z0 + c.z1) / 2,
    c.x1 - c.x0,
    c.z1 - c.z0,
    0,
    c.height,
  )
}
g.block(
  DAIMARU_2F_Y,
  (daimaru2fGuideMonolith.x0 + daimaru2fGuideMonolith.x1) / 2,
  (daimaru2fGuideMonolith.z0 + daimaru2fGuideMonolith.z1) / 2,
  daimaru2fGuideMonolith.x1 - daimaru2fGuideMonolith.x0,
  daimaru2fGuideMonolith.z1 - daimaru2fGuideMonolith.z0,
  0,
  daimaru2fGuideMonolith.height,
)
for (const p of daimaru2fStarbucksProps) {
  g.block(
    DAIMARU_2F_Y,
    (p.x0 + p.x1) / 2,
    (p.z0 + p.z1) / 2,
    p.x1 - p.x0,
    p.z1 - p.z0,
    0,
    p.height,
  )
}

// ----------------------------------------------------------------------------
// 6. FULL 3F (y = 12, 6.0 m Loft) — Luxury Boutiques, Fine Jewelry & Tax-Free
//    Every bay respects:
//      - 0 exterior protrusion (strictly inside DAIMARU_3F_ENVELOPES)
//      - 100% clear East/West/Central 2F->3F escalator landings
//      - 100% clear future Phase 4 3F->6F escalator zones
//      - 100% clear East (#7–10), South Ext (#31–33) & Shuttle (#34) lift aprons
//      - 100% clear twin JR南北連絡橋口 portals (+6.0 & -12.0, z∈[56.5, 61.5])
// ----------------------------------------------------------------------------

export const daimaru3fShops: readonly Daimaru3fShopSpec[] = [
  // ===================== EAST NORTH-VESTIBULE (x ∈ [6.0, 51.4], z ∈ [56.8, 74.5]) =====================
  // BOTTEGA VENETA flagship (walnut & travertine monolithic arch overlooking NE gallery)
  {
    id: '3f-bottega-veneta',
    name: 'BOTTEGA VENETA',
    jp: 'ボッテガ・ヴェネタ',
    sub: 'ITALIAN LEATHER CRAFT · MILANO',
    theme: 'bottegaVeneta',
    x0: 19.4,
    x1: 36.4,
    z0: 57.1,
    z1: 63.8,
    height: 4.92,
    front: 'south',
    fasciaBg: '#dcd1bf',
    fasciaFg: '#2a221c',
    fasciaSub: '#6a5846',
    accent: '#5c402c',
  },
  // agete / 4°C Fine Jewelry & Accessories Gallery (far NE corner per official 3F map)
  {
    id: '3f-agete',
    name: 'agete · 4°C',
    jp: 'アガット ・ 4℃',
    sub: 'FINE JEWELRY · ACCESSORIES',
    theme: 'agete',
    x0: 39.6,
    x1: 51.1,
    z0: 57.1,
    z1: 64.4,
    height: 4.92,
    front: 'south',
    secondaryFront: 'west',
    fasciaBg: '#f2ece2',
    fasciaFg: '#322b26',
    fasciaSub: '#847464',
    accent: '#c8a66e',
  },

  // ===================== WEST NORTH-VESTIBULE (x ∈ [-58.0, -12.0], z ∈ [56.8, 74.5]) =====================
  // MIU MIU flagship (powder-blue pleated salon panels & brass trim)
  {
    id: '3f-miu-miu',
    name: 'MIU MIU',
    jp: 'ミュウミュウ',
    sub: 'READY-TO-WEAR · LEATHER GOODS',
    theme: 'miuMiu',
    x0: -57.7,
    x1: -36.8,
    z0: 57.1,
    z1: 64.0,
    height: 4.92,
    front: 'south',
    fasciaBg: '#b8cde0',
    fasciaFg: '#1f242c',
    fasciaSub: '#4a5868',
    accent: '#d8bc82',
  },
  // LOEWE artisanal terracotta & oak flagship right beside JR West Portal approach
  {
    id: '3f-loewe',
    name: 'LOEWE',
    jp: 'ロエベ',
    sub: 'MADRID 1846 · ARTISANAL LEATHER',
    theme: 'loewe',
    x0: -32.6,
    x1: -18.8,
    z0: 57.1,
    z1: 64.0,
    height: 4.92,
    front: 'south',
    fasciaBg: '#ede4d8',
    fasciaFg: '#2c221c',
    fasciaSub: '#9a583c',
    accent: '#b86c4a',
  },

  // ===================== EAST-CENTER FINE JEWELRY SALON & TAX-FREE =====================
  // STAR JEWELRY walk-in hero salon (back feature wall + freestanding faceted vitrines in fixtures!)
  {
    id: '3f-star-jewelry',
    name: 'STAR JEWELRY',
    jp: 'スタージュエリー',
    sub: 'YOKOHAMA MOTOMACHI · FINE JEWELRY',
    theme: 'starJewelry',
    x0: 42.4,
    x1: 44.0,
    z0: 75.8,
    z1: 84.8,
    height: 4.92,
    front: 'west',
    fasciaBg: '#2b2d30',
    fasciaFg: '#ffffff',
    fasciaSub: '#c9c4d6',
    accent: '#c8b07e',
    walkIn: true,
  },
  // ROYAL ASSCHER SALON walk-in hero boutique (deep-navy backlit back wall + champagne-gold vitrines!)
  {
    id: '3f-royal-asscher',
    name: 'ROYAL ASSCHER',
    jp: 'ロイヤル・アッシャーサロン',
    sub: 'AMSTERDAM · SINCE 1854',
    theme: 'royalAsscher',
    x0: 6.2,
    x1: 14.8,
    z0: 98.2,
    z1: 99.8,
    height: 4.92,
    front: 'north',
    fasciaBg: '#162238',
    fasciaFg: '#ffffff',
    fasciaSub: '#d8c088',
    accent: '#d8b97a',
    walkIn: true,
  },
  // Ponte Vecchio fine jewelry boutique
  {
    id: '3f-ponte-vecchio',
    name: 'Ponte Vecchio',
    jp: 'ポンテヴェキオ',
    sub: 'ITALIAN FINE JEWELRY',
    theme: 'ponteVecchio',
    x0: 17.6,
    x1: 25.0,
    z0: 92.2,
    z1: 96.4,
    height: 4.72,
    front: 'north',
    fasciaBg: '#f3ede3',
    fasciaFg: '#2f2722',
    fasciaSub: '#8e7758',
    accent: '#caa66c',
  },
  // Swarovski luminous crystal jewelry pavilion
  {
    id: '3f-swarovski',
    name: 'SWAROVSKI',
    jp: 'スワロフスキー',
    sub: 'MASTERS OF LIGHT SINCE 1895',
    theme: 'swarovski',
    x0: 27.4,
    x1: 34.8,
    z0: 92.2,
    z1: 96.4,
    height: 4.72,
    front: 'north',
    fasciaBg: '#f7f5f0',
    fasciaFg: '#1f2228',
    fasciaSub: '#6c727c',
    accent: '#c8cfd8',
  },
  // TAX-FREE / 免税カウンター (Customer Services right beside East Bank #7–10!)
  {
    id: '3f-tax-free',
    name: 'TAX-FREE COUNTER',
    jp: '免税カウンター',
    sub: 'CUSTOMER SERVICES · TAX REFUND',
    theme: 'taxFree',
    x0: 39.6,
    x1: 51.1,
    z0: 99.6,
    z1: 103.1,
    height: 4.86,
    front: 'north',
    fasciaBg: '#26292e',
    fasciaFg: '#ffffff',
    fasciaSub: '#7ec8f2',
    accent: '#1a6bb8',
  },

  // ===================== WEST & SOUTH INTERNATIONAL LUXURY BOUTIQUES =====================
  // PRADA Grand West Flagship (pale mint & black checkered marble forecourt, stainless vitrines)
  {
    id: '3f-prada',
    name: 'PRADA',
    jp: 'プラダ',
    sub: 'MILANO · DAL 1913',
    theme: 'prada',
    x0: -63.5,
    x1: -55.0,
    z0: 77.6,
    z1: 98.4,
    height: 4.92,
    front: 'east',
    fasciaBg: '#1c1e22',
    fasciaFg: '#ffffff',
    fasciaSub: '#b8d4c4',
    accent: '#b8d4c4',
  },
  // COACH Heritage Leather Boutique (North-West Court overlooking West Escalators)
  {
    id: '3f-coach',
    name: 'COACH',
    jp: 'コーチ',
    sub: 'NEW YORK · LEATHER GOODS',
    theme: 'coach',
    x0: -50.6,
    x1: -39.6,
    z0: 74.8,
    z1: 79.8,
    height: 4.82,
    front: 'south',
    fasciaBg: '#463529',
    fasciaFg: '#f8efe0',
    fasciaSub: '#d4b47c',
    accent: '#c8a05c',
  },
  // BURBERRY Heritage Stone & Brushed-Brass Boutique
  {
    id: '3f-burberry',
    name: 'BURBERRY',
    jp: 'バーバリー',
    sub: 'LONDON ENGLAND',
    theme: 'burberry',
    x0: -48.2,
    x1: -37.2,
    z0: 91.6,
    z1: 98.2,
    height: 4.86,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#e4dac8',
    fasciaFg: '#241f1b',
    fasciaSub: '#7c6548',
    accent: '#a88652',
  },
  // DIESEL Industrial Concrete & Crimson Luxury Corner
  {
    id: '3f-diesel',
    name: 'DIESEL',
    jp: 'ディーゼル',
    sub: 'FOR SUCCESSFUL LIVING',
    theme: 'diesel',
    x0: -34.6,
    x1: -26.0,
    z0: 91.6,
    z1: 98.2,
    height: 4.86,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#c41a24',
    fasciaFg: '#ffffff',
    fasciaSub: '#f6d8da',
    accent: '#1f2226',
  },
  // TASAKI Pearl & Fine Jewelry Salon (Central-West Promenade)
  {
    id: '3f-tasaki',
    name: 'TASAKI',
    jp: 'タサキ',
    sub: 'PEARLS & DIAMONDS · TOKYO',
    theme: 'tasaki',
    x0: -23.4,
    x1: -15.4,
    z0: 91.6,
    z1: 97.2,
    height: 4.82,
    front: 'north',
    fasciaBg: '#2e2724',
    fasciaFg: '#faf4ea',
    fasciaSub: '#d8c5a2',
    accent: '#d8c5a2',
  },

  // ===================== SOUTH EXPANSION WING (x ∈ [-48.4, +19.2], z ∈ [103.4, 111.4]) =====================
  // GUCCI Grand South-West Flagship (champagne travertine & dark-bronze portal colonnade)
  {
    id: '3f-gucci',
    name: 'GUCCI',
    jp: 'グッチ',
    sub: 'FIRENZE · 1921',
    theme: 'gucci',
    x0: -48.1,
    x1: -24.2,
    z0: 105.4,
    z1: 111.08,
    height: 4.92,
    front: 'north',
    fasciaBg: '#e0d5c2',
    fasciaFg: '#26201a',
    fasciaSub: '#6e5a44',
    accent: '#4a3a2c',
  },
  // BALENCIAGA Architectural Minimalist Flagship (South Expansion Center-East, 4.75 m east of South Ext Lift)
  {
    id: '3f-balenciaga',
    name: 'BALENCIAGA',
    jp: 'バレンシアガ',
    sub: 'PARIS · COUTURE & LEATHER',
    theme: 'balenciaga',
    x0: -12.6,
    x1: 1.0,
    z0: 105.6,
    z1: 111.08,
    height: 4.92,
    front: 'north',
    fasciaBg: '#202226',
    fasciaFg: '#f4f6f8',
    fasciaSub: '#a8b0b8',
    accent: '#8a929a',
  },
  // MCM Cognac-Brass Luxury Leather Flagship (South Expansion East Wing)
  {
    id: '3f-mcm',
    name: 'MCM',
    jp: 'エムシーエム',
    sub: 'MUNICH · LUXURY TRAVEL & BAGS',
    theme: 'mcm',
    x0: 4.2,
    x1: 18.9,
    z0: 105.6,
    z1: 111.08,
    height: 4.92,
    front: 'north',
    fasciaBg: '#2d241e',
    fasciaFg: '#f6e7cb',
    fasciaSub: '#c89b58',
    accent: '#b88642',
  },
] as const

for (const s of daimaru3fShops) {
  g.block(
    DAIMARU_3F_Y,
    (s.x0 + s.x1) / 2,
    (s.z0 + s.z1) / 2,
    s.x1 - s.x0,
    s.z1 - s.z0,
    0,
    s.height,
  )
}

// ----------------------------------------------------------------------------
// 7. 3F Interior Fixtures: Hero Jewelry Vitrines, 4 Tax-Free Kiosks, Grounded
//    Lounge Seating, Portal Jambs, Structural Columns & Perimeter Walls
// ----------------------------------------------------------------------------

export const daimaru3fFixtures: readonly Daimaru3fFixtureSpec[] = [
  // STAR JEWELRY walk-in faceted dark-bronze veined marble vitrines (3f_daimaru_star_jewelry_corridor_2026.jpg)
  { id: '3f-sj-vitrine-n', kind: 'starJewelryVitrine', x0: 34.4, x1: 38.8, z0: 77.8, z1: 79.6, height: 1.24, solid: true },
  { id: '3f-sj-vitrine-s', kind: 'starJewelryVitrine', x0: 34.4, x1: 38.8, z0: 82.0, z1: 83.8, height: 1.24, solid: true },

  // ROYAL ASSCHER walk-in champagne-gold jewelry vitrines (3f_daimaru_royal_asscher_salon_202611.webp)
  { id: '3f-ra-vitrine-w', kind: 'royalAsscherVitrine', x0: 6.8, x1: 10.0, z0: 93.2, z1: 94.8, height: 1.24, solid: true },
  { id: '3f-ra-vitrine-e', kind: 'royalAsscherVitrine', x0: 11.2, x1: 14.4, z0: 93.2, z1: 94.8, height: 1.24, solid: true },

  // 4 Illuminated Self-Serve Tax Refund Kiosks along East Wall north of East Lift #7–10
  { id: '3f-tf-kiosk-1', kind: 'taxFreeKiosk', x0: 49.9, x1: 51.08, z0: 86.8, z1: 87.7, height: 2.02, front: 'west', solid: true },
  { id: '3f-tf-kiosk-2', kind: 'taxFreeKiosk', x0: 49.9, x1: 51.08, z0: 88.2, z1: 89.1, height: 2.02, front: 'west', solid: true },
  { id: '3f-tf-kiosk-3', kind: 'taxFreeKiosk', x0: 49.9, x1: 51.08, z0: 89.6, z1: 90.5, height: 2.02, front: 'west', solid: true },
  { id: '3f-tf-kiosk-4', kind: 'taxFreeKiosk', x0: 49.9, x1: 51.08, z0: 91.0, z1: 91.9, height: 2.02, front: 'west', solid: true },

  // Grounded Tax-Free Waiting Lounge Benches (休憩所, clear of East Lift apron x0 = 43.1)
  { id: '3f-tf-bench-n', kind: 'loungeBench', x0: 37.4, x1: 41.2, z0: 93.8, z1: 94.9, height: 0.78, solid: true },
  { id: '3f-tf-bench-s', kind: 'loungeBench', x0: 37.4, x1: 41.2, z0: 96.4, z1: 97.5, height: 0.78, solid: true },

  // Luxury Court sculptural marble benches & floral planters (West-North & East-North Courts)
  { id: '3f-west-court-bench', kind: 'courtPlanterBench', x0: -25.6, x1: -21.2, z0: 76.2, z1: 78.0, height: 1.05, solid: true },
  { id: '3f-east-court-bench', kind: 'courtPlanterBench', x0: 25.0, x1: 29.4, z0: 69.2, z1: 71.0, height: 1.05, solid: true },

  // Bilingual 3F Floor Guide Monoliths (East Gallery Wall & West Bridge Vestibule Wall)
  { id: '3f-guide-east', kind: 'guideMonolith', x0: 50.55, x1: 51.05, z0: 78.4, z1: 79.8, height: 2.12, front: 'west', solid: true },
  { id: '3f-guide-west', kind: 'guideMonolith', x0: -13.05, x1: -12.55, z0: 68.0, z1: 69.4, height: 2.12, front: 'west', solid: true },

  // Champagne-bronze structural columns aligned cleanly clear of aisles, escalators & lift aprons
  { id: '3f-col-nw1', kind: 'column', x0: -48.6, x1: -47.7, z0: 70.0, z1: 70.9, height: 5.12, solid: true },
  { id: '3f-col-nw2', kind: 'column', x0: -34.2, x1: -33.3, z0: 70.0, z1: 70.9, height: 5.12, solid: true },
  { id: '3f-col-ne1', kind: 'column', x0: 17.6, x1: 18.5, z0: 70.0, z1: 70.9, height: 5.12, solid: true },
  { id: '3f-col-ne2', kind: 'column', x0: 36.8, x1: 37.7, z0: 70.0, z1: 70.9, height: 5.12, solid: true },
  { id: '3f-col-se1', kind: 'column', x0: 36.8, x1: 37.7, z0: 89.6, z1: 90.5, height: 5.12, solid: true },
  { id: '3f-col-sw1', kind: 'column', x0: -51.6, x1: -50.7, z0: 89.6, z1: 90.5, height: 5.12, solid: true },

  // Twin JR南北連絡橋口 welcome portal jambs (framing 4.4 m clear openings inside z∈[56.8, 61.5])
  { id: '3f-portal-east-n', kind: 'portalJamb', x0: 6.08, x1: 6.4, z0: 56.8, z1: 57.08, height: 5.12, solid: true },
  { id: '3f-portal-east-s', kind: 'portalJamb', x0: 6.08, x1: 6.4, z0: 61.22, z1: 61.5, height: 5.12, solid: true },
  { id: '3f-portal-west-n', kind: 'portalJamb', x0: -12.4, x1: -12.08, z0: 56.8, z1: 57.08, height: 5.12, solid: true },
  { id: '3f-portal-west-s', kind: 'portalJamb', x0: -12.4, x1: -12.08, z0: 61.22, z1: 61.5, height: 5.12, solid: true },

  // Interior perimeter enclosure walls (inset cleanly inside station.ts & southElevation.ts outer skins!)
  // East Vestibule west partition wall (south of portal, north of z=74.5 main opening; clears xMax=6.2 grid wall)
  { id: '3f-wall-vest-e-w', kind: 'perimeterWall', x0: 6.22, x1: 6.38, z0: 61.5, z1: 74.35, height: 5.12, solid: true },
  // West Vestibule east partition wall (south of portal, north of z=74.5 main opening; clears xMin=-12.2 grid wall)
  { id: '3f-wall-vest-w-e', kind: 'perimeterWall', x0: -12.38, x1: -12.22, z0: 61.5, z1: 74.35, height: 5.12, solid: true },
  // East exterior inner lining
  { id: '3f-wall-east', kind: 'perimeterWall', x0: 51.2, x1: 51.38, z0: 56.85, z1: 103.35, height: 5.12, solid: true },
  // West Main exterior inner lining
  { id: '3f-wall-west-main', kind: 'perimeterWall', x0: -63.78, x1: -63.6, z0: 74.5, z1: 103.35, height: 5.12, solid: true },
  // West Vestibule west inner lining & step wall joining Main Wing
  { id: '3f-wall-west-vest', kind: 'perimeterWall', x0: -57.98, x1: -57.8, z0: 56.85, z1: 74.5, height: 5.12, solid: true },
  { id: '3f-wall-west-step', kind: 'perimeterWall', x0: -63.6, x1: -57.8, z0: 74.5, z1: 74.68, height: 5.12, solid: true },
  // North trackside inner linings for both vestibules
  { id: '3f-wall-north-east', kind: 'perimeterWall', x0: 6.4, x1: 51.2, z0: 56.82, z1: 57.0, height: 5.12, solid: true },
  { id: '3f-wall-north-west', kind: 'perimeterWall', x0: -57.8, x1: -12.4, z0: 56.82, z1: 57.0, height: 5.12, solid: true },
  // South Main walls outside the South Expansion Wing (west of -48.4 and east of +19.2)
  { id: '3f-wall-south-w', kind: 'perimeterWall', x0: -63.6, x1: -48.4, z0: 103.2, z1: 103.38, height: 5.12, solid: true },
  { id: '3f-wall-south-e', kind: 'perimeterWall', x0: 19.2, x1: 51.2, z0: 103.2, z1: 103.38, height: 5.12, solid: true },
  // South Expansion Wing West & East walls
  { id: '3f-wall-sew-w', kind: 'perimeterWall', x0: -48.38, x1: -48.2, z0: 103.38, z1: 111.36, height: 5.12, solid: true },
  { id: '3f-wall-sew-e', kind: 'perimeterWall', x0: 19.0, x1: 19.18, z0: 103.38, z1: 111.36, height: 5.12, solid: true },
  // South Expansion Wing glazed panoramic window sill along z = 111.30 (looks out through southElevation.ts glass!)
  { id: '3f-sew-window-sill', kind: 'windowSill', x0: -48.2, x1: 19.0, z0: 111.18, z1: 111.38, height: 5.12, solid: true },
] as const

for (const f of daimaru3fFixtures) {
  if (f.solid === false) continue
  g.block(
    DAIMARU_3F_Y,
    (f.x0 + f.x1) / 2,
    (f.z0 + f.z1) / 2,
    f.x1 - f.x0,
    f.z1 - f.z0,
    0,
    f.height,
  )
}

// ----------------------------------------------------------------------------
// 8. 3F Camera Ceilings (Full 6.0 m Slab-to-Slab Envelope: clear=4.92, top=18.0)
// ----------------------------------------------------------------------------

function rectOutline(b: Bounds2D): Point[] {
  return [
    [b.x0, b.z0],
    [b.x1, b.z0],
    [b.x1, b.z1],
    [b.x0, b.z1],
  ]
}

export const daimaruLowCameraCeilings: readonly DaimaruLowCameraCeiling[] = [
  {
    id: 'daimaru3fMainCeiling',
    y: DAIMARU_3F_Y,
    clear: DAIMARU_3F_CAMERA_CLEAR,
    top: DAIMARU_3F_CAMERA_TOP,
    outline: rectOutline(DAIMARU_3F_ENVELOPES[0]),
    ramps: [],
  },
  {
    id: 'daimaru3fSouthWingCeiling',
    y: DAIMARU_3F_Y,
    clear: DAIMARU_3F_CAMERA_CLEAR,
    top: DAIMARU_3F_CAMERA_TOP,
    outline: rectOutline(DAIMARU_3F_ENVELOPES[1]),
    ramps: [],
  },
  {
    id: 'daimaru3fEastVestibuleCeiling',
    y: DAIMARU_3F_Y,
    clear: DAIMARU_3F_CAMERA_CLEAR,
    top: DAIMARU_3F_CAMERA_TOP,
    outline: rectOutline(DAIMARU_3F_ENVELOPES[2]),
    ramps: [],
  },
  {
    id: 'daimaru3fWestVestibuleCeiling',
    y: DAIMARU_3F_Y,
    clear: DAIMARU_3F_CAMERA_CLEAR,
    top: DAIMARU_3F_CAMERA_TOP,
    outline: rectOutline(DAIMARU_3F_ENVELOPES[3]),
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 9. Four Concise Searchable Landmark Pins (ZERO CJK in English copy!)
// ----------------------------------------------------------------------------

g.pin(
  DAIMARU_1F_Y,
  30.2,
  76.2,
  'daimaruRolex1f',
  'mall',
  '大丸梅田店 1F 东区・饰品与劳力士',
  'Daimaru Umeda 1F East Accessories & ROLEX',
  '1F 大丸梅田店 東・アクセサリー/ロレックス',
  '大丸梅田店一楼东侧腕表与女士配饰展厅，拥有洞石拱门与祖母绿水波背墙的劳力士精品店、手袋雨伞饰品展岛以及中央东侧综合案内所与 AED 服务台。',
  'East watch and ladies’ accessories gallery on Daimaru Umeda 1F, anchored by the travertine-and-emerald ROLEX boutique, handbag and umbrella showcases, and the bilingual Information and AED desk.',
)

g.pin(
  DAIMARU_2F_Y,
  14.5,
  87.6,
  'daimaruCosmetics2f',
  'mall',
  '大丸梅田店 2F 化妆品大厅・星巴克',
  'Daimaru Umeda 2F Cosmetics Hall & Starbucks',
  '2F 化粧品フロア / スターバックス',
  '大丸梅田店二层奢华美妆大厅，汇聚香奈儿、迪奥、YSL、SK-II、肌肤之钥与兰蔻独立专柜岛台，西南侧衔接星巴克不锈钢橡木露台咖啡厅及通往三层的多组扶梯。',
  'Luxury cosmetics grand hall on Daimaru Umeda 2F featuring monochrome black-gloss and ivory-champagne beauty counters, paired with the southwest Starbucks terrace lounge and paired escalators up to 3F.',
)

g.pin(
  DAIMARU_3F_Y,
  18.0,
  87.6,
  'daimaruLuxury3f',
  'mall',
  '大丸梅田店 3F 国际精品・高级珠宝',
  'Daimaru Umeda 3F International Boutiques & Fine Jewelry',
  '3F インターナショナルブティック / ジュエリー',
  '挑高 6 米的大丸梅田店三层国际名品与高级珠宝殿堂，深胡桃石材主轴串联 STAR JEWELRY、ROYAL ASSCHER、GUCCI、PRADA、MIU MIU 与 LOEWE，北侧双入口直通 JR 三层南北连络桥。',
  'Double-height 6 m international luxury boutique and fine jewelry hall on Daimaru Umeda 3F, uniting STAR JEWELRY, ROYAL ASSCHER, GUCCI, PRADA, MIU MIU and LOEWE with direct twin portals onto the JR 3F North–South Bridge.',
)

g.pin(
  DAIMARU_3F_Y,
  43.2,
  97.6,
  'daimaruTaxFree3f',
  'mall',
  '大丸梅田店 3F 免税柜台・东电梯',
  'Daimaru Umeda 3F Tax-Free Counter & East Lifts',
  '3F 免税カウンター / 東エレベーター',
  '位于大丸梅田店三层东翼的游客免税退税与顾客服务中心，配备明亮香槟石接待台、四台自助退税终端与休憩长椅，紧邻东侧客运电梯厅与东区扶梯。',
  'East-wing Tax-Free refund and Customer Services lounge on Daimaru Umeda 3F with a champagne-limestone counter, four self-serve refund kiosks and lounge seating right beside the East Lift bank.',
)

// ----------------------------------------------------------------------------
// 10. 3F Pedestrian Circulation Lanes (Strictly Clear of Shops, Wells & Lifts)
// ----------------------------------------------------------------------------

// Central E-W Dark-Espresso Luxury Promenade (z = 87.6, spanning PRADA to East Tax-Free)
g.lane(DAIMARU_3F_Y, -50.5, 87.6, 42.5, 87.6, 14)
// North-East Gallery connecting JR East Portal (6.0, 59.2) to East-North boutiques & Main Promenade
g.lane(DAIMARU_3F_Y, 8.8, 59.2, 8.8, 87.6, 7)
g.lane(DAIMARU_3F_Y, 10.5, 66.8, 46.5, 66.8, 6)
// North-West Gallery connecting JR West Portal (-12.0, 59.2) to MIU MIU/LOEWE & Main Promenade
g.lane(DAIMARU_3F_Y, -15.0, 59.2, -15.0, 87.6, 7)
g.lane(DAIMARU_3F_Y, -53.5, 66.8, -16.5, 66.8, 6)
// South Expansion Wing Promenade fronting GUCCI, BALENCIAGA & MCM (clear of future South Esc & Lift)
g.lane(DAIMARU_3F_Y, -45.5, 101.6, -21.5, 101.6, 5)
g.lane(DAIMARU_3F_Y, -15.5, 104.2, 16.5, 104.2, 5)
// East Jewelry-to-Tax-Free Cross Link (clear of STAR JEWELRY vitrines & East Lift apron)
g.lane(DAIMARU_3F_Y, 42.2, 86.4, 42.2, 98.2, 4)

// ----------------------------------------------------------------------------
// 11. Store Staff (Strictly Inside Counter/Boutique Colliders) & Meeting Points
// ----------------------------------------------------------------------------

export const daimaruLowStaff: readonly DaimaruLowStaffSpec[] = [
  // 1F Concierge Desk & East Accessories staff (strictly inside collision boxes)
  { x: 3.6, y: DAIMARU_1F_Y, z: 84.3, yaw: pi, role: 'retail' },
  { x: 34.2, y: DAIMARU_1F_Y, z: 88.0, yaw: pi, role: 'retail' },
  { x: 35.3, y: DAIMARU_1F_Y, z: 95.8, yaw: halfPi, role: 'retail' },
  // 2F Cosmetics Beauty Advisors (strictly inside freestanding counter boxes)
  { x: 14.5, y: DAIMARU_2F_Y, z: 90.45, yaw: pi, role: 'retail' },
  { x: -49.9, y: DAIMARU_2F_Y, z: 91.1, yaw: pi, role: 'retail' },
  { x: -36.2, y: DAIMARU_2F_Y, z: 66.3, yaw: 0, role: 'retail' },
  { x: -26.2, y: DAIMARU_2F_Y, z: 66.3, yaw: 0, role: 'retail' },
  { x: 34.5, y: DAIMARU_2F_Y, z: 65.0, yaw: 0, role: 'retail' },
  { x: -9.5, y: DAIMARU_2F_Y, z: 99.3, yaw: pi, role: 'retail' },
  // 3F Fine Jewelry, Luxury Boutique & Tax-Free staff (strictly inside shop/vitrine boxes)
  { x: 42.6, y: DAIMARU_3F_Y, z: 101.2, yaw: pi, role: 'retail' },
  { x: 47.6, y: DAIMARU_3F_Y, z: 101.2, yaw: pi, role: 'retail' },
  { x: 36.6, y: DAIMARU_3F_Y, z: 78.7, yaw: -halfPi, role: 'retail' },
  { x: 10.5, y: DAIMARU_3F_Y, z: 99.0, yaw: pi, role: 'retail' },
  { x: -36.0, y: DAIMARU_3F_Y, z: 107.8, yaw: pi, role: 'retail' },
  { x: -59.2, y: DAIMARU_3F_Y, z: 88.0, yaw: halfPi, role: 'retail' },
  { x: 27.9, y: DAIMARU_3F_Y, z: 60.5, yaw: 0, role: 'retail' },
  { x: -25.7, y: DAIMARU_3F_Y, z: 60.6, yaw: 0, role: 'retail' },
] as const

export const daimaruLowMeetingPoints: readonly Spawn[] = [
  // 1F: ROLEX East forecourt & Information Concierge approach
  { x: 30.2, y: DAIMARU_1F_Y, z: 76.2, yaw: pi },
  { x: 3.6, y: DAIMARU_1F_Y, z: 81.8, yaw: 0 },
  // 2F: Cosmetics Grand Hall central spine & SW Starbucks terrace
  { x: 14.5, y: DAIMARU_2F_Y, z: 87.6, yaw: 0 },
  { x: -51.8, y: DAIMARU_2F_Y, z: 105.6, yaw: pi },
  // 3F: JR East Bridge Portal arrival, STAR JEWELRY/ROYAL ASSCHER court, PRADA court, Tax-Free & GUCCI South Wing
  { x: 9.2, y: DAIMARU_3F_Y, z: 59.2, yaw: halfPi },
  { x: -15.2, y: DAIMARU_3F_Y, z: 59.2, yaw: -halfPi },
  { x: 31.8, y: DAIMARU_3F_Y, z: 87.6, yaw: halfPi },
  { x: 10.5, y: DAIMARU_3F_Y, z: 88.2, yaw: 0 },
  { x: -51.2, y: DAIMARU_3F_Y, z: 87.6, yaw: -halfPi },
  { x: 43.2, y: DAIMARU_3F_Y, z: 97.6, yaw: 0 },
  { x: -35.8, y: DAIMARU_3F_Y, z: 101.6, yaw: 0 },
] as const

// ----------------------------------------------------------------------------
// 12. Canonical Export Aliases
// ----------------------------------------------------------------------------

export const daimaruLowAreas: readonly Area[] = daimaruLowPlan.areas
export const daimaruLowObstacles: readonly Rect[] = daimaruLowPlan.fixtures
export const daimaruLowLanes: readonly Lane[] = daimaruLowPlan.lanes
export const daimaruLowPlaces: readonly Place[] = daimaruLowPlan.pins
