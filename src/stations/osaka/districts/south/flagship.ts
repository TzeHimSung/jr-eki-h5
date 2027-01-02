import * as T from 'three'
import { Batch, contact, glow, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, inRing, onRamp, type Point, type Pos } from '../../../../core/world.ts'
import { arcade, hankyu } from '../east/eastLayout.ts'
import {
  columns,
  counters,
  department,
  flagship,
  flagshipEdges,
  flagshipRows,
  shafts,
} from './flagshipLayout.ts'
import { flagshipTower } from './flagshipTower.ts'
import {
  HANKYU_2F_CEIL_CUTS_UV,
  HANKYU_LIFT_SHAFT_UV,
  inAnyLocalBox,
  localBoxRingUV,
  type LocalBox,
} from './hankyuMidCore.ts'
import { worldToHankyu } from './hankyuUpperLinks.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { showcases } from '../interiors/showcases.ts'
import { shibataSite } from '../east/shibata.ts'
import type { Site } from '../../../../kit/floorplan.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass, drawPortalThreshold } from '../../station/portalKit.ts'

const pi = Math.PI,
  bronze = 0xa07d50,
  dark = 0x382923
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const ring = new T.TorusGeometry(0.46, 0.031, 6, 20)

// Unified Hankyu 1F & 2F clear ceiling heights (strictly above all 1F/2F showcases <= 5.18 m
// and above hankyuDeptLift portal height 5.32 m, eliminating the legacy 2F quadruple ceiling sandwich).
const HANKYU_1F_CEIL_Y = 5.34
const HANKYU_2F_CEIL_Y = 11.34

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

function makeCeilingGeoUV(outer: readonly Point[], holes: readonly LocalBox[]): T.ShapeGeometry {
  const shape = new T.Shape(ensureWinding(outer.map(([u, v]) => new T.Vector2(u, v)), false))
  for (const cut of holes) {
    shape.holes.push(new T.Path(ensureWinding(localBoxRingUV(cut).map(([u, v]) => new T.Vector2(u, v)), true)))
  }
  return trackGeo(new T.ShapeGeometry(shape))
}

function get1fEscalatorCutsUV(): LocalBox[] {
  return flagship.ramps
    .filter((r) => r.from.y === 0)
    .map((r) => {
      const f = worldToHankyu(r.from.x, r.from.z)
      const t = worldToHankyu(r.to.x, r.to.z)
      const alongV = Math.abs(t[0] - f[0]) < 0.05
      const sidePad = 0.16
      const startPad = 0.24
      const endPad = 0.16
      if (alongV) {
        const dir = Math.sign(t[1] - f[1]) || 1
        const vA = f[1] - dir * startPad
        const vB = t[1] + dir * endPad
        return {
          u0: f[0] - r.w - sidePad,
          u1: f[0] + r.w + sidePad,
          v0: Math.min(vA, vB),
          v1: Math.max(vA, vB),
        }
      }
      const dir = Math.sign(t[0] - f[0]) || 1
      const uA = f[0] - dir * startPad
      const uB = t[0] + dir * endPad
      return {
        u0: Math.min(uA, uB),
        u1: Math.max(uA, uB),
        v0: f[1] - r.w - sidePad,
        v1: f[1] + r.w + sidePad,
      }
    })
}

function arches(g: T.Group) {
  const b = new Batch(g),
    detail = new Batch(g)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const pane = archGlass()
  for (const { x, y, z, length: w, yaw, open } of flagshipEdges) {
    const strip = (
      u: number,
      h: number,
      v: number,
      W: number,
      H: number,
      D: number,
      tint: number,
      m: T.Material = solid,
      batch = b,
    ) => {
      const [X, Z] = localPoint(x, z, yaw, u, v)
      batch.block(X, y + h, Z, W, H, D, tint, m, yaw)
    }
    strip(0, 5.524, 0.147, w + 0.095, 0.87, 0.742, 0xf6eee0, pbr.champagneLimestone)
    strip(0, 5.051, 0.38, w + 0.078, 0.146, 0.71, dark, steel)
    strip(0, 4.94, 0.642, w + 0.078, 0.076, 0.144, warm, glow)
    if (open) {
      if (x > -16 && x < -15 && z < 101) continue
      strip(0, 4.182, 0, w, 1.64, 0.132, 0xe8d4b2, pbr.brushedBronze)
      const [a, c] = localPoint(x, z, yaw, 0, 0.131)
      const signW = Math.min(w - 0.18, 6.63)
      b.wall(
        a,
        y + 4.177,
        c,
        signW,
        1.265,
        yaw,
        umedaFaceMaterial(
          { jp: '阪急うめだ本店', en: 'HANKYU UMEDA MAIN STORE', align: 'center' },
          signW,
          1.265,
          'hankyuDept',
          'Hankyu flagship lintel',
        ),
      )
      strip(0, 3.284, 0, w, 0.149, 1.57, 0x51443b, steel)
      strip(0, 3.186, 0, w - 0.07, 0.055, 1.418, 0xffe3bb, glow)
      drawPortalThreshold(b, {
        x,
        y,
        z,
        yaw,
        width: w,
        doorHeight: 2.62,
        topHeight: 3.15,
        depth: 0.34,
        frameColor: 0x3c342b,
        accentColor: 0xc8b282,
        doors: 'open-in',
        transom: true,
        mat: true,
        downlight: true,
      })
      continue
    }
    const inner = Math.abs(x + 15.27) < 0.03
    if (inner) {
      strip(0, 2.67, 0, w, 5.34, 0.187, 0xb89c82, plaster)
      for (let j = 0; j < w; j += 0.47)
        strip(j - w / 2, 2.54, -0.116, 0.024, 5.08, 0.061, 0xc09560, steel, detail)
      continue
    }
    strip(0, 2.54, 0, w, 5.08, 0.043, ARCH_GLASS_COLOR, pane)
    strip(0, 0.261, 0.07, w, 0.52, 0.23, 0xd8c4aa, pbr.brushedBronze)
    const bays = Math.ceil(w / 5.75),
      width = w / bays
    for (let k = 0; k < bays; k++) {
      const u = (k + 0.5) * width - w / 2
      strip(u - width * 0.491, 2.67, 0.01, 0.439, 5.34, 0.421, 0xf6eee0, pbr.champagneLimestone)
      for (const d of [-1, 1]) {
        strip(u + d * width * 0.445, 2.43, 0.021, 0.1, 4.76, 0.215, dark, steel)
        strip(u + d * width * 0.134, 2.11, 0.033, 0.068, 3.534, 0.149, bronze, steel)
      }
      strip(u, 3.47, 0, width - 0.232, 0.155, 0.214, dark, steel)
      strip(u, 1.238, 0.034, width - 0.241, 0.065, 0.18, bronze, steel)
      if (width > 3) {
        for (let j = 0; j < 16; j++) {
          const arc = (a: number): [number, number, number] => {
            const [X, Z] = localPoint(x, z, yaw, u + width * 0.444 * Math.cos(a), 0.131)
            return [X, y + 3.461 + 1.254 * Math.sin(a), Z]
          }
          detail.pipe(...arc((j * pi) / 16), ...arc(((j + 1) * pi) / 16), 0.104, bronze, steel, true)
        }
        strip(u, 4.704, 0, width * 0.228, 0.094, 0.232, warm, glow)
      }
    }
  }
  for (const [x, z] of columns) {
    b.block(x, 5.67, z, 0.752, 11.34, 0.752, 0xf6eedf, pbr.champagneLimestone)
    for (const y of [0, 6]) {
      b.block(x, y + 0.213, z, 0.786, 0.424, 0.786, 0xffffff, pbr.brushedBronze)
      b.block(x, y + 5.05, z, 0.883, 0.55, 0.881, 0x674527, steel)
      for (const dir of [-1, 1]) b.block(x + dir * 0.39, y + 3.61, z, 0.043, 1.81, 0.136, warm, glow)
      contact(b, x, y + 0.015, z, 3.28, 3.28)
    }
  }
  for (const [x, z] of shafts) {
    b.block(x, 5.67, z, 2.96, 11.34, 4.01, 0xd8cbc2, pbr.darkCharcoalFrame)
    for (const y of [0, 6])
      for (const d of [-1, 1]) {
        b.block(x + 1.509 * d, y + 1.417, z, 0.081, 2.823, 3.25, 0xffffff, pbr.brushedBronze)
        for (const dir of [-1, 1])
          b.block(x + d * 1.561, y + 1.31, z + 0.651 * dir, 0.062, 2.607, 1.287, 0xf4e0be, pbr.brushedBronze)
        b.block(x + d * 1.568, y + 2.927, z, 0.061, 0.152, 0.726, warm, glow)
        b.wall(
          x + d * 1.57,
          y + 3.56,
          z,
          2.468,
          0.472,
          (d * pi) / 2,
          umedaFaceMaterial(
            {
              jp: 'エレベーター',
              en: 'ELEVATOR',
              floor: y === 0 ? '1F' : '2F',
              icons: ['elevator'],
              align: 'center',
            },
            2.468,
            0.472,
            'hankyuDept',
            `Hankyu elevator ${y === 0 ? '1F' : '2F'}`,
          ),
        )
      }
  }
  b.finish(239)
  detail.finish(109)
}

function countersArt(g: T.Group, y: number) {
  const b = new Batch(g),
    stock = new Batch(g),
    rng = random(32186)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const lid = archGlass()
  const beauty = y === 6
  const ceilY = beauty ? HANKYU_2F_CEIL_Y : HANKYU_1F_CEIL_Y
  for (const [i, { x, z, width: w, name }] of counters.filter((a) => a.y === y).entries()) {
    const darkCounter = beauty && i % 2 === 1
    const baseMat = darkCounter
      ? pbr.darkCharcoalFrame
      : beauty
        ? pbr.champagneLimestone
        : pbr.warmOak
    const baseTint = darkCounter ? 0xd0ccc8 : beauty ? 0xf8f2e6 : 0xf0dfc8
    b.block(x, y + 0.514, z, 1.996, 0.936, w - 0.119, baseTint, baseMat)
    b.block(x, y + 0.108, z, 2.04, 0.197, w - 0.084, 0x3c3028, steel)
    b.block(x, y + 0.989, z, 2.061, 0.069, w, 0xfaf2e4, pbr.champagneLimestone)
    if (!beauty) b.block(x, y + 1.267, z, 2.032, 0.49, w - 0.143, ARCH_GLASS_COLOR, lid)
    for (const side of [-1, 1]) {
      b.block(x + 0.991 * side, y + 0.92, z, 0.049, 0.04, w - 0.16, 0xffdfae, glow)
      b.block(x + 0.166 * side, y + 2.125, z, 0.068, 2.273, 3.637, baseTint, baseMat)
      b.wall(
        x + 0.203 * side,
        y + 2.872,
        z,
        3.44,
        0.728,
        (side * pi) / 2,
        umedaFaceMaterial(
          { jp: name, align: 'center' },
          3.44,
          0.728,
          beauty ? 'lucua' : 'hankyuDept',
          `Hankyu counter ${name}`,
        ),
      )
      for (let j = -8; j <= 8; j++) {
        const v = z + j * 0.412,
          u = x + 0.646 * side
        stock.block(u, y + 1.071, v, 0.559, 0.089, 0.379, beauty ? 0x202020 : 0x563638)
        if (beauty) {
          for (let k = -1; k <= 1; k++) {
            const a = u + 0.167 * k,
              tip = y + 1.325 + rng() * 0.123
            stock.block(
              a,
              y + 1.216,
              v,
              0.111,
              0.204,
              0.117,
              k === 0 ? 0xb23c47 : 0xe4c6a2,
              solid,
              0,
              0,
              0,
              drum,
            )
            stock.block(a, tip - 0.042, v, 0.104, 0.124, 0.115, bronze, steel, 0, 0, 0, drum)
          }
        } else {
          stock.block(u, y + 1.197, v, 0.184, 0.169, 0.239, 0x443533)
          stock.block(
            u + side * 0.132,
            y + 1.232,
            v,
            0.143,
            0.142,
            0.106,
            0xf1d895,
            steel,
            pi / 2,
            0,
            0,
            ring,
          )
          stock.dot(u + 0.142 * side, y + 1.172, v, 0.031, 0.042, 0.033, 0xffe2ad, glow, true)
        }
      }
    }
    for (const side of [-1, 1]) b.block(x, y + 1.872, z + side * 1.801, 0.41, 2.773, 0.071, bronze, steel)
    contact(b, x, y + 0.011, z, 3.147, w + 0.91)
  }

  // Single seamless downward-facing FrontSide architectural ceiling for 1F (y = 5.34) & 2F (y = 11.34)
  // with clean escalator & lift cutouts + airtight addWellCollar plenums (eliminating 2F quadruple ceiling sandwich).
  const escalCuts = beauty ? HANKYU_2F_CEIL_CUTS_UV : get1fEscalatorCutsUV()
  const allCeilHoles: LocalBox[] = [...escalCuts, HANKYU_LIFT_SHAFT_UV]
  const ceilGeo = makeCeilingGeoUV(department, allCeilHoles)
  b.block(0, ceilY, 0, 1, 1, 1, 0xf6efe4, pbr.matteWhiteCeiling, 0, pi / 2, 0, ceilGeo)

  const wellTopY = y + 5.995
  for (const cut of escalCuts) {
    addWellCollar(b, {
      x0: cut.u0,
      x1: cut.u1,
      z0: cut.v0,
      z1: cut.v1,
      yLo: ceilY - 0.02,
      yHi: wellTopY,
      thickness: 0.08,
      outset: 0.02,
      wallColor: 0xf4ece0,
      wallMaterial: plaster,
      trimColor: 0xffffff,
      trimMaterial: pbr.brushedBronze,
    })
  }

  // Architectural coffer trim ribs, indirect warm coves & recessed downlights cleanly below ceilY
  // (strictly >= y + 5.22 clearing every 1F/2F showcase <= y + 5.18, and skipping all wells & lift).
  const flights = flagship.ramps.filter((r) => r.from.y === y)
  for (let u = -54.7; u < 36; u += 4.23)
    for (let v = 25; v <= 139; v += 4.354) {
      if (!inRing(department, u, v)) continue
      if (inAnyLocalBox(allCeilHoles, u, v, 2.2)) continue
      const [x, z] = localPoint(arcade.x, arcade.z, arcade.yaw, u, v)
      if (flights.some((r) => onRamp(r, x, z, 2.6))) continue
      for (const side of [-1, 1]) {
        b.block(u + side * 1.915, ceilY - 0.052, v, 0.093, 0.088, 4.32, 0xffffff, pbr.brushedBronze)
        b.block(u + side * 1.821, ceilY - 0.068, v, 0.057, 0.048, 4.26, 0xffe5b6, glow)
        b.block(u, ceilY - 0.048, v + side, 0.26, 0.055, 0.26, 0xffedc9, glow, 0, 0, 0, drum)
      }
    }
  if (beauty) {
    umedaHangingSign(b, {
      x: -48.48,
      y: 9.455,
      z: 53.41,
      w: 5.59,
      h: 0.84,
      rot: -pi / 2,
      ceilingY: ceilY,
      theme: 'hankyuDept',
      front: { jp: 'HANKYU BEAUTY', en: '化粧品・フレグランス', floor: '2F', align: 'center' },
    })
    umedaHangingSign(b, {
      x: -29.12,
      y: 9.45,
      z: 132.3,
      w: 5.22,
      h: 0.82,
      rot: -pi / 2,
      ceilingY: ceilY,
      theme: 'hankyuDept',
      front: { jp: 'バッグギャラリー', en: 'Bag Gallery', floor: '2F', align: 'center' },
    })
  } else {
    umedaHangingSign(b, {
      x: -25.71,
      y: 3.462,
      z: 42.5,
      w: 5.13,
      h: 0.82,
      rot: pi / 2,
      ceilingY: ceilY,
      theme: 'hankyuDept',
      front: { jp: 'アクセサリー・時計', en: 'Accessories / Watches', floor: '1F', align: 'center' },
    })
    umedaHangingSign(b, {
      x: -22.29,
      y: 3.426,
      z: 94.9,
      w: 4.77,
      h: 0.8,
      rot: pi / 2,
      ceilingY: ceilY,
      theme: 'hankyuDept',
      front: { jp: 'バッグギャラリー', en: 'Bag Gallery', floor: '1F', align: 'center' },
    })
  }
  b.finish(108)
  stock.finish(39)
}

export function flagshipDistrict(scene: T.Scene) {
  function part(name: string, site?: Site) {
    const g = new T.Group()
    g.name = name
    if (site) {
      g.position.set(site.x, 0, site.z)
      g.rotation.y = site.yaw
    }
    scene.add(g)
    return g
  }
  const tower = part('Osaka Umeda Twin Towers North')
  const site = part('Shibata works', hankyu)
  const walls = part('Hankyu retail facade', arcade)
  const ground = part('Umeda 1F', arcade),
    upper = part('Hankyu Beauty', arcade)
  shibataSite(site)
  flagshipTower(tower)
  arches(walls)
  countersArt(ground, 0)
  countersArt(upper, 6)
  const displays = showcases(scene, flagshipRows, 'Hankyu Umeda')
  return (p: Pos) => {
    const above = p.y >= -1,
      d = Math.hypot(p.x - 232, p.z - 94)
    tower.visible = above && d < 1020
    site.visible = above && Math.hypot(p.x - 265, p.z + 125) < 512
    const shaft = !above && p.y >= -6 && flagship.ramps.some((r) => onRamp(r, p.x, p.z, 22))
    walls.visible = (above || shaft) && d < 317
    ground.visible = (above || shaft) && p.y < 7 && d < 153
    upper.visible = above && p.y > -0.3 && d < 154
    displays(shaft ? { x: p.x, y: 0, z: p.z } : p)
  }
}
