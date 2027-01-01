// Shared offline Recast/Detour navigation mesh baking primitives for all stations.
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import pc from 'polygon-clipping'
import { ShapeUtils, Vector2 } from 'three'
import { init, exportNavMesh, NavMeshQuery } from 'recast-navigation'
import { generateTiledNavMesh } from 'recast-navigation/generators'
import { landing } from '../../src/core/lift.ts'
import {
  beltDirections,
  beltLanding,
  contains,
  inNavZone,
  localPoint,
  onRamp,
  orientedRect,
  rampPoint,
  rampSections,
  runAtRise,
  ticketLanding,
  underpassHeight,
} from '../../src/core/world.ts'

export { pc }

export function box(a) {
  return [
    a.ring ?? [
      [a.x0, a.z0],
      [a.x1, a.z0],
      [a.x1, a.z1],
      [a.x0, a.z1],
    ],
  ]
}

export function opening(r, a = 0, b = r.length, w = r.w) {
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

function snapPoly(poly, scale = 1e6) {
  return poly.map((p) => p.map((ring) => ring.map(([x, z]) => [Math.round(x * scale) / scale, Math.round(z * scale) / scale])))
}

function safePairUnion(a, b) {
  try {
    return pc.union(a, b)
  } catch {
    try {
      return pc.union(b, a)
    } catch {
      return pc.union(snapPoly(a), snapPoly(b))
    }
  }
}

export function union(polys) {
  if (!polys.length) return []
  try {
    return pc.union(...polys)
  } catch {
    // Fallback to deterministic balanced binary-tree union when polygon-clipping's
    // n-ary sweep-line hits floating-point snapping degeneracy on large floor sets.
    let cur = polys.map((p) => (Array.isArray(p[0]?.[0]?.[0]) ? p : [p]))
    while (cur.length > 1) {
      const next = []
      for (let i = 0; i < cur.length; i += 2) {
        next.push(i + 1 < cur.length ? safePairUnion(cur[i], cur[i + 1]) : cur[i])
      }
      cur = next
    }
    return cur[0]
  }
}

export function ribbon(points, width, pad) {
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

// Stroke the wall on both sides so a Recast contour simplified across a
// tile boundary still leaves the player's capsule clear of an angled corner.
export function clearance(ring) {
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

export function strip(input, y, style) {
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

export async function bakeDualNavMeshes({
  assetsDir,
  levels,
  areas,
  surfaces,
  obstacles,
  fixtures,
  borders,
  ramps,
  gates,
  lifts,
  envelopes = [],
  navZones = [],
  customerRooms = [],
  extraHoleClearance,
}) {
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
            if (a.ring.length !== 4 || Math.abs((X - x) * (u - X) + (Z - z) * (v - Z)) > 0.001)
              return pc.union(box(a), ...clearance(a.ring))
            const w = Math.hypot(X - x, Z - z),
              d = Math.hypot(u - X, v - Z)
            const pad = Math.max(w, d) < 0.8 ? 0.39 : 0.23
            return box(orientedRect(y, (x + u) / 2, (z + v) / 2, w + pad, d + pad, Math.atan2(z - Z, X - x)))
          }
          const pad = Math.max(a.x1 - a.x0, a.z1 - a.z0) < 0.8 ? 0.195 : 0.115
          return box({ x0: a.x0 - pad, z0: a.z0 - pad, x1: a.x1 + pad, z1: a.z1 + pad })
        })
      if (walls.has(y)) blocks.push(walls.get(y))
      // Preserve each ticket lane as a straight crossing. Rasterising the
      // gaps alone can erase all but the wide gate after radius erosion.
      if (!publicOnly) for (const g of gates) {
        if (g.y === y && g.passages) blocks.push(box(orientedRect(y, g.x, g.z, 0.48, 2 * g.pierV, g.yaw)))
      }
      for (const r of ramps) {
        if (r.from.y !== y && r.to.y !== y) continue
        const end = r.to.y === y ? r.length : Math.min(r.length, runAtRise(r, underpassHeight + 0.16))
        blocks.push(opening(r, 0, end, r.w + 0.4))
      }
      const polys = surfaces.filter((s) => s.y === y).map((s) => s.rings)
      const pavement = union(polys)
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
              if (y === 6 && dot > 0.999999 * incoming * outgoing)
                incoming < outgoing ? guard(a, b) : guard(u, v)
            }
          }
      if (extraHoleClearance) {
        const extra = extraHoleClearance(y, pavement, ramps)
        if (extra?.length) blocks.push(...extra)
      }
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
    if (!publicOnly) for (const g of gates) {
      if (!g.passages) continue
      for (const lane of g.passages) {
        offMeshConnections.push({
          startPosition: ticketLanding(g, lane.v, -1),
          endPosition: ticketLanding(g, lane.v, 1),
          radius: 0.36,
          bidirectional: true,
          area: 1,
        })
      }
    }
    for (const lift of lifts) {
      const inside = lift.levels.map((y) => {
        const p = landing(lift, y)
        return areas.some((a) => a.paid && a.y === y && contains(a, p.x, p.z))
      })
      if (inside.some((paid) => paid !== inside[0])) throw Error('Lift crosses fare boundary: ' + lift.name.en)
      if (publicOnly && inside[0]) continue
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
      const half = r.moving ? r.w / 2 - 0.05 : r.w - 0.22
      const lanes = r.centerRail ? [[-half, -0.14], [0.14, half]] : [[-half, half]]
      for (const flight of rampSections(r)) {
        for (const lane of lanes) {
          const n = pos.length / 3
          for (const d of [0, flight.length]) {
            for (const w of lane) {
              const p = rampPoint(flight, d, w)
              pos.push(p.x, p.y, p.z)
            }
          }
          triangle(n, n + 1, n + 2)
          triangle(n + 1, n + 2, n + 3)
        }
      }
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
      const offsets = r.centerRail ? [-0.5 * r.w, 0.5 * r.w] : [0]
      for (const offset of offsets) {
        for (const t of [0.19, 0.37, 0.63, 0.81]) {
          const p = rampPoint(r, t * r.length, offset)
          const nearest = query.findNearestPoly(p, { halfExtents: { x: 0.15, y: 0.24, z: 0.15 } })
          if (nearest.nearestRef && Math.abs(nearest.nearestPoint.y - p.y) < 0.24)
            result.navMesh.setPolyArea(nearest.nearestRef, 2)
        }
      }
    }
    if (!publicOnly) {
      for (const gate of gates) {
        if (gate.passages) continue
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
    if (navZones.length || customerRooms.length) {
      const paidAreas = areas.filter((a) => a.paid)
      const isPaidPoint = (x, y, z) =>
        !publicOnly && paidAreas.some((a) => Math.abs(a.y - y) < 1.2 && contains(a, x, z, 0.35))
      const zoneForVertex = (x, y, z, paidPoint) => {
        for (const zn of navZones) {
          if (zn.publicOnly && paidPoint) continue
          if (inNavZone(zn, x, y, z, 0.35)) return zn.flag
        }
        return 0x0001
      }
      for (let i = 0; i < result.navMesh.getMaxTiles(); i++) {
        const tile = result.navMesh.getTile(i)
        const header = tile?.header?.()
        if (!header || header.polyCount() <= 0) continue
        const base = result.navMesh.getPolyRefBase(tile)
        const offBase = header.offMeshBase()
        for (let j = 0; j < header.polyCount(); j++) {
          const poly = tile.polys(j)
          const vc = poly.vertCount()
          let flag = 0x0001
          if (j >= offBase) {
            const v0 = poly.verts(0) * 3,
              v1 = poly.verts(1) * 3
            const x0 = tile.verts(v0),
              y0 = tile.verts(v0 + 1),
              z0 = tile.verts(v0 + 2)
            const x1 = tile.verts(v1),
              y1 = tile.verts(v1 + 1),
              z1 = tile.verts(v1 + 2)
            const f0 = zoneForVertex(x0, y0, z0, isPaidPoint(x0, y0, z0))
            const f1 = zoneForVertex(x1, y1, z1, isPaidPoint(x1, y1, z1))
            const nonBase = (f0 | f1) & ~0x0001
            flag = nonBase || 0x0001
          } else {
            let cx = 0,
              cy = 0,
              cz = 0
            for (let k = 0; k < vc; k++) {
              const vi = poly.verts(k) * 3
              cx += tile.verts(vi)
              cy += tile.verts(vi + 1)
              cz += tile.verts(vi + 2)
            }
            const paidPoint = isPaidPoint(cx / vc, cy / vc, cz / vc)
            // A second customer entrance is not a through street. Give
            // the concourse preference without blocking either doorway.
            if (customerRooms.some((a) =>
              Math.abs(a.y - cy/vc) < 0.25 && contains(a, cx/vc, cz/vc)))
              result.navMesh.setPolyArea(base+j, 5)
            let common = null
            for (let k = 0; k < vc; k++) {
              const vi = poly.verts(k) * 3
              const fk = zoneForVertex(tile.verts(vi), tile.verts(vi + 1), tile.verts(vi + 2), paidPoint)
              if (common === null) common = fk
              else if (common !== fk) {
                common = 0x0001
                break
              }
            }
            flag = common ?? 0x0001
          }
          result.navMesh.setPolyFlags(base + j, flag)
        }
      }
    }
    query.destroy()
    const bytes = exportNavMesh(result.navMesh)
    const name = publicOnly ? 'public' : 'station'
    console.log(name, pos.length / 3, 'vertices', idx.length / 3, 'triangles', bytes.length, 'bytes')
    writeFileSync(`${assetsDir}/${name}.nav`, gzipSync(bytes))
    result.navMesh.destroy()
  }
  bake(false)
  bake(true)
}
