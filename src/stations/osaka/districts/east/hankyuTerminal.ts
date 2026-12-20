import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glass,
  glow,
  label,
  random,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { clockText } from '../../rail/rail.ts'
import { departures, hkGates } from './eastLayout.ts'
import {
  drawArrow,
  drawLedGrid,
  drawOperatorBadge,
  hangingLightbox,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
  type OperatorBadgeId,
} from '../../signage/index.ts'

const maroon = 0x5c1727,
  ivory = 0xe2ddcf
const lines = [
  ['神戸線', 'Kobe Line', '神戸三宮・新開地', 0x0072bc, '7・8・9', 'HK-K' as OperatorBadgeId],
  ['宝塚線', 'Takarazuka Line', '豊中・川西能勢口・宝塚', 0xef7a00, '4・5・6', 'HK-T' as OperatorBadgeId],
  ['京都線', 'Kyoto Line', '高槻市・京都河原町', 0x008c45, '1・2・3', 'HK-Y' as OperatorBadgeId],
] as const
function hankyuServiceColor(type: string) {
  if (type.includes('特急')) return '#c81d25'
  if (type.includes('急行')) return '#df6f00'
  if (type === '快速') return '#16589e'
  if (type === '準急') return '#008c45'
  return '#262d34'
}

function departurePanels() {
  return lines.map(([jp, en, , tint, numbers, badge], i) => {
    const texture = canvas(1024, 344, () => {})
    const m = new T.MeshBasicMaterial({ map: texture })
    const c = texture.image.getContext('2d')!
    let until = -1
    function tick(time: number) {
      if (time < until) return
      const rows = departures(i, time)
      until = rows[0].time
      c.fillStyle = '#101518'
      c.fillRect(0, 0, 1024, 344)
      c.fillStyle = '#' + tint.toString(16).padStart(6, '0')
      c.fillRect(0, 0, 1024, 77)
      drawOperatorBadge(c, 48, 38, 56, badge)
      label(c, jp, 92, 38, 52, '#fff', 760)
      label(c, en, 306, 40, 32, '#fff', 560)
      label(c, numbers, 987, 38, 48, '#fff', 720, 'right')
      for (const [j, train] of rows.entries()) {
        const y = 124 + 86 * j
        c.fillStyle = hankyuServiceColor(train.type)
        c.fillRect(15, y - 34, 193, 68)
        if (train.type === '普通') {
          c.strokeStyle = '#6c7680'
          c.lineWidth = 2
          c.strokeRect(16, y - 33, 191, 66)
        }
        label(c, train.type, 111, y, 42, 'white', 720, 'center', 176)
        label(c, clockText(train.time), 244, y, 48, '#ffdd7b', 680)
        label(c, train.destination, 470, y, 44, '#f5f7ed', 650, 'left', 404)
        label(c, String(train.track), 960, y, 48, '#b8ffeb', 700, 'center')
        c.fillStyle = '#474b50'
        c.fillRect(8, y + 40, 1008, 2)
      }
      drawLedGrid(c, 0, 77, 1024, 267, 6)
      texture.needsUpdate = true
    }
    tick(0)
    return { m, tick }
  })
}

function gateLine(
  b: Batch,
  { y, z, d }: (typeof hkGates)[number],
  title: string,
  en: string,
  schedule: ReturnType<typeof departurePanels>,
) {
  const face = d > 0 ? 0 : Math.PI
  const front = (x: number, h: number, off: number, w: number, height: number, m: T.Material) =>
    b.wall(x, y + h, z + d * off, w, height, face, m)
  const pass = signMaterial(
    'hankyu-gate-ic-pass',
    0.258,
    0.264,
    (c, w, h) => {
      c.fillStyle = '#0e1b18'
      c.fillRect(0, 0, w, h)
      drawArrow(c, w * 0.5, h * 0.4, h * 0.46, 'up', '#72ff43')
      label(c, 'IC', w * 0.5, h * 0.82, h * 0.24, '#c7ffbe', 800, 'center')
    },
    { pxPerMeter: 512, maxW: 128, maxH: 128, name: 'Hankyu gate IC pass', theme: 'hankyu', arrows: ['up'] },
  )
  const tag = umedaFaceMaterial(
    { jp: '阪急電車  ' + title, en: 'Hankyu Railway  /  ' + en, badges: ['HK'], icons: ['train'], align: 'center' },
    7.97,
    1.66,
    'hankyu',
    `Hankyu gate ${title}`,
  )
  for (let j = -10; j <= 10; j++) {
    const x = j * 1.18
    b.block(x, y + 0.46, z, 0.38, 0.92, 1.75, steelGray, steel)
    b.block(x, y + 0.94, z, 0.4, 0.16, 1.8, maroon, steel)
    b.block(x, y + 1.03, z + d * 0.61, 0.32, 0.045, 0.28, 0x121618, steel)
    b.block(x, y + 1.065, z + d * 0.6, 0.199, 0.025, 0.188, 0x6ecaff, glow)
    b.block(x, y + 0.79, z + d * 0.89, 0.29, 0.34, 0.05, 0x111213)
    front(x, 0.8, 0.92, 0.258, 0.264, pass)
    b.block(x, y + 0.31, z + d * 0.88, 0.24, 0.047, 0.062, 0xd1be8f, glow)
    if (j !== 10) {
      b.block(x + 0.59, y + 0.61, z, 0.79, 0.48, 0.062, 0x6a2534)
      b.block(x + 0.59, y + 0.79, z + d * 0.035, 0.63, 0.041, 0.016, warm, glow)
    }
  }
  b.block(0, y + 3.47, z, 24.78, 1.82, 0.45, 0x2d2224)
  b.block(0, y + 2.52, z, 24.94, 0.069, 0.57, warm, glow)
  front(0, 3.46, 0.25, 7.97, 1.66, tag)
  for (const [i, line] of lines.entries()) {
    const x = (i - 1) * 6.38
    const lineHex = '#' + line[3].toString(16).padStart(6, '0')
    const lineMat = signMaterial(
      `hankyu-line-board-${line[5]}`,
      5.1,
      1.05,
      (c, w, h) => {
        c.fillStyle = lineHex
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#ffffff'
        c.fillRect(0, h - Math.max(6, h * 0.06), w, Math.max(6, h * 0.06))
        drawOperatorBadge(c, h * 0.56, h * 0.47, h * 0.62, line[5])
        label(c, line[4], h * 1.06, h * 0.47, h * 0.44, '#ffffff', 820, 'left', w * 0.28)
        label(c, line[0], w * 0.52, h * 0.35, h * 0.42, '#ffffff', 780, 'left', w * 0.44)
        label(c, line[1], w * 0.52, h * 0.72, h * 0.22, '#f5f8fc', 560, 'left', w * 0.44)
      },
      { pxPerMeter: 200, maxW: 1024, maxH: 256, name: `Hankyu ${line[1]}`, theme: 'hankyu' },
    )
    const exitMat = umedaFaceMaterial(
      { jp: '出口  ' + title, en: 'Exit  /  ' + en, arrow: 'up' },
      5.1,
      1.05,
      'umedaExit',
      `Hankyu ${title} exit back`,
    )
    hangingLightbox(b, {
      x,
      y: y + 2.86,
      z: z - 5 * d,
      w: 5.1,
      h: 1.05,
      rot: face,
      front: lineMat,
      back: exitMat,
      theme: 'hankyu',
      ceilingY: y + 5.45,
    })
  }
  for (const s of [-1, 1]) {
    const x = 18.52 * s
    b.block(x, y + 1.88, z, 9.84, 3.76, 1.33, 0xc5bfb1)
    b.block(x, y + 0.91, z + d * 0.81, 9.63, 1.8, 0.32, 0x988970, steel)
    front(
      x,
      3.06,
      0.77,
      8.95,
      1.02,
      umedaFaceMaterial(
        {
          jp: s < 0 ? 'きっぷうりば' : 'ごあんない',
          en: 'Hankyu Railway  /  ' + (s < 0 ? 'Tickets' : 'Information'),
          badges: ['HK'],
          icons: [s < 0 ? 'ticket' : 'info'],
          align: 'center',
        },
        8.95,
        1.02,
        'hankyu',
        s < 0 ? 'Hankyu tickets' : 'Hankyu info',
      ),
    )
    if (s < 0) {
      for (let j = -3; j <= 3; j++) {
        const u = x + j * 1.29
        b.block(u, y + 1.03, z + d * 1.04, 1.16, 1.88, 0.33, 0xd6d9d8, steel)
        b.block(u, y + 1.49, z + d * 1.22, 0.87, 0.66, 0.095, 0x181819)
        b.block(u, y + 1.49, z + d * 1.28, 0.72, 0.53, 0.045, 0x94dfec, glow)
        for (let i = 0; i < 3; i++) b.block(u, y + 1.6 - i * 0.13, z + d * 1.31, 0.55, 0.058, 0.025, 0x305275)
        b.block(u, y + 0.93, z + d * 1.3, 0.97, 0.1, 0.22, 0x2b2929)
        b.block(u - 0.2, y + 0.78, z + d * 1.25, 0.42, 0.065, 0.12, 0x85dc97, glow)
      }
    } else {
      b.block(x, y + 1.57, z + d * 1.12, 8.77, 1.62, 0.17, 0x354753)
      b.block(x, y + 0.93, z + d * 1.37, 9.05, 0.12, 0.65, ivory)
      for (let i = -2; i <= 2; i++) {
        b.block(x + i * 1.72, y + 1.61, z + d * 1.31, 0.085, 1.44, 0.11, steelGray, steel)
        b.block(x + i * 1.72 + 0.41, y + 1.19, z + d * 1.29, 0.62, 0.4, 0.12, 0x22262a)
      }
      b.block(x, y + 1.69, z + d * 1.33, 8.72, 1.36, 0.04, 0xbae2ef, glass)
    }
    b.block(s * 31, y + 2.2, z, 15.6, 4.4, 0.5, ivory)
    for (let i = 0; i < 3; i++) {
      const x = s * (26 + i * 4.68)
      front(x, 2.3, 0.29, 4.47, 1.5, schedule[i].m)
    }
    front(s * 8.14, 3.44, 0.25, 7.45, 1.58, schedule[s === 1 ? 2 : 0].m)
    b.block(s * 12.84, y + 2.49, z, 0.84, 4.96, 1.13, 0xc2b5a4, steel)
  }
  for (const x of [-16, -6, 6, 16]) {
    b.block(x, y + 0.026, z + d * 2.51, 5.97, 0.025, 0.38, 0xd6a12d)
    for (let i = -25; i <= 25; i++)
      b.block(x + i * 0.113, y + 0.049, z + d * 2.51, 0.046, 0.019, 0.267, 0xffd151)
  }
}

// Only the public ends of the Hankyu platforms are visible from the 3F
// concourse. The tracks beyond the gates are not part of the walk.
function headhouse(b: Batch) {
  const body = 0x5a1020
  for (let j = 0; j < 9; j++) {
    const x = (j - 4) * 9 + 1.2,
      z = -84 - (j % 3) * 1.31,
      t = lines[Math.floor(j / 3)]
    b.block(x, 10.6, -147, 3.84, 0.25, 138, 0x393637)
    for (const s of [-1, 1]) {
      b.block(x + s * 0.725, 10.82, -147, 0.12, 0.18, 138, steelGray, steel)
      b.block(x + s * 3.1, 11.68, -147, 2.29, 0.64, 148, ivory)
      b.block(x + s * 1.98, 12.027, -147, 0.2, 0.04, 148, 0xd6a746)
    }
    for (let k = 0; k < 3; k++) {
      const X = x + (k - 1) * 1.2
      b.block(X, 11.4, z + 1.5, 0.25, 1.24, 0.24, 0x83432b)
    }
    b.block(x, 11.96, z + 1.55, 3.39, 0.27, 0.32, 0xbca96b, steel)
    b.block(x, 11.62, z - 43, 2.82, 1.02, 86, body, steel)
    b.block(x, 13.57, z - 43, 2.83, 2.78, 86, body, steel)
    b.block(x, 14.97, z - 43, 2.89, 0.32, 86, ivory)
    for (let k = 0; k < 10; k++) {
      b.block(x, 15.22, z - 4.5 - k * 8, 1.91, 0.35, 3.15, 0x9b9892)
      for (const s of [-1, 1]) {
        b.block(x + s * 1.417, 13.31, z - 4.5 - k * 8, 0.032, 1.36, 6.61, 0xa0bdc1, steel)
        b.block(x + s * 1.44, 13.29, z - 4.9 - k * 8, 0.055, 1.39, 0.11, body)
      }
    }
    for (const s of [-1, 1]) {
      b.block(x + s * 0.828, 13.4, z + 0.044, 0.832, 1.53, 0.14, 0x152023, steel)
      b.block(x + s * 0.828, 13.47, z + 0.123, 0.733, 1.27, 0.015, 0x77a2b0, glass)
      b.block(x + s * 0.887, 12.26, z + 0.105, 0.46, 0.166, 0.077, 0xed5b51, glow)
      b.dot(x + s * 0.85, 14.58, z + 0.084, 0.19, 0.19, 0.094, warm, glow)
    }
    b.block(x, 13.13, z + 0.07, 0.687, 2.41, 0.094, 0x7a2436, steel)
    b.block(x, 13.45, z + 0.13, 0.541, 1.19, 0.058, 0x2b393d)
    const destText = t[2].split('・')[0]
    b.wall(
      x + 0.774,
      14.54,
      z + 0.17,
      0.96,
      0.27,
      0,
      signMaterial(
        `hankyu-train-dest-${destText}`,
        0.96,
        0.27,
        (c, w, h) => {
          c.fillStyle = '#111417'
          c.fillRect(0, 0, w, h)
          label(c, destText, w / 2, h / 2, h * 0.62, '#fff7e0', 760, 'center', w * 0.9)
        },
        { pxPerMeter: 360, maxW: 384, maxH: 128, name: `Hankyu train ${destText}`, theme: 'hankyu' },
      ),
    )
    const carNo = String(9000 + j * 3)
    b.wall(
      x - 0.831,
      12.65,
      z + 0.14,
      0.42,
      0.116,
      0,
      signMaterial(
        `hankyu-car-no-${carNo}`,
        0.42,
        0.116,
        (c, w, h) => {
          c.fillStyle = '#5b1623'
          c.fillRect(0, 0, w, h)
          label(c, carNo, w / 2, h / 2, h * 0.68, '#f5e6c8', 740, 'center', w * 0.9)
        },
        { pxPerMeter: 460, maxW: 256, maxH: 64, name: `Hankyu car ${carNo}`, theme: 'hankyu' },
      ),
    )
    const trackNo = String(9 - j)
    const lineHex = '#' + t[3].toString(16).padStart(6, '0')
    const trackPlate = signMaterial(
      `hankyu-track-plate-${trackNo}-${t[5]}`,
      1.97,
      1.07,
      (c, w, h) => {
        c.fillStyle = '#1d1f24'
        c.fillRect(0, 0, w, h)
        c.fillStyle = lineHex
        c.fillRect(0, 0, w, h * 0.24)
        label(c, t[0] + '  ' + t[1], w / 2, h * 0.12, h * 0.14, '#ffffff', 720, 'center', w * 0.92)
        c.fillStyle = lineHex
        c.beginPath()
        c.roundRect(w * 0.08, h * 0.34, h * 0.54, h * 0.54, 12)
        c.fill()
        label(c, trackNo, w * 0.08 + h * 0.27, h * 0.61, h * 0.42, '#ffffff', 840, 'center')
        label(c, trackNo + '号線', w * 0.46, h * 0.51, h * 0.24, '#f8f7f2', 760, 'left', w * 0.5)
        label(c, 'Track ' + trackNo, w * 0.46, h * 0.77, h * 0.15, '#c8cdd4', 560, 'left', w * 0.5)
      },
      { pxPerMeter: 260, maxW: 512, maxH: 288, name: `Hankyu Track ${trackNo}`, theme: 'hankyu' },
    )
    hangingLightbox(b, {
      x: x - 2.21,
      y: 15.17,
      z: -77,
      w: 1.97,
      h: 1.07,
      rot: 0,
      front: trackPlate,
      back: trackPlate,
      theme: 'hankyu',
      ceilingY: 17.31,
      rods: 2,
    })
  }
  b.block(0, 11.78, -69.2, 87, 0.41, 13, 0xab9d8d)
  for (let i = -4; i <= 4; i++) {
    for (let j = 0; j < 15; j++) {
      const x = i * 9.4,
        z = -72 - j * 7.6
      b.block(x, 17.31, z, 9.39, 0.36, 7.59, ivory)
      b.block(x, 16.99, z, 9.44, 0.45, 0.28, steelGray)
      b.block(x, 16.78, z, 0.37, 0.12, 7.1, warm, glow)
      if (j % 3 === 1) b.block(x + 3.91, 14.44, z, 0.33, 5.02, 0.42, steelGray, steel)
    }
  }
}

function bigman(g: T.Group, b: Batch) {
  const map = canvas(1280, 720, () => {})
  const c = map.image.getContext('2d')!
  const screen = new T.Mesh(new T.PlaneGeometry(4.6, 2.6), new T.MeshBasicMaterial({ map }))
  screen.name = 'BIGMAN'
  screen.position.set(-0.5, 3.71, -85.53)
  g.add(screen)
  b.block(-0.5, 3.68, -86, 5.11, 3.17, 0.86, 0x222023, steel)
  b.wall(
    -0.5,
    2.289,
    -85.55,
    1.67,
    0.186,
    0,
    umedaFaceMaterial({ jp: 'B I G  M A N', align: 'center' }, 1.67, 0.186, 'osc', 'BIGMAN badge'),
  )
  for (const x of [-2.53, 1.53]) b.block(x, 5.31, -86, 0.113, 0.96, 0.25, 0x3e3d39, steel)
  b.block(-0.5, 0.96, -86, 5.64, 1.91, 1.12, 0x743236)
  b.wall(
    -1.82,
    1.41,
    -85.43,
    2.42,
    0.44,
    0,
    umedaFaceMaterial(
      { jp: '梅田  Umeda', en: '阪急三番街 / 1F', floor: '1F', align: 'center' },
      2.42,
      0.44,
      'hankyu',
      'BIGMAN Umeda',
    ),
  )
  b.wall(
    0.79,
    1.43,
    -85.43,
    2.49,
    0.56,
    0,
    umedaFaceMaterial(
      { jp: 'フロア案内', en: 'FLOOR GUIDE', icons: ['info'], align: 'center' },
      2.49,
      0.56,
      'oscLight',
      'BIGMAN floor guide',
    ),
  )
  const paper = canvas(1024, 272, (c) => {
    c.fillStyle = '#fff4df'
    c.fillRect(0, 0, 1024, 272)
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = ['#e3a87c', '#ebcda4', '#9ebead', '#b59a94', '#a1b2cf'][(i + j * 3) % 5]
        c.fillRect(i * 71 + 15, j * 55 + 19, 65, 49)
      }
    label(c, '阪急三番街  1F', 328, 127, 32, '#4e4143', 700, 'center')
  })
  const directory = new T.MeshBasicMaterial({ map: paper })
  for (const x of [-1.88, 0.88]) b.wall(x, 0.652, -85.43, 2.43, 0.68, 0, directory)
  contact(b, -0.5, 0, -86, 6.7, 2.13)
  const rng = random(883)
  const skyline = Array.from({ length: 60 }, () => [rng() * 1280, 20 + rng() * 185, rng() * 62 + 14])
  let second = -1
  return (t: number) => {
    if (second === Math.floor(t)) return
    second = Math.floor(t)
    const theme = Math.floor(t / 13) % 3,
      accent = ['#ea9e6c', '#77d8c4', '#ebc67d'][theme]
    const grad = c.createLinearGradient(0, 0, 1190, 480)
    grad.addColorStop(0, ['#122f4e', '#006f7e', '#802339'][theme])
    grad.addColorStop(1, ['#664858', '#1c4a5a', '#392336'][theme])
    c.fillStyle = grad
    c.fillRect(0, 0, 1280, 720)
    for (const [x, h, w] of skyline) {
      c.fillStyle = '#15142791'
      c.fillRect(x, 669 - h, w, h)
      c.fillStyle = '#ffe2aeb3'
      for (let i = 12; i < h; i += 16) c.fillRect(x + 5, 669 - i, w * 0.54, 3)
    }
    c.fillStyle = accent
    c.fillRect(0, 667, 1280, 53)
    label(c, 'OSAKA    /    UMEDA', 68, 93, 47, accent)
    label(c, ['阪急三番街', '茶屋町', '大阪梅田'][theme], 62, 268, 135, '#fffaf2', 680)
    label(c, ['HANKYU SANBANGAI', 'CHAYAMACHI', 'OSAKA-UMEDA'][theme], 67, 394, 52, accent)
    label(c, clockText(t), 1194, 100, 71, '#fff', 550, 'right')
    label(c, 'HANKYU TERMINAL VISION      BIG MAN', 635, 694, 26, '#211d20', 700, 'center')
    map.needsUpdate = true
  }
}

function concoursePosterMaterials() {
  const defs = [
    ['京都線・嵐山方面', 'KYOTO LINE · ARASHIYAMA', '#00733d', '#e8f5ec', '特急 20分間隔 / Limited Express'],
    ['宝塚線・箕面方面', 'TAKARAZUKA LINE · MINOO', '#d46b08', '#fff4e6', '急行・普通 / Express & Local'],
    ['神戸線・三宮方面', 'KOBE LINE · KOBE-SANNOMIYA', '#0062a8', '#e9f4fc', '特急 10分間隔 / Limited Express'],
  ] as const
  return defs.map(([jp, en, accent, pale, sub], i) =>
    signMaterial(
      `hankyu-concourse-poster-${i}`,
      2.3,
      1.42,
      (c, w, h) => {
        c.fillStyle = '#1b1a1f'
        c.fillRect(0, 0, w, h)
        c.fillStyle = accent
        c.fillRect(0, 0, w, h * 0.28)
        c.fillStyle = '#5c1727'
        c.fillRect(0, h * 0.82, w, h * 0.18)
        c.fillStyle = pale
        c.fillRect(w * 0.04, h * 0.34, w * 0.92, h * 0.42)
        drawOperatorBadge(c, w * 0.09, h * 0.14, h * 0.18, 'HK')
        label(c, jp, w * 0.16, h * 0.14, h * 0.14, '#ffffff', 760, 'left', w * 0.8)
        label(c, en, w * 0.5, h * 0.49, h * 0.11, '#1e2126', 740, 'center', w * 0.86)
        label(c, sub, w * 0.5, h * 0.65, h * 0.095, accent, 650, 'center', w * 0.86)
        label(c, 'HANKYU OSAKA-UMEDA  2F CONCOURSE', w * 0.5, h * 0.91, h * 0.082, '#f4e8d2', 660, 'center', w * 0.9)
      },
      { pxPerMeter: 200, maxW: 512, maxH: 320, name: `Hankyu 2F poster ${i}`, theme: 'hankyu' },
    ),
  )
}

function directoryMapMaterial() {
  return signMaterial(
    'hankyu-terminal-floor-guide',
    3.6,
    1.15,
    (c, w, h) => {
      c.fillStyle = '#faf3e4'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#5c1727'
      c.fillRect(0, 0, w, h * 0.22)
      label(c, '構内・フロアご案内  STATION & FLOOR GUIDE', w * 0.5, h * 0.11, h * 0.115, '#fff7e8', 720, 'center', w * 0.92)
      const cols = ['#d8b998', '#c6d4cc', '#d4c3b4', '#bfc7d8', '#dfc9ab']
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 2; j++) {
          c.fillStyle = cols[(i + j * 2) % cols.length]
          c.fillRect(w * 0.04 + i * w * 0.092, h * 0.3 + j * h * 0.31, w * 0.082, h * 0.25)
        }
      c.fillStyle = '#5c1727'
      c.fillRect(w * 0.04, h * 0.89, w * 0.92, h * 0.04)
    },
    { pxPerMeter: 180, maxW: 768, maxH: 256, name: 'Hankyu station floor guide', theme: 'hankyu' },
  )
}

function terminalCores(b: Batch, c: Batch, n: Batch) {
  const stone = 0xdfd5c5
  const plinth = 0x4b1d27
  const bronze = 0x85685a
  const lockerBody = 0x2b3036
  const lockerDoor = 0x777d84
  const lockerAlt = 0x676d74
  const posters = concoursePosterMaterials()
  const floorGuide = directoryMapMaterial()
  const lockerHeader = umedaFaceMaterial(
    { jp: 'コインロッカー', en: 'Coin Lockers · IC / Cash', align: 'center' },
    4.6,
    0.58,
    'hankyu',
    'Hankyu coin lockers',
  )

  type Span = readonly [number, number]
  type Sides = {
    west?: boolean | readonly Span[]
    east?: boolean | readonly Span[]
    north?: boolean | readonly Span[]
    south?: boolean | readonly Span[]
  }
  const blocked = (pos: number, spans: boolean | readonly Span[] | undefined) =>
    Array.isArray(spans) && spans.some(([lo, hi]) => pos > lo && pos < hi)
  function coreShell(batch: Batch, y: number, x0: number, x1: number, z0: number, z1: number, sides: Sides) {
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    const w = x1 - x0
    const d = z1 - z0
    // Stacked non-overlapping strata: plinth (0..0.28), stone body (0.282..4.598), maroon frieze (4.60..5.22).
    batch.block(cx, y + 0.14, cz, w, 0.28, d, plinth)
    batch.block(cx, y + 2.44, cz, w, 4.316, d, stone)
    batch.block(cx, y + 4.91, cz, w, 0.62, d, maroon)
    const addXWall = (edgeX: number, dir: -1 | 1, opt: boolean | readonly Span[]) => {
      const px = edgeX + dir * 0.02
      batch.block(px, y + 4.585, cz, 0.036, 0.055, d - 0.08, 0xffeac2, glow)
      const count = Math.max(2, Math.round(d / 5.5))
      for (let i = 0; i <= count; i++) {
        const z = z0 + 0.12 + ((d - 0.24) * i) / count
        if (i > 0 && i < count && blocked(z, opt)) continue
        batch.block(px, y + 2.44, z, 0.036, 4.28, 0.16, bronze, steel)
      }
    }
    const addZWall = (edgeZ: number, dir: -1 | 1, opt: boolean | readonly Span[]) => {
      const pz = edgeZ + dir * 0.02
      batch.block(cx, y + 4.585, pz, w - 0.08, 0.055, 0.036, 0xffeac2, glow)
      const count = Math.max(2, Math.round(w / 5.2))
      for (let i = 0; i <= count; i++) {
        const x = x0 + 0.12 + ((w - 0.24) * i) / count
        if (i > 0 && i < count && blocked(x, opt)) continue
        batch.block(x, y + 2.44, pz, 0.16, 4.28, 0.036, bronze, steel)
      }
    }
    if (sides.west) addXWall(x0, -1, sides.west)
    if (sides.east) addXWall(x1, 1, sides.east)
    if (sides.north) addZWall(z0, -1, sides.north)
    if (sides.south) addZWall(z1, 1, sides.south)
  }

  function lockerBank(batch: Batch, y: number, faceX: number, dir: -1 | 1, z0: number, z1: number) {
    const len = z1 - z0
    const cz = (z0 + z1) * 0.5
    const rot = dir > 0 ? Math.PI / 2 : -Math.PI / 2
    batch.block(faceX + dir * 0.015, y + 1.24, cz, 0.03, 2.24, len, lockerBody, steel)
    batch.block(faceX + dir * 0.024, y + 2.38, cz, 0.028, 0.05, len - 0.16, warm, glow)
    const cols = Math.max(8, Math.floor((len - 0.4) / 0.46))
    const step = (len - 0.4) / cols
    const mid = Math.floor(cols / 2)
    for (let i = 0; i < cols; i++) {
      const z = z0 + 0.2 + (i + 0.5) * step
      if (i === mid) {
        // IC payment console column
        batch.block(faceX + dir * 0.032, y + 1.38, z, 0.02, 0.52, step * 0.86, 0x161b20, steel)
        batch.block(faceX + dir * 0.044, y + 1.46, z, 0.008, 0.26, step * 0.64, 0x8be2f0, glow)
        continue
      }
      for (let r = 0; r < 4; r++) {
        const ly = y + 0.42 + r * 0.47
        batch.block(faceX + dir * 0.032, ly, z, 0.018, 0.42, step * 0.88, (i + r) % 2 ? lockerDoor : lockerAlt, steel)
      }
    }
    const signW = Math.min(len - 0.8, 4.6)
    batch.wall(faceX + dir * 0.042, y + 2.86, cz, signW, 0.58, rot, lockerHeader)
  }

  function posterBays(batch: Batch, y: number, faceX: number, dir: -1 | 1, zs: readonly number[]) {
    const rot = dir > 0 ? Math.PI / 2 : -Math.PI / 2
    for (const [i, z] of zs.entries()) {
      batch.block(faceX + dir * 0.016, y + 2.18, z, 0.03, 1.56, 2.44, 0x232428, steel)
      batch.wall(faceX + dir * 0.036, y + 2.18, z, 2.3, 1.42, rot, posters[i % posters.length])
    }
  }

  function serviceDoors(batch: Batch, y: number, faceX: number, dir: -1 | 1, zs: readonly number[]) {
    for (const z of zs) {
      batch.block(faceX + dir * 0.014, y + 1.28, z, 0.028, 2.48, 1.72, 0x3b3330, steel)
      for (const s of [-1, 1]) {
        batch.block(faceX + dir * 0.028, y + 1.24, z + s * 0.39, 0.016, 2.34, 0.74, 0xa2a7ac, steel)
        batch.block(faceX + dir * 0.04, y + 1.15, z + s * 0.07, 0.012, 0.42, 0.035, 0x3c3d42, steel)
      }
      batch.block(faceX + dir * 0.03, y + 2.58, z, 0.02, 0.08, 1.4, warm, glow)
    }
  }

  function endDirectory(batch: Batch, y: number, x: number, faceZ: number, rot: number, jp: string, en: string, w: number) {
    const dir = rot === 0 ? 1 : -1
    const header = umedaFaceMaterial(
      { jp, en, badges: ['HK'], align: 'center' },
      w,
      0.92,
      'hankyu',
      `Hankyu core ${en}`,
    )
    batch.block(x, y + 3.46, faceZ + dir * 0.016, w + 0.16, 1.04, 0.03, 0x2c1b20, steel)
    batch.wall(x, y + 3.46, faceZ + dir * 0.036, w, 0.92, rot, header)
    const mapW = Math.min(w - 0.6, 3.6)
    batch.block(x, y + 1.62, faceZ + dir * 0.016, mapW + 0.16, 1.28, 0.03, 0x3f3430, steel)
    batch.wall(x, y + 1.62, faceZ + dir * 0.036, mapW, 1.15, rot, floorGuide)
  }

  // 1F South blocks (0..3): seal back/end faces behind the 2.64 m showrooms.
  coreShell(b, 0, -47.94, -32.68, -83.94, -14.06, { south: true, north: true })
  coreShell(b, 0, 36.18, 48.44, -91.94, -20.06, { south: true, north: true })
  coreShell(b, 0, -47.94, -32.68, -136.94, -93.06, { south: true, north: true })
  coreShell(b, 0, 36.18, 48.44, -142.94, -103.06, { south: true, north: true })

  // 2F Central blocks (4..6): west rear, east concourse wall + lockers + signage, central island pavilion.
  const posterSpans = (zs: readonly number[]): Span[] => zs.map((z) => [z - 1.45, z + 1.45])
  const doorSpans = (zs: readonly number[]): Span[] => zs.map((z) => [z - 1.1, z + 1.1])
  const eastPosters = [-64, -56, -48, -40, -34.5]
  const islandWestPosters = [-54, -42, -26]
  const islandWestDoors = [-34, -20.5]
  const islandEastPosters = [-55, -24]

  coreShell(c, 6, -48.52, -40.68, -101.94, -40.06, { south: true, north: true })
  coreShell(c, 6, 39.18, 47.44, -100.94, -31.06, { south: true, north: true })
  coreShell(c, 6, 36.56, 39.15, -86.96, -31.06, {
    west: [[-84, -70], ...posterSpans(eastPosters)],
    south: true,
  })
  coreShell(c, 6, 36.56, 39.15, -100.94, -99.04, { west: true, north: true })
  lockerBank(c, 6, 36.56, -1, -83.5, -70.5)
  posterBays(c, 6, 36.56, -1, eastPosters)

  coreShell(c, 6, -0.94, 6.94, -62.44, -15.56, {
    west: [...posterSpans(islandWestPosters), ...doorSpans(islandWestDoors)],
    east: [[-47, -33], ...posterSpans(islandEastPosters)],
    north: [[-0.5, 6.5]],
    south: [[-0.5, 6.5]],
  })
  endDirectory(
    c,
    6,
    3,
    -62.44,
    Math.PI,
    '阪急 大阪梅田駅  2F 中央コンコース',
    'Kobe 7-9 / Takarazuka 4-6 / Kyoto 1-3',
    6.4,
  )
  endDirectory(c, 6, 3, -15.56, 0, '↑ 2階中央改札口・3階ホーム', '2F Central Gate · 3F Platforms', 6.4)
  posterBays(c, 6, -0.94, -1, islandWestPosters)
  serviceDoors(c, 6, -0.94, -1, islandWestDoors)
  lockerBank(c, 6, 6.94, 1, -46.5, -33.5)
  posterBays(c, 6, 6.94, 1, islandEastPosters)

  // 1F North blocks (7..9): seal west corridor wall, east rear, and 1F North central island ends.
  coreShell(n, 0, -44.44, -36.18, -244.94, -197.06, { west: true, south: true, north: true })
  coreShell(n, 0, 31.18, 37.44, -239.44, -196.56, { south: true, north: true })
  coreShell(n, 0, -13.82, 3.82, -243.44, -190.56, { north: [[-9.8, -0.2]], south: [[-9.8, -0.2]] })
  endDirectory(n, 0, -5, -190.56, 0, '阪急三番街 北館 1F', 'HANKYU SANBANGAI NORTH · 1F', 8.6)
  endDirectory(n, 0, -5, -243.44, Math.PI, '阪急三番街 北館 1F · 茶屋町方面', 'SANBANGAI NORTH 1F · Chayamachi', 8.6)

  // 2F Chayamachi Gate blocks (10..11): west/east concourse cores & east coin lockers.
  coreShell(n, 6, -40.24, -33.98, -204.94, -177.06, { west: true, north: true, south: true })
  coreShell(n, 6, -33.95, -31.36, -204.94, -203.04, { east: true, north: true })
  coreShell(n, 6, -33.95, -31.36, -178.96, -177.06, { east: true, south: true })
  coreShell(n, 6, 30.68, 35.94, -204.94, -177.06, { east: true, north: true, south: true })
  coreShell(n, 6, 28.06, 30.65, -190.96, -177.06, { west: [[-190, -178]], south: true })
  coreShell(n, 6, 28.06, 30.65, -204.94, -204.04, { west: true, north: true })
  lockerBank(n, 6, 28.06, -1, -189.5, -178.5)
}

export function hankyuTerminal(ground: T.Group, central: T.Group, top: T.Group, north: T.Group) {
  const b = new Batch(ground),
    c = new Batch(central),
    u = new Batch(top),
    n = new Batch(north)
  const screen = bigman(ground, b),
    panels = departurePanels()
  screen(0)
  gateLine(c, hkGates[0], '2階中央改札口', '2F Central Gate', panels)
  gateLine(u, hkGates[1], '3階改札口', '3F Gate', panels)
  gateLine(n, hkGates[2], '茶屋町口改札口', 'Chayamachi Gate', panels)
  headhouse(u)
  terminalCores(b, c, n)
  for (const [floor, batch, rows] of [
    [0, b, [-20, -41, -64, -84, -137]],
    [6, c, [-48, -73, -94]],
  ] as const)
    for (const x of [-13.4, 13.4])
      for (const z of rows) {
        batch.block(x, floor + 2.8, z, 1, 5.61, 1, 0xd4c9ba)
        for (const y of [0.12, 0.78, 2.24, 4.66])
          batch.block(x, floor + y, z, 1.034, 0.061, 1.034, 0x85685a, steel)
        for (const side of [-1, 1])
          batch.block(x + side * 0.515, floor + 2.81, z, 0.048, 2.24, 0.17, warm, glow)
        contact(batch, x, floor, z, 2.51, 2.51)
      }
  umedaHangingSign(b, {
    x: 0,
    y: 3.15,
    z: -36,
    w: 5.87,
    h: 0.86,
    rot: 0,
    ceilingY: 5.45,
    theme: 'hankyu',
    front: { jp: '阪急三番街・BIG MAN', en: 'Hankyu Sanbangai / BIG MAN', badges: ['HK'], arrow: 'up' },
    back: {
      theme: 'umedaExit',
      jp: 'JR大阪駅・阪神電車・地下鉄',
      en: 'JR Osaka Sta. / Hanshin / Osaka Metro',
      badges: ['JR', 'HS', 'M16'],
      arrow: 'up',
    },
  })
  umedaHangingSign(b, {
    x: 0,
    y: 3.12,
    z: -12,
    w: 5.82,
    h: 0.86,
    rot: Math.PI,
    ceilingY: 5.45,
    theme: 'umedaExit',
    front: {
      jp: 'JR大阪駅・阪神電車',
      en: 'JR Osaka Station / Hanshin Railway',
      badges: ['JR', 'HS'],
      arrow: 'up',
    },
    back: {
      theme: 'hankyu',
      jp: '阪急電車 大阪梅田駅・阪急三番街',
      en: 'Hankyu Osaka-Umeda Sta. / Sanbangai',
      badges: ['HK'],
      arrow: 'up',
    },
  })
  umedaHangingSign(c, {
    x: -25,
    y: 9.25,
    z: -57,
    w: 5.2,
    h: 0.82,
    rot: 0,
    ceilingY: 11.45,
    theme: 'hankyu',
    front: {
      jp: '大阪梅田駅 中央改札口',
      en: 'Osaka-Umeda Central Gate',
      floor: '2F',
      badges: ['HK'],
      icons: ['train'],
      arrow: 'up',
    },
    back: {
      theme: 'umedaExit',
      jp: 'JR大阪駅・ヨドバシ梅田・グランフロント',
      en: 'JR Osaka Sta. / Yodobashi / Grand Front',
      badges: ['JR'],
      arrow: 'up',
    },
  })
  umedaHangingSign(n, {
    x: 23.56,
    y: 3.22,
    z: -175.2,
    w: 5.4,
    h: 0.84,
    rot: 0,
    ceilingY: 5.45,
    theme: 'hankyu',
    front: {
      jp: '阪急三番街 北館 · キデイランド',
      en: 'Sanbangai North B1 / Kiddy Land / Popondetta',
      floor: 'B1',
      icons: ['escalatorDown'],
      arrow: 'down',
    },
    back: {
      theme: 'umedaExit',
      jp: '茶屋町口・NU茶屋町',
      en: 'Chayamachi Gate / NU CHAYAMACHI',
      badges: ['HK'],
      arrow: 'up',
    },
  })
  umedaHangingSign(n, {
    x: 17.5,
    y: 3.18,
    z: -226,
    w: 5.2,
    h: 0.82,
    rot: 0,
    ceilingY: 5.45,
    theme: 'hankyu',
    front: {
      jp: '茶屋町口・NU茶屋町',
      en: 'Chayamachi Gate / NU CHAYAMACHI',
      badges: ['HK'],
      arrow: 'right',
    },
    back: {
      theme: 'umedaExit',
      jp: '阪急三番街南館・BIG MAN・JR大阪駅',
      en: 'Sanbangai South / BIG MAN / JR Osaka Sta.',
      badges: ['JR'],
      arrow: 'up',
    },
  })
  for (const [y, batch, x0, x1, z0, z1] of [
    [0, b, -48, 51, -150, 1],
    [6, c, -49, 49, -106, 2],
    [12, u, -44, 43, -63, -8],
    [0, n, -47, 38, -252, -173],
    [6, n, -43, 37, -209, -173],
  ] as const) {
    for (let i = x0 + 2; i < x1; i += 4) {
      for (let j = z0 + 2; j < z1; j += 4) {
        const escalator =
          (y === 0 &&
            ((j > -26 && j < -4 && (Math.abs(i + 19) < 5.8 || Math.abs(i - 15) < 5.8)) ||
              (j < -188 && j > -211 && (Math.abs(i + 28) < 4.3 || Math.abs(i - 23) < 5.8)))) ||
          (y === 6 && j > -44 && j < -24 && (Math.abs(i + 19) < 5.5 || Math.abs(i - 15) < 5.5))
        if (escalator) continue
        batch.block(i, y + 5.45, j, 3.988, 0.15, 3.988, ivory)
        batch.block(i, y + 5.365, j, 0.039, 0.055, 3.96, 0x959698, steel)
        batch.block(i, y + 5.36, j, 3.95, 0.042, 0.046, 0x959698, steel)
        if ((i - x0 + 2) % 8 === 0) {
          batch.block(i + 1.1, y + 5.342, j, 0.42, 0.104, 3.91, steelGray, steel)
          batch.block(i + 1.1, y + 5.27, j, 0.23, 0.06, 3.77, 0xfff5e3, glow)
        } else
          for (const off of [-0.91, 0.91])
            batch.dot(i + off, y + 5.32, j + 0.94, 0.17, 0.05, 0.17, warm, glow, true)
      }
    }
    for (const x of [-8, 8])
      for (const off of [-0.06, 0.06])
        batch.block(x + off, y + 0.016, (z0 + z1) / 2, 0.018, 0.014, z1 - z0, 0x785648, steel)
  }
  for (const batch of [b, c, u, n]) batch.finish()
  let minute = -1
  return (time: number) => {
    if (ground.visible) screen(time)
    if ((central.visible || top.visible || north.visible) && minute !== Math.floor(time / 60)) {
      minute = Math.floor(time / 60)
      for (const p of panels) p.tick(time)
    }
  }
}
