import * as T from 'three'
import { canvas, contact, glow, label, moduleCanvas, random, solid, steel } from '../../../../core/art.ts'
import { diamorLamp } from './diamorLamp.ts'
import { downlight, pi, plaque, print, Shop, side } from '../interiors/interiorArt.ts'
import { crownRadius, diamor, diamorColumns, piazzaYaw } from './undergroundLayout.ts'
import { drawArrow } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const ivory = 0xebdfc8,
  champagne = 0xbc9f71,
  bronze = 0x765c42,
  pewter = 0x8a867f
const slab = new T.CircleGeometry(1, 128)
// Share the start point exactly, including for rays along the +X seam.
const edge = slab.attributes.position
edge.setXYZ(edge.count - 1, edge.getX(1), edge.getY(1), edge.getZ(1))
const shell = new T.CylinderGeometry(1, 1, 1, 112, 1, true)
const inside = new T.MeshStandardMaterial({ side: T.BackSide, color: 0xfffdea, roughness: 0.58 })

// Set individual stones on concentric courses. Petal and leaf colours are
// selected by the centroid of a tessera, not overprinted on the finished floor.
function mosaic() {
  const map = canvas(2048, 2048, (c) => {
    c.fillStyle = '#665f57'
    c.fillRect(0, 0, 2048, 2048)
    c.translate(1024, 1024)
    const rand = random(2498)
    const chalk = ['#eee7d9', '#faf1dd', '#e5dcc6', '#f7eee6']
    const russet = ['#b07254', '#9f6148', '#bd825e', '#a77459']
    const sand = ['#dbc09e', '#f4d5a4', '#ecd5b8', '#f3d3b4']
    const basalt = ['#494b46', '#42392e', '#515345', '#363b36']
    for (let j = 0; j < 71; j++) {
      const inner = j * 14.43,
        outer = inner + 14.43
      const count = Math.max(8, Math.round(outer * 0.445))
      for (let k = 0; k < count; k++) {
        const a = (pi * 2 * (k + 0.5)) / count
        const border = [19, 28, 34, 44, 48, 69].includes(j)
        let shades = border ? basalt : j < 25 || (j >= 35 && j <= 43) ? sand : chalk
        if (j === 25 || j === 47 || j === 68 || j === 30) shades = russet
        if (j >= 50 && j < 67) {
          const t = (a % (pi / 4)) - pi / 8
          shades = Math.abs(t) > 0.136 && j > 52 && j < 65 ? russet : chalk
        }
        const delta = pi / count
        c.beginPath()
        c.arc(0, 0, outer - 0.36, a - delta, a + delta)
        c.arc(0, 0, inner + 0.22, a + delta, a - delta, true)
        c.closePath()
        c.fillStyle = shades[Math.floor(rand() * 4)]
        c.fill()
        c.lineWidth = 0.861
        c.strokeStyle = '#4e413e90'
        c.stroke()
      }
    }
    // Tight arcs of small tesserae form the eight dark rosettes.
    for (let i = 0; i < 8; i++) {
      const angle = (pi * (i + 0.5)) / 4
      c.save()
      c.rotate(angle)
      c.translate(838.5, 0)
      for (let j = 0; j < 14; j++) {
        const n = Math.max(12, Math.round((j + 1) * 6.57))
        const r = (j + 1) * 7.46
        for (let k = 0; k < n; k++) {
          const a = (2 * pi * (k + 0.5)) / n
          const petal = Math.cos(8 * a)
          let shades = chalk
          if (j < 2) shades = sand
          else if (j < 3.093 + petal) shades = russet
          else if (j < 6.974 + 3.766 * petal) shades = basalt
          else if (j > 10 && j < 13 && petal < -0.738) shades = russet
          c.beginPath()
          c.arc(0, 0, r, a - pi / n, a + pi / n)
          c.arc(0, 0, r - 7.42, a + pi / n, a - pi / n, true)
          c.closePath()
          c.fillStyle = shades[Math.floor(rand() * 4)]
          c.fill()
          c.lineWidth = 0.89
          c.strokeStyle = '#554840ba'
          c.stroke()
        }
      }
      c.restore()
    }
  })
  map.anisotropy = 12
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.433,
    metalness: 0.061,
    bumpMap: map,
    bumpScale: 0.009,
  })
}
// A faceted aggregate border follows the six supports, not the eight
// interior rosettes. Leave the tiled field visible through the centre.
const corners = Array.from({ length: 24 }, (_, i) => {
  const angle = piazzaYaw + (i * pi) / 12
  const r = [9.851, 8.969, 9.473, 8.969][i % 4]
  return new T.Vector2(r * Math.sin(angle), -r * Math.cos(angle))
})
const trim = new T.ShapeGeometry(new T.Shape(corners))
for (let j = 0; j < trim.attributes.uv.count; j++) {
  const uv = trim.attributes.uv
  uv.setXY(j, 0.5 + uv.getX(j) / 20, 0.5 + uv.getY(j) / 20)
}
const terrace = new T.MeshStandardMaterial({
  roughness: 0.316,
  metalness: 0.081,
  map: moduleCanvas(1024, 1024, (c) => {
    const rand = random(872)
    c.fillStyle = '#94877d'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 28; i++)
      for (let j = 0; j < 28; j++) {
        c.fillStyle = ['#e5cdae', '#e0c7ad', '#ead4b8', '#e5caa4'][Math.floor(rand() * 4)]
        c.fillRect((1024 * i) / 28 + 0.195, (1024 * j) / 28 + 0.195, 36.14, 36.14)
      }
    c.translate(512, 512)
    c.beginPath()
    for (const v of corners) c.lineTo(v.x * 48.957, -v.y * 48.957)
    c.closePath()
    c.lineWidth = 86
    c.strokeStyle = '#946451'
    c.stroke()
    c.lineWidth = 75
    c.strokeStyle = '#554c43'
    c.stroke()
    const stones = ['#514d46', '#e6dec8', '#cbc0a7', '#8c6f54', '#efebde']
    for (let i = 0; i < corners.length; i++) {
      const a = corners[i],
        b = corners[(i + 1) % corners.length]
      for (let j = 0; j < 1364; j++) {
        const u = rand(),
          radius = 45.66 + rand() * 6.694
        const x = (a.x + (b.x - a.x) * u) * radius
        const y = -(a.y + (b.y - a.y) * u) * radius
        c.fillStyle = stones[Math.floor(5 * rand())]
        c.fillRect(x, y, 2.33 + rand() * 1.556, 2.321 + rand() * 1.236)
      }
    }
  }),
})
const travertine = new T.MeshStandardMaterial({
  roughness: 0.263,
  map: moduleCanvas(512, 512, (c) => {
    const rand = random(274)
    c.fillStyle = '#ebdbc6'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 140; i++) {
      const x = rand() * 512
      c.beginPath()
      c.moveTo(x, 0)
      c.quadraticCurveTo(x + rand() * 31 - 15, 235, x + rand() * 19, 512)
      c.lineWidth = 0.756 + rand() * 8.331
      c.strokeStyle = i % 3 ? '#fffdeb14' : '#9f6e4216'
      c.stroke()
    }
  }),
})
const leaflets = [0, 1].map(
  (i) =>
    new T.MeshBasicMaterial({
      map: moduleCanvas(435, 576, (c) => {
        const colour = i ? '#8c2435' : '#194537',
          honey = '#eacb86'
        const rand = random(1500 + i)
        c.fillStyle = '#fffbef'
        c.fillRect(0, 0, 435, 576)
        c.fillStyle = colour
        c.fillRect(9, 9, 417, 501)
        for (let j = 0; j < 67; j++) {
          const a = rand() * pi * 2,
            d = 85 + 132 * rand()
          const x = 217 + Math.sin(a) * d,
            y = 213 + Math.cos(a) * d * 0.73
          c.strokeStyle = rand() > 0.5 ? '#fff3db' : '#e8c77f'
          c.lineWidth = rand() * 2.1 + 0.55
          c.beginPath()
          c.moveTo(x - 4, y)
          c.lineTo(x + 4, y)
          c.moveTo(x, y - 6)
          c.lineTo(x, y + 6)
          c.stroke()
        }
        for (let j = 0; j < 16; j++) {
          c.save()
          c.translate(217, 196)
          c.rotate((j * pi) / 8)
          c.fillStyle = j % 2 ? '#cc8546' : '#f3d68a'
          c.beginPath()
          c.moveTo(0, -119)
          c.lineTo(15, -30)
          c.lineTo(0, -9)
          c.lineTo(-15, -30)
          c.fill()
          c.restore()
        }
        label(c, i ? 'Wonder Christmas' : 'Snow Fantasy', 217, 361, 41, honey, 700, 'center', 392)
        label(c, '11.13   -   12.25', 217, 427, 42, '#fffaf0', 730, 'center')
        label(c, 'ファッショナブルストリート', 217, 478, 18, '#fffaf7', 590, 'center', 393)
        label(c, 'DIAMOR OSAKA', 217, 544, 29, colour, 680, 'center')
      }),
      toneMapped: false,
    }),
)
const pillar = new T.CylinderGeometry(0.5, 0.5, 1, 64)
const jacketDiameter = 3.79 / pi
const sleeve = new T.CylinderGeometry(1, 1, 1, 26, 1, true, -0.703, 1.406)
function columns(b: Shop) {
  for (const [i, [u, v]] of diamorColumns.entries()) {
    const x = u - diamor.x,
      z = v - diamor.z
    const yaw = Math.atan2(x, z) + pi
    b.block(x, 2.038, z, jacketDiameter, 4.076, jacketDiameter, 0xffffff, travertine, 0, 0, 0, pillar)
    b.round(x, 0.113, z, 1.267, 0.206, 0xcab89a, steel)
    b.round(x, 0.229, z, 1.235, 0.032, 0xdcc79a, steel)
    b.round(x, 3.973, z, 1.292, 0.146, 0xf6ebd8, travertine)
    b.round(x, 4.026, z, 1.441, 0.076, 0xd3c9af, steel)
    b.round(x, 4.101, z, 1.314, 0.083, 0xfff0d1, glow)
    if (i % 2 === 0 || i === 5) {
      b.block(x, 1.673, z, 0.609, 1.136, 0.609, 0xffffff, leaflets[i % 4 === 2 ? 0 : 1], yaw, 0, 0, sleeve)
    }
    contact(b, x, 0.032, z, 2.329, 2.329)
  }
}
function crown(b: Shop) {
  const disk = (r: number, y: number, color: number, material: T.Material = solid) =>
    b.block(0, y, 0, r, r, 1, color, material, 0, side, 0, slab)
  const band = (r: number, R: number, y: number, color: number, material: T.Material = solid) => {
    const mesh = new T.RingGeometry(r, R, 128)
    b.block(0, y, 0, 1, 1, 1, color, material, 0, side, 0, mesh)
  }
  const dome = new T.MeshBasicMaterial({
    toneMapped: false,
    map: canvas(768, 768, (c) => {
      const ramp = c.createRadialGradient(384, 384, 0, 384, 384, 384)
      for (const [r, value] of [
        [0, '#c9c5bd'],
        [0.65, '#d3cec1'],
        [0.872, '#fff7e9'],
        [0.945, '#f4f8ee'],
        [1, '#c4bca9'],
      ] as const)
        ramp.addColorStop(r, value)
      c.fillStyle = ramp
      c.fillRect(0, 0, 768, 768)
      for (let j = 0; j < 22; j++) {
        const t = (j * pi) / 11,
          x = 384 + 342 * Math.cos(t),
          z = 384 + 342 * Math.sin(t)
        const wash = c.createRadialGradient(x, z, 0, x, z, 53)
        wash.addColorStop(0, '#fffbf4c7')
        wash.addColorStop(1, '#fffffe00')
        c.fillStyle = wash
        c.fillRect(x - 54, z - 54, 108, 108)
      }
    }),
  })
  const plaster = archPlasterMat()
  const { champagneLimestone, travertine: siennaTravertine } = oscRetailPbr()
  const { honedMarble } = jrPbr()
  disk(crownRadius + 0.33, 4.795, 0xffffff, dome)
  disk(0.627, 4.75, 0xe8d5bc, plaster)
  disk(0.558, 4.743, 0xfff8df, glow)
  disk(0.449, 4.734, 0xf5ead4, plaster)
  downlight(b, 0, 4.698, 0, 0.199)
  b.block(0, 4.479, 0, crownRadius, 0.679, crownRadius, ivory, inside, 0, 0, 0, shell)
  band(crownRadius - 0.18, crownRadius - 0.04, 4.76, 0xffe9c2, glow)
  band(7.373, crownRadius + 0.17, 4.103, 0xffffff, champagneLimestone)
  band(7.541, 7.582, 4.086, champagne, steel)
  band(7.342, 7.386, 4.089, 0xffe6bb, glow)
  band(7.75, 9.781, 4.13, 0xffffff, honedMarble)
  band(9.67, 12.112, 4.187, 0x70655a, plaster)
  band(9.654, 9.728, 4.032, bronze, steel)
  band(9.711, 9.794, 4.024, 0xffedc6, glow)
  band(12.026, 12.889, 4.108, 0xffffff, siennaTravertine)
  band(12.052, 12.136, 4.06, 0xffedcf, glow)
  for (let i = 0; i < 192; i++) {
    const a = (i * pi) / 96
    const r = b.at({ x: 0, z: 0, yaw: a })
    r.block(0, 4.139, 10.912, 0.106, 0.087, 2.266, 0x8b7e69, steel)
    if (i % 3 === 0) {
      r.block(0.142, 4.091, 10.893, 0.106, 0.05, 2.244, 0xfff7dd, glow)
      if (Math.cos(6 * (a - piazzaYaw)) < 0.858) downlight(r, 0, 4.103, 8.982, 0.157)
    }
    if (i % 8 === 0) {
      r.block(0, 4.086, 8.54, 0.024, 0.057, 2.247, 0xffffff, siennaTravertine)
      r.block(0, 4.341, 7.79, 0.04, 0.41, 0.097, 0xffffff, champagneLimestone)
      downlight(r, 0, 4.765, 5.641, 0.121)
    }
  }
}
const approach = print(863, 123, (c, w, h) => {
  c.fillStyle = '#37332c'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#dbc288'
  c.lineWidth = 3
  for (let i = 0; i < 4; i++) {
    const a = 24 + i * 7
    c.beginPath()
    c.moveTo(77 - a, 104)
    c.arc(77, 60, a, pi, pi * 2)
    c.lineTo(77 + a, 104)
    c.stroke()
    c.beginPath()
    c.moveTo(77 - a, 104)
    c.lineTo(77 + a, 60)
    c.stroke()
  }
  label(c, 'ディアモール大阪', 348, 44, 43, '#f7f1de', 690, 'center', 361)
  label(c, 'DIAMOR OSAKA', 348, 94, 29, '#f1dcad', 620, 'center')
  label(c, '円形広場', 692, 46, 39, '#fdfaf4', 640, 'center')
  label(c, 'Circular Plaza', 692, 94, 26, '#e3d7b9', 540, 'center')
})
const center = print(954, 130, (c, w, h) => {
  c.fillStyle = '#2c2c2b'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#bfa46d'
  c.fillRect(0, 0, w, 8)
  label(c, '円形広場', w * 0.5, 54, 48, '#fffaee', 720, 'center')
  label(c, 'Circular Plaza  /  DIAMOR OSAKA', w * 0.5, 102, 26, '#e3d7b9', 540, 'center')
})
const stationMouth = 2.934
const routes: [number, number, string, string, string][] = [
  [side, 13.59, 'マーケットストリート', 'Market Street', '東梅田駅'],
  [0.777, 14.25, 'バラエティストリート', 'Variety Street', '大阪駅前第4ビル'],
  [-0.56, 14.82, 'カジュアルストリート', 'Casual Street', 'JR 北新地駅'],
  [-2.271, 13.142, 'D-27', 'Street exit', '大阪第一生命ビル'],
]
function pendant(b: Shop, a: number, r: number, title: string, sub: string, to: string) {
  const q = b.at({ x: Math.sin(a) * r, z: Math.cos(a) * r, yaw: a + pi })
  const art = print(954, 130, (c, w, h) => {
    c.fillStyle = '#2c2c2b'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#bfa46d'
    c.fillRect(0, 0, w, 8)
    drawArrow(c, 53, 69, 60, 'up', '#f7efdc')
    label(c, title, 344, 56, 43, '#fefef3', 680, 'center', 469)
    label(c, sub, 344, 103, 25, '#d6e3df', 590, 'center', 431)
    c.fillStyle = '#938c80'
    c.fillRect(592, 26, 2, 82)
    label(c, to, 772, 71, 34, '#f8eddb', 640, 'center', 318)
  })
  q.block(0, 3.126, 0, 4.765, 0.719, 0.174, 0x464444, steel)
  q.stamp(art, 0, 3.126, 0.092, 4.669, 0.642)
  q.stamp(
    a === stationMouth ? approach : center,
    0,
    3.126,
    -0.092,
    4.669,
    0.642,
    pi,
  )
  for (const k of [-1, 1]) q.block(k * 1.874, 3.883, 0, 0.038, 0.875, 0.048, pewter, steel)
}

export function rotunda(g: T.Group) {
  const b = new Shop(g)
  b.block(0, 0.011, 0, 1, 1, 1, 0xffffff, terrace, 0, -side, 0, trim)
  b.block(0, 0.02, 0, 4.391, 4.391, 1, 0xe8e2d8, mosaic(), 0, -side, 0, slab)
  columns(b)
  crown(b)
  for (const route of routes) pendant(b, ...route)
  pendant(b, stationMouth, 13.35, '阪神 大阪梅田駅', 'Hanshin Osaka-Umeda', 'JR 大阪駅')
  diamorLamp(b.at({ x: 0, z: 0, yaw: pi }))
  b.compile()
}
