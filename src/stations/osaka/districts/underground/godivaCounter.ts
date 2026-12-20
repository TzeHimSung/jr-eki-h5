import * as T from 'three'
import { glow, label, random, solid, steel } from '../../../../core/art.ts'
import { glaze, pi, plaque, print, side, terminal, windowGlass, wood, type Shop } from '../interiors/interiorArt.ts'

const maple = 0xefcc98,
  ivory = 0xfff4de,
  brass = 0xc69b61,
  cocoa = 0x4d2a1e
const lettering = print(840, 136, (c, w, h) => {
  c.fillStyle = '#603721'
  c.font = '500 124px Georgia, "Times New Roman", serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('GODIVA café', w / 2, h / 2, w - 10)
})
const wafer = plaque('GODIVA', '', '', '#ffdfa7', 144, 36)
const glass = windowGlass.clone()
glass.opacity = 0.055
glass.metalness = 0.08
glass.roughness = 0.29

const disc = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const sleeve = new T.CylinderGeometry(0.5, 0.5, 1, 20, 1, true)
const lip = new T.RingGeometry(0.482, 0.5, 20).rotateX(-side)
const tumbler = new T.CylinderGeometry(0.5, 0.375, 1, 20)
const cupType = Array.from('GODIVA', (letter) =>
  print(48, 64, (c) => {
    c.fillStyle = '#573120'
    c.font = '52px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(letter, 24, 32)
  }),
)

function pickup(b: Shop) {
  b.block(-3.49, 1.009, -0.24, 0.33, 0.038, 0.13, brass, steel)
  b.block(-3.49, 1.111, -0.24, 0.308, 0.174, 0.016, cocoa)
  b.stamp(plaque('お渡し口', 'PICK UP', '#552e20', '#fff1d4', 272, 144), -3.49, 1.111, -0.23, 0.285, 0.151)
  for (const x of [-2.85, -2.04]) {
    b.block(x, 0.999, -0.265, 0.424, 0.018, 0.302, cocoa)
    b.block(x, 1.009, -0.265, 0.405, 0.003, 0.285, 0xfff6e5)
    for (const s of [-1, 1]) {
      b.block(x, 1.013, -0.265 + s * 0.148, 0.424, 0.014, 0.007, 0x744734)
      b.block(x + s * 0.208, 1.013, -0.265, 0.008, 0.014, 0.29, 0x744734)
    }
  }
  for (const [x, z] of [
    [-2.93, -0.25],
    [-2.77, -0.293],
    [-2.04, -0.25],
  ]) {
    b.block(x, 1.076, z, 0.101, 0.131, 0.101, ivory, solid, 0, 0, 0, tumbler)
    b.round(x, 1.019, z, 0.08, 0.008, brass)
    // Follow the taper instead of floating one flat label over the cup.
    for (const [i, glyph] of cupType.entries())
      b.at({ x, z, yaw: (i - 2.5) * 0.218 }).stamp(glyph, 0, 1.076, 0.0448, 0.011, 0.015, 0, 0.096)
    b.round(x, 1.143, z, 0.109, 0.009, 0x38241e)
    b.round(x, 1.152, z, 0.099, 0.011, 0x51372b)
    b.round(x, 1.158, z, 0.079, 0.003, 0x392720)
    b.block(x, 1.161, z + 0.034, 0.019, 0.004, 0.005, 0x140c09)
  }
  // A divided caddy for stirrers and folded napkins, behind the trays.
  b.block(-2.48, 1.048, -0.622, 0.366, 0.116, 0.155, 0xab6c3c, wood)
  b.block(-2.48, 1.107, -0.622, 0.347, 0.004, 0.134, cocoa)
  for (let i = 0; i < 13; i++) {
    b.block(-2.55, 1.141, -0.672 + 0.009 * i, 0.185, 0.083, 0.007, ivory)
    b.block(
      -2.419 + 0.007 * i,
      1.159,
      -0.647 + (i % 4) * 0.016,
      0.006,
      0.126,
      0.005,
      maple,
      wood,
      0,
      0,
      0.18 - i * 0.03,
    )
  }
  b.block(-0.2, 0.993, -0.388, 0.273, 0.006, 0.214, 0x211c19)
  terminal(b, -0.2, 0.99, -0.388, plaque('GODIVA café', 'DIAMOR OSAKA', '#492f23', '#fce8bd', 384, 224))
  b.block(-0.67, 1.014, -0.228, 0.157, 0.048, 0.217, 0x312c29)
  b.block(-0.67, 1.04, -0.263, 0.121, 0.008, 0.115, 0x161d1e, glaze)
  for (let i = 0; i < 12; i++)
    b.block(
      -0.702 + (i % 3) * 0.032,
      1.041,
      -0.193 + Math.floor(i / 3) * 0.018,
      0.026,
      0.008,
      0.012,
      i === 11 ? 0x69ad84 : 0xbebbb5,
    )
}

// Thin strawberry slices pressed against the curved glass, red at the skin
// and almost white towards the cut centre. One shared mesh for all portions.
const berry = new T.SphereGeometry(0.5, 12, 6)
const flesh = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 })
const colors = []
const rind = new T.Color(0xd62416),
  core = new T.Color(0xffdcb0)
const p = berry.attributes.position
for (let i = 0; i < p.count; i++) {
  const y = p.getY(i),
    z = p.getZ(i),
    angle = p.getX(i) * (0.91 - y * 0.56)
  const r = 0.5 + z * 0.02
  p.setXYZ(i, Math.sin(angle) * r, y, Math.cos(angle) * r)
  colors.push(
    ...rind
      .clone()
      .lerp(core, Math.max(0, 2 * z) ** 4)
      .toArray(),
  )
}
berry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
berry.computeVertexNormals()

// Heights above the pad are in millimetres. A few millimetres of clear
// glass show through below the biscuit and above the shavings.
const layers = {
  tiramisu: [
    [17, 0xa66739],
    [39, 0xffdfa0],
    [62, 0x472419],
    [94, 0xedc586],
    [97, 0x803819],
  ],
  strawberry: [
    [14, 0xe9af63],
    [26, ivory],
    [32, 0xd83220],
    [91, 0xfff1c9],
  ],
  orange: [
    [9, cocoa],
    [34, 0xae7051],
    [47, 0xffaf31],
    [64, 0xffe4a8],
    [72, 0xef8514],
    [91, 0xc08d60],
  ],
}

function parfait(b: Shop, x: number, y: number, z: number, kind: keyof typeof layers, rng: () => number) {
  b.round(x, y + 0.002, z, 0.107, 0.004, 0xd6c8b5)
  b.block(x, y + 0.049, z, 0.109, 0.098, 0.109, 0xe1f7ff, glass, 0, 0, 0, sleeve)
  b.block(x, y + 0.0981, z, 0.11, 0.11, 0.11, 0xf7f5e9, glaze, 0, 0, 0, lip)
  for (const h of [0.002, 0.0975])
    b.block(x, y + h, z, 0.11, h < 0.01 ? 0.003 : 0.0012, 0.11, 0xe2dfcf, glaze, 0, 0, 0, sleeve)
  let floor = 0.004
  for (const [mm, color] of layers[kind]) {
    const top = mm / 1000
    b.round(x, y + (floor + top) / 2, z, 0.102, top - floor, color)
    floor = top
  }
  if (kind === 'strawberry') {
    const start = rng() * 1.2
    for (let i = 0; i < 6; i++)
      b.block(x, y + 0.058, z, 0.103, 0.056, 0.103, 0xffffff, flesh, start + (i * pi) / 3, 0, 0, berry)
  }
  const powder = kind === 'tiramisu'
  const chips = powder ? [0x602813, 0x914720] : kind === 'orange' ? [cocoa, 0x965032] : [0xffebaa, 0xfffbdf]
  for (let i = 0; i < 18; i++) {
    const angle = rng() * 2 * pi,
      r = Math.sqrt(rng()) * 0.043
    const size = powder ? 0.0026 : 0.013
    b.block(
      x + Math.sin(angle) * r,
      y + floor + size * 0.11,
      z + Math.cos(angle) * r,
      size,
      size * 0.3,
      size * 0.65,
      chips[i % 2],
      solid,
      angle,
      rng() - 0.5,
      rng() - 0.5,
    )
  }
  const tag = b.at({ x, z: z - 0.005, yaw: rng() * 0.85 - 0.425 })
  tag.block(0, y + 0.106, 0, 0.04, 0.002, 0.04, 0x42231c, solid, 0, side - 0.25, 0, disc)
  tag.stamp(wafer, 0, y + 0.1064, 0.0016, 0.032, 0.008, 0, -0.25)
}

function crepe(b: Shop, x: number, y: number, z: number) {
  const mid = y + 0.054
  for (const [d, depth, tint] of [
    [0.108, 0.095, 0xae612c],
    [0.096, 0.096, 0xffe8b9],
    [0.027, 0.097, 0xea8938],
  ])
    b.block(x, mid, z, d, depth, d, tint, solid, 0, side, 0, disc)
  // The pastry seam winds around the apple centre on the exposed face.
  let a = 0.014,
    c = 0
  for (let i = 1; i <= 24; i++) {
    const angle = (i * pi) / 6,
      r = 0.014 + i * 0.00145
    const u = Math.cos(angle) * r,
      v = Math.sin(angle) * r
    b.pipe(x + a, mid + c, z + 0.049, x + u, mid + v, z + 0.049, 0.003, 0xc78242, solid, true)
    a = u
    c = v
  }
  for (const s of [-1, 1]) b.oval(x + s * 0.013, y + 0.111, z + 0.005, 0.032, 0.025, 0.039, ivory)
  b.block(x, y + 0.126, z - 0.009, 0.029, 0.036, 0.003, cocoa, solid, 0.36, -0.31, -0.53)
}

function showcase(b: Shop) {
  const center = 2.081
  b.block(center, 0.849, -0.419, 3.334, 0.038, 0.824, ivory, glaze)
  b.block(center, 1.1, -0.042, 3.26, 0.464, 0.009, 0xe1f7ff, glass)
  b.block(center, 1.334, -0.412, 3.26, 0.008, 0.748, 0xe1f7ff, glass)
  for (const x of [0.44, 3.722]) {
    b.block(x, 1.1, -0.407, 0.009, 0.464, 0.71, 0xe1f7ff, glass)
    b.block(x, 1.332, -0.414, 0.052, 0.048, 0.77, ivory, glaze)
    for (const z of [-0.05, -0.756]) b.block(x, 1.088, z, 0.052, 0.44, 0.048, ivory, glaze)
  }
  for (const z of [-0.065, -0.746]) {
    b.block(center, 1.332, z, 3.23, 0.048, 0.072, ivory, glaze)
    b.block(center, 1.303, z, 3.22, 0.01, 0.064, 0xffedc1, glow)
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.87 + 0.807 * i
    b.block(x, 1.088, -0.76, 0.805, 0.44, 0.012, 0xe2e8ec, glass)
    const handle = x + (i % 2 ? -0.35 : 0.35)
    b.block(handle, 1.1, -0.787, 0.016, 0.189, 0.011, brass, steel)
    for (const y of [1.013, 1.187]) b.block(handle, y, -0.774, 0.017, 0.014, 0.023, brass, steel)
  }
  const rng = random(214)
  for (let row = 0; row < 3; row++) {
    const z = -0.23 - 0.2 * row,
      y = 0.9 + 0.024 * row
    b.block(center, (0.868 + y - 0.008) / 2, z, 3.22, y - 0.876, 0.198, 0xf0ddbf, glaze)
    for (const [i, kind] of (['tiramisu', 'strawberry', 'orange'] as const).entries()) {
      for (let j = -2; j <= 2; j++) {
        const x = 1.68 + 0.8 * i + j * 0.15
        b.block(x, y - 0.004, z, 0.14, 0.008, 0.14, 0xfffdf5)
        parfait(b, x, y, z, kind, rng)
      }
    }
    for (const x of [0.61, 0.88, 1.15]) {
      b.block(x, y - 0.004, z, 0.172, 0.008, 0.172, 0xfffdf5)
      crepe(b, x, y, z)
    }
  }
  const cards = [
    ['クレープロール', 'Baked Apple & Earl Grey'],
    ['ティラミス', 'Tiramisu'],
    ['ショートケーキ', 'Strawberry Shortcake'],
    ['ダークチョコレートとオレンジ', 'Dark Chocolate & Orange'],
  ]
  for (const [i, [title, english]] of cards.entries()) {
    const x = 0.88 + 0.8 * i
    b.block(x, 0.875, -0.09, 0.187, 0.014, 0.057, brass, steel)
    b.block(x, 0.917, -0.09, 0.186, 0.079, 0.005, ivory, glaze, 0, -0.38)
    const card = print(312, 120, (c, w) => {
      c.fillStyle = '#cda970'
      c.fillRect(13, 8, w - 26, 3)
      label(c, title, w / 2, 45, 31, '#532b1c', 600, 'center', w - 18)
      label(c, english, w / 2, 88, 20, '#775238', 500, 'center', w - 18)
    })
    b.stamp(card, x, 0.9185, -0.086, 0.18, 0.071, 0, -0.38)
  }
}

export function godivaCounter(b: Shop): void {
  // The continuous fluted plinth sets back under the pale timber apron.
  b.block(0, 0.132, -0.466, 7.37, 0.264, 0.68, 0xab6031, wood)
  for (let i = -108; i <= 108; i++) b.block(i * 0.034, 0.128, -0.122, 0.026, 0.256, 0.016, 0xd28d4c, wood)
  b.block(0, 0.257, -0.093, 7.36, 0.014, 0.036, 0xffda93, glow)
  b.light(0, 0.128, -0.11, 7.36, 0.25)
  b.block(-0.024, 0.547, -0.42, 7.512, 0.566, 0.78, maple, wood)
  b.stamp(lettering, 2.08, 0.54, -0.026, 1.434, 0.232)
  b.block(-1.695, 0.889, -0.42, 4.17, 0.118, 0.78, maple, wood)
  b.block(-1.693, 0.969, -0.419, 4.214, 0.042, 0.83, ivory, glaze)
  b.block(-1.695, 0.943, -0.021, 4.18, 0.01, 0.016, 0xffe6b5, glow)
  pickup(b)
  showcase(b)
}
