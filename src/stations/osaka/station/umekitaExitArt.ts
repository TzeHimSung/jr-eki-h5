import { Group, type Object3D } from 'three'
import { Batch, glow, label, steel } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { localPoint, runAtRise, underpassHeight, type Pos } from '../../../core/world.ts'
import {
  JR,
  drawArrow,
  drawPictogram,
  hangingLightbox,
  signMaterial,
  umedaFaceMaterial,
  type Ink,
} from '../signage/index.ts'
import { umekitaFrame } from './jrGateLayout.ts'
import { umekitaExits } from './umekitaExits.ts'

type Exit = (typeof umekitaExits)[number]
const pi = Math.PI,
  metal = 0xa8b1b8,
  graphite = 0x313a45,
  led = 0xfff6dd
const name = 'うめきた地下口',
  garden = 'うめきたグリーンプレイス'

function exitNumber(c: Ink, left: number, w: number, h: number, a: Exit) {
  c.fillStyle = JR.exitBg
  c.fillRect(left, 0, w, h)
  label(c, '出口', left + w * 0.177, h * 0.33, h * 0.365, JR.exitInk, 800, 'center', w * 0.274)
  label(c, 'Exit', left + w * 0.177, h * 0.715, h * 0.231, JR.exitInk, 680, 'center', w * 0.237)
  label(c, String(a.no), left + w * 0.481, h * 0.535, h * 0.76, JR.exitInk, 880, 'center', w * 0.232)
  c.fillStyle = JR.darkBg
  c.fillRect(left + w * 0.641, h * 0.412, w * 0.297, h * 0.388)
  label(c, a.code, left + w * 0.789, h * 0.605, h * 0.211, JR.darkInk, 740, 'center', w * 0.269)
}

function junction(root: Group) {
  const b = new Batch(root)
  const [one, two] = umekitaExits
  const hall = umekitaFrame
  const [x, z] = localPoint(hall.x, hall.z, hall.yaw, 7.8, 1.86)
  const w = 6.536,
    h = 0.764
  const front = signMaterial(
    'umekita-street-junction',
    w,
    h,
    (c, W, H) => {
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, W, H)
      exitNumber(c, W * 0.086, W * 0.265, H, two)
      exitNumber(c, W * 0.651, W * 0.265, H, one)
      drawArrow(c, W * 0.045, H * 0.51, H * 0.456, 'left', JR.exitInk)
      drawArrow(c, W * 0.953, H * 0.51, H * 0.456, 'right', JR.exitInk)
      c.fillStyle = JR.whiteBg
      c.fillRect(W * 0.346, 0, W * 0.308, H)
      label(c, garden, W * 0.5, H * 0.347, H * 0.297, JR.exitInk, 720, 'center', W * 0.285)
      label(c, 'Umekita Green Place', W * 0.5, H * 0.735, H * 0.173, JR.exitInk, 620, 'center', W * 0.29)
    },
    {
      role: 'exit',
      theme: 'jrDark',
      lit: true,
      name: 'Umekita street exits',
      texts: ['出口2', two.code, '出口1', one.code, garden],
    },
  )
  const back = umedaFaceMaterial(
    { jp: name + '・21–24番のりば', en: 'Umekita Underground Gate · Tracks 21–24', badges: ['JR'], arrow: 'up' },
    w,
    h,
    'jrDark',
    'Umekita street to gate',
  )
  hangingLightbox(b, { x, z, y: -2.842, w, h, rot: hall.yaw - pi / 2, front, back, ceilingY: -1.756 })

  // Approach from the work booths. The white/black Grand Green sign
  // to its right is the straight, level route; only this branch rises.
  const [u, v] = localPoint(hall.x, hall.z, hall.yaw, 11.428, -15.15)
  const width = 3.835,
    height = 0.76
  const turn = signMaterial(
    'umekita-street-2-turn',
    width,
    height,
    (c, W, H) => {
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, W, H)
      drawArrow(c, W * 0.091, H * 0.499, H * 0.481, 'upLeft', JR.exitInk)
      drawPictogram(c, W * 0.263, H * 0.503, H * 0.522, 'stairs', JR.exitInk, JR.exitBg)
      exitNumber(c, W * 0.354, W * 0.621, H, two)
    },
    {
      role: 'exit',
      lit: true,
      name: 'Umekita Exit 2 stair branch',
      theme: 'jrDark',
      texts: ['出口2', two.code, 'Exit 2'],
    },
  )
  const toGate = umedaFaceMaterial(
    { jp: name, en: 'Umekita Underground Gate', arrow: 'up', badges: ['JR'] },
    width,
    height,
    'jrDark',
    'Umekita work booth turn',
  )
  hangingLightbox(b, {
    x: u,
    z: v,
    y: -2.62,
    w: width,
    h: height,
    rot: hall.yaw,
    front: turn,
    back: toGate,
    ceilingY: -1.731,
  })
  b.finish()
}

function portalFaces(a: Exit, w: number, h: number) {
  const prefix = 'umekita-street-' + a.no
  const lower = signMaterial(
    prefix + '-foot',
    w,
    h,
    (c, W, H) => {
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, W, H)
      drawArrow(c, H * 0.463, H * 0.502, H * 0.489, 'up', JR.exitInk)
      const start = H * 0.891
      exitNumber(c, start, H * 2.613, H, a)
      if (a.no === 1) {
        const k = W * 0.633
        label(c, garden, k, H * 0.316, H * 0.257, JR.exitInk, 720, 'center', W * 0.316)
        label(c, 'Umekita Green Place', k, H * 0.664, H * 0.166, JR.exitInk, 620, 'center', W * 0.353)
        drawPictogram(c, W * 0.862, H * 0.5, H * 0.539, 'taxi', JR.exitInk, JR.exitBg)
      }
      drawPictogram(
        c,
        W - 0.49 * H,
        H * 0.497,
        H * 0.572,
        a.no === 2 ? 'stairs' : 'escalatorUp',
        JR.exitInk,
        JR.exitBg,
      )
    },
    {
      name: 'Umekita Exit ' + a.no + ' to street',
      role: 'exit',
      theme: 'jrDark',
      lit: true,
      texts: ['出口' + a.no, a.code, 'Exit ' + a.no],
    },
  )
  const upper = signMaterial(
    prefix + '-street',
    w,
    h,
    (c, W, H) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, W, H)
      drawArrow(c, H * 0.468, H * 0.502, H * 0.491, 'down', JR.darkInk)
      c.fillStyle = JR.jrBlue
      c.fillRect(H * 0.918, H * 0.15, H * 0.705, H * 0.702)
      label(c, 'JR', H * 1.268, H * 0.507, H * 0.409, JR.darkInk, 850, 'center', H * 0.6)
      const left = H * 1.739,
        fit = W - left - H * 0.998
      label(c, '大阪駅 ' + name, left, H * 0.34, H * 0.361, JR.darkInk, 790, 'left', fit)
      label(c, 'JR Osaka Sta. · Umekita Underground Gate', left, H * 0.747, H * 0.179, JR.darkMuted, 650, 'left', fit)
      c.fillStyle = JR.exitBg
      c.fillRect(W - H * 0.796, H * 0.144, H * 0.676, H * 0.721)
      label(c, String(a.no), W - H * 0.458, H * 0.507, H * 0.587, JR.exitInk, 850, 'center', H * 0.54)
    },
    {
      name: 'Umekita Gate · Entrance ' + a.no,
      role: 'wayfinding',
      theme: 'jrDark',
      lit: true,
      texts: ['大阪駅', name, 'Umekita Underground Gate', a.code],
    },
  )
  const marker = signMaterial(
    prefix + '-blade',
    0.68,
    2.124,
    (c, W, H) => {
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, W, H)
      drawPictogram(c, W * 0.5, H * 0.156, W * 0.54, a.no === 1 ? 'escalatorUp' : 'stairs', JR.exitInk, JR.exitBg)
      label(c, '出口', W * 0.5, H * 0.321, H * 0.122, JR.exitInk, 760, 'center', W * 0.867)
      label(c, 'Exit', W * 0.5, H * 0.438, H * 0.083, JR.exitInk, 630, 'center', W * 0.804)
      label(c, String(a.no), W * 0.5, H * 0.655, H * 0.295, JR.exitInk, 880, 'center', W * 0.744)
      c.fillStyle = JR.darkBg
      c.fillRect(W * 0.116, H * 0.842, W * 0.768, H * 0.106)
      label(c, a.code, W * 0.5, H * 0.896, H * 0.066, JR.darkInk, 700, 'center', W * 0.661)
    },
    { name: 'Umekita stair cheek ' + a.no, role: 'exit', theme: 'jrDark', lit: true, texts: ['出口' + a.no, a.code] },
  )
  return { upper, lower, marker }
}

// The transport renderer owns treads, balustrades and the three-sided
// landing rail. This layer only closes the upper reveals and headhouse.
function buildPortal(parent: Object3D, a: Exit) {
  const g = new Group()
  parent.add(g)
  g.position.copy(a.r.from)
  g.rotation.y = a.yaw
  g.name = 'Umekita street ' + a.no
  const b = new Batch(g)
  const { w, length: run } = a.r
  const first = a.no === 1
  const head = first ? 3.352 : 3.276,
    signH = first ? 0.717 : 0.623
  const width = 2 * w - 0.176
  const { upper, lower, marker } = portalFaces(a, width, signH)
  const soffit = runAtRise(a.r, underpassHeight)
  const span = first ? 5.155 : 3.434,
    streetEnd = run - 0.681
  const centre = streetEnd - span / 2
  for (const s of [-1, 1]) {
    const x = s * w
    // Silver cheeks end before a walker can pass under the high tread.
    b.block(x, 3.006, soffit / 2, 0.103, 5.973, soffit - 0.041, metal, steel)
    const tail = run - soffit
    b.block(x, 4.451, soffit + tail / 2, 0.096, 3.068, tail, 0x899397, steel)
    b.block(x, 5.891, run / 2, 0.118, 0.163, run, 0x667681, steel)
    for (let j = 0; j < Math.ceil(tail / 1.565); j++) {
      const start = soffit + (j * tail) / Math.ceil(tail / 1.565)
      b.block(x, 4.437, start, 0.109, 3.041, 0.033, 0x606870, steel)
    }
    b.block(x, 1.44, 0.18, 0.139, 2.84, 0.248, graphite, steel)
    b.block(x, 1.479, 0.042, 0.114, 2.737, 0.035, 0xf9bd21, jrPbr().paintedSteel)
    b.block(x + s * 0.059, 1.545, 0.716, 0.019, 2.193, 0.729, graphite, steel)
    b.wall(x + s * 0.073, 1.545, 0.716, 0.68, 2.124, (s * pi) / 2, marker)
    b.block(x, 2.685, soffit / 2, 0.129, 0.031, soffit - 0.271, 0xffedc7, glow)
    for (let k = 1; k < Math.ceil(soffit / 1.43); k++)
      b.block(x, 2.858, (soffit * k) / Math.ceil(soffit / 1.43), 0.114, 5.622, 0.021, 0x606870, steel)
    // Raised glass fins and the upper lightbox remain outside both
    // walking shoulders. The existing parapet ends at y=1.12.
    b.block(x, 7.976, centre, 0.035, 1.699, span, ARCH_GLASS_COLOR, archGlass())
    for (const i of [0, 1, 2, 3]) {
      const z = streetEnd - (i * span) / 3
      b.block(x, 7.489, z, 0.097, 2.963, 0.088, metal, steel)
      b.block(x - s * 0.054, 8.076, z, 0.015, 1.539, 0.047, 0x4a565a, steel)
    }
    for (const y of [7.144, 8.837]) b.block(x, y, centre, 0.098, 0.069, span + 0.091, metal, steel)
  }
  b.block(0, head, 0.083, 2 * w + 0.084, signH + 0.097, 0.201, graphite, steel)
  b.wall(0, head, -0.025, width, signH, pi, lower)
  b.block(0, head - signH / 2 - 0.053, 0.164, width, 0.026, 0.073, led, glow)
  // Continue the lining down to the public concourse, just above
  // the first transverse ceiling rails. Do not close the upper run.
  const depth = first ? 4.417 : 2.631
  b.block(0, 4.472, depth / 2, 2 * w - 0.076, 0.112, depth, metal, steel)
  b.block(0, 5.236, depth - 0.035, 2 * w - 0.079, 1.499, 0.068, 0x8d989d, steel)
  b.block(0, 4.061, 0.073, 2 * w - 0.078, 0.699, 0.102, metal, steel)
  for (const s of [-1, 1]) b.block(s * w * 0.693, 4.406, depth / 2, 0.07, 0.029, depth - 0.164, led, glow)
  const gap = first ? 0.519 : 0.251
  b.block(0, 0.018, -0.674 - gap / 2, 0.321, 0.019, gap, 0xffffff, jrPbr().tactilePbr)
  for (let i = 0; i < 4; i++) b.block((i - 1.5) * 0.069, 0.034, -0.675 - gap / 2, 0.019, 0.014, gap, 0xffffff, jrPbr().tactilePbr)
  // Aoba Plaza already has a suspended JR entrance sign over bank 1.
  // A low numbered edge leaves that name visible from the plaza.
  const scale = first ? 0.624 : 1
  const height = first ? 8.594 : 9.084
  const band = signH * scale
  b.block(0, height, streetEnd, 2 * w + 0.048, band + 0.096, 0.24, graphite, steel)
  if (first) {
    for (const s of [-1, 1]) b.block(s * w * 0.83, 8.888, streetEnd, 0.064, 0.434, 0.122, metal, steel)
  }
  b.wall(0, height, streetEnd + 0.127, width * scale, band, 0, upper)
  b.block(0, height - band / 2 - 0.058, streetEnd, width, 0.026, 0.124, led, glow)
  // A silver soffit over the last steps. The reverse face is a
  // direction marker for the plaza, not a second ticket line.
  b.block(0, 9.113, centre - 0.101, 2 * w + 0.11, 0.141, span - 0.19, 0xb6b7b5, steel)
  for (const s of [-1, 1]) b.block(s * w * 0.727, 9.024, centre - 0.139, 0.084, 0.033, span - 0.431, led, glow)
  const street = umedaFaceMaterial(
    { jp: garden, en: 'Umekita Green Place', arrow: 'up', floor: '1F' },
    width,
    signH,
    'jrDark',
    'Umekita Exit ' + a.no + ' to plaza',
  )
  b.wall(0, height, streetEnd - 0.128, width * scale, band, pi, street)
  b.finish()
  return g
}

export function umekitaExitArt(parent: Object3D) {
  const signs = new Group()
  signs.name = 'Umekita access direction signs'
  parent.add(signs)
  junction(signs)
  const banks = umekitaExits.map((a) => ({ a, g: buildPortal(parent, a) }))
  return (p: Pos) => {
    const d = Math.hypot(p.x - umekitaFrame.x, p.z - umekitaFrame.z)
    signs.visible = p.y >= -7.5 && p.y <= 0.2 && d < 102
    for (const { a, g } of banks)
      g.visible = p.y >= -7.5 && p.y <= 12.5 && Math.hypot(p.x - a.r.from.x, p.z - a.r.from.z) < 124
  }
}
