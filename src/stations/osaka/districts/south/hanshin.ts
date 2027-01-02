import * as T from 'three'
import { Batch, contact, glow, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { inRing, localPoint, onRamp, type Point, type Pos } from '../../../../core/world.ts'
import {
  balconyFloor,
  counters,
  hanshinFronts,
  hanshinRows,
  mainFloor,
  piers,
  publicElevators,
  terraceFloor,
  trunks,
} from './hanshinLayout.ts'
import { HANSHIN_2F_CEIL_CUTS, HANSHIN_EAST_LIFT, type Box2D } from './hanshinUpperCore.ts'
import { hanshinTower } from './hanshinTower.ts'
import { showcases } from '../interiors/showcases.ts'
import { ramps } from '../../layout.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { planter } from '../interiors/planter.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { ARCH_GLASS_COLOR, archGlass, drawPortalThreshold } from '../../station/portalKit.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'

const pi = Math.PI,
  metal = 0xb6b6b0,
  bronze = 0xa67a42,
  wood = 0xaa7449,
  ivory = 0xe9e4d7
const black = 0x332a25
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const lantern = new T.CylinderGeometry(0.36, 0.5, 1, 24)
const ownedGeos: T.BufferGeometry[] = []

onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
})

function makeDownCeilingGeo(ring: readonly Point[], holes: readonly Box2D[], tileMeters = 3.0): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
  for (const h of holes) {
    shape.holes.push(
      new T.Path([
        new T.Vector2(h.x0, h.z0),
        new T.Vector2(h.x1, h.z0),
        new T.Vector2(h.x1, h.z1),
        new T.Vector2(h.x0, h.z1),
      ]),
    )
  }
  const geo = new T.ShapeGeometry(shape)
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
  uv.needsUpdate = true
  ownedGeos.push(geo)
  return geo
}

function entrances(parent: T.Group) {
  const b = new Batch(parent),
    detail = new Batch(parent)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const pane = archGlass()
  for (const { x, z, y, length: w, yaw, open } of hanshinFronts) {
    const part = (
      u: number,
      h: number,
      depth: number,
      W: number,
      H: number,
      D: number,
      c: number,
      m: T.Material = solid,
      dst = b,
    ) => {
      const [a, v] = localPoint(x, z, yaw, u, depth)
      dst.block(a, y + h, v, W, H, D, c, m, yaw)
    }
    part(0, 5.479, 0.15, w + 0.16, 0.92, 1.02, 0xc8a472, pbr.champagneLimestone)
    part(0, 5.04, 0.65, w + 0.097, 0.068, 0.141, warm, glow)
    part(0, 5.713, 0.67, w + 0.153, 0.139, 0.121, 0x6b502c, steel)
    if (open) {
      const south = z > 261
      const [X, Z] = localPoint(x, z, yaw, 0, 0.25)
      const signW = Math.min(5.43, w - 0.169)
      b.wall(
        X,
        y + 4.329,
        Z,
        signW,
        1.089,
        yaw,
        umedaFaceMaterial(
          south
            ? { jp: 'サウステラス', en: 'SOUTH TERRACE', align: 'center' }
            : { jp: '阪神梅田本店', en: 'HANSHIN UMEDA MAIN STORE', align: 'center' },
          signW,
          1.089,
          'hanshinDept',
          south ? 'Hanshin South Terrace' : 'Hanshin Umeda entrance',
        ),
      )
      part(0, 4.386, 0, w, 1.3, 0.435, 0x1b3125, plaster)
      part(0, 3.715, 0.119, w, 0.102, 0.967, metal, steel)
      part(0, 3.615, 0.319, w, 0.06, 0.148, 0xfff0c6, glow)
      drawPortalThreshold(b, {
        x,
        y,
        z,
        yaw,
        width: w,
        doorHeight: 2.74,
        topHeight: 3.65,
        depth: 0.34,
        frameColor: 0x2a352f,
        accentColor: 0xb89e6c,
        doors: 'open-in',
        transom: true,
        mat: true,
        downlight: true,
      })
      continue
    }
    part(0, 2.489, 0, w, 5.018, 0.066, ARCH_GLASS_COLOR, pane)
    for (const h of [0.165, 1.11, 3.624])
      part(0, h, 0, w, h === 0.165 ? 0.31 : 0.086, 0.184, h === 0.165 ? black : bronze, steel)
    const sections = Math.max(1, Math.ceil(w / 1.849))
    for (let i = 0; i < sections; i++) {
      const u = (i / sections - 0.5) * w
      part(u, 2.474, 0, 0.126, 5.136, 0.195, bronze, steel)
      part(u, 2.477, 0.11, 0.034, 4.932, 0.049, 0xc8a773, steel, detail)
      if (w > 8) {
        part(u + w / (sections * 2), 4.62, -0.09, w / sections - 0.1, 0.046, 0.134, 0xffe6b1, glow)
        for (let j = 0; j < 5; j++)
          part(
            u + ((w / sections) * (j + 0.4)) / 5,
            5.41,
            0.671,
            0.038,
            0.539,
            0.104,
            0xc4a571,
            steel,
            detail,
          )
      }
    }
  }
  for (const [x, z] of piers) {
    for (const y of [0, 6]) {
      b.block(x, y + 2.57, z, 0.919, 4.58, 0.919, 0xe8dcc8, pbr.travertine, 0, 0, 0, drum)
      b.pipe(x, y + 0.027, z, x, y + 0.287, z, 0.947, bronze, steel)
      b.pipe(x, y + 4.833, z, x, y + 5.01, z, 1.018, 0x664b2b, steel)
      b.pipe(x, y + 4.925, z, x, y + 4.995, z, 1.032, warm, glow)
      contact(b, x, y + 0.01, z, 3.15, 3.15)
    }
  }
  for (const [i, [x, z]] of publicElevators.entries()) {
    // publicElevators[0] (west) & [1] (central) are interactive lifts in deptStoreLiftArt.ts.
    if (i === 0 || i === 1) continue
    for (const y of [0, 6]) {
      if (y === 6 && z > 326) continue
      b.block(x, y + 2.5, z, 4.298, 5.0, 2.995, 0x766658, pbr.travertine)
      for (const d of [-1, 1]) {
        b.block(x, y + 1.377, z + d * 1.551, 2.845, 2.754, 0.084, 0xbb9b65, steel)
        for (const dir of [-1, 1])
          b.block(x + dir * 0.652, y + 1.32, z + d * 1.608, 1.284, 2.62, 0.039, metal, steel)
        b.block(x + 1.576, y + 1.24, z + d * 1.576, 0.169, 0.631, 0.118, black, steel)
        b.block(x + 1.576, y + 1.221, z + d * 1.642, 0.091, 0.057, 0.012, warm, glow)
        b.block(x, y + 2.93, z + d * 1.56, 1.041, 0.172, 0.112, 0x282623, steel)
        b.wall(
          x,
          y + 3.453,
          z + d * 1.554,
          2.89,
          0.583,
          d > 0 ? 0 : pi,
          umedaFaceMaterial(
            {
              jp: 'エレベーター',
              en: 'ELEVATOR',
              floor: 1 + y / 6 + 'F',
              icons: ['elevator'],
              align: 'center',
            },
            2.89,
            0.583,
            'hanshinDept',
            `Hanshin lift ${1 + y / 6}F`,
          ),
        )
      }
    }
  }
  b.finish(196)
  detail.finish(89)
}

function ceiling(g: T.Group, ring: Point[], y: number, style: number) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const ceilY = y + 5.02
  const exits = ramps.filter((r) => r.from.y === y && r.to.y > y)

  // Single continuous FrontSide architectural PBR ceiling per floor (eliminates the
  // former 2F quadruple ceiling sandwich) with exact escalator & glass-lift cutouts
  // and crisp addWellCollar plenum seals extending cleanly to the next floor slab.
  const wellBoxes: Box2D[] = []
  if (y === 6) {
    for (const cut of HANSHIN_2F_CEIL_CUTS) {
      wellBoxes.push({
        x0: Math.min(...cut.map((q) => q[0])),
        x1: Math.max(...cut.map((q) => q[0])),
        z0: Math.min(...cut.map((q) => q[1])),
        z1: Math.max(...cut.map((q) => q[1])),
      })
    }
  } else {
    for (const r of exits) {
      const mx = (r.from.x + r.to.x) * 0.5
      const mz = (r.from.z + r.to.z) * 0.5
      if (!inRing(ring, mx, mz)) continue
      const isHoriz = Math.abs(r.dx) >= Math.abs(r.dz)
      const box: Box2D = isHoriz
        ? {
            x0: Math.min(r.from.x, r.to.x) - 0.48,
            x1: Math.max(r.from.x, r.to.x) + 0.48,
            z0: mz - r.w - 0.24,
            z1: mz + r.w + 0.24,
          }
        : {
            x0: mx - r.w - 0.24,
            x1: mx + r.w + 0.24,
            z0: Math.min(r.from.z, r.to.z) - 0.48,
            z1: Math.max(r.from.z, r.to.z) + 0.48,
          }
      if (
        inRing(ring, box.x0, box.z0) &&
        inRing(ring, box.x1, box.z0) &&
        inRing(ring, box.x1, box.z1) &&
        inRing(ring, box.x0, box.z1)
      ) {
        wellBoxes.push(box)
      }
    }
  }

  const ceilingHoles: Box2D[] = [...wellBoxes]
  const eastLiftHole: Box2D = {
    x0: HANSHIN_EAST_LIFT.x - HANSHIN_EAST_LIFT.width / 2 - 0.04,
    x1: HANSHIN_EAST_LIFT.x + HANSHIN_EAST_LIFT.width / 2 + 0.04,
    z0: HANSHIN_EAST_LIFT.z - HANSHIN_EAST_LIFT.depth / 2 - 0.04,
    z1: HANSHIN_EAST_LIFT.z + HANSHIN_EAST_LIFT.depth / 2 + 0.04,
  }
  if (
    inRing(ring, eastLiftHole.x0, eastLiftHole.z0) &&
    inRing(ring, eastLiftHole.x1, eastLiftHole.z0) &&
    inRing(ring, eastLiftHole.x1, eastLiftHole.z1) &&
    inRing(ring, eastLiftHole.x0, eastLiftHole.z1)
  ) {
    ceilingHoles.push(eastLiftHole)
  }

  const ceilGeo = makeDownCeilingGeo(ring, ceilingHoles, 3.2)
  b.block(
    0,
    ceilY,
    0,
    1,
    1,
    1,
    style ? 0xeae0d2 : 0xf6f1e6,
    style ? pbr.champagneLimestone : pbr.matteWhiteCeiling,
    0,
    pi / 2,
    0,
    ceilGeo,
  )

  for (const box of wellBoxes) {
    addWellCollar(b, {
      x0: box.x0,
      x1: box.x1,
      z0: box.z0,
      z1: box.z1,
      yLo: ceilY - 0.02,
      yHi: y + 6.018,
      thickness: 0.09,
      outset: 0.024,
      wallColor: style ? 0xe6d6bc : 0xebe2d2,
      trimColor: 0x9f815c,
      wallMaterial: style ? pbr.warmOak : pbr.travertine,
      trimMaterial: pbr.brushedBronze,
    })
  }

  const cutBoxes = ceilingHoles.map((box) => ({
    x0: box.x0 - 1.65,
    x1: box.x1 + 1.65,
    z0: box.z0 - 2.15,
    z1: box.z1 + 2.15,
  }))
  const xs = ring.map((q) => q[0]),
    zs = ring.map((q) => q[1])
  for (let x = Math.min(...xs) + 1.5; x < Math.max(...xs); x += 3.146)
    for (let z = Math.min(...zs) + 2.16; z < Math.max(...zs); z += 4.225) {
      if (
        !inRing(ring, x, z) ||
        !inRing(ring, x + 1.55, z - 2.05) ||
        !inRing(ring, x + 1.55, z + 2.05) ||
        !inRing(ring, x - 0.85, z - 2.05) ||
        !inRing(ring, x - 0.85, z + 2.05) ||
        exits.some((r) => onRamp(r, x, z, 2.99)) ||
        cutBoxes.some((box) => x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1)
      )
        continue
      b.block(x + 1.542, ceilY - 0.075, z, 0.056, 0.14, 4.18, bronze, steel)
      if (style) b.block(x - 0.762, ceilY - 0.045, z, 0.138, 0.07, 3.789, 0xffedcc, glow)
      for (const s of [-1, 1]) {
        b.block(x + 0.51, ceilY - 0.052, z + s * 1.37, 0.38, 0.08, 0.38, 0x584833, steel, 0, 0, 0, drum)
        b.block(x + 0.51, ceilY - 0.112, z + s * 1.37, 0.287, 0.045, 0.287, 0xfff3d1, glow, 0, 0, 0, drum)
      }
    }
  b.finish(101)
}

function islands(parent: T.Group, y: number) {
  const b = new Batch(parent),
    stock = new Batch(parent),
    rand = random(7119 + y)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const local = counters.filter((c) => c.y === y)
  const colors = [0xeed1b2, 0xcd936a, 0x8e2a25, 0x963c55, 0xded695, 0xf1e6d3]
  const glassCase = pbr.clearGlass
  for (const [i, { x, z, w }] of local.entries()) {
    const beauty = y === 6 && x > 120
    const trimMat = y === 0 ? pbr.warmOak : beauty ? pbr.darkCharcoalFrame : pbr.walnut
    const trimTint = y === 0 ? 0xf0d6b4 : beauty ? 0xffffff : 0xd2b086
    b.block(x, y + 0.511, z, w - 0.119, 1.024, 2.24, trimTint, trimMat)
    b.block(x, y + 0.147, z, w, 0.214, 2.38, black, steel)
    b.block(x, y + 1.021, z, w, 0.1, 2.382, ivory, pbr.champagneLimestone)
    b.block(x, y + 1.318, z, w - 0.103, 0.519, 2.332, 0xffffff, glassCase)
    b.block(x, y + 1.591, z, w, 0.045, 2.398, metal, steel)
    for (const d of [-1, 1]) {
      b.block(x, y + 0.917, z + d * 1.136, w - 0.031, 0.046, 0.04, 0xfac880, glow)
      b.block(x, y + 1.514, z + d * 1.144, w - 0.121, 0.038, 0.039, 0xffe5bb, glow)
      for (const k of [-0.44, 0.44])
        b.pipe(x + w * k, y + 1.01, z + d * 1.137, x + w * k, y + 1.583, z + d * 1.137, 0.032, bronze, steel)
      const n = Math.ceil(w / 0.67)
      for (let j = 0; j < n; j++) {
        const u = x + w * ((j + 0.5) / n - 0.5)
        stock.block(u, y + 1.081, z + d * 0.661, w / n - 0.06, 0.043, 0.826, y === 0 ? 0xe8d8c2 : 0x362b29, plaster)
        for (let k = 0; k < 3; k++) {
          const v = z + d * (0.375 + 0.251 * k)
          if (beauty) {
            for (const a of [-1, 1]) {
              stock.block(
                u + 0.102 * a,
                y + 1.208,
                v,
                0.086,
                0.212,
                0.087,
                a === 1 ? 0x212428 : 0xf1ccb3,
                plaster,
                0,
                0,
                0,
                drum,
              )
              stock.block(u + 0.102 * a, y + 1.347, v, 0.091, 0.071, 0.092, bronze, steel)
            }
          } else if (y === 6) {
            stock.block(u, y + 1.192, v, 0.272, 0.184, 0.149, 0x3c3432, plaster)
            stock.block(
              u,
              y + 1.232,
              v + d * 0.089,
              0.103,
              0.12,
              0.084,
              k === 1 ? 0xfadc8e : 0xd9d9d6,
              steel,
              0,
              0,
              0,
              drum,
            )
          } else {
            for (const a of [-1, 1]) {
              const ink = colors[(i + j + Math.floor(k / 2)) % colors.length]
              const c = i % 2 ? drum : undefined
              stock.block(u + a * 0.135, y + 1.219, v, 0.229, 0.226, 0.214, ink, plaster, 0, 0, 0, c)
              stock.block(u + a * 0.135, y + 1.335, v, 0.201, 0.016, 0.197, 0xffebc7, plaster, 0, 0, 0, c)
              stock.dot(
                u + a * 0.135,
                y + 1.37,
                v,
                0.103,
                0.075,
                0.114,
                k % 2 ? 0x9c2822 : 0x75442c,
                solid,
                true,
              )
            }
          }
        }
        if (j % 2 === 0) stock.block(u, y + 1.164, z + d * 1.091, 0.319, 0.153, 0.022, 0xf3e8d2, plaster)
      }
    }
    if (y === 0 && i < 4) {
      // Permanent food-event canopy with no particular fair or date.
      for (const s of [-1, 1])
        b.pipe(x + s * w * 0.474, y, z, x + s * w * 0.474, y + 3.645, z, 0.121, 0x69462c, steel)
      b.block(x, y + 3.68, z, w + 0.08, 0.16, 2.42, 0xf0d6b4, pbr.warmOak)
      for (let j = 0; j < 24; j++)
        b.block(x + ((j - 11.5) * w) / 24, y + 3.6, z, 0.093, 0.131, 2.571, 0xc8a47c, pbr.walnut)
      for (const d of [-1, 1])
        b.wall(
          x,
          y + 3.188,
          z + d * 1.178,
          4.93,
          0.974,
          d > 0 ? 0 : pi,
          umedaFaceMaterial(
            { jp: '食祭テラス', en: 'SHOKUSAI TERRACE', floor: '1F', align: 'center' },
            4.93,
            0.974,
            'hanshinDept',
            'Hanshin Shokusai Terrace canopy',
          ),
        )
    }
    for (let j = 0; j < w - 1; j += 1.87) {
      const u = x - w / 2 + 1 + j
      const h = y + 3.1 + rand() * 0.51
      b.pipe(u, h, z, u, y + 5.02, z, 0.023, black)
      b.block(u, h, z, 0.454, 0.29, 0.455, 0xb78747, steel, 0, 0, 0, lantern)
      b.pipe(u, h - 0.17, z, u, h - 0.134, z, 0.33, warm, glow)
    }
    contact(b, x, y + 0.011, z, w + 1.27, 4.13)
  }
  b.finish(92)
  stock.finish(34)
}

function crossing(g: T.Group, scene: T.Scene) {
  const b = new Batch(g),
    plants = greeneryKit(scene)
  // Clear the actual east-west road and both sidewalks between the
  // two wings. The 2F gallery spans them in one continuous curve.
  b.block(87, -0.07, 250.12, 178.2, 0.089, 11.981, 0x535457)
  for (const d of [-1, 1]) b.block(87, -0.012, 250.12 + d * 5.63, 178, 0.031, 0.153, 0xcfc9b6)
  for (let x = 1.17; x < 164; x += 5.31)
    if (Math.abs(x - 100.86) > 4.12 && Math.abs(x - 158.4) > 5.12)
      b.block(x, -0.011, 250.12, 2.43, 0.031, 0.129, 0xd3d4ca)
  for (const [x, angle] of [
    [100.84, 0],
    [158.37, 0.127],
  ]) {
    for (let j = -6; j <= 6; j++) {
      const [u, v] = localPoint(x, 250.13, angle, 0, j * 0.83)
      b.block(u, 0.016, v, 4.203, 0.033, 0.409, 0xe5e4da, solid, angle)
    }
  }
  const soffitMat = archPlasterMat()
  for (let i = 0; i < 10; i++) {
    const x = 122.7 + i * 3.21
    b.block(x, 5.543, 250.4, 3.168, 0.41, 20.43, 0xc8c0b6, soffitMat)
    b.block(x, 5.296, 250.4, 0.112, 0.181, 20.23, 0x4d4843, steel)
    for (let j = -1; j <= 1; j++) b.block(x - 1, 5.279, 250.4 + j * 6.347, 0.136, 0.071, 4.771, white, glow)
  }
  for (const [i, [x, z]] of trunks.entries()) {
    const yaw = z > 211 ? 1.832 : z > 186 ? -0.55 : 0
    // Midosuji Illumination 2026 (Candlelight Gold) along Hanshin-mae street planters
    planter(b, plants, x, 0, z, 2.92, 1.54, yaw, 359 + i, z > 194 ? 0.52 : 0.67, 0xffd482)
  }
  b.finish(159)
}

const white = 0xf4f2e5
export function hanshinDistrict(scene: T.Scene) {
  const tower = new T.Group(),
    street = new T.Group(),
    main = new T.Group(),
    upper = new T.Group()
  tower.name = 'Osaka Umeda Twin Towers South'
  street.name = 'Hanshin underpass'
  main.name = 'Shokusai Terrace'
  upper.name = 'Hanshin 2F'
  scene.add(tower, street, main, upper)
  hanshinTower(tower, scene)
  crossing(street, scene)
  entrances(street)
  ceiling(main, mainFloor, 0, 0)
  ceiling(main, terraceFloor, 0, 0)
  ceiling(upper, balconyFloor, 6, 1)
  islands(main, 0)
  islands(upper, 6)
  const b = new Batch(main)
  umedaHangingSign(b, {
    x: 57.32,
    y: 3.487,
    z: 195.53,
    w: 5.84,
    h: 0.86,
    rot: pi,
    ceilingY: 5.02,
    theme: 'hanshinDept',
    front: { jp: '食祭テラス・おやつ', en: 'Shokusai Terrace / Sweets', arrow: 'up' },
    back: {
      jp: '御堂筋・JR大阪駅・阪神電車',
      en: 'Midosuji / JR Osaka Sta. / Hanshin',
      badges: ['JR', 'HS'],
      arrow: 'up',
    },
  })
  umedaHangingSign(b, {
    x: 141.46,
    y: 3.574,
    z: 292.18,
    w: 4.76,
    h: 0.82,
    rot: pi,
    ceilingY: 5.02,
    theme: 'hanshinDept',
    front: { jp: 'サウステラス', en: 'SOUTH TERRACE', arrow: 'up' },
    back: { jp: '食祭テラス・阪神梅田本店', en: 'Shokusai Terrace / Hanshin Umeda', arrow: 'up' },
  })
  umedaHangingSign(b, {
    x: 99.27,
    y: 3.31,
    z: 196.3,
    w: 5.27,
    h: 0.84,
    rot: -pi / 2,
    depth: 0.14,
    ceilingY: 5.02,
    theme: 'hanshinDept',
    front: { jp: '御堂筋・JR大阪駅', en: 'Midosuji / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    back: { jp: '食祭テラス・サウステラス', en: 'Shokusai Terrace / South Terrace', arrow: 'up' },
  })
  b.finish()
  const c = new Batch(upper)
  umedaHangingSign(c, {
    x: 110.71,
    y: 9.416,
    z: 203.44,
    w: 5.21,
    h: 0.84,
    rot: pi / 2,
    ceilingY: 11.02,
    theme: 'hanshinDept',
    front: { jp: '雑貨・アクセサリー', en: 'Lifestyle Goods / Accessories', floor: '2F', arrow: 'up' },
    back: {
      jp: '化粧品・歩道橋・JR大阪駅',
      en: 'Cosmetics / Pedestrian Deck / JR Osaka',
      badges: ['JR'],
      arrow: 'up',
    },
  })
  umedaHangingSign(c, {
    x: 132.27,
    y: 9.389,
    z: 244.23,
    w: 4.74,
    h: 0.82,
    rot: pi,
    ceilingY: 11.02,
    theme: 'hanshinDept',
    front: { jp: '化粧品', en: 'Cosmetics', floor: '2F', arrow: 'up' },
    back: { jp: '雑貨・サウステラス', en: 'Lifestyle Goods / South Terrace', floor: '2F', arrow: 'up' },
  })
  c.finish()
  const display = showcases(scene, hanshinRows, 'Hanshin')
  return (p: Pos) => {
    const d = Math.hypot(p.x - 96, p.z - 237)
    tower.visible = p.y >= -2.13 && d < 1070
    street.visible = p.y >= -3.27 && d < 344
    main.visible = p.y >= -3.27 && d < 184
    upper.visible = p.y >= -0.48 && d < 192
    display(p)
  }
}
