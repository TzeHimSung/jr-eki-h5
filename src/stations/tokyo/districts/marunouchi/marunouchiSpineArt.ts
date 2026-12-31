import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import {
  MARUNOUCHI_SPINE_BOUNDS,
  ZERO_KM_MILESTONES,
  spineBenches,
  spinePavilions,
} from './marunouchiSpineLayout.ts'

class SpineAtlas {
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

function buildSpineTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#221b17'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 520] TORAYA TOKYO 2F Kyoto Wagashi Tea Salon & Exposed 1914 Brick Wall
    {
      c.fillStyle = '#8b3a2c'
      c.fillRect(0, 0, 1024, 520)
      c.fillStyle = '#bfa992'
      for (let r = 0; r < 22; r++) c.fillRect(0, r * 24, 1024, 2)
      c.fillStyle = '#181412'
      c.fillRect(0, 0, 1024, 136)
      c.fillStyle = '#d4aa5a'
      c.fillRect(0, 128, 1024, 8)
      label(c, 'TORAYA TOKYO  ·  虎屋東京', 512, 62, 54, '#fffaf0', 860, 'center', 940)
      label(c, 'KYOTO WAGASHI TEA SALON  ·  EST. 16TH CENTURY · MARUNOUCHI 2F', 512, 106, 22, '#e6cca0', 680, 'center', 940)
      const items = ['夜の梅 羊羹', '季節の生菓子', '宇治抹茶'] as const
      items.forEach((title, idx) => {
        const vx = 52 + idx * 324
        c.fillStyle = '#241c16'
        c.fillRect(vx - 10, 174, 292, 240)
        const vg = c.createLinearGradient(vx, 184, vx, 396)
        vg.addColorStop(0, '#fff7e8')
        vg.addColorStop(1, '#ede1cc')
        c.fillStyle = vg
        c.fillRect(vx, 184, 272, 212)
        c.fillStyle = '#1c1816'
        c.fillRect(vx + 38, 356, 196, 16)
        c.fillStyle = '#c8a04c'
        c.fillRect(vx + 38, 354, 196, 3)
        if (idx === 0) {
          c.fillStyle = '#4a231b'
          c.fillRect(vx + 64, 290, 94, 64)
          c.fillStyle = '#331610'
          c.fillRect(vx + 166, 308, 44, 46)
          c.fillStyle = '#d9a452'
          for (const [dx, dy] of [[84, 310], [116, 330], [140, 306], [184, 326]]) {
            c.beginPath(); c.arc(vx + dx, dy, 4, 0, Math.PI * 2); c.fill()
          }
        } else if (idx === 1) {
          c.fillStyle = '#ffffff'
          c.fillRect(vx + 76, 336, 120, 18)
          c.fillStyle = '#d66876'
          c.beginPath(); c.arc(vx + 136, 314, 32, 0, Math.PI * 2); c.fill()
          c.fillStyle = '#f2d9b8'
          c.beginPath(); c.arc(vx + 136, 314, 11, 0, Math.PI * 2); c.fill()
        } else {
          c.fillStyle = '#25211f'
          c.beginPath(); c.roundRect(vx + 82, 294, 108, 60, 20); c.fill()
          c.fillStyle = '#3b7d3b'
          c.beginPath(); c.ellipse(vx + 136, 302, 44, 12, 0, 0, Math.PI * 2); c.fill()
          c.fillStyle = '#73b366'
          c.beginPath(); c.ellipse(vx + 136, 300, 30, 7, 0, 0, Math.PI * 2); c.fill()
        }
        label(c, title, vx + 136, 232, 28, '#281e16', 780, 'center')
      })
      c.fillStyle = '#1e1916'
      c.fillRect(0, 428, 1024, 92)
    }

    // 2. [1024, 0, 1024, 520] The Tokyo Station Hotel 2F Historical Photo Archive Wall (matching kajima_hotel03_corridor.jpg!)
    {
      const x = 1024
      c.fillStyle = '#e6dec9'
      c.fillRect(x, 0, 1024, 520)
      c.fillStyle = '#f4efe2'
      c.fillRect(x, 0, 1024, 28)
      c.fillRect(x, 488, 1024, 32)
      // Curated 3x6 grid of framed monochrome 1914-2012 Tokyo Station restoration photographs!
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 6; col++) {
          const fx = x + 44 + col * 158
          const fy = 54 + row * 138
          c.fillStyle = '#1d1c1a'
          c.fillRect(fx, fy, 134, 114)
          c.fillStyle = '#f6f3ec'
          c.fillRect(fx + 8, fy + 8, 118, 98)
          const tone = 60 + ((row * 5 + col * 13) % 45)
          c.fillStyle = `rgb(${tone},${tone - 4},${tone - 10})`
          c.fillRect(fx + 18, fy + 18, 98, 78)
          // Subtle archival dome/facade line silhouette
          c.fillStyle = '#d4cdc0'
          c.fillRect(fx + 26, fy + 62, 82, 24)
          c.beginPath()
          c.arc(fx + 67, fy + 58, 22, Math.PI, 0)
          c.fill()
        }
      }
      label(c, '1914 – 2012  TOKYO STATION HERITAGE ARCHIVE', x + 512, 474, 24, '#3a3026', 820, 'center')
    }

    // 3. [0, 560, 1024, 520] The Tokyo Station Hotel 2F Bar Oak Classic Mahogany Backbar & Spirits Library
    {
      const y = 560
      c.fillStyle = '#2c1810'
      c.fillRect(0, y, 1024, 520)
      c.fillStyle = '#1c100a'
      c.fillRect(0, y, 1024, 120)
      c.fillStyle = '#c89b48'
      c.fillRect(0, y + 114, 1024, 8)
      label(c, 'BAR OAK  ·  バー オーク', 512, y + 54, 52, '#ffefc8', 860, 'center', 940)
      label(c, 'THE TOKYO STATION HOTEL  ·  CLASSIC HERITAGE BAR SINCE 1915', 512, y + 96, 22, '#e2be78', 680, 'center', 940)
      // Glowing amber backlit spirit bottle shelves with vintage labels & foil necks
      for (let row = 0; row < 3; row++) {
        const sy = y + 148 + row * 82
        const sg = c.createLinearGradient(0, sy, 0, sy + 64)
        sg.addColorStop(0, '#ffe4a2')
        sg.addColorStop(0.6, '#f2be64')
        sg.addColorStop(1, '#c68334')
        c.fillStyle = sg
        c.fillRect(48, sy, 928, 64)
        c.fillStyle = '#1a0e09'
        c.fillRect(44, sy + 62, 936, 7)
        const bottleCols = ['#6c2414', '#9c481c', '#245832', '#c87e22', '#4a1c12', '#1c3c52']
        for (let col = 0; col < 18; col++) {
          const bx = 66 + col * 50
          const bh = (col + row) % 3 === 0 ? 44 : 36
          c.fillStyle = bottleCols[(row * 3 + col) % bottleCols.length]
          c.beginPath(); c.roundRect(bx, sy + 62 - bh, 24, bh, 5); c.fill()
          c.fillRect(bx + 8, sy + 48 - bh, 8, 16)
          c.fillStyle = '#e5c16c'
          c.fillRect(bx + 7, sy + 46 - bh, 10, 5)
          c.fillStyle = '#fff5dc'
          c.fillRect(bx + 3, sy + 62 - bh + 10, 18, 13)
        }
      }
      // Polished oak bar counter + emerald banker lamp accents
      c.fillStyle = '#5c341c'
      c.fillRect(0, y + 408, 1024, 26)
      c.fillStyle = '#361e12'
      c.fillRect(0, y + 434, 1024, 86)
    }

    // 4. [1024, 560, 1024, 520] Classic European Lounge Window & Steel-Blue Drapery Wall (matching kajima_hotel03_corridor.jpg!)
    {
      const x = 1024
      const y = 560
      c.fillStyle = '#e8e2d4'
      c.fillRect(x, y, 1024, 520)
      // Two tall European draped windows flanking warm cream pilasters
      for (const wx of [x + 96, x + 568]) {
        // Steel-blue classical swag draperies
        c.fillStyle = '#5a7288'
        c.fillRect(wx - 28, y + 24, 416, 464)
        c.fillStyle = '#738ca2'
        c.fillRect(wx - 12, y + 24, 384, 52)
        // Twilight window panes with ivory mullions
        const wg = c.createLinearGradient(wx, y + 76, wx, y + 468)
        wg.addColorStop(0, '#182844')
        wg.addColorStop(0.65, '#3b5274')
        wg.addColorStop(1, '#d8a868')
        c.fillStyle = wg
        c.fillRect(wx + 32, y + 76, 296, 384)
        c.fillStyle = '#f2ede0'
        c.fillRect(wx + 174, y + 76, 12, 384)
        c.fillRect(wx + 32, y + 260, 296, 10)
      }
      // Glowing vertical brass wall sconce between windows
      const sg = c.createRadialGradient(x + 512, y + 260, 8, x + 512, y + 260, 68)
      sg.addColorStop(0, 'rgba(255,244,200,0.95)')
      sg.addColorStop(1, 'rgba(255,212,130,0)')
      c.fillStyle = sg
      c.fillRect(x + 444, y + 192, 136, 136)
      c.fillStyle = '#fff6dc'
      c.fillRect(x + 498, y + 224, 28, 72)
    }

    // 5. [0, 1120, 1024, 240] 2F Dome Inner Balcony Arch Header (`THE TOKYO STATION HOTEL · 2F GRAND CORRIDOR`)
    {
      const y = 1120
      c.fillStyle = '#1e1916'
      c.fillRect(0, y, 1024, 240)
      c.fillStyle = '#d4aa5a'
      c.fillRect(0, y, 1024, 14)
      c.fillRect(0, y + 226, 1024, 14)
      label(c, 'THE TOKYO STATION HOTEL  ·  2F HERITAGE SPINE', 512, y + 92, 44, '#fffaf0', 880, 'center', 940)
      label(c, 'TORAYA TOKYO  ·  IMPERIAL AXIS GRAND LOUNGE  ·  BAR OAK', 512, y + 172, 28, '#ebd2a2', 700, 'center', 940)
    }

    // 6. [1024, 1120, 1024, 240] Walkable 1F Tokaido Shinkansen Waiting Lounge Header
    {
      const x = 1024
      const y = 1120
      c.fillStyle = '#142a46'
      c.fillRect(x, y, 1024, 240)
      c.fillStyle = '#f36c21'
      c.fillRect(x, y, 1024, 16)
      c.fillStyle = '#0066cc'
      c.fillRect(x, y + 224, 1024, 16)
      label(c, '東海道新幹線 1F 待合室  ·  WAITING LOUNGE', x + 512, y + 96, 48, '#ffffff', 880, 'center', 940)
      label(c, 'TOKAIDO SHINKANSEN CONCOURSE LOUNGE  ·  のぞみ・ひかり・こだま', x + 512, y + 176, 26, '#c8e4ff', 700, 'center', 940)
    }

    // 7. [0, 1400, 1024, 600] 4 Historic 0 km Railway Milestone Plaques (2x2 grid, each 512 x 300!)
    ZERO_KM_MILESTONES.forEach((m, idx) => {
      const px = (idx % 2) * 512
      const py = 1400 + Math.floor(idx / 2) * 300
      c.fillStyle = '#f8f5ec'
      c.fillRect(px, py, 512, 300)
      c.fillStyle = m.accent
      c.fillRect(px, py, 512, 48)
      c.fillRect(px, py + 280, 512, 20)
      label(c, '0 km', px + 256, py + 134, 104, '#181e26', 920, 'center')
      label(c, m.lineJp, px + 256, py + 206, 30, '#1c2430', 840, 'center', 470)
      label(c, m.lineEn, px + 256, py + 252, 20, '#465260', 740, 'center', 470)
    })
  })
}

export function marunouchiSpineArt(scene: T.Object3D): (pos: Pos) => void {
  const spineGroup = new T.Group()
  spineGroup.name = 'Marunouchi 1914 2F Grand Heritage Spine (Toraya, Lounge, Bar Oak)'
  const concourse1fGroup = new T.Group()
  concourse1fGroup.name = 'Tokaido Shinkansen 1F Walkable Waiting Lounge'
  const milestoneGroup = new T.Group()
  milestoneGroup.name = 'Tokyo Station Historic 0 km Railway Milestones'
  scene.add(spineGroup, concourse1fGroup, milestoneGroup)

  const b = new Batch(spineGroup)
  const b1f = new Batch(concourse1fGroup)
  const bMile = new Batch(milestoneGroup)
  const atlas = new SpineAtlas(2048, 2048)
  const atlas1f = new SpineAtlas(2048, 2048)
  const atlasMile = new SpineAtlas(2048, 2048)

  const S = MARUNOUCHI_SPINE_BOUNDS.spine2f

  // ===========================================================================
  // 1. 186 m 2F GRAND HERITAGE SPINE CEILING, CRYSTAL CHANDELIERS & DOME BALCONIES
  // ===========================================================================
  b.block((S.x0 + S.x1) * 0.5, 11.15, (S.z0 + S.z1) * 0.5, S.x1 - S.x0, 0.22, S.z1 - S.z0, 0xf2ece0, solid)
  // Coffered ivory ceiling beams & warm golden indirect cove lighting down the entire 186 m 2F spine!
  for (let bz = -88; bz <= 88; bz += 11) {
    b.block(-12, 10.95, bz, 19.6, 0.26, 0.55, 0xe8dfd0, solid)
  }
  for (const cx of [-19.5, -4.5]) {
    b.block(cx, 10.98, 0, 0.16, 0.08, 180, 0xffdfa2, glow)
  }
  // 7 Sparkling Crystal Chandeliers down the 2F Imperial Axis Grand Lounge & Classic Corridors (strictly y >= 9.6 m!)
  for (const cz of [-68, -44, -18, 0, 18, 44, 68]) {
    const isCentral = Math.abs(cz) <= 20
    const chX = isCentral ? -14.5 : -13.0
    b.pipe(chX, 11.1, cz, chX, 9.85, cz, 0.05, 0xc8a24c, steel)
    b.dot(chX, 9.75, cz, isCentral ? 2.1 : 1.5, 0.65, isCentral ? 2.1 : 1.5, 0xfff4d4, glow)
    b.dot(chX, 9.45, cz, isCentral ? 1.3 : 0.9, 0.35, isCentral ? 1.3 : 0.9, 0xffe29c, glow)
  }

  // Interior wall finishes along West (x = -22.1) & East (x = -1.9) of the 186 m 2F spine!
  // Leaving the panoramic Imperial Axis window bay (x = -22.1, z in [-7.2, 7.2]) 100% OPEN to see Gyoko-dori!
  // West wall uses tall classical draped arched windows overlooking Marunouchi Plaza;
  // East wall uses classical heritage panels (only the actual Toraya & Bar Oak counters show storefront signs!).
  for (const wz of [-82, -70, -58, -46, -34, -16, 16, 34, 46, 58, 70, 82]) {
    atlas.addWall(-22.12, 8.45, wz, 10.6, 4.6, Math.PI * 0.5, 1024, 560, 1024, 520)
    if (Math.abs(wz) > 12) {
      atlas.addWall(-1.88, 8.45, wz, 10.6, 4.6, -Math.PI * 0.5, 1024, 560, 1024, 520)
    }
  }
  // Steel-blue classical drapery pilasters flanking the open panoramic Gyoko-dori bay window (strictly outside x <= -22.05!)
  for (const sz of [-1, 1] as const) {
    b.block(-22.22, 8.8, sz * 7.55, 0.34, 5.2, 0.65, 0x566e84, solid)
    b.block(-22.22, 10.95, 0, 0.36, 0.48, 15.6, 0x6c849a, solid)
  }

  // Twin Inner 2F Dome Overlook Balconies (North Dome South Balcony z=-96.5 & South Dome North Balcony z=+96.5)
  // Rails & cheek walls kept strictly outside walkable [-17.4, -10.6] x [+/-93, +/-96.5]!
  for (const dir of [-1, 1] as const) {
    const railZ = dir * 96.62
    const headerZ = dir * 93.0
    // Ornate dark wrought-iron dome balcony balustrade + brass top handrail
    b.block(-14, 6.14, railZ, 7.0, 0.28, 0.2, 0xded6c8, solid)
    b.block(-14, 7.12, railZ, 7.0, 0.08, 0.12, 0xc8a04c, steel)
    for (let rx = -17.2; rx <= -10.8; rx += 0.64) {
      b.block(rx, 6.66, railZ, 0.05, 0.88, 0.05, 0x24282e, steel)
    }
    // Flanking side rails closing balcony cheeks cleanly outside walkable x in [-17.4, -10.6]
    for (const sx of [-17.52, -10.48]) {
      b.block(sx, 8.5, dir * 94.85, 0.14, 5.0, 3.7, 0x9b4432, solid)
      b.block(sx, 6.22, dir * 94.85, 0.16, 0.44, 3.72, 0xe6dec9, solid)
    }
    // Overhead 2F Heritage Spine Arch Header facing BOTH into the dome AND into the corridor!
    b.block(-14, 10.55, headerZ, 6.7, 1.15, 0.24, 0x1e1916, steel)
    atlas.addWall(-14, 10.55, headerZ + 0.14, 6.2, 1.02, 0, 0, 1120, 1024, 240)
    atlas.addWall(-14, 10.55, headerZ - 0.14, 6.2, 1.02, Math.PI, 0, 1120, 1024, 240)
  }

  // ===========================================================================
  // 2. TORAYA TOKYO, HISTORICAL PHOTO ARCHIVE WALL & BAR OAK PAVILIONS
  // ===========================================================================
  for (const pav of spinePavilions) {
    const px = (pav.x0 + pav.x1) * 0.5
    const pz = (pav.z0 + pav.z1) * 0.5
    const pw = pav.x1 - pav.x0
    const pd = pav.z1 - pav.z0
    const ph = pav.height ?? 3.4
    const col = pav.theme === 'photo-wall' ? 0xe6dec9 : pav.theme === 'bar-oak' ? 0x301b12 : 0x241c18
    b.block(px, pav.y + ph * 0.5, pz, pw - 0.08, ph, pd - 0.08, col, solid)
    b.block(px, pav.y + ph - 0.14, pz, pw - 0.04, 0.22, pd - 0.04, 0xc8a04c, steel)
    const [tx, ty] =
      pav.theme === 'toraya' ? [0, 0] : pav.theme === 'photo-wall' ? [1024, 0] : [0, 560]
    // West main display face facing the walkable 2F spine!
    atlas.addWall(pav.x0 + 0.008, pav.y + 1.72, pz, pd - 0.8, 3.1, -Math.PI * 0.5, tx, ty, 1024, 520)
  }

  // ===========================================================================
  // 3. WALKABLE 1F TOKAIDO SHINKANSEN GRAND WAITING LOUNGE (x:[145,153], z:[-54,-32])
  // ===========================================================================
  {
    const L = MARUNOUCHI_SPINE_BOUNDS.shinkansen1fLounge
    const lx = (L.x0 + L.x1) * 0.5
    const lz = (L.z0 + L.z1) * 0.5
    const lw = L.x1 - L.x0
    const ld = L.z1 - L.z0
    const frameCol = 0x223042
    // Glazed roof soffit + warm bright ceiling cove light
    b1f.block(lx, 3.88, lz, lw + 0.2, 0.18, ld + 0.2, frameCol, steel)
    b1f.block(lx, 3.74, lz, lw - 0.3, 0.05, ld - 0.3, 0xf6f4ee, solid)
    b1f.block(lx, 3.68, lz, 1.4, 0.03, ld - 2.4, 0xfff4d6, glow)
    // North & South full glazed walls
    for (const sz of [-1, 1] as const) {
      const ez = sz < 0 ? L.z0 + 0.1 : L.z1 - 0.1
      b1f.block(lx, 0.26, ez, lw, 0.52, 0.16, frameCol, steel)
      b1f.block(lx, 2.0, ez, lw - 0.3, 2.95, 0.06, 0xb8d8ec, glass)
      b1f.block(lx, 3.65, ez, lw, 0.32, 0.16, frameCol, steel)
      atlas1f.addWall(lx, 3.55, sz < 0 ? L.z0 - 0.04 : L.z1 + 0.04, 4.6, 0.85, sz > 0 ? 0 : Math.PI, 1024, 1120, 1024, 240)
    }
    // West & East glazed walls flanking the wide 4.4 m open central doorways (z in [-45.2, -40.8])
    for (const sx of [-1, 1] as const) {
      const wx = sx < 0 ? L.x0 + 0.1 : L.x1 - 0.1
      for (const [zA, zB] of [
        [L.z0, -45.2],
        [-40.8, L.z1],
      ] as const) {
        const segD = zB - zA
        const segZ = (zA + zB) * 0.5
        b1f.block(wx, 0.26, segZ, 0.16, 0.52, segD, frameCol, steel)
        b1f.block(wx, 2.0, segZ, 0.06, 2.95, segD - 0.2, 0xb8d8ec, glass)
        b1f.block(wx, 3.65, segZ, 0.16, 0.32, segD, frameCol, steel)
      }
      b1f.block(wx, 3.65, -43, 0.18, 0.34, 4.4, frameCol, steel)
      atlas1f.addWall(sx < 0 ? L.x0 - 0.04 : L.x1 + 0.04, 3.55, -43, 5.4, 0.88, sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 1024, 1120, 1024, 240)
    }
  }

  // ===========================================================================
  // 4. INTERACTIVE SOFAS & WARM OAK WAITING BENCHES
  // ===========================================================================
  for (const bench of spineBenches) {
    if (bench.kind === 'shk1f') {
      b1f.block(bench.x, 0.44, bench.z, 3.5, 0.08, 0.62, 0xb68652, solid, bench.yaw)
      b1f.block(bench.x, 0.2, bench.z, 2.9, 0.38, 0.44, 0x2a3440, steel, bench.yaw)
    } else {
      const seatCol = bench.kind === 'lounge' ? 0x243b68 : bench.kind === 'bar' ? 0x6c2424 : 0x382820
      const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
      const w = alongX ? 3.5 : 0.72
      const d = alongX ? 0.72 : 3.5
      b.block(bench.x, bench.y + 0.42, bench.z, w, 0.16, d, seatCol, solid)
      b.block(bench.x, bench.y + 0.2, bench.z, w - 0.2, 0.28, d - 0.2, 0x3a261a, solid)
      // Plush upholstered backrest behind seated viewer
      const bx = bench.x - Math.sin(bench.yaw) * 0.28
      const bz = bench.z - Math.cos(bench.yaw) * 0.28
      b.block(bx, bench.y + 0.66, bz, alongX ? 3.5 : 0.16, 0.36, alongX ? 0.16 : 3.5, seatCol, solid)
      b.block(bench.x, bench.y + 0.1, bench.z, w - 0.3, 0.04, d - 0.3, warm, glow)
    }
  }

  // ===========================================================================
  // 5. 4 HISTORIC TOKYO STATION 0 km RAILWAY MILESTONES (0キロポスト)
  // ===========================================================================
  ZERO_KM_MILESTONES.forEach((m, idx) => {
    const px = (idx % 2) * 512
    const py = 1400 + Math.floor(idx / 2) * 300
    // Granite pedestal plinth + sculpted bronze/steel monument stele + gold crown + warm uplight ring
    bMile.block(m.x, m.y + 0.22, m.z, 0.92, 0.44, 0.92, 0x484d54, solid)
    bMile.block(m.x, m.y + 1.24, m.z, 0.72, 1.62, 0.68, 0x1e2530, steel)
    bMile.block(m.x, m.y + 2.12, m.z, 0.80, 0.16, 0.76, m.accentHex, steel)
    bMile.block(m.x, m.y + 2.24, m.z, 0.56, 0.08, 0.52, 0xd4aa5a, steel)
    bMile.block(m.x, m.y + 0.46, m.z, 0.84, 0.05, 0.84, 0xffe2a2, glow)
    // Crisp 4-sided 0 km origin plaques visible from both tracks & platform axis!
    atlasMile.addWall(m.x + 0.37, m.y + 1.32, m.z, 0.62, 0.96, Math.PI * 0.5, px, py, 512, 300)
    atlasMile.addWall(m.x - 0.37, m.y + 1.32, m.z, 0.62, 0.96, -Math.PI * 0.5, px, py, 512, 300)
    atlasMile.addWall(m.x, m.y + 1.32, m.z + 0.35, 0.66, 0.96, 0, px, py, 512, 300)
    atlasMile.addWall(m.x, m.y + 1.32, m.z - 0.35, 0.66, 0.96, Math.PI, px, py, 512, 300)
  })

  b.finish()
  b1f.finish()
  bMile.finish()

  const tex = buildSpineTexture()
  spineGroup.add(atlas.build(tex, 'Marunouchi 2F Heritage Spine Atlas'))
  concourse1fGroup.add(atlas1f.build(tex, 'Shinkansen 1F Lounge Atlas'))
  milestoneGroup.add(atlasMile.build(tex, 'Tokyo Station 0 km Milestones Atlas'))

  for (const grp of [spineGroup, concourse1fGroup, milestoneGroup]) {
    grp.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = false
    })
  }

  return (pos: Pos) => {
    spineGroup.visible = pos.y > -1.5 && pos.x < 45
    concourse1fGroup.visible = pos.y > -4 && pos.y < 5.5 && pos.x > 80
    milestoneGroup.visible = pos.y > 1.5
  }
}
