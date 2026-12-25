import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, steelGray, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { CONCOURSE_ZONES, concourseObstacles, type ConcourseBlock } from './concourseLayout.ts'

// --- Single-draw-call UV Atlas builder for all GRANSTA & Landmark bespoke graphics ---
class GranstaAtlas {
  private pos: number[] = []
  private norm: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  private W: number
  private H: number

  constructor(width: number, height: number) {
    this.W = width
    this.H = height
  }

  addWall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rot: number,
    px: number,
    py: number,
    pw: number,
    ph: number,
  ) {
    const base = this.pos.length / 3
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    const hw = w * 0.5
    const hh = h * 0.5
    const u0 = (px + 0.5) / this.W
    const u1 = (px + pw - 0.5) / this.W
    const v1 = 1 - (py + 0.5) / this.H
    const v0 = 1 - (py + ph - 0.5) / this.H
    const pts: readonly [number, number, number, number][] = [
      [-hw, -hh, u0, v0],
      [hw, -hh, u1, v0],
      [hw, hh, u1, v1],
      [-hw, hh, u0, v1],
    ]
    for (const [lx, ly, u, v] of pts) {
      this.pos.push(x + lx * c, y + ly, z - lx * s)
      this.norm.push(s, 0, c)
      this.uv.push(u, v)
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  addFloor(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    px: number,
    py: number,
    pw: number,
    ph: number,
  ) {
    const base = this.pos.length / 3
    const hw = w * 0.5
    const hd = d * 0.5
    const u0 = (px + 0.5) / this.W
    const u1 = (px + pw - 0.5) / this.W
    const v1 = 1 - (py + 0.5) / this.H
    const v0 = 1 - (py + ph - 0.5) / this.H
    const pts: readonly [number, number, number, number][] = [
      [-hw, hd, u0, v0],
      [hw, hd, u1, v0],
      [hw, -hd, u1, v1],
      [-hw, -hd, u0, v1],
    ]
    for (const [lx, lz, u, v] of pts) {
      this.pos.push(x + lx, y, z + lz)
      this.norm.push(0, 1, 0)
      this.uv.push(u, v)
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  build(map: T.CanvasTexture, name: string) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.idx)
    geo.computeBoundingSphere()
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    return mesh
  }
}

function buildGranstaTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#241c18'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 240] Iconic Ekibenya Matsuri fascia (`駅弁屋 祭`)
    {
      const g = c.createLinearGradient(0, 0, 0, 240)
      g.addColorStop(0, '#1c1816')
      g.addColorStop(0.5, '#2b241f')
      g.addColorStop(1, '#1a1613')
      c.fillStyle = g
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#d4a246'
      c.fillRect(0, 0, 1024, 10)
      c.fillRect(0, 230, 1024, 10)
      // Yellow entrance/exit noren accents like real Ekibenya Matsuri photo
      c.fillStyle = '#e8c448'
      c.fillRect(28, 56, 118, 128)
      c.fillRect(878, 56, 118, 128)
      label(c, '入口', 87, 120, 44, '#241a10', 800, 'center')
      label(c, '出口', 937, 120, 44, '#241a10', 800, 'center')
      label(c, '駅 弁 屋  祭', 512, 98, 92, '#fffdf6', 900, 'center', 680)
      label(c, 'EKIBEN-YA MATSURI  ·  JAPAN RAILWAY BENTO MARKET', 512, 186, 26, '#f6d48a', 650, 'center', 690)
    }

    // 2. [1024, 0, 1024, 240] GRANSTA TOKYO flagship brand fascia
    {
      const x = 1024
      c.fillStyle = '#251a14'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#f2d399'
      c.fillRect(x, 224, 1024, 10)
      // Iconic Gransta multi-bar light emblem
      const bars = [
        [0, 36, '#6be0d8'],
        [18, 64, '#ffd978'],
        [36, 92, '#ff8e78'],
        [54, 104, '#ffffff'],
        [72, 82, '#86e2a0'],
        [90, 52, '#76c8f5'],
      ] as const
      for (const [dx, bh, col] of bars) {
        c.fillStyle = col
        c.beginPath()
        c.roundRect(x + 92 + dx, 116 - bh * 0.5, 10, bh, 5)
        c.fill()
      }
      label(c, 'GRANSTA TOKYO', x + 232, 96, 74, '#fffaf0', 800, 'left', 740)
      label(c, 'グランスタ東京  ·  TOKYO SWEETS / DELI / SOUVENIRS', x + 236, 174, 28, '#e8cfa4', 600, 'left', 740)
    }

    // 3. [0, 260, 1024, 460] Warm illuminated Bento & Deli showcase window graphic
    {
      const y = 260
      const g = c.createLinearGradient(0, y, 0, y + 460)
      g.addColorStop(0, '#5a3a22')
      g.addColorStop(0.35, '#8c5d36')
      g.addColorStop(0.7, '#d8aa6e')
      g.addColorStop(1, '#3d2818')
      c.fillStyle = g
      c.fillRect(0, y, 1024, 460)
      // Glowing Japanese paper lanterns along top interior
      for (let i = 0; i < 6; i++) {
        const lx = 96 + i * 166
        const lg = c.createRadialGradient(lx, y + 86, 6, lx, y + 86, 56)
        lg.addColorStop(0, '#fffdf2')
        lg.addColorStop(0.55, '#ffe092')
        lg.addColorStop(1, '#ff9d3b00')
        c.fillStyle = lg
        c.fillRect(lx - 60, y + 24, 120, 124)
        c.fillStyle = '#fff5d8'
        c.beginPath()
        c.ellipse(lx, y + 86, 30, 36, 0, 0, Math.PI * 2)
        c.fill()
      }
      // Wooden shelves & colorful bento box display rows
      for (const sy of [y + 220, y + 340]) {
        c.fillStyle = '#5c3c22'
        c.fillRect(24, sy, 976, 18)
        const palette = ['#d84232', '#f2c14e', '#2d6e4e', '#e87a38', '#f5ede0', '#8c2b32']
        for (let k = 0; k < 12; k++) {
          c.fillStyle = palette[(k + sy) % palette.length]
          c.fillRect(42 + k * 78, sy - 62, 64, 58)
          c.fillStyle = '#fff8eb'
          c.fillRect(50 + k * 78, sy - 44, 48, 22)
        }
      }
    }

    // 4. [1024, 260, 1024, 460] Warm Patisserie & Tokyo Sweets showcase graphic
    {
      const x = 1024
      const y = 260
      const g = c.createLinearGradient(x, y, x, y + 460)
      g.addColorStop(0, '#3e2d24')
      g.addColorStop(0.28, '#f6e7cf')
      g.addColorStop(0.8, '#e8cfa6')
      g.addColorStop(1, '#543c2c')
      c.fillStyle = g
      c.fillRect(x, y, 1024, 460)
      // Warm pendant light washes
      for (let i = 0; i < 5; i++) {
        const lx = x + 112 + i * 200
        const lg = c.createRadialGradient(lx, y + 84, 8, lx, y + 84, 86)
        lg.addColorStop(0, '#fffef5')
        lg.addColorStop(0.5, '#ffe8b2aa')
        lg.addColorStop(1, '#ffe8b200')
        c.fillStyle = lg
        c.fillRect(lx - 90, y, 180, 180)
      }
      // Illuminated pastry & gift box display shelves
      for (const sy of [y + 215, y + 325, y + 415]) {
        c.fillStyle = '#fff9ee'
        c.fillRect(x + 32, sy, 960, 12)
        const treats = ['#f2b880', '#e57c88', '#fff4dc', '#8c5338', '#d99a4e', '#f5d27a']
        for (let k = 0; k < 14; k++) {
          c.fillStyle = treats[(k * 3 + sy) % treats.length]
          c.beginPath()
          c.roundRect(x + 48 + k * 66, sy - 50, 50, 46, 8)
          c.fill()
        }
      }
    }

    // 5. [0, 740, 680, 580] Signature Gransta Emerald Glass-Brick & Heritage Red-Brick Feature Wall
    {
      const x = 0
      const y = 740
      const g = c.createLinearGradient(x, y, x, y + 580)
      g.addColorStop(0, '#2c6848')
      g.addColorStop(0.5, '#72c896')
      g.addColorStop(1, '#c8f2d8')
      c.fillStyle = g
      c.fillRect(x, y, 680, 580)
      // Luminous crystalline glass brick pattern + heritage dark red-brick courses descending from top
      for (let r = 0; r < 18; r++) {
        for (let col = 0; col < 10; col++) {
          const bx = x + col * 68 + (r % 2) * 34 - 16
          const by = y + r * 32
          const hash = ((r * 37 + col * 73) % 100) / 100
          if (r < 8 && hash < 0.72 - r * 0.08) {
            c.fillStyle = '#6c2b22'
            c.fillRect(bx + 2, by + 2, 62, 26)
          } else {
            c.fillStyle = hash > 0.5 ? '#d8ffea55' : '#1b5e3c44'
            c.fillRect(bx + 2, by + 2, 62, 26)
          }
        }
      }
    }

    // 6. [700, 740, 1348, 280] Square Zero Banner (`SQUARE ZERO · スクエア ゼロ`)
    {
      const x = 700
      const y = 740
      c.fillStyle = '#1b1d22'
      c.fillRect(x, y, 1348, 280)
      c.fillStyle = '#d9a452'
      c.fillRect(x, y, 1348, 12)
      c.fillRect(x, y + 268, 1348, 12)
      // Geometric "0" ring emblem
      c.strokeStyle = '#ffd98a'
      c.lineWidth = 14
      c.beginPath()
      c.arc(x + 148, y + 140, 74, 0, Math.PI * 2)
      c.stroke()
      label(c, '0', x + 148, y + 142, 82, '#ffffff', 800, 'center')
      label(c, 'SQUARE ZERO   スクエア ゼロ', x + 268, y + 108, 72, '#ffffff', 800, 'left', 1020)
      label(c, 'GRANSTA TOKYO B1F  ·  EVENT & MEETING COURT', x + 270, y + 196, 36, '#e6cc9a', 600, 'left', 1020)
    }

    // 7. [700, 1040, 660, 280] Silver Bell Plaza Plaque (`銀の鈴広場`)
    {
      const x = 700
      const y = 1040
      c.fillStyle = '#1b222c'
      c.fillRect(x, y, 660, 280)
      c.strokeStyle = '#c8d4e0'
      c.lineWidth = 8
      c.strokeRect(x + 14, y + 14, 632, 252)
      label(c, '銀の鈴広場', x + 330, y + 104, 72, '#f4f8fc', 800, 'center', 580)
      label(c, 'SILVER BELL PLAZA', x + 330, y + 188, 36, '#b8cce0', 700, 'center', 580)
      label(c, 'TOKYO STATION B1F MEETING POINT', x + 330, y + 236, 22, '#ffd68a', 600, 'center', 580)
    }

    // 8. [1380, 1040, 668, 280] Wheel Plaza Plaque (`C62-15 動輪の広場`)
    {
      const x = 1380
      const y = 1040
      c.fillStyle = '#201b17'
      c.fillRect(x, y, 668, 280)
      c.strokeStyle = '#d4a95e'
      c.lineWidth = 8
      c.strokeRect(x + 14, y + 14, 640, 252)
      label(c, '動輪の広場', x + 334, y + 92, 68, '#ffe6b0', 800, 'center', 580)
      label(c, 'WHEEL PLAZA · JNR C62-15', x + 334, y + 174, 34, '#e6d8be', 700, 'center', 580)
      label(c, 'STEAM LOCOMOTIVE DRIVING WHEELS MONUMENT', x + 334, y + 228, 22, '#c8b28e', 600, 'center', 600)
    }

    // 9. [0, 1360, 1024, 280] Tokaido Shinkansen Waiting Lounge Header
    {
      const x = 0
      const y = 1360
      c.fillStyle = '#f4f7fa'
      c.fillRect(x, y, 1024, 280)
      c.fillStyle = '#0066cc'
      c.fillRect(x, y, 1024, 38)
      c.fillStyle = '#ff6b00'
      c.fillRect(x, y + 38, 1024, 14)
      label(c, '東海道新幹線  待合室', x + 512, y + 134, 68, '#142336', 800, 'center', 940)
      label(c, 'TOKAIDO SHINKANSEN WAITING LOUNGE', x + 512, y + 218, 36, '#0055aa', 700, 'center', 940)
    }

    // 10. [1040, 1360, 640, 640] Square Zero Floor Medallion
    {
      const cx = 1360
      const cy = 1680
      c.fillStyle = '#2c2926'
      c.fillRect(1040, 1360, 640, 640)
      c.fillStyle = '#d8d0c2'
      c.beginPath()
      c.arc(cx, cy, 304, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#9c7b48'
      c.lineWidth = 14
      c.beginPath()
      c.arc(cx, cy, 276, 0, Math.PI * 2)
      c.stroke()
      c.strokeStyle = '#5c4e3e'
      c.lineWidth = 5
      c.beginPath()
      c.arc(cx, cy, 214, 0, Math.PI * 2)
      c.stroke()
      label(c, 'SQUARE', cx, cy - 52, 62, '#3d3328', 800, 'center')
      label(c, 'ZERO', cx, cy + 28, 86, '#8a6228', 900, 'center')
      label(c, 'TOKYO STATION B1F', cx, cy + 114, 28, '#544a40', 700, 'center')
    }
  })
}

// --- Dress GRANSTA TOKYO 1F & B1F retail blocks STRICTLY INSIDE each obstacle footprint ---
function buildGranstaBlocks(b: Batch, atlas: GranstaAtlas) {
  const bronze = 0x3b302a
  const darkWood = 0x523928
  const cedar = 0x9b6b43
  const creamStone = 0xe4dccd

  for (const blk of concourseObstacles) {
    if (blk.kind === 'shinkansen-wall') continue // owned by gatesArt.ts
    const w = blk.x1 - blk.x0
    const d = blk.z1 - blk.z0
    const cx = (blk.x0 + blk.x1) * 0.5
    const cz = (blk.z0 + blk.z1) * 0.5
    const h = blk.height ?? (blk.y < 0 ? 3.8 : 4.2)

    if (blk.kind === 'lounge') {
      buildShinkansenLounge(b, atlas, blk, cx, cz, w, d, h)
      continue
    }

    const isEkiben = blk.id === 'gransta1fEkibenya'
    const isSweets = blk.id === 'gransta1fSweetsNorth' || blk.id === 'granstaB1NorthFarEast'
    const skipSouthFace = blk.id === 'granstaB1NorthWest' // South face carries 338" LED Vision in concourseArt.ts

    // Recessed solid architectural interior core (0.34 m inside every face so showcases sit strictly inside footprint)
    const inset = 0.34
    b.block(cx, blk.y + h * 0.5, cz, w - inset * 2, h - 0.04, d - inset * 2, darkWood, solid)
    // Top roof cap & dark bronze upper fascia band wrapping full footprint (strictly inside -0.02 m)
    b.block(cx, blk.y + h - 0.38, cz, w - 0.04, 0.74, d - 0.04, bronze, steel)
    // Recessed warm LED cove strip along upper fascia soffit
    b.block(cx, blk.y + h - 0.78, cz, w - 0.08, 0.05, d - 0.08, 0xffe3a8, glow)
    // Dark granite base plinth
    b.block(cx, blk.y + 0.14, cz, w - 0.04, 0.28, d - 0.04, 0x342f2c, solid)

    // Helper to dress one exterior elevation STRICTLY inside the 0.34 m reveal zone
    const dressSide = (
      fx: number,
      fz: number,
      span: number,
      rot: number,
      useFeatureBrick: boolean,
    ) => {
      const c = Math.cos(rot)
      const s = Math.sin(rot)
      const pt = (u: number, n: number): [number, number] => [fx + u * c + n * s, fz - u * s + n * c]

      // Corner structural bronze pilasters
      for (const dir of [-1, 1]) {
        const [px, pz] = pt(dir * (span * 0.5 - 0.22), -0.14)
        b.block(px, blk.y + h * 0.5, pz, 0.4, h - 0.02, 0.26, bronze, steel, rot)
      }

      // Upper backlit fascia signboard (exact 1:1 aspect matching 1024x240 tile!)
      const signH = 0.62
      const signW = Math.min(span - 1.4, signH * (1024 / 240))
      if (signW > 1.8) {
        const fitH = signW / (1024 / 240)
        const [sx, sz] = pt(0, -0.015)
        atlas.addWall(
          sx,
          blk.y + h - 0.38,
          sz,
          signW,
          fitH,
          rot,
          isEkiben ? 0 : 1024,
          0,
          1024,
          240,
        )
      }

      // If this is a feature Sweets short end wall, showcase the signature emerald glass-brick / red-brick wall!
      if (useFeatureBrick && span <= 12) {
        const [gx, gz] = pt(0, -0.06)
        atlas.addWall(gx, blk.y + (h - 0.8) * 0.5 + 0.16, gz, span - 1.2, h - 1.15, rot, 0, 740, 680, 580)
        const [glx, glz] = pt(0, -0.03)
        b.block(glx, blk.y + (h - 0.8) * 0.5 + 0.16, glz, span - 1.1, h - 1.1, 0.03, 0xa8e2c4, glass, rot)
        return
      }

      // Shop bays divided by warm cedar vertical timber louver piers
      const bayCount = Math.max(1, Math.floor((span - 1.2) / 5.4))
      const baySpan = (span - 1.0) / bayCount
      const windowH = h - 1.18
      const windowMidY = blk.y + 0.28 + windowH * 0.5

      for (let i = 0; i < bayCount; i++) {
        const u0 = -span * 0.5 + 0.5 + i * baySpan
        const uMid = u0 + baySpan * 0.5
        const bayW = baySpan - 0.62

        // Recessed illuminated patisserie / bento showcase backing (inside reveal at n = -0.26)
        const [wx, wz] = pt(uMid, -0.26)
        const useBento = isEkiben || (i + (blk.y < 0 ? 1 : 0)) % 2 === 0
        atlas.addWall(
          wx,
          windowMidY + 0.12,
          wz,
          bayW,
          windowH - 0.28,
          rot,
          useBento ? 0 : 1024,
          260,
          1024,
          460,
        )
        // Warm wooden sales counter shelf & glowing display strip inside the shop glass
        const [cx2, cz2] = pt(uMid, -0.18)
        b.block(cx2, blk.y + 0.62, cz2, bayW, 0.68, 0.18, cedar, solid, rot)
        b.block(cx2, blk.y + 0.98, cz2, bayW, 0.04, 0.2, creamStone, solid, rot)
        b.block(cx2, blk.y + windowH + 0.14, cz2, bayW - 0.1, 0.05, 0.12, 0xffe4a8, glow, rot)

        // Tempered glass storefront window (flush at n = -0.05)
        const [glx, glz] = pt(uMid, -0.05)
        b.block(glx, windowMidY, glz, bayW, windowH, 0.03, 0xb8d4dc, glass, rot)

        // Warm cedar vertical timber louver divider between bays
        if (i < bayCount - 1) {
          const uPier = u0 + baySpan
          const [px, pz] = pt(uPier, -0.14)
          b.block(px, windowMidY, pz, 0.44, windowH + 0.08, 0.22, darkWood, solid, rot)
          for (const dl of [-0.14, 0, 0.14]) {
            const [lx, lz] = pt(uPier + dl, -0.04)
            b.block(lx, windowMidY, lz, 0.055, windowH, 0.05, cedar, solid, rot)
          }
        }
      }
    }

    // West face (x = x0, normal -X -> rot = -PI/2)
    dressSide(blk.x0, cz, d, -Math.PI * 0.5, false)
    // East face (x = x1, normal +X -> rot = +PI/2)
    dressSide(blk.x1, cz, d, Math.PI * 0.5, false)
    // North face (z = z0, normal -Z -> rot = PI)
    dressSide(cx, blk.z0, w, Math.PI, isSweets)
    // South face (z = z1, normal +Z -> rot = 0)
    if (!skipSouthFace) {
      dressSide(cx, blk.z1, w, 0, isSweets)
    }

    // Special Square Zero east-flanking cedar slat feature & digital info screen on granstaB1NorthEast west face (1:1 aspect!)
    if (blk.id === 'granstaB1NorthEast') {
      const fx = blk.x0 + 0.04
      const szH = 0.62
      const szW = szH * (1348 / 280)
      b.block(fx + 0.12, blk.y + h - 0.42, cz, 0.22, 0.72, szW + 0.5, 0x1e2228, steel)
      atlas.addWall(fx - 0.01, blk.y + h - 0.42, cz, szW, szH, -Math.PI * 0.5, 700, 740, 1348, 280)
    }
  }
}

function buildShinkansenLounge(
  b: Batch,
  atlas: GranstaAtlas,
  blk: ConcourseBlock,
  cx: number,
  cz: number,
  w: number,
  d: number,
  h: number,
) {
  const jrBlue = 0x0066cc
  const jrOrange = 0xe86b18
  // Recessed bright interior wall core + glass lounge perimeter strictly inside [x0, x1] x [z0, z1]
  b.block(cx, blk.y + h * 0.5, cz, w - 0.7, h - 0.1, d - 0.7, 0xe8ecf0, solid)
  // Upper JR Central white/blue header fascia
  b.block(cx, blk.y + h - 0.36, cz, w - 0.04, 0.7, d - 0.04, 0xf2f5f8, solid)
  b.block(cx, blk.y + h - 0.72, cz, w - 0.02, 0.08, d - 0.02, jrBlue, solid)
  b.block(cx, blk.y + h - 0.79, cz, w - 0.02, 0.04, d - 0.02, jrOrange, solid)
  b.block(cx, blk.y + 0.16, cz, w - 0.04, 0.32, d - 0.04, 0x454e58, steel)
  // Illuminated lounge ceiling glow visible through perimeter glass
  b.block(cx, blk.y + h - 0.88, cz, w - 0.3, 0.06, d - 0.3, 0xfff5e0, glow)
  // Glass curtain walls & stainless mullions strictly inside footprint
  const loungeSignH = 0.62
  const loungeSignW = loungeSignH * (1024 / 280) // 2.27 m exact 1:1 aspect ratio
  for (const sx of [-1, 1]) {
    const gx = cx + sx * (w * 0.5 - 0.05)
    b.block(gx, blk.y + 1.72, cz, 0.04, 2.86, d - 0.24, 0x9ac4da, glass)
    for (let z = blk.z0 + 0.5; z <= blk.z1 - 0.4; z += 3.2) {
      b.block(gx, blk.y + 1.72, z, 0.09, 2.9, 0.09, steelGray, steel)
    }
    atlas.addWall(cx + sx * (w * 0.5 - 0.015), blk.y + h - 0.36, cz, loungeSignW, loungeSignH, sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 1360, 1024, 280)
  }
  for (const sz of [-1, 1]) {
    const gz = cz + sz * (d * 0.5 - 0.05)
    b.block(cx, blk.y + 1.72, gz, w - 0.24, 2.86, 0.04, 0x9ac4da, glass)
    atlas.addWall(cx, blk.y + h - 0.36, cz + sz * (d * 0.5 - 0.015), loungeSignW, loungeSignH, sz > 0 ? 0 : Math.PI, 0, 1360, 1024, 280)
  }
}

// --- Iconic B1F Landmark 1: Silver Bell Plaza (`銀の鈴広場`, (108, -6, 22)) ---
function buildSilverBellPlaza(parent: T.Object3D, b: Batch, atlas: GranstaAtlas) {
  const { x, z } = CONCOURSE_ZONES.silverBell.monument
  const y = -6

  // 1. Curved circular oak & brushed stainless waiting bench strictly inside 2.4 x 2.4 m fixture (r <= 1.15 m)
  const segs = 16
  const benchR = 0.96
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2
    const bx = x + Math.cos(a) * benchR
    const bz = z + Math.sin(a) * benchR
    const rot = -a + Math.PI * 0.5
    // Curved oak seat segment
    b.block(bx, y + 0.44, bz, 0.41, 0.075, 0.44, 0xa87648, solid, rot)
    // Recessed stainless support skirt & warm LED under-glow
    b.block(x + Math.cos(a) * 0.84, y + 0.22, z + Math.sin(a) * 0.84, 0.34, 0.38, 0.26, 0x4b535b, steel, rot)
    b.block(x + Math.cos(a) * 0.98, y + 0.05, z + Math.sin(a) * 0.98, 0.36, 0.04, 0.04, 0xffe4aa, glow, rot)
  }
  // Central stepped stainless & dark granite pedestal core (r <= 0.52 m)
  b.block(x, y + 0.62, z, 0.88, 1.24, 0.88, 0x2d333b, steel)
  b.block(x, y + 1.26, z, 0.94, 0.06, 0.94, 0xc8d2da, steel)
  // Commemorative Silver Bell plaques on East & West pedestal faces
  atlas.addWall(x - 0.45, y + 0.86, z, 0.72, 0.32, -Math.PI * 0.5, 700, 1040, 660, 280)
  atlas.addWall(x + 0.45, y + 0.86, z, 0.72, 0.32, Math.PI * 0.5, 700, 1040, 660, 280)
  atlas.addWall(x, y + 0.86, z - 0.45, 0.72, 0.32, Math.PI, 700, 1040, 660, 280)
  atlas.addWall(x, y + 0.86, z + 0.45, 0.72, 0.32, 0, 700, 1040, 660, 280)

  // 2. Gleaming Metallic Sculptural Silver Bell (`銀の鈴`) suspended cleanly above pedestal (1 draw call!)
  const profile = [
    new T.Vector2(0.0, 0.0),
    new T.Vector2(0.14, 0.04), // clapper tip
    new T.Vector2(0.08, 0.14),
    new T.Vector2(0.56, 0.18), // flared lower bell lip
    new T.Vector2(0.62, 0.24), // outer rim bead
    new T.Vector2(0.54, 0.34),
    new T.Vector2(0.41, 0.58), // concave waist
    new T.Vector2(0.35, 0.84),
    new T.Vector2(0.28, 1.04), // bell shoulder
    new T.Vector2(0.14, 1.16), // crown neck
    new T.Vector2(0.18, 1.26), // suspension crown ring
    new T.Vector2(0.0, 1.32),
  ]
  const bellGeo = new T.LatheGeometry(profile, 36)
  const bellMat = new T.MeshStandardMaterial({
    color: 0xe6edf4,
    metalness: 0.92,
    roughness: 0.14,
    emissive: 0x3b4858,
    emissiveIntensity: 0.28,
  })
  const bell = new T.Mesh(bellGeo, bellMat)
  bell.name = 'Silver Bell Sculpture'
  bell.position.set(x, y + 1.54, z)
  parent.add(bell)

  // Stainless suspension rod up to ceiling dome
  b.pipe(x, y + 2.82, z, x, y + 3.92, z, 0.075, 0xd4dce2, steel)

  // 3. Glowing circular architectural ceiling halo ring above Silver Bell (y = -2.26 m > cameraCeiling -2.35 m)
  const ringSegs = 24
  const haloR = 3.15
  for (let i = 0; i < ringSegs; i++) {
    const a = (i / ringSegs) * Math.PI * 2
    const rx = x + Math.cos(a) * haloR
    const rz = z + Math.sin(a) * haloR
    const rot = -a + Math.PI * 0.5
    b.block(rx, y + 3.84, rz, 0.88, 0.24, 0.38, 0x353c45, steel, rot)
    b.block(rx, y + 3.7, rz, 0.86, 0.045, 0.22, 0xfff5e2, glow, rot)
  }
  // Recessed luminous ceiling coffer disk tucked cleanly INSIDE the r=3.15 m halo ring (zero corner bleed!)
  b.block(x, y + 4.02, z, 6.8, 0.12, 6.8, 0x262d36, solid)
  b.block(x, y + 3.94, z, 4.2, 0.04, 4.2, 0xfff4de, glow)
  b.block(x, y + 3.94, z, 4.2, 0.04, 4.2, 0xfff4de, glow, Math.PI * 0.25)

  // Flush brass-inlaid circular floor ring around Silver Bell (h = 0.015 m -> zero obstruction)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    b.block(
      x + Math.cos(a) * 2.5,
      y + 0.012,
      z + Math.sin(a) * 2.5,
      0.68,
      0.016,
      0.1,
      0xc9b48a,
      steel,
      -a + Math.PI * 0.5,
    )
  }

  return bell
}

// --- Iconic B1F Landmark 2: Square Zero (`スクエア ゼロ`, (42, -6, -20), 100% open walkable court) ---
function buildSquareZero(b: Batch, atlas: GranstaAtlas) {
  const sz = CONCOURSE_ZONES.squareZero
  const y = -6
  const cx = sz.x
  const cz = sz.z
  const w = sz.x1 - sz.x0 - 1.0
  const d = sz.z1 - sz.z0 - 1.0

  // 1. Illuminated modern skylight coffered ceiling grid (y = -2.14..-1.88 m, strictly above cameraCeiling -2.35 m)
  b.block(cx, y + 4.12, cz, w + 0.4, 0.12, d + 0.4, 0xfffaf0, glow)
  // Deep warm cedar timber ceiling baffles spanning E-W across the skylight
  for (let z = sz.z0 + 1.5; z <= sz.z1 - 1.5; z += 1.8) {
    b.block(cx, y + 3.92, z, w, 0.24, 0.14, 0x9c6e44, solid)
  }
  // Cross structural bronze ceiling grid beams spanning N-S
  for (let x = sz.x0 + 2.5; x <= sz.x1 - 2.5; x += 4.8) {
    b.block(x, y + 3.84, cz, 0.22, 0.28, d, 0x3b3530, steel)
  }
  // Perimeter dark bronze recessed skylight fascia collar
  b.block(cx, y + 3.86, sz.z0 + 0.55, w + 0.6, 0.34, 0.3, 0x322d29, steel)
  b.block(cx, y + 3.86, sz.z1 - 0.55, w + 0.6, 0.34, 0.3, 0x322d29, steel)
  b.block(sz.x0 + 0.55, y + 3.86, cz, 0.3, 0.34, d + 0.2, 0x322d29, steel)
  b.block(sz.x1 - 0.55, y + 3.86, cz, 0.3, 0.34, d + 0.2, 0x322d29, steel)

  // 2. High coffer-mounted "SQUARE ZERO" illuminated digital frieze (strictly above cameraCeiling -2.35 m, 1:1 aspect!)
  const szBannerH = 0.34
  const szBannerW = szBannerH * (1348 / 280) // 1.64 m exact 1:1 aspect ratio
  b.block(cx, y + 3.84, cz, szBannerW + 0.36, 0.4, 0.42, 0x20242a, steel)
  b.block(cx, y + 3.63, cz, szBannerW + 0.2, 0.036, 0.26, 0xffe4aa, glow)
  atlas.addWall(cx, y + 3.84, cz + 0.22, szBannerW, szBannerH, 0, 700, 740, 1348, 280)
  atlas.addWall(cx, y + 3.84, cz - 0.22, szBannerW, szBannerH, Math.PI, 700, 740, 1348, 280)
  // Perimeter Square Zero backlit friezes on North & South skylight fascias (1:1 aspect)
  atlas.addWall(cx, y + 3.84, sz.z0 + 0.72, szBannerW, szBannerH, 0, 700, 740, 1348, 280)
  atlas.addWall(cx, y + 3.84, sz.z1 - 0.72, szBannerW, szBannerH, Math.PI, 700, 740, 1348, 280)

  // 3. Flush terrazzo & bronze Square Zero floor medallion (y = -5.986 m, zero collision!)
  atlas.addFloor(cx, y + 0.014, cz, 4.6, 4.6, 1040, 1360, 640, 640)
}

// --- Iconic B1F Landmark 3: Wheel Plaza (`動輪の広場`, (-32, -6, 74), fixture 2.6 x 1.6 m) ---
function buildWheelPlaza(parent: T.Object3D, b: Batch, atlas: GranstaAtlas) {
  const { x, z } = CONCOURSE_ZONES.wheelPlaza.monument
  const y = -6

  // 1. Stepped dark granite pedestal + integrated warm oak seating rim strictly inside 2.6 x 1.6 m fixture
  b.block(x, y + 0.22, z, 2.54, 0.44, 1.54, 0x2c2f34, solid)
  b.block(x, y + 0.06, z, 2.56, 0.05, 1.56, 0xffe09c, glow)
  // Integrated warm oak waiting bench planks along front (-Z) & back (+Z) pedestal edges (h = 0.46 m)
  for (const dz of [-0.58, 0.58]) {
    b.block(x, y + 0.46, z + dz, 2.48, 0.06, 0.36, 0xa27044, solid)
  }
  // Raised central granite rail plinth & twin steel rails
  b.block(x, y + 0.58, z, 2.42, 0.28, 0.78, 0x3a3e44, steel)
  for (const dz of [-0.22, 0.22]) {
    b.block(x, y + 0.76, z + dz, 2.36, 0.08, 0.06, 0xaab2b8, steel)
  }

  // 2. Iconic C62-15 Steam Locomotive Triple Driving Wheels Monument (1 InstancedMesh Torus + batched spokes/rod!)
  const wheelR = 0.39
  const wheelY = y + 0.8 + wheelR
  const wheelXs = [x - 0.82, x, x + 0.82]

  const tireGeo = new T.TorusGeometry(wheelR, 0.048, 12, 32)
  const tireMat = new T.MeshStandardMaterial({
    color: 0x262a30,
    metalness: 0.78,
    roughness: 0.28,
  })
  const tires = new T.InstancedMesh(tireGeo, tireMat, 3)
  tires.name = 'C62-15 Triple Driving Wheel Tires'
  const tmp = new T.Object3D()
  for (let i = 0; i < 3; i++) {
    tmp.position.set(wheelXs[i], wheelY, z)
    tmp.rotation.set(0, 0, 0)
    tmp.scale.set(1, 1, 1)
    tmp.updateMatrix()
    tires.setMatrixAt(i, tmp.matrix)
  }
  tires.instanceMatrix.needsUpdate = true
  parent.add(tires)

  for (const wx of wheelXs) {
    // Gleaming machined white-silver rim flange + central axle hub + crescent counterweight + radial spokes
    b.block(wx, wheelY, z, 0.18, 0.18, 0.24, 0xd8dfe6, steel)
    b.block(wx, wheelY - 0.16, z, 0.14, 0.14, 0.22, 0xb82e2a, steel) // classic red-painted crank pin hub
    b.block(wx, wheelY + 0.24, z, 0.36, 0.14, 0.11, 0x20242a, steel) // upper counterweight crescent
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI
      const dx = Math.cos(a) * (wheelR - 0.04)
      const dy = Math.sin(a) * (wheelR - 0.04)
      b.pipe(wx - dx, wheelY - dy, z, wx + dx, wheelY + dy, z, 0.026, 0x454c54, steel)
    }
  }
  // Machined steel horizontal coupling side rod linking all 3 C62-15 driving wheels
  b.block(x, wheelY - 0.16, z - 0.12, 1.88, 0.08, 0.045, 0xdde3e8, steel)
  b.block(x, wheelY - 0.16, z + 0.12, 1.88, 0.08, 0.045, 0xdde3e8, steel)

  // 3. Tall brushed-bronze & dark-granite commemorative memorial backdrop stele (inside footprint, h = 2.68 m)
  b.block(x, y + 2.12, z + 0.36, 2.26, 1.06, 0.18, 0x221f1c, steel)
  b.block(x, y + 2.66, z + 0.36, 2.34, 0.06, 0.24, 0xc8a056, steel)
  b.block(x, y + 1.56, z + 0.36, 2.26, 0.05, 0.22, 0xffe09c, glow)
  // Illuminated C62-15 plaques facing both -Z (toward b1-wheel-plaza survey camera!) and +Z
  atlas.addWall(x, y + 2.12, z + 0.26, 2.08, 0.88, Math.PI, 1380, 1040, 668, 280)
  atlas.addWall(x, y + 2.12, z + 0.46, 2.08, 0.88, 0, 1380, 1040, 668, 280)

  // 4. Overhead warm architectural spotlighting ring above Wheel Plaza (y = -2.24 m > cameraCeiling -2.35 m)
  b.block(x, y + 3.82, z, 3.6, 0.16, 2.6, 0x30343a, steel)
  for (const sx of [-1.2, 0, 1.2]) {
    for (const sz of [-0.85, 0.85]) {
      b.block(x + sx, y + 3.72, z + sz, 0.24, 0.08, 0.24, 0xffe4a6, glow)
    }
  }
}

export function granstaArt(scene: T.Object3D): (time: number, pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo GRANSTA & Landmarks'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new GranstaAtlas(2048, 2048)

  buildGranstaBlocks(b, atlas)
  const silverBell = buildSilverBellPlaza(root, b, atlas)
  buildSquareZero(b, atlas)
  buildWheelPlaza(root, b, atlas)

  b.finish()

  const atlasTex = buildGranstaTexture()
  const atlasMesh = atlas.build(atlasTex, 'Tokyo GRANSTA & Landmarks Atlas')
  root.add(atlasMesh)

  return (time: number, _pos: Pos) => {
    // Subtle graceful glint sway on the suspended Silver Bell sculpture
    silverBell.rotation.z = Math.sin(time * 0.7) * 0.025
    silverBell.rotation.y = time * 0.12
  }
}
