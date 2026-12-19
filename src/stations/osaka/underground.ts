import { transferArt } from './transferArt.ts'
import * as T from 'three'
import {
  Batch,
  contact,
  glass,
  glow,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import { umedaFaceMaterial, umedaHangingSign } from './signage/index.ts'
import { localPoint, onRamp, type Pos, type Point } from '../../core/world.ts'
import { ramps } from './layout.ts'
import { ekimae, gardenAvenue } from './westLayout.ts'
import { diamor, foodStands, izumi, nomoka, whity } from './undergroundLayout.ts'
import { rotunda } from './diamorPlaza.ts'
import { eastCorners, fashionableGallery } from './diamorEast.ts'
import { southCaps } from './diamorStore.ts'
import { walletWindow } from './diamorPopup.ts'
import { tableware } from './cocole.ts'
import { westBranch } from './diamorWest.ts'
import { godivaCafe } from './godiva.ts'
import { cafeAxis } from './godivaLayout.ts'
import { northPassage } from './diamorNorth.ts'
import { newEra } from './diamorNorthLayout.ts'
import { waterTree } from './underPlazas.ts'
import { diamond } from './diamorLayout.ts'
import { casualPassage } from './diamorCasual.ts'
import {
  fashionable,
  hiltonEastSite,
  hiltonWestSite,
  market,
  shopRuns,
  shopCenter,
  variety,
} from './shoppingLanes.ts'
import { Prints, printAtlas, storeSigns } from './retail-print.ts'
import { showroom } from './retail.ts'
import type { Site } from './floorplan.ts'

const pearl = 0xe8e7df,
  green = 0x3a6255,
  brass = 0x967756
const face = Math.PI / 2

function eastMall(g: T.Group) {
  const b = new Batch(g)
  for (let i = 0; i < 44; i++) {
    const x = 6.5 + i * 4.71
    for (const d of [-1, 1]) {
      b.block(x, 3.93, d * 5.69, 4.705, 0.47, 0.97, pearl)
      b.block(x, 3.669, d * 5.17, 4.54, 0.046, 0.09, warm, glow)
      b.block(x, 4.149, d * 2.21, 4.695, 0.052, 0.152, 0xe8f4ff, glow)
      b.block(x, 4.153, d * 3.8, 0.037, 0.16, 3.08, 0x695655, steel)
      b.block(x, 0.017, d * 4.92, 4.712, 0.019, 0.095, 0x57473d)
      b.block(x, 0.021, d * 4.67, 4.712, 0.018, 0.035, 0x8b754a, steel)
      b.dot(x, 3.67, d * 5.59, 0.144, 0.05, 0.144, 0xffe9d7, glow, true)
    }
    b.block(x, 4.223, 0, 4.697, 0.09, 3.81, pearl)
    b.block(x, 4.12, 0, 0.043, 0.076, 2.18, 0x504949, steel)
    for (let k = -3; k <= 3; k++) b.block(x + 0.27 * k, 4.137, 0, 0.046, 0.1, 2.04, 0xb8a18a)
    if (i % 6 === 2) for (const d of [-1, 1]) b.block(x, 3.64, d * 3.25, 1.76, 0.08, 0.43, 0xe1ddd5)
  }
  for (let i = 0; i < 4; i++) {
    const x = 40 + i * 49
    umedaHangingSign(b, {
      x,
      y: 3.16,
      z: 0,
      w: 5.09,
      h: 0.92,
      rot: -face,
      ceilingY: 4.22,
      theme: 'whity',
      front: { jp: '泉の広場・NOMOKA', en: 'Izumi no Hiroba / Water Tree', arrow: 'up' },
      back: {
        theme: 'metro',
        jp: '梅田駅・阪急電車',
        en: 'Osaka Metro / Hankyu Railway',
        badges: ['M16', 'HK'],
        arrow: 'up',
      },
    })
  }
  b.finish()
}
function marketLights(g: T.Group) {
  const b = new Batch(g)
  for (let i = 0; i < 19; i++) {
    const x = 16.3 + i * 2.71
    for (const d of [-1, 1]) {
      b.block(x, 3.898, d * 3.12, 2.7, 0.44, 1.18, 0x5c4436)
      for (const off of [-0.84, 0, 0.84]) {
        b.pipe(x + off, 4.21, d * 2.83, x + off, 3.2, d * 2.83, 0.015, 0x212124)
        b.dot(x + off, 3.07, d * 2.83, 0.281, 0.49, 0.281, i % 3 ? 0xffdfab : 0xff9b52, glow)
        b.block(x + off, 3.27, d * 2.83, 0.214, 0.093, 0.218, 0x462e27, steel)
      }
      b.pipe(x - 1.4, 4.1, d * 1.58, x + 1.4, 4.1, d * 1.58, 0.084, 0x634433, steel)
      b.block(x, 0.021, d * 3.22, 2.69, 0.022, 0.129, 0xb67b49)
    }
    b.block(x, 4.12, 0, 0.178, 0.21, 6, 0x563b2f)
  }
  const nomokaFace = umedaFaceMaterial(
    { jp: 'N O M O K A', en: 'Whity Umeda', align: 'center' },
    4.56,
    1.104,
    'whity',
    'NOMOKA entrance',
  )
  b.wall(17.66, 3.25, 0, 4.56, 1.104, -face, nomokaFace)
  b.wall(17.96, 3.25, 0, 4.56, 1.104, face, nomokaFace)
  b.block(17.81, 3.25, 0, 0.25, 1.174, 4.78, 0x381d12)
  b.finish()
}

function avenue(g: T.Group, points: Point[]) {
  const b = new Batch(g)
  // Good Design Award renewal of Osaka Garden City's Garden Avenue:
  // rhythmic warm-champagne curving light arches spanning the ceiling
  // between bronze longitudinal cornices, paired with civic wayfinding.
  const archY = (u: number) => 3.74 + 0.34 * Math.cos((u / 3.62) * (Math.PI / 2))
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [X, Z] = points[i]
    const length = Math.hypot(X - x, Z - z),
      yaw = Math.atan2(X - x, Z - z)
    const n = Math.max(1, Math.round(length / 6.24))
    for (let j = 0; j < n; j++) {
      const at = (off: number, t = 0) => localPoint(x, z, yaw, off, ((j + 0.5) * length) / n + t)
      const [cx, cz] = at(0)
      const nearStair = ramps.some((r) => r.from.y === -6 && onRamp(r, cx, cz, 4.4))
      for (const d of [-1, 1]) {
        const [u, v] = at(d * 3.93)
        b.block(u, 4.012, v, 0.88, 0.245, length / n + 0.03, 0x9b8a70, steel, yaw)
        const [p, q] = at(d * 3.35)
        b.block(p, 3.92, q, 0.134, 0.058, length / n + 0.04, 0xffe9c3, glow, yaw)
        for (const off of [2.7, 3.03]) {
          const [a, c] = at(d * off)
          b.block(a, 0.025, c, 0.067, 0.025, length / n, 0x775d47, solid, yaw)
        }
        if (j % 2 === 1) {
          const [U, V] = at(d * 3.61)
          b.block(U, 3.994, V, 0.17, 0.345, 1.25, 0xbeaf95, steel, yaw)
        }
      }
      if (!nearStair) {
        for (let k = 0; k < 8; k++) {
          const u0 = -3.62 + (k * 7.24) / 8
          const u1 = -3.62 + ((k + 1) * 7.24) / 8
          const [x0, z0] = at(u0)
          const [x1, z1] = at(u1)
          b.pipe(x0, archY(u0), z0, x1, archY(u1), z1, 0.135, 0xcab99b, steel, true)
          b.pipe(x0, archY(u0) - 0.082, z0, x1, archY(u1) - 0.082, z1, 0.046, 0xffe8be, glow, true)
        }
      }
      for (const off of [-2.09, 0, 2.09]) {
        const [u, v] = at(off)
        b.dot(u, 4.03, v, 0.25, 0.082, 0.25, 0xffe4b3, glow, true)
      }
      if (j % 7 === 3 || (i === 4 && j === 1)) {
        const [sx, sz] = at(0.1)
        const westEnd = sx <= -316
        const eastEnd = sx > -210
        const dest = westEnd
          ? 'ハービスOSAKA・リッツ・カールトン'
          : eastEnd
            ? 'ハービスPLAZA ENT・四季劇場'
            : 'ハービスOSAKA・ヒルトンプラザ'
        const enDest = westEnd
          ? 'Herbis Osaka / The Ritz-Carlton'
          : eastEnd
            ? 'Herbis Plaza ENT / Osaka Shiki Theatre'
            : 'Herbis Osaka / Hilton Plaza West'
        umedaHangingSign(b, {
          x: sx,
          y: 3.13,
          z: sz,
          w: 5.26,
          h: 0.92,
          rot: yaw + Math.PI,
          ceilingY: 4.12,
          theme: 'herbis',
          front: { jp: dest, en: enDest, arrow: 'up' },
          back: {
            theme: 'umedaTransit',
            jp: 'KITTE大阪・JR大阪駅・西梅田駅',
            en: 'KITTE Osaka / JR Osaka / Nishi-Umeda',
            badges: ['JR', 'Y11'],
            arrow: 'up',
          },
        })
      }
    }
  }
  b.finish()
}
function hiltonArcade(g: T.Group, start: number, len: number, halfW: number, jp: string, en: string) {
  const b = new Batch(g)
  const step = 4.5
  const count = Math.max(1, Math.floor(len / step))
  for (let i = 0; i < count; i++) {
    const x = start + (i + 0.5) * (len / count)
    const seg = len / count
    b.block(x, 4.12, 0, 0.14, 0.15, halfW * 2 - 0.8, 0x8f7759, steel)
    b.block(x, 4.17, 0, seg - 0.12, 0.06, halfW * 2 - 1.4, 0xe8decb)
    b.dot(x, 4.02, 0, 0.72, 0.075, 0.72, 0x5c4632, steel, true)
    b.dot(x, 3.97, 0, 0.54, 0.05, 0.54, 0xffe6b8, glow, true)
    for (const d of [-1, 1]) {
      b.block(x, 3.95, d * (halfW - 0.55), seg + 0.02, 0.34, 0.72, 0x3b2f26, steel)
      b.block(x, 3.76, d * (halfW - 0.88), seg - 0.08, 0.048, 0.08, 0xffe4b3, glow)
      b.block(x, 0.022, d * (halfW - 1.12), seg, 0.02, 0.095, 0x9b7e53, steel)
      b.block(x, 0.02, d * (halfW - 1.32), seg, 0.018, 0.04, 0x453528)
    }
  }
  umedaHangingSign(b, {
    x: start + len * 0.5,
    y: 3.16,
    z: 0,
    w: 4.9,
    h: 0.84,
    rot: -face,
    ceilingY: 4.12,
    theme: 'herbis',
    front: { jp, en, floor: 'B1', arrow: 'up' },
    back: {
      theme: 'umedaTransit',
      jp: '西梅田駅・ガーデンアベニュー',
      en: 'Nishi-Umeda Sta. / Garden Avenue',
      badges: ['Y11'],
      arrow: 'up',
    },
  })
  b.finish()
}
function diamorAisle(g: T.Group, len: number, title: string, start = 14) {
  const b = new Batch(g)
  for (let i = start; i < len; i += 5.32) {
    const [x, z] = localPoint(g.position.x, g.position.z, g.rotation.y, i, 0)
    if (ramps.some((r) => r.from.y === -6 && onRamp(r, x, z, 4.87))) continue
    for (const side of [-1, 1]) {
      const z = side * 4.6
      b.block(i, 3.96, z, 5.32, 0.42, 0.61, 0xe1cda8)
      b.block(i, 3.72, z - side * 0.26, 5.19, 0.083, 0.09, warm, glow)
      b.block(i, 0.019, z - side * 0.56, 5.31, 0.023, 0.127, 0x68503e, solid)
      b.block(i, 0.022, z - side * 0.87, 5.31, 0.024, 0.118, green, steel)
      b.block(i, 0.023, z - side * 0.72, 5.31, 0.021, 0.138, 0xb45e35)
      for (let j = 0; j < 13; j++) {
        const angle = (j * Math.PI) / 13,
          A = ((j + 1) * Math.PI) / 13
        b.pipe(
          i + 2.52 * Math.cos(angle),
          2.78 + 0.92 * Math.sin(angle),
          z,
          i + 2.52 * Math.cos(A),
          2.78 + 0.92 * Math.sin(A),
          z,
          0.094,
          green,
          steel,
          true,
        )
      }
      b.dot(i, 3.44, z, 0.127, 0.37, 0.137, 0xffdfad, glow, true)
    }
    b.block(i, 4.06, 0, 0.127, 0.19, 9.36, 0xc5ad88)
    b.block(i, 3.94, 0, 0.076, 0.04, 6.9, 0xffefd0, glow)
  }
  if (title !== 'マーケットストリート')
    umedaHangingSign(b, {
      x: 23,
      y: 3.21,
      z: 0,
      w: 4.7,
      h: 0.78,
      rot: -face,
      ceilingY: 4.06,
      theme: 'diamor',
      front: { jp: title, en: 'DIAMOR OSAKA', arrow: 'up' },
      back: {
        jp: '円形広場・JR大阪駅',
        en: 'Circular Plaza / JR Osaka Sta.',
        badges: ['JR'],
        arrow: 'up',
      },
    })
  b.finish()
}
function tenants(g: T.Group, n: number) {
  const b = new Batch(g)
  const accent = [0x2a563d, 0x7c4632, 0x264463, 0x3b4d68][n - 1] ?? 0x3b4d68
  for (let x = -46; x <= 44; x += 4) {
    b.block(x, 4.107, 0, 0.077, 0.13, 8.13, steelGray)
    for (const d of [-1, 1]) {
      b.block(x, 4.1, d * 2.64, 3.91, 0.123, 0.38, 0x686a6a, steel)
      b.block(x, 4.02, d * 2.64, 3.62, 0.033, 0.251, 0xf2f9fe, glow)
      b.block(x, 3.96, d * 3.45, 3.96, 0.14, 0.12, accent)
      b.block(x, 0.026, d * 2.97, 3.99, 0.021, 0.086, 0x603b24)
      b.block(x, 0.023, d * 2.75, 3.99, 0.018, 0.042, 0xa88a68)
    }
    if (x % 12 === -2 || x % 12 === 10) {
      b.block(x, 3.73, 0, 2, 0.21, 0.878, 0xb5b4a9)
      for (let i = -6; i < 7; i++) b.block(x + i * 0.124, 3.61, 0, 0.038, 0.036, 0.746, 0x494952, steel)
    }
  }
  for (const sx of [-28, -8, 26]) {
    umedaHangingSign(b, {
      x: sx,
      y: 2.95,
      z: 0,
      w: 4.62,
      h: 0.76,
      rot: -face,
      ceilingY: 4.1,
      theme: 'umedaTransit',
      front: { jp: '大阪駅前第' + n + 'ビル', en: 'Osaka Ekimae Building ' + n, floor: 'B1', arrow: 'up' },
      back: {
        jp: 'ディアモール大阪・JR北新地駅',
        en: 'Diamor Osaka / JR Kitashinchi',
        badges: ['H44'],
        arrow: 'up',
      },
    })
  }
  b.finish()
}

function hanshin(b: Batch) {
  const rng = random(816)
  const names = [
    '洋菓子',
    '和菓子',
    'ベーカリー',
    '銘菓',
    'お弁当',
    '和惣菜',
    '精肉',
    '鮮魚',
    '青果',
    '海苔',
    'グロサリー',
    'ワイン',
    '洋惣菜',
    '寿司',
  ]
  for (const [i, [x, z]] of foodStands.entries()) {
    const color = [0x815439, 0x673635, 0x956c56, 0x4e3530][i % 4]
    b.block(x, 0.47, z, 12.86, 0.94, 4.31, color)
    b.block(x, 0.93, z, 12.92, 0.081, 4.43, pearl)
    b.block(x, 0.998, z, 12.9, 0.046, 4.38, 0xb1a08a)
    b.block(x, 1.31, z, 12.88, 0.671, 4.31, 0xe5f1f1, glass)
    b.block(x, 1.3, z, 12.64, 0.87, 0.62, color)
    for (const d of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        const u = x - 5.69 + j * 1.264
        b.block(u, 1.053, z + d * 1.287, 1.221, 0.059, 1.5, 0xe6cbaa)
        for (let k = 0; k < 4; k++) {
          const h = 0.12 + rng() * 0.21
          const c = [0x9d442b, 0xffcf81, 0xb8c079, 0xe8c9b6, 0x884534, 0xefb294][(i + j + k) % 6]
          b.block(
            u + ((k % 2) - 0.5) * 0.56,
            1.08 + h / 2,
            z + d * (0.964 + 0.628 * Math.floor(k / 2)),
            0.47,
            h,
            0.56,
            c,
          )
          b.block(
            u + ((k % 2) - 0.5) * 0.56,
            1.086 + h,
            z + d * (0.964 + 0.628 * Math.floor(k / 2)),
            0.113,
            0.011,
            0.57,
            0xecdeb9,
          )
        }
        b.block(u, 1.048, z + d * 2.056, 0.34, 0.117, 0.042, 0xffefd4)
        b.block(u, 1.048, z + d * 2.087, 0.19, 0.017, 0.014, 0x904124)
      }
      b.block(x, 1.66, z + d * 2.116, 12.81, 0.062, 0.073, warm, glow)
      b.block(x, d > 0 ? 3.3 : 3.21, z + d * 1.91, 12.83, 0.32, 0.63, 0xe4d9c7)
      b.block(x, 3.153, z + d * 2.101, 4.666, 1.104, 0.254, 0x63442e, steel)
      b.wall(
        x,
        3.153,
        z + d * 2.241,
        4.5,
        1.01,
        d === 1 ? 0 : Math.PI,
        umedaFaceMaterial(
          { jp: names[i], en: 'HANSHIN FOOD HALL', floor: 'B1', align: 'center' },
          4.5,
          1.01,
          'hanshinDept',
          `Hanshin B1 ${names[i]}`,
        ),
      )
      for (const side of [-1, 1])
        b.pipe(x + side * 5.91, 0, z + d * 1.83, x + side * 5.91, 3.4, z + d * 1.83, 0.101, brass, steel)
    }
    contact(b, x, 0, z, 14, 5.9)
  }
  for (let j = 0; j < 20; j++) {
    const z = 185 + j * 2.85
    const span = z > 214 && z < 232 ? 121 : 138
    const open = ramps.find(
      (r) =>
        r.from.y === -6 &&
        r.from.x > 20 &&
        r.to.x < 137 &&
        r.from.x < 137 &&
        r.to.x > 20 &&
        Math.abs(r.from.z - z) < r.w + 1.44 &&
        r.from.z > 183 &&
        r.from.z < 240,
    )
    const runs = open
      ? [
          [20, Math.min(open.from.x, open.to.x) - 0.57],
          [Math.max(open.from.x, open.to.x) + 0.57, 20 + span],
        ]
      : [[20, 20 + span]]
    for (const [from, end] of runs) {
      b.block((from + end) / 2, 4.45, z, end - from, 0.19, 2.846, pearl)
      b.block((from + end) / 2, 4.337, z, end - from, 0.031, 0.059, steelGray)
      for (let x = from + 4; x < end - 2; x += 7) b.block(x, 4.281, z, 3.3, 0.075, 0.172, warm, glow)
    }
  }
  b.block(140, 4.45, 257, 42, 0.16, 31.9, 0xe7e1d7)
  for (let j = 0; j < 7; j++) b.block(140, 4.32, 244 + j * 4.5, 40, 0.079, 0.167, 0xfff1e5, glow)
  umedaHangingSign(b, {
    x: 139,
    y: 3.19,
    z: 255,
    w: 4.8,
    h: 0.8,
    rot: Math.PI,
    ceilingY: 4.45,
    theme: 'hanshinDept',
    front: { jp: 'スナックパーク', en: 'Snack Park', floor: 'B1', arrow: 'up' },
    back: {
      jp: '阪神食品館・大阪メトロ',
      en: 'Hanshin Food Hall / Osaka Metro',
      badges: ['M16', 'T20'],
      arrow: 'up',
    },
  })
  umedaHangingSign(b, {
    x: 74,
    y: 3.34,
    z: 194,
    w: 6.3,
    h: 0.88,
    rot: Math.PI,
    ceilingY: 4.45,
    theme: 'hanshinDept',
    front: { jp: '阪神梅田本店 阪神食品館', en: 'Hanshin Department Store Food Hall', arrow: 'up' },
    back: {
      theme: 'umedaExit',
      jp: '阪神大阪梅田駅・JR大阪駅',
      en: 'Hanshin Osaka-Umeda / JR Osaka Sta.',
      badges: ['HS', 'JR'],
      arrow: 'up',
    },
  })
  b.finish()
}

export function arcades(scene: T.Scene) {
  const parts: { g: T.Group; x: number; z: number; r: number }[] = []
  const origin = { x: 0, z: 0, yaw: 0 }
  function part(name: string, x: number, z: number, r: number, site: Site = origin) {
    const g = new T.Group()
    g.position.set(site.x, -6, site.z)
    g.rotation.y = site.yaw
    g.name = name
    parts.push({ g, x, z, r })
    scene.add(g)
    return g
  }
  const tree = waterTree(part('Water Tree', 449, 319, 134, izumi))
  casualPassage(part('カジュアルストリート', -40, 290, 122, diamond))
  rotunda(part('Diamor rotunda', diamor.x, diamor.z, 123, diamor))
  eastCorners(part('Diamor east corners', diamor.x + 8, diamor.z + 8, 123))
  northPassage(part('Diamor north passage', -4, 214, 114))
  walletWindow(part('DIAMOR and.', -20, 266, 71))
  tableware(part('CocoLe by le-noble', -20, 254, 65))
  westBranch(part('Diamor west branch', -29, 256, 91))
  const desserts = godivaCafe(part('GODIVA café DIAMOR OSAKA', -23, 248, 78, cafeAxis))
  const headwear = southCaps(part('New Era Umeda South', newEra.x, newEra.z, 81, newEra))
  eastMall(part('Whity East Mall', 343, 260, 206, whity))
  marketLights(part('NOMOKA', 468, 279, 94, nomoka))
  avenue(part('Garden Avenue', -356, 167, 354), gardenAvenue)
  hiltonArcade(
    part('Hilton Plaza West B1', -203, 180, 96, hiltonWestSite),
    3,
    21,
    4.6,
    'ヒルトンプラザ ウエスト',
    'HILTON PLAZA WEST',
  )
  hiltonArcade(
    part('Hilton Plaza East B1', -128, 222, 96, hiltonEastSite),
    12,
    34,
    4.1,
    'ヒルトンプラザ イースト',
    'HILTON PLAZA EAST',
  )
  for (const a of ekimae) tenants(part('Ekimae ' + a.n, a.x, a.z, 122, a), a.n)
  for (const [site, len, title, start] of [
    [market, 145, 'マーケットストリート', 29.5],
    [variety, 78, 'バラエティストリート', 14],
  ] as const) {
    diamorAisle(part(title, site.x, site.z, len + 69, site), len, title, start)
  }
  const snow = fashionableGallery(part('ファッショナブルストリート', fashionable.x, fashionable.z, 214, fashionable))
  const concourses = transferArt(scene)
  hanshin(new Batch(part('Hanshin food hall', 84, 216, 148)))
  const labels = storeSigns(shopRuns.flatMap((a) => a.tenants)),
    atlas = printAtlas(scene)
  const pane = glass.clone()
  pane.opacity = 0.146
  pane.side = T.FrontSide
  for (const [i, r] of shopRuns.entries()) {
    const [x, z] = shopCenter(r)
    const site = { x, z, yaw: r.site.yaw + (r.edge > 0 ? Math.PI : 0) }
    const root = part('B1 ' + i, x, z, 62 + r.length / 2, site)
    const shell = new Batch(root),
      stock = new Batch(root),
      prints = new Prints(labels)
    const w = r.length / r.tenants.length
    for (const [j, [name, key]] of r.tenants.entries()) {
      prints.select(name)
      const x = ((j + 0.5) * w - r.length / 2) * (r.edge > 0 ? -1 : 1)
      showroom(shell, stock, prints, pane, key, 300 + i * 7 + j, x, 0, 0, 0, w, 4.14)
    }
    prints.flush(shell, atlas)
    shell.finish(87)
    stock.finish(34)
  }
  return (time: number, p: Pos) => {
    for (const { g, x, z, r } of parts)
      g.visible = p.y < -0.75 && p.y > -11 && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r
    desserts.visible = Math.hypot(p.x + 23, p.z - 248) < 44
    headwear.visible = Math.hypot(p.x - newEra.x, p.z - newEra.z) < 46
    concourses(time, p)
    tree(time)
    snow(time)
  }
}
