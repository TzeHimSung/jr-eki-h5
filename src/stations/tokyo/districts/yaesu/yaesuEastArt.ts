import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  YAESU_PUBLIC_HUB,
  yaesuEastBenches,
  yaesuEastRamps,
} from './yaesuEastLayout.ts'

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

class YaesuEastAtlas {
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

function buildYaesuEastTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#181e26'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 240] TOFROM YAESU TOWER 2026 Grand Header
    {
      c.fillStyle = '#10243a'
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#36a8e8'
      c.fillRect(0, 0, 1024, 14)
      c.fillRect(0, 226, 1024, 14)
      label(c, 'TOFROM YAESU TOWER', 512, 92, 62, '#ffffff', 900, 'center', 940)
      label(c, '2026 GRAND OPEN  ·  B2 BUS TERMINAL AREA A  ·  1F–4F SHOP & DINING', 512, 168, 26, '#a8dcff', 700, 'center', 940)
    }

    // 2. [1024, 0, 1024, 240] Tokyo Midtown Yaesu Grand Header
    {
      const x = 1024
      c.fillStyle = '#102624'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#00a28a'
      c.fillRect(x, 0, 1024, 14)
      c.fillRect(x, 226, 1024, 14)
      label(c, 'TOKYO MIDTOWN YAESU', x + 512, 92, 62, '#ffffff', 900, 'center', 940)
      label(c, '東京ミッドタウン八重洲  ·  2F ヤエスパブリック  ·  B2 BUS TERMINAL AREA B', x + 512, 168, 26, '#9cf0de', 700, 'center', 940)
    }

    // 3. [0, 260, 1024, 420] TOFROM YAESU Iconic Geometric Backlit Patchwork Wall (matching 1f_51f_tofrom_yaesu_10.jpg!)
    {
      const y = 260
      c.fillStyle = '#4e4438'
      c.fillRect(0, y, 1024, 420)
      const tiles: readonly [number, number, number, number, string][] = [
        [14, 14, 180, 128, '#e8e0d0'],
        [204, 14, 140, 196, '#8da49e'],
        [354, 14, 210, 134, '#dfd4c0'],
        [574, 14, 170, 186, '#30343a'],
        [754, 14, 256, 140, '#c8b89e'],
        [14, 152, 180, 136, '#383d42'],
        [14, 298, 180, 108, '#d4c6b0'],
        [204, 220, 140, 186, '#f0e8da'],
        [354, 158, 210, 124, '#7d928e'],
        [354, 292, 210, 114, '#e6dac8'],
        [574, 210, 170, 196, '#d0c2ac'],
        [754, 164, 126, 242, '#40454c'],
        [890, 164, 120, 242, '#ece4d6'],
      ]
      for (const [tx, ty, tw, th, col] of tiles) {
        c.fillStyle = col
        c.fillRect(tx, y + ty, tw, th)
        // Warm LED top cove strip inside each architectural relief frame
        c.fillStyle = '#fff5dc'
        c.fillRect(tx, y + ty, tw, 6)
      }
    }

    // 4. [1024, 260, 1024, 420] Iconic Midtown Yaesu 2F `YAESU PUBLIC` Glowing White Lightbox Cluster (matching 1f_45f_midtown_yaesu_10.jpg!)
    {
      const x = 1024
      const y = 260
      c.fillStyle = '#202428'
      c.fillRect(x, y, 1024, 420)
      const boxes: readonly [number, number, number, number, string, number][] = [
        [46, 36, 190, 176, 'や', 110],
        [254, 28, 196, 188, 'YAESU\nPUBLIC', 40],
        [468, 28, 178, 210, 'ヤエス\nパブリック', 34],
        [664, 36, 194, 174, 'ヤエパブ', 42],
        [872, 48, 120, 150, '2F', 54],
        [72, 232, 250, 146, 'ヤエスパブリック', 34],
        [342, 236, 276, 144, 'YAESU PUBLIC', 36],
        [640, 232, 336, 148, '東京ミッドタウン八重洲', 30],
      ]
      for (const [bx, by, bw, bh, txt, sz] of boxes) {
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.roundRect(x + bx, y + by, bw, bh, 24)
        c.fill()
        c.strokeStyle = '#c8d0d8'
        c.lineWidth = 6
        c.stroke()
        const lines = txt.split('\n')
        lines.forEach((ln, li) => {
          const ly = y + by + bh * 0.5 + (li - (lines.length - 1) * 0.5) * (sz * 1.15)
          label(c, ln, x + bx + bw * 0.5, ly, sz, '#1a2026', 900, 'center', bw - 20)
        })
      }
    }

    // 5. [0, 700, 1024, 520] Bus Terminal Tokyo Yaesu Blue LCD Express Coach Departure Monitor (matching b1_b2_bt_tokyo_yaesu_06.jpg!)
    {
      const y = 700
      c.fillStyle = '#0c2142'
      c.fillRect(0, y, 1024, 520)
      c.fillStyle = '#1854a8'
      c.fillRect(0, y, 1024, 78)
      label(c, 'バスターミナル東京八重洲   BUS DEPARTURES', 44, y + 40, 34, '#ffffff', 800, 'left', 740)
      label(c, '18:18', 976, y + 40, 38, '#ffe478', 800, 'right')
      const rows: readonly [string, string, string, string][] = [
        ['18:22', '1番', '成田空港 Narita Airport (TYO-NRT)', '乗車中'],
        ['18:25', '11番', '河口湖・富士山 Mt. Fuji Express', 'まもなく'],
        ['18:28', '12番', '羽田空港 Haneda Airport T1/T2/T3', 'ご案内中'],
        ['18:35', '14番', '御殿場プレミアム・アウトレット / 箱根', '定刻'],
        ['18:42', '16番', '京都・大阪 Grand Dream Express', '定刻'],
      ]
      rows.forEach(([tm, gate, dest, status], idx) => {
        const ry = y + 114 + idx * 78
        c.fillStyle = idx % 2 === 0 ? '#112e58' : '#0e2548'
        c.fillRect(20, ry - 26, 984, 64)
        label(c, tm, 52, ry + 6, 32, '#ffd666', 800, 'left')
        c.fillStyle = '#2484d8'
        c.fillRect(168, ry - 18, 92, 48)
        label(c, gate, 214, ry + 6, 28, '#ffffff', 900, 'center')
        label(c, dest, 282, ry + 6, 28, '#ffffff', 750, 'left', 560)
        label(c, status, 968, ry + 6, 26, idx === 0 ? '#5effa8' : '#9cd8ff', 750, 'right')
      })
    }

    // 6. [1024, 700, 1024, 520] YAESU CORE 2026-12 Official Construction Notice Board (227m / 43F / 2029)
    {
      const x = 1024
      const y = 700
      c.fillStyle = '#faf8f4'
      c.fillRect(x, y, 1024, 520)
      c.fillStyle = '#183862'
      c.fillRect(x, y, 1024, 104)
      label(c, '建築計画のお知らせ  ·  YAESU CORE（建設中）', x + 512, y + 52, 42, '#ffffff', 800, 'center', 940)
      const lines = [
        '事業名称：八重洲二丁目中地区第一種市街地再開発事業（YAESU CORE）',
        '敷地面積：約 19,560 ㎡  ·  延べ面積：約 389,000 ㎡',
        '規模・高さ：地上 43 階・地下 3 階  ／  最高高さ 約 227 m',
        '主要用途：オフィス・商業・劇場・バスターミナル第3期・インターナショナルスクール',
        '施工現況（2026年12月）：地下躯体・低層鉄骨建方工事中  ／  竣工予定：2029年1月',
      ]
      lines.forEach((ln, i) => {
        label(c, ln, x + 54, y + 162 + i * 64, 26, '#1a2430', 700, 'left', 920)
      })
      c.fillStyle = '#00805a'
      c.fillRect(x, y + 480, 1024, 40)
      label(c, 'MITSUI FUDOSAN  ·  KAJIMA  ·  TOKYO STATION YAESU 2-CHOME CENTRAL', x + 512, y + 500, 22, '#ffffff', 750, 'center')
    }

    // 7. [0, 1260, 1536, 360] 6 Slate Pier Giant Numbers (1, 3, 5, 11, 13, 15 — each 256 x 360, matching b1_b2_bt_tokyo_yaesu_06.jpg!)
    const pierNums = ['1', '3', '5', '11', '13', '15']
    pierNums.forEach((num, idx) => {
      const px = idx * 256
      const py = 1260
      c.fillStyle = '#2d3238'
      c.fillRect(px, py, 256, 360)
      label(c, num, px + 128, py + 132, 140, '#ffffff', 800, 'center')
      c.fillStyle = '#36a8e8'
      c.fillRect(px + 28, py + 230, 200, 6)
      label(c, 'のりば Gate', px + 128, py + 276, 28, '#dce6f0', 700, 'center')
      label(c, '高速バス', px + 128, py + 322, 24, '#9eb6cc', 600, 'center')
    })

    // 8. [0, 1660, 1024, 340] B1 Tokyo Tourist Information Center & Bus Ticketing Counter Sign
    {
      const y = 1660
      c.fillStyle = '#f4f6f8'
      c.fillRect(0, y, 1024, 340)
      c.fillStyle = '#0b4a88'
      c.fillRect(0, y, 1024, 96)
      label(c, 'チケットカウンター  ·  東京観光情報センター八重洲', 512, y + 48, 38, '#ffffff', 800, 'center', 940)
      label(c, 'TICKETS  ·  TOKYO TOURIST INFORMATION CENTER YAESU', 512, y + 162, 32, '#0b4a88', 800, 'center', 940)
      label(c, '高速バス乗車券・成田/羽田空港連絡バス・多言語観光案内', 512, y + 236, 28, '#2c3844', 700, 'center', 940)
      label(c, 'B2F 乗降場へはエスカレーター・エレベーターをご利用ください', 512, y + 294, 24, '#007a5a', 700, 'center', 940)
    }
  })
}

export function yaesuEastArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo East Yaesu (TOFROM, Midtown Yaesu & Bus Terminal)'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new YaesuEastAtlas(2048, 2048)

  // Helper for indoor floor ceiling + linear LED strips
  const addCeiling = (y: number, rect: Box2D, cuts: readonly Box2D[], ceilCol: number, ledCol: number) => {
    const cy = y + 4.04
    for (const t of subtractBoxes(rect, cuts)) {
      b.block((t.x0 + t.x1) * 0.5, cy, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, ceilCol, solid)
    }
    const zMid = (rect.z0 + rect.z1) * 0.5
    for (const dz of [-16, 0, 16]) {
      const lz = zMid + dz
      for (const s of subtractBoxes({ x0: rect.x0 + 2, z0: lz - 0.22, x1: rect.x1 - 2, z1: lz + 0.22 }, cuts)) {
        if (s.x1 - s.x0 < 1.5) continue
        b.block((s.x0 + s.x1) * 0.5, y + 3.86, lz, s.x1 - s.x0, 0.08, 0.42, 0x353c44, steel)
        b.block((s.x0 + s.x1) * 0.5, y + 3.8, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, ledCol, glow)
      }
    }
  }

  // Helper for 3D Parked JR / Airport Highway Express Coach behind the B2 glass boarding screen doors!
  const addHighwayBus = (x: number, y: number, z: number, accent: number) => {
    const by = y + 0.2
    // White sleek modern Japanese highway coach body (3.0 x 3.2 x 11.8 m, strictly behind x = 370 glass!)
    b.block(x, by + 1.85, z, 2.6, 2.7, 11.4, 0xf2f4f6, steel)
    b.block(x, by + 3.28, z, 2.2, 0.26, 6.4, 0xd8dce0, steel) // roof AC pod
    b.block(x - 1.32, by + 2.2, z, 0.04, 1.15, 9.6, 0x1e2c3a, glass) // tinted coach windows
    b.block(x - 1.33, by + 1.25, z, 0.05, 0.34, 10.8, accent, solid) // signature JR/Airport livery stripe
    b.block(x - 1.33, by + 0.96, z, 0.05, 0.14, 10.8, 0xd62828, solid)
    // Dark wheel arches & headlights
    for (const wz of [-3.6, 3.6]) {
      b.block(x - 1.18, by + 0.52, z + wz, 0.4, 0.96, 1.1, 0x1c2024, solid)
    }
    b.block(x - 0.6, by + 0.95, z - 5.74, 0.45, 0.22, 0.08, 0xfff2cc, glow)
    b.block(x + 0.6, by + 0.95, z - 5.74, 0.45, 0.22, 0.08, 0xfff2cc, glow)
  }

  // ===========================================================================
  // 1. TOFROM YAESU TOWER (B2 Area A, B1, 1F Penetration Passageway, 2F Lounge)
  // ===========================================================================
  const tofromLiftCut: Box2D = { x0: 319.3, x1: 322.7, z0: -41.5, z1: -38.5 }
  const tofromRamps = yaesuEastRamps.filter((r) => r.from.z < 0)

  // Ceilings for B2, B1, 1F, 2F
  addCeiling(-12, { x0: 314, z0: -78, x1: 370, z1: -26 }, [tofromLiftCut, ...tofromRamps.filter((r) => r.from.y === -12).map((r) => rampWellCut(r, 0.24, 0.72))], 0x262c34, 0xf2f8ff)
  addCeiling(-6, { x0: 304, z0: -78, x1: 370, z1: -26 }, [tofromLiftCut, ...tofromRamps.filter((r) => r.from.y === -6).map((r) => rampWellCut(r, 0.24, 0.72))], 0x42474e, 0xf6f8ff)
  addCeiling(0, { x0: 314, z0: -78, x1: 370, z1: -26 }, [tofromLiftCut, ...tofromRamps.filter((r) => r.from.y === 0).map((r) => rampWellCut(r, 0.24, 0.72))], 0xd8d6d0, 0xfff3dc)
  addCeiling(6, { x0: 314, z0: -78, x1: 370, z1: -26 }, [], 0xdcd8d0, 0xfff3dc)

  // Perimeter Walls for TOFROM B2, B1, 1F, 2F
  for (const ly of [-12, -6, 0, 6]) {
    const isB1 = ly === -6
    const isB2 = ly === -12
    const xMin = isB1 ? 304 : 314
    const col = isB2 ? 0x353b42 : isB1 ? 0xdedcd6 : 0xe4dfd4
    // North & South solid walls (on B1 open full x:[314,370] straight north into Nihombashi Metro B1!)
    if (isB1) {
      b.block(308.76, ly + 2.05, -78.24, 10.0, 4.1, 0.28, col, solid)
    } else {
      b.block((xMin + 370) * 0.5, ly + 2.05, -78.24, 370 - xMin + 0.4, 4.1, 0.28, col, solid)
    }
    b.block((xMin + 370) * 0.5, ly + 2.05, -25.76, 370 - xMin + 0.4, 4.1, 0.28, col, solid)
    // East wall: B2 has floor-to-ceiling Glass Bus Boarding Screen Doors looking out to parked coaches!
    if (isB2) {
      b.block(370.18, ly + 1.85, -52, 0.08, 3.6, 51.6, 0x8db6c6, glass)
      for (let gz = -74; gz <= -30; gz += 4.4) {
        b.block(370.18, ly + 1.85, gz, 0.16, 3.7, 0.14, 0x4b535c, steel)
      }
      // Underground bus lane backdrop behind coaches (x = 378, N/S end-capped) so zero sky bleed!
      b.block(378.5, ly + 2.05, -52, 0.4, 4.6, 54, 0x1c2026, solid)
      b.block(374.2, ly + 2.05, -78.24, 8.6, 4.6, 0.36, 0x1c2026, solid)
      b.block(374.2, ly + 2.05, -25.76, 8.6, 4.6, 0.36, 0x1c2026, solid)
      b.block(374.2, ly - 0.1, -52, 8.6, 0.2, 54, 0x262a30, solid)
      b.block(374.2, ly + 4.15, -52, 8.6, 0.2, 54, 0x242830, solid)
      addHighwayBus(373.8, ly, -66, 0x0077cc)
      addHighwayBus(373.8, ly, -51, 0x008866)
      addHighwayBus(373.8, ly, -36, 0x009944)
    } else {
      b.block(370.24, ly + 2.05, -52, 0.28, 4.1, 52.4, col, solid)
    }
    // West wall: B1 opens z in [-64, -48] to Yaechika; 1F opens to Sotobori Promenade; 2F has panoramic glass overlooking Tokyo Station!
    if (isB1) {
      b.block(303.76, ly + 2.05, -71, 0.28, 4.1, 14, col, solid)
      b.block(303.76, ly + 2.05, -37, 0.28, 4.1, 22, col, solid)
      // Open overhead Area A banner at x = 304.2
      b.block(304.2, ly + 3.45, -56, 0.22, 0.88, 6.2, 0x10243a, steel)
      atlas.addWall(304.06, ly + 3.45, -56, 5.4, 0.78, -Math.PI * 0.5, 0, 0, 1024, 240)
      atlas.addWall(304.34, ly + 3.45, -56, 5.4, 0.78, Math.PI * 0.5, 0, 0, 1024, 240)
    } else if (isB2) {
      b.block(313.76, ly + 2.05, -52, 0.28, 4.1, 52.4, col, solid)
    } else if (ly === 6) {
      b.block(313.86, ly + 2.0, -52, 0.08, 3.8, 51.6, 0x84aec0, glass)
      for (let gz = -76; gz <= -28; gz += 6) b.block(313.86, ly + 2.0, gz, 0.14, 3.9, 0.14, 0x3b444e, steel)
      // Iconic TOFROM YAESU exterior facade sign facing West toward Tokyo Station!
      b.block(313.5, 10.6, -52, 0.28, 2.2, 11.4, 0x10243a, steel)
      atlas.addWall(313.34, 10.6, -52, 10.6, 2.0, -Math.PI * 0.5, 0, 0, 1024, 240)
    }
  }
  // Exterior podium spandrel bands closing 1F->2F (y=4.05..6.05) & 2F->Skyscraper shaft (y=10.05..12.05) cleanly!
  for (const sy of [5.05, 11.05]) {
    b.block(313.86, sy, -52, 0.34, 2.0, 52.8, 0xd8dee6, solid)
    b.block(370.24, sy, -52, 0.34, 2.0, 52.8, 0xd8dee6, solid)
    b.block(342, sy, -78.24, 56.6, 2.0, 0.34, 0xd8dee6, solid)
    b.block(342, sy, -25.76, 56.6, 2.0, 0.34, 0xd8dee6, solid)
  }
  // 1F TOFROM Iconic Geometric Backlit Patchwork Relief Walls lining North & South walls (matching 1f_51f_tofrom_yaesu_10.jpg!)
  for (const px of [328, 344, 360]) {
    atlas.addWall(px, 2.0, -78.02, 11.5, 3.6, 0, 0, 260, 1024, 420)
    atlas.addWall(px, 2.0, -25.98, 11.5, 3.6, Math.PI, 0, 260, 1024, 420)
  }
  // B1 Area A Ticket Counter & Tourist Info Island + Blue Bus Departure Screen (strictly inside x:[344,364], z:[-74,-62])
  b.block(354, -4.2, -68, 19.6, 3.6, 11.6, 0xf2f4f6, solid)
  b.block(354, -2.6, -68, 19.7, 0.52, 11.7, 0x0b4a88, solid)
  atlas.addWall(354, -4.25, -62.12, 10.4, 3.1, 0, 0, 1660, 1024, 340)
  atlas.addWall(344.12, -4.15, -68, 6.8, 3.2, -Math.PI * 0.5, 0, 700, 1024, 520)
  // B2 Area A Dark Slate Numbered Piers (Gates 1, 3, 5) + Live Blue LCD Monitors!
  for (const [idx, pz] of [-67, -52, -37].entries()) {
    b.block(360, -10.1, pz, 3.84, 3.8, 3.84, 0x2d3238, solid)
    atlas.addWall(358.04, -10.0, pz, 2.1, 2.95, -Math.PI * 0.5, idx * 256, 1260, 256, 360)
    atlas.addWall(360, -9.85, pz + 1.96, 2.8, 1.42, 0, 0, 700, 1024, 520)
  }
  // 1F TOFROM Boutique Pavilion (strictly inside x:[340,358], z:[-44,-32], lit on BOTH North & West faces!)
  b.block(349, 1.9, -38, 17.6, 3.8, 11.6, 0x2a241e, solid)
  b.block(349, 3.55, -38, 17.7, 0.48, 11.7, 0x36a8e8, solid)
  atlas.addWall(349, 1.8, -43.88, 10.8, 3.1, Math.PI, 0, 260, 1024, 420)
  atlas.addWall(340.12, 1.8, -38, 9.2, 3.1, -Math.PI * 0.5, 0, 260, 1024, 420)

  // ===========================================================================
  // 2. TOKYO MIDTOWN YAESU (B2 Area B, B1, 1F Galleria, 2F Yaesu Public)
  // ===========================================================================
  const midtownLiftCut: Box2D = { x0: 319.3, x1: 322.7, z0: 38.5, z1: 41.5 }
  const midtownRamps = yaesuEastRamps.filter((r) => r.from.z > 0)

  addCeiling(-12, { x0: 314, z0: 28, x1: 370, z1: 80 }, [midtownLiftCut, ...midtownRamps.filter((r) => r.from.y === -12).map((r) => rampWellCut(r, 0.24, 0.72))], 0x262c34, 0xf2f8ff)
  addCeiling(-6, { x0: 304, z0: 28, x1: 370, z1: 80 }, [midtownLiftCut, ...midtownRamps.filter((r) => r.from.y === -6).map((r) => rampWellCut(r, 0.24, 0.72))], 0x42474e, 0xf6f8ff)
  addCeiling(0, { x0: 314, z0: 28, x1: 370, z1: 80 }, [midtownLiftCut, ...midtownRamps.filter((r) => r.from.y === 0).map((r) => rampWellCut(r, 0.24, 0.72))], 0xe2dcd0, 0xfff3dc)
  addCeiling(6, { x0: 314, z0: 28, x1: 370, z1: 80 }, [], 0x2d3238, 0xffeec8) // Industrial loft ceiling in 2F Yaesu Public!

  for (const ly of [-12, -6, 0, 6]) {
    const isB1 = ly === -6
    const isB2 = ly === -12
    const xMin = isB1 ? 304 : 314
    const col = isB2 ? 0x353b42 : isB1 ? 0xdedcd6 : 0xe4dfd4
    b.block((xMin + 370) * 0.5, ly + 2.05, 27.76, 370 - xMin + 0.4, 4.1, 0.28, col, solid)
    // On B1 open full x:[314,370] straight south into Kyobashi Ginza Line G10 B1!
    if (isB1) {
      b.block(308.76, ly + 2.05, 80.24, 10.0, 4.1, 0.28, col, solid)
    } else {
      b.block((xMin + 370) * 0.5, ly + 2.05, 80.24, 370 - xMin + 0.4, 4.1, 0.28, col, solid)
    }
    if (isB2) {
      b.block(370.18, ly + 1.85, 54, 0.08, 3.6, 51.6, 0x8db6c6, glass)
      for (let gz = 32; gz <= 76; gz += 4.4) {
        b.block(370.18, ly + 1.85, gz, 0.16, 3.7, 0.14, 0x4b535c, steel)
      }
      b.block(378.5, ly + 2.05, 54, 0.4, 4.6, 54, 0x1c2026, solid)
      b.block(374.2, ly + 2.05, 27.76, 8.6, 4.6, 0.36, 0x1c2026, solid)
      b.block(374.2, ly + 2.05, 80.24, 8.6, 4.6, 0.36, 0x1c2026, solid)
      b.block(374.2, ly - 0.1, 54, 8.6, 0.2, 54, 0x262a30, solid)
      b.block(374.2, ly + 4.15, 54, 8.6, 0.2, 54, 0x242830, solid)
      addHighwayBus(373.8, ly, 37, 0x0072bc)
      addHighwayBus(373.8, ly, 52, 0xe85d22)
      addHighwayBus(373.8, ly, 67, 0x00805a)
    } else {
      b.block(370.24, ly + 2.05, 54, 0.28, 4.1, 52.4, col, solid)
    }
    if (isB1) {
      b.block(303.76, ly + 2.05, 38, 0.28, 4.1, 20, col, solid)
      b.block(303.76, ly + 2.05, 72, 0.28, 4.1, 16, col, solid)
      b.block(304.2, ly + 3.45, 56, 0.22, 0.88, 6.2, 0x102624, steel)
      atlas.addWall(304.06, ly + 3.45, 56, 5.4, 0.78, -Math.PI * 0.5, 1024, 0, 1024, 240)
      atlas.addWall(304.34, ly + 3.45, 56, 5.4, 0.78, Math.PI * 0.5, 1024, 0, 1024, 240)
    } else if (isB2) {
      b.block(313.76, ly + 2.05, 54, 0.28, 4.1, 52.4, col, solid)
    } else if (ly === 6) {
      b.block(313.86, ly + 2.0, 54, 0.08, 3.8, 51.6, 0x84aec0, glass)
      for (let gz = 30; gz <= 78; gz += 6) b.block(313.86, ly + 2.0, gz, 0.14, 3.9, 0.14, 0x3b444e, steel)
      b.block(313.5, 10.6, 54, 0.28, 2.2, 11.4, 0x102624, steel)
      atlas.addWall(313.34, 10.6, 54, 10.6, 2.0, -Math.PI * 0.5, 1024, 0, 1024, 240)
    }
  }
  // Exterior podium spandrel bands closing 1F->2F (y=4.05..6.05) & 2F->Skyscraper shaft (y=10.05..12.05) cleanly!
  for (const sy of [5.05, 11.05]) {
    b.block(313.86, sy, 54, 0.34, 2.0, 52.8, 0xded8ce, solid)
    b.block(370.24, sy, 54, 0.34, 2.0, 52.8, 0xded8ce, solid)
    b.block(342, sy, 27.76, 56.6, 2.0, 0.34, 0xded8ce, solid)
    b.block(342, sy, 80.24, 56.6, 2.0, 0.34, 0xded8ce, solid)
  }
  // B1 Area B Ticket Desk + Bus Departure Monitor (strictly inside x:[344,364], z:[64,76])
  b.block(354, -4.2, 70, 19.6, 3.6, 11.6, 0xf2f4f6, solid)
  b.block(354, -2.6, 70, 19.7, 0.52, 11.7, 0x00806e, solid)
  atlas.addWall(354, -4.25, 64.12, 10.4, 3.1, Math.PI, 0, 1660, 1024, 340)
  atlas.addWall(344.12, -4.15, 70, 6.8, 3.2, -Math.PI * 0.5, 0, 700, 1024, 520)
  // B2 Area B Dark Slate Numbered Piers (Gates 11, 13, 15, matching b1_b2_bt_tokyo_yaesu_06.jpg!)
  for (const [idx, pz] of [37, 52, 67].entries()) {
    b.block(360, -10.1, pz, 3.84, 3.8, 3.84, 0x2d3238, solid)
    atlas.addWall(358.04, -10.0, pz, 2.1, 2.95, -Math.PI * 0.5, (idx + 3) * 256, 1260, 256, 360)
    atlas.addWall(360, -9.85, pz - 1.96, 2.8, 1.42, Math.PI, 0, 700, 1024, 520)
  }
  // 1F Midtown Galleria Pavilion (strictly inside x:[340,358], z:[34,46], lit on BOTH South & West faces!)
  b.block(349, 1.9, 40, 17.6, 3.8, 11.6, 0x2a241e, solid)
  b.block(349, 3.55, 40, 17.7, 0.48, 11.7, 0x00a28a, solid)
  atlas.addWall(349, 1.8, 45.88, 10.8, 3.1, 0, 1024, 0, 1024, 240)
  atlas.addWall(340.12, 1.8, 40, 9.2, 2.2, -Math.PI * 0.5, 1024, 0, 1024, 240)

  // Iconic 2F Yaesu Public (`ヤエスパブリック`) Glowing White Lightbox Cluster Hub (strictly inside YAESU_PUBLIC_HUB!)
  {
    const h = YAESU_PUBLIC_HUB
    const hx = (h.x0 + h.x1) * 0.5
    const hz = (h.z0 + h.z1) * 0.5
    b.block(hx, 6.45, hz, 6.4, 0.9, 6.4, 0x7a6a58, solid)
    b.block(hx, 8.15, hz, 5.6, 2.5, 5.6, 0x202428, steel)
    // Glowing white Japanese lightbox clusters on all 4 faces!
    atlas.addWall(hx - 2.84, 8.15, hz, 5.4, 2.25, -Math.PI * 0.5, 1024, 260, 1024, 420)
    atlas.addWall(hx + 2.84, 8.15, hz, 5.4, 2.25, Math.PI * 0.5, 1024, 260, 1024, 420)
    atlas.addWall(hx, 8.15, hz - 2.84, 5.4, 2.25, Math.PI, 1024, 260, 1024, 420)
    atlas.addWall(hx, 8.15, hz + 2.84, 5.4, 2.25, 0, 1024, 260, 1024, 420)
  }

  // ===========================================================================
  // 3. YAESU CORE 2026-12 CONSTRUCTION NOTICE BOARD & SOTOBORI SIGNAL POLES
  // ===========================================================================
  // Official 2026-12 architectural notice board mounted on YAESU CORE white hoarding (strictly x > 314.0, facing -X!)
  b.block(314.32, 2.35, 114, 0.24, 4.7, 28, 0xe8eaee, solid)
  b.block(314.16, 2.3, 114, 0.14, 3.05, 6.1, 0x183862, steel)
  atlas.addWall(314.07, 2.3, 114, 5.8, 2.9, -Math.PI * 0.5, 1024, 700, 1024, 520)

  // Pedestrian crossing signal masts flanking the 3 Sotobori-dori crosswalks (strictly outside walkable!)
  for (const cz of [-62.6, -45.4, -10.6, 10.6, 45.4, 62.6]) {
    for (const sx of [214.4, 295.6]) {
      b.pipe(sx, 0, cz, sx, 4.8, cz, 0.14, 0x3a424c, steel)
      b.block(sx, 4.5, cz, 0.42, 0.85, 0.28, 0x222830, steel)
      b.dot(sx, 4.3, cz, 0.24, 0.24, 0.32, 0x4ef598, glow)
    }
  }

  // Interactive Waiting & Lounge Benches (strictly inside yaesuEastFixtures!)
  for (const bench of yaesuEastBenches) {
    const isBus = bench.y < 0
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.62, isBus ? 0x3e444c : 0xa87c52, isBus ? steel : solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, isBus ? steelGray : 0x3a4048, steel, bench.yaw)
    if (!isBus) b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildYaesuEastTexture()
  root.add(atlas.build(tex, 'Tokyo East Yaesu Redevelopment Atlas'))

  return (pos: Pos) => {
    // Visible from B2 up to 6F; cull when deep underground in Sobu/Keiyo B4-B5
    root.visible = pos.y > -16.5
  }
}
