import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, steelGray } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { GRANDROOF_DECK, grandRoofPlanters } from './yaesuDeckLayout.ts'

class YaesuDeckAtlas {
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

function buildYaesuDeckTexture() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = '#181e26'
    c.fillRect(0, 0, 2048, 1024)

    // 1. [0, 0, 1024, 240] Daimaru Tokyo Luxury Champagne-Gold Portal Header
    {
      const g = c.createLinearGradient(0, 0, 1024, 0)
      g.addColorStop(0, '#1e1a16')
      g.addColorStop(0.5, '#2b241d')
      g.addColorStop(1, '#1e1a16')
      c.fillStyle = g
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#d4af62'
      c.fillRect(0, 0, 1024, 12)
      c.fillRect(0, 228, 1024, 12)
      // Peacock-inspired gold emblem badge
      c.strokeStyle = '#e8c87a'
      c.lineWidth = 6
      c.beginPath()
      c.arc(118, 120, 56, 0, Math.PI * 2)
      c.stroke()
      label(c, '大', 118, 124, 58, '#f4d98e', 900, 'center')
      label(c, 'DAIMARU  大丸東京店', 208, 92, 68, '#fffaf0', 800, 'left', 780)
      label(c, 'GRANTOKYO NORTH TOWER  ·  B1F HOPPE TOWN — 13F DINING', 210, 174, 28, '#e6cc92', 600, 'left', 780)
    }

    // 2. [1024, 0, 1024, 240] GranTokyo South Tower 2F Header
    {
      const x = 1024
      c.fillStyle = '#141e2a'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#6fb0e8'
      c.fillRect(x, 0, 1024, 12)
      c.fillRect(x, 228, 1024, 12)
      label(c, 'GRANTOKYO SOUTH TOWER', x + 512, 92, 64, '#ffffff', 800, 'center', 940)
      label(c, 'グラントウキョウサウスタワー  ·  2F DECK / HIGHWAY BUS', x + 512, 174, 30, '#b8d6f0', 600, 'center', 940)
    }

    // 3. [0, 260, 1024, 340] GrandRoof 2F Warm Glazed Bistro & Cafe Interior Showcase
    {
      const y = 260
      const g = c.createLinearGradient(0, y, 0, y + 340)
      g.addColorStop(0, '#3a2a1f')
      g.addColorStop(0.45, '#8a623c')
      g.addColorStop(0.85, '#c89b66')
      g.addColorStop(1, '#2c2018')
      c.fillStyle = g
      c.fillRect(0, y, 1024, 340)
      for (let i = 0; i < 5; i++) {
        const lx = 104 + i * 204
        const lg = c.createRadialGradient(lx, y + 72, 8, lx, y + 72, 88)
        lg.addColorStop(0, '#fffef4')
        lg.addColorStop(0.5, '#ffe09999')
        lg.addColorStop(1, '#ffaa4400')
        c.fillStyle = lg
        c.fillRect(lx - 90, y, 180, 170)
        c.fillStyle = '#fff3d4'
        c.beginPath()
        c.arc(lx, y + 72, 16, 0, Math.PI * 2)
        c.fill()
      }
      // Subtle dining counter silhouettes
      c.fillStyle = '#32241a'
      c.fillRect(28, y + 228, 968, 92)
      label(c, 'GRANROOF  2F  TERRACE  DINING', 512, y + 178, 42, '#fff5e0', 750, 'center', 900)
    }

    // 4. [1024, 260, 1024, 340] GrandRoof 2F Garden & Yaesu Skyline Orientation Board
    {
      const x = 1024
      const y = 260
      c.fillStyle = '#18222c'
      c.fillRect(x, y, 1024, 340)
      c.fillStyle = '#009944'
      c.fillRect(x, y, 1024, 16)
      label(c, 'GRANROOF 2F  グランルーフ ペデストリアンデッキ', x + 48, y + 74, 38, '#ffffff', 800, 'left', 930)
      label(c, '← 北：大丸東京店 2F / GranTokyo北塔 / TOFROM YAESU', x + 48, y + 148, 30, '#e8f2fc', 650, 'left', 930)
      label(c, '→ 南：GranTokyo南塔 / 東京ミッドタウン八重洲 / 高速バス', x + 48, y + 214, 30, '#e8f2fc', 650, 'left', 930)
      label(c, '↓ 1F 八重洲中央口・北口・南口  /  B1F 東京駅一番街・ヤエチカ', x + 48, y + 282, 28, '#ffd98a', 700, 'left', 930)
    }
  })
}

export function yaesuDeckArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Yaesu GrandRoof 2F Deck'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new YaesuDeckAtlas(2048, 1024)

  const { y, x0, x1, z0, z1 } = GRANDROOF_DECK
  const lenZ = z1 - z0

  // 1. Structural 2F Deck Fascia Edge Beam & Warm Soffit Underside Cove (strictly outside x1 = 207.5 & z = ±118)
  b.block(x1 + 0.14, y - 0.24, 0, 0.36, 0.56, lenZ + 0.6, 0x3b424a, steel)
  b.block(x1 + 0.33, y - 0.02, 0, 0.05, 0.08, lenZ, 0xffe8b8, glow)
  // Frameless tempered glass balustrade along East overlook edge (x = 207.58, strictly outside walkable x <= 207.5)
  b.block(x1 + 0.08, y + 0.1, 0, 0.16, 0.2, lenZ, 0x454d56, steel)
  b.block(x1 + 0.08, y + 0.64, 0, 0.045, 0.96, lenZ - 0.2, 0x90b9c8, glass)
  b.block(x1 + 0.08, y + 1.15, 0, 0.11, 0.075, lenZ, steelGray, steel)
  for (let z = z0; z <= z1; z += 4) {
    b.block(x1 + 0.08, y + 0.64, z, 0.06, 1.06, 0.06, 0x5c656e, steel)
  }

  // 2. Iconic Tapered Charcoal Steel GrandRoof 2F West Colonnade (matching 1f_2f_granroof_04.jpg!)
  // Columns stand strictly west of walkable x0 = 185.5 (at x = 185.05) rising from y = 6 to sail soffit y = 11.75
  for (let z = -117; z <= 117; z += 13) {
    b.pipe(185.05, y, z, 184.85, 11.72, z, 0.42, 0x394048, steel)
    b.block(185.05, y + 0.18, z, 0.64, 0.36, 0.64, 0x2a3036, steel)
    // High overhead sail diagonal strut starting at y = 10.6 (4.6 m above 2F deck -> 100% clear sightlines!)
    b.pipe(184.85, 10.65, z, 191.2, 12.18, z, 0.18, 0x8d97a0, steel)
    // Linear warm architectural downlight mounted beneath the canopy beam
    if (z < 117) {
      b.block(186.6, y + 5.15, z + 6.5, 0.22, 0.06, 9.6, 0xfff0d0, glow)
    }
  }

  // 3. West Glazed 2F GrandRoof Dining & Retail Curtain Wall (recessed strictly at x = 184.3..184.9)
  b.block(184.25, y + 2.65, 0, 0.24, 5.3, lenZ, 0x262c34, steel)
  b.block(184.62, y + 2.35, 0, 0.06, 4.4, lenZ - 4, 0x8ab4c4, glass)
  b.block(184.68, y + 4.72, 0, 0.38, 0.34, lenZ, 0x2f363e, steel)
  for (let z = -114; z <= 114; z += 6) {
    b.block(184.65, y + 2.35, z, 0.12, 4.5, 0.1, 0x4b545e, steel)
  }
  // Illuminated warm 2F bistro/dining showcases recessed behind glass every 26 m
  for (const bz of [-84, -52, -20, 14, 48, 82]) {
    atlas.addWall(184.42, y + 2.2, bz, 10.4, 3.4, Math.PI * 0.5, 0, 260, 1024, 340)
  }
  // Wayfinding directory board near central deck
  atlas.addWall(184.74, y + 2.1, -6, 3.6, 1.2, Math.PI * 0.5, 1024, 260, 1024, 340)

  // 4. North End Open Archway: GrandRoof 2F -> Walkable Daimaru Tokyo 2F Glazed Skybridge (z = -118, open x:[188,207.5]!)
  {
    const px = 197.5
    const pz = z0 - 0.04
    // Framing west pier strictly outside open skybridge width x >= 188
    b.block(186.6, y + 2.75, pz, 2.2, 5.5, 0.36, 0x26201a, solid)
    b.block(207.72, y + 2.75, pz, 0.36, 5.5, 0.36, 0xc8a45c, steel)
    // High overhead champagne-gold portal header (bottom y = 9.45 m -> 3.45 m clear walk-through headroom!)
    b.block(px, y + 4.45, pz, 21.8, 2.0, 0.28, 0x221c16, steel)
    b.block(px, y + 3.45, pz + 0.08, 21.4, 0.08, 0.06, 0xe8c87a, glow)
    atlas.addWall(px, y + 4.45, pz + 0.16, 8.2, 1.9, 0, 0, 0, 1024, 240)
  }

  // 5. South End Portal: GranTokyo South Tower 2F Portal (z = +118.25, facing -Z North)
  {
    const px = 195.5
    const pz = z1 + 0.22
    b.block(px, y + 2.75, pz + 0.15, 22, 5.5, 0.32, 0x1b242e, solid)
    b.block(px, y + 1.55, pz - 0.04, 8.8, 3.1, 0.08, 0x8cb4c4, glass)
    for (const dx of [-4.6, -2.2, 2.2, 4.6]) {
      b.block(px + dx, y + 1.55, pz - 0.06, 0.22, 3.1, 0.14, 0x768492, steel)
    }
    b.block(px, y + 3.9, pz - 0.06, 12.4, 2.2, 0.18, 0x151e28, steel)
    atlas.addWall(px, y + 3.9, pz - 0.17, 10.2, 2.0, Math.PI, 1024, 0, 1024, 240)
  }

  // 6. 1F Daimaru Tokyo North Ground-Level Entrance Portal (at z = -130.25, x = 204, facing +Z South)
  {
    const dx = 204
    const dz = -130.22
    b.block(dx, 2.8, dz - 0.15, 16, 5.6, 0.32, 0x26201a, solid)
    b.block(dx, 1.5, dz + 0.04, 7.6, 3.0, 0.08, 0x8cb4c4, glass)
    b.block(dx, 3.95, dz + 0.06, 11.4, 2.1, 0.18, 0x221c16, steel)
    atlas.addWall(dx, 3.95, dz + 0.17, 9.8, 1.9, 0, 0, 0, 1024, 240)
  }

  // 7. GranRoof Garden Planters, Ornamental Trees, Warm Uplights & Cedar Benches (strictly inside fixture footprints!)
  for (const p of grandRoofPlanters) {
    // Architectural charcoal granite & warm teak planter box (3.0 x 7.2 m)
    b.block(p.x, y + 0.36, p.z, 2.94, 0.72, 7.14, 0x52565c, solid)
    b.block(p.x, y + 0.74, p.z, 2.98, 0.08, 7.18, 0x9b7148, solid)
    b.block(p.x, y + 0.78, p.z, 2.58, 0.12, 6.76, 0x3b5c34, solid) // dense evergreen shrub bed
    // Ornamental low evergreen mounds + warm tree canopy strictly inside planter bounds
    for (const dz of [-2.2, 0, 2.2]) {
      b.dot(p.x, y + 1.05, p.z + dz, 1.35, 0.65, 1.35, dz === 0 ? 0x456b3a : 0x36542e, solid, true)
    }
    // Feature slender Japanese zelkova/maple tree at planter center
    b.pipe(p.x, y + 0.76, p.z, p.x, y + 2.85, p.z, 0.16, 0x4e3c2d, solid)
    b.dot(p.x, y + 3.55, p.z, 2.2, 1.65, 2.4, 0x567d42, solid, true)
    b.dot(p.x, y + 0.84, p.z + 0.65, 0.22, 0.08, 0.22, 0xffe4a8, glow)
    // Integrated cedar viewing bench along the east face (x = p.x + 1.78, 0.56 x 4.8 m)
    const dir = p.faceEast ? 1 : -1
    const bx = p.x + dir * 1.78
    b.block(bx, y + 0.43, p.z, 0.48, 0.07, 4.72, 0xa87a4e, solid)
    for (const lz of [-2.0, -0.65, 0.65, 2.0]) {
      b.block(bx, y + 0.2, p.z + lz, 0.36, 0.4, 0.09, 0x3c424a, steel)
    }
    // Subtle warm under-bench LED strip
    b.block(bx + dir * 0.18, y + 0.36, p.z, 0.03, 0.03, 4.4, 0xffe2a4, glow)
  }

  // 8. 1F Bright Architectural Underside Soffit Panels & Linear LED Troughs under the 2F Deck
  // Cut cleanly around all 3 1F<->2F stairwells (x=202.2) and both 1F->2F lift shafts (yaesuCentralLift & grandRoofNorthLift)!
  type Box2D = { x0: number; z0: number; x1: number; z1: number }
  let soffitRects: Box2D[] = [{ x0: 185.7, z0: -117.5, x1: 207.1, z1: 117.5 }]
  const soffitCuts: readonly Box2D[] = [
    { x0: 199.2, z0: -76.5, x1: 205.2, z1: -60.5 }, // North 1F->2F ramp well
    { x0: 199.2, z0: -46.5, x1: 205.2, z1: -30.5 }, // Central 1F->2F ramp well
    { x0: 199.2, z0: 60.5, x1: 205.2, z1: 76.5 }, // South 1F->2F ramp well
    { x0: 194.3, z0: -19.5, x1: 197.7, z1: -16.5 }, // yaesuCentralLift shaft
    { x0: 199.5, z0: -107.7, x1: 202.5, z1: -104.3 }, // grandRoofNorthLift shaft
  ]
  for (const c of soffitCuts) {
    const next: Box2D[] = []
    for (const r of soffitRects) {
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
    soffitRects = next.filter((r) => r.x1 - r.x0 > 0.08 && r.z1 - r.z0 > 0.08)
  }
  for (const s of soffitRects) {
    b.block((s.x0 + s.x1) * 0.5, 5.66, (s.z0 + s.z1) * 0.5, s.x1 - s.x0, 0.14, s.z1 - s.z0, 0xd8d6ce, solid)
  }
  for (let z = -112; z <= 112; z += 14) {
    const nearRamp =
      (z >= -78 && z <= -58) || (z >= -48 && z <= -28) || (z >= 58 && z <= 78)
    const cx = nearRamp ? 192.4 : 196
    const w = nearRamp ? 11.2 : 18.5
    b.block(cx, 5.56, z, w, 0.08, 0.44, 0x3e464e, steel)
    b.block(cx, 5.5, z, w - 0.7, 0.03, 0.24, 0xfff1d2, glow)
  }

  b.finish()

  const tex = buildYaesuDeckTexture()
  root.add(atlas.build(tex, 'Tokyo Yaesu GrandRoof 2F Atlas'))

  return (pos: Pos) => {
    // Keep visible on 1F/2F/3F; cull deep underground below B1
    root.visible = pos.y > -4.5
  }
}
