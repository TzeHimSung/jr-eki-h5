import * as T from 'three'
import { Batch, contact, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { signMaterial, umedaHangingSign } from '../../signage/index.ts'
import {
  LUCUA_B2_CEIL_LOCAL_Y,
  LUCUA_B2_FOODHALL_BOUNDS,
  LUCUA_B2_Y,
  inLucuaB2Well,
} from './lucuaUndergroundLinks.ts'
import {
  LUCUA_KM_SPLIT_X,
  foodHallTenants,
  type FoodHallTenant,
} from './lucuaFoodHallLayout.ts'

const pi = Math.PI
const halfPi = pi / 2

// Palette calibrated from archived LUCUA FOOD HALL & Kitchen & Market photos
const charcoal = 0x222326
const darkSteel = 0x2c2e33
const plenumDark = 0x2b2d31
const shadowBack = 0x201e1d
const aluminum = 0xc9cfd4
const concrete = 0x8e8981
const warmPlaster = 0xd8d0c3
const cream = 0xefe8db
const oakLight = 0xd2b58e
const oakWarm = 0xb98d5c
const walnut = 0x4c3323
const espresso = 0x2b1f19
const brickRed = 0x8c4736
const brass = 0xc9a15c
const copper = 0xb87043
const mintRetro = 0xb5d9c6
const leather = 0x6b3e28
const tealBadge = 0x3b9a8e
const whitePanel = 0xf4f0e8

const oakMat = new T.MeshStandardMaterial({
  roughness: 0.62,
  metalness: 0.04,
  emissive: 0x2c1d10,
  emissiveIntensity: 0.24,
})

const darkWoodMat = new T.MeshStandardMaterial({
  roughness: 0.58,
  metalness: 0.05,
  emissive: 0x1e130c,
  emissiveIntensity: 0.24,
})

const concreteMat = new T.MeshStandardMaterial({
  roughness: 0.86,
  metalness: 0.04,
  emissive: 0x2b2723,
  emissiveIntensity: 0.24,
})

const plasterMat = new T.MeshStandardMaterial({
  roughness: 0.76,
  metalness: 0.03,
  emissive: 0x3a332a,
  emissiveIntensity: 0.26,
})

const brickMat = new T.MeshStandardMaterial({
  roughness: 0.84,
  metalness: 0.04,
  emissive: 0x2d150d,
  emissiveIntensity: 0.24,
})

const ceilingPlenumMat = new T.MeshStandardMaterial({
  roughness: 0.82,
  metalness: 0.08,
  emissive: 0x1c1c1e,
  emissiveIntensity: 0.22,
})

const foilDuctMat = new T.MeshStandardMaterial({
  roughness: 0.26,
  metalness: 0.72,
  emissive: 0x2e3136,
  emissiveIntensity: 0.2,
})

const drumGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const barrelGeo = new T.CylinderGeometry(0.45, 0.45, 1, 16)
const coneShadeGeo = new T.CylinderGeometry(0.18, 0.5, 1, 12)
const donutGeo = new T.TorusGeometry(0.062, 0.028, 7, 14)

// ============================================================================
// Signage Material Helpers (all via signMaterial -> FrontSide & exact aspect)
// ============================================================================

function kitchenMarketEntranceSign(w: number, h: number) {
  return signMaterial(
    'lucua-b2-km-entrance-marquee',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1b1c1f'
      c.fillRect(0, 0, cw, ch)
      // Subtle top & bottom warm hairline rules
      c.fillStyle = '#d9b56f'
      c.fillRect(0, 0, cw, Math.max(3, ch * 0.045))
      c.fillRect(0, ch - Math.max(3, ch * 0.045), cw, Math.max(3, ch * 0.045))
      // Crisp bright white backlit KITCHEN & MARKET lettering
      label(c, 'KITCHEN & MARKET', cw * 0.5, ch * 0.42, ch * 0.52, '#ffffff', 900, 'center', cw * 0.92)
      label(c, 'H A N K Y U   O A S I S', cw * 0.5, ch * 0.81, ch * 0.19, '#dfd6c5', 600, 'center', cw * 0.86)
    },
    {
      pxPerMeter: 220,
      maxW: 1280,
      maxH: 192,
      name: 'KITCHEN & MARKET HANKYU OASIS',
      theme: 'lucua',
      texts: ['KITCHEN & MARKET', 'HANKYU OASIS'],
      role: 'lucua-foodhall-portal',
    },
  )
}

function eastThresholdSign(key: string, w: number, h: number, sub: string) {
  return signMaterial(
    key,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1a191b'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#e59a38'
      c.fillRect(0, 0, cw, Math.max(3, ch * 0.055))
      c.fillRect(0, ch - Math.max(3, ch * 0.055), cw, Math.max(3, ch * 0.055))
      // Left emblem disk matching LUCUA FOOD HALL circular mark
      const r = ch * 0.34
      const cx = ch * 0.56
      const cy = ch * 0.5
      c.strokeStyle = '#e59a38'
      c.lineWidth = Math.max(3, ch * 0.03)
      c.beginPath()
      c.arc(cx, cy, r, 0, pi * 2)
      c.stroke()
      label(c, 'FOOD', cx, cy - r * 0.18, r * 0.46, '#f6b352', 800, 'center', r * 1.7)
      label(c, 'HALL', cx, cy + r * 0.28, r * 0.46, '#f6b352', 800, 'center', r * 1.7)
      label(c, 'LUCUA FOOD HALL', cw * 0.54, ch * 0.4, ch * 0.44, '#f5a945', 850, 'center', cw * 0.78)
      label(c, sub, cw * 0.54, ch * 0.78, ch * 0.21, '#efe4cf', 600, 'center', cw * 0.78)
    },
    {
      pxPerMeter: 220,
      maxW: 1280,
      maxH: 192,
      name: `LUCUA FOOD HALL threshold ${sub}`,
      theme: 'lucua',
      texts: ['LUCUA FOOD HALL', sub],
      role: 'lucua-foodhall-threshold',
    },
  )
}

function meatFestaNeonSign(w: number, h: number) {
  return signMaterial(
    'lucua-b2-km-meat-festa-neon',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#201314'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#ff3b4e'
      c.lineWidth = Math.max(4, ch * 0.06)
      c.strokeRect(8, 8, cw - 16, ch - 16)
      // Red neon glow halo
      const g = c.createRadialGradient(cw * 0.5, ch * 0.5, ch * 0.1, cw * 0.5, ch * 0.5, cw * 0.46)
      g.addColorStop(0, 'rgba(255, 58, 78, 0.42)')
      g.addColorStop(1, 'rgba(32, 19, 20, 0)')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      label(c, 'Meat Festa', cw * 0.5, ch * 0.44, ch * 0.52, '#ff6a78', 850, 'center', cw * 0.88)
      label(c, 'STONE OVEN HAMBURG & GRILL', cw * 0.5, ch * 0.81, ch * 0.19, '#ffd7c4', 650, 'center', cw * 0.88)
    },
    {
      pxPerMeter: 240,
      maxW: 1024,
      maxH: 256,
      name: 'Kitchen & Market Meat Festa Neon',
      theme: 'alert',
      texts: ['Meat Festa', 'STONE OVEN HAMBURG & GRILL'],
      role: 'lucua-km-neon',
    },
  )
}

function kmStallPlaque(key: string, title: string, sub: string, bg: string, fg: string, w: number, h: number) {
  return signMaterial(
    key,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = fg
      c.lineWidth = Math.max(2, ch * 0.03)
      c.strokeRect(8, 8, cw - 16, ch - 16)
      label(c, title, cw * 0.5, sub ? ch * 0.42 : ch * 0.52, ch * (sub ? 0.42 : 0.48), fg, 800, 'center', cw * 0.88)
      if (sub) label(c, sub, cw * 0.5, ch * 0.77, ch * 0.21, '#dfcfba', 600, 'center', cw * 0.88)
    },
    {
      pxPerMeter: 220,
      maxW: 768,
      maxH: 256,
      name: `Kitchen & Market ${title}`,
      theme: 'lucua',
      texts: sub ? [title, sub] : [title],
      role: 'lucua-km-plaque',
    },
  )
}

function starbucksReserveSign(w: number, h: number) {
  return signMaterial(
    'lucua-b2-starbucks-reserve-fascia',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1d1815'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c89e5a'
      c.fillRect(0, ch - Math.max(4, ch * 0.06), cw, Math.max(4, ch * 0.06))
      // Minimalist Star-R reserve emblem on left
      const ex = cw * 0.11
      label(c, '★', ex, ch * 0.34, ch * 0.36, '#e2bc76', 700, 'center', ch)
      label(c, 'R', ex, ch * 0.68, ch * 0.36, '#f6ebd2', 800, 'center', ch)
      c.fillStyle = '#6b5438'
      c.fillRect(cw * 0.165, ch * 0.18, 3, ch * 0.64)
      label(c, 'STARBUCKS RESERVE® BAR', cw * 0.56, ch * 0.4, ch * 0.38, '#f7f0e2', 780, 'center', cw * 0.74)
      label(c, 'スターバックス リザーブ バー  ·  LUCUA FOOD HALL', cw * 0.56, ch * 0.76, ch * 0.2, '#d9bb84', 560, 'center', cw * 0.74)
    },
    {
      pxPerMeter: 180,
      maxW: 1280,
      maxH: 192,
      name: 'Starbucks Reserve Bar B2',
      theme: 'osc',
      texts: ['STARBUCKS RESERVE® BAR', 'スターバックス リザーブ バー'],
      role: 'lucua-starbucks-reserve',
    },
  )
}

function tenantFasciaSign(t: FoodHallTenant, w: number, h: number) {
  return signMaterial(
    `lucua-b2-tenant-${t.id}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = t.bg
      c.fillRect(0, 0, cw, ch)
      // Accent bar along bottom edge
      c.fillStyle = t.accent
      c.fillRect(0, ch - Math.max(4, ch * 0.09), cw, Math.max(4, ch * 0.09))
      label(c, t.jp, cw * 0.5, ch * 0.4, ch * 0.4, t.fg, 800, 'center', cw * 0.9)
      label(c, t.en, cw * 0.5, ch * 0.75, ch * 0.2, t.fg, 580, 'center', cw * 0.88)
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 256,
      name: `LUCUA B2 ${t.jp}`,
      theme: 'lucua',
      texts: [t.jp, t.en],
      role: 'lucua-foodhall-fascia',
    },
  )
}

function tenantMenuSign(t: FoodHallTenant, w: number, h: number) {
  const menuItems: Record<FoodHallTenant['kind'], readonly string[]> = {
    seafood: ['海鮮丼', 'お刺身定食', '焼魚定食', '天ぷら'],
    katsu: ['特選ロースかつ', 'ひれかつ御膳', '海老フライ', 'かつ丼'],
    omurice: ['チキンオムライス', 'ビーフオムライス', 'きのこオムライス', 'ハヤシ'],
    burger: ['アボカドバーガー', 'チーズバーガー', '厚切りバーガー', 'サンドウィッチ'],
    chazuke: ['鯛だし茶漬け', '炙り明太子', '国産牛 肉うどん', 'おにぎり'],
    steak: ['ビフテキ重', '肉飯重', 'ハラミステーキ', '牛タン重'],
    spice: ['スパイスカレー', 'キーマカレー', 'スパイスおでん', 'クラフトドリンク'],
    yakitori: ['炭火焼鳥', '野菜巻き串', 'つくね串', '生ビール'],
    ice: ['ポッピングシャワー', 'ストロベリー', 'キャラメルリボン', 'サンデー'],
    donut: ['オリジナル・グレーズド', 'チョコスプリンクル', 'ブリュレ', 'コーヒー'],
    fruit: ['旬のフルーツパフェ', '生搾りジュース', 'フルーツタルト', 'ゼリー'],
    tart: ['苺のフルーツタルト', 'シャインマスカット', '季節のタルト', '焼菓子'],
    tea: ['ブラックミルクティー', '烏龍ミルクティー', 'タピオカ', 'フルーツティー'],
  }
  const items = menuItems[t.kind]
  return signMaterial(
    `lucua-b2-menu-${t.id}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#25211e'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = t.accent
      c.lineWidth = Math.max(3, ch * 0.035)
      c.strokeRect(6, 6, cw - 12, ch - 12)
      label(c, t.sub, cw * 0.5, ch * 0.19, ch * 0.18, '#e8d9bc', 700, 'center', cw * 0.92)
      c.fillStyle = t.accent
      c.fillRect(cw * 0.06, ch * 0.31, cw * 0.88, Math.max(2, ch * 0.02))
      const colW = (cw * 0.92) / items.length
      items.forEach((item, i) => {
        const cx = cw * 0.04 + (i + 0.5) * colW
        c.fillStyle = '#342e29'
        c.fillRect(cx - colW * 0.44, ch * 0.38, colW * 0.88, ch * 0.52)
        c.fillStyle = t.accent
        c.beginPath()
        c.arc(cx, ch * 0.56, Math.min(colW * 0.22, ch * 0.13), 0, pi * 2)
        c.fill()
        label(c, item, cx, ch * 0.8, ch * 0.15, '#fff6e6', 650, 'center', colW * 0.82)
      })
    },
    {
      pxPerMeter: 180,
      maxW: 1024,
      maxH: 256,
      name: `LUCUA B2 Menu ${t.jp}`,
      theme: 'lucua',
      texts: [t.sub, ...items],
      role: 'lucua-foodhall-menu',
    },
  )
}

function restroomHeaderSign(w: number, h: number) {
  return signMaterial(
    'lucua-b2-km-restroom-header',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#ede8dd'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#33302c'
      c.fillRect(0, ch - Math.max(4, ch * 0.08), cw, Math.max(4, ch * 0.08))
      // Men / Women / Accessible pill badges
      const bx = cw * 0.14
      c.fillStyle = '#1f5a96'
      c.fillRect(bx - ch * 0.36, ch * 0.2, ch * 0.56, ch * 0.56)
      label(c, 'M', bx - ch * 0.08, ch * 0.5, ch * 0.36, '#ffffff', 800, 'center', ch * 0.5)
      c.fillStyle = '#c23b4b'
      c.fillRect(bx + ch * 0.32, ch * 0.2, ch * 0.56, ch * 0.56)
      label(c, 'W', bx + ch * 0.6, ch * 0.5, ch * 0.36, '#ffffff', 800, 'center', ch * 0.5)
      label(c, 'うめきた側  お手洗い・エレベーター', cw * 0.58, ch * 0.4, ch * 0.34, '#24211e', 760, 'center', cw * 0.68)
      label(c, 'Umekita-side Restrooms & Lift Alcove', cw * 0.58, ch * 0.74, ch * 0.2, '#5a534a', 580, 'center', cw * 0.68)
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 192,
      name: 'Kitchen & Market Umekita Restrooms',
      theme: 'oscLight',
      texts: ['うめきた側 お手洗い・エレベーター', 'Umekita-side Restrooms & Lift Alcove'],
      role: 'lucua-km-restroom',
    },
  )
}

// ============================================================================
// Ceiling, Perimeter Enclosure & Portals (y = 0 .. 4.52 local, world -12..-7.48)
// ============================================================================

function buildEnclosureAndCeiling(b: Batch, detail: Batch) {
  const { x0, x1, z0, z1 } = LUCUA_B2_FOODHALL_BOUNDS
  const ceilY = LUCUA_B2_CEIL_LOCAL_Y // 4.35

  // 1. Airtight opaque structural ceiling plenum (local y = 4.36 .. 4.52)
  // Partitioned precisely on the two escalator well holes so zero void peeks through.
  const xCuts = [x0, -96.04, -84.36, LUCUA_KM_SPLIT_X, -56.04, -44.36, x1]
  const zCuts = [z0, -85.76, -82.24, z1]
  for (let ix = 0; ix < xCuts.length - 1; ix++) {
    const ax = xCuts[ix],
      bx = xCuts[ix + 1]
    const cx = (ax + bx) / 2
    const w = bx - ax
    const inKm = cx < LUCUA_KM_SPLIT_X
    for (let iz = 0; iz < zCuts.length - 1; iz++) {
      const az = zCuts[iz],
        bz = zCuts[iz + 1]
      const cz = (az + bz) / 2
      const d = bz - az
      if (inLucuaB2Well(cx, cz, 0.04)) continue
      b.block(cx, ceilY + 0.09, cz, w, 0.16, d, inKm ? plenumDark : shadowBack, ceilingPlenumMat)
    }
  }

  // 2. Kitchen & Market Industrial Exposed Ceiling (x ∈ [-112, -73.8])
  // Dark structural beams (y = 4.21..4.33), silver aluminum HVAC round ducts (y = 3.96..4.20),
  // matte-black track-light rail grid (y = 3.84..3.89) & 3000K spotlights (y = 3.72..3.84).
  for (const bx of [-106.4, -99.8, -91.4, -81.2, -76.0]) {
    for (const [za, zb] of [
      [-103.8, -86.3],
      [-81.7, -64.2],
    ]) {
      const cz = (za + zb) / 2
      if (inLucuaB2Well(bx, cz, 0.45)) continue
      b.block(bx, 4.27, cz, 0.24, 0.14, zb - za, darkSteel, steel)
    }
  }

  // Main E-W crinkled-foil silver aluminum HVAC round ducts (pipes avoid coplanar box overlap)
  for (const [dz, diam, dy] of [
    [-101.0, 0.44, 4.08],
    [-96.2, 0.48, 4.06],
    [-90.2, 0.42, 4.08],
    [-79.2, 0.46, 4.06],
    [-73.2, 0.42, 4.08],
    [-67.2, 0.44, 4.08],
  ] as const) {
    detail.pipe(-111.2, dy, dz, LUCUA_KM_SPLIT_X - 0.3, dy, dz, diam, aluminum, foilDuctMat)
    // Duct collar bands every 6 m
    for (let x = -109; x <= -76; x += 6) {
      detail.pipe(x - 0.06, dy, dz, x + 0.06, dy, dz, diam + 0.05, 0x8b9196, steel)
    }
  }
  // Secondary N-S silver aluminum cross ducts (strictly outside farWest escalator well)
  for (const dx of [-105.4, -98.8, -80.4, -76.4]) {
    detail.pipe(dx, 3.96, -103.2, dx, 3.96, -86.6, 0.34, aluminum, foilDuctMat)
    detail.pipe(dx, 3.96, -81.4, dx, 3.96, -64.8, 0.34, aluminum, foilDuctMat)
  }

  // Matte-black lighting track rails + high-density 3000K track spotlights
  for (const tz of [-97.8, -93.2, -88.4, -79.8, -75.2, -70.6]) {
    b.block(-92.8, 3.86, tz, 36.2, 0.045, 0.055, charcoal, steel)
    for (let sx = -109.6; sx <= -75.4; sx += 2.6) {
      if (inLucuaB2Well(sx, tz, 0.9)) continue
      detail.pipe(sx, 3.74, tz, sx, 3.84, tz, 0.095, charcoal, steel)
      detail.block(sx, 3.725, tz, 0.075, 0.022, 0.075, 0xffe8ba, glow)
    }
  }

  // 3. East Food Hall Light Natural Timber-Slat Ceiling (x ∈ [-73.8, -16.0])
  // Large light oak veneer ceiling panels with crisp black shadow lines + 3000K recessed downlights.
  // Above Starbucks Reserve Bar (-52..-20, z <= -96.5), shift to rich dark walnut panels.
  const eastXStrips: readonly [number, number][] = [
    [-73.5, -69.2],
    [-69.0, -64.6],
    [-64.4, -60.2],
    [-60.0, -56.24],
    [-55.9, -52.2],
    [-52.0, -48.2],
    [-48.0, -44.46],
    [-44.16, -39.6],
    [-39.4, -34.8],
    [-34.6, -30.0],
    [-29.8, -25.2],
    [-25.0, -20.4],
    [-20.2, -16.56],
  ]
  const eastZStrips: readonly [number, number][] = [
    [-103.7, -98.0],
    [-97.8, -92.0],
    [-91.8, -86.05],
    [-85.65, -82.35],
    [-81.95, -76.2],
    [-76.0, -70.2],
    [-70.0, -64.3],
  ]
  for (let ix = 0; ix < eastXStrips.length; ix++) {
    const [ax, bx] = eastXStrips[ix]
    const cx = (ax + bx) / 2
    const w = bx - ax
    for (let iz = 0; iz < eastZStrips.length; iz++) {
      const [az, bz] = eastZStrips[iz]
      const cz = (az + bz) / 2
      const d = bz - az
      if (inLucuaB2Well(cx, cz, 0.25)) continue
      const inReserve = cx >= -52.2 && cx <= -19.8 && cz <= -96.4
      b.block(cx, 4.25, cz, w, 0.12, d, inReserve ? walnut : oakLight, inReserve ? darkWoodMat : oakMat)
      // Recessed warm 3000K downlight fixtures (2 per panel, cleanly below panel bottom 4.19)
      for (const sx of [-0.26, 0.26]) {
        const lx = cx + sx * w
        if (inLucuaB2Well(lx, cz, 0.6)) continue
        detail.pipe(lx, 4.165, cz, lx, 4.185, cz, 0.24, inReserve ? brass : charcoal, steel)
        detail.pipe(lx, 4.15, cz, lx, 4.165, cz, 0.16, 0xffefcb, glow)
      }
    }
  }

  // 4. Full Visual Perimeter Walls (West, North, South — East x = -16 strictly OPEN!)
  // West wall (x = -112)
  b.block(x0 - 0.14, 2.22, (z0 + z1) / 2, 0.24, 4.44, z1 - z0 + 0.52, concrete, concreteMat)
  b.block(x0 + 0.015, 0.13, (z0 + z1) / 2, 0.03, 0.24, z1 - z0 - 0.12, charcoal, steel)

  // North wall (z = -104), split cleanly at Kitchen & Market threshold
  b.block((x0 + LUCUA_KM_SPLIT_X) / 2, 2.22, z0 - 0.14, LUCUA_KM_SPLIT_X - x0, 4.44, 0.24, concrete, concreteMat)
  b.block((LUCUA_KM_SPLIT_X + x1) / 2, 2.22, z0 - 0.14, x1 - LUCUA_KM_SPLIT_X, 4.44, 0.24, warmPlaster, plasterMat)

  // South wall (z = -64), split cleanly at Kitchen & Market threshold
  b.block((x0 + LUCUA_KM_SPLIT_X) / 2, 2.22, z1 + 0.14, LUCUA_KM_SPLIT_X - x0, 4.44, 0.24, 0x8f877d, concreteMat)
  b.block((LUCUA_KM_SPLIT_X + x1) / 2, 2.22, z1 + 0.14, x1 - LUCUA_KM_SPLIT_X, 4.44, 0.24, warmPlaster, plasterMat)

  // 5. East Open Threshold Header Beam at x = -16.32 (100% open below y = 3.68, zero overlap with Barchica x >= -16)
  const eastBeamX = -16.32
  b.block(eastBeamX, 4.0, (z0 + z1) / 2, 0.24, 0.64, z1 - z0 - 0.16, charcoal, steel)
  b.block(eastBeamX, 3.67, (z0 + z1) / 2, 0.28, 0.02, z1 - z0 - 0.22, brass, steel)
  // Wall-flush framing pilasters at extreme north & south ends only (zero walkway intrusion)
  b.block(eastBeamX, 1.83, z0 + 0.16, 0.28, 3.64, 0.28, charcoal, steel)
  b.block(eastBeamX, 1.83, z1 - 0.16, 0.28, 3.64, 0.28, charcoal, steel)
  // West-facing LUCUA FOOD HALL header signs along north & south corridors
  const eastSignN = eastThresholdSign('lucua-b2-east-thresh-n', 5.6, 0.54, 'ルクア フードホール · RESERVE BAR & SWEETS')
  const eastSignS = eastThresholdSign('lucua-b2-east-thresh-s', 5.6, 0.54, 'ルクア フードホール · DINING & KITCHEN')
  b.wall(eastBeamX - 0.145, 4.0, -93.6, 5.6, 0.54, -halfPi, eastSignN)
  b.wall(eastBeamX - 0.145, 4.0, -73.8, 5.6, 0.54, -halfPi, eastSignS)

  // 6. KITCHEN & MARKET / HANKYU OASIS Grand Entrance Portal Beam (x = -73.8, 01.jpg)
  // Beam spans from north perimeter wall pilaster (-103.92) to SW restaurant row fascia (-69.44)
  // so zero freestanding piers intrude into walkable aisles.
  const kmBeamX = LUCUA_KM_SPLIT_X
  b.block(kmBeamX, 4.0, -86.68, 0.28, 0.64, 34.48, charcoal, steel)
  b.block(kmBeamX, 3.67, -86.68, 0.32, 0.02, 34.28, warm, glow)
  // North wall-flush concrete pilaster tucked strictly inside the north perimeter wall margin (z <= -103.72)
  b.block(kmBeamX, 1.83, z0 + 0.16, 0.28, 3.64, 0.24, concrete, concreteMat)
  // Giant backlit KITCHEN & MARKET / HANKYU OASIS sign facing east (approaching from Food Hall) & west
  const kmHeader = kitchenMarketEntranceSign(7.6, 0.58)
  b.wall(kmBeamX + 0.165, 3.99, -84.0, 7.6, 0.58, halfPi, kmHeader)
  b.wall(kmBeamX - 0.165, 3.99, -84.0, 7.6, 0.58, -halfPi, kmHeader)

  // Subtle dark charcoal stone threshold inlay strip at x = -73.8 (matching 01.jpg hex-to-flagstone border)
  b.block(kmBeamX, 0.012, -86.55, 0.34, 0.012, 34.1, 0x383634, solid)
}

// ============================================================================
// KITCHEN & MARKET Interior Setpieces (x <= -74, matching 01~06.jpg)
// ============================================================================

function buildKitchenAndMarket(b: Batch, detail: Batch) {
  // 1. NW うめきた側 Restroom & Lift Alcove (x ∈ [-112, -104.6], z ∈ [-104, -98.4])
  b.block(-108.3, 2.1, -101.2, 7.36, 4.18, 5.56, warmPlaster, plasterMat)
  // South-facing wood-slat restroom portal screen + header sign
  for (let x = -111.5; x <= -105.1; x += 0.32) {
    b.block(x, 1.65, -98.36, 0.1, 3.26, 0.08, oakWarm, oakMat)
  }
  // Recessed dark men/women doorway portals on south face
  b.block(-109.6, 1.26, -98.4, 1.6, 2.5, 0.1, 0x2c2b2c, steel)
  b.block(-106.8, 1.26, -98.4, 1.6, 2.5, 0.1, 0x2c2b2c, steel)
  b.block(-108.3, 3.55, -98.32, 6.8, 0.68, 0.16, cream, plasterMat)
  b.wall(-108.3, 3.55, -98.21, 6.5, 0.58, 0, restroomHeaderSign(6.5, 0.58))
  // Minimalist cream ceiling hanging sign over north market aisle (matching 03.jpg top center)
  umedaHangingSign(b, {
    x: -98.0,
    y: 3.24,
    z: -96.8,
    w: 3.0,
    h: 0.62,
    rot: halfPi,
    ceilingY: LUCUA_B2_CEIL_LOCAL_Y,
    theme: 'oscLight',
    name: 'Kitchen & Market Umekita Restroom Sign',
    front: {
      jp: 'うめきた側  お手洗い・EV',
      en: 'Umekita-side Restrooms · Lift',
      icons: ['restroom', 'elevator'],
      arrow: 'up',
    },
    back: {
      jp: 'キッチン＆マーケット · バルチカ',
      en: 'Kitchen & Market · Food Hall',
      floor: 'B2',
      arrow: 'up',
    },
  })

  // 2. North Kitchen Row — Brick Meat Festa Stone-Oven Hearth (-101..-87, z ∈ [-104, -99.4], 03.jpg)
  // Back-of-house shell recessed cleanly to z ∈ [-103.95, -101.70] so chefs at z = -100.8 stand visibly behind counter
  b.block(-94.0, 2.08, -102.825, 13.9, 4.14, 2.25, 0x3b3530, concreteMat)
  // Side return walls enclosing the Meat Festa open kitchen bay
  b.block(-100.9, 2.08, -100.55, 0.16, 4.12, 2.2, 0x3b3530, concreteMat)
  b.block(-87.08, 2.08, -100.55, 0.16, 4.12, 2.2, 0x3b3530, concreteMat)
  // Prominent red-brick stone oven masonry on back wall behind the chef (-97.2..-90.8)
  b.block(-94.0, 1.85, -102.02, 6.2, 3.6, 1.0, brickRed, brickMat)
  // Cast-iron stone-oven hearth opening + glowing amber embers inside
  b.block(-94.0, 1.48, -101.48, 2.4, 0.96, 0.16, 0x1a191a, steel)
  b.block(-94.0, 1.24, -101.38, 1.9, 0.26, 0.06, 0xff8c32, glow)
  // Black "Stone Oven HAMBURG STEAK" plaque directly above oven
  const ovenPlaque = kmStallPlaque('km-stone-oven', 'Stone Oven', 'HAMBURG STEAK & GRILL', '#1c1b1d', '#fff4df', 3.4, 0.66)
  b.block(-94.0, 2.38, -101.46, 3.56, 0.74, 0.14, charcoal, steel)
  b.wall(-94.0, 2.38, -101.36, 3.4, 0.66, 0, ovenPlaque)
  // Brushed stainless steel exhaust hoods above hearth & chef line
  b.block(-94.0, 3.52, -101.0, 13.4, 0.78, 1.8, 0xa8aeb2, steel)
  // Stacked split oak firewood log cubbies suspended above counter (iconic detail from 03.jpg!)
  for (const fx of [-98.8, -96.2, -91.8, -89.2]) {
    b.block(fx, 2.9, -99.65, 2.1, 0.84, 0.52, walnut, darkWoodMat)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        const lx = fx - 0.8 + c * 0.32
        const ly = 2.64 + r * 0.24
        detail.pipe(lx, ly, -99.9, lx, ly, -99.36, 0.16, (r + c) % 2 ? 0xa97a49 : 0x855a33, oakMat)
      }
    }
  }
  // Warm rustic wood service counter along entire Meat Festa front (z = -99.4)
  b.block(-94.0, 0.54, -99.78, 13.6, 1.06, 0.74, walnut, darkWoodMat)
  b.block(-94.0, 1.1, -99.74, 13.66, 0.07, 0.82, oakWarm, oakMat)
  b.block(-94.0, 0.12, -99.38, 13.5, 0.22, 0.06, charcoal, steel)
  // Rows of sauce bottles & menu samples along the rustic counter
  for (let x = -100.2; x <= -87.8; x += 0.42) {
    const col = Math.abs(Math.round(x * 3)) % 3 === 0 ? 0xa83226 : Math.abs(Math.round(x * 3)) % 2 === 0 ? 0xc87d2e : 0x3b5c34
    detail.pipe(x, 1.14, -99.55, x, 1.44, -99.55, 0.09, col, solid)
  }
  // Glowing red neon "Meat Festa" marquee projecting proudly at top front
  b.block(-94.0, 3.45, -99.36, 4.4, 0.96, 0.16, 0x221415, steel)
  b.wall(-94.0, 3.45, -99.25, 4.2, 0.86, 0, meatFestaNeonSign(4.2, 0.86))

  // 3. North-East Fresh Deli Open Kitchens (-87..-75, z ∈ [-104, -99.4], 03.jpg background)
  // Back wall recessed cleanly to z ∈ [-103.95, -101.70] leaving open service aisle for chefs
  b.block(-81.0, 2.08, -102.825, 11.9, 4.14, 2.25, 0x4b433b, concreteMat)
  b.block(-75.1, 2.08, -100.55, 0.16, 4.12, 2.2, 0x4b433b, concreteMat)
  b.block(-81.0, 3.74, -100.55, 11.6, 0.34, 2.2, 0x38322d, concreteMat)
  b.block(-81.0, 0.54, -99.78, 11.6, 1.06, 0.74, oakWarm, oakMat)
  b.block(-81.0, 1.1, -99.74, 11.66, 0.07, 0.82, cream, solid)
  const deliStalls: readonly [string, string, number][] = [
    ['SAKANA', 'FRESH SEAFOOD DELI', -84.9],
    ['TAMAGO DELI', 'OMELETTE & BENTO', -81.0],
    ['MARKET DELI', 'ROAST & SALAD', -77.1],
  ]
  for (const [idx, [title, sub, sx]] of deliStalls.entries()) {
    const mat = kmStallPlaque(`km-deli-${idx}`, title, sub, '#222120', '#fff4dc', 3.3, 0.64)
    b.block(sx, 3.35, -99.42, 3.46, 0.72, 0.14, charcoal, steel)
    b.wall(sx, 3.35, -99.32, 3.3, 0.64, 0, mat)
    b.block(sx, 2.94, -99.44, 3.2, 0.05, 0.08, warm, glow)
    // Pendant cone lamps inside each deli pass
    for (const dx of [-1.0, 1.0]) {
      detail.pipe(sx + dx, 2.45, -99.62, sx + dx, 2.9, -99.62, 0.02, charcoal, steel)
      detail.block(sx + dx, 2.38, -99.62, 0.28, 0.18, 0.28, charcoal, steel, 0, 0, 0, coneShadeGeo)
      detail.block(sx + dx, 2.27, -99.62, 0.14, 0.06, 0.14, 0xffe8b8, glow)
    }
  }

  // 4. Refrigerated Meat & Charcuterie Chilled Island (x ∈ [-99.5, -89.0], z ∈ [-94.6, -91.4], 03.jpg)
  const mcX = -94.25,
    mcZ = -93.0,
    mcW = 10.4,
    mcD = 3.12
  b.block(mcX, 0.12, mcZ, mcW - 0.16, 0.22, mcD - 0.16, charcoal, steel)
  b.block(mcX, 0.59, mcZ, mcW, 0.72, mcD, oakWarm, oakMat)
  b.block(mcX, 0.98, mcZ, mcW - 0.12, 0.06, mcD - 0.12, 0xbec4c8, steel)
  // Glass chilled case canopy + bright interior lighting
  b.block(mcX, 1.24, mcZ, mcW - 0.18, 0.44, mcD - 0.2, 0xcbe2e8, glass)
  b.block(mcX, 1.44, mcZ, mcW - 0.26, 0.04, 0.16, 0xfff5e0, glow)
  // Colorful meat & charcuterie trays arrayed inside
  for (let ix = 0; ix < 14; ix++) {
    for (const sz of [-0.72, 0.72]) {
      const tx = mcX - mcW / 2 + 0.56 + ix * 0.72
      const col = [0xb83a34, 0xd87662, 0xc44c3c, 0xdfc29a, 0x9b302b][(ix + (sz > 0 ? 2 : 0)) % 5]
      detail.block(tx, 1.05, mcZ + sz, 0.58, 0.07, 0.96, 0x262425, solid)
      detail.block(tx, 1.1, mcZ + sz, 0.48, 0.05, 0.82, col, solid)
    }
  }
  // Front woven bottle-display racks attached to chiller skirt (03.jpg)
  for (const sz of [-1, 1]) {
    for (const dx of [-3.2, 0, 3.2]) {
      b.block(mcX + dx, 0.56, mcZ + sz * (mcD / 2 + 0.12), 1.8, 0.34, 0.2, 0xa87c49, oakMat)
      for (let i = -3; i <= 3; i++) {
        detail.pipe(mcX + dx + i * 0.22, 0.74, mcZ + sz * (mcD / 2 + 0.12), mcX + dx + i * 0.22, 0.98, mcZ + sz * (mcD / 2 + 0.12), 0.08, i % 2 ? 0xc23c2a : 0xdba038, solid)
      }
    }
  }
  contact(b, mcX, 0.008, mcZ, mcW + 0.7, mcD + 0.7)

  // 5. Curved Produce Chiller & NUTREE Bulk Nut Tower + Concrete Column (x ∈ [-85.2, -77.5], z ∈ [-94.6, -91.0], 02.jpg)
  // East produce chiller (-82.6..-77.6)
  const prX = -80.1,
    prZ = -92.8,
    prW = 4.9,
    prD = 3.4
  b.block(prX, 0.12, prZ, prW - 0.16, 0.22, prD - 0.16, charcoal, steel)
  b.block(prX, 0.59, prZ, prW, 0.72, prD, oakWarm, oakMat)
  b.block(prX, 1.02, prZ, prW - 0.16, 0.12, prD - 0.2, 0x353736, steel)
  // Fresh colorful produce crates (leafy greens, tomatoes, citrus oranges, peppers)
  const produceColors = [0x4c8c3a, 0xd43b2a, 0xef8b22, 0x6ea842, 0xe8c538, 0x3d7232, 0xbf2f26]
  for (let ix = 0; ix < 7; ix++) {
    for (let iz = 0; iz < 3; iz++) {
      const px = prX - prW / 2 + 0.45 + ix * 0.66
      const pz = prZ - 1.05 + iz * 1.05
      const col = produceColors[(ix + iz * 2) % produceColors.length]
      detail.block(px, 1.15, pz, 0.56, 0.16, 0.86, 0x3a2f26, solid)
      for (let k = 0; k < 4; k++) {
        detail.dot(px + (k % 2 ? 0.12 : -0.12), 1.28, pz + (k > 1 ? 0.18 : -0.18), 0.22, 0.18, 0.22, col, solid, true)
      }
    }
  }
  // Overhead hanging oak basket shelf above produce chiller (02.jpg right)
  // Shortened to w = 3.5 (x ∈ [-81.85, -78.35]) for crisp separation from the NUTREE medallion
  for (const sx of [-1.52, 1.52]) {
    detail.pipe(prX + sx, 2.72, prZ, prX + sx, 4.18, prZ, 0.04, charcoal, steel)
  }
  b.block(prX, 2.68, prZ, 3.5, 0.08, 0.72, oakWarm, oakMat)
  // Neat woven cylindrical market baskets & wooden produce crates perched on the oak shelf
  for (let i = -2; i <= 2; i++) {
    const bx = prX + i * 0.66
    if (i % 2 === 0) {
      // Round woven wicker market basket with rolled top rim
      detail.block(bx, 2.845, prZ, 0.38, 0.24, 0.38, 0xc4975e, oakMat, 0, 0, 0, drumGeo)
      detail.block(bx, 2.965, prZ, 0.42, 0.04, 0.42, 0x9f723e, oakMat, 0, 0, 0, drumGeo)
    } else {
      // Slatted oak display crate with neat herb box accent inside
      detail.block(bx, 2.825, prZ, 0.46, 0.2, 0.38, 0x8f6239, oakMat)
      detail.block(bx, 2.945, prZ, 0.38, 0.036, 0.3, 0x4b7438, solid)
    }
  }

  // West NUTREE cylindrical bulk-nut & dried-fruit pavilion (-83.9, -92.8, 02.jpg left)
  const nuX = -83.9,
    nuZ = -92.8
  b.block(nuX, 0.56, nuZ, 2.35, 1.08, 2.35, oakWarm, oakMat, 0, 0, 0, drumGeo)
  b.block(nuX, 1.24, nuZ, 1.78, 0.38, 1.78, oakLight, oakMat, 0, 0, 0, drumGeo)
  b.block(nuX, 1.68, nuZ, 1.22, 0.48, 1.22, 0xd49c4b, solid, 0, 0, 0, drumGeo)
  // Ring of transparent bulk-nut jars & colorful dried fruits
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * pi * 2
    const jx = nuX + Math.cos(a) * 0.96
    const jz = nuZ + Math.sin(a) * 0.96
    const col = [0xd6963a, 0x8f4e2b, 0xc44835, 0x628238, 0xe2ba5c][i % 5]
    detail.pipe(jx, 1.12, jz, jx, 1.48, jz, 0.22, col, solid)
  }
  // Overhead NUTREE canopy ring + cleanly framed front/back plaques
  b.block(nuX, 2.68, nuZ, 2.2, 0.36, 2.2, cream, plasterMat, 0, 0, 0, drumGeo)
  const nutreeSign = kmStallPlaque('km-nutree', 'NUTREE', 'NUTS & DRIED FRUIT', '#f2ebdc', '#383028', 1.44, 0.34)
  b.block(nuX, 2.68, nuZ + 1.11, 1.5, 0.36, 0.04, cream, plasterMat)
  b.wall(nuX, 2.68, nuZ + 1.155, 1.44, 0.34, 0, nutreeSign)
  b.block(nuX, 2.68, nuZ - 1.11, 1.5, 0.36, 0.04, cream, plasterMat)
  b.wall(nuX, 2.68, nuZ - 1.155, 1.44, 0.34, pi, nutreeSign)
  detail.pipe(nuX, 2.86, nuZ, nuX, 4.18, nuZ, 0.05, charcoal, steel)
  // Signature teal circular medallion hanging clearly separated above NUTREE & oak shelf (02.jpg)
  const medX = -82.38,
    medY = 3.38
  detail.pipe(medX, medY + 0.32, nuZ, medX, 4.18, nuZ, 0.028, charcoal, steel)
  detail.block(medX, medY, nuZ, 0.66, 0.05, 0.66, cream, steel, 0, halfPi, 0, drumGeo)
  detail.block(medX, medY, nuZ, 0.58, 0.08, 0.58, tealBadge, solid, 0, halfPi, 0, drumGeo)
  contact(b, -81.35, 0.008, -92.8, 8.2, 4.2)

  // 6. West Grocery Wall & South Self-Serve Microwave Counter + Pantry (04.jpg & 05.jpg)
  // West tall dark-iron supermarket shelves (x ∈ [-112, -108.8], z ∈ [-94.6, -64.0])
  b.block(-110.4, 1.56, -79.3, 3.1, 3.1, 30.4, 0x2c2826, darkWoodMat)
  for (let z = -93.6; z <= -66.0; z += 2.6) {
    // Vertical matte-black gondola uprights
    b.block(-108.92, 1.55, z, 0.09, 3.04, 0.1, charcoal, steel)
    // Warm oak shelving decks stocked with bright grocery packages
    for (let sy = 0.52; sy <= 2.45; sy += 0.48) {
      b.block(-109.18, sy, z + 1.25, 0.52, 0.05, 2.38, oakWarm, oakMat)
      for (let k = 0; k < 5; k++) {
        const gz = z + 0.32 + k * 0.46
        const col = [0xd64834, 0xe8b53e, 0x3b7650, 0xf2ead8, 0x2e5888][(k + Math.round(sy * 3)) % 5]
        detail.block(-109.06, sy + 0.16, gz, 0.24, 0.26, 0.34, col, solid)
      }
    }
    b.block(-108.9, 2.88, z + 1.25, 0.06, 0.04, 2.2, warm, glow)
  }

  // South-West Self-Serve Station with Mint-Green Retro Microwave (x ∈ [-108.8, -94.0], z ∈ [-67.8, -64.0], 04.jpg left!)
  b.block(-101.4, 1.38, -65.9, 14.7, 2.74, 3.7, 0x3a322b, darkWoodMat)
  b.block(-101.4, 0.52, -67.35, 14.5, 1.02, 0.84, oakWarm, oakMat)
  b.block(-101.4, 1.05, -67.32, 14.56, 0.06, 0.9, oakLight, oakMat)
  // Iconic mint-green retro microwaves + stainless condiment & tray stations (04.jpg left)
  for (const mx of [-106.2, -103.6, -98.8]) {
    b.block(mx, 1.26, -67.3, 0.68, 0.36, 0.46, mintRetro, steel)
    b.block(mx - 0.08, 1.26, -67.55, 0.42, 0.24, 0.04, 0x252a2b, steel)
    // Chrome handle & control dial
    detail.block(mx + 0.22, 1.26, -67.55, 0.08, 0.24, 0.04, 0xd8dce0, steel)
  }
  const selfSign = kmStallPlaque('km-self-serve', 'SELF-SERVE & BEVERAGE', 'MICROWAVE · WATER · TRAYS', '#2a241f', '#f4ead7', 4.6, 0.54)
  b.wall(-101.4, 2.28, -67.78, 4.6, 0.54, pi, selfSign)

  // South-East Pantry & Bakery Shelves (x ∈ [-94.0, -74.0], z ∈ [-67.8, -64.0])
  b.block(-84.0, 1.38, -65.9, 19.9, 2.74, 3.7, 0x3a322b, darkWoodMat)
  for (let x = -93.2; x <= -75.2; x += 3.0) {
    b.block(x, 1.38, -67.68, 0.1, 2.7, 0.1, charcoal, steel)
    for (let sy = 0.56; sy <= 2.1; sy += 0.52) {
      b.block(x + 1.45, sy, -67.42, 2.78, 0.05, 0.54, oakWarm, oakMat)
      for (let k = 0; k < 5; k++) {
        const col = [0xd89e48, 0xc8402e, 0xe8d9b8, 0x4b7a48, 0x7b4c2e][(k + Math.abs(Math.round(x))) % 5]
        detail.block(x + 0.42 + k * 0.52, sy + 0.17, -67.54, 0.36, 0.28, 0.24, col, solid)
      }
    }
  }
  const pantrySign = kmStallPlaque('km-pantry', 'MARKET GROCERY & BAKERY', 'IMPORTED FOODS · SWEETS · WINE', '#2a241f', '#f4ead7', 5.2, 0.54)
  b.wall(-84.0, 2.42, -67.78, 5.2, 0.54, pi, pantrySign)

  // 7. Market Central Wine & Draft Bar with Suspended Overhead Bottle Rack (x ∈ [-104.6, -98.6], z ∈ [-77.4, -73.4], 04.jpg)
  // Hollow perimeter bar counter enclosing an open center bartender well at (-101.6, -75.4)
  const barX = -101.6,
    barZ = -75.4,
    barW = 5.6,
    barD = 3.2,
    barT = 0.68
  // North & South counter runs
  for (const sz of [-1, 1]) {
    const cz = barZ + sz * (barD / 2 - barT / 2)
    b.block(barX, 0.11, cz, barW - 0.14, 0.2, barT - 0.12, charcoal, steel)
    b.block(barX, 0.58, cz, barW - 0.08, 0.74, barT - 0.06, oakWarm, oakMat)
    b.block(barX, 1.0, cz, barW, 0.08, barT + 0.06, cream, solid)
    b.block(barX, 0.93, barZ + sz * (barD / 2 + 0.02), barW - 0.1, 0.035, 0.04, warm, glow)
  }
  // West & East counter ends connecting smoothly inside N/S spans (zero coplanar overlap)
  const innerD = barD - barT * 2 - 0.08
  for (const sx of [-1, 1]) {
    const cx = barX + sx * (barW / 2 - barT / 2)
    b.block(cx, 0.11, barZ, barT - 0.12, 0.2, innerD, charcoal, steel)
    b.block(cx, 0.58, barZ, barT - 0.06, 0.74, innerD, oakWarm, oakMat)
    b.block(cx, 1.0, barZ, barT + 0.06, 0.08, innerD - 0.04, cream, solid)
  }
  // 4 black-steel corner stanchions + suspended overhead oak & black-steel wine-bottle rack (04.jpg!)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.pipe(
        barX + sx * (barW / 2 - 0.42),
        1.05,
        barZ + sz * (barD / 2 - 0.42),
        barX + sx * (barW / 2 - 0.42),
        2.96,
        barZ + sz * (barD / 2 - 0.42),
        0.075,
        charcoal,
        steel,
      )
    }
  }
  b.block(barX, 2.52, barZ, barW - 0.5, 0.07, barD - 0.7, oakLight, oakMat)
  b.block(barX, 2.94, barZ, barW - 0.3, 0.1, barD - 0.5, charcoal, steel)
  // Bottles arrayed along the overhead rack & perimeter counter tops
  for (let i = -5; i <= 5; i++) {
    const col = [0x355e3c, 0x8d4c24, 0xc7923a, 0x5c2428][Math.abs(i) % 4]
    detail.pipe(barX + i * 0.42, 2.56, barZ - 0.45, barX + i * 0.42, 2.86, barZ - 0.45, 0.085, col, solid)
    detail.pipe(barX + i * 0.42, 2.56, barZ + 0.45, barX + i * 0.42, 2.86, barZ + 0.45, 0.085, col, solid)
    if (i % 2 === 0) detail.pipe(barX + i * 0.42, 1.05, barZ - 1.24, barX + i * 0.42, 1.42, barZ - 1.24, 0.095, col, solid)
  }
  // Matte-black dome pendant lamps above bar (04.jpg)
  for (const dx of [-1.6, 0, 1.6]) {
    detail.pipe(barX + dx, 3.0, barZ, barX + dx, 4.12, barZ, 0.02, charcoal, steel)
    detail.block(barX + dx, 3.06, barZ, 0.38, 0.22, 0.38, charcoal, steel, 0, 0, 0, coneShadeGeo)
    detail.block(barX + dx, 2.94, barZ, 0.2, 0.06, 0.2, 0xffe8b8, glow)
  }
  contact(b, barX, 0.008, barZ, barW + 0.8, barD + 0.8)

  // 8. Oak Wine-Barrel High Tables & Black-Iron Bar Stools (x ∈ [-94.8, -88.2], z ∈ [-77.4, -73.4], 04.jpg & 06.jpg)
  const barrelSpots: readonly [number, number][] = [
    [-93.2, -76.2],
    [-89.8, -76.2],
    [-93.2, -74.5],
    [-89.8, -74.5],
  ]
  for (const [bx, bz] of barrelSpots) {
    // Oak stave wine barrel body (0.01..0.96) + 4 dark-iron barrel hoops
    b.block(bx, 0.485, bz, 0.72, 0.95, 0.72, 0x8e5d33, oakMat, 0, 0, 0, barrelGeo)
    for (const hy of [0.16, 0.38, 0.62, 0.84]) {
      detail.block(bx, hy, bz, 0.75, 0.045, 0.75, charcoal, steel, 0, 0, 0, barrelGeo)
    }
    // Pale natural oak circular high tabletop
    b.block(bx, 0.99, bz, 1.08, 0.055, 1.08, oakLight, oakMat, 0, 0, 0, drumGeo)
    // 4 matte-black square-frame iron stools with dark walnut seats & wire baskets
    for (const [sx, sz] of [
      [-0.78, 0],
      [0.78, 0],
      [0, -0.78],
      [0, 0.78],
    ]) {
      const x = bx + sx,
        z = bz + sz
      for (const [lx, lz] of [
        [-0.14, -0.14],
        [0.14, -0.14],
        [-0.14, 0.14],
        [0.14, 0.14],
      ]) {
        detail.pipe(x + lx, 0.01, z + lz, x + lx, 0.68, z + lz, 0.028, charcoal, steel)
      }
      detail.block(x, 0.7, z, 0.36, 0.04, 0.36, walnut, darkWoodMat)
      // Under-seat bag basket frame
      detail.block(x, 0.24, z, 0.26, 0.025, 0.26, darkSteel, steel)
    }
    // Matte-black dome pendant lamp suspended over each barrel table
    detail.pipe(bx, 2.88, bz, bx, 4.12, bz, 0.02, charcoal, steel)
    detail.block(bx, 2.82, bz, 0.36, 0.22, 0.36, charcoal, steel, 0, 0, 0, coneShadeGeo)
    detail.block(bx, 2.7, bz, 0.18, 0.06, 0.18, 0xffe8b8, glow)
    contact(b, bx, 0.008, bz, 1.65, 1.65)
  }

  // 9. Circular 2-Tier Wood Snack Display ("おやつマーケット") w/ Galvanized Buckets + Concrete Mesh Column (05.jpg!)
  // Located inside kmSnackIsland (x ∈ [-84.2, -76.6], z ∈ [-77.4, -73.0])
  for (const [idx, [sx, sz]] of [
    [-82.45, -75.25],
    [-79.85, -75.15],
  ].entries()) {
    // Center timber pedestal + lower circular oak rim tier (Ø 2.15 m)
    b.block(sx, 0.42, sz, 0.78, 0.82, 0.78, walnut, darkWoodMat, 0, 0, 0, drumGeo)
    b.block(sx, 0.88, sz, 2.16, 0.18, 2.16, oakWarm, oakMat, 0, 0, 0, drumGeo)
    // Upper white-rimmed circular tier (Ø 1.32 m)
    b.block(sx, 1.08, sz, 0.48, 0.26, 0.48, walnut, darkWoodMat, 0, 0, 0, drumGeo)
    b.block(sx, 1.26, sz, 1.34, 0.12, 1.34, whitePanel, solid, 0, 0, 0, drumGeo)
    // Ring of 8 metallic silver galvanized steel snack buckets underneath the lower tier (05.jpg!)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * pi * 2 + idx * 0.4
      const gx = sx + Math.cos(a) * 0.84
      const gz = sz + Math.sin(a) * 0.84
      detail.block(gx, 0.38, gz, 0.42, 0.74, 0.42, 0xa8b0b6, steel, 0, 0, 0, drumGeo)
      detail.block(gx, 0.75, gz, 0.44, 0.03, 0.44, 0xd4dae0, steel, 0, 0, 0, drumGeo)
    }
    // Bright colorful snack bags piled on both circular tiers
    const snackColors = [0xe24234, 0xf2bf30, 0x368c52, 0xde6ba0, 0x3578c4, 0xf5842a]
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * pi * 2
      detail.block(sx + Math.cos(a) * 0.82, 1.04, sz + Math.sin(a) * 0.82, 0.24, 0.18, 0.16, snackColors[k % snackColors.length], solid, a)
    }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * pi * 2
      detail.block(sx + Math.cos(a) * 0.42, 1.39, sz + Math.sin(a) * 0.42, 0.2, 0.16, 0.14, snackColors[(k + 2) % snackColors.length], solid, a)
    }
    // Small black "おやつマーケット" wooden riser plaque at top center
    const oyatsu = kmStallPlaque(`km-oyatsu-${idx}`, 'おやつマーケット', 'SNACK MARKET', '#201e1d', '#fff4dc', 0.92, 0.34)
    b.block(sx, 1.66, sz, 0.96, 0.38, 0.12, charcoal, steel)
    b.wall(sx, 1.66, sz + 0.085, 0.92, 0.34, 0, oyatsu)
    b.wall(sx, 1.66, sz - 0.085, 0.92, 0.34, pi, oyatsu)
    contact(b, sx, 0.008, sz, 2.7, 2.7)
  }

  // Raw board-formed concrete column wrapped on all 4 sides with wire-mesh snack racks (05.jpg right!)
  const colX = -77.35,
    colZ = -75.2
  b.block(colX, 2.18, colZ, 0.86, 4.32, 0.86, concrete, concreteMat)
  b.block(colX, 0.16, colZ, 1.18, 0.3, 1.18, oakWarm, oakMat)
  // 4-sided black iron wire-mesh retail display racks wrapping the concrete column
  for (const s of [-1, 1]) {
    b.block(colX + s * 0.52, 1.46, colZ, 0.06, 2.24, 0.92, charcoal, steel)
    b.block(colX, 1.46, colZ + s * 0.52, 0.92, 2.24, 0.06, charcoal, steel)
    for (let r = 0; r < 5; r++) {
      const py = 0.58 + r * 0.42
      for (let c = -1; c <= 1; c++) {
        const ink = [0xe8b942, 0xd44532, 0x457c4b, 0xf2e4c6, 0x3b6796][(r + c + 4) % 5]
        detail.block(colX + s * 0.58, py, colZ + c * 0.28, 0.08, 0.26, 0.22, ink, solid)
        detail.block(colX + c * 0.28, py, colZ + s * 0.58, 0.22, 0.26, 0.08, ink, solid)
      }
    }
  }
}

// ============================================================================
// East Half of B2F West Wing — Starbucks Reserve, Restaurants & Dessert Island
// ============================================================================

function buildStarbucksReserveBar(b: Batch, detail: Batch) {
  // North-Mid Anchor: x ∈ [-52.0, -20.0], z ∈ [-104.0, -97.6], facing South (+Z)
  const x0 = -52.0,
    x1 = -20.0,
    z0 = -104.0,
    z1 = -97.6
  const cx = (x0 + x1) / 2 // -36.0
  const w = x1 - x0 // 32.0

  // Deep espresso-walnut back wall & dark architectural ceiling soffit inside Reserve Bar
  b.block(cx, 2.06, z0 + 1.5, w - 0.16, 4.1, 2.8, espresso, darkWoodMat)
  // Matte-black steel framing columns along front portal (every 8 m)
  for (const px of [-51.85, -44.0, -36.0, -28.0, -20.15]) {
    b.block(px, 2.05, z1 - 0.18, 0.26, 4.08, 0.34, charcoal, steel)
  }
  // End return enclosures (west & east)
  b.block(x0 + 0.14, 2.05, (z0 + z1) / 2, 0.24, 4.08, z1 - z0 - 0.24, walnut, darkWoodMat)
  b.block(x1 - 0.14, 2.05, (z0 + z1) / 2, 0.24, 4.08, z1 - z0 - 0.24, walnut, darkWoodMat)

  // Overhead dark walnut & black-steel Reserve Bar header fascia (y = 3.16..4.08)
  b.block(cx, 3.62, z1 - 0.28, w - 0.08, 0.92, 0.44, 0x1d1815, darkWoodMat)
  b.block(cx, 3.13, z1 - 0.22, w - 0.4, 0.045, 0.14, 0xffdf9e, glow)
  const reserveMat = starbucksReserveSign(13.6, 0.78)
  b.wall(cx, 3.62, z1 - 0.035, 13.6, 0.78, 0, reserveMat)
  // Secondary flanking brass accent plaques
  for (const sx of [-47.8, -24.2]) {
    const subMat = kmStallPlaque(
      sx < -36 ? 'sbux-roast' : 'sbux-pour',
      sx < -36 ? 'ROASTERY RESERVE' : 'SIPHON & POUR-OVER',
      'SPECIALTY COFFEE EXPERIENCE',
      '#1e1916',
      '#e3c382',
      6.4,
      0.66,
    )
    b.wall(sx, 3.62, z1 - 0.035, 6.4, 0.66, 0, subMat)
  }

  // Long dark-timber & honed black-stone Reserve tasting bar counter (z = -98.4..-97.65)
  b.block(cx, 0.11, z1 - 0.56, w - 1.2, 0.2, 0.9, charcoal, steel)
  b.block(cx, 0.59, z1 - 0.56, w - 1.0, 0.74, 0.96, walnut, darkWoodMat)
  // Vertical walnut slats along the counter apron
  for (let x = x0 + 0.9; x <= x1 - 0.9; x += 0.36) {
    detail.block(x, 0.59, z1 - 0.05, 0.12, 0.7, 0.04, 0x3b271b, darkWoodMat)
  }
  b.block(cx, 1.01, z1 - 0.54, w - 0.9, 0.08, 1.08, 0x2a292b, steel)
  b.block(cx, 0.94, z1 - 0.02, w - 1.1, 0.03, 0.04, 0xffdfa2, glow)

  // Espresso towers, copper siphon pour-over stations & pastry glass cloches along tasting bar
  for (const bx of [-47.5, -40.5, -31.5, -24.5]) {
    // Sleek black-and-copper espresso machine
    b.block(bx, 1.32, z1 - 0.62, 1.35, 0.54, 0.56, 0x1d1e20, steel)
    b.block(bx, 1.48, z1 - 0.32, 1.18, 0.12, 0.05, copper, steel)
    // Copper pour-over stand + carafes
    for (let k = -1; k <= 1; k++) {
      detail.pipe(bx + 2.2 + k * 0.36, 1.05, z1 - 0.52, bx + 2.2 + k * 0.36, 1.38, z1 - 0.52, 0.03, copper, steel)
      detail.block(bx + 2.2 + k * 0.36, 1.16, z1 - 0.52, 0.14, 0.18, 0.14, 0x3c2214, glass)
    }
  }
  // Backlit dark-walnut coffee bean & merchandise wall shelving
  for (let sy = 1.45; sy <= 2.65; sy += 0.58) {
    b.block(cx, sy, z0 + 3.02, w - 2.4, 0.06, 0.34, walnut, darkWoodMat)
    b.block(cx, sy - 0.04, z0 + 2.94, w - 2.6, 0.025, 0.04, warm, glow)
    for (let x = x0 + 2.2; x <= x1 - 2.2; x += 0.9) {
      detail.block(x, sy + 0.18, z0 + 3.04, 0.22, 0.28, 0.18, Math.abs(Math.round(x)) % 2 ? 0x1f1c1b : copper, solid)
    }
  }
  // Suspended warm brass pendant lamps along the tasting bar
  for (let x = -49.5; x <= -22.5; x += 3.0) {
    detail.pipe(x, 2.48, z1 - 0.5, x, 3.12, z1 - 0.5, 0.02, charcoal, steel)
    detail.pipe(x, 2.38, z1 - 0.5, x, 2.5, z1 - 0.5, 0.24, brass, steel)
    detail.pipe(x, 2.29, z1 - 0.5, x, 2.38, z1 - 0.5, 0.18, 0xffebc0, glow)
  }

  // Freestanding Starbucks Reserve Lounge Communal Table (x ∈ [-50.5, -43.0], z ∈ [-93.6, -91.0])
  const tx = -46.75,
    tz = -92.3,
    tw = 7.1
  b.block(tx, 0.84, tz, tw, 0.08, 1.18, walnut, darkWoodMat)
  for (const dx of [-2.7, 0, 2.7]) {
    detail.block(tx + dx, 0.42, tz, 0.12, 0.8, 0.96, charcoal, steel)
    // Warm brass reading lamps down table spine
    detail.pipe(tx + dx, 0.88, tz, tx + dx, 1.24, tz, 0.032, brass, steel)
    detail.block(tx + dx, 1.26, tz, 0.24, 0.14, 0.24, 0xffe4ad, glow, 0, 0, 0, coneShadeGeo)
  }
  for (const sz of [-0.94, 0.94]) {
    for (let i = -2; i <= 2; i++) {
      const sx = tx + i * 1.32
      detail.pipe(sx, 0.01, tz + sz, sx, 0.56, tz + sz, 0.06, charcoal, steel)
      detail.block(sx, 0.59, tz + sz, 0.36, 0.055, 0.36, espresso, darkWoodMat, 0, 0, 0, drumGeo)
    }
  }
  contact(b, tx, 0.008, tz, tw + 0.6, 2.8)
}

function addVitrineDishProps(detail: Batch, kind: FoodHallTenant['kind'], x: number, y: number, z: number) {
  if (kind === 'ice') {
    const scoops = [0xf28db2, 0x7bc9e8, 0x92d488, 0xf8e08e, 0x82553a, 0xfff5e4]
    for (let i = 0; i < 6; i++) {
      detail.dot(x - 0.55 + i * 0.22, y + 0.08, z, 0.18, 0.14, 0.18, scoops[i], solid, true)
    }
  } else if (kind === 'donut') {
    const glazes = [0xf2c994, 0x5c301c, 0xf08bb0, 0x8cc665, 0xfff4d6]
    for (let i = 0; i < 5; i++) {
      detail.block(x - 0.48 + i * 0.24, y + 0.06, z, 1, 1, 1, glazes[i], solid, 0, halfPi, 0, donutGeo)
    }
  } else if (kind === 'tart' || kind === 'fruit') {
    const fruits = [0xd63638, 0xf29f24, 0x78b842, 0xe8d048]
    for (let i = 0; i < 4; i++) {
      detail.block(x - 0.39 + i * 0.26, y + 0.05, z, 0.2, 0.07, 0.2, 0xd8a862, solid, 0, 0, 0, drumGeo)
      detail.dot(x - 0.39 + i * 0.26, y + 0.12, z, 0.16, 0.1, 0.16, fruits[i], solid, true)
    }
  } else if (kind === 'tea') {
    for (let i = 0; i < 4; i++) {
      const col = [0x9c653c, 0x769a4b, 0xd69652, 0xc2483e][i]
      detail.pipe(x - 0.36 + i * 0.24, y + 0.01, z, x - 0.36 + i * 0.24, y + 0.22, z, 0.1, col, solid)
      detail.pipe(x - 0.36 + i * 0.24, y + 0.22, z, x - 0.36 + i * 0.24, y + 0.26, z, 0.11, 0xf6f2e8, solid)
    }
  } else if (kind === 'burger') {
    for (let i = 0; i < 3; i++) {
      const bx = x - 0.34 + i * 0.34
      detail.block(bx, y + 0.04, z, 0.22, 0.05, 0.22, 0xd6923c, solid, 0, 0, 0, drumGeo)
      detail.block(bx, y + 0.09, z, 0.22, 0.045, 0.22, 0x5c2c18, solid, 0, 0, 0, drumGeo)
      detail.block(bx, y + 0.14, z, 0.22, 0.06, 0.22, 0xe2a24c, solid, 0, 0, 0, drumGeo)
    }
  } else {
    const bowlCol =
      kind === 'omurice'
        ? 0xf4c842
        : kind === 'katsu'
          ? 0xc87b28
          : kind === 'steak' || kind === 'yakitori'
            ? 0x7b3320
            : kind === 'spice'
              ? 0xc86424
              : kind === 'seafood'
                ? 0xd65e46
                : 0xd8c394
    for (let i = 0; i < 4; i++) {
      const bx = x - 0.42 + i * 0.28
      detail.block(bx, y + 0.04, z, 0.24, 0.06, 0.24, kind === 'steak' ? charcoal : cream, solid, 0, 0, 0, drumGeo)
      detail.dot(bx, y + 0.1, z, 0.19, 0.08, 0.19, bowlCol, solid, true)
    }
  }
}

function buildTenantStorefront(b: Batch, detail: Batch, t: FoodHallTenant, height: number, isDessert: boolean) {
  const cx = (t.x0 + t.x1) / 2
  const w = t.x1 - t.x0
  const d = t.z1 - t.z0
  const frontZ = t.face === 'N' ? t.z0 : t.z1
  const out = t.face === 'N' ? -1 : 1 // +1 means facing +Z, -1 means facing -Z
  const rot = t.face === 'N' ? pi : 0
  const innerW = w - 0.14

  // Back-of-house core volume recessed 2.34 m behind frontZ so counter staff (at 1.45 m) stand visibly in open service bay
  const coreDepth = d - 2.38
  const coreZ = frontZ - out * (2.34 + coreDepth / 2)
  b.block(cx, height / 2, coreZ, innerW, height - 0.04, coreDepth, isDessert ? whitePanel : 0x453e38, isDessert ? plasterMat : concreteMat)
  // Warm interior bay ceiling soffit bridging from fascia back to core wall
  b.block(cx, height - 0.22, frontZ - out * 1.58, innerW - 0.08, 0.22, 1.42, isDessert ? cream : 0x38322c, plasterMat)
  b.block(cx, height - 0.36, frontZ - out * 1.42, innerW - 0.48, 0.03, 0.12, 0xffefcc, glow)

  // Left & right proud architectural bay pilasters extending back to core wall
  const pilasterColor = isDessert ? oakLight : charcoal
  const pilasterMat = isDessert ? oakMat : steel
  for (const sx of [-1, 1]) {
    b.block(cx + sx * (w / 2 - 0.07), height / 2 - 0.01, frontZ - out * 1.16, 0.12, height - 0.06, 2.28, pilasterColor, pilasterMat)
  }

  // Upper illuminated brand fascia canopy (y = height - 0.96 .. height - 0.04)
  const fasciaH = 0.88
  const fasciaY = height - 0.06 - fasciaH / 2
  b.block(cx, fasciaY, frontZ - out * 0.42, innerW, fasciaH, 0.84, t.bg, solid)
  // Under-canopy warm wash strip
  b.block(cx, height - 0.06 - fasciaH - 0.04, frontZ - out * 0.18, innerW - 0.24, 0.04, 0.12, 0xfff0ce, glow)
  // Brand fascia signage (0.025 m proud of fascia front)
  const signW = Math.min(innerW - 0.28, 7.6)
  const signH = fasciaH - 0.12
  b.wall(cx, fasciaY, frontZ + out * 0.025, signW, signH, rot, tenantFasciaSign(t, signW, signH))

  // Recessed backlit menu board mounted high on back wall above staff head (y = 2.46)
  const menuW = Math.min(innerW - 0.72, 5.2)
  const menuH = 0.78
  const menuY = 2.46
  b.block(cx, menuY, frontZ - out * 2.24, menuW + 0.12, menuH + 0.1, 0.08, charcoal, steel)
  b.wall(cx, menuY, frontZ - out * 2.175, menuW, menuH, rot, tenantMenuSign(t, menuW, menuH))

  // Front service counter + toe-kick plinth + countertop + glass food vitrine
  const counterColor = isDessert ? whitePanel : t.kind === 'chazuke' ? oakLight : oakWarm
  const counterMat = isDessert ? plasterMat : oakMat
  b.block(cx, 0.11, frontZ - out * 0.42, innerW - 0.16, 0.2, 0.72, charcoal, steel)
  b.block(cx, 0.59, frontZ - out * 0.44, innerW - 0.08, 0.74, 0.76, counterColor, counterMat)
  b.block(cx, 1.0, frontZ - out * 0.42, innerW, 0.075, 0.84, isDessert ? 0xffffff : cream, solid)
  b.block(cx, 0.93, frontZ - out * 0.03, innerW - 0.2, 0.03, 0.04, warm, glow)

  // POS terminal on left + glass display showcase on right
  const posX = cx - innerW * 0.28 * out
  b.block(posX, 1.24, frontZ - out * 0.42, 0.44, 0.28, 0.12, charcoal, steel)
  b.block(posX, 1.25, frontZ - out * 0.35, 0.36, 0.2, 0.02, 0x86c5dc, glow)

  const vitX = cx + innerW * 0.16 * out
  const vitW = Math.min(innerW * 0.46, 2.6)
  b.block(vitX, 1.32, frontZ - out * 0.36, vitW, 0.56, 0.56, 0xcbe4eb, glass)
  b.block(vitX, 1.59, frontZ - out * 0.36, vitW - 0.08, 0.03, 0.08, 0xfff2d2, glow)
  addVitrineDishProps(detail, t.kind, vitX, 1.04, frontZ - out * 0.36)

  // Signature tenant accents
  if (t.kind === 'yakitori') {
    // Warm ivory hanging lanterns under Manten eaves
    for (const dx of [-2.4, -0.8, 0.8, 2.4]) {
      detail.pipe(cx + dx, 2.52, frontZ - out * 0.18, cx + dx, 2.82, frontZ - out * 0.18, 0.22, 0xffdf9a, glow)
      detail.pipe(cx + dx, 2.82, frontZ - out * 0.18, cx + dx, 2.87, frontZ - out * 0.18, 0.24, charcoal, steel)
    }
  } else if (t.kind === 'spice') {
    // Illuminated amber spice-jar shelf bar mounted along back wall behind counter
    for (let i = -4; i <= 4; i++) {
      detail.pipe(cx + i * 0.58, 1.46, frontZ - out * 2.18, cx + i * 0.58, 1.72, frontZ - out * 2.18, 0.12, i % 2 ? 0xd97626 : 0xe5b238, solid)
    }
  } else if (t.kind === 'chazuke') {
    // Delicate vertical hinoki wood lattice accents at left/right bays
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        detail.block(cx + sx * (innerW * 0.36 + k * 0.12), 1.98, frontZ - out * 0.2, 0.04, 1.75, 0.04, oakLight, oakMat)
      }
    }
  }
}

function buildIslandEndCaps(b: Batch, x0: number, x1: number, z0: number, z1: number, height: number, isDessert: boolean) {
  const cz = (z0 + z1) / 2
  const d = z1 - z0
  const panelColor = isDessert ? whitePanel : 0x3b3530
  const trimColor = isDessert ? oakLight : brass
  for (const [ex, dir] of [
    [x0, -1],
    [x1, 1],
  ] as const) {
    b.block(ex - dir * 0.06, height / 2, cz, 0.1, height - 0.08, d - 0.16, panelColor, isDessert ? plasterMat : darkWoodMat)
    b.block(ex + dir * 0.015, height - 0.42, cz, 0.04, 0.12, d - 0.36, trimColor, steel)
    b.block(ex + dir * 0.015, 0.16, cz, 0.04, 0.28, d - 0.24, charcoal, steel)
    // Vertical architectural timber ribs along exposed ends
    for (let z = z0 + 0.7; z <= z1 - 0.7; z += 0.65) {
      b.block(ex + dir * 0.02, height / 2 - 0.1, z, 0.04, height - 0.8, 0.08, isDessert ? oakWarm : walnut, oakMat)
    }
  }
}

function buildFoodHallSeating(b: Batch, detail: Batch) {
  // 1. South-Central Food Hall Shared Oak Seating Bay (x ∈ [-54.5, -46.5], z ∈ [-77.5, -74.5], 06.jpg)
  const sx = -50.5,
    sz = -76.0
  // Two round warm-oak cafe tables + one central oak communal table
  for (const [tx, tz] of [
    [-53.0, -76.0],
    [-48.0, -76.0],
  ]) {
    b.block(tx, 0.75, tz, 1.48, 0.06, 1.48, oakLight, oakMat, 0, 0, 0, drumGeo)
    detail.pipe(tx, 0.01, tz, tx, 0.72, tz, 0.14, charcoal, steel)
    b.block(tx, 0.04, tz, 0.68, 0.05, 0.68, charcoal, steel, 0, 0, 0, drumGeo)
    for (const [cx, cz] of [
      [-0.95, 0],
      [0.95, 0],
      [0, -0.95],
      [0, 0.95],
    ]) {
      const px = tx + cx,
        pz = tz + cz
      detail.pipe(px, 0.01, pz, px, 0.45, pz, 0.055, charcoal, steel)
      detail.block(px, 0.47, pz, 0.38, 0.045, 0.38, oakWarm, oakMat)
    }
    contact(b, tx, 0.008, tz, 2.2, 2.2)
  }
  // Center oak communal bench table
  b.block(sx, 0.76, sz, 2.2, 0.065, 1.24, oakLight, oakMat)
  for (const dx of [-0.82, 0.82]) detail.block(sx + dx, 0.38, sz, 0.1, 0.72, 0.96, charcoal, steel)
  detail.pipe(sx, 0.8, sz, sx, 1.18, sz, 0.032, brass, steel)
  detail.pipe(sx, 1.18, sz, sx, 1.29, sz, 0.22, 0xffe6b0, glow)
  for (const dz of [-0.92, 0.92]) {
    for (const dx of [-0.56, 0.56]) {
      detail.pipe(sx + dx, 0.01, sz + dz, sx + dx, 0.46, sz + dz, 0.055, charcoal, steel)
      detail.block(sx + dx, 0.48, sz + dz, 0.38, 0.045, 0.38, leather, solid)
    }
  }
  contact(b, sx, 0.008, sz, 3.0, 2.6)

  // 2. North-West Concourse Oak Wall Banquette (x ∈ [-71.2, -56.2], z ∈ [-104.0, -100.8])
  const bx = -63.7,
    bw = 14.8
  // Timber wainscot backing against north wall + upholstered caramel banquette bench
  b.block(bx, 0.98, -103.82, bw, 1.9, 0.18, oakWarm, oakMat)
  b.block(bx, 0.24, -103.32, bw - 0.12, 0.44, 0.68, walnut, darkWoodMat)
  b.block(bx, 0.5, -103.28, bw - 0.16, 0.1, 0.72, leather, solid)
  b.block(bx, 0.92, -103.64, bw - 0.16, 0.72, 0.14, leather, solid)
  b.block(bx, 1.96, -103.78, bw, 0.05, 0.24, brass, steel)
  b.block(bx, 1.9, -103.7, bw - 0.4, 0.03, 0.06, warm, glow)
  // 5 round cafe tables + front chairs lined cleanly along the banquette
  for (let i = 0; i < 5; i++) {
    const tx = -69.5 + i * 2.9
    const tz = -102.18
    b.block(tx, 0.74, tz, 1.04, 0.055, 1.04, oakLight, oakMat, 0, 0, 0, drumGeo)
    detail.pipe(tx, 0.01, tz, tx, 0.71, tz, 0.09, charcoal, steel)
    detail.pipe(tx, 0.01, -101.25, tx, 0.46, -101.25, 0.055, charcoal, steel)
    detail.block(tx, 0.48, -101.25, 0.38, 0.045, 0.38, oakWarm, oakMat)
  }
}

// ============================================================================
// Public Entry Point
// ============================================================================

export function addLucuaFoodHall(root: T.Object3D) {
  const group = new T.Group()
  group.name = 'LUCUA FOOD HALL & Kitchen & Market B2'
  group.position.y = LUCUA_B2_Y
  root.add(group)

  const b = new Batch(group)
  const detail = new Batch(group)

  buildEnclosureAndCeiling(b, detail)
  buildKitchenAndMarket(b, detail)
  buildStarbucksReserveBar(b, detail)

  // All 13 East Food Hall tenants (West-Mid Island, Southwest Row, Central Dessert Island)
  for (const t of foodHallTenants) {
    const isDessert = t.kind === 'ice' || t.kind === 'donut' || t.kind === 'fruit' || t.kind === 'tart' || t.kind === 'tea'
    const isIsland = isDessert || t.kind === 'spice' || t.kind === 'yakitori'
    buildTenantStorefront(b, detail, t, isIsland ? 3.82 : 4.12, isDessert)
  }

  // Architectural end-caps on West-Mid Island & Central Dessert Island + SW Row end returns
  buildIslandEndCaps(b, -70.2, -62.2, -89.6, -78.4, 3.82, false)
  buildIslandEndCaps(b, -39.0, -20.0, -89.4, -78.2, 3.82, true)
  b.block(-18.85, 2.06, -66.7, 0.1, 4.08, 5.2, warmPlaster, plasterMat)

  buildFoodHallSeating(b, detail)

  b.finish(115)
  detail.finish(72)

  return (p: Pos) => {
    group.visible = p.y < -4
  }
}
