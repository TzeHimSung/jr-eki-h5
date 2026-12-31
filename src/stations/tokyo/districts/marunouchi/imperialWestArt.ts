import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import {
  IMPERIAL_WEST_BOUNDS,
  TERRACE_PLANTER,
  WADAKURA_FOUNTAIN_POOL,
  WADAKURA_PINE_GARDEN,
  imperialPavilions,
  imperialWestBenches,
  type ImperialPavilion,
} from './imperialWestLayout.ts'

class ImperialAtlas {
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

function buildImperialTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#1d2228'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 260] Wadakura Fountain Park / Imperial Palace Outer Garden Historic Plaque
    {
      c.fillStyle = '#1c2420'
      c.fillRect(0, 0, 1024, 260)
      c.strokeStyle = '#c8a662'
      c.lineWidth = 8
      c.strokeRect(18, 18, 988, 224)
      label(c, '皇居外苑  和田倉噴水公園', 512, 98, 56, '#f6eedb', 850, 'center', 920)
      label(c, 'IMPERIAL PALACE OUTER GARDEN  ·  WADAKURA FOUNTAIN PARK & MOAT', 512, 178, 26, '#c8d6c0', 650, 'center', 920)
    }

    // 2. [1024, 0, 1024, 260] Marunouchi Terrace Warm Terracotta Sign Banner (matching 1f_marunouchi_terrace_official_01.webp!)
    {
      const x = 1024
      c.fillStyle = '#24292e'
      c.fillRect(x, 0, 1024, 260)
      c.fillStyle = '#d96e38'
      c.fillRect(x, 0, 1024, 18)
      c.fillRect(x, 242, 1024, 18)
      label(c, 'MARUNOUCHI TERRACE', x + 512, 102, 58, '#ffffff', 850, 'center', 920)
      label(c, '丸の内テラス  ·  OUTDOOR CAFE & PERGOLA LOUNGE', x + 512, 178, 28, '#ffd4b4', 650, 'center', 920)
    }

    // 3. [0, 300, 1024, 480] Edo Castle Cyclopean Dry-Laid Granite Ishigaki Moat Wall (石垣)
    {
      const y = 300
      c.fillStyle = '#383b40'
      c.fillRect(0, y, 1024, 480)
      let s = 1603
      const next = () => {
        s = (s * 1664525 + 1013904223) >>> 0
        return s / 4294967296
      }
      const rows = 8
      const rh = 480 / rows
      for (let r = 0; r < rows; r++) {
        let px = -((r % 2) * 48)
        while (px < 1024) {
          const bw = 84 + Math.floor(next() * 76)
          const v = 96 + Math.floor(next() * 44)
          c.fillStyle = `rgb(${v},${v - 2},${v - 8})`
          c.fillRect(px + 3, y + r * rh + 3, bw - 6, rh - 6)
          // Subtle bevel & moss patina near waterline
          if (r >= 6) {
            c.fillStyle = 'rgba(42,68,46,0.34)'
            c.fillRect(px + 3, y + r * rh + 3, bw - 6, rh - 6)
          }
          px += bw
        }
      }
      // Warm evening moat floodlight wash from bottom
      const fg = c.createLinearGradient(0, y + 480, 0, y)
      fg.addColorStop(0, 'rgba(255,214,142,0.22)')
      fg.addColorStop(0.55, 'rgba(255,196,118,0.08)')
      fg.addColorStop(1, 'rgba(18,28,44,0.24)')
      c.fillStyle = fg
      c.fillRect(0, y, 1024, 480)
    }

    // 4. [1024, 300, 1024, 480] Nijubashi Square Luxury Limestone & Bronze Boutique Window (matching 1f_nijubashi_square_official_01.webp!)
    {
      const x = 1024
      const y = 300
      c.fillStyle = '#222428'
      c.fillRect(x, y, 1024, 480)
      c.fillStyle = '#181a1e'
      c.fillRect(x, y, 1024, 118)
      label(c, 'NIJUBASHI SQUARE  ·  MARUNOUCHI', x + 512, y + 62, 42, '#f5ece0', 850, 'center', 920)
      // Three glowing luxury flagship bays
      for (let i = 0; i < 3; i++) {
        const bx = x + 36 + i * 324
        const wg = c.createLinearGradient(bx, y + 144, bx, y + 450)
        wg.addColorStop(0, '#fff4da')
        wg.addColorStop(0.65, '#cfa064')
        wg.addColorStop(1, '#5c3c22')
        c.fillStyle = wg
        c.fillRect(bx, y + 144, 296, 306)
        c.strokeStyle = '#c8a668'
        c.lineWidth = 4
        c.strokeRect(bx + 12, y + 156, 272, 282)
      }
      label(c, 'ATELIER · CAFE · BOUTIQUE', x + 512, y + 466, 22, '#f0d8a8', 700, 'center')
    }

    // 5. [0, 820, 1024, 460] Marunouchi Terrace Evening Glass Bistro & Cafe Facade
    {
      const y = 820
      c.fillStyle = '#2a2420'
      c.fillRect(0, y, 1024, 460)
      for (let i = 0; i < 4; i++) {
        const bx = 28 + i * 244
        const g = c.createLinearGradient(bx, y + 44, bx, y + 410)
        g.addColorStop(0, '#fff0cc')
        g.addColorStop(0.6, '#d88c48')
        g.addColorStop(1, '#4c2c18')
        c.fillStyle = g
        c.fillRect(bx, y + 44, 218, 366)
        c.fillStyle = '#d96e38'
        c.fillRect(bx + 16, y + 60, 186, 46)
        const names = ['TERRACE CAFE', 'CRAFT DINING', 'MARUNOUCHI BAR', 'ROASTERY']
        label(c, names[i], bx + 109, y + 84, 22, '#ffffff', 850, 'center', 172)
      }
      label(c, 'MARUNOUCHI TERRACE  1F  OUTDOOR DINING', 512, y + 436, 24, '#ffdcb0', 750, 'center')
    }
  })
}

export function imperialWestArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Imperial Palace Wadakura Moat, Fountain Park, Terrace & Nijubashi'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new ImperialAtlas(2048, 2048)

  // ===========================================================================
  // 1. IMPERIAL PALACE WADAKURA MOAT, EDO CASTLE STONE WALLS (石垣) & TATSUMI-YAGURA TURRET
  // Strictly WEST of walkable Wadakura Park x <= -364.2!
  // ===========================================================================
  // Shimmering midnight-blue moat water spanning x:[-454,-364.8], z:[-230,230] below granite quay wall
  b.block(-409.5, -0.58, 0, 90, 0.14, 460, 0x132436, solid)
  b.block(-409.5, -0.49, 0, 89.2, 0.03, 458, 0x264866, glass)

  // Granite waterfront quay coping & historic low Imperial balustrade along x = -364.4 (clear of walkable x >= -364!)
  b.block(-364.55, -0.18, 0, 0.72, 0.72, 168.8, 0xc8c2b6, solid)
  for (const [zA, zB] of [
    [-84, -4.4],
    [4.4, 84],
  ] as const) {
    const len = zB - zA
    const zm = (zA + zB) * 0.5
    b.block(-364.42, 0.96, zm, 0.12, 0.08, len, 0x4b3c2c, steel)
    b.block(-364.42, 0.56, zm, 0.08, 0.06, len, 0x3b332c, steel)
    for (let pz = zA; pz <= zB; pz += 4.2) {
      b.block(-364.42, 0.52, pz, 0.14, 1.02, 0.14, 0x38322c, steel)
    }
  }
  // Historic Wadakura Wooden Hinoki Bridge (和田倉橋) with bronze giboshi finials crossing the moat at z = 0!
  b.block(-386.5, 0.22, 0, 44.2, 0.34, 8.2, 0x9c764e, solid)
  for (const bz of [-4.05, 4.05]) {
    b.block(-386.5, 1.15, bz, 44.2, 0.14, 0.18, 0x8a6440, solid)
    b.block(-386.5, 0.72, bz, 44.2, 0.1, 0.14, 0x8a6440, solid)
    for (let bx = -366; bx >= -408; bx -= 5.25) {
      b.block(bx, 0.78, bz, 0.22, 1.24, 0.22, 0x8a6440, solid)
      b.dot(bx, 1.48, bz, 0.28, 0.34, 0.28, 0xc8a458, steel, true) // traditional bronze giboshi finial!
    }
  }
  // Moat waterfront subtle golden reflections & historic Imperial stone lanterns along x = -364.5
  for (const lz of [-72, -38, -6, 6, 38, 72]) {
    b.block(-364.55, 1.3, lz, 0.52, 2.6, 0.52, 0xbcb5a6, solid)
    b.block(-364.55, 2.8, lz, 0.78, 0.22, 0.78, 0x9e978a, solid)
    b.block(-364.55, 2.35, lz, 0.38, 0.52, 0.38, 0xffe09c, glow)
  }

  // Monumental Edo Castle Stone Moat Fortress Wall (石垣) rising across the far western shore (x = -410..-444!)
  b.block(-424, 4.5, 0, 28, 10.2, 420, 0x5c5b56, solid)
  for (let iz = -180; iz <= 180; iz += 40) {
    atlas.addWall(-409.9, 4.6, iz, 39.8, 9.6, Math.PI * 0.5, 0, 300, 1024, 480)
  }
  // Lush green Edo Castle upper embankment & sculpted Japanese Black Pines crowning the stone wall
  b.block(-428, 10.1, 0, 32, 1.2, 420, 0x2c4a28, solid)
  for (const [px, pz, sc] of [
    [-415, -96, 1.2],
    [-418, -68, 1.3],
    [-415, -42, 1.1],
    [-416, 42, 1.2],
    [-418, 72, 1.35],
    [-415, 104, 1.15],
    [-416, -140, 1.25],
    [-416, 140, 1.25],
  ] as const) {
    b.pipe(px, 10.2, pz, px + 0.6, 15.8 * sc * 0.85, pz, 0.45, 0x3b2c20, solid)
    b.dot(px + 0.4, 15.2, pz, 7.6 * sc, 2.6, 7.6 * sc, 0x234424, solid, true)
    b.dot(px - 1.4, 17.2, pz + 1.2, 5.4 * sc, 2.2, 5.4 * sc, 0x2c522c, solid, true)
  }
  // Iconic Illuminated White-Plaster Edo Castle Corner Guard Turret (巽櫓 / Tatsumi-Yagura silhouette at (-417, 20))!
  const yx = -417
  const yz = -20
  b.block(yx, 13.4, yz, 13.5, 5.8, 13.5, 0xf2eee4, solid) // lower white plaster story
  b.block(yx, 16.5, yz, 16.2, 1.1, 16.2, 0x2a323c, steel) // sweeping dark kawara tiled lower eave
  b.block(yx, 19.6, yz, 9.8, 5.0, 9.8, 0xf4f0e6, solid) // upper white plaster story
  b.block(yx, 22.8, yz, 12.8, 1.4, 12.8, 0x262e38, steel) // upper hipped kawara tiled roof
  b.block(yx, 24.1, yz, 8.2, 1.5, 8.2, 0x222932, steel) // roof ridge
  b.block(yx + 6.82, 13.6, yz, 0.08, 1.6, 5.2, 0xffe4a8, glow) // warm floodlit lattice window
  b.block(yx + 4.96, 19.6, yz, 0.08, 1.4, 3.8, 0xffe4a8, glow)

  // ===========================================================================
  // 2. WADAKURA GRAND FOUNTAIN BASIN & SOUTH IMPERIAL PINE GARDEN (strictly inside fixtures!)
  // ===========================================================================
  {
    const fp = WADAKURA_FOUNTAIN_POOL
    const fx = (fp.x0 + fp.x1) * 0.5
    const fz = (fp.z0 + fp.z1) * 0.5
    const fw = fp.x1 - fp.x0
    const fd = fp.z1 - fp.z0
    // Carved white-grey granite pool coping & glowing cerulean water surface
    b.block(fx, 0.24, fz, fw - 0.08, 0.48, fd - 0.08, 0xc8c5be, solid)
    b.block(fx, 0.49, fz, fw - 1.4, 0.06, fd - 1.4, 0x1a5678, solid)
    b.block(fx, 0.53, fz, fw - 1.5, 0.04, fd - 1.5, 0x72c8ea, glass)
    b.block(fx, 0.14, fp.z1 - 0.04, fw - 0.5, 0.05, 0.06, 0xffe6aa, glow)
    // Sculptural central tiered granite fountain basin + shimmering translucent cascading water plumes!
    b.block(fx, 0.78, fz, 7.6, 0.56, 7.6, 0xd4d0c8, solid)
    b.block(fx, 1.24, fz, 4.8, 0.42, 4.8, 0xe2dfd8, solid)
    b.block(fx, 0.58, fz, 8.2, 0.08, 8.2, 0x8ee6ff, glow) // underwater LED ring glow!
    // Translucent layered aqua-mist water curtain + slender illuminated central spire jet
    b.pipe(fx, 1.4, fz, fx, 7.6, fz, 0.18, 0xe8f9ff, glow)
    b.pipe(fx, 1.4, fz, fx, 7.9, fz, 0.58, 0x8cdaf5, glass)
    b.pipe(fx, 1.4, fz, fx, 5.4, fz, 1.25, 0x72c8ea, glass)
    b.pipe(fx, 1.4, fz, fx, 3.2, fz, 2.15, 0x62b8df, glass)
    for (const [dx, dz] of [
      [-4.6, -4.6],
      [4.6, -4.6],
      [-4.6, 4.6],
      [4.6, 4.6],
      [0, -5.8],
      [0, 5.8],
      [-5.8, 0],
      [5.8, 0],
    ] as const) {
      b.pipe(fx + dx, 0.54, fz + dz, fx + dx * 0.62, 4.4, fz + dz * 0.62, 0.11, 0xdcf6ff, glow)
      b.pipe(fx + dx, 0.54, fz + dz, fx + dx * 0.62, 4.6, fz + dz * 0.62, 0.36, 0x7ed0f0, glass)
    }
    // Crisp Wadakura Fountain Park Plaque on the south pool coping facing Gyoko-dori!
    b.block(fx, 1.12, fp.z1 - 0.4, 4.6, 1.12, 0.14, 0x1c2420, steel)
    atlas.addWall(fx, 1.12, fp.z1 - 0.31, 4.3, 0.98, 0, 0, 0, 1024, 260)
  }

  // South Imperial Japanese Black Pine Garden (strictly inside WADAKURA_PINE_GARDEN!)
  {
    const pg = WADAKURA_PINE_GARDEN
    const px = (pg.x0 + pg.x1) * 0.5
    const pz = (pg.z0 + pg.z1) * 0.5
    const pw = pg.x1 - pg.x0
    const pd = pg.z1 - pg.z0
    b.block(px, 0.24, pz, pw - 0.08, 0.48, pd - 0.08, 0xbcb5a6, solid)
    b.block(px, 0.50, pz, pw - 0.9, 0.08, pd - 0.9, 0x355c30, solid)
    for (const [tx, tz] of [
      [-344, 33],
      [-334, 33],
      [-344, 45],
      [-334, 45],
    ] as const) {
      b.pipe(tx, 0.5, tz, tx + 0.3, 4.2, tz, 0.28, 0x453528, solid)
      b.dot(tx + 0.2, 4.8, tz, 4.4, 1.8, 4.4, 0x2a522a, solid, true)
      b.dot(tx - 0.6, 5.9, tz + 0.5, 3.0, 1.4, 3.0, 0x346232, solid, true)
      b.dot(tx, 0.58, tz - 0.8, 0.24, 0.08, 0.24, 0xffe4a4, glow)
    }
  }

  // ===========================================================================
  // 3. MARUNOUCHI TERRACE PERGOLA (matching 1f_marunouchi_terrace_official_01.webp!)
  // ===========================================================================
  {
    const mt = IMPERIAL_WEST_BOUNDS.marunouchiTerrace
    // Sleek dark-steel open pergola frame strictly spanning outer North/South bounds (z = -84.2..-43.8, column-free!)
    for (const px of [-234, -225.5, -216]) {
      b.block(px, 4.65, -64, 0.18, 0.22, 40.4, 0x363d44, steel)
    }
    for (const pz of [-84.2, -74, -64, -54, -43.8]) {
      b.block(-225, 4.65, pz, 18.4, 0.22, 0.18, 0x363d44, steel)
      // Perimeter steel columns strictly outside walkable Marunouchi Terrace (z = -84.2 & -43.8!)
      if (pz === -84.2 || pz === -43.8) {
        b.pipe(-215.8, 0, pz, -215.8, 4.7, pz, 0.18, 0x363d44, steel, true)
        b.pipe(-234.2, 0, pz, -234.2, 4.7, pz, 0.18, 0x363d44, steel, true)
      }
      // Warm festoon downlight strip beneath pergola crossbeams
      b.block(-225, 4.50, pz, 17.6, 0.04, 0.06, 0xffe4a8, glow)
    }
    // Signature Marunouchi Terrace terracotta-orange architectural shade sails suspended at y = 4.78 m!
    for (const sz of [-74, -64, -54]) {
      b.block(-225, 4.78, sz, 11.4, 0.05, 6.2, 0xd96e38, solid, 0.18)
    }
    // Upper tower podium cleanly seated atop the West Terrace Cafe wing (x:[-246.5,-233.8], y:5.2..14 m) — zero floating overhang!
    b.block(-240.15, 9.6, -64, 12.7, 8.8, 40.4, 0xd6cfc2, solid)
    b.block(mt.x0 - 0.28, 7.0, -64, 0.52, 14.0, 40.4, 0xd6cfc2, solid)
    b.block((mt.x0 + mt.x1) * 0.5, 7.0, mt.z0 - 0.28, 32.4, 14.0, 0.52, 0xd6cfc2, solid)
    // Header sign facing East toward Nakadori above the pergola!
    b.block(-215.2, 5.2, -64, 0.18, 1.32, 7.2, 0x24292e, steel)
    atlas.addWall(-215.08, 5.2, -64, 6.8, 1.18, Math.PI * 0.5, 1024, 0, 1024, 260)

    // Walnut & White-Stone Terrace Planter Bed (strictly inside TERRACE_PLANTER!)
    const tp = TERRACE_PLANTER
    const tx = (tp.x0 + tp.x1) * 0.5
    const tz = (tp.z0 + tp.z1) * 0.5
    b.block(tx, 0.24, tz, tp.x1 - tp.x0 - 0.06, 0.48, tp.z1 - tp.z0 - 0.06, 0x623f28, solid)
    b.block(tx, 0.50, tz, tp.x1 - tp.x0, 0.06, tp.z1 - tp.z0, 0xf0ece2, solid)
    b.block(tx, 0.54, tz, tp.x1 - tp.x0 - 0.7, 0.06, tp.z1 - tp.z0 - 0.7, 0x3b6432, solid)
    for (const tzTree of [-65, -59]) {
      b.pipe(tx, 0.55, tzTree, tx, 3.6, tzTree, 0.16, 0x4b3b2d, solid)
      b.dot(tx, 4.3, tzTree, 2.6, 2.2, 2.6, 0x487638, solid, true)
    }
  }

  // ===========================================================================
  // 4. MARUNOUCHI NIJUBASHI SQUARE (matching 1f_nijubashi_square_official_01.webp!)
  // ===========================================================================
  {
    const ns = IMPERIAL_WEST_BOUNDS.nijubashiSquare
    const ncx = (ns.x0 + ns.x1) * 0.5
    const ncz = (ns.z0 + ns.z1) * 0.5
    // Double-height European limestone arcade ceiling (y = 5.4 m) & upper stone podium (y = 5.4..14 m)
    b.block(ncx, 5.2, ncz, ns.x1 - ns.x0, 0.22, ns.z1 - ns.z0, 0xeae4d8, solid)
    for (const lx of [-230, -220]) {
      b.block(lx, 5.02, ncz, 0.42, 0.08, 36, 0x3b3834, steel)
      b.block(lx, 4.96, ncz, 0.22, 0.03, 35.4, 0xfff0d0, glow)
    }
    b.block(ns.x0 - 0.28, 7.0, ncz, 0.52, 14.0, 40.4, 0xd8cfc0, solid)
    b.block(ncx, 7.0, ns.z1 + 0.28, 32.4, 14.0, 0.52, 0xd8cfc0, solid)
    b.block(ncx, 9.7, ns.z0 - 0.28, 32.4, 8.6, 0.52, 0xd8cfc0, solid)
    // Classic European limestone & dark-bronze corner facade facing Nakadori East (open y = 0..5.2 m!)
    b.block(ns.x1 + 0.26, 9.7, ncz, 0.52, 8.6, 40.4, 0xd8cfc0, solid)
    b.block(ns.x1 + 0.56, 5.6, ncz, 0.18, 1.48, 8.4, 0x1a1c20, steel)
    atlas.addWall(ns.x1 + 0.67, 5.6, ncz, 8.0, 1.32, Math.PI * 0.5, 1024, 300, 1024, 120)
  }

  // ===========================================================================
  // 5. PAVILIONS & INTERACTIVE BENCHES (strictly inside obstacles & fixtures!)
  // ===========================================================================
  function dressPavilion(p: ImperialPavilion) {
    const cx = (p.x0 + p.x1) * 0.5
    const cz = (p.z0 + p.z1) * 0.5
    const w = p.x1 - p.x0
    const d = p.z1 - p.z0
    const h = p.height ?? 3.8
    const isCafe = p.theme === 'terrace-cafe'
    b.block(cx, p.y + h * 0.5, cz, w - 0.08, h, d - 0.08, isCafe ? 0x2c2420 : 0x222428, solid)
    b.block(cx, p.y + h - 0.22, cz, w - 0.04, 0.34, d - 0.04, isCafe ? 0xd96e38 : 0xc8a668, steel)
    if (isCafe) {
      atlas.addWall(p.x1 - 0.01, p.y + 1.85, cz, d - 0.8, 3.3, Math.PI * 0.5, 0, 820, 1024, 460)
      atlas.addWall(cx, p.y + 1.85, p.z1 - 0.01, w - 0.8, 3.3, 0, 0, 820, 1024, 460)
    } else {
      atlas.addWall(p.x1 - 0.01, p.y + 1.85, cz, d - 0.8, 3.3, Math.PI * 0.5, 1024, 300, 1024, 480)
      atlas.addWall(cx, p.y + 1.85, p.z0 + 0.01, w - 0.8, 3.3, Math.PI, 1024, 300, 1024, 480)
    }
  }
  for (const p of imperialPavilions) dressPavilion(p)

  for (const bench of imperialWestBenches) {
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.64, 0xa87a4e, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, 0x363b42, steel, bench.yaw)
    b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildImperialTexture()
  root.add(atlas.build(tex, 'Imperial Palace Wadakura & Marunouchi West Atlas'))

  return (pos: Pos) => {
    root.visible = pos.y > -4.5
  }
}
