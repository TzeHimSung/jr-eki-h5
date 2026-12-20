import { glow, label, steel } from '../../../../core/art.ts'
import { glaze, pi, plaque, print, Shop, windowGlass } from '../interiors/interiorArt.ts'
import { busD, northDrinks, northLockers, northMaps, postBox } from '../../station/midoNorthLayout.ts'

const black = 0x252929,
  ash = 0xc8c8c1,
  ivory = 0xf3eee5
const lockerInk = '#2f5c56'
const sizeMarks = ['S', 'M', 'L'].map((s) => plaque(s, '', '#1b5353', '#fff8e3', 43, 43))
const coins = plaque('IC', '交通系', '#104683', '#f2fbff', 116, 105)

export function lockerBay(k: Shop, w: number, index: number, heading: string, terminal = false) {
  k.block(0, 1.142, 0, w - 0.007, 2.269, 0.684, black, steel)
  k.block(0, 2.176, 0, w - 0.005, 0.302, 0.695, 0xf6f5ed)
  k.block(0, 2.021, 0.301, w - 0.035, 0.024, 0.092, 0xf6ffe7, glow)
  k.stamp(plaque(heading, '', '#eff4ed', lockerInk, 229, 78), 0, 2.159, 0.351, 0.548, 0.213)
  const n = w < 1 ? 2 : w > 1.34 ? 4 : 3
  const pitch = (w - 0.034) / n
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5 - n / 2) * pitch
    if (terminal && j === 2) {
      k.block(x, 1.039, 0.319, pitch - 0.014, 1.933, 0.065, 0x667977, steel)
      k.block(x, 1.35, 0.341, pitch - 0.032, 0.418, 0.04, black)
      k.stamp(coins, x, 1.336, 0.362, 0.258, 0.268)
      k.block(x, 0.919, 0.355, 0.133, 0.119, 0.013, 0x1f8793, glaze)
      for (const y of [0.73, 1.683]) k.block(x, y, 0.356, 0.173, 0.033, 0.011, black)
      continue
    }
    const doors = ((j + index) % 3) + 2,
      step = 1.918 / doors
    for (let i = 0; i < doors; i++) {
      const y = 0.077 + (i + 0.5) * step
      k.block(x, y, 0.319, pitch - 0.013, step - 0.017, 0.069, i % 2 ? 0xd6d9d4 : 0xd0d4d1)
      k.block(x + pitch * 0.33, y, 0.348, 0.046, 0.211, 0.022, black)
      k.block(x + pitch * 0.33, y + 0.02, 0.358, 0.019, 0.079, 0.008, steelInk, steel)
      k.block(x + pitch * 0.33, y + 0.081, 0.36, 0.019, 0.021, 0.004, (i + j) % 4 ? 0x2ac38b : 0xdb3c28, glow)
      k.stamp(sizeMarks[4 - doors], x - pitch * 0.289, y + step * 0.293, 0.358, 0.059, 0.059)
      for (let u = -1; u <= 1; u++)
        k.block(x, y - step * 0.417 + 0.013 * u, 0.354, 0.112, 0.007, 0.003, 0x737b76)
    }
  }
}

function lockers(b: Shop) {
  const title = plaque('コインロッカー', 'Coin Lockers', lockerInk, '#fffdf3', 596, 112)
  for (const s of northLockers) {
    const k = b.at(s),
      w = s.width
    lockerBay(k, w, Number(s.ref.at(-1)), s.ref, s.ref === 'B-7')
  }
  // One overhead title spans the six numbered modules, the seventh
  // turns onto the short return with the payment panel.
  b.block(130.862, 2.728, -53.798, 3.708, 0.697, 0.082, black)
  for (const s of [-1, 1]) {
    b.stamp(title, 130.862, 2.729, -53.798 + s * 0.046, 3.649, 0.663, s > 0 ? 0 : pi)
    b.block(130.862 + 1.485 * s, 3.526, -53.798, 0.054, 0.987, 0.047, steelInk, steel)
  }
}

const steelInk = 0x8f9896
const labels = ['天然水', '緑茶', '微糖', 'みかん', 'ミルク', 'レモン', 'ラテ', 'お茶'].map((s) =>
  plaque(s, '', '#fffbed', '#182c38', 96, 51),
)
const bottles = [0x5fa8d8, 0x339069, 0x5f3826, 0xfbc045, 0xc8dbc3, 0xedd453, 0x854d32, 0x77ab4b]
export function drinks(
  b: Shop,
  sites: Pick<(typeof northDrinks)[number], 'x' | 'z' | 'yaw' | 'width'>[] = northDrinks,
) {
  for (const [k, s] of sites.entries()) {
    const p = b.at(s),
      w = s.width
    p.block(0, 0.984, -0.019, w - 0.027, 1.949, 0.684, ivory, glaze)
    const name = k ? 'curico' : 'DRINKS'
    const header = plaque(name, '', k ? '#fffdfa' : '#085181', k ? '#1285ad' : 'white', 328, 59)
    p.stamp(header, 0, 1.861, 0.327, w - 0.084, 0.162)
    p.block(-0.036, 1.225, 0.321, w - 0.142, 1.024, 0.033, 0xdcf8fa, glow)
    for (let row = 0; row < 3; row++) {
      const y = 0.78 + row * 0.319
      p.block(-0.037, y, 0.344, w - 0.154, 0.054, 0.041, steelInk, steel)
      for (let j = -4; j <= 4; j++) {
        const x = -0.036 + j * 0.103,
          idx = (j + 4 + row * 2 + k) % 8
        const h = idx === 2 ? 0.145 : 0.208
        p.block(x, y + 0.031 + h / 2, 0.343, 0.079, h, 0.051, bottles[idx])
        p.block(x, y + 0.041 + h, 0.341, 0.049, 0.023, 0.048, ivory)
        p.stamp(labels[idx], x, y + 0.128, 0.371, 0.074, 0.048)
        p.block(x, y, 0.367, 0.064, 0.024, 0.009, idx === 2 ? 0xe78349 : 0x235db1)
      }
    }
    p.block(-0.031, 1.225, 0.377, w - 0.136, 1.027, 0.006, 0xb4d8ea, windowGlass)
    p.block(0.405, 0.827, 0.349, 0.213, 0.445, 0.048, black, steel)
    p.stamp(coins, 0.411, 0.836, 0.377, 0.171, 0.178)
    p.block(-0.037, 0.317, 0.34, 0.851, 0.246, 0.047, black)
    p.block(-0.037, 0.363, 0.361, 0.782, 0.092, 0.021, steelInk, steel)
    for (const d of [-1, 1]) {
      p.block(0.553 * d, 0.802, 0.047, 0.031, 1.344, 0.62, steelInk, steel)
      p.block(0.387 * d, 0.054, 0, 0.233, 0.094, 0.728, black, steel)
    }
  }
}

function areaMap(origin: (typeof northMaps)[number]) {
  return print(611, 655, (c, w, h) => {
    c.fillStyle = '#edece6'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#192734'
    c.fillRect(0, 0, w, 76)
    label(c, '大阪駅周辺案内', 25, 37, 40, 'white', 700)
    label(c, 'UMEDA', 586, 37, 29, '#b4deed', 660, 'right')
    // Same local axes as the map overlay. The marker uses the actual
    // position of this board rather than a common station centroid.
    const x = (n: number) => 182 + n * 0.966,
      z = (n: number) => 353 + n * 0.956
    for (const [a, b, d, e] of [
      [-169, -139, 174, 93],
      [64, -232, 142, 102],
      [222, -207, 184, 181],
      [-162, -62, 309, 111],
      [196, 35, 186, 134],
      [-171, 60, 211, 61],
      [-132, 177, 185, 143],
    ]) {
      c.fillStyle = '#ccd7d0'
      c.fillRect(x(a), z(b), d * 0.966, e * 0.956)
    }
    c.fillStyle = '#bfbba8'
    c.fillRect(x(160), 91, 24, 544)
    c.fillStyle = '#677f90'
    for (let i = 0; i < 6; i++) c.fillRect(x(-165), z(-52 + i * 18), 308, 7)
    for (const [name, u, v] of [
      ['大阪駅', -26, 68],
      ['LUCUA', 38, -96],
      ['ヨドバシ梅田', 135, -168],
      ['阪急大阪梅田駅', 306, -96],
      ['阪急百貨店', 290, 108],
      ['阪神百貨店', -10, 213],
    ] as const) {
      label(c, name, x(u), z(v), 20, '#183542', 720, 'center', 156)
    }
    const X = x(origin.x),
      Z = z(origin.z)
    c.fillStyle = '#e43e38'
    c.beginPath()
    c.arc(X, Z, 9, 0, pi * 2)
    c.fill()
    c.fillRect(X + 6, Z - 25, 105, 32)
    label(c, '現在地', X + 59, Z - 9, 20, 'white', 730, 'center')
    label(c, 'N', 572, 121, 23, '#203038', 660, 'center')
    label(c, '↑', 572, 151, 26, '#203038', 670, 'center')
    label(c, origin.y === 0 ? '1F' : '2F', 45, 613, 34, '#1e394a', 720, 'left')
  })
}

export function northServices(b: Shop) {
  lockers(b)
  drinks(b)
  for (const s of northMaps) {
    // Shop's plane transform is horizontal, so keep the floor elevation
    // on the meshes, not on the local sign frame.
    const p = b.at(s),
      w = s.width,
      y = s.y
    const panel = areaMap(s)
    p.block(0, y + 1.336, 0, w, 1.842, 0.178, 0x32383b, steel)
    for (const side of [-1, 1]) {
      p.block(side * (w / 2 - 0.092), y + 0.988, 0, 0.131, 1.975, 0.221, 0x343738, steel)
      p.stamp(panel, 0, y + 1.365, side * 0.098, w - 0.206, 1.692, side < 0 ? pi : 0)
    }
    p.block(0, y + 2.25, 0, w, 0.052, 0.227, steelInk, steel)
  }
  const post = b.at(postBox)
  const red = 0xc72f24
  post.block(0, 0.778, 0, 0.754, 1.502, 0.49, red, glaze)
  post.block(0, 1.529, 0, 0.808, 0.091, 0.514, red, glaze)
  post.block(0, 0.165, 0, 0.797, 0.311, 0.505, black, steel)
  post.stamp(plaque('〒', '日本郵便', '', 'white', 141, 159), 0, 0.936, 0.25, 0.319, 0.359)
  post.stamp(plaque('2-18', '', '#fff7ea', '#622819', 146, 63), 0, 0.534, 0.249, 0.193, 0.081)
  for (const side of [-1, 1]) {
    const u = side * 0.184
    post.block(u, 1.351, 0.246, 0.314, 0.074, 0.029, black, steel)
    post.block(u, 1.39, 0.251, 0.348, 0.031, 0.027, steelInk, steel)
    post.stamp(
      plaque(side < 0 ? '手紙・はがき' : 'その他の郵便物', '', '#f9f2ea', '#462a24', 184, 54),
      u,
      1.239,
      0.249,
      0.289,
      0.081,
    )
  }
  const p = b.at(busD)
  p.round(0, 1.706, 0, 0.116, 3.369, 0x24604f, steel)
  p.block(0, 1.388, 0, 0.372, 1.373, 0.351, 0x23584b)
  p.block(0, 2.792, 0, 1.742, 0.87, 0.164, black, steel)
  const title = print(652, 301, (c, w, h) => {
    c.fillStyle = '#185343'
    c.fillRect(0, 0, w, h)
    label(c, 'D', 106, 148, 214, '#fffdf1', 700, 'center')
    label(c, 'おりば専用', 409, 109, 74, '#fff', 710, 'center')
    label(c, 'Alighting only', 410, 206, 42, '#fff', 520, 'center')
  })
  for (const side of [-1, 1]) p.stamp(title, 0, 2.79, side * 0.087, 1.692, 0.812, side < 0 ? pi : 0)
}
