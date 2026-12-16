import * as T from 'three'
import {
  Batch,
  board,
  canvas,
  glass,
  glow,
  label,
  steel,
  steelGray,
  warm,
  solid,
  type Color,
} from '../../core/art.ts'
import {
  across,
  beltCenter,
  contains,
  localPoint,
  railOffsets,
  newelHalfWidth,
  type Pos,
} from '../../core/world.ts'
import { areas, ramps } from './layout.ts'
import { posters } from './posters.ts'
import {
  platformAt,
  platformFixtures,
  platforms,
  stationSign,
  tracks,
  type Platform,
  type Track,
} from './rail.ts'
import { trains } from './trains.ts'

// Local +Z points uphill, local +X is the uphill belt. All visible treads
// follow the same grade as the continuous walking surface.
function flights(scene: T.Scene) {
  const units = ramps.map((r) => {
    const group = new T.Group()
    group.name = r.paired ? 'Paired escalators' : 'Station stairs'
    scene.add(group)
    group.position.copy(r.from)
    group.rotation.y = Math.atan2(r.dx, r.dz)
    const b = new Batch(group)
    const h = r.to.y - r.from.y,
      l = r.length,
      w = r.w,
      n = Math.round(h / 0.17)
    const rise = h / n,
      run = l / n,
      slope = Math.atan2(h, l)
    b.block(0, h / 2 - 0.31, l / 2, 2 * w, 0.35, Math.hypot(h, l), 0x62707b, steel, 0, -slope)
    const north = r.to.z === -70 || r.to.z === -82.4
    if (r.moving || north) {
      // The sheet-metal returns and joints are visible from the public
      // aisles below, especially under vertically stacked escalators.
      const span = Math.hypot(l, h),
        bays = Math.ceil(span / 1.389)
      const underside = 0.31 + 0.193 / Math.cos(slope)
      for (let i = 0; i < bays; i++) {
        const f = (i + 0.5) / bays
        b.block(
          0,
          h * f - underside,
          l * f,
          2 * w - 0.074,
          0.034,
          span / bays - 0.02,
          north ? 0xd3c6b2 : 0xc8c7c0,
          solid,
          0,
          -slope,
        )
      }
      for (const d of [-1, 1]) {
        if (north) {
          // The champagne return wraps the same underframe as the tread,
          // not a second slab hanging into the public passage below it.
          b.block(d * w, h / 2 - 0.202, l / 2, 0.068, 0.552, span, 0xe1ded3, solid, 0, -slope)
          b.block(d * w, h / 2 - 0.458, l / 2, 0.073, 0.047, span, 0x655d52, steel, 0, -slope)
        }
        b.block(
          d * (w - 0.086),
          h / 2 - underside - 0.009,
          l / 2,
          0.158,
          0.047,
          span,
          0x6d6962,
          steel,
          0,
          -slope,
        )
        b.block(
          d * (w - 0.193),
          h / 2 - underside - 0.027,
          l / 2,
          0.041,
          0.032,
          span - 0.35,
          0xffe5b4,
          glow,
          0,
          -slope,
        )
        b.block((d * w) / 2, h / 2 - underside - 0.011, l / 2, 0.038, 0.021, span, 0x534f4a, steel, 0, -slope)
      }
    }
    for (const lane of railOffsets(r)) {
      const x = lane * w
      for (const off of [0, 0.92, 1.03]) {
        const d = off === 0 ? 0.17 : off === 0.92 ? 0.045 : 0.088
        b.pipe(
          x,
          off,
          -0.02,
          x,
          h + off,
          l + 0.02,
          d,
          off === 0.92 ? warm : off ? 0x182023 : steelGray,
          off === 0.92 ? glow : steel,
          off === 0,
        )
      }
      if (r.moving) {
        b.block(x, h / 2 + 0.49, l / 2, 0.05, 0.85, Math.hypot(l, h), 0x92c2c9, glass, 0, -slope)
        b.block(x, h / 2 + 0.095, l / 2, 0.14, 0.23, Math.hypot(l, h), 0xc5c9cc, steel, 0, -slope)
      }
      for (let i = 0; i <= n; i += r.moving ? 7 : 4)
        b.pipe(x, i * rise, i * run, x, i * rise + 1, i * run, 0.052, 0xadb7b7, steel)
      for (const k of [0, 1]) {
        const z = k * l,
          y = k * h,
          s = (k ? 1 : -1) * (r.moving ? 1 : 0.388)
        b.pipe(x, y + 1.03, z, x, y + 1.03, z + s * 0.48, 0.09, 0x182023, steel)
        b.pipe(x, y + 1.03, z + s * 0.48, x, y + 0.79, z + s * 0.71, 0.09, 0x182023, steel)
        b.pipe(x, y + 0.8, z + s * 0.7, x, y + 0.08, z + s * 0.7, 0.09, 0x182023, steel)
        if (r.moving) b.block(x, y + 0.49, z + s * 0.27, newelHalfWidth * 2, 0.9, 0.62, 0xa3abb0, steel)
        if (r.moving)
          b.block(x, y + 0.4, z + s * 0.59, 0.125, 0.14, 0.022, x > 0 !== !!k ? 0x66ffb5 : 0xff4436, glow)
      }
    }
    const width = r.moving ? w : 2 * w
    for (let j = 0; !r.paired && j < n; j++) {
      b.block(0, j * rise, (j + 0.5) * run, width, rise, run + 0.004, 0xafa9a2)
      b.block(0, (j + 0.5) * rise + 0.005, j * run + 0.042, width - 0.12, 0.01, 0.043, 0x4b4842)
      b.block(0, (j + 0.5) * rise + 0.009, j * run + 0.095, width - 0.12, 0.01, 0.018, 0xfee8bb, glow)
    }
    if (!r.paired)
      for (const k of [0, 1]) {
        b.block(0, k * h + 0.022, k * l + (k ? 0.53 : -0.53), width - 0.16, 0.04, 0.33, 0xe6ae36)
        for (let i = -width / 2 + 0.15; i < width / 2 - 0.09; i += 0.088)
          b.block(i, k * h + 0.046, k * l + (k ? 0.53 : -0.53), 0.027, 0.012, 0.29, 0xffda51)
      }
    const belts = r.moving
      ? [-1, 1].map((s) => {
          const belt = new T.Group(),
            d = new Batch(belt)
          group.add(belt)
          const x = beltCenter(r, s),
            ww = (r.paired ? 1 : 0.5) * w - 0.09
          for (let j = 0; j < n; j++) {
            d.block(x, j * rise, (j + 0.5) * run, ww, rise, run + 0.002, 0x474d50, steel)
            d.block(x, (j + 0.5) * rise + 0.008, j * run + 0.019, ww, 0.015, 0.038, 0xfcc328, glow)
            for (const sign of [-1, 1])
              d.block(
                x + sign * (ww / 2 - 0.046),
                (j + 0.5) * rise + 0.01,
                (j + 0.5) * run,
                0.044,
                0.012,
                run,
                0xfbc639,
                glow,
              )
          }
          for (const i of [0, 1]) {
            b.block(x, i * h + 0.035, i * l + (i ? 0.28 : -0.28), ww, 0.058, 0.61, steelGray, steel)
            for (let j = -ww / 2 + 0.02; j < ww / 2; j += 0.032)
              b.block(x + j, i * h + 0.069, i * l + (i ? 0.16 : -0.16), 0.01, 0.006, 0.3, 0x394248)
          }
          d.finish()
          return { belt, s }
        })
      : []
    b.finish()
    // View through an open courtyard or up the well of a stacked flight.
    const below = ramps.find(
      (other) =>
        other.to.y === r.from.y &&
        Math.hypot(other.from.x - r.from.x, other.from.z - r.from.z) < 0.1 &&
        Math.hypot(other.to.x - r.to.x, other.to.z - r.to.z) < 0.1,
    )
    const low =
      r.paired && r.from.y < 39
        ? 0
        : (below?.from.y ?? (!r.platform && r.from.z < -105 && r.from.y > 0 ? -1 : r.from.y - 2))
    return { group, belts, r, run, rise, low }
  })
  return (t: number, p: Pos) => {
    for (const { group, belts, r, run, rise, low } of units) {
      group.visible = Math.hypot(p.x - r.from.x, p.z - r.from.z) < 120 && p.y >= low && p.y <= r.to.y + 8
      if (group.visible)
        for (const { belt, s } of belts) {
          const d = ((t * 1.03) % run) * s
          belt.position.set(0, (d * rise) / run, d)
        }
    }
  }
}
// A local frame for the transverse members, furniture and island signs.
// Bake it into the instances so the long platform does not cost a draw per bay.
class Bay extends Batch {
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

function nameplate(t: Track) {
  const { code, next, english, right } = stationSign(t)
  const ink = '#' + new T.Color(t.color).getHexString()
  const map = canvas(1024, 288, (c) => {
    c.fillStyle = '#faf9f2'
    c.fillRect(0, 0, 1024, 288)
    c.fillStyle = '#0a3b73'
    c.fillRect(0, 184, 1024, 104)
    c.fillStyle = ink
    c.fillRect(0, 168, 1024, 16)
    const pos = right ? 42 : 852
    c.fillRect(pos, 15, 135, 134)
    label(c, code.slice(0, 4), pos + 68, 53, 54, '#fff', 750, 'center', 120)
    label(c, code.slice(4), pos + 68, 111, 69, '#fff', 750, 'center', 116)
    label(c, '大  阪', 512, 72, 111, '#121d29', 730, 'center')
    label(c, 'お お さ か', 512, 137, 38, '#1e2632', 550, 'center')
    label(c, 'Osaka', 512, 234, 69, '#fff', 680, 'center')
    const end = right ? 911 : 113,
      align = right ? 'right' : 'left'
    label(c, next, end, 216, 46, '#fff', 670, align, 231)
    label(c, english, end, 260, 30, '#fff', 560, align, 240)
    label(c, right ? '→' : '←', right ? 966 : 58, 231, 73, '#fff', 730, 'center')
    label(c, t.number + ' 番のりば', right ? 65 : 959, 233, 36, '#fff', 640, right ? 'left' : 'right')
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function columnSign(p: Platform) {
  const map = canvas(192, 768, (c) => {
    c.fillStyle = '#f6f6ee'
    c.fillRect(0, 0, 192, 768)
    c.fillStyle = '#183d74'
    c.fillRect(0, 573, 192, 195)
    c.fillStyle = p.y < 0 || p.number === 1 ? '#d54132' : '#108ac5'
    c.fillRect(0, 543, 192, 30)
    for (const [i, char] of Array.from('おおさか').entries())
      label(c, char, 99, 86 + i * 124, 115, '#152537', 670, 'center')
    label(c, '大阪', 96, 633, 65, '#fff', 680, 'center')
    label(c, 'Osaka', 96, 710, 50, '#fff', 660, 'center', 173)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function canopy(b: Bay, p: Platform) {
  const below = p.y < 0
  const stairs = ramps.filter((r) => r.platform === p.number && r.from.y === p.y)
  const top = below ? 4.76 : 4.98
  const bays = Math.ceil((p.to - p.from) / (below ? 4.25 : 6.25))
  for (let i = 0; i < bays; i++) {
    const x0 = p.from + (i * (p.to - p.from)) / bays
    const x1 = p.from + ((i + 1) * (p.to - p.from)) / bays
    const x = (x0 + x1) / 2
    const f = platformAt(p, x)
    const l = (x1 - x0) / Math.cos(f.yaw)
    const half = f.width / 2
    const opening = stairs.find(
      (r) => x0 < Math.max(r.from.x, r.to.x) + 1.8 && x1 > Math.min(r.from.x, r.to.x) - 1.8,
    )
    const gap = opening ? opening.w + 0.43 : 0
    const bridge = !below && x > -12 && x < 34
    const glazed = !below && x > -93 && x < 93
    const cover = below ? half + 5.65 : half + 0.44
    b.origin = f
    for (const s of [-1, 1]) {
      const width = cover - gap
      const v = (s * (cover + gap)) / 2
      if (!bridge) {
        b.block(
          0,
          top + (i % 2) * 0.008,
          v,
          l + 0.085,
          0.115,
          width,
          below ? 0xd6dddf : glazed ? 0xaed0d7 : 0x8998a1,
          glazed ? glass : solid,
        )
        b.block(0, top - 0.132, v, 0.13, 0.211, width, below ? 0xafbec2 : 0x53626b, steel)
        b.block(0, top - 0.225, v, 0.232, 0.044, width, 0xb7c3c6, steel)
        if (gap) b.block(0, top - 0.17, s * gap, l + 0.09, 0.38, 0.14, 0x61737c, steel)
        if (!below) {
          for (const u of [-0.33, -0.165, 0.165, 0.33])
            b.block(u * l, top - 0.091, v, 0.043, 0.074, width, 0x73818a)
          b.block(0, top - 0.14, s * cover, l + 0.05, 0.31, 0.17, 0xb1babc, steel)
          b.pipe(
            -l / 2,
            top - 0.298,
            s * (cover - 0.26),
            l / 2,
            top - 0.298,
            s * (cover - 0.26),
            0.089,
            steelGray,
          )
        } else {
          for (let j = 0; j < 6; j++)
            b.block(((j - 2.5) * l) / 6, top - 0.112, v, 0.028, 0.105, width, 0x99a8ad)
        }
      }
      const rail = Math.max(gap + 0.28, half - 1.42) * s
      b.block(0, top - 0.312, rail, l + 0.04, 0.135, 0.421, below ? 0xc7d4d8 : 0x464f55, steel)
      b.block(0, top - 0.39, rail, l - 0.31, 0.037, 0.294, below ? 0xe7faff : 0xffeed4, glow)
      if (below) b.block(0, top - 0.268, rail + s * 0.29, l - 0.12, 0.034, 0.098, 0xd6f3ff, glow)
      if (bridge) {
        for (const u of [-0.32, 0.32]) b.block(l * u, 4.98, rail, 0.069, 0.78, 0.079, steelGray, steel)
        b.block(0, 5.173, v, 0.218, 0.287, width, 0x5c686b, steel)
        b.block(0, 5.031, v, 0.423, 0.063, width, 0xadbbb9, steel)
        for (let j = 0; j < 7; j++) b.block(((j - 3) * l) / 7, 5.283, v, 0.828, 0.071, width, 0x909593)
        if (!opening) {
          b.block(0, 5.117, s * 0.635, l, 0.215, 0.528, 0x263740, steel)
          b.block(0, 4.997, s * 0.635, l - 0.12, 0.037, 0.137, 0xffebc7, glow)
        }
        for (const off of [-0.33, 0.33])
          b.block(0, 5.087, rail + off, l + 0.025, 0.125, 0.123, 0x465358, steel)
      }
    }
    if (p.number === 11) {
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
  }
}

// Seats face along the line, not toward the rails. The whole unit including
// the baseplate and armrests fits the 4.0 x 0.96 m obstacle used for routing.
function seats(b: Bay, side: number, paint: number) {
  for (const x of [0.815, 1.56]) {
    const u = x * side
    b.block(u, 0.055, 0, 0.41, 0.09, 0.84, 0x484e50, steel)
    b.block(u, 0.226, 0, 0.137, 0.339, 0.628, 0x737e81, steel)
    b.block(u, 0.361, 0, 0.417, 0.083, 0.91, 0xa9b3b4, steel)
    for (const z of [-0.223, 0.223]) {
      b.block(u, 0.445, z, 0.461, 0.104, 0.429, paint, solid, 0, 0, side * 0.066)
      b.block(u - 0.237 * side, 0.695, z, 0.079, 0.49, 0.427, paint, solid, 0, 0, side * 0.144)
      b.block(u - 0.273 * side, 0.929, z, 0.084, 0.084, 0.406, paint)
      for (const v of [-0.108, -0.036, 0.036, 0.108])
        b.block(u - 0.207 * side, 0.782, z + v, 0.012, 0.119, 0.017, 0x3f5156, solid, 0, 0, side * 0.144)
    }
    for (const z of [-0.448, 0, 0.448]) {
      b.pipe(u + side * 0.122, 0.41, z, u + side * 0.122, 0.594, z, 0.029, steelGray, steel)
      b.pipe(u + side * 0.122, 0.594, z, u - side * 0.216, 0.618, z, 0.044, 0xc1cdcd, steel)
    }
  }
}

function furniture(b: Bay, p: Platform) {
  const below = p.y < 0
  const column = columnSign(p)
  const sides = tracks
    .filter((t) => t.number === p.number || t.number === p.number + 1)
    .map((t) => ({ side: -t.side, material: nameplate(t) }))
  const top = below ? 4.62 : 4.82
  const signs = board('非常ボタン', 'Emergency', '#c4331e')
  for (const f of platformFixtures.filter((f) => f.number === p.number)) {
    b.origin = f
    b.block(0, top / 2, 0, 0.392, top, 0.433, below ? 0xe0e2de : 0x8b999f, steel)
    b.block(0, 0.19, 0, 0.523, 0.39, 0.556, 0x4b545a, steel)
    for (const s of [-1, 1]) {
      b.block(0.191 * s, top / 2, 0, 0.061, top, 0.48, 0xc8cfcf, steel)
      b.pipe(0, 3.487, 0, 0, top - 0.18, s * 2.17, 0.123, steelGray, steel)
      b.pipe(0, 3.802, 0, 0, top - 0.13, s * 1.24, 0.064, 0x657680, steel)
      b.wall(0, 1.793, s * 0.252, 0.321, 1.284, s === 1 ? 0 : Math.PI, column)
      b.block(0, 2.557, s * 0.223, 0.381, 0.074, 0.044, below ? 0x138eae : 0x1b598c)
      seats(b, s, below ? 0x708792 : 0x537c80)
    }
    b.block(0, 3.168, 0, 3.74, 1.096, 0.602, 0x333e46, steel)
    for (const { side, material } of sides) {
      b.wall(0, 3.168, side * 0.307, 3.641, 1.024, side > 0 ? 0 : Math.PI, material)
      b.block(0, 3.729, side * 0.285, 3.37, 0.033, 0.093, 0xfbf6e9, glow)
    }
    for (const u of [-1.512, 1.512]) b.pipe(u, 3.69, 0, u, top, 0, 0.053, 0x69747c, steel)
    b.block(-0.352, 1.575, 0, 0.232, 0.38, 0.319, 0xc33b24)
    b.block(-0.352, 1.809, 0, 0.252, 0.06, 0.331, 0xf3562e, glow)
    for (const s of [-1, 1]) {
      b.wall(-0.352, 1.669, 0.166 * s, 0.22, 0.079, s > 0 ? 0 : Math.PI, signs)
      b.block(-0.352, 1.529, 0.166 * s, 0.156, 0.156, 0.036, 0xe6bf72)
      b.block(-0.352, 1.529, 0.189 * s, 0.097, 0.097, 0.023, 0xda3923)
    }
  }
  const stop = board('立入禁止', 'Staff only', '#b72f27')
  for (const x of [p.from, p.to]) {
    const f = platformAt(p, x)
    b.origin = f
    const face = x === p.from ? 1 : -1
    function fence(a: number, c: number) {
      const len = c - a,
        n = Math.ceil(len / 1.66),
        mid = (a + c) / 2
      for (let i = 0; i <= n; i++) b.block(0, 0.608, a + (len * i) / n, 0.068, 1.216, 0.065, steelGray, steel)
      for (const h of [0.16, 0.569, 1.15]) b.block(0, h, mid, 0.067, 0.081, len, steelGray, steel)
      if (len > 1.48) b.wall(face * 0.051, 0.825, mid, 1.414, 0.341, (face * Math.PI) / 2, stop)
    }
    // Platforms 1/2 and 11 end over the slope from West Gate. Intersect
    // the local end plane with the well, instead of fencing across heads.
    const stair = ramps.find((r) => r.platform === p.number && r.to.y === p.y && r.from.x < x && r.to.x > x)
    if (stair) {
      const cross = across(stair, f.x, f.z)
      const delta = stair.dz * Math.sin(f.yaw) - stair.dx * Math.cos(f.yaw)
      const mid = -cross / delta,
        radius = (stair.w + 0.058) / Math.abs(delta)
      fence(-f.width / 2, mid - radius)
      fence(mid + radius, f.width / 2)
    } else fence(-f.width / 2, f.width / 2)
  }
}

function platformArt(scene: T.Scene) {
  const mezzanines = areas.filter((a) => a.y === 3)
  const units = platforms.map((p) => {
    const g = new T.Group(),
      b = new Bay(g)
    g.name = 'island-' + p.number
    g.position.y = p.y
    scene.add(g)
    canopy(b, p)
    furniture(b, p)
    b.finish()
    const casters = g.children.filter((m) => m.castShadow)
    return { g, p, casters }
  })
  return (pos: Pos) => {
    const mezzanine = pos.y === 3 && mezzanines.some((a) => contains(a, pos.x, pos.z, 0.2))
    for (const { g, p, casters } of units) {
      const f = platformAt(p, pos.x)
      const distance = Math.hypot(f.x - pos.x, f.z - pos.z)
      g.visible = p.y < 0 ? pos.y < -5 && distance < 89 : pos.y > 0 && !mezzanine && distance < 173
      for (const m of casters) m.castShadow = distance < 37
    }
  }
}
export function transport(scene: T.Scene) {
  const lift = flights(scene),
    rail = trains(scene),
    platform = platformArt(scene)
  return (time: number, p: Pos) => {
    lift(time, p)
    rail(time, p)
    platform(p)
  }
}
