import * as T from 'three'
import { Batch, canvas, label, rod16, steel } from '../../../core/art.ts'
import { signMaterial } from '../signage/canvas.ts'
import { contactHeight, nearestOnTrack, trackAt, tracks, type Track } from './rail.ts'
import { ceramicInsulatorGeo } from './railRoofs.ts'
import { sectionAtX, viaductWidth } from './railSurfaces.ts'

const iron = 0x50585a
const wire = 0x403934
const copper = 0x7c5440
const enamel = 0xabb6b9
const graphite = 0x282c30
const porcelain = new T.MeshStandardMaterial({ name: 'JR glazed porcelain', roughness: 0.24 })
const mastInset = 0.128
const messengerHeight = 4.429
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

export type GantryHead = { x: number; y: number; z: number; yaw: number; slash: number }

// One active halo per head and one shared draw for all the route LEDs. The
// optical axes follow the track tangent, not the square gantry behind them.
export function gantryIndicators(b: Batch, heads: readonly GantryHead[]) {
  const falloff = canvas(96, 96, c => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#ffffffba')
    g.addColorStop(0.29, '#ffffff72')
    g.addColorStop(0.44, '#ffffff30')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
  })
  const glow = new T.MeshBasicMaterial({
    map: falloff, blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
  })
  const halos = new T.InstancedMesh(new T.PlaneGeometry(0.66, 0.66), glow, heads.length)
  halos.name = b.parent.name + '-halos'
  halos.userData.cameraIgnore = true
  halos.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const dots = new T.InstancedMesh(new T.CircleGeometry(0.029, 12),
    new T.MeshBasicMaterial({ toneMapped: false }), heads.length * 9)
  dots.name = b.parent.name + '-routes'
  b.parent.add(halos, dots)
  const dark = new T.Color(0x24292d), white = new T.Color(2.7, 2.8, 2.9)
  const pose = new T.Matrix4()
  const axes = heads.map(({ x, y, z, yaw }, i) => {
    const dx = Math.sin(yaw), dz = Math.cos(yaw)
    const boxY = y - 0.792
    b.block(x, y - 0.588, z, 0.112, 0.18, 0.136, iron, steel, yaw)
    b.block(x, boxY, z, 0.394, 0.336, 0.24, graphite, steel, yaw)
    b.block(x + dx * 0.12, boxY, z + dz * 0.12, 0.35, 0.298, 0.023, 0x0e1114, undefined, yaw)
    for (let j = 0; j < 9; j++) {
      const u = (j % 3 - 1) * 0.102, v = (1 - Math.floor(j / 3)) * 0.094
      pose.makeRotationY(yaw).setPosition(x + dx * 0.135 + dz * u, boxY + v, z + dz * 0.135 - dx * u)
      dots.setMatrixAt(i * 9 + j, pose)
      dots.setColorAt(i * 9 + j, dark)
    }
    // Just clear of the visor rim, but still depth tested against passing cars.
    return new T.Matrix4().makeRotationY(yaw).setPosition(x + dx * 0.434, y, z + dz * 0.434)
  })
  return {
    set(i: number, rise: number, tint: T.Color, proceed: boolean) {
      axes[i].elements[13] = heads[i].y + rise
      halos.setMatrixAt(i, axes[i])
      halos.setColorAt(i, tint)
      const diagonal = heads[i].slash > 0 ? [2, 4, 6] : [0, 4, 8]
      for (const j of diagonal) dots.setColorAt(i * 9 + j, proceed ? white : dark)
    },
    upload() {
      halos.instanceMatrix.needsUpdate = true
      halos.instanceColor!.needsUpdate = true
      dots.instanceColor!.needsUpdate = true
    },
  }
}

function finish(b: Batch) {
  b.finish()
  for (const m of b.parent.children) m.castShadow = false
}

function insulator(b: Batch, x: number, z: number, bottom: number, top: number, size: number, tint = 0xe0e0cd) {
  b.block(x, bottom, z, size, top - bottom, size, tint, porcelain, 0, 0, 0, ceramicInsulatorGeo)
}

function tensionBalancer(b: Batch, t: Track, x: number, z: number, anchorX: number) {
  const reach = Math.sign(anchorX - x) * 0.54
  const wheel = x + reach
  b.block(x + reach / 2, 5.38, z, 0.66, 0.102, 0.204, iron, steel)
  b.pipe(x, 4.92, z, wheel, 5.38, z, 0.069, enamel, steel, true)
  // Fixed and travelling sheaves, with a return strand back to the mast arm.
  for (const y of [5.38, 4.47]) {
    b.block(wheel, y, z, 0.312, 0.116, 0.312, graphite, steel, 0, Math.PI / 2, 0, rod16)
    for (const d of [-1, 1])
      b.block(wheel, y, z + d * 0.068, 0.356, 0.026, 0.356, enamel, steel, 0, Math.PI / 2, 0, rod16)
    b.pipe(wheel, y, z - 0.111, wheel, y, z + 0.111, 0.082, iron, steel)
  }
  // A transverse saddle reaches the staggered messenger clamp on the next portal.
  const anchorZ = sectionAtX(t, anchorX).z
  b.block(anchorX, messengerHeight, anchorZ, 0.16, 0.052, 0.396, copper, steel)
  b.pipe(anchorX, messengerHeight, anchorZ, wheel, 5.536, z, 0.03, wire)
  for (const dx of [-0.156, 0.156])
    b.pipe(wheel + dx, 4.47, z, wheel + dx, 5.38, z, 0.022, graphite)
  b.pipe(wheel, 1.18, z, wheel, 4.47, z, 0.049, enamel, steel)
  for (let i = 0; i < 11; i++)
    b.block(wheel, 1.39 + i * 0.089, z, 0.362, 0.082, 0.362,
      i === 10 ? 0xc3642a : 0x4d504e, steel, 0, 0, 0, rod16)
  b.block(wheel, 1.318, z, 0.398, 0.066, 0.398, iron, steel, 0, 0, 0, rod16)
  b.block(x + reach / 2, 1.194, z, 0.645, 0.064, 0.083, iron, steel)
}

function feederRuns(b: Batch, portals: number[]) {
  // Carry the DC feeders on the top chord. Following a rail on each branch
  // keeps the cables on their own truss when the Loop Line peels away.
  for (const t of [tracks[0], tracks[2], tracks[10]]) {
    let prev: { x: number; z: number } | undefined
    for (const x of portals) {
      const z = sectionAtX(t, x).z
      b.block(x, 7.101, z, 0.216, 0.055, 0.226, iron, steel)
      insulator(b, x, z, 7.123, 7.486, 1.62)
      b.block(x, 7.516, z, 0.172, 0.09, 0.131, copper, steel)
      if (prev) {
        const mx = (x + prev.x) / 2, mz = (z + prev.z) / 2
        b.pipe(prev.x, 7.52, prev.z, mx, 7.27, mz, 0.063, graphite)
        b.pipe(mx, 7.27, mz, x, 7.52, z, 0.063, graphite)
      }
      prev = { x, z }
    }
  }
}

function relayCabinets(b: Batch) {
  const stencil = signMaterial('jr-rail-relay', 0.36, 0.096, (c, w, h) => {
    c.fillStyle = '#bfc2bd'
    c.fillRect(0, 0, w, h)
    label(c, '信号器具箱', w / 2, h / 2, h * 0.69, '#282e30', 800, 'center', w * 0.93)
  }, { maxW: 240, lit: false, role: 'jr-rail-relay', texts: ['信号器具箱'] })
  for (const out of [-1, 1]) {
    const t = out < 0 ? tracks[10] : tracks[0]
    for (const x of [-268, -208, 136, 216]) {
      const { along } = sectionAtX(t, x)
      const at = (depth: number) => trackAt(t, along, out * (1.817 - depth))
      const p = at(0), door = at(0.134), face = at(0.154)
      const yaw = p.yaw + (out > 0 ? Math.PI : 0)
      b.block(p.x, -1.39, p.z, 0.721, 0.527, 0.294, 0x747776, undefined, yaw)
      b.block(p.x, -0.65, p.z, 0.816, 0.98, 0.25, 0x666f72, steel, yaw)
      b.block(p.x, -0.143, p.z, 0.88, 0.05, 0.332, 0xc1c5c1, steel, yaw)
      b.block(door.x, -0.65, door.z, 0.771, 0.925, 0.028, 0xa3abae, steel, yaw)
      for (const y of [-0.319, -1.01]) {
        for (let i = 0; i < 4; i++)
          b.block(face.x, y + i * 0.033, face.z, 0.49, 0.017, 0.029, graphite, steel, yaw, 0.36)
      }
      b.wall(face.x, -0.485, face.z, 0.36, 0.096, yaw, stencil)
      b.block(face.x + 0.305 * Math.cos(yaw), -0.686, face.z - 0.305 * Math.sin(yaw),
        0.035, 0.144, 0.06, graphite, steel, yaw)
    }
  }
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
    for (const z of [north + mastInset, south - mastInset]) {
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
  // Work outwards from each gable: the inner mast carries the weight stack.
  for (const portals of [[...west].reverse(), east]) {
    for (const x of portals) {
      if (x < 443) span(x, 1, 11)
      else {
        span(x, 1, 2)
        span(x, 3, 11)
      }
    }
    feederRuns(b, portals)
    const [x, anchorX] = portals
    const { north, south } = viaductWidth(x)
    tensionBalancer(b, tracks[0], x, south - mastInset, anchorX)
    tensionBalancer(b, tracks[10], x, north + mastInset, anchorX)
  }
  relayCabinets(b)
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
// horizontal chord for the lower wire; only the messengers above it sag.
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
    b.block(p.x, (ceiling + 4.28) / 2, p.z, 0.099, ceiling - 4.28, 0.105, iron, steel, p.yaw)
    insulator(b, p.x, p.z, 4.119, 4.284, 1.42, 0x668aa4)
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
  insulator(b, p.x, p.z, 4.476, tied ? 4.663 : 4.701, 1.23)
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
  const compound = !tunnel && !twin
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
      let last = 0, lastAux = 0
      for (let j = 0; j <= n; j++) {
        const u = j / n
        const z = shift(i) * (1 - 2 * u) + off
        const p = trackAt(t, a + u * (end - a), z)
        const q = new T.Vector3(p.x, contactHeight, p.z)
        const sag = u * (1 - u)
        const high = messengerHeight - sag * 0.446
        const aux = 4.244 - sag * 0.236
        if (j) {
          rail(b, prev, q, 0.023, 0.024, wire)
          if (tunnel) {
            prev.y = contactHeight + 0.023
            rail(b, prev, q, 0.113, 0.074, 0x717979)
          } else {
            b.pipe(prev.x, last, prev.z, p.x, high, p.z, 0.029, graphite, undefined, true)
            if (compound) b.pipe(prev.x, lastAux, prev.z, p.x, aux, p.z, 0.021, wire, undefined, true)
          }
        }
        if (!tunnel && j < n) {
          const low = contactHeight + 0.023
          // The auxiliary is suspended at half the frequency of its droppers.
          const anchor = compound ? aux : high
          if (compound && j % 2 === 0)
            b.block(p.x, (aux + high) / 2, p.z, 0.018, high - aux, 0.018, graphite)
          b.block(p.x, (low + anchor) / 2, p.z, 0.014, anchor - low, 0.014, iron)
          b.block(p.x, low + 0.019, p.z, 0.101, 0.039, 0.056, copper, undefined, p.yaw)
        }
        prev.copy(q)
        last = high
        lastAux = aux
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
