import { posters } from './posters.ts'
import * as T from 'three'
import { type Pos } from './world.ts'
import {
  Batch,
  board,
  contact,
  dark,
  glass,
  glow,
  greenery,
  hanging,
  rand,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import { tower } from './environment.ts'
import { transport } from './transport.ts'
import { borders, storefronts } from './shops.ts'

function glassHall(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  sign: string,
  en: string,
  accent: number,
) {
  for (const s of [-1, 1]) {
    const X = x + s * w * 0.5
    // Terraced retail levels above the public gallery.
    for (let level = 0; level < 3; level++) {
      const Y = y + 5 + level * 4.5
      b.block(X, Y, z, 4, 0.48, d, 0x75675e)
      b.block(X - s * 2, Y, z, 0.04, 0.12, d, warm, glow)
      for (let i = -d / 2 + 1.5; i < d / 2; i += 3) {
        b.block(X + s * 1.4, Y + 2.2, z + i, 0.15, 3.91, 2.88, rand() > 0.4 ? 0xeebc85 : 0xffe8bb, glow)
        b.block(X + s * 1.25, Y + 2.2, z + i, 0.16, 4.1, 0.12, dark)
        b.block(X - s * 1.81, Y + 0.69, z + i, 0.1, 0.95, 2.96, 0x6d9ca9, glass)
        b.block(X - s * 1.81, Y + 1.23, z + i, 0.14, 0.064, 3, steelGray, steel)
        if (i % 2 === 0.5) b.wall(X - s * 1.96, Y + 2.47, z + i, 1.78, 2.48, (-s * Math.PI) / 2, posters[level])
      }
    }
    for (let k = 0; k <= d; k += 6) {
      b.pipe(X, y + 4.96, z - d / 2 + k, X, y + h, z - d / 2 + k, 0.38, 0xdbcbbc)
    }
    if (s < 0 && z !== -195) continue
    b.block(x, y + 7.5, z + (s * d) / 2, w, 3.42, 0.42, accent)
    for (const dir of [-1, 1])
      b.wall(
        x,
        y + 7.5,
        z + (s * d) / 2 + dir * 0.22,
        14,
        2.98,
        dir < 0 ? Math.PI : 0,
        board(sign, en, '#172535', '#f9eed5'),
      )
  }
  for (let i = -d / 2; i <= d / 2; i += 3) {
    b.pipe(x - w / 2, y + h, z + i, x + w / 2, y + h, z + i, 0.25, 0xd4d3d1, solid, true)
    b.pipe(x - w / 2, y + h - 2, z + i, x + w / 2, y + h - 2, z + i, 0.09, steelGray)
    b.pipe(x - w / 2, y + h - 2, z + i, x, y + h, z + i, 0.09, steelGray)
    b.pipe(x + w / 2, y + h - 2, z + i, x, y + h, z + i, 0.09, steelGray)
  }
  b.block(x, y + h + 0.16, z, w, 0.15, d, 0x7894b4, glass)
  for (let i = -w / 2; i < w / 2; i += 3) b.block(x + i, y + h, z, 0.12, 0.26, d, 0xe7e7d7)
}
function wayfinding(scene: T.Scene) {
  const b = new Batch(scene)
  hanging(b, 0, 3.11, -25, '中央北口 ・ ルクア', 'North Gate   /   LUCUA', '↑', 0, 5.5)
  hanging(b, -3, 3.04, 35, '阪神電車 ・ 地下街', 'Hanshin Railway   /   DIAMOR', '↑', Math.PI, 5)
  hanging(b, -10, 3.05, -44, 'アトリウム広場', 'Atrium Plaza   2F', '↗')
  hanging(
    b,
    12.9,
    3.13,
    -1,
    '大阪駅　中央口',
    'JR Osaka Station    Central Gate',
    '→',
    -Math.PI / 2,
    6.3,
    '#58a6ee',
  )
  hanging(b, -62, 3.03, 24, '桜橋口', 'Sakurabashi Gate', '↑', 0, 4.3, '#69aee8')
  hanging(b, 63, 3, 0, '御堂筋口 ・ 阪急', 'Midosuji Gate    /    Hankyu', '→', 0, 6)
  hanging(b, -90, 3, 31, '西口  ・  KITTE 大阪', 'West Gate    /    KITTE Osaka', '↑', Math.PI)
  hanging(b, -94, 3.07, -46, 'イノゲート大阪', 'INOGATE OSAKA', '↗')
  hanging(b, 0, 15.14, -49, '中央北口  ・  ルクア', 'North Gate    /    LUCUA 2F', '↘')
  hanging(b, 0, 15.19, 44, '大丸梅田店', 'Daimaru Umeda', '↘', Math.PI)
  hanging(b, 0, 9.58, 68, '大阪駅   南北連絡橋', 'Osaka Station    3F', '↗', 0)
  hanging(b, 10, 9.6, 67, '大丸梅田店　1F', 'Daimaru    /    Central Gate', '↘')
  hanging(b, -7, 10, -80, 'グランフロント大阪', 'GRAND FRONT OSAKA', '↑', 0, 7)
  hanging(b, 39, 9.6, -81, 'ヨドバシ梅田', 'LINKS UMEDA', '↑')
  hanging(b, 65, 9.7, -72, '阪急 大阪梅田駅', 'Hankyu Railway', '↑', -Math.PI / 2, 6.5, '#dc9493')
  hanging(b, -72, 9.8, -72, '大阪駅 西口', 'West Gate    /    INOGATE', '↑', Math.PI / 2)
  hanging(b, -11, 9.45, -66, '中央口  ・  阪神電車', 'Central Gate   /   Hanshin', '↘', Math.PI)
  hanging(b, 0, 9.45, -70, '連絡橋口  ・  時空の広場', 'Bridge Gate 3F   /   Plaza 5F', '↗', Math.PI)
  hanging(b, -23, 9.59, -79, 'うめきた広場', 'Umekita Plaza    /    Park', '↘')
  hanging(b, 118, 9.53, -61, '阪急うめだ本店', 'Hankyu Dept. Store  1F', '↘', Math.PI)
  hanging(b, -2, -2.48, 70, '阪神電車　百貨店口', 'Hanshin Railway   /   Dept. Store', '←', Math.PI)
  hanging(b, -2, -2.49, 103, 'ディアモール大阪', 'DIAMOR Osaka', '↑', Math.PI)
  hanging(b, 61, -2.43, 83, '阪神梅田本店', 'Hanshin Umeda', '↑', Math.PI / 2, 6)
  hanging(b, 98, -2.43, 57, '阪急  ・  御堂筋', 'Hankyu    /    Midosuji', '↗')
  hanging(b, 122, 3.08, -10, '阪急うめだ本店', 'HANKYU UMEDA', '→', 0, 5.7, '#eb9f9d')
  // Repeating illuminated gate fins at the Hankyu and Hanshin concourses.
  for (const [x, y, z, side] of [
    [116, 6, -99, 1],
    [-10.42, -6, 83, 0],
  ]) {
    for (let k = -5; k <= 5; k++) {
      const X = x + 1.52 * k * side,
        Z = z + 1.52 * k * (1 - side)
      b.block(X, y + 0.51, Z, side ? 0.35 : 1.36, 1, side ? 1.36 : 0.35, 0x647885, steel)
      b.block(X, y + 1.03, Z, side ? 0.36 : 1.36, 0.14, side ? 1.36 : 0.36, 0x145897)
      b.block(X + 0.69 * (1 - side), y + 0.8, Z + 0.69 * side, 0.19, 0.12, 0.19, 0x84ffbf, glow)
    }
  }
  b.finish()
}
function park(scene: T.Scene) {
  const b = new Batch(scene)
  for (let i = 0; i < 32; i++) {
    const x = -152 + rand() * 90,
      z = -124 + rand() * 4
    greenery(b, x, 0, z, 1.23 + rand() * 0.76)
    if (i % 3 === 0) greenery(b, x, 0, -58, 0.97 + rand() * 0.66)
  }
  for (let i = 0; i < 14; i++) greenery(b, -152, 0, -123 + i * 5, 1.47)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = -146 + i * 14,
        z = -91 + 25 * s
      b.pipe(x, 0, z, x, 4.7, z, 0.12, dark)
      b.block(x, 4.7, z, 1.18, 0.16, 0.48, 0xffe4ad, glow)
      contact(b, x, 0, z, 3, 3)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = -144 + 10 * i
    b.pipe(x, 0, -112, x, 9.6, -111, 0.29, 0xf5eadd)
    b.pipe(x, 9.5, -111, x + 3, 10.71, -101, 0.19, steelGray)
  }
  for (let i = 0; i < 32; i++) {
    b.block(-144 + i * 1.5, 10 + Math.sin((i / 31) * Math.PI) * 1.82, -110, 1.55, 0.2, 21, 0xf0e6d7)
  }

  // Illuminated edges and benches under the park canopy.
  for (const x of [-142, -122, -102, -82]) {
    for (const z of [-115, -72]) {
      for (let j = 0; j < 5; j++) b.block(x, 0.49, z + j * 0.135, 3.26, 0.093, 0.122, 0xb57848)
      for (const d of [-1, 1]) b.block(x + d * 1.31, 0.22, z + 0.27, 0.115, 0.44, 0.61, dark)
      contact(b, x, 0, z + 0.18, 4.8, 1.9)
    }
  }
  b.block(-42, 0.025, -110, 24, 0.03, 4.4, 0x5683a4, steel)
  for (let i = 0; i < 18; i++)
    b.pipe(-53 + i * 1.3, 0, -110, -53 + i * 1.3, 0.62 + rand(), -110, 0.051, 0xafeaff, glow)
  b.wall(-112, 5, -124, 20, 4.3, 0, board('GRAND GREEN OSAKA', 'うめきた公園  /  South Park', '#193933'))
  b.finish(55)
}
export function district(scene: T.Scene) {
  const live = transport(scene),
    b = new Batch(scene)
  borders(scene)
  storefronts(scene)
  wayfinding(scene)
  park(scene)
  // Retail podiums below the elevated galleries, with space left for the public stairs.
  for (const [x, z, w, d] of [
    [-6, -135, 45, 42],
    [-13, -195, 44, 40],
    [48, -131, 46, 40],
    [121, -82, 29, 44],
    [-120, -76, 16, 23],
  ]) {
    b.block(x, 2.64, z, w, 5.64, d, 0x34455e)
    for (let i = 0; i < d; i += 3) {
      for (const sign of [-1, 1]) {
        b.block(
          x + sign * (w / 2 + 0.01),
          2.57,
          z + i - d / 2 + 1.5,
          0.14,
          4.7,
          2.55,
          rand() > 0.35 ? 0xedca9c : 0x527897,
          glow,
        )
        b.block(x + sign * (w / 2 + 0.095), 2.57, z + i - d / 2 + 1.5, 0.09, 0.12, 2.87, dark)
      }
    }
    for (let i = 0; i < w; i += 3) {
      for (const sign of [-1, 1])
        b.block(
          x + i - w / 2 + 1.5,
          2.75,
          z + sign * (d / 2 + 0.08),
          2.74,
          4.5,
          0.1,
          i % 3 === 0 ? 0x50697b : 0x97b9c6,
          steel,
        )
    }
  }
  for (const [x, z] of [
    [-9, -101],
    [4, -101],
    [-15, -164],
    [35, -96],
    [43, -96],
    [82, -68],
    [82, -76],
    [-104, -75],
  ]) {
    b.pipe(x, -0.4, z, x, 5.62, z, 0.96, 0x8791a0)
  }
  b.block(0, -0.83, -221, 1100, 1, 534, 0x293041)
  b.block(0, -0.83, 328, 1100, 1, 470, 0x293041)
  for (const x of [-214, 214]) b.block(x, -0.83, 70, 377, 1, 60, 0x293041)
  b.block(92, -0.04, -16, 24, 0.06, 130, 0x434758)
  for (let i = 0; i < 25; i++) b.block(92, 0.003, -78 + i * 5, 0.14, 0.018, 2.8, 0xf1eaca)
  for (const z of [-11, 35])
    for (let i = 0; i < 18; i++) b.block(79 + i * 1.52, 0.016, z, 0.77, 0.03, 7.6, 0xccccbe)
  for (const x of [78.4, 105.2])
    for (const z of [-19, 41]) {
      b.pipe(x, 0, z, x, 5, z, 0.15, dark)
      b.block(x, 3.7, z, 0.7, 1.86, 0.32, dark)
      b.dot(x, 4.25, z, 0.45, 0.45, 0.48, 0xf65954, glow)
    }
  for (const [x, z, w, h, d, y] of [
    [-28, -134, 18, 89, 40, 11],
    [-35, -196, 16, 107, 44, 11],
    [51, -149, 53, 48, 15, 11],
    [140, -89, 19, 48, 50, 0],
    [146, -2, 40, 96, 62, 5],
    [45, 93, 66, 80, 40, 0],
    [-121, 64, 20, 83, 34, 12],
    [-123, -67, 33, 74, 34, 12],
    [-135, -147, 48, 72, 32, 0],
    [-179, -88, 36, 77, 84, 0],
    [-67, 106, 40, 56, 44, 0],
    [94, -140, 20, 49, 41, 0],
    [200, -23, 29, 82, 47, 0],
    [-17, 105, 35, 43, 20, 0],
  ]) {
    tower(b, x, y, z, w, h, d, Math.abs(x) % 3)
  }
  glassHall(b, -4, 6, -135, 30, 42, 21, 'GRAND FRONT OSAKA', 'グランフロント大阪   /    南館   South', 0x3a2a22)
  glassHall(
    b,
    -13,
    6,
    -195,
    34,
    39,
    21,
    'KNOWLEDGE CAPITAL',
    'グランフロント大阪   /    北館   North',
    0x3d4f63,
  )
  glassHall(b, 46, 6, -131, 39, 40, 18, 'LINKS UMEDA', 'ヨドバシカメラ    マルチメディア梅田', 0x8c3035)
  glassHall(b, -104, 0, 60, 40, 31, 18, 'KITTE   OSAKA', 'ＫＩＴＴＥ大阪   /    西梅田', 0x745540)
  glassHall(b, 0, 6, -75, 37, 22, 22, 'JR 大阪駅　中央北口', 'Osaka Station   /   Central North Gate', 0x25374d)
  // North concourse and Hankyu department-store arcade.
  for (const [x, z, s, sub] of [
    [-43, -48, 'LUCUA  1100', 'ルクア イーレ'],
    [35, -48, 'LUCUA', 'ルクア大阪'],
    [-2, 75, '大丸', 'DAIMARU UMEDA'],
    [113, -99, '阪急　大阪梅田駅', 'Hankyu Railway'],
  ] as const) {
    b.wall(x, 9.45, z - 0.08, 10.45, 2.15, Math.PI, board(s, sub))
    b.wall(x, 9.45, z + 0.08, 10.45, 2.15, 0, board(s, sub))
  }
  b.wall(126, 3.25, 1, 12, 2.32, -Math.PI / 2, board('阪急うめだ本店', 'HANKYU   UMEDA', '#572035'))
  b.wall(-16, 3.05, 61, 11, 2.25, Math.PI, board('大丸 梅田店', 'DAIMARU  UMEDA', '#144038'))
  b.wall(34, -2.35, 93.6, 11, 2.34, Math.PI, board('阪神梅田本店', 'HANSHIN   UMEDA', '#134a59'))
  for (let i = 0; i < 7; i++) {
    const z = -20 + i * 7
    for (const x of [108, 129]) b.block(x, 2.07, z, 0.47, 4.16, 0.47, 0xc99e69, steel)
    b.block(118.5, 3.96, z, 21, 0.18, 0.33, 0xe5b172, steel)
    b.wall(108.3, 2.06, z, 3, 3.64, Math.PI / 2, posters[i % 5])
  }
  for (const d of [-1, 1]) {
    b.block(114 + d, 0.02, -6, 1.74, 0.04, 35, 0x42454e, steel)
    b.block(114 + d, 0.036, -6, 1.55, 0.032, 34.96, 0x8595a3)
    b.block(114 + d * 1.97, 0.53, -6, 0.08, 1.06, 35, 0x8399bf, glass)
    b.block(114 + d * 1.97, 1.08, -6, 0.11, 0.11, 35, dark)
  }
  // Ribbed glass skylight above DIAMOR.
  b.block(-2, -0.63, 127, 44, 0.22, 34, 0x515668)
  b.block(-2, -0.86, 127, 1, 1, 1, 0x7694b2, glow, 0, -Math.PI / 2, 0, new T.CircleGeometry(12.6, 64))
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.785
    const X = -2 + Math.sin(a) * 11,
      Z = 127 + Math.cos(a) * 11
    b.pipe(X, -5.99, Z, X, -1.16, Z, 0.59, 0xc7beb0, steel)
    b.pipe(X, -2.26, Z, X, -1.68, Z, 0.85, warm, glow)
    contact(b, X, -6, Z, 3.4, 3.6)
  }
  b.wall(-2, -3, 138.52, 10.45, 2.13, Math.PI, board('DIAMOR OSAKA', 'ディアモール大阪　円形広場', '#453933'))
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18
    b.pipe(-2, -0.87, 127, -2 + Math.sin(a) * 13, -2.34, 127 + Math.cos(a) * 13, 0.085, warm, glow)
  }
  for (const r of [5, 8, 12])
    b.block(
      -2,
      -0.85 - r * 0.12,
      127,
      1,
      1,
      1,
      0xeace98,
      steel,
      0,
      Math.PI / 2,
      0,
      new T.TorusGeometry(r, 0.1, 6, 56),
    )
  b.finish()
  const ads = new T.Group()
  scene.add(ads)
  const screens = Array.from({ length: 4 }, (_, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(3.4, 4.7), posters[i])
    m.position.set(i % 2 ? 11 : -11, 14.9, i < 2 ? -65 : -88)
    m.rotation.y = i < 2 ? Math.PI : 0
    ads.add(m)
    return m
  })
  const entrances: [number, number, number][] = [
    [-4, 6, -114],
    [-13, 6, -175],
    [39, 6, -111],
    [-101, 0, 43],
    [118, 6, -55],
  ]
  const doors = entrances.map(([x, y, z]) => {
    const moving = [-1, 1].map((d) => {
      const panel = new T.Group(),
        leaf = new Batch(panel)
      leaf.block(0, 1.99, 0, 2.47, 3.94, 0.05, 0xa1bbc8, glass)
      for (const side of [-1, 1]) leaf.block(side * 1.23, 2, 0, 0.06, 4, 0.1, steelGray, steel)
      leaf.block(0, 1.39, 0, 2.46, 0.155, 0.063, 0xeae2cd)
      leaf.block(0, 3.92, 0, 2.46, 0.15, 0.1, dark)
      leaf.finish()
      panel.position.set(x + 1.25 * d, y, z)
      scene.add(panel)
      return panel
    })
    return { x, y, z, moving }
  })
  let last = 0
  return (time: number, p: Pos, _q: number) => {
    live(time, p)
    if (Math.floor(time / 5) !== last) {
      last = Math.floor(time / 5)
      screens.forEach((m, i) => (m.material = posters[(i + last) % posters.length]))
    }
    for (const { x, y, z, moving } of doors) {
      const open = T.MathUtils.smoothstep(5.2 - Math.hypot(p.x - x, p.y - y, p.z - z), 0, 2.5)
      moving.forEach((door, i) => (door.position.x = x + (i ? 1 : -1) * (1.25 + open * 2.34)))
    }
  }
}
