import * as T from 'three'
import { moduleCanvas, contact, glow, solid, steel } from '../../../../core/art.ts'
import { glaze, pi, plaque, print, side, windowGlass, wood, type Shop } from '../interiors/interiorArt.ts'

const oak = 0xe1b984,
  maple = 0xf7d9a9,
  gold = 0xd0a059,
  white = 0xffffff
const pigments = [
  ['#173b81', '#3f79bf', '#83bee1'],
  ['#085864', '#229995', '#97e1ce'],
  ['#303d68', '#d66d48', '#e7b545'],
]

function brush(c: CanvasRenderingContext2D, x: number, y: number, angle: number, r: number, ink: string) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.fillStyle = ink
  c.beginPath()
  c.moveTo(0, 0)
  c.bezierCurveTo(-0.33 * r, -0.6 * r, -0.19 * r, -0.72 * r, 0, -r)
  c.bezierCurveTo(0.15 * r, -0.89 * r, 0.46 * r, -0.32 * r, 0, 0)
  c.fill()
  c.restore()
}

function bloom(c: CanvasRenderingContext2D, x: number, y: number, r: number, inks: string[]) {
  for (let i = 0; i < 8; i++) brush(c, x, y, (i * pi) / 4, r * (1 - 0.12 * (i % 2)), inks[1 + (i % 2)])
  c.fillStyle = inks[0]
  c.beginPath()
  c.arc(x, y, r * 0.23, 0, 2 * pi)
  c.fill()
}

// Each column pairs a planar plate painting with a seamless wrap for hollow ware.
const china = new T.MeshStandardMaterial({
  roughness: 0.19,
  metalness: 0.06,
  map: moduleCanvas(1536, 672, (c) => {
    c.fillStyle = '#fffcf6'
    c.fillRect(0, 0, 1536, 672)
    for (const [i, inks] of pigments.entries()) {
      c.save()
      c.translate(256 + i * 512, 256)
      const gilt = c.createLinearGradient(-196, -112, 191, 129)
      for (const [j, color] of ['#a36119', '#ffdf8e', '#a87631', '#fce59b', '#966724'].entries())
        gilt.addColorStop(j / 4, color)
      function ring(r: number, width: number, color: string | CanvasGradient) {
        c.lineWidth = width
        c.strokeStyle = color
        c.beginPath()
        c.arc(0, 0, r, 0, 2 * pi)
        c.stroke()
      }
      ring(237, 7, gilt)
      ring(226, 4, inks[0])
      ring(215, i === 1 ? 13 : 3, inks[1])
      ring(152, 4, inks[0])
      ring(145, 2, gilt)
      c.save()
      const repeats = 12 + i * 2
      for (let j = 0; j < repeats; j++) {
        c.rotate((2 * pi) / repeats)
        bloom(c, 0, -184, i === 1 ? 17 : 24, inks)
        brush(c, 22, -180, 1.03, 25, inks[0])
        brush(c, 21, -183, 2.21, 20, inks[2])
      }
      c.restore()
      if (i === 1) {
        for (let j = 0; j < 16; j++) {
          c.rotate(pi / 8)
          brush(c, 0, -26, 0.09, j % 2 ? 106 : 85, inks[j % 2])
        }
        bloom(c, 0, 0, 43, inks)
      } else {
        c.save()
        c.rotate(i * 0.57)
        c.lineWidth = 4
        c.strokeStyle = inks[0]
        c.beginPath()
        c.moveTo(-65, 108)
        c.bezierCurveTo(82, 41, -63, -26, 28, -76)
        c.moveTo(-12, 67)
        c.quadraticCurveTo(68, 52, 63, 18)
        c.stroke()
        for (const [x, y, a, r] of [
          [-34, 87, -0.94, 70],
          [-24, 77, 1.95, 49],
          [1, 32, -1.2, 68],
          [1, -21, 1.48, 52],
          [3, -52, -1.1, 53],
        ])
          brush(c, x, y, a, r, inks[0])
        bloom(c, 39, -72, 49, inks)
        bloom(c, -69, -18, 33, inks)
        bloom(c, 68, 18, 38, inks)
        c.restore()
      }
      c.fillStyle = gilt
      c.fillRect(-256, 267, 512, 7)
      c.fillRect(-256, 392, 512, 5)
      c.fillStyle = inks[0]
      c.fillRect(-256, 279, 512, 3)
      c.fillRect(-256, 383, 512, 3)
      for (let j = -192; j < 256; j += 128) {
        bloom(c, j, 332, 42, inks)
        brush(c, j + 28, 345, 0.82, 43, inks[0])
        brush(c, j - 29, 323, -2.2, 38, inks[1])
      }
      c.restore()
    }
  }),
})

function turn(points: number[][], segments: number) {
  const g = new T.LatheGeometry(
    points.map(([x, y]) => new T.Vector2(x, y)),
    segments,
  )
  // A closed lathe emits a collapsed triangle per spoke at each pole.
  // Strip them once on the shared mesh, before instancing all the shelves.
  const indices = g.index!.array
  const kept: number[] = []
  const face = new T.Triangle()
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    face.setFromAttributeAndIndices(g.attributes.position, a, b, c)
    if (face.getArea() > 0) kept.push(a, b, c)
  }
  g.setIndex(kept)
  return g
}

const well = 0.032
const plates = pigments.map((_, i) => {
  const g = turn(
    [
      [0, 0],
      [0.27, 0],
      [0.482, 0.067],
      [0.5, 0.082],
      [0.496, 0.093],
      [0.353, 0.05],
      [0.282, well],
      [0, well],
    ],
    28,
  )
  const { position, uv } = g.attributes
  for (let j = 0; j < uv.count; j++)
    uv.setXY(j, (i * 512 + 256 + 480 * position.getX(j)) / 1536, 1 - (256 + 480 * position.getZ(j)) / 672)
  return g
})

function vessel(points: number[][], segments: number, style: number, lip: number) {
  const g = turn(points, segments)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const j = i % points.length
    const v = j <= lip ? 650 - (126 * points[j][1]) / points[lip][1] : 518
    uv.setXY(i, (style + uv.getX(i)) / 3, 1 - v / 672)
  }
  return g.rotateY(-pi / 4)
}

const cups = pigments.map((_, i) =>
  vessel(
    [
      [0, 0],
      [0.255, 0],
      [0.26, 0.12],
      [0.41, 0.33],
      [0.478, 0.62],
      [0.5, 1],
      [0.464, 1],
      [0.42, 0.55],
      [0.33, 0.29],
      [0, 0.2],
    ],
    16,
    i,
    6,
  ),
)
const pot = vessel(
  [
    [0, 0],
    [0.32, 0],
    [0.33, 0.075],
    [0.46, 0.18],
    [0.5, 0.39],
    [0.467, 0.56],
    [0.33, 0.717],
    [0.29, 0.775],
    [0.312, 0.8],
    [0.29, 0.83],
    [0.064, 0.895],
    [0.09, 0.966],
    [0.061, 1],
    [0, 1],
  ],
  24,
  0,
  8,
)
const handle = new T.TubeGeometry(
  new T.CatmullRomCurve3([
    new T.Vector3(0.36, 0.292, 0),
    new T.Vector3(0.566, 0.34, 0),
    new T.Vector3(0.716, 0.683, 0),
    new T.Vector3(0.649, 0.876, 0),
    new T.Vector3(0.458, 0.791, 0),
  ]),
  11,
  0.04,
  6,
)

const spout = turn(
  [
    [0.153, 0],
    [0.115, 0.34],
    [0.067, 0.71],
    [0.082, 1],
    [0.063, 1],
    [0.052, 0.75],
    [0, 0.73],
  ],
  12,
)
const tip = spout.attributes.position
for (let j = 0; j < tip.count; j++) {
  const y = tip.getY(j)
  tip.setX(j, tip.getX(j) - 0.36 - 0.5 * y - 0.038 * Math.sin(2 * pi * y))
}
spout.computeVertexNormals()

function plate(b: Shop, x: number, y: number, z: number, d: number, style: number, pitch = 0) {
  b.block(x, y, z, d, d, d, white, china, 0, pitch, 0, plates[style])
}

function teacup(b: Shop, x: number, y: number, z: number, style: number) {
  plate(b, x, y, z, 0.158, style)
  const base = y + 0.158 * well
  b.block(x, base, z, 0.105, 0.078, 0.105, white, china, 0, 0, 0, cups[style])
  b.block(x, base, z, 0.105, 0.078, 0.105, white, glaze, 0, 0, 0, handle)
  contact(b, x, y - 0.022, z, 0.216, 0.2)
}

function teapot(b: Shop, x: number, y: number, z: number) {
  b.block(x, y, z, 0.193, 0.18, 0.193, white, china, 0, 0, 0, pot)
  b.block(x - 0.022, y + 0.022, z, 0.193, 0.133, 0.193, white, glaze, 0, 0, 0, handle)
  b.block(x, y + 0.043, z, 0.193, 0.107, 0.193, white, glaze, 0, 0, 0, spout)
  contact(b, x, y - 0.022, z, 0.286, 0.25)
}

function arch(open: boolean) {
  const s = new T.Shape()
  s.moveTo(0.786, 0)
  s.lineTo(0.786, 1.704)
  s.absellipse(0, 1.704, 0.786, 0.482, 0, pi, false, 0)
  s.lineTo(-0.786, 0)
  if (open) {
    s.lineTo(-0.724, 0)
    s.lineTo(-0.724, 1.704)
    s.absellipse(0, 1.704, 0.724, 0.422, pi, 0, true, 0)
    s.lineTo(0.724, 0)
  }
  s.closePath()
  const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 20 })
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) * 0.45, uv.getY(i) * 0.45)
  return g
}
const surround = arch(true),
  back = arch(false)
const tickets = ['Tea cup & saucer', 'Tea pot', 'Plate'].map((s) =>
  plaque(s, '', '#fffcf4', '#22545c', 180, 42),
)

function cabinet(b: Shop) {
  b.block(0, 0.028, -0.275, 1.49, 0.056, 0.445, 0x926746, wood)
  b.block(0, 0.338, -0.299, 1.572, 0.564, 0.446, oak, wood)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const x = s * 0.382 + k * 0.191
      b.block(x, 0.338, -0.062, 0.375, 0.55, 0.028, maple, wood)
      b.block(x, 0.338, -0.044, 0.317, 0.486, 0.009, 0xfff5e1)
      const pull = s * 0.382 + k * 0.037
      for (const y of [0.384, 0.476]) b.block(pull, y, -0.026, 0.009, 0.009, 0.028, gold, steel)
      b.block(pull, 0.43, -0.012, 0.011, 0.108, 0.011, gold, steel)
    }
  }
  b.block(0, 0.62, -0.522, 1, 1, 0.038, 0xfff8e6, solid, 0, 0, 0, back)
  b.block(0, 0.62, -0.484, 1, 1, 0.462, oak, wood, 0, 0, 0, surround)
  b.block(0, 0.62, -0.482, 0.981, 0.991, 0.436, maple, wood, 0, 0, 0, surround)
  b.block(0, 2.718, -0.19, 0.27, 0.019, 0.12, 0xffefd2, glow)
  b.light(0, 2.447, -0.482, 0.72, 0.427)
}

function easel(b: Shop, x: number, y: number, d: number, style: number) {
  const pitch = side - 0.176
  // The low point is on the rolled lip, not the plate's foot or its flat well.
  const center = y + 0.014 + d * (0.5 * Math.sin(pitch) - 0.082 * Math.cos(pitch))
  plate(b, x, center, -0.376, d, style, pitch)
  b.block(x, y + 0.007, -0.358, d * 0.52, 0.014, 0.155, 0xaf8452, steel)
  b.pipe(x, y + 0.012, -0.425, x, center, -0.376, 0.012, gold, steel, true)
  for (const s of [-1, 1])
    b.block(x + s * 0.14 * d, y + 0.025, -0.376 + d * 0.18, 0.009, 0.036, 0.01, gold, steel)
}

export function porcelainBay(b: Shop, variant: number): void {
  cabinet(b)
  for (let row = 0; row < 5; row++) {
    const y = 0.65 + row * 0.375
    b.block(0, y - 0.015, -0.257, 1.42, 0.03, 0.454, 0xfff9ed)
    b.block(0, y - 0.015, -0.025, 1.418, 0.03, 0.012, maple, wood)
    if (row) {
      b.block(0, y - 0.035, -0.09, 1.397, 0.01, 0.029, 0xfff0d5, glow)
      b.light(0, y - 0.204, -0.482, 1.403, 0.322)
    }
    if (row === 4) {
      easel(b, 0, y, 0.392, variant % 3)
      for (const s of [-1, 1]) {
        const style = (variant + 2) % 3
        easel(b, s * 0.452, y, 0.267, style)
        teacup(b, s * 0.452, y, -0.144, style)
      }
      b.stamp(tickets[2], 0, y - 0.015, -0.018, 0.113, 0.025)
      continue
    }
    const n = 3 + ((row + variant) % 2)
    for (let i = 0; i < n; i++) {
      const pattern = (variant + row + i) % 3
      easel(b, (i / (n - 1) - 0.5) * 1.004, y, 0.29 - pattern * 0.023, pattern)
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.478
      const style = (variant + row + i) % 3
      let ticket = tickets[0]
      if (i !== (variant + row) % 3) teacup(b, x, y, -0.146, style)
      else if (n === 3) {
        teapot(b, x, y, -0.151)
        ticket = tickets[1]
      } else {
        for (let k = 0; k < 3; k++) plate(b, x, y + k * 0.204 * well, -0.151, 0.204, style)
        contact(b, x, y - 0.022, -0.151, 0.255, 0.247)
        ticket = tickets[2]
      }
      b.stamp(ticket, x, y - 0.015, -0.018, 0.113, 0.025)
    }
  }
}

const linen = ['#23547e', '#258986'].map((ink) =>
  print(768, 384, (c, w, h) => {
    c.fillStyle = ink
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#c8ffff20'
    for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 1, h)
    for (let j = 0; j < h; j += 4) c.fillRect(0, j, w, 1)
    c.lineWidth = 2
    c.strokeStyle = '#d8faf655'
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 13; i++) {
        const x = i * 64 + 32 * (j % 2)
        c.beginPath()
        c.moveTo(x - 32, j * 24)
        c.quadraticCurveTo(x, j * 24 - 36, x + 32, j * 24)
        c.quadraticCurveTo(x, j * 24 + 36, x - 32, j * 24)
        c.stroke()
      }
    c.strokeStyle = '#fdecbd'
    c.strokeRect(14, 14, w - 28, h - 28)
    c.setLineDash([7, 5])
    c.strokeRect(21, 21, w - 42, h - 42)
  }),
)

const crystal = windowGlass.clone()
crystal.opacity = 0.39
const stemware = turn(
  [
    [0, 0],
    [0.39, 0],
    [0.383, 0.014],
    [0.07, 0.042],
    [0.037, 0.093],
    [0.037, 0.407],
    [0.08, 0.467],
    [0.315, 0.508],
    [0.465, 0.589],
    [0.5, 0.719],
    [0.41, 1],
    [0.39, 1],
    [0.48, 0.717],
    [0.428, 0.604],
    [0.305, 0.523],
    [0, 0.49],
  ],
  20,
)
const lip = new T.TorusGeometry(0.4, 0.011, 4, 24).rotateX(side)
function setting(b: Shop, style: number) {
  const y = 0.81
  b.block(0, 0.8065, 0, 0.876, 0.005, 0.438, 0x246267)
  b.stamp(linen[style], 0, 0.8097, 0, 0.872, 0.434, 0, -side)
  plate(b, -0.04, y, 0.015, 0.31, style)
  plate(b, -0.04, y + 0.31 * well, 0.015, 0.194, 1 - style)
  contact(b, -0.04, y - 0.022, 0.015, 0.388, 0.39)
  teacup(b, 0.26, y, 0.083, style)
  for (const [x, d, h] of [
    [0.2, 0.091, 0.211],
    [0.326, 0.077, 0.164],
  ]) {
    b.block(x, y, -0.117, d, h, d, 0xe1f4f6, crystal, 0, 0, 0, stemware)
    b.block(x, y + h, -0.117, d, d, d, 0xffdb96, steel, 0, 0, 0, lip)
    contact(b, x, y - 0.022, -0.117, d, d)
  }
  for (const x of [-0.225, 0.14]) {
    b.block(x, y + 0.003, 0.078, 0.013, 0.006, 0.127, gold, steel)
    b.block(x, y + 0.003, 0.018, 0.016, 0.006, 0.012, 0xffdea9, steel)
  }
  b.block(0.145, y + 0.003, -0.038, 0.021, 0.004, 0.101, 0xffebcb, steel)
  b.block(-0.225, y + 0.003, -0.007, 0.026, 0.005, 0.042, 0xffebcb, steel)
  for (let i = 0; i < 4; i++)
    b.block(-0.2355 + i * 0.007, y + 0.004, -0.055, 0.003, 0.004, 0.057, 0xffebcb, steel)
  b.block(-0.322, y + 0.007, 0.016, 0.108, 0.014, 0.245, 0xfff8ec)
  b.block(-0.308, y + 0.016, 0.016, 0.08, 0.006, 0.242, 0xf9f4e5)
  b.block(-0.322, y + 0.011, 0.054, 0.111, 0.022, 0.037, gold, steel)
}

const vase = vessel(
  [
    [0, 0],
    [0.32, 0],
    [0.332, 0.044],
    [0.5, 0.26],
    [0.467, 0.54],
    [0.19, 0.82],
    [0.184, 0.934],
    [0.245, 1],
    [0.205, 1],
    [0.157, 0.934],
    [0.168, 0.82],
    [0, 0.42],
  ],
  24,
  1,
  8,
)
const petal = new T.SphereGeometry(0.5, 8, 5)
function bouquet(b: Shop) {
  const x = -0.203
  b.block(x, 0.807, 0, 0.144, 0.216, 0.144, white, china, 0, 0, 0, vase)
  contact(b, x, 0.785, 0, 0.2, 0.188)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = i === 0 ? 0 : 0.09 + (i % 3) * 0.042
    const u = r * Math.sin(a),
      v = r * Math.cos(a),
      y = 1.408 - r * 0.65 - 0.044 * (i % 2)
    b.pipe(x, 0.999, 0, x + u, y, v, 0.004, 0x59764a)
    for (const s of [-1, 1]) {
      const t = 0.5 + s * 0.14,
        angle = a + s * 0.93
      b.block(
        x + u * t + 0.033 * Math.sin(angle),
        1 + (y - 1) * t + 0.02,
        v * t + 0.033 * Math.cos(angle),
        0.035,
        0.009,
        0.083,
        s === 1 ? 0x629178 : 0x85a46b,
        solid,
        angle,
        -0.52,
        0,
        petal,
      )
    }
    for (let j = 0; j < 6; j++) {
      const angle = a + (j * pi) / 3
      b.block(
        x + u + 0.016 * Math.sin(angle),
        y,
        v + 0.016 * Math.cos(angle),
        0.023,
        0.011,
        0.037,
        i % 3 ? 0xfff9e5 : 0xedaa87,
        solid,
        angle,
        -0.38,
        0,
        petal,
      )
    }
    b.block(x + u, y + 0.005, v, 0.019, 0.017, 0.019, 0xe9b341, solid, 0, 0, 0, petal)
  }
}

export function porcelainTable(b: Shop): void {
  b.block(0, 0.775, 0, 2.34, 0.058, 1.19, maple, wood)
  b.block(0, 0.744, 0, 2.303, 0.012, 1.153, oak, wood)
  for (const s of [-1, 1]) {
    b.block(0, 0.696, s * 0.428, 1.9, 0.102, 0.048, oak, wood)
    b.block(s * 0.95, 0.696, 0, 0.048, 0.102, 0.856, oak, wood)
    for (const k of [-1, 1]) {
      b.pipe(k * 1.019, 0.026, s * 0.479, k * 0.95, 0.742, s * 0.428, 0.072, maple, wood, true)
      b.block(k * 1.019, 0.017, s * 0.479, 0.076, 0.034, 0.076, gold, steel)
      setting(b.at({ x: k * 0.625, z: s * 0.325, yaw: s > 0 ? 0 : pi }), k === s ? 0 : 1)
    }
  }
  b.block(0, 0.8055, 0, 2.288, 0.003, 0.193, 0xabd7d4)
  for (const z of [-0.086, 0.086]) b.block(0, 0.8075, z, 2.288, 0.001, 0.006, 0xffffe8)
  teapot(b, 0.22, 0.807, 0)
  bouquet(b)
}
