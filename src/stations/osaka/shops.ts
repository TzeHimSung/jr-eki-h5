import { posters } from './posters.ts'
import * as T from 'three'
import { Batch, glass, glow, solid, steel, warm } from '../../core/art.ts'
import { type Rect } from '../../core/world.ts'
import { areas, obstacles, boundary, enclosure, walkY } from './world.ts'
import { printAtlas, Prints, type Tenant } from './retail-print.ts'
import { showroom } from './retail.ts'

function selection(a: Rect): Tenant[] {
  if (a.y < 0) return ['bento', 'patisserie', 'bags', 'coffee', 'wagashi', 'books', 'bakery']
  if (a.y === 0 && a.x0 > 200)
    return ['chocolate', 'perfume', 'wagashi', 'patisserie', 'bags', 'bento', 'coffee']
  if (a.y === 0 && a.z1 < 50)
    return ['bento', 'coffee', 'bakery', 'wagashi', 'books', 'patisserie', 'chocolate']
  if (a.y === 6 && a.z1 <= -150)
    return [
      'coffee',
      'patisserie',
      'knit',
      'books',
      'bags',
      'bakery',
      'perfume',
      'tailor',
      'chocolate',
      'dress',
      'wagashi',
    ]
  return ['bags', 'tailor', 'knit', 'coffee', 'perfume', 'dress', 'chocolate', 'books']
}

export function storefronts(scene: T.Scene) {
  const atlas = printAtlas()
  const pane = glass.clone()
  pane.side = T.FrontSide
  pane.opacity = 0.135
  pane.color.set(0xa3d5dc)
  // End bays use the full short face. Long runs stop at their partition walls.
  const depth = 2.66
  for (const [index, a] of obstacles.entries()) {
    const w = a.x1 - a.x0,
      d = a.z1 - a.z0
    const x = (a.x0 + a.x1) / 2,
      z = (a.z0 + a.z1) / 2
    const height = a.y === 0 ? 4.02 : 4.94
    const mix = selection(a)
    const count = Math.max(1, Math.round((Math.max(w, d) - 2 * depth) / 8.92))
    const length = (Math.max(w, d) - 2 * depth) / count

    // Keep both sides of each ~40 m section together. Small stock can disappear
    // earlier than the fascia, cabinets and backlighting without exposing holes.
    for (let start = 0; start < count; start += 5) {
      const shell = new Batch(scene),
        stock = new Batch(scene),
        prints = new Prints()
      const end = Math.min(start + 5, count)
      const center = (length * (start + end - count)) / 2
      const run = (end - start) * length
      shell.block(
        x + (w > d ? center : 0),
        a.y + height / 2,
        z + (w > d ? 0 : center),
        w > d ? run : w - 2 * depth,
        height,
        w > d ? d - 2 * depth : run,
        0x53473f,
      )
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2
        const dx = Math.round(Math.sin(angle)),
          dz = Math.round(Math.cos(angle))
        const long = (i % 2 === 0) === w > d
        if (!long && ((dx + dz > 0 && end !== count) || (dx + dz < 0 && start !== 0))) continue
        const n = long ? count : Math.max(1, Math.floor(Math.min(w, d) / 6))
        const width = long ? length : Math.min(w, d) / n
        for (let j = long ? start : 0; j < (long ? end : n); j++) {
          const offset = width * (j + 0.5 - n / 2)
          const X = x + (dx * w) / 2 + Math.abs(dz) * offset
          const Z = z + (dz * d) / 2 + Math.abs(dx) * offset
          // A party wall facing outside the public floor needs no merchandise.
          if (walkY(X + dx * 0.8, a.y, Z + dz * 0.8) === undefined) {
            shell.block(
              X - (dx * depth) / 2,
              a.y + height / 2,
              Z - (dz * depth) / 2,
              width,
              height,
              depth,
              0x644e43,
              solid,
              angle,
            )
            continue
          }
          const seed = 1 + index * 31 + i * 11 + j
          // Anchor each Grand Front South run at its gallery entrance, leaving
          // the remaining tenants in sequence rather than duplicating a window.
          const anchor =
            a.y === 6 && a.z0 === -273 && long ? mix.indexOf(X === -14 ? 'patisserie' : 'dress') : -1
          const key = mix[(anchor < 0 ? seed : anchor + n - j - 2 + mix.length) % mix.length]
          showroom(shell, stock, prints, pane, key, seed, X, a.y, Z, angle, width, height)
        }
      }
      prints.flush(shell, atlas)
      shell.finish(86)
      stock.finish(36)
    }
  }
}

export function borders(scene: T.Scene) {
  for (const a of areas) {
    if (
      (a.y === 6 && a.x0 === -120 && a.z1 === -78) ||
      a.style === 'paid' ||
      (a.y === 0 && a.style === 'hall') ||
      (a.y === -6 && a.style === 'underground')
    )
      continue
    const shell = enclosure(a)
    if (!shell) continue
    const { indoor, height: H, atrium } = shell
    const b = new Batch(scene)
    const y = a.y
    boundary(a, (x, z, X, Z, angle) => {
      const cx = (x + X) / 2,
        cz = (z + Z) / 2,
        length = Math.hypot(x - X, z - Z)
      const dx = Math.sin(angle),
        dz = Math.cos(angle)
      const lobby = y === 6 && a.z1 <= -110
      if (indoor && (!lobby || length > 10)) {
        const opaque = y === -6 || (y === 0 && Math.abs(z) < 35)
        b.block(
          cx,
          y + H / 2,
          cz,
          length,
          H,
          0.08,
          opaque ? 0xbbb1a3 : 0x86b6ca,
          opaque ? solid : glass,
          angle,
        )
        for (const j of [0.13, H - 0.18, H * 0.72])
          b.block(cx, y + j, cz, length, 0.14, 0.24, 0x6e6f78, steel, angle)
        const n = Math.ceil(length / 3.3)
        for (let k = 0; k < n; k++) {
          const m = (k + 0.5) / n,
            px = x + (X - x) * m,
            pz = z + (Z - z) * m
          b.block(px, y + H / 2, pz, 0.18, H, 0.2, 0x455067, steel, angle)
          if (opaque && k % 3 === 1) {
            b.wall(
              px - dx * 0.116,
              y + H * 0.49,
              pz - dz * 0.116,
              Math.min(length, 1.98),
              2.64,
              angle + Math.PI,
              posters[(k + Math.floor(Math.abs(x))) % 5],
            )
          }
        }
      } else {
        b.block(cx, y + 0.52, cz, length, 1.05, 0.075, 0x7eabca, glass, angle)
        for (const j of [0.16, 1.08])
          b.block(cx, y + j, cz, length, 0.08, 0.11, j < 1 ? 0x7c8899 : warm, j < 1 ? steel : glow, angle)
        for (let k = 0; k < length; k += 2.25)
          b.block(
            x + ((X - x) * k) / length,
            y + 0.54,
            z + ((Z - z) * k) / length,
            0.066,
            1.08,
            0.066,
            0x536576,
          )
      }
    })
    if (indoor) {
      const cx = (a.x1 + a.x0) / 2,
        cz = (a.z1 + a.z0) / 2,
        w = a.x1 - a.x0,
        d = a.z1 - a.z0
      if (!atrium) b.block(cx, y + H + 0.035, cz, w, 0.12, d, 0x988f8a)
      if (!atrium) {
        for (let k = a.x0 + 1; k < a.x1; k += 3) {
          b.block(k, y + H - 0.096, cz, 0.145, 0.13, d, 0x655e5a)
          for (let j = a.z0 + 2; j < a.z1 - 1; j += 5)
            b.block(k, y + H - 0.18, j, 0.24, 0.065, 2.18, 0xfff7e4, glow)
        }
      }
    }
    b.finish(75)
  }
}
