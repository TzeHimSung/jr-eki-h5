import * as T from 'three'
import { Batch, contact, glow, onResetArt, steel, warm } from '../../../../core/art.ts'
import { inRing, localPoint, onRamp, rampPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wellTrim } from './depachika.ts'
import { depachikaCases } from './depachikaCases.ts'
import { arcade } from './eastLayout.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { freshCases } from './freshCases.ts'
import {
  basement,
  brands,
  chilledLockers,
  fresh,
  lowerLift,
  marketPlan,
  piers,
} from './hankyuMarketLayout.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'

const pi = Math.PI,
  bronze = 0xae865a,
  coal = 0x352f2b
const downlight = new T.CylinderGeometry(0.435, 0.5, 1, 12)
const column = new T.CylinderGeometry(0.5, 0.5, 1, 24)

const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(geo: G): G {
  ownedGeos.push(geo)
  return geo
}
onResetArt(() => {
  for (const geo of ownedGeos) geo.dispose()
  ownedGeos.length = 0
})

function ensureWinding(pts: T.Vector2[], wantCW: boolean): T.Vector2[] {
  return T.ShapeUtils.isClockWise(pts) === wantCW ? pts : [...pts].reverse()
}

function ceiling(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  const pbr = oscRetailPbr()
  const top = 4.084
  // Strictly FrontSide downward-facing polygon-clipped B2 ceiling (normal -Y via rotateX = +pi/2)
  const roof = new T.Shape(ensureWinding(basement.map(([x, z]) => new T.Vector2(x, z)), false))
  for (const r of marketPlan.ramps) {
    const edge: Point[] = []
    for (const [u, v] of [
      [-1, -0.34],
      [1, -0.34],
      [1, r.length + 0.22],
      [-1, r.length + 0.22],
    ]) {
      const p = rampPoint(r, v, u * (r.w + 0.143))
      edge.push(localPoint(0, 0, -arcade.yaw, p.x - arcade.x, p.z - arcade.z))
    }
    roof.holes.push(new T.Path(ensureWinding(edge.map(([x, z]) => new T.Vector2(x, z)), true)))
    wellTrim(b, r, top)
  }
  const roofGeo = trackGeo(new T.ShapeGeometry(roof))
  b.block(0, top, 0, 1, 1, 1, 0xf6eee2, pbr.matteWhiteCeiling, 0, pi / 2, 0, roofGeo)
  for (let x = -66.26; x < -1; x += 3.59)
    for (let z = 5.01; z < 97; z += 3.55) {
      if (!inRing(basement, x, z)) continue
      const [a, c] = localPoint(arcade.x, arcade.z, arcade.yaw, x, z)
      if (marketPlan.ramps.some((r) => onRamp(r, a, c, 2.37))) continue
      const produce = z > 56,
        spot = produce || x < -36
      if (spot) {
        b.block(x, 3.996, z, 0.062, 0.091, 3.536, coal, steel)
        for (const s of [-1, 1]) {
          const v = z + 0.945 * s
          b.block(x, 3.926, v, 0.098, 0.139, 0.079, bronze, steel)
          b.block(x, 3.815, v, 0.212, 0.232, 0.212, coal, steel, 0, 0, s * 0.268, downlight)
          b.block(x + s * 0.031, 3.698, v, 0.176, 0.021, 0.176, 0xfff2d0, glow, 0, 0, s * 0.268, downlight)
        }
      } else {
        for (const s of [-1, 1]) b.block(x + 0.563 * s, 4.029, z, 0.336, 0.124, 1.966, 0xffedd0, glow)
      }
      if (produce) {
        for (let j = -4; j <= 4; j++)
          fine.block(x + 0.371 * j, 4.043, z, 0.266, 0.072, 3.523, 0xf2e0c8, pbr.warmOak)
      } else if (Math.floor(x / 3.59) % 3 === 0) {
        fine.block(x - 1, 4.017, z, 1.285, 0.101, 0.337, 0x827667, steel)
        for (let j = -2; j <= 2; j++)
          fine.block(x - 1, 3.962, z + j * 0.066, 1.233, 0.027, 0.026, 0xffffff, pbr.brushedAluminum)
      }
    }
  b.finish(108)
  fine.finish(49)
}
function perimeter(g: T.Group) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  wallRuns(basement, (x, z, yaw, w) => {
    b.block(x, 2.047, z, w + 0.123, 4.13, 0.161, 0xf6eee2, pbr.champagneLimestone, yaw)
    for (const h of [0.115, 0.261, 3.53, 3.72]) {
      b.block(
        x,
        h,
        z,
        w + 0.049,
        h < 0.2 ? 0.22 : 0.047,
        0.211,
        h === 3.72 ? warm : bronze,
        h === 3.72 ? glow : steel,
        yaw,
      )
    }
    const n = Math.ceil(w / 1.83)
    for (let i = 0; i < n; i++) {
      const [u, v] = localPoint(x, z, yaw, w * (i / n - 0.5), 0)
      b.block(u, 1.91, v, 0.023, 3.29, 0.203, 0x695339, steel, yaw)
    }
  })
  for (const [x, z] of piers) {
    b.block(x, 2.042, z, 0.784, 4.084, 0.785, 0xeee6d8, pbr.travertine, 0, 0, 0, column)
    b.block(x, 0.151, z, 0.806, 0.294, 0.81, bronze, steel, 0, 0, 0, column)
    for (const y of [2.32, 3.367, 3.689])
      b.block(x, y, z, 0.829, 0.067, 0.831, 0x68503c, steel, 0, 0, 0, column)
    b.block(x, 3.532, z, 0.797, 0.276, 0.797, 0xffe7bf, glow, 0, 0, 0, column)
    contact(b, x, 0.014, z, 2.57, 2.57)
  }
  const { x, z } = lowerLift
  b.block(x, 2.042, z, 4.78, 4.084, 3.61, 0xc8b69c, pbr.travertine)
  for (const d of [-1, 1]) {
    const u = x + 1.133 * d
    b.block(u, 1.283, z - 1.819, 2.132, 2.56, 0.106, coal, steel)
    for (const c of [-1, 1]) b.block(u + 0.467 * c, 1.219, z - 1.888, 0.908, 2.43, 0.052, 0xceb282, steel)
    b.block(u, 2.747, z - 1.834, 0.414, 0.081, 0.082, warm, glow)
  }
  b.wall(
    x,
    3.219,
    z - 1.842,
    4,
    0.778,
    pi,
    umedaFaceMaterial(
      { jp: 'JR側  エレベーター', en: 'ELEVATORS', floor: 'B2', icons: ['elevator'], align: 'center' },
      4,
      0.778,
      'hankyuDept',
      'Hankyu B2 lift',
    ),
  )
  const lock = chilledLockers
  b.block(lock.x, 1.204, lock.z, 0.824, 2.406, 4.17, 0x44615f, steel)
  b.wall(
    lock.x + 0.427,
    2.142,
    lock.z,
    3.08,
    0.471,
    lock.yaw,
    umedaFaceMaterial(
      { jp: '冷蔵コインロッカー', en: 'Refrigerated Lockers', icons: ['locker'], align: 'center' },
      3.08,
      0.471,
      'bus',
      'Hankyu B2 lockers',
    ),
  )
  for (let i = -4; i <= 4; i++)
    for (let j = 0; j < 4; j++) {
      const h = 0.316 + j * 0.441,
        v = lock.z + i * 0.445
      b.block(lock.x + 0.419, h, v, 0.035, 0.424, 0.43, 0xe5edeb, steel)
      b.block(lock.x + 0.438, h, v + 0.133, 0.018, 0.194, 0.086, 0x3b524f, steel)
      b.block(
        lock.x + 0.449,
        h + 0.05,
        v + 0.133,
        0.013,
        0.022,
        0.054,
        (i + j) % 4 ? 0x84f4bd : 0xffb482,
        glow,
      )
      b.block(lock.x + 0.439, h + 0.168, v - 0.134, 0.012, 0.042, 0.083, 0x466876, steel)
    }
  b.finish(129)
}

function departments(g: T.Group) {
  const b = new Batch(g)
  for (const [x, z, name, en, yaw, width] of [
    [-39.24, 19.62, 'コミューナルフードマーケット', 'COMMUNAL FOOD MARKET', 0.581, 5.832],
    [-36.48, 43.29, 'ワールドフードマーケット', 'WORLD FOOD MARKET', 0, 5.162],
    [-51.91, 45.35, '和洋酒', 'Sake / Wines', pi / 2, 3.707],
    [-11.27, 42.64, '銘品・銘茶', 'Japanese Specialties / Tea', 0, 4.46],
    [-11.85, 66.92, '鮮魚', 'Fresh Seafood', 0, 3.792],
    [-45.83, 62.24, '精肉', 'Meat', pi, 3.816],
    [-31.66, 66.67, '野菜・果物', 'Produce / Fruit', pi, 4.511],
  ] as const) {
    umedaHangingSign(b, {
      x,
      y: 3.121,
      z,
      w: width,
      h: 0.78,
      rot: yaw,
      ceilingY: 4.084,
      theme: 'hankyuDept',
      front: { jp: name, en, align: 'center' },
    })
  }
  b.finish(113)
}

export function hankyuMarket(scene: T.Scene) {
  const hall = new T.Group()
  hall.name = 'Hankyu market B2'
  hall.position.set(arcade.x, -12, arcade.z)
  hall.rotation.y = arcade.yaw
  scene.add(hall)
  const soffit = new T.Group()
  soffit.name = 'Hankyu B2 soffit'
  hall.add(soffit)
  ceiling(soffit)
  perimeter(hall)
  departments(hall)
  depachikaCases(hall, brands)
  freshCases(hall, fresh)
  return (p: Pos) => {
    hall.visible =
      p.y < -5.9 &&
      Math.hypot(p.x - 229, p.z - 77) < 143 &&
      (p.y < -6 || marketPlan.ramps.some((r) => onRamp(r, p.x, p.z, 22)))
  }
}
