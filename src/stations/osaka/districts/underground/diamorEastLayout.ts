import { footprint, localPoint, type Point } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { fashionable, market, variety } from './shoppingLanes.ts'

// East perimeter corners of DIAMOR Circular Plaza (Nov 2026 floor map):
// NE corner: Made in PIERRE HERMÉ (between North Passage & Market Street)
// ESE corner: Venchi 1878 (between Market Street & Variety Street)
// SSE corner: KoKuMiN Drug (between Variety Street & Casual Street)
export const eastCornersPlan = floorplan()
const g = eastCornersPlan.at()

export const pierreHermeFootprint: Point[] = [
  [4.5, 237.15],
  [9.9, 237.15],
  [15.95, 239.05],
  [15.95, 244.45],
  [8.45, 244.45],
  [4.75, 241.15],
]

export const venchiFootprint: Point[] = [
  [14.6, 255.75],
  [23.85, 255.75],
  [23.85, 263.35],
  [16.35, 263.35],
  [12.95, 258.65],
]

export const kokuminFootprint: Point[] = [
  [-6.6, 268.2],
  [2.6, 268.2],
  [5.9, 278.4],
  [-7.6, 278.4],
]

for (const ring of [pierreHermeFootprint, venchiFootprint, kokuminFootprint]) {
  eastCornersPlan.fixtures.push({ ...footprint(-6, ring), height: 4.18 })
}

g.pin(
  -6,
  7.2,
  246.2,
  'pierreHerme',
  'mall',
  'Made in ピエール・エルメ',
  'Made in PIERRE HERMÉ',
  'Made in ピエール・エルメ ディアモール大阪',
  '圆形广场东北转角与市场街北侧入口的甜点店，陈列马卡龙与礼盒。',
  'Patisserie and macaron boutique on the northeast corner of Circular Plaza at the mouth of Market Street.',
)

g.pin(
  -6,
  11.8,
  255.4,
  'venchi',
  'mall',
  'Venchi 威奇巧克力',
  'Venchi Diamor Osaka',
  'ヴェンキ ディアモール大阪',
  '圆形广场东侧市场街与休闲百货街转角的意大利巧克力与意式冰淇淋店。',
  'Italian chocogelateria at the east corner of Circular Plaza between Market Street and Variety Street.',
)

g.pin(
  -6,
  -1.8,
  265.6,
  'kokuminDiamor',
  'mall',
  'コクミン 药妆 DIAMOR 店',
  'Kokumin Drug Diamor',
  'コクミン ディアモール店',
  '圆形广场南侧通往 Variety Street 入口处的药妆店。',
  'Pharmacy and cosmetics store on the south rim of Circular Plaza beside the mouth of Variety Street.',
)

// Central daylight skylight gallery well along Fashionable Street (Milan Galleria motif).
// Cut from the flat 4.3 m B1 soffit so the arched glass vault can rise to local y = 5.4 m.
export const fashionableStart = 14
export const fashionableEnd = 142
export const fashionableHalfWidth = 4.15
export const fashionableWell: Point[] = [
  localPoint(fashionable.x, fashionable.z, fashionable.yaw, fashionableStart, -fashionableHalfWidth),
  localPoint(fashionable.x, fashionable.z, fashionable.yaw, fashionableEnd, -fashionableHalfWidth),
  localPoint(fashionable.x, fashionable.z, fashionable.yaw, fashionableEnd, fashionableHalfWidth),
  localPoint(fashionable.x, fashionable.z, fashionable.yaw, fashionableStart, fashionableHalfWidth),
]
const aisleWell = (site: { x: number; z: number; yaw: number }, u0: number, u1: number, hw = 4.22): Point[] => [
  localPoint(site.x, site.z, site.yaw, u0, -hw),
  localPoint(site.x, site.z, site.yaw, u1, -hw),
  localPoint(site.x, site.z, site.yaw, u1, hw),
  localPoint(site.x, site.z, site.yaw, u0, hw),
]
export const diamorGalleryWells: Point[][] = [
  fashionableWell,
  aisleWell(market, 29.5, 144.7),
  aisleWell(variety, 14.0, 33.2),
  aisleWell(variety, 42.8, 78.0),
]

const [fx, fz] = localPoint(fashionable.x, fashionable.z, fashionable.yaw, 44, 0)
g.pin(
  -6,
  fx,
  fz,
  'diamorFashionable',
  'mall',
  'DIAMOR 时尚街',
  'Diamor Fashionable Street',
  'ディアモール大阪 ファッショナブルストリート',
  '以米兰拱廊为灵感的采光廊，头顶拱形玻璃天窗引入天光，通往大阪站前第 1–4 大楼与北新地。',
  'Milan-inspired daylight skylight gallery linking Casual Street and Variety Street toward the Ekimae buildings and Kitashinchi.',
)

// DIAMOR Snow Fantasy 2026 ("Wonder Christmas", 11.13–12.25) main tree dais
// centered on the u = 60 Galleria medallion under the 5.40 m skylight vault,
// leaving >3.5 m clear walkable promenade on both sides.
export const snowTreeU = 60
export const snowTreeRadius = 1.44
export const snowTreeFootprint: Point[] = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI * 2) / 12
  return localPoint(
    fashionable.x,
    fashionable.z,
    fashionable.yaw,
    snowTreeU + snowTreeRadius * Math.cos(a),
    snowTreeRadius * Math.sin(a),
  )
})
eastCornersPlan.fixtures.push({ ...footprint(-6, snowTreeFootprint), height: 5.1 })

const [sx, sz] = localPoint(fashionable.x, fashionable.z, fashionable.yaw, snowTreeU - 4.8, 0)
g.pin(
  -6,
  sx,
  sz,
  'diamorSnowFantasy',
  'view',
  'DIAMOR 圣诞树 · Snow Fantasy',
  'Diamor Snow Fantasy Tree',
  'ディアモール大阪 スノーファンタジー ツリー',
  '2026 年 11 月 13 日至 12 月 25 日冬季限定的采光廊主圣诞树与降雪光影装置。',
  'Seasonal Wonder Christmas tree and snowfall illumination under the Fashionable Street skylight (Nov 13 – Dec 25, 2026).',
)
