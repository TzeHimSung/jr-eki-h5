// npm run bake: geometry shared by the renderer, collision probes and Detour.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import pc from 'polygon-clipping'
import { ShapeUtils, Vector2 } from 'three'
import { init, exportNavMesh, NavMeshQuery } from 'recast-navigation'
import { generateTiledNavMesh } from 'recast-navigation/generators'
import {
  areas,
  levels,
  fixtures as layoutFixtures,
  obstacles,
  ramps,
  gates,
  lifts,
} from '../src/stations/osaka/layout.ts'
import { landing } from '../src/core/lift.ts'
import { cityBuildings, podiumHeight } from '../src/stations/osaka/cityGeometry.ts'
import { postBases, postObstacles, streetPosts } from '../src/stations/osaka/streetPosts.ts'
import { markedRoad, roadWidth, trafficModel } from '../src/stations/osaka/traffic.ts'
import { atriumVoid } from '../src/stations/osaka/grandLayout.ts'
import { aobaVoid, lowerVoid } from '../src/stations/osaka/greenPlaceLayout.ts'
import { artVoid } from '../src/stations/osaka/inogateLayout.ts'
import { jointWells, midoLanding } from '../src/stations/osaka/midoLandingLayout.ts'
import { linksVoid } from '../src/stations/osaka/linksLayout.ts'
import { exposedEdges, floorLookup } from '../src/stations/osaka/exposedEdges.ts'
import { landingEdges, platformEdges } from '../src/stations/osaka/flightEdges.ts'
import { entCut, entWallID, herbisRoad } from '../src/stations/osaka/herbisLayout.ts'
import { u3Apron } from '../src/stations/osaka/marubiruLayout.ts'
import { crownRadius, diamorCircle, plazaCover } from '../src/stations/osaka/undergroundLayout.ts'
import { diamorGalleryWells } from '../src/stations/osaka/diamorEastLayout.ts'
import { westDoorFrames } from '../src/stations/osaka/westLayout.ts'
import { platforms } from '../src/stations/osaka/rail.ts'
import {
  wallBounds,
  rampPoint,
  contains,
  onRamp,
  localPoint,
  orientedRect,
  underpassHeight,
  beltLanding,
  beltDirections,
} from '../src/core/world.ts'

const { surfaces: osm } = JSON.parse(readFileSync('public/walkways.json', 'utf8'))
const data = JSON.parse(readFileSync('public/street.json', 'utf8'))
const { landscape, street, crosswalks } = data
const posts = postBases(streetPosts(data, trafficModel(data).lanes))
const fixtures = [...layoutFixtures, ...postObstacles(posts)]
writeFileSync('src/stations/osaka/postBases.json', JSON.stringify(posts))
const lakes = landscape.filter((a) =>
  ['w1576682310', 'w1576682327', 'w1313936495', 'w569366266', 'w501012850'].includes(a.id),
)
const parks = landscape.filter((a) => ['w1147393995', 'w1147393981', 'w385292810'].includes(a.id))
// The opening under the Sky Building is measured between its two real
// tower bases. A projected roof outline would close the whole courtyard.
const city = JSON.parse(readFileSync('public/umeda.json', 'utf8'))
const lod1 = JSON.parse(readFileSync('public/osaka.json', 'utf8'))
const envelopes = []
for (const b of cityBuildings(city.buildings, lod1)) {
  const base = podiumHeight(b)
  if (b.id.startsWith('bldg_9dcffdb5') || Math.hypot(...b.center) > 760 || base === Infinity) continue
  const top = Math.max(...b.faces.flat().map((p) => p[1]))
  if (top < 0.3 || b.footprint.length < 3) continue
  envelopes.push([base, top, b.footprint, b.id])
  if (b.id.startsWith(entWallID)) {
    const lower = pc.difference([b.footprint], [entCut])
    if (lower.length !== 1 || lower[0].length !== 1)
      throw Error('Check the HERBIS recess against the source outline')
    envelopes.push([0, base, lower[0][0].slice(0, -1), 'herbis-street'])
  }
}
fixtures.push(...westDoorFrames(envelopes.map(([, , ring, id]) => ({ ring, id }))))
writeFileSync('src/stations/osaka/envelopes.json', JSON.stringify(envelopes))
const surfaces = [],
  ceiling = []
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
function ribbon(points, width, pad) {
  const pieces = []
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [X, Z] = points[i]
    const length = Math.hypot(x - X, z - Z)
    if (length < 0.01) continue
    pieces.push(
      box(orientedRect(0, (x + X) / 2, (z + Z) / 2, width, length + 2 * pad, Math.atan2(X - x, Z - z))),
    )
  }
  return pieces
}
// Seal the spaces between the 1F panels, except for the two M2 rooms
// and their shafts. Do not seal the vertical path beside a second belt.
const paidEast = areas.find((a) => a.paid && a.y === 0 && a.x0 === 53)
const eastApertures = ramps.filter((r) => r.platform && r.from.x > 53 && r.from.y < 6)
const hatch = pc.difference(
  box({ ...paidEast, x1: 120 }),
  ...midoLanding.areas.map(box),
  ...eastApertures.map((r) => opening(r)),
  ...jointWells.map(box),
)
writeFileSync('src/stations/osaka/midoCeiling.json', JSON.stringify(hatch))
const roads = union([
  [u3Apron],
  ...street.filter(markedRoad).flatMap((a) => ribbon(a.points, roadWidth(a), 0.28)),
])
const walks = union(crosswalks.flatMap((a) => ribbon(a.points, Math.max(a.width, 4.2), 2.65)))
const trafficSpace = pc.difference(roads, walks)
// Stroke the wall on both sides so a Recast contour simplified across a
// tile boundary still leaves the player's capsule clear of an angled corner.
function clearance(ring) {
  const bands = []
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i],
      [X, Z] = ring[(i + 1) % ring.length]
    const length = Math.hypot(X - x, Z - z)
    if (length > 0.001)
      bands.push(
        box(orientedRect(0, (x + X) / 2, (z + Z) / 2, length + 0.32, 0.32, Math.atan2(z - Z, X - x))),
      )
  }
  return bands
}
function strip(input, y, style) {
  // Independent paving cuts can otherwise leave a microscopic seam when
  // two rotated areas on the same storey are united for navigation.
  const poly = input.map((r) => r.map((p) => p.map((v) => Math.round(v * 10000) / 10000)))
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
  for (const well of jointWells) if (well.y === y) cuts.push(box(well))
  if (y === 6) cuts.push([atriumVoid], [lowerVoid], [artVoid])
  if (y === 12) cuts.push([aobaVoid])
  if (y === 0)
    cuts.push(
      ...lakes.map((a) => [a.points]),
      trafficSpace,
      [landscape.find((a) => a.id === 'w1316347305').points],
      [linksVoid],
      [herbisRoad],
    )
  if (y === 0 || y === 6) {
    const buildings = envelopes
      .filter(([base, h]) => base < y + 1.96 && h > y + 0.3)
      .map(([, , ring]) => [ring])
    cuts.push(union(buildings))
  }
  const floor = areas.filter((a) => a.y === y)
  const extra = osm.filter((a) => a.y === y).map((a) => a.rings)
  if (y === 0 || y === -6) {
    // A survey line ending a few cm off a station edge can leave a tiny
    // triangular void invisible to Recast's raster. Only fill such paving
    // seams *before* subtracting roads, water, buildings and stair holes.
    const paving =
      y === 0 ? [...floor.map(box), ...extra] : floor.filter((a) => a.style === 'subway').map(box)
    for (const poly of union(paving)) {
      for (const ring of poly.slice(1)) {
        const area =
          Math.abs(ring.slice(1).reduce((sum, [x, z], i) => sum + x * ring[i][1] - z * ring[i][0], 0)) / 2
        if (area < 0.8) floor.push({ ring, style: y === 0 ? 'sidewalk' : 'subway' })
      }
    }
  }
  if (y === 0) {
    // Paint the crosswalk before the adjoining sidewalk/hall areas, so
    // it keeps its asphalt finish even where the two source layers overlap.
    const crossings = pc.intersection(roads, walks)
    covered.push(crossings)
    for (const poly of pc.difference(crossings, ...cuts)) surfaces.push(strip(poly, 0, 'cross'))
  }
  if (y === 0) floor.push(...parks.map((a) => ({ ring: a.points, style: 'park' })))
  for (const style of new Set(floor.map((a) => a.style))) {
    const polys = union(floor.filter((a) => a.style === style).map(box))
    // A flight up from B2 cuts the floor of B1, not its ceiling.
    if (y === -6 && style === 'subway') ceiling.push(...pc.difference(polys, ...covered))
    const rest = pc.difference(polys, ...covered, ...cuts)
    covered.push(polys)
    for (const poly of rest) surfaces.push(strip(poly, y, style))
  }
  if (y === -6) ceiling.push(...pc.difference(extra, ...covered))
  for (const poly of pc.difference(extra, ...covered, ...cuts)) {
    surfaces.push(strip(poly, y, y === 6 ? 'footbridge' : y === 0 ? 'sidewalk' : 'subway'))
  }
}
writeFileSync('src/stations/osaka/floors.json', JSON.stringify(surfaces))
const stairWells = ramps
  .filter((r) => r.from.y === -6)
  .map((r) => opening(r, -0.74, r.length + 0.35, r.w + 0.24))
const cellar = [landscape.find((a) => a.id === 'w501012850').points]
writeFileSync(
  'src/stations/osaka/soffits.json',
  JSON.stringify(
    pc.difference(union([...ceiling, [plazaCover]]), [diamorCircle(crownRadius)], ...diamorGalleryWells.map((w) => [w]), ...stairWells, cellar, [
      linksVoid,
    ]),
  ),
)

// The secondary road survey and the subgrade plane sit just beneath 1F.
// A hole in the paving alone still leaves both cutting across an escalator.
const apertures = union([
  cellar,
  [linksVoid],
  ...ramps.filter((r) => r.to.y === 0).map((r) => opening(r, -0.05, r.length + 0.05, r.w + 0.03)),
])
const ground = pc.difference(
  [
    [
      [-1500, -1500],
      [1500, -1500],
      [1500, 1500],
      [-1500, 1500],
    ],
  ],
  apertures,
)
const clipped = {}
for (const [i, outline] of city.roads.entries()) {
  if (!pc.intersection([outline], apertures).length) continue
  clipped[i] = pc.difference([outline], apertures)
}
writeFileSync('src/stations/osaka/subgrade.json', JSON.stringify({ ground, clipped }))
// Carve the exposed wall faces before Recast erodes the walkable region.
// Derive them from this bake, never from a previously generated floor file.
const pavingAt = floorLookup(surfaces, levels)
const surfaceAt = (x, y, z) => pavingAt(levels.indexOf(y), x, z)
const edges = exposedEdges(surfaces, ramps, surfaceAt)
const landings = landingEdges(ramps, surfaceAt)
const galleryRims = exposedEdges(surfaces, ramps, surfaceAt, 'rims')
// At a sharp kerb Recast can rasterize either side of a sub-cell
// gap as a single path. Keep the navmesh inboard of the paving itself.
const kerbs = exposedEdges(surfaces, ramps, surfaceAt, 'street')
const borders = [...edges, ...galleryRims, ...kerbs, ...landings.top, ...platformEdges(platforms, ramps)].map(
  wallBounds,
)
await init()
const walls = new Map()
for (const y of [0, 6]) {
  const paths = surfaces.filter((s) => s.y === y)
  const strokes = []
  for (const [base, h, ring] of envelopes) {
    if (base >= y + 1.96 || h <= y + 0.3) continue
    const xs = ring.map(([x]) => x),
      zs = ring.map(([, z]) => z)
    const x0 = Math.min(...xs) - 0.25,
      x1 = Math.max(...xs) + 0.25,
      z0 = Math.min(...zs) - 0.25,
      z1 = Math.max(...zs) + 0.25
    if (paths.some((a) => a.x0 < x1 && a.z0 < z1 && a.x1 > x0 && a.z1 > z0)) strokes.push(...clearance(ring))
  }
  walls.set(y, union(strokes))
}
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
    const blocks = [...obstacles, ...fixtures, ...borders, ...(publicOnly ? areas.filter((a) => a.paid) : [])]
      .filter((a) => a.y === y)
      .map((a) => {
        if (a.ring) {
          const [[x, z], [X, Z], [u, v]] = a.ring
          // Canopy feet, rotated shops and shoreline cheeks are not all
          // rectangles. Buffer the real contour, including a sharp prow.
          if (a.ring.length !== 4 || Math.abs((X - x) * (u - X) + (Z - z) * (v - Z)) > 0.001)
            return pc.union(box(a), ...clearance(a.ring))
          const w = Math.hypot(X - x, Z - z),
            d = Math.hypot(u - X, v - Z)
          const pad = Math.max(w, d) < 0.8 ? 0.39 : 0.23
          return box(orientedRect(y, (x + u) / 2, (z + v) / 2, w + pad, d + pad, Math.atan2(z - Z, X - x)))
        }
        // Recast's cells can trim the corner of a small newel.
        // Leave the same margin as for a rotated post.
        const pad = Math.max(a.x1 - a.x0, a.z1 - a.z0) < 0.8 ? 0.195 : 0.115
        return box({ x0: a.x0 - pad, z0: a.z0 - pad, x1: a.x1 + pad, z1: a.z1 + pad })
      })
    if (walls.has(y)) blocks.push(walls.get(y))
    for (const r of ramps) {
      if (r.from.y !== y && r.to.y !== y) continue
      // A ramp is a hole upstairs but only a low overhang downstairs.
      // Keep headroom plus a raster cell under the inclined slab.
      const fraction = r.to.y === y ? 1 : Math.min(1, (underpassHeight + 0.16) / (r.to.y - r.from.y))
      blocks.push(opening(r, 0, r.length * fraction, r.w + 0.4))
    }
    const polys = surfaces.filter((s) => s.y === y).map((s) => s.rings)
    const pavement = union(polys)
    // Keep a funnel corner off the needle-shaped gaps where diagonal
    // underpasses and bridges meet. A positive turn faces a void.
    if (y === -6 || y === 6 || y === 0)
      for (const poly of pavement)
        for (const ring of poly) {
          const guard = (x, z) => {
            if (!ramps.some((r) => (r.from.y === y || r.to.y === y) && onRamp(r, x, z, 0.68)))
              blocks.push(box({ x0: x - 0.31, x1: x + 0.31, z0: z - 0.31, z1: z + 0.31 }))
          }
          for (let i = 0; i < ring.length - 1; i++) {
            const [x, z] = ring[i],
              [a, b] = ring[i === 0 ? ring.length - 2 : i - 1],
              [u, v] = ring[i + 1]
            const cross = (a - x) * (v - z) - (b - z) * (u - x)
            const dot = (a - x) * (u - x) + (b - z) * (v - z)
            const incoming = Math.hypot(a - x, b - z),
              outgoing = Math.hypot(u - x, v - z)
            if (cross <= 0 || dot <= (y === 0 ? 0.943 : 0.87) * incoming * outgoing) continue
            guard(x, z)
            // A submillimetre seam between independently rounded outlines
            // can move the actual corner to the other end of a doubled edge.
            if (y === 6 && dot > 0.999999 * incoming * outgoing)
              incoming < outgoing ? guard(a, b) : guard(u, v)
          }
        }
    // The north park footways meet at very oblique angles. Retain the
    // narrow notches between them despite Recast's 16 cm voxel grid.
    if (y === 0)
      for (const poly of pavement)
        for (const hole of poly.slice(1)) {
          const north = clearance(hole).filter(([edge]) =>
            edge.every(
              ([x, z]) =>
                z < -320 &&
                z > -512 &&
                x < -41 &&
                x > -250 &&
                !ramps.some((r) => r.from.y === 0 && onRamp(r, x, z, 0.68)),
            ),
          )
          blocks.push(...north)
        }
    // Keep opposing padded shopfronts that share a jamb coincident.
    // A half-turn introduces ulp-sized edges into the clipping sweep.
    for (const block of blocks) {
      if (typeof block[0]?.[0]?.[0] !== 'number') continue
      for (const ring of block)
        for (const point of ring) for (let i = 0; i < 2; i++) point[i] = Math.round(point[i] * 1e5) / 1e5
    }
    for (const poly of pc.difference(pavement, ...blocks)) {
      const rings = poly.map((r) => r.slice(0, -1).map(([x, z]) => new Vector2(x, z)))
      const start = pos.length / 3
      const faces = ShapeUtils.triangulateShape(rings[0], rings.slice(1))
      for (const { x, y: z } of rings.flat()) pos.push(x, y, z)
      for (const [a, b, c] of faces) triangle(start + a, start + b, start + c)
    }
  }
  const offMeshConnections = []
  for (const lift of lifts) {
    const inside = lift.levels.map((y) => {
      const p = landing(lift, y)
      return areas.some((a) => a.paid && a.y === y && contains(a, p.x, p.z))
    })
    if (inside.some((paid) => paid !== inside[0])) throw Error('Lift crosses fare boundary: ' + lift.name.en)
    if (publicOnly && inside[0]) continue
    // Assign a single uniform area class per lift bank so all-pairs off-mesh
    // edges in the same shaft always satisfy the triangle inequality (preventing
    // Detour from routing a 1-floor trip via 2–3 zigzag rides in the same shaft).
    const besideEscalator =
      inside[0] ||
      lift.levels.some((from, i) =>
        lift.levels.slice(i + 1).some((to) => {
          const a = landing(lift, from)
          return ramps.some(
            (r) =>
              r.moving &&
              ((r.from.y === from && r.to.y === to) || (r.from.y === to && r.to.y === from)) &&
              Math.hypot(r.from.x - a.x, r.from.z - a.z) < 35,
          )
        }),
      )
    for (const [i, from] of lift.levels.entries())
      for (const to of lift.levels.slice(i + 1)) {
        const a = landing(lift, from),
          b = landing(lift, to)
        offMeshConnections.push({
          startPosition: a,
          endPosition: b,
          radius: 0.48,
          bidirectional: true,
          area: besideEscalator ? 4 : 0,
        })
      }
  }
  for (const r of ramps) {
    if (publicOnly && areas.some((a) => a.paid && a.y === r.from.y && contains(a, r.from.x, r.from.z, 0.01)))
      continue
    if (r.paired || r.direction) {
      for (const d of beltDirections(r))
        offMeshConnections.push({
          startPosition: beltLanding(r, d, false),
          endPosition: beltLanding(r, d, true),
          radius: 0.47,
          bidirectional: false,
          area: 3,
        })
      continue
    }
    const n = pos.length / 3
    // Keep bidirectional guidance on the fixed stair between the belts;
    // the outer two lanes remain available for manual escalator rides.
    const half = r.moving ? r.w / 2 - 0.05 : r.w - 0.22
    for (const d of [0, r.length])
      for (const w of [-half, half]) {
        const p = rampPoint(r, d, w)
        pos.push(p.x, p.y, p.z)
      }
    triangle(n, n + 1, n + 2)
    triangle(n + 1, n + 2, n + 3)
  }
  const result = generateTiledNavMesh(pos, idx, {
    offMeshConnections,
    cs: 0.12,
    ch: 0.05,
    tileSize: 336,
    walkableSlopeAngle: 38,
    walkableHeight: 37,
    walkableClimb: 5,
    walkableRadius: 3,
    maxSimplificationError: 1.05,
    maxEdgeLen: 100,
    minRegionArea: 4,
    mergeRegionArea: 16,
  })
  if (!result.success) throw Error(result.error)
  const query = new NavMeshQuery(result.navMesh)
  for (const r of ramps) {
    if (
      r.paired ||
      r.direction ||
      (publicOnly && areas.some((a) => a.paid && a.y === r.from.y && contains(a, r.from.x, r.from.z, 0.01)))
    )
      continue
    // Tag intermediate tread polygons only. A neighboring flat landing
    // or a transfer crossing above the well must keep its ordinary cost.
    for (const t of [0.19, 0.37, 0.63, 0.81]) {
      const p = rampPoint(r, t * r.length)
      const nearest = query.findNearestPoly(p, { halfExtents: { x: 0.15, y: 0.24, z: 0.15 } })
      if (nearest.nearestRef && Math.abs(nearest.nearestPoint.y - p.y) < 0.24)
        result.navMesh.setPolyArea(nearest.nearestRef, 2)
    }
  }
  if (!publicOnly) {
    for (const gate of gates) {
      const polyRefs = new Set()
      for (let i = -4; i < 4; i++) {
        const [x, z] = localPoint(gate.x, gate.z, gate.yaw, 0, (i + 0.5) * 1.62)
        for (const ref of query.queryPolygons({ x, y: gate.y, z }, { x: 0.13, y: 0.25, z: 0.13 }).polyRefs)
          polyRefs.add(ref)
      }
      if (!polyRefs.size) throw Error('Missing gate ' + gate.name)
      for (const ref of polyRefs) result.navMesh.setPolyArea(ref, 1)
    }
  }
  query.destroy()
  const bytes = exportNavMesh(result.navMesh)
  const name = publicOnly ? 'public' : 'station'
  console.log(name, pos.length / 3, 'vertices', idx.length / 3, 'triangles', bytes.length, 'bytes')
  writeFileSync('public/' + name + '.nav', gzipSync(bytes))
  result.navMesh.destroy()
}
bake(false)
bake(true)
