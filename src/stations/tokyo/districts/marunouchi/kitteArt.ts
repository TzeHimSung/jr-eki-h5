import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  KITTE_ATRIUM_ISLAND,
  KITTE_BOUNDS,
  KITTE_ROOF_LAWN,
  kitteBenches,
  kitteObstacles,
  kitteRamps,
} from './kitteLayout.ts'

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

class KitteAtlas {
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

function buildKitteTexture() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = '#f2efe8'
    c.fillRect(0, 0, 2048, 1024)

    // 1. [0, 0, 1024, 240] KITTE Marunouchi Iconic Red-and-White Emblem Banner
    {
      c.fillStyle = '#faf8f4'
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#cc2929'
      c.fillRect(0, 0, 1024, 16)
      c.fillRect(0, 224, 1024, 16)
      // Red postal mark emblem
      c.fillStyle = '#cc2929'
      c.fillRect(54, 48, 144, 144)
      label(c, '〒', 126, 126, 92, '#ffffff', 900, 'center')
      label(c, 'KITTE 丸の内', 238, 98, 72, '#1d2228', 900, 'left', 740)
      label(c, 'JP TOWER  ·  FORMER TOKYO CENTRAL POST OFFICE (1931)', 240, 174, 26, '#5c554c', 700, 'left', 740)
    }

    // 2. [1024, 0, 1024, 240] 6F KITTE Garden Rooftop Observatory Sign
    {
      const x = 1024
      c.fillStyle = '#1b2620'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#78b464'
      c.fillRect(x, 0, 1024, 14)
      c.fillRect(x, 226, 1024, 14)
      label(c, 'KITTE ガーデン  6F 屋上庭園', x + 512, 92, 62, '#ffffff', 900, 'center', 940)
      label(c, 'KITTE GARDEN ROOFTOP OBSERVATORY  ·  TOKYO STATION PANORAMA', x + 512, 168, 28, '#c8e8b8', 700, 'center', 940)
    }

    // 3. [0, 260, 1024, 340] B1 KITTE GRANCHE Warm Wooden Boutique Showcase
    {
      const y = 260
      c.fillStyle = '#2d231c'
      c.fillRect(0, y, 1024, 340)
      for (let i = 0; i < 4; i++) {
        const bx = 36 + i * 242
        const wg = c.createLinearGradient(bx, y + 36, bx, y + 290)
        wg.addColorStop(0, '#fff7e4')
        wg.addColorStop(0.7, '#d8aa72')
        wg.addColorStop(1, '#5c3c24')
        c.fillStyle = wg
        c.fillRect(bx, y + 36, 214, 250)
        c.fillStyle = '#cc2929'
        c.fillRect(bx + 20, y + 54, 174, 42)
        const names = ['KITTE GRANCHÉ', '東京グルメ', '和菓子・弁当', '丸の内ベーカリー']
        label(c, names[i], bx + 107, y + 76, 22, '#ffffff', 800, 'center', 164)
      }
      label(c, 'KITTE GRANCHÉ  B1F  FOOD & REGIONAL SPECIALTIES', 512, y + 314, 22, '#ffe6b8', 700, 'center', 940)
    }

    // 4. [1024, 260, 1024, 340] 2F Intermediatheque & Former Postmaster Heritage Plaque
    {
      const x = 1024
      const y = 260
      c.fillStyle = '#221c18'
      c.fillRect(x, y, 1024, 340)
      c.strokeStyle = '#c8a45c'
      c.lineWidth = 6
      c.strokeRect(x + 24, y + 24, 976, 292)
      label(c, 'INTERMEDIATHEQUE  ·  旧東京中央郵便局長室', x + 512, y + 108, 42, '#fff5e0', 800, 'center', 920)
      label(c, 'The University Museum, The University of Tokyo  ×  Japan Post', x + 512, y + 178, 28, '#e6cc98', 650, 'center', 920)
      label(c, '1931年竣工 吉田鉄郎設計 モダニズム保存建築  ·  丸の内駅舎眺望', x + 512, y + 246, 26, '#c8d6e0', 600, 'center', 920)
    }

    // 5. [0, 620, 1024, 360] 1F KITTE Atrium Red Promotional Digital Screen (matching 1f_6f_kitte_marunouchi_06.jpg!)
    {
      const y = 620
      const g = c.createLinearGradient(0, y, 1024, y + 360)
      g.addColorStop(0, '#c81d48')
      g.addColorStop(0.55, '#e8385a')
      g.addColorStop(1, '#8c1438')
      c.fillStyle = g
      c.fillRect(0, y, 1024, 360)
      label(c, 'KITTE MARUNOUCHI', 512, y + 116, 68, '#ffffff', 900, 'center', 940)
      label(c, 'WINTER ILLUMINATION & 6F ROOFTOP GARDEN', 512, y + 206, 36, '#ffe6a8', 750, 'center', 940)
      label(c, 'B1 KITTE GRANCHÉ  ·  1F ATRIUM  ·  2F GALLERY  ·  6F GARDEN', 512, y + 286, 28, '#ffd8e4', 650, 'center', 940)
    }
  })
}

export function kitteArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo KITTE Marunouchi (JP Tower B1-6F)'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new KitteAtlas(2048, 1024)
  const { x0, x1, z0, z1, voidX0, voidX1, voidZ0, voidZ1 } = KITTE_BOUNDS
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  const spanX = x1 - x0
  const spanZ = z1 - z0

  // ===========================================================================
  // 1. B1 KITTE GRANCHE (y = -6) — Ceiling, Walls & Boutiques
  // ===========================================================================
  const b1Cuts: Box2D[] = [
    ...kitteRamps.filter((r) => r.from.y === -6).map((r) => rampWellCut(r, 0.24, 0.72)),
    { x0: -125.7, x1: -122.3, z0: 114.5, z1: 117.5 }, // kitteLift shaft
  ]
  for (const t of subtractBoxes({ x0, z0, x1, z1: 128 }, b1Cuts)) {
    b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xeae4d8, solid)
  }
  for (const lz of [92, 106, 120]) {
    for (const s of subtractBoxes({ x0: x0 + 2, z0: lz - 0.22, x1: x1 - 2, z1: lz + 0.22 }, b1Cuts)) {
      if (s.x1 - s.x0 < 1.5) continue
      b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.1, 0.42, 0x45403a, steel)
      b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, 0xfff1d4, glow)
    }
  }
  // B1 Perimeter walls (East edge x = -76 open into kitteLink!)
  b.block(x0 - 0.18, -4.0, 106, 0.28, 4.1, 44.4, 0xe8e2d6, solid)
  b.block(cx, -4.0, z0 - 0.18, spanX, 4.1, 0.28, 0xe8e2d6, solid)
  b.block(cx, -4.0, 128.24, spanX, 4.1, 0.28, 0xe8e2d6, solid)
  // Open B1 KITTE overhead entry banner at x = -76.1 (y = -2.62, clear headroom > 3.0 m!)
  b.block(-76.1, -2.55, 106, 0.22, 0.88, 6.2, 0x241d18, steel)
  atlas.addWall(-75.96, -2.55, 106, 5.4, 0.78, Math.PI * 0.5, 0, 0, 1024, 240)
  atlas.addWall(-76.24, -2.55, 106, 5.4, 0.78, -Math.PI * 0.5, 0, 0, 1024, 240)

  // ===========================================================================
  // 2. PRESERVED 1931 TOKYO CENTRAL POST OFFICE WHITE TILE EXTERIOR FACADE (y = 0..22 m!)
  // ===========================================================================
  const whiteTile = 0xf2efe8
  const darkMullion = 0x2a2f36
  // North facade (z = 83.72, y = 0..22 m): iconic modernist white horizontal bands + dark glazed windows
  for (const bandY of [5.4, 10.6, 15.8, 21.1]) {
    b.block(cx, bandY, z0 - 0.28, spanX + 0.6, 1.35, 0.56, whiteTile, solid)
  }
  for (let px = x0; px <= x1; px += 9) {
    b.block(px, 11.0, z0 - 0.28, 1.1, 22.0, 0.56, whiteTile, solid)
  }
  b.block(cx, 11.0, z0 - 0.34, spanX - 0.4, 21.4, 0.08, 0x7aa4b8, glass)
  // East facade (x = -75.72, facing Marunouchi South Plaza!): open grand entrance portals on 1F (y = 0..4.8 m),
  // preserved white 1931 glazed modernist colonnade rising from y = 5.0 to y = 22 m!
  for (const bandY of [5.4, 10.6, 15.8, 21.1]) {
    b.block(x1 + 0.28, bandY, cz, 0.56, 1.35, spanZ + 0.6, whiteTile, solid)
  }
  for (let pz = z0; pz <= z1; pz += 8) {
    // Keep 1F east entrance & SE breezeway into TOKIA (pz > z0) 100% clear of columns at y = 0!
    const isPortal = pz > z0
    if (isPortal) {
      b.block(x1 + 0.28, 13.5, pz, 0.56, 17.0, 1.05, whiteTile, solid)
    } else {
      b.block(x1 + 0.28, 11.0, pz, 0.56, 22.0, 1.05, whiteTile, solid)
    }
  }
  b.block(x1 + 0.34, 13.5, cz, 0.08, 16.6, spanZ - 0.6, 0x82acc0, glass)
  // Crisp KITTE Marunouchi entrance frieze above the 1F East Portal (y = 5.4, facing +X East!)
  b.block(x1 + 0.58, 5.4, 116, 0.2, 1.72, 8.2, 0x22262c, steel)
  atlas.addWall(x1 + 0.7, 5.4, 116, 7.6, 1.56, Math.PI * 0.5, 0, 0, 1024, 240)

  // South & West outer enclosure walls (full 1F South breezeway y:[0,4.8] open seamlessly into TOKIA 1F Promenade!)
  b.block(cx, 13.4, z1 + 0.28, spanX + 0.6, 17.2, 0.52, whiteTile, solid)
  b.block(x0 - 0.28, 11.0, cz, 0.52, 22.0, spanZ, whiteTile, solid)

  // ===========================================================================
  // 3. KENGO KUMA SUNLIT ATRIUM: 1F-2F CEILINGS, TURQUOISE GLASS & CEDAR TERRACES, SKYLIGHT ROOF
  // ===========================================================================
  // 1F Ceiling under the 2F Gallery Ring (y = 5.14 m, open in central Atrium Void [-118,-92] x [96,134]!)
  const cuts1f: Box2D[] = [
    ...kitteRamps.filter((r) => r.from.y === 0).map((r) => rampWellCut(r, 0.22, 0.65)),
    { x0: -125.7, x1: -122.3, z0: 114.5, z1: 117.5 },
  ]
  const ring2fRects: readonly Box2D[] = [
    { x0: -92, z0: 84, x1: -76, z1: 148 },
    { x0: -130, z0: 84, x1: -118, z1: 148 },
    { x0: -118, z0: 84, x1: -92, z1: 96 },
    { x0: -118, z0: 134, x1: -92, z1: 148 },
  ]
  for (const r of ring2fRects) {
    for (const t of subtractBoxes(r, cuts1f)) {
      b.block((t.x0 + t.x1) * 0.5, 5.14, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xeae4d8, solid)
    }
  }
  // Warm linear ceiling lights around 1F perimeter beneath 2F gallery
  for (const lx of [-124, -84]) {
    for (const s of subtractBoxes({ x0: lx - 0.22, z0: 86, x1: lx + 0.22, z1: 146 }, cuts1f)) {
      if (s.z1 - s.z0 < 1.5) continue
      b.block(lx, 4.96, (s.z0 + s.z1) * 0.5, 0.42, 0.08, s.z1 - s.z0, 0x45403a, steel)
      b.block(lx, 4.90, (s.z0 + s.z1) * 0.5, 0.22, 0.03, s.z1 - s.z0 - 0.2, 0xfff3d8, glow)
    }
  }

  // Iconic Kengo Kuma multi-level Atrium Balconies (2F walkable + decorative 3F/4F/5F upper tiers at y = 10, 14, 18 m!)
  // Turquoise-tinted vertical-frit glass spandrels + warm cedar handrails matching 1f_6f_kitte_marunouchi_06.jpg!
  const atriumLevels = [6, 10, 14, 18]
  for (const ly of atriumLevels) {
    const isWalk2f = ly === 6
    const rimCol = 0x7cb8b0 // iconic KITTE frosted seafoam/turquoise glass spandrel!
    // East & West atrium edges (x = voidX1 = -92 and x = voidX0 = -118)
    for (const [ex, dir] of [
      [voidX1 - 0.06, -1],
      [voidX0 + 0.06, 1],
    ] as const) {
      b.block(ex, ly - 0.35, (voidZ0 + voidZ1) * 0.5, 0.14, 0.72, voidZ1 - voidZ0, rimCol, glass)
      b.block(ex, ly + 0.55, (voidZ0 + voidZ1) * 0.5, 0.06, 1.06, voidZ1 - voidZ0, 0x9ac4c0, glass)
      b.block(ex, ly + 1.1, (voidZ0 + voidZ1) * 0.5, 0.12, 0.08, voidZ1 - voidZ0, 0xa87a4e, solid)
      b.block(ex + dir * 0.1, ly - 0.05, (voidZ0 + voidZ1) * 0.5, 0.04, 0.04, voidZ1 - voidZ0 - 0.4, 0xffe4aa, glow)
    }
    // North & South atrium edges (z = voidZ0 = 96 and z = voidZ1 = 134)
    for (const [ez, dir] of [
      [voidZ0 + 0.06, 1],
      [voidZ1 - 0.06, -1],
    ] as const) {
      b.block((voidX0 + voidX1) * 0.5, ly - 0.35, ez, voidX1 - voidX0, 0.72, 0.14, rimCol, glass)
      b.block((voidX0 + voidX1) * 0.5, ly + 0.55, ez, voidX1 - voidX0, 1.06, 0.06, 0x9ac4c0, glass)
      b.block((voidX0 + voidX1) * 0.5, ly + 1.1, ez, voidX1 - voidX0, 0.08, 0.12, 0xa87a4e, solid)
      b.block((voidX0 + voidX1) * 0.5, ly - 0.05, ez + dir * 0.1, voidX1 - voidX0 - 0.4, 0.04, 0.04, 0xffe4aa, glow)
    }
    // Upper decorative floor slabs & warm gallery wall glows on 3F/4F/5F (non-walkable visual tiers above 2F)
    if (!isWalk2f) {
      for (const r of ring2fRects) {
        b.block((r.x0 + r.x1) * 0.5, ly - 0.15, (r.z0 + r.z1) * 0.5, r.x1 - r.x0 - 0.6, 0.24, r.z1 - r.z0 - 0.6, 0xd8cfc2, solid)
      }
    }
  }

  // Dramatic 6-Story Structural Steel Grid Skylight crowning the KITTE Atrium (steel grid below luminous sky panel!)
  for (let gx = voidX0; gx <= voidX1; gx += 5.2) {
    b.block(gx, 21.32, (voidZ0 + voidZ1) * 0.5, 0.28, 0.38, voidZ1 - voidZ0, 0x3b444e, steel)
  }
  for (let gz = voidZ0; gz <= voidZ1; gz += 5.4) {
    b.block((voidX0 + voidX1) * 0.5, 21.32, gz, voidX1 - voidX0, 0.38, 0.28, 0x3b444e, steel)
  }
  b.block((voidX0 + voidX1) * 0.5, 21.62, (voidZ0 + voidZ1) * 0.5, voidX1 - voidX0 - 0.6, 0.06, voidZ1 - voidZ0 - 0.6, 0xf6f8ff, glow)

  // Iconic Red Promotional Atrium Digital Screen on 1F West Atrium Wall (matching 1f_6f_kitte_marunouchi_06.jpg!)
  b.block(x0 + 0.18, 2.35, 102, 0.18, 2.6, 7.2, 0x1a1e24, steel)
  atlas.addWall(x0 + 0.3, 2.35, 102, 6.8, 2.38, Math.PI * 0.5, 0, 620, 1024, 360)

  // B1/1F/2F Boutique & Museum Blocks (strictly inside kitteObstacles!)
  for (const blk of kitteObstacles) {
    const bx = (blk.x0 + blk.x1) * 0.5
    const bz = (blk.z0 + blk.z1) * 0.5
    const bw = blk.x1 - blk.x0
    const bd = blk.z1 - blk.z0
    const bh = blk.height ?? 3.7
    const is2f = blk.y === 6
    b.block(bx, blk.y + bh * 0.5, bz, bw - 0.08, bh, bd - 0.08, is2f ? 0x2a211b : 0x3a2d24, solid)
    b.block(bx, blk.y + bh - 0.28, bz, bw - 0.04, 0.46, bd - 0.04, is2f ? 0xc8a45c : 0xcc2929, solid)
    for (const s of [-1, 1]) {
      atlas.addWall(
        bx,
        blk.y + 1.65,
        bz + s * (bd * 0.5 - 0.01),
        Math.min(bw - 1.0, 9.2),
        2.3,
        s > 0 ? 0 : Math.PI,
        is2f ? 1024 : 0,
        260,
        1024,
        340,
      )
    }
  }

  // 1F Atrium Central Modern Art Sculpture Pedestal (strictly inside KITTE_ATRIUM_ISLAND!)
  const isl = KITTE_ATRIUM_ISLAND
  const ix = (isl.x0 + isl.x1) * 0.5
  const iz = (isl.z0 + isl.z1) * 0.5
  b.block(ix, 0.45, iz, 5.8, 0.9, 5.8, 0xeae5db, solid)
  b.block(ix, 0.92, iz, 5.9, 0.06, 5.9, 0xa87a4e, solid)
  // Minimalist warm illuminated architectural origami tree / lantern installation inside atrium island
  b.pipe(ix, 0.95, iz, ix, 4.6, iz, 0.28, 0xc8a668, steel)
  b.dot(ix, 3.6, iz, 2.2, 2.2, 2.2, 0xfff0cc, glow, true)

  // ===========================================================================
  // 4. 6F KITTE GARDEN ROOFTOP OBSERVATORY (y = 22 m!)
  // ===========================================================================
  const ry = 22
  // Frameless panoramic glass overlook balustrade around all 4 outer edges (strictly outside walkable!)
  const addRoofRail = (xA: number, zA: number, xB: number, zB: number) => {
    const len = Math.hypot(xB - xA, zB - zA)
    const alongZ = Math.abs(zB - zA) > Math.abs(xB - xA)
    const rx = (xA + xB) * 0.5
    const rz = (zA + zB) * 0.5
    b.block(rx, ry + 0.14, rz, alongZ ? 0.24 : len, 0.28, alongZ ? len : 0.24, whiteTile, solid)
    b.block(rx, ry + 0.72, rz, alongZ ? 0.05 : len - 0.1, 1.02, alongZ ? len - 0.1 : 0.05, 0x8fb8c8, glass)
    b.block(rx, ry + 1.24, rz, alongZ ? 0.11 : len, 0.075, alongZ ? len : 0.11, steelGray, steel)
    const n = Math.max(2, Math.round(len / 4.5))
    for (let i = 0; i <= n; i++) {
      const f = i / n
      b.block(xA + (xB - xA) * f, ry + 0.72, zA + (zB - zA) * f, 0.07, 1.06, 0.07, darkMullion, steel)
    }
  }
  addRoofRail(x1 + 0.12, z0, x1 + 0.12, z1) // East panoramic rim facing Red Brick Tokyo Station!
  addRoofRail(x0, z0 - 0.12, x1, z0 - 0.12) // North panoramic rim facing Marunouchi Plaza!
  addRoofRail(x0 - 0.12, z0, x0 - 0.12, z1) // West rim toward JP Tower shaft
  addRoofRail(x0, z1 + 0.12, x1, z1 + 0.12) // South rim

  // 6F KITTE Garden Central Landscaped Lawn & Ornamental Trees (strictly inside KITTE_ROOF_LAWN!)
  const rl = KITTE_ROOF_LAWN
  const rlx = (rl.x0 + rl.x1) * 0.5
  const rlz = (rl.z0 + rl.z1) * 0.5
  const rlw = rl.x1 - rl.x0
  const rld = rl.z1 - rl.z0
  b.block(rlx, ry + 0.24, rlz, rlw - 0.06, 0.48, rld - 0.06, 0x8c6844, solid) // cedar border curb
  b.block(rlx, ry + 0.50, rlz, rlw - 0.65, 0.08, rld - 0.65, 0x3b6434, solid) // lush rooftop lawn
  // Warm garden deck perimeter LED glow strip
  b.block(rlx, ry + 0.1, rl.z0 + 0.04, rlw - 0.4, 0.04, 0.05, 0xffe4a8, glow)
  b.block(rl.x1 - 0.04, ry + 0.1, rlz, 0.05, 0.04, rld - 0.4, 0xffe4a8, glow)
  // Low ornamental Japanese trees & architectural illuminated garden bollards strictly inside lawn
  for (const [tx, tz] of [
    [-112, 113],
    [-100, 113],
    [-112, 127],
    [-100, 127],
  ] as const) {
    b.pipe(tx, ry + 0.5, tz, tx, ry + 3.2, tz, 0.18, 0x4b3b2d, solid)
    b.dot(tx, ry + 4.1, tz, 2.8, 2.2, 2.8, 0x4a763a, solid, true)
    b.dot(tx, ry + 0.58, tz + 0.55, 0.22, 0.08, 0.22, 0xffe4a8, glow)
  }
  // Crisp KITTE Garden 6F Observatory Signboard mounted cleanly on the rooftop lawn border!
  b.block(-106, ry + 1.35, rl.z0 + 0.6, 5.4, 1.3, 0.14, 0x1b2620, steel)
  atlas.addWall(-106, ry + 1.35, rl.z0 + 0.52, 5.1, 1.18, Math.PI, 1024, 0, 1024, 240)

  // Interactive Cedar Benches on 6F KITTE Garden & 1F Atrium (strictly inside kitteFixtures!)
  for (const bench of kitteBenches) {
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.62, 0xa87a4e, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, 0x3b4048, steel, bench.yaw)
    b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildKitteTexture()
  root.add(atlas.build(tex, 'Tokyo KITTE Marunouchi Atlas'))

  return (pos: Pos) => {
    // Visible from B1 up to 6F Garden (cull when deep underground in Sobu/Keiyo B4-B5)
    root.visible = pos.y > -11.5
  }
}
