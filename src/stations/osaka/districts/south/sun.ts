import * as T from 'three'
import { Batch, glow, steel, warm } from '../../../../core/art.ts'
import { parseArrow, umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { inRing, localPoint, onRamp, rampPoint, type Point, type Pos } from '../../../../core/world.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { diningBays } from '../north/northDining.ts'
import { patio } from './sunPatio.ts'
import { southGallery } from './sunGallery.ts'
import { diningServices } from './sunServices.ts'
import { lower, screens, southBlades, south14, south15, south16, sunDecks, upper } from './sunLayout.ts'

const pi = Math.PI,
  pearl = 0xe9e2d7,
  tan = 0xb6ada0,
  silver = 0xafb4b5,
  bronze = 0x986b43
const lamp = new T.CylinderGeometry(0.5, 0.5, 1, 12)

function frontage(g: T.Group, y: number) {
  const b = new Batch(g),
    fine = new Batch(g)
  const plaster = archPlasterMat()
  const glassFace = archGlass()
  const pbr = oscRetailPbr()
  const max = y === 56 ? 4.02 : 5.027
  for (const { x, z, width: w, yaw: a, finish } of screens.filter((s) => s.y === y)) {
    const piece = (
      u: number,
      h: number,
      v: number,
      W: number,
      H: number,
      D: number,
      color: number,
      m: T.Material = plaster,
      out = b,
    ) => {
      const [X, Z] = localPoint(x, z, a, u, v)
      out.block(X, h, Z, W, H, D, color, m, a)
    }
    if (finish === 'door') {
      piece(0, (max + 2.719) / 2, 0, w, max - 2.719, 0.224, pearl, plaster)
      piece(0, 2.703, 0, w + 0.097, 0.147, 0.501, silver, steel)
      piece(0, 2.634, 0, w, 0.05, 0.355, warm, glow)
      piece(0, 0.015, 0, w, 0.03, 0.331, silver, steel)
      for (const d of [-1, 1]) {
        piece(d * w * 0.5, 1.374, 0, 0.083, 2.786, 0.166, silver, steel)
        const [u, v] = localPoint(x, z, a, 0, d * 0.131)
        const sw = Math.min(w - 0.155, 4.817)
        b.wall(
          u,
          3.292,
          v,
          sw,
          0.833,
          d > 0 ? a : a + pi,
          d > 0
            ? umedaFaceMaterial(
                {
                  jp: y === 60 ? 'ルクア サウス' : 'LUCUA SOUTH',
                  en: y === 60 ? 'DINING  14F / 16F' : 'DINING  16F',
                  floor: y === 60 ? '15F' : '16F',
                },
                sw,
                0.833,
                'osc',
                'LUCUA South door',
              )
            : umedaFaceMaterial(
                { jp: '太陽の広場', en: 'Taiyo-no-hiroba Plaza', arrow: 'up' },
                sw,
                0.833,
                'oscLight',
                'Taiyo Plaza door',
              ),
        )
      }
      continue
    }
    if (finish === 'wall' || finish === 'clock') {
      const clock = finish === 'clock'
      const D = clock ? 0.321 : 0.159
      piece(0, max * 0.5, 0, w, max, D, clock ? 0xf1efe6 : pearl, clock ? plaster : pbr.champagneLimestone)
      piece(0, 0.106, 0, w, 0.206, D + 0.043, clock ? silver : 0x765d4c, steel)
      // Fluted architectural wall panels on 14F–16F dining/terrace walls (zero intrusion into walkways)
      const step = clock ? 0.06 : 0.22
      const n = Math.ceil(w / step)
      for (let i = 0; i < n; i++) {
        const fluteMat = clock ? plaster : i % 6 === 0 ? pbr.darkCharcoalFrame : pbr.warmOak
        piece(
          ((i + 0.5) / n - 0.5) * w,
          max * 0.5,
          0,
          clock ? 0.008 : i % 6 === 0 ? 0.018 : 0.058,
          max - 0.04,
          D + 0.016,
          clock ? 0xdad7d2 : i % 6 === 0 ? 0x5c5347 : 0xd6c3a8,
          fluteMat,
          fine,
        )
      }
      if (clock) {
        piece(0, max - 0.09, 0, w, 0.183, D + 0.097, silver, steel)
        piece(0, 0.382, -0.321, w - 0.051, 0.052, 0.018, 0xffdc93, glow)
      } else {
        for (let k = 1; k <= 3; k++) piece(0, k * max * 0.25, 0, w - 0.016, 0.017, D + 0.032, tan, steel)
        piece(0, 3.204, 0, w, 0.062, D + 0.089, warm, glow)
        piece(0, 3.29, 0, w, 0.119, D + 0.177, bronze, steel)
      }
    } else {
      const rail = finish === 'rail',
        h = rail ? 1.728 : max
      const n = Math.ceil(w / (rail ? 1.572 : 1.631))
      piece(0, h / 2, 0, w, h, 0.05, ARCH_GLASS_COLOR, glassFace)
      for (let i = 0; i <= n; i++) {
        const u = (i / n - 0.5) * w
        piece(u, h / 2, 0, 0.084, h, 0.149, rail ? 0xd9d8cc : silver, steel)
        if (rail) {
          piece(u, 0.321, 0, 0.129, 0.511, 0.186, 0xc4c5b7, steel)
          for (const d of [-1, 1]) piece(u + d * 0.042, 0.295, 0, 0.026, 0.056, 0.209, 0x636968, steel, fine)
        }
      }
      piece(0, 0.116, 0, w, 0.228, 0.165, 0x696965, steel)
      piece(0, h - 0.043, 0, w, 0.091, 0.154, silver, steel)
      if (rail) {
        piece(0, 0.216, 0, w, 0.026, 0.172, 0xffd68e, glow)
      } else {
        piece(0, 1.16, 0, w, 0.077, 0.077, 0xb9b3a4, steel)
        piece(0, 2.693, 0, w, 0.127, 0.164, silver, steel)
        piece(0, 3.278, 0, w, 0.077, 0.134, warm, glow)
        piece(0, (3.442 + max) * 0.5, 0, w, max - 3.442, 0.14, 0xb8a898, plaster)
      }
    }
    if (y !== 70) {
      piece(0, -0.196, 0, w, 0.405, 0.168, pearl, plaster)
      piece(0, -0.38, 0, w, 0.051, 0.229, silver, steel)
    }
  }
  b.finish(313)
  fine.finish(98)
}

function ceiling(g: T.Group, y: number, ring: Point[]) {
  const b = new Batch(g),
    fine = new Batch(g)
  const plaster = archPlasterMat()
  const h = y === 56 ? 3.657 : y === 60 ? 4.463 : 4.541
  const total = y === 56 ? 4 : 5
  const form = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
  const stairs = sunDecks.ramps.filter((r) => r.from.y === y && inRing(ring, r.from.x, r.from.z))
  for (const r of stairs) {
    const path = [
      [0, 1],
      [0, -1],
      [1, -1],
      [1, 1],
    ].map(([k, s]) => {
      const p = rampPoint(r, k ? r.length + 0.19 : -0.18, (r.w + 0.175) * s)
      return new T.Vector2(p.x, p.z)
    })
    form.holes.push(new T.Path(path))
    const a = Math.atan2(r.dx, r.dz)
    for (const d of [-1, 1]) {
      const p = rampPoint(r, r.length / 2, d * (r.w + 0.093))
      b.block(p.x, (h + total) / 2, p.z, 0.188, total - h, r.length + 0.4, 0xb5b7b5, steel, a)
      b.block(p.x, h - 0.026, p.z, 0.143, 0.055, r.length + 0.35, warm, glow, a)
      const q = rampPoint(r, d < 0 ? -0.18 : r.length + 0.179)
      b.block(q.x, (h + total) / 2, q.z, 2 * r.w + 0.339, total - h, 0.097, 0x9c917a, steel, a)
    }
  }
  // FrontSide ceiling plane rotated +pi/2 around X so its normal faces strictly downward (-Y).
  b.block(0, h, 0, 1, 1, 1, pearl, plaster, 0, pi / 2, 0, new T.ShapeGeometry(form))
  const x0 = Math.min(...ring.map(([x]) => x)),
    x1 = Math.max(...ring.map(([x]) => x))
  const z0 = Math.min(...ring.map(([, z]) => z)),
    z1 = Math.max(...ring.map(([, z]) => z))
  for (let x = x0 + 1.42; x < x1; x += 3.1)
    for (let z = z0 + 1.68; z < z1; z += 3.1) {
      if (!inRing(ring, x, z) || stairs.some((r) => onRamp(r, x, z, 2.26))) continue
      if (x > 46 && x < 54.8 && z < 73 && z > 65 && y !== 60) continue
      if ([-1, 1].every((d) => [-1, 1].every((s) => inRing(ring, x + d * 1.53, z + s * 1.534)))) {
        b.block(x, h - 0.026, z, 3.081, 0.064, 3.082, y === 60 ? 0xe6e3d9 : 0xdacdb8, plaster)
        if (y !== 60) {
          fine.block(x, h - 0.071, z - 1.407, 3.092, 0.079, 0.059, 0x80563b, steel)
          fine.block(x, h - 0.091, z - 1.479, 3.092, 0.041, 0.058, 0xffe3ab, glow)
        }
      }
      for (const dx of [-0.338, 0.338]) {
        b.block(x + dx, h - 0.06, z, 0.217, 0.128, 0.217, 0x544439, steel, 0, 0, 0, lamp)
        b.block(x + dx, h - 0.132, z, 0.161, 0.033, 0.161, 0xffefc8, glow, 0, 0, 0, lamp)
      }
      if (y === 60) {
        b.block(x, h - 0.076, z + 0.671, 1.611, 0.077, 0.133, 0xfff3d7, glow)
      } else {
        fine.block(x, h - 0.083, z + 0.889, 0.981, 0.042, 0.361, 0x746a5a, steel)
        for (let i = -3; i <= 3; i++)
          fine.block(x, h - 0.108, z + 0.889 + i * 0.045, 0.932, 0.027, 0.022, 0xbab3a5, steel)
      }
    }
  b.finish(166)
  fine.finish(73)
}

export function southTerraces(scene: T.Scene) {
  const signs = new Batch(scene)
  for (const { x, y, z, width, yaw, front, back } of southBlades) {
    const fArr = parseArrow(front[2])
    const bArr = back ? parseArrow(back[2]) : undefined
    umedaHangingSign(signs, {
      x,
      y,
      z,
      w: width,
      rot: yaw,
      theme: 'osc',
      front: { jp: front[0], en: front[1], arrow: fArr },
      back: back
        ? { jp: back[0], en: back[1], arrow: bArr }
        : { jp: '太陽の広場', en: 'Taiyo-no-hiroba Plaza', arrow: fArr === 'up' ? 'up' : undefined },
      ceilingY: y < 60 ? 59.69 : y < 65 ? 64.51 : 69.57,
      name: `Sun terrace ${front[0]}`,
    })
  }
  signs.finish(106)
  const mall = [56, 60, 65, 70].map((y, i) => {
    const g = new T.Group()
    g.name = ['LUCUA South 14F', 'Taiyo Patio', 'LUCUA South 16F', 'Taiyo West Deck'][i]
    g.position.y = y
    scene.add(g)
    frontage(g, y)
    const booths = new T.Group(),
      planting = new T.Group()
    booths.name = y === 60 ? 'South 15F machines' : 'South dining services ' + y
    planting.name = 'Sun Plaza planting ' + y
    g.add(booths, planting)
    if (y < 70) ceiling(booths, y, [south14, south15, south16][i])
    if (y > 56) patio(planting, y)
    const near = y < 70 ? diningServices(booths, y) : null
    return { y, g, booths, planting, near }
  })
  const ground = diningBays(scene, lower.restaurants, 56)
  const top = diningBays(scene, upper.restaurants, 65)
  const lights = southGallery(scene)
  return (time: number, p: Pos) => {
    const distance = Math.hypot(p.x, p.z - 93)
    for (const { g, y, booths, near, planting } of mall) {
      g.visible = p.y >= 0 && distance < 296
      booths.visible = Math.abs(y - p.y) < 5.68 && distance < 144
      if (near) near.visible = Math.abs(y - p.y) < 3.39 && distance < 93
      // The patio is visible from the stepped galleries and the south
      // skyline, but never from inside the solid floors below the roof.
      planting.visible = p.y > 58 || p.z > 137 || Math.abs(p.x) > 87
    }
    ground(p)
    top(p)
    lights(time, p)
  }
}
