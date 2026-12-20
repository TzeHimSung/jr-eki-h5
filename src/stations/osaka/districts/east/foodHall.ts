import * as T from 'three'
import { Batch, canvas, contact, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import { onRamp, type Pos } from '../../../../core/world.ts'
import { hankyu } from './eastLayout.ts'
import { diningBays, foodHallPlan, foodHallRows, hallBar, hallColumns } from './foodHallLayout.ts'
import { ramps } from '../../layout.ts'
import { showcases } from '../interiors/showcases.ts'
import { umedaHangingSign } from '../../signage/index.ts'

const pi = Math.PI
const walnut = 0x5c3e29
const oak = 0xb98c5c
const brick = 0x7c4635
const charcoal = 0x2a2c30
const brass = 0xc9a360
const cream = 0xebe3d3
const leather = 0x5e3425
const sage = 0x3b5949

const wood = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0.04, emissive: 0x26170c, emissiveIntensity: 0.25 })
const brickMat = new T.MeshStandardMaterial({ roughness: 0.82, emissive: 0x2b160e, emissiveIntensity: 0.22 })
const ceilingPaint = new T.MeshStandardMaterial({ roughness: 0.78, emissive: 0x231e19, emissiveIntensity: 0.25 })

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
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

export function umedaFoodHallArt(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'UMEDA FOOD HALL B2'
  g.position.set(hankyu.x, -12, hankyu.z)
  g.rotation.y = hankyu.yaw
  scene.add(g)

  const stores = showcases(scene, foodHallRows, 'UMEDA FOOD HALL')
  const b = new Batch(g)
  const detail = new Batch(g)
  const toWorld = foodHallPlan.at(hankyu)
  const cuts = ramps.filter((r) => r.from.y === -12)

  // Warm timber-slat coffered ceiling (y = 4.35 local = -7.65 world), skipping
  // both B2->B1 escalator shafts cleanly.
  const ceilY = 4.35
  const tileW = 6.2,
    tileD = 6.0
  for (let u = -48; u <= 27; u += tileW) {
    for (let v = -212.5; v <= -144.5; v += tileD) {
      const [wx, wz] = toWorld.point(u, v)
      if (cuts.some((r) => onRamp(r, wx, wz, 3.2))) continue
      b.block(u, ceilY + 0.08, v, tileW - 0.04, 0.14, tileD - 0.04, charcoal, ceilingPaint)
      // Acoustic warm oak ceiling slats
      for (let s = -2; s <= 2; s++) {
        b.block(u + s * 1.12, ceilY - 0.08, v, 0.22, 0.16, tileD - 0.24, oak, wood)
      }
      // Subtle recessed warm downlights
      if (Math.round(u / tileW + v / tileD) % 2 === 0) {
        b.block(u, ceilY - 0.02, v, 0.36, 0.04, 0.36, 0xffebc2, glow)
      }
    }
  }

  // Seal all four perimeter underground room walls cleanly (warm cream plaster
  // with dark walnut wainscoting) so no exterior sky/void peeks around corners.
  for (const [x, z, w, d] of [
    [-10.5, -216.08, 82.3, 0.14],
    [-10.5, -140.92, 82.3, 0.14],
    [-51.58, -178.5, 0.14, 74.9],
    [30.58, -178.5, 0.14, 74.9],
  ]) {
    b.block(x, ceilY / 2, z, w, ceilY + 0.1, d, 0xd9d0c1, ceilingPaint)
    b.block(x, 0.56, z, w > d ? w - 0.16 : 0.18, 1.1, w > d ? 0.18 : d - 0.16, walnut, wood)
    b.block(x, 1.13, z, w > d ? w - 0.16 : 0.2, 0.05, w > d ? 0.2 : d - 0.16, brass, steel)
  }

  // Structural brick-and-walnut columns with brass uplight bands
  for (const [u, v] of hallColumns) {
    b.block(u, 2.16, v, 0.9, 4.32, 0.9, brick, brickMat)
    b.block(u, 0.18, v, 0.96, 0.34, 0.96, charcoal, steel)
    b.block(u, 3.55, v, 0.98, 0.14, 0.98, brass, steel)
    b.block(u, 3.44, v, 0.94, 0.05, 0.94, 0xffe2a8, glow)
    contact(b, u, 0.008, v, 1.5, 1.5)
  }

  // Central feature bar & pergola island (hallBar: u=-11, v=-178, w=8.6, d=5.2)
  const { u: bu, v: bv, w: bw, d: bd } = hallBar
  b.block(bu, 0.56, bv, bw - 0.3, 1.08, bd - 0.3, walnut, wood)
  b.block(bu, 1.13, bv, bw, 0.09, bd, cream, solid)
  b.block(bu, 0.14, bv, bw - 0.2, 0.24, bd - 0.2, charcoal, steel)
  b.block(bu, 1.04, bv, bw + 0.04, 0.04, bd + 0.04, 0xffdfa0, glow)
  // Overhead steel-and-brass bar pergola frame + glowing UMEDA FOOD HALL marquee
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.pipe(bu + sx * (bw / 2 - 0.32), 1.14, bv + sz * (bd / 2 - 0.32), bu + sx * (bw / 2 - 0.32), 3.45, bv + sz * (bd / 2 - 0.32), 0.12, charcoal, steel)
    }
  }
  b.block(bu, 3.45, bv, bw + 0.12, 0.22, bd + 0.12, charcoal, steel)
  b.block(bu, 3.3, bv, bw - 0.2, 0.06, bd - 0.2, brass, steel)
  for (let i = -3; i <= 3; i++) {
    detail.pipe(bu + i * 1.08, 3.3, bv, bu + i * 1.08, 2.66, bv, 0.018, charcoal, steel)
    detail.block(bu + i * 1.08, 2.58, bv, 0.24, 0.18, 0.24, brass, steel)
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
    // Floor rug border inlay under each dining island
    b.block(u, 0.008, v, w + 0.35, 0.012, d + 0.35, 0x766c62, solid)
    if (kind === 'booth') {
      // Central low partition spine with dual oak dining tables & upholstered banquettes
      b.block(u, 0.58, v, w - 0.35, 1.12, 0.26, walnut, wood)
      b.block(u, 1.18, v, w - 0.3, 0.08, 0.32, brass, steel)
      for (const s of [-1, 1]) {
        b.block(u, 0.74, v + s * 0.72, w - 0.45, 0.07, 0.92, oak, wood)
        for (const dx of [-2.1, 0, 2.1]) {
          detail.pipe(u + dx, 0.04, v + s * 0.72, u + dx, 0.72, v + s * 0.72, 0.09, charcoal, steel)
        }
        // Banquette seating bench + backrest facing the table
        b.block(u, 0.44, v + s * 1.48, w - 0.55, 0.12, 0.52, seatColor, solid)
        b.block(u, 0.78, v + s * 1.72, w - 0.55, 0.56, 0.12, seatColor, solid)
        for (const dx of [-2.4, 0, 2.4]) {
          detail.block(u + dx, 0.22, v + s * 1.48, 0.09, 0.38, 0.44, charcoal, steel)
        }
      }
    } else {
      // Long communal oak counter table with high stools & central warm table lamps
      b.block(u, 0.84, v, w - 0.35, 0.08, 1.38, oak, wood)
      for (const dx of [-2.4, 0, 2.4]) {
        detail.block(u + dx, 0.42, v, 0.14, 0.82, 1.18, charcoal, steel)
      }
      for (const s of [-1, 1]) {
        for (let i = -2; i <= 2; i++) {
          const sx = u + i * 1.24
          const sz = v + s * 1.16
          detail.pipe(sx, 0.04, sz, sx, 0.54, sz, 0.07, charcoal, steel)
          detail.pipe(sx, 0.54, sz, sx, 0.61, sz, 0.36, seatColor, solid)
        }
      }
      for (const dx of [-1.8, 0, 1.8]) {
        detail.pipe(u + dx, 0.88, v, u + dx, 1.24, v, 0.035, brass, steel)
        detail.pipe(u + dx, 1.22, v, u + dx, 1.32, v, 0.24, 0xffe4ad, glow)
      }
    }
    // Overhead pendant globe lamps hanging above each dining island
    for (const dx of [-2.1, 0, 2.1]) {
      detail.pipe(u + dx, ceilY - 0.1, v, u + dx, 2.95, v, 0.018, charcoal, steel)
      detail.pipe(u + dx, 2.84, v, u + dx, 2.96, v, 0.26, brass, steel)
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
