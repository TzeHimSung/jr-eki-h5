import * as T from 'three'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  label,
  onResetArt,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { drawFountainBoyLandmark } from '../../station/umestWestArt.ts'
import {
  ARCH_GLASS_COLOR,
  archGlass,
  drawArchitecturalGlassWall,
  drawPortalThreshold,
} from '../../station/portalKit.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { planter } from '../interiors/planter.ts'
import { showcases } from '../interiors/showcases.ts'
import {
  artVoid,
  canopyPosts,
  coffee,
  cores1,
  cores2,
  inoFronts,
  inogateRing,
  liftFronts,
  lobbyDoors,
  northLine,
  pillars1,
  posts2,
  seatBeds,
  serviceRing,
  shuttleCore1f,
  shuttleHall1f,
  windBeds,
  windPath,
} from './inogateLayout.ts'

const pi = Math.PI,
  black = 0x211f1d,
  silver = 0xb1b1ae,
  brass = 0xab8156,
  oak = 0xa06d43
const beam = new T.MeshStandardMaterial({ roughness: 0.57, emissive: 0x261708 })
const stone = new T.MeshStandardMaterial({ roughness: 0.72, emissive: 0x25231f })
const lightRibStone = new T.MeshStandardMaterial({
  roughness: 0.78,
  metalness: 0.04,
  emissive: 0x2a2a28,
  emissiveIntensity: 0.24,
  side: T.FrontSide,
})
const splitStonePalette = [0xc2bfb8, 0xb5b2ab, 0xcac7c0, 0xa8a59e, 0xbbb8b1] as const

function frostedShuttlePortalSign() {
  const map = canvas(512, 1024, (c) => {
    // Frosted translucent architectural glass film matching 1f_shuttle_ev_portal_2026.webp
    c.fillStyle = '#c8d0d4'
    c.fillRect(0, 0, 512, 520)
    c.fillStyle = '#dde3e6'
    c.fillRect(0, 548, 512, 476)
    c.strokeStyle = '#9aa4aa'
    c.lineWidth = 4
    c.strokeRect(4, 4, 504, 512)
    c.strokeRect(4, 552, 504, 468)

    label(c, '6F  オフィスロビー', 256, 78, 52, '#14171a', 800, 'center', 460)
    c.fillStyle = '#2c3338'
    c.fillRect(46, 134, 420, 3)
    label(c, 'STARBUCKS', 256, 198, 50, '#111417', 820, 'center', 440)
    label(c, 'SHARE LOUNGE', 256, 286, 44, '#1c2024', 640, 'center', 440)
    label(c, '8時–22時', 256, 386, 52, '#14171a', 780, 'center', 420)
    label(c, '仕事も、カフェも、ゆとりの260席', 256, 458, 28, '#20262b', 640, 'center', 460)

    // Lower vertical EV zoning diagram (1F-22F)
    label(c, 'INOGATE OSAKA  EV案内', 256, 594, 28, '#1a2026', 740, 'center', 450)
    const rows: readonly [fl: string, title: string, accent: boolean][] = [
      ['18–22F', 'オフィス  High-rise', false],
      ['12–17F', 'オフィス  Mid-rise', false],
      ['9–11F', 'フレキシブルオフィス・会議室', false],
      ['6F', 'スカイロビー  STARBUCKS · SHARE LOUNGE', true],
      ['3–5F', 'バルチカ03  飲食店街', false],
      ['2F', 'エントランス  彩の路', false],
      ['1F', 'エントランス  水の路 (JR西口)', true],
    ]
    for (const [idx, [fl, title, accent]] of rows.entries()) {
      const ry = 636 + idx * 52
      c.fillStyle = accent ? '#25323e' : '#c2cbd0'
      c.fillRect(28, ry, 456, 42)
      label(c, fl, 42, ry + 22, 24, accent ? '#ffe3a8' : '#181e24', 760, 'left', 110)
      label(c, title, 152, ry + 22, 20, accent ? '#ffffff' : '#1f262c', 600, 'left', 320)
    }
  })
  const mat = new T.MeshBasicMaterial({
    name: 'INOGATE 1F Frosted Shuttle Portal Sign',
    map,
    side: T.FrontSide,
    toneMapped: false,
  })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function shuttleHallBlueDirectory() {
  const map = canvas(512, 768, (c) => {
    const grad = c.createLinearGradient(0, 0, 512, 768)
    grad.addColorStop(0, '#103a8c')
    grad.addColorStop(0.55, '#1954bd')
    grad.addColorStop(1, '#2672d6')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 768)

    // Left vertical building cross-section bar matching 1f_shuttle_ev_hall_interior_2024.jpg
    c.fillStyle = 'rgba(10, 26, 64, 0.42)'
    c.fillRect(28, 36, 178, 696)
    c.strokeStyle = 'rgba(186, 222, 255, 0.45)'
    c.lineWidth = 2
    c.strokeRect(28, 36, 178, 696)
    const tiers: readonly [fl: string, y: number, hi: boolean][] = [
      ['22F', 88, false],
      ['17F', 194, false],
      ['12F', 300, false],
      ['9F', 392, false],
      ['6F', 488, true],
      ['3–5F', 576, false],
      ['2F', 640, false],
      ['1F', 696, true],
    ]
    for (const [fl, y, hi] of tiers) {
      c.fillStyle = hi ? '#7ec8ff' : 'rgba(210, 234, 255, 0.25)'
      c.fillRect(42, y - 16, 150, 32)
      label(c, fl, 117, y, 26, hi ? '#0a214a' : '#eaf5ff', 760, 'center', 136)
    }

    // Right panel: crisp INOGATE monogram + vertical floor guide
    c.fillStyle = '#e8f4ff'
    c.fillRect(244, 152, 224, 3)
    label(c, 'I·G', 356, 102, 72, '#ffffff', 820, 'center', 220)
    label(c, 'INOGATE', 356, 206, 42, '#ffffff', 760, 'center', 236)
    label(c, 'OSAKA', 356, 252, 34, '#cfe7ff', 640, 'center', 220)

    c.fillStyle = 'rgba(255, 255, 255, 0.14)'
    c.fillRect(236, 316, 244, 186)
    label(c, '6F SKY LOBBY', 358, 354, 26, '#ffe5a6', 760, 'center', 224)
    label(c, 'TSUTAYA BOOKSTORE', 358, 398, 22, '#ffffff', 680, 'center', 224)
    label(c, 'STARBUCKS', 358, 434, 22, '#ffffff', 680, 'center', 224)
    label(c, 'SHARE LOUNGE', 358, 470, 22, '#ffffff', 680, 'center', 224)

    label(c, 'シャトルEV (EV3–EV6)', 358, 562, 22, '#d6ebff', 680, 'center', 232)
    label(c, '1F · 2F · 6F 直通', 358, 600, 28, '#ffffff', 760, 'center', 232)
    label(c, '8:00 – 22:00', 358, 650, 24, '#bfe1ff', 620, 'center', 220)
  })
  const mat = new T.MeshBasicMaterial({
    name: 'INOGATE 1F Shuttle Hall Blue Directory',
    map,
    side: T.FrontSide,
    toneMapped: false,
  })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function letters(text: string, worldW: number, worldH: number, tint = '#ffefda') {
  const aspect = Math.max(1, worldW / Math.max(0.1, worldH))
  const w = Math.min(1536, Math.max(512, Math.round(aspect >= 6 ? 1536 : 256 * aspect)))
  const h = Math.max(128, Math.round(w / aspect))
  const map = canvas(w, h, (c) => label(c, text, w / 2, h * 0.52, h * 0.68, tint, 630, 'center', w * 0.96))
  return new T.MeshBasicMaterial({ map, color: new T.Color(1.68, 1.58, 1.42), alphaTest: 0.36 })
}

function tactile(b: Batch, y: number, points: Point[]) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [X, Z] = points[i]
    const length = Math.hypot(X - x, Z - z),
      a = Math.atan2(X - x, Z - z)
    b.block((x + X) / 2, y + 0.022, (z + Z) / 2, 0.336, 0.021, length, 0xe0da30, jrPbr().tactilePbr, a)
    for (const k of [-1.5, -0.5, 0.5, 1.5]) {
      const [u, v] = localPoint(x, z, a, k * 0.075, length / 2)
      b.block(u, y + 0.039, v, 0.027, 0.019, length, 0xffff66, jrPbr().tactilePbr, a)
    }
    b.block(x, y + 0.044, z, 0.422, 0.043, 0.422, 0xfbf62d, jrPbr().tactilePbr)
  }
}

function lift(b: Batch, x: number, y: number, z: number, count: number) {
  const is2fOfficeShuttle = y === 6
  const metal = is2fOfficeShuttle ? 0x2c2d30 : 0x9e896c
  for (let i = 0; i < count; i++) {
    const u = x + (i + 0.5 - count / 2) * 2.94
    const activeShuttle = (y === 0 || y === 6) && i === 1
    // On 2F, center car (i === 1) belongs exclusively to inogateOfficeShuttleLift in inogateLiftArt.ts.
    if (is2fOfficeShuttle && activeShuttle) continue
    if (!activeShuttle) b.block(u, y + 1.52, z - 0.08, 2.69, 3.06, 0.16, black)
    for (const d of [-1, 1]) {
      if (!activeShuttle) b.block(u + d * 0.564, y + 1.316, z - 0.181, 1.114, 2.644, 0.072, metal, steel)
      b.block(
        u + d * 1.242,
        y + 1.331,
        z - 0.136,
        0.222,
        2.65,
        0.23,
        is2fOfficeShuttle ? 0x232426 : 0x766148,
        steel,
      )
      b.block(u + d * 1.242, y + 1.78, z - 0.254, 0.016, 1.045, 0.017, 0xfeb376, glow)
    }
    if (!activeShuttle) b.block(u, y + 2.869, z - 0.186, 0.346, 0.083, 0.088, 0xffe8b8, glow)
  }
  // 2F EV3-EV6 header sign is rendered by inogateLiftArt.ts with zero overlap.
  if (!is2fOfficeShuttle) {
    b.wall(
      x,
      y + 3.482,
      z - 0.173,
      3.21,
      0.55,
      pi,
      umedaFaceMaterial(
        { jp: 'エレベーター', en: 'Elevators', floor: '1F', icons: ['elevator'] },
        3.21,
        0.55,
        'inogate',
        'Inogate Elevator 1F',
      ),
    )
  }
}

function lid(b: Batch, level: number, opening: Point[]) {
  const ring = (points: Point[]) => points.map(([x, z]) => new T.Vector2(x, z))
  const skin = new T.Shape(ring(inogateRing))
  skin.holes.push(new T.Path(ring(opening)))
  if (level < 6) skin.holes.push(new T.Path(ring(artVoid)))
  const geo = new T.ShapeGeometry(skin)
  // Downward-facing (-Y) FrontSide dark ceiling panel (replaces legacy DoubleSide)
  b.block(0, level, 0, 1, 1, 1, 0x2a2d32, oscRetailPbr().darkCharcoalFrame, 0, pi / 2, 0, geo)
}

// Linear washes pick up the staggered stone strata along the pilotis.
// The drive and plant entrance are recessed, not additional retail.
function portico(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  const rng = random(12089)
  const northGuide = umedaFaceMaterial(
    {
      jp: 'イノゲート大阪 · バルチカ03',
      en: 'INOGATE OSAKA · BARCHICA 03 / JR West Gate',
      arrow: 'left',
      badges: ['JR'],
    },
    4.8,
    0.86,
    'inogate',
    'INOGATE 1F north facade guide',
  )
  const lobbyGuide = umedaFaceMaterial(
    {
      jp: 'バルチカ03  2F–5F · 猿田彦珈琲 2F',
      en: 'BARCHICA 03 Dining (2F–5F) / Office Lobby 6F',
      align: 'center',
    },
    4.6,
    0.86,
    'inogate',
    'INOGATE 1F lobby directory',
  )
  const eastApproachGuide = umedaFaceMaterial(
    {
      jp: 'イノゲート大阪 · 水の路',
      en: 'INOGATE OSAKA · Water Walk / Umekita Park',
      arrow: 'right',
    },
    4.4,
    0.86,
    'inogate',
    'INOGATE 1F east approach guide',
  )
  wallRuns(serviceRing, (x, z, r, w, i) => {
    // Warm granite base plinth + architectural taupe-stone upper cladding instead of flat dark gray.
    b.block(x, 0.48, z, w, 0.96, 0.252, 0x8a8278, stone, r)
    b.block(x, 3.15, z, w, 4.38, 0.246, 0x8a847d, jrPbr().flamedGranite, r)
    b.block(x, 5.16, z, w, 0.36, 0.264, 0x3b3836, steel, r)
    if (i !== 0 && i !== 1) return
    const n = Math.ceil(w / 8.75)
    for (let j = 0; j < n; j++) {
      const u = w * ((j + 0.5) / n - 0.5)
      const bayW = w / n
      const [a, c] = localPoint(x, z, r, u, 0.145)
      if (i === 0 && j === 1) {
        // Recessed glazed bicycle/facility vestibule bay near the west end
        b.block(a, 2.38, c, bayW - 1.1, 4.46, 0.05, 0x2c3438, steel, r)
        b.block(a, 2.24, c, bayW - 1.5, 4.12, 0.064, ARCH_GLASS_COLOR, archGlass(), r)
        for (let m = -2; m <= 2; m++) {
          const [mx, mz] = localPoint(x, z, r, u + m * ((bayW - 1.5) / 5), 0.165)
          b.block(mx, 2.24, mz, 0.08, 4.14, 0.06, 0x45413e, steel, r)
        }
      } else {
        // Warm bronze-charcoal architectural screen frame with fine vertical & horizontal ribs
        b.block(a, 2.86, c, bayW - 0.96, 3.84, 0.048, 0x383635, steel, r)
        for (let h = 0; h < 15; h++)
          fine.block(a, 1.08 + h * 0.248, c, bayW - 1.02, 0.032, 0.095, 0x67615a, steel, r)
        const [px, pz] = localPoint(x, z, r, u - bayW * 0.5 + 0.22, 0.155)
        b.block(px, 2.86, pz, 0.34, 4.78, 0.075, 0x9b9287, stone, r)
        const [lx, lz] = localPoint(x, z, r, u - bayW * 0.5 + 0.42, 0.175)
        b.block(lx, 2.95, lz, 0.036, 3.65, 0.045, 0xffdfad, glow, r)
      }
      // Illuminated INOGATE directional fascia at the east bay closest to Water Walk entrance
      if (i === 0 && j === n - 1) {
        const [bx, bz] = localPoint(x, z, r, u, 0.195)
        const [sx, sz] = localPoint(x, z, r, u, 0.218)
        b.block(bx, 3.22, bz, 4.96, 0.98, 0.04, 0x262524, steel, r)
        b.wall(sx, 3.22, sz, 4.8, 0.86, r, northGuide)
      }
      const [X, Z] = localPoint(x, z, r, u, 0.21)
      b.block(X, 4.899, Z, bayW - 1.06, 0.052, 0.075, warm, glow, r)
    }
  })
  const pbr = oscRetailPbr()
  const coreStone = [0x968c80, 0xaea69b, 0xa8a096, 0x958f85, 0x8c8275]
  for (const [i, [x, z, X, Z]] of cores1.entries()) {
    const w = X - x,
      d = Z - z
    const cx = (x + X) / 2,
      cz = (z + Z) / 2
    // Inset main body 3 cm so stone/bronze architectural cladding stays strictly inside collision bounds.
    b.block(cx, 2.585, cz, w - 0.06, 5.17, d - 0.06, 0x5c5752, pbr.darkCharcoalFrame)
    b.block(cx, 0.14, cz, w - 0.02, 0.28, d - 0.02, 0x3b3836, steel)
    b.block(cx, 4.97, cz, w - 0.02, 0.4, d - 0.02, 0x343231, steel)
    // North face: staggered architectural limestone strata + uplight/downlight coves
    for (let k = 0; k < 19; k++) {
      const n = Math.ceil(w / 1.843)
      for (let j = 0; j < n; j++) {
        const l = j === 0 ? x : x + ((j - (k % 2) * 0.44) * w) / n,
          h = j === n - 1 ? X : x + ((j + 1 - (k % 2) * 0.44) * w) / n
        const deep = rng()
        fine.block(
          (l + h) / 2,
          0.14 + k * 0.266,
          z - 0.043,
          h - l - 0.014,
          0.252,
          0.09 + deep * 0.051,
          coreStone[Math.floor(rng() * 5)],
          stone,
        )
      }
    }
    b.block(cx, 0.147, z - 0.116, w, 0.03, 0.11, 0xeec28e, glow)
    b.block(cx, 4.878, z - 0.269, w, 0.153, 0.59, dark, steel)
    b.block(cx, 4.751, z - 0.274, w - 0.17, 0.04, 0.18, 0xffe7bb, glow)

    // South, West, and East architectural cladding (warm limestone bays, bronze pilasters, indirect coves)
    const cladZ = (faceZ: number, dir: -1 | 1) => {
      const bays = Math.max(2, Math.round(w / 2.6))
      for (let j = 0; j < bays; j++) {
        const bx = x + 0.04 + ((w - 0.08) * (j + 0.5)) / bays
        const bw = (w - 0.08) / bays - 0.06
        b.block(bx, 2.52, faceZ - dir * 0.02, bw, 4.42, 0.035, coreStone[(i + j) % coreStone.length], stone)
      }
      for (let j = 0; j <= bays; j++) {
        const px = x + 0.06 + ((w - 0.12) * j) / bays
        b.block(px, 2.52, faceZ - dir * 0.012, 0.09, 4.44, 0.024, 0x725e4a, steel)
      }
      b.block(cx, 4.74, faceZ - dir * 0.01, w - 0.12, 0.042, 0.02, 0xffe7bb, glow)
    }
    const cladX = (faceX: number, dir: -1 | 1, skipCenter = false) => {
      const bays = Math.max(2, Math.round(d / 2.8))
      for (let j = 0; j < bays; j++) {
        const bz = z + 0.04 + ((d - 0.08) * (j + 0.5)) / bays
        const bd = (d - 0.08) / bays - 0.06
        b.block(faceX - dir * 0.02, 2.52, bz, 0.035, 4.42, bd, coreStone[(i + j + 2) % coreStone.length], stone)
      }
      for (let j = 0; j <= bays; j++) {
        const pz = z + 0.06 + ((d - 0.12) * j) / bays
        if (skipCenter && Math.abs(pz - cz) < 2.5) continue
        b.block(faceX - dir * 0.012, 2.52, pz, 0.024, 4.44, 0.09, 0x725e4a, steel)
      }
      b.block(faceX - dir * 0.01, 4.74, cz, 0.02, 0.042, d - 0.12, 0xffe7bb, glow)
    }
    cladZ(Z, 1)
    cladX(x, -1, false)
    cladX(X, 1, i === 2)

    // Backlit INOGATE east approach guide on far-east core (cores1[2] east face)
    if (i === 2) {
      b.block(X - 0.008, 3.15, cz, 0.014, 0.96, 4.54, 0x262423, steel)
      b.wall(X + 0.004, 3.15, cz, 4.4, 0.86, pi / 2, eastApproachGuide)
    }
  }

  // Carved 1F Shuttle EV Hall (EV3-EV6) inside the former cores1[1] envelope:
  // horizontal split-face light-grey stone walls, recessed ceiling LEDs, blue vertical
  // digital directory, Exit A frosted 6F glass portal, and open Water Walk north archway.
  const ribWallZ = (x0: number, x1: number, faceZ: number, dir: -1 | 1, y0 = 0.12, y1 = 4.6) => {
    const w = x1 - x0
    const rows = Math.max(1, Math.floor((y1 - y0) / 0.24))
    const cols = Math.max(1, Math.ceil(w / 1.45))
    for (let k = 0; k < rows; k++) {
      const ry = y0 + (k + 0.5) * 0.24
      for (let j = 0; j < cols; j++) {
        const l = j === 0 ? x0 : x0 + ((j - (k % 2) * 0.42) * w) / cols
        const h = j === cols - 1 ? x1 : x0 + ((j + 1 - (k % 2) * 0.42) * w) / cols
        if (h - l < 0.08) continue
        const d = 0.042 + rng() * 0.026
        fine.block(
          (l + h) / 2,
          ry,
          faceZ + dir * (d / 2),
          h - l - 0.014,
          0.224,
          d,
          splitStonePalette[Math.floor(rng() * splitStonePalette.length)],
          lightRibStone,
        )
      }
    }
  }
  const ribWallX = (
    z0: number,
    z1: number,
    faceX: number,
    dir: -1 | 1,
    y0 = 0.12,
    y1 = 4.6,
    skip?: (segZ0: number, segZ1: number, y: number) => boolean,
  ) => {
    const dLen = z1 - z0
    const rows = Math.max(1, Math.floor((y1 - y0) / 0.24))
    const cols = Math.max(1, Math.ceil(dLen / 1.35))
    for (let k = 0; k < rows; k++) {
      const ry = y0 + (k + 0.5) * 0.24
      for (let j = 0; j < cols; j++) {
        const l = j === 0 ? z0 : z0 + ((j - (k % 2) * 0.42) * dLen) / cols
        const h = j === cols - 1 ? z1 : z0 + ((j + 1 - (k % 2) * 0.42) * dLen) / cols
        if (h - l < 0.08) continue
        const zm = (l + h) / 2
        if (skip && skip(l, h, ry)) continue
        const t = 0.042 + rng() * 0.026
        fine.block(
          faceX + dir * (t / 2),
          ry,
          zm,
          t,
          0.224,
          h - l - 0.014,
          splitStonePalette[Math.floor(rng() * splitStonePalette.length)],
          lightRibStone,
        )
      }
    }
  }

  const [southCore, eastFlank, nePier, nwPier] = shuttleCore1f
  // 1) South core behind EV3-EV6 shafts: keep [-224.04, -215.16] x [-63.61, -60.90] x [0, 3.12]
  //    open for inogateLiftArt.ts 1F active doors & recessed shaft enclosure.
  {
    const [sx0, sz0, sx1, sz1] = southCore
    const rearZ0 = -60.9
    // Rear solid body south of shaft
    b.block((sx0 + sx1) / 2, 2.585, (rearZ0 + sz1) / 2, sx1 - sx0 - 0.06, 5.17, sz1 - rearZ0 - 0.06, 0x5c5752, pbr.darkCharcoalFrame)
    // West & east wing flanking the 1F EV bank pocket
    const wWingX1 = -224.04
    const eWingX0 = -215.16
    b.block((sx0 + wWingX1) / 2, 2.585, (sz0 + rearZ0) / 2, wWingX1 - sx0 - 0.04, 5.17, rearZ0 - sz0 - 0.04, 0x5c5752, pbr.darkCharcoalFrame)
    b.block((eWingX0 + sx1) / 2, 2.585, (sz0 + rearZ0) / 2, sx1 - eWingX0 - 0.04, 5.17, rearZ0 - sz0 - 0.04, 0x5c5752, pbr.darkCharcoalFrame)
    // Upper spandrel above 1F EV bank opening (set back at z >= -63.56 so lift fascia sits cleanly proud)
    b.block(
      (wWingX1 + eWingX0) / 2,
      4.145,
      (-63.56 + rearZ0) / 2,
      eWingX0 - wWingX1,
      2.05,
      rearZ0 + 63.56,
      0x343231,
      steel,
    )
    // Base & crown trim on exterior south/west/east faces
    b.block((sx0 + sx1) / 2, 0.14, (rearZ0 + sz1) / 2, sx1 - sx0 - 0.02, 0.28, sz1 - rearZ0 - 0.02, 0x3b3836, steel)
    b.block((sx0 + sx1) / 2, 4.97, (rearZ0 + sz1) / 2, sx1 - sx0 - 0.02, 0.4, sz1 - rearZ0 - 0.02, 0x343231, steel)
    // South & East exterior architectural limestone bays + bronze pilasters
    const sw = sx1 - sx0
    const sBays = Math.max(2, Math.round(sw / 2.6))
    for (let j = 0; j < sBays; j++) {
      const bx = sx0 + 0.04 + ((sw - 0.08) * (j + 0.5)) / sBays
      const bw = (sw - 0.08) / sBays - 0.06
      b.block(bx, 2.52, sz1 - 0.02, bw, 4.42, 0.035, coreStone[(1 + j) % coreStone.length], stone)
    }
    b.block((sx0 + sx1) / 2, 4.74, sz1 - 0.01, sw - 0.12, 0.042, 0.02, 0xffe7bb, glow)
    const sd = sz1 - sz0
    const eBays = Math.max(2, Math.round(sd / 2.8))
    for (let j = 0; j < eBays; j++) {
      const bz = sz0 + 0.04 + ((sd - 0.08) * (j + 0.5)) / eBays
      const bd = (sd - 0.08) / eBays - 0.06
      b.block(sx1 - 0.02, 2.52, bz, 0.035, 4.42, bd, coreStone[(3 + j) % coreStone.length], stone)
      b.block(sx0 + 0.02, 2.52, bz, 0.035, 4.42, bd, coreStone[(2 + j) % coreStone.length], stone)
    }
    b.block(sx1 - 0.01, 4.74, (sz0 + sz1) / 2, 0.02, 0.042, sd - 0.12, 0xffe7bb, glow)
    b.block(sx0 + 0.01, 4.74, (sz0 + sz1) / 2, 0.02, 0.042, sd - 0.12, 0xffe7bb, glow)
    // Backlit INOGATE 1F lobby directory on solid west wall south of EV portal
    b.block(sx0 + 0.008, 3.15, -59.0, 0.014, 0.96, 4.74, 0x262423, steel)
    b.wall(sx0 - 0.004, 3.15, -59.0, 4.6, 0.86, -pi / 2, lobbyGuide)
    // Ribbed split-face stone on vestibule-facing north wings of south core
    ribWallZ(sx0 + 0.06, wWingX1 - 0.02, sz0, -1, 0.12, 4.56)
    ribWallZ(eWingX0 + 0.02, shuttleHall1f.x1 - 0.02, sz0, -1, 0.12, 4.56)
    b.block((sx0 + wWingX1) / 2, 0.08, sz0 - 0.04, wWingX1 - sx0 - 0.08, 0.032, 0.05, 0xffe6ba, glow)
    b.block((eWingX0 + shuttleHall1f.x1) / 2, 0.08, sz0 - 0.04, shuttleHall1f.x1 - eWingX0 - 0.08, 0.032, 0.05, 0xffe6ba, glow)
  }

  // 2) East flank solid wall of 1F EV hall: ribbed stone interior + blue vertical directory + service door
  {
    const [ex0, ez0, ex1, ez1] = eastFlank
    const ew = ex1 - ex0,
      ed = ez1 - ez0
    b.block((ex0 + ex1) / 2, 2.585, (ez0 + ez1) / 2, ew - 0.06, 5.17, ed - 0.06, 0x5c5752, pbr.darkCharcoalFrame)
    b.block(ex1 - 0.02, 2.52, (ez0 + ez1) / 2, 0.035, 4.42, ed - 0.12, coreStone[2], stone)
    b.block(ex1 - 0.01, 4.74, (ez0 + ez1) / 2, 0.02, 0.042, ed - 0.12, 0xffe7bb, glow)
    // Interior ribbed light-grey stone facing west (-X) into EV hall:
    // split cleanly into 3 exact Z sub-spans below y = 2.76 (avoiding service door
    // [-68.56, -67.54] and blue directory [-67.04, -65.26]) + full span above y = 2.76,
    // keeping exact 0.24 m vertical course alignment with adjacent walls and 0 coplanar overlap.
    ribWallX(ez0 + 0.04, -68.62, ex0, -1, 0.12, 2.76)
    ribWallX(-67.48, -67.1, ex0, -1, 0.12, 2.76)
    ribWallX(-65.2, ez1 - 0.04, ex0, -1, 0.12, 2.76)
    ribWallX(ez0 + 0.04, ez1 - 0.04, ex0, -1, 2.76, 4.56)
    b.block(ex0 - 0.045, 0.08, (ez0 + ez1) / 2, 0.05, 0.032, ed - 0.16, 0xffe6ba, glow)
    // Recessed matte-black vertical blue digital directory (1f_shuttle_ev_hall_interior_2024.jpg)
    b.block(ex0 - 0.028, 1.44, -66.15, 0.044, 2.58, 1.78, black, steel)
    b.wall(ex0 - 0.058, 1.42, -66.15, 1.62, 2.34, -pi / 2, shuttleHallBlueDirectory())
    // Matte-black recessed service door north of directory (1f_shuttle_ev_portal_2026.webp)
    b.block(ex0 - 0.026, 1.38, -68.05, 0.04, 2.7, 1.02, 0x1d1e20, steel)
    b.block(ex0 - 0.05, 1.06, -67.64, 0.024, 0.03, 0.12, silver, steel)
  }

  // 3) NW & NE archway piers flanking the open north Water Walk archway (x in [-223.8, -215.4])
  for (const [pierIdx, [px0, pz0, px1, pz1]] of [nwPier, nePier].entries()) {
    const pw = px1 - px0,
      pd = pz1 - pz0
    const pcx = (px0 + px1) / 2,
      pcz = (pz0 + pz1) / 2
    b.block(pcx, 2.585, pcz, pw - 0.06, 5.17, pd - 0.06, 0x5c5752, pbr.darkCharcoalFrame)
    b.block(pcx, 0.14, pcz, pw - 0.02, 0.28, pd - 0.02, 0x3b3836, steel)
    b.block(pcx, 4.97, pcz, pw - 0.02, 0.4, pd - 0.02, 0x343231, steel)
    // North face staggered limestone strata matching neighboring cores1
    for (let k = 0; k < 19; k++) {
      const n = Math.max(1, Math.ceil(pw / 1.843))
      for (let j = 0; j < n; j++) {
        const l = j === 0 ? px0 : px0 + ((j - (k % 2) * 0.44) * pw) / n
        const h = j === n - 1 ? px1 : px0 + ((j + 1 - (k % 2) * 0.44) * pw) / n
        fine.block(
          (l + h) / 2,
          0.14 + k * 0.266,
          pz0 - 0.043,
          h - l - 0.014,
          0.252,
          0.09 + rng() * 0.051,
          coreStone[Math.floor(rng() * 5)],
          stone,
        )
      }
    }
    b.block(pcx, 0.147, pz0 - 0.116, pw, 0.03, 0.11, 0xeec28e, glow)
    b.block(pcx, 4.878, pz0 - 0.269, pw, 0.153, 0.59, dark, steel)
    b.block(pcx, 4.751, pz0 - 0.274, pw - 0.14, 0.04, 0.18, 0xffe7bb, glow)
    // Interior ribbed light-grey stone on archway reveal & south vestibule face
    ribWallZ(px0 + 0.04, px1 - 0.04, pz1, 1, 0.12, 4.56)
    b.block(pcx, 0.08, pz1 + 0.045, pw - 0.1, 0.032, 0.05, 0xffe6ba, glow)
    if (pierIdx === 0) {
      // NW pier east archway jamb (+X) & west exterior face (-X)
      ribWallX(pz0 + 0.06, pz1 - 0.06, px1, 1, 0.12, 3.56)
      b.block(px1 + 0.045, 0.08, pcz, 0.05, 0.032, pd - 0.14, 0xffe6ba, glow)
      b.block(px0 + 0.02, 2.52, pcz, 0.035, 4.42, pd - 0.1, coreStone[1], stone)
    } else {
      // NE pier west archway jamb (-X) & east exterior face (+X)
      ribWallX(pz0 + 0.06, pz1 - 0.06, px0, -1, 0.12, 3.56)
      b.block(px0 - 0.045, 0.08, pcz, 0.05, 0.032, pd - 0.14, 0xffe6ba, glow)
      b.block(px1 - 0.02, 2.52, pcz, 0.035, 4.42, pd - 0.1, coreStone[3], stone)
    }
  }

  // 4) Open North Archway overhead lintel & backlit Water Walk portal sign (clear headroom 3.58 m)
  {
    const ax0 = shuttleHall1f.northX0,
      ax1 = shuttleHall1f.northX1
    const aw = ax1 - ax0,
      acx = (ax0 + ax1) / 2
    b.block(acx, 4.42, -70.4, aw, 1.62, 2.96, 0x3b3836, steel)
    // Exterior north strata above archway opening
    for (let k = 14; k < 19; k++) {
      const n = Math.ceil(aw / 1.843)
      for (let j = 0; j < n; j++) {
        const l = j === 0 ? ax0 : ax0 + ((j - (k % 2) * 0.44) * aw) / n
        const h = j === n - 1 ? ax1 : ax0 + ((j + 1 - (k % 2) * 0.44) * aw) / n
        fine.block(
          (l + h) / 2,
          0.14 + k * 0.266,
          -71.943,
          h - l - 0.014,
          0.252,
          0.085,
          coreStone[Math.floor(rng() * 5)],
          stone,
        )
      }
    }
    b.block(acx, 4.878, -72.169, aw, 0.153, 0.59, dark, steel)
    b.block(acx, 4.751, -72.174, aw - 0.16, 0.04, 0.18, 0xffe7bb, glow)
    // Archway recessed soffit linear LEDs
    for (const sx of [acx - 1.5, acx + 1.5]) {
      b.block(sx, 3.59, -70.4, 0.075, 0.024, 2.66, 0xfffaf0, glow)
    }
    // Crisp north-facing Water Walk shuttle entrance header
    b.block(acx, 4.12, -72.02, 5.04, 0.72, 0.05, 0x222224, steel)
    b.wall(
      acx,
      4.12,
      -72.054,
      4.92,
      0.62,
      pi,
      umedaFaceMaterial(
        {
          jp: '6F オフィスロビー・シャトルEV (1F・2F・6F)',
          en: '6F Sky Lobby · TSUTAYA · SHARE LOUNGE Shuttle Lift',
          icons: ['elevator'],
        },
        4.92,
        0.62,
        'inogate',
        'INOGATE 1F North Shuttle Archway Header',
      ),
    )
  }

  // 5) West Exit A Glass Portal (x = -225.03): open automatic doorway z in [-68.6, -64.4],
  //    south glazed sidelight with frosted 6F STARBUCKS / SHARE LOUNGE sign (1f_shuttle_ev_portal_2026.webp).
  {
    const px = shuttleHall1f.x0
    const zMin = shuttleHall1f.z0,
      zMax = shuttleHall1f.z1
    const zMid = (zMin + zMax) / 2
    const spanZ = zMax - zMin
    // Matte-black header transom frame + low-iron architectural glass upper transom (clear doorway height 3.08 m)
    b.block(px + 0.09, 3.16, zMid, 0.18, 0.16, spanZ - 0.06, black, steel)
    b.block(px + 0.09, 4.62, zMid, 0.18, 0.24, spanZ - 0.06, black, steel)
    b.block(px + 0.09, 3.88, zMid, 0.036, 1.28, spanZ - 0.12, ARCH_GLASS_COLOR, archGlass())
    for (const mz of [-67.2, -65.8, -64.37]) {
      b.block(px + 0.09, 3.88, mz, 0.12, 1.28, 0.06, black, steel)
    }
    // North jamb return (z in [-68.86, -68.60], cleanly proud of nwPier z = -68.90 ribbed stone)
    b.block(px + 0.09, 2.31, -68.73, 0.18, 4.62, 0.26, black, steel)
    // South fixed glazed sidelight (z in [-64.4, -63.61]) holding frosted 6F graphic
    b.block(px + 0.09, 1.54, -64.37, 0.16, 3.08, 0.08, black, steel)
    b.block(px + 0.09, 1.54, -63.64, 0.16, 3.08, 0.08, black, steel)
    b.block(px + 0.09, 0.06, -64.005, 0.16, 0.12, 0.78, black, steel)
    b.block(px + 0.09, 1.54, -64.005, 0.036, 2.86, 0.68, ARCH_GLASS_COLOR, archGlass())
    const frostedMat = frostedShuttlePortalSign()
    // FrontSide graphic facing west into Exit A foyer + clean frosted backing facing east into hall
    b.wall(px - 0.015, 1.66, -64.005, 0.72, 1.44, -pi / 2, frostedMat)
    b.block(px + 0.16, 1.66, -64.005, 0.018, 1.44, 0.72, 0xd4dce0, archPlasterMat())
    // Matte-black architectural glass doors + stainless threshold track & walk-off mat
    drawPortalThreshold(b, {
      x: px + 0.09,
      y: 0,
      z: -66.505,
      yaw: -pi / 2,
      width: 4.14,
      doorHeight: 2.93,
      frameColor: black,
      accentColor: silver,
      depth: 0.24,
      doors: 'open-in',
      doorLeafDepth: 0.84,
      transom: false,
      mat: true,
      matSide: -1,
      downlight: true,
    })
  }

  // 6) Dropped matte-dark ceiling soffit & twin crisp white linear LED strips inside 1F EV vestibule
  {
    const vx = (shuttleHall1f.x0 + shuttleHall1f.x1) / 2
    const vz = (shuttleHall1f.z0 + shuttleHall1f.z1) / 2
    const vw = shuttleHall1f.x1 - shuttleHall1f.x0 - 0.16
    const vd = shuttleHall1f.z1 - shuttleHall1f.z0 - 0.1
    b.block(vx, 4.62, vz, vw, 0.08, vd, 0x222325, steel)
    for (const lx of [-221.1, -218.1]) {
      b.block(lx, 4.572, vz, 0.085, 0.022, vd - 0.24, 0xfffaf0, glow)
    }
    b.block(vx, 4.572, -66.25, vw - 0.5, 0.022, 0.085, 0xfffaf0, glow)
  }
  for (const { x, y, z, count } of liftFronts) if (y === 0) lift(b, x, y, z, count)
  for (const [x, z] of pillars1) {
    b.block(x, 2.585, z, 0.751, 5.17, 0.75, 0x3d4140, steel)
    for (const dir of [-1, 1]) {
      b.block(x + dir * 0.353, 2.53, z - 0.207, 0.034, 5.07, 0.191, silver, steel)
      b.block(x + dir * 0.359, 2.58, z + 0.31, 0.044, 5.14, 0.046, warm, glow)
    }
    b.block(x, 0.1, z, 0.779, 0.192, 0.777, 0x504e4d, steel)
    contact(b, x, 0.01, z, 3.27, 3.27)
  }
  // Refined 1F South Lobby architectural glass partitions & dual portal entrances (z = -69.05)
  for (const [x, X] of lobbyDoors) {
    drawArchitecturalGlassWall(b, {
      x: (x + X) / 2,
      y: 0,
      z: -69.05,
      yaw: 0,
      length: X - x - 0.08,
      height: 3.48,
      mullionPitch: 1.4,
      frameColor: 0x26292e,
      accentColor: brass,
    })
  }
  for (let i = 0; i < lobbyDoors.length - 1; i++) {
    const x0 = lobbyDoors[i][1],
      x1 = lobbyDoors[i + 1][0]
    drawPortalThreshold(b, {
      x: (x0 + x1) / 2,
      y: 0,
      z: -69.05,
      yaw: pi,
      width: x1 - x0 - 0.04,
      doorHeight: 2.68,
      topHeight: 3.48,
      frameColor: 0x26292e,
      accentColor: brass,
      depth: 0.26,
      doors: 'open-in',
      doorLeafDepth: 0.84,
      transom: true,
      mat: true,
      matSide: -1,
      downlight: true,
    })
  }
  b.block(-231.95, 4.203, -69.05, 13.978, 1.44, 0.483, 0x2c2926, pbr.darkCharcoalFrame)
  b.block(-231.95, 3.442, -69.23, 13.978, 0.047, 0.08, 0xffe3b4, glow)
  b.wall(-231.96, 4.122, -69.318, 9.27, 1.01, pi, letters('JR 大阪駅 西口  Osaka Station', 9.27, 1.01))
  b.wall(-232.17, 4.227, -68.788, 8.01, 0.952, 0, letters('INOGATE OSAKA', 8.01, 0.952))
  lid(b, 5.17, [
    [-236.81, -67.81],
    [-231.77, -67.81],
    [-231.77, -54.89],
    [-236.81, -54.89],
  ])
  // Interlayer plenum collars for 1F -> 2F escalator well and adjacent artVoid (zero shared-edge overlap)
  addWellCollar(b, {
    x0: -236.81,
    x1: -231.77,
    z0: -67.81,
    z1: -54.89,
    yLo: 5.15,
    yHi: 5.995,
    sides: ['N', 'S', 'W'],
    wallColor: 0x34363a,
    trimColor: brass,
    wallMaterial: pbr.darkCharcoalFrame,
  })
  // East wall of 1F -> 2F escalator well south of artVoid (z in [-63.92, -54.89])
  addWellCollar(b, {
    x0: -236.81,
    x1: -231.77,
    z0: -63.92,
    z1: -54.89,
    yLo: 5.15,
    yHi: 5.995,
    sides: ['E'],
    wallColor: 0x34363a,
    trimColor: brass,
    wallMaterial: pbr.darkCharcoalFrame,
  })
  // Shared 6.6 cm divider fascia between escalator well (-231.77) and artVoid (-231.70)
  b.block(-231.735, 5.5725, -65.985, 0.066, 0.845, 4.09, 0x34363a, pbr.darkCharcoalFrame)
  addWellCollar(b, {
    x0: -231.7,
    x1: -225.08,
    z0: -68.03,
    z1: -63.94,
    yLo: 5.15,
    yHi: 5.995,
    sides: ['N', 'S', 'E'],
    wallColor: 0x34363a,
    trimColor: brass,
    wallMaterial: pbr.darkCharcoalFrame,
  })
  for (let j = 0; j < 36; j++) {
    const x = -252.44 + j * 1.963,
      y = 4.973
    const z = northLine(x)
    const end = x < -236.7 || x > -225.0 ? -54.7 : -68.08
    b.block(x, y, (z + end) / 2, 0.286, 0.308, end - z, 0x3d3636, steel)
    b.block(x, 4.812, (z + end) / 2, 0.103, 0.064, end - z - 0.33, warm, glow)
    if (j % 3 === 0)
      for (const d of [-1, 1]) {
        b.block(x + d * 0.61, y - 0.12, z + 2.11, 0.063, 0.064, 2.83, brass, steel)
      }
  }
  tactile(b, 0, [
    [-227.52, -77.4],
    [-180.9, -80.5],
  ])
  tactile(b, 0, [
    [-227.52, -77.4],
    [-229.06, -75.44],
    [-228.59, -68.89],
    [-228.59, -53.4],
    [-211.76, -46.01],
  ])
  b.finish(172)
  fine.finish(81)
  drawFountainBoyLandmark(g)
}

function outerGlass(g: T.Group) {
  const b = new Batch(g)
  const pane = archGlass()
  for (const { x, z, yaw, length: w, open } of inoFronts) {
    const line = (
      u: number,
      y: number,
      v: number,
      W: number,
      H: number,
      D: number,
      tint: number,
      m: T.Material = solid,
    ) => {
      const [a, c] = localPoint(x, z, yaw, u, v)
      b.block(a, y, c, W, H, D, tint, m, yaw)
    }
    line(0, open ? 5.72 : 5.76, 0.06, w + 0.082, open ? 0.55 : 0.62, 0.441, silver, steel)
    line(0, 5.391, 0.118, w + 0.071, 0.089, 0.433, black, steel)
    line(0, 5.32, 0.202, w, 0.033, 0.11, warm, glow)
    line(0, 11.812, 0.031, w + 0.047, 0.425, 0.398, silver, steel)
    if (open) {
      drawPortalThreshold(b, {
        x,
        y: 6,
        z,
        yaw,
        width: w,
        doorHeight: 2.74,
        topHeight: 5.58,
        frameColor: 0x26292e,
        accentColor: brass,
        depth: 0.36,
        doors: 'open-in',
        doorLeafDepth: 0.88,
        transom: true,
        mat: true,
        matSide: -1,
        downlight: true,
      })
      // Proud exterior dark-charcoal sign box below the Wind Garden glass canopy (y = 9.95),
      // inset cleanly between portal jambs so transom glass & mullions stay 100% z-fight-free.
      line(0, 9.28, 0.25, w - 0.32, 0.78, 0.12, 0x202226, steel)
      line(0, 8.88, 0.25, w - 0.32, 0.024, 0.13, brass, steel)
      line(0, 9.68, 0.25, w - 0.32, 0.024, 0.13, brass, steel)
      line(0, 8.855, 0.25, w - 0.38, 0.028, 0.06, warm, glow)
      const [a, c] = localPoint(x, z, yaw, 0, 0.324)
      const east = x > -220
      b.wall(a, 9.28, c, w - 0.56, 0.68, yaw, letters(east ? 'INOGATE OSAKA' : 'イノゲート大阪', w - 0.56, 0.68))
      continue
    }
    const n = Math.ceil(w / 1.57)
    line(0, 8.858, 0, w, 5.67, 0.043, ARCH_GLASS_COLOR, pane)
    line(0, 6.124, 0, w, 0.187, 0.133, 0x4f5759, steel)
    line(0, 10.831, 0, w, 0.169, 0.184, 0x6f7273, steel)
    for (let i = 0; i <= n; i++) {
      const u = w * (i / n - 0.5)
      line(u, 8.84, 0.01, 0.059, 5.57, 0.142, 0x47494c, steel)
      if (i % 4 === 0) line(u, 8.91, 0.052, 0.161, 5.57, 0.335, silver, steel)
    }
  }
  b.finish()
}

function colourWalk(g: T.Group, kit: ReturnType<typeof greeneryKit>) {
  const b = new Batch(g),
    fine = new Batch(g)
  const pbr = oscRetailPbr()
  lid(b, 11.43, [
    [-228.94, -72.57],
    [-215.75, -72.57],
    [-215.75, -68.15],
    [-228.94, -68.15],
  ])
  // Interlayer plenum collar sealing 2F wood-slat depth & 2F -> 3F slab gap (11.02..11.995)
  addWellCollar(b, {
    x0: -228.94,
    x1: -215.75,
    z0: -72.57,
    z1: -68.15,
    yLo: 11.02,
    yHi: 11.995,
    wallColor: 0x34363a,
    trimColor: brass,
    wallMaterial: pbr.darkCharcoalFrame,
  })
  const rng2f = random(202612)
  for (const [i, [x, z, X, Z]] of cores2.entries()) {
    const w = X - x
    if (i === 5) {
      // Recessed 2F BARCHICA03 lift lobby back wall & shaft live in inogateLiftArt.ts;
      // keep only the rear solid core mass south of the lift shaft aligned cleanly to 11.43 ceiling.
      b.block((x + X) / 2, 8.715, (-57.3 + Z) / 2, w - 0.04, 5.43, Z + 57.3, black, pbr.darkCharcoalFrame)
      continue
    }
    if (i === 1) {
      // Carve active 2F Office Shuttle EV5 shaft pocket [-221.30, -217.90] x [-63.49, -60.90] x [6.0, 9.08]
      // so open animated doors reveal the illuminated cabin cleanly, and clad the EV3-EV6 portal surround
      // in horizontal split-face light-grey stone (matching 2f_iro_no_michi_shuttle_ev_portal_2026.webp).
      const rearZ0 = -60.9
      const pocketX0 = -221.3
      const pocketX1 = -217.9
      b.block((x + X) / 2, 8.715, (rearZ0 + Z) / 2, w, 5.43, Z - rearZ0, black, pbr.darkCharcoalFrame)
      b.block((x + pocketX0) / 2, 8.715, (z + rearZ0) / 2, pocketX0 - x, 5.43, rearZ0 - z, black, pbr.darkCharcoalFrame)
      b.block((pocketX1 + X) / 2, 8.715, (z + rearZ0) / 2, X - pocketX1, 5.43, rearZ0 - z, black, pbr.darkCharcoalFrame)
      b.block((pocketX0 + pocketX1) / 2, 10.255, (z + rearZ0) / 2, pocketX1 - pocketX0, 2.35, rearZ0 - z, black, pbr.darkCharcoalFrame)

      const portalX0 = -224.22
      const portalX1 = -214.98
      const n = Math.ceil(w / 1.114)
      for (let j = 0; j < n; j++) {
        const u = x + ((j + 0.5) * w) / n
        if (u > portalX0 && u < portalX1) continue
        b.block(u, 8.71, z - 0.051, w / n - 0.019, 5.4, 0.106, 0x62594f, steel)
        fine.block(u, 10.42, z - 0.123, w / n - 0.15, 0.036, 0.058, warm, glow)
      }
      // Ribbed split-face light-grey stone surround for 2F Shuttle EV portal (strictly behind z = -63.76
      // so inogateLiftArt.ts center doors, LED, and header sign have zero coplanar overlap).
      b.block(-223.99, 8.715, -63.61, 0.46, 5.43, 0.24, 0xbab7b0, lightRibStone)
      b.block(-215.21, 8.715, -63.61, 0.46, 5.43, 0.24, 0xbab7b0, lightRibStone)
      b.block(-219.6, 10.255, -63.6, 8.32, 2.35, 0.22, 0xbab7b0, lightRibStone)
      for (let k = 0; k < 22; k++) {
        const ry = 6.14 + k * 0.24
        for (const px of [-223.99, -215.21]) {
          fine.block(
            px,
            ry,
            -63.755,
            0.44,
            0.222,
            0.045,
            splitStonePalette[Math.floor(rng2f() * splitStonePalette.length)],
            lightRibStone,
          )
        }
        if (ry > 9.16) {
          const segs = 6
          const sw = 8.32 / segs
          for (let j = 0; j < segs; j++) {
            fine.block(
              -223.76 + (j + 0.5) * sw,
              ry,
              -63.735,
              sw - 0.016,
              0.222,
              0.045,
              splitStonePalette[Math.floor(rng2f() * splitStonePalette.length)],
              lightRibStone,
            )
          }
        }
      }
      // Warm soffit linear lights along the 2F ribbed-stone shuttle portal header
      fine.block(-219.6, 11.02, -63.84, 8.8, 0.032, 0.07, 0xfff0d0, glow)
      continue
    }
    b.block((x + X) / 2, 8.715, (z + Z) / 2, w, 5.43, Z - z, black, pbr.darkCharcoalFrame)
    const n = Math.ceil(w / 1.114)
    for (let j = 0; j < n; j++) {
      const u = x + ((j + 0.5) * w) / n
      b.block(u, 8.71, z - 0.051, w / n - 0.019, 5.4, 0.106, i === 3 ? 0x4c4b4b : 0x62594f, steel)
      if (i !== 3) fine.block(u, 10.42, z - 0.123, w / n - 0.15, 0.036, 0.058, warm, glow)
    }
    if (i === 3) {
      for (let k = 0; k < 40; k++)
        fine.block((x + X) / 2, 6.07 + k * 0.093, z - 0.118, w, 0.02, 0.051, 0x39383a, steel)
    }
  }
  for (const { x, y, z, count } of liftFronts) if (y === 6) lift(b, x, y, z, count)
  const rng = random(115)
  for (let j = 0; j < 475; j++) {
    const x = -305.36 + j * 0.261,
      start = northLine(x)
    const strip = (a: number, c: number) => {
      fine.block(x, 11.212, (a + c) / 2, 0.102, 0.385, c - a, rng() > 0.41 ? oak : 0xab7b4d, beam)
      if (j % 9 === 0) {
        for (let z = a + 1.54; z < c - 0.17; z += 2.814) {
          b.block(x, 10.976, z, 0.267, 0.078, 0.266, 0x44322a, steel)
          b.block(x, 10.93, z, 0.139, 0.067, 0.136, 0xffebc3, glow)
        }
      }
    }
    if (x < -229.12 || x > -215.6) strip(start, -63.34)
    else {
      strip(start, -72.72)
      strip(-68.02, -63.34)
    }
  }
  for (const [x, z] of posts2) {
    b.block(x, 8.715, z, 0.697, 5.43, 0.69, 0x373938, steel)
    b.block(x, 6.127, z, 0.717, 0.245, 0.717, steelGray, steel)
    b.block(x, 8.672, z + 0.361, 0.053, 4.44, 0.041, warm, glow)
  }
  for (const [i, [x, z, w, d]] of seatBeds.entries()) {
    planter(b, kit, x, 6, z, w, d, 0, 217 + i, i < 3 ? 0.596 : 0, 0xfff4d6)
    b.block(x, 6.407, z + d / 2 - 0.185, w, 0.087, 0.368, 0xf2e4cf, pbr.warmOak)
    for (let j = -2; j <= 2; j++)
      fine.block(x, 6.458, z + d / 2 - 0.184 + j * 0.072, w - 0.04, 0.044, 0.063, j % 2 ? 0xeedcc2 : 0xe4cda8, pbr.warmOak)
  }
  umedaHangingSign(b, {
    x: -212.46,
    y: 9.33,
    z: -70.34,
    w: 4.64,
    h: 0.82,
    rot: pi / 2,
    ceilingY: 11.2,
    theme: 'inogate',
    front: { jp: 'バルチカ03 3・4・5F', en: 'BARCHICA 03', arrow: 'up' },
    back: { jp: 'ルクア イーレ', en: 'LUCUA 1100', arrow: 'up', theme: 'osc' },
    name: 'Inogate Colour Walk east',
  })
  umedaHangingSign(b, {
    x: -262.37,
    y: 9.25,
    z: -69.42,
    w: 4.57,
    h: 0.82,
    rot: pi / 2,
    ceilingY: 11.2,
    theme: 'inogate',
    front: { jp: 'グラングリーン大阪 南館', en: 'Grand Green Osaka South', arrow: 'up', theme: 'grandGreen' },
    back: {
      jp: 'JR大阪駅 西口',
      en: 'JR Osaka Station West Gate',
      badges: ['JR'],
      arrow: 'up',
      theme: 'jrDark',
    },
    name: 'Inogate Colour Walk west',
  })
  tactile(b, 6, [
    [-181.21, -69.4],
    [-201.81, -69.4],
    [-211.67, -74.56],
    [-231.88, -74.56],
    [-237.16, -69.67],
    [-262, -69.65],
    [-298.1, -68.75],
  ])
  b.finish(163)
  fine.finish(111)
}

function windGarden(g: T.Group, kit: ReturnType<typeof greeneryKit>) {
  const b = new Batch(g)
  const canopy = archGlass()
  const plaster = archPlasterMat()
  const ink = 0x333534
  const angle = -0.005
  // Beams below the old platform span the street without a new road pier,
  // terminating cleanly flush at the east platform edge fascia (x = -142.05).
  for (const z of [-77.34, -72.63, -67.21, -62.11]) {
    b.block(-161.815, 5.524, z, 39.53, 0.764, 0.296, 0x594d42, steel, angle)
    b.block(-161.88, 5.133, z, 39.4, 0.113, 0.562, 0x564a3d, steel, angle)
  }
  // Finished architectural 1F underside soffit paneling, fascia trim & warm downlights
  // beneath the Wind Garden 2F bridge span (tucked cleanly between the 4 steel girders
  // at y = 5.72, strictly below raw grey y = 5.84 structural slab).
  for (const [z0, z1] of [
    [-77.15, -72.8],
    [-72.45, -67.38],
    [-67.03, -62.28],
  ] as const) {
    const cz = (z0 + z1) * 0.5
    const zd = z1 - z0
    b.block(-161.815, 5.72, cz, 39.42, 0.08, zd, 0xe4e0d5, plaster, angle)
    for (let x = -179.0; x <= -144.0; x += 5.0) {
      b.block(x, 5.665, cz, 0.14, 0.06, zd - 0.1, 0x4b4642, steel, angle)
      b.pipe(x + 2.5, 5.64, cz, x + 2.5, 5.68, cz, 0.2, 0x3b3835, steel)
      b.pipe(x + 2.5, 5.625, cz, x + 2.5, 5.645, cz, 0.145, warm, glow)
    }
  }
  // Warm underside edge cove accents along the north & south bridge fascia girders
  for (const z of [-77.34, -62.11]) {
    b.block(-161.815, 5.06, z, 39.18, 0.032, 0.14, 0xffdfb0, glow, angle)
  }
  // Finished 1F underside soffit paneling, ribs, fascia trim & downlights beneath the
  // Wind Garden East Landing (x∈[-142.1,-119.7], z∈[-89.2,-62.05]), cleanly punched
  // around the 1F->2F outdoor stair well (x∈[-140.9,-134.8], z∈[-83.8,-70.4]).
  const eastSoffitZones: readonly [x0: number, z0: number, x1: number, z1: number][] = [
    [-142.05, -89.18, -119.75, -83.8],
    [-142.05, -83.8, -140.9, -70.4],
    [-134.8, -83.8, -119.75, -70.4],
    [-142.05, -70.4, -119.75, -62.08],
  ]
  for (const [x0, z0, x1, z1] of eastSoffitZones) {
    const zw = x1 - x0,
      zd = z1 - z0
    const cx = (x0 + x1) * 0.5,
      cz = (z0 + z1) * 0.5
    b.block(cx, 5.72, cz, zw - 0.02, 0.08, zd - 0.02, 0xe4e0d5, plaster)
    if (zw >= 3.5 && zd >= 3.5) {
      const nx = Math.max(1, Math.floor(zw / 4.8))
      const nz = Math.max(1, Math.floor(zd / 4.8))
      for (let i = 0; i < nx; i++) {
        const lx = x0 + ((i + 0.5) * zw) / nx
        b.block(lx, 5.665, cz, 0.14, 0.06, zd - 0.14, 0x4b4642, steel)
        for (let j = 0; j < nz; j++) {
          const lz = z0 + ((j + 0.5) * zd) / nz
          b.pipe(lx + 1.2, 5.64, lz, lx + 1.2, 5.68, lz, 0.2, 0x3b3835, steel)
          b.pipe(lx + 1.2, 5.625, lz, lx + 1.2, 5.645, lz, 0.145, warm, glow)
        }
      }
    }
  }
  // Edge fascia trim around the Wind Landing perimeter (north, south, and full west edge at x = -142.05)
  // extending cleanly down to y = 5.13 so the 4 main bridge girders terminate flush with zero protruding tips.
  b.block(-130.9, 5.475, -89.18, 22.3, 0.69, 0.26, 0x594d42, steel)
  b.block(-130.9, 5.475, -62.08, 22.3, 0.69, 0.26, 0x594d42, steel)
  b.block(-142.05, 5.475, -75.63, 0.26, 0.69, 26.82, 0x594d42, steel)
  b.block(-130.9, 5.11, -89.18, 21.9, 0.032, 0.12, 0xffdfb0, glow)
  b.block(-130.9, 5.11, -62.08, 21.9, 0.032, 0.12, 0xffdfb0, glow)
  for (const [x, z] of canopyPosts) {
    b.block(x, 7.972, z, 0.207, 4.063, 0.214, ink, steel)
    b.block(x, 6.186, z, 0.221, 0.372, 0.224, 0x81817d, steel)
    for (const d of [-1, 1]) b.pipe(x, 9.34, z, x + d * 0.94, 9.931, z, 0.1, ink, steel, true)
  }
  for (let i = 0; i < 26; i++) {
    const x = -180.53 + i * 1.565,
      z = -69.4 + i * 0.00782
    b.block(x, 10.08, z, 1.536, 0.045, 6.539, ARCH_GLASS_COLOR, canopy, angle)
    b.block(x - 0.76, 9.954, z, 0.097, 0.187, 6.672, ink, steel, angle)
    if (i % 2 === 0) b.block(x, 9.858, z, 0.174, 0.054, 0.162, 0xffedc7, glow)
  }
  for (const d of [-1, 1]) {
    b.block(-161.42, 9.918, -69.3 + d * 3.19, 40.32, 0.312, 0.167, ink, steel, angle)
    b.block(-161.42, 9.77, -69.3 + d * 3.19, 40.32, 0.051, 0.14, 0xffe1b5, glow, angle)
  }
  for (const [i, [x, z, w, d]] of windBeds.entries()) {
    planter(b, kit, x, 6, z, w, d, 0, 462 + i, i === 2 ? 0 : i < 2 ? 0.497 : 0.663, 0xfff4d6)
  }
  tactile(b, 6, windPath)
  umedaHangingSign(b, {
    x: -145.36,
    y: 9.051,
    z: -69.18,
    w: 4.893,
    h: 0.8,
    rot: pi / 2,
    ceilingY: 9.95,
    theme: 'inogate',
    front: { jp: 'イノゲート大阪・バルチカ03', en: 'INOGATE OSAKA', arrow: 'up' },
    back: {
      jp: 'ルクア イーレ・JR大阪駅',
      en: 'LUCUA 1100 / JR Osaka Station',
      badges: ['JR'],
      arrow: 'up',
      theme: 'osc',
    },
    name: 'Wind Garden bridge overhead',
  })
  b.finish(209)
}

export function inogateArt(scene: T.Scene) {
  const kit = greeneryKit(scene)
  const compose = (name: string) => {
    const g = new T.Group()
    g.name = name
    scene.add(g)
    return g
  }
  const base = compose('Inogate Water Walk')
  const glassWall = compose('Inogate')
  const concourse = compose('Inogate Colour Walk')
  const garden = compose('Wind Garden')
  portico(base)
  outerGlass(glassWall)
  colourWalk(concourse, kit)
  windGarden(garden, kit)
  const cafe = showcases(scene, coffee, 'Sarutahiko')
  return (p: Pos) => {
    const above = p.y > -1,
      d = Math.hypot(p.x + 238, p.z + 70)
    base.visible = above && d < 242
    glassWall.visible = above && d < 379
    concourse.visible = above && d < 192
    garden.visible = above && Math.hypot(p.x + 156, p.z + 72) < 236
    cafe(p)
  }
}
