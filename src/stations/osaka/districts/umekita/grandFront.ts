import * as T from 'three'
import {
  Batch,
  contact,
  glass,
  glow,
  label,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { doubleBanner, signMaterial, umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import {
  approachPosts,
  atriumEdge,
  forestTreeCenter,
  grandRows,
  masts,
  northEdge,
  northWing,
  perimeter,
  southEdge,
  southWing,
} from './grandLayout.ts'
import { glazedStrip, wallRuns } from '../interiors/office.ts'
import { showcases } from '../interiors/showcases.ts'
import type { Site } from '../../../../kit/floorplan.ts'

const fin = 0x303236,
  lip = 0xb2b0a4,
  pearl = 0xe8e7de
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 28)
const ivory = new T.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.57, side: T.DoubleSide })
ivory.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 panel;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n panel=position.xy;')
  shader.fragmentShader =
    'varying vec2 panel;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 p=abs(fract(panel/vec2(2.,1.2))-.5);
    float seam=smoothstep(.488,.496,max(p.y,p.x));
    vec2 cell=abs(fract(panel/vec2(8.,4.8))-.5);
    float slot=smoothstep(.202,.209,cell.x)*(1.-smoothstep(.233,.243,cell.x));
    float light=slot*step(.045,cell.y);
    float vent=step(cell.x,.045)*step(cell.y,.255);
    diffuseColor.rgb*=1.-.43*seam-.56*vent*(.65+.32*sin(355.*cell.y))-.64*slot;
    totalEmissiveRadiance+=vec3(2.2,1.83,1.42)*light;
  `,
    )
}
function floorBand(b: Batch, outline: Point[], hole: Point[], y: number) {
  const path = (ring: Point[]) => ring.map(([x, z]) => new T.Vector2(x, -z))
  const shape = new T.Shape(path(outline))
  if (hole.length) shape.holes.push(new T.Path(path(hole)))
  b.block(0, y - 0.43, 0, 1, 1, 1, pearl, ivory, 0, -Math.PI / 2, 0, new T.ShapeGeometry(shape))
}
function galleryEdge(b: Batch, hole: Point[], y: number, trim: number) {
  wallRuns(hole, (x, z, angle, len) => {
    b.block(x, y - 0.4, z, len + 0.04, 0.79, 0.28, trim, solid, angle)
    b.block(x, y - 0.12, z, len + 0.04, 0.058, 0.337, 0xeec98b, glow, angle)
    b.block(x, y - 0.76, z, len + 0.04, 0.062, 0.32, 0x464542, steel, angle)
    b.block(x, y + 0.61, z, len, 1.06, 0.048, 0x99c1ca, glass, angle)
    b.block(x, y + 1.16, z, len + 0.036, 0.094, 0.082, 0x545553, steel, angle)
    const n = Math.round(len / 1.64)
    for (let i = 0; i < n; i++) {
      const [a, c] = localPoint(x, z, angle, len * (i / n - 0.5), 0)
      b.block(a, y + 0.52, c, 0.04, 1.13, 0.046, steelGray, steel, angle)
    }
  })
}

function envelope(g: T.Group, site: Site, panes: T.Material) {
  const b = new Batch(g),
    north = site === northWing,
    top = north ? 35 : 30
  for (const { site: anchor, y, x, z, yaw, length: w, open, jambs } of perimeter) {
    if (site !== anchor) continue
    const at = (u: number, depth: number) => localPoint(x, z, yaw, u, depth)
    const segment = (
      u: number,
      v: number,
      h: number,
      W: number,
      H: number,
      D: number,
      color: number,
      m: T.Material = solid,
    ) => {
      const [X, Z] = at(u, v)
      b.block(X, h, Z, W, H, D, color, m, yaw)
    }
    if (!open) {
      segment(0, 0, y + 2.86, w, 5.65, 0.055, 0x7b9eaa, glass)
      for (const h of [0.13, 1.29, 4.35, 5.4]) segment(0, 0, y + h, w, 0.093, 0.174, fin, steel)
      for (let j = -w / 2 + 0.07; j < w / 2; j += 1.64) segment(j, 0, y + 2.76, 0.112, 5.6, 0.124, fin, steel)
    } else {
      for (const side of jambs) segment(side * (w / 2 - 0.11), 0, y + 2.87, 0.21, 5.73, 0.23, fin, steel)
    }
    segment(0, 0, y + 5.73, w + 0.16, 0.53, 0.43, fin, steel)
    segment(0, 0, y + 5.42, w + 0.068, 0.073, 0.46, warm, glow)
    if (y === 0) continue
    const n = Math.max(1, Math.ceil(w / 19))
    for (let j = 0; j < n; j++) {
      const [a, c] = at(((j + 0.5) / n - 0.5) * w, -0.71)
      b.wall(a, (top + 12) / 2, c, w / n + 0.045, top - 12, yaw, panes)
    }
    segment(0, 0, (top + 12) / 2, w + 0.042, top - 12, 0.08, 0x82a4bf, glass)
    // Closely spaced vertical fins follow the curved Umekita elevation.
    const bays = Math.max(1, Math.round(w / (north ? 1.61 : 1.17)))
    for (let j = 0; j < bays; j++) {
      const u = w * (j / bays - 0.5)
      segment(
        u,
        0.123,
        (top + 12) / 2,
        0.148,
        top - 11.8,
        j % 3 ? 0.57 : 0.885,
        north ? 0x434a4b : 0x473e36,
        steel,
      )
      if (j % 3 === 0) segment(u, 0.577, (top + 12) / 2, 0.079, top - 12, 0.067, 0xab997c, steel)
    }
    const stories = north ? 5 : 4
    for (let j = 0; j <= stories; j++) {
      const h = 12 + (j / stories) * (top - 12)
      segment(0, 0, h, w + 0.16, 0.28, 0.51, fin, steel)
      segment(0, 0.32, h - 0.147, w + 0.11, 0.068, 0.14, 0xffe5b8, glow)
    }
    segment(0, 0, top, w + 0.24, 0.48, 1.43, lip, steel)
    segment(0, 0.74, top - 0.1, w + 0.22, 0.14, 0.082, 0xffd58a, glow)
  }
  b.finish()
}

function promenade(g: T.Group) {
  const b = new Batch(g)
  const slot: Point[] = [
    [-5.77, 0.85],
    [4.16, 0.85],
    [4.16, -104],
    [-5.77, -104],
  ]
  // Above the double-height Sozo-no-michi, alternating timber soffits,
  // gallery bridges and a continuous line of warm-white clerestory light.
  for (const h of [11.8, 16.43, 20.96, 25.5]) {
    floorBand(b, southEdge, slot, h)
    galleryEdge(b, slot, h, pearl)
    for (const sign of [-1, 1]) {
      const x = sign < 0 ? -9.5 : 8.56
      for (let i = 0; i < 35; i++) {
        const z = -4 - i * 2.88
        b.block(x, h + 2.09, z, 0.08, 3.89, 2.84, i % 4 === 1 ? 0x67523e : 0x8c6a46, i % 3 ? solid : glow)
        b.block(x - sign * 0.21, h + 3.75, z, 0.123, 0.071, 2.74, 0xffe6b0, glow)
        b.block(x - sign * 0.3, h + 2, z + 1.38, 0.106, 4.1, 0.087, fin, steel)
        b.block(x - sign * 0.35, h + 2.06, z, 0.024, 3.88, 2.821, 0x8eabb4, glass)
      }
    }
  }
  floorBand(b, southEdge, [], 30)
  for (let i = 0; i < 41; i++) {
    const z = -1.36 - 2.51 * i
    const lit = i % 14 === 10 || i % 14 === 11
    const h = i % 14 < 5 ? 23.94 : 15.89
    for (let k = -2; k <= 2; k++) {
      b.block(
        -0.77 + k * 1.91,
        h,
        z,
        1.896,
        0.194,
        2.495,
        lit ? 0xfffbdd : k % 2 ? 0x5f4d3e : 0x554231,
        lit ? glow : solid,
      )
      b.block(-1.71 + k * 1.91, h - 0.112, z, 0.047, 0.05, 2.51, brass, steel)
    }
    if (i % 14 === 1) {
      b.block(-0.79, 11.47, z, 10.12, 0.75, 3.8, pearl)
      for (const d of [-1, 1]) {
        b.block(-0.79, 12.44, z + d * 1.84, 10.12, 1.43, 0.049, 0x91b4bf, glass)
        b.block(-0.79, 13.14, z + d * 1.84, 10.12, 0.069, 0.138, steelGray, steel)
        b.block(-0.79, 11.17, z + d * 1.876, 10.12, 0.047, 0.114, warm, glow)
      }
    }
    for (const s of [-1, 1]) {
      b.block(-0.8 + s * 4.62, 10.98, z, 0.141, 0.135, 2.5, 0xffe2b2, glow)
      for (const d of [0.04, 0.19])
        b.block(-0.9 + s * (4.01 + d), 6.021, z, 0.048, 0.024, 2.5, 0x745d45, steel)
      b.dot(-0.84 + s * 3.561, h - 0.14, z, 0.189, 0.046, 0.174, warm, glow, true)
    }
  }
  umedaHangingSign(b, {
    x: -1,
    y: 9.43,
    z: -39,
    w: 5.4,
    h: 0.88,
    rot: 0,
    ceilingY: 11.12,
    theme: 'grandFront',
    front: {
      jp: '北館・ナレッジキャピタル',
      en: 'North Building / Knowledge Capital',
      arrow: 'up',
    },
    back: {
      jp: 'JR大阪駅・うめきた広場',
      en: 'JR Osaka Station / Umekita Plaza',
      badges: ['JR'],
      arrow: 'up',
    },
    name: 'Sozo no Michi South-to-North',
  })
  umedaHangingSign(b, {
    x: -1,
    y: 9.48,
    z: -94,
    w: 5.4,
    h: 0.88,
    rot: Math.PI,
    ceilingY: 15.82,
    theme: 'grandFront',
    front: {
      jp: 'JR大阪駅・うめきた広場',
      en: 'JR Osaka Station / Umekita Plaza',
      badges: ['JR'],
      arrow: 'up',
    },
    back: {
      jp: '北館・ナレッジキャピタル',
      en: 'North Building / Knowledge Capital',
      arrow: 'up',
    },
    name: 'Sozo no Michi North-to-South',
  })
  const title = umedaFaceMaterial(
    { jp: 'GRAND FRONT OSAKA', en: 'SHOPS & RESTAURANTS', align: 'center' },
    12.61,
    2.3,
    'grandFront',
    'Grand Front South facade',
  )
  b.wall(6.6, 13.07, 11.17, 12.61, 2.3, 0, title)
  b.finish()
}
const brass = 0xab8354

function knowledge(g: T.Group, upper: T.Material) {
  const b = new Batch(g)
  for (const y of [6, 12, 16.55, 21.1, 25.65, 30.2]) {
    if (y > 6) floorBand(b, northEdge, atriumEdge, y)
    galleryEdge(b, atriumEdge, y, y === 6 ? 0x343637 : y === 12 ? 0x904035 : pearl)
    if (y > 6) {
      for (const d of [-1, 1]) {
        const x = -8 + d * 20.5,
          z = -95 + d * 22.8
        b.wall(x, y + 2.01, -95, 43, 4.35, (-d * Math.PI) / 2, upper)
        b.wall(-8, y + 2.07, z, 43, 4.29, d < 0 ? 0 : Math.PI, upper)
        for (let i = -9; i <= 9; i++) {
          b.block(x - 0.18 * d, y + 2, -95 + i * 2.24, 0.24, 4.12, 0.067, fin, steel)
          b.block(-8 + i * 2.24, y + 2, z - 0.18 * d, 0.067, 4.18, 0.24, fin, steel)
          b.block(x - 0.19 * d, y + 3.8, -95 + i * 2.24, 0.18, 0.047, 2.14, 0xffe2ab, glow)
          b.block(-8 + i * 2.24, y + 3.8, z - 0.21 * d, 2.09, 0.063, 0.14, warm, glow)
        }
      }
    }
  }
  for (const [x, z] of [
    [-26, -108],
    [-23, -80],
    [8, -78],
    [8, -104],
  ]) {
    b.block(x, 17.4, z, 1.6, 34.8, 1.6, 0x3f3c3b, steel, 0, 0, 0, drum)
    for (let j = 0; j < 15; j++)
      b.block(x, 1.12 + 2.31 * j, z, 1.634, 0.052, 1.634, 0x635c54, steel, 0, 0, 0, drum)
    contact(b, x, 0, z, 3.8, 3.8)
  }
  // Glazed 35m skylight and the black concentric paving of Knowledge Plaza.
  floorBand(b, northEdge, atriumEdge, 35.1)
  b.block(-8, 35, -95, 31.31, 0.093, 35.61, 0x62798b, glass)
  for (let j = -7; j <= 7; j++) {
    const x = -8 + j * 2.12
    b.block(x, 34.6, -95, 0.171, 0.69, 34.63, steelGray, steel)
    for (let k = -6; k <= 6; k++) {
      const z = -95 + k * 2.7
      if (j === 0) b.block(-8, 34.09, z, 31.07, 0.17, 0.16, steelGray, steel)
      if (j % 3 === 0 && k % 2 === 0) b.dot(x, 33.94, z, 0.37, 0.16, 0.37, 0xdaf7ff, glow, true)
    }
  }
  for (const [x, z, r, w, color] of [
    [-8, -95, 7, 0.72, 0x947e69],
    [-8, -95, 12, 0.79, 0x332f2b],
    [-8, -95, 14.4, 0.4, 0x2e3032],
    [-15, -104, 4, 0.22, 0x3c3731],
  ]) {
    const geo = new T.RingGeometry(r - w, r, 96)
    b.block(x, 0.024, z, 1, 1, 1, color, solid, 0, -Math.PI / 2, 0, geo)
  }
  b.block(-8, 0.018, -94.16, 36, 0.014, 0.109, 0xb92825)
  b.block(-18.4, 0.018, -95, 0.109, 0.014, 32, 0xb92825)
  const bannerMat = signMaterial(
    'gfo-knowledge-capital-banner',
    4.43,
    11.38,
    (c, w, h) => {
      c.fillStyle = '#f5f6e9'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#1f7559'
      for (let j = 0; j < 25; j++) {
        c.fillRect(
          w * (0.246 + j * 0.0215),
          h * (0.13 - Math.sin(j * 0.12) * 0.038),
          Math.max(3, w * 0.0117),
          h * (0.218 + Math.sin(j * 0.12) * 0.07),
        )
      }
      c.save()
      c.translate(w * 0.5, h * 0.652)
      c.rotate(Math.PI / 2)
      label(c, 'KNOWLEDGE CAPITAL', 0, 0, w * 0.125, '#29544d', 740, 'center', h * 0.5)
      label(c, 'GRAND FRONT OSAKA', 0, w * 0.156, w * 0.06, '#496c5d', 690, 'center', h * 0.42)
      c.restore()
    },
    {
      pxPerMeter: 115,
      maxW: 512,
      maxH: 1360,
      lit: true,
      name: 'Knowledge Capital hanging banner',
      theme: 'grandFront',
      texts: ['KNOWLEDGE CAPITAL', 'GRAND FRONT OSAKA'],
      role: 'banner',
    },
  )
  for (const d of [-1, 1])
    for (const a of [-1, 1]) {
      const x = -8 + d * 8.1,
        z = -95 + a * 10.2
      doubleBanner(b, {
        x,
        y: 19.29,
        z,
        w: 4.43,
        h: 11.38,
        rot: a === 1 ? Math.PI : 0,
        front: bannerMat,
        back: bannerMat,
        ceilingY: 34.99,
        theme: 'grandFront',
      })
    }
  for (let i = 1; i < 5; i++) {
    const y = 6 + i * 4.8
    for (const d of [-1, 1]) {
      const x = -8 + d * 17.27
      b.block(x, y + 2.21, -95, 1.63, 0.418, 12, 0x4f4c47, steel, 0, -0.412)
      b.block(x, y + 2.79, -95, 1.645, 0.76, 12, 0xa9c0c4, glass, 0, -0.412)
      b.block(x, y + 3.22, -95, 1.71, 0.087, 12, 0x292b2e, steel, 0, -0.412)
      b.block(x, y + 1.99, -95, 1.63, 0.063, 12, 0xffeedb, glow, 0, -0.412)
    }
  }
  b.wall(
    -8,
    9.395,
    -114.41,
    14.8,
    1.83,
    0,
    umedaFaceMaterial(
      { jp: 'KNOWLEDGE CAPITAL', en: 'ナレッジキャピタル', align: 'center' },
      14.8,
      1.83,
      'grandFront',
      'Knowledge Capital header',
    ),
  )
  umedaHangingSign(b, {
    x: -0.47,
    y: 9.65,
    z: -48,
    w: 5.4,
    h: 0.88,
    rot: 0,
    ceilingY: 11.58,
    theme: 'grandFront',
    front: {
      jp: 'ナレッジプラザ',
      en: 'Knowledge Plaza / The Lab.',
      arrow: 'up',
    },
    back: {
      jp: '南館・JR大阪駅',
      en: 'South Building / JR Osaka Station',
      badges: ['JR'],
      arrow: 'up',
    },
    name: 'Knowledge Plaza entry',
  })
  b.finish()
  return evergreenForestTree(g)
}

// GRAND WISH CHRISTMAS 2026 — "Evergreen Forest Tree" (Nov 4 – Dec 25, 2026;
// weekday lighting show 16:00–24:00 every 15 min) in Grand Front North 1F Knowledge Plaza.
function evergreenForestTree(parent: T.Group) {
  const g = new T.Group()
  g.name = 'Evergreen Forest Tree'
  g.position.set(forestTreeCenter.u, 0, forestTreeCenter.v)
  parent.add(g)

  const b = new Batch(g)
  const coneGeo = new T.ConeGeometry(0.5, 1, 14)
  const orbGeo = new T.SphereGeometry(0.5, 10, 8)
  const starGeo = new T.OctahedronGeometry(0.5, 0)

  // Three stepped warm-cedar forest stage rings (non-overlapping vertical strata, zero coplanar)
  const steps: readonly [r: number, y0: number, y1: number, col: number][] = [
    [3.38, 0.03, 0.23, 0x5c3e28],
    [2.88, 0.236, 0.45, 0x734e32],
    [2.36, 0.456, 0.68, 0x895e3c],
  ]
  for (const [r, y0, y1, col] of steps) {
    const h = y1 - y0
    b.block(0, (y0 + y1) * 0.5, 0, r * 2, h, r * 2, col, solid, 0, 0, 0, drum)
    // Recessed warm champagne-gold LED halo beneath each timber step overhang
    b.block(0, y1 - 0.018, 0, r * 2 + 0.04, 0.024, r * 2 + 0.04, 0xffe4a0, glow, 0, 0, 0, drum)
  }
  // Forest moss ring + 8 miniature surrounding evergreen fir saplings evoking "光の森"
  b.block(0, 0.7, 0, 4.46, 0.032, 4.46, 0x1d4329, solid, 0, 0, 0, drum)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35
    const sx = Math.cos(a) * 2.55
    const sz = Math.sin(a) * 2.55
    const sh = 1.05 + (i % 3) * 0.28
    b.block(sx, 0.46 + sh * 0.45, sz, 0.72, sh, 0.72, i % 2 ? 0x1a4a2e : 0x225a37, solid, a, 0, 0, coneGeo)
    b.dot(sx, 0.46 + sh * 0.96, sz, 0.08, 0.08, 0.08, 0xffe49e, glow)
  }
  // Robust cedar trunk core rising inside the canopy
  b.block(0, 3.8, 0, 0.64, 6.2, 0.64, 0x452d1d, solid, 0, 0, 0, drum)

  // Nine richly layered scalloped evergreen conifer canopy tiers soaring from y=0.78 to y=12.15 m
  const foliagePalette = [0x153c26, 0x1c4d30, 0x133622, 0x205736]
  const tiers = 9
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1)
    const yBase = 0.85 + i * 1.12
    const h = 2.45 - t * 0.72
    const rad = 2.95 * (1 - t * 0.79)
    const col = foliagePalette[i % foliagePalette.length]
    b.block(0, yBase + h * 0.5, 0, rad * 2, h, rad * 2, col, solid, i * 0.45, 0, 0, coneGeo)
    // Scalloped outer bough clusters around each tier for rich evergreen silhouette
    const boughs = Math.max(5, Math.round(12 - t * 7))
    for (let k = 0; k < boughs; k++) {
      const a = (k / boughs) * Math.PI * 2 + i * 0.61
      const bx = Math.cos(a) * (rad * 0.74)
      const bz = Math.sin(a) * (rad * 0.74)
      b.block(
        bx,
        yBase + h * 0.22,
        bz,
        rad * 0.56,
        h * 0.46,
        rad * 0.56,
        foliagePalette[(i + k) % foliagePalette.length],
        solid,
        a,
        0,
        0,
        coneGeo,
      )
      // Warm champagne-gold & pearl glass ornament hanging near each bough tip
      const ox = Math.cos(a + 0.14) * (rad * 0.88)
      const oz = Math.sin(a + 0.14) * (rad * 0.88)
      const ornCol = k % 3 === 0 ? 0xffe494 : k % 3 === 1 ? 0xfff5d8 : 0xe8b45a
      b.block(ox, yBase + h * 0.14, oz, 0.14, 0.14, 0.14, ornCol, glow, 0, 0, 0, orbGeo)
    }
  }

  // Sweeping double-helix champagne-gold fairy-light garland spiraling up the 12 m conifer
  for (let strand = 0; strand < 2; strand++) {
    const pts = 72
    for (let i = 0; i < pts; i++) {
      const t = i / (pts - 1)
      const y = 1.05 + t * 10.65
      const rad = 2.86 * (1 - t * 0.84) + 0.12
      const a = t * Math.PI * 12 + strand * Math.PI
      const gx = Math.cos(a) * rad
      const gz = Math.sin(a) * rad
      b.dot(gx, y, gz, 0.085, 0.085, 0.085, i % 3 ? 0xffe49c : 0xfff7dd, glow)
    }
  }

  // Radiant golden geometric starburst crown at y = 12.42 m
  b.block(0, 12.42, 0, 0.82, 1.05, 0.82, 0xfff0b8, glow, 0, 0, 0, starGeo)
  b.block(0, 12.42, 0, 1.18, 0.26, 0.26, 0xffd978, glow, Math.PI / 4, 0, 0, starGeo)
  b.block(0, 12.42, 0, 1.18, 0.26, 0.26, 0xffd978, glow, -Math.PI / 4, 0, 0, starGeo)

  // Overhead illuminated "Evergreen Forest" golden halo ring at y = 13.75 m suspended beneath skylight
  const haloR = 3.55
  for (let i = 0; i < 24; i++) {
    const a0 = (i / 24) * Math.PI * 2
    const a1 = ((i + 1) / 24) * Math.PI * 2
    b.pipe(
      Math.cos(a0) * haloR,
      13.75,
      Math.sin(a0) * haloR,
      Math.cos(a1) * haloR,
      13.75,
      Math.sin(a1) * haloR,
      0.055,
      0xffe7a8,
      glow,
    )
  }
  // Four thin suspension cables anchoring the halo up to the 34 m atrium skylight truss
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4
    b.pipe(Math.cos(a) * haloR, 13.78, Math.sin(a) * haloR, Math.cos(a) * haloR, 34.0, Math.sin(a) * haloR, 0.018, steelGray, steel)
  }

  // Official GRAND WISH CHRISTMAS 2026 plinth plaque facing south (+z) toward arriving visitors
  const plaque = signMaterial(
    'gfo-evergreen-forest-tree-2026',
    1.76,
    0.72,
    (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h)
      gr.addColorStop(0, '#0f2419')
      gr.addColorStop(1, '#1a2e22')
      c.fillStyle = gr
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#e8c474'
      c.lineWidth = 6
      c.strokeRect(8, 8, w - 16, h - 16)
      label(c, 'GRAND WISH CHRISTMAS 2026', w * 0.5, h * 0.24, h * 0.145, '#e8c474', 740, 'center', w * 0.88)
      label(c, 'Evergreen Forest Tree', w * 0.5, h * 0.51, h * 0.25, '#ffffff', 820, 'center', w * 0.88)
      label(c, '光の森  ·  2026.11.4 – 12.25  ·  LIGHTING SHOW 16:00–24:00', w * 0.5, h * 0.79, h * 0.125, '#dcebd8', 600, 'center', w * 0.9)
    },
    { pxPerMeter: 360, maxW: 768, maxH: 320, name: 'GRAND WISH CHRISTMAS 2026 plaque', theme: 'grandFront' },
  )
  b.block(0, 0.68, 3.22, 1.86, 0.82, 0.12, 0x222624, steel)
  b.wall(0, 0.7, 3.295, 1.76, 0.72, 0, plaque)
  b.finish(155)

  // Animated cascading "Shower of Light" (光のシャワー) curtain droplets descending around the tree
  const dropGeo = new T.BoxGeometry(0.032, 0.34, 0.032)
  const dropMat = new T.MeshBasicMaterial({
    color: new T.Color(1.24, 1.08, 0.74),
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    toneMapped: false,
  })
  const drops: { angle: number; radius: number; phase: number; speed: number }[] = []
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2
    for (let j = 0; j < 2; j++) {
      drops.push({
        angle,
        radius: 3.42 - j * 0.14,
        phase: (i * 0.17 + j * 0.5) % 1,
        speed: 0.16 + (i % 3) * 0.035,
      })
    }
  }
  const shower = new T.InstancedMesh(dropGeo, dropMat, drops.length)
  shower.name = 'Evergreen Forest light shower'
  shower.frustumCulled = false
  g.add(shower)
  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3()
  const animate = (time: number) => {
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i]
      const t = (time * d.speed + d.phase) % 1
      const y = 13.55 - t * 12.1
      pos.set(Math.cos(d.angle) * d.radius, y, Math.sin(d.angle) * d.radius)
      scl.set(1, 0.7 + 0.55 * Math.sin(t * Math.PI), 1)
      m4.compose(pos, quat, scl)
      shower.setMatrixAt(i, m4)
    }
    shower.instanceMatrix.needsUpdate = true
  }
  animate(0)
  return animate
}

function decks(g: T.Group) {
  const b = new Batch(g)
  // Slim translucent canopy on the approach from the Central North Gate.
  for (const [x, z, yaw, w, len] of [
    [4.7, -129, 0, 4.28, 30.2],
    [51.25, -287.65, -0.391, 9.56, 48.2],
  ]) {
    b.block(x, 11.32, z, w, 0.13, len, 0xe7e7dc, solid, yaw)
    for (let k = -2; k <= 2; k++) {
      const [a, c] = localPoint(x, z, yaw, (k * w) / 5, 0)
      b.block(
        a,
        11.23,
        c,
        w / 5 - 0.052,
        0.082,
        len,
        x < 10 ? 0xf6f3e2 : 0x887f73,
        x < 10 ? solid : steel,
        yaw,
      )
      if (k === 0 || (x > 10 && Math.abs(k) === 2))
        b.block(a, 11.17, c, 0.26, 0.068, len, 0xffeed2, glow, yaw)
    }
    for (const d of [-1, 1]) {
      const [X, Z] = localPoint(x, z, yaw, w * 0.5 * d, 0)
      b.block(X, 11.16, Z, 0.121, 0.24, len, lip, steel, yaw)
      if (x > 10) {
        b.block(X, 8.99, Z, 0.063, 4.32, 46.91, 0xd8f5ff, glass, yaw)
      }
      if (x > 10)
        for (let j = 0; j < len; j += 6.3) {
          const [a, c] = localPoint(x, z, yaw, d * (w * 0.5 - 0.09), j + 0.72 - len / 2)
          b.pipe(a, 6, c, a, 11.22, c, 0.113, 0xd2d5d1, steel)
        }
    }
  }
  for (const [x, z] of approachPosts) b.pipe(x, 6, z, x, 11.22, z, 0.113, 0xd2d5d1, steel)
  for (const x of masts) {
    const direction = x > 0 ? 1 : -1
    const line = new T.CatmullRomCurve3([
      new T.Vector3(x, 0, -141),
      new T.Vector3(x - 0.59 * direction, 7, -139),
      new T.Vector3(x - 1.16 * direction, 16, -135),
      new T.Vector3(x + 1.37 * direction, 24, -133),
    ])
    b.block(0, 0, 0, 1, 1, 1, 0xdbdcd3, solid, 0, 0, 0, new T.TubeGeometry(line, 32, 0.46, 14, false))
    b.pipe(x, 0, -141, x, 18, -141, 0.51, pearl)
    b.pipe(x, 7, -139, x + direction * 4.3, 17, -134, 0.37, pearl)
    contact(b, x, 0, -141, 3, 4.1)
  }
  for (const x of [-4.5, 13.9]) {
    const to = x < 0 ? -142 : -126
    b.block(x, 5.51, (-104 + to) / 2, 0.42, 0.97, -104 - to, 0x665c51)
  }
  b.finish()
}

export function grandFront(scene: T.Scene) {
  const groups: { g: T.Group; x: number; z: number; r: number }[] = []
  function add(site: Site, name: string, u: number, v: number, r: number) {
    const g = new T.Group()
    g.name = name
    g.position.set(site.x, 0, site.z)
    g.rotation.y = site.yaw
    const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
    groups.push({ g, x, z, r })
    scene.add(g)
    return g
  }
  const upper = glazedStrip(3918, 0x383532, true, 1, 17)
  envelope(
    add(southWing, 'Grand Front South', -8, -52, 343),
    southWing,
    glazedStrip(451, 0x222f3b, false, 4, 11),
  )
  envelope(
    add(northWing, 'Grand Front North', -8, -91, 380),
    northWing,
    glazedStrip(544, 0x262e39, false, 5, 12),
  )
  decks(add({ x: 0, z: 0, yaw: 0 }, 'Osaka Station approach', 4, -211, 262))
  promenade(add(southWing, 'Sozo no Michi', 0, -54, 174))
  const plazaGroup = add(northWing, 'Knowledge Plaza', -8, -95, 195)
  const animateTree = knowledge(plazaGroup, upper)
  const display = showcases(scene, grandRows, 'Grand Front')
  return (p: Pos, time = 0) => {
    display(p)
    for (const { g, x, z, r } of groups) g.visible = p.y > -1 && Math.hypot(p.x - x, p.z - z) < r
    if (plazaGroup.visible) animateTree(time)
  }
}
