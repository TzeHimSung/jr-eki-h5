import * as T from 'three'
import {
  Batch,
  board,
  canvas,
  contact,
  dark,
  glass,
  glow,
  greenery,
  label,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import type { Point, Pos, Rect } from '../../core/world.ts'
import { beds, guides, inogate, lanterns } from './northFixtures.ts'

const pi = Math.PI
const tenants = [
  ['梅北書房', 'UMEKITA BOOKS', '#123e45', '#edba6d'],
  ['茶房　みどり', 'SABO MIDORI', '#3d5134', '#eaa26a'],
  ['ATELIER', 'OSAKA  /  GALLERY', '#643940', '#dbcab8'],
  ['BREAD & CO.', 'BAKERY   /   COFFEE', '#2c2521', '#ffc477'],
  ['花暦', 'FLOWER STUDIO', '#402c44', '#efa39c'],
  ['SORA', 'EYEWEAR', '#18345a', '#98cdd9'],
]

// Recessed shop backs, seen through real partitions, glazing and door frames.
// Use one print per tenant rather than individual meshes for the distant stock.
function print(index: number) {
  const [title, en, bg, ink] = tenants[index],
    rand = random(index + 396)
  const map = canvas(1024, 512, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, 1024, 512)
    label(c, title, 512, 53, 54, '#fff6dc', 600, 'center')
    label(c, en, 512, 102, 20, ink, 500, 'center')
    const g = c.createLinearGradient(0, 130, 0, 512)
    g.addColorStop(0, ink)
    g.addColorStop(0.63, bg)
    g.addColorStop(1, '#855237')
    c.fillStyle = g
    c.fillRect(0, 129, 1024, 383)
    for (let j = 0; j < 5; j++) {
      const x = j * 210
      c.fillStyle = index % 3 === 0 ? '#372e28' : bg
      c.fillRect(x, 203, 177, 235)
      if (index % 3 === 0)
        for (let k = 0; k < 4; k++) {
          const y = 213 + k * 54
          c.fillStyle = '#edbc83'
          c.fillRect(x + 6, y, 165, 3)
          for (let i = 0; i < (index === 0 ? 13 : 6); i++) {
            const h = 13 + rand() * 22
            c.fillStyle = [ink, '#af704d', '#f0d6af', bg, '#837872'][Math.floor(rand() * 5)]
            c.fillRect(x + 10 + i * (index === 0 ? 12 : 26), y + 43 - h, index === 0 ? 10 : 22, h)
          }
        }
      if (index % 3 === 1) {
        c.fillStyle = ink
        c.fillRect(x + 22, 356, 134, 63)
        for (let i = 0; i < 30; i++) {
          c.fillStyle = ['#936f46', '#88ad63', ink, '#e8bd96'][i % 4]
          c.beginPath()
          c.arc(x + 30 + rand() * 115, 298 + rand() * 66, rand() * 16 + 6, 0, pi * 2)
          c.fill()
        }
      }
      if (index % 3 === 2) {
        c.strokeStyle = ink
        c.lineWidth = 2
        for (let i = 0; i < 14; i++) {
          c.beginPath()
          c.ellipse(x + 86, 318, 61, 91 - i * 5, 0.13 * j, 0, pi * 2)
          c.stroke()
        }
      }
      c.fillStyle = '#221b15'
      c.fillRect(x + 84, 129, 3, 47)
      c.fillRect(x + 64, 171, 41, 16)
      c.fillStyle = '#fff5cc'
      c.fillRect(x + 65, 187, 39, 6)
    }
    c.fillStyle = '#fff8ce'
    c.fillRect(0, 122, 1024, 3)
    c.fillRect(0, 466, 1024, 3)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function podium(b: Batch, prints: T.Material[], a: Rect, accent: number, top = 5.86) {
  const w = a.x1 - a.x0,
    d = a.z1 - a.z0,
    x = a.x0 + w / 2,
    z = a.z0 + d / 2
  b.block(x, 2.81, z, w - 1.24, 6.08, d - 1.24, 0x453d37)
  b.block(x, 5.45, z, w, 0.81, d, accent)
  if (top > 6) b.block(x, (top + 5.8) / 2, z, w - 0.28, top - 5.8, d - 0.28, 0x26384a)
  for (let face = 0; face < 4; face++) {
    const angle = (face * pi) / 2,
      u = Math.round(Math.sin(angle)),
      v = Math.round(Math.cos(angle))
    const length = face % 2 ? d : w,
      n = Math.max(1, Math.round(length / 8.5)),
      pitch = length / n
    const X = x + (u * w) / 2,
      Z = z + (v * d) / 2
    const strip = (
      s: number,
      y: number,
      t: number,
      l: number,
      h: number,
      depth: number,
      color: number,
      m: T.Material = solid,
    ) => b.block(X + v * s + u * t, y, Z - u * s + v * t, l, h, depth, color, m, angle)
    strip(0, 4.86, 0.39, length, 0.4, 1.32, accent)
    strip(0, 4.71, 1.06, length, 0.046, 0.06, warm, glow)
    strip(0, 0.12, -0.25, length, 0.29, 0.59, 0x61564d, steel)
    strip(0, 3.59, -0.02, length, 0.125, 0.11, steelGray, steel)
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * pitch - length / 2
      const key = Math.abs(Math.floor(i + face + X + Z)) % prints.length
      b.wall(X + v * s - u * 0.58, 2.43, Z - u * s - v * 0.58, pitch - 0.08, 4.6, angle, prints[key])
      strip(s, 2.4, -0.08, pitch - 0.13, 4.48, 0.04, 0x9dc8d1, glass)
      strip(s - pitch / 2, 2.54, -0.22, 0.42, 5.12, 0.92, accent)
      strip(s - pitch / 2, 2.52, 0.25, 0.07, 4.08, 0.04, 0xf1cc8d, glow)
      for (const off of [-0.25, 0, 0.25]) strip(s + pitch * off, 2.3, 0, 0.058, 4.6, 0.1, dark, steel)
      for (const side of [-1, 1]) {
        strip(s + side * 0.13, 1.3, 0.091, 0.043, 0.65, 0.1, 0xd8c6ac, steel)
        strip(s + side * 0.365 * pitch, 0.61, -0.32, 0.19 * pitch, 0.68, 0.39, 0xa2714f)
        strip(s + side * 0.365 * pitch, 0.97, -0.32, 0.19 * pitch, 0.041, 0.41, warm, glow)
      }
      for (let y = 7; y < top - 1; y += 3.78) {
        strip(s, y + 1, 0, pitch - 0.1, 2.97, 0.12, (i + face) % 4 ? 0x516678 : 0xc89765)
        strip(s, y + 2.35, 0.07, pitch - 0.32, 0.115, 0.04, warm, glow)
        for (let j = 0; j < 4; j++)
          strip(s + (j / 4 - 0.5) * pitch, y + 1, 0.1, 0.12, 3.8, 0.29, steelGray, steel)
      }
    }
  }
}

function terminal(b: Batch) {
  // Coach bays sit behind the public north passage, away from the taxi road.
  for (const [i, x] of [7, 25, 43, 61, 79].entries()) {
    b.block(x, -0.074, -76, 17.99, 0.14, 22.5, 0x44484c)
    b.block(x, 0.01, -85.36, 17.99, 0.1, 3.91, 0xaea9a0)
    b.block(x, 3.58, -85, 17.99, 0.19, 4.5, 0x96989c)
    b.block(x, 3.44, -86.94, 17, 0.082, 0.14, warm, glow)
    for (const side of [-1, 1]) {
      b.block(x + side * 7, 1.74, -84.1, 0.25, 3.56, 0.25, dark)
      b.block(x + side * 6, 0.026, -76.4, 0.14, 0.03, 12, 0xededdd)
      b.block(x + side * 4, 1.06, -84, 3.6, 2, 0.09, 0x82a0ac, glass)
      b.block(x + side * 4, 0.49, -84.89, 3.32, 0.13, 0.48, 0x85533c)
      for (const u of [-1, 1]) b.block(x + side * 4 + u, 0.25, -84.89, 0.16, 0.5, 0.35, dark)
    }
    b.block(x, 2.85, -86.93, 6.4, 1.27, 0.21, dark)
    b.wall(
      x,
      2.85,
      -87.05,
      6.31,
      1.18,
      pi,
      board('高速バスのりば', 'JR Highway Bus', '#192f47', '#ffffff', '#f6b936', String(i + 1)),
    )
  }
  for (let j = 0; j < 15; j++) {
    const x = -112 + j * 6.2
    b.block(x, 2.61, -77, 0.71, 5.68, 0.72, 0x8a8277)
    b.block(x, 5.55, -77, 6.2, 0.52, 3.82, 0x8a8277)
    b.block(x, 5.26, -78.59, 5.82, 0.06, 0.13, warm, glow)
  }
}

// Each paving strip has a continuous centre and contrasting two-course edges.
// Adjacent strips are separated vertically by millimetres at intersections.
function walks(group: T.Object3D) {
  const pos: number[] = [],
    colors: number[] = [],
    ix: number[] = [],
    uv: number[] = []
  function ribbon(points: Point[], half: number, y: number) {
    const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, y, z)))
    const steps = Math.ceil(curve.getLength() / 1.65)
    const offsets = [-half, -half + 0.26, -half + 0.38, half - 0.38, half - 0.26, half]
    for (let i = 0; i <= steps; i++) {
      const p = curve.getPointAt(i / steps),
        dir = curve.getTangentAt(i / steps)
      for (let j = 0; j < 5; j++) {
        const color = new T.Color(
          j === 2 ? (i % 3 ? 0xc8bdb0 : 0xc5b8a8) : j === 1 || j === 3 ? 0x8d7e71 : 0xded4bc,
        )
        const k = pos.length / 3
        for (const o of [offsets[j], offsets[j + 1]]) {
          pos.push(p.x + o * dir.z, y, p.z - o * dir.x)
          colors.push(color.r, color.g, color.b)
          uv.push(o / 4, i * 0.5)
        }
        if (i) ix.push(k - 10, k, k - 9, k - 9, k, k + 1)
      }
    }
  }
  ribbon(
    [
      [-179, -345],
      [-179, -119],
    ],
    3,
    0.016,
  )
  ribbon(
    [
      [-261, -178],
      [-233, -181],
      [-209, -176],
      [-174, -176],
      [-145, -175],
      [-97, -173],
      [-76, -151],
    ],
    2.5,
    0.022,
  )
  ribbon(
    [
      [-251, -276],
      [-220, -265],
      [-179, -279],
      [-141, -280],
      [-113, -270],
      [-94, -282],
    ],
    2.2,
    0.028,
  )
  ribbon(
    [
      [-163, -116],
      [-216, -131],
      [-247, -153],
      [-251, -182],
      [-245, -210],
      [-232, -260],
      [-250, -302],
      [-209, -333],
      [-173, -315],
      [-124, -322],
      [-94, -301],
      [-99, -258],
      [-129, -211],
      [-127, -171],
      [-151, -140],
    ],
    3,
    0.034,
  )
  ribbon(
    [
      [-248, -223],
      [-210, -228],
      [-169, -221],
      [-141, -224],
      [-116, -213],
      [-94, -186],
      [-75, -157],
      [-50, -155],
    ],
    3.6,
    0.04,
  )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  const rand = random(9312)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#ada89e'
    c.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 8; row++)
      for (let col = -1; col < 4; col++) {
        c.fillStyle = ['#fbfaf6', '#f0edeb', '#fefefc', '#f6f0eb'][Math.floor(rand() * 4)]
        c.fillRect(col * 128 + (row % 2) * 64 + 1, row * 64 + 1, 126, 62)
      }
    c.fillStyle = '#5c462b29'
    for (let i = 0; i < 24000; i++) c.fillRect(rand() * 512, rand() * 512, 1, 1)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.87 }))
  mesh.receiveShadow = true
  group.add(mesh)
}

function planting(b: Batch) {
  const rand = random(3592)
  for (const [x, z, w, d] of beds) {
    b.block(x, 0.21, z, w, 0.42, d, 0x837f72)
    b.block(x, 0.39, z, w + 0.04, 0.14, d + 0.04, 0xcebca3)
    b.block(x, 0.47, z, w - 0.48, 0.04, d - 0.48, 0x423937)
    contact(b, x, 0, z, w + 2.3, d + 2.3)
    for (const side of [-1, 1]) {
      b.block(x, 0.28, z + (side * d) / 2, w - 0.4, 0.034, 0.042, warm, glow)
      b.block(x + (side * w) / 2, 0.28, z, 0.042, 0.034, d - 0.4, warm, glow)
    }
    const n = Math.floor(Math.max(w, d) / 5)
    for (let j = 0; j < n; j++) {
      const off = (j + 0.5) / n - 0.5
      greenery(b, x + (w > d ? w * off : 0), 0.48, z + (w > d ? 0 : d * off), 1.42 + rand() * 0.92)
    }
    const petals = [0xe88b70, 0xffc847, 0xa28ec9, 0xf5f0cc]
    for (let j = 0; j < w * d * 1.35; j++) {
      const u = rand() - 0.5,
        v = rand() - 0.5,
        h = 0.32 + rand() * 0.44
      const X = x + u * (w - 0.89),
        Z = z + v * (d - 0.89)
      b.dot(X, 0.48 + h * 0.29, Z, 0.9, h, 0.84, [0x4e7747, 0x789341, 0x46694b][j % 3], solid, true)
      if (Math.abs(u) > 0.25 || Math.abs(v) > 0.25) {
        const color = petals[Math.abs(Math.floor(X / 3 + Z / 5)) % petals.length]
        b.dot(X, 0.5 + h * 0.76, Z, 0.33, 0.26, 0.29, color, solid, true)
        b.dot(X + 0.19, 0.47 + h * 0.73, Z + 0.16, 0.19, 0.18, 0.18, color, solid, true)
      }
    }
  }
  for (const [x, z] of lanterns) {
    b.pipe(x, 0, z, x, 0.49, z, 0.29, 0x383d43)
    b.pipe(x, 0.45, z, x, 4.54, z, 0.116, 0x30373d)
    b.pipe(x, 4.28, z, x, 4.95, z, 0.32, warm, glow)
    for (const y of [4.25, 4.63, 4.96]) b.pipe(x, y, z, x, y + 0.048, z, 0.39, dark)
    b.pipe(x, 5.01, z, x, 5.11, z, 0.7, dark)
    contact(b, x, 0.02, z, 1.1, 1.1)
  }
}

function plaza(b: Batch) {
  // Linear guides to the north stairs, B1 entrance, arcade and park.
  for (const [x, z, X, Z] of [
    [-34, -68, -34, -120],
    [-34, -120, -34, -220],
    [-79, -120, -34, -120],
    [-50, -120, -50, -217],
    [-79, -155, -34, -155],
    [-157, -70, -157, -127],
  ]) {
    const len = Math.hypot(X - x, Z - z),
      angle = Math.atan2(X - x, Z - z)
    b.block((x + X) / 2, 0.025, (z + Z) / 2, 0.32, 0.042, len, 0xe3ae2f, solid, angle)
    for (const o of [-0.11, -0.036, 0.036, 0.11])
      b.block(
        (x + X) / 2 + o * Math.cos(angle),
        0.051,
        (z + Z) / 2 - o * Math.sin(angle),
        0.025,
        0.012,
        len,
        0xffcf53,
        solid,
        angle,
      )
    b.block(x, 0.061, z, 0.53, 0.013, 0.53, 0xffc447)
  }
  for (const [i, [x, z]] of guides.entries()) {
    const sign = i < 2 ? 'うめきた広場' : 'うめきた公園'
    const sub = i < 2 ? 'UMEKITA PLAZA' : 'UMEKITA PARK'
    b.block(x, 1.24, z, 1.46, 2.48, 0.26, 0x203936)
    for (const side of [-1, 1]) {
      const angle = side < 0 ? pi : 0
      b.wall(x, 2.23, z + 0.14 * side, 1.37, 0.36, angle, board(sign, sub, '#254943'))
      b.wall(
        x,
        1.77,
        z + 0.14 * side,
        1.37,
        0.35,
        angle,
        board('JR 大阪駅', 'Osaka Station', '#172934', '#fffaea', '#ffbe45', side < 0 ? '↑' : '↓'),
      )
      b.wall(
        x,
        1.36,
        z + 0.14 * side,
        1.37,
        0.35,
        angle,
        board(
          'グランフロント大阪',
          'Grand Front Osaka',
          '#172934',
          '#fffaea',
          '#ffbe45',
          side < 0 ? '←' : '→',
        ),
      )
      b.block(x, 0.83, z + side * 0.14, 1.39, 0.032, 0.032, warm, glow)
    }
  }
  // Ground the existing suspended park lettering; branch ribs support the canopy.
  for (const x of [-172, -158]) b.pipe(x, 0, -282, x, 6.3, -282, 0.32, dark)
  for (let i = 0; i < 45; i++) {
    const x = -225 + i * 1.59,
      y = 11.79 + 3 * Math.sin((i * pi) / 45)
    if (i % 11 === 0)
      for (const dir of [-1, 1]) {
        b.pipe(x, 7.1, -218.96, x, y, -221 + dir * 16, 0.23, 0xede7da)
        b.pipe(x, 8.2, -219.42, x + dir * 6, y - 0.62, -221, 0.18, 0xede7da)
      }
    if (i % 3 === 0) b.block(x, y, -221, 0.13, 0.095, 37.5, 0xffdaa5, glow)
    b.block(x, y, -202, 1.61, 0.19, 0.15, 0xffdd98, glow)
  }
  // The existing 24 x 6 m pool receives two illuminated rows of arcing jets.
  b.block(-151, 0.009, -164, 31, 0.02, 11, 0x766d65)
  for (let i = -15; i <= 15; i++) b.block(-151 + i, 0.021, -164, 0.98, 0.012, 10.6, 0xbdb09d)
  for (const side of [-1, 1]) {
    b.block(-151, 0.4, -164 + side * 2.83, 24, 0.19, 0.32, 0xcbc0ad)
    b.block(-151, 0.43, -164 + side * 2.65, 23.8, 0.037, 0.048, 0x8ef4ff, glow)
    b.block(-151 + side * 11.84, 0.4, -164, 0.31, 0.19, 5.37, 0xcbc0ad)
    for (let i = -8; i <= 8; i++) {
      const x = -151 + 1.29 * i,
        h = 1.25 + 2.14 * Math.cos((i * pi) / 17) ** 2
      const y = (t: number) => 0.34 + 4 * h * t * (1 - t),
        z = (t: number) => -164 + side * (2.3 - 2.2 * t)
      for (let j = 0; j < 12; j++) {
        const t = j / 12,
          u = (j + 1) / 12
        b.pipe(x, y(t), z(t), x, y(u), z(u), 0.045, 0xa8dbeb, glow)
      }
      b.pipe(x, 0.34, z(0), x, 0.43, z(0), 0.2, 0xb6f9ff, glow)
    }
  }
}

export function northDistrict(scene: T.Scene) {
  const prints = tenants.map((_, i) => print(i))
  const sectors: { group: T.Group; x: number; z: number; radius: number }[] = []
  function sector(x: number, z: number, radius: number) {
    const group = new T.Group()
    scene.add(group)
    sectors.push({ group, x, z, radius })
    return new Batch(group)
  }
  // Set back the bases from the deck edge to preserve diagonal 1F footways.
  const east = sector(42, -276, 365)
  for (const [x0, z0, x1, z1, color] of [
    [-9, -273, 36, -145.5, 0x86664f],
    [24, -366, 67, -315, 0x4f6467],
    [-17, -366, -9, -336, 0x4f6467],
    [0, -311, 13, -297, 0x4f6467],
    [51, -424, 97, -366, 0x4f6467],
    [82, -200, 126, -139, 0x8b3339],
    [141, -200, 197, -139, 0x8b3339],
  ])
    podium(east, prints, { x0, z0, x1, z1, y: 0 }, color)
  for (let z = -268; z <= -148; z += 10) {
    east.block(-15.9, 5.27, z, 14.2, 1.04, 9.99, 0x695649)
    east.block(-22.93, 5.1, z, 0.14, 0.13, 10, warm, glow)
    east.block(-17, 4.71, z, 10, 0.07, 0.16, warm, glow)
  }
  // Stagger the columns around the two diagonal walks beneath the deck.
  for (const [x, z] of [
    [-20, -266],
    [-15, -256],
    [-16, -246],
    [-16, -236],
    [-16, -226],
    [-16, -216],
    [-14, -206],
    [-18, -196],
    [-12, -186],
    [-15, -166],
    [-18, -156],
    [-18, -146],
    [-14, -320],
    [16, -336],
    [12, -328],
    [17, -320],
    [35, -304],
    [54, -304],
  ]) {
    east.block(x, 2.34, z, 0.87, 5.12, 0.85, 0x776456)
    east.block(x, 4.57, z, 1.65, 0.43, 1.61, 0x8a796b)
    east.block(x, 5.26, z, 2.1, 1.08, 2.2, 0x8a796b)
    east.block(x - 0.44, 2.3, z, 0.046, 3.8, 0.07, warm, glow)
  }
  east.wall(-23.05, 5.31, -195, 12, 0.86, -pi / 2, board('GRAND FRONT OSAKA', '', '#443327'))
  east.finish(238)
  const station = sector(-62, -84, 325)
  for (const a of inogate) podium(station, prints, a, 0x65564f)
  for (const [x0, z0, x1, z1] of [
    [-120, -103, -42, -95],
    [-18, -103, 50, -95],
    [65, -103, 115, -95],
  ])
    podium(station, prints, { x0, z0, x1, z1, y: 0 }, 0x534d4a)
  terminal(station)
  station.finish(205)
  const west = sector(-280, -208, 248)
  podium(west, prints, { x0: -294, z0: -280, x1: -274, z1: -151, y: 0 }, 0x616969, 14.3)
  podium(west, prints, { x0: -283, z0: -73, x1: -253, z1: -54, y: 0 }, 0x685953, 14.3)
  west.finish(227)
  const park = sector(-153, -216, 225)
  walks(park.parent)
  plaza(park)
  park.finish(125)
  const greens = sector(-136, -210, 208)
  planting(greens)
  greens.finish(100)
  return (p: Pos) => {
    for (const { group, x, z, radius } of sectors)
      group.visible = p.y >= -1 && Math.hypot(x - p.x, z - p.z) < radius
  }
}
