import { halls } from './halls.ts'
import { wayfinding } from './wayfinding.ts'
import { northDistrict } from './northDistrict.ts'
import { posters } from './posters.ts'
import * as T from 'three'
import { islands, type Pos } from './world.ts'
import {
  Batch,
  board,
  contact,
  dark,
  glass,
  glow,
  greenery,
  rand,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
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
        const lit = rand()
        b.block(
          X + s * 1.4,
          Y + 2.2,
          z + i,
          0.15,
          3.91,
          2.96,
          lit > 0.54 ? 0x917760 : lit > 0.23 ? 0xb6986e : 0x465360,
          glow,
        )
        for (const side of [-1, 1]) {
          b.block(X + s * 1.52, Y + 2.2, z + i + side * 0.72, 0.08, 4.1, 0.064, dark, steel)
          b.block(
            X + s * 1.56,
            Y + 1.29,
            z + i + side * 0.71,
            0.06,
            1.9,
            1.3,
            lit > 0.35 ? 0x4e5456 : 0x465b72,
            glass,
          )
        }
        for (const k of [0, 1.5]) b.block(X + s * 1.4, Y + 2.2, z + i - k, 0.42, 4.1, 0.1, dark, steel)
        b.block(X + s * 1.36, Y + 3.56, z + i, 0.39, 0.088, 2.9, 0xd5bba1, glow)
        b.block(X + s * 1.39, Y + 0.7, z + i, 0.38, 0.87, 2.9, lit > 0.7 ? 0x514333 : 0x34414a)
        b.block(X - s * 1.81, Y + 0.69, z + i, 0.1, 0.95, 2.96, 0x6d9ca9, glass)
        b.block(X - s * 1.81, Y + 1.23, z + i, 0.14, 0.064, 3, steelGray, steel)
        if (i % 2 === 0.5)
          b.wall(X - s * 1.96, Y + 2.47, z + i, 1.78, 2.48, (-s * Math.PI) / 2, posters[level])
      }
    }
    for (let k = 0; k <= d; k += 6) {
      b.pipe(X, y + 4.96, z - d / 2 + k, X, y + h, z - d / 2 + k, 0.38, 0xdbcbbc)
    }
    if (s < 0) continue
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

export function district(scene: T.Scene) {
  const rail = transport(scene)
  const hall = halls(scene)
  const signs = wayfinding(scene)
  const north = northDistrict(scene)
  const b = new Batch(scene)
  borders(scene)
  storefronts(scene)
  glassHall(
    b,
    10,
    6,
    -208.5,
    47,
    129,
    24,
    'GRAND FRONT OSAKA',
    'グランフロント大阪　南館     South',
    0x59483a,
  )
  glassHall(b, 22, 6, -331, 59, 70, 25, 'KNOWLEDGE CAPITAL', 'グランフロント大阪　北館     North', 0x3e5868)
  glassHall(b, 126, 6, -169, 109, 60, 17, 'LINKS UMEDA', 'ヨドバシカメラ  マルチメディア梅田', 0x92263c)
  glassHall(b, -186, 0, 82, 38, 55, 18, 'KITTE OSAKA', 'ＫＩＴＴＥ大阪     西梅田', 0x876b4c)
  for (const [x, y, z, s, en, r] of [
    [300, 9, -149, '阪急　大阪梅田駅', 'Hankyu Railway', 0],
    [242, 3, 25, '阪急うめだ本店', 'HANKYU UMEDA', Math.PI],
    [-14, 3, 100, '大丸 梅田店', 'DAIMARU UMEDA', Math.PI],
    [60, -2.28, 149, '阪神梅田本店', 'HANSHIN UMEDA', Math.PI],
    [-5, -2.34, 142, '阪神　大阪梅田駅', 'Hanshin Railway', Math.PI / 2],
    [-224, 9, -76, 'イノゲート大阪', 'INOGATE OSAKA', Math.PI / 2],
  ] as const)
    b.wall(x, y, z, 10.8, 1.98, r, board(s, en, '#253342'))
  for (const [x, z] of [
    [-7, -128],
    [7, -128],
    [-6, -281],
    [10, -281],
    [67, -113],
    [77, -113],
    [153, -82],
    [201, -82],
    [251, -82],
    [-156, -83],
    [-180, -83],
  ]) {
    b.pipe(x, -0.31, z, x, 5.88, z, 1.13, 0xa7a6a2)
    b.block(x, 5.6, z, 3.7, 0.47, 3.75, 0x777d7b)
  }
  for (const side of [-1, 1]) {
    for (let x = side > 0 ? 115 : -385; x < (side > 0 ? 401 : -160); x += 20) {
      b.block(x, 4.25, 4, 19.97, 0.18, 86, 0x646566)
      for (const z of [-31, 0, 37]) b.block(x, 1.85, z, 1.08, 4, 1.55, 0x787c7c)
      for (const z of [-17, -10, -3, 29, 37]) {
        b.block(x, 4.03, z, 19.99, 0.19, 0.45, 0x73787e, steel)
        b.block(x, 3.918, z, 16.4, 0.052, 0.22, 0xffe8bd, glow)
      }
    }
  }
  for (const d of [-1, 1]) {
    b.block(287 + d, 0.024, -6, 1.85, 0.035, 34, 0x394248, steel)
    for (let j = 0; j < 8; j++) b.block(286.2 + d + j * 0.21, 0.05, -6, 0.029, 0.009, 34, 0xa3b0b7, steel)
  }
  for (const x of [-1, 0, 1]) b.pipe(287 + 2 * x, 1, -23, 287 + 2 * x, 1, 11, 0.081, 0x495157, steel)
  for (const z of [-10, 38]) {
    for (const x of [115, 175, 195, 250]) {
      for (let i = -6; i <= 6; i++) b.block(x + i * 1.34, 0.014, z, 0.64, 0.015, 7, 0xe0dfdb)
      b.pipe(x + 8, 0, z - 6, x + 8, 4.6, z - 6, 0.13, 0x43474d)
      b.block(x + 8, 3.9, z - 6, 0.42, 1.48, 0.46, 0x333739)
      for (let j = 0; j < 3; j++)
        b.dot(
          x + 8,
          3.5 + j * 0.39,
          z - 5.78,
          0.33,
          0.33,
          0.14,
          j === 2 ? 0xff5946 : 0x303946,
          j === 2 ? glow : solid,
        )
    }
  }
  for (const { x, y, z } of islands) {
    b.block(x, y + 0.32, z, 1.66, 0.64, 5.86, 0x725540)
    b.block(x, y + 0.66, z, 1.72, 0.11, 5.92, 0xc2bca7)
    b.block(x, y + 0.72, z, 1.55, 0.04, 5.77, 0x484a2e)
    greenery(b, x, y + 0.54, z, 0.93)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) b.block(x + s * (0.88 + j * 0.1), y + 0.45, z, 0.083, 0.09, 5.5, 0xaf774b)
      b.block(x + s * 1.18, y + 0.23, z, 0.5, 0.4, 5.06, 0x544c44)
      b.block(x + s * 1.43, y + 0.37, z, 0.038, 0.044, 5.1, warm, glow)
      for (let i = 0; i < 25; i++)
        b.dot(
          x + rand() * 1.1 - 0.55,
          y + 0.88 + rand() * 0.21,
          z + s * 2.43 * rand(),
          0.53,
          0.47,
          0.48,
          i % 4 ? 0x518137 : 0x95a753,
          solid,
          true,
        )
    }
    contact(b, x, y, z, 5.8, 9.2)
  }
  // Long brass ribs and framed poster bays along the Hankyu approach.
  for (let j = 0; j < 10; j++) {
    const z = -32 + j * 7
    for (const x of [279, 313]) {
      const d = x === 279 ? 1 : -1
      b.block(x, 1.93, z, 0.39, 3.86, 0.48, 0x9c7952, steel)
      b.block(x + d * 0.17, 1.91, z, 0.09, 3.18, 0.24, 0xffd89a, glow)
      b.pipe(x, 3.23, z, x + 3 * d, 3.77, z, 0.16, 0xcbab7e, steel)
      b.wall(x + d * 0.2, 1.93, z + 2.94, 2.3, 3.37, (d * Math.PI) / 2, posters[j % 5])
    }
    b.block(296, 3.81, z, 34, 0.22, 0.29, 0x9f7d57, steel)
    b.block(296, 3.68, z, 28, 0.038, 0.15, warm, glow)
  }
  // A hanging mobile in KITTE's glass atrium.
  for (let i = 0; i < 62; i++) {
    const a = i * 0.45,
      h = 6.2 + i * 0.136,
      r = 4 + i * 0.105
    const x = -185 + r * Math.cos(a),
      z = 86 + r * Math.sin(a)
    b.pipe(x, h, z, x, 17.8, z, 0.014, 0xad9c82, steel)
    b.block(x, h, z, 0.72, 0.045, 0.42, i % 3 ? 0xcc9d54 : 0xffedc2, i % 3 ? steel : glow, a, 0.1, 0.23)
  }
  b.finish()
  const doors = [
    [0, 6, -144],
    [0, 6, -296],
    [70, 6, -139],
    [-181, 0, 54],
    [298, 6, -48],
  ].map(([x, y, z]) => {
    const leaves = [-1, 1].map((d) => {
      const g = new T.Group(),
        leaf = new Batch(g)
      leaf.block(0, 2, 0, 2.46, 4, 0.051, 0x91bac7, glass)
      for (const u of [-1.21, 1.21]) leaf.block(u, 2, 0, 0.043, 4, 0.08, steelGray, steel)
      leaf.block(0, 1.3, 0, 2.44, 0.172, 0.066, 0xe9dfcd)
      leaf.block(0, 3.96, 0, 2.51, 0.121, 0.09, dark)
      leaf.finish()
      g.position.set(x + d * 1.25, y, z)
      scene.add(g)
      return g
    })
    return { leaves, x, y, z }
  })
  gardens(scene)
  return (time: number, p: Pos) => {
    for (const { leaves, x, y, z } of doors) {
      const t = 1 - T.MathUtils.smoothstep(Math.hypot(x - p.x, y - p.y, z - p.z), 2.8, 6)
      leaves.forEach((g, i) => (g.position.x = x + (i ? 1 : -1) * (1.25 + 2.48 * t)))
    }
    hall(time, p)
    signs(p)
    north(p)
    rail(time, p)
  }
}

function gardens(scene: T.Scene) {
  const b = new Batch(scene)
  for (const x of [-210, -176, -135, -100])
    for (const z of [-172, -275]) {
      for (let j = -3; j <= 3; j++) b.block(x, 0.48, z + j * 0.105, 3.89, 0.088, 0.093, 0xb27752)
      for (const d of [-1, 1]) b.block(x + d * 1.6, 0.24, z, 0.17, 0.45, 0.67, dark)
      contact(b, x, 0, z, 5, 1.9)
    }
  for (let i = 0; i < 34; i++) {
    const z = -342 + i * 6.55
    greenery(b, -260 + rand() * 5, 0, z, 1 + rand() * 1.3)
    greenery(b, -80 - rand() * 3, 0, z, 0.86 + rand())
    if (i % 2 === 0)
      for (const x of [-210, -111]) {
        greenery(b, x + rand() * 11, 0, z, 1.1 + rand())
        b.pipe(x, 0, z, x, 4.39, z, 0.11, dark)
        b.block(x, 4.42, z, 0.78, 0.07, 0.25, warm, glow)
      }
  }
  for (let i = 0; i < 46; i++) {
    const x = -225 + i * 1.59
    b.block(x, 12 + Math.sin((i * Math.PI) / 45) * 3, -221, 1.61, 0.23, 38, 0xecece2)
    if (i % 11 === 0) b.pipe(x, 0, -216, x, 12 + Math.sin((i * Math.PI) / 45) * 3, -221, 0.42, 0xe9e9e4)
  }
  b.block(-151, 0.16, -164, 24, 0.32, 6, 0x679eab, steel)
  for (let i = 0; i < 37; i++)
    b.pipe(-162 + i * 0.6, 0.35, -164, -162 + i * 0.6, 0.65 + rand() * 1.2, -164, 0.056, 0xdceffa, glow)
  b.wall(-165, 4.69, -282, 16, 3.15, 0, board('GRAND GREEN OSAKA', 'うめきた公園   South Park', '#305146'))
  b.finish(98)
  const c = new Batch(scene)
  for (const x of [-12, 12]) for (const z of [250, 274]) c.pipe(x, -6, z, x, -0.7, z, 0.82, 0xe9dbc6)
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    c.pipe(0, -0.48, 262, 15 * Math.sin(a), -2.92, 262 + 15 * Math.cos(a), 0.079, 0xe2bd8a, steel)
  }
  for (const r of [4, 8, 12, 15])
    c.block(
      0,
      -0.43 - r * 0.16,
      262,
      1,
      1,
      1,
      0xf5d19a,
      glow,
      0,
      Math.PI / 2,
      0,
      new T.TorusGeometry(r, 0.09, 8, 60),
    )
  c.block(0, -0.32, 262, 1, 1, 1, 0xaed4f4, glow, 0, -Math.PI / 2, 0, new T.CircleGeometry(16.5, 64))
  c.block(0, -0.25, 262, 63, 0.13, 46, 0xc1a373)
  c.wall(0, -2.97, 284.2, 12, 2.34, Math.PI, board('DIAMOR OSAKA', 'ディアモール大阪   円形広場', '#453933'))
  c.finish(82)
}
