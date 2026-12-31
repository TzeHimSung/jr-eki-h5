import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  GRANTOKYO_SOUTH_BOUNDS,
  granTokyoPavilions,
  granTokyoSouthBenches,
  granTokyoSouthRamps,
  type GranTokyoPavilion,
} from './granTokyoSouthLayout.ts'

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

class GranTokyoAtlas {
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

function buildGranTokyoTexture() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = '#141e2a'
    c.fillRect(0, 0, 2048, 1024)

    // 1. [0, 0, 1024, 240] GranTokyo South Tower Header Banner
    {
      c.fillStyle = '#12202e'
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#5da4e0'
      c.fillRect(0, 0, 1024, 14)
      c.fillRect(0, 226, 1024, 14)
      label(c, 'GRANTOKYO SOUTH TOWER', 512, 92, 62, '#ffffff', 900, 'center', 940)
      label(c, 'グラントウキョウサウスタワー  ·  1F HIGHWAY BUS · 2F PANORAMA', 512, 170, 28, '#bde0ff', 700, 'center', 940)
    }

    // 2. [1024, 0, 1024, 380] 1F Highway Bus Lounge & Cafe Showcase
    {
      const x = 1024
      const g = c.createLinearGradient(x, 0, x + 1024, 380)
      g.addColorStop(0, '#f0f4f8')
      g.addColorStop(1, '#d8e4f0')
      c.fillStyle = g
      c.fillRect(x, 0, 1024, 380)
      c.fillStyle = '#16283c'
      c.fillRect(x, 0, 1024, 96)
      label(c, 'JR HIGHWAY BUS LOUNGE  &  YAESU SOUTH CAFÉ', x + 512, 48, 36, '#ffffff', 850, 'center', 940)
      for (let i = 0; i < 3; i++) {
        const bx = x + 48 + i * 320
        c.fillStyle = '#ffffff'
        c.fillRect(bx, 128, 286, 212)
        c.fillStyle = ['#0072bc', '#009944', '#e86822'][i]
        c.fillRect(bx, 128, 286, 48)
        const titles = ['TOKYO → FUJI', 'TOKYO → KYOTO', 'EXPRESS CAFÉ']
        label(c, titles[i], bx + 143, 152, 24, '#ffffff', 800, 'center')
        label(c, ['JR 東海バス', 'JR バス関東', 'ROASTERY'][i], bx + 143, 248, 32, '#1c2a3a', 750, 'center')
      }
    }

    // 3. [0, 300, 1024, 380] 2F Tokyo Mobility & Yaesu Urban Design Showcase
    {
      const y = 300
      const g = c.createLinearGradient(0, y, 1024, y + 380)
      g.addColorStop(0, '#162230')
      g.addColorStop(0.5, '#22364a')
      g.addColorStop(1, '#162230')
      c.fillStyle = g
      c.fillRect(0, y, 1024, 380)
      c.strokeStyle = '#6fb8f0'
      c.lineWidth = 6
      c.strokeRect(24, y + 24, 976, 332)
      label(c, 'TOKYO STATION CITY  ·  YAESU 2026–2030', 512, y + 114, 46, '#ffffff', 900, 'center', 920)
      label(c, 'TOFROM YAESU  ×  TOKYO MIDTOWN YAESU  ×  YAESU CORE', 512, y + 204, 28, '#bce0ff', 700, 'center', 920)
      label(c, '2F PANORAMIC GALLERY  ·  GRANTOKYO SOUTH TOWER', 512, y + 286, 26, '#ffdca0', 650, 'center', 920)
    }
  })
}

export function granTokyoSouthArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo GranTokyo South Tower 1F-2F'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new GranTokyoAtlas(2048, 1024)

  const f1Entry = GRANTOKYO_SOUTH_BOUNDS.f1Entry
  const f1Main = GRANTOKYO_SOUTH_BOUNDS.f1Main
  const f2Main = GRANTOKYO_SOUTH_BOUNDS.f2Main
  const f1Cuts: Box2D[] = [rampWellCut(granTokyoSouthRamps[0], 0.24, 0.72)]

  // ===========================================================================
  // 1. 1F LOBBY CEILING, GLAZED CURTAIN WALLS & SIGNAGE (y = 0)
  // ===========================================================================
  for (const box of [
    { x0: f1Entry.x0, z0: f1Entry.z0, x1: f1Entry.x1, z1: f1Entry.z1 },
    { x0: f1Main.x0, z0: f1Main.z0, x1: f1Main.x1, z1: f1Main.z1 },
  ]) {
    for (const t of subtractBoxes(box, f1Cuts)) {
      b.block((t.x0 + t.x1) * 0.5, 5.12, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.22, t.z1 - t.z0, 0xe8edf2, solid)
    }
  }
  for (const lz of [84, 100, 116]) {
    for (const s of subtractBoxes({ x0: 216, z0: lz - 0.24, x1: 274, z1: lz + 0.24 }, f1Cuts)) {
      if (s.x1 - s.x0 < 1.2) continue
      b.block((s.x0 + s.x1) * 0.5, 4.94, lz, s.x1 - s.x0, 0.1, 0.44, 0x3b4856, steel)
      b.block((s.x0 + s.x1) * 0.5, 4.86, lz, s.x1 - s.x0 - 0.2, 0.03, 0.24, 0xf2f8ff, glow)
    }
  }
  // 1F->2F stairwell coaming trim
  {
    const c = f1Cuts[0]
    const cx = (c.x0 + c.x1) * 0.5
    const cz = (c.z0 + c.z1) * 0.5
    b.block(cx, 4.98, c.z0, c.x1 - c.x0 + 0.16, 0.22, 0.12, 0x3b4856, steel)
    b.block(cx, 4.98, c.z1, c.x1 - c.x0 + 0.16, 0.22, 0.12, 0x3b4856, steel)
    b.block(c.x0, 4.98, cz, 0.12, 0.22, c.z1 - c.z0, 0x3b4856, steel)
    b.block(c.x1, 4.98, cz, 0.12, 0.22, c.z1 - c.z0, 0x3b4856, steel)
  }

  // 1F Panoramic glass curtain walls (North z=75.76 overlooking Sotobori South Crosswalk; East x=276.24 facing Midtown/YAESU CORE; South z=126.24!)
  b.block(245, 2.55, 75.76, 62, 5.1, 0.08, 0x90bcd0, glass)
  b.block(276.24, 2.55, 101, 0.08, 5.1, 50.4, 0x90bcd0, glass)
  b.block(255, 2.55, 126.24, 42.4, 5.1, 0.26, 0xdce2e8, solid)
  b.block(224, 2.55, 124.24, 20.4, 5.1, 0.26, 0xdce2e8, solid)
  for (let mx = 216; mx <= 276; mx += 6) b.block(mx, 2.55, 75.76, 0.14, 5.0, 0.18, 0x455260, steel)
  for (let mz = 76; mz <= 126; mz += 6) b.block(276.24, 2.55, mz, 0.18, 5.0, 0.14, 0x455260, steel)

  // 1F West Entrance Arch facing Yaesu South Promenade (x = 214.2, z = 100, bottom y = 3.8 m!)
  b.block(214.2, 4.45, 100, 0.26, 1.3, 8.8, 0x14202e, steel)
  b.block(214.04, 3.82, 100, 0.06, 0.08, 8.6, 0x5da4e0, glow)
  atlas.addWall(214.04, 4.45, 100, 5.2, 1.22, -Math.PI * 0.5, 0, 0, 1024, 240)

  // ===========================================================================
  // 2. 2F GLAZED SKYBRIDGE & EAST PANORAMA GALLERY (y = 6..11.4, flush under Tower baseY = 14!)
  // ===========================================================================
  // Underside soffit of 2F Skybridge (x:[188,234], z:[118,130])
  b.block(211, 5.78, 124, 46, 0.28, 12.2, 0xd4dae0, solid)
  b.block(211, 5.62, 124, 44, 0.04, 0.28, 0xf2f8ff, glow)

  // 2F Roof Slab & Upper Podium Fascia Shell (y = 11.4..14 m supporting GranTokyo South shaft flush!)
  b.block(211, 11.35, 124, 46.4, 0.3, 12.4, 0xecf0f4, solid)
  b.block(255, 11.35, 101, 42.4, 0.3, 50.4, 0xecf0f4, solid)
  b.block(255, 12.7, 75.74, 42.8, 2.7, 0.36, 0xdfe4ea, solid)
  b.block(255, 12.7, 126.26, 42.8, 2.7, 0.36, 0xdfe4ea, solid)
  b.block(276.26, 12.7, 101, 0.36, 2.7, 50.8, 0xdfe4ea, solid)
  b.block(233.74, 12.7, 101, 0.36, 2.7, 50.8, 0xdfe4ea, solid)

  // 2F Sleek Architectural LED Troughs (y = 11.05 m > cameraCeiling 10.35 m!)
  b.block(211, 11.12, 124, 42, 0.08, 0.42, 0x3b4856, steel)
  b.block(211, 11.05, 124, 41.4, 0.03, 0.24, 0xf2f8ff, glow)
  for (const lz of [84, 102, 118]) {
    b.block(255, 11.12, lz, 38, 0.08, 0.44, 0x3b4856, steel)
    b.block(255, 11.05, lz, 37.4, 0.03, 0.26, 0xf2f8ff, glow)
  }

  // 2F Skybridge panoramic glass walls (South z=130.18; North z=117.82 east of GrandRoof x:[207.5,234]; West x=187.82; East stub x=234.18 z:[126,130]!)
  b.block(211, 8.6, 130.18, 46, 5.1, 0.08, 0x90bcd0, glass)
  b.block(220.75, 8.6, 117.82, 26.5, 5.1, 0.08, 0x90bcd0, glass)
  b.block(187.82, 8.6, 124, 0.08, 5.1, 12, 0x90bcd0, glass)
  b.block(234.18, 8.6, 128, 0.08, 5.1, 4.1, 0x90bcd0, glass)
  b.block(234.18, 6.2, 128, 0.22, 0.4, 4.1, 0x3b4856, steel)
  b.block(234.18, 11.15, 128, 0.24, 0.28, 4.1, 0x3b4856, steel)
  b.block(234.18, 8.6, 126.06, 0.18, 5.1, 0.14, 0x3b4856, steel)
  for (let gx = 188; gx <= 234; gx += 4.6) {
    b.block(gx, 8.6, 130.18, 0.12, 5.1, 0.18, 0x3b4856, steel)
    if (gx >= 207.5) b.block(gx, 8.6, 117.82, 0.12, 5.1, 0.18, 0x3b4856, steel)
  }
  b.block(211, 6.2, 130.18, 46, 0.4, 0.22, 0x3b4856, steel)
  b.block(220.75, 6.2, 117.82, 26.5, 0.4, 0.22, 0x3b4856, steel)
  b.block(211, 11.15, 130.18, 46, 0.28, 0.24, 0x3b4856, steel)
  b.block(220.75, 11.15, 117.82, 26.5, 0.28, 0.24, 0x3b4856, steel)

  // 2F Main Panorama Gallery glass curtain walls overlooking Midtown Yaesu (East x=276.24) & Yaesu Central (North z=75.76)!
  b.block(f2Main.x0 - 0.24, 8.6, 97, 0.26, 5.2, 42, 0xe4e9ee, solid)
  b.block(255, 8.6, 126.24, 42.4, 5.2, 0.26, 0xe4e9ee, solid)
  b.block(255, 8.6, 75.76, 42.4, 5.1, 0.08, 0x90bcd0, glass)
  b.block(276.24, 8.6, 101, 0.08, 5.1, 50.4, 0x90bcd0, glass)
  for (let mx = 236; mx <= 276; mx += 5) b.block(mx, 8.6, 75.76, 0.14, 5.1, 0.18, 0x3b4856, steel)
  for (let mz = 76; mz <= 126; mz += 5) b.block(276.24, 8.6, mz, 0.18, 5.1, 0.14, 0x3b4856, steel)

  // 2F Welcome Gantry at Skybridge -> Panorama Gallery threshold (x = 234, z = 122, y = 10.45)
  b.block(234.0, 10.45, 122, 0.22, 1.15, 6.2, 0x12202e, steel)
  atlas.addWall(233.86, 10.45, 122, 4.9, 1.1, -Math.PI * 0.5, 0, 0, 1024, 240)
  atlas.addWall(234.14, 10.45, 122, 4.9, 1.1, Math.PI * 0.5, 0, 0, 1024, 240)

  // ===========================================================================
  // 3. 1F BUS LOUNGE & 2F URBAN MOBILITY PAVILIONS (strictly inside granTokyoPavilions!)
  // ===========================================================================
  function dressPavilion(p: GranTokyoPavilion) {
    const cx = (p.x0 + p.x1) * 0.5
    const cz = (p.z0 + p.z1) * 0.5
    const w = p.x1 - p.x0
    const d = p.z1 - p.z0
    const h = p.height ?? 3.3
    const is1f = p.theme === 'lobby'
    b.block(cx, p.y + h * 0.5, cz, w - 0.08, h, d - 0.08, is1f ? 0xe8edf2 : 0x182432, solid)
    b.block(cx, p.y + h - 0.22, cz, w - 0.04, 0.34, d - 0.04, 0x5da4e0, steel)
    const [tx, ty] = is1f ? [1024, 0] : [0, 300]
    for (const dir of [-1, 1]) {
      atlas.addWall(cx + dir * (w * 0.5 - 0.02), p.y + 1.55, cz, Math.min(d - 0.8, 6.4), 2.3, dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, tx, ty, 1024, 380)
      atlas.addWall(cx, p.y + 1.55, cz + dir * (d * 0.5 - 0.02), Math.min(w - 0.8, 6.4), 2.3, dir > 0 ? 0 : Math.PI, tx, ty, 1024, 380)
    }
  }
  for (const p of granTokyoPavilions) dressPavilion(p)

  // ===========================================================================
  // 4. INTERACTIVE PANORAMA LOUNGE BENCHES (inside granTokyoSouthFixtures!)
  // ===========================================================================
  for (const bench of granTokyoSouthBenches) {
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.64, 0x9c7854, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, 0x2e3944, steel, bench.yaw)
    b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildGranTokyoTexture()
  root.add(atlas.build(tex, 'Tokyo GranTokyo South 1F-2F Atlas'))

  return (pos: Pos) => {
    root.visible = pos.y > -4.5
  }
}
