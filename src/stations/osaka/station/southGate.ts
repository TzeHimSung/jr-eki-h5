import * as T from 'three'
import { jrPbr } from './jrPbrPalette.ts'
import {
  Batch,
  canvas,
  contact,
  glass,
  glow,
  label,
  railing,
  random,
  solid,
  steel,
} from '../../../core/art.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../signage/index.ts'
import { localPoint, onRamp, type Pos } from '../../../core/world.ts'
import { greeneryKit } from '../districts/umekita/parkFlora.ts'
import { planter } from '../districts/interiors/planter.ts'
import { southElevation } from './southElevation.ts'
import { prayerRoom } from './prayerRoom.ts'
import { centralSouthDoor } from './centralSouthDoor.ts'
import { southCornerStairsArt } from './southCornerStairsArt.ts'
import { plaza73, plazaTurns, steps70, steps74 } from './southPlazaLayout.ts'
import { escalator62Spec } from './midoSouthDetailsLayout.ts'
import { centralSouthDoorOpening } from './centralSouthDoorLayout.ts'
import { ARCH_GLASS_COLOR, archGlass, drawPortalThreshold } from './portalKit.ts'
import { showcases } from '../districts/interiors/showcases.ts'
import {
  arcPillars,
  bearingIsland,
  beautyIslands,
  beds,
  daimaruRows,
  envelope,
  forepillars,
  roofPiers,
  skyPosts,
  skyway,
  southEdges,
  taxiBearing,
  watchIslands,
  waterBacking,
} from './southGateLayout.ts'
import { daimaruLowEscalators, escalatorWellBox } from '../districts/south/daimaruLowLayout.ts'
import { daimaruSoffit2Cuts } from '../lifts/daimaruInteriorLiftsLayout.ts'
import { subtractBoxes, type Box2D } from '../districts/north/lucua1100MidLayout.ts'
import { ramps } from '../layout.ts'

const pi = Math.PI,
  ivory = 0xd4cec2,
  aluminum = 0x999d9d,
  charcoal = 0x383b39
const soffit = new T.MeshStandardMaterial({
  name: 'South Gate soffit', emissive: 0x443f32, emissiveIntensity: 0.15, roughness: 0.68,
})
const stone = new T.MeshStandardMaterial({
  name: 'South Gate stone', emissive: 0x362e23, emissiveIntensity: 0.15, roughness: 0.77,
})
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 22)
const face = new T.CylinderGeometry(0.5, 0.5, 1, 16).rotateX(pi / 2)
const wingGlass = glass.clone()
wingGlass.opacity = 0.173
wingGlass.side = T.FrontSide

function doors(g: T.Group) {
  const b = new Batch(g),
    detail = new Batch(g)
  for (const { x, y, z, length: w, yaw: a, open } of southEdges) {
    const part = (
      u: number,
      h: number,
      t: number,
      width: number,
      H: number,
      D: number,
      color: number,
      m: T.Material = solid,
      batch = b,
    ) => {
      const [U, V] = localPoint(x, z, a, u, t)
      batch.block(U, y + h, V, width, H, D, color, m, a)
    }
    if (y === 6 && z < 75 && Math.abs(x) < 5.21 && !open) {
      // The 3L gallery ends beside the pair of flights. Their sloping
      // handrails do not guard the level deck facing the lower concourse.
      railing(b, x, y, z - w / 2, x, z + w / 2)
      continue
    }
    if (y === 0 && open && z === centralSouthDoorOpening.z) continue
    if (y === 0 && open && z < 62.01 && w > 20) {
      // Keep the wide central Departure Plaza opening [-7.4, 61.9] 100% ground-open
      // and sightline-open; bridge the station concourse soffit cleanly into South Gate's canopy.
      part(0, 4.335, 0, w + 0.087, 1.03, 0.38, charcoal, steel)
      part(0, 5.057, 0, w + 0.087, 0.415, 0.369, charcoal, steel)
      part(0, 3.838, 0, w + 0.04, 0.036, 0.42, 0xb99d6e, steel)
      part(0, 3.814, 0, w - 0.36, 0.016, 0.085, 0xffedcb, glow)
      continue
    }
    const outside = z > 93 && y === 0
    part(0, 4.868, 0, w + 0.087, 0.793, 0.369, charcoal, steel)
    part(0, 4.424, 0.042, w, 0.071, 0.342, 0xffedcb, glow)
    if (open) {
      if (y === 6) {
        const isBridge3L = z < 80
        const isKitte = x < -62
        const isEastSkywalk = x > 50
        const hasAutoDoor = isKitte || isEastSkywalk
        const depth = isEastSkywalk ? 0.48 : isBridge3L ? 0.36 : 0.34
        drawPortalThreshold(b, {
          x,
          y,
          z,
          yaw: a,
          width: w,
          doorHeight: hasAutoDoor ? 2.89 : isBridge3L ? 2.96 : 2.74,
          topHeight: 4.38,
          frameColor: 0x3b332c,
          accentColor: 0xb99d6e,
          depth,
          doors: hasAutoDoor ? 'none' : 'open-in',
          transom: true,
          headerBand: 0.68,
          headerColor: 0x322b25,
          // Interactive automaticDoor owns threshold+mat on KITTE/EastSkywalk;
          // 3L Bridge keeps floor clear of the 2F->3F stair warning strip & escalator combs.
          mat: !hasAutoDoor && !isBridge3L,
          matSide: -1,
          downlight: !hasAutoDoor,
        })
        const signW = Math.min(w - 0.52, 6.2)
        const signH = 0.58
        const signY = y + 4.04
        const faceOff = depth * 0.48 + 0.014
        const [outFace, inFace, outTheme, inTheme, labelBase] = isBridge3L
          ? [
              { jp: '大丸梅田店 2F ・ サウスゲートビル', en: 'DAIMARU UMEDA 2F · South Gate', align: 'center' as const },
              { jp: '3F 連絡橋口 ・ 時空の広場', en: '3F Bridge Gate · Toki-no-Hiroba', arrow: 'up' as const, badges: ['JR'] as const, align: 'center' as const },
              'daimaru' as const,
              'osc' as const,
              'South Gate 2F 3L Bridge',
            ]
          : isKitte
            ? [
                { jp: 'サウスゲートビル 2F ・ 大丸梅田店', en: 'South Gate Bldg. 2F · DAIMARU UMEDA', align: 'center' as const },
                { jp: 'KITTE大阪 ・ JR大阪駅 西口', en: 'KITTE OSAKA · JR Osaka West Gate', arrow: 'up' as const, badges: ['JR'] as const, align: 'center' as const },
                'daimaru' as const,
                'kitte' as const,
                'South Gate 2F KITTE Skyway',
              ]
            : isEastSkywalk
              ? [
                  { jp: '大丸梅田店 2F ・ サウスゲートビル', en: 'DAIMARU UMEDA 2F · South Gate', align: 'center' as const },
                  { jp: '阪神梅田本店 ・ 阪急百貨店', en: 'Hanshin / Hankyu · East Skywalk', arrow: 'up' as const, badges: ['HS', 'HK'] as const, align: 'center' as const },
                  'daimaru' as const,
                  'osc' as const,
                  'South Gate 2F East Skywalk',
                ]
              : [
                  { jp: '大丸梅田店 2F ・ 南西入口', en: 'DAIMARU UMEDA 2F · SW Entrance', align: 'center' as const },
                  { jp: '南ゲート広場 ・ 1F 階段', en: 'South Gate Plaza · 1F Stairs', arrow: 'up' as const, align: 'center' as const },
                  'daimaru' as const,
                  'osc' as const,
                  'South Gate 2F SW Terrace',
                ]
        const [ox, oz] = localPoint(x, z, a, 0, faceOff)
        const [ix, iz] = localPoint(x, z, a, 0, -faceOff)
        b.wall(ox, signY, oz, signW, signH, a, umedaFaceMaterial(outFace, signW, signH, outTheme, `${labelBase} out`))
        b.wall(ix, signY, iz, signW, signH, a + pi, umedaFaceMaterial(inFace, signW, signH, inTheme, `${labelBase} in`))
        continue
      }
      if (y === 0 && z < 62.01) {
        const hasAutoDoor = w <= 9
        const depth = hasAutoDoor ? (w - 0.3 <= 7.0 ? 0.26 : 0.34) : 0.34
        drawPortalThreshold(b, {
          x,
          y,
          z,
          yaw: a,
          width: w,
          doorHeight: hasAutoDoor ? 2.89 : 2.74,
          topHeight: 4.38,
          frameColor: 0x3b332c,
          accentColor: 0xb99d6e,
          depth,
          doors: hasAutoDoor ? 'none' : 'open-in',
          transom: true,
          headerBand: 0.44,
          headerColor: 0x322b25,
          mat: !hasAutoDoor,
          matSide: -1,
          downlight: !hasAutoDoor,
        })
        continue
      }
      part(0, 3.947, 0, w, 0.816, 0.036, ARCH_GLASS_COLOR, archGlass())
      part(0, 3.466, 0, w, 0.179, 0.116, aluminum, steel)
      if (y === 0 && x < -22 && z > 103)
        b.wall(
          x,
          4.024,
          z + 0.123,
          w - 0.243,
          0.815,
          0,
          umedaFaceMaterial(
            { jp: 'ホテルグランヴィア大阪', en: 'HOTEL GRANVIA OSAKA', align: 'center' },
            w - 0.243,
            0.815,
            'daimaru',
            'Hotel Granvia Osaka',
          ),
        )
      continue
    }
    const skirting = outside ? 0x594d47 : 0x727878
    part(0, 2.283, 0, w, 4.519, 0.042, 0xa2bfc4, wingGlass)
    for (const h of [0.186, 1.136, 3.483]) part(0, h, 0, w, h < 0.2 ? 0.327 : 0.087, 0.146, skirting, steel)
    const n = Math.ceil(w / 1.616)
    for (let i = 0; i < n; i++) {
      const u = (i / n - 0.5) * w
      part(u, 2.32, 0, 0.113, 4.617, 0.136, skirting, steel)
      part(u, 2.21, 0.087, 0.036, 4.168, 0.049, aluminum, steel, detail)
      if (outside && i % 3 === 1) part(u + 0.62, 4.12, 0, 0.773, 0.044, 0.18, 0xf6e1b6, glow)
    }
  }
  const granite = canvas(512, 512, (c) => {
    const r = random(415)
    c.fillStyle = '#ada69f'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 72000; i++) {
      c.fillStyle = i % 3 ? '#41373258' : '#fff0d383'
      c.fillRect(r() * 512, r() * 512, 0.5 + r() * 3, 0.3 + r() * 2)
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#6e6862'
      c.fillRect(0, j * 128, 512, 2.03)
      c.fillStyle = '#c5beb4'
      c.fillRect(0, j * 128 + 2.03, 512, 1.45)
    }
  })
  granite.anisotropy = 8
  const clad = new T.MeshStandardMaterial({
    name: 'South Gate granite cladding', map: granite, roughness: 0.48, emissive: 0x191814, emissiveIntensity: 0.15,
  })
  for (const [x, z] of forepillars) {
    b.block(x, 2.53, z, 1.492, 5.074, 1.492, 0xe8e3d9, clad)
    b.block(x, 0.192, z, 1.5, 0.373, 1.5, 0x514a3f, steel)
    b.block(x, 4.935, z, 1.606, 0.226, 1.606, 0x55534e)
    for (const d of [-1, 1]) {
      for (const o of [-0.69, 0.69])
        detail.block(x + o, 2.54, z + d * 0.745, 0.048, 4.757, 0.029, 0xb4ada3, steel)
    }
    // Stop the pier's contact shadow at the lip of the eastern steps.
    const stair = steps74.upper
    const clear = x > stair.from.x && x < stair.to.x ? Math.abs(z - stair.to.z) - stair.w : Infinity
    const size = Math.min(4.86, 2 * clear)
    contact(b, x, 0.017, z, size, size)
  }
  for (const [x, z] of arcPillars) {
    b.block(x, 5.52, z, 0.889, 11.073, 0.889, 0xdfd8cb, clad)
    for (const y of [0, 6]) {
      for (const h of [0.17, 1.19, 4.38])
        b.block(x, y + h, z, 0.903, h < 0.2 ? 0.296 : 0.062, 0.906, aluminum, steel)
      b.block(x, y + 4.68, z, 1.042, 0.552, 1.051, charcoal, steel)
      b.block(x, y + 4.416, z, 1.049, 0.063, 1.058, 0xffedc8, glow)
      contact(b, x, y + 0.017, z, 2.97, 2.97)
    }
  }
  // Architectural band behind the water curtain and the adjacent ad bays.
  const { x0, x1, z: wallZ } = waterBacking
  b.block((x0+x1)/2, 2.36, wallZ, x1-x0, 4.71, 0.157, 0x6c6557, clad)
  for (let k = 0; k < 4; k++) {
    const x = 27.31 + k * 2.05
    b.block(x, 2.164, 100.249, 2.017, 3.639, 0.112, 0x4b4440, steel)
    b.wall(x, 2.07, 100.312, 1.731, 2.934, 0, poster(k))
  }
  b.finish(174)
  detail.finish(74)
}

function poster(index: number) {
  const colors = ['#244a46', '#946658', '#303847', '#658279']
  const map = canvas(512, 896, (c) => {
    const titles = ['大阪駅', '大丸梅田店', '時空の広場', '南ゲート広場']
    const subs = ['OSAKA STATION', 'DAIMARU UMEDA', 'TOKI NO HIROBA', 'SOUTH GATE PLAZA']
    c.fillStyle = colors[index]
    c.fillRect(0, 0, 512, 896)
    label(c, titles[index], 256, 91, 61, '#fff9e4', 660, 'center', 452)
    label(c, subs[index], 256, 164, 29, '#fff9e4', 520, 'center', 451)
    for (let j = 0; j < 36; j++) {
      c.strokeStyle = j % 6 === 0 ? '#ffdc9b' : '#e9ddbc91'
      c.lineWidth = j % 6 === 0 ? 4 : 2
      c.beginPath()
      c.moveTo(25, 361 + j * 12)
      c.bezierCurveTo(182, 493 + j * 7, 354, 287 + j * 14, 487, 374 + j * 9)
      c.stroke()
    }
    label(c, 'OSAKA STATION CITY', 256, 839, 37, '#fffced', 550, 'center', 470)
  })
  return new T.MeshBasicMaterial({ map })
}

function envelopeXAt(z: number): [number, number] | null {
  let lo = Infinity
  let hi = -Infinity
  const n = envelope.length
  for (let i = 0; i < n; i++) {
    const [x0, z0] = envelope[i]
    const [x1, z1] = envelope[(i + 1) % n]
    if ((z0 <= z && z1 > z) || (z1 <= z && z0 > z)) {
      const t = (z - z0) / (z1 - z0)
      const xi = x0 + t * (x1 - x0)
      if (xi < lo) lo = xi
      if (xi > hi) hi = xi
    }
  }
  return lo < hi ? [lo, hi] : null
}

function concourse(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  // 1F ceiling grid (keeps Granvia west arcade skip & plaza stoneway louvers intact)
  const flights1f = ramps.filter((r) => r.from.y <= 0 && r.to.y > 0)
  for (let x = -60.73; x < 56; x += 3.16)
    for (let z = 63.43; z < 120; z += 3.86) {
      // The 1F westernmost bay has Granvia's continuous arcade ceiling.
      if ((z > 96 && x > 48) || x < -59 || (x > 52 && z < 96)) continue
      if (flights1f.some((r) => onRamp(r, x, z, 2.65))) continue
      const low = 4.851
      const stoneway = z > 96
      b.block(x, low + 0.157, z, 3.155, 0.172, 3.857, stoneway ? 0x9d9b8c : 0xd6cdbb, soffit)
      b.block(x - 1.547, low + 0.064, z, 0.052, 0.077, 3.852, 0x5a574e, steel)
      if (stoneway) {
        for (let j = -15; j <= 15; j++)
          fine.block(x + 0.098 * j, low + 0.023, z, 0.031, 0.114, 3.848, 0x6f6c63, steel)
        for (const d of [-1, 1]) {
          b.block(x, low - 0.087, z + d * 1.23, 0.254, 0.076, 0.316, charcoal, steel)
          b.block(x, low - 0.132, z + d * 1.23, 0.189, 0.021, 0.239, 0xffebc9, glow)
        }
      } else {
        b.block(x, low - 0.021, z, 0.251, 0.177, 3.767, 0x777269, steel)
        b.block(x, low - 0.119, z, 0.154, 0.046, 3.31, 0xfff1d8, glow)
      }
    }
  // 2F ceiling grid & lights covering full South Gate envelope cleanly clipped to
  // the central 2F->3F bridge bay, exact Daimaru 2F->3F escalator wells (+collar),
  // and Daimaru interior lift shafts (eliminating arbitrary x>48/52/-59 cutoffs and
  // the over-wide 2.65 m onRamp hole at (17.5, 85), sitting cleanly below southElevation y=11.29).
  const cuts2f: Box2D[] = [
    { x0: -5.08, x1: 5.08, z0: 61.0, z1: 75.2 },
    ...daimaruLowEscalators.filter((e) => e.toY === 12).map((e) => escalatorWellBox(e, 0.13)),
    ...daimaruSoffit2Cuts.slice(3).map((c) => ({
      x0: c.x0 + 0.18,
      x1: c.x1 - 0.18,
      z0: c.z0 + 0.18,
      z1: c.z1 - 0.18,
    })),
  ]
  const low2f = 6 + 4.912
  for (let x = -63.89; x < 62; x += 3.16)
    for (let z = 63.43; z < 123; z += 3.86) {
      const cellZ0 = Math.max(61.12, z - 1.9285)
      const cellZ1 = Math.min(121.58, z + 1.9285)
      if (cellZ1 - cellZ0 < 0.08) continue
      const strips = x > 40 && cellZ1 > 102 ? 3 : 1
      const stepZ = (cellZ1 - cellZ0) / strips
      for (let si = 0; si < strips; si++) {
        const sz0 = cellZ0 + si * stepZ
        const sz1 = sz0 + stepZ
        const r0 = envelopeXAt(sz0 + 0.02)
        const r1 = envelopeXAt(sz1 - 0.02)
        const rm = envelopeXAt((sz0 + sz1) / 2)
        if (!r0 || !r1 || !rm) continue
        const envX0 = Math.max(r0[0], r1[0], rm[0]) + 0.04
        const envX1 = Math.min(r0[1], r1[1], rm[1]) - 0.04
        const tx0 = Math.max(x - 1.5775, envX0)
        const tx1 = Math.min(x + 1.5775, envX1)
        if (tx1 - tx0 < 0.08) continue
        for (const t of subtractBoxes({ x0: tx0, x1: tx1, z0: sz0, z1: sz1 }, cuts2f)) {
          const tw = t.x1 - t.x0
          const td = t.z1 - t.z0
          if (tw < 0.06 || td < 0.06) continue
          const cx = (t.x0 + t.x1) / 2
          const cz = (t.z0 + t.z1) / 2
          b.block(cx, low2f + 0.157, cz, tw - 0.005, 0.172, td - 0.003, 0xd6cdbb, soffit)
          const seamX = x - 1.547
          if (seamX > t.x0 + 0.035 && seamX < t.x1 - 0.035 && td > 0.08) {
            b.block(seamX, low2f + 0.064, cz, 0.052, 0.077, td - 0.008, 0x5a574e, steel)
          }
          if (x > t.x0 + 0.18 && x < t.x1 - 0.18 && td > 0.65) {
            const barD = Math.min(3.767, td - 0.09)
            const glowD = Math.min(3.31, td - 0.54)
            b.block(x, low2f - 0.021, cz, 0.251, 0.177, barD, 0x777269, steel)
            if (glowD > 0.25) b.block(x, low2f - 0.119, cz, 0.154, 0.046, glowD, 0xffebcc, glow)
          }
        }
      }
    }
  // Pale ribbons in the granite distinguish the public route from sales areas.
  const direct = escalator62Spec.groundEnclosure
  const eastWall = direct.x - direct.w / 2
  const westWall = plaza73.to.x + plaza73.w
  for (const x of [-15.91, -11.5, -6.2, -0.56, 4.79, 10.26, 15.58, 20.84, 26.23, 31.66, 37.08]) {
    let end = Math.abs(x - plaza73.to.x) < plaza73.w + 0.46 ? plaza73.to.z
      : Math.abs(x - direct.x) < direct.w / 2 + 0.46 ? direct.z - direct.d / 2 : 121.205
    for (const { upper, opening } of plazaTurns) {
      const lo = Math.min(upper.to.x, opening.x0)
      const hi = Math.max(upper.to.x, opening.x1)
      if (x >= lo - 0.46 && x <= hi + 0.46) end = Math.min(end, opening.z0)
    }
    const start = x > steps70.x0 && x < steps70.x1 ? steps70.z1 : 100.455
    // Bed the inlay below the warning tiles without moving its top face.
    b.block(x, 0.012, (start + end) / 2, 0.917, 0.02, end - start, 0xc2beb2, stone)
  }
  for (const z of [77.6, 95.7, 103.63]) {
    b.block(-7, 0.018, z, 99, 0.015, 0.093, 0x886b53, steel)
  }
  b.block((westWall + eastWall) / 2, 0.018, 119.68, eastWall - westWall, 0.015, 0.093, 0x886b53, steel)
  for (const [x, z, X, Z] of [
    [-6, 80, -6, 121.9],
    [-6, 121.9, -6, 133.6],
    [-6, 103.56, 17, 103.56],
    [-6, 111.72, -18.8, 111.72],
  ]) {
    const len = Math.hypot(X - x, Z - z),
      angle = Math.atan2(X - x, Z - z)
    for (const o of [-0.103, -0.035, 0.035, 0.103]) {
      b.block(
        (x + X) / 2 + Math.cos(angle) * o,
        0.043,
        (z + Z) / 2 - Math.sin(angle) * o,
        0.032,
        0.027,
        len,
        0xffff27,
        jrPbr().tactilePbr,
        angle,
      )
    }
    b.block((x + X) / 2, 0.024, (z + Z) / 2, 0.326, 0.019, len, 0xebe432, jrPbr().tactilePbr, angle)
  }
  umedaHangingSign(b, {
    x: 17.47,
    y: 3.327,
    z: 80.33,
    w: 4.43,
    h: 0.8,
    rot: pi / 2,
    theme: 'daimaru',
    front: { jp: '大丸梅田店', en: 'DAIMARU UMEDA', floor: '1F', align: 'center' },
    back: { jp: 'JR 大阪駅 ・ 中央南口', en: 'JR Osaka Station / Central South', floor: '1F', badges: ['JR'], theme: 'osc' },
    ceilingY: 4.9,
    name: 'Daimaru 1F entrance',
  })
  umedaHangingSign(b, {
    x: -7.02,
    y: 9.56,
    z: 97.62,
    w: 5.4,
    h: 0.88,
    rot: pi,
    theme: 'osc',
    front: { jp: '桜橋口 ・ KITTE大阪', en: 'Sakurabashi / KITTE OSAKA', arrow: 'right' },
    ceilingY: 11.1,
    name: 'South Gate 2F west',
  })
  umedaHangingSign(b, {
    x: 40.53,
    y: 9.4,
    z: 114.82,
    w: 5.2,
    h: 0.88,
    rot: -pi / 2,
    theme: 'osc',
    front: { jp: '阪神梅田本店 ・ 阪急百貨店', en: 'Hanshin / Hankyu', arrow: 'up', badges: ['HS', 'HK'] },
    back: { jp: '大丸 ・ KITTE大阪', en: 'Daimaru / KITTE Osaka', arrow: 'up', theme: 'daimaru' },
    drop: 1.5,
    name: 'South Gate 2F east deck',
  })
  b.finish(125)
  fine.finish(54)
}

function liftLobby(parent: T.Group) {
  const g = new T.Group()
  g.name = 'Granvia lift lobby'
  parent.add(g)
  const b = new Batch(g)
  // Static lift core and fake doors handed over to granviaExpressLiftArt.ts
  // (live 1F <-> 19F Express Lift Bank A-E); preserve foyer ceiling slats & floor inlay.
  for (let j = 0; j < 81; j++) {
    b.block(-41.44, 4.464, 83.5 + j * 0.17, 10.47, 0.168, 0.071, 0x8f6945, stone)
  }
  for (const x of [-45.35, -40.82, -37.72]) b.block(x, 4.369, 90.31, 0.095, 0.065, 13.728, 0xffe1ad, glow)
  b.block(-38.93, 0.018, 93.09, 15.66, 0.021, 21.42, 0x8c7b6c)
  for (const x of [-45.27, -42.77, -40.27, -37.77, -35.27, -32.77]) {
    for (const z of [84.42, 88.73, 93.04, 97.35, 101.66]) {
      b.block(x, 0.038, z, 2.47, 0.018, 4.274, 0xb3a59a, stone)
    }
  }
  b.finish(79)
}

function casework(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  for (const y of [0, 6]) {
    const beauty = y === 6,
      finish = beauty ? 0x382b25 : 0x67462f,
      w = beauty ? 6.76 : 6.33
    for (const [x, z] of beauty ? beautyIslands : watchIslands) {
      b.block(x, y + 0.493, z, w, 0.979, 1.824, finish)
      b.block(x, y + 0.156, z, w, 0.302, 1.841, 0x322c28, steel)
      b.block(x, y + 0.984, z, w, 0.053, 1.873, ivory)
      for (const d of [-1, 1]) {
        b.block(x, y + 0.952, z + d * 0.904, w, 0.071, 0.047, 0xffd590, glow)
        b.block(x + d * (w / 2 - 0.035), y + 1.31, z, 0.061, 0.71, 1.824, aluminum, steel)
        for (let j = -6; j <= 6; j++) {
          const a = x + j * 0.466,
            c = z + d * 0.544,
            h = y + 1.05 + 0.046 * (j % 2)
          fine.block(a, h, c, 0.363, 0.103, 0.391, beauty ? ivory : 0x24242c)
          if (beauty) {
            for (const k of [-1, 1]) {
              const metal = j % 2 ? 0xb38c58 : 0xc4c1b6
              fine.block(
                a + 0.084 * k,
                h + 0.189,
                c,
                0.096,
                0.258,
                0.095,
                k > 0 ? 0x9b3440 : 0x372f34,
                solid,
                0,
                0,
                0,
                drum,
              )
              fine.block(a + 0.084 * k, h + 0.359, c, 0.089, 0.099, 0.09, metal, steel, 0, 0, 0, drum)
            }
          } else {
            fine.block(a, h + 0.17, c, 0.089, 0.24, 0.047, 0x584535)
            fine.block(
              a,
              h + 0.186,
              c + d * 0.071,
              0.158,
              0.158,
              0.075,
              j % 2 ? 0xc79b4a : 0xaaaeb3,
              steel,
              0,
              0,
              0,
              face,
            )
            fine.block(
              a,
              h + 0.186,
              c + d * 0.115,
              0.136,
              0.136,
              0.015,
              j % 3 ? ivory : 0x1b2230,
              solid,
              0,
              0,
              0,
              face,
            )
            fine.block(a + 0.007, h + 0.208, c + d * 0.126, 0.009, 0.087, 0.008, 0x62574c, steel)
            fine.block(a - 0.017, h + 0.171, c + d * 0.128, 0.047, 0.01, 0.006, 0x62574c)
          }
        }
      }
      if (!beauty) {
        b.block(x, y + 1.291, z, w - 0.073, 0.536, 1.841, 0xa2d8da, glass)
        b.block(x, y + 1.578, z, w, 0.025, 1.849, 0xd5e7df, glass)
      }
      contact(b, x, y + 0.012, z, w + 2.1, 3.54)
    }
  }
  b.finish(68)
  fine.finish(33)
}

function bridgeSoffit(b: Batch, j: number, angle: number, len: number) {
  const [x, z] = skyway[j - 1]
  const start = Math.max(0, (-179.5 - x) / Math.sin(angle)) + 0.46
  const span = len - start - 0.46
  if (span < 1 || x >= -63.9) return
  const n = Math.ceil(span / 2.8), pitch = span / n
  // Leave a short exposed steel knuckle at the turn. Porcelain returns
  // stop inside the two illuminated edge girders, below the 5.269 m skin.
  for (let i = 0; i < n; i++) {
    const v = start + (i + 0.5) * pitch
    for (const side of [-1, 1]) {
      const [a, c] = localPoint(x, z, angle, side * 1.56, v)
      b.block(a, 5.224, c, 2.779, 0.103, pitch - 0.018, 0xd2d1c9, soffit, angle)
      if (roofPiers.some(([u, t]) => Math.hypot(a - u, c - t) < 1.84)) continue
      b.pipe(a, 5.134, c, a, 5.186, c, 0.277, charcoal, steel)
      b.pipe(a, 5.124, c, a, 5.143, c, 0.196, 0xffe1a9, glow)
    }
    const [a, c] = localPoint(x, z, angle, 0, v)
    b.block(a, 5.213, c, 0.327, 0.142, pitch - 0.009, 0x666863, steel, angle)
  }
}

function deck(g: T.Group, scene: T.Scene) {
  const b = new Batch(g)
  // Covered connector between the 2F South Gate west end and JP Tower.
  for (let j = 1; j < skyway.length; j++) {
    const [x, z] = skyway[j - 1],
      [X, Z] = skyway[j]
    const len = Math.hypot(x - X, z - Z),
      angle = Math.atan2(X - x, Z - z)
    const n = Math.ceil(len / 4.51)
    bridgeSoffit(b, j, angle, len)
    for (const h of [5.61, 10.566])
      b.block(
        (x + X) / 2,
        h,
        (z + Z) / 2,
        6.22,
        h < 6 ? 0.682 : 0.34,
        len + 0.48,
        h < 6 ? 0x5d5d57 : ivory,
        steel,
        angle,
      )
    for (let i = 0; i < n; i++) {
      const v = (len * (i + 0.5)) / n
      for (const side of [-1, 1]) {
        const [X, Z] = localPoint(x, z, angle, side * 2.541, v)
        b.block(X, 10.318, Z, 0.159, 0.146, len / n, 0xffe5bb, glow, angle)
        const [a, c] = localPoint(x, z, angle, side * 3.083, v)
        b.block(a, 5.528, c, 0.22, 0.628, len / n, 0x857764, steel, angle)
        b.block(a, 5.271, c, 0.229, 0.056, len / n, 0xffd88f, glow, angle)
      }
      const [a, c] = localPoint(x, z, angle, 0.82, v)
      b.block(a, 6.032, c, 0.329, 0.046, len / n, 0xfbed26, jrPbr().tactilePbr, angle)
    }
  }
  for (const { x, z, yaw } of skyPosts) b.block(x, 8.275, z, 0.103, 4.556, 0.161, aluminum, steel, yaw)
  const [u, v] = taxiBearing
  const width = bearingIsland.x1 - bearingIsland.x0, depth = bearingIsland.z1 - bearingIsland.z0
  b.block(u, 0.012, v, width, 0.352, depth, 0x8b847b, stone)
  b.block(u, 0.207, v, width - 0.13, 0.066, depth - 0.13, 0xc9c5b8, stone)
  for (const p of roofPiers) {
    const [x, z] = p
    const j = skyway.findIndex(([end]) => end >= x)
    const yaw = Math.atan2(skyway[j - 1][1] - skyway[j][1], skyway[j][0] - skyway[j - 1][0])
    b.block(x, 2.62, z, 1.322, 5.49, 1.167, 0xb5afa2, stone)
    b.block(x, 0.197, z, 1.39, 0.417, 1.23, 0x5f5b55, stone)
    for (const h of [0.427, 3.96, 4.62])
      b.block(x, h, z, 1.358, 0.064, 1.204, aluminum, steel)
    b.block(x, 5.13, z, 1.418, 0.638, 5.867, 0x83827a, steel, yaw)
    for (const s of [-1, 1]) {
      const [a, c] = localPoint(x, z, yaw, 0, s * 2.43)
      b.block(a, 4.804, c, 1.14, 0.041, 0.122, 0xffdda6, glow, yaw)
    }
    if (p !== taxiBearing) contact(b, x, 0.017, z, 3.51, 3.98)
  }
  umedaHangingSign(b, {
    x: -110.1,
    y: 9.294,
    z: 101.52,
    w: 4.86,
    h: 0.86,
    rot: pi / 2,
    theme: 'kitte',
    front: { jp: 'KITTE大阪 ・ 西口', en: 'KITTE OSAKA / West Gate', arrow: 'up', badges: ['JR'] },
    back: { jp: '大阪駅 ・ 大丸梅田店', en: 'Osaka Station / Daimaru', arrow: 'up', badges: ['JR'], theme: 'daimaru' },
    drop: 1.5,
    name: 'JP Tower 2F bridge sign',
  })
  const kit = greeneryKit(scene)
  // Midosuji Illumination 2026 (Candlelight Gold) on South Gate Plaza street trees
  for (const [i, [x, z, w, d]] of beds.entries())
    planter(b, kit, x, 0, z, w, d, 0, 179 + i, i < 3 ? 0.69 : 0.49, 0xffd482)
  b.finish(212)
}

export function southGate(scene: T.Scene) {
  const building = new T.Group(),
    lobby = new T.Group(),
    bridge = new T.Group()
  scene.add(building, lobby, bridge)
  building.name = 'South Gate Building'
  lobby.name = 'South Gate Plaza'
  bridge.name = 'JP Tower pedestrian deck'
  southElevation(building)
  doors(lobby)
  centralSouthDoor(lobby)
  prayerRoom(lobby)
  southCornerStairsArt(lobby)
  concourse(lobby)
  liftLobby(lobby)
  casework(lobby)
  deck(bridge, scene)
  const displays = showcases(scene, daimaruRows, 'Daimaru Umeda')
  return (p: Pos) => {
    displays(p)
    building.visible = p.y >= -2.71 && Math.hypot(p.x, p.z - 88) < 868
    lobby.visible = p.y >= -2.71 && Math.hypot(p.x, p.z - 92) < 213
    bridge.visible = p.y >= -1 && Math.hypot(p.x + 83, p.z - 111) < 257
  }
}
