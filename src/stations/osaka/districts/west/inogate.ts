import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  label,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { planter } from '../interiors/planter.ts'
import { showcases } from '../interiors/showcases.ts'
import {
  artVoid,
  canopyPosts,
  coffee,
  cores1,
  cores2,
  glassDisc,
  inoFronts,
  inogateRing,
  liftFronts,
  lobbyDoors,
  northLine,
  pillars1,
  posts2,
  seatBeds,
  serviceRing,
  windBeds,
} from './inogateLayout.ts'

const pi = Math.PI,
  black = 0x211f1d,
  silver = 0xb1b1ae,
  brass = 0xab8156,
  oak = 0xa06d43
const beam = new T.MeshStandardMaterial({ roughness: 0.57, emissive: 0x261708 })
const stone = new T.MeshStandardMaterial({ roughness: 0.72, emissive: 0x25231f })
const ceiling = new T.MeshStandardMaterial({ roughness: 0.8, side: T.DoubleSide })
const disk = new T.CircleGeometry(0.5, 96)
const tube = new T.CylinderGeometry(0.5, 0.5, 1, 96)

function letters(text: string, worldW: number, worldH: number, tint = '#ffefda') {
  const aspect = Math.max(1, worldW / Math.max(0.1, worldH))
  const w = Math.min(1536, Math.max(512, Math.round(aspect >= 6 ? 1536 : 256 * aspect)))
  const h = Math.max(128, Math.round(w / aspect))
  const map = canvas(w, h, (c) => label(c, text, w / 2, h * 0.52, h * 0.68, tint, 630, 'center', w * 0.96))
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.68, 1.58, 1.42), alphaTest: 0.36 })
}

// Original water-and-light design. Match the physical surround, viewing
// axis and 844 glass segments without reproducing the figurative artwork.
function roundWindow(parent: T.Group) {
  const { x, z, yaw, diameter } = glassDisc
  const g = new T.Group()
  g.name = 'West Gate glass'
  g.position.set(x, 0, z)
  g.rotation.y = yaw
  parent.add(g)
  const b = new Batch(g),
    rng = random(428)
  const map = canvas(1536, 1536, (c) => {
    c.translate(768, 768)
    c.fillStyle = '#172631'
    c.fillRect(-768, -768, 1536, 1536)
    const bands = [12, 16, 22, 28, 35, 43, 49, 56, 62, 68, 78, 84, 92, 98, 101]
    const vertex = (a: number, r: number) => {
      const radius = r + 7 * Math.sin(5 * a + r * 0.01)
      const theta = a + 0.00082 * r
      c.lineTo(Math.cos(theta) * radius, Math.sin(theta) * radius)
    }
    for (const [j, n] of bands.entries()) {
      const radius = (j + 1) * 51
      for (let i = 0; i < n; i++) {
        const a = (2 * pi * i) / n + pi / 4,
          d = (2 * pi) / n
        const k = 0.75 * Math.sin(a * 6 + 0.13 * j) + 0.18 * Math.sin(3 * a - 0.322 * j)
        const hue = k > 0.62 ? 40 : k < -0.53 ? 353 : k > 0.13 ? 171 : 214
        const l = k > 0.62 ? 66 : k < -0.53 ? 49 : 54
        c.fillStyle =
          'hsl(' + (hue + Math.round(rng() * 18)) + ',86%,' + (l + Math.round(rng() * 34) - 17) + '%)'
        c.beginPath()
        vertex(a, radius - 51)
        vertex(a, radius)
        vertex(a + d, radius)
        vertex(a + d, radius - 51)
        c.closePath()
        c.fill()
        c.strokeStyle = '#091d29'
        c.lineWidth = j % 3 ? 5 : 9
        c.stroke()
      }
    }
    for (let i = 0; i < 11000; i++) {
      c.fillStyle = i % 3 ? '#d5fcff34' : '#37102e42'
      c.fillRect(rng() * 1536 - 768, rng() * 1536 - 768, 1 + rng() * 9, 1 + rng() * 5)
    }
  })
  const lit = new T.MeshBasicMaterial({ map, color: new T.Color(1.48, 1.59, 1.69) })
  b.block(0, 1.252, 0, 2.504, 0.882, 2.504, black, steel, 0, pi / 2, 0, tube)
  b.block(0, 0.112, 0, 1.146, 0.224, 0.573, black)
  for (const sign of [-1, 1]) {
    b.block(0, 1.252, sign * 0.455, 2.173, 0.043, 2.173, brass, steel, 0, pi / 2, 0, tube)
    b.block(0, 1.252, sign * 0.482, 2.109, 0.043, 2.109, black, steel, 0, pi / 2, 0, tube)
    b.block(0, 1.252, sign * 0.513, diameter, diameter, 1, 0xffffff, lit, sign < 0 ? pi : 0, 0, 0, disk)
  }
  contact(b, 0, 0, 0, 3.18, 2.24)
  b.finish(106)
}

function tactile(b: Batch, y: number, points: Point[]) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [X, Z] = points[i]
    const length = Math.hypot(X - x, Z - z),
      a = Math.atan2(X - x, Z - z)
    b.block((x + X) / 2, y + 0.022, (z + Z) / 2, 0.336, 0.021, length, 0xd5a130, solid, a)
    for (const k of [-1.5, -0.5, 0.5, 1.5]) {
      const [u, v] = localPoint(x, z, a, k * 0.075, length / 2)
      b.block(u, y + 0.039, v, 0.027, 0.019, length, 0xffda66, solid, a)
    }
    b.block(x, y + 0.044, z, 0.422, 0.043, 0.422, 0xeeb52d)
  }
}

function lift(b: Batch, x: number, y: number, z: number, count: number) {
  const metal = 0x9e896c
  for (let i = 0; i < count; i++) {
    const u = x + (i + 0.5 - count / 2) * 2.94
    const activeShuttle = y === 0 && i === 1
    if (!activeShuttle) b.block(u, y + 1.52, z - 0.08, 2.69, 3.06, 0.16, black)
    for (const d of [-1, 1]) {
      if (!activeShuttle) b.block(u + d * 0.564, y + 1.316, z - 0.181, 1.114, 2.644, 0.072, metal, steel)
      b.block(u + d * 1.242, y + 1.331, z - 0.136, 0.222, 2.65, 0.23, 0x766148, steel)
      b.block(u + d * 1.242, y + 1.78, z - 0.254, 0.016, 1.045, 0.017, 0xfeb376, glow)
    }
    b.block(u, y + 2.869, z - 0.186, 0.346, 0.083, 0.088, 0xffe8b8, glow)
  }
  b.wall(
    x,
    y + 3.482,
    z - 0.173,
    3.21,
    0.55,
    pi,
    umedaFaceMaterial(
      { jp: 'エレベーター', en: 'Elevators', floor: y === 6 ? '2F' : '1F', icons: ['elevator'] },
      3.21,
      0.55,
      'inogate',
      `Inogate Elevator ${y === 6 ? '2F' : '1F'}`,
    ),
  )
}

function lid(b: Batch, level: number, opening: Point[]) {
  const ring = (points: Point[]) => points.map(([x, z]) => new T.Vector2(x, -z))
  const skin = new T.Shape(ring(inogateRing))
  skin.holes.push(new T.Path(ring(opening)))
  if (level < 6) skin.holes.push(new T.Path(ring(artVoid)))
  const geo = new T.ShapeGeometry(skin)
  b.block(0, level, 0, 1, 1, 1, black, ceiling, 0, -pi / 2, 0, geo)
}

// Linear washes pick up the staggered stone strata along the pilotis.
// The drive and plant entrance are recessed, not additional retail.
function portico(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  const rng = random(12089)
  const northGuide = umedaFaceMaterial(
    {
      jp: 'イノゲート大阪 · バルチカ03',
      en: 'INOGATE OSAKA · BARCHICA 03 / JR West Gate',
      arrow: 'left',
      badges: ['JR'],
    },
    4.8,
    0.86,
    'inogate',
    'INOGATE 1F north facade guide',
  )
  const lobbyGuide = umedaFaceMaterial(
    {
      jp: 'バルチカ03  2F–5F · 猿田彦珈琲 2F',
      en: 'BARCHICA 03 Dining (2F–5F) / Office Lobby 6F',
      align: 'center',
    },
    4.6,
    0.86,
    'inogate',
    'INOGATE 1F lobby directory',
  )
  const eastApproachGuide = umedaFaceMaterial(
    {
      jp: 'イノゲート大阪 · 水の路',
      en: 'INOGATE OSAKA · Water Walk / Umekita Park',
      arrow: 'right',
    },
    4.4,
    0.86,
    'inogate',
    'INOGATE 1F east approach guide',
  )
  wallRuns(serviceRing, (x, z, r, w, i) => {
    // Warm granite base plinth + architectural taupe-stone upper cladding instead of flat dark gray.
    b.block(x, 0.48, z, w, 0.96, 0.252, 0x8a8278, stone, r)
    b.block(x, 3.245, z, w, 4.57, 0.246, 0x625d59, solid, r)
    b.block(x, 5.26, z, w, 0.54, 0.264, 0x3b3836, steel, r)
    if (i !== 0 && i !== 1) return
    const n = Math.ceil(w / 8.75)
    for (let j = 0; j < n; j++) {
      const u = w * ((j + 0.5) / n - 0.5)
      const bayW = w / n
      const [a, c] = localPoint(x, z, r, u, 0.145)
      if (i === 0 && j === 1) {
        // Recessed glazed bicycle/facility vestibule bay near the west end
        b.block(a, 2.38, c, bayW - 1.1, 4.46, 0.05, 0x2c3438, steel, r)
        b.block(a, 2.24, c, bayW - 1.5, 4.12, 0.064, 0x8ea9b3, glass, r)
        for (let m = -2; m <= 2; m++) {
          const [mx, mz] = localPoint(x, z, r, u + m * ((bayW - 1.5) / 5), 0.165)
          b.block(mx, 2.24, mz, 0.08, 4.14, 0.06, 0x45413e, steel, r)
        }
      } else {
        // Warm bronze-charcoal architectural screen frame with fine vertical & horizontal ribs
        b.block(a, 2.86, c, bayW - 0.96, 3.84, 0.048, 0x383635, steel, r)
        for (let h = 0; h < 15; h++)
          fine.block(a, 1.08 + h * 0.248, c, bayW - 1.02, 0.032, 0.095, 0x67615a, steel, r)
        const [px, pz] = localPoint(x, z, r, u - bayW * 0.5 + 0.22, 0.155)
        b.block(px, 2.86, pz, 0.34, 4.78, 0.075, 0x9b9287, stone, r)
        const [lx, lz] = localPoint(x, z, r, u - bayW * 0.5 + 0.42, 0.175)
        b.block(lx, 2.95, lz, 0.036, 3.65, 0.045, 0xffdfad, glow, r)
      }
      // Illuminated INOGATE directional fascia at the east bay closest to Water Walk entrance
      if (i === 0 && j === n - 1) {
        const [bx, bz] = localPoint(x, z, r, u, 0.195)
        const [sx, sz] = localPoint(x, z, r, u, 0.218)
        b.block(bx, 3.22, bz, 4.96, 0.98, 0.04, 0x262524, steel, r)
        b.wall(sx, 3.22, sz, 4.8, 0.86, r, northGuide)
      }
      const [X, Z] = localPoint(x, z, r, u, 0.21)
      b.block(X, 4.899, Z, bayW - 1.06, 0.052, 0.075, warm, glow, r)
    }
  })
  const coreStone = [0x968c80, 0xaea69b, 0xa8a096, 0x958f85, 0x8c8275]
  for (const [i, [x, z, X, Z]] of cores1.entries()) {
    const w = X - x,
      d = Z - z
    const cx = (x + X) / 2,
      cz = (z + Z) / 2
    // Inset main body 3 cm so stone/bronze architectural cladding stays strictly inside collision bounds.
    b.block(cx, 2.63, cz, w - 0.06, 5.27, d - 0.06, 0x5c5752)
    b.block(cx, 0.14, cz, w - 0.02, 0.28, d - 0.02, 0x3b3836, steel)
    b.block(cx, 5.02, cz, w - 0.02, 0.48, d - 0.02, 0x343231, steel)
    // North face: staggered architectural limestone strata + uplight/downlight coves
    for (let k = 0; k < 19; k++) {
      const n = Math.ceil(w / 1.843)
      for (let j = 0; j < n; j++) {
        const l = j === 0 ? x : x + ((j - (k % 2) * 0.44) * w) / n,
          h = j === n - 1 ? X : x + ((j + 1 - (k % 2) * 0.44) * w) / n
        const deep = rng()
        fine.block(
          (l + h) / 2,
          0.14 + k * 0.266,
          z - 0.043,
          h - l - 0.014,
          0.252,
          0.09 + deep * 0.051,
          coreStone[Math.floor(rng() * 5)],
          stone,
        )
      }
    }
    b.block(cx, 0.147, z - 0.116, w, 0.03, 0.11, 0xeec28e, glow)
    b.block(cx, 4.878, z - 0.269, w, 0.153, 0.59, dark, steel)
    b.block(cx, 4.751, z - 0.274, w - 0.17, 0.04, 0.18, 0xffe7bb, glow)

    // South, West, and East architectural cladding (warm limestone bays, bronze pilasters, indirect coves)
    const cladZ = (faceZ: number, dir: -1 | 1) => {
      const bays = Math.max(2, Math.round(w / 2.6))
      for (let j = 0; j < bays; j++) {
        const bx = x + 0.04 + ((w - 0.08) * (j + 0.5)) / bays
        const bw = (w - 0.08) / bays - 0.06
        b.block(bx, 2.52, faceZ - dir * 0.02, bw, 4.42, 0.035, coreStone[(i + j) % coreStone.length], stone)
      }
      for (let j = 0; j <= bays; j++) {
        const px = x + 0.06 + ((w - 0.12) * j) / bays
        b.block(px, 2.52, faceZ - dir * 0.012, 0.09, 4.44, 0.024, 0x725e4a, steel)
      }
      b.block(cx, 4.74, faceZ - dir * 0.01, w - 0.12, 0.042, 0.02, 0xffe7bb, glow)
    }
    const cladX = (faceX: number, dir: -1 | 1, skipCenter = false) => {
      const bays = Math.max(2, Math.round(d / 2.8))
      for (let j = 0; j < bays; j++) {
        const bz = z + 0.04 + ((d - 0.08) * (j + 0.5)) / bays
        const bd = (d - 0.08) / bays - 0.06
        b.block(faceX - dir * 0.02, 2.52, bz, 0.035, 4.42, bd, coreStone[(i + j + 2) % coreStone.length], stone)
      }
      for (let j = 0; j <= bays; j++) {
        const pz = z + 0.06 + ((d - 0.12) * j) / bays
        if (skipCenter && Math.abs(pz - cz) < 2.5) continue
        b.block(faceX - dir * 0.012, 2.52, pz, 0.024, 4.44, 0.09, 0x725e4a, steel)
      }
      b.block(faceX - dir * 0.01, 4.74, cz, 0.02, 0.042, d - 0.12, 0xffe7bb, glow)
    }
    cladZ(Z, 1)
    cladX(x, -1, i === 1)
    cladX(X, 1, i === 3)

    // Backlit INOGATE directories on the main 1F lobby wall (cores1[1] west) & east approach (cores1[3] east)
    if (i === 1) {
      b.block(x + 0.008, 3.15, cz, 0.014, 0.96, 4.74, 0x262423, steel)
      b.wall(x - 0.004, 3.15, cz, 4.6, 0.86, -pi / 2, lobbyGuide)
    }
    if (i === 3) {
      b.block(X - 0.008, 3.15, cz, 0.014, 0.96, 4.54, 0x262423, steel)
      b.wall(X + 0.004, 3.15, cz, 4.4, 0.86, pi / 2, eastApproachGuide)
    }
  }
  for (const { x, y, z, count } of liftFronts) if (y === 0) lift(b, x, y, z, count)
  for (const [x, z] of pillars1) {
    b.block(x, 2.605, z, 0.751, 5.21, 0.75, 0x3d4140, steel)
    for (const dir of [-1, 1]) {
      b.block(x + dir * 0.353, 2.53, z - 0.207, 0.034, 5.07, 0.191, silver, steel)
      b.block(x + dir * 0.359, 2.608, z + 0.31, 0.044, 5.231, 0.046, warm, glow)
    }
    b.block(x, 0.1, z, 0.779, 0.192, 0.777, 0x504e4d, steel)
    contact(b, x, 0.01, z, 3.27, 3.27)
  }
  for (const [x, X] of lobbyDoors) {
    const w = X - x
    b.block((x + X) / 2, 2.478, -69.05, w, 4.965, 0.062, 0xa4c5c6, glass)
    for (const d of [x, X]) b.block(d, 2.435, -69.05, 0.105, 4.875, 0.24, 0x3a3737, steel)
    b.block((x + X) / 2, 1.167, -69.05, w, 0.084, 0.124, 0xefe4c8)
  }
  b.block(-231.95, 4.203, -69.05, 13.978, 1.44, 0.483, 0x2c2926)
  b.block(-231.95, 3.442, -69.16, 13.978, 0.047, 0.113, 0xffe3b4, glow)
  b.wall(-231.96, 4.122, -69.318, 9.27, 1.01, pi, letters('JR 大阪駅 西口  Osaka Station', 9.27, 1.01))
  b.wall(-232.17, 4.227, -68.788, 8.01, 0.952, 0, letters('INOGATE OSAKA', 8.01, 0.952))
  lid(b, 5.17, [
    [-236.81, -67.81],
    [-231.77, -67.81],
    [-231.77, -54.89],
    [-236.81, -54.89],
  ])
  for (let j = 0; j < 36; j++) {
    const x = -252.44 + j * 1.963,
      y = 4.973
    const z = northLine(x)
    const end = x < -236.7 || x > -225.0 ? -54.7 : -68.08
    b.block(x, y, (z + end) / 2, 0.286, 0.308, end - z, 0x3d3636, steel)
    b.block(x, 4.812, (z + end) / 2, 0.103, 0.064, end - z - 0.33, warm, glow)
    if (j % 3 === 0)
      for (const d of [-1, 1]) {
        b.block(x + d * 0.61, y - 0.12, z + 2.11, 0.063, 0.064, 2.83, brass, steel)
      }
  }
  tactile(b, 0, [
    [-227.52, -77.4],
    [-180.9, -80.5],
  ])
  tactile(b, 0, [
    [-227.52, -77.4],
    [-229.06, -75.44],
    [-228.59, -68.89],
    [-228.59, -53.4],
    [-211.76, -46.01],
  ])
  b.finish(172)
  fine.finish(81)
  roundWindow(g)
}

function outerGlass(g: T.Group) {
  const b = new Batch(g)
  const pane = glass.clone()
  pane.opacity = 0.197
  pane.side = T.FrontSide
  for (const { x, z, yaw, length: w, open } of inoFronts) {
    const line = (
      u: number,
      y: number,
      v: number,
      W: number,
      H: number,
      D: number,
      tint: number,
      m: T.Material = solid,
    ) => {
      const [a, c] = localPoint(x, z, yaw, u, v)
      b.block(a, y, c, W, H, D, tint, m, yaw)
    }
    line(0, 5.76, 0.06, w + 0.082, 0.62, 0.441, silver, steel)
    line(0, 5.391, 0.118, w + 0.071, 0.089, 0.433, black, steel)
    line(0, 5.32, 0.202, w, 0.033, 0.11, warm, glow)
    line(0, 11.812, 0.031, w + 0.047, 0.425, 0.398, silver, steel)
    if (open) {
      line(0, 10.192, 0, w, 2.91, 0.125, 0xa0c3c8, glass)
      line(0, 9.127, 0, w, 0.88, 0.546, black)
      line(0, 8.649, 0.179, w, 0.038, 0.112, warm, glow)
      const [a, c] = localPoint(x, z, yaw, 0, 0.288)
      const east = x > -220
      b.wall(a, 9.13, c, w - 0.49, 0.715, yaw, letters(east ? 'INOGATE OSAKA' : 'イノゲート大阪', w - 0.49, 0.715))
      continue
    }
    const n = Math.ceil(w / 1.57)
    line(0, 8.858, 0, w, 5.67, 0.043, 0x94afb7, pane)
    line(0, 6.124, 0, w, 0.187, 0.133, 0x4f5759, steel)
    line(0, 10.831, 0, w, 0.169, 0.184, 0x6f7273, steel)
    for (let i = 0; i <= n; i++) {
      const u = w * (i / n - 0.5)
      line(u, 8.84, 0.01, 0.059, 5.57, 0.142, 0x47494c, steel)
      if (i % 4 === 0) line(u, 8.91, 0.052, 0.161, 5.57, 0.335, silver, steel)
    }
  }
  b.finish()
}

function colourWalk(g: T.Group, kit: ReturnType<typeof greeneryKit>) {
  const b = new Batch(g),
    fine = new Batch(g)
  lid(b, 11.43, [
    [-228.94, -72.57],
    [-215.75, -72.57],
    [-215.75, -68.15],
    [-228.94, -68.15],
  ])
  for (const [i, [x, z, X, Z]] of cores2.entries()) {
    const w = X - x
    if (i === 5) {
      // Recessed 2F BARCHICA03 lift lobby back wall & shaft live in inogateLiftArt.ts;
      // keep only the rear solid core mass south of the lift shaft.
      b.block((x + X) / 2, 8.67, (-57.3 + Z) / 2, w - 0.04, 5.336, Z + 57.3, black)
      continue
    }
    b.block((x + X) / 2, 8.67, (z + Z) / 2, w, 5.336, Z - z, black)
    const n = Math.ceil(w / 1.114)
    for (let j = 0; j < n; j++) {
      const u = x + ((j + 0.5) * w) / n
      b.block(u, 8.62, z - 0.051, w / n - 0.019, 5.187, 0.106, i === 3 ? 0x4c4b4b : 0x62594f, steel)
      if (i !== 3) fine.block(u, 10.42, z - 0.123, w / n - 0.15, 0.036, 0.058, warm, glow)
    }
    if (i === 3) {
      for (let k = 0; k < 40; k++)
        fine.block((x + X) / 2, 6.07 + k * 0.093, z - 0.118, w, 0.02, 0.051, 0x39383a, steel)
    }
  }
  for (const { x, y, z, count } of liftFronts) if (y === 6) lift(b, x, y, z, count)
  const rng = random(115)
  for (let j = 0; j < 475; j++) {
    const x = -305.36 + j * 0.261,
      start = northLine(x)
    const strip = (a: number, c: number) => {
      fine.block(x, 11.212, (a + c) / 2, 0.102, 0.385, c - a, rng() > 0.41 ? oak : 0xab7b4d, beam)
      if (j % 9 === 0) {
        for (let z = a + 1.54; z < c - 0.17; z += 2.814) {
          b.block(x, 10.976, z, 0.267, 0.078, 0.266, 0x44322a, steel)
          b.block(x, 10.93, z, 0.139, 0.067, 0.136, 0xffebc3, glow)
        }
      }
    }
    if (x < -229.12 || x > -215.71) strip(start, -63.34)
    else {
      strip(start, -72.67)
      strip(-68.07, -63.34)
    }
  }
  for (const [x, z] of posts2) {
    b.block(x, 8.583, z, 0.697, 5.238, 0.69, 0x373938, steel)
    b.block(x, 6.127, z, 0.717, 0.245, 0.717, steelGray, steel)
    b.block(x, 8.672, z + 0.361, 0.053, 4.44, 0.041, warm, glow)
  }
  for (const [i, [x, z, w, d]] of seatBeds.entries()) {
    planter(b, kit, x, 6, z, w, d, 0, 217 + i, i < 3 ? 0.596 : 0, 0xfff4d6)
    b.block(x, 6.407, z + d / 2 - 0.185, w, 0.087, 0.368, oak, beam)
    for (let j = -2; j <= 2; j++)
      fine.block(x, 6.458, z + d / 2 - 0.184 + j * 0.072, w - 0.04, 0.044, 0.063, j % 2 ? 0xac7344 : 0xad855b)
  }
  umedaHangingSign(b, {
    x: -212.46,
    y: 9.33,
    z: -70.34,
    w: 4.64,
    h: 0.82,
    rot: pi / 2,
    ceilingY: 11.2,
    theme: 'inogate',
    front: { jp: 'バルチカ03 3・4・5F', en: 'BARCHICA 03', arrow: 'up' },
    back: { jp: 'ルクア イーレ', en: 'LUCUA 1100', arrow: 'up', theme: 'osc' },
    name: 'Inogate Colour Walk east',
  })
  umedaHangingSign(b, {
    x: -262.37,
    y: 9.25,
    z: -69.42,
    w: 4.57,
    h: 0.82,
    rot: pi / 2,
    ceilingY: 11.2,
    theme: 'inogate',
    front: { jp: 'グラングリーン大阪 南館', en: 'Grand Green Osaka South', arrow: 'up', theme: 'grandGreen' },
    back: {
      jp: 'JR大阪駅 西口',
      en: 'JR Osaka Station West Gate',
      badges: ['JR'],
      arrow: 'up',
      theme: 'jrDark',
    },
    name: 'Inogate Colour Walk west',
  })
  tactile(b, 6, [
    [-181.21, -69.4],
    [-201.81, -69.4],
    [-211.67, -74.56],
    [-231.88, -74.56],
    [-237.16, -69.67],
    [-262, -69.65],
    [-298.1, -68.75],
  ])
  b.finish(163)
  fine.finish(111)
}

function windGarden(g: T.Group, kit: ReturnType<typeof greeneryKit>) {
  const b = new Batch(g)
  const canopy = glass.clone()
  canopy.opacity = 0.31
  const ink = 0x333534
  const angle = -0.005
  // Beams below the old platform span the street without a new road pier.
  for (const z of [-77.34, -72.63, -67.21, -62.11]) {
    b.block(-161.42, 5.524, z, 40.32, 0.764, 0.296, 0x594d42, steel, angle)
    b.block(-161.42, 5.133, z, 40.32, 0.113, 0.562, 0x564a3d, steel, angle)
  }
  for (const [x, z] of canopyPosts) {
    b.block(x, 7.972, z, 0.207, 4.063, 0.214, ink, steel)
    b.block(x, 6.186, z, 0.221, 0.372, 0.224, 0x81817d, steel)
    for (const d of [-1, 1]) b.pipe(x, 9.34, z, x + d * 0.94, 9.931, z, 0.1, ink, steel, true)
  }
  for (let i = 0; i < 26; i++) {
    const x = -180.53 + i * 1.565,
      z = -69.4 + i * 0.00782
    b.block(x, 10.08, z, 1.536, 0.045, 6.539, 0xb3ced1, canopy, angle)
    b.block(x - 0.76, 9.954, z, 0.097, 0.187, 6.672, ink, steel, angle)
    if (i % 2 === 0) b.block(x, 9.858, z, 0.174, 0.054, 0.162, 0xffedc7, glow)
  }
  for (const d of [-1, 1]) {
    b.block(-161.42, 9.918, -69.3 + d * 3.19, 40.32, 0.312, 0.167, ink, steel, angle)
    b.block(-161.42, 9.77, -69.3 + d * 3.19, 40.32, 0.051, 0.14, 0xffe1b5, glow, angle)
  }
  for (const [i, [x, z, w, d]] of windBeds.entries()) {
    planter(b, kit, x, 6, z, w, d, 0, 462 + i, i === 2 ? 0 : i < 2 ? 0.497 : 0.663, 0xfff4d6)
  }
  tactile(b, 6, [
    [-180.88, -69.4],
    [-141.7, -69.2],
    [-130.1, -68.7],
    [-125.41, -76.7],
    [-125.41, -85.1],
    [-129.7, -87.4],
  ])
  umedaHangingSign(b, {
    x: -145.36,
    y: 9.051,
    z: -69.18,
    w: 4.893,
    h: 0.8,
    rot: pi / 2,
    ceilingY: 9.95,
    theme: 'inogate',
    front: { jp: 'イノゲート大阪・バルチカ03', en: 'INOGATE OSAKA', arrow: 'up' },
    back: {
      jp: 'ルクア イーレ・JR大阪駅',
      en: 'LUCUA 1100 / JR Osaka Station',
      badges: ['JR'],
      arrow: 'up',
      theme: 'osc',
    },
    name: 'Wind Garden bridge overhead',
  })
  b.finish(209)
}

export function inogateArt(scene: T.Scene) {
  const kit = greeneryKit(scene)
  const compose = (name: string) => {
    const g = new T.Group()
    g.name = name
    scene.add(g)
    return g
  }
  const base = compose('Inogate Water Walk')
  const glassWall = compose('Inogate')
  const concourse = compose('Inogate Colour Walk')
  const garden = compose('Wind Garden')
  portico(base)
  outerGlass(glassWall)
  colourWalk(concourse, kit)
  windGarden(garden, kit)
  const cafe = showcases(scene, coffee, 'Sarutahiko')
  return (p: Pos) => {
    const above = p.y > -1,
      d = Math.hypot(p.x + 238, p.z + 70)
    base.visible = above && d < 242
    glassWall.visible = above && d < 379
    concourse.visible = above && d < 192
    garden.visible = above && Math.hypot(p.x + 156, p.z + 72) < 236
    cafe(p)
  }
}
