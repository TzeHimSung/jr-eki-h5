import * as T from 'three'
import { Batch, canvas, contact, glow, label, moduleCanvas, random, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { airportCoach } from './airportCoach.ts'
import { cafeDoors } from '../../station/deliDetails.ts'
import {
  busCoach,
  guideU,
  bayBench,
  busFront,
  busKerb,
  herbisAxis,
  herbisBays,
  herbisEntry,
  herbisRoad,
  inHerbis,
  lobbyGlass,
  busRailing,
  waiting,
} from './herbisLayout.ts'
import { ticketWall } from './herbisTickets.ts'
import { downlight, glaze, pi, plaque, print, Shop, side } from '../interiors/interiorArt.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { tactile } from '../underground/metroTactile.ts'
import { drinks, lockerBay } from '../north/northServices.ts'
import { drawArrow, drawPictogram } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass, frostedBandMat } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addAlabasterPendant, polishedBlackGraniteRoundMat } from './herbisWalk.ts'

const red = 0xb72340,
  crimson = '#bc213f',
  metal = 0xbbbbb5,
  charcoal = 0x393839,
  pearl = 0xdddbcf
const sheet = new T.PlaneGeometry()
const weather = moduleCanvas(768, 768, (c) => {
  const rand = random(6891)
  c.fillStyle = '#585659'
  c.fillRect(0, 0, 768, 768)
  const colors = ['#915a47', '#ad7056', '#86544a', '#9c624f', '#885245', '#aa7661', '#745349']
  for (let i = 0; i < 24; i++)
    for (let j = -1; j < 24; j++) {
      const x = i * 32,
        y = j * 32
      c.fillStyle = colors[Math.floor(rand() * colors.length)]
      c.fillRect(x + 0.58, y + 0.58, 30.81, 30.81)
      c.fillStyle = '#f9cfb043'
      c.fillRect(x + 0.58, y + 0.58, 30.8, 0.91)
      c.fillStyle = '#4631249c'
      c.fillRect(x + 30.41, y + 0.56, 0.92, 30.91)
    }
  for (let i = 0; i < 33000; i++) {
    c.fillStyle = rand() < 0.5 ? '#32272528' : '#ffe6ca28'
    c.fillRect(rand() * 768, rand() * 768, 0.8 + rand() * 2.35, 1.77)
  }
})
weather.wrapS = weather.wrapT = T.RepeatWrapping
weather.repeat.set(13, 1.24)
weather.anisotropy = 8
const pavers = new T.MeshStandardMaterial({ map: weather, roughness: 0.647, metalness: 0.126 })
const fascia = new T.MeshStandardMaterial({
  roughness: 0.244,
  metalness: 0.193,
  emissive: 0x2c0003,
  map: moduleCanvas(256, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512)
    for (const [stop, tone] of [
      [0, '#811025'],
      [0.1, '#d33850'],
      [0.28, '#c02a40'],
      [0.8, '#a2132e'],
      [1, '#79122a'],
    ] as const)
      g.addColorStop(stop, tone)
    c.fillStyle = g
    c.fillRect(0, 0, 256, 512)
    for (let k = 0; k < 32; k++) {
      c.fillStyle = '#ed9ba91c'
      c.fillRect(k * 8, 0, 3, 512)
      c.fillStyle = '#4109161c'
      c.fillRect(k * 8 + 6, 0, 2, 512)
    }
  }),
})

function median(parent: T.Group) {
  // w623352502, between the through lane and the bus-only pullout.
  const outline = [
    [-10.202, -11.766],
    [3.463, -12.381],
    [16.707, -11.133],
    [15.213, -8.691],
    [2.717, -9.448],
    [-9.213, -9.032],
  ]
  const g = new T.Group()
  g.name = 'Herbis planted median'
  parent.add(g)
  const b = new Batch(g),
    { trees, lights, lightMat, mat, shrubbery } = greeneryKit(g)
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  const curb = new T.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false }).rotateX(-side)
  const { flamedGranite } = jrPbr()
  b.block(0, -0.124, 0, 1, 1, 1, 0x9c9e9b, flamedGranite, 0, 0, 0, curb)
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i],
      [X, Z] = outline[(i + 1) % outline.length]
    b.pipe(x, 0.139, z, X, 0.139, Z, 0.123, 0xb8b8b2, flamedGranite, true)
  }
  const r = random(6250)
  for (const [i, x] of [-6.755, 2.057, 11.084].entries()) {
    const z = i === 2 ? -10.143 : -10.497
    const h = 0.88 + 0.196 * r()
    const kind = i === 1 ? 0 : 3
    b.block(x, 0.119, z, 0.806, h, 0.753, 0xd7d4bd, mat, i * 2.47, 0, 0, trees[kind])
    b.block(x, 0.119, z, 0.806, h, 0.753, 0xffd482, lightMat, i * 2.47, 0, 0, lights[kind])
    contact(b, x, 0.135, z, 2.83, 1.575)
    for (const s of [-1, 1]) {
      b.pipe(x + s * 0.556, 0.173, z, x, 1.624, z, 0.067, 0x78563e)
      b.block(x + s * 0.222, 0.94, z, 0.112, 0.067, 0.108, 0x382d29)
    }
  }
  for (let i = 0; i < 37; i++) {
    const u = i * 0.63 - 8.983
    const v = u < 2 ? -10.448 : -10.561 + (u - 2) * 0.065
    for (const s of [-1, 1])
      b.block(
        u,
        0.132,
        v + 0.472 * s,
        0.652,
        0.54 + 0.255 * r(),
        0.645,
        0xb0c695,
        mat,
        r() * pi,
        0,
        0,
        shrubbery,
      )
  }
  b.finish()
}

function apron(b: Shop) {
  const polygon = herbisRoad.map(([x, z]) => {
    const [u, v] = inHerbis(x, z)
    return new T.Vector2(u, -v)
  })
  const drive = new T.ShapeGeometry(new T.Shape(polygon)).rotateX(-side)
  const rep = canvas(256, 256, (c) => {
    const r = random(120)
    c.fillStyle = '#414043'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 12077; i++) {
      c.fillStyle = i % 2 ? '#16171853' : '#e2ded82c'
      c.fillRect(256 * r(), 256 * r(), 1.27, 1.27)
    }
  })
  rep.wrapS = rep.wrapT = T.RepeatWrapping
  rep.repeat.set(0.24, 0.24)
  const paving = new T.MeshStandardMaterial({ map: rep, roughness: 0.89 })
  b.block(0, busCoach.y, 0, 1, 1, 1, 0xffffff, paving, 0, 0, 0, drive)
  for (const x of [-18.112, 1.34, 22.38]) {
    for (const u of [-0.17, 0.17]) b.block(x + u, busCoach.y + 0.005, -2.424, 0.124, 0.009, 2.881, 0xe9e4d4)
    b.block(x + 6.17, busCoach.y + 0.005, -3.879, 11.583, 0.009, 0.093, 0xe6e2dc)
  }
  b.block(0.683, -0.013, busKerb + 0.033, 48.586, 0.084, 0.216, 0xa9a69e)
  b.block(0.684, 0.008, busKerb - 0.13, 48.573, 0.038, 0.162, 0x55524c, steel)
  for (let i = 0; i < 42; i++) {
    b.block(i * 1.156 - 23, 0.009, busKerb - 0.014, 0.022, 0.047, 0.273, charcoal)
  }
  for (const r of busRailing) {
    const n = Math.ceil(r.length / 2.03),
      rail = b.at(r)
    for (let i = 0; i <= n; i++) {
      if (r.yaw && i === 0) continue
      const x = r.length * (i / n - 0.5)
      rail.round(x, 0.48, 0, 0.082, 0.96, metal, steel)
      rail.round(x, 0.051, 0, 0.123, 0.102, charcoal, steel)
    }
    for (const h of [0.316, 0.654, 0.946])
      rail.pipe(-r.length / 2, h, 0, r.length / 2, h, 0, h > 0.9 ? 0.061 : 0.042, metal, steel)
    if (r.yaw) rail.block(0, -0.034, -0.061, r.length, 0.099, 0.231, 0xada9a0)
  }
  const { u, v } = bayBench
  b.block(u, 0.35, v, 1.779, 0.128, 0.152, charcoal, steel)
  for (const s of [-1, 1]) {
    b.block(u + s * 0.696, 0.189, v, 0.084, 0.379, 0.312, metal, steel)
    b.block(u + s * 0.696, 0.048, v, 0.211, 0.085, 0.446, charcoal, steel)
  }
  for (const d of [-0.62, 0, 0.62]) {
    b.soft(u + d, 0.453, v, 0.596, 0.087, 0.486, 0x837461)
    b.soft(u + d, 0.672, v - 0.195, 0.596, 0.34, 0.067, 0x87755f, solid, 0, -0.118)
    b.block(u + d, 0.365, v - 0.103, 0.1, 0.189, 0.16, metal, steel)
  }
  const z = 1.153
  b.block(2.633, 0.008, 1.974, 52.56, 5.232, 1, 0xffffff, pavers, 0, -side, 0, sheet)
  tactile(b, -23.52, z, 30.161, z)
  for (const { u } of herbisBays) tactile(b, u + 1.311, z - 0.104, u + 1.311, busKerb + 0.302)
  tactile(b, guideU, z + 0.099, guideU, 3.651)
  tactile(b, 30.161, z - 0.123, 30.161, -1.543)
  const warning = (x: number, z: number) => {
    b.block(x, 0.042, z, 0.517, 0.014, 0.514, 0xefbe35)
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        b.block(x + i * 0.092, 0.057, z + j * 0.092, 0.043, 0.016, 0.043, 0xffda55)
  }
  for (const x of [...herbisBays.map((p) => p.u + 1.311), guideU, 30.161]) warning(x, z)
  warning(guideU, 3.643)
}
function poles(b: Shop) {
  const stop = print(184, 477, (c, w, h) => {
    c.fillStyle = '#efede7'
    c.fillRect(0, 0, w, h)
    label(c, 'ハービス大阪', 92, 32, 21, '#24292b', 620, 'center', 159)
    label(c, 'BUS TERMINAL', 92, 61, 16, '#24292b', 610, 'center')
    c.fillStyle = crimson
    c.fillRect(23, 84, 138, 2)
    c.strokeStyle = crimson
    c.lineWidth = 10
    c.beginPath()
    c.arc(92, 258, 62, 0, 2 * pi)
    c.moveTo(46, 212)
    c.lineTo(138, 304)
    c.stroke()
    c.fillStyle = '#37383c'
    c.fillRect(54, 261, 79, 10)
    c.fillRect(51, 232, 5, 21)
    label(c, '禁 煙', 92, 360, 27, '#222427', 700, 'center')
    label(c, 'NO SMOKING', 92, 395, 16, '#303135', 700, 'center')
  })
  const hang = plaque('空港バス・高速バス', 'AIRPORT & EXPRESSWAY BUS', crimson, '#fff', 554, 119)
  for (const { u, v, no } of herbisBays) {
    b.block(u, 1.236, v, 0.337, 2.463, 0.453, 0x9ea4a1, steel)
    b.block(u, 0.093, v, 0.356, 0.189, 0.47, charcoal, steel)
    b.block(u, 2.328, v, 0.344, 0.488, 0.46, red, glaze)
    const badge = plaque(String(no), 'のりば', crimson, 'white', 168, 174)
    for (const s of [-1, 1]) {
      b.stamp(badge, u + s * 0.176, 2.322, v, 0.422, 0.454, s * side)
      b.stamp(stop, u + s * 0.171, 1.514, v, 0.416, 1.092, s * side)
      b.block(u, 0.568, v + s * 0.229, 0.312, 0.656, 0.014, 0xb7b9b4)
    }
    b.stamp(badge, u, 2.333, v + 0.236, 0.327, 0.406)
    b.block(u, 3.023, 0.383, 0.178, 0.463, 1.906, 0x8c1933, steel)
    for (const s of [-1, 1]) {
      b.stamp(badge, u + s * 0.093, 3.028, 0.392 + s * 0.681, 0.456, 0.436, s * side)
      b.stamp(hang, u + s * 0.093, 3.028, 0.392 - s * 0.239, 1.339, 0.429, s * side)
      b.block(u, 3.546, 0.392 + s * 0.643, 0.054, 0.693, 0.064, metal, steel)
    }
  }
}

function arcade(b: Shop) {
  const mid = 3.481
  const plaster = archPlasterMat()
  const { brushedBronze } = oscRetailPbr()
  const { paintedSteel } = jrPbr()
  const blackRound = polishedBlackGraniteRoundMat()
  b.block(mid, 4.917, 2.097, 53.88, 1.985, 5.831, pearl, plaster)
  b.block(mid, 3.827, 2.115, 53.842, 0.181, 5.921, 0xc8bbab, steel)
  b.block(mid, 4.102, -0.819, 53.84, 0.382, 0.131, 0xe8e4dc, plaster)
  b.block(mid, 5.062, -0.884, 53.825, 1.546, 0.119, 0xb2b0a6, plaster)
  b.block(mid, 5.881, -0.867, 53.876, 0.166, 0.245, 0xe0ded5, steel)
  b.block(mid, 4.295, -0.906, 53.857, 0.057, 0.076, warm, glow)
  b.block(mid, 3.74, -0.503, 53.816, 0.045, 0.092, 0xf8f3e8, glow)
  for (let i = 0; i <= 41; i++) {
    const x = mid + (i - 20.5) * 1.311
    b.block(x, 3.726, 2.115, 0.018, 0.022, 5.759, 0x8c837a, paintedSteel)
    b.block(x, 5.056, -0.949, 0.023, 1.59, 0.028, metal, steel)
    if (i % 2 === 0) {
      downlight(b, x + 0.316, 3.709, 0.572, 0.244)
      downlight(b, x + 0.316, 3.709, 3.609, 0.195)
    }
  }
  // Crisp white architectural cross-beams & alabaster bowl pendants along HERBIS bus arcade
  // (tucked cleanly at v <= 3.62 so the v >= 3.72 fascia signage band remains unobstructed)
  for (let i = 0; i < 8; i++) {
    const bx = -19.2 + i * 6.5
    b.block(bx, 3.715, 1.44, 0.26, 0.07, 4.3, 0xf8f6f0, plaster)
    b.block(bx, 3.676, 1.44, 0.08, 0.014, 4.26, 0xffffff, brushedBronze)
    if (i < 7) addAlabasterPendant(b, bx + 3.25, 3.736, 1.92, 0.34, 0.28)
  }
  for (let j = 0; j < 39; j++) b.block(mid, 3.727, 1.651 + j * 0.031, 53.766, 0.034, 0.014, 0x625c58, paintedSteel)
  // Mirror-gloss black granite column with brushed bronze rings & base/capital bands
  b.round(26.614, 1.864, 3.304, 0.491, 3.728, 0xffffff, blackRound)
  for (let j = 0; j < 19; j++) b.round(26.614, 0.142 + 0.188 * j, 3.304, 0.496, 0.008, 0xffffff, brushedBronze)
  for (const y of [0.111, 3.63]) b.round(26.614, y, 3.304, 0.512, 0.16, 0xffffff, brushedBronze)
}

function redPanels(b: Shop) {
  function facing(a: number, c: number) {
    const count = Math.ceil((c - a) / 1.205)
    for (let i = 0; i < count; i++) {
      const u = a + ((i + 0.5) * (c - a)) / count
      b.block(u, 1.883, busFront + 0.083, (c - a) / count - 0.008, 3.73, 0.166, 0xffffff, fascia)
      b.block(u - ((c - a) / count) * 0.5, 1.897, busFront, 0.019, 3.711, 0.026, metal, steel)
    }
    b.block((a + c) / 2, 0.091, busFront - 0.027, c - a, 0.183, 0.07, metal, steel)
    b.block((a + c) / 2, 3.664, busFront - 0.022, c - a, 0.085, 0.073, metal, steel)
  }
  facing(-22.57, -5.919)
  facing(-1, waiting.left)
  facing(waiting.right, 29.655)
  const plaster = archPlasterMat()
  const { honedMarble } = jrPbr()
  b.block(-3.455, 3.262, busFront + 0.061, 5.008, 0.926, 0.146, 0xffffff, fascia)
  b.block(-22.67, 2.821, 5.547, 0.12, 5.686, 2.027, pearl, plaster, -0.135)
  b.block(29.69, 2.839, 3.847, 0.101, 5.724, 1.58, pearl, plaster)
  const title = print(1696, 135, (c, w, h) =>
    label(c, 'HERBIS OSAKA BUS TERMINAL', w / 2, h * 0.5, 103, '#fff9ee', 450, 'center', w - 22),
  )
  b.stamp(title, 16.99, 0.863, busFront - 0.024, 9.68, 0.765, pi)
  const guide = print(1464, 462, (c, w) => {
    label(c, '空港バス・高速バスのりば', 31, 52, 68, '#fffcf6', 570, 'left', 940)
    label(c, '（ハービス OSAKA）', 793, 56, 53, '#fffcf6', 540)
    label(c, 'AIRPORT LIMOUSINE  /  EXPRESSWAY BUS', 34, 119, 35, '#ffe6df', 520)
    c.fillStyle = '#fffcf6'
    c.fillRect(32, 159, w - 64, 3)
    for (const [x, s, en] of [
      [33, '空港バス', 'AIRPORT LIMOUSINE'],
      [711, '高速バス', 'EXPRESSWAY BUS'],
    ] as const) {
      c.fillStyle = '#f7eee4'
      c.fillRect(x + 2, 192, 31, 31)
      label(c, s, x + 52, 204, 44, 'white', 720)
      label(c, en, x + 52, 248, 27, '#ffeae4')
    }
    for (const [i, [jp, en]] of [
      ['関西国際空港', 'Kansai International Airport'],
      ['大阪（伊丹）空港', 'Osaka Airport (Itami)'],
      ['徳島・鳴門', 'Tokushima / Naruto'],
      ['大洲・宇和島', 'Ozu / Uwajima'],
    ].entries()) {
      const x = i < 2 ? 38 : 720,
        y = 309 + (i % 2) * 84
      if (i < 2) {
        c.fillStyle = '#fff9ec'
        c.fillRect(x, y - 15, 86, 45)
        label(c, i ? 'ITM' : 'KIX', x + 43, y + 9, 32, crimson, 720, 'center')
      } else label(c, i === 2 ? '徳島' : '愛媛', x + 37, y + 9, 30, '#ffe1df', 640, 'center')
      label(c, jp, x + 116, y, 38, 'white', 600)
      label(c, en, x + 116, y + 39, 23, '#fff4eb')
    }
  })
  b.stamp(guide, 18.348, 2.209, busFront - 0.03, 6.637, 1.855, pi)
  const lobbyWay = print(376, 100, (c, w, h) => {
    label(c, '待合ロビー', 14, h * 0.36, 42, '#fff3ec', 720, 'left', w - 98)
    label(c, 'Waiting Room', 14, h * 0.74, 24, '#ffe2d8', 560, 'left', w - 98)
    drawArrow(c, w - 42, h * 0.5, 50, 'right', '#fff3ec')
  })
  b.stamp(lobbyWay, 13.259, 1.933, busFront - 0.026, 2.375, 0.635, pi)
  const direction = print(840, 80, (c, w, h) => {
    c.fillStyle = crimson
    c.fillRect(0, 0, w, h)
    label(c, 'バス案内所 / きっぷうりば', 20, h * 0.36, 36, '#ffffff', 760, 'left', w - 104)
    label(c, 'Bus Information / Tickets', 20, h * 0.76, 21, '#ffe4de', 560, 'left', w - 104)
    drawArrow(c, w - 44, h * 0.5, 48, 'right', '#ffffff')
  })
  b.stamp(direction, 16.859, 3.385, busFront - 0.029, 4.022, 0.383, pi)
  const list = print(575, 456, (c, w, h) => {
    c.fillStyle = '#f6f2e7'
    c.fillRect(0, 0, w, h)
    label(c, '運行のご案内', 26, 42, 41, crimson)
    const rand = random(8144)
    for (let row = 0; row < 9; row++) {
      const y = 91 + row * 38
      c.fillStyle = '#a6a6a0'
      c.fillRect(17, y + 30, 541, 1)
      c.fillStyle = row % 2 ? '#27638e' : '#a63849'
      c.fillRect(19, y, 117, 25)
      for (let n = 0; n < 2; n++)
        for (let i = 0; i < 21; i++) {
          c.fillStyle = '#444849'
          c.fillRect(154 + 18 * i, y + n * 12, 5 + 8 * rand(), 9)
        }
    }
  })
  for (const [k, x] of [-13.917, -16.35].entries()) {
    b.block(x, 1.835, busFront - 0.053, 2.285, 1.917, 0.134, metal, steel)
    b.stamp(list, x, 1.83, busFront - 0.126, 2.206, 1.742, pi)
    b.block(x, 2.83, busFront - 0.09, 2.31, 0.073, 0.189, 0xf6f0ed, glow)
    b.light(x, 2.184, busFront - 0.135, 2.133, 1.216, pi)
  }
  for (const [a, c] of [
    [22.811, 25.723],
    [25.805, 28.721],
  ]) {
    const x = (a + c) * 0.5
    b.block(x, 1.337, busFront - 0.021, c - a, 2.641, 0.087, 0x394345, steel)
    for (const d of [-1, 1]) {
      b.block(x + d * 0.733, 1.285, busFront - 0.081, 1.397, 2.439, 0.031, 0x536668, glaze)
      b.block(x + d * 0.079, 1.288, busFront - 0.14, 0.041, 0.87, 0.071, metal, steel)
      b.block(x + d * 0.725, 1.123, busFront - 0.106, 1.382, 0.043, 0.018, 0xf6f5ef)
    }
  }
  b.block(25.749, 2.937, busFront - 0.049, 6.36, 0.579, 0.133, 0xffffff, honedMarble)
  b.stamp(
    plaque('HERBIS PLAZA  ent', '', '#e8e5db', '#453830', 969, 112),
    25.741,
    2.947,
    busFront - 0.124,
    5.567,
    0.526,
    pi,
  )
  const chart = print(364, 427, (c, w, h) => {
    c.fillStyle = '#ede6db'
    c.fillRect(0, 0, w, h)
    label(c, 'ご案内', 182, 37, 47, '#514a44', 760, 'center')
    label(c, 'INFORMATION', 182, 88, 27, '#3f3933', 550, 'center')
    c.fillStyle = '#645f57'
    c.fillRect(25, 209, 311, 4)
    for (const [i, bay] of herbisBays.entries()) {
      const x = 40 + 128 * i
      c.fillStyle = crimson
      c.fillRect(x - 17, 132, 42, 49)
      label(c, String(bay.no), x + 4, 157, 33, 'white', 710, 'center')
      c.fillRect(x + 3, 178, 3, 33)
    }
    for (const [x, txt] of [
      [80, 'ATM'],
      [150, 'きっぷ'],
      [248, '待合室'],
    ] as const) {
      c.fillStyle = '#53666b'
      c.fillRect(x - 32, 241, 68, 52)
      label(c, txt, x, 267, 20, 'white', 680, 'center', 62)
    }
    label(c, 'バスのりば   /   B1', w / 2, 366, 27, '#28221e', 670, 'center')
  })
  b.block(guideU, 1.391, 4.351, 0.784, 1.161, 0.121, 0xffffff, honedMarble)
  b.block(guideU, 0.537, 4.313, 0.614, 1.072, 0.089, charcoal, steel)
  b.stamp(chart, guideU, 1.451, 4.284, 0.723, 0.918, pi)
  for (const u of [-0.279, -0.017, 0.24])
    for (const x of [-1, 0, 1])
      for (const y of [-1, 1])
        b.round(guideU + u + 0.016 * x, 1.103 + 0.012 * y, 4.28, 0.011, 0.018, metal, steel)
}
function waitingRoom(b: Shop) {
  const { left, right, back } = waiting
  const center = (left + right) * 0.5,
    width = right - left
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  const frit = frostedBandMat()
  const { brushedBronze, travertine } = oscRetailPbr()
  const { paintedSteel } = jrPbr()
  b.block(center, 3.691, 8.271, width + 0.16, 0.139, 7.529, 0xf2eee5, plaster)
  b.block(center, 1.843, back + 0.065, width, 3.699, 0.144, 0xffffff, travertine)
  for (const u of [left, right]) {
    const s = u === left ? -1 : 1
    b.block(u + s * 0.046, 1.84, 8.265, 0.116, 3.707, 7.455, 0xeae6dc, plaster)
    b.block(u - s * 0.016, 0.123, 8.254, 0.071, 0.246, 7.359, charcoal, paintedSteel)
    for (let j = 1; j < 6; j++)
      b.block(u - s * 0.019, 1.823, busFront + j * 1.217, 0.038, 3.591, 0.018, 0xffffff, brushedBronze)
  }
  for (let j = 0; j < 4; j++) {
    b.block(1.622 + j * 2.86, 3.584, 8.263, 0.153, 0.071, 6.012, 0xb9b7b5, steel)
    b.block(1.622 + j * 2.86, 3.542, 8.254, 0.092, 0.025, 5.926, 0xfff2d7, glow)
  }
  for (const [a, c] of lobbyGlass) {
    const w = c - a,
      mid = (a + c) / 2
    b.block(mid, 1.364, busFront, w, 2.72, 0.053, ARCH_GLASS_COLOR, lowIron)
    b.block(mid, 0.427, busFront, w, 0.804, 0.087, red, glaze)
    b.block(mid, 1.155, busFront, w, 0.056, 0.069, 0xf2f4f5, frit)
    for (let j = 0; j <= Math.ceil(w / 1.45); j++) {
      b.block(a + (j * w) / Math.ceil(w / 1.45), 1.373, busFront, 0.062, 2.747, 0.153, metal, steel)
    }
  }
  b.block(center, 3.153, busFront, width, 0.969, 0.178, red, glaze)
  b.block(herbisEntry.u, 2.744, busFront + 0.185, 4.858, 0.161, 0.214, metal, steel)
  b.stamp(
    plaque('待合ロビー', 'Waiting Room', crimson, '#fffcf6', 544, 132),
    herbisEntry.u,
    3.173,
    busFront - 0.094,
    2.861,
    0.652,
    pi,
  )
  b.stamp(
    plaque('営業時間   4:30 – 22:30', 'OPEN HOURS', crimson, 'white', 489, 113),
    7.322,
    3.19,
    busFront - 0.092,
    2.317,
    0.538,
    pi,
  )
  const ticketsWay = print(472, 109, (c, w, h) => {
    c.fillStyle = crimson
    c.fillRect(0, 0, w, h)
    drawArrow(c, 48, h * 0.5, 54, 'left', '#ffffff')
    label(c, 'バスきっぷうりば', 92, h * 0.37, 42, '#ffffff', 760, 'left', w - 110)
    label(c, 'BUS TICKETS', 92, h * 0.76, 24, '#ffe6e0', 580, 'left', w - 110)
  })
  b.stamp(ticketsWay, 7.686, 3.166, busFront + 0.095, 2.71, 0.624)
  // Mirrors the waiting bench and lockers reserved in herbisLayout.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const x = 8.3 + 0.637 * (j - 2.5),
        z = 8.53 + s * 0.305
      b.soft(x, 0.482, z, 0.612, 0.095, 0.522, 0x473f3b)
      b.soft(x, 0.777, z - s * 0.237, 0.614, 0.594, 0.071, 0x94374b)
      b.block(x, 0.424, z, 0.619, 0.038, 0.527, metal, steel)
      if (j % 2 === 0)
        b.pipe(x - 0.31, 0.393, z - 0.06 * s, x - 0.31, 0.663, z - 0.06 * s, 0.038, metal, steel)
    }
    b.block(8.3, 0.369, 8.53 + s * 0.242, 3.858, 0.088, 0.134, metal, steel)
    for (const x of [6.836, 8.3, 9.771])
      b.block(x, 0.209, 8.53 + s * 0.242, 0.154, 0.419, 0.29, charcoal, steel)
  }
  for (let j = 0; j < 4; j++)
    lockerBay(b.at({ x: 1.469 + j * 1.645, z: 11.618, yaw: pi }), 1.643, j, 'コインロッカー', j === 0)
  drinks(
    b,
    [8.203, 9.483].map((x) => ({ x, z: 11.53, yaw: pi, width: 1.214 })),
  )
  const wc = b.at({ x: right, z: 6.811, yaw: -side })
  wc.block(0, 1.168, 0, 1.472, 2.33, 0.092, 0x6a6762, steel)
  wc.block(0.081, 1.119, 0.04, 1.133, 2.214, 0.073, 0xdadbcf)
  const wcSign = print(392, 100, (c, w, h) => {
    c.fillStyle = '#243a47'
    c.fillRect(0, 0, w, h)
    drawPictogram(c, 50, h * 0.5, 58, 'wheelchair', '#ffffff', '#243a47')
    label(c, '多目的トイレ', 96, h * 0.38, 38, '#ffffff', 740, 'left', w - 112)
    label(c, 'Accessible Toilet', 96, h * 0.75, 22, '#d8e4ec', 560, 'left', w - 112)
  })
  wc.stamp(wcSign, 0, 2.155, 0.081, 1.308, 0.335)
  wc.block(-0.734, 1.117, 0.079, 0.132, 0.259, 0.051, 0x96a6a5, steel)
  wc.block(-0.732, 1.117, 0.121, 0.071, 0.13, 0.017, 0x8bddb0, glow)
}
export function herbisTerminal(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'HERBIS Osaka Bus Terminal'
  g.position.set(herbisAxis.x, 0, herbisAxis.z)
  g.rotation.y = herbisAxis.yaw
  scene.add(g)
  median(g)
  const b = new Shop(g)
  apron(b)
  arcade(b)
  poles(b)
  redPanels(b)
  waitingRoom(b)
  ticketWall(b)
  const detail = b.compile()
  const entrance = new T.Group()
  entrance.position.set(herbisEntry.u, 0, busFront)
  entrance.rotation.y = pi
  g.add(entrance)
  const doors = cafeDoors(entrance, 0, herbisEntry.half)
  const bus = new T.Group()
  bus.name = 'Herbis KIX coach'
  bus.position.set(busCoach.u, busCoach.y, busCoach.v)
  bus.rotation.y = -side
  g.add(bus)
  const coach = new Batch(bus)
  airportCoach(coach, 'KIX')
  contact(coach, 0, 0, 0, 3.141, 13.175)
  coach.finish()
  return (p: Pos) => {
    const [u, v] = inHerbis(p.x, p.z)
    const distance = Math.hypot(u, v)
    g.visible = p.y > -1.5 && p.y < 64 && distance < 224
    if (!g.visible) return false
    detail.visible = distance < 92
    doors(herbisEntry.u - u, busFront - v, p.y)
    return true
  }
}
