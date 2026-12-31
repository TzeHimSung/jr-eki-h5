import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  MARUNOUCHI_LAWNS,
  MARUNOUCHI_WATER_BASIN,
  gyokoDrumColumns,
  marunouchiBenches,
  marunouchiRamps,
} from './marunouchiLayout.ts'

type Box2D = { x0: number; z0: number; x1: number; z1: number }

function subtractBoxes(base: Box2D, cuts: readonly Box2D[]): Box2D[] {
  let rects: Box2D[] = [base]
  for (const c of cuts) {
    const next: Box2D[] = []
    for (const r of rects) {
      if (c.x1 <= r.x0 || c.x0 >= r.x1 || c.z1 <= r.z0 || c.z0 >= r.z1) {
        next.push(r)
        continue
      }
      if (r.x0 < c.x0) next.push({ x0: r.x0, z0: r.z0, x1: c.x0, z1: r.z1 })
      if (r.x1 > c.x1) next.push({ x0: c.x1, z0: r.z0, x1: r.x1, z1: r.z1 })
      const ix0 = Math.max(r.x0, c.x0)
      const ix1 = Math.min(r.x1, c.x1)
      if (r.z0 < c.z0) next.push({ x0: ix0, z0: r.z0, x1: ix1, z1: c.z0 })
      if (r.z1 > c.z1) next.push({ x0: ix0, z0: c.z1, x1: ix1, z1: r.z1 })
    }
    rects = next
  }
  return rects.filter((r) => r.x1 - r.x0 > 0.08 && r.z1 - r.z0 > 0.08)
}

function rampWellCut(r: Ramp, latPad: number, endPad: number): Box2D {
  const x0 = Math.min(r.from.x, r.to.x)
  const x1 = Math.max(r.from.x, r.to.x)
  const z0 = Math.min(r.from.z, r.to.z)
  const z1 = Math.max(r.from.z, r.to.z)
  const alongX = Math.abs(r.dx) > Math.abs(r.dz)
  return {
    x0: x0 - (alongX ? endPad : r.w + latPad),
    x1: x1 + (alongX ? endPad : r.w + latPad),
    z0: z0 - (alongX ? r.w + latPad : endPad),
    z1: z1 + (alongX ? r.w + latPad : endPad),
  }
}

class MarunouchiAtlas {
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

function buildMarunouchiTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#181e26'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 240] Tokyo Metro Marunouchi Line (M17) Central Gate Header
    {
      c.fillStyle = '#f8f8f6'
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#f62e36'
      c.fillRect(0, 0, 1024, 22)
      c.fillRect(0, 218, 1024, 22)
      // Crimson M17 Station Roundel
      c.strokeStyle = '#f62e36'
      c.lineWidth = 18
      c.beginPath()
      c.arc(112, 120, 62, 0, Math.PI * 2)
      c.stroke()
      label(c, 'M', 112, 96, 46, '#182028', 900, 'center')
      label(c, '17', 112, 148, 46, '#182028', 900, 'center')
      label(c, '東京メトロ 丸ノ内線   中央改札', 210, 88, 52, '#141c24', 850, 'left', 780)
      label(c, '1番線 銀座・新宿・荻窪方面  ｜  2番線 大手町・池袋方面', 212, 162, 28, '#c4222a', 750, 'left', 780)
    }

    // 2. [1024, 0, 1024, 240] Echika fit Tokyo & GRANSTA MARUNOUCHI Shop Fascia
    {
      const x = 1024
      c.fillStyle = '#241b17'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#d4483a'
      c.fillRect(x, 218, 1024, 22)
      label(c, 'Echika fit TOKYO  ·  GRANSTA MARUNOUCHI', x + 512, 92, 48, '#fffaf2', 800, 'center', 940)
      label(c, '丸の内地下ショッピング・カフェ・グローサリー', x + 512, 164, 30, '#f0d4a4', 650, 'center', 940)
    }

    // 3. [0, 260, 1024, 240] KITTE Marunouchi (JP Tower B1) Kengo Kuma Warm Wood Portal Header
    {
      const y = 260
      c.fillStyle = '#f4efe6'
      c.fillRect(0, y, 1024, 240)
      c.fillStyle = '#8b6342'
      c.fillRect(0, y, 1024, 18)
      c.fillRect(0, y + 222, 1024, 18)
      // Red Japan Post stamp emblem
      c.fillStyle = '#cc2929'
      c.fillRect(46, y + 48, 140, 140)
      label(c, 'KITTE', 116, y + 120, 40, '#ffffff', 900, 'center')
      label(c, 'KITTE 丸の内  ·  JPタワー B1F', 220, y + 92, 54, '#241c16', 850, 'left', 770)
      label(c, 'KITTE GRANCHÉ  /  ATRIUM  /  6F KITTE GARDEN', 222, y + 166, 28, '#6e523a', 700, 'left', 770)
    }

    // 4. [1024, 260, 1024, 240] Shin-Marunouchi Building B1 / Otemachi Portal Header
    {
      const x = 1024
      const y = 260
      c.fillStyle = '#1b2028'
      c.fillRect(x, y, 1024, 240)
      c.fillStyle = '#c8a668'
      c.fillRect(x, y, 1024, 14)
      c.fillRect(x, y + 226, 1024, 14)
      label(c, '新丸の内ビルディング B1F', x + 512, y + 88, 56, '#ffffff', 800, 'center', 940)
      label(c, 'SHIN-MARUNOUCHI BLDG  ·  大手町駅（5路線）直結', x + 512, y + 166, 30, '#e6d2a4', 650, 'center', 940)
    }

    // 5. [0, 520, 1024, 240] Marunouchi Building B1 / Nijubashimae Portal Header
    {
      const y = 520
      c.fillStyle = '#201e1c'
      c.fillRect(0, y, 1024, 240)
      c.fillStyle = '#d4b476'
      c.fillRect(0, y, 1024, 14)
      c.fillRect(0, y + 226, 1024, 14)
      label(c, '丸の内ビルディング B1F', 512, y + 88, 56, '#fffdf6', 800, 'center', 940)
      label(c, 'MARUNOUCHI BUILDING  ·  千代田線 二重橋前（C10）方面', 512, y + 166, 30, '#e6d4ad', 650, 'center', 940)
    }

    // 6. [1024, 520, 1024, 240] Gyoko Underground Gallery Heritage Header
    {
      const x = 1024
      const y = 520
      c.fillStyle = '#2b2824'
      c.fillRect(x, y, 1024, 240)
      c.fillStyle = '#c8aa74'
      c.fillRect(x, y + 222, 1024, 18)
      label(c, '行幸地下ギャラリー', x + 512, y + 90, 62, '#fffbf0', 800, 'center', 940)
      label(c, 'GYOKO UNDERGROUND GALLERY  ·  IMPERIAL PALACE AXIS', x + 512, y + 166, 28, '#dfd0b4', 650, 'center', 940)
    }

    // 7. [0, 800, 1024, 460] Gyoko Underground Gallery Museum Exhibition Case 1 (Tokyo Station 1914 Architecture)
    {
      const y = 800
      c.fillStyle = '#eef0f2'
      c.fillRect(0, y, 1024, 460)
      c.fillStyle = '#8b3428'
      c.fillRect(48, y + 48, 420, 360)
      // Stylized white elevation drawing of Tatsuno dome inside exhibition frame
      c.strokeStyle = '#fff5e6'
      c.lineWidth = 4
      c.strokeRect(86, y + 190, 344, 178)
      c.beginPath()
      c.arc(258, y + 190, 86, Math.PI, 0)
      c.stroke()
      c.fillStyle = '#242a32'
      label(c, 'MARUNOUCHI ARCHIVE', 518, y + 114, 38, '#20262e', 800, 'left', 460)
      label(c, '東京駅丸の内駅舎 保存・復原の記録', 518, y + 186, 30, '#8b3428', 750, 'left', 460)
      label(c, '1914 Tatsuno Kingo Red-Brick Heritage', 518, y + 252, 24, '#4e5864', 600, 'left', 460)
      label(c, '2012 Dome & 3rd-Floor Restoration', 518, y + 306, 24, '#4e5864', 600, 'left', 460)
      label(c, 'GYOKO GALLERY EXHIBITION', 518, y + 372, 22, '#7c8692', 700, 'left', 460)
    }

    // 8. [1024, 800, 1024, 460] Gyoko Underground Gallery Exhibition Case 2 (Otemachi-Marunouchi-Yurakucho)
    {
      const x = 1024
      const y = 800
      c.fillStyle = '#f2f1ed'
      c.fillRect(x, y, 1024, 460)
      const palette = ['#2a5c8a', '#d64e36', '#2e7d5a', '#c89a38', '#4a4e69']
      for (let i = 0; i < 5; i++) {
        c.fillStyle = palette[i]
        c.fillRect(x + 48 + i * 188, y + 58, 162, 250)
        c.fillStyle = '#ffffff'
        c.fillRect(x + 68 + i * 188, y + 332, 122, 74)
        label(c, ['丸の内', '大手町', '有楽町', '行幸通', '皇居'][i], x + 129 + i * 188, y + 369, 26, '#222830', 750, 'center')
      }
      label(c, '大丸有 ART & DESIGN WALK  ·  GYOKO GALLERY', x + 512, y + 432, 24, '#444b54', 700, 'center', 940)
    }

    // 9. [0, 1300, 1024, 420] Tokyo Metro M17 Non-Passable Gate Facade & Ticket Machine Bay Graphic
    {
      const y = 1300
      c.fillStyle = '#e8ecf0'
      c.fillRect(0, y, 1024, 420)
      c.fillStyle = '#009bbf' // Tokyo Metro corporate cyan-blue accent
      c.fillRect(0, y, 1024, 52)
      label(c, 'Tokyo Metro   切符うりば・自動改札   Tickets & Gates', 512, y + 26, 28, '#ffffff', 800, 'center', 940)
      // Stylized automated ticket machines & red Marunouchi gate wickets
      for (let i = 0; i < 5; i++) {
        const mx = 42 + i * 192
        c.fillStyle = '#2c3540'
        c.fillRect(mx, y + 84, 158, 290)
        c.fillStyle = '#d4f0f8'
        c.fillRect(mx + 18, y + 114, 122, 118)
        c.fillStyle = '#f62e36'
        c.fillRect(mx + 18, y + 252, 122, 34)
        label(c, 'PASMO / IC', mx + 79, y + 269, 20, '#ffffff', 800, 'center')
      }
    }

    // 10. [1024, 1300, 1024, 420] GRANSTA MARUNOUCHI Red-Brick Boutique Showcase Graphic
    {
      const x = 1024
      const y = 1300
      c.fillStyle = '#6c2b22'
      c.fillRect(x, y, 1024, 420)
      // Warm glowing arch windows echoing the Marunouchi brick building above
      for (let i = 0; i < 3; i++) {
        const ax = x + 64 + i * 316
        const wg = c.createLinearGradient(ax, y + 52, ax, y + 372)
        wg.addColorStop(0, '#fff4d8')
        wg.addColorStop(0.7, '#d8a66c')
        wg.addColorStop(1, '#4a2e1e')
        c.fillStyle = wg
        c.beginPath()
        c.roundRect(ax, y + 52, 264, 320, [132, 132, 0, 0])
        c.fill()
      }
      label(c, 'EATALY · KINOKUNIYA · MARUNOUCHI DELI', x + 512, y + 394, 24, '#ffe6b8', 750, 'center', 940)
    }
  })
}

export function marunouchiArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Marunouchi Plaza West, Metro M17 & Gyoko Gallery'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new MarunouchiAtlas(2048, 2048)

  // ===========================================================================
  // A. 1F MARUNOUCHI CENTRAL PLAZA WEST EXTENSION (y = 0)
  // ===========================================================================
  // 1. Ceremonial Reflecting Water Mirror (strictly inside MARUNOUCHI_WATER_BASIN x:[-100,-88], z:[-4.5,4.5])
  const wb = MARUNOUCHI_WATER_BASIN
  const wbx = (wb.x0 + wb.x1) * 0.5
  const wbz = (wb.z0 + wb.z1) * 0.5
  const wbw = wb.x1 - wb.x0
  const wbd = wb.z1 - wb.z0
  b.block(wbx, 0.11, wbz, wbw - 0.04, 0.22, wbd - 0.04, 0x5c5a56, solid) // pale granite rim curb
  b.block(wbx, 0.21, wbz, wbw - 0.65, 0.05, wbd - 0.65, 0x263848, glass) // calm dark reflecting mirror water
  b.block(wbx, 0.24, wbz - wbd * 0.48, wbw - 0.4, 0.03, 0.08, 0xffe4aa, glow)
  b.block(wbx, 0.24, wbz + wbd * 0.48, wbw - 0.4, 0.03, 0.08, 0xffe4aa, glow)

  // 2. Twin Manicured Marunouchi Square Lawns & Golden Autumn/Winter Ginkgo Trees (strictly inside lawn fixtures!)
  for (const lawn of MARUNOUCHI_LAWNS) {
    const lx = (lawn.x0 + lawn.x1) * 0.5
    const lz = (lawn.z0 + lawn.z1) * 0.5
    const lw = lawn.x1 - lawn.x0
    const ld = lawn.z1 - lawn.z0
    // Crisp architectural pale granite curb & lush green turf bed
    b.block(lx, 0.22, lz, lw - 0.06, 0.44, ld - 0.06, 0xd4cdc0, solid)
    b.block(lx, 0.46, lz, lw - 0.72, 0.08, ld - 0.72, 0x3b5c32, solid)
    // Ginkgo trees neatly aligned strictly inside the lawn interior (>= 4 m inside curb!)
    for (const tx of [lawn.x0 + 6, lx, lawn.x1 - 6]) {
      b.pipe(tx, 0.45, lz, tx, 4.2, lz, 0.3, 0x4b3b2d, solid)
      b.dot(tx, 5.9, lz, 3.8, 4.2, 3.8, 0xc2983c, solid, true)
      b.dot(tx + 0.8, 5.2, lz - 0.7, 2.7, 2.8, 2.7, 0xa48032, solid, true)
      b.dot(tx - 0.7, 6.8, lz + 0.6, 2.5, 2.5, 2.5, 0xd4aa4a, solid, true)
      // Subtle warm tree uplight at trunk base
      b.dot(tx, 0.54, lz + 0.7, 0.24, 0.08, 0.24, 0xffe09c, glow)
    }
  }

  // Classic bronze Marunouchi plaza street lanterns flanking the outer west boundary (strictly at x = -114.4 outside walkable!)
  for (const lz of [-56, -30, -10, 10, 30, 56]) {
    b.pipe(-114.45, 0, lz, -114.45, 5.8, lz, 0.16, 0x2c3036, steel)
    b.dot(-114.45, 6.1, lz, 0.56, 0.56, 0.56, 0xffdfa2, glow)
  }

  // ===========================================================================
  // B. B1 TOKYO METRO M17, GYOKO UNDERGROUND GALLERY & KITTE B1 LINK (y = -6)
  // ===========================================================================
  const cutsB1: Box2D[] = marunouchiRamps.map((r) => rampWellCut(r, 0.24, 0.72))
  // Cut around marunouchiMetroLift shaft at (-56, -24) which ascends to 1F (keiyoPublicLift terminates at B1!)
  cutsB1.push({ x0: -57.7, x1: -54.3, z0: -25.5, z1: -22.5 })

  const b1CeilRects: readonly Box2D[] = [
    { x0: -88, z0: -48, x1: -44, z1: 48 },
    { x0: -144, z0: -14, x1: -88, z1: 14 },
    { x0: -132, z0: -56, x1: -108, z1: -14 },
    { x0: -132, z0: 14, x1: -108, z1: 56 },
    { x0: -76, z0: 64, x1: -44, z1: 128 },
    { x0: -58, z0: 128, x1: -44, z1: 130 },
    { x0: -58, z0: 130, x1: -38, z1: 186 },
  ]
  for (const cz of b1CeilRects) {
    for (const t of subtractBoxes(cz, cutsB1)) {
      b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xe8e5de, solid)
    }
  }
  for (const r of marunouchiRamps) {
    const c = rampWellCut(r, 0.24, 0.72)
    const cx = (c.x0 + c.x1) * 0.5
    const cz = (c.z0 + c.z1) * 0.5
    b.block(cx, -2.1, c.z0, c.x1 - c.x0 + 0.16, 0.2, 0.12, 0x3b4248, steel)
    b.block(cx, -2.1, c.z1, c.x1 - c.x0 + 0.16, 0.2, 0.12, 0x3b4248, steel)
    b.block(c.x0, -2.1, cz, 0.12, 0.2, c.z1 - c.z0, 0x3b4248, steel)
    b.block(c.x1, -2.1, cz, 0.12, 0.2, c.z1 - c.z0, 0x3b4248, steel)
  }

  // Linear overhead ceiling lighting strips (y = -2.21 m, strictly above cameraCeiling -2.35 m)
  for (const lz of [-22, 22]) {
    for (const s of subtractBoxes({ x0: -86, z0: lz - 0.24, x1: -46, z1: lz + 0.24 }, cutsB1)) {
      if (s.x1 - s.x0 < 1.2) continue
      b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.1, 0.44, 0x42484e, steel)
      b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.24, 0xfff5e4, glow)
    }
  }
  // Gyoko Underground Gallery iconic twin architectural LED ceiling troughs
  for (const lz of [-8.5, 1.5]) {
    b.block(-116, -2.14, lz, 52, 0.1, 0.44, 0x3c4046, steel)
    b.block(-116, -2.21, lz, 51.4, 0.03, 0.24, 0xfff4dc, glow)
  }
  for (const lx of [-120, -60, -49]) {
    const zMin = lx === -120 ? -52 : lx === -60 ? 68 : 130
    const zMax = lx === -120 ? 52 : lx === -60 ? 124 : 172
    b.block(lx, -2.14, (zMin + zMax) * 0.5, 0.44, 0.1, zMax - zMin, 0x444950, steel)
    b.block(lx, -2.21, (zMin + zMax) * 0.5, 0.24, 0.03, zMax - zMin - 0.4, 0xfff2d8, glow)
  }

  // B1 Perimeter Walls (strictly recessed outside walkable surfaces!)
  const addWall = (x0: number, z0: number, x1: number, z1: number, inward: 'E' | 'W' | 'N' | 'S', col = 0xdedad0) => {
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    const len = Math.hypot(x1 - x0, z1 - z0)
    const alongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0)
    const ox = inward === 'E' ? 0.14 : inward === 'W' ? -0.14 : 0
    const oz = inward === 'S' ? 0.14 : inward === 'N' ? -0.14 : 0
    b.block(cx, -4.0, cz, alongZ ? 0.26 : len, 4.1, alongZ ? len : 0.26, col, solid)
    b.block(cx + ox, -5.82, cz + oz, alongZ ? 0.05 : len, 0.36, alongZ ? len : 0.05, 0x44484e, steel)
    b.block(cx + ox, -2.28, cz + oz, alongZ ? 0.05 : len, 0.07, alongZ ? len : 0.05, 0xffe8bd, glow)
  }

  // Metro M17 outer walls (opening East at x = -44 and West into Gyoko at z in [-14, 14])
  addWall(-88, -48.24, -44, -48.24, 'S', 0xedece8)
  addWall(-88, 48.24, -44, 48.24, 'N', 0xedece8)
  addWall(-88.24, -48, -88.24, -14, 'E', 0xedece8)
  addWall(-88.24, 14, -88.24, 48, 'E', 0xedece8)
  // Crimson Marunouchi Line architectural accent stripe along M17 walls
  b.block(-66, -3.15, -48.08, 43.2, 0.12, 0.04, 0xf62e36, glow)
  b.block(-66, -3.15, 48.08, 43.2, 0.12, 0.04, 0xf62e36, glow)

  // Gyoko Underground Gallery & Shin-Maru / Maru Wing outer walls
  addWall(-144.24, -14, -144.24, 14, 'E')
  addWall(-144, -14.24, -132, -14.24, 'S')
  addWall(-108, -14.24, -88, -14.24, 'S')
  addWall(-144, 14.24, -132, 14.24, 'N')
  addWall(-108, 14.24, -88, 14.24, 'N')
  addWall(-132.24, -56, -132.24, -14, 'E')
  addWall(-107.76, -56, -107.76, -14, 'W')
  addWall(-132, -56.24, -108, -56.24, 'S')
  addWall(-132.24, 14, -132.24, 56, 'E')
  addWall(-107.76, 14, -107.76, 56, 'W')
  addWall(-132, 56.24, -108, 56.24, 'N')

  // KITTE Marunouchi B1 Link & Art Road South walls
  addWall(-76, 63.76, -44, 63.76, 'S')
  addWall(-76.24, 64, -76.24, 128, 'E', 0xece6dc)
  addWall(-76, 128.24, -58, 128.24, 'N')
  addWall(-58.24, 128, -58.24, 186, 'E')
  addWall(-37.76, 130, -37.76, 186, 'W')
  addWall(-58, 186.24, -38, 186.24, 'N')

  // 1. Tokyo Metro Marunouchi Line M17 Central Gate Island (strictly inside x:[-73,-63], z:[-10,10])
  {
    const mx = -68
    const mz = 0
    b.block(mx, -4.15, mz, 9.76, 3.7, 19.76, 0xe8eaec, solid)
    b.block(mx, -2.55, mz, 9.82, 0.56, 19.82, 0xf62e36, solid) // Crimson Marunouchi Line fascia
    b.block(mx, -2.86, mz, 9.86, 0.06, 19.86, 0xffffff, glow)
    // East face (facing approaching JR passengers from x = -44) & West face (facing Gyoko Gallery)
    // Placed strictly proud of the crimson beam (4.96 > 4.91) so header text is 100% unobstructed!
    for (const s of [-1, 1]) {
      const fx = mx + s * 4.96
      const rot = s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
      atlas.addWall(fx, -4.55, mz, 8.8, 2.52, rot, 0, 1300, 1024, 420)
      atlas.addWall(fx, -2.62, mz, 8.8, 1.06, rot, 0, 0, 1024, 240)
    }
    // North & South faces showing Metro station header
    for (const s of [-1, 1]) {
      atlas.addWall(mx, -2.62, mz + s * 9.96, 8.4, 1.06, s > 0 ? 0 : Math.PI, 0, 0, 1024, 240)
    }
  }

  // 2. Echika fit Tokyo & GRANSTA MARUNOUCHI retail blocks (strictly inside obstacle footprints!)
  for (const [x0, z0, x1, z1, isGransta] of [
    [-62, -45, -48, -36, false],
    [-62, 36, -48, 45, false],
    [-42, -92, -35, -64, true],
    [-42, 36, -35, 56, true],
  ] as const) {
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    const w = x1 - x0
    const d = z1 - z0
    b.block(cx, -4.15, cz, w - 0.08, 3.7, d - 0.08, isGransta ? 0x6e2d24 : 0x262a32, solid)
    b.block(cx, -2.54, cz, w - 0.04, 0.48, d - 0.04, isGransta ? 0x3b1f1a : 0xd4483a, solid)
    if (isGransta) {
      // Faces East onto B1 Marunouchi UG passage
      atlas.addWall(x1 - 0.01, -4.4, cz, Math.min(d - 1.2, 9.2), 2.5, Math.PI * 0.5, 1024, 1300, 1024, 420)
      atlas.addWall(x1 + 0.002, -2.54, cz, Math.min(d - 0.8, 7.6), 0.96, Math.PI * 0.5, 1024, 0, 1024, 240)
    } else {
      // Faces inward into Metro M17 concourse
      const facingNorth = cz > 0
      const fz = facingNorth ? z0 + 0.01 : z1 - 0.01
      const rot = facingNorth ? Math.PI : 0
      atlas.addWall(cx, -4.4, fz, Math.min(w - 1.2, 9.2), 2.5, rot, 1024, 1300, 1024, 420)
      atlas.addWall(cx, -2.54, fz + (facingNorth ? -0.012 : 0.012), Math.min(w - 0.8, 7.6), 0.96, rot, 1024, 0, 1024, 240)
    }
  }

  // 3. Gyoko Underground Gallery Iconic White Cylindrical Drum Columns & Backlit Glass Exhibition Cases!
  // Matching b1_gyoko_underground_01.jpg
  for (const cx of gyokoDrumColumns) {
    b.pipe(cx, -6.0, 8.2, cx, -2.05, 8.2, 1.14, 0xf0eee8, solid)
    b.pipe(cx, -6.0, 8.2, cx, -5.78, 8.2, 1.22, 0x70767e, steel)
    // Subtle architectural horizontal stainless drum rings
    for (const ry of [-4.9, -3.7, -2.5]) {
      b.pipe(cx, ry, 8.2, cx, ry + 0.04, 8.2, 1.18, 0x8d959e, steel)
    }
  }
  // Backlit Glass Museum Exhibition Showcases recessed cleanly along North Gallery Wall (z = -14.08)
  for (const [idx, ex] of [-138, -100, -94].entries()) {
    const w = idx === 0 ? 9.6 : 5.4
    b.block(ex, -4.2, -14.09, w + 0.3, 2.55, 0.08, 0x2c3036, steel)
    atlas.addWall(ex, -4.2, -14.04, w, 2.35, 0, idx % 2 === 0 ? 0 : 1024, 800, 1024, 460)
    b.block(ex, -4.2, -14.02, w + 0.1, 2.4, 0.02, 0xb8d4e0, glass)
  }
  // Gyoko Underground Gallery Overhead Entrance Banner at x = -88
  b.block(-88, -2.52, 0, 0.18, 0.82, 6.2, 0x24211e, steel)
  atlas.addWall(-87.89, -2.52, 0, 5.8, 0.72, Math.PI * 0.5, 1024, 520, 1024, 240)
  atlas.addWall(-88.11, -2.52, 0, 5.8, 0.72, -Math.PI * 0.5, 1024, 520, 1024, 240)

  // 4. Major Marunouchi West Destination Portals (Shin-Maru, Maru Bldg, KITTE Marunouchi)
  const addPortal = (x: number, z: number, rot: number, w: number, accent: number, px: number, py: number) => {
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    const off = (u: number, n: number): [number, number] => [x + u * c + n * s, z - u * s + n * c]
    const [gx, gz] = off(0, 0.04)
    b.block(gx, -4.62, gz, w, 2.7, 0.08, 0x8db6c8, glass, rot)
    for (const d of [-1, 1]) {
      const [jx, jz] = off(d * (w * 0.5 + 0.18), 0.06)
      b.block(jx, -4.1, jz, 0.34, 3.8, 0.2, 0x454e58, steel, rot)
    }
    const [hx, hz] = off(0, 0.08)
    b.block(hx, -2.78, hz, w + 0.6, 1.1, 0.16, 0x181e26, steel, rot)
    const [ax, az] = off(0, 0.16)
    b.block(ax, -3.32, az, w + 0.5, 0.07, 0.04, accent, glow, rot)
    const [sx, sz] = off(0, 0.17)
    atlas.addWall(sx, -2.78, sz, Math.min(w, 4.1), 0.96, rot, px, py, 1024, 240)
  }

  // Shin-Marunouchi Building B1 / Otemachi Portal (z = -56.1, x = -120, facing +Z South)
  addPortal(-120, -56.1, 0, 10.4, 0xc8a668, 1024, 260)
  // Marunouchi Building B1 / Nijubashimae Portal (z = 56.1, x = -120, facing -Z North)
  addPortal(-120, 56.1, Math.PI, 10.4, 0xd4b476, 0, 520)
  // Imperial Palace / Otemachi West End Gallery Sign (x = -144.1, z = 0, facing +X East)
  addPortal(-144.1, 0, Math.PI * 0.5, 9.6, 0xc8aa74, 1024, 520)
  // KITTE Marunouchi (JP Tower B1) Portal with Kengo Kuma warm cedar louver fins! (x = -76.1, z = 96, facing +X East)
  addPortal(-76.1, 96, Math.PI * 0.5, 11.4, 0xcc2929, 0, 260)
  for (let kz = 80; kz <= 112; kz += 1.4) {
    if (Math.abs(kz - 96) < 6.0) continue
    b.block(-76.08, -4.05, kz, 0.12, 3.85, 0.08, 0x9b724a, solid)
  }

  // 5. Interactive Granite & Wood Benches (1F Plaza & B1 Gyoko Gallery, strictly inside fixtures!)
  for (const bench of marunouchiBenches) {
    const is1f = bench.y === 0
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.62, is1f ? 0xd2cbc0 : 0xa67c52, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, is1f ? 0x62605c : 0x3b4048, steel, bench.yaw)
    b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildMarunouchiTexture()
  root.add(atlas.build(tex, 'Tokyo Marunouchi West & Gyoko Atlas'))

  return (pos: Pos) => {
    // Visible on 1F, 2F, 3F, and B1; cull when deep underground in Sobu/Keiyo B4-B5
    root.visible = pos.y > -13.5
  }
}
