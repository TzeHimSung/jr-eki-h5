import * as T from 'three'
import { Batch, canvas, glow, steel, warm } from '../../../core/art.ts'
import { inRing, localPoint, onRamp, rampPoint, type Area, type Pos } from '../../../core/world.ts'
import { surfaces } from '../world.ts'
import eastLid from '../generated/midoCeiling.json' with { type: 'json' }
import { bankOf } from './midoLandingLayout.ts'
import { deliStair } from './eastCourtLayout.ts'
import { ramps, umekita } from '../layout.ts'

const panel = new T.CylinderGeometry(1, 1, 0.069, 36, 1, false, 0, (Math.PI * 2) / 3 - 0.012)
panel.name = 'Umekita acoustic leaf'
const backing = new T.CylinderGeometry(1, 1, 0.052, 64)
const cove = new T.CylinderGeometry(0.5, 0.5, 0.99, 16)

export function lightIslands(scene: T.Scene) {
  const g = new T.Group(),
    b = new Batch(g)
  g.name = 'Umekita light islands'
  g.position.set(umekita.x, 0, umekita.z)
  g.rotation.y = umekita.yaw
  scene.add(g)
  const light = new T.MeshBasicMaterial({ color: new T.Color(1.88, 1.96, 2.1), toneMapped: false })
  light.name = 'Indirect light'
  const exits = ramps.filter((r) => r.from.y === -6)
  // Maintain a slot for the gate beam and the blue platform signs.
  // Each acoustic disc has three independently separated leaves; the
  // indirect light is set back between them and the metallic coffer.
  const discs = [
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
  for (const [i, [u, v, r]] of discs.entries()) {
    const [x, z] = localPoint(umekita.x, umekita.z, umekita.yaw, u, v)
    if (exits.some((f) => onRamp(f, x, z, r * 1.12))) continue
    const drop = (i % 3) * 0.074
    const h = -1.99 - drop
    b.block(u, -1.841, v, r * 1.072, 1, r * 1.072, 0xf7fbff, light, 0, 0, 0, backing)
    b.block(u, h + 0.041, v, r * 1.004, 0.658, r * 1.004, 0x696662, steel, 0, 0, 0, backing)
    for (let j = 0; j < 3; j++) {
      const a = (j * 2 * Math.PI) / 3 + i * 0.422
      b.block(u, h, v, r, 1, r, j === 1 ? 0xe8e7de : 0xf1f0e7, undefined, a, 0, 0, panel)
      const X = u + Math.sin(a + 1) * r * 0.877,
        Z = v + Math.cos(a + 1) * r * 0.877
      b.block(X, (h - 1.689) * 0.5, Z, 0.019, -1.689 - h, 0.019, 0x666d71, steel)
    }
  }
  b.finish(61)
  return (p: Pos) => {
    g.visible = p.y < 0 && p.y >= -12 && Math.hypot(p.x - umekita.x, p.z - umekita.z) < 106
  }
}

function sheet(ribs: number, warm: boolean) {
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
  return new T.MeshStandardMaterial({
    map,
    roughness: ribs > 10 ? 0.28 : 0.52,
    metalness: warm ? 0.14 : 0.37,
  })
}
export function jrPanels() {
  const ribbed = sheet(31, false),
    porcelain = sheet(4, true),
    alloy = sheet(2, false)
  const arc = new T.RingGeometry(4.076, 4.182, 32, 1, -0.312, 0.624)
  arc.rotateZ(Math.PI / 2)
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
    if (a.y === 3 && a.x0 === -101 && a.z0 === 24) {
      b.block(x, y, z, w - 0.008, 0.11, d - 0.008, 0xdddeda, porcelain)
      const rail = z + (j === 0 ? 0.876 : -0.876)
      b.block(x, y - 0.092, rail, w, 0.074, 0.247, 0x656765, steel)
      b.block(x, y - 0.132, rail, w - 0.052, 0.022, 0.157, 0xfff9e9, glow)
      if (i % 3 === 1) {
        b.block(x, y - 0.077, z, 0.672, 0.05, 0.281, 0x585954, steel)
        for (let slot = -2; slot <= 2; slot++)
          b.block(x, y - 0.106, z + slot * 0.05, 0.614, 0.013, 0.024, 0xbbbbb8)
      }
      return true
    }
    // A continuous ceiling spans the retail aisle and both recessed banks.
    if (a.y === 0 && u > 16.6 && u < 109.7 && v < -60 && v >= -76) return true
    if (!below && (a.y !== 0 || u < -232 || u > 148 || v < -60 || v > 62)) return false
    const west = !below && u < -172 && v < 46
    const mido = u >= 108 && u < 130
    const central = u > -17 && u < 10 && v < 46
    const south = v > 37 && u > 47
    const undercroft = u < -81 && v > 37 && u > -140
    const overGate = (u >= -23 && u < -17) || (u > 89 && u <= 108)
    const eki = !below && u >= -82 && u < -48 && v < 46
    const paidHall =
      !below &&
      ((u >= -48 && u < -23 && v < 46) || (u >= -122 && u < -82 && v <= 37))
    const sakuraWest = !below && u >= -172 && u < -122 && v < 46
    if (!below && !west && !mido && !central && !south && !undercroft && !overGate && !eki && !paidHall && !sakuraWest)
      return false
    const metal = west || south || sakuraWest
    const color = below
      ? 0xdfdfdf
      : eki
        ? 0xe8d9c0
        : west || sakuraWest
          ? 0xc6c6c2
          : central
            ? 0xeee7d9
            : 0xe7e6dd
    b.block(x, y, z, w - 0.011, 0.113, d - 0.01, color, metal ? ribbed : below ? alloy : porcelain)
    function spot(X: number, Z: number, diameter = 0.194) {
      b.block(X, y - 0.072, Z, diameter + 0.058, 0.036, diameter + 0.058, 0x595b5c, steel, 0, 0, 0, cove)
      b.block(X, y - 0.094, Z, diameter, 0.02, diameter, below ? 0xf1f8ff : 0xfff6e4, glow, 0, 0, 0, cove)
    }
    if (eki) {
      // Warm timber slatted ceiling accents & spotlights for Eki Marche Osaka 1F
      for (const s of [-0.95, 0, 0.95]) {
        b.block(x + s, y - 0.088, z, 0.085, 0.068, d - 0.06, 0x8d6746)
      }
      if ((i + j) % 2 === 0) {
        spot(x - 0.45, z, 0.18)
        spot(x + 0.45, z, 0.18)
      }
      return true
    }
    if (undercroft) {
      // Slender, shallow arches of light over the Sakurabashi lobby.
      b.block(x, y - 0.088, z - 4.036, w / 2.608, 1, 1, 0xfff6df, tube, 0, 0, 0, arc)
      if (j % 2 === 0) spot(x, z + 0.766, 0.124)
      return true
    }
    if (central && (i === 1 || i === 8)) {
      const dir = i === 1 ? 1 : -1
      const lip = x + dir * (w * 0.5 - 0.193)
      b.block(x, y - 0.207, z, w, 0.319, d, 0xd7cebe)
      b.block(lip, y - 0.39, z, 0.403, 0.064, d, 0x624a39, steel)
      b.block(lip + dir * 0.243, y - 0.253, z, 0.136, 0.333, d, 0xffedc7, glow)
      b.block(lip + dir * 0.685, y - 0.085, z, 0.813, 0.064, d, 0xfff7dc, glow)
      return true
    }
    if (west && u < -201 && (i === 1 || i === 5 || i === 9)) {
      b.block(x, y - 0.172, z, 0.463, 0.23, d, 0x413f3c, steel)
      for (const s of [-1, 1]) b.block(x + 0.233 * s, y - 0.236, z, 0.055, 0.16, d, warm, glow)
    } else if (central || overGate) {
      for (const s of [-1, 1]) spot(x + s * 0.291, z, 0.139)
    } else if (!below || (i + j) % 2 === 0) {
      spot(x, z, 0.223)
      if (mido || south) spot(x, z + d * 0.409, 0.19)
    }
    if ((3 * i + j) % 7 === 0) {
      const X = x + w * 0.296,
        Z = z - 0.881
      b.block(X, y - 0.065, Z, 0.425, 0.022, 0.407, 0xc6c4c0)
      for (let n = 0; n < 5; n++) b.block(X, y - 0.079, Z - 0.165 + n * 0.079, 0.313, 0.014, 0.021, 0x444444)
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
    b.block(a.x, 5.753, a.z, w, 0.152, d, 0xd6d2c8, undefined, angle)
    for (let i = -2; i <= 2; i++) {
      const p = rampPoint(r, r.length * 0.5 - 1.3, i * 1.585)
      b.block(p.x, 5.635, p.z, 0.047, 0.095, d, 0x656a6f, steel, angle)
      if (!i) b.block(p.x, 5.603, p.z, 0.357, 0.062, d - 0.74, 0xfff5e2, glow, angle)
    }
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
  const cap = new T.Mesh(new T.ShapeGeometry(shapes), new T.MeshStandardMaterial({ color: 0xe1ddd3 }))
  cap.name = 'Midosuji continuous soffit'
  cap.rotation.x = Math.PI / 2
  cap.position.y = 4.082
  g.add(cap)
  const metal = sheet(8, true)
  metal.map!.wrapS = metal.map!.wrapT = T.RepeatWrapping
  metal.map!.repeat.set(1 / 4.34, 1 / 2.371)
  for (const a of surfaces.filter((s) => s.style === 'paid' && s.y === 3)) {
    // Trace the baked walkable perimeter so that the light fittings and
    // the cladding leave exactly the same openings as the deck.
    const [outside, ...inside] = a.rings.map((r) => r.slice(0, -1).map(([x, z]) => new T.Vector2(x, z)))
    const shape = new T.Shape(outside)
    shape.holes = inside.map((r) => new T.Path(r))
    const roof = new T.Mesh(new T.ShapeGeometry(shape), metal)
    roof.rotation.x = Math.PI / 2
    roof.position.y = 2.814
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
