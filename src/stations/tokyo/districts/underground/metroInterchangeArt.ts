import * as T from 'three'
import { Batch, canvas, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  METRO_GATE_ISLANDS,
  METRO_INTERCHANGE_BOUNDS,
  OTEMACHI_FOREST_PLANTERS,
  OTEMACHI_SHUTTLE_STOP,
  metroInterchangeBenches,
  metroInterchangeRamps,
} from './metroInterchangeLayout.ts'

type Box2D = { x0: number; z0: number; x1: number; z1: number }

class MetroAtlas {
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

function drawRouteBadge(c: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, letter: string, num: string) {
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(cx, cy, r, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = color
  c.lineWidth = r * 0.28
  c.beginPath()
  c.arc(cx, cy, r * 0.86, 0, Math.PI * 2)
  c.stroke()
  label(c, letter, cx, cy - r * 0.22, r * 0.56, '#141820', 900, 'center')
  label(c, num, cx, cy + r * 0.34, r * 0.58, '#141820', 900, 'center')
}

function drawGateFacade(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  titleJp: string,
  titleEn: string,
  badges: readonly [string, string, string][],
) {
  c.fillStyle = '#eef2f6'
  c.fillRect(x, y, w, h)
  // Upper dark header fascia + vibrant Tokyo Metro line color ribbon
  c.fillStyle = '#18222e'
  c.fillRect(x, y, w, h * 0.34)
  c.fillStyle = accent
  c.fillRect(x, y + h * 0.34, w, h * 0.05)
  label(c, titleJp, x + w * 0.5, y + h * 0.14, h * 0.125, '#ffffff', 900, 'center', w * 0.9)
  label(c, titleEn, x + w * 0.5, y + h * 0.27, h * 0.068, '#cfe0f2', 700, 'center', w * 0.9)

  // Center badges row
  const spacing = Math.min(w / (badges.length + 0.6), h * 0.38)
  const startX = x + w * 0.5 - ((badges.length - 1) * spacing) * 0.5
  badges.forEach(([col, ltr, num], i) => {
    drawRouteBadge(c, startX + i * spacing, y + h * 0.54, h * 0.12, col, ltr, num)
  })

  // Lower stylized non-passable Tokyo Metro IC automatic ticket gate bank graphic
  const gy = y + h * 0.72
  c.fillStyle = '#242c36'
  c.fillRect(x + 28, gy, w - 56, h * 0.24)
  for (let i = 0; i < 7; i++) {
    const gx = x + 54 + i * ((w - 108) / 6.3)
    c.fillStyle = '#cfd8e2'
    c.fillRect(gx, gy + 16, 46, h * 0.18)
    c.fillStyle = '#18a8f0' // glowing blue IC Suica/PASMO reader pad
    c.fillRect(gx + 8, gy + 24, 30, 18)
    c.fillStyle = '#2ee680' // green arrow entry indicator
    c.fillRect(gx + 16, gy + 54, 14, 14)
  }
}

function buildMetroAtlasTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#1c2430'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 480] Otemachi 5-Line Mega-Hub Gate Bank (M18 / T09 / C11 / Z08 / I09)
    drawGateFacade(c, 0, 0, 1024, 480, '#009bbf', '大手町駅  5路線乗換改札口', 'OTEMACHI STATION  ·  TOKYO METRO & TOEI SUBWAY', [
      ['#f62e36', 'M', '18'],
      ['#009bbf', 'T', '09'],
      ['#00bb85', 'C', '11'],
      ['#8f76d6', 'Z', '08'],
      ['#0079c2', 'I', '09'],
    ])

    // 2. [1024, 0, 1024, 480] Nijubashimae <Marunouchi> Station C10 Chiyoda Line
    drawGateFacade(c, 1024, 0, 1024, 480, '#00bb85', '二重橋前〈丸の内〉駅 改札口', 'NIJUBASHIMAE <MARUNOUCHI>  ·  CHIYODA LINE', [
      ['#00bb85', 'C', '10'],
    ])

    // 3. [0, 500, 1024, 480] Yurakucho Station Y18 / I08
    drawGateFacade(c, 0, 500, 1024, 480, '#c1a470', '有楽町駅  有楽町線・三田線改札', 'YURAKUCHO STATION  ·  YURAKUCHO & TOEI MITA LINES', [
      ['#c1a470', 'Y', '18'],
      ['#0079c2', 'I', '08'],
    ])

    // 4. [1024, 500, 1024, 480] Nihombashi Station G11 / T10 / A13
    drawGateFacade(c, 1024, 500, 1024, 480, '#ff9500', '日本橋駅  銀座線・東西線・浅草線', 'NIHOMBASHI STATION  ·  GINZA / TOZAI / ASAKUSA LINES', [
      ['#ff9500', 'G', '11'],
      ['#009bbf', 'T', '10'],
      ['#e85298', 'A', '13'],
    ])

    // 5. [0, 1000, 1024, 480] Kyobashi Station G10 Ginza Line
    drawGateFacade(c, 0, 1000, 1024, 480, '#ff9500', '京橋駅  東京メトロ 銀座線改札口', 'KYOBASHI STATION  ·  GINZA LINE · MEIJI-YA / GINZA', [
      ['#ff9500', 'G', '10'],
    ])

    // 6. [1024, 1000, 512, 960] Authentic Hinomaru Marunouchi Shuttle Bus Stop Totem (matching b1_metro_otemachi_01.jpg!)
    {
      const x = 1024
      const y = 1000
      c.fillStyle = '#f6f7f9'
      c.fillRect(x, y, 512, 960)
      c.fillStyle = '#c8102e'
      label(c, 'Bus Stop', x + 256, y + 66, 54, '#c8102e', 900, 'center')
      c.fillRect(x + 48, y + 104, 416, 178)
      label(c, 'BUS  ·  FREE', x + 256, y + 196, 54, '#ffffff', 900, 'center')
      label(c, 'Free Shuttle Bus', x + 256, y + 324, 34, '#c8102e', 820, 'center')
      label(c, '無料巡回バス', x + 256, y + 372, 34, '#c8102e', 820, 'center')
      c.fillStyle = '#c8102e'
      c.fillRect(x + 36, y + 408, 440, 54)
      label(c, 'Marunouchi Shuttle', x + 256, y + 436, 30, '#ffffff', 820, 'center')
      label(c, '大手町タワー', x + 256, y + 530, 52, '#161b22', 900, 'center')
      label(c, 'The Otemachi Tower', x + 256, y + 586, 28, '#26303c', 720, 'center')
      c.fillStyle = '#c8102e'
      c.fillRect(x + 36, y + 626, 440, 46)
      label(c, '丸の内シャトル  ·  大手町 / 東京駅 / 有楽町', x + 256, y + 650, 22, '#ffffff', 760, 'center', 420)
      // Route diagram box
      c.strokeStyle = '#c8102e'
      c.lineWidth = 8
      c.strokeRect(x + 68, y + 712, 376, 146)
      label(c, '新丸ビル → 大手町タワー → 東京サンケイ', x + 256, y + 764, 20, '#182028', 720, 'center', 350)
      label(c, '毎日 10:00 – 19:00（約12分間隔）', x + 256, y + 818, 22, '#007a52', 760, 'center', 350)
      label(c, '● Hinomaru  日の丸自動車興業', x + 256, y + 914, 26, '#1a2028', 800, 'center')
    }

    // 7. [1560, 1000, 488, 480] Otemachi Forest (大手町の森) Architectural Sign Plaque
    {
      const x = 1560
      const y = 1000
      c.fillStyle = '#182820'
      c.fillRect(x, y, 488, 480)
      c.fillStyle = '#72b668'
      c.fillRect(x, y, 488, 20)
      c.fillRect(x, y + 460, 488, 20)
      label(c, '大手町の森', x + 244, y + 148, 62, '#ffffff', 900, 'center')
      label(c, 'OTEMACHI FOREST', x + 244, y + 228, 34, '#b8ecc0', 780, 'center')
      label(c, 'THE OTEMACHI TOWER', x + 244, y + 314, 28, '#e4f0e8', 700, 'center')
      label(c, '大手町駅 B1 五線ハブ直結', x + 244, y + 388, 26, '#ffd884', 760, 'center')
    }

    // 8. [0, 1520, 1024, 240] Overhead Wayfinding Banner: Otemachi / Marunouchi West Artery
    {
      const y = 1520
      c.fillStyle = '#16202c'
      c.fillRect(0, y, 1024, 240)
      c.fillStyle = '#009bbf'
      c.fillRect(0, y, 1024, 16)
      c.fillStyle = '#00bb85'
      c.fillRect(0, y + 224, 1024, 16)
      label(c, '大手町駅 (M18・T09・C11・Z08・I09)  ·  大手町の森', 512, y + 92, 40, '#ffffff', 880, 'center', 940)
      label(c, 'OTEMACHI 5-LINE SUBWAY INTERCHANGE  ·  MARUNOUCHI UNDERGROUND ARTERY', 512, y + 168, 24, '#bfe4ff', 700, 'center', 940)
    }

    // 9. [0, 1780, 1024, 240] Overhead Wayfinding Banner: Nihombashi / Kyobashi East Metro
    {
      const y = 1780
      c.fillStyle = '#201c18'
      c.fillRect(0, y, 1024, 240)
      c.fillStyle = '#ff9500'
      c.fillRect(0, y, 1024, 16)
      c.fillStyle = '#009bbf'
      c.fillRect(0, y + 224, 1024, 16)
      label(c, '日本橋駅 (G11・T10・A13)  ／  京橋駅 (G10 銀座線)', 512, y + 92, 42, '#ffffff', 880, 'center', 940)
      label(c, 'TOKYO METRO GINZA / TOZAI & TOEI ASAKUSA LINES  ·  YAECHIKA LINK', 512, y + 168, 24, '#ffd9a0', 700, 'center', 940)
    }
  })
}

export function metroInterchangeArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Metro 6-Station Underground Network & Otemachi Forest'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new MetroAtlas(2048, 2048)

  const B = METRO_INTERCHANGE_BOUNDS
  const otemachiCuts = metroInterchangeRamps.map((r) => rampWellCut(r, 0.24, 0.72))

  const addB1Ceiling = (rect: Box2D, cuts: readonly Box2D[], ceilCol: number, ledCol: number) => {
    for (const t of subtractBoxes(rect, cuts)) {
      b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, ceilCol, solid)
    }
    for (let lz = rect.z0 + 8; lz <= rect.z1 - 8; lz += 16) {
      for (const s of subtractBoxes({ x0: rect.x0 + 2, z0: lz - 0.22, x1: rect.x1 - 2, z1: lz + 0.22 }, cuts)) {
        if (s.x1 - s.x0 < 1.5) continue
        b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.08, 0.42, 0x323a44, steel)
        b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, ledCol, glow)
      }
    }
  }

  // 1. B1 Ceilings across all 6 new underground concourses
  addB1Ceiling(B.otemachiB1, otemachiCuts, 0xe6eaef, 0xf2f8ff)
  addB1Ceiling(B.nijubashimaeB1, [], 0xe8ecea, 0xe8fff6)
  addB1Ceiling(B.brickSquareB1Link, [], 0xe8e4dc, 0xfff0d4)
  addB1Ceiling(B.yurakuchoB1, [], 0xeae8e0, 0xfff4d8)
  addB1Ceiling(B.nihombashiB1, [], 0xebe6dc, 0xffeed0)
  addB1Ceiling(B.kyobashiB1, [], 0xebe2d6, 0xffe8c4)

  // 2. B1 Perimeter Walls (leaving every single seam portal wide open!)
  // Otemachi B1 (open south z = -184 across x:[-180,-152] into OAZO B1!)
  b.block(B.otemachiB1.x0 - 0.24, -4.0, -215, 0.28, 4.1, 62.4, 0xdce2e8, solid)
  b.block(B.otemachiB1.x1 + 0.24, -4.0, -215, 0.28, 4.1, 62.4, 0xdce2e8, solid)
  b.block(-168, -4.0, B.otemachiB1.z0 - 0.24, 52.4, 4.1, 0.28, 0xdce2e8, solid)
  // Overhead Otemachi 5-Line Portal Arch at z = -184.2
  b.block(-166, -2.55, -184.2, 8.6, 0.88, 0.22, 0x16202c, steel)
  atlas.addWall(-166, -2.55, -184.06, 7.8, 0.78, 0, 0, 1520, 1024, 240)
  atlas.addWall(-166, -2.55, -184.34, 7.8, 0.78, Math.PI, 0, 1520, 1024, 240)

  // Nijubashimae C10 & Brick Square B1 Artery (open north z=88 into Maru Bldg, east x=-136 z:[186,206] into Forum B1!)
  b.block(B.nijubashimaeB1.x0 - 0.24, -4.0, 147, 0.28, 4.1, 118.4, 0xdce6e2, solid)
  b.block(B.nijubashimaeB1.x1 + 0.24, -4.0, 137, 0.28, 4.1, 98.4, 0xdce6e2, solid)
  b.block(-147, -4.0, 185.76, 22.4, 4.1, 0.28, 0xe0dad0, solid)
  b.block(-162, -4.0, 206.24, 52.4, 4.1, 0.28, 0xe0dad0, solid)
  // Emerald C10 accent wall stripe along Nijubashimae East wall
  b.block(-157.88, -3.1, 137, 0.06, 0.22, 92, 0x00bb85, glow)

  // Yurakucho B1 Concourse (open north z = 246 x:[-130,-90] into Forum B1!)
  b.block(B.yurakuchoB1.x0 - 0.24, -4.0, 262, 0.28, 4.1, 32.4, 0xe4e0d4, solid)
  b.block(B.yurakuchoB1.x1 + 0.24, -4.0, 262, 0.28, 4.1, 32.4, 0xe4e0d4, solid)
  b.block(-111, -4.0, B.yurakuchoB1.z1 + 0.24, 50.4, 4.1, 0.28, 0xe4e0d4, solid)
  b.block(-110, -2.55, 246.2, 7.6, 0.88, 0.22, 0x18222c, steel)
  atlas.addWall(-110, -2.55, 246.06, 7.0, 0.78, Math.PI, 0, 1520, 1024, 240)
  atlas.addWall(-110, -2.55, 246.34, 7.0, 0.78, 0, 0, 1520, 1024, 240)

  // Nihombashi B1 Gateway (open south z = -78 x:[316,342] into TOFROM B1!)
  b.block(B.nihombashiB1.x0 - 0.24, -4.0, -96, 0.28, 4.1, 36.4, 0xe6e0d6, solid)
  b.block(B.nihombashiB1.x1 + 0.24, -4.0, -96, 0.28, 4.1, 36.4, 0xe6e0d6, solid)
  b.block(342, -4.0, B.nihombashiB1.z0 - 0.24, 56.4, 4.1, 0.28, 0xe6e0d6, solid)
  b.block(329, -2.55, -78.2, 7.6, 0.88, 0.22, 0x201c18, steel)
  atlas.addWall(329, -2.55, -78.06, 7.0, 0.78, 0, 0, 1780, 1024, 240)
  atlas.addWall(329, -2.55, -78.34, 7.0, 0.78, Math.PI, 0, 1780, 1024, 240)

  // Kyobashi B1 Concourse (open north z = 80 x:[316,342] into Midtown B1!)
  b.block(B.kyobashiB1.x0 - 0.24, -4.0, 99, 0.28, 4.1, 38.4, 0xc8a48c, solid)
  b.block(B.kyobashiB1.x1 + 0.24, -4.0, 99, 0.28, 4.1, 38.4, 0xc8a48c, solid)
  b.block(342, -4.0, B.kyobashiB1.z1 + 0.24, 56.4, 4.1, 0.28, 0xc8a48c, solid)
  b.block(329, -2.55, 80.2, 7.6, 0.88, 0.22, 0x201c18, steel)
  atlas.addWall(329, -2.55, 80.06, 7.0, 0.78, Math.PI, 0, 1780, 1024, 240)
  atlas.addWall(329, -2.55, 80.34, 7.0, 0.78, 0, 0, 1780, 1024, 240)

  // 3. Non-Passable Tokyo Metro & Toei Subway Ticket Gate Islands (6 vibrant line-branded banks!)
  const gateVisuals: Record<
    (typeof METRO_GATE_ISLANDS)[number]['station'],
    { readonly accent: number; readonly px: number; readonly py: number; readonly face: 'S' | 'E' | 'N' | 'W' }
  > = {
    'otemachi-north': { accent: 0x009bbf, px: 0, py: 0, face: 'S' },
    'otemachi-west': { accent: 0xf62e36, px: 0, py: 0, face: 'E' },
    nijubashimae: { accent: 0x00bb85, px: 1024, py: 0, face: 'E' },
    yurakucho: { accent: 0xc1a470, px: 0, py: 500, face: 'N' },
    nihombashi: { accent: 0xff9500, px: 1024, py: 500, face: 'W' },
    kyobashi: { accent: 0xff9500, px: 0, py: 1000, face: 'W' },
  }

  for (const g of METRO_GATE_ISLANDS) {
    const gx = (g.x0 + g.x1) * 0.5
    const gz = (g.z0 + g.z1) * 0.5
    const gw = g.x1 - g.x0
    const gd = g.z1 - g.z0
    const gh = g.height ?? 3.7
    const spec = gateVisuals[g.station]
    b.block(gx, g.y + gh * 0.5, gz, gw - 0.08, gh, gd - 0.08, 0xb8c2cc, solid)
    b.block(gx, g.y + gh - 0.16, gz, gw - 0.02, 0.28, gd - 0.02, spec.accent, steel)
    if (spec.face === 'S') {
      atlas.addWall(gx, g.y + 1.82, g.z1 - 0.01, Math.min(gw - 0.6, 20.0), 3.32, 0, spec.px, spec.py, 1024, 480)
    } else if (spec.face === 'N') {
      atlas.addWall(gx, g.y + 1.82, g.z0 + 0.01, Math.min(gw - 0.6, 20.0), 3.32, Math.PI, spec.px, spec.py, 1024, 480)
    } else if (spec.face === 'E') {
      atlas.addWall(g.x1 - 0.01, g.y + 1.82, gz, Math.min(gd - 0.6, 20.0), 3.32, Math.PI * 0.5, spec.px, spec.py, 1024, 480)
    } else {
      atlas.addWall(g.x0 + 0.01, g.y + 1.82, gz, Math.min(gd - 0.6, 20.0), 3.32, -Math.PI * 0.5, spec.px, spec.py, 1024, 480)
    }
  }

  // 4. 1F Otemachi Forest (大手町の森) Lush Urban Woodland Grove & Hinomaru Marunouchi Shuttle Stop!
  for (const pl of OTEMACHI_FOREST_PLANTERS) {
    const px = (pl.x0 + pl.x1) * 0.5
    const pz = (pl.z0 + pl.z1) * 0.5
    const pw = pl.x1 - pl.x0
    const pd = pl.z1 - pl.z0
    b.block(px, 0.24, pz, pw - 0.06, 0.48, pd - 0.06, 0x5c544b, solid)
    b.block(px, 0.5, pz, pw - 0.5, 0.08, pd - 0.5, 0x355c30, solid)
    b.block(px, 0.14, pl.z0 + 0.04, pw - 0.4, 0.04, 0.05, 0xffe4a8, glow)
    b.block(px, 0.14, pl.z1 - 0.04, pw - 0.4, 0.04, 0.05, 0xffe4a8, glow)
    for (const dx of [-5.2, 0, 5.2]) {
      // Tall slender Japanese birch & zelkova grove trees lit warmly from below
      b.pipe(px + dx, 0.5, pz, px + dx, 5.0, pz, 0.2, dx === 0 ? 0xd4cec2 : 0x524032, solid)
      b.dot(px + dx, 6.2, pz, 3.8, 3.6, 3.8, dx === 0 ? 0x628c46 : 0x4b7438, solid, true)
      b.dot(px + dx + 0.9, 5.5, pz - 0.7, 2.5, 2.4, 2.5, 0x769a4a, solid, true)
      b.dot(px + dx, 0.58, pz + 0.7, 0.24, 0.08, 0.24, 0xffe6a8, glow)
    }
  }

  // Otemachi Forest Architectural Sign Plaque flanking the Otemachi Tower North Forecourt edge (z = -222.4)
  b.block(-168, 1.9, -222.4, 3.6, 3.5, 0.22, 0x182820, steel)
  atlas.addWall(-168, 1.9, -222.26, 3.3, 3.25, 0, 1560, 1000, 488, 480)

  // Iconic Crimson-White Hinomaru Marunouchi Shuttle Bus Stop Totem (strictly inside OTEMACHI_SHUTTLE_STOP!)
  {
    const st = OTEMACHI_SHUTTLE_STOP
    b.block(st.x, 1.16, st.z, 0.22, 2.32, 0.78, 0xe8ecf0, steel)
    b.block(st.x, 0.08, st.z, 0.54, 0.16, 0.9, 0x3b424c, steel)
    atlas.addWall(st.x + 0.125, 1.2, st.z, 0.74, 2.1, Math.PI * 0.5, 1024, 1000, 512, 960)
    atlas.addWall(st.x - 0.125, 1.2, st.z, 0.74, 2.1, -Math.PI * 0.5, 1024, 1000, 512, 960)
  }

  // 5. Interactive Forest Timber & Metro Waiting Benches
  for (const bench of metroInterchangeBenches) {
    const isOutdoor = bench.y === 0
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.62, isOutdoor ? 0xa87c50 : 0x454d58, isOutdoor ? solid : steel, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, 0x30363e, steel, bench.yaw)
    if (isOutdoor) b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildMetroAtlasTexture()
  root.add(atlas.build(tex, 'Tokyo Metro 6-Station Interchange Atlas'))

  return (pos: Pos) => {
    root.visible = pos.y > -11.5
  }
}
