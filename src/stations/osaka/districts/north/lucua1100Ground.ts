import { Batch, glow, label, steel, warm } from '../../../../core/art.ts'
import { signMaterial } from '../../signage/index.ts'
import { ARCH_GLASS_COLOR, archGlass, drawPortalThreshold } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { lucua1100Pavilions, type Lucua1100Pavilion, type Lucua1100Shop } from './lucua1100GroundLayout.ts'

const pi = Math.PI
const charcoal = 0x26262a
const champagne = 0xb5a48a
const warmStone = 0xd9d2c4
const cream = 0xede8dc

function shopFascia(shop: Lucua1100Shop, w: number, h: number) {
  return signMaterial(
    `lucua1100-1f-fascia-${shop.name}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = shop.accent
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d9bf8c'
      c.fillRect(0, ch - Math.max(4, ch * 0.08), cw, Math.max(4, ch * 0.08))
      label(c, shop.name, cw * 0.5, ch * 0.42, ch * 0.36, '#fffdf7', 760, 'center', cw * 0.88)
      label(c, shop.sub, cw * 0.5, ch * 0.76, ch * 0.19, '#e7dcc8', 580, 'center', cw * 0.88)
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 192,
      name: `LUCUA 1100 1F ${shop.name}`,
      theme: 'lucua',
      texts: [shop.name, shop.sub],
      role: 'lucua1100-1f-fascia',
    },
  )
}

function showcaseBackdrop(shop: Lucua1100Shop, w: number, h: number) {
  return signMaterial(
    `lucua1100-1f-window-${shop.name}`,
    w,
    h,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch)
      g.addColorStop(0, '#faf7f0')
      g.addColorStop(1, shop.tint)
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      // Boutique illuminated display shelves & plinths
      for (let r = 0; r < 3; r++) {
        const sy = ch * (0.26 + r * 0.23)
        c.fillStyle = '#c2b299'
        c.fillRect(cw * 0.06, sy, cw * 0.88, 6)
        for (let i = 0; i < 6; i++) {
          const bx = cw * (0.1 + i * 0.145)
          const bw = cw * 0.09
          const bh = ch * (0.11 + ((i + r) % 2) * 0.03)
          c.fillStyle = i % 2 ? shop.accent : '#8d7963'
          c.fillRect(bx, sy - bh, bw, bh)
          c.fillStyle = '#ffffff55'
          c.fillRect(bx + 3, sy - bh + 4, bw * 0.28, bh - 8)
        }
      }
      // Subtle lower display plinth
      c.fillStyle = '#383430'
      c.fillRect(0, ch * 0.86, cw, ch * 0.14)
    },
    {
      pxPerMeter: 140,
      maxW: 640,
      maxH: 384,
      name: `LUCUA 1100 1F display ${shop.name}`,
      theme: 'oscLight',
      texts: [],
      role: 'lucua1100-1f-display',
    },
  )
}

function lucua1100Header(key: string, w: number, h: number, jp: string, en: string) {
  return signMaterial(
    key,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1f1e22'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#cfa76b'
      c.fillRect(0, 0, cw, Math.max(4, ch * 0.07))
      c.fillRect(0, ch - Math.max(4, ch * 0.07), cw, Math.max(4, ch * 0.07))
      label(c, jp, cw * 0.5, ch * 0.4, ch * 0.36, '#fff8eb', 760, 'center', cw * 0.9)
      label(c, en, cw * 0.5, ch * 0.76, ch * 0.2, '#e2cca3', 580, 'center', cw * 0.9)
    },
    {
      pxPerMeter: 240,
      maxW: 1024,
      maxH: 192,
      name: jp,
      theme: 'lucua',
      texts: [jp, en],
      role: 'lucua1100-portal',
    },
  )
}

function drawPavilion(b: Batch, p: Lucua1100Pavilion) {
  const w = p.x1 - p.x0
  const d = p.z1 - p.z0
  const cx = (p.x0 + p.x1) / 2
  const cz = (p.z0 + p.z1) / 2
  const H = p.height
  const fasciaH = 0.78
  const winH = 2.66
  const bayW = w / p.shops.length

  const { travertine, champagneLimestone } = oscRetailPbr()
  const glazing = archGlass()

  // Core recessed solid box & roof crown
  b.block(cx, H / 2, cz, w - 0.14, H - 0.04, d - 0.18, warmStone, travertine)
  b.block(cx, H - fasciaH / 2, cz, w, fasciaH, d, charcoal, steel)
  b.block(cx, H - 0.03, cz, w + 0.08, 0.06, d + 0.08, champagne, steel)
  b.block(cx, 0.12, cz, w - 0.02, 0.24, d - 0.04, charcoal, steel)

  // End stone returns with champagne trim
  for (const sx of [-1, 1]) {
    const ex = cx + sx * (w / 2 - 0.05)
    b.block(ex, (H - fasciaH) / 2, cz, 0.1, H - fasciaH, d - 0.04, cream, champagneLimestone)
    b.block(ex + sx * 0.04, 1.85, cz, 0.04, 3.1, d - 0.4, champagne, steel)
  }

  // Shopfront bays on BOTH south (+Z JR concourse) and north (-Z JR Bus Terminal) faces
  for (const [i, shop] of p.shops.entries()) {
    const bx = p.x0 + (i + 0.5) * bayW
    const fMat = shopFascia(shop, bayW - 0.16, fasciaH - 0.08)
    const wMat = showcaseBackdrop(shop, bayW - 0.34, winH - 0.12)
    for (const s of [-1, 1]) {
      const faceZ = cz + s * (d / 2)
      const yaw = s > 0 ? 0 : pi
      // Illuminated tenant fascia
      b.wall(bx, H - fasciaH / 2, faceZ + s * 0.014, bayW - 0.16, fasciaH - 0.08, yaw, fMat)
      // Under-fascia warm canopy light
      b.block(bx, H - fasciaH - 0.04, faceZ - s * 0.02, bayW - 0.28, 0.04, 0.08, warm, glow)
      // Recessed lit showcase backdrop + front glass pane
      b.wall(bx, 0.24 + winH / 2, faceZ - s * 0.06, bayW - 0.34, winH - 0.12, yaw, wMat)
      b.block(bx, 0.24 + winH / 2, faceZ - s * 0.015, bayW - 0.28, winH, 0.022, ARCH_GLASS_COLOR, glazing)
      // Pilaster dividers between bays
      b.block(p.x0 + i * bayW + 0.06, (H - fasciaH) / 2, faceZ - s * 0.02, 0.12, H - fasciaH, 0.12, champagne, steel)
    }
  }
}

export function lucua1100Ground(b: Batch) {
  for (const p of lucua1100Pavilions) drawPavilion(b, p)

  // Central pass-through portal archway cleanly framed between colonnade pillars j=6 (-74.8) and j=7 (-68.6)
  const archX = -71.7
  const archZ = -79.45
  const archW = 5.2
  const archD = 3.8
  b.block(archX, 3.63, archZ, archW, 0.78, archD, charcoal, steel)
  b.block(archX, 3.22, archZ, archW - 0.12, 0.04, archD - 0.2, warm, glow)
  const portalMat = lucua1100Header(
    'lucua1100-1f-central-portal',
    archW - 0.24,
    0.7,
    'LUCUA 1100  1F  ·  isetan',
    'ルクア イーレ 1F   JR高速バスターミナル連絡通路',
  )
  for (const s of [-1, 1]) {
    b.wall(archX, 3.63, archZ + s * (archD / 2 + 0.014), archW - 0.24, 0.7, s > 0 ? 0 : pi, portalMat)
    // Champagne-gold / charcoal-steel architectural thresholds on both north (-81.38)
    // and south (-77.52) mouths, clear of the x=-72.05 (z∈[-81.25,-77.75]) windscreen
    // and -77 colonnade pillars with zero ground narrowing.
    drawPortalThreshold(b, {
      x: archX,
      y: 0,
      z: archZ + s * (archD / 2 + 0.03),
      yaw: s > 0 ? 0 : pi,
      width: archW,
      doorHeight: 2.62,
      topHeight: 3.2,
      frameColor: charcoal,
      accentColor: champagne,
      depth: 0.22,
      doors: 'open-in',
      doorLeafDepth: 0.84,
      transom: true,
      mat: true,
      matSide: 1,
      downlight: true,
    })
  }

  // 2F LUCUA 1100 West Entrance full-width, full-height architectural portal (x=-120.2, y=6..11.28, z∈[-89.0,-69.0])
  // Overhead transom & fascia anchor cleanly between existing north/south walls while keeping 100% of
  // the walkable z∈[-88.75,-69.25] span and z=-81 crowd lane unobstructed (jambs: []).
  const westX = -120.2
  const westZ = -79.0
  const westSpan = 20.0
  drawPortalThreshold(b, {
    x: westX,
    y: 6,
    z: westZ,
    yaw: -pi / 2,
    width: westSpan,
    doorHeight: 3.0,
    topHeight: 5.28,
    frameColor: charcoal,
    accentColor: champagne,
    depth: 0.36,
    doors: 'open-in',
    jambs: [],
    transom: true,
    headerBand: 0.22,
    headerColor: charcoal,
    mat: true,
    matSide: -1,
    downlight: true,
  })
  // Integrated illuminated fascia band centered in the high glazed transom (y=9.14..9.96)
  const fasciaW = 7.4
  const fasciaH = 0.82
  const fasciaY = 9.55
  b.block(westX, fasciaY, westZ, 0.34, fasciaH, fasciaW, charcoal, steel)
  for (const dy of [-fasciaH / 2 + 0.018, fasciaH / 2 - 0.018]) {
    b.block(westX, fasciaY + dy, westZ, 0.38, 0.036, fasciaW + 0.04, champagne, steel)
  }
  const westOutMat = lucua1100Header(
    'lucua1100-2f-west-entrance',
    fasciaW - 0.24,
    fasciaH - 0.1,
    'LUCUA 1100  2F  西入口',
    'West Entrance · Grand Front / Umekita Green Place',
  )
  const westInMat = lucua1100Header(
    'lucua1100-2f-west-exit',
    fasciaW - 0.24,
    fasciaH - 0.1,
    '風向の庭 ・ イノゲート大阪',
    'Wind Garden · INOGATE Osaka · Grand Front',
  )
  b.wall(westX - 0.184, fasciaY, westZ, fasciaW - 0.24, fasciaH - 0.1, -pi / 2, westOutMat)
  b.wall(westX + 0.184, fasciaY, westZ, fasciaW - 0.24, fasciaH - 0.1, pi / 2, westInMat)
}
