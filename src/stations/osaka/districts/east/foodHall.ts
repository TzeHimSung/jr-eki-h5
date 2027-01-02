import * as T from 'three'
import { Batch, canvas, contact, glow, label, onResetArt, steel } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import type { Pos } from '../../../../core/world.ts'
import { hankyu } from './eastLayout.ts'
import { diningBays, foodHallRows, hallBar, hallColumns } from './foodHallLayout.ts'
import { showcases } from '../interiors/showcases.ts'
import { umedaHangingSign } from '../../signage/index.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'

const pi = Math.PI
const brick = 0x8f5642
const charcoal = 0x35383e
const leather = 0x6b3c2c
const sage = 0x456654

function barMarquee() {
  const map = canvas(1024, 192, (c) => {
    c.fillStyle = '#1b1a1c'
    c.fillRect(0, 0, 1024, 192)
    c.strokeStyle = '#d8b16a'
    c.lineWidth = 6
    c.strokeRect(10, 10, 1004, 172)
    label(c, 'UMEDA FOOD HALL', 512, 74, 72, '#fff5dc', 800, 'center', 940)
    label(c, 'ウメダフードホール  ·  HANKYU SANBANGAI NORTH B2F', 512, 144, 28, '#e3c384', 600, 'center', 940)
  })
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

type Rect2 = readonly [u0: number, u1: number, v0: number, v1: number]

function subtractRects(rect: Rect2, holes: readonly Rect2[]): Rect2[] {
  let pieces: Rect2[] = [rect]
  for (const [h0, h1, k0, k1] of holes) {
    const next: Rect2[] = []
    for (const [u0, u1, v0, v1] of pieces) {
      if (u1 <= h0 || u0 >= h1 || v1 <= k0 || v0 >= k1) {
        next.push([u0, u1, v0, v1])
        continue
      }
      if (u0 < h0) next.push([u0, h0, v0, v1])
      if (u1 > h1) next.push([h1, u1, v0, v1])
      const iu0 = Math.max(u0, h0)
      const iu1 = Math.min(u1, h1)
      if (v0 < k0) next.push([iu0, iu1, v0, k0])
      if (v1 > k1) next.push([iu0, iu1, k1, v1])
    }
    pieces = next
  }
  return pieces.filter(([u0, u1, v0, v1]) => u1 - u0 > 0.12 && v1 - v0 > 0.12)
}

export function umedaFoodHallArt(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const { flamedGranite } = jrPbr()
  const plasterMat = archPlasterMat()

  const g = new T.Group()
  g.name = 'UMEDA FOOD HALL B2'
  g.position.set(hankyu.x, -12, hankyu.z)
  g.rotation.y = hankyu.yaw
  scene.add(g)

  const stores = showcases(scene, foodHallRows, 'UMEDA FOOD HALL')
  const b = new Batch(g)
  const detail = new Batch(g)

  // Exact B2->B1 paired escalator well footprints in hankyu local (u, v)
  const b2Wells: readonly { readonly u0: number; readonly u1: number; readonly v0: number; readonly v1: number }[] = [
    { u0: -45.61 - 1.82, u1: -45.61 + 1.82, v0: -192, v1: -180 },
    { u0: 23.56 - 1.82, u1: 23.56 + 1.82, v0: -158, v1: -146 },
  ]
  const ceilCutouts: Rect2[] = b2Wells.map((w) => [w.u0 - 0.04, w.u1 + 0.04, w.v0 - 0.04, w.v1 + 0.04])

  // Warm timber-slat coffered ceiling (y = 4.35 local = -7.65 world), clipped tightly
  // around both B2->B1 escalator shafts with zero jagged perimeter voids!
  const ceilY = 4.35
  const tileW = 6.2,
    tileD = 6.0
  for (let u = -48; u <= 27; u += tileW) {
    for (let v = -212.5; v <= -144.5; v += tileD) {
      const tile: Rect2 = [u - (tileW - 0.04) / 2, u + (tileW - 0.04) / 2, v - (tileD - 0.04) / 2, v + (tileD - 0.04) / 2]
      const pieces = subtractRects(tile, ceilCutouts)
      const fullTile = pieces.length === 1 && pieces[0][1] - pieces[0][0] > tileW - 0.1 && pieces[0][3] - pieces[0][2] > tileD - 0.1
      for (const [pu0, pu1, pv0, pv1] of pieces) {
        const pw = pu1 - pu0
        const pd = pv1 - pv0
        const pcx = (pu0 + pu1) / 2
        const pcz = (pv0 + pv1) / 2
        b.block(pcx, ceilY + 0.08, pcz, pw, 0.14, pd, charcoal, plasterMat)
        // Acoustic warm oak ceiling slats clipped cleanly inside each piece
        for (let s = -2; s <= 2; s++) {
          const sx = u + s * 1.12
          if (sx - 0.12 < pu0 || sx + 0.12 > pu1) continue
          const sd = pd - 0.16
          if (sd > 0.2) b.block(sx, ceilY - 0.08, pcz, 0.22, 0.16, sd, 0xffffff, pbr.warmOak)
        }
      }
      // Subtle recessed warm downlights on unobstructed full bays
      if (fullTile && Math.round(u / tileW + v / tileD) % 2 === 0) {
        b.block(u, ceilY - 0.02, v, 0.36, 0.04, 0.36, 0xffebc2, glow)
      }
    }
  }

  // Full-height B2->B1 escalator well plenum collars (localY = 4.27..5.996 = world -7.73..-6.004)
  for (const w of b2Wells) {
    addWellCollar(b, {
      x0: w.u0,
      x1: w.u1,
      z0: w.v0,
      z1: w.v1,
      yLo: ceilY - 0.08,
      yHi: 5.996,
      outset: 0.04,
      thickness: 0.1,
      wallColor: 0xe2d8c8,
      trimColor: 0x3b332d,
      wallMaterial: plasterMat,
      trimMaterial: pbr.darkCharcoalFrame,
      trim: true,
    })
  }

  // Seal all four perimeter underground room walls cleanly (warm cream plaster PBR
  // with dark walnut wainscoting) so no exterior sky/void peeks around corners.
  for (const [x, z, w, d] of [
    [-10.5, -216.08, 82.3, 0.14],
    [-10.5, -140.92, 82.3, 0.14],
    [-51.58, -178.5, 0.14, 74.9],
    [30.58, -178.5, 0.14, 74.9],
  ]) {
    b.block(x, ceilY / 2, z, w, ceilY + 0.1, d, 0xe4dcd0, plasterMat)
    b.block(x, 0.56, z, w > d ? w - 0.16 : 0.18, 1.1, w > d ? 0.18 : d - 0.16, 0xffffff, pbr.walnut)
    b.block(x, 1.13, z, w > d ? w - 0.16 : 0.2, 0.05, w > d ? 0.2 : d - 0.16, 0xffffff, pbr.brushedBronze)
  }

  // Structural textured brick-plaster & charcoal-granite columns with brushed bronze uplight bands
  for (const [u, v] of hallColumns) {
    b.block(u, 0.18, v, 0.96, 0.34, 0.96, 0x484b52, flamedGranite)
    b.block(u, 2.34, v, 0.9, 3.96, 0.9, brick, plasterMat)
    b.block(u, 3.55, v, 0.98, 0.14, 0.98, 0xffffff, pbr.brushedBronze)
    b.block(u, 3.44, v, 0.94, 0.05, 0.94, 0xffe2a8, glow)
    contact(b, u, 0.008, v, 1.5, 1.5)
  }

  // Central feature bar & pergola island (hallBar: u=-11, v=-178, w=8.6, d=5.2)
  const { u: bu, v: bv, w: bw, d: bd } = hallBar
  b.block(bu, 0.56, bv, bw - 0.3, 1.08, bd - 0.3, 0xffffff, pbr.walnut)
  b.block(bu, 1.13, bv, bw, 0.09, bd, 0xf4eee4, pbr.champagneLimestone)
  b.block(bu, 0.14, bv, bw - 0.2, 0.24, bd - 0.2, 0xffffff, pbr.darkCharcoalFrame)
  b.block(bu, 1.04, bv, bw + 0.04, 0.04, bd + 0.04, 0xffdfa0, glow)
  // Overhead steel-and-brass bar pergola frame + glowing UMEDA FOOD HALL marquee
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.pipe(bu + sx * (bw / 2 - 0.32), 1.14, bv + sz * (bd / 2 - 0.32), bu + sx * (bw / 2 - 0.32), 3.45, bv + sz * (bd / 2 - 0.32), 0.12, charcoal, steel)
    }
  }
  b.block(bu, 3.45, bv, bw + 0.12, 0.22, bd + 0.12, 0xffffff, pbr.darkCharcoalFrame)
  b.block(bu, 3.3, bv, bw - 0.2, 0.06, bd - 0.2, 0xffffff, pbr.brushedBronze)
  for (let i = -3; i <= 3; i++) {
    detail.pipe(bu + i * 1.08, 3.3, bv, bu + i * 1.08, 2.66, bv, 0.018, charcoal, steel)
    detail.block(bu + i * 1.08, 2.58, bv, 0.24, 0.18, 0.24, 0xffffff, pbr.brushedBronze)
    detail.block(bu + i * 1.08, 2.48, bv, 0.18, 0.09, 0.18, 0xffebb8, glow)
  }
  const marqueeMat = barMarquee()
  b.wall(bu, 3.45, bv + bd / 2 + 0.075, 5.4, 0.96, 0, marqueeMat)
  b.wall(bu, 3.45, bv - bd / 2 - 0.075, 5.4, 0.96, pi, marqueeMat)
  // Decorative glass shelves & bottles on bar counter
  for (let i = -5; i <= 5; i++) {
    const col = [0x3d6e4a, 0x9b5a2e, 0xc7923a, 0x5c2c2b][Math.abs(i) % 4]
    detail.pipe(bu + i * 0.56, 1.18, bv, bu + i * 0.56, 1.56, bv, 0.1, col)
  }
  contact(b, bu, 0.008, bv, bw + 0.7, bd + 0.7)

  // 8 dining seating islands (oak tables, banquette benches / chairs, brass pendant lamps)
  for (const [idx, bay] of diningBays.entries()) {
    const { u, v, w, d, kind } = bay
    const seatColor = idx % 2 === 0 ? leather : sage
    // Floor stone rug border inlay under each dining island
    b.block(u, 0.008, v, w + 0.35, 0.012, d + 0.35, 0x9a9085, flamedGranite)
    if (kind === 'booth') {
      // Central low partition spine with dual oak dining tables & upholstered banquettes
      b.block(u, 0.58, v, w - 0.35, 1.12, 0.26, 0xffffff, pbr.walnut)
      b.block(u, 1.18, v, w - 0.3, 0.08, 0.32, 0xffffff, pbr.brushedBronze)
      for (const s of [-1, 1]) {
        b.block(u, 0.74, v + s * 0.72, w - 0.45, 0.07, 0.92, 0xffffff, pbr.warmOak)
        for (const dx of [-2.1, 0, 2.1]) {
          detail.pipe(u + dx, 0.04, v + s * 0.72, u + dx, 0.72, v + s * 0.72, 0.09, charcoal, steel)
        }
        // Banquette seating bench + backrest facing the table
        b.block(u, 0.44, v + s * 1.48, w - 0.55, 0.12, 0.52, seatColor, plasterMat)
        b.block(u, 0.78, v + s * 1.72, w - 0.55, 0.56, 0.12, seatColor, plasterMat)
        for (const dx of [-2.4, 0, 2.4]) {
          detail.block(u + dx, 0.22, v + s * 1.48, 0.09, 0.38, 0.44, 0xffffff, pbr.darkCharcoalFrame)
        }
      }
    } else {
      // Long communal oak counter table with high stools & central warm table lamps
      b.block(u, 0.84, v, w - 0.35, 0.08, 1.38, 0xffffff, pbr.warmOak)
      for (const dx of [-2.4, 0, 2.4]) {
        detail.block(u + dx, 0.42, v, 0.14, 0.82, 1.18, 0xffffff, pbr.darkCharcoalFrame)
      }
      for (const s of [-1, 1]) {
        for (let i = -2; i <= 2; i++) {
          const sx = u + i * 1.24
          const sz = v + s * 1.16
          detail.pipe(sx, 0.04, sz, sx, 0.54, sz, 0.07, charcoal, steel)
          detail.pipe(sx, 0.54, sz, sx, 0.61, sz, 0.36, seatColor, plasterMat)
        }
      }
      for (const dx of [-1.8, 0, 1.8]) {
        detail.pipe(u + dx, 0.88, v, u + dx, 1.24, v, 0.035, 0xc9a360, steel)
        detail.pipe(u + dx, 1.22, v, u + dx, 1.32, v, 0.24, 0xffe4ad, glow)
      }
    }
    // Overhead pendant globe lamps hanging above each dining island
    for (const dx of [-2.1, 0, 2.1]) {
      detail.pipe(u + dx, ceilY - 0.1, v, u + dx, 2.95, v, 0.018, charcoal, steel)
      detail.pipe(u + dx, 2.84, v, u + dx, 2.96, v, 0.26, 0xc9a360, steel)
      detail.pipe(u + dx, 2.74, v, u + dx, 2.84, v, 0.2, 0xffebc0, glow)
    }
  }

  // Bilingual Hankyu / UMEDA FOOD HALL directional signs above both B2 escalator approaches
  umedaHangingSign(b, {
    x: -45.61,
    y: 3.22,
    z: -197.5,
    w: 5.4,
    h: 0.88,
    rot: 0,
    ceilingY: ceilY,
    theme: 'hankyu',
    front: { jp: 'B1 キデイランド・ポポンデッタ・阪急梅田駅', en: 'B1 Kiddy Land / Popondetta / Hankyu', floor: 'B2', arrow: 'up' },
    back: { jp: 'ウメダフードホール · スイーツ', en: 'UMEDA FOOD HALL · Sweets & Cafe', floor: 'B2', align: 'center' },
    name: 'UMEDA FOOD HALL west escalator sign',
  })
  umedaHangingSign(b, {
    x: 23.56,
    y: 3.22,
    z: -160.2,
    w: 5.4,
    h: 0.88,
    rot: 0,
    ceilingY: ceilY,
    theme: 'hankyu',
    front: { jp: 'B1 阪急三番街・1F 茶屋町口・御堂筋線', en: 'B1 Sanbangai / 1F Chayamachi / Midosuji', badges: ['M16'], arrow: 'up' },
    back: { jp: 'ウメダフードホール · ダイニング', en: 'UMEDA FOOD HALL · Dining & Bar', floor: 'B2', align: 'center' },
    name: 'UMEDA FOOD HALL east escalator sign',
  })

  // Ceiling-suspended zone signs spanning the north & south dining aisles
  umedaHangingSign(b, {
    x: -11,
    y: 3.28,
    z: -203.5,
    w: 5.2,
    h: 0.78,
    rot: 0,
    ceilingY: ceilY,
    theme: 'hankyu',
    front: { jp: 'ラーメン・うどん・和食ゾーン', en: 'NOODLES & JAPANESE', floor: 'B2', align: 'center' },
    back: { jp: 'ウメダフードホール 中央バル', en: 'UMEDA FOOD HALL · CENTRAL BAL', floor: 'B2', align: 'center' },
    name: 'Food hall north zone sign',
  })
  umedaHangingSign(b, {
    x: -16,
    y: 3.28,
    z: -153.5,
    w: 5.2,
    h: 0.78,
    rot: pi,
    ceilingY: ceilY,
    theme: 'hankyu',
    front: { jp: '肉・アジアン・バルゾーン', en: 'GRILL · ASIAN · BAL', floor: 'B2', align: 'center' },
    back: { jp: 'ウメダフードホール 中央バル', en: 'UMEDA FOOD HALL · CENTRAL BAL', floor: 'B2', align: 'center' },
    name: 'Food hall south zone sign',
  })

  b.finish(105)
  detail.finish(72)

  return (p: Pos) => {
    const visible = p.y < -4 && Math.hypot(p.x - hankyu.x, p.z - hankyu.z) < 310
    g.visible = visible
    stores(p)
  }
}
