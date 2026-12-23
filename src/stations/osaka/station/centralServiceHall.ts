import * as T from 'three'
import { Batch, canvas, contact, glow, label, solid, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import {
  drawArrow,
  drawPictogram,
  hangingLightbox,
  jrSplitBoard,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
  type Ink,
} from '../signage/index.ts'
import {
  INTERIOR_CEILING_Y,
  INTERIOR_FLOOR_Y,
  SERVICE_BOUNDS,
  paidHallAeds,
  paidHallBenches,
  paidHallBrochureRack,
  paidHallStampDesk,
  paidHallVending,
  servicePiers,
} from './centralServiceLayout.ts'
import { jrTicketing } from './jrTicketing.ts'

const pi = Math.PI
const charcoal = 0x2c2e33
const darkGranite = 0x33353a
const copperWalnut = 0x6b402c
const travertine = 0xe6dfd1
const warmIvory = 0xf2eee6
const taupeCrosta = 0x7a6354
const crostaRed = 0xd6242f
const midoriGreen = 0x62b82a
const silver = 0xc2c7cb
const oak = 0x9c764e
const downlightGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const postGeo = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const sconceGeo = new T.CylinderGeometry(0.14, 0.14, 0.42, 16, 1, false, -pi * 0.5, pi)

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.62,
  metalness: 0.06,
  emissive: 0x36312a,
  emissiveIntensity: 0.22,
})

const clearGlass = new T.MeshStandardMaterial({
  color: 0xa6c7cf,
  transparent: true,
  opacity: 0.17,
  depthWrite: false,
  metalness: 0.38,
  roughness: 0.12,
})

function diagonalCheckerMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#eeece6'
    c.fillRect(0, 0, 512, 512)
    c.save()
    c.translate(256, 256)
    c.rotate(pi / 4)
    const step = 90.51 // exact diagonal period so 512x512 tiles seamlessly (512 / (4*sqrt(2)))
    for (let i = -8; i <= 8; i++) {
      for (let j = -8; j <= 8; j++) {
        const dark = (i + j) % 2 === 0
        c.fillStyle = dark ? '#26282c' : '#efede7'
        c.fillRect(i * step, j * step, step - 1.5, step - 1.5)
      }
    }
    c.restore()
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({ map, roughness: 0.26, metalness: 0.08 })
}

function warmFloorTileMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(256, 256, (c) => {
    c.fillStyle = '#ddd7cc'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#b9b2a6'
    c.lineWidth = 3
    for (let k = 0; k <= 256; k += 128) {
      c.beginPath()
      c.moveTo(k, 0)
      c.lineTo(k, 256)
      c.moveTo(0, k)
      c.lineTo(256, k)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.06 })
}

function gridCeilingMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#f3f3ef'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = '#c8c9c6'
    c.lineWidth = 3
    for (let k = 0; k <= 512; k += 128) {
      c.beginPath()
      c.moveTo(k, 0)
      c.lineTo(k, 512)
      c.moveTo(0, k)
      c.lineTo(512, k)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.56,
    metalness: 0.08,
    emissive: 0x3b3a36,
    emissiveIntensity: 0.26,
  })
}

function osakaSkylineGlassBand(key: string, worldW: number, worldH: number) {
  return signMaterial(
    `tsc-skyline-${key}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.clearRect(0, 0, w, h)
      c.fillStyle = 'rgba(225, 236, 240, 0.16)'
      c.fillRect(0, 0, w, h)
      // Crisp black Osaka landmark skyline silhouette band along lower third (1f_central_travel_service_center_desk.jpg)
      const base = h * 0.94
      c.fillStyle = '#1d2024'
      c.fillRect(0, base, w, h - base)
      const u = w / 20
      // Osaka Castle tiered roofs
      c.fillRect(u * 2.2, base - h * 0.42, u * 3.2, h * 0.42)
      c.beginPath()
      c.moveTo(u * 1.6, base - h * 0.22)
      c.lineTo(u * 3.8, base - h * 0.58)
      c.lineTo(u * 6.0, base - h * 0.22)
      c.fill()
      // Tsutenkaku Tower
      c.fillRect(u * 7.4, base - h * 0.64, u * 1.1, h * 0.64)
      c.fillRect(u * 7.8, base - h * 0.78, u * 0.3, h * 0.16)
      // Tempozan Ferris wheel outline
      c.strokeStyle = '#1d2024'
      c.lineWidth = Math.max(3, h * 0.025)
      c.beginPath()
      c.arc(u * 11.4, base - h * 0.38, Math.min(u * 2.1, h * 0.32), 0, pi * 2)
      c.stroke()
      // Umeda Sky Building twin towers & floating garden bridge
      c.fillRect(u * 14.5, base - h * 0.62, u * 1.1, h * 0.62)
      c.fillRect(u * 16.8, base - h * 0.62, u * 1.1, h * 0.62)
      c.fillRect(u * 14.2, base - h * 0.66, u * 4.0, h * 0.1)
    },
    { pxPerMeter: 240, lit: false, name: `Travel Service skyline glass ${key}`, theme: 'jrWhite', role: 'decal' },
  )
}

function drawFloorPlane(
  group: T.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  mat: T.Material,
  name: string,
) {
  const mesh = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mat)
  mesh.name = name
  mesh.rotation.x = -pi / 2
  mesh.position.set((x0 + x1) / 2, INTERIOR_FLOOR_Y, (z0 + z1) / 2)
  mesh.receiveShadow = true
  group.add(mesh)
}

function addMidoriSeatIcon(c: Ink, cx: number, cy: number, size: number) {
  const r = size * 0.16
  c.fillStyle = '#6ec428'
  c.beginPath()
  c.roundRect(cx - size / 2, cy - size / 2, size, size, r)
  c.fill()
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(2, size * 0.04)
  c.strokeRect(cx - size * 0.44, cy - size * 0.44, size * 0.88, size * 0.88)
  // Stylized reclining green-seat passenger silhouette
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(cx - size * 0.08, cy - size * 0.18, size * 0.11, 0, pi * 2)
  c.fill()
  c.beginPath()
  c.moveTo(cx - size * 0.24, cy - size * 0.04)
  c.lineTo(cx - size * 0.04, cy + size * 0.18)
  c.lineTo(cx + size * 0.24, cy + size * 0.18)
  c.lineTo(cx + size * 0.18, cy + size * 0.3)
  c.lineTo(cx - size * 0.16, cy + size * 0.3)
  c.lineTo(cx - size * 0.3, cy + size * 0.04)
  c.closePath()
  c.fill()
}

function serviceFasciaSign(
  key: string,
  w: number,
  h: number,
  drawInner: (c: Ink, cw: number, ch: number) => void,
  name: string,
  texts: string[],
) {
  return signMaterial(
    `central-svc-${key}`,
    w,
    h,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch)
      g.addColorStop(0, '#2a2c31')
      g.addColorStop(1, '#1e2024')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#7c8088'
      c.fillRect(0, 0, cw, Math.max(3, ch * 0.03))
      c.fillRect(0, ch - Math.max(3, ch * 0.03), cw, Math.max(3, ch * 0.03))
      drawInner(c, cw, ch)
    },
    { pxPerMeter: 240, maxW: 1536, maxH: 384, lit: true, name, theme: 'jrDark', texts, role: 'fascia' },
  )
}

function buildServiceCore(parent: T.Group, ticketing: ReturnType<typeof jrTicketing>) {
  const g = new T.Group()
  g.name = 'JR Central Service Core 1F'
  parent.add(g)
  const b = new Batch(g)

  // ── 1. Interior Floors (diagonal B&W checkered tile for Midori & Travel Service; warm stone for TiS/Crosta/NE) ──
  drawFloorPlane(g, 10.2, 23.0, -33.4, -21.5, diagonalCheckerMaterial(5.5, 5.2), 'Travel Service Checker Floor')
  drawFloorPlane(g, 14.5, 45.4, -26.0, -13.2, diagonalCheckerMaterial(13.5, 5.5), 'Midori Checker Floor')
  drawFloorPlane(g, 10.2, 14.6, -21.5, -13.2, warmFloorTileMaterial(3.0, 5.2), 'Ticket Machine Arcade Floor')
  drawFloorPlane(g, 10.2, 23.0, -42.5, -33.4, warmFloorTileMaterial(8.0, 5.6), 'TiS Lobby Floor')
  drawFloorPlane(g, 30.6, 39.8, -42.5, -36.3, warmFloorTileMaterial(6.0, 4.0), 'Crosta Lobby Floor')
  drawFloorPlane(g, 39.8, 45.4, -42.5, -26.2, warmFloorTileMaterial(4.0, 10.0), 'NE Corridor Floor')

  // Stainless threshold transition strips at exterior portals (cleanly hides 0.022 m floor delta)
  for (const [x, z, w, d] of [
    [10.2, -38.2, 0.18, 4.4],
    [10.2, -30.4, 0.18, 3.6],
    [10.2, -24.45, 0.18, 3.5],
    [10.2, -17.5, 0.18, 6.9],
    [21.5, -13.2, 7.0, 0.18],
    [29.5, -13.2, 7.0, 0.18],
    [37.0, -13.2, 6.0, 0.18],
    [15.7, -42.5, 3.8, 0.18],
    [35.2, -42.5, 3.6, 0.18],
    [42.6, -42.5, 4.0, 0.18],
    [45.4, -30.35, 0.18, 6.4],
    [45.4, -17.26, 0.18, 6.4],
  ]) {
    b.block(x, 0.018, z, w, 0.018, d, silver, steel)
  }

  // ── 2. Full Interior Acoustic Grid Ceiling (y = 4.20) + Recessed Downlights + Plenum Perimeter Seal ──
  const sw = SERVICE_BOUNDS.x1 - SERVICE_BOUNDS.x0
  const sd = SERVICE_BOUNDS.z1 - SERVICE_BOUNDS.z0
  const scx = (SERVICE_BOUNDS.x0 + SERVICE_BOUNDS.x1) / 2
  const scz = (SERVICE_BOUNDS.z0 + SERVICE_BOUNDS.z1) / 2
  const ceilMat = gridCeilingMaterial(15, 12.5)
  b.block(scx, INTERIOR_CEILING_Y + 0.05, scz, sw, 0.1, sd, 0xf3f3ef, ceilMat)
  // Recessed circular downlights across all walkable rooms
  for (let x = 12.0; x <= 44.0; x += 3.2) {
    for (let z = -41.0; z <= -15.0; z += 3.2) {
      // Skip interior of enclosed backrooms
      if (x >= 23.0 && x <= 39.8 && z >= -36.2 && z <= -26.0) continue
      if (x >= 23.0 && x <= 30.0 && z <= -36.2) continue
      b.block(x, INTERIOR_CEILING_Y - 0.018, z, 0.24, 0.03, 0.24, 0x5c6066, steel, 0, 0, 0, downlightGeo)
      b.block(x, INTERIOR_CEILING_Y - 0.036, z, 0.18, 0.016, 0.18, 0xfff8ea, glow, 0, 0, 0, downlightGeo)
    }
  }

  // ── 3. Perimeter Travertine Piers (1.0 m granite plinth + warm crescent wall sconces) ──
  for (const p of servicePiers) {
    b.block(p.x, 0.5, p.z, 1.04, 1.0, 1.04, darkGranite, steel)
    for (const jy of [0.24, 0.56, 0.99]) b.block(p.x, jy, p.z, 1.06, 0.02, 1.06, 0x1e2024, steel)
    b.block(p.x, 2.54, p.z, 1.0, 3.08, 1.0, travertine, stoneMat)
    for (const sy of [1.76, 2.52, 3.28]) b.block(p.x, sy, p.z, 1.02, 0.018, 1.02, 0xaba294)
    contact(b, p.x, 0, p.z, 1.32, 1.32)
    // Warm crescent wall sconce(s) on outward pier face(s)
    for (const dir of p.sconce) {
      const dx = dir === 'E' ? 1 : dir === 'W' ? -1 : 0
      const dz = dir === 'S' ? 1 : dir === 'N' ? -1 : 0
      const yaw = dir === 'E' ? 0 : dir === 'W' ? pi : dir === 'S' ? -pi / 2 : pi / 2
      b.block(p.x + dx * 0.53, 2.2, p.z + dz * 0.53, 0.06, 0.48, 0.24, copperWalnut, steel, yaw)
      b.block(p.x + dx * 0.56, 2.2, p.z + dz * 0.56, 1, 1, 1, 0xfff0cc, glow, yaw, 0, 0, sconceGeo)
    }
  }

  // Framed station notice board & brochure stand on South piers spS2 & spS3 (1f_central_midori_ticket_office_south_2026.webp)
  const noticeMat = signMaterial(
    'midori-south-notice',
    0.72,
    0.92,
    (c, w, h) => {
      c.fillStyle = '#f6f4ee'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#b9262e'
      c.fillRect(16, 18, w - 32, h * 0.16)
      label(c, 'きっぷうりば ご案内', w / 2, 18 + h * 0.08, h * 0.075, '#ffffff', 760, 'center', w * 0.8)
      label(c, 'みどりの窓口 5:30–23:00', w / 2, h * 0.4, h * 0.07, '#1d2024', 700, 'center', w * 0.86)
      label(c, '指定席・定期券・お受取り', w / 2, h * 0.54, h * 0.06, '#363b42', 600, 'center', w * 0.86)
      label(c, 'JR-WEST Ticket Office', w / 2, h * 0.72, h * 0.055, '#4c525c', 540, 'center', w * 0.86)
    },
    { pxPerMeter: 300, lit: false, name: 'Midori pier notice', theme: 'jrWhite', role: 'notice' },
  )
  for (const px of [25.5, 33.5]) {
    b.block(px, 1.88, -12.98, 0.78, 0.98, 0.05, 0x8b8e92, steel)
    b.wall(px, 1.88, -12.94, 0.72, 0.92, 0, noticeMat)
  }

  // ── 4. Continuous Deep Charcoal Fascia (#2c2e33) & Warm Copper/Walnut Cornice on All 4 Sides ──
  // West band (x = 10.24), East band (x = 45.76), South band (z = -13.24), North band (z = -42.76)
  for (const [cx, cz, w, d, isEW] of [
    [10.24, scz, 0.46, sd, false],
    [45.76, scz, 0.46, sd, false],
    [scx, -13.24, sw, 0.46, true],
    [scx, -42.76, sw, 0.46, true],
  ] as const) {
    // Charcoal fascia housing (y=3.10..3.94) + upper plenum closure (y=3.94..4.30)
    b.block(cx, 3.52, cz, w, 0.84, d, charcoal, steel)
    b.block(cx, 4.12, cz, w, 0.36, d, 0x45423d, steel)
    // Cantilevered warm copper/walnut cornice molding (y=3.96..4.10)
    b.block(cx, 4.01, cz, isEW ? w + 0.16 : w + 0.24, 0.14, isEW ? d + 0.24 : d + 0.16, copperWalnut, steel)
    // Warm recessed under-fascia cove glow
    b.block(cx, 3.09, cz, isEW ? w - 0.8 : 0.08, 0.025, isEW ? 0.08 : d - 0.8, 0xffecc6, glow)
  }

  // ── 5. Illuminated Perimeter Fascia Signage (strictly FrontSide, offset >= 0.03 m proud) ──
  // West Facade (facing -X into Central N-S concourse, x = 9.985)
  b.wall(
    9.985,
    3.52,
    -38.0,
    7.6,
    0.72,
    -pi / 2,
    serviceFasciaSign(
      'west-tis-fx',
      7.6,
      0.72,
      (c, w, h) => {
        c.fillStyle = '#0e4c92'
        c.fillRect(16, 12, w * 0.44, h - 24)
        label(c, '日本旅行  TiS大阪', 16 + w * 0.22, h * 0.42, h * 0.36, '#ffffff', 800, 'center', w * 0.4)
        label(c, 'Nippon Travel Agency', 16 + w * 0.22, h * 0.78, h * 0.19, '#d8ebff', 580, 'center', w * 0.4)
        label(c, '外貨両替  Currency Exchange', w * 0.73, h * 0.48, h * 0.36, '#ffffff', 780, 'center', w * 0.48)
      },
      'West TiS and Currency Exchange fascia',
      ['日本旅行 TiS大阪', '外貨両替 Currency Exchange'],
    ),
  )

  for (const [zc, tag] of [
    [-30.45, 'n'],
    [-24.45, 's'],
  ] as const) {
    b.wall(
      9.985,
      3.52,
      zc,
      4.9,
      0.72,
      -pi / 2,
      serviceFasciaSign(
        `west-tsc-${tag}`,
        4.9,
        0.72,
        (c, w, h) => {
          // Circular white ? and i icons matching 1f_central_service_west_facade_overview.jpg
          for (const [ix, sym] of [
            [w * 0.08, '?'],
            [w * 0.175, 'i'],
          ] as const) {
            c.fillStyle = '#ffffff'
            c.beginPath()
            c.arc(ix, h * 0.5, h * 0.34, 0, pi * 2)
            c.fill()
            label(c, sym, ix, h * 0.52, h * 0.48, '#1e2024', 860, 'center')
          }
          label(c, 'Travel Service Center OSAKA', w * 0.25, h * 0.32, h * 0.28, '#ffffff', 780, 'left', w * 0.72)
          label(c, '大阪観光案内所  ·  鉄道案内所 JR Information', w * 0.25, h * 0.72, h * 0.23, '#e4e7ee', 620, 'left', w * 0.72)
        },
        `West Travel Service Center fascia ${tag}`,
        ['Travel Service Center OSAKA', '大阪観光案内所', '鉄道案内所 JR Information'],
      ),
    )
  }

  b.wall(
    9.985,
    3.52,
    -17.5,
    6.7,
    0.72,
    -pi / 2,
    serviceFasciaSign(
      'west-auto-tickets',
      6.7,
      0.72,
      (c, w, h) => {
        drawPictogram(c, w * 0.06, h * 0.5, h * 0.62, 'ticket', '#ffffff', '#262930')
        addMidoriSeatIcon(c, w * 0.145, h * 0.5, h * 0.68)
        label(c, '自動きっぷうりば', w * 0.21, h * 0.36, h * 0.38, '#ffffff', 800, 'left', w * 0.42)
        label(c, 'Tickets  ·  5489 / EX  ·  みどりの券売機プラス', w * 0.21, h * 0.76, h * 0.2, '#e2f5e6', 580, 'left', w * 0.74)
      },
      'West Automatic Ticket Machines fascia',
      ['自動きっぷうりば', 'Tickets', '5489 / EX'],
    ),
  )

  // South Facade (facing +Z onto 22 m Central E-W concourse, z = -12.985)
  for (const [xc, wSign, tag, jp, en] of [
    [14.0, 5.8, 's1', '自動きっぷうりば', 'Automatic Ticket Machines · 5489 / EX'],
    [21.5, 6.8, 's2', '中央きっぷうりば', 'Tickets  ·  Midori-no-Madoguchi'],
    [29.5, 6.8, 's3', '中央きっぷうりば  みどりの窓口', 'JR Ticket Office  ·  Reserved Seats'],
    [37.0, 5.8, 's4', 'みどりの券売機・精算コーナー', 'Reserved Seat Machines · Fare Desk'],
  ] as const) {
    b.wall(
      xc,
      3.52,
      -12.985,
      wSign,
      0.72,
      0,
      serviceFasciaSign(
        `south-${tag}`,
        wSign,
        0.72,
        (c, w, h) => {
          addMidoriSeatIcon(c, w * 0.08, h * 0.5, h * 0.68)
          label(c, jp, w * 0.16, h * 0.38, h * 0.4, '#ffffff', 820, 'left', w * 0.8)
          label(c, en, w * 0.16, h * 0.78, h * 0.21, '#dce3ea', 560, 'left', w * 0.8)
        },
        `South service fascia ${tag}`,
        [jp, en],
      ),
    )
  }

  // North Facade (facing -Z toward LUCUA 1F, z = -43.015)
  b.wall(
    16.5,
    3.52,
    -43.015,
    10.4,
    0.72,
    pi,
    serviceFasciaSign(
      'north-tis',
      10.4,
      0.72,
      (c, w, h) => {
        c.fillStyle = '#0d4e96'
        c.fillRect(0, 0, w, h)
        label(c, '日本旅行 TiS大阪支店  ·  Club J-WEST', w * 0.5, h * 0.38, h * 0.38, '#ffffff', 800, 'center', w * 0.92)
        label(c, 'Nippon Travel Agency  ·  Foreign Currency Exchange', w * 0.5, h * 0.76, h * 0.21, '#d8ecff', 580, 'center', w * 0.92)
      },
      'North TiS Osaka fascia',
      ['日本旅行 TiS大阪支店', 'Nippon Travel Agency'],
    ),
  )

  // JR DotHealth white/blue clinic fascia (x∈[23.02, 29.98], matching 1f_central_north_passage_tis_lucua_2026.webp)
  b.wall(
    26.5,
    3.52,
    -43.015,
    6.7,
    0.72,
    pi,
    signMaterial(
      'north-dothealth-fascia',
      6.7,
      0.72,
      (c, w, h) => {
        c.fillStyle = '#f6f9fc'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#1062b0'
        c.fillRect(0, h - 10, w, 10)
        label(c, 'JR  DotHealth', w * 0.34, h * 0.48, h * 0.46, '#1062b0', 820, 'center', w * 0.55)
        label(c, 'ジェイアール ドットヘルス  ·  Clinic', w * 0.76, h * 0.5, h * 0.24, '#2a4563', 640, 'center', w * 0.42)
      },
      { pxPerMeter: 240, lit: true, name: 'North JR DotHealth fascia', theme: 'jrWhite', role: 'fascia' },
    ),
  )

  // Crosta Osaka bold red overhead fascia (x∈[31.02, 39.28], matching 1f_central_crosta_baggage_entry_2026.jpg)
  b.wall(
    35.15,
    3.52,
    -43.015,
    8.1,
    0.76,
    pi,
    signMaterial(
      'north-crosta-red-fascia',
      8.1,
      0.76,
      (c, w, h) => {
        c.fillStyle = '#ffffff'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d6242f'
        c.fillRect(w * 0.18, 6, w * 0.64, h - 12)
        label(c, 'Baggage', w * 0.09, h * 0.34, h * 0.26, '#c81c26', 780, 'center', w * 0.16)
        label(c, 'Storage', w * 0.09, h * 0.68, h * 0.26, '#c81c26', 780, 'center', w * 0.16)
        label(c, '手荷物一時預り所', w * 0.5, h * 0.52, h * 0.56, '#ffffff', 860, 'center', w * 0.6)
        label(c, 'Delivery', w * 0.91, h * 0.34, h * 0.25, '#c81c26', 780, 'center', w * 0.16)
        label(c, 'Service', w * 0.91, h * 0.68, h * 0.25, '#c81c26', 780, 'center', w * 0.16)
      },
      { pxPerMeter: 260, lit: true, name: 'North Crosta red fascia', theme: 'jrWhite', role: 'fascia' },
    ),
  )

  b.wall(
    42.65,
    3.52,
    -43.015,
    4.5,
    0.72,
    pi,
    umedaFaceMaterial(
      { jp: 'お忘れ物承り所・お手洗い', en: 'Lost & Found · Restrooms', icons: ['restroom'], align: 'center' },
      4.5,
      0.72,
      'jrDark',
      'North Lost Found WC fascia',
    ),
  )

  // East Facade (facing +X into activated East 7 m Passage, x = 46.015)
  b.wall(
    46.015,
    3.52,
    -30.35,
    6.2,
    0.72,
    pi / 2,
    umedaFaceMaterial(
      { jp: 'お手洗い・お忘れ物承り所・Crosta', en: 'Restrooms · Lost & Found · Baggage', icons: ['restroom'], align: 'center' },
      6.2,
      0.72,
      'jrDark',
      'East WC Lost Found fascia',
    ),
  )
  b.wall(
    46.015,
    3.52,
    -17.26,
    6.2,
    0.72,
    pi / 2,
    serviceFasciaSign(
      'east-midori',
      6.2,
      0.72,
      (c, w, h) => {
        addMidoriSeatIcon(c, w * 0.09, h * 0.5, h * 0.66)
        label(c, '中央きっぷうりば  みどりの窓口', w * 0.18, h * 0.38, h * 0.38, '#ffffff', 800, 'left', w * 0.78)
        label(c, 'JR Ticket Office  ·  Tickets & Machines', w * 0.18, h * 0.78, h * 0.21, '#dce3ea', 560, 'left', w * 0.78)
      },
      'East Midori entrance fascia',
      ['中央きっぷうりば', 'JR Ticket Office'],
    ),
  )

  // ── 6. West Glazed Side-Lights with Osaka Skyline Lower Band + Stainless Sliding Door Headers ──
  const westGlassSegs: readonly [number, number, boolean][] = [
    [-41.96, -40.4, false],
    [-36.0, -34.02, false],
    [-32.98, -32.2, true],
    [-28.6, -27.92, true],
    [-26.88, -26.2, true],
    [-22.7, -22.02, true],
  ]
  for (const [z0, z1, skyline] of westGlassSegs) {
    const cz = (z0 + z1) / 2
    const len = z1 - z0
    b.block(10.36, 1.54, cz, 0.08, 3.04, len, 0x9ec0c9, clearGlass)
    b.block(10.36, 0.08, cz, 0.12, 0.16, len, silver, steel)
    b.block(10.36, 3.04, cz, 0.14, 0.12, len, silver, steel)
    for (const ez of [z0 + 0.04, z1 - 0.04]) b.block(10.36, 1.54, ez, 0.1, 3.04, 0.07, silver, steel)
    if (skyline) {
      b.wall(10.29, 0.56, cz, len - 0.08, 0.92, -pi / 2, osakaSkylineGlassBand(`w${Math.round(cz)}`, len - 0.08, 0.92))
    }
  }
  // Stainless automatic-door transoms spanning above the wide open portals (y = 2.68..3.08, clear head height 2.68 m)
  for (const [z0, z1] of [
    [-40.4, -36.0],
    [-32.2, -28.6],
    [-26.2, -22.7],
  ]) {
    b.block(10.36, 2.88, (z0 + z1) / 2, 0.16, 0.4, z1 - z0, silver, steel)
  }

  // North TiS glass & JR DotHealth clinic storefront (x∈[23.02, 29.98])
  for (const [x0, x1] of [
    [11.04, 13.8],
    [17.6, 21.98],
  ]) {
    const cx = (x0 + x1) / 2
    const len = x1 - x0
    b.block(cx, 1.54, -42.42, len, 3.04, 0.08, 0x9ec0c9, clearGlass)
    b.block(cx, 0.08, -42.42, len, 0.16, 0.12, silver, steel)
    b.block(cx, 3.04, -42.42, len, 0.12, 0.14, silver, steel)
  }
  // Core backroom enclosure (JR DotHealth north + Travel Service / Midori backoffice south)
  b.block(26.5, 2.04, -34.29, 6.96, 4.08, 16.58, 0xe8e5dd, stoneMat)
  // JR DotHealth crisp white & blue clinic front (z = -42.62, facing North)
  b.block(26.5, 1.54, -42.62, 6.86, 3.04, 0.12, 0xf2f6fa)
  b.block(26.5, 0.56, -42.69, 6.8, 1.1, 0.06, 0x1668b4)
  b.wall(
    26.5,
    1.95,
    -42.71,
    4.6,
    1.25,
    pi,
    signMaterial(
      'dothealth-clinic-window',
      4.6,
      1.25,
      (c, w, h) => {
        c.fillStyle = '#f4f8fc'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#186bb8'
        c.lineWidth = 6
        c.strokeRect(8, 8, w - 16, h - 16)
        label(c, 'JR DotHealth 大阪駅', w * 0.5, h * 0.34, h * 0.28, '#105ca8', 800, 'center', w * 0.88)
        label(c, 'ヘルスケア・スマートクリニック', w * 0.5, h * 0.64, h * 0.19, '#2b4764', 640, 'center', w * 0.88)
        label(c, 'Healthcare Clinic & Wellness', w * 0.5, h * 0.86, h * 0.14, '#4d6782', 540, 'center', w * 0.88)
      },
      { pxPerMeter: 240, lit: true, name: 'JR DotHealth clinic sign', theme: 'jrWhite', role: 'window' },
    ),
  )

  // Crosta Osaka warm taupe (#7a6354) north storefront panels + pricing posters (1f_central_crosta_baggage_entry_2026.jpg)
  const crostaSidePanel = (key: string, left: boolean) =>
    signMaterial(
      `crosta-side-${key}`,
      2.18,
      2.88,
      (c, w, h) => {
        c.fillStyle = '#7a6354'
        c.fillRect(0, 0, w, h)
        if (left) {
          c.fillStyle = '#ffffff'
          c.fillRect(10, h * 0.08, w - 20, h * 0.18)
          label(c, 'Crosta', w * 0.5, h * 0.15, h * 0.085, '#12468a', 860, 'center', w * 0.82)
          label(c, '大阪  Crosta Osaka', w * 0.5, h * 0.225, h * 0.042, '#12468a', 680, 'center', w * 0.82)
          label(c, '手荷物一時預り', w * 0.5, h * 0.42, h * 0.068, '#ffffff', 760, 'center', w * 0.86)
          label(c, 'Baggage Storage', w * 0.5, h * 0.49, h * 0.042, '#f2e8df', 560, 'center', w * 0.86)
          label(c, 'キャリーサービス', w * 0.5, h * 0.62, h * 0.062, '#ffffff', 740, 'center', w * 0.86)
          label(c, 'Delivery Service', w * 0.5, h * 0.69, h * 0.042, '#f2e8df', 560, 'center', w * 0.86)
          c.fillStyle = '#ffffff'
          c.fillRect(18, h * 0.78, w - 36, h * 0.09)
          label(c, 'OPEN 9:00  CLOSE 20:00', w * 0.5, h * 0.825, h * 0.042, '#1b3d6d', 740, 'center', w * 0.82)
        } else {
          c.fillStyle = '#f8f6f2'
          c.fillRect(12, h * 0.06, w - 24, h * 0.88)
          c.fillStyle = '#d6242f'
          c.fillRect(22, h * 0.1, w - 44, h * 0.12)
          label(c, 'Baggage Storage', w * 0.5, h * 0.16, h * 0.058, '#ffffff', 780, 'center', w * 0.82)
          label(c, '1,000円 / 個', w * 0.5, h * 0.34, h * 0.092, '#c81c26', 840, 'center', w * 0.82)
          label(c, 'Same-day Storage', w * 0.5, h * 0.44, h * 0.046, '#363230', 580, 'center', w * 0.82)
          c.fillStyle = '#7a6354'
          c.fillRect(26, h * 0.52, w - 52, 4)
          label(c, 'Hotel Delivery', w * 0.5, h * 0.62, h * 0.056, '#7a6354', 760, 'center', w * 0.82)
          label(c, '2,000円〜', w * 0.5, h * 0.74, h * 0.092, '#c81c26', 840, 'center', w * 0.82)
          label(c, 'Osaka City Hotels', w * 0.5, h * 0.84, h * 0.044, '#363230', 560, 'center', w * 0.82)
        }
      },
      { pxPerMeter: 220, lit: true, name: `Crosta north panel ${key}`, theme: 'jrWhite', role: 'window' },
    )
  b.block(32.21, 1.54, -42.4, 2.38, 3.08, 0.34, taupeCrosta)
  b.wall(32.21, 1.54, -42.6, 2.18, 2.88, pi, crostaSidePanel('left', true))
  b.block(38.14, 1.54, -42.4, 2.28, 3.08, 0.34, taupeCrosta)
  b.wall(38.14, 1.54, -42.6, 2.18, 2.88, pi, crostaSidePanel('right', false))
  // Stainless sliding door transom above Crosta walk-in entry
  b.block(35.2, 2.88, -42.4, 3.6, 0.38, 0.22, silver, steel)

  // Crosta backroom core + luggage storage counter (svCore_crostaRoom & svCounter_crosta)
  b.block(34.89, 2.04, -31.15, 9.82, 4.08, 10.3, 0xeae5dc, stoneMat)
  // Baggage reception counter (x∈[31.1, 39.2], z∈[-37.6, -36.3], facing North)
  b.block(35.15, 0.46, -36.95, 8.0, 0.92, 1.24, taupeCrosta)
  b.block(35.15, 0.94, -36.95, 8.08, 0.06, 1.3, warmIvory, steel)
  b.block(35.15, 0.14, -37.58, 8.0, 0.28, 0.06, darkGranite, steel)
  // Crosta interior counter header + luggage rack visual behind counter
  b.block(35.15, 2.86, -36.36, 7.6, 0.56, 0.16, crostaRed)
  b.wall(
    35.15,
    2.86,
    -36.46,
    7.2,
    0.46,
    pi,
    signMaterial(
      'crosta-interior-header',
      7.2,
      0.46,
      (c, w, h) => {
        c.fillStyle = '#d6242f'
        c.fillRect(0, 0, w, h)
        label(c, 'Crosta 大阪  手荷物預り・配送カウンター  ·  Baggage Counter', w / 2, h * 0.52, h * 0.44, '#ffffff', 780, 'center', w * 0.94)
      },
      { pxPerMeter: 240, lit: true, name: 'Crosta interior counter sign', theme: 'jrWhite', role: 'fascia' },
    ),
  )
  // Colorful suitcases resting neatly on counter-back baggage shelves
  const bagColors = [0x243b5e, 0x9b2d30, 0x3b4248, 0xc79238, 0x2f5e4e, 0x5c3e5e]
  for (let i = 0; i < 10; i++) {
    const bx = 31.8 + i * 0.72
    b.block(bx, 1.38, -36.52, 0.46, 0.68, 0.34, bagColors[i % bagColors.length], steel)
    b.block(bx, 1.78, -36.52, 0.22, 0.12, 0.06, silver, steel)
  }

  // ── 7. Interior TiS Osaka + Currency Exchange Counters (svPart_tisTsc, svCounter_fx, svCounter_tis) ──
  b.block(20.41, 1.54, -33.5, 5.2, 3.04, 0.12, 0x9ec0c9, clearGlass)
  b.block(20.41, 0.08, -33.5, 5.2, 0.16, 0.16, silver, steel)
  b.block(20.41, 3.04, -33.5, 5.2, 0.12, 0.16, silver, steel)

  // Currency Exchange Counter (x∈[19.2, 23.02], z∈[-41.8, -38.6], facing West)
  b.block(21.1, 0.48, -40.2, 3.6, 0.96, 3.1, 0x263a52)
  b.block(21.1, 0.98, -40.2, 3.68, 0.06, 3.16, warmIvory)
  b.block(22.6, 2.05, -40.2, 0.4, 2.1, 3.1, 0x1e324a)
  b.wall(
    22.36,
    2.1,
    -40.2,
    2.8,
    1.12,
    -pi / 2,
    signMaterial(
      'central-fx-rates',
      2.8,
      1.12,
      (c, w, h) => {
        c.fillStyle = '#182b44'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#f2b830'
        c.fillRect(0, 0, w, h * 0.24)
        label(c, '外貨両替  CURRENCY EXCHANGE', w * 0.5, h * 0.12, h * 0.15, '#182436', 840, 'center', w * 0.92)
        const rows = [
          ['USD  US Dollar', '148.50', '154.20'],
          ['EUR  Euro', '161.20', '169.40'],
          ['CNY  Yuan', '20.10', '22.40'],
          ['KRW  Won (100)', '10.20', '11.80'],
        ]
        for (const [idx, [cur, buy, sell]] of rows.entries()) {
          const ry = h * (0.36 + idx * 0.16)
          label(c, cur, w * 0.06, ry, h * 0.11, '#ffffff', 680, 'left', w * 0.44)
          label(c, buy, w * 0.66, ry, h * 0.11, '#9bf0b8', 700, 'right', w * 0.16)
          label(c, sell, w * 0.94, ry, h * 0.11, '#ffd480', 700, 'right', w * 0.16)
        }
      },
      { pxPerMeter: 260, lit: true, name: 'Currency Exchange rate board', theme: 'jrDark', role: 'board' },
    ),
  )

  // Nippon Travel Agency TiS Osaka Desk Bank (x∈[19.2, 23.02], z∈[-38.3, -34.1], facing West)
  b.block(21.1, 0.44, -36.2, 3.6, 0.88, 4.1, 0xebe6dc)
  b.block(21.1, 0.9, -36.2, 3.68, 0.06, 4.16, oak)
  b.block(22.7, 2.0, -36.2, 0.36, 2.2, 4.1, 0x0e4c92)
  b.wall(
    22.48,
    2.4,
    -36.2,
    3.6,
    0.72,
    -pi / 2,
    signMaterial(
      'tis-interior-wall',
      3.6,
      0.72,
      (c, w, h) => {
        c.fillStyle = '#0d4e96'
        c.fillRect(0, 0, w, h)
        label(c, '日本旅行  TiS大阪', w * 0.5, h * 0.38, h * 0.4, '#ffffff', 820, 'center', w * 0.9)
        label(c, 'Domestic & International Travel Consultation', w * 0.5, h * 0.78, h * 0.2, '#d4e9ff', 580, 'center', w * 0.9)
      },
      { pxPerMeter: 240, lit: true, name: 'TiS interior wall header', theme: 'jrDark', role: 'fascia' },
    ),
  )
  for (const dz of [-1.2, 0, 1.2]) {
    b.block(20.6, 1.18, -36.2 + dz, 0.08, 0.42, 0.56, 0x262a30, steel)
    b.block(20.54, 1.18, -36.2 + dz, 0.02, 0.34, 0.48, 0x8cc0de, glow)
  }

  // ── 8. Travel Service Center OSAKA (svCounter_tourism & svCounter_jrInfo, 1f_central_travel_service_center_desk.jpg) ──
  // OSAKA CONVENTION & TOURISM BUREAU charcoal/orange counter (x∈[20.4, 23.02], z∈[-32.4, -27.5])
  b.block(21.7, 0.48, -29.95, 2.52, 0.96, 4.82, charcoal)
  b.block(21.7, 0.98, -29.95, 2.6, 0.06, 4.88, 0xf2f0ea)
  b.block(20.43, 0.92, -29.95, 0.06, 0.14, 4.84, 0xe87b1e, glow)
  b.wall(
    20.38,
    0.52,
    -29.95,
    4.64,
    0.72,
    -pi / 2,
    signMaterial(
      'tsc-octb-counter-front',
      4.64,
      0.72,
      (c, w, h) => {
        c.fillStyle = '#25272c'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#ea7b1a'
        c.fillRect(0, 0, w, h * 0.26)
        label(c, 'OSAKA CONVENTION & TOURISM BUREAU', w * 0.5, h * 0.13, h * 0.16, '#ffffff', 800, 'center', w * 0.94)
        // Three backlit Osaka tourism vignettes along counter front
        const cards = [
          ['OSAKA CASTLE', '#d97f9c', '#3c4d6e'],
          ['DOTONBORI', '#d45a3b', '#26344a'],
          ['UMEDA SKY', '#4e8cc2', '#1f2b3d'],
        ]
        for (const [i, [title, top, bot]] of cards.entries()) {
          const x0 = w * (0.04 + i * 0.32)
          const cw = w * 0.28
          const g = c.createLinearGradient(0, h * 0.34, 0, h * 0.92)
          g.addColorStop(0, top)
          g.addColorStop(1, bot)
          c.fillStyle = g
          c.fillRect(x0, h * 0.34, cw, h * 0.58)
          label(c, title, x0 + cw * 0.5, h * 0.64, h * 0.16, '#ffffff', 760, 'center', cw * 0.88)
        }
      },
      { pxPerMeter: 240, lit: true, name: 'Travel Service Center counter front', theme: 'jrDark', role: 'counter' },
    ),
  )
  // Overhead charcoal fascia inside Travel Service Center
  b.block(21.1, 3.04, -29.95, 0.24, 0.64, 4.86, charcoal, steel)
  b.wall(
    20.95,
    3.04,
    -29.95,
    4.7,
    0.56,
    -pi / 2,
    serviceFasciaSign(
      'tsc-inner-tourism',
      4.7,
      0.56,
      (c, w, h) => {
        drawPictogram(c, w * 0.08, h * 0.5, h * 0.66, 'info', '#ffffff', '#262930')
        label(c, 'Tourist Information OSAKA', w * 0.16, h * 0.36, h * 0.38, '#ffffff', 800, 'left', w * 0.8)
        label(c, '大阪観光案内所  ·  OSAKA TOURISM BUREAU', w * 0.16, h * 0.76, h * 0.22, '#f5c282', 600, 'left', w * 0.8)
      },
      'Interior Tourist Information OSAKA fascia',
      ['Tourist Information OSAKA', '大阪観光案内所'],
    ),
  )

  // JR Information Counter (x∈[20.4, 23.02], z∈[-27.3, -23.0])
  b.block(21.7, 0.48, -25.15, 2.52, 0.96, 4.22, charcoal)
  b.block(21.7, 0.98, -25.15, 2.6, 0.06, 4.28, 0xf2f0ea)
  b.block(20.43, 0.92, -25.15, 0.06, 0.14, 4.24, 0x0072bc, glow)
  b.block(21.1, 3.04, -25.15, 0.24, 0.64, 4.26, charcoal, steel)
  b.wall(
    20.95,
    3.04,
    -25.15,
    4.1,
    0.56,
    -pi / 2,
    serviceFasciaSign(
      'tsc-inner-jrinfo',
      4.1,
      0.56,
      (c, w, h) => {
        drawPictogram(c, w * 0.09, h * 0.5, h * 0.66, 'train', '#ffffff', '#262930')
        label(c, '鉄道案内所  JR Information', w * 0.18, h * 0.42, h * 0.38, '#ffffff', 800, 'left', w * 0.78)
        label(c, 'JR-WEST Rail Pass & Sightseeing Guide', w * 0.18, h * 0.78, h * 0.2, '#b9dcf7', 580, 'left', w * 0.78)
      },
      'Interior JR Information fascia',
      ['鉄道案内所', 'JR Information'],
    ),
  )
  // Angled digital sightseeing kiosk inside west pier (svKiosk_tscDisplay)
  b.block(11.4, 0.18, -27.4, 0.56, 0.36, 0.88, charcoal, steel)
  b.block(11.42, 1.02, -27.4, 0.12, 1.38, 0.82, 0x1d2128, steel, 0, 0, -0.18)
  b.wall(
    11.51,
    1.04,
    -27.4,
    0.74,
    1.26,
    pi / 2,
    signMaterial(
      'tsc-digital-totem',
      0.74,
      1.26,
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h)
        g.addColorStop(0, '#2a5a96')
        g.addColorStop(0.55, '#6290c8')
        g.addColorStop(1, '#25334a')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        label(c, 'DISCOVER', w * 0.5, h * 0.22, h * 0.08, '#ffe296', 760, 'center', w * 0.86)
        label(c, 'OSAKA', w * 0.5, h * 0.34, h * 0.13, '#ffffff', 860, 'center', w * 0.86)
        label(c, '大阪観光ガイド', w * 0.5, h * 0.52, h * 0.072, '#ffffff', 720, 'center', w * 0.86)
        label(c, 'EN · JP · ZH · KO', w * 0.5, h * 0.82, h * 0.055, '#d6ebff', 600, 'center', w * 0.84)
      },
      { pxPerMeter: 280, lit: true, name: 'Travel Service digital kiosk', theme: 'jrDark', role: 'kiosk' },
    ),
  )

  // ── 9. Walk-In Midori-no-Madoguchi Staffed Counter Hall (svCounter_midori, svQueue_west/east) ──
  // Staffed counter bank (x∈[23.2, 40.4], z∈[-26.0, -23.8], facing South into walk-in hall)
  const midX0 = 23.2
  const midX1 = 40.4
  const midW = midX1 - midX0
  const midCx = (midX0 + midX1) / 2
  b.block(midCx, 0.45, -24.85, midW, 0.9, 1.95, 0x32363c)
  b.block(midCx, 0.93, -24.85, midW + 0.06, 0.07, 2.04, warmIvory)
  b.block(midCx, 0.78, -23.84, midW, 0.1, 0.04, midoriGreen, glow)
  // Curved-effect 7 staffed ticket booths with frosted glass acoustic dividers & staff terminals
  const booths = 7
  const boothW = midW / booths
  for (let i = 0; i <= booths; i++) {
    const bx = midX0 + i * boothW
    // Tempered glass divider fin + stainless stanchion post between booths
    b.block(bx, 1.38, -24.25, 0.04, 0.84, 0.96, 0xa8c8d0, clearGlass)
    b.block(bx, 1.38, -23.82, 0.06, 0.86, 0.06, silver, steel)
    if (i < booths) {
      const mx = bx + boothW * 0.5
      // Counter monitor, ticket validator & booth number badge
      b.block(mx - 0.35, 1.18, -24.55, 0.46, 0.34, 0.08, 0x22252b, steel)
      b.block(mx - 0.35, 1.18, -24.5, 0.38, 0.26, 0.02, 0x90c8e8, glow)
      b.block(mx + 0.35, 1.02, -24.1, 0.22, 0.1, 0.24, 0x2f4d3f, steel)
      b.wall(
        mx,
        1.56,
        -25.88,
        0.58,
        0.58,
        0,
        signMaterial(
          `midori-booth-num-${i + 1}`,
          0.58,
          0.58,
          (c, w, h) => {
            c.fillStyle = '#007a3d'
            c.fillRect(0, 0, w, h)
            label(c, String(i + 1), w / 2, h * 0.45, h * 0.58, '#ffffff', 840, 'center')
            label(c, '窓口', w / 2, h * 0.84, h * 0.22, '#dcf8e4', 660, 'center')
          },
          { pxPerMeter: 300, lit: true, name: `Midori booth ${i + 1}`, theme: 'jrGreen', role: 'booth' },
        ),
      )
    }
  }
  // White architectural backwall & iconic "みどりの窓口" sign (1f_central_midori_ticket_office_south_2026.webp)
  b.block(midCx, 2.52, -25.95, midW + 0.2, 3.24, 0.12, 0xf2f0ea)
  b.wall(
    midCx,
    2.78,
    -25.86,
    9.4,
    0.86,
    0,
    signMaterial(
      'midori-wall-hero-sign',
      9.4,
      0.86,
      (c, w, h) => {
        c.fillStyle = '#f5f4ef'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#6ec428'
        c.fillRect(0, h - 8, w, 8)
        addMidoriSeatIcon(c, w * 0.09, h * 0.48, h * 0.72)
        label(c, 'みどりの窓口', w * 0.17, h * 0.46, h * 0.54, '#24272c', 820, 'left', w * 0.42)
        label(c, 'JR Ticket Office  ·  Shinkansen / Limited Express / Rail Pass', w * 0.56, h * 0.5, h * 0.24, '#4c525c', 620, 'left', w * 0.42)
      },
      { pxPerMeter: 240, lit: true, name: 'Midori interior wall sign', theme: 'jrWhite', role: 'wall' },
    ),
  )

  // 3 Overhead LCD Call-Number Screens suspended cleanly from y=4.20 ceiling (facing South)
  const lcdMat = signMaterial(
    'midori-queue-lcd',
    1.62,
    0.64,
    (c, w, h) => {
      c.fillStyle = '#142d4c'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#1b6eb8'
      c.fillRect(0, 0, w, h * 0.28)
      label(c, 'ただいまのお呼出し番号  ·  Now Serving', w * 0.5, h * 0.14, h * 0.16, '#ffffff', 740, 'center', w * 0.92)
      const calls = [
        ['窓口 1', '104'],
        ['窓口 3', '108'],
        ['窓口 5', '112'],
      ]
      for (const [idx, [win, num]] of calls.entries()) {
        const cx = w * (0.18 + idx * 0.32)
        c.fillStyle = '#0e1d30'
        c.fillRect(cx - w * 0.13, h * 0.36, w * 0.26, h * 0.56)
        label(c, win, cx, h * 0.49, h * 0.15, '#bfe2ff', 660, 'center', w * 0.24)
        label(c, num, cx, h * 0.76, h * 0.28, '#ffe27a', 840, 'center', w * 0.24)
      }
    },
    { pxPerMeter: 300, lit: true, name: 'Midori LCD call-number screen', theme: 'jrDark', role: 'lcd' },
  )
  for (const sx of [26.8, 31.8, 36.8]) {
    b.block(sx, 3.04, -22.2, 1.72, 0.72, 0.14, 0x20242a, steel)
    b.wall(sx, 3.04, -22.11, 1.62, 0.64, 0, lcdMat)
    for (const dx of [-0.66, 0.66]) {
      b.block(sx + dx, 3.8, -22.2, 0.04, 0.8, 0.04, 0x5c6066, steel)
    }
  }

  // Black Belt Stanchion Queue Lanes + Blue & Lime Standing Directional Signs (svQueue_west & svQueue_east)
  const queueGuideMat = (blue: boolean) =>
    signMaterial(
      blue ? 'midori-stand-blue' : 'midori-stand-lime',
      0.56,
      1.04,
      (c, w, h) => {
        c.fillStyle = blue ? '#1570b8' : '#7ec22e'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#ffffff'
        c.fillRect(12, h * 0.22, w - 24, h * 0.58)
        label(c, blue ? '5489 / EX' : 'みどりの窓口', w * 0.5, h * 0.11, h * 0.095, '#ffffff', 820, 'center', w * 0.88)
        label(c, blue ? '券売機' : '整理券', w * 0.5, h * 0.38, h * 0.12, '#1d2024', 820, 'center', w * 0.82)
        label(c, blue ? 'お受取り' : 'お並び口', w * 0.5, h * 0.54, h * 0.09, '#2b3036', 700, 'center', w * 0.82)
        drawArrow(c, w * 0.5, h * 0.7, h * 0.14, blue ? 'left' : 'up', blue ? '#1570b8' : '#3d8214')
        label(c, blue ? 'Ticket Machines' : 'Queue Entrance', w * 0.5, h * 0.9, h * 0.068, '#ffffff', 680, 'center', w * 0.88)
      },
      { pxPerMeter: 280, lit: true, name: blue ? 'Blue machine guide stand' : 'Lime queue guide stand', theme: 'jrWhite', role: 'stand' },
    )
  for (const [x0, x1, isBlue] of [
    [24.2, 28.6, true],
    [33.0, 37.4, false],
  ] as const) {
    // Keep stanchion posts & belts strictly outside the standing guide sign width (0.36 m clear gap)
    const standX = isBlue ? x1 - 0.38 : x0 + 0.38
    const beltX0 = isBlue ? x0 + 0.15 : standX + 0.67
    const beltX1 = isBlue ? standX - 0.67 : x1 - 0.15
    const beltSpan = beltX1 - beltX0
    const posts = 4
    for (const zLine of [-19.8, -18.8]) {
      for (let k = 0; k < posts; k++) {
        const px = beltX0 + (beltSpan * k) / (posts - 1)
        b.block(px, 0.03, zLine, 0.3, 0.05, 0.3, 0x22252a, steel, 0, 0, 0, postGeo)
        b.block(px, 0.48, zLine, 0.055, 0.92, 0.055, 0x262930, steel, 0, 0, 0, postGeo)
      }
      b.block((beltX0 + beltX1) / 2, 0.82, zLine, beltSpan, 0.055, 0.018, 0x1c1e22)
    }
    b.block(standX, 0.74, -19.3, 0.62, 1.44, 0.12, 0x24272d, steel)
    b.wall(standX, 0.96, -19.22, 0.56, 1.04, 0, queueGuideMat(isBlue))
    b.wall(standX, 0.96, -19.38, 0.56, 1.04, pi, queueGuideMat(isBlue))
  }

  // ── 10. Coordinated Central Automatic Ticket Machine Banks (from jrTicketing.ts!) ──
  ticketing.centralTicketBanks(b)

  // ── 11. NE Corridor: Lost & Found, Public Restrooms Portico & Coin Lockers + SE Showcase ──
  // Lost & Found counter (x∈[39.8, 41.0], z∈[-39.6, -35.4], facing East)
  b.block(40.4, 0.46, -37.5, 1.12, 0.92, 4.1, 0xd8d3c8)
  b.block(40.4, 0.94, -37.5, 1.18, 0.06, 4.16, warmIvory)
  b.block(40.15, 2.55, -37.5, 0.32, 0.56, 4.12, charcoal, steel)
  b.wall(
    40.35,
    2.55,
    -37.5,
    3.9,
    0.46,
    pi / 2,
    umedaFaceMaterial(
      { jp: 'お忘れ物承り所', en: 'Lost & Found Office', icons: ['info'], align: 'center' },
      3.9,
      0.46,
      'jrDark',
      'Lost and Found counter header',
    ),
  )

  // Public Restrooms slatted-timber portico (x∈[39.8, 44.96], z∈[-27.4, -26.0], facing North)
  b.block(42.38, 1.54, -26.7, 5.14, 3.08, 1.32, 0xe0dad0, stoneMat)
  b.block(42.38, 2.86, -27.35, 5.14, 0.44, 0.14, charcoal, steel)
  b.wall(
    42.38,
    2.86,
    -27.44,
    4.6,
    0.36,
    pi,
    umedaFaceMaterial(
      { jp: 'お手洗い・多機能トイレ', en: 'Restrooms · Accessible WC', icons: ['restroom'], align: 'center' },
      4.6,
      0.36,
      'jrDark',
      'Central Service WC header',
    ),
  )
  for (const [dx, col] of [
    [41.15, 0x1e5c9a],
    [42.4, 0x26754a],
    [43.65, 0xb83645],
  ] as const) {
    b.block(dx, 1.24, -27.32, 0.96, 2.28, 0.08, col)
  }
  for (let sx = 40.0; sx <= 44.75; sx += 0.24) {
    if (Math.abs(sx - 41.15) < 0.55 || Math.abs(sx - 42.4) < 0.55 || Math.abs(sx - 43.65) < 0.55) continue
    b.block(sx, 1.34, -27.34, 0.075, 2.48, 0.09, oak)
  }

  // East wall stainless coin locker bank (svWallE_locker: x∈[45.0, 45.78], z∈[-41.96, -34.72])
  b.block(45.38, 1.54, -38.34, 0.76, 3.08, 7.22, 0xd8d3c8)
  for (const [sideX, yaw] of [
    [44.99, -pi / 2],
    [45.79, pi / 2],
  ] as const) {
    const inward = sideX < 45.38 ? -1 : 1
    b.block(sideX - inward * 0.06, 1.18, -38.34, 0.12, 2.16, 6.8, 0x5c6268, steel)
    for (let c = 0; c < 10; c++) {
      const lz = -41.45 + c * 0.68
      for (let r = 0; r < 4; r++) {
        b.block(sideX + inward * 0.015, 0.38 + r * 0.48, lz, 0.03, 0.42, 0.6, c % 2 === 0 ? silver : 0xb0b6bc, steel)
      }
    }
    b.wall(
      sideX + inward * 0.03,
      2.56,
      -38.34,
      3.8,
      0.34,
      yaw,
      umedaFaceMaterial({ jp: 'コインロッカー', en: 'Coin Lockers', icons: ['locker'] }, 3.8, 0.34, 'jrDark', `Service lockers ${inward}`),
    )
  }

  // East Midori backing wall (svWallE_midoriBack) + SE showcase wall (svWallS_seShowcase) with JR route maps
  b.block(45.5, 1.54, -23.75, 0.52, 3.08, 4.44, travertine, stoneMat)
  b.block(45.78, 1.65, -23.75, 0.08, 1.64, 3.8, 0x3b4048, steel)
  b.wall(45.84, 1.65, -23.75, 3.64, 1.48, pi / 2, ticketing.routes)

  b.block(42.99, 1.54, -13.52, 3.92, 3.08, 0.44, travertine, stoneMat)
  b.block(42.99, 1.65, -13.28, 3.5, 1.64, 0.08, 0x3b4048, steel)
  b.wall(42.99, 1.65, -13.22, 3.34, 1.48, 0, ticketing.routes)

  b.finish(96)
  return g
}

// ── Deliverable 3: 1F Central Gate Paid Hall (x∈[-48,-17], z∈[-60,46], y=0) ──
export function buildCentralPaidHall(parent: T.Group) {
  const g = new T.Group()
  g.name = 'JR Central Gate Paid Hall 1F Amenities'
  parent.add(g)
  const b = new Batch(g)

  // 1. Overhead Bilingual Directional Hanging Signs (strictly FrontSide pairs, ceiling-mounted)
  // East gate apron signs (under y = 4.05 soffit)
  umedaHangingSign(b, {
    x: -21.2,
    y: 3.16,
    z: -17.5,
    w: 4.4,
    h: 0.62,
    rot: 0,
    ceilingY: 4.05,
    theme: 'jrDark',
    front: {
      jp: '7–11 番のりば (JR京都線・サンダーバード)',
      en: 'Tracks 7-11  ·  Kyoto / Hokuriku',
      arrow: 'up',
      floor: '2F',
    },
    back: {
      jp: '中央出口・エキマルシェ大阪出口',
      en: 'Central Exit  ·  Eki Marche Osaka Exit',
      arrow: 'up',
      theme: 'jrExit',
      floor: '1F',
    },
    name: 'Central paid east north hanging',
  })

  umedaHangingSign(b, {
    x: -21.2,
    y: 3.16,
    z: 20.5,
    w: 4.4,
    h: 0.62,
    rot: 0,
    ceilingY: 4.05,
    theme: 'jrDark',
    front: {
      jp: '中央出口・3–11 番のりば',
      en: 'Central Exit  ·  Tracks 3-11',
      arrow: 'up',
      theme: 'jrExit',
      floor: '1F',
    },
    back: {
      jp: '1・2 番のりば (大阪環状線)・お手洗い',
      en: 'Tracks 1-2  ·  Osaka Loop Line / Restrooms',
      arrow: 'up',
      icons: ['restroom'],
    },
    name: 'Central paid east south hanging',
  })

  // Under-M2 Central Crossing Yellow Exit Sign (x=-36, z=2.5, y=2.48, ceilingY=2.814, matching 1f_central_gate_paid_hall_signs_2026.webp!)
  const ekiExitFace = jrSplitBoard(
    'central-paid-to-ekimarche',
    3.6,
    0.46,
    [
      {
        tone: 'exit',
        weight: 1.4,
        jp: 'エキマルシェ大阪出口',
        en: 'Eki Marche Osaka Exit',
        arrow: 'up',
        floor: '1F',
      },
      {
        tone: 'dark',
        weight: 1.0,
        jp: '1–11 番のりば',
        en: 'Tracks 1-11 (Stairs)',
        arrow: 'right',
      },
    ],
    'Paid hall Eki Marche exit sign',
  )
  const centralExitFace = jrSplitBoard(
    'central-paid-to-central',
    3.6,
    0.46,
    [
      {
        tone: 'exit',
        weight: 1.4,
        jp: '中央出口',
        en: 'Central Exit',
        arrow: 'up',
        floor: '1F',
        badges: ['HS', 'M16'],
      },
      {
        tone: 'dark',
        weight: 1.0,
        jp: 'のりば階段・みどりの窓口',
        en: 'Platform Stairs / Ticket Office',
        arrow: 'left',
      },
    ],
    'Paid hall Central exit sign',
  )
  hangingLightbox(b, {
    x: -36.0,
    y: 2.48,
    z: 2.5,
    w: 3.6,
    h: 0.46,
    rot: pi / 2,
    front: centralExitFace,
    back: ekiExitFace,
    theme: 'jrExit',
    ceilingY: 2.814,
  })

  // Under-M2 North & South Corridor Bilingual Signs (ceilingY = 2.814)
  umedaHangingSign(b, {
    x: -36.0,
    y: 2.48,
    z: -17.5,
    w: 3.8,
    h: 0.44,
    rot: 0,
    ceilingY: 2.814,
    theme: 'jrDark',
    front: {
      jp: 'のりこし精算機・コインロッカー',
      en: 'Fare Adjustment  ·  Coin Lockers',
      arrow: 'up',
      icons: ['ticket', 'locker'],
    },
    back: {
      jp: '中央出口・エキマルシェ大阪出口',
      en: 'Central Exit  ·  Eki Marche Osaka Exit',
      arrow: 'up',
      theme: 'jrExit',
    },
    name: 'Central paid M2 north hanging',
  })

  umedaHangingSign(b, {
    x: -36.0,
    y: 2.48,
    z: 20.5,
    w: 3.8,
    h: 0.44,
    rot: 0,
    ceilingY: 2.814,
    theme: 'jrDark',
    front: {
      jp: '中央出口・エキマルシェ大阪出口',
      en: 'Central Exit  ·  Eki Marche Osaka Exit',
      arrow: 'up',
      theme: 'jrExit',
    },
    back: {
      jp: 'お手洗い・多機能トイレ',
      en: 'Restrooms  ·  Accessible WC',
      arrow: 'up',
      icons: ['restroom'],
    },
    name: 'Central paid M2 south hanging',
  })

  // 2. JR Osaka Station Commemorative Stamp Desk (駅スタンプ, paidHallStampDesk, grounded at y=0)
  {
    const s = paidHallStampDesk
    contact(b, s.x, 0, s.z, s.w + 0.35, s.d + 0.35)
    // Solid charcoal & oak pedestal grounded cleanly on floor
    b.block(s.x, 0.42, s.z, 0.92, 0.84, 1.44, charcoal)
    b.block(s.x, 0.08, s.z, 0.98, 0.16, 1.5, darkGranite, steel)
    b.block(s.x, 0.87, s.z, 0.98, 0.06, 1.5, oak)
    // Back display panel + commemorative JR Osaka Station stamp header
    b.block(s.x + 0.38, 1.24, s.z, 0.14, 0.68, 1.44, 0x262930, steel)
    b.wall(
      s.x + 0.28,
      1.24,
      s.z,
      1.34,
      0.58,
      -pi / 2,
      signMaterial(
        'jr-osaka-stamp-board',
        1.34,
        0.58,
        (c, w, h) => {
          c.fillStyle = '#faf7ef'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#b9242e'
          c.fillRect(0, 0, w, h * 0.28)
          label(c, 'JR大阪駅  駅スタンプ', w * 0.5, h * 0.14, h * 0.17, '#ffffff', 800, 'center', w * 0.92)
          // Red circular commemorative stamp motif
          c.strokeStyle = '#b9242e'
          c.lineWidth = 4
          c.beginPath()
          c.arc(w * 0.18, h * 0.64, h * 0.26, 0, pi * 2)
          c.stroke()
          label(c, '大阪', w * 0.18, h * 0.65, h * 0.19, '#b9242e', 800, 'center')
          label(c, 'Station Commemorative Stamp', w * 0.62, h * 0.54, h * 0.102, '#24272c', 700, 'center', w * 0.62)
          label(c, '水の都・大阪城・大屋根', w * 0.62, h * 0.78, h * 0.105, '#5c5852', 580, 'center', w * 0.62)
        },
        { pxPerMeter: 320, lit: true, name: 'JR Osaka Station Stamp Desk', theme: 'jrWhite', role: 'kiosk' },
      ),
    )
    // Red circular ink pad + wooden rubber-stamp handle + white stamp paper pad on desk surface
    b.block(s.x - 0.08, 0.92, s.z - 0.26, 0.24, 0.04, 0.24, 0xb8222c, solid, 0, 0, 0, postGeo)
    b.block(s.x - 0.12, 0.97, s.z + 0.08, 0.12, 0.12, 0.12, oak, solid, 0, 0, 0, postGeo)
    b.block(s.x - 0.12, 1.07, s.z + 0.08, 0.055, 0.12, 0.055, 0x6e4a2e, solid, 0, 0, 0, postGeo)
    b.block(s.x - 0.06, 0.915, s.z + 0.42, 0.3, 0.03, 0.34, 0xf8f6f0)
  }

  // 3. Waiting Benches (paidHallBenches, grounded cleanly at y = 0)
  for (const bench of paidHallBenches) {
    contact(b, bench.x, 0, bench.z, bench.w + 0.3, bench.d + 0.3)
    if (bench.style === 'island') {
      // Back-to-back twin timber concourse bench with shared backrest & steel legs
      b.block(bench.x, 0.44, bench.z, 1.36, 0.075, bench.d - 0.16, oak)
      b.block(bench.x, 0.72, bench.z, 0.1, 0.42, bench.d - 0.2, oak)
      for (const lz of [-bench.d * 0.36, 0, bench.d * 0.36]) {
        b.block(bench.x, 0.22, bench.z + lz, 1.18, 0.42, 0.08, charcoal, steel)
        b.block(bench.x, 0.56, bench.z + lz, 1.34, 0.04, 0.04, silver, steel)
      }
    } else {
      // Single-sided bench facing West along east fare wall
      b.block(bench.x - 0.04, 0.44, bench.z, 0.68, 0.075, bench.d - 0.16, oak)
      b.block(bench.x + 0.28, 0.72, bench.z, 0.08, 0.42, bench.d - 0.2, oak)
      for (const lz of [-bench.d * 0.36, 0, bench.d * 0.36]) {
        b.block(bench.x - 0.04, 0.22, bench.z + lz, 0.58, 0.42, 0.08, charcoal, steel)
        b.block(bench.x - 0.04, 0.56, bench.z + lz, 0.66, 0.04, 0.04, silver, steel)
      }
    }
  }

  // 4. CURICO Vending Machine Banks (paidHallVending, grounded cleanly at y = 0)
  const curicoFaceMat = signMaterial(
    'jr-curico-vending-front',
    0.94,
    1.88,
    (c, w, h) => {
      c.fillStyle = '#f2f4f7'
      c.fillRect(0, 0, w, h)
      // JR West CURICO cobalt-blue header band
      c.fillStyle = '#0e5ca8'
      c.fillRect(0, 0, w, h * 0.14)
      label(c, 'CURICO', w * 0.5, h * 0.072, h * 0.068, '#ffffff', 860, 'center', w * 0.84)
      // Lit drink showcase window (3 shelves of colorful Japanese drinks)
      c.fillStyle = '#dcebf5'
      c.fillRect(w * 0.08, h * 0.17, w * 0.84, h * 0.42)
      const colors = ['#1e824c', '#c82828', '#e6a222', '#2668b8', '#f0f4f8', '#7a4424']
      for (let row = 0; row < 3; row++) {
        const sy = h * (0.28 + row * 0.13)
        c.fillStyle = '#8b98a6'
        c.fillRect(w * 0.09, sy, w * 0.82, 4)
        for (let col = 0; col < 6; col++) {
          c.fillStyle = colors[(row * 3 + col) % colors.length]
          c.fillRect(w * (0.12 + col * 0.13), sy - h * 0.085, w * 0.09, h * 0.08)
        }
      }
      // ICOCA touch pad & payment cluster
      c.fillStyle = '#1b6fc2'
      c.fillRect(w * 0.66, h * 0.63, w * 0.24, h * 0.11)
      label(c, 'ICOCA', w * 0.78, h * 0.685, h * 0.036, '#ffffff', 800, 'center', w * 0.2)
      // Recessed drink pickup chute
      c.fillStyle = '#252930'
      c.fillRect(w * 0.1, h * 0.78, w * 0.8, h * 0.14)
    },
    { pxPerMeter: 260, lit: true, name: 'JR CURICO vending front', theme: 'jrWhite', role: 'vending' },
  )

  for (const bank of paidHallVending) {
    const dir = bank.face === 'west' ? -1 : 1
    const rot = dir < 0 ? -pi / 2 : pi / 2
    contact(b, bank.x, 0, bank.z, bank.w + 0.3, bank.d + 0.3)
    const unitW = 0.98
    const startZ = bank.z - bank.d / 2 + 0.56
    for (let i = 0; i < bank.count; i++) {
      const uz = startZ + i * (unitW + 0.06)
      b.block(bank.x, 0.98, uz, 0.82, 1.96, unitW, 0xe8ecf0, steel)
      b.block(bank.x, 0.06, uz, 0.86, 0.12, unitW, 0x2c3038, steel)
      b.wall(bank.x + dir * 0.435, 0.99, uz, 0.94, 1.88, rot, curicoFaceMat)
    }
    // Matching stainless recycling bin (PET bottles & cans) at the far end of the bank
    const binZ = bank.z + bank.d / 2 - 0.34
    b.block(bank.x, 0.48, binZ, 0.54, 0.96, 0.52, silver, steel)
    b.block(bank.x + dir * 0.28, 0.72, binZ, 0.04, 0.16, 0.32, 0x1b6fc2)
  }

  // 5. Wall-Mounted AED Cabinets (paidHallAeds) + Projecting FrontSide Blade Signs
  const aedCabinetMat = signMaterial(
    'central-paid-aed-cabinet',
    0.72,
    1.12,
    (c, w, h) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#c8202c'
      c.lineWidth = 10
      c.strokeRect(5, 5, w - 10, h - 10)
      c.fillStyle = '#c8202c'
      c.fillRect(10, 10, w - 20, h * 0.26)
      label(c, 'AED', w * 0.5, h * 0.15, h * 0.18, '#ffffff', 880, 'center', w * 0.8)
      // Window showing yellow AED case inside
      c.fillStyle = '#242930'
      c.fillRect(w * 0.14, h * 0.34, w * 0.72, h * 0.38)
      c.fillStyle = '#f2c21a'
      c.fillRect(w * 0.24, h * 0.4, w * 0.52, h * 0.26)
      label(c, '自動体外式除細動器', w * 0.5, h * 0.8, h * 0.068, '#1e2024', 720, 'center', w * 0.86)
      label(c, 'Emergency Defibrillator', w * 0.5, h * 0.9, h * 0.052, '#5a6068', 580, 'center', w * 0.86)
    },
    { pxPerMeter: 320, lit: true, name: 'Paid hall AED cabinet', theme: 'jrWhite', role: 'aed' },
  )
  const aedBladeMat = signMaterial(
    'central-paid-aed-blade',
    0.48,
    0.32,
    (c, w, h) => {
      c.fillStyle = '#c8202c'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#1e8a48'
      c.fillRect(0, h - 10, w, 10)
      label(c, 'AED', w * 0.5, h * 0.46, h * 0.62, '#ffffff', 880, 'center', w * 0.86)
    },
    { pxPerMeter: 360, lit: true, name: 'Paid hall AED blade', theme: 'jrWhite', role: 'aed' },
  )
  for (const aed of paidHallAeds) {
    const dir = aed.face === 'west' ? -1 : 1
    const rot = dir < 0 ? -pi / 2 : pi / 2
    // Grounded white steel pedestal + wall-mounted AED housing
    b.block(aed.x, 0.44, aed.z, 0.42, 0.88, 0.78, 0xd8dce0, steel)
    b.block(aed.x, 1.32, aed.z, 0.44, 1.18, 0.78, 0xf8f9fa, steel)
    b.wall(aed.x + dir * 0.245, 1.32, aed.z, 0.72, 1.12, rot, aedCabinetMat)
    // Glowing green ready beacon on cabinet top
    b.block(aed.x, 1.94, aed.z, 0.14, 0.08, 0.14, 0x3ee67c, glow, 0, 0, 0, postGeo)
    // Projecting double-sided (FrontSide pair) AED flag sign at y=2.24
    b.block(aed.x + dir * 0.24, 2.24, aed.z, 0.5, 0.34, 0.05, 0x262930, steel)
    b.wall(aed.x + dir * 0.24, 2.24, aed.z + 0.04, 0.48, 0.32, 0, aedBladeMat)
    b.wall(aed.x + dir * 0.24, 2.24, aed.z - 0.04, 0.48, 0.32, pi, aedBladeMat)
  }

  // 6. Brochure Rack & Yellow "← のりこし精算機" Wall Sign (paidHallBrochureRack, 1f_central_gate_paid_hall_signs_2026.webp)
  {
    const r = paidHallBrochureRack
    contact(b, r.x, 0, r.z, r.w + 0.25, r.d + 0.25)
    b.block(r.x - 0.12, 0.72, r.z, 0.14, 1.44, r.d - 0.12, silver, steel)
    b.block(r.x, 0.06, r.z, 0.58, 0.12, r.d - 0.12, charcoal, steel)
    // 4 sloped tiers of colorful JR West sightseeing pamphlets
    const leafletCols = [0xd6483e, 0x2a78b8, 0xe8a82e, 0x2e8c58, 0x7c4a96, 0xf2f0e8]
    for (let row = 0; row < 4; row++) {
      const yRow = 0.36 + row * 0.28
      const xRow = r.x + 0.16 - row * 0.04
      b.block(xRow, yRow - 0.04, r.z, 0.22, 0.04, r.d - 0.2, silver, steel)
      for (let col = 0; col < 8; col++) {
        const lz = r.z - r.d / 2 + 0.26 + col * 0.27
        b.block(xRow + 0.04, yRow + 0.08, lz, 0.03, 0.22, 0.18, leafletCols[(row * 3 + col) % leafletCols.length])
      }
    }
    // Iconic bright yellow JR wall directional plate pointing north to centralPaidNorth fare adjustment
    b.block(r.x - 0.18, 2.02, r.z, 0.06, 0.74, 1.38, 0x24272d, steel)
    b.wall(
      r.x - 0.12,
      2.02,
      r.z,
      1.3,
      0.66,
      pi / 2,
      umedaFaceMaterial(
        { jp: 'のりこし精算機', en: 'Fare Adjustment', arrow: 'left', arrowSide: 'left' },
        1.3,
        0.66,
        'jrExit',
        'Paid hall yellow fare adjustment wall sign',
      ),
    )
  }

  b.finish(92)
  return g
}

export function centralServiceHall(scene: T.Scene, ticketing = jrTicketing()) {
  const root = new T.Group()
  root.name = 'JR Central Service & Paid Hall 1F'
  scene.add(root)
  const serviceGroup = buildServiceCore(root, ticketing)
  const paidGroup = buildCentralPaidHall(root)

  return (p: Pos) => {
    const onFloor = p.y >= -4.5 && p.y <= 11.5
    serviceGroup.visible = onFloor && p.x > -45 && p.x < 120 && Math.abs(p.z + 28) < 95
    paidGroup.visible = onFloor && p.x > -105 && p.x < 30 && Math.abs(p.z + 7) < 105
  }
}
