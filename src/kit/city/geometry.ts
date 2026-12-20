import { Vector2, ShapeUtils } from 'three'
import type { Point } from '../../core/world.ts'
import type { Building, CityFilter, CityProfile, CitySource, V3 } from './types.ts'

type Corner = { x: number; y: number; z: number; u: number; v: number; distance: number }

// Clip triangles, not vertices. A podium intersection must not smear a facade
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

const replacementCache = new WeakMap<readonly (readonly [string, number])[], Map<string, number>>()
function replacementMap(entries: readonly (readonly [string, number])[]) {
  let map = replacementCache.get(entries)
  if (!map) {
    map = new Map(entries)
    replacementCache.set(entries, map)
  }
  return map
}

export function podiumHeight(b: Building, filter: CityFilter) {
  return replacementMap(filter.replacement).get(b.id.slice(5, 13)) ?? 0
}

export function surveyExterior(b: Building, filter: CityFilter) {
  if (filter.excludeExteriorPrefixes?.some((prefix) => b.id.startsWith(prefix))) return false
  return Number.isFinite(podiumHeight(b, filter))
}

export function atlasNames({ city }: CitySource, filter: CityFilter) {
  return new Set(city.buildings.filter((b) => surveyExterior(b, filter)).flatMap((b) => (b.texture ? [b.texture] : [])))
}

export function* cityBuildings(
  buildings: Building[],
  far: [number, Point[]][],
  profile: Pick<
    CityProfile,
    'rebuilt' | 'farTransform' | 'farMaxDistance' | 'farMidDistance' | 'farMinHeightSlope'
  >,
): Generator<Building> {
  const rebuilt = new Set(profile.rebuilt)
  const [m00, m01, m10, m11, tx, ty] = profile.farTransform
  const maxD = profile.farMaxDistance ?? 1280
  const midD = profile.farMidDistance ?? 725
  const slope = profile.farMinHeightSlope ?? 0.046
  const detailed = new Set<string>()
  for (const b of buildings) {
    const [x, z] = b.center.map(Math.round)
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) detailed.add(x + dx + ':' + (z + dz))
    yield b
  }
  for (const [h, outline] of far) {
    const ring = outline.map(([a, b]) => [a * m00 + b * m01 + tx, a * m10 + b * m11 + ty] as Point)
    const xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1])
    const x = (Math.min(...xs) + Math.max(...xs)) / 2,
      z = (Math.min(...zs) + Math.max(...zs)) / 2
    const d = Math.hypot(x, z),
      key = Math.round(x) + ':' + Math.round(z)
    if (d > maxD || (d > midD && h < d * slope) || detailed.has(key) || rebuilt.has(key)) continue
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
