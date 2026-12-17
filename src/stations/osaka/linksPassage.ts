import * as T from 'three'
import { glow, label, steel } from '../../core/art.ts'
import { localPoint, type Pos } from '../../core/world.ts'
import { cPiers, linksC, linksEdges, shopLine } from './linksLayout.ts'
import { Shop, downlight, pi, print, side } from './interiorArt.ts'
import { linksChannel } from './linksMedia.ts'
import { linksNorth } from './linksNorth.ts'

const ebony = 0x282627
const stone = 0x928880
const warm = 0xffedc8
const trim = 0xb4ad9f
const white = 0xf4eee6

const jr = print(904, 163, (c, w, h) => {
  c.fillStyle = '#fffdf9'
  c.fillRect(0, 0, w, h)
  label(c, '↑', 44, 83, 86, '#222', 800, 'center')
  for (const x of [131, 345]) {
    c.fillStyle = '#242223'
    c.beginPath()
    c.roundRect(x - 47, 26, 94, 111, 7)
    c.fill()
    c.fillStyle = '#fefdf5'
    c.beginPath()
    c.roundRect(x - 34, 44, 68, 51, 13)
    c.fill()
    c.fillStyle = '#29252a'
    c.fillRect(x - 27, 51, 54, 31)
    c.fillStyle = '#fefdf5'
    for (const d of [-1, 1]) {
      c.beginPath()
      c.arc(x + d * 21, 106, 6, 0, pi * 2)
      c.fill()
      c.fillRect(x + 21 * d - 3, 115, 6, 12)
    }
  }
  label(c, 'JR線', 194, 67, 36, '#252323', 680, 'left', 95)
  label(c, 'JR Lines', 194, 108, 22, '#282425', 560, 'left', 99)
  label(c, '御堂筋線', 407, 64, 33, '#272423', 670, 'left', 134)
  label(c, 'Midosuji Line', 407, 107, 21, '#272423', 520, 'left', 136)
  label(c, 'ヨドバシカメラ', 566, 51, 39, '#b62725', 830, 'left', 303)
  label(c, 'オイシイもの横丁', 566, 109, 34, '#272423', 710, 'left', 300)
})
const north = print(912, 154, (c, w, h) => {
  c.fillStyle = '#fffef9'
  c.fillRect(0, 0, w, h)
  label(c, '↑', 50, 76, 91, '#222', 760, 'center')
  label(c, 'ホテル阪急レスパイア大阪', 106, 53, 49, '#242320', 650, 'left', 760)
  label(c, 'Hotel Hankyu RESPIRE OSAKA', 106, 113, 31, '#262729', 570, 'left', 746)
})
const winter = print(216, 332, (c, w, h) => {
  c.fillStyle = '#581c18'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b94b32'
  c.beginPath()
  c.arc(109, 177, 99, 0, pi * 2)
  c.fill()
  label(c, '冬のごちそう', 108, 40, 32, '#fff9ce', 730, 'center', 187)
  for (let k = 0; k < 8; k++) {
    c.fillStyle = k % 3 ? '#ddae73' : '#678558'
    c.beginPath()
    c.ellipse(100 + 58 * Math.cos(0.7 * k), 174 + 61 * Math.sin(0.77 * k), 32, 15, k * 0.8, 0, pi * 2)
    c.fill()
  }
  label(c, 'LINKS  B1F', 108, 300, 27, '#fff5e3', 780, 'center')
})

function columns(b: Shop, y: number, ad: T.Material) {
  for (const { u, v, sides, y: level } of cPiers) {
    if (level !== y) continue
    const p = b.at({ x: u, z: v, yaw: 0 })
    p.block(0, 1.936, 0, 1.419, 3.676, 1.326, 0x554d48)
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const h = 0.917 + i * 1.134
        p.block(0, h, d * 0.651, 1.387, 1.123, 0.071, stone)
        p.block(d * 0.692, h, 0, 0.066, 1.117, 1.276, stone)
      }
      p.block(d * 0.663, 2.073, 0.674, 0.026, 3.184, 0.068, ebony, steel)
    }
    for (const d of sides) {
      const panel = p.at({ x: 0, z: 0, yaw: d * side })
      panel.block(0, 1.665, 0.756, 0.788, 2.307, 0.106, ebony, steel)
      panel.block(0, 1.665, 0.808, 0.681, 2.201, 0.044, 0x252426)
      panel.wall(0, 1.665, 0.831, 0.6058, 2 * 1.0756, 0, ad)
      panel.block(0, 1.665, 0.835, 0.611, 0.009, 0.01, 0x232323, steel)
    }
    p.block(0, 0.203, 0, 1.726, 0.388, 1.529, 0xa89c8e)
    for (const h of [0.106, 0.336, 0.393])
      p.block(0, h, 0, 1.742, 0.038, 1.537, h === 0.106 ? 0x5d564f : trim, steel)
    p.block(0, 0.433, 0, 1.677, 0.047, 1.501, 0xbbb3a9)
    p.stamp(winter, 0.078, 1.537, 0.692, 0.464, 0.696)
    p.block(-0.496, 2.421, 0.728, 0.207, 0.626, 0.065, ebony, steel)
    p.block(-0.496, 2.423, 0.765, 0.178, 0.574, 0.036, warm, glow)
    for (let j = -2; j <= 2; j++) p.block(-0.496 + 0.035 * j, 2.423, 0.793, 0.01, 0.587, 0.018, ebony, steel)
    for (const h of [2.16, 2.706]) p.block(-0.496, h, 0.791, 0.173, 0.016, 0.014, ebony, steel)
  }
}

function passageCeiling(b: Shop, y: number) {
  // Opaque perimeter soffit with genuinely recessed light wells. The
  // brighter ceiling inside each coffer remains above the sight lines.
  const span = 90,
    x = span * 0.5 - 3.6
  b.block(x, 3.974, 3.109, span, 0.194, 6.18, white)
  b.block(x, 3.69, 0.996, span, 0.38, 1.969, white)
  b.block(x, 3.69, 5.621, span, 0.38, 1.18, white)
  b.block(x, 3.771, 0.062, span, 0.511, 0.138, trim, steel)
  b.block(x, 3.717, 6.068, span, 0.534, 0.148, trim, steel)
  for (const v of [1.921, 5.058]) {
    b.block(x, 3.489, v, span, 0.081, 0.247, 0xc4b7ac)
    b.block(x, 3.633, v, span, 0.396, 0.118, 0xebe7db)
  }
  for (let j = 0; j < 12; j++) {
    const u = -3.6 + ((j + 0.5) * span) / 12
    b.block(u, 3.685, 3.493, 1.693, 0.404, 3.302, white)
    b.block(u, 3.475, 3.492, 1.764, 0.064, 3.179, 0xf3ece1)
    for (const d of [-1, 1]) {
      b.block(u, 3.441, 3.517 + d * 1.188, 1.443, 0.021, 0.069, 0x565552, steel)
      b.block(u, 3.784, 3.489 + d * 1.418, 5.821, 0.039, 0.133, 0xffcc87, glow)
      b.block(u + d * 2.847, 3.786, 3.488, 0.091, 0.029, 2.924, 0xffcf89, glow)
      downlight(b, u + d * 0.527, 3.443, 3.53, 0.149)
      for (const v of [0.582, 5.519]) downlight(b, u + d * 1.51, 3.483, v, 0.176)
    }
    if (j === 1 || j === 5 || j === 9) {
      b.block(u, 2.97, 3.59, 0.127, 0.623, 3.221, 0x6e6a64, steel)
      b.stamp(jr, u - 0.069, 2.969, 3.59, 3.19, 0.588, -side)
      b.stamp(north, u + 0.069, 2.969, 3.59, 3.19, 0.588, side)
      for (const v of [2.237, 4.931]) b.block(u, 3.397, v, 0.038, 0.263, 0.034, trim, steel)
    }
  }
  // Add the fine square bars over glazing only, never over a portal.
  for (const f of linksEdges) {
    if (f.y !== y || f.open || Math.abs(f.yaw - (Math.PI + linksC.yaw)) > 0.001) continue
    const [u] = localPoint(0, 0, -linksC.yaw, f.x - linksC.x, f.z - linksC.z)
    const n = Math.ceil(f.length / 1.73)
    for (let i = 0; i < n; i++) {
      const x = u + (i / n - 0.5) * f.length
      for (const d of [0.028, 0.141]) b.block(x + d, 1.779, 0.113, 0.022, 3.432, 0.021, 0x595553, steel)
    }
    for (const h of [0.422, 0.55, 3.04, 3.124]) b.block(u, h, 0.123, f.length, 0.021, 0.027, 0x565556, steel)
  }
}

export function linksPassage(scene: T.Scene) {
  const channel = linksChannel(true)
  const rooms = [0, 6].map((y) => {
    const g = new T.Group()
    g.name = 'C passage ' + y
    scene.add(g)
    g.position.set(linksC.x, y, linksC.z)
    g.rotation.y = linksC.yaw
    const b = new Shop(g)
    passageCeiling(b, y)
    columns(b, y, channel.material)
    linksNorth(scene, b, y)
    const small = b.compile()
    return { g, small, y }
  })
  const [x, z] = localPoint(linksC.x, linksC.z, linksC.yaw, 39, 0.5 * shopLine)
  return (time: number, p: Pos) => {
    const d = Math.hypot(p.x - x, p.z - z)
    for (const { g, small, y } of rooms) {
      g.visible = p.y > -3 && Math.abs(p.y - y) < 8.21 && d < 138
      small.visible = Math.abs(p.y - y) < 4.84 && d < 82
    }
    if (rooms.some((r) => r.g.visible)) channel.show(time)
  }
}
