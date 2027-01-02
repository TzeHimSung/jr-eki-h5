import * as T from 'three'
import { Batch, canvas, glow, label, random, solid, steel, warm } from '../../../core/art.ts'
import type { Point } from '../../../core/world.ts'
import { glazedStrip, roof } from '../districts/interiors/office.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { greeneryKit } from '../districts/umekita/parkFlora.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'

const ivory = 0xe2dfd3,
  grey = 0x8d9599,
  dark = 0x36414a
const silver = new T.MeshStandardMaterial({ roughness: 0.47, metalness: 0.36, emissive: 0x161412 })

function wordmark(main: string, en: string) {
  const map = canvas(2048, 512, (c) => {
    label(c, main, 1024, 159, 243, '#fffbf0', 650, 'center', 1940)
    label(c, en, 1024, 397, 107, '#fcf1d9', 500, 'center', 1845)
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.38, color: new T.Color(1.84, 1.69, 1.51) })
}

// The original 28-storey slab sits back from the 16-storey addition.
// Window bands wrap the two long faces. PLATEAU supplies the plant rooms.
function granvia(g: T.Group) {
  const b = new Batch(g),
    rng = random(1938)
  const tile = archPlasterMat()
  const panoramicGlass = archGlass()
  const { flamedGranite } = jrPbr()
  const top = 118.64,
    bottom = 70.16
  const x = -2.4,
    z = 78.51,
    w = 121.27,
    d = 35.49
  // Split tower core mass vertically around the 19F Sky Lobby panoramic loft
  // (y ∈ [75.85, 81.80]): lower segment covers 19F soffit (75.84) with zero
  // overlap against 17F West Deck, upper segment preserves 118.64 m PLATEAU roofline.
  b.block(x, 73.005, z, w - 0.18, 5.69, d - 0.22, 0xc6bdb0, tile)
  b.block(x, 100.22, z, w - 0.18, 36.84, d - 0.22, 0xc6bdb0, tile)
  const pitch = (top - bottom - 4.74) / 11
  const strip = glazedStrip(3418, 0x151e2a, true, 1, 17)
  strip.color.multiplyScalar(0.76)
  const spanW = 119.66
  for (const s of [-1, 1]) {
    const Z = z + (s * d) / 2,
      X = x + (s * w) / 2
    for (let k = 0; k < 11; k++) {
      const Y = bottom + (k + 0.5) * pitch
      if (k !== 1 && k !== 2) {
        for (let j = 0; j < 3; j++)
          b.wall(x + 39.81 * (j - 1), Y + 0.51, Z, 39.89, 2.07, s < 0 ? Math.PI : 0, strip)
        b.block(x, Y - 1.01, Z, w, 1.891, 0.32, 0xdfd9cb, tile)
        b.block(x, Y + 0.053, Z, w, 0.181, 0.398, grey, steel)
        b.block(x, Y + 1.418, Z, w, 0.154, 0.41, 0x696769, silver)
        for (let i = 0; i < 47; i++) {
          b.block(x + 2.54 * (i - 23), Y + 0.73, Z, 0.094, 2.19, 0.26, ivory, tile)
        }
      }
      for (let j = 0; j < 4; j++) {
        const a = Z - s * (5.38 + (j % 2) * 5.044 + (j >= 2 ? 13.66 : 0))
        b.block(X, Y + 0.187, a, 0.26, 1.559, 1.627, 0x44505c, steel)
        b.block(X + s * 0.14, Y + 0.625, a, 0.051, 0.412, 1.525, rng() < 0.26 ? 0xecbb7f : 0x41566b, tile)
      }
    }
    // 19F panoramic N/S curtain wall between corner piers (x ∈ [-62.23, +57.43]):
    // FrontSide-only transparent glazing with zero opaque backing so 19F Sky Lobby
    // overlooks JR Great Roof & Umekita (North) and Midosuji & Hanshin (South).
    b.block(x, 75.0075, Z, spanW, 1.675, 0.32, 0xdfd9cb, tile)
    b.block(x, 75.945, Z, spanW, 0.17, 0.398, grey, steel)
    b.block(x, 78.84, Z, spanW, 5.59, 0.06, ARCH_GLASS_COLOR, panoramicGlass)
    for (let i = 0; i < 47; i++) {
      b.block(x + 2.54 * (i - 23), 78.84, Z, 0.094, 5.61, 0.26, ivory, tile)
    }
    b.block(x, 79.6, Z, spanW, 0.1, 0.16, grey, steel)
    b.block(x, 81.725, Z, spanW, 0.15, 0.41, 0x696769, silver)
    b.block(x, 81.96, Z, spanW, 0.3, 0.32, 0xdfd9cb, tile)
    b.block(X, (bottom + top) / 2, z, 0.11, top - bottom, d, 0xe2ddce, tile)
    b.block(X + s * 0.151, (bottom + top) / 2, z, 0.563, top - bottom, 3.11, 0xece6d8, silver)
    for (let j = 0; j < 55; j++)
      b.block(X + s * 0.071, (bottom + top) / 2, z + (j - 27) * 0.642, 0.028, top - bottom, 0.019, 0x878480, flamedGranite)
    b.block(x, top - 2.35, Z, w, 4.74, 0.43, ivory, tile)
    for (let j = 0; j < 270; j++) {
      b.block(x + (j - 134.5) * 0.444, top - 2.37, Z + s * 0.231, 0.274, 3.07, 0.084, grey, steel)
    }
    for (const side of [-1, 1]) {
      b.block(x + side * (w / 2 - 0.391), (top + bottom) / 2, Z, 0.817, top - bottom, 0.719, ivory, tile)
      b.block(
        x + side * (w / 2 - 0.061),
        (top + bottom) / 2,
        Z + s * 0.436,
        0.087,
        top - bottom,
        0.137,
        0xf7e6bb,
        glow,
      )
    }
  }
  b.finish()
}

function corner(g: T.Group) {
  const b = new Batch(g)
  const curtainGlass = archGlass()
  const pbr = oscRetailPbr()
  const { mat: foliageMat, shrubbery } = greeneryKit(g)
  const greenRng = random(9181)
  // Curved glass stack facing Midosuji and the bus terminal.
  const arc: Point[] = [
    [38.03, 119.98],
    [44.63, 119.96],
    [48.1, 119.85],
    [51.21, 119.03],
    [54.01, 117.47],
    [56.16, 115.56],
    [58.04, 112.76],
    [59.01, 109.24],
    [59.14, 105.44],
    [59.13, 97.41],
  ]
  const shop = glazedStrip(3198, 0x283a44, true, 10, 5)
  for (let j = 1; j < arc.length; j++) {
    const [x, z] = arc[j - 1],
      [X, Z] = arc[j]
    const a = Math.atan2(z - Z, X - x),
      len = Math.hypot(X - x, Z - z)
    const part = (
      t: number,
      h: number,
      off: number,
      W: number,
      H: number,
      D: number,
      c: number,
      m: T.Material = solid,
    ) => {
      b.block(x + (X - x) * t + Math.sin(a) * off, h, z + (Z - z) * t + Math.cos(a) * off, W, H, D, c, m, a)
    }
    const u = (x + X) / 2 - 0.31 * Math.sin(a),
      v = (z + Z) / 2 - 0.31 * Math.cos(a)
    // Split opaque backing around 6F–8F (y ∈ [17.80, 29.78]) and 10F–13F (y ∈ [32.80, 55.80])
    // so the SE curved glass curtain wall opens panoramic views across Midosuji & Hanshin
    // while keeping 3F (11.845..17.80), renovating 9F (29.78..32.80, closing 0.40 m gap), & 14F–15F opaque.
    b.wall(u, 14.8225, v, len + 0.38, 5.955, a, shop)
    b.wall(u, 31.29, v, len + 0.38, 3.02, a, shop)
    b.wall(u, 59.2575, v, len + 0.38, 6.915, a, shop)
    part(0.5, 37.04, 0, len, 50.64, 0.071, ARCH_GLASS_COLOR, curtainGlass)
    const spandrelSeam: Record<number, readonly [y: number, h: number]> = {
      1: [18.0, 0.52], // 6F slab (17.74..18.26)
      2: [22.0, 0.52], // 7F slab (21.74..22.26)
      3: [25.82, 0.48], // 8F slab (25.58..26.06)
      4: [32.82, 0.48], // 10F slab (32.58..33.06)
      5: [38.76, 0.56], // 11F slab (38.48..39.04)
      6: [44.76, 0.56], // 12F slab (44.48..45.04)
      7: [50.76, 0.56], // 13F slab (50.48..51.04)
      8: [55.76, 0.56], // 14F slab (55.48..56.04); k=9,10 untouched for sun.test.mjs
    }
    for (let k = 0; k < 11; k++) {
      // Align k = 1..8 spandrels onto exact 6F/7F/8F/10F/11F/12F/13F/14F slab seams so SE curved glass
      // opens floor-to-ceiling over Midosuji with zero floating mid-window beams.
      const seam = spandrelSeam[k]
      const y = seam ? seam[0] : 11.74 + 5 * k
      const spandrelH = seam ? seam[1] : k % 3 === 0 ? 1.03 : 0.241
      part(0.5, y, 0.11, len + 0.24, spandrelH, 0.428, ivory, silver)
      part(
        0.5,
        y - 0.18,
        0.36,
        len + 0.23,
        0.093,
        0.071,
        k % 3 === 0 ? warm : grey,
        k % 3 === 0 ? glow : steel,
      )
    }
    // Authentic South Gate Building SE vertical greenery wall behind 6F–13F curved glazing
    // (tucked strictly at off = -0.22 m inside the glass, >= 0.33 m outside walkable SE overlook polygons!)
    const isFlankBay = j === 1 || j === 2 || j === 8 || j === 9
    const planterLevels = [18.36, 22.36, 26.18, 33.18, 39.18, 45.18, 51.18]
    for (const py of planterLevels) {
      // Slim dark-bronze planter trough sitting right inside each curved slab spandrel
      part(0.5, py, -0.21, len - 0.08, 0.24, 0.2, 0x2e3133, pbr.darkCharcoalFrame)
      const count = Math.max(3, Math.floor(len / 0.85))
      for (let gIdx = 0; gIdx < count; gIdx++) {
        const gt = (gIdx + 0.5) / count
        const gx = x + (X - x) * gt - Math.sin(a) * 0.21
        const gz = z + (Z - z) * gt - Math.cos(a) * 0.21
        const s = 0.28 + greenRng() * 0.12
        b.block(gx, py + 0.22, gz, s * 1.15, s * 0.9, s * 0.72, gIdx % 2 ? 0x5c8a48 : 0x456e38, foliageMat, a + greenRng(), 0, 0, shrubbery)
      }
      // Full-height living-wall vertical greenery trellis on NE & SW flank bays (keeping central panorama open!)
      if (isFlankBay) {
        const storyH = py < 30 ? 3.2 : 5.1
        part(0.5, py + storyH / 2, -0.24, len - 0.16, storyH - 0.2, 0.06, 0x2d352e, pbr.darkCharcoalFrame)
        const vSteps = Math.max(3, Math.floor(storyH / 0.82))
        const hSteps = Math.max(2, Math.floor(len / 0.95))
        for (let vi = 0; vi < vSteps; vi++) {
          for (let hi = 0; hi < hSteps; hi++) {
            const ht = (hi + 0.5) / hSteps
            const vx = x + (X - x) * ht - Math.sin(a) * 0.19
            const vz = z + (Z - z) * ht - Math.cos(a) * 0.19
            const vy = py + 0.52 + vi * ((storyH - 0.7) / vSteps)
            const lf = 0.32 + greenRng() * 0.14
            b.block(vx, vy, vz, lf * 1.2, lf * 0.95, lf * 0.65, (vi + hi) % 3 ? 0x4e7c3e : 0x6b9850, foliageMat, a + greenRng() * 0.8, 0, 0, shrubbery)
          }
        }
      }
    }
    const n = Math.ceil(len / 1.39)
    for (let i = 0; i < n; i++) part(i / n, 37.41, 0.12, 0.139, 51, 0.392, 0xc6c4b9, steel)
    part(0.5, 63.442, 0.21, len + 0.45, 3.317, 0.695, ivory, silver)
    part(0.5, 64.867, 0.251, len + 0.48, 0.12, 0.819, 0xffe8ba, glow)
    for (let i = 0; i < len; i += 0.242) part(i / len, 63.34, 0.591, 0.074, 3.157, 0.178, 0x949088, steel)
  }
  roof(b, [...arc, [38.03, 97.41]], 64.78, 0xacaba6)
  b.finish()
}

export function southElevation(g: T.Group) {
  granvia(g)
  corner(g)
  const b = new Batch(g)
  const tile = archPlasterMat()
  const { flamedGranite } = jrPbr()
  const rooms = glazedStrip(726, 0x182732, false, 1, 20)
  const stone = 0xb6ada4,
    cap = 0xd3cdc4
  // The stepped east cladding progressively covers the horizontal glass
  // bands. The entrance frame projects forward of the dark recessed bay.
  for (let i = 0; i < 9; i++) {
    // The section above this band is the walkable 14F, not solid fill.
    const Y = 14.31 + i * 4.876
    const end = 19.7 - i * 4.27
    const from = -48.91
    const a = (end + from) / 2
    if (i === 0) {
      // Hollow 3F South Expansion Wing (x∈[-48.4,+19.2], z∈[103.5,111.4]):
      // thin 0.24 m backing at z=111.96 (y∈[11.78,17.26], z∈[111.84,112.08]),
      // keeping exterior rooms glass (z=112.145) & L219 intact.
      b.block(a, 14.52, 111.96, end - from, 5.48, 0.24, 0x35424a, tile)
    } else if (i === 1) {
      // Hollow 6F South Expansion Wing with 0.24 m thin backing at z=111.96, keeping
      // bottom at y=17.28 (strictly above 3F ceiling top 17.24) and exterior glass intact.
      b.block(a, 19.5, 111.96, end - from, 4.44, 0.24, 0x35424a, tile)
    } else {
      // Hollow 7F–13F South Expansion Wing with 0.24 m thin backing at z=111.96;
      // clamp i===8 top to 55.82 (strictly below 14F soffit 55.84).
      const centerCy = i === 8 ? 53.3015 : Y
      const centerH = i === 8 ? 5.037 : 5.07
      b.block(a, centerCy, 111.96, end - from, centerH, 0.24, 0x35424a, tile)
    }
    const n = Math.ceil((end - from) / 31)
    for (let j = 0; j < n; j++)
      b.wall(
        from + ((j + 0.5) * (end - from)) / n,
        Y + 0.371,
        112.145,
        (end - from) / n + 0.034,
        4.62,
        0,
        rooms,
      )
    b.block(a, Y - 1.978, 112.2, end - from, 1.128, 0.311, dark, steel)
    b.block(a, Y - 1.356, 112.34, end - from, 0.114, 0.582, 0xa89781, steel)
    for (let j = from; j < end; j += 1.708) b.block(j, Y + 0.297, 112.42, 0.089, 4.61, 0.243, 0x718187, steel)
    if (i === 0) {
      // Extend 3F eastStone (x∈[19.70,38.24], strictly east of 3F South Wing x=19.2)
      // up to y=17.278 so it meets i===1 cleanly at the 3F ceiling seam.
      b.block((end + 38.24) / 2, 14.549, 111.87, 38.24 - end, 5.458, 16.57, stone, tile)
    } else {
      // Hollow 6F–13F eastStone into <= 0.40 m thin exterior perimeter skins while keeping
      // i===1 south skirt down to y=16.695, stepped west returns, cantilevered step soffits
      // (strictly south of z=112.205), i===8 top 55.809 < 55.84, and the DAIMARU sign seamless.
      b.block((end + 38.24) / 2, Y, 119.955, 38.24 - end, 4.982, 0.4, stone, tile)
      b.block(end + 0.18, Y, 115.9175, 0.36, 4.982, 7.675, stone, tile)
      b.block(end + 0.36 + 3.91 / 2, Y - 2.311, 115.98, 3.91, 0.36, 7.55, stone, tile)
    }
    b.block((end + 38.24) / 2, Y - 2.413, 120.159, 38.24 - end, 0.114, 0.105, 0x4b4e51, steel)
    b.block(end + 0.064, Y, 116.84, 0.229, 4.871, 6.89, cap, silver)
    b.block(end + 0.41, Y, 120.24, 0.834, 4.81, 0.139, cap, silver)
    if (i === 0) {
      // Trim 3F westStone north face from z=101.68 to z=103.58 (matching eastStone)
      // so neither floor nor ceiling beam intrudes into 3F Main Floor (z<=103.4).
      b.block(-56.17, Y, 111.91, 14.79, 5.071, 16.66, stone, tile)
    } else {
      // Hollow 6F–13F westStone into 0.40 m thin exterior perimeter skins (north face trimmed
      // to z0=103.58; clamp i===8 top to 55.82 < 55.84 14F soffit), unlocking SW alcoves
      // while preserving the HOTEL GRANVIA sign and south/west facade seams.
      const westCy = i === 8 ? 53.3015 : Y
      const westH = i === 8 ? 5.037 : 5.071
      b.block(-56.17, westCy, 120.04, 14.79, westH, 0.4, stone, tile)
      b.block(-63.365, westCy, 111.71, 0.4, westH, 16.26, stone, tile)
      b.block(-48.975, westCy, 115.96, 0.4, westH, 7.76, stone, tile)
    }
    b.block(-56.11, Y - 2.358, 120.24, 14.663, 0.127, 0.111, 0x514e4d, steel)
  }
  // Top lightboxes and west penthouse. The actual eastern glazed return
  // remains open to the façade; the stepped terraces occupy the middle.
  b.block(-46.78, 64.78, 115.2, 32.7, 10.02, 9.46, cap, tile)
  for (const x of [-60.7, -51, -41.3, -31.63]) b.block(x, 64.78, 119.957, 0.044, 9.88, 0.124, grey, steel)
  b.block(-23.58, 72.05, 113.1, 13.85, 4.157, 9.63, stone, tile)
  b.block(35.36, 62.36, 109.7, 5.28, 4.76, 20.08, cap, tile)
  // The east roof deck bears on a white stepped podium, while the stair
  // opening stops at x=19.54. Leave no exposed floating floor at the corner.
  b.block(26.294, 62.359, 110.261, 12.969, 4.829, 13.086, cap, tile)
  b.block(18.928, 62.359, 108.28, 1.756, 4.829, 6.056, cap, tile)
  for (let i = 0; i < 6; i++) {
    b.block(19.782, 62.327, 105.15 + 2.146 * i, 0.054, 4.824, 0.036, grey, steel)
    b.block(20.876 + i * 2.153, 62.327, 116.827, 0.033, 4.816, 0.044, grey, steel)
  }
  b.block(26.295, 64.471, 116.84, 13.028, 0.105, 0.19, warm, glow)
  b.block(19.74, 64.471, 110.286, 0.158, 0.105, 13.084, warm, glow)
  b.block(-49.95, 67.39, 108.654, 23.725, 4.789, 3.553, ivory, tile)
  b.block(-34.285, 67.395, 109.951, 7.54, 4.801, 0.958, ivory, tile)
  b.block(-29.536, 62.379, 112.313, 2.322, 4.753, 11.062, ivory, tile)
  b.block(-23.72, 67.407, 117.915, 13.38, 4.967, 1.265, stone, tile)
  b.wall(30.1, 21.38, 120.36, 12.478, 3.979, 0, wordmark('DAIMARU', '大 丸   梅 田 店'))
  b.wall(
    -56.26,
    18.24,
    120.36,
    12.51,
    3.608,
    0,
    wordmark('HOTEL GRANVIA', 'ホ テ ル グ ラ ン ヴ ィ ア 大 阪'),
  )
  b.block(-5.91, 24.61, 117.44, 33.89, 8.05, 4.017, 0x242b2c, steel)
  b.wall(-5.91, 24.56, 119.487, 17.37, 5.477, 0, wordmark('大　阪　駅', 'O S A K A    S T A T I O N'))
  for (const x of [-24.2, 12.29]) {
    b.block(x, 19.68, 116.68, 3.33, 16.452, 7.49, cap, tile)
    for (let k = -2; k <= 2; k++) b.block(x + k * 0.614, 19.82, 120.46, 0.023, 16.09, 0.074, 0x8d887b, flamedGranite)
    b.block(x - 1.37, 19.54, 120.42, 0.08, 15.83, 0.084, 0xffdeb4, glow)
  }
  for (const y of [12.18, 19.98]) {
    b.block(-5.91, y, 116.74, 33.83, 0.561, 6.95, stone, tile)
    b.block(-5.91, y - 0.214, 120.24, 33.76, 0.118, 0.15, warm, glow)
  }
  // Close the void behind the glazed level facing the plaza.
  b.block(-5.98, 16.31, 112.29, 32.44, 7.13, 0.261, 0x364349, tile)
  b.wall(-5.98, 16.38, 112.438, 32.44, 6.973, 0, rooms)
  // Seal the 2F->3F central bridge bay interlayer plenum (y ∈ [11.16, 12.00]) cleanly
  // along S/W/E building edges (leaving north concourse opening z=61.0 clear;
  // redundant DoubleSide 2F ceiling lining removed now that southGate.ts covers 2F completely).
  addWellCollar(b, {
    x0: -5.08,
    x1: 5.08,
    z0: 61.0,
    z1: 75.2,
    yLo: 11.16,
    yHi: 12.0,
    thickness: 0.1,
    outset: 0.025,
    sides: ['S', 'W', 'E'],
    wallColor: 0xdfd9cd,
    trimColor: 0x45494e,
  })
  b.finish()
}
