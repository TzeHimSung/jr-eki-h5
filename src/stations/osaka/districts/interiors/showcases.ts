import * as T from 'three'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
import { Batch, glass, glow, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Pos } from '../../../../core/world.ts'
import { Prints, printAtlas, storeSigns } from './retail-print.ts'
import { foodCounter } from './foodCounter.ts'
import { showroom } from './retail.ts'
import type { Run } from './retailRows.ts'

// Rotate a whole row rather than rounding the individual casework to a
// compass direction. All named signs in a district use one texture sheet.
export function showcases(scene: T.Scene, rows: Run[], prefix: string) {
  const fascia = storeSigns(rows.flatMap((r) => r.stores))
  const prints = printAtlas(scene)
  const pane = glass.clone()
  pane.opacity = 0.149
  pane.side = T.FrontSide
  const groups = rows.map((r, i) => {
    const [x, z] = localPoint(r.site.x, r.site.z, r.site.yaw, r.x, r.z)
    const group = new T.Group()
    group.name = prefix + ' display ' + i
    group.position.set(x, 0, z)
    group.rotation.y = r.site.yaw + r.yaw
    scene.add(group)
    const b = new Batch(group),
      stock = new Batch(group),
      pr = new Prints(fascia)
    const pitch = r.length / r.stores.length
    const h = r.height ?? (r.y === 0 ? 5.6 : 5.31)
    const skin = Math.min(0.129, (r.depth - 2.65) * 0.86)
    b.block(0, r.y + h / 2, -(r.depth + 2.64 - skin) / 2, r.length - 0.14, h, r.depth - 2.64 - skin, 0x76695d)
    if (skin > 0.1) {
      // A public passage may see the back and the ends of a shop as
      // well as its fascia. Keep every reveal within the reserved lease.
      const end = r.depth - 2.67
      for (const d of [-1, 1]) {
        const x = d * (r.length / 2 - 0.037),
          z = -r.depth + end / 2
        b.block(x, r.y + h / 2, z, 0.063, h, end, 0xaf9f86)
        for (const offset of [0.16, h - 0.39])
          b.block(x, r.y + offset, z, 0.074, 0.119, end - 0.024, 0x534d47, steel)
        for (let j = 0.1; j < end; j += 0.56)
          b.block(x, r.y + h / 2, -r.depth + j, 0.067, h - 0.024, 0.024, 0x4f473c, steel)
      }
      const z = -r.depth
      const n = Math.ceil(r.length / 4.74),
        w = r.length / n
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5 - n / 2) * w
        b.block(u, r.y + h / 2, z + 0.089, w - 0.024, h - 0.018, 0.082, 0xc8b598)
        b.block(u, r.y + h - 0.42, z + 0.048, w, 0.126, 0.094, 0x6f665e, steel)
        b.block(u, r.y + h - 0.488, z + 0.026, w - 0.1, 0.041, 0.047, 0xffd597, glow)
        b.block(u, r.y + 0.137, z + 0.055, w, 0.264, 0.097, 0x57534d, steel)
        if (j % 4 === 1 && w > 3.4) {
          b.block(u, r.y + 1.258, z + 0.028, 1.7, 2.516, 0.045, 0x575958)
          b.block(u, r.y + 1.782, z + 0.009, 1.23, 0.45, 0.014, 0xa4afb1, steel)
          b.block(u, r.y + 0.94, z + 0.016, 0.066, 0.642, 0.029, 0xb7bfb9, steel)
        } else
          for (let k = 0; k < 8; k++) {
            const x = u + ((k - 3.5) * w) / 8
            b.block(x, r.y + h / 2, z + 0.046, 0.033, h - 0.65, 0.078, k % 3 ? 0x736651 : 0x494436, steel)
            if (k === 3 && j % 3 === 0)
              b.block(x + 0.059, r.y + 1.86, z + 0.024, 0.049, 1.875, 0.042, warm, glow)
          }
      }
    }
    for (const [k, [name, key]] of r.stores.entries()) {
      pr.select(name)
      if (r.meals) {
        foodCounter(b, stock, pr, r.stores[k], r.meals[k], (k + 0.5) * pitch - r.length / 2, r.y, pitch, h)
        continue
      }
      const fronts = Math.max(1, Math.ceil(pitch / 14))
      for (let j = 0; j < fronts; j++) {
        const offset = (k + (j + 0.5) / fronts) * pitch - r.length / 2
        showroom(
          b,
          stock,
          pr,
          pane,
          key,
          i * 13 + k * 3 + j + 106,
          offset,
          r.y,
          0,
          0,
          pitch / fronts,
          h,
          j === Math.floor(fronts / 2) || pitch / fronts >= 6.8,
          r.stores[k][2],
        )
      }
    }
    pr.flush(b, prints)
    b.finish(86)
    stock.finish(36)
    const radius = 79 + r.length / 2, y = r.y
    return visibleNear(group, p =>
      (y < 0 ? p.y < 0.2 : p.y > -1) && Math.abs(y - p.y) < 9 && Math.hypot(p.x - x, p.z - z) < radius,
    )
  })
  return (p: Pos) => {
    for (const update of groups) update(p)
  }
}
