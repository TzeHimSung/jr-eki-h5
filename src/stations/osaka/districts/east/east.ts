import * as T from 'three'
import { Batch, contact, glow, label, onResetArt, steel, steelGray, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import {
  arcade,
  chayamachiLamps,
  east,
  hankyu,
  nu,
  nuTree,
  terminalBays,
  terminalSpans,
  terminalPosts,
} from './eastLayout.ts'
import type { Site } from '../../../../kit/floorplan.ts'
import { hankyuBrickMuseum } from './brickMuseum.ts'
import { departmentArcade } from './hankyuArcade.ts'
import { hankyuTerminal } from './hankyuTerminal.ts'
import { printAtlas, Prints, storeSigns, type Lease } from '../interiors/retail-print.ts'
import { showroom } from '../interiors/retail.ts'
import { signMaterial, umedaFaceMaterial } from '../../signage/index.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { addPlenumBulkhead, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

// Actual shops by building and level (Hankyu Sanbangai and NU floor guides).
// The order along the smaller shop bays is approximate, not an indoor survey.
const tenants = {
  southWest: [
    ['カスカード', 'bakery'],
    ['TULLY’S COFFEE', 'coffee', '#2b1b16'],
    ['PHOENIX', 'bags', '#184036'],
    ['あやの小路', 'bags'],
    ['壁の穴', 'bento'],
    ['ビアスタンド モルト!!', 'coffee'],
  ],
  southEast: [
    ['どうとんぼり神座', 'bento'],
    ['3COINS', 'bags', '#eee9d8', '#51524f'],
    ['Tabio MEN', 'tailor'],
    ['キーフェル', 'coffee'],
    ['Soup Stock Tokyo', 'bento', '#413a32'],
    ['CAFÉ de CRIÉ', 'coffee', '#663425'],
  ],
  southWestNorth: [
    ['中華料理 梅香', 'bento', '#6e2420'],
    ['一香一会', 'perfume', '#4a3b32', '#fff5ea'],
    ['杉本梁江堂', 'books', '#3e332c'],
    ['りーちあーと', 'books', '#373c46'],
  ],
  books: [
    ['中尾松泉堂書店', 'books'],
    ['古書肆 梁山泊', 'books', '#582d25'],
    ['太田書店', 'books'],
    ['藤沢書店', 'books', '#303732'],
  ],
  upper: [
    ['mister Donut', 'bakery', '#b32a22'],
    ['ブックファースト', 'books'],
    ['カラーフィールド', 'perfume'],
    ['成城石井', 'bento', '#801e24'],
  ],
  centralEast: [['LAWSON HB', 'grocery', '#145ba8']],
  northWest: [
    ['赤白', 'bento'],
    ['ビクター', 'coffee'],
    ['ゼッテリア', 'bakery', '#c17414'],
    ['赤のれん', 'bento'],
  ],
  northEast: [
    ['TACO BELL', 'bento', '#432d75'],
    ['LEPSIM', 'dress'],
    ['Elura', 'knit'],
    ['タビオ', 'knit', '#eeeae5', '#231f1e'],
  ],
  northCentre: [
    ['TULLY’S COFFEE', 'coffee', '#2b1b16'],
    ['Gready Brilliant', 'dress'],
    ['久世福商店', 'bento', '#272323'],
  ],
  northCentreEast: [
    ['レゴ®ストア', 'lifestyle', '#c8102e', '#ffffff'],
    ['Francfranc', 'lifestyle', '#2c2a2e'],
    ['Afternoon Tea LIVING', 'lifestyle', '#4a5b54'],
  ],
  chayamachiWest: [
    ['若菜そば', 'bento', '#4a3225'],
    ['atelier haruka', 'perfume', '#352e3a', '#fff5ea'],
  ],
  chayamachiEast: [['QB PREMIUM', 'lounge', '#223047']],
  nuNorthWest: [['Onitsuka Tiger', 'knit', '#f5f0e5', '#151416']],
  nuNorthEast: [
    ['bois de gui et', 'bags'],
    ['MARcourt', 'dress'],
    ['Lois CRAYON', 'dress', '#6e3b46'],
    ['白山眼鏡店', 'bags'],
  ],
  nuSouth: [
    ['Onitsuka Tiger', 'knit', '#f5f0e5', '#151416'],
    ['MOTHERHOUSE', 'bags'],
    ['glänta', 'perfume'],
    ['JEWELRY MOTHERHOUSE', 'perfume', '#303845'],
  ],
} satisfies Record<string, Lease[]>

function windows(ground: T.Group, central: T.Group, north: T.Group, shopping: T.Group) {
  const sheet = storeSigns(Object.values(tenants).flat())
  const labels = printAtlas(ground.parent!),
    pane = archGlass().clone()
  pane.color.set(ARCH_GLASS_COLOR)
  pane.opacity = 0.14
  pane.side = T.FrontSide
  onResetArt(() => pane.dispose())
  let seed = 615
  function row(
    root: T.Group,
    stores: Lease[],
    x: number,
    y: number,
    z: number,
    length: number,
    angle: number,
  ) {
    const w = length / stores.length,
      s = Math.sin(angle),
      c = Math.cos(angle)
    const walls = new Batch(root),
      stock = new Batch(root),
      p = new Prints(sheet)
    for (const [i, [name, kind]] of stores.entries()) {
      p.select(name)
      const u = (i + 0.5 - stores.length * 0.5) * w
      showroom(walls, stock, p, pane, kind, seed++, x + u * c, y, z - u * s, angle, w, 5.22)
    }
    p.flush(walls, labels)
    walls.finish(98)
    stock.finish(44)
  }
  const side = Math.PI / 2
  row(ground, tenants.southWest, -30, 0, -49, 70, side)
  row(ground, tenants.southWestNorth, -30, 0, -115, 44, side)
  row(ground, tenants.southEast, 33.5, 0, -56, 72, -side)
  row(ground, tenants.books, 33.5, 0, -123, 40, -side)
  row(central, tenants.upper, -38, 6, -71, 62, side)
  row(central, tenants.centralEast, 36.5, 6, -93, 12, -side)
  row(north, tenants.northWest, -33.5, 0, -221, 48, side)
  row(north, tenants.northEast, 28.5, 0, -218, 43, -side)
  row(north, tenants.northCentre, -16.5, 0, -217, 53, -side)
  row(north, tenants.northCentreEast, 6.5, 0, -231, 25, side)
  row(north, tenants.chayamachiWest, -31.3, 6, -191, 24, side)
  row(north, tenants.chayamachiEast, 28, 6, -197.5, 13, -side)
  row(shopping, tenants.nuNorthWest, 4.2, 0, -6.5, 8.0, 0)
  row(shopping, tenants.nuNorthEast, 35.8, 0, -6.5, 32.0, 0)
  row(shopping, tenants.nuSouth, 26, 0, 6, 51.6, Math.PI)
}

function exterior(group: T.Group) {
  const b = new Batch(group)
  const tile = 0xd8cabc
  const facadeGlass = archGlass()
  const stoneMat = jrPbr().honedMarble
  const plasterMat = archPlasterMat()
  for (const { x, z, width, side, j, opening, eastEntrance } of terminalBays) {
    const h = opening ? 6 : 0
    b.block(x, (h + 17.77) / 2, z, 0.13, 17.77 - h, width - 0.04, ARCH_GLASS_COLOR, facadeGlass)
    if (!eastEntrance) b.block(x, 8.96, z - width / 2, 0.52, 17.91, 0.43, tile, stoneMat)
    for (const y of [5.65, 11.58, 17.58]) {
      b.block(x, y, z, 0.81, 0.64, width, 0xe8ddd0, stoneMat)
      b.block(x + side * 0.4, y + 0.25, z, 0.093, 0.16, width, 0x9b8171, steel)
      b.block(x + side * 0.45, y - 0.24, z, 0.063, 0.067, width, warm, glow)
      if (y < 6 && opening) continue
      for (const u of [-1, 0, 1])
        b.block(x + 0.1 * side, y - 3, z + (u * width) / 4, 0.12, 5.27, 0.061, 0x826858, steel)
      if (y > 9) b.block(x - 0.33 * side, y - 3.47, z, 0.08, 3.99, width - 0.11, j % 3 ? 0x333238 : 0x76553f, plasterMat)
    }
    if (j % 4 === 1 && !opening) {
      b.block(x + 0.34 * side, 2.37, z - width / 2, 0.29, 2, 0.26, 0x664533, steel)
      b.block(x + 0.5 * side, 2.4, z - width / 2, 0.31, 1.44, 0.28, warm, glow)
    }
  }
  for (const { x, z, width: w, yaw, entry, street } of terminalSpans) {
    const n = Math.round(w / 4.44),
      pitch = w / n
    const part = (
      u: number,
      y: number,
      v: number,
      W: number,
      H: number,
      D: number,
      c: number,
      m: T.Material = steel,
    ) => {
      const a = x + u * Math.cos(yaw) + v * Math.sin(yaw),
        d = z - u * Math.sin(yaw) + v * Math.cos(yaw)
      b.block(a, y, d, W, H, D, c, m, yaw)
    }
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - n / 2) * pitch
      part(u, 5.76, street ? 1.6 : 0.189, pitch, 0.74, street ? 1.58 : 0.389, 0xb19480)
      part(u, 5.33, street ? 2.25 : 0.339, pitch, 0.065, 0.117, warm, glow)
      part(u, entry ? 14.9 : 12.19, 0, pitch - 0.006, entry ? 6.2 : 11.6, 0.17, ARCH_GLASS_COLOR, facadeGlass)
      part(u, entry ? 14.9 : 12.22, 0.12, 0.176, entry ? 6.2 : 11.78, 0.29, 0xd6c6b2)
    }
  }
  for (const { x, z } of terminalPosts) b.block(x, 8.6, z, 0.37, 17.2, 0.43, tile, stoneMat)
  b.block(0, 8.05, 0.53, 23.42, 2.53, 0.72, 0x441421)
  b.wall(
    0,
    8.05,
    0.92,
    13.64,
    2.38,
    0,
    umedaFaceMaterial(
      { jp: '阪急 大阪梅田駅', en: 'HANKYU OSAKA-UMEDA  HK01', badges: ['HK'], align: 'center' },
      13.64,
      2.38,
      'hankyu',
      'Hankyu exterior fascia',
    ),
  )
  for (const d of [-1, 1]) {
    const z = d > 0 ? -173 : -151
    b.block(-4, 6.4, z, 93.7, 2.39, 0.55, 0xd3c8b4)
    b.wall(
      -5,
      6.4,
      z + 0.31 * d,
      12.05,
      2.28,
      d > 0 ? 0 : Math.PI,
      umedaFaceMaterial(
        { jp: '阪急三番街', en: d > 0 ? 'NORTH BUILDING / 北館' : 'SOUTH BUILDING / 南館', align: 'center' },
        12.05,
        2.28,
        'hankyu',
        `Sanbangai ${d > 0 ? 'North' : 'South'}`,
      ),
    )
    for (let j = -5; j <= 4; j++) {
      b.block(j * 9.2, 4.72, z, 9.15, 0.2, 3.18, 0xe7ddcc)
      b.block(j * 9.2, 4.56, z, 8.3, 0.065, 0.28, 0xfff0ca, glow)
    }
  }
  b.finish()
}

function chayamachi(g: T.Group) {
  const b = new Batch(g)
  const copper = 0x9d5639
  const pbr = oscRetailPbr()
  const plasterMat = archPlasterMat()
  for (let i = 0; i < 15; i++) {
    const x = 1.73 + i * 3.47
    // 1F Corridor Plaza coffered ceiling sealed continuously up to 2F floor slab (5.12..5.98),
    // eliminating the 0.45 m plenum gap between 5.39 and 2F slab soffit 5.84!
    b.block(x, 5.55, -0.3, 3.46, 0.86, 13.06, 0x6b5d54, plasterMat)
    b.block(x, 5.1, -0.26, 0.084, 0.12, 11.5, steelGray, steel)
    for (const d of [-1, 1]) {
      b.block(x, 5.08, d * 4.5, 3.39, 0.064, 0.25, warm, glow)
    }
  }
  // West entrance & east exit ceiling-to-canopy plenum header bulkheads closing the 1F passage throat
  addPlenumBulkhead(b, {
    x0: 1.56,
    z0: -6.82,
    x1: 1.56,
    z1: 6.22,
    yLo: 5.12,
    yHi: 6.16,
    thickness: 0.36,
    color: 0x45342f,
    trimColor: 0x2c2420,
    material: pbr.darkCharcoalFrame,
  })
  addPlenumBulkhead(b, {
    x0: 51.42,
    z0: -6.82,
    x1: 51.42,
    z1: 6.22,
    yLo: 5.12,
    yHi: 5.98,
    thickness: 0.16,
    color: 0x45342f,
    trimColor: 0x2c2420,
    material: pbr.darkCharcoalFrame,
  })
  for (const x of [7, 21, 36, 49]) {
    b.pipe(x, 0, -5.8, x, 5.12, -5.8, 0.72, 0xb8b6b4, jrPbr().honedMarble)
    contact(b, x, 0, -5.8, 1.65, 1.65)
  }
  for (const side of [-1, 1]) {
    const z = side < 0 ? -20 : 14
    const depth = side < 0 ? 20 : 11
    b.block(1.34, 4.88, z, 0.52, 9.93, depth, 0x33404a, steel)
    for (let i = 0; i < depth; i++) {
      b.block(0.46, 4.88, z - depth / 2 + i, 0.56, 9.87, 0.51, i % 3 ? copper : 0x6d3d2d, steel, -0.18)
      b.block(0.07, 4.8, z - depth / 2 + i, 0.12, 9.87, 0.092, 0xde986c)
    }
  }
  b.block(-0.03, 8.74, -1.16, 0.95, 2.63, 18.42, 0x28282a)
  b.wall(
    -0.534,
    8.74,
    -1.16,
    12.78,
    2.34,
    -Math.PI / 2,
    umedaFaceMaterial(
      { jp: 'NU 茶屋町', en: 'NU CHAYAMACHI', align: 'center' },
      12.78,
      2.34,
      'lucua',
      'NU Chayamachi fascia',
    ),
  )
  b.block(-0.37, 6.33, -1.07, 3.42, 0.35, 16.24, 0x45342f, steel)
  b.block(-2.02, 6.24, -1.07, 0.123, 0.091, 15.98, warm, glow)
  for (let i = 0; i < 12; i++) b.block(-0.14, 6.02, -7.73 + i * 1.2, 2.71, 0.115, 0.101, 0xffe1a5, glow)
  b.wall(
    -0.116,
    4.85,
    -14.1,
    4,
    3.31,
    -Math.PI / 2,
    umedaFaceMaterial(
      { jp: 'NU', en: '茶屋町', align: 'center' },
      4,
      3.31,
      'lucua',
      'NU Chayamachi blade',
    ),
  )
  // South copper-fin facade directory highlighting 6F Tower Records & 4F Tower Vinyl
  b.wall(
    -0.116,
    4.85,
    13.8,
    4.2,
    3.31,
    -Math.PI / 2,
    signMaterial(
      'nu-tower-directory',
      4.2,
      3.31,
      (c, w, h) => {
        c.fillStyle = '#23201f'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d9a426'
        c.fillRect(0, 0, w, h * 0.14)
        label(c, 'NU CHAYAMACHI', w * 0.5, h * 0.075, h * 0.08, '#1e1b18', 780, 'center', w * 0.9)
        c.fillStyle = '#e5b822'
        c.fillRect(w * 0.06, h * 0.21, w * 0.88, h * 0.24)
        label(c, '6F  TOWER RECORDS', w * 0.5, h * 0.305, h * 0.095, '#b81d24', 820, 'center', w * 0.82)
        label(c, '梅田NU茶屋町店', w * 0.5, h * 0.405, h * 0.056, '#1f1c18', 650, 'center', w * 0.8)
        c.fillStyle = '#332d29'
        c.fillRect(w * 0.06, h * 0.51, w * 0.88, h * 0.21)
        label(c, '4F  TOWER VINYL', w * 0.5, h * 0.59, h * 0.082, '#f5d47a', 760, 'center', w * 0.82)
        label(c, 'アナログレコード専門', w * 0.5, h * 0.675, h * 0.05, '#e8dcc7', 580, 'center', w * 0.8)
        label(c, '1F CORRIDOR PLAZA · B1–9F', w * 0.5, h * 0.84, h * 0.056, '#f2e6cf', 600, 'center', w * 0.88)
      },
      { pxPerMeter: 150, lit: true, name: 'NU Tower Records directory', theme: 'lucua', role: 'directory' },
    ),
  )
  // NU! CHRISTMAS! 2026 canopy marquee on west copper canopy front
  b.block(-2.14, 6.42, -1.07, 0.06, 0.42, 8.4, 0x3b2620, steel)
  b.wall(
    -2.176,
    6.42,
    -1.07,
    8.2,
    0.36,
    -Math.PI / 2,
    signMaterial(
      'nu-christmas-2026-canopy',
      8.2,
      0.36,
      (c, w, h) => {
        c.fillStyle = '#33221c'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d8a657'
        c.fillRect(0, 0, w, 4)
        c.fillRect(0, h - 4, w, 4)
        label(
          c,
          'NU! CHRISTMAS! 2026   ·   Kuuntele kuusta   1F CORRIDOR PLAZA',
          w * 0.5,
          h * 0.52,
          h * 0.48,
          '#ffefd2',
          740,
          'center',
          w * 0.94,
        )
      },
      { pxPerMeter: 160, lit: true, name: 'NU Christmas 2026 banner', theme: 'lucua', role: 'fascia' },
    ),
  )
  // Chayamachi winter shopping-lane streetlamps, banners & overhead warm festoons
  const streetBanner = signMaterial(
    'chayamachi-winter-banner',
    0.52,
    1.02,
    (c, w, h) => {
      c.fillStyle = '#3a251e'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d49a4c'
      c.fillRect(w * 0.08, h * 0.05, w * 0.84, h * 0.025)
      c.fillRect(w * 0.08, h * 0.925, w * 0.84, h * 0.025)
      label(c, 'NU!', w * 0.5, h * 0.25, h * 0.16, '#ffdf9e', 800, 'center', w * 0.82)
      label(c, '茶屋町', w * 0.5, h * 0.48, h * 0.13, '#fff6e4', 720, 'center', w * 0.82)
      label(c, 'CHAYAMACHI', w * 0.5, h * 0.65, h * 0.068, '#f0cda0', 650, 'center', w * 0.86)
      label(c, 'WINTER 2026', w * 0.5, h * 0.79, h * 0.064, '#e5b268', 650, 'center', w * 0.84)
    },
    { pxPerMeter: 240, lit: true, name: 'Chayamachi winter banner', theme: 'lucua', role: 'fascia' },
  )
  for (const u of chayamachiLamps) {
    for (const side of [-1, 1]) {
      const z = side * 3.38
      b.block(u, 0.24, z, 0.22, 0.48, 0.22, 0x2d2a28, steel)
      b.pipe(u, 0.48, z, u, 4.78, z, 0.068, 0x302e2c, steel)
      b.block(u, 4.94, z, 0.26, 0.28, 0.26, 0xffe4ae, glow)
      b.block(u, 5.11, z, 0.34, 0.05, 0.34, 0x2d2a28, steel)
      for (const h of [2.84, 3.92]) b.block(u, h, side * 3.06, 0.04, 0.04, 0.56, 0x4b3a30, steel)
      b.block(u, 3.38, side * 2.94, 0.024, 1.04, 0.54, 0x453028, steel)
      b.wall(u - 0.018, 3.38, side * 2.94, 0.52, 1.02, -Math.PI / 2, streetBanner)
      b.wall(u + 0.018, 3.38, side * 2.94, 0.52, 1.02, Math.PI / 2, streetBanner)
    }
    // Warm champagne-gold catenary string lights spanning overhead across Chayamachi lane
    let prevZ = -3.32,
      prevY = 4.72
    for (let k = 1; k <= 10; k++) {
      const t = k / 10
      const z = -3.32 + t * 6.64
      const sag = 4 * t * (1 - t)
      const y = 4.72 - sag * 0.24
      b.pipe(u, prevY, prevZ, u, y, z, 0.014, 0x3b332d, steel)
      if (k < 10) b.block(u, y - 0.045, z, 0.065, 0.075, 0.065, k % 2 ? 0xffe19c : 0xffc778, glow)
      prevZ = z
      prevY = y
    }
  }
  // NU! CHRISTMAS! 2026 — 4 m internally-lit woven/tufted sculptural tree "Kuuntele kuusta"
  // (RUGMATAG × Kukka Tanssi, 2026-11-15 to 12-25) in 1F Corridor Plaza
  const { u: tu, v: tv } = nuTree
  const wool = new T.MeshStandardMaterial({ roughness: 0.92, metalness: 0.02 })
  contact(b, tu, 0.014, tv, 2.55, 2.55)
  b.pipe(tu, 0, tv, tu, 0.2, tv, 1.06, 0x764f35)
  b.pipe(tu, 0.2, tv, tu, 0.24, tv, 0.96, 0xffdea0, glow)
  b.pipe(tu, 0.24, tv, tu, 0.42, tv, 1.01, 0xe7ddd0)
  // Softly glowing warm-amber inner lantern core shining through sculpted wool gaps
  const coreTiers: [number, number, number][] = [
    [0.44, 1.38, 0.44],
    [1.38, 2.32, 0.31],
    [2.32, 3.18, 0.2],
    [3.18, 3.68, 0.11],
  ]
  for (const [y0, y1, r] of coreTiers) b.pipe(tu, y0, tv, tu, y1, tv, r, 0xffcc70, glow)
  // 7 layered Nordic tufted-wool petal tiers (ivory, sage-pine, terracotta, ochre, spruce, rose)
  const woolPalette = [0x4c6b56, 0xf0e4cf, 0xb65938, 0x2f4d40, 0xd49c3e, 0x9b5a58, 0xf4ead8]
  const treeTiers: [y: number, r: number, h: number, w: number, d: number, count: number][] = [
    [0.74, 0.74, 0.48, 0.44, 0.28, 10],
    [1.2, 0.65, 0.46, 0.41, 0.26, 9],
    [1.64, 0.56, 0.44, 0.38, 0.24, 8],
    [2.06, 0.47, 0.42, 0.35, 0.22, 8],
    [2.47, 0.38, 0.4, 0.31, 0.2, 7],
    [2.86, 0.29, 0.38, 0.27, 0.18, 6],
    [3.24, 0.2, 0.36, 0.22, 0.16, 5],
    [3.56, 0.11, 0.3, 0.16, 0.14, 4],
  ]
  for (let ti = 0; ti < treeTiers.length; ti++) {
    const [cy, rad, th, pw, , count] = treeTiers[ti]
    // Subtle recessed warm golden lantern glow ring peeking softly between wool petal tiers
    if (ti > 0) b.pipe(tu, cy - th * 0.52, tv, tu, cy - th * 0.44, tv, rad + 0.04, 0xffd782, glow)
    for (let j = 0; j < count; j++) {
      const a = (j / count) * Math.PI * 2 + ti * 0.43
      const tint = woolPalette[(ti + j) % woolPalette.length]
      b.pipe(
        tu + Math.cos(a) * rad,
        cy - th * 0.48,
        tv + Math.sin(a) * rad,
        tu + Math.cos(a) * (rad * 0.92),
        cy + th * 0.48,
        tv + Math.sin(a) * (rad * 0.92),
        pw * 0.56,
        tint,
        wool,
      )
      if ((ti + j) % 2 === 0)
        b.block(
          tu + Math.cos(a + 0.18) * (rad + 0.14),
          cy + 0.04,
          tv + Math.sin(a + 0.18) * (rad + 0.14),
          0.075,
          0.075,
          0.075,
          0xffe6a6,
          glow,
          -a,
        )
    }
  }
  // Glowing sculpted 6-point Nordic crown star at y = 3.92
  b.block(tu, 3.92, tv, 0.12, 0.46, 0.08, 0xffe6a6, glow, 0)
  b.block(tu, 3.92, tv, 0.46, 0.12, 0.08, 0xffe6a6, glow, 0.52)
  b.block(tu, 3.92, tv, 0.08, 0.46, 0.12, 0xffe6a6, glow, -0.52)
  // Companion low tufted wool cones on the circular exhibition dais
  for (const [dx, dz, h, r, tint] of [
    [-0.64, 0.46, 0.44, 0.21, 0xb65938],
    [0.66, 0.42, 0.38, 0.19, 0x4c6b56],
    [0.16, -0.68, 0.48, 0.22, 0xd49c3e],
  ] as const)
    b.pipe(tu + dx, 0.42, tv + dz, tu + dx, 0.42 + h, tv + dz, r, tint, wool)
  // Bilingual exhibition plinth plaque facing the south Corridor Plaza promenade
  b.block(tu, 0.52, tv + 1.04, 0.94, 0.46, 0.06, 0x3b2820, steel)
  b.wall(
    tu,
    0.52,
    tv + 1.076,
    0.88,
    0.4,
    0,
    signMaterial(
      'nu-christmas-plaque',
      0.88,
      0.4,
      (c, w, h) => {
        c.fillStyle = '#2d201a'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d8a556'
        c.fillRect(0, 0, w, 4)
        label(c, 'NU! CHRISTMAS! 2026', w * 0.5, h * 0.26, h * 0.19, '#ffdf9d', 780, 'center', w * 0.92)
        label(c, 'Kuuntele kuusta · タフティングツリー', w * 0.5, h * 0.55, h * 0.15, '#fff6e6', 650, 'center', w * 0.92)
        label(c, '2026.11.15–12.25  NU茶屋町 1F', w * 0.5, h * 0.81, h * 0.12, '#e2c598', 560, 'center', w * 0.92)
      },
      { pxPerMeter: 360, lit: true, name: 'NU Christmas 2026 plaque', theme: 'lucua', role: 'directory' },
    ),
  )
  // Suspended Nordic gold-star & wool-tassel festive pendants along 1F Corridor Plaza ceiling (y >= 4.62)
  for (let i = 0; i < 7; i++) {
    const px = 5.4 + i * 6.9
    for (const side of [-1, 1]) {
      const pz = side * 2.65
      b.pipe(px, 5.04, pz, px, 5.14, pz, 0.015, 0x9d5639, steel)
      b.block(px, 4.88, pz, 0.3, 0.3, 0.07, 0xffe29c, glow, Math.PI / 4)
      b.block(px, 4.62, pz, 0.14, 0.16, 0.14, (i + (side > 0 ? 1 : 0)) % 2 ? 0xb65938 : 0x4c6b56, wool)
    }
  }
  b.finish()
}

export function eastDistrict(scene: T.Scene) {
  const parts: { g: T.Group; x: number; z: number; low: number; high: number; range: number }[] = []
  function part(site: Site, name: string, u: number, v: number, low: number, high: number, range: number) {
    const g = new T.Group(),
      [x, z] = east.at(site).point(u, v)
    g.position.set(site.x, 0, site.z)
    g.rotation.y = site.yaw
    g.name = name
    scene.add(g)
    parts.push({ g, x, z, low, high, range })
    return g
  }
  const ground = part(hankyu, 'Hankyu BIGMAN', 0, -78, -1, 7.2, 144)
  const central = part(hankyu, 'Hankyu 2F', 0, -54, 0.1, 13, 123)
  const top = part(hankyu, 'Hankyu 3F', 0, -55, 5.5, 23, 124)
  const north = part(hankyu, 'Hankyu Sanbangai North', -2, -210, -1, 12, 130)
  const frontage = part(hankyu, 'Hankyu terminal facade', 0, -130, -1, 49, 335)
  const south = part(arcade, 'Hankyu arcade', 0, 46, -1, 15, 148)
  const shopping = part(nu, 'NU Chayamachi', 22, -2, -1, 21, 187)
  const run = hankyuTerminal(ground, central, top, north)
  hankyuBrickMuseum(north)
  windows(ground, central, north, shopping)
  exterior(frontage)
  chayamachi(shopping)
  const ribbon = departmentArcade(south)
  return (time: number, p: Pos) => {
    for (const { g, low, high, x, z, range } of parts)
      g.visible = p.y >= low && p.y < high && Math.hypot(x - p.x, z - p.z) < range
    run(time)
    ribbon(time)
  }
}
