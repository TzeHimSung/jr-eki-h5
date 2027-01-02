import * as T from 'three'
import { Batch, canvas, contact, glow, random, solid, steel, warm } from '../../../../core/art.ts'
import { umedaFaceMaterial } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { planter } from '../interiors/planter.ts'
import {
  deckPlanters,
  gardenBed,
  kazeEastMastBenches,
  roseClock,
  terraceSeats,
  windPool,
  windMonument,
  windLamps,
} from './northRoofLayout.ts'

const pi = Math.PI,
  tau = pi * 2
const granite = 0xb4afa0,
  aluminum = 0xd6d7cf,
  teak = 0x995e35,
  walnut = 0x5e3928
const stone = new T.DodecahedronGeometry(0.5, 1)
const dome = new T.SphereGeometry(0.5, 20, 12, 0, tau, 0, pi * 0.514)
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const lanternTop = new T.CylinderGeometry(0.23, 0.5, 1, 6)
const water = new T.MeshStandardMaterial({ metalness: 0.32, roughness: 0.116, emissive: 0x0a191c })
const stream = new T.MeshBasicMaterial({
  color: 0xb3ddde,
  transparent: true,
  opacity: 0.61,
  depthWrite: false,
})

// A recessed light beneath a long bench throws a narrow band onto
// the deck. Fade it at both ends rather than modelling many point lights.
function deckLights(b: Batch) {
  const map = canvas(512, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#ffdf7da8')
    g.addColorStop(0.14, '#ffce5c77')
    g.addColorStop(0.44, '#ffcb4e30')
    g.addColorStop(1, '#ffd05c00')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 128)
    c.globalCompositeOperation = 'destination-in'
    const fade = c.createLinearGradient(0, 0, 512, 0)
    fade.addColorStop(0, '#fff0')
    fade.addColorStop(0.108, '#fff')
    fade.addColorStop(0.892, '#fff')
    fade.addColorStop(1, '#fff0')
    c.fillStyle = fade
    c.fillRect(0, 0, 512, 128)
  })
  const mat = new T.MeshBasicMaterial({
    map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  const plane = new T.PlaneGeometry()
  for (const [points, w, d] of [
    [terraceSeats, 7.68, 2.78],
    [deckPlanters, 4.36, 2.89],
  ] as const) {
    for (const [x, z] of points)
      for (const side of [-1, 1]) {
        b.block(
          x,
          0.043,
          z + side * (d * 0.5 + 0.667),
          w + 1.105,
          1.549,
          1,
          0xffffff,
          mat,
          side > 0 ? 0 : pi,
          -pi / 2,
          0,
          plane,
        )
      }
  }
}

function gravel() {
  const rng = random(811)
  const map = canvas(2048, 384, (c) => {
    c.fillStyle = '#d6d1c2'
    c.fillRect(0, 0, 2048, 384)
    for (let i = 0; i < 122000; i++) {
      c.fillStyle = i % 3 ? '#9b918449' : '#fff9dc77'
      c.fillRect(rng() * 2048, rng() * 384, rng() * 2 + 1, rng() + 1)
    }
    // The dry landscape passes from small ripples to larger waves.
    for (const [x, z] of [
      [237, 293],
      [734, 181],
      [1031, 294],
      [1633, 124],
    ]) {
      for (let i = 0; i < 25; i++) {
        const r = 21 + 9.39 * i
        c.strokeStyle = '#fffce45a'
        c.lineWidth = 3
        c.beginPath()
        c.ellipse(x, z, r, r * 1.18, 0, 0, tau)
        c.stroke()
        c.strokeStyle = '#615c513b'
        c.lineWidth = 2
        c.beginPath()
        c.ellipse(x, z, r + 4, r * 1.18 + 4, 0, 0, tau)
        c.stroke()
      }
    }
  })
  const m = new T.MeshStandardMaterial({ map, roughness: 0.95, emissive: 0x262421, emissiveIntensity: 0.16 })
  return m
}

function stoneLantern(b: Batch, x: number, y: number, z: number, size: number) {
  const { flamedGranite } = jrPbr()
  const column = (
    d: number,
    h: number,
    elevation: number,
    c: number,
    g: T.BufferGeometry = drum,
    m: T.Material = flamedGranite,
  ) => {
    b.block(x, y + elevation * size, z, d * size, h * size, d * size, c, m, 0.23, 0, 0, g)
  }
  column(0.72, 0.164, 0.082, granite)
  column(0.235, 0.56, 0.39, granite)
  column(0.786, 0.12, 0.713, 0xa6a392)
  column(0.478, 0.396, 0.956, 0xffdda8, drum, glow)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    b.block(
      x + Math.cos(a) * size * 0.246,
      y + size * 0.955,
      z + Math.sin(a) * size * 0.246,
      0.069 * size,
      0.432 * size,
      0.072 * size,
      granite,
      flamedGranite,
    )
  }
  column(0.985, 0.239, 1.277, granite, lanternTop)
  column(0.286, 0.238, 1.469, 0xb1b0a5, stone)
}

function fountain(g: T.Group, b: Batch, x: number, z: number) {
  const { flamedGranite, architecturalWood } = jrPbr()
  const basin = new T.LatheGeometry(
    [
      [0.194, 0],
      [0.423, 0.034],
      [0.448, 0.382],
      [0.412, 0.447],
      [0.312, 0.427],
      [0.291, 0.269],
      [0.003, 0.269],
    ].map(([r, h]) => new T.Vector2(r, h)),
    18,
  )
  b.block(x, 0.219, z, 1, 1, 1, 0x968f82, flamedGranite, 0, 0, 0, basin)
  b.block(x, 0.593, z, 0.618, 0.046, 0.618, 0x234647, water, 0, 0, 0, drum)
  b.pipe(x, 0.287, z - 0.842, x, 1.191, z - 0.842, 0.083, 0x998558, architecturalWood)
  b.pipe(x, 1.151, z - 0.979, x, 0.963, z - 0.048, 0.116, 0xbb9c59, architecturalWood)
  b.pipe(x, 1.102, z - 0.733, x, 1.097, z - 0.681, 0.13, 0x6d6035, architecturalWood)
  b.pipe(x, 0.989, z - 0.186, x, 0.981, z - 0.158, 0.122, 0x786a33, architecturalWood)
  b.pipe(x, 0.615, z - 0.048, x, 0.943, z - 0.048, 0.017, 0xc2e2d8, stream)
  const rings = Array.from({ length: 3 }, () => {
    const r = new T.Mesh(new T.TorusGeometry(0.29, 0.007, 5, 34), stream)
    r.rotation.x = -pi / 2
    r.position.set(x, 0.619, z - 0.048)
    g.add(r)
    return r
  })
  return (t: number) => rings.forEach((q, i) => q.scale.setScalar(0.038 + 0.816 * ((t * 0.48 + i / 3) % 1)))
}

export function yawaragiGarden(g: T.Group) {
  const rng = random(5702),
    b = new Batch(g),
    detail = new Batch(g)
  const { mat, trees, shrubbery, grass } = greeneryKit(g)
  const { x, z, w, d } = gardenBed
  const soil = new T.MeshStandardMaterial({
    map: canvas(256, 256, (c) => {
      c.fillStyle = '#8b9a70'
      c.fillRect(0, 0, 256, 256)
      for (let j = 0; j < 14066; j++) {
        c.fillStyle = j % 2 ? '#263e2888' : '#b9c0698c'
        c.fillRect(rng() * 256, rng() * 256, 1 + rng() * 4, 1 + rng() * 4)
      }
    }),
    roughness: 0.91,
  })
  const { flamedGranite, architecturalWood } = jrPbr()
  b.block(x, 0.107, z, w, 0.207, d, 0xb7ac9a, flamedGranite)
  b.block(x, 0.224, z, w - 0.227, 0.051, d - 0.196, 0xfdfcf7, gravel())
  for (let i = 0; i < 29; i++) {
    const u = x + ((i - 14) * w) / 29
    b.block(u, 0.15, z + d / 2 - 0.105, w / 29 - 0.018, 0.296, 0.214, 0xb5ab96, flamedGranite)
    if (i % 2 === 0) b.block(u, 0.438, z + d / 2 - 0.24, 0.122, 0.421, 0.121, 0xd0cec0, flamedGranite)
  }
  b.pipe(x - w * 0.478, 0.594, z + d / 2 - 0.24, x + w * 0.478, 0.594, z + d / 2 - 0.24, 0.069, 0xd1b57c, architecturalWood)
  for (let i = 0; i < 6; i++) {
    const u = x + (i - 2.5) * 5.48,
      v = z + ((i % 2) - 0.5) * 1.167
    for (let j = 0; j < 4; j++) {
      const U = u + (j - 1.5) * 0.69,
        V = v + Math.sin(i + j * 0.93) * 0.61
      const size = 0.858 + rng() * 1.34
      if (i === 3 && V > z) continue
      b.block(U, 0.246, V, size * 1.537, size * 0.638, size, 0x91aa62, soil, i + j, 0, 0, dome)
      detail.block(
        U,
        0.474,
        V,
        size * 0.664,
        size * 0.71,
        size * 0.632,
        0xcad87b,
        mat,
        rng() * 6,
        0,
        0,
        shrubbery,
      )
      detail.block(U + 0.319, 0.31, V - 0.391, 0.69, 0.818, 0.65, 0xd2ce81, mat, rng() * 6, 0, 0, grass)
    }
    if (i !== 3) {
      const scale = 0.596 + rng() * 0.164
      b.block(u, 0.324, v, scale, scale, scale, 0xe4f6ba, mat, rng() * 6, 0, 0, trees[[0, 3, 1, 0, 3, 0][i]])
      for (const k of [-1, 1]) b.pipe(u + k * 0.492, 0.269, v + 0.238, u, 1.433, v, 0.058, 0x937556)
    }
    for (let j = 0; j < 5; j++) {
      const U = u - 1.94 + 0.73 * j,
        V = z + 0.987 * Math.cos(i * 5.3 + j * 0.837)
      b.block(
        U,
        0.282,
        V,
        0.48 + rng(),
        0.43 + rng() * 0.71,
        0.46 + rng() * 0.35,
        0x8a8079,
        flamedGranite,
        rng() * 6,
        0.211,
        0.109,
        stone,
      )
    }
    b.block(u, 0.262, z + 1.789, 0.213, 0.128, 0.244, 0x574e43, steel)
    b.block(u, 0.322, z + 1.742, 0.167, 0.079, 0.165, 0xffdb8b, glow)
  }
  stoneLantern(b, -5.99, 0.311, -112.61, 0.904)
  stoneLantern(b, 16.68, 0.264, -110.85, 0.822)
  // Twilight Fantasy 2026 warm winter bamboo-slat garden lanterns (竹あかり) along the dry-gravel bed
  for (const [idx, [lx, lz, lh]] of [
    [-10.4, -111.55, 0.88],
    [-2.4, -112.35, 1.04],
    [0.6, -111.25, 0.78],
    [6.1, -112.45, 0.98],
    [12.4, -111.55, 0.9],
    [19.2, -112.25, 0.84],
  ].entries()) {
    const baseY = 0.29
    b.block(lx, baseY + 0.04, lz, 0.28, 0.08, 0.28, 0x4b4238, steel)
    b.block(lx, baseY + 0.08 + lh / 2, lz, 0.16, lh - 0.06, 0.16, idx % 2 ? 0xffd584 : 0xffe7ab, glow, 0, 0, 0, drum)
    for (let k = 0; k < 4; k++) {
      const a = (k * pi) / 2 + pi / 4
      b.block(lx + Math.cos(a) * 0.105, baseY + 0.08 + lh / 2, lz + Math.sin(a) * 0.105, 0.028, lh, 0.028, 0x5d432e, architecturalWood)
    }
    b.block(lx, baseY + 0.09 + lh, lz, 0.26, 0.045, 0.26, 0x5c4c3a, steel, 0, 0, 0, drum)
  }
  const tick = fountain(g, b, 2.85, -110.89)
  for (const u of [-9.12, 0.15, 10.36, 19.63]) {
    b.block(u, 0.217, -109.48, 2.691, 0.432, 0.68, granite, flamedGranite)
    for (let k = 0; k < 8; k++) b.block(u, 0.458, -109.774 + 0.084 * k, 2.692, 0.061, 0.074, teak, architecturalWood)
    b.block(u, 0.102, -109.132, 2.56, 0.031, 0.042, warm, glow)
  }
  b.finish(129)
  detail.finish(51)
  return tick
}

function turf(b: Batch) {
  const s = new T.Shape()
  s.moveTo(-83.1, 109.52)
  s.lineTo(-61.74, 109.52)
  s.bezierCurveTo(-51.26, 109.52, -51.42, 114.05, -39.42, 114.05)
  s.lineTo(-39.42, 105.51)
  s.bezierCurveTo(-40.13, 99.44, -44.82, 99.32, -51.17, 99.32)
  s.lineTo(-80.24, 99.32)
  s.lineTo(-83.1, 102.51)
  s.closePath()
  const geo = new T.ShapeGeometry(s, 26),
    uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.368, uv.getY(i) * 0.368)
  const rng = random(431)
  const map = canvas(512, 512, (c) => {
    // Mid-December dormant rooftop lawn: warm straw-olive with subtle dry
    // grass fibres and scattered copper winter leaves matching Umekita Park.
    c.fillStyle = '#8b905c'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 78000; j++) {
      c.fillStyle = ['#6d724788', '#b9a66b85', '#4c52348c', '#c8b87872'][j % 4]
      c.fillRect(rng() * 512, rng() * 512, 1.5, 1 + rng() * 3)
    }
    for (let j = 0; j < 44; j++) {
      c.fillStyle = ['#9c5934', '#d49445', '#ab7b32'][j % 3]
      c.beginPath()
      c.ellipse(rng() * 512, rng() * 512, 1.4 + rng() * 1.6, 2.6 + rng() * 2.8, rng() * pi, 0, 2 * pi)
      c.fill()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const grass = new T.MeshStandardMaterial({ map, roughness: 0.94, emissive: 0x1c1810, emissiveIntensity: 0.18 })
  b.block(0, 0.019, 0, 1, 1, 1, 0xffffff, grass, 0, -pi / 2, 0, geo)
}

function pergola(b: Batch, x: number, z: number) {
  const { architecturalWood } = jrPbr()
  const tint = 0x925236
  b.block(x, 0.178, z, 7.68, 0.316, 2.77, 0x48352b, architecturalWood)
  for (let j = 0; j < 16; j++) b.block(x, 0.341, z + (j - 7.5) * 0.171, 7.683, 0.065, 0.161, 0xb6784f, architecturalWood)
  for (const side of [-1, 1]) {
    b.block(x, 0.148, z + side * 1.393, 7.62, 0.054, 0.052, warm, glow)
    for (const d of [-1, 1]) {
      b.block(x + 3.521 * d, 1.651, z + side * 0.981, 0.163, 3.019, 0.171, 0x685446, steel)
      b.block(x + 3.521 * d, 1.67, z + side * 0.981, 0.188, 0.214, 0.193, aluminum, steel)
    }
  }
  b.block(x, 3.307, z, 7.598, 0.234, 2.738, tint, architecturalWood)
  for (let j = 0; j < 31; j++) {
    b.block(x + (j - 15) * 0.239, 3.474, z, 0.168, 0.147, 2.722, 0xa06441, architecturalWood)
    b.block(x + (j - 15) * 0.239, 3.168, z, 0.172, 0.106, 2.718, walnut, architecturalWood)
  }
  for (const u of [-2.4, 0, 2.4]) {
    b.block(x + u, 3.115, z, 0.261, 0.064, 0.263, warm, glow)
    b.block(x + u, 3.11, z + 0.852, 1.43, 0.069, 0.053, 0xffdda9, glow)
  }
  // Twilight Fantasy 2026 champagne-gold fairy-light string garlands under the pergola eaves
  for (const side of [-1, 1]) {
    for (let j = -14; j <= 14; j++) {
      const u = j * 0.245
      const sag = 0.08 * Math.sin(((j + 14) % 7) * (pi / 7))
      b.dot(x + u, 3.06 - sag, z + side * 1.18, 0.055, 0.055, 0.055, j % 3 === 0 ? 0xfff5d6 : 0xffcc70, glow)
    }
  }
  for (const d of [-1, 1]) {
    b.block(x + d * 1.727, 0.59, z, 3.392, 0.446, 0.895, 0x764733, architecturalWood)
    for (let j = -4; j < 5; j++) b.block(x + d * 1.727, 0.836, z + j * 0.095, 3.39, 0.059, 0.088, teak, architecturalWood)
  }
  contact(b, x, 0.016, z, 8.23, 4.1)
}

function windVane(g: T.Group, b: Batch) {
  const { flamedGranite } = jrPbr()
  const { x, z, w, d } = windPool
  b.block(x, 0.083, z, w, 0.15, d, 0x2b312b, flamedGranite)
  b.block(x, 0.178, z, w - 0.278, 0.064, d - 0.286, 0x28505d, water)
  for (const s of [-1, 1]) {
    b.block(x, 0.204, z + s * (d * 0.5 - 0.069), w, 0.247, 0.139, 0x8a8375, flamedGranite)
    b.block(x + s * (w * 0.5 - 0.069), 0.202, z, 0.139, 0.246, d, 0x8a8375, flamedGranite)
    b.block(x, 0.212, z + s * (d * 0.5 - 0.173), w - 0.24, 0.019, 0.032, 0xd9f1fd, glow)
  }
  const base = new T.LatheGeometry(
    [
      [0.173, 0],
      [0.308, 0.073],
      [0.591, 1.53],
      [0.661, 2.58],
      [0.602, 2.941],
      [0.367, 3.283],
      [0.014, 3.414],
    ].map((q) => new T.Vector2(...q)),
    32,
  )
  const basalt = new T.MeshStandardMaterial({ roughness: 0.63, metalness: 0.17, emissive: 0x353637, emissiveIntensity: 0.18 })
  b.block(x, 0.195, z, 1, 1, 1, 0x8b8b87, basalt, 0, 0, 0, base)
  b.block(x, 3.675, z, 0.167, 0.398, 0.166, aluminum, steel, 0, 0, 0, drum)
  const vane = new T.Group(),
    f = new Batch(vane)
  vane.name = 'Wind vane'
  vane.position.set(x, 3.858, z)
  g.add(vane)
  const scarlet = new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0.18, emissive: 0x790611 })
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.538,
      c = Math.cos(a),
      s = Math.sin(a)
    f.pipe(0, 0, 0, s * 0.798, c * 0.798, 0, 0.074, aluminum, steel)
    f.block(s * 1.492, c * 1.492, 0.055, 0.289, 1.659, 0.044, 0xd9212f, scarlet, 0, 0, -a, stone)
  }
  f.finish(181)
  return vane
}

function farmGate(b: Batch) {
  const { architecturalWood, flamedGranite } = jrPbr()
  const plaster = archPlasterMat()
  const x = -86.14,
    z = -103.01
  b.block(x, 3.269, z, 0.344, 0.928, 5.26, walnut, architecturalWood)
  b.wall(
    x + 0.179,
    3.295,
    z,
    4.333,
    0.812,
    pi / 2,
    umedaFaceMaterial({ jp: '天空の農園', en: 'Tenku-no-noen Farm', floor: '14F' }, 4.333, 0.812, 'osc', 'Tenku Farm gate'),
  )
  // The public farm closes at 18:00. Leave the real stairs visible
  // behind a barrier, not a route marker leading through a closed door.
  for (let i = 0; i < 36; i++) {
    const u = x - (i + 0.5) * 0.312
    b.block(u, 0.158 * i + 0.068, z, 0.316, 0.173, 5.12, 0xc3baaa, flamedGranite)
    b.block(u + 0.117, 0.158 * i + 0.147, z, 0.051, 0.031, 5.06, 0x716557, steel)
  }
  for (const d of [-1, 1]) {
    b.block(x - 5.66, 4.893, z + 2.601 * d, 11.42, 9.82, 0.14, 0xb7b8b4, plaster)
    b.pipe(x, 1.174, z + 2.371 * d, x - 11.22, 6.845, z + 2.371 * d, 0.063, aluminum, steel)
    b.block(x, 1.864, z + 2.455 * d, 0.203, 3.748, 0.319, walnut, architecturalWood)
    b.block(x, 0.62, z + 1.181 * d, 0.087, 1.211, 0.092, aluminum, steel)
  }
  b.block(x - 11.325, 5.092, z, 0.26, 10.18, 5.241, 0x8d928a, plaster)
  b.pipe(x, 1.18, z - 2.41, x, 1.18, z + 2.41, 0.046, 0x77503a, architecturalWood)
  b.wall(
    x + 0.059,
    1.054,
    z,
    1.809,
    0.448,
    pi / 2,
    umedaFaceMaterial({ jp: '本日の開園は終了しました', en: '7:00 – 18:00', align: 'center' }, 1.809, 0.448, 'oscLight', 'Tenku Farm closed'),
  )
}

export function windPlaza(g: T.Group) {
  const b = new Batch(g),
    plants = greeneryKit(g)
  const { architecturalWood } = jrPbr()
  const plaster = archPlasterMat()
  turf(b)
  deckLights(b)
  for (const [x, z] of terraceSeats) pergola(b, x, z)
  for (const [i, [x, z]] of deckPlanters.entries()) {
    planter(b, plants, x, 0.014, z, 4.35, 2.87, 0, 11 + i, 0.616, 0xfff4d6)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) b.block(x, 0.268 + 0.113 * j, z + side * 1.444, 4.347, 0.097, 0.062, teak, architecturalWood)
      b.block(x, 0.174, z + 1.463 * side, 4.343, 0.048, 0.044, 0xffdc94, glow)
    }
  }
  for (const [x, z] of windLamps) {
    b.pipe(x, 0, z, x, 3.12, z, 0.177, aluminum, steel)
    b.block(x, 3.118, z, 0.63, 0.083, 0.63, warm, glow, 0, 0, 0, drum)
    b.block(x, 3.217, z, 0.724, 0.128, 0.724, aluminum, steel, 0, 0, 0, drum)
  }
  // 11F Kaze-no-Hiroba east forecourt silver banner-masts with warm teak timber bench
  // bases, crescent yellow-gold finials, spotlights & vertical OSC wind banners
  // (matching 11f_kaze_plaza_osc_02.jpg & 03.jpg).
  const windBanner = umedaFaceMaterial(
    { jp: '風の広場', en: 'Kaze-no-hiroba', floor: '11F', align: 'center' },
    0.58,
    1.28,
    'oscLight',
    'Kaze-no-hiroba mast banner',
  )
  for (const mb of kazeEastMastBenches) {
    const faceSign = mb.yaw === 0 ? 1 : -1
    const mastZ = mb.z - faceSign * 0.18
    // Slatted teak & walnut timber bench base with recessed warm LED under-glow
    b.block(mb.x, 0.19, mb.z, mb.w - 0.08, 0.36, mb.d - 0.08, walnut, architecturalWood)
    for (let s = -3; s <= 3; s++) {
      b.block(mb.x, 0.43, mb.z + s * (mb.d / 7.4), mb.w, 0.068, mb.d / 8.5, teak, architecturalWood)
    }
    b.block(mb.x, 0.08, mb.z + faceSign * (mb.d * 0.5 - 0.02), mb.w - 0.18, 0.032, 0.04, 0xffdc94, glow)
    contact(b, mb.x, 0.016, mb.z, mb.w + 0.65, mb.d + 0.65)
    if (!mb.mast) continue
    // Brushed cylindrical silver mast rising cleanly behind the seat line
    b.block(mb.x, 0.49, mastZ, 0.34, 0.06, 0.34, 0x62666b, steel, 0, 0, 0, drum)
    b.block(mb.x, 2.48, mastZ, 0.24, 3.92, 0.24, aluminum, steel, 0, 0, 0, drum)
    // Signature yellow-gold crescent wind finial & twin architectural spotlight pods
    b.block(mb.x, 4.5, mastZ, 0.78, 0.07, 0.11, 0xe8be38, steel)
    for (const sx of [-0.18, 0.18]) {
      b.block(mb.x + sx, 4.18, mastZ + faceSign * 0.16, 0.11, 0.13, 0.14, 0x4b4f54, steel)
      b.dot(mb.x + sx, 4.11, mastZ + faceSign * 0.19, 0.07, 0.03, 0.07, 0xfff0c8, glow, true)
    }
    // Paired vertical white OSC Kaze-no-hiroba hanging banners on horizontal silver arms
    for (const side of [-1, 1]) {
      const bx = mb.x + side * 0.44
      for (const armY of [2.56, 3.88]) {
        b.block(mb.x + side * 0.38, armY, mastZ, 0.7, 0.035, 0.035, aluminum, steel)
      }
      b.block(bx, 3.22, mastZ, 0.6, 1.3, 0.022, 0xeae7de, plaster)
      b.wall(bx, 3.22, mastZ + 0.024, 0.58, 1.28, 0, windBanner)
      b.wall(bx, 3.22, mastZ - 0.024, 0.58, 1.28, pi, windBanner)
    }
  }
  const plate = windMonument
  b.block(plate.x, 0.731, plate.z, 0.391, 1.462, plate.w, walnut, architecturalWood)
  for (let i = -12; i <= 12; i++)
    b.block(plate.x, 0.734, plate.z + i * 0.174, 0.415, 1.46, 0.164, i % 3 ? teak : 0x875030, architecturalWood)
  for (const d of [-1, 1])
    b.wall(
      plate.x + d * 0.216,
      0.902,
      plate.z,
      4.176,
      0.774,
      (d * pi) / 2,
      umedaFaceMaterial(
        { jp: '風の広場　Kaze-no-hiroba Plaza', en: 'OSAKA STATION CITY / NORTH GATE BUILDING', align: 'center' },
        4.176,
        0.774,
        'osc',
        'Kaze-no-hiroba monument',
      ),
    )
  const { x, z } = roseClock
  for (let i = 0; i < 3; i++) {
    let u = x + (i - 1) * 0.37
    for (let k = 0; k < 31; k++) {
      const v = x + (i - 1) * 0.371 + 0.12 * Math.sin(k * 0.64 + i)
      b.pipe(u, 0.06 + k * 0.085, z - 0.373, v, 0.14 + k * 0.085, z - 0.373, 0.015, 0x5c4738)
      if (k % 4 === 0 && k < 20)
        b.dot(
          v + 0.066,
          0.148 + k * 0.085,
          z - 0.409,
          0.12,
          0.17,
          0.085,
          [0x535e3d, 0x7e5a3b, 0x8e3a2d][((k / 4) + i) % 3],
          solid,
          true,
        )
      u = v
    }
  }
  farmGate(b)
  const vane = windVane(g, b)
  vane.userData.dynamicMotion = true
  b.finish(178)
  return (t: number) => {
    vane.rotation.y = 1.21 + 0.43 * Math.sin(0.461 * t) + 0.137 * Math.sin(0.864 * t)
  }
}
