import { Vector2, ShapeUtils } from 'three'
import type { Point } from '../../core/world.ts'

export type V3 = [number, number, number]
export type Building = {
  id: string
  center: [number, number]
  faces: V3[][]
  footprint: [number, number][]
  holes?: Record<number, V3[][]>
  texture?: string
  uv?: Record<number, number[]>
  elevation?: number
}
type Corner = { x: number; y: number; z: number; u: number; v: number; distance: number }

// Clip triangles, not vertices. A podium intersection must not smear a façade
// atlas or fill the atrium inside a polygon with a second boundary.
function above(points: Corner[], indices: number[], base: number) {
  const result: Corner[] = [],
    faces: number[] = []
  for (let i = 0; i < indices.length; i += 3) {
    const start = result.length
    for (let j = 0; j < 3; j++) {
      const a = points[indices[i + j]],
        b = points[indices[i + ((j + 1) % 3)]]
      if (a.y >= base) result.push(a)
      if (a.y < base !== b.y < base) {
        const t = (base - a.y) / (b.y - a.y)
        result.push({
          x: a.x + (b.x - a.x) * t,
          y: base,
          z: a.z + (b.z - a.z) * t,
          distance: a.distance + (b.distance - a.distance) * t,
          u: a.u + (b.u - a.u) * t,
          v: a.v + (b.v - a.v) * t,
        })
      }
    }
    for (let j = start + 2; j < result.length; j++) faces.push(start, j - 1, j)
  }
  return { points: result, indices: faces }
}
export function triangulate(outer: V3[], holes: V3[][] = [], uv?: number[], base = -Infinity) {
  let nx = 0,
    ny = 0,
    nz = 0
  for (let i = 0; i < outer.length; i++) {
    const [x, y, z] = outer[i],
      [X, Y, Z] = outer[(i + 1) % outer.length]
    nx += (y - Y) * (z + Z)
    ny += (z - Z) * (x + X)
    nz += (x - X) * (y + Y)
  }
  const norm = Math.hypot(nx, ny, nz),
    flat = Math.abs(ny) > 0.65 * norm
  if (norm < 0.0001) return { points: [], indices: [], flat }
  const width = Math.hypot(nx, nz)
  const points: Corner[] = []
  let low = Infinity
  // ShapeUtils drops closed-ring endpoints. Drop them before building the
  // attribute buffer too, or every following hole is off by one vertex.
  let cursor = 0
  const rings = [outer, ...holes].map((ring) => {
    const source = cursor
    cursor += ring.length
    const end = ring.at(-1)
    const outline = end && ring[0].every((v, k) => v === end[k]) ? ring.slice(0, -1) : ring
    return outline.map(([x, y, z], k) => {
      const i = (source + k) * 2
      const along = flat ? x : (nz * x - nx * z) / width
      const rise = flat ? z : y
      points.push({ x, y, z, distance: along, u: uv?.[i] ?? along, v: uv?.[i + 1] ?? rise })
      low = Math.min(low, y)
      return new Vector2(along, rise)
    })
  })
  const indices = ShapeUtils.triangulateShape(rings[0], rings.slice(1)).flat()
  return { ...(low < base ? above(points, indices, base) : { points, indices }), flat }
}

// These sites have a replacement public ground floor or an entirely
// rebuilt structure. Reference by source ID, never by a rectangular skyline cut.
const replacement = new Map<string, number>([
  ['a7a0f325', Infinity],
  ['bfee20ad', 118.6], // Osaka Station complex
  ['4ff4bbe2', Infinity],
  ['6d5d980e', Infinity], // HEP FIVE and NAVIO
  ['f8b8a131', Infinity],
  ['68bfef04', Infinity],
  ['06cc29f0', Infinity], // old rail sheds
  // Additional viaduct roofs, platform awnings and rebuilt lift shafts.
  ...[
    '0333e8ae',
    '025e05ac',
    '590f3fb0',
    '92fb0d68',
    '4f3b15b4',
    'd2f03148',
    'a20c2e35',
    '80581316',
    '9090a7c8',
    '61c1c0d8',
    '2dfd5f78',
    '8468d1fb',
    'ec40039c',
    'f6737a9a',
    '2653e387',
  ].map((id): [string, number] => [id, Infinity]),
  ['9ac475c9', Infinity],
  ['5e4d976a', Infinity], // Shibata worksite: former Osaka New Hankyu Hotel
  ['2661cf17', Infinity],
  ['000ffa86', Infinity], // old Marubiru, now under reconstruction
  ['f440ed45', Infinity], // previous postal site beneath JP Tower
  ['7db6a1f4', 5.64], // HERBIS bus hall and waiting room below the public terrace
  ['947f6fc4', 30],
  ['99632e72', 35.2], // shopping galleries below office towers
  ['30063c01', 53],
  ['4fbf020a', 22.77],
  ['8e4695fb', 18],
  ['d3da7c2c', Infinity],
  ['1f884dc6', 64.25],
  ['765a3b67', 183.4],
  ['8fc8508b', 10],
  ['e62a7423', 10],
  ['d0fa55a3', Infinity],
  ['060497ae', Infinity],
  ['5d13efbc', Infinity],
  ['48c93b52', Infinity],
  ['a18409c2', Infinity], // spanned above the sunken garden, not solid walls
  ['2ed9445d', 12],
  ['f0c33738', 12],
  ['e5c9ed82', 12], // Grand Green retail podiums
])
export function podiumHeight(b: Building) {
  return replacement.get(b.id.slice(5, 13)) ?? 0
}

// The North Residence was still going up at the time of the scan. Retain
// its entire measured outline for movement but not the unfinished skin.
export function surveyExterior(b: Building) {
  return !b.id.startsWith('bldg_8b67f865') && Number.isFinite(podiumHeight(b))
}

// The fallback survey has no source IDs. Its measured centroids identify
// individual canopy, lift, rail yard and post office shells superseded by
// the navigable structures. Do not suppress the whole surrounding block.
const rebuilt = new Set([
  '0:0',
  '174:-59', // Midosuji north: projecting first-floor canopy over the bus walk
  '161:-51', // folded bookshop / Episode corner
  '144:-205',
  '-227:152', // 6-71 public lift between Garden Avenue, the bus stops and the upper terrace
  '-274:3',
  '-250:5',
  '-284:4',
  '-41:53',
  '35:53',
  '2:55',
  '-134:-66',
  '144:18',
  '155:2',
  '177:-32',
  '138:-37',
  '123:-36',
  '148:-37',
  '152:17',
  '-185:87',
  '-268:78',
  '-80:85',
  '67:60',
  '-82:61',
  '-76:61',
  '126:125',
  '149:60',
  '8:-144',
  '-70:-127',
  '-170:-123',
  '34:-132',
  '28:-128',
  '16:-128',
  '34:-124',
  '125:-143',
  '53:-290',
  '-206:-281',
  '-170:-393',
  '-136:-365',
  '-166:-407',
  '-153:-382',
  '-285:-493',
  '-289:-488',
  '139:227',
  '118:178',
  '51:211',
  '145:300',
  '108:213',
  '277:-198',
  '250:-97',
  '245:-115',
  '237:-59',
  '269:27',
  '-311:47',
])
export function* cityBuildings(buildings: Building[], far: [number, Point[]][]): Generator<Building> {
  const detailed = new Set<string>()
  for (const b of buildings) {
    const [x, z] = b.center.map(Math.round)
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) detailed.add(x + dx + ':' + (z + dz))
    yield b
  }
  for (const [h, outline] of far) {
    const ring = outline.map(([a, b]) => [a * 0.853 - b * 0.523 + 12, a * 0.523 + b * 0.853 - 5] as Point)
    const xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1])
    const x = (Math.min(...xs) + Math.max(...xs)) / 2,
      z = (Math.min(...zs) + Math.max(...zs)) / 2
    const d = Math.hypot(x, z),
      key = Math.round(x) + ':' + Math.round(z)
    if (d > 1280 || (d > 725 && h < d * 0.046) || detailed.has(key) || rebuilt.has(key)) continue
    const faces: V3[][] = ring.map(([a, b], i) => {
      const [u, v] = ring[(i + 1) % ring.length]
      return [
        [a, 0, b],
        [u, 0, v],
        [u, h, v],
        [a, h, b],
      ]
    })
    faces.push(ring.map(([a, b]) => [a, h, b]))
    yield { id: 'lod1_' + key, center: [x, z], footprint: ring, faces }
  }
}
