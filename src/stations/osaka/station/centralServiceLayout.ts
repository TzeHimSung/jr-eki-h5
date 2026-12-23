import { floorplan } from '../../../kit/floorplan.ts'

// Pure-Node spatial & collision layout for JR Osaka Station 1F:
// 1. Walk-in Central Service Core (stationService footprint x∈[10,46], z∈[-43,-13])
// 2. Walk-through Central Court / Entree Marche Osaka (entreMarche footprint x∈[10,46], z∈[9,34])
// 3. Activated East 7 m Passage (x∈[46,53], z∈[-60,46])
// 4. Central Gate Paid Hall amenities & overhead wayfinding (x∈[-48,-17], z∈[-60,46])
// ZERO three or core/art.ts imports so tools/bake.mjs and Node tests load this directly.

export type RectBounds = {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type SolidBox = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly h: number
  readonly kind:
    | 'pier'
    | 'glassWall'
    | 'solidWall'
    | 'counter'
    | 'ticketBank'
    | 'stanchion'
    | 'kiosk'
    | 'locker'
    | 'island'
    | 'chillerWall'
    | 'cashier'
    | 'tenantBox'
    | 'infoRail'
    | 'stampDesk'
    | 'aed'
    | 'vending'
    | 'bench'
    | 'brochureRack'
}

export const CENTRAL_Y = 0
export const INTERIOR_FLOOR_Y = 0.025
export const INTERIOR_CEILING_Y = 4.2

export const SERVICE_BOUNDS: RectBounds = { x0: 10, x1: 46, z0: -43, z1: -13 }
export const COURT_BOUNDS: RectBounds = { x0: 10, x1: 46, z0: 9, z1: 34 }
export const EAST_PASSAGE_BOUNDS: RectBounds = { x0: 46, x1: 53, z0: -60, z1: 46 }
export const PAID_HALL_BOUNDS: RectBounds = { x0: -48, x1: -17, z0: -60, z1: 46 }

// Camera ceiling rooms to register in cameraCeilings.ts (clear height below y=4.20 soffit)
export const centralCameraRooms = [
  { id: 'centralServiceHall', ...SERVICE_BOUNDS, y: 0, clear: 4.02, top: 4.35 },
  { id: 'centralCourtHall', ...COURT_BOUNDS, y: 0, clear: 4.02, top: 4.35 },
] as const

// ── 1. Central Service Core (x∈[10,46], z∈[-43,-13]) ──

export const servicePiers: readonly { id: string; x: number; z: number; sconce: ('N' | 'S' | 'E' | 'W')[] }[] = [
  // West facade (facing Central N-S concourse)
  { id: 'spNW', x: 10.52, z: -42.48, sconce: ['W', 'N'] },
  { id: 'spW1', x: 10.52, z: -33.5, sconce: ['W'] },
  { id: 'spW2', x: 10.52, z: -27.4, sconce: ['W'] },
  { id: 'spW3', x: 10.52, z: -21.5, sconce: ['W'] },
  { id: 'spSW', x: 10.52, z: -13.52, sconce: ['W', 'S'] },
  // South facade (facing 22 m Central E-W concourse)
  { id: 'spS1', x: 17.5, z: -13.52, sconce: ['S'] },
  { id: 'spS2', x: 25.5, z: -13.52, sconce: ['S'] },
  { id: 'spS3', x: 33.5, z: -13.52, sconce: ['S'] },
  { id: 'spS4', x: 40.5, z: -13.52, sconce: ['S'] },
  { id: 'spSE', x: 45.48, z: -13.52, sconce: ['S', 'E'] },
  // North facade (facing LUCUA 1F / North concourse)
  { id: 'spN1', x: 22.5, z: -42.48, sconce: ['N'] },
  { id: 'spN2', x: 30.5, z: -42.48, sconce: ['N'] },
  { id: 'spN3', x: 39.8, z: -42.48, sconce: ['N'] },
  { id: 'spNE', x: 45.48, z: -42.48, sconce: ['N', 'E'] },
  // East facade (facing East 7 m Passage)
  { id: 'spE1', x: 45.48, z: -34.2, sconce: ['E'] },
  { id: 'spE2', x: 45.48, z: -26.5, sconce: ['E'] },
  { id: 'spE3', x: 45.48, z: -21.0, sconce: ['E'] },
] as const

export const serviceSolids: readonly SolidBox[] = [
  // Perimeter travertine piers (1.04 x 1.04 m, flush within x∈[10,46], z∈[-43,-13])
  ...servicePiers.map((p) => ({
    id: p.id,
    x0: p.x - 0.52,
    x1: p.x + 0.52,
    z0: p.z - 0.52,
    z1: p.z + 0.52,
    h: 4.12,
    kind: 'pier' as const,
  })),

  // West facade glazed side-lights (leaving wide sliding portals at TiS [-40.4,-36.0],
  // Travel Service [-32.2,-28.6] & [-26.2,-22.7], and fully open Ticket Machines [-21.0,-14.0])
  { id: 'svGlassW_tisN', x0: 10.22, x1: 10.52, z0: -41.96, z1: -40.4, h: 3.1, kind: 'glassWall' },
  { id: 'svGlassW_tisS', x0: 10.22, x1: 10.52, z0: -36.0, z1: -34.02, h: 3.1, kind: 'glassWall' },
  { id: 'svGlassW_tsc1', x0: 10.22, x1: 10.52, z0: -32.98, z1: -32.2, h: 3.1, kind: 'glassWall' },
  { id: 'svGlassW_tsc2', x0: 10.22, x1: 10.52, z0: -28.6, z1: -27.92, h: 3.1, kind: 'glassWall' },
  { id: 'svGlassW_tsc3', x0: 10.22, x1: 10.52, z0: -26.88, z1: -26.2, h: 3.1, kind: 'glassWall' },
  { id: 'svGlassW_tsc4', x0: 10.22, x1: 10.52, z0: -22.7, z1: -22.02, h: 3.1, kind: 'glassWall' },

  // South facade glazed side-light at SE map corner (all 4 main portals stay 4.8..7.0 m wide open)
  { id: 'svWallS_seShowcase', x0: 41.02, x1: 44.96, z0: -13.78, z1: -13.28, h: 3.1, kind: 'glassWall' },

  // North facade: TiS glazed bays (open portal x∈[13.8,17.6]), JR DotHealth clinic enclosure,
  // Crosta Osaka side panels (open walk-in portal x∈[33.4,37.0])
  { id: 'svGlassN_tisW', x0: 11.04, x1: 13.8, z0: -42.58, z1: -42.26, h: 3.1, kind: 'glassWall' },
  { id: 'svGlassN_tisE', x0: 17.6, x1: 21.98, z0: -42.58, z1: -42.26, h: 3.1, kind: 'glassWall' },
  { id: 'svCore_dotHealthAndBack', x0: 23.02, x1: 29.98, z0: -42.58, z1: -26.0, h: 4.12, kind: 'solidWall' },
  { id: 'svWallN_crostaW', x0: 31.02, x1: 33.4, z0: -42.58, z1: -42.22, h: 3.1, kind: 'solidWall' },
  { id: 'svWallN_crostaE', x0: 37.0, x1: 39.28, z0: -42.58, z1: -42.22, h: 3.1, kind: 'solidWall' },

  // East facade: NE locker backing wall (z∈[-41.96,-34.72]) & east ticket machine backing (z∈[-25.98,-21.52])
  // Open portals at East WC/Lost&Found (z∈[-33.68,-27.02], 6.6 m) & East Midori (z∈[-20.48,-14.04], 6.4 m)
  { id: 'svWallE_locker', x0: 45.0, x1: 45.78, z0: -41.96, z1: -34.72, h: 3.1, kind: 'locker' },
  { id: 'svWallE_midoriBack', x0: 45.22, x1: 45.78, z0: -25.98, z1: -21.52, h: 3.1, kind: 'solidWall' },

  // Interior partition between TiS & Travel Service (leaving 6.6 m open pass-through x∈[11.2,17.8])
  { id: 'svPart_tisTsc', x0: 17.8, x1: 23.02, z0: -33.7, z1: -33.3, h: 3.1, kind: 'glassWall' },

  // TiS Osaka & Currency Exchange counters (facing West into 7.6 m open lobby)
  { id: 'svCounter_fx', x0: 19.2, x1: 23.02, z0: -41.8, z1: -38.6, h: 2.6, kind: 'counter' },
  { id: 'svCounter_tis', x0: 19.2, x1: 23.02, z0: -38.3, z1: -34.1, h: 2.4, kind: 'counter' },

  // Travel Service Center OSAKA: OSAKA CONVENTION & TOURISM BUREAU + JR Information counters
  { id: 'svCounter_tourism', x0: 20.4, x1: 23.02, z0: -32.4, z1: -27.5, h: 2.5, kind: 'counter' },
  { id: 'svCounter_jrInfo', x0: 20.4, x1: 23.02, z0: -27.3, z1: -23.0, h: 2.5, kind: 'counter' },
  // Sightseeing digital kiosk tucked flush inside center west pier (zero aisle obstruction)
  { id: 'svKiosk_tscDisplay', x0: 11.1, x1: 11.7, z0: -27.9, z1: -26.9, h: 1.78, kind: 'kiosk' },

  // West Automatic Ticket Machine back-to-back island (coordinated with jrTicketing.ts)
  // West face: x=12.4 facing Central Gate; East face: x=14.4 facing walk-in Midori hall
  { id: 'svTicket_westBank', x0: 12.2, x1: 14.6, z0: -21.3, z1: -16.1, h: 2.7, kind: 'ticketBank' },

  // Crosta Osaka baggage counter + backroom storage core (z∈[-37.6,-26.0], flush with Midori backwall)
  { id: 'svCore_crostaRoom', x0: 29.98, x1: 39.8, z0: -36.3, z1: -26.0, h: 4.12, kind: 'solidWall' },
  { id: 'svCounter_crosta', x0: 31.1, x1: 39.2, z0: -37.6, z1: -36.3, h: 1.35, kind: 'counter' },

  // Lost & Found counter + Public Restrooms slatted portico (NE corridor x∈[39.8,45.5])
  { id: 'svCounter_lostFound', x0: 39.8, x1: 41.0, z0: -39.6, z1: -35.4, h: 2.5, kind: 'counter' },
  { id: 'svWall_wcPortico', x0: 39.8, x1: 44.96, z0: -27.4, z1: -26.0, h: 3.1, kind: 'solidWall' },

  // Walk-in Midori-no-Madoguchi staffed counter booths (7 curved/divided stations facing South)
  { id: 'svCounter_midori', x0: 23.2, x1: 40.4, z0: -26.0, z1: -23.8, h: 2.4, kind: 'counter' },
  // East wall express ticket machine bank (3 machines facing West into Midori hall)
  { id: 'svTicket_eastBank', x0: 43.9, x1: 45.2, z0: -25.6, z1: -21.6, h: 2.5, kind: 'ticketBank' },
  // Queue belt stanchion lanes + blue/lime directional stands (4.0 m clearance to counters, 5.3 m to south portals, 4.4 m center aisle)
  { id: 'svQueue_west', x0: 24.2, x1: 28.6, z0: -19.9, z1: -18.7, h: 1.55, kind: 'stanchion' },
  { id: 'svQueue_east', x0: 33.0, x1: 37.4, z0: -19.9, z1: -18.7, h: 1.55, kind: 'stanchion' },
] as const

// ── 2. Central Court / Entree Marche Osaka (x∈[10,46], z∈[9,34]) ──
// Verified 2026-12-15 tenants ONLY: Entree Marche Osaka (7-ELEVEN Heart-in),
// 551 Horai Chilled Shop, DELI CAFE KITCHEN Osaka, OPAQUE.CLIP, La Palette.

export type CourtTenantSpec = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly jp: string
  readonly en: string
  readonly subJp: string
  readonly brandColor: string
  readonly accentColor: string
  readonly faces: readonly ('N' | 'S' | 'E' | 'W')[]
}

export const courtTenants: readonly CourtTenantSpec[] = [
  {
    id: 'horai551',
    x0: 35.6,
    x1: 40.4,
    z0: 9.2,
    z1: 15.6,
    jp: '551蓬莱',
    en: '551 HORAI Chilled Shop',
    subJp: 'JR大阪駅中央口店・チルド専門売店',
    brandColor: '#c81d25',
    accentColor: '#ffffff',
    faces: ['N', 'W', 'S'],
  },
  {
    id: 'opaqueClip',
    x0: 40.4,
    x1: 45.8,
    z0: 9.2,
    z1: 15.6,
    jp: 'OPAQUE.CLIP',
    en: 'Ladies Fashion & Accessories',
    subJp: 'オペーク ドット クリップ',
    brandColor: '#f3efe7',
    accentColor: '#b79b6b',
    faces: ['N', 'E', 'S'],
  },
  {
    id: 'laPalette',
    x0: 35.6,
    x1: 40.6,
    z0: 25.4,
    z1: 33.8,
    jp: 'ラ・パレット 大阪店',
    en: 'La Palette · Bags & Goods',
    subJp: 'バッグ・服飾雑貨',
    brandColor: '#ede4d8',
    accentColor: '#8a6b4c',
    faces: ['S', 'W', 'N'],
  },
  {
    id: 'deliCafeCentral',
    x0: 40.6,
    x1: 45.8,
    z0: 23.2,
    z1: 33.8,
    jp: 'デリカフェ・キッチン 大阪',
    en: 'DELI CAFE KITCHEN Osaka',
    subJp: 'ベーカリー・カフェ',
    brandColor: '#3a251c',
    accentColor: '#d9a45b',
    faces: ['N', 'E', 'S'],
  },
] as const

export type SouvenirIslandSpec = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly titleJp: string
  readonly titleEn: string
  readonly accent: string
}

export const souvenirIslands: readonly SouvenirIslandSpec[] = [
  {
    id: 'emIslandNW',
    x0: 14.4,
    x1: 18.0,
    z0: 13.4,
    z1: 15.4,
    titleJp: '伊勢名物 赤福・関西銘菓',
    titleEn: 'Akafuku & Kansai Sweets',
    accent: '#c43b31',
  },
  {
    id: 'emIslandNE',
    x0: 25.4,
    x1: 28.6,
    z0: 13.4,
    z1: 15.4,
    titleJp: '大阪みやげ・たこ焼き煎餅',
    titleEn: 'Osaka Specialty Gifts',
    accent: '#18754b',
  },
  {
    id: 'emIslandSW',
    x0: 14.4,
    x1: 18.0,
    z0: 25.8,
    z1: 27.8,
    titleJp: '関西限定スイーツ・焼菓子',
    titleEn: 'Limited Edition Confectionery',
    accent: '#c2832b',
  },
] as const

export const courtSolids: readonly SolidBox[] = [
  // West facade piers & showcase wall (leaving NW portal z∈[10.6,15.2] & Grand West portal z∈[16.8,22.8],
  // while cleanly backing existing layout.ts lockers at x∈[8.78,9.72], z∈[24.45,28.27])
  { id: 'ccPierNW', x0: 10.0, x1: 10.72, z0: 9.0, z1: 10.6, h: 4.12, kind: 'pier' },
  { id: 'ccPillarW1', x0: 10.0, x1: 10.72, z0: 15.2, z1: 16.8, h: 3.1, kind: 'solidWall' },
  { id: 'ccWallW_chiller', x0: 10.0, x1: 11.2, z0: 22.8, z1: 33.8, h: 3.1, kind: 'chillerWall' },

  // North facade Entree Marche glazing & refrigerated showcase wall (North portal x∈[19.2,24.8] open!)
  { id: 'ccWallN_emW', x0: 10.72, x1: 19.2, z0: 9.0, z1: 9.6, h: 3.1, kind: 'glassWall' },
  { id: 'ccWallN_emChiller', x0: 24.8, x1: 31.2, z0: 9.0, z1: 10.4, h: 3.1, kind: 'chillerWall' },

  // South facade Entree Marche glazing (South portal x∈[19.2,24.8] & Galleria portal x∈[31.2,35.6] open!)
  { id: 'ccWallS_emW', x0: 11.2, x1: 19.2, z0: 33.4, z1: 34.0, h: 3.1, kind: 'glassWall' },
  { id: 'ccWallS_emMid', x0: 24.8, x1: 31.2, z0: 33.4, z1: 34.0, h: 3.1, kind: 'glassWall' },

  // Souvenir display islands inside Entree Marche (all aisles >= 3.0 m wide!)
  ...souvenirIslands.map((s) => ({
    id: s.id,
    x0: s.x0,
    x1: s.x1,
    z0: s.z0,
    z1: s.z1,
    h: 1.68,
    kind: 'island' as const,
  })),

  // Multi-lane ¥ CASHIER checkout counter island (4 registers, >= 3.2 m clear on all 4 sides!)
  { id: 'emCashier', x0: 25.4, x1: 28.6, z0: 25.6, z1: 30.0, h: 1.28, kind: 'cashier' },

  // 4 verified 2026 East Wing arcade tenants (leaving 7.6 m E-W East Portal z∈[15.6,23.2] & 7.0 m N-S Galleria!)
  ...courtTenants.map((t) => ({
    id: `ccTenant_${t.id}`,
    x0: t.x0,
    x1: t.x1,
    z0: t.z0,
    z1: t.z1,
    h: 4.12,
    kind: 'tenantBox' as const,
  })),
] as const

// ── 3. East 7 m Passage (x∈[46,53], z∈[-60,46]) ──

export const eastPassagePanels: readonly { id: string; z: number; jp: string; en: string }[] = [
  { id: 'epMapN', z: -48.0, jp: '大阪駅 1F 構内案内図', en: 'Osaka Station 1F Directory Map' },
  { id: 'epMapSvc', z: -28.0, jp: '中央きっぷうりば・手荷物預り', en: 'Ticket Office & Baggage Storage' },
  { id: 'epMapMid', z: -2.0, jp: '御堂筋口・中央口 乗換案内', en: 'Midosuji & Central Gate Guide' },
  { id: 'epMapCourt', z: 20.0, jp: 'セントラルコート・アントレマルシェ', en: 'Central Court & Entree Marche' },
  { id: 'epMapS', z: 38.0, jp: '南口・大丸梅田店・地下街', en: 'South Gate · Daimaru · B1 Mall' },
] as const

export const eastPassageSolids: readonly SolidBox[] = eastPassagePanels.map((p) => ({
  id: p.id,
  x0: 52.52,
  x1: 52.84,
  z0: p.z - 1.3,
  z1: p.z + 1.3,
  h: 2.35,
  kind: 'infoRail',
}))

// ── 4. Central Gate Paid Hall (x∈[-48,-17], z∈[-60,46], y=0) ──
// Strictly clear of all 4 M2 stairs (x∈[-29,-23], z∈{-27,-7,11,30}),
// Central Gate (x=-17, z∈[-13.44,15.44]), Eki Marche Gate (x=-48, z∈[-10.44,18.44]),
// centralPaidNorth (z=-59.2), and centralPaidSouth (z=45.25).

export const paidHallStampDesk = {
  id: 'centralPaidStamp',
  x: -18.2,
  z: -18.8,
  w: 1.1,
  d: 1.6,
  h: 1.55,
  face: 'west' as const,
} as const

export const paidHallAeds = [
  { id: 'centralPaidAedEast', x: -17.65, z: 19.2, w: 0.56, d: 0.9, h: 1.85, face: 'west' as const },
  { id: 'centralPaidAedWest', x: -47.45, z: -14.2, w: 0.56, d: 0.9, h: 1.85, face: 'east' as const },
] as const

export const paidHallBrochureRack = {
  id: 'centralPaidBrochures',
  x: -47.35,
  z: -17.5,
  w: 0.72,
  d: 2.4,
  h: 1.48,
  face: 'east' as const,
} as const

export const paidHallVending = [
  { id: 'centralPaidCuricoNE', x: -17.95, z: -37.5, w: 1.1, d: 3.8, h: 2.02, face: 'west' as const, count: 3 },
  { id: 'centralPaidCuricoSW', x: -47.25, z: 25.8, w: 1.1, d: 3.2, h: 2.02, face: 'east' as const, count: 2 },
] as const

export const paidHallBenches = [
  { id: 'centralPaidBenchN', x: -36.0, z: -27.0, w: 1.5, d: 4.2, h: 0.88, style: 'island' as const },
  { id: 'centralPaidBenchMidN', x: -36.0, z: -12.0, w: 1.5, d: 3.6, h: 0.88, style: 'island' as const },
  { id: 'centralPaidBenchS', x: -36.0, z: 26.0, w: 1.5, d: 4.2, h: 0.88, style: 'island' as const },
  { id: 'centralPaidBenchE', x: -17.9, z: 36.5, w: 0.9, d: 3.8, h: 0.88, style: 'wallWest' as const },
] as const

export const paidHallSolids: readonly SolidBox[] = [
  {
    id: paidHallStampDesk.id,
    x0: paidHallStampDesk.x - paidHallStampDesk.w / 2,
    x1: paidHallStampDesk.x + paidHallStampDesk.w / 2,
    z0: paidHallStampDesk.z - paidHallStampDesk.d / 2,
    z1: paidHallStampDesk.z + paidHallStampDesk.d / 2,
    h: paidHallStampDesk.h,
    kind: 'stampDesk',
  },
  ...paidHallAeds.map((a) => ({
    id: a.id,
    x0: a.x - a.w / 2,
    x1: a.x + a.w / 2,
    z0: a.z - a.d / 2,
    z1: a.z + a.d / 2,
    h: a.h,
    kind: 'aed' as const,
  })),
  {
    id: paidHallBrochureRack.id,
    x0: paidHallBrochureRack.x - paidHallBrochureRack.w / 2,
    x1: paidHallBrochureRack.x + paidHallBrochureRack.w / 2,
    z0: paidHallBrochureRack.z - paidHallBrochureRack.d / 2,
    z1: paidHallBrochureRack.z + paidHallBrochureRack.d / 2,
    h: paidHallBrochureRack.h,
    kind: 'brochureRack',
  },
  ...paidHallVending.map((v) => ({
    id: v.id,
    x0: v.x - v.w / 2,
    x1: v.x + v.w / 2,
    z0: v.z - v.d / 2,
    z1: v.z + v.d / 2,
    h: v.h,
    kind: 'vending' as const,
  })),
  ...paidHallBenches.map((b) => ({
    id: b.id,
    x0: b.x - b.w / 2,
    x1: b.x + b.w / 2,
    z0: b.z - b.d / 2,
    z1: b.z + b.d / 2,
    h: b.h,
    kind: 'bench' as const,
  })),
] as const

// ── Staff positions behind service & retail counters (optional spread into world.ts staff) ──
export const centralServiceStaff = [
  // Travel Service Center OSAKA & JR Information
  { x: 21.8, y: 0, z: -30.5, yaw: -Math.PI / 2, role: 'retail' as const },
  { x: 21.8, y: 0, z: -25.1, yaw: -Math.PI / 2, role: 'retail' as const },
  // Midori-no-Madoguchi staffed booths
  { x: 26.2, y: 0, z: -25.1, yaw: 0, role: 'retail' as const },
  { x: 31.2, y: 0, z: -25.1, yaw: 0, role: 'retail' as const },
  { x: 36.2, y: 0, z: -25.1, yaw: 0, role: 'retail' as const },
  // Crosta Osaka Baggage Storage
  { x: 35.2, y: 0, z: -36.9, yaw: Math.PI, role: 'retail' as const },
  // Entree Marche Osaka checkout
  { x: 27.0, y: 0, z: 27.8, yaw: -Math.PI / 2, role: 'retail' as const },
] as const

// ── Floorplan assembly (areas stays empty because layout.ts already defines continuous
//    1F hall x∈[-17,53] and paid x∈[-48,-17] walkable surfaces without duplicate ceilings) ──
export const centralServicePlan = floorplan()
const g = centralServicePlan.at()

for (const box of [...serviceSolids, ...courtSolids, ...eastPassageSolids, ...paidHallSolids]) {
  g.block(CENTRAL_Y, (box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2, box.x1 - box.x0, box.z1 - box.z0, 0, box.h)
}

// Pedestrian crowd lanes through walk-in service hall, walk-through Central Court, East Passage & Paid Hall
g.lane(0, -8.0, -2.0, 49.5, -2.0, 12) // Central 22 m E-W concourse spine
g.lane(0, 49.5, -54.0, 49.5, 42.0, 10) // Activated East 7 m N-S passage
g.lane(0, 16.2, -38.5, 16.2, -15.5, 5) // TiS -> Travel Service Center -> Midori internal link
g.lane(0, 21.5, -15.8, 42.5, -15.8, 5) // Midori south walk-in apron
g.lane(0, 22.0, 6.0, 22.0, 36.5, 8) // Entree Marche primary N-S walk-through spine
g.lane(0, 33.4, 6.0, 33.4, 36.5, 6) // Central Court Galleria N-S walk-through spine
g.lane(0, 8.0, 19.6, 49.5, 19.6, 8) // Entree Marche / Central Court Grand E-W walk-through spine
g.lane(0, -32.0, -52.0, -32.0, 40.0, 8) // Central Gate Paid Hall N-S circulation (clear of benches at x=-36)
g.lane(0, -44.5, 2.5, -20.5, 2.5, 6) // Central Gate <-> Eki Marche Gate paid crossing

// Unique discoverable pins for new walk-in destinations (zero CJK in en strings)
g.pin(
  0,
  30.8,
  -16.2,
  'centralMidori',
  'rail',
  '中央绿色窗口 · 售票大厅',
  'Central JR Ticket Office (Midori-no-Madoguchi)',
  '中央きっぷうりば・みどりの窓口',
  '中央口东侧可步入式玻璃售票大厅，设有人工绿色窗口、排队叫号屏以及みどりの券売機プラス与 5489/EX 取票机。',
  'Walk-in glass ticket hall east of Central Gate with staffed Midori-no-Madoguchi counters, LCD queue screens, and Midori Ticket Machine Plus / 5489 / EX kiosks.',
)
g.pin(
  0,
  35.2,
  -40.2,
  'centralCrosta',
  'rail',
  'Crosta 大阪 · 行李寄存处',
  'Crosta Osaka Baggage Storage',
  'Crosta大阪 手荷物一時預り所',
  '中央服务区北侧面向 LUCUA 的手荷物一时寄放与酒店当日配送柜台，东侧紧邻失物招领处与公共卫生间。',
  'Walk-in luggage storage and hotel delivery counter on the north side of Central Service Core facing LUCUA, beside Lost & Found and public restrooms.',
)
g.pin(
  0,
  33.4,
  12.4,
  'centralCourtHorai',
  'mall',
  '551 蓬莱 · 中央口冷藏专卖店',
  '551 Horai · Central Court Chilled Shop',
  '551蓬莱 JR大阪駅中央口店',
  '位于 1F 中央商业厅东侧主廊道，专营适合外带与手信的 551 蓬莱冷藏猪肉包与烧卖。',
  'Chilled takeaway counter inside 1F Central Court Galleria specializing in take-home 551 Horai pork buns and shumai.',
)
g.pin(
  0,
  -20.0,
  -18.8,
  'centralStationStamp',
  'rail',
  'JR 大阪站纪念印章台',
  'JR Osaka Station Stamp Desk',
  'JR大阪駅 駅スタンプ',
  '位于 1F 中央口检票区内北侧的 JR 西日本车站纪念章台，旁边设有 CURICO 饮品售货机与候车区。',
  'Commemorative JR West station stamp desk inside the 1F Central Gate paid concourse north apron, beside CURICO vending machines and waiting benches.',
)
