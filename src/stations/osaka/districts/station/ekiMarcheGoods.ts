import { glass, glow, steel, type Color } from '../../../../core/art.ts'
import { Shop, glaze, plaque, terminal, wood } from '../interiors/interiorArt.ts'
import type { ShopFit } from './ekiMarcheFit.ts'
import type { EkiTenant } from './ekiMarcheUnits.ts'

const dark = 0x363133,
  white = 0xfff8ef,
  silver = 0xb3b8b6
const foodCodes = [0xce5c33, 0x719a35, 0xd8ae4f, 0xb3452a, 0x8db955, 0xe7a040]
const candy = [0xbd426d, 0x599aaa, 0xefa947, 0xf7dfca, 0x719e83, 0x8275ac]
const skin = [0xf2e4db, 0xf9f0e1, 0xd8987a, 0xce9b99, 0xb59376, 0x96978a]
const marine = [0x3f655f, 0xb67947, 0xdfcdb3, 0x34475a, 0x994934, 0xe7d39f]

const till = plaque('お会計', 'CASHIER', '#244339', '#fffaef', 123, 74)
const receipt = plaque('受付', 'SERVICE', '#6d2833', '#ffffff', 123, 74)
const price = plaque('おすすめ', 'PICK UP', '#fff7d9', '#ba271d', 95, 54)
const dispensing = plaque('商品取出口', '', '#282827', '#fffaf3', 164, 30)
const enter = plaque('受付', 'CHECK IN', '#912f36', '#ffffff', 110, 52)
const evening = plaque('まもなく受付終了', '18:30', '#5f2d2f', '#fff4df', 163, 65)
const limited = plaque('期間限定', 'POP UP STORE', '#fff6df', '#a12c3b', 150, 58)
const cc = plaque('ご案内', 'PRINT & COPY', '#f9f6e9', '#8c222b', 123, 55)

export function paymentScreen(p: Shop, w: number, h: number, office = false) {
  terminal(p, -w / 2 + 0.229, h, 0, office ? receipt : till)
}

// The two machines sell different products. The stock and the card graphics
// are original neutral designs, not scans of packaging or character artwork.
function dispensers(p: Shop, w: number, d: number) {
  const bw = w - 0.04,
    bd = d - 0.063,
    bh = 3.736,
    cz = -d / 2
  // Warm Osaka Station stone cladding core + granite plinth + dark bronze crown
  // so S04's concourse-facing South/West/East backs read as finished architecture.
  p.block(0, 0.12, cz, bw + 0.02, 0.24, bd + 0.02, 0x4b4641, steel)
  p.block(0, 0.254, cz, bw + 0.026, 0.026, bd + 0.026, 0xa5a39c, steel)
  p.block(0, 1.88, cz, bw, bh - 0.48, bd, 0xe4ddd0)
  p.block(0, bh - 0.12, cz, bw + 0.024, 0.24, bd + 0.024, 0x342f2a, steel)
  // Architectural stone reveal lines & side corner pilasters
  for (const ry of [1.24, 2.38, 3.44]) {
    p.block(0, ry, cz, bw + 0.014, 0.022, bd + 0.014, 0x9c9284, steel)
  }
  for (const sx of [-1, 1]) {
    p.block(sx * (bw / 2 - 0.06), 1.88, -d + 0.036, 0.14, bh - 0.48, 0.026, 0xd8cfc0)
    p.block(sx * (bw / 2 + 0.008), 1.88, cz, 0.018, bh - 0.48, 0.03, 0x9c9284, steel)
  }
  // Concourse-facing South backlit directory & poster vitrine (faces Sakurabashi South / Taxi Stand)
  const southZ = -d + 0.018
  p.block(0, 1.78, southZ, 2.48, 1.62, 0.036, 0x2c2926, steel)
  p.block(0, 2.61, southZ - 0.01, 2.44, 0.024, 0.026, 0xffe9c4, glow)
  p.stamp(
    plaque('エキマルシェ大阪', 'EKI MARCHÉ OSAKA  ·  FOOD & DAILY MARKET', '#1d363e', '#fff8e7', 384, 250),
    0,
    1.78,
    southZ - 0.024,
    2.36,
    1.5,
    Math.PI,
  )
  // Sakurabashi-facing West plaque (+X in local coords) & CROST #68-facing East plaque (-X)
  p.block(bw / 2 + 0.014, 2.02, cz, 0.028, 0.88, 0.78, 0x2c2926, steel)
  p.stamp(
    plaque('エキマルシェ大阪', 'EKI MARCHÉ OSAKA', '#213a42', '#fff7e5', 224, 240),
    bw / 2 + 0.032,
    2.02,
    cz,
    0.72,
    0.8,
    Math.PI / 2,
  )
  p.block(-bw / 2 - 0.014, 2.02, cz, 0.028, 0.88, 0.78, 0x2c2926, steel)
  p.stamp(
    plaque('クロスト地下街 B1', 'CROST B1  ·  #68', '#1f2930', '#ffe68c', 224, 240),
    -bw / 2 - 0.032,
    2.02,
    cz,
    0.72,
    0.8,
    -Math.PI / 2,
  )
  for (const i of [-1, 1]) {
    const q = p.at({ x: i * w * 0.229, z: 0.002, yaw: 0 }),
      color = i < 0 ? 0xc34137 : 0x2a568a
    q.block(0, 1.129, 0, 1.558, 2.226, 0.057, color, steel)
    q.block(-0.18, 1.388, 0.039, 1.09, 1.27, 0.028, dark, steel)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 4; k++) {
        const x = (j - 1) * 0.342 - 0.18,
          y = 1.845 - k * 0.303
        q.block(x, y, 0.059, i < 0 ? 0.273 : 0.17, 0.229, 0.025, candy[(k + j) % 6])
        q.block(x, y + 0.017, 0.074, 0.135, 0.098, 0.011, white)
        q.block(x, y - 0.102, 0.089, 0.088, 0.014, 0.012, 0x8ae1b6, glow)
      }
    q.block(-0.18, 1.391, 0.103, 1.073, 1.227, 0.013, 0xd2e7f0, glass)
    q.block(0.562, 1.508, 0.043, 0.277, 0.473, 0.027, 0xfef2d2, glow)
    q.block(0.562, 1.128, 0.046, 0.17, 0.06, 0.03, dark)
    q.block(-0.156, 0.455, 0.042, 1.124, 0.329, 0.026, dark)
    q.stamp(dispensing, -0.156, 0.489, 0.059, 0.879, 0.152)
    q.stamp(
      plaque(i < 0 ? 'グッズ' : 'トレーディングカード', i < 0 ? 'GOODS' : 'CARDS', '#ffdb51', '#262d41', 216, 59),
      0,
      2.115,
      0.037,
      1.364,
      0.172,
    )
  }
}

function deliTray(p: Shop, t: EkiTenant, x: number, y: number, z: number, seed: number) {
  const color = foodCodes[seed % 6]
  p.block(x, y + 0.011, z, 0.324, 0.025, 0.225, 0x36312e, glaze)
  switch (t.theme) {
    case 'donuts':
      for (const dx of [-0.071, 0.071]) {
        p.round(x + dx, y + 0.055, z, 0.128, 0.059, seed % 2 ? 0xe8bd79 : 0x754532)
        p.round(x + dx, y + 0.086, z, 0.034, 0.006, 0x573123)
      }
      break
    case 'mochi':
      for (const dx of [-0.081, 0, 0.081]) {
        p.pipe(x + dx, y + 0.04, z - 0.102, x + dx, y + 0.04, z + 0.146, 0.009, 0xb5905c)
        for (let j = -1; j <= 1; j++) p.oval(x + dx, y + 0.059, z + 0.056 * j, 0.063, 0.054, 0.061, 0xcc802f, glaze)
      }
      break
    case 'buns':
      for (const dx of [-0.068, 0.069]) p.oval(x + dx, y + 0.091, z, 0.135, 0.126, 0.14, 0xffe4c6)
      break
    case 'kimbap':
      for (let j = 0; j < 4; j++) {
        const u = x + (j - 1.5) * 0.071
        p.round(u, y + 0.055, z, 0.064, 0.057, 0x273d25)
        p.round(u, y + 0.086, z, 0.055, 0.007, white)
        p.round(u, y + 0.091, z, 0.031, 0.007, foodCodes[(j + seed) % 6])
      }
      break
    case 'tea':
      p.round(x, y + 0.094, z, 0.11, 0.15, seed % 2 ? 0xc38c58 : 0x644031)
      p.round(x, y + 0.17, z, 0.118, 0.014, white)
      p.round(x, y + 0.217, z, 0.014, 0.092, 0x672324)
      break
    default:
      p.block(x - 0.056, y + 0.051, z, 0.155, 0.067, 0.188, seed % 2 ? white : 0xd6a561)
      p.block(x + 0.091, y + 0.063, z, 0.112, 0.089, 0.155, color)
      p.oval(x + 0.086, y + 0.118, z, 0.088, 0.044, 0.093, 0x82a433)
  }
}

function counter(p: Shop, t: EkiTenant, w: number, d: number, h: number) {
  const narrow = d < 0.6,
    lottery = t.theme === 'lottery'
  const depth = Math.min(0.56, d - 0.008)
  p.block(0, 0.489, -depth / 2, w - 0.028, 0.934, depth - 0.022, lottery ? t.bg : 0x8b5539, wood)
  p.block(0, 0.975, -depth / 2, w - 0.013, 0.071, depth, 0xf5e3c6)
  if (!narrow) {
    const z = Math.min(-0.218, -d + 0.113)
    p.block(0, h / 2, z, w - 0.011, h - 0.042, 0.212, t.bg, wood)
    for (const s of [-1, 1]) p.block(s * (w / 2 - 0.052), h / 2, -d / 2, 0.091, h - 0.028, d - 0.031, 0x916343, wood)
    if (d > 2) {
      p.block(0, 1.781, -1.728, w - 0.14, 3.533, 0.067, 0xdec192, wood)
      const menu = plaque(t.jp, t.sub, t.bg, t.fg, 285, 91)
      p.stamp(menu, 0, 1.873, -1.683, Math.min(2.236, w - 0.32), 0.529)
      p.block(0, 2.307, -1.451, w - 0.19, 0.034, 0.449, 0xfff1d6, glow)
      p.block(0, 0.531, -1.512, w - 0.241, 0.996, 0.303, 0x7f563b, wood)
    }
  }
  const n = Math.max(1, Math.floor((w - 0.248) / 0.367))
  if (lottery) {
    p.block(0, 1.823, -0.101, w - 0.223, 1.477, 0.024, 0xb9cfd3, glass)
    p.block(0, 1.904, -0.19, w - 0.216, 1.553, 0.035, 0xfff4dd, glow)
    p.block(0, 1.347, -0.121, 0.811, 0.419, 0.074, dark, steel)
    p.stamp(plaque('宝くじ', 'Dream Shop', '#fbeb52', '#b44323', 227, 99), 0, 2.173, -0.124, 1.344, 0.581)
    for (const s of [-1, 1]) {
      p.block(s * 0.566, 1.853, -0.077, 0.047, 1.629, 0.062, silver, steel)
      for (let j = 0; j < 5; j++) p.block(s * 0.845, 1.278 + j * 0.233, -0.144, 0.46, 0.195, 0.031, candy[j])
    }
    p.stamp(evening, 0, 0.613, 0.008, 0.753, 0.314)
    return
  }
  const stop = w > 2.6 ? 1 : 0
  const inset = narrow ? 0.186 : 0.283
  for (let j = 0; j < 2; j++) {
    const y = 1.016 + j * 0.247
    if (j) p.block(0, y - 0.014, -inset, w - 0.183, 0.019, depth - 0.101, 0xb6d4e0, glass)
    for (let i = stop; i < n; i++) deliTray(p, t, ((i - (n - 1) / 2) * (w - 0.22)) / n, y, -inset, i + j * 7)
  }
  p.block(0, 1.272, -0.024, w - 0.19, 0.51, 0.019, 0xc6e0e3, glass)
  p.block(0, 1.534, -inset, w - 0.181, 0.021, depth - 0.054, 0xe1edf1, glass)
  p.block(0, 1.491, -inset, w - 0.162, 0.019, 0.044, 0xfff7d4, glow)
  const sections = Math.ceil(w / 1.98)
  for (let i = 0; i <= sections; i++)
    p.block((i / sections - 0.5) * (w - 0.221), 1.268, -0.041, 0.029, 0.539, 0.037, silver, steel)
  p.stamp(plaque(t.jp, t.sub, t.bg, t.fg, 281, 81), 0, 0.562, 0.011, Math.min(w - 0.22, 2.196), 0.429)
  if (stop && !narrow) terminal(p, leftTill(w), 1.012, -0.407, till)
  if (t.theme === 'crepe')
    for (let i = -1; i <= 1; i++) {
      p.pipe(0.57 + i * 0.26, 1.54, -0.386, 0.57 + i * 0.26, 1.769, -0.329, 0.08, 0xe9bd76)
      p.oval(0.57 + i * 0.26, 1.768, -0.328, 0.131, 0.094, 0.125, 0xfff8db)
    }
}
const leftTill = (w: number) => -w / 2 + 0.364

export function booth(b: Shop, fit: ShopFit) {
  const { tenant: t, site: s } = fit
  const p = b.at(s),
    { width: w, depth: d, height: h } = s
  if (t.use === 'unlisted') {
    // F11 only has a plotted shell; the dated pop-up is in Hiroba.
    p.block(0, h / 2, -d / 2, w - 0.016, h - 0.051, d - 0.029, 0x685443)
    for (let i = 0; i < 6; i++)
      p.block(-w / 2 + 0.031, 1.812, (-d * (i + 0.5)) / 6, 0.086, 3.582, d / 6 - 0.017, 0xc8bba7, wood)
    p.block(0, h / 2, -0.024, w - 0.032, h - 0.089, 0.079, 0xbfac98, wood)
    p.block(0, 0.123, -0.016, w - 0.016, 0.152, 0.095, 0x594533, steel)
  } else if (t.use === 'machine') dispensers(p, w, d)
  else counter(p, t, w, d, h)
}

function frames(p: Shop, x: number, y: number, z: number, color: Color) {
  for (const s of [-1, 1]) {
    p.block(x + s * 0.041, y, z, 0.067, 0.044, 0.017, color)
    p.block(x + s * 0.041, y, z + 0.011, 0.057, 0.034, 0.006, 0xb8d2d7, glass)
    p.block(x + s * 0.041, y + 0.004, z - 0.048, 0.058, 0.011, 0.091, color)
  }
  p.block(x, y + 0.009, z, 0.032, 0.009, 0.013, color)
}
function stock(p: Shop, t: EkiTenant, w: number, h: number, d: number, rows: number) {
  const optical = t.theme === 'optical'
  const color =
    t.theme === 'beauty' ? skin : t.theme === 'donki' || t.theme === 'design' || t.theme === 'expo' ? candy : marine
  const cabinet = t.theme === 'konbu' || t.theme === 'beans'
  p.block(0, h / 2, -d + 0.035, w - 0.027, h - 0.026, 0.069, cabinet ? 0x764c38 : 0xe4d4bf, wood)
  for (const s of [-1, 1]) p.block(s * (w / 2 - 0.022), h / 2, -d / 2, 0.042, h - 0.036, d - 0.025, 0x826d55, wood)
  const n = Math.max(2, Math.floor((w - 0.12) / (optical ? 0.238 : 0.178)))
  for (let j = 0; j < rows; j++) {
    const h0 = 0.224 + ((h - 0.289) * j) / rows
    p.block(0, h0 - 0.038, -d / 2, w - 0.051, 0.063, d - 0.027, 0xede0c7, wood)
    p.block(0, h0 - 0.024, -0.044, w - 0.065, 0.033, 0.038, t.accent)
    for (let k = 0; k < n; k++) {
      const x = ((k - (n - 1) / 2) * (w - 0.14)) / n,
        c = color[(Math.floor(k / 2) + j) % color.length]
      if (optical) frames(p, x, h0 + 0.049, -0.097, k % 3 === 0 ? 0xa5754f : 0x252632)
      else if (t.theme === 'produce') {
        p.block(x, h0 + 0.046, -0.159, 0.175, 0.08, 0.275, 0x956438, wood)
        const hue = foodCodes[(Math.floor(k / 3) + j) % 6]
        for (const column of [-1, 1]) {
          p.oval(x + 0.037 * column, h0 + 0.128, -0.148 + 0.052 * column, 0.119, 0.143, 0.123, hue)
          p.oval(x + 0.03 * column, h0 + 0.191, -0.144, 0.087, 0.049, 0.071, 0x699841)
        }
        if (k % 3 === 1) p.stamp(price, x, h0 + 0.041, -0.009, 0.163, 0.077)
      } else if (t.theme === 'beauty' || t.theme === 'beans' || (t.theme === 'donki' && j % 2)) {
        p.round(x, h0 + 0.086, -0.152, 0.105, 0.167, c, glaze)
        p.round(x, h0 + 0.188, -0.152, 0.069, 0.035, cabinet ? dark : silver, steel)
        p.block(x, h0 + 0.118, -0.098, 0.068, 0.033, 0.011, white)
      } else {
        const boxH = t.theme === 'konbu' ? 0.168 : 0.192 + ((j + k) % 3) * 0.019
        p.block(x, h0 + boxH / 2, -0.143, 0.144, boxH, 0.208, c, glaze)
        p.block(x, h0 + boxH * 0.59, -0.034, 0.093, boxH * 0.43, 0.009, 0xffedc8)
        if (t.theme === 'expo' || t.theme === 'design') p.round(x, h0 + boxH + 0.031, -0.144, 0.081, 0.056, t.accent)
      }
    }
    if (t.theme === 'donki')
      for (const x of [-1, 0, 1]) p.stamp(price, x * w * 0.28, h0 - 0.049, -0.006, 0.245, 0.122)
  }
  p.block(0, h - 0.027, -d / 2, w, 0.051, d - 0.022, cabinet ? 0x825337 : white, wood)
  p.block(0, h - 0.065, -0.089, w - 0.088, 0.018, 0.048, 0xfff9d9, glow)
  if (['expo', 'design'].includes(t.theme)) p.stamp(limited, 0, h - 0.22, -0.022, Math.min(w - 0.24, 0.736), 0.256)
}

function garments(p: Shop, w: number, base: number) {
  p.block(0, 0.116, 0, w, 0.176, 0.726, 0x655242, wood)
  for (const s of [-1, 1]) p.block((w / 2 - 0.033) * s, 0.763, 0, 0.031, 1.172, 0.032, silver, steel)
  p.block(0, 1.331, 0, w, 0.028, 0.028, 0xd6b482, steel)
  const n = Math.floor(w / 0.153)
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.145
    p.pipe(x, 1.334, 0, x, 1.198, 0, 0.014, 0xb79a77, steel)
    p.soft(x, 0.796, 0, 0.095, 0.829, 0.467, marine[(base + Math.floor(i / 4)) % 6])
    p.soft(x, 1.079, 0, 0.118, 0.216, 0.633, marine[(base + Math.floor(i / 4)) % 6])
  }
}

function copyStation(p: Shop, w: number, d: number) {
  p.block(0, 0.443, 0, w - 0.022, 0.841, d - 0.047, 0xd5d2c8, glaze)
  p.block(0, 0.973, 0, w - 0.032, 0.211, d - 0.006, dark)
  p.block(0, 1.135, -d * 0.161, w - 0.106, 0.097, d * 0.641, white)
  for (let j = 0; j < 3; j++) p.block(0, 0.287 + j * 0.231, d / 2 - 0.029, w - 0.076, 0.03, 0.034, silver, steel)
  p.block(-0.211, 1.162, 0.272, 0.381, 0.226, 0.066, dark)
  p.stamp(cc, -0.211, 1.162, 0.311, 0.344, 0.172)
}

function lockedPod(p: Shop, w: number, d: number) {
  p.block(0, 1.17, 0, w - 0.036, 2.311, d - 0.27, 0x63584d, wood)
  p.block(0, 1.177, d / 2 - 0.128, w - 0.09, 2.278, 0.032, dark, steel)
  p.block(0, 1.227, d / 2 - 0.099, w - 0.193, 2.061, 0.027, 0xb3c2c5, glass)
  p.block(0, 1.278, d / 2 - 0.06, w - 0.173, 0.347, 0.013, 0x9ca3a1)
  p.block(0.559, 1.026, d / 2 - 0.04, 0.047, 0.323, 0.042, silver, steel)
  p.stamp(enter, 0, 1.285, d / 2 - 0.049, 0.461, 0.181)
}

// The corner of F14 has red and gold gift boxes stacked in tiers.
function konbuGifts(p: Shop, w: number, d: number) {
  const red = 0x902d24,
    gold = 0xd6ad64
  p.block(0, 0.464, 0, w - 0.013, 0.871, d - 0.025, 0x792923, wood)
  p.block(0, 0.891, 0, w, 0.051, d - 0.019, gold, steel)
  p.stamp(plaque('舞昆', '大阪', '#ffead0', '#7b1e16', 133, 91), 0, 0.537, d / 2 - 0.007, 0.577, 0.371)
  for (let j = 0; j < 3; j++) {
    const n = 5 - j,
      y = 0.983 + 0.135 * j
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.237
      p.block(x, y, 0, 0.221, 0.121, 0.38, red)
      p.block(x, y, 0.193, 0.045, 0.107, 0.012, gold, steel)
      p.block(x, y + 0.012, 0, 0.225, 0.022, 0.388, gold, steel)
      p.block(x, y + 0.062, 0, 0.048, 0.009, 0.381, gold, steel)
    }
  }
}

function glazedIsland(p: Shop, t: EkiTenant, w: number, d: number) {
  p.block(0, 0.423, 0, w - 0.042, 0.788, d - 0.052, t.bg, wood)
  p.block(0, 0.83, 0, w, 0.054, d - 0.012, 0xc3a67c, steel)
  for (const s of [-1, 1]) {
    p.block(0, 1.051, s * (d / 2 - 0.019), w - 0.026, 0.423, 0.017, 0xc8dee2, glass)
    p.block(s * (w / 2 - 0.014), 1.048, 0, 0.019, 0.411, d - 0.032, 0xc1dfe6, glass)
    if (t.theme === 'optical') {
      const n = Math.floor(w / 0.236)
      for (let j = 0; j < n; j++) {
        const x = (j - (n - 1) / 2) * 0.223
        frames(p, x, 0.899, s * 0.182, j % 2 ? dark : 0xbf9868)
        frames(p, x, 1.109, s * 0.182, j % 2 ? 0x9c4b3c : 0x366c7a)
      }
    } else
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.389
        deliTray(p, t, x, 0.862, s * 0.176, j)
        deliTray(p, t, x, 1.071, s * 0.176, j + 3)
      }
  }
  p.block(0, 1.065, 0, w - 0.073, 0.016, d - 0.041, 0xe4f7f7, glass)
  p.block(0, 1.254, 0, w - 0.019, 0.015, d - 0.009, 0xc5dfe4, glass)
  p.block(0, 1.216, 0, w - 0.137, 0.014, 0.038, 0xfff1d7, glow)
}

export function goods(p: Shop, fit: ShopFit) {
  const t = fit.tenant
  for (const [index, f] of fit.fittings.entries()) {
    const b = p.at(f)
    switch (f.kind) {
      case 'rail':
        garments(b, f.w, index)
        break
      case 'pod':
        lockedPod(b, f.w, f.d)
        break
      case 'bookcase':
        if (t.theme === 'print') copyStation(b, f.w, f.d)
        else stock(b.at({ x: 0, z: f.d / 2, yaw: 0 }), t, f.w, f.h, f.d, 4)
        break
      case 'shelf':
        if (t.theme === 'salad' || t.theme === 'bakery') break
        stock(b.at({ x: 0, z: f.d / 2, yaw: 0 }), t, f.w, f.h, f.d, t.theme === 'produce' ? 3 : 5)
        break
      case 'island':
        if (t.theme === 'konbu') {
          konbuGifts(b, f.w, f.d)
          break
        }
        if (t.theme === 'bento' || t.theme === 'optical') {
          glazedIsland(b, t, f.w, f.d)
          break
        }
        for (const s of [-1, 1])
          stock(
            b.at({ x: 0, z: (s * f.d) / 2, yaw: s === 1 ? 0 : Math.PI }),
            t,
            f.w,
            f.h,
            f.d / 2 - 0.007,
            t.theme === 'produce' ? 2 : 3,
          )
        break
    }
  }
}
