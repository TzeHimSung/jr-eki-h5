import * as T from 'three'
import { moduleCanvas, contact, glow, label, random, steel } from '../../../../core/art.ts'
import { porcelainBay, porcelainTable } from './cocolePorcelain.ts'
import {
  bays,
  chinaPod,
  cocoDesk,
  cocoDoors,
  cocoEdge,
  cocoFronts,
  display,
  lockerRun,
} from './diamorWestLayout.ts'
import {
  Shop,
  downlight,
  glaze,
  pi,
  plaque,
  print,
  side,
  terminal,
  windowGlass,
  wood,
} from '../interiors/interiorArt.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const white = 0xf8f4ea,
  mint = 0xb2d3c8,
  oatmeal = 0xd7b580,
  gold = 0xb4894a
const name = print(574, 183, (c, w, h) => {
  c.fillStyle = '#f9f5ea'
  c.fillRect(0, 0, w, h)
  label(c, 'CocoLe', w * 0.5, 65, 86, '#243935', 610, 'center', 397)
  label(c, 'by le-noble', w * 0.5, 139, 42, '#876634', 550, 'center')
  for (const k of [-1, 1]) {
    c.fillStyle = '#b29051'
    c.fillRect(w * 0.5 + 168 * k - 54, 139, 108, 2)
  }
})
const china = plaque('洋食器', 'TABLEWARE', '#bddbd2', '#334e45', 321, 133)
const birch = moduleCanvas(512, 512, (c) => {
  const r = random(24442)
  c.fillStyle = '#ba9a77'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 14; i++)
    for (let j = -1; j < 2; j++) {
      const x = (i * 512) / 14,
        y = j * 256 + 127 * (i % 2)
      c.fillStyle = ['#f9ebd7', '#ecd6b2', '#ebd8b6', '#efdfc5'][Math.floor(r() * 4)]
      c.fillRect(x + 0.36, y + 0.25, 35.917, 255.428)
      for (let k = 0; k < 57; k++) {
        c.fillStyle = k % 2 ? '#ddbc9364' : '#fdf1dd9a'
        c.fillRect(x + r() * 34 + 1, y + r() * 214, 0.447 + r() * 0.668, 24 + r() * 17)
      }
    }
})
birch.wrapS = birch.wrapT = T.RepeatWrapping
birch.repeat.set(0.335, 0.33)
birch.anisotropy = 8
const flooring = new T.MeshStandardMaterial({ map: birch, roughness: 0.41 })
function shell(b: Shop) {
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  const { champagneLimestone } = oscRetailPbr()
  const { honedMarble } = jrPbr()
  const outline = new T.Shape(cocoEdge.map(([x, z]) => new T.Vector2(x, -z)))
  b.block(0, 0.017, 0, 1, 1, 1, 0xfffaf1, flooring, 0, -side, 0, new T.ShapeGeometry(outline))
  b.block(
    0,
    3.673,
    0,
    1,
    1,
    1,
    white,
    plaster,
    0,
    -side,
    0,
    new T.ExtrudeGeometry(outline, { depth: 0.113, bevelEnabled: false }),
  )
  const [a, c] = cocoEdge
  const angle = Math.atan2(a[1] - c[1], c[0] - a[0]),
    len = Math.hypot(a[0] - c[0], a[1] - c[1])
  const rear = b.at({ x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, yaw: angle })
  rear.block(0, 1.877, 0.109, len, 3.731, 0.06, mint, plaster)
  rear.block(0, 2.983, 0.317, len - 0.371, 0.083, 0.363, white, plaster)
  rear.block(0, 2.928, 0.451, len - 0.456, 0.037, 0.061, 0xfff3dd, glow)
  const bank = b.at(lockerRun)
  bank.block(0, 1.844, -0.685, 5.134, 3.653, 0.068, mint, plaster)
  bank.block(0, 0.157, -0.738, 5.16, 0.292, 0.063, oatmeal, wood)
  bank.stamp(name, 0, 1.982, -0.727, 2.063, 0.657, pi)
  const middle = (cocoDoors[0] + cocoDoors[1]) * 0.5,
    entryWidth = cocoDoors[1] - cocoDoors[0]
  const facade = b.at({ x: middle, z: 256.704, yaw: 0 })
  facade.block(0, 3.389, 0, entryWidth + 0.054, 1.542, 0.116, 0xffffff, champagneLimestone)
  facade.block(0, 2.641, -0.031, entryWidth + 0.023, 0.134, 0.273, gold, steel)
  facade.block(0, 2.565, -0.079, entryWidth - 0.172, 0.031, 0.138, 0xfff5ea, glow)
  facade.stamp(name, 0, 3.179, 0.064, 2.651, 0.845)
  facade.block(0, 0.021, 0, entryWidth, 0.027, 0.188, 0xa68763, steel)
  for (const [[x, z], [X, Z]] of cocoFronts) {
    const f = b.at({ x: (x + X) * 0.5, z: (z + Z) * 0.5, yaw: pi + Math.atan2(z - Z, X - x) })
    const w = Math.hypot(X - x, Z - z)
    f.block(0, 3.352, 0, w + 0.066, 1.619, 0.124, 0xffffff, champagneLimestone)
    f.block(0, 0.143, 0, w + 0.069, 0.286, 0.128, mint, plaster)
    f.block(0, 0.043, 0, w + 0.067, 0.071, 0.139, gold, steel)
    f.block(0, 1.391, 0.003, w - 0.04, 2.319, 0.025, ARCH_GLASS_COLOR, lowIron)
    f.block(0, 2.594, 0.031, w + 0.042, 0.08, 0.106, gold, steel)
    f.block(0, 2.522, -0.058, w - 0.159, 0.039, 0.061, 0xffebbf, glow)
    for (const k of [-1, 1]) {
      f.block(k * (w * 0.5 - 0.057), 1.331, 0, 0.124, 2.526, 0.124, 0xffffff, honedMarble)
      f.block(k * (w * 0.5 - 0.133), 1.331, 0.044, 0.023, 2.533, 0.036, gold, steel)
    }
    if (z < 256) {
      f.stamp(z < 252 ? name : china, 0, 3.09, 0.072, 2.082, 0.717)
    }
  }
  for (const bay of bays) {
    const q = b.at(bay)
    downlight(q, 0, 3.649, 0.282, 0.163)
    q.pipe(0, 2.77, -0.282, 0, 3.658, -0.282, 0.016, gold, steel)
  }
}
function roundStand(b: Shop) {
  const glass = windowGlass.clone()
  glass.opacity = 0.343
  b.round(0, 0.273, 0, 1.138, 0.519, mint, glaze)
  b.round(0, 0.065, 0, 1.158, 0.073, gold, steel)
  b.round(0, 0.817, 0, 0.116, 1.123, gold, steel)
  // Display cups and shallow stacks around three turned shelves.
  const vessel = new T.CylinderGeometry(0.5, 0.342, 1, 18)
  const handle = new T.TorusGeometry(0.035, 0.008, 6, 13)
  for (const [j, [r, y, n]] of [
    [0.771, 0.554, 12],
    [0.573, 0.922, 9],
    [0.347, 1.261, 5],
  ].entries()) {
    b.round(0, y, 0, r * 2, 0.061, white)
    b.round(0, y - 0.013, 0, r * 2 + 0.006, 0.017, gold, steel)
    for (let i = 0; i < n; i++) {
      const q = b.at({ x: 0, z: 0, yaw: (i * 2 * pi) / n + j * 0.18 })
      const z = r - 0.154
      const shade = [0x397496, 0x607a49, 0xe1ad54, 0xa3545c, 0xb4d5d1][(i + j) % 5]
      if (i % 3 || j === 2) {
        for (let k = 0; k < 3; k++) {
          q.round(0, y + 0.042 + 0.018 * k, z, 0.197, 0.019, k === 1 ? shade : white, glaze)
          q.round(0, y + 0.051 + 0.018 * k, z, 0.192, 0.005, gold, steel)
        }
        q.block(0, y + 0.133, z, 0.139, 0.103, 0.139, shade, glaze, 0, 0, 0, vessel)
        q.block(0.061, y + 0.146, z, 1, 1, 1, shade, glaze, 0, 0, 0, handle)
        q.round(0, y + 0.184, z, 0.13, 0.006, 0xfffdf9, glaze)
        q.round(0, y + 0.186, z, 0.11, 0.005, 0xe8e1d0, glaze)
      } else {
        q.round(0, y + 0.036, z, 0.112, 0.011, 0xcaecf1, glass)
        q.round(0, y + 0.117, z, 0.014, 0.161, 0xcaecf1, glass)
        q.oval(0, y + 0.215, z, 0.113, 0.138, 0.113, 0xcaecf1, glass)
      }
    }
  }
  contact(b, 0, 0.021, 0, 2.168, 2.117)
}

export function tableware(g: T.Group) {
  const b = new Shop(g)
  shell(b)
  for (const [i, bay] of bays.entries()) porcelainBay(b.at(bay), i)
  porcelainTable(b.at({ ...display, yaw: 0 }))
  contact(b, display.x, 0.024, display.z, 3.516, 1.911)
  roundStand(b.at({ ...chinaPod, yaw: 0 }))
  const cashier = b.at(cocoDesk)
  cashier.block(0, 0.487, -0.018, 1.414, 0.901, 0.451, oatmeal, wood)
  cashier.block(0, 0.961, -0.021, 1.463, 0.071, 0.504, 0xffffff, jrPbr().honedMarble)
  cashier.stamp(name, 0, 0.516, 0.218, 0.812, 0.271)
  terminal(cashier, 0.23, 1.006, -0.118, plaque('CocoLe', '', '#7c9683', '#fffef4', 198, 112))
  for (const [x, z] of [
    [-21.827, 254.926],
    [-20.993, 254.153],
    [-16.877, 254.086],
    [-24.107, 254.538],
  ]) {
    b.pipe(x, 3.679, z, x, 2.442, z, 0.015, gold, steel)
    b.round(x, 2.448, z, 0.076, 0.097, gold, steel)
    b.oval(x, 2.31, z, 0.219, 0.239, 0.219, 0xfff9df, glow)
  }
  b.compile()
}
