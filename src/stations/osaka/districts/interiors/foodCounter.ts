import * as T from 'three'
import { Batch, canvas, glass, glow, label, random, solid, steel, warm } from '../../../../core/art.ts'
import type { Dish } from './retailRows.ts'
import type { Lease, Prints } from './retail-print.ts'

export const menus: Record<Dish, string[]> = {
  udon: ['釜揚げうどん', 'かけうどん', 'ぶっかけうどん', '天ぷら'],
  rice: ['牛丼', '牛皿', '牛カルビ丼', 'みそ汁'],
  chicken: ['オリジナルチキン', 'ポテト', 'ビスケット', 'ドリンク'],
  burger: ['モスバーガー', 'テリヤキバーガー', 'チーズバーガー', 'ポテト'],
  donut: ['ポン・デ・リング', 'オールドファッション', 'フレンチクルーラー', 'チョコレート'],
  coffee: ['エスプレッソ', 'カフェラテ', 'コーヒー', 'カプチーノ'],
  chef: ['月替わりワンプレート'],
  steak: ['肉寿司', 'すき焼き', 'ステーキ'],
  korean: ['韓国風フライドチキン', 'キンパ', 'ニラチヂミ'],
  matcha: ['宇治抹茶ブリュレ', '宇治抹茶パフェ'],
  cakes: ['ケーキ', '焼き菓子', 'タルティーヌ'],
  critters: ['ハンバーガー', 'チーズバーガー', 'ポテト', 'ドリンク'],
  ice: ['ジェラート', 'ソフトクリーム', 'アイス', 'デザート'],
  pizza: ['ピッツァ', 'マルゲリータ', 'チーズ', 'ドリンク'],
  beer: ['生ビール', 'ビール', 'ワイン', 'ドリンク'],
  curry: ['カレー', 'スパイスカレー', 'ライス', 'ドリンク'],
  tacos: ['タコス', 'サルサ', 'トルティーヤ', 'ドリンク'],
  grill: ['肉料理'],
  seafood: ['魚料理'],
  chinese: ['中華料理'],
  thai: ['タイ料理', 'ガパオ', 'パッタイ', 'ドリンク'],
  ramen: ['ラーメン', 'チャーシュー', '煮卵', 'ドリンク'],
  takoyaki: ['たこ焼き', 'ソース', 'ポン酢', 'ドリンク'],
  fish: ['フィッシュ', 'チップス', 'サイド', 'ドリンク'],
}
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const cake = new T.TorusGeometry(0.065, 0.031, 7, 16)
const bowl = new T.CylinderGeometry(0.15, 0.076, 0.152, 16)
const dark = 0x232828,
  cream = 0xf6f2e6,
  bronze = 0x915531

// Counter cards are original food drawings. No scraped advertising, prices
// or changing promotions are built into a permanent storefront.
function counterCard(dish: Dish) {
  const categories = menus[dish]
  const map = canvas(1536, 384, (c) => {
    const rnd = random(832)
    c.fillStyle = '#efece2'
    c.fillRect(0, 0, 1536, 384)
    function disk(x: number, y: number, width: number, h: number, color: string) {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, width, h, 0, 0, Math.PI * 2)
      c.fill()
    }
    const width = 1536 / categories.length
    for (const [i, item] of categories.entries()) {
      c.save()
      c.translate(width * (i + 0.5), 0)
      disk(7, 184, 146, 109, '#d3caba')
      disk(0, 174, 143, 108, '#fffefd')
      const sweet = dish === 'donut',
        hot = dish === 'coffee' || dish === 'beer'
      if (item === 'ドリンク' || item === 'みそ汁' || item === 'ワイン') {
        disk(0, 182, 76, 69, '#b49266')
        disk(0, 137, 85, 73, '#f4e4c0')
        disk(0, 137, 75, 65, item === 'ワイン' ? '#6e231e' : '#985f2e')
      } else if (item === 'チップス' || item === 'ポテト' || item === '天ぷら') {
        for (let k = 0; k < 18; k++) {
          c.save()
          c.translate(rnd() * 155 - 72, 150 + rnd() * 56)
          c.rotate(rnd() * 1.3 - 0.65)
          c.fillStyle = k % 3 ? '#e2a632' : '#ffdc65'
          c.fillRect(-8, -100, 18, 143)
          c.restore()
        }
      } else if (dish === 'tacos') {
        for (const d of [-1, 1]) {
          const x = d * 59
          disk(x, 157, 58, 102, '#c08336')
          disk(x, 145, 49, 96, '#f6d57c')
          for (let k = 0; k < 24; k++) {
            disk(
              x + rnd() * 46 - 23,
              66 + rnd() * 159,
              14,
              11,
              ['#537221', '#942817', '#dfc535', '#85441b'][k % 4],
            )
          }
        }
      } else if (dish === 'matcha' || dish === 'ice' || dish === 'cakes') {
        const cream = dish === 'matcha' ? '#699041' : dish === 'cakes' ? '#ae5b2c' : '#c37891'
        disk(0, 194, 91, 56, '#bb8d6a')
        disk(0, 134, 106, 77, cream)
        disk(-12, 105, 81, 51, '#fff3d7')
        for (let k = 0; k < 23; k++) disk(rnd() * 129 - 76, rnd() * 75 + 69, 6, 5, k % 4 ? cream : '#663b24')
      } else if (dish === 'steak' || dish === 'chef' || dish === 'grill') {
        for (let k = 0; k < 6; k++) disk(-64 + k * 22, 151 + k * 2, 23, 63, k % 2 ? '#ae633f' : '#783820')
        for (let k = 0; k < 9; k++)
          disk(rnd() * 129 - 78, 214 + rnd() * 33, 23, 11, k % 2 ? '#839f42' : '#e8b34f')
      } else if (hot || sweet) {
        disk(0, 149, 99, 89, hot ? '#cec8bc' : '#ad5f21')
        disk(0, 137, 100, 87, hot ? '#fffefa' : i % 2 ? '#663a27' : '#dda556')
        if (hot) {
          disk(0, 137, 86, 72, dish === 'coffee' ? '#61331d' : '#eda945')
          disk(4, 131, 62, 52, i % 2 ? '#fff3ca' : '#d68844')
        } else if (dish === 'donut') {
          disk(0, 139, 32, 27, '#8b4a2b')
          disk(0, 146, 23, 18, '#fff7dd')
          for (let k = 0; k < 28; k++) {
            const t = rnd() * 6.28
            disk(68 * Math.sin(t), 135 + 54 * Math.cos(t), 5, 2, '#ffe1b8')
          }
        }
      } else if (dish === 'burger' || dish === 'critters') {
        for (const [h, ink] of [
          [221, '#c78030'],
          [207, '#83a02d'],
          [181, '#532113'],
          [159, '#d7431e'],
          [143, '#f8d686'],
          [127, '#729229'],
        ] as const)
          disk(0, h, 108, 34, ink)
        disk(0, 108, 106, 57, '#da8d39')
        disk(-14, 91, 81, 37, '#e9a755')
        for (let k = 0; k < 29; k++) disk(-78 + rnd() * 159, 67 + rnd() * 49, 4, 2, '#ffe2ac')
      } else if (dish === 'pizza') {
        disk(0, 159, 128, 96, '#c57832')
        disk(0, 157, 117, 84, '#be4026')
        for (let k = 0; k < 22; k++) {
          const a = rnd() * 6.28,
            r = rnd() * 96
          disk(r * Math.cos(a), 159 + 0.71 * r * Math.sin(a), 22, 14, k % 4 ? '#ffe4a7' : '#53753b')
        }
      } else {
        const noodles = dish === 'udon' || dish === 'ramen'
        disk(0, 148, 123, 97, noodles ? '#ac6425' : dish === 'curry' ? '#9a5225' : '#f5e4c4')
        if (noodles)
          for (let k = 0; k < 51; k++) {
            c.lineWidth = 6
            c.strokeStyle = '#fff1c3'
            c.beginPath()
            c.ellipse(rnd() * 69 - 32, 134 + rnd() * 29, 42 + rnd() * 31, 18 + rnd() * 18, rnd() * 3, 0.45, 5)
            c.stroke()
          }
        for (let k = 0; k < (noodles ? 15 : 41); k++) {
          const a = rnd() * 6.28,
            r = rnd() * (noodles ? 45 : 91)
          disk(
            r * Math.cos(a),
            155 + 0.8 * r * Math.sin(a),
            noodles ? 8 : 22,
            noodles ? 5 : 13,
            noodles ? (k % 2 ? '#6a8f2b' : '#327035') : k % 3 ? '#b77a3b' : '#814320',
          )
        }
        if (dish === 'chicken' || dish === 'fish' || dish === 'takoyaki' || dish === 'korean')
          for (let k = 0; k < 4; k++) {
            disk(k % 2 ? 49 : -49, k > 1 ? 191 : 109, 52, 40, '#ab5e21')
            for (let j = 0; j < 94; j++)
              disk(
                (k % 2 ? 15 : -82) + rnd() * 69,
                (k > 1 ? 166 : 81) + rnd() * 52,
                5,
                3,
                j % 3 ? '#da8936' : '#944e18',
              )
          }
        if (dish === 'rice' || dish === 'curry') {
          disk(43, 146, 31, 29, '#fdf4d2')
          disk(46, 142, 22, 21, '#ffa12d')
        }
      }
      label(c, item, 0, 332, 38, '#372319', 600, 'center', width - 42)
      c.fillStyle = '#c6c2b4'
      c.fillRect(width / 2 - 1, 28, 2, 328)
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.15, 1.15, 1.09) })
}

export function foodCounter(
  b: Batch,
  s: Batch,
  pr: Prints,
  lease: Lease,
  dish: Dish,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const [, key, background] = lease
  const tint = background ?? '#2e2725',
    bakery = dish === 'donut'
  const range = w - 0.22
  b.block(x, y + h / 2, -2.548, w, h, 0.174, 0x5c554c)
  const opening = y < 0 ? 2.81 : 3.52
  b.block(x, y + opening - 0.05, -1.38, w, 0.17, 2.46, 0x544c41)
  b.block(x, y + (h + opening) / 2, -1.304, w - 0.042, h - opening, 2.55, tint)
  const sign = Math.min(w - 0.41, y < 0 ? 4.28 : 6.81, (h - opening - 0.11) * 5.81)
  pr.add(key, 'sign', x, y + (y < 0 ? 3.24 : (h + 3.52) / 2), -0.009, 0, sign, sign * 0.169)
  b.block(x, y + opening - 0.07, -0.18, range, 0.092, 0.244, 0xfbedd4, glow)
  const menu = y < 0 ? 2.358 : 2.823
  b.block(x, y + menu, -0.913, range - 0.62, y < 0 ? 0.728 : 1.094, 0.12, dark)
  b.wall(x, y + menu, -0.849, range - 0.76, y < 0 ? 0.694 : 1.001, 0, counterCard(dish))
  for (const side of [-1, 1]) {
    b.block(x + side * (w / 2 - 0.071), y + 1.79, -1.319, 0.141, 3.59, 2.602, dark, steel)
    b.block(x + side * (w / 2 - 0.238), y + 1.799, -0.157, 0.078, 3.58, 0.175, bronze, steel)
  }
  b.block(x, y + 0.51, -0.541, range, 1.04, 0.822, 0xb69d78)
  b.block(x, y + 1.03, -0.59, range, 0.083, 0.94, cream, steel)
  b.block(x, y + 0.97, -0.117, range, 0.062, 0.045, warm, glow)
  b.block(x, y + 0.073, -0.096, range, 0.142, 0.064, dark)
  for (let j = 0; j < range - 0.03; j += 0.092)
    b.block(x - range / 2 + j, y + 0.514, -0.105, 0.04, 0.831, 0.051, 0x714629)
  for (const level of [0.86, 1.93]) b.block(x, y + level, -2.23, range, 0.095, 0.468, 0xbec9bf, steel)
  for (let j = 1; j < range / 0.49; j++) {
    const u = x - range / 2 + j * 0.49
    s.block(u, y + 2.154, -2.269, 0.241, 0.32, 0.267, cream, solid, 0, 0, 0, drum)
    for (const k of [-1, 1])
      s.block(u, y + 2.149 + 0.116 * k, -2.269, 0.252, 0.026, 0.278, 0x94674c, steel, 0, 0, 0, drum)
  }
  // Clear service gap on the centreline. Registers, tray stack and
  // heated display remain to either side of the staff position.
  b.block(x - 0.79, y + 1.17, -0.58, 0.065, 0.232, 0.074, dark)
  b.block(x - 0.79, y + 1.375, -0.58, 0.558, 0.315, 0.056, dark)
  b.block(x - 0.79, y + 1.381, -0.55, 0.496, 0.256, 0.013, 0x7ebdd6, glow)
  for (let j = 0; j < 6; j++) s.block(x + 0.69, y + 1.08 + j * 0.028, -0.603, 0.44, 0.019, 0.296, 0x252f32)
  const length = range * 0.355,
    mid = x + range * 0.289
  for (const d of [-1, 1]) {
    b.block(mid + length * d * 0.5, y + 1.465, -0.456, 0.033, 0.791, 0.675, 0x999b94, steel)
    s.block(x + d * range * 0.33, y + 1.47, -2.221, 0.76, 0.985, 0.412, 0x9da29d, steel)
    for (const k of [-1, 1])
      s.block(x + d * range * 0.33 + k * 0.17, y + 1.46, -1.998, 0.28, 0.576, 0.042, 0x343b3b)
  }
  b.block(mid, y + 1.461, -0.116, length, 0.787, 0.027, 0xafd8d3, glass)
  for (const dy of [1.13, 1.477, 1.84]) {
    b.block(mid, y + dy, -0.436, length, 0.05, 0.637, 0x9c9992, steel)
    b.block(mid, y + dy - 0.028, -0.18, length, 0.024, 0.044, warm, glow)
  }
  const n = Math.max(2, Math.floor(length / 0.41))
  for (let j = 0; j < n; j++)
    for (const level of [1.161, 1.503]) {
      const a = mid + length * ((j + 0.5) / n - 0.5),
        h = y + level,
        z = -0.426
      s.block(a, h + 0.018, z, 0.343, 0.033, 0.34, cream, solid, 0, 0, 0, drum)
      if (bakery) {
        const tint = [0x9c512c, 0xf1c299, 0x50270f][j % 3]
        for (let i = -1; i <= 1; i++)
          s.block(a, h + 0.071, z + i * 0.152, 1, 1, 1, tint, solid, 0, Math.PI / 2, 0, cake)
      } else if (dish === 'tacos') {
        for (const d of [-1, 1]) {
          s.block(a + 0.056 * d, h + 0.1, z, 0.022, 0.14, 0.217, 0xebba54, solid, 0, 0, -0.28 * d)
          for (let k = -2; k <= 2; k++)
            s.dot(
              a + 0.029 * d,
              h + 0.155 + 0.011 * k,
              z + 0.039 * k,
              0.051,
              0.059,
              0.049,
              [0x75311b, 0x6c8d36, 0xe2ac3b, 0xbd3b26, 0x508235][k + 2],
              solid,
              true,
            )
        }
      } else if (dish === 'pizza') {
        s.block(a, h + 0.075, z, 0.305, 0.067, 0.305, 0xe3b75e, solid, 0, 0, 0, drum)
        s.block(a, h + 0.112, z, 0.264, 0.021, 0.264, 0xb83520, solid, 0, 0, 0, drum)
        for (let k = 0; k < 6; k++)
          s.dot(
            a + 0.092 * Math.sin(k),
            h + 0.14,
            z + 0.092 * Math.cos(k),
            0.052,
            0.021,
            0.054,
            0xffdc91,
            solid,
            true,
          )
      } else if (dish === 'matcha' || dish === 'cakes') {
        s.block(a, h + 0.115, z, 0.186, 0.159, 0.142, dish === 'matcha' ? 0x739247 : 0xa96333)
        s.block(a, h + 0.189, z, 0.19, 0.026, 0.147, 0xffe5bc)
        s.dot(a, h + 0.234, z, 0.081, 0.08, 0.066, dish === 'matcha' ? 0x4d7a27 : 0xcc3128, solid, true)
      } else if (dish === 'burger' || dish === 'critters') {
        for (const [k, tint] of [0xd3953f, 0x738d2b, 0x5e331b, 0xfac44e, 0xab2f20, 0xe8a458].entries()) {
          s.block(a, h + 0.051 + k * 0.025, z, 0.223, 0.031, 0.221, tint, solid, 0, 0, 0, drum)
        }
        s.dot(a, h + 0.188, z, 0.227, 0.081, 0.224, 0xe2a257)
      } else if (dish === 'coffee' || dish === 'beer' || dish === 'ice') {
        s.block(a, h + 0.138, z, 0.101, 0.184, 0.101, 0xf2c674, solid, 0, 0, 0, drum)
        s.block(a, h + 0.235, z, 0.11, 0.023, 0.11, cream, solid, 0, 0, 0, drum)
      } else {
        s.block(a, h + 0.105, z, 1, 1, 1, cream, solid, 0, 0, 0, bowl)
        for (let k = 0; k < 12; k++) {
          const t = k * 2.4
          s.dot(
            a + 0.097 * Math.sin(t),
            h + 0.185 + 0.024 * Math.sin(k),
            z + 0.087 * Math.cos(t),
            0.102,
            0.083,
            0.079,
            dish === 'udon' ? (k % 3 ? 0xf5d7a4 : 0x729031) : k % 3 ? 0xae5729 : 0xd78c35,
            solid,
            true,
          )
        }
      }
    }
}
