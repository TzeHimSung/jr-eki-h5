import * as T from 'three'
import { Batch, canvas, contact, glow, label, random, solid, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos, Ramp } from '../../../../core/world.ts'
import { northEntry, entranceZ, entryGlass, lucuaDoors, lucua, lucuaBays } from './lucuaLayout.ts'
import { lucuaGround, terminalFront } from './lucuaGround.ts'
import { Shop } from '../interiors/interiorArt.ts'
import { lucuaEastCeil2Wells, subtractRects } from './lucuaEastMidLayout.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import { oscRetailPbr, OscSignAtlas } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import {
  lucuaNorthBenches,
  lucuaNorthBollards,
  lucuaNorthCornerTotem,
  lucuaNorthFrostedBay,
  lucuaNorthPilasters,
  lucuaNorthPlanters,
  lucuaNorthServiceFixtures,
  lucuaNorthVitrines,
  type LucuaNorthVitrineSpec,
} from './lucuaNorthDeckLayout.ts'

const black = 0x222225,
  bead = 0x958369,
  pink = 0xda3c76,
  cream = 0xe7e4df,
  iron = 0x353539,
  bronze = 0x7b695a
const pi = Math.PI
const shade = new T.CylinderGeometry(0.5, 0.5, 1, 12)
// Flat-shaded inverted 4-sided frustum (1.0 x 1.0 top tapering to 0.79 x 0.79 base)
// for the white trapezoidal flower planters seen along Osaka Station City's 2F deck.
const planterFrustum = (() => {
  const g = new T.CylinderGeometry(Math.SQRT1_2, 0.56, 1, 4, 1, false)
  g.rotateY(pi / 4)
  const flat = g.toNonIndexed()
  g.dispose()
  flat.computeVertexNormals()
  flat.name = 'LUCUA trapezoidal planter'
  return flat
})()

function entryName() {
  const map = canvas(1152, 252, (c) => {
    c.fillStyle = '#222328'
    c.fillRect(0, 0, 1152, 252)
    for (let i = 0; i < 5; i++) {
      const x = 217 + i * 180
      label(c, 'LUCUA'[i], x, 124, 206, '#b42f56', 560, 'center', 154)
      label(c, 'LUCUA'[i], x, 118, 201, '#fa7c9e', 560, 'center', 152)
    }
  })
  const m = new T.MeshBasicMaterial({ map, color: new T.Color(1.69, 1.45, 1.53), toneMapped: false })
  m.name = 'LUCUA doorway'
  return m
}
function door(b: Batch, center: number, w: number, z: number, mark: T.Material) {
  b.block(center, 3.513, z, w, 1.018, 0.223, 0x21282a, steel)
  b.block(center, 2.934, z, w, 0.144, 0.261, black, steel)
  b.block(center, 2.898, z + 0.142, w, 0.128, 0.032, 0xfffcf3, glow)
  for (const side of [-1, 1]) {
    b.wall(center, 3.476, z + side * 0.118, 3.239, 0.754, side > 0 ? 0 : pi, mark)
    b.block(center + side * (w / 2 - 0.04), 3.493, z, 0.078, 1.084, 0.265, steelGray, steel)
    b.block(center, 0.012, z + side * 0.246, w, 0.012, 0.044, bead, steel)
  }
}

// The two escalator wells look down onto the lower shop aisle. The metal
// returns are outside the belt widths and stop at the landing, including
// at the top of the downward belt.
function direction(upper: boolean) {
  const map = canvas(1120, 236, (c) => {
    c.fillStyle = '#1b191b'
    c.fillRect(0, 0, 1120, 236)
    c.fillStyle = '#ac2358'
    c.fillRect(17, 20, 181, 194)
    label(c, upper ? '1F' : '2F', 108, 119, 99, 'white', 590, 'center')
    label(c, upper ? 'スイーツ・雑貨' : 'ファッション', 256, 75, 61, '#fffaf1')
    label(c, upper ? 'Sweets & Accessories' : 'Fashion', 261, 159, 34, '#f6e8dc', 570)
    c.strokeStyle = '#fff7e9'
    c.lineWidth = 12
    c.beginPath()
    c.moveTo(853, upper ? 48 : 177)
    c.lineTo(912, upper ? 48 : 177)
    c.lineTo(1014, upper ? 177 : 48)
    c.lineTo(1072, upper ? 177 : 48)
    c.stroke()
    drawArrow(c, 921, upper ? 152 : 76, 86, upper ? 'downRight' : 'upRight', '#ffffff')
  })
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.name = upper ? 'LUCUA to 1F' : 'LUCUA to 2F'
  return material
}
function well(g: T.Group, r: Ramp, signs: T.Material[]) {
  const local = new T.Group(),
    b = new Batch(local)
  local.name = 'LUCUA escalator well'
  g.add(local)
  local.rotation.y = Math.atan2(r.dx, r.dz)
  local.position.copy(r.from)
  const { length: l, w } = r
  const width = w + 0.092
  const zinc = 0x988d85
  for (const end of [0, 1]) {
    const z = end ? l + 1.29 : -1.29,
      h = 3.03 + 6 * end
    const top = end ? 11.084 : 4.012
    b.block(0, h, z, 2.811, 0.622, 0.16, black, steel)
    b.wall(0, h, z + (end ? 0.085 : -0.085), 2.736, 0.577, end ? 0 : pi, signs[end])
    for (const d of [-1, 1]) {
      b.block(d * 0.948, (h + 0.284 + top) * 0.5, z, 0.044, top - h - 0.284, 0.044, steelGray, steel)
      b.block(d * 0.948, top - 0.034, z, 0.186, 0.072, 0.13, black, steel)
    }
    b.block(0, h - 0.311, z, 2.708, 0.016, 0.096, warm, glow)
  }
  const plaster = archPlasterMat()
  const pane = archGlass()
  for (const d of [-1, 1]) {
    const x = width * d
    b.block(x, 4.921, l / 2, 0.137, 1.884, l, 0xbdbbb2, plaster)
    for (let i = 0; i < 10; i++) {
      const z = (l * (i + 0.5)) / 10
      b.block(x - 0.073 * d, 4.844, z, 0.029, 1.632, l / 10 - 0.014, 0xd5d3c8, steel)
      b.block(x - 0.084 * d, 4.154, z, 0.034, 0.043, l / 10 - 0.014, 0xffecd3, glow)
    }
    b.block(x, 5.842, l / 2, 0.225, 0.291, l, zinc, steel)
    b.block(x, 5.677, l / 2, 0.195, 0.043, l, 0xffeee1, glow)
    b.block(x, 6.119, l / 2, 0.142, 0.227, l, 0xa8a599, steel)
    b.block(x, 6.596, l / 2, 0.032, 0.81, l - 0.17, ARCH_GLASS_COLOR, pane)
    b.block(x, 7.064, l / 2, 0.119, 0.091, l, 0x534439, steel)
    for (let i = 0; i <= 10; i++) {
      const z = ((l - 0.082) * i) / 10 + 0.041
      b.block(x, 6.617, z, 0.064, 0.872, 0.062, steelGray, steel)
      b.block(x, 6.239, z, 0.094, 0.117, 0.095, bead, steel)
    }
  }
  b.block(0, 4.908, -0.058, width * 2, 1.918, 0.099, 0xc0bcb7, steel)
  b.block(0, 4.921, l + 0.073, width * 2, 1.884, 0.136, 0xc4c0bb, plaster)
  b.block(0, 6.579, -0.069, width * 2, 1.02, 0.033, ARCH_GLASS_COLOR, pane)
  b.block(0, 6.112, -0.068, width * 2 + 0.118, 0.218, 0.141, steelGray, steel)
  b.block(0, 7.061, -0.058, width * 2 + 0.122, 0.099, 0.131, 0x504335, steel)
  for (let i = -1; i <= 1; i++) b.block(i * w, 6.613, -0.069, 0.058, 0.873, 0.066, steelGray, steel)
  b.finish()
}

function ceiling(g: T.Group) {
  const b = new Batch(g)
  const rect = (x: number, z: number, X: number, Z: number) => [
    new T.Vector2(x, z),
    new T.Vector2(X, z),
    new T.Vector2(X, Z),
    new T.Vector2(x, Z),
  ]
  const outline = new T.Shape(rect(16.292, -82.22, 109.086, -60))
  const marks = [direction(false), direction(true)]
  for (const r of lucua.ramps) {
    const x0 = Math.min(r.from.x, r.to.x),
      x1 = Math.max(r.from.x, r.to.x)
    outline.holes.push(new T.Path(rect(x0, r.from.z - r.w - 0.042, x1, r.to.z + r.w + 0.042)))
    well(g, r, marks)
  }
  const texture = canvas(512, 512, (c) => {
    c.fillStyle = '#fffdfa'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#818180'
    for (let j = 0; j < 8; j++) {
      c.fillRect(0, j * 64, 512, 0.84)
      if (!(j % 2)) c.fillRect(j * 64, 0, 1.06, 512)
    }
  })
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(1 / 4.7, 1 / 4.7)
  const mat = new T.MeshStandardMaterial({ map: texture, metalness: 0.22, roughness: 0.546 })
  const slab = new T.ShapeGeometry(outline)
  const soffit = new T.Mesh(slab, mat)
  soffit.name = 'LUCUA return ceiling'
  soffit.rotation.x = pi / 2
  soffit.position.y = 4.004
  g.add(soffit)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  // The glass storefronts look out onto the recessed JR passage lights.
  for (const d of [-1, 1]) {
    const center = -64.71
    b.block(62.682, 3.913, center + d * 1.932, 92.68, 0.186, 1.591, cream, plaster)
    b.block(62.682, 3.809, center + d * 1.143, 92.68, 0.047, 0.134, bead, steel)
    b.block(62.682, 3.925, center + d * 0.99, 92.68, 0.032, 0.249, 0xffeace, glow)
  }
  // Small warm spots and offset equipment rails on both shop aisles.
  for (const [y, z, h] of [
    [0, -75.347, 3.978],
    [6, -74.846, 11.062],
  ]) {
    for (const d of [-1, 1]) {
      const line = z + d * 1.054
      b.block(62.772, h - 0.024, line, 89.209, 0.086, 0.084, 0x857b6f, steel)
      for (let i = 0; i < 33; i++) {
        const x = 19.704 + 2.7 * i
        b.block(x, h - 0.082, line, 0.183, 0.113, 0.183, 0x514e47, steel, 0, 0, 0, shade)
        b.block(x, h - 0.14, line, 0.123, 0.01, 0.123, warm, glow, 0, 0, 0, shade)
      }
    }
    b.block(62.76, h - 0.058, z, 89.137, 0.029, 0.087, 0xfff7eb, glow)
    for (let i = 0; i < 22; i++) {
      const x = 20.728 + i * 4.021
      b.block(x, h - 0.041, z + 0.549, 0.673, 0.045, 0.394, 0x757576, steel)
      for (let n = 0; n < 5; n++)
        b.block(x, h - 0.069, z + 0.414 + n * 0.064, 0.58, 0.018, 0.042, 0xc7c4ba, steel)
    }
    if (y === 6) {
      for (const tile of subtractRects(
        [{ x0: 62.72 - 89.144 / 2, x1: 62.72 + 89.144 / 2, z0: -71.56 - 21.25 / 2, z1: -71.56 + 21.25 / 2 }],
        lucuaEastCeil2Wells,
      )) {
        b.block(
          (tile.x0 + tile.x1) / 2,
          h + 0.032,
          (tile.z0 + tile.z1) / 2,
          tile.x1 - tile.x0,
          0.064,
          tile.z1 - tile.z0,
          0xf2efe8,
          pbr.matteWhiteCeiling,
        )
      }
      for (let k = 0; k < 10; k++) {
        const x = 22.79 + k * 8.997
        for (const Z of [-70.487, -73.06]) {
          if (
            lucuaEastCeil2Wells.some(
              (w) => x + 6.751 / 2 + 0.04 > w.x0 && x - 6.751 / 2 - 0.04 < w.x1 && Z + 0.08 > w.z0 && Z - 0.08 < w.z1,
            )
          )
            continue
          b.block(x, h - 0.04, Z, 6.751, 0.086, 0.112, black, steel)
          b.block(x, h - 0.095, Z, 6.672, 0.029, 0.071, 0xffecdc, glow)
        }
      }
    }
  }
  for (const { x0, x1, z0, z1 } of lucuaBays)
    b.block((x0 + x1) / 2, 3.956, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0, 0x938873, plaster)
  b.finish()
}

function front(g: T.Group, mark: T.Material) {
  const b = new Batch(g),
    pane = archGlass()
  const { flamedGranite, matteRubber } = jrPbr()
  const z = entranceZ
  for (const [a, c] of entryGlass) {
    const w = c - a,
      x = (a + c) / 2,
      n = Math.ceil(w / 1.27)
    b.block(x, 1.94, z, w, 3.846, 0.026, ARCH_GLASS_COLOR, pane)
    for (let i = 0; i <= n; i++) {
      const v = a + 0.047 + ((w - 0.094) * i) / n
      b.block(v, 1.992, z, 0.067, 3.957, 0.148, black, steel)
      b.block(v, 1.973, z + 0.081, 0.028, 3.846, 0.021, bead, steel)
    }
    for (const h of [0.117, 0.832, 2.932, 3.957])
      b.block(x, h, z, w, h < 0.2 ? 0.219 : 0.046, 0.131, black, steel)
    b.block(x, 1.379, z, w, 0.035, 0.044, 0xeff2eb, steel)
    b.block(x, 2.893, z + 0.092, w, 0.101, 0.045, 0xfff9f2, glow)
  }
  door(b, (northEntry[0] + northEntry[1]) / 2, northEntry[1] - northEntry[0], -82.136, mark)
  for (const [a, c] of lucuaDoors) {
    door(b, (a + c) / 2, c - a, z, mark)
    // The darker entries sit flush with the station floor.
    b.block((a + c) / 2, 0.009, z - 0.81, c - a - 0.07, 0.009, 1.443, 0x555454, flamedGranite)
    for (let j = 0; j < 18; j++)
      b.block((a + c) / 2, 0.016, z - 0.16 - j * 0.076, c - a - 0.123, 0.008, 0.019, 0x373635, matteRubber)
  }
  // The east end is drawn with the Carillon Plaza lift frontage.
  {
    const x = 22.63
    b.block(x, 9.853, -74.411, 0.221, 0.838, 5.386, black, steel)
    b.block(x, 9.38, -74.411, 0.26, 0.111, 5.38, 0xfff4e8, glow)
    for (const d of [-1, 1]) {
      b.wall(x + d * 0.117, 9.872, -74.411, 3.77, 0.711, (d * pi) / 2, mark)
      b.block(x, 10.68, -74.411 + d * 2.337, 0.049, 0.856, 0.047, steelGray, steel)
    }
  }
  b.finish()
}

const lucuaFasciaX = [33.2, 66.0, 88.0] as const

function subtractSpans(lo: number, hi: number, holes: readonly (readonly [number, number])[]): [number, number][] {
  let spans: [number, number][] = [[lo, hi]]
  for (const [h0, h1] of holes) {
    const next: [number, number][] = []
    for (const [s0, s1] of spans) {
      if (s1 <= h0 || s0 >= h1) {
        next.push([s0, s1])
      } else {
        if (s0 < h0) next.push([s0, h0])
        if (s1 > h1) next.push([h1, s1])
      }
    }
    spans = next
  }
  return spans.filter(([a, b]) => b - a > 0.08)
}

function drawVitrinePoster(c: Ink, w: number, h: number, spec: LucuaNorthVitrineSpec) {
  const palettes: Record<
    LucuaNorthVitrineSpec['palette'],
    { bg0: string; bg1: string; accent: string; fg: string; sub: string; orb: string }
  > = {
    winter: { bg0: '#271722', bg1: '#4d2236', accent: '#f2c87d', fg: '#fffaf2', sub: '#f3d8d0', orb: '#f7c58038' },
    fashion: { bg0: '#f5efe6', bg1: '#e6d8c5', accent: '#c9436b', fg: '#232024', sub: '#5b524d', orb: '#c9436b1c' },
    tsutaya: { bg0: '#231b16', bg1: '#3d2c20', accent: '#dca65a', fg: '#fbf4e7', sub: '#dec8ab', orb: '#eab76a28' },
    dining: { bg0: '#1c2026', bg1: '#332824', accent: '#e08b4f', fg: '#fff8ee', sub: '#dfd2c3', orb: '#e08b4f26' },
    twilight: { bg0: '#101a35', bg1: '#23355e', accent: '#ffd984', fg: '#fffaf0', sub: '#c9daf5', orb: '#ffe29c32' },
    carillon: { bg0: '#242930', bg1: '#384049', accent: '#d9b982', fg: '#fbfaf6', sub: '#d6d2c7', orb: '#d9b98226' },
  }
  const p = palettes[spec.palette]
  const grad = c.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, p.bg0)
  grad.addColorStop(1, p.bg1)
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)

  // Subtle architectural bokeh & campaign editorial grid lines
  const rng = random(spec.x * 131 + 17)
  c.fillStyle = p.orb
  for (let i = 0; i < 14; i++) {
    c.beginPath()
    c.arc(w * (0.08 + rng() * 0.84), h * (0.12 + rng() * 0.76), h * (0.05 + rng() * 0.14), 0, pi * 2)
    c.fill()
  }
  c.strokeStyle = p.accent
  c.globalAlpha = 0.55
  c.lineWidth = Math.max(2, h * 0.008)
  c.strokeRect(w * 0.032, h * 0.055, w * 0.936, h * 0.89)
  c.globalAlpha = 1
  c.fillStyle = p.accent
  c.fillRect(w * 0.032, h * 0.055, w * 0.936, Math.max(4, h * 0.024))

  label(c, spec.eyebrow, w * 0.5, h * 0.18, h * 0.075, p.accent, 680, 'center', w * 0.84)
  label(c, spec.title, w * 0.5, h * 0.43, h * 0.165, p.fg, 760, 'center', w * 0.86)
  label(c, spec.jpTitle, w * 0.5, h * 0.65, h * 0.105, p.sub, 620, 'center', w * 0.86)

  c.fillStyle = p.accent
  c.fillRect(w * 0.36, h * 0.76, w * 0.28, Math.max(2, h * 0.008))
  label(c, spec.sub, w * 0.5, h * 0.855, h * 0.068, p.sub, 560, 'center', w * 0.88)
}

function drawAvatarScreen(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#18202a')
  grad.addColorStop(1, '#222b36')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d7b26d'
  c.fillRect(0, 0, w, h * 0.022)

  // Header with ? Avatar Information badge
  c.fillStyle = '#253140'
  c.fillRect(0, h * 0.022, w, h * 0.16)
  c.fillStyle = '#f5f2ea'
  c.beginPath()
  c.arc(w * 0.14, h * 0.102, w * 0.065, 0, pi * 2)
  c.fill()
  label(c, '?', w * 0.14, h * 0.106, w * 0.095, '#1c2530', 820, 'center')
  label(c, 'Avatar Information', w * 0.24, h * 0.08, h * 0.048, '#ffffff', 740, 'left', w * 0.7)
  label(c, 'アバターインフォメーション', w * 0.24, h * 0.135, h * 0.032, '#d9cbb3', 560, 'left', w * 0.7)

  // Stylized backlit digital concierge avatar portal
  const cx = w * 0.5,
    cy = h * 0.39,
    r = w * 0.24
  const halo = c.createRadialGradient(cx, cy, r * 0.15, cx, cy, r * 1.15)
  halo.addColorStop(0, '#fff2d2')
  halo.addColorStop(0.55, '#68b6c7')
  halo.addColorStop(1, '#1c2734')
  c.fillStyle = halo
  c.beginPath()
  c.arc(cx, cy, r * 1.1, 0, pi * 2)
  c.fill()

  c.strokeStyle = '#e7cf9c'
  c.lineWidth = Math.max(2, w * 0.012)
  c.beginPath()
  c.arc(cx, cy, r * 0.94, 0, pi * 2)
  c.stroke()

  // Stylized friendly concierge silhouette inside portal
  c.fillStyle = '#293748'
  c.beginPath()
  c.ellipse(cx, cy + r * 0.58, r * 0.58, r * 0.42, 0, pi, pi * 2)
  c.fill()
  c.fillStyle = '#f8e6d2'
  c.beginPath()
  c.arc(cx, cy - r * 0.12, r * 0.3, 0, pi * 2)
  c.fill()
  c.fillStyle = '#2a242a'
  c.beginPath()
  c.arc(cx, cy - r * 0.18, r * 0.31, pi * 0.95, pi * 2.05)
  c.fill()
  c.fillStyle = '#c8396b'
  c.beginPath()
  c.moveTo(cx - r * 0.12, cy + r * 0.22)
  c.lineTo(cx + r * 0.12, cy + r * 0.22)
  c.lineTo(cx, cy + r * 0.44)
  c.closePath()
  c.fill()

  label(c, 'いらっしゃいませ · May I help you?', w * 0.5, h * 0.615, h * 0.036, '#fff7e6', 640, 'center', w * 0.88)

  // 2x2 bilingual quick-tap buttons
  const buttons: readonly [string, string][] = [
    ['フロア案内', 'Floor Guide'],
    ['交通アクセス', 'Access'],
    ['免税・サービス', 'Tax-Free'],
    ['ショップ検索', 'Shop Search'],
  ]
  for (let i = 0; i < 4; i++) {
    const col = i % 2,
      row = Math.floor(i / 2)
    const bx = w * (0.07 + col * 0.45),
      by = h * (0.67 + row * 0.135)
    const bw = w * 0.41,
      bh = h * 0.11
    c.fillStyle = '#2b3949'
    c.fillRect(bx, by, bw, bh)
    c.strokeStyle = '#6b8aa6'
    c.lineWidth = 2
    c.strokeRect(bx, by, bw, bh)
    label(c, buttons[i][0], bx + bw * 0.5, by + bh * 0.38, h * 0.034, '#ffffff', 680, 'center', bw * 0.88)
    label(c, buttons[i][1], bx + bw * 0.5, by + bh * 0.74, h * 0.024, '#bfd3e6', 540, 'center', bw * 0.88)
  }
  label(c, 'LUCUA osaka · 2F アトリウム側', w * 0.5, h * 0.96, h * 0.026, '#a9b5c2', 520, 'center', w * 0.9)
}

function drawChargeSpotScreen(c: Ink, w: number, h: number) {
  c.fillStyle = '#f6f9fc'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#00a4e4'
  c.fillRect(0, 0, w, h * 0.3)
  label(c, 'ChargeSPOT', w * 0.5, h * 0.12, h * 0.13, '#ffffff', 800, 'center', w * 0.86)
  label(c, 'rent · モバイルバッテリー', w * 0.5, h * 0.24, h * 0.068, '#e3f7ff', 600, 'center', w * 0.88)

  // Battery icon + QR hint card
  c.fillStyle = '#ffffff'
  c.fillRect(w * 0.1, h * 0.37, w * 0.8, h * 0.44)
  c.strokeStyle = '#b9dced'
  c.lineWidth = 2
  c.strokeRect(w * 0.1, h * 0.37, w * 0.8, h * 0.44)
  c.fillStyle = '#0f2d40'
  const cell = Math.max(4, Math.floor(Math.min(w, h) * 0.042))
  for (let r = 0; r < 6; r++) {
    for (let col = 0; col < 6; col++) {
      if ((r * 7 + col * 5) % 3 !== 1) {
        c.fillRect(w * 0.22 + col * cell, h * 0.45 + r * cell, cell - 1, cell - 1)
      }
    }
  }
  label(c, 'SCAN QR', w * 0.7, h * 0.54, h * 0.082, '#007eb3', 760, 'center', w * 0.36)
  label(c, '借りる / 返す', w * 0.7, h * 0.67, h * 0.068, '#203542', 620, 'center', w * 0.36)
  label(c, 'Mobile Battery Rental', w * 0.5, h * 0.9, h * 0.066, '#3c5261', 580, 'center', w * 0.88)
}

function drawAedPanel(c: Ink, w: number, h: number) {
  c.fillStyle = '#c9202e'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffffff'
  c.fillRect(w * 0.08, h * 0.06, w * 0.84, h * 0.56)

  // Crimson heart emblem + lightning bolt
  const cx = w * 0.5,
    cy = h * 0.28,
    s = w * 0.24
  c.fillStyle = '#d32130'
  c.beginPath()
  c.moveTo(cx, cy + s * 0.85)
  c.bezierCurveTo(cx - s * 1.15, cy + s * 0.15, cx - s * 0.95, cy - s * 0.85, cx, cy - s * 0.22)
  c.bezierCurveTo(cx + s * 0.95, cy - s * 0.85, cx + s * 1.15, cy + s * 0.15, cx, cy + s * 0.85)
  c.fill()

  c.fillStyle = '#ffffff'
  c.beginPath()
  c.moveTo(cx + s * 0.06, cy - s * 0.38)
  c.lineTo(cx - s * 0.26, cy + s * 0.08)
  c.lineTo(cx + s * 0.02, cy + s * 0.08)
  c.lineTo(cx - s * 0.12, cy + s * 0.52)
  c.lineTo(cx + s * 0.28, cy - s * 0.04)
  c.lineTo(cx, cy - s * 0.04)
  c.closePath()
  c.fill()

  label(c, 'AED', w * 0.5, h * 0.53, h * 0.16, '#c9202e', 880, 'center', w * 0.78)
  label(c, '自動体外式除細動器', w * 0.5, h * 0.74, h * 0.066, '#ffffff', 720, 'center', w * 0.88)
  label(c, 'Automated External', w * 0.5, h * 0.84, h * 0.048, '#ffdde0', 560, 'center', w * 0.88)
  label(c, 'Defibrillator', w * 0.5, h * 0.91, h * 0.048, '#ffdde0', 560, 'center', w * 0.88)
}

function drawFloorDirectory(c: Ink, w: number, h: number) {
  c.fillStyle = '#f6f3ec'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#22262e'
  c.fillRect(0, 0, w, h * 0.18)
  c.fillStyle = '#d7b26d'
  c.fillRect(0, h * 0.172, w, h * 0.012)

  c.fillStyle = '#c82d62'
  c.fillRect(w * 0.035, h * 0.03, w * 0.11, h * 0.12)
  label(c, '2F', w * 0.09, h * 0.095, h * 0.088, '#ffffff', 800, 'center')
  label(c, 'LUCUA osaka', w * 0.175, h * 0.068, h * 0.056, '#f68bad', 740, 'left')
  label(c, 'フロアガイド · Floor Guide', w * 0.175, h * 0.132, h * 0.04, '#f3efe6', 560, 'left')

  // Schematic 2F North Connecting Walkway map strip
  const my = h * 0.22,
    mh = h * 0.28
  c.fillStyle = '#e7e1d5'
  c.fillRect(w * 0.04, my, w * 0.92, mh)
  c.fillStyle = '#cfd4d8'
  c.fillRect(w * 0.25, my + mh * 0.15, w * 0.54, mh * 0.24)
  label(c, '連絡通路  Connecting Walkway', w * 0.52, my + mh * 0.27, h * 0.03, '#2b3038', 650, 'center')

  // lululemon lobe & LUCUA 2F tenant strip
  c.fillStyle = '#b93748'
  c.fillRect(w * 0.16, my + mh * 0.08, w * 0.12, mh * 0.26)
  label(c, 'lululemon', w * 0.22, my + mh * 0.21, h * 0.025, '#ffffff', 680, 'center', w * 0.11)
  c.fillStyle = '#d7cdc0'
  c.fillRect(w * 0.26, my + mh * 0.48, w * 0.52, mh * 0.42)
  label(c, 'LUCUA 2F  ファッション＆ライフスタイル', w * 0.52, my + mh * 0.69, h * 0.032, '#2d2825', 660, 'center')

  // You Are Here marker at Service Alcove
  c.fillStyle = '#d42048'
  c.beginPath()
  c.arc(w * 0.31, my + mh * 0.42, h * 0.02, 0, pi * 2)
  c.fill()
  label(c, '現在地 Here', w * 0.31, my + mh * 0.56, h * 0.024, '#a61436', 740, 'center')

  label(c, '← アトリウム広場', w * 0.1, my + mh * 0.65, h * 0.028, '#232830', 680, 'center', w * 0.16)
  label(c, 'Atrium Plaza', w * 0.1, my + mh * 0.81, h * 0.022, '#5a5c60', 540, 'center', w * 0.16)
  label(c, 'カリヨン広場 →', w * 0.87, my + mh * 0.65, h * 0.028, '#232830', 680, 'center', w * 0.18)
  label(c, 'Carillon / Hankyu', w * 0.87, my + mh * 0.81, h * 0.022, '#5a5c60', 540, 'center', w * 0.18)

  // Real 2F LUCUA East tenant directory list
  const leftList = [
    'Ameri VINTAGE',
    'CITYSHOP',
    'OMMO',
    'DECOUVERTE',
    'FRAY I.D',
    'ATTISESSION',
  ]
  const rightList = [
    'Mila Owen',
    'lululemon',
    'Starbucks Tea & Cafe',
    '6 ROKU OSAKA / CLANE',
    'MAISON SPECIAL',
    'PAPABUBBLE / BYREDO',
  ]
  for (let i = 0; i < leftList.length; i++) {
    const ry = h * (0.55 + i * 0.066)
    for (const [col, name] of [
      [0, leftList[i]],
      [1, rightList[i]],
    ] as const) {
      const rx = w * (0.04 + col * 0.47)
      c.fillStyle = name.startsWith('Starbucks') ? '#2c534f' : i % 2 ? '#e9e2d8' : '#ffffff'
      c.fillRect(rx, ry, w * 0.45, h * 0.056)
      label(
        c,
        name,
        rx + w * 0.02,
        ry + h * 0.028,
        h * 0.032,
        name.startsWith('Starbucks') ? '#ffffff' : '#262528',
        620,
        'left',
        w * 0.41,
      )
    }
  }
}

function drawCornerTotemFace(c: Ink, w: number, h: number, facingSouth: boolean) {
  c.fillStyle = '#1f242c'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d7b26d'
  c.fillRect(0, 0, w, h * 0.022)

  label(c, 'OSAKA STATION CITY', w * 0.5, h * 0.065, h * 0.034, '#e5c88f', 700, 'center', w * 0.86)
  label(c, '2F 連絡通路', w * 0.5, h * 0.115, h * 0.052, '#ffffff', 780, 'center', w * 0.86)
  label(c, 'North Gate 2F Walkway', w * 0.5, h * 0.158, h * 0.026, '#c7ccd4', 540, 'center', w * 0.86)

  // Geometrically accurate arrow directions for both faces:
  // Facing South (+Z, viewer looks North): East (+X) is RIGHT, West (-X) is LEFT.
  // Facing North (-Z, viewer looks South): East (+X) is LEFT, West (-X) is RIGHT.
  const eastDir = facingSouth ? 'right' : 'left'
  const westDir = facingSouth ? 'left' : 'right'

  const rows: readonly { dir: 'left' | 'right'; jp: string; en: string; accent: string }[] = [
    { dir: eastDir, jp: 'カリヨン広場・阪急・ヨドバシ', en: 'Carillon Plaza · Hankyu · Yodobashi', accent: '#d9b982' },
    { dir: westDir, jp: 'アトリウム広場・JR大阪駅', en: 'Atrium Plaza · JR Osaka Sta.', accent: '#75b8e8' },
    { dir: westDir, jp: 'LUCUA 1100・グランフロント', en: 'LUCUA 1100 · Grand Front Osaka', accent: '#e7789e' },
  ]
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    const ry = h * (0.205 + i * 0.145)
    c.fillStyle = '#2a303a'
    c.fillRect(w * 0.06, ry, w * 0.88, h * 0.125)
    c.fillStyle = r.accent
    c.fillRect(w * 0.06, ry, w * 0.022, h * 0.125)
    const arrowX = r.dir === 'left' ? w * 0.15 : w * 0.85
    drawArrow(c, arrowX, ry + h * 0.062, w * 0.11, r.dir, '#ffffff')
    const tx = r.dir === 'left' ? w * 0.24 : w * 0.11
    label(c, r.jp, tx, ry + h * 0.044, h * 0.036, '#ffffff', 720, 'left', w * 0.65)
    label(c, r.en, tx, ry + h * 0.09, h * 0.024, '#cbd2dc', 540, 'left', w * 0.65)
  }

  // Schematic 2F North Deck map in lower third
  const my = h * 0.665,
    mh = h * 0.275
  c.fillStyle = '#f2eee4'
  c.fillRect(w * 0.06, my, w * 0.88, mh)
  label(c, '2F 周辺マップ  AREA MAP', w * 0.5, my + mh * 0.12, h * 0.027, '#22262e', 740, 'center', w * 0.82)
  c.fillStyle = '#d3cec2'
  c.fillRect(w * 0.12, my + mh * 0.36, w * 0.76, mh * 0.22)
  c.fillStyle = '#c83469'
  c.fillRect(w * 0.36, my + mh * 0.62, w * 0.44, mh * 0.24)
  label(c, 'LUCUA 2F', w * 0.58, my + mh * 0.74, h * 0.026, '#ffffff', 720, 'center')
  c.fillStyle = '#4a5562'
  c.fillRect(w * 0.12, my + mh * 0.62, w * 0.2, mh * 0.24)
  label(c, 'Atrium', w * 0.22, my + mh * 0.74, h * 0.022, '#ffffff', 640, 'center')
  c.fillStyle = '#d42048'
  c.beginPath()
  c.arc(w * 0.4, my + mh * 0.46, w * 0.032, 0, pi * 2)
  c.fill()
  label(c, '現在地', w * 0.4, my + mh * 0.28, h * 0.023, '#a61436', 740, 'center')
  label(c, 'カリヨン広場', w * 0.8, my + mh * 0.46, h * 0.022, '#22262e', 680, 'center')
}

function buildNorthWalkwayAtlas() {
  const atlas = new OscSignAtlas({
    name: 'LUCUA 2F North Walkway Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 145,
    theme: 'osc',
  })
  for (const v of lucuaNorthVitrines) {
    atlas.addPanel(v.id, v.w - 0.06, v.h - 0.06, (c, w, h) => drawVitrinePoster(c, w, h, v), {
      texts: [v.title, v.jpTitle],
    })
  }
  atlas
    .addPanel('svc-avatar', 1.12, 1.32, drawAvatarScreen, {
      pxPerMeter: 260,
      texts: ['Avatar Information', 'アバターインフォメーション'],
    })
    .addPanel('svc-chargespot', 0.6, 0.56, drawChargeSpotScreen, {
      pxPerMeter: 300,
      texts: ['ChargeSPOT', 'rent'],
    })
    .addPanel('svc-aed', 0.48, 0.7, drawAedPanel, {
      pxPerMeter: 300,
      texts: ['AED', '自動体外式除細動器'],
    })
    .addPanel('svc-directory', 1.66, 1.48, drawFloorDirectory, {
      pxPerMeter: 260,
      texts: ['LUCUA 2F Floor Guide', 'Ameri VINTAGE', 'lululemon', 'Starbucks Tea & Cafe'],
    })
    .addPanel('totem-south', 1.08, 1.72, (c, w, h) => drawCornerTotemFace(c, w, h, true), {
      pxPerMeter: 260,
      texts: ['OSAKA STATION CITY', 'Carillon Plaza', 'Atrium Plaza'],
    })
    .addPanel('totem-north', 1.08, 1.72, (c, w, h) => drawCornerTotemFace(c, w, h, false), {
      pxPerMeter: 260,
      texts: ['OSAKA STATION CITY', 'Carillon Plaza', 'Atrium Plaza'],
    })
  return atlas
}

function apron(g: T.Group, atlas: OscSignAtlas) {
  const b = new Shop(g)
  const pbr = oscRetailPbr()
  terminalFront(b)
  // The public elevated connection lies north of the 2F leases.
  // Keep its vertical fins tight to the datum at w974021327.
  const y = 6,
    x0 = 23.36,
    x1 = 115.62,
    z = -82.049,
    h = 5.091
  const w = x1 - x0,
    x = (x0 + x1) / 2
  b.block(x, y + h / 2, z, w, h, 0.057, 0x534d4c, jrPbr().flamedGranite)

  const fb = lucuaNorthFrostedBay
  const count = Math.round(w / 1.548)
  for (let i = 0; i < count; i++) {
    const u = x0 + ((i + 0.5) * w) / count
    const inFrostedBay = u >= fb.x0 - 0.1 && u <= fb.x1 + 0.1
    if (!inFrostedBay) {
      b.block(u, y + h / 2, z - 0.039, w / count - 0.021, h - 0.217, 0.035, 0x958772, steel)
    }
    for (let k = 0; k < 5; k++) {
      const fx = u + (k - 2) * 0.295
      if (fx >= fb.x0 - 0.18 && fx <= fb.x1 + 0.18) continue
      if (lucuaNorthPilasters.some((px) => Math.abs(fx - px) < 0.49)) continue
      if (lucuaNorthVitrines.some((v) => Math.abs(fx - v.x) < v.w / 2 + 0.12)) continue
      b.block(fx, y + h * 0.5, z - 0.087, 0.067, h - 0.279, 0.105, 0xb2a694, steel)
    }
  }

  // Segment horizontal plinth/cornice rails cleanly between pilasters & service alcove
  // so ZERO rails pass through pilasters or service kiosks.
  const pilasterHoles = lucuaNorthPilasters.map((px): [number, number] => [px - 0.46, px + 0.46])
  const bottomHoles: [number, number][] = [...pilasterHoles, [30.3, 36.25]]
  for (const [s0, s1] of subtractSpans(x0, x1, bottomHoles)) {
    const sx = (s0 + s1) / 2,
      sw = s1 - s0
    b.block(sx, y + 0.147, z - 0.113, sw, 0.223, 0.145, black, steel)
    b.block(sx, y + 0.127, z - 0.195, sw - 0.04, 0.036, 0.056, 0xffedcf, glow)
  }
  for (const [s0, s1] of subtractSpans(x0, x1, pilasterHoles)) {
    const sx = (s0 + s1) / 2,
      sw = s1 - s0
    b.block(sx, y + h - 0.119, z - 0.113, sw, 0.223, 0.145, black, steel)
    b.block(sx, 10.835, z - 0.195, sw - 0.04, 0.034, 0.048, 0xffedcf, glow)
  }

  // 8 structural ivory-limestone pilasters with dark bronze plinths, capitals & warm LED reveals.
  for (const px of lucuaNorthPilasters) {
    const topY = px < 41.1 ? 11.09 : 10.88
    const shaftY0 = 6.36,
      shaftY1 = topY - 0.04
    b.block(px, 6.18, -82.14, 0.9, 0.36, 0.18, 0x3b342d, pbr.brushedBronze)
    b.block(px, (shaftY0 + shaftY1) / 2, -82.13, 0.86, shaftY1 - shaftY0, 0.16, 0xffffff, pbr.champagneLimestone)
    b.block(px, topY - 0.02, -82.135, 0.9, 0.04, 0.17, 0x3b342d, pbr.brushedBronze)
    for (const side of [-1, 1]) {
      b.block(px + side * 0.445, (shaftY0 + shaftY1) / 2, -82.11, 0.022, shaftY1 - shaftY0 - 0.04, 0.036, 0xffe6bd, glow)
    }
  }

  // 6 recessed matte-bronze illuminated showcase vitrines / 2026 winter campaign lightboxes.
  for (const v of lucuaNorthVitrines) {
    const fz = -82.17,
      fd = 0.16
    b.block(v.x, v.yCenter + v.h / 2 + 0.04, fz, v.w + 0.16, 0.08, fd, 0x453b32, pbr.brushedBronze)
    b.block(v.x, v.yCenter - v.h / 2 - 0.04, fz, v.w + 0.16, 0.08, fd, 0x453b32, pbr.brushedBronze)
    for (const side of [-1, 1]) {
      b.block(v.x + side * (v.w / 2 + 0.04), v.yCenter, fz, 0.08, v.h, fd, 0x453b32, pbr.brushedBronze)
    }
    b.block(v.x, v.yCenter, -82.12, v.w, v.h, 0.03, 0x1d1c1e, solid)
    b.block(v.x, v.yCenter + v.h / 2 - 0.018, -82.2, v.w - 0.08, 0.022, 0.024, 0xfff0d4, glow)
    b.wall(v.x, v.yCenter, v.z, v.w, v.h, pi, pbr.clearGlass)
    atlas.stamp(v.id, v.x, v.yCenter, -82.17, pi)
  }

  // East transition translucent frosted-glass architectural curtain bay (matching Carillon Plaza).
  {
    const fcx = (fb.x0 + fb.x1) / 2,
      fw = fb.x1 - fb.x0
    const fcy = (fb.y0 + fb.y1) / 2,
      fh = fb.y1 - fb.y0
    b.block(fcx, fcy, -82.095, fw - 0.04, fh - 0.04, 0.03, 0xf6eedf, pbr.matteWhiteCeiling)
    for (const gy of [fb.y0 + 0.08, fb.y1 - 0.08]) {
      b.block(fcx, gy, -82.13, fw - 0.2, 0.048, 0.02, 0xffefd2, glow)
    }
    for (const gx of [fb.x0 + fw / 3, fb.x0 + (fw * 2) / 3]) {
      b.block(gx, fcy, -82.13, 0.14, fh - 0.32, 0.02, 0xfff2dc, glow)
    }
    b.wall(fcx, fcy, fb.z, fw - 0.04, fh - 0.04, pi, pbr.frostedGlass)
    for (let i = 0; i <= fb.bays; i++) {
      const mx = fb.x0 + (fw * i) / fb.bays
      b.block(mx, fcy, -82.21, 0.055, fh, 0.045, 0xffffff, pbr.brushedAluminum)
    }
    for (const my of [fb.y0 + 0.02, 7.42, 9.67, fb.y1 - 0.02]) {
      b.block(fcx, my, -82.248, fw + 0.04, 0.048, 0.028, 0xffffff, pbr.brushedAluminum)
    }
  }

  contact(b, x, y, z, w, 0.872)
  // Glowing LUCUA fascia marks centered cleanly at y = 9.95 above the vitrines & service alcove.
  for (const fx of lucuaFasciaX) {
    b.block(fx, 9.95, -82.24, 4.8, 0.96, 0.09, 0x2a2625, pbr.darkCharcoalFrame)
    b.block(fx, 9.485, -82.295, 4.3, 0.042, 0.015, pink, glow)
  }
  b.finish()
}

function northWalkwayFurniture(g: T.Group, scene: T.Scene, atlas: OscSignAtlas) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const kit = greeneryKit(scene)

  // 1. Service Alcove against LUCUA East's 2F north wall (Avatar Info, ChargeSPOT, AED, Floor Guide)
  for (const item of lucuaNorthServiceFixtures) {
    if (item.id === 'avatarInfo') {
      b.block(item.x, 6.07, item.z, item.w, 0.14, item.d, 0x25282e, steel)
      b.block(item.x, 7.11, item.z, item.w - 0.07, 1.94, 0.54, 0x2d3138, steel)
      for (const s of [-1, 1]) {
        b.block(item.x + s * (item.w / 2 - 0.02), 7.11, item.z, 0.03, 1.94, 0.56, 0xffffff, pbr.brushedBronze)
      }
      b.block(item.x, 8.115, item.z, item.w, 0.07, 0.6, 0x22252b, steel)
      b.block(item.x, 8.068, item.z - 0.285, item.w - 0.22, 0.02, 0.024, 0xffe9c4, glow)
      b.block(item.x, 6.62, item.z - 0.29, item.w - 0.2, 0.036, 0.038, 0x3e424a, steel)
      atlas.stamp('svc-avatar', item.x, 7.36, item.z - 0.278, pi)
      contact(b, item.x, 6, item.z, item.w + 0.28, item.d + 0.28)
    } else if (item.id === 'chargeSpot') {
      b.block(item.x, 6.04, item.z, item.w - 0.02, 0.08, item.d - 0.02, 0x2a2d33, steel)
      b.block(item.x, 6.81, item.z, item.w - 0.04, 1.46, 0.48, 0xf4f6f8, solid)
      b.block(item.x, 7.56, item.z, item.w - 0.04, 0.04, 0.48, 0x00a4e4, steel)
      atlas.stamp('svc-chargespot', item.x, 7.22, item.z - 0.25, pi)
      for (const sy of [6.82, 6.64, 6.46]) {
        b.block(item.x, sy, item.z - 0.248, 0.54, 0.105, 0.012, 0x222933, steel)
        for (let k = -2; k <= 2; k++) {
          b.block(item.x + k * 0.098, sy, item.z - 0.26, 0.064, 0.072, 0.01, 0xe8edf2, solid)
          b.block(item.x + k * 0.098, sy + 0.022, item.z - 0.269, 0.022, 0.01, 0.006, 0x52d6ff, glow)
        }
      }
      contact(b, item.x, 6, item.z, item.w + 0.24, item.d + 0.22)
    } else if (item.id === 'aed') {
      b.block(item.x, 6.46, item.z, item.w - 0.06, 0.92, 0.3, 0xebe9e3, steel)
      b.block(item.x, 7.29, item.z, item.w - 0.02, 0.74, 0.34, 0xc9202e, steel)
      b.block(item.x, 7.68, item.z, 0.12, 0.04, 0.12, 0xff5252, glow, 0, 0, 0, shade)
      atlas.stamp('svc-aed', item.x, 7.29, item.z - 0.18, pi)
      contact(b, item.x, 6, item.z, item.w + 0.22, item.d + 0.22)
    } else if (item.id === 'floorDirectory') {
      b.block(item.x, 6.08, item.z, item.w, 0.16, item.d, 0x26282e, steel)
      b.block(item.x, 7.18, item.z, item.w - 0.04, 2.04, 0.36, 0x2b2e35, steel)
      b.block(item.x, 8.22, item.z, item.w, 0.04, 0.4, 0xffffff, pbr.brushedBronze)
      atlas.stamp('svc-directory', item.x, 7.36, item.z - 0.19, pi)
      contact(b, item.x, 6, item.z, item.w + 0.26, item.d + 0.24)
    }
  }

  // 2. Corner OSC / LUCUA Bilingual Wayfinding & Map Totem at (40.25, -87.05)
  {
    const t = lucuaNorthCornerTotem
    b.block(t.x, 6.08, t.z, t.w, 0.16, t.d, 0x22252b, steel)
    b.block(t.x, 7.25, t.z, t.w - 0.06, 2.18, 0.24, 0x2b2e36, steel)
    for (const s of [-1, 1]) {
      b.block(t.x + s * (t.w / 2 - 0.015), 7.25, t.z, 0.03, 2.18, 0.26, 0xffffff, pbr.brushedBronze)
    }
    b.block(t.x, 8.36, t.z, t.w, 0.04, 0.28, 0x22252b, steel)
    atlas.stamp('totem-south', t.x, 7.34, t.z + 0.128, 0)
    atlas.stamp('totem-north', t.x, 7.34, t.z - 0.128, pi)
    contact(b, t.x, 6, t.z, t.w + 0.32, t.d + 0.34)
  }

  // 3. 6 White Trapezoidal Flower Planters along the open-air north balustrade
  for (const [idx, pl] of lucuaNorthPlanters.entries()) {
    const rng = random(7301 + idx * 173)
    b.block(pl.x, 6.03, pl.z, pl.w * 0.74, 0.06, pl.d * 0.7, 0x35373b, steel)
    b.block(pl.x, 6.4, pl.z, pl.w, 0.68, pl.d, 0xf3f2ec, solid, 0, 0, 0, planterFrustum)
    // Mitered 4-bar crisp white top rim coping surrounding the soil bed
    for (const s of [-1, 1]) {
      b.block(pl.x, 6.765, pl.z + s * (pl.d / 2 - 0.038), pl.w, 0.05, 0.076, 0xf8f7f2, solid)
      b.block(pl.x + s * (pl.w / 2 - 0.038), 6.765, pl.z, 0.076, 0.05, pl.d - 0.152, 0xf8f7f2, solid)
    }
    b.block(pl.x, 6.72, pl.z, pl.w - 0.16, 0.04, pl.d - 0.16, 0x342a21, solid)
    // Winter evergreen shrubs, ornamental grass tufts, seasonal red blooms & golden micro-lights
    for (let j = 0; j < 5; j++) {
      const fx = pl.x + ((j + 0.5) / 5 - 0.5) * (pl.w - 0.36) + (rng() - 0.5) * 0.08
      const fz = pl.z + (rng() - 0.5) * (pl.d - 0.38)
      const s = 0.42 + rng() * 0.2
      const tall = j === 1 || j === 3
      b.block(
        fx,
        6.72,
        fz,
        s * 1.05,
        tall ? s * 0.85 : s * 0.72,
        s * 0.95,
        tall ? 0x8fb06d : 0x779b5c,
        kit.mat,
        rng() * 6.28,
        0,
        0,
        kit.shrubbery,
      )
      if (j % 2 === 0) {
        b.block(fx + 0.06, 6.73, fz - 0.04, 0.36, 0.42, 0.36, 0xd9c78a, kit.mat, rng() * 6.28, 0, 0, kit.grass)
      }
      // Seasonal winter-red cyclamen/camellia accent clusters & warm golden fairy micro-lights
      b.dot(fx + (rng() - 0.5) * 0.16, 6.96 + rng() * 0.1, fz + (rng() - 0.5) * 0.12, 0.075, 0.06, 0.075, 0xc7363c, solid, true)
      b.block(
        fx + (rng() - 0.5) * 0.2,
        7.0 + rng() * 0.14,
        fz + (rng() - 0.5) * 0.16,
        0.028,
        0.028,
        0.028,
        0xffe49c,
        glow,
        0,
        0,
        0,
        shade,
      )
    }
    contact(b, pl.x, 6, pl.z, pl.w + 0.3, pl.d + 0.28)
  }

  // 4. 2 Ash-Wood & Charcoal-Steel Rest Benches matching Carillon Plaza eventEdge style
  for (const bench of lucuaNorthBenches) {
    for (const dx of [-0.74, 0.74]) {
      b.block(bench.x + dx, 6.19, bench.z, 0.082, 0.38, 0.52, iron, steel)
      b.block(bench.x + dx, 6.395, bench.z, 0.096, 0.03, 0.6, iron, steel)
    }
    b.block(bench.x, 6.31, bench.z, 1.39, 0.068, 0.09, bronze, steel)
    for (let j = 0; j < 6; j++) {
      const dz = (j - 2.5) * 0.104
      b.block(bench.x, 6.445, bench.z + dz, bench.w, 0.07, 0.088, 0xffffff, pbr.warmOak)
    }
    contact(b, bench.x, 6, bench.z, bench.w + 0.3, bench.d + 0.32)
  }

  // 5. 3 Slim Architectural Bollard Uplights tucked inside the north balustrade curb
  for (const bol of lucuaNorthBollards) {
    b.block(bol.x, 6.02, bol.z, 0.18, 0.04, 0.18, 0x282a2e, steel, 0, 0, 0, shade)
    b.block(bol.x, 6.38, bol.z, 0.12, 0.68, 0.12, 0x34373c, steel, 0, 0, 0, shade)
    b.block(bol.x, 6.77, bol.z, 0.11, 0.1, 0.11, 0xffebc2, glow, 0, 0, 0, shade)
    b.block(bol.x, 6.84, bol.z, 0.13, 0.04, 0.13, 0x282a2e, steel, 0, 0, 0, shade)
    contact(b, bol.x, 6, bol.z, 0.44, 0.44)
  }

  b.finish(125)
}

export function lucuaArt(scene: T.Scene) {
  const shops = new T.Group(),
    gallery = new T.Group()
  shops.name = 'LUCUA East shops'
  gallery.name = 'LUCUA East gallery'
  scene.add(shops, gallery)
  lucuaGround(shops)
  const mark = entryName()
  const northAtlas = buildNorthWalkwayAtlas()
  front(gallery, mark)
  ceiling(gallery)
  apron(gallery, northAtlas)
  northWalkwayFurniture(gallery, scene, northAtlas)
  northAtlas.flush(gallery, 130)
  const lettering = new Batch(gallery)
  for (const fx of lucuaFasciaX) lettering.wall(fx, 9.97, -82.298, 3.9, 0.78, pi, mark)
  lettering.finish()
  return (p: Pos) => {
    const nearby = p.x > -70 && p.x < 202 && Math.abs(p.z + 75) < 93
    shops.visible = nearby && p.y >= -1 && p.y < 7.14
    gallery.visible = p.x > -70 && p.x < 220 && Math.abs(p.z + 85) < 115 && p.y >= -1 && p.y < 19.5
  }
}
