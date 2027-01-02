import * as T from 'three'
import { Batch, moduleCanvas, glow, railing, random, steel, warm } from '../../../core/art.ts'
import { ribbedMetal } from './atriumLining.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'

const pi = Math.PI
const frame = 0x493d36
const fin = ribbedMetal('Atrium west fins', ['#152d32', '#415655', '#283e40', '#152d32'], 32, true)
const granite = new T.MeshStandardMaterial({
  roughness: 0.72,
  emissive: 0x413730,
  map: moduleCanvas(512, 512, (c) => {
    const rng = random(1271)
    c.fillStyle = '#cdc2b5'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 28000; j++) {
      c.fillStyle = rng() < 0.53 ? '#3e342d47' : '#fff9ef77'
      c.fillRect(512 * rng(), 512 * rng(), 1 + 4 * rng(), 1 + 2 * rng())
    }
    c.fillStyle = '#6a6159'
    c.fillRect(0, 0, 512, 3)
    c.fillRect(0, 0, 3, 512)
    c.fillStyle = '#ede7db'
    c.fillRect(0, 3, 512, 1)
    c.fillRect(3, 0, 1, 512)
  }),
})

// Sheer transparent interior reflection veil behind real jambs, mullions, and outer glazing.
// Keeps the real built 3F–9F LUCUA / LUCUA 1100 retail interiors fully visible from the Atrium
// while preserving the recessed double-glazing reflection depth tested in atrium-photo.test.mjs.
const rooms = new T.MeshStandardMaterial({
  name: 'Atrium east rooms',
  userData: { glazing: true },
  color: ARCH_GLASS_COLOR,
  transparent: true,
  opacity: 0.06,
  depthWrite: false,
  roughness: 0.14,
  metalness: 0.22,
  side: T.FrontSide,
})

const projection = ribbedMetal('Atrium gallery eaves', ['#6b6058', '#afa396', '#6b6058'], 16)
const disc = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const eave = new T.PlaneGeometry()

// Real North Gate floor slabs [floorY, spandrelHeight, glazeHeight] for 3F–9F.
// Thin backing slabs on 3F–6F stay strictly outside both LUCUA 1100 (x <= -27.2)
// and LUCUA East (x >= 20.2), while 3F (y=12) and 5F (y=18) open walk-through
// portals into both wings and 4F (y=15) / 6F (y=22) stay glazed balcony windows.
const FLOOR_BANDS: readonly [y: number, spandrelH: number, glazeH: number][] = [
  [12.0, 1.2, 2.4], // i=0: 3F (y=12..15)
  [15.0, 0.6, 2.4], // i=1: 4F (y=15..18)
  [18.0, 0.8, 3.1], // i=2: 5F (y=18..22)
  [22.0, 0.9, 3.0], // i=3: 6F (y=22..26)
  [26.0, 1.0, 2.75], // i=4: 7F (y=26..29.5)
  [29.5, 0.75, 2.75], // i=5: 8F (y=29.5..33)
  [33.0, 0.75, 4.71], // i=6: 9F (y=33..37.71, closing the 1.46 m clerestory gap to Atrium vaulted soffit)
]

function addPortalFrame(b: Batch, x: number, sign: number, y: number, z0: number, z1: number, h: number) {
  const cz = (z0 + z1) / 2
  const w = z1 - z0
  // Slim matte-bronze walk-through portal jambs + warm LED lintel + recessed glass side-leaves
  for (const z of [z0 + 0.08, z1 - 0.08]) {
    b.block(x - sign * 0.04, y + h / 2, z, 0.34, h, 0.16, frame, steel)
  }
  b.block(x - sign * 0.04, y + h - 0.12, cz, 0.36, 0.24, w, frame, steel)
  b.block(x - sign * 0.12, y + h - 0.25, cz, 0.05, 0.04, w - 0.34, warm, glow)
  // Narrow recessed sliding glass side-leaves only on wide (>4.0 m) portals so
  // narrower portals like 5F East (w=3.8 m) keep the full [-67.84,-64.36] span clear.
  const leafW = w > 4.0 ? Math.min(0.65, (w - 2.6) / 2) : 0
  if (leafW > 0.2) {
    for (const s of [-1, 1]) {
      const lz = s < 0 ? z0 + 0.16 + leafW / 2 : z1 - 0.16 - leafW / 2
      b.block(x - sign * 0.06, y + (h - 0.24) / 2, lz, 0.04, h - 0.24, leafW, ARCH_GLASS_COLOR, archGlass())
      b.block(x - sign * 0.06, y + (h - 0.24) / 2, s < 0 ? z0 + 0.16 + leafW : z1 - 0.16 - leafW, 0.06, h - 0.24, 0.05, frame, steel)
    }
  }
}

export function galleryWall(b: Batch, sign: number) {
  const east = sign > 0
  const x = east ? 19.25 : -26.4
  const rng = random(east ? 677 : 531)
  const yaw = (-sign * pi) / 2
  const [a, end] = east ? [-71.39, -65.43] : [-76, -71.24]
  const plaster = archPlasterMat()
  const glazing = archGlass()
  for (let i = 0; i < FLOOR_BANDS.length; i++) {
    const [y, spandrelH, glazeH] = FLOOR_BANDS[i]
    const bands = east ? 0x897667 : 0xbda786
    // On 3F & 4F east (i===0,1), stop spandrel/trim/glazing at z=-76.2 across the
    // atriumLift3 3F hall (y=12..15.55, z∈[-76.2,-65.2]) and 3F East Sky Corridor
    // portal (z∈[-65.0,-59.25]) so nothing protrudes into the 3F lift hall or portal.
    const eastSkyClear = east && (i === 0 || i === 1)
    const southEnd = eastSkyClear ? -65.2 : -62
    // On 4F east (i===1) and 5F east (i===2), clear backing slab over Atrium Lift hall.
    const backSpans: readonly [number, number][] =
      east && i === 1
        ? [[-104, -76.2]]
        : east && i === 2
          ? [
              [-104, -76.2],
              [-68.4, southEnd],
            ]
          : [[-104, southEnd]]
    // Thin backing slabs (0.72 m depth -> west x∈[-27.02,-26.30], east x∈[19.15,19.87])
    // keep interior envelopes (x<=-27.2 and x>=20.2) 100% clear on 3F–9F.
    const backDepth = 0.72
    const backX = x + sign * 0.26
    for (const [b0, b1] of backSpans) {
      b.block(backX, y - spandrelH / 2, (b0 + b1) / 2, backDepth, spandrelH, b1 - b0, frame, plaster)
    }
    for (const v of [-(spandrelH - 0.028), -0.048]) {
      if (east && i === 1) {
        b.block(x - sign * 0.154, y + v, (-104 + -76.2) / 2, 0.132, 0.041, 27.8, 0xb6aa9d, steel)
      } else if (east && (i === 2 || i === 4)) {
        b.block(x - sign * 0.154, y + v, (-104 + -76.2) / 2, 0.132, 0.041, 27.8, 0xb6aa9d, steel)
        b.block(x - sign * 0.154, y + v, (-68.4 + -62) / 2, 0.132, 0.041, 6.4, 0xb6aa9d, steel)
      } else {
        const trimEnd = eastSkyClear ? -65.2 : -62
        b.block(x - sign * 0.154, y + v, (-104 + trimEnd) / 2, 0.132, 0.041, trimEnd - -104, 0xb6aa9d, steel)
      }
    }
    // Walk-through portal cutouts on 3F (i===0) and 5F (i===2) plus existing 7F (i===4) crosswalk:
    // - 3F West: z∈[-69.5, -64.4] opens behind bridgeConcourseArt's LUCUA 1100 3F portal
    // - 3F East: z∈[-76.2, -62.0] stays open for atriumLift3 lobby & LUCUA East 3F portal
    // - 5F West: z∈[-69.4, -64.8] opens walk-through north Atrium portal into LUCUA 1100 5F
    // - 5F East: z∈[-68.0, -64.2] opens walk-through north Atrium portal into LUCUA East 5F
    // - 4F (i===1) and 6F (i===3): continuous glazed balcony windows, NO cross-wing bridge!
    const spans: readonly [number, number][] =
      east && i === 0
        ? [[-104, -76.2]]
        : !east && i === 0
          ? [
              [-104, -69.5],
              [-64.4, -62],
            ]
          : east && i === 1
            ? [
                [-104, -76.2],
                [-68.4, southEnd],
              ]
            : east && i === 2
              ? [
                  [-104, -76.2],
                  [-64.2, -62],
                ]
              : !east && i === 2
                ? [
                    [-104, -69.4],
                    [-64.8, -62],
                  ]
                : i === 4
                  ? [
                      [-104, east ? -76.2 : a],
                      [end, -62],
                    ]
                  : [[-104, southEnd]]
    if (i === 2) {
      if (east) addPortalFrame(b, x, sign, y, -68.0, -64.2, glazeH)
      else addPortalFrame(b, x, sign, y, -69.4, -64.8, glazeH)
    }
    const glazeMid = y + glazeH / 2
    for (const [lo, hi] of spans) {
      const width = hi - lo
      if (width < 0.2) continue
      const n = Math.ceil(width / 7)
      for (let j = 0; j < n; j++) {
        const z = lo + ((j + 0.5) * width) / n
        // Parity keeps 6F (i=3, j=2, z≈-86) lit on east ('Atrium east rooms') and
        // fin-screened on west ('Atrium west fins') matching atrium-photo.test.mjs.
        const lit = east ? (i + j) % 5 !== 1 : (i + j) % 4 === 2
        const inset = z < -77 ? 0.366 : 0.084
        if (lit) {
          if (east) {
            b.wall(x + sign * inset, glazeMid, z, width / n, glazeH, yaw, rooms, ARCH_GLASS_COLOR)
          }
        } else {
          b.wall(x + sign * inset, glazeMid, z, width / n, glazeH, yaw, fin, 0xffffff)
        }
        b.wall(x - sign * 0.156, glazeMid, z, width / n, glazeH, yaw, glazing, lit ? ARCH_GLASS_COLOR : 0x9aaeb4)
        // Atrium glazing sill sits strictly atrium-ward of North Gate 7F+ interior walls (x=-26.42±0.14)
        // and slightly below floorY so its Y-/Z faces never coplanar-overlap upper-floor framing.
        b.block(x - sign * 0.21, y + 0.072, z, 0.16, 0.174, width / n, 0x342e2b, steel)
        if (i === 6) {
          // 9F upper clerestory transom at y=36.25 + inner plenum fascia sealing cleanly to 37.71 vaulted soffit
          b.block(x - sign * 0.16, 36.25, z, 0.2, 0.1, width / n, frame, steel)
          b.block(x + sign * 0.26, 37.53, z, 0.68, 0.36, width / n, 0x4b4038, plaster)
          b.block(x - sign * 0.15, 37.66, z, 0.22, 0.1, width / n, frame, steel)
        }
        if (lit) {
          const trackY = i === 6 ? 35.91 : y + glazeH - 0.34
          b.block(x - sign * 0.099, trackY, z, 0.048, 0.052, width / n, 0x4e423b, steel)
          for (const dz of [-1.26, 1.26]) {
            if (Math.abs(dz) > width / (2 * n) - 0.15) continue
            b.pipe(x, trackY + 0.16, z + dz, x, trackY - 0.04, z + dz, 0.071, 0x353132, steel)
            b.pipe(x, trackY - 0.04, z + dz, x, trackY - 0.2, z + dz, 0.138, frame, steel)
            b.pipe(x, trackY - 0.2, z + dz, x, trackY - 0.22, z + dz, 0.118, warm, glow)
          }
        }
      }
      const panes = Math.ceil(width / 1.405)
      for (let k = 0; k <= panes; k++) {
        const z = lo + (k * width) / panes
        b.block(x - sign * 0.161, glazeMid, z, 0.188, glazeH + 0.02, 0.048, frame, steel)
        b.block(x - sign * 0.257, glazeMid, z, 0.019, glazeH + 0.02, 0.024, 0xb7a493, steel)
      }
    }
    const graniteH = Math.max(0.46, spandrelH - 0.13)
    for (let j = 0; j < 24; j++) {
      const z = -103.125 + 1.75 * j
      if (east && i === 1 && z > -76.2) continue
      if (east && i === 2 && z > -76.2 && z < -68.4) continue
      if (eastSkyClear && z > -65.8) continue
      b.block(
        x - sign * 0.151,
        y - spandrelH / 2,
        z,
        0.08,
        graniteH,
        1.73,
        rng() > 0.65 ? bands : east ? 0x807365 : 0xcab69f,
        granite,
      )
    }
    // Projecting balconies at the north mouth, aligned cleanly to each real floor slab.
    const front = x - sign * 3.01
    b.block(x - sign * 1.49, y - spandrelH / 2, -96.65, 2.99, spandrelH, 14.7, bands, granite)
    b.block(front, y - spandrelH + 0.13, -96.65, 0.057, 0.036, 14.7, 0x6f665d, steel)
    b.block(x - sign * 1.52, y - spandrelH - 0.013, -96.65, 2.978, 14.705, 1, 0xffffff, projection, 0, pi / 2, 0, eave)
    railing(b, x - sign * 2.91, y, -104, x - sign * 2.91, -89.3)
    railing(b, x - sign * 2.91, y, -89.3, x, -89.3)
    for (let z = -103.2; z < -89.3; z += 2.1) {
      b.block(front, y - spandrelH / 2 - 0.02, z, 0.022, Math.max(0.48, spandrelH - 0.04), 0.024, 0x71665b, steel)
      for (const [h, c] of [
        [0, 0x574d44],
        [0.016, 0xffedce],
      ]) {
        const size = h ? 0.123 : 0.174
        b.block(x - sign * 2.19, y - spandrelH - 0.026 - h, z, size, 0.022, size, c, h ? glow : steel, 0, 0, 0, disc)
      }
    }
  }
  for (const z of [-103.46, -89.44, -80.64, east ? -72.19 : -70.57, -63.17]) {
    // Keep the east 3F corridor portal clear below y=16.5, and leave clean lobby
    // doorways on 3F (11.85..15.3), 5F (17.85..21.2) and 7F (25.85..29.2) for the Atrium lift.
    const lifted = east && z === -63.17
    const liftLobbyPier = east && z === -72.19
    const segments: readonly [number, number][] = liftLobbyPier
      ? [
          [10.79, 11.85],
          [15.3, 17.85],
          [21.2, 25.85],
          [29.2, 38.73],
        ]
      : [[lifted ? 16.4 : 10.79, 38.73]]
    for (const [y0, y1] of segments) {
      b.block(x, (y0 + y1) / 2, z, 0.74, y1 - y0, 1.12, frame, plaster)
      for (let y = y0 + 0.45; y < y1 - 0.05; y += 0.9) {
        b.block(x - sign * 0.043, y, z, 0.78, Math.min(0.89, y1 - y), 1.147, 0xfff7e8, granite)
      }
    }
  }
}
