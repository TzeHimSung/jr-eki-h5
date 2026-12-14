import * as T from 'three'
import { Batch, board, glass, glow, steel, steelGray, warm, solid } from '../../core/art.ts'
import { ramps, platformCenters, type Pos } from './world.ts'
import { trains } from './trains.ts'

// Local +Z points uphill, local +X is the uphill belt. All visible treads
// follow the same grade as the continuous walking surface.
function flights(scene: T.Scene) {
  const units = ramps.map((r) => {
    const group = new T.Group()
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
    for (const x of r.moving ? [-w, -w * 0.5, w * 0.5, w] : [-w, w]) {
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
          s = k ? 1 : -1
        b.pipe(x, y + 1.03, z, x, y + 1.03, z + s * 0.48, 0.09, 0x182023, steel)
        b.pipe(x, y + 1.03, z + s * 0.48, x, y + 0.79, z + s * 0.71, 0.09, 0x182023, steel)
        b.pipe(x, y + 0.8, z + s * 0.7, x, y + 0.08, z + s * 0.7, 0.09, 0x182023, steel)
        b.block(x, y + 0.49, z + s * 0.27, 0.15, 0.9, 0.62, 0xa3abb0, steel)
        if (r.moving)
          b.block(x, y + 0.4, z + s * 0.59, 0.125, 0.14, 0.022, x > 0 !== !!k ? 0x66ffb5 : 0xff4436, glow)
      }
    }
    const width = r.moving ? w : 2 * w
    for (let j = 0; j < n; j++) {
      b.block(0, j * rise, (j + 0.5) * run, width, rise, run + 0.004, 0xafa9a2)
      b.block(0, (j + 0.5) * rise + 0.005, j * run + 0.042, width - 0.12, 0.01, 0.043, 0x4b4842)
      b.block(0, (j + 0.5) * rise + 0.009, j * run + 0.095, width - 0.12, 0.01, 0.018, 0xfee8bb, glow)
    }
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
          const x = s * 0.75 * w,
            ww = 0.5 * w - 0.09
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
    return { group, belts, r, run, rise }
  })
  return (t: number, p: Pos) => {
    for (const { group, belts, r, run, rise } of units) {
      group.visible =
        Math.hypot(p.x - r.from.x, p.z - r.from.z) < 120 && p.y >= r.from.y - 2 && p.y <= r.to.y + 8
      if (group.visible)
        for (const { belt, s } of belts) {
          const d = ((t * 1.03) % run) * s
          belt.position.set(0, (d * rise) / run, d)
        }
    }
  }
}
function platforms(scene: T.Scene) {
  const units = platformCenters.map(({ x, y, z, length, axis, number }) => {
    const g = new T.Group(),
      b = new Batch(g)
    g.position.set(x, y, z)
    if (axis === 'z') g.rotation.y = -Math.PI / 2
    scene.add(g)
    // Steel supports and translucent roof panels above the islands.
    const underground = y < 0
    const top = underground ? 4.68 : 4.94
    for (let i = -length + 5; i < length; i += 10) {
      if (!underground && i >= -13 && i <= 36) continue
      if ((underground && Math.abs(Math.abs(i) - 25) <= 6) || (!underground && Math.abs(i - 40) < 10))
        continue
      b.block(i, top, 0, 9.99, 0.18, underground ? 16 : 8.9, underground ? 0xdddeda : 0x8e9ba6, solid)
      b.block(i, top - 0.26, 0, 0.15, 0.37, 8.74, 0x525f68, steel)
      for (const s of [-1, 1]) {
        b.block(i, top - 0.36, 2.43 * s, 9.91, 0.1, 0.28, 0x383a3d, steel)
        b.block(i, top - 0.425, 2.43 * s, 8.85, 0.05, 0.18, underground ? 0xfffbeb : 0xffe8c6, glow)
        b.pipe(i - 5, top - 0.22, s * 3.8, i + 5, top - 0.22, s * 3.8, 0.07, steelGray)
        for (let j = 0; j < 5; j++) b.block(i - 4 + j * 2, top - 0.125, 2.18 * s, 0.046, 0.09, 4.31, 0x647582)
      }
    }
    if (underground) {
      for (const d of [-1, 1]) b.block(0, 2.3, 8 * d, 2 * length, 4.75, 0.16, 0x505e66, steel)
    }
    for (const u of underground ? [-75, 3, 80] : [-130, -74, -14, 70, 120]) {
      for (const dx of [-0.145, 0.145]) b.block(u + dx, 2.28, 0, 0.056, 4.56, 0.42, 0x9ba8af, steel)
      b.block(u, 2.28, 0, 0.28, 4.56, 0.08, 0x75818a, steel)
      b.block(u, 0.3, 0, 0.46, 0.61, 0.52, 0x474e54, steel)
      for (const s of [-1, 1]) {
        b.pipe(u, 3.15, 0, u, top - 0.43, s * 2, 0.13, steelGray, steel)
        b.block(u, 1.85, s * 0.23, 0.34, 0.96, 0.045, 0x155498)
        b.wall(u, 1.81, s * 0.26, 0.31, 0.6, s === 1 ? 0 : Math.PI, board('大 阪', 'OSAKA', '#15417b'))
        b.block(u + s * 1.1, 0.4, 0, 1.67, 0.16, 0.61, 0x8e6c4b)
        b.block(u + s * 1.1, 0.24, 0, 1.44, 0.36, 0.12, 0x666a6b, steel)
        for (let j = 0; j < 3; j++) {
          const px = u + s * (0.56 + j * 0.55)
          b.block(px, 0.53, 0, 0.51, 0.09, 0.59, 0x5b8085)
          b.block(px, 0.79, -0.25, 0.51, 0.55, 0.086, 0x597580, solid, 0, -0.15)
          b.pipe(px + 0.24, 0.53, 0.18, px + 0.24, 0.68, -0.24, 0.043, 0x969ca0, steel)
        }
        b.wall(
          u,
          3.22,
          s * 0.29,
          3.7,
          0.82,
          s === 1 ? 0 : Math.PI,
          board(
            '大阪　おおさか',
            'Osaka   /   ' + (underground ? 'うめきた' : '大阪駅'),
            '#f3f4ed',
            '#182937',
          ),
        )
      }
    }
    b.finish()
    return { g, x, y, z, number }
  })
  return (p: Pos) => {
    for (const { g, x, y, z } of units)
      g.visible = y < 0 ? p.y < -5 && Math.abs(p.x - x) < 50 : p.y > 0 && Math.abs(p.z - z) < 175
  }
}
export function transport(scene: T.Scene) {
  const lift = flights(scene),
    rail = trains(scene),
    platform = platforms(scene)
  return (time: number, p: Pos) => {
    lift(time, p)
    rail(time, p)
    platform(p)
  }
}
