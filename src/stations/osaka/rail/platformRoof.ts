import * as T from 'three'
import { Batch, canvas, glow, solid, steel, warm, type Color } from '../../../core/art.ts'
import { localPoint } from '../../../core/world.ts'
import { ramps } from '../layout.ts'
import { westDeckFor } from '../lifts/westLiftLayout.ts'
import { platformAt, platformPosts, type Platform } from './rail.ts'
import { platformVault } from './platformVault.ts'
import { loopCeiling, platformFittings } from './loopCeiling.ts'
import { pillarDirections } from './loopDetails.ts'
import { posters } from '../signage/posters.ts'

export const loopSoffitY = 4.57

// A local frame for the transverse members, furniture and island signs.
// Bake it into the instances so the long platform does not cost a draw per bay.
export class Bay extends Batch {
  origin = { x: 0, z: 0, yaw: 0 }
  at(x: number, z: number) {
    return localPoint(this.origin.x, this.origin.z, this.origin.yaw, x, z)
  }
  override block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Color,
    m?: T.Material,
    ry = 0,
    rx = 0,
    rz = 0,
    g?: T.BufferGeometry,
  ) {
    const [X, Z] = this.at(x, z)
    super.block(X, y, Z, w, h, d, c, m, ry + this.origin.yaw, rx, rz, g)
  }
  override pipe(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    d: number,
    c: Color,
    m?: T.Material,
    rect = false,
  ) {
    const a = this.at(x, z),
      b = this.at(X, Z)
    super.pipe(a[0], y, a[1], b[0], Y, b[1], d, c, m, rect)
  }
}

const charcoal = 0x394348,
  aluminium = 0xb8c0bd,
  slate = 0x5b696c
const pane = new T.PlaneGeometry()
const clear = new T.MeshStandardMaterial({
  color: 0xb6cdc9,
  metalness: 0.38,
  roughness: 0.236,
  opacity: 0.32,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
})
const louvres = new T.MeshStandardMaterial({
  roughness: 0.43,
  metalness: 0.34,
  map: canvas(512, 192, (c) => {
    c.fillStyle = '#202427'
    c.fillRect(0, 0, 512, 192)
    for (let x = 31; x < 512; x += 96) {
      c.fillStyle = '#51565c'
      c.fillRect(x, 0, 6, 192)
    }
    for (let y = 0; y < 192; y += 24) {
      c.fillStyle = '#969d9e'
      c.fillRect(0, y, 512, 17)
      c.fillStyle = '#eceeea'
      c.fillRect(0, y, 512, 2)
      c.fillStyle = '#616a6d'
      c.fillRect(0, y + 13, 512, 4)
    }
  }),
})

type Cover = 'open' | 'glass' | 'vault' | 'bridge' | 'west' | 'north'

function glassWing(b: Bay, l: number, s: number, gap: number, cover: number) {
  const v = (s * (cover + gap)) / 2
  const slope = Math.atan(0.063)
  const width = (cover - gap) / Math.cos(slope)
  const h = 5.348 - Math.abs(v) * 0.063
  b.block(0, h, v, l + 0.003, width, 1, 0xffffff, clear, 0, -Math.PI / 2 + s * slope, 0, pane)
  const n = Math.ceil(l / 1.76)
  for (let i = 0; i < n; i++) {
    const x = l * (i / n - 0.5)
    b.block(x, h - 0.028, v, 0.042, 0.074, width, slate, steel, 0, s * slope)
    b.block(x, h + 0.013, v, 0.062, 0.016, width, aluminium, steel, 0, s * slope)
  }
  for (let j = 1; j < 3; j++) {
    const z = gap + ((cover - gap) * j) / 3
    b.block(0, 5.331 - z * 0.063, s * z, l, 0.064, 0.051, slate, steel)
  }
  b.block(0, h - 0.112, v, 0.189, 0.194, width, charcoal, steel, 0, s * slope)
  b.block(0, h - 0.208, v, 0.227, 0.033, width, aluminium, steel, 0, s * slope)
  b.block(0, 5.348 - cover * 0.063 - 0.093, s * cover, l + 0.058, 0.23, 0.118, slate, steel)
  b.block(0, 5.348 - cover * 0.063 - 0.027, s * (cover - 0.094), l + 0.058, 0.089, 0.143, aluminium, steel)
}

// Keep the LED tubes separate. The dark sleeves are visible even from the
// next platform; the longitudinal wiring is screened on the underside.
function lights(b: Bay, l: number, v: number, s: number, inside: boolean) {
  const steelwork = inside ? 0xbfc8c6 : slate
  b.block(0, 4.526, v, l + 0.022, 0.116, 0.476, steelwork, steel)
  b.block(0, 4.466, v, l + 0.024, 0.032, 0.336, 0x293238)
  const n = Math.max(1, Math.round(l / 2.73))
  for (const d of [-1, 1]) {
    b.block(0, 4.614, v + d * 0.178, l + 0.034, 0.064, 0.047, charcoal)
    for (let i = 0; i < n; i++) {
      const x = l * ((i + 0.5) / n - 0.5)
      b.block(x, 4.432, v + d * 0.094, l / n - 0.144, 0.05, 0.067, inside ? 0xf3fcff : 0xffefdb, glow)
      b.block(x + l / (2 * n) - 0.036, 4.428, v + d * 0.094, 0.127, 0.073, 0.099, charcoal)
    }
  }
  for (const u of [-0.36, 0.36]) {
    b.block(l * u, 4.666, v, 0.073, 0.039, 0.515, aluminium, steel)
    b.block(l * u, 4.732, v + s * 0.185, 0.043, 0.298, 0.052, steelwork, steel)
  }
}

// Deck soffit and daylight joints seen looking up from the platform.
function bridge(b: Bay, l: number, s: number, gap: number, cover: number) {
  const v = (s * (cover + gap)) / 2,
    width = cover - gap
  b.block(0, 5.173, v, 0.218, 0.287, width, 0x5c686b, steel)
  b.block(0, 5.031, v, 0.423, 0.063, width, 0xadbbb9, steel)
  b.block(0, 5.313, v, l + 0.012, 0.132, width, 0x909593)
  for (let j = 0; j < 7; j++) b.block(((j - 3) * l) / 7, 5.199, v, 0.042, 0.111, width, slate, steel)
  for (const dx of [-0.318, 0.318]) b.block(l * dx, 4.87, s * (cover - 1.84), 0.063, 0.712, 0.063, aluminium)
  if (!gap) {
    b.block(0, 5.117, s * 0.635, l, 0.215, 0.528, 0x263740, steel)
    b.block(0, 4.997, s * 0.635, l - 0.12, 0.037, 0.137, 0xffebc7, glow)
  }
}

function steelwork(b: Bay, kind: Cover, l: number, half: number, gap: number) {
  const cover = half + 0.44,
    rail = Math.max(gap + 0.487, half - 1.43)
  const enamel = kind === 'west' || kind === 'north'
  const frame = enamel ? 0xe2e0d6 : 0x747d80
  for (const s of [-1, 1]) {
    const width = cover - gap,
      v = (s * (cover + gap)) / 2
    if (kind === 'glass') glassWing(b, l, s, gap, cover)
    else if (kind === 'bridge') bridge(b, l, s, gap, cover)
    else if (enamel) {
      const incline = kind === 'west' ? 0.065 : 0.017
      const top = 4.941 + (cover - Math.abs(v)) * incline
      b.block(
        0,
        top,
        v,
        l + 0.084,
        0.116,
        width * Math.hypot(incline, 1),
        frame,
        solid,
        0,
        s * Math.atan(incline),
      )
      b.block(0, top - 0.16, v, 0.162, 0.235, width, 0xd1d3cd, steel, 0, s * Math.atan(incline))
      b.block(0, 4.859, s * cover, l + 0.076, 0.278, 0.215, aluminium, steel)
      for (let j = 1; j < 4; j++) {
        const z = gap + (j * width) / 4
        b.block(0, 4.84 + (cover - z) * incline, s * z, l + 0.055, 0.14, 0.101, aluminium, steel)
      }
    }
    b.block(0, 4.731, v, 0.144, 0.231, width, frame, steel)
    b.block(0, 4.621, v, 0.243, 0.035, width, aluminium, steel)
    b.block(0, 4.735, s * rail, l + 0.027, 0.256, 0.093, frame, steel)
    lights(b, l, s * rail, s, enamel)
    if (kind === 'open' || kind === 'glass') {
      const z = gap + 0.103
      const run = cover - z
      const rise = kind === 'open' ? 0.104 : 0.052
      b.block(
        0,
        4.879 + (run * rise) / 2,
        s * (z + run / 2),
        0.139,
        0.154,
        run * Math.hypot(1, rise),
        frame,
        steel,
        0,
        s * Math.atan(rise),
      )
      b.block(
        0,
        4.778 + (run * rise) / 2,
        s * (z + run / 2),
        0.182,
        0.05,
        run * Math.hypot(1, rise),
        charcoal,
        steel,
        0,
        s * Math.atan(rise),
      )
      b.block(0, 4.857 + (run * rise) / 2, s * z, 0.155, run * rise + 0.227, 0.115, slate)
      if (kind === 'open') {
        b.block(0, 4.921, s * (rail + 0.382), l + 0.033, 0.126, 0.122, charcoal, steel)
        b.block(0, 4.89, s * (rail + 0.543), l + 0.033, 0.057, 0.061, charcoal)
      }
    }
    if (gap) {
      b.block(0, 4.821, s * gap, l + 0.056, 0.382, 0.093, frame, steel)
      b.block(0, 4.734, s * (gap + 0.092), l + 0.056, 0.056, 0.109, charcoal, steel)
    }
  }
  if (!gap && kind !== 'bridge') {
    const width = kind === 'vault' ? 1.489 : 1.022
    b.block(0, 4.624, 0, l + 0.018, 0.212, width, charcoal, steel)
    b.block(0, 4.511, 0, l + 0.013, 0.032, width + 0.013, 0xffffff, louvres)
    for (const s of [-1, 1]) {
      const z = (s * width) / 2
      b.block(0, 4.611, z, l + 0.037, 0.242, 0.038, frame, steel)
      b.block(0, 4.806, z * 0.644, l + 0.033, 0.079, 0.093, 0x282b2c)
    }
  }
}

function tunnel(b: Bay, l: number, half: number, gap: number, odd: boolean, bayIndex: number, worldX: number) {
  const crown = 4.751 + (odd ? 0.008 : 0)
  for (const s of [-1, 1]) {
    const width = half + 5.65 - gap,
      v = s * (gap + width / 2)
    const rail = Math.max(gap + 0.45, half - 1.26)
    // When the bays turn, the outer edge above the rails opens by up
    // to 0.27 m. Stagger the interlocking concrete soffits by 8 mm.
    b.block(0, crown, v, l + 0.326, 0.143, width, 0xb8b9b5)
    b.block(0, crown - 0.096, v, 0.047, 0.064, width, 0x767f82)
    const inner = rail - 0.44 - gap
    b.block(0, crown - 0.13, s * (gap + inner / 2), l + 0.146, 0.135, inner, 0xd7dcda)
    for (let j = 1; j < 5; j++) {
      b.block((j / 5 - 0.5) * l, crown - 0.201, s * (gap + inner / 2), 0.017, 0.018, inner, 0x959da1)
    }
    if (gap) b.block(0, crown - 0.18, s * gap, l + 0.087, 0.377, 0.116, aluminium)
    b.block(0, 4.564, s * rail, l + 0.094, 0.18, 0.921, 0x535a5d)
    b.block(0, 4.506, s * (rail - 0.165), l + 0.086, 0.246, 0.145, 0xdce2e0)
    b.block(0, 4.432, s * (rail + 0.199), l - 0.027, 0.086, 0.323, 0xe9f8ff, glow)
    b.block(0, 4.428, s * (rail + 0.024), l + 0.077, 0.095, 0.032, aluminium, steel)
    b.block(0, 4.436, s * (rail - 0.343), l + 0.034, 0.154, 0.233, 0xffffff, louvres)
    b.block(0, 4.612, s * (half - 0.16), l + 0.038, 0.125, 0.834, 0xbcbfbd)
  }
  const clearOfLiftsAndBoards =
    !gap &&
    half > 4.3 &&
    Math.abs(worldX + 228.2) > 4.8 &&
    [-252.33, -205.8, -173.6, -141.96].every((bx) => Math.abs(worldX - bx) > 4.0)
  if (clearOfLiftsAndBoards && (bayIndex % 9 === 2 || bayIndex % 9 === 6)) {
    platformFittings(b, crown - 0.198, bayIndex % 9 === 2 ? 1 : -1, 0.92, true, Math.min(1.82, half - 2.25))
  }
}

function northWall(b: Bay, half: number, l: number, i: number, west: boolean) {
  if (west) {
    const z = -half + 0.127
    b.block(0, 2.21, z, l + 0.024, 4.496, 0.126, 0xa3b3ba, clear)
    b.block(0, 2.134, z, l + 0.079, 4.21, 0.071, 0xabb4b5)
    for (const v of [0, 0.5]) b.block(l * v, 2.231, z + 0.065, 0.102, 4.555, 0.085, slate, steel)
    for (const y of [0.18, 1.257, 3.624, 4.35]) b.block(0, y, z + 0.079, l + 0.047, 0.099, 0.086, slate)
    return
  }
  b.block(0, 2.36, -half + 0.1, l + 0.02, 4.76, 0.193, 0x65727d)
  b.block(0, 1.66, -half + 0.211, l - 0.16, 2.32, 0.066, 0xb4bdbc)
  b.block(0, 2.96, -half + 0.223, l, 0.093, 0.076, 0x165c94)
  b.block(0, 3.47, -half + 0.22, l - 0.4, 0.069, 0.025, warm, glow)
  if (i % 3 === 1 && posters.length) {
    b.block(0, 1.645, -half + 0.261, 4.32, 1.94, 0.084, 0x313940, steel)
    for (let j = 0; j < 3; j++) {
      const mat = posters[(i + j) % posters.length]
      b.wall((j - 1) * 1.401, 1.645, -half + 0.306, 1.351, 1.831, 0, mat)
    }
  }
}

function uprights(b: Bay, p: Platform) {
  for (const f of platformPosts.filter((f) => f.number === p.number)) {
    b.origin = f
    const paint = f.x < -147 ? 0xe0dfd8 : 0x82898c
    b.block(0, 2.399, 0, 0.316, 4.798, 0.354, paint, steel)
    b.block(0, 0.111, 0, 0.46, 0.223, 0.489, slate, steel)
    b.block(0, 0.251, 0, 0.414, 0.069, 0.415, aluminium, steel)
    b.block(0, 3.102, 0, 0.363, 0.441, 0.376, 0xbf4738)
    for (const s of [-1, 1]) {
      for (const u of [-1, 1]) {
        b.block(u * 0.161, 2.188, s * 0.167, 0.048, 3.837, 0.043, aluminium, steel)
        b.block(u * 0.176, 0.246, s * 0.191, 0.053, 0.069, 0.051, charcoal)
      }
      b.block(0, 2.581, s * 0.181, 0.21, 3.875, 0.041, paint)
      for (let k = -2; k <= 2; k++)
        b.block(0, 3.12 + k * 0.082, s * 0.207, 0.328, 0.045, 0.019, 0xf7f2e4, solid, 0, 0, -0.247 * s)
      b.pipe(0, 3.532, s * 0.159, 0, 4.692, s * 2.106, 0.147, paint, steel, true)
    }
    b.block(0, 4.723, 0, 0.206, 0.216, f.width - 0.295, paint, steel)
    b.block(0, 4.61, 0, 0.285, 0.045, f.width - 0.318, aluminium, steel)
  }
}

// Only the parts under the main sloping dome use clear panes. The
// footprint on each platform is approximate, not a surveyed glazing plan.
export function canopy(b: Bay, p: Platform) {
  const below = p.y < 0
  const stairs = ramps.filter((r) => r.platform === p.number && r.from.y === p.y)
  let i = 0
  const span = (from: number, to: number, kind: Cover | 'tunnel') => {
    const count = Math.ceil((to - from) / (below ? 4.25 : 6.23))
    for (let j = 0; j < count; j++, i++) {
      const x0 = from + (j * (to - from)) / count,
        x1 = from + ((j + 1) * (to - from)) / count
      const f = platformAt(p, (x0 + x1) / 2)
      const l = (x1 - x0) / Math.cos(f.yaw)
      const half = f.width / 2
      const opening = stairs.find(
        (r) => x0 < Math.max(r.from.x, r.to.x) + 1.8 && x1 > Math.min(r.from.x, r.to.x) - 1.8,
      )
      const gap = opening ? opening.w + 0.43 : 0
      b.origin = f
      if (kind === 'tunnel') {
        tunnel(b, l, half, gap, i % 2 === 1, j, f.x)
        continue
      }
      // Platform 11 sits beneath the continuous 3F North Gate sky corridor
      // (x∈[-126.5,127.6], y=12): keep identical bay indices for wall posters
      // while switching bays under the 3F deck from vaulted ribs to the flat
      // enamel soffit (y=10.94 m).
      const effectiveKind = p.number === 11 && kind === 'vault' && f.x >= -126 ? 'north' : kind
      if (effectiveKind === 'vault') {
        const end = j === 0 ? -1 : j === count - 1 ? 1 : 0
        platformVault(b, l, half + 0.44, end)
      }
      steelwork(b, effectiveKind, l, half, gap)
      if (kind === 'bridge' && p.number === 1) loopCeiling(b, l, gap, j, loopSoffitY)
      else if (kind === 'bridge' && !gap && (j === 1 || j === 5)) platformFittings(b, 5.247, j === 1 ? 1 : -1, 1.22)
      if (p.number === 11) northWall(b, half, l, i, kind === 'west')
    }
  }
  if (below) {
    span(p.from, p.to, 'tunnel')
    pillarDirections(b, p)
    return
  }
  const limit = p.number === 1 || p.number === 11 ? 91 : p.number < 7 ? 62 : 81
  const middle = p.number === 1 ? 'open' : p.number === 11 ? 'north' : 'glass'
  const deck = westDeckFor(p.number)
  if (deck) {
    const count = Math.ceil((p.from - deck.x0) / 6.23)
    const centerZ = (deck.z0 + deck.z1) / 2
    const half = (deck.z1 - deck.z0) / 2
    for (let j = 0; j < count; j++, i++) {
      const x0 = deck.x0 + (j * (p.from - deck.x0)) / count,
        x1 = deck.x0 + ((j + 1) * (p.from - deck.x0)) / count
      b.origin = { x: (x0 + x1) / 2, z: centerZ, yaw: 0 }
      steelwork(b, 'west', x1 - x0, half, 0)
    }
  }
  span(p.from, -147, 'west')
  span(-147, -limit, 'vault')
  span(-limit, -12, middle)
  span(-12, 34, 'bridge')
  span(34, 48, p.number === 3 || p.number === 5 ? 'open' : middle)
  span(48, limit, middle)
  span(limit, p.to, 'vault')
  // Cap both faces of each barrel. The flashing follows the actual
  // tangent at the joint, rather than either neighbouring panel's yaw.
  const caps = p.number === 11 ? [-147] : [-147, -limit, limit, p.to]
  for (const x of caps) {
    const f = platformAt(p, x)
    b.origin = f
    b.block(0, 4.784, 0, 0.248, 0.113, f.width + 0.856, slate, steel)
    b.block(0, 4.718, 0, 0.288, 0.036, f.width + 0.892, aluminium, steel)
  }
  uprights(b, p)
  pillarDirections(b, p)
}
