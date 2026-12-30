import { orientedRect } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'
import { courtLip, courtRise } from './southCourtLayout.ts'

// J-Comm's April 2026 plan, p. 3. The stone benches face south, away
// from the CROST well. Its raised apron is still on the 1F collision grid.
const x = (courtLip.westSide + courtLip.eastSide) / 2
const z = courtLip.back
export const tabidachi = {
  x, z, yaw: 0, y: courtRise,
  plinth: { w: 1.2, d: 1.21, v: 0.71 },
  bench: { w: 1.2, d: 0.45, h: 0.46, v: 1.73, centres: [-3.82, -2.08, 2.08, 3.82] },
  frame: { u: 4.8, v: 0.57, w: 0.28, d: 0.9, h: 3.4 },
  rail: { u: 3, v: 0.29, w: 3.52 },
}
const { plinth, bench, frame, rail } = tabidachi
export const tabidachiPlan = floorplan()
const g = tabidachiPlan.at(tabidachi)
g.block(0, 0, plinth.v, plinth.w, plinth.d, 0, courtRise + frame.h)
for (const s of [-1, 1]) {
  g.block(0, s * frame.u, frame.v, frame.w, frame.d, 0, courtRise + frame.h)
  g.block(0, s * rail.u, rail.v, rail.w, 0.08, 0, courtRise + 0.88)
}
export const tabidachiSeats = bench.centres.flatMap((u, i) => {
  g.block(0, u, bench.v, bench.w, bench.d, 0, courtRise + bench.h)
  return [-0.3, 0.3].map((du, j) =>
    chair(tabidachi, 'tabidachi:' + i + ':' + j, courtRise, u + du, bench.v, 0, bench.h, u + du, bench.v + 0.9),
  )
})

const stop = 3.23
g.pin(courtRise, 0, stop, 'tabidachi', 'view',
  '启程广场 · 启程之钟', 'Tabidachi Plaza · Departure Bell', '旅立ちの広場 旅立ちの鐘',
  '中央通道南端，地下商街梯井旁。青绿层叠玻璃间悬着初代大阪站的发车钟，两侧石凳朝向南门大楼。',
  'The original departure bell hangs between stacks of green glass at the south end of the Central Concourse. The stone benches face the South Gate Building.',
  {
    arrival: [orientedRect(courtRise, x, z + stop, 1.84, 2.36, 0)],
    aliases: ['旅立ちの広場', '旅立ちの鐘', '時鐘', '启程广场', '出发之钟', '发车钟', 'Tabidachi Plaza', 'Departure Bell'],
  })

// Sitting beside the bell is in the plaza, but is not the viewing target.
export const tabidachiApron = {
  area: { x0: x - frame.u, x1: x + frame.u, z0: z, z1: courtLip.crest, y: courtRise },
  pin: tabidachiPlan.pins[0],
}

// J-Comm's 10.57 m bay sits beyond the bell apron. Fit the columns to
// the level floor beyond the transverse aisle. Keep the entrance at
// z=61.9 clear for two metres on both sides, including the column bases.
// The two-sided poster was up Dec 7–20; the Dec 19–20 stalls were not.
export const hokurikuPanel = {
  x: -4.3, z: 64.95, yaw: 0, width: 10.5, height: 2.1, depth: 0.34, opening: 10.57,
  columns: { width: 1.63, depth: 1.54, height: 4.92 },
}
const panel = tabidachiPlan.at(hokurikuPanel)
const { columns, opening, depth, height } = hokurikuPanel
panel.block(0, 0, 0, opening, depth, 0, height + 0.04)
for (const s of [-1, 1]) {
  panel.block(0, s * (opening + columns.width) / 2, 0, columns.width, columns.depth, 0, columns.height)
}
const panelApproaches = [-1.6, 1.65]
panel.pin(0, 0, panelApproaches[0], 'tabidachiHokuriku', 'view',
  '北陆冬旅双面展板', 'Hokuriku Winter Travel Exhibit', '北陸三県 冬の観光パネル',
  '启程之钟以南的两根石柱之间。中央通道一面是冬日北陆风景，南门一面介绍北陆三县的五种美。展示至 12 月 20 日。',
  'Between the two columns south of the departure bell. The concourse side shows winter scenery; the South Gate side explores five themes across three Hokuriku prefectures. On view through December 20.',
  {
    arrival: panelApproaches.map(v => orientedRect(0, hokurikuPanel.x, hokurikuPanel.z + v, 9.58, 1.87, 0)),
    aliases: ['Japanese Beauty Hokuriku', '北陸三県', '北陆旅游', '北陸観光', '富山 石川 福井'],
  })

export const tabidachiViews = [
  ['tabidachi-north', -5.4, courtRise, 56.5, -3.21, 50.2, -0.065, 2.65],
  ['tabidachi-glass', -4.45, courtRise, 55.38, -4.52, 52.09, -0.08, 2.25],
  ['tabidachi-benches', 0.6, courtRise, 56.15, -1.23, 53.61, -0.05, 2.81],
  ['tabidachi-side', -0.9, courtRise, 55.6, -3.2, 53.33, -0.07, 2.16],
  ['tabidachi-hokuriku-concourse', -3.13, courtRise, 57.52, -4.08, hokurikuPanel.z, 0.083, 2.23],
  ['tabidachi-hokuriku-south', -1.4, 0, hokurikuPanel.z + 6, -3.85, hokurikuPanel.z, 0.052, 2.97],
] as const
