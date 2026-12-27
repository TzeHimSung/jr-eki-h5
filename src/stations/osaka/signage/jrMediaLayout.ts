import type { Point, Rect } from '../../../core/world.ts'

const row = (xs: number[], zs: number[]): Point[] => zs.flatMap((z) => xs.map((x) => [x, z] as Point))
// Registered to the concourse axes, not uniformly repeated down the station.
// LUCUA has ten pairs on the north frontage and five on the opposite side.
// Set out from the door jambs; keep both the passage and the shop lettering clear.
const blades = [20.97, 30.41, 39.85, 50.81, 60.51, 70.21, 80.26, 88.49, 97.63, 106.5]
const mido = [113.47, 117.92, 124.72]
// Two-sheet-high landscape frames. The south bank ends before the
// up escalator to the Loop Line.
export const centralPosters = [
  { z: -43.63, count: 5 },
  { z: 34.88, count: 3 },
].map(({ z, count }) => ({ z, count, width: 1.456 * count }))
export const jrDisplays = {
  LUCUA: [...row(blades, [-68.78]), ...row(blades.slice(0, 5), [-61.38])],
  Midosuji: row(mido, [-49.68, -42.94, -36.2, 11.07, 17.81, 24.55, 31.29]),
  Central: [...row([-10], [-38, -12, 14]), [-10.47, 40] as Point],
  South: row([70.13, 84.17, 103.27], [56.63]),
  Sakurabashi: row([-131.43, -119.31, -110.03, -88.39, -81.11], [48.37]),
  Bridge: row([1.136], [-33.64, -17.12, 15.88, 34.91]),
}
export type DisplayZone = keyof typeof jrDisplays
export const displayZones = Object.keys(jrDisplays) as DisplayZone[]
export const displayFixtures: Rect[] = []
for (const zone of displayZones) {
  if (zone === 'LUCUA') continue
  const upper = zone === 'Bridge'
  const w =
    zone === 'Central' ? 1.787 : zone === 'South' ? 2.182 : zone === 'Midosuji' ? 1.336 : upper ? 1.71 : 1.838
  const d = zone === 'Central' ? 6.27 : zone === 'Midosuji' ? 1.372 : w
  const y = upper ? 12 : 0
  for (const [x, z] of jrDisplays[zone])
    displayFixtures.push({
      y,
      x0: x - w / 2,
      x1: x + w / 2,
      z0: z - d / 2,
      z1: z + d / 2,
      height: upper ? 5.348 : 3.95,
    })
}
