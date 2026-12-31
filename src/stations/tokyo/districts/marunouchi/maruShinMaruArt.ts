import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import {
  MARU_BLDG_BOUNDS,
  MARU_CUBE_PEDESTAL,
  SHIN_MARU_BOUNDS,
  SHIN_MARU_TERRACE_PLANTERS,
  maruShinMaruBenches,
  maruShinMaruObstacles,
  maruShinMaruRamps,
} from './maruShinMaruLayout.ts'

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

class MaruAtlas {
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

function buildMaruTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#1d1c1b'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 1024, 240] Shin-Marunouchi Building Header
    {
      c.fillStyle = '#1d222a'
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#d4b06a'
      c.fillRect(0, 0, 1024, 14)
      c.fillRect(0, 226, 1024, 14)
      label(c, '新丸の内ビルディング  ·  SHIN-MARUNOUCHI BLDG', 512, 92, 46, '#ffffff', 850, 'center', 940)
      label(c, 'B1F GOURMET  ·  1F ATRIUM  ·  7F MARUNOUCHI HOUSE TERRACE', 512, 168, 28, '#e8d09e', 650, 'center', 940)
    }

    // 2. [1024, 0, 1024, 240] Marunouchi Building (Marubiru) Header
    {
      const x = 1024
      c.fillStyle = '#241e18'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#d8b674'
      c.fillRect(x, 0, 1024, 14)
      c.fillRect(x, 226, 1024, 14)
      label(c, '丸の内ビルディング  ·  MARUNOUCHI BUILDING', x + 512, 92, 48, '#fffcf5', 850, 'center', 940)
      label(c, 'B1F MARUCHIKA  ·  1F MARU CUBE  ·  5F OBSERVATORY TERRACE', x + 512, 168, 28, '#ead4a4', 650, 'center', 940)
    }

    // 3. [0, 260, 1024, 420] Tokyo Metro Otemachi 5-Line Hub Gate Portal Graphic (M18 / T09 / C11 / Z08 / I09!)
    {
      const y = 260
      c.fillStyle = '#f2f4f7'
      c.fillRect(0, y, 1024, 420)
      c.fillStyle = '#18222e'
      c.fillRect(0, y, 1024, 108)
      label(c, '大手町駅  OTEMACHI STATION  ·  5路線乗換枢纽', 512, y + 54, 42, '#ffffff', 850, 'center', 940)
      const lines: readonly [string, string, string][] = [
        ['M18', '#f62e36', '丸ノ内線'],
        ['T09', '#009bbf', '東西線'],
        ['C11', '#00bb85', '千代田線'],
        ['Z08', '#8f76d6', '半蔵門線'],
        ['I09', '#0079c2', '都営三田線'],
      ]
      lines.forEach(([code, col, jp], idx) => {
        const cx = 112 + idx * 200
        c.strokeStyle = col
        c.lineWidth = 14
        c.beginPath()
        c.arc(cx, y + 236, 56, 0, Math.PI * 2)
        c.stroke()
        label(c, code, cx, y + 240, 34, '#182028', 900, 'center')
        label(c, jp, cx, y + 344, 26, '#28323e', 750, 'center')
      })
    }

    // 4. [1024, 260, 1024, 420] Tokyo Metro Nijubashimae <Marunouchi> Station (C10 Chiyoda Line) Gate Portal
    {
      const x = 1024
      const y = 260
      c.fillStyle = '#f2f5f4'
      c.fillRect(x, y, 1024, 420)
      c.fillStyle = '#00bb85'
      c.fillRect(x, y, 1024, 24)
      c.fillRect(x, y + 396, 1024, 24)
      c.strokeStyle = '#00bb85'
      c.lineWidth = 20
      c.beginPath()
      c.arc(x + 150, y + 210, 82, 0, Math.PI * 2)
      c.stroke()
      label(c, 'C', x + 150, y + 178, 56, '#182028', 900, 'center')
      label(c, '10', x + 150, y + 246, 56, '#182028', 900, 'center')
      label(c, '東京メトロ 千代田線  二重橋前〈丸の内〉駅', x + 280, y + 152, 42, '#141c24', 850, 'left', 700)
      label(c, 'NIJUBASHIMAE <MARUNOUCHI>  ·  代々木上原 / 綾瀬方面', x + 282, y + 236, 28, '#007a56', 750, 'left', 700)
      label(c, 'B1F 改札口・丸の内ビルディング地下直結', x + 282, y + 314, 28, '#44505c', 650, 'left', 700)
    }

    // 5. [0, 720, 1024, 380] Shin-Marunouchi 1F Terracotta Lifestyle Boutique (ACTUS / Marunouchi)
    {
      const y = 720
      c.fillStyle = '#efe6d8'
      c.fillRect(0, y, 1024, 380)
      c.fillStyle = '#c8926a'
      c.fillRect(36, y + 36, 420, 308)
      c.fillStyle = '#ffffff'
      c.fillRect(496, y + 36, 492, 308)
      label(c, 'ACTUS', 246, y + 168, 66, '#261e18', 850, 'center')
      label(c, 'MARUNOUCHI DESIGN', 246, y + 242, 26, '#fff8ee', 700, 'center')
      label(c, 'SHIN-MARUNOUCHI', 742, y + 144, 46, '#2a221c', 800, 'center', 440)
      label(c, 'SELECT SHOPS & CAFÉ', 742, y + 224, 32, '#8b5e3c', 700, 'center', 440)
    }

    // 6. [1024, 720, 1024, 380] 7F Marunouchi House Dining Bar & Sculptural Gallery (matching 7f_shinmaru_official_03.webp!)
    {
      const x = 1024
      const y = 720
      c.fillStyle = '#242220'
      c.fillRect(x, y, 1024, 380)
      // Warm glowing café bar on left + crisp white gallery display niche on right
      c.fillStyle = '#fff3d6'
      c.fillRect(x + 36, y + 40, 440, 300)
      c.fillStyle = '#d48e32'
      c.beginPath()
      c.arc(x + 256, y + 146, 68, 0, Math.PI * 2)
      c.fill()
      label(c, 'MARUNOUCHI', x + 256, y + 134, 22, '#ffffff', 800, 'center')
      label(c, 'HOUSE 7F', x + 256, y + 166, 26, '#ffffff', 900, 'center')
      label(c, 'BAR · BISTRO · TERRACE', x + 256, y + 278, 28, '#4a3018', 750, 'center')
      // Crisp white sculptural art niche echoing the iconic 7F rabbit alcove!
      c.fillStyle = '#f8f9fa'
      c.fillRect(x + 520, y + 40, 468, 300)
      c.fillStyle = '#d4dae0'
      c.beginPath()
      c.arc(x + 754, y + 222, 86, Math.PI, 0)
      c.fill()
      label(c, '7F GALLERY & LOUNGE', x + 754, y + 306, 24, '#242a32', 750, 'center')
    }

    // 7. [0, 1140, 1024, 260] 7F Shin-Marunouchi Terrace Observatory Plaque
    {
      const y = 1140
      c.fillStyle = '#1b2028'
      c.fillRect(0, y, 1024, 260)
      c.fillStyle = '#d4b06a'
      c.fillRect(0, y, 1024, 14)
      c.fillRect(0, y + 246, 1024, 14)
      label(c, '丸の内ハウス 7F 展望テラス  ·  TOKYO STATION VIEW', 512, y + 96, 44, '#fffaf0', 850, 'center', 940)
      label(c, 'SHIN-MARUNOUCHI 7F TERRACE  ·  335m RED-BRICK STATION PANORAMA', 512, y + 178, 28, '#e6d2a4', 650, 'center', 940)
    }

    // 8. [1024, 1140, 1024, 260] 5F Marunouchi Building Terrace Observatory Plaque
    {
      const x = 1024
      const y = 1140
      c.fillStyle = '#221c18'
      c.fillRect(x, y, 1024, 260)
      c.fillStyle = '#d8b674'
      c.fillRect(x, y, 1024, 14)
      c.fillRect(x, y + 246, 1024, 14)
      label(c, '丸ビル 5F 展望テラス  ·  MARUNOUCHI BLDG TERRACE', x + 512, y + 96, 44, '#fffaf0', 850, 'center', 940)
      label(c, 'PANORAMIC VIEW OF TOKYO STATION SOUTH DOME & GYOKO-DORI', x + 512, y + 178, 28, '#e6d4ad', 650, 'center', 940)
    }
  })
}

export function maruShinMaruArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Marunouchi & Shin-Marunouchi Buildings (B1-7F)'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new MaruAtlas(2048, 2048)

  const sm = SHIN_MARU_BOUNDS
  const mb = MARU_BLDG_BOUNDS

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
        b.block((s.x0 + s.x1) * 0.5, y + 3.86, lz, s.x1 - s.x0, 0.08, 0.42, 0x3b3834, steel)
        b.block((s.x0 + s.x1) * 0.5, y + 3.8, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, ledCol, glow)
      }
    }
  }

  // ===========================================================================
  // 1. SHIN-MARUNOUCHI BUILDING (B1 + Otemachi Link, 1F Atrium, 7F Marunouchi House Terrace y=26!)
  // ===========================================================================
  const smLiftCut: Box2D = { x0: -187.7, x1: -184.3, z0: -63.5, z1: -60.5 }
  const smB1Ramps = maruShinMaruRamps.filter((r) => r.from.z < 0).map((r) => rampWellCut(r, 0.24, 0.72))

  // B1 Ceilings (Shin-Maru B1 + B1 link from Gyoko North Wing + Otemachi 5-Line B1 Passage)
  addCeiling(-6, { x0: sm.x0, z0: sm.z0, x1: sm.x1, z1: sm.z1 }, [smLiftCut, ...smB1Ramps], 0xe8e2d8, 0xfff2d8)
  addCeiling(-6, { x0: -142, z0: -80, x1: -108, z1: -56 }, [], 0xe8e2d8, 0xfff2d8)
  addCeiling(-6, { x0: -178, z0: -130, x1: -158, z1: -88 }, [], 0xe6e8ec, 0xf2f8ff)

  // B1 Perimeter walls for Shin-Maru & Otemachi Passage (opening south at z=-56 x:[-132,-108] & north at z=-130 x:[-178,-158]!)
  b.block(-194.24, -4.0, -62, 0.28, 4.1, 52.4, 0xded8ce, solid)
  b.block(-186, -4.0, -88.24, 16.4, 4.1, 0.28, 0xded8ce, solid)
  b.block(-150, -4.0, -88.24, 16.4, 4.1, 0.28, 0xded8ce, solid)
  b.block(-168, -4.0, -35.76, 52.4, 4.1, 0.28, 0xded8ce, solid)
  b.block(-141.76, -4.0, -46, 0.28, 4.1, 20.4, 0xded8ce, solid)
  b.block(-141.76, -4.0, -84, 0.28, 4.1, 8.4, 0xded8ce, solid)
  b.block(-125, -4.0, -80.24, 34.4, 4.1, 0.28, 0xded8ce, solid)
  b.block(-107.76, -4.0, -68, 0.28, 4.1, 24.4, 0xded8ce, solid)
  b.block(-137, -4.0, -55.76, 10.4, 4.1, 0.28, 0xded8ce, solid)
  // Otemachi B1 Passage East & West walls + Iconic 5-Line Hub Wall Display (recessed cleanly at x = -178.18!)
  b.block(-178.24, -4.0, -109, 0.28, 4.1, 42.4, 0xdfe4ea, solid)
  b.block(-157.76, -4.0, -109, 0.28, 4.1, 42.4, 0xdfe4ea, solid)
  atlas.addWall(-178.04, -3.95, -109, 9.2, 3.6, Math.PI * 0.5, 0, 260, 1024, 420)
  // Open overhead Shin-Maru B1 entry banner at z = -56.2 (clear headroom > 3.0 m)
  b.block(-120, -2.55, -56.2, 6.2, 0.88, 0.22, 0x1d222a, steel)
  atlas.addWall(-120, -2.55, -56.06, 5.4, 0.78, 0, 0, 0, 1024, 240)
  atlas.addWall(-120, -2.55, -56.34, 5.4, 0.78, Math.PI, 0, 0, 1024, 240)

  // Shin-Maru 1F Atrium Ceiling (y = 4.04 m) + Classic Michael Hopkins Limestone Podium Exterior (y = 0..26 m!)
  addCeiling(0, { x0: sm.x0, z0: sm.z0, x1: sm.x1, z1: sm.z1 }, [smLiftCut], 0xece4d6, 0xfff0d4)
  // North & South sculpted Michael Hopkins limestone facades with illuminated architectural windows (y = 0..26 m)
  const smStone = 0xd4c9b8
  for (const [fz, outDir] of [
    [sm.z0 - 0.28, -1],
    [sm.z1 + 0.28, 1],
  ] as const) {
    b.block(-168, 13.0, fz, 52.6, 26.0, 0.52, smStone, solid)
    for (const fy of [6.0, 11.0, 16.0, 21.0, 25.5]) {
      b.block(-168, fy, fz + outDir * 0.3, 52.8, 0.65, 0.14, 0xe4dccd, solid)
    }
    for (let wx = -190; wx <= -146; wx += 7.2) {
      for (const wy of [2.5, 8.5, 13.5, 18.5, 23.2]) {
        b.block(wx, wy, fz + outDir * 0.29, 4.4, 3.0, 0.08, wy < 5 ? 0xffe4b4 : 0xf4dca8, glow)
        b.block(wx, wy, fz + outDir * 0.34, 4.6, 3.1, 0.04, 0x6c8ca4, glass)
      }
    }
  }
  // East & West elevated podium facades above 1F entry portals (y = 5.0..26.0 m -> clear of 1F portals!)
  for (const fx of [sm.x1 + 0.28, sm.x0 - 0.28]) {
    b.block(fx, 15.5, -62, 0.52, 21.0, 52.6, smStone, solid)
    b.block(fx + (fx > -168 ? 0.28 : -0.28), 15.5, -62, 0.08, 18.6, 48.0, 0x6c8ca4, glass)
    for (const fy of [6.0, 11.0, 16.0, 21.0, 25.5]) {
      b.block(fx + (fx > -168 ? 0.34 : -0.34), fy, -62, 0.16, 0.72, 52.6, 0xe2dacb, solid)
    }
  }
  // Shin-Marunouchi 1F East & West Portal Frieze Signs (y = 5.4 m, facing East toward Station & West toward Nakadori!)
  b.block(sm.x1 + 0.62, 5.4, -62, 0.22, 1.72, 8.6, 0x1d222a, steel)
  atlas.addWall(sm.x1 + 0.75, 5.4, -62, 8.0, 1.56, Math.PI * 0.5, 0, 0, 1024, 240)
  b.block(sm.x0 - 0.62, 5.4, -62, 0.22, 1.72, 8.6, 0x1d222a, steel)
  atlas.addWall(sm.x0 - 0.75, 5.4, -62, 8.0, 1.56, -Math.PI * 0.5, 0, 0, 1024, 240)

  // Shin-Maru 7F Marunouchi House Indoor Lounge (west half x: [-194, -158], y = 26..30.5 m) + OPEN-AIR East Terrace (x: [-158, -142])!
  addCeiling(26, { x0: sm.x0, z0: sm.z0, x1: -158, z1: sm.z1 }, [], 0x2a2420, 0xffe4b0)
  b.block(sm.x0 - 0.28, 28.25, -62, 0.52, 4.5, 52.6, 0x2e2a26, solid)
  b.block(-176, 28.25, sm.z0 - 0.28, 36.6, 4.5, 0.52, 0x2e2a26, solid)
  b.block(-176, 28.25, sm.z1 + 0.28, 36.6, 4.5, 0.52, 0x2e2a26, solid)
  // Frameless panoramic glass overlook balustrade around East/North/South edges of 7F Terrace (y = 26 m!)
  const addTerraceRail = (ty: number, xA: number, zA: number, xB: number, zB: number) => {
    const len = Math.hypot(xB - xA, zB - zA)
    const alongZ = Math.abs(zB - zA) > Math.abs(xB - xA)
    const rx = (xA + xB) * 0.5
    const rz = (zA + zB) * 0.5
    b.block(rx, ty + 0.14, rz, alongZ ? 0.24 : len, 0.28, alongZ ? len : 0.24, 0xd8d0c2, solid)
    b.block(rx, ty + 0.72, rz, alongZ ? 0.05 : len - 0.1, 1.04, alongZ ? len - 0.1 : 0.05, 0x8fb8c8, glass)
    b.block(rx, ty + 1.24, rz, alongZ ? 0.11 : len, 0.075, alongZ ? len : 0.11, steelGray, steel)
    const n = Math.max(2, Math.round(len / 4.5))
    for (let i = 0; i <= n; i++) {
      const f = i / n
      b.block(xA + (xB - xA) * f, ty + 0.72, zA + (zB - zA) * f, 0.07, 1.06, 0.07, 0x2c3036, steel)
    }
  }
  addTerraceRail(26, sm.x1 + 0.12, sm.z0, sm.x1 + 0.12, sm.z1)
  addTerraceRail(26, -158, sm.z0 - 0.12, sm.x1, sm.z0 - 0.12)
  addTerraceRail(26, -158, sm.z1 + 0.12, sm.x1, sm.z1 + 0.12)
  // 7F Terrace header plaque facing East terrace visitors
  b.block(-158.1, 29.55, -62, 0.24, 1.35, 6.2, 0x1b2028, steel)
  atlas.addWall(-157.95, 29.55, -62, 5.8, 1.22, Math.PI * 0.5, 0, 1140, 1024, 260)

  // ===========================================================================
  // 2. MARUNOUCHI BUILDING (B1 Maruchika + C10 Portal, 1F Maru Cube 5-Story Atrium, 5F Terrace y=22!)
  // ===========================================================================
  const mbLiftCut: Box2D = { x0: -187.7, x1: -184.3, z0: 60.5, z1: 63.5 }
  const mbB1Ramps = maruShinMaruRamps.filter((r) => r.from.z > 0).map((r) => rampWellCut(r, 0.24, 0.72))

  // B1 Ceilings (Maruchika B1 + B1 link from Gyoko South Wing)
  addCeiling(-6, { x0: mb.x0, z0: mb.z0, x1: mb.x1, z1: mb.z1 }, [mbLiftCut, ...mbB1Ramps], 0xe8e2d8, 0xfff2d8)
  addCeiling(-6, { x0: -142, z0: 56, x1: -108, z1: 80 }, [], 0xe8e2d8, 0xfff2d8)
  // B1 Perimeter walls (opening north at z=56 x:[-132,-108] into Gyoko South & south at z=88 x:[-188,-158] into Nijubashimae C10!)
  b.block(-194.24, -4.0, 62, 0.28, 4.1, 52.4, 0xded8ce, solid)
  b.block(-168, -4.0, 35.76, 52.4, 4.1, 0.28, 0xded8ce, solid)
  b.block(-191.24, -4.0, 88.24, 6.0, 4.1, 0.28, 0xded8ce, solid)
  b.block(-149.76, -4.0, 88.24, 16.0, 4.1, 0.28, 0xded8ce, solid)
  b.block(-141.76, -4.0, 46, 0.28, 4.1, 20.4, 0xded8ce, solid)
  b.block(-141.76, -4.0, 84, 0.28, 4.1, 8.4, 0xded8ce, solid)
  b.block(-125, -4.0, 80.24, 34.4, 4.1, 0.28, 0xded8ce, solid)
  b.block(-107.76, -4.0, 68, 0.28, 4.1, 24.4, 0xded8ce, solid)
  b.block(-137, -4.0, 55.76, 10.4, 4.1, 0.28, 0xded8ce, solid)
  // Tokyo Metro Chiyoda Line Nijubashimae (C10) Gateway Graphic on West B1 Wall (x = -194.04)
  atlas.addWall(-194.04, -3.95, 62, 9.2, 3.6, Math.PI * 0.5, 1024, 260, 1024, 420)
  // Open overhead Maru Bldg B1 entry banner at z = 56.2
  b.block(-120, -2.55, 56.2, 6.2, 0.88, 0.22, 0x241e18, steel)
  atlas.addWall(-120, -2.55, 56.06, 5.4, 0.78, Math.PI, 1024, 0, 1024, 240)
  atlas.addWall(-120, -2.55, 56.34, 5.4, 0.78, 0, 1024, 0, 1024, 240)

  // Maru Bldg 1F Iconic 5-Story "Maru Cube" Atrium! (open central void x:[-180,-156], z:[48,76] rising to skylight y=21.4!)
  const cubeVoid: Box2D = { x0: -180, z0: 48, x1: -156, z1: 76 }
  for (const t of subtractBoxes({ x0: mb.x0, z0: mb.z0, x1: mb.x1, z1: mb.z1 }, [cubeVoid, mbLiftCut])) {
    b.block((t.x0 + t.x1) * 0.5, 4.94, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xeae2d4, solid)
  }
  // Decorative 2F/3F/4F upper cubic atrium gallery rings framing Maru Cube
  for (const ly of [9, 13.5, 18]) {
    for (const ex of [-180, -156]) {
      b.block(ex, ly, 62, 0.18, 0.9, 28, 0xd4c8b4, solid)
      b.block(ex, ly + 0.5, 62, 0.08, 0.05, 27.6, 0xffe6b2, glow)
    }
    for (const ez of [48, 76]) {
      b.block(-168, ly, ez, 24, 0.9, 0.18, 0xd4c8b4, solid)
      b.block(-168, ly + 0.5, ez, 23.6, 0.05, 0.08, 0xffe6b2, glow)
    }
  }
  // Maru Cube Steel Skylight Truss Grid + Luminous Sky Panel above it (y = 21.3 / 21.6)
  for (let gx = -180; gx <= -156; gx += 4.8) b.block(gx, 21.25, 62, 0.24, 0.34, 28, 0x3b4048, steel)
  for (let gz = 48; gz <= 76; gz += 5.6) b.block(-168, 21.25, gz, 24, 0.34, 0.24, 0x3b4048, steel)
  b.block(-168, 21.58, 62, 23.6, 0.06, 27.6, 0xf8f6ff, glow)

  // Maru Cube Central Champagne-Gold Winter Illumination Tree Sculpture (strictly inside MARU_CUBE_PEDESTAL!)
  {
    const p = MARU_CUBE_PEDESTAL
    const px = (p.x0 + p.x1) * 0.5
    const pz = (p.z0 + p.z1) * 0.5
    b.block(px, 0.45, pz, 5.6, 0.9, 5.6, 0xeae4d8, solid)
    b.block(px, 0.93, pz, 5.7, 0.06, 5.7, 0xd4b06a, solid)
    // Tiered glowing champagne-gold winter tree rising 8 m into the 5-story Maru Cube atrium!
    b.pipe(px, 0.95, pz, px, 9.2, pz, 0.34, 0x9a7a42, steel)
    for (const [ty, rad, col] of [
      [2.6, 2.3, 0x2a5434],
      [4.4, 1.9, 0x32623c],
      [6.1, 1.45, 0x3a6e44],
      [7.6, 0.95, 0x427a4c],
    ] as const) {
      b.dot(px, ty, pz, rad * 2, 1.5, rad * 2, col, solid, true)
      b.block(px, ty - 0.1, pz, rad * 1.9, 0.08, rad * 1.9, 0xffe49e, glow)
    }
    b.dot(px, 9.45, pz, 0.95, 0.95, 0.95, 0xffea9a, glow)
  }

  // Maru Bldg Historic Warm Limestone Exterior Podium with illuminated arched & classical window bays (y = 0..22 m!)
  const mbStone = 0xe2dacd
  for (const [fz, outDir] of [
    [mb.z0 - 0.28, -1],
    [mb.z1 + 0.28, 1],
  ] as const) {
    b.block(-168, 11.0, fz, 52.6, 22.0, 0.52, mbStone, solid)
    for (const fy of [5.8, 10.6, 15.4, 21.4]) {
      b.block(-168, fy, fz + outDir * 0.3, 52.8, 0.65, 0.14, 0xf0eadf, solid)
    }
    for (let wx = -190; wx <= -146; wx += 7.2) {
      for (const wy of [2.5, 8.2, 13.0, 18.2]) {
        b.block(wx, wy, fz + outDir * 0.29, 4.4, 2.9, 0.08, wy < 5 ? 0xffe6b8 : 0xf4dca8, glow)
        b.block(wx, wy, fz + outDir * 0.34, 4.6, 3.0, 0.04, 0x7aa0b4, glass)
      }
    }
  }
  for (const fx of [mb.x1 + 0.28, mb.x0 - 0.28]) {
    b.block(fx, 13.5, 62, 0.52, 17.0, 52.6, mbStone, solid)
    b.block(fx + (fx > -168 ? 0.28 : -0.28), 13.5, 62, 0.08, 15.0, 48.0, 0x7aa0b4, glass)
    for (const fy of [5.8, 10.6, 15.4, 21.4]) {
      b.block(fx + (fx > -168 ? 0.34 : -0.34), fy, 62, 0.16, 0.68, 52.6, 0xefe9dd, solid)
    }
  }
  b.block(mb.x1 + 0.62, 5.4, 62, 0.22, 1.72, 8.6, 0x241e18, steel)
  atlas.addWall(mb.x1 + 0.75, 5.4, 62, 8.0, 1.56, Math.PI * 0.5, 1024, 0, 1024, 240)
  b.block(mb.x0 - 0.62, 5.4, 62, 0.22, 1.72, 8.6, 0x241e18, steel)
  atlas.addWall(mb.x0 - 0.75, 5.4, 62, 8.0, 1.56, -Math.PI * 0.5, 1024, 0, 1024, 240)

  // Maru Bldg 5F Lounge (west half x:[-194,-158], y=22..26.5 m) + OPEN-AIR East Terrace (x:[-158,-142])!
  addCeiling(22, { x0: mb.x0, z0: mb.z0, x1: -158, z1: mb.z1 }, [], 0x2d2824, 0xffe6b4)
  b.block(mb.x0 - 0.28, 24.25, 62, 0.52, 4.5, 52.6, 0x322d28, solid)
  b.block(-176, 24.25, mb.z0 - 0.28, 36.6, 4.5, 0.52, 0x322d28, solid)
  b.block(-176, 24.25, mb.z1 + 0.28, 36.6, 4.5, 0.52, 0x322d28, solid)
  addTerraceRail(22, mb.x1 + 0.12, mb.z0, mb.x1 + 0.12, mb.z1)
  addTerraceRail(22, -158, mb.z0 - 0.12, mb.x1, mb.z0 - 0.12)
  addTerraceRail(22, -158, mb.z1 + 0.12, mb.x1, mb.z1 + 0.12)
  b.block(-158.1, 25.55, 62, 0.24, 1.35, 6.2, 0x221c18, steel)
  atlas.addWall(-157.95, 25.55, 62, 5.8, 1.22, Math.PI * 0.5, 1024, 1140, 1024, 260)

  // ===========================================================================
  // 3. B1 / 1F / 5F / 7F BOUTIQUE & DINING BLOCKS, PLANTERS & INTERACTIVE BENCHES
  // ===========================================================================
  for (const blk of maruShinMaruObstacles) {
    const bx = (blk.x0 + blk.x1) * 0.5
    const bz = (blk.z0 + blk.z1) * 0.5
    const bw = blk.x1 - blk.x0
    const bd = blk.z1 - blk.z0
    const bh = blk.height ?? 3.7
    const isHouse = blk.y >= 22
    b.block(bx, blk.y + bh * 0.5, bz, bw - 0.08, bh, bd - 0.08, isHouse ? 0x24201c : 0x3a2e26, solid)
    b.block(bx, blk.y + bh - 0.28, bz, bw - 0.04, 0.46, bd - 0.04, 0xd4b06a, solid)
    const [px, py] = isHouse ? [1024, 720] : [0, 720]
    for (const s of [-1, 1]) {
      atlas.addWall(bx, blk.y + 1.65, bz + s * (bd * 0.5 - 0.01), Math.min(bw - 1.0, 9.6), 2.35, s > 0 ? 0 : Math.PI, px, py, 1024, 380)
    }
    atlas.addWall(blk.x1 - 0.01, blk.y + 1.65, bz, Math.min(bd - 1.0, 7.6), 2.35, Math.PI * 0.5, px, py, 1024, 380)
  }

  for (const pl of SHIN_MARU_TERRACE_PLANTERS) {
    const lx = (pl.x0 + pl.x1) * 0.5
    const lz = (pl.z0 + pl.z1) * 0.5
    const lw = pl.x1 - pl.x0
    const ld = pl.z1 - pl.z0
    b.block(lx, pl.y + 0.24, lz, lw - 0.06, 0.48, ld - 0.06, 0x3b3632, steel)
    b.block(lx, pl.y + 0.50, lz, lw - 0.45, 0.08, ld - 0.45, 0x3b6634, solid)
    for (const dz of [-3.0, 3.0]) {
      b.pipe(lx, pl.y + 0.5, lz + dz, lx, pl.y + 2.6, lz + dz, 0.14, 0x4b3b2d, solid)
      b.dot(lx, pl.y + 3.2, lz + dz, 2.2, 1.8, 2.2, 0x4d7a3c, solid, true)
      b.dot(lx, pl.y + 0.56, lz + dz, 0.24, 0.08, 0.24, 0xffe4a0, glow)
    }
  }

  for (const bench of maruShinMaruBenches) {
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.62, 0xa87a4e, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, 0x363b42, steel, bench.yaw)
    b.block(bench.x, bench.y + 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildMaruTexture()
  root.add(atlas.build(tex, 'Tokyo Marunouchi & Shin-Marunouchi Atlas'))

  return (pos: Pos) => {
    root.visible = pos.y > -11.5
  }
}
