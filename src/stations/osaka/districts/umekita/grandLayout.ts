import { footprint, type Point, type Seat } from '../../../../core/world.ts'
import { shops } from '../interiors/retailRows.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { chair } from '../../../../kit/seating.ts'

// Local -Z follows Sozo-no-michi. The two building frames meet the ends
// of OSM w220190709; the west arc follows PLATEAU 947f6fc4.
export const southWing = { x: 4.7, z: -162.3, yaw: -0.348 }
export const northWing = { x: 60.3, z: -309.6, yaw: -0.39 }
export const grand = floorplan()
const q = grand.at(),
  s = grand.at(southWing),
  n = grand.at(northWing)
export const southEdge: Point[] = [
  [-5.8, 10.5],
  [33.4, 10.5],
  [33.5, -28],
  [32, -52],
  [29, -54],
  [27, -104],
  [26, -108],
  [22, -111],
  [5.8, -111],
  [-5.8, -111],
  [-48, -113],
  [-52, -112],
  [-54, -108],
  [-56, -100],
  [-56, -88],
  [-54, -73],
  [-52, -63],
  [-49, -54],
  [-46.5, -47],
  [-43, -40],
  [-36, -32],
  [-30, -24],
  [-21, -15],
  [-11, -7],
  [-6, -3],
]
export const northEdge: Point[] = [
  [-49, 4],
  [-6, 4],
  [6, 4],
  [30, 4],
  [30, -111],
  [28, -113],
  [28, -182],
  [-32, -182],
  [-32, -188],
  [-49, -188],
  [-49, -112],
  [-49, -101],
  [-49, -97],
  [-49, -88],
  [-49, -42],
  [-49, -32],
]
export const perimeter: {
  site: Site
  y: number
  x: number
  z: number
  yaw: number
  length: number
  open: boolean
  jambs: number[]
  edge: number
}[] = []
for (const [site, ring] of [
  [southWing, southEdge],
  [northWing, northEdge],
] as const) {
  const at = grand.at(site)
  for (const y of [0, 6]) {
    at.polygon(y, ring, 'gallery')
    for (const [i, [x, z]] of ring.entries()) {
      const [X, Z] = ring[(i + 1) % ring.length],
        yaw = Math.atan2(z - Z, X - x)
      const length = Math.hypot(X - x, Z - z)
      const open =
        site === southWing
          ? (y === 6 ? [0, 8, 24] : [8, 17]).includes(i)
          : (y === 6 ? [1, 12] : [1, 10, 14]).includes(i)
      if (!open) at.block(y, (x + X) / 2, (z + Z) / 2, length, 0.21, yaw)
      const jambs = !open
        ? []
        : site === southWing && y === 6 && i === 0
          ? [1]
          : site === southWing && y === 6 && i === 24
            ? [-1]
            : [-1, 1]
      for (const side of jambs) {
        const t = side * (length / 2 - 0.11)
        at.block(y, (x + X) / 2 + t * Math.cos(yaw), (z + Z) / 2 - t * Math.sin(yaw), 0.21, 0.23, yaw)
      }
      perimeter.push({ site, y, x: (x + X) / 2, z: (z + Z) / 2, yaw, length, open, jambs, edge: i })
    }
  }
}

// Glaze the eastern stretch of Grand Front South 2F south facade (east of the
// trimmed straight connecting deck at x = 13.9, local u = 13.6) so Apple Umeda's
// 2.7 m south indoor gallery stays enclosed with zero 6 m open drop.
export const southEastGlaze = { u0: 13.6, u1: 33.4, v: 10.5 } as const
s.block(6, (southEastGlaze.u0 + southEastGlaze.u1) / 2, southEastGlaze.v, southEastGlaze.u1 - southEastGlaze.u0, 0.21, 0)
s.block(6, southEastGlaze.u0 + 0.11, southEastGlaze.v, 0.21, 0.23, 0)

// Straight ~18.4 m-wide 2F connecting deck meeting Grand Front South flush at
// southEdge[24] (s.point(-6, -3)) and joining the narrow Yodobashi branch (w850399264)
// on the east at x = 13.9, without projecting over the open-air 1F east forecourt.
q.polygon(
  6,
  [
    [-4.5, -104],
    [13.9, -104],
    [13.9, -149],
    [5, -161],
    s.point(-6, -3),
    [-5, -156],
    [-5, -144],
  ],
  'footbridge',
)
q.passage(
  6,
  [
    [4.7, -120],
    [4.7, -158],
  ],
  10.4,
  'footbridge',
)
q.passage(
  6,
  [
    [42.2, -265.7],
    [60.3, -309.6],
  ],
  9.6,
  'footbridge',
)
export const approachPosts: Point[] = []
for (const side of [-1, 1])
  for (let j = 0; j < 30.2; j += 6.3) {
    const x = 4.7 + side * 2.05,
      z = -129 + j + 0.72 - 15.1
    q.block(6, x, z, 0.13, 0.13)
    approachPosts.push([x, z])
  }
export const masts = [-7.7, 34.4]
for (const x of masts) for (const y of [0, 6]) q.block(y, x, -140.2, 1.42, 2.93)
q.passage(
  0,
  [
    [-37, -331],
    [-32, -338],
    [-27, -347],
  ],
  5.6,
)
for (const s of [-1, 1]) {
  const c = grand.at({ x: 51.25, z: -287.65, yaw: -0.391 })
  c.block(6, 4.78 * s, 0, 0.13, 46.91)
}
q.passage(
  6,
  [
    [-11.3, -115.2],
    [-19.7, -130.9],
  ],
  7.966,
  'footbridge',
)
q.passage(
  6,
  [
    [-11.3, -115.2],
    [-3.1, -110.2],
    [4.7, -115.3],
  ],
  7.2,
  'footbridge',
)
export type GrandDeckPlanterBench = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly length: number
  readonly depth: number
  readonly yaw: number
  readonly standX: number
}

export type GrandDeckTotem = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly yaw: number
}

// Architectural stone/timber planter benches & bilingual wayfinding totems
// flanking the west and east rims of the Grand Front 2F Connecting Deck,
// keeping >= 4.5 m clear of canopy posts and >= 1.0 m clear of parapets.
export const grandDeckPlanterBenches: readonly GrandDeckPlanterBench[] = [
  { id: 'west-1', x: -2.9, z: -124.0, length: 3.8, depth: 1.36, yaw: Math.PI / 2, standX: -1.65 },
  { id: 'west-2', x: -2.9, z: -134.5, length: 3.8, depth: 1.36, yaw: Math.PI / 2, standX: -1.65 },
  { id: 'west-3', x: -2.9, z: -145.0, length: 3.8, depth: 1.36, yaw: Math.PI / 2, standX: -1.65 },
  { id: 'east-1', x: 12.1, z: -114.5, length: 3.8, depth: 1.36, yaw: -Math.PI / 2, standX: 10.85 },
  { id: 'east-2', x: 12.1, z: -139.0, length: 3.8, depth: 1.36, yaw: -Math.PI / 2, standX: 10.85 },
] as const

export const grandDeckTotems: readonly GrandDeckTotem[] = [
  { id: 'yodobashi-junction', x: 11.8, z: -121.8, yaw: 0 },
  { id: 'west-approach-head', x: -3.2, z: -117.2, yaw: 0 },
] as const

for (const pb of grandDeckPlanterBenches) q.block(6, pb.x, pb.z, pb.depth, pb.length, 0, 0.92)
for (const tm of grandDeckTotems) q.block(6, tm.x, tm.z, 1.04, 0.34, tm.yaw, 2.38)

const worldOrigin = { x: 0, z: 0, yaw: 0 }
export const grandDeckSeats: Seat[] = grandDeckPlanterBenches.flatMap((pb) => {
  const faceSign = pb.yaw > 0 ? 1 : -1
  return [-1.15, 0, 1.15].map((dz, idx) =>
    chair(
      worldOrigin,
      `grandDeck:${pb.id}:${idx}`,
      6,
      pb.x + faceSign * 0.42,
      pb.z + dz,
      pb.yaw,
      0.48,
      pb.standX,
      pb.z + dz,
    ),
  )
})

q.stairs(0, -31.2, -150, -19.7, -130.9, 3.75, true)
q.lane(6, 43.9, -272, 58.8, -307, 10)
q.lane(6, 5.4, -158, 5.4, -111, 12)
// Bidirectional crowd lanes on Grand Front 2F West Approach Deck
q.lane(6, -18.5, -128.7, -11.9, -116.3, 6)
q.lane(6, -10.2, -114.5, -3.5, -110.5, 4)
q.lane(6, -2.5, -110.6, 4.1, -114.9, 4)
s.lane(6, 0.4, 1, 0.4, -108, 22)
s.lane(6, -3, -99, -3, -12, 14)
s.lane(6, -16, -51, -40, -57, 8)
s.lane(0, -8, -85, -8, -34, 10)
s.lane(0, -34, -51, 6, -51, 7)
s.stairs(0, -10.2, -34, -10.2, -22, 2.33, true)
s.stairs(0, -30, -96, -30, -84, 1.85)
n.stairs(0, 15.6, -109, 15.6, -97, 2.54, true)
n.stairs(0, -32, -82, -32, -94, 2.34, true)
n.lane(6, -0.43, -4, -0.43, -69, 15)
n.lane(6, -31, -117, 15, -117, 9)
n.lane(6, 18.1, -72, 18.1, -96, 7)
n.lane(0, 2, -2, 2, -132, 23)
n.lane(0, -44, -90, 16, -90, 15)
n.lane(0, -31, -108, 17, -108, 11)
n.lane(6, -14, -127, -14, -172, 10)
// GRAND WISH CHRISTMAS 2026 ("Evergreen Forest Tree", Nov 4 – Dec 25, 2026)
// soaring 12.8 m centerpiece in the center of the 7-story Knowledge Plaza atrium.
export const forestTreeCenter = { u: -8, v: -95, radius: 3.45 } as const
grand.fixtures.push({
  ...footprint(
    0,
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8
      return n.point(
        forestTreeCenter.u + forestTreeCenter.radius * Math.cos(a),
        forestTreeCenter.v + forestTreeCenter.radius * Math.sin(a),
      )
    }),
  ),
  height: 12.8,
})
n.pin(
  0,
  -8,
  -87.8,
  'knowledgePlaza',
  'view',
  '知识广场',
  'Knowledge Plaza',
  'ナレッジプラザ',
  'Grand Front 北馆的七层挑空中庭。12 月中庭中央矗立着 GRAND WISH CHRISTMAS 2026「Evergreen Forest Tree」光之森巨型圣诞树，楼上回廊通往无印良品和知识之都。',
  'The seven-level atrium in Grand Front North hosting the 12.8 m Evergreen Forest Tree for GRAND WISH CHRISTMAS 2026 (Nov 4 – Dec 25). Escalators link the 2F gallery and MUJI.',
)
q.passage(
  6,
  [
    [1.9, -434.7],
    [49.9, -414],
    [60, -410],
  ],
  7,
  'footbridge',
)
q.passage(0, [[-39, -220], s.point(-48, -50), s.point(-31, -50)], 8)
q.passage(0, [[-28, -349], n.point(-49, -37), n.point(-32, -37)], 8)
q.passage(0, [[12, -428], n.point(-49, -106), n.point(-27, -106)], 8)
q.passage(0, [s.point(0, -109), [40.4, -266], [44.2, -264.8]], 7)
q.passage(0, [n.point(0, 0), [55.7, -307.2], [50, -307]], 7)
export const atriumEdge: Point[] = [
  [-23, -112],
  [5, -112],
  [7, -110],
  [7, -80],
  [5, -78],
  [-17, -78],
  [-23, -84],
]
export const atriumVoid: Point[] = atriumEdge.map((p) => n.point(...p))

// Retail bays are part of the footprint: only the room entrances are
// walk-through glass. The rest combines cases, stock and a solid rear.
export const { rows: grandRows, row } = shops(grand)
const e = Math.PI / 2,
  w = -e
row(southWing, 6, 5.8, -47, 35, w, 21, [['COACH', 'bags']])
row(southWing, 6, 6.4, -91, 32, w, 16, [["Qu'il fait bon", 'patisserie']])
row(southWing, 6, -6.4, -75, 54, e, 17, [
  ['PAÑPURI', 'perfume'],
  ['NOSE SHOP', 'perfume'],
  ['MOLTON BROWN', 'perfume'],
  ['PLAIN PEOPLE', 'dress'],
])
row(southWing, 6, -23, -29.2, 18, e - 0.68, 5, [['BEAMS HOUSE', 'tailor']])
row(southWing, 6, -37, -44.6, 18.1, e - 0.56, 6, [
  ['GALERIE VIE', 'dress'],
  ['AP STUDIO', 'dress'],
])
row(southWing, 6, -45, -76, 26, e - 0.13, 4.67, [
  ['Plage', 'knit'],
  ['journal standard luxe', 'dress'],
])
row(southWing, 6, -33, -104, 32, 0, 7.6, [
  ['DESIGNWORKS', 'tailor'],
  ['THE STORE by C’', 'dress'],
])
row(southWing, 6, -11.9, -104.5, 10, 0, 6, [['TEA ROOM KIKI', 'coffee', '#553448']])
row(southWing, 6, -15.5, -37, 14, e, 8, [['Edition', 'dress']])
row(southWing, 0, 11, -49, 73, w, 13, [
  ['ESTNATION', 'dress'],
  ['DRAWER', 'dress'],
  ['Deuxième Classe', 'dress'],
  ['UNITED ARROWS', 'tailor'],
  ['PYRENEX', 'knit'],
  ['BEAMS GOLF', 'tailor'],
])
row(southWing, 0, -21, -31, 15, e, 6, [['ebure', 'dress']])
row(southWing, 0, -38, -81, 28, e, 11, [['AUX BACCHANALES', 'bakery']])
row(northWing, 6, 6, -23, 32, w, 16, [
  ['SENSE OF PLACE', 'dress'],
  ['Samsonite BLACK LABEL', 'bags'],
])
row(northWing, 6, -6.3, -56, 15.1, e, 23, [
  ['Zoff', 'glasses'],
  ['AVIREX', 'tailor'],
])
row(northWing, 6, 6.61, -54, 16.44, w, 12, [
  ['Ray-Ban', 'glasses'],
  ['Seiko Boutique', 'watches'],
])
row(northWing, 6, -39.4, -62, 21, e, 7, [['伊織', 'lifestyle']])
row(northWing, 6, -38, -133, 27, e, 7, [['The Lab.', 'exhibit']])
row(northWing, 6, 3.2, -149, 52, w, 22, [
  ['KNOWLEDGE CAPITAL', 'exhibit'],
  ['SUNTORY WHISKY HOUSE', 'spirits'],
])
row(northWing, 0, -21, -19, 19, e, 9, [
  ['GINZA Global Style', 'tailor'],
  ['PELLE MORBIDA', 'bags'],
])
row(northWing, 0, -21, -53, 18, e, 10, [
  ['TSUCHIYA KABAN', 'bags'],
  ['G-SHOCK STORE', 'watches'],
])
row(northWing, 0, 13, -45, 48, w, 14, [
  ['NOOM', 'coffee'],
  ['RING JACKET', 'tailor'],
  ['4℃ SHOWCASE', 'watches'],
  ['TULLY’S COFFEE', 'coffee'],
])
for (const [u, v] of [
  [-26, -108],
  [-23, -80],
  [8, -78],
  [8, -104],
]) {
  for (const y of [0, 6]) n.block(y, u, v, 1.6, 1.6)
}
