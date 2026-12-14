// npm run bake: geometry shared by the renderer, collision probes and Detour.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import pc from 'polygon-clipping'
import { ShapeUtils, Vector2 } from 'three'
import { init, exportNavMesh, NavMeshQuery } from 'recast-navigation'
import { generateTiledNavMesh } from 'recast-navigation/generators'
import { areas, levels, fixtures, obstacles, ramps, gates } from '../src/stations/osaka/layout.ts'
import { rampPoint } from '../src/core/world.ts'

const { surfaces: osm } = JSON.parse(readFileSync('public/walkways.json', 'utf8'))
const surfaces = []
function box(a) {
  return [
    a.ring ?? [
      [a.x0, a.z0],
      [a.x1, a.z0],
      [a.x1, a.z1],
      [a.x0, a.z1],
    ],
  ]
}
function opening(r, a = 0, b = r.length, w = r.w) {
  return [
    [
      [a, -w],
      [a, w],
      [b, w],
      [b, -w],
    ].map(([u, v]) => {
      const { x, z } = rampPoint(r, u, v)
      return [x, z]
    }),
  ]
}
function union(polys) {
  return polys.length ? pc.union(...polys) : []
}
function strip(poly, y, style) {
  const xs = poly[0].map((p) => p[0]),
    zs = poly[0].map((p) => p[1])
  return {
    y,
    style,
    rings: poly,
    x0: Math.min(...xs),
    x1: Math.max(...xs),
    z0: Math.min(...zs),
    z1: Math.max(...zs),
  }
}
for (const y of levels) {
  const covered = []
  const cuts = ramps.filter((r) => r.to.y === y).map((r) => opening(r))
  const floor = areas.filter((a) => a.y === y)
  for (const style of new Set(floor.map((a) => a.style))) {
    const polys = union(floor.filter((a) => a.style === style).map(box))
    const rest = pc.difference(polys, ...covered, ...cuts)
    covered.push(polys)
    for (const poly of rest) surfaces.push(strip(poly, y, style))
  }
  const extra = osm.filter((a) => a.y === y).map((a) => a.rings)
  for (const poly of pc.difference(extra, ...covered, ...cuts)) {
    surfaces.push(strip(poly, y, y === 6 ? 'footbridge' : y === 0 ? 'sidewalk' : 'subway'))
  }
}
writeFileSync('src/stations/osaka/floors.json', JSON.stringify(surfaces))
await init()
function bake(publicOnly) {
  const pos = [],
    idx = []
  function triangle(a, b, c) {
    if (
      (pos[b * 3] - pos[a * 3]) * (pos[c * 3 + 2] - pos[a * 3 + 2]) >
      (pos[c * 3] - pos[a * 3]) * (pos[b * 3 + 2] - pos[a * 3 + 2])
    )
      idx.push(c, b, a)
    else idx.push(a, b, c)
  }
  for (const y of levels) {
    const blocks = [...obstacles, ...fixtures, ...(publicOnly ? areas.filter((a) => a.paid) : [])]
      .filter((a) => a.y === y)
      .map((a) => box({ x0: a.x0 - 0.115, z0: a.z0 - 0.115, x1: a.x1 + 0.115, z1: a.z1 + 0.115 }))
    for (const r of ramps) if (r.from.y === y || r.to.y === y) blocks.push(opening(r, 0, r.length, r.w + 0.4))
    const polys = surfaces.filter((s) => s.y === y).map((s) => s.rings)
    for (const poly of pc.difference(union(polys), ...blocks)) {
      const rings = poly.map((r) => r.slice(0, -1).map(([x, z]) => new Vector2(x, z)))
      const start = pos.length / 3
      const faces = ShapeUtils.triangulateShape(rings[0], rings.slice(1))
      for (const { x, y: z } of rings.flat()) pos.push(x, y, z)
      for (const [a, b, c] of faces) triangle(start + a, start + b, start + c)
    }
  }
  for (const r of ramps) {
    const n = pos.length / 3
    for (const d of [0, r.length])
      for (const w of [-r.w + 0.22, r.w - 0.22]) {
        const p = rampPoint(r, d, w)
        pos.push(p.x, p.y, p.z)
      }
    triangle(n, n + 1, n + 2)
    triangle(n + 1, n + 2, n + 3)
  }
  const result = generateTiledNavMesh(pos, idx, {
    cs: 0.16,
    ch: 0.05,
    tileSize: 256,
    walkableSlopeAngle: 38,
    walkableHeight: 37,
    walkableClimb: 5,
    walkableRadius: 2,
    maxSimplificationError: 1.05,
    maxEdgeLen: 100,
    minRegionArea: 4,
    mergeRegionArea: 16,
  })
  if (!result.success) throw Error(result.error)
  if (!publicOnly) {
    const query = new NavMeshQuery(result.navMesh)
    for (const gate of gates) {
      const { polyRefs } = query.queryPolygons(gate, {
        x: gate.south ? 6.35 : 0.12,
        y: 0.25,
        z: gate.south ? 0.12 : 6.35,
      })
      if (!polyRefs.length) throw Error('Missing gate ' + gate.name)
      for (const ref of polyRefs) result.navMesh.setPolyArea(ref, 1)
    }
    query.destroy()
  }
  const bytes = exportNavMesh(result.navMesh)
  const name = publicOnly ? 'public' : 'station'
  console.log(name, pos.length / 3, 'vertices', idx.length / 3, 'triangles', bytes.length, 'bytes')
  writeFileSync('public/' + name + '.nav', gzipSync(bytes))
  result.navMesh.destroy()
}
bake(false)
bake(true)
