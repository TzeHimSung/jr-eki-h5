import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  DAIMARU_BOUNDS,
  daimaruBenches,
  daimaruRamps,
  daimaruShowcases,
  type DaimaruShowcase,
} from './daimaruLayout.ts'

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

class DaimaruAtlas {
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

function buildDaimaruTexture() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = '#1f1a15'
    c.fillRect(0, 0, 2048, 1024)

    // 1. [0, 0, 1024, 240] Daimaru Tokyo B1 Hoppe Town Overhead Arch Sign
    {
      const g = c.createLinearGradient(0, 0, 1024, 0)
      g.addColorStop(0, '#241c16')
      g.addColorStop(0.5, '#35291f')
      g.addColorStop(1, '#241c16')
      c.fillStyle = g
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#d8b464'
      c.fillRect(0, 0, 1024, 14)
      c.fillRect(0, 226, 1024, 14)
      label(c, 'DAIMARU  大丸東京店 B1F ほっぺタウン', 512, 92, 50, '#fffaf0', 900, 'center', 940)
      label(c, 'HOPPE TOWN  ·  BENTO STREET & JAPANESE DEPACHIKA', 512, 168, 28, '#edd296', 700, 'center', 940)
    }

    // 2. [1024, 0, 1024, 240] Daimaru Tokyo 1F / 2F Luxury Department Sign
    {
      const x = 1024
      c.fillStyle = '#faf5eb'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#c8a256'
      c.fillRect(x, 0, 1024, 14)
      c.fillRect(x, 226, 1024, 14)
      label(c, 'DAIMARU TOKYO  ·  大丸東京店', x + 512, 92, 56, '#231b14', 900, 'center', 940)
      label(c, '1F CONFECTIONERY & GIFTS   ·   2F COSMETICS & LUXURY', x + 512, 170, 28, '#7a5c32', 700, 'center', 940)
    }

    // 3. [0, 260, 1024, 360] Illuminated Depachika Bento & Patisserie Display Graphic
    {
      const y = 260
      const g = c.createLinearGradient(0, y, 0, y + 360)
      g.addColorStop(0, '#fff8e8')
      g.addColorStop(0.55, '#f4dfc0')
      g.addColorStop(1, '#d8b482')
      c.fillStyle = g
      c.fillRect(0, y, 1024, 360)
      // Gourmet pastry & bento trays arranged on warm lit glass shelves
      const trayCols = ['#c84632', '#e8a238', '#467a3e', '#d67888', '#68442a', '#e8c44a']
      for (let row = 0; row < 2; row++) {
        const sy = y + 74 + row * 140
        c.fillStyle = '#ffffffcc'
        c.fillRect(24, sy + 72, 976, 10)
        for (let i = 0; i < 6; i++) {
          const bx = 46 + i * 160
          c.fillStyle = '#2d2218'
          c.beginPath()
          c.roundRect(bx, sy + 14, 132, 56, 8)
          c.fill()
          c.fillStyle = trayCols[(i + row * 3) % trayCols.length]
          c.beginPath()
          c.roundRect(bx + 10, sy + 22, 112, 40, 6)
          c.fill()
          c.fillStyle = '#fff5dc'
          c.fillRect(bx + 18, sy + 30, 38, 22)
        }
      }
      label(c, '東京大丸 ほっぺタウン  ·  SEASONAL BENTO & PATISSERIE', 512, y + 38, 30, '#4a2e18', 850, 'center', 940)
    }

    // 4. [1024, 260, 1024, 360] Luxury Cosmetics & Champagne-Gold Boutique Vitrine
    {
      const x = 1024
      const y = 260
      const g = c.createLinearGradient(x, y, x + 1024, y + 360)
      g.addColorStop(0, '#f8f2e6')
      g.addColorStop(0.5, '#ede0ca')
      g.addColorStop(1, '#f8f2e6')
      c.fillStyle = g
      c.fillRect(x, y, 1024, 360)
      for (let i = 0; i < 5; i++) {
        const ax = x + 48 + i * 192
        c.strokeStyle = '#c8a256'
        c.lineWidth = 6
        c.strokeRect(ax, y + 48, 158, 272)
        c.fillStyle = '#fffdf8'
        c.fillRect(ax + 10, y + 58, 138, 252)
        // Perfume flacons & gift boxes
        c.fillStyle = i % 2 === 0 ? '#d4af62' : '#c8727e'
        c.beginPath()
        c.roundRect(ax + 44, y + 148, 70, 96, 12)
        c.fill()
        c.fillStyle = '#2c241c'
        c.fillRect(ax + 62, y + 124, 34, 24)
      }
      label(c, 'MAISON DE BEAUTÉ  ·  DAIMARU TOKYO GALLERY', x + 512, y + 30, 28, '#5a4326', 800, 'center', 940)
    }
  })
}

export function daimaruArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Daimaru Department Store B1-2F'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new DaimaruAtlas(2048, 1024)

  const b1 = DAIMARU_BOUNDS.b1
  const f1Main = DAIMARU_BOUNDS.f1Main
  const f1Entry = DAIMARU_BOUNDS.f1Entry
  const f2Bridge = DAIMARU_BOUNDS.f2Bridge
  const f2Main = DAIMARU_BOUNDS.f2Main

  const daimaruLiftCut: Box2D = { x0: 254.5, x1: 257.5, z0: -109.2, z1: -105.8 }
  const b1Cuts: Box2D[] = [rampWellCut(daimaruRamps[0], 0.24, 0.72), daimaruLiftCut]
  const f1Cuts: Box2D[] = [rampWellCut(daimaruRamps[1], 0.24, 0.72), daimaruLiftCut]

  // ===========================================================================
  // 1. B1 HOPPE TOWN CEILING, PERIMETER WALLS & WARM GOLD LIGHT TROUGHS (y = -6)
  // ===========================================================================
  for (const t of subtractBoxes({ x0: b1.x0, z0: b1.z0, x1: b1.x1, z1: b1.z1 }, b1Cuts)) {
    b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xf0e9dc, solid)
  }
  for (const lz of [-106, -96, -84]) {
    for (const s of subtractBoxes({ x0: b1.x0 + 2, z0: lz - 0.24, x1: b1.x1 - 2, z1: lz + 0.24 }, b1Cuts)) {
      if (s.x1 - s.x0 < 1.2) continue
      b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.1, 0.44, 0x4b3f32, steel)
      b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.24, 0xfff0cc, glow)
    }
  }
  // B1->1F stairwell coaming trim
  {
    const c = b1Cuts[0]
    const cx = (c.x0 + c.x1) * 0.5
    const cz = (c.z0 + c.z1) * 0.5
    b.block(cx, -2.1, c.z0, c.x1 - c.x0 + 0.16, 0.2, 0.12, 0x5c4a36, steel)
    b.block(cx, -2.1, c.z1, c.x1 - c.x0 + 0.16, 0.2, 0.12, 0x5c4a36, steel)
    b.block(c.x0, -2.1, cz, 0.12, 0.2, c.z1 - c.z0, 0x5c4a36, steel)
    b.block(c.x1, -2.1, cz, 0.12, 0.2, c.z1 - c.z0, 0x5c4a36, steel)
  }

  // B1 Perimeter walls (West x=214 open to First Ave; South z=-80 open [222,238] to Yaechika Ave 1!)
  const addLevelWall = (
    y: number,
    h: number,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    inward: 'E' | 'W' | 'N' | 'S',
    col = 0xe8e0d2,
  ) => {
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    const len = Math.hypot(x1 - x0, z1 - z0)
    const alongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0)
    const ox = inward === 'E' ? 0.14 : inward === 'W' ? -0.14 : 0
    const oz = inward === 'S' ? 0.14 : inward === 'N' ? -0.14 : 0
    b.block(cx, y + h * 0.5, cz, alongZ ? 0.26 : len, h, alongZ ? len : 0.26, col, solid)
    b.block(cx + ox, y + 0.18, cz + oz, alongZ ? 0.05 : len, 0.36, alongZ ? len : 0.05, 0x4b4238, steel)
    b.block(cx + ox, y + h - 0.22, cz + oz, alongZ ? 0.05 : len, 0.07, alongZ ? len : 0.05, 0xffe4aa, glow)
  }

  addLevelWall(-6, 4.1, b1.x0, b1.z0 - 0.24, b1.x1, b1.z0 - 0.24, 'S')
  addLevelWall(-6, 4.1, b1.x1 + 0.24, b1.z0, b1.x1 + 0.24, b1.z1, 'W')
  addLevelWall(-6, 4.1, b1.x0, b1.z1 + 0.24, 222, b1.z1 + 0.24, 'N')
  addLevelWall(-6, 4.1, 238, b1.z1 + 0.24, b1.x1, b1.z1 + 0.24, 'N')

  // Overhead Hoppe Town welcome arch right at the unsealed First Ave portal (x = 214.6, z = -96, y = -2.52!)
  b.block(214.6, -2.52, -96, 0.22, 0.86, 4.6, 0x261e16, steel)
  atlas.addWall(214.48, -2.52, -96, 3.8, 0.82, -Math.PI * 0.5, 0, 0, 1024, 240)
  atlas.addWall(214.72, -2.52, -96, 3.8, 0.82, Math.PI * 0.5, 0, 0, 1024, 240)

  // ===========================================================================
  // 2. 1F DAIMARU SWEETS GALLERY CEILINGS, WALLS & ARCHITECTURAL PORTALS (y = 0)
  // ===========================================================================
  for (const box of [
    { x0: f1Entry.x0, z0: f1Entry.z0, x1: f1Entry.x1, z1: f1Entry.z1 },
    { x0: f1Main.x0, z0: f1Main.z0, x1: f1Main.x1, z1: f1Main.z1 },
  ]) {
    for (const t of subtractBoxes(box, f1Cuts)) {
      b.block((t.x0 + t.x1) * 0.5, 5.12, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.22, t.z1 - t.z0, 0xf2ece0, solid)
    }
  }
  for (const lz of [-114, -98, -82]) {
    const xStart = lz < -108 ? 236 : 216
    for (const s of subtractBoxes({ x0: xStart, z0: lz - 0.24, x1: 274, z1: lz + 0.24 }, f1Cuts)) {
      if (s.x1 - s.x0 < 1.2) continue
      b.block((s.x0 + s.x1) * 0.5, 4.94, lz, s.x1 - s.x0, 0.1, 0.44, 0x5c4a36, steel)
      b.block((s.x0 + s.x1) * 0.5, 4.86, lz, s.x1 - s.x0 - 0.2, 0.03, 0.24, 0xfff3d4, glow)
    }
  }
  // 1F->2F stairwell coaming trim
  {
    const c = f1Cuts[0]
    const cx = (c.x0 + c.x1) * 0.5
    const cz = (c.z0 + c.z1) * 0.5
    b.block(cx, 4.98, c.z0, c.x1 - c.x0 + 0.16, 0.22, 0.12, 0x5c4a36, steel)
    b.block(cx, 4.98, c.z1, c.x1 - c.x0 + 0.16, 0.22, 0.12, 0x5c4a36, steel)
    b.block(c.x0, 4.98, cz, 0.12, 0.22, c.z1 - c.z0, 0x5c4a36, steel)
    b.block(c.x1, 4.98, cz, 0.12, 0.22, c.z1 - c.z0, 0x5c4a36, steel)
  }

  // 1F Perimeter walls (West x=214 open to Yaesu Promenade; North z=-108/[214,234] & x=234/[-124,-108] open to Nihombashi!)
  addLevelWall(0, 5.2, f1Main.x0, f1Main.z0 - 0.24, f1Main.x1, f1Main.z0 - 0.24, 'S', 0xede5d8)
  addLevelWall(0, 5.2, f1Main.x1 + 0.24, f1Main.z0, f1Main.x1 + 0.24, f1Main.z1, 'W', 0xede5d8)
  // Glazed south showcase facade overlooking Sotobori-dori (z = -75.76, strictly outside walkable z <= -76!)
  b.block(245, 2.55, -75.76, 62, 5.1, 0.08, 0x9ac0ce, glass)
  b.block(245, 4.96, -75.76, 62.4, 0.34, 0.24, 0x3b332b, steel)
  for (let mx = 216; mx <= 276; mx += 6) {
    b.block(mx, 2.55, -75.76, 0.14, 5.0, 0.18, 0x4b4238, steel)
  }

  // 1F Grand Champagne-Gold Entrance Header facing Yaesu Promenade (x = 214.2, z = -92, y = 4.45 -> 3.8 m clear headroom!)
  b.block(214.2, 4.45, -92, 0.26, 1.3, 8.8, 0x261e16, steel)
  b.block(214.04, 3.82, -92, 0.06, 0.08, 8.6, 0xd8b464, glow)
  atlas.addWall(214.04, 4.45, -92, 5.2, 1.22, -Math.PI * 0.5, 1024, 0, 1024, 240)

  // ===========================================================================
  // 3. 2F SKYBRIDGE & LUXURY COSMETICS GALLERY (y = 6..11.4, below GranTokyo baseY=14!)
  // ===========================================================================
  // Underside structural soffit of 2F Skybridge (x:[188,234], z:[-130,-118], bottom y = 5.66 m -> 5.6 m clear over 1F!)
  b.block(211, 5.78, -124, 46, 0.28, 12.2, 0xd4cec2, solid)
  b.block(211, 5.62, -124, 44, 0.04, 0.28, 0xfff0cc, glow)

  // 2F Skybridge & Main Gallery Roof Ceiling Slab (y = 11.4 m, well below GranTokyo North shaft at y = 14!)
  b.block(211, 11.35, -124, 46.4, 0.3, 12.4, 0xf2ece0, solid)
  b.block(255, 11.35, -101, 42.4, 0.3, 50.4, 0xf2ece0, solid)
  // Upper podium facade shell wrapping y = 6..14 m cleanly so GranTokyo North Tower (baseY=14) rests seamlessly on it!
  b.block(255, 12.7, -126.26, 42.8, 2.7, 0.36, 0xdfe4ea, solid)
  b.block(255, 12.7, -75.74, 42.8, 2.7, 0.36, 0xdfe4ea, solid)
  b.block(276.26, 12.7, -101, 0.36, 2.7, 50.8, 0xdfe4ea, solid)
  b.block(233.74, 12.7, -101, 0.36, 2.7, 50.8, 0xdfe4ea, solid)
  // 2F Warm Linear Coffered LED Light Strips (at y = 11.08 m > cameraCeiling 10.35 m!)
  b.block(211, 11.12, -124, 42, 0.08, 0.42, 0x5c4a36, steel)
  b.block(211, 11.05, -124, 41.4, 0.03, 0.24, 0xfff3d4, glow)
  for (const lz of [-118, -102, -84]) {
    b.block(255, 11.12, lz, 38, 0.08, 0.44, 0x5c4a36, steel)
    b.block(255, 11.05, lz, 37.4, 0.03, 0.26, 0xfff3d4, glow)
  }

  // 2F Skybridge panoramic glass walls (North z=-130.18 full length; South z=-117.82 east of GrandRoof x:[207.5,234]; West x=187.82; East stub x=234.18 z:[-130,-126])
  b.block(211, 8.6, -130.18, 46, 5.1, 0.08, 0x9ac0ce, glass)
  b.block(220.75, 8.6, -117.82, 26.5, 5.1, 0.08, 0x9ac0ce, glass)
  b.block(187.82, 8.6, -124, 0.08, 5.1, 12, 0x9ac0ce, glass)
  b.block(234.18, 8.6, -128, 0.08, 5.1, 4.1, 0x9ac0ce, glass)
  b.block(234.18, 6.2, -128, 0.22, 0.4, 4.1, 0x4b4238, steel)
  b.block(234.18, 11.15, -128, 0.24, 0.28, 4.1, 0x4b4238, steel)
  b.block(234.18, 8.6, -126.06, 0.18, 5.1, 0.14, 0x4b4238, steel)
  for (let gx = 188; gx <= 234; gx += 4.6) {
    b.block(gx, 8.6, -130.18, 0.12, 5.1, 0.18, 0x4b4238, steel)
    if (gx >= 207.5) b.block(gx, 8.6, -117.82, 0.12, 5.1, 0.18, 0x4b4238, steel)
  }
  b.block(211, 6.2, -130.18, 46, 0.4, 0.22, 0x4b4238, steel)
  b.block(220.75, 6.2, -117.82, 26.5, 0.4, 0.22, 0x4b4238, steel)
  b.block(211, 11.15, -130.18, 46, 0.28, 0.24, 0x4b4238, steel)
  b.block(220.75, 11.15, -117.82, 26.5, 0.28, 0.24, 0x4b4238, steel)

  // 2F Main Gallery Perimeter Walls (West x=233.76 south of Skybridge z:[-118,-76]; North z=-126.24; East x=276.24; South glazed z=-75.76)
  addLevelWall(6, 5.2, f2Main.x0 - 0.24, -118, f2Main.x0 - 0.24, f2Main.z1, 'E', 0xede5d8)
  addLevelWall(6, 5.2, f2Main.x0, f2Main.z0 - 0.24, f2Main.x1, f2Main.z0 - 0.24, 'S', 0xede5d8)
  addLevelWall(6, 5.2, f2Main.x1 + 0.24, f2Main.z0, f2Main.x1 + 0.24, f2Main.z1, 'W', 0xede5d8)
  b.block(255, 8.6, -75.76, 42, 5.1, 0.08, 0x9ac0ce, glass)
  for (let mx = 236; mx <= 276; mx += 5) {
    b.block(mx, 8.6, -75.76, 0.14, 5.1, 0.18, 0x4b4238, steel)
  }

  // 2F Daimaru Gallery Welcome Frieze facing into the Skybridge (x = 234.0, z = -122, y = 10.45)
  b.block(234.0, 10.45, -122, 0.22, 1.15, 6.2, 0x261e16, steel)
  atlas.addWall(233.86, 10.45, -122, 4.9, 1.1, -Math.PI * 0.5, 1024, 0, 1024, 240)
  atlas.addWall(234.14, 10.45, -122, 4.9, 1.1, Math.PI * 0.5, 1024, 0, 1024, 240)

  // ===========================================================================
  // 4. ILLUMINATED DEPACHIKA, CONFECTIONERY & LUXURY COSMETICS SHOWCASES
  // (Strictly inset inside daimaruShowcases obstacle bounds!)
  // ===========================================================================
  function dressShowcase(s: DaimaruShowcase) {
    const cx = (s.x0 + s.x1) * 0.5
    const cz = (s.z0 + s.z1) * 0.5
    const w = s.x1 - s.x0
    const d = s.z1 - s.z0
    const h = s.height ?? 1.5
    const isLow = h < 2.0

    if (isLow) {
      // B1 Hoppe Town illuminated glass-top food counter island (refined bronze cap + recessed under-glass display glow!)
      b.block(cx, s.y + 0.48, cz, w - 0.08, 0.96, d - 0.08, 0x2e251d, solid)
      b.block(cx, s.y + 0.98, cz, w - 0.04, 0.06, d - 0.04, 0xc8a256, steel)
      b.block(cx, s.y + 1.22, cz, w - 0.14, 0.42, d - 0.14, 0xc8dce6, glass)
      // Slim dark-bronze top vitrine cap & subtle warm interior LED bar (no glaring horizontal light bar!)
      b.block(cx, s.y + 1.44, cz, w - 0.12, 0.05, d - 0.12, 0x3b3026, steel)
      b.block(cx, s.y + 1.03, cz, w - 0.5, 0.04, d - 0.5, 0xffe4aa, glow)
      // Glowing food showcase graphics around sides
      for (const dir of [-1, 1]) {
        atlas.addWall(cx + dir * (w * 0.5 - 0.03), s.y + 0.52, cz, Math.min(d - 0.8, 6.2), 0.72, dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 260, 1024, 360)
      }
      return
    }

    // Tall 1F Confectionery / 2F Luxury Cosmetics Boutique Island
    const bodyCol = s.theme === 'cosmetics' ? 0xf5efe4 : 0x2d231a
    const trimCol = 0xcfa85a
    b.block(cx, s.y + h * 0.5, cz, w - 0.08, h, d - 0.08, bodyCol, solid)
    b.block(cx, s.y + h - 0.24, cz, w - 0.04, 0.36, d - 0.04, trimCol, steel)
    b.block(cx, s.y + h - 0.44, cz, w - 0.02, 0.05, d - 0.02, 0xffe8b4, glow)
    const texX = s.theme === 'cosmetics' ? 1024 : 0
    for (const dir of [-1, 1]) {
      const rot = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
      atlas.addWall(cx + dir * (w * 0.5 - 0.02), s.y + 1.48, cz, Math.min(d - 0.8, 6.4), 2.1, rot, texX, 260, 1024, 360)
    }
    for (const dir of [-1, 1]) {
      const rot = dir > 0 ? 0 : Math.PI
      atlas.addWall(cx, s.y + 1.48, cz + dir * (d * 0.5 - 0.02), Math.min(w - 0.8, 5.2), 2.1, rot, texX, 260, 1024, 360)
    }
  }

  for (const s of daimaruShowcases) dressShowcase(s)

  // ===========================================================================
  // 5. INTERACTIVE DAIMARU LOUNGE BENCHES (strictly inside daimaruFixtures!)
  // ===========================================================================
  for (const bench of daimaruBenches) {
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.64, 0x9e7348, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, 0x3b332c, steel, bench.yaw)
    b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildDaimaruTexture()
  root.add(atlas.build(tex, 'Tokyo Daimaru B1-2F Atlas'))

  return (pos: Pos) => {
    // Visible across B1, 1F, and 2F; cull only when deep underground below B1
    root.visible = pos.y > -10.5
  }
}
