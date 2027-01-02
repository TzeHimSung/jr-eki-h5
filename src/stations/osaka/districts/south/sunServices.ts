import * as T from 'three'
import { glow, label, random, steel, warm } from '../../../../core/art.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { pi, plaque, print, Shop, side, windowGlass, wood } from '../interiors/interiorArt.ts'
import { type Restaurant } from '../north/northDiningLayout.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import {
  capsuleRows,
  lostProperty,
  lower,
  lowerDirectories,
  stations,
  unoccupied,
  upper,
  upperDirectories,
  work15,
} from './sunLayout.ts'

const cream = 0xf3eadc,
  ash = 0xa9a49a,
  metal = 0xc6c5bc,
  black = 0x302c2a,
  brass = 0xb48448
const signs = {
  wc: plaque('お手洗い', 'Restrooms', '#312c27'),
  lift: plaque('エレベーター', 'Elevators', '#28231e'),
  baby: plaque('ベビールーム', 'Baby Room', '#c97566'),
  smoke: plaque('喫煙室', 'Smoking Room', '#535854'),
  info: plaque('ご案内', 'Information', '#49372a'),
}
const notice = plaque('LUCUA SOUTH', 'COMING SOON', '#f4f0e7', '#3c2c23', 712, 209)
function hoarding(b: Shop, length: number, height: number) {
  const n = Math.ceil(length / 1.25)
  const plaster = archPlasterMat()
  b.block(0, height / 2, 0, length, height, 0.037, cream, plaster)
  for (let i = 0; i < n; i++) b.block((i / n - 0.5) * length, height / 2, 0, 0.012, height, 0.049, ash, steel)
  b.block(0, 0.131, 0, length, 0.252, 0.074, 0x88796b, plaster)
  b.block(0, 2.759, 0, length, 0.107, 0.052, 0xbd8e55, steel)
  for (let i = 0; i < Math.floor(length / 7.4); i++) {
    b.stamp(notice, length * ((i + 0.5) / Math.floor(length / 7.4) - 0.5), 1.596, 0.027, 2.865, 0.842)
  }
}
function serviceBay(base: Shop, unit: (typeof stations)[number], h: number) {
  const { w, d, type } = unit
  const b = base.at(unit).at({ x: 0, z: d / 2, yaw: 0 })
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  if (type === 'info') {
    b.block(0, 0.553, -d / 2, w, 1.105, d, 0xc3aa89, wood)
    b.block(0, 1.105, -d / 2, w + 0.015, 0.065, d + 0.023, cream, pbr.champagneLimestone)
    b.block(0, 1.473, -d + 0.05, 1.168, 0.347, 0.112, black, pbr.darkCharcoalFrame)
    b.stamp(signs.info, 0, 0.749, 0.018, 1.829, 0.439)
    const mark = plaque('？', '', '#3d3428', '#fff9dc', 256, 256)
    b.block(0, 2.04, -0.919, 0.731, 0.73, 0.106, black, steel)
    b.stamp(mark, 0, 2.064, -0.862, 0.682, 0.681)
    for (let i = 0; i < 4; i++)
      b.block(-0.92 + 0.096 * i, 1.235, -0.212, 0.082, 0.19, 0.112, i % 2 ? 0xdb803d : 0xebce89, plaster)
    return
  }
  const bank = type === 'lift'
  b.block(0, h / 2, -d / 2, w, h, d, bank ? 0xc8b9a2 : 0xd7cbb6, bank ? pbr.champagneLimestone : plaster)
  b.block(0, 0.127, 0.016, w, 0.225, 0.036, black, steel)
  const count = bank && w > 6.38 ? 2 : 1
  for (let i = 0; i <= w / 1.371; i++) b.block(-w / 2 + i * 1.371, h / 2, 0.013, 0.021, h, 0.032, ash, steel)
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 2.651
    b.block(x, 1.211, 0.051, 2.092, 2.438, 0.111, 0x524435, steel)
    if (bank) {
      for (const dir of [-1, 1]) {
        b.block(x + dir * 0.466, 1.148, 0.105, 0.923, 2.271, 0.062, metal, steel)
        b.block(x + dir * 1.114, 1.355, 0.066, 0.167, 0.786, 0.043, black, steel)
        b.oval(x + dir * 1.114, 1.282, 0.093, 0.054, 0.055, 0.033, 0xffbd62, glow)
      }
      b.block(x, 2.489, 0.117, 0.381, 0.157, 0.043, black, steel)
      b.stamp(
        plaque(unit.y === 56 ? '14' : unit.y === 60 ? '15' : '16', '', '#262324', '#ffcf86', 128, 66),
        x,
        2.489,
        0.141,
        0.254,
        0.131,
      )
    } else {
      b.block(x, 1.209, 0.107, 1.954, 2.376, 0.015, 0x3a332b, pbr.walnut)
      b.block(x - 0.836, 1.135, 0.169, 0.07, 2.27, 0.174, brass, steel)
      if (type === 'wc') {
        for (const dir of [-1, 1]) {
          const sym = b.at({ x: x + dir * 1.647, z: 0.036, yaw: 0 })
          const ink = dir > 0 ? 0x235783 : 0xc13344
          sym.block(0, 1.588, 0, 0.574, 0.904, 0.056, 0xfff8df)
          sym.oval(0, 1.844, 0.048, 0.146, 0.146, 0.041, ink)
          sym.soft(0, 1.632, 0.058, 0.162, 0.236, 0.037, ink)
          for (const d of [-1, 1]) {
            sym.pipe(0.047 * d, 1.541, 0.058, 0.056 * d, 1.281, 0.058, 0.061, ink)
            sym.pipe(0.061 * d, 1.718, 0.058, 0.154 * d, 1.513, 0.058, 0.047, ink)
          }
          if (dir < 0) sym.block(0, 1.521, 0.062, 0.289, 0.181, 0.037, ink)
        }
      }
    }
    b.block(x, 2.571, 0.092, 2.172, 0.042, 0.162, 0xffedc1, glow)
  }
  b.stamp(signs[type], 0, 2.963, 0.066, Math.min(w - 0.12, 3.011), 0.613)
}

function directory(tenants: Restaurant[], level: number) {
  const count = Math.ceil(tenants.length / 2)
  return print(1392, 877, (c) => {
    c.fillStyle = '#f7efe1'
    c.fillRect(0, 0, 1392, 877)
    c.fillStyle = '#30251e'
    c.fillRect(0, 0, 1392, 121)
    label(c, 'LUCUA SOUTH    DINING', 52, 63, 61, '#fff2d9')
    label(c, level + 'F', 1314, 63, 79, '#ffd693', 500, 'right')
    for (const [k, r] of tenants.entries()) {
      const x = k < count ? 42 : 707,
        z = 177 + (k % count) * (665 / count)
      c.fillStyle = '#' + r.ink.toString(16).padStart(6, '0')
      c.fillRect(x, z - 16, 41, 41)
      label(c, r.name, x + 61, z + 6, 34, '#403930', 600, 'left', 567)
      c.fillStyle = '#ae9a8a'
      c.fillRect(x, z + 37, 619, 1)
    }
  })
}
function directoryCases(b: Shop, y: number) {
  const sheet = directory(y === 56 ? lower.restaurants : upper.restaurants, y === 56 ? 14 : 16)
  for (const [x, z, yaw] of y === 56 ? lowerDirectories : upperDirectories) {
    const p = b.at({ x, z, yaw })
    p.block(0, 1.722, 0, 3.298, 2.104, 0.128, black, steel)
    p.stamp(sheet, 0, 1.714, 0.071, 3.167, 1.995)
  }
}
function desk(
  b: Shop,
  x: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  name: string,
  en: string,
  ink: number,
) {
  const s = b.at({ x, z, yaw })
  const plaster = archPlasterMat()
  s.block(0, 2.241, -d / 2 + 0.063, w, 4.489, 0.126, cream, plaster)
  s.block(0, 2.239, -0.582, w, 4.48, d - 1.203, ink, wood)
  s.block(0, 3.599, d / 2 - 0.502, w, 1.714, 0.98, ink, wood)
  for (const a of [-1, 1]) {
    s.block(((w - 1.21) * a) / 2, 1.486, d / 2 - 0.782, 1.216, 2.972, 1.535, cream, plaster)
    s.block(((w - 1.81) * a) / 2, 1.53, d / 2 - 0.037, 0.104, 3.063, 0.052, brass, steel)
  }
  s.block(0, 1.414, d / 2 - 1.171, w - 1.568, 2.64, 0.036, 0xe9ddc5, plaster)
  for (const dir of [-1, 1])
    s.block(dir * (w / 2 - 0.358), 1.429, d / 2 - 0.801, 0.71, 2.845, 1.55, ink, wood)
  s.block(0, 1.081, d / 2 - 0.283, w - 2.396, 0.085, 0.554, 0xb98757, wood)
  s.block(0, 0.513, d / 2 - 0.067, w - 2.404, 1.047, 0.125, ink, plaster)
  s.block(0, 2.713, d / 2 - 0.052, w - 2.266, 0.164, 0.114, 0xffe8a8, glow)
  s.block(0, 3.371, d / 2 - 0.037, w - 0.047, 0.995, 0.123, cream, plaster)
  s.stamp(plaque(name, en, '', '#3a3224', 891, 174), 0, 3.359, d / 2 + 0.031, 4.67, 0.914)
  for (const i of [-1, 1]) {
    s.soft(i * 1.019, 1.332, d / 2 - 0.278, 0.578, 0.348, 0.093, black)
    s.block(i * 1.02, 1.182, d / 2 - 0.257, 0.071, 0.171, 0.065, ash, steel)
    s.block(i * 1.04, 1.143, d / 2 - 0.254, 0.398, 0.035, 0.17, ash, steel)
    for (let j = 0; j < 5; j++)
      s.block(i * (1.62 + j * 0.083), 1.273, d / 2 - 0.212, 0.062, 0.272, 0.121, j % 2 ? 0xcbaa74 : 0x693b30)
  }
}

const capsuleColors = [0xe8414c, 0x4da8e4, 0x8fb829, 0xebb62c, 0x9e73a5]
const shell = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const capWindow = windowGlass.clone()
capWindow.opacity = 0.305
function capsuleIsland(b: Shop) {
  const rng = random(98542)
  const fascia = print(1234, 207, (c) => {
    c.fillStyle = '#fffdf8'
    c.fillRect(0, 0, 1234, 207)
    for (let i = 0; i < 12; i++) {
      const x = 89 + i * 99,
        h = i % 2 === 0 ? 16 : 175
      if (x > 219 && x < 995) continue
      c.fillStyle = ['#b1cd49', '#4688d1', '#e35074'][i % 3]
      c.beginPath()
      c.arc(x, h, 67, 0, pi * 2)
      c.fill()
      c.fillStyle = 'white'
      c.beginPath()
      c.arc(x, h, 28, 0, pi * 2)
      c.fill()
    }
    label(c, 'ガチャワールド', 621, 113, 113, '#182867', 800, 'center', 759)
  })
  const instructions = print(196, 164, (c) => {
    c.fillStyle = '#ff873a'
    c.fillRect(6, 9, 113, 16)
    c.fillStyle = '#3694be'
    c.fillRect(101, 86, 34, 23)
    c.fillStyle = '#f6cc28'
    c.fillRect(6, 57, 112, 12)
    label(c, 'Gacha', 171, 73, 21, '#1c3570', 680, 'center', 51)
    label(c, 'コイン', 51, 43, 18, '#334256', 600, 'center')
  })
  const merch = new Array(15).fill(0).map((_, i) =>
    print(176, 127, (c) => {
      const colors = ['#ea7aa9', '#97afbc', '#e9c473', '#95cb80', '#e78e5c', '#6b8798']
      c.fillStyle = '#f2efe9'
      c.fillRect(0, 0, 176, 127)
      c.fillStyle = colors[i % 6]
      c.fillRect(0, 0, 176, 39)
      label(
        c,
        ['カラフル', 'ミニチュア', 'コレクション', 'ミニ文具', 'スイーツ'][i % 5],
        88,
        21,
        21,
        '#302e34',
        600,
        'center',
        164,
      )
      for (let j = 0; j < 5; j++) {
        const y = j % 2 ? 101 : 65,
          x = j % 2 ? j * 38 + 14 : j * 29 + 32
        c.fillStyle = colors[(j + i) % 6]
        c.beginPath()
        if (i % 2) c.arc(x, y, 16, 0, 2 * pi)
        else c.roundRect(x - 17, y - 13, 34, 25, 6)
        c.fill()
        c.fillStyle = '#fff9dd'
        c.fillRect(x - 12, y - 6, 14, 4)
      }
    }),
  )
  const plaster = archPlasterMat()
  const pane = archGlass()
  for (const [X, Z, width, yaw] of capsuleRows) {
    const count = Math.floor(width / 0.383),
      w = width / count
    b.block(X, 0.968, Z, width, 1.866, 0.69, cream, steel, yaw)
    for (const d of [-1, 1]) {
      const s = b.at({ x: X, z: Z, yaw: yaw + (d < 0 ? pi : 0) })
      s.block(0, 1.884, 0, width, 0.107, 1.068, 0xf3f0eb, plaster)
      s.block(0, 1.824, 0.509, width, 0.026, 0.039, 0xfffdea, glow)
      for (let k = 0; k < count; k++)
        for (let j = 0; j < 2; j++) {
          const x = w * (k + 0.5 - count / 2),
            h = 0.083 + j * 0.879
          s.block(x, h + 0.297, 0.403, w - 0.014, 0.519, 0.222, 0xfcfaf1, plaster)
          s.block(x, h + 0.112, 0.513, 0.23, 0.115, 0.036, 0x636566, steel)
          s.block(x, h + 0.102, 0.525, 0.215, 0.068, 0.027, ARCH_GLASS_COLOR, pane)
          s.stamp(instructions, x, h + 0.32, 0.519, w * 0.889, 0.304)
          s.oval(x + 0.084, h + 0.29, 0.527, 0.126, 0.123, 0.071, metal, steel)
          s.block(x + 0.083, h + 0.291, 0.565, 0.091, 0.032, 0.019, 0xededeb, steel, 0, 0, pi * 0.22)
          s.block(x + 0.109, h + 0.465, 0.528, 0.041, 0.077, 0.017, black, steel)
          s.block(x, h + 0.666, 0.373, 0.366, w - 0.014, 0.348, ARCH_GLASS_COLOR, capWindow, 0, 0, side, shell)
          s.block(x - w * 0.48, h + 0.666, 0.373, 0.369, 0.019, 0.349, 0x727479, steel, 0, 0, side, shell)
          s.stamp(merch[Math.floor(rng() * merch.length)], x, h + 0.671, 0.552, w - 0.047, 0.229)
          for (const dir of [-1, 1]) {
            s.oval(
              x + 0.115 * dir,
              h + 0.529,
              0.471,
              0.061,
              0.063,
              0.063,
              capsuleColors[Math.floor(5 * rng())],
            )
          }
        }
      for (const u of [-1, 1]) s.block(u * (width / 2 - 0.025), 1.018, 0.232, 0.065, 1.858, 0.587, cream, plaster)
      s.stamp(fascia, 0, 2.32, 0.086, 4.273, 0.727)
      s.block(0, 2.327, 0, 4.312, 0.761, 0.152, cream, plaster)
    }
  }
}

export function diningServices(g: T.Group, y: number) {
  const b = new Shop(g)
  const height = y === 56 ? 3.654 : 4.483
  for (const service of stations.filter((s) => s.y === y)) serviceBay(b, service, height)
  if (y === 56) {
    for (const { x, z, w, d } of unoccupied) {
      for (const s of [-1, 1]) {
        hoarding(b.at({ x, z: z + d * 0.5 * s, yaw: s > 0 ? 0 : pi }), w, height)
        hoarding(b.at({ x: x + w * 0.5 * s, z, yaw: s * side }), d, height)
      }
    }
  }
  if (y === 60) {
    wallRuns(work15, (x, z, a, w) => hoarding(b.at({ x, z, yaw: a }), w, height))
    desk(b, lostProperty.x, lostProperty.z, side, 8.27, 3.62, 'お忘れ物センター', 'Lost & Found', 0x736451)
    desk(b, 27.94, 70.73, 0, 12.51, 6.52, 'なんぼや・八光堂', 'NANBOYA     /     HAKKODO', 0x224854)
    b.block(33.25, 2.273, 80.89, 2.067, 4.536, 12.621, 0xc8bda7, wood)
    b.stamp(plaque('なんぼや', 'NANBOYA', '#eeeee6', '#1e332d'), 32.197, 2.809, 80.61, 4.264, 0.968, -side)
    capsuleIsland(b)
  } else directoryCases(b, y)
  return b.compile()
}
