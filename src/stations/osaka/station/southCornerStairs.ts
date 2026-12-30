import { floorplan } from '../../../kit/floorplan.ts'

export const southCornerStairs = floorplan()
const g = southCornerStairs.at()

// JR 1F/2F and OSC's prayer-room plan: the west stair climbs along the
// street, then turns north past the gravel roof. The other two rise inboard.
export const prayerLanding = { x0: -63.36, x1: -59.2, z0: 121.48, z1: 129.05, y: 6 }
const deck = prayerLanding
g.floor(deck.y, deck.x0, deck.z0, deck.x1, deck.z1)
export const prayerPier = g.block(0, (deck.x0 + deck.x1) / 2, deck.z1 - 1.17, 1.45, 0.83, 0, 5.34)

export const steps59 = g.stairs(0, -46, 127.7, deck.x1, 127.7, 1.2)
export const steps60 = g.stairs(0, -57.74, 118.93, -45.84, 116.46, 1.12)
export const steps63 = g.stairs(0, 47.38, 119.65, 35.92, 117.92, 1.06)
