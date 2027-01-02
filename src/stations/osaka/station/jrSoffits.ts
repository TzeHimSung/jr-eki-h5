import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, glow, moduleCanvas, steel, warm } from '../../../core/art.ts'
import { coveWash, umekitaLight, westGateRings } from './jrOptics.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { addPlenumBulkhead, archPlasterMat } from './plenumKit.ts'
import { atriumWell } from './skyCorridorLayout.ts'
import { contains, inRing, localPoint, onRamp, rampPoint, runAtRise, type Area, type Pos, type Ramp } from '../../../core/world.ts'
import { surfaceAt, surfaces } from '../world.ts'
import { carillonPlaza } from '../districts/north/carillonLayout.ts'
import { terminalSouthZ } from '../city/forecourtLayout.ts'
import { tabidachi } from './tabidachiLayout.ts'
import eastLid from '../generated/midoCeiling.json' with { type: 'json' }
import { bankOf } from './midoLandingLayout.ts'
import { deliStair } from './eastCourtLayout.ts'
import { COURT_BOUNDS, SERVICE_BOUNDS, type RectBounds } from './centralServiceLayout.ts'
import { paletteBounds } from './laPaletteLayout.ts'
import { pharmacyBounds } from './courtPharmacyLayout.ts'
import { southRetail } from './southCourtLayout.ts'
import { midoCorner } from './jrGateLayout.ts'
import { eastDiningBounds } from './eastDiningLayout.ts'
import { gardenLink } from '../districts/umekita/ggoLayout.ts'
import { areas, ramps, umekita } from '../layout.ts'
import { centralHall, crossing, mezzanineBanks, sakuraFlights, shiotsuruBay, stairOpening } from './jrMezzanine.ts'
import { centralBanks } from './platformAccess.ts'
import { umekitaPlatformLifts } from '../lifts/westLiftLayout.ts'
import { transferLifts } from './westTransferLayout.ts'
import { greenPlaceLift } from '../lifts/umekitaNorthLiftLayout.ts'

function distToSeg(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax,
    vz = bz - az
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1)))
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t))
}

const panel = new T.CylinderGeometry(1, 1, 0.069, 36, 1, false, 0, (Math.PI * 2) / 3 - 0.012)
panel.name = 'Umekita acoustic leaf'
const backing = new T.CylinderGeometry(1, 1, 0.052, 64)
const rim = new T.RingGeometry(1.04, 1.24, 64)
for (let i = 0; i < rim.attributes.uv.count; i++) {
  const { innerRadius, outerRadius } = rim.parameters
  const p = rim.attributes.position
  const radius = Math.hypot(p.getX(i), p.getY(i))
  rim.attributes.uv.setXY(i, 0.5, 0.5 + 0.5 * (radius - innerRadius) / (outerRadius - innerRadius))
}
const cove = new T.CylinderGeometry(0.5, 0.5, 0.99, 16)
const { architecturalWood, paintedSteel, perforatedMetal } = jrPbr()

export function lightIslands(scene: T.Scene) {
  const g = new T.Group(),
    b = new Batch(g)
  g.name = 'Umekita light islands'
  g.position.set(umekita.x, 0, umekita.z)
  g.rotation.y = umekita.yaw
  scene.add(g)
  const exits = ramps.filter((r) => r.from.y === -6 || r.to.y === -6)
  // Maintain clean slots for the gate beam, departure boards, all B1 ramps (94-97,
  // ground escalator, West Transfer umekitaBank portal u∈[-26.1,-14.3], v∈[28.8,40.0]),
  // lifts AD/AE/AC/GreenPlace, JR WEST LABO transition ceiling, and sensor restrooms.
  // Each acoustic disc has three independently separated 120° leaves; the indirect
  // light halo is set back between them and the satin metallic coffer grid.
  const coreDiscs: readonly [number, number, number][] = [
    [-8, 0, 2.334],
    [-8.26, -5.01, 2.044],
    [-6.09, 4.186, 1.967],
    [-10.283, 5.027, 2.041],
    [-13.74, 1.076, 2.649],
    [-13.498, -4.56, 2.16],
    [-15.86, 6.55, 2.27],
    [-19.31, -0.293, 2.481],
    [-18.11, -5.185, 1.95],
    [-21.46, 4.793, 2.561],
    [-2.49, -3.56, 1.957],
    [-2.411, 1.225, 1.983],
    [2.686, 3.438, 2.249],
    [2.199, -1.631, 1.845],
    [3.171, -6.2, 2.373],
    [6, 0, 1.967],
    [6.925, -3.502, 1.316],
    [7.632, 4.866, 2.44],
    [10.066, -0.919, 1.807],
    [11.171, -5.486, 2.152],
    [11.936, 3.535, 1.759],
    [14.815, 0.035, 2.141],
    [16.305, -4.715, 1.995],
  ]

  // Extend the staggered 3-segment circular acoustic light-island field across
  // the full 6,656 m² paid (u∈[-68,0]) + unpaid (u∈[0,36]) Umekita B1 concourse.
  const liftCentersUV = [...umekitaPlatformLifts, transferLifts[1], greenPlaceLift].map((lift) =>
    localPoint(0, 0, -umekita.yaw, lift.x - umekita.x, lift.z - umekita.z),
  )
  const discs: [number, number, number][] = coreDiscs.map(([u, v, r]) => [u, v, r])
  const uBands = [-54, -47, -40, -33, -26.5, -20, -13.5, -7, 6.5, 13.5, 20.5, 27.5, 32.5]
  const vBands = [-19.5, -13.5, -7.5, -1.5, 4.5, 10.5, 16.5, 22.5, 28.5, 34.5]
  for (let ui = 0; ui < uBands.length; ui++) {
    for (let vi = 0; vi < vBands.length; vi++) {
      const jitterU = (((ui * 7 + vi * 13) % 5) - 2) * 0.62
      const jitterV = (((ui * 11 + vi * 5) % 5) - 2) * 0.58 + (ui % 2 ? 1.45 : -1.1)
      const u = uBands[ui] + jitterU
      const v = vBands[vi] + jitterV
      const r = 1.62 + ((ui * 3 + vi * 5) % 4) * 0.24
      // Keep strictly inside B1 concourse walls with perimeter margin
      if (u < -64.5 || u > 33.2 || v < -21.2 || v > 37.2) continue
      // Keep clean slot along the Umekita Gate beam, partitions & departure boards
      if (u > -6.8 && u < 2.6 && Math.abs(v) < 15.2) continue
      if (Math.abs(u) < 2.2) continue
      // Keep clean cutout around JR WEST LABO oak/black ceiling transition zone
      if (u < -56.5 && v > -7.2 && v < 11.8) continue
      // Keep strictly clear of p4-west-transfer's B1 umekitaBank portal (u∈[-26.1,-14.3], v∈[28.8,40.0])
      if (u > -28.4 && u < -12.2 && v > 26.2) continue
      // Keep clear of sensor restrooms / variable digital signage fascia on north wall
      if (u > -57.5 && u < -39.5 && v < -19.5) continue
      // Keep clear of central spine variable digital gantry at u=-14, v∈[-1.5,+7.5]
      if (Math.abs(u + 14.0) < r + 0.85 && v > -2.2 && v < 8.2) continue
      // Keep clear of all 4 B1 lift shafts
      if (liftCentersUV.some(([lu, lv]) => Math.hypot(u - lu, v - lv) < r + 2.55)) continue
      // Avoid overlapping existing core discs or neighboring generated discs
      if (discs.some(([du, dv, dr]) => Math.hypot(u - du, v - dv) < r + dr + 0.34)) continue
      discs.push([u, v, r])
    }
  }

  for (const [i, [u, v, r]] of discs.entries()) {
    const [x, z] = localPoint(umekita.x, umekita.z, umekita.yaw, u, v)
    if (exits.some((f) => onRamp(f, x, z, r * 1.15 + 0.6))) continue
    // Keep strictly clear of Grand Green B1 brown wooden beam & warm light-bar corridor (gardenLink)
    let hitsGardenLink = false
    for (let k = 1; k < gardenLink.length - 1; k++) {
      const [ax, az] = gardenLink[k - 1]
      const [bx, bz] = gardenLink[k]
      if (distToSeg(x, z, ax, az, bx, bz) < r + 5.05) {
        hitsGardenLink = true
        break
      }
    }
    if (hitsGardenLink) continue
    const drop = (i % 3) * 0.074
    const h = -1.99 - drop
    b.block(u, -1.79, v, r, r, 1, 0xffffff, coveWash, 0, Math.PI / 2, 0, rim)
    b.block(u, -1.841, v, r * 1.072, 1, r * 1.072, 0xffffff, umekitaLight, 0, 0, 0, backing)
    b.block(u, h + 0.041, v, r * 1.004, 0.658, r * 1.004, 0x696662, paintedSteel, 0, 0, 0, backing)
    for (let j = 0; j < 3; j++) {
      const a = (j * 2 * Math.PI) / 3 + i * 0.422
      b.block(u, h, v, r, 1, r, j === 1 ? 0xe8e7de : 0xf1f0e7, perforatedMetal, a, 0, 0, panel)
      const X = u + Math.sin(a + 1) * r * 0.877,
        Z = v + Math.cos(a + 1) * r * 0.877
      b.block(X, (h - 1.689) * 0.5, Z, 0.019, -1.689 - h, 0.019, 0x666d71, steel)
    }
  }
  b.finish(61)
  return (p: Pos) => {
    g.visible = p.y < 0 && p.y >= -12 && Math.hypot(p.x - umekita.x, p.z - umekita.z) < 126
  }
}

function sheet(ribs: number, warm: boolean, instanced = true) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = warm ? '#fffcf2' : '#f1f1ee'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < ribs; i++) {
      c.fillStyle = ribs > 10 ? '#8c9195' : '#74777a'
      c.fillRect((i * 512) / ribs, 0, ribs > 10 ? 1.38 : 1.11, 512)
      c.fillStyle = '#ffffff'
      c.fillRect((i * 512) / ribs + 1.53, 0, 2, 512)
    }
    if (ribs <= 10)
      for (let y = 0; y < 512; y += 128) {
        c.fillStyle = '#8b8984'
        c.fillRect(0, y, 512, 1.2)
      }
  })
  const normalMap = canvas(512, 512, (c) => {
    c.fillStyle = '#8080ff'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < ribs; i++) {
      const px = (i * 512) / ribs
      c.fillStyle = '#5c80f6'
      c.fillRect(px, 0, ribs > 10 ? 1.6 : 1.5, 512)
      c.fillStyle = '#a480f6'
      c.fillRect(px + 1.6, 0, 2, 512)
    }
    if (ribs <= 10)
      for (let y = 0; y < 512; y += 128) {
        c.fillStyle = '#805cf6'
        c.fillRect(0, y, 512, 1.5)
        c.fillStyle = '#80a4f6'
        c.fillRect(0, y + 1.5, 512, 1.5)
      }
  })
  const arm = canvas(512, 512, (c) => {
    c.fillStyle = ribs > 10 ? '#f49cff' : '#f4c0ff'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#b4e4ff'
    for (let i = 0; i < ribs; i++) {
      c.fillRect((i * 512) / ribs, 0, ribs > 10 ? 1.8 : 1.6, 512)
    }
    if (ribs <= 10)
      for (let y = 0; y < 512; y += 128) c.fillRect(0, y, 512, 1.8)
  })
  normalMap.colorSpace = T.NoColorSpace
  arm.colorSpace = T.NoColorSpace
  for (const t of [map, normalMap, arm]) t.wrapS = t.wrapT = T.RepeatWrapping
  const mat = new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    roughness: ribs > 10 ? 0.3 : 0.54,
    metalness: warm ? 0.14 : 0.37,
  })
  return instanced ? applyInstancedWorldUv(mat, ribs > 10 ? 1.8 : 2.4) : mat
}
function subtractRect(box: RectBounds, cut: RectBounds): RectBounds[] {
  if (box.x1 <= cut.x0 + 0.01 || box.x0 >= cut.x1 - 0.01 || box.z1 <= cut.z0 + 0.01 || box.z0 >= cut.z1 - 0.01) {
    return [box]
  }
  const out: RectBounds[] = []
  if (box.x0 < cut.x0 - 0.01) out.push({ x0: box.x0, x1: cut.x0, z0: box.z0, z1: box.z1 })
  if (box.x1 > cut.x1 + 0.01) out.push({ x0: cut.x1, x1: box.x1, z0: box.z0, z1: box.z1 })
  const midX0 = Math.max(box.x0, cut.x0)
  const midX1 = Math.min(box.x1, cut.x1)
  if (midX1 - midX0 > 0.02) {
    if (box.z0 < cut.z0 - 0.01) out.push({ x0: midX0, x1: midX1, z0: box.z0, z1: cut.z0 })
    if (box.z1 > cut.z1 + 0.01) out.push({ x0: midX0, x1: midX1, z0: cut.z1, z1: box.z1 })
  }
  return out
}

function clipOutsideHoles(box: RectBounds, holes: readonly RectBounds[]): RectBounds[] {
  let parts: RectBounds[] = [box]
  for (const h of holes) {
    parts = parts.flatMap((p) => subtractRect(p, h))
  }
  return parts
}

// The diffuser has an opaque illuminated backing, unlike a free-standing pane.
const frostedLight = jrPbr().frostedGlassPbr.clone()
frostedLight.setValues({
  name: 'JR frosted light trough', transparent: false, opacity: 1, depthWrite: true,
  // Limit reflected diffuse light on the opal face; the centre is ~1.42/1.33/1.18 linear.
  color: 0x787878, emissive: 0xfff8eb, emissiveIntensity: 1.42, toneMapped: false,
  emissiveMap: moduleCanvas(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0)
    g.addColorStop(0, '#ffe8b4')
    g.addColorStop(0.5, '#ffffff')
    g.addColorStop(1, '#ffe5a8')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#d3b888'
    for (let y = 0; y < 256; y += 64) c.fillRect(0, y, 256, 3)
    c.fillRect(0, 0, 4, 256)
    c.fillRect(252, 0, 4, 256)
  }),
})

function umekitaGridMaterial(tone: 'satin' | 'oak' | 'matteBlack') {
  const map = canvas(512, 512, (c) => {
    if (tone === 'oak') {
      c.fillStyle = '#c8af8c'
      c.fillRect(0, 0, 512, 512)
      for (let y = 0; y < 512; y += 8) {
        c.fillStyle = y % 16 === 0 ? '#b79c7648' : '#dfc9a838'
        c.fillRect(0, y, 512, 4)
      }
      c.fillStyle = '#25262a'
      for (let p = 0; p < 512; p += 128) {
        c.fillRect(p, 0, 4, 512)
        c.fillRect(0, p, 512, 4)
      }
      return
    }
    if (tone === 'matteBlack') {
      c.fillStyle = '#1b1f25'
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#0e1116'
      for (let p = 0; p < 512; p += 128) {
        c.fillRect(p, 0, 4, 512)
        c.fillRect(0, p, 512, 4)
      }
      return
    }
    // Satin silver-gray architectural metallic panel grid matching Umekita B1 ceiling
    const grad = c.createLinearGradient(0, 0, 512, 512)
    grad.addColorStop(0, '#9ea4aa')
    grad.addColorStop(0.5, '#b1b6bc')
    grad.addColorStop(1, '#92989f')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#383d44'
    for (let p = 0; p < 512; p += 128) {
      c.fillRect(p, 0, 3, 512)
      c.fillRect(0, p, 512, 3)
    }
    c.fillStyle = '#ffffff26'
    for (let p = 0; p < 512; p += 128) {
      c.fillRect(p + 3, 0, 2, 512)
      c.fillRect(0, p + 3, 512, 2)
    }
  })
  const normalMap = canvas(512, 512, (c) => {
    c.fillStyle = '#8080ff'
    c.fillRect(0, 0, 512, 512)
    if (tone === 'oak') {
      for (let y = 0; y < 512; y += 8) {
        c.fillStyle = y % 16 === 0 ? '#8076fc' : '#808afc'
        c.fillRect(0, y, 512, 3)
      }
    }
    for (let p = 0; p < 512; p += 128) {
      c.fillStyle = '#5680f4'
      c.fillRect(p, 0, 3, 512)
      c.fillStyle = '#aa80f4'
      c.fillRect(p + 3, 0, 2, 512)
      c.fillStyle = '#8056f4'
      c.fillRect(0, p, 512, 3)
      c.fillStyle = '#80aaf4'
      c.fillRect(0, p + 3, 512, 2)
    }
  })
  const arm = canvas(512, 512, (c) => {
    c.fillStyle = tone === 'satin' ? '#f4a2ff' : tone === 'oak' ? '#f2ccff' : '#eae0ff'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#a8e8ff'
    for (let p = 0; p < 512; p += 128) {
      c.fillRect(p, 0, 4, 512)
      c.fillRect(0, p, 512, 4)
    }
  })
  normalMap.colorSpace = T.NoColorSpace
  arm.colorSpace = T.NoColorSpace
  for (const t of [map, normalMap, arm]) t.wrapS = t.wrapT = T.RepeatWrapping
  const mat = new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    roughness: tone === 'satin' ? 0.34 : tone === 'oak' ? 0.62 : 0.78,
    metalness: tone === 'satin' ? 0.46 : tone === 'oak' ? 0.04 : 0.12,
  })
  return applyInstancedWorldUv(mat, 2.4)
}

function downlight(b: Batch, x: number, y: number, z: number, diameter: number, cool = false) {
  b.block(x, y - 0.072, z, diameter + 0.058, 0.036, diameter + 0.058, 0x595b5c, steel, 0, 0, 0, cove)
  b.block(x, y - 0.094, z, diameter, 0.02, diameter, cool ? 0xffffff : 0xfff6e4, cool ? umekitaLight : glow, 0, 0, 0, cove)
}

function arcadeBay(b: Batch, x: number, y: number, z: number, w: number, d: number,
  finish: T.Material, edge: number, exterior: boolean) {
  b.block(x, y, z, w - 0.022, 0.11, d - 0.024, exterior ? 0xe4e6e3 : 0xf2ece0, finish)
  const frame = exterior ? 0x41464a : 0x54483e
  b.block(x, y - 0.054, z - d / 2 + 0.04, w - 0.016, 0.064, 0.102, frame, paintedSteel)
  if (exterior) {
    // Carriers tie into the 2F slab or the lower bus canopy.
    b.block(x - w / 2 + 0.008, y + 0.052, z, 0.046, 0.25, d - 0.15, frame, paintedSteel)
  }
  if (edge) {
    const lip = z + edge * (d / 2 - 0.32)
    b.block(x, y - 0.08, lip, w - 0.024, 0.076, 0.23, frame, paintedSteel)
    b.block(x, y - 0.127, lip, w - 0.07, 0.028, 0.114, 0xffefd2, glow)
  }
}

// This sidewalk is not a JR hall. The bridge underside is at 5.84 m,
// stepping down at the last two terminal bays (forecourt.ts: highway).
function carillonSoffit(scene: T.Scene, porcelain: T.Material, alloy: T.Material) {
  const soffit = new T.Group()
  soffit.name = 'Carillon 1F soffit'
  scene.add(soffit)
  const b = new Batch(soffit)
  const deck = carillonPlaza.y
  const row = (start: number, limit: number, z0: number, z1: number, y: number, edge: number) => {
    const z = (z0 + z1) / 2
    let end = limit
    // Stop the last panel inside the chamfer rather than beyond the deck.
    while (end > start && ![z0, z, z1].every(v => surfaceAt(end, deck, v))) end -= 0.1
    if (end <= start) return
    const count = Math.ceil((end - start) / 2.8), w = (end - start) / count
    for (let i = 0; i < count; i++) {
      const x = start + (i + 0.5) * w
      arcadeBay(b, x, y, z, w, z1 - z0, edge ? alloy : porcelain, edge, true)
      downlight(b, x, y, z, 0.202)
    }
  }
  row(108, 120, -86, terminalSouthZ, 5.45, -1)
  row(120, 148, -86, terminalSouthZ, deck - 0.32, -1)
  row(108, 148, terminalSouthZ, -79.3, deck - 0.32, 0)
  row(108, 148, -79.3, -76, deck - 0.32, 1)

  // Seal the 5 open 1F ceiling height-step plenums (strictly ABOVE y = 4.05..4.19
  // so every walkway, ramp, doorway, and camera sightline stays 100% clear):
  // 1) North Hall <-> Bus Terminal / Carillon (z = -76.04)
  // 2) Yotsubashi-suji West/East roadway edges (x = -169.08 / -146.02, above fascia 4.14)
  // 3) Sakurabashi South canopy & South Gate step (x = -140.06, z = 62.06)
  // 4) West Colonnade West edge (x = -232.05, above colonnade fascia 4.05)
  const plaster = archPlasterMat()
  let carillonEnd = 148
  while (carillonEnd > 109.7 && ![-79.3, -77.65, -76].every((v) => surfaceAt(carillonEnd, deck, v))) {
    carillonEnd -= 0.1
  }
  const seal = (x0: number, z0: number, x1: number, z1: number, yLo: number, yHi: number, color = 0xe5e1d8) =>
    addPlenumBulkhead(b, { x0, z0, x1, z1, yLo, yHi, thickness: 0.1, color, trimColor: 0x45494d, material: plaster })

  // North Hall (y=4.05) -> 2F Bus Terminal / Footbridge (5.84) & Carillon (5.68)
  seal(-181.27, -76.04, -169.0, -76.04, 4.06, 5.84)
  seal(-146.1, -76.04, -140.5, -76.04, 4.06, 5.84)
  seal(-135.2, -76.04, atriumWell.x0, -76.04, 4.06, 5.84)
  seal(atriumWell.x1, -76.04, 13.8, -76.04, 4.06, 5.84)
  if (carillonEnd > 109.9) seal(109.7, -76.04, carillonEnd, -76.04, 4.06, deck - 0.32)

  // Yotsubashi-suji roadway opening edges (flush above 3.80..4.14 steel fascia)
  seal(-169.08, -76, -169.08, -60, 4.145, 5.84, 0xd8d6cf)
  seal(-146.02, -76, -146.02, -60, 4.145, 5.84, 0xd8d6cf)

  // Sakurabashi South canopy west viaduct edge (x=-140.06, z∈[46,49.9]) & South Gate step (z=62.06)
  seal(-140.06, 46, -140.06, 49.9, 4.195, 5.68, 0xd8dad6)
  seal(-63.0, 62.06, -17.5, 62.06, 4.06, 5.84)
  seal(-17.5, 62.06, 5.8, 62.06, 5.27, 5.84)
  seal(6.0, 62.06, 55.0, 62.06, 4.06, 5.84)

  // West Colonnade west edge (x=-232.08, above 3.89..4.05 colonnade fascia, clear of -232.00 viaduct face)
  seal(-232.08, -60, -232.08, -51.96, 4.06, 5.84, 0xd8d6cf)
  seal(-232.08, -48.5, -232.08, 42.5, 4.06, 5.68, 0xd8d6cf)

  b.finish(88)
}

export function jrPanels(scene: T.Scene) {
  const ribbed = sheet(31, false),
    ribbedWhite = sheet(36, true),
    porcelain = sheet(4, true),
    alloy = sheet(2, false),
    umekitaSatin = umekitaGridMaterial('satin'),
    umekitaOak = umekitaGridMaterial('oak'),
    umekitaBlack = umekitaGridMaterial('matteBlack')
  const mahogany = 0x79646b
  carillonSoffit(scene, porcelain, alloy)
  const centralHoles: readonly RectBounds[] = [SERVICE_BOUNDS, COURT_BOUNDS, paletteBounds, pharmacyBounds, ...southRetail]
  // Shallow curved light rib centered at local origin, spanning north-south along Z
  // (rotated 90 deg around Y from the old E-W orientation) with subtle E-W arch bow.
  const arc = new T.RingGeometry(4.076, 4.182, 32, 1, -0.312, 0.624)
  arc.translate(-4.03, 0, 0)
  arc.rotateX(Math.PI / 2)
  const tube = new T.MeshBasicMaterial({ color: new T.Color(2.22, 2.13, 1.97), side: T.DoubleSide })
  return (
    b: Batch,
    a: Area,
    x: number,
    z: number,
    u: number,
    v: number,
    i: number,
    j: number,
    w: number,
    d: number,
    y: number,
  ) => {
    const below =
      a.y === -6 &&
      a.ring &&
      Math.abs(u - umekita.x) < 88 &&
      Math.abs(v - umekita.z) < 85 &&
      (a.style === 'paid' || a.style === 'underground')
    if (a.y === 3 && a.x0 === crossing.x0 && a.z0 === crossing.z0) {
      b.block(x, y, z, w - 0.008, 0.11, d - 0.008, 0xdddeda, porcelain)
      const rail = z + (j === 0 ? 0.876 : -0.876)
      b.block(x, y - 0.092, rail, w, 0.074, 0.247, 0x656765, paintedSteel)
      b.block(x, y - 0.132, rail, w - 0.052, 0.022, 0.157, 0xfff9e9, glow)
      if (i % 3 === 1) {
        b.block(x, y - 0.077, z, 0.672, 0.05, 0.281, 0x585954, perforatedMetal)
        for (let slot = -2; slot <= 2; slot++)
          b.block(x, y - 0.106, z + slot * 0.05, 0.614, 0.013, 0.024, 0xbbbbb8, paintedSteel)
      }
      return true
    }
    if (a.y === 3 && a.x0 === shiotsuruBay.x0 && a.z0 === shiotsuruBay.z0) {
      b.block(x, y, z, Math.max(0.02, w - 0.008), 0.11, Math.max(0.02, d - 0.008), 0xf0ece4, ribbedWhite)
      if (w > 0.3) b.block(x, y - 0.062, z - d * 0.5 + 0.024, w - 0.01, 0.026, 0.044, 0xbec2c4, steel)
      if (w > 0.8 && d > 0.8) downlight(b, x, y, z, 0.17)
      return true
    }
    // B1 underground transfer passages (Midosuji Exit 8, Sakurabashi West, Y11 & connecting B1 halls):
    // clean white aluminum slatted architectural ceilings with slim recessed linear LEDs & spots.
    if (a.y === -6 && !below && a.style === 'underground') {
      b.block(x, y, z, Math.max(0.02, w - 0.01), 0.11, Math.max(0.02, d - 0.01), 0xefede7, ribbedWhite)
      if (w >= 0.4) {
        b.block(x, y - 0.062, z - d * 0.5 + 0.024, Math.max(0.02, w - 0.01), 0.024, 0.042, 0xc2c5c7, steel)
      }
      if (i % 2 === 0 && w >= 0.7 && d >= 0.7) {
        b.block(x, y - 0.068, z, 0.22, 0.036, Math.max(0.18, d - 0.24), 0x4b5056, paintedSteel)
        b.block(x, y - 0.09, z, 0.13, 0.018, Math.max(0.12, d - 0.36), 0xfff5e2, glow)
      } else if (w >= 1.1 && d >= 1.1 && (i + j) % 2 === 0) {
        downlight(b, x, y, z, 0.175)
      }
      if ((3 * i + j) % 7 === 0 && w >= 1.4 && d >= 2.2) {
        const X = x + w * 0.24,
          Z = z - 0.72
        b.block(X, y - 0.064, Z, 0.42, 0.022, 0.4, 0xc4c6c4, perforatedMetal)
      }
      return true
    }
    // Only the shop footprints have their own lids. Keep the short
    // public return to the South Gate covered by the hall's soffit.
    if (a.y === 0 && a.x0 === midoCorner.x0 && a.z0 === midoCorner.z0 && !a.paid) {
      const tile = { x0:u-w/2, x1:u+w/2, z0:v-d/2, z1:v+d/2 }
      for (const part of subtractRect(tile, eastDiningBounds)) {
        const X=x-u+(part.x0+part.x1)/2, Z=z-v+(part.z0+part.z1)/2
        const width=part.x1-part.x0, depth=part.z1-part.z0
        b.block(X,y,Z,width,0.11,depth,0xf1ede4,ribbedWhite)
        if (width>1 && depth>1) spot(X,Z,0.177)
      }
      return true
    }
    if (a.y === 0 && v >= 46 && v <= 62) {
      if (u >= -232 && u <= -180 && v <= 51) {
        // The hall stops at 50.7; the door head is on the 51 m line.
        const returnDepth = v + d / 2 >= a.z1 - 0.001 ? Math.max(0, 51 - a.z1) : 0
        arcadeBay(b, x, y, z + returnDepth / 2, w, d + returnDepth, j % 2 ? ribbedWhite : porcelain, 0, false)
        downlight(b, x, y, z, 0.18)
        return true
      }
      // Outside the last girder the roadway has no suspended ceiling.
      if (u >= -180 && u <= -140) return true
      if (u > -140 && u - w / 2 < -140) {
        const cut = -140 - (u - w / 2)
        x += cut / 2
        u += cut / 2
        w -= cut
      }
      // Keep the 2 m exterior canopy overhang west of the x = -138.0 Sakurabashi West portal
      // clad in dark industrial soffit (never fallback fluorescent trays or indoor light arches).
      if (u - w / 2 < -138 && u + w / 2 > -140) {
        const extU0 = Math.max(-140, u - w / 2)
        const extU1 = Math.min(-138, u + w / 2)
        const extW = extU1 - extU0
        if (extW > 0.04) {
          const extX = x - u + (extU0 + extU1) / 2
          b.block(extX, y, z, extW - 0.011, 0.113, d - 0.01, 0x4a5056, ribbed)
        }
        if (u + w / 2 <= -138 + 0.001) return true
        const trim = -138 - (u - w / 2)
        x += trim / 2
        u += trim / 2
        w -= trim
      }
      if (u >= -81 && u <= 9.25) {
        const edge = v - d / 2 <= 46 ? -1 : v + d / 2 >= 62 ? 1 : 0
        arcadeBay(b, x, y, z, w, d, j % 2 ? ribbedWhite : porcelain, edge, false)
        const relief = Math.abs(u - tabidachi.x) < tabidachi.frame.u + 0.4 && Math.abs(v - tabidachi.z - 2) < 2.2
        if (!relief) spot(x, z, 0.18)
        return true
      }
    }
    // A continuous ceiling spans the LUCUA East retail aisle and both recessed banks.
    if (a.y === 0 && u > 16.6 && u < 109.7 && v < -60 && v >= -76) return true
    // Close the omitted 1F North Hall architectural soffit (west: LUCUA 1100 <-> INOGATE/West Gate,
    // east: Midosuji North transit hall). Atrium void (|u+3.75|<21) is already skipped in halls.ts.
    const northHall =
      !below &&
      a.y === 0 &&
      v < -60 &&
      v >= -76 &&
      ((u >= -181.27 && u <= 16.6) || (u >= 109.7 && u <= 148))
    if (!below && !northHall && (a.y !== 0 || u < -232 || u > 156 || v < -60 || v > 62)) return false
    const west = !below && u < -172 && v < 46
    const mido = !below && a.y === 0 && u >= 108 && u <= 156 && v >= -60 && v <= 46
    const midoPaid = !below && a.y === 0 && u >= 53 && u <= 89 && v >= -60 && v <= 37
    const central = !below && u > -17 && u < 9.25 && v < 46
    const centralEast = !below && a.y === 0 && u >= 9.25 && u < 53 && v >= -60 && v < 62
    const south = v > 37 && u > 47 && !centralEast
    const undercroft =
      !below && ((u >= -122 && u < -81 && v > 37) || (u >= -138 && u < -81 && v >= 46))
    const overGate = (u >= -23 && u < -17) || (u > 89 && u <= 108)
    const eki =
      !below &&
      u >= -79.62 &&
      u < -48 &&
      v >= -60 &&
      (v < 29.35 || (u < -59.8 && v < 36.8) || (u >= -72.2 && u < -59.8 && v < 42.15))
    const paidHall =
      !below &&
      ((u >= -48 && u < -23 && v < 46) ||
        (u >= -122 && u < -82 && v <= 37) ||
        (u >= -82 && u < -48 && v < 46 && !eki))
    const sakuraWest = !below && u >= -172 && u < -122 && v < 46
    if (
      !below &&
      !northHall &&
      !west &&
      !mido &&
      !midoPaid &&
      !central &&
      !centralEast &&
      !south &&
      !undercroft &&
      !overGate &&
      !eki &&
      !paidHall &&
      !sakuraWest
    )
      return false
    function spot(X: number, Z: number, diameter = 0.194, baseY = y) {
      downlight(b, X, baseY, Z, diameter, below)
    }

    // Umekita B1 full-hall satin metallic panel grid ceiling + JR WEST LABO
    // pale-oak to matte-black architectural transition ceiling.
    if (below) {
      const [lu, lv] = localPoint(0, 0, -umekita.yaw, u - umekita.x, v - umekita.z)
      // Stay cleanly clear of p4-west-transfer's umekitaBank portal headhouse ceiling
      if (lu >= -26.2 && lu <= -14.2 && lv >= 28.8 && lv <= 40.0) {
        b.block(x, y, z, w - 0.01, 0.11, d - 0.01, 0x3b4047, umekitaSatin)
        return true
      }
      const inLaboBand = lv > -5.5 && lv < 10.5
      const inLaboBlack = inLaboBand && lu < -62.2
      const inLaboOak = inLaboBand && lu >= -62.2 && lu < -57.2
      if (inLaboBlack) {
        b.block(x, y, z, w - 0.01, 0.11, d - 0.01, 0x1e2228, umekitaBlack)
        if ((i + j) % 2 === 0) spot(x, z, 0.145)
        return true
      }
      if (inLaboOak) {
        b.block(x, y, z, w - 0.01, 0.11, d - 0.01, 0xd4be9c, umekitaOak)
        if ((i + j) % 2 === 0) spot(x, z, 0.165)
        return true
      }
      b.block(x, y, z, w - 0.01, 0.11, d - 0.01, 0xb8bec4, umekitaSatin)
      // Subtle linear metallic reveal seams along grid joints
      b.block(x, y - 0.06, z - d * 0.5 + 0.02, w - 0.01, 0.018, 0.032, 0x3a3f46, paintedSteel)
      if ((i + j) % 2 === 0) {
        spot(x, z, 0.19)
      }
      if ((3 * i + j) % 7 === 0) {
        const X = x + w * 0.28,
          Z = z - 0.82
        b.block(X, y - 0.064, Z, 0.44, 0.022, 0.42, 0x5c6268, perforatedMetal)
        for (let n = 0; n < 5; n++) b.block(X, y - 0.078, Z - 0.16 + n * 0.08, 0.34, 0.014, 0.022, 0x262b31, paintedSteel)
      }
      return true
    }

    // Finished 1F North Hall soffit: bright porcelain ceiling panels, east-west brushed aluminum
    // reveal strips, perimeter warm cove light bands along LUCUA/North facade, and recessed LED spots.
    // Open roadway over Yotsubashi-suji 4 traffic lanes u in (-169.0, -146.1) skips the 4.05 m ceiling
    // and caps both open ends with clean dark-steel fascia beams.
    if (northHall) {
      const roadU0 = -169.0
      const roadU1 = -146.1
      const tileU0 = u - w / 2
      const tileU1 = u + w / 2
      const dxOff = x - u
      const segs: [number, number][] = []
      if (tileU0 < roadU0 - 0.01) segs.push([tileU0, Math.min(tileU1, roadU0)])
      if (tileU1 > roadU1 + 0.01) segs.push([Math.max(tileU0, roadU1), tileU1])
      if (!segs.length) return true
      for (const [pu0, pu1] of segs) {
        const pw = pu1 - pu0
        if (pw < 0.04) continue
        const px = (pu0 + pu1) / 2 + dxOff
        b.block(px, y, z, pw - 0.01, 0.11, d - 0.01, 0xedeae2, porcelain)
        b.block(px, y - 0.068, z - d * 0.5 + 0.028, pw - 0.01, 0.032, 0.048, 0xbabcb8, steel)
        if (v > -63.8) {
          // Warm linear cove wash along the south JR station fascia border (z ≈ -60)
          b.block(px, y - 0.092, z + d * 0.34, Math.max(0.04, pw - 0.02), 0.072, 0.24, 0x4b4d50, paintedSteel)
          b.block(px, y - 0.132, z + d * 0.34, Math.max(0.04, pw - 0.06), 0.02, 0.14, 0xfff5de, glow)
        } else if (v < -72.2) {
          // Warm linear cove accent bordering LUCUA 1100 / North Gate Building frontage (z ≈ -76)
          b.block(px, y - 0.092, z - d * 0.34, Math.max(0.04, pw - 0.02), 0.072, 0.22, 0x524c46, paintedSteel)
          b.block(px, y - 0.132, z - d * 0.34, Math.max(0.04, pw - 0.06), 0.02, 0.13, 0xffefcf, glow)
        } else if ((i + j) % 2 === 0 && pw > 1.3) {
          spot(px - pw * 0.24, z, 0.17)
          spot(px + pw * 0.24, z, 0.17)
        }
        // Dark-steel end fascia beams capping both exposed edges of the Yotsubashi-suji roadway opening
        // (handles both clipped tiles and whole-tile skips performed by halls.ts over u in (-169.0, -146.1)).
        if (pu1 <= roadU0 + 0.02 && pu1 + w > roadU0 + 0.02) {
          const fx = pu1 + dxOff - 0.08
          b.block(fx, y - 0.08, z, 0.18, 0.34, d, 0x2f343a, paintedSteel)
          b.block(fx, y - 0.26, z, 0.2, 0.036, d, 0x8f959a, steel)
        }
        if (pu0 >= roadU1 - 0.02 && pu0 - w < roadU1 - 0.02) {
          const fx = pu0 + dxOff + 0.08
          b.block(fx, y - 0.08, z, 0.18, 0.34, d, 0x2f343a, paintedSteel)
          b.block(fx, y - 0.26, z, 0.2, 0.036, d, 0x8f959a, steel)
        }
      }
      return true
    }

    // Custom Central 1F white ribbed-arch soffit + warm frosted-glass light trough + mahogany edge trim
    // Clip public tiles and their lights to all three blocks on this side of Central.
    if (centralEast) {
      const tileBox: RectBounds = { x0: u - w / 2, x1: u + w / 2, z0: v - d / 2, z1: v + d / 2 }
      const pieces = clipOutsideHoles(tileBox, centralHoles)
      const dxOff = x - u
      const dzOff = z - v
      for (const p of pieces) {
        const pw = p.x1 - p.x0
        const pd = p.z1 - p.z0
        if (pw < 0.04 || pd < 0.04) continue
        const pu = (p.x0 + p.x1) * 0.5
        const pv = (p.z0 + p.z1) * 0.5
        const lx = pu + dxOff
        const lz = pv + dzOff

        const inEastPassage = pu >= 46.0
        const inEwConcourse = !inEastPassage && pv >= -13.0 && pv <= 9.0

        if (inEwConcourse) {
          // 22 m Central E-W concourse: white fine-ribbed arched vault rising toward z=-2.
          // In Three.js right-handed coords, +rx tilts +Z downward so rx = +t * 0.051 matches d(arch)/dz.
          const t = (pv + 2.0) / 11.0
          const arch = 0.28 * Math.max(0, 1 - t * t)
          const cy = y + arch
          const tiltX = t * 0.051
          b.block(lx, cy, lz, pw + 0.015, 0.11, pd + 0.025, 0xf3efe6, ribbedWhite, 0, tiltX, 0)
          // Transverse aluminum arch rib at bay joint
          b.block(lx - pw * 0.5 + 0.03, cy - 0.068, lz, 0.048, 0.045, pd + 0.01, 0xc9c6be, steel, 0, tiltX, 0)
          // Watertight vertical closure spandrels at west (x=9.25) and east (x=46.0) ends of E-W vault
          if (p.x0 <= 9.3) {
            b.block(9.26 + dxOff, y + 0.18, lz, 0.08, 0.42, pd + 0.02, 0xe8e2d5, porcelain)
          }
          if (p.x1 >= 45.9) {
            b.block(45.98 + dxOff, y + 0.18, lz, 0.08, 0.42, pd + 0.02, 0xe8e2d5, porcelain)
          }
          // North & south perimeter mahogany trim + warm frosted-glass light trough along z=-13 and z=9
          // Bulkheads span y∈[3.78, 4.24] & overlap ±0.06 m into storefront headers so zero slit is ever visible.
          const inward = p.z0 <= -12.6 && p.z1 > -12.6 ? 1 : p.z0 <= 8.6 && p.z1 > 8.6 ? -1 : 0
          if (inward) {
            const edgeZ = (inward > 0 ? -12.74 : 8.74) + dzOff
            const faceZ = edgeZ + inward * 0.46
            b.block(lx, y - 0.04, edgeZ, pw + 0.02, 0.46, 0.64, 0xe8e2d5, porcelain)
            b.block(lx, y - 0.28, edgeZ + inward * 0.26, pw + 0.02, 0.075, 0.24, mahogany, architecturalWood)
            b.block(lx, y - 0.16, faceZ, pw - 0.02, 0.24, 0.14, 0xfff3d4, frostedLight, 0, -0.35 * inward)
            const bays = Math.ceil(pw / 0.94)
            for (let k = 1; k < bays; k++)
              b.block(lx + pw * (k / bays - 0.5), y - 0.16, faceZ, 0.016, 0.252, 0.156, 0xb4b1a7, steel, 0, -0.35 * inward)
          } else if (pw > 1.2 && pd > 1.2) {
            for (const sx of [-0.55, 0.55]) spot(lx + sx, lz, 0.16, cy)
          }
        } else if (inEastPassage) {
          // Activated 7 m East Passage (x∈[46,53]): white fine-ribbed shallow arch + west mahogany trim + east warm light trough
          const t = (pu - 49.5) / 3.5
          const arch = 0.14 * Math.max(0, 1 - t * t)
          const cy = y + arch
          b.block(lx, cy, lz, pw - 0.01, 0.11, pd - 0.01, 0xf2eee5, ribbedWhite)
          // West mahogany edge molding bordering stationService / entreMarche
          if (p.x0 <= 46.2 && p.x1 > 46.2) {
            const wx = 46.18 + dxOff
            b.block(wx, y - 0.18, lz, 0.28, 0.24, pd, mahogany, architecturalWood)
            b.block(wx + 0.19, y - 0.09, lz, 0.14, 0.08, pd - 0.04, 0xfff3d6, frostedLight)
          }
          // East warm frosted-glass cove + neat vertical closure to Midosuji y=4.082 soffit (zero z-fighting)
          if (p.x0 <= 52.5 && p.x1 > 52.5) {
            const ex = 52.52 + dxOff
            b.block(ex, y - 0.15, lz, 0.36, 0.22, pd, 0xdfd8ca, porcelain)
            b.block(ex - 0.22, y - 0.14, lz, 0.14, 0.24, pd - 0.04, 0xfff2d2, frostedLight, 0, 0, 0.32)
            b.block(52.93 + dxOff, y + 0.06, lz, 0.08, 0.18, pd, 0xd8d4ca, paintedSteel)
          }
          if (pu > 47.6 && pu < 51.4 && pw > 1.0 && pd > 1.0) {
            spot(lx, lz - pd * 0.22, 0.17, cy)
            spot(lx, lz + pd * 0.22, 0.17, cy)
          }
        } else {
          // North passage (z∈[-60,-43]), South passage (z∈[34,46]), and narrow x∈[9.25,10] storefront apron
          const isNorth = pv < -43.0
          const isSouth = pv > 34.0
          const midZ = isNorth ? -51.5 : 40.0
          const span = isNorth ? 8.5 : 6.0
          const t = (pv - midZ) / span
          const arch = isNorth || isSouth ? 0.12 * Math.max(0, 1 - t * t) : 0
          const cy = y + arch
          b.block(lx, cy, lz, pw - 0.01, 0.11, pd - 0.01, 0xf1ede4, isNorth || isSouth ? ribbedWhite : porcelain)
          // Mahogany edge trim + linear frosted glow strip along stationService north (z=-43) and entreMarche south (z=34)
          if (isNorth && p.z0 <= -43.3 && p.z1 > -43.3) {
            const nz = -43.25 + dzOff
            b.block(lx, y - 0.16, nz, pw, 0.22, 0.32, mahogany, architecturalWood)
            b.block(lx, y - 0.1, nz - 0.22, pw - 0.04, 0.14, 0.14, 0xfff3d4, frostedLight)
          } else if (isSouth && p.z0 <= 34.3 && p.z1 > 34.3) {
            const sz = 34.25 + dzOff
            b.block(lx, y - 0.16, sz, pw, 0.22, 0.32, mahogany, architecturalWood)
            b.block(lx, y - 0.1, sz + 0.22, pw - 0.04, 0.14, 0.14, 0xfff3d4, frostedLight)
          }
          if (pw > 1.0 && pd > 1.0) {
            spot(lx, lz, 0.18, cy)
          }
        }
      }
      return true
    }

    const metal = west || south || sakuraWest
    const color = below
      ? 0xdfdfdf
      : eki
        ? 0xe8d9c0
        : sakuraWest
          ? 0x4a5056
          : west
            ? 0xc6c6c2
            : undercroft
              ? 0xf2efe6
              : central
                ? 0xf2ede3
                : 0xe7e6dd
    b.block(
      x,
      y,
      z,
      w - 0.011,
      0.113,
      d - 0.01,
      color,
      metal ? ribbed : below ? alloy : undercroft || (central && i >= 2 && i <= 7) ? ribbedWhite : porcelain,
    )
    if (sakuraWest) {
      // Industrial dark-grey viaduct underside: no mall downlights or white diffusers.
      return true
    }
    if (eki) {
      // Warm timber slatted ceiling accents & spotlights for Eki Marche Osaka 1F
      for (const s of [-0.95, 0, 0.95]) {
        b.block(x + s, y - 0.088, z, 0.085, 0.068, d - 0.06, 0xf5ebe0, architecturalWood)
      }
      if ((i + j) % 2 === 0) {
        spot(x - 0.45, z, 0.18)
        spot(x + 0.45, z, 0.18)
      }
      return true
    }
    if (undercroft) {
      // Sakurabashi Gate warm ribbed white ceiling with centered north-south transverse
      // shallow arched light ribs spaced rhythmically every 3.9 m along X
      // (1f_sakurabashi_gate_concourse_ceiling_2026.webp & 1f_jr_gates_concourse_12.webp).
      b.block(x, y - 0.062, z - d * 0.5 + 0.028, w, 0.032, 0.056, 0xcac7be, steel)
      const dxOff = x - u
      const u0 = u - w / 2
      const u1 = u + w / 2
      const ribPitch = 3.9
      const ribScaleZ = Math.min(1.28, (d * 0.8) / 2.536)
      if (d >= 2.2) {
        const firstRib = Math.ceil((u0 - 0.001) / ribPitch) * ribPitch
        for (let gu = firstRib; gu < u1 - 0.001; gu += ribPitch) {
          if (gu <= -137.55 || gu >= -81.45) continue
          const lx = gu + dxOff
          b.block(lx, y - 0.082, z, 1, 1, ribScaleZ, 0xfff8e8, tube, 0, 0, 0, arc)
        }
        const firstSpot = Math.ceil((u0 - ribPitch * 0.5 - 0.001) / ribPitch) * ribPitch + ribPitch * 0.5
        for (let su = firstSpot; su < u1 - 0.001; su += ribPitch) {
          if (su <= -137.4 || su >= -81.6) continue
          spot(su + dxOff, z, 0.132)
        }
      }
      return true
    }
    if (central && (i === 1 || i === 8)) {
      const dir = i === 1 ? 1 : -1
      const lip = x + dir * (w * 0.5 - 0.193)
      b.block(x, y - 0.207, z, w, 0.319, d, 0xdfd8ca, perforatedMetal)
      // Mahogany architectural trim on east edge (i===8), silver frame on west frosted light trough (i===1)
      b.block(lip, y - 0.39, z, 0.42, 0.075, d, i === 8 ? mahogany : 0x5d6166, i === 8 ? architecturalWood : paintedSteel)
      if (i === 1) {
        // Iconic tilted warm frosted-glass segmented light trough facing east into central concourse
        const tilt = 0.42, cx = lip + 0.36, cy = y - 0.24
        b.block(cx, cy, z, 0.64, 0.34, d - 0.06, 0xfff3d4, frostedLight, 0, 0, tilt)
        for (const mz of [-d * 0.33, 0, d * 0.33]) {
          b.block(cx, cy, z + mz, 0.68, 0.36, 0.036, 0x8d9094, steel, 0, 0, tilt)
        }
        // Blade roots sit inside the diffuser; only the angled lips catch the light.
        for (const u of [-0.23, 0, 0.23]) {
          const bx = cx + u * Math.cos(tilt) + 0.166 * Math.sin(tilt)
          const by = cy + u * Math.sin(tilt) - 0.166 * Math.cos(tilt)
          b.block(bx, by, z, 0.014, 0.036, d - 0.072, 0xc3bdb0, steel, 0, 0, tilt + 0.24)
        }
      } else {
        b.block(lip + dir * 0.243, y - 0.253, z, 0.136, 0.333, d, 0xffedc7, frostedLight)
        b.block(lip + dir * 0.685, y - 0.085, z, 0.813, 0.064, d, 0xfff7dc, frostedLight)
      }
      return true
    }
    if (central && i >= 2 && i <= 7) {
      // Subtle shallow white-ribbed vault ribs across the N-S central concourse (keeps y=4.05 rods seated!)
      const centerDist = Math.abs(i - 4.5)
      const ribDrop = 0.065 + centerDist * 0.022
      b.block(x, y - ribDrop, z - d * 0.5 + 0.04, w - 0.04, 0.034, 0.048, 0xd4d0c7, steel)
      for (const s of [-1, 1]) spot(x + s * 0.34, z, 0.145)
      return true
    }
    if (west && u < -201 && (i === 1 || i === 5 || i === 9)) {
      // A suspended rail cuts through the outer ring. Use flush spots in those bays.
      const { x: cx, z: cz, radii, tube } = westGateRings
      const offset = 0.233, stripWidth = 0.055
      const nearest = Math.hypot(Math.max(0, Math.abs(u - cx) - offset - stripWidth / 2), Math.max(0, Math.abs(v - cz) - d / 2))
      if (nearest <= Math.max(...radii) + tube) spot(x, z, 0.15)
      else {
        b.block(x, y - 0.172, z, 0.463, 0.23, d, 0x413f3c, paintedSteel)
        for (const s of [-1, 1]) b.block(x + offset * s, y - 0.236, z, stripWidth, 0.16, d, warm, glow)
      }
    } else if (central || overGate) {
      for (const s of [-1, 1]) spot(x + s * 0.291, z, 0.139)
    } else if (midoPaid) {
      if (w > 0.7 && d > 0.7) {
        if (w > 1.8 && d > 2.4) {
          spot(x, z - d * 0.22, 0.185)
          spot(x, z + d * 0.22, 0.185)
        } else {
          spot(x, z, 0.19)
        }
      }
    } else if (!below || (i + j) % 2 === 0) {
      if (u < 130 || (w > 0.7 && d > 0.7)) spot(x, z, 0.223)
      if ((mido || south) && (u < 130 || (w > 0.7 && d > 1.6))) spot(x, z + d * 0.409, 0.19)
    }
    if ((3 * i + j) % 7 === 0 && (u < 130 || (w > 1.4 && d > 2.0))) {
      const X = x + w * 0.296,
        Z = z - 0.881
      b.block(X, y - 0.065, Z, 0.425, 0.022, 0.407, 0xc6c4c0, perforatedMetal)
      for (let n = 0; n < 5; n++) b.block(X, y - 0.079, Z - 0.165 + n * 0.079, 0.313, 0.014, 0.021, 0x444444, paintedSteel)
    }
    return true
  }
}

// Close the plenum above the short 1F to M2 stairs. A flat 1F ceiling
// clips heads at the top; leaving out whole tiles opens a view to the sky.
export function stairLids(b: Batch) {
  for (const r of ramps.filter(
    (r) => r.from.y === 0 && r.to.y === 3 && r.from.z > -60 && r !== deliStair && !bankOf.has(r),
  )) {
    const a = rampPoint(r, r.length * 0.5 - 1.3)
    const angle = Math.atan2(r.dx, r.dz)
    const w = 2 * (r.w + 3.496),
      d = r.length + 5.47
    b.block(a.x, 5.753, a.z, w, 0.152, d, 0xd6d2c8, perforatedMetal, angle)
    for (let i = -2; i <= 2; i++) {
      const p = rampPoint(r, r.length * 0.5 - 1.3, i * 1.585)
      b.block(p.x, 5.635, p.z, 0.047, 0.095, d, 0x656a6f, steel, angle)
      if (!i) b.block(p.x, 5.603, p.z, 0.357, 0.062, d - 0.74, 0xfff5e2, glow, angle)
    }
  }
}

const deckSoffit = 2.814

// The 1F ceiling grid steps down at the M2 spine. Its omitted tiles
// surround three distinct profiles: an upward stairwell, a through
// escalator, or a flight whose underside projects over the 1F aisle.
function centralCeiling(b: Batch, finish: T.Material) {
  const hall = areas.find((a) => a.y === 0 && a.paid && contains(a, centralHall.x0, centralHall.z0))!
  const top = 4.144,
    bottom = 2.39,
    rise = top - bottom
  const tile = 0xeae8e1,
    sill = 0x736e63
  const cuts: RectBounds[] = [centralHall, crossing]
  const profile = new T.Shape()
  profile.moveTo(-0.5, bottom)
  profile.lineTo(0.5, top)
  profile.lineTo(0.5, top + 0.052)
  profile.lineTo(-0.5, top + 0.052)
  const cheek = new T.ExtrudeGeometry(profile, { depth: 0.064, bevelEnabled: false }).translate(0, 0, -0.032)

  // These banks run east/west. Adjacent stairs and escalators share
  // the same opening, including the small skew of the platform curve.
  function span(bank: Ramp[], from: number, to: number) {
    const a = rampPoint(bank[0], from),
      c = rampPoint(bank[0], to)
    const well = {
      x0: Math.min(a.x, c.x),
      x1: Math.max(a.x, c.x),
      ...stairOpening(bank),
    }
    cuts.push(well)
    return well
  }

  for (const bank of mezzanineBanks.values()) {
    const r = bank[0]
    if (sakuraFlights.has(r)) continue
    if (r.from.y === 0) {
      if (r.to.x !== centralHall.x1) continue // internal or Sakurabashi flight
      const { x0, x1, z0, z1 } = span(bank, -0.08, r.length)
      for (const z of [z0 - 0.04, z1 + 0.04]) b.block((x0 + x1) / 2, 4.916, z, x1 - x0, 1.571, 0.08, tile, paintedSteel)
      b.block(x1 + 0.04, 4.916, (z0 + z1) / 2, 0.08, 1.571, z1 - z0 + 0.16, tile, paintedSteel)
      continue
    }
    const { x0, x1, z0, z1 } = span(bank, 0, runAtRise(r, rise))
    const direction = Math.sign(r.dx)
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      run = x1 - x0
    const slope = direction * Math.atan2(rise, run)
    const length = Math.hypot(run, rise)
    b.block(x, (top + bottom) / 2 + 0.029, z, length + 0.035, 0.067, z1 - z0, tile, finish, 0, 0, slope)
    for (const side of [z0, z1]) {
      const sign = side === z0 ? -1 : 1
      b.block(x, 0, side + sign * 0.032, run, 1, 1, tile, paintedSteel, direction < 0 ? Math.PI : 0, 0, 0, cheek)
      b.block(x, (top + bottom) / 2 - 0.045, side - sign * 0.164, length, 0.032, 0.081, sill, steel, 0, 0, slope)
      b.block(
        x,
        (top + bottom) / 2 - 0.066,
        side - sign * 0.164,
        length - 0.18,
        0.016,
        0.032,
        0xffebc5,
        glow,
        0,
        0,
        slope,
      )
    }
    b.block(
      r.from.x + direction * 0.028,
      (bottom + deckSoffit) / 2,
      z,
      0.064,
      deckSoffit - bottom + 0.03,
      z1 - z0,
      tile,
      paintedSteel,
    )
  }
  for (const r of centralBanks.values()) span([r], runAtRise(r, 1.32), runAtRise(r, top + 0.67))
  for (const { x0, x1, z0, z1 } of clipOutsideHoles(hall, cuts))
    b.block((x0 + x1) / 2, top + 0.024, (z0 + z1) / 2, x1 - x0, 0.048, z1 - z0, tile, finish)

  // Close the exposed edge between the low ceiling and the stone base
  // of M2. Neither the cross-passage nor the stair mouths have this rim.
  const { x0, x1, z0, z1 } = centralHall
  for (const strip of [
    { x0: x0 - 0.086, x1: x0, z0, z1 },
    { x0: x1, x1: x1 + 0.086, z0, z1 },
    { x0, x1, z0: z0 - 0.086, z1: z0 },
    { x0, x1, z0: z1, z1: z1 + 0.086 },
  ])
    for (const p of clipOutsideHoles(strip, cuts)) {
      b.block((p.x0 + p.x1) / 2, 2.912, (p.z0 + p.z1) / 2, p.x1 - p.x0, 0.213, p.z1 - p.z0, sill, steel)
    }
}
export function mezzanineLights(scene: T.Scene) {
  const g = new T.Group(),
    b = new Batch(g)
  scene.add(g)
  g.name = 'JR undercroft'
  const shapes = eastLid.map(([outer, ...holes]) => {
    const polygon = (points: number[][]) => points.slice(0, -1).map(([x, z]) => new T.Vector2(x, z))
    const shape = new T.Shape(polygon(outer))
    shape.holes = holes.map((a) => new T.Path(polygon(a)))
    return shape
  })
  const lidMat = sheet(4, true, false)
  lidMat.name = 'Midosuji continuous soffit'
  lidMat.color.setHex(0xe1ddd3)
  for (const tex of [lidMat.map, lidMat.normalMap, lidMat.roughnessMap]) {
    if (tex) tex.repeat.set(1 / 2.4, 1 / 2.4)
  }
  const cap = new T.Mesh(new T.ShapeGeometry(shapes), lidMat)
  cap.name = 'Midosuji continuous soffit'
  cap.rotation.x = Math.PI / 2
  cap.position.y = 4.082
  g.add(cap)
  const centralMetal = sheet(8, true, true)
  centralCeiling(b, centralMetal)
  const roofMetal = sheet(8, true, false)
  for (const tex of [roofMetal.map, roofMetal.normalMap, roofMetal.roughnessMap]) {
    if (tex) tex.repeat.set(1 / 4.34, 1 / 2.371)
  }
  for (const a of surfaces.filter((s) => s.style === 'paid' && s.y === 3)) {
    // Trace the baked walkable perimeter so that the light fittings and
    // the cladding leave exactly the same openings as the deck.
    const [outside, ...inside] = a.rings.map((r) => r.slice(0, -1).map(([x, z]) => new T.Vector2(x, z)))
    const shape = new T.Shape(outside)
    shape.holes = inside.map((r) => new T.Path(r))
    const roof = new T.Mesh(new T.ShapeGeometry(shape), roofMetal)
    roof.rotation.x = Math.PI / 2
    roof.position.y = deckSoffit
    g.add(roof)
    for (let x = a.x0 + 1.35; x < a.x1 - 0.25; x += 2.99)
      for (let z = a.z0 + 1.44; z < a.z1 - 0.29; z += 2.87) {
        if (
          ![-0.213, 0.213].every((u) =>
            [-0.213, 0.213].every(
              (v) =>
                inRing(a.rings[0], x + u, z + v) && !a.rings.slice(1).some((r) => inRing(r, x + u, z + v)),
            ),
          )
        )
          continue
        b.block(x, 2.797, z, 0.295, 0.038, 0.295, 0x726e6b, steel, 0, 0, 0, cove)
        b.block(x, 2.768, z, 0.219, 0.025, 0.219, 0xf9f8ed, glow, 0, 0, 0, cove)
      }
  }
  b.finish()
  return (p: Pos) => {
    g.visible = p.y < 5.82 && Math.abs(p.z) < 149 && p.x > -219 && p.x < 176
  }
}
