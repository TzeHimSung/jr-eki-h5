import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  halo,
  label,
  railing,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'

const pi = Math.PI
const ceramic = 0xeae6dd,
  aluminum = 0xc9ced0,
  gunmetal = 0x34404a
const panel = new T.CylinderGeometry(0.5, 0.5, 1, 32)

export function lettering(title: string, subtitle = '') {
  const map = canvas(1280, 256, (c) => {
    if (title === '大阪駅') {
      c.setTransform(1, 0, -0.19, 1, 28, 0)
      label(c, 'JR', 16, 136, 230, '#47a9ff', 950, 'left', 298)
      c.resetTransform()
      label(c, '大 阪 駅', 654, 126, 184, '#fff8e7', 700, 'center', 598)
      label(c, 'OSAKA', 1115, 86, 74, '#fff8e7', 650, 'center', 286)
      label(c, 'STATION', 1115, 172, 62, '#fff8e7', 650, 'center', 286)
    } else {
      label(c, title, 640, subtitle ? 92 : 128, subtitle ? 141 : 181, '#fff7e9', 500, 'center', 1210)
      if (subtitle) label(c, subtitle, 640, 211, 48, '#f3cb8a', 500, 'center', 1190)
    }
  })
  return new T.MeshBasicMaterial({
    map,
    alphaTest: 0.25,
    toneMapped: false,
    color: new T.Color(1.6, 1.6, 1.6),
  })
}

// Original travel campaigns for the twin LED screens. The silhouettes are
// drawn once at construction; only the two lightbox faces are rendered.
function campaign(kyoto: boolean) {
  const rng = random(kyoto ? 314 : 515)
  const map = canvas(1536, 864, (c) => {
    const horizon = 655
    const sky = c.createLinearGradient(0, 0, 0, 864)
    const tones = kyoto
      ? ['#632039', '#d84331', '#ff8141', '#ffdc9c', '#851836']
      : ['#081b4a', '#0c4082', '#268ec1', '#f19a98', '#143265']
    tones.forEach((s, i) => sky.addColorStop(i / 4, s))
    c.fillStyle = sky
    c.fillRect(0, 0, 1536, 864)
    function circle(x: number, y: number, r: number) {
      c.beginPath()
      c.arc(x, y, r, 0, 2 * pi)
      c.fill()
    }
    if (kyoto) {
      c.fillStyle = '#ffedac'
      circle(1196, 347, 209)
      for (let j = 0; j < 6; j++) {
        c.fillStyle = ['#ed9859', '#d97347', '#c35336', '#a43438', '#772537', '#4f1633'][j]
        c.beginPath()
        c.moveTo(0, horizon)
        for (let x = 0; x <= 1536; x += 4) {
          const h = 51 * Math.sin(x * 0.009 + j) + 22 * Math.sin(x * 0.021 + j * 7) + 10 * rng()
          c.lineTo(x, Math.min(horizon, 415 + j * 41 - h))
        }
        c.lineTo(1536, horizon)
        c.fill()
      }
      c.fillStyle = '#371936'
      c.fillRect(1068, 71, 7, 550)
      for (let i = 0; i < 9; i++) c.fillRect(1058, 122 + i * 8, 26, 4)
      for (let j = 0; j < 5; j++) {
        const y = 185 + j * 82,
          w = 120 + j * 15
        c.beginPath()
        c.moveTo(1072 - w, y + 39)
        c.quadraticCurveTo(1023, y + 42, 1072, y)
        c.quadraticCurveTo(1121, y + 42, 1072 + w, y + 39)
        c.lineTo(1072 + w - 35, y + 57)
        c.lineTo(1072 - w + 35, y + 57)
        c.fill()
        c.fillRect(1072 - w * 0.5, y + 53, w, 78)
        c.fillStyle = '#ffb962'
        for (let k = -4; k <= 4; k++) c.fillRect(1068 + k * 12, y + 62, 7, 12)
        c.fillStyle = '#371936'
      }
      for (let j = 0; j < 400; j++) circle(rng() * 1536, 622 + 42 * rng(), rng() * 33)
    } else {
      for (let j = 0; j < 3; j++) {
        for (let x = 0; x <= 1536; ) {
          const w = 16 + rng() * 68,
            y = 565 + j * 42 - 125 * rng()
          c.fillStyle = ['#59517d', '#2a3666', '#112044'][j]
          c.fillRect(x, y, w, horizon - y)
          for (let a = x + 6; a < x + w - 4; a += 8)
            for (let h = y + 6; h < horizon; h += 12) {
              if (rng() > 0.49) continue
              c.fillStyle = rng() > 0.5 ? '#ffc188' : '#90e6fa'
              c.fillRect(a, h, 3, 6)
            }
          x += w
        }
      }
      for (const [x, y, r] of [
        [1170, 246, 206],
        [867, 366, 107],
        [1451, 96, 110],
      ]) {
        for (let k = 0; k < 139; k++) {
          const a = 2 * pi * rng(),
            len = r * (0.36 + rng() * 0.64)
          c.strokeStyle = k % 2 ? '#ffe6a2' : '#ff918c'
          c.beginPath()
          c.moveTo(x + len * 0.22 * Math.cos(a), y + len * 0.22 * Math.sin(a))
          c.quadraticCurveTo(
            x + len * 0.73 * Math.cos(a),
            y + len * 0.73 * Math.sin(a),
            x + len * Math.cos(a),
            y + len * Math.sin(a) + 23,
          )
          c.lineWidth = 1.8
          c.stroke()
          c.fillStyle = '#fff9d7'
          circle(x + len * Math.cos(a), y + len * Math.sin(a) + 23, 2 + 2 * rng())
        }
      }
    }
    for (let j = 0; j < 1200; j++) {
      c.fillStyle = j % 3 === 0 ? '#fff1c455' : '#211c514a'
      c.fillRect(1536 * rng(), horizon + 211 * rng(), 87 * rng(), rng() * 4 + 1)
    }
    label(c, kyoto ? '古都、夕映え。' : '水都の夏。', 76, 206, 125, '#fffbed', 700, 'left', 802)
    label(
      c,
      kyoto ? 'K Y O T O    /    A U T U M N' : 'O S A K A    /    S U M M E R',
      83,
      317,
      41,
      '#fffbed',
      500,
    )
    c.fillStyle = '#fffbed'
    c.fillRect(85, 96, 96, 7)
    label(c, kyoto ? '京都・東山' : '大阪・天神祭', 81, 793, 42, '#fffbed', 500)
    label(c, 'KANSAI   TRAVEL', 1458, 793, 35, '#fffbed', 600, 'right')
    c.fillStyle = '#17172219'
    for (let y = 0; y < 864; y += 4) c.fillRect(0, y, 1536, 1)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false, color: new T.Color(1.26, 1.26, 1.26) })
}

function portal(b: Batch) {
  const z = -78.68
  b.block(0, 14.11, z, 6.54, 5.72, 0.48, 0x28363d, steel)
  for (let i = -21; i <= 21; i++)
    b.block(0.15 * i, 14, z - 0.269, 0.055, 5.51, 0.098, i % 4 ? 0x58616b : 0x8e908a, steel)
  b.block(0, 10.57, z, 10.14, 1.85, 1.36, 0x192631, steel)
  b.wall(0, 10.57, z - 0.692, 8.73, 1.74, pi, lettering('大阪駅'))
  for (const y of [9.645, 11.51]) b.block(0, y, z, 10.41, 0.104, 1.51, aluminum, steel)
  b.block(0, 9.573, z + 0.22, 9.89, 0.05, 0.211, 0xffe6b9, glow)
  for (const s of [-1, 1]) {
    const x = s * 4.42
    // Feet are inside the non-walkable cheeks of the bridge flight.
    b.block(x, 11.41, -77.25, 1.11, 10.82, 1.11, ceramic, solid, 0, 0, 0, panel)
    contact(b, x, 6, -77.25, 3.47, 3.47)
    for (const y of [6.29, 9.85, 11.98, 16.29]) {
      b.block(x, y, -77.25, 1.158, y < 7 ? 0.58 : 0.139, 1.158, steelGray, steel, 0, 0, 0, panel)
      b.block(x, y + 0.088, -77.25, 1.123, 0.032, 1.123, warm, glow, 0, 0, 0, panel)
    }
    b.block(x, 10.59, -78, 0.61, 1.66, 1.49, gunmetal, steel)
    b.block(x, 16.44, -77.15, 0.97, 0.71, 4.38, aluminum, steel)
    b.block(x, 32.5, -78.37, 0.81, 31.66, 0.94, ceramic)
    b.block(x, 32.36, -78.86, 0.46, 30.43, 0.102, 0x616870, steel)
    b.block(s * 3.32, 14.12, -78.85, 0.071, 5.43, 0.091, 0xffdf9d, glow)
    b.block(s * 3.68, 14.26, -78.41, 0.37, 5.23, 0.43, 0xb9bdbb, steel)
    halo(b.parent, x, 9.47, -78.22, 1.52)
    const screenX = s * 12,
      screenZ = -80.48
    for (const d of [-1, 1]) {
      const X = screenX + d * 3.28
      b.pipe(X, 13.86, screenZ, X, 17.86, screenZ, 0.088, aluminum, steel)
      b.pipe(X, 15.31, screenZ, X, 17.32, -77, 0.167, steelGray, steel)
      b.block(X, 15.176, screenZ, 0.22, 0.55, 0.22, gunmetal, steel)
      b.block(screenX + d * 4.22, 12.38, screenZ, 0.083, 5.04, 0.61, aluminum, steel)
    }
    b.block(screenX, 12.38, screenZ, 8.42, 4.98, 0.57, 0x121e26, steel)
    b.wall(screenX, 12.38, screenZ - 0.296, 8.11, 4.56, pi, campaign(s > 0))
    for (let i = 0; i < 18; i++)
      b.block(screenX, 10.31 + 0.214 * i, screenZ + 0.316, 7.91, 0.076, 0.072, gunmetal, steel)
    b.block(screenX, 9.87, screenZ, 8.26, 0.076, 0.43, aluminum, steel)
    b.block(screenX, 9.826, screenZ, 7.81, 0.029, 0.093, warm, glow)
    const mark = lettering(s < 0 ? 'LUCUA  1100' : 'L U C U A')
    b.block(screenX, 15.88, -78.02, 8.35, 1.76, 0.67, 0x35383b, steel)
    b.wall(screenX, 15.86, -78.369, 7.11, 1.42, pi, mark)
    b.wall(s * 27, 14.41, -104.32, 11.3, 2.26, pi, mark)
  }
}

function overheadFlight(b: Batch, y: number, dir: number, z: number) {
  const rise = 5,
    run = 11,
    a = dir * Math.atan(rise / run),
    length = Math.hypot(rise, run)
  b.block(0, y + 1.98, z, length, 0.94, 2.76, aluminum, steel, 0, 0, a)
  b.block(0, y + 1.56, z, length, 0.075, 2.8, gunmetal, steel, 0, 0, a)
  for (let i = 0; i < 28; i++)
    b.block(((i - 13.5) * run) / 28, y + 2.51 + (dir * (i - 13.5) * rise) / 28, z, 0.39, 0.197, 2.54, dark)
  for (const offset of [-1.33, 0, 1.33]) {
    b.block(0, y + 2.99, z + offset, length, 0.93, 0.064, 0xa1c9cf, glass, 0, 0, a)
    for (const h of [2.44, 3.5]) b.block(0, y + h, z + offset, length, 0.112, 0.14, gunmetal, steel, 0, 0, a)
    b.block(0, y + 2.55, z + offset, length, 0.055, 0.11, warm, glow, 0, 0, a)
  }
}

function atriumLevels(b: Batch) {
  const rng = random(5617)
  // Balconies wrap both sides; the curved returns are chorded in six sections.
  for (let level = 0; level < 8; level++) {
    const y = 11.78 + level * 5
    for (const s of [-1, 1]) {
      const X = s * 19.1
      b.block(X + s * 2.66, y - 0.48, -93.75, 5.4, 0.96, 20.5, ceramic)
      b.block(X + s * 2.09, y + 2.11, -93.75, 0.26, 4.1, 20.5, 0x415365, steel)
      b.block(X + s * 1.922, y + 2.11, -93.75, 0.036, 4.1, 20.5, 0xbcd0da, glass)
      for (let j = 0; j < 10; j++) {
        const z = -84.54 - 2.05 * j
        b.block(X + s * 1.859, y + 2, z + 1, 0.147, 4.15, 0.086, aluminum, steel)
        if (rng() < 0.62)
          b.block(X + s * 1.948, y + 2.52, z, 0.052, 1.96, 1.929, rng() < 0.5 ? 0x815d48 : 0xb59176, glow)
        b.block(X + s * 0.29, y - 0.971, z, 0.27, 0.044, 0.27, 0xffdda6, glow)
      }
      railing(b, X, y, -104, X, -83.5)
      b.block(X, y - 0.78, -93.75, 0.13, 0.052, 20.5, warm, glow)
      for (let j = 0; j < 6; j++) {
        const a = ((j + 0.5) * pi) / 12,
          rot = s * a
        function bend(h: number, r: number, d: number, height: number, color: number, mat: T.Material) {
          b.block(
            s * (13.6 + Math.sin(a) * r),
            y + h,
            -83.5 + Math.cos(a) * r,
            1.46,
            height,
            d,
            color,
            mat,
            rot,
          )
        }
        bend(-0.48, 5.87, 0.76, 0.96, ceramic, solid)
        bend(-0.78, 5.47, 0.082, 0.052, warm, glow)
        bend(0.55, 5.5, 0.052, 1.05, 0x9fc2cf, glass)
        bend(1.105, 5.5, 0.085, 0.078, aluminum, steel)
      }
      const lo = level < 1 ? 5 : 4.85
      b.block((s * (13.6 + lo)) / 2, y - 0.48, -75.66, 13.6 - lo, 0.96, 4.68, ceramic)
      b.block(s * 9.22, y - 0.76, -78.06, 8.73, 0.095, 0.154, warm, glow)
      railing(b, s * lo, y, -77.98, s * 13.6, -77.98)
      for (const offset of [6.89, 10.13, 13])
        b.block(s * offset, y - 0.986, -76.33, 0.19, 0.08, 0.19, 0xffe3ae, glow)
      if (level > 0) {
        b.block(s * 10, y + 2, -72.62, 8.1, 4.1, 0.21, 0x354858, steel)
        b.block(s * 10, y + 3.53, -72.8, 7.92, 0.162, 0.28, 0xeaba86, glow)
        for (let k = 6; k <= 14; k += 2) b.block(s * k, y + 2.1, -72.85, 0.118, 4.3, 0.26, steelGray, steel)
      }
    }
    if (level === 0) continue
    if (level === 1 || level === 4 || level === 7) {
      b.block(0, y - 0.448, -76.22, 10.23, 0.896, 3.45, ceramic)
      railing(b, -5.09, y, -77.86, 5.09, -77.86)
    }
    if (level < 7) overheadFlight(b, y, level % 2 ? 1 : -1, -75.52)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = (5.5 + i * 2.21) * s
      b.block(x, 32.09, -78.13, 0.129, 31.08, 0.38, 0x414951, steel)
    }
    for (const z of [-84, -90, -96, -102]) {
      b.block(s * 18.95, 29.35, z, 0.35, 37.24, 0.41, gunmetal, steel)
      b.block(s * 18.736, 29.35, z, 0.081, 36.91, 0.13, 0xe2c5a0, glow)
    }
  }
  for (let x = -18; x <= 18; x += 3) {
    b.block(x, 49.71, -88, 0.25, 0.93, 34, 0xd9d9d4)
    b.pipe(x, 47.54, -105, x, 47.54, -71, 0.113, aluminum, steel)
    for (let i = 0; i < 6; i++)
      b.pipe(x, 47.54, -104 + i * 5.5, x, 49.81, -101.25 + i * 5.5, 0.089, aluminum, steel)
  }
  for (let z = -104; z < -71; z += 2.75) b.block(0, 50.17, z, 42.26, 0.29, 0.17, gunmetal, steel)
  b.block(0, 50.35, -88, 42.3, 0.076, 34, 0x9acddd, glass)
}

export function atrium(scene: T.Scene) {
  const b = new Batch(scene)
  portal(b)
  atriumLevels(b)
  // North exterior landings: Grand Front, the west stairs and the LINKS deck.
  for (const [a, c] of [
    [-120, -29],
    [-25, -10],
    [10, 62],
    [80, 122],
  ])
    railing(b, a, 6, -104, c, -104)
  railing(b, -120, 6, -104, -120, -87)
  railing(b, 122, 6, -104, 122, -88)
  for (const s of [-1, 1]) {
    for (const d of [4.9, 5.3, 17.41])
      b.block(s * d, 6.012, -91, d === 5.3 ? 0.31 : 0.063, 0.008, 26, d === 5.3 ? 0x515f67 : 0xbc934b, steel)
    for (let z = -101; z < -78; z += 3) {
      b.block(s * 5.3, 6.018, z, 0.207, 0.007, 0.148, 0xffcf8a, glow)
      b.block(s * 17.18, 6.015, z, 0.095, 0.011, 1.28, 0xffdb95, glow)
    }
  }
  b.finish(180)
}
