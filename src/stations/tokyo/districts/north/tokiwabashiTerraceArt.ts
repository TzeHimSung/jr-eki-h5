import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  TOKIWABASHI_PLANTERS,
  TOKIWABASHI_TERRACE_BOUNDS,
  tokiwabashiBenches,
  tokiwabashiTerraceObstacles,
  tokiwabashiTerraceRamps,
} from './tokiwabashiTerraceLayout.ts'

type Box2D = { x0: number; z0: number; x1: number; z1: number }

class TokiwabashiAtlas {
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

function buildTokiwabashiTexture() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = '#1b1d22'
    c.fillRect(0, 0, 2048, 1024)

    // 1. [0, 0, 1024, 260] Tokiwabashi Tower TOKYO TORCH Terrace Exterior Portal Sign
    {
      c.fillStyle = '#1a1d24'
      c.fillRect(0, 0, 1024, 260)
      c.fillStyle = '#e88b32'
      c.fillRect(0, 0, 1024, 16)
      c.fillRect(0, 244, 1024, 16)
      label(c, 'TOKYO TORCH Terrace  ·  常盤橋タワー', 512, 98, 52, '#ffffff', 900, 'center', 940)
      label(c, '1F–2F DINING & TERRACE  ·  KOI POND & TORCH TOWER VIEW', 512, 182, 28, '#ffd498', 700, 'center', 940)
    }

    // 2. [1024, 0, 1024, 420] Warm Bistro / Craft Beer & Italian Dining Pavilion Showcase
    {
      const x = 1024
      c.fillStyle = '#261e18'
      c.fillRect(x, 0, 1024, 420)
      c.fillStyle = '#e88b32'
      c.fillRect(x, 0, 1024, 18)
      // Warm backlit restaurant arch bays
      for (let i = 0; i < 4; i++) {
        const bx = x + 36 + i * 242
        c.fillStyle = '#fff0cc'
        c.fillRect(bx, 96, 212, 288)
        c.fillStyle = '#32261c'
        c.fillRect(bx + 14, 260, 184, 110)
        c.fillStyle = '#d49a4a'
        c.fillRect(bx + 24, 224, 164, 22)
      }
      label(c, 'TOKYO TORCH TERRACE  ·  CRAFT DINING & WINE BAR', x + 512, 56, 34, '#fff8ea', 850, 'center', 940)
    }

    // 3. [0, 300, 1024, 280] 2F Terrace Overlook Plaque
    {
      const y = 300
      c.fillStyle = '#181e26'
      c.fillRect(0, y, 1024, 280)
      c.fillStyle = '#e88b32'
      c.fillRect(0, y, 1024, 14)
      c.fillRect(0, y + 266, 1024, 14)
      label(c, '2F 展望テラス  ·  TOKYO TORCH TERRACE DECK', 512, y + 104, 46, '#ffffff', 900, 'center', 940)
      label(c, 'OVERLOOKING TOKYO TORCH KOI POND & RISING 385m TORCH TOWER', 512, y + 194, 26, '#ffd69a', 720, 'center', 940)
    }
  })
}

export function tokiwabashiTerraceArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Tokiwabashi Tower TOKYO TORCH Terrace (1F-2F)'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new TokiwabashiAtlas(2048, 1024)

  const B = TOKIWABASHI_TERRACE_BOUNDS
  const f1Cuts = tokiwabashiTerraceRamps.map((r) => rampWellCut(r, 0.24, 0.72))
  const bronze = 0x262930

  // 1. 1F Ceiling beneath 2F Terrace & Indoor Dining Hall (punched cleanly around 1F->2F ramp!)
  for (const t of subtractBoxes({ x0: B.f1Lobby.x0, z0: B.f1Lobby.z0, x1: B.f1Lobby.x1, z1: B.f1Lobby.z1 }, f1Cuts)) {
    b.block((t.x0 + t.x1) * 0.5, 4.94, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.22, t.z1 - t.z0, 0xd8cec0, solid)
  }
  for (const lz of [-318, -304, -290]) {
    for (const s of subtractBoxes({ x0: B.f1Lobby.x0 + 2, z0: lz - 0.22, x1: B.f1Lobby.x1 - 2, z1: lz + 0.22 }, f1Cuts)) {
      if (s.x1 - s.x0 < 1.5) continue
      b.block((s.x0 + s.x1) * 0.5, 4.76, lz, s.x1 - s.x0, 0.08, 0.42, bronze, steel)
      b.block((s.x0 + s.x1) * 0.5, 4.7, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, 0xfff0cc, glow)
    }
  }

  // 2. 2F Indoor Dining Hall Ceiling (x: [262, 290], y = 10.6..12.2 supporting the 212 m upper shaft!)
  // Keeping West Terrace Balcony x:[246,262] 100% OPEN SKY!
  b.block(276, 11.4, -304, 28.4, 1.6, 48.6, bronze, steel)
  b.block(276, 10.52, -304, 27.6, 0.08, 47.6, 0xe8dfd0, solid)
  for (const lz of [-318, -304, -290]) {
    b.block(276, 10.44, lz, 24, 0.03, 0.24, 0xffecc4, glow)
  }

  // 3. Dark-Bronze Glazed Tokiwabashi Podium Walls (matching 1f_38f_tokiwabashi_tower_01.jpg!)
  // 1F Perimeter (West face x = 246 stays WIDE OPEN into TOKYO TORCH Park!)
  b.block(B.f1Lobby.x1 + 0.24, 6.1, -304, 0.36, 12.2, 48.6, bronze, steel)
  b.block(268, 2.5, B.f1Lobby.z0 - 0.24, 44.6, 5.0, 0.32, bronze, steel)
  b.block(268, 2.5, B.f1Lobby.z1 + 0.24, 44.6, 5.0, 0.32, bronze, steel)
  // Dark-bronze architectural horizontal spandrel & illuminated sign facing West across Koi Pond!
  b.block(246.15, 5.45, -304, 0.38, 1.12, 48.6, bronze, steel)
  b.block(245.88, 5.45, -304, 0.22, 1.85, 9.6, 0x1a1d24, steel)
  atlas.addWall(245.74, 5.45, -304, 9.0, 1.7, -Math.PI * 0.5, 0, 0, 1024, 260)

  // 2F Indoor North/South walls (x: [262, 290]) + West glass curtain header (above 2F indoor/balcony transition)
  b.block(276, 8.6, B.f2Terrace.z0 - 0.24, 28.4, 5.2, 0.32, bronze, steel)
  b.block(276, 8.6, B.f2Terrace.z1 + 0.24, 28.4, 5.2, 0.32, bronze, steel)
  b.block(262.1, 11.4, -304, 0.38, 1.6, 48.6, bronze, steel)
  b.block(261.9, 10.9, -304, 0.22, 1.35, 6.8, 0x181e26, steel)
  atlas.addWall(261.76, 10.9, -304, 6.4, 1.24, -Math.PI * 0.5, 0, 300, 1024, 280)

  // 4. Frameless Panoramic Glass Overlook Balustrade framing 2F West, North & South Open-Air Terrace Deck!
  const addRail = (xA: number, zA: number, xB: number, zB: number) => {
    const len = Math.hypot(xB - xA, zB - zA)
    const alongZ = Math.abs(zB - zA) > Math.abs(xB - xA)
    const rx = (xA + xB) * 0.5
    const rz = (zA + zB) * 0.5
    b.block(rx, 6.14, rz, alongZ ? 0.22 : len, 0.28, alongZ ? len : 0.22, bronze, steel)
    b.block(rx, 6.72, rz, alongZ ? 0.05 : len - 0.1, 1.04, alongZ ? len - 0.1 : 0.05, 0x90b8c8, glass)
    b.block(rx, 7.24, rz, alongZ ? 0.1 : len, 0.075, alongZ ? len : 0.1, steelGray, steel)
    const n = Math.max(2, Math.round(len / 4.5))
    for (let i = 0; i <= n; i++) {
      const f = i / n
      b.block(xA + (xB - xA) * f, 6.72, zA + (zB - zA) * f, 0.07, 1.06, 0.07, bronze, steel)
    }
  }
  addRail(246.1, -328, 246.1, -280)
  addRail(246.1, -328.1, 262, -328.1)
  addRail(246.1, -279.9, 262, -279.9)

  // 5. 1F & 2F Warm Dining Pavilions (strictly inside tokiwabashiTerraceObstacles!)
  for (const blk of tokiwabashiTerraceObstacles) {
    const bx = (blk.x0 + blk.x1) * 0.5
    const bz = (blk.z0 + blk.z1) * 0.5
    const bw = blk.x1 - blk.x0
    const bd = blk.z1 - blk.z0
    const bh = blk.height ?? 3.7
    b.block(bx, blk.y + bh * 0.5, bz, bw - 0.08, bh, bd - 0.08, 0x261e18, solid)
    b.block(bx, blk.y + bh - 0.24, bz, bw - 0.04, 0.36, bd - 0.04, 0xe88b32, steel)
    atlas.addWall(blk.x0 + 0.01, blk.y + 1.72, bz, bd - 1.2, 2.75, -Math.PI * 0.5, 1024, 0, 1024, 420)
    atlas.addWall(bx, blk.y + 1.72, blk.z1 - 0.01, bw - 1.2, 2.75, 0, 1024, 0, 1024, 420)
  }

  // 6. 2F Terrace Planter Boxes & Warm Timber Viewing Benches
  for (const pl of TOKIWABASHI_PLANTERS) {
    const lx = (pl.x0 + pl.x1) * 0.5
    const lz = (pl.z0 + pl.z1) * 0.5
    const lw = pl.x1 - pl.x0
    const ld = pl.z1 - pl.z0
    b.block(lx, pl.y + 0.24, lz, lw - 0.06, 0.48, ld - 0.06, bronze, steel)
    b.block(lx, pl.y + 0.5, lz, lw - 0.42, 0.08, ld - 0.42, 0x3b6634, solid)
    for (const dz of [-2.4, 2.4]) {
      b.pipe(lx, pl.y + 0.5, lz + dz, lx, pl.y + 2.5, lz + dz, 0.13, 0x4b3b2d, solid)
      b.dot(lx, pl.y + 3.1, lz + dz, 2.1, 1.8, 2.1, 0x547e40, solid, true)
      b.dot(lx, pl.y + 0.56, lz + dz, 0.22, 0.08, 0.22, 0xffe4a0, glow)
    }
  }

  for (const bench of tokiwabashiBenches) {
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.62, 0xa87c50, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, bronze, steel, bench.yaw)
    b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildTokiwabashiTexture()
  root.add(atlas.build(tex, 'Tokyo Tokiwabashi Tower TOKYO TORCH Terrace Atlas'))

  return (pos: Pos) => {
    root.visible = pos.y > -4.2
  }
}
