import type { Area, Lane, Place, Point, Ramp, Rect, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

// ============================================================================
// Phase 5 — LUCUA SOUTH 12F–13F ("LUCUA キャラクターズワールド") Flagship
// Character Worlds, Official 2026-12-15 Hoardings ("coming soon" &
// SQUARE ENIX NEXUS "2026.12.23 OPEN") & 8 Paired Escalator Flights
// (11F->12F, 12F->13F, and 13F->14F East + South Dock into sunLayout.ts).
//
// Pure-Node spatial & collision contract (ZERO Three.js / core/art.ts imports;
// runnable under Node --experimental-strip-types).
//
// Verified 2026-12-15 reality (official LUCUA SOUTH 12F & 13F maps archived
// in references/osaka/01_osaka-station-city/south-gate-daimaru/maps/
// floor_{12,13}f_lucua_south_ja.webp + 15 visually audited 2023–2026 photos):
//   - 12F (y = 45): Dark charcoal ceiling (underside 50.48) w/ warm linear LED
//     coves & warm-grey floor. Center hero JUMP SHOP, NE walk-in PUPPET SUNSUN
//     STORE, N-Center NARUMIYA HAPPY PARK & Sirotan, Far-West walk-in STAR WARS
//     STORE by BENELIC, SW walk-in LEGO Store, Sylvanian Families Premium (N of
//     West Esc), EVERYTHING MINECRAFT (S of West Esc), ULTRAMAN STORE (S of East
//     Esc), Acchi-Kocchi Journal (N of East Esc), Token Ranbu Yorozuya Honpo
//     (E wall), NHK Character Shop, Pop-Up Shop, East Restrooms & South Wing
//     official LUCUA SOUTH "coming soon" hoarding (keeping #31-33 lift apron &
//     SE curved glass overlook completely open).
//   - 13F (y = 51): Bright warm-off-white gallery ceiling (underside 55.45) w/
//     matte-grey/vivid-orange suspended "LUCUA キャラクターズワールド" blades &
//     pale warm-beige floor. Exact official 13F map positions:
//       * Far-West vertical bay: SQUARE ENIX NEXUS "2026.12.23 OPEN" hoarding
//       * NW bay (N of West Esc): POP MART (11/24 NEW)
//       * S of West Esc: CAPCOM STORE & CAFE UMEDA (retail + cobalt banquette cafe)
//       * SW L-shaped bay (wrapping S of Capcom next to #31-33): Harry Potter
//         Mahoudokoro (11/24 NEW — midnight-navy ceiling & herringbone walnut floor)
//       * N-Center: Anpanman Kids Collection
//       * Center strip: Tomica Plarail Shop
//       * Center-South: ? Info + Coin Lockers (N of South Esc), Event Space (S of
//         South Esc), ONE PIECE Mugiwara Store (South-Center)
//       * NE mega flagship (wrapping East Esc): Pokemon Center OSAKA
//       * SE mega flagship (wrapping SE curved glass overlook): Nintendo OSAKA
//   - All walkable slabs use style: 'gallery' and match the proven Phase 4
//     building envelopes (0 exterior protrusion!).
// ============================================================================

export type Bounds2D = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type Lucua1213FloorY = 45 | 51
export type Lucua1213FaceDir = 'north' | 'south' | 'east' | 'west'

export type Lucua1213EscalatorSpec = {
  readonly id:
    | 'east11to12'
    | 'south11to12'
    | 'west11to12'
    | 'east12to13'
    | 'south12to13'
    | 'west12to13'
    | 'east13to14'
    | 'south13to14'
  readonly stack: 'east' | 'south' | 'west'
  readonly fromY: 39 | 45 | 51
  readonly toY: 45 | 51 | 56
  readonly fromFloor: '11F' | '12F' | '13F'
  readonly toFloor: '12F' | '13F' | '14F'
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly rise: 5 | 6
  readonly upJp: string
  readonly upEn: string
  readonly downJp: string
  readonly downEn: string
}

export type Lucua1213ShopTheme =
  | 'fantasyIndigo'
  | 'narumiyaPink'
  | 'sirotanWhite'
  | 'sylvanianCottage'
  | 'minecraftVoxel'
  | 'acchiTimber'
  | 'tokenHinoki'
  | 'nhkBright'
  | 'popupColorful'
  | 'restroomDark'
  | 'anpanmanWarm'

export type Lucua1213ShopSpec = {
  readonly id: string
  readonly y: Lucua1213FloorY
  readonly name: string
  readonly jp: string
  readonly sub: string
  readonly theme: Lucua1213ShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: Lucua1213FaceDir
  readonly secondaryFront?: Lucua1213FaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub?: string
  readonly accent?: string
}

export type Lucua1213FixtureKind =
  | 'expressCore'
  | 'perimeterWall'
  | 'column'
  | 'guideMonolith'
  | 'panoramicBench'
  // 12F Hoarding & Walk-In Showpiece Fixtures
  | 'comingSoonHoarding'
  | 'jumpPortalPost'
  | 'jumpPillar'
  | 'jumpCenterPlinth'
  | 'jumpGondola'
  | 'jumpCounter'
  | 'sunsunBackWall'
  | 'sunsunEastWall'
  | 'sunsunCloudColumn'
  | 'sunsunBrickPlinth'
  | 'sunsunPlushIsland'
  | 'starWarsMonolith'
  | 'starWarsBackWall'
  | 'starWarsIsland'
  | 'legoPickBuildWall'
  | 'legoBrickPlinth'
  | 'legoCounter'
  | 'ultramanBackWall'
  | 'ultramanCounter'
  | 'narumiyaIsland'
  // 13F Hoarding & Walk-In Flagship Fixtures
  | 'squareEnixHoarding'
  | 'nintendoHeroColumn'
  | 'nintendoGalleryWall'
  | 'nintendoMotifPlinth'
  | 'nintendoTable'
  | 'nintendoCounter'
  | 'pokemonPerimeterWall'
  | 'pokemonCenterPlinth'
  | 'pokemonPlushIsland'
  | 'pokemonCounter'
  | 'onePieceLettersOne'
  | 'onePieceLettersPiece'
  | 'onePieceBackWall'
  | 'capcomPortalPost'
  | 'capcomStonePillar'
  | 'capcomRetailIsland'
  | 'capcomCafeWall'
  | 'capcomBanquette'
  | 'capcomCafeTable'
  | 'capcomCafeCounter'
  | 'hpPortalPost'
  | 'hpBookcaseWall'
  | 'hpWinterTree'
  | 'hpDecorTable'
  | 'hpWandCounter'
  | 'popMartBackWall'
  | 'popMartSculpturePlinth'
  | 'popMartTable'
  | 'tomicaShelf'
  | 'tomicaDioramaTable'
  | 'tomicaCounter'
  | 'infoDesk13f'
  | 'coinLockers13f'
  | 'eventSpacePlinth'

export type Lucua1213FixtureSpec = {
  readonly id: string
  readonly y: Lucua1213FloorY
  readonly kind: Lucua1213FixtureKind
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front?: Lucua1213FaceDir
  readonly variant?: number
  readonly solid?: boolean
}

export type Lucua1213CameraCeiling = {
  readonly id: string
  readonly y: Lucua1213FloorY
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type Lucua1213StaffSpec = Spawn & { readonly role: 'retail' | 'food' }

// ----------------------------------------------------------------------------
// 1. Floor Elevations, Strict Ceiling Heights & Walkable Envelopes
// ----------------------------------------------------------------------------

export const LUCUA_12F_Y: Lucua1213FloorY = 45
export const LUCUA_13F_Y: Lucua1213FloorY = 51

export const LUCUA_1213_FLOORS: readonly Lucua1213FloorY[] = [
  LUCUA_12F_Y,
  LUCUA_13F_Y,
] as const

// Ceiling underside & top strictly <= y_above - 0.30 m below auto-soffit (y_above - 0.16)
export const LUCUA_1213_CEILINGS: Readonly<
  Record<
    Lucua1213FloorY,
    {
      readonly underside: number
      readonly top: number
      readonly clear: number
      readonly cameraClear: number
      readonly cameraTop: number
    }
  >
> = {
  45: { underside: 50.48, top: 50.58, clear: 5.48, cameraClear: 5.25, cameraTop: 50.8 },
  51: { underside: 55.45, top: 55.54, clear: 4.45, cameraClear: 4.28, cameraTop: 55.8 },
} as const

// Exact walkable rectangular envelopes matching proven Phase 4 footprint (ZERO exterior protrusion!)
export const LUCUA_1213_MAIN_RECT: Bounds2D = {
  x0: -62.2,
  x1: 57.5,
  z0: 63.4,
  z1: 103.4,
}

export const LUCUA_1213_SOUTH_BAY: Bounds2D = {
  x0: -49.5,
  x1: 16.0,
  z0: 103.4,
  z1: 111.4,
}

export const LUCUA_1213_SW_ALCOVE: Bounds2D = {
  x0: -62.2,
  x1: -49.5,
  z0: 103.4,
  z1: 119.2,
}

export const LUCUA_1213_SE_STEPPED_WING: Bounds2D = {
  x0: 16.0,
  x1: 38.03,
  z0: 103.4,
  z1: 119.26,
}

// Exact 12-vertex SE Curved Glass Panoramic Polygon (>= 0.55 m inset inside corner() glass!)
export const LUCUA_1213_SE_CURVED_POLY: readonly Point[] = [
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

// Disjoint 13-vertex SE Curved Glass ceiling cap polygon (strictly outside MAIN_RECT & SE_STEPPED_WING -> 0 coplanar!)
export const LUCUA_1213_SE_CURVED_CEIL_POLY: readonly Point[] = [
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

// Protected lift shafts & aprons across 12F–13F (100% clear of all shops, hoardings & fixtures!)
export const LUCUA_1213_LIFT_ZONES = {
  eastShaft: { x0: 46.0, x1: 48.4, z0: 93.8, z1: 96.2 } as Bounds2D,
  eastApron: { x0: 43.1, x1: 46.0, z0: 93.4, z1: 96.6 } as Bounds2D,
  southExtShaft: { x0: -19.55, x1: -17.35, z0: 104.07, z1: 106.43 } as Bounds2D,
  southExtApron: { x0: -20.0, x1: -16.9, z0: 101.2, z1: 104.07 } as Bounds2D,
  expressShaft: { x0: 8.55, x1: 11.45, z0: 80.55, z1: 83.45 } as Bounds2D,
} as const

// ----------------------------------------------------------------------------
// 2. All 8 Paired Escalator Flights (11F->12F, 12F->13F, & 13F->14F East/South)
//    Exact stacked coordinates aligned vertically with Phase 4 & sunLayout.ts!
// ----------------------------------------------------------------------------

export const lucuaSouth1213Escalators: readonly Lucua1213EscalatorSpec[] = [
  // 11F -> 12F (3 flights: East, South, West)
  {
    id: 'east11to12',
    stack: 'east',
    fromY: 39,
    toY: 45,
    fromFloor: '11F',
    toFloor: '12F',
    from: [29.26, 78.78],
    to: [18.36, 78.78],
    w: 1.821,
    rise: 6,
    upJp: 'パペットスンスン・ウルトラマン・刀剣乱舞',
    upEn: 'PUPPET SUNSUN · ULTRAMAN · Token Ranbu',
    downJp: 'ちいかわ・サンリオ・魂ネイションズ',
    downEn: 'Chiikawa · Sanrio · TAMASHII NATIONS',
  },
  {
    id: 'south11to12',
    stack: 'south',
    fromY: 39,
    toY: 45,
    fromFloor: '11F',
    toFloor: '12F',
    from: [-14.64, 100.92],
    to: [-4.13, 100.92],
    w: 1.864,
    rise: 6,
    upJp: 'ジャンプショップ・レゴ・キャラクターズ',
    upEn: 'JUMP SHOP · LEGO · Character World',
    downJp: 'サンリオ・魂ネイションズ・ちいかわ',
    downEn: 'Sanrio · TAMASHII NATIONS · Chiikawa',
  },
  {
    id: 'west11to12',
    stack: 'west',
    fromY: 39,
    toY: 45,
    fromFloor: '11F',
    toFloor: '12F',
    from: [-25.2, 84.0],
    to: [-35.7, 84.0],
    w: 1.35,
    rise: 6,
    upJp: 'スターウォーズ・レゴ・シルバニア・マイクラ',
    upEn: 'STAR WARS · LEGO · Sylvanian · Minecraft',
    downJp: 'ナガノマーケット・エヴァ・ガチャワールド',
    downEn: 'Nagano Market · Evangelion · Gacha World',
  },

  // 12F -> 13F (3 flights: East, South, West — West terminates cleanly at 13F!)
  {
    id: 'east12to13',
    stack: 'east',
    fromY: 45,
    toY: 51,
    fromFloor: '12F',
    toFloor: '13F',
    from: [29.26, 78.78],
    to: [18.36, 78.78],
    w: 1.821,
    rise: 6,
    upJp: 'ポケモンセンター・ニンテンドーオオサカ',
    upEn: 'Pokemon Center OSAKA · Nintendo OSAKA',
    downJp: 'パペットスンスン・ウルトラマン・刀剣乱舞',
    downEn: 'PUPPET SUNSUN · ULTRAMAN · Token Ranbu',
  },
  {
    id: 'south12to13',
    stack: 'south',
    fromY: 45,
    toY: 51,
    fromFloor: '12F',
    toFloor: '13F',
    from: [-14.64, 100.92],
    to: [-4.13, 100.92],
    w: 1.864,
    rise: 6,
    upJp: '麦わらストア・ニンテンドー・マホウドコロ',
    upEn: 'ONE PIECE · Nintendo · Harry Potter',
    downJp: 'ジャンプショップ・レゴ・スターウォーズ',
    downEn: 'JUMP SHOP · LEGO · STAR WARS',
  },
  {
    id: 'west12to13',
    stack: 'west',
    fromY: 45,
    toY: 51,
    fromFloor: '12F',
    toFloor: '13F',
    from: [-25.2, 84.0],
    to: [-35.7, 84.0],
    w: 1.35,
    rise: 6,
    upJp: 'ポップマート・カプコン・ハリー・ポッター',
    upEn: 'POP MART · CAPCOM · Harry Potter',
    downJp: 'スターウォーズ・レゴ・シルバニア',
    downEn: 'STAR WARS · LEGO · Sylvanian Families',
  },

  // 13F -> 14F (2 flights ONLY: East & South docking cleanly into sunLayout.ts 14F!)
  {
    id: 'east13to14',
    stack: 'east',
    fromY: 51,
    toY: 56,
    fromFloor: '13F',
    toFloor: '14F',
    from: [29.26, 78.78],
    to: [18.36, 78.78],
    w: 1.821,
    rise: 5,
    upJp: 'ルクア サウス ダイニング・太陽の広場方面',
    upEn: 'LUCUA South Dining · Toward Sun Plaza',
    downJp: 'ポケモンセンター・ニンテンドーオオサカ',
    downEn: 'Pokemon Center OSAKA · Nintendo OSAKA',
  },
  {
    id: 'south13to14',
    stack: 'south',
    fromY: 51,
    toY: 56,
    fromFloor: '13F',
    toFloor: '14F',
    from: [-14.64, 100.92],
    to: [-4.13, 100.92],
    w: 1.864,
    rise: 5,
    upJp: 'ルクア サウス ダイニング・レストラン街',
    upEn: 'LUCUA South Dining · Restaurants',
    downJp: '麦わらストア・カプコン・ハリー・ポッター',
    downEn: 'ONE PIECE · CAPCOM · Harry Potter',
  },
] as const

export function lucua1213EscalatorWellBox(e: Lucua1213EscalatorSpec, pad = 0): Bounds2D {
  return {
    x0: Math.min(e.from[0], e.to[0]) - pad,
    x1: Math.max(e.from[0], e.to[0]) + pad,
    z0: Math.min(e.from[1], e.to[1]) - e.w - pad,
    z1: Math.max(e.from[1], e.to[1]) + e.w + pad,
  }
}

export function subtractLucua1213Rects(
  rects: readonly Bounds2D[],
  holes: readonly Bounds2D[],
): Bounds2D[] {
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
// 3. Floorplan Registration: 8 Escalators + Cleanly Split 12F & 13F Slabs
// ----------------------------------------------------------------------------

export const lucuaSouth1213Plan = floorplan()
const g = lucuaSouth1213Plan.at()
const pi = Math.PI
const halfPi = pi / 2

for (const e of lucuaSouth1213Escalators) {
  g.stairs(e.fromY, e.from[0], e.from[1], e.to[0], e.to[1], e.w, 'pair', e.rise)
}

export const lucuaSouth1213Ramps: readonly Ramp[] = lucuaSouth1213Plan.ramps
export const lucuaSouth11to12Ramps: readonly Ramp[] = lucuaSouth1213Ramps.filter(
  (r) => r.from.y === 39 && r.to.y === 45,
)
export const lucuaSouth12to13Ramps: readonly Ramp[] = lucuaSouth1213Ramps.filter(
  (r) => r.from.y === 45 && r.to.y === 51,
)
export const lucuaSouth13to14Ramps: readonly Ramp[] = lucuaSouth1213Ramps.filter(
  (r) => r.from.y === 51 && r.to.y === 56,
)

// Register 12F & 13F walkable gallery slabs (cutting incoming escalator wells cleanly!)
export const lucua1213MainSlabsByY: Record<Lucua1213FloorY, readonly Bounds2D[]> = {
  45: subtractLucua1213Rects(
    [LUCUA_1213_MAIN_RECT],
    lucuaSouth1213Escalators
      .filter((e) => e.toY === 45)
      .map((e) => lucua1213EscalatorWellBox(e, 0)),
  ),
  51: subtractLucua1213Rects(
    [LUCUA_1213_MAIN_RECT],
    lucuaSouth1213Escalators
      .filter((e) => e.toY === 51)
      .map((e) => lucua1213EscalatorWellBox(e, 0)),
  ),
}

for (const y of LUCUA_1213_FLOORS) {
  for (const r of lucua1213MainSlabsByY[y]) {
    g.floor(y, r.x0, r.z0, r.x1, r.z1, 'gallery')
  }
  g.floor(
    y,
    LUCUA_1213_SOUTH_BAY.x0,
    LUCUA_1213_SOUTH_BAY.z0,
    LUCUA_1213_SOUTH_BAY.x1,
    LUCUA_1213_SOUTH_BAY.z1,
    'gallery',
  )
  g.floor(
    y,
    LUCUA_1213_SW_ALCOVE.x0,
    LUCUA_1213_SW_ALCOVE.z0,
    LUCUA_1213_SW_ALCOVE.x1,
    LUCUA_1213_SW_ALCOVE.z1,
    'gallery',
  )
  g.floor(
    y,
    LUCUA_1213_SE_STEPPED_WING.x0,
    LUCUA_1213_SE_STEPPED_WING.z0,
    LUCUA_1213_SE_STEPPED_WING.x1,
    LUCUA_1213_SE_STEPPED_WING.z1,
    'gallery',
  )
  g.polygon(y, [...LUCUA_1213_SE_CURVED_POLY], 'gallery')
}

// ----------------------------------------------------------------------------
// 4. Enclosed Perimeter & Inline Specialty Shops (12F & 13F)
//    Walk-in hero worlds (JUMP SHOP, PUPPET SUNSUN, STAR WARS, LEGO, ULTRAMAN,
//    Nintendo OSAKA, Pokemon Center OSAKA, ONE PIECE, CAPCOM, Harry Potter,
//    POP MART, Tomica Plarail) are built via open walk-in fixtures below so
//    players can step right inside every major flagship!
// ----------------------------------------------------------------------------

export const lucuaSouth1213Shops: readonly Lucua1213ShopSpec[] = [
  // ============================ 12F (y = 45) INLINE SHOPS ============================
  // NW: Fantasy Village (official 12F map)
  {
    id: '12f-fantasy-village',
    y: 45,
    name: 'FANTASY VILLAGE',
    jp: 'ファンタジーヴィレッジ',
    sub: 'RPG · FANTASY CHARACTER GOODS',
    theme: 'fantasyIndigo',
    x0: -51.8,
    x1: -25.2,
    z0: 63.8,
    z1: 68.4,
    height: 4.35,
    front: 'south',
    fasciaBg: '#23284a',
    fasciaFg: '#ffffff',
    fasciaSub: '#b8c8f4',
    accent: '#6a8cff',
  },
  // N-Center West: NARUMIYA HAPPY PARK (bubble-gum pastel pink & baby-blue!)
  {
    id: '12f-narumiya',
    y: 45,
    name: 'NARUMIYA HAPPY PARK',
    jp: 'ナルミヤ ハッピーパーク',
    sub: 'HEISEI POP · MEZZO PIANO · ANGEL BLUE',
    theme: 'narumiyaPink',
    x0: -18.0,
    x1: -3.6,
    z0: 63.8,
    z1: 67.2,
    height: 4.35,
    front: 'south',
    fasciaBg: '#d85c90',
    fasciaFg: '#ffffff',
    fasciaSub: '#fff0f6',
    accent: '#8ed0ee',
  },
  // N-Center East: Sirotan Fuwari Store
  {
    id: '12f-sirotan',
    y: 45,
    name: 'しろたんふんわりストア',
    jp: 'しろたんふんわりストア',
    sub: 'SIROTAN FUWARI STORE · PLUSH & GOODS',
    theme: 'sirotanWhite',
    x0: -2.0,
    x1: 11.4,
    z0: 63.8,
    z1: 68.4,
    height: 4.35,
    front: 'south',
    fasciaBg: '#eef6fc',
    fasciaFg: '#2c4c6b',
    fasciaSub: '#6a8ead',
    accent: '#8ecae6',
  },
  // N of West Esc: Sylvanian Families Forest House Premium
  {
    id: '12f-sylvanian',
    y: 45,
    name: 'シルバニアファミリー 森のお家',
    jp: 'シルバニアファミリー 森のお家 Premium',
    sub: 'SYLVANIAN FAMILIES PREMIUM',
    theme: 'sylvanianCottage',
    x0: -37.2,
    x1: -24.4,
    z0: 74.6,
    z1: 80.4,
    height: 4.15,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#f6eedc',
    fasciaFg: '#4c3422',
    fasciaSub: '#68825a',
    accent: '#7a9c68',
  },
  // S of West Esc: EVERYTHING MINECRAFT
  {
    id: '12f-minecraft',
    y: 45,
    name: 'EVERYTHING MINECRAFT',
    jp: 'EVERYTHING MINECRAFT',
    sub: 'OFFICIAL BLOCK WORLD & APPAREL',
    theme: 'minecraftVoxel',
    x0: -37.2,
    x1: -24.4,
    z0: 87.6,
    z1: 92.8,
    height: 4.15,
    front: 'south',
    secondaryFront: 'west',
    fasciaBg: '#1e2420',
    fasciaFg: '#ffffff',
    fasciaSub: '#7ef28a',
    accent: '#2ea84a',
  },
  // N of East Esc: Acchi-Kocchi Journal
  {
    id: '12f-acchi-kocchi',
    y: 45,
    name: 'あっちこっちJournal',
    jp: 'あっちこっちJournal',
    sub: 'CHARACTER STATIONERY & TRAVEL GOODS',
    theme: 'acchiTimber',
    x0: 18.4,
    x1: 30.8,
    z0: 73.4,
    z1: 76.2,
    height: 4.15,
    front: 'north',
    fasciaBg: '#f5efe2',
    fasciaFg: '#3a2e25',
    fasciaSub: '#846b54',
    accent: '#d48238',
  },
  // East Wall: Token Ranbu Yorozuya Honpo Osaka Umeda
  {
    id: '12f-token-ranbu',
    y: 45,
    name: '刀剣乱舞万屋本舗 大阪梅田店',
    jp: '刀剣乱舞万屋本舗 大阪梅田店',
    sub: 'TOKEN RANBU YOROZUYA HONPO',
    theme: 'tokenHinoki',
    x0: 34.4,
    x1: 41.4,
    z0: 75.2,
    z1: 91.2,
    height: 4.3,
    front: 'west',
    secondaryFront: 'east',
    fasciaBg: '#f4efe2',
    fasciaFg: '#28201a',
    fasciaSub: '#8c3b2b',
    accent: '#b83228',
  },
  // S-Center (N of South Esc): NHK Character Shop
  {
    id: '12f-nhk',
    y: 45,
    name: 'NHKキャラクターショップ',
    jp: 'NHKキャラクターショップ',
    sub: 'NHK CHARACTER SHOP OSAKA',
    theme: 'nhkBright',
    x0: -16.6,
    x1: -4.4,
    z0: 95.4,
    z1: 98.2,
    height: 4.15,
    front: 'north',
    fasciaBg: '#ffffff',
    fasciaFg: '#1f2836',
    fasciaSub: '#e25c28',
    accent: '#f08c28',
  },
  // SE Pop-Up: Character Pop-Up Shop (Detective Conan Plaza / Seasonal)
  {
    id: '12f-popup',
    y: 45,
    name: 'キャラクターポップアップショップ',
    jp: 'キャラクターポップアップショップ',
    sub: 'LUCUA SOUTH CHARACTER POP-UP SPACE',
    theme: 'popupColorful',
    x0: 17.0,
    x1: 37.8,
    z0: 95.6,
    z1: 102.6,
    height: 4.2,
    front: 'north',
    fasciaBg: '#262b38',
    fasciaFg: '#ffffff',
    fasciaSub: '#ff9642',
    accent: '#e85a1c',
  },
  // Far-East Restrooms (N of East Lift #7-10)
  {
    id: '12f-restrooms',
    y: 45,
    name: 'RESTROOMS · お手洗い',
    jp: 'お手洗い',
    sub: 'MEN · WOMEN · ACCESSIBLE',
    theme: 'restroomDark',
    x0: 50.2,
    x1: 56.8,
    z0: 75.0,
    z1: 90.0,
    height: 4.35,
    front: 'west',
    fasciaBg: '#25282e',
    fasciaFg: '#ffffff',
    fasciaSub: '#c5ccd4',
    accent: '#e85a1c',
  },

  // ============================ 13F (y = 51) INLINE SHOPS ============================
  // N-Center (north of Tomica, matching official floor_13f_lucua_south_ja.webp!)
  {
    id: '13f-anpanman',
    y: 51,
    name: 'アンパンマンキッズコレクション',
    jp: 'アンパンマンキッズコレクション',
    sub: 'ANPANMAN KIDS COLLECTION',
    theme: 'anpanmanWarm',
    x0: -14.2,
    x1: 2.2,
    z0: 63.8,
    z1: 68.8,
    height: 4.15,
    front: 'south',
    fasciaBg: '#fff5e6',
    fasciaFg: '#d62828',
    fasciaSub: '#e87a1c',
    accent: '#f28c28',
  },
] as const

for (const s of lucuaSouth1213Shops) {
  g.block(s.y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

// ----------------------------------------------------------------------------
// 5. Architectural Core, Perimeter Walls, Official Hoardings & Flagship Fixtures
//    Every solid fixture registers its exact collision box; walk-in shops leave
//    wide >= 2.2 m aisles around plinths, islands, tables & recessed counters!
// ----------------------------------------------------------------------------

function makeCommonFloorFixtures(y: Lucua1213FloorY): Lucua1213FixtureSpec[] {
  const f = y === 45 ? '12f' : '13f'
  const ceilH = y === 45 ? 5.42 : 4.38
  const list: Lucua1213FixtureSpec[] = [
    // Non-walkable southLocalLift express shaft core [8.55, 11.45] x [80.55, 83.45]
    // (12F: crimson/charcoal character showcase pillar; 13F: Pokemon Center crystal showcase pillar!)
    { id: `${f}-express-core`, y, kind: 'expressCore', x0: 8.6, x1: 11.4, z0: 80.6, z1: 83.4, height: ceilH, solid: true },

    // Perimeter enclosure walls inset 0.04 m inside slab edges (truncated cleanly at corners -> 0 coplanar!)
    { id: `${f}-wall-north`, y, kind: 'perimeterWall', x0: -62.16, x1: 57.46, z0: 63.44, z1: 63.62, height: ceilH, solid: true },
    { id: `${f}-wall-west`, y, kind: 'perimeterWall', x0: -62.16, x1: -61.98, z0: 63.64, z1: 119.16, height: ceilH, solid: true },
    { id: `${f}-wall-east`, y, kind: 'perimeterWall', x0: 57.28, x1: 57.46, z0: 63.64, z1: 97.46, height: ceilH, solid: true },
    { id: `${f}-wall-south-c`, y, kind: 'perimeterWall', x0: -49.46, x1: 15.96, z0: 111.18, z1: 111.36, height: ceilH, solid: true },
    { id: `${f}-wall-sw-e`, y, kind: 'perimeterWall', x0: -49.68, x1: -49.5, z0: 111.38, z1: 119.16, height: ceilH, solid: true },
    { id: `${f}-wall-sw-s`, y, kind: 'perimeterWall', x0: -61.96, x1: -49.7, z0: 119.0, z1: 119.16, height: ceilH, solid: true },
    { id: `${f}-wall-se-w`, y, kind: 'perimeterWall', x0: 16.02, x1: 16.2, z0: 111.38, z1: 119.22, height: ceilH, solid: true },
    { id: `${f}-wall-se-s`, y, kind: 'perimeterWall', x0: 16.22, x1: 38.0, z0: 119.04, z1: 119.22, height: ceilH, solid: true },
  ]
  return list
}

export const lucuaSouth1213Fixtures: readonly Lucua1213FixtureSpec[] = [
  ...makeCommonFloorFixtures(45),
  ...makeCommonFloorFixtures(51),

  // =========================================================================
  // 12F (y = 45) — WALK-IN CHARACTER WORLDS, HOARDINGS & OVERLOOK
  // =========================================================================

  // 12F Floor Guide Monoliths & SE Curved Glass Panoramic Benches
  { id: '12f-guide-center', y: 45, kind: 'guideMonolith', x0: 4.0, x1: 5.2, z0: 97.8, z1: 98.4, height: 2.2, front: 'north', solid: true },
  { id: '12f-guide-east', y: 45, kind: 'guideMonolith', x0: 41.6, x1: 42.2, z0: 98.2, z1: 99.4, height: 2.2, front: 'east', solid: true },
  { id: '12f-se-bench-s', y: 45, kind: 'panoramicBench', x0: 44.2, x1: 49.4, z0: 114.6, z1: 115.7, height: 0.78, solid: true },
  { id: '12f-se-bench-e', y: 45, kind: 'panoramicBench', x0: 53.8, x1: 54.9, z0: 103.8, z1: 109.0, height: 0.78, solid: true },

  // 12F NARUMIYA HAPPY PARK front pastel display islands (open walk-up south of z=67.2!)
  { id: '12f-narumiya-isl-w', y: 45, kind: 'narumiyaIsland', x0: -16.4, x1: -12.2, z0: 67.6, z1: 68.8, height: 1.38, front: 'south', variant: 0, solid: true },
  { id: '12f-narumiya-isl-e', y: 45, kind: 'narumiyaIsland', x0: -9.4, x1: -5.2, z0: 67.6, z1: 68.8, height: 1.38, front: 'south', variant: 1, solid: true },

  // 12F Center Hero: JUMP SHOP (walk-in x ∈ [-18.0, 8.2], z ∈ [74.0, 91.6]!)
  { id: '12f-jump-post-nw', y: 45, kind: 'jumpPortalPost', x0: -17.97, x1: -17.79, z0: 74.03, z1: 74.21, height: 4.96, solid: true },
  { id: '12f-jump-post-ne', y: 45, kind: 'jumpPortalPost', x0: 7.99, x1: 8.17, z0: 74.03, z1: 74.21, height: 4.96, solid: true },
  { id: '12f-jump-post-sw', y: 45, kind: 'jumpPortalPost', x0: -17.97, x1: -17.79, z0: 91.39, z1: 91.57, height: 4.96, solid: true },
  { id: '12f-jump-post-se', y: 45, kind: 'jumpPortalPost', x0: 7.99, x1: 8.17, z0: 91.39, z1: 91.57, height: 4.96, solid: true },
  { id: '12f-jump-pillar-w', y: 45, kind: 'jumpPillar', x0: -13.6, x1: -12.4, z0: 80.2, z1: 81.4, height: 4.92, solid: true },
  { id: '12f-jump-pillar-e', y: 45, kind: 'jumpPillar', x0: 1.6, x1: 2.8, z0: 85.4, z1: 86.6, height: 4.92, solid: true },
  { id: '12f-jump-center-plinth', y: 45, kind: 'jumpCenterPlinth', x0: -6.8, x1: -3.4, z0: 81.2, z1: 84.6, height: 2.8, solid: true },
  { id: '12f-jump-gondola-nw', y: 45, kind: 'jumpGondola', x0: -15.8, x1: -10.2, z0: 75.8, z1: 77.4, height: 1.72, front: 'south', solid: true },
  { id: '12f-jump-gondola-ne', y: 45, kind: 'jumpGondola', x0: 0.4, x1: 6.2, z0: 75.8, z1: 77.4, height: 1.72, front: 'south', solid: true },
  { id: '12f-jump-gondola-sw', y: 45, kind: 'jumpGondola', x0: -15.8, x1: -10.2, z0: 88.2, z1: 89.8, height: 1.72, front: 'north', solid: true },
  { id: '12f-jump-gondola-se', y: 45, kind: 'jumpGondola', x0: 0.4, x1: 6.2, z0: 88.2, z1: 89.8, height: 1.72, front: 'north', solid: true },
  { id: '12f-jump-counter', y: 45, kind: 'jumpCounter', x0: -7.8, x1: -2.4, z0: 75.2, z1: 77.0, height: 1.12, front: 'south', solid: true },

  // 12F NE Hero: PUPPET SUNSUN STORE (walk-in meadow x ∈ [21.0, 56.8], z ∈ [63.8, 70.8]!)
  { id: '12f-sunsun-back', y: 45, kind: 'sunsunBackWall', x0: 21.0, x1: 56.8, z0: 63.8, z1: 65.0, height: 5.3, front: 'south', solid: true },
  { id: '12f-sunsun-east', y: 45, kind: 'sunsunEastWall', x0: 56.3, x1: 56.8, z0: 65.02, z1: 70.65, height: 5.3, front: 'west', solid: true },
  { id: '12f-sunsun-col', y: 45, kind: 'sunsunCloudColumn', x0: 37.6, x1: 39.6, z0: 66.8, z1: 68.8, height: 5.3, solid: true },
  { id: '12f-sunsun-brick-w', y: 45, kind: 'sunsunBrickPlinth', x0: 26.8, x1: 29.8, z0: 67.6, z1: 69.2, height: 2.05, variant: 0, solid: true },
  { id: '12f-sunsun-brick-e', y: 45, kind: 'sunsunBrickPlinth', x0: 46.2, x1: 49.2, z0: 67.6, z1: 69.2, height: 2.05, variant: 1, solid: true },
  { id: '12f-sunsun-plush-c', y: 45, kind: 'sunsunPlushIsland', x0: 32.6, x1: 35.4, z0: 67.0, z1: 69.4, height: 1.72, solid: true },
  { id: '12f-sunsun-plush-e', y: 45, kind: 'sunsunPlushIsland', x0: 51.6, x1: 55.6, z0: 66.2, z1: 68.2, height: 1.18, variant: 1, solid: true },

  // 12F Far-West Hero: STAR WARS STORE by BENELIC (walk-in x ∈ [-61.8, -50.2], z ∈ [72.6, 102.4]!)
  { id: '12f-sw-back', y: 45, kind: 'starWarsBackWall', x0: -61.8, x1: -60.0, z0: 73.2, z1: 101.8, height: 4.45, front: 'east', solid: true },
  { id: '12f-sw-monolith', y: 45, kind: 'starWarsMonolith', x0: -52.4, x1: -50.8, z0: 84.0, z1: 91.6, height: 2.95, front: 'east', solid: true },
  { id: '12f-sw-island-n', y: 45, kind: 'starWarsIsland', x0: -57.4, x1: -55.2, z0: 77.0, z1: 81.8, height: 1.56, solid: true },
  { id: '12f-sw-island-s', y: 45, kind: 'starWarsIsland', x0: -57.4, x1: -55.2, z0: 93.8, z1: 98.6, height: 1.56, solid: true },

  // 12F SW Hero: LEGO Store (walk-in x ∈ [-44.2, -23.0], z ∈ [95.0, 103.6]!)
  { id: '12f-lego-wall', y: 45, kind: 'legoPickBuildWall', x0: -44.2, x1: -23.2, z0: 102.4, z1: 103.6, height: 4.3, front: 'north', solid: true },
  { id: '12f-lego-brick-w', y: 45, kind: 'legoBrickPlinth', x0: -39.2, x1: -36.8, z0: 97.6, z1: 99.8, height: 1.68, variant: 0, solid: true },
  { id: '12f-lego-brick-e', y: 45, kind: 'legoBrickPlinth', x0: -30.4, x1: -28.0, z0: 97.6, z1: 99.8, height: 1.68, variant: 1, solid: true },
  { id: '12f-lego-counter', y: 45, kind: 'legoCounter', x0: -43.6, x1: -41.6, z0: 97.2, z1: 101.2, height: 1.08, front: 'east', solid: true },

  // 12F S of East Esc Hero: ULTRAMAN STORE (walk-in x ∈ [18.2, 31.8], z ∈ [81.8, 91.4]!)
  { id: '12f-ultra-back', y: 45, kind: 'ultramanBackWall', x0: 18.4, x1: 31.6, z0: 81.8, z1: 83.0, height: 4.25, front: 'south', solid: true },
  { id: '12f-ultra-cnt-w', y: 45, kind: 'ultramanCounter', x0: 20.6, x1: 24.0, z0: 85.8, z1: 87.4, height: 1.38, front: 'south', solid: true },
  { id: '12f-ultra-cnt-e', y: 45, kind: 'ultramanCounter', x0: 26.2, x1: 29.6, z0: 85.8, z1: 87.4, height: 1.38, front: 'south', solid: true },

  // 12F South Wing Official LUCUA SOUTH "coming soon" Hoardings (clearing #31-33 apron & SE Overlook!)
  { id: '12f-hoarding-sw-alcove', y: 45, kind: 'comingSoonHoarding', x0: -61.8, x1: -49.82, z0: 104.6, z1: 118.8, height: 5.38, front: 'north', solid: true },
  { id: '12f-hoarding-sw-bay', y: 45, kind: 'comingSoonHoarding', x0: -49.8, x1: -21.0, z0: 104.6, z1: 111.0, height: 5.38, front: 'north', solid: true },
  { id: '12f-hoarding-south-c', y: 45, kind: 'comingSoonHoarding', x0: -15.8, x1: 16.2, z0: 104.8, z1: 111.0, height: 5.38, front: 'north', solid: true },
  { id: '12f-hoarding-se-wing', y: 45, kind: 'comingSoonHoarding', x0: 16.24, x1: 37.6, z0: 104.8, z1: 118.8, height: 5.38, front: 'north', solid: true },

  // =========================================================================
  // 13F (y = 51) — FLAGSHIP CHARACTER WORLDS (OFFICIAL 13F MAP POSITIONS!)
  // =========================================================================

  // 13F Floor Guide Monoliths & SE Overlook Bench
  { id: '13f-guide-center', y: 51, kind: 'guideMonolith', x0: 4.6, x1: 5.8, z0: 95.8, z1: 96.4, height: 2.2, front: 'north', solid: true },
  { id: '13f-guide-west', y: 51, kind: 'guideMonolith', x0: -21.6, x1: -21.0, z0: 94.0, z1: 95.2, height: 2.2, front: 'east', solid: true },
  { id: '13f-se-bench-e', y: 51, kind: 'panoramicBench', x0: 53.8, x1: 54.9, z0: 104.0, z1: 109.2, height: 0.78, solid: true },

  // 13F Far-West Vertical Bay: SQUARE ENIX NEXUS "2026.12.23 OPEN" Obsidian Hoarding!
  { id: '13f-sqex-hoarding', y: 51, kind: 'squareEnixHoarding', x0: -61.8, x1: -50.4, z0: 71.8, z1: 102.6, height: 4.38, front: 'east', solid: true },

  // 13F NW Bay (N of West Esc): POP MART (11/24 NEW, minimal pure-white gallery!)
  { id: '13f-popmart-back', y: 51, kind: 'popMartBackWall', x0: -45.4, x1: -22.8, z0: 66.6, z1: 68.0, height: 4.18, front: 'south', solid: true },
  { id: '13f-popmart-plinth', y: 51, kind: 'popMartSculpturePlinth', x0: -35.8, x1: -32.4, z0: 72.4, z1: 75.4, height: 2.65, solid: true },
  { id: '13f-popmart-tbl-w', y: 51, kind: 'popMartTable', x0: -43.0, x1: -39.2, z0: 72.8, z1: 74.6, height: 1.15, solid: true },
  { id: '13f-popmart-tbl-e', y: 51, kind: 'popMartTable', x0: -29.0, x1: -25.2, z0: 72.8, z1: 74.6, height: 1.15, solid: true },

  // 13F S of West Esc: CAPCOM STORE & CAFE UMEDA (retail front + enclosed cobalt-blue banquette cafe!)
  { id: '13f-capcom-post-sw', y: 51, kind: 'capcomPortalPost', x0: -44.78, x1: -44.42, z0: 100.42, z1: 100.78, height: 3.7, solid: true },
  { id: '13f-capcom-post-sc', y: 51, kind: 'capcomPortalPost', x0: -34.38, x1: -34.02, z0: 100.42, z1: 100.78, height: 3.7, solid: true },
  { id: '13f-capcom-post-se', y: 51, kind: 'capcomPortalPost', x0: -23.58, x1: -23.22, z0: 100.42, z1: 100.78, height: 3.7, solid: true },
  { id: '13f-capcom-post-e', y: 51, kind: 'capcomPortalPost', x0: -23.38, x1: -23.02, z0: 93.62, z1: 93.98, height: 3.7, solid: true },
  { id: '13f-capcom-stone', y: 51, kind: 'capcomStonePillar', x0: -40.2, x1: -37.4, z0: 96.2, z1: 98.4, height: 3.1, front: 'south', solid: true },
  { id: '13f-capcom-retail', y: 51, kind: 'capcomRetailIsland', x0: -33.4, x1: -28.4, z0: 95.8, z1: 97.6, height: 1.48, front: 'south', solid: true },
  { id: '13f-capcom-wall-n', y: 51, kind: 'capcomCafeWall', x0: -45.2, x1: -23.0, z0: 87.4, z1: 88.0, height: 3.9, front: 'south', solid: true },
  { id: '13f-capcom-wall-w', y: 51, kind: 'capcomCafeWall', x0: -45.2, x1: -44.6, z0: 88.02, z1: 93.8, height: 3.9, front: 'east', solid: true },
  { id: '13f-capcom-banq', y: 51, kind: 'capcomBanquette', x0: -43.8, x1: -24.0, z0: 88.06, z1: 89.0, height: 1.02, front: 'south', solid: true },
  { id: '13f-capcom-tbl-w', y: 51, kind: 'capcomCafeTable', x0: -41.4, x1: -39.4, z0: 90.2, z1: 91.6, height: 0.86, solid: true },
  { id: '13f-capcom-tbl-c', y: 51, kind: 'capcomCafeTable', x0: -35.4, x1: -33.4, z0: 90.2, z1: 91.6, height: 0.86, solid: true },
  { id: '13f-capcom-tbl-e', y: 51, kind: 'capcomCafeTable', x0: -29.4, x1: -27.4, z0: 90.2, z1: 91.6, height: 0.86, solid: true },
  { id: '13f-capcom-cnt', y: 51, kind: 'capcomCafeCounter', x0: -44.4, x1: -40.8, z0: 92.6, z1: 94.2, height: 1.15, front: 'south', solid: true },

  // 13F SW L-Shaped Bay (wrapping S of Capcom next to #31-33): Harry Potter Mahoudokoro (11/24 NEW!)
  { id: '13f-hp-post-w', y: 51, kind: 'hpPortalPost', x0: -49.41, x1: -48.99, z0: 103.64, z1: 104.06, height: 4.08, solid: true },
  { id: '13f-hp-post-c', y: 51, kind: 'hpPortalPost', x0: -36.01, x1: -35.59, z0: 103.64, z1: 104.06, height: 4.08, solid: true },
  { id: '13f-hp-post-e', y: 51, kind: 'hpPortalPost', x0: -21.81, x1: -21.39, z0: 103.64, z1: 104.06, height: 4.08, solid: true },
  { id: '13f-hp-wall-s', y: 51, kind: 'hpBookcaseWall', x0: -49.2, x1: -21.4, z0: 109.8, z1: 111.0, height: 4.18, front: 'north', solid: true },
  { id: '13f-hp-wall-w', y: 51, kind: 'hpBookcaseWall', x0: -61.8, x1: -60.6, z0: 104.2, z1: 118.4, height: 4.18, front: 'east', solid: true },
  { id: '13f-hp-tree', y: 51, kind: 'hpWinterTree', x0: -56.2, x1: -53.8, z0: 109.0, z1: 111.4, height: 3.4, solid: true },
  { id: '13f-hp-tbl-w', y: 51, kind: 'hpDecorTable', x0: -43.4, x1: -40.2, z0: 106.4, z1: 107.8, height: 1.12, solid: true },
  { id: '13f-hp-tbl-c', y: 51, kind: 'hpDecorTable', x0: -33.2, x1: -30.0, z0: 106.4, z1: 107.8, height: 1.12, solid: true },
  { id: '13f-hp-tbl-sw', y: 51, kind: 'hpDecorTable', x0: -57.6, x1: -54.4, z0: 114.6, z1: 116.0, height: 1.12, solid: true },
  { id: '13f-hp-wand-cnt', y: 51, kind: 'hpWandCounter', x0: -26.2, x1: -22.2, z0: 106.0, z1: 107.8, height: 1.24, front: 'north', solid: true },

  // 13F Center Vertical Strip: Tomica Plarail Shop
  { id: '13f-tomica-cnt', y: 51, kind: 'tomicaCounter', x0: -10.4, x1: -6.2, z0: 73.2, z1: 74.8, height: 1.14, front: 'south', solid: true },
  { id: '13f-tomica-shelf-n', y: 51, kind: 'tomicaShelf', x0: -12.6, x1: -9.6, z0: 76.8, z1: 78.6, height: 1.64, front: 'east', solid: true },
  { id: '13f-tomica-diorama', y: 51, kind: 'tomicaDioramaTable', x0: -6.8, x1: -3.2, z0: 80.0, z1: 83.6, height: 1.38, solid: true },
  { id: '13f-tomica-shelf-s', y: 51, kind: 'tomicaShelf', x0: -12.6, x1: -9.6, z0: 85.4, z1: 87.2, height: 1.64, front: 'east', solid: true },

  // 13F Center-South: ? Info Desk + Coin Lockers (N of South Esc) & Event Space (S of South Esc)
  { id: '13f-info-desk', y: 51, kind: 'infoDesk13f', x0: -13.4, x1: -10.2, z0: 94.8, z1: 97.0, height: 1.14, front: 'north', solid: true },
  { id: '13f-coin-lockers', y: 51, kind: 'coinLockers13f', x0: -7.8, x1: -4.4, z0: 95.0, z1: 96.6, height: 2.15, front: 'north', solid: true },
  { id: '13f-event-plinth', y: 51, kind: 'eventSpacePlinth', x0: -10.6, x1: -7.0, z0: 103.8, z1: 104.8, height: 1.05, front: 'north', solid: true },

  // 13F South-Center Hero: ONE PIECE Mugiwara Store (x ∈ [-12.6, 13.8], z ∈ [105.8, 111.0]!)
  { id: '13f-onepiece-one', y: 51, kind: 'onePieceLettersOne', x0: -10.8, x1: -4.4, z0: 106.4, z1: 107.6, height: 1.48, front: 'north', solid: true },
  { id: '13f-onepiece-piece', y: 51, kind: 'onePieceLettersPiece', x0: 1.6, x1: 10.8, z0: 106.4, z1: 107.6, height: 1.48, front: 'north', solid: true },
  { id: '13f-onepiece-back', y: 51, kind: 'onePieceBackWall', x0: -12.6, x1: 13.8, z0: 109.6, z1: 111.0, height: 4.18, front: 'north', solid: true },

  // 13F NE Mega Flagship: Pokemon Center OSAKA (wraps East Esc [18.36, 29.26] x [76.96, 80.60]!)
  { id: '13f-poke-wall-n', y: 51, kind: 'pokemonPerimeterWall', x0: 6.0, x1: 56.6, z0: 63.8, z1: 65.0, height: 4.22, front: 'south', solid: true },
  { id: '13f-poke-wall-e', y: 51, kind: 'pokemonPerimeterWall', x0: 55.6, x1: 56.8, z0: 65.04, z1: 91.6, height: 4.22, front: 'west', solid: true },
  { id: '13f-poke-plinth', y: 51, kind: 'pokemonCenterPlinth', x0: 34.4, x1: 38.4, z0: 84.4, z1: 88.4, height: 2.35, solid: true },
  { id: '13f-poke-isl-nw', y: 51, kind: 'pokemonPlushIsland', x0: 18.6, x1: 28.6, z0: 69.2, z1: 71.2, height: 1.72, variant: 0, solid: true },
  { id: '13f-poke-isl-ne', y: 51, kind: 'pokemonPlushIsland', x0: 36.2, x1: 45.2, z0: 69.2, z1: 71.2, height: 1.72, variant: 1, solid: true },
  { id: '13f-poke-isl-e', y: 51, kind: 'pokemonPlushIsland', x0: 46.8, x1: 52.4, z0: 74.8, z1: 80.6, height: 1.72, variant: 2, solid: true },
  { id: '13f-poke-isl-s', y: 51, kind: 'pokemonPlushIsland', x0: 18.6, x1: 28.6, z0: 85.8, z1: 87.8, height: 1.72, variant: 3, solid: true },
  { id: '13f-poke-counter', y: 51, kind: 'pokemonCounter', x0: 51.0, x1: 53.2, z0: 84.8, z1: 90.2, height: 1.12, front: 'west', solid: true },

  // 13F SE Mega Flagship: Nintendo OSAKA (wraps into SE Curved Glass Overlook!)
  { id: '13f-nintendo-col', y: 51, kind: 'nintendoHeroColumn', x0: 25.0, x1: 30.0, z0: 102.0, z1: 107.0, height: 4.38, solid: true },
  { id: '13f-nintendo-wall-w', y: 51, kind: 'nintendoGalleryWall', x0: 16.8, x1: 17.8, z0: 97.6, z1: 118.4, height: 4.22, front: 'east', solid: true },
  { id: '13f-nintendo-wall-s', y: 51, kind: 'nintendoGalleryWall', x0: 17.84, x1: 37.8, z0: 117.6, z1: 118.8, height: 4.22, front: 'north', solid: true },
  { id: '13f-nintendo-plinth-nw', y: 51, kind: 'nintendoMotifPlinth', x0: 20.2, x1: 23.0, z0: 100.2, z1: 103.0, height: 2.35, variant: 0, solid: true },
  { id: '13f-nintendo-plinth-sw', y: 51, kind: 'nintendoMotifPlinth', x0: 20.2, x1: 23.0, z0: 111.4, z1: 114.2, height: 2.35, variant: 1, solid: true },
  { id: '13f-nintendo-plinth-e', y: 51, kind: 'nintendoMotifPlinth', x0: 35.4, x1: 38.2, z0: 100.8, z1: 103.6, height: 2.35, variant: 2, solid: true },
  { id: '13f-nintendo-plinth-se', y: 51, kind: 'nintendoMotifPlinth', x0: 41.6, x1: 44.4, z0: 111.2, z1: 114.0, height: 2.35, variant: 3, solid: true },
  { id: '13f-nintendo-table', y: 51, kind: 'nintendoTable', x0: 32.0, x1: 36.2, z0: 108.6, z1: 110.4, height: 1.08, solid: true },
  { id: '13f-nintendo-counter', y: 51, kind: 'nintendoCounter', x0: 25.4, x1: 33.4, z0: 115.2, z1: 117.0, height: 1.12, front: 'north', solid: true },
] as const

for (const f of lucuaSouth1213Fixtures) {
  if (f.solid === false) continue
  g.block(f.y, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0, f.z1 - f.z0, 0, f.height)
}

// ----------------------------------------------------------------------------
// 6. Camera Ceilings (12F passes 12F->13F ramps; 13F passes 13F->14F ramps!)
// ----------------------------------------------------------------------------

function rectOutline(b: Bounds2D): Point[] {
  return [
    [b.x0, b.z0],
    [b.x1, b.z0],
    [b.x1, b.z1],
    [b.x0, b.z1],
  ]
}

export const lucuaSouth1213CameraCeilings: readonly Lucua1213CameraCeiling[] = [
  // 12F (y = 45, clear = 5.25, top = 50.80, passes 12F->13F ramps!)
  {
    id: 'lucua12fMainCeiling',
    y: 45,
    clear: LUCUA_1213_CEILINGS[45].cameraClear,
    top: LUCUA_1213_CEILINGS[45].cameraTop,
    outline: rectOutline(LUCUA_1213_MAIN_RECT),
    ramps: lucuaSouth12to13Ramps,
  },
  {
    id: 'lucua12fSouthBayCeiling',
    y: 45,
    clear: LUCUA_1213_CEILINGS[45].cameraClear,
    top: LUCUA_1213_CEILINGS[45].cameraTop,
    outline: rectOutline(LUCUA_1213_SOUTH_BAY),
    ramps: [],
  },
  {
    id: 'lucua12fSwAlcoveCeiling',
    y: 45,
    clear: LUCUA_1213_CEILINGS[45].cameraClear,
    top: LUCUA_1213_CEILINGS[45].cameraTop,
    outline: rectOutline(LUCUA_1213_SW_ALCOVE),
    ramps: [],
  },
  {
    id: 'lucua12fSeWingCeiling',
    y: 45,
    clear: LUCUA_1213_CEILINGS[45].cameraClear,
    top: LUCUA_1213_CEILINGS[45].cameraTop,
    outline: rectOutline(LUCUA_1213_SE_STEPPED_WING),
    ramps: [],
  },
  {
    id: 'lucua12fSeCurvedCeiling',
    y: 45,
    clear: LUCUA_1213_CEILINGS[45].cameraClear,
    top: LUCUA_1213_CEILINGS[45].cameraTop,
    outline: [...LUCUA_1213_SE_CURVED_POLY],
    ramps: [],
  },

  // 13F (y = 51, clear = 4.28, top = 55.80, passes 13F->14F East + South ramps!)
  {
    id: 'lucua13fMainCeiling',
    y: 51,
    clear: LUCUA_1213_CEILINGS[51].cameraClear,
    top: LUCUA_1213_CEILINGS[51].cameraTop,
    outline: rectOutline(LUCUA_1213_MAIN_RECT),
    ramps: lucuaSouth13to14Ramps,
  },
  {
    id: 'lucua13fSouthBayCeiling',
    y: 51,
    clear: LUCUA_1213_CEILINGS[51].cameraClear,
    top: LUCUA_1213_CEILINGS[51].cameraTop,
    outline: rectOutline(LUCUA_1213_SOUTH_BAY),
    ramps: [],
  },
  {
    id: 'lucua13fSwAlcoveCeiling',
    y: 51,
    clear: LUCUA_1213_CEILINGS[51].cameraClear,
    top: LUCUA_1213_CEILINGS[51].cameraTop,
    outline: rectOutline(LUCUA_1213_SW_ALCOVE),
    ramps: [],
  },
  {
    id: 'lucua13fSeWingCeiling',
    y: 51,
    clear: LUCUA_1213_CEILINGS[51].cameraClear,
    top: LUCUA_1213_CEILINGS[51].cameraTop,
    outline: rectOutline(LUCUA_1213_SE_STEPPED_WING),
    ramps: [],
  },
  {
    id: 'lucua13fSeCurvedCeiling',
    y: 51,
    clear: LUCUA_1213_CEILINGS[51].cameraClear,
    top: LUCUA_1213_CEILINGS[51].cameraTop,
    outline: [...LUCUA_1213_SE_CURVED_POLY],
    ramps: [],
  },
] as const

// ----------------------------------------------------------------------------
// 7. Three Concise Searchable Landmark Pins (ZERO CJK in English copy!)
// ----------------------------------------------------------------------------

g.pin(
  LUCUA_12F_Y,
  -20.2,
  93.2,
  'lucuaSouth12f',
  'mall',
  'LUCUA SOUTH 12F JUMP SHOP・乐高・星球大战',
  'LUCUA South 12F JUMP SHOP · LEGO · STAR WARS',
  '12F ルクア サウス JUMP SHOP・LEGO・STAR WARS',
  'LUCUA 南楼 12 层动漫与玩具主题楼层，汇聚中央 JUMP SHOP、东北 PUPPET SUNSUN STORE、西侧 STAR WARS 与乐高旗舰店，以及奥特曼商店与刀剑乱舞万屋本铺。',
  'Character and toy flagship floor on LUCUA South 12F, featuring central JUMP SHOP, PUPPET SUNSUN STORE, NARUMIYA HAPPY PARK, STAR WARS STORE, LEGO Store, ULTRAMAN STORE and Token Ranbu.',
)

g.pin(
  LUCUA_13F_Y,
  32.0,
  95.0,
  'lucuaSouth13fPokemon',
  'mall',
  'LUCUA SOUTH 13F 宝可梦中心大阪・任天堂',
  'LUCUA South 13F Pokemon Center · Nintendo OSAKA',
  '13F ポケモンセンターオーサカ・Nintendo OSAKA',
  'LUCUA 南楼 13 层东侧人气旗舰大厅，汇集环绕东扶梯的宝可梦中心大阪与坐拥东南弧形全景玻璃的 Nintendo OSAKA 任天堂大阪旗舰店。',
  'East flagship concourse on LUCUA South 13F anchoring Pokemon Center OSAKA around the East Escalator and Nintendo OSAKA along the curved southeast glass overlook.',
)

g.pin(
  LUCUA_13F_Y,
  -16.0,
  98.0,
  'lucuaSouth13fNintendo',
  'mall',
  'LUCUA SOUTH 13F 海贼王・卡普空・哈利波特',
  'LUCUA South 13F ONE PIECE · CAPCOM · Harry Potter · POP MART',
  '13F ONE PIECE・CAPCOM・ハリー・ポッター・POP MART',
  'LUCUA 南楼 13 层西侧与南中央角色主题区，汇聚海贼王草帽商店、卡普空商店及主题咖啡馆、哈利波特魔法所、POP MART、多美卡铁道王国与筹备中的 SQUARE ENIX NEXUS。',
  'West and south-central character zone on LUCUA South 13F featuring ONE PIECE Mugiwara Store, CAPCOM STORE & CAFE UMEDA, Harry Potter Mahoudokoro, POP MART, Tomica Plarail Shop and upcoming SQUARE ENIX NEXUS.',
)

// ----------------------------------------------------------------------------
// 8. Pedestrian Circulation Lanes (Strictly Clear of Shops, Wells & Lifts!)
// ----------------------------------------------------------------------------

// 12F Circulation Lanes
g.lane(LUCUA_12F_Y, -47.2, 71.4, 43.8, 71.4, 12) // North E-W Boulevard (past Fantasy Village, Narumiya, Sirotan & Puppet Sunsun)
g.lane(LUCUA_12F_Y, -47.2, 93.4, 43.8, 93.4, 12) // South-Central E-W Promenade (Star Wars -> LEGO -> JUMP -> ULTRAMAN -> East Lift)
g.lane(LUCUA_12F_Y, -47.2, 71.4, -47.2, 99.6, 8) // West N-S Star Wars Monolith Gallery
g.lane(LUCUA_12F_Y, -20.2, 71.4, -20.2, 102.6, 9) // West-Center N-S Spine straight to #31-33 South Ext Lift & LEGO
g.lane(LUCUA_12F_Y, 14.4, 71.4, 14.4, 102.0, 8) // East-Center N-S Spine (between JUMP/Express Core & East Esc/ULTRAMAN)
g.lane(LUCUA_12F_Y, 43.8, 73.0, 43.8, 112.0, 8) // East N-S Promenade past Token Ranbu & East Lift (#7-10) into SE Overlook!
g.lane(LUCUA_12F_Y, 1.0, 93.4, 1.0, 102.2, 4) // South Esc east arrival link

// 13F Circulation Lanes
g.lane(LUCUA_13F_Y, -47.8, 70.2, 2.0, 70.2, 9) // NW-North E-W Corridor (POP MART & Anpanman)
g.lane(LUCUA_13F_Y, -47.8, 70.2, -47.8, 102.6, 8) // Far-West N-S Gallery past SQUARE ENIX NEXUS hoarding into Harry Potter!
g.lane(LUCUA_13F_Y, -20.2, 70.2, -20.2, 102.6, 9) // West-Center N-S Spine (POP MART -> West Esc -> CAPCOM -> #31-33 Lift)
g.lane(LUCUA_13F_Y, -46.0, 102.2, -20.2, 102.2, 6) // South-West Corridor between CAPCOM & Harry Potter Mahoudokoro
g.lane(LUCUA_13F_Y, 2.2, 70.2, 2.2, 104.2, 9) // Center-East N-S Spine (between Tomica/Event Space & Pokemon Center/Nintendo)
g.lane(LUCUA_13F_Y, 2.2, 94.2, 44.0, 94.2, 11) // Grand Pokémon / Nintendo E-W Boulevard straight to East Lift (#7-10)!
g.lane(LUCUA_13F_Y, 44.0, 94.2, 48.0, 112.0, 6) // East Lift -> Nintendo SE Curved Glass Overlook!
g.lane(LUCUA_13F_Y, 13.8, 70.2, 13.8, 94.2, 6) // East Esc west arrival link inside Pokemon Center

// ----------------------------------------------------------------------------
// 9. Store Staff (Strictly Recessed Behind Counter Colliders -> 0 Waist Clipping!)
//    & Meeting Points (Strictly Walkable & Public)
// ----------------------------------------------------------------------------

export const lucuaSouth1213Staff: readonly Lucua1213StaffSpec[] = [
  // 12F Staff (recessed cleanly inside rear half of counters / inline shops)
  { x: -5.1, y: 45, z: 75.56, yaw: 0, role: 'retail' }, // JUMP SHOP register counter (z0=75.2, visual front [76.1, 77.0])
  { x: 53.6, y: 45, z: 66.56, yaw: 0, role: 'retail' }, // PUPPET SUNSUN east service counter
  { x: -43.22, y: 45, z: 99.2, yaw: halfPi, role: 'retail' }, // LEGO Store west counter (visual front [-42.5, -41.6])
  { x: -10.8, y: 45, z: 65.4, yaw: 0, role: 'retail' }, // NARUMIYA HAPPY PARK
  { x: 22.3, y: 45, z: 86.16, yaw: 0, role: 'retail' }, // ULTRAMAN STORE counter
  { x: 37.9, y: 45, z: 83.2, yaw: -halfPi, role: 'retail' }, // Token Ranbu Yorozuya Honpo

  // 13F Staff (recessed cleanly inside rear half of counters)
  { x: 29.4, y: 51, z: 116.64, yaw: pi, role: 'retail' }, // Nintendo OSAKA south counter (visual front [115.2, 116.1])
  { x: 52.62, y: 51, z: 87.5, yaw: -halfPi, role: 'retail' }, // Pokemon Center OSAKA east counter (visual front [51.0, 51.9])
  { x: -42.6, y: 51, z: 92.98, yaw: 0, role: 'food' }, // CAPCOM CAFE service counter (visual front [93.4, 94.2])
  { x: -24.2, y: 51, z: 107.42, yaw: pi, role: 'retail' }, // Harry Potter Mahoudokoro wand counter (visual front [106.0, 106.9])
  { x: -8.3, y: 51, z: 73.58, yaw: 0, role: 'retail' }, // Tomica Plarail Shop counter (visual front [74.0, 74.8])
  { x: -11.8, y: 51, z: 96.58, yaw: pi, role: 'retail' }, // 13F ? Info Desk (visual front [94.8, 95.8])
] as const

export const lucuaSouth1213MeetingPoints: readonly Spawn[] = [
  // 12F Meeting Points: JUMP SHOP forecourt, PUPPET SUNSUN meadow, STAR WARS monolith, LEGO Store, ULTRAMAN & SE Overlook
  { x: -5.1, y: 45, z: 93.2, yaw: pi },
  { x: 34.0, y: 45, z: 71.4, yaw: pi },
  { x: -47.2, y: 45, z: 87.8, yaw: -halfPi },
  { x: -33.5, y: 45, z: 95.6, yaw: 0 },
  { x: 25.0, y: 45, z: 92.8, yaw: pi },
  { x: 48.0, y: 45, z: 109.5, yaw: 0.6 },

  // 13F Meeting Points: Nintendo red hero column, Pokemon Center plinth, ONE PIECE front, CAPCOM, Harry Potter, POP MART, Tomica & SQUARE ENIX NEXUS
  { x: 27.5, y: 51, z: 99.0, yaw: 0 },
  { x: 36.4, y: 51, z: 91.2, yaw: pi },
  { x: -1.4, y: 51, z: 104.6, yaw: 0 },
  { x: -34.0, y: 51, z: 101.8, yaw: pi },
  { x: -37.4, y: 51, z: 104.5, yaw: 0 },
  { x: -34.0, y: 51, z: 78.8, yaw: pi },
  { x: -47.8, y: 51, z: 87.2, yaw: -halfPi },
  { x: 48.5, y: 51, z: 109.0, yaw: 0.7 },
] as const

// ----------------------------------------------------------------------------
// 10. Canonical Export Aliases
// ----------------------------------------------------------------------------

export const lucuaSouth1213Areas: readonly Area[] = lucuaSouth1213Plan.areas
export const lucuaSouth1213Obstacles: readonly Rect[] = lucuaSouth1213Plan.fixtures
export const lucuaSouth1213Lanes: readonly Lane[] = lucuaSouth1213Plan.lanes
export const lucuaSouth1213Places: readonly Place[] = lucuaSouth1213Plan.pins
