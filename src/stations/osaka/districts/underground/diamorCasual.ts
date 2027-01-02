import * as T from 'three'
import { moduleCanvas, contact, glow, label, random, steel } from '../../../../core/art.ts'
import { localPoint } from '../../../../core/world.ts'
import { back, casualEdge, casualLeases, casualPiers, diamorExits, diamondPoint } from './diamorLayout.ts'
import { downlight, glaze, pi, plaque, print, Shop, side } from '../interiors/interiorArt.ts'
import { tactile } from './metroTactile.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { drawArrow, drawOperatorBadge } from '../../signage/index.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const cream = 0xf0e5d2,
  pewter = 0x888582,
  leaf = 0xb89b69,
  charcoal = 0x35312c
const bright = 0xfff2d6
const alabaster = new T.MeshStandardMaterial({
  roughness: 0.28,
  metalness: 0.066,
  map: moduleCanvas(384, 512, (c) => {
    const rand = random(1833)
    c.fillStyle = '#efe3d1'
    c.fillRect(0, 0, 384, 512)
    for (let i = 0; i < 255; i++) {
      const y = rand() * 553 - 17
      c.strokeStyle = i % 3 ? '#a3836012' : '#fffcf130'
      c.lineWidth = rand() * 1.47
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(116, y + rand() * 35, 180, y - rand() * 35, 384, y + rand() * 9)
      c.stroke()
    }
  }),
})

const overhead = print(1012, 169, (c, w, h) => {
  c.fillStyle = '#322e29'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#bfa46d'
  c.fillRect(0, 0, w, 9)
  drawArrow(c, 84, 88, 76, 'up', '#f8d78d')
  label(c, 'カジュアルストリート', 494, 62, 58, '#fffdf7', 700, 'center')
  label(c, 'Casual Street', 494, 127, 34, '#e7d7ac', 550, 'center')
  label(c, 'DIAMOR', 873, 86, 35, '#fff5d9', 650, 'center', 188)
})
const facing = print(849, 167, (c, w, h) => {
  c.fillStyle = '#2d2b28'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#bfa46d'
  c.fillRect(0, 0, w, 9)
  drawArrow(c, 64, 88, 72, 'up', '#f8d78d')
  drawOperatorBadge(c, 162, 88, 76, 'HS')
  label(c, '円形広場　阪神大阪梅田駅', 515, 62, 48, '#fffce8', 700, 'center', 590)
  label(c, 'Circular Plaza / Hanshin Osaka-Umeda', 515, 126, 26, '#e5d9be', 540, 'center', 590)
})
const eastGuide = plaque('ディアモール大阪', 'DIAMOR OSAKA', '#35312c', '#fffbe9', 542, 94)
const fire = plaque('消火栓', '', '#eee3d1', '#bc3c30', 162, 55)
const backplate = plaque('地上出口', 'Exit to street', '#3b362d', '#fffbed', 412, 136)
const passage = (ref: string) =>
  print(819, 161, (c, w, h) => {
    c.fillStyle = '#302d29'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffd400'
    c.fillRect(0, 0, w, 9)
    drawArrow(c, 68, 86, 74, 'up', '#ffd400')
    label(c, ref, 323, 84, 65, '#fffcf6', 740, 'center', 361)
    label(c, '地上出口', 648, 56, 46, '#fffaf5', 680, 'center')
    label(c, 'Street Level', 648, 117, 33, '#ead6a2', 530, 'center')
  })
const guide = (v: number) =>
  print(317, 433, (c, w, h) => {
    c.fillStyle = '#f4eee2'
    c.fillRect(0, 0, w, h)
    label(c, 'DIAMOR OSAKA', w * 0.5, 31, 32, '#50433b', 660, 'center')
    const path = [
      [67, 78],
      [95, 131],
      [92, 316],
      [266, 316],
      [211, 213],
      [95, 131],
      [257, 76],
    ]
    for (const [i, color] of ['#9d968e', '#fef8f0'].entries()) {
      c.lineJoin = 'round'
      c.lineWidth = i ? 23 : 47
      c.strokeStyle = color
      c.beginPath()
      for (const [x, y] of path) c.lineTo(x, y)
      c.stroke()
    }
    const stores = ['#ebac4d', '#e19985', '#9bb87c', '#81b0ae', '#b6ae74']
    for (let i = 0; i < 7; i++) {
      c.fillStyle = stores[i % 5]
      c.fillRect(68, 155 + i * 19, 15, 17)
      c.fillRect(106 + 21 * i, 327, 19, 12)
      c.fillRect(128 + i * 16, 130 - i * 5.5, 16, 10)
    }
    c.fillStyle = '#cb3d34'
    c.beginPath()
    const here = 158 + v * 1.78
    c.arc(91, here, 10, 0, pi * 2)
    c.fill()
    label(c, '現在地', 135, here + 1, 15, '#954536', 680)
    label(c, 'カジュアルストリート', w / 2, 386, 21, '#554531', 640, 'center')
    label(c, 'Casual Street', w / 2, 414, 16, '#5e4c40', 530, 'center')
  })

function services(b: Shop) {
  for (const [x, v, angle] of [
    [0.99, 13.094, pi],
    [-2.233, 49.673, side],
    [3.622, 52.006, -side],
  ]) {
    const q = b.at({ x, z: v, yaw: angle })
    q.block(0, 1.412, 0, 0.748, 2.731, 0.076, 0xad9f8d, steel)
    q.block(0, 1.419, 0.046, 0.722, 2.69, 0.028, 0xeadeca)
    q.block(0, 1.121, 0.064, 0.706, 0.013, 0.021, 0x847461)
    q.stamp(fire, 0, 1.645, 0.067, 0.362, 0.12)
    for (const k of [-1, 1]) {
      q.block(0.252 * k, 0.611, 0.081, 0.039, 0.137, 0.027, pewter, steel)
      q.oval(
        k * 0.118,
        1.378,
        0.104,
        0.098,
        0.097,
        0.077,
        k === 1 ? 0x99271e : 0xe93516,
        k === 1 ? glaze : glow,
      )
    }
  }
  for (const [x, v, angle] of [
    [2.396, 9.46, 0],
    [-2.239, 47.182, side],
    [3.582, 44.984, -side],
  ]) {
    const q = b.at({ x, z: v, yaw: angle })
    q.block(0, 1.567, 0, 0.76, 1.036, 0.081, charcoal, steel)
    q.stamp(guide(v), 0, 1.567, 0.044, 0.7, 0.962)
    q.light(0, 1.889, 0.061, 1.218, 1.614)
  }
}
function links(b: Shop) {
  const plaster = archPlasterMat()
  const { brushedBronze, champagneLimestone, travertine } = oscRetailPbr()
  const { flamedGranite, paintedSteel, tactilePbr } = jrPbr()
  for (const [i, ref] of ['D-33', 'D-39・D-41'].entries()) {
    const a = casualLeases[i][1],
      c = casualLeases[i + 1][0],
      m = (a + c) * 0.5
    const width = c - a
    for (const [v, d] of [
      [a, -1],
      [c, 1],
    ]) {
      b.block(5.068, 1.976, v, 2.814, 3.962, 0.092, 0xffffff, travertine)
      b.block(5.059, 0.146, v, 2.819, 0.296, 0.155, 0xffffff, brushedBronze)
      b.block(6.341, 1.994, v + d * 0.037, 0.216, 3.996, 0.118, leaf, steel)
      b.block(6.453, 1.997, v + d * 0.037, 0.026, 3.93, 0.039, 0xffedca, glow)
    }
    b.block(4.681, 3.704, m, 3.584, 0.916, width + 0.033, 0xffffff, champagneLimestone)
    b.block(6.394, 3.136, m, 0.182, 0.719, width + 0.072, charcoal, steel)
    b.stamp(passage(ref), 6.491, 3.147, m, width - 0.08, 0.684, side)
    b.stamp(eastGuide, 6.294, 3.107, m, width - 0.315, 0.473, -side)
    b.block(6.379, 2.763, m, 0.142, 0.026, width - 0.19, bright, glow)
    for (const x of [4.289, 5.754]) for (const k of [-1, 1]) downlight(b, x, 3.221, m + k * 0.882, 0.163)
    tactile(b, i ? -0.859 : 0.012, m, 6.442, m)
    tactile(b, 6.442, m, 9.036, m, 0.041)
    for (const x of [9.031, i ? -0.859 : 0.012]) {
      const y = x > casualEdge ? 0.041 : 0
      b.block(x, y + 0.041, m, 0.554, 0.021, 0.555, 0xeeaf39, tactilePbr)
      for (let j = -3; j <= 3; j++)
        for (let l = -3; l <= 3; l++) b.round(x + j * 0.075, y + 0.055, m + l * 0.075, 0.041, 0.014, 0xffd74b)
    }
  }
  tactile(b, 0, 10.181, 0, 11.265)
  tactile(b, -0.859, 32.756, -0.859, 64.814)
  tactile(b, -0.859, 32.756, 1.728, 32.756)
  tactile(b, -0.859, 64.814, 2.277, 64.814)
  for (const [u, v, z] of [
    [1.728, 32.756, 33.533],
    [2.277, 64.814, 64.041],
  ])
    tactile(b, u, v, u, z)
  // Close the returns around the D-33 turn and the recessed shops.
  b.block(2.485, 2.048, 9.397, 2.41, 4.104, 0.072, 0xffffff, travertine)
  b.block(1.152, 2.049, 13.19, 4.942, 4.116, 0.144, 0xffffff, travertine)
  b.block(-1.359, 2.054, 11.283, 0.116, 4.108, 3.799, 0xffffff, travertine)
  b.block(1.17, 0.116, 13.114, 4.895, 0.233, 0.073, 0x9b968e, flamedGranite)
  b.block(-1.294, 0.116, 11.27, 0.052, 0.233, 3.744, 0x9b968e, flamedGranite)
  b.block(0.077, 3.783, 11.286, 6.009, 0.145, 3.608, 0xf2ece0, plaster)
  b.block(1.146, 3.683, 11.289, 4.697, 0.083, 0.119, bright, glow)
  for (const [a, c] of [
    [30.519, 46.395],
    [50.797, 67.146],
  ]) {
    b.block(back + 0.023, 2.111, (a + c) / 2, 0.073, 4.228, c - a, 0xffffff, champagneLimestone)
    b.block(back - 0.018, 0.161, (a + c) / 2, 0.044, 0.304, c - a, 0xffffff, brushedBronze)
    b.block(back - 0.015, 3.234, (a + c) / 2, 0.037, 0.041, c - a, 0xffefd4, glow)
    for (let z = a; z < c; z += 1.392) b.block(back - 0.023, 1.758, z, 0.027, 2.969, 0.013, 0xffffff, brushedBronze)
  }
  for (const [v, s] of [
    [30.558, 1],
    [67.13, -1],
  ]) {
    b.block(0.612, 2.136, v, 6.04, 4.255, 0.082, 0xffffff, travertine)
    b.stamp(backplate, 0.53, 2.975, v + s * 0.05, 1.744, 0.489, s > 0 ? 0 : pi)
  }
  for (const [x, z, w, d] of [
    [-1.055, 48.848, 2.65, 36.6],
    [1.956, 48.719, 3.524, 11.526],
    [1.918, 32.27, 3.39, 3.301],
    [1.855, 65.244, 3.53, 3.593],
  ]) {
    b.block(x, 3.993, z, w, 0.181, d, 0xf1eadc, plaster)
  }
  for (let i = 0; i < 14; i++) {
    const z = 31.782 + i * 2.622
    b.block(-1.002, 3.854, z, 1.607, 0.046, 0.222, 0x77716a, paintedSteel)
    b.block(-1.002, 3.816, z, 1.496, 0.041, 0.154, bright, glow)
  }
  for (const z of [32, 44.37, 48.61, 52.817, 65.801]) downlight(b, 1.836, 3.884, z)
  // Seal D-33, D-39, D-41 B1→1F stairwells cleanly up to 0.00 in diamond local coordinates
  for (const r of diamorExits) {
    const [lx0, lz0] = diamondPoint(r.from.x, r.from.z)
    const [lx1, lz1] = diamondPoint(r.to.x, r.to.z)
    const lyaw = Math.atan2(lx1 - lx0, lz1 - lz0)
    addWellCollar(b, {
      x0: -(r.w + 0.1),
      x1: r.w + 0.1,
      z0: -0.72,
      z1: r.length + 0.32,
      yLo: 4.06,
      yHi: 5.995,
      outset: 0.02,
      thickness: 0.16,
      wallColor: 0xffffff,
      trimColor: 0xffffff,
      wallMaterial: travertine,
      trimMaterial: brushedBronze,
      origin: { x: lx0, z: lz0, yaw: lyaw },
    })
    const spanW = 2 * (r.w + 0.13)
    const [nx, nz] = localPoint(lx0, lz0, lyaw, 0, -0.4)
    b.block(nx, 5.955, nz, spanW, 0.05, 0.68, 0xf2ece0, plaster, lyaw)
    const [sx, sz] = localPoint(lx0, lz0, lyaw, 0, r.length + 0.2)
    b.block(sx, 5.955, sz, spanW, 0.05, 0.28, 0xf2ece0, plaster, lyaw)
  }
  services(b)
}

function arcade(b: Shop) {
  const { mat, shrubbery } = greeneryKit(b.parent)
  const plaster = archPlasterMat()
  const { brushedBronze, champagneLimestone, travertine } = oscRetailPbr()
  const { honedMarble } = jrPbr()
  for (const { x, z } of casualPiers) {
    b.round(x, 1.872, z, 1.025, 3.743, 0xffffff, alabaster)
    b.round(x, 0.107, z, 1.13, 0.197, 0x977345, steel)
    b.round(x, 0.226, z, 1.106, 0.042, 0xebd69e, steel)
    b.round(x, 3.594, z, 1.102, 0.144, 0xf3e8d6, alabaster)
    b.round(x, 3.711, z, 1.195, 0.124, 0xb29967, steel)
    b.round(x, 3.806, z, 1.263, 0.073, bright, glow)
    contact(b, x, 0.015, z, 2.153, 2.153)
  }
  const start = -2.656,
    pitch = 3.65
  for (let j = 0; j < 21; j++) {
    const z = start + (j + 0.5) * pitch
    b.block(8.649, 4.074, z, 4.376, 0.184, pitch - 0.012, 0xf3ece0, plaster)
    b.block(8.73, 3.969, z, 3.19, 0.042, 0.138, bright, glow)
    b.block(10.312, 3.929, z, 0.16, 0.242, pitch, 0xffffff, travertine)
    b.block(10.22, 3.84, z, 0.04, 0.036, pitch - 0.04, 0xffecc6, glow)
    for (const x of [6.836, 10.543]) downlight(b, x, 3.976, z + 0.989, 0.163)
    for (let k = -6; k < 6; k++) {
      const y = (m: number) => 4.164 - 0.359 * (m / 6) ** 2
      const x = 12.784 + (k + 0.5) * 0.351
      const roll = Math.atan2(y(k + 1) - y(k), 0.351)
      b.block(
        x,
        (y(k) + y(k + 1)) * 0.5,
        z,
        0.359 / Math.cos(roll),
        0.104,
        pitch,
        0xf3ece0,
        plaster,
        0,
        0,
        roll,
      )
      b.block(
        x,
        (y(k) + y(k + 1)) * 0.5 - 0.077,
        z - pitch / 2,
        0.357 / Math.cos(roll),
        0.077,
        0.122,
        0xb5a88c,
        steel,
        0,
        0,
        roll,
      )
      if (j % 2 === 0)
        b.block(
          x,
          (y(k) + y(k + 1)) * 0.5 - 0.119,
          z - pitch / 2,
          0.357 / Math.cos(roll),
          0.019,
          0.073,
          0xffecc1,
          glow,
          0,
          0,
          roll,
        )
    }
  }
  const bays = 13,
    panel = (60.239 - 13.523) / bays
  for (let i = 0; i < bays; i++) {
    const z = 13.523 + (i + 0.5) * panel
    // The east side is a blind wall clad in warm Sienna Italian marble & travertine, not duplicate stores.
    b.block(14.737, 2.011, z, 0.071, 4.03, panel - 0.012, 0xf8e2d2, honedMarble)
    for (const y of [0.173, 0.839, 1.735, 2.629]) {
      b.block(14.689, y, z, 0.036, y < 0.2 ? 0.234 : 0.014, panel, 0xffffff, brushedBronze)
    }
    b.block(14.684, 1.871, z - panel / 2, 0.01, 3.423, 0.026, 0xffffff, brushedBronze)
    b.block(14.56, 2.684, z, 0.385, 0.277, 2.817, 0xffffff, travertine)
    b.block(14.357, 2.494, z, 0.066, 0.028, 2.814, bright, glow)
    for (let i = 0; i < 7; i++)
      b.block(
        14.48,
        2.809,
        z + (i - 3) * 0.389,
        0.455,
        0.477,
        0.493,
        0x90b587,
        mat,
        i * 1.76,
        0,
        0,
        shrubbery,
      )
    for (let i = 0; i < 9; i++)
      b.block(14.36, 3.526, z + i * 0.071 - 0.298, 0.03, 0.286, 0.031, 0x82776a, steel)
  }
  b.block(8.672, 0.022, 35.01, 4.384, 0.026, 75.31, 0xffffff, champagneLimestone)
  for (let j = 0; j < 105; j++) {
    for (let k = 0; k < 3; k++)
      b.block(
        6.853 + (2 * k + (j % 2)) * 0.717,
        0.038,
        -2.284 + j * 0.716,
        0.704,
        0.013,
        0.706,
        0xebe6da,
        glaze,
      )
  }
  for (const x of [6.554, 10.901]) b.block(x, 0.041, 35.012, 0.074, 0.018, 75.362, 0x826b55, steel)
  tactile(b, 9.031, -2.165, 9.031, 72.587, 0.035)
  for (const z of [1.583, 57.076]) {
    b.block(8.784, 3.291, z, 4.411, 0.741, 0.159, charcoal, steel)
    b.stamp(overhead, 8.784, 3.291, z - 0.085, 4.315, 0.699, pi)
    b.stamp(facing, 8.784, 3.291, z + 0.085, 4.315, 0.699)
    for (const k of [-1, 1]) b.block(8.784 + k * 1.716, 3.783, z, 0.039, 0.679, 0.044, pewter, steel)
  }
}
export function casualPassage(g: T.Group) {
  const b = new Shop(g)
  links(b)
  arcade(b)
  b.compile()
}
