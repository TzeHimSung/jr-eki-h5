import { footprint, orientedRect, type Area, type Point, type Rect } from '../../../../core/world.ts'

// +Z points out of each entrance. These axes also place the Three.js groups.
export const five = { x: 378, z: 49, yaw: Math.atan2(-0.77, -0.638) }
export const navio = { x: 345.5, z: 97.2, yaw: Math.atan2(-0.783, -0.622) }
// Centre of the roof aperture, not the centroid of the PLATEAU building.
export const sky = { x: -283.62, z: -550.43, yaw: -Math.atan2(31.88, 45.3) }
export function sitePoint(origin: typeof sky, x: number, z: number): Point {
  const c = Math.cos(origin.yaw),
    s = Math.sin(origin.yaw)
  return [origin.x + c * x + s * z, origin.z - s * x + c * z]
}

export const skyTree = { x: 0, z: -11.5, r: 3.25 }
export const wonderStalls: readonly {
  x: number
  z: number
  yaw: number
  title: string
  sub: string
  banner: string
  accent: number
}[] = [
  {
    x: -8.2,
    z: 14.0,
    yaw: Math.PI / 2,
    title: 'GLÜHWEIN & HOT COCOA',
    sub: 'グリューワイン・ホットココア',
    banner: '#6b1d28',
    accent: 0xd9a84e,
  },
  {
    x: -8.2,
    z: 19.6,
    yaw: Math.PI / 2,
    title: 'GERMAN SAUSAGE',
    sub: '本場ソーセージ・プレッツェル',
    banner: '#1e4230',
    accent: 0xe3b85d,
  },
  {
    x: 8.2,
    z: 14.0,
    yaw: -Math.PI / 2,
    title: '2026 ORIGINAL MUG',
    sub: '2026限定マグカップ・雑貨',
    banner: '#1a2d4c',
    accent: 0xf0cc78,
  },
  {
    x: 8.2,
    z: 19.6,
    yaw: -Math.PI / 2,
    title: 'WINTER SWEETS',
    sub: 'チュロス・ホットスイーツ',
    banner: '#5e2c1f',
    accent: 0xe8bc6b,
  },
]
const [skyTreePinX, skyTreePinZ] = sitePoint(sky, 0, -5.2)
export const landmarkPins = [
  { id: 'hepFive', x: 389, z: 58, zh: 'HEP FIVE 摩天轮', en: 'HEP FIVE', jp: 'HEP FIVE' },
  { id: 'hepNavio', x: 356, z: 106, zh: 'HEP NAVIO', en: 'HEP NAVIO', jp: 'HEP NAVIO' },
  {
    id: 'skyBuilding',
    x: sky.x,
    z: sky.z,
    zh: '梅田蓝天大厦',
    en: 'Umeda Sky Building',
    jp: '梅田スカイビル',
  },
  {
    id: 'skyChristmas',
    x: skyTreePinX,
    z: skyTreePinZ,
    zh: '梅田蓝天大厦 25m 圣诞树',
    en: 'Umeda Sky 25m Christmas Tree',
    jp: 'ワンダースクエア 25mクリスマスツリー',
  },
  { id: 'skyGarden', x: -314.7, z: -506.27, zh: '中自然之森', en: 'Naka-Shizen no Mori', jp: '中自然の森' },
]
export const landmarkAreas: Area[] = []
export const landmarkFixtures: Rect[] = []

function plaza(ring: Point[]) {
  const xs = ring.map(([x]) => x),
    zs = ring.map(([, z]) => z)
  landmarkAreas.push({
    ring,
    y: 0,
    style: 'square',
    x0: Math.min(...xs),
    x1: Math.max(...xs),
    z0: Math.min(...zs),
    z1: Math.max(...zs),
  })
}
function walk(site: typeof sky, x0: number, z0: number, x1: number, z1: number) {
  plaza([sitePoint(site, x0, z0), sitePoint(site, x1, z0), sitePoint(site, x1, z1), sitePoint(site, x0, z1)])
}
function post([x, z]: Point, r: number) {
  landmarkFixtures.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y: 0 })
}

// The north-west faces of the two malls share a forecourt. The pointed
// south end of NAVIO turns east, clear of the tower opposite the crossing.
plaza([
  [296, 39],
  [354, 35],
  [383, 38],
  [368, 58],
  [369, 66],
  [305.5, 145],
  [303, 151],
  [307, 155],
  [325, 151],
  [328, 157],
  [306, 161],
  [297, 149],
  [321, 90],
  [321, 69],
  [296, 50],
])
for (const site of [five, navio]) {
  walk(site, -4.35, -5, 4.35, 12)
  walk(site, -6.1, -20.5, 6.1, -3)
}
export const streetLights: Point[] = [
  [321, 42],
  [345, 38],
  [364, 42],
  [329, 73],
  [322, 102],
  [308, 131],
]
for (const p of streetLights) post(p, 0.25)

// Approach along the gap between the east tower and Garden Five, then
// through the original 25 m opening between the two tower bases.
walk(sky, -19, 28.5, 98, 41.8)
walk(sky, -11.4, -21.5, 11.4, 35)
walk(sky, -18, -8, 18, 13.5)
walk(sky, -14, 40, -10.5, 70)
walk(sky, 13, 40, 21, 70)
walk(sky, -2.5, 40, 2.5, 70)
walk(sky, -14, 52, 21, 57)
walk(sky, -14, 68, 21, 73)
export const skyLights: Point[] = [
  [88, 40],
  [68, 40],
  [51, 40],
  [34, 40],
  [18, 40],
  [-7, 40],
  [-10, 23],
  [10, 23],
  [-10, -12],
  [10, -12],
  [-12.8, 48],
  [16, 48],
  [-12.8, 64],
  [16, 64],
]
for (const [x, z] of skyLights) post(sitePoint(sky, x, z), 0.28)

export const fiveGuide: Point = [7.6, 7]
export const hepTree = { u: 14, v: 12, r: 1.85 }
export const skyGuide: Point = [68, 31.2]
export const benches: Point[] = [
  [56, 40],
  [39, 40],
  [22, 40],
  [-15, 32],
  [17.2, 54.5],
]
post(sitePoint(five, ...fiveGuide), 0.88)
// HEP FIVE BEYOND KAWAII CHRISTMAS 2026 (live Hokkaido Tokachi fir tree on the 1F entrance forecourt)
landmarkFixtures.push({
  ...footprint(
    0,
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4 + Math.PI / 8
      return sitePoint(five, hepTree.u + Math.cos(a) * hepTree.r, hepTree.v + Math.sin(a) * hepTree.r)
    }),
  ),
  height: 7.0,
})
post(sitePoint(sky, ...skyGuide), 1.31)
for (const [x, z] of benches) post(sitePoint(sky, x, z), 1.18)
// UMEDA SKY BUILDING Christmas 2026 (25 m LED symbol tree dais + 4 Wonder Christmas Marche timber Hüttes)
landmarkFixtures.push({
  ...footprint(
    0,
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4 + Math.PI / 8
      return sitePoint(sky, skyTree.x + Math.cos(a) * skyTree.r, skyTree.z + Math.sin(a) * skyTree.r)
    }),
  ),
  height: 25.5,
})
for (const stall of wonderStalls) block(sky, stall.x, stall.z, 4.12, 2.52, 3.65, stall.yaw)

// The HEP entrances are double-height openings, not holes through the
// whole building. The measured bows are shared with the elevation mesh.
export const fivePlan: Point[] = [
  sitePoint(five, 13.6, 0),
  sitePoint(five, -21, 0),
  [409, 30.4],
  [443, 32.4],
  [489, 38.3],
  [507, 43.7],
  [483.7, 88.6],
  [428, 60.7],
  [416.9, 82.3],
]
export const navioPlan: Point[] = [
  sitePoint(navio, 61.8, 0),
  sitePoint(navio, -39.8, 0),
  [398.3, 79.8],
  [394.6, 86.9],
  [418.1, 99.5],
  [402.5, 133.3],
  [312.7, 152.3],
  [310.3, 152.7],
  [308.4, 152.7],
  [306.5, 151.4],
  [306, 149.1],
  [306.5, 147.2],
]
export function mallFacades(site: typeof five, plan: Point[]) {
  const segments: [Point, Point, boolean, number][] = [
    [plan[0], sitePoint(site, 8, 0), true, 0],
    [sitePoint(site, -8, 0), plan[1], true, 0],
  ]
  for (let i = 1; i < plan.length; i++) segments.push([plan[i], plan[(i + 1) % plan.length], false, i])
  return segments
}
function block(site: typeof sky, u: number, v: number, w: number, d: number, height: number, angle = 0) {
  const [x, z] = sitePoint(site, u, v)
  landmarkFixtures.push({ ...orientedRect(0, x, z, w, d, site.yaw + angle), height })
}
for (const [site, plan] of [
  [five, fivePlan],
  [navio, navioPlan],
] as const) {
  const inside: Point[] = [
    [4.71, 0],
    [4.71, -1.21],
    [6.79, -1.21],
    [6.79, -21.61],
    [-6.79, -21.61],
    [-6.79, -1.21],
    [-4.71, -1.21],
    [-4.71, 0],
  ]
  const cutout = [plan[0], ...inside.map(([x, z]) => sitePoint(site, x, z)), ...plan.slice(1)]
  landmarkFixtures.push({ ...footprint(0, cutout), height: 45 })
  for (const [[x, z], [X, Z]] of mallFacades(site, plan)) {
    const a = Math.atan2(Z - z, x - X),
      w = Math.hypot(X - x, Z - z)
    const u = (x + X) / 2 - 0.151 * Math.sin(a),
      v = (z + Z) / 2 - 0.151 * Math.cos(a)
    landmarkFixtures.push({ ...orientedRect(0, u, v, w + 0.25, 1.852, a), height: 4.79 })
  }
  for (const s of [-1, 1]) block(site, s * 6.39, 0.047, 3.301, 0.91, 4.68)
}

const pi = Math.PI
export const towerWindows: [number, number, number, number, number][] = [
  [19.65, 1.08, -pi / 2, 22.11, 0],
  [-19.78, 2.45, pi / 2, 22.11, 1],
  [0, -22.68, 0, 27.81, -1],
  [34.54, 27.77, 0, 39.88, 0],
  [54.94, 0, pi / 2, 55.24, -1],
  [53.18, 44.27, pi, 26.22, -1],
  [-21, 27.77, 0, 15.1, -1],
]
for (const [x, z, yaw, w] of towerWindows)
  block(sky, x + 0.322 * Math.sin(yaw), z + 0.322 * Math.cos(yaw), w + 0.2, 0.813, 12.93, yaw)
export const pools = [
    [-10.45, -3.06],
    [3.06, 12.94],
  ],
  banks = [
    [41.9, 51.94],
    [57.06, 67.95],
  ]
for (const [a, b] of pools)
  for (const [u, v] of banks) {
    block(sky, (a + b) / 2, (u + v) / 2, b - a + 0.248, v - u + 0.158, 2.48)
  }
for (const x of [-2.84, 2.84]) for (const z of [47, 62.5]) block(sky, x, z, 0.119, 9.23, 1.045)
export const forestTrees: Point[] = [
  [-17, 49],
  [-17, 57],
  [24, 46],
  [27, 50],
  [24, 56],
  [24, 63],
  [30, 64],
  [-12, 76],
  [-5, 77],
  [3, 77],
  [13, 79],
  [22, 76],
]
for (const [x, z] of forestTrees) block(sky, x, z, 0.433, 0.433, 5.19)
