import * as T from 'three'
import { Batch, glass, glow, solid, steel } from '../../../core/art.ts'
import { platforms } from './rail.ts'

const WHITE_STEEL = 0xe8ecee
const LIGHT_GRAY = 0xcfd5da
const DARK_STEEL = 0x3b444d
const ROOF_PANEL = 0xdbe0e2
const SOFFIT_CREAM = 0xefede6
const WARM_LED = 0xfff3d4

// Render all 10 Tokyo Station elevated platform canopies:
// 1. Chuo Line 1-2 (y=10): high triangular space-frame folded canopy with open west
//    edge toward the restored Marunouchi red-brick building east facade.
// 2. Conventional JR East 3-10 (y=6): signature V-column folded-plate canopies.
// 3. JR East Shinkansen 20-23 & JR Central Shinkansen 14-19 (y=6): sweeping 5-bay
//    arched steel lattice truss roofs with skylight crowns & continuous warm LED strips.
// Every support column stands strictly inside non-walkable stairwell back cutouts,
// end fences, lift-shaft tops, or inter-track viaduct medians (zero clearance hits!).
export function platformRoofs(scene: T.Scene): void {
  buildChuoRoof(scene)
  buildConventionalRoofs(scene)
  buildShinkansenArchedRoofs(scene)
}

function buildChuoRoof(scene: T.Scene) {
  const p = platforms.find((pl) => pl.number === 1)!
  const group = new T.Group()
  group.name = 'roof-chuo-1-2'
  scene.add(group)
  const b = new Batch(group)

  const y = p.y // 10 m
  const z0 = p.zFrom - 1.5
  const z1 = p.zTo + 1.5
  const length = z1 - z0
  const midZ = (z0 + z1) / 2
  // Keep xMin = 6.6 strictly east of Marunouchi red-brick building (x <= 0)
  // with NO west columns or fascia drops so 3F views of the red brick & domes stay wide open!
  const xMin = 6.6
  const xMax = 18.8
  const midX = (xMin + xMax) / 2
  const spanX = xMax - xMin
  const trussBotY = y + 5.05
  const trussTopY = y + 6.05

  // Upper corrugated roof deck & longitudinal space-frame edge fascia
  b.block(midX, trussTopY + 0.1, midZ, spanX + 0.4, 0.14, length, ROOF_PANEL)
  b.block(xMin - 0.08, trussTopY - 0.12, midZ, 0.14, 0.44, length, LIGHT_GRAY, steel)
  b.block(xMax + 0.08, trussTopY - 0.12, midZ, 0.14, 0.44, length, LIGHT_GRAY, steel)

  // Triangular white tubular space-frame grid (matches real Chuo 1-2 Tokyo Station photo!)
  const xs = [6.8, 9.8, 12.8, 15.8, 18.6]
  for (const x of xs) {
    b.block(x, trussTopY - 0.06, midZ, 0.11, 0.11, length, WHITE_STEEL, steel)
  }
  for (const x of [8.3, 11.3, 14.3, 17.2]) {
    b.block(x, trussBotY, midZ, 0.11, 0.11, length, WHITE_STEEL, steel)
  }

  for (let z = -112; z <= 112; z += 8) {
    b.block(midX, trussTopY - 0.06, z, spanX, 0.1, 0.1, WHITE_STEEL, steel)
    b.block(midX, trussBotY, z + 4, spanX - 2.4, 0.1, 0.1, WHITE_STEEL, steel)
    // Diagonal space-frame web struts linking lower and upper grid nodes
    for (let i = 0; i < xs.length - 1; i++) {
      const bx = (xs[i] + xs[i + 1]) / 2
      b.pipe(bx, trussBotY, z + 4, xs[i], trussTopY - 0.06, z, 0.075, WHITE_STEEL, steel)
      b.pipe(bx, trussBotY, z + 4, xs[i + 1], trussTopY - 0.06, z, 0.075, WHITE_STEEL, steel)
      if (z < 112) {
        b.pipe(bx, trussBotY, z + 4, xs[i], trussTopY - 0.06, z + 8, 0.075, WHITE_STEEL, steel)
        b.pipe(bx, trussBotY, z + 4, xs[i + 1], trussTopY - 0.06, z + 8, 0.075, WHITE_STEEL, steel)
      }
    }
    // Suspended square architectural LED luminaires along platform centerline bays
    for (const lx of [9.6, 14.4]) {
      b.block(lx, trussBotY - 0.14, z + 4, 0.52, 0.12, 0.52, DARK_STEEL, steel)
      b.block(lx, trussBotY - 0.21, z + 4, 0.44, 0.03, 0.44, WARM_LED, glow)
    }
  }

  // Centerline V-columns anchored strictly inside the 4 non-walkable stairwell backs & end fences
  for (const cz of [-115.0, -81.45, -10.55, 10.55, 81.45, 115.0]) {
    b.block(p.x, y + 1.55, cz, 0.42, 3.1, 0.42, WHITE_STEEL, steel)
    b.block(p.x, y + 0.12, cz, 0.56, 0.24, 0.56, DARK_STEEL, steel)
    // Forking V-arms cradling the space-frame canopy
    for (const sx of [-1, 1]) {
      b.pipe(p.x, y + 2.95, cz, p.x + sx * 3.1, trussBotY, cz, 0.22, WHITE_STEEL, steel, true)
    }
  }
  // Lift-shaft top V-bracket at z = 46 (springs from y = 13.65 above lift housing)
  for (const sx of [-1, 1]) {
    b.pipe(p.x, y + 3.65, 46, p.x + sx * 2.6, trussBotY, 46, 0.2, WHITE_STEEL, steel, true)
  }
  // Slim east-side steel portal extensions aligned directly over the x = 21.0 viaduct columns
  for (let z = -96; z <= 96; z += 24) {
    b.block(21.0, 11.2 + (trussTopY - 11.2) / 2, z, 0.34, trussTopY - 11.2, 0.38, LIGHT_GRAY, steel)
    b.pipe(21.0, trussBotY - 0.5, z, xMax, trussBotY, z, 0.18, WHITE_STEEL, steel, true)
  }

  b.finish()
  group.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = false
  })
}

function buildConventionalRoofs(scene: T.Scene) {
  const convPlatforms = platforms.filter((p) => !p.shinkansen && p.number >= 3)
  const group = new T.Group()
  group.name = 'roof-conv-3-10'
  scene.add(group)
  const b = new Batch(group)

  for (const p of convPlatforms) {
    const y = p.y // 6 m
    const z0 = p.zFrom - 1.5
    const z1 = p.zTo + 1.5
    const length = z1 - z0
    const midZ = (z0 + z1) / 2
    const halfSpan = p.width / 2 + 1.15 // overhangs tracks slightly while leaving sky slot over track center
    const spineY = y + 4.78
    const eaveY = y + 5.42
    const wingW = halfSpan + 0.1
    const slope = Math.atan2(eaveY - spineY, halfSpan)

    // Folded-plate butterfly canopy wings (classic JR East V-valley profile!)
    for (const sx of [-1, 1]) {
      const cx = p.x + sx * (halfSpan / 2)
      const cy = (spineY + eaveY) / 2
      b.block(cx, cy + 0.12, midZ, wingW, 0.14, length, ROOF_PANEL, solid, 0, 0, sx * slope)
      b.block(cx, cy, midZ, wingW - 0.1, 0.08, length, SOFFIT_CREAM, solid, 0, 0, sx * slope)
      // Outer fascia valance & rainwater gutter
      b.block(p.x + sx * halfSpan, eaveY + 0.06, midZ, 0.14, 0.36, length, LIGHT_GRAY, steel)
      // Continuous warm-white LED linear lighting trough under each wing
      b.block(p.x + sx * (p.width * 0.28), spineY + 0.2, midZ, 0.22, 0.07, length - 4, DARK_STEEL, steel)
      b.block(p.x + sx * (p.width * 0.28), spineY + 0.155, midZ, 0.15, 0.025, length - 4, WARM_LED, glow)
    }

    // Central spine box girder
    b.block(p.x, spineY - 0.04, midZ, 0.54, 0.32, length, WHITE_STEEL, steel)

    // Transverse folded-plate structural ribs every 10 m
    for (let z = Math.ceil(z0 / 10) * 10; z <= z1; z += 10) {
      for (const sx of [-1, 1]) {
        b.pipe(p.x, spineY - 0.08, z, p.x + sx * halfSpan, eaveY - 0.08, z, 0.16, WHITE_STEEL, steel, true)
      }
    }

    // Signature JR East V-columns anchored inside the 4 closed stairwell backs & platform end fences
    for (const cz of [p.zFrom, -81.45, -10.55, 10.55, 81.45, p.zTo]) {
      b.block(p.x, y + 1.48, cz, 0.4, 2.96, 0.4, WHITE_STEEL, steel)
      b.block(p.x, y + 0.12, cz, 0.54, 0.24, 0.54, DARK_STEEL, steel)
      for (const sx of [-1, 1]) {
        b.pipe(p.x, y + 2.8, cz, p.x + sx * 2.75, spineY + 0.24, cz, 0.2, WHITE_STEEL, steel, true)
      }
    }
    // Lift-shaft top V-bracket at z = 46 (springs from y = 9.65 above lift enclosure)
    for (const sx of [-1, 1]) {
      b.pipe(p.x, y + 3.65, 46, p.x + sx * 2.4, spineY + 0.22, 46, 0.18, WHITE_STEEL, steel, true)
    }
  }

  // Inter-track viaduct portal columns & V-cantilever struts (strictly in non-walkable track gaps,
  // starting cleanly at y = 5.30 m ABOVE the 1F concourse ceiling at y = 5.12 m!)
  for (const [mx, zLim] of [
    [21.0, 118],
    [39.0, 118],
    [56.88, 120],
    [75.0, 142],
    [93.9, 142],
  ] as const) {
    const colBot = 5.3
    const colTop = 11.2
    const colH = colTop - colBot
    for (let z = -zLim; z <= zLim; z += 24) {
      b.block(mx, colBot + colH / 2, z, 0.34, colH, 0.42, LIGHT_GRAY, steel)
      b.block(mx, colTop, z, 0.56, 0.24, 0.56, DARK_STEEL, steel)
      if (mx > 22) {
        b.pipe(mx, 10.2, z, mx - 2.6, 11.32, z, 0.14, WHITE_STEEL, steel, true)
      }
      if (mx < 93) {
        b.pipe(mx, 10.2, z, mx + 2.6, 11.32, z, 0.14, WHITE_STEEL, steel, true)
      }
    }
  }

  b.finish()
  group.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = false
  })
}

function buildShinkansenArchedRoofs(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'roof-shinkansen-14-23'
  scene.add(group)
  const b = new Batch(group)

  // 5 sweeping arched steel truss bays spanning all 10 Shinkansen tracks (20-23 & 14-19).
  // Portal columns stand strictly on non-walkable inter-track viaduct medians (x = 93.9..185.4).
  const bays = [
    { x0: 93.9, x1: 113.0, z0: -156, z1: 156, platX: 104, jrCentral: false },
    { x0: 113.0, x1: 131.0, z0: -156, z1: 156, platX: 122, jrCentral: false },
    { x0: 131.0, x1: 149.0, z0: -166, z1: 166, platX: 140, jrCentral: true },
    { x0: 149.0, x1: 167.0, z0: -166, z1: 166, platX: 158, jrCentral: true },
    { x0: 167.0, x1: 185.4, z0: -166, z1: 166, platX: 176, jrCentral: true },
  ] as const

  const springY = 11.55
  const archRise = 2.45 // arch underside peaks at 14.0 m, top chord at 14.8 m
  const trussDepth = 0.78
  const archY = (u: number) => springY + archRise * (1 - (2 * u - 1) ** 2)

  // 1. Inter-track viaduct median steel H-columns & longitudinal valley gutters
  const colLines = [
    { x: 93.9, zLim: 156 },
    { x: 113.0, zLim: 156 },
    { x: 131.0, zLim: 166 },
    { x: 149.0, zLim: 166 },
    { x: 167.0, zLim: 166 },
    { x: 185.4, zLim: 166 },
  ] as const

  for (const col of colLines) {
    const spanZ = col.zLim * 2
    const colBot = 5.3
    const colH = springY - colBot
    // Longitudinal box girder & drainage gutter along arch springings
    b.block(col.x, springY + 0.15, 0, 0.56, 0.52, spanZ, LIGHT_GRAY, steel)
    // Slim steel H-columns starting at y = 5.30 m (cleanly above 1F ceiling at 5.12 m;
    // 0.36 m X-width leaves > 0.30 m air gap from passing Shinkansen bodies!)
    for (let z = -col.zLim + 6; z <= col.zLim - 6; z += 20) {
      b.block(col.x, colBot + colH / 2, z, 0.36, colH, 0.54, LIGHT_GRAY, steel)
      b.block(col.x, colBot + 0.15, z, 0.44, 0.3, 0.7, DARK_STEEL, steel)
    }
  }

  // 2. Arched steel lattice trusses, skylight crowns & warm platform LED lighting strips
  const segments = 6
  for (const bay of bays) {
    const spanX = bay.x1 - bay.x0
    const spanZ = bay.z1 - bay.z0
    const midX = (bay.x0 + bay.x1) / 2

    // Longitudinal roof shell panels along each arch facet (opaque outer wings + translucent glass skylight crown!)
    for (let s = 0; s < segments; s++) {
      const u0 = s / segments
      const u1 = (s + 1) / segments
      const xa = bay.x0 + u0 * spanX
      const xb = bay.x0 + u1 * spanX
      const ya = archY(u0) + trussDepth
      const yb = archY(u1) + trussDepth
      const segW = Math.hypot(xb - xa, yb - ya) + 0.08
      const angle = Math.atan2(yb - ya, xb - xa)
      const isSkylight = s === 2 || s === 3
      b.block(
        (xa + xb) / 2,
        (ya + yb) / 2 + 0.06,
        0,
        segW,
        isSkylight ? 0.07 : 0.14,
        spanZ,
        isSkylight ? 0xaecad8 : bay.jrCentral ? 0xdde3e8 : 0xe4e5de,
        isSkylight ? glass : solid,
        0,
        0,
        angle,
      )
      // Longitudinal steel purlin at each facet joint
      if (s > 0) {
        b.block(xa, ya - 0.04, 0, 0.14, 0.22, spanZ, WHITE_STEEL, steel)
      }
    }

    // Sweeping parabolic steel lattice arch ribs every 20 m along Z
    for (let z = bay.z0 + 6; z <= bay.z1 - 6; z += 20) {
      for (let s = 0; s < segments; s++) {
        const u0 = s / segments
        const u1 = (s + 1) / segments
        const xa = bay.x0 + u0 * spanX
        const xb = bay.x0 + u1 * spanX
        const ya = archY(u0)
        const yb = archY(u1)
        // Lower & upper curved truss chords
        b.pipe(xa, ya, z, xb, yb, z, 0.18, WHITE_STEEL, steel, true)
        b.pipe(xa, ya + trussDepth, z, xb, yb + trussDepth, z, 0.18, WHITE_STEEL, steel, true)
        // Diagonal lattice web struts
        const xm = (xa + xb) / 2
        const ym = (ya + yb) / 2
        b.pipe(xa, ya, z, xm, ym + trussDepth, z, 0.1, LIGHT_GRAY, steel)
        b.pipe(xm, ym + trussDepth, z, xb, yb, z, 0.1, LIGHT_GRAY, steel)
      }
      // Subtle horizontal tension tie-rod spanning arch springings
      b.pipe(bay.x0 + 0.3, springY + 0.05, z, bay.x1 - 0.3, springY + 0.05, z, 0.065, 0x8e98a0, steel)
    }

    // Twin continuous warm-white LED lighting strips directly over each Shinkansen island platform
    for (const dx of [-2.85, 2.85]) {
      const lx = bay.platX + dx
      const ly = bay.jrCentral ? 11.18 : 11.08
      b.block(lx, ly + 0.08, 0, 0.28, 0.1, spanZ - 6, DARK_STEEL, steel)
      b.block(lx, ly + 0.02, 0, 0.2, 0.03, spanZ - 6, WARM_LED, glow)
      // Suspension hangers from arch ribs to light bar every 20 m
      for (let z = bay.z0 + 6; z <= bay.z1 - 6; z += 20) {
        const u = (lx - bay.x0) / spanX
        const topY = archY(u)
        b.block(lx, (ly + 0.12 + topY) / 2, z, 0.05, topY - (ly + 0.12), 0.05, 0x626b74, steel)
      }
    }

    // North & South gable end translucent windscreens framing the Shinkansen train-shed ends
    for (const endZ of [bay.z0, bay.z1]) {
      b.block(midX, springY + archRise * 0.52, endZ, spanX - 0.6, archRise * 0.72, 0.06, 0x9ab8c8, glass)
      b.block(midX, springY + 0.15, endZ, spanX, 0.28, 0.24, LIGHT_GRAY, steel)
    }
  }

  b.finish()
  group.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = false
  })
}
