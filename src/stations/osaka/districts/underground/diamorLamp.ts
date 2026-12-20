import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { contact, glow, steel } from '../../../../core/art.ts'
import { wood, type Shop } from '../interiors/interiorArt.ts'

const tau = Math.PI * 2,
  trestles = 10,
  bay = tau / trestles
const feet = [0.728, 1.087]
const oak = wood.clone()
oak.vertexColors = true
const casting = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.56, roughness: 0.37 })
const bronze = 0x926440,
  rubbed = 0xbf9057,
  patina = 0x594535

function tint(g: T.BufferGeometry, color: number) {
  const c = new T.Color(color)
  const rgb = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
  return g.setAttribute('color', new T.BufferAttribute(rgb, 3))
}

// One continuous arc between successive trestles. Turn the wood UVs so the
// grain follows the curve, rather than radiating out across the seat.
function benchBay() {
  const pieces = []
  for (let i = 0; i < 8; i++) {
    const r = 0.62 + 0.07275 * i,
      R = r + 0.06575
    const slat = new T.LatheGeometry(
      [
        [r + 0.004, 0.418],
        [R - 0.004, 0.418],
        [R, 0.422],
        [R, 0.455],
        [R - 0.004, 0.459],
        [r + 0.004, 0.459],
        [r, 0.455],
        [r, 0.422],
        [r + 0.004, 0.418],
      ].map(([x, y]) => new T.Vector2(x, y)),
      12,
      0,
      bay,
    )
    const uv = slat.attributes.uv
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (i % 4) * 0.19 + uv.getY(j) * 0.42, uv.getX(j))
    pieces.push(tint(slat.toNonIndexed(), [0xe4b377, 0xdeab70, 0xeab97d, 0xe1ae71][i % 4]))
  }
  const bearer = new RoundedBoxGeometry(0.075, 0.064, 0.536, 1, 0.005)
  pieces.push(tint(bearer.translate(0, 0.386, 0.908), 0xb77842))
  for (const r of feet) {
    const leg = new RoundedBoxGeometry(0.071, 0.332, 0.077, 1, 0.006)
    pieces.push(tint(leg.translate(0, 0.188, r), 0xc38b50))
  }
  return mergeGeometries(pieces)
}

// Join successive contours, sharing normals around the seam. Each sample
// supplies its own colour so valleys and polished ridges can share one draw.
function relief(
  rows: number[][],
  sides: number,
  sample: (row: number[], a: number) => [number, number, number, number, number?],
) {
  const pos: number[] = [],
    rgb: number[] = [],
    index: number[] = []
  const c = new T.Color()
  for (const [i, row] of rows.entries()) {
    for (let j = 0; j < sides; j++) {
      const [x, y, z, tint, shade = 1] = sample(row, (tau * j) / sides)
      pos.push(x, y, z)
      c.setHex(tint).multiplyScalar(shade)
      rgb.push(c.r, c.g, c.b)
      const k = i * sides + j,
        next = i * sides + ((j + 1) % sides)
      if (i) index.push(k - sides, next - sides, k, k, next - sides, next)
    }
  }
  // A centred fan keeps the highlight even on the wide lip of the capital.
  for (const start of [0, sides * (rows.length - 1)]) {
    const pole = pos.length / 3
    const centre = new T.Vector3(),
      p = new T.Vector3()
    for (let j = 0; j < sides; j++) {
      const k = start + j,
        next = start + ((j + 1) % sides)
      centre.add(p.fromArray(pos, 3 * k))
      if (start) index.push(pole, k, next)
      else index.push(pole, next, k)
    }
    centre.divideScalar(sides).toArray(pos, 3 * pole)
    rgb.push(...rgb.slice(3 * start, 3 * start + 3))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function turned(rows: number[][]) {
  return relief(rows, 64, ([y, radius, color = patina, flute = 0], a) => {
    const groove = Math.sin(a * 8) ** 2
    const r = radius - groove * flute
    return [Math.sin(a) * r, y, Math.cos(a) * r, color, 1 - 18 * flute * groove]
  })
}

function figure(b: Shop) {
  const plinth = turned([
    [0.022, 0.32],
    [0.034, 0.345],
    [0.084, 0.345],
    [0.096, 0.34, rubbed],
    [0.11, 0.315],
    [0.126, 0.31],
    [0.135, 0.315, bronze],
    [0.153, 0.311, bronze],
    [0.168, 0.278],
    [0.189, 0.257],
    [0.21, 0.252, bronze],
    [0.219, 0.254, rubbed],
    [0.234, 0.247, bronze],
    [0.262, 0.236, bronze, 0.012],
    [0.89, 0.178, bronze, 0.013],
    [0.934, 0.177, bronze],
    [0.941, 0.19, rubbed],
    [0.955, 0.19, bronze],
    [0.971, 0.179],
    [1.011, 0.184, bronze, 0.013],
    [1.065, 0.21, bronze, 0.017],
    [1.113, 0.26, rubbed],
    [1.129, 0.259],
    [1.145, 0.282, bronze],
    [1.18, 0.282],
    [1.194, 0.268, rubbed],
    [1.2, 0.255, bronze],
  ])

  // The robe shifts its weight to one side. Fold lines sweep diagonally
  // from the hem, gather at the girdle and fan out again at the shoulders.
  const robe = relief(
    [
      [1.194, 0.222, 0.211, 0, 0.016, rubbed],
      [1.224, 0.222, 0.215, 0, 0.022],
      [1.3, 0.202, 0.204, 0.011, 0.026],
      [1.49, 0.181, 0.176, 0.023, 0.022],
      [1.7, 0.17, 0.165, 0.031, 0.023],
      [1.92, 0.164, 0.149, 0.038, 0.019],
      [2.058, 0.173, 0.144, 0.036, 0.013],
      [2.158, 0.151, 0.126, 0.025, 0.014],
      [2.209, 0.126, 0.109, 0.014, 0.01],
      [2.222, 0.131, 0.118, 0.014, 0, rubbed],
      [2.252, 0.13, 0.117, 0.011, 0, rubbed],
      [2.263, 0.125, 0.111, 0.009, 0.009],
      [2.31, 0.142, 0.127, 0, 0.015],
      [2.42, 0.173, 0.138, -0.014, 0.014],
      [2.505, 0.185, 0.133, -0.02, 0.012],
      [2.574, 0.202, 0.119, -0.016, 0.014],
      [2.619, 0.167, 0.096, -0.012, 0.009],
      [2.642, 0.082, 0.078, -0.01, 0.005, rubbed],
      [2.647, 0.063, 0.062, -0.01, 0],
      [2.72, 0.058, 0.064, -0.008, 0],
    ],
    72,
    ([y, w, d, x, pleat, color = bronze], a) => {
      const angle = a + (y < 2.22 ? 0.87 * (y - 2.22) : (y - 2.22) * 2) + 0.07 * Math.sin(a * 3)
      const fold = 0.76 * Math.cos(9 * angle) + 0.24 * Math.sin(16 * angle)
      const r = pleat * fold
      return [x + (w + r) * Math.sin(a), y, (d + r) * Math.cos(a), color, 1 + r * 17]
    },
  )

  const parts = [plinth, robe]
  for (const s of [-1, 1]) {
    const arm = relief(
      [
        [2.416, 0.119, 0.012],
        [2.441, 0.142, 0.035],
        [2.464, 0.154, 0.051],
        [2.493, 0.166, 0.061],
        [2.554, 0.199, 0.078],
        [2.639, 0.232, 0.075],
        [2.694, 0.249, 0.068],
        [2.702, 0.252, 0.07, rubbed],
        [2.72, 0.257, 0.068, rubbed],
        [2.729, 0.26, 0.055],
        [2.799, 0.28, 0.047],
        [2.85, 0.282, 0.045],
        [2.916, 0.264, 0.052],
        [3.008, 0.226, 0.044],
        [3.086, 0.166, 0.038],
        [3.127, 0.134, 0.039, rubbed],
        [3.14, 0.121, 0.046],
        [3.169, 0.09, 0.047],
        [3.198, 0.079, 0.031],
      ],
      24,
      ([y, x, radius, color = bronze], a) => {
        const r = radius + (y < 2.7 ? 0.007 * Math.sin(6 * a + 4 * y) : 0)
        const z = 0.014 + 0.058 * Math.sin((y - 2.5) * 4.6)
        return [s * x + r * Math.sin(a), y, z + r * Math.cos(a), color]
      },
    )
    parts.push(arm)
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.018 + 0.012
      parts.push(
        relief(
          [
            [3.153, 0.118, 0.012],
            [3.188, 0.119, 0.011],
            [3.223, 0.125, 0.009],
            [3.247 - 0.006 * Math.abs(i - 1), 0.115, 0.004],
          ],
          8,
          ([y, x, r], a) => [s * x + r * Math.sin(a), y, z + r * Math.cos(a), bronze],
        ),
      )
    }
  }
  // Shallow raised relief for the lips, nose bridge and brows. The hair
  // sweeps back to a knot rather than reading as a sphere from the gallery.
  parts.push(
    relief(
      [
        [2.688, 0.032, 0.038, 0.054],
        [2.706, 0.053, 0.067, 0.033],
        [2.731, 0.066, 0.081, 0.018, 0.009],
        [2.737, 0.069, 0.081, 0.017, 0.005],
        [2.744, 0.073, 0.087, 0.014, 0.008],
        [2.762, 0.082, 0.095, 0.01, 0.009],
        [2.773, 0.086, 0.095, 0.01, 0.032],
        [2.784, 0.088, 0.097, 0.009, 0.031],
        [2.805, 0.09, 0.097, 0.007, 0.018],
        [2.812, 0.091, 0.099, 0.007, 0.015],
        [2.821, 0.092, 0.106, 0.006, 0.009],
        [2.853, 0.092, 0.106, 0.005],
        [2.885, 0.082, 0.089, 0],
        [2.92, 0.039, 0.051, -0.012],
      ],
      48,
      ([y, w, d, z, height = 0], a) => {
        const front = Math.max(0, Math.cos(a))
        const feature = height * front ** (y < 2.75 ? 19 : 65)
        const lid = y === 2.805 && front > 0.85 && front < 0.99
        return [w * Math.sin(a) - 0.008, y, z + d * Math.cos(a) + feature, lid ? 0x402f24 : bronze]
      },
    ),
  )
  parts.push(
    relief(
      [
        [2.721, 0.094],
        [2.757, 0.106],
        [2.812, 0.11],
        [2.867, 0.107],
        [2.9, 0.093],
        [2.926, 0.072],
        [2.944, 0.044],
        [2.95, 0.009],
      ],
      48,
      ([y, width], a) => {
        const wave = Math.cos(12 * a + 21 * y)
        const r = width * (1 + 0.042 * wave)
        const fringe = (2.95 - y) * (0.35 + 0.34 * Math.cos(a))
        return [
          -0.008 + r * Math.sin(a),
          y + fringe,
          -0.014 + r * 1.18 * Math.cos(a),
          patina,
          1 + 0.41 * wave,
        ]
      },
    ),
  )
  b.oval(-0.008, 2.835, -0.13, 0.144, 0.153, 0.128, patina, steel)
  b.oval(0.014, 2.24, 0.116, 0.069, 0.059, 0.029, rubbed, steel)
  b.block(0, 0, 0, 1, 1, 1, 0xffffff, casting, 0, 0, 0, mergeGeometries(parts))
  contact(b, 0, 0, 0, 1.16, 1.16)
}

function bouquet(b: Shop) {
  const socket = turned([
    [3.107, 0.033],
    [3.12, 0.064, rubbed],
    [3.158, 0.093, bronze, 0.009],
    [3.196, 0.11, bronze, 0.01],
    [3.224, 0.117, rubbed],
    [3.244, 0.113],
    [3.255, 0.116, rubbed],
    [3.267, 0.084],
    [3.274, 0.038, bronze],
    [3.543, 0.031, bronze],
    [3.572, 0.047, rubbed],
    [3.603, 0.097, bronze],
    [3.634, 0.129, rubbed],
    [3.646, 0.129, bronze],
  ])
  b.block(0, 0, 0, 1, 1, 1, 0xffffff, casting, 0, 0, 0, socket)
  // Cup each leaf along its central rib, with a rolled edge and a slight
  // sideways curl. The second, steeper whorl leaves glimpses of opal below.
  const leaf = relief(
    [
      [0, 0.046, 0.014],
      [0.055, 0.105, 0.029],
      [0.088, 0.176, 0.046],
      [0.111, 0.246, 0.071],
      [0.136, 0.323, 0.095],
      [0.164, 0.392, 0.113],
      [0.203, 0.466, 0.116],
      [0.246, 0.518, 0.105],
      [0.299, 0.551, 0.081],
      [0.352, 0.563, 0.051],
      [0.405, 0.56, 0.021],
      [0.441, 0.576, 0.003],
    ],
    24,
    ([y, r, w], a) => {
      const side = Math.sin(a),
        rib = Math.cos(a) ** 24
      const edge = side ** 12
      const fold = w * (0.39 * side * side - 0.13 * edge - 0.09 * rib)
      const depth = Math.cos(a) * (0.003 + w * 0.086) - fold
      const color = rib > 0.8 ? 0x699d72 : edge > 0.8 ? 0x95b076 : 0x387e62
      return [w * side + 0.24 * y * y, y - depth, r + depth, color, 0.55 + 1.65 * y]
    },
  )
  for (const [count, width, height, reach] of [
    [10, 1, 1, 1],
    [7, 0.88, 1.52, 0.61],
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = ((i + 0.5) * tau) / count
      const tint = [0xc7e6dc, 0xf6f8de, 0xd4f3ed][i % 3]
      const scale = height + 0.065 * Math.cos(3 * angle)
      b.block(0, 3.224, 0, width, scale, reach, tint, casting, angle, 0, 0, leaf)
    }
  }
  const opal = new T.SphereGeometry(0.174, 24, 16)
  b.block(0, 3.772, 0, 1, 1, 1, 0xffdf95, glow, 0, 0, 0, opal)
}

export function diamorLamp(b: Shop): void {
  figure(b)
  bouquet(b)
  const seat = benchBay()
  for (let i = 0; i < trestles; i++) {
    const trestle = b.at({ x: 0, z: 0, yaw: i * bay })
    trestle.block(0, 0, 0, 1, 1, 1, i % 2 ? 0xfffafa : 0xffffff, oak, 0, 0, 0, seat)
    for (const r of feet) contact(trestle, 0, 0, r, 0.29, 0.31)
  }
}
