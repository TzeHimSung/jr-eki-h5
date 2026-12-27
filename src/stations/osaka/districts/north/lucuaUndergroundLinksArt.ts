import * as T from 'three'
import { atriumLiftRange } from '../../lifts/atriumLiftLayout.ts'
import { Batch, glow, solid, steel, warm } from '../../../../core/art.ts'
import { rampPoint, type Pos, type Ramp } from '../../../../core/world.ts'
import { umedaHangingSign } from '../../signage/index.ts'
import {
  LUCUA_B1_CEIL_LOCAL_Y,
  LUCUA_B1_Y,
  LUCUA_B2_CEIL_LOCAL_Y,
  LUCUA_B2_CEIL_WORLD_Y,
  LUCUA_B2_ESCALATORS,
  LUCUA_B2_WELL_TOP_WORLD_Y,
  LUCUA_B2_Y,
  lucuaB2Ramps,
} from './lucuaUndergroundLinks.ts'

// ============================================================================
// Escalator Well Aprons (world y = -7.65 -> -6.02) & B1/B2 Wayfinding Signs
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const wallPlaster = 0xd9d3c8
const barchicaSlate = 0x3b3835
const darkBronze = 0x2a2623
const trimBronze = 0x7b6956

const plasterMat = new T.MeshStandardMaterial({
  roughness: 0.78,
  metalness: 0.04,
  emissive: 0x3c352d,
  emissiveIntensity: 0.28,
})

const darkWellMat = new T.MeshStandardMaterial({
  roughness: 0.74,
  metalness: 0.08,
  emissive: 0x26221f,
  emissiveIntensity: 0.26,
})

function buildEscalatorWellApron(b: Batch, r: Ramp, warmDark: boolean) {
  const angle = Math.atan2(r.dx, r.dz)
  const t = 0.14
  const yLo = LUCUA_B2_CEIL_WORLD_Y - 0.03 // -7.68 (seals 3 cm into B2 ceiling)
  const yHi = LUCUA_B2_WELL_TOP_WORLD_Y // -6.02 (seals cleanly under B1 floor)
  const h = yHi - yLo
  const yMid = (yLo + yHi) / 2
  const spanU = r.length + t * 2
  const spanV = r.w * 2 + t * 2
  const wallColor = warmDark ? barchicaSlate : wallPlaster
  const wallMat = warmDark ? darkWellMat : plasterMat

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

  // Two long side apron walls flush with the outside of opening(r) (v = ±r.w)
  for (const s of [-1, 1]) {
    place(r.length / 2, yMid, s * (r.w + t / 2), t, h, spanU, wallColor, wallMat)
    // Lower architectural trim collar at B2 ceiling plane (world y = -7.66)
    place(r.length / 2, yLo + 0.03, s * (r.w + t + 0.14), 0.34, 0.08, spanU + 0.56, darkBronze, steel)
    // Upper reveal band directly beneath B1 floor edge
    place(r.length / 2, yHi - 0.04, s * (r.w + t / 2), t + 0.02, 0.08, spanU + 0.02, trimBronze, steel)
    // Recessed cove light strip illuminating the well interior
    place(r.length / 2, yLo + 0.16, s * (r.w - 0.015), 0.035, 0.045, r.length - 0.4, warm, glow)
  }

  // Bottom end overhead fascia (u = -t/2, 4.32 m above B2 landing) and
  // top end comb-plate apron (u = r.length + t/2, strictly below B1 slab)
  for (const u of [-t / 2, r.length + t / 2]) {
    place(u, yMid, 0, spanV, h, t, wallColor, wallMat)
    place(u, yHi - 0.04, 0, spanV + 0.02, 0.08, t + 0.02, trimBronze, steel)
  }
  // End soffit collar lips overlapping B2 ceiling tiles cleanly
  place(-t - 0.14, yLo + 0.03, 0, spanV + 0.56, 0.08, 0.34, darkBronze, steel)
  place(r.length + t + 0.14, yLo + 0.03, 0, spanV + 0.56, 0.08, 0.34, darkBronze, steel)
}

export function addLucuaUndergroundLinks(root: T.Object3D) {
  const group = new T.Group()
  group.name = 'LUCUA Underground Links (B1-B2 Wells & Wayfinding)'
  root.add(group)

  // 1. Opaque escalator well apron walls in world coordinates (y = -7.68 .. -6.02)
  const wells = new T.Group()
  wells.name = 'LUCUA B2-B1 Escalator Wells'
  group.add(wells)
  const wellBatch = new Batch(wells)
  for (let i = 0; i < lucuaB2Ramps.length; i++) {
    buildEscalatorWellApron(wellBatch, lucuaB2Ramps[i], LUCUA_B2_ESCALATORS[i].zone === 'barchica')
  }
  wellBatch.finish(120)

  // 2. B1 directional hanging signs at escalator upper landings & north connector
  const b1Signs = new T.Group()
  b1Signs.name = 'LUCUA B1 Escalator & Connector Signs'
  b1Signs.position.y = LUCUA_B1_Y
  group.add(b1Signs)
  const b1Batch = new Batch(b1Signs)

  // Far-West B1 upper landing (x = -84.4 -> sign at -81.75)
  umedaHangingSign(b1Batch, {
    x: -81.75,
    y: 3.16,
    z: -84.0,
    w: 3.8,
    h: 0.72,
    rot: halfPi,
    ceilingY: LUCUA_B1_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA B1 Far-West Escalator',
    front: {
      jp: 'B2F ルクア フードホール・キッチン＆マーケット',
      en: 'B2F LUCUA Food Hall · Kitchen & Market',
      floor: 'B2',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
    back: {
      jp: 'B1F ルクア イーレ（UNIQLO・GU）・中央北口',
      en: 'B1F LUCUA 1100 · Central North Gate',
      floor: 'B1',
      arrow: 'up',
    },
  })

  // Mid-West B1 upper landing (x = -44.4 -> sign at -41.75)
  umedaHangingSign(b1Batch, {
    x: -41.75,
    y: 3.16,
    z: -84.0,
    w: 3.8,
    h: 0.72,
    rot: halfPi,
    ceilingY: LUCUA_B1_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA B1 Mid-West Escalator',
    front: {
      jp: 'B2F ルクア フードホール・バルチカ',
      en: 'B2F LUCUA Food Hall · Barchica',
      floor: 'B2',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
    back: {
      jp: '中央北口・グランフロント大阪・LUCUA B1',
      en: 'Central North · Grand Front · LUCUA B1',
      badges: ['JR'],
      arrow: 'up',
      theme: 'umedaTransit',
    },
  })

  // Mid-East B1 upper landing (x = 45.86 -> sign at 48.5)
  umedaHangingSign(b1Batch, {
    x: 48.5,
    y: 3.16,
    z: -84.5,
    w: 3.8,
    h: 0.72,
    rot: halfPi,
    ceilingY: LUCUA_B1_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA B1 Mid-East Escalator',
    front: {
      jp: 'B2F バルチカ・ルクア フードホール',
      en: 'B2F LUCUA Barchica · Food Hall',
      floor: 'B2',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
    back: {
      jp: 'LUCUA B1・御堂筋線 梅田駅・LINKS',
      en: 'LUCUA East B1 · Umeda Sta. · LINKS',
      badges: ['M16'],
      arrow: 'up',
      theme: 'umedaTransit',
    },
  })

  // East B1 upper landing (rises west to x = 82.71 -> sign at 80.05)
  umedaHangingSign(b1Batch, {
    x: 80.05,
    y: 3.16,
    z: -84.5,
    w: 3.8,
    h: 0.72,
    rot: -halfPi,
    ceilingY: LUCUA_B1_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA B1 East Escalator',
    front: {
      jp: 'B2F バルチカ 東ゾーン',
      en: 'B2F LUCUA Barchica East Alley',
      floor: 'B2',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
    back: {
      jp: 'JR大阪駅 中央北口・LUCUA 1100 B1',
      en: 'JR Osaka Central North · LUCUA 1100 B1',
      badges: ['JR'],
      arrow: 'up',
      theme: 'umedaTransit',
    },
  })

  // LUCUA 1100 B1 -> Grand Front / Umekita North Connector portal sign
  umedaHangingSign(b1Batch, {
    x: -57.0,
    y: 3.16,
    z: -105.0,
    w: 4.2,
    h: 0.76,
    rot: 0,
    ceilingY: LUCUA_B1_CEIL_LOCAL_Y,
    theme: 'grandFront',
    name: 'LUCUA 1100 B1 Grand Front Connector',
    front: {
      jp: 'グランフロント大阪・うめきた地下口',
      en: 'Grand Front Osaka · JR Umekita Gate',
      badges: ['JR'],
      arrow: 'up',
      theme: 'grandFront',
    },
    back: {
      jp: 'LUCUA 1100 B1・ルクア フードホール B2',
      en: 'LUCUA 1100 B1 · LUCUA Food Hall B2',
      floor: 'B1',
      arrow: 'up',
      theme: 'lucua',
    },
  })

  b1Batch.finish(110)

  // 3. B2 directional hanging signs at escalator lower landings & elevator lobbies
  const b2Signs = new T.Group()
  b2Signs.name = 'LUCUA B2 Escalator & Lift Lobby Signs'
  b2Signs.position.y = LUCUA_B2_Y
  group.add(b2Signs)
  const b2Batch = new Batch(b2Signs)

  // Far-West B2 lower landing (x = -96.0 -> sign at -98.65)
  umedaHangingSign(b2Batch, {
    x: -98.65,
    y: 3.24,
    z: -84.0,
    w: 3.8,
    h: 0.72,
    rot: -halfPi,
    ceilingY: LUCUA_B2_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA B2 Far-West Escalator',
    front: {
      jp: 'B1F ルクア イーレ（GU・UNIQLO）・うめきた',
      en: 'B1F LUCUA 1100 (GU / UNIQLO) · Umekita',
      floor: 'B1',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: 'キッチン＆マーケット · ルクア フードホール',
      en: 'Kitchen & Market · LUCUA Food Hall',
      floor: 'B2',
      arrow: 'up',
    },
  })

  // Mid-West B2 lower landing (x = -56.0 -> sign at -58.65)
  umedaHangingSign(b2Batch, {
    x: -58.65,
    y: 3.24,
    z: -84.0,
    w: 3.8,
    h: 0.72,
    rot: -halfPi,
    ceilingY: LUCUA_B2_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA B2 Mid-West Escalator',
    front: {
      jp: 'B1F ルクア イーレ・グランフロント大阪',
      en: 'B1F LUCUA 1100 · Grand Front Osaka',
      floor: 'B1',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: 'ルクア フードホール · キッチン＆マーケット',
      en: 'LUCUA Food Hall · Kitchen & Market',
      floor: 'B2',
      arrow: 'up',
    },
  })

  // Mid-East B2 lower landing (x = 34.26 -> sign at 31.6)
  umedaHangingSign(b2Batch, {
    x: 31.6,
    y: 3.24,
    z: -84.5,
    w: 3.8,
    h: 0.72,
    rot: -halfPi,
    ceilingY: LUCUA_B2_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA B2 Mid-East Escalator',
    front: {
      jp: 'B1F ルクア B1・JR大阪駅 中央北口',
      en: 'B1F LUCUA East · JR Osaka Central North',
      floor: 'B1',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: 'バルチカ西・中央エレベーター・フードホール',
      en: 'Barchica West · Central Lift · Food Hall',
      floor: 'B2',
      arrow: 'up',
    },
  })

  // East B2 lower landing (rises west from x = 94.31 -> sign at 96.95)
  umedaHangingSign(b2Batch, {
    x: 96.95,
    y: 3.24,
    z: -84.5,
    w: 3.8,
    h: 0.72,
    rot: halfPi,
    ceilingY: LUCUA_B2_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA B2 East Escalator',
    front: {
      jp: 'B1F ルクア B1・御堂筋線 梅田駅',
      en: 'B1F LUCUA East · Midosuji Line Umeda',
      floor: 'B1',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: 'バルチカ東・御堂筋側エレベーター',
      en: 'Barchica East · Midosuji-side Lift',
      badges: ['M16'],
      icons: ['elevator'],
      arrow: 'up',
    },
  })

  // B2 Central Atrium Lift lobby approach sign (east of atriumLift landing at x=19.06, z=-73.33)
  umedaHangingSign(b2Batch, {
    x: 22.2,
    y: 3.24,
    z: -73.33,
    w: 3.6,
    h: 0.68,
    rot: halfPi,
    ceilingY: LUCUA_B2_CEIL_LOCAL_Y,
    theme: 'osc',
    name: 'LUCUA B2 Central Lift Lobby',
    front: {
      jp: '中央エレベーター（' + atriumLiftRange + '）・フードホール',
      en: 'Central Elevators (' + atriumLiftRange + ') · Food Hall',
      icons: ['elevator'],
      arrow: 'up',
      theme: 'osc',
    },
    back: {
      jp: 'バルチカ（東）・御堂筋側エレベーター',
      en: 'LUCUA Barchica East · Midosuji Lift',
      floor: 'B2',
      arrow: 'up',
      theme: 'lucua',
    },
  })

  // B2 Midosuji-side Carillon Lift lobby approach sign at east throat of Barchica Alley
  umedaHangingSign(b2Batch, {
    x: 117.4,
    y: 3.24,
    z: -84.0,
    w: 3.8,
    h: 0.72,
    rot: -halfPi,
    ceilingY: LUCUA_B2_CEIL_LOCAL_Y,
    theme: 'osc',
    name: 'LUCUA B2 Midosuji Lift Lobby',
    front: {
      jp: '御堂筋側エレベーター（B2–2F）・JR・御堂筋線',
      en: 'Midosuji-side Lift (B2–2F) · JR / Midosuji Line',
      badges: ['JR', 'M16'],
      icons: ['elevator'],
      arrow: 'up',
      theme: 'osc',
    },
    back: {
      jp: 'バルチカ・ルクア フードホール・中央エレベーター',
      en: 'LUCUA Barchica · Food Hall · Central Lift',
      floor: 'B2',
      arrow: 'up',
      theme: 'lucua',
    },
  })

  b2Batch.finish(110)

  return (_time: number, p: Pos) => {
    const underground = p.y < -0.5
    wells.visible = underground
    b1Signs.visible = underground && p.y > -10.5
    b2Signs.visible = p.y < -4.0
  }
}
