import * as T from 'three'
import {
  Batch,
  contact,
  glow,
  label,
  random,
  steel,
  warm,
} from '../../../../core/art.ts'
import {
  drawArrow,
  hangingLightbox,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
} from '../../signage/index.ts'
import { archGlass, ARCH_GLASS_COLOR } from '../../station/portalKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addShaftCollar, addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import {
  greenPlace,
  bridge,
  hill,
  hillEdge,
  hillRoofEdge,
  summit,
  hillPosts,
  foodEdge,
  foodPosts,
  aobaEdge,
  aobaVoid,
  foodWing,
  greenPlaceRows,
  diningTables,
  cores,
  lobbyMasts,
  terraces,
  skaiTerraceSpots,
} from './greenPlaceLayout.ts'
import { wallRuns } from '../interiors/office.ts'
import { planter } from '../interiors/planter.ts'
import { greeneryKit } from './parkFlora.ts'
import { showcases } from '../interiors/showcases.ts'
import { oscRetailPbr, OscSignAtlas } from '../oscSharedArt.ts'
import type { Site } from '../../../../kit/floorplan.ts'

const white = 0xf5f4ee,
  frame = 0x343938,
  bar = 0xbac2c2
const pi = Math.PI
const post = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const downlightDisk = new T.CylinderGeometry(0.5, 0.5, 1, 16)

// Combined 1F->2F Aoba Plaza escalator well (enclosing ramps 4, 5 & lowerVoid, strictly inside aobaEdge)
const AOBA_LOWER_WELL_ORIGIN = { x: -171.24, z: -171.78, yaw: 0.58853 } as const
const AOBA_LOWER_WELL_HALF = { u: 5.15, v: 8.45 } as const

function orientedRing(
  cx: number,
  cz: number,
  yaw: number,
  hu: number,
  hv: number,
): Point[] {
  return [
    localPoint(cx, cz, yaw, -hu, -hv),
    localPoint(cx, cz, yaw, hu, -hv),
    localPoint(cx, cz, yaw, hu, hv),
    localPoint(cx, cz, yaw, -hu, hv),
  ]
}

// Aoba 2F ceiling polygon notched cleanly around Ramp 3 (hillUV u in [-41.1,-27.2], v in [-1.85,2.35])
const AOBA_2F_CEIL_RING: Point[] = [
  aobaEdge[0],
  aobaEdge[1],
  localPoint(hill.x, hill.z, hill.yaw, -31.24, 2.35),
  localPoint(hill.x, hill.z, hill.yaw, -41.1, 2.35),
  localPoint(hill.x, hill.z, hill.yaw, -41.1, -1.85),
  localPoint(hill.x, hill.z, hill.yaw, -30.68, -1.85),
  ...aobaEdge.slice(2),
]

// Hill 1F ceiling polygon trimmed west of east grand stair Ramp 1 (u <= 48.2)
const HILL_1F_CEIL_RING: Point[] = [
  hillEdge[0],
  hillEdge[1],
  hillEdge[2],
  [45.81, 7.89],
  [48.2, 6.9],
  [48.2, -7.8],
  [45.49, -8.96],
  ...hillEdge.slice(10),
]

// Hill 2F ceiling polygon trimmed west of east grand stair Ramp 2 (u <= 27.6) & notched around Ramp 3
const HILL_2F_CEIL_RING: Point[] = [
  [-33.7, 16.2],
  [-16, 14.18],
  [24.1, 10.28],
  [27.6, 9.7],
  [27.6, -10.9],
  [-1.32, -14.12],
  [-31.14, -17.68],
  [-34, -16.68],
  [-36, -13.21],
  [-36.96, -1.85],
  [-27.2, -1.85],
  [-27.2, 2.35],
  [-37.32, 2.35],
  [-38, 10.4],
  [-37, 14.26],
]

function createGreenPlacePolishAtlas() {
  const atlas = new OscSignAtlas({
    name: 'Umekita Green Place 2F/3F Polish Atlas',
    atlasWidth: 1024,
    maxAtlasHeight: 512,
    pxPerMeter: 170,
    maxPanelW: 768,
    maxPanelH: 256,
    lit: true,
    theme: 'grandGreen',
  })
  // 3F 307 LA BODEGA - CUCHAREO backlit twilight amber Spanish bistro transom
  atlas.addPanel(
    'laBodegaTransom',
    4.6,
    0.78,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#2a1d17')
      grad.addColorStop(1, '#1d1410')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#d99a56'
      c.lineWidth = 3
      c.strokeRect(5, 5, w - 10, h - 10)
      label(c, 'LA BODEGA', w * 0.5, h * 0.25, h * 0.2, '#e8c492', 640, 'center', w * 0.72)
      label(c, 'CUCHAREO', w * 0.5, h * 0.66, h * 0.48, '#ffbe66', 780, 'center', w * 0.84)
    },
    { texts: ['LA BODEGA', 'CUCHAREO'] },
  )
  // 3F 307 LA BODEGA Spanish tapas menu easel card
  atlas.addPanel(
    'laBodegaMenu',
    0.76,
    1.12,
    (c, w, h) => {
      c.fillStyle = '#231b18'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f2eadc'
      c.fillRect(w * 0.07, h * 0.07, w * 0.86, h * 0.86)
      c.fillStyle = '#7c2e24'
      c.fillRect(w * 0.07, h * 0.07, w * 0.86, h * 0.16)
      label(c, 'LA BODEGA', w * 0.5, h * 0.15, h * 0.075, '#fff5e4', 760, 'center', w * 0.76)
      label(c, 'SPANISH TAPAS & PAELLA', w * 0.5, h * 0.32, h * 0.055, '#5a3225', 700, 'center', w * 0.78)
      for (let i = 0; i < 4; i++) {
        const y = h * (0.45 + i * 0.11)
        c.fillStyle = '#cbbba5'
        c.fillRect(w * 0.14, y, w * 0.72, 2)
      }
      label(c, 'DINNER  17:00 – 23:00', w * 0.5, h * 0.84, h * 0.055, '#3b2b24', 660, 'center', w * 0.76)
    },
    { texts: ['LA BODEGA', 'SPANISH TAPAS & PAELLA'] },
  )
  // 2F Aoba Plaza tree-column architectural medallion plaque (2f_greenplace_aoba_plaza_02.jpg)
  atlas.addPanel(
    'aobaPlaque',
    1.76,
    0.58,
    (c, w, h) => {
      c.fillStyle = '#f3f1e9'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#c8c4b8'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      c.fillStyle = '#4e7845'
      c.fillRect(w * 0.08, h * 0.84, w * 0.84, Math.max(3, h * 0.05))
      label(c, 'UMEKITA', w * 0.5, h * 0.25, h * 0.21, '#394c37', 700, 'center', w * 0.78)
      label(c, 'GREEN PLACE', w * 0.5, h * 0.62, h * 0.42, '#222823', 800, 'center', w * 0.88)
    },
    { texts: ['UMEKITA', 'GREEN PLACE'] },
  )
  return atlas
}

function ceilingDown(
  b: Batch,
  edge: readonly Point[],
  height: number,
  voids: readonly (readonly Point[])[] = [],
  tint = 0xf3f1eb,
  mat: T.Material = oscRetailPbr().matteWhiteCeiling,
) {
  const loop = (ring: readonly Point[]) => ring.map(([x, z]) => new T.Vector2(x, z))
  const shape = new T.Shape(loop(edge))
  for (const ring of voids) shape.holes.push(new T.Path(loop(ring)))
  b.block(0, height, 0, 1, 1, 1, tint, mat, 0, pi / 2, 0, new T.ShapeGeometry(shape))
}

function roofCapUp(
  b: Batch,
  edge: readonly Point[],
  height: number,
  voids: readonly (readonly Point[])[] = [],
  tint = 0xd6d3cb,
  mat: T.Material = archPlasterMat(),
) {
  const loop = (ring: readonly Point[]) => ring.map(([x, z]) => new T.Vector2(x, -z))
  const shape = new T.Shape(loop(edge))
  for (const ring of voids) shape.holes.push(new T.Path(loop(ring)))
  b.block(0, height, 0, 1, 1, 1, tint, mat, 0, -pi / 2, 0, new T.ShapeGeometry(shape))
}

function trim(b: Batch, edge: Point[], y: number, skip: number[] = []) {
  const plaster = archPlasterMat()
  wallRuns(edge, (x, z, yaw, w, i) => {
    if (skip.includes(i)) return
    b.block(x, y - 0.48, z, w + 0.12, 0.98, 0.53, white, plaster, yaw)
    for (const dy of [-0.76, -0.84, -0.18]) {
      b.block(
        x,
        y + dy,
        z,
        w + 0.091,
        0.042,
        0.57,
        dy === -0.84 ? 0xffdb9a : 0xb3aea5,
        dy === -0.84 ? glow : steel,
        yaw,
      )
    }
    const n = Math.ceil(w / 1.52)
    for (let j = 1; j < n; j++) {
      const [a, c] = localPoint(x, z, yaw, (j / n - 0.5) * w, 0)
      b.block(a, y - 0.47, c, 0.024, 0.91, 0.57, 0x918e85, steel, yaw)
    }
  })
}

function posts(b: Batch, points: Point[], end: number) {
  const plaster = archPlasterMat()
  for (const [x, z] of points) {
    b.block(x, end / 2, z, 0.62, end, 0.62, white, plaster, 0, 0, 0, post)
    contact(b, x, 0.01, z, 2.54, 2.54)
    for (const y of [0, 6, 12]) {
      if (y >= end) continue
      b.pipe(x, y, z, x, y + 0.311, z, 0.65, bar, steel)
      b.block(x, Math.min(end - 0.3, y + 5.46), z, 1.05, 0.5, 1.05, white, plaster, 0, 0, 0, post)
      b.pipe(x, y + 4.81, z, x, y + 4.916, z, 0.72, 0xffedcf, glow)
    }
  }
}

function screen(b: Batch, x: number, y: number, z: number, w: number, yaw: number) {
  const n = Math.ceil(w / 1.59)
  b.block(x, y + 2.5, z, w, 5.04, 0.043, ARCH_GLASS_COLOR, archGlass(), yaw)
  for (let j = 0; j <= n; j++) {
    const [a, c] = localPoint(x, z, yaw, (j / n - 0.5) * w, 0)
    b.block(a, y + 2.55, c, 0.094, 5.11, 0.118, frame, steel, yaw)
  }
  for (const h of [0.11, 3.27, 4.98]) b.block(x, y + h, z, w, 0.091, 0.116, frame, steel, yaw)
}

function foodCourt(g: T.Group, kit: ReturnType<typeof greeneryKit>, pbr: ReturnType<typeof oscRetailPbr>) {
  const b = new Batch(g),
    details = new Batch(g)
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  posts(b, foodPosts, 17.61)
  for (const y of [6, 12, 18.4]) trim(b, foodEdge, y)
  // Complete 1F (y=5.46), 2F (y=11.48), & 3F (y=17.57 down + 18.36 up) FrontSide PBR ceilings
  ceilingDown(b, foodEdge, 5.46, [], 0xf2f0ea, pbr.matteWhiteCeiling)
  ceilingDown(b, foodEdge, 11.48, [], 0xf3f1ea, pbr.matteWhiteCeiling)
  ceilingDown(b, foodEdge, 17.57, [], 0xf3f1ea, pbr.matteWhiteCeiling)
  roofCapUp(b, foodEdge, 18.36, [], 0xd6d3cb, plaster)
  // 1F & 3F warm oak ceiling slats + 2F architectural glass-grille ceiling (2f_greenplace_deck_foodcourt_01.webp)
  for (const y of [5.09, 17.14]) {
    for (let k = -9; k <= 9; k++) {
      const z = k * 1.92
      b.block(-2.5, y + 0.18, z, 20.12, 0.2, 0.083, 0xf5e8d6, pbr.warmOak)
      for (const x of [-10.5, -5.05, 0.28, 5.58]) {
        b.block(x, y, z, 0.391, 0.076, 0.39, frame, steel)
        b.pipe(x, y - 0.047, z, x, y + 0.075, z, 0.194, warm, glow)
      }
    }
  }
  // 2F Food Court glass-grille ceiling: brushed-steel rectangular frame grid (y=11.30) + low-iron glass panes (y=11.36)
  for (let k = -9; k <= 9; k++) {
    const z = k * 1.92
    b.block(-2.5, 11.3, z, 20.0, 0.082, 0.072, 0xd4d8dc, pbr.brushedAluminum)
    for (const x of [-10.5, -5.05, 0.28, 5.58]) {
      b.block(x, 11.2, z, 0.36, 0.06, 0.36, frame, steel)
      b.pipe(x, 11.155, z, x, 11.23, z, 0.18, warm, glow)
    }
  }
  for (const gx of [-12.4, -7.8, -2.5, 2.8, 7.4]) {
    b.block(gx, 11.3, 0, 0.072, 0.082, 34.8, 0xd4d8dc, pbr.brushedAluminum)
  }
  b.block(-2.5, 11.36, 0, 19.6, 0.024, 34.4, ARCH_GLASS_COLOR, lowIron)
  for (const [v, w] of [
    [-13, 12],
    [0, 7],
    [12.9, 9.2],
  ])
    screen(b, 6.91, 6, v, w, pi / 2)
  for (const y of [6, 12]) {
    b.block(-13.24, y + 2.49, -1.65, 0.22, 5.02, 33.9, 0x473e39, steel)
    for (let j = 0; j < 139; j++) {
      b.block(-13.44, y + 2.47, 14.8 - 0.236 * j, 0.304, 4.87, 0.087, 0xf0dec8, pbr.warmOak)
    }
  }
  for (const [i, [x, z]] of diningTables.entries()) {
    details.block(x, 6.73, z, 2.017, 0.084, 0.79, 0xfaf0e2, pbr.warmOak)
    for (const s of [-1, 1]) {
      details.block(x + 0.647 * s, 6.359, z, 0.081, 0.69, 0.503, 0x4d463e, steel)
      for (const side of [-1, 1]) {
        const u = x + 0.531 * s,
          v = z + side * 0.692
        details.block(
          u,
          6.425,
          v,
          0.451,
          0.061,
          0.46,
          i % 3 === 1 ? 0x7e7a69 : 0xe4ccb4,
          i % 3 === 1 ? plaster : pbr.walnut,
        )
        details.block(u, 6.706, v + side * 0.21, 0.469, 0.328, 0.075, 0xf6e8d4, pbr.warmOak)
        for (const d of [-1, 1])
          details.pipe(
            u + d * 0.145,
            6.421,
            v + side * 0.188,
            u + d * 0.145,
            6.705,
            v + side * 0.211,
            0.032,
            0xe6d0b6,
            pbr.warmOak,
          )
        for (const t of [-1, 1])
          for (const d of [-1, 1]) {
            details.pipe(
              u + t * 0.201,
              6,
              v + d * 0.215,
              u + t * 0.154,
              6.404,
              v + d * 0.161,
              0.028,
              0xd8dce0,
              pbr.darkCharcoalFrame,
            )
          }
      }
    }
    if (i % 3 === 0) {
      details.block(x + 0.4, 6.78, z, 0.447, 0.028, 0.306, 0xd8c2ac, pbr.walnut)
      details.pipe(x + 0.31, 6.791, z, x + 0.31, 6.968, z, 0.123, 0xfaf4ea, pbr.champagneLimestone)
      details.pipe(x + 0.509, 6.793, z, x + 0.509, 6.88, z, 0.19, 0xd0d6d8, pbr.brushedAluminum)
    }
    contact(details, x, 6.004, z, 3.6, 2.94)
  }
  umedaHangingSign(b, {
    x: 5.88,
    y: 9.49,
    z: -5.26,
    w: 3.82,
    h: 0.74,
    rot: pi / 2,
    ceilingY: 11.04,
    theme: 'grandGreen',
    front: { jp: 'フードコート', en: 'FOOD COURT', align: 'center' },
    back: { jp: 'フードコート', en: 'FOOD COURT', align: 'center' },
    name: 'Umekita Green Place Food Court',
  })
  b.wall(
    7.35,
    11.63,
    6.32,
    6.42,
    0.736,
    pi / 2,
    umedaFaceMaterial(
      { jp: 'UMEKITA GREEN PLACE', align: 'center' },
      6.42,
      0.736,
      'oscLight',
      'Umekita Green Place Food Court fascia',
    ),
  )
  planter(b, kit, -7.1, 18.39, 2.19, 21, 2.44, pi / 2, 501, 0.265, 0xfff4d6)
  // 3F 305 焼肉うしごろ twilight storefront brass/walnut mullions & warm doorway uplight
  // (center bay z in [-6.82, +4.18] at x = -5.44 facing +x; strictly y = 12, zero 2F Food Court impact)
  for (const mz of [-6.7, -4.1, -1.32, 1.45, 4.05]) {
    b.block(-5.34, 14.55, mz, 0.08, 4.95, 0.09, 0x9f815c, pbr.brushedBronze)
    details.block(-5.36, 14.55, mz + 0.14, 0.055, 4.9, 0.06, 0xbfa387, pbr.walnut)
  }
  b.block(-5.18, 15.12, -1.32, 0.44, 0.12, 3.8, 0x302b28, pbr.darkCharcoalFrame)
  b.block(-5.18, 15.04, -1.32, 0.36, 0.036, 3.55, 0xffdba4, glow)
  b.block(-5.33, 12.06, -1.32, 0.08, 0.038, 3.4, 0xffd796, glow)
  b.finish()
  details.finish(55)
}

function hillTerrace(
  g: T.Group,
  kit: ReturnType<typeof greeneryKit>,
  pbr: ReturnType<typeof oscRetailPbr>,
  polishAtlas: OscSignAtlas,
) {
  const b = new Batch(g),
    detail = new Batch(g)
  const plaster = archPlasterMat()
  const jp = jrPbr()
  posts(b, hillPosts.slice(0, 6), 17.57)
  posts(b, hillPosts.slice(6), 11.29)
  trim(b, hillEdge, 6, [5, 6])
  trim(b, summit, 12, [5, 12])
  // Complete 1F (y=5.44), 2F (y=11.45 notched around Ramp 3), & 3F (y=17.53 down + 18.35 up) FrontSide PBR ceilings
  ceilingDown(b, HILL_1F_CEIL_RING, 5.44, [], 0xf2f0ea, pbr.matteWhiteCeiling)
  ceilingDown(b, HILL_2F_CEIL_RING, 11.45, [], 0xf2f0ea, pbr.matteWhiteCeiling)
  ceilingDown(b, hillRoofEdge, 17.53, [], 0xf2f0ea, pbr.matteWhiteCeiling)
  roofCapUp(b, hillRoofEdge, 18.35, [], 0xd6d3cb, plaster)
  // Seal Ramp 3 (2F->3F escalator) interlayer between 2F ceiling (11.42) & 3F deck (11.98)
  addWellCollar(b, {
    x0: -41.1,
    x1: -27.2,
    z0: -1.85,
    z1: 2.35,
    yLo: 11.4,
    yHi: 11.98,
    wallColor: 0xf4f2ec,
    trimColor: 0x9aa0a4,
    wallMaterial: plaster,
  })
  trim(b, hillRoofEdge, 18.37)
  for (const y of [5.33, 11.32, 17.28]) {
    for (let i = -32; i < 26; i += 2.3) {
      const span = 11.6 - i * 0.104
      for (const sign of [-1, 1]) {
        const z = sign * (span - 0.66)
        b.block(i, y + 0.09, z, 2.316, 0.19, 0.68, 0xd8d3c9, plaster, sign * 0.104)
        b.block(i, y - 0.05, z, 2.301, 0.049, 0.092, 0xffdea6, glow, sign * 0.104)
        for (const k of [0, 1]) {
          b.block(i, y, z - sign * k * 2.24, 0.16, 0.082, 0.16, 0xffefca, glow)
        }
      }
    }
  }
  b.wall(
    -11.6,
    11.56,
    -15.59,
    13.28,
    0.872,
    pi - 0.112,
    umedaFaceMaterial(
      { jp: 'UMEKITA GREEN PLACE', align: 'center' },
      13.28,
      0.872,
      'oscLight',
      'Umekita Green Place Hill north fascia',
    ),
  )
  b.wall(
    26.75,
    18.03,
    0.18,
    7.17,
    0.688,
    pi / 2,
    umedaFaceMaterial(
      { jp: 'UMEKITA GREEN PLACE', align: 'center' },
      7.17,
      0.688,
      'oscLight',
      'Umekita Green Place Hill roof fascia',
    ),
  )
  for (const y of [5.05, 11.045, 17.074]) {
    const first = y > 10 ? -25 : -31,
      last = y > 12 ? 10 : 24
    for (let x = first; x < last; x += 1.35) {
      for (const d of [-1, 1]) {
        b.block(x, y + 0.09, d * 1.58, 1.366, 0.218, 3.01, 0xf2e2cc, pbr.warmOak)
        b.block(x, y - 0.05, d * 1.58, 0.054, 0.064, 3.12, 0x584937, steel)
        b.block(x, y - 0.06, d * 0.73, 1.289, 0.085, 0.064, warm, glow)
      }
    }
  }
  for (const [i, [y, x, z, w, yaw]] of terraces.entries()) {
    planter(detail, kit, x, y, z, w, 1.19, yaw, i, y === 12 ? 0.39 : 0.326, 0xfff4d6)
  }
  for (const s of [-1, 1]) planter(b, kit, -6.84, 18.14, s * 8.12, 48, 1.82, s * 0.107, s + 24, 0.312, 0xfff4d6)
  // Greenery and seating rise with the grand stairs at Midoribe Hill.
  for (const r of greenPlace.ramps.slice(1, 3)) {
    const angle = Math.atan2(r.dx, r.dz) - hill.yaw
    const [a, c] = localPoint(0, 0, -hill.yaw, r.from.x - hill.x, r.from.z - hill.z)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 18; j++) {
        const height = r.from.y + ((j + 1) * 6) / 18
        const [x, z] = localPoint(a, c, angle, s * (r.w + 0.88), (r.length * (j + 0.5)) / 18)
        detail.block(x, height - 0.182, z, 1.574, 0.52, r.length / 18, 0xebe6dc, pbr.champagneLimestone, angle)
        if (j % 4 !== 3) {
          detail.block(x, height + 0.018, z, 1.51, 0.21, r.length / 18 - 0.024, 0xeedac2, pbr.warmOak, angle)
        } else {
          detail.block(x, height + 0.204, z, 1.51, 0.51, r.length / 18, 0xaba8a0, pbr.travertine, angle)
          detail.block(x, height + 0.441, z, 1.28, 0.973, 1.21, 0xabc471, kit.mat, j, 0, 0, kit.shrubbery)
        }
        detail.block(x, height - 0.39, z, 1.51, 0.042, r.length / 18 + 0.01, 0xffcc78, glow, angle)
      }
    }
  }
  umedaHangingSign(b, {
    x: -25.1,
    y: 9.39,
    z: -0.14,
    w: 5.6,
    h: 0.84,
    rot: pi / 2,
    ceilingY: 11.05,
    theme: 'grandGreen',
    front: { jp: '緑葉の広場・JR大阪駅', en: 'Aoba Plaza / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    back: { jp: 'みどりべの丘・フードコート', en: 'Midoribe Hill / Food Court', arrow: 'up' },
    name: 'Midoribe Hill 2F sign',
  })
  // Unit 107 closed rolling shutter on the south face of the east 1F tenancy
  // block (proud of KITH OSAKA's rear shell at lz = 6.27, clear of the promenade).
  const shutterX = 34.81,
    shutterZ = 6.35,
    shutterW = 11.4,
    shutterH = 3.92
  b.block(shutterX, shutterH / 2 + 0.04, shutterZ, shutterW + 0.32, shutterH, 0.06, frame, steel)
  b.block(shutterX, shutterH - 0.16, shutterZ + 0.05, shutterW + 0.36, 0.44, 0.12, 0x3b403e, steel)
  for (const s of [-1, 1]) {
    b.block(shutterX + s * (shutterW / 2 + 0.1), shutterH / 2 + 0.04, shutterZ + 0.04, 0.14, shutterH, 0.09, frame, steel)
  }
  b.block(shutterX, 1.82, shutterZ + 0.025, shutterW - 0.06, 3.42, 0.03, 0x9ca1a2, steel)
  for (let y = 0.22; y < 3.48; y += 0.118) {
    detail.block(shutterX, y, shutterZ + 0.046, shutterW - 0.1, 0.022, 0.022, 0x676c6d, steel)
  }
  b.block(shutterX, 0.09, shutterZ + 0.045, shutterW - 0.04, 0.12, 0.055, frame, steel)
  b.wall(
    shutterX,
    shutterH - 0.16,
    shutterZ + 0.118,
    2.6,
    0.34,
    0,
    umedaFaceMaterial(
      { jp: '107  準備中', en: 'Unit 107 · Temporarily Closed', align: 'center' },
      2.6,
      0.34,
      'grandGreen',
      'Green Place Unit 107 shutter header',
    ),
  )
  b.wall(
    shutterX,
    1.56,
    shutterZ + 0.066,
    1.16,
    0.72,
    0,
    umedaFaceMaterial(
      { jp: '区画 107 休業中', en: 'Temporarily Closed', align: 'center' },
      1.16,
      0.72,
      'oscLight',
      'Green Place Unit 107 notice',
    ),
  )

  // ---- Targeted 3F Twilight Polish (strictly y = 12, clear of walking lane & ramps!) ----
  const parkYaw = pi - 0.112

  // 1. 3F 301 skai terrace: 3 cream/beige patio parasols + olive bistro tables & rattan chairs
  for (const spot of skaiTerraceSpots) {
    // Weighted matte-charcoal umbrella base + slender central parasol pole
    detail.block(spot.u, 12.025, spot.v, 0.48, 0.045, 0.48, 0x2d3133, pbr.darkCharcoalFrame, spot.yaw)
    detail.pipe(spot.u, 12.04, spot.v, spot.u, 14.52, spot.v, 0.055, 0x303437, steel)
    // Stepped warm cream/beige square patio parasol canopy (FrontSide boxes — 0 DoubleSide!)
    b.block(spot.u, 14.34, spot.v, 2.26, 0.055, 2.26, 0xdfd0ba, pbr.champagneLimestone, spot.yaw)
    b.block(spot.u, 14.42, spot.v, 1.56, 0.065, 1.56, 0xe7d9c5, pbr.champagneLimestone, spot.yaw)
    b.block(spot.u, 14.5, spot.v, 0.72, 0.065, 0.72, 0xefe3d2, pbr.champagneLimestone, spot.yaw)
    detail.block(spot.u, 14.56, spot.v, 0.12, 0.07, 0.12, 0x34383b, pbr.darkCharcoalFrame, spot.yaw)
    // 4 slim dark parasol rib arms underneath
    for (const ang of [0, pi / 2]) {
      detail.block(spot.u, 14.29, spot.v, 2.18, 0.024, 0.032, 0x35393c, steel, spot.yaw + ang + pi / 4)
    }
    // Olive-green square café bistro table (matching 3f_greenplace_skai_terrace_01.jpg!)
    detail.block(spot.u, 12.73, spot.v, 0.78, 0.042, 0.78, 0x5b6656, jp.paintedSteel, spot.yaw)
    for (const s of [-0.26, 0.26]) {
      const [lx, lz] = localPoint(spot.u, spot.v, spot.yaw, s, 0)
      detail.pipe(lx, 12.02, lz, lx, 12.71, lz, 0.032, 0x313538, steel)
    }
    contact(detail, spot.u, 12.008, spot.v, 1.5, 1.4)
    // 2 woven rattan/charcoal patio chairs tucked left & right parallel to skai storefront
    for (const side of [-1, 1]) {
      const [cx, cz] = localPoint(spot.u, spot.v, spot.yaw, side * 0.58, 0)
      detail.block(cx, 12.45, cz, 0.44, 0.055, 0.44, 0xb8a088, pbr.walnut, spot.yaw)
      const [bx, bz] = localPoint(spot.u, spot.v, spot.yaw, side * 0.78, 0)
      detail.block(bx, 12.69, bz, 0.06, 0.42, 0.44, 0xc8b298, pbr.walnut, spot.yaw)
      detail.pipe(cx, 12.02, cz, cx, 12.43, cz, 0.042, 0x323639, steel)
    }
  }
  // Potted olive accents neatly flanking skai's entrance glass
  for (const s of [-5.6, 5.6]) {
    const [px, pz] = localPoint(18, -5.1, parkYaw, s, 0.48)
    detail.block(px, 12.28, pz, 0.56, 0.56, 0.56, 0x444745, pbr.darkCharcoalFrame, 0, 0, 0, post)
    detail.block(px, 12.56, pz, 0.54, 0.62, 0.54, 0x87a86b, kit.mat, s, 0, 0, kit.shrubbery)
  }

  // 2. 3F 307 LA BODEGA – CUCHAREO twilight amber sign/bar glow & Spanish bistro trim
  const [lbX, lbZ] = localPoint(-13.2, -8.14, parkYaw, 0, 0.1)
  b.block(lbX, 15.22, lbZ, 4.78, 0.88, 0.08, 0x261c17, pbr.darkCharcoalFrame, parkYaw)
  const [lbSignX, lbSignZ] = localPoint(-13.2, -8.14, parkYaw, 0, 0.155)
  polishAtlas.stamp('laBodegaTransom', lbSignX, 15.22, lbSignZ, parkYaw, { w: 4.6, h: 0.78 })
  // Warm amber architectural bistro portal mullions & thin 0.04 m vertical bar-glow coves
  for (const s of [-6.0, -2.4, 2.4, 6.0]) {
    const [mx, mz] = localPoint(-13.2, -8.14, parkYaw, s, 0.07)
    b.block(mx, 14.52, mz, 0.1, 4.96, 0.11, 0x2a2625, pbr.darkCharcoalFrame, parkYaw)
  }
  for (const s of [-2.28, 2.28]) {
    const [gx, gz] = localPoint(-13.2, -8.14, parkYaw, s, 0.09)
    b.block(gx, 13.75, gz, 0.04, 3.1, 0.04, 0xffc472, glow, parkYaw)
  }
  const [lbTopX, lbTopZ] = localPoint(-13.2, -8.14, parkYaw, 0, 0.12)
  b.block(lbTopX, 14.74, lbTopZ, 4.68, 0.04, 0.06, 0xffcc80, glow, parkYaw)
  // Slim illuminated Spanish tapas menu easel tucked 0.18 m off glass (inside storefront clearance)
  const [meX, meZ] = localPoint(-13.2, -8.14, parkYaw, 3.15, 0.18)
  detail.block(meX, 12.76, meZ, 0.82, 1.2, 0.07, 0x292320, pbr.darkCharcoalFrame, parkYaw)
  const [meFaceX, meFaceZ] = localPoint(-13.2, -8.14, parkYaw, 3.15, 0.22)
  polishAtlas.stamp('laBodegaMenu', meFaceX, 12.76, meFaceZ, parkYaw, { w: 0.76, h: 1.12 })

  // 3. 3F 302 THE PUBLIC PLUM twilight storefront brass/wood mullions & warm doorway uplight
  const plumYaw = 0.105
  for (const s of [-12.0, -7.2, -2.4, 2.4, 7.2, 12.0]) {
    const [px, pz] = localPoint(-10.3, 7.75, plumYaw, s, 0.08)
    b.block(px, 14.52, pz, 0.08, 4.92, 0.09, 0x9f815c, pbr.brushedBronze, plumYaw)
    const [wx, wz] = localPoint(-10.3, 7.75, plumYaw, s + 0.13, 0.07)
    detail.block(wx, 14.52, wz, 0.055, 4.86, 0.06, 0xd1b084, pbr.warmOak, plumYaw)
  }
  const [plumDoorX, plumDoorZ] = localPoint(-10.3, 7.75, plumYaw, 0, 0.16)
  b.block(plumDoorX, 15.1, plumDoorZ, 4.8, 0.11, 0.36, 0x313531, pbr.darkCharcoalFrame, plumYaw)
  b.block(plumDoorX, 15.02, plumDoorZ, 4.5, 0.036, 0.26, 0xffdba4, glow, plumYaw)
  const [plumBaseX, plumBaseZ] = localPoint(-10.3, 7.75, plumYaw, 0, 0.09)
  b.block(plumBaseX, 12.06, plumBaseZ, 4.5, 0.036, 0.07, 0xffd796, glow, plumYaw)

  b.finish()
  detail.finish(106)
  polishAtlas.flush(g, 96)
}

function aoba(g: T.Group, pbr: ReturnType<typeof oscRetailPbr>, plaqueAtlas: OscSignAtlas) {
  const b = new Batch(g),
    small = new Batch(g)
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  const center = new T.Vector3(-172, 0, -168)
  const canopyEdge = aobaEdge.map(([x, z]): Point => [x + (x - center.x) * 0.08, z + (z - center.z) * 0.063])
  const core0Hole = orientedRing(cores[0][0], cores[0][1], 0.545, 1.71, 1.71)
  const lowerWellHole = orientedRing(
    AOBA_LOWER_WELL_ORIGIN.x,
    AOBA_LOWER_WELL_ORIGIN.z,
    AOBA_LOWER_WELL_ORIGIN.yaw,
    AOBA_LOWER_WELL_HALF.u,
    AOBA_LOWER_WELL_HALF.v,
  )
  // Complete 1F (y=5.42) & 2F (y=11.42) Aoba circular-hole white matte ceilings (2f_greenplace_aoba_plaza_02.jpg)
  ceilingDown(b, aobaEdge, 5.42, [lowerWellHole, core0Hole], 0xf4f2ec, pbr.matteWhiteCeiling)
  addWellCollar(b, {
    x0: -AOBA_LOWER_WELL_HALF.u,
    x1: AOBA_LOWER_WELL_HALF.u,
    z0: -AOBA_LOWER_WELL_HALF.v,
    z1: AOBA_LOWER_WELL_HALF.v,
    yLo: 5.4,
    yHi: 5.98,
    origin: AOBA_LOWER_WELL_ORIGIN,
    wallColor: 0xf4f2ec,
    trimColor: 0x9aa0a4,
    wallMaterial: plaster,
  })
  ceilingDown(b, AOBA_2F_CEIL_RING, 11.42, [aobaVoid, core0Hole], 0xf4f2ec, pbr.matteWhiteCeiling)
  // Recessed warm pinpoint downlights ringing the Aoba Plaza 2F circular opening
  for (let i = 0; i < 16; i++) {
    const t = (i * 2 * pi) / 16
    const lx = center.x + 10.6 * Math.cos(t)
    const lz = center.z + 12.6 * Math.sin(t)
    b.block(lx, 11.4, lz, 0.22, 0.025, 0.22, 0xffecc4, glow, 0, 0, 0, downlightDisk)
  }
  // 3F Aoba roof canopy (strictly FrontSide down + up cap; 0 DoubleSide)
  ceilingDown(b, canopyEdge, 18.43, [aobaVoid], 0xf4f2ec, pbr.matteWhiteCeiling)
  roofCapUp(b, canopyEdge, 19.34, [aobaVoid], 0xd6d3cb, plaster)
  trim(b, canopyEdge, 19.37)
  trim(b, aobaVoid, 18.98)
  trim(b, aobaVoid, 12)
  // Translucent architectural skylight canopy (two opposing FrontSide discs; 0 DoubleSide)
  const shadeGeo = new T.CircleGeometry(1, 36)
  b.block(center.x, 18.99, center.z, 8, 10, 1, ARCH_GLASS_COLOR, lowIron, 0, pi / 2, 0, shadeGeo)
  b.block(center.x, 19.01, center.z, 8, 10, 1, ARCH_GLASS_COLOR, lowIron, 0, -pi / 2, 0, shadeGeo)
  for (let j = 0; j < aobaVoid.length; j += 2) {
    const [x, z] = aobaVoid[j]
    b.pipe(x, 18.69, z, center.x, 19.46, center.z, 0.103, white, steel, true)
    const mid = localPoint(center.x, center.z, 0, (x - center.x) * 0.62, (z - center.z) * 0.62)
    b.pipe(mid[0], 18.52, mid[1], mid[0], 18.89, mid[1], 0.132, warm, glow)
  }
  for (const [x, z] of lobbyMasts) {
    b.block(x, 9.23, z, 1.26, 18.46, 1.26, white, plaster, 0, 0, 0, post)
    for (let j = 0; j < 27; j++) {
      const t = (j * 2 * pi) / 27
      const X = x + 0.635 * Math.cos(t),
        Z = z + 0.635 * Math.sin(t)
      small.pipe(X, 0.18, Z, X, 16.99, Z, 0.063, j % 3 ? 0x4f7846 : 0x9bb783, steel, true)
    }
    for (const y of [0, 6, 12]) {
      b.pipe(x, y, z, x, y + 0.39, z, 1.32, bar, steel)
      b.pipe(x, y + 4.99, z, x, y + 5.28, z, 1.345, white, plaster)
      b.pipe(x, y + 5.28, z, x, y + 5.398, z, 1.33, warm, glow)
    }
    for (let j = 0; j < 8; j++) {
      const yaw = (j * pi) / 4
      b.pipe(x, 16.84, z, x + Math.cos(yaw) * 3.49, 18.35, z + Math.sin(yaw) * 3.49, 0.156, white, steel)
    }
    // 2F Aoba Plaza hanging UMEKITA GREEN PLACE architectural medallion plaque on tree-column mast
    // (mounted at y = 8.48 cleanly above 2F head height; matching 2f_greenplace_aoba_plaza_02.jpg!)
    b.pipe(x, 8.16, z, x, 8.22, z, 1.4, 0x3b4042, pbr.darkCharcoalFrame)
    b.pipe(x, 8.74, z, x, 8.8, z, 1.4, 0x3b4042, pbr.darkCharcoalFrame)
    for (const dir of [0.549, 0.549 + pi]) {
      const [bx, bz] = localPoint(x, z, dir, 0, 0.72)
      b.block(bx, 8.48, bz, 1.84, 0.64, 0.06, 0x34393b, pbr.darkCharcoalFrame, dir)
      const [px, pz] = localPoint(x, z, dir, 0, 0.76)
      plaqueAtlas.stamp('aobaPlaque', px, 8.48, pz, dir, { w: 1.76, h: 0.58 })
    }
  }
  for (const [i, [x, z]] of cores.entries()) {
    if (i === 0) continue // cores[0] hosts the interactive 1F-3F panoramic elevator in umekitaNorthLiftArt.ts
    b.block(x, 9.21, z, 3.38, 18.42, 3.38, ARCH_GLASS_COLOR, lowIron, 0.545)
    for (const s of [-1, 1])
      for (const d of [-1, 1]) {
        const [X, Z] = localPoint(x, z, 0.545, s * 1.67, d * 1.67)
        b.pipe(X, 0, Z, X, 18.44, Z, 0.152, bar, steel, true)
      }
    // Seal 1F->2F, 2F->3F, & 3F roof slab interlayers across the glazed shaft
    for (const [yLo, yHi] of [
      [5.4, 5.995],
      [11.4, 11.995],
      [17.84, 18.44],
    ] as const) {
      addShaftCollar(b, {
        cx: x,
        cz: z,
        width: 3.38,
        depth: 3.38,
        yaw: 0.545,
        yLo,
        yHi,
        wallColor: 0x3e444a,
        accentColor: 0xbac2c2,
      })
    }
    for (const y of [0, 6, 12]) {
      for (const h of [0.118, 4.1]) b.block(x, y + h, z, 3.44, 0.14, 3.44, bar, steel, 0.545)
      for (const dir of [-1, 1]) {
        const yaw = 0.545 + (dir < 0 ? pi : 0)
        const [u, v] = localPoint(x, z, yaw, 0, 1.676)
        b.block(u, y + 1.33, v, 2.41, 2.73, 0.109, 0x697273, steel, yaw)
        b.block(u, y + 1.33, v, 0.019, 2.64, 0.132, frame, steel, yaw)
        b.block(u, y + 2.91, v, 1.73, 0.116, 0.172, warm, glow, yaw)
        const [X, Z] = localPoint(x, z, yaw, 0, 1.73)
        b.wall(
          X,
          y + 3.35,
          Z,
          2.18,
          0.459,
          yaw,
          umedaFaceMaterial(
            { jp: 'エレベーター', en: 'Elevator', floor: `${1 + y / 6}F`, icons: ['elevator'] },
            2.18,
            0.459,
            'grandGreen',
            `Green Place Elevator ${1 + y / 6}F`,
          ),
        )
      }
    }
  }
  for (let i = -6; i <= 6; i++)
    for (const d of [-1, 1]) {
      const t = i * 2.84
      const [a, c] = localPoint(-172, -168, 0.549, d * 9, t)
      b.pipe(a, 5.42, c, a, 5.55, c, 0.18, 0xffdfa6, glow)
      b.pipe(a, 5.55, c, a, 5.863, c, 0.206, bar, steel)
    }
  // Colour transitions in the transparent suspended leaf work over the
  // central escalators, inspired by the railway’s published Aoba Plaza plan.
  const rng = random(267)
  const pigment = [0x72c478, 0x0c8e66, 0x48b5a9, 0x76bdb9, 0xc4dd76]
  const leaf = new T.OctahedronGeometry(0.5)
  for (let i = 0; i < 109; i++) {
    const t = i * 2.399,
      r = Math.sqrt(rng()) * 4.79,
      x = center.x + Math.cos(t) * r,
      z = center.z + Math.sin(t) * r
    const h = 11.67 + r * 0.58 + rng() * 2.27
    small.pipe(x, h, z, x, 18.71, z, 0.012, bar, steel)
    small.block(x, h, z, 0.274, 0.86, 0.127, pigment[i % 5], i % 7 ? pbr.clearGlass : glow, t, 0.33, -0.3, leaf)
  }
  umedaHangingSign(b, {
    x: -176.25,
    y: 9.31,
    z: -166.35,
    w: 6.77,
    h: 0.86,
    rot: 0.549,
    ceilingY: 11.4,
    theme: 'grandGreen',
    front: { jp: 'グラングリーン大阪・うめきた公園', en: 'Grand Green Osaka / Umekita Park', arrow: 'up' },
    back: { jp: 'JR大阪駅・ルクア イーレ', en: 'JR Osaka Station / LUCUA 1100', badges: ['JR'], arrow: 'up', theme: 'osc' },
    name: 'Aoba Plaza 2F to Park',
  })
  umedaHangingSign(b, {
    x: -162.56,
    y: 9.38,
    z: -150.7,
    w: 6.45,
    h: 0.86,
    rot: pi + 0.813,
    ceilingY: 11.4,
    theme: 'osc',
    front: { jp: 'ルクア イーレ・JR大阪駅', en: 'LUCUA 1100 / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    back: {
      jp: 'うめきたグリーンプレイス・うめきた公園',
      en: 'Umekita Green Place / Umekita Park',
      arrow: 'up',
      theme: 'grandGreen',
    },
    name: 'Aoba Plaza 2F to Station',
  })
  umedaHangingSign(b, {
    x: -161.91,
    y: 3.47,
    z: -171.6,
    w: 6.32,
    h: 0.84,
    rot: 1.022,
    ceilingY: 5.5,
    theme: 'jrDark',
    front: { jp: '大阪駅 うめきた地下口', en: 'JR Osaka Station / Umekita Gate', badges: ['JR'], arrow: 'down' },
    back: { jp: '緑葉の広場・うめきた公園', en: 'Aoba Plaza / Umekita Park', arrow: 'up', theme: 'grandGreen' },
    name: 'Aoba Plaza 1F to Umekita Gate',
  })
  b.finish()
  small.finish(81)
  plaqueAtlas.flush(g, 92)
}

function approach(g: T.Group) {
  const b = new Batch(g)
  const plaster = archPlasterMat()
  const jp = jrPbr()
  const signFront = signMaterial(
    'green-place-bridge-front',
    4.65,
    0.596,
    (c, w, h) => {
      const split = Math.round(w * 0.595)
      c.fillStyle = '#262825'
      c.fillRect(0, 0, split, h)
      const asz = h * 0.54
      drawArrow(c, h * 0.42, h * 0.5, asz, 'up', '#f6f6ee')
      const lx = h * 0.82
      const lw = split - lx - h * 0.16
      label(c, 'うめきたグリーンプレイス', lx, h * 0.34, h * 0.34, '#f8f8ed', 780, 'left', lw)
      label(c, 'Umekita Green Place', lx, h * 0.72, h * 0.21, '#dce5df', 560, 'left', lw)

      c.fillStyle = '#ffd400'
      c.fillRect(split, 0, w - split, h)
      drawArrow(c, split + h * 0.42, h * 0.5, asz, 'up', '#14161a')
      const rx = split + h * 0.82
      const rw = w - rx - h * 0.14
      label(c, 'うめきた公園', rx, h * 0.34, h * 0.34, '#14161a', 800, 'left', rw)
      label(c, 'Umekita Park', rx, h * 0.72, h * 0.21, '#26282c', 600, 'left', rw)
    },
    {
      pxPerMeter: 280,
      maxW: 1536,
      maxH: 256,
      lit: true,
      name: 'Green Place bridge sign front',
      theme: 'grandGreen',
      arrows: ['up', 'up'],
      texts: ['うめきたグリーンプレイス', 'Umekita Green Place', 'うめきた公園', 'Umekita Park'],
      role: 'umeda-wayfinding',
    },
  )
  const signBack = umedaFaceMaterial(
    { jp: 'JR大阪駅・ルクア大阪', en: 'JR Osaka Station / LUCUA osaka', badges: ['JR'], arrow: 'up' },
    4.65,
    0.596,
    'osc',
    'Green Place bridge sign back',
  )
  for (let i = 1; i <= 4; i++) {
    const [x, z] = bridge[i - 1],
      [X, Z] = bridge[i]
    const yaw = Math.atan2(X - x, Z - z),
      length = Math.hypot(X - x, Z - z)
    const n = Math.ceil(length / 4.9)
    if (i === 1) continue
    // The canopy covers a narrow central strip; leave the glazing clear
    // along the deck edges so the ramp and park can be seen from the bridge.
    b.block((x + X) / 2, 10.134, (z + Z) / 2, 5.33, 0.265, length + 0.65, white, plaster, yaw)
    for (const s of [-1, 1]) {
      const [u, v] = localPoint((x + X) / 2, (z + Z) / 2, yaw, s * 2.62, 0)
      b.block(u, 9.993, v, 0.25, 0.228, length + 0.1, steelGrey, steel, yaw)
      b.block(u, 9.841, v, 0.114, 0.064, length + 0.21, warm, glow, yaw)
    }
    for (let j = 0; j < n; j++) {
      const [u, v] = localPoint(x, z, yaw, 0, (length * (j + 0.5)) / n)
      b.block(u, 9.968, v, 4.91, 0.14, 0.062, 0xb8b7ad, jp.paintedSteel, yaw)
      for (const side of [-1, 1]) {
        const [a, c] = localPoint(u, v, yaw, side * 2.48, 0)
        b.pipe(a, 6, c, a, 9.93, c, 0.141, bar, steel, true)
        b.pipe(a, 6.92, c, a, 7.044, c, 0.154, 0xf6df9e, glow)
      }
      const [a, c] = localPoint(u, v, yaw, -1.31, 0)
      b.block(a, 6.026, c, 0.319, 0.031, length / n, 0xffffff, jp.tactilePbr, yaw)
      for (const off of [-0.109, -0.037, 0.037, 0.109]) {
        const [A, C] = localPoint(a, c, yaw, off, 0)
        b.block(A, 6.047, C, 0.021, 0.017, length / n, 0xffffff, jp.tactilePbr, yaw)
      }
      if (i === 4 && j === 4) {
        hangingLightbox(b, {
          x: u,
          y: 9.214,
          z: v,
          w: 4.65,
          h: 0.596,
          rot: yaw + pi,
          front: signFront,
          back: signBack,
          theme: 'grandGreen',
          ceilingY: 10.02,
          depth: 0.12,
        })
      }
    }
  }
  b.block(-127.6, 10.136, -110.94, 6.09, 0.289, 6.09, white, plaster, 0, 0, 0, post)
  b.finish(179)
}
const steelGrey = 0x909597

export function greenPlaceArt(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'Green Place'
  scene.add(group)
  const kit = greeneryKit(scene)
  const pbr = oscRetailPbr()
  const polishAtlas = createGreenPlacePolishAtlas()
  function at(site: Site) {
    const g = new T.Group()
    g.position.set(site.x, 0, site.z)
    g.rotation.y = site.yaw
    group.add(g)
    return g
  }
  foodCourt(at(foodWing), kit, pbr)
  hillTerrace(at(hill), kit, pbr, polishAtlas)
  aoba(group, pbr, polishAtlas)
  approach(group)
  const display = showcases(scene, greenPlaceRows, 'Green Place')
  return (p: Pos) => {
    group.visible = p.y > -3 && Math.hypot(p.x + 165, p.z + 176) < 343
    display(p)
  }
}
