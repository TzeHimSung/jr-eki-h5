import * as T from 'three'
import { Batch, glow, steel, steelGray, warm } from '../../../../core/art.ts'
import { onRamp, type Pos } from '../../../../core/world.ts'
import { hankyu } from './eastLayout.ts'
import { northMall, passageIslands, passageRows, southB1 } from './sanbangaiLayout.ts'
import { showcases } from '../interiors/showcases.ts'
import type { Site } from '../../../../kit/floorplan.ts'
import { ramps } from '../../layout.ts'
import { umedaHangingSign } from '../../signage/index.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'

const pi = Math.PI,
  cream = 0xe1dbcc,
  ink = 0x302e2c
const metal = new T.MeshStandardMaterial({ metalness: 0.61, roughness: 0.31, emissive: 0x201b13 })
const parentAt = southB1.at(hankyu)
const annulus = new T.RingGeometry(0.4, 0.5, 48)

// Osaka City's photographic checkpoints show three different ceiling
// grids along the same walk, and square stone borders following the bends.
function corridor(
  g: T.Group,
  site: Site,
  x: number,
  z: number,
  yaw: number,
  width: number,
  length: number,
  kind: number,
) {
  const room = new T.Group()
  g.add(room)
  room.position.set(x, 0, z)
  room.rotation.y = yaw
  const b = new Batch(room)
  const plasterMat = archPlasterMat()
  const { honedMarble, tactilePbr } = jrPbr()
  const cuts = ramps.filter((r) => r.from.y === -6)
  const downCuts = ramps.filter((r) => r.to.y === -6)
  const toWorld = southB1.at(site)
  const n = Math.ceil(length / 4.24),
    pitch = length / n
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5 - n * 0.5) * pitch
    const [a, c] = toWorld.point(x + v * Math.sin(yaw), z + v * Math.cos(yaw))
    if (cuts.some((r) => onRamp(r, a, c, Math.min(width * 0.45, 2.8)))) continue
    const overWell = downCuts.some((r) => onRamp(r, a, c, Math.min(width * 0.45, 2.8)))
    const base = kind === 2 ? 3.84 : 4.01
    const ring = kind === 1 && i % 3 === 1
    b.block(0, base, v, width, 0.094, pitch - 0.02, kind === 0 ? 0xdcc7a8 : cream, plasterMat)
    b.block(0, base - 0.061, v - pitch / 2, width, 0.049, 0.052, steelGray, steel)
    for (const d of [-1, 1]) {
      const radius = width * 0.453
      b.block(
        d * radius,
        base - 0.146,
        v,
        0.592,
        0.242,
        pitch - 0.025,
        kind === 0 ? 0x6c4d36 : 0xada9a7,
        metal,
      )
      b.block(d * (radius - 0.21), base - 0.28, v, 0.113, 0.04, pitch - 0.034, warm, glow)
      if (!overWell) {
        b.block(d * width * 0.35, 0.019, v, 0.114, 0.013, pitch, kind === 0 ? 0xc89872 : 0x988c7a, honedMarble)
        b.block(d * width * 0.35, 0.019, v - pitch / 2, 0.703, 0.014, 0.441, 0xd4be9e, honedMarble)
      }
      if (!ring) {
        for (const j of [-1, 1])
          b.block(d * width * 0.213, base - 0.059, v + j * 0.88, 0.189, 0.056, 0.183, 0xfff6dc, glow)
      }
    }
    if (!overWell && i % 2 === 0) {
      b.block(0, 0.018, v, width * 0.766, 0.014, 0.084, 0xc2b096, honedMarble)
      b.block(0, 0.018, v + 0.185, width * 0.735, 0.014, 0.058, 0xbab0a2, honedMarble)
    }
    if (ring) {
      for (const [w, h] of [
        [4.16, 0.11],
        [3.58, 0.134],
      ]) {
        b.block(
          0,
          base - h,
          v,
          w,
          w,
          1,
          h > 0.12 ? warm : ink,
          h > 0.12 ? glow : metal,
          0,
          pi / 2,
          0,
          annulus,
        )
      }
    } else if (kind === 2) {
      b.block(0, base - 0.182, v, 4.98, 0.25, 2.321, 0xefede7, plasterMat)
      for (let k = -2; k < 3; k++) b.block(k * 0.93, base - 0.324, v, 0.88, 0.055, 2.14, 0xffecce, glow)
    } else {
      b.block(0, base - 0.096, v, 0.6, 0.123, pitch - 0.37, 0x796e5d, metal)
      b.block(0, base - 0.166, v, 0.471, 0.046, pitch - 0.45, 0xffebc9, glow)
    }
    if (!overWell) {
      const u = kind === 1 ? -1.5 : -0.91
      b.block(u, 0.031, v, 0.321, 0.024, pitch, 0xffffff, tactilePbr)
      for (const d of [-1.5, -0.5, 0.5, 1.5])
        b.block(u + 0.067 * d, 0.052, v, 0.024, 0.022, pitch - 0.12, 0xffcc4a, tactilePbr)
    }
  }
  b.finish(91)
}

export function sanbangaiArcades(scene: T.Scene) {
  const section = (name: string, site: Site) => {
    const g = new T.Group()
    g.name = name
    g.position.set(site.x, -6, site.z)
    g.rotation.y = site.yaw
    scene.add(g)
    return g
  }
  const pbr = oscRetailPbr()
  const plasterMat = archPlasterMat()
  const stores = showcases(scene, passageRows, 'North Mall and Sanbangai')
  const mall = section('Whity North Mall', northMall)
  const south = section('Hankyu South B1', hankyu)
  const north = section('Hankyu North B1', hankyu)
  const northUndergroundCap = section('Hankyu North B1 Stairwell Sky Cap', hankyu)
  const stairwells = section('Hankyu Sanbangai B1-1F Stairwells', hankyu)
  const petit = section('Petit Champ', hankyu)
  corridor(mall, northMall, 56, 0, pi / 2, 11.28, 111, 2)
  corridor(petit, hankyu, 58.31, -55.75, 0, 10.18, 177, 1)
  for (const [u, v, w] of [
    [-13.8, -27.55, 116.42],
    [-10, -52.78, 68.5],
    [3.38, -86.6, 97.31],
    [2.82, -126.41, 96.5],
  ]) {
    corridor(south, hankyu, u, v, pi / 2, 9.64, w, 0)
  }
  corridor(south, hankyu, -45.61, -76.4, 0, 9.33, 86.6, 0)
  corridor(south, hankyu, 23.56, -102.83, 0, 9.73, 34.41, 0)
  corridor(south, hankyu, -27.28, 0.81, 0, 9.96, 40.84, 0)
  // Hankyu Sanbangai North B1 corridors (Kiddy Land & Hobby/Popondetta avenues)
  for (const [u, v, w] of [
    [-11, -168, 68.5],
    [-11, -206, 68.5],
  ]) {
    corridor(north, hankyu, u, v, pi / 2, 10.2, w, 0)
  }
  corridor(north, hankyu, -45.61, -166.2, 0, 9.4, 79.5, 0)
  corridor(north, hankyu, 23.56, -166.2, 0, 11.8, 79.5, 0)
  const northSigns = new Batch(north)
  umedaHangingSign(northSigns, {
    x: -11,
    y: 3.05,
    z: -168,
    w: 5.8,
    h: 0.92,
    rot: -pi / 2,
    ceilingY: 4.01,
    theme: 'hankyu',
    front: { jp: '阪急三番街 北館 · キデイランド', en: 'SANBANGAI NORTH · KIDDY LAND', floor: 'B1', align: 'center' },
    back: { jp: '阪急三番街 北館 · ホビー街', en: 'Sanbangai North B1', floor: 'B1', align: 'center' },
  })
  umedaHangingSign(northSigns, {
    x: -11,
    y: 3.05,
    z: -206,
    w: 5.9,
    h: 0.92,
    rot: -pi / 2,
    ceilingY: 4.01,
    theme: 'hankyu',
    front: { jp: 'ポポンデッタ · ユザワヤ · フードホール', en: 'Popondetta / Yuzawaya / UMEDA FOOD HALL B2', floor: 'B1', align: 'center' },
    back: { jp: 'キデイランド · 阪急三番街南館', en: 'Kiddy Land / Sanbangai South', floor: 'B1', align: 'center' },
  })
  umedaHangingSign(northSigns, {
    x: 23.56,
    y: 3.05,
    z: -148,
    w: 5.4,
    h: 0.88,
    rot: 0,
    ceilingY: 4.01,
    theme: 'hankyu',
    front: { jp: '阪急三番街 北館 B1 · 1F 茶屋町口', en: 'Sanbangai North B1 / 1F Chayamachi', arrow: 'up' },
    back: { jp: 'B2 ウメダフードホール · 南館', en: 'B2 UMEDA FOOD HALL / Sanbangai South', floor: 'B2', arrow: 'down' },
  })
  umedaHangingSign(northSigns, {
    x: -45.61,
    y: 3.05,
    z: -175.5,
    w: 5.4,
    h: 0.88,
    rot: pi,
    ceilingY: 4.01,
    theme: 'hankyu',
    front: { jp: 'B2 ウメダフードホール', en: 'B2 UMEDA FOOD HALL (18 Kitchens)', floor: 'B2', arrow: 'down' },
    back: { jp: 'キデイランド · 阪急三番街南館', en: 'Kiddy Land / Sanbangai South', arrow: 'up' },
  })
  // Underground-only 1F stairwell visual cap (prevents sky leaks looking up from B1; hidden on 1F so 1F stays open)
  const capBatch = new Batch(northUndergroundCap)
  capBatch.block(23.56, 11.38, -181.5, 11.6, 0.16, 26, 0xe4dcd0, plasterMat)
  for (const dx of [-2.4, 0, 2.4]) capBatch.block(23.56 + dx, 11.27, -181.5, 0.24, 0.05, 22, 0xffeed0, glow)
  capBatch.block(23.56, 8.75, -168.6, 11.6, 5.4, 0.16, 0xe0d8cc, plasterMat)
  for (const dx of [-5.72, 5.72]) capBatch.block(23.56 + dx, 8.75, -181.5, 0.16, 5.4, 26, 0xdad2c4, plasterMat)
  capBatch.finish(118)

  // Shared B1<->1F Escalator Well Collars & Flanking Ceiling Soffit Closures
  // Visible from BOTH B1 AND 1F so looking down from 1F into Sanbangai stairwells never vanishes!
  const swBatch = new Batch(stairwells)
  for (const [u, v0, v1, w] of [
    [25.64, -56.85, -44.68, 1.87], // Sanbangai South B1->1F escalator
    [23.56, -188.5, -176.5, 1.87], // Sanbangai North B1->1F escalator
  ] as const) {
    addWellCollar(swBatch, {
      x0: u - w,
      x1: u + w,
      z0: v0,
      z1: v1,
      yLo: 3.96,
      yHi: 5.996,
      outset: 0.04,
      thickness: 0.1,
      wallColor: 0xe2d9ca,
      trimColor: 0x4b1d27,
      wallMaterial: plasterMat,
      trimMaterial: pbr.darkCharcoalFrame,
      trim: true,
    })
  }
  // Flanking B1 soffit filler strips closing skipped 11.8 m corridor ceiling bays beside North B1->1F well
  for (const [fu, fw] of [
    [19.65, 3.96],
    [27.47, 3.96],
  ] as const) {
    swBatch.block(fu, 4.01, -182.5, fw, 0.094, 17.6, 0xdcc7a8, plasterMat)
  }
  swBatch.finish(135)

  umedaHangingSign(northSigns, {
    x: 23.56,
    y: 3.12,
    z: -191.2,
    w: 4.8,
    h: 0.78,
    rot: pi,
    ceilingY: 4.01,
    theme: 'hankyu',
    front: {
      jp: '阪急三番街 北館 · 茶屋町口',
      en: 'Sanbangai North 1F / Chayamachi Gate',
      floor: '1F',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: 'ポポンデッタ · ユザワヤ · フードホール',
      en: 'Popondetta / Yuzawaya / Food Hall',
      floor: 'B1',
      arrow: 'up',
    },
  })
  northSigns.finish(118)
  const core = new Batch(south)
  for (const [u, v, w, d] of passageIslands) {
    const target = v < -130 ? new Batch(north) : core
    target.block(u, 2.079, v, w, 4.15, d, 0xe8dfd2, pbr.walnut)
    for (const s of [-1, 1]) {
      const x = u + s * (w / 2 + 0.031)
      for (let i = 0; i < d; i += 0.223)
        target.block(x, 2.034, v - d / 2 + i, 0.072, 4.07, 0.078, 0x43382e, steel)
      for (const y of [0.18, 3.88]) target.block(x + s * 0.043, y, v, 0.083, 0.037, d, warm, glow)
    }
    if (target !== core) target.finish(115)
  }
  for (const u of [-36, 38]) {
    umedaHangingSign(core, {
      x: u,
      y: 2.932,
      z: -27.55,
      w: 4.986,
      h: 0.78,
      rot: -pi / 2,
      ceilingY: 4.01,
      theme: 'whity',
      front: { jp: 'ホワイティうめだ', en: 'WHITY UMEDA', arrow: 'up' },
      back: {
        theme: 'metro',
        jp: '御堂筋線 梅田駅',
        en: 'Midosuji Line / Umeda Sta.',
        badges: ['M16'],
        arrow: 'up',
      },
    })
  }
  umedaHangingSign(core, {
    x: -27.31,
    y: 3.05,
    z: -7.43,
    w: 6.26,
    h: 1.0,
    rot: 0,
    ceilingY: 4.01,
    theme: 'hankyu',
    front: {
      jp: '阪急三番街 南館',
      en: 'HANKYU SANBAN GAI  SOUTH',
      floor: 'B1',
      align: 'center',
    },
    back: {
      theme: 'whity',
      jp: 'ホワイティうめだ・御堂筋線',
      en: 'Whity Umeda / Midosuji Line',
      badges: ['M16'],
      arrow: 'up',
    },
  })
  core.finish(115)
  const b = new Batch(petit)
  for (const z of [-76.4, -28.6]) {
    umedaHangingSign(b, {
      x: 58.31,
      y: 3.08,
      z,
      w: 4.63,
      h: 0.76,
      rot: 0,
      ceilingY: 4.01,
      theme: 'whity',
      front: { jp: 'プチシャン', en: 'Petit Champ / Whity Umeda', align: 'center' },
    })
  }
  b.finish(116)
  const p = new Batch(mall)
  umedaHangingSign(p, {
    x: 34,
    y: 2.95,
    z: 0,
    w: 4.87,
    h: 0.76,
    rot: -pi / 2,
    ceilingY: 3.84,
    theme: 'whity',
    front: { jp: 'ノースモール', en: 'NORTH MALL / Whity Umeda', align: 'center' },
  })
  umedaHangingSign(p, {
    x: 92,
    y: 2.95,
    z: 0,
    w: 5.7,
    h: 0.82,
    rot: -pi / 2,
    ceilingY: 3.84,
    theme: 'hankyu',
    front: {
      jp: '阪急電車・阪急三番街',
      en: 'Hankyu Railway / Sanbangai',
      badges: ['HK'],
      arrow: 'up',
    },
    back: {
      theme: 'whity',
      jp: '東梅田駅・泉の広場',
      en: 'Higashi-Umeda / Izumi no Hiroba',
      badges: ['T20'],
      arrow: 'up',
    },
  })
  p.finish(126)
  const [x, z] = parentAt.point(1, -67)
  const [nx, nz] = parentAt.point(-11, -175)
  const [swNorthX, swNorthZ] = parentAt.point(23.56, -182.5)
  const [swSouthX, swSouthZ] = parentAt.point(25.64, -50.8)
  return (q: Pos) => {
    const visible = q.y <= -0.21 && q.y >= -10
    const nearNorthStair = q.y > -0.21 && q.y <= 3.5 && Math.hypot(q.x - swNorthX, q.z - swNorthZ) < 42
    const nearSouthStair = q.y > -0.21 && q.y <= 3.5 && Math.hypot(q.x - swSouthX, q.z - swSouthZ) < 42
    mall.visible = visible && Math.hypot(q.x - 304, q.z - 134) < 164
    south.visible = (visible && Math.hypot(q.x - x, q.z - z) < 182) || nearSouthStair
    north.visible = (visible && Math.hypot(q.x - nx, q.z - nz) < 185) || nearNorthStair
    northUndergroundCap.visible = visible && Math.hypot(q.x - nx, q.z - nz) < 185
    stairwells.visible =
      q.y >= -10 &&
      q.y <= 4.5 &&
      (Math.hypot(q.x - swNorthX, q.z - swNorthZ) < 155 || Math.hypot(q.x - swSouthX, q.z - swSouthZ) < 155)
    petit.visible = visible && Math.hypot(q.x - 394, q.z + 63) < 192
    stores(q)
  }
}
