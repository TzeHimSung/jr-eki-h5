import * as T from 'three'
import { Batch, contact, glow, onResetArt, steel, solid, warm } from '../../../../core/art.ts'
import { inRing, localPoint, onRamp, rampPoint, type Point, type Pos, type Ramp } from '../../../../core/world.ts'
import { arcade } from './eastLayout.ts'
import {
  entries,
  foodCases,
  foodEdges,
  foodLifts,
  foodOutline,
  foodPiers,
  foodPlan,
  sunRows,
} from './depachikaLayout.ts'
import { depachikaCases } from './depachikaCases.ts'
import { marketPlan } from './hankyuMarketLayout.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { showcases } from '../interiors/showcases.ts'
import { umedaFaceMaterial, umedaHangingSign, type OperatorBadgeId } from '../../signage/index.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'

const pi = Math.PI,
  gilding = 0xbc9052,
  ebony = 0x3e2a23
const HANKYU_B1_CEIL_LOCAL_Y = 3.85
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const flared = new T.CylinderGeometry(0.51, 0.32, 1, 24)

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

export type WellHolePad = { readonly side: number; readonly start: number; readonly end: number }
const DEFAULT_WELL_PAD: WellHolePad = { side: 0.143, start: 0.34, end: 0.22 }
const B1_WELL_PAD: WellHolePad = { side: 0.24, start: 0.72, end: 0.34 }

const outside: Record<number, [string, string, readonly OperatorBadgeId[]]> = {
  1: ['大阪メトロ 谷町線', 'Higashi-Umeda Station', ['T20']],
  2: ['阪神電車・御堂筋線', 'Hanshin Railway / Midosuji Line', ['HS', 'M16']],
  3: ['大阪メトロ 御堂筋線', 'Umeda Station', ['M16']],
  5: ['阪急電車・JR大阪駅', 'Hankyu Railway / JR Osaka Station', ['HK', 'JR']],
  6: ['ホワイティうめだ', 'Whity Umeda', []],
}
function perimeter(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  const pbr = oscRetailPbr()
  const pane = archGlass()
  for (const { x, z, length: w, yaw, open } of foodEdges) {
    const at = (u: number, d: number) => localPoint(x, z, yaw, u, d)
    const piece = (
      u: number,
      h: number,
      d: number,
      W: number,
      H: number,
      D: number,
      color: number,
      mat: T.Material = solid,
      dst = b,
    ) => {
      const [X, Z] = at(u, d)
      dst.block(X, h, Z, W, H, D, color, mat, yaw)
    }
    if (!open) {
      piece(0, 2.14, 0, w + 0.02, 4.281, 0.185, 0xf6ede0, pbr.champagneLimestone)
      for (const h of [0.115, 0.249, 3.54, 3.69])
        piece(0, h, 0, w, h === 0.115 ? 0.23 : 0.047, 0.218, h === 0.115 ? ebony : gilding, steel)
      const n = Math.ceil(w / 1.29)
      for (let j = 0; j < n; j++)
        piece((j / n - 0.5) * w, 1.916, 0, 0.022, 3.27, 0.202, 0x88735d, steel, fine)
      continue
    }
    const { number } = entries.find((e) => e.x === x && e.z === z)!
    const [jp, en, badges] = outside[number]
    piece(0, 3.429, 0, w, 1.761, 0.452, 0xc2b0a4, pbr.darkCharcoalFrame)
    for (const h of [2.585, 3.72]) {
      piece(0, h, 0, w, 0.092, 0.557, 0xa2743e, steel)
      piece(0, h - 0.056, 0, w - 0.17, 0.025, 0.49, 0xffe6b4, glow)
    }
    for (const d of [-1, 1]) {
      const [X, Z] = at(0, d * 0.239)
      const signW = w - 0.345
      b.wall(
        X,
        3.142,
        Z,
        signW,
        0.98,
        d > 0 ? yaw : yaw + pi,
        d > 0
          ? umedaFaceMaterial(
              {
                jp: '阪急うめだ本店',
                en: 'HANKYU UMEDA · B1 Food',
                exitCode: String(number),
              },
              signW,
              0.98,
              'hankyuDept',
              `Depachika entry ${number} in`,
            )
          : umedaFaceMaterial(
              {
                jp,
                en,
                exitCode: String(number),
                badges,
              },
              signW,
              0.98,
              'umedaExit',
              `Depachika entry ${number} out`,
            ),
      )
      const outer = d * (w * 0.5 - 0.095)
      piece(outer, 1.323, 0, 0.198, 2.648, 0.479, gilding, steel)
      piece(outer - d * 0.237, 1.278, 0.001, 0.389, 2.52, 0.085, ARCH_GLASS_COLOR, pane)
      piece(outer - d * 0.447, 1.277, 0.001, 0.046, 2.531, 0.091, ebony, steel)
      piece(outer - d * 0.378, 1.04, 0.001, 0.026, 0.682, 0.139, gilding, steel)
    }
    piece(0, 0.015, 0, w - 0.372, 0.039, 0.647, 0x584c40, steel)
    for (let j = -3; j <= 3; j++) piece(0, 0.037, j * 0.086, w - 0.398, 0.016, 0.017, gilding, steel, fine)
  }
  for (const { x, z, yaw, area } of foodLifts) {
    const at = (u: number, v: number) => localPoint(x, z, yaw, u, v)
    b.block(x, HANKYU_B1_CEIL_LOCAL_Y / 2, z, 4.779, HANKYU_B1_CEIL_LOCAL_Y, 3.507, 0xc2b29c, pbr.travertine, yaw)
    for (const d of [-1, 1]) {
      const [X, Z] = at(0, 1.759 * d)
      b.wall(
        X,
        3.29,
        Z,
        3.9,
        0.743,
        yaw + (d === 1 ? 0 : pi),
        umedaFaceMaterial(
          { jp: area + '  エレベーター', en: 'ELEVATORS', floor: 'B1', icons: ['elevator'], align: 'center' },
          3.9,
          0.743,
          'hankyuDept',
          `Depachika lift ${area}`,
        ),
      )
      for (const side of [-1, 1]) {
        const [U, V] = at(1.126 * side, 1.781 * d)
        b.block(U, 1.277, V, 2.087, 2.588, 0.103, ebony, steel, yaw)
        for (const leaf of [-1, 1]) {
          const [u, v] = at(1.126 * side + 0.467 * leaf, 1.839 * d)
          b.block(u, 1.214, v, 0.915, 2.41, 0.027, 0xc39766, steel, yaw)
        }
        const [u, v] = at(1.126 * side, 1.78 * d)
        b.block(u, 2.737, v, 0.431, 0.093, 0.059, warm, glow, yaw)
      }
    }
    contact(b, x, 0.012, z, 5.7, 4.54)
  }
  b.finish(151)
  fine.finish(53)
}

// The visible wall of a shaft bridges the clearance between the bottom
// of the suspended ceiling and the structural floor of the level above,
// strictly outside the exact ceiling cutout opening with zero overlap.
export function wellTrim(b: Batch, r: Ramp, ceiling: number, pad: WellHolePad = DEFAULT_WELL_PAD) {
  const pbr = oscRetailPbr()
  const yaw = Math.atan2(r.dx, r.dz) - arcade.yaw
  const [fromU, fromV] = localPoint(0, 0, -arcade.yaw, r.from.x - arcade.x, r.from.z - arcade.z)
  const hw = r.w + pad.side
  const z0 = -pad.start
  const z1 = r.length + pad.end
  addWellCollar(b, {
    x0: -hw,
    x1: hw,
    z0,
    z1,
    yLo: ceiling - 0.015,
    yHi: 6.002,
    thickness: 0.12,
    outset: 0.02,
    wallColor: 0xf4eadc,
    wallMaterial: archPlasterMat(),
    trimColor: 0xffffff,
    trimMaterial: pbr.brushedBronze,
    origin: { x: fromU, z: fromV, yaw },
  })
  // Warm cove glow strip strictly outside the opening, tucked cleanly under bottom trim
  const glowY = ceiling - 0.036
  const glowLen = z1 - z0 - 0.12
  const zMid = (z0 + z1) / 2
  for (const side of [-1, 1]) {
    const [gx, gz] = localPoint(fromU, fromV, yaw, side * (hw + 0.08), zMid)
    b.block(gx, glowY, gz, 0.045, 0.028, glowLen, warm, glow, yaw)
  }
}

function ceiling(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  const pbr = oscRetailPbr()
  const ceilY = HANKYU_B1_CEIL_LOCAL_Y

  // Seamless downward-facing FrontSide polygon-clipped B1 ceiling with crisp escalator well holes
  // matching soffits.json camera clearances (eliminates legacy jagged grid holes & floating well trims).
  const roofShape = new T.Shape(ensureWinding(foodOutline.map(([u, v]) => new T.Vector2(u, v)), false))
  for (const r of foodPlan.ramps) {
    const holePts: Point[] = [
      [-1, -B1_WELL_PAD.start],
      [1, -B1_WELL_PAD.start],
      [1, r.length + B1_WELL_PAD.end],
      [-1, r.length + B1_WELL_PAD.end],
    ].map(([s, t]) => {
      const p = rampPoint(r, t, s * (r.w + B1_WELL_PAD.side))
      return localPoint(0, 0, -arcade.yaw, p.x - arcade.x, p.z - arcade.z)
    })
    roofShape.holes.push(new T.Path(ensureWinding(holePts.map(([u, v]) => new T.Vector2(u, v)), true)))
    wellTrim(b, r, ceilY, B1_WELL_PAD)
  }
  const roofGeo = trackGeo(new T.ShapeGeometry(roofShape))
  b.block(0, ceilY, 0, 1, 1, 1, 0xf8f0e4, pbr.matteWhiteCeiling, 0, pi / 2, 0, roofGeo)

  const spot = (x: number, z: number) => {
    b.block(x, ceilY - 0.025, z, 0.179, 0.04, 0.179, 0x634735, steel, 0, 0, 0, cylinder)
    b.block(x, ceilY - 0.056, z, 0.134, 0.026, 0.134, 0xffeac1, glow, 0, 0, 0, cylinder)
  }
  // Recessed spotlights & air grilles anchored cleanly to the seamless 3.85 m ceiling, outside wells.
  for (let u = -65; u < 42; u += 4.01)
    for (let v = 10.1; v < 139; v += 3.97) {
      if (![-1.4, 1.4].every((x) => [-1.4, 1.4].every((z) => inRing(foodOutline, u + x, v + z)))) continue
      const [x, z] = localPoint(arcade.x, arcade.z, arcade.yaw, u, v)
      if (foodPlan.ramps.some((r) => r.from.y === -6 && onRamp(r, x, z, 1.65))) continue
      for (const d of [-1, 1]) {
        spot(u + 1.054, v + d * 1.19)
        spot(u - 1.05, v + d * 1.19)
      }
      if (Math.round((u + 65) / 4.01) % 3 === 1 && Math.round(v / 3.97) % 2 === 1) {
        fine.block(u, ceilY - 0.032, v, 1.647, 0.058, 0.51, 0x776859, steel)
        for (let k = -3; k <= 3; k++)
          fine.block(u, ceilY - 0.072, v + k * 0.066, 1.552, 0.028, 0.035, 0xe0ceb4, steel)
      }
    }
  for (const [x, z] of foodPiers) {
    b.block(x, 1.92, z, 0.835, 3.84, 0.839, 0xead8ba, pbr.travertine, 0, 0, 0, cylinder)
    b.block(x, 0.142, z, 0.873, 0.286, 0.873, 0x564136, steel, 0, 0, 0, cylinder)
    b.block(x, 3.594, z, 1.229, 0.512, 1.226, 0xf8f0e2, pbr.champagneLimestone, 0, 0, 0, flared)
    for (const y of [0.31, 2.43, 3.173, 3.361, 3.647])
      b.block(
        x,
        y,
        z,
        y > 3.5 ? 1.154 : 0.881,
        0.056,
        y > 3.5 ? 1.154 : 0.881,
        gilding,
        steel,
        0,
        0,
        0,
        cylinder,
      )
    b.block(x, 3.24, z, 0.878, 0.1, 0.878, 0xffdfaa, glow, 0, 0, 0, cylinder)
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6
      fine.block(
        x + 0.424 * Math.sin(a),
        1.397,
        z + 0.424 * Math.cos(a),
        0.022,
        2.108,
        0.027,
        0x826042,
        steel,
        a,
      )
    }
    contact(b, x, 0.014, z, 2.5, 2.5)
  }
  umedaHangingSign(b, {
    x: -3.8,
    y: 3.091,
    z: 64.41,
    w: 4.73,
    h: 0.78,
    rot: -pi / 2,
    ceilingY: ceilY,
    theme: 'hankyuDept',
    front: {
      jp: '海外お客様カウンター',
      en: 'International Customer Service',
      icons: ['info'],
      arrow: 'up',
    },
    back: {
      jp: '食品  和洋菓子・惣菜',
      en: 'Food / Sweets / Deli',
      arrow: 'up',
    },
  })
  umedaHangingSign(b, {
    x: -28.84,
    y: 3.046,
    z: 76.2,
    w: 4.443,
    h: 0.76,
    rot: pi,
    ceilingY: ceilY,
    theme: 'hankyuDept',
    front: { jp: '惣菜・弁当', en: 'Deli / Bento', arrow: 'up' },
    back: { jp: '和菓子・洋菓子', en: 'Sweets', arrow: 'up' },
  })
  umedaHangingSign(b, {
    x: -36.69,
    y: 3.111,
    z: 44.8,
    w: 4.37,
    h: 0.76,
    rot: 0,
    ceilingY: ceilY,
    theme: 'hankyuDept',
    front: { jp: '和洋菓子・パン', en: 'Sweets / Bakery', align: 'center' },
  })
  b.finish(122)
  fine.finish(42)
}

function arcadeLights(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Hankyu Sun Plaza arcade'
  g.position.y = -6
  scene.add(g)
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const runs = [
    [199.74, 29.82, 296, 29],
    [296, 29, 345.32, 40.12],
  ]
  for (const [x, z, X, Z] of runs) {
    const w = Math.hypot(X - x, Z - z),
      angle = Math.atan2(z - Z, X - x)
    const n = Math.ceil(w / 3.456),
      pitch = w / n
    const at = (u: number, v: number) => localPoint(x, z, angle, u, v)
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) * pitch,
        [a, c] = at(u, 0)
      b.block(a, 4.009, c, pitch, 0.389, 8.61, 0xf2e6d8, pbr.matteWhiteCeiling, angle)
      for (const d of [-1, 1]) {
        const [h, j] = at(u, 3.17 * d)
        b.block(h, 3.795, j, pitch, 0.184, 0.352, 0xeadbc8, pbr.champagneLimestone, angle)
        b.block(h, 3.718, j, pitch - 0.014, 0.086, 0.163, warm, glow, angle)
        const [p, q] = at(u, d * 0.741)
        if (k % 3 === 1) b.block(p, 3.747, q, 2.213, 0.144, 1.442, 0xfff4da, glow, angle)
        else b.block(p, 3.765, q, 0.211, 0.142, 0.211, 0xffeac9, glow, 0, 0, 0, cylinder)
      }
    }
  }
  for (const [x, z, yaw] of [
    [210.43, 29.26, -pi / 2],
    [256.26, 29.4, -pi / 2],
    [328.41, 36.13, -pi / 2 - 0.22],
  ]) {
    umedaHangingSign(b, {
      x,
      y: 3.055,
      z,
      w: 4.89,
      h: 0.78,
      rot: yaw,
      ceilingY: 4.01,
      theme: 'whity',
      front: { jp: '阪急サン広場・ホワイティうめだ', en: 'Sun Plaza / Whity Umeda', arrow: 'up' },
      back: {
        theme: 'metro',
        jp: '地下鉄 御堂筋線・JR大阪駅',
        en: 'Midosuji Line / JR Osaka Station',
        badges: ['M16', 'JR'],
        arrow: 'up',
      },
    })
  }
  b.finish(132)
  return g
}

export function depachika(scene: T.Scene) {
  const hall = new T.Group()
  hall.name = 'Hankyu food hall B1'
  hall.position.set(arcade.x, -6, arcade.z)
  hall.rotation.y = arcade.yaw
  scene.add(hall)
  const soffit = new T.Group()
  soffit.name = 'Hankyu B1 soffit'
  hall.add(soffit)
  perimeter(hall)
  ceiling(soffit)
  depachikaCases(hall, foodCases)
  const sun = arcadeLights(scene)
  const bays = showcases(scene, sunRows, 'Hankyu Sun Plaza')
  return (p: Pos) => {
    hall.visible =
      Math.hypot(p.x - 229, p.z - 96) < 175 &&
      ((p.y < 0 && p.y >= -6) ||
        (p.y < -6 && marketPlan.ramps.some((r) => onRamp(r, p.x, p.z, 22))) ||
        (p.y >= 0 && p.y < 3.0 && foodPlan.ramps.some((r) => onRamp(r, p.x, p.z, 24))))
    sun.visible = p.y < 0 && p.y > -10 && Math.hypot(p.x - 274, p.z - 29) < 165
    bays(p)
  }
}
