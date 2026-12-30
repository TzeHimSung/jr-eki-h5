import * as T from 'three'
import { glow, label, steel } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { coat } from '../interiors/garments.ts'
import { downlight, glaze, plaque, print, Shop, side, terminal, windowGlass, wood } from '../interiors/interiorArt.ts'
import { cooler, snacks } from '../../station/jrKonbini.ts'
import { automaticDoor } from '../../station/publicDoor.ts'
import { equipmentArt } from '../../station/publicEquipmentArt.ts'
import { crostRetailRooms } from './crostLayout.ts'
import type { CrostRetail } from './crostRetailLayout.ts'

const steelGrey = 0x93999d,
  black = 0x242426,
  walnut = 0x704632,
  oak = 0xc99962,
  brass = 0xc09a60,
  milk = 0xfff9e9
const cyan = 0x009ed0,
  shellWhite = 0xf3f2ef,
  ice = 0xd8ecf3,
  pine = 0x30584a
const pair = [-1, 1] as const
const sizes = ['S', 'M', 'L', 'LL'].map((v) => plaque(v, '', '#faf5ef', '#35343b', 36, 29))
const watches = [0x8e5639, 0x453d35, 0x1a2329, 0x9d9a96, 0xd0ad86, 0x485165]
const cool = [0x313a48, 0x515964, 0x24262b, 0x31353b, 0x5f5957, 0x232a38]
const autumn = [0x96715f, 0xe8ddd0, 0xc34b3c, 0x2f4854, 0xd99e51, 0x667760, 0x352839, 0xbb7e70]
const tag = plaque('New', '', '#fbf3e7', '#914328', 73, 39)
const paper = plaque('CROST', 'OSAKA', '#262d34', '#fff5dc', 202, 106)
const rim = new T.TorusGeometry(0.5, 0.065, 5, 18)
const phones = new T.TorusGeometry(0.5, 0.047, 4, 20, Math.PI)
const lens = new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(Math.PI / 2)
const dial = print(105, 105, (c, w, h) => {
  c.fillStyle = '#f4eddb'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#453f37'
  c.lineWidth = 3
  c.translate(w / 2, h / 2)
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6)
    c.fillStyle = '#45403d'
    c.fillRect(-1, -48, 2, 7)
  }
  c.beginPath()
  c.moveTo(-19, -14)
  c.lineTo(0, 0)
  c.lineTo(28, -17)
  c.stroke()
})
const gold = print(244, 237, (c, w, h) => {
  c.fillStyle = '#d7c6a6'
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < 13; j++)
    for (let i = 0; i < 15; i++) {
      c.fillStyle = ['#e8dbc1', '#bea774', '#f6ebd4', '#a59c7f', '#e3c894'][(i * 7 + j * j + 2 * j) % 5]
      c.fillRect(i * 17, j * 19, 16, 18)
    }
  c.fillStyle = '#00a8d5'
  c.fillRect(57, 62, 130, 113)
  label(c, 'ANKER', 122, 119, 28, '#ffffff', 750, 'center', 110)
})
const frost = print(243, 439, (c, w, h) => {
  c.fillStyle = '#eef2e7'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 44; i++)
    for (let j = 0; j < 21; j++) {
      c.fillStyle = i > 31 ? '#ccd9d2' : '#e1e8db'
      c.fillRect(1 + (i % 2) * 6 + j * 12, i * 10, 5, 5)
    }
  label(c, 'THINK', 120, 158, 39, '#354747', 480, 'center', 203)
  label(c, 'TOOTH', 120, 203, 39, '#354747', 480, 'center', 203)
  c.fillStyle = '#77bcc2'
  c.beginPath()
  c.arc(181, 246, 16, 0, Math.PI * 2)
  c.fill()
  label(c, 'DENTAL', 91, 248, 18, '#465552', 500, 'center', 112)
})

function roomShell(b: Shop, r: CrostRetail) {
  const { width: w, depth: d } = r.site
  const suit = r.shop.style === 'suitSelect'
  const apparel = r.shop.style === 'fashionCream'
  const tech = r.shop.style === 'anker'
  const soft = r.shop.style === 'relax'
  const counter = r.shop.style === 'watch'
  const wall = suit ? 0x5e3928 : soft ? 0xa6835c : apparel ? 0xeae0d2 : counter ? 0xd2b696 : 0xedece4
  const floor = suit
    ? 0x93522d
    : counter
      ? 0x8f674a
      : apparel
        ? 0xd6ae88
        : soft
          ? 0xad8557
          : tech
            ? 0xe0e9ec
            : 0xd8d3c9
  const timber = suit || apparel || counter || soft
  const trim = suit ? 0x282625 : tech ? cyan : apparel ? brass : steelGrey
  b.block(0, 0.016, -d / 2, w - 0.05, 0.022, d - 0.012, floor, timber ? wood : glaze)
  b.block(0, 3.498, -d / 2, w - 0.021, 0.156, d - 0.047, 0xfaf6e9)
  b.block(0, 1.71, -d + 0.093, w - 0.382, 3.423, 0.187, wall, timber ? wood : glaze)
  for (const s of pair) {
    const x = s * (r.half - 0.103)
    b.block(x, 1.72, -d / 2, 0.178, 3.442, d - 0.018, wall, timber ? wood : glaze)
    b.block(x - s * 0.091, 0.086, -d / 2, 0.021, 0.16, d - 0.04, trim, steel)
    if (tech) b.block(x - s * 0.104, 1.398, -1.329, 0.039, 2.733, 2.563, cyan, glaze)
  }
  const rows = Math.max(2, Math.round(w / 2.33))
  for (let j = 0; j < rows; j++) {
    const x = w * ((j + 0.5) / rows - 0.5)
    if (suit || apparel) b.block(x, 3.397, -d / 2, 0.118, 0.046, d - 0.68, suit ? black : 0xb69780, steel)
    for (let v = 1.117; v < d - 0.42; v += 2.043) {
      if (tech || r.shop.style === 'seven') b.block(x, 3.388, -v, w / rows - 0.318, 0.052, 0.165, 0xe3faff, glow)
      else downlight(b, x, 3.339, -v, 0.155)
    }
  }

  // Each fixed light is bounded by a collision segment, never by the
  // width of the whole tenancy. The narrow returns under the jambs remain solid.
  for (const { u, w: span } of r.panes) {
    const n = Math.ceil(span / (tech ? 1.89 : 1.54))
    b.block(u, 1.44, -0.103, span - 0.013, 2.829, 0.031, 0xbfdae4, windowGlass)
    for (const y of [0.124, 2.758]) b.block(u, y, -0.112, span - 0.014, y < 1 ? 0.194 : 0.092, 0.138, trim, steel)
    for (let i = 0; i <= n; i++)
      b.block(u + (i / n - 0.5) * (span - 0.056), 1.44, -0.118, 0.051, 2.75, 0.137, trim, steel)
    if (r.shop.style === 'dental' && u < 0) {
      b.stamp(frost, u + 0.075, 1.432, -0.127, span - 0.181, 2.584)
      b.stamp(frost, u + 0.075, 1.432, -0.174, span - 0.181, 2.584, Math.PI)
    }
    if (soft && u < 0) {
      b.block(u, 1.442, -0.157, span - 0.111, 2.77, 0.04, walnut, wood)
      b.stamp(
        plaque('Refresh', 'HANDS', '#265f53', '#fff3df', 195, 273),
        u + 0.052,
        1.604,
        -0.133,
        span - 0.211,
        1.214,
      )
    }
  }
  for (const a of r.openings) {
    if (a.sliding) b.block(a.u, 2.699, -0.125, a.w, 0.287, 0.041, 0xc3dbe1, windowGlass)
    b.block(a.u, 2.792, -0.091, a.w, 0.078, 0.16, trim, steel)
    b.block(a.u, 2.736, -0.106, a.w - 0.062, 0.029, 0.073, tech ? 0xd6fcff : 0xffefd4, glow)
    b.block(a.u, 0.035, -0.343, a.w - 0.104, 0.012, 0.66, suit ? 0x261f1c : tech ? 0xaabee4 : 0x545655)
  }
  if (r.shop.style === 'buysell') {
    for (const x of [-0.742, 0.742]) b.pipe(x, 2.855, -0.879, x, 3.416, -0.879, 0.019, steelGrey, steel)
    const mark = plaque('BUY SELL', '', '#fffaf1', '#2b2623', 406, 80)
    b.block(0, 2.629, -0.879, 2.03, 0.453, 0.118, 0xfbedd2)
    b.stamp(mark, 0, 2.63, -0.815, 2, 0.398)
    b.stamp(mark, 0, 2.63, -0.943, 2, 0.398, Math.PI)
    b.block(0, 2.415, -0.814, 1.86, 0.041, 0.131, brass, steel)
  }
}

function tableCase(b: Shop, w: number, d: number, h: number, photo: boolean) {
  const frame = photo ? steelGrey : black
  const base = photo ? 0.39 : 0.681
  b.block(0, base / 2, 0, w - 0.046, base, d - 0.054, photo ? shellWhite : 0x37312d, wood)
  b.block(0, base, 0, w, 0.059, d, milk, glaze)
  for (const s of pair) {
    b.block(0, (h + base) / 2, s * (d / 2 - 0.014), w - 0.036, h - base, 0.017, ice, windowGlass)
    b.block(s * (w / 2 - 0.014), (h + base) / 2, 0, 0.018, h - base, d - 0.05, ice, windowGlass)
    for (const k of pair)
      b.block(s * (w / 2 - 0.014), base + (h - base) / 2, k * (d / 2 - 0.013), 0.027, h - base, 0.025, frame, steel)
    b.block(0, h, s * (d / 2 - 0.016), w, 0.028, 0.022, frame, steel)
    b.block(0, h - 0.036, s * (d / 2 - 0.037), w - 0.084, 0.013, 0.022, 0xf9fbff, glow)
  }
  b.block(0, h, 0, w - 0.039, 0.021, d - 0.026, ice, windowGlass)
  const cols = Math.max(2, Math.floor(w / 0.411)),
    rows = Math.max(1, Math.floor(d / 0.409))
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = w * ((i + 0.5) / cols - 0.5),
        z = d * ((j + 0.5) / rows - 0.5)
      if (photo) camera(b, x, base + 0.036, z)
      else {
        b.block(x, base + 0.074, z, 0.252, 0.081, 0.245, 0x524039)
        b.block(x, base + 0.116, z, 0.213, 0.02, 0.208, 0xeee6d8)
        b.round(x, base + 0.136, z, 0.117, 0.029, (i + j) % 2 ? brass : steelGrey, steel)
      }
    }
  if (photo) {
    b.block(0, 0.862, 0, w - 0.048, 0.021, d - 0.051, ice, windowGlass)
    for (let j = 0; j < rows; j++) camera(b, 0, 0.879, d * ((j + 0.5) / rows - 0.5))
  }
}

function camera(b: Shop, x: number, y: number, z: number) {
  b.block(x, y + 0.079, z - 0.037, 0.237, 0.149, 0.106, black)
  b.block(x, y + 0.151, z - 0.033, 0.12, 0.065, 0.091, steelGrey, steel)
  b.block(x + 0.096, y + 0.095, z, 0.048, 0.14, 0.082, black)
  for (const [v, w, col] of [
    [0.027, 0.127, 0x525458],
    [0.081, 0.146, black],
    [0.108, 0.112, 0x143552],
  ])
    b.block(x, y + 0.077, z + v, w, w, 0.048, col, steel, 0, 0, 0, lens)
}

function vitrine(b: Shop, w: number, d: number, h: number, kind: 'watches' | 'bands' | 'lenses' | 'handbags') {
  const frame = kind === 'handbags' ? black : kind === 'lenses' ? steelGrey : brass
  b.block(0, h / 2, -d / 2 + 0.018, w, h, 0.036, kind === 'handbags' ? 0xe5d2b7 : shellWhite)
  b.block(0, 0.183, 0, w, 0.341, d, kind === 'lenses' ? 0xcecece : 0xf0e5cf)
  const n = Math.ceil(w / 1.257)
  for (let i = 0; i <= n; i++) b.block((i / n - 0.5) * (w - 0.027), h / 2, 0, 0.025, h, d - 0.01, frame, steel)
  if (kind !== 'bands') b.block(0, h / 2 + 0.109, d / 2 - 0.018, w - 0.028, h - 0.31, 0.018, ice, windowGlass)
  const rows = kind === 'handbags' ? 2 : 4
  for (let row = 0; row < rows; row++) {
    const y = 0.423 + (row * (h - 0.411)) / rows
    b.block(0, y, 0, w, 0.024, d - 0.032, frame, steel)
    b.block(0, y - 0.021, d * 0.29, w - 0.076, 0.015, 0.051, 0xffebc9, glow)
    const count = Math.floor(w / (kind === 'handbags' ? 0.466 : kind === 'lenses' ? 0.249 : 0.199))
    for (let j = 0; j < count; j++) {
      const x = w * ((j + 0.5) / count - 0.5)
      if (kind === 'handbags') {
        const tint = autumn[(j + row * 5) % 8]
        b.block(x, y + 0.139, 0, 0.307, 0.233, 0.135, tint)
        b.block(x, y + 0.282, 0, 0.15, 0.159, 0.098, walnut, steel, 0, 0, 0, rim)
        b.block(x, y + 0.182, 0.071, 0.067, 0.034, 0.009, brass, steel)
      } else if (kind === 'lenses') {
        const height = [0.177, 0.204, 0.237, 0.277][(j + row) % 4]
        b.round(x, y + 0.013 + height / 2, 0.047, 0.131, height, black)
        b.round(x, y + 0.058, 0.047, 0.138, 0.017, steelGrey, steel)
        b.round(x, y + 0.027 + height, 0.047, 0.11, 0.009, 0x2c5162, glaze)
      } else {
        b.block(x, y + 0.136, 0.012, 0.119, 0.238, 0.162, kind === 'bands' ? 0xf5efdf : 0x4c4034)
        b.block(x, y + 0.135, 0.096, 0.052, 0.213, 0.016, watches[(j + row) % watches.length])
        if (kind === 'watches') {
          b.block(x, y + 0.14, 0.106, 0.082, 0.082, 0.014, brass, steel, 0, 0, 0, lens)
          b.stamp(dial, x, y + 0.14, 0.115, 0.061, 0.061)
        }
      }
      if (j % 2 === 1) b.stamp(tag, x, y + 0.026, d / 2 - 0.042, 0.088, 0.046)
    }
  }
  b.block(0, h - 0.028, 0, w, 0.056, d, frame, steel)
  if (kind === 'bands')
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.533
      b.block(x, h + 0.298, 0, 0.406, 0.406, 0.11, black, steel, 0, 0, 0, lens)
      b.stamp(dial, x, h + 0.298, 0.062, 0.294, 0.294)
      b.block(x, h + 0.298, 0.055, 0.354, 0.354, 0.492, steelGrey, steel, 0, 0, 0, rim)
    }
}

function garments(b: Shop, w: number, d: number, h: number, suit: boolean) {
  const colors = suit ? cool : autumn
  const woodColor = suit ? walnut : oak
  for (const s of pair) b.block(s * (w / 2 - 0.044), h / 2, 0, 0.041, h, 0.044, black, steel)
  b.block(0, 0.12, 0, w, 0.111, d, woodColor, wood)
  b.block(0, h - 0.134, 0, w, 0.028, 0.028, suit ? steelGrey : brass, steel)
  if (h > 2) {
    b.block(0, h - 0.066, 0, w, 0.064, d, woodColor, wood)
    b.block(0, h - 0.117, d * 0.441, w - 0.11, 0.022, 0.037, 0xffe5b2, glow)
  }
  const n = Math.floor(w / 0.211)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    const stand = b.at({ x, z: 0, yaw: 1.36 })
    stand.pipe(0, h - 0.135, 0, 0, h - 0.302, 0, 0.015, brass, steel)
    for (const s of pair) stand.pipe(0, h - 0.254, 0, s * 0.243, h - 0.441, 0, 0.034, woodColor, wood)
    coat(stand, sizes[i % 4], h - 1.073, colors[Math.floor(i / 3) % colors.length], 0.973, 1.163, i % 3)
  }
}

function knits(b: Shop, w: number, d: number, h: number, shelf: boolean, suit: boolean) {
  const colors = suit ? cool : autumn
  if (shelf) {
    b.block(0, 0.173, 0, w - 0.061, 0.342, d - 0.013, walnut, wood)
    b.block(0, h / 2, -d / 2 + 0.017, w, h, 0.033, suit ? walnut : 0x9e765b, wood)
  } else b.block(0, h * 0.48, 0, w - 0.115, 0.939 * h, d - 0.116, suit ? walnut : 0x9e765b, wood)
  const rows = shelf ? 4 : 1
  const nx = Math.max(2, Math.floor(w / 0.317)),
    nz = Math.max(1, Math.floor(d / 0.372))
  for (let i = 0; i < rows; i++) {
    const y = shelf ? 0.346 + (i * (h - 0.411)) / rows : h - 0.051
    b.block(0, y, 0, w, 0.087, d, suit ? 0x855635 : oak, wood)
    if (!shelf && suit) continue
    for (let ix = 0; ix < nx; ix++)
      for (let iz = 0; iz < nz; iz++) {
        const x = w * ((ix + 0.5) / nx - 0.5),
          z = d * ((iz + 0.5) / nz - 0.5)
        for (let m = 0; m < 3; m++)
          b.block(x, y + 0.083 + m * 0.071, z, 0.267, 0.068, 0.287, colors[(i + ix + iz * 2 + m) % colors.length])
        b.stamp(sizes[ix % 4], x, y + 0.203, z + 0.147, 0.043, 0.041)
      }
  }
}

function electronics(b: Shop, f: CrostRetail['cases'][number]) {
  const { w, d, h, kind } = f
  const top = h - 0.054
  if (kind === 'gold') {
    b.block(0, h / 2, 0, w, h, d - 0.068, milk)
    b.stamp(gold, 0, 1.427, d / 2 - 0.025, w - 0.041, 1.575)
    for (const y of [0.61, 2.236]) b.block(0, y, d / 2 - 0.041, w, 0.037, 0.058, 0xfaf1ce, glow)
    return
  }
  if (kind === 'chargers') {
    b.block(0, h / 2, -d / 2 + 0.04, w, h, 0.083, shellWhite)
    const slots = Math.floor(w / 0.215)
    for (let i = 0; i < 5; i++) {
      const y = 0.339 + i * 0.369
      b.block(0, y, 0, w, 0.035, d, 0xf5f4f4)
      for (let j = 0; j < slots; j++) {
        const x = w * ((j + 0.5) / slots - 0.5)
        b.block(x, y + 0.15, 0, 0.172, 0.261, 0.089, i % 2 ? shellWhite : 0xbac6d1)
        b.block(x, y + 0.139, 0.051, 0.08, 0.155, 0.011, (i + j) % 4 === 2 ? cyan : black)
        b.block(x, y + 0.259, 0.051, 0.149, 0.033, 0.018, cyan)
      }
    }
    return
  }
  b.block(0, top / 2, 0, w - 0.07, top, d - 0.076, kind === 'demos' ? cyan : 0xb5c0c9)
  b.block(0, top, 0, w, 0.077, d, shellWhite, glaze)
  if (kind === 'demos') {
    b.stamp(plaque('ANKER', '', '#009fce', '#fff', 210, 47), 0, 0.766, d / 2 - 0.03, w - 0.123, 0.14)
    for (let i = -1; i <= 1; i++) {
      b.block(i * 0.214, h + 0.11, 0, 0.137, 0.227, 0.034, black, steel, 0, -0.22)
      b.block(i * 0.214, h + 0.11, 0.022, 0.116, 0.198, 0.009, 0x237b9a, glaze, 0, -0.22)
      b.block(i * 0.214, h - 0.001, 0.013, 0.125, 0.03, 0.118, steelGrey, steel)
    }
  } else
    for (let i = -1; i <= 1; i++) {
      const z = i * 0.425
      b.block(0, h + 0.155, z, 0.028, 0.346, 0.04, steelGrey, steel)
      b.block(0, h + 0.263, z, 0.262, 0.243, 0.259, black, undefined, 0, 0, 0, phones)
      for (const s of pair) b.oval(s * 0.127, h + 0.234, z, 0.074, 0.164, 0.146, i === 0 ? milk : black)
    }
}

function staffDesk(b: Shop, r: CrostRetail, f: CrostRetail['cases'][number]) {
  const { w, d, h, kind } = f
  const dental = r.shop.style === 'dental'
  const main = kind === 'consultation'
  const top = main ? 1.057 : h,
    trim = dental
      ? milk
      : main
        ? black
        : r.shop.style === 'relax'
          ? pine
          : r.shop.style === 'anker'
            ? cyan
            : r.shop.style === 'camera'
              ? 0xd5d7d7
              : r.shop.style === 'seven'
                ? 0x554e48
                : walnut
  const we = main ? 5.864 : w - 0.03
  b.block(0, top / 2, d / 2 - 0.366, we - 0.055, top, 0.666, trim, wood)
  b.block(0, top, d / 2 - 0.366, we, 0.072, 0.716, dental ? shellWhite : 0xf0ddb8, glaze)
  b.block(0, top - 0.142, d / 2 - 0.021, we - 0.084, 0.027, 0.024, 0xffefd4, glow)
  if (!main) for (const s of pair) b.block(s * (w / 2 - 0.063), top * 0.474, 0, 0.104, top * 0.93, d - 0.05, trim)
  if (main || dental) {
    b.block(0, 1.699, -d / 2 + 0.12, w - 0.065, 3.389, 0.197, main ? 0xd9c4a4 : shellWhite, wood)
    b.stamp(
      plaque(
        main ? 'BUY SELL' : 'THINK TOOTH',
        '',
        main ? '#d4bd94' : '#f7f6ec',
        main ? '#251f1a' : '#498e8b',
        370,
        74,
      ),
      0,
      2.203,
      -d / 2 + 0.235,
      main ? 2.01 : 1.434,
      main ? 0.402 : 0.29,
    )
  }
  if (dental) {
    for (let i = -2; i <= 2; i++) {
      b.block(i * 0.413, 0.693, d / 2 - 0.024, 0.341, 0.382, 0.036, 0xcabfb3)
      for (let j = 0; j < 3; j++)
        b.block(
          i * 0.413,
          0.584 + j * 0.107,
          d / 2 + 0.002,
          0.314,
          0.082,
          0.02,
          [0x97c5bc, 0xf5c8ad, 0x87b4c2][(i + 2 + j) % 3],
        )
    }
  } else {
    const sign = plaque(
      kind === 'till' ? 'レジ' : '受付',
      kind === 'till' ? 'CHECKOUT' : 'RECEPTION',
      '#28282b',
      '#fcf6e8',
      307,
      96,
    )
    b.stamp(sign, 0, 0.676, d / 2 - 0.015, Math.min(1.384, w - 0.121), 0.345)
  }
  terminal(b, -we * 0.158, top + 0.037, d / 2 - 0.386, paper)
}

function stock(b: Shop, r: CrostRetail) {
  const suit = r.shop.style === 'suitSelect'
  for (const f of r.cases) {
    const stand = b.at(f),
      { w, d, h } = f
    switch (f.kind) {
      case 'gems':
      case 'cameras':
        tableCase(stand, w, d, h, f.kind === 'cameras')
        break
      case 'handbags':
      case 'watches':
      case 'bands':
      case 'lenses':
        vitrine(stand, w, d, h, f.kind)
        break
      case 'garments':
        garments(stand, w, d, h, suit)
        break
      case 'shirts':
      case 'knitwear':
        knits(stand, w, d, h, f.kind === 'shirts', suit)
        break
      case 'gold':
      case 'headphones':
      case 'chargers':
      case 'demos':
        electronics(stand, f)
        break
      case 'cooler':
        for (let i = -1; i <= 1; i++) cooler(stand, (i * w) / 3, d / 2, w / 3 - 0.022, 12 + i)
        break
      case 'snacks':
        snacks(stand, 0, d / 2, w, h > 1.4 ? 5 : 4, Math.round(w * 7))
        if (d > 0.82) snacks(stand.at({ x: 0, z: 0, yaw: Math.PI }), 0, d / 2, w, h > 1.4 ? 5 : 4, 3)
        break
      case 'curtains': {
        const n = 34
        stand.block(0, 1.673, 0, w, 3.334, d - 0.24, walnut, wood)
        for (let i = 0; i < n; i++) {
          stand.block(
            w * ((i + 0.5) / n - 0.5),
            1.248,
            d / 2 - 0.092 + (i % 2) * 0.035,
            w / n + 0.006,
            2.29,
            0.053,
            [0x98836e, 0xab947a, 0x897764, 0x9e886f][i % 4],
          )
        }
        stand.block(0, 2.417, d / 2 - 0.049, w, 0.109, 0.096, oak, wood)
        stand.stamp(plaque('Refresh Hands', '', '#335748', '#f4e9d5', 380, 84), 0, 2.775, d / 2 - 0.109, 2.009, 0.44)
        break
      }
      default:
        staffDesk(stand, r, f)
    }
  }
}

function backdrop(b: Shop, r: CrostRetail) {
  const z = -r.depth + 0.247
  const width = Math.min(r.site.width - 0.6, 3.52)
  switch (r.shop.style) {
    case 'suitSelect': {
      b.block(0, 2.327, z, width, 0.583, 0.084, black, steel)
      b.stamp(plaque('SUIT SELECT', '', '#1d1d1e', '#fff', 450, 72), 0, 2.327, z + 0.05, width - 0.011, 0.564)
      break
    }
    case 'fashionCream':
      b.stamp(plaque('Hack le berry', '', '#eee1cb', '#45362a', 440, 99), 0, 2.03, z, width, 0.792)
      break
    case 'camera': {
      b.stamp(plaque('八百富写真機店', 'YAOTOMI CAMERA', '#fbfbfe', '#35466e', 459, 113), 0, 2.024, z, width, 0.863)
      const service = plaque('カメラ・レンズ', '買取・下取', '#fded3f', '#283634', 314, 169)
      for (const s of pair) {
        b.block(s * 1.751, 2.784, -2.872, 1.204, 0.673, 0.061, black)
        b.pipe(s * 1.751, 3.095, -2.872, s * 1.751, 3.421, -2.872, 0.029, steelGrey, steel)
        b.stamp(service, s * 1.751, 2.784, -2.835, 1.179, 0.638)
      }
      break
    }
    case 'anker': {
      b.block(0, 2.097, z, r.site.width - 0.482, 2.479, 0.077, 0xe8f1f3)
      b.stamp(plaque('ANKER', '', '#dbe7eb', '#00a3d5', 432, 95), 0, 2.429, z + 0.05, width, 0.771)
      break
    }
    case 'watch':
      b.stamp(plaque('フォルクス', 'WATCH  REPAIR', '#322e2c', '#f4dcb1', 422, 141), 0, 1.965, z, width, 0.776)
      break
    case 'seven': {
      const deco = plaque('おにぎり　・　サンドイッチ', 'RICE BALLS    SANDWICHES', '#f0eee2', '#ac352e', 459, 123)
      const stripe = print(124, 96, (c, w, h) => {
        c.fillStyle = '#f5f2e8'
        c.fillRect(0, 0, w, h)
        for (const [i, tone] of ['#e47622', '#168f60', '#c7392e'].entries()) {
          c.fillStyle = tone
          c.fillRect(0, 14 + i * 27, w, 17)
        }
      })
      b.stamp(stripe, -1.285, 2.687, z, 9.483, 0.429)
      for (const x of [-4.326, -1.281, 1.764]) {
        b.block(x, 2.551, z + 0.658, 2.242, 0.612, 0.14, 0xe4dec9)
        b.stamp(deco, x, 2.551, z + 0.735, 2.216, 0.581)
      }
      b.stamp(plaque('7 BANK', 'ATM', '#b33332', '#fff', 262, 92), 5.07, 2.614, z, 1.964, 0.689)
      break
    }
    case 'relax':
      b.stamp(
        plaque('コース案内', 'Body care', '#f5efd8', '#35503c', 136, 234),
        r.half - 0.205,
        1.65,
        -2.31,
        0.555,
        0.947,
        -side,
      )
      break
  }
}

export function crostRetailArt(basement: T.Group, root: T.Group) {
  const doors = crostRetailRooms.flatMap((r) => r.doors.map((d) => automaticDoor(root, d)))
  const devices = equipmentArt(
    root,
    crostRetailRooms.flatMap((r) => r.devices.devices),
  )
  const updates = crostRetailRooms.map((r) => {
    const room = new Shop(basement),
      b = room.at(r.site)
    roomShell(b, r)
    stock(b, r)
    backdrop(b, r)
    for (const [i, s] of r.seats.entries()) {
      const p = room.at(s)
      const simple = r.shop.style === 'watch' || i >= 2
      const col = r.shop.style === 'watch' ? 0x7c5133 : 0xe5d9c7
      for (const k of pair)
        for (const a of pair) p.block(k * 0.173, 0.23, a * 0.149, 0.029, 0.441, 0.029, black, steel)
      p.soft(0, s.height - 0.043, 0, 0.439, 0.09, 0.42, col)
      if (!simple) p.soft(0, 0.691, -0.189, 0.442, 0.513, 0.081, col)
    }
    const detail = room.compile()
    return (p: Pos) => {
      detail.visible = Math.abs(p.x - r.site.x) < 42 && Math.abs(p.z - r.site.z) < 43
    }
  })
  return (p: Pos) => {
    for (const move of doors) move(p)
    devices(p)
    for (const detail of updates) detail(p)
  }
}
