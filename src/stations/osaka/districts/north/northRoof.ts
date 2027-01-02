import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glow,
  label,
  solid,
  steel,
  warm,
} from '../../../../core/art.ts'
import { parseArrow, umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { inRing, localPoint, onRamp, rampPoint, type Point, type Pos } from '../../../../core/world.ts'
import { cinemaHall } from './cinema.ts'
import { diningBays } from './northDining.ts'
import { diningColumns, restaurants, upperRows } from './northDiningLayout.ts'
import { blades, diningEdge, escalatorSigns, flightX, northRoof, upperEdges } from './northRoofLayout.ts'
import { yawaragiGarden, windPlaza } from './roofGardens.ts'
import { showcases } from '../interiors/showcases.ts'

const pi = Math.PI,
  ivory = 0xe9e4da,
  silver = 0xb6b9b4,
  gold = 0xaf8f59,
  black = 0x2f3030
const lightWell = new T.CylinderGeometry(0.5, 0.5, 1, 14)

function edges(g: T.Group, y: number) {
  const b = new Batch(g),
    detail = new Batch(g)
  const plaster = archPlasterMat()
  const pane = archGlass()
  for (const { x, z, width: w, yaw: a, finish } of upperEdges.filter((e) => e.y === y)) {
    const block = (
      u: number,
      h: number,
      v: number,
      W: number,
      H: number,
      D: number,
      color: number,
      m: T.Material = solid,
      dst = b,
    ) => {
      const [X, Z] = localPoint(x, z, a, u, v)
      dst.block(X, h, Z, W, H, D, color, m, a)
    }
    const wall = finish === 'facing',
      entry = finish === 'door'
    const high = y === 26 ? 3.22 : y === 39 ? 4.57 : 5.17
    const h = finish === 'windbreak' ? 1.683 : finish === 'rail' ? 1.091 : high
    if (finish === 'farm') continue
    if (entry) {
      const support = y === 45
      block(0, high / 2 + 1.445, 0, w, high - 2.89, 0.239, support ? 0xb6b098 : 0x6e5949, plaster)
      block(0, 2.872, 0, w, 0.131, 0.537, silver, steel)
      block(0, 2.794, 0, w - 0.072, 0.06, 0.475, 0xffecb6, glow)
      for (const d of [-1, 1]) {
        const sign = support
          ? d > 0
            ? ['風の広場', 'Kaze-no-hiroba Plaza']
            : ['SUPPORT PLAZA', 'サポートプラザ']
          : d > 0
            ? ['和らぎの庭', 'Yawaragi Garden']
            : ['LUCUA DINING', 'ルクアダイニング']
        const [u, v] = localPoint(x, z, a, 0, d * 0.135)
        const signW = Math.min(6.5, w - 0.231)
        b.wall(
          u,
          3.44,
          v,
          signW,
          0.889,
          d > 0 ? a : a + pi,
          umedaFaceMaterial(
            { jp: sign[0], en: sign[1], floor: support ? '11F' : '10F', align: 'center' },
            signW,
            0.889,
            'osc',
            `North roof ${sign[0]}`,
          ),
        )
      }
      continue
    }
    if (wall) {
      const n = Math.max(1, Math.ceil(w / 1.33))
      block(0, h / 2, 0, w, h, 0.155, y === 45 ? 0xd1c9b4 : ivory, plaster)
      block(0, 0.123, 0, w, 0.229, 0.194, 0x655443, steel)
      for (let i = 0; i < n; i++)
        block(w * (i / n - 0.5), h / 2, 0, 0.023, h - 0.022, 0.172, 0x8a7f6a, steel, detail)
      for (let j = 1; j < 4; j++) block(0, (h * j) / 4, 0, w - 0.014, 0.018, 0.183, 0x958875, steel)
      block(0, y === 26 ? 2.94 : 3.612, 0, w, 0.087, 0.28, 0xffefc8, glow)
    } else {
      const n = Math.ceil(w / 1.715)
      block(0, h / 2, 0, w, h, 0.039, ARCH_GLASS_COLOR, pane)
      for (let i = 0; i <= n; i++) block(w * (i / n - 0.5), h / 2, 0, 0.065, h - 0.032, 0.122, silver, steel)
      block(0, 0.074, 0, w, 0.148, 0.154, 0x5d605f, steel)
      block(0, h - 0.064, 0, w, 0.128, 0.213, silver, steel)
      block(0, h - 0.143, 0, w, 0.031, 0.18, warm, glow)
      if (h > 3) {
        block(0, 1.216, 0, w, 0.055, 0.087, ivory, steel)
        block(0, 2.951, 0, w, 0.136, 0.214, black, steel)
        for (let i = 0; i < n; i++)
          block(w * ((i + 0.5) / n - 0.5), 3.79, 0, w / n - 0.073, 1.547, 0.067, 0xbaa595, plaster)
      }
    }
    // Skip the under-slab exterior skirt along the two 10F setback edges crossing
    // directly over 9F LUCUA HALL (y = 38.62 ceiling) so nothing pokes into 9F.
    // On 11F (y = 45), extend the perimeter terrace skirt down to world y = 43.52
    // (local -1.48 m) to seal the 0.62 m daylight slit above the 10F dining ceiling.
    if (y > 26 && !(y === 39 && x > 20.2 && x < 40.6 && z > -104.0 && z < -87.0)) {
      if (y === 45) {
        block(0, -0.74, 0, w, 1.48, 0.182, ivory, plaster)
        block(0, -1.42, 0, w - 0.03, 0.121, 0.226, gold, steel)
      } else {
        block(0, -0.398, 0, w, 0.823, 0.182, ivory, plaster)
        block(0, -0.745, 0, w - 0.03, 0.121, 0.226, gold, steel)
      }
    }
  }
  b.finish(219)
  detail.finish(88)
}

const galleryFlight = northRoof.ramps.find((r) => r.from.y === 26 && r.to.y === 39)!

function panels(g: T.Group, y: number, edge: Point[], h: number, lamps?: { room: Batch; well: Batch }) {
  const b = new Batch(g),
    fine = new Batch(g)
  const plaster = archPlasterMat()
  // Flip Y to +z with rotX = +pi/2 so FrontSide ShapeGeometry faces downward into the hall
  const roof = new T.Shape(edge.map(([x, z]) => new T.Vector2(x, z)))
  const stairs = northRoof.ramps.filter((r) => r.from.y === y && inRing(edge, r.from.x, r.from.z))
  for (const r of stairs) {
    const corners = [
      [0, -1],
      [0, 1],
      [1, 1],
      [1, -1],
    ].map(([k, s]) => {
      const q = rampPoint(r, k ? r.length + 0.13 : -0.18, s * (r.w + 0.13))
      return new T.Vector2(q.x, q.z)
    })
    roof.holes.push(new T.Path(corners))
    const angle = Math.atan2(r.dx, r.dz)
    for (const side of [-1, 1]) {
      const q = rampPoint(r, r.length / 2, side * (r.w + 0.066))
      b.block(q.x, (6 + h) / 2, q.z, 0.138, 6 - h, r.length + 0.342, silver, steel, angle)
      b.block(q.x, h - 0.068, q.z, 0.12, 0.069, r.length + 0.17, 0xffefd5, glow, angle)
    }
  }
  b.block(0, h, 0, 1, 1, 1, ivory, plaster, 0, pi / 2, 0, new T.ShapeGeometry(roof))
  const x0 = Math.min(...edge.map((q) => q[0])),
    x1 = Math.max(...edge.map((q) => q[0]))
  const z0 = Math.min(...edge.map((q) => q[1])),
    z1 = Math.max(...edge.map((q) => q[1]))
  for (let x = x0 + 2.12; x < x1; x += 3.53)
    for (let z = z0 + 1.87; z < z1; z += 3.52) {
      if (!inRing(edge, x, z) || stairs.some((r) => onRamp(r, x, z, 2.52))) continue
      const h0 = y === 39 && x > -27 && x < 19 && z < -76 ? 3.537 : h
      const bright = y === 39 && z < -57 && z > -72
      b.block(x, h0 - 0.035, z, 3.52, 0.071, 3.51, bright ? 0xf5e8d2 : 0xe2dbcf, plaster)
      // The 7F-10F escalator cutout can be seen from the open atrium.
      const lights = !lamps ? b : onRamp(galleryFlight, x, z, 6) ? lamps.well : lamps.room
      for (const d of [-1, 1]) {
        lights.block(x + 0.604 * d, h0 - 0.105, z, 0.201, 0.107, 0.201, 0x554136, steel, 0, 0, 0, lightWell)
        lights.block(x + 0.604 * d, h0 - 0.164, z, 0.164, 0.042, 0.164, 0xfff3cf, glow, 0, 0, 0, lightWell)
      }
      if (bright || y === 26) {
        b.block(x, h0 - 0.112, z - 1.694, 3.541, 0.136, 0.171, 0x6b5237, steel)
        b.block(x, h0 - 0.15, z - 1.581, 3.542, 0.045, 0.051, 0xffe4ae, glow)
      } else {
        fine.block(x, h0 - 0.082, z + 1.35, 1.271, 0.033, 0.291, 0x837565, steel)
        for (let j = -2; j <= 2; j++)
          fine.block(x, h0 - 0.109, z + 1.346 + j * 0.053, 1.249, 0.032, 0.026, 0xbfb9ae, steel)
      }
    }
  b.finish(151)
  lamps?.room.finish(151)
  lamps?.well.finish(151)
  fine.finish(52)
}

function columnDetails(g: T.Group) {
  const b = new Batch(g)
  const plaster = archPlasterMat()
  for (const [x, z] of diningColumns) {
    // Trim column tops cleanly below each bay's ceiling underside (3.466 m in central atrium bay, 4.165 m elsewhere)
    const ceilH = x > -27 && x < 19 && z < -76 ? 3.537 : 4.236
    const colTop = ceilH - 0.075
    const capY = Math.min(3.48, colTop - 0.09)
    const trimH = Math.max(2.6, capY - 0.42)
    const trimMid = 0.34 + trimH / 2
    b.block(x, colTop / 2, z, 0.85, colTop, 0.842, 0xcab89c, plaster)
    b.block(x, 0.174, z, 0.872, 0.329, 0.901, 0x52361f, steel)
    b.block(x, capY, z, 0.917, 0.168, 0.938, 0x754721, steel)
    b.block(x, capY - 0.117, z, 0.891, 0.054, 0.878, 0xffdd98, glow)
    for (const d of [-1, 1]) {
      b.block(x + d * 0.429, trimMid, z - 0.357, 0.034, trimH, 0.077, gold, steel)
      b.block(x + d * 0.429, trimMid, z + 0.357, 0.034, trimH, 0.077, gold, steel)
    }
    contact(b, x, 0.004, z, 2.55, 2.55)
  }
  for (let i = -1; i <= 0; i++) {
    const z = -76.5 + (i * 9.5) / 3
    for (const a of [-1, 1]) b.block(17.81, 1.354, z + a * 0.539, 0.08, 2.68, 1.06, silver, steel)
    b.block(17.81, 2.928, z, 0.139, 0.198, 0.417, warm, glow)
    b.wall(
      17.892,
      3.268,
      z,
      2.539,
      0.47,
      pi / 2,
      umedaFaceMaterial(
        { jp: '中央エレベーター', en: 'ELEVATORS', floor: '10F', icons: ['elevator'] },
        2.539,
        0.47,
        'osc',
        'North 10F elevators',
      ),
    )
  }
  // The return walls at the three junctions are visible from the
  // approaching corridors. Keep their directories in sync with the bays.
  const directory = new T.MeshBasicMaterial({
    map: canvas(1416, 997, (c) => {
      c.fillStyle = '#eee8dc'
      c.fillRect(0, 0, 1416, 997)
      c.fillStyle = '#3e2926'
      c.fillRect(0, 0, 1416, 136)
      label(c, '10F    LUCUA DINING', 56, 71, 64, '#fff7ea')
      for (const [i, r] of [...restaurants].sort((a, b) => a.x - b.x).entries()) {
        const col = Math.floor(i / 13),
          x = col * 452 + 42,
          y = 186 + (i % 13) * 62
        c.fillStyle = '#' + r.ink.toString(16).padStart(6, '0')
        c.fillRect(x, y - 16, 36, 36)
        label(c, r.name, x + 48, y, 28, '#463833', 600, 'left', 371)
        c.fillStyle = '#b9ae9c'
        c.fillRect(x, y + 29, 424, 1)
      }
    }),
  })
  for (const [x, z, yaw] of [
    [116.01, -65.11, -pi / 2],
    [34.51, -105.76, 0],
    [-30.81, -103.84, 0],
  ]) {
    b.block(x, 1.855, z, 3.334, 2.365, 0.106, black, steel, yaw)
    b.wall(x + Math.sin(yaw) * 0.06, 1.858, z + Math.cos(yaw) * 0.06, 3.21, 2.253, yaw, directory)
  }
  b.finish(99)
}

function atriumSigns(scene: T.Scene) {
  const b = new Batch(scene)
  for (const [y, z] of escalatorSigns) {
    b.block(flightX, y + 3.073, z, 4.22, 1.18, 0.14, black, steel)
    b.wall(
      flightX,
      y + 3.073,
      z + 0.076,
      4.08,
      1.082,
      0,
      umedaFaceMaterial(
        { jp: 'シネマ ・ 風の広場', en: 'OSC Cinema 11F / LUCUA Dining 10F', floor: '11F', arrow: 'up' },
        4.08,
        1.082,
        'oscLight',
        'Atrium upper escalator up',
      ),
    )
    b.wall(
      flightX,
      y + 3.073,
      z - 0.076,
      4.08,
      1.082,
      pi,
      umedaFaceMaterial(
        { jp: '時空の広場', en: 'Toki-no-Hiroba Plaza', floor: '5F', arrow: 'up' },
        4.08,
        1.082,
        'oscLight',
        'Atrium upper escalator down',
      ),
    )
    const x = flightX - 2.26
    b.block(x, y + 1.907, z, 0.277, 3.811, 0.232, black, steel)
    for (const side of [-1, 1])
      b.block(x + side * 0.073, y + 1.9, z + 0.124, 0.033, 3.815, 0.032, silver, steel)
  }
  for (const { x, y, z, width, yaw, front, back } of blades) {
    const fArr = parseArrow(front[2])
    const bArr = back ? parseArrow(back[2]) : undefined
    umedaHangingSign(b, {
      x,
      y,
      z,
      w: width,
      rot: yaw,
      theme: front[0].includes('ルクア') ? 'lucua' : 'osc',
      front: { jp: front[0], en: front[1], arrow: fArr },
      back: back
        ? { jp: back[0], en: back[1], arrow: bArr }
        : { jp: '大阪ステーションシティ', en: 'Osaka Station City', arrow: fArr === 'up' ? 'up' : undefined },
      drop: 1.5,
      name: `North roof ${front[0]}`,
    })
  }
  b.finish(96)
}

function galleryLighting(scene: T.Scene) {
  const trim = new Batch(scene)
  const plaster = archPlasterMat()
  const glazing = archGlass()
  // Metal ceiling and portal of the outside escalator, below Wind Plaza.
  trim.block(-34.516, 41.9, -109.86, 0.283, 5.953, 6.94, 0xc4bcb2, plaster)
  for (let i = 0; i < 9; i++)
    trim.block(-34.358, 41.896, -113.11 + i * 0.81, 0.063, 5.942, 0.026, 0x8a837d, steel)
  trim.block(-21.711, 42.522, -109.44, 0.277, 0.83, 6.054, 0x3f3930, steel)
  trim.wall(
    -21.558,
    42.515,
    -109.442,
    4.462,
    0.797,
    pi / 2,
    umedaFaceMaterial(
      { jp: '風の広場 ・ サポートプラザ', en: 'Wind Plaza / Support Plaza', floor: '11F' },
      4.462,
      0.797,
      'osc',
      'Wind Plaza 11F portal',
    ),
  )
  trim.wall(
    -21.86,
    42.516,
    -109.442,
    4.462,
    0.792,
    -pi / 2,
    umedaFaceMaterial(
      { jp: '和らぎの庭 ・ ルクアダイニング', en: 'Yawaragi Garden / LUCUA Dining', floor: '10F' },
      4.462,
      0.792,
      'osc',
      'Yawaragi Garden 10F portal',
    ),
  )
  for (const z of [-113.46, -106.11]) {
    trim.block(-20.96, 40.671, z, 0.14, 3.389, 0.129, silver, steel)
    trim.pipe(-20.96, 42.34, z, -21.71, 42.46, z < -110 ? -112.39 : -106.55, 0.164, silver, steel, true)
  }
  for (let i = 0; i < 42; i++) {
    const x = -31.527 + i * 1.181
    trim.block(x, 44.419, -102.283, 1.163, 0.822, 0.113, 0xc7bfb1, plaster)
    trim.block(x, 44.054, -102.354, 1.181, 0.055, 0.082, warm, glow)
  }
  // Pale coping above the wind garden. Shrubs are visible between
  // a short maintenance windbreak and the building's dark set-back.
  trim.block(-59.04, 51.258, -95.578, 53.956, 2.366, 0.897, 0xccc4b6, plaster)
  for (let i = 0; i < 36; i++) {
    const x = -85.31 + i * 1.502
    trim.block(x, 51.22, -96.055, 0.027, 2.47, 0.042, 0x857c74, steel)
    trim.block(x, 53.219, -95.953, 1.502, 1.643, 0.028, ARCH_GLASS_COLOR, glazing)
    trim.block(x, 53.21, -95.993, 0.055, 1.695, 0.067, silver, steel)
    if (i > 18) trim.dot(x, 52.451, -95.617, 2.202, 1.289, 0.729, i % 3 ? 0x486338 : 0x30482e)
  }
  trim.block(-59.041, 54.068, -95.988, 54, 0.087, 0.143, silver, steel)
  trim.finish(167)
}

function visitorServices(g: T.Group) {
  const b = new Batch(g)
  const clubOuter = umedaFaceMaterial(
    { jp: 'コナミスポーツクラブ', en: 'KONAMI SPORTS CLUB', align: 'center' },
    5.212,
    0.794,
    'links',
    'Konami Sports outer',
  )
  const clubInner = umedaFaceMaterial(
    { jp: 'コナミスポーツクラブ', en: 'KONAMI SPORTS CLUB', align: 'center' },
    6.748,
    0.69,
    'links',
    'Konami Sports inner',
  )
  const plaster = archPlasterMat()
  b.block(-43.34, 4.408, -95.229, 5.28, 0.857, 0.286, 0x831327, steel)
  b.wall(-43.34, 4.406, -95.38, 5.212, 0.794, pi, clubOuter)
  b.block(-51.607, 3.101, -82.24, 6.86, 0.745, 0.13, 0x82172a, steel)
  b.wall(-51.607, 3.101, -82.322, 6.748, 0.69, pi, clubInner)
  const desk = upperRows.find((r) => r.stores[0][0] === 'JTB')!
  const leaflet = new T.MeshBasicMaterial({
    map: canvas(1056, 575, (c) => {
      c.fillStyle = '#eee4d6'
      c.fillRect(0, 0, 1056, 575)
      for (let i = 0; i < 12; i++) {
        c.save()
        c.translate((i % 6) * 176, Math.floor(i / 6) * 288)
        const sky = ['#174e75', '#922f22', '#53754d', '#906787'][i % 4]
        c.fillStyle = sky
        c.fillRect(2, 1, 172, 262)
        c.fillStyle = '#fbdf9c'
        c.beginPath()
        c.arc(116, 101, 30, 0, pi * 2)
        c.fill()
        for (const k of [0, 1]) {
          c.beginPath()
          c.moveTo(2, 211)
          for (let u = 0; u < 17; u++) c.lineTo(3 + u * 10.51, 153 + k * 37 + 26 * Math.cos(i + u * 0.22 + k))
          c.lineTo(173, 252)
          c.lineTo(2, 252)
          c.closePath()
          c.fillStyle = k ? '#e6c9a6' : '#263838'
          c.fill()
        }
        label(
          c,
          [
            '北海道',
            '東北',
            '信州',
            '沖縄',
            '四国',
            '九州',
            '北陸',
            '京都',
            '信州',
            '山陰',
            '瀬戸内',
            '東京',
          ][i],
          86,
          38,
          39,
          '#fffdf3',
          500,
          'center',
          138,
        )
        c.restore()
      }
    }),
  })
  for (const x of [desk.x - 6.87, desk.x, desk.x + 6.87]) {
    b.block(x, 0.753, desk.z + 0.183, 1.823, 1.39, 0.331, ivory, plaster)
    b.wall(x, 0.981, desk.z + 0.011, 1.744, 0.919, pi, leaflet)
    for (const y of [0.51, 0.988]) b.block(x, y, desk.z + 0.001, 1.749, 0.073, 0.026, silver, steel)
  }
  b.finish(83)
}

export function upperDistrict(scene: T.Scene) {
  const deck = (name: string, y: number) => {
    const group = new T.Group()
    group.name = name
    group.position.y = y
    scene.add(group)
    return group
  }
  const bridge = deck('North Gate 7F', 26)
  const hall = deck('North Gate 10F', 39)
  const terrace = deck('Yawaragi Garden', 39)
  const services = deck('Support Plaza', 45)
  const wind = deck('Wind Plaza', 45)
  for (const [g, y] of [
    [bridge, 26],
    [hall, 39],
    [services, 45],
  ] as const)
    edges(g, y)
  const ceilingLights = new T.Group(), wellLights = new T.Group()
  hall.add(ceilingLights, wellLights)
  panels(hall, 39, diningEdge, 4.236, { room: new Batch(ceilingLights), well: new Batch(wellLights) })
  panels(
    services,
    45,
    [
      [-90.55, -95.59],
      [-31.67, -95.59],
      [-31.67, -72.36],
      [-90.55, -72.36],
    ],
    4.4,
  )
  columnDetails(hall)
  visitorServices(services)
  atriumSigns(scene)
  galleryLighting(scene)
  const stream = yawaragiGarden(terrace),
    turn = windPlaza(wind)
  const cinema = cinemaHall(scene),
    rows = showcases(
      scene,
      upperRows.filter((r) => r.y !== 26),
      'North Gate',
    ),
    food = diningBays(scene)
  return (time: number, p: Pos) => {
    const d = Math.hypot(p.x, p.z + 85)
    bridge.visible = p.y >= 0 && d < 161
    hall.visible = p.y >= 0 && d < 221
    // The garden glazing and the Carillon portal also admit oblique
    // views from outside. Only the interior runs are behind solid slabs.
    ceilingLights.visible = p.y >= 24 || p.z < -99.73 || (p.x > 116.16 && p.z < -51.98)
    wellLights.visible = ceilingLights.visible || onRamp(galleryFlight, p.x, p.z, 36)
    services.visible = p.y >= 0 && d < 237
    terrace.visible = wind.visible = p.y >= 0 && d < 247
    if (terrace.visible) stream(time)
    if (wind.visible) turn(time)
    cinema(time, p)
    rows(p)
    food(p)
  }
}
