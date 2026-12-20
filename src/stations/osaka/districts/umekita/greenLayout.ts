import { footprint, type Point } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { hirameki, parkLamps, parkTrees, terraces } from './parkSurvey.ts'
import { project } from '../../city/traffic.ts'

export { hirameki, parkTrees, parkWays } from './parkSurvey.ts'
export const green = floorplan()
const g = green.at()

// Also include the two intermediate landings. The parapet builder calls
// this *after* resolving the exposed edges of the combined 2F surface.
export function onHirameki(x: number, z: number) {
  if (x < -236 || x > -75 || z < -497 || z > -181) return false
  if (x > -159 && x < -143 && z > -344 && z < -316) return true
  if (x > -166 && x < -149 && z > -407 && z < -386) return true
  return project(hirameki, x, z).distance < 3.25
}

// Keep the carriageways under the long central span free of supports.
export const piers: Point[] = [
  [-231.9, -187.3],
  [-213.5, -185.9],
  [-196.7, -192],
  [-181.5, -201.3],
  [-165.6, -214.3],
  [-153.4, -228.4],
  [-144.4, -245.6],
  [-140.7, -265],
  [-141.4, -283.5],
  [-144.6, -302.9],
  [-147.8, -322.2],
  [-149.2, -331.9],
  [-156.2, -380.4],
  [-159.9, -409.2],
  [-153.2, -427.4],
  [-140.6, -448.7],
  [-124.8, -462.9],
  [-108.5, -475.1],
  [-90.9, -485.5],
]
for (const [x, z] of piers) g.block(0, x, z, 0.72, 0.72)
for (const [x, z] of parkTrees) g.block(0, x, z, 0.31, 0.31)
for (const [x, z] of parkLamps) g.block(0, x, z, 0.21, 0.21)

export const guides = [
  [-175.4, -245.2, 0.41],
  [-221, -217, -1.85],
  [-160, -285, 0.15],
  [-144, -381, 1.28],
  [-155, -411, 2.42],
  [-94, -472, 2.66],
  [-64, -378, -1.21],
]
for (const [x, z, yaw] of guides) g.block(0, x, z, 1.04, 0.19, yaw)

// OSM w1347576796. The middle is a lintel, not a ground-level wall:
// w1582608170 passes behind the falling water at the east end of the pond.
export const basaltArc: Point[] = [
  [-61.8, -438.6],
  [-60.8, -434.1],
  [-60.1, -429.1],
  [-60, -423.7],
  [-60.7, -418.1],
  [-62.2, -412.5],
  [-63.8, -408.1],
  [-64.9, -406.2],
  [-66.8, -403.6],
  [-69.3, -400.8],
  [-72.3, -398.1],
  [-74.6, -396.7],
  [-80.7, -394.7],
  [-88.9, -393.8],
  [-94.8, -394.1],
  [-107.3, -397.1],
  [-117.8, -400.4],
]
export const lintel = (i: number) => i >= 4 && i < 12
for (let i = 0; i < basaltArc.length - 1; i++) {
  if (lintel(i)) continue
  const [x, z] = basaltArc[i],
    [X, Z] = basaltArc[i + 1]
  g.block(0, (x + X) / 2, (z + Z) / 2, 1.12, Math.hypot(X - x, Z - z), Math.atan2(X - x, Z - z))
}

// Timber seat runs on the outer terrace and the north bank.
export const seats = [
  [-104.4, -460.3, 2.3, -0.104],
  [-89.9, -455.1, 2.1, -0.54],
  [-82.4, -449.2, 1.86, -0.69],
  [-72, -441.8, 2.2, -0.92],
  [-79.35, -390, 4.4, 0.22],
  [-73.2, -391.6, 3.05, 0.36],
  [-69.7, -393.3, 2.86, 0.46],
]
for (const [x, z, w, yaw] of seats) g.block(0, x, z, w, 0.58, yaw)

// Glazing lines (OSM building:part w1347368431, w1347368430,
// w1519661005), not the much larger roof footprints.
export const plat: Point[] = [
  [-171, -232.6],
  [-171.5, -243.3],
  [-158.7, -253.2],
  [-151.3, -250],
  [-149.7, -235.5],
  [-160.6, -227.2],
]
export const kitchen: Point[] = [
  [-126.7, -253.1],
  [-110.3, -265.4],
  [-112.1, -275.5],
  [-122.9, -280.1],
  [-136.2, -270.7],
  [-135.1, -256.8],
]
export const ombra: Point[] = [
  [-153.1, -397.4],
  [-151.1, -409.2],
  [-139.4, -407.2],
  [-141.4, -395.4],
]
for (const ring of [plat, kitchen, ombra]) green.fixtures.push(footprint(0, ring))
export const squareFeet: Point[] = [
  [-220.6, -220.1],
  [-177.7, -240.6],
  [-164.6, -221.4],
  [-203.1, -197.7],
]
// The canopy runs all the way into the paving. Reserve its actual low
// headroom areas (the 2.33 m section of the arches), not four post bases.
const lowEdges: Point[][] = [
  [squareFeet[0], [-218.6, -222.4], [-218.5, -221.3], [-218.4, -217.3], [-219.4, -218.5]],
  [
    [-180.8, -240.4],
    [-175.9, -244],
    [-175.4, -242.2],
    [-176.1, -238.2],
    [-179.8, -239.9],
  ],
  [
    [-166.5, -220.2],
    [-166.2, -223.8],
    [-162.7, -223.8],
    [-161.2, -223],
    [-166.5, -219.2],
  ],
  [[-205.3, -200.5], [-204.2, -200.1], [-200.3, -198.4], squareFeet[3], [-204.4, -199.3]],
]
for (const ring of lowEdges) green.fixtures.push(footprint(0, ring))
export const gateLantern: Point = [-224.6, -192.7]
g.block(0, ...gateLantern, 1.31, 1.31)
for (const row of terraces) {
  for (let i = 1; i < row.length; i++) {
    const [x, z] = row[i - 1],
      [X, Z] = row[i]
    g.block(0, (x + X) / 2, (z + Z) / 2, 0.54, Math.hypot(X - x, Z - z), Math.atan2(X - x, Z - z))
  }
}

g.pin(
  0,
  -192,
  -220,
  'rohtoSquare',
  'view',
  '梅北大屋顶广场',
  'Rohto Heart Square Umekita',
  'ロートハートスクエアうめきた',
  '三片连续的银色曲面屋顶，面向南公园的大草坪。',
  'Three curved silver roofs overlook the lawn in South Park.',
)
g.pin(
  0,
  -76.7,
  -396.9,
  'umekitaFalls',
  'view',
  '梅北森林瀑布',
  'Umekita Forest Falls',
  'うめきたの森　滝',
  '池塘东岸的石壁瀑布，步道从水幕后方经过。',
  'A path runs behind the cascade at the east end of the pond.',
)
g.pin(
  0,
  -151.6,
  -412,
  'aoiOmbra',
  'mall',
  '梅北森林意式餐厅',
  'AOI NAPOLI OMBRA',
  'AOI NAPOLI OMBRA',
  '北公园池畔的意大利餐厅。',
  'Italian restaurant by the North Park pools.',
)
g.lane(0, -152.6, -414.1, -134.4, -414.8, 3)
g.lane(0, -118, -387.6, -96, -388.7, 3)
g.lane(6, -148.2, -325.5, -157, -386.4, 6)
g.lane(6, -122.9, -464.5, -100.8, -480, 3)
