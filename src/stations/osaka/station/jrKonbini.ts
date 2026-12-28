import { glow, label, steel } from '../../../core/art.ts'
import { plaque, print, Shop, terminal, windowGlass } from '../districts/interiors/interiorArt.ts'

// Three bands continue past the register and over the cold cases. The
// smaller counter-service Kiosk has a different subscript from Heart-in.
export const sevenStripe = print(96, 120, (c, w, h) => {
  c.fillStyle = '#fffef8'
  c.fillRect(0, 0, w, h)
  ;['#f27e24', '#057454', '#d92334'].forEach((ink, i) => {
    c.fillStyle = ink
    c.fillRect(0, 20 + i * 33, w, 16)
  })
})
function sevenMark(kiosk: boolean) {
  return print(192, 216, (c, w, h) => {
    c.fillStyle = '#fffef8'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#f37624'
    c.fillRect(35, 12, 65, 35)
    c.fillStyle = '#db2826'
    c.beginPath()
    c.moveTo(104, 12)
    c.lineTo(155, 12)
    c.lineTo(155, 47)
    c.quadraticCurveTo(103, 82, 108, 156)
    c.lineTo(64, 156)
    c.quadraticCurveTo(61, 92, 112, 47)
    c.lineTo(104, 47)
    c.fill()
    c.fillStyle = '#fffef8'
    c.fillRect(0, 75, w, 41)
    label(c, 'ELEVEN', 95, 96, 37, '#007252', 900, 'center', 154)
    label(c, kiosk ? 'Kiosk' : 'Heart-in', 96, 187, 46, kiosk ? '#24599d' : '#923249', 800, 'center', 170)
  })
}
export const heartMark = sevenMark(false)
export const kioskMark = sevenMark(true)
const white = 0xf5f4ee,
  metal = 0x9c9c98,
  graphite = 0x343739
const till = plaque('お会計', 'レジ', '#15544c', '#fff9e6', 186, 110)
const tokens = ['茶', '水', '珈琲', 'ほうじ茶', 'ソーダ', '果汁', '紅茶', '麦茶'].map((s) =>
  plaque(s, '', '#f5f6ed', '#303b3a', 96, 42),
)
const bottles = [0x439254, 0x9cccef, 0x564439, 0xc09851, 0x3b76be, 0xf8ac21, 0xa44032, 0xb97e41]
const packets = [0xbf433e, 0xc2ae68, 0x539585, 0xfcefdb, 0xd79e51, 0x7e5472, 0x476988]
const slips = ['塩', '梅', '鮭', '昆布', 'ツナ', '抹茶', 'のり', 'チーズ', 'いちご', 'ミルク'].map((s) =>
  plaque(s, '', '#fffdf7', '#3b3641', 82, 40),
)

function shelf(b: Shop, x: number, y: number, z: number, w: number) {
  b.block(x, y, z - 0.19, w, 0.037, 0.376, white)
  b.block(x, y - 0.018, z, w, 0.064, 0.018, metal, steel)
  b.block(x, y - 0.012, z + 0.01, w - 0.023, 0.042, 0.01, 0xf0eee8)
  for (let i = 0, n = Math.ceil(w / 0.29); i < n; i++) {
    const u = x + w * ((i + 0.5) / n - 0.5)
    b.block(u, y - 0.01, z + 0.017, 0.103, 0.039, 0.005, 0xffffdf)
    b.block(u, y - 0.012, z + 0.021, 0.075, 0.009, 0.003, graphite)
  }
}

export function cooler(b: Shop, x: number, z: number, w: number, seed: number) {
  const ice = 0xd9edfa
  b.block(x, 1.162, z - 0.502, w, 2.255, 0.084, 0xbccaca)
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 - 0.027)
    b.block(u, 1.16, z - 0.266, 0.05, 2.251, 0.492, white)
    b.block(u - s * 0.033, 1.266, z - 0.081, 0.018, 1.86, 0.025, ice, glow)
  }
  b.block(x, 0.158, z - 0.252, w, 0.253, 0.45, metal, steel)
  for (let i = 0; i < 5; i++) b.block(x, 0.095 + 0.027 * i, z - 0.019, w - 0.154, 0.014, 0.016, 0x393b3e)
  b.block(x, 2.214, z - 0.272, w - 0.11, 0.15, 0.483, white)
  b.block(x, 2.137, z - 0.192, w - 0.131, 0.019, 0.226, ice, glow)
  const count = Math.floor((w - 0.13) / 0.103)
  for (let row = 0; row < 6; row++) {
    const y = 0.317 + row * 0.311
    shelf(b, x, y, z - 0.098, w - 0.099)
    for (let i = 0; i < count; i++) {
      const u = x + (i - (count - 1) / 2) * 0.103
      const ix = (Math.floor(i / 3) + seed + 3 * row) % bottles.length,
        ink = bottles[ix]
      const h = ix === 2 ? 0.153 : 0.191
      b.block(u, y + 0.02 + h / 2, z - 0.166, 0.085, h, 0.091, ink)
      b.block(u, y + 0.02 + h, z - 0.166, 0.067, 0.028, 0.073, ink)
      b.block(u, y + 0.052 + h, z - 0.166, 0.045, 0.038, 0.046, ix % 3 === 1 ? 0x279ae0 : white)
      b.stamp(tokens[ix], u, y + 0.119, z - 0.117, 0.079, 0.048)
    }
  }
  for (let i = 0; i < 2; i++) {
    const mid = x + ((i - 0.5) * (w - 0.086)) / 2
    b.block(mid, 1.214, z - 0.054, (w - 0.1) / 2, 1.853, 0.022, 0xcbeafa, windowGlass)
    b.block(x + i * 0.031, 1.214, z - 0.047, 0.027, 1.853, 0.032, metal, steel)
    b.block(x + (i - 0.5) * 0.152, 1.24, z - 0.032, 0.028, 0.408, 0.05, graphite)
  }
}

// Individual packets stand on stepped shelves, not a photographed billboard.
export function snacks(b: Shop, x: number, z: number, w: number, rows: number, seed: number) {
  b.block(x, 0.115, z - 0.213, w, 0.183, 0.417, metal, steel)
  for (let row = 0; row < rows; row++) {
    const y = 0.247 + row * 0.249,
      front = z - 0.032 * row
    shelf(b, x, y, front, w)
    const n = Math.floor(w / 0.148)
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) / 2) * 0.146
      const k = seed + row * 3 + Math.floor(i / 2)
      const rice = k % 10 < 5
      b.block(
        u,
        y + 0.114,
        front - 0.105,
        0.134,
        0.176,
        0.126,
        rice ? graphite : packets[k % 7],
        undefined,
        0,
        -0.096,
      )
      b.block(u, y + 0.191, front - 0.109, 0.134, 0.033, 0.076, packets[k % 7])
      b.stamp(slips[k % 10], u, y + 0.124, front - 0.028, 0.106, 0.058)
    }
    b.block(x, y + 0.056, front - 0.006, w, 0.011, 0.011, metal, steel)
  }
}
const dailies = ['朝刊', '経済', 'スポーツ', '夕刊'].map((name, i) =>
  print(137, 203, (c, w, h) => {
    c.fillStyle = i === 2 ? '#ffe6c5' : '#e8e8e2'
    c.fillRect(0, 0, w, h)
    label(c, name, 68, 26, 39, i % 2 ? '#0d3566' : '#491619', 900, 'center', 125)
    c.fillStyle = ['#487775', '#63739c', '#bd5f54', '#686b59'][i]
    c.fillRect(8, 54, 81, 52)
    c.fillStyle = '#494a46'
    for (let j = 0; j < 19; j++)
      for (let k = 0; k < 3; k++)
        if (j > 7 || k === 2) c.fillRect(8 + 41 * k, 55 + 7 * j, 27 + ((j * k) % 11), 3)
  }),
)
function papers(b: Shop, x: number, z: number) {
  b.block(x, 0.109, z - 0.139, 0.798, 0.134, 0.239, metal, steel)
  for (let i = 0; i < 4; i++) {
    const u = x + (i - 1.5) * 0.188
    b.block(u, 0.346, z - 0.14, 0.176, 0.41, 0.083, white, undefined, 0, -0.116)
    b.stamp(dailies[i], u, 0.389, z - 0.087, 0.167, 0.297, 0, -0.116)
  }
  for (const s of [-1, 1]) b.block(x + s * 0.39, 0.214, z - 0.048, 0.018, 0.3, 0.018, metal, steel)
  b.block(x, 0.287, z - 0.049, 0.79, 0.018, 0.019, metal, steel)
}

export function sevenBand(b: Shop, width: number, kiosk: boolean) {
  b.stamp(sevenStripe, 0, 2.7, -0.037, width - 0.063, 0.592)
  const mark = kiosk ? kioskMark : heartMark
  b.stamp(mark, 0, 2.7, -0.03, 0.61, 0.624)
}

export function convenience(b: Shop, w: number, d: number, seed: number, kiosk: boolean) {
  const right = seed % 2 === 0 ? 1 : -1
  const cw = Math.min(1.81, w * 0.334)
  const x = right * (w - cw) * 0.5
  cooler(b, x, -0.243, cw, seed)
  const width = w - cw - 0.044
  // A small counter kiosk and a glazed Heart-in have different thresholds.
  const tillWidth = kiosk ? 1.041 : 1.526
  const reg = right * (w / 2 - cw - 0.037 - tillWidth / 2)
  const dry = width - tillWidth - 0.029
  const z = kiosk ? -0.09 : -0.665
  snacks(b, (-right * (w - dry)) / 2, z, dry, 8, seed)
  snacks(b, reg, -d + 0.672, tillWidth, 8, seed + 2)
  b.block(reg, 0.49, z - 0.315, tillWidth, 0.898, 0.568, white)
  b.block(reg, 0.946, z - 0.327, tillWidth, 0.043, 0.624, 0x657373, steel)
  terminal(b, reg - 0.171, 0.969, z - 0.227, till)
  for (let i = 0; i < (kiosk ? 2 : 1); i++) papers(b, x + (0.5 - i) * 0.812 * (kiosk ? 1 : 0), -0.012)
  if (kiosk) {
    b.stamp(plaque('レジ', 'お会計', '#1a6b48', '#fffdf7', 198, 98), reg, 1.98, -0.164, 0.71, 0.351)
    for (const side of [-1, 1]) b.block(reg + side * 0.263, 2.254, -0.173, 0.012, 0.201, 0.014, graphite)
  } else {
    for (const side of [-1, 1]) {
      const u = reg + (side * tillWidth) / 4
      b.block(u, 1.16, -0.066, tillWidth / 2 - 0.02, 2.274, 0.024, 0xb7d6e3, windowGlass)
      b.block(u + (side * tillWidth) / 4, 1.17, -0.059, 0.05, 2.323, 0.078, metal, steel)
      b.stamp(sevenStripe, u, 0.994, -0.047, tillWidth / 2 - 0.046, 0.062)
      b.stamp(plaque('自動', 'AUTO', '#fffefd', '#184865', 121, 66), u, 1.104, -0.043, 0.211, 0.118)
    }
    b.block(reg, 1.17, -0.05, 0.049, 2.313, 0.069, metal, steel)
    b.block((-right * (w - dry)) / 2, 1.159, -0.094, dry, 2.271, 0.034, 0xa9c6d9, windowGlass)
  }
}

// The south gate shop wraps around the corner, with a second glazed wall
// behind the entrance. Keep its end beside the till clear of deep shelving.
export function marketWindow(b: Shop, width: number) {
  b.block(0, 1.168, -1.048, width - 0.134, 2.275, 0.118, 0xeee8dc)
  for (const [i, x] of [-2.291, 1.027, 4.345].entries()) {
    if (i === 1) cooler(b, x, -0.174, 3.222, 5)
    else snacks(b, x, -0.169, 3.222, 8, 1 + i * 3)
  }
  const labels = [
    plaque('おにぎり', 'RICE BALLS', '#176449', '#fff8e7', 260, 156),
    plaque('サンドイッチ', 'SANDWICHES', '#a53a30', '#fff7da', 260, 156),
    plaque('コーヒー', 'COFFEE', '#563d37', '#fff1cd', 260, 156),
  ]
  for (const [i, u] of [-6.761, -5.195, 6.822].entries()) {
    b.block(u, 1.164, -0.236, 1.534, 2.288, 0.18, 0xebe8dd)
    b.stamp(labels[i], u, 1.374, -0.142, 1.259, 0.755)
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 1.216
    b.block(x, 1.275, -0.057, 1.198, 1.984, 0.019, 0xb9c6c4, windowGlass)
    b.block(x - 0.595, 1.276, -0.05, 0.034, 2, 0.064, 0x645f5c, steel)
  }
  b.block(0, 0.149, -0.133, width - 0.16, 0.284, 0.213, metal, steel)
  b.block(0, 2.266, -0.155, width - 0.195, 0.058, 0.105, 0xf5ffff, glow)
}
