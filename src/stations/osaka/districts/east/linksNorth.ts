import * as T from 'three'
import { Batch, glow, label, solid, steel } from '../../../../core/art.ts'
import {
  Shop,
  downlight,
  glaze,
  plaque,
  print,
  pi,
  side,
  terminal,
  windowGlass,
  wood,
} from '../interiors/interiorArt.ts'
import { cWindows, shopLine, marion, atm } from './linksLayout.ts'
import { Prints, printAtlas } from '../interiors/retail-print.ts'
import { showroom } from '../interiors/retail.ts'
const ivory = 0xfff9ed,
  iron = 0x343233,
  chrome = 0xc2bdb5
function blade(store: string) {
  const clothing = store === 'UNIQLO'
  return print(192, clothing ? 384 : 192, (c, w, h) => {
    c.fillStyle = clothing ? '#d30d13' : store === 'PLST' ? '#1b1b1e' : '#cc1856'
    c.fillRect(0, 0, w, h)
    if (!clothing) {
      label(c, store, w / 2, h / 2, 73, '#fff', 760, 'center', w * 0.905)
      return
    }
    c.fillStyle = '#eee'
    c.fillRect(0, 189, w, 5)
    for (const [k, s] of ['ユニ', 'クロ', 'UNI', 'QLO'].entries())
      label(c, s, w / 2, 51 + 94 * k, 89, '#fff', 850, 'center', w * 0.906)
  })
}

function retail(scene: T.Scene, b: Shop, y: number) {
  const goods = new Batch(b.parent)
  const pr = new Prints()
  for (const { start, end, store, y: floor } of cWindows) {
    if (y !== floor) continue
    const beauty = store === 'AINZ & TULPE'
    const uniqlo = store === 'UNIQLO'
    const sign = blade(store)
    const length = end - start,
      n = Math.ceil(length / 13.94)
    const logo = plaque(store, '', uniqlo ? '#cc1216' : beauty ? '#c42152' : '#141415', '#fff', 658, 125)
    const trim = beauty ? 0xefe5df : uniqlo ? 0xfff8eb : 0x484548
    for (let j = 0; j < n; j++) {
      const center = start + (length * (j + 0.5)) / n
      showroom(
        b,
        goods,
        pr,
        windowGlass,
        beauty ? 'perfume' : uniqlo ? 'knit' : 'tailor',
        122 + j + Math.round(start) + y,
        center,
        0,
        shopLine,
        pi,
        length / n,
        3.966,
        false,
        trim,
      )
      // Return the wall up to the ordinary floor ceiling outside the cove.
      b.block(center, 4.266, shopLine + 1.496, length / n, 1.081, 2.783, ivory)
      b.block(center, 1.96, shopLine + 2.762, length / n, 3.927, 0.239, 0xb6a289)
      b.stamp(logo, center, 3.275, shopLine - 0.002, 3.411, 0.627, pi)
      if (j % 2 === 1) continue
      const u = center - (length / n) * 0.373,
        mid = uniqlo ? 2.671 : 2.855
      b.block(u, mid, shopLine - 0.31, 0.086, uniqlo ? 0.929 : 0.486, 0.507, iron, steel)
      for (const d of [-1, 1])
        b.stamp(sign, u + d * 0.047, mid, shopLine - 0.314, 0.439, uniqlo ? 0.879 : 0.439, d * side)
    }
    for (const edge of [start + 0.051, end - 0.051]) {
      b.block(edge, 2.221, shopLine + 1.451, 0.092, 4.409, 2.889, 0xbbaf9e)
      b.block(edge, 0.156, shopLine + 1.439, 0.102, 0.223, 2.874, iron, steel)
      for (let i = 1; i < 5; i++) b.block(edge, i * 0.825, shopLine + 1.452, 0.103, 0.016, 2.869, 0x897567)
    }
  }
  pr.flush(b, printAtlas(scene))
  goods.finish(38)
}

function cashMachine(s: Shop) {
  const b = s.at(atm)
  b.block(0, 1.184, -0.079, 1.523, 2.364, 0.816, 0xe6e7e1)
  b.block(0, 1.986, 0.355, 1.449, 0.577, 0.171, 0x0e804f)
  b.stamp(
    plaque('ゆうちょ銀行', 'Japan Post Bank  ATM', '#128449', '#fff', 586, 196),
    0,
    1.973,
    0.445,
    1.423,
    0.486,
  )
  b.block(0, 0.772, 0.34, 1.119, 1.507, 0.184, 0x777a73, steel)
  b.block(0, 1.218, 0.438, 0.762, 0.524, 0.075, iron)
  b.block(0, 1.223, 0.48, 0.684, 0.451, 0.01, 0xd0e0da, glow)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      b.block(i * 0.211, 1.221 + j * 0.132, 0.49, 0.197, 0.105, 0.007, i === 0 ? 0x0c8460 : 0x549ba5, glow)
  for (const side of [-1, 1]) {
    b.block(side * 0.646, 1.105, 0.385, 0.161, 1.251, 0.185, 0xe3e3db, glaze)
    b.block(side * 0.646, 0.783, 0.481, 0.14, 0.074, 0.017, 0x4c5453)
    b.block(side * 0.646, 1.457, 0.482, 0.14, 0.263, 0.021, 0x199967)
  }
  for (const h of [0.397, 0.856, 1.58]) b.block(0, h, 0.431, 0.612, 0.041, 0.041, 0x202526)
}

const sampleCone = new T.CylinderGeometry(0.105, 0.037, 0.216, 11)
const cream = new T.SphereGeometry(0.5, 8, 5)
function crepes(b: Shop) {
  const booth = b.at(marion)
  const w = marion.w,
    d = marion.depth,
    red = 0xc13336
  const face = plaque('MARION CREPES', 'マリオンクレープ', '#c63339', '#fff9e9', 898, 185)
  const register = plaque('MARION CREPES', '', '#f5eee2', '#b43033', 171, 84)
  const labels = ['チョコ', 'いちご', 'バナナ', '抹茶'].map((t) =>
    plaque(t, '', '#fff4d9', '#5d3327', 96, 41),
  )
  booth.block(0, 1.747, -d + 0.109, w, 3.484, 0.216, 0xe0d7bf)
  booth.block(0, 3.311, -d * 0.5, w, 0.958, d, ivory)
  booth.block(0, 3.028, -0.141, w, 0.694, 0.267, red)
  booth.stamp(face, 0, 3.037, 0, 3.069, 0.614)
  for (const h of [2.716, 3.333]) booth.block(0, h, -0.004, w - 0.01, 0.035, 0.019, ivory, glow)
  for (let i = 0; i < 29; i++) {
    const x = ((i + 0.5) / 29 - 0.5) * w
    booth.block(x, 2.562, -0.196, w / 29, 0.224, 0.341, i % 2 ? ivory : red, solid, 0, 0.33)
    booth.block(x, 2.426, -0.042, w / 29, 0.132, 0.037, i % 2 ? ivory : red)
  }
  booth.block(0, 0.452, -0.394, w, 0.852, 0.708, red)
  booth.block(0, 0.872, -0.425, w, 0.089, 0.784, chrome, steel)
  booth.block(0, 0.087, -0.399, w, 0.127, 0.743, 0x493834, steel)
  booth.block(0, 0.461, -d + 0.767, w - 0.117, 0.89, 1.123, ivory)
  booth.block(0, 0.929, -d + 0.766, w - 0.108, 0.043, 1.13, chrome, steel)
  for (const i of [-1, 0, 1]) {
    downlight(booth, 1.568 * i, 2.814, -1.906)
    booth.round(1.564 * i, 0.983, -d + 0.924, 0.823, 0.048, iron, steel)
    booth.round(1.564 * i, 1.017, -d + 0.924, 0.683, 0.014, 0xe1ba68)
    for (let k = 0; k < 2; k++)
      booth.round(i * 1.564 + k * 0.176, 1.122, -d + 0.334, 0.124, 0.375, k ? red : ivory, glaze)
  }
  const colors = [0x74402b, 0xc32941, 0xefbd57, 0x829649]
  for (const i of [-1, 1]) {
    const x = i * 1.754
    booth.block(i * (w * 0.5 - 0.053), 1.502, -d * 0.5, 0.098, 2.948, d - 0.04, ivory)
    booth.block(x, 1.311, -0.374, 1.722, 0.842, 0.662, 0xb2d2de, windowGlass)
    for (const j of [-1, 1]) booth.block(x + j * 0.864, 1.347, -0.367, 0.047, 0.877, 0.716, chrome, steel)
    for (let l = 0; l < 2; l++) {
      const y = 0.923 + 0.405 * l
      booth.block(x, y, -0.383, 1.71, 0.034, 0.692, ivory)
      booth.block(x, y + 0.364, -0.231, 1.71, 0.023, 0.059, 0xfff8dc, glow)
      for (let k = 0; k < 7; k++) {
        const a = x + (k - 3) * 0.236
        const f = (k + 2 * l + i + 1) % 4
        booth.block(a, y + 0.156, -0.338, 1, 1, 1, 0xe1b36c, solid, 0.12, 0, 0.132, sampleCone)
        for (const m of [-1, 0, 1])
          booth.block(
            a + 0.054 * m,
            y + 0.286 - Math.abs(m) * 0.018,
            -0.346,
            0.115,
            0.122,
            0.131,
            m === 1 ? ivory : colors[f],
            glaze,
            0,
            0,
            0,
            cream,
          )
        booth.stamp(labels[f], a, y + 0.051, -0.097, 0.154, 0.061)
      }
    }
    booth.block(x, 1.763, -0.37, 1.739, 0.051, 0.716, ivory)
  }
  terminal(booth, -0.287, 0.914, -0.416, register)
  booth.stamp(register, 0, 0.551, -0.024, 1.308, 0.511)
  // The kiosk backs onto the FamilyMart end bay. Its fascia turns the
  // corner only as far as the indicator, without inventing a second door.
  booth.block(-w * 0.5 + 0.052, 1.681, -2.932, 0.212, 3.31, 2.536, 0xf7eddf, wood)
  booth.stamp(
    plaque('FamilyMart', '←', '#188268', '#fff', 364, 136),
    -w * 0.5 - 0.061,
    2.363,
    -2.95,
    1.745,
    0.624,
    -side,
  )
}

export function linksNorth(scene: T.Scene, b: Shop, y: number) {
  retail(scene, b, y)
  if (!y) {
    cashMachine(b)
    crepes(b)
  }
}
