import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  label,
  railing,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { signMaterial, umedaFaceMaterial, umedaHangingSign, type SignThemeId } from '../../signage/index.ts'
import type { Point } from '../../../../core/world.ts'
import { curtainWall, glazedStrip, wallRuns } from '../interiors/office.ts'
import { jpFootprint, kittePockets, kitteTree } from './westLayout.ts'

const stone = 0xdbd8cc,
  bronze = 0x50433d,
  white = 0xf2eee1
const plate = (name: string, sub: string, w: number, h: number, theme: SignThemeId = 'kitte') =>
  umedaFaceMaterial({ jp: name, en: sub || undefined, align: 'center' }, w, h, theme, `KITTE ${name}`)

// The lower volume wraps the old postal site. The wider office floors
// change to a glazed hotel crown above the tall mechanical belt.
export function jpTower(g: T.Group) {
  const b = new Batch(g)
  const office = glazedStrip(75, 0x293849, false, 19),
    hotel = glazedStrip(127, 0x182c3c, true, 10)
  const podium = glazedStrip(834, 0x454446, false, 1, 12)
  const block: Point[] = [
    [-298, 55],
    [-212, 55],
    [-201, 65],
    [-201, 103],
    [-211, 113],
    [-298, 113],
    [-308, 102],
    [-308, 67],
  ]
  const crown: Point[] = [
    [-295, 57],
    [-211, 57],
    [-202, 66],
    [-202, 102],
    [-211, 111],
    [-295, 111],
    [-305, 100],
    [-305, 67],
  ]
  curtainWall(b, block, 42.4, 132.3, 19, office, 0x31465b)
  curtainWall(b, crown, 136.4, 184.4, 10, hotel, 0x2f4155)
  for (const [shape, y, h] of [
    [block, 134.26, 4.36],
    [crown, 186, 3.8],
  ] as const) {
    wallRuns(shape, (x, z, r, l) => {
      b.block(x, y, z, l + 0.1, h, 0.24, 0x1e2a35, steel, r)
      for (let j = -6; j <= 6; j++) b.block(x, y + j * 0.27, z, l, 0.067, 0.35, 0x536372, steel, r)
      b.block(x, y + 1.8, z, l, 0.069, 0.38, 0xffe8af, glow, r)
    })
  }
  b.block(-253, 186.9, 84, 82, 2.2, 45, 0x57616c)
  // Silver vertical screens and horizontal cuts around KITTE and the
  // theatre. Leave the accessible levels to the open storefront geometry.
  wallRuns(jpFootprint, (x, z, angle, len) => {
    const u = Math.cos(angle),
      v = Math.sin(angle)
    b.block(x, 30.17, z, len, 24.53, 0.56, 0x7c848b, steel, angle)
    for (let j = 0; j < 4; j++) {
      const h = 19.87 + 6.04 * j,
        n = Math.ceil(len / 28)
      for (let k = 0; k < n; k++) {
        const t = len * ((k + 0.5) / n - 0.5)
        b.wall(x + u * t + v * 0.342, h + 0.61, z - v * t + u * 0.342, len / n, 4.62, angle, podium)
      }
      b.block(x, h + 2.76, z, len, 0.92, 1.04, stone, steel, angle)
      b.block(x, h + 2.26, z, len, 0.107, 1.08, warm, glow, angle)
    }
    const n = Math.ceil(len / 0.91)
    for (let i = 0; i < n; i++) {
      const t = len * (i / n - 0.5)
      b.block(
        x + u * t + v * 0.56,
        30,
        z - v * t + u * 0.56,
        i % 4 ? 0.131 : 0.23,
        24.62,
        0.47,
        0xd6d3c8,
        steel,
        angle,
      )
    }
    for (const y of [5.72, 11.71, 17.65]) {
      b.block(x, y, z, len + 0.168, 0.72, 0.69, white, steel, angle)
      b.block(x, y - 0.35, z, len, 0.068, 0.72, warm, glow, angle)
    }
  })
  for (const z of [54.81, 113.17])
    for (const x of [-288, -255, -220]) {
      b.block(x, 87.2, z, 0.25, 89.5, 0.6, 0x637581, steel)
      b.block(x, 160.5, z, 0.22, 47.61, 0.72, 0xb7bbc0, steel)
    }
  b.wall(-200.82, 129.93, 84, 22.8, 3.8, Math.PI / 2, plate('JP TOWER OSAKA', '', 22.8, 3.8, 'sky'))
  // A deep canopy over the doorway opposite JR West Gate.
  b.block(-216, 5.73, 50.12, 25.8, 0.59, 4.68, 0xb4b7b7, steel)
  b.block(-216, 5.41, 48.07, 25.7, 0.095, 0.47, warm, glow)
  for (const [lo, hi] of kittePockets) {
    const n = Math.round((hi - lo) / 2.42)
    for (let j = 0; j <= n; j++) {
      const x = lo + ((hi - lo) * j) / n
      b.block(x, 2.653, 51.13, 0.094, 5.306, 0.12, bronze, steel)
      if (j === n) break
      const w = (hi - lo) / n
      b.block(x + w / 2, 2.66, 51.13, w - 0.055, 5.29, 0.063, 0x91bac7, glass)
      for (const y of [0.09, 1.27, 4.01]) b.block(x + w / 2, y, 51.13, w, 0.11, 0.124, steelGray, steel)
    }
  }
  b.block(-216, 4.09, 51, 10, 0.206, 0.51, bronze, steel)
  b.block(-216, 4.66, 51.13, 4.96, 1.21, 0.066, 0x91bac7, glass)
  b.wall(-216, 4.64, 50.18, 8.21, 1.24, Math.PI, plate('ＫＩＴＴＥ 大阪', '', 8.21, 1.24, 'kitte'))
  b.wall(-179.56, 12.54, 78, 13.1, 2.7, Math.PI / 2, plate('ＫＩＴＴＥ', 'OSAKA', 13.1, 2.7, 'kitte'))
  b.finish()
}

function historicCube(g: T.Group) {
  const old = new T.Group()
  old.name = 'Central Post Office'
  g.add(old)
  const b = new Batch(old),
    rng = random(1924)
  const tile = canvas(1024, 1024, (c) => {
    c.fillStyle = '#89827b'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 32; i++)
      for (let j = -1; j < 16; j++) {
        const v = Math.round(139 + rng() * 48)
        c.fillStyle = 'rgb(' + v + ',' + (v - 7) + ',' + (v - 15) + ')'
        c.fillRect(j * 64 + (i % 2) * 32, i * 32, 62, 30)
        c.fillStyle = '#f6eef032'
        c.fillRect(j * 64 + (i % 2) * 32, i * 32, 62, 2)
      }
  })
  const cladding = new T.MeshStandardMaterial({ map: tile, color: 0xc5c0b9, roughness: 0.65 })
  const inside = glazedStrip(334, 0x382c27, true, 1, 3)
  b.block(-216, 9, 92.51, 17.94, 18, 14.92, 0x564c43)
  for (let j = 0; j < 4; j++) {
    const y = 2.24 + j * 4.48
    for (let i = 0; i < 4; i++)
      for (const d of [-1, 1]) b.wall(-222.75 + i * 4.5, y + d * 1.97, 81.99, 4.5, 0.61, Math.PI, cladding)
    b.block(-216, y + 2.09, 83.48, 17.96, 0.21, 3.23, 0x74644e)
    b.block(-216, y + 2.05, 81.94, 18.08, 0.29, 0.64, 0x968d83)
    b.block(-216, y - 2.06, 81.91, 18.03, 0.19, 0.65, 0x797269, steel)
    for (const x of [-221.92, -216, -210.08]) {
      const tall = j === 0 ? 3.9 : 3.48
      const Y = j === 0 ? 2.14 : y
      b.wall(x, Y, 84.91, 5.98, tall, Math.PI, inside)
      for (const side of [-1, 1]) {
        b.pipe(x + side * 1.09, Y + 1.87, 83.4, x + side * 1.09, Y + 0.92, 83.4, 0.027, bronze)
        b.dot(x + side * 1.09, Y + 0.82, 83.4, 0.29, 0.31, 0.29, 0xffefc9, glow)
        b.block(x + side * 1.09, Y - 0.83, 83.98, 1.43, 0.085, 0.83, 0xbd8760)
        for (const k of [-1, 1])
          b.block(x + side * 1.09 + k * 0.36, Y - 1.16, 83.98, 0.075, 0.68, 0.075, bronze)
      }
      b.block(x, Y + 1.02, 84.72, 4.46, 0.078, 0.42, 0xffe5b3, glow)
      b.block(x, Y, 81.831, 4.88, tall, 0.059, 0xb0aba0, glass)
      for (let d = -2; d <= 2; d++) b.block(x + d * 1.185, Y, 81.76, 0.077, tall, 0.13, 0x26211e, steel)
      for (const h of [-1.63, -0.63, 0.78, 1.63]) b.block(x, Y + h, 81.76, 4.94, 0.074, 0.18, 0x302c27, steel)
      b.block(x, Y + 1.78, 81.71, 5, 0.16, 0.44, 0x655e53)
      if (j === 0) {
        b.block(x, 0.126, 81.68, 4.72, 0.23, 0.36, 0xb3a89a, steel)
        for (const f of [-1, 1]) b.block(x + f * 0.14, 1.23, 81.59, 0.056, 0.58, 0.068, 0xc5b390, steel)
      }
    }
  }
  for (let i = 0; i <= 3; i++) {
    const x = -224.74 + i * 5.82
    b.block(x, 9, 81.78, 0.72, 17.99, 0.79, 0x837f79)
    for (let j = 0; j < 4; j++) b.wall(x, 2.28 + j * 4.44, 81.37, 0.68, 4.44, Math.PI, cladding)
  }
  for (const sign of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const x = -216 + 9 * sign,
        z = 84.25 + j * 4.5
      for (let k = 0; k < 4; k++) {
        b.wall(x, 2.25 + k * 4.5, z, 4.5, 4.5, (sign * Math.PI) / 2, cladding)
        b.wall(x + sign * 0.045, 2.34 + k * 4.5, z, 3.9, 3.6, (sign * Math.PI) / 2, inside)
        for (let n = -1; n <= 1; n++)
          b.block(x + sign * 0.087, 2.34 + k * 4.5, z + n, 0.095, 3.69, 0.054, bronze, steel)
      }
    }
  b.finish()
}

function information(b: Batch) {
  const x = -227.5,
    z = 68
  b.block(x, 0.54, z, 4.14, 1.06, 11.51, 0xede7d9)
  b.block(x, 1.105, z, 4.28, 0.099, 11.66, 0xe6e0d6, steel)
  b.block(x, 0.996, z, 4.24, 0.044, 11.6, 0xffe8c9, glow)
  b.wall(x + 2.081, 0.56, z, 3.14, 0.558, Math.PI / 2, plate('KITTE OSAKA', '', 3.14, 0.558, 'kitte'))
  b.wall(
    x,
    0.56,
    z - 5.77,
    2.39,
    0.58,
    Math.PI,
    umedaFaceMaterial({ jp: 'ご案内', en: 'Information', icons: ['info'] }, 2.39, 0.58, 'kitte', 'KITTE info'),
  )
  for (const s of [-1, 1]) {
    b.block(x + 0.38, 1.41, z + s * 3.19, 0.13, 0.47, 0.73, dark, steel)
    b.block(x + 0.44, 1.41, z + s * 3.19, 0.03, 0.41, 0.64, 0x6da8b7, glow)
    b.block(x + 0.87, 1.206, z + s * 3.19, 0.31, 0.04, 0.57, 0x4d5053)
  }
  // Original cord sculpture inspired by KITTE's mizuhiki motif.
  for (let k = 0; k < 7; k++) {
    const samples = []
    for (let j = 0; j <= 80; j++) {
      const a = (j * Math.PI) / 40
      samples.push(
        new T.Vector3(
          x + 0.57 * Math.cos(3 * a) + k * 0.088 - 0.42,
          4.06 + 2.65 * Math.sin(a) + 0.09 * k * Math.cos(a),
          z + 1.59 * Math.sin(2 * a) + 0.113 * k * Math.cos(2 * a),
        ),
      )
    }
    const curve = new T.CatmullRomCurve3(samples)
    b.block(
      0,
      0,
      0,
      1,
      1,
      1,
      [0xb22628, 0xc94034, 0xeca838, 0xe4bf6d, 0x2b847a, 0x276975, 0xd1a358][k],
      steel,
      0,
      0,
      0,
      new T.TubeGeometry(curve, 102, 0.064, 6, false),
    )
  }
  contact(b, x, 0, z, 6.21, 13.1)
}
function signing(b: Batch) {
  const postWide = plate('大阪中央郵便局', 'OSAKA CENTRAL POST OFFICE', 9.64, 1.34, 'alert')
  const postSide = plate('大阪中央郵便局', 'OSAKA CENTRAL POST OFFICE', 6.63, 1.31, 'alert')
  const bank = plate('ゆうちょ銀行 大阪支店', 'JAPAN POST BANK', 9.64, 1.34, 'jrGreen')
  b.block(-252, 2.3, 105, 36.8, 4.62, 22.65, 0xb2a89a)
  for (const s of [-1, 1]) {
    b.wall(-252, 3.32, 105 + 11.375 * s, 9.64, 1.34, s < 0 ? Math.PI : 0, s < 0 ? postWide : bank)
    b.block(-252, 4.24, 105 + s * 11.38, 37, 0.67, 0.17, s < 0 ? 0xb13a2d : 0x185e38)
    for (let j = -9; j <= 9; j++) {
      const x = -252 + 1.84 * j
      b.block(x, 1.43, 105 + 11.37 * s, 1.83, 2.76, 0.07, 0x64574f, steel)
      b.block(x, 1.45, 105 + 11.42 * s, 1.72, 2.64, 0.035, 0xe4d2bc, glass)
      b.block(x, 1.25, 105 + 11.47 * s, 1.8, 0.104, 0.042, s < 0 ? 0xb13a2d : 0x185e38)
      b.block(x + 0.893, 1.54, 105 + 11.51 * s, 0.08, 3, 0.155, steelGray, steel)
    }
  }
  b.wall(-233.535, 2.86, 106, 6.63, 1.31, Math.PI / 2, postSide)
  for (let j = 0; j < 4; j++) {
    const z = 104 + j * 2.3
    b.block(-233.528, 1.11, z, 0.25, 2.16, 1.73, 0x44734a)
    b.block(-233.41, 1.16, z, 0.13, 0.76, 1.31, 0x293236)
    b.block(-233.33, 1.21, z, 0.06, 0.48, 1.12, 0x9ebaca, glow)
  }
  b.wall(
    -216,
    3.88,
    52.32,
    5.2,
    0.93,
    0,
    umedaFaceMaterial(
      { jp: 'JR大阪駅 西口', en: 'JR Osaka Station / West Gate', badges: ['JR'] },
      5.2,
      0.93,
      'jrDark',
      'KITTE to JR West Gate',
    ),
  )
  umedaHangingSign(b, {
    x: -230.45,
    y: 3.64,
    z: 111,
    w: 4.43,
    h: 0.78,
    rot: 0,
    ceilingY: 5.65,
    theme: 'kitte',
    front: { jp: 'ガーデンアベニュー', en: 'Garden Avenue', floor: 'B1F', arrow: 'right' },
    name: 'KITTE to Garden Avenue',
  })
}
function retailBox(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  shops: string[],
  normal: number,
) {
  const face = (normal * Math.PI) / 2
  const len = normal % 2 === 0 ? w : d
  const dx = Math.sin(face),
    dz = Math.cos(face)
  const X = x + (dx * w) / 2,
    Z = z + (dz * d) / 2
  const pitch = len / shops.length
  b.block(x, y + 2.83, z, w - 0.06, 5.65, d - 0.06, 0x988672)
  for (const [i, name] of shops.entries()) {
    const offset = (i + 0.5) * pitch - len / 2
    const u = X + dz * offset,
      v = Z - dx * offset
    const darkWood = i % 2 === 1 ? 0x73513e : 0x413331
    b.block(u, y + 2.02, v, pitch - 0.051, 3.98, 0.107, darkWood, steel, face)
    const signW = Math.min(5.04, pitch * 0.86)
    b.wall(
      u + dx * 0.143,
      y + 4.22,
      v + dz * 0.143,
      signW,
      0.93,
      face,
      plate(name, '', signW, 0.93, 'hankyuDept'),
    )
    b.block(u + dx * 0.217, y + 3.8, v + dz * 0.217, pitch - 0.065, 0.061, 0.58, warm, glow, face)
    for (let j = 0; j < 3; j++) {
      const a = ((j - 1) * pitch) / 3.1
      const p = u + dz * a,
        q = v - dx * a
      b.block(p + dx * 0.155, y + 1.95, q + dz * 0.155, pitch * 0.303, 3.71, 0.048, 0xa89b88, glass, face)
      for (const h of [1, 1.55, 2.1]) {
        b.block(p + dx * 0.087, y + h, q + dz * 0.087, pitch * 0.296, 0.067, 0.21, 0xcfac7f, solid, face)
        for (let n = 0; n < 6; n++) {
          const k = (n - 2.5) * pitch * 0.042
          b.block(
            p + dx * 0.113 + dz * k,
            y + h + 0.19,
            q + dz * 0.113 - dx * k,
            0.154,
            0.314,
            0.145,
            [0xa3442c, 0xe7d3af, 0x97734d, 0xb99f8a, 0xffe4bf, 0x706549][(n + i + j) % 6],
            solid,
            face,
          )
        }
      }
    }
  }
}
export function kitte(g: T.Group) {
  const b = new Batch(g)
  historicCube(g)
  information(b)
  signing(b)
  retailBox(b, -259, 0, 57.2, 11, 12.4, ['カカオティエゴカン'], 0)
  retailBox(b, -197, 0, 56.5, 28, 10, ['TOBI SHOP', 'ファレットフルール'], 0)
  retailBox(b, -186, 0, 81, 12, 32, ['FOXEY', 'MIKIMOTO'], -1)
  retailBox(b, -240, 0, 58, 24, 13, ['La Pâtisserie TEISHABA'], 0)
  retailBox(b, -295, 0, 98, 41, 43, ['THE OSAKA STATION HOTEL'], 2)
  // Split 1F bronze core at (-236, 99) around the interactive KITTE elevator
  // doorway (z ∈ [98.58, 100.42], y ∈ [0, 2.46]) on the east atrium side.
  b.block(-236, 2.43, 96.29, 5.91, 4.87, 4.58, bronze)
  b.block(-236, 2.43, 102.21, 5.91, 4.87, 3.58, bronze)
  b.block(-236, 3.665, 99.5, 5.91, 2.4, 1.84, bronze)
  b.block(-237.73, 1.23, 99.5, 2.45, 2.46, 1.84, bronze)
  for (const y of [6, 12]) {
    retailBox(
      b,
      -254,
      y,
      58.5,
      34,
      14.5,
      y === 6 ? ['沖縄宝島', '北海道うまいもの館', 'クラシキ'] : ['今治浴巾', '石見銀山 群言堂', '天埜真珠'],
      0,
    )
    retailBox(
      b,
      -262,
      y,
      100,
      51,
      24,
      y === 6 ? ['HOKURIKU+', 'ひろしまIPPIN', 'みやざき館 KONNE'] : ['garage OSAKA', '養庄園', '杉養蜂園'],
      2,
    )
    retailBox(
      b,
      -190,
      y,
      80,
      10,
      31,
      y === 6 ? ['コメダ珈琲店', 'あのん CAFE'] : ['パラマウントベッド 眠りギャラリー', 'devirock'],
      -1,
    )
    retailBox(
      b,
      -293.5,
      y,
      76.9,
      11.9,
      49,
      y === 6 ? ['巡る徳島・香川'] : ['カプコンコネクトスペース', 'ちいかわベーカリー OSAKA'],
      1,
    )
    for (const [x, z] of [
      [-234, 56],
      [-200, 56],
      [-236.5, 85],
      [-201, 85],
    ]) {
      b.block(x, y + 2.94, z, 0.862, 5.89, 0.862, stone)
      b.block(x, y + 0.11, z, 0.87, 0.22, 0.87, steelGray, steel)
    }
    for (const z of [58, 81]) {
      railing(b, -230, y, z, -203, z)
      b.block(-216.5, y - 0.34, z, 27, 0.74, 0.68, white)
      b.block(-216.5, y - 0.45, z, 27, 0.19, 0.71, 0xffdda1, glow)
    }
    for (const x of [-230, -203]) {
      railing(b, x, y, 58, x, 81)
      b.block(x, y - 0.41, 69.5, 0.61, 0.79, 23, white)
      b.block(x, y - 0.38, 69.5, 0.65, 0.15, 23, 0xffe3bd, glow)
    }
    for (let i = -297; i <= -182; i += 4.57) {
      b.block(i, y + 2.95, 51, 0.136, 5.62, 0.221, bronze, steel)
      b.block(i + 2.28, y + 2.97, 51, 4.47, 5.58, 0.07, 0x80a9bb, glass)
    }
    for (const [x, z, X, Z] of [
      [-300, 51, -300, 112],
      [-300, 112, -203, 112],
      [-203, 112, -203, 98],
      ...(y === 6
        ? [
            [-203, 98, -201.49, 98],
            [-195.31, 98, -179.5, 98],
          ]
        : [[-203, 98, -179.5, 98]]),
      [-179.5, 98, -179.5, 51],
    ]) {
      const len = Math.hypot(X - x, Z - z),
        angle = Math.atan2(z - Z, X - x)
      b.block((x + X) / 2, y + 2.85, (z + Z) / 2, len, 5.71, 0.08, 0x8fabbd, glass, angle)
      for (const h of [0.29, 1.17, 4.71, 5.62])
        b.block((x + X) / 2, y + h, (z + Z) / 2, len, 0.102, 0.131, steelGray, steel, angle)
      const n = Math.ceil(len / 2.8)
      for (let j = 0; j <= n; j++)
        b.block(
          x + ((X - x) * j) / n,
          y + 2.88,
          z + ((Z - z) * j) / n,
          0.124,
          5.79,
          0.18,
          bronze,
          steel,
          angle,
        )
    }
  }
  // Warm indirect light behind the tiered ceiling and etched balustrades.
  for (let i = 0; i < 35; i++) {
    const x = -315 + i * 3.98
    b.block(x, 18.16, 81, 3.969, 0.29, 68, white)
    for (let j = 0; j < 17; j++) {
      const z = 49 + j * 4
      b.dot(x, 17.997, z, 0.183, 0.042, 0.183, 0xffedce, glow, true)
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = 57.42 + i * 0.49
    b.block(-216, 17.16 + 0.24 * i, z, 25, 0.26, 0.43, stone)
    b.block(-216, 17.32 + 0.24 * i, z, 25, 0.06, 0.46, warm, glow)
  }
  for (const y of [5.68, 11.68]) {
    for (const x of [-245, -239, -192]) {
      b.block(x, y, 76, 0.25, 0.064, 26, warm, glow)
    }
    for (const z of [52.5, 56.5]) b.block(-216.5, y, z, 28, 0.116, 0.109, warm, glow)
  }

  // KITTE OSAKA "Merry go Christmas 2026" — 5.2 m sculpted hinoki-wood & evergreen tree
  // encircled by a rotating wooden karakuri mechanical toy carousel in the 1F Grand Atrium.
  const { x: tx, z: tz } = kitteTree
  const hinoki = 0xdfc090
  const cedar = 0xb88652
  const crimson = 0x8f2432
  const brass = 0xd4ad5b
  const spruce = 0x1e523a
  contact(b, tx, 0.014, tz, 4.6, 4.6)
  b.pipe(tx, 0, tz, tx, 0.26, tz, 1.9, cedar)
  b.pipe(tx, 0.26, tz, tx, 0.32, tz, 1.82, 0xffe09c, glow)
  b.pipe(tx, 0.32, tz, tx, 0.56, tz, 1.86, hinoki)
  b.pipe(tx, 0.56, tz, tx, 0.62, tz, 1.88, crimson)
  b.pipe(tx, 0.62, tz, tx, 0.72, tz, 1.48, hinoki)
  // Warm sculpted hinoki wood & evergreen pine conical tree rising to y = 5.18 m
  const coneGeo = new T.CylinderGeometry(0.32, 1, 1, 16)
  for (let tier = 0; tier < 8; tier++) {
    const f = tier / 7
    const y0 = 0.74 + tier * 0.5
    const h = 0.62 - f * 0.1
    const r = 1.24 * (1 - f * 0.78)
    b.block(tx, y0 + h * 0.5, tz, r, h, r, tier % 2 === 0 ? spruce : hinoki, solid, tier * 0.39, 0, 0, coneGeo)
    // Brushed brass & warm fairy-light wood ribbon rings + festive wooden baubles
    b.pipe(tx, y0 + 0.04, tz, tx, y0 + 0.08, tz, r * 0.99, tier % 2 === 0 ? 0xffe49c : brass, tier % 2 === 0 ? glow : steel)
    const nOrn = Math.max(4, 10 - tier)
    for (let k = 0; k < nOrn; k++) {
      const a = (k / nOrn) * Math.PI * 2 + tier * 0.52
      const ox = tx + Math.cos(a) * (r * 0.92)
      const oz = tz + Math.sin(a) * (r * 0.92)
      b.dot(ox, y0 + 0.18, oz, 0.09, 0.09, 0.09, k % 2 === 0 ? 0xffe6a0 : crimson, k % 2 === 0 ? glow : solid)
    }
  }
  // Carved golden-hinoki star finial at y = 5.14 m
  b.block(tx, 5.14, tz, 0.1, 0.58, 0.08, 0xffe8a4, glow)
  b.block(tx, 5.14, tz, 0.58, 0.1, 0.08, 0xffe8a4, glow)
  b.block(tx, 5.14, tz, 0.08, 0.58, 0.1, 0xffe8a4, glow)
  b.dot(tx, 5.14, tz, 0.22, 0.22, 0.22, 0xfff8dc, glow)
  // Bilingual exhibition plaque facing JR West Gate entrance (-z)
  b.block(tx, 0.54, tz - 1.9, 1.38, 0.5, 0.06, cedar, steel)
  b.wall(
    tx,
    0.54,
    tz - 1.936,
    1.3,
    0.44,
    Math.PI,
    signMaterial(
      'kitte-christmas-2026-plaque',
      1.3,
      0.44,
      (c, w, h) => {
        c.fillStyle = '#3a221c'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#e5be6e'
        c.lineWidth = 4
        c.strokeRect(4, 4, w - 8, h - 8)
        label(c, 'KITTE OSAKA  Merry go Christmas 2026', w * 0.5, h * 0.3, h * 0.2, '#f9dd92', 780, 'center', w * 0.92)
        label(c, '木製からくりおもちゃのクリスマスツリー', w * 0.5, h * 0.6, h * 0.17, '#fff7e8', 660, 'center', w * 0.92)
        label(c, '1F アトリウム · 旧大阪中央郵便局', w * 0.5, h * 0.85, h * 0.13, '#e4cba0', 560, 'center', w * 0.92)
      },
      { pxPerMeter: 300, lit: true, name: 'KITTE Merry go Christmas 2026 plaque', theme: 'kitte', role: 'directory' },
    ),
  )
  b.finish()

  // GPU-instanced rotating wooden karakuri mechanical toy carousel orbiting the base of the tree
  const toyCount = 12
  const toyGeo = new T.LatheGeometry(
    [
      new T.Vector2(0.01, -0.2),
      new T.Vector2(0.14, -0.2),
      new T.Vector2(0.11, -0.02),
      new T.Vector2(0.15, 0.08),
      new T.Vector2(0.09, 0.2),
      new T.Vector2(0.01, 0.22),
    ],
    10,
  )
  const poleGeo = new T.LatheGeometry(
    [new T.Vector2(0.018, 0), new T.Vector2(0.018, 0.84)],
    6,
  )
  const toyMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 })
  const poleMat = new T.MeshStandardMaterial({ color: brass, metalness: 0.72, roughness: 0.28 })
  const toys = new T.InstancedMesh(toyGeo, toyMat, toyCount)
  toys.name = 'KITTE Merry go Christmas karakuri'
  toys.frustumCulled = false
  const poles = new T.InstancedMesh(poleGeo, poleMat, toyCount)
  poles.name = 'KITTE Merry go Christmas poles'
  poles.frustumCulled = false
  g.add(toys, poles)
  const toyColors = [0xc2343e, 0xe5be72, 0x266b4c, 0xf2e4cc, 0xc96b38, 0x355c7d]
  const col = new T.Color()
  for (let i = 0; i < toyCount; i++) toys.setColorAt(i, col.setHex(toyColors[i % toyColors.length]))
  if (toys.instanceColor) toys.instanceColor.needsUpdate = true

  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3(1, 1, 1)
  const euler = new T.Euler()
  const animate = (time: number) => {
    if (!g.visible) return
    for (let i = 0; i < toyCount; i++) {
      const a = time * 0.42 + (i / toyCount) * Math.PI * 2
      const ox = tx + Math.cos(a) * 1.58
      const oz = tz + Math.sin(a) * 1.58
      const bob = 0.96 + 0.12 * Math.sin(time * 2.1 + i * 1.1)
      euler.set(0, -a, 0)
      quat.setFromEuler(euler)
      pos.set(ox, bob, oz)
      m4.compose(pos, quat, scl)
      toys.setMatrixAt(i, m4)
      pos.set(ox, 0.58, oz)
      m4.compose(pos, quat, scl)
      poles.setMatrixAt(i, m4)
    }
    toys.instanceMatrix.needsUpdate = true
    poles.instanceMatrix.needsUpdate = true
  }
  animate(0)
  return animate
}
