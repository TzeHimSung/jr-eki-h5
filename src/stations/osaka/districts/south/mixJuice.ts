import * as T from 'three'
import { Batch, canvas, glass, glow, label, random, solid, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { juice, juiceWidth } from '../underground/transferLayout.ts'

const cream = 0xfaf4e5,
  orange = 0xf5ac3e
const pot = new T.CylinderGeometry(0.492, 0.451, 1, 32)
const jar = new T.CylinderGeometry(0.494, 0.392, 1, 28)
jar.name = 'blender jar'
const lid = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const ring = new T.TorusGeometry(0.47, 0.036, 6, 24).rotateX(Math.PI / 2)

function fruitPanels() {
  const map = canvas(2560, 544, (c) => {
    const rng = random(1007)
    const ink = ['#f99a38', '#67507d', '#98bb64', '#d34654']
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(i * 475 + (i > 1 ? 660 : 0), 0)
      c.beginPath()
      c.rect(0, 0, 475, 544)
      c.clip()
      c.fillStyle = '#f8e6bd'
      c.fillRect(0, 0, 475, 544)
      if (i === 1) {
        for (let k = 0; k < 33; k++) {
          const x = rng() * 545 - 32,
            y = rng() * 618 - 59,
            r = 77 + rng() * 43
          const g = c.createRadialGradient(x - r * 0.33, y - r * 0.44, 4, x, y, r)
          g.addColorStop(0, '#eee7f3')
          g.addColorStop(0.39, '#917ca9')
          g.addColorStop(0.91, '#403563')
          g.addColorStop(1, '#382545')
          c.fillStyle = g
          c.beginPath()
          c.arc(x, y, r, 0, 6.284)
          c.fill()
        }
      } else {
        c.translate(i === 3 ? 219 : 90, 258)
        c.fillStyle = ink[i]
        c.beginPath()
        c.arc(0, 0, 390, 0, 6.284)
        c.fill()
        c.fillStyle = '#fff2b8'
        if (i === 2) {
          c.beginPath()
          c.ellipse(0, 0, 72, 94, -0.21, 0, 6.284)
          c.fill()
        }
        const n = i === 0 ? 10 : 51
        for (let j = 0; j < n; j++) {
          c.rotate((2 * Math.PI) / n)
          c.fillStyle = '#ffedbd78'
          c.fillRect(0, 12, i === 0 ? 8 : 4, i === 0 ? 355 : 248)
          if (i === 2) {
            c.fillStyle = '#342b25'
            c.beginPath()
            c.ellipse(0, 122 + rng() * 69, 4, 11, 0, 0, 6.283)
            c.fill()
          }
        }
        for (let n = 0; n < 3400; n++) {
          const a = rng() * 6.284,
            r = 65 + rng() * 328
          c.fillStyle = n % 3 ? '#ffffff46' : '#ffbbb236'
          c.beginPath()
          c.ellipse(r * Math.cos(a), r * Math.sin(a), 1.46, 3 + rng() * 8, a - Math.PI / 2, 0, 6.29)
          c.fill()
        }
      }
      c.restore()
    }
    c.fillStyle = '#ffbe42'
    c.fillRect(950, 0, 660, 544)
    c.fillStyle = '#fff4d8'
    c.beginPath()
    c.ellipse(1280, 273, 293, 223, 0, 0, 2 * Math.PI)
    c.fill()
    for (const [j, l] of ['元 祖', 'ミックス', 'ジュース', '大阪梅田'].entries()) {
      label(c, l, 1280, [109, 204, 332, 435][j], j === 0 || j === 3 ? 54 : 127, '#653523', 820, 'center', 522)
    }
  })
  const face = new T.MeshBasicMaterial({ map, color: new T.Color(1.26, 1.18, 1.08) })
  face.name = 'juice lightbox'
  return face
}

function strip() {
  const map = canvas(2048, 160, (c) => {
    c.fillStyle = '#292d29'
    c.fillRect(0, 0, 2048, 160)
    label(c, '元祖大阪梅田ミックスジュース', 1024, 80, 97, '#f3ecd8', 680, 'center', 1904)
  })
  return new T.MeshBasicMaterial({ map })
}

export function mixJuice(scene: T.Scene) {
  const g = new T.Group()
  g.position.set(juice.x, -12, juice.z)
  g.rotation.y = juice.yaw
  g.name = 'Umeda Mix Juice'
  scene.add(g)
  const b = new Batch(g),
    detail = new Batch(g)
  const w = juiceWidth
  const shell = new T.MeshStandardMaterial({ emissive: 0x7c805a, roughness: 0.44 })
  const blend = glass.clone()
  blend.opacity = 0.234
  blend.side = T.DoubleSide
  // A white-backlit kick plate with a stainless trim and raised counter.
  b.block(0, 1.95, -3.58, w, 3.938, 0.149, cream)
  b.block(0, 0.51, -0.495, w, 1.019, 0.898, 0xaeaba0, steel)
  b.block(0, 0.546, -0.042, w - 0.353, 0.84, 0.065, 0xe0ffc7, shell)
  b.block(0, 1.041, -0.442, w, 0.067, 0.873, cream, steel)
  b.block(0, 0.983, -0.056, w - 0.152, 0.039, 0.068, warm, glow)
  b.block(0, 3.405, -1.848, w, 1.174, 3.595, orange)
  b.wall(0, 3.426, -0.033, w - 0.303, 1.076, 0, fruitPanels())
  b.wall(0, 2.637, -0.022, w - 0.29, 0.375, 0, strip())
  for (const x of [-w * 0.477, -w * 0.126, w * 0.126, w * 0.477]) {
    b.block(x, 0.522, -0.017, 0.037, 1.028, 0.037, steelGray, steel)
    b.block(x, 3.407, -0.027, 0.058, 1.184, 0.044, 0xad7129, steel)
    if (Math.abs(x) > 2) {
      b.block(x, 1.991, -1.849, 0.206, 3.992, 3.624, 0xb7b2ac, steel)
      b.block(x, 2.14, -0.089, 0.206, 2.217, 0.106, orange)
    }
  }
  for (const d of [-1, 1]) {
    b.block(w * d * 0.298, 3.407, -0.027, 0.046, 1.184, 0.044, 0xad7129, steel)
    b.block(d * 1.84, 0.213, -0.043, 1.192, 0.035, 0.033, 0xd1d7a4, glow)
    b.block(d * 1.77, 2.372, -1.522, 1.34, 0.061, 0.244, warm, glow)
    b.block(d * 2.196, 1.529, -2.824, 0.83, 2.935, 0.902, steelGray, steel)
    b.block(d * 2.196, 1.548, -2.353, 0.736, 1.916, 0.074, 0x424b47)
    for (let j = 0; j < 5; j++) {
      const h = 0.721 + 0.348 * j
      b.block(d * 2.196, h, -2.182, 0.738, 0.036, 0.215, cream)
      for (let n = -1; n <= 1; n++)
        detail.block(
          d * 2.196 + n * 0.196,
          h + 0.156,
          -2.162,
          0.152,
          0.256,
          0.152,
          [0xc24636, 0xe9b753, 0x5e964a][n + 1],
          solid,
          0,
          0,
          0,
          pot,
        )
    }
  }
  // Six mixers, three to either side of a single till.
  const colours = [0x8b4863, 0x8bbd5d, 0xffbe64, 0xf7d870, 0xefa7ad, 0xffc468]
  for (let j = 0; j < 6; j++) {
    const x = (j < 3 ? -1 : 1) * (0.963 + (j % 3) * 0.594),
      z = -0.578
    b.block(x, 1.197, z, 0.429, 0.235, 0.464, cream)
    b.block(x, 1.322, z, 0.467, 0.044, 0.454, steelGray, steel)
    b.block(x, 1.413, z, 0.373, 0.145, 0.373, cream, solid, 0, 0, 0, lid)
    b.block(x, 1.744, z, 0.432, 0.56, 0.426, 0xf0f9f7, blend, 0, 0, 0, jar)
    b.block(x, 1.681, z, 0.406, 0.434, 0.403, colours[j], solid, 0, 0, 0, pot)
    b.block(x, 1.894, z, 0.401, 0.043, 0.406, 0xeee4a5, solid, 0, 0, 0, pot)
    b.block(x, 2.045, z, 0.452, 0.068, 0.454, cream, solid, 0, 0, 0, lid)
    detail.block(x, 1.414, z + 0.272, 0.048, 0.178, 0.225, steelGray, steel, 0, -0.68)
    detail.block(x, 1.334, z + 0.337, 0.084, 0.101, 0.084, cream, solid, 0, 0, 0, lid)
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4
      detail.block(
        x + 0.206 * Math.cos(a),
        1.75,
        z + 0.206 * Math.sin(a),
        0.011,
        0.505,
        0.014,
        0xbdd1ce,
        blend,
      )
    }
    b.block(x, 1.277, -0.172, 0.373, 0.391, 0.042, 0x17603f)
    b.block(x, 1.279, -0.147, 0.181, 0.18, 0.053, colours[j], solid, 0, Math.PI / 2, 0, lid)
    for (const h of [1.147, 1.418]) detail.block(x, h, -0.143, 0.24, 0.019, 0.018, cream)
  }
  b.block(0, 1.182, -0.462, 0.521, 0.225, 0.436, 0x272827)
  b.block(0, 1.392, -0.501, 0.424, 0.264, 0.118, 0x383f43, steel, 0, -0.152)
  b.block(0, 1.386, -0.437, 0.364, 0.174, 0.037, 0xa4cbbd, glow, 0, -0.152)
  for (const d of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const y = 1.174 + 0.021 * i
      detail.block(d * 0.421, y, -0.413, 0.163, 0.193, 0.163, cream, solid, 0, 0, 0, pot)
      detail.block(d * 0.421, y + 0.097, -0.413, 0.172, 0.172, 0.172, 0xab6827, solid, 0, 0, 0, ring)
    }
  b.finish(81)
  detail.finish(23)
  return (p: Pos) => {
    g.visible = p.y <= -5.93 && Math.hypot(p.x - juice.x, p.z - juice.z) < 88
  }
}
