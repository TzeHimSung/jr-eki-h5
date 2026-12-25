import * as T from 'three'
import { Batch, canvas, contact, glow, glass, label, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import { northEntry, entranceZ, entryGlass, lucuaDoors, lucua, lucuaBays } from './lucuaLayout.ts'
import { lucuaGround } from './lucuaGround.ts'
import { lucuaEastCeil2Wells, subtractRects } from './lucuaEastMidLayout.ts'
import { drawArrow } from '../../signage/index.ts'

const black = 0x222225,
  bead = 0x958369,
  pink = 0xda3c76,
  cream = 0xe7e4df
const pi = Math.PI
const shade = new T.CylinderGeometry(0.5, 0.5, 1, 12)

function entryName() {
  const map = canvas(1152, 252, (c) => {
    c.fillStyle = '#222328'
    c.fillRect(0, 0, 1152, 252)
    for (let i = 0; i < 5; i++) {
      const x = 217 + i * 180
      label(c, 'LUCUA'[i], x, 124, 206, '#b42f56', 560, 'center', 154)
      label(c, 'LUCUA'[i], x, 118, 201, '#fa7c9e', 560, 'center', 152)
    }
  })
  const m = new T.MeshBasicMaterial({ map, color: new T.Color(1.69, 1.45, 1.53), toneMapped: false })
  m.name = 'LUCUA doorway'
  return m
}
function door(b: Batch, center: number, w: number, z: number, mark: T.Material) {
  b.block(center, 3.513, z, w, 1.018, 0.223, 0x21282a, steel)
  b.block(center, 2.934, z, w, 0.144, 0.261, black, steel)
  b.block(center, 2.898, z + 0.142, w, 0.128, 0.032, 0xfffcf3, glow)
  for (const side of [-1, 1]) {
    b.wall(center, 3.476, z + side * 0.118, 3.239, 0.754, side > 0 ? 0 : pi, mark)
    b.block(center + side * (w / 2 - 0.04), 3.493, z, 0.078, 1.084, 0.265, steelGray, steel)
    b.block(center, 0.012, z + side * 0.246, w, 0.012, 0.044, bead, steel)
  }
}

// The two escalator wells look down onto the lower shop aisle. The metal
// returns are outside the belt widths and stop at the landing, including
// at the top of the downward belt.
function direction(upper: boolean) {
  const map = canvas(1120, 236, (c) => {
    c.fillStyle = '#1b191b'
    c.fillRect(0, 0, 1120, 236)
    c.fillStyle = '#ac2358'
    c.fillRect(17, 20, 181, 194)
    label(c, upper ? '1F' : '2F', 108, 119, 99, 'white', 590, 'center')
    label(c, upper ? 'スイーツ・雑貨' : 'ファッション', 256, 75, 61, '#fffaf1')
    label(c, upper ? 'Sweets & Accessories' : 'Fashion', 261, 159, 34, '#f6e8dc', 570)
    c.strokeStyle = '#fff7e9'
    c.lineWidth = 12
    c.beginPath()
    c.moveTo(853, upper ? 48 : 177)
    c.lineTo(912, upper ? 48 : 177)
    c.lineTo(1014, upper ? 177 : 48)
    c.lineTo(1072, upper ? 177 : 48)
    c.stroke()
    drawArrow(c, 921, upper ? 152 : 76, 86, upper ? 'downRight' : 'upRight', '#ffffff')
  })
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.name = upper ? 'LUCUA to 1F' : 'LUCUA to 2F'
  return material
}
function well(g: T.Group, r: Ramp, signs: T.Material[]) {
  const local = new T.Group(),
    b = new Batch(local)
  local.name = 'LUCUA escalator well'
  g.add(local)
  local.rotation.y = Math.atan2(r.dx, r.dz)
  local.position.copy(r.from)
  const { length: l, w } = r
  const width = w + 0.092
  const zinc = 0x988d85
  for (const end of [0, 1]) {
    const z = end ? l + 1.29 : -1.29,
      h = 3.03 + 6 * end
    const top = end ? 11.084 : 4.012
    b.block(0, h, z, 2.811, 0.622, 0.16, black, steel)
    b.wall(0, h, z + (end ? 0.085 : -0.085), 2.736, 0.577, end ? 0 : pi, signs[end])
    for (const d of [-1, 1]) {
      b.block(d * 0.948, (h + 0.284 + top) * 0.5, z, 0.044, top - h - 0.284, 0.044, steelGray, steel)
      b.block(d * 0.948, top - 0.034, z, 0.186, 0.072, 0.13, black, steel)
    }
    b.block(0, h - 0.311, z, 2.708, 0.016, 0.096, warm, glow)
  }
  for (const d of [-1, 1]) {
    const x = width * d
    b.block(x, 4.921, l / 2, 0.137, 1.884, l, 0xbdbbb2)
    for (let i = 0; i < 10; i++) {
      const z = (l * (i + 0.5)) / 10
      b.block(x - 0.073 * d, 4.844, z, 0.029, 1.632, l / 10 - 0.014, 0xd5d3c8, steel)
      b.block(x - 0.084 * d, 4.154, z, 0.034, 0.043, l / 10 - 0.014, 0xffecd3, glow)
    }
    b.block(x, 5.842, l / 2, 0.225, 0.291, l, zinc, steel)
    b.block(x, 5.677, l / 2, 0.195, 0.043, l, 0xffeee1, glow)
    b.block(x, 6.119, l / 2, 0.142, 0.227, l, 0xa8a599, steel)
    b.block(x, 6.596, l / 2, 0.032, 0.81, l - 0.17, 0x9fb1b9, glass)
    b.block(x, 7.064, l / 2, 0.119, 0.091, l, 0x534439, steel)
    for (let i = 0; i <= 10; i++) {
      const z = ((l - 0.082) * i) / 10 + 0.041
      b.block(x, 6.617, z, 0.064, 0.872, 0.062, steelGray, steel)
      b.block(x, 6.239, z, 0.094, 0.117, 0.095, bead, steel)
    }
  }
  b.block(0, 4.908, -0.058, width * 2, 1.918, 0.099, 0xc0bcb7, steel)
  b.block(0, 4.921, l + 0.073, width * 2, 1.884, 0.136, 0xc4c0bb)
  b.block(0, 6.579, -0.069, width * 2, 1.02, 0.033, 0x92afb1, glass)
  b.block(0, 6.112, -0.068, width * 2 + 0.118, 0.218, 0.141, steelGray, steel)
  b.block(0, 7.061, -0.058, width * 2 + 0.122, 0.099, 0.131, 0x504335, steel)
  for (let i = -1; i <= 1; i++) b.block(i * w, 6.613, -0.069, 0.058, 0.873, 0.066, steelGray, steel)
  b.finish()
}

function ceiling(g: T.Group) {
  const b = new Batch(g)
  const rect = (x: number, z: number, X: number, Z: number) => [
    new T.Vector2(x, z),
    new T.Vector2(X, z),
    new T.Vector2(X, Z),
    new T.Vector2(x, Z),
  ]
  const outline = new T.Shape(rect(16.292, -82.22, 109.086, -60))
  const marks = [direction(false), direction(true)]
  for (const r of lucua.ramps) {
    const x0 = Math.min(r.from.x, r.to.x),
      x1 = Math.max(r.from.x, r.to.x)
    outline.holes.push(new T.Path(rect(x0, r.from.z - r.w - 0.042, x1, r.to.z + r.w + 0.042)))
    well(g, r, marks)
  }
  const texture = canvas(512, 512, (c) => {
    c.fillStyle = '#fffdfa'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#818180'
    for (let j = 0; j < 8; j++) {
      c.fillRect(0, j * 64, 512, 0.84)
      if (!(j % 2)) c.fillRect(j * 64, 0, 1.06, 512)
    }
  })
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(1 / 4.7, 1 / 4.7)
  const mat = new T.MeshStandardMaterial({ map: texture, metalness: 0.22, roughness: 0.546 })
  const slab = new T.ShapeGeometry(outline)
  const soffit = new T.Mesh(slab, mat)
  soffit.name = 'LUCUA return ceiling'
  soffit.rotation.x = pi / 2
  soffit.position.y = 4.004
  g.add(soffit)
  // The glass storefronts look out onto the recessed JR passage lights.
  for (const d of [-1, 1]) {
    const center = -64.71
    b.block(62.682, 3.913, center + d * 1.932, 92.68, 0.186, 1.591, cream)
    b.block(62.682, 3.809, center + d * 1.143, 92.68, 0.047, 0.134, bead, steel)
    b.block(62.682, 3.925, center + d * 0.99, 92.68, 0.032, 0.249, 0xffeace, glow)
  }
  // Small warm spots and offset equipment rails on both shop aisles.
  for (const [y, z, h] of [
    [0, -75.347, 3.978],
    [6, -74.846, 11.062],
  ]) {
    for (const d of [-1, 1]) {
      const line = z + d * 1.054
      b.block(62.772, h - 0.024, line, 89.209, 0.086, 0.084, 0x857b6f, steel)
      for (let i = 0; i < 33; i++) {
        const x = 19.704 + 2.7 * i
        b.block(x, h - 0.082, line, 0.183, 0.113, 0.183, 0x514e47, steel, 0, 0, 0, shade)
        b.block(x, h - 0.14, line, 0.123, 0.01, 0.123, warm, glow, 0, 0, 0, shade)
      }
    }
    b.block(62.76, h - 0.058, z, 89.137, 0.029, 0.087, 0xfff7eb, glow)
    for (let i = 0; i < 22; i++) {
      const x = 20.728 + i * 4.021
      b.block(x, h - 0.041, z + 0.549, 0.673, 0.045, 0.394, 0x757576)
      for (let n = 0; n < 5; n++)
        b.block(x, h - 0.069, z + 0.414 + n * 0.064, 0.58, 0.018, 0.042, 0xc7c4ba, steel)
    }
    if (y === 6) {
      for (const tile of subtractRects(
        [{ x0: 62.72 - 89.144 / 2, x1: 62.72 + 89.144 / 2, z0: -71.56 - 21.25 / 2, z1: -71.56 + 21.25 / 2 }],
        lucuaEastCeil2Wells,
      )) {
        b.block(
          (tile.x0 + tile.x1) / 2,
          h + 0.032,
          (tile.z0 + tile.z1) / 2,
          tile.x1 - tile.x0,
          0.064,
          tile.z1 - tile.z0,
          0xe3e3dc,
          mat,
        )
      }
      for (let k = 0; k < 10; k++) {
        const x = 22.79 + k * 8.997
        for (const Z of [-70.487, -73.06]) {
          if (
            lucuaEastCeil2Wells.some(
              (w) => x + 6.751 / 2 + 0.04 > w.x0 && x - 6.751 / 2 - 0.04 < w.x1 && Z + 0.08 > w.z0 && Z - 0.08 < w.z1,
            )
          )
            continue
          b.block(x, h - 0.04, Z, 6.751, 0.086, 0.112, black, steel)
          b.block(x, h - 0.095, Z, 6.672, 0.029, 0.071, 0xffecdc, glow)
        }
      }
    }
  }
  for (const { x0, x1, z0, z1 } of lucuaBays)
    b.block((x0 + x1) / 2, 3.956, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, 0x938873)
  b.finish()
}

function front(g: T.Group, mark: T.Material) {
  const b = new Batch(g),
    pane = glass.clone()
  pane.opacity = 0.125
  pane.color.setHex(0xa6bfbf)
  const z = entranceZ
  for (const [a, c] of entryGlass) {
    const w = c - a,
      x = (a + c) / 2,
      n = Math.ceil(w / 1.27)
    b.block(x, 1.94, z, w, 3.846, 0.026, 0xc8dbd5, pane)
    for (let i = 0; i <= n; i++) {
      const v = a + 0.047 + ((w - 0.094) * i) / n
      b.block(v, 1.992, z, 0.067, 3.957, 0.148, black, steel)
      b.block(v, 1.973, z + 0.081, 0.028, 3.846, 0.021, bead, steel)
    }
    for (const h of [0.117, 0.832, 2.932, 3.957])
      b.block(x, h, z, w, h < 0.2 ? 0.219 : 0.046, 0.131, black, steel)
    b.block(x, 1.379, z, w, 0.035, 0.044, 0xeff2eb)
    b.block(x, 2.893, z + 0.092, w, 0.101, 0.045, 0xfff9f2, glow)
  }
  door(b, (northEntry[0] + northEntry[1]) / 2, northEntry[1] - northEntry[0], -82.136, mark)
  for (const [a, c] of lucuaDoors) {
    door(b, (a + c) / 2, c - a, z, mark)
    // The darker entries sit flush with the station floor.
    b.block((a + c) / 2, 0.009, z - 0.81, c - a - 0.07, 0.009, 1.443, 0x555454)
    for (let j = 0; j < 18; j++)
      b.block((a + c) / 2, 0.016, z - 0.16 - j * 0.076, c - a - 0.123, 0.008, 0.019, 0x373635)
  }
  // The east end is drawn with the Carillon Plaza lift frontage.
  {
    const x = 22.63
    b.block(x, 9.853, -74.411, 0.221, 0.838, 5.386, black)
    b.block(x, 9.38, -74.411, 0.26, 0.111, 5.38, 0xfff4e8, glow)
    for (const d of [-1, 1]) {
      b.wall(x + d * 0.117, 9.872, -74.411, 3.77, 0.711, (d * pi) / 2, mark)
      b.block(x, 10.68, -74.411 + d * 2.337, 0.049, 0.856, 0.047, steelGray, steel)
    }
  }
  b.finish()
}

function apron(g: T.Group) {
  const b = new Batch(g)
  // The public elevated connection lies north of the 2F leases.
  // Keep its vertical fins tight to the datum at w974021327.
  for (const [y, x0, x1, z, h] of [
    [0, 19.47, northEntry[0], -82.161, 3.996],
    [0, northEntry[1], 107.88, -82.161, 3.996],
    [6, 23.36, 115.62, -82.049, 5.091],
  ]) {
    const w = x1 - x0,
      x = (x0 + x1) / 2
    b.block(x, y + h / 2, z, w, h, 0.057, y ? 0x534d4c : 0x797a77)
    const count = Math.round(w / 1.548)
    for (let i = 0; i < count; i++) {
      const u = x0 + ((i + 0.5) * w) / count
      b.block(u, y + h / 2, z - 0.039, w / count - 0.021, h - 0.217, 0.035, y ? 0x958772 : 0xb7b5ae, steel)
      if (y === 0) {
        b.block(u, 2.065, z - 0.067, w / count - 0.143, 1.716, 0.033, 0x575b60, steel)
        b.block(u, 2.049, z - 0.088, w / count - 0.186, 1.625, 0.026, 0x92a099, glass)
      } else {
        for (let k = 0; k < 5; k++)
          b.block(u + (k - 2) * 0.295, y + h * 0.5, z - 0.087, 0.067, h - 0.279, 0.105, 0xb2a694, steel)
      }
    }
    for (const a of [0.147, h - 0.119]) {
      b.block(x, y + a, z - 0.113, w, 0.223, 0.145, black, steel)
      b.block(x, y + a - 0.02, z - 0.195, w - 0.051, 0.036, 0.056, 0xffedcf, glow)
    }
    contact(b, x, y, z, w, 0.872)
  }
  for (const x of [31, 67, 88.18]) {
    b.block(x, 8.563, -82.232, 6.188, 1.257, 0.118, 0x2a2625)
    b.block(x, 8.072, -82.294, 5.414, 0.055, 0.015, pink, glow)
  }
  b.finish()
}

export function lucuaArt(scene: T.Scene) {
  const shops = new T.Group(),
    gallery = new T.Group()
  shops.name = 'LUCUA East shops'
  gallery.name = 'LUCUA East gallery'
  scene.add(shops, gallery)
  lucuaGround(shops)
  const mark = entryName()
  front(gallery, mark)
  ceiling(gallery)
  apron(gallery)
  const lettering = new Batch(gallery)
  for (const x of [31, 67, 88.18]) lettering.wall(x, 8.631, -82.3, 4.67, 0.942, pi, mark)
  lettering.finish()
  return (p: Pos) => {
    const nearby = p.x > -70 && p.x < 202 && Math.abs(p.z + 75) < 93
    shops.visible = nearby && p.y >= -1 && p.y < 7.14
    gallery.visible = nearby && p.y >= -1 && p.y < 13.2
  }
}
