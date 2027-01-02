import * as T from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import { type Point, type Pos } from '../../../core/world.ts'
import { wallRuns } from '../../../kit/floorplan.ts'
import { downlight, glaze, pi, plaque, print, Shop, side, wood } from '../districts/interiors/interiorArt.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { northServices } from '../districts/north/northServices.ts'
import { bookReturn, episodeCorner, upperRoof, head79, northMetro } from './midoNorthLayout.ts'
import { JR, drawArrow, drawOperatorBadge, drawPictogram } from '../signage/index.ts'

const silver = 0xc9c7bc,
  ash = 0x7b7b76,
  cream = 0xf3eee1,
  dark = 0x373c41,
  slate = 0x304250
const shadow = 0x212327

function slab(b: Shop, points: Point[], y: number, color: number, back = false) {
  const face = new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, back ? z : -z))))
  b.block(0, y, 0, 1, 1, 1, color, archPlasterMat(), 0, back ? side : -side, 0, face)
}
function cladding(p: Shop, w: number, bottom: number, top: number, light: boolean) {
  const n = Math.max(1, Math.round(w / 1.162)),
    height = top - bottom
  const stoneMat = jrPbr().honedMarble
  p.block(0, bottom + height / 2, -0.124, w + 0.036, height, 0.206, ash, steel)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    p.block(
      x,
      bottom + height / 2,
      -0.036,
      w / n - 0.017,
      height - 0.023,
      0.067,
      i % 5 === 2 ? 0xece9e3 : 0xf6f3ec,
      stoneMat,
    )
  }
  for (let j = 1; j < height / 0.866; j++)
    p.block(0, bottom + j * 0.866, -0.005, w, 0.013, 0.016, 0x8c8f8e, steel)
  p.block(0, top - 0.055, -0.061, w + 0.058, 0.107, 0.283, silver, steel)
  if (light) p.block(0, bottom + 0.061, -0.016, w, 0.054, 0.094, 0xfff3df, glow)
}

const stationName = print(693, 151, (c, w, h) => {
  c.fillStyle = '#0072bc'
  c.fillRect(0, 0, w, h)
  drawOperatorBadge(c, 74, h / 2, 92, 'JR')
  label(c, 'JR 大阪駅', 406, 54, 62, '#ffffff', 800, 'center', 510)
  label(c, 'OSAKA STATION', 406, 114, 32, '#e2f1ff', 600, 'center', 510)
})
function upper(b: Shop) {
  const { height, points } = upperRoof
  slab(b, points, height, 0x949798)
  slab(b, points, 4.065, 0xe6dfd3, true)
  wallRuns(points, (x, z, yaw, w, i) => {
    const p = b.at({ x, z, yaw })
    cladding(p, w, 4.049, height, i === 3 || i === 6)
    if (w < 5.5) return
    p.block(0, 6.135, 0.01, w - 0.435, 2.224, 0.056, dark, steel)
    const n = Math.ceil(w / 1.65),
      span = (w - 0.6) / n
    for (let j = 0; j < n; j++) {
      const u = span * (j + 0.5 - n / 2)
      p.block(u, 6.146, 0.049, span - 0.064, 2.078, 0.014, j % 4 ? 0x506269 : 0x756d5f, steel)
      p.block(u, 6.174, 0.066, span - 0.049, 2.155, 0.021, ARCH_GLASS_COLOR, archGlass())
      p.block(u, 7.084, 0.051, span - 0.113, 0.072, 0.021, j % 3 ? 0xddc6a3 : 0x434647, j % 3 ? glow : steel)
      for (const d of [-1, 1]) p.block(u + d * span * 0.5, 6.147, 0.082, 0.031, 2.192, 0.066, silver, steel)
    }
    p.block(0, 5.195, 0.068, w - 0.422, 0.091, 0.114, ash, steel)
    if (i === 3) p.stamp(stationName, 0, 4.625, 0.033, 3.165, 0.71)
  })
  // Only the projection is overhead; light the underside above the
  // mapped north-south footway, keeping it open to the adjoining bus.
  for (const x of [179.366, 181.542]) {
    b.block(x, 4.016, -57.997, 0.238, 0.112, 5.985, dark, steel, 0.213)
    b.block(x, 3.948, -57.997, 0.161, 0.024, 5.91, 0xffefdc, glow, 0.213)
  }
  wallRuns(bookReturn, (x, z, yaw, w, i) => {
    const p = b.at({ x, z, yaw })
    cladding(p, w, 0.03, 4.119, false)
    p.block(0, 0.22, -0.009, w, 0.386, 0.049, ash, steel)
    if (i === 2) {
      p.block(0, 1.298, -0.022, w, 0.136, 0.078, 0x4a826c, jrPbr().paintedSteel)
      p.stamp(
        print(681, 151, (c, W, H) => {
          c.fillStyle = '#0f4c81'
          c.fillRect(0, 0, W, H)
          drawPictogram(c, 74, H / 2, 86, 'bus', '#ffffff', '#0f4c81')
          label(c, '大阪駅前', 396, 54, 62, '#ffffff', 780, 'center', 500)
          label(c, 'Osaka Station Bus Terminal', 396, 114, 30, '#d8ebff', 560, 'center', 500)
        }),
        0,
        2.887,
        0.061,
        2.861,
        0.646,
      )
      for (const s of [-1, 1]) {
        p.block(s * 2.62, 1.894, 0.012, 1.662, 0.874, 0.064, iron, steel)
        for (let k = -5; k <= 5; k++)
          p.block(s * 2.62, 1.894 + k * 0.069, 0.058, 1.632, 0.048, 0.039, ash, steel)
      }
    }
  })
}

const iron = 0x343838
function corner(b: Shop) {
  const blank = plaque('episode', '', '#222025', '#fffefa', 744, 146)
  const accessory = print(292, 398, (c, w, h) => {
    c.fillStyle = '#fff1e3'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#42645f'
    c.fillRect(18, 206, w - 36, 146)
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = i % 2 ? '#b48c52' : '#f5cc8c'
      c.lineWidth = 5
      c.beginPath()
      c.arc(91 + (i % 3) * 56, 122 - 14 * Math.sin(i), 34 + i * 5, 0, pi * 2)
      c.stroke()
    }
    label(c, 'ACCESSORIES', 146, 262, 28, '#fff9e7', 570, 'center', 226)
    label(c, 'episode', 146, 318, 39, '#fff', 660, 'center')
  })
  slab(b, episodeCorner, 11, 0x8e9594)
  wallRuns(episodeCorner, (x, z, yaw, w, i) => {
    const p = b.at({ x, z, yaw })
    cladding(p, w, 3.911, 10.96, true)
    for (const s of [-1, 1]) p.block(s * (w / 2 - 0.106), 1.988, -0.154, 0.201, 3.917, 0.282, silver, steel)
    if (i !== 2) {
      cladding(p, w, 0.03, 3.936, false)
      p.block(0, 7.297, 0.014, w - 0.346, 1.703, 0.033, dark, steel)
      for (let j = 0; j < 17; j++)
        p.block(0, 6.519 + j * 0.095, 0.048, w - 0.408, 0.038, 0.06, 0x7b8383, steel)
      return
    }
    const plaster = archPlasterMat()
    const painted = jrPbr().paintedSteel
    p.block(0, 1.754, -1.472, w, 3.413, 0.199, 0xa08059, wood)
    p.block(0, 1.424, -0.06, w - 0.432, 2.787, 0.035, ARCH_GLASS_COLOR, archGlass())
    p.block(0, 3.394, -0.124, w - 0.213, 1.217, 0.198, shadow, painted)
    p.stamp(blank, 0, 3.399, -0.019, 3.674, 0.713)
    p.block(0, 2.787, -0.687, w - 0.128, 0.102, 1.303, ivory, plaster)
    const colors = [0xdb8292, 0xe9d2bc, 0xae5c5b, 0x705359, 0xa59669]
    for (let j = -3; j <= 3; j++) {
      const u = j * 1.273
      p.block(u, 1.398, -1.311, 1.246, 2.643, 0.072, ivory, plaster)
      p.block(u, 1.406, -0.077, 0.054, 2.713, 0.141, iron, steel)
      downlight(p, u + 0.173, 2.748, -0.655, 0.178)
      if (Math.abs(j) === 2) {
        p.stamp(accessory, u, 1.509, -0.429, 1.12, 1.518)
        p.block(u, 1.529, -0.493, 1.13, 1.578, 0.122, silver, steel)
        for (const y of [-1, 1]) p.block(u + y * 0.42, 2.538, -0.479, 0.01, 0.499, 0.014, brass, steel)
      }
      for (let k = 0; k < 5; k++) {
        const h = 0.374 + k * 0.412
        p.block(u, h, -0.724, 1.212, 0.061, 0.467, 0xf1d6b6, wood)
        p.block(u, h - 0.025, -0.522, 1.184, 0.022, 0.041, 0xfff2cc, glow)
        for (let m = -3; m <= 3; m++) {
          p.round(u + m * 0.149, h + 0.134, -0.697, 0.113, 0.203, colors[(m + k + 3) % 5], glaze)
          p.round(u + m * 0.149, h + 0.266, -0.697, 0.092, 0.068, brass, steel)
        }
      }
    }
    p.block(0, 0.174, -0.14, w, 0.296, 0.26, ash, steel)
  })
}
const brass = 0xba9858,
  ivory = 0xfff6db

function streetEntry(b: Shop) {
  const p = b.at(head79)
  const d = northMetro.length,
    w = 5.885
  const plaster = archPlasterMat()
  const graniteMat = jrPbr().flamedGranite
  const stoneMat = jrPbr().honedMarble
  const glassMat = archGlass()
  p.block(0, 3.465, -d / 2, w, 0.166, d + 0.32, 0x7e8283, steel)
  p.block(0, 3.37, -d / 2, w - 0.087, 0.078, d + 0.258, cream, plaster)
  for (let i = 0; i < 16; i++) p.block(0, 3.328, (-(i + 0.5) * d) / 16, w - 0.11, 0.031, 0.031, silver, steel)
  for (const side of [-1, 1]) {
    const x = side * 2.669
    p.block(x, 0.366, -d / 2, 0.422, 0.718, d, 0xb8ad94, graniteMat)
    p.block(x, 1.999, -d / 2, 0.087, 2.627, d, ARCH_GLASS_COLOR, glassMat)
    for (const y of [0.769, 2.764, 3.252]) p.block(x, y, -d / 2, 0.286, 0.108, d, slate, steel)
    for (let j = 0; j <= 5; j++)
      p.block(x, 1.958, -0.126 - ((d - 0.252) * j) / 5, 0.421, 2.753, 0.156, slate, steel)
    p.block(side * 1.488, 3.298, -d / 2, 0.179, 0.057, d - 0.482, 0xfff8db, glow)
    p.block(x, 2.117, -0.168, 0.469, 2.346, 0.297, slate, steel)
    p.stamp(
      print(211, 274, (c, W, H) => {
        c.fillStyle = '#1c2026'
        c.fillRect(0, 0, W, H)
        drawOperatorBadge(c, W / 2, 92, 136, 'M16')
        label(c, '梅田駅', W / 2, 198, 46, '#ffffff', 780, 'center', W - 20)
        label(c, 'Umeda Sta.', W / 2, 242, 24, '#cfd5de', 560, 'center', W - 20)
      }),
      x,
      2.217,
      -0.015,
      0.409,
      0.536,
    )
    p.block(x, -1.194, -d / 2, 0.52, 2.55, d + 0.04, 0xfaf5ea, stoneMat)
    p.block(x, -2.404, -d / 2, 0.538, 0.117, d + 0.03, ash, steel)
    for (let j = 1; j < 6; j++) p.block(x, -1.2, (-j * d) / 6, 0.529, 2.317, 0.014, ash, steel)
  }
  p.block(0, 1.542, -d - 0.207, w - 0.063, 3.743, 0.332, 0xc4ccd2, stoneMat)
  p.block(0, -1.193, -d - 0.192, w - 0.063, 2.554, 0.379, 0xc4ccd2, stoneMat)
  p.block(0, -2.404, -d - 0.194, w - 0.063, 0.117, 0.402, ash, steel)
}

function arcade(b: Shop) {
  const plaster = archPlasterMat()
  const painted = jrPbr().paintedSteel
  const stoneMat = jrPbr().honedMarble
  const glassMat = archGlass()
  b.block(159.556, 3.94, -54.181, 8.411, 0.231, 7.184, silver, painted)
  for (let i = -4; i <= 4; i++) {
    b.block(159.556 + i * 0.88, 3.791, -54.181, 0.839, 0.062, 7.128, 0xd7d0c3, plaster)
    b.block(159.987 + i * 0.88, 3.75, -54.181, 0.057, 0.027, 7.149, ash, steel)
  }
  for (const z of [-56.842, -54.424]) b.block(159.556, 3.74, z, 7.983, 0.047, 0.203, 0xf7f5ea, glow)
  b.block(160.123, 3.723, -57.728, 7.094, 0.581, 0.066, 0xf2eee5, plaster)
  b.block(160.123, 3.461, -57.75, 7.043, 0.077, 0.078, ash, steel)
  b.stamp(stationName, 159.593, 3.733, -57.796, 2.058, 0.445, pi)
  const name = plaque('bookstudio', '', '#2e3030', '#fffdf6', 562, 105)
  const panel = plaque('雑誌  ・  書籍  ・  文具', 'BOOKS AND STATIONERY', '#efe9d6', '#463f3a', 527, 164)
  b.block(167.565, 2.024, -57.697, 7.852, 4.007, 0.174, 0xf6f2ea, stoneMat)
  b.block(167.565, 0.163, -57.572, 7.874, 0.283, 0.106, iron, steel)
  b.stamp(name, 167.565, 3.171, -57.603, 3.639, 0.677)
  for (let j = -2; j <= 2; j++) {
    const x = 167.565 + j * 1.41
    b.block(x, 1.645, -57.577, 1.373, 2.062, 0.051, 0x8f8d85, steel)
    b.block(x, 1.646, -57.541, 1.269, 1.945, 0.055, 0xe1d3be, plaster)
    for (let k = -3; k <= 3; k++) {
      const y = 1.647 + 0.249 * k
      b.block(x, y - 0.106, -57.493, 1.246, 0.019, 0.085, walnut, wood)
      for (let i = -5; i <= 5; i++)
        b.block(
          x + i * 0.107,
          y,
          -57.466,
          0.097,
          0.179,
          0.087,
          [0xc59873, 0x78504a, 0x809a83, 0xbd6261, 0xede2bd][(i + 2 * j - k + 14) % 5],
          plaster,
        )
    }
    b.block(x, 1.643, -57.386, 1.288, 1.958, 0.02, ARCH_GLASS_COLOR, glassMat)
    if (!j) b.stamp(panel, x, 1.444, -57.364, 1.237, 0.383)
  }
  // Southward guidance from the outside of Book Studio and the north
  // footbridge stair. Both sign faces are backed by the physical header.
  const busFace = print(685, 132, (c, W, H) => {
    c.fillStyle = '#0f4c81'
    c.fillRect(0, 0, W, H)
    drawArrow(c, 52, H / 2, 62, 'up', '#ffffff')
    drawPictogram(c, 132, H / 2, 64, 'bus', '#ffffff', '#0f4c81')
    label(c, '大阪シティバス', 184, 46, 46, '#ffffff', 760, 'left', 480)
    label(c, 'City Bus  10・11', 186, 98, 28, '#d9ecff', 580, 'left', 480)
  })
  const jrNorthFace = print(685, 132, (c, W, H) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, W, H)
    drawArrow(c, 52, H / 2, 62, 'up', '#ffffff')
    drawOperatorBadge(c, 130, H / 2, 62, 'JR')
    label(c, '大阪駅 御堂筋北口', 178, 46, 46, '#ffffff', 760, 'left', 486)
    label(c, 'Midosuji North Gate', 180, 98, 28, JR.darkMuted, 560, 'left', 486)
  })
  b.block(160.276, 3.078, -55.78, 0.143, 0.684, 3.467, iron, steel)
  for (const s of [-1, 1]) {
    b.stamp(
      s < 0 ? busFace : jrNorthFace,
      160.276 + s * 0.079,
      3.078,
      -55.78,
      3.434,
      0.649,
      s * side,
    )
    b.block(160.276, 3.574, -55.78 + s * 1.43, 0.046, 0.369, 0.036, silver, steel)
  }
}
const walnut = 0x815238

export function northReturn(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Midosuji north return'
  scene.add(g)
  const b = new Shop(g)
  upper(b)
  corner(b)
  streetEntry(b)
  arcade(b)
  const services = new T.Group()
  services.name = 'North return services'
  g.add(services)
  const serviceBatch = new Shop(services)
  northServices(serviceBatch)
  const details = serviceBatch.compile()
  const close = b.compile()
  return (p: Pos) => {
    const distance = Math.hypot(p.x - 154, p.z + 61)
    g.visible = p.y >= -6.15 && p.y <= 24 && distance < 202
    close.visible = distance < 82
    services.visible = p.y >= -1 && p.y <= 10.5 && distance < 113
    details.visible = distance < 63
  }
}
