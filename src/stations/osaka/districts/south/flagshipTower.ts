import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point } from '../../../../core/world.ts'
import { arcade } from '../east/eastLayout.ts'
import { glazedStrip, roof, wallRuns } from '../interiors/office.ts'
import { department } from './flagshipLayout.ts'
import { HANKYU_13F_ROOFTOP_DECK_WORLD } from './hankyuMidCore.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'

const pale = 0xe2ddcf,
  terracotta = 0x9b6852,
  bronze = 0x634334,
  brown = 0x513930
const fired = new T.MeshStandardMaterial({ emissive: 0x331e19, roughness: 0.74, side: T.FrontSide })
const tile = new T.MeshStandardMaterial({ emissive: 0x383731, roughness: 0.56, side: T.FrontSide })
const glazing = new T.MeshStandardMaterial({
  emissive: 0x1f282b,
  roughness: 0.31,
  metalness: 0.43,
  side: T.FrontSide,
})

const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(geo: G): G {
  ownedGeos.push(geo)
  return geo
}
onResetArt(() => {
  for (const geo of ownedGeos) geo.dispose()
  ownedGeos.length = 0
})

function ensureWinding(pts: T.Vector2[], wantCW: boolean): T.Vector2[] {
  return T.ShapeUtils.isClockWise(pts) === wantCW ? pts : [...pts].reverse()
}

// The two PLATEAU volumes meet above the concourse. Retain their upper
// plant and roof levels, but build the public base as one continuous skin.
const podium: Point[] = [
  [201, 32.83],
  [196, 59],
  [185, 114],
  [181.88, 126],
  [183, 136],
  [186.94, 156.41],
  [188.44, 160.4],
  [191.7, 163.34],
  [218.97, 174.47],
  [235.14, 181.11],
  [241, 182.18],
  [245.33, 181.1],
  [250.04, 178.4],
  [275, 148.96],
  [279.41, 142.23],
  [246.36, 122.54],
  [296.5, 37.1],
  [295.91, 32.75],
  [290.2, 30.7],
]
const office: Point[] = [
  [181.63, 127.52],
  [181.9, 125.82],
  [196.1, 101.56],
  [197.07, 101.44],
  [242.94, 127.52],
  [271.22, 145.27],
  [255.57, 170.41],
  [226.67, 177.98],
  [221.47, 175.77],
  [218.06, 173.72],
  [189.81, 156.65],
  [188.32, 154.98],
  [181.84, 129.24],
]

function lettering(jp: boolean) {
  const map = canvas(1536, 432, (c) => {
    if (jp) label(c, '阪　急', 768, 214, 336, '#fff6e3', 660, 'center', 1281)
    else {
      c.font = 'italic 296px Georgia, serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#ffebbe'
      c.fillText('Hankyu', 768, 214, 1482)
    }
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.33, color: new T.Color(1.71, 1.48, 1.25) })
}

export function flagshipTower(parent: T.Group) {
  const b = new Batch(parent),
    fine = new Batch(parent),
    rng = random(8181)
  const curtain = glazedStrip(4167, 0x182129, true, 9, 15)
  const inset = glazedStrip(1127, 0x223139, false, 3, 14)
  const title = lettering(false),
    crest = lettering(true)
  // Exterior podium overhang soffit ring (podium \ department): strictly outside 2F interior
  // (eliminating the duplicate 2F interior ceiling sandwich) and strictly FrontSide downward-facing.
  const deptWorld = department.map(([u, v]) => localPoint(arcade.x, arcade.z, arcade.yaw, u, v))
  const sootShape = new T.Shape(ensureWinding(podium.map(([x, z]) => new T.Vector2(x, z)), false))
  sootShape.holes.push(new T.Path(ensureWinding(deptWorld.map(([x, z]) => new T.Vector2(x, z)), true)))
  const soot = trackGeo(new T.ShapeGeometry(sootShape))
  b.block(0, 11.457, 0, 1, 1, 1, 0xf2ebe0, archPlasterMat(), 0, Math.PI / 2, 0, soot)
  wallRuns(podium, (x, z, yaw, w, i) => {
    const at = (u: number, v: number) => localPoint(x, z, yaw, u, v)
    const part = (
      u: number,
      y: number,
      v: number,
      W: number,
      H: number,
      D: number,
      color: number,
      m: T.Material = solid,
      bb = b,
    ) => {
      const [a, c] = at(u, v)
      bb.block(a, y, c, W, H, D, color, m, yaw)
    }
    const count = Math.ceil(w / 2.21),
      pitch = w / count,
      n = Math.ceil(w / 34)
    part(0, 31.14, -0.843, w + 0.18, 39.58, 1.27, 0x513d37, fired)
    part(0, 56.1, -0.699, w + 0.63, 16.28, 1.08, 0x69767a, glazing)
    const curved = i > 1 && i < 15
    for (let j = 0; j < n; j++) {
      const u = w * ((j + 0.5) / n - 0.5)
      const [X, Z] = at(u, -0.141)
      b.wall(X, 30.65, Z, w / n + 0.03, 38.26, yaw, curtain)
      b.wall(X, 56.75, Z, w / n + 0.16, 14.95, yaw, inset)
    }
    for (let k = 0; k <= 9; k++) {
      const y = 11.86 + k * 4.32
      part(0, y, 0.032, w + 0.21, k === 0 ? 1.9 : curved ? 2.78 : 2.11, 0.606, terracotta, fired)
      part(0, y - 0.996, 0.41, w + 0.15, 0.187, 0.762, brown, steel)
      part(0, y - 1.1, 0.45, w + 0.16, 0.076, 0.849, 0x916d4c, fired)
      if (k % 3 === 0 || curved) part(0, y - 1.12, 0.697, w + 0.04, 0.051, 0.26, 0xe89f59, glow)
      for (const d of [-1, 1]) part(0, y + d * 0.53, 0.35, w, 0.052, 0.124, 0x6a3f2e, steel, fine)
    }
    for (const y of [50.31, 54.96, 59.32, 64.05]) {
      part(0, y, 0, w + 0.329, 0.55, 0.787, pale, tile)
      part(0, y - 0.347, 0.321, w + 0.23, 0.095, 0.344, 0xffeace, glow)
    }
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5 - count / 2) * pitch
      part(u, 56.67, 0.093, 0.093, 14.83, 0.318, 0x9ba3a6, steel)
      if (!curved) {
        part(u, 31.11, 0.27, 0.296, 39.1, 0.726, bronze, fired)
        part(u + 0.121, 31.11, 0.56, 0.054, 39.1, 0.189, 0xc28d68, steel, fine)
        for (let m = 0; m < 4; m++)
          part(u + pitch * (m / 4 - 0.5), 30.93, 0.449, 0.085, 37.56, 0.267, 0x976b57, fired, fine)
      } else {
        part(u, 31.09, 0.191, 0.231, 39.432, 0.456, bronze, fired)
        if (j % 3 === 1) {
          for (let k = 1; k <= 8; k++)
            part(
              u,
              9.72 + k * 4.32,
              0.442,
              0.782,
              0.896,
              0.143,
              rng() > 0.47 ? 0xe5a876 : 0x43362c,
              rng() > 0.7 ? glow : steel,
              fine,
            )
        }
      }
      if (j % 9 === 0) {
        part(u - 0.63, 30.64, 0.685, 1.761, 39.178, 1.017, terracotta, fired)
        part(u - 1.21, 30.74, 1.18, 0.135, 38.121, 0.413, bronze, steel)
      }
    }
    part(0, 10.697, 0.18, w + 0.57, 0.682, 1.59, pale, tile)
    part(0, 10.19, 0.665, w + 0.43, 0.186, 1.124, bronze, steel)
    part(0, 10.113, 1.171, w + 0.45, 0.064, 0.229, warm, glow)
    if (i === 1 || i === 18 || i === 8 || i === 13) {
      const [U, V] = at(0, 1.291)
      b.wall(U, 44.48, V, i === 1 ? 12.21 : 10.27, 3.15, yaw, crest)
      b.wall(U, 13.32, V, 10.39, 2.373, yaw, title)
    }
  })
  const podiumRoofShape = new T.Shape(ensureWinding(podium.map(([x, z]) => new T.Vector2(x, -z)), false))
  podiumRoofShape.holes.push(
    new T.Path(ensureWinding(HANKYU_13F_ROOFTOP_DECK_WORLD.map(([x, z]) => new T.Vector2(x, -z)), true)),
  )
  const podiumRoofGeo = trackGeo(new T.ShapeGeometry(podiumRoofShape))
  b.block(0, 64.22, 0, 1, 1, 1, 0xb8b0aa, jrPbr().flamedGranite, 0, -Math.PI / 2, 0, podiumRoofGeo)
  // The tall, cool white tower has closely spaced upright surrounds,
  // deliberately distinct from the deep horizontal department-store bands.
  const high = glazedStrip(8716, 0x18232d, false, 25, 20)
  high.color.multiplyScalar(0.68)
  wallRuns(office, (x, z, a, w) => {
    const n = Math.ceil(w / 35),
      bays = Math.max(1, Math.round(w / 2.27))
    for (let i = 0; i < n; i++) {
      const [X, Z] = localPoint(x, z, a, w * ((i + 0.5) / n - 0.5), 0)
      b.wall(X, 124.33, Z, w / n + 0.019, 118.62, a, high)
    }
    b.block(x, 65.61, z, w + 0.327, 2.78, 0.931, 0xb5baba, tile, a)
    for (let j = 0; j <= bays; j++) {
      const u = (j / bays - 0.5) * w
      const [X, Z] = localPoint(x, z, a, u, 0.186)
      b.block(X, 125.52, Z, j === 0 || j === bays ? 0.734 : 0.429, 115.729, 0.592, pale, tile, a)
    }
    for (let j = 0; j < 26; j++) {
      const y = 69.69 + j * 4.442
      b.block(x, y, z, w + 0.115, 1.4, 0.369, 0xd0ceca, tile, a)
    }
    b.block(x, 181.255, z, w + 0.194, 4.294, 0.777, pale, tile, a)
    b.block(x, 183.372, z, w + 0.217, 0.147, 0.919, 0xffedd7, glow, a)
    b.block(x, 68.775, z, w + 0.137, 0.194, 0.744, 0x515354, steel, a)
  })
  roof(b, office, 183.496, 0x929391)
  b.finish()
  fine.finish(194)
}
