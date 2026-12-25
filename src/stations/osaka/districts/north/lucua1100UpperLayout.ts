import { type Area, type Lane, type Place, type Point, type Ramp, type Rect, type Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { LUCUA_INTERIOR_LIFT_BOXES } from '../../lifts/lucuaInteriorLiftsLayout.ts'
import {
  LUCUA1100_ESC_NORTH_Z,
  LUCUA1100_ESC_SOUTH_Z,
  LUCUA1100_ESC_W,
  subtractBoxes,
  type Box2D,
} from './lucua1100MidLayout.ts'

// ============================================================================
// Pure-Node Layout & Collision Specification for LUCUA 1100 (West Wing) 7F–9F
// (7F Lifestyle & bills Osaka · 8F isetan Men's Style & SANWA COFFEE WORKS ·
//  9F 6.0 m Loft 梅田 蔦屋書店 / Starbucks Coffee / SHARE LOUNGE / Kitamura /
//  LE GARAGE) and Central Criss-Cross Escalators (6F -> 7F -> 8F -> 9F -> 10F).
//
// ZERO Three.js / core/art.ts imports so tools/bake.mjs loads this directly.
// All new walkable floor slabs strictly use style: 'gallery'.
// Follows Phase 2 architectural & coordinate contract (#261, #262).
// ============================================================================

export type Lucua1100UpperFloorNum = 7 | 8 | 9
export type Lucua1100UpperFaceDir = 'north' | 'south' | 'east' | 'west'

export type Lucua1100UpperEscalatorSpec = {
  readonly id: 'esc6to7' | 'esc7to8' | 'esc8to9' | 'esc9to10'
  readonly fromFloor: 6 | 7 | 8 | 9
  readonly toFloor: 7 | 8 | 9 | 10
  readonly fromY: number
  readonly toY: number
  readonly from: readonly [x: number, z: number]
  readonly to: readonly [x: number, z: number]
  readonly w: number
  readonly bank: 'south' | 'north'
  readonly well: Box2D
}

export type Lucua1100UpperShopTheme =
  | 'bills'
  | 'tandey'
  | 'iittala'
  | 'clarks'
  | 'jsf'
  | 'unico'
  | 'nakagawa'
  | 'unitedTokyo'
  | 'kaneko'
  | 'keyuca'
  | 'momoNatural'
  | 'lifestyle'
  | 'babyRoom'
  | 'isetanMens'
  | 'northFace'
  | 'sanwaCoffee'
  | 'redWing'
  | 'timberland'
  | 'kashiyama'
  | 'urbanResearch'
  | 'mensFashion'
  | 'restroom'
  | 'tsutayaLounge'
  | 'shareLounge'
  | 'kitamura'
  | 'leGarage'
  | 'tsutayaBoutique'

export type Lucua1100UpperShopSpec = {
  readonly id: string
  readonly floor: Lucua1100UpperFloorNum
  readonly y: number
  readonly name: string
  readonly sub: string
  readonly theme: Lucua1100UpperShopTheme
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly front: Lucua1100UpperFaceDir
  readonly secondaryFront?: Lucua1100UpperFaceDir
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly accent: string
  readonly walkIn?: boolean
}

export type Lucua1100UpperBladeSpec = {
  readonly id: string
  readonly floor: Lucua1100UpperFloorNum
  readonly y: number
  readonly mountY: number
  readonly x: number
  readonly z: number
  readonly w: number
  readonly h: number
  readonly rotY: number
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly frontJp: string
  readonly frontEn: string
  readonly backJp: string
  readonly backEn: string
}

export type Lucua1100UpperCameraCeilingSpec = {
  readonly id: string
  readonly y: number
  readonly clear: number
  readonly top: number
  readonly outline: Point[]
  readonly ramps: readonly Ramp[]
}

export type Lucua1100UpperStaffSpec = Spawn & { readonly role: 'retail' | 'food' }

export type OvalShelfSegmentSpec = {
  readonly id: string
  readonly cx: number
  readonly cz: number
  readonly length: number
  readonly depth: number
  readonly rotY: number
  readonly height: number
  readonly categoryJp: string
  readonly categoryEn: string
}

export type FurnitureClusterSpec = {
  readonly id: string
  readonly floor: Lucua1100UpperFloorNum
  readonly y: number
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
  readonly kind:
    | 'billsTable'
    | 'billsCredenza'
    | 'billsHalfWall'
    | 'jsfVignette'
    | 'sanwaSofa'
    | 'sanwaDivider'
    | 'sanwaTree'
    | 'isetanVitrine'
    | 'tsutayaLoungeTable'
    | 'tsutayaTree'
    | 'tsutayaLowShelf'
    | 'shareLoungeDesk'
    | 'shareLoungeCounter'
    | 'starbucksTable'
    | 'leGarageTable'
}

// ----------------------------------------------------------------------------
// 1. Exact Envelopes, Ceiling Heights & Portal Contracts (#261)
// ----------------------------------------------------------------------------

export const LUCUA1100_UPPER_Y = {
  7: 26,
  8: 29.5,
  9: 33,
} as const satisfies Record<Lucua1100UpperFloorNum, number>

// Strictly <= y_above - 0.22 m and cleanly below auto-soffits (29.34 / 32.84 / 38.84)
export const LUCUA1100_UPPER_CEILINGS = {
  7: { underside: 29.22, top: 29.28, clear: 3.06, nextFloorY: 29.5, wallH: 3.18 },
  8: { underside: 32.72, top: 32.78, clear: 3.06, nextFloorY: 33.0, wallH: 3.18 },
  9: { underside: 38.62, top: 38.7, clear: 5.45, nextFloorY: 39.0, wallH: 5.56 },
} as const

export const LUCUA1100_UPPER_ENVELOPE: Box2D = {
  x0: -119.0,
  x1: -27.2,
  z0: -103.2,
  z1: -52.2,
}

// Threshold connector slab bridging LUCUA 1100 7F (x = -27.2) seamlessly onto 7F Atrium Bridge (x = -26.57)
export const LUCUA1100_7F_BRIDGE_PORTAL = {
  y: 26,
  z0: -76.0,
  z1: -71.24,
  slab: { x0: -27.3, x1: -26.3, z0: -76.0, z1: -71.24 } as Box2D,
} as const

// Mandatory interior lift shaft & clear apron exclusion boxes (single source of truth)
export const LUCUA1100_UPPER_LIFT_EXCLUSIONS = {
  umekita: LUCUA_INTERIOR_LIFT_BOXES.lucua1100Umekita,
  atrium: LUCUA_INTERIOR_LIFT_BOXES.lucua1100Atrium,
} as const

// ----------------------------------------------------------------------------
// 2. Central Criss-Cross Paired Escalators (6F -> 7F -> 8F -> 9F -> 10F)
// ----------------------------------------------------------------------------
// Continues lucua1100MidLayout.ts alternating criss-cross stack cleanly:
//   - North bank (z = -76.2, w = 1.72 -> z ∈ [-77.92, -74.48]) rises West (-X): 6F->7F, 8F->9F
//   - South bank (z = -72.2, w = 1.72 -> z ∈ [-73.92, -70.48]) rises East (+X): 7F->8F, 9F->10F
//   - tools.ts:78 automatically cuts esc9to10 out of 10F floor slab & 38.84 auto-soffit.

export const LUCUA1100_UPPER_ESCALATORS: readonly Lucua1100UpperEscalatorSpec[] = [
  {
    id: 'esc6to7',
    fromFloor: 6,
    toFloor: 7,
    fromY: 22,
    toY: 26,
    from: [-66.0, LUCUA1100_ESC_NORTH_Z],
    to: [-74.0, LUCUA1100_ESC_NORTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'north',
    well: { x0: -74.0, x1: -66.0, z0: -77.92, z1: -74.48 },
  },
  {
    id: 'esc7to8',
    fromFloor: 7,
    toFloor: 8,
    fromY: 26,
    toY: 29.5,
    from: [-73.6, LUCUA1100_ESC_SOUTH_Z],
    to: [-66.4, LUCUA1100_ESC_SOUTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'south',
    well: { x0: -73.6, x1: -66.4, z0: -73.92, z1: -70.48 },
  },
  {
    id: 'esc8to9',
    fromFloor: 8,
    toFloor: 9,
    fromY: 29.5,
    toY: 33,
    from: [-66.4, LUCUA1100_ESC_NORTH_Z],
    to: [-73.6, LUCUA1100_ESC_NORTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'north',
    well: { x0: -73.6, x1: -66.4, z0: -77.92, z1: -74.48 },
  },
  {
    id: 'esc9to10',
    fromFloor: 9,
    toFloor: 10,
    fromY: 33,
    toY: 39,
    from: [-76.0, LUCUA1100_ESC_SOUTH_Z],
    to: [-64.4, LUCUA1100_ESC_SOUTH_Z],
    w: LUCUA1100_ESC_W,
    bank: 'south',
    well: { x0: -76.0, x1: -64.4, z0: -73.92, z1: -70.48 },
  },
] as const

export const LUCUA1100_UPPER_ESC_SPINES: readonly {
  readonly floor: Lucua1100UpperFloorNum
  readonly y: number
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
}[] = [
  { floor: 7, y: 26, x0: -74.0, x1: -66.0, z0: -74.38, z1: -74.02, height: 1.12 },
  { floor: 8, y: 29.5, x0: -73.6, x1: -66.4, z0: -74.38, z1: -74.02, height: 1.12 },
  { floor: 9, y: 33, x0: -76.0, x1: -64.4, z0: -74.38, z1: -74.02, height: 1.12 },
] as const

function boxToRing(b: Box2D): Point[] {
  return [
    [b.x0, b.z0],
    [b.x1, b.z0],
    [b.x1, b.z1],
    [b.x0, b.z1],
  ]
}

export function upperFloorHolesFor(floor: Lucua1100UpperFloorNum): Box2D[] {
  const holes: Box2D[] = []
  for (const esc of LUCUA1100_UPPER_ESCALATORS) {
    if (esc.toFloor === floor) holes.push(esc.well)
  }
  return holes
}

export function upperCeilingHolesFor(floor: Lucua1100UpperFloorNum): Box2D[] {
  const holes: Box2D[] = []
  for (const esc of LUCUA1100_UPPER_ESCALATORS) {
    if (esc.fromFloor === floor) holes.push(esc.well)
  }
  // Keep lift shaft cavities clear of interior ceiling slabs (zero z-fighting w/ shaft enclosures)
  holes.push(LUCUA1100_UPPER_LIFT_EXCLUSIONS.umekita.shaft)
  holes.push(LUCUA1100_UPPER_LIFT_EXCLUSIONS.atrium.shaft)
  return holes
}

// ----------------------------------------------------------------------------
// 3. Verified 2026-12-15 LUCUA 1100 7F–9F Tenant Roster (Official Maps + Photos)
// ----------------------------------------------------------------------------

export const LUCUA1100_UPPER_SHOPS: readonly Lucua1100UpperShopSpec[] = [
  // ---- 7F (y = 26, H = 3.18 m): Lifestyle, Furniture, Tableware & bills Osaka ----
  {
    id: '7f-baby-room',
    floor: 7,
    y: 26,
    name: '7F ベビールーム · お手洗い',
    sub: 'BABY ROOM · NURSING & RESTROOMS',
    theme: 'babyRoom',
    x0: -118.4,
    x1: -104.0,
    z0: -102.6,
    z1: -94.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#f2ece2',
    fasciaFg: '#4c3e32',
    accent: '#c8a674',
  },
  {
    id: '7f-presenters-room',
    floor: 7,
    y: 26,
    name: "Presenter's Room · Big Mama",
    sub: 'ALTERATIONS & GIFT CONCIERGE',
    theme: 'lifestyle',
    x0: -101.6,
    x1: -92.4,
    z0: -102.6,
    z1: -94.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#efe9df',
    fasciaFg: '#352e27',
    accent: '#b69772',
  },
  {
    id: '7f-hacoa',
    floor: 7,
    y: 26,
    name: 'Hacoa DIRECT STORE',
    sub: 'WOODEN CRAFT DESIGN · SABAE',
    theme: 'lifestyle',
    x0: -84.6,
    x1: -73.0,
    z0: -102.6,
    z1: -94.2,
    height: 3.18,
    front: 'south',
    fasciaBg: '#624836',
    fasciaFg: '#fcf6ec',
    accent: '#c9a16d',
  },
  {
    id: '7f-united-tokyo',
    floor: 7,
    y: 26,
    name: 'UNITED TOKYO',
    sub: 'CONTEMPORARY JAPANESE FASHION',
    theme: 'unitedTokyo',
    x0: -71.0,
    x1: -54.5,
    z0: -102.6,
    z1: -94.0,
    height: 3.18,
    front: 'south',
    fasciaBg: '#232426',
    fasciaFg: '#ffffff',
    accent: '#9ca0a4',
  },
  {
    id: '7f-nakagawa',
    floor: 7,
    y: 26,
    name: '中川政七商店',
    sub: 'JAPANESE CRAFT & LIVING GOODS',
    theme: 'nakagawa',
    x0: -52.5,
    x1: -39.5,
    z0: -102.6,
    z1: -94.0,
    height: 3.18,
    front: 'south',
    fasciaBg: '#f4efe4',
    fasciaFg: '#2e2924',
    accent: '#9f4e3c',
  },
  {
    id: '7f-receno',
    floor: 7,
    y: 26,
    name: 'Re:CENO',
    sub: 'NATURAL VINTAGE INTERIORS',
    theme: 'lifestyle',
    x0: -37.2,
    x1: -27.8,
    z0: -102.6,
    z1: -84.0,
    height: 3.18,
    front: 'west',
    fasciaBg: '#5f4938',
    fasciaFg: '#faf4ea',
    accent: '#c9a678',
  },
  {
    id: '7f-keyuca',
    floor: 7,
    y: 26,
    name: 'KEYUCA',
    sub: 'SIMPLE & NATURAL HOME GOODS',
    theme: 'keyuca',
    x0: -118.4,
    x1: -107.4,
    z0: -91.0,
    z1: -73.0,
    height: 3.18,
    front: 'east',
    fasciaBg: '#6d5747',
    fasciaFg: '#ffffff',
    accent: '#c2a472',
  },
  {
    id: '7f-momo-natural',
    floor: 7,
    y: 26,
    name: 'MOMO NATURAL',
    sub: 'OAK FURNITURE & FABRIC LIVING',
    theme: 'momoNatural',
    x0: -118.4,
    x1: -107.4,
    z0: -71.2,
    z1: -53.2,
    height: 3.18,
    front: 'east',
    fasciaBg: '#ede6da',
    fasciaFg: '#42362c',
    accent: '#b89468',
  },
  {
    id: '7f-watashi-no-heya',
    floor: 7,
    y: 26,
    name: '私の部屋 · BASIC AND ACCENT',
    sub: 'TABLEWARE & DAILY LIVING',
    theme: 'lifestyle',
    x0: -101.0,
    x1: -86.2,
    z0: -89.2,
    z1: -82.0,
    height: 3.18,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#f4efe6',
    fasciaFg: '#352e27',
    accent: '#bfa07a',
  },
  {
    id: '7f-kiu-osmosis',
    floor: 7,
    y: 26,
    name: 'KiU · OSMOSIS',
    sub: 'ALL-WEATHER GEAR & FASHION',
    theme: 'lifestyle',
    x0: -101.0,
    x1: -86.2,
    z0: -77.4,
    z1: -70.6,
    height: 3.18,
    front: 'north',
    secondaryFront: 'south',
    fasciaBg: '#3b3733',
    fasciaFg: '#f9f3e8',
    accent: '#d6a45c',
  },
  {
    id: '7f-manhattan-wpc',
    floor: 7,
    y: 26,
    name: 'Manhattan Portage · Wpc.',
    sub: 'URBAN BAGS & RAIN GOODS',
    theme: 'lifestyle',
    x0: -82.5,
    x1: -70.4,
    z0: -88.8,
    z1: -82.0,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#272423',
    fasciaFg: '#ffffff',
    accent: '#d9382e',
  },
  {
    id: '7f-kaneko-optical',
    floor: 7,
    y: 26,
    name: '金子眼鏡 KANEKO OPTICAL',
    sub: 'HANDCRAFTED EYEWEAR · SABAE',
    theme: 'kaneko',
    x0: -69.6,
    x1: -57.6,
    z0: -88.8,
    z1: -82.0,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#4c382a',
    fasciaFg: '#faf3e4',
    accent: '#c8a66e',
  },
  {
    id: '7f-iittala',
    floor: 7,
    y: 26,
    name: 'iittala',
    sub: 'FINNISH GLASS & NORDIC DESIGN',
    theme: 'iittala',
    x0: -54.0,
    x1: -45.6,
    z0: -84.2,
    z1: -77.6,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#f6f5f2',
    fasciaFg: '#222428',
    accent: '#d6342c',
  },
  {
    id: '7f-clarks',
    floor: 7,
    y: 26,
    name: 'Clarks ORIGINALS',
    sub: 'BRITISH FOOTWEAR HERITAGE',
    theme: 'clarks',
    x0: -45.0,
    x1: -37.2,
    z0: -84.2,
    z1: -77.6,
    height: 3.18,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#2b2826',
    fasciaFg: '#f8f4ec',
    accent: '#c5a474',
  },
  {
    id: '7f-tandey-oak',
    floor: 7,
    y: 26,
    name: 'tandey oak',
    sub: 'NATURAL APPAREL & LEATHER GOODS',
    theme: 'tandey',
    x0: -34.6,
    x1: -27.8,
    z0: -70.4,
    z1: -66.4,
    height: 3.18,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#ece4d8',
    fasciaFg: '#3a3028',
    accent: '#b4926c',
  },
  {
    id: '7f-unico',
    floor: 7,
    y: 26,
    name: 'unico',
    sub: 'SCANDINAVIAN INSPIRED FURNITURE',
    theme: 'unico',
    x0: -102.0,
    x1: -82.0,
    z0: -63.8,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#efe9df',
    fasciaFg: '#3c342e',
    accent: '#8a9c68',
  },
  {
    id: '7f-js-furniture',
    floor: 7,
    y: 26,
    name: 'journal standard Furniture',
    sub: 'VINTAGE & MODERN LIVING',
    theme: 'jsf',
    x0: -80.2,
    x1: -57.2,
    z0: -63.8,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#3e332a',
    fasciaFg: '#f8f2e6',
    accent: '#c69252',
    walkIn: true,
  },
  {
    id: '7f-bills-osaka',
    floor: 7,
    y: 26,
    name: 'bills Osaka',
    sub: 'ALL-DAY DINING · SYDNEY CAFE',
    theme: 'bills',
    x0: -54.8,
    x1: -27.8,
    z0: -63.8,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#f2eadc',
    fasciaFg: '#4c3a2d',
    accent: '#b97c5a',
    walkIn: true,
  },

  // ---- 8F (y = 29.5, H = 3.18 m): isetan Men's Style & SANWA COFFEE WORKS ----
  {
    id: '8f-restroom',
    floor: 8,
    y: 29.5,
    name: 'お手洗い · RESTROOMS',
    sub: '8F WEST · ACCESSIBLE WC',
    theme: 'restroom',
    x0: -118.4,
    x1: -106.5,
    z0: -102.6,
    z1: -94.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#222120',
    fasciaFg: '#f4ede0',
    accent: '#b89b6e',
  },
  {
    id: '8f-isetan-mens-goods-n',
    floor: 8,
    y: 29.5,
    name: "isetan Men's Style",
    sub: 'SOCKS · UNDERWEAR · GROOMING',
    theme: 'isetanMens',
    x0: -104.2,
    x1: -92.5,
    z0: -102.6,
    z1: -94.6,
    height: 3.18,
    front: 'south',
    fasciaBg: '#1e1d1b',
    fasciaFg: '#f4ede0',
    accent: '#b89a6a',
  },
  {
    id: '8f-nigel-cabourn',
    floor: 8,
    y: 29.5,
    name: 'NIGEL CABOURN',
    sub: 'ARMY GYM · AUTHENTIC HERITAGE',
    theme: 'isetanMens',
    x0: -84.6,
    x1: -69.6,
    z0: -102.6,
    z1: -94.2,
    height: 3.18,
    front: 'south',
    fasciaBg: '#262b24',
    fasciaFg: '#f2ead8',
    accent: '#b6985e',
  },
  {
    id: '8f-north-face-man',
    floor: 8,
    y: 29.5,
    name: 'THE NORTH FACE MAN',
    sub: 'TECHNICAL OUTERWEAR & GEAR',
    theme: 'northFace',
    x0: -67.6,
    x1: -52.0,
    z0: -102.6,
    z1: -94.0,
    height: 3.18,
    front: 'south',
    fasciaBg: '#1a1b1d',
    fasciaFg: '#ffffff',
    accent: '#d9382e',
  },
  {
    id: '8f-mens-grooming',
    floor: 8,
    y: 29.5,
    name: "HAIR'S ZENON · GROOMING",
    sub: "MEN'S SHAVE & BARBER SALON",
    theme: 'mensFashion',
    x0: -50.0,
    x1: -39.2,
    z0: -102.6,
    z1: -94.2,
    height: 3.18,
    front: 'south',
    fasciaBg: '#2b2826',
    fasciaFg: '#f5efe6',
    accent: '#a89272',
  },
  {
    id: '8f-universal-language',
    floor: 8,
    y: 29.5,
    name: "UNIVERSAL LANGUAGE MEASURE'S",
    sub: 'CUSTOM ORDER SUITS & TAILORING',
    theme: 'mensFashion',
    x0: -37.2,
    x1: -27.8,
    z0: -102.6,
    z1: -84.0,
    height: 3.18,
    front: 'west',
    fasciaBg: '#242322',
    fasciaFg: '#f7f2e8',
    accent: '#c0a270',
  },
  {
    id: '8f-isetan-mens-west',
    floor: 8,
    y: 29.5,
    name: "isetan Men's Style",
    sub: "LEATHER GOODS · MEN'S SHOES · BAGS",
    theme: 'isetanMens',
    x0: -118.4,
    x1: -106.5,
    z0: -91.0,
    z1: -70.0,
    height: 3.18,
    front: 'east',
    fasciaBg: '#1e1d1b',
    fasciaFg: '#f4ece0',
    accent: '#c2a472',
  },
  {
    id: '8f-isetan-mens-island',
    floor: 8,
    y: 29.5,
    name: "isetan Men's Style · JEWELRY",
    sub: 'FRAGRANCE · TIES · WATCHES',
    theme: 'isetanMens',
    x0: -100.8,
    x1: -86.4,
    z0: -88.2,
    z1: -81.0,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1c1b1a',
    fasciaFg: '#f3eadc',
    accent: '#bfa06e',
  },
  {
    id: '8f-raum-vintage',
    floor: 8,
    y: 29.5,
    name: 'RAUM VINTAGE · CRONOS',
    sub: "isetan Men's Style · SELECT",
    theme: 'isetanMens',
    x0: -82.5,
    x1: -60.0,
    z0: -88.6,
    z1: -82.0,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#1e1d1c',
    fasciaFg: '#f4ede2',
    accent: '#b6986a',
  },
  {
    id: '8f-sanwa-coffee',
    floor: 8,
    y: 29.5,
    name: 'SANWA COFFEE WORKS',
    sub: 'ROASTERY & SPECIALTY ESPRESSO BAR',
    theme: 'sanwaCoffee',
    x0: -55.5,
    x1: -37.5,
    z0: -89.5,
    z1: -77.6,
    height: 3.18,
    front: 'south',
    secondaryFront: 'east',
    fasciaBg: '#252321',
    fasciaFg: '#ffffff',
    accent: '#c2925c',
    walkIn: true,
  },
  {
    id: '8f-timberland',
    floor: 8,
    y: 29.5,
    name: 'Timberland · Columbia',
    sub: 'BLACK LABEL & OUTDOOR HERITAGE',
    theme: 'timberland',
    x0: -55.5,
    x1: -45.4,
    z0: -74.8,
    z1: -69.6,
    height: 3.18,
    front: 'south',
    secondaryFront: 'north',
    fasciaBg: '#3a2c22',
    fasciaFg: '#f8f0e2',
    accent: '#d69a3c',
  },
  {
    id: '8f-red-wing',
    floor: 8,
    y: 29.5,
    name: 'RED WING',
    sub: 'SHOE STORE · HERITAGE WORK BOOTS',
    theme: 'redWing',
    x0: -44.8,
    x1: -37.2,
    z0: -74.8,
    z1: -69.6,
    height: 3.18,
    front: 'east',
    secondaryFront: 'south',
    fasciaBg: '#34241e',
    fasciaFg: '#faf3e8',
    accent: '#b83c2c',
  },
  {
    id: '8f-9999-eyewear',
    floor: 8,
    y: 29.5,
    name: '999.9 FOUR NINES',
    sub: "SELECTED BY GLASSMAN'S",
    theme: 'isetanMens',
    x0: -118.4,
    x1: -106.5,
    z0: -68.0,
    z1: -53.6,
    height: 3.18,
    front: 'east',
    fasciaBg: '#1b1b1d',
    fasciaFg: '#ffffff',
    accent: '#a89270',
  },
  {
    id: '8f-gregory',
    floor: 8,
    y: 29.5,
    name: 'GREGORY · ABAHOUSE',
    sub: "isetan Men's Style · PACKS & CASUAL",
    theme: 'isetanMens',
    x0: -101.0,
    x1: -83.5,
    z0: -64.0,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#1f2022',
    fasciaFg: '#f8f4ec',
    accent: '#c4964c',
  },
  {
    id: '8f-kashiyama',
    floor: 8,
    y: 29.5,
    name: 'KASHIYAMA · ACE BAGS',
    sub: 'ORDER MADE SUITS & LUGGAGE',
    theme: 'kashiyama',
    x0: -81.5,
    x1: -62.5,
    z0: -64.0,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#1d1e22',
    fasciaFg: '#f4efe6',
    accent: '#c2a674',
  },
  {
    id: '8f-takeo-kikuchi',
    floor: 8,
    y: 29.5,
    name: 'TAKEO KIKUCHI · ONLY PREMIO',
    sub: 'TOKYO TAILORED MENSWEAR',
    theme: 'mensFashion',
    x0: -60.5,
    x1: -45.5,
    z0: -64.0,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    fasciaBg: '#252424',
    fasciaFg: '#f6f2ea',
    accent: '#b49468',
  },
  {
    id: '8f-urban-research',
    floor: 8,
    y: 29.5,
    name: 'URBAN RESEARCH',
    sub: "MEN'S SELECT & QUEEN CLASSICO",
    theme: 'urbanResearch',
    x0: -43.5,
    x1: -27.8,
    z0: -66.0,
    z1: -52.8,
    height: 3.18,
    front: 'north',
    secondaryFront: 'west',
    fasciaBg: '#222426',
    fasciaFg: '#ffffff',
    accent: '#8a9298',
  },

  // ---- 9F (y = 33, 6.0 m LOFT, H = 5.46 m): 梅田 蔦屋書店 Flagship Showpiece ----
  {
    id: '9f-restroom',
    floor: 9,
    y: 33,
    name: 'お手洗い · RESTROOMS',
    sub: '9F WEST · ACCESSIBLE WC',
    theme: 'restroom',
    x0: -118.4,
    x1: -106.0,
    z0: -102.6,
    z1: -94.6,
    height: 5.46,
    front: 'south',
    fasciaBg: '#272320',
    fasciaFg: '#f8f2e6',
    accent: '#b89464',
  },
  {
    id: '9f-kitamura-apple',
    floor: 9,
    y: 33,
    name: 'kitamura · Apple 正規サービスプロバイダ',
    sub: 'PHOTO MARCHE BY KITAMURA CAMERA',
    theme: 'kitamura',
    x0: -84.5,
    x1: -55.0,
    z0: -102.6,
    z1: -96.4,
    height: 5.46,
    front: 'south',
    fasciaBg: '#171718',
    fasciaFg: '#ffffff',
    accent: '#d6b482',
  },
  {
    id: '9f-ethical-cu',
    floor: 9,
    y: 33,
    name: 'Ethical Sea +m · CU',
    sub: 'ORGANIC BEAUTY & HAIR CARE',
    theme: 'tsutayaBoutique',
    x0: -52.5,
    x1: -36.5,
    z0: -102.6,
    z1: -96.0,
    height: 5.46,
    front: 'south',
    fasciaBg: '#3c2b20',
    fasciaFg: '#f8f0e4',
    accent: '#c29864',
  },
  {
    id: '9f-wedding-lifull',
    floor: 9,
    y: 33,
    name: "WEDDING DESIGN LAB · LIFULL HOME'S",
    sub: 'LIFESTYLE DESIGN CONSULTING',
    theme: 'tsutayaBoutique',
    x0: -34.5,
    x1: -27.8,
    z0: -96.0,
    z1: -83.8,
    height: 5.46,
    front: 'west',
    fasciaBg: '#3d2c21',
    fasciaFg: '#f8f2e8',
    accent: '#c49c68',
  },
  {
    id: '9f-baan-hana',
    floor: 9,
    y: 33,
    name: 'バーン・ハナ · TSUTAYA BOOKS',
    sub: 'RELAXATION & BOOK GALLERY WEST',
    theme: 'tsutayaBoutique',
    x0: -118.4,
    x1: -108.5,
    z0: -92.0,
    z1: -75.0,
    height: 5.46,
    front: 'east',
    fasciaBg: '#3a281d',
    fasciaFg: '#f8f0e2',
    accent: '#c49862',
  },
  {
    id: '9f-cio-ohmyglasses',
    floor: 9,
    y: 33,
    name: 'CIO STORE · Oh My Glasses TOKYO',
    sub: 'TECH GADGETS · EYEWEAR · WATCH REPAIR',
    theme: 'tsutayaBoutique',
    x0: -118.4,
    x1: -108.5,
    z0: -73.0,
    z1: -53.6,
    height: 5.46,
    front: 'east',
    fasciaBg: '#38261c',
    fasciaFg: '#f8f0e2',
    accent: '#c49862',
  },
  {
    id: '9f-burnish',
    floor: 9,
    y: 33,
    name: '靴磨き専門店 Burnish',
    sub: 'SHOE SHINE & LEATHER CARE',
    theme: 'tsutayaBoutique',
    x0: -33.5,
    x1: -27.8,
    z0: -74.6,
    z1: -69.0,
    height: 3.6,
    front: 'west',
    fasciaBg: '#2e221b',
    fasciaFg: '#f8efe2',
    accent: '#c29860',
  },
  {
    id: '9f-tsutaya-garden-lounge',
    floor: 9,
    y: 33,
    name: '梅田 蔦屋書店 · GARDEN LOUNGE',
    sub: '6.0 m LOFT READING GARDEN',
    theme: 'tsutayaLounge',
    x0: -98.5,
    x1: -72.0,
    z0: -60.5,
    z1: -52.8,
    height: 5.56,
    front: 'north',
    fasciaBg: '#3b281c',
    fasciaFg: '#ffffff',
    accent: '#d6a468',
    walkIn: true,
  },
  {
    id: '9f-le-garage',
    floor: 9,
    y: 33,
    name: 'LE GARAGE',
    sub: 'CAFE & BAR · UMEDA TSUTAYA BOOKS',
    theme: 'leGarage',
    x0: -69.5,
    x1: -50.5,
    z0: -60.5,
    z1: -52.8,
    height: 5.56,
    front: 'north',
    fasciaBg: '#f4f2ee',
    fasciaFg: '#282624',
    accent: '#bfc4c8',
    walkIn: true,
  },
  {
    id: '9f-share-lounge-se',
    floor: 9,
    y: 33,
    name: 'SHARE LOUNGE · ANNEX',
    sub: 'CO-WORKING & LOUNGE READING',
    theme: 'shareLounge',
    x0: -47.5,
    x1: -27.8,
    z0: -63.2,
    z1: -52.8,
    height: 5.56,
    front: 'north',
    fasciaBg: '#1c242c',
    fasciaFg: '#d8f4ff',
    accent: '#7cd8ff',
    walkIn: true,
  },
] as const

// ----------------------------------------------------------------------------
// 4. 9F Umeda Tsutaya Books Signature Architecture Single-Source Coordinates
// ----------------------------------------------------------------------------

// 155 m Oval Ring Floor-to-Ceiling Walnut Bookcases encircling the central core
// (wide 6–11 m open archways on North, South, East & West so circulation flows smoothly!)
export const LUCUA1100_9F_OVAL_SHELVES: readonly OvalShelfSegmentSpec[] = [
  {
    id: 'oval-north-w',
    cx: -77.0,
    cz: -90.65,
    length: 12.0,
    depth: 1.04,
    rotY: 0,
    height: 5.42,
    categoryJp: '文学・人文',
    categoryEn: 'LITERATURE',
  },
  {
    id: 'oval-north-e',
    cx: -58.2,
    cz: -90.65,
    length: 13.4,
    depth: 1.04,
    rotY: 0,
    height: 5.42,
    categoryJp: 'デザイン・アート',
    categoryEn: 'DESIGN & ART',
  },
  {
    id: 'oval-south-w',
    cx: -76.8,
    cz: -64.25,
    length: 12.4,
    depth: 1.04,
    rotY: 0,
    height: 5.42,
    categoryJp: '時代小説・文芸',
    categoryEn: 'HISTORICAL FICTION',
  },
  {
    id: 'oval-south-e',
    cx: -57.5,
    cz: -64.25,
    length: 12.0,
    depth: 1.04,
    rotY: 0,
    height: 5.42,
    categoryJp: 'ワークスタイル',
    categoryEn: 'WORK STYLE',
  },
  {
    id: 'oval-nw-arc',
    cx: -88.9,
    cz: -86.0,
    length: 10.6,
    depth: 1.04,
    rotY: 0.745,
    height: 5.42,
    categoryJp: '旅行・建築',
    categoryEn: 'TRAVEL & ARCHITECTURE',
  },
  {
    id: 'oval-sw-arc',
    cx: -88.9,
    cz: -68.5,
    length: 10.2,
    depth: 1.04,
    rotY: -0.702,
    height: 5.42,
    categoryJp: '食・暮らし',
    categoryEn: 'CULINARY & LIVING',
  },
  {
    id: 'oval-ne-arc',
    cx: -45.85,
    cz: -86.1,
    length: 10.1,
    depth: 1.04,
    rotY: -0.764,
    height: 5.42,
    categoryJp: 'ビジネス・雑誌',
    categoryEn: 'BUSINESS & MAGAZINES',
  },
  {
    id: 'oval-se-arc',
    cx: -45.85,
    cz: -68.4,
    length: 9.7,
    depth: 1.04,
    rotY: 0.72,
    height: 5.42,
    categoryJp: 'ファッション・美容',
    categoryEn: 'FASHION & BEAUTY',
  },
] as const

// Central Circular Starbucks Coffee Hub inside East Oval (clear of esc9to10 x1 = -64.4 by 7.0 m!)
export const LUCUA1100_9F_STARBUCKS = {
  cx: -53.8,
  cz: -74.2,
  barRadius: 3.5,
  canopyRadius: 4.55,
  pillarSize: 1.88,
  collisionBox: { x0: -57.3, x1: -50.3, z0: -77.7, z1: -70.7 } as Box2D,
} as const

// Iconic Glass Book Vitrine Cube beside the East Atrium Entrance (9f_lucua1100_tsutaya_entrance_slat.jpg)
export const LUCUA1100_9F_BOOK_CUBE: Box2D = {
  x0: -41.6,
  x1: -37.2,
  z0: -73.0,
  z1: -68.8,
}

// Central SHARE LOUNGE inside North Oval (North of escalators: x ∈ [-77.5, -59.5], z ∈ [-87.5, -80.4])
export const LUCUA1100_9F_SHARE_LOUNGE_CORE: Box2D = {
  x0: -77.5,
  x1: -59.5,
  z0: -87.5,
  z1: -80.4,
}

// ----------------------------------------------------------------------------
// 5. Collided Furniture Clusters, Portals & Feature Columns (Single Source!)
// ----------------------------------------------------------------------------

export const LUCUA1100_UPPER_FURNITURE: readonly FurnitureClusterSpec[] = [
  // ---- 7F bills Osaka walk-in cafe (x ∈ [-54.8,-27.8], z ∈ [-63.8,-52.8]) ----
  {
    id: '7f-bills-halfwall-w',
    floor: 7,
    y: 26,
    x0: -49.2,
    x1: -42.4,
    z0: -63.8,
    z1: -63.1,
    height: 1.25,
    kind: 'billsHalfWall',
  },
  {
    id: '7f-bills-halfwall-e',
    floor: 7,
    y: 26,
    x0: -35.8,
    x1: -28.4,
    z0: -63.8,
    z1: -63.1,
    height: 1.25,
    kind: 'billsHalfWall',
  },
  {
    id: '7f-bills-credenza',
    floor: 7,
    y: 26,
    x0: -38.6,
    x1: -34.2,
    z0: -60.2,
    z1: -58.6,
    height: 1.35,
    kind: 'billsCredenza',
  },
  {
    id: '7f-bills-table-w',
    floor: 7,
    y: 26,
    x0: -46.8,
    x1: -41.6,
    z0: -60.6,
    z1: -57.6,
    height: 0.95,
    kind: 'billsTable',
  },
  {
    id: '7f-bills-table-e',
    floor: 7,
    y: 26,
    x0: -32.6,
    x1: -29.0,
    z0: -60.6,
    z1: -57.4,
    height: 0.95,
    kind: 'billsTable',
  },

  // ---- 7F journal standard Furniture walk-in vignette (x ∈ [-80.2,-57.2], z ∈ [-63.8,-52.8]) ----
  {
    id: '7f-jsf-vignette-w',
    floor: 7,
    y: 26,
    x0: -75.4,
    x1: -70.0,
    z0: -60.6,
    z1: -56.4,
    height: 0.96,
    kind: 'jsfVignette',
  },
  {
    id: '7f-jsf-vignette-e',
    floor: 7,
    y: 26,
    x0: -66.6,
    x1: -61.2,
    z0: -60.6,
    z1: -56.4,
    height: 0.96,
    kind: 'jsfVignette',
  },

  // ---- 8F isetan Men's Style freestanding black-plinth glass showcase vitrines ----
  {
    id: '8f-isetan-vitrine-n',
    floor: 8,
    y: 29.5,
    x0: -85.6,
    x1: -83.8,
    z0: -77.6,
    z1: -75.6,
    height: 2.85,
    kind: 'isetanVitrine',
  },
  {
    id: '8f-isetan-vitrine-s',
    floor: 8,
    y: 29.5,
    x0: -85.6,
    x1: -83.8,
    z0: -71.0,
    z1: -69.0,
    height: 2.85,
    kind: 'isetanVitrine',
  },

  // ---- 8F SANWA COFFEE WORKS walk-in roastery lounge (x ∈ [-55.5,-37.5], z ∈ [-89.5,-77.6]) ----
  {
    id: '8f-sanwa-divider',
    floor: 8,
    y: 29.5,
    x0: -49.2,
    x1: -44.8,
    z0: -84.2,
    z1: -83.5,
    height: 1.38,
    kind: 'sanwaDivider',
  },
  {
    id: '8f-sanwa-sofa-w',
    floor: 8,
    y: 29.5,
    x0: -48.6,
    x1: -44.4,
    z0: -82.4,
    z1: -79.4,
    height: 0.92,
    kind: 'sanwaSofa',
  },
  {
    id: '8f-sanwa-sofa-e',
    floor: 8,
    y: 29.5,
    x0: -42.4,
    x1: -38.6,
    z0: -86.4,
    z1: -83.0,
    height: 0.92,
    kind: 'sanwaSofa',
  },
  {
    id: '8f-sanwa-tree',
    floor: 8,
    y: 29.5,
    x0: -42.2,
    x1: -40.8,
    z0: -81.0,
    z1: -79.6,
    height: 2.65,
    kind: 'sanwaTree',
  },

  // ---- 9F SHARE LOUNGE Central Core (x ∈ [-77.5,-59.5], z ∈ [-87.5,-80.4]) ----
  {
    id: '9f-share-counter-n',
    floor: 9,
    y: 33,
    x0: -77.4,
    x1: -64.0,
    z0: -87.4,
    z1: -86.4,
    height: 1.12,
    kind: 'shareLoungeCounter',
  },
  {
    id: '9f-share-counter-w',
    floor: 9,
    y: 33,
    x0: -77.4,
    x1: -76.4,
    z0: -86.36,
    z1: -80.6,
    height: 1.12,
    kind: 'shareLoungeCounter',
  },
  {
    id: '9f-share-desk-w',
    floor: 9,
    y: 33,
    x0: -74.0,
    x1: -69.4,
    z0: -84.6,
    z1: -82.0,
    height: 0.96,
    kind: 'shareLoungeDesk',
  },
  {
    id: '9f-share-desk-e',
    floor: 9,
    y: 33,
    x0: -66.8,
    x1: -62.2,
    z0: -84.6,
    z1: -82.0,
    height: 0.96,
    kind: 'shareLoungeDesk',
  },

  // ---- 9F Starbucks Reading Tables (East/West flanks clear of escalators!) ----
  {
    id: '9f-starbucks-table-s',
    floor: 9,
    y: 33,
    x0: -61.8,
    x1: -59.2,
    z0: -70.6,
    z1: -68.2,
    height: 0.98,
    kind: 'starbucksTable',
  },
  {
    id: '9f-starbucks-table-n',
    floor: 9,
    y: 33,
    x0: -56.4,
    x1: -53.8,
    z0: -84.4,
    z1: -82.0,
    height: 0.98,
    kind: 'starbucksTable',
  },

  // ---- 9F Tsutaya Garden Lounge (SW: x ∈ [-98.5,-72.0], z ∈ [-60.5,-52.8]) ----
  {
    id: '9f-lounge-lowshelf',
    floor: 9,
    y: 33,
    x0: -91.0,
    x1: -81.0,
    z0: -60.4,
    z1: -59.6,
    height: 1.15,
    kind: 'tsutayaLowShelf',
  },
  {
    id: '9f-lounge-tree-w',
    floor: 9,
    y: 33,
    x0: -94.2,
    x1: -92.6,
    z0: -59.8,
    z1: -58.2,
    height: 4.2,
    kind: 'tsutayaTree',
  },
  {
    id: '9f-lounge-tree-e',
    floor: 9,
    y: 33,
    x0: -78.6,
    x1: -77.0,
    z0: -59.8,
    z1: -58.2,
    height: 4.3,
    kind: 'tsutayaTree',
  },
  {
    id: '9f-lounge-table-w',
    floor: 9,
    y: 33,
    x0: -91.4,
    x1: -86.6,
    z0: -57.6,
    z1: -55.0,
    height: 0.92,
    kind: 'tsutayaLoungeTable',
  },
  {
    id: '9f-lounge-table-e',
    floor: 9,
    y: 33,
    x0: -84.4,
    x1: -79.6,
    z0: -57.6,
    z1: -55.0,
    height: 0.92,
    kind: 'tsutayaLoungeTable',
  },

  // ---- 9F LE GARAGE Cafe & Bar communal tables (S: x ∈ [-69.5,-50.5], z ∈ [-60.5,-52.8]) ----
  {
    id: '9f-legarage-table-w',
    floor: 9,
    y: 33,
    x0: -66.0,
    x1: -61.8,
    z0: -59.8,
    z1: -57.8,
    height: 1.05,
    kind: 'leGarageTable',
  },
  {
    id: '9f-legarage-table-e',
    floor: 9,
    y: 33,
    x0: -58.4,
    x1: -54.2,
    z0: -59.8,
    z1: -57.8,
    height: 1.05,
    kind: 'leGarageTable',
  },

  // ---- 9F SHARE LOUNGE SE Reading Annex communal desks (SE: x ∈ [-47.5,-27.8], z ∈ [-63.2,-52.8]) ----
  {
    id: '9f-share-se-desk-w',
    floor: 9,
    y: 33,
    x0: -44.2,
    x1: -39.4,
    z0: -59.4,
    z1: -56.6,
    height: 0.96,
    kind: 'shareLoungeDesk',
  },
  {
    id: '9f-share-se-desk-e',
    floor: 9,
    y: 33,
    x0: -36.4,
    x1: -31.6,
    z0: -59.4,
    z1: -56.6,
    height: 0.96,
    kind: 'shareLoungeDesk',
  },
] as const

// Structural & feature architectural columns (single source of truth for collision & art!)
export const LUCUA1100_UPPER_COLUMNS = [
  // 7F 3D fluted ivory ceramic pillars along KEYUCA / corridor (7f_lucua1100_keyuca_corridor.jpg)
  { id: '7f-col-keyuca-n', floor: 7 as const, y: 26, x: -106.4, z: -83.5, size: 0.96, height: 3.16 },
  { id: '7f-col-keyuca-s', floor: 7 as const, y: 26, x: -106.4, z: -74.5, size: 0.96, height: 3.16 },
  { id: '7f-col-promenade-w', floor: 7 as const, y: 26, x: -84.2, z: -69.2, size: 0.92, height: 3.16 },
  { id: '7f-col-promenade-e', floor: 7 as const, y: 26, x: -57.0, z: -69.2, size: 0.92, height: 3.16 },
  // 8F dark bronze-veined marble columns flanking Men's Style
  { id: '8f-col-mens-nw', floor: 8 as const, y: 29.5, x: -105.6, z: -82.0, size: 0.92, height: 3.16 },
  { id: '8f-col-mens-sw', floor: 8 as const, y: 29.5, x: -105.6, z: -67.8, size: 0.92, height: 3.16 },
  { id: '8f-col-mens-e', floor: 8 as const, y: 29.5, x: -58.5, z: -69.0, size: 0.92, height: 3.16 },
  // 9F raw poured-concrete loft columns inside SHARE LOUNGE (9f_lucua1100_tsutaya_share_lounge.jpg)
  { id: '9f-col-share-w', floor: 9 as const, y: 33, x: -75.4, z: -85.8, size: 0.94, height: 5.56 },
  { id: '9f-col-share-e', floor: 9 as const, y: 33, x: -61.6, z: -85.8, size: 0.94, height: 5.56 },
  // 9F walnut loft piers framing the Garden Lounge & Outer Promenade
  { id: '9f-col-west-n', floor: 9 as const, y: 33, x: -102.5, z: -84.5, size: 0.96, height: 5.56 },
  { id: '9f-col-west-s', floor: 9 as const, y: 33, x: -102.5, z: -69.5, size: 0.96, height: 5.56 },
] as const

// ----------------------------------------------------------------------------
// 6. Bilingual Hanging Escalator & Wayfinding Blades (ZERO duplicated English on JP line!)
// ----------------------------------------------------------------------------

const pi = Math.PI
const halfPi = pi / 2

export const LUCUA1100_UPPER_BLADES: readonly Lucua1100UpperBladeSpec[] = [
  // 7F Escalator Core Blades (mountY = 28.56, bottom = 28.34 -> well above walking & escalator headrooms!)
  {
    id: '7f-blade-esc-e',
    floor: 7,
    y: 26,
    mountY: 28.56,
    x: -61.2,
    z: -74.2,
    w: 3.0,
    h: 0.44,
    rotY: halfPi,
    bg: '#f2ede4',
    fg: '#2e2722',
    accent: '#b97c5a',
    frontJp: 'アトリウム連絡通路 · ビルズ · 中庭側EV ↑',
    frontEn: '7F Atrium Bridge · bills · Atrium Lift',
    backJp: '8F メンズスタイル · 9F 梅田 蔦屋書店 ↑',
    backEn: "8F Men's Style · 9F Umeda Tsutaya Books",
  },
  {
    id: '7f-blade-esc-w',
    floor: 7,
    y: 26,
    mountY: 28.56,
    x: -78.6,
    z: -74.2,
    w: 3.0,
    h: 0.44,
    rotY: halfPi,
    bg: '#f2ede4',
    fg: '#2e2722',
    accent: '#b97c5a',
    frontJp: '中央エスカレーター (6F / 8F) · 家具・雑貨 ↑',
    frontEn: 'Central Escalators (6F / 8F) · Home & Living',
    backJp: 'ケユカ · モモナチュラル · 梅北側EV · お手洗い ↑',
    backEn: 'KEYUCA · MOMO NATURAL · Umekita Lift · WC',
  },
  // 8F Escalator Core Blades (mountY = 32.06, bottom = 31.84)
  {
    id: '8f-blade-esc-e',
    floor: 8,
    y: 29.5,
    mountY: 32.06,
    x: -61.2,
    z: -74.2,
    w: 3.0,
    h: 0.44,
    rotY: halfPi,
    bg: '#1e1d1b',
    fg: '#f6efe2',
    accent: '#c2a472',
    frontJp: 'サンワコーヒー · レッドウィング · 中庭側EV ↑',
    frontEn: 'SANWA COFFEE · RED WING · Atrium Lift',
    backJp: '9F 梅田 蔦屋書店 · 10F ルクアダイニング ↑',
    backEn: '9F Umeda Tsutaya Books · 10F LUCUA Dining',
  },
  {
    id: '8f-blade-esc-w',
    floor: 8,
    y: 29.5,
    mountY: 32.06,
    x: -78.6,
    z: -74.2,
    w: 3.0,
    h: 0.44,
    rotY: halfPi,
    bg: '#1e1d1b',
    fg: '#f6efe2',
    accent: '#c2a472',
    frontJp: '中央エスカレーター (7F / 9F) · 紳士雑貨 ↑',
    frontEn: "Central Escalators (7F / 9F) · Men's Goods",
    backJp: 'イセタン メンズスタイル · 梅北側EV · お手洗い ↑',
    backEn: "isetan Men's Style · Umekita Lift · WC",
  },
  // 9F Escalator Core Blades (mountY = 36.85, completely clear of esc9to10 [-76.0, -64.4]!)
  {
    id: '9f-blade-esc-e',
    floor: 9,
    y: 33,
    mountY: 36.85,
    x: -60.8,
    z: -74.2,
    w: 3.0,
    h: 0.46,
    rotY: halfPi,
    bg: '#2b2019',
    fg: '#faf4ea',
    accent: '#d6a468',
    frontJp: 'スターバックス · シェアラウンジ · 中庭側EV ↑',
    frontEn: 'Starbucks · SHARE LOUNGE · Atrium Lift',
    backJp: '10F ルクアダイニング · 8F メンズスタイル ↑',
    backEn: "10F LUCUA Dining · 8F Men's Style",
  },
  {
    id: '9f-blade-esc-w',
    floor: 9,
    y: 33,
    mountY: 36.85,
    x: -79.8,
    z: -74.2,
    w: 3.0,
    h: 0.46,
    rotY: halfPi,
    bg: '#2b2019',
    fg: '#faf4ea',
    accent: '#d6a468',
    frontJp: '中央エスカレーター (8F / 10F) · 梅田 蔦屋書店 ↑',
    frontEn: 'Central Escalators (8F / 10F) · Tsutaya Books',
    backJp: 'カメラのキタムラ · 梅北側EV · お手洗い ↑',
    backEn: 'Camera Kitamura · Umekita Lift · WC',
  },
] as const

// ----------------------------------------------------------------------------
// 7. Floorplan Assembly (Floors, Escalators, Collisions, Lanes & 4 Pins)
// ----------------------------------------------------------------------------

export const lucua1100UpperPlan = floorplan()
const g = lucua1100UpperPlan.at()

// 7a. Walkable 'gallery' floor slabs on 7F, 8F, 9F cut cleanly around arriving escalator wells
export const LUCUA1100_UPPER_FLOOR_SLABS: Readonly<Record<Lucua1100UpperFloorNum, readonly Box2D[]>> = {
  7: subtractBoxes(LUCUA1100_UPPER_ENVELOPE, upperFloorHolesFor(7)),
  8: subtractBoxes(LUCUA1100_UPPER_ENVELOPE, upperFloorHolesFor(8)),
  9: subtractBoxes(LUCUA1100_UPPER_ENVELOPE, upperFloorHolesFor(9)),
}

for (const floor of [7, 8, 9] as const) {
  const y = LUCUA1100_UPPER_Y[floor]
  for (const r of LUCUA1100_UPPER_FLOOR_SLABS[floor]) {
    g.floor(y, r.x0, r.z0, r.x1, r.z1, 'gallery')
  }
}

// Seamless 7F Atrium Bridge threshold connector slab (x ∈ [-27.3, -26.3], z ∈ [-76.0, -71.24])
g.floor(
  LUCUA1100_7F_BRIDGE_PORTAL.y,
  LUCUA1100_7F_BRIDGE_PORTAL.slab.x0,
  LUCUA1100_7F_BRIDGE_PORTAL.slab.z0,
  LUCUA1100_7F_BRIDGE_PORTAL.slab.x1,
  LUCUA1100_7F_BRIDGE_PORTAL.slab.z1,
  'gallery',
)

// 7b. Central Criss-Cross Paired Escalators (6F -> 7F -> 8F -> 9F -> 10F)
for (const esc of LUCUA1100_UPPER_ESCALATORS) {
  g.stairs(esc.fromY, esc.from[0], esc.from[1], esc.to[0], esc.to[1], esc.w, 'pair', esc.toY - esc.fromY)
}

// 7c. Central Escalator Divider Spines (closes the narrow gap between South & North banks)
for (const s of LUCUA1100_UPPER_ESC_SPINES) {
  g.block(s.y, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, s.height)
}

function addBlock(y: number, x0: number, x1: number, z0: number, z1: number, h: number) {
  g.block(y, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, h)
}

// 7d. Shop & Walk-In Flagship Perimeter Collision Blocks
for (const shop of LUCUA1100_UPPER_SHOPS) {
  if (!shop.walkIn) {
    addBlock(shop.y, shop.x0, shop.x1, shop.z0, shop.z1, shop.height)
    continue
  }
  if (shop.id === '7f-bills-osaka') {
    // Walk-in bills Osaka: West espresso bar/kitchen + South window banquette + East window sill
    addBlock(26, -54.8, -50.6, -63.8, -52.8, 3.18) // West kitchen & open coffee bar
    addBlock(26, -50.56, -27.8, -55.4, -52.8, 3.18) // South perimeter window banquette & blinds
    addBlock(26, -28.4, -27.8, -63.8, -55.44, 3.18) // East perimeter window wall & blinds
  } else if (shop.id === '7f-js-furniture') {
    // Walk-in journal standard Furniture: South walnut feature wall + W/E display flank walls
    addBlock(26, -80.2, -57.2, -55.0, -52.8, 3.18) // South walnut plank showroom backdrop
    addBlock(26, -80.2, -77.6, -63.8, -55.04, 3.18) // West shelf bay
    addBlock(26, -59.6, -57.2, -63.8, -55.04, 3.18) // East shelf bay
  } else if (shop.id === '8f-sanwa-coffee') {
    // Walk-in SANWA COFFEE WORKS: West reclaimed-wood espresso bar & white-brick sign wall + North flank
    addBlock(29.5, -55.5, -51.2, -89.5, -77.6, 3.18) // West roastery bar & white-brick back wall
    addBlock(29.5, -51.16, -37.5, -89.5, -87.4, 3.18) // North banquette backdrop wall
  } else if (shop.id === '9f-tsutaya-garden-lounge') {
    // Walk-in 6.0 m Loft Garden Lounge: South walnut checkerboard loft wall + W/E bookshelf bookends
    addBlock(33, -98.5, -72.0, -54.4, -52.8, 5.56) // South double-height walnut checkerboard wall
    addBlock(33, -98.5, -96.2, -60.5, -54.44, 5.42) // West tall bookshelf wing
    addBlock(33, -74.2, -72.0, -60.5, -54.44, 5.42) // East tall bookshelf wing
  } else if (shop.id === '9f-le-garage') {
    // Walk-in LE GARAGE Cafe & Bar: South subway-tile kitchen & vertical wood-slat bar counter + W/E flanks
    addBlock(33, -69.5, -50.5, -56.4, -52.8, 5.42) // South white-subway-tile & oak-slat bar counter
    addBlock(33, -69.5, -67.8, -60.5, -56.44, 4.2) // West café partition
    addBlock(33, -52.2, -50.5, -60.5, -56.44, 4.2) // East café partition
  } else if (shop.id === '9f-share-lounge-se') {
    // Walk-in SHARE LOUNGE SE Reading Annex: South wall + glazed north partition cheeks (6 m wide entry!)
    addBlock(33, -47.5, -27.8, -54.6, -52.8, 5.56) // South reading library wall
    addBlock(33, -47.5, -45.6, -63.2, -54.64, 5.42) // West book divider wall
    addBlock(33, -45.56, -40.8, -63.2, -62.5, 3.4) // North-west glass partition cheek
    addBlock(33, -34.6, -27.8, -63.2, -62.5, 3.4) // North-east glass partition cheek
  }
}

// 7e. 9F Oval Bookshelf Ring, Circular Starbucks Hub & Entrance Book Vitrine Cube
for (const seg of LUCUA1100_9F_OVAL_SHELVES) {
  g.block(33, seg.cx, seg.cz, seg.length, seg.depth, seg.rotY, seg.height)
}
addBlock(
  33,
  LUCUA1100_9F_STARBUCKS.collisionBox.x0,
  LUCUA1100_9F_STARBUCKS.collisionBox.x1,
  LUCUA1100_9F_STARBUCKS.collisionBox.z0,
  LUCUA1100_9F_STARBUCKS.collisionBox.z1,
  5.45,
)
addBlock(
  33,
  LUCUA1100_9F_BOOK_CUBE.x0,
  LUCUA1100_9F_BOOK_CUBE.x1,
  LUCUA1100_9F_BOOK_CUBE.z0,
  LUCUA1100_9F_BOOK_CUBE.z1,
  4.1,
)

// 7f. All Collided Furniture Clusters & Feature Columns (ZERO uncollided body-height props!)
for (const f of LUCUA1100_UPPER_FURNITURE) {
  addBlock(f.y, f.x0, f.x1, f.z0, f.z1, f.height)
}
for (const col of LUCUA1100_UPPER_COLUMNS) {
  g.block(col.y, col.x, col.z, col.size, col.size, 0, col.height)
}

// 7g. East Atrium-Facing Glazed Overlook Guard Walls (x ∈ [-27.32, -27.16])
//     - 7F opens z ∈ [-76.1, -71.15] onto 7F Atrium Bridge (rays at z=-73.65 & z=-71.9 100% open!)
//     - 8F & 9F have NO cross-wing bridge — continuous glazed overlook split ONLY around Atrium lift shaft!
for (const floor of [7, 8, 9] as const) {
  const y = LUCUA1100_UPPER_Y[floor]
  const h = LUCUA1100_UPPER_CEILINGS[floor].clear
  const eastGaps: readonly [number, number][] =
    floor === 7
      ? [
          [-81.0, -78.0], // lucua1100Atrium shaft
          [-76.1, -71.15], // 7F Atrium Bridge open entrance!
        ]
      : [[-81.0, -78.0]] // 8F & 9F: glazed Atrium overlook only (NO cross-wing bridge!)
  let cz = LUCUA1100_UPPER_ENVELOPE.z0
  for (const [g0, g1] of eastGaps) {
    if (g0 > cz + 0.1) addBlock(y, -27.32, -27.16, cz, g0, h)
    cz = Math.max(cz, g1)
  }
  if (LUCUA1100_UPPER_ENVELOPE.z1 > cz + 0.1) addBlock(y, -27.32, -27.16, cz, LUCUA1100_UPPER_ENVELOPE.z1, h)
}

// ----------------------------------------------------------------------------
// 8. Camera Ceilings (exported for cameraCeilings.ts with escalator & shaft holes)
// ----------------------------------------------------------------------------

export const lucua1100UpperCameraCeilings: readonly Lucua1100UpperCameraCeilingSpec[] = ([7, 8, 9] as const).flatMap(
  (floor) => {
    const y = LUCUA1100_UPPER_Y[floor]
    const spec = LUCUA1100_UPPER_CEILINGS[floor]
    const tiles = subtractBoxes(LUCUA1100_UPPER_ENVELOPE, upperCeilingHolesFor(floor))
    return tiles.map((tile, idx) => ({
      id: `lucua1100_${floor}f_ceil_${idx}`,
      y,
      clear: spec.clear,
      top: spec.nextFloorY,
      outline: boxToRing(tile),
      ramps: [],
    }))
  },
)

// ----------------------------------------------------------------------------
// 9. Four Concise Searchable Landmark Pins (Budget-Friendly, Zero CJK in `en`)
// ----------------------------------------------------------------------------

g.pin(
  26,
  -41.2,
  -66.2,
  'lucua1100Bills7f',
  'mall',
  'LUCUA 1100 7F · bills Osaka / 家具・杂货',
  'LUCUA 1100 7F · bills Osaka / Home & Living',
  'ルクア イーレ 7F ビルズ 大阪・家具・雑貨',
  'LUCUA 1100 七层衔接 7F 中庭连廊，汇聚悉尼全日早午餐餐厅 bills Osaka、journal standard Furniture、unico、KEYUCA、中川政七商店与 iittala。',
  'LUCUA 1100 7F home and living floor directly off the 7F Atrium Bridge, featuring bills Osaka all-day dining, journal standard Furniture, unico, KEYUCA, Nakagawa Masashichi Shoten and iittala.',
)

g.pin(
  29.5,
  -79.8,
  -74.2,
  'lucua1100IsetanMens8f',
  'mall',
  "LUCUA 1100 8F · isetan Men's Style",
  "LUCUA 1100 8F · isetan Men's Style",
  'ルクア イーレ 8F イセタン メンズスタイル',
  'LUCUA 1100 八层绅士质感卖场，以炭黑金属格栅门廊与黑纹大理石界定 isetan Men\'s Style，同层设 SANWA COFFEE WORKS、THE NORTH FACE MAN、RED WING 与 URBAN RESEARCH。',
  "Refined menswear floor on LUCUA 1100 8F defined by matte charcoal louver portals and black-veined marble for isetan Men's Style, alongside SANWA COFFEE WORKS, THE NORTH FACE MAN, RED WING and URBAN RESEARCH.",
)

g.pin(
  33,
  -61.6,
  -74.2,
  'lucua1100Tsutaya9f',
  'mall',
  'LUCUA 1100 9F · 梅田 茑屋书店 / 星巴克',
  'LUCUA 1100 9F · Umeda Tsutaya Books / Starbucks',
  'ルクア イーレ 9F 梅田 蔦屋書店・スターバックス',
  '占据 LUCUA 1100 九层 6 米挑高整层的梅田茑屋书店，以 155 米椭圆胡桃木书墙长廊、挑空棋盘格天花、中央圆环铜吧台星巴克及 LE GARAGE 咖啡馆闻名。',
  'Double-height 6 m loft flagship of Umeda Tsutaya Books spanning LUCUA 1100 9F, renowned for its 155 m oval walnut bookshelf promenade, checkerboard loft ceiling, circular copper Starbucks hub and LE GARAGE cafe.',
)

g.pin(
  33,
  -68.5,
  -93.6,
  'lucua1100ShareLounge9f',
  'mall',
  'LUCUA 1100 9F · SHARE LOUNGE / 相机北村',
  'LUCUA 1100 9F · SHARE LOUNGE / Camera Kitamura',
  'ルクア イーレ 9F シェアラウンジ・カメラのキタムラ',
  '位于梅田茑屋书店九层北侧椭圆回廊与共享阅读区，包含悬吊冰蓝霓虹标识的 SHARE LOUNGE 办公空间以及嵌入书墙的北村相机 Apple 授权服务商画廊。',
  'North gallery and coworking hub inside Umeda Tsutaya Books on LUCUA 1100 9F, pairing the neon-signed SHARE LOUNGE coworking deck with the Camera Kitamura Apple Authorized Service gallery.',
)

// ----------------------------------------------------------------------------
// 10. Pedestrian Circulation Lanes (strictly clear of shops, lifts & esc)
// ----------------------------------------------------------------------------

// 7F (y = 26)
g.lane(26, -104.2, -92.0, -104.2, -66.0, 8) // West boulevard past KEYUCA & MOMO NATURAL
g.lane(26, -104.2, -91.5, -40.0, -91.5, 10) // North boulevard past Umekita lift, Hacoa, UNITED TOKYO, Nakagawa
g.lane(26, -104.2, -66.0, -39.0, -66.0, 12) // Main South boulevard past unico, JSF, bills Osaka
g.lane(26, -60.5, -73.6, -26.8, -73.6, 10) // East Arrival axis directly through 7F Atrium Bridge portal!
g.lane(26, -84.2, -91.5, -84.2, -71.5, 6) // Mid-West spine west of escalators
g.lane(26, -55.8, -91.5, -55.8, -71.5, 6) // East-Center spine east of escalators
g.lane(26, -34.8, -82.6, -34.8, -72.0, 6) // Atrium lift lobby N-S spine (south of Re:CENO z1=-84.0)

// 8F (y = 29.5)
g.lane(29.5, -103.2, -91.8, -103.2, -69.5, 8) // West Men's Style marble boulevard
g.lane(29.5, -103.2, -91.8, -40.0, -91.8, 10) // North boulevard past Umekita lift, Nigel Cabourn, TNF Man
g.lane(29.5, -102.0, -66.4, -45.5, -66.4, 10) // South boulevard past Gregory, Kashiyama, Takeo Kikuchi
g.lane(29.5, -81.5, -73.6, -75.5, -73.6, 5) // West escalator throat
g.lane(29.5, -62.0, -79.2, -62.0, -67.0, 6) // East escalator plaza
g.lane(29.5, -34.8, -82.6, -34.8, -68.5, 7) // Atrium lift & SANWA COFFEE WORKS N-S avenue (south of Universal Language z1=-84.0)

// 9F (y = 33) — 155 m Oval Promenade + Inner Ring + North/South Outer Walkways
g.lane(33, -105.0, -93.6, -40.0, -93.6, 12) // North Outer Promenade past Umekita lift & Kitamura Apple ASP
g.lane(33, -105.0, -93.6, -105.0, -63.0, 8) // West Outer Promenade past Baan Hana & CIO Store
g.lane(33, -102.0, -62.0, -50.0, -62.0, 10) // South Outer Promenade past Tsutaya Garden Lounge & LE GARAGE
g.lane(33, -35.8, -92.5, -35.8, -66.0, 8) // East Atrium Entrance & Burnish corridor (between Book Cube x1=-37.2 & Burnish/Wedding x0=-33.5/-34.5)
g.lane(33, -62.5, -79.2, -45.5, -79.2, 6) // Inner Oval corridor north of Starbucks
g.lane(33, -62.5, -67.2, -51.5, -67.2, 6) // Inner Oval corridor south of Starbucks (clear of SE oval bookshelf arc)
g.lane(33, -81.5, -80.0, -81.5, -68.0, 6) // Inner Oval West concourse west of escalators

// ----------------------------------------------------------------------------
// 11. Store Staff (strictly inside shop/counter boxes!) & Walkable Meeting Points
// ----------------------------------------------------------------------------

export const lucua1100UpperStaff: readonly Lucua1100UpperStaffSpec[] = [
  // 7F (inside bills kitchen bar, KEYUCA, Nakagawa, iittala, JSF west flank)
  { x: -52.5, y: 26, z: -58.5, yaw: halfPi, role: 'food' },
  { x: -112.0, y: 26, z: -82.0, yaw: halfPi, role: 'retail' },
  { x: -46.0, y: 26, z: -96.5, yaw: 0, role: 'retail' },
  { x: -49.8, y: 26, z: -80.8, yaw: 0, role: 'retail' },
  { x: -78.8, y: 26, z: -59.0, yaw: halfPi, role: 'retail' },
  // 8F (inside SANWA COFFEE bar, isetan Men's West, TNF Man, Kashiyama, RED WING)
  { x: -53.2, y: 29.5, z: -83.5, yaw: halfPi, role: 'food' },
  { x: -112.0, y: 29.5, z: -80.5, yaw: halfPi, role: 'retail' },
  { x: -60.0, y: 29.5, z: -96.8, yaw: 0, role: 'retail' },
  { x: -72.0, y: 29.5, z: -58.5, yaw: pi, role: 'retail' },
  { x: -41.0, y: 29.5, z: -72.2, yaw: halfPi, role: 'retail' },
  // 9F (inside Starbucks circular bar, LE GARAGE bar, Kitamura, Burnish, SHARE LOUNGE counter)
  { x: -53.8, y: 33, z: -74.2, yaw: -halfPi, role: 'food' },
  { x: -60.0, y: 33, z: -54.8, yaw: pi, role: 'food' },
  { x: -70.0, y: 33, z: -99.2, yaw: 0, role: 'retail' },
  { x: -30.5, y: 33, z: -71.8, yaw: -halfPi, role: 'retail' },
] as const

export const lucua1100UpperMeetingPoints: readonly Spawn[] = [
  // 7F bills Osaka, JSF, KEYUCA, Atrium Bridge threshold
  { x: -41.2, y: 26, z: -66.2, yaw: 0 },
  { x: -39.0, y: 26, z: -61.8, yaw: 0 },
  { x: -68.5, y: 26, z: -66.2, yaw: 0 },
  { x: -103.8, y: 26, z: -80.0, yaw: -halfPi },
  { x: -34.0, y: 26, z: -73.6, yaw: -halfPi },
  // 8F isetan Men's Style, SANWA COFFEE WORKS, RED WING
  { x: -79.8, y: 29.5, z: -74.2, yaw: -halfPi },
  { x: -46.5, y: 29.5, z: -76.2, yaw: pi },
  { x: -35.2, y: 29.5, z: -83.5, yaw: -halfPi },
  { x: -72.0, y: 29.5, z: -66.8, yaw: 0 },
  // 9F Umeda Tsutaya Books, Starbucks Hub, SHARE LOUNGE, Garden Lounge, LE GARAGE, Kitamura
  { x: -61.6, y: 33, z: -74.2, yaw: halfPi },
  { x: -36.5, y: 33, z: -76.5, yaw: -halfPi },
  { x: -68.5, y: 33, z: -93.6, yaw: pi },
  { x: -85.5, y: 33, z: -62.0, yaw: 0 },
  { x: -60.0, y: 33, z: -62.0, yaw: 0 },
  { x: -68.5, y: 33, z: -79.2, yaw: pi },
] as const

// ----------------------------------------------------------------------------
// 12. Clean Convenience Aliases for Stage 2 Integrator (layout.ts / world.ts)
// ----------------------------------------------------------------------------

export const lucua1100UpperAreas: readonly Area[] = lucua1100UpperPlan.areas
export const lucua1100UpperObstacles: readonly Rect[] = lucua1100UpperPlan.fixtures
export const lucua1100UpperRamps: readonly Ramp[] = lucua1100UpperPlan.ramps
export const lucua1100UpperFlights: readonly Ramp[] = lucua1100UpperPlan.ramps
export const lucua1100UpperLanes: readonly Lane[] = lucua1100UpperPlan.lanes
export const lucua1100UpperPlaces: readonly Place[] = lucua1100UpperPlan.pins
export const lucua1100UpperPins: readonly Place[] = lucua1100UpperPlan.pins
