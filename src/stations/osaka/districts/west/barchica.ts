import * as T from 'three'
import { Batch, contact, glass, glow, label, random, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { addPlenumBulkhead, addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import {
  Shop,
  downlight,
  glaze,
  pi,
  plaque,
  print,
  side,
  windowGlass,
  wood,
  type Print,
} from '../interiors/interiorArt.ts'
import { brass, chair, espresso, iron, ivory, pastries, walnut, waterGlass } from '../interiors/interiorDining.ts'
import {
  banquettes,
  barchicaFronts,
  barchicaTenants,
  cafe,
  palms,
  records,
  stage,
  twinBar,
  upperEdge,
  type Frontage,
} from './barchicaLayout.ts'

const soot = 0x292925,
  aluminium = 0xbcc4c8,
  oak = 0xce9866
const vellum = new T.MeshStandardMaterial({ emissive: 0x362918, roughness: 0.89, side: T.FrontSide })
const diffused = new T.MeshStandardMaterial({ emissive: 0x654a2d, roughness: 0.8 })
const lantern = new T.CylinderGeometry(0.45, 0.45, 1, 12)

function facade(group: T.Group) {
  const b = new Shop(group),
    trim = new Batch(group)
  const pbr = oscRetailPbr()
  const pane = archGlass()
  const silver = new T.MeshStandardMaterial({ metalness: 0.26, roughness: 0.38, emissive: 0x23272c })
  const holePath = (x0: number, x1: number, z0: number, z1: number) =>
    new T.Path([
      new T.Vector2(x0, z0),
      new T.Vector2(x0, z1),
      new T.Vector2(x1, z1),
      new T.Vector2(x1, z0),
    ])
  const makeDownRoof = (ring: readonly [number, number][], hole?: [number, number, number, number]) => {
    const s = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
    if (hole) s.holes.push(holePath(...hole))
    return new T.ShapeGeometry(s)
  }

  // 3F full ceiling: west-to-center acoustic plaster at 14.82 (strictly above 14.8135 lit rafts
  // and below 14.84 4F structural slab) + BLUE YARD east ceiling at 14.68 with clean step bulkhead.
  const split3fX = -217.7
  const split3fNorthZ = -72.39 - ((split3fX + 305.67) * 12.84) / 120.23 // -81.78
  const ceil3fWestRing: [number, number][] = [
    upperEdge[0],
    [split3fX, Number(split3fNorthZ.toFixed(2))],
    [split3fX, -51.96],
    upperEdge[8],
    upperEdge[9],
    upperEdge[10],
  ]
  const ceil3fEastRing: [number, number][] = [
    [split3fX, Number(split3fNorthZ.toFixed(2))],
    upperEdge[1],
    upperEdge[2],
    upperEdge[3],
    upperEdge[4],
    upperEdge[5],
    upperEdge[6],
    upperEdge[7],
    [split3fX, -51.96],
  ]
  b.block(
    0,
    14.82,
    0,
    1,
    1,
    1,
    0xe8e0d2,
    archPlasterMat(),
    0,
    side,
    0,
    makeDownRoof(ceil3fWestRing, [-235.89, -227.11, -68.42, -64.26]),
  )
  b.block(0, 14.68, 0, 1, 1, 1, 0xeae2d4, archPlasterMat(), 0, side, 0, makeDownRoof(ceil3fEastRing))
  addPlenumBulkhead(trim, {
    x0: split3fX,
    z0: -81.6,
    x1: split3fX,
    z1: -52.1,
    yLo: 14.682,
    yHi: 14.818,
    thickness: 0.08,
    color: 0xe6ded0,
    material: archPlasterMat(),
    trim: false,
  })

  // 4F complete full-footprint ceiling at 17.82 (cleanly punched for 4F -> 5F escalator well)
  b.block(
    0,
    17.82,
    0,
    1,
    1,
    1,
    0xeae3d6,
    archPlasterMat(),
    0,
    side,
    0,
    makeDownRoof(upperEdge, [-233.95, -225.14, -72.47, -68.26]),
  )

  // 5F finished dark industrial ceiling at 21.62 (strictly below 6F 21.84 slab so visible from 5F!)
  // cleanly punched for the 5F -> 6F ESCAホール escalator well [-236.25, -225.15] x [-68.24, -64.40].
  const roof5f = makeDownRoof(upperEdge, [-236.25, -225.15, -68.24, -64.4])
  b.block(0, 21.62, 0, 1, 1, 1, 0x32363c, pbr.darkCharcoalFrame, 0, side, 0, roof5f)
  // Upper plenum deck backing at 21.85 occluded cleanly inside the 21.62..21.85 ceiling void.
  b.block(0, 21.85, 0, 1, 1, 1, 0x26292e, pbr.darkCharcoalFrame, 0, side, 0, roof5f)

  // Interlayer well collars sealing 3F -> 4F, 4F -> 5F, and 5F -> 6F escalator apertures
  addWellCollar(trim, {
    x0: -235.89,
    x1: -227.11,
    z0: -68.42,
    z1: -64.26,
    yLo: 14.56,
    yHi: 14.995,
    wallColor: 0xe6ded0,
    trimColor: 0x3f4348,
    wallMaterial: archPlasterMat(),
  })
  addWellCollar(trim, {
    x0: -233.95,
    x1: -225.14,
    z0: -72.47,
    z1: -68.26,
    yLo: 17.56,
    yHi: 17.995,
    wallColor: 0xe8e0d2,
    trimColor: 0x3f4348,
    wallMaterial: archPlasterMat(),
  })
  addWellCollar(trim, {
    x0: -236.25,
    x1: -225.15,
    z0: -68.24,
    z1: -64.4,
    yLo: 21.58,
    yHi: 22.015,
    wallColor: 0x2c3036,
    trimColor: brass,
    wallMaterial: pbr.darkCharcoalFrame,
  })

  wallRuns(upperEdge, (x, z, yaw, w, i) => {
    const p = b.at({ x, z, yaw })
    const n = Math.max(1, Math.round(w / 1.56)),
      pitch = w / n
    for (const y of [12, 15, 18]) {
      const h = y === 18 ? 3.62 : 2.82
      p.block(0, y + 0.13, 0, w + 0.1, 0.58, 0.288, aluminium, silver)
      p.block(0, y + 0.417, 0, w + 0.087, 0.021, 0.31, 0xd9e1ea, silver)
      p.block(0, y + (h + 0.42) / 2, 0, w, h - 0.42, 0.04, ARCH_GLASS_COLOR, pane)
      p.block(0, y + h - 0.42, 0, w, 0.075, 0.116, 0x414949, steel)
      p.block(0, y + h - 0.085, 0, w, 0.169, 0.124, 0x3f4a50, steel)
      if (y === 18) {
        // Perimeter spandrel closure between 5F 21.62 ceiling and 21.82 crown edge
        p.block(0, 21.72, 0, w + 0.08, 0.2, 0.24, 0x363b40, steel)
      }
      for (let j = 0; j < n; j++) {
        const u = j * pitch - w * 0.5
        p.block(u, y + (h + 0.42) / 2, 0, 0.067, h - 0.42, 0.139, 0x3b454a, steel)
        if (j % 3 === 0) p.block(u, y + 0.12, 0.145, 0.021, 0.541, 0.008, 0x617078, steel)
        if (j % 4 !== 2 || j > n - 2) continue
        const [a, c] = p.point(u, h > 3 ? -0.7 : -0.54)
        trim.block(a, y + h - 0.13, c, pitch * 3.26, 0.056, 0.091, (i + j) % 3 ? warm : 0xf6f5e7, glow, yaw)
      }
    }
    p.block(0, 21.92, 0, w + 0.137, 0.211, 0.29, aluminium, silver)
  })
  b.finish()
  trim.finish(165)
}

// End panels have a skirting, reveals and a lit cornice right round the
// islands. At the core these turn into recessed lift and washroom lobbies.
function panel(b: Shop, f: Frontage, menu?: Print) {
  const { w, use, y } = f,
    h = y === 18 ? 3.62 : y === 12 && f.x > -217.7 ? 2.68 : 2.82
  const shutter = use === 507 || use === 508
  const color = shutter ? 0x999ea0 : y === 12 ? 0x97735b : y === 15 ? 0xb58459 : 0x665247
  b.block(0, h / 2 + 0.004, -0.123, w + 0.024, h - 0.008, 0.173, color, shutter ? steel : wood)
  b.block(0, 0.084, -0.037, w, 0.168, 0.07, iron, steel)
  b.block(0, h - 0.21, -0.04, w, 0.24, 0.115, soot, steel)
  b.block(0, h - 0.34, -0.028, w - 0.06, 0.033, 0.064, warm, glow)
  if (shutter) {
    for (let j = 0.16; j < h - 0.42; j += 0.108)
      b.block(0, j, -0.034, w - 0.11, 0.019, 0.032, 0x4f5352, steel)
    for (const s of [-1, 1]) b.block(s * (w / 2 - 0.049), h / 2, -0.04, 0.096, h, 0.109, soot, steel)
    return
  }
  if (use === 'lift' || use === 'wc') {
    const lift = use === 'lift'
    for (const s of [-1, 1]) {
      const x = s * w * 0.223
      b.block(x, 1.13, -0.011, 2.03, 2.26, 0.095, iron, steel)
      b.block(x, 1.084, 0.028, 1.86, 2.167, 0.051, lift ? 0xada995 : 0x564942, lift ? steel : wood)
      b.block(x, 1.084, 0.058, 0.018, 2.167, 0.015, soot)
      b.block(x, 2.144, 0.061, 1.84, 0.045, 0.066, ivory, glow)
      const text = lift ? String(y / 3 - 1) + 'F' : s === 1 ? '女性' : '男性'
      b.stamp(
        plaque(text, '', lift ? '#292823' : s === 1 ? '#95352e' : '#365470', '#fff6e6', 155, 84),
        x,
        lift ? 2.39 : 1.54,
        0.074,
        0.473,
        0.248,
      )
    }
    b.block(0, 1.1, 0.028, 0.128, 0.323, 0.045, soot, steel)
    for (const offset of [-0.068, 0.068])
      b.pipe(0, 1.1 + offset, 0.048, 0, 1.1 + offset, 0.083, 0.066, warm, glow)
    return
  }
  const pitch = w / Math.ceil(w / 0.229)
  for (let j = pitch / 2; j < w; j += pitch)
    b.block(j - w / 2, 1.29, -0.031, 0.036, 2.244, 0.068, 0x583e2e, wood)
  if (menu) {
    b.block(0, 1.447, 0.039, 1.144, 1.554, 0.059, iron, steel)
    b.stamp(menu, 0, 1.447, 0.073, 1.086, 1.49)
    b.block(0, 2.252, 0.048, 1.133, 0.041, 0.109, warm, glow)
  }
  if (use === 'directory') {
    const map = print(950, 571, (c, w, h) => {
      c.fillStyle = '#282724'
      c.fillRect(0, 0, w, h)
      label(c, 'バルチカ03', 36, 55, 58, '#ffeed6')
      label(c, y / 3 - 1 + 'F', 904, 55, 63, '#edbe70', 700, 'right')
      const units = Object.entries(barchicaTenants).filter(([id]) => Math.floor(+id / 100) === y / 3 - 1)
      for (const [i, [id, [name]]] of units.entries()) {
        const x = 36 + 449 * Math.floor(i / 10),
          v = 127 + (i % 10) * 45
        label(c, id, x, v, 25, '#f6cc8e')
        label(c, name, x + 65, v, 24, '#fff8e5', 500, 'left', 354)
      }
    })
    b.block(0, 1.475, 0.018, 2.35, 1.432, 0.127, iron, steel)
    b.stamp(map, 0, 1.475, 0.084, 2.29, 1.381)
  }
}

function vial(b: Shop, x: number, y: number, z: number, i: number) {
  const bottle = [0x3c4e2e, 0x682d16, 0x4d6761, 0x4d4023, 0x262f2a][i % 5]
  const h = 0.19 + (i % 3) * 0.024
  b.pipe(x, y, z, x, y + h, z, 0.096, bottle, glaze)
  b.pipe(x, y + h, z, x, y + h + 0.101, z, 0.042, bottle, glaze)
  b.pipe(x, y + 0.054, z, x, y + 0.147, z, 0.099, i % 4 ? ivory : 0xa82321)
  b.pipe(x, y + h + 0.082, z, x, y + h + 0.11, z, 0.046, i % 3 ? brass : 0x952f24, steel)
}

function stool(b: Shop, x: number, z: number, c: number) {
  b.round(x, 0.079, z, 0.294, 0.041, iron, steel)
  b.pipe(x, 0.09, z, x, 0.691, z, 0.063, iron, steel)
  b.round(x, 0.691, z, 0.351, 0.088, c)
  b.round(x, 0.639, z, 0.338, 0.036, soot, steel)
}

function setTable(b: Shop, x: number, z: number, w: number, c: number) {
  b.block(x, 0.753, z, w, 0.068, 0.735, oak, wood)
  b.block(x, 0.378, z, 0.096, 0.699, 0.099, iron, steel)
  b.block(x, 0.062, z, 0.651, 0.048, 0.379, iron, steel)
  for (const d of [-1, 1]) {
    const u = x + d * (w * 0.5 + 0.216)
    b.block(u, 0.446, z, 0.407, 0.084, 0.481, c)
    b.block(u + d * 0.18, 0.651, z, 0.067, 0.399, 0.454, c)
    for (const v of [-0.169, 0.169]) b.block(u, 0.24, z + v, 0.29, 0.409, 0.045, iron, steel)
    b.round(x + d * w * 0.252, 0.8, z, 0.263, 0.023, ivory, glaze)
    for (const j of [0, 0.028])
      b.block(x + d * w * 0.252, 0.798, z + 0.185 + j, 0.241, 0.011, 0.012, walnut, wood)
  }
  waterGlass(b, x, 0.79, z - 0.193)
  contact(b, x, 0.02, z, w + 0.93, 1.46)
}

function dining(b: Shop, w: number, h: number, c: number, depth: number, ceilH = h) {
  b.block(0, ceilH * 0.5, -depth, w, ceilH, 0.071, walnut, wood)
  b.block(0, 0.033, -depth * 0.5, w - 0.012, 0.04, depth, 0x765338, wood)
  if (depth < 2) {
    b.block(0, h - 0.093, -depth * 0.5, w, 0.181, depth, walnut, wood)
    b.block(0, (h + 2.31) / 2, -0.102, w, h - 2.31, 0.177, 0x6c4c3a, wood)
    b.block(0, 2.304, -0.053, w, 0.024, 0.04, warm, glow)
    for (const d of [-1, 1]) b.block(d * (w / 2 - 0.021), ceilH * 0.5, -0.174, 0.101, ceilH, 0.324, iron, steel)
    if (ceilH > h + 0.04) {
      b.block(0, (h + ceilH) * 0.5, -0.102, w, ceilH - h, 0.177, 0x3b3532, steel)
    }
  }
  b.block(0, 1.197, -0.051, w - 0.014, 2.38, 0.024, ARCH_GLASS_COLOR, windowGlass)
  for (const y of [0.16, 1.01, 2.29]) b.block(0, y, -0.05, w, 0.039, 0.066, soot, steel)
  const n = Math.max(1, Math.floor(w / 2.14))
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    setTable(b, x, -0.793, 1.08, c)
    downlight(b, x, h - 0.21, -0.78, 0.204)
    if (i > 0) b.block(x - w / (2 * n), 1.21, -0.043, 0.052, 2.389, 0.063, iron, steel)
    b.light(x, 1.38, -depth + 0.044, w / n, 2.37)
  }
}

function lampshade(b: Shop, x: number, y: number, z: number, c: number, r: number, h: number) {
  b.block(x, y, z, r, h, r, c, glow, 0, 0, 0, lantern)
  for (const s of [-1, 1]) b.round(x, y + s * h * 0.5, z, r * 0.94, 0.043, soot, steel)
  for (let i = -3; i <= 3; i++) b.round(x, y + (i * h) / 8, z, r * 0.911, 0.009, 0x963d27)
}

function speciality(id: number) {
  if ([402, 413, 420, 513].includes(id)) return 'dumplings'
  if ([306, 408, 410].includes(id)) return 'noodles'
  if ([406, 412, 501, 504, 518].includes(id)) return 'fish'
  if ([305, 416, 419, 514, 515, 519].includes(id)) return 'drinks'
  if ([403, 506, 512, 516].includes(id)) return 'fried'
  return 'grill'
}

// Both the illustrated shop card and the plated food use the same kitchen.
// Ink, type and food drawings are local, with no photos, prices or promotions.
function menuArt(id: number) {
  const [name, category] = barchicaTenants[id],
    dish = speciality(id)
  return print(322, 441, (c, w, h) => {
    const rng = random(id * 11)
    c.fillStyle = id % 2 ? '#f6eed7' : '#fff9e5'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#753321'
    c.lineWidth = 3
    c.strokeRect(9, 9, w - 18, h - 18)
    label(c, name, 161, 58, 37, '#44251f', 800, 'center', 276)
    c.fillStyle = '#983928'
    c.fillRect(29, 96, 264, 3)
    const spot = (x: number, y: number, u: number, v: number, color: string, rot = 0) => {
      c.beginPath()
      c.ellipse(x, y, u, v, rot, 0, 2 * pi)
      c.fillStyle = color
      c.fill()
    }
    spot(163, 252, 133, 84, '#dbbd91')
    spot(161, 232, 135, 98, '#473832')
    spot(161, 229, 128, 91, dish === 'noodles' ? '#b36b35' : '#fffef1')
    if (dish === 'drinks') {
      for (const d of [-1, 1]) {
        const x = 160 + d * 44
        c.fillStyle = '#d9b07b'
        c.fillRect(x - 36, 158, 72, 144)
        c.fillStyle = d === 1 ? '#bf6c13' : '#843526'
        c.fillRect(x - 32, 164, 64, 129)
        spot(x, 163, 36, 18, '#fce6b8')
        spot(x, 156, 33, 17, '#fffdf3')
        c.fillStyle = '#fff6cf8a'
        c.fillRect(x - 25, 180, 8, 97)
      }
    } else if (dish === 'noodles') {
      for (let i = 0; i < 44; i++) {
        c.beginPath()
        c.ellipse(131 + rng() * 65, 199 + rng() * 63, 52, 17, rng() * 2, 0, 3.8)
        c.strokeStyle = '#fce8ad'
        c.lineWidth = 4
        c.stroke()
      }
      spot(112, 227, 38, 33, '#fffcdb')
      spot(112, 227, 21, 18, '#efa116')
      for (let i = 0; i < 41; i++)
        spot(163 + rng() * 59, 188 + rng() * 73, 5, 7, i % 2 ? '#819539' : '#37692d')
    } else {
      for (let i = 0; i < 6; i++) {
        const u = 82 + i * 31,
          v = 224 + 12 * Math.sin(i)
        if (dish === 'dumplings') {
          spot(u, v, 22, 53, '#90472b', 0.366)
          spot(u, v - 7, 20, 51, '#efb258', 0.366)
          for (let k = 0; k < 7; k++) spot(u + 18 - k * 5.2, v + k * 13 - 53, 4, 8, '#fff0c2', 0.468)
        } else if (dish === 'fish') {
          spot(u, v + 6, 21, 46, '#dfc398', 0.44)
          spot(u, v - 4, 18, 43, i % 2 ? '#ce4933' : '#f99460', 0.44)
          for (let k = 0; k < 4; k++) spot(u + 9 - k * 7, v - 29 + k * 16, 14, 2, '#fbd9c3', -0.2)
        } else {
          const color = dish === 'fried' ? '#d49234' : '#93401b'
          spot(u, v, 23, 46, '#603117', 0.42)
          spot(u, v - 4, 20, 45, color, 0.42)
          for (let k = 0; k < 34; k++)
            spot(u + rng() * 19 - 9, v - 36 + rng() * 61, 2, 3, k % 2 ? '#fbb64c' : '#67240c')
        }
      }
      for (let j = 0; j < 7; j++)
        spot(83 + rng() * 65, 273 + rng() * 17, 19, 6, j % 2 ? '#526427' : '#91a44e', rng())
    }
    label(c, category, 161, 381, 31, '#942c1c', 700, 'center', 283)
  })
}

const ramenBowl = new T.CylinderGeometry(0.131, 0.066, 0.091, 15)
function serve(b: Shop, x: number, z: number, id: number) {
  const dish = speciality(id)
  if (dish === 'drinks') {
    b.pipe(x, 1.059, z, x, 1.225, z, 0.092, 0xd88621, glaze)
    b.pipe(x, 1.225, z, x, 1.259, z, 0.096, ivory, glaze)
    return
  }
  if (dish === 'noodles') {
    b.block(x, 1.101, z, 1, 1, 1, ivory, glaze, 0, 0, 0, ramenBowl)
    b.round(x, 1.148, z, 0.234, 0.008, 0xb87c3c, glaze)
    b.round(x - 0.041, 1.162, z, 0.061, 0.018, ivory, glaze)
    b.round(x - 0.041, 1.171, z, 0.032, 0.009, 0xe2a937)
    for (let k = 0; k < 4; k++)
      b.block(x + 0.026 + k * 0.014, 1.158, z, 0.014, 0.022, 0.102, 0x547028, solid, 0.4)
    return
  }
  b.round(x, 1.075, z, 0.248, 0.032, id % 3 ? ivory : iron, glaze)
  for (const d of [-1, 0, 1]) {
    const u = x + d * 0.064
    if (dish === 'dumplings') {
      b.oval(u, 1.117, z, 0.063, 0.064, 0.116, 0xe5ae52, solid, 0.38)
      b.oval(u - 0.008, 1.144, z, 0.03, 0.018, 0.099, ivory, solid, 0.38)
    } else if (dish === 'fish') {
      b.block(u, 1.113, z, 0.052, 0.038, 0.087, ivory, glaze)
      b.block(u, 1.14, z, 0.055, 0.017, 0.104, d ? 0xe27a45 : 0xa7462c, glaze, 0.106)
    } else {
      b.block(u, 1.114, z, 0.044, 0.047, 0.127, dish === 'fried' ? 0xe6aa39 : 0x9b4b26, solid, 0.09)
      b.block(u, 1.138, z - 0.022, 0.032, 0.008, 0.036, 0x597a29)
    }
  }
}

// Warm noren, lacquered bars and inset glazed dining rooms are all in the
// same local frame as the lease. Nothing below the lintel sticks into the aisle.
function restaurant(b: Shop, w: number, y: number, id: number, menu: Print) {
  const [name, category] = barchicaTenants[id]
  const h = y === 18 ? 3.19 : 2.82
  const ceilH = y === 18 ? 3.62 : 2.82
  if (id === 522) {
    b.block(0, ceilH / 2, -0.143, w, ceilH, 0.248, 0x3b362b, wood)
    b.block(0, 1.14, -0.014, 1.372, 2.28, 0.056, iron, steel)
    b.block(0, 1.103, 0.017, 1.201, 2.206, 0.026, 0x25201d, wood)
    b.block(-0.482, 1.065, 0.073, 0.047, 0.668, 0.088, brass, steel)
    b.block(1.032, 1.501, 0.009, 0.398, 0.515, 0.092, soot)
    b.stamp(plaque(name, '', '#262322', '#ffeed2', 157, 167), 1.032, 1.502, 0.058, 0.386, 0.484)
    for (const d of [-1, 1]) b.block(d * 0.641, 1.115, 0.021, 0.019, 2.23, 0.018, warm, glow)
    return
  }
  const wide = w >= 8,
    room = wide ? Math.min(w * 0.31, Math.max(2.17, Math.floor(w * 0.117) * 2.33)) : 0
  const counter = w - room * 2 - 0.23
  const standing = [515, 519].includes(id)
  const cloth = [
    306, 401, 403, 405, 406, 407, 408, 412, 418, 501, 502, 504, 505, 510, 511, 518, 519, 521,
  ].includes(id)
  const dark = [305, 306, 405, 408, 410, 412, 416, 419, 501, 505, 509, 510, 511, 517, 520].includes(id)
  const red = [402, 404, 413, 420, 421, 502, 510, 513, 516].includes(id)
  const stain = dark
    ? 0x68432e
    : standing
      ? 0x97534b
      : id === 512
        ? 0xdfad41
        : id === 414
          ? 0x678484
          : id === 404
            ? 0x584e4a
            : oak
  const paint = dark ? 0x303334 : 0xe4c692
  const accent = red ? 0x9e261d : id === 521 ? 0x24324d : dark ? 0x373934 : 0x795238
  const background = red ? '#952f21' : dark ? '#242421' : '#fff4d8'
  const ink = red || dark ? '#fff0d6' : '#3e2419'
  const fascia = plaque(name, '', background, ink, 745, 134)
  b.block(0, h - 0.091, -1.356, w - 0.012, 0.173, 2.727, stain, wood)
  b.block(0, 0.032, -1.389, counter + 0.17, 0.044, 2.733, walnut, wood)
  b.block(0, ceilH * 0.5, -2.724, counter + 0.172, ceilH, 0.163, paint, dark ? wood : archPlasterMat())
  if (ceilH > h + 0.04) {
    b.block(0, (h + ceilH) * 0.5, -0.231, w - 0.04, ceilH - h, 0.322, 0x302e2c, steel)
  }
  for (const s of [-1, 1]) {
    b.block(s * (w / 2 - 0.057), ceilH / 2, -1.371, 0.102, ceilH, 2.74, stain, wood)
    if (room) {
      dining(b.at({ x: s * (w / 2 - room / 2 - 0.102), z: 0, yaw: 0 }), room, h, accent, 2.73, ceilH)
      b.block(s * (counter / 2 + 0.028), 1.3, -1.366, 0.066, 2.57, 2.733, stain, wood)
    }
    const u = s * (w / 2 - 0.131)
    b.block(u, 1.441, -1.48, 0.041, 1.13, 0.848, iron, steel)
    b.stamp(menu, u - s * 0.023, 1.441, -1.48, 0.807, 1.082, -s * side)
    if (room) {
      b.block(s * (counter / 2 - 0.012), 1.486, -1.577, 0.022, 0.962, 0.725, iron)
      b.stamp(menu, s * (counter / 2 - 0.026), 1.486, -1.577, 0.698, 0.934, -s * side)
    }
  }
  b.block(0, h - 0.304, -0.231, w - 0.04, 0.546, 0.322, stain, wood)
  b.block(0, h - 0.581, -0.142, w - 0.199, 0.028, 0.131, ivory, glow)
  if (cloth) {
    b.block(0, 2.49, -0.037, w - 0.147, 0.051, 0.085, brass, steel)
    const n = Math.ceil((w - 0.28) / 0.581)
    for (let i = 0; i < n; i++) {
      const x = (w - 0.28) * ((i + 0.5) / n - 0.5),
        lift = id === 510 && i === 1 ? 0.194 : 0
      b.block(
        x,
        2.124 + lift * 0.5,
        -0.023,
        (w - 0.28) / n - 0.015,
        0.716 - lift,
        0.037,
        id === 510 ? 0x94271c : id === 521 ? 0x192840 : 0xf6ebd7,
        vellum,
        0,
        0,
        0.014 * Math.sin(i),
      )
    }
    b.stamp(
      plaque(name, '', '', id === 510 || id === 521 ? '#fff1d2' : '#2b211c', 886, 145),
      0,
      2.125,
      0.009,
      Math.min(5.4, w - 0.6),
      0.607,
    )
  } else {
    const span = Math.min(w - 0.32, 4.62),
      level = y === 18 ? 2.859 : 2.321
    b.block(0, level, -0.037, span, 0.455, 0.133, soot, steel)
    b.stamp(fascia, 0, level, 0.032, span - 0.08, 0.421)
  }
  // A projecting blade can be read while walking along the street.
  const blade = w / 2 - 0.31
  b.block(blade, 2.38, 0.279, 0.092, 0.285, 0.771, soot, steel)
  for (const d of [-1, 1]) b.stamp(fascia, blade + d * 0.048, 2.38, 0.319, 0.631, 0.233, d * side)
  if (id === 521)
    for (let j = 0; j < 14; j++)
      b.block((j - 6.5) * 0.394, 2.69, -0.016, 0.394, 0.4, 0.085, j % 2 ? 0x32763e : ivory, vellum)
  const lip = standing ? -0.4 : -0.84
  b.block(0, 0.524, lip, counter, 0.933, 0.499, stain, wood)
  b.block(
    0,
    1.015,
    lip,
    counter + 0.046,
    0.078,
    0.677,
    id === 512 ? aluminium : 0xd6a775,
    id === 512 ? steel : wood,
  )
  b.block(0, 0.943, lip + 0.259, counter - 0.075, 0.024, 0.043, warm, glow)
  b.block(0, 0.226, lip + 0.301, counter, 0.037, 0.037, brass, steel)
  b.block(counter * 0.5 - 0.16, 1.202, lip + 0.235, 0.207, 0.29, 0.067, iron, steel)
  b.stamp(menu, counter * 0.5 - 0.16, 1.202, lip + 0.271, 0.196, 0.271)
  const n = Math.floor(counter / 0.816)
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) / n - 0.5) * counter
    if (!standing) stool(b, x, -0.226, id === 521 ? 0xb0251a : dark ? walnut : iron)
    if (j % 2 === 0) {
      serve(b, x, lip, id)
      waterGlass(b, x - 0.19, 1.055, lip + 0.12)
    } else {
      b.block(x, 1.146, lip, 0.175, 0.184, 0.07, 0xf3dfb5, wood)
      for (let k = 0; k < 6; k++) b.block(x - 0.068 + k * 0.026, 1.247, lip, 0.014, 0.211, 0.014, walnut)
    }
  }
  b.block(0, 0.491, -2.388, counter, 0.92, 0.478, 0x747678, steel)
  b.block(0, 0.972, -2.371, counter, 0.058, 0.581, aluminium, steel)
  const count = Math.min(12, Math.floor(counter / 0.413))
  for (const v of [1.02, 1.56]) {
    b.block(0, v, -2.436, counter, 0.064, 0.384, stain, wood)
    b.block(0, v - 0.045, -2.271, counter, 0.024, 0.042, warm, glow)
    for (let i = 0; i < count; i++) {
      const x = counter * ((i + 0.5) / count - 0.5)
      if ((i + id) % 4 === 1 && v < 1.5) {
        for (let j = 0; j < 5; j++) b.round(x, v + 0.061 + j * 0.042, -2.352, 0.206, 0.044, ivory, glaze)
      } else vial(b, x, v + 0.032, -2.354, i + id)
    }
  }
  b.light(0, 1.47, -2.627, counter, 2.27)
  const card = plaque(category, '', '#f8edcb', '#302320', 403, 97)
  b.stamp(card, 0, 2.19, -2.618, Math.min(counter - 0.28, 2.415), 0.392)
  for (const d of [-1, 1]) {
    const x = d * (counter * 0.5 - 0.31)
    b.pipe(x, h - 0.107, -0.539, x, 2.094, -0.539, 0.016, soot)
    if (y === 18 || red) lampshade(b, x, 1.891, -0.539, red ? 0xda451f : 0xffde9d, 0.286, 0.383)
    else downlight(b, x, 2.092, -0.539)
  }
}

// The two low ceilings stop at the OUTGOING escalator. The incoming
// escalator is a hole in this floor, not in the ceiling above the landing.
function gallery(b: Shop, y: number) {
  function raft(x: number, X: number, z: number, Z: number) {
    const p = b.at({ x: (x + X) / 2, z: (z + Z) / 2, yaw: 0 }),
      d = Z - z,
      w = X - x - 0.022
    const n = Math.ceil(w / 2.8),
      band = Math.min(0.517, d * 0.187)
    p.block(0, 2.761, 0, w, 0.105, d, y === 12 ? 0xd5cbbb : 0xffedc7, y === 12 ? vellum : diffused)
    for (const s of [-1, 1]) {
      const v = s * (d / 2 - band * 0.5)
      p.block(0, 2.657, v, w, 0.174, band, y === 12 ? walnut : oak, wood)
      p.block(0, 2.619, v - s * band * 0.49, w, 0.041, 0.049, warm, glow)
      for (let i = 0; i < n; i++) downlight(p, w * ((i + 0.5) / n - 0.5), 2.574, v, 0.126)
    }
    if (y === 15) {
      for (let i = 0; i < n; i++) p.block(w * (i / n - 0.5), 2.67, 0, 0.09, 0.078, d - 0.07, soot, steel)
    } else if (d > 4) {
      for (let j = -2; j <= 2; j++) p.block(0, 2.62, j * 0.184, w, 0.157, 0.091, oak, wood)
    }
  }
  function duct(x: number, X: number, z: number) {
    const w = X - x,
      p = b.at({ x: x + w / 2, z, yaw: 0 })
    p.block(0, 3.35, 0, w, 0.48, 0.754, aluminium, steel)
    for (const d of [-1, 1]) {
      p.pipe(-w / 2, 3.47, 0.612 * d, w / 2, 3.47, 0.612 * d, 0.119, d === 1 ? 0x9a5041 : iron, steel)
      p.block(0, 2.98, 0.874 * d, w, 0.081, 0.066, iron, steel)
    }
    const n = Math.ceil(w / 2.3)
    for (let k = 0; k < n; k++) {
      const u = w * ((k + 0.5) / n - 0.5)
      p.block(u, 3.35, 0, 0.05, 0.52, 0.806, 0x636b6c, steel)
      p.block(u, 2.99, 0, 0.071, 0.061, 2.055, aluminium, steel)
      for (const d of [-1, 1]) p.block(u, 3.305, d * 0.97, 0.027, 0.63, 0.029, iron, steel)
      if (k % 2) continue
      p.block(u, 2.92, 0, 0.17, 0.11, 1.943, soot, steel)
      for (const s of [-1, 1]) p.block(u + s * 0.04, 2.86, 0, 0.042, 0.036, 1.839, 0xfff5df, glow)
    }
  }
  if (y === 12) {
    raft(-276.8, -265, -66.93, -63.4)
    raft(-265, -246.74, -69.12, -63.4)
    raft(-246.74, -235.89, -74.98, -62.61)
    raft(-235.89, -227.11, -74.98, -68.42)
    raft(-235.89, -227.11, -64.26, -62.61)
    raft(-227.11, -217.7, -74.98, -62.61)
  } else if (y === 15) {
    raft(-293.6, -282.4, -67.43, -63.4)
    raft(-282.4, -263.35, -69.44, -66.35)
    raft(-263.35, -246.9, -69.44, -63.4)
    raft(-246.9, -233.95, -75.03, -62.61)
    raft(-233.95, -225.14, -75.03, -72.47)
    raft(-233.95, -225.14, -68.26, -62.61)
    raft(-225.14, -220.04, -75.03, -62.61)
    raft(-220.04, -210.34, -75.03, -72.04)
    raft(-220.04, -210.34, -66.82, -63.22)
    raft(-210.34, -207.96, -77.27, -63.22)
    raft(-207.96, -197.32, -77.27, -74.47)
    raft(-207.96, -197.32, -69.1, -66.43)
    raft(-197.32, -194.65, -77.27, -66.43)
  } else {
    duct(-296, -283, -64.83)
    duct(-283, -269.87, -66.9)
    duct(-269.87, -258.9, -69.83)
    duct(-258.9, -245.42, -71.5)
    // Split around the 5F -> 6F ESCAホール escalator well x in [-237.4, -224.0] x z in [-68.4, -64.2].
    duct(-258.9, -237.6, -64.69)
    duct(-223.8, -210.94, -64.69)
    duct(-245.42, -238.33, -68.15)
    duct(-238.33, -218.35, -75.8)
    duct(-218.35, -210.05, -73.39)
    duct(-210.05, -194.47, -77.27)
    duct(-210.05, -194.47, -65.15)
  }
  const x = y === 12 ? -232.16 : y === 15 ? -223.3 : -236.21,
    z = y === 15 ? -66.32 : -70.37
  const holder = b.at({ x, z, yaw: side }),
    h = y === 18 ? 2.75 : 2.376
  holder.block(0, h, 0, 2.38, 0.39, 0.095, iron, steel)
  const floor = plaque('バルチカ03   ' + (y / 3 - 1) + 'F', '', '#242427', '#f9efda', 584, 102)
  for (const d of [-1, 1]) {
    holder.stamp(floor, 0, h, d * 0.052, 2.32, 0.364, d === 1 ? 0 : pi)
    holder.pipe(d * 0.911, h, 0, d * 0.911, y === 18 ? 3.62 : 2.82, 0, 0.023, iron)
  }
}

function meganedo(b: Shop) {
  const { x, z, r } = twinBar
  const rim = new T.RingGeometry(r - 0.57, r, 24)
  for (const d of [-1, 1]) {
    const p = b.at({ x: x + d * r, z, yaw: d * side })
    for (let i = 0; i < 24; i++) {
      const yaw = ((i + 0.5) * pi) / 12
      const segment = p.at({ x: 0, z: 0, yaw })
      segment.block(0, 0.501, 1.914, 0.509, 0.938, 0.058, 0x28231f, wood)
      segment.block(0, 0.988, 1.847, 0.55, 0.114, 0.565, oak, wood)
      segment.block(0, 0.909, 1.952, 0.51, 0.029, 0.037, warm, glow)
    }
    p.block(0, 1.046, 0, 1, 1, 1, 0xe0ae81, wood, 0, -side, 0, rim)
    p.round(0, 1.237, 0, 1.214, 0.497, 0x46362e, wood)
    p.round(0, 1.495, 0, 1.28, 0.036, brass, steel)
    p.round(0, 2.353, 0, 0.11, 1.72, iron, steel)
    p.round(0, 2.651, 0, 3.71, 0.586, 0x26221d, oscRetailPbr().darkCharcoalFrame)
    p.round(0, 2.347, 0, 3.58, 0.045, 0xe6b478, diffused)
    p.pipe(0, 3.15, 0, 0, 3.62, 0, 0.075, soot, steel)
    for (let i = 0; i < 12; i++)
      downlight(p, 1.54 * Math.sin((i * pi) / 6), 2.312, 1.54 * Math.cos((i * pi) / 6), 0.153)
    for (let i = 0; i < 14; i++) {
      const a = (i * pi) / 7,
        dx = Math.sin(a),
        dz = Math.cos(a)
      vial(p, dx * 0.539, 1.513, dz * 0.539, i)
      if (i % 3 === 1) waterGlass(p, dx * 1.831, 1.049, dz * 1.831)
      p.pipe(dx * 1.969, 0.073, dz * 1.969, dx * 1.969, 0.897, dz * 1.969, 0.018, brass, steel)
    }
    p.block(0, 2.642, 1.843, 2.59, 0.523, 0.068, soot)
    p.stamp(plaque(barchicaTenants[514][0], '', '#242323'), 0, 2.642, 1.883, 2.55, 0.502)
  }
}

function bandstand(b: Shop) {
  const p = b.at({ ...stage, yaw: -side })
  p.block(0, 0.113, 0, 3.8, 0.226, 5.16, 0x483429, wood)
  p.block(0, 0.228, 0, 3.795, 0.03, 5.15, 0x84513a, wood)
  p.block(0, 0.165, 2.577, 3.73, 0.02, 0.018, 0xf2b965, glow)
  const outline = new T.Shape()
  outline.moveTo(-0.73, 0)
  outline.lineTo(0.73, 0)
  outline.lineTo(0.73, 0.48)
  outline.bezierCurveTo(0.73, 0.91, 0.16, 0.95, 0.16, 1.35)
  outline.bezierCurveTo(0.16, 1.98, -0.73, 1.94, -0.73, 1.4)
  outline.closePath()
  const shell = new T.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false, curveSegments: 9 }).rotateX(
    -side,
  )
  const ebony = 0x161719
  for (const [x, z] of [
    [-0.65, 0.36],
    [0.65, 0.36],
    [-0.35, -1.12],
  ]) {
    p.block(x, 0.605, z, 0.076, 0.722, 0.076, ebony, glaze)
    p.round(x, 0.288, z, 0.095, 0.088, brass, steel)
  }
  p.block(0, 0.94, 0.5, 1, 0.313, 1, ebony, glaze, 0, 0, 0, shell)
  p.block(0, 1.431, 0.5, 1, 0.051, 1, ebony, glaze, 0, 0, 0.238, shell)
  p.pipe(0.59, 1.23, 0.24, 0.36, 1.527, 0.197, 0.023, brass, steel)
  p.block(0, 0.963, 0.641, 1.472, 0.095, 0.376, ebony, glaze)
  for (let j = 0; j < 52; j++) {
    const x = 0.026 * (j - 25.5)
    p.block(x, 1.023, 0.656, 0.024, 0.031, 0.266, ivory, glaze)
    if (j < 51 && ![1, 4].includes(j % 7)) p.block(x + 0.013, 1.053, 0.61, 0.015, 0.036, 0.147, ebony, glaze)
  }
  p.soft(0, 0.738, 1.287, 0.744, 0.082, 0.358, ebony)
  for (const x of [-0.32, 0.32]) p.block(x, 0.48, 1.287, 0.047, 0.476, 0.309, ebony)
  p.round(1.18, 0.275, 0.937, 0.302, 0.048, iron, steel)
  p.pipe(1.18, 0.284, 0.937, 1.18, 1.72, 0.937, 0.023, soot)
  p.pipe(1.18, 1.72, 0.937, 0.916, 1.859, 0.8, 0.032, soot)
  p.oval(0.914, 1.86, 0.8, 0.074, 0.071, 0.084, 0x7e8281, steel)
  for (const s of [-1, 1]) {
    p.block(s * 1.641, 0.566, -1.722, 0.449, 0.653, 0.425, soot)
    for (const y of [0.475, 0.733]) p.pipe(s * 1.641, y, -1.516, s * 1.641, y, -1.49, 0.209, 0x1b1b1c)
    p.block(s * 1.752, 2.56, 0, 0.073, 0.121, 4.93, soot, steel)
    p.block(0, 2.56, s * 2.43, 3.5, 0.121, 0.074, soot, steel)
    for (const d of [-1, 1]) p.pipe(s * 1.752, 2.58, d * 2.43, s * 1.752, 2.68, d * 2.43, 0.043, iron)
    for (let j = -2; j <= 2; j++) {
      const a = s * 1.746,
        z = j * 0.904
      p.pipe(a, 2.534, z, a - s * 0.111, 2.285, z, 0.135, iron, steel)
      p.pipe(a - s * 0.111, 2.284, z, a - s * 0.118, 2.269, z, 0.118, j % 2 ? warm : 0xb9d3f2, glow)
    }
  }
}

function library(b: Shop) {
  const rng = random(502)
  const p = b.at({ x: records.x, z: records.z, yaw: pi })
  const { w } = records
  p.block(0, 1.34, -0.455, w, 2.68, 0.187, walnut, wood)
  p.block(0, 0.471, 0.056, w, 0.93, 0.986, oak, wood)
  p.block(0, 0.054, 0.063, w, 0.097, 1.006, soot)
  const covers = Array.from({ length: 30 }, (_, i) =>
    print(153, 153, (c) => {
      const colors = ['#472829', '#21293c', '#49767d', '#d66a3b', '#e8cb76', '#eddbc3', '#38605a', '#853d2b']
      c.fillStyle = colors[i % 8]
      c.fillRect(0, 0, 153, 153)
      c.translate(73, 79)
      c.rotate(rng() * pi)
      for (let j = 0; j < 5; j++) {
        c.fillStyle = colors[(j + i + 2) % 8]
        if (i % 3 === 1) c.fillRect(j * 24 - 63, -55, 9, 85 + rng() * 68)
        else if (i % 3 === 2) {
          c.rotate(0.77)
          c.beginPath()
          c.moveTo(0, 0)
          c.lineTo(73, -31)
          c.lineTo(39, 41)
          c.fill()
        } else {
          c.beginPath()
          c.arc(j * 9 - 15, j * 5 - 18, 71 - j * 13, 0, 2 * pi)
          c.fill()
        }
      }
    }),
  )
  for (let i = 0; i < 23; i++) {
    const u = (i - 11) * 0.411
    p.block(u, 0.53, 0.552, 0.404, 0.772, 0.032, 0xb77949, wood)
    p.block(u, 0.817, 0.58, 0.149, 0.023, 0.03, brass, steel)
    p.block(u - 0.204, 1.028, 0.06, 0.028, 0.184, 0.944, walnut, wood)
    for (let j = 0; j < 15; j++) {
      const v = 0.357 - j * 0.044
      p.block(u, 1.088, v, 0.348, 0.317, 0.029, j % 4 ? 0x434341 : 0xe8ce91, solid, 0, -0.166)
      if (!j) p.stamp(covers[i], u, 1.088, v + 0.016, 0.346, 0.316, 0, -0.166)
    }
    for (let j = 0; j < 2; j++) {
      const y = 1.596 + 0.494 * j
      if ((i + j) % 4 === 1) {
        p.pipe(u, y, -0.36, u, y, -0.332, 0.357, 0x131516, glaze)
        p.pipe(u, y, -0.331, u, y, -0.323, 0.114, i % 2 ? 0xefcc71 : 0xb23d2d)
        p.pipe(u, y, -0.321, u, y, -0.314, 0.016, iron)
      } else p.stamp(covers[(11 * i + 7 * j) % 30], u, y, -0.342, 0.357, 0.357)
    }
  }
  for (let j = 0; j < 3; j++) {
    const h = 1.392 + j * 0.494
    p.block(0, h, -0.29, w, 0.04, 0.202, oak, wood)
    p.block(0, h - 0.025, -0.223, w - 0.064, 0.018, 0.055, warm, glow)
  }
}

function blueYard(b: Shop) {
  // The entrance, cafe stand, record shop and dining room share one sight
  // line. Timber battens curve into the lobby instead of a planar fascia.
  const r = 6.178,
    n = 32,
    span = 2 * r * Math.tan(pi / (2 * n))
  for (let j = 0; j < n; j++) {
    const a = pi * ((j + 0.5) / n - 0.5)
    const p = b.at({ x: -217.7 + r * Math.cos(a), z: -68.8 + r * Math.sin(a), yaw: -side - a })
    p.block(0, 2.528, 0, span + 0.019, 0.516, 0.202, walnut, wood)
    for (const d of [-0.37, -0.12, 0.12, 0.37])
      p.block(d * span, 2.533, 0.104, 0.048, 0.421, 0.071, oak, wood)
    for (const h of [2.309, 2.752]) p.block(0, h, 0.142, span + 0.025, 0.034, 0.058, warm, glow)
    p.block(0, 2.62, 0.874, span + 0.02, 0.105, 1.55, 0xf2e6d5, vellum)
    if (j % 4 === 2) downlight(p, 0, 2.548, 1.037, 0.135)
  }
  b.block(
    -217.7,
    2.655,
    -68.8,
    4.77,
    4.77,
    1,
    0xf4ecdb,
    diffused,
    0,
    side,
    0,
    new T.CircleGeometry(1, 48, -side, pi),
  )
  b.block(-211.879, 2.522, -68.8, 0.069, 0.408, 2.52, 0x90643c, wood)
  b.stamp(plaque('BLUE YARD', '', '', '#ffedc8', 604), -211.917, 2.511, -68.8, 2.47, 0.397, -side)
  const bar = b.at(cafe),
    w = cafe.w
  for (const d of [-1, 1]) {
    const z = d > 0 ? -0.827 : -2.951
    bar.block(0, 0.528, z, w, 0.998, 0.656, oak, wood)
    bar.block(0, 1.028, z, w, 0.081, 0.892, ivory, glaze)
    bar.block(0, 0.966, z + 0.342 * d, w - 0.039, 0.026, 0.039, warm, glow)
    bar.block(d * (w * 0.5 - 0.316), 0.521, -1.85, 0.563, 1.005, 2.741, oak, wood)
    bar.block(d * (w * 0.5 - 0.316), 1.02, -1.85, 0.569, 0.096, 2.763, ivory, glaze)
    bar.block(0, 2.389, z, w - 0.047, 0.098, 0.168, iron, steel)
    for (let i = -6; i <= 6; i++) {
      bar.round(i * 0.48, 2.324, z, 0.073, 0.05, warm, glow)
      if (i % 3 === 0) bar.pipe(i * 0.48, 2.39, z, i * 0.48, 2.68, z, 0.025, iron, steel)
    }
  }
  for (let i = -25; i <= 25; i++) bar.block(i * 0.127, 0.532, -0.489, 0.065, 0.829, 0.049, walnut, wood)
  for (let i = -2; i <= 2; i++) stool(bar, i * 0.739, -0.201, 0x932e28)
  pastries(bar, 2.109, 1.072, -0.764, 1.768)
  espresso(bar, -1.938, 1.078, -0.756)
  for (let j = 0; j < 3; j++) {
    const h = 1.11 + j * 0.454
    bar.block(0, h, -2.944, 3.24, 0.049, 0.379, walnut, wood)
    for (let i = -7; i <= 7; i++) vial(bar, i * 0.207, h + 0.025, -2.89, i + j + 7)
  }
  library(b)
  bandstand(b)
  for (const z of [-65, -77.1]) {
    b.block(-193, 2.63, z, 15.662, 0.08, 3.682, walnut, wood)
    for (const d of [-1, 1]) {
      b.block(-193, 2.57, z + d * 1.819, 15.672, 0.08, 0.095, iron, steel)
      b.block(-193, 2.54, z + d * 1.788, 15.68, 0.023, 0.076, warm, glow)
    }
  }
  for (const site of banquettes) {
    const p = b.at(site),
      c = site.yaw === 0.1064 ? 0x495048 : 0x8b412d
    p.block(0, 0.217, -0.648, 4.817, 0.394, 0.731, walnut, wood)
    p.soft(0, 0.441, -0.642, 4.803, 0.175, 0.701, c)
    p.soft(0, 0.751, -0.962, 4.826, 0.648, 0.164, c, solid, 0, -0.084)
    for (const d of [-1, 1]) {
      const x = d * 1.177
      p.block(x, 0.759, -0.055, 1.778, 0.067, 0.752, ivory, glaze)
      p.block(x, 0.378, -0.055, 0.082, 0.721, 0.413, iron, steel)
      p.block(x, 0.071, -0.055, 0.764, 0.046, 0.43, iron, steel)
      for (const t of [-1, 1]) {
        const u = x + t * 0.424
        chair(p, u, 0.701, 0, c)
        p.round(u, 0.806, -0.111, 0.269, 0.025, ivory, glaze)
        waterGlass(p, u + t * 0.214, 0.792, 0.008)
      }
      p.block(x, 2.58, 0, 0.074, 0.09, 1.694, soot, steel)
      if (site.yaw === 0.1064) {
        for (const v of [-0.741, 0.741]) p.pipe(x, 2.60, v, x, 2.68, v, 0.029, iron)
        downlight(p, x, 2.50, 0, 0.139)
      } else {
        p.pipe(x, 2.56, 0, x, 2.5, 0, 0.027, iron)
        p.round(x, 2.267, 0, 0.382, 0.51, 0xffdfab, glow)
        for (const h of [2.01, 2.525]) p.round(x, h, 0, 0.433, 0.046, iron, steel)
        for (let j = 0; j < 13; j++)
          p.block(
            x + 0.191 * Math.cos((j * pi * 2) / 13),
            2.263,
            0.191 * Math.sin((j * pi * 2) / 13),
            0.014,
            0.499,
            0.014,
            brass,
            steel,
          )
      }
      contact(p, x, 0.01, 0.19, 2.29, 1.95)
    }
  }
  const leaf = new T.OctahedronGeometry(0.5)
  for (const [x, z] of palms) {
    b.round(x, 0.306, z, 0.666, 0.566, 0x837d6a)
    b.round(x, 0.593, z, 0.606, 0.029, 0x513822)
    for (let j = 0; j < 16; j++) {
      const a = j * 2.397,
        h = 1.64 + 0.141 * (j % 4)
      const u = x + Math.sin(a) * 0.267,
        v = z + Math.cos(a) * 0.267
      b.pipe(x, 0.567, z, u, h, v, 0.017, 0x395330)
      b.block(
        u,
        h,
        v,
        0.207,
        0.938,
        0.117,
        j % 3 ? 0x40652c : 0x708537,
        solid,
        a,
        0.643 + (j % 5) * 0.089,
        0,
        leaf,
      )
    }
    contact(b, x, 0.003, z, 1.332, 1.332)
  }
}

export function barchicaArt(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'BARCHICA03'
  scene.add(group)
  facade(group)
  const menus = new Map(Object.keys(barchicaTenants).map((n) => [+n, menuArt(+n)]))
  const zones: { x: number; y: number; room: T.Group; detail: T.Group }[] = []
  for (const y of [12, 15, 18]) {
    for (const x of [-280, -239, -198]) {
      const room = new T.Group()
      room.position.y = y
      group.add(room)
      const b = new Shop(room)
      if (x === -239) gallery(b, y)
      for (const [i, f] of barchicaFronts.entries()) {
        if (f.y !== y || f.x < x - 20.5 || f.x >= x + 20.5) continue
        const q = b.at(f)
        if (f.use === 'window' || f.use === 'lift') continue
        if (f.use === 304) blueYard(b)
        else if (f.use === 514) meganedo(b)
        else if (f.use === 'tables')
          dining(q, f.w - 0.271, y === 18 ? 3.18 : 2.82, 0x8f4a32, 1.828, y === 18 ? 3.62 : 2.82)
        else if (typeof f.use === 'number' && barchicaTenants[f.use])
          restaurant(q, f.w, y, f.use, menus.get(f.use)!)
        else {
          const neighbor = [barchicaFronts[i - 1], barchicaFronts[i + 1]].find(
            (a) => a?.y === y && typeof a.use === 'number',
          )?.use
          const wrap = f.use === 'screen' && f.w > 3.7 && f.w < 9.4
          panel(q, f, wrap && typeof neighbor === 'number' ? menus.get(neighbor) : undefined)
        }
      }
      zones.push({ x, y, room, detail: b.compile() })
    }
  }
  return (p: Pos) => {
    group.visible = p.y > -3 && Math.hypot(p.x + 243, p.z + 68) < 343
    if (!group.visible) return
    for (const { x, y, room, detail } of zones) {
      const d = Math.hypot(p.x - x, p.z + 69)
      room.visible = d < 108 && Math.abs(y - p.y) < 13
      detail.visible = d < 54 && Math.abs(y - p.y) < 2.55
    }
  }
}
