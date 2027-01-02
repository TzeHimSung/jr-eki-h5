import * as T from 'three'
import { Batch, canvas, glass, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point } from '../../../../core/world.ts'
import { balconyFloor, towerBase } from './hanshinLayout.ts'
import { HANSHIN_12F_ROOF_OUTLINE } from './hanshinUpperCore.ts'
import { glazedStrip, roof, wallRuns } from '../interiors/office.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { planter } from '../interiors/planter.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'

const porcelain = new T.MeshStandardMaterial({
  color: 0xe6e7e3,
  emissive: 0x484841,
  metalness: 0.16,
  roughness: 0.53,
  side: T.FrontSide,
})
const facadeGlass = glass.clone()
facadeGlass.opacity = 0.22
facadeGlass.side = T.FrontSide
facadeGlass.userData = { ...glass.userData, glazing: true }
const ivory = 0xd7d7cb,
  bronze = 0x9d8160,
  frame = 0x383d47
const base = 11.82,
  roofHeight = 50.95
// Real Hanshin floor slab elevations (3F=12, 4F=15, 5F=18, 6F=22, 7F=26, 8F=29.5, 9F=33, 10F mech=39, 11F=45, 12F roof=51)
// so exterior curtain spandrels & planting trays seal inter-floor plenums instead of bisecting retail windows.
const storeyYs = [11.82, 14.86, 17.86, 21.82, 25.82, 29.34, 32.84, 38.6, 44.84, 50.95] as const

const ownedGeos: T.BufferGeometry[] = []
onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
})

// Outdoor 2F Midosuji balcony overhang ring strictly outside interior balconyFloor
// (eliminates the interior 2F ceiling sandwich while covering the exterior balcony soffit).
const exteriorBalconyOverhang: readonly Point[] = [
  ...towerBase.slice(1, 23),
  ...balconyFloor.slice(1, 13).reverse(),
]

// Folded aluminium petals meet the reveal on the following floor. The
// wide end casts a shadow across the narrow end of the neighbouring bay.
function fold() {
  const skin = new T.BufferGeometry()
  const point = [
    -0.42, -0.5, -0.03, 0.19, -0.5, 0.37, -0.05, 0.5, 0.32, -0.41, 0.5, -0.14, 0.7, -0.5, 0.28, 0.14, 0.5,
    0.24, 0.41, -0.5, -0.19, 0.42, 0.5, -0.28,
  ]
  skin.setAttribute('position', new T.Float32BufferAttribute(point, 3))
  skin.setIndex([0, 1, 3, 1, 2, 3, 1, 4, 2, 4, 5, 2, 4, 6, 5, 6, 7, 5, 0, 6, 1, 6, 4, 1, 3, 2, 7, 2, 5, 7])
  const folded = skin.toNonIndexed()
  folded.computeVertexNormals()
  return folded
}

function plantedFacade(group: T.Group, kit: ReturnType<typeof greeneryKit>) {
  const rng = random(5893),
    b = new Batch(group),
    near = new Batch(group)
  const pbr = oscRetailPbr()
  const roofMat = jrPbr().flamedGranite
  const parapetGlass = archGlass()
  const blade = fold()
  ownedGeos.push(blade)
  // Downward-facing FrontSide soffit covering ONLY the exterior Midosuji balcony overhang
  // (zero overlap with interior 2F ceiling in hanshin.ts).
  const overhangShape = new T.Shape(exteriorBalconyOverhang.map(([x, z]) => new T.Vector2(x, z)))
  const overhangGeo = new T.ShapeGeometry(overhangShape)
  const ohUv = overhangGeo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < ohUv.count; i++) ohUv.setXY(i, ohUv.getX(i) / 3.0, ohUv.getY(i) / 3.0)
  ohUv.needsUpdate = true
  ownedGeos.push(overhangGeo)
  b.block(0, 11.383, 0, 1, 1, 1, 0xf2e8d8, pbr.champagneLimestone, 0, Math.PI / 2, 0, overhangGeo)
  wallRuns(towerBase, (x, z, a, length, i) => {
    const visible = i < 16
    const n = Math.max(1, Math.round(length / (visible ? 3.62 : 4.28)))
    const pitch = length / n
    const at = (u: number, v: number) => localPoint(x, z, a, u, v)
    const framePiece = (
      u: number,
      h: number,
      v: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      m: T.Material = solid,
    ) => {
      const [X, Z] = at(u, v)
      b.block(X, h, Z, W, H, D, ink, m, a)
    }
    const parts = Math.ceil(length / 26.31)
    for (let j = 0; j < parts; j++) {
      const [X, Z] = at(((j + 0.5 - parts / 2) * length) / parts, -0.38)
      const w = length / parts
      b.wall(X, (base + roofHeight) / 2, Z, w, roofHeight - base, a, facadeGlass, ARCH_GLASS_COLOR)
    }
    framePiece(0, base - 0.313, 0, length + 0.49, 0.94, 0.944, 0x61574d, steel)
    framePiece(0, base - 0.793, 0.399, length + 0.27, 0.047, 0.166, 0xffe2a4, glow)
    if (i > 4 && i < 16) {
      for (let t = 1.5; t < length; t += 3) {
        framePiece(t - length / 2, 11.243, -2.94, 0.327, 0.225, 0.328, frame, steel)
        framePiece(t - length / 2, 11.113, -2.94, 0.203, 0.051, 0.198, warm, glow)
      }
    }
    for (let k = 0; k < storeyYs.length; k++) {
      const y = storeyYs[k]
      framePiece(0, y, 0.112, length + 0.29, 0.42, 0.91, k % 2 ? bronze : ivory, pbr.champagneLimestone)
      framePiece(0, y - 0.22, 0.214, length + 0.31, 0.068, 0.804, 0xb1a181, steel)
      if (k === storeyYs.length - 1) continue
      const storyH = storeyYs[k + 1] - y
      for (let j = 0; j < n; j++) {
        const u = pitch * (j + 0.5 - n / 2)
        const [a0, c0] = at(u - pitch * 0.429 + 0.047 * (k % 2), 0.546)
        const [A, C] = at(u, 0.193)
        b.block(
          a0,
          y + storyH / 2,
          c0,
          Math.min(pitch * 0.4, 1.52),
          storyH + 0.02,
          1.58,
          0xffffff,
          porcelain,
          a,
          0,
          0,
          blade,
        )
        framePiece(u + 0.15, y + storyH * 0.48, 0, 0.069, storyH, 0.18, frame, steel)
        framePiece(
          u + 0.03,
          y + storyH - 0.52,
          0.29,
          pitch - 0.8,
          0.082,
          0.21,
          rng() < 0.39 ? 0xedc297 : 0x4a4e55,
          rng() < 0.3 ? glow : steel,
        )
        if (visible && pitch > 2.1) {
          // Shallow staggered planting trays behind the outermost folds.
          b.block(A, y + 0.34, C, pitch * 0.771, 0.42, 0.692, 0x6d695a, steel, a)
          for (let t = 0; t < 3; t++) {
            const [X, Z] = at(u + pitch * (t - 1) * 0.21, 0.33)
            near.block(
              X,
              y + 0.42,
              Z,
              0.74 + rng() * 0.29,
              0.48 + rng() * 0.72,
              0.63,
              t % 2 ? 0xb3c56a : 0x819f60,
              kit.mat,
              rng() * 6.283,
              0,
              0,
              t === 0 ? kit.grass : kit.shrubbery,
            )
          }
        }
      }
    }
    framePiece(0, roofHeight + 0.87, 0.08, length + 0.041, 1.415, 0.094, ARCH_GLASS_COLOR, parapetGlass)
    framePiece(0, roofHeight + 1.62, 0.09, length + 0.176, 0.088, 0.147, frame, steel)
  })
  // Cut the walkable 12F rooftop plaza out of the base roof deck so hanshinUpperArt.ts
  // renders the wood-plastic plaza deck at y=51 without any coplanar overlap, while
  // still capping the NW office shaft base and outer perimeter coping ledge.
  const roofShape = new T.Shape(towerBase.map(([x, z]) => new T.Vector2(x, -z)))
  roofShape.holes.push(new T.Path([...HANSHIN_12F_ROOF_OUTLINE].reverse().map(([x, z]) => new T.Vector2(x, -z))))
  const roofGeo = new T.ShapeGeometry(roofShape)
  ownedGeos.push(roofGeo)
  b.block(0, roofHeight, 0, 1, 1, 1, 0xb6afa4, roofMat, 0, -Math.PI / 2, 0, roofGeo)
  // Keep decorative rooftop perimeter planters strictly outside HANSHIN_12F_ROOF_OUTLINE (south apron).
  for (const [j, [px, pz]] of (
    [
      [138.0, 329.5],
      [150.0, 331.8],
    ] as const
  ).entries()) {
    planter(b, kit, px, roofHeight + 0.01, pz, 5.0, 1.8, 0, 71 + j, 0.72)
  }
  const logo = canvas(1024, 648, (c) => {
    c.fillStyle = '#fafcf7'
    c.fillRect(0, 0, 1024, 648)
    label(c, '阪 神', 512, 248, 342, '#174e40', 760, 'center', 840)
    label(c, 'H A N S H I N', 512, 520, 116, '#153f39', 640, 'center')
  })
  const plaque = new T.MeshBasicMaterial({ map: logo })
  for (const [x, z, a] of [
    [97.6, 183.38, -3.068],
    [139.98, 208.65, 2.22],
  ]) {
    b.block(x, 19.45, z, 7.22, 4.61, 0.51, ivory, porcelain, a)
    b.wall(x + 0.268 * Math.sin(a), 19.45, z + 0.268 * Math.cos(a), 7.047, 4.459, a, plaque)
  }
  b.finish()
  near.finish(194)
}

// The rectangular upper slab occupies the former northern block; the
// cantilever above the road houses the hall, not a continuous office shaft.
const office: Point[] = [
  [21.45, 186.11],
  [92.26, 185.61],
  [99.19, 186.34],
  [101.03, 189.17],
  [101.03, 234.56],
  [98.26, 237.83],
  [21.45, 237.57],
]
// 11F Umeda South Hall auditorium volume strictly south of HANSHIN_11F_OUTLINE (z >= 276.8)
// and capped at y = 50.90 so it supports the south half of the 12F rooftop plaza without
// protruding through y = 51 or sealing the 11F east transfer foyer.
const hall: Point[] = [
  [122.4, 276.8],
  [157.8, 276.8],
  [165.4, 302.5],
  [160.2, 322.8],
  [122.4, 321.0],
]
export function hanshinTower(root: T.Group, scene: T.Scene) {
  plantedFacade(root, greeneryKit(scene))
  const b = new Batch(root)
  const lecture = glazedStrip(9248, 0x1e302f, true, 1, 14)
  const hallBottom = 44.8,
    hallTop = 50.9
  const hallH = hallTop - hallBottom
  const hallMid = (hallBottom + hallTop) / 2
  wallRuns(hall, (x, z, yaw, w) => {
    const d = Math.sin(yaw),
      v = Math.cos(yaw)
    b.wall(x, hallMid, z, w + 0.08, hallH - 0.14, yaw, lecture)
    b.block(x, hallTop - 0.34, z, w + 0.16, 0.56, 0.54, ivory, porcelain, yaw)
    for (let a = 0.322; a < w; a += 1.43) {
      const t = a - w / 2
      b.block(x + v * t, hallMid, z - d * t, 0.183, hallH - 0.06, 0.35, bronze, steel, yaw)
    }
  })
  roof(b, hall, hallTop, frame)
  const lobby = glazedStrip(444, 0x252826, true, 2, 13)
  const windows = glazedStrip(882, 0x23354b, false, 26, 28)
  const top = 184.564,
    base = 66.441,
    lobbyBottom = 50.96
  const lobbyH = base - lobbyBottom
  const lobbyMid = (lobbyBottom + base) / 2
  windows.color.multiplyScalar(0.86)
  wallRuns(office, (x, z, yaw, w) => {
    const n = Math.max(1, Math.round(w / 1.83))
    const parts = Math.ceil(w / 40)
    for (let i = 0; i < parts; i++) {
      const t = ((i + 0.5 - parts / 2) * w) / parts
      const [u, v] = localPoint(x, z, yaw, t, 0)
      b.wall(u, lobbyMid, v, w / parts + 0.112, lobbyH, yaw, lobby)
      b.wall(u, (top + base) / 2, v, w / parts + 0.1, top - base, yaw, windows)
    }
    for (let k = 0; k <= 26; k++) {
      const h = base + (k * (top - base)) / 26
      b.block(x, h, z, w + 0.142, 0.35, 0.272, 0x71939d, steel, yaw)
      b.block(x, h + 0.257, z, w + 0.142, 0.055, 0.348, 0xadaeab, steel, yaw)
    }
    for (let j = 0; j <= n; j++) {
      const u = (j / n - 0.5) * w
      const [a, c] = localPoint(x, z, yaw, u, 0.15)
      b.block(
        a,
        117.825,
        c,
        j % 4 ? 0.144 : 0.31,
        133.69,
        j % 4 ? 0.281 : 0.713,
        j % 4 ? 0x94a1a1 : 0xb6c2bd,
        steel,
        yaw,
      )
      if (j % 6 === 0) b.block(a, 185.96, c, 0.283, 2.98, 0.514, ivory, porcelain, yaw)
    }
    b.block(x, 186.02, z, w + 0.038, 3.02, 0.15, 0x5b7788, sheet, yaw)
    b.block(x, 187.64, z, w + 0.219, 0.171, 0.274, 0xe4f2ff, glow, yaw)
    b.block(x, 51.02, z, w + 0.16, 0.14, 0.36, frame, steel, yaw)
    b.block(x, 51.2, z, w + 0.13, 0.152, 0.321, warm, glow, yaw)
  })
  roof(b, office, 187.684, 0x414c58)
  b.block(59.8, 188.27, 212.8, 47.6, 1.26, 18.16, 0x7c8a94, steel)
  for (let i = 0; i < 11; i++) {
    const x = 27 + 6.43 * i
    b.block(x, 188.15, 194, 3.74, 0.892, 6.15, 0x838c91, steel)
    for (const z of [192.42, 195.58]) b.pipe(x, 188.591, z, x, 188.813, z, 2.52, frame, steel)
  }
  b.finish()
}
const sheet = new T.MeshStandardMaterial({ emissive: 0x142438, roughness: 0.24, metalness: 0.47 })
