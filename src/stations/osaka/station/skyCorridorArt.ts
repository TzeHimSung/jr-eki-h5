import * as T from 'three'
import { Batch, canvas, dark, glass, glow, label, steel, steelGray, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import { rampPoint, type Point, type Pos, type Ramp } from '../../../core/world.ts'
import {
  carillonStair,
  eastCoinLockers,
  eastRestrooms,
  oscInfoDesk,
  westCorridorLift,
  westRestrooms,
  westStair,
} from './skyCorridorLayout.ts'
import { drawPictogram, umedaFaceMaterial, umedaHangingSign } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const limestone = 0xdad5ca
const warmStone = 0xcac2b4
const bronze = 0x3b3532
const silver = 0xc5cbce
const amberLed = 0xffb85c

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.66,
  metalness: 0.06,
  emissive: 0x39342d,
  emissiveIntensity: 0.24,
})
const liftDoorMat = new T.MeshStandardMaterial({
  color: 0xc2c6c7,
  roughness: 0.28,
  metalness: 0.72,
  emissive: 0x26292c,
  emissiveIntensity: 0.2,
})
const disc = new T.CylinderGeometry(0.5, 0.5, 1, 14)

// Carillon Plaza rounded southeast landing bow vertices (matching carillonLayout.ts)
const carillonBow: Point[] = [
  [143.84, -64.2],
  [145.1, -62.5],
  [145.8, -60.6],
  [145.8, -58.6],
  [145.1, -56.9],
  [143.7, -56.0],
]

// Exclude generic steel footbridge panels along the curved southeast bow where
// this module renders the open-air clear glass balustrade from Pixta 86646598/99.
export function onCarillonBow(x: number, z: number) {
  return x >= 143.3 && x <= 146.2 && z >= -64.4 && z <= -55.7
}

function glassBarrier(b: Batch, y: number, x0: number, z0: number, x1: number, z1: number, height = 1.54, fascia = true) {
  const dx = x1 - x0
  const dz = z1 - z0
  const len = Math.hypot(dx, dz)
  if (len < 0.08) return
  const yaw = Math.atan2(-dz, dx)
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  if (fascia) {
    b.block(cx, y - 0.29, cz, len + 0.02, 0.58, 0.24, 0x5c666e, steel, yaw)
    b.block(cx, y - 0.08, cz, len + 0.02, 0.14, 0.28, 0xdedad0, stoneMat, yaw)
    b.block(cx, y - 0.36, cz, len, 0.042, 0.29, warm, glow, yaw)
  }
  b.block(cx, y + 0.075, cz, len + 0.01, 0.15, 0.12, 0x5d6469, steel, yaw)
  b.block(cx, y + 0.15 + (height - 0.2) / 2, cz, len - 0.02, height - 0.2, 0.048, 0x8eb4c2, glass, yaw)
  b.block(cx, y + height - 0.025, cz, len + 0.03, 0.055, 0.086, silver, steel, yaw)
  if (height > 1.3) {
    b.block(cx, y + 0.94, cz, len + 0.01, 0.038, 0.072, silver, steel, yaw)
  }
  const bays = Math.max(1, Math.round(len / 1.85))
  for (let i = 0; i <= bays; i++) {
    const t = i / bays
    const px = x0 + dx * t
    const pz = z0 + dz * t
    b.block(px, y + height / 2, pz, 0.064, height + 0.02, 0.076, 0x9aa3a8, steel, yaw)
  }
}

function tactilePath(b: Batch, y: number, pts: Point[]) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1]
    const [x1, z1] = pts[i]
    const len = Math.hypot(x1 - x0, z1 - z0)
    if (len < 0.05) continue
    const yaw = Math.atan2(x1 - x0, z1 - z0)
    b.block((x0 + x1) / 2, y + 0.014, (z0 + z1) / 2, 0.31, 0.016, len + 0.24, 0xe4b331, undefined, yaw)
  }
}

function dressOpenStair(b: Batch, r: Ramp, warmAmber: boolean) {
  const h = r.to.y - r.from.y
  const l = r.length
  const w = r.w
  const span = Math.hypot(h, l)
  const slope = Math.atan2(h, l)
  const yaw = Math.atan2(r.dx, r.dz)
  const at = (u: number, yOff: number, v: number, W: number, H: number, D: number, col: number, mat: T.Material = steel, pitched = false) => {
    const p = rampPoint(r, v, u)
    b.block(p.x, p.y + yOff, p.z, W, H, D, col, mat, yaw, pitched ? -slope : 0)
  }
  // Outer clear-glass infill panels & brushed stainless fascia stringers (Pixta 86646598/99).
  for (const s of sides) {
    at(s * w, 0.54, l / 2, 0.044, 0.86, span - 0.04, 0x97bbc8, glass, true)
    at(s * (w + 0.03), -0.18, l / 2, 0.085, 0.42, span + 0.14, 0x626b72, steel, true)
    at(s * (w + 0.05), -0.34, l / 2, 0.04, 0.06, span + 0.12, warmAmber ? amberLed : 0xffe6b8, glow, true)
  }
  // Clean painted underside soffit panel beneath the open-air flight.
  at(0, -0.49, l / 2, 2 * w + 0.06, 0.06, span + 0.1, 0xc9c6bc, stoneMat, true)
  // Central stainless-steel handrail divider with warm amber LED under-lighting
  // (kept cleanly within [0.12, l-0.12] so both stair landings stay clear).
  at(0, 0.96, l / 2, 0.066, 0.056, span - 0.18, silver, steel, true)
  at(0, 0.905, l / 2, 0.044, 0.036, span - 0.24, warmAmber ? amberLed : 0xffdf9e, glow, true)
  const posts = Math.max(5, Math.round(l / 1.55))
  for (let i = 0; i <= posts; i++) {
    const v = 0.12 + ((l - 0.24) * i) / posts
    at(0, 0.48, v, 0.046, 0.96, 0.046, silver, steel, false)
  }
}

function pedestalSign(
  b: Batch,
  x: number,
  y: number,
  z: number,
  yaw: number,
  front: Parameters<typeof umedaFaceMaterial>[0],
  back: Parameters<typeof umedaFaceMaterial>[0],
  name: string,
) {
  const w = 2.45
  const h = 0.68
  b.block(x, y + 1.48, z, 0.08, 2.96, 0.08, bronze, steel, yaw)
  b.block(x, y + 0.05, z, 0.34, 0.1, 0.34, 0x4b4642, steel, yaw)
  b.block(x, y + 2.62, z, w + 0.08, h + 0.08, 0.12, bronze, steel, yaw)
  const dx = Math.sin(yaw) * 0.066
  const dz = Math.cos(yaw) * 0.066
  b.wall(x + dx, y + 2.62, z + dz, w, h, yaw, umedaFaceMaterial(front, w, h, 'osc', name + ' front'))
  b.wall(x - dx, y + 2.62, z - dz, w, h, yaw + pi, umedaFaceMaterial(back, w, h, 'osc', name + ' back'))
}

function restroomPortico(b: Batch, x0: number, x1: number, zWall: number, y: number, name: string) {
  const w = x1 - x0
  const cx = (x0 + x1) / 2
  const frontZ = zWall + 0.64
  b.block(cx, y + 1.72, zWall + 0.3, w, 3.44, 0.58, 0x4a433d, stoneMat)
  // Warm vertical timber slat facade (recessed exterior portico, no private interior).
  const slats = Math.round(w / 0.24)
  for (let i = 0; i < slats; i++) {
    const sx = x0 + 0.12 + ((w - 0.24) * i) / (slats - 1)
    b.block(sx, y + 1.56, frontZ - 0.03, 0.075, 2.96, 0.05, i % 2 ? 0x8e6b4f : 0x7a593f)
  }
  b.block(cx, y + 3.18, frontZ, w + 0.08, 0.44, 0.12, bronze, steel)
  b.block(cx, y + 2.94, frontZ + 0.02, w - 0.2, 0.04, 0.05, warm, glow)
  const signW = Math.min(4.6, w - 1.2)
  const signH = 0.56
  const map = canvas(920, 112, (c) => {
    c.fillStyle = '#252120'
    c.fillRect(0, 0, 920, 112)
    c.fillStyle = '#d4b886'
    c.fillRect(0, 0, 920, 4)
    c.fillRect(0, 108, 920, 4)
    drawPictogram(c, 84, 56, 62, 'restroom', '#ffffff', '#252120')
    drawPictogram(c, 168, 56, 62, 'restroomMulti', '#86d4ff', '#252120')
    label(c, 'お手洗い', 238, 44, 38, '#fffaf0', 720, 'left')
    label(c, 'Restrooms · 多機能トイレ', 238, 84, 22, '#dcd2c2', 520, 'left')
  })
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false, name })
  b.wall(cx, y + 2.52, frontZ + 0.05, signW, signH, 0, mat)
}

function coinLockerBank(b: Batch) {
  const { x0, x1, z0, z1, y, height } = eastCoinLockers
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  b.block(cx, y + height / 2, cz, w, height, d - 0.08, 0x35393e, steel)
  b.block(cx, y + height + 0.14, cz + 0.04, w + 0.08, 0.28, d, bronze, steel)
  b.block(cx, y + height - 0.02, z1 + 0.02, w - 0.16, 0.04, 0.04, warm, glow)
  const frontMat = new T.MeshBasicMaterial({
    toneMapped: false,
    name: '3F East coin lockers',
    map: canvas(1024, 256, (c) => {
      c.fillStyle = '#2a2f35'
      c.fillRect(0, 0, 1024, 256)
      for (let col = 0; col < 10; col++) {
        const x = 14 + col * 100
        if (col === 4) {
          // Central touch payment kiosk
          c.fillStyle = '#1a2430'
          c.fillRect(x + 4, 18, 88, 222)
          c.fillStyle = '#5ac8fa'
          c.fillRect(x + 14, 42, 68, 56)
          label(c, 'IC / 現金', x + 48, 70, 15, '#0c1a24', 760, 'center')
          c.fillStyle = '#e4ebf0'
          c.fillRect(x + 24, 118, 48, 12)
          c.fillStyle = '#ffd166'
          c.fillRect(x + 24, 146, 48, 26)
          continue
        }
        const rows = col < 4 ? 4 : col < 7 ? 3 : 2
        const rh = 216 / rows
        for (let r = 0; r < rows; r++) {
          c.fillStyle = col % 2 ? '#cfd5da' : '#bcc4cb'
          c.fillRect(x + 3, 20 + r * rh, 90, rh - 5)
          c.fillStyle = '#3a424a'
          c.fillRect(x + 70, 28 + r * rh, 14, 18)
          c.fillStyle = (col + r) % 3 === 0 ? '#ff6b57' : '#4ce08a'
          c.fillRect(x + 74, 33 + r * rh, 6, 6)
        }
      }
    }),
  })
  b.wall(cx, y + height * 0.48, z1 + 0.01, w - 0.12, height - 0.14, 0, frontMat)
  b.wall(
    cx,
    y + height + 0.14,
    z1 + 0.06,
    4.6,
    0.26,
    0,
    umedaFaceMaterial(
      { jp: 'コインロッカー', en: 'Coin Lockers', icons: ['locker'], align: 'center' },
      4.6,
      0.26,
      'osc',
      '3F East lockers sign',
    ),
  )
}

function soffitOverhang(b: Batch, x0: number, x1: number, z0: number, z1: number, y = 17.56) {
  const w = x1 - x0
  const d = z1 - z0
  const cx = (x0 + x1) / 2
  const cz = (z0 + z1) / 2
  b.block(cx, y, cz, w, 0.16, d, 0xddd8ce, stoneMat)
  b.block(cx, y - 0.08, z1, w, 0.14, 0.16, bronze, steel)
  const count = Math.max(2, Math.round(w / 4.6))
  for (let i = 0; i < count; i++) {
    const lx = x0 + ((i + 0.5) * w) / count
    for (const lz of d > 4.2 ? [z0 + d * 0.28, z0 + d * 0.72] : [cz]) {
      b.block(lx, y - 0.09, lz, 0.24, 0.03, 0.24, 0x4b4642, steel, 0, 0, 0, disc)
      b.block(lx, y - 0.105, lz, 0.17, 0.018, 0.17, 0xfff3d8, glow, 0, 0, 0, disc)
    }
  }
}

function northFacadeWall(
  b: Batch,
  x0: number,
  x1: number,
  z: number,
  topY = 17.56,
  wing?: 'lucua' | 'lucua1100',
  skipRange?: readonly [number, number],
) {
  const w = x1 - x0
  const cx = (x0 + x1) / 2
  const upperH = Math.max(1.2, topY - 14.66)
  // Warm limestone dado & upper horizontal-ribbed cladding along the building side.
  b.block(cx, 12.18, z - 0.06, w, 0.36, 0.14, bronze, steel)
  b.block(cx, 13.5, z - 0.08, w, 2.3, 0.12, limestone, stoneMat)
  b.block(cx, 14.65 + upperH / 2, z - 0.08, w, upperH, 0.12, warmStone, stoneMat)
  b.block(cx, topY - 0.22, z - 0.04, w - 0.2, 0.05, 0.08, 0xffeed2, glow)
  const bays = Math.max(2, Math.round(w / 5.4))
  const bayW = w / bays
  for (let i = 0; i <= bays; i++) {
    const px = x0 + bayW * i
    b.block(px, 12 + (topY - 12) / 2, z - 0.02, 0.34, topY - 12, 0.18, 0xe2ddd2, stoneMat)
  }
  if (!wing) return
  const portalMat = umedaFaceMaterial(
    {
      jp: wing === 'lucua' ? 'ルクア 3F 入口' : 'ルクア イーレ 3F 入口',
      en: wing === 'lucua' ? 'LUCUA 3F Entrance' : 'LUCUA 1100 3F Entrance',
      align: 'center',
    },
    3.6,
    0.42,
    'lucua',
    `3F ${wing} sky corridor entrance`,
  )
  const midBay = Math.floor(bays / 2)
  for (let i = 0; i < bays; i++) {
    const bx = x0 + (i + 0.5) * bayW
    if (skipRange && bx + bayW * 0.5 > skipRange[0] - 0.6 && bx - bayW * 0.5 < skipRange[1] + 0.6) continue
    const winW = Math.max(2.6, bayW - 0.85)
    const isPortal = i === midBay || (bays >= 10 && (i === 2 || i === bays - 3))
    if (isPortal) {
      // Recessed glazed double sliding door entry into LUCUA / LUCUA 1100 3F
      b.block(bx, 13.38, z - 0.01, winW, 2.68, 0.06, 0x262a31, steel)
      b.block(bx, 13.36, z + 0.025, winW - 0.26, 2.48, 0.02, 0xf2dfc0, glow)
      b.block(bx, 13.36, z + 0.042, winW - 0.22, 2.5, 0.018, 0x7ea6b6, glass)
      b.block(bx, 13.36, z + 0.055, 0.05, 2.52, 0.03, bronze, steel)
      b.block(bx, 15.05, z + 0.02, Math.min(3.8, winW), 0.48, 0.06, 0x191a1d, steel)
      b.wall(bx, 15.05, z + 0.056, Math.min(3.6, winW - 0.16), 0.42, 0, portalMat)
    } else if (i % 2 === 0) {
      // Illuminated 3F retail display showcase window
      b.block(bx, 13.52, z - 0.005, winW, 2.16, 0.05, 0x3b3632, steel)
      b.block(bx, 13.52, z + 0.024, winW - 0.22, 1.94, 0.02, i % 4 === 0 ? 0xf3e2c6 : 0xe5decb, glow)
      b.block(bx, 13.52, z + 0.04, winW - 0.18, 1.98, 0.016, 0x9ac0ce, glass)
      for (const h of [12.95, 13.55]) {
        b.block(bx, h, z + 0.032, winW - 0.34, 0.045, 0.024, 0x6c5e50)
      }
    }
  }
}

function oscInfoCounterArt(b: Batch) {
  const cx = (oscInfoDesk.x0 + oscInfoDesk.x1) / 2
  const cz = (oscInfoDesk.z0 + oscInfoDesk.z1) / 2
  const w = oscInfoDesk.x1 - oscInfoDesk.x0
  const d = oscInfoDesk.z1 - oscInfoDesk.z0
  const y = oscInfoDesk.y
  // Crisp marble-and-bronze Osaka Station City 3F North Information Counter
  b.block(cx, y + 0.52, cz, w - 0.08, 1.04, d - 0.08, 0xf2ede4, stoneMat)
  b.block(cx, y + 0.08, cz, w, 0.16, d, bronze, steel)
  b.block(cx, y + 1.06, cz, w + 0.06, 0.08, d + 0.06, 0xe8e2d6, stoneMat)
  b.block(cx, y + 0.96, cz + d / 2 - 0.02, w - 0.24, 0.04, 0.05, 0xffebc5, glow)
  // Information sign pylon rising cleanly behind the counter
  b.block(cx, y + 1.78, cz - 0.28, w - 0.5, 1.32, 0.18, 0x262930, steel)
  b.block(cx, y + 2.45, cz - 0.28, w - 0.44, 0.07, 0.22, 0xcab082, steel)
  const infoMat = umedaFaceMaterial(
    {
      jp: '総合インフォメーション',
      en: 'OSAKA STATION CITY INFORMATION',
      icons: ['info'],
      align: 'center',
    },
    w - 0.72,
    0.72,
    'osc',
    'OSC 3F Information Counter',
  )
  b.wall(cx, y + 2.02, cz - 0.18, w - 0.72, 0.72, 0, infoMat)
  b.wall(cx, y + 2.02, cz - 0.38, w - 0.72, 0.72, pi, infoMat)
  // Brochure racks flanking both ends of the counter
  for (const s of sides) {
    const rx = cx + s * (w / 2 - 0.32)
    b.block(rx, y + 1.24, cz + 0.18, 0.42, 0.32, 0.24, bronze, steel)
    b.block(rx, y + 1.28, cz + 0.24, 0.34, 0.22, 0.06, 0xf7f2e8)
  }
}

export function skyCorridorArt(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'North Gate 3F Sky Corridor'
  scene.add(root)
  const b = new Batch(root)

  // 1. East Carillon Staircase (#66) & curved 2F glass-balustrade landing bow.
  dressOpenStair(b, carillonStair, true)
  for (let i = 1; i < carillonBow.length; i++) {
    const [x0, z0] = carillonBow[i - 1]
    const [x1, z1] = carillonBow[i]
    glassBarrier(b, 6, x0, z0, x1, z1, 1.12, false)
  }
  pedestalSign(
    b,
    144.8,
    6,
    -62.8,
    2.52,
    { jp: '3F 連絡橋口・ノースゲートビル 3F', en: '3F Bridge Gate · North Gate 3F', icons: ['stairs'], arrow: 'up', badges: ['JR'] },
    { jp: 'カリヨン広場・阪急電車', en: 'Carillon Plaza · Hankyu', arrow: 'down', badges: ['HK'] },
    'Carillon 2F-3F stair foot',
  )
  pedestalSign(
    b,
    129.0,
    12,
    -55.4,
    0,
    { jp: '2F カリヨン広場・阪急・ヨドバシ', en: '2F Carillon Plaza · Hankyu · Yodobashi', icons: ['stairs'], arrow: 'down', badges: ['HK'] },
    { jp: '3F 連絡橋口・時空の広場', en: '3F Bridge Gate · Toki-no-Hiroba', arrow: 'up', badges: ['JR'] },
    'Carillon 3F stair top',
  )

  // 2. West Wind Garden Staircase (#1).
  dressOpenStair(b, westStair, false)
  pedestalSign(
    b,
    -135.4,
    6,
    -64.4,
    -pi / 2,
    { jp: '3F 連絡橋口・JR大阪駅', en: '3F Bridge Gate · JR Osaka Sta.', icons: ['stairs'], arrow: 'up', badges: ['JR'] },
    { jp: '風光の庭・イノゲート大阪', en: 'Wind Garden · INOGATE Osaka', arrow: 'up' },
    'Wind Garden 2F-3F stair foot',
  )
  pedestalSign(
    b,
    -126.5,
    12,
    -58.8,
    pi / 2,
    { jp: '2F 風光の庭・イノゲート大阪', en: '2F Wind Garden · INOGATE Osaka', icons: ['stairs'], arrow: 'down' },
    { jp: '3F 連絡橋口・アトリウム広場', en: '3F Bridge Gate · Atrium Plaza', arrow: 'up', badges: ['JR'] },
    'West 3F stair top',
  )

  // 3. Structural underside slabs for all 3F sky corridor decks (y=11.44..11.96).
  for (const [x0, z0, x1, z1] of [
    [127.4, -55.4, 131.6, -49.6],
    [116.2, -54.6, 127.6, -49.6],
    [47.5, -57.6, 116.4, -49.6],
    [47.5, -65.0, 55.5, -57.0],
    [16.0, -65.0, 52.0, -59.25],
    [-126.5, -57.6, -12.0, -49.6],
    [-126.5, -69.6, -120.3, -57.0],
  ]) {
    b.block((x0 + x1) / 2, 11.7, (z0 + z1) / 2, x1 - x0, 0.52, z1 - z0, 0xa8a69e, stoneMat)
  }

  // 4. Tall trackside clear glass-and-aluminum windbreak railings (1.54 m tall).
  const topN = rampPoint(carillonStair, carillonStair.length, -carillonStair.w)
  const topS = rampPoint(carillonStair, carillonStair.length, carillonStair.w)
  // East arm south edge & open east viewing corner
  glassBarrier(b, 12, 47.5, -49.6, 132.15, -49.6, 1.54, true)
  glassBarrier(b, 12, 132.15, -49.6, topS.x, topS.z, 1.54, true)
  glassBarrier(b, 12, topN.x, topN.z, 130.15, -55.4, 1.54, true)
  glassBarrier(b, 12, 130.15, -55.4, 127.4, -55.4, 1.54, true)
  // East elbow west rail & public north barrier overlooking 3F Paid Bridge Concourse
  glassBarrier(b, 12, 47.5, -59.25, 47.5, -49.6, 1.54, true)
  glassBarrier(b, 12, 16.0, -59.25, 47.5, -59.25, 1.54, true)
  // West arm south edge & west corner deck edges (leaving westStair mouth open)
  glassBarrier(b, 12, -126.5, -49.6, -12.0, -49.6, 1.54, true)
  glassBarrier(b, 12, -126.5, -49.6, -126.5, -59.55, 1.54, true)
  glassBarrier(b, 12, -126.5, -62.85, -126.5, -69.6, 1.54, true)
  glassBarrier(b, 12, -126.5, -69.6, -120.3, -69.6, 1.54, true)
  glassBarrier(b, 12, -120.3, -69.6, -120.3, -66.1, 1.54, false)
  glassBarrier(b, 12, -120.3, -63.5, -120.3, -57.6, 1.54, false)

  // 5. Recessed north building facades & covered soffit overhangs with circular downlights.
  northFacadeWall(b, 16.36, 55.5, -65.0, 16.36)
  northFacadeWall(b, 55.5, 116.4, -57.6, 17.56, 'lucua')
  northFacadeWall(b, 116.4, 127.4, -54.56)
  northFacadeWall(b, -120.3, -26.4, -57.6, 17.56, 'lucua1100', [westRestrooms.x0, westRestrooms.x1])
  soffitOverhang(b, 16.36, 52.0, -65.0, -59.25, 16.36)
  soffitOverhang(b, 47.5, 116.4, -57.6, -52.0)
  soffitOverhang(b, 116.4, 127.4, -54.6, -49.6)
  soffitOverhang(b, -120.0, -26.4, -57.6, -52.0)
  // Clean granite portal architrave at the 3F Atrium east opening (x=19.25, z∈[-65.2,-59.2])
  b.block(19.46, 15.96, -62.2, 0.42, 1.08, 6.2, 0x8a7d70, stoneMat)

  // 6. Real-world facilities along the 3F corridor: Coin Lockers, Restrooms & OSC Information Counter.
  coinLockerBank(b)
  restroomPortico(b, eastRestrooms.x0, eastRestrooms.x1, eastRestrooms.z0, eastRestrooms.y, '3F East restrooms')
  restroomPortico(b, westRestrooms.x0, westRestrooms.x1, westRestrooms.z0, westRestrooms.y, '3F West restrooms')
  oscInfoCounterArt(b)

  // 7. Continuous yellow tactile paving along both 3F arms.
  tactilePath(b, 12, [
    [16.0, -62.2],
    [50.6, -62.2],
    [50.6, -56.0],
    [115.0, -56.0],
    [118.0, -53.2],
    [129.6, -53.2],
  ])
  tactilePath(b, 12, [
    [-12.0, -56.0],
    [-124.2, -56.0],
    [-124.2, -61.2],
  ])
  tactilePath(b, 12, [
    [-124.2, -61.2],
    [-124.2, -67.7],
    [-121.6, -67.7],
  ])

  // 8. Overhead OSC directional hanging lightboxes along both arms.
  umedaHangingSign(b, {
    x: 22.0,
    y: 14.95,
    z: -62.1,
    w: 4.4,
    h: 0.78,
    rot: -pi / 2,
    ceilingY: 16.32,
    theme: 'osc',
    front: { jp: 'カリヨン広場・阪急・ヨドバシ', en: 'Carillon Plaza · Hankyu · Yodobashi (2F)', arrow: 'up', badges: ['HK'], icons: ['stairs'] },
    back: { jp: '連絡橋口・時空の広場・アトリウム', en: 'Bridge Gate · Toki-no-Hiroba · Atrium', arrow: 'up', badges: ['JR'] },
    name: '3F East junction sign',
  })
  umedaHangingSign(b, {
    x: 88.0,
    y: 15.35,
    z: -54.8,
    w: 4.4,
    h: 0.78,
    rot: -pi / 2,
    ceilingY: 17.5,
    theme: 'osc',
    front: { jp: '2F カリヨン広場・阪急電車', en: '2F Carillon Plaza · Hankyu', arrow: 'up', badges: ['HK'], icons: ['stairs'] },
    back: { jp: '3F 連絡橋口・コインロッカー', en: '3F Bridge Gate · Coin Lockers', arrow: 'up', badges: ['JR'], icons: ['locker'] },
    name: '3F East corridor mid sign',
  })
  umedaHangingSign(b, {
    x: -17.5,
    y: 15.35,
    z: -54.8,
    w: 4.4,
    h: 0.78,
    rot: pi / 2,
    ceilingY: 17.5,
    theme: 'osc',
    front: { jp: '風光の庭・イノゲート大阪 (2F)', en: 'Wind Garden · INOGATE Osaka (2F)', arrow: 'up', icons: ['stairs', 'elevator'] },
    back: { jp: '3F 連絡橋口・時空の広場・ルクア', en: '3F Bridge Gate · Toki-no-Hiroba · LUCUA', arrow: 'up', badges: ['JR'] },
    name: '3F West junction sign',
  })
  umedaHangingSign(b, {
    x: -86.0,
    y: 15.35,
    z: -54.8,
    w: 4.4,
    h: 0.78,
    rot: pi / 2,
    ceilingY: 17.5,
    theme: 'osc',
    front: { jp: '2F 風光の庭・イノゲート大阪', en: '2F Wind Garden · INOGATE Osaka', arrow: 'up', icons: ['stairs', 'elevator'] },
    back: { jp: '3F 連絡橋口・アトリウム広場', en: '3F Bridge Gate · Atrium Plaza', arrow: 'up', badges: ['JR'] },
    name: '3F West corridor mid sign',
  })

  b.finish(190)
  return (p: Pos) => {
    root.visible = p.y >= -1 && p.z > -150 && p.z < 75 && p.x > -210 && p.x < 210
  }
}

// ── 41st Interactive Lift: North Gate West Elevator (1F-2F-3F, JR Map A) ────
function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#1b1d20'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#c4a97a'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd27a'
      c.beginPath()
      if (dir > 0) {
        c.moveTo(44, 34)
        c.lineTo(72, 86)
        c.lineTo(16, 86)
      } else {
        c.moveTo(44, 94)
        c.lineTo(72, 42)
        c.lineTo(16, 42)
      }
      c.closePath()
      c.fill()
    }
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#fff1ce', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

function westLiftDirectory() {
  const map = canvas(384, 384, (c) => {
    c.fillStyle = '#1e1c1a'
    c.fillRect(0, 0, 384, 384)
    c.fillStyle = '#c8ab7a'
    c.fillRect(0, 0, 384, 8)
    label(c, 'NORTH GATE BLDG.', 192, 42, 22, '#e6d8be', 700, 'center')
    label(c, '西側エレベーター', 192, 74, 22, '#fff9ee', 620, 'center')
    const rows = [
      ['3F', '3F 西側連絡通路・連絡橋口'],
      ['2F', '風光の庭・ルクア イーレ 2F'],
      ['1F', '1F 西口北側コンコース'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 140 + i * 82
      c.fillStyle = '#4c4640'
      c.fillRect(24, y - 20, 336, 2)
      label(c, fl, 38, y + 14, 34, '#ffd482', 760, 'left')
      label(c, desc, 110, y + 14, 19, '#f4efe6', 540, 'left', 252)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

export function westCorridorLiftArt(scene: T.Scene) {
  const led = floorDisplay('2F')
  const { width: w, depth: d, yaw } = westCorridorLift.shaft
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.82
  const doorH = 2.34

  // Continuous shaft tower (y=0..16.8 m) with warm limestone cladding & observation glass slot.
  const tower = new T.Group()
  tower.name = 'North Gate West lift shaft'
  tower.position.set(westCorridorLift.x, 0, westCorridorLift.z)
  tower.rotation.y = yaw
  scene.add(tower)
  const tb = new Batch(tower)
  tb.block(0, 8.4, -hd + 0.14, w - 0.46, 16.8, 0.24, limestone, stoneMat)
  for (const s of sides) {
    tb.block(s * (hw - 0.12), 8.4, -0.11, 0.22, 16.8, d - 0.22, warmStone, stoneMat)
    tb.block(s * (hw + 0.01), 8.4, 0, 0.04, 16.2, 0.72, 0x87acb8, glass)
    tb.block(s * (hw + 0.02), 8.4, 0, 0.06, 16.8, 0.06, bronze, steel)
  }
  tb.block(0, 16.88, 0, w + 0.16, 0.22, d + 0.16, bronze, steel)
  tb.finish()

  const dirMat = westLiftDirectory()
  const portals = westCorridorLift.levels.map((y, idx) => {
    const code = liftFloor(westCorridorLift.numbers[idx])
    const g = new T.Group()
    g.name = `North Gate West lift ${code}`
    g.position.set(westCorridorLift.x, y, westCorridorLift.z)
    g.rotation.y = yaw
    scene.add(g)
    const b = new Batch(g)
    const fh = y === 0 ? 3.96 : 4.46
    for (const s of sides) {
      b.block(s * (doorHalf + (hw - doorHalf) / 2), fh / 2, hd - 0.08, hw - doorHalf, fh, 0.16, limestone, stoneMat)
      b.block(s * (doorHalf + 0.04), doorH / 2, hd + 0.02, 0.09, doorH + 0.06, 0.1, bronze, steel)
    }
    b.block(0, doorH + (fh - doorH) / 2, hd - 0.08, doorHalf * 2, fh - doorH, 0.16, limestone, stoneMat)
    b.block(0, doorH + 0.05, hd + 0.02, doorHalf * 2 + 0.24, 0.1, 0.1, bronze, steel)
    b.block(0, 0.02, hd + 0.02, doorHalf * 2, 0.04, 0.14, steelGray, steel)
    // Header sign, LED indicator, call panel & directory
    b.block(0, doorH + 0.64, hd + 0.04, 2.26, 0.42, 0.08, bronze, steel)
    b.wall(
      0,
      doorH + 0.64,
      hd + 0.09,
      2.14,
      0.36,
      0,
      umedaFaceMaterial(
        { jp: 'エレベーター', en: 'Elevator  1F–3F', icons: ['elevator'], align: 'center' },
        2.14,
        0.36,
        'osc',
        `North Gate West lift ${code} sign`,
      ),
    )
    b.block(0, doorH + 0.24, hd + 0.04, 0.48, 0.22, 0.06, 0x1a1c1f, steel)
    b.wall(0, doorH + 0.24, hd + 0.075, 0.42, 0.19, 0, led.material)
    b.block(doorHalf + 0.24, 1.08, hd + 0.04, 0.13, 0.34, 0.05, bronze, steel)
    b.block(doorHalf + 0.24, 1.14, hd + 0.07, 0.05, 0.05, 0.015, 0xffe49e, glow)
    b.block(doorHalf + 0.24, 1.02, hd + 0.07, 0.05, 0.05, 0.015, 0xffe49e, glow)
    b.wall(-(doorHalf + 0.24), 1.48, hd + 0.02, 0.42, 0.42, 0, dirMat)
    // Yellow tactile warning pad
    b.block(0, 0.016, hd + 0.44, 1.56, 0.018, 0.32, 0xe4b331)
    b.finish()

    const leaves = sides.map((s) => {
      const leaf = new T.Group()
      const lb = new Batch(leaf)
      lb.block(0, doorH / 2, 0, doorHalf - 0.02, doorH - 0.04, 0.05, 0xffffff, liftDoorMat)
      lb.block(0, 1.38, 0.03, 0.2, 0.96, 0.015, 0x7ca0b0, glass)
      lb.finish()
      leaf.position.set(s * (doorHalf / 2), 0, hd - 0.04)
      g.add(leaf)
      return { leaf, s }
    })
    return { g, y, leaves }
  })

  // Animated inner cabin on cabinLayer
  const cabin = new T.Group()
  cabin.name = 'North Gate West lift cabin'
  cabin.position.set(westCorridorLift.x, 6, westCorridorLift.z)
  cabin.rotation.y = yaw
  scene.add(cabin)
  const cb = new Batch(cabin)
  const cw = w - 0.56
  const cd = d - 0.56
  const ch = 2.48
  cb.block(0, 0.03, 0, cw, 0.06, cd, 0x3b3835, stoneMat)
  cb.block(0, ch + 0.04, 0, cw, 0.08, cd, 0xd8d3c8, stoneMat)
  cb.block(0, ch - 0.01, 0, cw - 0.34, 0.03, cd - 0.34, 0xfff4dd, glow)
  cb.block(0, ch / 2, -cd / 2 + 0.04, cw, ch, 0.08, 0xdad4c8, stoneMat)
  cb.block(0, 1.48, -cd / 2 + 0.09, cw * 0.56, 1.18, 0.02, 0x9ab3bc, glass)
  for (const s of sides) {
    cb.block(s * (cw / 2 - 0.04), ch / 2, 0, 0.08, ch, cd, 0xd3ccc0, stoneMat)
    cb.block(s * (cw / 2 - 0.12), 0.92, 0, 0.04, 0.04, cd - 0.28, silver, steel)
  }
  cb.block(0, 0.92, -cd / 2 + 0.14, cw - 0.28, 0.04, 0.04, silver, steel)
  cb.wall(0, ch - 0.26, cd / 2 - 0.1, 0.42, 0.19, pi, led.material)
  cb.finish()
  const innerLeaves = sides.map((s) => {
    const leaf = new T.Group()
    const lb = new Batch(leaf)
    lb.block(0, doorH / 2, 0, doorHalf - 0.02, doorH - 0.04, 0.04, 0xffffff, liftDoorMat)
    lb.finish()
    leaf.position.set(s * (doorHalf / 2), 0, cd / 2 - 0.06)
    cabin.add(leaf)
    return { leaf, s }
  })
  cabin.traverse((o) => {
    o.layers.set(cabinLayer)
  })
  cabin.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const active = ride?.lift === westCorridorLift ? ride : undefined
    const near = Math.hypot(p.x - westCorridorLift.x, p.z - westCorridorLift.z) < 88 && p.y >= -1
    tower.visible = near
    const docked = active && !active.moving
    if (active) {
      const motion = active.moving ? (active.to > active.from ? 1 : -1) : 0
      led.draw(liftFloor(active.floor), motion)
      cabin.visible = true
      cabin.position.y = active.y
      const slide = docked ? active.open * (doorHalf - 0.04) : 0
      for (const { leaf, s } of innerLeaves) leaf.position.x = s * (doorHalf / 2 + slide)
    } else {
      cabin.visible = false
      const nearest = westCorridorLift.levels.reduce((best, lv) =>
        Math.abs(lv - p.y) < Math.abs(best - p.y) ? lv : best,
      )
      led.draw(liftFloor(westCorridorLift.numbers[westCorridorLift.levels.indexOf(nearest)]), 0)
    }
    for (const { g, y, leaves } of portals) {
      g.visible = near && Math.abs(p.y - y) < 8.5
      const open = docked && active.y === y ? active.open * (doorHalf - 0.04) : 0
      for (const { leaf, s } of leaves) leaf.position.x = s * (doorHalf / 2 + open)
    }
  }
}
