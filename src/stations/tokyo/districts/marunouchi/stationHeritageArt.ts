import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  HERITAGE_WINGS,
  heritageBenches,
  heritagePavilions,
  stationHeritageRamps,
  type HeritagePavilion,
} from './stationHeritageLayout.ts'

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

class HeritageAtlas {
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

function drawExposed1914Brick(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  seed: number,
) {
  c.fillStyle = '#aba092'
  c.fillRect(x0, y0, w, h)
  const tones = ['#8a3b2c', '#7a3124', '#984434', '#6d2b20', '#923f30', '#7e3528']
  let s = seed
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
  const bw = 28
  const bh = 11
  for (let row = 0; row * bh < h; row++) {
    const off = (row % 2) * (bw * 0.5)
    for (let col = -1; col * bw < w + bw; col++) {
      const px = x0 + col * bw + off
      const py = y0 + row * bh
      if (px + bw < x0 || px > x0 + w) continue
      c.fillStyle = tones[Math.floor(next() * tones.length)]
      c.fillRect(Math.max(x0, px + 1), py + 1, Math.min(bw - 2, x0 + w - px - 1), bh - 2)
    }
  }
}

function buildHeritageTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#201c18'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 240] The Tokyo Station Hotel Classic Gold-on-Navy Entrance Plaque
    {
      c.fillStyle = '#182230'
      c.fillRect(0, 0, 1024, 240)
      c.strokeStyle = '#d4af68'
      c.lineWidth = 8
      c.strokeRect(18, 18, 988, 204)
      label(c, 'THE TOKYO STATION HOTEL', 512, 92, 54, '#f6e4b8', 850, 'center', 920)
      label(c, '東京ステーションホテル  ·  ESTABLISHED 1915  ·  IMPORTANT CULTURAL PROPERTY', 512, 166, 25, '#d4c29a', 650, 'center', 920)
    }

    // 2. [1024, 0, 1024, 240] Tokyo Station Gallery Heritage Entrance Plaque
    {
      const x = 1024
      c.fillStyle = '#241a18'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#a83e2e'
      c.fillRect(x, 0, 1024, 14)
      c.fillRect(x, 226, 1024, 14)
      label(c, 'TOKYO STATION GALLERY', x + 512, 92, 56, '#ffffff', 850, 'center', 920)
      label(c, '東京ステーションギャラリー  ·  1914 EXPOSED RED-BRICK EXHIBITION HALLS', x + 512, 168, 25, '#f2d0c4', 650, 'center', 920)
    }

    // 3. [0, 260, 1024, 580] Exposed 1914 Red-Brick Museum Gallery Wall + Spotlighted Framed Works (matching 1f_3f_tokyo_station_gallery_02.jpg!)
    {
      const y = 260
      drawExposed1914Brick(c, 0, y, 1024, 580, 1914)
      // Dramatic warm museum ceiling spotlights washing down onto the 3 framed works
      for (const sx of [210, 512, 814]) {
        const g = c.createRadialGradient(sx, y + 40, 20, sx, y + 260, 260)
        g.addColorStop(0, 'rgba(255,244,214,0.48)')
        g.addColorStop(1, 'rgba(255,220,170,0)')
        c.fillStyle = g
        c.fillRect(sx - 250, y, 500, 540)
      }
      // Three curated architectural & railway art frames mounted cleanly over the 1914 brick
      const drawFrame = (fx: number, fy: number, fw: number, fh: number, bg: string, title: string, accent: string) => {
        c.fillStyle = '#221c18'
        c.fillRect(fx - 12, fy - 12, fw + 24, fh + 24)
        c.fillStyle = '#f5f2ea'
        c.fillRect(fx, fy, fw, fh)
        c.fillStyle = bg
        c.fillRect(fx + 22, fy + 22, fw - 44, fh - 68)
        c.strokeStyle = accent
        c.lineWidth = 4
        // Architectural elevation line motif inside frame
        c.beginPath()
        c.arc(fx + fw / 2, fy + fh * 0.45, 42, Math.PI, 0)
        c.lineTo(fx + fw / 2 + 42, fy + fh - 56)
        c.lineTo(fx + fw / 2 - 42, fy + fh - 56)
        c.closePath()
        c.stroke()
        c.strokeRect(fx + 38, fy + 40, fw - 76, fh - 104)
        label(c, title, fx + fw / 2, fy + fh - 22, 18, '#3a322a', 750, 'center', fw - 24)
      }
      drawFrame(88, y + 128, 244, 300, '#1e3550', '1914 TATSUNO BLUEPRINT', '#d8ecff')
      drawFrame(386, y + 108, 252, 332, '#8b3226', 'MARUNOUCHI DOME STUDY', '#ffe6b0')
      drawFrame(692, y + 128, 244, 300, '#2a3630', 'TAISHO RAIL HERITAGE', '#e8d8b0')
      // Dark gallery baseboard skirting
      c.fillStyle = '#262220'
      c.fillRect(0, y + 544, 1024, 36)
    }

    // 4. [1024, 260, 1024, 580] The Tokyo Station Hotel European Cream Boiserie Wainscoting + Brass Sconces + Heritage Paintings
    {
      const x = 1024
      const y = 260
      // Upper taupe-champagne plaster wall + lower cream wainscoting panels (matching kajima_hotel01_atrium.jpg!)
      c.fillStyle = '#b99c74'
      c.fillRect(x, y, 1024, 220)
      c.fillStyle = '#e8dfc9'
      c.fillRect(x, y + 220, 1024, 360)
      // Crown cornice & chair rail molding
      c.fillStyle = '#f5efe2'
      c.fillRect(x, y, 1024, 24)
      c.fillRect(x, y + 212, 1024, 18)
      c.fillStyle = '#9a8364'
      c.fillRect(x, y + 230, 1024, 4)
      // Repeating classical recessed wainscoting frames
      for (let i = 0; i < 6; i++) {
        const px = x + 32 + i * 164
        c.strokeStyle = '#c4b698'
        c.lineWidth = 6
        c.strokeRect(px, y + 258, 132, 260)
        c.strokeStyle = '#f7f2e8'
        c.lineWidth = 3
        c.strokeRect(px + 8, y + 266, 116, 244)
      }
      // Framed gold-leaf European heritage artwork + glowing twin wall sconces
      for (const cx of [x + 256, x + 768]) {
        c.fillStyle = '#c89e4c'
        c.fillRect(cx - 118, y + 48, 236, 146)
        const ag = c.createLinearGradient(cx - 104, y + 60, cx + 104, y + 182)
        ag.addColorStop(0, '#30445c')
        ag.addColorStop(0.6, '#8e5c42')
        ag.addColorStop(1, '#e6bd82')
        c.fillStyle = ag
        c.fillRect(cx - 106, y + 60, 212, 122)
        // Warm glowing sconce halos flanking the artwork
        for (const s of [-152, 152]) {
          const sg = c.createRadialGradient(cx + s, y + 120, 6, cx + s, y + 120, 56)
          sg.addColorStop(0, 'rgba(255,244,200,0.92)')
          sg.addColorStop(1, 'rgba(255,212,130,0)')
          c.fillStyle = sg
          c.fillRect(cx + s - 56, y + 64, 112, 112)
          c.fillStyle = '#fff5d8'
          c.fillRect(cx + s - 10, y + 100, 20, 38)
        }
      }
    }

    // 5. [0, 880, 1024, 580] Carved Limestone Fireplace & Gilt Mirror (matching 1f_4f_kajima_hotel01_atrium.jpg!)
    {
      const y = 880
      c.fillStyle = '#e5dcc6'
      c.fillRect(0, y, 1024, 580)
      // Flanking wall sconces
      for (const sx of [170, 854]) {
        const sg = c.createRadialGradient(sx, y + 190, 10, sx, y + 190, 110)
        sg.addColorStop(0, 'rgba(255,244,204,0.95)')
        sg.addColorStop(1, 'rgba(255,204,116,0)')
        c.fillStyle = sg
        c.fillRect(sx - 110, y + 80, 220, 220)
        c.fillStyle = '#fff6dc'
        c.fillRect(sx - 18, y + 150, 36, 72)
        c.strokeStyle = '#9c7840'
        c.lineWidth = 6
        c.beginPath()
        c.arc(sx, y + 244, 16, 0, Math.PI * 2)
        c.stroke()
      }
      // Tall gilded mirror above the mantel
      c.fillStyle = '#c89b44'
      c.fillRect(272, y + 26, 480, 276)
      const mg = c.createLinearGradient(294, y + 48, 730, y + 280)
      mg.addColorStop(0, '#c8bfa8')
      mg.addColorStop(0.5, '#efe8d8')
      mg.addColorStop(1, '#b5a990')
      c.fillStyle = mg
      c.fillRect(294, y + 48, 436, 232)
      // Carved golden-ochre travertine mantelpiece & arched hearth
      c.fillStyle = '#b48a54'
      c.fillRect(216, y + 320, 592, 46)
      c.fillStyle = '#a47a46'
      c.fillRect(244, y + 366, 536, 214)
      c.fillStyle = '#241c18'
      c.beginPath()
      c.arc(512, y + 478, 118, Math.PI, 0)
      c.lineTo(630, y + 580)
      c.lineTo(394, y + 580)
      c.closePath()
      c.fill()
      // Subtle warm ember hearth glow inside fireplace
      const fg = c.createRadialGradient(512, y + 540, 12, 512, y + 520, 110)
      fg.addColorStop(0, 'rgba(255,190,88,0.92)')
      fg.addColorStop(0.55, 'rgba(220,108,36,0.5)')
      fg.addColorStop(1, 'rgba(40,20,12,0)')
      c.fillStyle = fg
      c.fillRect(394, y + 420, 236, 160)
    }

    // 6. [1024, 880, 1024, 580] Heritage Museum Shop / Hotel Concierge Marble Counter & Illuminated Art Vitrine
    {
      const x = 1024
      const y = 880
      c.fillStyle = '#281e1a'
      c.fillRect(x, y, 1024, 580)
      // Golden geometric lattice screen behind concierge desk (matching kajima_hotel01_atrium.jpg!)
      c.strokeStyle = '#c8a052'
      c.lineWidth = 6
      for (let i = 0; i < 6; i++) {
        for (let r = 0; r < 3; r++) {
          c.beginPath()
          c.ellipse(x + 112 + i * 160, y + 110 + r * 110, 48, 42, 0, 0, Math.PI * 2)
          c.stroke()
        }
      }
      // White marble & dark walnut reception counter
      c.fillStyle = '#f2ede0'
      c.fillRect(x + 64, y + 368, 896, 36)
      c.fillStyle = '#3b241a'
      c.fillRect(x + 84, y + 404, 856, 176)
      label(c, 'CONCIERGE  ·  ARCHIVE GALLERY  ·  SINCE 1915', x + 512, y + 492, 34, '#f0d8a8', 750, 'center', 800)
    }
  })
}

export function stationHeritageArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Marunouchi 1914 Heritage Interiors (Hotel & Gallery)'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new HeritageAtlas(2048, 2048)

  const g1 = HERITAGE_WINGS.gallery1f
  const h1 = HERITAGE_WINGS.hotel1f

  // ===========================================================================
  // 1. 1F & 2F CEILINGS, COFFERED HOTEL CHANDELIERS & GALLERY SPOTLIGHT TRACKS
  // ===========================================================================
  const gallery1fCuts: Box2D[] = [rampWellCut(stationHeritageRamps[0], 0.24, 0.72)]
  const hotel1fCuts: Box2D[] = [rampWellCut(stationHeritageRamps[1], 0.24, 0.72)]

  // 1F Ceilings (y = 5.14 m, cleanly cut around each wing's grand 1F->2F staircase!)
  for (const t of subtractBoxes(g1, gallery1fCuts)) {
    b.block((t.x0 + t.x1) * 0.5, 5.14, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0x3b3634, solid)
  }
  for (const t of subtractBoxes(h1, hotel1fCuts)) {
    b.block((t.x0 + t.x1) * 0.5, 5.14, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xf2eadc, solid)
  }
  // 1F Entrance Arch & Plaza Portal Ceilings (y = 5.14 m)
  for (const arch of [
    HERITAGE_WINGS.gallery1fDomeArch,
    HERITAGE_WINGS.gallery1fPlazaPortal,
    HERITAGE_WINGS.hotel1fDomeArch,
    HERITAGE_WINGS.hotel1fPlazaPortal,
  ]) {
    b.block(
      (arch.x0 + arch.x1) * 0.5,
      5.14,
      (arch.z0 + arch.z1) * 0.5,
      arch.x1 - arch.x0 + 0.4,
      0.18,
      arch.z1 - arch.z0 + 0.4,
      arch.z0 < 0 ? 0x3b3634 : 0xf2eadc,
      solid,
    )
  }

  // 2F Grand High Ceilings (y = 11.45 m, clearing cameraCeilings 10.55 m with chandeliers & gallery tracks at y = 10.7..11.2!)
  b.block((g1.x0 + g1.x1) * 0.5, 11.48, (g1.z0 + g1.z1) * 0.5, g1.x1 - g1.x0 + 0.6, 0.24, g1.z1 - g1.z0 + 0.6, 0x2c2928, solid)
  b.block((h1.x0 + h1.x1) * 0.5, 11.48, (h1.z0 + h1.z1) * 0.5, h1.x1 - h1.x0 + 0.6, 0.24, h1.z1 - h1.z0 + 0.6, 0xf4ecde, solid)
  // 2F Dome Balcony Archway Ceilings (y = 11.35 m, extending out to |z| = 119.5 under the dome 3F drum!)
  b.block(-14, 11.35, -122.2, 7.6, 0.24, 5.8, 0x363230, solid)
  b.block(-14, 11.35, 122.2, 7.6, 0.24, 5.8, 0xf4ecde, solid)

  // --- Hotel 1F & 2F European Coffered Ceiling Beams, Golden Coves & Sparkling Crystal Chandeliers ---
  const addHotelCofferedCeiling = (baseY: number, cuts: readonly Box2D[]) => {
    const cy = baseY + 4.92
    // Perimeter warm golden cove lighting bands
    for (const cz of [128, 162]) {
      for (const s of subtractBoxes({ x0: -20.5, z0: cz - 0.16, x1: -3.5, z1: cz + 0.16 }, cuts)) {
        b.block((s.x0 + s.x1) * 0.5, cy, cz, s.x1 - s.x0, 0.06, 0.24, 0xffdf94, glow)
      }
    }
    for (const cx of [-20.5, -3.5]) {
      for (const s of subtractBoxes({ x0: cx - 0.16, z0: 128, x1: cx + 0.16, z1: 162 }, cuts)) {
        b.block(cx, cy, (s.z0 + s.z1) * 0.5, 0.24, 0.06, s.z1 - s.z0, 0xffdf94, glow)
      }
    }
    // Coffered cream ribs
    for (const gz of [134, 146, 158]) {
      for (const s of subtractBoxes({ x0: -21.5, z0: gz - 0.22, x1: -2.5, z1: gz + 0.22 }, cuts)) {
        b.block((s.x0 + s.x1) * 0.5, cy + 0.12, gz, s.x1 - s.x0, 0.24, 0.36, 0xeae0cc, solid)
      }
    }
    // Tiered sparkling brass & crystal chandeliers along the grand central nave (x = -14)
    for (const cz of [134, 146, 158]) {
      b.pipe(-14, cy + 0.2, cz, -14, cy - 0.55, cz, 0.1, 0xc8a052, steel)
      b.block(-14, cy - 0.32, cz, 2.3, 0.22, 2.3, 0xc8a052, steel)
      b.block(-14, cy - 0.44, cz, 2.1, 0.28, 2.1, 0xfff6e0, glow)
      b.block(-14, cy - 0.68, cz, 1.3, 0.24, 1.3, 0xfff2cc, glow)
    }
  }
  addHotelCofferedCeiling(0, hotel1fCuts)
  addHotelCofferedCeiling(6, [])

  // --- Gallery 1F & 2F Museum Track Spotlights ---
  const addGalleryTracks = (baseY: number, cuts: readonly Box2D[]) => {
    const cy = baseY + 4.94
    for (const lx of [-18.5, -13.5, -8.5]) {
      for (const s of subtractBoxes({ x0: lx - 0.12, z0: -162, x1: lx + 0.12, z1: -128 }, cuts)) {
        if (s.z1 - s.z0 < 1.8) continue
        b.block(lx, cy, (s.z0 + s.z1) * 0.5, 0.18, 0.1, s.z1 - s.z0, 0x22262b, steel)
        b.block(lx, cy - 0.06, (s.z0 + s.z1) * 0.5, 0.08, 0.03, s.z1 - s.z0 - 0.3, 0xfff0d4, glow)
      }
    }
  }
  addGalleryTracks(0, gallery1fCuts)
  addGalleryTracks(6, [])

  // ===========================================================================
  // 2. INTERIOR ARCHITECTURAL WALL DRESSING (1914 EXPOSED BRICK vs EUROPEAN BOISERIE)
  // Strictly mounted outside walkable bounds x:[-22,-2], |z|:[125,165]!
  // ===========================================================================
  for (const ly of [0, 6]) {
    const wallY = ly + 2.48
    const wallH = 4.96
    // --- TOKYO STATION GALLERY (North Wing, z:[-165,-125]): Authentic 1914 Exposed Brick & Framed Exhibitions ---
    // Far North End Wall (z = -165.12)
    atlas.addWall(-12, wallY, -165.12, 19.6, wallH, 0, 0, 260, 1024, 580)
    // East Wall (x = -1.88, facing West)
    for (const wz of [-155, -135]) {
      atlas.addWall(-1.88, wallY, wz, 19.6, wallH, -Math.PI * 0.5, 0, 260, 1024, 580)
    }
    // West Wall (x = -22.12, facing East; open across z:[-150,-142] on 1F for Plaza Entrance Portal!)
    if (ly === 0) {
      atlas.addWall(-22.12, wallY, -157.5, 14.8, wallH, Math.PI * 0.5, 0, 260, 1024, 580)
      atlas.addWall(-22.12, wallY, -133.5, 16.8, wallH, Math.PI * 0.5, 0, 260, 1024, 580)
    } else {
      for (const wz of [-155, -135]) {
        atlas.addWall(-22.12, wallY, wz, 19.6, wallH, Math.PI * 0.5, 0, 260, 1024, 580)
      }
    }
    // South Dome-side interior cheeks flanking the x:[-17.4,-10.6] Dome Archway (z = -124.88)
    atlas.addWall(-19.8, wallY, -124.88, 4.4, wallH, Math.PI, 0, 260, 512, 580)
    atlas.addWall(-6.2, wallY, -124.88, 8.4, wallH, Math.PI, 0, 260, 1024, 580)

    // --- THE TOKYO STATION HOTEL (South Wing, z:[125,165]): European Classic Boiserie & Gilded Artwork ---
    // Far South End Wall (z = 165.12)
    atlas.addWall(-12, wallY, 165.12, 19.6, wallH, Math.PI, 1024, 260, 1024, 580)
    // East Wall (x = -1.88, facing West)
    for (const wz of [135, 155]) {
      atlas.addWall(-1.88, wallY, wz, 19.6, wallH, -Math.PI * 0.5, 1024, 260, 1024, 580)
    }
    // West Wall (x = -22.12, facing East; open across z:[142,150] on 1F for Porte-Cochère Portal!)
    if (ly === 0) {
      atlas.addWall(-22.12, wallY, 133.5, 16.8, wallH, Math.PI * 0.5, 1024, 260, 1024, 580)
      atlas.addWall(-22.12, wallY, 157.5, 14.8, wallH, Math.PI * 0.5, 1024, 260, 1024, 580)
    } else {
      for (const wz of [135, 155]) {
        atlas.addWall(-22.12, wallY, wz, 19.6, wallH, Math.PI * 0.5, 1024, 260, 1024, 580)
      }
    }
    // North Dome-side interior cheeks flanking the x:[-17.4,-10.6] Dome Archway (z = 124.88)
    atlas.addWall(-19.8, wallY, 124.88, 4.4, wallH, 0, 1024, 260, 512, 580)
    atlas.addWall(-6.2, wallY, 124.88, 8.4, wallH, 0, 1024, 260, 1024, 580)
  }

  // ===========================================================================
  // 3. GRAND ENTRANCE PLAQUES & BRONZE CANOPIES (1F Plaza Portals & Dome Archways)
  // ===========================================================================
  // West Plaza Exterior Entrance Canopies & Glowing Signs (strictly at y = 4.65..5.2 m, > 4.4 m headroom!)
  // Tokyo Station Gallery North Plaza Entrance (x = -24.6, z = -146)
  b.block(-25.1, 4.62, -146, 2.2, 0.22, 8.8, 0x262426, steel)
  b.block(-25.1, 4.48, -146, 1.9, 0.04, 8.2, 0xffe4b4, glow)
  b.block(-26.22, 4.78, -146, 0.14, 1.12, 7.6, 0x241a18, steel)
  atlas.addWall(-26.32, 4.78, -146, 7.2, 0.96, -Math.PI * 0.5, 1024, 0, 1024, 240)
  // Interior North Dome Entrance Arch Header (z = -122.82, double-sided facing both North Dome & Gallery!)
  b.block(-14, 4.45, -122.82, 6.8, 1.02, 0.18, 0x241a18, steel)
  atlas.addWall(-14, 4.45, -122.71, 6.4, 0.88, 0, 1024, 0, 1024, 240)
  atlas.addWall(-14, 4.45, -122.93, 6.4, 0.88, Math.PI, 1024, 0, 1024, 240)

  // The Tokyo Station Hotel South Plaza Porte-Cochère Canopy (x = -24.6, z = 146)
  b.block(-25.1, 4.62, 146, 2.2, 0.22, 8.8, 0x1e2632, steel)
  b.block(-25.1, 4.48, 146, 1.9, 0.04, 8.2, 0xffe8b8, glow)
  b.block(-26.22, 4.78, 146, 0.14, 1.12, 7.6, 0x182230, steel)
  atlas.addWall(-26.32, 4.78, 146, 7.2, 0.96, -Math.PI * 0.5, 0, 0, 1024, 240)
  // Interior South Dome Entrance Arch Header (z = 122.82, double-sided facing both South Dome & Hotel Lobby!)
  b.block(-14, 4.45, 122.82, 6.8, 1.02, 0.18, 0x182230, steel)
  atlas.addWall(-14, 4.45, 122.71, 6.4, 0.88, Math.PI, 0, 0, 1024, 240)
  atlas.addWall(-14, 4.45, 122.93, 6.4, 0.88, 0, 0, 0, 1024, 240)

  // ===========================================================================
  // 4. 2F DOME OVERLOOK BALCONY APRONS & ORNAMENTAL WROUGHT-IRON BALUSTRADES
  // Bridges cleanly from walkable balcony edge |z| = 119.5 out to dome inner ring |z| = 118.9!
  // ===========================================================================
  for (const dir of [-1, 1] as const) {
    const zApron = dir * 119.18
    const zRail = dir * 119.12
    const isHotel = dir > 0
    // Marble floor slab extension strictly BELOW y = 6.0 (y = 5.80..5.96)
    b.block(-14, 5.88, zApron, 7.4, 0.16, 0.72, 0xefe9db, solid)
    // Ornate dark wrought-iron balustrade + brass top handrail at y = 6.0..7.14 (outside walkable |z| >= 119.5!)
    b.block(-14, 6.56, zRail, 7.0, 1.02, 0.05, 0x94b8c4, glass)
    b.block(-14, 7.12, zRail, 7.1, 0.08, 0.12, 0xc8a052, steel)
    b.block(-14, 6.08, zRail, 7.1, 0.14, 0.12, 0x262c32, steel)
    for (let rx = -17.4; rx <= -10.6; rx += 0.85) {
      b.block(rx, 6.58, zRail, 0.055, 1.06, 0.055, 0x262c32, steel)
    }
    // Side stone pilasters framing the 2F Dome Balcony portal (strictly outside x:[-17.4,-10.6]!) + heritage reveal panels!
    for (const [sx, faceRot, offset] of [
      [-17.65, Math.PI * 0.5, 0.24],
      [-10.35, -Math.PI * 0.5, -0.24],
    ] as const) {
      b.block(sx, 8.65, dir * 122.0, 0.44, 5.3, 5.4, 0xebe4d4, solid)
      atlas.addWall(sx + offset, 8.48, dir * 122.0, 5.0, 4.96, faceRot, isHotel ? 1024 : 0, 260, 512, 580)
    }
  }

  // ===========================================================================
  // 5. INTERIOR PAVILIONS (FIREPLACE, CONCIERGE, MUSEUM SHOP, CURATORIAL WALL)
  // Strictly inside heritagePavilions bounds!
  // ===========================================================================
  function dressPavilion(p: HeritagePavilion) {
    const cx = (p.x0 + p.x1) * 0.5
    const cz = (p.z0 + p.z1) * 0.5
    const w = p.x1 - p.x0
    const d = p.z1 - p.z0
    const h = p.height ?? 3.4
    if (p.theme === 'hotel-fireplace') {
      b.block(cx, p.y + h * 0.5, cz, w - 0.08, h, d - 0.08, 0xe4dac4, solid)
      b.block(cx, p.y + h - 0.18, cz, w - 0.02, 0.28, d - 0.02, 0xf2ead8, solid)
      // Carved travertine fireplace & gilded mirror facing East into the 1F Hotel Lounge!
      atlas.addWall(p.x1 - 0.01, p.y + 2.15, cz, d - 0.4, 4.1, Math.PI * 0.5, 0, 880, 1024, 580)
    } else if (p.theme === 'gallery-art') {
      // Double-sided museum art partition wall with spotlighted archival canvases on ALL 4 faces!
      b.block(cx, p.y + h * 0.5, cz, w - 0.08, h, d - 0.08, 0x3a2a24, solid)
      b.block(cx, p.y + h - 0.14, cz, w - 0.04, 0.18, d - 0.04, 0x22262b, steel)
      atlas.addWall(p.x1 - 0.01, p.y + 1.72, cz, d - 0.6, 3.1, Math.PI * 0.5, 0, 260, 1024, 580)
      atlas.addWall(p.x0 + 0.01, p.y + 1.72, cz, d - 0.6, 3.1, -Math.PI * 0.5, 0, 260, 1024, 580)
      atlas.addWall(cx, p.y + 2.72, p.z1 - 0.01, w - 0.16, 0.32, 0, 1024, 0, 1024, 240)
      atlas.addWall(cx, p.y + 2.72, p.z0 + 0.01, w - 0.16, 0.32, Math.PI, 1024, 0, 1024, 240)
    } else if (p.theme === 'hotel-vitrine') {
      // Illuminated 2F Hotel heritage display cabinet facing East
      b.block(cx, p.y + h * 0.5, cz, w - 0.08, h, d - 0.08, 0x2e2018, solid)
      b.block(cx, p.y + h - 0.18, cz, w - 0.04, 0.26, d - 0.04, 0xc8a052, steel)
      atlas.addWall(p.x1 - 0.01, p.y + 1.65, cz, d - 0.6, 2.9, Math.PI * 0.5, 1024, 880, 1024, 580)
    } else {
      // Hotel 1F Concierge Desk & Gallery 1F Museum Shop Counter
      const isHotel = p.theme === 'hotel-desk'
      b.block(cx, p.y + h * 0.5, cz, w - 0.08, h, d - 0.08, isHotel ? 0x33221a : 0x2a2422, solid)
      b.block(cx, p.y + h - 0.18, cz, w - 0.04, 0.26, d - 0.04, isHotel ? 0xc8a052 : 0xa83e2e, steel)
      atlas.addWall(p.x0 + 0.01, p.y + 1.65, cz, d - 0.6, 2.9, -Math.PI * 0.5, 1024, 880, 1024, 580)
      atlas.addWall(cx, p.y + 1.65, isHotel ? p.z1 - 0.01 : p.z0 + 0.01, w - 0.6, 2.9, isHotel ? 0 : Math.PI, 1024, 880, 1024, 580)
    }
  }
  for (const p of heritagePavilions) dressPavilion(p)

  // ===========================================================================
  // 6. INTERACTIVE VELVET HOTEL SOFAS & OAK MUSEUM BENCHES (inside fixtures!)
  // ===========================================================================
  for (const bench of heritageBenches) {
    if (bench.kind === 'hotel') {
      // Royal-blue velvet European sofa with walnut trim & warm floor glow
      b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.18, 0.72, 0x243b68, solid, bench.yaw)
      b.block(bench.x, bench.y + 0.16, bench.z, 3.3, 0.28, 0.58, 0x3b2418, solid, bench.yaw)
      // Plush upholstered backrest on the rear (-local Z) side of the sofa!
      const bx = bench.x - Math.sin(bench.yaw) * 0.28
      const bz = bench.z - Math.cos(bench.yaw) * 0.28
      b.block(bx, bench.y + 0.68, bz, 3.5, 0.36, 0.16, 0x1e3259, solid, bench.yaw)
      b.block(bench.x, bench.y + 0.05, bench.z, 3.1, 0.03, 0.48, warm, glow, bench.yaw)
    } else {
      // Minimalist oak & espresso leather museum viewing bench
      b.block(bench.x, bench.y + 0.44, bench.z, 3.5, 0.1, 0.68, 0x3a2a22, solid, bench.yaw)
      b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.48, 0x8f6642, solid, bench.yaw)
      b.block(bench.x, bench.y + 0.36, bench.z, 3.1, 0.03, 0.52, warm, glow, bench.yaw)
    }
  }

  b.finish()

  const tex = buildHeritageTexture()
  root.add(atlas.build(tex, 'Marunouchi Heritage Interiors Atlas'))

  return (pos: Pos) => {
    // Visible on 1F & 2F (cull deep underground)
    root.visible = pos.y > -7.5
  }
}
