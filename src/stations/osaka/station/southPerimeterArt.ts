import { Batch, contact, glass, glow, label, solid, steel, steelGray, warm } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { lightPool, stone } from '../city/forecourtGarden.ts'
import { drawPictogram, hangingLightbox, jrSplitBoard, monolithTotem, signMaterial, umedaFaceMaterial, wallLightbox } from '../signage/index.ts'
import { jrDisplays } from '../signage/jrMediaLayout.ts'
import { apronLamps, corridorColumns, refuges, southMaps, southPosts, taxiBooth, taxiTotem } from './perimeter1fLayout.ts'
import { forepillars, prayer } from './southGateLayout.ts'

const iron = 0x292d30, brass = 0xd0ac72, pi = Math.PI

function streetFurniture(b: Batch) {
  for (const [x, z] of apronLamps) {
    b.pipe(x, 0, z, x, 0.19, z, 0.38, iron, steel)
    b.pipe(x, 0.18, z, x, 1.22, z, 0.221, iron, steel)
    b.pipe(x, 1.21, z, x, 6.26, z, 0.139, iron, steel)
    for (const y of [1.22, 5.69]) b.pipe(x, y, z, x, y + 0.055, z, 0.18, brass, steel)
    for (const s of [-1, 1]) {
      const u = x + s * 1.48
      b.pipe(x, 5.87, z, u, 6.163, z, 0.107, iron, steel)
      b.pipe(x, 5.53, z, x + s * 0.86, 6.04, z, 0.051, steelGray, steel)
      b.block(u, 6.17, z, 0.88, 0.153, 0.415, iron, steel)
      b.block(u, 6.088, z, 0.771, 0.049, 0.354, brass, steel)
      b.block(u, 6.055, z, 0.711, 0.032, 0.292, warm, glow)
    }
    lightPool(b, x, 0.029, z - 1.4, 6.62)
  }
  bollards(b, southPosts)
  crossingRefuges(b)
}

export function bollards(b: Batch, posts: typeof southPosts) {
  for (const { x, z, kind, height: h, size } of posts) {
    const valet = kind === 'valet', garden = kind === 'garden'
    const d = valet ? 0.061 : 0.146
    const trim = kind === 'curb' ? steelGray : brass
    b.pipe(x, 0, z, x, 0.082, z, size, iron, steel)
    b.pipe(x, 0.081, z, x, h - 0.04, z, d, valet ? brass : iron, steel)
    b.pipe(x, h - 0.177, z, x, h - 0.082, z, d + 0.009, garden ? warm : trim, garden ? glow : steel)
    b.pipe(x, h - 0.051, z, x, h, z, d + 0.016, trim, steel)
    if (valet) b.pipe(x, 0.86, z, x, 0.95, z, 0.102, 0x533837, steel)
    if (garden) lightPool(b, x, 0.021, z, 1.7)
  }
}

function crossingRefuges(b: Batch) {
  for (const { x, z, islands } of refuges) {
    for (const { x: u, z: v, width, depth } of islands) {
      b.block(u, 0.047, v, width, 0.204, depth, 0x998f83, stone)
      b.block(u, 0.171, v, width - 0.064, 0.058, depth - 0.066, 0xe3dccc, stone)
      for (const a of [v - 0.81, v + 0.81]) {
        b.pipe(u, 0.2, a, u, 0.29, a, 0.26, iron, steel)
        b.pipe(u, 0.28, a, u, 1.03, a, 0.172, 0x16181b, steel)
        for (const h of [0.48, 0.79]) b.pipe(u, h, a, u, h + 0.16, a, 0.175, 0xfffdf0)
        b.pipe(u, 0.992, a, u, 1.018, a, 0.176, 0xffad32, glow)
      }
    }
    // Two rows of warning studs just *before* the existing ribbed bar.
    for (let i = -4; i <= 4; i++) for (const v of [z - 1.15, z - 0.845]) {
      const u = x + i * 0.305
      b.block(u, 0.014, v, 0.301, 0.016, 0.301, 0xf6e925, jrPbr().tactilePbr)
      for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
        const a = u + j * 0.061, c = v + k * 0.061
        b.pipe(a, 0.021, c, a, 0.036, c, 0.034, 0xffff68, jrPbr().tactilePbr)
      }
    }
  }
}

const destinations = [
  ['南ゲート広場', 'South Gate Plaza', '#307567'],
  ['大丸梅田店', 'Daimaru Umeda', '#31685a'],
  ['ホテルグランヴィア大阪', 'Hotel Granvia Osaka', '#67537c'],
  ['阪神大阪梅田駅・阪神梅田本店', 'Hanshin Osaka-Umeda', '#2466a1'],
  ['地下鉄 東梅田・西梅田', 'Higashi-Umeda / Nishi-Umeda', '#9a5741'],
] as const

// North-up on both faces. Numbered landmarks match the bilingual key;
// the red locator is different at each end of the promenade.
function areaMap(width: number, height: number, location: 'west' | 'east' | 'sakurabashi') {
  return signMaterial('south-area-' + location, width, height, (c, w, h) => {
    c.fillStyle = '#123439'
    c.fillRect(0, 0, w, h)
    label(c, 'OSAKA STATION CITY', w / 2, h * 0.044, w * 0.067, '#ffffff', 700, 'center', w * 0.94)
    c.fillStyle = '#f1f2eb'
    c.fillRect(0, h * 0.091, w, h * 0.431)
    label(c, '1F   南エリア   UMEDA SOUTH', 0.05 * w, 0.126 * h, 0.044 * w, '#214445', 700)
    label(c, '↑ N', w * 0.952, h * 0.126, w * 0.045, '#214445', 700, 'right')
    c.fillStyle = '#bac3c1'
    c.fillRect(w * 0.042, h * 0.169, w * 0.916, h * 0.054)
    label(c, 'JR 大阪駅      OSAKA STATION', w / 2, h * 0.196, w * 0.036, '#20333a', 680, 'center')
    c.fillStyle = '#c4c7bf'
    c.fillRect(0, 0.39 * h, w, h * 0.043)
    for (const u of [0.454, 0.544]) for (let j = 0; j < 5; j++) {
      c.fillStyle = '#ffffff'
      c.fillRect(w * u, (0.39 + j * 0.009) * h, w * 0.035, h * 0.005)
    }
    for (const [i, u, v, a, d] of [
      [2, 0.214, 0.235, 0.236, 0.072], [1, 0.55, 0.235, 0.236, 0.072],
      [0, 0.214, 0.315, 0.572, 0.051], [3, 0.302, 0.443, 0.427, 0.064],
      [4, 0.054, 0.409, 0.118, 0.092], [4, 0.837, 0.409, 0.118, 0.092],
    ]) {
      c.fillStyle = destinations[i][2]
      c.fillRect(u * w, v * h, w * a, h * d)
      label(c, String(i + 1), (u + a / 2) * w, (v + d / 2) * h, 0.044 * w, '#fff', 750, 'center')
    }
    const [u, v] = location === 'sakurabashi' ? [0.113, 0.227] : [location === 'west' ? 0.235 : 0.762, 0.371]
    c.beginPath()
    c.arc(w * u, h * v, 0.02 * w, 0, pi * 2)
    c.fillStyle = '#d53622'
    c.fill()
    c.lineWidth = w * 0.005
    c.strokeStyle = '#ffffff'
    c.stroke()
    for (const [i, [jp, en, color]] of destinations.entries()) {
      const v = (0.573 + i * 0.094) * h
      c.fillStyle = color
      c.fillRect(w * 0.041, v - w * 0.039, w * 0.079, w * 0.079)
      label(c, String(i + 1), w * 0.081, v, w * 0.047, '#fff', 750, 'center')
      label(c, jp, w * 0.157, v - h * 0.017, w * 0.048, '#fff', 680, 'left', w * 0.808)
      label(c, en, w * 0.157, v + h * 0.021, w * 0.033, '#c9ddda', 510, 'left', w * 0.808)
    }
  }, { name: 'OSC Umeda South area map', theme: 'osc', lit: true, pxPerMeter: 384, texts: destinations.flatMap(([jp, en]) => [jp, en]) })
}

function directories(b: Batch) {
  for (const { x, z, width, height, yaw } of southMaps) {
    const w = width - 0.1, h = height - 0.04
    const face = areaMap(w * 0.9, (h - 0.16) * 0.9, x < 0 ? 'west' : 'east')
    monolithTotem(b, { x, z, y: 0, w, h, rot: yaw, depth: 0.28, front: face, back: face, faceRatio: 0.9 })
    b.block(x, h - 0.046, z, 0.298, 0.021, w - 0.061, warm, glow)
    contact(b, x, 0, z, 1.14, w + 0.61)
  }
  const [x, z] = forepillars.find(([u, v]) => u < prayer.x && Math.abs(v - prayer.z) < 2)!
  const notice = umedaFaceMaterial({
    jp: '祈祷室', en: 'Prayer room', arrow: 'left', sub: '11:00 - 18:00   /   3F 受付 17:30 まで',
  }, 1.28, 0.61, 'osc', 'Prayer room west approach')
  wallLightbox(b, { x, y: 2.12, z: z - 0.778, w: 1.28, h: 0.61, rot: pi, front: notice, topGlow: true })
}

function taxiRank(b: Batch) {
  const { x, z, width: w, height: h, depth: d } = taxiBooth
  const front = z - d / 2
  b.block(x, 0.084, z, w, 0.168, d, iron, stone)
  b.block(x, 0.54, z, w - 0.076, 0.76, d - 0.09, 0x3f474b, steel)
  b.block(x, 1.69, z + d / 2 - 0.083, w - 0.09, 1.566, 0.069, 0xd9d2c3, stone)
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 - 0.085)
    for (const v of [front + 0.087, z + d / 2 - 0.087])
      b.block(u, 1.689, v, 0.124, 1.573, 0.124, iron, steel)
    b.block(u, 1.68, z, 0.027, 1.55, d - 0.232, 0xc9e6e1, glass)
    b.block(x + s * w * 0.24, 1.68, front + 0.081, w * 0.466, 1.55, 0.029, 0xc9e6e1, glass)
    // Slim aluminum horizontal sliding service-window frame & sill bars
    b.block(x + s * w * 0.24, 1.06, front + 0.088, w * 0.46, 0.036, 0.056, 0x9aa0a3, steel)
    b.block(x + s * w * 0.24, 2.08, front + 0.088, w * 0.46, 0.032, 0.052, 0x9aa0a3, steel)
  }
  b.block(x, 1.69, front + 0.086, 0.04, 1.548, 0.07, steelGray, steel)
  // Full interior oak counter cabinetry, transaction tray, dual dispatch monitors, phone & chair
  b.block(x, 0.52, z - 0.37, w - 0.24, 0.78, 0.74, 0x8d6949)
  b.block(x, 0.938, z - 0.37, w - 0.16, 0.067, 0.82, 0xc49567)
  b.block(x + 0.08, 0.978, z - 0.68, 0.42, 0.018, 0.22, 0x7b8287, steel)
  // Primary & secondary illuminated dispatch screens
  for (const [mx, yaw] of [[-0.48, 0.24], [0.16, -0.18]] as const) {
    b.block(x + mx, 1.08, z - 0.38, 0.072, 0.24, 0.068, iron, steel)
    b.block(x + mx, 1.29, z - 0.38, 0.52, 0.34, 0.052, 0x222629, solid, yaw, -0.08)
    b.block(x + mx + Math.sin(yaw) * 0.028, 1.29, z - 0.38 + Math.cos(yaw) * 0.028, 0.46, 0.27, 0.012, 0xa8d6eb, glow, yaw, -0.08)
  }
  // Dispatch telephone / radio handset & clipboard
  b.block(x + 0.64, 1.01, z - 0.44, 0.22, 0.07, 0.18, 0x2b3035, steel)
  b.block(x + 0.64, 1.055, z - 0.44, 0.19, 0.032, 0.065, 0x1a1e22, steel)
  // Operator chair behind counter
  b.block(x - 0.08, 0.44, z + 0.32, 0.46, 0.07, 0.44, 0x2c343d)
  b.block(x - 0.08, 0.78, z + 0.52, 0.44, 0.58, 0.065, 0x2c343d)
  b.pipe(x - 0.08, 0.16, z + 0.32, x - 0.08, 0.42, z + 0.32, 0.055, iron, steel)
  // Back-wall compact Sakurabashi taxi dispatch & fare board centered strictly inside the glazing bay
  const board = signMaterial(
    'sakurabashi-taxi-booth-schedule',
    w - 1.12,
    0.5,
    (c, bw, bh) => {
      c.fillStyle = '#ece8de'
      c.fillRect(0, 0, bw, bh)
      c.fillStyle = '#20313b'
      c.fillRect(0, 0, bw, bh * 0.34)
      label(c, '桜橋口 タクシー待機案内', bw / 2, bh * 0.17, bh * 0.16, '#ffffff', 720, 'center', bw * 0.9)
      c.fillStyle = '#4e5960'
      for (let r = 0; r < 3; r++) {
        c.fillRect(bw * 0.08, bh * (0.46 + r * 0.17), bw * 0.84, bh * 0.08)
      }
    },
    { name: 'Sakurabashi taxi booth schedule', theme: 'jrWhite', lit: false, pxPerMeter: 360, texts: ['桜橋口 タクシー待機案内'] },
  )
  b.block(x, 1.72, z + d / 2 - 0.135, w - 1.06, 0.54, 0.03, 0x3b4045, steel)
  b.wall(x, 1.72, z + d / 2 - 0.154, w - 1.12, 0.5, pi, board)
  b.pipe(x + 0.7, 0.968, z - 0.27, x + 0.7, 1.48, z - 0.27, 0.031, brass, steel)
  b.block(x + 0.7, 1.494, z - 0.27, 0.38, 0.094, 0.213, iron, steel)
  b.block(x + 0.7, 1.441, z - 0.27, 0.352, 0.022, 0.181, warm, glow)
  b.block(x, 2.648, z, w - 0.04, 0.43, d - 0.042, iron, steel)
  b.block(x, h - 0.059, z, w, 0.128, d, 0x5b6468, steel)
  b.block(x, 2.422, z, w - 0.56, 0.038, 0.24, warm, glow)
  for (const dx of [-0.62, 0.62]) b.block(x + dx, 2.424, z - 0.28, 0.2, 0.028, 0.2, 0xfff3d4, glow)
  const info = umedaFaceMaterial({ jp: 'タクシーのりば案内所', en: 'Taxi Information', icons: ['taxi'] },
    w - 0.11, 0.39, 'jrDark', 'Sakurabashi taxi information')
  b.wall(x, 2.646, front + 0.012, w - 0.11, 0.39, pi, info)
  contact(b, x, 0, z, w + 1.16, d + 0.94)

  const p = taxiTotem, width = p.width - 0.1, height = p.height - 0.04
  const face = signMaterial('sakurabashi-taxi', width * 0.9, (height - 0.16) * 0.9, (c, W, H) => {
    c.fillStyle = '#19272f'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#ffcc46'
    c.fillRect(0, 0, W, H * 0.36)
    drawPictogram(c, W / 2, H * 0.145, W * 0.63, 'taxi', '#18252b', '#ffcc46')
    label(c, 'TAXI', W / 2, H * 0.297, W * 0.186, '#18252b', 800, 'center')
    for (const [i, text] of ['タクシー', 'のりば', 'Taxi Stand', '桜橋口', 'Sakurabashi'].entries()) {
      const y = [0.468, 0.564, 0.676, 0.843, 0.92][i]
      label(c, text, W / 2, H * y, W * [0.185, 0.18, 0.132, 0.141, 0.095][i], i > 2 ? '#ffe09c' : '#ffffff', 700, 'center', W * 0.94)
    }
    c.fillRect(0.1 * W, H * 0.758, W * 0.8, 2)
  }, { name: 'Sakurabashi taxi totem', lit: true, theme: 'jrDark', texts: ['タクシーのりば', 'Taxi Stand', '桜橋口'], pxPerMeter: 362 })
  monolithTotem(b, { x: p.x, y: 0, z: p.z, w: width, h: height, rot: pi, theme: 'jrDark',
    front: face, back: face, depth: p.depth - 0.08, faceRatio: 0.9 })
}

function corridor(b: Batch) {
  // The two crossing kerbs are north of this colonnade. Space the 4 boards cleanly
  // along the 100 m south concourse so nearby signs never crowd the taxi stand.
  const w = 5.32, h = 0.703
  for (const x of [-128.6, -90.5, -55.27, -27.36]) {
    const corner = x < -110
    const west = jrSplitBoard('sw-west-' + corner, w, h, [
      { tone: 'dark', jp: corner ? '西口' : '桜橋口', en: corner ? 'West Gate' : 'Sakurabashi Gate',
        arrow: corner ? 'right' : 'up', badges: ['JR'] },
      { tone: 'exit', jp: corner ? 'KITTE大阪' : 'KITTE大阪・西口', en: corner ? 'KITTE Osaka' : 'KITTE Osaka / West Gate',
        arrow: corner ? 'right' : 'up', weight: 1.22 },
    ], 'South arcade westbound')
    const east = corner
      ? jrSplitBoard('sw-east-corner', w, h, [
          { tone: 'exit', jp: 'タクシーのりば・中央南口', en: 'Taxi Stand / Central South', arrow: 'up', weight: 1.35 },
          { tone: 'dark', jp: '南ゲート広場・大丸梅田店', en: 'South Gate Plaza / Daimaru Umeda', arrow: 'up', weight: 1.45 },
        ], 'South arcade eastbound')
      : jrSplitBoard('sw-east', w, h, [
          { tone: 'exit', jp: '中央南口', en: 'Central South Exit', arrow: 'up' },
          { tone: 'dark', jp: '南ゲート広場・大丸梅田店', en: 'South Gate Plaza / Daimaru Umeda', arrow: 'up', weight: 1.66 },
        ], 'South arcade eastbound')
    hangingLightbox(b, { x, y: 3.173, z: 54, w, h, front: west, back: east, rot: pi / 2, ceilingY: 4.04 })
  }
  // Flush subtle granite paving accent bands (zero raised trip curb across the open concourse)
  for (const s of [-1, 1]) {
    const runs = s < 0 ? [[-139, -118.25], [-114.25, -75.39], [-71.38, -18]] : [[-139, -118.25], [-114.25, -18]]
    for (const [a, end] of runs) {
      b.block((a + end) / 2, 0.005, 54 + s * 3.06, end - a, 0.004, 0.14, 0xc9c4bc, stone)
      b.block((a + end) / 2, 0.0055, 54 + s * 3.18, end - a, 0.004, 0.028, 0x918c84, steel)
    }
  }
  for (const { x, z, size, height } of corridorColumns) {
    b.block(x, height / 2, z, size - 0.064, height, size - 0.064, 0xe1d7c7, stone)
    b.block(x, 0.134, z, size, 0.268, size, 0x827364, stone)
    for (const y of [0.282, 1.25, 2.23, 3.21, 3.89])
      b.block(x, y, z, size - 0.046, 0.024, size - 0.046, 0xa2917d, steel)
    const north = z < 54
    const face = umedaFaceMaterial(north
      ? { jp: '桜橋口・西口', en: 'Sakurabashi / West', arrow: 'left' }
      : { jp: '中央南口', en: 'Central South Exit', arrow: 'left' }, 0.771, 0.33, 'jrDark', 'JR south column')
    wallLightbox(b, { x, y: 2.53, z: z + (north ? 0.432 : -0.432), w: 0.771, h: 0.33,
      rot: north ? 0 : pi, front: face, depth: 0.032 })
    contact(b, x, 0, z, 1.78, 1.78)
  }
  // Only the first three media piers have blank passage-facing returns.
  for (const [i, [x, z]] of jrDisplays.Sakurabashi.entries()) {
    b.block(x, 0.091, z, 1.798, 0.182, 1.798, 0x948272, stone)
    if (i >= 3) continue
    wallLightbox(b, { x, z: z + 0.834, y: 1.59, w: 1.142, h: 1.59, rot: 0,
      front: areaMap(1.142, 1.59, 'sakurabashi'), theme: 'osc', topGlow: true })
    const way = umedaFaceMaterial({ jp: '中央南口・大丸梅田店', en: 'Central South / Daimaru', arrow: 'right' },
      1.421, 0.399, 'jrDark', 'Sakurabashi to Central South')
    wallLightbox(b, { x, z: z + 0.832, y: 2.682, w: 1.421, h: 0.399, rot: 0, front: way })
  }
}

export function southPerimeterArt(b: Batch) {
  streetFurniture(b)
  directories(b)
  taxiRank(b)
  corridor(b)
}
