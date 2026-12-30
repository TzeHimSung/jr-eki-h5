import * as T from 'three'
import { canvas, glow, label, random, solid, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { plaque, Shop, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import {
  cafeBarriers,
  cafeTables,
  grandPiano,
  kiosk,
  pianoBench,
  terraceRail,
  TURF_TOP_Y,
} from './tokiPlazaLayout.ts'

const floor = TURF_TOP_Y - 0.004
const espresso = 0x392a24,
  cream = 0xece0ca,
  walnut = 0x835637,
  brass = 0xc39950
const lacquer = new T.MeshStandardMaterial({ metalness: 0.23, roughness: 0.2 })
const rose = 0xa11f35

function servingWindows(b: Shop) {
  const v = b.at({ x: kiosk.x - kiosk.w / 2, z: kiosk.z, yaw: -Math.PI / 2 })
  for (const [a, c, low] of [
    [-4.754, -2.813, 1.122],
    [-2.813, -1.083, 1.122],
    [-1.083, 1.017, 2.201],
    [1.017, 2.672, 2.201],
    [2.672, 4.754, 1.122],
  ]) {
    const x = (a + c) / 2
    v.block(x, 18 + (3.08 + low) / 2, -0.047, c - a, 3.08 - low, 0.024, 0xbad5d9, windowGlass)
    v.block(x, 18 + low, -0.04, c - a, 0.049, 0.071, espresso, steel)
    v.block(a, 20.088, -0.043, 0.045, 1.978, 0.069, espresso, steel)
    v.block(x, 21.047, -0.04, c - a, 0.096, 0.061, walnut, wood)
  }
  for (const [index, x] of [-0.073, 1.826].entries()) {
    v.block(x, 20.393, 0.01, 1.298, 0.326, 0.079, espresso, steel)
    v.stamp(
      plaque(index ? 'お渡し口' : 'ご注文', index ? 'PICK UP' : 'ORDER', '#381c18', '#ffe5a1', 351, 108),
      x,
      20.392,
      0.057,
      1.212,
      0.292,
    )
  }
  v.block(-0.312, 19.248, -0.246, 0.353, 0.239, 0.303, 0x292525, steel)
  v.stamp(plaque('お会計', 'CASHIER', '#2e2825', '#fff1bf', 193, 79), -0.312, 19.259, -0.087, 0.319, 0.148)
  for (const s of [-1, 1]) {
    b.block(14.77, 19.042, kiosk.z + s * 4.768, 3.318, 0.055, 0.106, espresso, steel)
    b.block(15.479, 20.119, kiosk.z + s * 4.761, 0.052, 1.97, 0.099, espresso, steel)
  }
  // One low-frequency menu board, mounted on the same south panel as in
  // the winter views. No external video or event artwork is used.
  const menu = b.screen(448, 256, 8, (c, i) => {
    c.fillStyle = '#292220'
    c.fillRect(0, 0, 448, 256)
    c.fillStyle = '#79182b'
    c.fillRect(0, 0, 448, 58)
    label(c, 'BAR  DEL SOLE', 224, 32, 38, '#f8d48a', 730, 'center')
    const [jp, en] = [
      ['カプチーノ', 'Cappuccino'],
      ['ホットワイン', 'Mulled wine'],
      ['ティラミス', 'Tiramisu'],
    ][i % 3]
    c.fillStyle = '#f1e4c9'
    c.beginPath()
    c.arc(345, 156, 71, 0, 2 * Math.PI)
    c.fill()
    c.fillStyle = ['#b67741', '#8a1c2d', '#5e3528'][i % 3]
    if (i % 3 === 2) {
      c.fillRect(300, 112, 90, 90)
      c.fillStyle = '#f3d1ab'
      c.fillRect(317, 129, 56, 56)
    } else {
      c.beginPath()
      c.arc(345, 156, 53, 0, 2 * Math.PI)
      c.fill()
      c.strokeStyle = '#fbecc4'
      c.lineWidth = 7
      c.beginPath()
      c.arc(345, 156, 36, 0.13 * Math.PI, 1.6 * Math.PI)
      c.stroke()
    }
    label(c, jp, 138, 126, 33, '#fff7dc', 690, 'center', 243)
    label(c, en, 138, 175, 26, '#efc498', 600, 'center', 235)
    label(c, '09:00 - 23:00', 138, 222, 20, '#e6d6b7', 500, 'center')
  })
  b.block(14.886, 20.053, -19.15, 1.45, 0.869, 0.081, 0x202022, steel)
  b.wall(14.886, 20.053, -19.103, 1.357, 0.774, 0, menu)
  b.block(14.886, 20.053, -19.087, 1.37, 0.79, 0.014, 0xe2f1ef, windowGlass)
}

function terrace(b: Shop) {
  const skirt = new T.CylinderGeometry(0.501, 0.576, 1, 4, 1, false, Math.PI / 4).scale(Math.SQRT2, 1, Math.SQRT2)
  const warm = 0xffe3a3
  for (const [i, t] of cafeTables.entries()) {
    const stand = b.at({ ...t, yaw: 0 })
    const dressed = t.winterDraped
    if (dressed) {
      stand.block(0, 0.373, 0, 1.128, 0.684, 0.827, i % 2 ? 0x59332b : 0x4a3228, solid, 0, 0, 0, skirt)
      for (const end of [-1, 1])
        for (let j = -4; j <= 4; j++)
          stand.block(j * 0.126, 0.377, end * 0.449, 0.027, 0.662, 0.027, 0x3c221d, solid, 0, -end * 0.091)
      stand.round(0, 0.798, 0, 0.154, 0.098, i % 2 ? rose : brass, steel)
      stand.round(0, 0.976, 0, 0.179, 0.25, i % 2 ? 0xef5731 : warm, glow)
      for (const h of [0.879, 1.047]) stand.round(0, h, 0, 0.19, 0.017, espresso, steel)
      stand.round(0, 1.109, 0, 0.143, 0.04, brass, steel)
    } else {
      stand.round(0, 0.381, 0, 0.072, 0.721, espresso, steel)
      stand.block(0, 0.054, 0, 0.598, 0.049, 0.491, espresso, steel)
      stand.block(-0.163, 0.786, 0, 0.161, 0.015, 0.239, 0xf4ead8, solid, 0.132)
      if (i % 2) stand.round(0.21, 0.866, -0.08, 0.083, 0.173, 0x9c4a32)
    }
    stand.block(0, 0.729, 0, 1.269, 0.066, 0.887, dressed ? 0x966945 : 0x4b4437, wood)
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const u = end * 0.337,
          z = side * 0.682
        const chair = stand.at({ x: u, z, yaw: side > 0 ? Math.PI : 0 })
        for (const dx of [-0.193, 0.193]) {
          for (const dz of [-0.168, 0.168]) {
            const height = dz < 0 ? 0.899 : 0.443
            chair.block(dx, height / 2, dz, 0.029, height, 0.031, espresso, steel)
          }
          if (dressed) chair.block(dx, 0.623, 0, 0.043, 0.048, 0.379, espresso, wood)
        }
        chair.block(0, 0.439, 0, 0.456, 0.055, 0.409, espresso, wood)
        chair.block(0, 0.478, 0, 0.426, 0.044, 0.394, dressed ? cream : 0x615444)
        if (dressed) {
          for (let j = -2; j <= 2; j++) chair.block(j * 0.071, 0.685, -0.176, 0.036, 0.404, 0.032, walnut, wood)
          chair.soft(0, 0.881, -0.176, 0.458, 0.109, 0.085, cream)
        } else chair.block(0, 0.775, -0.174, 0.446, 0.238, 0.031, 0x433b35, wood)
      }
  }
  for (const a of terraceRail) {
    const width = a.count * 0.781
    const bar = b.at({ ...a, yaw: -Math.PI / 2 })
    bar.block(0, 0.948, 0.278, width - 0.015, 0.077, 0.532, walnut, wood)
    bar.block(0, 0.887, 0.152, width - 0.093, 0.048, 0.044, warm, glow)
    for (const x of [-width * 0.411, width * 0.411]) bar.block(x, 0.463, 0.316, 0.052, 0.921, 0.336, espresso, steel)
    for (let j = 0; j < a.count; j++) {
      const x = (j - (a.count - 1) / 2) * 0.781
      bar.round(x, 0.333, -0.268, 0.065, 0.634, espresso, steel)
      bar.round(x, 0.059, -0.268, 0.369, 0.063, espresso, steel)
      bar.round(x, 0.678, -0.268, 0.443, 0.102, 0x925f44, wood)
      bar.block(x, 0.824, -0.434, 0.376, 0.187, 0.048, espresso, wood)
      bar.block(x, 0.251, -0.134, 0.354, 0.029, 0.051, brass, steel)
    }
  }
}

// Original festival wrap: the two clocks and the illuminated span between
// them. Map the artwork to the same curved outline as the instrument.
function winterLid(a: Shop, outline: T.Shape) {
  const lid = new T.ShapeGeometry(outline, 24)
  const uv = lid.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 0.77) / 1.54, (uv.getY(i) + 0.7) / 1.75)
  lid.rotateX(-Math.PI / 2)
  const map = canvas(396, 450, (c) => {
    const sky = c.createLinearGradient(0, 70, 320, 420)
    sky.addColorStop(0, '#123656')
    sky.addColorStop(0.67, '#215279')
    sky.addColorStop(1, '#402a53')
    c.fillStyle = sky
    c.fillRect(0, 0, 396, 450)
    const rng = random(1215)
    c.fillStyle = '#fbefca'
    for (let i = 0; i < 170; i++) c.fillRect(rng() * 396, rng() * 450, 2, 2)
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = i % 2 ? '#eab25a' : '#ffedb5'
      c.lineWidth = i === 0 ? 6 : 2
      c.beginPath()
      c.moveTo(-25, 119 + i * 7)
      c.bezierCurveTo(232, 82 + i * 8, 26, 365 + i * 14, 426, 285 + i * 9)
      c.stroke()
    }
    for (const [x, y, r, tint] of [
      [95, 104, 53, '#ffd577'],
      [262, 316, 71, '#ffefc7'],
    ] as const) {
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.fillStyle = '#162e49'
      c.fill()
      c.strokeStyle = c.fillStyle = tint
      c.lineWidth = 4
      c.stroke()
      for (let i = 0; i < 60; i++) {
        c.fillRect(-1, -r + 3, 2, i % 5 ? 4 : 12)
        c.rotate(Math.PI / 30)
      }
      c.fillRect(-2, 0, 4, r * 0.52)
      c.rotate(-Math.PI * 0.4)
      c.fillRect(-2, 0, 4, r * 0.71)
      c.restore()
    }
    label(c, 'OSAKA   •   2026', 198, 420, 25, '#fff5c8', 670, 'center')
  })
  a.block(0, 1.106, 0, 1, 1, 1, 0xfff4df, new T.MeshBasicMaterial({ map }), 0, 0, 0, lid)
}

function festivalPiano(b: Shop) {
  const a = b.at(grandPiano),
    navy = 0x102939
  const outline = new T.Shape()
  outline.moveTo(-0.767, -0.694)
  outline.lineTo(0.767, -0.694)
  outline.lineTo(0.767, -0.227)
  outline.bezierCurveTo(0.705, 0.32, 0.224, 0.177, 0.071, 0.702)
  outline.bezierCurveTo(-0.023, 1.146, -0.766, 1.12, -0.767, 0.712)
  outline.closePath()
  const rim = new T.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false, curveSegments: 24 }).rotateX(
    -Math.PI / 2,
  )
  a.block(0, 0.698, 0, 1, 0.326, 1, navy, lacquer, 0, 0, 0, rim)
  a.block(0, 1.032, 0, 1.008, 0.022, 1.009, brass, steel, 0, 0, 0, rim)
  a.block(0, 1.058, 0, 1.012, 0.047, 1.014, 0xc58947, lacquer, 0, 0, 0, rim)
  winterLid(a, outline)
  a.block(0, 0.866, 0.698, 1.482, 0.012, 0.016, 0xebbe71, glow)
  a.block(0, 0.633, 0.821, 1.534, 0.125, 0.413, navy, lacquer)
  a.block(0, 0.783, 0.714, 1.437, 0.158, 0.075, navy, lacquer)
  a.stamp(plaque('OSAKA', 'STREET PIANO', '#112939', '#f1d691', 426, 90), 0, 0.937, 0.703, 0.55, 0.106)
  for (const s of [-1, 1]) {
    a.block(s * 0.734, 0.741, 0.816, 0.072, 0.271, 0.405, navy, lacquer)
    a.block(s * 0.734, 0.88, 0.816, 0.075, 0.014, 0.411, brass, steel)
    a.block(s * 0.716, 0.911, 0.604, 0.018, 0.021, 0.268, brass, steel)
    a.block(s * 0.773, 0.864, 0.819, 0.01, 0.165, 0.166, 0xf3c98b, glow, 0, 0.785)
    a.block(s * 0.78, 0.864, 0.819, 0.01, 0.116, 0.116, navy, lacquer, 0, 0.785)
  }
  const pitch = 1.369 / 52
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * pitch
    a.block(x, 0.718, 0.886, pitch - 0.0012, 0.042, 0.238, 0xf8f6ed)
    if (i !== 51 && i % 7 !== 1 && i % 7 !== 4)
      a.block(x + pitch / 2, 0.746, 0.843, pitch * 0.642, 0.048, 0.161, 0x151315, lacquer)
  }
  const leg = new T.CylinderGeometry(0.5, 0.301, 1, 10)
  for (const [x, z] of [
    [-0.616, 0.783],
    [0.616, 0.783],
    [-0.387, -0.709],
  ]) {
    a.block(x, 0.351, z, 0.115, 0.512, 0.116, navy, lacquer, 0, 0, 0, leg)
    a.round(x, 0.073, z, 0.086, 0.091, brass, steel)
    a.round(x, 0.021, z, 0.112, 0.042, espresso, steel)
  }
  for (const x of [-0.097, 0.097]) a.block(x, 0.322, 0.56, 0.041, 0.514, 0.044, navy, lacquer)
  a.block(0, 0.098, 0.56, 0.294, 0.083, 0.091, navy, lacquer)
  for (const x of [-0.076, 0, 0.076]) a.block(x, 0.08, 0.674, 0.046, 0.039, 0.247, brass, steel)
  const seat = b.at(pianoBench)
  seat.soft(0, 0.421, 0, 0.851, 0.101, 0.501, 0x1d2025)
  for (const x of [-0.356, 0.356])
    for (const z of [-0.184, 0.184]) seat.block(x, 0.207, z, 0.053, 0.402, 0.046, espresso, wood)
}

function ivy(b: Shop) {
  const rng = random(1219)
  const leaf = new T.SphereGeometry(0.5, 5, 4)
  for (const p of cafeBarriers) {
    if (p.d > p.w) continue
    for (let i = 0; i < p.w * 8; i++) {
      const x = p.x - p.w / 2 + i * 0.125
      const n = 3 + Math.floor(5 * rng())
      for (let k = 0; k < n; k++) {
        const z = p.z + 0.037 * (i % 2 === 0 ? 1 : -1)
        b.block(
          x + 0.057 * Math.sin(k),
          0.846 - k * 0.093,
          z,
          0.154,
          0.183,
          0.036,
          [0x36613a, 0x345d48, 0x638959, 0x729352][(k * i) % 4],
          solid,
          rng() * 0.7 - 0.35,
          0.24,
          rng() * 1.3 - 0.65,
          leaf,
        )
      }
    }
  }
}

export function delSoleTerrace(parent: T.Group) {
  const b = new Shop(parent)
  servingWindows(b)
  b.compile()
  const root = new T.Group()
  parent.add(root)
  root.name = 'Toki winter terrace'
  root.position.y = floor
  const tables = new Shop(root)
  terrace(tables)
  festivalPiano(tables)
  ivy(tables)
  const details = tables.compile()
  return (time: number, p: Pos) => {
    const close = Math.hypot(p.x - 8, p.z + 12) < 54 && Math.abs(p.y - 18) < 10
    details.visible = close
    if (close) for (const update of b.ticks) update(time)
  }
}
