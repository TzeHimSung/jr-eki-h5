import * as T from 'three'
import { Batch, type Color, dark, glow, random, solid, steel, warm } from '../../core/art.ts'
import { Prints, tenants, type Tenant } from './retail-print.ts'

const orb = new T.SphereGeometry(0.5, 10, 7)
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const flare = new T.CylinderGeometry(0.27, 0.5, 1, 14)
const handle = new T.TorusGeometry(0.42, 0.07, 5, 12, Math.PI)
const coat = new T.LatheGeometry(
  [
    new T.Vector2(0, 0),
    new T.Vector2(0.49, 0),
    new T.Vector2(0.37, 0.36),
    new T.Vector2(0.47, 0.78),
    new T.Vector2(0.41, 0.88),
    new T.Vector2(0.17, 0.96),
    new T.Vector2(0.18, 1),
    new T.Vector2(0, 1),
  ],
  12,
)
const brass = 0xe3b875,
  porcelain = 0xfff3da,
  espresso = 0x321f1d
const fabrics = [0xb36047, 0x224145, 0xd8af86, 0xffeed3, 0x9aa998, 0x384659, 0x683a42, 0xc58a45]
const wrapping = [0xf4daa1, 0xaa382c, 0x6e7751, 0x453441, 0xffefe2, 0xd68466]

export function showroom(
  shell: Batch,
  stock: Batch,
  print: Prints,
  pane: T.Material,
  key: Tenant,
  seed: number,
  x: number,
  y: number,
  z: number,
  angle: number,
  width: number,
  height: number,
) {
  // Local u runs left to right as seen from the gallery; depth runs into the lease.
  const sin = Math.round(Math.sin(angle)),
    cos = Math.round(Math.cos(angle))
  const X = (u: number, depth: number) => x + u * cos - depth * sin
  const Z = (u: number, depth: number) => z - u * sin - depth * cos
  function shape(b: Batch) {
    return (
      u: number,
      h: number,
      depth: number,
      w: number,
      H: number,
      d: number,
      color: Color,
      mat: T.Material = solid,
      geo?: T.BufferGeometry,
      roll = 0,
    ) => b.block(X(u, depth), y + h, Z(u, depth), w, H, d, color, mat, angle, 0, roll, geo)
  }
  const block = shape(shell),
    item = shape(stock)
  function decal(
    part: Parameters<Prints['add']>[1],
    u: number,
    h: number,
    depth: number,
    w: number,
    H: number,
  ) {
    print.add(key, part, X(u, depth), y + h, Z(u, depth), angle, w, H)
  }
  const rnd = random(seed * 197)
  const apparel = key === 'dress' || key === 'tailor' || key === 'knit'
  const boutique = apparel || key === 'bags' || key === 'perfume'
  const cafe = key === 'coffee'
  const japanese = key === 'wagashi' || key === 'bento'
  const wood = japanese ? 0xae7047 : boutique ? 0x76503b : cafe ? 0x54382a : 0x8d5033
  const trim = boutique ? brass : 0x373238
  const tint = tenants[key][2]
  const span = width - 0.16,
    top = height - (y === 0 ? 0.94 : 1.16)
  const side = seed % 2 ? 1 : -1

  // Full-height shopfront, stone reveal, recessed brass door hardware and glass.
  block(0, 0.062, 1.33, span, 0.12, 2.6, boutique ? 0xe5d1b7 : 0xac8568)
  block(0, top + 0.04, 1.34, span, 0.08, 2.58, 0x514139)
  block(0, top + (height - top) / 2, 1.34, width - 0.01, height - top, 2.62, tint)
  block(0, top + 0.019, 0.068, span, 0.036, 0.09, warm, glow)
  const signW = Math.min(span - 0.28, y === 0 ? 4.7 : 5.86)
  decal('sign', 0, (height + top) / 2, 0.018, signW, signW * 0.17)
  block(0, 0.14, 0.102, span, 0.1, 0.15, trim, steel)
  shell.wall(X(0, 0.114), y + top / 2, Z(0, 0.114), span, top - 0.04, angle, pane)
  for (const s of [-1, 1]) {
    block(s * (width / 2 - 0.078), top / 2, 1.34, 0.14, top, 2.64, boutique ? 0xc8a986 : wood)
    block(s * (width / 2 - 0.1), top / 2, 0.068, 0.16, top, 0.09, trim, steel)
    block(s * (width / 2 - 0.18), top / 2, 0.08, 0.027, top - 0.08, 0.04, warm, glow)
    block(s * span * 0.24, top / 2, 0.11, 0.044, top, 0.104, trim, steel)
    block(side * span * 0.365 + s * 0.061, 1.12, 0.06, 0.029, 0.69, 0.046, brass, steel)
  }
  block(side * span * 0.365, 1.23, 0.113, 0.016, 2.46, 0.028, trim, steel)
  block(side * span * 0.365, 2.47, 0.11, span * 0.25, 0.038, 0.054, trim, steel)
  block(0, top / 2, 2.62, span, top, 0.08, wood)
  decal('back', 0, top / 2, 2.568, span, top)

  if (japanese) {
    // Split noren with a two-tone woven hem above the service counter.
    const pitch = (span * 0.7) / 7
    const rail = -side * span * 0.094
    block(rail, top - 0.091, 0.254, pitch * 7 + 0.18, 0.047, 0.047, espresso)
    for (let i = -3; i <= 3; i++) {
      const u = rail + i * pitch
      const length = 0.51 + 0.026 * Math.abs(i)
      block(u, top - 0.091 - length / 2, 0.254, pitch - 0.03, length, 0.038, tint)
      for (const dy of [0.025, 0.083])
        block(u, top - 0.091 - length + dy, 0.231, pitch - 0.03, 0.017, 0.013, porcelain)
    }
  } else if (cafe || key === 'bakery' || key === 'patisserie') {
    const pitch = span / 23
    for (let i = -11; i <= 11; i++) {
      const color = i % 2 ? tint : 0xffe5ba
      shell.block(
        X(i * pitch, 0.416),
        y + top - 0.122,
        Z(i * pitch, 0.416),
        pitch,
        0.04,
        0.583,
        color,
        solid,
        angle,
        0.333,
      )
      block(i * pitch, top - 0.276, 0.147, pitch, 0.13, 0.042, color)
    }
  }

  // The canopy hangs above the merchandise, well in front of the wall washes.
  const lamps = cafe ? 3 : boutique ? 5 : 4
  for (let i = 0; i < lamps; i++) {
    const u = ((i + 0.5) / lamps - 0.5) * (span - 0.5)
    const h = top - (boutique ? 0.46 : 0.68) - (i % 2) * (japanese ? 0 : 0.21)
    const depth = 0.71 + rnd() * 0.34
    block(u, (top + h) / 2, depth, 0.016, top - h, 0.016, espresso)
    block(u, h + 0.08, depth, 0.1, 0.16, 0.1, brass, steel)
    item(u, h - 0.091, depth, 0.27, japanese ? 0.45 : 0.27, 0.27, porcelain, glow, orb)
    if (!boutique && !japanese) item(u, h - 0.03, depth, 0.43, 0.21, 0.43, tint, solid, flare)
    if (japanese) block(u, h - 0.31, depth, 0.12, 0.042, 0.12, espresso)
  }

  function ticket(u: number, h: number, depth: number, index: number) {
    block(u, h, depth, 0.328, 0.112, 0.035, espresso)
    decal(index % 4, u, h, depth - 0.021, 0.312, 0.094)
  }
  function bag(u: number, h: number, depth: number, c: Color) {
    item(u, h + 0.154, depth, 0.414, 0.304, 0.186, c)
    item(u, h + 0.205, depth - 0.094, 0.405, 0.135, 0.021, c)
    item(u, h + 0.146, depth - 0.113, 0.071, 0.056, 0.02, brass)
    item(u, h + 0.293, depth, 0.25, 0.28, 0.19, c, solid, handle)
  }
  function bottle(u: number, h: number, depth: number, c: Color, size: number) {
    item(u, h + size / 2, depth, 0.135, size, 0.115, c, solid, drum)
    item(u, h + size + 0.029, depth, 0.08, 0.072, 0.078, brass)
    item(u, h + size * 0.51, depth - 0.057, 0.086, size * 0.4, 0.018, porcelain)
  }

  // Back bar: asymmetric lit cabinets flanking a directory or café menu.
  const menuW = Math.min(2.15, span * 0.29)
  const center = side * span * 0.072
  block(center, 2.02, 2.48, menuW + 0.1, menuW * 0.67 + 0.1, 0.134, trim, steel)
  decal('menu', center, 2.02, 2.405, menuW, menuW * 0.67)
  for (const s of [-1, 1]) {
    const end = s * (span * 0.5 - 0.16)
    const begin = center + s * (menuW / 2 + 0.17)
    const mid = (begin + end) / 2,
      length = Math.abs(end - begin)
    for (const u of [begin, end]) block(u, 1.5, 2.356, 0.064, 2.78, 0.394, trim, steel)
    block(mid, 0.415, 2.36, length, 0.61, 0.39, wood)
    if (apparel && s === -side) {
      block(mid, 2.35, 2.23, length, 0.044, 0.044, brass, steel)
      const count = Math.floor(length / 0.19)
      for (let j = 0; j < count; j++) {
        const u = mid + (j - (count - 1) / 2) * 0.19
        const h = 0.82 + rnd() * 0.39
        const c = fabrics[(Math.floor(j / 3) + seed) % fabrics.length]
        item(u, 2.26, 2.23, 0.032, 0.155, 0.032, brass)
        item(u, 2.21 - h, 2.23, 0.184, h, 0.538, c, solid, coat)
        item(u, 1.88, 1.999, 0.091, 0.51, 0.081, c, solid, orb)
      }
      continue
    }
    for (let row = 0; row < 4; row++) {
      const h = 0.74 + row * 0.532
      block(mid, h, 2.312, length, 0.064, 0.472, wood)
      block(mid, h - 0.041, 2.095, length, 0.021, 0.034, warm, glow)
      const step = key === 'books' ? 0.106 : boutique && key !== 'perfume' ? 0.55 : 0.236
      const count = Math.floor((length - 0.083) / step)
      for (let j = 0; j < count; j++) {
        const u = mid + (j - (count - 1) / 2) * step
        const c = (boutique ? fabrics : wrapping)[(seed + row + Math.floor(j / 2)) % (boutique ? 8 : 6)]
        if (key === 'bags') bag(u, h + 0.032, 2.27, c)
        else if (key === 'perfume' || cafe) bottle(u, h + 0.032, 2.254, c, 0.18 + rnd() * 0.14)
        else if (apparel) {
          for (let k = 0; k < 4; k++)
            item(u, h + 0.072 + k * 0.079, 2.292, 0.45, 0.074, 0.356, k === 1 ? porcelain : c)
        } else {
          const H = 0.17 + rnd() * 0.22
          item(u, h + 0.032 + H / 2, 2.31, step * 0.9, H, 0.315, c)
          item(u, h + H * 0.73, 2.15, step * 0.83, 0.048, 0.013, porcelain)
        }
      }
    }
  }

  if (apparel) {
    // Freestanding dress forms, fitted bodices, belted coats and low shoe plinths.
    for (let i = -1; i <= 1; i++) {
      const u = -side * 0.117 * span + i * span * 0.221
      const base = 0.33 + (i === 0 ? 0.24 : 0)
      const d = i === 0 ? 0.727 : 1.03
      const c = fabrics[(seed + 2 * i + 8) % 8]
      block(u, (base + 0.12) / 2, d, 1.06, base - 0.12, 0.835, 0xdbc1a1)
      block(u, base - 0.044, d, 1.09, 0.027, 0.858, warm, glow)
      for (const s of [-1, 1]) {
        item(
          u + s * 0.106,
          base + 0.466,
          d,
          0.153,
          0.91,
          0.189,
          key === 'tailor' ? 0x363338 : porcelain,
          solid,
          drum,
        )
        item(u + s * 0.106, base + 0.066, d - 0.061, 0.168, 0.139, 0.321, espresso, solid, orb)
        item(u + s * 0.287, base + 1.16, d, 0.155, 0.623, 0.205, c, solid, drum, s * 0.195)
        item(u + s * 0.199, base + 1.431, d, 0.212, 0.142, 0.198, c, solid, orb)
        item(u + s * 0.358, base + 0.821, d, 0.097, 0.184, 0.12, porcelain, solid, orb)
      }
      item(u, base + 1.531, d, 0.15, 0.224, 0.149, porcelain, solid, drum)
      item(u, base + 1.73, d - 0.014, 0.227, 0.296, 0.25, porcelain, solid, orb)
      item(u, base + 0.756, d, 0.579, 0.795, 0.34, c, solid, coat)
      if (key !== 'tailor') {
        const long = i === -1
        item(
          u,
          base + (long ? 0.611 : 0.675),
          d,
          long ? 0.778 : 0.667,
          long ? 0.805 : 0.666,
          0.466,
          i === 1 ? 0x393947 : c,
          solid,
          flare,
        )
        if (i === 0) {
          item(u, base + 1.515, d, 0.329, 0.1, 0.279, brass, solid, drum)
          item(u - 0.13, base + 1.354, d - 0.137, 0.099, 0.363, 0.031, brass, solid, drum, -0.243)
        }
      }
      item(u, base + 1.052, d, 0.464, 0.057, 0.302, espresso, solid, drum)
      item(u, base + 1.052, d - 0.153, 0.083, 0.059, 0.014, brass)
      for (let k = 0; k < 3; k++)
        item(u, base + 1.144 + k * 0.108, d - 0.152, 0.032, 0.032, 0.034, brass, solid, orb)
      ticket(u, base + 0.064, d - 0.369, i + 1)
    }
    return
  }

  // Raised rear worktop and a service terminal, with different front fixtures by trade.
  block(center, 0.551, 1.926, menuW, 0.868, 0.55, wood)
  block(center, 1.01, 1.926, menuW + 0.06, 0.083, 0.613, porcelain)
  block(center, 1.19, 1.77, 0.056, 0.286, 0.093, dark, steel)
  block(center, 1.356, 1.77, 0.466, 0.311, 0.075, dark)
  block(center, 1.356, 1.728, 0.416, 0.253, 0.019, 0x76acaa, glow)
  if (cafe) {
    block(center - 0.61, 1.23, 1.94, 0.63, 0.365, 0.416, 0xb5bdc2, steel)
    block(center - 0.61, 1.16, 1.73, 0.57, 0.155, 0.062, espresso)
    for (let i = 0; i < 4; i++)
      item(center - 0.82 + i * 0.138, 1.476, 1.9, 0.113, 0.128, 0.113, porcelain, solid, drum)
  }

  const tables = boutique || cafe || key === 'books'
  const counter = -side * span * 0.094
  const size = span * 0.679
  if (!tables) {
    block(counter, 0.465, 0.965, size, 0.694, 1.058, wood)
    block(counter, 0.197, 0.96, size, 0.047, 1.09, brass, steel)
    for (let i = 0.06; i < size; i += 0.096)
      item(counter - size / 2 + i, 0.481, 0.433, 0.057, 0.493, 0.051, 0xc48752)
    for (const s of [-1, 1])
      block(counter + s * (size / 2 - 0.026), 1.13, 0.435, 0.055, 0.74, 0.055, trim, steel)
    block(counter, 1.49, 0.443, size, 0.037, 0.067, brass, steel)
    block(counter, 1.46, 0.491, size, 0.023, 0.032, warm, glow)
    shell.wall(X(counter, 0.447), y + 1.134, Z(counter, 0.447), size, 0.699, angle, pane)
    for (let row = 0; row < 2; row++) {
      const h = 0.825 + row * 0.33,
        d = 0.734 + row * 0.451
      block(counter, h - 0.045, d, size + 0.032, 0.09, 0.488, porcelain)
      block(counter, h - 0.073, d - 0.245, size, 0.024, 0.025, warm, glow)
      if (row) block(counter, 1.01, 1.379, size, 0.46, 0.08, wood)
      for (let j = 0; j < 4; j++) {
        const u = counter + ((j - 1.5) * size) / 4
        const variant = (j + row) % 4
        ticket(u, h + 0.046, d - 0.219, variant)
        item(u, h + 0.013, d, size / 4 - 0.079, 0.023, 0.353, espresso)
        const pieces = Math.max(2, Math.floor((size / 4 - 0.09) / 0.29))
        for (let k = 0; k < pieces; k++) {
          const p = u + (k - (pieces - 1) / 2) * 0.29
          if (key === 'bento') {
            item(p, h + 0.056, d, 0.267, 0.068, 0.286, 0x802d21)
            item(p - 0.058, h + 0.104, d, 0.107, 0.05, 0.248, porcelain)
            for (let l = 0; l < 3; l++)
              item(
                p + 0.063,
                h + 0.108,
                d + (l - 1) * 0.082,
                0.104,
                0.071,
                0.081,
                [0xee9849, 0x729244, 0xb44224][l],
                solid,
                orb,
              )
          } else if (key === 'bakery') {
            for (let l = -1; l <= 1; l++)
              item(
                p + l * 0.066,
                h + 0.094,
                d - 0.035 * l * l,
                0.122,
                0.119 - l * l * 0.024,
                0.201 - l * l * 0.053,
                l === 0 ? 0xffbf5d : 0xd7853c,
                solid,
                orb,
              )
          } else if (key === 'wagashi') {
            item(
              p,
              h + 0.086,
              d,
              0.213,
              0.135,
              0.199,
              [0xf6b8c6, porcelain, 0x9cb763, 0xc48544][variant],
              solid,
              orb,
            )
            item(p, h + 0.153, d, 0.059, 0.027, 0.067, 0x5e752f, solid, orb)
          } else {
            const cocoa = key === 'chocolate' || variant === 2
            if (variant === 1) {
              item(p, h + 0.064, d, 0.239, 0.086, 0.239, 0xc58946, solid, drum)
              for (let layer = 0; layer < 4; layer++) {
                const r = 0.213 - 0.038 * layer
                item(p, h + 0.109 + layer * 0.044, d, r, 0.078, r, cocoa ? 0x723734 : 0xeac081, solid, orb)
              }
              item(p, h + 0.272, d, 0.07, 0.054, 0.076, 0x7f3925, solid, orb)
              continue
            }
            if (variant === 3) {
              item(p, h + 0.061, d, 0.207, 0.074, 0.213, 0xe69346)
              item(p, h + 0.124, d, 0.203, 0.063, 0.208, cocoa ? 0x743124 : 0x95b65b)
              item(p, h + 0.166, d, 0.21, 0.031, 0.212, porcelain)
              item(p, h + 0.216, d, 0.119, 0.094, 0.138, 0xffbf34, solid, orb)
              continue
            }
            item(p, h + 0.092, d, 0.206, 0.141, 0.206, cocoa ? 0x68322b : 0xf5c481, solid, drum)
            item(p, h + 0.089, d, 0.209, 0.029, 0.209, cocoa ? 0xbe6c4b : 0xe85658, solid, drum)
            item(p, h + 0.169, d, 0.215, 0.041, 0.215, cocoa ? espresso : porcelain, solid, drum)
            item(p, h + 0.219, d, 0.079, 0.081, 0.079, 0xd22634, solid, orb)
            item(p + 0.054, h + 0.214, d, 0.058, 0.052, 0.055, 0x533c60, solid, orb)
          }
        }
      }
    }
    return
  }

  for (let j = -1; j <= 1; j++) {
    const u = counter + (j * size) / 3
    const h = 0.91 + (j === 0 && !cafe ? 0.227 : 0)
    const w = Math.min(1.41, size / 3 - 0.122)
    block(u, h - 0.05, 0.883, w, 0.093, 0.771, 0xe4c39c)
    for (const s of [-1, 1]) block(u + s * w * 0.39, h / 2, 0.883, 0.057, h - 0.18, 0.652, trim, steel)
    if (cafe) {
      item(u, h + 0.019, 0.885, 0.308, 0.027, 0.308, porcelain, solid, drum)
      item(u, h + 0.105, 0.885, 0.197, 0.157, 0.197, porcelain, solid, drum)
      item(u, h + 0.184, 0.885, 0.163, 0.009, 0.163, espresso, solid, drum)
      item(u + 0.101, h + 0.113, 0.885, 0.145, 0.162, 0.166, porcelain, solid, handle, -Math.PI / 2)
      item(u + 0.374, 0.401, 1.37, 0.073, 0.558, 0.073, dark, solid, drum)
      item(u + 0.374, 0.68, 1.37, 0.424, 0.105, 0.424, tint, solid, drum)
    } else if (key === 'bags') {
      bag(u - 0.221, h, 0.786, fabrics[(j + seed + 1) % 8])
      block(u + 0.26, h + 0.061, 0.982, 0.446, 0.122, 0.271, 0xffe5c7)
      bag(u + 0.26, h + 0.122, 0.982, fabrics[(j + seed + 4) % 8])
    } else if (key === 'perfume') {
      for (let k = -2; k <= 2; k++) bottle(u + k * 0.185, h, 0.918, wrapping[k + 2], 0.24 + rnd() * 0.13)
    } else {
      for (let k = 0; k < 5; k++) {
        item(u - 0.203, h + 0.03 + k * 0.057, 0.878 + rnd() * 0.05, 0.371, 0.055, 0.443, wrapping[k])
        item(u + 0.22, h + 0.218, 0.786 + k * 0.066, 0.34, 0.443, 0.061, wrapping[4 - k])
      }
    }
    ticket(u, h + 0.057, 0.541, j + 1)
  }
}
