import * as T from 'three'
import { Batch, glow, solid, steel, warm } from '../../../../core/art.ts'
import { label } from '../../../../core/canvas.ts'
import { rampPoint, type Pos, type Ramp } from '../../../../core/world.ts'
import {
  drawArrow,
  drawPictogram,
  signMaterial,
  umedaHangingSign,
  type ArrowDir,
} from '../../signage/index.ts'
import {
  HANKYU_9F_CEIL_LOCAL_Y,
  HANKYU_9F_CEIL_Y,
  HANKYU_9F_WELL_TOP_Y,
  HANKYU_9F_Y,
  HANKYU_10F_CEIL_LOCAL_Y,
  HANKYU_10F_Y,
  HANKYU_GUIDE_PILLARS_UV,
  hankyuEscalatorRamps,
  hankyuSite,
} from './hankyuUpperLinks.ts'

// ============================================================================
// Hankyu Dept 9F–10F Shared Vertical Link Art:
//   1. Opaque escalator well aprons sealing world y = 37.77 -> 38.98
//   2. Real-world Hankyu deep-plum (#4a325c) standing elevator guide pillars (9F & 10F)
//   3. Six double-sided overhead hanging wayfinding signs (hankyuDept theme)
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const ivoryLimestone = 0xe6ddd0
const champagneBronze = 0xb79b78
const darkBronze = 0x4d3f35
const hankyuPlum = 0x4a325c

const plasterMat = new T.MeshStandardMaterial({
  roughness: 0.72,
  metalness: 0.05,
  emissive: 0x443c32,
  emissiveIntensity: 0.28,
})

const plumMat = new T.MeshStandardMaterial({
  roughness: 0.56,
  metalness: 0.14,
  emissive: 0x24172f,
  emissiveIntensity: 0.26,
})

function buildEscalatorWellApron(b: Batch, r: Ramp) {
  const angle = Math.atan2(r.dx, r.dz)
  const t = 0.14
  const yLo = HANKYU_9F_CEIL_Y - 0.03 // 37.77 (seals 3 cm into 9F ceiling)
  const yHi = HANKYU_9F_WELL_TOP_Y // 38.98 (seals cleanly under 10F slab)
  const h = yHi - yLo
  const yMid = (yLo + yHi) / 2
  const spanU = r.length + t * 2
  const spanV = r.w * 2 + t * 2

  const place = (
    u: number,
    y: number,
    v: number,
    wV: number,
    hY: number,
    dU: number,
    ink: number,
    mat: T.Material = solid,
  ) => {
    const { x, z } = rampPoint(r, u, v)
    b.block(x, y, z, wV, hY, dU, ink, mat, angle)
  }

  for (const s of [-1, 1]) {
    place(r.length / 2, yMid, s * (r.w + t / 2), t, h, spanU, ivoryLimestone, plasterMat)
    // Lower ceiling trim collar lapping over 9F ceiling edge
    place(r.length / 2, yLo + 0.03, s * (r.w + t + 0.14), 0.34, 0.08, spanU + 0.56, darkBronze, steel)
    // Champagne-bronze reveal directly beneath 10F slab
    place(r.length / 2, yHi - 0.04, s * (r.w + t / 2), t + 0.02, 0.08, spanU + 0.02, champagneBronze, steel)
    // Warm recessed linear light inside well soffit
    place(r.length / 2, yLo + 0.16, s * (r.w - 0.015), 0.035, 0.045, r.length - 0.4, warm, glow)
  }

  for (const u of [-t / 2, r.length + t / 2]) {
    place(u, yMid, 0, spanV, h, t, ivoryLimestone, plasterMat)
    place(u, yHi - 0.04, 0, spanV + 0.02, 0.08, t + 0.02, champagneBronze, steel)
  }
  place(-t - 0.14, yLo + 0.03, 0, spanV + 0.56, 0.08, 0.34, darkBronze, steel)
  place(r.length + t + 0.14, yLo + 0.03, 0, spanV + 0.56, 0.08, 0.34, darkBronze, steel)
}

function liftPillarFace(floorCode: '9F' | '10F', arrow: ArrowDir) {
  const faceW = 0.26
  const faceH = 1.18
  return signMaterial(
    `hankyu-upper-lift-pillar|${floorCode}|${arrow}`,
    faceW,
    faceH,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#543969')
      grad.addColorStop(1, '#3f2a50')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)

      // Top & bottom champagne-gold accent hairlines
      c.fillStyle = '#d8be89'
      c.fillRect(0, 0, w, Math.max(4, h * 0.014))
      c.fillRect(0, h - Math.max(4, h * 0.014), w, Math.max(4, h * 0.014))

      // Floor code at top
      label(c, floorCode, w * 0.5, h * 0.105, w * 0.36, '#f4e4bc', 760, 'center', w * 0.84)

      // Thin divider
      c.fillStyle = 'rgba(216, 190, 137, 0.45)'
      c.fillRect(w * 0.16, h * 0.17, w * 0.68, 2)

      // Elevator pictogram
      drawPictogram(c, w * 0.5, h * 0.30, w * 0.56, 'elevator', '#ffffff', '#4a325c')

      // Vertical-style compact Japanese + English label
      label(c, 'JR側', w * 0.5, h * 0.48, w * 0.22, '#e8d7b6', 680, 'center', w * 0.86)
      label(c, 'エレベーター', w * 0.5, h * 0.565, w * 0.155, '#ffffff', 760, 'center', w * 0.88)
      label(c, 'ELEVATORS', w * 0.5, h * 0.64, w * 0.13, '#e2d5ee', 600, 'center', w * 0.88)
      label(c, 'B2–10F', w * 0.5, h * 0.71, w * 0.15, '#f0dcad', 680, 'center', w * 0.86)

      // Directional arrow pointing toward the JR-side elevator bank
      drawArrow(c, w * 0.5, h * 0.86, w * 0.48, arrow, '#ffffff')
    },
    {
      pxPerMeter: 360,
      maxW: 256,
      maxH: 768,
      lit: true,
      name: `Hankyu ${floorCode} Lift Guide Pillar (${arrow})`,
      theme: 'hankyuDept',
      arrows: [arrow],
      texts: [floorCode, 'JR側', 'エレベーター', 'ELEVATORS', 'B2–10F'],
      role: 'hankyu-lift-pillar',
    },
  )
}

function addLiftGuidePillar(b: Batch, u: number, v: number, floorCode: '9F' | '10F') {
  const bodyW = 0.34
  const bodyH = 2.22
  const plinthH = 0.10

  // Champagne-bronze plinth, deep-plum satin monolith body, bronze crown & subtle top halo
  b.block(u, plinthH / 2, v, 0.38, plinthH, 0.38, champagneBronze, steel)
  b.block(u, plinthH + bodyH / 2, v, bodyW, bodyH, bodyW, hankyuPlum, plumMat)
  b.block(u, plinthH + bodyH + 0.02, v, 0.36, 0.04, 0.36, champagneBronze, steel)
  b.block(u, plinthH + bodyH - 0.04, v, bodyW + 0.014, 0.024, bodyW + 0.014, warm, glow)

  const faceY = 1.48
  const faceW = 0.26
  const faceH = 1.18
  const faceOff = bodyW / 2 + 0.008

  // East face (+u, rot = +pi/2): viewer stands east looking west straight into lift lobby -> arrow 'up'
  b.wall(u + faceOff, faceY, v, faceW, faceH, halfPi, liftPillarFace(floorCode, 'up'))
  // South face (+v, rot = 0): viewer stands south looking north; lift is west (viewer's left) -> arrow 'left'
  b.wall(u, faceY, v + faceOff, faceW, faceH, 0, liftPillarFace(floorCode, 'left'))
  // North face (-v, rot = pi): viewer stands north looking south; lift is west (viewer's right) -> arrow 'right'
  b.wall(u, faceY, v - faceOff, faceW, faceH, pi, liftPillarFace(floorCode, 'right'))
}

export function addHankyuUpperLinks(root: T.Object3D) {
  const group = new T.Group()
  group.name = 'Hankyu 9F-10F Upper Links (Wells, Guide Pillars & Wayfinding)'
  root.add(group)

  // 1. Opaque escalator well aprons in world space (y = 37.77 -> 38.98)
  const wells = new T.Group()
  wells.name = 'Hankyu 9F-10F Escalator Wells'
  group.add(wells)
  const wellBatch = new Batch(wells)
  for (const r of hankyuEscalatorRamps) {
    buildEscalatorWellApron(wellBatch, r)
  }
  wellBatch.finish(125)

  // 2. 9F standing lift guide pillars & overhead hanging signs (arcade-local frame at y = 33)
  const signs9F = new T.Group()
  signs9F.name = 'Hankyu 9F Escalator & Lift Wayfinding'
  signs9F.position.set(hankyuSite.x, HANKYU_9F_Y, hankyuSite.z)
  signs9F.rotation.y = hankyuSite.yaw
  group.add(signs9F)
  const b9 = new Batch(signs9F)

  for (const [u, v] of HANKYU_GUIDE_PILLARS_UV) {
    addLiftGuidePillar(b9, u, v, '9F')
  }

  // 9F Concourse-side escalator lower landing (foot at [-6.5, 50.0] -> sign at [-6.5, 52.6])
  umedaHangingSign(b9, {
    x: -6.5,
    y: 3.68,
    z: 52.6,
    w: 3.6,
    h: 0.68,
    rot: 0,
    ceilingY: HANKYU_9F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 9F Concourse Escalator',
    front: {
      jp: '10F うめだスーク・ギフトサロン',
      en: '10F Umeda SOUQ · Gift Salon',
      floor: '10F',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: '9F 祝祭広場・催場・カフェ',
      en: '9F Festival Plaza · Event Hall · Cafes',
      floor: '9F',
      arrow: 'up',
    },
  })

  // 9F Hanshin-side escalator lower landing (foot at [-25.0, 96.0] -> sign at [-25.0, 93.4])
  umedaHangingSign(b9, {
    x: -25.0,
    y: 3.68,
    z: 93.4,
    w: 3.6,
    h: 0.68,
    rot: pi,
    ceilingY: HANKYU_9F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 9F Hanshin Escalator',
    front: {
      jp: '10F HANKYU BEAUTY MAISON・うめだスーク',
      en: '10F HANKYU BEAUTY MAISON · Umeda SOUQ',
      floor: '10F',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: '9F 祝祭広場・カフェ・アートビジョン',
      en: '9F Festival Plaza · Cafes · Art Vision',
      floor: '9F',
      arrow: 'up',
    },
  })

  // 9F JR-side Lift Lobby approach sign (at [-42.6, 61.0] facing +u)
  umedaHangingSign(b9, {
    x: -42.6,
    y: 3.68,
    z: 61.0,
    w: 3.5,
    h: 0.68,
    rot: halfPi,
    ceilingY: HANKYU_9F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 9F JR-Side Lift Lobby',
    front: {
      jp: 'JR側エレベーター（B2–10F）',
      en: 'JR-Side Elevators (B2–10F)',
      icons: ['elevator'],
      arrow: 'up',
    },
    back: {
      jp: '9F 祝祭広場・大階段・催場',
      en: '9F Festival Plaza · Grand Stair · Event Hall',
      floor: '9F',
      arrow: 'up',
    },
  })

  b9.finish(115)

  // 3. 10F standing lift guide pillars & overhead hanging signs (arcade-local frame at y = 39)
  const signs10F = new T.Group()
  signs10F.name = 'Hankyu 10F Escalator & Lift Wayfinding'
  signs10F.position.set(hankyuSite.x, HANKYU_10F_Y, hankyuSite.z)
  signs10F.rotation.y = hankyuSite.yaw
  group.add(signs10F)
  const b10 = new Batch(signs10F)

  for (const [u, v] of HANKYU_GUIDE_PILLARS_UV) {
    addLiftGuidePillar(b10, u, v, '10F')
  }

  // 10F Concourse-side escalator upper landing (top at [-6.5, 38.0] -> sign at [-6.5, 35.4])
  umedaHangingSign(b10, {
    x: -6.5,
    y: 3.68,
    z: 35.4,
    w: 3.6,
    h: 0.68,
    rot: pi,
    ceilingY: HANKYU_10F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 10F Concourse Escalator',
    front: {
      jp: '9F 祝祭広場・催場・大階段',
      en: '9F Festival Plaza · Event Hall · Grand Stair',
      floor: '9F',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
    back: {
      jp: '10F うめだスーク・伊東屋・セッセ',
      en: '10F Umeda SOUQ · Itoya · Sesse',
      floor: '10F',
      arrow: 'up',
    },
  })

  // 10F Hanshin-side escalator upper landing (top at [-25.0, 108.0] -> sign at [-25.0, 110.6])
  umedaHangingSign(b10, {
    x: -25.0,
    y: 3.68,
    z: 110.6,
    w: 3.6,
    h: 0.68,
    rot: 0,
    ceilingY: HANKYU_10F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 10F Hanshin Escalator',
    front: {
      jp: '9F 祝祭広場・阪急うめだギャラリー',
      en: '9F Festival Plaza · Hankyu Umeda Gallery',
      floor: '9F',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
    back: {
      jp: '10F HANKYU BEAUTY MAISON',
      en: '10F Cosmetics · Fragrance · Beauty Studio',
      floor: '10F',
      arrow: 'up',
    },
  })

  // 10F JR-side Lift Lobby approach sign (at [-42.6, 61.0] facing +u)
  umedaHangingSign(b10, {
    x: -42.6,
    y: 3.68,
    z: 61.0,
    w: 3.5,
    h: 0.68,
    rot: halfPi,
    ceilingY: HANKYU_10F_CEIL_LOCAL_Y,
    theme: 'hankyuDept',
    name: 'Hankyu 10F JR-Side Lift Lobby',
    front: {
      jp: 'JR側エレベーター（B2–10F）',
      en: 'JR-Side Elevators (B2–10F)',
      icons: ['elevator'],
      arrow: 'up',
    },
    back: {
      jp: '10F うめだスーク・祝祭広場吹抜',
      en: '10F Umeda SOUQ · Atrium Overlook',
      floor: '10F',
      arrow: 'up',
    },
  })

  b10.finish(115)

  return (p: Pos) => {
    group.visible = p.y > 22
  }
}
