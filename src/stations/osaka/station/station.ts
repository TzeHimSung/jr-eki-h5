import * as T from 'three'
import type { Pos } from '../../../core/world.ts'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  label,
  railing,
  random,
  rod16,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../core/art.ts'
import { greeneryKit } from '../districts/umekita/parkFlora.ts'
import { areas, ramps } from '../layout.ts'
import { bridgeLine } from './jrGateLayout.ts'
import { lightFlares, type Flare } from './jrOptics.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { clockwork } from './stationClocks.ts'
import { atrium, lettering, lightClock } from './atrium.ts'
import { clockFascia } from './atriumLining.ts'
import { shopWindows, stationFronts } from './stationFronts.ts'
import { bridgeConcourseArt } from './bridgeConcourseArt.ts'
import { stationEntrances } from './stationEntrances.ts'
import { microDetails } from './microDetails.ts'
import { tokiPlaza2026 } from './tokiPlaza2026.ts'
import { kiosk, plazaLamps, tokiPlanterBenches } from './tokiPlazaLayout.ts'
import { delSoleTerrace } from './delSoleTerrace.ts'
import { signMaterial } from '../signage/index.ts'
import { lucua1100Soffit2Cuts, subtractBoxes } from '../districts/north/lucua1100MidLayout.ts'

// OSC's section gives the high point (66 m) and pitch (20 degrees).
// The roofing sits 0.55 m above the top chord.
import { northElevation } from './northElevation.ts'
const roofAngle = Math.PI / 9
const roofY = (z: number) => 65.45 - (z + 50) * Math.tan(roofAngle)
const casting = new T.SphereGeometry(0.36, 10, 6)

// Measure the collars along the actual tube: uphill and downhill diagonals
// have different lengths and meet the node at different angles.
function flangedBrace(
  b: Batch, from: T.Vector3, to: T.Vector3, diameter: number, steelwork: T.Material,
  start = 0.33, end = 0.33,
) {
  const axis = new T.Vector3().subVectors(to, from).normalize()
  const heavy = diameter > 0.4
  b.pipe(from.x, from.y, from.z, to.x, to.y, to.z, diameter, 0xf2f1e9, steelwork, false, heavy)
  const collar = (p: T.Vector3, offset: number, dir: number) => {
    const a = p.clone().addScaledVector(axis, offset * dir)
    const c = a.clone().addScaledVector(axis, diameter * 0.44 * dir)
    b.pipe(a.x, a.y, a.z, c.x, c.y, c.z, diameter * 1.55, 0xb6c1c5, steelwork, false, heavy)
  }
  collar(from, start, 1)
  collar(to, end, -1)
}

// Geometry audits use one logical batch per finish. Partition the same
// transforms on the device, before shader collection and bounds tightening.
function finishRoof(source: Batch, spatial: boolean, castShadow?: boolean) {
  if (!spatial) return source.finish(Infinity, { castShadow })
  const cells = new Map<number, Batch>()
  for (const [key, { geo, mat, matrices, colors }] of source.batches) {
    for (let i = 0; i < matrices.length; i++) {
      const m = matrices[i], e = m.elements
      const column = T.MathUtils.clamp(Math.floor((e[12] + 90) / 45), 0, 3)
      const row = e[14] < 0 ? 0 : 1
      // Keep continuous chords and fascia uncut, in separate strips so
      // their bounds never enlarge a cell full of sockets and web tubes.
      const span = m.getMaxScaleOnAxis()
      const id = span > 170 ? 12 + row : span > 90 ? 8 + column : row * 4 + column
      let batch = cells.get(id)
      if (!batch) cells.set(id, batch = new Batch(source.parent))
      let set = batch.batches.get(key)
      if (!set) batch.batches.set(key, set = { geo, mat, matrices: [], colors: [] })
      set.matrices.push(m)
      set.colors.push(colors[i])
    }
  }
  source.batches.clear()
  for (const batch of cells.values()) batch.finish(Infinity, { castShadow })
}

// Seventeen triangular pipe trusses. Daylight strips run between, not over,
// the trusses; central catwalks and the lighting bridges sit below the deck.
function dome(scene: T.Scene, spatial: boolean) {
  const { paintedSteel, perforatedMetal } = jrPbr()
  const roof = new T.Group()
  roof.name = 'Dome roof'
  scene.add(roof)
  const b = new Batch(roof)
  const sockets = new Batch(roof)
  const highBay = new T.MeshBasicMaterial({
    name: 'Great Roof high bay', color: new T.Color(1.84, 1.74, 1.54), toneMapped: false,
  })
  const flares: Flare[] = []
  const angle = roofAngle,
    y = roofY,
    mid = y(0),
    span = 100 / Math.cos(angle)
  const pearl = 0xf2f1e9,
    aluminumRail = 0xc8cccb,
    zinc = 0x737d85
  const node = (x: number, h: number, z: number, color: number) => {
    // Slightly smaller sockets behind the two end fascia aprons.
    const s = Math.abs(x) > 89 ? 0.92 : 1
    sockets.block(x, h, z, s, s, s, color, paintedSteel, 0, 0, 0, casting)
  }
  for (let i = -8; i <= 8; i++) {
    const x = 11 * i
    b.pipe(x, y(-50) - 3.74, -50, x, y(50) - 3.74, 50, 0.45, pearl, paintedSteel, false, true)
    for (const d of [-1.78, 1.78]) {
      b.pipe(x + d, y(-50), -50, x + d, y(50), 50, 0.32, pearl, paintedSteel, false, true)
      b.block(x + d, mid + 0.24, 0, 0.19, 0.34, span, 0xc7c9bd, paintedSteel, 0, angle)
    }
    const edge = Math.abs(i) === 8
    b.block(
      x - (edge ? Math.sign(i) * 0.75 : 0),
      mid + 0.48,
      0,
      edge ? 5.5 : 7,
      0.14,
      span,
      0x727677,
      paintedSteel,
      0,
      angle,
    )
    for (let j = -5; j <= 5; j++) {
      if (Math.abs(x + 0.66 * j) < 89.94)
        b.block(x + 0.66 * j, mid + 0.347, 0, 0.08, 0.154, span, zinc, paintedSteel, 0, angle)
    }
    for (let z = -50; z <= 50; z += 5) {
      b.pipe(x - 1.78, y(z), z, x + 1.78, y(z), z, 0.17, pearl, paintedSteel)
      node(x, y(z) - 3.74, z, 0xbdc8ca)
      for (const d of [-1.78, 1.78]) node(x + d, y(z), z, 0xdce0db)
      if (z === 50) continue
      // The four web tubes share a second, staggered lower socket.
      const mid = z + 2.5,
        h = y(mid) - 3.74
      node(x, h, mid, 0xccd2d0)
      const foot = new T.Vector3(x, h, mid)
      for (const d of [-1.78, 1.78]) {
        for (const u of [z, z + 5])
          flangedBrace(b, foot, new T.Vector3(x + d, y(u), u), 0.172, paintedSteel)
      }
      if (z % 15 === 0) {
        b.block(x, h - 0.4, mid, 2.21, 0.29, 0.58, zinc, paintedSteel)
        for (const dx of [-0.74, 0, 0.74]) b.block(x + dx, h - 0.555, mid, 0.63, 0.036, 0.41, 0xffffff, highBay)
        flares.push([x, h - 0.63, mid, 2.92, 1.26, 0xffebc2])
        if (Math.abs(i) <= 7) {
          // Flanking truss bottom-chord high-bay LED floodlight arrays illuminating the elevated platforms below.
          for (const side of [-1, 1]) {
            const fx = x + side * 1.42
            b.block(x + side * 1.24, h - 0.42, mid, 0.34, 0.08, 0.18, 0x9aa4a8, paintedSteel)
            b.block(fx, h - 0.52, mid, 0.54, 0.21, 0.42, 0x2b3238, paintedSteel, 0, 0.16)
            b.block(fx, h - 0.41, mid, 0.58, 0.045, 0.46, 0xb8c0c2, paintedSteel, 0, 0.16)
            b.block(fx, h - 0.635, mid - 0.018, 0.46, 0.032, 0.34, 0xffffff, highBay, 0, 0.16)
            flares.push([fx, h - 0.71, mid - 0.03, 1.72, 1.48, 0xffebc2])
          }
        }
      }
    }
    if (i === 8) continue
    b.block(x + 5.5, mid + 0.4, 0, 4, 0.064, span, 0xa9c7d5, glass, 0, angle)
    for (const dx of [3.5, 7.5]) {
      b.block(x + dx, mid + 0.384, 0, 0.153, 0.426, span, zinc, paintedSteel, 0, angle)
      b.block(x + dx, mid + 0.625, 0, 0.202, 0.067, span, aluminumRail, paintedSteel, 0, angle)
    }
    b.block(x + 5.5, mid + 0.34, 0, 0.109, 0.34, span, aluminumRail, paintedSteel, 0, angle)
    for (let z = -45; z < 50; z += 5)
      b.block(x + 5.5, y(z) + 0.412, z, 3.86, 0.132, 0.094, 0xd8dcdb, paintedSteel, 0, angle)
    for (let z = -47.5; z <= 47.5; z += 20) {
      b.pipe(x, y(z) - 3.74, z, x + 11, y(z) - 3.74, z, 0.22, pearl, paintedSteel)
      const saddle = new T.Vector3(x + 5.5, y(z), z)
      for (const dx of [0, 11])
        flangedBrace(b, new T.Vector3(x + dx, y(z) - 3.74, z), saddle, 0.124, paintedSteel, 0.33, 0.088)
    }
  }
  lightFlares(roof, 'Great Roof flares', flares)
  // East & west gable end wind-bracing diagonal truss frames & glazed fascia trim at x = ±88
  // (kept strictly within x in [-89.94, 89.94] and z in [-49.9, 49.9] to preserve 180 x 100 m roof bounds).
  for (const sign of [-1, 1]) {
    const edgeX = sign * 88
    const outerX = edgeX + sign * 1.78
    const fasciaX = sign * 89.84
    b.pipe(outerX, y(-50) - 3.74, -50, outerX, y(50) - 3.74, 50, 0.3, pearl, paintedSteel)
    for (let z = -50; z <= 50; z += 10) {
      node(outerX, y(z) - 3.74, z, 0xbdc8ca)
      b.pipe(outerX, y(z), z, outerX, y(z) - 3.74, z, 0.2, pearl, paintedSteel)
      b.pipe(edgeX, y(z) - 3.74, z, outerX, y(z) - 3.74, z, 0.22, pearl, paintedSteel)
      if (z < 50) {
        for (const drop of [0, 3.74])
          flangedBrace(b, new T.Vector3(outerX, y(z) - drop, z),
            new T.Vector3(outerX, y(z + 10) - 3.74 + drop, z + 10), 0.155, paintedSteel)
      }
      if (z >= -45 && z <= 35 && (z + 50) % 20 === 0) {
        flangedBrace(b, new T.Vector3(edgeX, y(z) - 3.74, z),
          new T.Vector3(edgeX - sign * 11, y(z + 10) - 3.74, z + 10), 0.145, paintedSteel)
      }
    }
    // Subtle translucent blue-glass gable fascia wind-apron with brushed aluminum top/bottom trim.
    b.block(fasciaX, mid - 0.68, 0, 0.048, 1.8, span - 0.8, 0xa6c5d4, glass, 0, angle)
    b.block(fasciaX, mid + 0.26, 0, 0.125, 0.12, span - 0.6, 0xd4dad9, paintedSteel, 0, angle)
    b.block(fasciaX, mid - 1.62, 0, 0.125, 0.12, span - 0.6, 0xd4dad9, paintedSteel, 0, angle)
    for (let z = -45; z <= 45; z += 10) {
      b.block(fasciaX, y(z) - 0.68, z, 0.095, 1.76, 0.1, 0xb8c0c2, paintedSteel, 0, angle)
    }
  }
  for (let z = -50; z <= 50; z += 2.5) b.block(0, y(z) + 0.19, z, 180, 0.27, 0.115, 0xd7dcd8, paintedSteel, 0, angle)
  for (const z of [-50, 50]) {
    b.block(0, y(z) - 4.02, z, 179.96, 0.72, 0.86, 0xd8dad8, paintedSteel)
    b.block(0, y(z) - 0.27, z, 180, 1.55, 0.44, 0xe7ebe9, paintedSteel)
    for (let x = -88; x <= 88; x += 11) {
      b.block(x, y(z) - 4.51, z, 1.92, 0.33, 1.44, dark, paintedSteel)
      for (const d of [-1.78, 1.78])
        flangedBrace(b, new T.Vector3(x, y(z) - 3.74, z), new T.Vector3(x + d, y(z), z), 0.25, paintedSteel)
    }
  }
  // Open south trough: the low bed and two upstands leave the flow path
  // exposed. The cleats uphill carry two continuous snow rails.
  const eave = y(50)
  b.block(0, eave + 0.053, 50.508, 179.97, 0.058, 0.56, zinc, steel)
  for (const z of [50.239, 50.777]) {
    b.block(0, eave + 0.246, z, 179.94, 0.359, 0.042, aluminumRail, steel)
    b.pipe(-89.98, eave + 0.43, z, 89.98, eave + 0.43, z, 0.065, aluminumRail, steel)
  }
  for (const dy of [0.697, 0.887])
    b.pipe(-89.9, y(49.1) + dy, 49.1, 89.9, y(49.1) + dy, 49.1, 0.061, aluminumRail, paintedSteel)
  for (let x = -88; x <= 88; x += 5.5)
    b.block(x, y(49.1) + 0.647, 49.1, 0.084, 0.567, 0.068, zinc, paintedSteel)
  finishRoof(b, spatial)
  finishRoof(sockets, spatial, false)
  for (const x of [-22, -11, 0, 11, 22]) {
    for (const side of [-1, 1]) {
      const X = x + side * 1.79
      // Gaps between perforated treads are real openings when seen from below.
      const count = 20 * 18
      for (let j = 0; j < count; j++) {
        const z = 100 * ((j + 0.5) / count - 0.5)
        b.block(X, y(z) - 2.83, z, 0.827, 0.074, span / count - 0.036, 0x92989b, perforatedMetal, 0, angle)
      }
      for (const dx of [-0.416, 0.416]) {
        const railX = X + dx
        b.block(railX, mid - 2.79, 0, 0.052, 0.164, span, zinc, paintedSteel, 0, angle)
        for (const h of [1.81, 2.32])
          b.pipe(railX, y(-50) - h, -50, railX, y(50) - h, 50, 0.054, aluminumRail, paintedSteel)
        for (let z = -50; z <= 50; z += 2.5)
          b.pipe(railX, y(z) - 2.81, z, railX, y(z) - 1.81, z, 0.044, zinc, paintedSteel)
      }
      for (let z = -47.5; z < 50; z += 5) {
        b.block(X, y(z) - 2.91, z, 1.01, 0.135, 0.108, zinc, paintedSteel)
        const anchor = z + 1.15
        b.block(X, y(anchor) - 0.09, anchor, 1.04, 0.123, 0.16, zinc, paintedSteel)
        for (const dx of [-0.465, 0.465])
          b.pipe(X + dx, y(z) - 2.91, z, X + dx, y(anchor) - 0.09, anchor, 0.074, zinc, paintedSteel)
      }
    }
  }
  for (let z = -40; z <= 40; z += 16) {
    const Y = y(z) - 4.46
    for (const h of [0, 0.56]) b.block(0, Y + h, z, 44.25, 0.077, 0.143, aluminumRail, paintedSteel)
    for (let j = -22; j < 22; j++) {
      b.block(j + 0.5, Y + 0.28, z, 1.14, 0.054, 0.059, aluminumRail, paintedSteel, 0, 0, j % 2 ? -0.51 : 0.51)
      if (j % 11 === 0) b.block(j, Y + 0.43, z, 0.092, 0.91, 0.112, 0x63676c, paintedSteel)
    }
    b.block(22, Y + 0.43, z, 0.092, 0.91, 0.112, 0x63676c, paintedSteel)
  }
  b.finish(91)
}

function bridges(b: Batch) {
  const { paintedSteel, perforatedMetal } = jrPbr()
  const publicDeck = areas.find((a) => a.style === 'bridge' && !a.paid)!
  const paidDeck = areas.find((a) => a.style === 'bridge' && a.paid)!
  const plaza = areas.find((a) => a.style === 'plaza')!
  // Draw the deck edge in section: capped glass, shadow line, metal spandrel,
  // ventilated return. Cut the side rail independently at every flight.
  function edge(x: number, y: number, a: number, c: number, sign: number, flights = false) {
    let start = a
    const z = (a + c) / 2,
      length = c - a
    b.block(x, y - 0.362, z, 0.27, 0.72, length, 0x697884, steel)
    b.block(x + sign * 0.146, y - 0.195, z, 0.052, 0.27, length, 0xe6e2d6, paintedSteel)
    b.block(x + sign * 0.147, y - 0.4, z, 0.06, 0.045, length, warm, glow)
    b.block(x + sign * 0.15, y - 0.607, z, 0.09, 0.104, length, dark, steel)
    for (let p = a + 0.28; p < c; p += 2.28)
      b.block(x + sign * 0.165, y - 0.36, p, 0.133, 0.72, 0.054, 0x424751, steel)
    if (flights) {
      const entries = ramps
        .filter((r) => r.to.y === y && r.to.x === x && r.dx < 0)
        .sort((r, t) => r.to.z - t.to.z)
      for (const { to, w } of entries) {
        railing(b, x, y, start, x, to.z - w - 0.1)
        start = to.z + w + 0.1
      }
    }
    railing(b, x, y, start, x, c)
  }
  // Leave clean walkway openings on 3F where the public West and East Sky
  // Corridors join the 3F North-South Bridge (x=-12) and Atrium Landing (x=16),
  // and stop the south deck railings at z=56.5 to open the twin 5.0 m
  // JR南北連絡橋口 portals (z∈[56.5,61.5] at x=-12 & x=+6) into Daimaru 3F.
  edge(publicDeck.x0, 12, publicDeck.z0, -57.6, -1)
  edge(publicDeck.x0, 12, -49.6, 56.5, -1)
  const landing = areas.find((a) => a.style === 'bridge' && a.z1 === publicDeck.z0)!
  // Leave the opened 3F Atrium West portal (z∈[-68.20,-65.70]) clear of deck glass railing.
  edge(landing.x0, 12, landing.z0, -68.2, -1)
  edge(landing.x0, 12, -65.7, landing.z1, -1)
  edge(landing.x1, 12, landing.z0, -65.0, 1)
  railing(b, landing.x0, 12, landing.z1, publicDeck.x0, landing.z1)
  edge(publicDeck.x1, 12, paidDeck.z1, 56.5, 1)
  edge(paidDeck.x1, 12, paidDeck.z0, paidDeck.z1, 1, true)
  for (const z of [paidDeck.z0, paidDeck.z1]) railing(b, paidDeck.x0, 12, z, paidDeck.x1, z)
  edge(plaza.x0, 18, plaza.z0, plaza.z1, -1)
  edge(plaza.x1, 18, plaza.z0, plaza.z1, 1)
  for (const [deck, z] of [
    [landing, landing.z0],
    [publicDeck, publicDeck.z1],
    [plaza, plaza.z0],
  ] as const) {
    const entries = ramps
      .filter((r) => r.to.y === deck.y && Math.abs(r.to.z - z) < 1 && r.to.x >= deck.x0 && r.to.x <= deck.x1)
      .sort((a, b) => a.to.x - b.to.x)
    let lo = deck.x0
    for (let i = 0; i <= entries.length; i++) {
      const entry = entries[i]
      const hi = entry ? entry.to.x - entry.w - 0.1 : deck.x1
      if (hi > lo) {
        // The two side arms continue into North Gate around the oval.
        const north = deck === plaza && z === plaza.z0
        // Leave x∈[-9.20, -6.60] open at the 3F south bridge edge (z=62.0) so the glass
        // railing and fascia clear the panoramic South Gate Bridge Lift (Lift I) shaft.
        const southLiftGap = deck === publicDeck && z === publicDeck.z1
        const pieces: [number, number][] = []
        if (southLiftGap && lo < -6.6 && hi > -9.2) {
          if (lo < -9.2) pieces.push([lo, -9.2])
          if (hi > -6.6) pieces.push([-6.6, hi])
        } else {
          pieces.push([lo, hi])
        }
        for (const [a, c] of pieces) {
          railing(b, north ? Math.max(-11, a) : a, deck.y, z, north ? Math.min(11, c) : c, z)
          if (deck === landing) clockFascia(b, a, c, z, lightClock.x)
          else {
            b.block((a + c) / 2, deck.y - 0.376, z, c - a, 0.73, 0.29, 0xa7b4ba, steel)
            b.block((a + c) / 2, deck.y - 0.26, z, c - a, 0.05, 0.32, warm, glow)
          }
        }
      }
      if (entry) lo = entry.to.x + entry.w + 0.1
    }
  }
  // Deep perimeter beams and suspended luminous troughs over the public North-South Bridge
  // (trimmed to x∈[-18.45, 6.15] so the 3F paid concourse white slatted soffit at y=17.14 and
  // Bridge Lifts B1–B11 at x=13.08 stay completely unobstructed with zero light-box clipping).
  for (let z = -40; z <= 40; z += 4) {
    b.block(-6.15, 17.18, z, 24.6, 0.42, 0.37, 0xb4b7b9, paintedSteel)
    for (let x = -15; x <= 5; x += 5) {
      b.block(x, 16.94, z, 3.8, 0.145, 0.56, 0x525c63, steel)
      b.block(x, 16.855, z, 3.69, 0.034, 0.32, 0xfff3d6, glow)
    }
    if (z % 8) continue
    for (const [x, side] of [
      [-12, -1],
      [6, 1],
    ]) {
      if (x === bridgeLine.x && Math.abs(z - bridgeLine.z) <= bridgeLine.endV) continue
      b.block(x, 14.35, z, 0.29, 5.23, 0.38, steelGray, steel)
      // Keep the diagonal west overhang strut at x=-12 only; skip x=6 so no diagonal
      // pipes pierce the white slatted 3F Bridge Gate paid concourse ceiling (y=17.14).
      if (x !== 6) b.pipe(x, 15.62, z, x + side * 4.2, 17.22, z, 0.225, 0xd6d9d7, paintedSteel)
    }
  }
  for (let x = -18; x <= 18; x++) b.block(x, 17.4, 0, 0.984, 0.12, 82.98, x % 5 ? 0xacb0aa : 0x585d64, perforatedMetal)
  b.finish()
}

function southRoofSupport(b: Batch, x: number) {
  const { paintedSteel } = jrPbr()
  const z = 52.4, fork = 19.13, pin = roofY(50) - 5.57
  const pale = 0xd8d8cf, graphite = 0x495861
  // Recess the anchor rods into the pedestal. The four inner studs clear
  // the shaft's flared foot and the downpipe passes between bolt rows.
  b.block(x, 6.42, z, 2.04, 0.84, 1.8, 0xbcc0be, jrPbr().flamedGranite)
  b.block(x, 6.875, z, 2.12, 0.07, 1.88, 0x9ea6aa, steel)
  for (const u of [-0.91, -0.53, 0.53, 0.91]) {
    for (const v of [-0.785, -0.51, 0.51, 0.785]) {
      b.block(x + u, 6.924, z + v, 0.169, 0.036, 0.169, graphite, steel, 0, 0, 0, rod16)
      b.block(x + u, 6.97, z + v, 0.126, 0.067, 0.126, 0xbfc5c8, steel, 0, 0, 0, anchorNut)
      b.block(x + u, 7.005, z + v, 0.064, 0.081, 0.064, 0x939da2, steel, 0, 0, 0, rod16)
    }
  }
  b.pipe(x, 6.89, z, x, 21.32, z, 1.14, 0xa5a8ab, paintedSteel, false, true)
  b.block(x, 7.024, z, 1.28, 0.236, 1.28, graphite, steel, 0, 0, 0, rod16)
  for (const h of [7.16, fork - 0.52, fork + 0.81, 21.28])
    b.block(x, h, z, 1.204, 0.127, 1.204, pale, paintedSteel, 0, 0, 0, rod16)

  for (const side of [-1, 1]) {
    // The two outermost forks land under the end of the girder, not beyond it.
    const X = T.MathUtils.clamp(x + side * 4.6, -89.14, 89.14)
    const root = new T.Vector3(x, fork, z - 0.23)
    const eye = new T.Vector3(X, pin, 50)
    flangedBrace(b, root, eye, 0.56, paintedSteel, 1.31, 0.46)
    const yaw = Math.atan2(root.z - eye.z, eye.x - root.x)
    const run = Math.hypot(eye.x - root.x, eye.z - root.z)
    b.block(x, fork, root.z, run, pin - fork, 0.155, pale, paintedSteel, yaw, 0, 0, forkGusset)
    b.block(X, pin + 0.652, 50, 1.32, 0.178, 1.153, graphite, steel)
    // Paired clevis cheeks straddle the branch eye. The polished pin, keepers
    // and bosses are coaxial, with their ends visible from both approaches.
    b.pipe(X, pin, 49.708, X, pin, 50.292, 0.874, pale, paintedSteel, false, true)
    b.pipe(X, pin, 49.38, X, pin, 50.62, 0.327, 0xd6dada, steel, false, true)
    for (const s of [-1, 1]) {
      b.block(X, pin, 50 + s * 0.385, 1, 1, 0.156, 0x919ca0, paintedSteel, 0, 0, 0, clevis)
      b.pipe(X, pin, 50 + s * 0.451, X, pin, 50 + s * 0.536, 0.59, graphite, steel, false, true)
      b.pipe(X, pin, 50 + s * 0.526, X, pin, 50 + s * 0.567, 0.476, 0xb1b7b4, steel, false, true)
    }
  }
}

const anchorNut = new T.CylinderGeometry(0.5, 0.5, 1, 6)
const forkGusset = new T.ExtrudeGeometry(new T.Shape([
  new T.Vector2(0, -0.13), new T.Vector2(0.31, 0.31), new T.Vector2(0, 0.122),
]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
const cheek = new T.Shape()
cheek.moveTo(-0.486, 0.58)
cheek.lineTo(-0.407, 0)
cheek.absarc(0, 0, 0.407, Math.PI, Math.PI * 2, false)
cheek.lineTo(0.486, 0.58)
const clevis = new T.ExtrudeGeometry(cheek, { depth: 1, curveSegments: 10, bevelEnabled: false }).translate(0, 0, -0.5)

function gateBuildings(b: Batch) {
  const ivory = 0xd8d8cf,
    aluminum = 0xc9ced0
  const rng = random(607)
  const rooms = new T.MeshBasicMaterial({
    map: canvas(1024, 1024, (c) => {
      c.fillStyle = '#19222d'
      c.fillRect(0, 0, 1024, 1024)
      for (let j = 0; j < 8; j++) {
        let lit = false
        for (let i = 0; i < 16; i++) {
          const x = i * 64,
            y = j * 128
          if (i % 4 === 0 || rng() > 0.7) lit = rng() > 0.48
          const tint = rng() > 0.4 ? '#ffda9d' : '#d4e4ff'
          const g = c.createLinearGradient(x, y, x + 40, y + 96)
          g.addColorStop(0, lit ? tint : '#607385')
          g.addColorStop(0.24, lit ? '#ac9889' : '#2f475d')
          g.addColorStop(1, lit ? '#585665' : '#162537')
          c.fillStyle = g
          c.fillRect(x + 2, y + 1, 60, 100)
          if (lit) {
            c.fillStyle = tint
            c.fillRect(x + 4, y + 8, 56, 5)
            c.fillStyle = '#27243488'
            for (let k = 0; k < 3; k++) c.fillRect(x + 1 + 18 * k, y + 59 + rng() * 27, 13, 24)
          }
          c.fillStyle = '#1a223288'
          c.fillRect(x + 2, y + 27, 60, 3)
          c.fillRect(x + 2, y + 91, 60, 12)
        }
      }
    }),
  })
  rooms.map!.wrapT = T.RepeatWrapping
  rooms.customProgramCacheKey = () => 'osaka-station-room-rows'
  rooms.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
    #ifdef USE_INSTANCING
      vMapUv.y *= max(1.,floor(length(instanceMatrix[1].xyz)/4.46+.5))/8.;
    #endif`,
    )
  }
  function block(x0: number, x1: number, z0: number, z1: number, y: number, h: number, court = 0) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    const w = x1 - x0,
      d = z1 - z0
    b.block(x, y + h / 2, z, w, h, d, 0x566573)
    b.block(x, y + h, z, w + 0.58, 0.42, d + 0.58, ivory)
    const levels = Math.max(1, Math.round(h / 36)),
      rows = levels * Math.max(1, Math.round(h / (levels * 4.46)))
    for (const s of [-1, 1]) {
      const Z = z + s * (d / 2 + 0.038),
        X = x + s * (w / 2 + 0.038)
      for (let k = 0; k < levels; k++) {
        const Y = y + (h * (k + 0.5)) / levels
        const n = Math.ceil(w / 49)
        for (let i = 0; i < n; i++)
          b.wall(x0 + (w * (i + 0.5)) / n, Y, Z, w / n, h / levels, s < 0 ? Math.PI : 0, rooms)
        // galleryWall and the retail corner already supply the inner elevation.
        if (s !== court) b.wall(X, Y, z, d, h / levels, (s * Math.PI) / 2, rooms)
      }
      for (let j = 0; j < rows; j++) {
        const Y = y + ((j + 0.09) * h) / rows
        b.block(x, Y, Z, w - 0.032, 0.49, 0.57, j % 3 ? 0xa5a9a8 : ivory, steel)
      }
      for (let u = x0; u <= x1; u += 6) b.block(u, y + h / 2, Z, 0.19, h - 0.024, 0.73, ivory)
    }
  }
  // Carve out the 7F crosswalk shops, Phase 1 (3F–6F), Phase 2 (7F–9F), and the
  // dining/cinema floors. Across North Gate 3F–9F (y ∈ [11.28, 38.57]), replace solid
  // podium massing with thin exterior perimeter skins (0.36–0.56 m) so LUCUA 1100
  // (x ∈ [-119.0, -27.2], z ∈ [-103.2, -52.2]) and LUCUA East (NW x ∈ [20.2, 40.6],
  // z ∈ [-103.2, -52.2]; Main x ∈ [40.6, 115.8], z ∈ [-82.6, -52.2]) stay 100% hollow
  // inside while preserving every exterior silhouette and Atrium soffit.
  const skinCol = 0x566573
  function westSkinWall(x0: number, z0: number, z1: number, y: number, h: number) {
    const t = 0.56
    const d = z1 - z0
    const z = (z0 + z1) / 2
    b.block(x0 + t / 2, y + h / 2, z, t, h, d, skinCol)
    const levels = Math.max(1, Math.round(h / 36))
    for (let k = 0; k < levels; k++) {
      const Y = y + (h * (k + 0.5)) / levels
      b.wall(x0 - 0.038, Y, z, d, h / levels, -Math.PI / 2, rooms)
    }
  }
  function eastSkinWall(x1: number, z0: number, z1: number, y: number, h: number) {
    const t = 0.4
    const d = z1 - z0
    const z = (z0 + z1) / 2
    b.block(x1 - t / 2, y + h / 2, z, t, h, d, skinCol)
    const levels = Math.max(1, Math.round(h / 36))
    for (let k = 0; k < levels; k++) {
      const Y = y + (h * (k + 0.5)) / levels
      b.wall(x1 + 0.038, Y, z, d, h / levels, Math.PI / 2, rooms)
    }
  }
  // LUCUA 1100 (West Wing) 3F–9F hollow perimeter skins (y ∈ [11.28, 38.57])
  westSkinWall(-120, -104, -58.3, 11.28, 38.57 - 11.28)
  westSkinWall(-120, -58.3, -52, 17.78, 38.57 - 17.78)
  b.block(-73.2, (11.28 + 38.57) / 2, -103.52, 92.4, 38.57 - 11.28, 0.4, skinCol) // north backing (clear of westWall z=-103.75 & interior -103.2)
  b.block(-73.2, (17.78 + 38.57) / 2, -51.82, 92.4, 38.57 - 17.78, 0.36, skinCol) // 5F–9F south backing (clear of stationFronts -51.48 & interior -52.2)
  // LUCUA East (L-Shaped Wing) 3F–9F hollow perimeter skins (y ∈ [11.28, 38.57])
  b.block((19.93 + 41.0) / 2, (11.28 + 38.57) / 2, -103.52, 41.0 - 19.93, 38.57 - 11.28, 0.4, skinCol) // NW lobe north backing
  eastSkinWall(41.1, -103.32, -83.1, 11.28, 38.57 - 11.28) // NW lobe exposed east face (open south of z=-83.1 into Main Bar!)
  b.block((40.7 + 116.32) / 2, (11.28 + 38.57) / 2, -82.88, 116.32 - 40.7, 38.57 - 11.28, 0.36, skinCol) // Main Bar north backing
  // Main Bar east skin split around carillonLift 3F–9F carved lobby mouth (z ∈ [-75.7, -71.5])
  b.block(116.12, (11.28 + 38.57) / 2, (-82.7 + -75.7) / 2, 0.4, 38.57 - 11.28, 7.0, skinCol)
  b.block(116.12, (11.28 + 17.78) / 2, (-71.5 + -58.5) / 2, 0.4, 17.78 - 11.28, 13.0, skinCol)
  b.block(116.12, (17.78 + 38.57) / 2, (-71.5 + -52.0) / 2, 0.4, 38.57 - 17.78, 19.5, skinCol)
  // 5F–9F south backing split cleanly around 5F Afternoon Tea LOVE&TABLE Great Roof window (x∈[20.26,44.6], y∈[18.7,21.5])
  b.block((19.93 + 20.26) / 2, (17.78 + 38.57) / 2, -51.82, 20.26 - 19.93, 38.57 - 17.78, 0.36, skinCol)
  b.block((44.6 + 116.32) / 2, (17.78 + 38.57) / 2, -51.82, 116.32 - 44.6, 38.57 - 17.78, 0.36, skinCol)
  b.block((20.26 + 44.6) / 2, (17.78 + 18.7) / 2, -51.82, 44.6 - 20.26, 18.7 - 17.78, 0.36, skinCol)
  b.block((20.26 + 44.6) / 2, (21.5 + 38.57) / 2, -51.82, 44.6 - 20.26, 38.57 - 21.5, 0.36, skinCol)
  // 4F east-elbow upper seal above 3F East Sky Corridor soffit (y ∈ [16.36, 17.78], z = -65.25)
  b.block((19.93 + 55.6) / 2, (16.36 + 17.78) / 2, -65.25, 55.6 - 19.93, 17.78 - 16.36, 0.34, skinCol)
  // Exterior ivory cornice trim along exposed west & NW-east outer edges at y = 25.53 & y = 38.57
  for (const cy of [25.53, 38.57]) {
    b.block(-120.0, cy, -78.0, 0.58, 0.42, 52.58, ivory)
    b.block(41.1, cy, -93.6, 0.58, 0.42, 21.0, ivory)
  }
  block(-26.58, 19.54, -73, -52, 36.2, 2.37)
  block(-120, 116.22, -77.2, -50.06, 50.44, 15.34)
  block(-120, -86.2, -104, -76.98, 50.44, 1.41)
  block(-86.2, -32, -95.15, -77.18, 50.44, 5.58)
  block(-32, 18.18, -86.21, -77.18, 50.44, 5.58)
  block(20.62, 41.03, -105.91, -77.18, 44.85, 11.17)
  block(41.03, 116.23, -83.2, -77.18, 44.85, 11.17)
  // Phase 5: Replace South Gate 9F–13F solid podium blocks (y ∈ [30.0, 55.54]) with 0.40 m
  // thin exterior perimeter skins, underside step seal (y ∈ [29.88, 30.12]), outer cornice,
  // and 14F NW setback roof deck cap (y ∈ [55.56, 55.80], subtracting 13F→14F East well),
  // leaving 10F–13F interiors 100% hollow while preserving every exterior facade seam.
  {
    const upperY = 30.0
    const upperH = 25.54 // y ∈ [30.0, 55.54]
    const upperCy = upperY + upperH / 2 // 42.77
    const upperRows = Math.max(1, Math.round(upperH / 4.46)) // 6
    // West & East Wing North skins (z ∈ [56.0, 56.40]) + exterior trackside glazing, spandrels & mullions
    for (const [x0, x1] of [
      [-63.08, -18],
      [18, 58.29],
    ] as const) {
      const w = x1 - x0
      const cx = (x0 + x1) / 2
      b.block(cx, upperCy, 56.2, w, upperH, 0.4, skinCol)
      b.wall(cx, upperCy, 55.962, w, upperH, Math.PI, rooms)
      for (let j = 0; j < upperRows; j++) {
        const Y = upperY + ((j + 0.09) * upperH) / upperRows
        b.block(cx, Y, 55.962, w - 0.032, 0.49, 0.57, j % 3 ? 0xa5a9a8 : ivory, steel)
      }
      for (let u = x0; u <= x1; u += 6) b.block(u, upperCy, 55.962, 0.19, upperH - 0.024, 0.73, ivory)
    }
    // Central Recessed North skin (z ∈ [60.0, 60.40], full [-18.0, 18.0] backing sealing corner cheeks)
    // + exterior rooms, spandrels & mullions across [-17.91, 17.91]
    {
      const x0 = -17.91
      const x1 = 17.91
      const w = x1 - x0
      b.block(0, upperCy, 60.2, 36.0, upperH, 0.4, skinCol)
      b.wall(0, upperCy, 59.962, w, upperH, Math.PI, rooms)
      for (let j = 0; j < upperRows; j++) {
        const Y = upperY + ((j + 0.09) * upperH) / upperRows
        b.block(0, Y, 59.962, w - 0.032, 0.49, 0.57, j % 3 ? 0xa5a9a8 : ivory, steel)
      }
      for (let u = x0; u <= x1; u += 6) b.block(u, upperCy, 59.962, 0.19, upperH - 0.024, 0.73, ivory)
    }
    // Short side cheeks (x = ±18.2, z ∈ [56.40, 60.40] ONLY; open interior south of z = 60.40!)
    b.block(-18.2, upperCy, (56.4 + 60.4) / 2, 0.4, upperH, 60.4 - 56.4, skinCol)
    b.wall(-17.962, upperCy, (56.0 + 60.0) / 2, 60.0 - 56.0, upperH, Math.PI / 2, rooms)
    b.block(18.2, upperCy, (56.4 + 60.4) / 2, 0.4, upperH, 60.4 - 56.4, skinCol)
    b.wall(17.962, upperCy, (56.0 + 60.0) / 2, 60.0 - 56.0, upperH, -Math.PI / 2, rooms)
    // Thin horizontal underside seal (y ∈ [29.88, 30.12]) across [-18.0, 18.0] × [60.02, 63.40]
    // (closes Toki-no-Hiroba upward view step strictly above 8F ceiling 29.80 & lightbox 29.863)
    b.block(0, 30.0, (60.02 + 63.4) / 2, 36.0, 0.24, 63.4 - 60.02, skinCol)
    // West outer skin (x ∈ [-63.08, -62.68], z ∈ [56.40, 103.58]) + step seal joining westStone
    b.block(-62.88, upperCy, (56.4 + 103.58) / 2, 0.4, upperH, 103.58 - 56.4, skinCol)
    b.wall(-63.118, upperCy, (56.0 + 103.58) / 2, 103.58 - 56.0, upperH, -Math.PI / 2, rooms)
    b.block((-63.165 + -62.68) / 2, upperCy, 103.76, -62.68 - -63.165, upperH, 0.36, skinCol)
    // East outer skin (x ∈ [57.89, 58.29], z ∈ [56.40, 97.41]) + return seal joining corner()
    b.block(58.09, upperCy, (56.4 + 97.41) / 2, 0.4, upperH, 97.41 - 56.4, skinCol)
    b.wall(58.328, upperCy, (56.0 + 97.41) / 2, 97.41 - 56.0, upperH, Math.PI / 2, rooms)
    b.block((58.29 + 59.13) / 2, upperCy, 97.21, 59.13 - 58.29, upperH, 0.4, skinCol)
    // Roof deck cap at y ∈ [55.56, 55.80] (strictly above 13F ceiling 55.54 & below 14F soffit 55.84),
    // sealing the 14F NW setback while subtracting the 13F→14F East escalator well [18.20, 29.42] × [76.80, 80.76]
    const roofCaps = [
      { x0: -63.08, x1: -18, z0: 56, z1: 96.17 },
      { x0: -18, x1: 18, z0: 60, z1: 96.17 },
      ...subtractBoxes(
        { x0: 18, x1: 58.29, z0: 56, z1: 96.17 },
        [{ x0: 18.2, x1: 29.42, z0: 76.8, z1: 80.76 }],
      ),
    ]
    for (const r of roofCaps) {
      b.block((r.x0 + r.x1) / 2, 55.68, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.24, r.z1 - r.z0, ivory)
    }
    // Outer perimeter ivory cornice trim (y ∈ [55.52, 55.80], disjoint by 0.01 m from roof deck cap)
    for (const [cx0, cx1, cz0, cz1] of [
      [-63.37, -17.71, 55.71, 55.99],
      [17.71, 58.58, 55.71, 55.99],
      [-17.7, 17.7, 59.71, 59.99],
      [-17.99, -17.71, 56.0, 59.7],
      [17.71, 17.99, 56.0, 59.7],
      [-63.37, -63.09, 56.0, 103.58],
      [58.3, 58.58, 56.0, 97.41],
    ] as const) {
      b.block((cx0 + cx1) / 2, 55.66, (cz0 + cz1) / 2, cx1 - cx0, 0.28, cz1 - cz0, ivory)
    }
  }
  // Phase 4: Replace South Gate 6F–8F (y ∈ [17.78, 30.0]) with 0.40 m thin exterior
  // perimeter skins (zero interior walls/rooms/mullions at z=96.17 or x=±18 south of z=63.36).
  {
    const midY = 17.78
    const midH = 30 - midY // 12.22 m (y ∈ [17.78, 30.0])
    const midCy = midY + midH / 2 // 23.89
    const midRows = Math.max(1, Math.round(midH / 4.46))
    // North skins (z ∈ [56.0, 56.40]) + exterior trackside glazing, spandrels & mullions
    for (const [x0, x1] of [
      [-63.08, -18],
      [18, 58.29],
    ] as const) {
      const w = x1 - x0
      const cx = (x0 + x1) / 2
      b.block(cx, midCy, 56.2, w, midH, 0.4, skinCol)
      b.wall(cx, midCy, 55.962, w, midH, Math.PI, rooms)
      for (let j = 0; j < midRows; j++) {
        const Y = midY + ((j + 0.09) * midH) / midRows
        b.block(cx, Y, 55.962, w - 0.032, 0.49, 0.57, j % 3 ? 0xa5a9a8 : ivory, steel)
      }
      for (let u = x0; u <= x1; u += 6) b.block(u, midCy, 55.962, 0.19, midH - 0.024, 0.73, ivory)
    }
    // Toki-no-Hiroba flanking skins (z ∈ [56.40, 63.36] ONLY; open interior south of z=63.36)
    b.block(-18.2, midCy, (56.4 + 63.36) / 2, 0.4, midH, 63.36 - 56.4, skinCol)
    b.wall(-17.962, midCy, (56.0 + 63.36) / 2, 63.36 - 56.0, midH, Math.PI / 2, rooms)
    b.block(18.2, midCy, (56.4 + 63.36) / 2, 0.4, midH, 63.36 - 56.4, skinCol)
    b.wall(17.962, midCy, (56.0 + 63.36) / 2, 63.36 - 56.0, midH, -Math.PI / 2, rooms)
    // West outer skin (x ∈ [-63.08, -62.68], z ∈ [56.40, 103.58]) + step seal joining westStone
    b.block(-62.88, midCy, (56.4 + 103.58) / 2, 0.4, midH, 103.58 - 56.4, skinCol)
    b.wall(-63.118, midCy, (56.0 + 103.58) / 2, 103.58 - 56.0, midH, -Math.PI / 2, rooms)
    b.block((-63.165 + -62.68) / 2, midCy, 103.76, -62.68 - -63.165, midH, 0.36, skinCol)
    // East outer skin (x ∈ [57.89, 58.29], z ∈ [56.40, 97.41]) + return seal joining corner()
    b.block(58.09, midCy, (56.4 + 97.41) / 2, 0.4, midH, 97.41 - 56.4, skinCol)
    b.wall(58.328, midCy, (56.0 + 97.41) / 2, 97.41 - 56.0, midH, Math.PI / 2, rooms)
    b.block((58.29 + 59.13) / 2, midCy, 97.21, 59.13 - 58.29, midH, 0.4, skinCol)
  }
  // Exact 3F Sky Corridor walk-through portal openings along z = -58.3 (matching skyCorridorArt.ts)
  const north3fPortals: readonly (readonly [number, number])[] = [
    [-108.1, -104.9],
    [-41.8, -38.6],
    [67.7, 70.9],
    [84.4, 87.6],
    [101.0, 104.2],
  ]
  for (const sign of [-1, 1]) {
    const end = sign < 0 ? 120 : 62.6,
      z = sign < 0 ? -58.3 : 56,
      depth = sign < 0 ? 14.0 : 20.38
    for (const [a, c] of [
      [-end, sign < 0 ? -26.4 : -12.4],
      [sign < 0 ? 55.6 : 6.4, end],
    ]) {
      const x = (a + c) / 2,
        len = c - a
      if (sign > 0) {
        // South Gate 3F trackside wings: thin 0.34 m north exterior skin at z=56.05
        // (z∈[56.05, 56.39]), keeping exterior mullions/glow/fascia intact while
        // hollowing z∈[56.5, 74.5] for the twin Daimaru 3F north vestibules.
        b.block(x, 14.53, z + 0.22, len, 6.5, 0.34, 0x303c46, steel)
        if (a < 0) {
          // Outer west exterior return at x=-62.43 (strictly west of 3F West North-Vestibule x=-58.0)
          b.block(a + 0.17, 14.53, (56.4 + 73.98) / 2, 0.34, 6.5, 73.98 - 56.4, 0x303c46, steel)
        } else {
          // Non-walkable east exterior stub beyond x=52.0 (East North-Vestibule ends at x=51.4)
          b.block((52.02 + c) / 2, 14.53, (56.4 + z + depth + 0.05) / 2, c - 52.02, 6.5, z + depth + 0.05 - 56.4, 0x303c46, steel)
        }
        b.block(x, 16.38, z, len, 0.229, 0.326, 0xc29877, glow)
        b.block(x, 12, z, len, 0.68, 0.84, ivory)
        // Finished ivory underside soffit cladding & transverse steel ribs under both
        // South Gate 3F trackside cantilever wings (z ∈ [56.41, 61.20]) facing Platform 1.
        const wingX0 = a < 0 ? -62.24 : 6.0
        const wingX1 = a < 0 ? -12.0 : 52.0
        const wingCx = (wingX0 + wingX1) / 2
        const wingW = wingX1 - wingX0
        b.block(wingCx, 11.65, (56.41 + 61.2) / 2, wingW, 0.26, 61.2 - 56.41, ivory)
        b.block(wingCx, 11.505, 57.6, wingW - 0.4, 0.03, 0.12, 0xffefd7, glow)
        for (let u = wingX0 + 1.36; u < wingX1 - 0.4; u += 2.72) {
          b.block(u, 11.49, (56.45 + 61.15) / 2, 0.12, 0.08, 61.15 - 56.45, 0x645e59, steel)
        }
        for (let u = a; u < c; u += 2.72) b.block(u, 14.78, z, 0.116, 5.9, 0.41, aluminum, steel)
      } else {
        // North Gate 3F–4F: thin 0.34 m south exterior skin at z = -58.33, hollowed
        // behind z = -58.5 and split across the 5 walk-through 3F Sky Corridor portals.
        const cuts = north3fPortals.filter(([p0, p1]) => p1 > a && p0 < c)
        const solidSegs: [number, number][] = []
        let cur = a
        for (const [p0, p1] of cuts) {
          if (p0 > cur) solidSegs.push([cur, p0])
          cur = Math.max(cur, p1)
        }
        if (cur < c) solidSegs.push([cur, c])
        // Continuous sill (y ∈ [11.28, 11.98]) and upper 4F facade (y ∈ [14.68, 17.78])
        b.block(x, 11.63, -58.33, len, 0.7, 0.34, 0x303c46, steel)
        b.block(x, (14.68 + 17.78) / 2, -58.33, len, 17.78 - 14.68, 0.34, 0x303c46, steel)
        b.block(x, 16.38, z, len, 0.229, 0.326, 0xc29877, glow)
        // Lower 3F facade band (y ∈ [11.98, 14.68]) & ivory fascia split cleanly around portals
        for (const [s0, s1] of solidSegs) {
          const sx = (s0 + s1) / 2
          const sw = s1 - s0
          b.block(sx, (11.98 + 14.68) / 2, -58.33, sw, 14.68 - 11.98, 0.34, 0x303c46, steel)
          b.block(sx, 12, z, sw, 0.68, 0.84, ivory)
        }
        for (let u = a; u < c; u += 2.72) {
          const inPortal = cuts.some(([p0, p1]) => u > p0 - 0.12 && u < p1 + 0.12)
          if (inPortal) {
            b.block(u, (14.68 + 17.73) / 2, z, 0.116, 17.73 - 14.68, 0.41, aluminum, steel)
          } else {
            b.block(u, 14.78, z, 0.116, 5.9, 0.41, aluminum, steel)
          }
        }
      }
    }
  }
  // Eave supports stay outside the swept envelope of the nearest train.
  const { paintedSteel } = jrPbr()
  for (let x = -88; x <= 88; x += 11) {
    b.block(x, roofY(-50) - 4.51, -51.5, 2.29, 1, 3.92, ivory, paintedSteel)
    if (Math.abs(x) <= 11) continue
    southRoofSupport(b, x)
    // Horizontal longitudinal wind tie-beam linking adjacent giant south columns.
    b.block(x, 16.4, 52.4, 1.44, 1.12, 1.38, 0x525b62, paintedSteel)
    if (x < 88 && Math.abs(x + 11) > 11) {
      b.block(x + 5.5, 16.4, 52.4, 9.6, 0.88, 0.64, ivory, paintedSteel)
    }
    // Giant architectural rainwater downspout swept from the south eave trough down the column cheek.
    const dsX = x + 0.78
    // At the east end the short fork occupies the usual outlet position.
    const outlet = x === 88 ? x - 0.78 : dsX
    b.pipe(outlet, roofY(50) + 0.05, 50.51, outlet, roofY(50) - 4.84, 50.27, 0.34, 0x8c969c, steel, false, true)
    b.block(outlet, roofY(50) - 4.86, 50.06, 1.06, 0.44, 0.82, 0x626c72, steel)
    b.pipe(outlet, roofY(50) - 5.04, 50.2, dsX, 21.55, 52.4, 0.34, 0x8c969c, steel, false, true)
    b.pipe(dsX, 21.55, 52.4, dsX, 6.46, 52.4, 0.34, 0x8c969c, steel, false, true)
    for (const cy of [9.2, 12.6, 16.0, 19.4]) {
      b.block(dsX - 0.16, cy, 52.4, 0.56, 0.16, 0.44, 0x363e44, steel)
    }
    b.block(dsX, 6.26, 52.4, 0.56, 0.52, 0.56, 0x4c545a, steel)
    // High-visibility railside steel crash guard cage (z = 51.44..53.36).
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.block(x + sx * 1.1, 7.36, 52.4 + sz * 0.94, 0.13, 0.92, 0.13, 0x282e33, steel)
      }
      for (const gy of [7.14, 7.66]) {
        b.block(x + sx * 1.1, gy, 52.4, 0.082, 0.082, 1.82, 0xeeb822, steel)
      }
    }
    for (const gy of [7.14, 7.66]) {
      b.block(x, gy, 51.46, 2.12, 0.082, 0.082, 0xeeb822, steel)
    }
  }
  b.block(0, roofY(50) - 4.47, 50, 180, 0.74, 1.8, ivory, paintedSteel)
  // Soffits above the 2F retail galleries; open at the central escalator bay.
  // Extend LUCUA 1100 west soffit south to z=-60.0 so the entire 2F south promenade
  // and northWest storefront gap seal cleanly, punching lucua1100Soffit2Cuts
  // (2F->3F well + Central & West 吹抜 voids). South Gate 2F is lined by southGate.ts
  // below southElevation.ts (y=11.29), so no duplicate [-65,52,89,30] slab is needed.
  const subtractZSpans = (z0: number, z1: number, cuts: readonly [number, number][]) => {
    let spans: [number, number][] = [[z0, z1]]
    for (const [c0, c1] of cuts) {
      const next: [number, number][] = []
      for (const [s0, s1] of spans) {
        if (s1 <= c0 || s0 >= c1) {
          next.push([s0, s1])
        } else {
          if (s0 < c0) next.push([s0, c0])
          if (s1 > c1) next.push([c1, s1])
        }
      }
      spans = next
    }
    return spans
  }
  for (const [a, c, z, depth] of [
    [-120, -26.6, -82.0, 44.0],
    [19.8, 41.1, -91, 26],
    [41.1, 124.5, -81.82, 7.65],
  ]) {
    const x = (a + c) / 2
    const soffitCuts = a === -120 ? lucua1100Soffit2Cuts : []
    if (soffitCuts.length) {
      const tiles = subtractBoxes(
        { x0: a + 0.02, x1: c - 0.02, z0: z - (depth - 0.04) / 2, z1: z + (depth - 0.04) / 2 },
        soffitCuts,
      )
      for (const t of tiles)
        b.block((t.x0 + t.x1) / 2, 11.57, (t.z0 + t.z1) / 2, t.x1 - t.x0, 0.63, t.z1 - t.z0, ivory)
    } else {
      b.block(x, 11.57, z, c - a - 0.04, 0.63, depth - 0.04, ivory)
    }
    const narrowWalkway = depth < 12
    if (narrowWalkway) {
      // Sheltered inner half of the 2F North Connecting Walkway (z ∈ [-85.23, -82.06]):
      // hang the finished ivory soffit, transverse steel ribs, and linear warm downlights
      // cleanly at y = 10.78..10.95 below northElevation's 3F backing slab (y0 = 10.98)
      // and behind the outer 3F fascia beam (z = -85.51, y0 = 10.73), while keeping
      // LUCUA East's indoor 2F ceiling (z > -82.05) completely untouched.
      const extZ = -83.645
      const extDepth = 3.17
      b.block(x, 10.92, extZ, c - a - 0.04, 0.06, extDepth, ivory)
      b.block(a + 0.04, 11.0, extZ, 0.08, 0.24, extDepth, 0x645e59, steel)
      for (let u = a + 1; u < c; u += 3) {
        b.block(u, 10.835, extZ, 0.133, 0.11, extDepth - 0.06, 0x645e59, steel)
        if (u < c - 1) {
          b.block(u + 0.28, 10.845, extZ, 0.122, 0.06, 2.6, 0xffefd7, glow)
        }
      }
      continue
    }
    const lightRows = depth > 40 ? [-17, -9, -1, 6.5, 12.5] : depth > 30 ? [-11, -3, 5, 12.5] : [-8, 0, 8]
    const ribHalfD = (depth - 0.07) / 2
    for (let u = a + 1; u < c; u += 3) {
      if (soffitCuts.length) {
        const ribCuts = soffitCuts
          .filter((cut) => u + 0.28 > cut.x0 && u - 0.28 < cut.x1)
          .map((cut): [number, number] => [cut.z0 - 0.28, cut.z1 + 0.28])
        for (const [rz0, rz1] of subtractZSpans(z - ribHalfD, z + ribHalfD, ribCuts)) {
          if (rz1 - rz0 > 0.12) b.block(u, 11.185, (rz0 + rz1) / 2, 0.133, 0.21, rz1 - rz0, 0x645e59, steel)
        }
      } else {
        b.block(u, 11.185, z, 0.133, 0.21, depth - 0.07, 0x645e59, steel)
      }
      if (u < c - 1)
        for (const dz of lightRows) {
          const lx = u + 0.28
          const lz = z + dz
          if (soffitCuts.length) {
            const lightCuts = soffitCuts
              .filter((cut) => lx + 0.28 > cut.x0 && lx - 0.28 < cut.x1)
              .map((cut): [number, number] => [cut.z0 - 0.28, cut.z1 + 0.28])
            for (const [lz0, lz1] of subtractZSpans(lz - 5.65 / 2, lz + 5.65 / 2, lightCuts)) {
              if (lz1 - lz0 > 0.4) b.block(lx, 11.194, (lz0 + lz1) / 2, 0.122, 0.096, lz1 - lz0, 0xffefd7, glow)
            }
          } else {
            b.block(lx, 11.194, lz, 0.122, 0.096, 5.65, 0xffefd7, glow)
          }
        }
    }
  }
  // Hollowed South Gate 3F podium exterior perimeter skins (0.36 m thick, y∈[11.51,17.89]):
  // replaces solid [-65,52]×[74,104] block so Daimaru 3F Main Floor, twin North-Vestibules
  // (x∈[-58,-12] & [6,51.4]) and South Expansion Wing (x∈[-48.4,19.2]) are 100% hollow inside.
  b.block(-64.82, 14.7, 89, 0.36, 6.38, 30, 0x44454b) // West skin (x∈[-65.00,-64.64])
  b.block(-63.62, 14.7, 74.18, 2.0, 6.38, 0.36, 0x44454b) // West trackside step seal (x∈[-64.62,-62.62])
  b.block(51.82, 14.7, (56.4 + 104) / 2, 0.36, 6.38, 104 - 56.4, 0x44454b) // East skin (x∈[51.64,52.00], z∈[56.4,104])
  b.block((-64.62 + -48.9) / 2, 14.7, 103.82, -48.9 - -64.62, 6.38, 0.36, 0x44454b) // South-West skin outside South Wing
  b.block((19.74 + 51.62) / 2, 14.7, 103.82, 51.62 - 19.74, 6.38, 0.36, 0x44454b) // South-East skin outside South Wing
  b.finish()
}

function cafe(b: Batch) {
  const walnut = 0x774b35,
    cream = 0xe6d8bb,
    bronze = 0x40372e
  const { z } = kiosk
  const fascia = new T.MeshBasicMaterial({
    map: canvas(1024, 128, (c) => {
      const gold = c.createLinearGradient(0, 0, 0, 128)
      gold.addColorStop(0, '#a86b24')
      gold.addColorStop(0.28, '#efbf6b')
      gold.addColorStop(1, '#dd9640')
      c.fillStyle = gold
      c.fillRect(0, 0, 1024, 128)
      for (const x of [39, 912])
        for (const [i, color] of ['#1c7555', '#fff', '#c71b24'].entries()) {
          c.fillStyle = color
          c.fillRect(x + i * 24, 40, 24, 48)
        }
      c.font = 'bold 80px Georgia,serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#55281c'
      c.fillText('Bar  DEL SOLE', 512, 72)
    }),
  })
  contact(b, 13.7, 18, z, 9.8, 13.9)
  // Work aisle behind a thin west counter, with closed north and south returns.
  b.block(13.264, 18.52, z, 0.778, 1.04, 9.62, walnut)
  b.block(13.254, 19.07, z, 0.891, 0.11, 9.72, cream)
  for (const side of [-1,1]) b.block(15.065,18.529,z+4.759*side,2.944,1.049,0.118,0x697775,steel)
  b.block(16.495,18.521,z,0.174,1.042,9.665,bronze,steel)
  b.block(16.023,19.047,z,0.965,0.103,9.418,cream,steel)
  b.block(16.52, 20.14, z, 0.24, 2.15, 9.59, bronze)
  b.block(14.13, 21.46, z, 4.98, 0.71, 9.98, bronze, steel)
  b.block(14.13, 21.102, z, 4.95, 0.047, 9.95, 0xba794a)
  b.block(11.664, 21.106, z, 0.062, 0.043, 9.7, warm, glow)
  b.block(14.13, 21.836, z, 5.01, 0.056, 10, cream, steel)
  b.block(14.702, 22.304, z, 3.49, 0.941, 8.56, 0x37302e, steel)
  const coffee = lettering('Caffè', '', '#ffd886')
  const menu = new T.MeshBasicMaterial({
    map: canvas(512, 704, (c) => {
      c.fillStyle = '#2d3631'
      c.fillRect(0, 0, 512, 704)
      c.strokeStyle = '#d4bb81'
      c.lineWidth = 3
      c.strokeRect(11, 11, 490, 682)
      label(c, 'DEL SOLE', 256, 84, 71, '#f4cc80', 700, 'center')
      c.fillStyle = '#efc369'
      c.fillRect(53, 145, 406, 3)
      for (const [i, [en, jp]] of [
        ['Espresso', 'エスプレッソ'],
        ['Cappuccino', 'カプチーノ'],
        ['Panino', 'パニーノ'],
        ['Gelato', 'ジェラート'],
      ].entries()) {
        label(c, en, 53, 202 + i * 125, 46, '#fbefd0', 500)
        label(c, jp, 453, 257 + i * 125, 32, '#ded6bd', 500, 'right')
      }
    }),
  })
  b.block(16.224, 20.062, z, 0.213, 1.74, 1.216, walnut)
  b.wall(16.114, 20.062, z, 1.117, 1.536, -Math.PI / 2, menu)
  for (let j = 0; j < 64; j++)
    b.block(12.939, 22.293, z - 4.21 + j * 0.134, 0.067, 0.902, 0.041, 0x5d4637, steel)
  for (const s of [-1, 1]) {
    const Z = z + s * 4.76,
      yaw = s > 0 ? 0 : Math.PI
    if(s<0)b.wall(14.15, 21.46, z + s * 5.002, 4.94, 0.616, yaw, fascia)
    b.wall(14.63, 22.24, z + s * 4.338, 2.91, 0.63, yaw, coffee)
    b.block(14.7 + 0.86 * s, 23.051, z, 1.9, 0.091, 8.69, 0x423630, steel, 0, 0, -s * 0.29)
    for (let j = 0; j < 24; j++)
      b.block(13.01 + j * 0.147, 22.293, z + 4.283 * s, 0.045, 0.916, 0.042, 0x5d4637, steel)
    b.block(14.74, 20.1, Z, 3.53, 2.06, 0.076, 0x8eabb1, glass)
    if(s<0) {
      b.block(14.74,19.691,Z+s*0.125,0.859,1.196,0.091,bronze,steel)
      b.wall(14.74,19.691,Z+s*0.174,0.804,1.106,yaw,menu)
    }
    b.block(13.04, 20.1, Z, 0.1, 2.06, 0.111, bronze, steel)
    b.block(15.93, 20.983, z + 2.473 * s, 0.21, 0.103, 4.293, 0xffeebc, glow)
    b.block(16.337, 20.077, z + 2.724 * s, 0.067, 1.885, 3.98, 0x93613e, glow)
    for (const h of [19.44, 19.96, 20.48]) {
      b.block(16.146, h, z + 2.91 * s, 0.59, 0.062, 3.6, walnut)
      b.block(15.932, h - 0.04, z + 2.91 * s, 0.08, 0.025, 3.5, warm, glow)
      for (let k = 0; k < 12; k++) {
        const x = 16.023,
          p = z + s * (1.42 + k * 0.274)
        b.pipe(x, h + 0.033, p, x, h + 0.32, p, 0.131, k % 3 === 0 ? 0x9a692b : 0x465e45, steel)
        b.pipe(x, h + 0.13, p, x, h + 0.217, p, 0.135, cream)
      }
    }
  }
  for (const Z of [z - 3.51, z - 1.786, z, z + 1.786, z + 3.51]) {
    b.pipe(13.19, 20.61, Z, 13.19, 21.1, Z, 0.023, bronze, steel)
    b.dot(13.19, 20.524, Z, 0.247, 0.237, 0.247, 0xffcf7b, glow)
    b.pipe(13.19, 20.59, Z, 13.19, 20.66, Z, 0.272, bronze, steel)
  }
  for (let i = 0; i < 61; i++)
    b.block(12.874, 18.51, z - 4.716 + i * 0.157, 0.056, 0.96, 0.121, i % 3 ? 0x986343 : 0xb07451)
  b.block(12.847, 18.142, z, 0.056, 0.035, 9.59, 0xffcd82, glow)
  b.block(13.26, 19.466, z - 2, 0.58, 0.66, 1.49, steelGray, steel)
  b.block(13.26, 19.644, z - 2, 0.63, 0.192, 1.51, dark, steel)
  for (let k = 0; k < 6; k++) {
    const Z = z - 2.535 + 0.214 * k
    b.pipe(13.21, 19.812, Z, 13.21, 19.908, Z, 0.128, cream)
    b.pipe(13.21, 19.903, Z, 13.21, 19.918, Z, 0.107, 0x7c5a3f)
    b.block(12.931, 19.655, Z, 0.034, 0.041, 0.109, k % 2 ? cream : 0x688376, glow)
  }
  b.block(13.36, 19.485, z + 2, 0.71, 0.7, 2.5, 0xaccdcc, glass)
  for (const h of [19.19, 19.498, 19.805]) {
    b.block(13.36, h, z + 2, 0.71, 0.047, 2.5, cream)
    if (h < 19.7)
      for (let k = 0; k < 6; k++)
        b.dot(13.31, h + 0.086, z + 1 + 0.4 * k, 0.29, 0.151, 0.224, 0xd39b59, solid, true)
  }
}

function lamps(b: Batch) {
  const pennant = new T.MeshBasicMaterial({
    map: canvas(216, 432, (c) => {
      c.fillStyle = '#edeae5'
      c.fillRect(0, 0, 216, 432)
      c.beginPath()
      c.arc(108, 107, 41, 0, Math.PI * 2)
      c.fillStyle = '#f4d52e'
      c.strokeStyle = '#353438'
      c.lineWidth = 11
      c.fill()
      c.stroke()
      for (const [i, line] of ['O S A K A', 'S T A T I O N', 'C I T Y'].entries())
        label(c, line, 108, 223 + i * 55, 29, '#2a2c32', 700, 'center', 173)
    }),
  })
  const winterPennant = new T.MeshBasicMaterial({
    toneMapped: false,
    map: canvas(216, 432, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 432)
      g.addColorStop(0, '#1e1630')
      g.addColorStop(0.52, '#3a1b2d')
      g.addColorStop(1, '#1d1429')
      c.fillStyle = g
      c.fillRect(0, 0, 216, 432)
      c.strokeStyle = '#f0ca72'
      c.lineWidth = 6
      c.strokeRect(10, 10, 196, 412)
      c.fillStyle = '#ffe599'
      c.beginPath()
      c.arc(108, 92, 26, 0, Math.PI * 2)
      c.fill()
      label(c, 'TWILIGHT', 108, 178, 30, '#ffdf92', 800, 'center', 180)
      label(c, 'FANTASY', 108, 222, 30, '#ffdf92', 800, 'center', 180)
      label(c, '2026', 108, 274, 40, '#fff7dc', 800, 'center', 170)
      label(c, 'MIRACLE', 108, 336, 22, '#ffd0e0', 650, 'center', 176)
      label(c, 'CHRISTMAS', 108, 370, 22, '#ffd0e0', 650, 'center', 176)
    }),
  })
  const lantern = new T.CylinderGeometry(0.44, 0.34, 1, 12)
  const cap = new T.CylinderGeometry(0.25, 0.5, 1, 12)
  const flares: Flare[] = []
  for(const {x,z} of plazaLamps){
    const s = Math.sign(x)
    const banner = Math.abs(Math.round((z + 33) / 6)) % 2 === 1 ? winterPennant : pennant
    contact(b, x, 18, z, 1.61, 1.42)
    b.pipe(x, 18, z, x, 20.97, z, 0.149, 0xcbd1d1, steel)
    for (const h of [18.086, 18.22, 20.51, 20.62])
      b.pipe(x, h - 0.056, z, x, h + 0.056, z, h < 18.2 ? 0.387 : 0.263, steelGray, steel)
    b.block(x, 20.854, z, 0.45, 0.38, 0.45, 0xffedc7, glow, 0, 0, 0, lantern)
    flares.push([x, 20.854, z, 1.56, 1.72, 0xffd794])
    b.block(x, 21.104, z, 0.508, 0.153, 0.508, 0x596267, steel, 0, 0, 0, cap)
    for (const u of [-0.185, 0.185]) b.pipe(x + u, 20.66, z, x + u, 21.071, z, 0.037, steelGray, steel)
    for (const y of [19.469, 20.354]) b.pipe(x, y, z, x + s * 0.538, y, z, 0.046, 0xa8b1b9, steel)
    for (const d of [-1, 1])
      b.wall(x + s * 0.31, 19.91, z + d * 0.011, 0.403, 0.839, d < 0 ? Math.PI : 0, banner)
  }
  lightFlares(b.parent, 'Toki terrace flares', flares, 120)
}

function tokiDetails(b: Batch) {
  for (let k = -3; k <= 3; k++) b.block(5.2 * k, 18.011, 0, 0.393, 0.007, 82.96, 0xe7e4db)
  for (let z = -39; z <= 39; z += 6) b.block(0, 18.014, z, 36.95, 0.007, 0.393, 0xe7e4db)
  for (const s of [-1, 1]) {
    for (let z = -41; z < 41.5; z += 0.9) b.block(s * 17.09, 18.012, z, 2.4, 0.007, 0.249, 0x9ca1a4)
    b.block(18.38 * s, 18.096, 0, 0.26, 0.18, 82.98, 0x555d61, steel)
    b.block(18.452 * s, 18.934, 0, 0.105, 0.107, 82.98, 0xc6cdd0, steel)
    for (let z = -41; z < 41.5; z += 2) b.block(18.432 * s, 18.61, z, 0.104, 1.07, 0.083, 0x9eaaac, steel)
  }
  lamps(b)
  const rng = random(742)
  const {
    mat: winterMat,
    trees: winterTrees,
    lights: winterLights,
    lightMat: winterLightMat,
    grass: winterGrass,
    shrubbery: winterShrub,
  } = greeneryKit(b.parent)
  const { architecturalWood, flamedGranite } = jrPbr()
  for(const [idx,{x,z}] of tokiPlanterBenches.entries()) {
    const s=Math.sign(x)
    contact(b, x, 18, z, 4, 6.6)
    b.block(x, 18.21, z, 1.89, 0.42, 3.91, 0x705f5e, flamedGranite)
    b.block(x + s * 0.28, 18.612, z, 1.39, 0.49, 3.89, 0x929fc1, architecturalWood)
    b.block(x + s * 0.28, 18.827, z, 1.43, 0.054, 3.96, 0xb0a083, steel)
    b.block(x + s * 0.28, 18.86, z, 1.24, 0.03, 3.68, 0x332b22)
    b.block(x - s * 0.952, 18.258, z, 0.066, 0.042, 3.76, warm, glow)
    for (let k = 0; k < 22; k++)
      b.block(x - s * 0.697, 18.456, z - 1.86 + k * 0.177, 0.592, 0.082, 0.159, k % 3 ? 0xcca596 : 0xe3cbd9, architecturalWood)
    const treeScale = 0.27 + rng() * 0.04
    const kind = idx % 2 === 0 ? 0 : 3
    const treeYaw = rng() * 6.28
    b.block(
      x + s * 0.3,
      18.86,
      z,
      treeScale * 0.58,
      treeScale,
      treeScale * 0.58,
      kind === 0 ? 0xd9e8c5 : 0xf6ebd4,
      winterMat,
      treeYaw,
      0,
      0,
      winterTrees[kind],
    )
    // Twilight Fantasy 2026 warm gold illumination on Toki-no-Hiroba winter trees
    b.block(
      x + s * 0.3,
      18.86,
      z,
      treeScale * 0.58,
      treeScale,
      treeScale * 0.58,
      0xfff4d6,
      winterLightMat,
      treeYaw,
      0,
      0,
      winterLights[kind],
    )
    for (let i = 0; i < 12; i++) {
      const reed = i % 4 === 0
      const sc = 0.44 + rng() * 0.26
      b.block(
        x + s * 0.28 + (rng() - 0.5) * 0.72,
        18.86,
        z + ((i + 0.5) / 12 - 0.5) * 3.35,
        sc,
        reed ? sc * 0.92 : sc * 0.72,
        sc,
        reed ? 0xcab677 : 0x9fb578,
        winterMat,
        rng() * 6.28,
        0,
        0,
        reed ? winterGrass : winterShrub,
      )
    }
  }
  b.finish(74)
  cafe(b)
  b.finish(74)
}

// LUCUA osaka CHRISTMAS 2026 (2026-11-04 to 12-25, sunset-23:00):
// Iconic ~24 m illuminated Christmas tree mounted on LUCUA Osaka's east curtain wall (x = 127.64, facing Carillon Plaza & LINKS).
function lucuaWallTree(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'LUCUA 24m Christmas Tree'
  scene.add(g)
  const b = new Batch(g)
  const x = 127.64
  const cz = -67.36
  // Illuminated header bar beneath tree base (y = 12.1 m, cleanly clearing the 127.49 m facade piers)
  b.block(x - 0.04, 12.1, cz, 0.08, 1.04, 10.6, 0x2a1822, steel)
  b.wall(
    x + 0.02,
    12.1,
    cz,
    10.4,
    0.94,
    Math.PI / 2,
    signMaterial(
      'lucua-christmas-2026-wall',
      10.4,
      0.94,
      (c, w, h) => {
        c.fillStyle = '#251420'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#e8c474'
        c.fillRect(0, 0, w, 6)
        c.fillRect(0, h - 6, w, 6)
        label(c, 'LUCUA osaka  CHRISTMAS 2026', w * 0.5, h * 0.42, h * 0.37, '#ffdf9e', 800, 'center', w * 0.92)
        label(c, '2026.11.4 – 12.25   ·   24m ILLUMINATION TREE', w * 0.5, h * 0.79, h * 0.21, '#ffd4e4', 620, 'center', w * 0.92)
      },
      { pxPerMeter: 140, lit: true, name: 'LUCUA Christmas 2026 banner', theme: 'lucua', role: 'fascia' },
    ),
  )
  // 14 sweeping golden champagne & rose chevron tree tiers rising 24 m (y = 13.0 -> 35.6 m)
  b.pipe(x - 0.02, 12.8, cz, x - 0.02, 35.9, cz, 0.09, 0x735b3a, steel)
  for (let tier = 0; tier < 14; tier++) {
    const f = tier / 13
    const yBase = 13.0 + tier * 1.66
    const halfW = 7.6 * (1 - f * 0.87)
    const tipY = yBase + 1.18 - f * 0.35
    for (const s of [-1, 1]) {
      b.pipe(x, tipY, cz, x, yBase, cz + s * halfW, 0.105, 0xe8c474, steel)
      b.pipe(x + 0.05, tipY - 0.04, cz, x + 0.05, yBase - 0.04, cz + s * halfW, 0.068, tier % 3 === 0 ? 0xff9ec4 : 0xffe8a6, glow)
    }
    b.pipe(x + 0.04, yBase, cz - halfW, x + 0.04, yBase, cz + halfW, 0.052, 0xfff0c2, glow)
  }
  // Radiant 2.5 m LUCUA starburst finial at y = 36.5 m
  b.block(x + 0.05, 36.5, cz, 0.14, 2.45, 0.26, 0xfff0b2, glow)
  b.block(x + 0.08, 36.5, cz, 0.14, 0.26, 2.45, 0xfff0b2, glow)
  b.block(x + 0.02, 36.5, cz, 0.12, 1.62, 1.62, 0xffd978, glow, 0, Math.PI / 4, 0)
  b.dot(x + 0.13, 36.5, cz, 0.68, 0.68, 0.68, 0xff6b9d, glow)
  b.finish()

  // Single-draw-call GPU-instanced animated LED matrix (420 twinkling gems across the 24 m wall tree)
  const ledCount = 420
  const gemGeo = new T.OctahedronGeometry(0.13, 0)
  const gemMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const leds = new T.InstancedMesh(gemGeo, gemMat, ledCount)
  leds.name = 'LUCUA 24m Christmas Tree LEDs'
  leds.userData.reactive = 0.8
  leds.frustumCulled = false
  g.add(leds)
  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3(1, 1, 1)
  const meta: { frac: number; idx: number }[] = []
  const rng = random(20261104)
  for (let i = 0; i < ledCount; i++) {
    const frac = Math.pow(rng(), 0.72)
    const y = 12.95 + frac * 22.5
    const halfW = 7.6 * (1 - frac * 0.9)
    const z = cz + (rng() * 2 - 1) * halfW
    pos.set(x + 0.1, y, z)
    const s = 0.8 + rng() * 0.6
    scl.set(s, s, s)
    m4.compose(pos, quat, scl)
    leds.setMatrixAt(i, m4)
    meta.push({ frac, idx: i })
  }
  leds.instanceMatrix.needsUpdate = true
  const goldCol = new T.Color(0xffe49c)
  const whiteCol = new T.Color(0xfff9ea)
  const roseCol = new T.Color(0xff7ca8)
  const cur = new T.Color()
  const update = (time: number, p?: Pos) => {
    g.visible = !p || p.y >= -1
    if (!g.visible || (p && (p.x - x) ** 2 + (p.z - cz) ** 2 >= 140 ** 2)) return
    for (let i = 0; i < ledCount; i++) {
      const { frac, idx } = meta[i]
      const wave = 0.5 + 0.5 * Math.sin(frac * 14 - time * 2.2 + idx * 0.13)
      cur.copy(idx % 5 === 0 ? roseCol : goldCol).lerp(whiteCol, wave * 0.65)
      cur.multiplyScalar(0.84 + 0.36 * wave)
      leds.setColorAt(i, cur)
    }
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true
  }
  update(0)
  return update
}

// Osaka Station City "Twilight Fantasy 2026 ~MIRACLE CHRISTMAS~" (2026-11-11 to 12-25, 17:00-23:00):
// Suspended champagne-gold star-veil light canopy hung from the 5F space-frame roof between the Gold & Silver Clocks.
function twilightFantasy(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Twilight Fantasy 2026 Canopy'
  scene.add(g)
  const b = new Batch(g)
  const champagne = new T.MeshBasicMaterial({ color: new T.Color(1.65, 1.65, 1.65), toneMapped: false })
  const flares: Flare[] = []
  const rows = [-15, -9, -3, 3, 9, 15]
  const segs = 12
  const span = 10.6
  for (const z of rows) {
    const roofH = roofY(z) - 4.1
    for (const sx of [-1, 1]) {
      b.pipe(sx * span, 25.4, z, sx * span, roofH, z, 0.028, 0x9aa2a8, steel)
      b.dot(sx * span, 25.4, z, 0.24, 0.24, 0.24, 0xffe49c, champagne)
    }
    for (let i = 0; i < segs; i++) {
      const t0 = (i / segs) * 2 - 1
      const t1 = ((i + 1) / segs) * 2 - 1
      const x0 = t0 * span
      const x1 = t1 * span
      const y0 = 23.8 + 1.6 * t0 * t0
      const y1 = 23.8 + 1.6 * t1 * t1
      b.pipe(x0, y0, z, x1, y1, z, 0.042, 0xffe396, champagne)
    }
    // Delicate hanging champagne-gold curtain icicles (22.6-24.9 m, >= 4.6 m clear of 5F deck)
    for (let i = -5; i <= 5; i++) {
      const t = i / 5.5
      const x = t * span
      const topY = 23.8 + 1.6 * t * t
      const drop = 0.65 + (Math.abs(i) % 2 === 0 ? 0.58 : 0.22)
      b.pipe(x, topY, z, x, topY - drop, z, 0.018, 0xfff0c2, champagne)
    }
  }
  // Longitudinal warm gold catenary ribbons along x = ±10.6 tying the 6 arches together
  for (const sx of [-1, 1]) {
    b.pipe(sx * span, 25.4, -15, sx * span, 25.4, 15, 0.036, 0xffdf88, champagne)
  }
  b.finish(120)

  const ledCount = 420
  const gemGeo = new T.OctahedronGeometry(0.085, 0)
  const leds = new T.InstancedMesh(gemGeo, champagne, ledCount)
  leds.name = 'Twilight Fantasy 2026 LEDs'
  leds.userData.reactive = 0.8
  leds.frustumCulled = false
  g.add(leds)
  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3(1, 1, 1)
  const meta: { phase: number; warmIdx: number }[] = []
  const rng = random(20261111)
  for (let i = 0; i < ledCount; i++) {
    const z = rows[i % rows.length] + (rng() - 0.5) * 0.45
    const t = rng() * 2 - 1
    const x = t * span
    const archY = 23.8 + 1.6 * t * t
    const y = archY - rng() * 1.15
    pos.set(x, y, z)
    const s = 0.72 + rng() * 0.65
    flares.push([x, y, z, s * 0.64, s * 0.64, i % 4 ? 0xffdc9e : 0xffba72])
    scl.set(s, s * 1.25, s)
    m4.compose(pos, quat, scl)
    leds.setMatrixAt(i, m4)
    meta.push({ phase: x * 0.35 + z * 0.22 + rng() * 6.28, warmIdx: i % 4 })
  }
  leds.instanceMatrix.needsUpdate = true
  lightFlares(g, 'Toki star flares', flares, 120)
  const goldCol = new T.Color(0xffdf82)
  const creamCol = new T.Color(0xfff7dc)
  const amberCol = new T.Color(0xffb85c)
  const cur = new T.Color()
  const update = (time: number, p?: Pos) => {
    g.visible = !p || p.y >= -1
    if (!g.visible || (p && p.x ** 2 + p.z ** 2 >= 140 ** 2)) return
    for (let i = 0; i < ledCount; i++) {
      const { phase, warmIdx } = meta[i]
      const shimmer = 0.5 + 0.5 * Math.sin(time * 2.1 + phase)
      cur.copy(warmIdx === 0 ? amberCol : goldCol).lerp(creamCol, shimmer * 0.68)
      cur.multiplyScalar(0.85 + 0.35 * shimmer)
      leds.setColorAt(i, cur)
    }
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true
  }
  update(0)
  return update
}

export function station(scene: T.Scene, { spatialRoof = false } = {}) {
  const retail = shopWindows()
  const updateAtrium = atrium(scene, retail)
  const updateSouth = stationFronts(scene, retail)
  dome(scene, spatialRoof)
  bridges(new Batch(scene))
  gateBuildings(new Batch(scene))
  const north = northElevation(scene)
  const updateBridge3f = bridgeConcourseArt(scene)
  const entrances = stationEntrances(scene)
  const details = microDetails(scene)
  const tokiGroup = new T.Group()
  tokiGroup.name = 'Toki-no-Hiroba details'
  scene.add(tokiGroup)
  tokiDetails(new Batch(tokiGroup))
  tokiPlaza2026(tokiGroup)
  const terrace=delSoleTerrace(tokiGroup)
  const updateLucuaTree = lucuaWallTree(scene)
  const updateTwilight = twilightFantasy(scene)
  const tick = clockwork(scene)
  const update = (time: number, p?: Pos) => {
    if (p) {
      north(p)
      updateBridge3f(p)
      entrances(p)
      details(p)
      tokiGroup.visible = p.y >= -1
      terrace(time,p)
    }
    updateLucuaTree(time, p)
    updateTwilight(time, p)
    updateAtrium(time)
    updateSouth(tick(time))
  }
  update(0)
  return update
}
