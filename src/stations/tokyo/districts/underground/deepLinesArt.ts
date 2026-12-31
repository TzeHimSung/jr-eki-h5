import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import { DEEP_ZONES, deepBenches, deepRamps, keiyoMovingBelts } from './deepLinesLayout.ts'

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

class DeepAtlas {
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

function buildDeepTexture() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = '#141a22'
    c.fillRect(0, 0, 2048, 1024)

    // 1. [0, 0, 1024, 240] Yokosuka · Sobu Rapid & N'EX B4/B5 Wayfinding Header (Royal Blue + N'EX Red)
    {
      c.fillStyle = '#141c26'
      c.fillRect(0, 0, 1024, 240)
      c.fillStyle = '#0066cc'
      c.fillRect(0, 0, 1024, 22)
      c.fillStyle = '#e60012'
      c.fillRect(0, 218, 1024, 22)
      c.fillStyle = '#0066cc'
      c.beginPath()
      c.roundRect(36, 44, 140, 152, 16)
      c.fill()
      label(c, 'JO', 106, 102, 54, '#ffffff', 900, 'center')
      label(c, '19', 106, 158, 44, '#d8ecff', 800, 'center')
      label(c, '横須賀線・総武快速線・成田エクスプレス', 206, 90, 44, '#ffffff', 850, 'left', 780)
      label(c, '総武地下 1・2・3・4 番線（B5F）  ·  Yokosuka / Sobu / N’EX', 208, 162, 28, '#ffd480', 700, 'left', 780)
    }

    // 2. [1024, 0, 1024, 240] Keiyo Line & Musashino Line Transfer Header (Crimson Red JE 01)
    {
      const x = 1024
      c.fillStyle = '#161b22'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#c9252f'
      c.fillRect(x, 0, 1024, 24)
      c.fillStyle = '#e85d22'
      c.fillRect(x, 218, 1024, 22)
      c.fillStyle = '#c9252f'
      c.beginPath()
      c.roundRect(x + 36, 44, 140, 152, 16)
      c.fill()
      label(c, 'JE', x + 106, 102, 54, '#ffffff', 900, 'center')
      label(c, '01', x + 106, 158, 44, '#ffe0e2', 800, 'center')
      label(c, '京葉線・武蔵野線   のりば（B4F）', x + 206, 90, 50, '#ffffff', 850, 'left', 780)
      label(c, '舞浜（東京ディズニーリゾート）・海浜幕張・蘇我・西船橋方面', x + 208, 162, 28, '#ffc8cc', 700, 'left', 780)
    }

    // 3. [0, 280, 1024, 280] Sobu B5F Station Nameboard (`東京 TYO JO 19`: `新橋 JO 18 ← → 新日本橋 JO 20`)
    {
      const y = 280
      c.fillStyle = '#f8f8f5'
      c.fillRect(0, y, 1024, 280)
      c.fillStyle = '#009944'
      c.fillRect(0, y + 186, 1024, 24)
      c.fillStyle = '#0066cc'
      c.fillRect(468, y + 178, 88, 40)
      // TYO / JO 19 badge
      c.fillStyle = '#182028'
      c.fillRect(284, y + 36, 94, 126)
      c.fillStyle = '#ffffff'
      c.fillRect(290, y + 74, 82, 82)
      label(c, 'TYO', 331, y + 55, 24, '#ffffff', 800, 'center')
      label(c, 'JO', 331, y + 98, 28, '#0066cc', 900, 'center')
      label(c, '19', 331, y + 134, 34, '#182028', 900, 'center')
      label(c, '東 京', 540, y + 86, 86, '#14181e', 900, 'center')
      label(c, 'とうきょう', 540, y + 152, 28, '#262e38', 700, 'center')
      label(c, 'Tōkyō', 512, y + 246, 36, '#14181e', 750, 'center')
      label(c, '◀ 新橋  Shimbashi (JO 18)', 36, y + 246, 26, '#182028', 750, 'left')
      label(c, '新日本橋  Shin-Nihombashi (JO 20) ▶', 988, y + 246, 26, '#182028', 750, 'right')
    }

    // 4. [1024, 280, 1024, 280] Keiyo B4F Station Nameboard (`東京 TYO JE 01` -> `八丁堀 JE 02`, matching b4_keiyo_underground_platform_01.jpg!)
    {
      const x = 1024
      const y = 280
      c.fillStyle = '#f8f8f5'
      c.fillRect(x, y, 1024, 280)
      c.fillStyle = '#009944'
      c.fillRect(x, y + 186, 1024, 24)
      c.fillStyle = '#c9252f'
      c.fillRect(x + 468, y + 178, 44, 40)
      c.fillStyle = '#e85d22'
      c.fillRect(x + 512, y + 178, 44, 40)
      // TYO / JE 01 crimson-bordered badge
      c.fillStyle = '#182028'
      c.fillRect(x + 284, y + 36, 94, 126)
      c.fillStyle = '#ffffff'
      c.fillRect(x + 290, y + 74, 82, 82)
      c.strokeStyle = '#c9252f'
      c.lineWidth = 5
      c.strokeRect(x + 293, y + 77, 76, 76)
      label(c, 'TYO', x + 331, y + 55, 24, '#ffffff', 800, 'center')
      label(c, 'JE', x + 331, y + 98, 28, '#c9252f', 900, 'center')
      label(c, '01', x + 331, y + 134, 34, '#182028', 900, 'center')
      label(c, '東 京', x + 540, y + 86, 86, '#14181e', 900, 'center')
      label(c, 'とうきょう', x + 540, y + 152, 28, '#262e38', 700, 'center')
      label(c, 'Tōkyō', x + 512, y + 246, 36, '#14181e', 750, 'center')
      label(c, '八丁堀  Hatchōbori (JE 02) ▶', x + 988, y + 246, 28, '#182028', 750, 'right')
    }

    // 5. [0, 600, 1024, 360] Keiyo Moving Walkway Mural (Tokyo Bay & Maihama Resort Graphic)
    {
      const y = 600
      const g = c.createLinearGradient(0, y, 1024, y + 360)
      g.addColorStop(0, '#102644')
      g.addColorStop(0.55, '#204e7e')
      g.addColorStop(1, '#7a2c38')
      c.fillStyle = g
      c.fillRect(0, y, 1024, 360)
      c.fillStyle = '#c9252f'
      c.fillRect(0, y, 1024, 18)
      c.fillRect(0, y + 342, 1024, 18)
      label(c, 'KEIYO LINE  MOVING WALKWAY', 512, y + 114, 52, '#ffffff', 850, 'center', 940)
      label(c, '京葉連絡通路（動く歩道）  ·  東京 ⇄ 舞浜・幕張・蘇我', 512, y + 210, 34, '#ffd98e', 700, 'center', 940)
      label(c, '足元にご注意ください  ·  Watch Your Step on Moving Walkway', 512, y + 286, 26, '#cde4ff', 600, 'center', 940)
    }

    // 6. [1024, 600, 1024, 360] Art Road / Tokyo International Forum Direction Panel
    {
      const x = 1024
      const y = 600
      c.fillStyle = '#20262e'
      c.fillRect(x, y, 1024, 360)
      c.fillStyle = '#d4a654'
      c.fillRect(x, y, 1024, 16)
      label(c, '丸の内地下自由通路・アートロード', x + 512, y + 110, 48, '#fff9ee', 800, 'center', 940)
      label(c, '↑ KITTE丸の内・動輪の広場  ｜  ↓ 東京国際フォーラム・有楽町駅', x + 512, y + 206, 30, '#e6d0a4', 700, 'center', 940)
      label(c, '← 京葉地下丸の内口（JR京葉線・武蔵野線）', x + 512, y + 286, 30, '#ff9a9e', 750, 'center', 940)
    }
  })
}

// Animated GPU shader for Keiyo Moving Walkway aluminum pallet belts (1 draw call for all 6 belts!)
function movingWalkwayMaterial(uTime: { value: number }) {
  const map = canvas(256, 256, (c) => {
    c.fillStyle = '#505860'
    c.fillRect(0, 0, 256, 256)
    // Brushed aluminum serrated walkway pallet slats
    for (let y = 0; y < 256; y += 16) {
      c.fillStyle = '#3c434a'
      c.fillRect(0, y, 256, 3)
      c.fillStyle = '#68717a'
      c.fillRect(0, y + 3, 256, 6)
    }
    // High-visibility yellow safety side borders
    c.fillStyle = '#f2be2c'
    c.fillRect(0, 0, 18, 256)
    c.fillRect(238, 0, 18, 256)
    // Subtle directional chevron in center
    c.fillStyle = '#9aa4ad'
    c.beginPath()
    c.moveTo(128, 80)
    c.lineTo(176, 148)
    c.lineTo(156, 148)
    c.lineTo(128, 108)
    c.lineTo(100, 148)
    c.lineTo(80, 148)
    c.closePath()
    c.fill()
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: 0.45,
    metalness: 0.55,
  })
  mat.name = 'Tokyo Keiyo Moving Walkway Belt'
  mat.customProgramCacheKey = () => mat.name
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBeltTime = uTime
    shader.fragmentShader =
      'uniform float uBeltTime;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec2 beltUv = vMapUv;
          beltUv.y += uBeltTime * 0.65;
          vec4 sampledDiffuseColor = texture2D(map, beltUv);
          diffuseColor *= sampledDiffuseColor;
        #endif`,
      )
  }
  return mat
}

export function deepLinesArt(scene: T.Object3D): (time: number, pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Deep Underground Sobu B4/B5 & Keiyo B2/B4'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new DeepAtlas(2048, 1024)
  const uBeltTime = { value: 0 }

  // Helper to build clean level ceilings with stairwell/lift cutouts + warm LED troughs
  const buildLevelCeiling = (
    y: number,
    rects: readonly Box2D[],
    rampCuts: readonly Box2D[],
    ceilColor: number,
    troughColor: number,
  ) => {
    const cy = y + 4.04
    for (const rect of rects) {
      for (const t of subtractBoxes(rect, rampCuts)) {
        b.block((t.x0 + t.x1) * 0.5, cy, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, ceilColor, solid)
      }
      // Subtle linear LED light strips strictly at y + 3.79 (> cameraCeiling y + 3.65!)
      const spanX = rect.x1 - rect.x0
      const spanZ = rect.z1 - rect.z0
      if (spanZ >= spanX) {
        for (const frac of [0.28, 0.72]) {
          const lx = rect.x0 + spanX * frac
          for (const s of subtractBoxes({ x0: lx - 0.22, z0: rect.z0 + 2, x1: lx + 0.22, z1: rect.z1 - 2 }, rampCuts)) {
            if (s.z1 - s.z0 < 1.5) continue
            b.block(lx, y + 3.86, (s.z0 + s.z1) * 0.5, 0.4, 0.08, s.z1 - s.z0, 0x3b424a, steel)
            b.block(lx, y + 3.8, (s.z0 + s.z1) * 0.5, 0.22, 0.03, s.z1 - s.z0 - 0.2, troughColor, glow)
          }
        }
      } else {
        for (const frac of [0.28, 0.72]) {
          const lz = rect.z0 + spanZ * frac
          for (const s of subtractBoxes({ x0: rect.x0 + 2, z0: lz - 0.22, x1: rect.x1 - 2, z1: lz + 0.22 }, rampCuts)) {
            if (s.x1 - s.x0 < 1.5) continue
            b.block((s.x0 + s.x1) * 0.5, y + 3.86, lz, s.x1 - s.x0, 0.08, 0.4, 0x3b424a, steel)
            b.block((s.x0 + s.x1) * 0.5, y + 3.8, lz, s.x1 - s.x0 - 0.2, 0.03, 0.22, troughColor, glow)
          }
        }
      }
    }
  }

  const cutsForLevel = (y: number, extra: Box2D[] = []) => [
    ...deepRamps.filter((r) => r.from.y === y).map((r) => rampWellCut(r, 0.24, 0.72)),
    ...extra,
  ]

  // 1F Keiyo Vestibule ceiling (y = 0)
  buildLevelCeiling(
    0,
    [{ x0: 31, z0: 93, x1: 56, z1: 110 }],
    [{ x0: 36.4, x1: 39.6, z0: 98.5, z1: 101.5 }],
    0xd8dad6,
    0xfff2d8,
  )
  // B1 Keiyo Vestibule ceiling (y = -6)
  buildLevelCeiling(
    -6,
    [{ x0: 31, z0: 90, x1: 62, z1: 128 }],
    cutsForLevel(-6, [{ x0: 36.4, x1: 39.6, z0: 98.5, z1: 101.5 }]),
    0xe4dfd4,
    0xfff2d8,
  )
  // B2 (y = -12): Sobu Mid-Hall + Keiyo Moving Walkway + Keiyo B2 Concourse + Public Forecourts
  buildLevelCeiling(
    -12,
    [
      { x0: -16, z0: -42, x1: 22, z1: 32 },
      { x0: 31, z0: 96, x1: 62, z1: 212 },
      { x0: -58, z0: 164, x1: -24, z1: 256 },
      { x0: -24, z0: 212, x1: 68, z1: 240 },
      { x0: 68, z0: 212, x1: 92, z1: 256 },
      { x0: -24, z0: 242, x1: 68, z1: 256 },
    ],
    cutsForLevel(-12, [
      { x0: -2.5, x1: 0.5, z0: 20.3, z1: 23.7 }, // sobuLift
      { x0: 36.4, x1: 39.6, z0: 98.5, z1: 101.5 }, // keiyoTransferLift
      { x0: -44.0, x1: -41.0, z0: 166.3, z1: 169.7 }, // keiyoPublicLift
    ]),
    0xdfe3e6,
    0xf5f8ff,
  )
  // B4 (y = -18): Sobu B4F Concourse + Keiyo B4F Deep Platform Vaults
  buildLevelCeiling(
    -18,
    [
      { x0: -34, z0: -86, x1: 18, z1: 86 },
      { x0: -60, z0: 206, x1: 118, z1: 246 },
    ],
    cutsForLevel(-18, [
      { x0: -2.5, x1: 0.5, z0: 20.3, z1: 23.7 },
      { x0: -21.5, x1: -18.5, z0: 20.3, z1: 23.7 },
      { x0: 19.3, x1: 22.7, z0: 214.5, z1: 217.5 },
      { x0: 19.3, x1: 22.7, z0: 234.5, z1: 237.5 },
    ]),
    0xd8dde2,
    0xf2f6ff,
  )
  // B5 (y = -24): Sobu B5F Deep Platform Vault Ceiling
  buildLevelCeiling(
    -24,
    [{ x0: -30, z0: -104, x1: 10, z1: 104 }],
    cutsForLevel(-24, [
      { x0: -2.5, x1: 0.5, z0: 20.3, z1: 23.7 },
      { x0: -21.5, x1: -18.5, z0: 20.3, z1: 23.7 },
    ]),
    0xd4dae0,
    0xeef4ff,
  )

  // Helper to build recessed underground perimeter walls + line-color accent band
  const addWall = (
    y: number,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    inward: 'E' | 'W' | 'N' | 'S',
    col: number,
    accent: number,
  ) => {
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    const len = Math.hypot(x1 - x0, z1 - z0)
    const alongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0)
    const ox = inward === 'E' ? 0.14 : inward === 'W' ? -0.14 : 0
    const oz = inward === 'S' ? 0.14 : inward === 'N' ? -0.14 : 0
    b.block(cx, y + 2.0, cz, alongZ ? 0.26 : len, 4.1, alongZ ? len : 0.26, col, solid)
    b.block(cx + ox, y + 0.18, cz + oz, alongZ ? 0.05 : len, 0.36, alongZ ? len : 0.05, 0x3b424a, steel)
    b.block(cx + ox, y + 2.75, cz + oz, alongZ ? 0.04 : len, 0.11, alongZ ? len : 0.04, accent, glow)
  }

  // --- Sobu B2, B4, B5 Tunnel & Concourse Walls (Yokosuka-Sobu Royal Blue #0066cc) ---
  addWall(-12, -16.24, -42, -16.24, 32, 'E', 0xd6dce2, 0x0066cc)
  addWall(-12, 22.24, -42, 22.24, 32, 'W', 0xd6dce2, 0x0066cc)
  addWall(-12, -16, -42.24, 22, -42.24, 'S', 0xd6dce2, 0x0066cc)
  addWall(-12, -16, 32.24, 22, 32.24, 'N', 0xd6dce2, 0x0066cc)

  addWall(-18, -34.24, -86, -34.24, 86, 'E', 0xd6dce2, 0x0066cc)
  addWall(-18, 18.24, -86, 18.24, 86, 'W', 0xd6dce2, 0x0066cc)
  addWall(-18, -34, -86.24, 18, -86.24, 'S', 0xd6dce2, 0x0066cc)
  addWall(-18, -34, 86.24, 18, 86.24, 'N', 0xd6dce2, 0x0066cc)

  // Sobu B5 Deep Subway Tunnel Outer Walls & Dark Bore Tunnel End Headwalls (z = ±104.2, zero sky bleed!)
  addWall(-24, -29.8, -104, -29.8, 104, 'E', 0x424a54, 0x0066cc)
  addWall(-24, 8.8, -104, 8.8, 104, 'W', 0x424a54, 0x0066cc)
  b.block(-10.5, -22.6, -104.2, 39.2, 5.4, 0.36, 0x161a20, solid)
  b.block(-10.5, -22.6, 104.2, 39.2, 5.4, 0.36, 0x161a20, solid)

  // --- Keiyo 1F/B1 Vestibules, B2 Moving Walkway Corridor & Concourse Walls (Crimson Red #c9252f) ---
  addWall(0, 30.76, 93, 30.76, 110, 'E', 0xd2d4d0, 0xc9252f)
  addWall(0, 56.24, 93, 56.24, 110, 'W', 0xd2d4d0, 0xc9252f)
  addWall(0, 31, 110.24, 56, 110.24, 'N', 0xd2d4d0, 0xc9252f)

  addWall(-6, 30.76, 90, 30.76, 128, 'E', 0xd8d4cc, 0xc9252f)
  addWall(-6, 62.24, 90, 62.24, 128, 'W', 0xd8d4cc, 0xc9252f)
  addWall(-6, 31, 128.24, 62, 128.24, 'N', 0xd8d4cc, 0xc9252f)

  addWall(-12, 30.76, 96, 30.76, 212, 'E', 0xe2e4e6, 0xc9252f)
  addWall(-12, 62.24, 96, 62.24, 212, 'W', 0xe2e4e6, 0xc9252f)
  addWall(-12, 31, 95.76, 62, 95.76, 'S', 0xe2e4e6, 0xc9252f)
  // B2 Keiyo Concourse + Public Forecourts + Solid Separation Wall at z in [240, 242]
  addWall(-12, -24, 211.76, 31, 211.76, 'S', 0xe2e4e6, 0xc9252f)
  addWall(-12, 62, 211.76, 92, 211.76, 'S', 0xe2e4e6, 0xc9252f)
  addWall(-12, -24, 240.24, 68, 240.24, 'N', 0xd2d6dc, 0xc9252f)
  addWall(-12, -24, 241.76, 68, 241.76, 'S', 0xd8d4cc, 0xd4a654)
  addWall(-12, -58.24, 164, -58.24, 256, 'E', 0xdcd8d0, 0xd4a654)
  addWall(-12, -23.76, 164, -23.76, 212, 'W', 0xdcd8d0, 0xd4a654)
  addWall(-12, -58, 163.76, -24, 163.76, 'S', 0xdcd8d0, 0xd4a654)
  addWall(-12, 92.24, 212, 92.24, 256, 'W', 0xdcd8d0, 0xd4a654)
  addWall(-12, -58, 256.24, 92, 256.24, 'N', 0xdcd8d0, 0xd4a654)

  // Keiyo B4 Deep Subway Tunnel Outer Walls, West Terminal Headwall & East Dark Bore Tunnel Portal (zero sky bleed!)
  addWall(-18, -60, 206.1, 118, 206.1, 'S', 0x424a54, 0xc9252f)
  addWall(-18, -60, 245.9, 118, 245.9, 'N', 0x424a54, 0xc9252f)
  addWall(-18, -59.8, 206, -59.8, 246, 'E', 0x353c45, 0xc9252f)
  b.block(-59.8, -18.7, 226, 0.36, 1.4, 40.4, 0x252b32, solid)
  b.block(118.2, -16.6, 226, 0.36, 5.4, 40.4, 0x161a20, solid)

  // --- Iconic Keiyo Moving Walkways (6 Animated Aluminum Belts + Glass Balustrades!) ---
  const beltMat = movingWalkwayMaterial(uBeltTime)
  for (const belt of keiyoMovingBelts) {
    const cx = (belt.x0 + belt.x1) * 0.5
    const cz = (belt.z0 + belt.z1) * 0.5
    const w = belt.x1 - belt.x0
    const len = belt.z1 - belt.z0
    // Animated flush deck mesh (h = 0.02 m -> zero collision obstruction!)
    const geo = new T.PlaneGeometry(w - 0.16, len - 0.6)
    geo.rotateX(-Math.PI / 2)
    if (belt.vz < 0) geo.rotateY(Math.PI)
    const uvAttr = geo.attributes.uv
    for (let i = 0; i < uvAttr.count; i++) uvAttr.setY(i, uvAttr.getY(i) * (len / 2.6))
    const mesh = new T.Mesh(geo, beltMat)
    mesh.position.set(cx, belt.y + 0.018, cz)
    mesh.receiveShadow = true
    root.add(mesh)
    // Stainless steel comb entry plates & yellow safety thresholds at both ends
    for (const ez of [belt.z0 + 0.18, belt.z1 - 0.18]) {
      b.block(cx, belt.y + 0.016, ez, w - 0.1, 0.024, 0.36, steelGray, steel)
    }
    // Side tempered glass balustrades & black moving rubber handrails (strictly inside registered deepFixtures!)
    for (const sx of [belt.x0 - 0.12, belt.x1 + 0.12]) {
      b.block(sx, belt.y + 0.12, cz, 0.16, 0.24, len - 0.36, 0x9aa4ac, steel)
      b.block(sx, belt.y + 0.56, cz, 0.04, 0.72, len - 0.42, 0x8db8c8, glass)
      b.block(sx, belt.y + 0.96, cz, 0.09, 0.075, len - 0.32, 0x1b2026, steel)
      b.block(sx, belt.y + 0.86, cz, 0.03, 0.026, len - 0.5, warm, glow)
    }
  }

  // Keiyo Moving Walkway Corridor Illuminated Wall Murals (recessed along x = 30.92 & 62.08)
  for (const mz of [141, 167, 193]) {
    atlas.addWall(30.94, -10.1, mz, 7.6, 2.65, Math.PI * 0.5, 0, 600, 1024, 360)
    atlas.addWall(62.06, -10.1, mz, 7.6, 2.65, -Math.PI * 0.5, 0, 600, 1024, 360)
  }
  // Art Road Direction Panel at Keiyo Public Forecourt west wall
  atlas.addWall(-58.06, -10.1, 204, 6.8, 2.4, Math.PI * 0.5, 1024, 600, 1024, 360)

  // Overhead Bilingual Wayfinding Banners (strictly at y + 3.45 m -> >= 3.05 m clear headroom!)
  const addBanner = (x: number, y: number, z: number, rot: number, px: number, py: number, w = 5.4, h = 0.76) => {
    b.block(x, y + 3.45, z, w + 0.24, h + 0.1, 0.18, 0x181f28, steel, rot)
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    atlas.addWall(x + s * 0.1, y + 3.45, z + c * 0.1, w, h, rot, px, py, 1024, 240)
    atlas.addWall(x - s * 0.1, y + 3.45, z - c * 0.1, w, h, rot + Math.PI, px, py, 1024, 240)
  }

  // Sobu Wayfinding Headers (B1 above descent, B2 Mid-Hall, B4 Concourse cleanly clear of B4->B2 ramp z in [-8.5, 4]!)
  addBanner(9.5, -6, -17.2, 0, 0, 0, 5.2, 0.74)
  addBanner(0, -12, -14, 0, 0, 0, 5.2, 0.74)
  addBanner(-10.5, -18, 12, 0, 0, 0, 5.6, 0.76)

  // Keiyo Wayfinding Headers (1F South Portal, B1 South Portal, B2 Moving Walkway Head, B2 Concourse)
  addBanner(48, 0, 93.4, Math.PI, 1024, 0, 5.6, 0.8)
  addBanner(48, -6, 90.4, Math.PI, 1024, 0, 5.6, 0.76)
  addBanner(46.5, -12, 128, Math.PI, 1024, 0, 5.6, 0.76)
  addBanner(21, -12, 226, Math.PI, 1024, 0, 5.6, 0.76)

  // Deep Platform Hanging Station Nameboards (`東京 TYO JO 19` on Sobu B5F & `東京 TYO JE 01` on Keiyo B4F!)
  // Mounted strictly at platformY + 3.42 m -> > 3.0 m clear headroom!
  const addStationSign = (x: number, y: number, z: number, rot: number, px: number) => {
    const w = 2.75
    const h = 0.75
    b.block(x, y + 3.42, z, w + 0.1, h + 0.08, 0.14, 0x262c34, steel, rot)
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    atlas.addWall(x + s * 0.075, y + 3.42, z + c * 0.075, w, h, rot, px, 280, 1024, 280)
    atlas.addWall(x - s * 0.075, y + 3.42, z - c * 0.075, w, h, rot + Math.PI, px, 280, 1024, 280)
  }

  for (const sx of [-20, -1]) {
    for (const sz of [-36, 0, 36]) {
      addStationSign(sx, -24, sz, Math.PI * 0.5, 0)
    }
  }
  for (const kz of [216, 236]) {
    for (const kx of [-24, 28, 72]) {
      addStationSign(kx, -18, kz, 0, 1024)
    }
  }

  // Interactive Waiting Benches in Sobu B4 & Keiyo B2 (strictly inside deepFixtures!)
  for (const bench of deepBenches) {
    b.block(bench.x, bench.y + 0.42, bench.z, 3.5, 0.08, 0.62, 0x9c8b78, solid, bench.yaw)
    b.block(bench.x, bench.y + 0.2, bench.z, 2.9, 0.36, 0.44, 0x3b424a, steel, bench.yaw)
  }

  b.finish()

  const tex = buildDeepTexture()
  root.add(atlas.build(tex, 'Tokyo Deep Underground Lines Signage Atlas'))

  return (time: number, pos: Pos) => {
    uBeltTime.value = time
    // Visible from B1 down to B5 (and when looking into 1F South Keiyo Portal!)
    root.visible = pos.y < 4.5
  }
}
