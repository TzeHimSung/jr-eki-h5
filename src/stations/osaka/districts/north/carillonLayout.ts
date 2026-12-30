import type { Point } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'

export const carillon = floorplan()
const deck = carillon.at()
// Clock n3551327411, the LUCUA threshold on w974021328 and the 2F
// landing of the Midosuji stairs register the separate plaza drawing.
export const carillonClock = { x: 141.6, y: 6, z: -77.3, yaw: (3 * Math.PI) / 4, seatWidth: 2.07 }
export const carillonPlaza = { x: 137.53, y: 6, z: -71.746 }
const benchWidth = carillonClock.seatWidth + 0.03
deck.block(6, carillonClock.x, carillonClock.z, benchWidth, benchWidth, carillonClock.yaw, 1.65)
// The public platform reaches the east facade of the building and bows gently
// at the southeast corner (OSM w1313244354) to form the landing for the open-air
// staircase up to the North Gate 3F east viewing deck.
export const carillonSouth = -56
export const carillonBow: Point[] = [
  [143.84, -64.2],
  [145.1, -62.5],
  [145.8, -60.6],
  [145.8, -58.6],
  [145.1, -56.9],
  [143.7, carillonSouth],
]
deck.polygon(
  6,
  [
    [119.56, -85.94],
    [146, -85.94],
    [146, -78.18],
    [144.82, -76.18],
    [143.84, -73.46],
    ...carillonBow,
    [131.61, carillonSouth],
    [131.61, -59.97],
    [119.56, -59.97],
  ],
  'footbridge',
)
deck.lane(6, 118.81, -83.58, 146.64, -83.58, 7)
deck.lane(6, 134.71, -83.37, 134.37, -66.489, 6)

// The shop faces the east plaza beside the door from w974021328. Keep
// the recorded entrance aisle separate from the outdoor tables.
const cafeWidth = 10.16
export const teaDoor = { x: 126.9, z: -65.16, yaw: Math.PI / 2, width: cafeWidth, depth: 133.22 / cafeWidth }
export const cafePatio = [-4.185, -2.573, 2.573, 4.185].map((offset) => {
  const x = teaDoor.x + 0.882,
    z = teaDoor.z + offset
  deck.block(6, x, z, 1.688, 1.56, 0, 1.075)
  return { x, z }
})

export const midoBank = { x0: 115.62, x1: 126.87, z0: -81.972, z1: -75.683 }
deck.block(
  6,
  (midoBank.x0 + midoBank.x1) / 2,
  (midoBank.z0 + midoBank.z1) / 2,
  midoBank.x1 - midoBank.x0,
  midoBank.z1 - midoBank.z0,
  0,
  5.161,
)
export const eventEdge = [-74.293, -73.117, -71.929, -70.817, -69.704, -68.541, -67.383].map((z, i) => {
  const x = 140.965,
    seat = i === 1 || i === 5
  const depth = seat ? 1.466 : 0.802
  deck.block(6, x, z, 0.913, depth, 0, seat ? 0.514 : 1.033)
  return { x, z, seat, depth }
})

export const eastJambs = [-81.79, -75.789, -70.386, -60.161]
for (const z of eastJambs) {
  const offset = z === -75.789 ? 0.069 : z === -70.386 ? -0.074 : 0
  deck.block(6, 126.879, z + offset, 0.342, offset ? 0.381 : 0.246, 0, 5.151)
}
