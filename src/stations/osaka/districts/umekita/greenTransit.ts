import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glow,
  label,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { umedaFaceMaterial } from '../../signage/index.ts'
import { localPoint } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { bayWidth, coachStands, rotary, shelters, shelterColumns, standSite } from './greenTransitLayout.ts'
import type { UrbanData } from '../../../../kit/city/types.ts'
import { greeneryKit } from './parkFlora.ts'
import { planter } from '../interiors/planter.ts'

const white = 0xe7e3d4,
  amber = 0xd5a73d,
  gray = 0x58616c
const pi = Math.PI
function pavement(b: Batch, data: UrbanData, road: T.MeshStandardMaterial) {
  const path = data.street.find((r) => r.id === 'w1347675247')!.points
  const surface = new T.ShapeGeometry(new T.Shape(rotary.map(([x, z]) => new T.Vector2(x, -z))))
  const uv = surface.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.161, uv.getY(i) * 0.161)
  const concrete = road.clone()
  concrete.color.set(0xc3bfba)
  concrete.roughness = 0.82
  concrete.side = T.DoubleSide
  b.block(0, 0.017, 0, 1, 1, 1, 0xffffff, concrete, 0, -pi / 2, 0, surface)
  const rng = random(972)
  wallRuns(rotary, (x, z, yaw, w, i) => {
    if (i === rotary.length - 1) return
    const n = Math.ceil(w / 1.68)
    for (let j = 0; j < n; j++) {
      const [X, Z] = localPoint(x, z, yaw, w * ((j + 0.5) / n - 0.5), 0)
      b.block(X, 0.065, Z, w / n - 0.012, 0.142, 0.234, rng() < 0.4 ? 0xb6b1a7 : 0x999997, solid, yaw)
    }
    const [a, c] = localPoint(x, z, yaw, 0, -0.38)
    b.block(a, 0.026, c, w + 0.034, 0.009, 0.108, white, solid, yaw)
    if (w > 4.2) {
      const [u, v] = localPoint(x, z, yaw, 0, -0.198)
      b.block(u, 0.033, v, 1.02, 0.019, 0.192, 0x353a41, steel, yaw)
      for (let j = -7; j <= 7; j++) {
        const [X, Z] = localPoint(u, v, yaw, j * 0.063, 0)
        b.block(X, 0.049, Z, 0.021, 0.014, 0.179, 0x929592, steel, yaw)
      }
    }
  })
  // Broken white guide line follows the clockwise vehicle circulation.
  let next = 1,
    total = 0
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i]
    const length = Math.hypot(X - x, Z - z),
      yaw = Math.atan2(X - x, Z - z)
    for (; next < total + length; next += 2.24) {
      const [u, v] = localPoint(x, z, yaw, -0.74, next - total)
      b.block(u, 0.027, v, 0.119, 0.009, 1.146, white, solid, yaw)
    }
    total += length
  }
  for (const [x, z, yaw] of [
    [-261, -136.19, 2.14],
    [-216.41, -148.11, 0.61],
    [-214.78, -128.48, -0.74],
    [-250.13, -125.53, -1.85],
    [-276.31, -118.7, -0.071],
  ]) {
    b.block(x, 0.034, z, 0.147, 0.009, 2.92, white, solid, yaw)
    for (const d of [-1, 1]) {
      const [u, v] = localPoint(x, z, yaw, d * 0.31, 0.97)
      b.block(u, 0.034, v, 0.152, 0.009, 1.31, white, solid, yaw - d * 0.468)
    }
  }
  // One thin stroke per expansion joint; no coplanar second asphalt plane.
  for (let j = 0; j < 5; j++) {
    const [x, z] = localPoint(standSite.x, standSite.z, standSite.yaw, 0, -6.3 + j * 3.15)
    b.block(x, 0.02, z, 22.18, 0.004, 0.024, 0x4e4c49, solid, standSite.yaw)
  }
}

// The white folded roof is cantilevered to the car side. Tactile paving and
// the backlit sign stay on the pedestrian side of the line of columns.
function platform(b: Batch, i: number) {
  const { x, z, yaw, bays, title, english } = shelters[i]
  const w = 4.06 * bays
  const side = i === 0 ? 1 : -1
  const at = (u: number, v: number) => localPoint(x, z, yaw, u, v * side)
  const strip = (
    u: number,
    y: number,
    v: number,
    W: number,
    H: number,
    D: number,
    c: number,
    m: T.Material = solid,
  ) => {
    const [a, d] = at(u, v)
    b.block(a, y, d, W, H, D, c, m, yaw)
  }
  for (const [a, c] of shelterColumns[i]) {
    b.pipe(a, 0.02, c, a, 3.41, c, 0.179, 0xb2b8bd, steel)
    b.pipe(a, 0, c, a, 0.31, c, 0.232, 0x58626a, steel)
    for (const h of [0.77, 0.93]) b.pipe(a, h, c, a, h + 0.048, c, 0.185, amber)
    for (const dir of [-1, 1]) {
      const [u, v] = localPoint(a, c, yaw, 0, dir * 1.11)
      b.pipe(a, 2.77, c, u, 3.432, v, 0.056, 0x98a2ac, steel)
    }
    contact(b, a, 0.009, c, 1.153, 1.153)
  }
  strip(0, 3.451, 0, w + 0.62, 0.194, 4.08, 0xe5e0d4)
  for (const dir of [-1, 1]) {
    strip(0, 3.49, dir * 2.016, w + 0.67, 0.284, 0.086, 0xc5c9c9, steel)
    strip(0, 3.326, dir * 1.735, w + 0.33, 0.09, 0.115, gray, steel)
    strip(0, 3.273, dir * 1.735, w + 0.14, 0.042, 0.097, warm, glow)
  }
  for (let j = 0; j <= bays * 4; j++) {
    strip(j * 1.015 - w / 2, 3.331, 0, 0.045, 0.137, 3.844, steelGray, steel)
    strip(j * 1.015 - w / 2, 3.571, 0, 0.052, 0.059, 4.01, 0xbab9b4, steel)
  }
  const plate = umedaFaceMaterial(
    { jp: title, en: english, icons: [i === 0 ? 'bus' : 'taxi'] },
    3.78,
    0.66,
    'bus',
    `Green Transit ${title}`,
  )
  for (const k of [-1, 1]) {
    const u = k * w * 0.343
    strip(u, 2.944, 0.27, 3.86, 0.72, 0.234, 0x25333c)
    for (const d of [-1, 1]) {
      const [a, c] = at(u, 0.27 + 0.123 * d)
      b.wall(a, 2.944, c, 3.78, 0.66, yaw + (d * side === 1 ? 0 : pi), plate)
      strip(u + d * 1.54, 3.33, 0.27, 0.048, 0.31, 0.058, steelGray, steel)
    }
  }
  for (let j = 0; j < bays * 4; j++) {
    const u = (j + 0.5) * 1.015 - w / 2
    strip(u, 0.032, 0.731, 1.006, 0.03, 0.36, amber)
    for (const d of [-1.5, -0.5, 0.5, 1.5]) strip(u, 0.053, 0.731 + 0.079 * d, 0.887, 0.016, 0.029, 0xffd057)
  }
}

function bayMark(number: number) {
  const map = canvas(256, 256, (c) => {
    c.strokeStyle = '#f1ebdb'
    c.lineWidth = 12
    c.beginPath()
    c.arc(128, 128, 113, 0, pi * 2)
    c.stroke()
    label(c, String(number), 128, 136, 172, '#f4f2df', 700, 'center')
  })
  return new T.MeshStandardMaterial({ map, alphaTest: 0.38, roughness: 0.81 })
}

export function greenTransitArt(g: T.Group, data: UrbanData, road: T.MeshStandardMaterial) {
  const b = new Batch(g)
  const kit = greeneryKit(g)
  pavement(b, data, road)
  for (let i = 0; i < shelters.length; i++) platform(b, i)
  const plane = new T.PlaneGeometry()
  for (const { x, z, yaw, number } of coachStands) {
    const pt = (u: number, v: number) => localPoint(x, z, yaw, u, v)
    const [a, c] = pt(0, 5.44)
    b.block(a, 0.045, c, 1.17, 1.286, 1, 0xffffff, bayMark(number), yaw, -pi / 2, 0, plane)
    for (const d of [-1, 1]) {
      const [X, Z] = pt(d * (bayWidth / 2 - 0.094), 0)
      b.block(X, 0.034, Z, 0.1, 0.01, 13.24, white, solid, yaw)
      const [u, v] = pt(d * 0.874, -4.37)
      b.block(u, 0.127, v, 0.797, 0.209, 0.213, 0x6c6e69, solid, yaw)
      b.block(u, 0.229, v, 0.41, 0.016, 0.206, amber, solid, yaw)
    }
    const [X, Z] = pt(0, -6.59)
    b.block(X, 0.034, Z, bayWidth, 0.01, 0.133, white, solid, yaw)
  }
  // Planted tips, a pay station and the barrier at the access road.
  planter(b, kit, -248.32, 0, -135.28, 8.38, 2.61, 0.354, 761, 0)
  planter(b, kit, -229.97, 0, -146.28, 13.31, 1.56, 0.138, 763, 0)
  planter(b, kit, -215.02, 0, -136.6, 1.83, 5.38, 0.188, 764, 0)
  for (const x of [-271.92, -270.47]) {
    b.block(x, 1.059, -132.72, 0.74, 2.118, 0.652, 0x474945, steel)
    b.block(x, 1.72, -132.36, 0.676, 0.649, 0.132, 0xededde)
    b.block(x, 1.721, -132.284, 0.545, 0.414, 0.032, 0xc6e1c4, glow)
    b.block(x, 1.103, -132.327, 0.526, 0.213, 0.162, 0x282d34)
    b.block(x, 1.108, -132.238, 0.337, 0.027, 0.026, 0xffbd3d, glow)
  }
  b.block(-270.8, 2.46, -132.68, 6.78, 0.61, 0.17, 0x373833)
  b.wall(
    -270.8,
    2.46,
    -132.584,
    6.72,
    0.572,
    0,
    umedaFaceMaterial(
      { jp: 'バス駐車場・事前予約制', en: 'UMEKITA GREEN PLACE BUS PARKING', icons: ['bus'] },
      6.72,
      0.572,
      'grandGreen',
      'Umekita Green Place Bus Parking',
    ),
  )
  for (const d of [-1, 1]) {
    const x = -277.99 + d * 0.32
    b.block(x, 0.694, -118.18, 0.416, 1.376, 0.62, 0xaf8952)
    b.block(x, 1.37, -118.18, 0.431, 0.249, 0.613, 0x1a1c1f, steel)
    for (let i = 0; i < 11; i++) {
      b.block(
        x + d * (i * 0.232 + 0.143),
        1.453 + i * 0.212,
        -118.14,
        0.333,
        0.063,
        0.065,
        i % 2 ? white : 0xd37228,
        solid,
        0,
        0,
        d * 0.742,
      )
    }
  }
  for (const [x, z, yaw] of [
    [-251.23, -134.6, 0.37],
    [-231.32, -146.91, 0.18],
    [-215.1, -133.33, 0.09],
  ]) {
    b.pipe(x, 0.03, z, x, 5.04, z, 0.123, gray, steel)
    b.block(x, 5.05, z, 1.13, 0.214, 0.624, 0xd9d7d4, steel, yaw)
    b.block(x, 4.92, z, 0.96, 0.063, 0.514, warm, glow, yaw)
  }
  b.finish(192)
}
