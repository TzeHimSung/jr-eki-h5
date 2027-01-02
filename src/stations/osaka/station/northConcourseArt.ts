import * as T from 'three'
import { Batch, contact, glow, label, steel, steelGray, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { signMaterial, umedaFaceMaterial } from '../signage/index.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { cocoloEntrance, kobanBox, officeTower1fPortal } from './northConcourseLayout.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'

const pi = Math.PI
const halfPi = pi / 2
const charcoal = 0x2a2d32
const bronze = 0x6f5a46
const champagne = 0xb6a58b
const warmOak = 0xd8c2a6
const creamStone = 0xf8f3eb
const slateStone = 0x4b5158
const globeGeo = new T.SphereGeometry(0.16, 16, 12)

function kobanFascia(w: number, h: number) {
  return signMaterial(
    'osaka-station-koban-fascia',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1c2430'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c89e46'
      c.fillRect(0, 0, cw, 5)
      c.fillRect(0, ch - 5, cw, 5)
      // Gold stylized police crest circle on left
      c.fillStyle = '#d9ae4e'
      c.beginPath()
      c.arc(ch * 0.52, ch * 0.5, ch * 0.3, 0, pi * 2)
      c.fill()
      c.fillStyle = '#1c2430'
      c.beginPath()
      c.arc(ch * 0.52, ch * 0.5, ch * 0.14, 0, pi * 2)
      c.fill()
      c.fillStyle = '#f5d27a'
      c.beginPath()
      c.arc(ch * 0.52, ch * 0.5, ch * 0.08, 0, pi * 2)
      c.fill()
      label(c, '交番   KOBAN', cw * 0.52, ch * 0.36, ch * 0.36, '#ffffff', 800, 'center', cw * 0.72)
      label(c, '曽根崎警察署 大阪駅交番  ·  Osaka Station Police Box', cw * 0.54, ch * 0.76, ch * 0.19, '#e7d9b6', 600, 'center', cw * 0.78)
    },
    {
      pxPerMeter: 280,
      maxW: 1024,
      maxH: 192,
      name: 'Osaka Station Koban fascia',
      theme: 'jrDark',
      texts: ['交番', 'KOBAN', '曽根崎警察署 大阪駅交番'],
    },
  )
}

function kobanMapSign() {
  return signMaterial(
    'osaka-station-koban-area-map',
    1.42,
    1.1,
    (c, w, h) => {
      c.fillStyle = '#f5f4ee'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#1c3b64'
      c.fillRect(0, 0, w, h * 0.17)
      label(c, '大阪駅北周辺ご案内  ·  AREA MAP', w * 0.5, h * 0.085, h * 0.085, '#ffffff', 760, 'center', w * 0.9)
      // Stylized Umeda North street blocks & landmarks
      c.fillStyle = '#dce4ec'
      c.fillRect(w * 0.06, h * 0.22, w * 0.88, h * 0.7)
      c.fillStyle = '#9aa8b8'
      c.fillRect(w * 0.06, h * 0.52, w * 0.88, h * 0.12)
      c.fillRect(w * 0.38, h * 0.22, w * 0.1, h * 0.7)
      c.fillStyle = '#255e99'
      c.fillRect(w * 0.14, h * 0.68, w * 0.72, h * 0.18)
      label(c, 'JR 大阪駅 / OSAKA STA.', w * 0.5, h * 0.77, h * 0.075, '#ffffff', 740, 'center', w * 0.66)
      c.fillStyle = '#3d7b5c'
      c.fillRect(w * 0.12, h * 0.26, w * 0.22, h * 0.22)
      c.fillRect(w * 0.52, h * 0.26, w * 0.36, h * 0.22)
      label(c, 'うめきた', w * 0.23, h * 0.37, h * 0.055, '#ffffff', 700, 'center')
      label(c, 'GRAND FRONT', w * 0.7, h * 0.37, h * 0.055, '#ffffff', 700, 'center')
      // Red "You are here" Koban marker
      c.fillStyle = '#d92828'
      c.beginPath()
      c.arc(w * 0.43, h * 0.56, 11, 0, pi * 2)
      c.fill()
      label(c, '現在地 交番', w * 0.43, h * 0.47, h * 0.052, '#b21e1e', 760, 'center')
    },
    { pxPerMeter: 300, maxW: 512, maxH: 384, name: 'Koban area map', theme: 'jrWhite' },
  )
}

function cocoloHeaderMat(w: number, h: number) {
  return signMaterial(
    'workplace-cocolo-osaka-header',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#252b31'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c89a64'
      c.fillRect(0, ch - 6, cw, 6)
      label(c, 'Work PLACE COCOLO 大阪', cw * 0.5, ch * 0.38, ch * 0.36, '#fffdf7', 760, 'center', cw * 0.9)
      label(c, 'SHARED WORKSPACE & BOOTHS  ·  06:30–22:00 (予約制)', cw * 0.5, ch * 0.75, ch * 0.2, '#e6d6bc', 580, 'center', cw * 0.92)
    },
    {
      pxPerMeter: 260,
      maxW: 1024,
      maxH: 192,
      name: 'Work PLACE COCOLO header',
      theme: 'osc',
      texts: ['Work PLACE COCOLO 大阪'],
    },
  )
}

function cocoloInteriorBackdrop(w: number, h: number) {
  return signMaterial(
    'workplace-cocolo-interior-backdrop',
    w,
    h,
    (c, cw, ch) => {
      const bg = c.createLinearGradient(0, 0, 0, ch)
      bg.addColorStop(0, '#f3ece0')
      bg.addColorStop(0.55, '#e7dbc6')
      bg.addColorStop(1, '#c8b292')
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)
      // Acoustic timber slat accent back wall
      for (let x = 0; x < cw; x += 22) {
        c.fillStyle = x % 44 === 0 ? '#a97f5342' : '#805a3730'
        c.fillRect(x, 0, 10, ch * 0.65)
      }
      // Three private acoustic solo booths on left half
      for (let i = 0; i < 3; i++) {
        const bx = cw * (0.04 + i * 0.145)
        const bw = cw * 0.125
        c.fillStyle = '#323840'
        c.fillRect(bx, ch * 0.14, bw, ch * 0.76)
        c.fillStyle = '#fff5e0'
        c.fillRect(bx + 8, ch * 0.2, bw - 16, ch * 0.44)
        // Warm desk & monitor inside booth
        c.fillStyle = '#a4784d'
        c.fillRect(bx + 12, ch * 0.52, bw - 24, 10)
        c.fillStyle = '#242b33'
        c.fillRect(bx + bw * 0.32, ch * 0.38, bw * 0.36, ch * 0.12)
      }
      // Open coworking counter & pendant lamps on right half
      c.fillStyle = '#9a714a'
      c.fillRect(cw * 0.52, ch * 0.58, cw * 0.44, ch * 0.08)
      for (let i = 0; i < 4; i++) {
        const lx = cw * (0.58 + i * 0.095)
        c.fillStyle = '#35393e'
        c.fillRect(lx - 2, 0, 4, ch * 0.28)
        c.fillStyle = '#ffe9b8'
        c.beginPath()
        c.arc(lx, ch * 0.3, 14, 0, pi * 2)
        c.fill()
        // Chair silhouette
        c.fillStyle = '#3d4854'
        c.fillRect(lx - 18, ch * 0.62, 36, ch * 0.26)
      }
      label(c, 'Work PLACE COCOLO', cw * 0.74, ch * 0.16, ch * 0.075, '#46382b', 700, 'center')
    },
    { pxPerMeter: 160, maxW: 1024, maxH: 384, name: 'Work PLACE COCOLO interior', theme: 'oscLight' },
  )
}

function officeTowerLobbyBackdrop(w: number, h: number) {
  return signMaterial(
    'north-office-tower-1f-lobby-view',
    w,
    h,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch)
      g.addColorStop(0, '#3a3530')
      g.addColorStop(0.28, '#d9cfc0')
      g.addColorStop(0.82, '#c1b5a4')
      g.addColorStop(1, '#7e7366')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      // Warm architectural marble wall & recessed gold ceiling coves
      c.fillStyle = '#fff1d2'
      c.fillRect(cw * 0.1, ch * 0.08, cw * 0.8, ch * 0.04)
      c.fillRect(cw * 0.18, ch * 0.16, cw * 0.64, ch * 0.025)
      // Office security flapper gates & elevator directory totem in depth
      for (let i = 0; i < 4; i++) {
        const gx = cw * (0.2 + i * 0.18)
        c.fillStyle = '#5d636a'
        c.fillRect(gx, ch * 0.68, cw * 0.05, ch * 0.28)
        c.fillStyle = '#7fc2d888'
        c.fillRect(gx + cw * 0.05, ch * 0.72, cw * 0.1, ch * 0.2)
      }
      // Bronze directory board on back stone wall
      c.fillStyle = '#262320'
      c.fillRect(cw * 0.3, ch * 0.28, cw * 0.4, ch * 0.32)
      c.strokeStyle = '#c5a16a'
      c.lineWidth = 4
      c.strokeRect(cw * 0.3, ch * 0.28, cw * 0.4, ch * 0.32)
      label(c, 'NORTH GATE BLDG.', cw * 0.5, ch * 0.36, ch * 0.052, '#e2c593', 700, 'center')
      label(c, 'OFFICE TOWER 14F–27F', cw * 0.5, ch * 0.45, ch * 0.058, '#ffffff', 760, 'center')
      label(c, 'オフィス専用エレベーター', cw * 0.5, ch * 0.54, ch * 0.042, '#d8d0c4', 560, 'center')
    },
    { pxPerMeter: 180, maxW: 768, maxH: 512, name: 'North Gate Office Tower 1F lobby view', theme: 'osc' },
  )
}

function kobanInteriorBackdrop(w: number, h: number, door = false) {
  return signMaterial(
    door ? 'osaka-station-koban-door-interior' : 'osaka-station-koban-duty-interior',
    w,
    h,
    (c, cw, ch) => {
      const bg = c.createLinearGradient(0, 0, 0, ch)
      bg.addColorStop(0, '#fff7e6')
      bg.addColorStop(0.58, '#f0e6d2')
      bg.addColorStop(1, '#cfc2ac')
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)
      // Bright overhead recessed LED panels inside duty room
      c.fillStyle = '#ffffff'
      c.fillRect(cw * 0.1, ch * 0.05, cw * 0.34, ch * 0.045)
      c.fillRect(cw * 0.56, ch * 0.05, cw * 0.34, ch * 0.045)
      if (door) {
        // Warm foyer interior with safety notice board & frosted stripe
        c.fillStyle = '#1f3b64'
        c.fillRect(cw * 0.18, ch * 0.22, cw * 0.64, ch * 0.26)
        label(c, '交番', cw * 0.5, ch * 0.32, ch * 0.085, '#ffffff', 780, 'center')
        label(c, 'OSAKA POLICE', cw * 0.5, ch * 0.42, ch * 0.042, '#f0d58c', 650, 'center')
        c.fillStyle = '#ffffff88'
        c.fillRect(0, ch * 0.54, cw, ch * 0.055)
        c.fillStyle = '#9c7852'
        c.fillRect(0, ch * 0.78, cw, ch * 0.22)
        return
      }
      // Neighborhood bulletin & Umeda dispatch wall map
      c.fillStyle = '#e4edf5'
      c.fillRect(cw * 0.06, ch * 0.18, cw * 0.36, ch * 0.34)
      c.strokeStyle = '#334d6e'
      c.lineWidth = 4
      c.strokeRect(cw * 0.06, ch * 0.18, cw * 0.36, ch * 0.34)
      c.fillStyle = '#1d4d82'
      c.fillRect(cw * 0.06, ch * 0.18, cw * 0.36, ch * 0.06)
      // Safety poster & wall clock on right
      c.fillStyle = '#f8f5ec'
      c.fillRect(cw * 0.52, ch * 0.18, cw * 0.24, ch * 0.32)
      c.fillStyle = '#c83434'
      c.fillRect(cw * 0.54, ch * 0.21, cw * 0.2, ch * 0.07)
      c.fillStyle = '#24303e'
      c.beginPath()
      c.arc(cw * 0.86, ch * 0.28, ch * 0.08, 0, pi * 2)
      c.fill()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(cw * 0.86, ch * 0.28, ch * 0.066, 0, pi * 2)
      c.fill()
      // Warm light-oak police reception desk & computer monitor
      c.fillStyle = '#9d744a'
      c.fillRect(0, ch * 0.64, cw, ch * 0.36)
      c.fillStyle = '#d8c5aa'
      c.fillRect(0, ch * 0.61, cw, ch * 0.045)
      c.fillStyle = '#212830'
      c.fillRect(cw * 0.18, ch * 0.45, cw * 0.16, ch * 0.15)
      c.fillStyle = '#5fb8ec'
      c.fillRect(cw * 0.195, ch * 0.465, cw * 0.13, ch * 0.115)
      // Desk sign plaque
      c.fillStyle = '#1c2b40'
      c.fillRect(cw * 0.58, ch * 0.53, cw * 0.22, ch * 0.08)
      label(c, '受付 / RECEPTION', cw * 0.69, ch * 0.57, ch * 0.036, '#ffe8a0', 700, 'center', cw * 0.2)
    },
    { pxPerMeter: 200, maxW: 768, maxH: 512, name: door ? 'Koban door foyer' : 'Koban duty interior', theme: 'jrWhite' },
  )
}

function cocoloDoorBackdrop(w: number, h: number) {
  return signMaterial(
    'workplace-cocolo-door-foyer',
    w,
    h,
    (c, cw, ch) => {
      const bg = c.createLinearGradient(0, 0, 0, ch)
      bg.addColorStop(0, '#f4ede1')
      bg.addColorStop(0.65, '#e2d4be')
      bg.addColorStop(1, '#bca688')
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)
      // Vertical timber foyer ribs
      for (let x = 0; x < cw; x += 26) {
        c.fillStyle = '#9c734b38'
        c.fillRect(x, 0, 10, ch)
      }
      // Recessed warm ceiling wash + check-in desk silhouette
      c.fillStyle = '#fff5dc'
      c.fillRect(cw * 0.12, ch * 0.06, cw * 0.76, ch * 0.035)
      c.fillStyle = '#8b6540'
      c.fillRect(cw * 0.22, ch * 0.68, cw * 0.56, ch * 0.26)
      // Frosted privacy horizontal glass stripe across eye level
      c.fillStyle = '#ffffffcc'
      c.fillRect(0, ch * 0.44, cw, ch * 0.14)
      label(c, 'Work PLACE COCOLO', cw * 0.5, ch * 0.49, ch * 0.052, '#2a3038', 760, 'center', cw * 0.88)
      label(c, '会員・予約専用入口  ·  MEMBERS / RESERVATION ONLY', cw * 0.5, ch * 0.55, ch * 0.028, '#5a4e42', 620, 'center', cw * 0.88)
    },
    { pxPerMeter: 180, maxW: 512, maxH: 512, name: 'Work PLACE COCOLO door foyer', theme: 'oscLight' },
  )
}

function officeTowerSidelightBackdrop(w: number, h: number) {
  return signMaterial(
    'north-office-tower-corridor-sidelight',
    w,
    h,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch)
      g.addColorStop(0, '#413a33')
      g.addColorStop(0.24, '#e3d9ca')
      g.addColorStop(0.84, '#c7baa8')
      g.addColorStop(1, '#84786a')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      // Architectural bronze louver rhythm + warm linear lobby ceiling cove
      c.fillStyle = '#fff2d6'
      c.fillRect(cw * 0.08, ch * 0.09, cw * 0.84, ch * 0.04)
      for (let x = cw * 0.08; x < cw * 0.92; x += cw * 0.07) {
        c.fillStyle = '#5c4b3b55'
        c.fillRect(x, ch * 0.16, cw * 0.022, ch * 0.72)
      }
      // Subtle lower stone bench plinth inside lobby
      c.fillStyle = '#6d645b'
      c.fillRect(cw * 0.14, ch * 0.76, cw * 0.72, ch * 0.16)
    },
    { pxPerMeter: 160, maxW: 512, maxH: 384, name: 'Office Tower sunken corridor sidelight', theme: 'osc' },
  )
}

function buildKoban(b: Batch) {
  const { x0, x1, z0, z1, height: H } = kobanBox
  const cx = (x0 + x1) / 2 // -26.2
  const cz = (z0 + z1) / 2 // -110.8
  const W = x1 - x0 // 6.0
  const D = z1 - z0 // 3.2

  // Solid architectural granite core + cantilevered dark-slate eave roof
  b.block(cx, 1.54, cz, W - 0.12, 3.08, D - 0.12, 0xe2ded6, jrPbr().honedMarble)
  b.block(cx, 0.18, cz, W - 0.04, 0.36, D - 0.04, slateStone, steel)
  // Cantilevered floating roof slab + dark fascia crown + warm under-eave cove
  b.block(cx, H - 0.22, cz, W + 0.56, 0.44, D + 0.56, charcoal, steel)
  b.block(cx, H + 0.02, cz, W + 0.62, 0.05, D + 0.62, champagne, steel)
  for (const s of [-1, 1]) {
    b.block(cx, H - 0.46, cz + s * (D / 2 + 0.16), W + 0.24, 0.03, 0.08, warm, glow)
  }

  // Front (south, facing bus road & station) & back (north, facing Umekita Plaza) illuminated KOBAN fascias
  const fasciaMat = kobanFascia(W - 0.2, 0.42)
  b.wall(cx, H - 0.22, z1 + 0.294, W - 0.2, 0.42, 0, fasciaMat)
  b.wall(cx, H - 0.22, z0 - 0.294, W - 0.2, 0.42, pi, fasciaMat)

  // Iconic glowing red Koban beacon globe mounted prominently on south entrance facade
  b.block(cx, 2.94, z1 + 0.14, 0.12, 0.16, 0.28, charcoal, steel)
  b.block(cx, 2.82, z1 + 0.24, 1, 1, 1, 0xff2820, glow, 0, 0, 0, globeGeo)

  // South front glazed duty window + warm lit interior reception room + sliding entry door
  // Frame with 4 slim perimeter rails so nothing occludes the glowing interior showcase!
  const wx = cx - 0.72
  b.wall(wx, 1.46, z1 - 0.042, 3.48, 2.08, 0, kobanInteriorBackdrop(3.48, 2.08, false))
  b.block(wx, 1.46, z1 - 0.012, 3.52, 2.12, 0.022, ARCH_GLASS_COLOR, archGlass())
  for (const wy of [0.39, 2.53]) {
    b.block(wx, wy, z1 - 0.01, 3.64, 0.07, 0.1, charcoal, steel)
  }
  for (let i = 0; i <= 3; i++) {
    b.block(cx - 2.48 + i * 1.17, 1.46, z1 - 0.005, 0.065, 2.18, 0.1, charcoal, steel)
  }
  // Entry door on south-east bay (warm lit foyer visible through glazed police box door)
  const dx = cx + 1.85
  b.wall(dx, 1.36, z1 - 0.042, 1.04, 2.14, 0, kobanInteriorBackdrop(1.04, 2.14, true))
  b.block(dx, 1.36, z1 - 0.012, 1.06, 2.16, 0.022, ARCH_GLASS_COLOR, archGlass())
  for (const dy of [0.27, 2.45]) b.block(dx, dy, z1 - 0.008, 1.18, 0.07, 0.09, charcoal, steel)
  for (const sx of [-0.55, 0.55]) b.block(dx + sx, 1.36, z1 - 0.008, 0.07, 2.22, 0.09, charcoal, steel)
  b.block(dx - 0.38, 1.08, z1 + 0.032, 0.04, 0.48, 0.045, steelGray, steel)

  // West return wall: illuminated Osaka Station North area map facing the x=-34 crosswalk
  b.block(x0 - 0.04, 1.54, cz, 0.08, 1.22, 1.54, charcoal, steel)
  b.wall(x0 - 0.088, 1.54, cz, 1.42, 1.1, -halfPi, kobanMapSign())
  // Subtle architectural north & east granite reveal ribs
  for (let x = x0 + 0.8; x <= x1 - 0.8; x += 1.1) {
    b.block(x, 1.54, z0 - 0.05, 0.04, 2.86, 0.04, slateStone, steel)
  }
  contact(b, cx, 0.015, cz, W + 1.1, D + 1.1)
}

function buildCocoloAndOfficeTower(b: Batch) {
  // 1. Work PLACE COCOLO Osaka: mounted cleanly proud of lostWalls[1] north face (z=-66.50).
  // Level entrance door at x∈[-41.2, -38.45], y=0; panoramic timber showcase bay at x∈[-35.6, -29.0]
  // looking over the sunken short-step passage (floor y=-0.72, railing at z=-66.64).
  const ez = cocoloEntrance.z - 0.025 // -66.545 (proud of lostWalls[1] dado at -66.511)
  const ex = cocoloEntrance.x // -39.82

  // Entrance timber-charcoal portal on level landing immediately east of Lost & Found
  b.block(ex, 1.42, ez, 2.66, 2.84, 0.09, charcoal, steel)
  b.block(ex, 1.18, ez - 0.02, 2.38, 2.26, 0.04, 0xded3c0, archPlasterMat())
  b.wall(ex, 1.18, ez - 0.046, 2.32, 2.2, pi, cocoloDoorBackdrop(2.32, 2.2))
  b.block(ex, 1.18, ez - 0.06, 2.38, 2.26, 0.024, ARCH_GLASS_COLOR, archGlass())
  // Vertical center door stiles + reservation IC/QR reader keypad
  b.block(ex, 1.18, ez - 0.072, 0.06, 2.26, 0.04, charcoal, steel)
  b.block(ex - 0.08, 1.05, ez - 0.085, 0.024, 0.44, 0.035, champagne, steel)
  b.block(ex + 0.08, 1.05, ez - 0.085, 0.024, 0.44, 0.035, champagne, steel)
  b.block(ex + 1.25, 1.22, ez - 0.06, 0.14, 0.24, 0.05, 0x1e252c, steel)
  b.block(ex + 1.25, 1.24, ez - 0.09, 0.08, 0.1, 0.012, 0x58d2ff, glow)
  // Illuminated Work PLACE COCOLO header fascia above level door
  b.block(ex, 2.64, ez - 0.04, 2.68, 0.48, 0.08, charcoal, steel)
  b.wall(ex, 2.64, ez - 0.086, 2.58, 0.42, pi, cocoloHeaderMat(2.58, 0.42))

  // Panoramic coworking showcase glazing along the sunken passage (replaces blank concrete wall)
  const wx0 = cocoloEntrance.windowX0 // -35.6
  const wx1 = cocoloEntrance.windowX1 // -29.0
  const wCx = (wx0 + wx1) / 2 // -32.3
  const wSpan = wx1 - wx0 // 6.6
  b.block(wCx, 1.18, ez, wSpan + 0.18, 2.66, 0.09, charcoal, steel)
  b.wall(wCx, 1.16, ez - 0.048, wSpan - 0.08, 2.48, pi, cocoloInteriorBackdrop(wSpan - 0.08, 2.48))
  b.block(wCx, 1.16, ez - 0.062, wSpan - 0.04, 2.52, 0.022, ARCH_GLASS_COLOR, archGlass())
  for (let i = 0; i <= 4; i++) {
    const mx = wx0 + (i / 4) * wSpan
    b.block(mx, 1.18, ez - 0.06, i === 0 || i === 4 ? 0.1 : 0.055, 2.64, 0.08, warmOak, jrPbr().architecturalWood)
  }
  b.block(wCx, 2.52, ez - 0.04, wSpan + 0.16, 0.08, 0.1, warmOak, jrPbr().architecturalWood)
  b.block(wCx, 2.44, ez - 0.075, wSpan - 0.12, 0.026, 0.04, warm, glow)

  // East sunken-corridor bronze-framed architectural sidelight for North Gate Office Tower (x∈[-28.5, -24.8])
  const ox0 = -28.5,
    ox1 = -24.8
  const oCx = (ox0 + ox1) / 2
  const oSpan = ox1 - ox0
  b.block(oCx, 1.18, ez, oSpan + 0.16, 2.66, 0.09, bronze, steel)
  b.wall(oCx, 1.16, ez - 0.048, oSpan - 0.08, 2.48, pi, officeTowerSidelightBackdrop(oSpan - 0.08, 2.48))
  b.block(oCx, 1.16, ez - 0.062, oSpan - 0.04, 2.52, 0.022, ARCH_GLASS_COLOR, archGlass())
  for (let i = 0; i <= 2; i++) {
    b.block(ox0 + (i / 2) * oSpan, 1.18, ez - 0.06, 0.08, 2.64, 0.08, bronze, steel)
  }

  // 2. North Gate Building 1F Office Tower Entrance on east face of lostWalls[1] (x=-23.55, facing +X)
  const px = officeTower1fPortal.x // -23.55
  const pz = officeTower1fPortal.z // -63.2
  const pw = officeTower1fPortal.width // 3.8
  const ph = officeTower1fPortal.height // 2.65
  // Full stone-and-bronze architectural surround spanning z∈[-66.3, -60.3]
  b.block(px + 0.03, 1.98, pz, 0.08, 3.92, 6.0, 0x3b3835, steel)
  for (const sz of [-66.12, -60.28]) {
    b.block(px + 0.08, 1.98, sz, 0.12, 3.92, 0.26, bronze, steel)
  }
  // Recessed bronze-framed glazed office tower entrance doors + backlit lobby view inside
  b.block(px + 0.06, ph / 2, pz, 0.08, ph, pw + 0.24, bronze, steel)
  b.wall(px + 0.106, ph / 2, pz, pw - 0.08, ph - 0.12, halfPi, officeTowerLobbyBackdrop(pw - 0.08, ph - 0.12))
  b.block(px + 0.12, ph / 2, pz, 0.024, ph - 0.08, pw - 0.04, ARCH_GLASS_COLOR, archGlass())
  for (const mz of [pz - pw / 2, pz - 0.92, pz, pz + 0.92, pz + pw / 2]) {
    b.block(px + 0.115, ph / 2, mz, 0.075, ph, 0.065, bronze, steel)
  }
  for (const hz of [-0.14, 0.14]) {
    b.block(px + 0.145, 1.06, pz + hz, 0.035, 0.56, 0.032, champagne, steel)
  }
  // Illuminated bronze-charcoal Office Tower header fascia (y=2.92, cleanly below y=3.58 Lost & Found directional sign)
  const officeSign = umedaFaceMaterial(
    {
      jp: 'ノースゲートビルディング オフィスタワー',
      en: 'North Gate Bldg. Office Tower (14F–27F)',
      align: 'center',
    },
    4.6,
    0.5,
    'osc',
    'North Gate Office Tower 1F entrance',
  )
  b.block(px + 0.09, 2.94, pz, 0.12, 0.54, 4.74, charcoal, steel)
  b.wall(px + 0.156, 2.94, pz, 4.6, 0.5, halfPi, officeSign)
  b.block(px + 0.11, 2.66, pz, 0.1, 0.035, pw + 0.12, warm, glow)
  // Granite entry apron threshold
  b.block(px + 0.24, 0.012, pz, 0.42, 0.014, pw + 0.3, 0x9c948c, jrPbr().flamedGranite)
}

function buildNorthHallWestFinish(b: Batch) {
  // Architectural stone paneling & directional fascia on the public north exterior
  // of West Paid Hall (fareWall x∈[-179,-172], z=-60) directly facing the 1F North Hall walkway.
  const xa = -178.6,
    xb = -172.4
  const cx = (xa + xb) / 2
  const w = xb - xa
  b.block(cx, 1.98, -60.17, w, 3.88, 0.05, creamStone, jrPbr().honedMarble)
  b.block(cx, 0.16, -60.19, w, 0.32, 0.06, charcoal, steel)
  b.block(cx, 3.74, -60.19, w, 0.38, 0.06, charcoal, steel)
  b.block(cx, 3.53, -60.2, w - 0.1, 0.032, 0.05, warm, glow)
  for (let i = 0; i <= 3; i++) {
    b.block(xa + (i / 3) * w, 1.98, -60.19, 0.05, 3.86, 0.05, champagne, steel)
  }
  const westFrieze = umedaFaceMaterial(
    {
      jp: 'JR 大阪駅 西口 · エキマルシェ大阪 UMEST',
      en: 'JR Osaka Station West Gate · UMEST',
      badges: ['JR'],
      arrow: 'right',
    },
    5.4,
    0.66,
    'jrDark',
    'North Hall West Gate architectural frieze',
  )
  b.block(cx, 2.74, -60.21, 5.56, 0.74, 0.08, charcoal, steel)
  b.wall(cx, 2.74, -60.256, 5.4, 0.66, pi, westFrieze)
}

export function northConcourseArt(scene: T.Scene) {
  const koban = new T.Group()
  koban.name = 'Osaka Station Koban'
  const corridor = new T.Group()
  corridor.name = 'JR 1F North Concourse Facilities'
  scene.add(koban, corridor)

  const kb = new Batch(koban)
  buildKoban(kb)
  kb.finish(140)

  const cb = new Batch(corridor)
  buildCocoloAndOfficeTower(cb)
  buildNorthHallWestFinish(cb)
  cb.finish(135)

  return (p: Pos) => {
    koban.visible = p.y >= -1 && p.y <= 18 && Math.hypot(p.x + 26.2, p.z + 110.8) < 165
    corridor.visible = p.y >= -5 && p.y <= 10 && p.x > -225 && p.x < 25 && p.z > -95 && p.z < -35
  }
}
