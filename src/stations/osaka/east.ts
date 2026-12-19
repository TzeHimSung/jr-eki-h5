import * as T from 'three'
import { Batch, contact, glass, glow, steel, steelGray, warm } from '../../core/art.ts'
import type { Pos } from '../../core/world.ts'
import { arcade, east, hankyu, nu, terminalBays, terminalSpans, terminalPosts } from './eastLayout.ts'
import type { Site } from './floorplan.ts'
import { hankyuBrickMuseum } from './brickMuseum.ts'
import { departmentArcade } from './hankyuArcade.ts'
import { hankyuTerminal } from './hankyuTerminal.ts'
import { printAtlas, Prints, storeSigns, type Lease } from './retail-print.ts'
import { showroom } from './retail.ts'
import { umedaFaceMaterial } from './signage/index.ts'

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
  nuNorth: [
    ['BIG TIME', 'tailor'],
    ['bois de gui et', 'bags'],
    ['MARcourt', 'dress'],
    ['&ellecy', 'dress', '#66404e'],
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
    pane = glass.clone()
  pane.opacity = 0.126
  pane.side = T.FrontSide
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
  row(shopping, tenants.nuNorth, 26, 0, -6.5, 51.6, 0)
  row(shopping, tenants.nuSouth, 26, 0, 6, 51.6, Math.PI)
}

function exterior(group: T.Group) {
  const b = new Batch(group)
  const tile = 0xd8cabc
  for (const { x, z, width, side, j, opening, eastEntrance } of terminalBays) {
    const h = opening ? 6 : 0
    b.block(x, (h + 17.77) / 2, z, 0.13, 17.77 - h, width - 0.04, 0x507887, glass)
    if (!eastEntrance) b.block(x, 8.96, z - width / 2, 0.52, 17.91, 0.43, tile)
    for (const y of [5.65, 11.58, 17.58]) {
      b.block(x, y, z, 0.81, 0.64, width, 0xd6c8ba)
      b.block(x + side * 0.4, y + 0.25, z, 0.093, 0.16, width, 0x9b8171, steel)
      b.block(x + side * 0.45, y - 0.24, z, 0.063, 0.067, width, warm, glow)
      if (y < 6 && opening) continue
      for (const u of [-1, 0, 1])
        b.block(x + 0.1 * side, y - 3, z + (u * width) / 4, 0.12, 5.27, 0.061, 0x826858, steel)
      if (y > 9) b.block(x - 0.33 * side, y - 3.47, z, 0.08, 3.99, width - 0.11, j % 3 ? 0x333238 : 0x76553f)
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
      part(u, entry ? 14.9 : 12.19, 0, pitch - 0.006, entry ? 6.2 : 11.6, 0.17, 0x607485, glass)
      part(u, entry ? 14.9 : 12.22, 0.12, 0.176, entry ? 6.2 : 11.78, 0.29, 0xd6c6b2)
    }
  }
  for (const { x, z } of terminalPosts) b.block(x, 8.6, z, 0.37, 17.2, 0.43, tile)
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
  for (let i = 0; i < 15; i++) {
    const x = 1.73 + i * 3.47
    b.block(x, 5.8, -0.3, 3.46, 0.28, 13.06, 0x6b5d54)
    b.block(x, 5.59, -0.26, 0.084, 0.19, 11.5, steelGray, steel)
    for (const d of [-1, 1]) {
      b.block(x, 5.46, d * 4.5, 3.39, 0.068, 0.25, warm, glow)
      b.block(x, 8, d * 6.3, 3.45, 4.01, 0.11, 0x477583, glass)
      b.block(x, 7.96, d * 6, 0.097, 4.1, 0.14, 0xccaa92, steel)
      b.block(x, 6.2, d * 5.86, 3.42, 0.16, 0.52, copper, steel)
    }
  }
  for (const x of [7, 21, 36, 49]) {
    b.pipe(x, 0, -5.8, x, 5.59, -5.8, 0.72, 0x9e9da2)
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
  const ground = part(hankyu, 'Hankyu BIGMAN', 0, -78, -1, 5.8, 144)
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
  departmentArcade(south)
  return (time: number, p: Pos) => {
    for (const { g, low, high, x, z, range } of parts)
      g.visible = p.y >= low && p.y < high && Math.hypot(x - p.x, z - p.z) < range
    run(time)
  }
}
