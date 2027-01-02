import { mixJuice } from '../south/mixJuice.ts'
import { undergroundDetails } from './transferDetails.ts'
import * as T from 'three'
import { tactile } from './metroTactile.ts'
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
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { localPoint, onRamp, rampPoint, type Point, type Pos } from '../../../../core/world.ts'
import { ramps } from '../../layout.ts'
import { wallRuns, type Site } from '../../../../kit/floorplan.ts'
import { gateStripX, interchangeGate } from './interchangeGate.ts'
import {
  eastClosures,
  eastHall,
  jr44,
  m16,
  metroRows,
  stations,
  t20,
  transfers,
  transferShops,
  videoPiers,
  y11,
  type TransferGate,
} from './transferLayout.ts'
import { showcases } from '../interiors/showcases.ts'
import { sanbangaiArcades } from '../east/sanbangaiArcades.ts'
import { umedaFoodHallArt } from '../east/foodHall.ts'
import { HANSHIN_B2_EAST_PORTAL } from '../south/hanshinUpperCore.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const pi = Math.PI,
  ink = 0x272a2e,
  bronze = 0x806547
const origin = { x: 0, z: 0, yaw: 0 }
const translucent = new T.MeshStandardMaterial({ emissive: 0x302b20, roughness: 0.56 })
type Zone = (name: string, site: Site, y: number, distance: number, center?: Point) => T.Group

function stationRim(g: T.Group, s: TransferGate) {
  const b = new Batch(g)
  const plaster = archPlasterMat()
  const { brushedAluminum } = oscRetailPbr()
  const { honedMarble, paintedSteel, tactilePbr } = jrPbr()
  const hs = s.code === 'HS01',
    jr = s.code === 'JR-H44',
    steelwork = s.y === -12
  const w = s.width
  b.block(0, 3.993, -1.12, w + 0.01, 0.11, 12.92, steelwork ? 0x4c4a44 : 0xffffff, steelwork ? paintedSteel : brushedAluminum)
  for (let j = 0; j < 3; j++) {
    const z = 1.75 + j * 1.77
    b.block(0, 3.873, z, w, 0.148, 0.163, steelwork ? ink : 0xffffff, steelwork ? paintedSteel : brushedAluminum)
    if (j === 1) continue
    const n = Math.ceil(w / 3.62)
    for (let i = 0; i < n; i++) {
      const x = w * ((i + 0.5) / n - 0.5)
      b.block(x, 3.794, z, w / n - 0.331, 0.058, 0.111, hs ? warm : 0xfffcf2, glow)
    }
  }
  // Continue the station-specific textured strip to the public turning pad.
  const x = gateStripX(s)
  tactile(b, x, 3.303, x, 5.11)
  b.block(x, 0.032, 5.11, 0.619, 0.028, 0.608, 0xe0ab32, tactilePbr)
  for (let j = -2; j <= 2; j++)
    for (let k = -2; k <= 2; k++)
      b.block(x + 0.101 * k, 0.052, 5.11 + 0.101 * j, 0.048, 0.018, 0.048, 0xffcd41, tactilePbr)
  if (jr) {
    for (const d of [-1, 1]) b.block(0, 0.018, d * 1.27 + 4.79, w, 0.009, 0.097, 0x818587, paintedSteel)
  }
  for (const d of [-1, 1]) {
    const x = (w / 2 - 0.11) * d
    // Bright white large-format ceramic wall panels & brushed stainless corner guards
    b.block(x, 2.023, -3.133, 0.207, 4.043, 8.71, hs ? 0xffffff : 0xf7f7f3, hs ? honedMarble : plaster)
    for (const h of [0.135, 1.2, 3.04]) b.block(x, h, -3.13, 0.23, 0.085, 8.694, steelGray, steel)
    for (const cz of [1.21, -7.46]) {
      b.block(x - d * 0.082, 2.023, cz, 0.054, 4.04, 0.054, 0xcbd0d4, steel)
    }
  }
  b.finish(91)
}

// The horizontal and portrait fixtures differ in the north and central
// passages. Midosuji (M16) and Tanimachi (T20) each run their own local
// Osaka Metro triptych across all 64 public display faces.
function campaign(line: 'm16' | 't20' = 'm16') {
  const texture = canvas(1536, 912, (c) => {
    const rng = random(line === 't20' ? 520 : 502)
    const poster =
      line === 't20'
        ? [
            ['東梅田', 'HIGASHI-UMEDA', '#45206c', '#8e62c4', '#ffe9b8', 'T20'],
            ['大阪城', 'OSAKA CASTLE', '#bb3e2a', '#eeaf75', '#fff0d3', 'T23'],
            ['天王寺', 'TENNOJI', '#56297a', '#9872bf', '#ffe7a5', 'T27'],
          ]
        : [
            ['梅田', 'UMEDA', '#143970', '#469cc9', '#ffeead', 'M16'],
            ['大阪城', 'OSAKA CASTLE', '#bb3e2a', '#eeaf75', '#fff0d3', 'T23'],
            ['天王寺', 'TENNOJI', '#125b60', '#4a9386', '#ffe7a5', 'M23'],
          ]
    for (const [i, [jp, en, back, mid, hi, code]] of poster.entries()) {
      c.save()
      c.translate(i * 512, 0)
      c.beginPath()
      c.rect(0, 0, 512, 912)
      c.clip()
      c.fillStyle = back
      c.fillRect(0, 0, 512, 912)
      c.fillStyle = mid
      c.beginPath()
      c.arc(340, 494, 277, 0, pi * 2)
      c.fill()
      c.fillStyle = hi
      c.beginPath()
      c.arc(386, 368, 71, 0, pi * 2)
      c.fill()
      if (i === 1) {
        for (let n = 0; n < 5; n++) {
          const y = 718 - n * 76,
            w = 296 - 38 * n
          c.fillStyle = hi
          c.fillRect(255 - w / 2, y - 86, w, 74)
          c.fillStyle = back
          c.beginPath()
          c.moveTo(232 - w / 2, y - 76)
          c.lineTo(255, y - 147)
          c.lineTo(278 + w / 2, y - 76)
          c.fill()
          for (let j = -3; j <= 3; j++) c.fillRect(248 + (w * j) / 8, y - 57, 12, 32)
        }
      } else {
        for (let j = 0; j < 9; j++) {
          const w = j === 6 ? 74 : 56,
            h = j === 6 && i === 2 ? 409 : 62 + rng() * 218
          const u = j * 59 - 7
          c.fillStyle = j % 3 ? back : '#132941'
          c.fillRect(u, 726 - h, w, h)
          c.fillStyle = hi
          for (let p = 0; p < 3; p++)
            for (let q = 713; q > 730 - h; q -= 18) if (rng() > 0.49) c.fillRect(u + 7 + p * 15, q, 7, 6)
        }
      }
      for (let k = 0; k < 16; k++) {
        c.strokeStyle = k % 3 ? hi : mid
        c.lineWidth = k % 4 ? 2 : 5
        c.beginPath()
        c.moveTo(-52, 673 + k * 9)
        c.bezierCurveTo(227, 809 + k * 6, 302, 571 + k * 11, 556, 712 + k * 7)
        c.stroke()
      }
      label(c, jp, 33, 108, 111, '#fff6e3', 690, 'left', 448)
      label(c, en, 38, 211, 43, '#fff7de', 600, 'left', 440)
      label(c, 'Osaka Metro', 38, 856, 34, '#f8f8f5', 640)
      label(c, code, 466, 855, 43, '#ffffff', 680, 'right')
      c.restore()
    }
  })
  texture.repeat.x = 1 / 3
  const m = new T.MeshBasicMaterial({ map: texture, color: new T.Color(1.42, 1.41, 1.37) })
  m.name = 'Concourse Vision'
  return m
}

function media(zone: Zone) {
  const m16Display = campaign('m16')
  const t20Display = campaign('t20')
  for (const hall of ['north', 'central', 'tanimachi'] as const) {
    const display = hall === 'tanimachi' ? t20Display : m16Display
    const center: Point = hall === 'north' ? [209, -89] : hall === 'central' ? [177, 26] : [218, 280]
    const g = zone('Concourse screens ' + hall, origin, -6, 121, center)
    const b = new Batch(g)
    for (const p of videoPiers.filter((p) => p.hall === hall)) {
      const { x, z, yaw } = p
      const w = p.inch === 65 ? 1.169 : 0.99
      const size = (p.inch * 0.0254) / Math.hypot(16, 9)
      const height = hall === 'tanimachi' ? 3.65 : 3.668
      b.block(x, height / 2, z, w, height, 0.919, 0x25272d, steel, yaw)
      b.block(x, 0.089, z, w + 0.01, 0.183, 1.02, steelGray, steel, yaw)
      b.block(x, height - 0.03, z, w + 0.067, 0.239, 1.071, ink, steel, yaw)
      for (const d of [-1, 1]) {
        const [u, v] = localPoint(x, z, yaw, 0, 0.497 * d)
        b.block(u, 1.586, v, size * 9 + 0.083, size * 16 + 0.106, 0.046, 0x0c0d11, solid, yaw)
        const [a, c] = localPoint(x, z, yaw, 0, 0.523 * d)
        b.wall(a, 1.586, c, size * 9, size * 16, yaw + (d > 0 ? 0 : pi), display)
        const [U, V] = localPoint(x, z, yaw, (d * w) / 2, 0)
        b.block(U, 1.832, V, 0.023, 3.123, 0.773, hall === 'north' ? 0x515866 : 0x393d45, steel, yaw)
      }
      contact(b, x, 0, z, 2.84, 2.87)
    }
    b.finish(97)
  }
  return (time: number) => {
    const off = (Math.floor(time / 10) % 3) / 3
    m16Display.map!.offset.x = off
    t20Display.map!.offset.x = off
  }
}

function grid(
  g: T.Group,
  site: Site,
  from: number,
  to: number,
  left: number,
  right: number,
  height: number,
  warmLight = false,
) {
  const b = new Batch(g)
  const plaster = archPlasterMat()
  const { brushedAluminum, darkCharcoalFrame } = oscRetailPbr()
  const wide = right - left,
    deep = to - from
  const nx = Math.ceil(wide / 3.24),
    nz = Math.ceil(deep / 3.84),
    sx = wide / nx,
    sz = deep / nz
  const openings = ramps.filter((r) => r.from.y === -6)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const x = left + (i + 0.5) * sx,
        z = from + (j + 0.5) * sz
      const [X, Z] = localPoint(site.x, site.z, site.yaw, x, z)
      if (openings.some((r) => onRamp(r, X, Z, Math.hypot(sx, sz) / 2 + 0.05))) continue
      // Brushed aluminum linear slatted concourse ceiling (strictly >= height - 0.14 to keep exit legends clear)
      b.block(x, height, z, sx - 0.021, 0.125, sz - 0.017, warmLight ? 0xeee8dc : 0xffffff, warmLight ? plaster : brushedAluminum)
      for (const frac of [-0.36, -0.14, 0.14, 0.36]) {
        b.block(x + sx * frac, height - 0.072, z, 0.068, 0.046, sz - 0.01, 0xffffff, brushedAluminum)
      }
      if (i === 0 || i === nx - 1 || i % 2 === 1) {
        b.block(x, height - 0.078, z, 0.24, 0.082, sz - 0.061, 0xffffff, darkCharcoalFrame)
        b.block(x, height - 0.128, z, 0.13, 0.032, sz - 0.15, warmLight ? 0xffe7be : 0xf5fcff, glow)
      } else if ((i + j) % 4 === 1) {
        b.block(x, height - 0.088, z, 1.098, 0.076, 0.591, 0xffffff, brushedAluminum)
        for (let k = -3; k <= 3; k++)
          b.block(x, height - 0.136, z + k * 0.073, 1.029, 0.022, 0.036, 0x4c5557, steel)
      }
    }
  b.finish(111)
}

// This gate and the concourse outside it sit on B2. B1 has two large
// openings here; neither can be roofed like an ordinary shop corridor.
function eastConcourse(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  const plaster = archPlasterMat()
  const { brushedAluminum } = oscRetailPbr()
  const { honedMarble } = jrPbr()
  // Downward-facing (+Y→-Y normal after +pi/2 X rotation) strictly FrontSide ceiling slab
  const ringDown = (vertices: Point[]) => vertices.map(([x, z]) => new T.Vector2(x, z))
  const roof = new T.Shape(ringDown(eastHall))
  const flights = transfers.ramps.filter((r) => r.from.y === -12)
  for (const r of flights) {
    const hole: Point[] = []
    for (const [d, dir] of [
      [-0.21, -1],
      [-0.21, 1],
      [r.length + 0.25, 1],
      [r.length + 0.25, -1],
    ]) {
      const { x, z } = rampPoint(r, d, dir * (r.w + 0.19))
      hole.push([x, z])
    }
    roof.holes.push(new T.Path(ringDown(hole)))
  }
  const surface = new T.ShapeGeometry(roof)
  b.block(0, 4.04, 0, 1, 1, 1, 0xeee8dc, plaster, 0, pi / 2, 0, surface)
  wallRuns(eastHall, (x, z, a, w, i) => {
    const drawWall = (cx: number, cz: number, len: number) => {
      b.block(cx, 2.563, cz, len, 5.198, 0.113, 0xffffff, honedMarble, a)
      for (const h of [0.115, 0.22, 3.4]) b.block(cx, h, cz, len + 0.019, 0.081, 0.159, 0x645b4e, steel, a)
      for (let k = 2; k < 35; k++)
        fine.block(cx, 0.152 + k * 0.102, cz, len - 0.008, 0.014, 0.142, 0x574e41, steel, a)
    }
    if (i === 3) {
      // Open portal at x in [HANSHIN_B2_EAST_PORTAL.x0, x1] on eastHall south boundary (z=178.81)
      // connecting directly to Hanshin Bar Yokocho B2F Gate ① without blocking transit.
      const xMin = Math.min(eastHall[3][0], eastHall[4][0])
      const xMax = Math.max(eastHall[3][0], eastHall[4][0])
      const p0 = HANSHIN_B2_EAST_PORTAL.x0
      const p1 = HANSHIN_B2_EAST_PORTAL.x1
      drawWall((xMin + p0) / 2, z, p0 - xMin)
      drawWall((p1 + xMax) / 2, z, xMax - p1)
      // Header transom & stainless jamb corner guards sealing into ceiling at y = 4.04
      b.block((p0 + p1) / 2, 4.36, z, p1 - p0, 1.6, 0.113, 0xffffff, honedMarble, a)
      b.block((p0 + p1) / 2, 3.56, z, p1 - p0 + 0.04, 0.088, 0.165, 0x645b4e, steel, a)
      for (const px of [p0, p1]) b.block(px, 1.78, z, 0.07, 3.56, 0.16, 0xc8ced2, steel)
      return
    }
    drawWall(x, z, w)
  })
  for (let x = 119; x < 170; x += 2.05)
    for (let z = 130.6; z < 179; z += 2.11) {
      if (x > 156 && z < 141.4 && (x - 156) * 0.89 > z - 130.45) continue
      if (flights.some((r) => onRamp(r, x, z, 1.27))) continue
      b.block(x, 3.922, z - 0.99, 2.063, 0.163, 0.107, ink, steel)
      b.block(x - 0.954, 3.922, z, 0.107, 0.163, 2.127, ink, steel)
      if (x % 4.1 < 2.05)
        for (const d of [-1, 1]) b.block(x + d * 0.132, 3.899, z, 0.118, 0.069, 1.928, 0xfff2db, glow)
    }
  // Watertight 4-sided well collars sealing BOTH sides AND both escalator end headers cleanly to B1 floor
  for (const r of flights) {
    const yaw = Math.atan2(r.dx, r.dz)
    addWellCollar(b, {
      x0: -r.w,
      x1: r.w,
      z0: -0.21,
      z1: r.length + 0.25,
      yLo: 3.92,
      yHi: 5.995,
      outset: 0.19,
      thickness: 0.12,
      wallColor: 0xf4f0e8,
      trimColor: 0xffffff,
      wallMaterial: plaster,
      trimMaterial: brushedAluminum,
      origin: { x: r.from.x, z: r.from.z, yaw },
    })
  }
  for (const d of [-1, 1]) {
    const u = 144.16 + (d > 0 ? 6.69 : 0),
      v = d < 0 ? 156.69 : 160.02
    const face = {
      jp: '阪神電車  大阪梅田駅  東口',
      en: 'HANSHIN RAILWAY  Osaka-Umeda Station  East Gate',
      badges: ['HS'] as const,
      icons: ['train'] as const,
      align: 'center' as const,
    }
    umedaHangingSign(b, {
      x: u,
      y: 3.03,
      z: v,
      rot: 0,
      w: 6.13,
      h: 0.904,
      ceilingY: 3.96,
      theme: 'hanshin',
      front: face,
      back: face,
    })
  }
  tactile(b, 127.81, 134, 127.81, 173.33)
  tactile(b, 127.81, 158.41, 150.85, 158.41)
  for (const r of flights) tactile(b, r.from.x, 158.41, r.from.x, r.from.z - r.dz * 0.81)
  b.finish()
  fine.finish(71)
}

function midosuji(zone: Zone) {
  const north = zone('M16 north concourse', m16, -6, 121, [209, -88])
  const central = zone('M16 central concourse', m16, -6, 115)
  const east = zone('ekimo arcade', m16, -6, 141, [179, 85])
  grid(north, m16, -128.84, -111.11, -31.26, 27.71, 3.738)
  grid(central, m16, -8.44, 8.39, -26, 23, 3.676)
  grid(east, m16, 8.41, 99.92, 10.81, 22.6, 3.771)
  grid(east, m16, 96.5, 116.72, -16.55, 10.5, 3.82)
  const b = new Batch(north)
  for (let i = -5; i <= 5; i++) {
    const x = i * 4.632
    b.block(x, 3.433, -120.214, 0.798, 0.364, 1.261, 0x514438, steel)
    b.block(x, 3.367, -120.214, 0.725, 0.288, 1.279, 0xffedca, glow)
    b.block(x, 3.249, -120.214, 0.813, 0.04, 1.339, 0x524737, steel)
    b.block(x, 3.21, -120.214, 0.727, 0.052, 1.19, 0xffedca, glow)
    b.block(x, 3.204, -120.214, 0.063, 0.098, 1.29, bronze, steel)
  }
  const plaster = archPlasterMat()
  for (const d of [-1, 1]) {
    b.block(0, 3.563, -120.17 + 5.979 * d, 55.51, 0.25, 0.91, 0xd8d3c8, plaster)
    b.block(0, 3.471, -120.17 + 5.54 * d, 55.51, 0.073, 0.146, 0xffe4bd, glow)
  }
  tactile(b, -29, -118.11, 25.29, -118.11)
  b.finish()
  const c = new Batch(central)
  for (const d of [-1, 1]) {
    tactile(c, -22, d * 3.96, 18, d * 3.96)
    c.block(0, 3.454, d * 5.863, 45, 0.134, 0.477, 0x595c5d, steel)
    c.block(0, 3.382, d * 5.86, 45, 0.042, 0.356, 0xfff3df, glow)
  }
  c.finish(94)
  const e = new Batch(east),
    yaw = -pi / 2 + 0.07
  for (const z of [14.5, 93.5]) {
    const x = 14.78 + (z - 14.5) * 0.069
    umedaHangingSign(e, {
      x,
      y: 2.967,
      z,
      rot: 0,
      w: 3.96,
      h: 0.772,
      ceilingY: 3.77,
      theme: 'osc',
      front: { jp: 'ekimo 梅田', en: 'ekimo UMEDA', align: 'center' },
      back: { jp: 'ekimo 梅田', en: 'ekimo UMEDA', align: 'center' },
    })
  }
  const rib = localPoint(23.92, 55.56, yaw, 0, 1.187)
  e.block(rib[0], 3.793, rib[1], 89.32, 0.194, 2.42, 0xf4dfc8, translucent, yaw)
  for (const k of [-1, 1]) {
    const [u, v] = localPoint(...rib, yaw, 0, k * 1.089)
    e.block(u, 3.671, v, 89.22, 0.054, 0.097, 0xffe6b4, glow, yaw)
  }
  tactile(e, 13.86, 6.15, 19.89, 101.18)
  e.finish(107)
}

function tanimachi(zone: Zone) {
  const hall = zone('T20 public passage', t20, -6, 179, [210, 313])
  grid(hall, t20, -118.3, 46.53, -8.65, 8.65, 4.047)
  // Cover the widened north-west approach bay seamlessly with matching ribbed ceiling & LEDs.
  grid(hall, t20, -124.0, -96.0, -12.3, -8.65, 4.047)
  const b = new Batch(hall)
  // Illuminated rails drift with the shallow bend at the north end.
  for (let i = 0; i < 14; i++) {
    const z = -115.36 + i * 5.58,
      x = Math.max(0, -z - 91.5) * 0.099
    b.block(x, 3.782, z, 1.73, 0.436, 5.6, 0x34373d, steel)
    for (const d of [-1, 1]) {
      b.block(x + d * 0.771, 3.53, z, 0.071, 0.055, 5.58, 0xffe6b4, glow)
      b.block(x + 3.395 * d, 0.031, z, 0.114, 0.012, 5.573, 0x6e475f)
    }
  }
  for (const { v: z, number } of eastClosures) {
    const shut = umedaFaceMaterial(
      {
        jp: number + '号出入口 閉鎖中',
        en: 'Exit ' + number + ' closed',
        exitCode: String(number),
        icons: ['noEntry'],
      },
      3.32,
      0.69,
      'alert',
      `T20 closed exit ${number}`,
    )
    b.block(8.31, 1.742, z, 0.179, 3.56, 4.58, 0xbbbbb5, steel)
    for (let j = 0; j < 15; j++)
      b.block(8.196, 1.725, z - 2.15 + j * 0.301, 0.047, 3.404, 0.018, 0x717679, steel)
    b.wall(8.15, 1.761, z, 3.32, 0.69, -pi / 2, shut)
  }
  tactile(b, -4.61, -113, -4.61, 41)
  b.finish(146)
}

function yotsubashi(zone: Zone) {
  const hall = zone('Y11 public passage', y11, -6, 181)
  grid(hall, y11, -84.74, 92.87, -9.04, 8.79, 4.126)
  const b = new Batch(hall)
  for (let i = 0; i < 32; i++) {
    const z = -79.4 + i * 5.32
    b.block(0, 3.909, z, 17.24, 0.217, 0.462, 0xbbbbb3, steel)
    for (const d of [-1, 1]) b.block(0, 3.773, z + d * 0.079, 16.87, 0.049, 0.105, 0xfff9f3, glow)
  }
  tactile(b, -3.89, -81.1, -3.89, 82)
  b.finish(132)
  const jr = zone('JR Tozai public passage', jr44, -6, 148)
  grid(jr, jr44, -14.8, -6.2, -90, 91, 3.683)
  for (const d of [-1, 1]) grid(jr, jr44, -6, 14, d > 0 ? 63 : -91, d > 0 ? 93 : -63, 3.73, true)
  const ledge = new Batch(jr)
  const plaster = archPlasterMat()
  tactile(ledge, -80.19, -10.68, 79.02, -10.68)
  for (const d of [-1, 1]) {
    tactile(ledge, d * 72, -10.68, d * 72, 1.36)
    ledge.block(0, 3.56, -10.59 + 3.72 * d, 162, 0.218, 0.53, 0xdcd8ce, plaster)
    ledge.block(0, 3.43, -10.59 + 3.72 * d, 162, 0.047, 0.173, 0xffdda4, glow)
  }
  ledge.finish(138)
}

function transferStairCollars(zone: Zone) {
  const plaster = archPlasterMat()
  const { brushedAluminum } = oscRetailPbr()
  const north = new Batch(zone('Metro M16 stair collars', origin, -6, 135, [136, -70]))
  const south = new Batch(zone('Metro T20/Y11/JR stair collars', origin, -6, 260, [-50, 380]))
  for (const r of transfers.ramps) {
    if (r.from.y !== -6 || r.to.y !== 0) continue
    const isNorth = r.from.z < 100
    const b = isNorth ? north : south
    const yaw = Math.atan2(r.dx, r.dz)
    const yLo = isNorth || r.from.z > 425 ? 3.68 : 4.04
    addWellCollar(b, {
      x0: -(r.w + 0.1),
      x1: r.w + 0.1,
      z0: -0.72,
      z1: r.length + 0.32,
      yLo,
      yHi: 5.995,
      outset: 0.02,
      thickness: 0.16,
      wallColor: 0xf6f6f2,
      trimColor: 0xffffff,
      wallMaterial: plaster,
      trimMaterial: brushedAluminum,
      origin: { x: r.from.x, z: r.from.z, yaw },
    })
    const spanW = 2 * (r.w + 0.13)
    const [nx, nz] = localPoint(r.from.x, r.from.z, yaw, 0, -0.4)
    b.block(nx, 5.955, nz, spanW, 0.05, 0.68, 0xf2f0eb, plaster, yaw)
    const [sx, sz] = localPoint(r.from.x, r.from.z, yaw, 0, r.length + 0.2)
    b.block(sx, 5.955, sz, spanW, 0.05, 0.28, 0xf2f0eb, plaster, yaw)
  }
  north.finish(125)
  south.finish(145)
}

export function transferArt(scene: T.Scene) {
  const groups: { g: T.Group; x: number; z: number; y: number; r: number }[] = []
  const zone: Zone = (name, site, y, r, [x, z] = [site.x, site.z]) => {
    const g = new T.Group()
    g.name = name
    g.position.set(site.x, y, site.z)
    g.rotation.y = site.yaw
    groups.push({ g, x, z, y, r })
    scene.add(g)
    return g
  }
  for (const s of stations) {
    const bank = zone(s.code + ' ' + s.exit, s, s.y, 94)
    interchangeGate(bank, s)
    stationRim(bank, s)
  }
  const screens = media(zone)
  const east = zone('Hanshin B2', origin, -12, 108, [140, 155])
  eastConcourse(east)
  midosuji(zone)
  tanimachi(zone)
  yotsubashi(zone)
  transferStairCollars(zone)
  const retail = showcases(scene, [...metroRows, ...transferShops], 'Metro')
  const details = undergroundDetails(scene)
  const juice = mixJuice(scene)
  const passage = sanbangaiArcades(scene)
  const foodHall = umedaFoodHallArt(scene)
  return (time: number, p: Pos) => {
    for (const { g, x, z, y, r } of groups)
      g.visible = p.y < -0.67 && Math.abs(p.y - y) < 6.07 && Math.hypot(x - p.x, z - p.z) < r
    if (p.y < 0) screens(time)
    details(p)
    juice(p)
    retail(p)
    passage(p)
    foodHall(p)
  }
}
