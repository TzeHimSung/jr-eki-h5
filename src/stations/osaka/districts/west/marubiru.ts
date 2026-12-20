import * as T from 'three'
import { Batch, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { glaze, plaque, print, Shop, type Print } from '../interiors/interiorArt.ts'
import { northPavement } from './marubiruStreet.ts'
import { marubiruPlant } from './marubiruPlant.ts'
import { marubiruFence } from './westLayout.ts'

const metal = 0x989894
const scheme = print(768, 611, (c, w, h) => {
  c.fillStyle = '#f5f5ee'
  c.fillRect(0, 0, w, h)
  const ink = '#343531'
  label(c, '建築計画のお知らせ', w * 0.5, 42, 41, ink, 700, 'center')
  const table = [
    ['建築物の名称', '大阪マルビル'],
    ['建築主', '大和ハウス工業株式会社'],
    ['敷地の位置', '大阪市北区梅田一丁目'],
    ['主要用途', 'ホテル・事務所・劇場・展示施設 等'],
    ['階数', '地上 42 階 ・ 地下 3 階'],
    ['着工予定', '2026年12月'],
  ]
  c.strokeStyle = ink
  c.lineWidth = 2
  for (const [i, [name, value]] of table.entries()) {
    const y = 81 + i * 43
    c.strokeRect(30, y, w - 60, 43)
    c.strokeRect(30, y, 203, 43)
    label(c, name, 42, y + 22, 22, ink, 550)
    label(c, value, 248, y + 22, 24, ink, 590, 'left', 471)
  }
  label(c, '平面図', 167, 377, 24, ink, 630, 'center')
  label(c, '東側立面図', 584, 377, 24, ink, 630, 'center')
  const plan = [
    [86, 544],
    [86, 445],
    [178, 401],
    [237, 401],
    [237, 552],
    [86, 544],
  ]
  c.beginPath()
  for (const [x, y] of plan) c.lineTo(x, y)
  c.stroke()
  c.beginPath()
  c.arc(169, 483, 56, 0, 2 * Math.PI)
  c.stroke()
  c.moveTo(301, 515)
  c.lineTo(301, 436)
  c.stroke()
  label(c, 'N', 301, 419, 22, ink, 530, 'center')
  c.fillStyle = '#a7a9a6'
  for (let i = 0; i < 42; i++) {
    const half = i < 9 ? 65 : i < 24 ? 54 : 47
    c.fillRect(568 - half, 562 - i * 3.87, half * 2, 3.56)
    if ([0, 8, 9, 23, 24, 41].includes(i)) c.strokeRect(568 - half, 562 - i * 3.87, half * 2, 2)
  }
  c.fillStyle = ink
  c.fillRect(452, 568, 247, 2)
  c.fillRect(476, 398, 2, 170)
  label(c, '約190m', 398, 486, 19, ink)
})
function builder(main: boolean) {
  return print(384, 458, (c, w, h) => {
    c.fillStyle = '#f3f3ee'
    c.fillRect(0, 0, w, h)
    if (main) {
      c.strokeStyle = '#c32328'
      c.lineWidth = 26
      c.beginPath()
      c.arc(192, 105, 56, 0, Math.PI * 2)
      c.stroke()
      label(c, 'Daiwa House', 192, 212, 44, '#2d3030', 790, 'center')
      label(c, '大和ハウス工業株式会社', 192, 397, 24, '#252628', 640, 'center')
    } else {
      label(c, 'FUJITA', w / 2, 126, 72, '#2e3537', 830, 'center')
      c.fillStyle = '#227163'
      for (const x of [173, 208]) {
        c.beginPath()
        c.moveTo(x - 15, 65)
        c.lineTo(x, 50)
        c.lineTo(x + 15, 65)
        c.lineTo(x, 80)
        c.fill()
      }
      label(c, 'Daiwa House Group', w / 2, 199, 27, '#333333', 580, 'center')
      label(c, '施工　株式会社フジタ', w / 2, 397, 24, '#333333', 640, 'center')
    }
  })
}
const fujita = builder(false),
  house = builder(true)
const permit = plaque('関係者以外立入禁止', '安全第一', '#f6f5ef', '#bf3921', 315, 161)
const danger = plaque('工事車両出入口', '徐行・一時停止', '#f4de4e', '#2c2926', 330, 124)
const banner = plaque('Daiwa House Group', '', '#383939', '#fdf9f4', 693, 99)
const bars = ['Fujita Corporation', 'Daiwa House'].map((s) =>
  print(88, 638, (c, w, h) => {
    c.fillStyle = '#494d4e'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    c.rotate(Math.PI / 2)
    label(c, s, 0, 0, 54, '#f5f3f0', 700, 'center', 599)
  }),
)
function plate(b: Shop, p: Print, x: number, y: number, w: number, h: number) {
  b.block(x, y, 0.073, w + 0.023, h + 0.027, 0.033, metal, steel)
  b.stamp(p, x, y, 0.092, w, h)
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      b.block(
        x + i * (w * 0.5 - 0.021),
        y + j * (h * 0.5 - 0.021),
        0.094,
        0.021,
        0.021,
        0.011,
        0x686861,
        steel,
      )
}
function gate(b: Shop, span: number) {
  const count = Math.round(span / 0.644)
  const w = span / count
  for (const x of [-span * 0.5, span * 0.5]) {
    b.block(x, 2.357, 0, 0.212, 4.721, 0.233, 0x737574, steel)
    b.block(x, 1.345, 0.122, 0.171, 2.667, 0.011, 0xeaebdf)
    for (let i = 0; i < 9; i++)
      b.block(x, 0.177 + i * 0.293, 0.132, 0.188, 0.124, 0.014, 0x314696, solid, 0, 0, -0.52)
    b.block(x, 4.669, 0, 0.292, 0.084, 0.29, 0x373937, steel)
    b.round(x, 4.787, 0, 0.151, 0.149, 0xff6c3f, glow)
    b.block(x, 3.386, 0.117, 0.291, 0.127, 0.144, 0x5a5b5b, steel)
    b.block(x, 3.361, 0.181, 0.232, 0.061, 0.033, warm, glow)
  }
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) * w - span * 0.5
    const q = i % 2 ? 1 : -1
    b.block(u, 1.586, 0, w * 1.021, 3.036, 0.045, 0xdbdcd6, glaze, 0.23 * q)
    b.block(u + w * 0.5, 2.162, -q * 0.073, 0.057, 4.26, 0.08, metal, steel)
    b.block(u, 3.132, 0, w * 1.03, 0.084, 0.092, metal, steel, 0.23 * q)
    b.block(u, 4.296, 0, w * 1.03, 0.058, 0.086, metal, steel, 0.23 * q)
    b.pipe(u - w * 0.5, 4.28, 0, u + w * 0.5, 4.624, 0, 0.035, metal, steel)
    b.pipe(u + w * 0.5, 4.28, 0, u - w * 0.5, 4.624, 0, 0.035, metal, steel)
    b.block(u, 0.124, 0, w * 1.038, 0.139, 0.108, 0x878888, steel, 0.23 * q)
    if (i % 2 === 0) b.round(u, 0.069, 0, 0.104, 0.134, 0x393632)
    for (const y of [1.345, 2.658]) b.block(u + w / 2, y, -q * 0.073, 0.087, 0.168, 0.108, 0x777977, steel)
    for (let j = 0; j < 4; j++) {
      const height = 3.256 + j * 0.276
      b.pipe(u - w * 0.5, height, 0, u + w * 0.5, height, 0, 0.012, 0x979891, steel)
    }
  }
  b.block(0, 0.023, 0, span, 0.022, 0.447, 0x4e5252, steel)
  b.block(0, 1.266, 0.106, 0.333, 0.076, 0.089, 0x5b6060, steel)
  b.block(0, 1.172, 0.152, 0.118, 0.152, 0.087, 0xb0914e, steel)
}
function panels(b: Shop, start: number, end: number) {
  const len = end - start
  const span = Math.ceil(len / 1.727)
  const center = (end + start) * 0.5
  b.block(center, 1.561, 0, len + 0.063, 3.14, 0.101, 0xdadbd8, glaze)
  b.block(center, 3.672, 0, len + 0.082, 1.098, 0.132, 0x777a7c, steel)
  b.block(center, 3.113, 0.049, len + 0.08, 0.038, 0.069, 0x696a6b, steel)
  b.block(center, 0.084, 0, len + 0.069, 0.146, 0.135, 0x929899, steel)
  b.block(center, 4.231, 0, len + 0.086, 0.063, 0.199, 0x656565, steel)
  for (let i = 0; i < span; i++) {
    const u = start + (i * len) / span
    b.block(u, 1.61, 0.049, 0.015, 2.96, 0.019, 0xaeb0ab, steel)
    b.block(u, 3.67, 0.062, 0.018, 1.082, 0.031, 0x686966, steel)
    b.block(u, 3.335, 0.077, 0.103, 0.161, 0.013, 0x4a5050, steel)
    for (const y of [0.226, 2.952, 3.358, 4.138]) b.block(u, y, 0.087, 0.037, 0.032, 0.025, metal, steel)
  }
}
export function worksite(g: T.Group) {
  const b = new Shop(g)
  wallRuns(marubiruFence, (x, z, yaw, length, i) => {
    const q = b.at({ x, z, yaw })
    // Gate 2 spans the short crossing return. The second gate splits
    // the long east wall, not the narrow bevel at its southern end.
    if (i === 2 || i === 7) {
      const w = i === 2 ? length : Math.min(length, 8.68)
      if (w < length) {
        panels(q, -length / 2, -w * 0.5)
        panels(q, w * 0.5, length / 2)
      }
      gate(q, w)
    } else panels(q, -length * 0.5, length * 0.5)
    if (i === 3 || i === 6 || i === 8) {
      const span = Math.min(length / 2 - 0.4, 2.618)
      plate(q, bars[0], -span, 1.612, 0.415, 2.996)
      plate(q, bars[1], span, 1.612, 0.415, 2.996)
      plate(q, fujita, -span + 0.895, 1.937, 1.14, 1.494)
      plate(q, house, span - 0.895, 1.937, 1.14, 1.494)
      if (i !== 3) {
        q.stamp(banner, 0, 3.678, 0.077, 4.625, 0.716)
        q.light(0, 1.79, 0.117, 5.173, 3.302)
      }
    }
    if (i === 4 || i === 7) {
      const u = i === 7 ? 6.276 : 0
      plate(q, scheme, u, 1.603, 1.844, 1.467)
      plate(q, permit, u + 1.796, 1.638, 0.944, 0.471)
    }
    if (i === 3) plate(q, danger, 0, 2.454, 1.271, 0.495)
    if (i === 1) {
      plate(q, bars[0], -18.838, 1.57, 0.411, 2.96)
      plate(q, permit, -16.995, 1.628, 0.931, 0.499)
    }
  })
  northPavement(b)
  b.compile()
  const plant = new Batch(g)
  marubiruPlant(plant)
  plant.finish()
}
