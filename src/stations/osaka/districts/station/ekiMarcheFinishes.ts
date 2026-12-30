import { glow, label, steel } from '../../../../core/art.ts'
import { Shop, glaze, print, wood } from '../interiors/interiorArt.ts'
import type { EkiTenant } from './ekiMarcheUnits.ts'
import type { ShopFit } from './ekiMarcheFit.ts'

type Theme = EkiTenant['theme']
type Ink = CanvasRenderingContext2D
const pale = 0xf1ddb8,
  smoke = 0x433c36,
  brass = 0xc49968

function circle(c: Ink, x: number, y: number, w: number, h: number, color: string, angle = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
  c.fill()
}

function handbill(t: EkiTenant) {
  const theme = t.theme
  const tea = ['espresso', 'beans', 'pasta', 'bakery'].includes(theme)
  const broth = ['udon', 'noodles', 'dashi', 'okinawa', 'hotpot'].includes(theme)
  const sushi = ['sushi', 'seafood'].includes(theme)
  const drink = theme === 'pub' || theme === 'sake'
  return print(232, 312, (c, w, h) => {
    c.fillStyle = '#f3e9d4'
    c.fillRect(0, 0, w, h)
    c.fillStyle = t.bg
    c.fillRect(8, 8, w - 16, 46)
    label(c, t.jp, w / 2, 32, 24, t.fg, 730, 'center', w - 30)
    c.fillStyle = t.accent
    c.fillRect(8, 54, w - 16, 5)
    const x = w / 2,
      y = 158
    circle(c, x + 4, y + 11, 91, 74, '#cfbc9e')
    circle(c, x, y, 91, 74, '#faf2df')
    circle(c, x, y, 79, 63, tea ? '#b09777' : broth ? '#906036' : '#e6d1ab')
    if (tea) {
      circle(c, x, y, 60, 52, '#fef9ed')
      circle(c, x, y, 53, 45, '#754331')
      circle(c, x, y, 46, 39, '#b77447')
      for (let i = 0; i < 5; i++) circle(c, x - 13 + 6 * i, y - 18 + i * 8, 27 - i * 4.5, 4, '#fff0cd', -0.375)
      circle(c, x + 58, y, 18, 14, '#fef9ed')
      circle(c, x + 58, y, 11, 8, '#b09777')
    } else if (broth) {
      for (let i = 0; i < 18; i++) {
        c.beginPath()
        c.moveTo(77 + 2 * i, 118)
        c.bezierCurveTo(144, 128, 42 + 7 * i, 201, 138 + i, 194)
        c.strokeStyle = i % 3 ? '#eed398' : '#fff5ce'
        c.lineWidth = 3
        c.stroke()
      }
      for (const [dx, dy] of [
        [-26, -18],
        [28, 14],
      ]) {
        circle(c, x + dx, y + dy, 21, 17, '#ffedc4', -0.413)
        circle(c, x + dx, y + dy, 12, 10, '#e29e32', -0.327)
      }
      for (let i = 0; i < 8; i++) circle(c, 78 + i * 7, 185 + 7 * Math.sin(i), 7, 4, '#55874a', 0.814 * i)
    } else if (sushi) {
      for (let i = 0; i < 5; i++) {
        const dx = x + 49 * Math.cos(i * 1.257),
          dy = y + 36 * Math.sin(i * 1.257)
        circle(c, dx, dy, 24, 14, '#fff7d5', 1.257 * i + 1)
        circle(c, dx, dy - 6, 25, 11, i % 2 ? '#cd6146' : '#d78b59', 1.257 * i + 1)
      }
      circle(c, x, y, 16, 14, '#6c9849')
    } else if (drink) {
      c.fillStyle = '#475344'
      c.fillRect(86, 126, 55, 81)
      c.fillRect(104, 102, 19, 28)
      c.fillStyle = '#fff9e2'
      c.fillRect(92, 143, 43, 47)
      label(c, '酒', 113, 168, 26, '#7e3a2b', 830, 'center')
      circle(c, 151, 190, 23, 17, '#f2e6d1')
      circle(c, 151, 185, 21, 11, '#9c6330')
    } else if (theme === 'omelette') {
      circle(c, x, y, 72, 46, '#ebac31', -0.219)
      circle(c, x, y - 6, 68, 43, '#f6c447', -0.219)
      circle(c, x, y - 11, 48, 14, '#ba3223', -0.288)
    } else if (theme === 'rice') {
      c.fillStyle = '#fffbef'
      c.beginPath()
      c.moveTo(x, 100)
      c.lineTo(60, 193)
      c.lineTo(172, 193)
      c.fill()
      c.fillStyle = '#263a34'
      c.fillRect(92, 149, 49, 51)
    } else {
      const greens = theme === 'salad' || theme === 'subs'
      for (let i = 0; i < 7; i++) {
        circle(
          c,
          76 + i * 14,
          143 + i * 5,
          12,
          28,
          greens ? ['#4c8131', '#9cb638', '#cf4a35'][i % 3] : i % 2 ? '#9c4d2f' : '#be713a',
          0.593,
        )
        circle(c, 74 + i * 14, 138 + i * 5, 4, 21, greens ? '#c6d379' : '#e5a661', 0.64)
      }
      for (let i = 0; i < 5; i++) circle(c, 69 + i * 8, 178 + i * 3, 8, 6, '#678947', i * 1.512)
    }
    label(c, t.en, w / 2, 261, 16, '#3c302a', 850, 'center', w - 24)
    label(c, t.sub, w / 2, 281, 11, '#554235', 620, 'center', w - 24)
    c.fillStyle = t.accent
    c.fillRect(10, h - 17, w - 20, 6)
  })
}

function frame(p: Shop, x: number, y: number, z: number, w: number, h: number, art: ReturnType<typeof handbill>) {
  p.block(x, y, z, w + 0.059, h + 0.059, 0.039, smoke, wood)
  p.block(x, y, z + 0.023, w + 0.02, h + 0.018, 0.011, brass, steel)
  p.stamp(art, x, y, z + 0.031, w, h)
}

const woodLining = new Set<Theme>(['grill', 'hotpot', 'udon', 'chicken', 'dashi', 'sake', 'seafood'])
const ceramic = new Set<Theme>(['sushi', 'noodles', 'subs', 'pub', 'skewers'])
const diningMenu: Partial<Record<Theme, string[]>> = {
  okinawa: ['沖縄そば', 'タコライス', 'ゴーヤー', '海ぶどう'],
  grill: ['牛たん焼', '麦ごはん', 'とろろ', 'テールスープ'],
  hotpot: ['もつ鍋', '辛子明太子', '九州料理', '白ごはん'],
  sushi: ['まぐろ', 'サーモン', 'えび', '玉子'],
  pub: ['刺身', '一品料理', '揚げ物', '生ビール'],
  noodles: ['麺', '替え玉', '煮玉子', '餃子'],
  dimSum: ['点心', '小籠包', '炒飯', '担々麺'],
  pasta: ['和パスタ', '甘味', 'お茶', '季節限定'],
  udon: ['氷見うどん', '天ぷら', '出汁', 'おにぎり'],
  skewers: ['とりかわ', '砂ずり', '手羽先', '焼き鳥'],
  seafood: ['造り', '浜焼き', '煮魚', '地酒'],
  sake: ['純米酒', '吟醸酒', '利き酒', '酒の肴'],
  chicken: ['かしわ飯', '唐揚げ', '出汁巻き', '味噌汁'],
  omelette: ['オムライス', '洋食', 'サラダ', 'スープ'],
  dashi: ['出汁', '茶漬け', 'ご飯', '小鉢'],
  rice: ['おにぎり', '豚汁', '玉子焼き', '唐揚げ'],
  cutlets: ['ロースかつ', 'ヒレかつ', '洋食', 'ごはん'],
  beef: ['ビフテキ重', '肉飯', '惣菜', '味噌汁'],
}
function slats(t: EkiTenant) {
  const dishes = diningMenu[t.theme]
  if (!dishes) return
  return print(221, 189, (c, w, h) => {
    c.fillStyle = '#433228'
    c.fillRect(0, 0, w, h)
    for (const [i, dish] of dishes.entries()) {
      const x = 5 + i * 54
      c.fillStyle = i % 2 ? '#e9cfa1' : '#f2dbb1'
      c.fillRect(x, 5, 49, h - 11)
      for (const [j, k] of [...dish].entries()) label(c, k, x + 24, 25 + j * 23, 19, '#482c20', 660, 'center', 41)
      c.fillStyle = '#9d452c'
      c.fillRect(x + 14, h - 25, 19, 13)
    }
  })
}

// Install on the inside of the actual shop panel, never across the
// glazed entrance or on the through-passage side of a party wall.
export function interiorFinish(b: Shop, fit: ShopFit) {
  const t = fit.tenant
  if (t.use !== 'dining' && t.use !== 'bar') return
  const art = handbill(t),
    menu = slats(t)
  for (const wall of fit.panels) {
    if (wall.finish !== 'solid' || wall.w < 2.34) continue
    const p = b.at(wall).at({ x: 0, z: 0, yaw: Math.PI })
    const w = wall.w - 0.026,
      h = wall.h,
      woodwork = woodLining.has(t.theme)
    const bar = ceramic.has(t.theme)
    const wash = bar ? 0xebe6d8 : woodwork ? 0x9a6843 : 0xd6c4ab
    if (bar || woodwork) {
      p.block(0, 1.74, 0.073, w, 1.344, 0.022, wash, woodwork ? wood : glaze)
      if (bar) {
        for (let i = 0; i < 8; i++) p.block(0, 1.089 + i * 0.185, 0.087, w, 0.008, 0.012, 0xb6af9c)
        const n = Math.ceil(w / 0.356)
        for (let i = 1; i < n; i++) p.block(w * (i / n - 0.5), 1.73, 0.088, 0.007, 1.292, 0.013, 0xc7bcaa)
      } else {
        const n = Math.ceil(w / 0.154)
        for (let i = 1; i < n; i++) p.block(w * (i / n - 0.5), 1.73, 0.09, 0.017, 1.318, 0.026, 0x714832, wood)
      }
    }
    if (h > 2.92) {
      p.block(0, 2.524, 0.089, w, 0.143, 0.063, smoke, wood)
      p.block(0, 2.449, 0.109, w - 0.045, 0.018, 0.048, 0xffda97, glow)
    }
    if (Math.abs(Math.cos(wall.yaw - fit.site.yaw)) > 0.999 && fit.site.depth > 3.9) continue
    const count = Math.max(1, Math.floor(w / 2.229))
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * Math.min(2.42, w / count)
      if (i % 2 === 1 && menu) frame(p, x, 1.714, 0.116, 1.021, 0.878, menu)
      else frame(p, x, 1.732, 0.116, 0.682, 0.922, art)
    }
  }
  // Condiments, water beakers and menu slips give each position a focus
  // at sitting height while the standing aisle behind it stays clear.
  for (const table of fit.dining.tables) {
    const p = b.at(table)
    const bar = table.kind === 'counter'
    const n = bar ? Math.max(1, Math.floor(table.w / 1.546)) : 1
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) / 2) * table.w) / n - (bar ? 0 : table.w * 0.326),
        y = bar ? 0.785 : 0.739,
        z = t.theme === 'sushi' ? -0.075 : bar ? -0.401 : -0.203
      p.block(x, y + 0.014, z, 0.218, 0.025, 0.142, 0x70452f, wood)
      p.round(x - 0.047, y + 0.094, z, 0.061, 0.14, 0x674031, glaze)
      p.round(x - 0.047, y + 0.172, z, 0.041, 0.031, t.accent)
      p.round(x + 0.044, y + 0.085, z, 0.064, 0.121, 0x543d33, wood)
      for (let j = 0; j < 4; j++)
        p.pipe(x + 0.044, y + 0.113, z, x + 0.017 + j * 0.021, y + 0.206, z + (j % 2 ? 0.022 : -0.021), 0.006, pale)
    }
  }
}
