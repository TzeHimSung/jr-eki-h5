import * as T from 'three'
import { Batch, canvas, contact, glow, label, steel, steelGray } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import type { Pos } from '../../../core/world.ts'
import { pi, plaque, print, Shop, side } from '../districts/interiors/interiorArt.ts'
import { screen, southColumns, southTruss, pylon, wallEast, busPiers, wallStart } from './midoStreetLayout.ts'
import { cityBays, southBelts } from '../city/forecourtLayout.ts'
import { stone } from '../city/forecourtGarden.ts'
import type { BoardRequest } from '../../../core/runtime/boardQueue.ts'
import type { VisionFrame } from '../districts/east/grandVisionPainter.ts'
import { grandVision } from '../districts/east/grandVision.ts'
import { signalState } from '../city/traffic.ts'
import {
  JR,
  SIGN_THEMES,
  drawArrow,
  drawFloorCircle,
  drawJrMonogram,
  drawOperatorBadge,
  drawPictogram,
} from '../signage/index.ts'

const pearl = 0xeee9df,
  bronze = 0x928978,
  iron = 0x454645
const stationLetters = print(1844, 152, (c, w, h) => {
  c.fillStyle = '#4e4d50'
  c.fillRect(0, 0, w, h)
  drawJrMonogram(c, 58, 36, 1.68, '#1772c9')
  label(c, '大 阪 駅', 414, 76, 94, '#f5f8ff', 760, 'center', 354)
  c.fillStyle = '#242426'
  c.fillRect(647, 29, 6, 94)
  label(c, 'OSAKA STATION', 1241, 78, 90, '#f5f8ff', 660, 'center', 1064)
})
const direction = print(1456, 228, (c, w, h) => {
  c.fillStyle = JR.darkBg
  c.fillRect(0, 0, w, h)
  c.fillStyle = JR.exitBg
  c.fillRect(0, 0, 910, 114)
  drawFloorCircle(c, 58, 57, 68, '1F', JR.exitInk, JR.exitBg)
  label(c, '御堂筋南口', 110, 38, 52, JR.exitInk, 780)
  label(c, 'Midosuji South Gate', 112, 88, 30, '#23262c', 560)
  drawOperatorBadge(c, 480, 57, 46, 'HK')
  label(c, '阪急電車・阪急百貨店', 798, 42, 36, JR.exitInk, 700, 'right', 284)
  label(c, 'Hankyu Railway', 796, 84, 24, '#23262c', 540, 'right', 284)
  drawArrow(c, 852, 57, 62, 'left', JR.exitInk)
  label(c, '中央南口', 944, 42, 48, '#fffdf6', 740)
  label(c, 'South Central Exit', 944, 88, 28, JR.darkMuted, 540)
  drawArrow(c, 1396, 57, 64, 'right', '#ffffff')

  drawArrow(c, 54, 171, 64, 'up', '#ffffff')
  drawOperatorBadge(c, 128, 171, 52, 'M16')
  label(c, '地下鉄 御堂筋線', 170, 152, 38, '#ffffff', 700)
  label(c, 'Midosuji Line', 172, 198, 26, JR.darkMuted, 500)
  drawOperatorBadge(c, 542, 171, 48, 'BUS')
  label(c, '市バス', 598, 152, 38, '#ffffff', 700)
  label(c, 'City Bus', 600, 198, 26, JR.darkMuted, 500)
  drawOperatorBadge(c, 922, 171, 46, 'HS')
  drawOperatorBadge(c, 976, 171, 46, 'H44')
  label(c, '阪神電車・JR東西線', 1018, 152, 38, '#ffffff', 700, 'left', 418)
  label(c, 'Hanshin / JR Tozai Line', 1020, 198, 26, JR.darkMuted, 500, 'left', 418)
})

function southRoof(b: Shop) {
  // The sign band sits below the side plate of the Loop Line. The roof
  // stops before the belts rise past its soffit on the south corner.
  const wellL = 147.984,
    wellR = 153.853
  for (const [l, r, end] of [
    [141.443, wellL, 47.341],
    [wellL, wellR, 44.328],
    [wellR, 156.338, 47.341],
  ]) {
    const span = r - l,
      depth = end - 36.425,
      center = (l + r) * 0.5,
      z = end - depth * 0.5,
      n = Math.round(span / 0.291)
    b.block(center, 3.849, z, span, 0.216, depth, 0x898681, steel)
    for (let i = 0; i < n; i++) {
      const x = l + ((i + 0.5) * span) / n
      b.block(x, 3.681, z, span / n - 0.011, 0.103, depth - 0.034, 0xc5c3bc, steel)
      b.block(x, 3.627, z, 0.028, 0.027, depth - 0.031, 0x525658, steel)
    }
    b.block(center, 3.817, end - 0.036, span, 0.36, 0.077, steelGray, steel)
    if (end > 45) {
      b.block(center, 3.611, 45.21, span - 0.133, 0.068, 0.304, 0x56585a, steel)
      b.block(center, 3.571, 45.21, span - 0.228, 0.031, 0.206, 0xfff7e7, glow)
    }
  }
  for (const x of [wellL, wellR]) b.block(x, 3.81, 45.843, 0.079, 0.374, 3.037, steelGray, steel)
  for (const z of [37.494, 40.137, 42.522]) {
    b.block(148.668, 3.611, z, 14.236, 0.068, 0.304, 0x56585a, steel)
    b.block(148.668, 3.571, z, 14.12, 0.031, 0.206, 0xfff7e7, glow)
  }
  const front = b.at({ x: screen.x, z: 41.893, yaw: side })
  const w = 10.961
  front.block(0, 3.541, -0.353, w, 0.772, 0.563, 0xa09d95, steel)
  for (const v of [3.138, 3.914]) {
    front.block(0, v, -0.307, w + 0.061, 0.055, 0.637, 0xd2cebd, steel)
    front.block(0, v + 0.056, -0.298, w + 0.054, 0.026, 0.611, iron, steel)
  }
  const painted = jrPbr().paintedSteel
  for (let j = -6; j <= 6; j++) front.block(j * 0.841, 3.52, -0.069, 0.015, 0.668, 0.019, 0x585657, painted)
  front.block(1.698, 3.536, -0.05, 6.638, 0.621, 0.073, 0x69676a, painted)
  front.stamp(stationLetters, 1.698, 3.54, -0.009, 6.606, 0.584)
  front.block(1.68, 3.127, -0.431, 6.666, 0.091, 0.172, 0x535250, painted)
  front.block(1.68, 3.064, -0.43, 6.507, 0.037, 0.13, 0xffeed2, glow)
  // Close the last two bays left by the diagonal stair cut in the
  // older hall ceiling. Keep the falling edge over the opening slim.
  b.block(145.159, 3.884, 49.152, 5.715, 0.138, 3.753, 0xb0ac9e, steel)
  for (let j = 0; j < 20; j++)
    b.block(142.456 + j * 0.284, 3.788, 49.152, 0.268, 0.067, 3.718, 0xccc6b8, steel)
  b.block(147.997, 3.813, 49.152, 0.118, 0.313, 3.83, steelGray, steel)
  b.block(145.158, 3.735, 50.213, 5.506, 0.04, 0.189, 0xfff6dd, glow)
  // Interior directional lightbox seen past the exterior JR Osaka Station fascia:
  // east face guides into JR Midosuji Gate (distinct from the exterior fascia, no duplicate);
  // west face guides out to Hankyu Railway in authentic Hankyu maroon.
  const toJr = print(759, 180, (c, W, H) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, W, H)
    drawArrow(c, 58, H / 2, 74, 'up', '#ffffff')
    drawOperatorBadge(c, 154, H / 2, 84, 'JR')
    label(c, 'JR線のりば・御堂筋口', 222, 64, 52, '#ffffff', 780, 'left', 514)
    label(c, 'JR Lines · Midosuji Gate', 224, 128, 34, JR.darkMuted, 560, 'left', 514)
  })
  const toHankyu = print(759, 180, (c, W, H) => {
    const h = SIGN_THEMES.hankyu
    c.fillStyle = h.bg
    c.fillRect(0, 0, W, H)
    c.fillStyle = h.accent
    c.fillRect(0, 0, W, 8)
    drawArrow(c, 58, H / 2, 74, 'up', h.fg)
    drawOperatorBadge(c, 154, H / 2, 82, 'HK')
    label(c, '阪急電車・阪急うめだ本店', 220, 64, 48, h.fg, 760, 'left', 516)
    label(c, 'Hankyu Railway / Dept. Store', 222, 128, 32, h.sub, 560, 'left', 516)
  })
  b.block(143.681, 3.106, 40.114, 0.141, 0.704, 3.456, iron, steel)
  b.stamp(toJr, 143.759, 3.106, 40.114, 3.37, 0.662, side)
  b.stamp(toHankyu, 143.604, 3.106, 40.114, 3.37, 0.662, -side)
  for (const s of [-1, 1]) b.block(143.681, 3.566, 40.114 + s * 1.401, 0.034, 0.278, 0.038, iron, steel)
  const sign = b.at({ x: 136.756, z: 43.498, yaw: pi })
  sign.block(0, 3.078, 0, 6.191, 0.977, 0.167, iron, steel)
  sign.stamp(direction, 0, 3.078, 0.089, 6.106, 0.948)
  const backGate = print(1056, 162, (c, W, H) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, W, H)
    drawArrow(c, 64, H / 2, 76, 'up', '#ffffff')
    drawOperatorBadge(c, 162, H / 2, 86, 'JR')
    label(c, '大阪駅 御堂筋口', 234, 58, 60, '#ffffff', 780, 'left', 780)
    label(c, 'JR Osaka Station · Midosuji Gate', 236, 120, 34, JR.darkMuted, 560, 'left', 780)
  })
  sign.stamp(backGate, 0, 3.078, -0.089, 6.106, 0.948, pi)
  for (const s of [-1, 1]) sign.block(s * 2.651, 3.797, 0, 0.056, 0.533, 0.076, iron, steel)
  b.block(156.76, 0.027, 39.801, 0.621, 0.016, 3.877, 0xffffff, jrPbr().tactilePbr)
  for (let i = -3; i <= 3; i++)
    for (let j = -23; j <= 23; j++)
      b.round(156.76 + 0.08 * i, 0.043, 39.801 + 0.081 * j, 0.038, 0.018, 0xffffff, jrPbr().tactilePbr)
}

// Ventilated grey casework, flush aluminium sill and the tiled service
// riser on the stair side. Dimensions refer to the active front plane.
function housing(scene: T.Group, b: Shop, boards?: BoardRequest<VisionFrame>) {
  const led = new T.Group()
  led.name = 'Midosuji south screen'
  led.position.set(screen.x, screen.y, screen.z)
  led.rotation.y = screen.yaw
  scene.add(led)
  const h = screen.y
  const face = b.at(screen)
  const stoneMat = jrPbr().honedMarble
  const painted = jrPbr().paintedSteel
  face.block(0, 6.192, -1.279, 5.517, 4.47, 2.262, 0xbcbab4, steel)
  face.block(0, h, -0.124, 4.978, 3.046, 0.221, 0x212225, steel)
  face.block(0, 4.24, -1.296, 5.532, 0.489, 2.412, 0xf8f4ec, stoneMat)
  for (const z of [-0.12, -2.43]) {
    for (let i = -4; i <= 4; i++) face.block(i * 0.623, 6.224, z, 0.61, 4.438, 0.054, 0xe4e2da, stoneMat)
    for (let i = 0; i < 6; i++)
      face.block(0, 4.466 + i * 0.699, z + (z > -1 ? 0.024 : -0.024), 5.493, 0.014, 0.025, bronze, steel)
  }
  for (const s of [-1, 1]) {
    face.block(s * 2.451, h, -0.014, 0.077, 3.013, 0.057, 0xf5f6ea, steel)
    face.block(0, h + s * 1.478, -0.012, 4.968, 0.073, 0.052, 0xf5f6ea, steel)
    face.block(s * 2.65, 6.431, -0.09, 0.169, 3.994, 0.094, steelGray, steel)
    for (let i = 0; i < 23; i++)
      face.block(s * 2.628, 4.67 + i * 0.159, -0.037, 0.148, 0.064, 0.055, iron, steel)
  }
  face.block(0, 8.482, -1.225, 5.727, 0.073, 2.508, steelGray, steel)
  face.block(0, 8.395, -0.106, 5.677, 0.068, 0.24, 0x62625f, steel)
  const { x, z, width, depth, height } = pylon
  b.block(x, height / 2, z, width - 0.074, height, depth - 0.055, 0x8f9090, painted)
  const rows = 17
  for (let i = 0; i < rows; i++) {
    for (const s of [-1, 1]) {
      const y = ((i + 0.5) * height) / rows
      b.block(x + s * (width / 2 - 0.024), y, z, 0.047, height / rows - 0.013, depth - 0.04, 0xf8f4ec, stoneMat)
      b.block(x, y, z + s * (depth / 2 - 0.013), width - 0.066, height / rows - 0.013, 0.025, 0xf8f4ec, stoneMat)
    }
  }
  for (const s of [-1, 0, 1])
    b.block(x + width / 2, height / 2, z + s * 0.622, 0.019, height, 0.014, steelGray, steel)
  b.block(x, 0.188, z, width, 0.339, depth, iron, steel)
  b.block(x, 10.186, z, width + 0.022, 0.79, depth + 0.02, 0x666b6a, steel)
  for (let i = 0; i < 14; i++)
    b.block(x + width / 2 + 0.015, 9.843 + i * 0.052, z, 0.041, 0.022, depth + 0.03, 0xa4a5a5, steel)
  b.block(x, height + 0.018, z, width + 0.072, 0.056, depth + 0.093, 0xb8bcc1, steel)
  return grandVision(led, boards)
}

const lettering = ['京都', '神戸', '大阪', '北陸']
function wrap(i: number) {
  const map = canvas(1248, 862, (c) => {
    c.fillStyle = ['#9f3852', '#2a6688', '#80536d', '#2b726d'][i]
    c.fillRect(0, 0, 1248, 862)
    for (let k = 0; k < 2; k++) {
      const x = k * 624
      c.save()
      c.beginPath()
      c.rect(x, 0, 624, 862)
      c.clip()
      c.translate(x, 0)
      c.fillStyle = '#fff9ed'
      c.fillRect(0, 645, 624, 218)
      label(c, lettering[i], 312, 222, 139, '#ffedcb', 730, 'center')
      label(c, ['KYOTO', 'KOBE', 'OSAKA', 'HOKURIKU'][i], 312, 355, 62, '#fff7da', 720, 'center')
      for (let j = 0; j < 4; j++) {
        c.fillStyle = ['#edb680', '#b97f62', '#684054', '#34334b'][j]
        c.beginPath()
        c.moveTo(0, 647)
        for (let u = 0; u <= 624; u += 12)
          c.lineTo(u, 456 + j * 51 + 36 * Math.sin(u * 0.008 + j * 4 + i) + 18 * Math.cos(u * 0.021 + i * j))
        c.lineTo(624, 647)
        c.fill()
      }
      label(c, 'JR', 309, 723, 86, '#1460a3', 870, 'center')
      label(c, 'JR 西日本', 312, 806, 34, '#294457', 640, 'center')
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}
function columns(b: Shop) {
  const jacket = new T.CylinderGeometry(0.5, 0.5, 1, 36, 1, true)
  const stoneMat = jrPbr().honedMarble
  for (const [i, { x, z, w }] of southColumns.entries()) {
    b.round(x, 1.88, z, w - 0.066, 3.729, 0xf8f4ec, stoneMat)
    b.round(x, 0.218, z, w, 0.413, 0xb6bab9, steel)
    for (const y of [0.066, 0.375, 0.514, 2.747, 3.317]) b.round(x, y, z, w - 0.022, 0.034, steelGray, steel)
    b.round(x, 2.805, z, w - 0.009, 0.067, 0x4e5051, steel)
    b.round(x, 2.843, z, w - 0.012, 0.026, 0xfff8df, glow)
    b.block(x, 1.629, z, w - 0.028, 2.218, w - 0.028, 0xffffff, wrap(i), 0, 0, 0, jacket)
    b.round(x, 3.601, z, w + 0.036, 0.084, iron, steel)
    contact(b, x, 0, z, w * 2.74, w * 2.74)
  }
}

function crossSignal(parent: T.Group, b: Shop) {
  const x = 156.816,
    z = 45.916
  b.pipe(156.231, 3.38, 47.005, x, 3.38, z, 0.072, iron, steel)
  b.pipe(x, 3.38, z, x, 2.56, z, 0.052, iron, steel)
  b.block(x, 2.781, z, 0.252, 0.849, 0.447, 0x1c2122, steel)
  for (const s of [-1, 1]) {
    b.block(x + 0.125, 2.781 + s * 0.197, z, 0.078, 0.367, 0.363, 0x102321, jrPbr().paintedSteel)
    b.block(x + 0.198, 2.975 + s * 0.197, z, 0.213, 0.04, 0.429, 0x353c3d, steel)
  }
  function light(stop: boolean) {
    const g = new T.Group()
    g.name = stop ? 'Midosuji wait' : 'Midosuji walk'
    g.position.set(x + 0.172, 2.781 + (stop ? 0.197 : -0.197), z)
    g.rotation.y = side
    parent.add(g)
    const led = new Batch(g)
    const ink = stop ? 0xe81814 : 0x03be70
    led.dot(0, 0.102, 0, 0.049, 0.049, 0.01, ink, glow)
    led.block(0, 0.01, 0, 0.052, 0.127, 0.012, ink, glow)
    for (const s of [-1, 1]) {
      led.pipe(s * 0.022, -0.041, 0, s * (stop ? 0.028 : 0.081), -0.134, 0, 0.027, ink, glow)
      led.pipe(
        s * 0.021,
        0.048,
        0,
        s * (stop ? 0.045 : 0.091),
        stop ? -0.038 : 0.036 + s * 0.035,
        0,
        0.023,
        ink,
        glow,
      )
    }
    led.finish()
    return g
  }
  const wait = light(true),
    walk = light(false)
  return (time: number) => {
    const active = signalState(1, time) === 'green'
    wait.visible = !active
    walk.visible = active
  }
}

function trussEnclosure(b: Shop) {
  const q = b.at(southTruss)
  const { width, drop, headroom, end, sill } = southTruss
  const { length, from, to } = southBelts
  const grade = (to.y - from.y) / length, slope = Math.atan(grade)
  const toe = drop / grade, clearRun = length - end, satin = 0xbcbfbc
  // Close the low wedge in the flight's own coordinates. The stock metal
  // underframe continues above the new lining; neither reaches the treads.
  for (const d of [-1, 1]) {
    const x = d * width / 2
    const cheek = new T.Shape()
    cheek.moveTo(-d * toe, 0)
    cheek.lineTo(-d * end, 0)
    cheek.lineTo(-d * end, headroom + 0.16)
    cheek.lineTo(-d * toe, 0.16)
    cheek.closePath()
    q.block(x + d * 0.004, 0, 0, 1, 1, 1, 0xc6c0b4, stone, d * side, 0, 0, new T.ShapeGeometry(cheek))
    const mid = (length + toe * 0.5) / 2, span = (length - toe * 0.5) / Math.cos(slope)
    q.block(x + d * 0.02, mid * grade - 0.351, mid, 0.036, 0.531, span, satin, steel, 0, -slope)
    q.block(x + d * 0.03, mid * grade - 0.63, mid, 0.046, 0.038, span, iron, steel, 0, -slope)
    q.block(x + d * 0.028, mid * grade - 0.663, mid, 0.04, 0.018, span, 0xffdb9d, glow, 0, -slope)
    for (let i = 1; i < 5; i++) {
      const z = toe + (end - toe) * i / 5, h = z * grade - drop
      q.block(x + d * 0.009, h / 2, z, 0.013, h, 0.018, 0x726f67, steel)
    }
    q.block(x + d * 0.016, 0.095, (end + toe) / 2, 0.036, 0.19, end - toe, iron, steel)
    const z = end + clearRun / 2
    q.block(d * 1.03, grade * z - drop + 0.013, z, 0.081, 0.022,
      clearRun / Math.cos(slope) - 0.12, 0xffe4b9, glow, 0, -slope)
  }
  const pitch = clearRun / 6
  for (let i = 0; i < 6; i++) {
    const z = end + pitch * (i + 0.5)
    q.block(0, z * grade - drop + 0.067, z, width, 0.052, pitch / Math.cos(slope) - 0.014, satin, steel, 0, -slope)
  }

  // Recess the lockable leaves behind the end frame. A contrasting lit
  // stone return closes off the last few decimetres of low headroom.
  q.block(0, headroom / 2, end - 0.089, width, headroom + 0.095, 0.095, iron, steel)
  for (const d of [-1, 1]) {
    q.block(d * (width / 2 - 0.11), 1.067, end - 0.029, 0.22, 2.134, 0.061, satin, steel)
    q.block(d * 0.658, 1.266, end - 0.031, 1.286, 1.343, 0.033, 0xa6acae, steel)
    q.block(d * 0.124, 1.236, end - 0.018, 0.083, 0.21, 0.016, iron, steel)
    q.pipe(d * 0.124, 1.236, end - 0.012, d * 0.124, 1.236, end + 0.008, 0.041, steelGray, steel)
    for (let j = 0; j < 6; j++)
      q.block(d * 0.679, 1.613 + j * 0.043, end - 0.016, 0.839, 0.024, 0.017, iron, steel)
  }
  q.block(0, 2.048, end - 0.034, width - 0.438, 0.166, 0.068, satin, steel)
  q.block(0, 0.251, end + sill / 2, width - 0.06, 0.502, sill - 0.035, 0x5f6160, stone)
  q.block(0, 0.455, end + sill - 0.014, width - 0.128, 0.032, 0.021, 0xffce6a, glow)
  q.block(0, 0.51, end + sill / 2, width, 0.06, sill, 0xd9cfb8, stone)
}

function busGuide() {
  const routes = [
    ...cityBays.slice(7).map(p => [String(p.number), p.lines.join('　'), p.destination]),
    ['G', 'おりば専用', 'Alighting only'],
  ]
  return print(801, 637, (c, w, h) => {
    c.fillStyle = '#fffdf3'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#125846'
    c.fillRect(0, 0, w, 124)
    label(c, '大阪駅前', 31, 47, 62, '#fff', 750)
    label(c, 'OSAKA STATION', 35, 97, 29, '#fff', 610)
    label(c, '大阪シティバス', 762, 68, 49, '#fff', 640, 'right')
    for (const [i, [stop, line, to]] of routes.entries()) {
      const y = 183 + i * 95.6
      c.fillStyle = i % 2 ? '#d8e4df' : '#f2eee7'
      c.fillRect(21, y - 43, w - 42, 87)
      c.fillStyle = i === 4 ? '#747979' : '#13493d'
      c.fillRect(27, y - 37, 93, 74)
      label(c, stop, 73, y, 51, '#fff', 760, 'center')
      label(c, line, 151, y, 39, '#1d3867', 680, 'left', 183)
      label(c, to, 371, y, 33, '#292c31', 620, 'left', 384)
    }
  })
}
function busArcade(b: Shop) {
  const { length, tip, north } = wallEast
  const width = 3.434 * Math.sin(wallEast.yaw)
  const track = b.at(wallEast)
  const center = width - 1.064
  const green = 0x548b7c
  const plaster = archPlasterMat()
  const stoneMat = jrPbr().honedMarble
  const painted = jrPbr().paintedSteel
  // The narrow asphalt strip under the railway shares its continuous
  // guidance line with the sheltered waiting edge beside the bus stops.
  track.block(0, 3.846, center, length, 0.153, 5.823, 0xe0ddd2, plaster)
  track.block(0, 0.018, width, length, 0.024, 0.333, 0xffffff, jrPbr().tactilePbr)
  for (let i = -2; i <= 2; i++) track.block(0, 0.034, width + i * 0.066, length, 0.014, 0.024, 0xffffff, jrPbr().tactilePbr)
  track.block(0, 1.873, -0.112, length, 3.731, 0.164, 0xe8e2d4, stoneMat)
  track.block(0, 0.2, -0.038, length, 0.359, 0.071, 0x79746a, steel)
  track.block(0, 1.33, -0.033, length, 0.128, 0.063, green, painted)
  const segments = 26,
    pitch = length / segments
  const directory = busGuide()
  const staff = plaque('関係者以外立入禁止', '', '#fff', '#373a3e', 318, 57)
  const waiting = print(427, 132, (c, W, H) => {
    c.fillStyle = '#0f4c81'
    c.fillRect(0, 0, W, H)
    drawPictogram(c, 58, H / 2, 74, 'bus', '#ffffff', '#0f4c81')
    label(c, 'バスのりば', 112, 46, 46, '#ffffff', 760, 'left', 298)
    label(c, 'City Bus', 114, 96, 28, '#d9ecff', 580, 'left', 298)
  })
  const makeArcadeSign = (jp: string, en: string) =>
    print(838, 152, (c, W, H) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, W, H)
      drawArrow(c, 56, H / 2, 68, 'up', '#ffffff')
      drawOperatorBadge(c, 146, H / 2, 76, 'JR')
      label(c, jp, 206, 54, 52, '#ffffff', 780, 'left', 606)
      label(c, en, 208, 114, 30, JR.darkMuted, 560, 'left', 606)
    })
  const toSouth = makeArcadeSign('大阪駅 御堂筋南口', 'Midosuji South Gate')
  const toNorth = makeArcadeSign('大阪駅 御堂筋北口', 'Midosuji North Gate')
  for (let i = 0; i < segments; i++) {
    const u = ((i + 0.5) / segments - 0.5) * length
    track.block(u, 3.754, center, pitch - 0.029, 0.051, 5.758, 0xd7d4c9, plaster)
    for (const v of [0.54, 4.468]) {
      track.block(u, 3.68, v, pitch - 0.055, 0.123, 0.308, 0x777976, steel)
      track.block(u, 3.603, v, pitch - 0.111, 0.032, 0.189, 0xfff8df, glow)
    }
    for (let j = 0; j < 5; j++) {
      track.block(u - pitch / 2 + (j * pitch) / 5, 1.837, -0.027, 0.009, 3.651, 0.02, 0x736f67, steel)
      track.block(u - pitch / 2 + (j * pitch) / 5, 3.709, center, 0.017, 0.045, 5.751, steelGray, steel)
    }
    if (i % 4 === 2) {
      track.block(u, 1.82, -0.031, 2.131, 1.716, 0.113, iron, steel)
      track.stamp(directory, u, 1.823, 0.029, 2.045, 1.617)
      track.block(u, 2.732, 0.027, 2.158, 0.055, 0.077, 0xfff4e0, glow)
      track.light(u, 1.776, 0.036, 2.867, 2.648)
    } else if (i % 5 === 3) {
      track.block(u, 1.319, -0.024, 1.634, 2.517, 0.083, 0x656561, steel)
      for (const s of [-1, 1]) {
        track.block(u + 0.396 * s, 1.335, 0.014, 0.776, 2.422, 0.037, 0xafb5b1, steel)
        track.block(u + 0.123 * s, 1.141, 0.045, 0.044, 0.345, 0.036, 0x4c5652, steel)
      }
      track.stamp(staff, u - 0.397, 1.676, 0.036, 0.584, 0.107)
    } else {
      track.block(u, 1.992, -0.058, pitch - 0.355, 1.604, 0.127, iron, steel)
      track.block(u, 2.016, 0.002, pitch - 0.512, 1.427, 0.029, 0x7d877f, steel)
      for (let j = 0; j < 4; j++)
        track.block(u + (j - 1.5) * 0.683, 2.009, 0.03, 0.024, 1.539, 0.041, 0x484b49, steel)
      for (let j = 0; j < 16; j++)
        track.block(u, 1.373 + j * 0.084, 0.017, pitch - 0.417, 0.026, 0.018, 0xa3aba6, steel)
      track.block(u, 1.189, 0.038, pitch - 0.328, 0.059, 0.043, 0x345c52, steel)
    }
  }
  for (const p of busPiers) {
    const pillar = b.at(p)
    pillar.block(0, 1.976, 0, 0.816, 3.88, 0.714, 0xf8f4ec, stoneMat)
    pillar.block(0, 0.179, 0, 0.84, 0.357, 0.738, 0x7a726a, steel)
    pillar.block(0, 1.316, 0, 0.841, 0.284, 0.74, green, painted)
    for (const y of [0.723, 1.673, 2.608, 3.498]) pillar.block(0, y, 0, 0.825, 0.015, 0.728, bronze, steel)
    for (const d of [-1, 1]) {
      pillar.stamp(waiting, 0, 2.258, d * 0.36, 0.581, 0.188, d > 0 ? 0 : pi)
    }
  }
  // Hang the north-facing pair in the clear gap beyond the bay 11 pier,
  // not through the perpendicular stop blade and the cantilever roof.
  for (const u of [-15.46, 13.27, 34.18]) {
    track.block(u, 3.036, 3.302, 0.111, 0.537, 2.951, iron, steel)
    track.stamp(toSouth, u + 0.063, 3.036, 3.302, 2.918, 0.51, side)
    track.stamp(toNorth, u - 0.063, 3.036, 3.302, 2.918, 0.51, -side)
    for (const v of [2.241, 4.34]) track.block(u, 3.571, v, 0.036, 0.533, 0.04, steelGray, steel)
  }
  const len = tip - wallStart
  b.block((tip + wallStart) / 2, 1.927, north + 0.086, len, 3.815, 0.172, 0xe6dfd2, stoneMat)
  b.block((tip + wallStart) / 2, 1.327, north + 0.015, len, 0.151, 0.074, green, painted)
  for (let i = 0; i < 13; i++)
    b.block(wallStart + ((i + 0.5) * len) / 13, 2.363, north + 0.009, 0.172, 0.96, 0.029, 0x828279, steel)
}

export function midoStreetArt(scene: T.Scene, boards?: BoardRequest<VisionFrame>) {
  const g = new T.Group()
  g.name = 'JR Midosuji South'
  scene.add(g)
  const b = new Shop(g)
  southRoof(b)
  trussEnclosure(b)
  columns(b)
  busArcade(b)
  const show = housing(g, b, boards)
  const signal = crossSignal(g, b)
  b.compile()
  return (time: number, p: Pos) => {
    g.visible = p.y >= -1 && p.y < 36 && Math.hypot(p.x - 153, p.z - 43) < 271
    if (!g.visible) return
    show(time)
    signal(time)
  }
}
