import type { Place, Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { LUCUA_B2_FOODHALL_BOUNDS, LUCUA_B2_Y } from './lucuaUndergroundLinks.ts'

// ============================================================================
// LUCUA 1100 B2F West Wing — LUCUA FOOD HALL & KITCHEN & MARKET (2026-12-15)
// Floor envelope: LUCUA_B2_FOODHALL_BOUNDS (x ∈ [-112, -16], z ∈ [-104, -64])
// East edge (x = -16) stays 100% open to LUCUA Barchica (no wall or barrier).
// Escalators (farWest -96..-84.4, midWest -56..-44.4 at z=-84) are registered
// centrally by lucuaUndergroundLinksPlan; this module keeps >= 5.4 m clear
// end aprons and >= 4.7 m side aisles around both flights.
// ============================================================================

export type FoodHallBox = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly height: number
}

export type FoodHallTenant = {
  readonly id: string
  readonly jp: string
  readonly en: string
  readonly sub: string
  readonly bg: string
  readonly fg: string
  readonly accent: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly face: 'N' | 'S' | 'E' | 'W'
  readonly kind: 'seafood' | 'katsu' | 'omurice' | 'burger' | 'chazuke' | 'steak' | 'spice' | 'yakitori' | 'ice' | 'donut' | 'fruit' | 'tart' | 'tea'
}

export const LUCUA_KM_SPLIT_X = -73.8

// Kitchen & Market (HANKYU OASIS) west anchor architectural blocks (x <= -74)
export const kmBlocks: readonly FoodHallBox[] = [
  // NW うめきた側 restroom & lift-lobby alcove (access from south/east)
  { id: 'kmRestroom', x0: -112.0, x1: -104.6, z0: -104.0, z1: -98.4, height: 4.24 },
  // North kitchen row: Brick Meat Festa Stone-Oven Hearth (-101..-87) + Fresh Deli Kitchens (-87..-75)
  { id: 'kmNorthKitchens', x0: -101.0, x1: -75.0, z0: -104.0, z1: -99.4, height: 4.2 },
  // Refrigerated Meat & Charcuterie Chilled Island (facing north & south)
  { id: 'kmMeatCase', x0: -99.5, x1: -89.0, z0: -94.6, z1: -91.4, height: 1.45 },
  // Curved Produce Chiller + NUTREE Bulk Nut Tower + Concrete Wire-Mesh Column
  { id: 'kmProduceIsland', x0: -85.2, x1: -77.5, z0: -94.6, z1: -91.0, height: 3.1 },
  // West Grocery & Beverage Wall Shelving (meets south counter in clean L-corner)
  { id: 'kmWestWall', x0: -112.0, x1: -108.8, z0: -94.6, z1: -64.0, height: 3.2 },
  // South Self-Serve Microwave Counter (-108.8..-94) + Pantry/Bakery Shelves (-94..-74)
  { id: 'kmSouthPantry', x0: -108.8, x1: -74.0, z0: -67.8, z1: -64.0, height: 2.85 },
  // Market Central Wine & Draft Bar Counter with Overhead Bottle Rack
  { id: 'kmCentralBar', x0: -104.6, x1: -98.6, z0: -77.4, z1: -73.4, height: 3.15 },
  // Oak Wine-Barrel High Tables & Black-Iron Bar Stool Cluster
  { id: 'kmBarrelTables', x0: -94.8, x1: -88.2, z0: -77.4, z1: -73.4, height: 1.3 },
  // Circular 2-Tier Wood Snack Display ("おやつマーケット") w/ Galvanized Buckets + Concrete Mesh Column
  { id: 'kmSnackIsland', x0: -84.2, x1: -76.6, z0: -77.4, z1: -73.0, height: 4.15 },
] as const

// East Food Hall (x > -74) anchor & seating collision blocks
export const foodHallAnchors: readonly FoodHallBox[] = [
  // North-West concourse oak banquette & cafe tables tucked cleanly against north wall
  { id: 'northBanquette', x0: -71.2, x1: -56.2, z0: -104.0, z1: -100.8, height: 1.45 },
  // North-Mid Anchor: Starbucks Reserve Bar (dark timber & matte black steel bar + roastery lounge)
  { id: 'starbucksReserve', x0: -52.0, x1: -20.0, z0: -104.0, z1: -97.6, height: 4.15 },
  // Freestanding Starbucks Reserve Lounge dark-walnut communal table
  { id: 'reserveLoungeTable', x0: -50.5, x1: -43.0, z0: -93.6, z1: -91.0, height: 1.35 },
  // West-Mid Island: 北摂スパイス研究所 (north) + 串やき まんてん (south)
  { id: 'westMidIsland', x0: -70.2, x1: -62.2, z0: -89.6, z1: -78.4, height: 3.85 },
  // Central Dessert & Drink Island: 5 verified 2026 dessert/beverage shops
  { id: 'centralDessertIsland', x0: -39.0, x1: -20.0, z0: -89.4, z1: -78.2, height: 3.85 },
  // South-Central Food Hall shared oak dining seating bay
  { id: 'southSeatingBay', x0: -54.5, x1: -46.5, z0: -77.5, z1: -74.5, height: 1.35 },
  // Southwest Restaurant Row: 6 verified 2026 tenants west -> east
  { id: 'swRestaurantRow', x0: -74.0, x1: -18.8, z0: -69.4, z1: -64.0, height: 4.15 },
] as const

// 14 individual storefronts outside Kitchen & Market (plus Kitchen & Market = 15 verified 2026 tenants)
export const foodHallTenants: readonly FoodHallTenant[] = [
  // West-Mid Island (2 tenants)
  {
    id: 'hokusetsuSpice',
    jp: '北摂スパイス研究所',
    en: 'HOKUSETSU SPICE LAB',
    sub: 'SPICE CURRY & CRAFT BAR',
    bg: '#38271d',
    fg: '#fff3da',
    accent: '#d47c2a',
    x0: -70.2,
    x1: -62.2,
    z0: -89.6,
    z1: -84.0,
    face: 'N',
    kind: 'spice',
  },
  {
    id: 'mantenKushiyaki',
    jp: '串やき まんてん',
    en: 'KUSHIYAKI MANTEN',
    sub: 'CHARCOAL SKEWERS & IZAKAYA',
    bg: '#232a36',
    fg: '#fff7e5',
    accent: '#c9974c',
    x0: -70.2,
    x1: -62.2,
    z0: -84.0,
    z1: -78.4,
    face: 'S',
    kind: 'yakitori',
  },
  // Southwest Restaurant Row — west to east (6 tenants, 9.2 m pitch each)
  {
    id: 'genchan',
    jp: '築地食堂 源ちゃん',
    en: 'TSUKIJI SHOKUDO GEN-CHAN',
    sub: 'FRESH SEAFOOD & TEISHOKU',
    bg: '#1b3554',
    fg: '#fff9ed',
    accent: '#d9a44a',
    x0: -74.0,
    x1: -64.8,
    z0: -69.4,
    z1: -64.0,
    face: 'N',
    kind: 'seafood',
  },
  {
    id: 'saboten',
    jp: 'とんかつ 新宿さぼてん',
    en: 'SHINJUKU SABOTEN',
    sub: 'TONKATSU & CRISPY CUTLET',
    bg: '#8a2b22',
    fg: '#fff6e4',
    accent: '#e2b562',
    x0: -64.8,
    x1: -55.6,
    z0: -69.4,
    z1: -64.0,
    face: 'N',
    kind: 'katsu',
  },
  {
    id: 'hokkyokusei',
    jp: '北極星',
    en: 'HOKKYOKUSEI',
    sub: 'ORIGINAL OSAKA OMURICE',
    bg: '#682028',
    fg: '#fff5e0',
    accent: '#dfb36a',
    x0: -55.6,
    x1: -46.4,
    z0: -69.4,
    z1: -64.0,
    face: 'N',
    kind: 'omurice',
  },
  {
    id: 'kuaaina',
    jp: 'クア・アイナ',
    en: 'KUA`AINA',
    sub: 'HAWAIIAN BURGERS & SANDWICHES',
    bg: '#1e4a35',
    fg: '#fff8e2',
    accent: '#f0c43c',
    x0: -46.4,
    x1: -37.2,
    z0: -69.4,
    z1: -64.0,
    face: 'N',
    kind: 'burger',
  },
  {
    id: 'enChazuke',
    jp: 'だし茶漬け＋肉うどん えん',
    en: 'DASHI CHAZUKE & UDON EN',
    sub: 'DASHI CHAZUKE · NIKU UDON',
    bg: '#e6d8be',
    fg: '#2b241f',
    accent: '#8a6b48',
    x0: -37.2,
    x1: -28.0,
    z0: -69.4,
    z1: -64.0,
    face: 'N',
    kind: 'chazuke',
  },
  {
    id: 'romantei',
    jp: 'ビフテキ重・肉飯 ロマン亭',
    en: 'ROMANTEI',
    sub: 'BEEFSTEAK BOWL & GRILLED MEAT',
    bg: '#231f21',
    fg: '#fff5df',
    accent: '#d8a956',
    x0: -28.0,
    x1: -18.8,
    z0: -69.4,
    z1: -64.0,
    face: 'N',
    kind: 'steak',
  },
  // Central Dessert & Drink Island (5 tenants)
  {
    id: 'thirtyOne',
    jp: 'サーティワン アイスクリーム',
    en: 'BASKIN-ROBBINS ICE CREAM',
    sub: 'ICE CREAM & SUNDAE',
    bg: '#2866b0',
    fg: '#ffffff',
    accent: '#eb5e95',
    x0: -39.0,
    x1: -29.5,
    z0: -89.4,
    z1: -83.8,
    face: 'N',
    kind: 'ice',
  },
  {
    id: 'miamMiam',
    jp: 'ミャムミャム',
    en: 'MIAM MIAM',
    sub: 'FRESH FRUIT TARTS & PATISSERIE',
    bg: '#f4ebe0',
    fg: '#573328',
    accent: '#d67e8b',
    x0: -29.5,
    x1: -20.0,
    z0: -89.4,
    z1: -83.8,
    face: 'N',
    kind: 'tart',
  },
  {
    id: 'krispyKreme',
    jp: 'クリスピー・クリーム・ドーナツ',
    en: 'KRISPY KREME DOUGHNUTS',
    sub: 'ORIGINAL GLAZED & COFFEE',
    bg: '#006d44',
    fg: '#ffffff',
    accent: '#c8232c',
    x0: -39.0,
    x1: -32.6,
    z0: -83.8,
    z1: -78.2,
    face: 'S',
    kind: 'donut',
  },
  {
    id: 'fruitsBell',
    jp: 'フルーツベル',
    en: 'FRUITS BELL',
    sub: 'FRESH FRUIT SWEETS & JUICE',
    bg: '#f5e7cb',
    fg: '#5e3218',
    accent: '#e07b28',
    x0: -32.6,
    x1: -26.4,
    z0: -83.8,
    z1: -78.2,
    face: 'S',
    kind: 'fruit',
  },
  {
    id: 'gongCha',
    jp: 'ゴンチャ',
    en: 'GONG CHA',
    sub: 'BREW TEA & MILK TEA',
    bg: '#b51d29',
    fg: '#fff8ef',
    accent: '#232022',
    x0: -26.4,
    x1: -20.0,
    z0: -83.8,
    z1: -78.2,
    face: 'S',
    kind: 'tea',
  },
] as const

export const lucuaFoodHallPlan = floorplan()
const g = lucuaFoodHallPlan.at()

// Continuous B2F West Wing floor slab (style: 'gallery', east seam x = -16 open to Barchica)
g.floor(
  LUCUA_B2_Y,
  LUCUA_B2_FOODHALL_BOUNDS.x0,
  LUCUA_B2_FOODHALL_BOUNDS.z0,
  LUCUA_B2_FOODHALL_BOUNDS.x1,
  LUCUA_B2_FOODHALL_BOUNDS.z1,
  'gallery',
)

// Register crisp collision blocks for all Kitchen & Market + East Food Hall shops & seating
for (const box of [...kmBlocks, ...foodHallAnchors]) {
  g.block(
    LUCUA_B2_Y,
    (box.x0 + box.x1) / 2,
    (box.z0 + box.z1) / 2,
    box.x1 - box.x0,
    box.z1 - box.z0,
    0,
    box.height,
  )
}

// Searchable B2F West Wing destination pins (both positioned in wide open intersections)
g.pin(
  LUCUA_B2_Y,
  -41.5,
  -73.8,
  'lucuaFoodHall',
  'mall',
  'LUCUA 美食大厅',
  'LUCUA Food Hall',
  'ルクア イーレ B2F ルクア フードホール',
  '位于 LUCUA 1100 地下二层的开放式美食大厅，汇集星巴克臻选吧、北极星蛋包饭、KUA`AINA、新宿胜博殿、ロマン亭及中央甜品饮品岛，东接バルチカ、西连 Kitchen & Market。',
  'Open-plan B2F dining hall beneath LUCUA 1100 featuring Starbucks Reserve Bar, Hokkyokusei omurice, KUA`AINA, Shinjuku Saboten, Romantei, and the central dessert and tea island, linking directly to Kitchen & Market west and Barchica east.',
)

g.pin(
  LUCUA_B2_Y,
  -79.5,
  -84.0,
  'lucuaKitchenMarket',
  'mall',
  'Kitchen & Market 食集',
  'Kitchen & Market (LUCUA B2)',
  'ルクア イーレ B2F キッチン＆マーケット',
  '阪急绿洲打造的体验式生鲜餐饮市集，拥有红砖 Meat Festa 肉类石窑灶、弧形蔬果与 NUTREE 坚果岛、橡木酒桶高脚吧席与双层木制零食圆台。',
  'Experiential gourmet food hall and market by Hankyu Oasis with a brick Meat Festa hearth kitchen, curved produce and NUTREE nut islands, oak wine-barrel bar tables, and circular snack displays.',
)

export const lucuaFoodHallPlaces: readonly Place[] = lucuaFoodHallPlan.pins

// Walkable B2F pedestrian flow lanes (strictly clear of all blocks & escalator wells)
g.lane(LUCUA_B2_Y, -102.0, -96.8, -74.0, -96.8, 10)
g.lane(LUCUA_B2_Y, -74.0, -95.8, -53.5, -95.8, 8)
g.lane(LUCUA_B2_Y, -41.0, -93.5, -17.5, -93.5, 10)
g.lane(LUCUA_B2_Y, -106.0, -70.6, -74.0, -70.6, 10)
g.lane(LUCUA_B2_Y, -74.0, -71.8, -17.5, -71.8, 16)
g.lane(LUCUA_B2_Y, -106.0, -79.8, -74.0, -79.8, 8)
g.lane(LUCUA_B2_Y, -106.0, -88.4, -74.0, -88.4, 8)
g.lane(LUCUA_B2_Y, -73.8, -96.8, -73.8, -71.6, 10)
g.lane(LUCUA_B2_Y, -59.2, -96.5, -59.2, -71.8, 8)
g.lane(LUCUA_B2_Y, -41.2, -95.5, -41.2, -71.8, 8)
g.lane(LUCUA_B2_Y, -17.8, -94.5, -17.8, -71.8, 10)

// Counter staff standing cleanly behind each service counter inside shop footprints
const pi = Math.PI
export const lucuaFoodHallStaff: readonly (Spawn & { role: 'food' })[] = [
  // Kitchen & Market hearth, deli & central bar staff
  { x: -94.0, y: LUCUA_B2_Y, z: -100.8, yaw: 0, role: 'food' },
  { x: -81.0, y: LUCUA_B2_Y, z: -100.8, yaw: 0, role: 'food' },
  { x: -101.6, y: LUCUA_B2_Y, z: -75.4, yaw: pi / 2, role: 'food' },
  // Starbucks Reserve Bar baristas (3 stations along the 32 m tasting bar)
  { x: -45.5, y: LUCUA_B2_Y, z: -99.1, yaw: 0, role: 'food' },
  { x: -36.0, y: LUCUA_B2_Y, z: -99.1, yaw: 0, role: 'food' },
  { x: -26.5, y: LUCUA_B2_Y, z: -99.1, yaw: 0, role: 'food' },
  // West-Mid Island & Southwest Row & Central Dessert Island counter staff
  ...foodHallTenants.map((t) => {
    const cx = (t.x0 + t.x1) / 2
    const cz = t.face === 'N' ? t.z0 + 1.45 : t.z1 - 1.45
    return {
      x: cx,
      y: LUCUA_B2_Y,
      z: cz,
      yaw: t.face === 'N' ? pi : 0,
      role: 'food' as const,
    }
  }),
]

// Evening shoppers & diners standing at open walkable counters, barrels & pastry cases
// (every spot verified >= 1.1 m clear of all collision blocks & escalator wells)
export const lucuaFoodHallMeetingPoints: readonly Spawn[] = [
  // Ordering at Kitchen & Market Brick Meat Festa Hearth & Deli Kitchens
  { x: -95.4, y: LUCUA_B2_Y, z: -98.0, yaw: pi },
  { x: -92.6, y: LUCUA_B2_Y, z: -98.0, yaw: pi },
  { x: -81.8, y: LUCUA_B2_Y, z: -98.0, yaw: pi },
  // Browsing Produce & NUTREE Island and Snack Display
  { x: -81.5, y: LUCUA_B2_Y, z: -89.6, yaw: pi },
  { x: -93.8, y: LUCUA_B2_Y, z: -90.0, yaw: pi },
  { x: -81.6, y: LUCUA_B2_Y, z: -78.8, yaw: 0 },
  // Chatting by Kitchen & Market Central Bar & Wine Barrels
  { x: -101.6, y: LUCUA_B2_Y, z: -78.8, yaw: 0 },
  { x: -91.5, y: LUCUA_B2_Y, z: -72.0, yaw: pi },
  // Ordering at Starbucks Reserve Bar
  { x: -45.5, y: LUCUA_B2_Y, z: -96.2, yaw: pi },
  { x: -35.8, y: LUCUA_B2_Y, z: -96.2, yaw: pi },
  { x: -26.8, y: LUCUA_B2_Y, z: -96.2, yaw: pi },
  // Browsing West-Mid Island (Spice Lab & Manten)
  { x: -66.2, y: LUCUA_B2_Y, z: -91.0, yaw: 0 },
  { x: -66.2, y: LUCUA_B2_Y, z: -77.0, yaw: pi },
  // Ordering along Southwest Restaurant Row
  { x: -69.4, y: LUCUA_B2_Y, z: -70.8, yaw: 0 },
  { x: -60.2, y: LUCUA_B2_Y, z: -70.8, yaw: 0 },
  { x: -51.0, y: LUCUA_B2_Y, z: -70.8, yaw: 0 },
  { x: -41.8, y: LUCUA_B2_Y, z: -70.8, yaw: 0 },
  { x: -32.6, y: LUCUA_B2_Y, z: -70.8, yaw: 0 },
  { x: -23.4, y: LUCUA_B2_Y, z: -70.8, yaw: 0 },
  // Ordering at Central Dessert & Drink Island
  { x: -34.2, y: LUCUA_B2_Y, z: -90.8, yaw: 0 },
  { x: -24.8, y: LUCUA_B2_Y, z: -90.8, yaw: 0 },
  { x: -35.8, y: LUCUA_B2_Y, z: -76.8, yaw: pi },
  { x: -29.5, y: LUCUA_B2_Y, z: -76.8, yaw: pi },
  { x: -23.2, y: LUCUA_B2_Y, z: -76.8, yaw: pi },
]
