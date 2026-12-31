import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import {
  KITTE_RED_POSTBOX,
  PLATFORM_KIOSKS,
  STATION_CLOCKS,
  VENDING_MACHINES,
  WAITING_ROOMS,
  WAYFINDING_TOTEMS,
  platformBenches,
} from './platformAmenitiesLayout.ts'

function signMat(w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, doubleSide = false) {
  const map = canvas(w, h, (c) => draw(c, w, h))
  return new T.MeshBasicMaterial({ map, toneMapped: false, side: doubleSide ? T.DoubleSide : T.FrontSide })
}

function addSignPlane(
  parent: T.Group,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rotY = 0,
) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat)
  mesh.position.set(x, y, z)
  mesh.rotation.y = rotY
  parent.add(mesh)
}

function drawClockFace(c: CanvasRenderingContext2D, W: number, H: number) {
  // Authentic Japanese station backlit dark-bezel synchronized clock at 18:18 evening rush!
  c.fillStyle = '#181d24'
  c.fillRect(0, 0, W, H)
  const cx = W * 0.5
  const cy = H * 0.5
  const r = Math.min(W, H) * 0.44
  c.fillStyle = '#fbfaf4'
  c.beginPath()
  c.arc(cx, cy, r, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = '#242a34'
  c.lineWidth = 8
  c.stroke()
  // 12 crisp hour ticks
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const inner = i % 3 === 0 ? r * 0.72 : r * 0.8
    c.strokeStyle = '#181c22'
    c.lineWidth = i % 3 === 0 ? 7 : 4
    c.beginPath()
    c.moveTo(cx + Math.sin(a) * inner, cy - Math.cos(a) * inner)
    c.lineTo(cx + Math.sin(a) * (r * 0.92), cy - Math.cos(a) * (r * 0.92))
    c.stroke()
  }
  // Hour hand (18:18 -> 6.3 hr) & Minute hand (18 min) + crimson second hand
  const hrA = ((6 + 18 / 60) * Math.PI) / 6
  const minA = (18 * Math.PI) / 30
  c.strokeStyle = '#14181f'
  c.lineCap = 'round'
  c.lineWidth = 10
  c.beginPath()
  c.moveTo(cx, cy)
  c.lineTo(cx + Math.sin(hrA) * (r * 0.52), cy - Math.cos(hrA) * (r * 0.52))
  c.stroke()
  c.lineWidth = 7
  c.beginPath()
  c.moveTo(cx, cy)
  c.lineTo(cx + Math.sin(minA) * (r * 0.76), cy - Math.cos(minA) * (r * 0.76))
  c.stroke()
  c.fillStyle = '#cc222a'
  c.beginPath()
  c.arc(cx, cy, 8, 0, Math.PI * 2)
  c.fill()
}

// Render all Phase 9 elevated platform amenities & iconic 1F plaza street furniture.
export function platformAmenitiesArt(scene: T.Scene): (pos: Pos) => void {
  const elevGroup = new T.Group()
  elevGroup.name = 'tokyo-platform-amenities'
  const plazaGroup = new T.Group()
  plazaGroup.name = 'tokyo-plaza-furniture'
  const clocks1fGroup = new T.Group()
  clocks1fGroup.name = 'tokyo-1f-clocks'
  scene.add(elevGroup, plazaGroup, clocks1fGroup)

  const bElev = new Batch(elevGroup)
  const bPlaza = new Batch(plazaGroup)
  const bClk1f = new Batch(clocks1fGroup)

  // Shared crisp canvas sign materials (zero extra textures per instance!)
  const waitingEastMat = signMat(512, 128, (c, W, H) => {
    c.fillStyle = '#14382c'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#00a268'
    c.fillRect(0, 0, W, 14)
    label(c, '待合室   Waiting Room', W * 0.5, H * 0.56, 46, '#ffffff', 800, 'center', W * 0.9)
    label(c, '空調完備・全席禁煙  Air-Conditioned · Non-Smoking', W * 0.5, H * 0.86, 20, '#bce8d6', 620, 'center', W * 0.9)
  })
  const waitingCentralMat = signMat(512, 128, (c, W, H) => {
    c.fillStyle = '#142a46'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#f36c21'
    c.fillRect(0, 0, W, 14)
    label(c, '待合室   Waiting Room', W * 0.5, H * 0.56, 46, '#ffffff', 800, 'center', W * 0.9)
    label(c, '東海道新幹線・全席禁煙  Tokaido Shinkansen Lounge', W * 0.5, H * 0.86, 20, '#cfe3ff', 620, 'center', W * 0.9)
  })
  const delicaMat = signMat(512, 160, (c, W, H) => {
    c.fillStyle = '#162844'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#f36c21'
    c.fillRect(0, 0, W, 16)
    label(c, 'DELICA STATION', W * 0.5, H * 0.48, 48, '#ffffff', 850, 'center', W * 0.9)
    label(c, '駅弁・コーヒー・お土産  Ekiben & Coffee', W * 0.5, H * 0.82, 24, '#ffd9a8', 680, 'center', W * 0.9)
  })
  const newdaysMat = signMat(512, 160, (c, W, H) => {
    c.fillStyle = '#008c45'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#b6e246'
    c.fillRect(0, H - 14, W, 14)
    label(c, 'NewDays KIOSK', W * 0.5, H * 0.46, 52, '#ffffff', 860, 'center', W * 0.9)
    label(c, 'おにぎり・飲料・Suica利用可  Snacks & Drinks', W * 0.5, H * 0.8, 22, '#e8fce8', 680, 'center', W * 0.9)
  })
  const bentoDisplayMat = signMat(512, 256, (c, W, H) => {
    c.fillStyle = '#241e18'
    c.fillRect(0, 0, W, H)
    // 3 illuminated showcase shelves with colorful bento boxes & beverage bottles
    for (let row = 0; row < 3; row++) {
      const sy = 22 + row * 78
      c.fillStyle = '#fff0d4'
      c.fillRect(14, sy, W - 28, 62)
      const cols = ['#d1452c', '#2b7d4e', '#e8a62a', '#2c66a8', '#c8506e', '#6a8e36']
      for (let col = 0; col < 6; col++) {
        c.fillStyle = cols[(row * 2 + col) % cols.length]
        c.fillRect(24 + col * 78, sy + 14, 62, 42)
        c.fillStyle = '#fdf8ef'
        c.fillRect(30 + col * 78, sy + 20, 50, 14)
      }
    }
  })
  const acureMat = signMat(256, 384, (c, W, H) => {
    c.fillStyle = '#edf3f8'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#0096d6'
    c.fillRect(0, 0, W, 56)
    label(c, 'acure', W * 0.5, 34, 34, '#ffffff', 860, 'center', 210)
    // Glowing beverage rows (HOT red band + COLD blue band)
    const rows = [
      { y: 74, band: '#1282d8', cols: ['#2488d8', '#60b848', '#d4e8f8', '#f2c230', '#42a460'] },
      { y: 158, band: '#1282d8', cols: ['#c83228', '#3c8c30', '#e6a828', '#2264a8', '#e6e8ec'] },
      { y: 242, band: '#d63228', cols: ['#7a4824', '#c46422', '#422818', '#b88232', '#9c2824'] },
    ]
    for (const r of rows) {
      c.fillStyle = '#ffffff'
      c.fillRect(14, r.y, W - 28, 66)
      for (let i = 0; i < r.cols.length; i++) {
        c.fillStyle = r.cols[i]
        c.fillRect(22 + i * 44, r.y + 10, 32, 42)
      }
      c.fillStyle = r.band
      c.fillRect(14, r.y + 58, W - 28, 8)
    }
    // Suica IC reader pad & dispense slot
    c.fillStyle = '#1b222c'
    c.fillRect(18, 326, 128, 42)
    c.fillStyle = '#00b458'
    c.fillRect(160, 326, 78, 42)
    label(c, 'Suica', 199, 352, 22, '#ffffff', 820, 'center', 68)
  })
  const greenCarMat = signMat(256, 384, (c, W, H) => {
    c.fillStyle = '#163829'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#00a859'
    c.fillRect(0, 0, W, 64)
    label(c, 'Suica グリーン券', W * 0.5, 38, 28, '#ffffff', 840, 'center', 230)
    // Bright backlit ticket touchscreen
    c.fillStyle = '#d8f6e8'
    c.fillRect(24, 84, W - 48, 138)
    c.fillStyle = '#008c45'
    c.fillRect(36, 98, W - 72, 34)
    label(c, 'グリーン券購入', W * 0.5, 120, 20, '#ffffff', 760, 'center', 176)
    c.fillStyle = '#2072b8'
    c.fillRect(36, 144, 84, 62)
    c.fillStyle = '#e88218'
    c.fillRect(136, 144, 84, 62)
    label(c, '横浜・熱海', 78, 178, 15, '#ffffff', 740, 'center', 76)
    label(c, '大宮・宇都宮', 178, 178, 15, '#ffffff', 740, 'center', 76)
    // IC card touch pad
    c.fillStyle = '#20262e'
    c.fillRect(28, 244, W - 56, 114)
    c.fillStyle = '#00c46c'
    c.fillRect(54, 266, W - 108, 68)
    label(c, 'IC タッチ', W * 0.5, 306, 26, '#ffffff', 840, 'center', 132)
  })
  const clockMat = signMat(256, 256, drawClockFace)
  const postCrestMat = signMat(128, 128, (c, W, H) => {
    c.fillStyle = '#c82022'
    c.fillRect(0, 0, W, H)
    label(c, '〒', W * 0.5, H * 0.48, 62, '#fff5d6', 860, 'center', 100)
    label(c, 'POST', W * 0.5, H * 0.84, 22, '#fff5d6', 780, 'center', 100)
  })

  // ===========================================================================
  // 1. 7 CLIMATE-CONTROLLED GLAZED PLATFORM WAITING ROOMS (待合室)
  // ===========================================================================
  for (const room of WAITING_ROOMS) {
    const x0 = room.x - room.w / 2
    const x1 = room.x + room.w / 2
    const z0 = room.z - room.d / 2
    const z1 = room.z + room.d / 2
    const y = room.y
    const h = room.h
    const frameCol = room.jrCentral ? 0x2a3646 : 0x2a3834
    const accentCol = room.jrCentral ? 0xf36c21 : 0x008c45

    // Slim recessed warm-oak waiting room floor runner (purely visual trim at y + 0.015)
    bElev.block(room.x, y + 0.015, room.z, room.w - 0.16, 0.03, room.d - 0.16, 0xd8d4ca, solid)

    // Roof soffit deck (strictly at y + h, leaving 2.85 m+ clear headroom inside!)
    bElev.block(room.x, y + h - 0.08, room.z, room.w + 0.24, 0.16, room.d + 0.24, frameCol, steel)
    bElev.block(room.x, y + h - 0.17, room.z, room.w - 0.2, 0.04, room.d - 0.2, 0xf2efe8, solid)
    // Warm interior ceiling LED linear cove strips
    bElev.block(room.x, y + h - 0.2, room.z, 0.52, 0.03, room.d - 1.4, 0xfff2d2, glow)
    // Brand fascia accent band along E/W eaves
    for (const sx of [-1, 1]) {
      bElev.block(room.x + sx * (room.w / 2 + 0.1), y + h - 0.08, room.z, 0.04, 0.1, room.d + 0.22, accentCol, steel)
    }

    // North & South full-height glazed end panels with dark aluminum mullions + backlit end fascia signs!
    const headerMat = room.jrCentral ? waitingCentralMat : waitingEastMat
    for (const sz of [-1, 1] as const) {
      const ez = sz < 0 ? z0 + 0.11 : z1 - 0.11
      bElev.block(room.x, y + 0.24, ez, room.w, 0.48, 0.16, frameCol, steel)
      bElev.block(room.x, y + 1.65, ez, room.w - 0.24, 2.28, 0.06, 0xcce4f6, glass)
      bElev.block(room.x, y + h - 0.2, ez, room.w, 0.22, 0.16, frameCol, steel)
      for (const sx of [-1, 1]) {
        bElev.block(room.x + sx * (room.w / 2 - 0.08), y + h / 2, ez, 0.16, h, 0.16, frameCol, steel)
      }
      addSignPlane(elevGroup, headerMat, room.x, y + h - 0.08, room.z + sz * (room.d / 2 + 0.13), 2.15, 0.46, sz > 0 ? 0 : Math.PI)
    }

    // East & West glazed side walls flanking the open 2.8 m central automatic sliding doors
    const segD = room.d / 2 - room.doorHalfD
    for (const sx of [-1, 1]) {
      const wx = room.x + sx * (room.w / 2 - 0.09)
      for (const sz of [-1, 1]) {
        const segZ = room.z + sz * (room.doorHalfD + segD / 2)
        bElev.block(wx, y + 0.24, segZ, 0.16, 0.48, segD, frameCol, steel)
        bElev.block(wx, y + 1.65, segZ, 0.06, 2.28, segD - 0.2, 0xcce4f6, glass)
        bElev.block(wx, y + h - 0.2, segZ, 0.16, 0.22, segD, frameCol, steel)
        // Doorframe upright post at doorway jamb
        const jambZ = room.z + sz * (room.doorHalfD + 0.08)
        bElev.block(wx, y + h / 2, jambZ, 0.18, h, 0.16, frameCol, steel)
      }
      // Transom lintel bar cleanly above the 2.65 m tall open automatic sliding doorway
      bElev.block(wx, y + h - 0.22, room.z, 0.18, 0.24, room.doorHalfD * 2, frameCol, steel)
      // Backlit "待合室 Waiting Room" header sign over BOTH East & West doorways!
      addSignPlane(elevGroup, headerMat, room.x + sx * (room.w / 2 + 0.13), y + h - 0.08, room.z, 2.1, 0.46, sx > 0 ? Math.PI / 2 : -Math.PI / 2)
    }
  }

  // ===========================================================================
  // 2. PLATFORM BENCHES (Waiting Room Interior Oak Benches + Open Viewing Benches)
  // ===========================================================================
  for (const bench of platformBenches) {
    const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
    const w = alongX ? bench.halfLen * 2 : 0.56
    const d = alongX ? 0.56 : bench.halfLen * 2
    bElev.block(bench.x, bench.y + 0.44, bench.z, w, 0.08, d, 0xb88652, solid)
    for (const off of [-bench.halfLen * 0.65, bench.halfLen * 0.65]) {
      const lx = alongX ? bench.x + off : bench.x
      const lz = alongX ? bench.z : bench.z + off
      bElev.block(lx, bench.y + 0.2, lz, alongX ? 0.1 : 0.42, 0.4, alongX ? 0.42 : 0.1, 0x323942, steel)
    }
  }

  // ===========================================================================
  // 3. SHINKANSEN DELICA STATION & CONVENTIONAL NewDays PLATFORM KIOSKS
  // ===========================================================================
  for (const k of PLATFORM_KIOSKS) {
    const isDelica = k.kind === 'delica'
    const baseCol = isDelica ? 0x1c2b42 : 0x0b6b38
    const trimCol = isDelica ? 0xf36c21 : 0xb2df44
    // Main glazed & paneled kiosk cabinet
    bElev.block(k.x, k.y + 0.48, k.z, k.w, 0.96, k.d, baseCol, solid)
    bElev.block(k.x, k.y + 1.62, k.z, k.w - 0.16, 1.32, k.d - 0.16, 0x262d36, solid)
    // Illuminated canopy fascia + bright underside task light
    bElev.block(k.x, k.y + k.h - 0.28, k.z, k.w + 0.26, 0.56, k.d + 0.24, baseCol, steel)
    bElev.block(k.x, k.y + k.h - 0.04, k.z, k.w + 0.3, 0.08, k.d + 0.28, trimCol, steel)
    bElev.block(k.x, k.y + k.h - 0.57, k.z, k.w + 0.14, 0.03, k.d + 0.14, 0xfff3d4, glow)

    const fasciaMat = isDelica ? delicaMat : newdaysMat
    for (const sx of [-1, 1]) {
      // Illuminated storefront bento/drink showcase along both track-facing sides
      addSignPlane(elevGroup, bentoDisplayMat, k.x + sx * (k.w / 2 - 0.07), k.y + 1.62, k.z, k.d - 0.45, 1.24, sx > 0 ? Math.PI / 2 : -Math.PI / 2)
      // Brand canopy header
      addSignPlane(elevGroup, fasciaMat, k.x + sx * (k.w / 2 + 0.14), k.y + k.h - 0.28, k.z, k.d * 0.72, 0.48, sx > 0 ? Math.PI / 2 : -Math.PI / 2)
    }
    for (const sz of [-1, 1]) {
      addSignPlane(elevGroup, fasciaMat, k.x, k.y + k.h - 0.28, k.z + sz * (k.d / 2 + 0.13), k.w * 0.88, 0.48, sz > 0 ? 0 : Math.PI)
    }
  }

  // ===========================================================================
  // 4. JR EAST acure SMART VENDING MACHINES & SUICA GREEN CAR MACHINES
  // ===========================================================================
  for (const v of VENDING_MACHINES) {
    const isGreen = v.kind === 'green-car'
    const bodyCol = isGreen ? 0x164430 : 0xdde4ec
    const roofCol = isGreen ? 0x00a859 : 0x0088cc
    bElev.block(v.x, v.y + v.h / 2, v.z, v.w, v.h, v.d, bodyCol, steel)
    bElev.block(v.x, v.y + v.h + 0.04, v.z, v.w + 0.08, 0.08, v.d + 0.08, roofCol, steel)
    const faceMat = isGreen ? greenCarMat : acureMat
    for (const sz of [-1, 1]) {
      addSignPlane(elevGroup, faceMat, v.x, v.y + v.h * 0.52, v.z + sz * (v.d / 2 + 0.012), v.w - 0.12, v.h - 0.18, sz > 0 ? 0 : Math.PI)
    }
  }

  // ===========================================================================
  // 5. SYNCHRONIZED SUSPENDED TOKYO STATION CLOCKS (1F Central + 10 Platforms)
  // ===========================================================================
  for (const clk of STATION_CLOCKS) {
    const is1F = clk.y < 5
    const b = is1F ? bClk1f : bElev
    const parent = is1F ? clocks1fGroup : elevGroup
    const radius = 0.36
    // Matte-dark cylindrical/octagonal double-sided clock housing + ceiling suspension stem
    b.block(clk.x, clk.y, clk.z, 0.78, 0.78, 0.22, 0x1e242c, steel, clk.rot)
    b.pipe(clk.x, clk.y + 0.39, clk.z, clk.x, clk.ceilingY, clk.z, 0.036, 0x454d58, steel)
    const u = Math.sin(clk.rot)
    const v = Math.cos(clk.rot)
    const off = 0.12
    addSignPlane(parent, clockMat, clk.x + u * off, clk.y, clk.z + v * off, radius * 2, radius * 2, clk.rot)
    addSignPlane(parent, clockMat, clk.x - u * off, clk.y, clk.z - v * off, radius * 2, radius * 2, clk.rot + Math.PI)
  }

  // ===========================================================================
  // 6. ICONIC 1F PLAZA STREET FURNITURE (1931 KITTE Red Postbox + 4 Wayfinding Totems)
  // ===========================================================================
  const pb = KITTE_RED_POSTBOX
  // Granite base plinth
  bPlaza.block(pb.x, 0.09, pb.z, 0.68, 0.18, 0.68, 0x5c6066, solid)
  // Classic Japanese cast-iron vermilion cylindrical postbox body & domed rain cap!
  bPlaza.pipe(pb.x, 0.18, pb.z, pb.x, 1.32, pb.z, 0.23, 0xc82022, steel)
  bPlaza.dot(pb.x, 1.34, pb.z, 0.56, 0.26, 0.56, 0xc82022, steel)
  bPlaza.block(pb.x + 0.23, 1.06, pb.z, 0.08, 0.08, 0.24, 0x1a1e24, steel)
  bPlaza.block(pb.x - 0.23, 1.06, pb.z, 0.08, 0.08, 0.24, 0x1a1e24, steel)
  addSignPlane(plazaGroup, postCrestMat, pb.x + 0.245, 0.84, pb.z, 0.24, 0.24, Math.PI / 2)
  addSignPlane(plazaGroup, postCrestMat, pb.x - 0.245, 0.84, pb.z, 0.24, 0.24, -Math.PI / 2)

  // 4 Illuminated Tokyo Station City Wayfinding Monoliths (Marunouchi, Yaesu & Wadakura!)
  for (const t of WAYFINDING_TOTEMS) {
    const totemMat = signMat(384, 512, (c, W, H) => {
      c.fillStyle = '#181e28'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#d4a348'
      c.fillRect(0, 0, W, 18)
      label(c, t.titleJp, W * 0.5, 58, 28, '#ffffff', 820, 'center', W * 0.9)
      label(c, t.titleEn, W * 0.5, 92, 18, '#c8d6e8', 660, 'center', W * 0.9)
      // Stylized illuminated architectural station map graphic
      c.fillStyle = '#202b3c'
      c.fillRect(24, 118, W - 48, 260)
      // Marunouchi red-brick station bar
      c.fillStyle = '#b4483a'
      c.fillRect(162, 146, 48, 204)
      // Shinkansen blue tracks + Gyoko-dori axis + Imperial Moat water
      c.fillStyle = '#2474c8'
      c.fillRect(216, 152, 46, 192)
      c.fillStyle = '#d4a348'
      c.fillRect(42, 236, 120, 22)
      c.fillStyle = '#28648e'
      c.fillRect(28, 134, 24, 228)
      // "You are here" glowing crimson pin
      c.fillStyle = '#ff3b3b'
      c.beginPath()
      c.arc(140, 247, 12, 0, Math.PI * 2)
      c.fill()
      label(c, '現在地  You are here', W * 0.5, 418, 22, '#ffd878', 780, 'center', W * 0.88)
      label(c, '東京駅・丸の内・八重洲・皇居外苑', W * 0.5, 460, 18, '#a8b8cc', 620, 'center', W * 0.88)
    })
    const alongZ = Math.abs(Math.sin(t.yaw)) > 0.5
    // Dark bronze architectural monolith cabinet + warm edge light bar
    bPlaza.block(t.x, 1.14, t.z, alongZ ? 0.24 : 0.96, 2.28, alongZ ? 0.96 : 0.24, 0x262930, steel)
    bPlaza.block(t.x, 2.24, t.z, alongZ ? 0.28 : 1.0, 0.08, alongZ ? 1.0 : 0.28, 0xd4a348, steel)
    const u = Math.sin(t.yaw)
    const v = Math.cos(t.yaw)
    addSignPlane(plazaGroup, totemMat, t.x + u * 0.13, 1.24, t.z + v * 0.13, 0.86, 1.62, t.yaw)
    addSignPlane(plazaGroup, totemMat, t.x - u * 0.13, 1.24, t.z - v * 0.13, 0.86, 1.62, t.yaw + Math.PI)
  }

  bElev.finish()
  bPlaza.finish()
  bClk1f.finish()

  for (const g of [elevGroup, plazaGroup, clocks1fGroup]) {
    g.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = false
    })
  }

  return (p: Pos) => {
    elevGroup.visible = p.y > 1.5
    plazaGroup.visible = p.y >= -1.5 && p.y <= 30
    clocks1fGroup.visible = p.y > -4 && p.y < 5.5 && p.x > -10 && p.x < 190
  }
}
