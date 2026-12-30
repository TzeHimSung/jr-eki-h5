import * as T from 'three'
import { moduleCanvas, glow, label, shadow, steel } from '../../../../core/art.ts'
import { pi, plaque, wood, type Shop } from '../interiors/interiorArt.ts'

const white = 0xf7f7f3,
  ash = 0xe9ebeb,
  bamboo = 0xffdea5,
  ink = 0x20222a,
  navy = 0x222e4a,
  beige = 0xe1c9a4,
  grey = 0xa1a2a4,
  wine = 0x8f3343,
  pine = 0x265746

// Millimetres throughout the stock meshes. The lower rim rises into the bill;
// the last three rings form the covered button where the six seams meet.
function crownGeometry() {
  const profile = [
    [91, 0],
    [94, 4],
    [97, 30],
    [97, 70],
    [86, 93],
    [64, 112],
    [36, 123],
    [7, 126],
    [8, 130],
    [0, 132],
  ]
  const g = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    24,
    pi,
  )
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i),
      rise = Math.max(0, position.getZ(i) / 91) ** 2
    position.setY(i, y + Math.max(0, 20 - y) * rise)
    uv.setY(i, y / 132)
  }
  return g.scale(1, 1, 1.09)
}

const twill = new T.MeshStandardMaterial({
  roughness: 0.93,
  map: moduleCanvas(768, 192, (c) => {
    c.fillStyle = '#fafafa'
    c.fillRect(0, 0, 768, 192)
    c.fillStyle = '#c6c6c6'
    c.fillRect(0, 7, 768, 2)
    c.fillRect(0, 181, 768, 2)
    for (let x = 0; x <= 768; x += 128) {
      c.fillStyle = '#bdbdbd'
      c.fillRect(x - 1, 8, 2, 184)
      c.fillStyle = '#d8d8d8'
      for (let y = 10; y < 184; y += 6) {
        c.fillRect(x - 5, y, 1.5, 4)
        c.fillRect(x + 4, y, 1.5, 4)
      }
      if (x < 768) {
        c.beginPath()
        c.arc(x + 64, 49, 3.7, 0, pi * 2)
        c.fillStyle = '#575757'
        c.fill()
        c.strokeStyle = '#cbcbcb'
        c.lineWidth = 2
        c.stroke()
      }
    }
  }),
})

// A rounded cut at the front, a shallow arch across the width and a slight
// forward rake. The circular foil follows the same cloth surface.
const height = (x: number, z: number) => 29 - 22 * (x / 84) ** 2 - 0.066 * (z - 96)
function billGeometry() {
  const g = new T.BoxGeometry(2, 1, 2, 14, 1, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) * pi) / 2,
      x = 84 * Math.sin(a),
      z = p.getZ(i) > 0 ? 96 + 84 * Math.cos(a) : 36 + 43 * Math.cos(a)
    p.setXYZ(i, x, height(x, z) + (p.getY(i) - 0.5) * 5.5, z)
  }
  g.computeVertexNormals()
  return g
}

const brim = new T.MeshStandardMaterial({
  roughness: 0.84,
  map: moduleCanvas(256, 128, (c) => {
    c.fillStyle = '#fafafa'
    c.fillRect(0, 0, 256, 128)
    for (let y = 91; y < 128; y += 7) {
      c.fillStyle = '#d5d5d5'
      c.fillRect(0, y, 256, 1.5)
      c.fillStyle = '#fff'
      c.fillRect(0, y + 2, 256, 1)
    }
  }),
})
const crown = crownGeometry(),
  bill = billGeometry(),
  footprint = new T.PlaneGeometry(265, 298).rotateX(-pi / 2).translate(0, 2, 11),
  sticker = new T.CircleGeometry(23, 24).rotateX(-pi / 2).translate(0, 0, 141)
const foilVertices = sticker.attributes.position
for (let i = 0; i < foilVertices.count; i++) {
  foilVertices.setY(i, height(foilVertices.getX(i), foilVertices.getZ(i)) + 0.75)
}
sticker.computeVertexNormals()

function foil(name: string) {
  return new T.MeshStandardMaterial({
    roughness: 0.36,
    metalness: 0.48,
    map: moduleCanvas(128, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 128, 75)
      for (const [i, shade] of ['#aaa', '#fff', '#bbb', '#fff'].entries()) g.addColorStop(i / 3, shade)
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
      c.strokeStyle = '#272727'
      for (const r of [49, 56]) {
        c.beginPath()
        c.arc(64, 64, r, 0, pi * 2)
        c.lineWidth = r === 49 ? 4 : 2
        c.stroke()
      }
      label(c, 'NEW ERA', 64, 39, 11, '#333', 800, 'center')
      label(c, name, 64, 65, 23, '#191919', 900, 'center', 87)
      label(c, 'ADJUSTABLE', 64, 88, 9, '#333', 750, 'center')
    }),
  })
}

// Match the straight section of the crown, including its four front facets.
const patch = new T.CylinderGeometry(97.8, 97.8, 37, 4, 1, true, -pi / 6, pi / 3)
  .scale(1, 1, 1.09)
  .translate(0, 50, 0)
const lettering = new T.MeshStandardMaterial({
  alphaTest: 0.36,
  roughness: 0.76,
  map: moduleCanvas(320, 120, (c) => {
    label(c, 'NEW ERA', 160, 62, 55, '#fff', 900, 'center', 234)
  }),
})
const diamond = new T.MeshStandardMaterial({
  alphaTest: 0.36,
  roughness: 0.76,
  map: moduleCanvas(320, 120, (c) => {
    c.strokeStyle = '#fff'
    c.lineWidth = 8
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(98, 44)
    for (const [x, y] of [
      [122, 13],
      [198, 13],
      [222, 44],
      [160, 109],
      [98, 44],
      [222, 44],
    ])
      c.lineTo(x, y)
    c.moveTo(160, 109)
    for (const [x, y] of [
      [134, 44],
      [160, 13],
      [186, 44],
      [160, 109],
    ])
      c.lineTo(x, y)
    c.stroke()
  }),
})
const forty = foil('9FORTY'),
  thirty = foil('9THIRTY')

function cap(b: Shop, y: number, cloth: number, peak: number, gem: boolean) {
  const thread = cloth === beige || cloth === grey || cloth === white ? navy : white
  const piece = (g: T.BufferGeometry, m: T.Material, color: number) =>
    b.block(0, y, 0, 0.001, 0.001, 0.001, color, m, 0, 0, 0, g)
  piece(crown, twill, cloth)
  piece(bill, brim, peak)
  piece(patch, gem ? diamond : lettering, thread)
  piece(sticker, gem ? forty : thirty, gem ? 0xffcf68 : 0xe3e8ee)
  piece(footprint, shadow, 0xffffff)
}

const rows = [
  [ink, ink, navy, grey, white],
  [beige, white, 0xadbda8, pine, ink],
  [navy, 0x455d86, 0x87abc4, grey, white],
  [wine, 0xbf4835, 0xe29578, beige, ink],
  [ink, 0x574738, 0x957348, beige, white],
  [navy, pine, ink, ink, grey],
]

function drawer(b: Shop, x: number, y: number, z: number, w: number, h: number) {
  b.block(x, y, z, w, h, 0.018, white)
  b.block(x, y + h * 0.29, z + 0.01, 0.144, 0.024, 0.006, 0x484c4b)
  b.block(x, y + h * 0.29 + 0.01, z + 0.015, 0.151, 0.007, 0.015, ash, steel)
}

export function capWall(b: Shop, bays: number): void {
  for (let i = 0; i < bays; i++) {
    const rack = b.at({ x: (i + 0.5 - bays / 2) * 1.208, z: 0, yaw: 0 })
    rack.block(0, 1.39, -0.513, 1.206, 2.78, 0.042, white)
    rack.block(0, 0.035, -0.29, 1.148, 0.07, 0.402, 0x858889, steel)
    rack.block(0, 0.327, -0.271, 1.196, 0.514, 0.442, 0x949591)
    for (const x of [-0.297, 0.297]) for (const y of [0.2, 0.454]) drawer(rack, x, y, -0.041, 0.585, 0.245)
    for (const x of [-0.586, 0.586]) rack.block(x, 1.635, -0.25, 0.031, 2.102, 0.484, ash, steel)
    for (let j = -7; j <= 7; j++)
      rack.block(j * 0.076, 1.631, -0.484, 0.072, 2.09, 0.016, j % 2 ? 0xffe9c2 : 0xffefd1, wood)
    rack.block(0, 2.73, -0.25, 1.206, 0.096, 0.484, white)
    for (let j = 0; j < 6; j++) {
      const y = 0.62 + j * 0.35
      rack.block(0, y - 0.018, -0.247, 1.142, 0.036, 0.466, bamboo, wood)
      rack.block(0, y + 0.306, -0.047, 1.115, 0.016, 0.046, 0xffedd1, glow)
      rack.light(0, y + 0.157, -0.474, 1.135, 0.31)
      const row = rows[(i + j + bays) % rows.length]
      for (const [k, color] of row.entries()) {
        const item = rack.at({ x: (k - 2) * 0.222, z: -0.232, yaw: (2 - k) * 0.043 })
        cap(item, y, color, color === white ? row[0] : color, (i + j + k) % 3 === 0)
      }
    }
  }
}

const opening = plaque('UMEDA SOUTH', '9FORTY    /    9THIRTY', '#fbfaf6', '#20242b', 384, 154)
export function capIsland(b: Shop): void {
  b.block(0, 0.04, 0, 1.7, 0.08, 0.902, 0x737675, steel)
  b.block(0, 0.455, 0, 1.795, 0.75, 0.99, 0x9d9f9c)
  b.block(0, 0.855, 0, 1.864, 0.05, 1.104, bamboo, wood)
  b.block(0, 1.188, 0, 1.491, 0.044, 0.652, bamboo, wood)
  b.block(0, 1.298, 0, 0.38, 0.176, 0.032, ash, steel)
  for (const yaw of [0, pi]) {
    const face = b.at({ x: 0, z: 0, yaw })
    for (const x of [-0.677, 0.677]) face.block(x, 1.023, 0.211, 0.034, 0.286, 0.034, ash, steel)
    face.block(0, 1.159, 0.295, 1.421, 0.014, 0.026, 0xfff1d8, glow)
    face.stamp(opening, 0, 1.298, 0.017, 0.367, 0.149)
    const colors = yaw ? [pine, white, wine, navy] : [ink, wine, white, pine]
    for (const [i, color] of colors.entries()) {
      const x = (i - 1.5) * 0.438
      for (let j = 0; j < 3; j++) drawer(face, x, 0.207 + j * 0.248, 0.504, 0.429, 0.237)
      cap(face.at({ x, z: 0.36, yaw: -x * 0.21 }), 0.88, color, color === white ? navy : color, i % 2 === 1)
    }
    cap(face.at({ x: -0.434, z: 0.12, yaw: 0.14 }), 1.21, beige, beige, true)
    cap(face.at({ x: 0.434, z: 0.12, yaw: -0.14 }), 1.21, grey, grey, false)
  }
}
