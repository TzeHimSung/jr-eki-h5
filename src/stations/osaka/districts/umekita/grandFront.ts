import * as T from 'three'
import {
  Batch,
  contact,
  glass,
  glow,
  label,
  onResetArt,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { doubleBanner, signMaterial, umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { ARCH_GLASS_COLOR, archGlass, drawPortalThreshold } from '../../station/portalKit.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import {
  approachPosts,
  atriumEdge,
  forestTreeCenter,
  grandDeckPlanterBenches,
  grandDeckTotems,
  grandRows,
  masts,
  northEdge,
  northWing,
  perimeter,
  southEastGlaze,
  southEdge,
  southWing,
} from './grandLayout.ts'
import { greeneryKit } from './parkFlora.ts'
import { planter } from '../interiors/planter.ts'
import {
  GFO_ENVELOPE_TOP,
  GFO_LIFT_SHAFTS,
  GFO_NORTH_SPANDREL_LEVELS,
  GFO_SLAB_METRICS,
  GFO_SOUTH_SPANDREL_LEVELS,
  GFO_TOWER_COLLARS,
  NORTH_TOWER_B_RING,
  NORTH_TOWER_C_RING,
  SOUTH_SOZO_SLOT,
  SOUTH_TOWER_A_RING,
} from './gfoCoreLayout.ts'
import { GFO_IC_1F_ZONE_BOX } from './gfoInterContinentalLayout.ts'
import { GFO_SOUTH_MID_ESCALATORS, gfoSouth6fOverlookFacadeEdges } from './gfoSouthMidLayout.ts'
import { GFO_NORTH_MID_ESCALATORS } from './gfoNorthMidLayout.ts'
import { gfoNorth6fWindowEdges, gfoNorth9fTowerBCollarMinY } from './gfoNorthTopLayout.ts'
import { boxToRingUV, gfoSouth9fTowerACollarMinY } from './gfoSouthTopLayout.ts'
import { glazedStrip, wallRuns } from '../interiors/office.ts'
import { showcases } from '../interiors/showcases.ts'
import type { Site } from '../../../../kit/floorplan.ts'

const fin = 0x303236,
  lip = 0xb2b0a4,
  pearl = 0xe8e7de
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 28)
const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(g: G): G {
  ownedGeos.push(g)
  return g
}
onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
})
const ivory = new T.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.57, side: T.FrontSide })
ivory.customProgramCacheKey = () => 'grand-front-ivory-panels'
ivory.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 panel;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n panel=position.xy;')
  shader.fragmentShader =
    'varying vec2 panel;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 p=abs(fract(panel/vec2(2.,1.2))-.5);
    float seam=smoothstep(.488,.496,max(p.y,p.x));
    vec2 cell=abs(fract(panel/vec2(8.,4.8))-.5);
    float slot=smoothstep(.202,.209,cell.x)*(1.-smoothstep(.233,.243,cell.x));
    float light=slot*step(.045,cell.y);
    float vent=step(cell.x,.045)*step(cell.y,.255);
    diffuseColor.rgb*=1.-.43*seam-.56*vent*(.65+.32*sin(355.*cell.y))-.64*slot;
    totalEmissiveRadiance+=vec3(2.2,1.83,1.42)*light;
  `,
    )
}
function makeDownShape(
  outline: readonly Point[],
  holes: readonly (readonly Point[])[],
  tileMeters = 0,
): T.ShapeGeometry {
  const path = (ring: readonly Point[]) => ring.map(([x, z]) => new T.Vector2(x, z))
  const shape = new T.Shape(path(outline))
  for (const h of holes) if (h.length) shape.holes.push(new T.Path(path(h)))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}
function floorBand(b: Batch, outline: Point[], hole: Point[], y: number, extraHoles: readonly Point[][] = []) {
  const holes = [hole, ...extraHoles].filter((h) => h.length > 0)
  b.block(0, y - 0.43, 0, 1, 1, 1, pearl, ivory, 0, Math.PI / 2, 0, makeDownShape(outline, holes))
}
function galleryEdge(b: Batch, hole: Point[], y: number, trim: number) {
  const plaster = archPlasterMat()
  const pane = archGlass()
  wallRuns(hole, (x, z, angle, len) => {
    b.block(x, y - 0.4, z, len + 0.04, 0.79, 0.28, trim, plaster, angle)
    b.block(x, y - 0.12, z, len + 0.04, 0.058, 0.337, 0xeec98b, glow, angle)
    b.block(x, y - 0.76, z, len + 0.04, 0.062, 0.32, 0x464542, steel, angle)
    b.block(x, y + 0.61, z, len, 1.06, 0.048, ARCH_GLASS_COLOR, pane, angle)
    b.block(x, y + 1.16, z, len + 0.036, 0.094, 0.082, 0x545553, steel, angle)
    const n = Math.round(len / 1.64)
    for (let i = 0; i < n; i++) {
      const [a, c] = localPoint(x, z, angle, len * (i / n - 0.5), 0)
      b.block(a, y + 0.52, c, 0.04, 1.13, 0.046, steelGray, steel, angle)
    }
  })
}

function roofDeck(b: Batch, outline: readonly Point[], hole: readonly Point[], y: number, color: number) {
  const path = (ring: readonly Point[]) => ring.map(([x, z]) => new T.Vector2(x, -z))
  const shape = new T.Shape(path(outline))
  if (hole.length) shape.holes.push(new T.Path(path(hole)))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.0, uv.getY(i) / 3.0)
  uv.needsUpdate = true
  b.block(0, y, 0, 1, 1, 1, color, jrPbr().flamedGranite, 0, -Math.PI / 2, 0, geo)
}

function envelope(g: T.Group, site: Site, panes: T.Material) {
  const b = new Batch(g),
    north = site === northWing,
    // Cap both South & North podium curtain walls at the 9F Open-Sky Terrace Garden deck
    // (y = 33.0) so North 9F West Terrace views of Umeda Sky Building & Grand Green stay open!
    top = north ? 33.0 : GFO_ENVELOPE_TOP.south,
    spandrels = north ? GFO_NORTH_SPANDREL_LEVELS : GFO_SOUTH_SPANDREL_LEVELS,
    paneGlass = archGlass()
  const portalExtSign = umedaFaceMaterial(
    {
      jp: 'GRAND FRONT OSAKA',
      en: north ? 'NORTH BUILDING' : 'SOUTH BUILDING',
      align: 'center',
    },
    4.6,
    0.44,
    'grandFront',
    north ? 'Grand Front North portal fascia exterior' : 'Grand Front South portal fascia exterior',
  )
  const portalIntSign = umedaFaceMaterial(
    { jp: '出口  EXIT', en: 'GRAND FRONT OSAKA', align: 'center' },
    4.6,
    0.44,
    'grandFront',
    north ? 'Grand Front North portal fascia interior' : 'Grand Front South portal fascia interior',
  )
  for (const { site: anchor, y, x, z, yaw, length: w, open, jambs, edge } of perimeter) {
    if (site !== anchor) continue
    const at = (u: number, depth: number) => localPoint(x, z, yaw, u, depth)
    const segment = (
      u: number,
      v: number,
      h: number,
      W: number,
      H: number,
      D: number,
      color: number,
      m: T.Material = solid,
    ) => {
      const [X, Z] = at(u, v)
      b.block(X, h, Z, W, H, D, color, m, yaw)
    }
    if (!open) {
      segment(0, 0, y + 2.86, w, 5.65, 0.055, ARCH_GLASS_COLOR, paneGlass)
      for (const h of [0.13, 1.29, 4.35, 5.4]) segment(0, 0, y + h, w, 0.093, 0.174, fin, steel)
      for (let j = -w / 2 + 0.07; j < w / 2; j += 1.64) segment(j, 0, y + 2.76, 0.112, 5.6, 0.124, fin, steel)
    } else {
      for (const side of jambs) segment(side * (w / 2 - 0.11), 0, y + 2.87, 0.21, 5.73, 0.23, fin, steel)
      const isSouthBridgeMouth = !north && y === 6 && edge === 0
      // South 2F Edge 0 spans [-5.8, 33.4] (39.2 m), with [13.6, 33.4] glazed by southEastGlaze.
      // Keep the full open pedestrian deck span [-5.64, 13.56] 100% open (no doors / no mat).
      let u0 = -w / 2 + (jambs.includes(-1) ? 0.23 : 0.16)
      let u1 = w / 2 - (jambs.includes(1) ? 0.23 : 0.2)
      if (isSouthBridgeMouth) {
        u0 = -w / 2 + 0.16
        u1 = southEastGlaze.u0 - x - 0.04
      }
      const portalW = u1 - u0
      const uCenter = (u0 + u1) * 0.5
      const [px, pz] = at(uCenter, 0)
      drawPortalThreshold(b, {
        x: px,
        y,
        z: pz,
        yaw,
        width: portalW,
        doorHeight: isSouthBridgeMouth ? 3.35 : 3.15,
        topHeight: 5.37,
        frameColor: 0x2a2d32,
        accentColor: 0xc2b9a7,
        depth: 0.34,
        doors: isSouthBridgeMouth ? 'none' : 'open-in',
        jambs: isSouthBridgeMouth ? [1] : jambs,
        doorLeafDepth: 0.88,
        transom: true,
        headerBand: 0.56,
        headerColor: 0x26292e,
        mat: !isSouthBridgeMouth,
        matSide: -1,
        downlight: true,
      })
      if (portalW >= 5.2) {
        const [ex, ez] = localPoint(px, pz, yaw, 0, 0.176)
        const [ix, iz] = localPoint(px, pz, yaw, 0, -0.176)
        b.wall(ex, y + 5.09, ez, 4.6, 0.44, yaw, portalExtSign)
        b.wall(ix, y + 5.09, iz, 4.6, 0.44, yaw + Math.PI, portalIntSign)
      }
    }
    // Slab-aligned curtain spandrels sealing 1F ceiling (5.32..6.00) & 2F ceiling (11.47..12.02)
    if (y === 0) {
      segment(0, 0, 5.66, w + 0.16, 0.68, 0.45, fin, steel)
      segment(0, 0.28, 5.38, w + 0.068, 0.068, 0.12, warm, glow)
    } else {
      segment(0, 0, 11.745, w + 0.16, 0.55, 0.51, fin, steel)
      segment(0, 0.32, 11.46, w + 0.11, 0.068, 0.14, 0xffe5b8, glow)
    }
    if (y === 0) continue
    const n = Math.max(1, Math.ceil(w / 19))
    // South 6F NW Observation Lounge & North 6F UMEKITA FLOOR West Window Area:
    // omit opaque office panes across the 6F band (y in [22, 26]) so the glazing
    // overlooks Grand Green Osaka & Umeda Sky Building cleanly.
    const { y0: sViewY0, y1: sViewY1, edgeIndices: sEdgeIndices } = gfoSouth6fOverlookFacadeEdges
    const { y0: nViewY0, y1: nViewY1, edgeIndices: nEdgeIndices } = gfoNorth6fWindowEdges
    const bands: [number, number][] =
      !north && (sEdgeIndices as readonly number[]).includes(edge)
        ? [
            [12, sViewY0],
            [sViewY1, top],
          ]
        : north && (nEdgeIndices as readonly number[]).includes(edge)
          ? [
              [12, nViewY0],
              [nViewY1, top],
            ]
          : [[12, top]]
    for (let j = 0; j < n; j++) {
      const [a, c] = at(((j + 0.5) / n - 0.5) * w, -0.71)
      for (const [y0, y1] of bands) b.wall(a, (y0 + y1) / 2, c, w / n + 0.045, y1 - y0, yaw, panes)
    }
    segment(0, 0, (top + 12) / 2, w + 0.042, top - 12, 0.08, 0x8da0ad, glass)
    // Closely spaced vertical fins follow the curved Umekita elevation.
    const bays = Math.max(1, Math.round(w / (north ? 1.61 : 1.17)))
    for (let j = 0; j < bays; j++) {
      const u = w * (j / bays - 0.5)
      segment(
        u,
        0.123,
        (top + 12) / 2,
        0.148,
        top - 11.8,
        j % 3 ? 0.57 : 0.885,
        north ? 0x434a4b : 0x473e36,
        steel,
      )
      if (j % 3 === 0) segment(u, 0.577, (top + 12) / 2, 0.079, top - 12, 0.067, 0xab997c, steel)
    }
    for (const h of spandrels) {
      if (h <= 12.05 || h >= top - 0.05) continue
      // 0.55 m spandrel aligned to real floor slab & ceiling plenum ([h - 0.53, h + 0.02])
      segment(0, 0, h - 0.255, w + 0.16, 0.55, 0.51, fin, steel)
      segment(0, 0.32, h - 0.54, w + 0.11, 0.068, 0.14, 0xffe5b8, glow)
    }
    // Roof cornice spandrel seals 8F ceiling (32.58) cleanly up to 9F terrace curb (33.125)
    segment(0, 0, top - 0.15, w + 0.24, 0.55, 1.43, lip, steel)
    segment(0, 0.74, top - 0.2, w + 0.22, 0.14, 0.082, 0xffd58a, glow)
  }
  // Glaze the eastern stretch of Grand Front South 2F south facade (east of the trimmed
  // straight connecting deck at x = 13.9, u = 13.6..33.4) matching envelope() mullions.
  if (!north) {
    const { u0, u1, v } = southEastGlaze
    const gw = u1 - u0,
      cx = (u0 + u1) / 2
    b.block(cx, 8.86, v, gw, 5.65, 0.055, ARCH_GLASS_COLOR, paneGlass)
    for (const h of [0.13, 1.29, 4.35, 5.4]) b.block(cx, 6 + h, v, gw, 0.093, 0.174, fin, steel)
    for (let j = u0 + 0.07; j < u1; j += 1.64) b.block(j, 8.76, v, 0.112, 5.6, 0.124, fin, steel)
    b.block(u0 + 0.11, 8.87, v, 0.21, 5.73, 0.23, fin, steel)
  }
  b.finish()
}

type TowerShellOpts = {
  panes?: T.Material
  glassColor: number
  glassMat?: T.Material
  mullionColor: number
  mullionSpacing: number
  mullionWidth: number
  mullionDepth: number
  spandrelYs: readonly number[]
  spandrelColor: number
  corniceY?: number
  corniceColor?: number
  corniceGlow?: number
  capBottomY?: number
  capBottomColor?: number
}

function buildTowerCollar(
  b: Batch,
  outline: readonly Point[],
  y0: number,
  y1: number,
  opts: TowerShellOpts,
) {
  const h = y1 - y0
  const yMid = (y0 + y1) * 0.5
  const ring = [...outline]
  wallRuns(ring, (x, z, angle, len) => {
    const at = (u: number, depth: number) => localPoint(x, z, angle, u, depth)
    if (opts.panes) {
      const segs = Math.max(1, Math.ceil(len / 28))
      for (let i = 0; i < segs; i++) {
        const [a, c] = at(((i + 0.5) / segs - 0.5) * len, -0.09)
        b.wall(a, yMid, c, len / segs + 0.02, h - 0.04, angle, opts.panes)
      }
    }
    const [gx, gz] = at(0, -0.035)
    b.block(gx, yMid, gz, len + 0.02, h - 0.04, 0.045, opts.glassColor, opts.glassMat ?? glass, angle)
    const bays = Math.max(1, Math.round(len / opts.mullionSpacing))
    for (let i = 0; i <= bays; i++) {
      const [mx, mz] = at(len * (i / bays - 0.5), 0.02)
      b.block(mx, yMid, mz, opts.mullionWidth, h - 0.06, opts.mullionDepth, opts.mullionColor, steel, angle)
    }
    for (const sy of opts.spandrelYs) {
      const [sx, sz] = at(0, 0.035)
      b.block(sx, sy, sz, len + 0.06, 0.24, 0.26, opts.spandrelColor, steel, angle)
    }
    if (opts.corniceY !== undefined) {
      const [cx, cz] = at(0, 0.085)
      b.block(cx, opts.corniceY, cz, len + 0.12, 0.36, 0.3, opts.corniceColor ?? opts.spandrelColor, steel, angle)
      if (opts.corniceGlow !== undefined) {
        const [lx, lz] = at(0, 0.245)
        b.block(lx, opts.corniceY - 0.14, lz, len + 0.08, 0.065, 0.06, opts.corniceGlow, glow, angle)
      }
    }
  })
  if (opts.capBottomY !== undefined) {
    roofDeck(b, outline, [], opts.capBottomY, opts.capBottomColor ?? 0x3b3f44)
  }
}

function towerACollar(g: T.Group) {
  const b = new Batch(g)
  const { y0, y1, plateauY } = GFO_TOWER_COLLARS.towerA
  // Start opaque Tower A office panes cleanly above the 9F Cosmopolitan & Sky Lobby ceiling
  // (y >= gfoSouth9fTowerACollarMinY = 37.85) so 9F glazing & 3 terrace doors stay 100% open!
  const collarY0 = Math.max(y0, gfoSouth9fTowerACollarMinY)
  buildTowerCollar(b, SOUTH_TOWER_A_RING, collarY0, y1 - 0.07, {
    panes: glazedStrip(9471, 0x1d2834, false, 4, 16),
    glassColor: 0x7ea0ba,
    mullionColor: 0x353b42,
    mullionSpacing: 1.9,
    mullionWidth: 0.11,
    mullionDepth: 0.22,
    spandrelYs: [37.98, 41.1, 45.1],
    spandrelColor: 0x2d3238,
    corniceY: plateauY,
    corniceColor: 0x383e45,
  })
  b.finish()
}

function towersBCCollars(g: T.Group) {
  const b = new Batch(g)
  const { towerB, towerCShaft, towerCSkyLobby } = GFO_TOWER_COLLARS
  // Tower B office shaft seamlessly meeting PLATEAU 99632e72 south office tower at y = 82.0;
  // lifted cleanly above Tower B 9F Sky Lobby ceiling (y >= gfoNorth9fTowerBCollarMinY = 37.85)
  // so 9F Sky Lobby panoramic windows & terrace doors stay 100% clear!
  const towerBY0 = Math.max(towerB.y0, gfoNorth9fTowerBCollarMinY)
  buildTowerCollar(b, NORTH_TOWER_B_RING, towerBY0, towerB.y1 - 0.07, {
    panes: glazedStrip(9961, 0x1f2b38, false, 10, 18),
    glassColor: 0x82a4bf,
    mullionColor: 0x383f46,
    mullionSpacing: 2.35,
    mullionWidth: 0.12,
    mullionDepth: 0.24,
    spandrelYs: [37.98, 43.75, 48.0, 52.25, 56.5, 60.75, 65.0, 69.25, 73.5, 77.75],
    spandrelColor: 0x2e343b,
    corniceY: towerB.plateauY,
    corniceColor: 0x3c434b,
  })
  // Tower C / InterContinental lower ribbed hotel shaft (y = 35.15..75.95) matching PLATEAU RIBBED style
  buildTowerCollar(b, NORTH_TOWER_C_RING, towerCShaft.y0, towerCShaft.y1 - 0.08, {
    panes: glazedStrip(9962, 0x2d2824, true, 10, 16),
    glassColor: 0x8d9ca6,
    mullionColor: 0x6b5744,
    mullionSpacing: 1.85,
    mullionWidth: 0.13,
    mullionDepth: 0.28,
    spandrelYs: [35.3, 40.3, 45.4, 50.5, 55.6, 60.7, 65.8, 70.9],
    spandrelColor: 0x463a30,
    corniceY: 75.86,
    corniceColor: 0x4a3d33,
    corniceGlow: 0xffe0aa,
    capBottomY: 35.16,
    capBottomColor: 0x45423f,
  })
  // Clean exterior base slab underside at y = 75.78 beneath future InterContinental 20F floor (y = 76.0)
  roofDeck(b, NORTH_TOWER_C_RING, [], 75.78, 0x4a423b)
  // Tower C 20F Sky Lobby panoramic exterior curtain wall (y = 76.0..82.05) — desaturated low-iron
  // architectural glazing only (ZERO opaque panes blocking the 20F sky lobby panorama!).
  buildTowerCollar(b, NORTH_TOWER_C_RING, towerCSkyLobby.y0 + 0.02, towerCSkyLobby.y1 - 0.08, {
    glassColor: ARCH_GLASS_COLOR,
    glassMat: archGlass(),
    mullionColor: 0x3a322c,
    mullionSpacing: 2.6,
    mullionWidth: 0.1,
    mullionDepth: 0.18,
    spandrelYs: [79.4],
    spandrelColor: 0x463b32,
    corniceY: towerCSkyLobby.plateauY,
    corniceColor: 0x4c4036,
    corniceGlow: 0xffe4b4,
  })
  b.finish()
}

function promenade(g: T.Group) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const slot: Point[] = SOUTH_SOZO_SLOT.map(([x, z]) => [x, z])

  // Complete South 1F suspended ceiling at GFO_SLAB_METRICS['1F'].ceilingY (5.32 m),
  // punched cleanly over both 1F->2F stair/escalator wells and both South lift shafts.
  const south1fWells = [
    { u0: -12.67, u1: -7.73, v0: -34.2, v1: -21.8 },
    { u0: -31.99, u1: -28.01, v0: -96.2, v1: -83.8 },
  ] as const
  const south1fHoles: Point[][] = [
    ...south1fWells.map((w) => boxToRingUV(w, 0)),
    boxToRingUV(GFO_LIFT_SHAFTS.grandFrontSouthLift.shaftBox, 0.02),
    boxToRingUV(GFO_LIFT_SHAFTS.gfoSouthEastLift.shaftBox, 0.02),
  ]
  const ceil1fY = GFO_SLAB_METRICS['1F'].ceilingY! // 5.32
  b.block(
    0,
    ceil1fY,
    0,
    1,
    1,
    1,
    0xf4f0e8,
    plaster,
    0,
    Math.PI / 2,
    0,
    makeDownShape(southEdge, south1fHoles, 2.4),
  )
  for (const well of south1fWells) {
    addWellCollar(b, {
      x0: well.u0,
      x1: well.u1,
      z0: well.v0,
      z1: well.v1,
      yLo: ceil1fY - 0.01,
      yHi: 5.99,
      thickness: 0.12,
      outset: 0.02,
      wallColor: 0xf0ece2,
      trimColor: 0x8e724a,
      wallMaterial: plaster,
      trimMaterial: pbr.brushedBronze,
    })
  }

  // Clean 2F interior ceiling cap outside Sozo-no-michi (y = 11.55,
  // cleanly above Apple Umeda 11.16 and below 3F = 12.0). The 2F -> 3F
  // escalator well hole matches 3F floorHoles (pad = 0.02) and is lined with a full well collar.
  const southEsc2to3 = GFO_SOUTH_MID_ESCALATORS[0].well
  floorBand(b, southEdge, slot, 11.98, [boxToRingUV(southEsc2to3, 0.02)])
  addWellCollar(b, {
    x0: southEsc2to3.u0 - 0.02,
    x1: southEsc2to3.u1 + 0.02,
    z0: southEsc2to3.v0 - 0.02,
    z1: southEsc2to3.v1 + 0.02,
    yLo: 11.54,
    yHi: 12.01,
    thickness: 0.12,
    outset: 0.02,
    wallColor: 0xf0ece2,
    trimColor: 0x8e724a,
    wallMaterial: plaster,
    trimMaterial: pbr.brushedBronze,
  })
  // Upper plenum bulkhead sealing Apple Umeda 2F roof rim (11.238) cleanly to South 2F ceiling (11.55)
  // while preserving Apple's curved front corners (u in [4.3, 31.3], v in [-27.2, 7.8], r = 2.6).
  const appleBulkY = 11.395
  const appleBulkH = 0.31
  b.block(17.8, appleBulkY, 7.72, 21.8, appleBulkH, 0.16, 0xf2eee6, plaster)
  b.block(17.8, appleBulkY, -27.12, 27.0, appleBulkH, 0.16, 0xf2eee6, plaster)
  b.block(4.38, appleBulkY, -11.0, 0.16, appleBulkH, 32.4, 0xf2eee6, plaster)
  b.block(31.22, appleBulkY, -11.0, 0.16, appleBulkH, 32.4, 0xf2eee6, plaster)
  for (const sgn of [-1, 1]) {
    const cx = 17.8 + sgn * (13.5 - 2.6)
    const cz = 7.8 - 2.6
    const segs = 8
    const r = 2.52
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * (Math.PI / 2)
      const a1 = ((i + 1) / segs) * (Math.PI / 2)
      const p0u = cx + sgn * Math.cos(a0) * r
      const p0v = cz + Math.sin(a0) * r
      const p1u = cx + sgn * Math.cos(a1) * r
      const p1v = cz + Math.sin(a1) * r
      const segLen = Math.hypot(p1u - p0u, p1v - p0v)
      const yaw = Math.atan2(p0v - p1v, p1u - p0u)
      b.block((p0u + p1u) * 0.5, appleBulkY, (p0v + p1v) * 0.5, segLen + 0.03, appleBulkH, 0.16, 0xf2eee6, plaster, yaw)
    }
  }

  // Continuous recessed ceiling cove bulkheads sealing the 23 cm step between the
  // ivory 2F ceiling (y=11.55 at x=-5.77/+4.16) and the recessed timber soffit (y=11.44).
  for (const bx of [-5.66, 4.06]) {
    b.block(bx, 11.46, -51.58, 0.46, 0.24, 104.85, pearl, plaster)
  }
  // Authentic double-height Sozo-no-michi 2F coffered timber & brass soffit cleanly at
  // y = 11.44 (below 3F = 12.0; upgraded from bare solid to walnut PBR wood coffers).
  for (let i = 0; i < 41; i++) {
    const z = -1.36 - 2.51 * i
    const lit = i % 14 === 10 || i % 14 === 11
    for (let k = -2; k <= 2; k++) {
      b.block(
        -0.77 + k * 1.91,
        11.44,
        z,
        1.896,
        0.12,
        2.495,
        lit ? 0xfffbdd : k % 2 ? 0xd8c6b0 : 0xc6ae94,
        lit ? glow : pbr.walnut,
      )
      b.block(-1.71 + k * 1.91, 11.35, z, 0.047, 0.042, 2.51, brass, steel)
    }
    for (const s of [-1, 1]) {
      b.block(-0.8 + s * 4.62, 11.24, z, 0.141, 0.11, 2.5, 0xffe2b2, glow)
      for (const d of [0.04, 0.19])
        b.block(-0.9 + s * (4.01 + d), 6.021, z, 0.048, 0.024, 2.5, 0x745d45, steel)
      b.dot(-0.84 + s * 3.561, 11.31, z, 0.189, 0.04, 0.174, warm, glow, true)
    }
  }
  umedaHangingSign(b, {
    x: -1,
    y: 9.43,
    z: -39,
    w: 5.4,
    h: 0.88,
    rot: 0,
    ceilingY: 11.34,
    theme: 'grandFront',
    front: {
      jp: '北館・ナレッジキャピタル',
      en: 'North Building / Knowledge Capital',
      arrow: 'up',
    },
    back: {
      jp: 'JR大阪駅・うめきた広場',
      en: 'JR Osaka Station / Umekita Plaza',
      badges: ['JR'],
      arrow: 'up',
    },
    name: 'Sozo no Michi South-to-North',
  })
  umedaHangingSign(b, {
    x: -1,
    y: 9.48,
    z: -94,
    w: 5.4,
    h: 0.88,
    rot: Math.PI,
    ceilingY: 11.34,
    theme: 'grandFront',
    front: {
      jp: 'JR大阪駅・うめきた広場',
      en: 'JR Osaka Station / Umekita Plaza',
      badges: ['JR'],
      arrow: 'up',
    },
    back: {
      jp: '北館・ナレッジキャピタル',
      en: 'North Building / Knowledge Capital',
      arrow: 'up',
    },
    name: 'Sozo no Michi North-to-South',
  })
  const title = umedaFaceMaterial(
    { jp: 'GRAND FRONT OSAKA', en: 'SHOPS & RESTAURANTS', align: 'center' },
    12.61,
    2.3,
    'grandFront',
    'Grand Front South facade',
  )
  b.wall(6.6, 13.07, 11.17, 12.61, 2.3, 0, title)
  b.finish()
}
const brass = 0xab8354

function knowledge(g: T.Group) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()

  // Complete North 1F suspended ceiling at GFO_SLAB_METRICS['1F'].ceilingY (5.32 m),
  // punched cleanly over atriumEdge, both 1F->2F escalator wells, both North lift shafts,
  // and GFO_IC_1F_ZONE_BOX (so InterContinental 1F's 5.26 soffit + 5.38 oval skylight stay 100% clear!).
  const north1fWells = [
    { u0: 12.92, u1: 18.28, v0: -109.2, v1: -96.8 },
    { u0: -34.48, u1: -29.52, v0: -94.2, v1: -81.8 },
  ] as const
  const north1fHoles: Point[][] = [
    atriumEdge,
    ...north1fWells.map((w) => boxToRingUV(w, 0)),
    boxToRingUV(GFO_LIFT_SHAFTS.grandFrontNorthLift.shaftBox, 0.02),
    boxToRingUV(GFO_LIFT_SHAFTS.gfoNorthWestLift.shaftBox, 0.02),
    boxToRingUV(GFO_IC_1F_ZONE_BOX, 0),
  ]
  const ceil1fY = GFO_SLAB_METRICS['1F'].ceilingY! // 5.32
  b.block(
    0,
    ceil1fY,
    0,
    1,
    1,
    1,
    0xf4f0e8,
    plaster,
    0,
    Math.PI / 2,
    0,
    makeDownShape(northEdge, north1fHoles, 2.4),
  )
  for (const well of north1fWells) {
    addWellCollar(b, {
      x0: well.u0,
      x1: well.u1,
      z0: well.v0,
      z1: well.v1,
      yLo: ceil1fY - 0.01,
      yHi: 5.99,
      thickness: 0.12,
      outset: 0.02,
      wallColor: 0xf0ece2,
      trimColor: 0x8e724a,
      wallMaterial: plaster,
      trimMaterial: pbr.brushedBronze,
    })
  }

  // Real 2F atrium balustrade (y=6) + 2F ceiling / 3F underside cap (y=11.57,
  // cleanly above MUJI 2F 11.21) & terracotta 3F atrium rim; 2F->3F escalator well
  // cutout matches 3F floorHoles (pad = 0.02) and carries a full 4-sided well collar.
  const northEsc2to3 = GFO_NORTH_MID_ESCALATORS[0].well
  galleryEdge(b, atriumEdge, 6, 0x343637)
  floorBand(b, northEdge, atriumEdge, 12, [boxToRingUV(northEsc2to3, 0.02)])
  addWellCollar(b, {
    x0: northEsc2to3.u0 - 0.02,
    x1: northEsc2to3.u1 + 0.02,
    z0: northEsc2to3.v0 - 0.02,
    z1: northEsc2to3.v1 + 0.02,
    yLo: 11.56,
    yHi: 12.01,
    thickness: 0.12,
    outset: 0.02,
    wallColor: 0xf0ece2,
    trimColor: 0x8e724a,
    wallMaterial: plaster,
    trimMaterial: pbr.brushedBronze,
  })
  // Upper plenum bulkhead sealing MUJI 2F roof rim (11.238) cleanly to North 2F ceiling (11.57)
  // (u in [-43.5, -5.5], v in [-46.3, -5.3]; stays strictly >= 11.24 > MUJI vertical ray 11.21!)
  const mujiBulkY = 11.405
  const mujiBulkH = 0.33
  b.block(-5.58, mujiBulkY, -25.8, 0.16, mujiBulkH, 41.0, 0xf2eee6, plaster)
  b.block(-43.42, mujiBulkY, -25.8, 0.16, mujiBulkH, 41.0, 0xf2eee6, plaster)
  b.block(-24.5, mujiBulkY, -5.38, 37.68, mujiBulkH, 0.16, 0xf2eee6, plaster)
  b.block(-24.5, mujiBulkY, -46.22, 37.68, mujiBulkH, 0.16, 0xf2eee6, plaster)

  galleryEdge(b, atriumEdge, 12, 0x904035)
  for (const [x, z] of [
    [-26, -108],
    [-23, -80],
    [8, -78],
    [8, -104],
  ]) {
    // Cap Knowledge Plaza drum columns cleanly beneath the North 9F slab (y = 32.88)
    // so zero black cylinders protrude through the open-sky 9F Terrace Garden!
    b.block(x, 16.44, z, 1.6, 32.88, 1.6, 0x3f3c3b, steel, 0, 0, 0, drum)
    for (let j = 0; j < 14; j++)
      b.block(x, 1.12 + 2.31 * j, z, 1.634, 0.052, 1.634, 0x635c54, steel, 0, 0, 0, drum)
    contact(b, x, 0, z, 3.8, 3.8)
  }
  // Glazed 35 m Knowledge Plaza skylight dome (redundant 32.92 solid roofDeck removed)
  b.block(-8, 35, -95, 31.31, 0.093, 35.61, 0x98aab6, archGlass())
  // Clip skylight truss beams cleanly inside the chamfered atriumEdge polygon so beam ends
  // never protrude through the 9F skylight parapet onto the walkable North 9F Terrace Garden.
  for (let j = -7; j <= 7; j++) {
    const x = -8 + j * 2.12
    const zMin = -112 + (x > 5 ? x - 5 : 0) + 0.25
    const zMax = -78 - (x < -17 ? -17 - x : 0) - (x > 5 ? x - 5 : 0) - 0.25
    if (zMax - zMin > 0.5) {
      b.block(x, 34.6, (zMin + zMax) * 0.5, 0.171, 0.69, zMax - zMin, steelGray, steel)
    }
    for (let k = -6; k <= 6; k++) {
      const z = -95 + k * 2.7
      if (j === 0) {
        const xMin = -23 + (z > -84 ? z + 84 : 0) + 0.25
        const xMax = 7 - (z > -80 ? z + 80 : 0) - (z < -110 ? -110 - z : 0) - 0.25
        if (xMax - xMin > 0.5) {
          b.block((xMin + xMax) * 0.5, 34.09, z, xMax - xMin, 0.17, 0.16, steelGray, steel)
        }
      }
      if (j % 3 === 0 && k % 2 === 0 && z > zMin + 0.3 && z < zMax - 0.3)
        b.dot(x, 33.94, z, 0.37, 0.16, 0.37, 0xdaf7ff, glow, true)
    }
  }
  for (const [x, z, r, w, color] of [
    [-8, -95, 7, 0.72, 0x947e69],
    [-8, -95, 12, 0.79, 0x332f2b],
    [-8, -95, 14.4, 0.4, 0x2e3032],
    [-15, -104, 4, 0.22, 0x3c3731],
  ]) {
    const geo = new T.RingGeometry(r - w, r, 96)
    b.block(x, 0.024, z, 1, 1, 1, color, solid, 0, -Math.PI / 2, 0, geo)
  }
  b.block(-8, 0.018, -94.16, 36, 0.014, 0.109, 0xb92825)
  b.block(-18.4, 0.018, -95, 0.109, 0.014, 32, 0xb92825)
  const bannerMat = signMaterial(
    'gfo-knowledge-capital-banner',
    4.43,
    11.38,
    (c, w, h) => {
      c.fillStyle = '#f5f6e9'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#1f7559'
      for (let j = 0; j < 25; j++) {
        c.fillRect(
          w * (0.246 + j * 0.0215),
          h * (0.13 - Math.sin(j * 0.12) * 0.038),
          Math.max(3, w * 0.0117),
          h * (0.218 + Math.sin(j * 0.12) * 0.07),
        )
      }
      c.save()
      c.translate(w * 0.5, h * 0.652)
      c.rotate(Math.PI / 2)
      label(c, 'KNOWLEDGE CAPITAL', 0, 0, w * 0.125, '#29544d', 740, 'center', h * 0.5)
      label(c, 'GRAND FRONT OSAKA', 0, w * 0.156, w * 0.06, '#496c5d', 690, 'center', h * 0.42)
      c.restore()
    },
    {
      pxPerMeter: 115,
      maxW: 512,
      maxH: 1360,
      lit: true,
      name: 'Knowledge Capital hanging banner',
      theme: 'grandFront',
      texts: ['KNOWLEDGE CAPITAL', 'GRAND FRONT OSAKA'],
      role: 'banner',
    },
  )
  for (const d of [-1, 1])
    for (const a of [-1, 1]) {
      const x = -8 + d * 8.1,
        z = -95 + a * 10.2
      doubleBanner(b, {
        x,
        y: 19.29,
        z,
        w: 4.43,
        h: 11.38,
        rot: a === 1 ? Math.PI : 0,
        front: bannerMat,
        back: bannerMat,
        ceilingY: 34.99,
        theme: 'grandFront',
      })
    }
  b.wall(
    -8,
    9.395,
    -114.41,
    14.8,
    1.83,
    0,
    umedaFaceMaterial(
      { jp: 'KNOWLEDGE CAPITAL', en: 'ナレッジキャピタル', align: 'center' },
      14.8,
      1.83,
      'grandFront',
      'Knowledge Capital header',
    ),
  )
  umedaHangingSign(b, {
    x: -0.47,
    y: 9.65,
    z: -48,
    w: 5.4,
    h: 0.88,
    rot: 0,
    ceilingY: 11.55,
    theme: 'grandFront',
    front: {
      jp: 'ナレッジプラザ',
      en: 'Knowledge Plaza / The Lab.',
      arrow: 'up',
    },
    back: {
      jp: '南館・JR大阪駅',
      en: 'South Building / JR Osaka Station',
      badges: ['JR'],
      arrow: 'up',
    },
    name: 'Knowledge Plaza entry',
  })
  b.finish()
  return evergreenForestTree(g)
}

// GRAND WISH CHRISTMAS 2026 — "Evergreen Forest Tree" (Nov 4 – Dec 25, 2026;
// weekday lighting show 16:00–24:00 every 15 min) in Grand Front North 1F Knowledge Plaza.
function evergreenForestTree(parent: T.Group) {
  const g = new T.Group()
  g.name = 'Evergreen Forest Tree'
  g.position.set(forestTreeCenter.u, 0, forestTreeCenter.v)
  parent.add(g)

  const b = new Batch(g)
  const coneGeo = new T.ConeGeometry(0.5, 1, 14)
  const orbGeo = new T.SphereGeometry(0.5, 10, 8)
  const starGeo = new T.OctahedronGeometry(0.5, 0)

  // Three stepped warm-cedar forest stage rings (non-overlapping vertical strata, zero coplanar)
  const steps: readonly [r: number, y0: number, y1: number, col: number][] = [
    [3.38, 0.03, 0.23, 0x5c3e28],
    [2.88, 0.236, 0.45, 0x734e32],
    [2.36, 0.456, 0.68, 0x895e3c],
  ]
  for (const [r, y0, y1, col] of steps) {
    const h = y1 - y0
    b.block(0, (y0 + y1) * 0.5, 0, r * 2, h, r * 2, col, solid, 0, 0, 0, drum)
    // Recessed warm champagne-gold LED halo beneath each timber step overhang
    b.block(0, y1 - 0.018, 0, r * 2 + 0.04, 0.024, r * 2 + 0.04, 0xffe4a0, glow, 0, 0, 0, drum)
  }
  // Forest moss ring + 8 miniature surrounding evergreen fir saplings evoking "光の森"
  b.block(0, 0.7, 0, 4.46, 0.032, 4.46, 0x1d4329, solid, 0, 0, 0, drum)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35
    const sx = Math.cos(a) * 2.55
    const sz = Math.sin(a) * 2.55
    const sh = 1.05 + (i % 3) * 0.28
    b.block(sx, 0.46 + sh * 0.45, sz, 0.72, sh, 0.72, i % 2 ? 0x1a4a2e : 0x225a37, solid, a, 0, 0, coneGeo)
    b.dot(sx, 0.46 + sh * 0.96, sz, 0.08, 0.08, 0.08, 0xffe49e, glow)
  }
  // Robust cedar trunk core rising inside the canopy
  b.block(0, 3.8, 0, 0.64, 6.2, 0.64, 0x452d1d, solid, 0, 0, 0, drum)

  // Nine richly layered scalloped evergreen conifer canopy tiers soaring from y=0.78 to y=12.15 m
  const foliagePalette = [0x153c26, 0x1c4d30, 0x133622, 0x205736]
  const tiers = 9
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1)
    const yBase = 0.85 + i * 1.12
    const h = 2.45 - t * 0.72
    const rad = 2.95 * (1 - t * 0.79)
    const col = foliagePalette[i % foliagePalette.length]
    b.block(0, yBase + h * 0.5, 0, rad * 2, h, rad * 2, col, solid, i * 0.45, 0, 0, coneGeo)
    // Scalloped outer bough clusters around each tier for rich evergreen silhouette
    const boughs = Math.max(5, Math.round(12 - t * 7))
    for (let k = 0; k < boughs; k++) {
      const a = (k / boughs) * Math.PI * 2 + i * 0.61
      const bx = Math.cos(a) * (rad * 0.74)
      const bz = Math.sin(a) * (rad * 0.74)
      b.block(
        bx,
        yBase + h * 0.22,
        bz,
        rad * 0.56,
        h * 0.46,
        rad * 0.56,
        foliagePalette[(i + k) % foliagePalette.length],
        solid,
        a,
        0,
        0,
        coneGeo,
      )
      // Warm champagne-gold & pearl glass ornament hanging near each bough tip
      const ox = Math.cos(a + 0.14) * (rad * 0.88)
      const oz = Math.sin(a + 0.14) * (rad * 0.88)
      const ornCol = k % 3 === 0 ? 0xffe494 : k % 3 === 1 ? 0xfff5d8 : 0xe8b45a
      b.block(ox, yBase + h * 0.14, oz, 0.14, 0.14, 0.14, ornCol, glow, 0, 0, 0, orbGeo)
    }
  }

  // Sweeping double-helix champagne-gold fairy-light garland spiraling up the 12 m conifer
  for (let strand = 0; strand < 2; strand++) {
    const pts = 72
    for (let i = 0; i < pts; i++) {
      const t = i / (pts - 1)
      const y = 1.05 + t * 10.65
      const rad = 2.86 * (1 - t * 0.84) + 0.12
      const a = t * Math.PI * 12 + strand * Math.PI
      const gx = Math.cos(a) * rad
      const gz = Math.sin(a) * rad
      b.dot(gx, y, gz, 0.085, 0.085, 0.085, i % 3 ? 0xffe49c : 0xfff7dd, glow)
    }
  }

  // Radiant golden geometric starburst crown at y = 12.42 m
  b.block(0, 12.42, 0, 0.82, 1.05, 0.82, 0xfff0b8, glow, 0, 0, 0, starGeo)
  b.block(0, 12.42, 0, 1.18, 0.26, 0.26, 0xffd978, glow, Math.PI / 4, 0, 0, starGeo)
  b.block(0, 12.42, 0, 1.18, 0.26, 0.26, 0xffd978, glow, -Math.PI / 4, 0, 0, starGeo)

  // Overhead illuminated "Evergreen Forest" golden halo ring at y = 13.75 m suspended beneath skylight
  const haloR = 3.55
  for (let i = 0; i < 24; i++) {
    const a0 = (i / 24) * Math.PI * 2
    const a1 = ((i + 1) / 24) * Math.PI * 2
    b.pipe(
      Math.cos(a0) * haloR,
      13.75,
      Math.sin(a0) * haloR,
      Math.cos(a1) * haloR,
      13.75,
      Math.sin(a1) * haloR,
      0.055,
      0xffe7a8,
      glow,
    )
  }
  // Four thin suspension cables anchoring the halo up to the 34 m atrium skylight truss
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4
    b.pipe(Math.cos(a) * haloR, 13.78, Math.sin(a) * haloR, Math.cos(a) * haloR, 34.0, Math.sin(a) * haloR, 0.018, steelGray, steel)
  }

  // Official GRAND WISH CHRISTMAS 2026 plinth plaque facing south (+z) toward arriving visitors
  const plaque = signMaterial(
    'gfo-evergreen-forest-tree-2026',
    1.76,
    0.72,
    (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h)
      gr.addColorStop(0, '#0f2419')
      gr.addColorStop(1, '#1a2e22')
      c.fillStyle = gr
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#e8c474'
      c.lineWidth = 6
      c.strokeRect(8, 8, w - 16, h - 16)
      label(c, 'GRAND WISH CHRISTMAS 2026', w * 0.5, h * 0.24, h * 0.145, '#e8c474', 740, 'center', w * 0.88)
      label(c, 'Evergreen Forest Tree', w * 0.5, h * 0.51, h * 0.25, '#ffffff', 820, 'center', w * 0.88)
      label(c, '光の森  ·  2026.11.4 – 12.25  ·  LIGHTING SHOW 16:00–24:00', w * 0.5, h * 0.79, h * 0.125, '#dcebd8', 600, 'center', w * 0.9)
    },
    { pxPerMeter: 360, maxW: 768, maxH: 320, name: 'GRAND WISH CHRISTMAS 2026 plaque', theme: 'grandFront' },
  )
  b.block(0, 0.68, 3.22, 1.86, 0.82, 0.12, 0x222624, steel)
  b.wall(0, 0.7, 3.295, 1.76, 0.72, 0, plaque)
  b.finish(155)

  // Animated cascading "Shower of Light" (光のシャワー) curtain droplets descending around the tree
  const dropGeo = new T.BoxGeometry(0.032, 0.34, 0.032)
  const dropMat = new T.MeshBasicMaterial({
    color: new T.Color(1.24, 1.08, 0.74),
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    toneMapped: false,
  })
  const drops: { angle: number; radius: number; phase: number; speed: number }[] = []
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2
    for (let j = 0; j < 2; j++) {
      drops.push({
        angle,
        radius: 3.42 - j * 0.14,
        phase: (i * 0.17 + j * 0.5) % 1,
        speed: 0.16 + (i % 3) * 0.035,
      })
    }
  }
  const shower = new T.InstancedMesh(dropGeo, dropMat, drops.length)
  shower.name = 'Evergreen Forest light shower'
  shower.frustumCulled = false
  g.add(shower)
  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3()
  const animate = (time: number) => {
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i]
      const t = (time * d.speed + d.phase) % 1
      const y = 13.55 - t * 12.1
      pos.set(Math.cos(d.angle) * d.radius, y, Math.sin(d.angle) * d.radius)
      scl.set(1, 0.7 + 0.55 * Math.sin(t * Math.PI), 1)
      m4.compose(pos, quat, scl)
      shower.setMatrixAt(i, m4)
    }
    shower.instanceMatrix.needsUpdate = true
  }
  animate(0)
  return animate
}

function decks(g: T.Group) {
  const b = new Batch(g)
  const plants = greeneryKit(g)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const deckGlass = archGlass()
  // Slim translucent canopy on the approach from the Central North Gate.
  for (const [x, z, yaw, w, len] of [
    [4.7, -129, 0, 4.28, 30.2],
    [51.25, -287.65, -0.391, 9.56, 48.2],
  ]) {
    b.block(x, 11.32, z, w, 0.13, len, 0xe7e7dc, plaster, yaw)
    for (let k = -2; k <= 2; k++) {
      const [a, c] = localPoint(x, z, yaw, (k * w) / 5, 0)
      b.block(
        a,
        11.23,
        c,
        w / 5 - 0.052,
        0.082,
        len,
        x < 10 ? 0xf6f3e2 : 0x887f73,
        x < 10 ? plaster : steel,
        yaw,
      )
      if (k === 0 || (x > 10 && Math.abs(k) === 2))
        b.block(a, 11.17, c, 0.26, 0.068, len, 0xffeed2, glow, yaw)
    }
    for (const d of [-1, 1]) {
      const [X, Z] = localPoint(x, z, yaw, w * 0.5 * d, 0)
      b.block(X, 11.16, Z, 0.121, 0.24, len, lip, steel, yaw)
      if (x > 10) {
        b.block(X, 8.99, Z, 0.063, 4.32, 46.91, ARCH_GLASS_COLOR, deckGlass, yaw)
      }
      if (x > 10)
        for (let j = 0; j < len; j += 6.3) {
          const [a, c] = localPoint(x, z, yaw, d * (w * 0.5 - 0.09), j + 0.72 - len / 2)
          b.pipe(a, 6, c, a, 11.22, c, 0.113, 0xd2d5d1, steel)
        }
    }
  }
  for (const [x, z] of approachPosts) b.pipe(x, 6, z, x, 11.22, z, 0.113, 0xd2d5d1, steel)
  for (const x of masts) {
    const direction = x > 0 ? 1 : -1
    const line = new T.CatmullRomCurve3([
      new T.Vector3(x, 0, -141),
      new T.Vector3(x - 0.59 * direction, 7, -139),
      new T.Vector3(x - 1.16 * direction, 16, -135),
      new T.Vector3(x + 1.37 * direction, 24, -133),
    ])
    b.block(0, 0, 0, 1, 1, 1, 0xdbdcd3, solid, 0, 0, 0, new T.TubeGeometry(line, 32, 0.46, 14, false))
    b.pipe(x, 0, -141, x, 18, -141, 0.51, pearl)
    b.pipe(x, 7, -139, x + direction * 4.3, 17, -134, 0.37, pearl)
    contact(b, x, 0, -141, 3, 4.1)
  }
  // Finished architectural 1F underside soffit, edge fascia trim & warm downlights
  // beneath the Grand Front 2F Connecting Deck and West Approach Deck (y = 5.64..5.74,
  // strictly below raw grey y = 5.84 structural slab so 1F visitors never see raw concrete).
  const deckSoffitGeo = makeDownShape(
    [
      [-4.5, -104],
      [13.9, -104],
      [13.9, -148.2],
      [-4.6, -154.9],
      [-5.0, -154.9],
      [-5.0, -144.0],
    ],
    [],
    2.4,
  )
  b.block(0, 5.72, 0, 1, 1, 1, 0xeae7dc, plaster, 0, Math.PI / 2, 0, deckSoffitGeo)
  // Transverse architectural soffit ribs & warm recessed can downlights under main deck
  for (let z = -106.5; z >= -146.5; z -= 4.0) {
    const x0 = z < -144 ? -5.0 : -4.5 + ((-104 - z) / 40) * -0.5
    const x1 = 13.9
    const cx = (x0 + x1) * 0.5,
      span = x1 - x0
    b.block(cx, 5.67, z, span - 0.16, 0.08, 0.14, 0x565450, steel)
    for (const lx of [-1.2, 4.7, 10.6]) {
      b.pipe(lx, 5.64, z - 2.0, lx, 5.71, z - 2.0, 0.21, 0x454442, steel)
      b.pipe(lx, 5.625, z - 2.0, lx, 5.645, z - 2.0, 0.155, warm, glow)
    }
  }
  // Longitudinal soffit fascia beams wrapping west edge and east edge (split across Yodobashi mouth z∈[-131.2,-125.0])
  b.block(-4.75, 5.56, -124.0, 0.42, 0.64, 40.0, 0x665c51, steel, -0.0125)
  b.block(-5.0, 5.56, -149.4, 0.42, 0.64, 10.8, 0x665c51, steel)
  b.block(13.9, 5.56, -114.5, 0.42, 0.64, 21.0, 0x665c51, steel)
  b.block(13.9, 5.56, -139.6, 0.42, 0.64, 16.8, 0x665c51, steel)
  b.block(13.9, 5.26, -114.5, 0.14, 0.036, 20.6, 0xffdfb0, glow)
  b.block(13.9, 5.26, -139.6, 0.14, 0.036, 16.4, 0xffdfb0, glow)
  b.block(-4.75, 5.26, -124.0, 0.14, 0.036, 39.6, 0xffdfb0, glow, -0.0125)

  // Finished soffit, fascia trim & downlights under the West Approach Deck (stopping cleanly
  // at the top of the 1F->2F Umekita staircase so stair headroom stays 100% clear)
  for (const [ax, az, bx, bz, w] of [
    [-11.3, -115.2, -19.7, -130.9, 7.92],
    [-11.3, -115.2, -3.1, -110.2, 7.16],
    [-3.1, -110.2, 4.7, -115.3, 7.16],
  ] as const) {
    const dx = bx - ax,
      dz = bz - az
    const len = Math.hypot(dx, dz)
    const yaw = Math.atan2(dx, dz)
    const mx = (ax + bx) * 0.5,
      mz = (az + bz) * 0.5
    b.block(mx, 5.73, mz, w, 0.09, len + 0.4, 0xeae7dc, plaster, yaw)
    for (const side of [-1, 1]) {
      const [fx, fz] = localPoint(mx, mz, yaw, side * (w * 0.5 - 0.12), 0)
      b.block(fx, 5.56, fz, 0.28, 0.58, len + 0.2, 0x665c51, steel, yaw)
    }
    const nLights = Math.max(2, Math.round(len / 4.2))
    for (let i = 0; i < nLights; i++) {
      const t = (i + 0.5) / nLights - 0.5
      const [lx, lz] = localPoint(mx, mz, yaw, 0, t * len)
      b.block(lx, 5.66, lz, w - 0.5, 0.07, 0.12, 0x565450, steel, yaw)
      b.pipe(lx, 5.625, lz, lx, 5.66, lz, 0.18, warm, glow)
    }
  }

  // Grand Front 2F Connecting Deck architectural planter benches (stone plinth, greenery,
  // slatted ash/teak seating & recessed warm LED accent glow)
  for (const [idx, pb] of grandDeckPlanterBenches.entries()) {
    const faceSign = pb.yaw > 0 ? 1 : -1
    const planterX = pb.x - faceSign * 0.26
    const seatX = pb.x + faceSign * 0.42
    planter(b, plants, planterX, 6, pb.z, pb.length, 0.82, pb.yaw, 710 + idx, 0.36, 0xfff4d6)
    // Integrated warm-ash slatted timber bench attached to the deck-facing side
    b.block(seatX, 6.21, pb.z, 0.5, 0.4, pb.length - 0.08, 0x47423e, steel)
    for (let k = -2; k <= 2; k++) {
      b.block(seatX + k * 0.095, 6.46, pb.z, 0.082, 0.068, pb.length, 0xe0c8a4, pbr.warmOak)
    }
    b.block(seatX + faceSign * 0.24, 6.1, pb.z, 0.04, 0.032, pb.length - 0.24, 0xffe2a8, glow)
    contact(b, pb.x, 6.008, pb.z, pb.depth + 0.6, pb.length + 0.6)
  }

  // Bilingual Grand Front / Umekita 2F deck wayfinding totems
  const totemNorth = umedaFaceMaterial(
    {
      jp: 'グランフロント大阪 南館・北館',
      en: 'GRAND FRONT OSAKA South / North',
      floor: '2F',
      arrow: 'up',
    },
    0.84,
    1.76,
    'grandFront',
    'Grand Front 2F Deck Totem North',
  )
  const totemSouth = umedaFaceMaterial(
    {
      jp: 'JR大阪駅・ヨドバシ梅田・うめきた広場',
      en: 'JR Osaka Station / Yodobashi / Umekita Plaza',
      badges: ['JR'],
      arrow: 'up',
    },
    0.84,
    1.76,
    'grandFront',
    'Grand Front 2F Deck Totem South',
  )
  for (const tm of grandDeckTotems) {
    b.block(tm.x, 6.08, tm.z, 1.02, 0.16, 0.32, 0x35373b, steel, tm.yaw)
    b.block(tm.x, 7.22, tm.z, 0.94, 2.28, 0.22, 0x26282c, steel, tm.yaw)
    b.block(tm.x, 8.37, tm.z, 0.96, 0.04, 0.24, 0xffe2a8, glow, tm.yaw)
    b.wall(tm.x, 7.28, tm.z + 0.125, 0.84, 1.76, tm.yaw, totemNorth)
    b.wall(tm.x, 7.28, tm.z - 0.125, 0.84, 1.76, tm.yaw + Math.PI, totemSouth)
    contact(b, tm.x, 6.008, tm.z, 1.5, 0.9)
  }
  b.finish()
}

export function grandFront(scene: T.Scene) {
  const groups: { g: T.Group; x: number; z: number; r: number }[] = []
  function add(site: Site, name: string, u: number, v: number, r: number) {
    const g = new T.Group()
    g.name = name
    g.position.set(site.x, 0, site.z)
    g.rotation.y = site.yaw
    const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
    groups.push({ g, x, z, r })
    scene.add(g)
    return g
  }
  envelope(
    add(southWing, 'Grand Front South', -8, -52, 420),
    southWing,
    glazedStrip(451, 0x222f3b, false, 6, 11),
  )
  envelope(
    add(northWing, 'Grand Front North', -8, -91, 480),
    northWing,
    glazedStrip(544, 0x262e39, false, 7, 12),
  )
  towerACollar(add(southWing, 'Grand Front Tower A Collar', -10, -76, 520))
  towersBCCollars(add(northWing, 'Grand Front Towers B-C Collars', 0, -90, 560))
  decks(add({ x: 0, z: 0, yaw: 0 }, 'Osaka Station approach', 4, -211, 262))
  promenade(add(southWing, 'Sozo no Michi', 0, -54, 174))
  const plazaGroup = add(northWing, 'Knowledge Plaza', -8, -95, 195)
  const animateTree = knowledge(plazaGroup)
  const display = showcases(scene, grandRows, 'Grand Front')
  const [southEscX, southEscZ] = localPoint(southWing.x, southWing.z, southWing.yaw, -10.2, -51.5)
  const [northEscX, northEscZ] = localPoint(northWing.x, northWing.z, northWing.yaw, -14.75, -67.5)
  return (p: Pos, time = 0) => {
    display(p)
    const aboveB1Floor = p.y > -5.8
    const inB1Band = p.y >= -6.5 && !aboveB1Floor
    const inCellarSkyPit = inB1Band && p.x >= -94 && p.x <= -56 && p.z >= -168 && p.z <= -130
    const nearSouthWell = inB1Band && Math.hypot(p.x - southEscX, p.z - southEscZ) < 16
    const nearNorthWell = inB1Band && Math.hypot(p.x - northEscX, p.z - northEscZ) < 15
    for (const { g, x, z, r } of groups) {
      if (Math.hypot(p.x - x, p.z - z) >= r) {
        g.visible = false
        continue
      }
      if (aboveB1Floor) {
        g.visible = true
      } else if (
        inCellarSkyPit &&
        (g.name === 'Grand Front South' || g.name === 'Grand Front Tower A Collar' || g.name === 'Osaka Station approach')
      ) {
        g.visible = true
      } else if (nearSouthWell && (g.name === 'Grand Front South' || g.name === 'Sozo no Michi')) {
        g.visible = true
      } else if (nearNorthWell && (g.name === 'Grand Front North' || g.name === 'Knowledge Plaza')) {
        g.visible = true
      } else {
        g.visible = false
      }
    }
    if (plazaGroup.visible) animateTree(time)
  }
}
