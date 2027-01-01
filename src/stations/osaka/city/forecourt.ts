import * as T from 'three'
import { jrPbr } from '../station/jrPbrPalette.ts'
import {
  Batch,
  canvas,
  contact,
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
import { Shop } from '../districts/interiors/interiorArt.ts'
import { pickups } from '../districts/umekita/greenTransitLayout.ts'
import { greenTransitArt } from '../districts/umekita/greenTransit.ts'
import { cityBoard } from '../signage/cityBusBoards.ts'
import type { UrbanData } from '../../../kit/city/types.ts'
import { cityIsland, cityKiosk, cityShelters, jrBays, parked, taxiShelter, terminalSouthZ } from './forecourtLayout.ts'
import { lightPool, rotaryIsland } from './forecourtGarden.ts'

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
function highway(g: T.Group) {
  const b = new Batch(g)
  const sheet = new T.MeshStandardMaterial({
    metalness: 0.28, roughness: 0.45,
    map: canvas(384, 512, c => {
      c.fillStyle = '#efefeb'
      c.fillRect(0, 0, 384, 512)
      for (let v = 0; v < 512; v += 8) {
        c.fillStyle = v % 128 ? '#c4c6c4' : '#8a8c8a'
        c.fillRect(0, v, 384, 1.4)
        c.fillStyle = '#ffffff'
        c.fillRect(0, v + 2, 384, 1)
      }
    }),
  })
  // Step down from the flat underside of the 2F mall to the ribbed
  // metal canopy. The last return closes onto the 4.004 m LUCUA lid.
  const south = terminalSouthZ, north = -103.55, depth = south - north
  const width = 240 / 64, mid = (south + north) / 2
  b.block(0, 5.72, mid, 240, 0.19, depth, 0x484d50)
  for (let i = 0; i < 64; i++) {
    const x = -120 + width * i
    for (let j = 0; j < 4; j++)
      b.block(x + width / 2, 5.592, north + (j + 0.5) * depth / 4,
        width - 0.16, 0.12, depth / 4 - 0.018, 0xf3f4f2, sheet)
    b.block(x, 5.555, mid, 0.239, 0.16, depth, 0x33383c, steel)
    b.block(x + 0.112, 5.48, mid, 0.026, 0.048, depth, steelGray, steel)
    for (const z of [-100.5, -94.6, -88.7, -84.64]) {
      for (const side of [-1, 1]) {
        const v = z + side * 0.224
        b.pipe(x, 5.447, v, x, 5.481, v, 0.216, 0x747679, steel)
        b.pipe(x, 5.432, v, x, 5.453, v, 0.17, 0xfff7e9, glow)
      }
    }
  }
  for (const z of [south - 0.25, north + 0.26]) {
    b.block(0, 5.448, z, 240, 0.16, 0.49, 0x55595b, steel)
    b.block(0, 5.361, z, 239.96, 0.022, 0.108, warm, glow)
  }
  b.block(62.7, 4.781, south + 0.024, 92.68, 1.566, 0.12, 0xb9b5ac, sheet)
  b.block(62.7, 4.023, south - 0.087, 92.64, 0.064, 0.184, 0x414449, steel)
  b.block(62.7, 4.021, south - 0.187, 92.55, 0.027, 0.023, warm, glow)

  // Architectural flat canopy roof over the 1F JR Highway Bus Terminal east bays
  // (bays 8–10, x ∈ [41.15, 120.0], z ∈ [-103.55, -87.65]), viewed across the 2F
  // glass balustrade of the LUCUA East North Connecting Walkway. Every layer clears
  // both the 5.72 backing slab (top 5.815) and the 2F deck (y = 6.00) cleanly.
  const roofX0 = 41.15,
    roofX1 = 120.0,
    roofZ0 = -103.55,
    roofZ1 = -87.65
  const roofW = roofX1 - roofX0,
    roofCx = (roofX0 + roofX1) / 2
  const roofD = roofZ1 - roofZ0,
    roofCz = (roofZ0 + roofZ1) / 2
  b.block(roofCx, 5.845, roofCz, roofW, 0.03, roofD, 0x8b9094, solid)
  for (let rx = roofX0 + 1.2; rx <= roofX1 - 0.8; rx += 2.4) {
    b.block(rx, 5.882, -95.8, 0.065, 0.044, 15.0, 0xb3b8bc, steel)
  }
  // South storm-drainage gravel/gutter strip along z = -87.95 with recessed drain grates.
  b.block(roofCx, 5.87, -87.95, roofW - 0.3, 0.02, 0.56, 0x4f5357, solid)
  b.block(roofCx, 5.885, -88.26, roofW - 0.3, 0.05, 0.06, 0x7b8085, steel)
  for (let dx = 48; dx <= 118; dx += 12) {
    b.block(dx, 5.884, -87.95, 0.52, 0.008, 0.34, 0x2c3034, steel)
  }
  // Neat east-west maintenance walkway grating stripe resting above the standing seams.
  b.block(roofCx, 5.92, roofCz, roofW - 1.2, 0.024, 0.86, 0x777d82, steel)
  for (const s of [-1, 1]) {
    b.block(roofCx, 5.936, roofCz + s * 0.446, roofW - 1.2, 0.044, 0.032, 0x9ca2a6, steel)
  }
  // Perimeter dark-grey steel coping parapet along north (z = -103.55) & east (x = 120.0)
  // plus west edge flashing curb tucked cleanly outside the 2F deck edge.
  b.block(roofCx + 0.06, 5.92, roofZ0 - 0.12, roofW + 0.12, 0.4, 0.24, 0x3a3f44, steel)
  b.block(roofCx + 0.06, 6.135, roofZ0 - 0.12, roofW + 0.16, 0.03, 0.28, 0x5c6167, steel)
  b.block(roofX1 + 0.12, 5.92, roofCz, 0.24, 0.4, roofD, 0x3a3f44, steel)
  b.block(roofX1 + 0.12, 6.135, roofCz + 0.01, 0.28, 0.03, roofD - 0.02, 0x5c6167, steel)
  b.block(roofX0 + 0.08, 5.93, roofCz, 0.14, 0.14, roofD - 0.1, 0x5c6167, steel)

  b.block(0, -0.061, -96.5, 244, 0.088, 11.25, 0x4d4e53)
  const white = 0xfaf9eb
  for (const { x } of jrBays) {
    b.block(x - 1.67, -0.009, -94, 0.25, 0.015, 4.24, white)
    b.block(x + 4.82, -0.009, -96.04, 12.7, 0.015, 0.16, white)
    for (let k = 0; k < 4; k++) b.block(x + k * 3.15, -0.009, -100.94, 1.62, 0.015, 0.118, white)
    b.block(x + 4, -0.009, -98.64, 3.28, 0.015, 0.26, white)
    for (const side of [-1, 1])
      b.block(x + 2.24, -0.008, -98.64 + side * 0.378, 1.68, 0.016, 0.25, white, solid, -side * 0.51)
    b.block(x, 0.018, -90.45, 2.24, 0.026, 0.392, 0xe9e734, jrPbr().tactilePbr)
    for (let k = -5; k <= 5; k++)
      b.block(x + k * 0.196, 0.039, -90.45, 0.084, 0.017, 0.35, 0xffff46, jrPbr().tactilePbr)
  }
  // The hatch islands stop short of both zebra crossings and the parked coaches.
  for (const x of [-31.4, 62.4]) {
    for (const side of [-1, 1])
      b.block(x + 4.43, -0.009, -94.57 + side * 0.75, 9.04, 0.016, 0.14, white, solid, side * 0.168)
    for (let j = 1; j < 7; j++)
      b.block(x + 1.23 * j, -0.008, -94.57, 0.265, 0.015, j * 0.456, white, solid, 0.496)
  }
  b.finish(165)
}
function shelter(q: Shop, s: typeof cityShelters[number]) {
  const { canopy: { x, z, length }, width, height: h, center, span, screen, seatX, tactile } = s
  const dark = 0x344647, green = 0x176354, front = x - width / 2
  q.block(x, h, z, width, 0.096, length, 0xd6d5cc, steel)
  q.block(front + 0.049, h - 0.02, z, 0.098, 0.133, length - 0.01, green, steel)
  q.block(front + 0.054, h - 0.083, z, 0.082, 0.02, length - 0.043, warm, glow)
  for (let i = 1; i <= 4; i++)
    q.block(front + i * width / 5, h - 0.057, z, 0.037, 0.031, length - 0.18, steelGray, steel)
  q.block(screen - 0.284, h - 0.078, z, 0.116, 0.026, length - 0.29, warm, glow)
  for (const sign of [-1, 1]) {
    const v = center + sign * (span / 2 - 0.061)
    q.block(screen, h / 2, v, 0.133, h, 0.122, dark, steel)
    q.block(x, h - 0.064, v, width - 0.18, 0.048, 0.109, steelGray, steel)
    q.pipe(screen, h - 0.62, v, screen - 0.82, h - 0.078, v, 0.069, dark, steel)
    q.block(x, h - 0.035, z + sign * (length / 2 - 0.038), width - 0.04, 0.12, 0.077, dark, steel)
  }
  for (let j = -2; j <= 2; j++) {
    const v = z + j * length / 5
    q.round(front + 0.51, h - 0.05, v, 0.224, 0.032, dark, steel)
    q.round(front + 0.51, h - 0.069, v, 0.169, 0.017, 0xffe4b1, glow)
  }
  lightPool(q, front + 0.84, 0.021, center, 3.54)
  q.block(screen, h / 2, center, 0.049, h - 0.19, span - 0.16, 0xadd5da, glass)
  q.block(screen, 0.104, center, 0.108, 0.164, span - 0.16, steelGray, steel)
  for (const y of [1.096, 1.188, 2.77])
    q.block(screen, y, center, 0.056, y < 1.15 ? 0.064 : 0.026, span - 0.24, 0xdae7de)

  q.block(seatX, 0.314, center, 0.19, 0.12, span - 0.53, dark, steel)
  for (const v of s.pads) {
    q.block(seatX, 0.41, v, 0.57, 0.12, s.pitch - 0.034, 0x698c88)
    q.block(seatX + 0.245, 0.716, v, 0.081, 0.51, s.pitch - 0.034, 0x63807e)
    q.block(seatX, 0.174, v, 0.32, 0.349, 0.091, steelGray, steel)
  }
  contact(q, seatX, 0, center, 1.42, span + 0.49)
  q.block(tactile, 0.026, 0, 0.36, 0.032, 2.7, 0xe3d124, jrPbr().tactilePbr)
  for (let i = -13; i <= 13; i++)
    q.block(tactile, 0.048, i * 0.098, 0.294, 0.016, 0.042, 0xffff3d, jrPbr().tactilePbr)
}

function cityBuses(g: T.Group, table: T.Material) {
  const b = new Shop(g)
  const disk = new T.CylinderGeometry(1, 1, 1, 70)
  b.block(cityIsland.x, -0.101, cityIsland.z, 38.1, 0.085, 31.4, 0x46474c, solid, 0, 0, 0, disk)
  rotaryIsland(g, b)
  cityBoard(b, cityKiosk.x, 0, cityKiosk.z, cityKiosk.width, cityKiosk.height)
  for (let i = 0; i < 44; i++) {
    const t = (i * Math.PI) / 22
    const x = cityIsland.x + 22 * Math.cos(t),
      z = cityIsland.z + 16.56 * Math.sin(t)
    b.block(x, -0.031, z, 0.121, 0.04, 1.5, 0xf5df89, solid, -t)
  }
  for (const s of cityShelters) {
    const { bay } = s, q = b.at(bay)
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
    q.pipe(1.47, -0.08, 2.3, 1.47, s.height - 0.04, 2.3, 0.139, 0x676a68, steel)
    q.block(1.47, 1.47, 2.31, 0.169, 1.45, 0.969, 0x58836a)
    q.wall(1.56, 1.47, 2.31, 0.927, 1.37, Math.PI / 2, table)
    q.block(1.47, 2.968, 1.17, 0.131, 0.94, 3.78, 0x3b4142, steel)
    for (const side of [-1, 1])
      q.wall(1.47 + side * 0.081, 2.97, 1.17, 3.66, 0.83, (side * Math.PI) / 2, info)
    shelter(q, s)
  }
  b.finish()
}
function taxi(g: T.Group) {
  const b = new Batch(g)
  const { x: center, z, pitch, glassZ, depth, height } = taxiShelter
  const { paintedSteel, perforatedMetal, flamedGranite } = jrPbr()
  // Keep fallback rotary asphalt 4 mm below roadside tarmac (-0.064) and color-matched
  // so no dark trapezoidal seam ever pokes above the roadway.
  b.block(-93, -0.108, 83, 34, 0.08, 38, 0x666971)
  const canopyY = 3.29
  for (let i = -3; i <= 3; i++) {
    const x = center + i * pitch
    // Sleek dark-framed satin aluminum taxi canopy integrated cleanly with the 4.05 m station soffit
    // (solid architectural roof matching real Osaka Station & preventing camera boom pass-through).
    b.block(x, canopyY, z, pitch - 0.01, 0.11, depth - 0.06, 0xd8dad6, paintedSteel)
    for (const fz of [z - depth / 2 + 0.06, z + 0.14, z + depth / 2 - 0.06]) {
      b.block(x, canopyY, fz, pitch - 0.006, 0.125, 0.12, 0x353a3f, steel)
    }
    b.block(x - pitch / 2, canopyY, z, 0.095, 0.115, depth, 0x3d4349, steel)
    // Slender vertical hanger struts tying the north canopy beam cleanly into the 4.05 m soffit.
    b.block(x - pitch / 2, 3.7, z - depth / 2 + 0.08, 0.068, 0.7, 0.068, 0x3e444a, steel)
    b.block(x, canopyY - 0.08, z + 1.15, pitch - 0.36, 0.036, 0.11, warm, glow)
    if (i === 3) {
      b.block(x + pitch / 2, canopyY, z, 0.095, 0.115, depth, 0x3d4349, steel)
      b.block(x + pitch / 2, 3.7, z - depth / 2 + 0.08, 0.068, 0.7, 0.068, 0x3e444a, steel)
      continue
    }
    const postX = x + pitch / 2 - 0.08
    b.block(postX, 1.65, glassZ, 0.12, 3.3, 0.14, 0x3a4046, steel)
    if (i <= 0) {
      // Behind H-1..H-12 coin lockers: real horizontal louvered grey metal screen + warm stone piers
      // with frosted transom glass above (locker_h_sakura.jpg).
      b.block(x, 0.13, glassZ, pitch - 0.16, 0.26, 0.14, 0x52504c, flamedGranite)
      b.block(x, 1.38, glassZ, pitch - 0.16, 2.24, 0.09, 0x9fa3a1, perforatedMetal)
      for (let sy = 0.42; sy <= 2.38; sy += 0.24) {
        b.block(x, sy, glassZ - 0.052, pitch - 0.22, 0.022, 0.022, 0x6f7477, steel)
      }
      b.block(x, 2.52, glassZ, pitch - 0.14, 0.085, 0.13, 0x3a4046, steel)
      b.block(x, 2.9, glassZ, pitch - 0.16, 0.68, 0.05, 0x97bac7, glass)
    } else {
      // Behind G-1..G-2 & taxi waiting benches: clear windbreak glazing + low exterior greenery planter
      // matching locker_g_sakura.jpg.
      b.block(x, 1.4, glassZ, pitch - 0.15, 2.8, 0.06, 0x76aabb, glass)
      for (const y of [1.3, 1.43]) b.block(x, y, glassZ - 0.01, pitch - 0.17, 0.046, 0.08, ivory, steel)
      if (i === 1) {
        b.block(x, 0.24, glassZ + 0.38, pitch - 0.32, 0.48, 0.52, 0x56544f, flamedGranite)
        b.block(x, 0.49, glassZ + 0.38, pitch - 0.44, 0.04, 0.42, 0x3a3228)
        for (let k = -2; k <= 2; k++) {
          const sx = x + k * 0.84
          b.block(sx, 0.72 + (k % 2 ? 0.06 : 0), glassZ + 0.38, 0.68, 0.44 + (k % 2 ? 0.09 : 0), 0.38,
            k % 2 ? 0x395b37 : 0x466d3e)
        }
      }
    }
    // Crisp taxi boarding bay pavement markings along the pickup lane
    b.block(x, -0.055, 66.7, 4.48, 0.016, 0.13, ivory)
    b.block(x + pitch / 2 - 0.08, -0.055, 67.35, 0.13, 0.016, 1.4, ivory)
  }
  b.block(-86.5, 2.86, z - 0.04, 4.86, 0.74, 0.09, 0x22272c, steel)
  b.wall(
    -86.5,
    2.86,
    z - 0.09,
    4.8,
    0.68,
    Math.PI,
    umedaFaceMaterial(
      { jp: 'タクシーのりば', en: 'Taxi Stand', badges: ['TAXI'], icons: ['taxi'] },
      4.8,
      0.68,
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
  south.name = 'City Bus and taxi forecourt'
  scene.add(north, south, west)
  greenTransitArt(west, data, road)
  const paper = notice()
  highway(north)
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
