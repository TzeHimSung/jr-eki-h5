import * as T from 'three'
import { contact, glow, label, random, steel } from '../../../../core/art.ts'
import { books, cashiers, racks, tables, type Stand } from './interiorLayout.ts'
import { Shop, downlight, pi, plaque, print, side, terminal, wood, type Print } from './interiorArt.ts'

const oak = 0xc99659,
  honey = 0xe6c481,
  top = 0xead4a9,
  metal = 0x6c5947
const blue = '#004e9d',
  red = '#b12e37'
const subjects = [
  '雑誌',
  '地図ガイド',
  '趣味・実用',
  '語学',
  '芸術',
  '楽譜',
  'コミック',
  '文学',
  '文庫',
  '新刊',
  '社会',
  '新書',
  '人文',
  '文房具',
  '学習参考書',
  '児童',
  '自然科学',
  '洋書',
]
const colours = ['#7d9cb7', '#e8d5b8', '#8b4d43', '#343f5a', '#549182', '#a48473', '#c5444c', '#366477']
const titles = [
  '北の街から',
  '樹々の色',
  '梅田夜景',
  '群青散歩',
  '水辺の街',
  '海を描く',
  '古都紀行',
  '星降る駅',
  '夕暮れの窓',
  '色の見本帖',
  '冬の駅舎',
  '木陰と土',
  '北区の建築',
  '街の余白',
  '旅の夜',
  '森の調べ',
]
const paper = new T.MeshStandardMaterial({ roughness: 0.84 })

// Fictional jackets and spines, not reproductions of publishers' covers.
function jacket(index: number) {
  return print(166, 244, (c, w, h) => {
    const variant = index % 4
    const rng = random(733 + index)
    c.fillStyle = ['#ffecce', '#f8f1da', '#26354a', '#eff2ec'][variant]
    c.fillRect(0, 0, w, h)
    const ink = variant === 2 ? '#f9f5dc' : '#363432'
    if (variant === 0) {
      for (let i = 0; i < 13; i++) {
        const x = i * 12,
          y = 51 + rng() * 73
        c.fillStyle = colours[(index + 2 * i) % 8]
        c.fillRect(x, y, 11, 224 - y)
        c.fillStyle = '#f9efcf'
        for (let j = y + 4; j < 220; j += 13) c.fillRect(x + 3, j, 5, 9)
      }
    } else if (variant === 1) {
      for (let k = 0; k < 12; k++) {
        c.fillStyle = colours[(3 * k + index) % 8]
        c.fillRect(18 + (k % 3) * 45, 62 + Math.floor(k / 3) * 29, 39, 23)
      }
    } else if (variant === 2) {
      c.fillStyle = '#f4c886'
      c.beginPath()
      c.arc(index % 3 ? 114 : 53, 89, 23, 0, 2 * pi)
      c.fill()
      for (let k = 0; k < 5; k++) {
        c.fillStyle = colours[(k * 3 + index + 2) % 8]
        c.beginPath()
        c.moveTo(0, 109 + k * 23)
        c.lineTo(38 + k * 17, 76 + k * 25)
        c.lineTo(w, 131 + k * 15)
        c.lineTo(w, h)
        c.lineTo(0, h)
        c.fill()
      }
    } else {
      for (let k = 0; k < 14; k++) {
        c.fillStyle = colours[(k + index) % 8]
        c.beginPath()
        c.ellipse(18 + 129 * rng(), 76 + 111 * rng(), 9, 27, rng() * pi, 0, 2 * pi)
        c.fill()
      }
    }
    c.fillStyle = colours[(index + 2) % 8]
    c.fillRect(0, 192, w, 52)
    c.fillStyle = '#302d3236'
    c.fillRect(3, 0, 3, h)
    label(c, titles[index], 85, 32, 27, ink, 650, 'center', 147)
    label(
      c,
      ['建築と都市', '色を旅する', '夜の大阪', '季節の便り'][variant],
      84,
      217,
      16,
      '#fff8ea',
      700,
      'center',
    )
  })
}

function spines(index: number) {
  const rng = random(2351 + index)
  return print(752, 150, (c, w, h) => {
    c.fillStyle = '#372625'
    c.fillRect(0, 0, w, h)
    for (let x = 0, j = 0; x < w; j++) {
      const width = Math.floor(11 + rng() * 19),
        y = 2 + Math.floor(rng() * 22)
      const dark = rng() < 0.47,
        accent = colours[Math.floor(rng() * colours.length)]
      c.fillStyle = dark ? accent : rng() < 0.32 ? '#e4d8b8' : '#fff9f1'
      c.fillRect(x + 1, y, width - 1, h - y)
      c.fillStyle = '#352d2d42'
      c.fillRect(x + 1, y, 2, h - y)
      c.fillStyle = dark ? '#fcf3d8' : accent
      c.fillRect(x + 2, 125, width - 3, 10)
      c.fillRect(x + 3, 142, width - 5, 4)
      const title = titles[(j + index) % titles.length]
      for (let i = 0; i < title.length; i++)
        label(
          c,
          title[i],
          x + width / 2,
          y + 16 + 17 * i,
          Math.min(width - 2, 16),
          dark ? '#fff6d9' : '#363235',
          600,
          'center',
        )
      x += width
    }
  })
}

function standingBook(b: Shop, x: number, y: number, z: number, width: number, cover: Print) {
  const h = width * 1.455
  b.block(x, y + h / 2, z, width, h, 0.039, 0xf9eed1, paper)
  b.stamp(cover, x, y + h / 2, z + 0.021, width, h)
  b.block(x, y + 0.013, z + 0.025, width + 0.012, 0.025, 0.018, honey)
}

function section(f: Stand) {
  const x = f.x,
    z = -f.z
  if (z > 26) return x < -13 ? 13 : x < -7 ? 14 : x < 0 ? 15 : x < 13 ? 16 : 17
  if (Math.abs(x) < 0.5) return z < 9 ? 7 : z < 11 ? 6 : 8
  if (x < 0) return z < 8 ? 0 : z < 13 ? 2 : z < 19 ? 4 : 3
  return z < 9 ? 9 : z < 17 ? 10 : z < 20 ? 11 : 12
}

function shelves(root: Shop, f: Stand, i: number, labels: Print[], covers: Print[], bands: Print[]) {
  const p = root.at(f),
    n = section(f)
  const w = f.w - 0.47,
    d = f.d,
    h = Math.abs(f.x) < 0.5 ? 1.832 : 1.991
  const width = w / 3,
    interval = (h - 0.174) / 6
  p.block(0, h * 0.5, 0, w, h, 0.069, oak, wood)
  p.block(0, 0.082, 0, w, 0.158, d - 0.07, metal)
  for (let j = 0; j <= 3; j++) p.block((j - 1.5) * width, h * 0.5, 0, 0.043, h, d - 0.066, oak, wood)
  for (let j = 0; j < 7; j++) {
    const y = 0.171 + interval * j
    p.block(0, y, 0, w, 0.039, d - 0.031, top, wood)
    if (j === 6) continue
    const height = interval - 0.045
    p.block(0, y + interval * 0.5, 0, w - 0.038, height, d - 0.216, 0x564631)
    for (const s of [-1, 1]) {
      const q = p.at({ x: 0, z: 0, yaw: s < 0 ? pi : 0 })
      for (let k = -1; k < 2; k++) {
        const row = (i + k + j + (s < 0 ? 4 : 1)) % bands.length
        q.stamp(bands[row], k * width, y + interval / 2, d / 2 - 0.105, width - 0.047, height)
        if ((k + j + i) % 3 === 0) {
          standingBook(
            q,
            width * (k + 0.184),
            y + 0.02,
            d / 2 - 0.063,
            height * 0.653,
            covers[(row + i) % covers.length],
          )
        } else {
          q.block(
            width * (k - 0.139),
            y + height * 0.51 + 0.01,
            d / 2 - 0.092,
            0.059,
            height - 0.021,
            0.057,
            j % 2 ? 0x718087 : 0xdbc494,
          )
        }
      }
    }
  }
  for (const s of [-1, 1]) {
    const q = p.at({ x: (s * w) / 2, z: 0, yaw: s * side })
    q.block(0, h / 2, 0.034, d, h, 0.048, oak, wood)
    q.stamp(labels[n], 0, h - 0.143, 0.061, d - 0.034, 0.235)
    for (let j = 0; j < 3; j++) {
      q.block(0, 0.257 + 0.438 * j, 0.134, d, 0.048, 0.193, honey, wood)
      for (let k = 0; k < 3; k++)
        standingBook(
          q,
          (k - 1) * 0.253,
          0.286 + 0.438 * j,
          0.149,
          0.215,
          covers[(i + j * 3 + k) % covers.length],
        )
    }
  }
  contact(p, 0, 0, 0, w + 0.8, d + 1.13)
}

function islands(b: Shop, labels: Print[], covers: Print[]) {
  const rng = random(8584)
  const programme = b.screen(590, 800, 8, (c, frame) => {
    c.fillStyle = '#102d54'
    c.fillRect(0, 0, 590, 800)
    c.fillStyle = '#ffd86f'
    c.fillRect(0, 666, 590, 134)
    label(c, '紀伊國屋書店', 295, 88, 55, '#f5f6fb', 700, 'center')
    label(c, ['文庫', '雑誌', '洋書', '新刊'][frame % 4], 295, 736, 77, '#212d38', 660, 'center')
    c.translate(130, 161)
    c.scale(1.935, 1.935)
    covers[frame % covers.length].draw(c, 166, 244)
  })
  for (const [i, f] of tables.entries()) {
    const p = b.at(f),
      isWindow = f.z > -3
    const type = isWindow || f.z > -9 ? (f.x < 0 ? 0 : 9) : f.z < -19 ? 8 : f.x > 0 ? 11 : 1
    p.block(0, 0.363, 0, f.w - 0.109, 0.722, f.d - 0.12, oak, wood)
    p.block(0, 0.752, 0, f.w, 0.068, f.d, honey, wood)
    p.block(0, 1.095, 0, f.w - 0.055, 0.703, 0.086, top)
    for (const s of [-1, 1]) {
      const q = p.at({ x: 0, z: 0, yaw: s < 0 ? pi : 0 })
      q.stamp(labels[type], 0, 0.459, f.d / 2 - 0.052, 1.213, 0.363)
      q.block(0, 1.144, 0.162, f.w - 0.072, 0.043, 0.214, oak, wood)
      const count = Math.floor(f.w / 0.294)
      for (let j = 0; j < count; j++) {
        const x = (j - count / 2 + 0.5) * 0.29
        const cover = covers[(3 * i + j + (s < 0 ? 4 : 0)) % covers.length]
        standingBook(q, x, 1.168, 0.142, 0.204, cover)
        const top = 0.799 + 0.036 * Math.floor(3 + rng() * 6)
        q.block(x, 0.786 + (top - 0.786) / 2, 0.417, 0.244, top - 0.786, 0.348, 0xf7ebcf, paper)
        q.stamp(cover, x, top + 0.001, 0.417, 0.245, 0.35, 0, -side)
        for (let h = 0.805; h < top; h += 0.046) q.block(x, h, 0.59, 0.246, 0.005, 0.011, 0xa98465)
      }
    }
    if (isWindow) {
      p.block(0, 2.144, 0, 0.924, 1.284, 0.078, 0x282726, steel)
      p.block(0, 1.483, 0, 0.043, 0.261, 0.052, metal, steel)
      for (const a of [0, pi]) p.wall(0, 2.144, a ? -0.043 : 0.043, 0.888, 1.221, a, programme)
    }
    contact(p, 0, 0, 0, f.w + 0.963, f.d + 0.875)
  }
}

function windows(b: Shop, covers: Print[]) {
  const guide = print(652, 458, (c, w, h) => {
    c.fillStyle = '#fff8ed'
    c.fillRect(0, 0, w, h)
    c.fillStyle = blue
    c.fillRect(0, 0, w, 74)
    label(c, '紀伊國屋書店　梅田本店', 24, 39, 32, '#fffce7')
    label(c, 'フロアガイド', 623, 39, 26, '#f2dfb7', 540, 'right')
    for (const f of [...tables, ...racks, ...cashiers]) {
      c.save()
      c.translate(w / 2 + 13.6 * f.x, 401 + 7.75 * f.z)
      c.rotate(-f.yaw)
      c.fillStyle = cashiers.includes(f) ? '#293d50' : tables.includes(f) ? '#b35337' : '#638c7d'
      c.fillRect(-6.8 * f.w, -3.88 * f.d, 13.6 * f.w, 7.75 * f.d)
      c.restore()
    }
    label(c, '地蔵横丁', 19, 206, 20, '#263250')
    label(c, '茶屋町', 635, 206, 20, '#263250', 600, 'right')
    label(c, 'BIGMAN', w / 2, 427, 26, '#263250', 650, 'center')
  })
  for (const s of [-1, 1]) {
    const kiosk = b.at({ x: s * 18.86, z: -1.516, yaw: 0 })
    kiosk.block(0, 1.624, 0, 3.451, 2.544, 0.064, metal, steel)
    kiosk.stamp(guide, 0, 1.625, 0.039, 3.324, 2.349)
    kiosk.block(0, 2.927, 0.079, 3.44, 0.043, 0.182, 0xffeca8, glow)
    const wall = b.at({ x: s * 20.986, z: -20, yaw: s * side })
    wall.block(0, 1.578, 0, 3.686, 2.432, 0.013, metal, steel)
    wall.stamp(guide, 0, 1.58, 0.011, 3.554, 2.35)
    for (let j = 0; j < 9; j++) {
      const z = j < 6 ? -2.372 - j * 2.727 : -29.987 - (j - 6) * 3.257
      const p = b.at({ x: s * 20.986, z, yaw: s * side })
      p.block(0, 1.56, 0, 1.723, 2.449, 0.014, metal, steel)
      p.stamp(covers[(j + 4 + 4 * s) % covers.length], 0, 1.565, 0.012, 1.597, 2.34)
      p.block(0, 2.826, 0.002, 1.762, 0.049, 0.022, 0xfff0d7, glow)
    }
  }
}

export function bookshop(b: Shop) {
  const name = plaque('紀伊國屋書店', '', blue, '#fffcf0', 956, 194)
  const banner = plaque('紀伊國屋書店　梅田本店', 'BOOKS KINOKUNIYA    /    UMEDA', blue, '#fffcf0', 968, 187)
  const covers = titles.map((_, i) => jacket(i))
  const bands = Array.from({ length: 8 }, (_, i) => spines(i))
  const labels = subjects.map((title) => plaque(title, '', '#f5ede0', '#253c57', 256, 79))
  const { w, d } = books
  b.block(0, 4.411, -d / 2, w - 0.4, 0.174, d - 0.367, 0xe3ded0)
  for (let i = -10; i <= 10; i++) {
    const x = i * 1.923
    b.block(x, 4.318, -19.5, 0.022, 0.029, 38.57, 0xb4ac99, steel)
    for (let j = 0; j < 19; j++) {
      const z = -1.852 - j * 1.936
      if (i === 0) b.block(x, 4.321, z, 41.64, 0.027, 0.022, 0xb4ac99, steel)
      if ((i + j) % 3 === 0) {
        b.block(x + 0.546, 4.298, z, 0.471, 0.07, 1.238, metal, steel)
        for (const off of [-0.109, 0.109])
          b.block(x + 0.546 + off, 4.253, z, 0.173, 0.039, 1.133, 0xfff8e2, glow)
      } else if (j < 2) downlight(b, x + 0.426, 4.291, z)
    }
  }
  for (const f of books.windows) b.at(f).block(0, 4.021, 0, f.w, 2.075, 0.23, top)
  for (const f of books.doors) {
    const p = b.at(f)
    p.block(0, 4.02, 0, f.w + 0.02, 2.12, 0.243, top)
    p.block(0, 3.384, 0, f.w + 0.112, 0.878, 0.316, 0x074992)
    p.stamp(name, 0, 3.385, 0.166, f.w, 0.846)
    p.stamp(banner, 0, 3.385, -0.166, f.w, 0.83, pi)
  }
  b.stamp(banner, 0, 3.773, -0.052, 7.516, 1.323)
  b.block(0, 3.019, -0.056, 7.585, 0.029, 0.029, 0xffdfbf, glow)
  windows(b, covers)
  racks.forEach((f, i) => shelves(b, f, i, labels, covers, bands))
  islands(b, labels, covers)
  for (const [i, f] of cashiers.entries()) {
    const p = b.at(f)
    const num = [1, 3, 2][i],
      panel = plaque('レジ  ' + num, 'CASHIER', blue, '#fffef4', 348, 134)
    p.block(0, 1.58, 0.04 - f.d / 2, f.w, 3.151, 0.074, 0xe5cfaa, wood)
    p.block(0, 0.521, f.d / 2 - 0.469, f.w - 0.067, 1.042, 0.925, oak, wood)
    p.block(0, 1.045, f.d / 2 - 0.459, f.w, 0.105, 0.938, top)
    p.block(0, 2.626, 0.017, 2.176, 0.743, 0.105, 0x123b65)
    p.stamp(panel, 0, 2.626, 0.079, 2.105, 0.694)
    for (const x of [-0.82, 0.82]) {
      p.block(x, 3.582, 0, 0.037, 1.612, 0.037, metal, steel)
      terminal(p, x, 1.11, f.d / 2 - 0.524, name)
    }
    p.stamp(name, 0, 0.623, f.d / 2, 2.115, 0.453)
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = (13.5 - i * 3.3) * s,
        z = -5.513 - i * 5.98
      const panel = plaque(
        (s < 0 ? ['雑誌', '地図ガイド', '芸術', '語学'] : ['新刊', '社会', '人文', '新書'])[i],
        'BOOKS KINOKUNIYA',
        i % 2 ? blue : red,
        '#fffcf2',
        423,
        104,
      )
      const p = b.at({ x, z, yaw: s * 0.51 })
      p.block(0, 2.972, 0, 3.053, 0.687, 0.116, 0x603634)
      for (const a of [0, pi]) p.stamp(panel, 0, 2.972, a ? -0.068 : 0.068, 3.021, 0.653, a)
      for (const u of [-1.27, 1.27]) p.block(u, 3.82, 0, 0.026, 1.01, 0.026, metal, steel)
    }
  for (let j = -4; j <= 4; j++) {
    const x = j * 4.328
    b.stamp(labels[[13, 13, 14, 15, 8, 16, 16, 17, 17][j + 4]], x, 2.882, -38.762, 3.22, 0.956)
    b.light(x, 2.917, -38.735, 4.329, 2.723)
    b.block(x, 3.766, -38.663, 3.565, 0.071, 0.16, 0xffedbd, glow)
  }
}
