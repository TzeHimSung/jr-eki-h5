import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  BRICK_SQUARE_BOUNDS,
  FORUM_INFO_DESK,
  ICHIGOKAN_GARDEN,
  INTL_FORUM_BOUNDS,
  NAKADORI_TREES,
  OAZO_BOUNDS,
  OAZO_COLUMNS,
  nakadoriBenches,
  nakadoriOazoForumObstacles,
  nakadoriOazoForumRamps,
} from './nakadoriOazoForumLayout.ts'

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

class WestDistrictAtlas {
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

function buildWestDistrictTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#1b2028'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 240] Marunouchi OAZO OO Plaza Header (matching 1f_oazo_official_01.webp!)
    {
      c.fillStyle = '#f2f5f7'
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#1e6e8c'
      c.fillRect(0, 0, 1024, 16)
      c.fillRect(0, 224, 1024, 16)
      // Iconic twin cyan OO circles logo
      for (const cx of [92, 164]) {
        c.strokeStyle = '#2a9ab8'
        c.lineWidth = 14
        c.beginPath()
        c.arc(cx, 120, 32, 0, Math.PI * 2)
        c.stroke()
      }
      label(c, '丸の内オアゾ  ·  ○○広場', 238, 92, 56, '#182430', 850, 'left', 750)
      label(c, 'MARUNOUCHI OAZO  ·  MARUZEN MAIN STORE  ·  OO PLAZA', 240, 168, 26, '#1e6e8c', 700, 'left', 750)
    }

    // 2. [1024, 0, 1024, 240] Tokyo International Forum Glass Hall Header
    {
      const x = 1024
      c.fillStyle = '#102438'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#48a8e0'
      c.fillRect(x, 0, 1024, 16)
      c.fillRect(x, 224, 1024, 16)
      label(c, '東京国際フォーラム  ·  GLASS HALL', x + 512, 92, 54, '#ffffff', 850, 'center', 940)
      label(c, 'TOKYO INTERNATIONAL FORUM  ·  RAFAEL VIÑOLY  ·  有楽町駅（Y18）方面', x + 512, 168, 26, '#b8e0ff', 700, 'center', 940)
    }

    // 3. [0, 260, 1024, 380] Maruzen Marunouchi Main Store Warm Bookshelf Showcase
    {
      const y = 260
      c.fillStyle = '#261e18'
      c.fillRect(0, y, 1024, 380)
      c.fillStyle = '#18385c'
      c.fillRect(0, y, 1024, 92)
      label(c, 'MARUZEN  丸善 丸の内本店  ·  BOOKS & GALLERY', 512, y + 46, 40, '#fff9ee', 850, 'center', 940)
      // Warm backlit wooden bookshelves
      const bookCols = ['#c84838', '#34689a', '#d8a642', '#447a56', '#8a527a', '#e0ccb0']
      for (let i = 0; i < 4; i++) {
        const bx = 36 + i * 244
        c.fillStyle = '#fff0d0'
        c.fillRect(bx, y + 112, 218, 238)
        for (let r = 0; r < 4; r++) {
          c.fillStyle = '#6c4a2e'
          c.fillRect(bx, y + 166 + r * 54, 218, 8)
          for (let k = 0; k < 10; k++) {
            c.fillStyle = bookCols[(i + r + k) % bookCols.length]
            c.fillRect(bx + 8 + k * 20, y + 124 + r * 54, 15, 42)
          }
        }
      }
    }

    // 4. [1024, 260, 1024, 380] Mitsubishi Ichigokan Museum & Marunouchi Brick Square Header & Arch Gallery
    {
      const x = 1024
      const y = 260
      c.fillStyle = '#7e2e24'
      c.fillRect(x, y, 1024, 380)
      c.fillStyle = '#f2ece0'
      c.fillRect(x, y, 1024, 18)
      c.fillRect(x, y + 362, 1024, 18)
      label(c, '三菱一号館美術館  ·  MARUNOUCHI BRICK SQUARE', x + 512, y + 96, 44, '#fffaf0', 850, 'center', 940)
      label(c, 'MITSUBISHI ICHIGOKAN MUSEUM  ·  1894 JOSIAH CONDER RED-BRICK ARCHITECTURE', x + 512, y + 168, 24, '#f0d8a8', 650, 'center', 940)
      // Glowing Queen Anne tall sash windows
      for (let i = 0; i < 5; i++) {
        const wx = x + 64 + i * 184
        c.fillStyle = '#fff0c8'
        c.fillRect(wx, y + 216, 128, 126)
        c.strokeStyle = '#f2ece0'
        c.lineWidth = 6
        c.strokeRect(wx, y + 216, 128, 126)
      }
    }

    // 5. [0, 680, 1024, 480] Marunouchi 3-1 Redevelopment (Former Imperial Theatre / Kokusai Bldg) 2026-12 Notice Board
    {
      const y = 680
      c.fillStyle = '#faf8f2'
      c.fillRect(0, y, 1024, 480)
      c.fillStyle = '#1b3658'
      c.fillRect(0, y, 1024, 100)
      label(c, '建築計画のお知らせ  ·  丸の内 3-1 プロジェクト（2026 施工中）', 512, y + 50, 38, '#ffffff', 850, 'center', 940)
      const lines = [
        '計画名称：丸の内三丁目 1 街区建替計画（旧帝国劇場・国際ビル跡地）',
        '主要用途：新・帝国劇場 / 美術館 / オフィス / 商業 / 文化交流拠点',
        '施工現況（2026年12月）：既存建物解体・地下躯体工事中（仲通南端囲い）',
        '事業主：三菱地所・東宝・出光興産  ／  完成予定：2030 年度',
      ]
      lines.forEach((ln, i) => {
        label(c, ln, 48, y + 164 + i * 68, 25, '#182430', 700, 'left', 930)
      })
      c.fillStyle = '#a83428'
      c.fillRect(0, y + 434, 1024, 46)
      label(c, 'MARUNOUCHI 3-1 REDEVELOPMENT · IMPERIAL THEATRE RENEWAL · 2026', 512, y + 458, 22, '#ffffff', 800, 'center')
    }

    // 6. [1024, 680, 320, 680] Marunouchi Nakadori Suspended Lamp Street Banner (matching 1f_marunouchi_nakadori_01.jpg!)
    {
      const x = 1024
      const y = 680
      c.fillStyle = '#9ec6d4'
      c.fillRect(x, y, 320, 680)
      c.fillStyle = '#182430'
      c.fillRect(x, y, 320, 84)
      c.fillRect(x, y + 596, 320, 84)
      label(c, 'MARUNOUCHI', x + 160, y + 44, 34, '#ffffff', 850, 'center', 280)
      label(c, 'WINTER', x + 160, y + 236, 46, '#14202c', 900, 'center')
      label(c, '2026', x + 160, y + 318, 62, '#14202c', 900, 'center')
      label(c, '仲通り', x + 160, y + 432, 48, '#ffffff', 850, 'center')
      label(c, 'ILLUMINATION', x + 160, y + 638, 30, '#ffe49e', 800, 'center', 280)
    }

    // 7. [1380, 680, 640, 480] Yurakucho Station (JR / Metro Y18) Underground Direction Sign
    {
      const x = 1380
      const y = 680
      c.fillStyle = '#18222c'
      c.fillRect(x, y, 640, 480)
      c.fillStyle = '#c1a470' // Tokyo Metro Yurakucho Line Gold!
      c.fillRect(x, y, 640, 24)
      c.fillStyle = '#009944'
      c.fillRect(x, y + 456, 640, 24)
      label(c, '有楽町駅  YURAKUCHO', x + 320, y + 124, 52, '#ffffff', 900, 'center', 580)
      label(c, 'Y18 東京メトロ 有楽町線', x + 320, y + 224, 34, '#ffe498', 800, 'center', 580)
      label(c, 'JR 山手線・京浜東北線', x + 320, y + 308, 32, '#9ef0b8', 750, 'center', 580)
      label(c, '↑ 国際フォーラム B1 直結', x + 320, y + 392, 30, '#dce8f4', 700, 'center', 580)
    }
  })
}

export function nakadoriOazoForumArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Marunouchi Nakadori, OAZO, Brick Square & Intl Forum'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new WestDistrictAtlas(2048, 2048)

  const oz = OAZO_BOUNDS
  const bs = BRICK_SQUARE_BOUNDS
  const fm = INTL_FORUM_BOUNDS

  // ===========================================================================
  // 1. MARUNOUCHI NAKADORI CHAMPAGNE-GOLD WINTER ILLUMINATION BOULEVARD (y = 0)
  // ===========================================================================
  // Illuminated Champagne-Gold Winter Zelkova Trees (strictly inside NAKADORI_TREES fixtures!)
  for (const [tx, tz] of NAKADORI_TREES) {
    // Low bronze planter curb
    b.block(tx, 0.24, tz, 1.95, 0.48, 1.95, 0x3b3834, steel)
    b.block(tx, 0.50, tz, 1.65, 0.08, 1.65, 0x2f422b, solid)
    // Tall dark winter zelkova trunk & radiant champagne-gold LED winter crown (Marunouchi Illumination 2026!)
    b.pipe(tx, 0.48, tz, tx, 4.8, tz, 0.24, 0x3f3228, solid)
    b.dot(tx, 5.9, tz, 2.5, 2.5, 2.5, 0x5c4a32, solid, true)
    // Luminous outer champagne-gold LED canopy crowning the winter branches!
    b.dot(tx, 6.4, tz, 3.8, 3.8, 3.8, 0xffd98a, glow, true)
    b.dot(tx + 1.1, 5.7, tz - 0.9, 2.4, 2.4, 2.4, 0xffcc6e, glow, true)
    b.dot(tx - 1.1, 7.0, tz + 0.9, 2.2, 2.2, 2.2, 0xfff0be, glow, true)
  }

  // Sleek Dark Bronze Marunouchi Nakadori Lampposts + Twin Street Banners (skipping west portals to Terrace, Gyoko & Nijubashi!)
  for (let lz = -172; lz <= 236; lz += 34) {
    if (lz === -70 || lz === -2 || lz === 66) continue
    b.pipe(-214.45, 0, lz, -214.45, 6.2, lz, 0.14, 0x24282e, steel)
    b.dot(-214.45, 6.45, lz, 0.52, 0.52, 0.52, 0xffe4a4, glow)
    // Hanging vertical cyan-gold street banner facing East into Nakadori
    b.block(-214.1, 4.4, lz, 0.06, 1.56, 0.72, 0x182430, steel)
    atlas.addWall(-214.04, 4.4, lz, 0.68, 1.48, Math.PI * 0.5, 1024, 680, 320, 680)
  }

  // 2026-12 Marunouchi 3-1 Redevelopment (Former Imperial Theatre / Kokusai Bldg) South Nakadori Hoarding (z = 248.5!)
  b.block(-204, 2.4, 248.5, 22, 4.8, 0.34, 0xe8eaee, solid)
  b.block(-204, 4.72, 248.32, 21.2, 0.12, 0.08, 0xffe4a8, glow)
  b.block(-204, 2.35, 248.22, 6.2, 3.05, 0.14, 0x1b3658, steel)
  atlas.addWall(-204, 2.35, 248.13, 5.9, 2.86, Math.PI, 0, 680, 1024, 480)

  // ===========================================================================
  // 2. MARUNOUCHI OAZO OO PLAZA & MARUZEN MAIN STORE (B1 + 1F)
  // ===========================================================================
  const oazoRamps = nakadoriOazoForumRamps.filter((r) => r.from.z < 0).map((r) => rampWellCut(r, 0.24, 0.72))
  // B1 Ceiling & Perimeter Walls (open south at z = -130, x in [-178, -158] into Otemachi B1 Passage!)
  for (const t of subtractBoxes({ x0: oz.x0, z0: oz.z0, x1: oz.x1, z1: oz.z1 }, oazoRamps)) {
    b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xe8e6e0, solid)
  }
  for (const lz of [-174, -156, -138]) {
    for (const s of subtractBoxes({ x0: oz.x0 + 2, z0: lz - 0.22, x1: oz.x1 - 2, z1: lz + 0.22 }, oazoRamps)) {
      if (s.x1 - s.x0 < 1.5) continue
      b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.08, 0.42, 0x3b4248, steel)
      b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, 0xfff3db, glow)
    }
  }
  b.block(oz.x0 - 0.24, -4.0, -157, 0.28, 4.1, 54.4, 0xe0ded8, solid)
  b.block(oz.x1 + 0.24, -4.0, -157, 0.28, 4.1, 54.4, 0xe0ded8, solid)
  // North B1 wall opens full x:[-194,-142] straight into Otemachi 5-Line Mega-Hub B1!
  b.block(-139.88, -4.0, oz.z0 - 0.24, 4.24, 4.1, 0.28, 0xe0ded8, solid)
  b.block(-186, -4.0, oz.z1 + 0.24, 16.4, 4.1, 0.28, 0xe0ded8, solid)
  b.block(-148, -4.0, oz.z1 + 0.24, 20.4, 4.1, 0.28, 0xe0ded8, solid)

  // 1F OAZO OO Plaza Monumental Ribbed Pale-Granite Cylindrical Columns & High Glass Skylight Canopy (y = 12 m!)
  for (const [cx, cz] of OAZO_COLUMNS) {
    b.pipe(cx, 0, cz, cx, 11.8, cz, 1.96, 0xd4d8dc, solid)
    for (const ry of [1.8, 3.6, 5.4, 7.2, 9.0, 10.8]) {
      b.pipe(cx, ry, cz, cx, ry + 0.05, cz, 2.02, 0x7c848c, steel)
    }
  }
  // Dramatic high slatted steel & glass roof spanning OO Plaza at y = 11.8 m (supporting OAZO tower above y = 14 m!)
  for (let gx = oz.x0; gx <= oz.x1; gx += 6.2) b.block(gx, 11.8, -157, 0.26, 0.44, 54, 0x454e56, steel)
  for (let gz = oz.z0; gz <= oz.z1; gz += 6.0) b.block(-166, 11.8, gz, 56, 0.44, 0.26, 0x454e56, steel)
  b.block(-166, 12.15, -157, 55.6, 0.08, 53.6, 0xf2f7ff, glow)
  // North exterior facade raised above 5.4 m (opening 1F seamlessly north into Otemachi Forest!) + South full wall
  b.block(-166, 9.7, oz.z0 - 0.28, 56.6, 8.6, 0.52, 0xd6d2c8, solid)
  b.block(-166, 7.0, oz.z1 + 0.28, 56.6, 14.0, 0.52, 0xd6d2c8, solid)
  for (const fx of [oz.x1 + 0.28, oz.x0 - 0.28]) {
    b.block(fx, 9.7, -157, 0.52, 8.6, 54.6, 0xd6d2c8, solid)
    b.block(fx + (fx > -166 ? 0.3 : -0.3), 5.6, -146, 0.22, 1.72, 8.4, 0x1e6e8c, steel)
    atlas.addWall(fx + (fx > -166 ? 0.43 : -0.43), 5.6, -146, 7.8, 1.56, fx > -166 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 0, 1024, 240)
  }
  // Maruzen Flagship Bookstore & B1 Book Gallery Pavilions (strictly inside nakadoriOazoForumObstacles!)
  for (const blk of nakadoriOazoForumObstacles) {
    const bx = (blk.x0 + blk.x1) * 0.5
    const bz = (blk.z0 + blk.z1) * 0.5
    const bw = blk.x1 - blk.x0
    const bd = blk.z1 - blk.z0
    const bh = blk.height ?? 3.7
    b.block(bx, blk.y + bh * 0.5, bz, bw - 0.08, bh, bd - 0.08, 0x261e18, solid)
    b.block(bx, blk.y + bh - 0.28, bz, bw - 0.04, 0.46, bd - 0.04, 0x18385c, solid)
    atlas.addWall(bx, blk.y + 1.7, blk.z1 - 0.01, Math.min(bw - 1.2, 10.6), 2.6, 0, 0, 260, 1024, 380)
    atlas.addWall(blk.x1 - 0.01, blk.y + 1.7, bz, Math.min(bd - 1.0, 7.6), 2.6, Math.PI * 0.5, 0, 260, 1024, 380)
  }

  // ===========================================================================
  // 3. MITSUBISHI ICHIGOKAN MUSEUM & MARUNOUCHI BRICK SQUARE (y = 0)
  // ===========================================================================
  // Lush evening-lit Ichigokan Garden Courtyard (strictly inside ICHIGOKAN_GARDEN!)
  {
    const g = ICHIGOKAN_GARDEN
    const gx = (g.x0 + g.x1) * 0.5
    const gz = (g.z0 + g.z1) * 0.5
    const gw = g.x1 - g.x0
    const gd = g.z1 - g.z0
    b.block(gx, 0.24, gz, gw - 0.06, 0.48, gd - 0.06, 0xcac2b4, solid)
    b.block(gx, 0.50, gz, gw - 0.65, 0.08, gd - 0.65, 0x3b6032, solid)
    b.block(gx, 0.14, g.z0 + 0.04, gw - 0.4, 0.04, 0.05, 0xffe4a8, glow)
    b.block(g.x0 + 0.04, 0.14, gz, 0.05, 0.04, gd - 0.4, 0xffe4a8, glow)
    for (const [tx, tz] of [
      [-174, 204],
      [-164, 204],
      [-174, 214],
      [-164, 214],
    ] as const) {
      b.pipe(tx, 0.5, tz, tx, 3.8, tz, 0.2, 0x4b3b2d, solid)
      b.dot(tx, 5.0, tz, 3.2, 2.8, 3.2, 0x467238, solid, true)
      b.dot(tx, 0.56, tz, 0.22, 0.08, 0.22, 0xffe4a0, glow)
    }
  }
  // Iconic 1894 Josiah Conder Red-Brick Queen Anne Revival Museum Facade framing Brick Square South & North edges!
  const ichiBrick = 0x8a3428
  b.block(-165, 7.5, bs.z1 + 0.34, 58.6, 15.0, 0.64, ichiBrick, solid)
  b.block(-165, 7.5, bs.z0 - 0.34, 58.6, 15.0, 0.64, ichiBrick, solid)
  for (const wy of [4.8, 9.6, 14.6]) {
    b.block(-165, wy, bs.z1 + 0.01, 58.6, 0.55, 0.14, 0xefe9dd, solid)
    b.block(-165, wy, bs.z0 - 0.01, 58.6, 0.55, 0.14, 0xefe9dd, solid)
  }
  // Steep dark slate Queen Anne pitched roof accent crowning Mitsubishi Ichigokan Museum
  b.block(-165, 16.4, bs.z1 + 1.4, 58.6, 2.8, 2.8, 0x262b32, steel)
  // Crisp Mitsubishi Ichigokan Museum & Brick Square luminous showcase along South & North red-brick walls
  atlas.addWall(-165, 2.35, bs.z1 - 0.01, 10.6, 3.6, Math.PI, 1024, 260, 1024, 380)
  atlas.addWall(-165, 2.35, bs.z0 + 0.01, 10.6, 3.6, 0, 1024, 260, 1024, 380)

  // ===========================================================================
  // 4. TOKYO INTERNATIONAL FORUM — RAFAEL VINOLY SCULPTURAL GLASS HALL (B1 + 1F)
  // ===========================================================================
  const forumRamps = nakadoriOazoForumRamps.filter((r) => r.from.z > 0).map((r) => rampWellCut(r, 0.24, 0.72))
  // B1 Ceilings (Forum B1 Concourse + Art Road South B1 Link!)
  for (const t of subtractBoxes({ x0: fm.x0, z0: fm.z0, x1: fm.x1, z1: 246 }, forumRamps)) {
    b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xe4e8ec, solid)
  }
  b.block(-53, -1.96, 196, 30, 0.18, 20, 0xe4e8ec, solid)
  for (const lz of [196, 222, 238]) {
    for (const s of subtractBoxes({ x0: fm.x0 + 2, z0: lz - 0.22, x1: fm.x1 - 2, z1: lz + 0.22 }, forumRamps)) {
      if (s.x1 - s.x0 < 1.5) continue
      b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.08, 0.42, 0x3b444e, steel)
      b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, 0xf2f8ff, glow)
    }
  }
  // Forum B1 Perimeter walls (opening west z:[186,206] into Brick Square/Nijubashimae B1, north into TOKIA B1, & full south x:[-136,-86] into Yurakucho Y18 B1!)
  b.block(fm.x0 - 0.24, -4.0, 226.12, 0.28, 4.1, 40.24, 0xdfe4ea, solid)
  b.block(-133, -4.0, 185.76, 6.2, 4.1, 0.28, 0xdfe4ea, solid)
  b.block(-76.88, -4.0, 246.24, 18.24, 4.1, 0.28, 0xdfe4ea, solid)
  b.block(fm.x1 + 0.24, -4.0, 226, 0.28, 4.1, 40.4, 0xdfe4ea, solid)
  b.block(-63, -4.0, 185.76, 10.4, 4.1, 0.28, 0xdfe4ea, solid)
  b.block(-53, -4.0, 206.24, 30.4, 4.1, 0.28, 0xdfe4ea, solid)
  b.block(-37.76, -4.0, 196, 0.28, 4.1, 20.4, 0xdfe4ea, solid)
  // Yurakucho Station (Y18 / JR) Direction Sign mounted cleanly on South-East flanking wall (x = -77, z = 246.04) leaving portal wide open!
  atlas.addWall(-77, -3.95, 246.04, 5.2, 3.6, Math.PI, 1380, 680, 640, 480)
  // Open overhead Tokyo International Forum B1 Banner at x = -68.1, z = 196
  b.block(-68.1, -2.55, 196, 0.22, 0.88, 6.2, 0x102438, steel)
  atlas.addWall(-67.96, -2.55, 196, 5.4, 0.78, Math.PI * 0.5, 1024, 0, 1024, 240)
  atlas.addWall(-68.24, -2.55, 196, 5.4, 0.78, -Math.PI * 0.5, 1024, 0, 1024, 240)

  // 1F Soaring 30 m Sculptural Boat-Hull Glass Hall (matching 1f_tokyo_intl_forum_02.jpg!)
  const hullWhite = 0xebeff2
  // Monumental glazed curtain walls on North (1F open y:[0,5] into TOKIA!), East, South (West opens z:[186,236] into Brick Square!)
  b.block(-102, 17.5, fm.z0 - 0.28, 68.4, 25.0, 0.14, 0x8cb8cc, glass)
  b.block(-133, 2.5, fm.z0 - 0.28, 6.4, 5.0, 0.14, 0x8cb8cc, glass)
  b.block(-102, 15.0, fm.z1 + 0.28, 68.4, 30.0, 0.14, 0x8cb8cc, glass)
  b.block(fm.x1 + 0.28, 15.0, 221, 0.14, 30.0, 70.4, 0x8cb8cc, glass)
  b.block(fm.x0 - 0.28, 17.5, 221, 0.14, 25.0, 70.4, 0x8cb8cc, glass)
  b.block(fm.x0 - 0.28, 2.5, 246, 0.14, 5.0, 20.4, 0x8cb8cc, glass)
  // Signature Rafael Viñoly white architectural steel diagrid vertical ribs & vaulted boat-hull ceiling trusses!
  for (let gz = fm.z0; gz <= fm.z1; gz += 10) {
    b.block(fm.x1 + 0.24, 15.0, gz, 0.42, 30.0, 0.42, hullWhite, steel)
    if (gz >= 236) b.block(fm.x0 - 0.24, 15.0, gz, 0.42, 30.0, 0.42, hullWhite, steel)
    else b.block(fm.x0 - 0.24, 17.5, gz, 0.42, 25.0, 0.42, hullWhite, steel)
    // Dramatic vaulted double-chord boat-keel roof truss overhead at y = 26..31.5 m
    b.pipe(fm.x0, 28.4, gz, -102, 31.2, gz, 0.42, hullWhite, steel)
    b.pipe(-102, 31.2, gz, fm.x1, 28.4, gz, 0.42, hullWhite, steel)
    b.pipe(fm.x0, 25.8, gz, -102, 27.6, gz, 0.3, hullWhite, steel)
    b.pipe(-102, 27.6, gz, fm.x1, 25.8, gz, 0.3, hullWhite, steel)
    // Truss web struts & diagonal cables linking upper and lower hull chords
    for (const ux of [-124, -112, -92, -80]) {
      b.pipe(ux, 26.6, gz, ux, 29.8, gz, 0.18, hullWhite, steel)
    }
  }
  // Horizontal curtain-wall mullion rings & boat-hull longitudinal steel purlins
  for (const hy of [10, 18, 25]) {
    b.block(-102, hy, fm.z1 + 0.24, 68.4, 0.26, 0.28, hullWhite, steel)
    b.block(fm.x1 + 0.24, hy, 221, 0.28, 0.26, 70.4, hullWhite, steel)
    b.block(fm.x0 - 0.24, hy, 221, 0.28, 0.26, 70.4, hullWhite, steel)
  }
  for (const lx of [-122, -102, -82]) {
    b.pipe(lx, lx === -102 ? 31.0 : 29.6, fm.z0, lx, lx === -102 ? 31.0 : 29.6, fm.z1, lx === -102 ? 0.65 : 0.36, hullWhite, steel)
  }
  b.block(-102, 30.2, 221, 0.34, 0.12, 68, 0xeef6ff, glow)
  b.block(-102, 27.3, 221, 0.26, 0.08, 68, 0xfff0d4, glow)
  // Iconic Suspended Glass Skybridges spanning across the 30 m Glass Hall at y = 13.5 m & y = 21.5 m (matching 1f_tokyo_intl_forum_02.jpg!)
  for (const [sy, sz] of [
    [13.5, 206],
    [21.5, 232],
  ] as const) {
    b.block(-102, sy, sz, 68.0, 0.45, 3.6, hullWhite, steel)
    b.block(-102, sy + 1.25, sz - 1.75, 68.0, 2.1, 0.08, 0x94c2d4, glass)
    b.block(-102, sy + 1.25, sz + 1.75, 68.0, 2.1, 0.08, 0x94c2d4, glass)
    b.block(-102, sy - 0.28, sz, 66.0, 0.08, 0.22, 0xfff0d0, glow)
  }
  // Tokyo International Forum 1F Portal Banner at West entry (x = -136.3, y = 5.4, facing -X into Brick Square!)
  b.block(fm.x0 - 0.38, 5.4, 211, 0.22, 1.72, 8.6, 0x102438, steel)
  atlas.addWall(fm.x0 - 0.52, 5.4, 211, 8.0, 1.56, -Math.PI * 0.5, 1024, 0, 1024, 240)
  // 1F Glass Hall Information Desk (strictly inside FORUM_INFO_DESK!)
  {
    const d = FORUM_INFO_DESK
    const dx = (d.x0 + d.x1) * 0.5
    const dz = (d.z0 + d.z1) * 0.5
    b.block(dx, 0.52, dz, 11.6, 1.04, 5.6, 0xe8edf2, solid)
    b.block(dx, 1.05, dz, 11.8, 0.06, 5.8, 0x263240, steel)
    b.block(dx, 0.12, dz, 11.2, 0.08, 5.2, 0xdcf0ff, glow)
  }

  // Interactive Benches across Nakadori, Brick Square & Tokyo International Forum
  for (const bench of nakadoriBenches) {
    b.block(bench.x, 0.42, bench.z, 3.5, 0.08, 0.62, 0xa87a4e, solid, bench.yaw)
    b.block(bench.x, 0.2, bench.z, 2.9, 0.36, 0.44, 0x363b42, steel, bench.yaw)
    b.block(bench.x, 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildWestDistrictTexture()
  root.add(atlas.build(tex, 'Tokyo Marunouchi Nakadori, OAZO & Intl Forum Atlas'))

  return (pos: Pos) => {
    root.visible = pos.y > -11.5
  }
}
