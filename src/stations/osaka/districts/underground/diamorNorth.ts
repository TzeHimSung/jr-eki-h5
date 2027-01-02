import * as T from 'three'
import { applyInstancedWorldUv, moduleCanvas, glow, label, random, steel } from '../../../../core/art.ts'
import { localPoint } from '../../../../core/world.ts'
import { vendingKiosk } from '../west/herbisTickets.ts'
import { downlight, glaze, pi, plaque, print, Shop, side } from '../interiors/interiorArt.ts'
import { tactile } from './metroTactile.ts'
import { drawArrow, drawOperatorBadge } from '../../signage/index.ts'
import { diamorNorth } from './diamorNorthLayout.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const frame = 0x565351,
  steelCap = 0x9d9d97,
  emerald = 0x086246
const panelTex = moduleCanvas(528, 512, (c) => {
  const r = random(1921)
  c.fillStyle = '#8c8a85'
  c.fillRect(0, 0, 528, 512)
  for (let x = 0; x < 11; x++)
    for (let y = 0; y < 11; y++) {
      c.fillStyle = ['#b6b6ad', '#b4b0a9', '#c2bdb6', '#b9b7b2'][Math.floor(r() * 4)]
      c.fillRect(48 * x + 0.39, 46.546 * y + 0.39, 47.212, 45.738)
    }
  for (let i = 0; i < 33605; i++) {
    c.fillStyle = i % 2 ? '#f8f2d836' : '#43423a31'
    c.fillRect(r() * 528, r() * 512, 1.243, 1.363)
  }
})
panelTex.wrapS = panelTex.wrapT = T.RepeatWrapping
const panels = new T.MeshStandardMaterial({
  roughness: 0.568,
  map: panelTex,
})
applyInstancedWorldUv(panels, 4.4)
const logo = print(871, 152, (c, w, h) => {
  c.fillStyle = '#075439'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b5d241'
  c.beginPath()
  c.moveTo(19, 116)
  c.lineTo(79, 34)
  c.lineTo(136, 34)
  c.lineTo(76, 116)
  c.fill()
  label(c, 'SMBC', 237, 81, 59, '#f3f5e2', 720, 'center', 193)
  label(c, '三井住友銀行', 516, 76, 56, '#f9fbef', 660, 'center', 313)
  label(c, 'ATM', 767, 84, 53, '#fcffed', 760, 'center', 128)
})
const service = plaque('ATMコーナー', 'Automated Teller Machines', '#f5f8ed', '#18583d', 472, 88)
const north = print(1292, 169, (c, w, h) => {
  c.fillStyle = '#252930'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#bfa46d'
  c.fillRect(0, 0, w, 12)
  for (const [x, jp, en, badge] of [
    [0, '阪神 大阪梅田駅', 'Hanshin Osaka-Umeda', 'HS' as const],
    [688, 'JR 大阪駅', 'Osaka Station', 'JR' as const],
  ] as const) {
    drawArrow(c, x + 53, 88, 72, 'up', '#f9f6ee')
    drawOperatorBadge(c, x + 158, 88, 84, badge)
    label(c, jp, x + 225, 68, 53, '#fffef3', 700, 'left', 419)
    label(c, en, x + 227, 124, 30, '#e8eeea', 540, 'left', 424)
  }
})
const south = print(1292, 169, (c, w, h) => {
  c.fillStyle = '#252930'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#bfa46d'
  c.fillRect(0, 0, w, 12)
  drawArrow(c, 58, 88, 72, 'up', '#f9f6ee')
  label(c, 'ディアモール大阪', 130, 66, 54, '#fffef3', 720, 'left', 490)
  label(c, 'DIAMOR OSAKA', 130, 124, 30, '#e5d4a6', 560, 'left', 490)
  c.fillStyle = '#6f6b63'
  c.fillRect(654, 30, 3, 114)
  drawOperatorBadge(c, 722, 88, 78, 'H44')
  label(c, '円形広場', 784, 66, 48, '#fffef3', 680, 'left', 480)
  label(c, 'JR 北新地駅', 784, 124, 38, '#e8eeea', 600, 'left', 480)
})
function bank(b: Shop) {
  const q = b.at({ x: 2.12, z: 214.808, yaw: -side })
  const plaster = archPlasterMat()
  const { champagneLimestone } = oscRetailPbr()
  const { flamedGranite, honedMarble } = jrPbr()
  q.block(0, 2.034, -1.211, 4.738, 4.11, 0.147, 0xeeeae0, plaster)
  q.block(0, 3.416, -0.565, 4.751, 1.373, 1.134, 0xffffff, champagneLimestone)
  q.block(0, 2.656, -0.139, 4.749, 0.754, 0.266, emerald, steel)
  q.stamp(logo, 0, 2.651, 0.002, 4.47, 0.731)
  q.block(0, 2.246, -0.474, 4.43, 0.058, 0.48, 0xf6fae7, glow)
  q.block(0, 0.031, -0.543, 4.737, 0.054, 1.16, 0x9aa296, flamedGranite)
  for (const k of [-1, 1]) {
    q.block(k * 2.239, 1.144, -0.577, 0.243, 2.258, 1.109, 0xffffff, honedMarble)
    q.block(k * 1.737, 1.106, -0.513, 0.252, 2.19, 1.026, emerald, steel)
    vendingKiosk(q.at({ x: k * 0.797, z: -0.372, yaw: 0 }), 'SMBC')
    q.stamp(plaque('ATM', '', '#00553c', '#f9fafa', 149, 74), k * 2.239, 1.714, -0.018, 0.243, 0.12)
  }
  q.block(0, 1.131, -0.513, 0.087, 2.24, 1.023, 0xa4a794, steel)
  q.stamp(service, 0, 3.578, 0.016, 2.388, 0.424)
}
function passage(b: Shop) {
  const plaster = archPlasterMat()
  const { brushedBronze, champagneLimestone, travertine } = oscRetailPbr()
  const { honedMarble, paintedSteel, tactilePbr } = jrPbr()
  const square = new T.PlaneGeometry()
  for (let i = 0; i < 6; i++)
    for (const x of [-7.12, -1.012]) {
      b.block(x, 0.009, 192.317 + 7.516 * i, 6.105, 7.516, 1, 0xefefef, panels, 0, -side, 0, square)
    }
  b.block(-7.635, 0.016, 202.019, 0.667, 0.012, 26.995, 0xebeae4)
  b.block(-7.635, 0.024, 202.019, 0.502, 0.014, 26.99, 0x2b5449)
  b.block(-2.759, 0.014, 202.019, 0.484, 0.01, 26.995, 0xf4f3e9)
  tactile(b, -2.759, 188.627, -2.759, 234.798, 0.007)
  for (const [x, z] of [
    [-12.125, 202.08],
    [4.419, 202.339],
  ]) {
    tactile(b, x, z, -2.759, z, 0.007)
    tactile(b, x, z, x, z + 0.396, 0.005)
    for (const u of [x, -2.759]) {
      b.block(u, 0.046, z, 0.539, 0.019, 0.537, 0xf5c657, tactilePbr)
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) b.round(u + 0.069 * i, 0.059, z + 0.069 * j, 0.043, 0.018, 0xffe384)
    }
  }
  for (let j = 0; j < 38; j++) {
    const z = 215.784 + 0.554 * j
    for (const [a, n] of [
      [-10.12, 6],
      [-0.096, 4],
    ])
      for (let i = 0; i < n; i++)
        b.block(
          a + 0.554 * (i + 0.5),
          0.013,
          z,
          0.551,
          0.011,
          0.551,
          (j + i) % 2 ? 0xf5efe6 : 0xcbb69b,
          honedMarble,
        )
  }
  // Clear the entire stair wells on both sides of the central passage.
  for (const [x, z, w, d] of [
    [-4.05, 195.359, 23.583, 14.718],
    [-4, 218.34, 12.402, 31.404],
  ]) {
    b.block(x, 4.147, z, w, 0.124, d, 0xf4eee4, plaster)
  }
  // Warm recessed ceiling cove lighting along north arcade flanks
  for (const x of [-10.02, 2.02]) {
    b.block(x, 4.06, 218.6, 0.07, 0.042, 30.2, 0xffecc6, glow)
  }
  for (let j = 0; j < 21; j++) {
    const z = 188.966 + j * 2.162
    b.block(-4.004, 4.017, z, 11.961, 0.126, 0.042, 0x86837c, steel)
    for (const x of [-8.024, 0.016]) downlight(b, x, 4.057, z + 0.553, 0.173)
    if (j < 14) {
      b.block(-4.075, 4.016, z + 0.94, 6.226, 0.144, 1.91, frame, paintedSteel)
      b.block(-4.075, 3.932, z + 0.957, 4.545, 0.052, 1.18, 0xebf1f2, glow)
      for (const x of [-6.451, -1.702]) b.block(x, 3.93, z + 0.957, 0.054, 0.058, 1.554, steelCap, steel)
      for (let k = -3; k <= 3; k++)
        b.block(-4.075 + 0.584 * k, 3.903, z + 0.957, 0.022, 0.016, 1.19, 0x908f85, steel)
    }
  }
  for (const z of [220.411, 229.864]) {
    b.round(-4, 4.013, z, 9.379, 0.143, 0xdcd6c7, glaze)
    b.round(-4, 3.92, z, 8.682, 0.081, 0xfffbe8, glow)
    b.round(-4, 3.888, z, 8.413, 0.082, 0xece9e2, glaze)
    for (let i = 0; i < 48; i++) {
      const q = b.at({ x: -4, z, yaw: (i * pi) / 24 })
      q.block(0, 3.852, 4.55, 0.134, 0.078, 0.411, i % 4 ? steelCap : 0xfff5e7, i % 4 ? steel : glow)
      if (i % 6 === 0) downlight(q, 0, 3.824, 3.027, 0.119)
    }
  }
  for (const [x, w, z] of [
    [-14.747, 2.534, 203.168],
    [-10.437, 0.676, 203.177],
    [2.592, 0.974, 203.537],
    [7.817, 4.426, 203.511],
  ]) {
    b.block(x, 2.087, z, w, 4.213, 0.064, 0xffffff, travertine)
    if (w < 1)
      b.block(x + (x < 0 ? 1 : -1) * (w / 2 - 0.035), 1.974, z - 0.027, 0.079, 3.922, 0.114, steelCap, steel)
    b.block(x, 0.091, z - 0.05, w, 0.196, 0.058, 0xffffff, brushedBronze)
  }
  for (const x of [-10.159, 2.157]) {
    const sign = x < 0 ? 1 : -1
    const start = x < 0 ? 203.173 : 203.534
    const end = x < 0 ? 212.21 : 212.457
    b.block(x, 2.093, (start + end) / 2, 0.12, 4.231, end - start, 0xffffff, champagneLimestone)
    b.block(x + sign * 0.062, 0.173, (start + end) / 2, 0.056, 0.354, end - start + 0.006, 0xffffff, brushedBronze)
    for (let i = 0; i < 6; i++)
      b.block(x + sign * 0.063, 2.02, 203.537 + i * 1.565, 0.01, 4.015, 0.017, 0xffffff, brushedBronze)
    for (let j = 0; j < 5; j++) downlight(b, x + sign * 0.558, 4.023, 204 + j * 1.823, 0.157)
  }
  b.block(6.056, 2.077, 237.046, 7.962, 4.214, 0.101, 0xffffff, travertine)
  b.block(6.016, 0.15, 237.086, 7.956, 0.307, 0.09, 0xffffff, brushedBronze)
  const entry = b.at({ x: -4, z: 198.926, yaw: 0 })
  entry.block(0, 3.029, 0, 7.146, 0.956, 0.168, frame, paintedSteel)
  entry.stamp(north, 0, 3.046, 0.092, 7.092, 0.921)
  entry.stamp(south, 0, 3.046, -0.092, 7.092, 0.921, pi)
  for (const k of [-1, 1]) entry.block(k * 2.573, 3.757, 0, 0.05, 0.601, 0.051, 0x63676c, steel)
  // Seal D-23, D-24, D-27 B1→1F stairwells cleanly up to 0.00
  for (const r of diamorNorth.ramps) {
    const yaw = Math.atan2(r.dx, r.dz)
    addWellCollar(b, {
      x0: -(r.w + 0.1),
      x1: r.w + 0.1,
      z0: -0.72,
      z1: r.length + 0.32,
      yLo: 4.1,
      yHi: 5.995,
      outset: 0.02,
      thickness: 0.16,
      wallColor: 0xffffff,
      trimColor: 0xffffff,
      wallMaterial: champagneLimestone,
      trimMaterial: brushedBronze,
      origin: { x: r.from.x, z: r.from.z, yaw },
    })
    const spanW = 2 * (r.w + 0.13)
    const [nx, nz] = localPoint(r.from.x, r.from.z, yaw, 0, -0.4)
    b.block(nx, 5.955, nz, spanW, 0.05, 0.68, 0xf2ece0, plaster, yaw)
    const [sx, sz] = localPoint(r.from.x, r.from.z, yaw, 0, r.length + 0.2)
    b.block(sx, 5.955, sz, spanW, 0.05, 0.28, 0xf2ece0, plaster, yaw)
  }
}
export function northPassage(g: T.Group) {
  const b = new Shop(g)
  passage(b)
  bank(b)
  b.compile()
}
