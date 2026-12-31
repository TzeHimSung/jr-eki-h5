import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  TOKIA_BOUNDS,
  TOKIA_SUNKEN_WELL,
  tokiaBenches,
  tokiaPavilions,
  tokiaRamps,
  type TokiaPavilion,
} from './tokiaLayout.ts'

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

class TokiaAtlas {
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

function buildTokiaTexture() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = '#191c22'
    c.fillRect(0, 0, 2048, 1024)

    // 1. [0, 0, 1024, 240] Iconic TOKIA Neon Ribbon Header (matching 1f_tokia_building_05.jpg!)
    {
      c.fillStyle = '#1a1f28'
      c.fillRect(0, 0, 1024, 240)
      c.strokeStyle = '#ff6b94'
      c.lineWidth = 10
      c.beginPath()
      c.moveTo(48, 168)
      c.quadraticCurveTo(280, 28, 512, 108)
      c.quadraticCurveTo(744, 188, 976, 52)
      c.stroke()
      label(c, 'TOKIA   東京ビル', 512, 106, 72, '#ffffff', 900, 'center', 920)
      label(c, 'MARUNOUCHI SUNKEN PLAZA  ·  VIRON · COTTON CLUB · B1 DINING', 512, 184, 26, '#ffd2de', 700, 'center', 920)
    }

    // 2. [1024, 0, 1024, 380] Iconic Crimson Parisian VIRON Boulangerie & Glowing Gold COTTON CLUB Facade (matching 1f_tokia_official_01.webp!)
    {
      const x = 1024
      // Left half: Parisian VIRON deep burgundy wood & warm bakery glass
      c.fillStyle = '#5c181d'
      c.fillRect(x, 0, 512, 380)
      c.fillStyle = '#fff2cc'
      c.fillRect(x + 42, 92, 428, 254)
      c.strokeStyle = '#5c181d'
      c.lineWidth = 8
      c.strokeRect(x + 42, 92, 428, 254)
      // Golden baguette & pastry shelves inside VIRON window
      for (let r = 0; r < 3; r++) {
        c.fillStyle = '#a86428'
        c.fillRect(x + 68, 152 + r * 62, 376, 14)
        for (let k = 0; k < 5; k++) {
          c.fillStyle = '#d49244'
          c.beginPath()
          c.roundRect(x + 80 + k * 72, 128 + r * 62, 56, 22, 8)
          c.fill()
        }
      }
      label(c, 'VIRON  BOULANGERIE', x + 256, 52, 34, '#f8e6c2', 850, 'center', 460)
      // Right half: Metallic grey & glowing amber COTTON CLUB marquee
      c.fillStyle = '#363230'
      c.fillRect(x + 512, 0, 512, 380)
      c.fillStyle = '#c8342a'
      c.fillRect(x + 556, 168, 424, 184)
      c.fillStyle = '#fff5df'
      c.fillRect(x + 572, 184, 186, 152)
      c.fillRect(x + 778, 184, 186, 152)
      label(c, 'COTTON CLUB', x + 768, 78, 52, '#ffbc6e', 900, 'center', 460)
      label(c, 'LIVE JAZZ  ·  MARUNOUCHI', x + 768, 134, 24, '#ffe8c2', 700, 'center', 460)
      label(c, 'TONIGHT', x + 665, 260, 28, '#281d18', 800, 'center')
      label(c, 'JAZZ STAGE', x + 871, 260, 26, '#281d18', 800, 'center')
    }

    // 3. [0, 300, 1024, 380] TOKIA B1 Warm Lantern & Teppan Bistro Storefront (Okonomiyaki Kiji & Curry!)
    {
      const y = 300
      c.fillStyle = '#261c16'
      c.fillRect(0, y, 1024, 380)
      for (let i = 0; i < 4; i++) {
        const bx = 28 + i * 244
        const g = c.createLinearGradient(bx, y + 40, bx, y + 340)
        g.addColorStop(0, '#ffdf9e')
        g.addColorStop(0.6, '#d68442')
        g.addColorStop(1, '#4a2614')
        c.fillStyle = g
        c.fillRect(bx, y + 40, 218, 300)
        c.fillStyle = i % 2 === 0 ? '#a82622' : '#1e2c3a'
        c.fillRect(bx + 12, y + 48, 194, 92)
        const names = ['お好み焼 きじ', 'インデアンカレー', 'つるとんたん', '丸の内バル']
        label(c, names[i], bx + 109, y + 94, 28, '#fff7e8', 850, 'center', 180)
      }
      label(c, 'TOKIA B1F  SUNKEN PLAZA GOURMET ARCADE', 512, y + 358, 22, '#ffdca0', 750, 'center')
    }
  })
}

export function tokiaArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Building TOKIA B1-1F Sunken Plaza'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new TokiaAtlas(2048, 1024)
  const tb = TOKIA_BOUNDS
  const well = TOKIA_SUNKEN_WELL

  // ===========================================================================
  // 1. B1 COVERED CEILINGS AROUND THE OPEN-AIR SUNKEN PLAZA WELL (y = -1.96 m!)
  // Strictly cut around BOTH the open-air sunken well [-106,-86] x [159,177] AND West Escalator!
  // ===========================================================================
  const b1Cuts: Box2D[] = [
    { x0: well.x0, x1: well.x1, z0: well.z0, z1: well.z1 },
    rampWellCut(tokiaRamps[1], 0.24, 0.72),
  ]
  for (const t of subtractBoxes({ x0: tb.x0, z0: tb.z0, x1: tb.x1, z1: tb.z1 }, b1Cuts)) {
    b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xe4e0d8, solid)
  }
  // B1 East connector ceiling (x:[-68,-58], z:[158,176])
  b.block(-63, -1.96, 167, 10, 0.18, 18, 0xe4e0d8, solid)
  b.block(-63, -2.14, 167, 9.6, 0.08, 0.42, 0x3a4046, steel)
  b.block(-63, -2.21, 167, 9.2, 0.03, 0.22, 0xfff0d0, glow)

  // Covered B1 gallery LED lighting strips around the sunken plaza perimeter
  for (const lz of [153, 181]) {
    for (const s of subtractBoxes({ x0: tb.x0 + 2, z0: lz - 0.22, x1: tb.x1 - 2, z1: lz + 0.22 }, b1Cuts)) {
      if (s.x1 - s.x0 < 1.5) continue
      b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.08, 0.42, 0x3a4046, steel)
      b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, 0xfff0d2, glow)
    }
  }

  // B1 Perimeter walls (South z=186 OPEN into Tokyo Intl Forum B1; East x=-68 OPEN [158,176] into Art Road!)
  const addB1Wall = (x0: number, z0: number, x1: number, z1: number) => {
    const alongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0)
    b.block((x0 + x1) * 0.5, -4.0, (z0 + z1) * 0.5, alongZ ? 0.26 : Math.abs(x1 - x0), 4.1, alongZ ? Math.abs(z1 - z0) : 0.26, 0xdfd8cc, solid)
  }
  addB1Wall(tb.x0 - 0.24, tb.z0, tb.x0 - 0.24, tb.z1)
  addB1Wall(tb.x0, tb.z0 - 0.24, tb.x1, tb.z0 - 0.24)
  addB1Wall(tb.x1 + 0.24, tb.z0, tb.x1 + 0.24, 158)
  addB1Wall(tb.x1 + 0.24, 176, tb.x1 + 0.24, tb.z1)
  addB1Wall(-68, 157.76, -58, 157.76)
  addB1Wall(-68, 176.24, -58, 176.24)

  // ===========================================================================
  // 2. OPEN-AIR SUNKEN PLAZA ARCHITECTURAL FASCIA & ILLUMINATED WELL COAMING!
  // (Framing the 20 m x 18 m void [-106,-86] x [159,177] cleanly outside walkable rims!)
  // ===========================================================================
  const wx = (well.x0 + well.x1) * 0.5
  const wz = (well.z0 + well.z1) * 0.5
  const ww = well.x1 - well.x0
  const wd = well.z1 - well.z0
  // Architectural limestone fascia band at y = -0.35 m wrapping the open sunken courtyard rim + glowing LED cove!
  b.block(wx, -0.36, well.z0 - 0.12, ww + 0.4, 0.72, 0.24, 0xd4cfc6, solid)
  b.block(wx, -0.36, well.z1 + 0.12, ww + 0.4, 0.72, 0.24, 0xd4cfc6, solid)
  b.block(well.x0 - 0.12, -0.36, wz, 0.24, 0.72, wd + 0.4, 0xd4cfc6, solid)
  // East rim split cleanly around the 6.4 m wide Grand Sunken Staircase (z: [164.8, 171.2])!
  b.block(well.x1 + 0.12, -0.36, 161.9, 0.24, 0.72, 5.8, 0xd4cfc6, solid)
  b.block(well.x1 + 0.12, -0.36, 174.1, 0.24, 0.72, 5.8, 0xd4cfc6, solid)
  // Warm golden architectural rim lights casting down into the open-air Sunken Plaza
  b.block(wx, -0.74, well.z0 + 0.02, ww - 0.2, 0.05, 0.06, 0xffe4aa, glow)
  b.block(wx, -0.74, well.z1 - 0.02, ww - 0.2, 0.05, 0.06, 0xffe4aa, glow)
  b.block(well.x0 + 0.02, -0.74, wz, 0.06, 0.05, wd - 0.2, 0xffe4aa, glow)

  // Signature TOKIA West Galleria Double-Height Glass & Limestone Podium Canopy (y = 5.4..14 m over x:[-130,-106]!)
  b.block(-118, 5.2, 168, 24.4, 0.28, 38.0, 0xeae4da, solid)
  b.block(-130.28, 7.0, 167, 0.48, 14.0, 38.4, 0xd8d2c6, solid)
  // Luminous iconic TOKIA neon-ribbon atrium sign facing East across the open-air Sunken Plaza (at x=-106.1, y=7.6!)
  b.block(-106.1, 9.6, 168, 0.36, 8.8, 38.0, 0x262c34, steel)
  b.block(-105.9, 9.6, 168, 0.08, 7.8, 36.0, 0x82b2c8, glass)
  b.block(-105.84, 7.2, 168, 0.16, 2.2, 9.4, 0x181d26, steel)
  atlas.addWall(-105.72, 7.2, 168, 8.8, 2.04, Math.PI * 0.5, 0, 0, 1024, 240)
  // Crisp TOKIA warm linear downlights beneath the 1F West Galleria soffit (y = 4.96 m)
  for (const lx of [-110, -118]) {
    b.block(lx, 4.98, 167, 0.42, 0.08, 34, 0x3b4046, steel)
    b.block(lx, 4.92, 167, 0.22, 0.03, 33.4, 0xfff0cc, glow)
  }

  // ===========================================================================
  // 3. VIRON / COTTON CLUB 1F & B1 GOURMET PAVILIONS (strictly inside tokiaPavilions!)
  // ===========================================================================
  function dressPavilion(p: TokiaPavilion) {
    const cx = (p.x0 + p.x1) * 0.5
    const cz = (p.z0 + p.z1) * 0.5
    const w = p.x1 - p.x0
    const d = p.z1 - p.z0
    const h = p.height ?? 3.7
    const isViron = p.theme === 'viron'
    b.block(cx, p.y + h * 0.5, cz, w - 0.08, h, d - 0.08, isViron ? 0x5c2024 : 0x3a2a1e, solid)
    b.block(cx, p.y + h - 0.22, cz, w - 0.04, 0.34, d - 0.04, isViron ? 0xc8a054 : 0x9c4e28, steel)
    if (isViron) {
      // Iconic VIRON crimson boulangerie & COTTON CLUB gold marquee spanning full East facade + North Parisian window!
      atlas.addWall(p.x1 - 0.01, p.y + 1.85, cz, Math.min(d - 0.8, 18.6), 3.3, Math.PI * 0.5, 1024, 0, 1024, 380)
      atlas.addWall(cx, p.y + 1.85, p.z0 + 0.01, Math.min(w - 0.8, 8.0), 3.2, Math.PI, 1024, 0, 512, 380)
    } else if (p.theme === 'kiji') {
      atlas.addWall(p.x1 - 0.01, p.y + 1.75, cz, Math.min(d - 0.6, 12.6), 3.1, Math.PI * 0.5, 0, 300, 1024, 380)
      atlas.addWall(cx, p.y + 1.75, p.z0 + 0.01, Math.min(w - 0.6, 8.0), 3.1, Math.PI, 0, 300, 1024, 380)
    } else {
      atlas.addWall(cx, p.y + 1.75, p.z1 - 0.01, Math.min(w - 0.6, 10.6), 3.1, 0, 0, 300, 1024, 380)
      atlas.addWall(p.x0 + 0.01, p.y + 1.75, cz, Math.min(d - 0.6, 6.2), 3.1, -Math.PI * 0.5, 0, 300, 1024, 380)
    }
  }
  for (const p of tokiaPavilions) dressPavilion(p)

  // ===========================================================================
  // 4. INTERACTIVE BENCHES ON B1 SUNKEN COURTYARD & 1F TERRACE (inside tokiaFixtures!)
  // ===========================================================================
  for (const bench of tokiaBenches) {
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.64, 0xa87a4e, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, 0x363b42, steel, bench.yaw)
    b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildTokiaTexture()
  root.add(atlas.build(tex, 'Tokyo Building TOKIA Atlas'))

  return (pos: Pos) => {
    root.visible = pos.y > -11.5
  }
}
