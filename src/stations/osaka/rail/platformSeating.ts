import { orientedRect, type Seat } from '../../../core/world.ts'
import { chair } from '../../../kit/seating.ts'
import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { platformBenches } from './platformAmenitiesLayout.ts'
import { platformFixtures } from './railProfiles.ts'

export const benchRows = [0.324, 1.212] as const
export const benchHalf = 0.21
export const benchHeight = 0.478
export const columnRows = [0.742, 1.643] as const
export const columnHalf = 0.223
export const columnHeight = 0.476
export const seatingPlan = floorplan()
export const platformSeats: Seat[] = []
export const benchStops = new Map<string, number>()

type Cluster = Site & { id: string; y: number; platform: number; column: boolean }

function addSeats(site: Cluster, index: number, count: number) {
  const { column, id, platform: n, y } = site
  const rows = column ? columnRows : benchRows
  const half = column ? columnHalf : benchHalf
  const height = column ? columnHeight : benchHeight
  const group: Seat[] = []
  for (const side of [-1, 1]) for (const [i, row] of rows.entries()) for (const d of [-1, 1]) {
    const u = side * row
    // Two cushions across each row: board from the aisle on the
    // same side, not from the far end or over another passenger.
    group.push(chair(site, id + ':' + side + ':' + i + ':' + d, y,
      u, d * half, side * Math.PI / 2, height, u, d * (column ? 1.05 : 0.94)))
  }
  platformSeats.push(...group)
  benchStops.set(id, n)
  const stand = group.at(-1)!.stand
  const pair = n === 11 ? '11' : n + '・' + (n + 1)
  const english = n === 11 ? 'Platform 11' : 'Platforms ' + n + ' & ' + (n + 1)
  const end = index === 0 ? ['西端', 'West End', '西端'] :
    index === count - 1 ? ['东端', 'East End', '東端'] : ['西起 ' + (index + 1), 'Bay ' + (index + 1), '西から' + (index + 1) + '列目']
  const kind = column ? ['柱旁座椅', 'Pillar Seats', '柱脇ベンチ'] : ['候车座椅', 'Seats', 'ベンチ']
  const label = n > 20 ? '梅北 ' : ''
  seatingPlan.at().pin(y, stand.x, stand.z, id, 'rail',
    label + pair + ' 番' + kind[0] + '（' + end[0] + '）',
    english + ' · ' + kind[1] + ' · ' + end[1],
    pair + '番のりば ' + end[2] + ' ' + kind[2],
    '沿站台纵向排列的开放座椅，位于' + pair + ' 番站台。', 'Open seating along the length of ' + english.toLowerCase() + '.',
    { arrival: group.map(({ stand: p }) => orientedRect(y, p.x, p.z, 0.89, 0.91, site.yaw)),
      aliases: [pair + '番候车区', '长椅', 'Waiting area', '待合スペース'] })
}

const clusters: Cluster[] = [
  ...platformBenches.map((b) => ({ ...b, column: false })),
  ...platformFixtures.map((p) => ({ ...p, id: 'columnSeats_' + p.number + '_' + Math.round(p.x), platform: p.number, column: true })),
]
for (const n of new Set(clusters.map((s) => s.platform))) {
  const island = clusters.filter((s) => s.platform === n).sort((a, b) => a.x - b.x)
  island.forEach((s, i) => addSeats(s, i, island.length))
}
