import type { Point, Seat } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'
import { busGlass, cityBays, cityShelters, jrBays, taxiShelter } from '../city/forecourtLayout.ts'
import { northLine } from '../districts/west/inogateLayout.ts'
import { akatsukiPortal } from './akatsukiLayout.ts'
import { eastCurb } from './midoStreetLayout.ts'
import { hanshinApproaches } from './southGateLayout.ts'

export const perimeter1fPlan = floorplan()
const g = perimeter1fPlan.at()

// Chainages are adjusted to the dry verges and medians, not interpolated
// blindly across the two carriageways. The slab itself is 160 mm thick.
export type Pier = {
  x: number; z: number; yaw: number; diameter: number; base: number; top: number
}
function support(x: number, z: number, yaw: number, diameter: number, top = 5.86): Pier {
  const base = diameter + 0.22
  g.block(0, x, z, base, base, 0, top)
  return { x, z, yaw, diameter, base, top }
}

export const skywalkPiers: readonly Pier[] = [
  // The bearings at the two bends also carry the south / north links.
  support(59, 117, 1.465, 0.72),
  support(78, 119, 1.465, 0.72),
  support(96, 121.8, 1.465, 0.72),
  support(114, 122.8, 1.465, 0.72),
  support(133.7, 124.7, 1.57, 0.82),
  support(157.7, 124.7, 1.61, 0.82),
  support(178, 123, 1.61, 0.72),
  support(125, 177, -0.215, 0.76),
  support(129, 160.8, -0.215, 0.76),
  support(132.4, 142.7, -0.215, 0.76),
  // Median of Route 176. Leave both landings of the escalator clear.
  support(161.5, 105, -0.208, 0.76),
  support(165.5, 86, -0.208, 0.76),
  support(169.3, 69, -0.208, 0.76),
  support(172, 55.7, 1.36, 0.82),
  support(154.1, 67.4, -0.55, 0.7),
  support(191, 54, -1.34, 0.76),
]
export const greenPlacePiers: readonly Pier[] = [
  support(-129.5, -85.8, -0.08, 0.84),
  support(-128.5, -107, -0.08, 0.84),
  support(-137.6, -120, 0.868, 0.84),
  support(-147.7, -127.4, 0.868, 0.78),
  support(-158.5, -138.5, 0.868, 0.84),
  support(-172, -136, -1.05, 0.8),
  support(-171, -152, 0.526, 0.84),
  support(-181.5, -169.5, 0.526, 0.84),
  support(-193.7, -190.8, 0.526, 0.84),
]
export const carillonPiers: readonly Pier[] = [
  // The north three terminate inside the suspended panels of carillonSoffit.
  support(122, -84.6, 0, 0.84, 5.67),
  support(134, -85, 0, 0.84, 5.67),
  support(144, -84.5, 0, 0.84, 5.67),
  support(128.3, -73.2, 0, 0.84),
  support(139.8, -69, 0, 0.84),
  support(129, -62.8, 0, 0.84),
  support(139, -58.3, 0, 0.84),
]

// Only the two station-side aprons are infilled. Never join them across
// the west bus throat, or cover the B1 stair, the taxi road or its crossings.
g.floor(0, -135.1, -90.4, -120.9, -76, 'sidewalk')
g.floor(0, -133, -112.1, -108, -104.3, 'sidewalk')
g.floor(0, -110, -111.9, 49, -105.5, 'sidewalk')
g.floor(0, 70, -111.1, 116, -105, 'sidewalk')

export const northCurbZ = -102.5
export const northColumns = [-114, -96, -78, -60, -42, -23, -5, 13, 31, 49, 67, 85, 103, 117]
export const southColumns = [
  ...Array.from({ length: 15 }, (_, i) => -112 + i * 6.2),
  20.7, 26.9, 36.4, 42.6, 48.8, 55, 61.2, 66.3, 73.6, 79.8, 86, 92.2, 98.4, 104.6, 108.4,
]
export const southColumnHeight = (x: number) => x < 0 ? 5.44 : 4.02
for (const x of southColumns) g.block(0, x, -77, 0.72, 0.72, 0, southColumnHeight(x))
for (const x of northColumns) g.block(0, x, northCurbZ, 1.16, 1.16, 0, 5.56)

// Each opening splits both the visible run and its obstacle. There is no
// invisible continuation through a gate, crosswalk or column plinth.
function rails(z: number, gaps: number[], half: number, depth: number, height: number) {
  const spans: { x: number; width: number; block: ReturnType<typeof g.block> }[] = []
  function span(from: number, to: number) {
    if (to <= from) return
    const x = (from + to) / 2, width = to - from
    spans.push({ x, width, block: g.block(0, x, z, width, depth, 0, height) })
  }
  for (const [start, end] of busGlass) {
    let from = start
    for (const x of gaps) if (x > start && x < end) {
      span(from, x - half)
      from = x + half
    }
    span(from, end)
  }
  return spans
}
export const northRails = rails(northCurbZ, northColumns, 0.55, 0.14, 1.17)
// Retain the glazed windbreaks at every third full structural bay; the
// shorter returns immediately beside both crossings stay open above the rail.
export const glazedRails = northRails.filter(r => r.width > 15).filter((_, i) => i % 3 === 1)
for (const r of glazedRails) r.block.height = 2.15
export const boardingZ = -89.94
export const gateHalf = 1.24
export const boardingRails = rails(boardingZ, jrBays.map(b => b.x), gateHalf, 0.19, 1.12)
// The waiting recesses are destinations, not through aisles. Keep the
// transverse crossings and the entire longitudinal promenade in the base net.
export const busWaitingRows = jrBays.map(({ x }) => ({
  x0: x - 4, x1: x + 7, y: 0, z0: -91, z1: boardingZ + 2.34,
}))
export const bins = jrBays.filter(p => [1, 4, 7, 10].includes(p.number))
  .map(p => ({ x: p.x - 3.2, z: boardingZ + 0.56 }))
export const cityBins = [{ x: 72.58, z: 62.2 }, { x: 65.2, z: 87.6 }, { x: 135.8, z: 88.4 }]
for (const { x, z } of [...bins, ...cityBins]) g.block(0, x, z, 1.38, 0.58, 0, 1.06)

// Set out between the two ends of each opening, rather than putting a
// continuous collision ring under the boarding gaps.
function rail(a: Point, b: Point, glazed = false) {
  const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2
  const yaw = Math.atan2(a[1] - b[1], b[0] - a[0]), width = Math.hypot(b[0] - a[0], b[1] - a[1])
  const block = g.block(0, x, z, width, glazed ? 0.14 : 0.1, yaw, 1.09)
  return { x, z, width, yaw, block, glazed }
}
export const cityRails = [
  rail([101.6, 61.48], [123.6, 61.48]),
  rail([84.2, 66.77], [90.9, 64.2]),
  rail([73.53, 77.61], [78.37, 71.35]),
  rail([69.37, 85.31], [68.08, 98.45]),
  rail([67.64, 105.4], [67.05, 111.55]),
  rail([87.2, 117.28], [97.63, 115.32]),
  rail([104.94, 113.58], [115.39, 110.1]),
  rail([120.96, 105.57], [126.15, 99.25]),
  rail([129.87, 92.28], [131.42, 84.25]),
  rail([132.06, 77.57], [132.06, 70.83]),
  rail([131.6, 70.1], [125.87, 63.09]),
  ...cityBays.slice(8).flatMap(bay => {
    const { point } = perimeter1fPlan.at(bay)
    function curb(v: number): Point {
      if (bay.number === 9) return point(-0.86, v)
      // The kerb and stop blades have slightly different bearings. Follow
      // the through line so neither end narrows the clear strip at 11.
      const [, z] = point(0, v)
      return [eastCurb(z) + 0.974, z]
    }
    return [rail(curb(-4.7), curb(-1.61)), rail(curb(1.61), curb(4.35))]
  }),
]
export const carillonRails = [
  rail([116.26, -89.8], [119.96, -89.8], true),
  rail([122.93, -86.1], [132.72, -86.1], true),
  rail([135.13, -84.11], [141.77, -82.02], true),
  rail([147.32, -82.6], [152.45, -82.43], true),
  rail([155.65, -85.92], [162.89, -85.92], true),
  rail([181.17, -63.26], [183.82, -75.77], true),
  rail([183.83, -76.16], [183.83, -79.84], true),
  rail([183.72, -80.42], [182.55, -85.1], true),
]

// Line up with the mullion between the west and centre pairs of leaves.
// Keep the full projected width of all three doorways open to the kerb.
export const departureTotem = {
  x: akatsukiPortal.x - akatsukiPortal.pitch / 2,
  z: -87.24,
  width: akatsukiPortal.pitch - akatsukiPortal.opening - 0.04,
  height: 2.31,
}
const t = departureTotem
g.block(0, t.x, t.z, t.width, 0.5, 0, t.height)
g.pin(0, t.x, t.z + 1.48, 'jrBusDepartures', 'rail',
  'JR 高速巴士发车信息', 'JR Highway Bus Departures', 'JR高速バス 出発便のご案内',
  '中央北口外的发车屏和站台图。班次为模拟数据。', 'Simulated departures and bay map outside Central North Exit.',
  { arrival: [{ y: 0, x0: t.x - t.width / 2, x1: t.x + t.width / 2, z0: t.z + 0.25, z1: t.z + 2 }] })
const arrival = jrBays.at(-1)!
g.pin(0, arrival.x, arrival.z, 'jrBusArrivalEast', 'rail',
  'JR 高速巴士 10 号下客区', 'JR Highway Bus Bay 10', 'JR高速バス 10番 おりば',
  '高速巴士总站东端的下客区，沿站房外侧通往御堂筋北口。', 'Alighting bay at the east end, towards Midosuji North Exit.')

// Glazed returns flank the locker banks and lift. No screen spans an
// entrance, the tactile dogleg at x=-34, or the 47/48 escalator apron.
export const windscreens = [
  { x: -118.2, z: -79.25, yaw: Math.PI / 2, width: 4.2 },
  { x: -72.05, z: -79.5, yaw: Math.PI / 2, width: 3.5 },
  { x: -42.52, z: -79.5, yaw: Math.PI / 2, width: 3.7 },
  { x: -25.2, z: -79.55, yaw: Math.PI / 2, width: 4.2 },
  { x: 110.8, z: -79.25, yaw: Math.PI / 2, width: 4.2 },
]
for (const p of windscreens) g.block(0, p.x, p.z, p.width, 0.29, p.yaw, 3.62)

function directory(x: number, z: number, type: 'station' | 'north' | 'square') {
  const width = type === 'north' ? 1.06 : 1.64
  g.block(0, x, z, width, 0.34, 0, 2.5)
  return { x, z, width, type }
}
export const directories = [
  directory(-96.65, -81.52, 'station'), directory(-23.4, -81.58, 'station'),
  directory(112.45, -81.57, 'station'), directory(-72.5, -109.75, 'north'),
  directory(-18.2, -109.78, 'north'), directory(73.4, -109.12, 'north'),
  directory(-132.8, -79.1, 'square'),
]

type WestZone = 'sakura' | 'west' | 'inogate'
type Zone = 'terminal' | 'sidewalk' | 'square' | 'carillon' | 'apron' | 'taxi' | 'corridor' | WestZone
function bench(zone: Zone, id: number, x: number, z: number, yaw = 0) {
  const site = { x, z, yaw }, indoor = zone === 'terminal'
  const count = indoor ? 6 : zone === 'corridor' ? 3 : 4, pitch = indoor ? 0.72 : 0.68
  const width = count * pitch
  g.block(0, x, z, width, 0.68, yaw, indoor ? 0.98 : 0.47)
  const seats = Array.from({ length: count }, (_, i) => {
    const u = (i - (count - 1) / 2) * pitch
    return chair(site, 'perimeter:' + zone + ':' + id + ':' + i, 0, u, 0, 0, 0.47, u, 0.97)
  })
  return { ...site, zone, width, pitch, seats }
}
function bed(x: number, z: number, width: number, depth: number, tree = false) {
  g.block(0, x, z, width, depth, 0, tree ? 4.2 : 0.94)
  return { x, z, width, depth, tree, treeHeight: tree ? 4.12 : 0 }
}
const sidewalkBeds = [
  bed(-98, -110.54, 7.8, 1.68), bed(-69, -110.64, 4.2, 1.68),
  bed(-48.6, -110.4, 6.6, 1.68), bed(-12.6, -110.4, 5.4, 1.68),
  bed(9.6, -110.55, 7.4, 1.68), bed(37.4, -110.7, 6.4, 1.68),
  bed(85.8, -109.9, 7.5, 1.68), bed(108, -109.9, 5.8, 1.68),
]
export const squareBeds = [
  bed(-171.9, -87.42, 4.6, 2.1, true), bed(-126.9, -116.3, 6.6, 2.54, true),
  bed(-133.1, -87.82, 3.76, 1.94, true), bed(-124.68, -78.5, 4.48, 1.96, true),
]
export const cityBeds = [
  bed(65.3, 73.05, 2.75, 1.78, true), bed(63.9, 92.15, 2.68, 1.82, true),
  bed(110.6, 117.33, 2.7, 1.68, true), bed(136.1, 72.77, 2.6, 1.76, true),
]
export const carillonBeds = [
  bed(127.8, -84.89, 4.26, 1.52), bed(156.83, -84.72, 2.68, 1.48),
  bed(175.21, -71.5, 4.04, 1.68),
]
export const planters = [...sidewalkBeds, ...squareBeds, ...carillonBeds]
function beside(p: ReturnType<typeof bed>, i: number) {
  const side = p === squareBeds[3] ? -1 : 1
  return bench(p.tree ? 'square' : 'sidewalk', i, p.x, p.z + side * (p.depth / 2 + 0.5), side < 0 ? Math.PI : 0)
}
export const carillonBench = bench('carillon', 1, carillonBeds[0].x, carillonBeds[0].z + carillonBeds[0].depth / 2 + 0.5)
const taxi = taxiShelter
export const southBenches = [
  ...[-56.15, -39.1, -31.8, 14.1, 27.85, 42.86].map((x, i) => bench('apron', i + 1, x, 134.52, Math.PI)),
  // Inside the glass line, between H-1 and G-2 and beyond G-1. The
  // last shelter bay has no glass and retains a direct boarding gap.
  bench('taxi', 1, taxi.x + 0.91, taxi.glassZ - 2.14, Math.PI),
  bench('taxi', 2, taxi.x + 2.5 * taxi.pitch - 0.21, taxi.glassZ - 2.14, Math.PI),
  bench('corridor', 1, -126.7, 47.45),
  bench('corridor', 2, -85.1, 47.41),
  bench('corridor', 3, -53.52, 47.38),
  bench('corridor', 4, -36.3, 60.15, Math.PI),
]
export const northBenches = [
  ...jrBays.map(p => bench('terminal', p.number, p.x + 4.7, boardingZ + 0.66)),
  ...sidewalkBeds.filter((_, i) => i % 2 === 0).map(beside),
  ...squareBeds.map(beside),
  carillonBench,
]
export const sakuraSpine = -132
export const sakuraColumnX = sakuraSpine + 3
// The indoor islands face east into the concourse. Keep the planted back
// below the seated eye and leave the transverse gate axis completely open.
function island(zone: WestZone, id: number, x: number, z: number, recycling = false) {
  const street = zone === 'inogate'
  const planter = street ? bed(x, z, 4.36, 1.32) : bed(x, z, 1.16, 4.12)
  const seat = street ? bench(zone, id, x, z + 1.04) : bench(zone, id, x + 0.96, z, Math.PI / 2)
  return { planter, seat, recycling }
}
const indoorIslands = [
  ...[-27.5, -2.7, 32.7].map((z, i) => island('sakura', i + 1, -139.52, z, i !== 1)),
  ...[-29.7, -15.6, 12.6, 26.7].map((z, i) => island('west', i + 1, -227.72, z, i % 2 === 0)),
]
const streetIslands = [-237.2, -200.8].map((x, i) => island('inogate', i + 1, x, northLine(x) - 5.27))
export const westBenches = [...indoorIslands, ...streetIslands].map(i => i.seat)
export const islandBeds = indoorIslands.map(i => i.planter)
export const benches = [...northBenches, ...southBenches, ...westBenches]
export const perimeter1fSeats: readonly Seat[] = [...benches, ...cityShelters].flatMap(b => b.seats)

export const carillonTotem = { x: 138.1, z: -78.89, width: 1.58, height: 2.54 }
g.block(0, carillonTotem.x, carillonTotem.z, carillonTotem.width, 0.34, 0, carillonTotem.height)

export const perimeterLamps: readonly Point[] = [
  ...[-108, -82, -32, -8, 16, 40.2, 65, 91, 114].map((x): Point => [x, -104.25]),
  [-174.4, -85.2], [-133, -116.7], [-122.6, -87.7], [-134, -82.2], [-143.2, -87.7],
  [124.59, -84.82], [159.08, -85.21], [178.26, -71.58],
]
export const cityLamps: readonly Point[] = [[67.46, 73.05], [66.02, 92.15], [112.89, 116.43], [136.07, 70.58]]
for (const p of [...perimeterLamps, ...cityLamps]) g.block(0, p[0], p[1], 0.34, 0.34, 0, 5.11)

// South street furniture occupies the outer edge of the public apron,
// not the transverse walk from the prayer-room stairs to the bus loop.
export const apronBeds = [
  ...[[-54, 9.64], [-37, 11.12], [-14.3, 5.36], [0.32, 5.92], [16.3, 7.81], [30, 10.8], [45, 8.75]]
    .map(([x, width], i) => {
      // The camera can look back over the hedge, but not through a trunk.
      const p = bed(x, 136.42, width, 1.74), treeHeight = 4.7 + i % 3 * 0.38
      g.block(0, x, p.z, 0.37, 0.37, 0, 0.43 + treeHeight)
      return { ...p, tree: true, treeHeight }
    }),
  bed(-63.28, 123.85, 1.76, 3.58), bed(-44.29, 123.1, 4.38, 1.56),
]
export const apronLamps: Point[] = [-62, -45.4, -28, -10.75, 4.1, 21.79, 37.77, 54.1].map(x => [x, 134.81])
export const taxiLamps: Point[] = [
  [-118.92, 71.94], [-115.55, 85.6], [-111.62, 96.42], [-81.75, 81.22], [-67.88, 93.96], [-68, 106.23],
]
for (const [x, z] of apronLamps) g.block(0, x, z, 0.38, 0.38, 0, 6.26)
for (const [x, z] of taxiLamps) g.block(0, x, z, 0.34, 0.34, 0, 5.11)

function post(x: number, z: number, kind: 'garden' | 'curb' | 'hotel' | 'valet') {
  const height = kind === 'garden' ? 0.59 : kind === 'valet' ? 1.02 : 0.87
  const size = kind === 'valet' ? 0.33 : 0.228
  g.block(0, x, z, size, size, 0, height)
  return { x, z, kind, height, size }
}
const [westCross, eastCross] = hanshinApproaches
const curbZ = westCross.z - 0.38
const curbRuns = [
  [-66.8, -48.2], [-46.8, westCross.x - 3.76], [westCross.x + 3.76, -10.03],
  [-2.14, eastCross.x - 3.76], [eastCross.x + 3.76, 29.1], [30.5, 49.11], [53.1, 57.4],
]
export const apronRails = curbRuns.map(([a, b]) => rail([a, curbZ], [b, curbZ]))
export const southPosts = [
  ...curbRuns.flatMap(([a, b]) => [post(a - 0.23, curbZ, 'curb'), post(b + 0.23, curbZ, 'curb')]),
  ...[121.48, 126.25].map(z => post(-63.28, z, 'garden')),
  ...[-47.12, -41.38].map(x => post(x, 123.1, 'garden')),
  ...[64.3, 68.3, 72.3, 85.3, 89.3, 93.3, 97.3, 101.3, 105.3, 109.3, 118.6].map(z => post(-64.52, z, 'hotel')),
  ...[73.78, 75.03, 82.04, 83.29].map(z => post(-64.43, z, 'valet')),
  ...[65.31, 67.33].map(z => post(-77.81, z, 'curb')),
  ...[73.37, 78.88, 81.73].map(z => post(-77.11, z, 'curb')),
  ...[85.76, 89.23, 92.7, 99.61, 103.08, 106.55].map(z => post(-111.28, z, 'curb')),
]
export const southMaps = [{ x: -59.61, z: 132.21 }, { x: 50.48, z: 130.52 }]
  .map(p => ({ ...p, width: 1.82, height: 2.51, yaw: Math.PI / 2 }))
for (const m of southMaps) g.block(0, m.x, m.z, m.width, 0.36, m.yaw, m.height)

export const taxiBooth = { x: -75.35, z: taxi.z, width: 2.81, depth: 1.85, height: 2.98 }
export const taxiTotem = { x: -84.08, z: taxi.z - 2.34, width: 1.08, depth: 0.38, height: 2.83 }
for (const p of [taxiBooth, taxiTotem]) g.block(0, p.x, p.z, p.width, p.depth, 0, p.height)
export const taxiRails = [
  rail([-96.07, 62.76], [-92.05, 62.76]),
  rail([-91.98, 62.69], [-91.98, 60.71]),
  rail([-90.65, 60.71], [-85.24, 60.71]),
  rail([-81.04, 61.06], [-81.04, 64.07]),
  rail([-78.49, 61.06], [-78.49, 64.07]),
]
export const corridorBins = [{ x: -124.18, z: 47.47 }, { x: -55.81, z: 47.42 }, { x: -45.83, z: 47.36 }]
for (const { x, z } of corridorBins) g.block(0, x, z, 1.38, 0.58, 0, 1.06)
export const corridorColumns = [-57.92, -48.41, -34.42, -22.57].map((x, i) =>
  ({ x, z: i < 2 ? 47.41 : 60.84, size: 0.91, height: 4.05 }))
for (const p of corridorColumns) g.block(0, p.x, p.z, p.size, p.size, 0, p.height)

// Flank the 3.64 m paint, rather than putting obstacles in a zebra or
// across the moving lane. The original roadside warning bar stays put.
export const refuges = hanshinApproaches.map(({ x, z }) => {
  const islands = [-1, 1].map(side => {
    const u = x + side * 2.83, v = z + 1.32
    const width = 0.73, depth = 2.41
    g.block(0, u, v, width, depth, 0, 1.03)
    return { x: u, z: v, width, depth }
  })
  return { x, z, islands }
})

function westDirectory(zone: WestZone | 'kitte', x: number, z: number, yaw = 0) {
  const width = 1.44, height = 2.56
  g.block(0, x, z, width, 0.34, yaw, height)
  return { x, z, yaw, zone, width, height }
}
export const westDirectories = [
  westDirectory('sakura', -136.3, -36), westDirectory('sakura', -136.3, 18),
  westDirectory('west', -224.8, -36), westDirectory('west', -224.8, 24),
  westDirectory('kitte', -224.3, 49.52, Math.PI / 2),
  westDirectory('inogate', -215.8, northLine(-215.8) - 4.96, Math.PI / 2),
]
export const westBins = indoorIslands.filter(i => i.recycling).map(({ planter: p }) =>
  ({ x: p.x + 0.32, z: p.z + p.depth / 2 + 0.73 }))
for (const { x, z } of westBins) g.block(0, x, z, 1.38, 0.58, 0, 1.06)

// Stop well short of both the 101 pizzeria and the station door pockets.
export const kitteBeds = [-302.9, -292, -271, -255, -236, -199, -187.4]
  .map(x => bed(x, 49.44, 3.98, 0.99))
export const kittePosts = kitteBeds.flatMap(p => [-1, 1].map(s => post(p.x + s * 2.68, p.z, 'curb')))

// The sloping street and Water Walk diverge. Set out planting from the
// building, but follow the actual kerbs of the two Kujo carriageways.
export const inogateBeds = [
  ...[-247, -225.6, -208.2, -189.8].map(x => bed(x, northLine(x) - 5.21, 4.72, 1.5, true)),
  bed(-256.2, -82.26, 4.98, 1.18),
  bed(-247.3, -109.44, 4.32, 1.47, true), bed(-204.7, -113.64, 4.32, 1.47, true),
  ...streetIslands.map(i => i.planter),
]
export const inogateLamps: Point[] = [
  ...[-251, -240.9, -222, -211.7, -196.5, -185.6].map((x): Point => [x, northLine(x) - 5.61]),
  [-241.73, -110.08], [-215.68, -112.51], [-191.64, -114.85],
]
for (const [x, z] of inogateLamps) g.block(0, x, z, 0.34, 0.34, 0, 5.11)
const inogateCurb = (x: number): Point => [x, -85.34 - (x + 252) * 0.09316]
const transitCurb = (x: number): Point => [x, -107.65 - (x + 252) * 0.09357]
export const inogateRails = [
  rail([-259.5, -83.04], [-252.4, -83.71]),
  ...[[-251.7, -234.5], [-228, -219.7], [-214.2, -203.6], [-198, -183.2]]
    .map(([a, b]) => rail(inogateCurb(a), inogateCurb(b))),
  ...[[-251.7, -240.5], [-235.5, -222.1], [-216, -203], [-197, -185]]
    .map(([a, b]) => rail(transitCurb(a), transitCurb(b))),
]
