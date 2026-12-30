import * as T from 'three'
import { glass, glow, steel, type Color } from '../../../../core/art.ts'
import { diningFurniture } from '../../station/diningFurniture.ts'
import { Shop, plaque, print, wood, glaze } from '../interiors/interiorArt.ts'
import { cup, espresso, pastries } from '../interiors/interiorDining.ts'
import { paymentScreen } from './ekiMarcheGoods.ts'
import type { ShopFit } from './ekiMarcheFit.ts'
import type { EkiTenant } from './ekiMarcheUnits.ts'

const iron = 0x363131,
  silver = 0xada9a1,
  crockery = 0xfff3d9,
  darkOak = 0x694333,
  ash = 0xba8b5d
type Theme = EkiTenant['theme']
const rimmed = new T.CylinderGeometry(0.5, 0.31, 1, 14)
const rice = 0xfff4d6
const menu: Partial<Record<Theme, string>> = {
  okinawa: '沖縄そば  ｜  ゴーヤー',
  grill: '牛たん焼  ｜  麦飯',
  hotpot: 'もつ鍋  ｜  明太子',
  sushi: '握り  ｜  巻き寿司',
  pub: 'お造り  ｜  串揚げ',
  noodles: 'ラーメン  ｜  替え玉',
  dimSum: '小籠包  ｜  焼き餃子',
  pasta: '和パスタ  ｜  甘味',
  udon: '氷見うどん  ｜  天ぷら',
  skewers: 'とりかわ  ｜  焼鳥',
  seafood: '鮮魚  ｜  煮付け',
  sake: '日本酒  ｜  利き酒',
  beans: '焙煎豆  ｜  珈琲',
  chicken: 'かしわ飯  ｜  だし巻き',
  omelette: 'オムライス',
  dashi: '出汁  ｜  ご飯',
  rice: 'おにぎり  ｜  豚汁',
  cutlets: 'ロースかつ  ｜  ヒレかつ',
  beef: 'ビフテキ重  ｜  肉飯',
  salad: 'サラダボウル',
  subs: 'サンドイッチ',
}
const green = [0x477d3c, 0xd84035, 0xe1a93b, 0x773249, 0x9abd49, 0xffe2b4]
const neon = plaque('利き酒', 'TASTING', '#2a3439', '#fff5db', 167, 59)

function bottle(p: Shop, u: number, h: number, v: number, tone: Color, n: number) {
  p.round(u, h + 0.116, v, 0.104, 0.216, tone, glaze)
  p.oval(u, h + 0.207, v, 0.104, 0.085, 0.104, tone, glaze)
  p.round(u, h + 0.26, v, 0.047, 0.086, tone, glaze)
  p.round(u, h + 0.316, v, 0.053, 0.049, n % 2 ? 0xc19261 : 0xb5b3ad, steel)
  p.block(u, h + 0.126, v + 0.051, 0.074, 0.126, 0.008, n % 2 ? 0xeeead8 : 0xe4bbac)
  p.block(u, h + 0.13, v + 0.057, 0.014, 0.091, 0.006, iron)
}

function sample(b: Shop, kind: Theme, x: number, y: number, z: number) {
  const p = b.at({ x, z, yaw: 0 })
  if (kind === 'rice') {
    p.block(0, y + 0.014, 0, 0.26, 0.027, 0.198, 0xa47643, wood)
    p.block(0, y + 0.114, 0, 0.141, 0.14, 0.078, rice, glaze, 0, 0, Math.PI / 4)
    p.block(0, y + 0.064, 0.031, 0.094, 0.089, 0.03, 0x253c2f)
  } else if (kind === 'udon' || kind === 'noodles' || kind === 'dashi' || kind === 'okinawa') {
    p.block(0, y + 0.061, 0, 0.234, 0.114, 0.234, kind === 'noodles' ? 0x943b2f : crockery, glaze, 0, 0, 0, rimmed)
    p.round(0, y + 0.121, 0, 0.209, 0.011, 0x8a5128)
    for (let i = 0; i < 4; i++)
      p.oval(
        0.054 * Math.sin(i * 1.72),
        y + 0.133,
        0.064 * Math.cos(i * 1.72),
        0.079,
        0.029,
        0.066,
        i === 0 ? 0x46823a : 0xf5dc9c,
      )
  } else if (kind === 'omelette') {
    p.round(0, y + 0.017, 0, 0.288, 0.037, crockery, glaze)
    p.oval(0, y + 0.069, 0, 0.224, 0.096, 0.146, 0xf5c337, glaze)
    p.oval(0, y + 0.117, 0, 0.137, 0.014, 0.068, 0xb83827, glaze)
  } else if (kind === 'beef' || kind === 'grill' || kind === 'skewers' || kind === 'cutlets') {
    p.block(0, y + 0.034, 0, 0.286, 0.061, 0.197, 0x4d3028, wood)
    p.block(0, y + 0.067, 0, 0.261, 0.017, 0.179, rice)
    for (let i = -2; i <= 2; i++) {
      p.block(i * 0.045, y + 0.094, 0, 0.038, 0.036, 0.143, kind === 'cutlets' ? 0xc57d37 : 0x8b4030, glaze, -0.077)
      if (kind === 'skewers') p.block(i * 0.045, y + 0.092, 0.103, 0.007, 0.007, 0.077, 0xbf975f)
    }
  } else {
    p.round(0, y + 0.014, 0, 0.239, 0.025, crockery, glaze)
    for (let i = 0; i < 5; i++) {
      const angle = i * 1.233
      p.oval(
        0.06 * Math.cos(angle),
        y + 0.058,
        0.06 * Math.sin(angle),
        0.093,
        0.079,
        0.082,
        kind === 'chicken' ? 0xc07136 : kind === 'seafood' ? 0xdf8964 : green[i],
      )
    }
  }
}

const canopy = print(565, 184, (c, w, h) => {
  c.fillStyle = '#e7c981'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 8; i++) {
    c.strokeStyle = i % 2 ? '#74513d' : '#745c40'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(i * 81, h)
    c.quadraticCurveTo(i * 79 - 53, h * 0.66, i * 82 + 44, 0)
    c.stroke()
  }
  for (let i = 0; i < 67; i++) {
    c.save()
    c.translate((i * 179) % w, (i * 53) % h)
    c.rotate(i * 2.25)
    c.fillStyle = ['#a94323', '#756e43', '#bf5b2b', '#cc7a32'][i % 4]
    c.beginPath()
    c.moveTo(0, 0)
    for (let k = -2; k <= 2; k++) {
      const a = k * 0.555,
        r = 12 + ((i * k + 7) % 6)
      c.lineTo(r * Math.sin(a), r * Math.cos(a))
      c.lineTo(0.4 * r * Math.sin(a + 0.273), 0.4 * r * Math.cos(a + 0.273))
    }
    c.fill()
    c.restore()
  }
})

// The miniature conveyor runs along the length of R06's counter. Keep
// both return bends, trays and supports inside the dining footprint.
function sushiBelt(parent: T.Group, f: ShopFit, b: Shop) {
  const bar = f.dining.tables[0],
    p = b.at(bar)
  const root = new T.Group()
  parent.add(root)
  root.name = 'Ganko sushi conveyor'
  const radius = 0.134,
    d = -0.334,
    half = bar.w / 2 - 0.266
  root.position.set(bar.x + Math.sin(bar.yaw) * d, 0.917, bar.z + Math.cos(bar.yaw) * d)
  root.rotation.y = bar.yaw
  p.block(0, 0.847, d, half * 2, 0.112, 0.427, 0x4b4031, steel)
  p.block(0, 0.908, d, half * 2, 0.019, 0.448, silver, steel)
  for (const s of [-1, 1]) {
    p.round(half * s, 0.847, d, 0.427, 0.112, 0x4b4031, steel)
    p.round(half * s, 0.908, d, 0.448, 0.019, silver, steel)
    p.block(s * (half + 0.166), 1.751, d, 0.044, 1.907, 0.046, 0xd9c7a4, steel)
    p.block(0, 2.217, d + s * 0.293, bar.w - 0.074, 0.156, 0.039, 0xffe4bc, glow)
    p.block(0, 2.32, d + s * 0.293, bar.w - 0.034, 0.052, 0.058, 0x924030, wood)
  }
  p.block(0, 2.221, d, bar.w - 0.092, 0.091, 0.58, 0xb88349, wood)
  for (let i = 0; i < 5; i++) {
    const v = i * 0.255
    const z = d + 1.22 - 1.046 * Math.cos(v)
    p.block(0, 2.373 + 1.046 * Math.sin(v), z, bar.w - 0.106, 0.273, 0.032, 0xeaaf4a, wood, 0, v)
  }
  p.stamp(canopy, 0, 2.81, d + 0.517, bar.w - 0.086, 1.027, 0, 0.519)
  const section = 2 * half,
    arc = Math.PI * radius,
    length = 2 * (section + arc)
  const plates = Array.from({ length: 9 }, (_, i) => {
    const plate = new T.Group(),
      q = new Shop(plate)
    root.add(plate)
    q.round(0, 0.014, 0, 0.167, 0.027, i % 2 ? 0x2d557a : 0x934132, glaze)
    for (const s of [-1, 1]) {
      q.soft(0, 0.045, s * 0.032, 0.109, 0.039, 0.052, rice)
      q.soft(0, 0.069, s * 0.032, 0.122, 0.022, 0.059, i % 2 ? 0xf59a66 : 0xc95648)
    }
    q.compile()
    return plate
  })
  return (time: number) => {
    for (const [i, plate] of plates.entries()) {
      const u = (time * 0.133 + (i * length) / plates.length) % length
      const s = u < section + arc ? 1 : -1
      const a = u - (s === 1 ? 0 : section + arc)
      const theta = Math.max(0, (a - section) / radius)
      plate.position.set(
        s * (a < section ? a - half : half + Math.sin(theta) * radius),
        0,
        s * Math.cos(theta) * radius,
      )
      plate.rotation.y = theta + (s === 1 ? 0 : Math.PI)
    }
  }
}

function tasting(p: Shop, f: ShopFit['fittings'][number]) {
  const w = f.w - 0.037, d = f.d - 0.027, opening = w - 0.11
  const base = 0.777, top = 1.637, mid = (base + top) / 2
  const frame = 0x393c39
  p.block(0, base / 2, 0, w, base, d, frame, steel)
  p.block(0, (top + f.h) / 2, 0, w, f.h - top, d, frame, steel)
  for (const side of [-1, 1])
    p.block(side * (w - 0.055) / 2, mid, 0, 0.055, top - base, d, frame, steel)
  p.block(0, mid, -0.111, opening, top - base, d - 0.222, 0xe4d7be)
  // Only the bottles are behind glass. The spouts and cup tray share an open recess below.
  p.block(0, 1.13, 0.215, opening, 0.086, 0.218, silver, steel)
  p.block(0, 1.405, 0.318, opening, 0.464, 0.018, 0xc9e5e6, glass)
  p.block(0, 1.622, 0.265, opening, 0.026, 0.044, 0xffefcc, glow)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.176
    bottle(p, x, 1.165, 0.213, i % 2 ? 0x456349 : 0x594229, i)
    p.block(x, 1.001, 0.263, 0.042, 0.172, 0.047, silver, steel)
    p.round(x, 0.856, 0.263, 0.091, 0.086, crockery, glaze)
  }
  p.block(0, 0.795, 0.215, opening, 0.036, 0.218, silver, steel)
  p.stamp(neon, 0, 1.819, f.d / 2, 0.741, 0.211)
}

function counter(p: Shop, f: ShopFit['fittings'][number], u: EkiTenant, cap: number) {
  const w = f.w,
    d = f.d,
    depth = Math.min(0.598, d * 0.436)
  const front = p.at({ x: 0, z: d / 2 - depth / 2, yaw: 0 })
  const light = u.theme === 'salad' || u.theme === 'subs' || u.theme === 'bakery'
  const office = u.theme === 'print' || u.theme === 'travel' || u.theme === 'optical'
  const bg = light ? 0xe5dbc5 : office ? 0xd7d4cb : darkOak
  front.block(0, 0.518, 0, w - 0.04, 0.956, depth - 0.035, bg, wood)
  front.block(0, 0.995, 0, w, 0.067, depth, light ? whiteStone : 0xc1a483, glaze)
  front.block(0, 0.912, depth / 2 - 0.016, w - 0.088, 0.025, 0.041, 0xffedc6, glow)
  front.block(0, 0.094, depth / 2 - 0.04, w - 0.046, 0.136, 0.032, iron, steel)
  for (let j = 0; j < Math.floor(w / 0.152); j++)
    front.block(0.098 - w / 2 + j * 0.152, 0.498, depth / 2 - 0.013, 0.014, 0.68, 0.022, 0x8b694c, wood)
  paymentScreen(front, w - 0.124, 1.031, office)

  if (u.theme === 'bakery' || u.theme === 'espresso' || u.theme === 'beans') {
    espresso(front, w * 0.147, 1.031, -0.071)
    cup(front, w * 0.317, 1.031, 0.115, crockery, true)
  } else if (u.theme === 'salad' || u.theme === 'subs') {
    const n = Math.floor((w - 0.872) / 0.327)
    for (let i = 0; i < n; i++) {
      const x = 0.38 + (i - (n - 1) / 2) * 0.327
      front.block(x, 1.072, 0, 0.291, 0.084, 0.338, silver, steel)
      for (let j = 0; j < 3; j++)
        front.oval(x - 0.068 + j * 0.067, 1.128, j % 2 ? 0.065 : -0.062, 0.128, 0.094, 0.139, green[i % 6])
    }
    front.block(0.344, 1.263, depth / 2 - 0.027, w - 0.886, 0.478, 0.031, 0xc6dcdd, glass)
    front.block(0.344, 1.509, 0, w - 0.886, 0.022, depth - 0.052, 0xdbeeee, glass)
  } else if (office) {
    const form = plaque(u.theme === 'print' ? 'ACCEA' : u.jp, 'ご案内', u.bg, u.fg, 205, 74)
    front.block(w / 2 - 0.524, 1.167, 0.113, 0.556, 0.279, 0.076, silver, steel)
    front.stamp(form, w / 2 - 0.524, 1.182, 0.156, 0.519, 0.212)
  } else if (u.use === 'dining') {
    const n = Math.max(1, Math.floor((w - 0.784) / 0.382))
    for (let j = 0; j < n; j++) sample(front, u.theme, 0.349 + (j - (n - 1) / 2) * 0.376, 1.033, 0.016)
    front.block(0.35, 1.191, depth / 2 - 0.033, w - 0.806, 0.336, 0.018, 0xc5dddc, glass)
  }

  if (u.theme === 'espresso' || u.theme === 'salad' || u.theme === 'print') return
  const wall = p.at({ x: 0, z: -d / 2 + 0.062, yaw: 0 })
  wall.block(0, cap / 2 - 0.054, 0, w - 0.024, cap - 0.172, 0.11, bg, wood)
  if (u.theme === 'sake' || u.theme === 'skewers' || u.theme === 'pub' || u.theme === 'beans') {
    const n = Math.max(2, Math.floor(w / 0.177))
    for (const y of [1.121, 1.563]) {
      wall.block(0, y - 0.031, 0.137, w - 0.046, 0.053, 0.211, ash, wood)
      for (let j = 0; j < n; j++) bottle(wall, (j - (n - 1) / 2) * 0.165, y, 0.134, j % 2 ? 0x39593a : 0x855b3d, j)
    }
  } else if (u.use === 'dining') {
    wall.block(0, 1.32, 0.103, w - 0.252, 0.969, 0.078, 0xb1ada3, steel)
    for (const h of [1.167, 1.654]) {
      wall.block(0, h, 0.167, w - 0.235, 0.046, 0.259, silver, steel)
      for (let i = -1; i <= 1; i++) wall.round(i * w * 0.246, h + 0.062, 0.179, 0.207, 0.08, crockery, glaze)
    }
  }
  const word = menu[u.theme] ?? u.jp
  const banner = plaque(word, u.sub, u.bg, u.fg, 310, 76)
  wall.stamp(banner, 0, Math.min(2.318, cap - 0.376), 0.084, Math.min(3.21, w - 0.182), 0.431)
}
const whiteStone = 0xeee9db

function okinawaScreen(p: Shop, w: number, h: number) {
  // Perforated ceramic blocks below the open front, translucent lanterns above.
  for (let i = 0; i <= 3; i++) p.block(0, 0.11 + i * 0.239, 0, w, 0.066, 0.097, 0xeadfc4)
  const n = Math.ceil(w / 0.264)
  for (let j = 0; j <= n; j++) p.block((j / n - 0.5) * (w - 0.044), 0.468, 0, 0.045, 0.76, 0.099, 0xeae0c4)
  p.block(0, 0.959, 0, w, 0.071, 0.117, 0xbea278, wood)
  if (h > 3)
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.174
      p.block(x, 2.677, 0, 0.142, 0.245, 0.119, j % 2 ? 0xffc971 : 0xffe4b5, glow)
      p.block(x, 2.798, 0, 0.144, 0.028, 0.12, 0xb67754, steel)
    }
}

export function lowFront(p: Shop, t: EkiTenant, w: number, h: number) {
  if (t.theme === 'okinawa') {
    okinawaScreen(p, w, h)
    return
  }
  p.block(0, 0.407, 0, w, 0.774, 0.129, ash, wood)
  p.block(0, 0.815, 0, w - 0.005, 0.041, 0.137, darkOak, wood)
  p.block(0, 0.983, 0, w - 0.022, 0.321, 0.026, 0xbecfd0, glass)
  p.block(0, 1.154, 0, w, 0.023, 0.067, silver, steel)
}

export function shopFurniture(scene: T.Group, b: Shop, fit: ShopFit) {
  const t = fit.tenant,
    { width: w, height: h, depth: d } = fit.site
  const p = b.at(fit.site)
  if (fit.dining.tables.length) {
    const oak = t.theme === 'rice' || t.theme === 'bakery' || t.theme === 'dashi' || t.theme === 'sushi'
    diningFurniture(b, fit.dining, {
      wood: oak ? 0xbf9566 : darkOak,
      fabric: oak ? 0xb09379 : t.bg,
      top: oak ? 0xdfbc89 : 0xa97c53,
      alternate: t.theme === 'sushi' ? 0xd6c49d : t.accent,
      stools: !oak && t.theme !== 'espresso',
    })
  }
  for (const f of fit.fittings) {
    if (f.kind === 'service') counter(p.at(f), f, t, h)
    if (f.kind === 'tasting') tasting(p.at(f), f)
    if (f.kind === 'shelf' && t.theme === 'bakery') {
      const rack = p.at(f)
      rack.block(0, 0.466, 0, f.w - 0.034, 0.881, f.d - 0.023, ash, wood)
      rack.block(0, 0.919, 0, f.w - 0.025, 0.038, f.d, 0xc9ac80, wood)
      for (const i of [-1, 1]) pastries(rack, (i * f.w) / 4, 0.944, 0, f.w / 2 - 0.2)
    }
    if (f.kind === 'shelf' && t.theme === 'salad') {
      const wall = p.at(f)
      wall.block(0, 1.638, 0, f.w - 0.04, 3.238, 0.22, ash, wood)
      for (let i = 0; i < 21; i++) wall.block((i - 10) * 0.276, 1.642, 0.156, 0.083, 3.228, 0.088, darkOak, wood)
      wall.stamp(plaque('With Green', 'SALAD BOWLS', '#353f33'), 0, 2.261, 0.221, 2.969, 0.632)
    }
  }
  if (t.use === 'dining' || t.use === 'bar') {
    const n = Math.max(1, Math.floor(d / 2.4))
    for (let i = 0; i < n; i++) {
      const z = (-(i + 0.5) * d) / n
      const x = t.theme === 'bakery' ? w / 2 - 0.414 : -w / 2 + 0.47
      p.round(x, h - 0.291, z, 0.021, 0.512, iron, steel)
      p.round(x, h - 0.595, z, 0.244, 0.164, 0xb48854, steel)
      p.round(x, h - 0.688, z, 0.214, 0.047, 0xffedbe, glow)
    }
  }
  return t.theme === 'sushi' ? sushiBelt(scene, fit, b) : undefined
}
