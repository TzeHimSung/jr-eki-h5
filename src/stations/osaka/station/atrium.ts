import { windLanding } from '../districts/west/inogateLayout.ts'
import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glass,
  glow,
  label,
  moduleCanvas,
  railing,
  random,
  steel,
  steelGray,
  warm,
} from '../../../core/art.ts'
import { beltCenter, rampPoint } from '../../../core/world.ts'
import { areas, atriumFlights, fixtures } from '../layout.ts'
import { atriumWell } from './skyCorridorLayout.ts'
import { atriumStorefronts } from './midoSouthDetailsLayout.ts'
import { LUCUA_NORTH_DECK_BOUNDS } from '../districts/north/lucuaNorthDeckLayout.ts'

import { flightX as longFlightX } from '../districts/north/northRoofLayout.ts'
import { atriumLift, atriumLiftZ } from '../lifts/atriumLiftLayout.ts'
import { atriumGear, atriumSuspension, panoramicCowls } from '../lifts/atriumLiftArt.ts'
import { galleryWall } from './atriumGallery.ts'
import { ovalSoffit, ribbedMetal, upperCrossing } from './atriumLining.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { JR, SIGN_THEMES, drawArrow, drawFloorCircle, drawOperatorBadge, signMaterial } from '../signage/index.ts'
const pi = Math.PI
const ivory = 0xf1e9db,
  aluminum = 0xc9ced0,
  bronze = 0x423c39
const { honedMarble: stone, architecturalWood, paintedSteel } = jrPbr()
const grille = ribbedMetal('Atrium lift grille', ['#947860', '#ac9077', '#947860'], 8)
grille.map!.repeat.y = 19
const landing = areas.find((a) => a.style === 'bridge' && a.z0 === -70)!
const apron = fixtures.find((f) => f.y === 6 && f.z0 < -82.4 && f.z1 > -82.4 && f.x1 - f.x0 > 16)!
const mid = (apron.x0 + apron.x1) / 2

export const lightClock = { x: mid, y: landing.y - 0.756, z: landing.z0 - 0.73 }

export function lettering(title: string, subtitle = '', color = '#fff7e9') {
  const map = canvas(1280, 256, (c) => {
    label(c, title, 640, subtitle ? 92 : 128, subtitle ? 141 : 181, color, 500, 'center', 1210)
    if (subtitle) label(c, subtitle, 640, 211, 48, '#f3cb8a', 500, 'center', 1190)
  })
  return new T.MeshBasicMaterial({
    map,
    alphaTest: 0.25,
    toneMapped: false,
    color: new T.Color(1.6, 1.6, 1.6),
  })
}

// Original clock-tower illustration, with the pale winter palette seen
// from the north approach. This is media on the screens, not a new landmark.
function winterFrame(c: CanvasRenderingContext2D) {
  c.save()
  c.translate(0, 1440)
  const rng = random(256)
  const sky = c.createLinearGradient(0, 0, 0, 720)
  sky.addColorStop(0, '#889edc')
  sky.addColorStop(0.6, '#d4cde9')
  sky.addColorStop(1, '#f7decd')
  c.fillStyle = sky
  c.fillRect(0, 0, 1280, 720)
  for (let layer = 0; layer < 3; layer++) {
    c.fillStyle = ['#9c99bc', '#716382', '#433958'][layer]
    for (let x = -50; x < 1340; x += 23 + 64 * rng()) {
      const y = 314 + layer * 107 + 173 * rng()
      for (let i = 0; i < 5; i++) {
        const r = i * 14 + 24
        c.beginPath()
        c.moveTo(x, y + i * 48)
        c.lineTo(x + r, y + i * 48 + 107)
        c.lineTo(x - r, y + i * 48 + 107)
        c.fill()
      }
    }
  }
  c.translate(640, 370)
  c.fillStyle = '#382639'
  c.fillRect(-148, -108, 296, 456)
  c.fillRect(-5, -295, 10, 126)
  for (const [u, v] of [
    [-172, -25],
    [141, 17],
    [218, 9],
  ]) {
    const d = 152 + v
    c.beginPath()
    c.moveTo(0, u - d)
    c.lineTo(d + 69, u + 97)
    c.lineTo(-d - 69, u + 97)
    c.closePath()
    c.fill()
    c.strokeStyle = '#ecd7d9'
    c.lineWidth = 10
    c.stroke()
  }
  for (const [r, tone] of [
    [123, '#b38275'],
    [115, '#4e3645'],
    [105, '#281f34'],
  ] as const) {
    c.fillStyle = tone
    c.beginPath()
    c.arc(0, 0, r, 0, 2 * pi)
    c.fill()
  }
  c.fillStyle = '#ffe0aa'
  for (let i = 0; i < 12; i++) {
    c.rotate(pi / 6)
    c.fillRect(-4, -100, 8, 18)
  }
  c.rotate(-pi / 3)
  c.fillRect(-5, -64, 10, 76)
  c.rotate((2 * pi) / 3)
  c.fillRect(-4, -90, 8, 106)
  c.rotate(-pi / 3)
  for (let i = -2; i <= 2; i++) {
    c.fillRect(i * 52 - 16, 264, 32, 61)
    c.fillRect(i * 52 - 14, 147, 28, 58)
  }
  for (let i = 0; i < 660; i++) {
    c.fillStyle = i % 4 ? '#fffcf4b7' : '#ffeed875'
    c.beginPath()
    c.arc(1280 * rng() - 640, 720 * rng() - 370, 1 + rng() * 3, 0, 2 * pi)
    c.fill()
  }
  c.restore()
}

// Both O-Vision panels share the same three frames, uploaded only once.
function stationFeed() {
  const map = canvas(1280, 2160, (c) => {
    const rng = random(8842)
    const sky = c.createLinearGradient(0, 0, 0, 720)
    for (const [i, tone] of ['#101d46', '#234b98', '#f1a270', '#0b213e'].entries())
      sky.addColorStop(i / 3, tone)
    c.fillStyle = sky
    c.fillRect(0, 0, 1280, 720)
    for (let x = 0; x < 1280;) {
      const w = 31 + rng() * 89,
        y = 275 + rng() * 192 - (x > 1020 ? 162 : 0)
      c.fillStyle = rng() < 0.5 ? '#14375c' : '#202947'
      c.fillRect(x, y, w, 720 - y)
      for (let v = y + 11; v < 680; v += 15)
        for (let u = x + 8; u < x + w - 8; u += 12) {
          if (rng() < 0.38) continue
          c.fillStyle = rng() < 0.5 ? '#ffe1a3' : '#a4d8f8'
          c.fillRect(u, v, 8, 6)
        }
      x += w + 2
    }
    const hall = c.createLinearGradient(0, 370, 0, 706)
    hall.addColorStop(0, '#ffdaa0')
    hall.addColorStop(0.42, '#ef9c3c')
    hall.addColorStop(1, '#994a34')
    c.save()
    c.transform(1, -0.304, 0, 1, 0, 0)
    c.fillStyle = hall
    c.fillRect(0, 656, 1280, 562)
    c.fillStyle = '#362e46'
    c.fillRect(0, 644, 1280, 73)
    c.fillRect(0, 733, 1280, 16)
    for (let j = 0; j < 17; j++) {
      const x = j * 76
      c.fillStyle = '#f1be7b'
      c.fillRect(x, 643, 9, 430)
      c.fillStyle = '#182a44'
      c.fillRect(x + 7, 712, 11, 402)
      for (let k = 0; k < 6; k++) {
        c.fillStyle = k % 2 ? '#f5b351ab' : '#ffe190cc'
        c.fillRect(x + 21, 750 + k * 57, 48, 36)
        c.fillStyle = '#7e412c'
        c.fillRect(x, 739 + k * 57, 76, 7)
      }
      c.beginPath()
      c.moveTo(x, 641)
      c.lineTo(x + 38, 707)
      c.lineTo(x + 76, 641)
      c.strokeStyle = '#fff2cc'
      c.lineWidth = 6
      c.stroke()
    }
    c.fillStyle = '#fff4d4'
    c.fillRect(0, 636, 1280, 8)
    c.fillRect(0, 706, 1280, 7)
    c.restore()
    c.fillStyle = '#f5f4ee'
    c.fillRect(0, 720, 1280, 720)
    for (const j of [0, 1]) {
      const h = j ? 1080 : 180
      c.fillStyle = '#fed740'
      c.strokeStyle = j ? '#26323d' : '#fff8e6'
      c.lineWidth = 18
      c.beginPath()
      c.arc(150, h, 52, 0, 2 * pi)
      c.fill()
      c.stroke()
      label(c, 'OSAKA  STATION  CITY', 241, h, 87, j ? '#27313c' : '#fff', 700, 'left', 942)
    }
    winterFrame(c)
    c.fillStyle = '#0b192d25'
    for (let y = 0; y < 2160; y += 4) c.fillRect(0, y, 1280, 1)
  })
  map.repeat.y = 1 / 3
  const material = new T.MeshBasicMaterial({ map, toneMapped: false, color: new T.Color(1.32, 1.32, 1.32) })
  material.name = 'O-Vision'
  material.userData.reactive = 0.8
  return material
}

function displays(b: Batch) {
  const feed = stationFeed()
  const maker = lettering('O-Vision', '', '#273143')
  const z = (apron.z0 + apron.z1) / 2
  const width = ((175 * 0.0254) / Math.hypot(16, 9)) * 16
  for (const sign of [-1, 1]) {
    const x = mid + sign * 4.9
    b.block(x, 7.704, z + 0.195, 4.21, 3.388, 0.54, 0xdbd8ce, stone)
    b.block(x, 6.09, z + 0.18, 4.28, 0.18, 0.61, 0x505863, steel)
    b.block(x, 8.2, z - 0.091, 4.02, 2.32, 0.052, 0x191d25, steel)
    b.wall(x, 8.2, z - 0.12, width, (width * 9) / 16, pi, feed)
    b.wall(x, 6.9, z - 0.08, 0.83, 0.16, pi, maker)
    b.block(x, 6.56, z - 0.079, 1.68, 0.518, 0.032, 0xb9c3c8, steel)
    b.block(x, 6.557, z - 0.102, 1.41, 0.284, 0.027, 0xe5e9ec, stone)
    for (let k = -3; k <= 3; k++)
      b.block(x + k * 0.176, 6.556, z - 0.122, 0.096, 0.096, 0.016, 0x6b8896, steel)
    b.block(x, 9.405, z + 0.19, 4.26, 0.043, 0.57, aluminum, steel)
    for (const s of [-1, 1]) {
      b.block(x + 2.08 * s, 7.795, z + 0.189, 0.064, 3.188, 0.565, steelGray, steel)
      b.block(x + 2.023 * s, 7.818, z - 0.094, 0.009, 3.12, 0.021, 0x465260, steel)
      b.block(x + 1.926 * s, 6.247, z - 0.092, 0.074, 0.035, 0.026, 0xd8e0eb, glow)
      for (let k = 0; k < 11; k++)
        b.block(x + 1.49 * s, 6.385 + 0.047 * k, z - 0.084, 0.826, 0.023, 0.022, 0x737a82, steel)
      b.block(x + 1.03 * s, 7.812, z + 0.476, 1.968, 3.14, 0.042, 0x9fa8af, steel)
      b.block(x + 1.03 * s, 8.52, z + 0.503, 1.75, 0.41, 0.019, 0x555d60, steel)
      for (let k = 0; k < 6; k++)
        b.block(x + 1.03 * s, 8.367 + 0.062 * k, z + 0.521, 1.75, 0.02, 0.036, aluminum, steel)
    }
    contact(b, x, 6, z - 0.36, 5.98, 0.73)
  }
  railing(b, apron.x0, 6, z + 0.125, apron.x1, z + 0.125)
  b.block(mid, 5.76, z + 0.125, 16.75, 0.48, 0.3, 0x99958d, steel)
  b.block(mid, 5.53, z + 0.162, 16.44, 0.052, 0.31, warm, glow)
  return (time: number) => {
    const phase = time % 30
    feed.map!.offset.y = phase < 13 ? 0 : phase < 25 ? 2 / 3 : 1 / 3
  }
}

function flightSigns(b: Batch) {
  const osc = SIGN_THEMES.osc
  const light = SIGN_THEMES.oscLight
  const specs = [
    ['中央口', 'Central Gate', '1F', 'down' as const],
    ['連絡橋口', 'Bridge Gate', '3F', 'up' as const],
    ['アトリウム広場', 'Atrium Plaza', '2F', 'down' as const],
  ] as const
  const headings = specs.map(([jp, en, floor, dir]) =>
    signMaterial(
      `atrium-osc-flight-${jp}-${floor}-${dir}`,
      1.83,
      0.64,
      (c, w, h) => {
        const up = dir === 'up'
        const topBg = up ? light.bg : osc.bg
        const topInk = up ? light.fg : osc.fg
        const topSub = up ? light.sub : osc.sub
        const splitY = h * 0.62
        c.fillStyle = topBg
        c.fillRect(0, 0, w, splitY)
        c.fillStyle = osc.topStripe!
        c.fillRect(0, 0, w, Math.max(4, h * 0.025))

        drawArrow(c, w * 0.12, splitY * 0.5, splitY * 0.58, dir, topInk)
        drawFloorCircle(c, w * 0.25, splitY * 0.5, splitY * 0.56, floor, up ? osc.bg : JR.exitBg, up ? light.bg : JR.exitInk)
        label(c, jp, w * 0.34, splitY * 0.36, splitY * 0.42, topInk, 780, 'left', w * 0.62)
        label(c, en, w * 0.34, splitY * 0.76, splitY * 0.23, topSub, 560, 'left', w * 0.62)

        c.fillStyle = '#1b1a1c'
        c.fillRect(0, splitY, w, h - splitY)
        c.fillStyle = up ? osc.topStripe! : JR.exitBg
        c.fillRect(0, splitY, w, Math.max(4, h * 0.02))
        const botMid = splitY + (h - splitY) * 0.52
        if (up) {
          drawFloorCircle(c, w * 0.1, botMid, (h - splitY) * 0.66, '5F', light.bg, osc.bg)
          label(c, '時空の広場', w * 0.18, splitY + (h - splitY) * 0.36, (h - splitY) * 0.42, '#fffdf6', 700, 'left', w * 0.56)
          label(c, 'Toki-no-Hiroba Plaza', w * 0.18, splitY + (h - splitY) * 0.76, (h - splitY) * 0.26, osc.sub, 520, 'left', w * 0.56)
          label(c, 'LUCUA', w * 0.96, botMid, (h - splitY) * 0.36, '#fbf8f4', 700, 'right')
        } else {
          drawOperatorBadge(c, w * 0.1, botMid, (h - splitY) * 0.66, 'JR')
          label(c, 'JR線のりば', w * 0.18, splitY + (h - splitY) * 0.36, (h - splitY) * 0.42, '#fffdf6', 700, 'left', w * 0.56)
          label(c, 'JR Lines', w * 0.18, splitY + (h - splitY) * 0.76, (h - splitY) * 0.26, osc.sub, 520, 'left', w * 0.56)
          label(c, '大阪駅', w * 0.96, botMid, (h - splitY) * 0.36, '#fbf8f4', 700, 'right')
        }
      },
      {
        pxPerMeter: 520,
        maxW: 1024,
        maxH: 384,
        name: `Atrium flight sign ${jp}`,
        theme: dir === 'up' ? 'oscLight' : 'osc',
        arrows: [dir],
        texts: [jp, en, floor],
        role: 'osc-atrium-flight',
      },
    ),
  )
  // Both pairs carry passengers on the same side, not a mirror image.
  // Mount on the outer handrail of the departing belt, clear of the steps.
  for (const r of atriumFlights) {
    const dir = r.from.y === 6 ? 1 : -1
    const t = dir === 1 ? 0.19 : r.length - 0.19
    const { x, z } = rampPoint(r, t, r.w * dir)
    const u = rampPoint(r, t, beltCenter(r, dir)).x - 0.22
    b.block(x, 8.01, z, 0.117, 2.46, 0.171, 0x353e4b, steel)
    b.block(x, 7.117, z, 0.133, 0.24, 0.186, 0x454e59, steel)
    b.block(u, 9.03, z, 1.92, 0.72, 0.13, osc.frame, steel)
    b.wall(u, 9.03, z - 0.072, 1.83, 0.64, pi, headings[dir > 0 ? 1 : 0])
    b.block(u, 8.645, z, 1.82, 0.036, 0.13, warm, glow)
    for (const d of [-1, 1]) {
      b.block(u + d * 0.94, 9.033, z, 0.04, 0.71, 0.15, osc.cabinet, steel)
    }
    b.block(x, 8.33, z, 0.177, 0.262, 0.209, 0x424246, steel)
    b.block(x, 8.33, z - 0.113, 0.121, 0.198, 0.027, 0xcfcdbe)
    b.block(x, 8.336, z - 0.13, 0.084, 0.141, 0.009, 0x272422)
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? atriumWell.x0 : atriumWell.x1
    railing(b, x, atriumWell.y, atriumWell.z0, x, atriumWell.z1)
    b.block(x, 5.615, -71.18, 0.176, 0.77, 22.36, aluminum, steel)
    b.block(x, 5.293, -71.18, 0.196, 0.044, 22.36, warm, glow)
    b.block(x - s * 0.31, 8.33, -70.54, 0.61, 4.97, 0.61, 0xc8b994, steel)
    for (const dx of [-0.265, 0.265])
      b.block(x - s * 0.31 + dx, 8.33, -70.857, 0.037, 4.87, 0.04, 0xc3c6c4, steel)
    b.block(x - s * 0.31, 10.382, -70.525, 0.696, 0.158, 0.72, 0xffda9e, glow)
    // Slim balustrade directional plaque at 3F outer edge, clear of
    // the z=-65.72 suspended overhead OSC lightboxes.
    const X = x + 0.11 * s
    b.block(X, 13.15, -70.071, 0.092, 2.3, 0.118, bronze, steel)
    b.block(X - s * 0.84, 13.86, -70.071, 1.62, 0.59, 0.11, osc.frame, steel)
    b.wall(X - s * 0.84, 13.86, -70.132, 1.54, 0.53, pi, headings[1])
    b.wall(X - s * 0.84, 13.86, -70.01, 1.54, 0.53, 0, headings[2])
  }
}

// Four point fixings. The normal points into the shaft; even the front
// button caps sit inside the outer face of the existing glass enclosure.
function glassSpider(b: Batch, x: number, y: number, z: number, nx: number, nz: number) {
  b.pipe(x + nx * 0.094, y, z + nz * 0.094, x + nx * 0.172, y, z + nz * 0.172, 0.077, aluminum, steel)
  for (const u of [-0.126, 0.126]) {
    const px = x - nz * u, pz = z + nx * u
    for (const v of [-0.106, 0.106]) {
      b.pipe(x + nx * 0.148, y, z + nz * 0.148, px + nx * 0.05, y + v, pz + nz * 0.05, 0.021, aluminum, steel, true)
      b.pipe(px + nx * 0.014, y + v, pz + nz * 0.014, px + nx * 0.064, y + v, pz + nz * 0.064, 0.06, 0x333d47, steel)
      b.pipe(px + nx * 0.005, y + v, pz + nz * 0.005, px + nx * 0.021, y + v, pz + nz * 0.021, 0.05, 0xf2f3ef, steel)
    }
  }
}

function guideTracks(b: Batch, x: number, z: number, joints: readonly number[]) {
  const { height, railX, railZ, weightX, weightZ } = atriumGear
  const h = height - 0.086
  for (const s of [-1, 1]) {
    const base = z - s * railX
    // Flange, web and polished running face of each machined T rail.
    b.block(x + railZ, height / 2, base, 0.174, h, 0.024, 0x46515a, steel)
    b.block(x + railZ, height / 2, base + s * 0.039, 0.035, h, 0.058, 0x858e94, steel)
    b.block(x + railZ, height / 2, base + s * 0.07, 0.04, h, 0.01, 0xc8d1d5, steel)
    const track = z - weightX - s * 0.365
    b.block(x + weightZ, height / 2, track, 0.094, h, 0.032, 0x485259, steel)
    for (const y of joints) {
      b.block(x + railZ, y, base - s * 0.124, 0.119, 0.063, 0.228, 0x38434a, steel)
      b.block(x + weightZ - 0.122, y, track, 0.184, 0.058, 0.031, 0x38434a, steel)
    }
  }
}

function displayCar(parent: T.Object3D, z: number, parked: boolean) {
  const { rig, move } = atriumSuspension(parent, z)
  const car = new T.Group()
  car.name = parked ? 'North Gate parked observation lift' : 'North Gate observation lift'
  car.userData.dynamicMotion = !parked
  rig.add(car)
  const b = new Batch(car)
  panoramicCowls(b)
  const h = atriumGear.carH
  b.block(0, h / 2, 0, 2.27, h - 0.012, 2.64, 0x95b4bb, glass)
  b.block(0, h / 2, 1.251, 2.29, h - 0.008, 0.135, 0xa69376, steel)
  for (const s of [-1, 1]) {
    for (const v of [-1.29, 0, 1.275])
      b.block(s * 1.125, h / 2, v, 0.072, h + 0.008, 0.074, aluminum, steel)
    b.block(s * 0.548, 0.376, -1.324, 1.084, 0.748, 0.056, 0x475161, steel)
    b.block(s * 0.548, 0.633, -1.355, 1.063, 0.021, 0.012, 0xffd68d, glow)
  }
  b.block(0, h - 0.048, 0, 2.14, 0.079, 2.42, 0xffebc5, glow)
  b.pipe(-1.125, 0.902, -1.28, 1.125, 0.902, -1.28, 0.046, aluminum, steel)
  b.finish(94)
  const setHeight = (y: number) => {
    car.position.y = y
    move(y)
  }
  setHeight(parked ? 12 : 6)
  return setHeight
}

function liftBank(b: Batch) {
  const f = fixtures.find((f) => f.y === 6 && f.x0 > 13 && f.x0 < 14 && f.z0 < -80)!
  const x = (f.x0 + f.x1) / 2,
    z = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0,
    d = f.z1 - f.z0
  const h = atriumGear.height
  const tint = new T.MeshStandardMaterial({
    userData: { glazing: true },
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    metalness: 0.5,
    roughness: 0.16,
    // The shaft walls are single planes, seen from both sides of the lift.
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const upright = 0xc9c9c5
  b.wall(f.x0 + 0.023, h / 2, z, d, h, -pi / 2, tint, 0x557781)
  b.wall(x, h / 2, f.z0 + 0.021, w, h, pi, tint, 0x344954)
  // Only cut served floors in the glass shaft. The 7F bridge passes a
  // continuous wall; the 11F head of the shaft sits inside the cinema.
  const doorLo = atriumLiftZ - 0.62
  const doorHi = atriumLiftZ + 0.62
  const southInner = f.z1 - 0.16
  b.block(f.x1 - 0.22, h / 2, (f.z0 + doorLo) / 2, 0.44, h, doorLo - f.z0, 0x263140)
  b.block(f.x1 - 0.22, h / 2, (doorHi + southInner) / 2, 0.44, h, southInner - doorHi, 0x263140)
  const openings = atriumLift.levels.filter((y) => y >= 0 && y < h)
  for (const [i, y] of openings.entries()) {
    const y0 = y + 2.26
    const y1 = openings[i + 1] ?? h
    b.block(f.x1 - 0.22, (y0 + y1) / 2, atriumLiftZ, 0.44, y1 - y0, doorHi - doorLo, 0x263140)
  }
  b.block(f.x1 - 0.91, h / 2, f.z0 + 0.08, 1.81, h, 0.16, 0xffffff, grille)
  // Mirror the architectural champagne-taupe grille + silver-framed glazed shaft
  // articulation onto the south face (f.z1) so 3F/5F approaches never see a dark blank wall.
  b.block(f.x1 - 0.91, h / 2, f.z1 - 0.08, 1.81, h, 0.16, 0xffffff, grille)
  b.wall(f.x0 + 1.045, h / 2, f.z1 - 0.021, 2.09, h, 0, tint, 0x557781)
  for (const dx of [0.023, 1.796]) {
    b.block(f.x1 - dx, h / 2, f.z0 - 0.014, 0.043, h, 0.044, 0xc8b4a2, steel)
    b.block(f.x1 - dx, h / 2, f.z0 - 0.039, 0.014, h, 0.013, 0xffdaaa, glow)
    b.block(f.x1 - dx, h / 2, f.z1 + 0.014, 0.043, h, 0.044, 0xc8b4a2, steel)
    b.block(f.x1 - dx, h / 2, f.z1 + 0.039, 0.014, h, 0.013, 0xffdaaa, glow)
  }
  for (const dx of [0.086, 1.059, 2.017]) {
    b.block(f.x0 + dx, h / 2, f.z0 - 0.017, 0.058, h, 0.097, 0x808889, steel)
    b.block(f.x0 + dx, h / 2, f.z0 + 0.191, 0.096, h, 0.137, 0x2e383c, steel)
    b.block(f.x0 + dx, h / 2, f.z1 + 0.017, 0.058, h, 0.097, upright, steel)
    b.block(f.x0 + dx, h / 2, f.z1 - 0.191, 0.096, h, 0.137, 0x2e383c, steel)
  }
  for (let i = 0; i <= 6; i++) {
    const Z = f.z0 + (i * d) / 6
    b.block(f.x0 + 0.052, h / 2, Z, 0.111, h, i % 2 ? 0.045 : 0.115, upright, steel)
    if (i % 2) continue
    const innerZ = Math.min(f.z1 - 0.188, Math.max(f.z0 + 0.188, Z))
    b.block(x, h / 2, innerZ, 0.147, h, 0.146, 0x3d4853, steel)
    b.block(x + 1.43, h / 2, innerZ, 0.175, h, 0.177, 0x4c5964, steel)
  }
  const joints: number[] = []
  for (let y = 0.27; y < h; y += 2.75) {
    joints.push(y)
    for (let i = 1; i < 6; i++) glassSpider(b, f.x0, y, f.z0 + (i * d) / 6, 1, 0)
    glassSpider(b, f.x0 + 1.059, y, f.z0, 0, 1)
    glassSpider(b, f.x0 + 1.059, y, f.z1, 0, -1)
    b.block(f.x0 + 0.068, y, z, 0.129, 0.067, d, upright, steel)
    b.block(x, y, f.z0 + 0.056, w, 0.066, 0.1, upright, steel)
    b.block(f.x0 + 1.045, y, f.z1 - 0.056, 2.08, 0.066, 0.1, upright, steel)
    b.block(f.x0 + 1.045, y, f.z1 - 0.165, 2.08, 0.11, 0.08, aluminum, steel)
    b.block(f.x1 - 0.91, y, f.z0 - 0.009, 1.81, 0.012, 0.02, 0x857f75, paintedSteel)
    b.block(f.x1 - 0.91, y, f.z1 + 0.009, 1.81, 0.012, 0.02, 0x857f75, paintedSteel)
    for (const dx of [0.1, 2.03]) {
      b.block(f.x0 + dx, y, f.z0 - 0.068, 0.128, 0.113, 0.029, 0xa69880, steel)
      b.block(f.x0 + dx, y, f.z1 + 0.068, 0.128, 0.113, 0.029, 0xa69880, steel)
    }
    for (const side of [-1, 1]) {
      b.block(f.x0 + 0.113, y, z + (side * d) / 6, 0.141, 0.113, 0.166, 0x687381, steel)
      b.block(x, y, z + (side * d) / 6, w - 0.25, 0.174, 0.106, 0x394259, steel)
    }
  }
  // The south car and its suspension belong to the ride, not this clock.
  for (const center of [z - d / 3, z, atriumLiftZ]) guideTracks(b, x, center, joints)
  displayCar(b.parent, z - d / 3, true)
  const move = displayCar(b.parent, z, false)
  return (t: number) => {
    const u = (t + 6) % 36
    const travel = Math.min(u, 36 - u)
    move(6 + 12 * T.MathUtils.smoothstep(travel, 3, 15))
  }
}

// Real opening behind the 5F bridge. The half ellipse above the 3F approach
// turns into parallel returns, so it never closes over the top of the flight.
function links(b: Batch) {
  const edge = new T.Shape()
  edge.moveTo(-26, -72)
  edge.lineTo(19, -72)
  edge.lineTo(19, -41.5)
  edge.lineTo(11, -41.5)
  edge.lineTo(11, -55)
  edge.absellipse(0, -55, 11, 9.4, 0, pi, true)
  edge.lineTo(-11, -41.5)
  edge.lineTo(-26, -41.5)
  edge.closePath()
  const deck = new T.ExtrudeGeometry(edge, { depth: 1.1, bevelEnabled: false, curveSegments: 24 })
  b.block(0, 17.964, 0, 1, 1, 1, ivory, stone, 0, pi / 2, 0, deck)
  ovalSoffit(b, edge)
  for (let i = 0; i < 32; i++) {
    const a = (pi * i) / 32,
      A = (pi * (i + 1)) / 32
    const x = 11 * Math.cos(a),
      z = -55 - 9.4 * Math.sin(a)
    const X = 11 * Math.cos(A),
      Z = -55 - 9.4 * Math.sin(A)
    b.pipe(x, 19.13, z, X, 19.13, Z, 0.084, aluminum, steel)
    b.block(
      (x + X) / 2,
      18.55,
      (z + Z) / 2,
      Math.hypot(x - X, z - Z),
      1.09,
      0.042,
      0x97c0c4,
      glass,
      Math.atan2(z - Z, X - x),
    )
    if (!(i % 2)) b.block(x, 18.55, z, 0.082, 1.15, 0.082, aluminum, steel)
  }
  for (const side of [-1, 1]) railing(b, 11 * side, 18, -55, 11 * side, -41.5)
  for (const [y, z, x0, x1, depth] of [
    [18, -72, -26, 19, 7.12],
    [26, -76, -26, 13.92, 4.76],
  ]) {
    const w = x1 - x0,
      x = (x0 + x1) / 2
    if (y > 18) {
      b.block(x, y - 0.614, z + depth / 2, w, 1.16, depth, ivory, stone)
      upperCrossing(b, x0, x1, z, depth)
    }
    if (y === 18) {
      // Leave clean east access (x=17.8..19.86) to the 5F observation lift lobby;
      // stop railing at x=17.68 so its end-post stays clear of the 5F lift pier.
      railing(b, x0, y, z, 17.68, z)
      b.block(18.82, 17.41, -74.0, 2.08, 1.1, 4.0, ivory, stone)
      railing(b, 17.8, y, -76.0, 19.86, -76.0)
      // Matching 3F observation lift lobby slab & glass guardrails connecting
      // north off the 3F East Sky Corridor (z=-65.0) to the 3F lift landing.
      b.block(18.78, 11.56, -70.4, 2.16, 0.8, 11.2, ivory, stone)
      railing(b, 17.8, 12, -76.0, 19.86, -76.0)
      railing(b, 17.7, 12, -71.75, 17.7, -65.0)
    } else {
      railing(b, x0, y, z, longFlightX - 1.86, z)
      railing(b, longFlightX + 1.86, y, z, x1, z)
    }
    b.block(x, y - 0.55, z, w, 1.1, 0.23, 0xe4e0d6, stone)
    b.block(x, y - 0.98, z - 0.126, w, 0.052, 0.048, bronze, steel)
    for (let u = x0; u < x1; u += 1.42) {
      b.block(u, y - 0.56, z - 0.122, 0.021, 1.11, 0.024, steelGray, steel)
    }
  }
  for (const [x, end] of [
    [-26, -18.5],
    [19, 18.5],
  ]) {
    railing(b, x, 18, -52, x, -41.5)
    railing(b, x, 18, -41.5, end, -41.5)
  }
  railing(b, -26, 26, -71.24, longFlightX - 1.86, -71.24)
  railing(b, longFlightX + 1.86, 26, -71.24, 6.5, -71.24)
  b.block(mid, 17.37, -71.8, 20.44, 1.18, 1.71, 0xe6e6e1, stone)
  for (let u = -6; u <= 6; u++) b.block(mid + u * 1.46, 17.53, -72.662, 0.017, 1.29, 0.024, 0x958a76, paintedSteel)
  b.block(mid, 17.027, -72.669, 20.39, 0.081, 0.07, 0x777570, steel)
  for (const s of [-1, 1]) {
    const x = mid + 5.9 * s
    b.block(x, 14.32, -70.49, 0.76, 5.23, 0.65, ivory, stone)
    for (const u of [-0.33, 0.33]) b.block(x + u, 14.38, -70.822, 0.052, 5.12, 0.023, aluminum, steel)
    b.block(x, 13.94, -70.835, 0.063, 3.39, 0.024, warm, glow)
    for (const y of [12.21, 13.56, 14.91, 16.26]) b.block(x, y, -70.495, 0.768, 0.025, 0.668, 0x726a5f, steel)
    b.block(x, 16.824, -70.485, 0.96, 0.15, 0.88, aluminum, steel)
    b.block(x, 12.024, -70.476, 0.81, 0.15, 0.77, aluminum, steel)
    b.block(x, 11.211, -70.513, 0.63, 1.467, 0.521, 0xbbbcb9, stone)
    b.block(x, 10.48, -70.504, 0.71, 0.059, 0.455, bronze, steel)
    b.block(x, 10.421, -70.517, 0.582, 0.046, 0.35, warm, glow)
    b.block(x + 2.16 * s, 10.47, -70.292, 2.11, 0.073, 0.26, 0x625953, steel)
    b.block(x + 2.16 * s, 10.427, -70.296, 1.995, 0.044, 0.19, 0xffedbc, glow)
  }
  // Warm pools recessed into the ash soffit below the full 3F split landing (x ∈ [-26, +16]).
  b.block(-5.0, 11.32, -64.5, 42.0, 1.25, 10.94, 0xf7ffff, architecturalWood)
  for (let x = -25.92; x <= 15.92; x += 0.32)
    b.block(x, 10.694, -64.49, 0.022, 0.023, 10.94, 0xc3b7ad, architecturalWood)
  for (let i = -9; i <= 8; i++) {
    const x = mid + i * 2.28
    for (const z of [-68.88, -65.16, -61.44]) {
      b.block(x, 10.666, z, 0.264, 0.051, 0.287, 0x644634, steel)
      b.block(x, 10.637, z, 0.198, 0.024, 0.212, 0xffe6ac, glow)
    }
  }
}

function recessedShops(b: Batch, windows: T.Material) {
  // At the back of the double-height opening the gallery has a lit return.
  // The lower concourse underneath it stays open, including both landing bays.
  for (const sign of [-1, 1]) {
    const x = mid + sign * 6.28
    b.wall(x, 8.337, -60.255, 12.56, 4.54, pi, windows)
    b.block(x, 8.33, -60.367, 12.56, 4.58, 0.045, 0x96bcbb, glass)
    const side = sign === -1 ? -26.24 : 16.24
    // On the east side, stop the 3F storefront glazing at z=-64.94 to open the
    // portal into the public 3F East Sky Corridor (z∈[-65.0,-59.25]). On the west
    // side, split cleanly around the 2.50 m walk-through LUCUA 1100 3F doorway
    // (z∈[-68.20,-65.70], y∈[12.0,14.58]) while keeping the glazed side returns
    // (incl. z=-65.0) and Office Tower backdrop (z∈[-64.3,-58.93]) intact.
    if (sign === 1) {
      const zSpan = 5.05
      const zMid = -67.465
      b.wall(side, 14.34, zMid, zSpan, 4.41, -pi / 2, windows)
      b.block(side - 0.081, 14.34, zMid, 0.053, 4.41, zSpan, 0x89b6c7, glass)
      for (const mz of [-69.99, -68.3, -66.62, -64.94])
        b.block(side - 0.132, 14.34, mz, 0.131, 4.46, 0.064, 0x69767c, steel)
    } else {
      for (const [z0, z1] of [
        [-69.99, -68.2],
        [-65.7, -58.93],
      ]) {
        const zSpan = z1 - z0
        const zMid = (z0 + z1) / 2
        b.wall(side, 14.34, zMid, zSpan, 4.41, pi / 2, windows)
        b.block(side + 0.081, 14.34, zMid, 0.053, 4.41, zSpan, 0x89b6c7, glass)
      }
      // Transom glass & backing above the 3F doorway (y ∈ [14.58, 16.545])
      b.wall(side, (14.58 + 16.545) / 2, -66.95, 2.5, 16.545 - 14.58, pi / 2, windows)
      b.block(side + 0.081, (14.58 + 16.545) / 2, -66.95, 0.053, 16.545 - 14.58, 2.5, 0x89b6c7, glass)
      for (const mz of [-69.99, -68.2, -65.7, -64.46, -62.87, -61.28, -59.69])
        b.block(side + 0.132, 14.34, mz, 0.131, 4.46, 0.064, 0x69767c, steel)
    }
    b.block(side - sign * 0.048, 16.727, -64.46, 0.264, 0.411, 11.09, ivory, stone)
    b.block(side - sign * 0.206, 16.517, -64.46, 0.056, 0.052, 11.09, 0xf2d3a4, glow)
    b.block(side, 13.99, -70.14, 0.517, 5.77, 0.264, ivory, stone)
  }
  for (let i = -8; i < 8; i++) {
    const x = mid + (i + 0.5) * 1.56
    b.block(x, 8.35, -60.411, 0.142, 4.8, 0.181, 0x68594b, steel)
    if (i % 4 === 0) b.block(x, 8.35, -60.568, 0.306, 4.8, 0.467, 0x968c7e, steel)
    b.block(x, 6.085, -60.76, 1.53, 0.331, 0.818, 0x9a8872, jrPbr().flamedGranite)
  }
  b.block(mid, 10.457, -60.464, 25.4, 0.29, 0.68, bronze, steel)
  b.block(mid, 10.276, -60.709, 25.27, 0.081, 0.187, 0xffe3ac, glow)
  b.block(mid, 5.596, -60.412, 25.1, 0.647, 1.458, 0xb9b4a1, steel)
  b.block(mid, 5.252, -60.563, 24.43, 0.041, 0.616, warm, glow)
}

// Keep the gallery's full-size recessed lighting pattern. Only the albedo
// spans the whole ceiling; the shared oak relief repeats at board scale.
function oakLining(name: string, w: number, h: number, rows: number, paint: (c: CanvasRenderingContext2D) => void) {
  const cols = 29 // 46 m span, approximately 1.6 m per tile
  const map = moduleCanvas(w, h, c => {
    paint(c)
    const grain = architecturalWood.map!.image as HTMLCanvasElement | OffscreenCanvas
    c.scale(w / (cols * grain.width), h / (rows * grain.height))
    c.globalAlpha = 0.36
    c.fillStyle = c.createPattern(grain, 'repeat')!
    c.fillRect(0, 0, cols * grain.width, rows * grain.height)
  })
  map.repeat.set(1 / cols, 1 / rows)
  const { normalMap, aoMap, roughnessMap, metalnessMap } = architecturalWood
  return new T.MeshStandardMaterial({
    name, map, normalMap, aoMap, roughnessMap, metalnessMap,
    roughness: 0.54, metalness: 0, side: T.DoubleSide,
  })
}

const oak = oakLining('Atrium gallery oak', 1536, 768, 15, c => {
  const wash = c.createLinearGradient(0, 0, 0, 768)
  wash.addColorStop(0, '#8c7353')
  wash.addColorStop(0.37, '#d3bc92')
  wash.addColorStop(1, '#a68c70')
  c.fillStyle = wash
  c.fillRect(0, 0, 1536, 768)
  for (let y = 0; y < 768; y += 16) {
    c.fillStyle = '#7154397a'
    c.fillRect(0, y, 1536, y % 128 === 0 ? 5 : 2)
    c.fillStyle = '#fff4cd66'
    c.fillRect(0, y + 3, 1536, 1)
  }
  for (let x = 0; x < 1536; x += 96)
    for (let y = 0; y < 768; y += 128) {
      c.fillStyle = '#725835'
      c.fillRect(x + 43, y - 2, 11, 9)
      const light = c.createRadialGradient(x + 48, y, 0, x + 48, y, 82)
      light.addColorStop(0, '#ffffddaa')
      light.addColorStop(1, '#ffdd9700')
      c.fillStyle = light
      c.fillRect(x - 34, y - 82, 164, 164)
      c.fillStyle = '#fffedd'
      c.fillRect(x + 45, y + 1, 7, 5)
    }
})
const plane = new T.PlaneGeometry()
const planeUv = plane.getAttribute('uv')
for (let i = 0; i < planeUv.count; i++)
  planeUv.setXY(i, planeUv.getX(i) / oak.map!.repeat.x, planeUv.getY(i) / oak.map!.repeat.y)

const rows = [-78.88, -83.7, -88.52, -93.34, -98.16]
const underside = oakLining('Atrium vaulted lining', 2048, 1280, 17, c => {
  const light = c.createLinearGradient(0, 0, 0, 1280)
  light.addColorStop(0, '#806853')
  light.addColorStop(0.22, '#b89f84')
  light.addColorStop(0.68, '#cdb495')
  light.addColorStop(1, '#96826a')
  c.fillStyle = light
  c.fillRect(0, 0, 2048, 1280)
  // Transverse aluminium strips and a shallow light trough along each joint.
  for (const z of rows) {
    const v = (1280 * (102.91 + z)) / 27.18
    const wash = c.createLinearGradient(0, v - 124, 0, v + 124)
    wash.addColorStop(0, '#fff6d500')
    wash.addColorStop(0.42, '#fff0cb55')
    wash.addColorStop(0.48, '#67482a21')
    wash.addColorStop(0.52, '#402d1e86')
    wash.addColorStop(0.68, '#69483336')
    wash.addColorStop(1, '#20160800')
    c.fillStyle = wash
    c.fillRect(0, v - 124, 2048, 248)
  }
  for (let y = 0; y < 1280; y += 7) {
    c.fillStyle = '#54391c54'
    c.fillRect(0, y, 2048, 1)
    c.fillStyle = '#ffebbc36'
    c.fillRect(0, y + 1, 2048, 1)
  }
  for (let j = 0; j < 8; j++) {
    c.fillStyle = '#4738256e'
    c.fillRect(j * 256, 0, 1, 1280)
  }
  const shade = c.createLinearGradient(0, 0, 2048, 0)
  shade.addColorStop(0, '#2518079f')
  shade.addColorStop(0.29, '#38200800')
  shade.addColorStop(0.66, '#38200800')
  shade.addColorStop(1, '#2518079f')
  c.fillStyle = shade
  c.fillRect(0, 0, 2048, 1280)
})

function ceiling(b: Batch) {
  const plaster = archPlasterMat()
  b.block(mid, 36.072, -63.65, 46.15, 24.29, 1, 0xffffff, oak, 0, pi / 2, 0, plane)
  // Align the 10F oak bulkhead strictly to z = -75.73 (where the vaulted underside starts),
  // sealing both the 36.072..37.71 ceiling step and 37.71..38.995 plenum cleanly with FrontSide box geometry.
  b.block(mid, 37.534, -75.66, 46.15, 2.924, 0.14, 0xddd3c1, architecturalWood)
  b.block(mid, 36.09, -75.66, 46.15, 0.044, 0.16, 0x907d60, steel)
  // An oval reveal in the upper suspended ceiling frames the long
  // 7F-10F escalators. The walking surface above has its own through cut.
  const ledge = new T.Shape()
  ledge.moveTo(-26.78, 75.73)
  ledge.lineTo(19.86, 75.73)
  ledge.lineTo(19.86, 102.91)
  ledge.lineTo(-26.78, 102.91)
  ledge.closePath()
  const cutout = new T.Path(),
    x = longFlightX
  cutout.moveTo(x - 2.13, 90.03)
  cutout.absellipse(x, 90.03, 2.13, 3.79, pi, 2 * pi, false)
  cutout.lineTo(x + 2.13, 98.8)
  cutout.absellipse(x, 98.8, 2.13, 1.23, 0, pi, false)
  cutout.closePath()
  ledge.holes.push(cutout)
  const soffit = new T.ShapeGeometry(ledge, 32)
  const points = soffit.getAttribute('position')
  const uv = soffit.getAttribute('uv')
  const repeat = underside.map!.repeat
  for (let i = 0; i < points.count; i++)
    uv.setXY(i, (points.getX(i) + 26.78) / (46.64 * repeat.x), (points.getY(i) - 75.73) / (27.18 * repeat.y))
  b.block(0, 37.71, 0, 1, 1, 1, 0xffffff, underside, 0, -pi / 2, 0, soffit)
  // Full interlayer oval collar wrapping the 7F–10F escalator well (y = 37.71..38.995, outset >= 0.03 m)
  // so no open plenum gap shows between the 37.71 vaulted soffit and the 39.00 10F deck slab.
  const collarLo = 37.71
  const collarHi = 38.995
  const trimH = 0.045
  const mainLo = collarLo + trimH + 0.001
  const mainHi = collarHi - trimH - 0.001
  const mainH = mainHi - mainLo
  const mainMid = (mainLo + mainHi) / 2
  const collarPad = 0.03
  const collarT = 0.08
  const rxC = 2.13 + collarPad + collarT / 2
  const rzSouthC = 3.79 + collarPad + collarT / 2
  const rzNorthC = 1.23 + collarPad + collarT / 2
  const emitCollarSeg = (x0: number, z0: number, x1: number, z1: number) => {
    const dx = x1 - x0
    const dz = z1 - z0
    const segLen = Math.hypot(dx, dz) + 0.018
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    const yaw = Math.atan2(-dz, dx)
    b.block(cx, mainMid, cz, segLen, mainH, collarT, 0xe4dfd4, plaster, yaw)
    b.block(cx, collarLo + trimH / 2, cz, segLen, trimH, collarT + 0.012, 0x9b9488, steel, yaw)
    b.block(cx, collarHi - trimH / 2, cz, segLen, trimH, collarT + 0.012, 0x4b443e, steel, yaw)
  }
  for (const s of [-1, 1]) {
    emitCollarSeg(x + s * rxC, -98.8, x + s * rxC, -90.03)
  }
  const southSegs = 20
  for (let j = 0; j < southSegs; j++) {
    const a0 = (pi * j) / southSegs
    const a1 = (pi * (j + 1)) / southSegs
    emitCollarSeg(
      x + rxC * Math.cos(a0),
      -90.03 + rzSouthC * Math.sin(a0),
      x + rxC * Math.cos(a1),
      -90.03 + rzSouthC * Math.sin(a1),
    )
  }
  const northSegs = 14
  for (let j = 0; j < northSegs; j++) {
    const a0 = (pi * j) / northSegs
    const a1 = (pi * (j + 1)) / northSegs
    emitCollarSeg(
      x + rxC * Math.cos(a0),
      -98.8 - rzNorthC * Math.sin(a0),
      x + rxC * Math.cos(a1),
      -98.8 - rzNorthC * Math.sin(a1),
    )
  }
  for (let j = 0; j < 28; j++) {
    const a = (pi * j) / 28,
      c = (pi * (j + 1)) / 28
    b.pipe(
      x + 2.13 * Math.cos(a),
      37.67,
      -90.03 + 3.79 * Math.sin(a),
      x + 2.13 * Math.cos(c),
      37.67,
      -90.03 + 3.79 * Math.sin(c),
      0.09,
      aluminum,
      steel,
    )
  }
  for (const z of rows) {
    for (const [lo, hi] of z > -86
      ? [[-26.78, 19.86]]
      : [
          [-26.78, x - 2.16],
          [x + 2.16, 19.86],
        ]) {
      b.block((lo + hi) / 2, 37.664, z, hi - lo, 0.093, 0.216, 0x977f65, steel)
      b.block((lo + hi) / 2, 37.611, z - 0.092, hi - lo, 0.018, 0.027, 0xffecdb, paintedSteel)
      for (let i = -7; i <= 7; i++) {
        const X = mid + i * 2.98
        if (X <= lo + 0.2 || X >= hi - 0.2) continue
        b.pipe(X, 37.62, z, X, 37.567, z, 0.221, 0x3a322d, steel)
        b.pipe(X, 37.566, z, X, 37.557, z, 0.15, warm, glow)
      }
    }
  }
  for (const u of [-21.16, 11.34]) {
    b.block(u, 37.655, -89.32, 0.132, 0.117, 27.18, 0x302a24, steel)
    for (const z of [-79.41, -91.3]) {
      b.pipe(u, 37.568, z, u, 36.97, z, 0.028, bronze, steel)
      b.pipe(u, 36.97, z, u, 36.78, z, 0.151, 0x292728, paintedSteel)
      b.pipe(u, 36.76, z, u, 36.749, z, 0.122, warm, glow)
    }
  }
  for (let x = mid - 20.7; x <= mid + 20.7; x += 4.6)
    b.block(x, 36.062, -63.65, 0.028, 0.033, 24.296, 0x907d60, steel)
  for (let i = 0; i < 7; i++) {
    const z = -74.83 + 3.63 * i
    b.block(mid, 35.968, z, 45.91, 0.073, 0.141, 0x9e805e, steel)
    for (let k = -6; k <= 6; k++) b.block(mid + 3.47 * k, 35.903, z, 0.217, 0.077, 0.171, 0xffe6af, glow)
  }
  // At the north mouth the underside is ribbed, not another glazed train roof.
  b.block(mid, 43.45, -90, 47, 1.59, 28, ivory, stone)
  for (let z = -103.86; z < -76; z += 0.46) b.block(mid, 42.628, z, 46.45, 0.069, 0.037, 0x9c8e79, steel)
  for (let z = -102; z < -78; z += 5.63) {
    b.block(mid, 42.516, z, 46.45, 0.17, 0.27, 0x75674e, steel)
    for (let i = -6; i <= 6; i++) b.block(mid + i * 3.41, 42.39, z, 0.31, 0.102, 0.248, 0xffebc4, glow)
  }
}

export function atrium(scene: T.Scene, windows: T.Material) {
  const b = new Batch(scene)
  const feed = displays(b)
  flightSigns(b)
  const lift = liftBank(b)
  recessedShops(b, windows)
  b.finish(93)
  links(b)
  galleryWall(b, -1)
  galleryWall(b, 1)
  ceiling(b)
  b.finish(182)
  // The central deck opens to Grand Front on an offset axis, not on x=0.
  const westReturn = atriumStorefronts.find((s) => s.id === 'westMarket')!
  const { xSplit, walkwayZ0 } = LUCUA_NORTH_DECK_BOUNDS
  for (const [a, c] of [
    [westReturn.x, -4.5],
    [13.9, xSplit],
  ])
    railing(b, a, 6, -104, c, -104)
  railing(b, xSplit, 6, -104, xSplit, walkwayZ0)
  railing(b, xSplit, 6, walkwayZ0, 122, walkwayZ0)
  railing(b, -120, 6, -104, -120, windLanding.north)
  railing(b, -120, 6, windLanding.south, -120, -60)
  railing(b, -120, 6, -60, -16.25, -60)
  railing(b, 8.75, 6, -60, 119.56, -60)
  b.finish(122)
  return (time: number) => {
    feed(time)
    lift(time)
  }
}
