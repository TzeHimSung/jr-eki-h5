import * as T from 'three'
import { jrPbr } from '../station/jrPbrPalette.ts'
import {
  Batch,
  canvas,
  contact,
  glass,
  glow,
  label,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../core/art.ts'
import { drawJrMonogram, signMaterial, umedaFaceMaterial } from '../signage/index.ts'
import { ARCH_GLASS_COLOR, archGlass, drawPortalThreshold } from '../station/portalKit.ts'
import { taxiBooth } from '../station/perimeter1fLayout.ts'
import { greeneryKit } from '../districts/umekita/parkFlora.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import { fleet } from './traffic.ts'
import { Shop } from '../districts/interiors/interiorArt.ts'
import { pickups } from '../districts/umekita/greenTransitLayout.ts'
import { greenTransitArt } from '../districts/umekita/greenTransit.ts'
import { cityBoard } from '../signage/cityBusBoards.ts'
import type { UrbanData } from '../../../kit/city/types.ts'
import {
  SAKURA_ENCLOSURE_HEIGHT,
  cityIsland,
  cityKiosk,
  cityShelters,
  jrBays,
  parked,
  sakuraEnclosurePortals,
  sakuraEnclosureWalls,
  taxiShelter,
  terminalSouthZ,
} from './forecourtLayout.ts'
import { lightPool, rotaryIsland } from './forecourtGarden.ts'

function notice() {
  const map = canvas(544, 810, (c) => {
    c.fillStyle = '#f2efe6'
    c.fillRect(0, 0, 544, 810)
    c.fillStyle = '#166459'
    c.fillRect(0, 0, 544, 84)
    label(c, '時刻表', 31, 45, 41, 'white')
    label(c, 'BUS TIMETABLE', 511, 45, 25, 'white', 650, 'right')
    for (let j = 0; j < 18; j++) {
      const y = 114 + j * 37
      c.fillStyle = j % 2 ? '#e4f1e6' : '#cdd8e3'
      c.fillRect(11, y - 17, 522, 35)
      label(c, String(j + 6), 48, y, 23, '#212c33', 700, 'right')
      for (let k = 0; k < 6; k++) {
        c.fillStyle = k % 3 === 0 ? '#b7c6ce' : '#849a99'
        c.fillRect(63 + 78 * k, y - 5, 58, 8)
        c.fillRect(63 + 78 * k, y + 5, 46, 3)
      }
    }
  })
  return new T.MeshBasicMaterial({ map })
}
function highway(g: T.Group) {
  const b = new Batch(g)
  const sheet = new T.MeshStandardMaterial({
    metalness: 0.28, roughness: 0.45,
    map: canvas(384, 512, c => {
      c.fillStyle = '#efefeb'
      c.fillRect(0, 0, 384, 512)
      for (let v = 0; v < 512; v += 8) {
        c.fillStyle = v % 128 ? '#c4c6c4' : '#8a8c8a'
        c.fillRect(0, v, 384, 1.4)
        c.fillStyle = '#ffffff'
        c.fillRect(0, v + 2, 384, 1)
      }
    }),
  })
  // Step down from the flat underside of the 2F mall to the ribbed
  // metal canopy. The last return closes onto the 4.004 m LUCUA lid.
  const south = terminalSouthZ, north = -103.55, depth = south - north
  const width = 240 / 64, mid = (south + north) / 2
  b.block(0, 5.72, mid, 240, 0.19, depth, 0x484d50)
  for (let i = 0; i < 64; i++) {
    const x = -120 + width * i
    for (let j = 0; j < 4; j++)
      b.block(x + width / 2, 5.592, north + (j + 0.5) * depth / 4,
        width - 0.16, 0.12, depth / 4 - 0.018, 0xf3f4f2, sheet)
    b.block(x, 5.555, mid, 0.239, 0.16, depth, 0x33383c, steel)
    b.block(x + 0.112, 5.48, mid, 0.026, 0.048, depth, steelGray, steel)
    for (const z of [-100.5, -94.6, -88.7, -84.64]) {
      for (const side of [-1, 1]) {
        const v = z + side * 0.224
        b.pipe(x, 5.447, v, x, 5.481, v, 0.216, 0x747679, steel)
        b.pipe(x, 5.432, v, x, 5.453, v, 0.17, 0xfff7e9, glow)
      }
    }
  }
  for (const z of [south - 0.25, north + 0.26]) {
    b.block(0, 5.448, z, 240, 0.16, 0.49, 0x55595b, steel)
    b.block(0, 5.361, z, 239.96, 0.022, 0.108, warm, glow)
  }
  b.block(62.7, 4.781, south + 0.024, 92.68, 1.566, 0.12, 0xb9b5ac, sheet)
  b.block(62.7, 4.023, south - 0.087, 92.64, 0.064, 0.184, 0x414449, steel)
  b.block(62.7, 4.021, south - 0.187, 92.55, 0.027, 0.023, warm, glow)

  // Architectural flat canopy roof over the 1F JR Highway Bus Terminal east bays
  // (bays 8–10, x ∈ [41.15, 120.0], z ∈ [-103.55, -87.65]), viewed across the 2F
  // glass balustrade of the LUCUA East North Connecting Walkway. Every layer clears
  // both the 5.72 backing slab (top 5.815) and the 2F deck (y = 6.00) cleanly.
  const roofX0 = 41.15,
    roofX1 = 120.0,
    roofZ0 = -103.55,
    roofZ1 = -87.65
  const roofW = roofX1 - roofX0,
    roofCx = (roofX0 + roofX1) / 2
  const roofD = roofZ1 - roofZ0,
    roofCz = (roofZ0 + roofZ1) / 2
  b.block(roofCx, 5.845, roofCz, roofW, 0.03, roofD, 0x8b9094, solid)
  for (let rx = roofX0 + 1.2; rx <= roofX1 - 0.8; rx += 2.4) {
    b.block(rx, 5.882, -95.8, 0.065, 0.044, 15.0, 0xb3b8bc, steel)
  }
  // South storm-drainage gravel/gutter strip along z = -87.95 with recessed drain grates.
  b.block(roofCx, 5.87, -87.95, roofW - 0.3, 0.02, 0.56, 0x4f5357, solid)
  b.block(roofCx, 5.885, -88.26, roofW - 0.3, 0.05, 0.06, 0x7b8085, steel)
  for (let dx = 48; dx <= 118; dx += 12) {
    b.block(dx, 5.884, -87.95, 0.52, 0.008, 0.34, 0x2c3034, steel)
  }
  // Neat east-west maintenance walkway grating stripe resting above the standing seams.
  b.block(roofCx, 5.92, roofCz, roofW - 1.2, 0.024, 0.86, 0x777d82, steel)
  for (const s of [-1, 1]) {
    b.block(roofCx, 5.936, roofCz + s * 0.446, roofW - 1.2, 0.044, 0.032, 0x9ca2a6, steel)
  }
  // Perimeter dark-grey steel coping parapet along north (z = -103.55) & east (x = 120.0)
  // plus west edge flashing curb tucked cleanly outside the 2F deck edge.
  b.block(roofCx + 0.06, 5.92, roofZ0 - 0.12, roofW + 0.12, 0.4, 0.24, 0x3a3f44, steel)
  b.block(roofCx + 0.06, 6.135, roofZ0 - 0.12, roofW + 0.16, 0.03, 0.28, 0x5c6167, steel)
  b.block(roofX1 + 0.12, 5.92, roofCz, 0.24, 0.4, roofD, 0x3a3f44, steel)
  b.block(roofX1 + 0.12, 6.135, roofCz + 0.01, 0.28, 0.03, roofD - 0.02, 0x5c6167, steel)
  b.block(roofX0 + 0.08, 5.93, roofCz, 0.14, 0.14, roofD - 0.1, 0x5c6167, steel)

  b.block(0, -0.061, -96.5, 244, 0.088, 11.25, 0x4d4e53)
  const white = 0xfaf9eb
  for (const { x } of jrBays) {
    b.block(x - 1.67, -0.009, -94, 0.25, 0.015, 4.24, white)
    b.block(x + 4.82, -0.009, -96.04, 12.7, 0.015, 0.16, white)
    for (let k = 0; k < 4; k++) b.block(x + k * 3.15, -0.009, -100.94, 1.62, 0.015, 0.118, white)
    b.block(x + 4, -0.009, -98.64, 3.28, 0.015, 0.26, white)
    for (const side of [-1, 1])
      b.block(x + 2.24, -0.008, -98.64 + side * 0.378, 1.68, 0.016, 0.25, white, solid, -side * 0.51)
    b.block(x, 0.018, -90.45, 2.24, 0.026, 0.392, 0xe9e734, jrPbr().tactilePbr)
    for (let k = -5; k <= 5; k++)
      b.block(x + k * 0.196, 0.039, -90.45, 0.084, 0.017, 0.35, 0xffff46, jrPbr().tactilePbr)
  }
  // The hatch islands stop short of both zebra crossings and the parked coaches.
  for (const x of [-31.4, 62.4]) {
    for (const side of [-1, 1])
      b.block(x + 4.43, -0.009, -94.57 + side * 0.75, 9.04, 0.016, 0.14, white, solid, side * 0.168)
    for (let j = 1; j < 7; j++)
      b.block(x + 1.23 * j, -0.008, -94.57, 0.265, 0.015, j * 0.456, white, solid, 0.496)
  }
  b.finish(165)
}
function shelter(q: Shop, s: typeof cityShelters[number]) {
  const { canopy: { x, z, length }, width, height: h, center, span, screen, seatX, tactile } = s
  const dark = 0x344647, green = 0x176354, front = x - width / 2
  q.block(x, h, z, width, 0.096, length, 0xd6d5cc, steel)
  q.block(front + 0.049, h - 0.02, z, 0.098, 0.133, length - 0.01, green, steel)
  q.block(front + 0.054, h - 0.083, z, 0.082, 0.02, length - 0.043, warm, glow)
  for (let i = 1; i <= 4; i++)
    q.block(front + i * width / 5, h - 0.057, z, 0.037, 0.031, length - 0.18, steelGray, steel)
  q.block(screen - 0.284, h - 0.078, z, 0.116, 0.026, length - 0.29, warm, glow)
  for (const sign of [-1, 1]) {
    const v = center + sign * (span / 2 - 0.061)
    q.block(screen, h / 2, v, 0.133, h, 0.122, dark, steel)
    q.block(x, h - 0.064, v, width - 0.18, 0.048, 0.109, steelGray, steel)
    q.pipe(screen, h - 0.62, v, screen - 0.82, h - 0.078, v, 0.069, dark, steel)
    q.block(x, h - 0.035, z + sign * (length / 2 - 0.038), width - 0.04, 0.12, 0.077, dark, steel)
  }
  for (let j = -2; j <= 2; j++) {
    const v = z + j * length / 5
    q.round(front + 0.51, h - 0.05, v, 0.224, 0.032, dark, steel)
    q.round(front + 0.51, h - 0.069, v, 0.169, 0.017, 0xffe4b1, glow)
  }
  lightPool(q, front + 0.84, 0.021, center, 3.54)
  q.block(screen, h / 2, center, 0.049, h - 0.19, span - 0.16, 0xadd5da, glass)
  q.block(screen, 0.104, center, 0.108, 0.164, span - 0.16, steelGray, steel)
  for (const y of [1.096, 1.188, 2.77])
    q.block(screen, y, center, 0.056, y < 1.15 ? 0.064 : 0.026, span - 0.24, 0xdae7de)

  q.block(seatX, 0.314, center, 0.19, 0.12, span - 0.53, dark, steel)
  for (const v of s.pads) {
    q.block(seatX, 0.41, v, 0.57, 0.12, s.pitch - 0.034, 0x698c88)
    q.block(seatX + 0.245, 0.716, v, 0.081, 0.51, s.pitch - 0.034, 0x63807e)
    q.block(seatX, 0.174, v, 0.32, 0.349, 0.091, steelGray, steel)
  }
  contact(q, seatX, 0, center, 1.42, span + 0.49)
  q.block(tactile, 0.026, 0, 0.36, 0.032, 2.7, 0xe3d124, jrPbr().tactilePbr)
  for (let i = -13; i <= 13; i++)
    q.block(tactile, 0.048, i * 0.098, 0.294, 0.016, 0.042, 0xffff3d, jrPbr().tactilePbr)
}

function cityBuses(g: T.Group, table: T.Material) {
  const b = new Shop(g)
  const disk = new T.CylinderGeometry(1, 1, 1, 70)
  b.block(cityIsland.x, -0.101, cityIsland.z, 38.1, 0.085, 31.4, 0x46474c, solid, 0, 0, 0, disk)
  rotaryIsland(g, b)
  cityBoard(b, cityKiosk.x, 0, cityKiosk.z, cityKiosk.width, cityKiosk.height)
  for (let i = 0; i < 44; i++) {
    const t = (i * Math.PI) / 22
    const x = cityIsland.x + 22 * Math.cos(t),
      z = cityIsland.z + 16.56 * Math.sin(t)
    b.block(x, -0.031, z, 0.121, 0.04, 1.5, 0xf5df89, solid, -t)
  }
  for (const s of cityShelters) {
    const { bay } = s, q = b.at(bay)
    const info = umedaFaceMaterial(
      {
        exitCode: String(bay.number),
        jp: bay.lines.join(' ・ ') + '　' + bay.destination,
        en: '大阪シティバス / Osaka City Bus',
        icons: ['bus'],
      },
      3.66,
      0.83,
      'hanshinDept',
      `City Bus bay ${bay.number}`,
    )
    q.pipe(1.47, -0.08, 2.3, 1.47, s.height - 0.04, 2.3, 0.139, 0x676a68, steel)
    q.block(1.47, 1.47, 2.31, 0.169, 1.45, 0.969, 0x58836a)
    q.wall(1.56, 1.47, 2.31, 0.927, 1.37, Math.PI / 2, table)
    q.block(1.47, 2.968, 1.17, 0.131, 0.94, 3.78, 0x3b4142, steel)
    for (const side of [-1, 1])
      q.wall(1.47 + side * 0.081, 2.97, 1.17, 3.66, 0.83, (side * Math.PI) / 2, info)
    shelter(q, s)
  }
  b.finish()
}
function sakuraWestPortalHeroMaterial(w: number, h: number) {
  return signMaterial(
    `sakurabashi-west-portal-osc-hero-${w.toFixed(1)}`,
    w,
    h,
    (c, W, H) => {
      c.fillStyle = '#13171d'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#2c333c'
      c.fillRect(0, 0, W, 4)
      c.fillRect(0, H - 4, W, 4)
      drawJrMonogram(c, W * 0.14, H * 0.37, H * 0.0086, '#00a8ec')
      label(c, '大阪駅 桜橋口', W * 0.24, H * 0.35, H * 0.44, '#ffffff', 840, 'left', W * 0.46)
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(W * 0.26, H * 0.77, H * 0.115, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#0088d8'
      c.lineWidth = 4
      c.stroke()
      label(c, 'OSAKA STATION CITY  ·  SAKURABASHI GATE', W * 0.295, H * 0.77, H * 0.21, '#e6edf4', 720, 'left', W * 0.64)
    },
    {
      pxPerMeter: 180,
      maxW: 1280,
      maxH: 160,
      lit: true,
      name: 'Sakurabashi West portal JR OSAKA STATION CITY header',
      theme: 'jrDark',
      texts: ['大阪駅 桜橋口', 'OSAKA STATION CITY'],
      role: 'jr-portal-hero',
    },
  )
}

function sakuraSouthPosterMaterial(variant: number, w: number, h: number) {
  const palettes = [
    ['大阪ステーションシティ', 'OSAKA STATION CITY · SAKURABASHI', '#143356', '#79b8d1', '#f3cb74'],
    ['うめきた・西梅田エリア', 'UMEKITA · KITTE OSAKA · NISHI-UMEDA', '#1b4744', '#9bc7b4', '#ffd88c'],
    ['JR西日本 関西の旅', 'JR-WEST · KYOTO · KOBE · NARA', '#253252', '#d79b78', '#ffe8a8'],
  ] as const
  const [jp, en, c0, c1, accent] = palettes[variant % palettes.length]
  return signMaterial(
    `sakura-south-wall-poster-${variant}`,
    w,
    h,
    (c, W, H) => {
      const grad = c.createLinearGradient(0, 0, W, H)
      grad.addColorStop(0, c0)
      grad.addColorStop(1, c1)
      c.fillStyle = grad
      c.fillRect(0, 0, W, H)
      c.fillStyle = accent
      c.fillRect(0, 0, W, 8)
      c.fillRect(0, H - 8, W, 8)
      c.fillStyle = 'rgba(14,22,32,0.44)'
      c.fillRect(W * 0.05, H * 0.14, W * 0.9, H * 0.72)
      drawJrMonogram(c, W * 0.09, H * 0.19, H * 0.0036, '#ffffff')
      label(c, 'JR WEST', W * 0.9, H * 0.25, H * 0.095, accent, 740, 'right')
      label(c, jp, W * 0.5, H * 0.57, H * 0.165, '#ffffff', 800, 'center', W * 0.84)
      label(c, en, W * 0.5, H * 0.76, H * 0.09, '#e8eff5', 600, 'center', W * 0.84)
    },
    {
      pxPerMeter: 200,
      maxW: 512,
      maxH: 320,
      lit: true,
      name: `Sakurabashi south wall poster ${variant}`,
      theme: 'osc',
      texts: [jp, en],
      role: 'sakura-poster',
    },
  )
}

function sakuraWestPierInfoMaterial(side: 'ext' | 'int', w: number, h: number) {
  return signMaterial(
    `sakura-west-center-pier-${side}`,
    w,
    h,
    (c, W, H) => {
      c.fillStyle = '#141c24'
      c.fillRect(0, 0, W, H)
      c.fillStyle = side === 'ext' ? '#0088d8' : '#ffd400'
      c.fillRect(0, 0, W, H * 0.13)
      if (side === 'ext') {
        drawJrMonogram(c, W * 0.13, H * 0.065, H * 0.0022, '#ffffff')
        label(c, '桜橋口 ご案内', W * 0.58, H * 0.068, W * 0.105, '#ffffff', 800, 'center', W * 0.7)
      } else {
        label(c, '西口・KITTE大阪', W * 0.5, H * 0.068, W * 0.105, '#15191e', 820, 'center', W * 0.88)
      }
      const rows = side === 'ext'
        ? [
            ['JR 桜橋口 改札', 'JR Sakurabashi Gate'],
            ['エキマルシェ大阪', 'Eki Marche Osaka'],
            ['タクシーのりば', 'Taxi Stand'],
            ['中央南口・大丸', 'Central South / Daimaru'],
            ['地下鉄 四つ橋線', 'Subway Yotsubashi Line'],
          ]
        : [
            ['JR 大阪駅 西口', 'JR Osaka Sta. West Gate'],
            ['エキマルシェ UMEST', 'Eki Marche UMEST'],
            ['KITTE 大阪', 'KITTE Osaka / JP Tower'],
            ['イノゲート大阪', 'INOGATE Osaka'],
            ['うめきた地下口', 'Umekita Underground Gate'],
          ]
      for (const [idx, [jp, en]] of rows.entries()) {
        const y = H * (0.215 + idx * 0.155)
        c.fillStyle = '#2a3744'
        c.fillRect(W * 0.06, y + H * 0.072, W * 0.88, 2)
        label(c, jp, W * 0.08, y - H * 0.02, Math.min(W * 0.072, H * 0.052), '#ffffff', 720, 'left', W * 0.84)
        label(c, en, W * 0.08, y + H * 0.036, Math.min(W * 0.044, H * 0.032), '#bcd0de', 560, 'left', W * 0.84)
      }
    },
    {
      pxPerMeter: 240,
      maxW: 512,
      maxH: 512,
      lit: true,
      name: `Sakurabashi West center pier info ${side}`,
      theme: 'jrDark',
      texts: side === 'ext' ? ['桜橋口', 'Sakurabashi Gate'] : ['西口', 'KITTE大阪'],
      role: 'directory',
    },
  )
}

function sakuraEnclosure(g: T.Group, b: Batch) {
  const { paintedSteel, perforatedMetal, flamedGranite, honedMarble } = jrPbr()
  const glassMat = archGlass()
  const kit = greeneryKit(g)
  const H = SAKURA_ENCLOSURE_HEIGHT

  // 1. Solid full-height (0..4.05 m) Sakurabashi South & West walls driven from forecourtLayout.ts
  for (const w of sakuraEnclosureWalls) {
    const part = (u: number, y: number, v: number, W: number, Ht: number, D: number, color: number, m: T.Material = solid) => {
      const [X, Z] = localPoint(w.x, w.z, w.yaw, u, v)
      b.block(X, y, Z, W, Ht, D, color, m, w.yaw)
    }

    if (w.kind === 'southClerestory') {
      // Matches 1f_sakurabashi_descent_right_2025.jpg:
      // dark flamed granite plinth (0..0.28) + warm travertine lower wall (0.28..2.12)
      // + dark-aluminum mullioned clerestory windows showing lush green hedge (2.12..3.38)
      // + satin-aluminum ceiling fascia bulkhead (3.38..4.05).
      const d = w.depth
      part(0, 0.14, 0, w.width + 0.02, 0.28, d + 0.02, 0x3b3e42, flamedGranite)
      part(0, 1.2, 0, w.width, 1.84, d, 0xded6c5, honedMarble)
      for (const jy of [0.74, 1.2, 1.66, 2.08]) {
        part(0, jy, 0, w.width + 0.008, 0.016, d + 0.008, 0xb5ada0, steel)
      }
      // Dark granite clerestory sill coping at y = 2.12
      part(0, 2.13, 0, w.width + 0.02, 0.06, d + 0.02, 0x3e4247, flamedGranite)
      // Clerestory window band (2.16..3.38): recessed architectural glazing + dark aluminum mullions
      const winLo = 2.16, winHi = 3.38, winH = winHi - winLo, winY = (winLo + winHi) / 2
      part(0, winLo + 0.03, -0.05, w.width, 0.06, 0.14, 0x2f343a, steel)
      part(0, winHi - 0.03, -0.05, w.width, 0.06, 0.14, 0x2f343a, steel)
      part(0, winY, -0.05, w.width - 0.12, winH - 0.08, 0.03, ARCH_GLASS_COLOR, glassMat)
      const bays = Math.max(2, Math.round(w.width / 1.38))
      for (let i = 0; i <= bays; i++) {
        const mu = -w.width / 2 + (w.width * i) / bays
        const end = i === 0 || i === bays
        part(mu, winY, -0.03, end ? 0.14 : 0.072, winH, end ? d : 0.16, 0x30353b, steel)
        if (!end && i % 2 === 0) {
          part(mu, 1.2, -d / 2 - 0.003, 0.014, 1.82, 0.008, 0xb5ada0, steel)
        }
      }
      // Lush evergreen hedge tucked immediately behind clerestory glazing inside the exterior reveal
      // (roadClear remains untouched while framing vibrant exterior foliage through the windows)
      const shrubs = Math.max(4, Math.round(w.width / 0.72))
      for (let s = 0; s < shrubs; s++) {
        const su = -w.width / 2 + 0.36 + ((w.width - 0.72) * s) / Math.max(1, shrubs - 1)
        const [sx, sz] = localPoint(w.x, w.z, w.yaw, su, 0.11)
        const scaleY = 0.85 + (s % 3) * 0.14
        b.block(sx, 2.18, sz, 0.68, scaleY, 0.2, s % 2 ? 0x457337 : 0x5c8f43, kit.mat, (s * 1.1) % 6.28, 0, 0, kit.shrubbery)
        b.block(sx, 2.68, sz, 0.64, 0.62 + (s % 2) * 0.14, 0.18, s % 3 ? 0x6ca24d : 0x4d7e3b, kit.mat, (s * 2.1) % 6.28, 0, 0, kit.shrubbery)
      }
      // Satin-aluminum ceiling fascia bulkhead (3.38..4.05 m) meeting the 4.05 m concourse soffit cleanly
      part(0, 3.715, 0, w.width + 0.01, 0.67, d, 0xc8cac7, paintedSteel)
      part(0, 3.39, 0, w.width + 0.02, 0.044, d + 0.02, 0x33383e, steel)
      part(0, H - 0.02, 0, w.width + 0.02, 0.04, d + 0.02, 0x33383e, steel)

      // Framed JR poster/lightbox bays on interior (north) face, clear of B1 stair head [-117.6, -114.9]
      const posterOffsets = w.id === 'sakuraSouthWest' ? [-1.85, 1.75] : [-1.52]
      for (const [pi, pu] of posterOffsets.entries()) {
        const pW = 1.96, pH = 1.22, pY = 1.28
        part(pu, pY, -d / 2 - 0.022, pW + 0.14, pH + 0.14, 0.044, 0x262a30, steel)
        part(pu, pY + pH / 2 + 0.025, -d / 2 - 0.036, pW, 0.02, 0.02, 0xffefcc, glow)
        const [px, pz] = localPoint(w.x, w.z, w.yaw, pu, -d / 2 - 0.046)
        b.wall(px, pY, pz, pW, pH, w.yaw + Math.PI, sakuraSouthPosterMaterial((w.id === 'sakuraSouthWest' ? 0 : 2) + pi, pW, pH))
      }
    } else if (w.kind === 'southReturn') {
      // Full-height architectural return tying southStair cleanly into the taxiShelter backing wall
      const alongZ = w.depth > w.width
      const span = alongZ ? w.depth : w.width
      const thick = alongZ ? w.width : w.depth
      const rYaw = alongZ ? Math.PI / 2 : w.yaw
      const rPart = (u: number, y: number, v: number, W: number, Ht: number, D: number, color: number, m: T.Material = solid) => {
        const [X, Z] = localPoint(w.x, w.z, rYaw, u, v)
        b.block(X, y, Z, W, Ht, D, color, m, rYaw)
      }
      rPart(0, 0.14, 0, span, 0.28, thick + 0.02, 0x3b3e42, flamedGranite)
      rPart(0, 1.2, 0, span, 1.84, thick, 0xded6c5, honedMarble)
      rPart(0, 2.75, 0, span, 1.26, thick - 0.01, 0xa2a6a4, perforatedMetal)
      for (let sy = 2.26; sy <= 3.3; sy += 0.18) {
        rPart(0, sy, 0, span - 0.04, 0.024, thick + 0.016, 0x676c70, steel)
      }
      rPart(0, 3.715, 0, span + 0.02, 0.67, thick + 0.01, 0xc8cac7, paintedSteel)
      rPart(0, 3.39, 0, span + 0.02, 0.044, thick + 0.02, 0x33383e, steel)
    } else {
      // Monumental West Entrance Portal piers at x = -138.0 (1f_west_to_sakurabashi_viaduct_crosswalk_2026.webp):
      // dark flamed granite exterior (-X), warm travertine interior (+X), stainless corner trim & capital fascia.
      const span = w.depth
      const thick = w.width
      // Dark flamed granite exterior face (-X half) + warm beige travertine interior face (+X half)
      b.block(w.x - thick * 0.25, H / 2, w.z, thick * 0.5, H, span, 0x2a2e34, flamedGranite)
      b.block(w.x + thick * 0.25, H / 2, w.z, thick * 0.5, H, span, 0xded6c5, honedMarble)
      // Granite base plinth (0..0.28 m) and dark architectural capital fascia (3.43..4.05 m)
      b.block(w.x, 0.14, w.z, thick + 0.03, 0.28, span + 0.02, 0x23272c, flamedGranite)
      b.block(w.x, 3.74, w.z, thick + 0.02, 0.62, span + 0.02, 0x1e2228, paintedSteel)
      b.block(w.x, 3.43, w.z, thick + 0.03, 0.036, span + 0.03, 0xb4bac0, steel)
      // Crisp horizontal stone panel reveals
      for (const jy of [0.96, 1.88, 2.78]) {
        b.block(w.x - thick * 0.5 - 0.004, jy, w.z, 0.012, 0.018, span - 0.04, 0x1a1d22, steel)
        b.block(w.x + thick * 0.5 + 0.004, jy, w.z, 0.012, 0.018, span - 0.04, 0xb6aea0, steel)
      }
      // Subtle brushed stainless corner trim strips on all four vertical arrises
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          b.block(w.x + sx * (thick / 2 + 0.004), H / 2, w.z + sz * (span / 2 - 0.015), 0.024, H - 0.06, 0.03, 0xb6bcc0, steel)
        }
      }
      // Illuminated station info panel on monumental center pier (z in [46.2, 49.4])
      if (w.id === 'sakuraWestCenterPier') {
        const iW = 1.82, iH = 1.68, iY = 1.84
        b.block(w.x - thick / 2 - 0.02, iY, w.z, 0.04, iH + 0.14, iW + 0.14, 0x1c2026, steel)
        b.wall(w.x - thick / 2 - 0.044, iY, w.z, iW, iH, -Math.PI / 2, sakuraWestPierInfoMaterial('ext', iW, iH))
        const intW = 1.62, intH = 1.54
        b.block(w.x + thick / 2 + 0.02, iY, w.z, 0.04, intH + 0.12, intW + 0.12, 0x262b31, steel)
        b.wall(w.x + thick / 2 + 0.044, iY, w.z, intW, intH, Math.PI / 2, sakuraWestPierInfoMaterial('int', intW, intH))
      }
    }
  }

  // 2. All 4 open ground-level architectural portals (ZERO ground obstruction)
  const westHeroMat1 = sakuraWestPortalHeroMaterial(5.9, 0.56)
  const westHeroMat2 = sakuraWestPortalHeroMaterial(6.6, 0.56)
  for (const p of sakuraEnclosurePortals) {
    const isWest = p.id === 'westPortal1' || p.id === 'westPortal2'
    drawPortalThreshold(b, {
      x: p.x,
      y: 0,
      z: p.z,
      yaw: p.yaw,
      width: p.width,
      doorHeight: p.doorHeight,
      topHeight: p.topHeight,
      headerBand: p.headerBand,
      headerColor: isWest ? 0x181c22 : 0x262b31,
      frameColor: isWest ? 0x1e2228 : 0x2c3035,
      accentColor: 0xb6bbc0,
      depth: p.depth,
      doors: 'open-in',
      mat: true,
    })
    const signY = p.topHeight - p.headerBand / 2
    const faceOff = p.depth * 0.48 + 0.016
    if (p.id === 'westTaxiExit') {
      const sW = 6.2, sH = 0.48
      b.wall(
        p.x,
        signY,
        p.z - faceOff,
        sW,
        sH,
        Math.PI,
        umedaFaceMaterial({ jp: 'タクシーのりば・四つ橋筋', en: 'Taxi & Yotsubashi-suji', icons: ['taxi'], align: 'center' }, sW, sH, 'jrDark', 'Sakurabashi West Taxi Exit interior'),
      )
      b.wall(
        p.x,
        signY,
        p.z + faceOff,
        sW,
        sH,
        0,
        umedaFaceMaterial({ jp: 'JR 大阪駅 桜橋口', en: 'JR Osaka Sta. Sakurabashi Gate', badges: ['JR'], align: 'center' }, sW, sH, 'jrDark', 'Sakurabashi West Taxi Exit exterior'),
      )
    } else if (p.id === 'mainTaxiExit') {
      const sW = 4.6, sH = 0.48
      b.wall(
        p.x,
        signY,
        p.z - faceOff,
        sW,
        sH,
        Math.PI,
        umedaFaceMaterial({ jp: 'タクシーのりば', en: 'Taxi Stand', icons: ['taxi'], align: 'center' }, sW, sH, 'jrDark', 'Sakurabashi Main Taxi Exit interior'),
      )
      b.wall(
        p.x,
        signY,
        p.z + faceOff,
        sW,
        sH,
        0,
        umedaFaceMaterial({ jp: 'JR 大阪駅 桜橋口', en: 'JR Osaka Sta. Sakurabashi', badges: ['JR'], align: 'center' }, sW, sH, 'jrDark', 'Sakurabashi Main Taxi Exit exterior'),
      )
    } else if (p.id === 'westPortal1') {
      b.wall(p.x - faceOff, signY, p.z, 5.9, 0.56, -Math.PI / 2, westHeroMat1)
      b.wall(
        p.x + faceOff,
        signY,
        p.z,
        5.6,
        0.52,
        Math.PI / 2,
        umedaFaceMaterial({ jp: 'JR 大阪駅 西口・エキマルシェ大阪 UMEST', en: 'West Gate · Eki Marche UMEST (Crosswalk)', badges: ['JR'], align: 'center' }, 5.6, 0.52, 'jrDark', 'Sakurabashi West Portal 1 interior'),
      )
    } else if (p.id === 'westPortal2') {
      b.wall(p.x - faceOff, signY, p.z, 6.6, 0.56, -Math.PI / 2, westHeroMat2)
      b.wall(
        p.x + faceOff,
        signY,
        p.z,
        6.2,
        0.52,
        Math.PI / 2,
        umedaFaceMaterial({ jp: 'KITTE大阪・JPタワー大阪・西口', en: 'KITTE Osaka · JP Tower · West Gate', align: 'center' }, 6.2, 0.52, 'jrDark', 'Sakurabashi West Portal 2 interior'),
      )
    }
  }

  // 3. Close top bulkhead above taxiBooth ([-76.75, -73.94], y = 2.98..4.05 m) up to the soffit
  {
    const bhLo = taxiBooth.height, bhHi = H, bhH = bhHi - bhLo
    b.block(taxiBooth.x, bhLo + bhH / 2, taxiBooth.z, taxiBooth.width, bhH, taxiBooth.depth, 0x30353b, paintedSteel)
    b.block(taxiBooth.x, bhLo + bhH * 0.52, taxiBooth.z, taxiBooth.width + 0.03, 0.04, taxiBooth.depth + 0.03, 0xa8aeb2, steel)
    b.block(taxiBooth.x, bhHi - 0.03, taxiBooth.z, taxiBooth.width + 0.04, 0.06, taxiBooth.depth + 0.04, 0x262a30, steel)
    // Short overhead connector beam joining the booth bulkhead south to the z = 63.71 fascia line
    const linkZ0 = taxiBooth.z + taxiBooth.depth / 2
    const linkZ1 = taxiShelter.glassZ + 0.17
    b.block(taxiBooth.x, 3.8, (linkZ0 + linkZ1) / 2, taxiBooth.width, 0.5, linkZ1 - linkZ0, 0x2e3338, paintedSteel)
  }

  // 4. East overhead ceiling fascia beam ONLY (x in [-73.94, -59.0], z = 63.71, y = 3.55..4.05 m)
  //    Bridges taxiBooth cleanly to Granvia -59.0 while keeping 100% open ground beneath for
  //    service road w553268854 and the Granvia walkway (-61.5 +/- 0.45).
  {
    const fx0 = -73.94, fx1 = -59.0
    const fw = fx1 - fx0, fcx = (fx0 + fx1) / 2
    b.block(fcx, 3.8, taxiShelter.glassZ, fw, 0.5, 0.34, 0x2e3338, paintedSteel)
    b.block(fcx, 3.55, taxiShelter.glassZ, fw + 0.02, 0.042, 0.36, 0xa6acb0, steel)
    b.block(fcx, 3.524, taxiShelter.glassZ, fw - 0.24, 0.018, 0.08, 0xffeed0, glow)
  }

  // 5. Overhead transition fascia beam along z = 46.0, x in [-138.0, -122.0] at y = 3.52..4.05 m
  //    Separates the industrial dark viaduct undercroft (z < 46) from the indoor Sakurabashi concourse (z >= 46).
  {
    const tx0 = -138.0, tx1 = -122.0
    const tw = tx1 - tx0, tcx = (tx0 + tx1) / 2
    b.block(tcx, 3.785, 46.0, tw, 0.53, 0.28, 0x2f343a, paintedSteel)
    b.block(tcx, 3.52, 46.0, tw + 0.02, 0.04, 0.3, 0xa8aeb2, steel)
    b.block(tcx, 3.58, 46.152, tw - 0.24, 0.022, 0.02, 0xffefd0, glow)
  }
}

function taxi(g: T.Group) {
  const b = new Batch(g)
  const { x: center, z, pitch, glassZ, depth } = taxiShelter
  const { paintedSteel, perforatedMetal, flamedGranite, honedMarble } = jrPbr()
  const glassMat = archGlass()
  const kit = greeneryKit(g)
  const H = SAKURA_ENCLOSURE_HEIGHT
  // Keep fallback rotary asphalt 4 mm below roadside tarmac (-0.064) and color-matched
  // so no dark trapezoidal seam ever pokes above the roadway.
  b.block(-93, -0.108, 83, 34, 0.08, 38, 0x666971)
  const canopyY = 3.29
  // Extend corrugated metal shutter backing 0.65 m west of bay i=-3 ([-113.15, -112.5])
  // behind Locker H-6/H-12 to seal cleanly into sakuraSouthReturnAngled up to 4.05 m,
  // plus continuous horizontal soffit lid sealing z ∈ [61.55, 63.76] at y = 4.04 m above H/G lockers.
  {
    const extX = -112.825, extW = 0.65
    b.block(extX, 0.14, glassZ, extW, 0.28, 0.16, 0x3e4042, flamedGranite)
    b.block(extX, 1.88, glassZ, extW, 3.2, 0.1, 0xa2a6a4, perforatedMetal)
    for (let sy = 0.42; sy <= 3.38; sy += 0.16) {
      b.block(extX, sy, glassZ - 0.056, extW - 0.02, 0.02, 0.02, 0x6e7376, steel)
    }
    b.block(extX, 3.765, glassZ, extW + 0.04, 0.57, 0.2, 0xc8cac7, paintedSteel)
    b.block(extX, 3.48, glassZ, extW + 0.04, 0.044, 0.22, 0x34383d, steel)
    const lidX0 = -114.95, lidX1 = -82.55
    const lidZ0 = 61.55, lidZ1 = glassZ + 0.08
    b.block((lidX0 + lidX1) / 2, H - 0.02, (lidZ0 + lidZ1) / 2, lidX1 - lidX0, 0.06, lidZ1 - lidZ0, 0xd8d6ce, paintedSteel)
  }
  for (let i = -3; i <= 3; i++) {
    const x = center + i * pitch
    // Sleek dark-framed satin aluminum taxi canopy integrated cleanly with the 4.05 m station soffit
    // (solid architectural roof matching real Osaka Station & preventing camera boom pass-through).
    b.block(x, canopyY, z, pitch - 0.01, 0.11, depth - 0.06, 0xd8dad6, paintedSteel)
    for (const fz of [z - depth / 2 + 0.06, z + 0.14, z + depth / 2 - 0.06]) {
      b.block(x, canopyY, fz, pitch - 0.006, 0.125, 0.12, 0x353a3f, steel)
    }
    b.block(x - pitch / 2, canopyY, z, 0.095, 0.115, depth, 0x3d4349, steel)
    // Slender vertical hanger struts tying the north canopy beam cleanly into the 4.05 m soffit.
    b.block(x - pitch / 2, 3.7, z - depth / 2 + 0.08, 0.068, 0.7, 0.068, 0x3e444a, steel)
    b.block(x, canopyY - 0.08, z + 1.15, pitch - 0.36, 0.036, 0.11, warm, glow)
    if (i === 3) {
      b.block(x + pitch / 2, canopyY, z, 0.095, 0.115, depth, 0x3d4349, steel)
      b.block(x + pitch / 2, 3.7, z - depth / 2 + 0.08, 0.068, 0.7, 0.068, 0x3e444a, steel)
      continue
    }
    const postX = x + pitch / 2
    if (i <= 0) {
      // Behind H-1..H-12 coin lockers (locker_h_sakura.jpg): full-height corrugated grey metal shutter
      // + warm stone pilasters sealed cleanly up to the 4.05 m soffit via brushed aluminum ceiling fascia.
      b.block(postX, 1.74, glassZ, 0.3, 3.48, 0.2, 0xd8d0c1, honedMarble)
      b.block(postX, 0.14, glassZ, 0.32, 0.28, 0.22, 0x3e4042, flamedGranite)
      if (i === -3) {
        b.block(x - pitch / 2, 1.74, glassZ, 0.3, 3.48, 0.2, 0xd8d0c1, honedMarble)
        b.block(x - pitch / 2, 0.14, glassZ, 0.32, 0.28, 0.22, 0x3e4042, flamedGranite)
      }
      b.block(x, 0.14, glassZ, pitch - 0.12, 0.28, 0.16, 0x3e4042, flamedGranite)
      b.block(x, 1.88, glassZ, pitch - 0.12, 3.2, 0.1, 0xa2a6a4, perforatedMetal)
      for (let sy = 0.42; sy <= 3.38; sy += 0.16) {
        b.block(x, sy, glassZ - 0.056, pitch - 0.18, 0.02, 0.02, 0x6e7376, steel)
      }
      // Mid vertical shutter guide channel matching locker_h_sakura.jpg
      b.block(x, 1.88, glassZ - 0.056, 0.056, 3.2, 0.044, 0x7a8084, steel)
      // Continuous satin-aluminum ceiling bulkhead (3.48..4.05 m) eliminating the old 76 cm top gap
      b.block(x, 3.765, glassZ, pitch + 0.02, 0.57, 0.22, 0xc8cac7, paintedSteel)
      b.block(x, 3.48, glassZ, pitch + 0.02, 0.044, 0.24, 0x34383d, steel)
      b.block(x, H - 0.02, glassZ, pitch + 0.02, 0.04, 0.24, 0x34383d, steel)
    } else {
      // Behind G-1..G-2 & taxi waiting benches (locker_g_sakura.jpg):
      // 2.12 m warm travertine lower stone wall + 2.12..3.42 m dark-aluminum mullioned clerestory windows
      // + tall lush exterior green hedge at z = 64.18 + 3.42..4.05 m aluminum ceiling fascia.
      b.block(postX, H / 2, glassZ, 0.18, H, 0.18, 0x32373c, steel)
      b.block(x, 0.12, glassZ, pitch - 0.12, 0.24, 0.16, 0x3c4044, flamedGranite)
      b.block(x, 1.18, glassZ, pitch - 0.12, 1.88, 0.14, 0xded6c5, honedMarble)
      for (const jy of [0.72, 1.2, 1.66, 2.08]) {
        b.block(x, jy, glassZ, pitch - 0.1, 0.016, 0.148, 0xb6aea0, steel)
      }
      b.block(x, 2.13, glassZ, pitch - 0.1, 0.056, 0.17, 0x3a3f44, flamedGranite)
      // Clerestory glazing (2.16..3.42 m) using low-iron archGlass() + slim aluminum mullions
      const winLo = 2.16, winHi = 3.42, winH = winHi - winLo, winY = (winLo + winHi) / 2
      b.block(x, winY, glassZ, pitch - 0.14, winH - 0.06, 0.03, ARCH_GLASS_COLOR, glassMat)
      b.block(x, winLo + 0.025, glassZ, pitch - 0.12, 0.05, 0.11, 0x32373c, steel)
      b.block(x, winHi - 0.025, glassZ, pitch - 0.12, 0.05, 0.11, 0x32373c, steel)
      for (let m = 1; m < 4; m++) {
        const mx = x - pitch / 2 + (pitch * m) / 4
        b.block(mx, winY, glassZ, 0.064, winH, 0.11, 0x363b40, steel)
      }
      // Satin-aluminum ceiling fascia bulkhead (3.42..4.05 m) meeting the 4.05 m soffit cleanly
      b.block(x, 3.735, glassZ, pitch + 0.02, 0.63, 0.22, 0xc8cac7, paintedSteel)
      b.block(x, 3.42, glassZ, pitch + 0.02, 0.044, 0.24, 0x34383d, steel)
      b.block(x, H - 0.02, glassZ, pitch + 0.02, 0.04, 0.24, 0x34383d, steel)
      // Tall lush exterior green hedge behind G-1..G-2 clerestory windows (y = 1.3..2.9 m, z = 64.18)
      const hedgeZ = glassZ + 0.47
      if (i === 1) {
        b.block(x, 0.26, glassZ + 0.38, pitch - 0.32, 0.52, 0.52, 0x52504c, flamedGranite)
        b.block(x, 0.53, glassZ + 0.38, pitch - 0.44, 0.04, 0.42, 0x3a3228)
      } else {
        b.block(x, 0.24, hedgeZ, pitch - 0.36, 0.48, 0.44, 0x52504c, flamedGranite)
      }
      for (let k = -3; k <= 3; k++) {
        const sx = x + k * 0.66
        const h1 = 1.28 + (Math.abs(k) % 2) * 0.22
        const h2 = 1.04 + ((Math.abs(k) + 1) % 2) * 0.24
        b.block(sx, 0.52, hedgeZ, 0.78, h1, 0.52, k % 2 ? 0x395e33 : 0x46733b, kit.mat, (k * 0.9) % 6.28, 0, 0, kit.shrubbery)
        b.block(sx, 1.56, hedgeZ, 0.82, h2, 0.5, k % 2 ? 0x588a42 : 0x6ba24e, kit.mat, (k * 1.7) % 6.28, 0, 0, kit.shrubbery)
        b.block(sx, 2.38, hedgeZ, 0.72, 0.72 + (Math.abs(k) % 3) * 0.12, 0.42, k % 3 ? 0x74ad54 : 0x568740, kit.mat, (k * 2.3) % 6.28, 0, 0, kit.shrubbery)
      }
    }
    // Crisp taxi boarding bay pavement markings along the pickup lane
    b.block(x, -0.055, 66.7, 4.48, 0.016, 0.13, ivory)
    b.block(x + pitch / 2 - 0.08, -0.055, 67.35, 0.13, 0.016, 1.4, ivory)
  }
  b.block(-86.5, 2.86, z - 0.04, 4.86, 0.74, 0.09, 0x22272c, steel)
  b.wall(
    -86.5,
    2.86,
    z - 0.09,
    4.8,
    0.68,
    Math.PI,
    umedaFaceMaterial(
      { jp: 'タクシーのりば', en: 'Taxi Stand', badges: ['TAXI'], icons: ['taxi'] },
      4.8,
      0.68,
      'jrDark',
      'South Taxi Stand',
    ),
  )
  sakuraEnclosure(g, b)
  b.finish()
}
// The Umeda pedestrian deck has white metal pickets and a deep fascia.
// Use the baked perimeter so the rows stop at the two separate landings.
export function forecourtRail(b: Batch, x: number, z: number, yaw: number, len: number) {
  const white = 0xf0f1e9
  b.block(x, 5.822, z, 0.164, 0.379, len + 0.014, 0x888a88, steel, yaw)
  b.block(x, 6.102, z, 0.127, 0.095, len + 0.005, white, solid, yaw)
  b.block(x, 7.054, z, 0.143, 0.081, len + 0.007, white, solid, yaw)
  b.block(x, 7.099, z, 0.066, 0.021, len, steelGray, steel, yaw)
  const n = Math.max(1, Math.round(len / 0.132))
  for (let i = 0; i < n; i++) {
    const [u, v] = localPoint(x, z, yaw, 0, len * ((i + 0.5) / n - 0.5))
    const post = i === 0 || i === Math.floor(n / 2)
    b.block(u, 6.566, v, post ? 0.106 : 0.038, 0.973, post ? 0.072 : 0.031, white, solid, yaw)
    if (post) b.block(u, 6.147, v, 0.115, 0.15, 0.101, 0xc3c7c5, steel, yaw)
  }
}

const ivory = 0xe3e1d6
export function transitStops(
  scene: T.Scene,
  paint: T.Material,
  geometry: (name: string) => T.BufferGeometry,
  data: UrbanData,
  road: T.MeshStandardMaterial,
) {
  const north = new T.Group(),
    south = new T.Group(),
    west = new T.Group()
  west.name = 'Green Place forecourt'
  south.name = 'City Bus and taxi forecourt'
  scene.add(north, south, west)
  greenTransitArt(west, data, road)
  const paper = notice()
  highway(north)
  cityBuses(south, paper)
  taxi(south)
  for (const [kind, x, z, yaw, sign] of [...parked, ...pickups]) {
    const group = new T.Group()
    group.position.set(x, 0, z)
    group.rotation.y = yaw
    const b = new Batch(group)
    const charter = z < -110
    ;(charter ? west : z < 0 ? north : south).add(group)
    b.block(0, 0, 0, 1, 1, 1, 0xffffff, paint, 0, 0, 0, geometry(kind))
    const [width, length] = fleet[kind],
      half = length / 2
    const coach = kind === 'Coach',
      cab = kind === 'Taxi',
      bus = length > 8
    if (bus)
      b.wall(
        0,
        coach ? 3.21 : 2.69,
        half + 0.05,
        2.02,
        0.329,
        0,
        umedaFaceMaterial({ jp: sign, align: 'center' }, 2.02, 0.329, 'jrDark', `Bus dest ${sign}`),
      )
    else if (cab)
      b.wall(
        0,
        1.69,
        0.123,
        0.39,
        0.148,
        0,
        umedaFaceMaterial({ jp: 'TAXI', align: 'center' }, 0.39, 0.148, 'jrExit', 'Taxi roof'),
      )
    if (coach && !charter)
      for (const s of [-1, 1])
        b.wall(
          s * 1.277,
          1.41,
          0.82,
          4.11,
          0.481,
          (Math.PI * s) / 2,
          umedaFaceMaterial(
            { jp: '西日本JRバス', en: 'WEST JAPAN JR BUS', badges: ['JR'], align: 'center' },
            4.11,
            0.481,
            'bus',
            'West Japan JR Bus',
          ),
        )
    for (const side of [-1, 1]) {
      b.block(side * (bus ? 0.854 : width * 0.35), 0.75, half + 0.051, 0.253, 0.121, 0.034, warm, glow)
      b.block(side * (bus ? 0.854 : width * 0.35), 0.75, -half - 0.05, 0.224, 0.124, 0.03, 0xff3121, glow)
    }
    contact(b, 0, 0, 0, bus ? 3.33 : width + 0.53, half * 2 + 1.3)
    b.finish(105)
  }
  return (p: Pos) => {
    west.visible = p.y >= -1 && Math.hypot(p.x + 231, p.z + 135) < 264
    south.visible = p.y >= -1 && Math.hypot(p.x - 27, p.z - 77) < 270
    north.visible = p.y >= -1 && Math.hypot(p.x, p.z + 86) < 250
  }
}
