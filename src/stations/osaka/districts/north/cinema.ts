import * as T from 'three'
import { applyInstancedWorldUv, contact, glow, label, moduleCanvas, random, solid, steel } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { umedaFaceMaterial } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import {
  Shop,
  downlight,
  glaze,
  pi,
  plaque,
  print,
  side,
  terminal,
  windowGlass,
  type Print,
} from '../interiors/interiorArt.ts'
import {
  admission,
  atriumHall,
  cinemaSite,
  collection,
  columns,
  drinkBar,
  facades,
  goods,
  lifts,
  ordering,
  queues,
  seats,
  serviceWalls,
  shelves,
  snacks,
  tickets,
  walls,
} from './cinemaLayout.ts'

const ivory = 0xfff5df,
  champagne = 0xd7c1a6,
  nickel = 0xd4d3cd,
  coal = 0x272426,
  purple = 0x845798
const warm = 0xffedc9,
  red = 0xbe2136
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 48)
const tub = new T.CylinderGeometry(0.5, 0.39, 1, 16)
const grain = new T.IcosahedronGeometry(0.5)

// Signature Osaka Station City Cinema woven burgundy-plum & champagne geometric carpet PBR
const cinemaCarpet = (() => {
  const map = moduleCanvas(512, 512, (c) => {
    const rng = random(11451)
    c.fillStyle = '#5e2334'
    c.fillRect(0, 0, 512, 512)
    // Woven yarn micro-texture
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = i % 3 === 0 ? '#74314655' : i % 3 === 1 ? '#3f152260' : '#96495c38'
      c.fillRect(rng() * 512, rng() * 512, 2 + rng() * 3, 1.5 + rng() * 2)
    }
    // Art-deco diamond lattice + subtle champagne-gold cinema medallions
    c.strokeStyle = '#9a6e5958'
    c.lineWidth = 3
    for (let k = -512; k <= 1024; k += 64) {
      c.beginPath()
      c.moveTo(k, 0)
      c.lineTo(k + 512, 512)
      c.stroke()
      c.beginPath()
      c.moveTo(k, 512)
      c.lineTo(k + 512, 0)
      c.stroke()
    }
    for (let y = 32; y < 512; y += 64) {
      for (let x = 32; x < 512; x += 64) {
        c.fillStyle = (x + y) % 128 === 0 ? '#c8a57848' : '#3a142066'
        c.beginPath()
        c.arc(x, y, 10, 0, pi * 2)
        c.fill()
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const mat = new T.MeshStandardMaterial({
    name: 'Osaka Station City Cinema carpet',
    map,
    roughness: 0.92,
    metalness: 0.02,
    side: T.FrontSide,
  })
  applyInstancedWorldUv(mat, 3.2)
  return mat
})()
const title = plaque(
  '大阪ステーションシティシネマ',
  'OSAKA STATION CITY CINEMA',
  '#fff8e8',
  '#763857',
  1740,
  224,
)
const till = plaque('OSAKA STATION CITY', 'CINEMA', '#643b70', '#fff5e5', 232, 122)

// Original skyline prints, also used at programme scale in the gift shop.
// Neither live schedules nor third-party film art are needed by the lobby.
function skyline(c: CanvasRenderingContext2D, w: number, h: number, frame: number) {
  const i = frame % 3,
    rng = random(114 + i)
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, ['#0a1940', '#89294d', '#075069'][i])
  sky.addColorStop(0.58, ['#b06989', '#ffc868', '#d8efe8'][i])
  sky.addColorStop(1, ['#182436', '#563158', '#092c4a'][i])
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#fff4ce'
  c.beginPath()
  c.arc(w * [0.69, 0.32, 0.54][i], h * 0.25, Math.min(w, h) * [0.07, 0.166, 0.116][i], 0, 2 * pi)
  c.fill()
  for (let layer = 0; layer < 2; layer++) {
    const n = Math.ceil(w / 31)
    for (let k = 0; k < n; k++) {
      const x = (w * k) / n,
        y = h * (0.26 + rng() * 0.19 + layer * 0.107)
      c.fillStyle = layer ? '#1c2036' : '#42455e'
      c.fillRect(x, y, w / n + 1, h * 0.62 - y)
      for (let a = x + 3; a < x + w / n - 3; a += 6)
        for (let b = y + 5; b < 0.61 * h; b += 8) {
          if (rng() < 0.43) continue
          c.fillStyle = rng() < 0.68 ? '#ffe29b' : '#93e8f1'
          c.fillRect(a, b, 3, 3)
          if (rng() < 0.21) c.fillRect(a, h * 0.65 + rng() * 0.116 * h, 4, rng() * 0.041 * h)
        }
    }
  }
  const r = Math.min(w, h) * 0.186,
    x = w * (i === 1 ? 0.73 : 0.29),
    y = h * 0.46
  c.lineWidth = 2
  c.strokeStyle = '#ffb25a'
  c.beginPath()
  c.arc(x, y, r, 0, 2 * pi)
  c.stroke()
  for (let j = 0; j < 24; j++) {
    const a = (j * pi) / 12,
      X = x + r * Math.sin(a),
      Y = y + r * Math.cos(a)
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.stroke()
    c.fillStyle = '#ff5346'
    c.fillRect(X - 4, Y - 3, 8, 8)
  }
  c.fillStyle = '#11172b'
  c.fillRect(0, h * 0.616, w, 7)
  for (let j = 0; j < 5; j++) {
    c.fillRect(w * (0.08 + 0.22 * j), h * 0.62, w * 0.038, h * 0.108)
    c.fillRect(w * (0.065 + 0.22 * j), h * 0.71, w * 0.069, h * 0.02)
  }
  label(c, 'OSAKA', w / 2, h * 0.864, h * 0.084, '#fff7ec', 700, 'center', w * 0.83)
  label(c, 'STATION CITY CINEMA', w / 2, h * 0.941, h * 0.037, '#ffebd9', 500, 'center', w * 0.87)
}
const prints = [0, 1, 2].map((i) => print(266, 378, (c, w, h) => skyline(c, w, h, i)))
const stationery = [
  ['#144552', '#a2eadc'],
  ['#aa4044', '#ffdf86'],
  ['#514271', '#e7a8e1'],
].map(([bg, ink], i) =>
  print(164, 216, (c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.fillStyle = ink
    for (let j = 0; j < 12; j++) for (const x of [6, 149]) c.fillRect(x, 6 + j * 18, 9, 7)
    c.save()
    c.translate(82, 88)
    c.rotate(0.29 * (i - 1))
    c.beginPath()
    c.arc(0, 0, 53, 0, pi * 2)
    c.fill()
    c.fillStyle = bg
    for (let j = 0; j < 5; j++) {
      c.rotate(pi * 0.4)
      c.beginPath()
      c.arc(30, 0, 14, 0, pi * 2)
      c.fill()
    }
    c.restore()
    label(c, 'CINEMA', w / 2, 165, 26, '#fff9ee', 800, 'center', 115)
    label(c, 'OSAKA', w / 2, 190, 14, ink, 700, 'center')
  }),
)

function entrance(b: Shop) {
  const plaster = archPlasterMat()
  for (const f of facades) {
    const p = b.at(f)
    p.block(0, 2.41, 0, f.w, 4.82, 0.32, ivory, plaster)
    for (const s of [-1, 1]) {
      const yaw = s < 0 ? pi : 0
      p.block(0, 0.092, s * 0.17, f.w, 0.182, 0.018, champagne, steel)
      for (let j = -4; j <= 4; j++) {
        const x = j * 1.33
        p.block(x, 2.26, s * 0.165, 0.022, 4.15, 0.008, champagne, steel)
        if (j % 3) continue
        p.block(x, 1.785, s * 0.175, 1.56, 2.18, 0.024, 0x837465, steel)
        p.stamp(prints[j / 3 + 1], x, 1.785, s * 0.192, 1.457, 2.07, yaw)
      }
    }
  }
  // Continuous solid lintel with quarter-circle returns, rather than glass
  // or a solid wall concealed behind a painted representation of an arch.
  const profile = new T.Shape()
  profile.moveTo(-4.6, 4.82)
  profile.lineTo(4.6, 4.82)
  profile.lineTo(4.6, 2.36)
  profile.absarc(3.24, 2.36, 1.36, 0, side, false)
  profile.lineTo(-3.24, 3.72)
  profile.absarc(-3.24, 2.36, 1.36, side, pi, false)
  profile.closePath()
  const arch = new T.ExtrudeGeometry(profile, { depth: 0.32, bevelEnabled: false })
  b.block(0, 0, -0.36, 1, 1, 1, ivory, plaster, 0, 0, 0, arch)
  b.stamp(title, 0, 4.25, -0.024, 7.67, 0.963)
  b.stamp(title, 0, 4.25, -0.379, 7.67, 0.963, pi)
  b.block(0, 3.705, -0.2, 6.47, 0.031, 0.084, warm, glow)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 24,
        A = a + pi / 24
      b.pipe(
        s * (3.24 + 1.348 * Math.sin(a)),
        2.36 + 1.348 * Math.cos(a),
        -0.2,
        s * (3.24 + 1.348 * Math.sin(A)),
        2.36 + 1.348 * Math.cos(A),
        -0.2,
        0.034,
        warm,
        glow,
      )
    }
    b.block(4.614 * s, 1.18, -0.2, 0.028, 2.36, 0.084, warm, glow)
  }
}

function centralLiftHall(b: Shop) {
  const plaster = archPlasterMat()
  const { w, d } = atriumHall
  const p = b.at(atriumHall)
  const [north, south] = serviceWalls
  for (const f of serviceWalls) b.block(f.x, 2.4, f.z, f.w, 4.79, f.d, 0xdedbd5, plaster)
  // Only wrap the exposed returns: neither plinth extends into the shaft.
  const z = north.z + north.d / 2
  b.block(north.x, 0.085, z + 0.009, north.w, 0.17, 0.018, nickel, steel)
  b.block(north.x - north.w / 2 - 0.009, 0.085, north.z + 0.025, 0.018, 0.17, north.d - 0.05, nickel, steel)
  b.block(south.x, 0.085, south.z - south.d / 2 - 0.009, south.w, 0.17, 0.018, nickel, steel)
  p.block(0, 0.085, -d / 2 + 0.009, w - 0.14, 0.17, 0.018, nickel, steel)
  // The grey tiles and pale panel wall end where the red foyer carpet starts.
  for (let i = 0; i < 10; i++) {
    const z = ((i + 0.5) / 10 - 0.5) * d
    p.block(0, 0.004, z, w, 0.009, d / 10 - 0.006, i % 2 ? 0xcac8c4 : 0xd6d3cc, plaster)
    p.block(-w / 2 + 0.024, 2.4, z, 0.039, 4.78, d / 10 - 0.011, 0xcbd1d4, plaster)
    if (i % 2 === 0) downlight(p, 0.24, 4.777, z, 0.16)
  }
  p.block(-w / 2 + 0.053, 0.085, 0, 0.025, 0.17, d, 0x77777b, steel)
  const lobby = umedaFaceMaterial(
    { jp: '大阪ステーションシティシネマ', en: 'Cinema Lobby', sub: '电影院大厅', arrow: 'left' },
    1.98, 0.48, 'osc', 'North Central lift to cinema',
  )
  p.block(-w / 2 + 0.075, 1.8, -d / 3, 0.052, 0.54, 2.04, coal, steel)
  p.wall(-w / 2 + 0.106, 1.8, -d / 3, 1.98, 0.48, side, lobby)
  const lift = umedaFaceMaterial(
    { jp: 'ノース中央エレベーター', en: 'North Central Lift', sub: '北楼中庭观光电梯', arrow: 'left', icons: ['elevator'] },
    2.6, 0.54, 'osc', 'Cinema to North Central lift',
  )
  b.block(north.x, 2.26, z + 0.036, 2.66, 0.6, 0.072, coal, steel)
  b.wall(north.x, 2.26, z + 0.078, 2.6, 0.54, 0, lift)
}

function architecture(b: Shop) {
  const plaster = archPlasterMat()
  // Solid backing roof slab (y = 4.92..5.14, strictly < 5.21) + signature multi-ribbed
  // warm-ivory stepped barrel vault strictly above y = 4.57 (keeping escalator well clear!)
  b.block(0, 5.03, -14.7, 34, 0.22, 29.4, 0xefe9d9, plaster)
  // Longitudinal stepped barrel-vault ceiling facets across the central nave (x ∈ [-15.8, 15.8])
  const vaultBands: readonly [x0: number, x1: number, y: number, col: number][] = [
    [-16.6, -12.6, 4.64, 0xe8dec9],
    [-12.6, -8.8, 4.72, 0xeee5d2],
    [-8.8, -3.6, 4.82, 0xf6efe0],
    [-3.6, 3.6, 4.88, 0xfbf5e8],
    [3.6, 8.8, 4.82, 0xf6efe0],
    [8.8, 12.6, 4.72, 0xeee5d2],
    [12.6, 16.6, 4.64, 0xe8dec9],
  ]
  for (const [x0, x1, y, col] of vaultBands) {
    b.block((x0 + x1) / 2, y + 0.03, -14.7, x1 - x0 - 0.02, 0.06, 29.1, col, plaster)
  }
  // 13 transverse warm-ivory architectural barrel-vault ribs with champagne reveal edges
  for (let i = 0; i < 13; i++) {
    const rz = -1.6 - i * 2.18
    for (const [x0, x1, y] of vaultBands) {
      b.block((x0 + x1) / 2, y - 0.02, rz, x1 - x0, 0.06, 0.16, 0xf3ead8, plaster)
    }
    b.block(0, 4.835, rz, 17.6, 0.018, 0.038, warm, glow)
  }
  // Signature patterned burgundy-champagne cinema foyer carpet cleanly cut around the escalator
  // well (x ∈ [-0.2, 5.0], z ∈ [-23.6, -6.0]) and east grey-tile lift hall (x < -14.4).
  for (const [x0, x1, z0, z1] of [
    [-14.3, 16.7, -5.95, -0.35],
    [-14.3, 16.7, -29.1, -23.65],
    [-14.3, -0.25, -23.65, -5.95],
    [5.05, 16.7, -23.65, -5.95],
  ] as const) {
    b.block((x0 + x1) / 2, 0.004, (z0 + z1) / 2, x1 - x0, 0.006, z1 - z0, 0xffffff, cinemaCarpet)
  }
  for (const f of walls) {
    const p = b.at(f)
    if (!f.yaw) {
      // Split the south wall around the center interactive cinema elevator doorway
      // (local x ∈ [lifts.x - 1.05, lifts.x + 1.05], y ∈ [0, 2.50]).
      const openLo = lifts.x - 1.05,
        openHi = lifts.x + 1.05,
        half = f.w / 2
      const leftW = openLo + half,
        rightW = half - openHi
      p.block(-half + leftW / 2, 2.4, 0, leftW, 4.8, f.d, 0xead8bf, plaster)
      p.block(openHi + rightW / 2, 2.4, 0, rightW, 4.8, f.d, 0xead8bf, plaster)
      p.block(lifts.x, 3.65, 0, openHi - openLo, 2.3, f.d, 0xead8bf, plaster)
      p.block(-half + leftW / 2, 0.093, 0.111, leftW, 0.185, 0.022, champagne, steel)
      p.block(openHi + rightW / 2, 0.093, 0.111, rightW, 0.185, 0.022, champagne, steel)
      for (let i = 1; i < f.w; i++) {
        const u = i - half
        if (u > openLo - 0.05 && u < openHi + 0.05) continue
        p.block(u, 2.48, 0.103, 0.024, 4.52, 0.012, 0xd8c3aa, plaster)
      }
      continue
    }
    // Return the side walls behind the inset front cladding with fluted acoustic panel reveals.
    p.block(0, 2.4, 0, f.w + 0.12, 4.8, f.d, 0xead8bf, plaster)
    p.block(0, 0.093, 0.111, f.w, 0.185, 0.022, champagne, steel)
    for (let i = 1; i < f.w; i++) p.block(i - f.w / 2, 2.48, 0.103, 0.024, 4.52, 0.012, 0xd8c3aa, plaster)
  }
  entrance(b)
  centralLiftHall(b)
  for (const x of [-14, -11, -7.5, -3, 1, 5.9, 9, 13, 15.28]) {
    for (let z = -1.34; z >= -28; z -= 2.85) downlight(b, x, 4.777, z, 0.177)
  }
  for (const x of [-9.32, 7.99]) {
    b.block(x, 4.695, -14.75, 0.247, 0.212, 28.54, 0x8c7d73, steel)
    b.block(x, 4.582, -14.75, 0.123, 0.021, 28.42, warm, glow)
    for (let j = 0; j < 6; j++) {
      const z = -3 - j * 4.35
      b.block(x + 0.56, 4.786, z, 0.121, 0.031, 2.68, coal, steel)
      b.block(x + 0.56, 4.766, z, 0.031, 0.012, 2.68, nickel, steel)
    }
  }
  const rng = random(623)
  for (const [i, f] of columns.entries()) {
    const p = b.at(f)
    p.block(0, 2.17, 0, f.w, 4.34, f.w, i ? ivory : nickel, i ? plaster : steel, 0, 0, 0, cylinder)
    p.block(0, 0.08, 0, f.w + 0.025, 0.16, f.w + 0.025, champagne, steel, 0, 0, 0, cylinder)
    for (let j = 0; j < 5; j++) p.round(0, 4.17 + j * 0.142, 0, f.w + 0.039 * (1 + j) ** 2, 0.14, ivory, plaster)
    if (i) continue
    p.block(0, 0.009, 0, 3.17, 0.016, 3.17, ivory, glaze, 0, 0, 0, cylinder)
    for (let j = 0; j < 230; j++) {
      const angle = rng() * pi * 2,
        d = 0.009 + 0.022 * rng()
      p.block(
        0.924 * Math.sin(angle),
        0.21 + rng() ** 1.8 * 1.12,
        0.924 * Math.cos(angle),
        d,
        d,
        0.015,
        warm,
        glow,
        angle,
        0,
        pi / 4,
      )
    }
    const face = p.at({ x: 0, z: 0, yaw: 0.61 })
    face.block(0, 2.58, 0.749, 1.27, 0.43, 1.27, champagne, steel, 0, side, 0, cylinder)
    face.block(0, 2.58, 0.961, 1.186, 0.03, 1.186, ivory, plaster, 0, side, 0, cylinder)
    face.stamp(
      print(304, 264, (c) => {
        c.fillStyle = '#b82236'
        c.beginPath()
        for (let k = 0; k < 10; k++) {
          const a = (k * pi) / 5,
            r = k % 2 ? 28 : 64
          c.lineTo(152 + r * Math.sin(a), 69 - r * Math.cos(a))
        }
        c.fill()
        label(c, '大阪', 152, 147, 38, '#6b4475', 700, 'center')
        label(c, 'ステーション', 152, 189, 39, '#6b4475', 700, 'center')
        label(c, 'シティシネマ', 152, 232, 39, '#6b4475', 700, 'center')
      }),
      0,
      2.6,
      0.981,
      0.99,
      0.884,
    )
  }
}

const counterFace = print(192, 96, (c, w, h) => {
  const tint = c.createLinearGradient(0, 0, 0, h)
  tint.addColorStop(0, '#c6baac')
  tint.addColorStop(0.46, '#dcd6ca')
  tint.addColorStop(0.93, '#ebfcff')
  tint.addColorStop(1, '#d3e7e8')
  c.fillStyle = tint
  c.fillRect(0, 0, w, h)
})

function counter(b: Shop, f: typeof tickets, title: string, en: string) {
  const plaster = archPlasterMat()
  const p = b.at(f),
    { w, d } = f,
    v = d / 2 - 0.49
  p.block(0, 0.486, v, w, 0.958, 0.86, 0xefe4d7, plaster)
  p.block(0, 0.988, v, w, 0.079, 0.976, ivory, glaze)
  p.block(0, 0.064, v + 0.431, w, 0.121, 0.021, champagne, steel)
  p.block(0, 0.147, v + 0.433, w, 0.036, 0.022, 0xe3fcff, glow)
  p.stamp(counterFace, 0, 0.548, v + 0.437, w - 0.064, 0.762)
  for (const s of [-1, 1]) p.block(s * (w / 2 - 0.093), 2.39, -0.012, 0.182, 4.78, d - 0.047, ivory, plaster)
  p.block(0, 2.36, -d / 2 + 0.144, w - 0.12, 4.713, 0.263, champagne, steel)
  p.block(0, 0.479, -d / 2 + 0.589, w - 0.36, 0.945, 1.06, 0xe5d2ad, plaster)
  p.block(0, 0.947, -d / 2 + 0.614, w - 0.36, 0.066, 1.13, nickel, steel)
  p.block(0, 4.114, -0.016, w - 0.316, 1.344, d - 0.112, ivory, plaster)
  p.stamp(plaque(title, en, '', '#633a59', 496, 122), 0, 4.059, d / 2 - 0.059, 3.789, 0.936)
  p.block(0, 3.43, v + 0.314, w - 0.437, 0.026, 0.11, warm, glow)
  for (let j = -4; j <= 4; j++) downlight(p, (j * w) / 10, 3.405, 0.249)
  // Narrow ivory tile apron at the counter edge, not a second walking area.
  const n = Math.ceil(w / 0.74)
  p.block(0, 0.006, d / 2 + 0.528, w, 0.009, 1.15, champagne, plaster)
  for (let j = 0; j < n; j++) {
    const x = w * ((j + 0.5) / n - 0.5)
    p.block(x, 0.012, d / 2 + 0.528, w / n - 0.009, 0.008, 1.144, ivory, glaze)
  }
  return p
}

function kiosk(p: Shop, x: number, z: number, screen: Print, floorStanding: boolean) {
  const plaster = archPlasterMat()
  if (floorStanding) {
    p.block(x, 0.505, z, 0.765, 1.01, 0.742, 0xf7f6ed, plaster)
    p.block(x, 0.558, z + 0.359, 0.682, 0.829, 0.047, nickel, steel)
    p.block(x, 0.726, z + 0.396, 0.568, 0.14, 0.046, coal, steel)
    p.block(x, 0.649, z + 0.422, 0.586, 0.028, 0.092, 0x9d9892, steel)
  }
  // Recessed touch panel tipped up towards the customer, with a separate
  // scanner and output tray rather than a poster on a vertical box.
  p.block(x, 1.234, z - 0.124, 0.75, 0.564, 0.45, ivory, plaster)
  p.soft(x, 1.288, z + 0.13, 0.731, 0.577, 0.144, nickel, steel, 0, -0.39)
  p.block(x, 1.314, z + 0.197, 0.627, 0.436, 0.025, coal, glaze, 0, -0.39)
  p.stamp(screen, x, 1.321, z + 0.212, 0.575, 0.389, 0, -0.39)
  p.block(x - 0.154, 1.044, z + 0.301, 0.281, 0.071, 0.166, coal, glaze)
  p.block(x - 0.154, 1.044, z + 0.389, 0.189, 0.014, 0.014, 0x62dbbf, glow)
  p.block(x + 0.194, 1.051, z + 0.315, 0.132, 0.078, 0.162, 0x524a4b, glaze, 0, -0.21)
  p.block(x + 0.194, 1.098, z + 0.31, 0.08, 0.006, 0.072, 0x71d4ee, glow, 0, -0.21)
}

function boxOffice(b: Shop) {
  const p = counter(b, tickets, 'チケット', 'TICKETS')
  const pickup = plaque('インターネット発券機', 'TICKET COLLECTION', '', '#563748', 689, 115)
  const actions = [
    ['チケット購入', 'TICKETS'],
    ['購入済みの方', 'COLLECTION'],
    ['座席指定', 'SEATING'],
  ]
  const displays = actions.map(([jp, en]) =>
    print(302, 202, (c, w, h) => {
      c.fillStyle = '#fffbee'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#5d3775'
      c.fillRect(0, 0, w, 44)
      label(c, 'OSAKA STATION CITY CINEMA', w / 2, 23, 18, '#fff8f4', 650, 'center')
      label(c, jp, 151, 88, 36, '#322137', 700, 'center', w - 22)
      c.fillStyle = '#168d98'
      c.fillRect(26, 132, 250, 50)
      label(c, en, 151, 157, 21, '#fcffee', 600, 'center')
    }),
  )
  for (let j = -2; j <= 2; j++) {
    const pitch = (tickets.w - 0.45) / 5
    const x = j * pitch
    p.block(x, 2.69, 1.069, pitch - 0.005, 1.065, 0.142, coal, steel)
    p.stamp(displays[Math.abs(j)], x, 2.69, 1.146, pitch - 0.081, 0.988)
    p.block(x, 3.339, 1.064, 0.063, 0.277, 0.061, nickel, steel)
    p.block(x, 1.732, -1.528, pitch - 0.073, 1.303, 0.069, 0x88715f, steel)
    p.stamp((j % 2 ? stationery : prints)[(j + 2) % 3], x, 1.738, -1.489, 0.84, 1.201)
  }
  for (const x of [-3.58, -2.36, -1.14, 0.08]) kiosk(p, x, 1.309, displays[0], false)
  terminal(p, 2.55, 1.031, 1.379, till)
  const wall = b.at(collection)
  wall.block(0, 1.677, -0.487, 6.39, 3.342, 0.141, 0xfff8e9, archPlasterMat())
  for (let j = -9; j <= 9; j++) {
    const x = 0.324 * j
    for (const d of [-1, 1]) {
      wall.pipe(x, 1.499, -0.408, x + d * 0.156, 1.921, -0.408, 0.012, champagne, steel)
      wall.pipe(x + d * 0.156, 1.921, -0.408, x, 2.346, -0.408, 0.012, champagne, steel)
    }
  }
  wall.block(0, 2.78, -0.311, 6.388, 0.837, 0.196, ivory, glaze)
  wall.stamp(pickup, 0, 2.784, -0.206, 5.5, 0.772)
  for (let j = -3; j <= 3; j++) kiosk(wall, 0.892 * j, 0.098, displays[1], true)
  for (const f of queues) {
    const q = b.at(f)
    q.block(0, 0.886, 0, f.w - 0.32, 0.076, 0.014, red)
    for (const x of [-1.79, 0, 1.79]) {
      q.round(x, 0.03, 0, 0.318, 0.056, nickel, steel)
      q.round(x, 0.491, 0, 0.055, 0.918, nickel, steel)
      q.round(x, 0.888, 0, 0.074, 0.113, coal, glaze)
      q.round(x, 0.955, 0, 0.08, 0.025, nickel, steel)
      contact(q, x, 0, 0, 0.664, 0.664)
    }
  }
  const rail = b.at(queues[0])
  for (const x of [-1.293, -0.5, 0.5, 1.293]) {
    const face = x < 0 ? prints[x < -1 ? 1 : 0] : stationery[x < 1 ? 2 : 1]
    rail.block(x, 0.818, 0.088, 0.722, 1.002, 0.046, nickel, steel)
    rail.stamp(face, x, 0.818, 0.115, 0.684, 0.951)
    for (const d of [-1, 1]) rail.block(x + d * 0.286, 0.166, 0.069, 0.041, 0.326, 0.072, nickel, steel)
  }
}

function menu(jp: string, sub: string, item: 'popcorn' | 'combo' | 'drink' | 'dog') {
  return print(360, 232, (c, w, h) => {
    const rng = random(81)
    const bg = c.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, item === 'combo' ? '#edb6c2' : '#fff4d5')
    bg.addColorStop(1, item === 'drink' ? '#8ae4dd' : '#ffdaaf')
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    const circle = (x: number, y: number, r: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, pi * 2)
      c.fill()
    }
    if (item === 'dog') {
      c.lineCap = 'round'
      for (const [k, color] of ['#d88130', '#ffcc68', '#a63512'].entries()) {
        c.lineWidth = [62, 52, 26][k]
        c.strokeStyle = color
        c.beginPath()
        c.moveTo(77 - k * 7, 129 - k * 9)
        c.lineTo(285 + k * 7, 69 - k * 9)
        c.stroke()
      }
      c.lineWidth = 6
      c.strokeStyle = '#ffdd34'
      c.beginPath()
      for (let j = 0; j < 22; j++) c.lineTo(80 + j * 9, 107 - 2.2 * j + (j % 2 ? 8 : -8))
      c.stroke()
    } else {
      if (item !== 'popcorn') {
        const x = item === 'combo' ? 93 : 180
        c.fillStyle = item === 'combo' ? '#693223' : '#ee7924'
        c.beginPath()
        c.moveTo(x - 47, 33)
        c.lineTo(x + 47, 33)
        c.lineTo(x + 32, 151)
        c.lineTo(x - 32, 151)
        c.fill()
        for (let j = 0; j < 17; j++) circle(x + rng() * 59 - 29, 32 + rng() * 84, 11, '#fff3da60')
        c.fillStyle = '#ffffff'
        c.fillRect(x - 49, 28, 98, 9)
        c.fillRect(x + 18, 6, 8, 26)
      }
      if (item !== 'drink') {
        const x = item === 'combo' ? 227 : 180
        for (let j = 0; j < 95; j++) {
          const t = rng() * 2 - 1
          circle(x + 66 * t, 62 - 45 * rng() * (1 - t * t), 10, ['#cc7320', '#efa936', '#fff6c6'][j % 3])
        }
        c.fillStyle = '#7c4c91'
        c.beginPath()
        c.moveTo(x - 76, 63)
        c.lineTo(x + 76, 63)
        c.lineTo(x + 57, 151)
        c.lineTo(x - 57, 151)
        c.fill()
        c.fillStyle = '#fffaf3'
        c.fillRect(x - 75, 65, 150, 6)
        label(c, 'CINEMA', x, 110, 24, '#fffaf3', 800, 'center')
      }
    }
    label(c, jp, 180, 181, 29, '#392235', 800, 'center', 334)
    label(c, sub, 180, 212, 17, '#63344d', 600, 'center', 321)
  })
}

const menus = [
  menu('ポップコーン', '塩  /  キャラメル  /  ハーフ＆ハーフ', 'popcorn'),
  menu('スタンダードコンボ', 'ポップコーン ＋ ドリンクバー', 'combo'),
  menu('ドリンクバー', 'HOT  /  ICE', 'drink'),
  menu('ホットドッグ', 'HOT DOG', 'dog'),
]

function drinks(b: Shop) {
  const plaster = archPlasterMat()
  const p = b.at(drinkBar)
  p.block(0, 1.786, -0.709, drinkBar.w, 3.57, 0.23, 0x855b45, plaster)
  p.block(0, 0.444, 0, drinkBar.w, 0.88, 1.394, champagne, steel)
  p.block(0, 0.902, 0, drinkBar.w, 0.073, 1.659, ivory, glaze)
  p.block(0, 2.868, -0.07, drinkBar.w, 0.893, 1.409, 0x452f37, plaster)
  p.stamp(plaque('ドリンクバー', 'DRINK BAR', '', '#ffefb4'), 0, 2.87, 0.643, 3.24, 0.72)
  const flavors = ['オレンジ', 'コーラ', 'ウーロン茶', 'メロン'].map((name, i) =>
    plaque(name, '', ['#d97a11', '#a12130', '#6c5b45', '#2c8251'][i], '#fff9ed', 110, 42),
  )
  for (let k = -2; k <= 2; k++) {
    const x = k * 1.436
    p.block(x, 1.477, -0.158, 1.222, 1.068, 0.664, coal, glaze)
    p.soft(x, 1.848, 0.054, 1.278, 0.606, 1.065, nickel, steel)
    p.block(x, 0.962, 0.292, 1.204, 0.061, 0.823, coal)
    for (let i = -2; i <= 2; i++) p.block(x, 0.998, 0.431 + i * 0.098, 1.16, 0.019, 0.028, nickel, steel)
    for (let j = 0; j < 4; j++) {
      const u = x + 0.28 * (j - 1.5)
      p.stamp(flavors[j], u, 1.916, 0.591, 0.256, 0.108)
      p.round(u, 1.511, 0.43, 0.092, 0.119, coal)
      p.block(u, 1.309, 0.293, 0.06, 0.359, 0.035, nickel, steel, 0, -0.166)
      p.block(u, 1.72, 0.592, 0.074, 0.028, 0.024, 0xf0b466, glow)
    }
    p.block(x, 0.441, 0.701, 1.386, 0.791, 0.022, 0xbda892, steel)
    p.block(x + 0.54, 0.662, 0.742, 0.027, 0.247, 0.041, coal, steel)
    if (k % 2) p.block(x + 0.14, 1.106, 0.454, 0.124, 0.206, 0.124, ivory, solid, 0, 0, 0, tub)
  }
}

function concessions(b: Shop) {
  const p = counter(b, snacks, '売店', 'FOOD & DRINK')
  const rng = random(1305)
  for (let j = -3; j <= 3; j++) {
    const pitch = (snacks.w - 0.45) / 7
    const x = j * pitch
    p.block(x, 2.762, 1.029, pitch - 0.004, 1.053, 0.176, coal, steel)
    p.stamp(menus[(j + 4) % 4], x, 2.762, 1.125, pitch - 0.066, 0.984)
    p.block(x, 3.331, 1.03, 0.066, 0.159, 0.07, nickel, steel)
  }
  const order = b.at(ordering)
  const plaster = archPlasterMat()
  order.block(0, 0.109, 0, ordering.w, 0.221, ordering.d, nickel, steel)
  order.block(0, 1.175, -0.23, 3.427, 1.946, 0.357, ivory, plaster)
  order.block(0, 2.295, -0.146, 3.429, 0.394, 0.524, 0x58405b, plaster)
  order.stamp(plaque('セルフ注文機', 'SELF ORDER', '', '#fff2d7', 346, 83), 0, 2.297, 0.122, 1.674, 0.375)
  for (let j = -1; j <= 1; j++) {
    const x = j * 1.036
    order.block(x, 0.602, 0.114, 0.804, 0.786, 0.479, ivory, glaze)
    kiosk(order, x, -0.053, menus[j + 1], false)
    order.block(x, 0.813, 0.366, 0.342, 0.085, 0.048, coal, glaze)
    order.block(x, 0.787, 0.401, 0.097, 0.08, 0.013, ivory)
    order.stamp(menus[j + 1], x, 1.845, -0.038, 0.62, 0.391)
  }
  const corn = (x: number, y: number, z: number, d: number, caramel: boolean) => {
    const color = caramel ? (rng() > 0.41 ? 0xe8aa50 : 0xbf7028) : rng() > 0.41 ? 0xfff2bc : 0xf7cb78
    p.block(x, y, z, d, d * 0.86, d * 0.9, color, solid, 2 * pi * rng(), rng(), 0, grain)
  }
  const wrap = [...'CINEMA'].map((letter) => plaque(letter, '', '', '#fff9f1', 32, 44))
  for (const s of [-1, 1]) {
    // Warmers: glass cabinet, kettle, lamp, corn bin and service door.
    const x = 2.45 * s
    p.block(x, 1.541, -1.157, 1.704, 1.026, 0.792, 0xe3f6ef, windowGlass)
    for (const d of [-1, 1]) {
      p.block(x + 0.831 * d, 1.535, -0.766, 0.05, 1.04, 0.053, nickel, steel)
      p.block(x + 0.063 * d, 1.463, -0.744, 0.026, 0.278, 0.033, nickel, steel)
    }
    p.block(x, 1.046, -1.157, 1.73, 0.131, 0.837, nickel, steel)
    p.block(x, 1.997, -1.157, 1.73, 0.16, 0.838, 0x9d3230, glaze)
    p.block(x, 1.892, -1.037, 1.57, 0.047, 0.207, 0xffcf78, glow)
    p.round(x, 1.778, -1.187, 0.391, 0.263, 0xa9a9a0, steel)
    p.block(x, 1.189, -1.144, 1.588, 0.16, 0.629, s < 0 ? 0xe2a750 : 0xffe8a5)
    for (let j = 0; j < 92; j++)
      corn(x + rng() * 1.485 - 0.742, 1.263 + 0.087 * rng(), -1.46 + 0.614 * rng(), 0.119, s < 0)
    for (let k = 0; k < 3; k++) {
      const u = s * (1.443 + k * 0.368)
      p.block(u, 1.158, 1.414, 0.295, 0.259, 0.295, purple, solid, 0, 0, 0, tub)
      p.round(u, 1.286, 1.414, 0.303, 0.012, ivory)
      // Follow the taper and curvature of each paper tub.
      for (const [i, letter] of wrap.entries()) {
        const a = (i - 2.5) * 0.193
        p.stamp(letter, u + 0.133 * Math.sin(a), 1.162, 1.414 + 0.133 * Math.cos(a), 0.024, 0.052, a, 0.125)
      }
      for (let j = 0; j < 38; j++) {
        const r = 0.128 * Math.sqrt(rng()),
          a = rng() * pi * 2
        corn(u + Math.sin(a) * r, 1.345 - r * 0.37 + 0.021 * rng(), 1.414 + r * Math.cos(a), 0.048, s < 0)
      }
    }
    for (let j = 0; j < 6; j++) {
      const u = s * (3.512 + (j % 3) * 0.274)
      const z = j < 3 ? -1.062 : -1.336
      p.block(u, 1.228, z, 0.211, 0.482, 0.211, purple, solid, 0, 0, 0, tub)
      for (let k = 0; k < 8; k++) p.round(u, 1.246 + k * 0.032, z, 0.218, 0.011, ivory)
    }
    terminal(p, 3.88 * s, 1.032, 1.43, till)
  }
  p.block(0, 1.361, -1.189, 2.354, 0.776, 0.724, nickel, steel)
  p.block(0, 1.339, -0.811, 2.162, 0.548, 0.041, coal, glaze)
  for (let j = 0; j < 8; j++) {
    const u = 0.226 * (j - 3.5)
    p.block(u, 1.342, -0.77, 0.181, 0.429, 0.036, j % 3 ? 0xd9ba78 : 0xf5a156, glaze)
    p.block(u, 1.68, -0.809, 0.082, 0.022, 0.042, 0x60cb84, glow)
  }
  p.block(0, 1.182, 1.485, 0.784, 0.309, 0.142, 0x63364b)
  p.stamp(plaque('お渡し口', 'PICK UP', '', '#fff5d9', 196, 78), 0, 1.182, 1.561, 0.716, 0.281)
  drinks(b)
}

function shop(b: Shop) {
  const p = counter(b, goods, 'グッズ', 'CINEMA STORE')
  terminal(p, -1.38, 1.032, 1.37, till)
  const blankets = plaque('ブランケット', 'BLANKET', '#473e53', '#ffe5c9', 203, 94)
  const ink = [0x244252, 0xa23739, 0x64457d]
  const rng = random(534)
  const stock = (p: Shop, count: number, y: number, z: number, row: number) => {
    const w = count * 0.328
    p.block(0, y - 0.021, z, w, 0.042, 0.36, ivory)
    p.block(0, y + 0.025, z + 0.158, w, 0.078, 0.027, champagne, steel)
    for (let j = 0; j < count; j++) {
      const slot = j - (count - 1) / 2,
        x = slot * 0.328
      const i = Math.floor(rng() * 3),
        kind = (Math.floor(Math.abs(slot) / 2) + row) % 4
      if (kind === 0) {
        for (let k = 0; k < 5; k++) {
          const h = 0.243 + rng() * 0.112,
            u = x + (k - 2) * 0.055
          p.block(u, y + h / 2, z, 0.052, h, 0.193, k % 2 ? ink[i] : ivory)
          p.block(u, y + h - 0.049, z + 0.097, 0.04, 0.018, 0.005, k % 2 ? ivory : ink[i])
        }
      } else {
        const h = kind === 1 ? 0.242 : 0.348
        p.block(x, y + h / 2, z, 0.264, h, 0.193, ink[i])
        p.stamp(kind === 3 ? prints[i] : stationery[i], x, y + h / 2, z + 0.1, 0.252, h - 0.009)
        if (kind === 1) p.block(x, y + h, z, 0.272, 0.028, 0.205, champagne)
      }
    }
  }
  for (let j = 0; j < 5; j++) stock(p, 31, 1.055 + j * 0.452, -1.246, j)
  for (const f of shelves) {
    const rack = b.at(f)
    const w = f.w - 0.091
    rack.block(0, 0.081, 0, w, 0.162, 0.788, coal)
    rack.block(0, 0.791, 0, w, 1.369, 0.07, champagne)
    rack.block(0, 1.487, 0, w, 0.071, f.d, ivory)
    for (const s of [-1, 1]) {
      rack.block((s * w) / 2, 0.827, 0, 0.068, 1.344, f.d, ivory)
      const face = rack.at({ x: 0, z: 0, yaw: s < 0 ? pi : 0 })
      for (let j = 0; j < 3; j++) stock(face, f.w > 3.5 ? 11 : 9, 0.203 + j * 0.429, 0.223, j)
    }
  }
  for (const x of [-4.67, -3.75, 1.45, 2.37, 3.29, 4.21]) {
    for (let j = 0; j < 3; j++) {
      p.soft(x, 1.097 + j * 0.139, 1.294, 0.814, 0.138, 0.549, j % 2 ? 0xecdfa7 : purple)
      p.stamp(blankets, x, 1.097 + j * 0.139, 1.575, 0.283, 0.127)
    }
  }
}

function ticketControl(b: Shop) {
  const p = b.at(admission)
  const strip = print(1320, 88, (c, w, h) => {
    c.fillStyle = '#966b5b'
    c.fillRect(0, 0, w, h)
    for (const s of [-1, 1]) {
      const x = s < 0 ? 44 : w - 44
      c.fillStyle = '#fff7ef'
      c.beginPath()
      c.arc(x, 44, 32, 0, 2 * pi)
      c.fill()
      c.strokeStyle = '#bf4034'
      c.lineWidth = 7
      c.beginPath()
      c.moveTo(x - 18 * s, 44)
      c.lineTo(x + 18 * s, 44)
      c.moveTo(x - 2 * s, 24)
      c.lineTo(x + 18 * s, 44)
      c.lineTo(x - 2 * s, 64)
      c.stroke()
      label(c, 'スクリーン', x - 140 * s, 46, 36, '#fffaf4', 700, 'center')
    }
    for (let k = 0; k < 12; k++) {
      const x = 319 + k * 61 + (k < 4 ? 0 : 15)
      c.fillStyle = '#fffaf2'
      c.beginPath()
      c.arc(x, 44, 26, 0, 2 * pi)
      c.fill()
      label(c, String(k + 1), x, 46, 33, '#463732', 800, 'center', 44)
    }
  })
  p.block(0, 2.45, -1.727, 11.59, 4.63, 0.13, ivory)
  for (let j = 1; j < 15; j++) p.block(0, j * 0.316, -1.655, 11.57, 0.017, 0.013, champagne)
  p.stamp(strip, 0, 2.97, -1.639, 10.94, 0.722)
  p.block(0, 3.962, 1.12, 11.58, 1.637, 1.26, ivory)
  p.stamp(plaque('入場口', 'TICKET HOLDERS ONLY', '', '#713852', 566, 150), 0, 3.77, 1.764, 4.1, 1.06)
  p.block(0, 3.13, 1.558, 11.29, 0.027, 0.097, warm, glow)
  p.block(0, 0.53, 1.36, 2.05, 1.06, 0.816, champagne, steel)
  p.block(0, 1.066, 1.36, 2.116, 0.064, 0.861, ivory, glaze)
  p.stamp(
    plaque('チケット確認', 'TICKET CHECK', '#733f56', '#fff7df', 293, 109),
    0,
    0.667,
    1.773,
    1.24,
    0.447,
  )
  for (const s of [-1, 1]) {
    const x = s * 3.49
    p.block(x, 1.253, -1.58, 2.985, 2.506, 0.139, 0x694738, steel)
    for (const d of [-1, 1]) {
      p.block(x + 0.715 * d, 1.211, -1.483, 1.405, 2.421, 0.116, 0x783b3e)
      p.block(x + 0.772 * d, 1.636, -1.421, 0.246, 0.75, 0.035, 0x29232b, glaze)
      p.block(x + 0.142 * d, 1.066, -1.359, 0.05, 0.523, 0.119, nickel, steel)
    }
    p.block(s * 3.289, 0.551, 1.425, 4.511, 0.977, 0.042, 0xabdeea, windowGlass)
    p.block(s * 3.289, 0.866, 1.425, 4.5, 0.086, 0.054, red)
    for (let j = 0; j < 4; j++) {
      const u = s * (1.14 + 1.454 * j)
      p.block(u, 0.544, 1.41, 0.212, 1.076, 0.679, nickel, steel)
      p.soft(u, 1.09, 1.408, 0.23, 0.078, 0.695, coal, glaze)
      p.block(u, 1.128, 1.553, 0.14, 0.012, 0.194, 0x94dbcf, glow)
      p.block(u, 1.013, 1.755, 0.153, 0.023, 0.015, 0xf7d46b, glow)
    }
    p.block(s * 5.667, 1.59, 1.067, 0.242, 3.18, 1.267, ivory, archPlasterMat())
    terminal(p, s * 0.61, 1.104, 1.34, till)
  }

  const lobby = b.at(lifts)
  const liftPlaster = archPlasterMat()
  // Split backing limestone mass cleanly around the center interactive car (x ∈ [-1.05, 1.05], y ∈ [0, 2.50]).
  const flankW = lifts.w / 2 - 1.05
  for (const s of [-1, 1]) {
    lobby.block(s * (1.05 + flankW / 2), 2.396, -0.132, flankW, 4.79, 0.958, 0xd7cbb6, liftPlaster)
  }
  lobby.block(0, 3.645, -0.132, 2.1, 2.29, 0.958, 0xd7cbb6, liftPlaster)
  const level = plaque('11F', '', '#30282c', '#ffbd65', 96, 44)
  const liftSign = plaque('中央エレベーター', 'CENTRAL ELEVATORS', '', '#46393f', 477, 112)
  lobby.stamp(liftSign, 0, 3.584, 0.36, 3.442, 0.804)
  for (const x of [-3.36, 0, 3.36]) {
    if (x !== 0) {
      lobby.block(x, 1.46, 0.407, 2.37, 2.92, 0.149, nickel, steel)
      lobby.block(x, 1.261, 0.492, 2.126, 2.521, 0.048, coal)
      for (const d of [-1, 1]) lobby.block(x + d * 0.512, 1.238, 0.536, 1.009, 2.474, 0.05, 0xb3a8a0, steel)
      lobby.stamp(level, x, 2.732, 0.492, 0.456, 0.188)
    } else {
      for (const d of [-1, 1]) lobby.block(d * 1.11, 1.26, 0.407, 0.15, 2.52, 0.149, nickel, steel)
      lobby.block(0, 2.72, 0.407, 2.37, 0.4, 0.149, nickel, steel)
    }
    lobby.block(x + 1.401, 1.201, 0.394, 0.181, 0.47, 0.096, nickel, steel)
    lobby.block(x + 1.401, 1.194, 0.447, 0.119, 0.12, 0.023, coal, glaze)
  }
}

function lounge(b: Shop) {
  const screen = b.screen(768, 432, 8, (c, i) => skyline(c, 768, 432, i))
  const p = b.at({ x: 16.8, z: -11.84, yaw: -side })
  p.block(0, 2.257, 0.065, 5.952, 3.4, 0.129, 0x665248, steel)
  p.wall(0, 2.257, 0.136, 5.763, 3.242, 0, screen)
  const seatPlaster = archPlasterMat()
  for (const f of seats) {
    const s = b.at(f)
    contact(s, 0, 0, 0, f.w * 1.46, f.w * 1.46)
    s.round(0, 0.093, 0, f.w - 0.128, 0.183, champagne, steel)
    s.round(0, 0.257, 0, f.w, 0.281, ivory, seatPlaster)
    s.round(0, 0.412, 0, f.w - 0.004, 0.046, 0xf2dfbf, seatPlaster)
    s.round(0, 0.448, 0, f.w - 0.032, 0.046, ivory, seatPlaster)
  }
}

export function cinemaHall(scene: T.Scene) {
  const hall = new T.Group()
  hall.name = 'cinema'
  hall.position.set(cinemaSite.x, 45, cinemaSite.z)
  hall.rotation.y = cinemaSite.yaw
  scene.add(hall)
  const b = new Shop(hall)
  architecture(b)
  boxOffice(b)
  concessions(b)
  shop(b)
  ticketControl(b)
  lounge(b)
  const detail = b.compile()
  const [x, z] = [cinemaSite.x, cinemaSite.z + 14.7]
  return (time: number, p: Pos) => {
    const distance = Math.hypot(p.x - x, p.z - z)
    hall.visible = p.y >= 38 && distance < 120
    detail.visible = hall.visible && distance < 49
    if (detail.visible) for (const tick of b.ticks) tick(time)
  }
}
