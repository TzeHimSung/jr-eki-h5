import * as T from 'three'
import { Batch, contact, glass, glow, label, solid, steel, steelGray, warm } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { ARCH_GLASS_COLOR, archGlass, frostedBandMat } from './portalKit.ts'
import { random } from '../../../core/random.ts'
import { localPoint, type Point, type Pos } from '../../../core/world.ts'
import { lightPool, stone, streetTree } from '../city/forecourtGarden.ts'
import { busGlass, jrBays } from '../city/forecourtLayout.ts'
import { plazaLantern } from '../districts/north/northDistrict.ts'
import { greeneryKit } from '../districts/umekita/parkFlora.ts'
import { drawArrow, signMaterial } from '../signage/index.ts'
import { jrBusBoards } from '../signage/jrBusBoards.ts'
import { bollards, southPerimeterArt } from './southPerimeterArt.ts'
import { westPerimeterArt } from './westPerimeterArt.ts'
import {
  apronBeds, apronRails, corridorBins, southBenches, taxiLamps, taxiRails,
  northBenches, bins, boardingRails, boardingZ, carillonPiers, directories, glazedRails, greenPlacePiers,
  carillonBeds, carillonRails, carillonTotem, cityBeds, cityBins, cityLamps, cityRails,
  northColumns, northCurbZ, northRails, perimeterLamps, planters, skywalkPiers,
  inogateBeds, inogateLamps, inogateRails, islandBeds, kitteBeds, kittePosts, westBins,
  southColumnHeight, southColumns, squareBeds, windscreens, type Pier,
} from './perimeter1fLayout.ts'

const black = 0x252629, charcoal = 0x515255, brown = 0x49302a, pi = Math.PI
const round = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const chamfer = new T.CylinderGeometry(0.415, 0.5, 1, 32)
const capital = new T.CylinderGeometry(0.5, 0.298, 1, 32)

function piers(scene: T.Scene) {
  const structure = new T.Group()
  structure.name = '1F bridge piers'
  scene.add(structure)
  const b = new Batch(structure)
  function pier(p: Pier, cladding: T.Material, color: number, span: number) {
    const { x, z, yaw, base, diameter, top } = p
    // Footings continue through the pavement to the lower asphalt datum.
    b.block(x, -0.057, z, base, 0.446, base, 0x716e69, stone, 0, 0, 0, round)
    b.block(x, 0.219, z, base, 0.108, base, 0xbab7b1, stone, 0, 0, 0, chamfer)
    const h = top - 0.84
    b.block(x, (h + 0.25) / 2, z, diameter, h - 0.25, diameter, color, cladding, yaw, 0, 0, round)
    for (const y of [0.3, h - 0.084])
      b.block(x, y, z, diameter + 0.055, 0.074, diameter + 0.055, charcoal, steel, 0, 0, 0, round)
    for (const y of [1.52, 3.63])
      b.block(x, y, z, diameter + 0.005, 0.014, diameter + 0.005, 0x777875, steel, 0, 0, 0, round)
    b.block(x, top - 0.624, z, diameter * 1.62, 0.454, diameter * 1.62, color, steel, yaw, 0, 0, capital)
    b.block(x, top - 0.363, z, span, 0.112, 1.29, 0x949796, steel, yaw)
    b.block(x, top - 0.19, z, span - 0.072, 0.26, 1.02, 0x63696b, steel, yaw)
    b.block(x, top - 0.047, z, span + 0.058, 0.094, 1.34, 0xb8bab7, steel, yaw)
    contact(b, x, 0, z, base * 1.9, base * 1.9)
  }
  for (const p of skywalkPiers) pier(p, steel, 0xc5c9c8, 3.15)
  for (const p of greenPlacePiers) pier(p, steel, 0xe1dfd6, 3.88)
  for (const p of carillonPiers) pier(p, stone, 0xe4dfd9, 1.64)
  b.finish()
}

function terminalStructure(b: Batch) {
  // The baked sidewalk edge jogs behind the straight railing. Seat its
  // posts on a continuous dark kerb, not in the gap above the road mesh.
  for (const [a, end] of busGlass) {
    b.block((a + end) / 2, -0.123, northCurbZ - 0.86, end - a, 0.23, 2.66, 0x545252, stone)
    b.block((a + end) / 2, 0.014, northCurbZ, end - a, 0.072, 0.226, 0x797571, stone)
  }
  for (const x of northColumns) {
    b.block(x, 2.75, northCurbZ, 1.05, 5.57, 1.05, 0xf4f5f2, steel, 0, 0, 0, round)
    for (const [y, d, h, color] of [
      [0.103, 1.16, 0.206, 0x454344], [0.217, 1.108, 0.04, steelGray],
      [1.68, 1.055, 0.016, 0x929499], [3.63, 1.055, 0.016, 0x929499],
      [5.438, 1.175, 0.244, 0xd8dadd],
    ]) b.block(x, y, northCurbZ, d, h, d, color, y < 0.15 ? stone : steel, 0, 0, 0, round)
    contact(b, x, 0, northCurbZ, 1.94, 1.94)
  }
  for (const x of southColumns) {
    const h = southColumnHeight(x)
    b.block(x, h / 2, -77, 0.702, h, 0.71, 0xb6aa9e, stone)
    b.block(x, 0.105, -77, 0.72, 0.21, 0.72, charcoal, steel)
    b.block(x, h - 0.14, -77, 0.75, 0.214, 0.77, 0x918a83, steel)
  }
  // The western ceiling stops at the entrance recess instead of putting
  // a second roof through Akatsuki's open escalator well.
  for (const [x0, x1, h] of [[-120, -21, 5.32], [109, 115.6, 5.34]]) {
    const n = Math.ceil((x1 - x0) / 3.1), step = (x1 - x0) / n
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * step
      b.block(x, h + 0.115, -79.06, step - 0.016, 0.23, 6.22, 0xebe6dc)
      b.block(x, h + 0.174, -82.135, step, 0.354, 0.086, 0x78716a, steel)
      b.block(x, h - 0.021, -81.76, step - 0.036, 0.048, 0.089, warm, glow)
      for (const z of [-80.94, -78.56]) {
        b.pipe(x, h - 0.036, z, x, h + 0.008, z, 0.255, charcoal, steel)
        b.pipe(x, h - 0.055, z, x, h - 0.034, z, 0.181, warm, glow)
      }
    }
  }
  const glazedNorth = new Set(glazedRails)
  for (const r of northRails) {
    if (glazedNorth.has(r)) continue
    const { x, width } = r
    const z = northCurbZ, n = Math.ceil(width / 1.91), step = width / n
    for (const h of [0.178, 0.939, 1.033])
      b.pipe(x - width / 2, h, z, x + width / 2, h, z, h > 1 ? 0.071 : 0.042, black, steel)
    for (let i = 0; i <= n; i++) {
      const u = x + step * (i - n / 2)
      b.pipe(u, 0, z, u, 1.085, z, 0.082, black, steel)
      b.pipe(u, 0, z, u, 0.167, z, 0.126, black, steel)
      b.dot(u, 1.107, z, 0.137, 0.137, 0.137, black, steel)
      if (i < n) for (let j = 1; j <= 10; j++) {
        const px = u + j * step / 11
        b.block(px, 0.56, z, 0.022, 0.777, 0.026, 0x252529, steel)
      }
    }
  }
}

function boardingEdge(b: Batch) {
  for (const { x, width } of boardingRails) {
    const z = boardingZ, count = Math.ceil(width / 2.48), step = width / count
    b.block(x, 0.103, z, width, 0.168, 0.127, 0x261f1c, steel)
    b.block(x, 1.079, z, width, 0.082, 0.174, 0x382621, steel)
    for (let i = 0; i <= count; i++) {
      const u = x + (i - count / 2) * step
      b.block(u, 0.552, z, 0.077, 1.1, 0.19, 0x352d2a, steel)
      if (i === count) continue
      const edge = i === 0 || i + 1 === count
      const margin = edge ? 0.19 : 0.056
      b.block(u + step / 2, 0.586, z, step - margin * 2, 0.924, 0.112, brown, steel)
      b.block(u + step / 2, 1.02, z, step - margin * 2, 0.033, 0.14, 0x725148, steel)
      if (edge) for (const s of [0.09, 0.15, step - 0.15, step - 0.09])
        b.block(u + s, 0.576, z, 0.021, 0.947, 0.048, steelGray, steel)
    }
  }
  for (const { x, alighting } of jrBays) {
    const z = boardingZ + 1.28, s = alighting ? 1 : -1
    for (const o of [-0.84, 0.84]) {
      b.block(x + o, 0.016, z, 0.049, 0.014, 1.92, 0xeee9d6)
      b.block(x + o, 0.018, z + 1.014, 0.22, 0.015, 0.077, 0x9d392d)
    }
    b.block(x, 0.016, z, 0.69, 0.015, 1.35, alighting ? 0x37675b : 0x66504b)
    b.block(x, 0.027, z - 0.053 * s, 0.092, 0.012, 0.7, 0xfffbed)
    for (const d of [-1, 1])
      b.block(x + 0.104 * d, 0.028, z + 0.222 * s, 0.083, 0.012, 0.37, 0xfffbed, solid, -s * d * 0.674)
  }
  // Continuous yellow guidance inside the queue and waiting rows.
  for (const [a, end] of [[-119, -34.18], [-33.82, 111]]) {
    const x = (a + end) / 2
    b.block(x, 0.018, -85.39, end - a, 0.025, 0.324, 0xf2eb32, jrPbr().tactilePbr)
    for (const d of [-0.116, -0.038, 0.038, 0.116])
      b.block(x, 0.036, -85.39 + d, end - a, 0.014, 0.027, 0xffff42, jrPbr().tactilePbr)
  }
}

function recycling(b: Batch, banks: typeof bins, doubleSided = false) {
  for (const { x, z } of banks) {
    for (let i = 0; i < 3; i++) {
      const u = x + (i - 1) * 0.45
      b.block(u, 0.061, z, 0.44, 0.122, 0.56, charcoal, steel)
      b.block(u, 0.499, z, 0.414, 0.761, 0.518, 0xd2e0db, glass)
      for (const dx of [-0.2, 0.2]) b.block(u + dx, 0.5, z, 0.022, 0.825, 0.543, steelGray, steel)
      b.block(u, 0.922, z, 0.445, 0.198, 0.556, 0xc2c3c2, steel)
      for (const side of doubleSided ? [-1, 1] : [1]) {
        b.block(u, 0.922, z + side * 0.281, 0.39, 0.148, 0.018, [0x235696, 0x167154, 0xba3a29][i])
        b.block(u, 0.94, z + side * 0.294, 0.254, 0.077, 0.014, black)
      }
    }
  }
}

function seating(b: Batch, rows: typeof northBenches) {
  for (const { x, z, width, zone, pitch, seats } of rows) {
    const indoor = zone === 'terminal'
    for (const side of [-1, 1]) {
      const u = x + side * width * 0.359
      b.block(u, 0.19, z, indoor ? 0.153 : 0.394, 0.38, 0.568, indoor ? steelGray : 0xb6ada1, indoor ? steel : stone)
      b.block(u, 0.042, z, 0.424, 0.084, 0.606, charcoal, steel)
    }
    b.block(x, 0.34, z, width - 0.16, 0.109, 0.48, charcoal, steel)
    if (indoor) {
      for (const seat of seats) {
        const u = seat.x
        b.block(u, 0.429, z, pitch - 0.024, 0.082, 0.594, 0x47505b)
        b.block(u, 0.686, z - 0.259, pitch - 0.024, 0.552, 0.087, 0x57636a, steel, 0, -0.106)
        b.block(u - 0.324, 0.63, z - 0.032, 0.039, 0.057, 0.452, steelGray, steel)
        b.block(u - 0.324, 0.544, z + 0.15, 0.039, 0.176, 0.041, steelGray, steel)
      }
    } else {
      for (let j = -3; j <= 3; j++)
        b.block(x, 0.429, z + 0.094 * j, width, 0.082, 0.086, j % 3 ? 0x966442 : 0xab7853)
      if (zone === 'apron') for (const s of [-1, 1]) {
        const u = x + s * (width / 2 - 0.098)
        b.block(u, 0.234, z, 0.192, 0.466, 0.674, 0xdbd4ca, stone)
        b.block(u, 0.103, z - 0.34, 0.123, 0.021, 0.012, warm, glow)
      }
    }
    contact(b, x, 0, z, width + 0.85, 1.47)
  }
}

function forecourtGarden(b: Batch, beds: typeof planters, lamps: readonly Point[], planting: 'mixed' | 'hedge' | 'indoor' = 'mixed') {
  const kit = greeneryKit(b.parent)
  const rand = random(351)
  for (const [x, z] of lamps) {
    plazaLantern(b, x, z)
    // Keep the Exit 79 sidewalk lamp pool strictly on solid pavement clear of the open stair well.
    lightPool(b, x, 0.026, z, x > 155 && z < -80 ? 3.4 : 5.41)
  }
  for (const [i, bed] of beds.entries()) {
    const { x, z, width: w, depth: d, tree } = bed
    const indoor = planting === 'indoor', dark = carillonBeds.includes(bed) || indoor
    b.block(x, 0.081, z, w - 0.16, 0.162, d - 0.16, charcoal, steel)
    b.block(x, 0.143, z, w - 0.085, 0.048, d - 0.085, 0xffd387, glow)
    b.block(x, 0.255, z, w - 0.04, 0.19, d - 0.04, dark ? 0x434749 : 0x9e988f, stone)
    b.block(x, 0.374, z, w, 0.092, d, dark ? 0x6a6d6b : 0xe4ddd0, stone)
    b.block(x, 0.424, z, w - 0.38, 0.019, d - 0.38, 0x493930)
    contact(b, x, 0, z, w + 0.89, d + 0.84)
    if (planting !== 'mixed') {
      // Sparse winter crowns and the matching light strands share the
      // very same specimen and transform. Keep the clipped hedge low.
      if (tree) streetTree(b, x, 0.43, z, i % 3 === 1 ? 0 : 3, i, bed.treeHeight, true)
      const nx = Math.ceil((w - 0.43) / 0.59), nz = Math.ceil((d - 0.43) / 0.59)
      for (let j = 0; j < nx; j++) for (let k = 0; k < nz; k++) {
        const u = x + ((j + 0.5) / nx - 0.5) * (w - 0.43)
        const v = z + ((k + 0.5) / nz - 0.5) * (d - 0.43)
        const reeds = indoor && (j + 2 * k) % 3 === 0
        const shade = indoor ? (reeds ? 0xc4c981 : 0x609870) : j % 3 === 1 ? 0x85a671 : 0x759965
        b.block(u, 0.418, v, 0.72, (reeds ? 0.78 : 0.56) + rand() * 0.046, 0.72,
          shade, kit.mat, rand() * pi, 0, 0, reeds ? kit.grass : kit.shrubbery)
      }
      continue
    }
    if (tree) streetTree(b, x, 0.43, z, cityBeds.includes(bed) ? 0 : 1 + i % 2, i, bed.treeHeight)
    const count = Math.ceil(w / 0.57)
    for (let j = 0; j < count; j++) for (const side of [-1, 1]) {
      const u = x + (w - 0.96) * (j / (count - 1) - 0.5), v = z + side * (d - 1) * 0.42
      const reeds = (i + j + side) % 4 === 0, size = rand() * 0.18 + 0.49
      b.block(u, 0.42, v, size, size, size, reeds ? 0xe4be77 : 0x93b378, kit.mat,
        rand() * 6.28, 0, 0, reeds ? kit.grass : kit.shrubbery)
    }
  }
}

function squarePaving(b: Batch) {
  // Stone inlays turn back before the dual carriageway. No stripe across
  // the asphalt could be mistaken for another pedestrian crossing.
  for (const { x, z, width, depth } of squareBeds) {
    const w = width + 2.41, d = depth + 3.64
    for (const s of [-1, 1]) {
      b.block(x, 0.012, z + s * d / 2, w, 0.01, 0.272, 0x95918d, stone)
      b.block(x, 0.012, z + s * (d / 2 - 0.237), w - 0.39, 0.01, 0.086, 0xe6ddcc, stone)
      b.block(x + s * (w / 2 - 0.136), 0.012, z, 0.272, 0.01, d - 0.273, 0x95918d, stone)
    }
  }
}

function roadside(b: Batch, sections: typeof cityRails, finish = 0x3f3732) {
  const railGlass = archGlass()
  const fritBand = frostedBandMat()
  for (const { x, z, width, yaw, glazed } of sections) {
    const metal = glazed ? steelGray : finish
    const count = Math.ceil(width / 1.82), step = (width - 0.096) / count
    b.block(x, 1.034, z, width, 0.076, glazed ? 0.132 : 0.097, metal, steel, yaw)
    if (glazed) {
      // Grounded extruded dark aluminum base channel + brushed gasket cap seated on curb
      b.block(x, 0.055, z, width, 0.11, 0.114, 0x2c3035, steel, yaw)
      b.block(x, 0.12, z, width - 0.02, 0.02, 0.122, steelGray, steel, yaw)
    } else {
      b.block(x, 0.194, z, width, 0.052, 0.072, metal, steel, yaw)
      b.block(x, 0.644, z, width, 0.044, 0.048, metal, steel, yaw)
    }
    for (let i = 0; i <= count; i++) {
      const t = step * (i - count / 2)
      const [a, c] = localPoint(x, z, yaw, t, 0)
      b.pipe(a, 0, c, a, 1.078, c, 0.073, metal, steel)
      b.pipe(a, 0, c, a, 0.127, c, 0.096, charcoal, steel)
      if (i === 0 || i === count) b.pipe(a, 0.858, c, a, 0.943, c, 0.078, 0xfff3cc)
      if (!glazed || i === count) continue
      const [u, v] = localPoint(x, z, yaw, t + step / 2, 0)
      b.block(u, 0.563, v, step - 0.087, 0.866, 0.026, ARCH_GLASS_COLOR, railGlass, yaw)
      for (const hy of [0.77, 0.835]) {
        b.block(u, hy, v, step - 0.11, 0.024, 0.032, 0xe5eaec, fritBand, yaw)
      }
    }
  }
}

function carillonDirections(b: Batch) {
  const { x, z, width, height } = carillonTotem
  b.block(x, 0.107, z, width, 0.214, 0.34, charcoal, stone)
  b.block(x, height / 2 + 0.091, z, width - 0.03, height - 0.182, 0.232, 0x223133, steel)
  b.block(x, height - 0.051, z, width - 0.08, 0.025, 0.254, warm, glow)
  for (const side of [1, -1]) {
    const towardStairs = side > 0 ? 'downRight' : 'upLeft'
    // 79 is the JR plan's staircase reference, not a second Metro exit.
    const rows = [
      ['御堂筋北口', 'Midosuji North Exit', towardStairs],
      ['ヨドバシ梅田', 'Yodobashi Umeda / via 2F', towardStairs],
      ['リンクス梅田', 'LINKS UMEDA / via 2F', towardStairs],
      ['地下鉄梅田駅  3A', 'Umeda Sta. / JR図 79番出入口', side > 0 ? 'right' : 'left'],
    ] as const
    const face = signMaterial('carillon-1f-' + side, width - 0.117, 2.174, (c, w, h) => {
      c.fillStyle = '#123234'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f6d35e'
      c.fillRect(0, 0, w, h * 0.135)
      label(c, '1F   OSAKA STATION CITY', w / 2, 0.069 * h, w * 0.069, '#14252a', 750, 'center', w * 0.91)
      for (const [i, [jp, en, arrow]] of rows.entries()) {
        const v = h * (0.239 + i * 0.213)
        drawArrow(c, w * 0.112, v, w * 0.12, arrow, '#f9d066')
        label(c, jp, w * 0.213, v - h * 0.033, w * 0.087, '#fffefa', 720, 'left', w * 0.75)
        label(c, en, w * 0.213, v + h * 0.044, w * 0.046, '#d8e5df', 560, 'left', w * 0.75)
        c.fillStyle = '#719393'
        c.fillRect(w * 0.04, v + 0.105 * h, w * 0.92, 1.5)
      }
    }, { name: 'Carillon 1F directions', theme: 'osc', texts: rows.map(row => row[0]), pxPerMeter: 328 })
    b.wall(x, 1.344, z + side * 0.124, width - 0.117, 2.174, side > 0 ? 0 : pi, face)
  }
  contact(b, x, 0, z, width + 0.69, 0.979)
}

function transitions(b: Batch) {
  for (const { x, z, yaw, width } of windscreens) {
    b.block(x, 0.263, z, width, 0.526, 0.29, 0xbcb5aa, stone, yaw)
    b.block(x, 2.016, z, width - 0.042, 3.016, 0.06, 0xb8d5da, glass, yaw)
    b.block(x, 3.545, z, width, 0.15, 0.266, charcoal, steel, yaw)
    b.block(x, 3.449, z, width - 0.11, 0.045, 0.208, warm, glow, yaw)
    for (const d of [-1, 1]) {
      const [u, v] = localPoint(x, z, yaw, d * (width / 2 - 0.042), 0)
      b.block(u, 1.799, v, 0.083, 3.596, 0.138, steelGray, steel, yaw)
    }
    const green = x < -40
    const poster = signMaterial('north-return-' + green, 1.19, 1.77, (c, w, h) => {
      c.fillStyle = green ? '#15473d' : '#1e345b'
      c.fillRect(0, 0, w, h)
      label(c, 'OSAKA STATION CITY', w / 2, h * 0.076, w * 0.055, '#ffffff', 650, 'center')
      for (let i = 0; i < 19; i++) {
        c.strokeStyle = i % 4 ? '#8fb9be' : '#f7c27a'
        c.lineWidth = i % 4 ? 1.4 : 5
        c.beginPath()
        c.arc(w * 0.22, h * 0.294, (i + 1) * w * 0.044, -0.63, 1.97)
        c.stroke()
      }
      label(c, green ? 'うめきたの冬' : '時空の広場', w / 2, h * 0.81, w * 0.114, '#fff7eb', 720, 'center')
      label(c, green ? 'UMEKITA PARK' : 'TOKI-NO-HIROBA', w / 2, h * 0.913, w * 0.079, '#ffcf91', 650, 'center')
    }, { name: 'North Gate seasonal vitrine', pxPerMeter: 280 })
    b.block(x, 1.75, z, 1.291, 1.871, 0.152, 0x524d46, steel, yaw)
    for (const d of [-1, 1]) {
      const [u, v] = localPoint(x, z, yaw, 0, d * 0.083)
      b.wall(u, 1.75, v, 1.19, 1.77, d > 0 ? yaw : yaw + pi, poster)
    }
  }
  for (const { x, z, type, width } of directories) {
    const thin = type === 'north'
    const signs = type === 'square' ? [
      ['うめきた公園', 'Umekita Park', -1], ['イノゲート大阪', 'Inogate Osaka', -1],
      ['JR高速バスターミナル', 'JR Highway Bus', 1], ['JR大阪駅 北口', 'JR Osaka Station', 1],
    ] as const : [
      ['グランフロント大阪', 'Grand Front Osaka', 0], ['うめきた広場', 'Umekita Plaza', 0],
      ['JR大阪駅 北口', 'JR Osaka Station', 0], ['交番', 'Police', x < -26.2 ? 1 : -1],
    ] as const
    b.block(x, 0.081, z, width, 0.162, 0.34, charcoal, steel)
    b.block(x, 1.318, z, width - 0.047, 2.352, 0.237, 0x253637, steel)
    for (const side of [-1, 1]) {
      const face = signMaterial('north-directory-' + [type, x < -26.2, side].join(':'), width - 0.12, 2.176, (c, w, h) => {
        c.fillStyle = '#122e31'
        c.fillRect(0, 0, w, h)
        label(c, 'OSAKA STATION CITY', w / 2, h * 0.048, h * 0.042, '#e8ece2', 680, 'center', w * 0.918)
        if (!thin) {
          c.fillStyle = '#ecebe5'
          c.fillRect(0, 0.102 * h, w, h * 0.466)
          label(c, '1F   エリアマップ    Area Map', w * 0.048, h * 0.15, h * 0.034, '#1e4242', 680)
          for (const [u, v, a, d, color] of [
            [0.05, 0.21, 0.31, 0.101, '#70a579'], [0.41, 0.21, 0.28, 0.101, '#c4b6a1'],
            [0.057, 0.35, 0.286, 0.098, '#6697b5'], [0.41, 0.38, 0.252, 0.069, '#a9778a'],
            [0.719, 0.38, 0.239, 0.069, '#a9778a'], [0.41, 0.33, 0.55, 0.03, '#467983'],
            [0.057, 0.474, 0.902, 0.06, '#bac3c4'],
          ] as const) {
            c.fillStyle = color
            c.fillRect(u * w, v * h, w * a, h * d)
          }
          label(c, 'PARK', w * 0.134, h * 0.263, h * 0.023, '#ffffff')
          label(c, 'INOGATE', w * 0.105, h * 0.4, h * 0.023, '#ffffff')
          label(c, 'JR BUS', w * 0.692, h * 0.345, h * 0.021, '#ffffff')
          label(c, 'JR OSAKA', w * 0.5, h * 0.504, h * 0.029, '#162f35', 750, 'center')
          label(c, '●', w * (type === 'square' ? 0.378 : 0.687), h * 0.396, h * 0.048, '#df3027', 800, 'center')
        }
        const step = h * (thin ? 0.212 : 0.103)
        for (const [i, [jp, en, direction]] of signs.entries()) {
          const v = h * (thin ? 0.19 : 0.618) + i * step
          const arrow = direction ? (direction * side > 0 ? '→' : '←') : (i < 2) === (side > 0) ? '↑' : '↓'
          label(c, arrow, w * 0.102, v + 0.13 * step, step * 0.46, '#fed676', 720, 'center', w * 0.126)
          label(c, jp, w * 0.205, v, step * 0.351, '#ffffff', 700, 'left', w * 0.762)
          label(c, en, w * 0.205, v + 0.346 * step, step * 0.234, '#d8e5d7', 580, 'left', w * 0.752)
          c.fillStyle = '#85a3a1'
          c.fillRect(w * 0.05, v + 0.675 * step, w * 0.9, 1.2)
        }
      }, { pxPerMeter: 328, theme: 'osc', texts: signs.map(row => row[0]), name: 'North Gate 1F ' + type })
      b.wall(x, 1.324, z + side * 0.124, width - 0.12, 2.176, side > 0 ? 0 : pi, face)
    }
    b.block(x, 2.444, z, width - 0.087, 0.021, 0.26, warm, glow)
    contact(b, x, 0, z, width + 0.69, 0.979)
  }
}

export function perimeter1fArt(scene: T.Scene) {
  piers(scene)
  const terminal = new T.Group()
  terminal.name = 'JR terminal and north forecourt'
  scene.add(terminal)
  const b = new Batch(terminal)
  terminalStructure(b)
  boardingEdge(b)
  recycling(b, bins)
  seating(b, northBenches)
  transitions(b)
  forecourtGarden(b, planters, perimeterLamps)
  squarePaving(b)
  roadside(b, carillonRails)
  carillonDirections(b)
  const refresh = jrBusBoards(b)
  b.finish(155)
  const rotary = new T.Group()
  rotary.name = 'City Bus waiting sidewalks'
  scene.add(rotary)
  const curb = new Batch(rotary)
  forecourtGarden(curb, cityBeds, cityLamps)
  roadside(curb, cityRails)
  recycling(curb, cityBins)
  curb.finish(155)
  const south = new T.Group()
  south.name = 'South apron and Sakurabashi'
  scene.add(south)
  const plaza = new Batch(south)
  seating(plaza, southBenches)
  recycling(plaza, corridorBins)
  forecourtGarden(plaza, apronBeds, taxiLamps, 'hedge')
  roadside(plaza, apronRails)
  roadside(plaza, taxiRails)
  southPerimeterArt(plaza)
  plaza.finish(170)
  const west = new T.Group()
  west.name = 'Sakurabashi and West Gate forecourts'
  scene.add(west)
  const street = new Batch(west)
  forecourtGarden(street, islandBeds, [], 'indoor')
  forecourtGarden(street, kitteBeds, [], 'hedge')
  forecourtGarden(street, inogateBeds, inogateLamps, 'hedge')
  roadside(street, inogateRails, 0x2d3236)
  recycling(street, westBins, true)
  bollards(street, kittePosts)
  westPerimeterArt(street)
  street.finish(175)
  refresh(0)
  return (time: number, p: Pos) => {
    west.visible = p.y >= -1 && Math.hypot(p.x + 215, p.z + 30) < 286
    rotary.visible = p.y >= -1 && Math.hypot(p.x - 110, p.z - 71) < 225
    south.visible = p.y >= -1 && Math.hypot(p.x + 39, p.z - 94) < 254
    terminal.visible = p.y >= -1 && Math.abs(p.z + 94) < 240 && p.x > -365 && p.x < 306
    if (terminal.visible) refresh(time)
  }
}
