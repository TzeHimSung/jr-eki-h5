import * as T from 'three'
import {
  Batch,
  contact,
  glass,
  glow,
  label,
  random,
  solid,
  steel,
  warm,
} from '../../../../core/art.ts'
import {
  drawArrow,
  hangingLightbox,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
} from '../../signage/index.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import {
  greenPlace,
  bridge,
  hill,
  hillEdge,
  summit,
  hillPosts,
  foodEdge,
  foodPosts,
  aobaEdge,
  aobaVoid,
  foodWing,
  greenPlaceRows,
  diningTables,
  cores,
  lobbyMasts,
  terraces,
} from './greenPlaceLayout.ts'
import { wallRuns } from '../interiors/office.ts'
import { planter } from '../interiors/planter.ts'
import { greeneryKit } from './parkFlora.ts'
import { showcases } from '../interiors/showcases.ts'
import type { Site } from '../../../../kit/floorplan.ts'

const white = 0xf5f4ee,
  frame = 0x343938,
  bar = 0xbac2c2
const pi = Math.PI
const roofPaint = new T.MeshStandardMaterial({ color: 0xefeee6, emissive: 0x312d2b, side: T.DoubleSide })
const post = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const pale = new T.MeshStandardMaterial({ emissive: 0x39322e, roughness: 0.64 })

function canopy(b: Batch, edge: Point[], height: number, voids: Point[][] = []) {
  const loop = (ring: Point[]) => ring.map(([x, z]) => new T.Vector2(x, -z))
  const lid = new T.Shape(loop(edge))
  for (const ring of voids) lid.holes.push(new T.Path(loop(ring)))
  b.block(0, height, 0, 1, 1, 1, white, roofPaint, 0, -pi / 2, 0, new T.ShapeGeometry(lid))
}

function trim(b: Batch, edge: Point[], y: number, skip: number[] = []) {
  wallRuns(edge, (x, z, yaw, w, i) => {
    if (skip.includes(i)) return
    b.block(x, y - 0.48, z, w + 0.12, 0.98, 0.53, white, pale, yaw)
    for (const dy of [-0.76, -0.84, -0.18]) {
      b.block(
        x,
        y + dy,
        z,
        w + 0.091,
        0.042,
        0.57,
        dy === -0.84 ? 0xffdb9a : 0xb3aea5,
        dy === -0.84 ? glow : steel,
        yaw,
      )
    }
    const n = Math.ceil(w / 1.52)
    for (let j = 1; j < n; j++) {
      const [a, c] = localPoint(x, z, yaw, (j / n - 0.5) * w, 0)
      b.block(a, y - 0.47, c, 0.024, 0.91, 0.57, 0x918e85, steel, yaw)
    }
  })
}

function posts(b: Batch, points: Point[], end: number) {
  for (const [x, z] of points) {
    b.block(x, end / 2, z, 0.62, end, 0.62, white, pale, 0, 0, 0, post)
    contact(b, x, 0.01, z, 2.54, 2.54)
    for (const y of [0, 6, 12]) {
      if (y >= end) continue
      b.pipe(x, y, z, x, y + 0.311, z, 0.65, bar, steel)
      b.block(x, Math.min(end - 0.3, y + 5.46), z, 1.05, 0.5, 1.05, white, pale, 0, 0, 0, post)
      b.pipe(x, y + 4.81, z, x, y + 4.916, z, 0.72, 0xffedcf, glow)
    }
  }
}

function screen(b: Batch, x: number, y: number, z: number, w: number, yaw: number) {
  const n = Math.ceil(w / 1.59)
  b.block(x, y + 2.5, z, w, 5.04, 0.043, 0x9dbac3, glass, yaw)
  for (let j = 0; j <= n; j++) {
    const [a, c] = localPoint(x, z, yaw, (j / n - 0.5) * w, 0)
    b.block(a, y + 2.55, c, 0.094, 5.11, 0.118, frame, steel, yaw)
  }
  for (const h of [0.11, 3.27, 4.98]) b.block(x, y + h, z, w, 0.091, 0.116, frame, steel, yaw)
}

function foodCourt(g: T.Group, kit: ReturnType<typeof greeneryKit>) {
  const b = new Batch(g),
    details = new Batch(g)
  posts(b, foodPosts, 17.61)
  for (const y of [6, 12, 18.4]) trim(b, foodEdge, y)
  canopy(b, foodEdge, 17.57)
  // Open 1F undercroft, the food-court counter on 2F and dining balcony above.
  for (const y of [5.09, 11.04, 17.14]) {
    for (let k = -9; k <= 9; k++) {
      const z = k * 1.92
      b.block(-2.5, y + 0.18, z, 20.12, 0.2, 0.083, 0x917358)
      for (const x of [-10.5, -5.05, 0.28, 5.58]) {
        b.block(x, y, z, 0.391, 0.076, 0.39, frame, steel)
        b.pipe(x, y - 0.047, z, x, y + 0.075, z, 0.194, warm, glow)
      }
    }
  }
  for (const [v, w] of [
    [-13, 12],
    [0, 7],
    [12.9, 9.2],
  ])
    screen(b, 6.91, 6, v, w, pi / 2)
  for (const y of [6, 12]) {
    b.block(-13.24, y + 2.49, -1.65, 0.22, 5.02, 33.9, 0x473e39, steel)
    for (let j = 0; j < 139; j++) {
      b.block(-13.44, y + 2.47, 14.8 - 0.236 * j, 0.304, 4.87, 0.087, 0xa28669, steel)
    }
  }
  for (const [i, [x, z]] of diningTables.entries()) {
    details.block(x, 6.73, z, 2.017, 0.084, 0.79, 0xc68b53)
    for (const s of [-1, 1]) {
      details.block(x + 0.647 * s, 6.359, z, 0.081, 0.69, 0.503, 0x4d463e, steel)
      for (const side of [-1, 1]) {
        const u = x + 0.531 * s,
          v = z + side * 0.692
        details.block(u, 6.425, v, 0.451, 0.061, 0.46, i % 3 === 1 ? 0x7c7764 : 0x8f5b37)
        details.block(u, 6.706, v + side * 0.21, 0.469, 0.328, 0.075, 0xc68b53)
        for (const d of [-1, 1])
          details.pipe(
            u + d * 0.145,
            6.421,
            v + side * 0.188,
            u + d * 0.145,
            6.705,
            v + side * 0.211,
            0.032,
            0xaa7549,
          )
        for (const t of [-1, 1])
          for (const d of [-1, 1]) {
            details.pipe(u + t * 0.201, 6, v + d * 0.215, u + t * 0.154, 6.404, v + d * 0.161, 0.028, frame)
          }
      }
    }
    if (i % 3 === 0) {
      details.block(x + 0.4, 6.78, z, 0.447, 0.028, 0.306, 0x53453b)
      details.pipe(x + 0.31, 6.791, z, x + 0.31, 6.968, z, 0.123, 0xf1ede8)
      details.pipe(x + 0.509, 6.793, z, x + 0.509, 6.88, z, 0.19, 0xaebfc0)
    }
    contact(details, x, 6.004, z, 3.6, 2.94)
  }
  umedaHangingSign(b, {
    x: 5.88,
    y: 9.49,
    z: -5.26,
    w: 3.82,
    h: 0.74,
    rot: pi / 2,
    ceilingY: 11.04,
    theme: 'grandGreen',
    front: { jp: 'フードコート', en: 'FOOD COURT', align: 'center' },
    back: { jp: 'フードコート', en: 'FOOD COURT', align: 'center' },
    name: 'Umekita Green Place Food Court',
  })
  b.wall(
    7.35,
    11.63,
    6.32,
    6.42,
    0.736,
    pi / 2,
    umedaFaceMaterial(
      { jp: 'UMEKITA GREEN PLACE', align: 'center' },
      6.42,
      0.736,
      'oscLight',
      'Umekita Green Place Food Court fascia',
    ),
  )
  planter(b, kit, -7.1, 18.39, 2.19, 21, 2.44, pi / 2, 501, 0.265, 0xfff4d6)
  b.finish()
  details.finish(55)
}

function hillTerrace(g: T.Group, kit: ReturnType<typeof greeneryKit>) {
  const b = new Batch(g),
    detail = new Batch(g)
  posts(b, hillPosts.slice(0, 6), 17.57)
  posts(b, hillPosts.slice(6), 11.29)
  trim(b, hillEdge, 6, [5, 6])
  trim(b, summit, 12, [5, 12])
  const roof: Point[] = [
    [-36, 13.55],
    [14.23, 9.82],
    [22.9, 8.87],
    [25.1, 7.2],
    [26.4, 4.14],
    [26.4, -4.76],
    [24.2, -7.8],
    [20.2, -9.34],
    [-33.9, -15.91],
    [-36.06, -14.6],
    [-38, -12.1],
    [-39.4, 7.31],
  ]
  canopy(b, roof, 17.53)
  trim(b, roof, 18.37)
  for (const y of [5.33, 11.32, 17.28]) {
    for (let i = -32; i < 26; i += 2.3) {
      const span = 11.6 - i * 0.104
      for (const sign of [-1, 1]) {
        const z = sign * (span - 0.66)
        b.block(i, y + 0.09, z, 2.316, 0.19, 0.68, 0xc2bdb3, pale, sign * 0.104)
        b.block(i, y - 0.05, z, 2.301, 0.049, 0.092, 0xffdea6, glow, sign * 0.104)
        for (const k of [0, 1]) {
          b.block(i, y, z - sign * k * 2.24, 0.16, 0.082, 0.16, 0xffefca, glow)
        }
      }
    }
  }
  b.wall(
    -11.6,
    11.56,
    -15.59,
    13.28,
    0.872,
    pi - 0.112,
    umedaFaceMaterial(
      { jp: 'UMEKITA GREEN PLACE', align: 'center' },
      13.28,
      0.872,
      'oscLight',
      'Umekita Green Place Hill north fascia',
    ),
  )
  b.wall(
    26.75,
    18.03,
    0.18,
    7.17,
    0.688,
    pi / 2,
    umedaFaceMaterial(
      { jp: 'UMEKITA GREEN PLACE', align: 'center' },
      7.17,
      0.688,
      'oscLight',
      'Umekita Green Place Hill roof fascia',
    ),
  )
  for (const y of [5.05, 11.045, 17.074]) {
    const first = y > 10 ? -25 : -31,
      last = y > 12 ? 10 : 24
    for (let x = first; x < last; x += 1.35) {
      for (const d of [-1, 1]) {
        b.block(x, y + 0.09, d * 1.58, 1.366, 0.218, 3.01, 0xbfa986, pale)
        b.block(x, y - 0.05, d * 1.58, 0.054, 0.064, 3.12, 0x584937, steel)
        b.block(x, y - 0.06, d * 0.73, 1.289, 0.085, 0.064, warm, glow)
      }
    }
  }
  for (const [i, [y, x, z, w, yaw]] of terraces.entries()) {
    planter(detail, kit, x, y, z, w, 1.19, yaw, i, y === 12 ? 0.39 : 0.326, 0xfff4d6)
  }
  for (const s of [-1, 1]) planter(b, kit, -6.84, 18.14, s * 8.12, 48, 1.82, s * 0.107, s + 24, 0.312, 0xfff4d6)
  // Greenery and seating rise with the grand stairs at Midoribe Hill.
  for (const r of greenPlace.ramps.slice(1, 3)) {
    const angle = Math.atan2(r.dx, r.dz) - hill.yaw
    const [a, c] = localPoint(0, 0, -hill.yaw, r.from.x - hill.x, r.from.z - hill.z)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 18; j++) {
        const height = r.from.y + ((j + 1) * 6) / 18
        const [x, z] = localPoint(a, c, angle, s * (r.w + 0.88), (r.length * (j + 0.5)) / 18)
        detail.block(x, height - 0.182, z, 1.574, 0.52, r.length / 18, 0xe5e0d3, solid, angle)
        if (j % 4 !== 3) {
          detail.block(x, height + 0.018, z, 1.51, 0.21, r.length / 18 - 0.024, 0x966e48, solid, angle)
        } else {
          detail.block(x, height + 0.204, z, 1.51, 0.51, r.length / 18, 0x8b8980, solid, angle)
          detail.block(x, height + 0.441, z, 1.28, 0.973, 1.21, 0xabc471, kit.mat, j, 0, 0, kit.shrubbery)
        }
        detail.block(x, height - 0.39, z, 1.51, 0.042, r.length / 18 + 0.01, 0xffcc78, glow, angle)
      }
    }
  }
  umedaHangingSign(b, {
    x: -25.1,
    y: 9.39,
    z: -0.14,
    w: 5.6,
    h: 0.84,
    rot: pi / 2,
    ceilingY: 11.05,
    theme: 'grandGreen',
    front: { jp: '緑葉の広場・JR大阪駅', en: 'Aoba Plaza / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    back: { jp: 'みどりべの丘・フードコート', en: 'Midoribe Hill / Food Court', arrow: 'up' },
    name: 'Midoribe Hill 2F sign',
  })
  // Unit 107 closed rolling shutter on the south face of the east 1F tenancy
  // block (proud of KITH OSAKA's rear shell at lz = 6.27, clear of the promenade).
  const shutterX = 34.81,
    shutterZ = 6.35,
    shutterW = 11.4,
    shutterH = 3.92
  b.block(shutterX, shutterH / 2 + 0.04, shutterZ, shutterW + 0.32, shutterH, 0.06, frame, steel)
  b.block(shutterX, shutterH - 0.16, shutterZ + 0.05, shutterW + 0.36, 0.44, 0.12, 0x3b403e, steel)
  for (const s of [-1, 1]) {
    b.block(shutterX + s * (shutterW / 2 + 0.1), shutterH / 2 + 0.04, shutterZ + 0.04, 0.14, shutterH, 0.09, frame, steel)
  }
  b.block(shutterX, 1.82, shutterZ + 0.025, shutterW - 0.06, 3.42, 0.03, 0x9ca1a2, steel)
  for (let y = 0.22; y < 3.48; y += 0.118) {
    detail.block(shutterX, y, shutterZ + 0.046, shutterW - 0.1, 0.022, 0.022, 0x676c6d, steel)
  }
  b.block(shutterX, 0.09, shutterZ + 0.045, shutterW - 0.04, 0.12, 0.055, frame, steel)
  b.wall(
    shutterX,
    shutterH - 0.16,
    shutterZ + 0.118,
    2.6,
    0.34,
    0,
    umedaFaceMaterial(
      { jp: '107  準備中', en: 'Unit 107 · Temporarily Closed', align: 'center' },
      2.6,
      0.34,
      'grandGreen',
      'Green Place Unit 107 shutter header',
    ),
  )
  b.wall(
    shutterX,
    1.56,
    shutterZ + 0.066,
    1.16,
    0.72,
    0,
    umedaFaceMaterial(
      { jp: '区画 107 休業中', en: 'Temporarily Closed', align: 'center' },
      1.16,
      0.72,
      'oscLight',
      'Green Place Unit 107 notice',
    ),
  )
  b.finish()
  detail.finish(106)
}

function aoba(g: T.Group) {
  const b = new Batch(g),
    small = new Batch(g)
  const center = new T.Vector3(-172, 0, -168)
  const canopyEdge = aobaEdge.map(([x, z]): Point => [x + (x - center.x) * 0.08, z + (z - center.z) * 0.063])
  canopy(b, canopyEdge, 18.43, [aobaVoid])
  trim(b, canopyEdge, 19.37)
  trim(b, aobaVoid, 18.98)
  trim(b, aobaVoid, 12)
  const sunshade = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
    roughness: 0.32,
    metalness: 0.32,
  })
  const roof = new T.Mesh(new T.CircleGeometry(1, 36), sunshade)
  roof.rotation.x = -pi / 2
  roof.scale.set(8, 10, 1)
  roof.position.set(center.x, 19, center.z)
  g.add(roof)
  for (let j = 0; j < aobaVoid.length; j += 2) {
    const [x, z] = aobaVoid[j]
    b.pipe(x, 18.69, z, center.x, 19.46, center.z, 0.103, white, steel, true)
    const mid = localPoint(center.x, center.z, 0, (x - center.x) * 0.62, (z - center.z) * 0.62)
    b.pipe(mid[0], 18.52, mid[1], mid[0], 18.89, mid[1], 0.132, warm, glow)
  }
  for (const [x, z] of lobbyMasts) {
    b.block(x, 9.23, z, 1.26, 18.46, 1.26, white, pale, 0, 0, 0, post)
    for (let j = 0; j < 27; j++) {
      const t = (j * 2 * pi) / 27
      const X = x + 0.635 * Math.cos(t),
        Z = z + 0.635 * Math.sin(t)
      small.pipe(X, 0.18, Z, X, 16.99, Z, 0.063, j % 3 ? 0x4f7846 : 0x9bb783, steel, true)
    }
    for (const y of [0, 6, 12]) {
      b.pipe(x, y, z, x, y + 0.39, z, 1.32, bar, steel)
      b.pipe(x, y + 4.99, z, x, y + 5.28, z, 1.345, white, pale)
      b.pipe(x, y + 5.28, z, x, y + 5.398, z, 1.33, warm, glow)
    }
    for (let j = 0; j < 8; j++) {
      const yaw = (j * pi) / 4
      b.pipe(x, 16.84, z, x + Math.cos(yaw) * 3.49, 18.35, z + Math.sin(yaw) * 3.49, 0.156, white, steel)
    }
  }
  for (const [i, [x, z]] of cores.entries()) {
    if (i === 0) continue // cores[0] hosts the interactive 1F-3F panoramic elevator in umekitaNorthLiftArt.ts
    b.block(x, 8.89, z, 3.38, 17.79, 3.38, 0x90aeb1, glass, 0.545)
    for (const s of [-1, 1])
      for (const d of [-1, 1]) {
        const [X, Z] = localPoint(x, z, 0.545, s * 1.67, d * 1.67)
        b.pipe(X, 0, Z, X, 18.4, Z, 0.152, bar, steel, true)
      }
    for (const y of [0, 6, 12]) {
      for (const h of [0.118, 4.1, 5.58]) b.block(x, y + h, z, 3.44, 0.14, 3.44, bar, steel, 0.545)
      for (const dir of [-1, 1]) {
        const yaw = 0.545 + (dir < 0 ? pi : 0)
        const [u, v] = localPoint(x, z, yaw, 0, 1.676)
        b.block(u, y + 1.33, v, 2.41, 2.73, 0.109, 0x697273, steel, yaw)
        b.block(u, y + 1.33, v, 0.019, 2.64, 0.132, frame, solid, yaw)
        b.block(u, y + 2.91, v, 1.73, 0.116, 0.172, warm, glow, yaw)
        const [X, Z] = localPoint(x, z, yaw, 0, 1.73)
        b.wall(
          X,
          y + 3.35,
          Z,
          2.18,
          0.459,
          yaw,
          umedaFaceMaterial(
            { jp: 'エレベーター', en: 'Elevator', floor: `${1 + y / 6}F`, icons: ['elevator'] },
            2.18,
            0.459,
            'grandGreen',
            `Green Place Elevator ${1 + y / 6}F`,
          ),
        )
      }
    }
  }
  for (let i = -6; i <= 6; i++)
    for (const d of [-1, 1]) {
      const t = i * 2.84
      const [a, c] = localPoint(-172, -168, 0.549, d * 9, t)
      b.pipe(a, 5.42, c, a, 5.55, c, 0.18, 0xffdfa6, glow)
      b.pipe(a, 5.55, c, a, 5.863, c, 0.206, bar, steel)
    }
  // Colour transitions in the transparent suspended leaf work over the
  // central escalators, inspired by the railway’s published Aoba Plaza plan.
  const rng = random(267)
  const pigment = [0x72c478, 0x0c8e66, 0x48b5a9, 0x76bdb9, 0xc4dd76]
  const leaf = new T.OctahedronGeometry(0.5)
  for (let i = 0; i < 109; i++) {
    const t = i * 2.399,
      r = Math.sqrt(rng()) * 4.79,
      x = center.x + Math.cos(t) * r,
      z = center.z + Math.sin(t) * r
    const h = 11.67 + r * 0.58 + rng() * 2.27
    small.pipe(x, h, z, x, 18.71, z, 0.012, bar)
    small.block(x, h, z, 0.274, 0.86, 0.127, pigment[i % 5], i % 7 ? glass : glow, t, 0.33, -0.3, leaf)
  }
  umedaHangingSign(b, {
    x: -176.25,
    y: 9.31,
    z: -166.35,
    w: 6.77,
    h: 0.86,
    rot: 0.549,
    ceilingY: 11.4,
    theme: 'grandGreen',
    front: { jp: 'グラングリーン大阪・うめきた公園', en: 'Grand Green Osaka / Umekita Park', arrow: 'up' },
    back: { jp: 'JR大阪駅・ルクア イーレ', en: 'JR Osaka Station / LUCUA 1100', badges: ['JR'], arrow: 'up', theme: 'osc' },
    name: 'Aoba Plaza 2F to Park',
  })
  umedaHangingSign(b, {
    x: -162.56,
    y: 9.38,
    z: -150.7,
    w: 6.45,
    h: 0.86,
    rot: pi + 0.813,
    ceilingY: 11.4,
    theme: 'osc',
    front: { jp: 'ルクア イーレ・JR大阪駅', en: 'LUCUA 1100 / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    back: {
      jp: 'うめきたグリーンプレイス・うめきた公園',
      en: 'Umekita Green Place / Umekita Park',
      arrow: 'up',
      theme: 'grandGreen',
    },
    name: 'Aoba Plaza 2F to Station',
  })
  umedaHangingSign(b, {
    x: -161.91,
    y: 3.47,
    z: -171.6,
    w: 6.32,
    h: 0.84,
    rot: 1.022,
    ceilingY: 5.5,
    theme: 'jrDark',
    front: { jp: '大阪駅 うめきた地下口', en: 'JR Osaka Station / Umekita Gate', badges: ['JR'], arrow: 'down' },
    back: { jp: '緑葉の広場・うめきた公園', en: 'Aoba Plaza / Umekita Park', arrow: 'up', theme: 'grandGreen' },
    name: 'Aoba Plaza 1F to Umekita Gate',
  })
  b.finish()
  small.finish(81)
}

function approach(g: T.Group) {
  const b = new Batch(g)
  const signFront = signMaterial(
    'green-place-bridge-front',
    4.65,
    0.596,
    (c, w, h) => {
      const split = Math.round(w * 0.595)
      c.fillStyle = '#262825'
      c.fillRect(0, 0, split, h)
      const asz = h * 0.54
      drawArrow(c, h * 0.42, h * 0.5, asz, 'up', '#f6f6ee')
      const lx = h * 0.82
      const lw = split - lx - h * 0.16
      label(c, 'うめきたグリーンプレイス', lx, h * 0.34, h * 0.34, '#f8f8ed', 780, 'left', lw)
      label(c, 'Umekita Green Place', lx, h * 0.72, h * 0.21, '#dce5df', 560, 'left', lw)

      c.fillStyle = '#ffd400'
      c.fillRect(split, 0, w - split, h)
      drawArrow(c, split + h * 0.42, h * 0.5, asz, 'up', '#14161a')
      const rx = split + h * 0.82
      const rw = w - rx - h * 0.14
      label(c, 'うめきた公園', rx, h * 0.34, h * 0.34, '#14161a', 800, 'left', rw)
      label(c, 'Umekita Park', rx, h * 0.72, h * 0.21, '#26282c', 600, 'left', rw)
    },
    {
      pxPerMeter: 280,
      maxW: 1536,
      maxH: 256,
      lit: true,
      name: 'Green Place bridge sign front',
      theme: 'grandGreen',
      arrows: ['up', 'up'],
      texts: ['うめきたグリーンプレイス', 'Umekita Green Place', 'うめきた公園', 'Umekita Park'],
      role: 'umeda-wayfinding',
    },
  )
  const signBack = umedaFaceMaterial(
    { jp: 'JR大阪駅・ルクア大阪', en: 'JR Osaka Station / LUCUA osaka', badges: ['JR'], arrow: 'up' },
    4.65,
    0.596,
    'osc',
    'Green Place bridge sign back',
  )
  for (let i = 1; i <= 4; i++) {
    const [x, z] = bridge[i - 1],
      [X, Z] = bridge[i]
    const yaw = Math.atan2(X - x, Z - z),
      length = Math.hypot(X - x, Z - z)
    const n = Math.ceil(length / 4.9)
    if (i === 1) continue
    // The canopy covers a narrow central strip; leave the glazing clear
    // along the deck edges so the ramp and park can be seen from the bridge.
    b.block((x + X) / 2, 10.134, (z + Z) / 2, 5.33, 0.265, length + 0.65, white, pale, yaw)
    for (const s of [-1, 1]) {
      const [u, v] = localPoint((x + X) / 2, (z + Z) / 2, yaw, s * 2.62, 0)
      b.block(u, 9.993, v, 0.25, 0.228, length + 0.1, steelGrey, steel, yaw)
      b.block(u, 9.841, v, 0.114, 0.064, length + 0.21, warm, glow, yaw)
    }
    for (let j = 0; j < n; j++) {
      const [u, v] = localPoint(x, z, yaw, 0, (length * (j + 0.5)) / n)
      b.block(u, 9.968, v, 4.91, 0.14, 0.062, 0xb8b7ad, solid, yaw)
      for (const side of [-1, 1]) {
        const [a, c] = localPoint(u, v, yaw, side * 2.48, 0)
        b.pipe(a, 6, c, a, 9.93, c, 0.141, bar, steel, true)
        b.pipe(a, 6.92, c, a, 7.044, c, 0.154, 0xf6df9e, glow)
      }
      const [a, c] = localPoint(u, v, yaw, -1.31, 0)
      b.block(a, 6.026, c, 0.319, 0.031, length / n, 0xdfac21, solid, yaw)
      for (const off of [-0.109, -0.037, 0.037, 0.109]) {
        const [A, C] = localPoint(a, c, yaw, off, 0)
        b.block(A, 6.047, C, 0.021, 0.017, length / n, 0xffcd41, solid, yaw)
      }
      if (i === 4 && j === 4) {
        hangingLightbox(b, {
          x: u,
          y: 9.214,
          z: v,
          w: 4.65,
          h: 0.596,
          rot: yaw + pi,
          front: signFront,
          back: signBack,
          theme: 'grandGreen',
          ceilingY: 10.02,
          depth: 0.12,
        })
      }
    }
  }
  b.block(-127.6, 10.136, -110.94, 6.09, 0.289, 6.09, white, pale, 0, 0, 0, post)
  b.finish(179)
}
const steelGrey = 0x909597

export function greenPlaceArt(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'Green Place'
  scene.add(group)
  const kit = greeneryKit(scene)
  function at(site: Site) {
    const g = new T.Group()
    g.position.set(site.x, 0, site.z)
    g.rotation.y = site.yaw
    group.add(g)
    return g
  }
  foodCourt(at(foodWing), kit)
  hillTerrace(at(hill), kit)
  aoba(group)
  approach(group)
  const display = showcases(scene, greenPlaceRows, 'Green Place')
  return (p: Pos) => {
    group.visible = p.y > -3 && Math.hypot(p.x + 165, p.z + 176) < 343
    display(p)
  }
}
