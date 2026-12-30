import type { Area, Lane, Place, Point, Ramp, Rect, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { southGateLiftUB1Vestibule as plazaLift } from '../../lifts/southGateLiftULayout.ts'
import { steps70, steps71 } from '../../station/southPlazaLayout.ts'

// ============================================================================
// Phase 3 — Daimaru Umeda B2F (2026-12-12 ヤマダストアー大阪 梅田店) &
//           B1F ごちそうパラダイス (West Sweets, East Deli/Bakery, East Lift/
//           Starbucks Reserve Lobby) + 5 B2F–1F Paired Escalators.
//
// Pure-Node data contract (ZERO Three.js / core/art.ts imports, runs cleanly
// under Node 24 --experimental-strip-types).
//
// Critical Architectural Invariants:
//   1. ALL new B2F & B1F walkable slabs use style: 'gallery' (NEVER 'subway')
//      so tools.ts:124 soffits.json never collides with tailored ceilings.
//   2. Ceilings strictly <= y_above - 0.22 m:
//      - B2F (y=-12): underside y = -8.35 (local 3.65 m; camera clear 3.45, top -6.0)
//      - B1F (y=-6):  underside y = -2.28 (local 3.72 m; camera clear 3.50, top 0.0)
//   3. Zero encroachment into Crost Central South Hall [-16.0, 10.0], East
//      Diagonal Corridor (76,42)->(43,68)->(27,111), the eastern B1 lobby,
//      and the west concourse public lift recess,
//      daimaruLift (-12,71.8), daimaruEastLift #7-10 shaft/apron, or
//      daimaruSouthExtLift #31-33 shaft/apron (B1F only; absent on B2F).
//   4. Every body-height shop, island, pier, banquette, table, roaster & wall
//      is registered as a collision solid; every pin & meeting point sits
//      strictly in open walkable circulation.
// ============================================================================

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export const DAIMARU_B2_Y = -12
export const DAIMARU_B1_Y = -6
export const DAIMARU_1F_Y = 0

export const DAIMARU_B2_CEIL_LOCAL_Y = 3.65
export const DAIMARU_B2_CEIL_WORLD_Y = DAIMARU_B2_Y + DAIMARU_B2_CEIL_LOCAL_Y // -8.35
export const DAIMARU_B1_CEIL_LOCAL_Y = 3.72
export const DAIMARU_B1_CEIL_WORLD_Y = DAIMARU_B1_Y + DAIMARU_B1_CEIL_LOCAL_Y // -2.28

// B2F zone split between East/Center Organic Market (navy-striped ceiling) &
// West Food-Court / Wine Tasting Bar / Bakery / Coffee (matte greige ceiling).
export const YAMADA_ZONE_SPLIT_X = -19.5

// Walkable floor envelopes (style: 'gallery' ONLY!)
export const DAIMARU_B2_BOUNDS: Bounds2D = { x0: -58.0, x1: 51.5, z0: 64.0, z1: 109.5 }
export const DAIMARU_B1_WEST_BOUNDS: Bounds2D = { x0: -58.0, x1: -15.9, z0: 64.0, z1: 122.0 }
export const DAIMARU_B1_STARBUCKS_BOUNDS: Bounds2D = { x0: 44.5, x1: 51.5, z0: 87.5, z1: 104.0 }

// Exact B1F East Deli/Bakery Hall polygon strictly west of Diagonal Corridor (w=8.5 m)
export const DAIMARU_B1_EAST_POLY: readonly Point[] = [
  [9.9, 64.0],
  [37.0, 64.0],
  [37.0, 70.0],
  [25.0, 102.0],
  [20.6, 112.0],
  [9.9, 112.0],
] as const

export function eastDeliMaxX(z: number): number {
  if (z <= 70.0) return 37.0
  if (z <= 102.0) return 37.0 - ((37.0 - 25.0) / (102.0 - 70.0)) * (z - 70.0)
  return 25.0 - ((25.0 - 20.6) / (112.0 - 102.0)) * (z - 102.0)
}

// Protected Lift Shafts & Landing Aprons (owned by daimaruInteriorLiftsLayout.ts)
// Kept 100% clear of all fixtures, counters, columns & walls in this module.
export const DAIMARU_EAST_LIFT_SHAFT: Bounds2D = { x0: 46.0, x1: 48.4, z0: 93.8, z1: 96.2 }
export const DAIMARU_EAST_LIFT_APRON: Bounds2D = { x0: 43.1, x1: 46.0, z0: 93.4, z1: 96.6 }
export const DAIMARU_SOUTH_EXT_LIFT_SHAFT: Bounds2D = { x0: -19.55, x1: -17.35, z0: 104.07, z1: 106.43 }
export const DAIMARU_SOUTH_EXT_LIFT_APRON: Bounds2D = { x0: -20.0, x1: -16.9, z0: 101.2, z1: 104.07 }

// 4 Walk-Through Crost Portals (mirrored from crostLayout.ts DAIMARU_CROST_PORTALS)
export const DAIMARU_B1_WEST_PORTAL_Z: readonly [number, number][] = [
  [78.0, 81.6], // dmW1Rikuro
  [97.8, 101.4], // dmW4Tsumagari
] as const
export const DAIMARU_B1_EAST_PORTAL_Z: readonly [number, number][] = [
  [77.5, 81.1], // dmE1Horai551
  [90.8, 94.4], // dmE3Rf1
] as const

// ----------------------------------------------------------------------------
// 1. 5 Paired B2F–1F Escalator Flights (Exact #288 Coordinate Contract)
// ----------------------------------------------------------------------------
export type DaimaruBasementEscId =
  | 'East_B2_B1'
  | 'East_B1_1F'
  | 'West_B2_B1'
  | 'West_B1_1F'
  | 'SW_B2_B1'

export type DaimaruBasementEscSpec = {
  readonly id: DaimaruBasementEscId
  readonly fromY: -12 | -6
  readonly toY: -6 | 0
  readonly fromFloor: 'B2F' | 'B1F'
  readonly toFloor: 'B1F' | '1F'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly rise: 6
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export const daimaruBasementEscalators: readonly DaimaruBasementEscSpec[] = [
  {
    id: 'East_B2_B1',
    fromY: -12,
    toY: -6,
    fromFloor: 'B2F',
    toFloor: 'B1F',
    from: [14.5, 82.2],
    to: [25.5, 82.2],
    w: 1.45,
    rise: 6,
    upJp: 'ごちそうパラダイス 東・惣菜・ベーカリー',
    upEn: 'Gochiso Paradise East Deli & Bakery',
    downJp: 'ヤマダストアー大阪 梅田店・富澤商店',
    downEn: 'Yamada Store Market · Tomizawa',
  },
  {
    id: 'East_B1_1F',
    fromY: -6,
    toY: 0,
    fromFloor: 'B1F',
    toFloor: '1F',
    from: [25.5, 87.8],
    to: [14.5, 87.8],
    w: 1.45,
    rise: 6,
    upJp: '大丸梅田店 1F・JR大阪駅 南口・時計',
    upEn: 'Daimaru 1F · JR South Gate · Watches',
    downJp: 'ごちそうパラダイス 東・惣菜・B2Fへ',
    downEn: 'Gochiso Paradise East Deli · to B2F',
  },
  {
    id: 'West_B2_B1',
    fromY: -12,
    toY: -6,
    fromFloor: 'B2F',
    toFloor: 'B1F',
    from: [-31.0, 82.2],
    to: [-20.0, 82.2],
    w: 1.45,
    rise: 6,
    upJp: 'ごちそうパラダイス 西・洋菓子・和菓子',
    upEn: 'Gochiso Paradise West Sweets & Wagashi',
    downJp: 'ヤマダストアー 寿司・ピザ・ワイン',
    downEn: 'Yamada Store Sushi · Pizza · Wine',
  },
  {
    id: 'West_B1_1F',
    fromY: -6,
    toY: 0,
    fromFloor: 'B1F',
    toFloor: '1F',
    from: [-21.0, 88.2],
    to: [-31.5, 88.2],
    w: 1.4,
    rise: 6,
    upJp: '大丸梅田店 1F・ホテルグランヴィア方面',
    upEn: 'Daimaru 1F · Hotel Granvia Concourse',
    downJp: 'ごちそうパラダイス 西・洋菓子・B2Fへ',
    downEn: 'Gochiso Paradise West Sweets · to B2F',
  },
  {
    id: 'SW_B2_B1',
    fromY: -12,
    toY: -6,
    fromFloor: 'B2F',
    toFloor: 'B1F',
    from: [-38.0, 100.9],
    to: [-27.0, 100.9],
    w: 1.45,
    rise: 6,
    upJp: 'ごちそうパラダイス 西・喜八洲・和菓子',
    upEn: 'West Sweets · Kiyasu · Wagashi Hall',
    downJp: 'ヤマダストアー ベーカリー・ワイン・生鮮',
    downEn: 'Yamada Store Bakery · Wine · Market',
  },
] as const

export function escalatorWellBox(e: DaimaruBasementEscSpec, padX = 0.2, padZ = 0.14): Bounds2D {
  return {
    x0: Math.min(e.from[0], e.to[0]) - padX,
    x1: Math.max(e.from[0], e.to[0]) + padX,
    z0: Math.min(e.from[1], e.to[1]) - e.w - padZ,
    z1: Math.max(e.from[1], e.to[1]) + e.w + padZ,
  }
}

/** Exact axis-aligned rectangle subtraction (for zero-coplanar ceiling cutouts). */
export function subtractRects(base: readonly Bounds2D[], holes: readonly Bounds2D[]): Bounds2D[] {
  let rects: Bounds2D[] = [...base]
  for (const h of holes) {
    const next: Bounds2D[] = []
    for (const r of rects) {
      if (h.x1 <= r.x0 + 0.01 || h.x0 >= r.x1 - 0.01 || h.z1 <= r.z0 + 0.01 || h.z0 >= r.z1 - 0.01) {
        next.push(r)
        continue
      }
      const ix0 = Math.max(r.x0, h.x0)
      const ix1 = Math.min(r.x1, h.x1)
      const iz0 = Math.max(r.z0, h.z0)
      const iz1 = Math.min(r.z1, h.z1)
      if (ix0 > r.x0 + 0.02) next.push({ x0: r.x0, x1: ix0, z0: r.z0, z1: r.z1 })
      if (r.x1 > ix1 + 0.02) next.push({ x0: ix1, x1: r.x1, z0: r.z0, z1: r.z1 })
      if (iz0 > r.z0 + 0.02) next.push({ x0: ix0, x1: ix1, z0: r.z0, z1: iz0 })
      if (r.z1 > iz1 + 0.02) next.push({ x0: ix0, x1: ix1, z0: iz1, z1: r.z1 })
    }
    rects = next
  }
  return rects
}

// ----------------------------------------------------------------------------
// 2. Fixture, Shop & Architectural Wall Specs (Single Source of Truth!)
// ----------------------------------------------------------------------------
export type DaimaruB2FixtureKind =
  | 'navyPierOrganic'
  | 'navyPierProducers'
  | 'navyPierFloral'
  | 'navyPierBrand'
  | 'floralTierIsland'
  | 'chillerSeafood'
  | 'chillerProduce'
  | 'chillerFruit'
  | 'chillerMeat'
  | 'gondolaGrocery'
  | 'chillerDairy'
  | 'wallSeafoodDeli'
  | 'wallMeatDeli'
  | 'tomizawaWall'
  | 'tomizawaIsland'
  | 'tomizawaEastDry'
  | 'deliveryCounter'
  | 'infoDesk'
  | 'cashierBank'
  | 'sushiBooth'
  | 'pizzaCounter'
  | 'coffeeRoaster'
  | 'wineCellarWall'
  | 'wineCube'
  | 'wineTastingBar'
  | 'wineLoungeWall'
  | 'wineLoungeTable'
  | 'wineSlantRack'
  | 'bakeryWall'
  | 'bakeryIsland'
  | 'bakerySouthCounter'
  | 'dairySouthChiller'
  | 'liftBackWall'

export type DaimaruB2FixtureSpec = {
  readonly id: string
  readonly kind: DaimaruB2FixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly face?: 'N' | 'S' | 'E' | 'W'
  readonly labelJp?: string
  readonly labelEn?: string
}

export const daimaruB2Fixtures: readonly DaimaruB2FixtureSpec[] = [
  // ---- Zone 1: East & Central Organic Market (x >= -19.5) ----
  // 4 Signature Glossy Deep-Navy Tiled Structural Piers (#182742)
  { id: 'b2PierOrganic', kind: 'navyPierOrganic', x0: 13.8, x1: 16.4, z0: 75.2, z1: 77.8, height: 3.65 },
  { id: 'b2PierProducers', kind: 'navyPierProducers', x0: 24.2, x1: 26.8, z0: 89.8, z1: 92.4, height: 3.65 },
  { id: 'b2PierFloral', kind: 'navyPierFloral', x0: -4.2, x1: -1.8, z0: 75.2, z1: 77.6, height: 3.65 },
  { id: 'b2PierBrand', kind: 'navyPierBrand', x0: 13.8, x1: 16.4, z0: 97.4, z1: 100.0, height: 3.65 },

  // Tiered Cedar Flower Market flanking the FLO RAL Pier (disjoint from pier AABB)
  { id: 'b2FloralWest', kind: 'floralTierIsland', x0: -7.2, x1: -4.22, z0: 75.2, z1: 79.0, height: 1.22 },
  { id: 'b2FloralSouth', kind: 'floralTierIsland', x0: -4.2, x1: -1.0, z0: 77.62, z1: 79.2, height: 1.22 },

  // East Baking Aisle: 富澤商店 (Tomizawa Shoten) + East Wall Dry Goods
  {
    id: 'b2TomizawaNorth',
    kind: 'tomizawaWall',
    x0: 34.0,
    x1: 51.1,
    z0: 64.38,
    z1: 68.4,
    height: 3.55,
    face: 'S',
    labelJp: '富澤商店',
    labelEn: 'TOMIZAWA SHOTEN',
  },
  { id: 'b2TomizawaIsland', kind: 'tomizawaIsland', x0: 44.2, x1: 51.1, z0: 72.0, z1: 81.2, height: 2.1, face: 'W' },
  { id: 'b2TomizawaEastDry', kind: 'tomizawaEastDry', x0: 48.6, x1: 51.1, z0: 83.2, z1: 92.2, height: 2.4, face: 'W' },

  // Rear service wall cleanly behind daimaruEastLift shaft [46.0,48.4]x[93.8,96.2]
  { id: 'b2LiftBackWall', kind: 'liftBackWall', x0: 48.55, x1: 51.12, z0: 93.85, z1: 96.15, height: 3.65 },

  // SE Corner: INFO Service Desk & 宅配便カウンター (Delivery Counter)
  {
    id: 'b2DeliveryCounter',
    kind: 'deliveryCounter',
    x0: 43.0,
    x1: 51.1,
    z0: 104.8,
    z1: 109.1,
    height: 3.55,
    face: 'N',
    labelJp: '宅配便カウンター',
    labelEn: 'DELIVERY & PACKING',
  },
  {
    id: 'b2InfoDesk',
    kind: 'infoDesk',
    x0: 37.5,
    x1: 41.2,
    z0: 99.6,
    z1: 102.2,
    height: 2.55,
    face: 'N',
    labelJp: 'インフォメーション',
    labelEn: 'INFO',
  },

  // Central-East Multi-Lane CASHIER Bank (3.2 m center walkway aligned to East Lift #7-10!)
  { id: 'b2CashierNorth', kind: 'cashierBank', x0: 31.0, x1: 36.8, z0: 89.6, z1: 92.2, height: 1.35, face: 'W' },
  { id: 'b2CashierSouth', kind: 'cashierBank', x0: 31.0, x1: 36.8, z0: 95.4, z1: 98.0, height: 1.35, face: 'W' },

  // North Wall Refrigerated Seafood, Sushi Deli & Unagi Showcase
  {
    id: 'b2WallSeafoodEast',
    kind: 'wallSeafoodDeli',
    x0: 10.2,
    x1: 29.4,
    z0: 64.38,
    z1: 67.6,
    height: 3.55,
    face: 'S',
    labelJp: '鮮魚・うなぎ・ヤマダデリ',
    labelEn: 'FRESH SEAFOOD & ORGANIC DELI',
  },
  {
    id: 'b2WallSeafoodWest',
    kind: 'wallSeafoodDeli',
    x0: -15.0,
    x1: 7.4,
    z0: 64.38,
    z1: 67.6,
    height: 3.55,
    face: 'S',
    labelJp: '藁焼きかつお・若狭ふぐ・自然食品',
    labelEn: 'ARTISAN SEAFOOD & NATURAL FOODS',
  },

  // Horizontal Natural White-Oak Slat Chiller Islands (North Row, strictly north of B2->B1 Esc)
  { id: 'b2ChillerSeafood', kind: 'chillerSeafood', x0: 18.6, x1: 28.4, z0: 75.4, z1: 78.6, height: 1.18 },
  { id: 'b2ChillerProduce', kind: 'chillerProduce', x0: 0.8, x1: 9.2, z0: 75.4, z1: 78.6, height: 1.18 },
  { id: 'b2ChillerFruit', kind: 'chillerFruit', x0: -15.2, x1: -8.8, z0: 75.4, z1: 78.6, height: 1.18 },

  // Central Market Gourmet Islands (South of Central Boulevard z in [84.6, 88.8])
  { id: 'b2ChillerMeat', kind: 'chillerMeat', x0: 17.4, x1: 22.4, z0: 89.8, z1: 98.2, height: 1.25 },
  { id: 'b2ProduceSouth', kind: 'chillerProduce', x0: 5.0, x1: 10.4, z0: 89.8, z1: 98.2, height: 1.42 },
  { id: 'b2GroceryGondola', kind: 'gondolaGrocery', x0: -3.2, x1: 1.8, z0: 89.8, z1: 98.2, height: 1.85 },
  { id: 'b2ChillerDairy', kind: 'chillerDairy', x0: -14.2, x1: -8.8, z0: 89.8, z1: 98.2, height: 1.32 },

  // South Wall Wagyu / Roast Beef / Natural Deli Showcase
  {
    id: 'b2WallMeat',
    kind: 'wallMeatDeli',
    x0: -15.0,
    x1: 34.0,
    z0: 106.4,
    z1: 109.1,
    height: 3.55,
    face: 'N',
    labelJp: '山神牛・ローストビーフ・自然惣菜',
    labelEn: 'ORGANIC BEEF · ROAST BEEF · DELI',
  },

  // ---- Zone 2: West Food-Court / Wine Tasting Bar / Bakery / Coffee (x < -19.5) ----
  // North Kitchen Row (facing South onto Food Court Promenade z in [69.4, 79.8])
  {
    id: 'b2CoffeeRoaster',
    kind: 'coffeeRoaster',
    x0: -29.8,
    x1: -21.2,
    z0: 64.38,
    z1: 69.2,
    height: 3.55,
    face: 'S',
    labelJp: 'KYOWA’S COFFEE 自家焙煎',
    labelEn: 'LOCALLY ROASTED COFFEE',
  },
  {
    id: 'b2SpecialPizza',
    kind: 'pizzaCounter',
    x0: -39.4,
    x1: -30.2,
    z0: 64.38,
    z1: 69.2,
    height: 3.55,
    face: 'S',
    labelJp: 'ヤマダスペシャルピザ',
    labelEn: "YAMADA'S SPECIAL PIZZA",
  },
  {
    id: 'b2StandingSushi',
    kind: 'sushiBooth',
    x0: -49.8,
    x1: -39.8,
    z0: 64.38,
    z1: 69.4,
    height: 3.55,
    face: 'S',
    labelJp: '立ち食い寿司 SUSHI',
    labelEn: 'STANDING SUSHI BAR',
  },
  {
    id: 'b2WineCellarNW',
    kind: 'wineCellarWall',
    x0: -57.6,
    x1: -50.2,
    z0: 64.38,
    z1: 69.4,
    height: 3.55,
    face: 'S',
    labelJp: '広告のワインセラー',
    labelEn: 'ORGANIC WINE CELLAR',
  },

  // Self-Serve WINE Tasting Bar, Wine Cooler Cube & Dark Cocoa Tile Eat-In Lounge
  { id: 'b2WineCube', kind: 'wineCube', x0: -47.8, x1: -44.2, z0: 74.0, z1: 77.6, height: 2.68 },
  { id: 'b2WineTastingBar', kind: 'wineTastingBar', x0: -43.0, x1: -40.2, z0: 74.4, z1: 77.2, height: 2.45 },
  { id: 'b2WineLoungeWall', kind: 'wineLoungeWall', x0: -57.6, x1: -55.4, z0: 72.6, z1: 86.4, height: 3.55, face: 'E' },
  { id: 'b2LoungeTable1', kind: 'wineLoungeTable', x0: -54.0, x1: -51.4, z0: 74.0, z1: 75.8, height: 0.92 },
  { id: 'b2LoungeTable2', kind: 'wineLoungeTable', x0: -54.0, x1: -51.4, z0: 78.6, z1: 80.4, height: 0.92 },
  { id: 'b2LoungeTable3', kind: 'wineLoungeTable', x0: -54.0, x1: -51.4, z0: 83.2, z1: 85.0, height: 0.92 },

  // Slanted Oak Wine Market Bottle Racks (strictly west of West_B2_B1 boarding x = -35.5)
  { id: 'b2WineRack1', kind: 'wineSlantRack', x0: -47.6, x1: -37.2, z0: 81.6, z1: 84.2, height: 1.48 },
  { id: 'b2WineRack2', kind: 'wineSlantRack', x0: -47.6, x1: -37.2, z0: 87.4, z1: 90.0, height: 1.48 },

  // SW YAMADA STORE BAKERY (まん福ベーカリー / AIMER / サニーサイド / 心斎橋焙煎所)
  {
    id: 'b2BakeryWestWall',
    kind: 'bakeryWall',
    x0: -57.6,
    x1: -53.8,
    z0: 89.8,
    z1: 109.1,
    height: 3.55,
    face: 'E',
    labelJp: 'ヤマダストアー ベーカリー',
    labelEn: 'YAMADA STORE BAKERY',
  },
  { id: 'b2BakeryIsland', kind: 'bakeryIsland', x0: -50.8, x1: -44.2, z0: 94.8, z1: 98.4, height: 1.28 },
  {
    id: 'b2BakerySouth',
    kind: 'bakerySouthCounter',
    x0: -53.6,
    x1: -42.6,
    z0: 105.8,
    z1: 109.1,
    height: 3.55,
    face: 'N',
    labelJp: '心斎橋焙煎所・まん福ベーカリー',
    labelEn: 'SHINSAIBASHI ROASTERY & BAKERY',
  },
  { id: 'b2DairySouth', kind: 'dairySouthChiller', x0: -24.4, x1: -18.2, z0: 105.6, z1: 109.1, height: 2.55, face: 'N' },
] as const

// ---- B1F West Sweets Hall Fixtures (x in [-58.0, -15.9], z in [64.0, 122.0]) ----
export type DaimaruB1WestKind =
  | 'sweetsWall'
  | 'rikuroCounter'
  | 'rikuroCafe'
  | 'sweetsIsland'
  | 'godivaIsland'
  | 'kiyasuCounter'
  | 'tsuruyaWagashi'
  | 'wagashiSouthWall'
  | 'floorGuideMonolith'

export type DaimaruB1FixtureSpec = {
  readonly id: string
  readonly wing: 'west' | 'east' | 'starbucks'
  readonly kind: string
  readonly jp: string
  readonly en: string
  readonly sub?: string
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly face: 'N' | 'S' | 'E' | 'W'
}

export const daimaruB1WestFixtures: readonly DaimaruB1FixtureSpec[] = [
  // North Sweets Perimeter Row (facing South onto Grand North Sweets Promenade)
  {
    id: 'b1wKonigsKrone',
    wing: 'west',
    kind: 'sweetsWall',
    jp: 'ケーニヒスクローネ',
    en: 'KONIGS KRONE',
    sub: 'KOBE PATISSERIE & CORONET',
    bg: '#4e2b1d',
    fg: '#fae9cd',
    accent: '#d4a359',
    x0: -28.8,
    x1: -17.6,
    z0: 64.36,
    z1: 68.8,
    height: 3.65,
    face: 'S',
  },
  {
    id: 'b1wDojimaRoll',
    wing: 'west',
    kind: 'sweetsWall',
    jp: '堂島ロール Canvas',
    en: 'DOJIMA ROLL CANVAS',
    sub: 'MON CHER · FRESH CREAM ROLL',
    bg: '#f5ede0',
    fg: '#5a3a22',
    accent: '#c88d3a',
    x0: -41.8,
    x1: -29.2,
    z0: 64.36,
    z1: 68.8,
    height: 3.65,
    face: 'S',
  },
  {
    id: 'b1wTsumagari',
    wing: 'west',
    kind: 'sweetsWall',
    jp: 'ツマガリ',
    en: 'PATISSERIE TSUMAGARI',
    sub: 'BAKED SWEETS · COOKIES · CAKES',
    bg: '#2b3e33',
    fg: '#f7f1e3',
    accent: '#cbb079',
    x0: -57.6,
    x1: -42.2,
    z0: 64.36,
    z1: 68.8,
    height: 3.65,
    face: 'S',
  },

  // りくろーおじさんの店 (Cheesecake Dome Counter + Grounded Eat-In Cafe Seating)
  {
    id: 'b1wRikuroCounter',
    wing: 'west',
    kind: 'rikuroCounter',
    jp: 'りくろーおじさんの店',
    en: "RIKURO'S CHEESECAKE",
    sub: 'FRESH BAKED · 大丸梅田ツイン店',
    bg: '#8a2723',
    fg: '#fff7e8',
    accent: '#e5b864',
    x0: -40.6,
    x1: -33.2,
    z0: 73.6,
    z1: 77.6,
    height: 1.48,
    face: 'E',
  },
  {
    id: 'b1wRikuroCafe',
    wing: 'west',
    kind: 'rikuroCafe',
    jp: 'りくろー イートイン',
    en: "RIKURO'S CAFE LOUNGE",
    bg: '#f4ece0',
    fg: '#6b2a22',
    accent: '#c89b52',
    x0: -48.6,
    x1: -42.6,
    z0: 73.6,
    z1: 77.6,
    height: 1.12,
    face: 'S',
  },

  // Central-West Marble Patisserie & Chocolate Island Counters (with suspended white canopies!)
  {
    id: 'b1wHarbs',
    wing: 'west',
    kind: 'sweetsIsland',
    jp: 'ハーブス',
    en: 'HARBS HANDMADE CAKE',
    sub: 'FRESH MILLE CREPE & SEASONAL CAKE',
    bg: '#f8f5ef',
    fg: '#2e2b27',
    accent: '#c6a265',
    x0: -43.6,
    x1: -35.4,
    z0: 82.6,
    z1: 86.4,
    height: 1.45,
    face: 'E',
  },
  {
    id: 'b1wGodiva',
    wing: 'west',
    kind: 'godivaIsland',
    jp: 'ゴディバ ・ モロゾフ',
    en: 'GODIVA & MOROZOFF',
    sub: 'BELGIAN CHOCOLATIER & CUSTARD',
    bg: '#38251d',
    fg: '#f3d9a8',
    accent: '#c99c52',
    x0: -43.6,
    x1: -35.4,
    z0: 90.2,
    z1: 94.0,
    height: 1.45,
    face: 'E',
  },

  // West Boutique Wall (& EARL GREY, Chips & tips, ニュー太陽ノ塔パーラー)
  {
    id: 'b1wEarlGrey',
    wing: 'west',
    kind: 'sweetsWall',
    jp: '& EARL GREY ・ siro',
    en: '& EARL GREY · SIRO',
    sub: 'TEA SWEETS & BUTTER MOCHI',
    bg: '#f6f3ec',
    fg: '#8a6f45',
    accent: '#cbb17a',
    x0: -57.6,
    x1: -52.4,
    z0: 74.2,
    z1: 86.2,
    height: 3.65,
    face: 'E',
  },
  {
    id: 'b1wChipsTips',
    wing: 'west',
    kind: 'sweetsWall',
    jp: 'Chips & tips ・ ラ・メゾン',
    en: 'CHIPS & TIPS · LA MAISON DU R',
    sub: 'UMEDA DE COW MILKY MARKET',
    bg: '#f4f1ea',
    fg: '#33302c',
    accent: '#d8b45c',
    x0: -57.6,
    x1: -52.4,
    z0: 88.6,
    z1: 100.8,
    height: 3.65,
    face: 'E',
  },
  {
    id: 'b1wTaiyo',
    wing: 'west',
    kind: 'sweetsWall',
    jp: 'ニュー太陽ノ塔パーラー',
    en: 'TAIYO NO TO PATISSERIE',
    sub: 'OSAKA RETRO COOKIE TINS & PAPABUBBLE',
    bg: '#7d3028',
    fg: '#fff5e4',
    accent: '#e0b774',
    x0: -57.6,
    x1: -52.4,
    z0: 103.6,
    z1: 118.4,
    height: 3.65,
    face: 'E',
  },

  // South Wagashi & Traditional Confectionery Quarter (喜八洲総本舗, 鶴屋吉信, 小倉山荘)
  {
    id: 'b1wKiyasu',
    wing: 'west',
    kind: 'kiyasuCounter',
    jp: '喜八洲総本舗',
    en: 'KIYASU SOHONPO',
    sub: 'MITARASHI DANGO & TRADITIONAL WAGASHI',
    bg: '#593322',
    fg: '#fff3dd',
    accent: '#d8a65a',
    x0: -35.0,
    x1: -23.6,
    z0: 107.4,
    z1: 111.6,
    height: 1.55,
    face: 'N',
  },
  {
    id: 'b1wTsuruya',
    wing: 'west',
    kind: 'tsuruyaWagashi',
    jp: '鶴屋吉信',
    en: 'TSURUYA YOSHINOBU',
    sub: 'KYOTO WAGASHI · ESTABLISHED 1803',
    bg: '#24324c',
    fg: '#f8f4ea',
    accent: '#c8ad72',
    x0: -48.2,
    x1: -37.8,
    z0: 107.4,
    z1: 111.6,
    height: 1.55,
    face: 'N',
  },
  {
    id: 'b1wWagashiSouth',
    wing: 'west',
    kind: 'wagashiSouthWall',
    jp: '小倉山荘 ・ 福寿園 ・ 桂新堂',
    en: 'OGURA SANSO · FUKUJUEN · KEISHINDO',
    sub: 'KYOTO SENBEI · UJI MATCHA · SHRIMP CRACKERS',
    bg: '#26344a',
    fg: '#f6efe0',
    accent: '#c8a86a',
    x0: -49.8,
    x1: -18.2,
    z0: 117.0,
    z1: 121.6,
    height: 3.65,
    face: 'N',
  },

  // Matte-black FLOOR GUIDE Monolith beside South Escalator & South Ext Lift #31-33
  // (strictly west of lift shaft x0=-19.55 and lift apron x0=-20.0)
  {
    id: 'b1wFloorGuide',
    wing: 'west',
    kind: 'floorGuideMonolith',
    jp: 'FLOOR GUIDE',
    en: 'B1F SWEETS & WAGASHI',
    bg: '#1c1e22',
    fg: '#ffffff',
    accent: '#d4b472',
    x0: -21.6,
    x1: -20.8,
    z0: 104.4,
    z1: 106.0,
    height: 2.35,
    face: 'N',
  },
] as const

// ---- B1F East Deli/Bakery Hall Fixtures (west of diagonal, x in [9.9, eastDeliMaxX(z)]) ----
export const daimaruB1EastFixtures: readonly DaimaruB1FixtureSpec[] = [
  // North Deli & Bakery Wall (red-brown brick piers + travertine D.baguette open oven vitrine!)
  {
    id: 'b1eKakiyasu',
    wing: 'east',
    kind: 'deliBrickWall',
    jp: '柿安ダイニング',
    en: 'KAKIYASU DINING',
    sub: 'GOURMET WAGYU DELI & BENTO',
    bg: '#3b241c',
    fg: '#fae9cd',
    accent: '#c8924f',
    x0: 12.2,
    x1: 21.8,
    z0: 64.36,
    z1: 68.8,
    height: 3.65,
    face: 'S',
  },
  {
    id: 'b1eDBaguette',
    wing: 'east',
    kind: 'dbaguetteOvenWall',
    jp: 'D.baguette ・ ポール・ボキューズ',
    en: 'D.BAGUETTE / PAUL BOCUSE',
    sub: 'BY PARIGOT & DIA · OPEN OVEN BAKERY',
    bg: '#4e3322',
    fg: '#fff7ea',
    accent: '#d49a62',
    x0: 22.4,
    x1: 34.4,
    z0: 64.36,
    z1: 68.8,
    height: 3.65,
    face: 'S',
  },

  // North-Center Salad & Croquette Island (strictly north of East_B2_B1 z0=80.75)
  {
    id: 'b1eRf1',
    wing: 'east',
    kind: 'deliCeramicIsland',
    jp: 'RF1 ・ 神戸コロッケ',
    en: 'RF1 SALAD & KOBE CROQUETTE',
    sub: 'FRESH SOZAI & DELICATESSEN',
    bg: '#244f36',
    fg: '#f6f8f2',
    accent: '#a9cc8e',
    x0: 16.2,
    x1: 26.0,
    z0: 73.6,
    z1: 77.0,
    height: 1.45,
    face: 'W',
  },

  // South-Center 551 Horai Island (strictly south of East_B1_1F z1=89.25, west of diagonal)
  {
    id: 'b1eHorai551',
    wing: 'east',
    kind: 'horaiIsland',
    jp: '551蓬莱',
    en: '551 HORAI OSAKA',
    sub: 'FRESH STEAMED BUTAMAN & SHUMAI',
    bg: '#bc1d2c',
    fg: '#ffffff',
    accent: '#f7d688',
    x0: 15.4,
    x1: 22.8,
    z0: 93.2,
    z1: 97.4,
    height: 1.55,
    face: 'W',
  },

  // South Tonkatsu & Salad Row (strictly inside polygon south edge z=112.0 & diagonal edge)
  {
    id: 'b1eMaisen',
    wing: 'east',
    kind: 'deliBrickWall',
    jp: 'まい泉',
    en: 'TONKATSU MAISEN',
    sub: 'HIROKAMI KATSU SANDO & BENTO',
    bg: '#4b2d22',
    fg: '#fff4e0',
    accent: '#d29c54',
    x0: 11.4,
    x1: 15.6,
    z0: 107.4,
    z1: 111.5,
    height: 3.65,
    face: 'N',
  },
  {
    id: 'b1eWithGreen',
    wing: 'east',
    kind: 'withGreenWall',
    jp: 'WithGreen',
    en: 'WITHGREEN SALAD BOWL',
    sub: 'SEASONAL JAPANESE CRAFT SALADS',
    bg: '#295239',
    fg: '#f6f3e8',
    accent: '#b8d48c',
    x0: 15.8,
    x1: 19.8,
    z0: 107.6,
    z1: 111.5,
    height: 3.65,
    face: 'N',
  },
] as const

// ---- B1F East Lift #7-10 & Starbucks Reserve Cafe Lobby Fixtures (x in [44.5, 51.5]) ----
export const daimaruB1StarbucksFixtures: readonly DaimaruB1FixtureSpec[] = [
  // Deep Forest-Green Portal Piers along x = 45.28..45.62 facing West into b1Lobby
  // (leaving z in [88.8, 93.2] North Forecourt, [93.2, 96.8] Lift #7-10 Apron, & [98.1, 102.3] Cafe Arch OPEN!)
  {
    id: 'b1sbPierNorth',
    wing: 'starbucks',
    kind: 'sbPortalPier',
    jp: 'STARBUCKS RESERVE',
    en: 'STARBUCKS RESERVE CAFE',
    bg: '#1f3c33',
    fg: '#f7eee0',
    accent: '#a8643c',
    x0: 45.28,
    x1: 45.62,
    z0: 87.54,
    z1: 88.8,
    height: 3.72,
    face: 'W',
  },
  {
    id: 'b1sbPierMid',
    wing: 'starbucks',
    kind: 'sbPortalPier',
    jp: 'STARBUCKS RESERVE',
    en: 'STARBUCKS RESERVE CAFE',
    bg: '#1f3c33',
    fg: '#f7eee0',
    accent: '#a8643c',
    x0: 45.28,
    x1: 45.62,
    z0: 96.8,
    z1: 98.1,
    height: 3.72,
    face: 'W',
  },
  {
    id: 'b1sbPierSouth',
    wing: 'starbucks',
    kind: 'sbPortalPier',
    jp: 'STARBUCKS RESERVE',
    en: 'STARBUCKS RESERVE CAFE',
    bg: '#1f3c33',
    fg: '#f7eee0',
    accent: '#a8643c',
    x0: 45.28,
    x1: 45.62,
    z0: 102.3,
    z1: 103.96,
    height: 3.72,
    face: 'W',
  },
  // Rear wall cleanly enclosing behind daimaruEastLift shaft [46.0, 48.4]x[93.8, 96.2]
  {
    id: 'b1sbLiftBackWall',
    wing: 'starbucks',
    kind: 'sbBackWall',
    jp: '東エレベーター',
    en: 'EAST LIFT LOBBY',
    bg: '#1f3c33',
    fg: '#f7eee0',
    accent: '#a8643c',
    x0: 48.55,
    x1: 51.14,
    z0: 93.85,
    z1: 96.15,
    height: 3.72,
    face: 'W',
  },
  // North Reserve Coffee Bean Merch Table & Wall Display (strictly north of lift apron z0=93.4)
  {
    id: 'b1sbMerchTable',
    wing: 'starbucks',
    kind: 'sbMerchTable',
    jp: 'リザーブ コーヒー豆',
    en: 'RESERVE ROASTERY BEANS',
    bg: '#6d472c',
    fg: '#fff7eb',
    accent: '#c89b5c',
    x0: 47.6,
    x1: 49.2,
    z0: 89.2,
    z1: 91.2,
    height: 0.92,
    face: 'W',
  },
  {
    id: 'b1sbMerchShelf',
    wing: 'starbucks',
    kind: 'sbMerchShelf',
    jp: 'スターバックス リザーブ',
    en: 'STARBUCKS RESERVE ROASTERY',
    bg: '#1f3c33',
    fg: '#f7eee0',
    accent: '#a8643c',
    x0: 50.2,
    x1: 51.14,
    z0: 87.86,
    z1: 93.2,
    height: 3.65,
    face: 'W',
  },
  // Caramel-Copper Espresso Bar (#a8643c) + Backlit Monochrome Mountain Mural
  {
    id: 'b1sbEspressoBar',
    wing: 'starbucks',
    kind: 'sbEspressoBar',
    jp: 'スターバックス リザーブ カフェ',
    en: 'STARBUCKS RESERVE CAFE',
    sub: 'ESPRESSO BAR · POUR OVER · BAKERY',
    bg: '#1f3c33',
    fg: '#f7eee0',
    accent: '#a8643c',
    x0: 49.3,
    x1: 51.14,
    z0: 97.4,
    z1: 103.3,
    height: 3.65,
    face: 'W',
  },
  // Grounded Espresso Lounge Table & Chairs (strictly inside south cafe lounge)
  {
    id: 'b1sbLoungeTable',
    wing: 'starbucks',
    kind: 'sbLoungeTable',
    jp: 'リザーブ ラウンジ席',
    en: 'ESPRESSO LOUNGE SEATING',
    bg: '#4b3324',
    fg: '#f7eee0',
    accent: '#a8643c',
    x0: 46.5,
    x1: 47.9,
    z0: 101.6,
    z1: 103.0,
    height: 0.88,
    face: 'N',
  },
] as const

// Perimeter structural wall segments (axis-aligned & angled diagonal walls)
export type DaimaruWallSeg = {
  readonly id: string
  readonly y: -12 | -6
  readonly cx: number
  readonly cz: number
  readonly w: number
  readonly d: number
  readonly yaw: number
  readonly height: number
  readonly finish: 'b2Navy' | 'b2Greige' | 'b1WestMarble' | 'b1EastBrick' | 'b1StarbucksGreen'
}

function makeWall(
  id: string,
  y: -12 | -6,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  height: number,
  finish: DaimaruWallSeg['finish'],
): DaimaruWallSeg {
  return { id, y, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, yaw: 0, height, finish }
}

function makeAngledWall(
  id: string,
  y: -12 | -6,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  thickness: number,
  height: number,
  finish: DaimaruWallSeg['finish'],
): DaimaruWallSeg {
  const dx = bx - ax
  const dz = bz - az
  const len = Math.hypot(dx, dz)
  const yaw = Math.atan2(dx, dz)
  // Inward normal to the left (west-north) of vector (dx, dz), inset 0.04 m from slab border
  const nx = -dz / len
  const nz = dx / len
  return {
    id,
    y,
    cx: (ax + bx) / 2 + nx * (thickness / 2 + 0.04),
    cz: (az + bz) / 2 + nz * (thickness / 2 + 0.04),
    w: thickness,
    d: len,
    yaw,
    height,
    finish,
  }
}

export const daimaruBasementPerimeterWalls: readonly DaimaruWallSeg[] = [
  // B2F (y = -12): Continuous 4-sided perimeter enclosure (inset 0.04 m from outer slab edges -> zero coplanar with borders!)
  makeWall('b2WallNorthEast', DAIMARU_B2_Y, YAMADA_ZONE_SPLIT_X, 51.46, 64.04, 64.36, 3.65, 'b2Navy'),
  makeWall('b2WallNorthWest', DAIMARU_B2_Y, -57.96, YAMADA_ZONE_SPLIT_X, 64.04, 64.36, 3.65, 'b2Greige'),
  makeWall('b2WallSouthEast', DAIMARU_B2_Y, YAMADA_ZONE_SPLIT_X, 51.46, 109.14, 109.46, 3.65, 'b2Navy'),
  makeWall('b2WallSouthWest', DAIMARU_B2_Y, -57.96, YAMADA_ZONE_SPLIT_X, 109.14, 109.46, 3.65, 'b2Greige'),
  makeWall('b2WallWest', DAIMARU_B2_Y, -57.96, -57.64, 64.36, 109.14, 3.65, 'b2Greige'),
  makeWall('b2WallEast', DAIMARU_B2_Y, 51.14, 51.46, 64.36, 109.14, 3.65, 'b2Navy'),

  // B1F West Sweets Hall (y = -6): Inset 0.04 m from outer slab edges & clear of x=-16 border
  makeWall('b1wWallNorth', DAIMARU_B1_Y, -57.96, -15.94, 64.04, 64.34, 3.72, 'b1WestMarble'),
  makeWall('b1wWallWest', DAIMARU_B1_Y, -57.96, -57.66, 64.34, 121.66, 3.72, 'b1WestMarble'),
  makeWall('b1wWallSouth', DAIMARU_B1_Y, -57.96, -16.06, 121.66, 121.96, 3.72, 'b1WestMarble'),
  // East partition wall inset strictly west of x = -15.90 (zero coplanar with Crost & borders!)
  makeWall('b1wWallEast1', DAIMARU_B1_Y, -16.24, -15.94, 64.34, 78.0, 3.72, 'b1WestMarble'),
  // Open Portal 1: z in [78.0, 81.6]
  makeWall('b1wWallEast2', DAIMARU_B1_Y, -16.24, -15.94, 81.6, 97.8, 3.72, 'b1WestMarble'),
  // Open Portal 2: z in [97.8, 101.4]
  makeWall('b1wWallEast3', DAIMARU_B1_Y, -16.24, plazaLift.x1, 101.4, steps70.z0, 3.72, 'b1WestMarble'),
  makeWall('b1wStairBase', DAIMARU_B1_Y, -16.24, plazaLift.x1, steps70.z0, steps70.z1, 2.37, 'b1WestMarble'),
  makeWall('b1wStairReturn', DAIMARU_B1_Y, -16.24, plazaLift.x1, steps70.z1, plazaLift.z0, 3.72, 'b1WestMarble'),
  makeWall('b1wWallEast4', DAIMARU_B1_Y, -16.24, plazaLift.x1, plazaLift.exitEnd, 121.66, 3.72, 'b1WestMarble'),
  // The lift is a public recess. The flanking confectionery counters are not entrances.
  makeWall('b1wLiftNorth', DAIMARU_B1_Y, plazaLift.x0, -16.24, plazaLift.z0 - .24, plazaLift.z0, 3.72, 'b1WestMarble'),
  makeWall('b1wLiftWest', DAIMARU_B1_Y, plazaLift.x0, plazaLift.x0 + .24, plazaLift.z0, plazaLift.z1, 3.72, 'b1WestMarble'),
  makeWall('b1wLiftSouth', DAIMARU_B1_Y, plazaLift.x0, -16.24, plazaLift.z1, plazaLift.z1 + .24, 3.72, 'b1WestMarble'),

  // B1F East Deli/Bakery Hall (y = -6): Inset 0.04 m from outer slab edges & clear of x=9.9 border
  makeWall('b1eWallNorth', DAIMARU_B1_Y, 9.94, 36.96, 64.04, 64.34, 3.72, 'b1EastBrick'),
  makeWall('b1eWallSouth', DAIMARU_B1_Y, 9.94, 20.54, 111.66, 111.96, 3.72, 'b1EastBrick'),
  // West partition wall inset strictly east of x = 9.90 (zero coplanar with Crost & borders!)
  makeWall('b1eWallWest1', DAIMARU_B1_Y, 9.94, 10.26, 64.34, 77.5, 3.72, 'b1EastBrick'),
  // Open Portal 3: z in [77.5, 81.1]
  makeWall('b1eWallWest2', DAIMARU_B1_Y, 9.94, 10.26, 81.1, 90.8, 3.72, 'b1EastBrick'),
  // Open Portal 4: z in [90.8, 94.4]
  makeWall('b1eWallWest3', DAIMARU_B1_Y, 9.94, 10.26, 94.4, steps71.z0, 3.72, 'b1EastBrick'),
  makeWall('b1eWallWest4', DAIMARU_B1_Y, 9.94, 10.26, steps71.z1, 111.66, 3.72, 'b1EastBrick'),
  // East Diagonal Brick Perimeter Wall strictly inset 0.04 m inside East Deli polygon
  makeWall('b1eWallEastN', DAIMARU_B1_Y, 36.66, 36.96, 64.34, 69.96, 3.72, 'b1EastBrick'),
  makeAngledWall('b1eWallDiag1', DAIMARU_B1_Y, 37.0, 70.0, 25.0, 102.0, 0.3, 3.72, 'b1EastBrick'),
  makeAngledWall('b1eWallDiag2', DAIMARU_B1_Y, 25.0, 102.0, 20.6, 112.0, 0.3, 3.72, 'b1EastBrick'),

  // B1F East Lift #7-10 & Starbucks Reserve Lobby (inset 0.04 m from N/E/S slab borders; disjoint from west portal piers!)
  makeWall('b1sbWallNorth', DAIMARU_B1_Y, 45.64, 51.46, 87.54, 87.84, 3.72, 'b1StarbucksGreen'),
  makeWall('b1sbWallEast', DAIMARU_B1_Y, 51.16, 51.46, 87.84, 103.66, 3.72, 'b1StarbucksGreen'),
  makeWall('b1sbWallSouth', DAIMARU_B1_Y, 45.64, 51.46, 103.66, 103.96, 3.72, 'b1StarbucksGreen'),
] as const

// ----------------------------------------------------------------------------
// 3. Floorplan Registration (All Slabs style: 'gallery', Escalators, Colliders)
// ----------------------------------------------------------------------------
export const daimaruBasementPlan = floorplan()
const g = daimaruBasementPlan.at()

// 3a. Walkable Slabs — STRICTLY style: 'gallery' (NEVER 'subway'!)
g.floor(
  DAIMARU_B2_Y,
  DAIMARU_B2_BOUNDS.x0,
  DAIMARU_B2_BOUNDS.z0,
  DAIMARU_B2_BOUNDS.x1,
  DAIMARU_B2_BOUNDS.z1,
  'gallery',
)
g.floor(
  DAIMARU_B1_Y,
  DAIMARU_B1_WEST_BOUNDS.x0,
  DAIMARU_B1_WEST_BOUNDS.z0,
  DAIMARU_B1_WEST_BOUNDS.x1,
  DAIMARU_B1_WEST_BOUNDS.z1,
  'gallery',
)
g.polygon(DAIMARU_B1_Y, [...DAIMARU_B1_EAST_POLY], 'gallery')
g.floor(
  DAIMARU_B1_Y,
  DAIMARU_B1_STARBUCKS_BOUNDS.x0,
  DAIMARU_B1_STARBUCKS_BOUNDS.z0,
  DAIMARU_B1_STARBUCKS_BOUNDS.x1,
  DAIMARU_B1_STARBUCKS_BOUNDS.z1,
  'gallery',
)

// 3b. 5 Paired Escalators (B2F <-> B1F & B1F <-> 1F)
for (const esc of daimaruBasementEscalators) {
  g.stairs(esc.fromY, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', esc.rise)
}

// 3c. Collision Solids (Every perimeter wall + every body-height shop, island, pier & table)
for (const w of daimaruBasementPerimeterWalls) {
  g.block(w.y, w.cx, w.cz, w.w, w.d, w.yaw, w.height)
}
for (const f of daimaruB2Fixtures) {
  g.block(DAIMARU_B2_Y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}
for (const f of [...daimaruB1WestFixtures, ...daimaruB1EastFixtures, ...daimaruB1StarbucksFixtures]) {
  g.block(DAIMARU_B1_Y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// 3d. Walkable Pedestrian Circulation Lanes (strictly centered in open >= 2.8 m aisles)
// B2F East/Central Organic Market & West Food-Court Boulevards
g.lane(DAIMARU_B2_Y, -48.0, 71.8, 41.0, 71.8, 16) // North Food Court -> Market Promenade
g.lane(DAIMARU_B2_Y, -34.0, 86.6, 41.5, 86.6, 16) // Central E-W Main Boulevard
g.lane(DAIMARU_B2_Y, -34.0, 103.6, 41.0, 103.6, 12) // South Market & Bakery Boulevard
g.lane(DAIMARU_B2_Y, 41.5, 72.0, 41.5, 98.0, 8) // East Lift #7-10 & Cashier Concourse
g.lane(DAIMARU_B2_Y, 12.2, 71.8, 12.2, 103.6, 8) // Central-East Cross Aisle
g.lane(DAIMARU_B2_Y, -17.0, 71.8, -17.0, 103.6, 8) // Market <-> Food Court Transition Spine
g.lane(DAIMARU_B2_Y, -49.5, 72.0, -49.5, 92.0, 6) // Wine Lounge & Slanted Rack Aisle
// B1F West Sweets Hall Promenade
g.lane(DAIMARU_B1_Y, -50.2, 71.2, -18.0, 71.2, 10) // North Sweets Promenade
g.lane(DAIMARU_B1_Y, -50.2, 71.2, -50.2, 114.2, 10) // West Boutique Promenade
g.lane(DAIMARU_B1_Y, -33.2, 80.0, -33.2, 97.5, 6) // Mid Patisserie Cross Aisle
g.lane(DAIMARU_B1_Y, -18.0, 72.0, -18.0, 101.0, 8) // East Portal Promenade (connects both West Crost portals!)
g.lane(DAIMARU_B1_Y, -50.2, 114.2, -20.0, 114.2, 8) // South Wagashi Promenade
// B1F East Deli/Bakery Hall Promenade
g.lane(DAIMARU_B1_Y, 12.6, 71.2, 33.0, 71.2, 8) // North Deli & D.baguette Promenade
g.lane(DAIMARU_B1_Y, 12.6, 71.2, 12.6, 104.5, 10) // West Portal Boulevard (connects both East Crost portals!)
g.lane(DAIMARU_B1_Y, 12.6, 101.2, 22.8, 101.2, 6) // South 551 / Maisen / WithGreen Cross Aisle

// 3e. Searchable Destination Pins (4 concise landmarks; ZERO CJK in en strings!)
g.pin(
  DAIMARU_B2_Y,
  20.0,
  86.8,
  'daimaruYamadaB2f',
  'mall',
  'B2F ヤマダストアー大阪 梅田店',
  'Daimaru B2F Yamada Store Osaka Umeda',
  '大丸梅田店 B2F ヤマダストアー大阪 梅田店',
  '2026 年 12 月 12 日全层开业的自然有机超市旗舰店，深蓝白条纹天棚配爱迪生吊灯与光面深蓝方砖标语柱，汇集有机蔬果鲜鱼和牛、富泽商店与多通道收银区。',
  'Full-floor organic gourmet supermarket opened December 2026 under navy-and-white striped ceilings with Edison bulb pendants and glossy navy slogan piers, featuring local produce, seafood, wagyu, Tomizawa Shoten and multi-lane checkouts.',
)

g.pin(
  DAIMARU_B2_Y,
  -36.5,
  72.0,
  'daimaruYamadaFoodB2f',
  'mall',
  'B2F ヤマダストアー 寿司・ピザ・ワイン',
  'Daimaru B2F Yamada Store Sushi, Pizza & Wine',
  '大丸梅田店 B2F ヤマダストアー 寿司・ピザ・ワイン',
  'ヤマダストアー西侧美食与酒饮区，汇集白木暖帘立食寿司、不锈钢波纹板特制披萨、自助品酒机与可可瓷砖堂食酒廊、斜架葡萄酒市集、手作烘焙及现烘咖啡。',
  'West dining and wine wing of Yamada Store B2F featuring the timber standing sushi booth, hammered-steel special pizza kitchen, self-serve wine tasting bar and cocoa-tile lounge, slanted wine market, artisan bakery and coffee roasters.',
)

g.pin(
  DAIMARU_B1_Y,
  -24.0,
  95.5,
  'daimaruGochiparaWestB1f',
  'mall',
  'B1F ごちそうパラダイス 西・和洋菓子',
  'Daimaru B1F Gochiso Paradise West Sweets',
  '大丸梅田店 B1F ごちそうパラダイス 西（和洋菓子）',
  '大丸梅田店地下一层西侧和洋果子馆，白大理石地面配炭灰与镜面交替天花及发光圆环吊灯，汇集老爷爷芝士蛋糕堂食双店、堂岛卷、ツマガリ、HARBS、喜八洲与深靛暖帘鹤屋吉信。',
  'West confectionery hall of Daimaru Umeda Gochiso Paradise B1F finished in white marble, charcoal-and-mirror ceiling strips and luminous ring chandeliers, home to Rikuro cheesecake cafe, Dojima Roll, Tsumagari, HARBS, Kiyasu and Tsuruya Yoshinobu.',
)

g.pin(
  DAIMARU_B1_Y,
  47.2,
  99.6,
  'daimaruStarbucksReserveB1f',
  'mall',
  'B1F スターバックス リザーブ / 惣菜',
  'Daimaru B1F Starbucks Reserve & Deli',
  '大丸梅田店 B1F スターバックス リザーブ カフェ',
  '毗邻大丸东侧电梯厅与地下斜向通道的星巴克臻选咖啡馆，标志性森林绿拱门配焦糖铜吧台与单色山峦壁画；经中央南厅东入口亦可直达红砖风情熟食烘焙馆。',
  'Starbucks Reserve Cafe beside the Daimaru East elevator lobby and B1 diagonal passage, framed by a deep forest-green bronze arch, caramel-copper bar and monochrome mountain mural; the red-brick deli and bakery hall connects via the Central South east portals.',
)

// ----------------------------------------------------------------------------
// 4. Required Canonical Exports
// ----------------------------------------------------------------------------
export const daimaruBasementAreas: readonly Area[] = daimaruBasementPlan.areas
export const daimaruBasementObstacles: readonly Rect[] = daimaruBasementPlan.fixtures
export const daimaruBasementRamps: readonly Ramp[] = daimaruBasementPlan.ramps
export const daimaruBasementLanes: readonly Lane[] = daimaruBasementPlan.lanes
export const daimaruBasementPlaces: readonly Place[] = daimaruBasementPlan.pins

const b2ToB1Ramps = daimaruBasementRamps.filter((r) => r.from.y === DAIMARU_B2_Y)
const b1WestUpRamps = daimaruBasementRamps.filter((r) => r.from.y === DAIMARU_B1_Y && r.from.x < 0)
const b1EastUpRamps = daimaruBasementRamps.filter((r) => r.from.y === DAIMARU_B1_Y && r.from.x > 0)

export const daimaruBasementCameraCeilings: readonly {
  readonly id: string
  readonly outline: Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly ramps: readonly Ramp[]
}[] = [
  // B2F full continuous floor (ceil underside -8.35 -> clear 3.45, top -6.0)
  {
    id: 'daimaruB2Yamada',
    outline: [
      [DAIMARU_B2_BOUNDS.x0, DAIMARU_B2_BOUNDS.z0],
      [DAIMARU_B2_BOUNDS.x1, DAIMARU_B2_BOUNDS.z0],
      [DAIMARU_B2_BOUNDS.x1, DAIMARU_B2_BOUNDS.z1],
      [DAIMARU_B2_BOUNDS.x0, DAIMARU_B2_BOUNDS.z1],
    ],
    y: DAIMARU_B2_Y,
    clear: 3.45,
    top: -6.0,
    ramps: b2ToB1Ramps,
  },
  // B1F West Sweets Hall (ceil underside -2.28 -> clear 3.50, top 0.0)
  {
    id: 'daimaruB1WestSweets',
    outline: [
      [DAIMARU_B1_WEST_BOUNDS.x0, DAIMARU_B1_WEST_BOUNDS.z0],
      [DAIMARU_B1_WEST_BOUNDS.x1, DAIMARU_B1_WEST_BOUNDS.z0],
      [DAIMARU_B1_WEST_BOUNDS.x1, DAIMARU_B1_WEST_BOUNDS.z1],
      [DAIMARU_B1_WEST_BOUNDS.x0, DAIMARU_B1_WEST_BOUNDS.z1],
    ],
    y: DAIMARU_B1_Y,
    clear: 3.5,
    top: 0.0,
    ramps: [...b1WestUpRamps, steps70.r],
  },
  // B1F East Deli/Bakery Hall west of diagonal (ceil underside -2.28 -> clear 3.50, top 0.0)
  {
    id: 'daimaruB1EastDeli',
    outline: [...DAIMARU_B1_EAST_POLY],
    y: DAIMARU_B1_Y,
    clear: 3.5,
    top: 0.0,
    ramps: [...b1EastUpRamps, steps71.r],
  },
  // B1F East Lift #7-10 & Starbucks Reserve Lobby (starts east of b1Lobby x=45.2 so zero overlap)
  {
    id: 'daimaruB1StarbucksReserve',
    outline: [
      [45.2, DAIMARU_B1_STARBUCKS_BOUNDS.z0],
      [DAIMARU_B1_STARBUCKS_BOUNDS.x1, DAIMARU_B1_STARBUCKS_BOUNDS.z0],
      [DAIMARU_B1_STARBUCKS_BOUNDS.x1, DAIMARU_B1_STARBUCKS_BOUNDS.z1],
      [45.2, DAIMARU_B1_STARBUCKS_BOUNDS.z1],
    ],
    y: DAIMARU_B1_Y,
    clear: 3.5,
    top: 0.0,
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 5. Store Staff (inside counter blocks) & Walkable Evening Meeting Points
// ----------------------------------------------------------------------------
const pi = Math.PI
const halfPi = pi / 2

export const daimaruBasementStaff: readonly (Spawn & { readonly role: 'food' | 'retail' })[] = [
  // B2F Yamada Store
  { x: 42.5, y: DAIMARU_B2_Y, z: 66.5, yaw: 0, role: 'retail' }, // Tomizawa Shoten
  { x: 39.3, y: DAIMARU_B2_Y, z: 100.9, yaw: pi, role: 'retail' }, // INFO service desk
  { x: 47.0, y: DAIMARU_B2_Y, z: 107.0, yaw: pi, role: 'retail' }, // Delivery counter
  { x: 33.9, y: DAIMARU_B2_Y, z: 90.9, yaw: -halfPi, role: 'retail' }, // Cashier North
  { x: 33.9, y: DAIMARU_B2_Y, z: 96.7, yaw: -halfPi, role: 'retail' }, // Cashier South
  { x: -44.8, y: DAIMARU_B2_Y, z: 67.2, yaw: 0, role: 'food' }, // Standing SUSHI chef
  { x: -34.8, y: DAIMARU_B2_Y, z: 67.2, yaw: 0, role: 'food' }, // YAMADA'S SPECIAL PIZZA chef
  { x: -25.5, y: DAIMARU_B2_Y, z: 67.2, yaw: 0, role: 'food' }, // KYOWA'S COFFEE barista
  { x: -48.0, y: DAIMARU_B2_Y, z: 107.4, yaw: pi, role: 'food' }, // Bakery counter
  // B1F West Sweets Hall
  { x: -36.8, y: DAIMARU_B1_Y, z: 75.6, yaw: halfPi, role: 'food' }, // Rikuro's Cheesecake
  { x: -35.5, y: DAIMARU_B1_Y, z: 66.8, yaw: 0, role: 'food' }, // Dojima Roll Canvas
  { x: -39.5, y: DAIMARU_B1_Y, z: 84.5, yaw: halfPi, role: 'food' }, // HARBS
  { x: -29.3, y: DAIMARU_B1_Y, z: 109.5, yaw: pi, role: 'food' }, // Kiyasu Sohonpo
  { x: -43.0, y: DAIMARU_B1_Y, z: 109.5, yaw: pi, role: 'food' }, // Tsuruya Yoshinobu
  // B1F East Deli/Bakery Hall & Starbucks Reserve Cafe
  { x: 17.0, y: DAIMARU_B1_Y, z: 66.8, yaw: 0, role: 'food' }, // Kakiyasu Dining
  { x: 28.4, y: DAIMARU_B1_Y, z: 66.8, yaw: 0, role: 'food' }, // D.baguette / Paul Bocuse
  { x: 21.0, y: DAIMARU_B1_Y, z: 75.3, yaw: -halfPi, role: 'food' }, // RF1
  { x: 19.1, y: DAIMARU_B1_Y, z: 95.3, yaw: -halfPi, role: 'food' }, // 551 Horai
  { x: 50.2, y: DAIMARU_B1_Y, z: 100.3, yaw: -halfPi, role: 'food' }, // Starbucks Reserve Barista
] as const

export const daimaruBasementMeetingPoints: readonly Spawn[] = [
  // B2F Yamada Store Organic Market & West Food-Court / Wine / Bakery
  { x: 22.8, y: DAIMARU_B2_Y, z: 73.2, yaw: 0 }, // Browsing seafood chiller & Why Organic pier
  { x: 28.8, y: DAIMARU_B2_Y, z: 93.8, yaw: halfPi }, // Approaching Cashier bank from market
  { x: 42.6, y: DAIMARU_B2_Y, z: 76.5, yaw: halfPi }, // Browsing Tomizawa Shoten baking aisle
  { x: -2.8, y: DAIMARU_B2_Y, z: 81.4, yaw: pi }, // Admiring FLO RAL corner bouquets
  { x: -44.8, y: DAIMARU_B2_Y, z: 71.2, yaw: pi }, // Queuing at Standing SUSHI bar
  { x: -34.8, y: DAIMARU_B2_Y, z: 71.2, yaw: pi }, // Ordering at YAMADA'S SPECIAL PIZZA
  { x: -25.5, y: DAIMARU_B2_Y, z: 71.2, yaw: pi }, // Pouring Locally Roasted COFFEE
  { x: -38.8, y: DAIMARU_B2_Y, z: 75.8, yaw: -halfPi }, // Tasting at Self-Serve WINE bar
  { x: -42.5, y: DAIMARU_B2_Y, z: 85.8, yaw: pi }, // Choosing bottles at slanted oak wine racks
  { x: -48.5, y: DAIMARU_B2_Y, z: 100.8, yaw: -halfPi }, // Shopping YAMADA STORE BAKERY
  // B1F West Sweets Hall
  { x: -31.2, y: DAIMARU_B1_Y, z: 75.6, yaw: -halfPi }, // Watching Rikuro's fresh baked cheesecakes
  { x: -35.5, y: DAIMARU_B1_Y, z: 71.0, yaw: pi }, // Browsing Dojima Roll Canvas
  { x: -33.2, y: DAIMARU_B1_Y, z: 84.5, yaw: -halfPi }, // Browsing HARBS cake counter
  { x: -29.3, y: DAIMARU_B1_Y, z: 105.4, yaw: 0 }, // Queueing at Kiyasu Sohonpo under ring chandeliers
  { x: -43.0, y: DAIMARU_B1_Y, z: 105.4, yaw: 0 }, // Admiring Tsuruya Yoshinobu indigo wagashi noren
  // B1F East Deli/Bakery Hall & Starbucks Reserve Cafe
  { x: 28.4, y: DAIMARU_B1_Y, z: 71.0, yaw: pi }, // Watching D.baguette open bakery oven
  { x: 14.2, y: DAIMARU_B1_Y, z: 75.3, yaw: halfPi }, // Browsing RF1 salad island
  { x: 13.4, y: DAIMARU_B1_Y, z: 95.3, yaw: halfPi }, // Queueing at 551 Horai
  { x: 17.6, y: DAIMARU_B1_Y, z: 105.4, yaw: 0 }, // Ordering at WithGreen / Maisen
  { x: 47.6, y: DAIMARU_B1_Y, z: 99.6, yaw: halfPi }, // Ordering at Starbucks Reserve caramel-copper bar
] as const
