import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  label,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../core/art.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import { fleet } from './traffic.ts'
import { pickups } from '../districts/umekita/greenTransitLayout.ts'
import { greenTransitArt } from '../districts/umekita/greenTransit.ts'
import type { UrbanData } from '../../../kit/city/types.ts'
import { cityBays, jrBays, parked } from './forecourtLayout.ts'

function notice() {
  const map = canvas(544, 810, (c) => {
    c.fillStyle = '#f2efe6'
    c.fillRect(0, 0, 544, 810)
    c.fillStyle = '#166459'
    c.fillRect(0, 0, 544, 84)
    label(c, '時刻表', 31, 45, 41, 'white')
    label(c, 'BUS TIMETABLE', 511, 45, 25, 'white', 650, 'right')
    for (let j = 0; j < 18; j++) {
      const y = 114 + j * 37
      c.fillStyle = j % 2 ? '#e4f1e6' : '#cdd8e3'
      c.fillRect(11, y - 17, 522, 35)
      label(c, String(j + 6), 48, y, 23, '#212c33', 700, 'right')
      for (let k = 0; k < 6; k++) {
        c.fillStyle = k % 3 === 0 ? '#b7c6ce' : '#849a99'
        c.fillRect(63 + 78 * k, y - 5, 58, 8)
        c.fillRect(63 + 78 * k, y + 5, 46, 3)
      }
    }
  })
  return new T.MeshBasicMaterial({ map })
}
function highway(g: T.Group, table: T.Material) {
  const b = new Batch(g)
  b.block(0, -0.061, -96.5, 244, 0.088, 11.25, 0x4d4e53)
  for (let i = 0; i < 24; i++) {
    const x = -115 + i * 10
    b.block(x, 5.63, -93, 9.985, 0.17, 20.5, 0xb7b2ac)
    b.block(x, 5.46, -91, 9.95, 0.31, 0.55, 0x8c887f)
    b.block(x, 5.31, -90.81, 9.51, 0.053, 0.249, warm, glow)
    for (const z of [-88, -98]) {
      b.block(x, 5.46, z, 9.97, 0.14, 0.31, 0x575b60)
      b.block(x, 5.34, z, 9.03, 0.084, 0.18, 0xfff6eb, glow)
    }
    b.block(x, 5.42, -92, 0.06, 0.25, 20.74, steelGray, steel)
  }
  for (const { x, number } of jrBays) {
    const service = number === 9 ? '降車専用' : 'JR 高速バスのりば'
    const sign = umedaFaceMaterial(
      {
        exitCode: String(number),
        jp: service,
        en: number === 9 ? 'Arrivals only' : 'JR Highway Bus',
        badges: ['JR'],
        icons: ['bus'],
      },
      6.37,
      1.27,
      'bus',
      `JR Highway Bus bay ${number}`,
    )
    b.block(x, 3.11, -89.88, 6.52, 1.36, 0.19, 0x363c41, steel)
    b.wall(x, 3.11, -89.77, 6.37, 1.27, 0, sign)
    b.block(x, 2.41, -89.85, 6.45, 0.043, 0.15, warm, glow)
    for (const s of [-1, 1])
      b.pipe(x + 2.7 * s, 3.76, -89.9, x + 2.7 * s, 5.46, -89.9, 0.071, 0x474e58, steel)
    b.block(x - 5.8, 2.8, -89.9, 0.27, 5.51, 0.28, 0x797875, steel)
    b.block(x - 5.8, 1.46, -89.72, 0.81, 1.46, 0.12, dark)
    b.wall(x - 5.8, 1.46, -89.65, 0.77, 1.41, 0, table)
    b.block(x + 4.73, 1.08, -90, 5.1, 2.12, 0.119, 0x91bccb, glass)
    for (let k = 0; k < 6; k++) {
      const X = x + 2.86 + k * 0.744
      b.block(X, 0.462, -89.57, 0.721, 0.109, 0.58, 0x4b5763)
      b.block(X, 0.756, -89.82, 0.722, 0.61, 0.09, 0x606b77, steel, 0, -0.091)
      b.block(X - 0.32, 0.639, -89.53, 0.042, 0.068, 0.47, steelGray, steel)
      b.block(X, 0.21, -89.59, 0.13, 0.48, 0.31, 0x7b8085, steel)
    }
    b.block(x, 0.026, -90.4, 3.85, 0.043, 0.376, 0xdab032)
    for (let k = 0; k < 21; k++) b.block(x - 1.83 + k * 0.19, 0.052, -90.4, 0.083, 0.024, 0.31, 0xffd05d)
    b.block(x, -0.005, -94.5, 15, 0.02, 0.129, 0xd6d6d1)
  }
  const counter = -108
  b.block(counter, 2.23, -78.66, 17.1, 4.54, 3.07, 0x909b9c)
  b.wall(
    counter,
    3.83,
    -80.21,
    10.81,
    1.27,
    Math.PI,
    umedaFaceMaterial(
      {
        jp: 'JR 高速バスチケットセンター',
        en: 'JR Highway Bus Ticket Center',
        badges: ['JR'],
        icons: ['ticket', 'bus'],
      },
      10.81,
      1.27,
      'bus',
      'JR Highway Bus Ticket Center',
    ),
  )
  for (let i = -3; i <= 3; i++) {
    const x = counter + i * 2.05
    b.block(x, 1.84, -80.23, 1.92, 1.92, 0.11, 0x171e25)
    b.block(x, 1.89, -80.33, 1.86, 1.82, 0.11, 0x97b1bb, glass)
    b.block(x, 1.42, -80.42, 0.82, 0.42, 0.094, 0x396788, glow)
    b.block(x, 0.99, -80.52, 2.03, 0.13, 0.69, 0xe9dfcb)
    b.block(x, 2.97, -80.28, 1.97, 0.17, 0.27, warm, glow)
  }
  b.finish(142)
}
function cityBuses(g: T.Group, table: T.Material) {
  const b = new Batch(g)
  const disk = new T.CylinderGeometry(1, 1, 1, 70)
  b.block(99, -0.101, 88, 38.1, 0.085, 31.4, 0x46474c, solid, 0, 0, 0, disk)
  b.block(99, -0.041, 88, 17.64, 0.18, 12.52, 0x9b9687, solid, 0, 0, 0, disk)
  b.block(99, 0.012, 88, 17.23, 0.095, 12.11, 0x655f5c, solid, 0, 0, 0, disk)
  for (let i = 0; i < 44; i++) {
    const t = (i * Math.PI) / 22
    const x = 99 + 22 * Math.cos(t),
      z = 88 + 16.56 * Math.sin(t)
    b.block(x, -0.031, z, 0.121, 0.04, 1.5, 0xf5df89, solid, -t)
    if (i % 2 === 0) {
      b.block(99 + 16.52 * Math.cos(t), 0.443, 88 + 11.54 * Math.sin(t), 0.21, 0.84, 0.21, 0xd95932)
      b.block(99 + 16.52 * Math.cos(t), 0.627, 88 + 11.54 * Math.sin(t), 0.224, 0.121, 0.224, 0xedebd4)
    }
  }
  b.finish()
  for (const bay of cityBays) {
    const stop = new T.Group()
    stop.position.set(bay.x, 0, bay.z)
    stop.rotation.y = bay.yaw
    g.add(stop)
    const q = new Batch(stop)
    const info = umedaFaceMaterial(
      {
        exitCode: String(bay.number),
        jp: bay.lines.join(' ・ ') + '　' + bay.destination,
        en: '大阪シティバス / Osaka City Bus',
        icons: ['bus'],
      },
      3.66,
      0.83,
      'hanshinDept',
      `City Bus bay ${bay.number}`,
    )
    q.pipe(1.47, -0.08, 2.3, 1.47, 3.6, 2.3, 0.139, 0x676a68, steel)
    q.block(1.47, 1.47, 2.31, 0.169, 1.45, 0.969, 0x58836a)
    q.wall(1.56, 1.47, 2.31, 0.927, 1.37, Math.PI / 2, table)
    q.block(1.47, 2.968, 1.17, 0.131, 0.94, 3.78, 0x3b4142, steel)
    for (const side of [-1, 1])
      q.wall(1.47 + side * 0.081, 2.97, 1.17, 3.66, 0.83, (side * Math.PI) / 2, info)
    if (bay.number <= 8) {
      q.block(1.52, 3.83, -0.4, 3.82, 0.16, 8.7, 0xbabab2)
      for (let j = 0; j < 4; j++) q.block(0.17 + j * 0.9, 3.72, -0.4, 0.048, 0.121, 8.59, steelGray, steel)
      for (const x of [0.2, 2.9]) q.block(x, 3.66, -0.4, 0.168, 0.074, 7.1, warm, glow)
      q.block(3.31, 1.76, -1, 0.09, 3.62, 3.61, 0xa8d4dc, glass)
      for (const z of [-2.71, 0.72]) q.block(3.31, 1.85, z, 0.109, 3.79, 0.109, 0x557573, steel)
      for (let k = -2; k <= 2; k++) {
        const z = -1 + k * 0.644
        q.block(2.89, 0.47, z, 0.57, 0.13, 0.61, 0x698c88)
        q.block(3.14, 0.72, z, 0.084, 0.51, 0.61, 0x63807e)
        q.block(2.9, 0.22, z, 0.32, 0.47, 0.091, steelGray, steel)
      }
      contact(q, 2.93, 0, -1, 1.52, 4.31)
      q.block(-1.82, 0.04, 0, 0.387, 0.05, 7.63, 0xe5ab32)
    }
    q.finish()
  }
}
function taxi(g: T.Group) {
  const b = new Batch(g)
  b.block(-93, -0.091, 83, 34, 0.084, 38, 0x4b4b50)
  for (let i = -3; i <= 3; i++) {
    const x = -95 + i * 5
    b.block(x, 3.43, 62, 4.99, 0.172, 4.42, 0xadaeae)
    b.block(x, 3.3, 63.2, 4.68, 0.061, 0.15, warm, glow)
    if (i === 3) continue
    b.block(x + 2.42, 1.64, 63.71, 0.1, 3.42, 0.13, steelGray, steel)
    b.block(x, 1.36, 63.71, 4.85, 2.72, 0.06, 0x76aabb, glass)
    for (const y of [1.3, 1.43]) b.block(x, y, 63.7, 4.83, 0.046, 0.08, ivory, steel)
    b.block(x, -0.032, 66.7, 4.48, 0.028, 0.13, ivory)
  }
  b.wall(
    -95,
    2.71,
    62.22,
    5.78,
    1.02,
    Math.PI,
    umedaFaceMaterial(
      { jp: 'タクシーのりば', en: 'Taxi Stand', badges: ['TAXI'], icons: ['taxi'] },
      5.78,
      1.02,
      'jrDark',
      'South Taxi Stand',
    ),
  )
  b.finish()
}
// The Umeda pedestrian deck has white metal pickets and a deep fascia.
// Use the baked perimeter so the rows stop at the two separate landings.
export function forecourtRail(b: Batch, x: number, z: number, yaw: number, len: number) {
  const white = 0xf0f1e9
  b.block(x, 5.822, z, 0.164, 0.379, len + 0.014, 0x888a88, steel, yaw)
  b.block(x, 6.102, z, 0.127, 0.095, len + 0.005, white, solid, yaw)
  b.block(x, 7.054, z, 0.143, 0.081, len + 0.007, white, solid, yaw)
  b.block(x, 7.099, z, 0.066, 0.021, len, steelGray, steel, yaw)
  const n = Math.max(1, Math.round(len / 0.132))
  for (let i = 0; i < n; i++) {
    const [u, v] = localPoint(x, z, yaw, 0, len * ((i + 0.5) / n - 0.5))
    const post = i === 0 || i === Math.floor(n / 2)
    b.block(u, 6.566, v, post ? 0.106 : 0.038, 0.973, post ? 0.072 : 0.031, white, solid, yaw)
    if (post) b.block(u, 6.147, v, 0.115, 0.15, 0.101, 0xc3c7c5, steel, yaw)
  }
}

const ivory = 0xe3e1d6
export function transitStops(
  scene: T.Scene,
  paint: T.Material,
  geometry: (name: string) => T.BufferGeometry,
  data: UrbanData,
  road: T.MeshStandardMaterial,
) {
  const north = new T.Group(),
    south = new T.Group(),
    west = new T.Group()
  west.name = 'Green Place forecourt'
  scene.add(north, south, west)
  greenTransitArt(west, data, road)
  const paper = notice()
  highway(north, paper)
  cityBuses(south, paper)
  taxi(south)
  for (const [kind, x, z, yaw, sign] of [...parked, ...pickups]) {
    const group = new T.Group()
    group.position.set(x, 0, z)
    group.rotation.y = yaw
    const b = new Batch(group)
    const charter = z < -110
    ;(charter ? west : z < 0 ? north : south).add(group)
    b.block(0, 0, 0, 1, 1, 1, 0xffffff, paint, 0, 0, 0, geometry(kind))
    const [width, length] = fleet[kind],
      half = length / 2
    const coach = kind === 'Coach',
      cab = kind === 'Taxi',
      bus = length > 8
    if (bus)
      b.wall(
        0,
        coach ? 3.21 : 2.69,
        half + 0.05,
        2.02,
        0.329,
        0,
        umedaFaceMaterial({ jp: sign, align: 'center' }, 2.02, 0.329, 'jrDark', `Bus dest ${sign}`),
      )
    else if (cab)
      b.wall(
        0,
        1.69,
        0.123,
        0.39,
        0.148,
        0,
        umedaFaceMaterial({ jp: 'TAXI', align: 'center' }, 0.39, 0.148, 'jrExit', 'Taxi roof'),
      )
    if (coach && !charter)
      for (const s of [-1, 1])
        b.wall(
          s * 1.277,
          1.41,
          0.82,
          4.11,
          0.481,
          (Math.PI * s) / 2,
          umedaFaceMaterial(
            { jp: '西日本JRバス', en: 'WEST JAPAN JR BUS', badges: ['JR'], align: 'center' },
            4.11,
            0.481,
            'bus',
            'West Japan JR Bus',
          ),
        )
    for (const side of [-1, 1]) {
      b.block(side * (bus ? 0.854 : width * 0.35), 0.75, half + 0.051, 0.253, 0.121, 0.034, warm, glow)
      b.block(side * (bus ? 0.854 : width * 0.35), 0.75, -half - 0.05, 0.224, 0.124, 0.03, 0xff3121, glow)
    }
    contact(b, 0, 0, 0, bus ? 3.33 : width + 0.53, half * 2 + 1.3)
    b.finish(105)
  }
  return (p: Pos) => {
    west.visible = p.y >= -1 && Math.hypot(p.x + 231, p.z + 135) < 264
    south.visible = p.y >= -1 && Math.hypot(p.x - 27, p.z - 77) < 270
    north.visible = p.y >= -1 && Math.hypot(p.x, p.z + 86) < 250
  }
}
