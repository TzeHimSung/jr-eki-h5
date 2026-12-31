import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  firstAveBenches,
  firstAveRamps,
  firstAveShops,
  yaechikaPillars,
  type FirstAveShop,
} from './firstAvenueYaechikaLayout.ts'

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

class FirstAveAtlas {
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

function buildFirstAveTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#1b1d22'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 220] Tokyo Character Street Header (warm cream + iconic bold red lettering!)
    {
      c.fillStyle = '#f3ece0'
      c.fillRect(0, 0, 1024, 220)
      c.fillStyle = '#d4b486'
      c.fillRect(0, 198, 1024, 22)
      c.fillStyle = '#c83430'
      c.beginPath()
      c.arc(92, 102, 44, 0, Math.PI * 2)
      c.fill()
      label(c, '1st', 92, 104, 34, '#ffffff', 900, 'center')
      label(c, '東京キャラクターストリート', 540, 88, 62, '#c42e2a', 900, 'center', 820)
      label(c, 'TOKYO CHARACTER STREET  ·  東京駅一番街', 540, 162, 28, '#5a4434', 700, 'center', 820)
    }

    // 2. [1024, 0, 1024, 220] Tokyo Ramen Street Header (luminous white/warm timber + crimson calligraphy!)
    {
      const x = 1024
      c.fillStyle = '#fff9ee'
      c.fillRect(x, 0, 1024, 220)
      c.fillStyle = '#5c3c24'
      c.fillRect(x, 194, 1024, 26)
      // Glowing paper lantern circles flanking headline (matching b1_ramen_okashi_street_04.jpg!)
      for (const lx of [x + 92, x + 932]) {
        c.fillStyle = '#fff2cc'
        c.beginPath()
        c.arc(lx, 104, 48, 0, Math.PI * 2)
        c.fill()
        c.strokeStyle = '#d49a48'
        c.lineWidth = 4
        c.stroke()
      }
      label(c, '東京ラーメンストリート', x + 512, 88, 66, '#b82a22', 900, 'center', 740)
      label(c, 'TOKYO RAMEN STREET  ·  東京駅一番街', x + 512, 160, 28, '#5e4632', 700, 'center', 740)
    }

    // 3. [0, 240, 1024, 220] Tokyo Okashi Land Header (festive golden yellow scalloped banner!)
    {
      const y = 240
      c.fillStyle = '#f2c844'
      c.fillRect(0, y, 1024, 220)
      c.fillStyle = '#fff7df'
      for (let i = 0; i < 6; i++) {
        c.beginPath()
        c.arc(96 + i * 168, y + 62, 34, 0, Math.PI * 2)
        c.fill()
      }
      c.fillStyle = '#2458a8'
      c.fillRect(590, y + 18, 410, 184)
      label(c, '東京おかしランド', 795, y + 96, 48, '#ffffff', 900, 'center', 380)
      label(c, 'TOKYO OKASHI LAND', 795, y + 160, 24, '#ffe88a', 700, 'center', 380)
      label(c, 'Calbee+ · MORINAGA · GLICO', 295, y + 152, 32, '#4a2c14', 800, 'center', 540)
    }

    // 4. [1024, 240, 1024, 220] Yaechika Overhead Gantry Sign (crisp white + dark frame, matching b1_yaechika_01.jpg!)
    {
      const x = 1024
      const y = 240
      c.fillStyle = '#fafaf8'
      c.fillRect(x, y, 1024, 220)
      c.strokeStyle = '#1e242c'
      c.lineWidth = 14
      c.strokeRect(x + 7, y + 7, 1010, 206)
      label(c, '← JR東京駅 八重洲南口・バスターミナル', x + 46, y + 76, 32, '#181e24', 750, 'left', 460)
      label(c, 'JR東京駅 八重洲北口 →', x + 978, y + 76, 32, '#181e24', 750, 'right', 420)
      c.fillStyle = '#1c222a'
      c.fillRect(x + 42, y + 122, 940, 72)
      label(c, 'Yaechika  八重洲地下街  メイン・アベニュー', x + 512, y + 158, 34, '#ffffff', 800, 'center', 900)
    }

    // 5. [0, 480, 320, 680] Iconic Yaechika Tall White Digital Column Poster (exact portrait fit!)
    {
      const x = 0
      const y = 480
      c.fillStyle = '#f8f9fb'
      c.fillRect(x, y, 320, 680)
      // Yaechika signature arched bridge logo motif (red & navy arcs, matching b1_yaechika_01.jpg!)
      c.strokeStyle = '#c4223a'
      c.lineWidth = 14
      c.beginPath()
      c.arc(x + 120, y + 340, 42, Math.PI, 0)
      c.stroke()
      c.strokeStyle = '#1c3a68'
      c.beginPath()
      c.arc(x + 200, y + 340, 42, Math.PI, 0)
      c.stroke()
      label(c, 'Yaechika', x + 160, y + 256, 44, '#1c3a68', 800, 'center')
      label(c, '街と人の、ちかくに。', x + 160, y + 412, 22, '#5a6674', 650, 'center')
      c.fillStyle = '#e8ecf2'
      c.fillRect(x + 36, y + 496, 248, 4)
      label(c, '八重洲地下街', x + 160, y + 556, 28, '#2a3442', 700, 'center')
      label(c, 'YAESU SHOPPING MALL', x + 160, y + 602, 18, '#6c7886', 600, 'center')
    }

    // 6. [340, 480, 840, 420] Character Street Colorful Boutique Window Graphic
    {
      const x = 340
      const y = 480
      const g = c.createLinearGradient(x, y, x + 840, y + 420)
      g.addColorStop(0, '#fff7ea')
      g.addColorStop(0.5, '#ffe8d6')
      g.addColorStop(1, '#e6f4ff')
      c.fillStyle = g
      c.fillRect(x, y, 840, 420)
      const colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff', '#ff9f43']
      for (let i = 0; i < 6; i++) {
        const bx = x + 28 + i * 134
        c.fillStyle = colors[i]
        c.beginPath()
        c.roundRect(bx, y + 26, 118, 92, 14)
        c.fill()
        // Plush/merchandise shelves below
        c.fillStyle = '#ffffff'
        c.fillRect(bx, y + 148, 118, 242)
        for (let r = 0; r < 3; r++) {
          c.fillStyle = '#d8d0c4'
          c.fillRect(bx + 8, y + 206 + r * 68, 102, 8)
          for (let k = 0; k < 3; k++) {
            c.fillStyle = colors[(i + r + k) % colors.length]
            c.beginPath()
            c.arc(bx + 26 + k * 34, y + 186 + r * 68, 13, 0, Math.PI * 2)
            c.fill()
          }
        }
      }
      label(c, 'CHARACTER GOODS  ·  TAX FREE', x + 420, y + 72, 34, '#ffffff', 900, 'center', 760)
    }

    // 7. [1200, 480, 840, 420] Ramen Street & Kurobei Warm Timber Noren Storefront Graphic
    {
      const x = 1200
      const y = 480
      c.fillStyle = '#2d2119'
      c.fillRect(x, y, 840, 420)
      // Warm backlit lattice shoji windows
      for (let i = 0; i < 4; i++) {
        const wx = x + 28 + i * 202
        const wg = c.createLinearGradient(wx, y + 36, wx, y + 380)
        wg.addColorStop(0, '#ffdfa0')
        wg.addColorStop(0.6, '#d99a52')
        wg.addColorStop(1, '#5c381c')
        c.fillStyle = wg
        c.fillRect(wx, y + 36, 178, 344)
        // Dark timber vertical grid slats
        c.fillStyle = '#38261a'
        for (let s = 1; s < 5; s++) c.fillRect(wx + s * 35, y + 36, 6, 344)
        // Crisp linen noren curtain hanging across top third
        c.fillStyle = i % 2 === 0 ? '#f6efe2' : '#8c2824'
        c.fillRect(wx + 8, y + 40, 162, 112)
        label(c, ['六厘舎', '斑鳩', 'ひるがお', 'そらのいろ'][i], wx + 89, y + 96, 34, i % 2 === 0 ? '#241a12' : '#fff8ec', 800, 'center', 150)
      }
    }

    // 8. [0, 1200, 1024, 240] TOFROM YAESU (2026) & Bus Terminal Area A Portal Header
    {
      const y = 1200
      c.fillStyle = '#0e2238'
      c.fillRect(0, y, 1024, 240)
      c.fillStyle = '#36a8e8'
      c.fillRect(0, y, 1024, 16)
      c.fillStyle = '#f2b857'
      c.fillRect(0, y + 224, 1024, 16)
      c.fillStyle = '#36a8e8'
      c.beginPath()
      c.roundRect(38, y + 44, 150, 150, 18)
      c.fill()
      label(c, 'AREA', 113, y + 96, 32, '#ffffff', 800, 'center')
      label(c, 'A', 113, y + 154, 68, '#ffffff', 900, 'center')
      label(c, 'TOFROM YAESU  ·  2026 OPEN', 218, y + 86, 54, '#ffffff', 850, 'left', 770)
      label(c, 'バスターミナル東京八重洲 地下Aエリア（第2期）直結', 220, y + 162, 30, '#bfe2ff', 700, 'left', 770)
    }

    // 9. [1024, 1200, 1024, 240] Tokyo Midtown Yaesu & Bus Terminal Area B Portal Header
    {
      const x = 1024
      const y = 1200
      c.fillStyle = '#18242e'
      c.fillRect(x, y, 1024, 240)
      c.fillStyle = '#00a28a'
      c.fillRect(x, y, 1024, 16)
      c.fillStyle = '#d8b46c'
      c.fillRect(x, y + 224, 1024, 16)
      c.fillStyle = '#00a28a'
      c.beginPath()
      c.roundRect(x + 38, y + 44, 150, 150, 18)
      c.fill()
      label(c, 'AREA', x + 113, y + 96, 32, '#ffffff', 800, 'center')
      label(c, 'B', x + 113, y + 154, 68, '#ffffff', 900, 'center')
      label(c, 'TOKYO MIDTOWN YAESU', x + 218, y + 86, 56, '#ffffff', 850, 'left', 770)
      label(c, '東京ミッドタウン八重洲・バスターミナル地下Bエリア直結', x + 220, y + 162, 28, '#c8efe6', 700, 'left', 770)
    }

    // 10. [0, 1480, 1024, 220] Daimaru Tokyo B1 Hoppe Town Portal Header
    {
      const y = 1480
      c.fillStyle = '#251d17'
      c.fillRect(0, y, 1024, 220)
      c.fillStyle = '#d8b062'
      c.fillRect(0, y, 1024, 12)
      c.fillRect(0, y + 208, 1024, 12)
      label(c, 'DAIMARU  大丸東京店 B1F ほっぺタウン', 512, y + 86, 48, '#fffaf0', 800, 'center', 940)
      label(c, 'HOPPE TOWN  ·  BENTO, SWEETS & DELICATESSEN', 512, y + 156, 28, '#e8cb8e', 650, 'center', 940)
    }

    // 11. [1024, 1480, 1024, 220] Kurobei Yokocho Header
    {
      const x = 1024
      const y = 1480
      c.fillStyle = '#181412'
      c.fillRect(x, y, 1024, 220)
      c.fillStyle = '#b44828'
      c.fillRect(x, y + 204, 1024, 16)
      label(c, '黒 塀 横 丁  ·  GRANSTA YAEKITA B1F', x + 512, y + 88, 52, '#fff4e0', 850, 'center', 940)
      label(c, 'KUROBEI YOKOCHO  ·  AUTHENTIC JAPANESE DINING ALLEY', x + 512, y + 156, 26, '#e0b886', 650, 'center', 940)
    }

    // 12. [0, 1740, 1024, 220] Tokyo Curry Quartet Header
    {
      const y = 1740
      c.fillStyle = '#2d1c12'
      c.fillRect(0, y, 1024, 220)
      c.fillStyle = '#e88b22'
      c.fillRect(0, y, 1024, 14)
      c.fillRect(0, y + 206, 1024, 14)
      label(c, 'TOKYO CURRY QUARTET', 512, y + 86, 58, '#fff7e6', 900, 'center', 940)
      label(c, '東京カレーカルテット  ·  ヤエチカ', 512, y + 158, 30, '#ffd47e', 700, 'center', 940)
    }
    // 13. [1024, 1740, 1024, 220] Nippon Gourmet Road Header (`にっぽん、グルメ街道`)
    {
      const x = 1024
      const y = 1740
      c.fillStyle = '#241a14'
      c.fillRect(x, y, 1024, 220)
      c.fillStyle = '#c89b46'
      c.fillRect(x, y, 1024, 14)
      c.fillRect(x, y + 206, 1024, 14)
      label(c, 'にっぽん、グルメ街道', x + 512, y + 86, 62, '#fff8ea', 900, 'center', 940)
      label(c, 'NIPPON GOURMET ROAD  ·  東京駅一番街', x + 512, y + 158, 28, '#e8c474', 700, 'center', 940)
    }
  })
}

export function firstAvenueYaechikaArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo First Avenue & Yaechika B1'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new FirstAveAtlas(2048, 2048)

  const y = -6

  // 1. B1 Ceilings & Warm LED Troughs (strictly at y = -1.96 m, troughs at -2.21 m > cameraCeiling -2.35 m!)
  const cuts: Box2D[] = firstAveRamps.map((r) => rampWellCut(r, 0.24, 0.72))
  // Cut around grandRoofNorthLift shaft at (201, -106)
  cuts.push({ x0: 199.5, x1: 202.5, z0: -107.7, z1: -104.3 })

  const ceilZones: readonly Box2D[] = [
    { x0: 206, z0: -40, x1: 214, z1: 40 },
    { x0: 148, z0: -112, x1: 214, z1: -40 },
    { x0: 138, z0: -92, x1: 148, z1: -44 },
    { x0: 148, z0: 40, x1: 214, z1: 108 },
    { x0: 214, z0: -14, x1: 304, z1: 14 },
    { x0: 214, z0: -64, x1: 304, z1: -48 },
    { x0: 214, z0: 48, x1: 304, z1: 64 },
    { x0: 222, z0: -80, x1: 238, z1: -64 },
    { x0: 222, z0: -48, x1: 238, z1: -14 },
    { x0: 222, z0: 14, x1: 238, z1: 48 },
    { x0: 222, z0: 64, x1: 238, z1: 80 },
    { x0: 264, z0: -80, x1: 280, z1: -64 },
    { x0: 264, z0: -48, x1: 280, z1: -14 },
    { x0: 264, z0: 14, x1: 280, z1: 48 },
    { x0: 264, z0: 64, x1: 280, z1: 80 },
    { x0: 238, z0: 14, x1: 264, z1: 48 },
  ]
  for (const cz of ceilZones) {
    for (const t of subtractBoxes(cz, cuts)) {
      b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xe8e4dc, solid)
    }
  }
  // Stairwell coaming trims around new First Ave B1->1F ramps
  for (const r of firstAveRamps) {
    const c = rampWellCut(r, 0.24, 0.72)
    const cx = (c.x0 + c.x1) * 0.5
    const cz = (c.z0 + c.z1) * 0.5
    b.block(cx, -2.1, c.z0, c.x1 - c.x0 + 0.16, 0.2, 0.12, 0x3b4248, steel)
    b.block(cx, -2.1, c.z1, c.x1 - c.x0 + 0.16, 0.2, 0.12, 0x3b4248, steel)
    b.block(c.x0, -2.1, cz, 0.12, 0.2, c.z1 - c.z0, 0x3b4248, steel)
    b.block(c.x1, -2.1, cz, 0.12, 0.2, c.z1 - c.z0, 0x3b4248, steel)
  }

  // Linear overhead ceiling lighting strips (all y = -2.21 m, cleanly disjoint from concourseArt z in [-40,40] & E-W troughs!)
  for (const lx of [170, 190]) {
    for (const [zMin, zMax] of [
      [-106, -42],
      [42, 102],
    ] as const) {
      for (const s of subtractBoxes({ x0: lx - 0.24, z0: zMin, x1: lx + 0.24, z1: zMax }, cuts)) {
        if (s.z1 - s.z0 < 1.5) continue
        b.block(lx, -2.14, (s.z0 + s.z1) * 0.5, 0.44, 0.1, s.z1 - s.z0, 0x42484e, steel)
        b.block(lx, -2.21, (s.z0 + s.z1) * 0.5, 0.24, 0.03, s.z1 - s.z0 - 0.2, 0xfff3db, glow)
      }
    }
  }
  const ewCuts: Box2D[] = [-56, -5, 5, 56].map((lz) => ({ x0: 214, z0: lz - 0.35, x1: 304, z1: lz + 0.35 }))
  for (const lx of [230, 272]) {
    for (const s of subtractBoxes({ x0: lx - 0.24, z0: -76, x1: lx + 0.24, z1: 76 }, [...cuts, ...ewCuts])) {
      if (s.z1 - s.z0 < 1.5) continue
      b.block(lx, -2.14, (s.z0 + s.z1) * 0.5, 0.44, 0.1, s.z1 - s.z0, 0x42484e, steel)
      b.block(lx, -2.21, (s.z0 + s.z1) * 0.5, 0.24, 0.03, s.z1 - s.z0 - 0.2, 0xfff3db, glow)
    }
  }
  for (const lz of [-56, -5, 5, 56]) {
    b.block(259, -2.14, lz, 86, 0.1, 0.42, 0x383e46, steel)
    b.block(259, -2.21, lz, 85.4, 0.03, 0.22, 0xfff4e0, glow)
  }

  // 2. Perimeter Enclosure Walls (strictly recessed outside walkable surfaces!)
  const addWall = (x0: number, z0: number, x1: number, z1: number, inward: 'E' | 'W' | 'N' | 'S', col = 0xdcd6cb) => {
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    const len = Math.hypot(x1 - x0, z1 - z0)
    const alongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0)
    const ox = inward === 'E' ? 0.14 : inward === 'W' ? -0.14 : 0
    const oz = inward === 'S' ? 0.14 : inward === 'N' ? -0.14 : 0
    b.block(cx, -4.0, cz, alongZ ? 0.26 : len, 4.1, alongZ ? len : 0.26, col, solid)
    b.block(cx + ox, -5.82, cz + oz, alongZ ? 0.05 : len, 0.36, alongZ ? len : 0.05, 0x3c4046, steel)
    b.block(cx + ox, -2.28, cz + oz, alongZ ? 0.05 : len, 0.07, alongZ ? len : 0.05, 0xffe8bd, glow)
  }

  // First Avenue outer walls (leaving clean openings at x=214 into Yaechika Main & North/South Cross!)
  addWall(148, -112.24, 214, -112.24, 'S')
  addWall(148, 108.24, 214, 108.24, 'N')
  addWall(147.76, -112, 147.76, -92, 'E')
  addWall(137.76, -92, 137.76, -44, 'E', 0x2c241e) // Dark Edo timber Kurobei west wall!
  addWall(138, -92.24, 148, -92.24, 'S', 0x2c241e)
  addWall(138, -43.76, 148, -43.76, 'N', 0x2c241e)
  addWall(134, -40.24, 148, -40.24, 'S')
  addWall(134, 40.24, 148, 40.24, 'N')
  addWall(147.76, 40, 147.76, 108, 'E')
  // East wall of First Ave (x = 214.24) with clean openings at [-64,-48], [-14,14], [48,64]
  addWall(214.24, -112, 214.24, -64, 'W')
  addWall(214.24, -48, 214.24, -14, 'W')
  addWall(214.24, 14, 214.24, 48, 'W')
  addWall(214.24, 64, 214.24, 108, 'W')
  // Yaechika outer & cross-corridor walls (100% water-tight enclosure around all Sotobori 1st/2nd Ave & cross halls!)
  addWall(222, -80.24, 238, -80.24, 'S')
  addWall(264, -80.24, 280, -80.24, 'S')
  addWall(222, 80.24, 238, 80.24, 'N')
  addWall(264, 80.24, 280, 80.24, 'N')
  addWall(304.24, -64, 304.24, -48, 'W')
  addWall(304.24, -14, 304.24, 14, 'W')
  addWall(304.24, 48, 304.24, 64, 'W')
  // West edge of Sotobori 1st Ave (x = 221.76) & north/south edges of [214,222] links
  addWall(221.76, -80, 221.76, -64, 'E')
  addWall(221.76, -48, 221.76, -14, 'E')
  addWall(221.76, 14, 221.76, 48, 'E')
  addWall(221.76, 64, 221.76, 80, 'E')
  addWall(214, -64.24, 222, -64.24, 'S')
  addWall(214, -47.76, 222, -47.76, 'N')
  addWall(214, -14.24, 222, -14.24, 'S')
  addWall(214, 14.24, 222, 14.24, 'N')
  addWall(214, 47.76, 222, 47.76, 'S')
  addWall(214, 64.24, 222, 64.24, 'N')
  // Mid-block walls between Sotobori 1st (238) & 2nd (264) Avenues (keeping Curry Quartet [14,48] open!)
  addWall(238.24, -80, 238.24, -64, 'W')
  addWall(238.24, -48, 238.24, -14, 'W')
  addWall(238.24, 64, 238.24, 80, 'W')
  addWall(263.76, -80, 263.76, -64, 'E')
  addWall(263.76, -48, 263.76, -14, 'E')
  addWall(263.76, 64, 263.76, 80, 'E')
  addWall(238, -64.24, 264, -64.24, 'S')
  addWall(238, -47.76, 264, -47.76, 'N')
  addWall(238, -14.24, 264, -14.24, 'S')
  addWall(238, 64.24, 264, 64.24, 'N')
  // East edge of Sotobori 2nd Ave (x = 280.24) & north/south edges of [280,304] east wings
  addWall(280.24, -80, 280.24, -64, 'W')
  addWall(280.24, -48, 280.24, -14, 'W')
  addWall(280.24, 14, 280.24, 48, 'W')
  addWall(280.24, 64, 280.24, 80, 'W')
  addWall(280, -64.24, 304, -64.24, 'S')
  addWall(280, -47.76, 304, -47.76, 'N')
  addWall(280, -14.24, 304, -14.24, 'S')
  addWall(280, 14.24, 304, 14.24, 'N')
  addWall(280, 47.76, 304, 47.76, 'S')
  addWall(280, 64.24, 304, 64.24, 'N')

  // 3. First Avenue & Yaechika Commercial Shop Islands (strictly inside firstAveShops obstacle footprints!)
  function dressShop(shop: FirstAveShop) {
    const cx = (shop.x0 + shop.x1) * 0.5
    const cz = (shop.z0 + shop.z1) * 0.5
    const w = shop.x1 - shop.x0
    const d = shop.z1 - shop.z0
    const h = shop.height ?? 3.7

    const bodyCol =
      shop.theme === 'ramen' || shop.theme === 'kurobei'
        ? 0x2c221b
        : shop.theme === 'okashi'
          ? 0xf4ead4
          : shop.theme === 'character'
            ? 0xeee8dc
            : 0x282d34
    const trimCol =
      shop.theme === 'ramen'
        ? 0x7c2a22
        : shop.theme === 'okashi'
          ? 0xe8b832
          : shop.theme === 'character'
            ? 0xc83e36
            : shop.theme === 'yaechika'
              ? 0xd88422
              : 0x8b6a44

    // Recessed core + illuminated cornice band (0.04 m inset so zero clearance protrusion!)
    b.block(cx, y + h * 0.5, cz, w - 0.08, h, d - 0.08, bodyCol, solid)
    b.block(cx, y + h - 0.34, cz, w - 0.04, 0.52, d - 0.04, trimCol, solid)
    b.block(cx, y + h - 0.62, cz, w - 0.02, 0.06, d - 0.02, 0xffe8b4, glow)
    b.block(cx, y + 0.14, cz, w - 0.04, 0.28, d - 0.04, 0x3a3e44, steel)

    // Storefront window showcase panels on East & West long faces (or North/South for Curry Quartet)
    const isCurry = shop.theme === 'yaechika'
    const winPx = shop.theme === 'ramen' || shop.theme === 'gourmet' ? 1200 : 340
    if (isCurry) {
      for (const s of [-1, 1]) {
        atlas.addWall(cx, y + 1.55, cz + s * (d * 0.5 - 0.01), Math.min(w - 1.2, 6.2), 2.2, s > 0 ? 0 : Math.PI, 1200, 480, 840, 420)
        atlas.addWall(cx, y + h - 0.34, cz + s * (d * 0.5 + 0.002), Math.min(w - 0.8, 7.2), 0.9, s > 0 ? 0 : Math.PI, 0, 1740, 1024, 220)
      }
      return
    }
    const bays = Math.max(1, Math.floor((d - 1.6) / 7.5))
    const baySpan = (d - 1.6) / bays
    for (const s of [-1, 1]) {
      const fx = cx + s * (w * 0.5 - 0.01)
      const rot = s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5
      for (let i = 0; i < bays; i++) {
        const bz = shop.z0 + 0.8 + (i + 0.5) * baySpan
        atlas.addWall(fx, y + 1.52, bz, Math.min(baySpan - 0.6, 5.4), 2.15, rot, winPx, 480, 840, 420)
        // Translucent display glass pane
        b.block(cx + s * (w * 0.5 - 0.005), y + 1.52, bz, 0.02, 2.2, Math.min(baySpan - 0.5, 5.5), 0xaaccd8, glass)
      }
      // Header frieze above storefront (distinct authentic signage per First Avenue zone!)
      const [hdrX, hdrY] =
        shop.theme === 'ramen'
          ? [1024, 0]
          : shop.theme === 'gourmet'
            ? [1024, 1740]
            : shop.theme === 'kurobei'
              ? [1024, 1480]
              : shop.theme === 'okashi'
                ? [0, 240]
                : [0, 0]
      atlas.addWall(cx + s * (w * 0.5 + 0.002), y + h - 0.34, cz, Math.min(d - 0.8, 8.2), 0.88, rot, hdrX, hdrY, 1024, 220)
    }
  }

  for (const shop of firstAveShops) dressShop(shop)

  // 4. Overhead Zone Entry Arch Headers (mounted flush beneath ceiling at y = -2.42 m -> > 3.1 m clear headroom!)
  const addZoneOverheadBanner = (x: number, z: number, w: number, rot: number, px: number, py: number) => {
    const h = 0.72
    const bw = Math.min(w, h * (1024 / 220))
    b.block(x, -2.52, z, bw + 0.24, h + 0.1, 0.18, 0x20262e, steel, rot)
    b.block(x, -2.14, z, 0.06, 0.34, 0.06, 0x565e66, steel)
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    atlas.addWall(x + s * 0.1, -2.52, z + c * 0.1, bw, h, rot, px, py, 1024, 220)
    atlas.addWall(x - s * 0.1, -2.52, z - c * 0.1, bw, h, rot + Math.PI, px, py, 1024, 220)
  }

  // Character Street North Arch (`東京キャラクターストリート`)
  addZoneOverheadBanner(170, -43, 6.2, 0, 0, 0)
  // Tokyo Ramen Street South Arch (`東京ラーメンストリート`)
  addZoneOverheadBanner(170, 43, 6.2, Math.PI, 1024, 0)
  // Tokyo Okashi Land Central Arch (`東京おかしランド`)
  addZoneOverheadBanner(181, 0, 6.2, -Math.PI * 0.5, 0, 240)
  // Kurobei Yokocho Arch (`黒塀横丁`)
  addZoneOverheadBanner(143, -45, 4.4, 0, 1024, 1480)
  // Yaechika Main Avenue Suspended White Gantry Signs (matching b1_yaechika_01.jpg!)
  addZoneOverheadBanner(226, 0, 5.4, -Math.PI * 0.5, 1024, 240)
  addZoneOverheadBanner(252, 0, 5.4, -Math.PI * 0.5, 1024, 240)
  addZoneOverheadBanner(278, 0, 5.4, -Math.PI * 0.5, 1024, 240)

  // Warm Japanese paper lanterns hung high along Ramen Street & Kurobei Yokocho (y = -2.65 m -> 3.35 m headroom)
  for (const lz of [52, 62, 72, 82, 92]) {
    for (const lx of [165.5, 174.5]) {
      b.pipe(lx, -2.0, lz, lx, -2.42, lz, 0.025, 0x3a322c, steel)
      b.dot(lx, -2.62, lz, 0.36, 0.44, 0.36, 0xffe4a0, glow)
    }
  }
  for (const lz of [-82, -72, -62, -52]) {
    b.pipe(143, -2.0, lz, 143, -2.42, lz, 0.025, 0x3a322c, steel)
    b.dot(143, -2.62, lz, 0.34, 0.42, 0.34, 0xffd288, glow)
  }

  // 5. Iconic Yaechika Matte-Black Digital Columns (matching b1_yaechika_01.jpg!)
  // Strictly inside 1.2 x 1.2 m registered fixture footprint!
  for (const [px, pz] of yaechikaPillars) {
    b.block(px, -4.05, pz, 1.14, 3.9, 1.14, 0x1b1e23, steel)
    b.block(px, -5.85, pz, 1.18, 0.3, 1.18, 0x2a2f36, steel)
    b.block(px, -2.14, pz, 1.18, 0.16, 1.18, 0x2a2f36, steel)
    // Tall luminous white `Yaechika` digital poster screens on all 4 faces (exact aspect ratio 320:680!)
    atlas.addWall(px - 0.578, -3.95, pz, 0.84, 1.78, -Math.PI * 0.5, 0, 480, 320, 680)
    atlas.addWall(px + 0.578, -3.95, pz, 0.84, 1.78, Math.PI * 0.5, 0, 480, 320, 680)
    atlas.addWall(px, -3.95, pz + 0.578, 0.84, 1.78, 0, 0, 480, 320, 680)
    atlas.addWall(px, -3.95, pz - 0.578, 0.84, 1.78, Math.PI, 0, 480, 320, 680)
  }

  // Yaechika Information Desk at (251, 19)
  b.block(251, -5.42, 19, 4.9, 1.12, 2.9, 0x242a32, steel)
  b.block(251, -4.84, 19, 4.98, 0.08, 2.98, 0xf2eee4, solid)
  b.block(251, -5.86, 19, 4.6, 0.1, 2.6, 0xffe4a8, glow)

  // 6. Major Destination Portals (recessed cleanly behind B1 outer walls!)
  const addB1Portal = (
    x: number,
    z: number,
    rot: number,
    w: number,
    accent: number,
    px: number,
    py: number,
    ph: number,
  ) => {
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    const off = (u: number, n: number): [number, number] => [x + u * c + n * s, z - u * s + n * c]
    const [gx, gz] = off(0, 0.04)
    b.block(gx, -4.62, gz, w, 2.7, 0.08, 0x8db6c8, glass, rot)
    for (const d of [-1, 1]) {
      const [jx, jz] = off(d * (w * 0.5 + 0.18), 0.06)
      b.block(jx, -4.1, jz, 0.34, 3.8, 0.2, 0x454e58, steel, rot)
    }
    const [hx, hz] = off(0, 0.08)
    b.block(hx, -2.78, hz, w + 0.6, 1.1, 0.16, 0x161d26, steel, rot)
    const [ax, az] = off(0, 0.16)
    b.block(ax, -3.32, az, w + 0.5, 0.07, 0.04, accent, glow, rot)
    const [sx, sz] = off(0, 0.17)
    const sh = 0.96
    const sw = Math.min(w, sh * (1024 / ph))
    atlas.addWall(sx, -2.78, sz, sw, sh, rot, px, py, 1024, ph)
  }

  // TOFROM YAESU (2026) & Bus Terminal Area A Portal (East wall x = 304.1, z = -56, facing -X West)
  addB1Portal(304.1, -56, -Math.PI * 0.5, 9.6, 0x36a8e8, 0, 1200, 240)
  // Tokyo Midtown Yaesu & Bus Terminal Area B Portal (East wall x = 304.1, z = 56, facing -X West)
  addB1Portal(304.1, 56, -Math.PI * 0.5, 9.6, 0x00a28a, 1024, 1200, 240)
  // Daimaru Tokyo B1 Hoppe Town Portal (East wall x = 214.1, z = -94, facing -X West)
  addB1Portal(214.1, -94, -Math.PI * 0.5, 8.8, 0xd8b062, 0, 1480, 220)

  // 7. Interactive B1 Benches (strictly inside firstAveFixtures!)
  for (const bench of firstAveBenches) {
    b.block(bench.x, -5.58, bench.z, 3.5, 0.08, 0.62, 0xa87c52, solid, bench.yaw)
    b.block(bench.x, -5.8, bench.z, 2.9, 0.36, 0.44, 0x3a4048, steel, bench.yaw)
    b.block(bench.x, -5.64, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildFirstAveTexture()
  root.add(atlas.build(tex, 'Tokyo First Avenue & Yaechika Atlas'))

  return (pos: Pos) => {
    // Only visible on B1 (and near B1<->1F stairwells)
    root.visible = pos.y < -1.2 && pos.y > -11.5
  }
}
