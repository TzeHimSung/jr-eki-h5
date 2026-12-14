import * as T from 'three'
import { Batch, dark, glow, steel, steelGray, warm, solid, rand, board } from '../../core/art.ts'
import { ramps, type Pos } from './world.ts'

function escalators(scene: T.Scene) {
  const units = ramps.map((r) => {
    const group = new T.Group()
    scene.add(group)
    const b = new Batch(group)
    const dir = Math.sign(r.to - r.from)
    for (const x of [r.x - r.w, r.x + r.w]) {
      b.pipe(x, r.y - 0.2, r.from, x, r.y + 5.8, r.to, 0.29, dark, solid, true)
      b.pipe(x, r.y + 1, r.from, x, r.y + 7, r.to, 0.14, 0x0d1821)
      b.pipe(x, r.y + 0.87, r.from, x, r.y + 6.87, r.to, 0.063, 0xffe9bf, glow)
      for (let i = 0; i <= 24; i++) {
        b.block(x, r.y + i * 0.25 + 0.41, r.from + i * 0.5 * dir, 0.12, 0.92, 0.52, steelGray, steel)
      }
    }
    b.block(
      r.x,
      r.y + 2.68,
      (r.from + r.to) / 2,
      r.w * 2,
      0.32,
      13.45,
      0x394655,
      steel,
      0,
      -dir * Math.atan(0.5),
    )
    const steps: T.Group[] = []
    for (const s of [1, -1]) {
      const X = r.x + s * 3
      // The outside half is a moving stair. The inside is a normal stepped walkway.
      const g = new T.Group()
      steps.push(g)
      group.add(g)
      const detail = new Batch(g)
      for (let j = 0; j < 32; j++) {
        const z = r.from + (j + 0.5) * dir * 0.375
        const h = r.y + (j + 0.5) * 0.1875 - 0.095
        b.block(r.x + s * 1.0, h, z, 2.0, 0.19, 0.38, 0x9aa6af)
        b.block(r.x + s * 1.0, h + 0.097, z - dir * 0.16, 1.88, 0.009, 0.037, warm, glow)
        detail.block(X, h, z, 1.91, 0.19, 0.38, 0x424955, steel)
        detail.block(X, h + 0.096, z - dir * 0.164, 1.91, 0.009, 0.043, 0xeab845, glow)
        for (const d of [-0.88, 0.88]) detail.block(X + d, h + 0.096, z, 0.044, 0.01, 0.35, 0xf2bc4c, glow)
      }
      for (const i of [0, 1]) {
        const z = i ? r.to : r.from,
          y = r.y + 6 * i
        b.block(X, y + 0.017, z, 1.94, 0.036, 0.5, steelGray, steel)
        b.block(X, y + 0.039, z, 1.91, 0.014, 0.076, (s === 1) !== !!i ? 0x60dfbc : 0xff6146, glow)
      }
      b.pipe(r.x + s * 2, r.y + 0.12, r.from, r.x + s * 2, r.y + 6.12, r.to, 0.04, 0xffe1a1)
      detail.finish()
    }
    b.finish()
    return { group, steps, r, dir }
  })
  return (t: number, p: Pos) => {
    for (const { group, steps, r, dir } of units) {
      group.visible = Math.abs(p.y - r.y) < 15 && Math.hypot(p.x - r.x, p.z - r.from) < 105
      if (group.visible)
        steps.forEach((g, i) => {
          const off = ((t * 1.03) % 0.375) * (i === 0 ? 1 : -1)
          g.position.set(0, 0.5 * off, dir * off)
        })
    }
  }
}
function commuter(stripe: number, variant: number) {
  const g = new T.Group()
  const b = new Batch(g)
  const metal = 0xb2bdc7,
    window = 0x193147
  const dest = board(variant ? '新快速　京都' : '大阪環状線', '', '#0b1722', '#ffd18c')
  for (let j = -2; j <= 2; j++) {
    const x = j * 18
    b.block(x, 7.29, 0, 17.82, 3.1, 2.94, metal, steel)
    b.block(x, 9, 0, 17.74, 0.36, 2.83, 0x8794a1)
    b.block(x, 5.68, 0, 16, 0.58, 2.43, dark)
    for (const k of [-4, 4]) b.block(x + k, 9.32, 0, 4, 0.36, 1.71, 0x848a96)
    for (const side of [-1, 1]) {
      const z = 1.486 * side
      b.block(x, 7.65, z, 17.67, 1.46, 0.05, window)
      b.block(x, 6.67, z, 17.76, 0.35, 0.05, stripe, glow)
      b.block(x, 8.64, z, 17.76, 0.098, 0.05, stripe)
      for (let i = -5; i <= 5; i++) {
        const X = x + i * 1.53
        if (i % 4 === 0) {
          b.block(X, 7.13, z + side * 0.03, 1.49, 2.46, 0.05, 0x8d9ba6, steel)
          for (const k of [-1, 1])
            b.block(X + k * 0.37, 7.55, z + side * 0.065, 0.46, 0.91, 0.04, 0xc2d4d2, glow)
          b.block(X, 7.13, z + side * 0.075, 0.035, 2.39, 0.02, dark)
        } else {
          b.block(X, 7.66, z + side * 0.03, 1.32, 1.12, 0.05, rand() < 0.66 ? 0xe7d7bc : 0x96b7bc, glow)
          b.block(X, 7.91, z + side * 0.06, 1.31, 0.047, 0.03, window)
          if (rand() > 0.37) b.dot(X, 7.22, z + side * 0.066, 0.46, 0.65, 0.04, 0x3e4757, solid, true)
        }
      }
    }
  }
  for (const d of [-1, 1]) {
    const x = d * 44.94
    b.block(x, 7.45, 0, 0.18, 2.86, 2.87, 0x102331, steel)
    b.block(x + 0.1 * d, 6.55, 0, 0.04, 0.43, 2.88, stripe, glow)
    b.block(x + 0.1 * d, 7.6, 0, 0.04, 1.07, 2.65, 0x425763, steel)
    b.wall(x + 0.13 * d, 8.42, 0, 1.98, 0.41, (d * Math.PI) / 2, dest)
    for (const z of [-1.04, 1.04])
      b.block(x + 0.13 * d, 6.99, z, 0.1, 0.17, 0.35, d === 1 ? 0xfff7cf : 0xfa6250, glow)
  }
  b.finish()
  return g
}
function vehicle(color: number) {
  const g = new T.Group(),
    b = new Batch(g)
  b.block(0, 0.62, 0, 1.83, 0.84, 4.29, color, steel)
  b.block(0, 1.26, -0.17, 1.65, 0.62, 2.32, 0x25364d, steel)
  b.block(0, 1.61, -0.17, 1.68, 0.1, 2.4, color, steel)
  for (const d of [-1, 1]) {
    for (const k of [-1, 1]) b.block(0.93 * d, 0.36, k * 1.41, 0.22, 0.68, 0.72, 0x122135)
    b.block(0.59 * d, 0.7, 2.15, 0.52, 0.19, 0.04, 0xffedd4, glow)
    b.block(0.59 * d, 0.7, -2.15, 0.52, 0.2, 0.04, 0xfe4a30, glow)
  }
  b.finish()
  return g
}
export function transport(scene: T.Scene) {
  const lift = escalators(scene)
  const trains = [0xff7f34, 0x428aff, 0xf5b545, 0x51ccbf].map((color, i) => {
    const g = commuter(color, i % 2)
    scene.add(g)
    return g
  })
  const cars = [0xd4e0e6, 0xbe3437, 0x496672, 0xffffff, 0x9caabb, 0x28343c, 0xd8d6bf, 0x1f3449].map(
    (color, i) => {
      const g = vehicle(color)
      scene.add(g)
      g.rotation.y = i % 2 ? Math.PI : 0
      return g
    },
  )
  return (t: number, p: Pos) => {
    lift(t, p)
    for (const [i, g] of trains.entries()) {
      g.visible = p.y > 3 && Math.abs(p.z) < 73 && Math.abs(p.x) < 116
      const phase = (t + 6 + i * 6.6) % 34
      const offset = phase < 11 ? -149 * (1 - phase / 11) ** 2 : phase < 22 ? 0 : 149 * ((phase - 22) / 12) ** 2
      g.position.set(offset * (i % 2 ? -1 : 1), 0, [-20, 0, 10, 30][i])
    }
    cars.forEach((g, i) => {
      const dir = i % 2 ? 1 : -1
      const z = -dir * (((t * (6.5 + i * 0.31) + i * 41) % 210) - 105)
      g.position.set(89 + dir * 2.6, 0, z)
      g.visible = p.y >= 0 && p.x > 14 && Math.abs(p.z) < 90
    })
  }
}
