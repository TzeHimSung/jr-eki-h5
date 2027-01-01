import * as T from 'three'
import { Batch, contact, glass, glow, random, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, inRing, onRamp, type Pos } from '../../../../core/world.ts'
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
import { HANKYU_2F_CEIL_CUTS_UV, inAnyLocalBox, localBoxRingUV } from './hankyuMidCore.ts'
import { showcases } from '../interiors/showcases.ts'
import { shibataSite } from '../east/shibata.ts'
import type { Site } from '../../../../kit/floorplan.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { drawPortalThreshold } from '../../station/portalKit.ts'

const pi = Math.PI,
  bronze = 0xa07d50,
  stone = 0xe0cca5,
  dark = 0x382923
const gold = new T.MeshStandardMaterial({ emissive: 0x382319, metalness: 0.45, roughness: 0.47 })
const plaster = new T.MeshStandardMaterial({ emissive: 0x312920, side: T.DoubleSide })
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const ring = new T.TorusGeometry(0.46, 0.031, 6, 20)

function arches(g: T.Group) {
  const b = new Batch(g),
    detail = new Batch(g)
  const pane = glass.clone()
  pane.opacity = 0.17
  pane.side = T.FrontSide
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
    strip(0, 5.524, 0.147, w + 0.095, 0.87, 0.742, stone, plaster)
    strip(0, 5.051, 0.38, w + 0.078, 0.146, 0.71, dark, steel)
    strip(0, 4.94, 0.642, w + 0.078, 0.076, 0.144, warm, glow)
    if (open) {
      if (x > -16 && x < -15 && z < 101) continue
      strip(0, 4.182, 0, w, 1.64, 0.132, 0x957554, gold)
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
      strip(0, 2.47, 0, w, 5.09, 0.187, 0x795c49, plaster)
      for (let j = 0; j < w; j += 0.47)
        strip(j - w / 2, 2.444, -0.116, 0.024, 4.886, 0.061, 0xc09560, steel, detail)
      continue
    }
    strip(0, 2.456, 0, w, 4.947, 0.043, 0xb8b5a2, pane)
    strip(0, 0.261, 0.07, w, 0.52, 0.23, 0x8f7562, gold)
    const bays = Math.ceil(w / 5.75),
      width = w / bays
    for (let k = 0; k < bays; k++) {
      const u = (k + 0.5) * width - w / 2
      strip(u - width * 0.491, 2.54, 0.01, 0.439, 5.12, 0.421, stone, plaster)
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
  const roofShape = new T.Shape(department.map(([x, z]) => new T.Vector2(x, -z)))
  for (const cut of HANKYU_2F_CEIL_CUTS_UV) {
    roofShape.holes.push(new T.Path(localBoxRingUV(cut).map(([u, v]) => new T.Vector2(u, -v))))
  }
  const roof = new T.ShapeGeometry(roofShape)
  b.block(0, 11.31, 0, 1, 1, 1, 0xd5c5ae, plaster, 0, -pi / 2, 0, roof)
  // Seal the 2F->3F ceiling plenum cleanly around each 2F->3F escalator cutout (strictly outside cut box, non-overlapping corners)
  const wellT = 0.06
  const wellY0 = 11.315
  const wellY1 = 11.995
  const wellH = wellY1 - wellY0
  const wellYMid = (wellY0 + wellY1) / 2
  for (const cut of HANKYU_2F_CEIL_CUTS_UV) {
    const spanU = cut.u1 - cut.u0
    const spanV = cut.v1 - cut.v0
    const uMid = (cut.u0 + cut.u1) / 2
    const vMid = (cut.v0 + cut.v1) / 2
    b.block(cut.u0 - wellT / 2, wellYMid, vMid, wellT, wellH, spanV, stone, plaster)
    b.block(cut.u1 + wellT / 2, wellYMid, vMid, wellT, wellH, spanV, stone, plaster)
    b.block(uMid, wellYMid, cut.v0 - wellT / 2, spanU + wellT * 2, wellH, wellT, stone, plaster)
    b.block(uMid, wellYMid, cut.v1 + wellT / 2, spanU + wellT * 2, wellH, wellT, stone, plaster)
  }
  for (const [x, z] of columns) {
    b.block(x, 5.512, z, 0.752, 11.1, 0.752, stone, plaster)
    for (const y of [0, 6]) {
      b.block(x, y + 0.213, z, 0.786, 0.424, 0.786, bronze, steel)
      b.block(x, y + 4.65, z, 0.883, 0.55, 0.881, 0x674527, steel)
      for (const dir of [-1, 1]) b.block(x + dir * 0.39, y + 3.61, z, 0.043, 1.81, 0.136, warm, glow)
      contact(b, x, y + 0.015, z, 3.28, 3.28)
    }
  }
  for (const [x, z] of shafts) {
    b.block(x, 5.682, z, 2.96, 11.36, 4.01, dark)
    for (const y of [0, 6])
      for (const d of [-1, 1]) {
        b.block(x + 1.509 * d, y + 1.417, z, 0.081, 2.823, 3.25, bronze, steel)
        for (const dir of [-1, 1])
          b.block(x + d * 1.561, y + 1.31, z + 0.651 * dir, 0.062, 2.607, 1.287, 0xceae7d, gold)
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
  const lid = glass.clone()
  lid.opacity = 0.118
  const beauty = y === 6
  for (const [i, { x, z, width: w, name }] of counters.filter((a) => a.y === y).entries()) {
    const base = beauty ? (i % 2 ? 0x211e1f : 0xf1e6d5) : 0x9e7f54
    b.block(x, y + 0.514, z, 1.996, 0.936, w - 0.119, base)
    b.block(x, y + 0.108, z, 2.04, 0.197, w - 0.084, 0x3c3028, steel)
    b.block(x, y + 0.989, z, 2.061, 0.069, w, 0xf8ebce, gold)
    if (!beauty) b.block(x, y + 1.267, z, 2.032, 0.49, w - 0.143, 0xd6e5e3, lid)
    for (const side of [-1, 1]) {
      b.block(x + 0.991 * side, y + 0.92, z, 0.049, 0.04, w - 0.16, 0xffdfae, glow)
      b.block(x + 0.166 * side, y + 2.125, z, 0.068, 2.273, 3.637, base, plaster)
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
  const flights = flagship.ramps.filter((r) => r.from.y === y)
  for (let u = -54.7; u < 36; u += 4.23)
    for (let v = 25; v <= 139; v += 4.354) {
      if (!inRing(department, u, v)) continue
      if (beauty && inAnyLocalBox(HANKYU_2F_CEIL_CUTS_UV, u, v, 2.4)) continue
      const [x, z] = localPoint(arcade.x, arcade.z, arcade.yaw, u, v)
      if (flights.some((r) => onRamp(r, x, z, 3.14))) continue
      b.block(u, y + 4.968, v, 4.217, 0.184, 4.329, 0xe4d6c3, plaster)
      for (const side of [-1, 1]) {
        b.block(u + side * 1.915, y + 4.834, v, 0.093, 0.14, 4.356, bronze, steel)
        b.block(u + side * 1.821, y + 4.823, v, 0.057, 0.081, 4.306, 0xffe5b6, glow)
        b.block(u, y + 4.801, v + side, 0.26, 0.083, 0.26, 0xffedc9, glow, 0, 0, 0, drum)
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
      ceilingY: 10.97,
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
      ceilingY: 10.97,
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
      ceilingY: 4.97,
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
      ceilingY: 4.97,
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
