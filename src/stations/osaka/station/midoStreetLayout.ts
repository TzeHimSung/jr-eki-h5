import { footprint, runAtRise, underpassHeight } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { southBelts } from '../city/forecourtLayout.ts'

export const midoStreet = floorplan()
const g = midoStreet.at()
export const southExit = { x: 138.9, z: 41.3 }
export const screen = { x: 156.384, y: 6.539, z: 43.89, yaw: Math.PI / 2 }
export const pylon = { x: 155.853, z: 47.924, width: 1.14, depth: 2.144, height: 11.58 }
g.block(0, pylon.x, pylon.z, pylon.width, pylon.depth, 0, pylon.height)
export const southColumns = [
  { x: 154.132, z: 37.514, w: 1.024 },
  { x: 154.132, z: 42.581, w: 1.024 },
  { x: 145.142, z: 43.508, w: 1.172 },
  { x: 139.583, z: 49.358, w: 1.187 },
]
for (const { x, z, w } of southColumns) g.block(0, x, z, w, w, 0, 3.82)
// The arcade turns around the end of the viaduct. The street survey
// stops at the kerb of route 176, not at the centre line of the crossing.
g.polygon(
  0,
  [
    [138, 36.39],
    [156.493, 36.39],
    [158.286, 39.88],
    [156.98, 48.11],
    [155.269, 55.43],
    [149.791, 57.44],
    [146.55, 57.44],
    [138, 50.84],
  ],
  'square',
)
g.polygon(
  6,
  [
    [151.308, 58.566],
    [156.967, 51.184],
    [163.864, 53.261],
    [162.568, 63.1],
    [156.729, 63.19],
  ],
  'footbridge',
)
g.stairs(0, 145.8, 50.1, 154.7, 57.6, 1.957)
export const midoFlights = [southBelts, midoStreet.ramps[0]]
// Keep the upper half open. Measure to the lowest light channel, not
// to the moving steps; the standard stringer already closes the toe.
const drop = 0.7, headroom = 2.1
export const southTruss = {
  ...southBelts.from, yaw: Math.atan2(southBelts.dx, southBelts.dz),
  width: 2 * southBelts.w, drop, headroom, sill: 0.38,
  end: runAtRise(southBelts, headroom + drop),
}
const truss = midoStreet.at(southTruss)
const closed = runAtRise(southBelts, underpassHeight - 0.08)
truss.block(0, 0, (closed + southTruss.end) / 2, southTruss.width, southTruss.end - closed, 0, headroom)
truss.block(0, 0, southTruss.end + southTruss.sill / 2, southTruss.width, southTruss.sill, 0, 0.54)
g.pin(
  0,
  139.639,
  40.086,
  'midoSouthExit',
  'rail',
  '大阪站御堂筋南口',
  'Midosuji South Exit',
  '大阪駅御堂筋南口',
  '御堂筋通道南端。过街到阪急百货一楼，旁边的扶梯和楼梯通往二楼人行桥。',
  'At the south end of the Midosuji concourse. Cross at street level for Hankyu Department Store or use the stairs and escalators to the 2F footbridge.',
)
g.lane(0, 136.4, 39.549, 157.4, 39.549, 6)
g.lane(6, 160.69, 56.041, 171.317, 56.58, 3)

// OSM w1344331874 is the two-metre through strip under the railway.
// The widening beside the alighting stop lies inside the kerb, not in
// the traffic lanes. The north return bends around the PLATEAU parcel.
const slope = 20.6 / 100.4
export const eastCurb = (z: number) => 159.1 + (38.5 - z) * slope
const angle = Math.atan2(100.4, 20.6)
export const dropOff = { ref: 'G', id: 'n7998621263', x: 167.8, z: 4 }
const upper = -47.18,
  lower = 36.396
g.polygon(
  0,
  [
    [155.699, 36.49],
    [160.697, 36.45],
    [163.963, 18.35],
    [167.82, 0.69],
    [178.293, -49.32],
    [179.16, -54.726],
    [166.19, -55.94],
    [155.61, -55.335],
  ],
  'sidewalk',
)
export const wallStart = 155.73
export const wallEast = {
  x: eastCurb((lower + upper) / 2) - 3.434,
  z: (lower + upper) / 2,
  yaw: angle,
  length: Math.hypot(lower - upper, (lower - upper) * slope),
  north: upper,
  south: lower,
  tip: eastCurb(upper) - 3.434,
}
midoStreet.fixtures.push({
  ...footprint(0, [
    [wallStart, upper],
    [wallEast.tip, upper],
    [eastCurb(lower) - 3.434, lower],
    [wallStart, lower],
  ]),
  height: 3.968,
})

export const busPiers = Array.from({ length: 8 }, (_, i) => {
  const z = 33.692 - 10.974 * i
  const x = eastCurb(z) - 1.991
  g.block(0, x, z, 0.846, 0.754, angle, 3.927)
  return { x, z, yaw: angle }
})
g.lane(0, eastCurb(35.35), 35.35, eastCurb(-46), -46, 12)
g.pin(
  0,
  161.544,
  23.946,
  'midoBus',
  'rail',
  '大阪站前巴士 10、11 号站台',
  'Osaka Station Bus Stops 10 & 11',
  '大阪駅前 10・11番のりば 大阪シティバス',
  '从御堂筋南口出来向左，在高架下沿步道可到 10、11 号站台。再往北是只供下车的 G 站台。',
  'Turn left on leaving Midosuji South Exit for stops 10 and 11 beneath the railway. G, further north, is for arrivals only.',
)
