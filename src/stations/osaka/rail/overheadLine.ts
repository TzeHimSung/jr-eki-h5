import * as T from 'three'
import { Batch, steel } from '../../../core/art.ts'
import { contactHeight, nearestOnTrack, trackAt, tracks, type Track } from './rail.ts'
import { sectionAtX, viaductWidth } from './railSurfaces.ts'

const iron = 0x50585a
const wire = 0x403934
const copper = 0x7c5440
const enamel = 0xabb6b9
const graphite = 0x282c30
const porcelain = 0xcecebb
const west = Array.from({ length: 13 }, (_, i) => -580 + 32 * i)
const east = Array.from({ length: 15 }, (_, i) => 124 + 32 * i)
const inStation = Array.from({ length: 11 }, (_, i) => -163 + 26 * i)

// Single source of truth for elevated gantry-mounted departure/home signal X
// coordinates (aligned 1-to-1 with approachPortals steel truss spans outside
// each island's platform limits).
export function signalPortalX(trackNumber: number, end: 'west' | 'east'): number {
  if (end === 'west') {
    if (trackNumber === 1 || trackNumber === 2 || trackNumber === 11) return -196
    if (trackNumber === 3 || trackNumber === 4) return -228
    return -260
  }
  if (trackNumber === 1 || trackNumber === 2 || trackNumber >= 9) return 124
  if (trackNumber >= 3 && trackNumber <= 6) return 156
  return 188
}

// Track-local lateral offset keeping every signal clear of catenary wires,
// adjacent paired tracks, and swept train envelopes.
export function signalLateralOffset(t: Track): number {
  return t.y < 0 ? -t.side * 1.44 : t.side * 0.92
}

function finish(b: Batch) {
  b.finish()
  for (const m of b.parent.children) m.castShadow = false
}

// The common portals are normal to the station grid. Past Chayamachi
// the Loop Line splits away and needs its own span, not a 100 m gantry.
export function approachPortals(parent: T.Group) {
  const group = new T.Group()
  group.name = 'jr-approach-portals'
  group.position.y = 6
  parent.add(group)
  const b = new Batch(group)
  function span(x: number, first: number, last: number) {
    const { north, south } = viaductWidth(x, first, last)
    const length = south - north,
      center = (north + south) / 2
    for (const z of [north + 0.128, south - 0.128]) {
      b.block(x, 2.599, z, 0.167, 7.824, 0.183, iron, steel)
      // The inner feet and the Hankyu crossing have no parapet under them.
      b.block(x, -0.807, z, 0.318, 1.773, 0.31, 0x747570)
      for (const y of [-0.064, 5.684, 6.468]) b.block(x, y, z, 0.25, 0.132, 0.236, enamel)
      b.pipe(x, 5.418, z, x, 6.419, z + Math.sign(center - z) * 1.871, 0.129, iron, steel, true)
    }
    b.block(x, 6.427, center, 0.378, 0.102, length, iron, steel)
    b.block(x, 7.041, center, 0.244, 0.081, length, 0x8b989a, steel)
    const panels = Math.ceil(length / 1.49)
    for (let j = 0; j < panels; j++) {
      const z = north + (j * length) / panels
      b.pipe(
        x,
        j % 2 ? 6.44 : 7.032,
        z,
        x,
        j % 2 ? 7.032 : 6.44,
        z + length / panels,
        0.063,
        iron,
        steel,
        true,
      )
    }
  }
  for (const x of [...west, ...east]) {
    if (x < 443) span(x, 1, 11)
    else {
      span(x, 1, 2)
      span(x, 3, 11)
    }
  }
  // Galvanized steel signal drop-frames, inspection catwalk brackets & conduit
  // risers bolted directly under the east & west signal portal gantries.
  for (const t of tracks) {
    if (t.y <= 0) continue
    for (const end of ['west', 'east'] as const) {
      const x = signalPortalX(t.number, end)
      const z = sectionAtX(t, x).z + signalLateralOffset(t)
      for (const dz of [-0.23, 0.23]) {
        b.block(x, 5.39, z + dz, 0.072, 1.96, 0.068, iron, steel)
        b.pipe(x, 5.88, z + dz, x, 6.38, z + dz * 2.75, 0.05, iron, steel, true)
      }
      for (const y of [5.68, 4.92, 4.48]) {
        b.block(x, y, z, 0.108, 0.074, 0.58, enamel, steel)
      }
      // Compact signal maintenance walkway & handrail beside the gantry lower chord.
      const walkX = x + (end === 'west' ? -0.34 : 0.34)
      b.block(walkX, 6.35, z, 0.44, 0.048, 1.16, 0x697378, steel)
      b.block(walkX + (end === 'west' ? -0.2 : 0.2), 7.38, z, 0.042, 0.042, 1.16, enamel, steel)
      for (const dz of [-0.52, 0.52]) {
        b.block(walkX + (end === 'west' ? -0.2 : 0.2), 6.88, z + dz, 0.042, 1.04, 0.042, iron, steel)
      }
      // Signal cable junction box & vertical riser conduit into the gantry truss.
      b.block(x, 6.14, z + 0.42, 0.24, 0.28, 0.18, 0x7c868b, steel)
      b.pipe(x, 5.35, z + 0.34, x, 6.14, z + 0.38, 0.042, graphite, steel)
    }
  }
  finish(b)
}

// Each shoe is perfectly horizontal even on a curved approach. Use a
// horizontal chord for the lower wire; only the messenger above it sags.
function rail(b: Batch, a: T.Vector3, c: T.Vector3, w: number, h: number, ink: number) {
  const dx = c.x - a.x,
    dz = c.z - a.z
  b.block(
    (a.x + c.x) / 2,
    a.y + h / 2,
    (a.z + c.z) / 2,
    Math.hypot(dx, dz) + 0.006,
    h,
    w,
    ink,
    undefined,
    Math.atan2(-dz, dx),
  )
}

function bracket(b: Batch, t: Track, s: number, shift: number, tied: boolean, twin: boolean) {
  const p = trackAt(t, s, shift)
  const frame = (z: number) => trackAt(t, s, z)
  if (t.y < 0) {
    const ceiling = s < t.start || s > t.end ? 4.414 : 4.737
    b.block(p.x, ceiling - 0.047, p.z, 0.257, 0.116, 0.643, 0x6b787d, steel, p.yaw)
    b.block(p.x, (ceiling + 4.097) / 2, p.z, 0.083, ceiling - 4.093, 0.094, iron, steel, p.yaw)
    for (const y of [4.163, 4.208, 4.253])
      b.block(p.x, y, p.z, 0.159, 0.024, 0.193, 0x567994, undefined, p.yaw)
    b.block(p.x, 4.084, p.z, 0.156, 0.079, 0.342, enamel, steel, p.yaw)
    return
  }
  if (tied) {
    b.block(p.x, 5.601, p.z, 0.082, 1.737, 0.09, iron, steel)
    b.block(p.x, 5.947, p.z, 0.155, 0.168, 0.166, 0x909598, steel)
    b.block(p.x, 4.711, p.z, 0.104, 0.102, 0.75, iron, steel, p.yaw)
    // The wire's stagger follows the normal, so the anchor can shift a
    // few centimetres in X from the axis of the common lattice beam.
  } else {
    const z = 3.049 * t.side
    const inner = frame(z),
      outer = frame(-0.451 * t.side)
    b.pipe(inner.x, 4.744, inner.z, outer.x, 4.744, outer.z, 0.094, iron, steel, true)
    const tip = frame(0.534 * t.side)
    b.pipe(inner.x, 4.52, inner.z, tip.x, 4.73, tip.z, 0.066, enamel, steel, true)
    b.block(inner.x, 4.634, inner.z, 0.182, 0.277, 0.141, iron, steel, p.yaw)
  }
  const pivot = frame(shift + 1.241 * t.side)
  b.pipe(pivot.x, 4.609, pivot.z, p.x, 4.041, p.z, 0.031, iron, steel, true)
  if (tied) b.pipe(pivot.x, 4.609, pivot.z, p.x, 4.858, p.z, 0.034, iron, steel, true)
  else b.block(pivot.x, 4.662, pivot.z, 0.096, 0.122, 0.085, iron, steel, p.yaw)
  for (const y of [4.509, 4.561, 4.613]) {
    b.block(p.x, y, p.z, 0.144, 0.026, 0.149, porcelain, undefined, p.yaw)
  }
  b.block(p.x, 4.571, p.z, 0.063, 0.302, 0.073, iron, steel, p.yaw)
  b.block(p.x, 4.446, p.z, 0.126, 0.067, twin ? 0.429 : 0.149, iron, steel, p.yaw)
  b.block(p.x, 4.043, p.z, 0.138, 0.048, twin ? 0.411 : 0.116, iron, steel, p.yaw)
}

export function overheadLine(parent: T.Object3D, t: Track, from: number, to: number) {
  const group = new T.Group()
  group.name = 'catenary-' + t.number
  parent.add(group)
  const b = new Batch(group)
  const tunnel = t.y < 0,
    twin = t.number < 3
  const count = Math.ceil((to - from) / 8.66)
  const positions = tunnel
    ? Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count)
    : [
        from,
        ...[...west, ...inStation, ...east]
          .map((x) => sectionAtX(t, x).along)
          .filter((s) => s > from && s < to),
        to,
      ]
  const shift = (i: number) => (i % 2 ? -1 : 1) * (tunnel ? 0.096 : 0.128)
  for (const [i, a] of positions.entries()) {
    if (tunnel || (i && i + 1 < positions.length)) {
      const tied = !tunnel && (a < t.start || a > t.end)
      bracket(b, t, a, shift(i), tied, twin)
    }
    if (i === positions.length - 1) break
    const end = positions[i + 1]
    const n = Math.max(2, Math.ceil((end - a) / (tunnel ? 3.6 : 5.5)))
    for (const off of twin ? [-0.108, 0.108] : [0]) {
      const prev = new T.Vector3()
      let last = 0
      for (let j = 0; j <= n; j++) {
        const u = j / n
        const z = shift(i) * (1 - 2 * u) + off
        const p = trackAt(t, a + u * (end - a), z)
        const q = new T.Vector3(p.x, contactHeight, p.z)
        const high = 4.429 - u * (1 - u) * 0.446
        if (j) {
          rail(b, prev, q, 0.023, 0.024, wire)
          if (tunnel) {
            prev.y = contactHeight + 0.023
            rail(b, prev, q, 0.113, 0.074, 0x717979)
          } else b.pipe(prev.x, last, prev.z, p.x, high, p.z, 0.029, graphite, undefined, true)
        }
        if (!tunnel && j < n) {
          const low = contactHeight + 0.023
          b.block(p.x, (low + high) / 2, p.z, 0.017, high - low, 0.021, iron)
          b.block(p.x, low + 0.019, p.z, 0.101, 0.039, 0.056, copper, undefined, p.yaw)
        }
        prev.copy(q)
        last = high
      }
    }
  }
  finish(b)
}

// The two inner tracks in the underground hall share a low parapet and
// a row of piers. A solid tunnel wall here would hide the other platform.
export function umekitaMedian(parent: T.Object3D, left: Track, right: Track) {
  const group = new T.Group()
  group.name = 'umekita-median'
  parent.add(group)
  const b = new Batch(group)
  function center(s: number) {
    const a = trackAt(left, s)
    const c = trackAt(right, nearestOnTrack(right, a.x, a.z).along)
    return { x: (a.x + c.x) / 2, z: (a.z + c.z) / 2, yaw: (a.yaw + c.yaw) / 2 }
  }
  const count = Math.ceil((left.end - left.start) / 9.47)
  let prev = center(left.start)
  for (let i = 1; i <= count; i++) {
    const p = center(left.start + ((left.end - left.start) * i) / count)
    const l = Math.hypot(p.x - prev.x, p.z - prev.z)
    const yaw = Math.atan2(prev.z - p.z, p.x - prev.x)
    const x = (prev.x + p.x) / 2,
      z = (prev.z + p.z) / 2
    b.block(x, -0.591, z, l + 0.045, 1.753, 0.594, 0x808285, undefined, yaw)
    b.block(x, 0.28, z, l + 0.045, 0.076, 0.658, 0xa3a59f, undefined, yaw)
    for (const h of [0.368, 0.428]) b.block(x, h, z, l + 0.035, 0.048, 0.061, graphite, undefined, yaw)
    if (i < count) {
      b.block(p.x, 2.436, p.z, 1.373, 4.581, 0.785, 0x818584, undefined, p.yaw)
      b.block(p.x, 4.544, p.z, 1.665, 0.405, 1.071, 0x656862, undefined, p.yaw)
      for (const u of [-0.48, 0.48])
        b.block(
          p.x + Math.cos(p.yaw) * u,
          2.28,
          p.z - Math.sin(p.yaw) * u,
          0.024,
          4.268,
          0.802,
          0x6b6e6c,
          undefined,
          p.yaw,
        )
    }
    prev = p
  }
  finish(b)
}
