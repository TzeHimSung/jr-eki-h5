import { glow, label, steel } from '../../../core/art.ts'
import { plaque, print, Shop, terminal, windowGlass } from '../districts/interiors/interiorArt.ts'
import { exchange, exchangeKiosk } from './currencyExchange.ts'
import { cooler, heartMark, sevenStripe, snacks } from './jrKonbini.ts'
import type { SmallMarket } from './jrSmallMarket.ts'

const aluminium = 0xbcc1c2,
  ivory = 0xf7f5ec,
  graphite = 0x46484b

const snackCard = print(264, 354, (c, w, h) => {
  c.fillStyle = '#fff4dd'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ae3b3d'
  c.fillRect(0, 0, w, 69)
  label(c, '大阪のおみやげ', 132, 34, 32, '#fff0cd', 840, 'center', 238)
  for (let i = 0; i < 5; i++) {
    const x = 57 + i * 34,
      y = 191 + 28 * Math.sin(i * 1.37)
    c.fillStyle = '#cc7d36'
    c.beginPath()
    c.arc(x, y, 44, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#6a3822'
    c.beginPath()
    c.ellipse(x, y - 14, 40, 23, 0.15, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#7e963c'
    for (let j = 0; j < 9; j++) c.fillRect(x + 21 * Math.sin(j * 3), y - 14 + 16 * Math.cos(j), 6, 4)
  }
  label(c, 'たこ焼き', 132, 297, 45, '#591f14', 740, 'center', 228)
  label(c, 'OSAKA', 132, 337, 16, '#9f503a', 670, 'center')
})
const bags = plaque('レジ袋', 'SHOPPING BAGS', '#fff7f2', '#30302c', 219, 83)

export function smallMarket(b: Shop, branch: SmallMarket) {
  const { site, doors, promo, exchange: kiosk, fridge, till, west, seasonal } = branch
  const { width: w, depth: d } = site
  const head = kiosk ? 2.003 : 2.329
  const end = w / 2 - (kiosk ? 0.111 : 0.236)
  function sidelights(x0: number, x1: number) {
    const length = x1 - x0,
      n = Math.ceil(length / 1.38)
    for (let i = 0; i < n; i++) {
      const x = x0 + (length * (i + 0.5)) / n
      b.block(x, head / 2, -0.142, length / n - 0.044, head - 0.092, 0.024, 0xc3dee2, windowGlass)
      b.stamp(sevenStripe, x, 1.046, -0.114, length / n - 0.035, 0.072)
    }
    for (let i = 0; i <= n; i++) b.block(x0 + (length * i) / n, head / 2, -0.137, 0.054, head, 0.125, graphite, steel)
    b.block((x0 + x1) / 2, 0.071, -0.139, length, 0.118, 0.158, aluminium, steel)
    b.block((x0 + x1) / 2, head - 0.037, -0.137, length, 0.074, 0.128, graphite, steel)
  }
  const [left, right] = doors
  sidelights(-end, left.left)
  sidelights(right.right, end)
  b.stamp(snackCard, (left.left - end) / 2, 1.294, -0.104, 0.514, 0.696)
  if (kiosk) {
    sidelights(left.right, -0.287)
    sidelights(0.287, right.left)
    b.block(0, 1.001, -0.157, 0.551, 1.986, 0.222, 0xb8b0a2)
    b.block(0, 1.287, -0.054, 0.491, 0.708, 0.061, graphite, steel)
    b.stamp(heartMark, 0, 1.287, -0.019, 0.439, 0.597)
    b.stamp(sevenStripe, 0, 2.207, -0.019, w - 0.37, 0.369)
    for (const a of doors) {
      b.stamp(heartMark, a.x, 2.207, -0.014, 0.416, 0.394)
      b.block(a.x, 0.024, -0.609, a.w - 0.184, 0.012, 1.137, graphite)
    }
    exchangeKiosk(b.at(kiosk))
    b.stamp(exchange, kiosk.x, 0.796, -0.109, 0.747, 0.482)
    b.stamp(plaque('桜橋口内', '5:30 - 24:30', '#f6f2df', '#19642b', 279, 115), 0.931, 1.277, -0.11, 0.763, 0.32)
  }
  if (promo) {
    const rack = b.at(promo)
    rack.block(0, 0.625, -0.235, promo.w, 1.209, 0.047, ivory, steel)
    snacks(rack, 0, 0.232, promo.w - 0.019, 4, 14)
    rack.block(0, 1.222, 0, promo.w, 0.054, 0.491, ivory)
    b.stamp(plaque('おみやげ', 'SOUVENIRS', '#e8ba54', '#2a2e35', 328, 114), 0, 1.096, -0.043, 1.053, 0.258)
    for (const a of doors) b.block(a.x, 0.024, -0.116, a.w, 0.012, 0.141, aluminium, steel)
    b.stamp(plaque('11番のりば', '6:50 - 21:00', '#f4f4f0', '#2a3434', 306, 98), 2.928, 1.547, -0.106, 0.842, 0.304)
    b.stamp(bags, 3.864, 1.372, -0.109, 0.688, 0.251)
    for (const x of [-3.496, 3.493]) {
      b.block(x, 1.421, -0.126, 0.037, 1.496, 0.046, graphite, steel)
      b.block(x + 0.067, 1.159, -0.084, 0.031, 0.482, 0.034, aluminium, steel)
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      b.block((i - 1) * w * 0.285, 2.296, -d / 2 + side * 0.63, w * 0.262, 0.027, 0.088, 0xf6ffff, glow)
  }
  for (const sign of [-1, 1])
    cooler(b, fridge.x + (sign * fridge.w) / 4, fridge.z + 0.265, fridge.w / 2 - 0.019, 3 + sign)
  for (const [i, a] of [west, seasonal, branch.snacks].entries()) {
    const s = b.at(a),
      rows = a === seasonal ? 5 : 6
    snacks(s, 0, a.d / 2 - 0.039, a.w - 0.03, rows, 4 + i)
    s.block(0, 0.818, -a.d / 2 + 0.018, a.w, 1.255, 0.024, ivory)
    const title = a === seasonal ? '駅のおみやげ' : a === west ? 'おにぎり　サンドイッチ' : '大阪の味'
    const color = a === seasonal ? '#994635' : '#267a55'
    const top = 0.229 + rows * 0.244,
      length = Math.min(1.29, a.w - 0.048)
    s.block(0, top - 0.096, a.d / 2 - 0.217, a.w - 0.039, 0.021, 0.354, ivory)
    s.block(0, top, a.d / 2 - 0.064, length + 0.014, 0.159, 0.052, ivory)
    s.stamp(plaque(title, '', color, '#fffaf3', 346, 64), 0, top, a.d / 2 - 0.036, length, 0.148)
  }
  const desk = b.at(till)
  desk.block(0, 0.471, 0.419, till.w - 0.061, 0.91, 0.644, ivory)
  desk.block(0, 0.941, 0.411, till.w - 0.013, 0.056, 0.687, graphite, steel)
  desk.block(0, 0.077, 0.754, till.w - 0.049, 0.111, 0.034, graphite, steel)
  const pay = plaque('お会計', 'CHECKOUT', '#15634e', '#fffcf4', 214, 98)
  terminal(desk, -0.323, 0.969, 0.638, pay)
  desk.stamp(pay, 0, 0.658, 0.747, 0.77, 0.33)
  for (let i = 0; i < 4; i++) {
    desk.block(0.642, 1.01 + i * 0.046, 0.458, 0.442, 0.038, 0.29, 0xaf652e)
    desk.block(0.642, 1.01 + i * 0.046, 0.459, 0.093, 0.041, 0.292, ivory)
  }
  desk.block(0, 2.094, -0.042, 1.342, 0.243, 0.108, 0xe7eff3)
  desk.stamp(plaque('レジ', 'CHECKOUT', '#ecf1f3', '#21516b', 341, 74), 0, 2.094, 0.019, 1.282, 0.212)
  for (const x of [-0.484, 0.484]) desk.block(x, 2.253, -0.042, 0.021, 0.135, 0.024, aluminium, steel)
  const board = plaque('ご案内', 'INFORMATION', '#2c6c98', '#f3fcfc', 200, 72)
  desk.block(0.864, 1.386, -0.777, 0.419, 0.379, 0.103, ivory)
  desk.stamp(board, 0.864, 1.49, -0.721, 0.391, 0.146)
  desk.stamp(bags, 0.864, 1.285, -0.721, 0.397, 0.164)
}
