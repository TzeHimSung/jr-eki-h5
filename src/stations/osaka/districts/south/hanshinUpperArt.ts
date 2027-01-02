import * as T from 'three'
import { Batch, glow, label, onResetArt, random, solid, steel } from '../../../../core/art.ts'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
import { inRing, localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import type { Ink } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import {
  HANSHIN_11F_OUTLINE,
  HANSHIN_12F_ROOF_OUTLINE,
  HANSHIN_8F_OUTLINE,
  HANSHIN_9F_OUTLINE,
  HANSHIN_CEIL_SPECS,
  type Box2D,
} from './hanshinUpperCore.ts'
import {
  boxToRing,
  HANSHIN_11F_BENCHES,
  HANSHIN_11F_COLUMNS,
  HANSHIN_11F_WALLS,
  HANSHIN_11F_Y,
  HANSHIN_12F_LINEAR_BENCHES,
  HANSHIN_12F_PAVILION,
  HANSHIN_12F_PLANTERS,
  HANSHIN_12F_RING_BENCHES,
  HANSHIN_12F_SHRINE,
  HANSHIN_12F_Y,
  HANSHIN_8F_BENCHES,
  HANSHIN_8F_ISLANDS,
  HANSHIN_8F_PIERS,
  HANSHIN_8F_Y,
  HANSHIN_8F_ZONES,
  HANSHIN_9F_ALCOVE_BENCHES,
  HANSHIN_9F_BARS,
  HANSHIN_9F_ESC_SCREEN,
  HANSHIN_9F_FOOD_RING,
  HANSHIN_9F_PIERS,
  HANSHIN_9F_PLANTERS,
  HANSHIN_9F_TABLES,
  HANSHIN_9F_VACAN_KIOSK,
  HANSHIN_9F_VENUES,
  HANSHIN_9F_Y,
  HANSHIN_UPPER_WELLS,
  type Hanshin8fZoneSpec,
  type Hanshin9fVenueSpec,
  type HanshinFaceDir,
  type HanshinLinearBenchSpec,
} from './hanshinUpperLayout.ts'

// ============================================================================
// Wave 1 — Hanshin Department Store Umeda Main Store Upper Floors 4K Twilight Art
//   8F Event Hall & Art Gallery (y = 29.5)
//   9F Hanshin Daishokudo: 8 Heritage Restaurants + HANSHIN FOOD HALL (y = 33.0)
//   11F Umeda South Hall / Sky Lobby East Transfer Vestibule (y = 45.0)
//   12F Open-Air Rooftop Plaza & Hanjo Inari Shrine (y = 51.0)
//
// Quality, VRAM & Shader Guardrails:
//   - ZERO new custom onBeforeCompile shaders: reuses oscRetailPbr(), solid,
//     steel, glow, greeneryKit(scene), and 4 compact FrontSide OscSignAtlas sheets
//     (<= 2048 x 2048 each, <= 12% aspect error, 1 draw call per floor).
//   - Strictly FrontSide-only meshes & materials (NEVER imports DoubleSide glass).
//   - Strictly disjoint vertical strata (>= 0.03 m sign offsets, distinct floor/inlay Y).
//   - Clean disposal of all dynamically created BufferGeometries on onResetArt().
//   - 12F Rooftop Plaza uses extended sightline visibility (p.y >= 18) so warm
//     2700K bench strips, winter groves & vermilion Inari Torii shine from
//     Hotel Granvia 19F & Hankyu 13F!
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const coneGeo = new T.ConeGeometry(0.5, 1, 4)

/** Returns maximal sub-intervals [a, b] along an axis-aligned line strictly inside outline and outside holes. */
function clipAxisRuns(
  outline: readonly Point[],
  holes: readonly Box2D[],
  fixedCoord: number,
  axis: 'x' | 'z',
  minVal: number,
  maxVal: number,
  inset = 0.85,
): [number, number][] {
  const ring = outline as Point[]
  const ok = (v: number) => {
    const x = axis === 'x' ? v : fixedCoord
    const z = axis === 'z' ? v : fixedCoord
    for (const h of holes) {
      if (x >= h.x0 - 0.35 && x <= h.x1 + 0.35 && z >= h.z0 - 0.35 && z <= h.z1 + 0.35) return false
    }
    return (
      inRing(ring, x, z) &&
      inRing(ring, x - inset, z) &&
      inRing(ring, x + inset, z) &&
      inRing(ring, x, z - inset) &&
      inRing(ring, x, z + inset)
    )
  }
  const step = 0.5
  const runs: [number, number][] = []
  let start: number | null = null
  for (let v = minVal; v <= maxVal; v += step) {
    if (ok(v)) {
      if (start === null) start = v
    } else if (start !== null) {
      if (v - step - start >= 1.2) runs.push([start, v - step])
      start = null
    }
  }
  if (start !== null && maxVal - start >= 1.2) runs.push([start, maxVal])
  return runs
}

const ownedGeos: T.BufferGeometry[] = []

function trackGeo<G extends T.BufferGeometry>(g: G): G {
  ownedGeos.push(g)
  return g
}

onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
})

// Upward-facing world-meter tiled ShapeGeometry (FrontSide, rotateX = -pi/2)
function makeUpShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, -z))))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

// Downward-facing world-meter tiled ShapeGeometry (FrontSide, rotateX = +pi/2)
function makeDownShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.5,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, z))))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

// Upward-facing annular ring disc (FrontSide, rotateX = -pi/2)
function makeUpRing(innerR: number, outerR: number, segs = 40): T.RingGeometry {
  return trackGeo(new T.RingGeometry(innerR, outerR, segs))
}

function faceGeometry(x0: number, x1: number, z0: number, z1: number, front: HanshinFaceDir) {
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  const sx = x1 - x0
  const sz = z1 - z0
  switch (front) {
    case 'south':
      return { fx: cx, fz: z1, span: sx, depth: sz, rot: 0, nx: 0, nz: 1 }
    case 'north':
      return { fx: cx, fz: z0, span: sx, depth: sz, rot: pi, nx: 0, nz: -1 }
    case 'east':
      return { fx: x1, fz: cz, span: sz, depth: sx, rot: halfPi, nx: 1, nz: 0 }
    case 'west':
      return { fx: x0, fz: cz, span: sz, depth: sx, rot: -halfPi, nx: -1, nz: 0 }
  }
}

/** Frameless clear-glass balustrade (strictly FrontSide, 0 coplanar faces). */
function addGlassBalustrade(
  b: Batch,
  pbr: OscRetailPbrPalette,
  x0: number,
  y: number,
  z0: number,
  x1: number,
  z1: number,
  height = 1.15,
  darkFrame = false,
  amberWash = false,
) {
  const len = Math.hypot(x1 - x0, z1 - z0)
  if (len < 0.12) return
  const yaw = Math.atan2(z0 - z1, x1 - x0)
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  const shoeMat = darkFrame ? pbr.darkCharcoalFrame : pbr.brushedAluminum
  const shoeTint = darkFrame ? 0xffffff : 0xd6d2c8
  // Base shoe [y+0.036 .. y+0.156]
  b.block(cx, y + 0.096, cz, len, 0.12, 0.096, shoeTint, shoeMat, yaw)
  // Optional 2700K continuous warm amber ground-wash strip on interior (+v) side of shoe
  if (amberWash) {
    const [gx, gz] = localPoint(cx, cz, yaw, 0, 0.068)
    b.block(gx, y + 0.088, gz, Math.max(0.08, len - 0.06), 0.036, 0.024, 0xffba5c, glow, yaw)
  }
  // Clear glass panel [y+0.160 .. y+height-0.048]
  const glassH = Math.max(0.2, height - 0.21)
  b.block(cx, y + 0.162 + glassH * 0.5, cz, Math.max(0.06, len - 0.04), glassH, 0.032, 0xffffff, pbr.clearGlass, yaw)
  // Top cap rail [y+height-0.044 .. y+height]
  b.block(cx, y + height - 0.022, cz, len + 0.016, 0.044, 0.058, darkFrame ? 0xffffff : 0xdce0e4, shoeMat, yaw)
  // Slender mullion posts every ~2.1 m
  const count = Math.max(2, Math.ceil(len / 2.15))
  for (let i = 0; i <= count; i++) {
    const t = i / count
    b.block(
      x0 + (x1 - x0) * t,
      y + 0.162 + glassH * 0.5,
      z0 + (z1 - z0) * t,
      0.038,
      glassH - 0.008,
      0.056,
      darkFrame ? 0x26292e : 0xc0c5ca,
      steel,
      yaw,
    )
  }
}

/** Architectural bench (indoor oak or 12F cantilevered twilight bench with 2700K amber wash). */
function addLinearBench(b: Batch, pbr: OscRetailPbrPalette, spec: HanshinLinearBenchSpec) {
  const { x, y, z, length, depth, yaw, underGlow } = spec
  const seatTopY = y + 0.46
  if (underGlow) {
    // 12F cantilevered twilight timber bench matching 12f_rooftop_night_tabiken_03.jpg
    const pedLen = Math.max(0.6, length - 0.48)
    const pedDepth = depth * 0.56
    // Pale architectural concrete base recessed beneath overhang
    b.block(x, y + 0.21, z, pedLen, 0.36, pedDepth, 0xddd6c9, pbr.champagneLimestone, yaw)
    // Dark slatted cantilevered timber seat deck
    b.block(x, seatTopY - 0.036, z, length, 0.072, depth, 0x9b7e62, pbr.walnut, yaw)
    // Crisp brushed charcoal fascia band under seat lip
    b.block(x, seatTopY - 0.088, z, length - 0.04, 0.032, depth - 0.06, 0x35383e, steel, yaw)
    // Continuous 2700K warm amber LED wash strip tucked beneath front & rear overhangs
    for (const s of [-1, 1] as const) {
      const [lx, lz] = localPoint(x, z, yaw, 0, s * (pedDepth * 0.5 + 0.04))
      b.block(lx, y + 0.145, lz, length - 0.22, 0.044, 0.034, 0xffb856, glow, yaw)
      // Soft luminous floor wash ribbon on deck surface (y + 0.034 -> disjoint from deck y + 0.024!)
      const [wx, wz] = localPoint(x, z, yaw, 0, s * (depth * 0.5 + 0.18))
      b.block(wx, y + 0.034, wz, length - 0.1, 0.004, 0.34, 0xd89342, solid, yaw)
    }
  } else {
    // Clean indoor oak bench with brushed charcoal steel legs
    b.block(x, seatTopY - 0.035, z, length, 0.07, depth, 0xe8d8c0, pbr.warmOak, yaw)
    const span = length * 0.4
    for (const u of [-span, 0, span]) {
      const [lx, lz] = localPoint(x, z, yaw, u, 0)
      b.block(lx, y + 0.21, lz, 0.07, 0.36, depth * 0.72, 0xffffff, pbr.darkCharcoalFrame, yaw)
    }
  }
}

// ============================================================================
// 1. 8F (y = 29.5) — 催場 (Event Hall), Ladies' Formal, ART GALLERY & Jewelry
// ============================================================================

function build8F(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainGroup = new T.Group()
  const detailGroup = new T.Group()
  mainGroup.name = 'Hanshin 8F Event Hall & Art Gallery'
  detailGroup.name = 'Hanshin 8F Detail'
  scene.add(mainGroup, detailGroup)

  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const atlas = new OscSignAtlas({
    name: 'Hanshin 8F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 150,
    theme: 'hanshinDept',
  })

  const Y = HANSHIN_8F_Y
  const ceilY = HANSHIN_CEIL_SPECS.F8.ceilY // 32.65

  // Floor finish: pale natural oak planking with 7F->8F escalator floor holes cut cleanly
  const f8Holes = HANSHIN_UPPER_WELLS.f8FloorHoles.map((h) => boxToRing(h, 0.02))
  main.block(0, Y + 0.024, 0, 1, 1, 1, 0xeee2ce, pbr.warmOak, 0, -halfPi, 0, makeUpShape(HANSHIN_8F_OUTLINE, f8Holes, 2.8))

  // ART GALLERY crisp pale-stone gallery floor zone (y + 0.032 -> disjoint!)
  main.block(140.4, Y + 0.032, 279.0, 9.8, 0.004, 24.0, 0xf2eee6, pbr.champagneLimestone)

  // Flat warm-white ceiling with 8F->9F escalator ceiling cutouts + oak/bronze plenum collars
  const c8Holes = HANSHIN_UPPER_WELLS.f8CeilHoles.map((h) => boxToRing(h, 0.04))
  main.block(0, ceilY, 0, 1, 1, 1, 0xf6f2ea, pbr.matteWhiteCeiling, 0, halfPi, 0, makeDownShape(HANSHIN_8F_OUTLINE, c8Holes, 4.0))
  for (const h of HANSHIN_UPPER_WELLS.f8CeilHoles) {
    addWellCollar(main, {
      x0: h.x0 - 0.04,
      x1: h.x1 + 0.04,
      z0: h.z0 - 0.04,
      z1: h.z1 + 0.04,
      yLo: ceilY - 0.02,
      yHi: HANSHIN_9F_Y + 0.022,
      thickness: 0.09,
      outset: 0.02,
      wallColor: 0xe6d6bc,
      trimColor: 0x9f815c,
      wallMaterial: pbr.warmOak,
      trimMaterial: pbr.brushedBronze,
    })
  }

  // Track-light rails & crisp white cylindrical track spotlights across 8F Event Hall (strictly clipped to outline!)
  const plaster = archPlasterMat()
  for (let x = 44; x <= 128; x += 6.5) {
    const runs = clipAxisRuns(HANSHIN_8F_OUTLINE, HANSHIN_UPPER_WELLS.f8CeilHoles, x, 'z', 190, 235, 1.0)
    for (const [z0, z1] of runs) {
      detail.block(x, ceilY - 0.055, (z0 + z1) * 0.5, 0.06, 0.045, z1 - z0, 0xeae6de, steel)
      for (let z = z0 + 1.0; z <= z1 - 0.8; z += 4.2) {
        detail.block(x + 0.14, ceilY - 0.14, z, 0.11, 0.16, 0.11, 0xf2efe8, plaster, 0, 0.22, 0, cylGeo)
        detail.block(x + 0.14, ceilY - 0.22, z + 0.02, 0.08, 0.022, 0.08, 0xfff3d8, glow, 0, 0, 0, cylGeo)
      }
    }
  }
  // South wing warm gallery ceiling tracks (clipped cleanly inside curved east wall)
  for (let z = 248; z <= 310; z += 6.2) {
    const runs = clipAxisRuns(HANSHIN_8F_OUTLINE, HANSHIN_UPPER_WELLS.f8CeilHoles, z, 'x', 124, 162, 1.2)
    for (const [x0, x1] of runs) {
      const mx = (x0 + x1) * 0.5
      detail.block(mx, ceilY - 0.055, z, x1 - x0, 0.045, 0.06, 0xe8e4dc, steel)
      for (let sx = x0 + 1.8; sx <= x1 - 1.8; sx += 3.8) {
        detail.block(sx, ceilY - 0.14, z, 0.11, 0.15, 0.11, 0xf2efe8, plaster, 0, 0, 0, cylGeo)
        detail.block(sx, ceilY - 0.215, z, 0.08, 0.022, 0.08, 0xffebd0, glow, 0, 0, 0, cylGeo)
      }
    }
  }

  // Iconic warm-oak cylindrical structural columns (8f_event_hall_osakastyle_01.jpg)
  const colH = ceilY - Y - 0.08
  for (const [px, pz] of HANSHIN_8F_PIERS) {
    main.block(px, Y + 0.04 + colH * 0.5, pz, 0.96, colH, 0.96, 0xe0c8a4, pbr.warmOak, 0, 0, 0, cylGeo)
    main.block(px, Y + 0.1, pz, 1.0, 0.12, 1.0, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
    detail.block(px, ceilY - 0.11, pz, 1.02, 0.06, 1.02, 0xffe8bf, glow, 0, 0, 0, cylGeo)
  }

  // 8F Zones: Boutiques, Customer Service, Jewelry, ART GALLERY, Brain Sleep & Gift Counter
  for (const zSpec of HANSHIN_8F_ZONES) {
    build8fZone(main, detail, atlas, pbr, zSpec, Y)
  }

  // 8F Event Hall (催場) Modular Winter Fair & Osechi Exhibition Islands
  const rng = random(8812)
  const giftPalette = [0xc93a2b, 0xdfbe72, 0x325a48, 0xe9e1d2, 0x8e4b64, 0x456b8c]
  for (const isl of HANSHIN_8F_ISLANDS) {
    const isOsechi = isl.theme === 'osechi'
    // Plinth & clean white modular steel-frame shelving (8f_event_hall_osakastyle_01.jpg)
    main.block(isl.x, Y + 0.45, isl.z, isl.w - 0.08, 0.84, isl.d - 0.08, isOsechi ? 0xe8dfd0 : 0xf4f1ea, pbr.champagneLimestone)
    main.block(isl.x, Y + 0.89, isl.z, isl.w, 0.055, isl.d, 0xf2e4cc, pbr.warmOak)
    // Modular silver shelving frames & upper display shelves
    const bays = Math.max(2, Math.round(isl.w / 2.2))
    for (let i = 0; i <= bays; i++) {
      const px = isl.x - isl.w * 0.46 + (i / bays) * isl.w * 0.92
      for (const sd of [-1, 1] as const) {
        detail.block(px, Y + 1.24, isl.z + sd * (isl.d * 0.36), 0.04, 0.66, 0.04, 0xcfd4d8, steel)
      }
    }
    detail.block(isl.x, Y + 1.32, isl.z, isl.w - 0.16, 0.035, isl.d * 0.72, 0xf7f5ef, pbr.matteWhiteCeiling)
    // Assorted winter fair & gift boxes stocked neatly on shelves
    const cols = Math.min(10, Math.floor(isl.w / 1.1))
    for (let c = 0; c < cols; c++) {
      const gx = isl.x - isl.w * 0.42 + ((c + 0.5) / cols) * isl.w * 0.84
      for (const row of [-1, 1] as const) {
        const gz = isl.z + row * (isl.d * 0.22)
        const col = giftPalette[Math.floor(rng() * giftPalette.length)]
        detail.block(gx, Y + 1.07, gz, 0.36, 0.28, 0.32, col, solid)
        detail.block(gx, Y + 1.48, gz, 0.3, 0.24, 0.28, giftPalette[(c + 2) % giftPalette.length], solid)
      }
    }
    // Overhead Event Hall Feature Header Banner
    const signW = Math.min(4.8, isl.w - 0.6)
    const signH = 0.76
    const panelId = `8f_${isl.id}`
    atlas.addPanel(
      panelId,
      signW,
      signH,
      (ctx, pw, ph) =>
        drawOscFascia(ctx, pw, ph, {
          title: isl.labelJp,
          sub: isl.labelEn,
          bg: isOsechi ? '#b52822' : isl.theme === 'craft' ? '#24453a' : '#26384d',
          fg: '#faf6ee',
          accent: '#e2bd6c',
        }),
      { texts: [isl.labelJp, isl.labelEn] },
    )
    const bannerY = Y + 2.52
    // Suspended header backing box + hanger rods to ceiling
    main.block(isl.x, bannerY, isl.z, signW + 0.1, signH + 0.08, 0.16, 0x26292e, steel)
    for (const s of [-1, 1] as const) {
      detail.pipe(isl.x + s * (signW * 0.42), bannerY + signH * 0.5, isl.z, isl.x + s * (signW * 0.42), ceilY - 0.04, isl.z, 0.025, 0x9aa0a6, steel)
      atlas.stamp(panelId, isl.x, bannerY, isl.z + s * 0.118, s > 0 ? 0 : pi)
    }
  }

  // 8F Panoramic Oak Resting Benches
  for (const b of HANSHIN_8F_BENCHES) addLinearBench(main, pbr, b)

  // 8F Hanging Directional Signs near Escalators & South Wing
  const dirSpecs = [
    { id: '8f_dir_event', x: 90.0, z: 201.0, rot: 0, jp: '催場・アートギャラリー・宝飾', en: 'Event Hall · Art Gallery · Jewelry' },
    { id: '8f_dir_south', x: 138.0, z: 260.0, rot: pi, jp: 'アートギャラリー・ご進物・ブレインスリープ', en: 'Art Gallery · Gift Counter · Brain Sleep' },
  ]
  for (const d of dirSpecs) {
    atlas.addPanel(
      d.id,
      4.4,
      0.64,
      (ctx, pw, ph) =>
        drawOscFascia(ctx, pw, ph, {
          title: d.jp,
          sub: d.en,
          bg: '#193b31',
          fg: '#f7f4ec',
          accent: '#c9a96e',
        }),
      { texts: [d.jp, d.en] },
    )
    main.block(d.x, Y + 2.66, d.z, 4.46, 0.7, 0.14, 0x1e2b27, steel, d.rot)
    for (const s of [-1, 1] as const) {
      const [sx, sz] = localPoint(d.x, d.z, d.rot, 0, s * 0.105)
      atlas.stamp(d.id, sx, Y + 2.66, sz, s > 0 ? d.rot : d.rot + pi)
    }
  }

  atlas.flush(mainGroup, 95)
  main.finish(115)
  detail.finish(65)

  return oscFloorVisibility({
    floorY: Y,
    x0: 20,
    x1: 168,
    z0: 185,
    z1: 320,
    pad: 72,
    dy: 6.8,
    detailPad: 48,
    detailDy: 4.5,
  }).attach(mainGroup, detailGroup)
}

function build8fZone(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  spec: Hanshin8fZoneSpec,
  Y: number,
) {
  const { x0, x1, z0, z1, height, front } = spec
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  const sx = x1 - x0
  const sz = z1 - z0
  const { fx, fz, span, rot, nx, nz } = faceGeometry(x0, x1, z0, z1, front)

  const bodyMat =
    spec.kind === 'gallery'
      ? pbr.matteWhiteCeiling
      : spec.kind === 'restroom'
        ? pbr.travertine
        : pbr.champagneLimestone
  const bodyTint =
    spec.kind === 'gallery'
      ? 0xf7f5f0
      : spec.kind === 'jewelry'
        ? 0xf2eadc
        : spec.kind === 'sleep'
          ? 0xe8f0f5
          : 0xf4eee4

  // Main architectural shell
  main.block(cx, Y + 0.04 + height * 0.5, cz, sx - 0.04, height, sz - 0.04, bodyTint, bodyMat)
  // Upper bronze/charcoal fascia frieze along front face
  const fasciaH = 0.62
  const fasciaY = Y + height - fasciaH * 0.5
  const [bfx, bfz] = localPoint(fx, fz, rot, 0, 0.03)
  main.block(bfx, fasciaY, bfz, span, fasciaH, 0.06, spec.kind === 'jewelry' ? 0xd6bc8c : 0xffffff, pbr.brushedBronze, rot)

  // Packed fascia signage (>= 0.035 m proud of frieze!)
  const signW = Math.min(4.8, Math.max(2.2, span - 0.8))
  const signH = 0.54
  const pid = `8f_z_${spec.id}`
  atlas.addPanel(
    pid,
    signW,
    signH,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: spec.jp,
        sub: spec.sub,
        bg: spec.fasciaBg,
        fg: spec.fasciaFg,
        accent: spec.accent,
      }),
    { texts: [spec.jp, spec.sub] },
  )
  atlas.stamp(pid, fx + nx * 0.098, fasciaY, fz + nz * 0.098, rot)

  // Shopfront architectural showcase details along the front face
  if (spec.kind === 'gallery') {
    // Museum-white framed artworks along ART GALLERY exterior curation wall
    const artColors = [0x2a4b6c, 0xc86442, 0xd4b26a, 0x3b5c49]
    const nFrames = Math.min(4, Math.floor((span - 2.0) / 4.2))
    for (let i = 0; i < nFrames; i++) {
      const u = (i - (nFrames - 1) * 0.5) * 4.2
      const [ax, az] = localPoint(fx, fz, rot, u, 0.045)
      detail.block(ax, Y + 1.55, az, 1.85, 1.32, 0.05, 0x322b25, pbr.brushedBronze, rot)
      const [px, pz] = localPoint(fx, fz, rot, u, 0.085)
      detail.block(px, Y + 1.55, pz, 1.64, 1.12, 0.02, artColors[i % artColors.length], solid, rot)
      // Gallery warm picture light bar above each frame
      const [lx, lz] = localPoint(fx, fz, rot, u, 0.16)
      detail.block(lx, Y + 2.34, lz, 0.72, 0.04, 0.18, 0xffe4b2, glow, rot)
    }
  } else if (spec.kind === 'jewelry') {
    // Helper to build strictly disjoint champagne-gold recessed jewelry vitrines on any facade face
    const addJewelryVitrines = (
      faceX: number,
      faceZ: number,
      faceSpan: number,
      faceRot: number,
      maxBays: number,
      bayPitch: number,
      bayW: number,
    ) => {
      const count = Math.min(maxBays, Math.floor((faceSpan - 1.2) / bayPitch))
      for (let i = 0; i < count; i++) {
        const u = (i - (count - 1) * 0.5) * bayPitch
        // Warm travertine dado pedestal below vitrine (y: +0.05 .. +0.91, proud v: +0.03 .. +0.17)
        const [dx, dz] = localPoint(faceX, faceZ, faceRot, u, 0.1)
        main.block(dx, Y + 0.48, dz, bayW, 0.86, 0.14, 0xe8dfd0, pbr.travertine, faceRot)
        // Warm illuminated ivory showcase backing (y: +0.94 .. +2.16, v: +0.03 .. +0.05)
        const [bx, bz] = localPoint(faceX, faceZ, faceRot, u, 0.04)
        detail.block(bx, Y + 1.55, bz, bayW - 0.22, 1.22, 0.02, 0xfaf3e4, pbr.matteWhiteCeiling, faceRot)
        // Brushed champagne-gold side pilasters (disjoint in U from backing/glass!)
        for (const s of [-1, 1] as const) {
          const [px, pz] = localPoint(faceX, faceZ, faceRot, u + s * (bayW * 0.5 - 0.05), 0.1)
          detail.block(px, Y + 1.58, pz, 0.09, 1.28, 0.14, 0xead4a6, pbr.brushedBronze, faceRot)
        }
        // Top bronze cornice & slender warm LED vitrine strip (disjoint in Y!)
        const [tx, tz] = localPoint(faceX, faceZ, faceRot, u, 0.1)
        detail.block(tx, Y + 2.28, tz, bayW, 0.09, 0.14, 0xead4a6, pbr.brushedBronze, faceRot)
        const [lx, lz] = localPoint(faceX, faceZ, faceRot, u, 0.09)
        detail.block(lx, Y + 2.2, lz, bayW - 0.28, 0.032, 0.03, 0xffebc0, glow, faceRot)
        // Velvet jewelry display stands & miniature gold/pearl pieces inside vitrine
        for (const du of [-0.52, 0, 0.52]) {
          const [jx, jz] = localPoint(faceX, faceZ, faceRot, u + du, 0.095)
          detail.block(jx, Y + 1.07, jz, 0.26, 0.22, 0.09, 0x45352c, pbr.walnut, faceRot)
          detail.block(jx, Y + 1.26, jz, 0.12, 0.14, 0.06, du === 0 ? 0xf2d178 : 0xf4eee2, pbr.brushedBronze, faceRot)
        }
        // Protective clear architectural glass pane strictly proud at v = +0.165 (0.11 m clear of back!)
        const [gx, gz] = localPoint(faceX, faceZ, faceRot, u, 0.165)
        detail.block(gx, Y + 1.55, gz, bayW - 0.22, 1.22, 0.018, 0xffffff, pbr.clearGlass, faceRot)
      }
    }
    // East front vitrines (facing ART GALLERY corridor)
    addJewelryVitrines(fx, fz, span, rot, 4, 3.6, 2.5)
    // North corridor-facing showcase wall (eliminates blank dark north elevation facing Art Gallery camera!)
    main.block(cx, fasciaY, z0 - 0.03, sx - 0.08, fasciaH, 0.06, 0xd6bc8c, pbr.brushedBronze, pi)
    atlas.stamp(pid, cx, fasciaY, z0 - 0.098, pi)
    addJewelryVitrines(cx, z0, sx, pi, 3, 3.25, 2.45)
  } else {
    // Warm illuminated retail display bays with slender bronze mullions
    const bays = Math.max(1, Math.min(4, Math.floor(span / 3.2)))
    for (let i = 0; i < bays; i++) {
      const u = (i - (bays - 1) * 0.5) * (span / bays)
      const [wx, wz] = localPoint(fx, fz, rot, u, 0.04)
      detail.block(wx, Y + 1.32, wz, span / bays - 0.55, 1.72, 0.04, 0xffffff, pbr.clearGlass, rot)
      const [gx, gz] = localPoint(fx, fz, rot, u, 0.07)
      detail.block(gx, Y + 2.18, gz, span / bays - 0.65, 0.035, 0.025, 0xffeac4, glow, rot)
    }
  }
}

// ============================================================================
// 2. 9F (y = 33.0) — 阪神大食堂 (8 Heritage Restaurants + HANSHIN FOOD HALL)
// ============================================================================

function drawFoodHallHeroSign(ctx: Ink, w: number, h: number) {
  ctx.clearRect(0, 0, w, h)
  // Soft warm subtle backdrop pill behind luminous white architectural letters
  ctx.fillStyle = 'rgba(26, 24, 22, 0.72)'
  ctx.fillRect(0, h * 0.08, w, h * 0.84)
  ctx.strokeStyle = '#d9b574'
  ctx.lineWidth = Math.max(3, Math.round(h * 0.025))
  ctx.strokeRect(w * 0.015, h * 0.11, w * 0.97, h * 0.78)
  label(ctx, 'HANSHIN', w * 0.5, h * 0.34, h * 0.28, '#fffaf0', 760, 'center', w * 0.88)
  label(ctx, 'FOOD HALL', w * 0.5, h * 0.72, h * 0.4, '#ffffff', 840, 'center', w * 0.92)
}

function drawVacanScreen(ctx: Ink, w: number, h: number) {
  ctx.fillStyle = '#141517'
  ctx.fillRect(0, 0, w, h)
  label(ctx, '9F 阪神大食堂  施設の混雑状況', w * 0.5, h * 0.11, h * 0.085, '#f8f5ee', 720, 'center', w * 0.9)
  const names = [
    ['食道園', '待ちなし'],
    ['羽田市場', '待ちなし'],
    ['土山人', '2組待ち'],
    ['一六茶寮', '待ちなし'],
    ['はり重グリル', '待ちなし'],
    ['美々卯', '待ちなし'],
    ['うなぎ魚伊', '待ちなし'],
    ['老虎菜', '待ちなし'],
  ]
  const cols = 4
  const cellW = (w * 0.88) / cols
  const cellH = h * 0.31
  for (let i = 0; i < names.length; i++) {
    const col = i % cols
    const row = Math.floor(i / cols)
    const cx = w * 0.06 + col * cellW
    const cy = h * 0.2 + row * (cellH + h * 0.05)
    ctx.fillStyle = '#f2ede4'
    ctx.fillRect(cx + 4, cy, cellW - 8, cellH)
    label(ctx, names[i][0], cx + cellW * 0.5, cy + cellH * 0.42, cellH * 0.22, '#221e1a', 760, 'center', cellW - 18)
    label(
      ctx,
      names[i][1],
      cx + cellW * 0.5,
      cy + cellH * 0.76,
      cellH * 0.18,
      i === 2 ? '#c45b18' : '#1b6d4c',
      700,
      'center',
      cellW - 18,
    )
  }
  label(ctx, 'HANSHIN DAISHOKUDO · powered by VACAN', w * 0.5, h * 0.93, h * 0.052, '#b8b2a8', 540, 'center', w * 0.9)
}

function build9F(scene: T.Scene, pbr: OscRetailPbrPalette, flora: ReturnType<typeof greeneryKit>) {
  const mainGroup = new T.Group()
  const detailGroup = new T.Group()
  mainGroup.name = 'Hanshin 9F Daishokudo & Food Hall'
  detailGroup.name = 'Hanshin 9F Detail'
  scene.add(mainGroup, detailGroup)

  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const atlas = new OscSignAtlas({
    name: 'Hanshin 9F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 155,
    theme: 'hanshinDept',
  })

  const Y = HANSHIN_9F_Y // 33.0
  const ceilY = HANSHIN_CEIL_SPECS.F9.ceilY // 38.2

  // 1. Main 9F Floor Finish (warm terrazzo/travertine with 8F->9F escalator holes cut out)
  const f9Holes = HANSHIN_UPPER_WELLS.f9FloorHoles.map((h) => boxToRing(h, 0.02))
  main.block(0, Y + 0.024, 0, 1, 1, 1, 0xe8dfd2, pbr.travertine, 0, -halfPi, 0, makeUpShape(HANSHIN_9F_OUTLINE, f9Holes, 3.0))

  // SE Botani:Curry & Starbucks Warm Honey-Wood Strip Corridor Floor (exact polygon strictly inside 9F outline!)
  const seWoodPoly: readonly Point[] = [
    [130.2, 240.0],
    [148.0, 240.5],
    [156.2, 275.5],
    [130.2, 275.5],
  ]
  main.block(0, Y + 0.032, 0, 1, 1, 1, 0xdba972, pbr.warmOak, 0, -halfPi, 0, makeUpShape(seWoodPoly, [], 2.4))

  // Signature Circular Stone-Mosaic Plaza beneath HANSHIN FOOD HALL Hanging Rings (9f_daishokudo_saito_01.jpg)
  const ring = HANSHIN_9F_FOOD_RING
  main.block(ring.x, Y + 0.034, ring.z, ring.plazaR * 2, 0.01, ring.plazaR * 2, 0xf2e6cf, pbr.champagneLimestone, 0, 0, 0, fineCylGeo)
  main.block(ring.x, Y + 0.042, ring.z, ring.plazaR * 1.15, 0.008, ring.plazaR * 1.15, 0x9b9288, pbr.travertine, 0, 0, 0, fineCylGeo)
  detail.block(ring.x, Y + 0.046, ring.z, 1, 1, 1, 0xbfa682, pbr.brushedBronze, 0, -halfPi, 0, makeUpRing(ring.plazaR - 0.14, ring.plazaR + 0.02, 48))

  // 2. 9F Flat Warm-Cream Ceiling with 9F->11F Escalator Well Cutout!
  const c9Holes = HANSHIN_UPPER_WELLS.f9CeilHoles.map((h) => boxToRing(h, 0.05))
  main.block(0, ceilY, 0, 1, 1, 1, 0xf4ece0, pbr.matteWhiteCeiling, 0, halfPi, 0, makeDownShape(HANSHIN_9F_OUTLINE, c9Holes, 4.0))

  // Signature Crisscrossing Honey-Oak Ceiling Ribs & Recessed 3000K Warm Downlights (strictly clipped to 9F outline!)
  for (let x = 36; x <= 136; x += 6.8) {
    for (const [z0, z1] of clipAxisRuns(HANSHIN_9F_OUTLINE, HANSHIN_UPPER_WELLS.f9CeilHoles, x, 'z', 189, 236, 1.0)) {
      detail.block(x, ceilY - 0.12, (z0 + z1) * 0.5, 0.14, 0.18, z1 - z0, 0xd9b082, pbr.warmOak)
    }
  }
  for (let z = 193; z <= 234; z += 6.2) {
    for (const [x0, x1] of clipAxisRuns(HANSHIN_9F_OUTLINE, HANSHIN_UPPER_WELLS.f9CeilHoles, z, 'x', 24, 144, 1.0)) {
      detail.block((x0 + x1) * 0.5, ceilY - 0.12, z, x1 - x0, 0.18, 0.14, 0xd9b082, pbr.warmOak)
    }
  }
  for (let x = 38; x <= 136; x += 6.4) {
    for (let z = 192; z <= 232; z += 6.2) {
      const lx = x + 2.2
      const lz = z + 2.2
      if (!inRing(HANSHIN_9F_OUTLINE as Point[], lx, lz) || !inRing(HANSHIN_9F_OUTLINE as Point[], lx + 1.0, lz - 1.0))
        continue
      detail.block(lx, ceilY - 0.03, lz, 0.24, 0.03, 0.24, 0xfff0cc, glow, 0, 0, 0, cylGeo)
    }
  }

  // SE Botani:Curry / Starbucks Warm Honey-Timber Dropped Soffit Ceiling (exact downward polygon strictly inside 9F!)
  main.block(0, ceilY - 0.35, 0, 1, 1, 1, 0xcf9b64, pbr.warmOak, 0, halfPi, 0, makeDownShape(seWoodPoly, [], 2.6))
  for (let z = 242; z <= 274; z += 4.0) {
    for (const dx of [134.0, 139.0, 143.5]) {
      if (inRing(seWoodPoly as Point[], dx, z)) {
        detail.block(dx, ceilY - 0.39, z, 0.2, 0.03, 0.2, 0xffebc2, glow, 0, 0, 0, cylGeo)
      }
    }
  }

  // 3. Structural Wood-Clad & Stone-Base Columns on 9F
  const colH = ceilY - Y - 0.1
  for (const [px, pz] of HANSHIN_9F_PIERS) {
    main.block(px, Y + 0.04 + colH * 0.5, pz, 0.96, colH, 0.96, 0xc49a6c, pbr.warmOak)
    main.block(px, Y + 0.12, pz, 1.02, 0.16, 1.02, 0xffffff, pbr.darkCharcoalFrame)
    detail.block(px, Y + colH - 0.15, pz, 1.04, 0.05, 1.04, 0xffe4b2, glow)
  }

  // 4. ICONIC CENTERPIECE: Suspended Double Black-Iron Rings + Cascading Greenery + Glowing `HANSHIN FOOD HALL`!
  const ringSegs = 28
  for (const [r, tubeW, yOff] of [
    [ring.outerR, 0.11, 0],
    [ring.innerR, 0.09, -0.34],
  ] as const) {
    const ry = ring.ringY + yOff
    const chord = (2 * pi * r) / ringSegs + 0.04
    for (let i = 0; i < ringSegs; i++) {
      const a = ((i + 0.5) / ringSegs) * pi * 2
      const sx = ring.x + Math.cos(a) * r
      const sz = ring.z + Math.sin(a) * r
      main.block(sx, ry, sz, chord, 0.09, tubeW, 0xffffff, pbr.darkCharcoalFrame, -a + halfPi)
    }
  }
  // Vertical black steel hanger rods from rings up to ceiling + radial tie-bars
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * pi * 2
    const ox = ring.x + Math.cos(a) * ring.outerR
    const oz = ring.z + Math.sin(a) * ring.outerR
    const ix = ring.x + Math.cos(a) * ring.innerR
    const iz = ring.z + Math.sin(a) * ring.innerR
    main.pipe(ox, ring.ringY, oz, ox, ceilY - 0.04, oz, 0.045, 0x26292e, steel)
    detail.pipe(ox, ring.ringY, oz, ix, ring.ringY - 0.34, iz, 0.036, 0x26292e, steel)
  }
  // Trailing greenery clusters cascading from the suspended rings (9f_daishokudo_saito_01.jpg!)
  const ringRng = random(9091)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * pi * 2 + 0.18
    const r = i % 2 === 0 ? ring.outerR : ring.innerR
    const gx = ring.x + Math.cos(a) * r
    const gz = ring.z + Math.sin(a) * r
    const gy = ring.ringY - (i % 2 === 0 ? 0.62 : 0.88)
    detail.block(gx, gy, gz, 1.05, 0.95, 1.05, i % 2 === 0 ? 0x99bd74 : 0x7ba35c, flora.mat, ringRng() * pi * 2, pi, 0, flora.shrubbery)
  }
  // Radiant Hero Typography `HANSHIN / FOOD HALL` mounted across both sides of the hanging ring!
  atlas.addPanel('9f_hero_foodhall', 5.2, 1.48, drawFoodHallHeroSign, {
    texts: ['HANSHIN', 'FOOD HALL'],
  })
  // Place 4 bold glowing sign faces around the ring so it reads crisply from Restaurant Street, Central Esc, East Lift & Food Hall!
  for (const ang of [-halfPi, halfPi, 0, pi]) {
    const [hx, hz] = localPoint(ring.x, ring.z, ang, 0, ring.outerR + 0.12)
    // Slim dark steel carrier bar behind letters + warm rim strip
    main.block(hx - Math.sin(ang) * 0.06, ring.ringY + 0.42, hz - Math.cos(ang) * 0.06, 5.28, 1.54, 0.07, 0x1e2024, steel, ang)
    atlas.stamp('9f_hero_foodhall', hx + Math.sin(ang) * 0.02, ring.ringY + 0.42, hz + Math.cos(ang) * 0.02, ang)
  }

  // 5. All 19 Venues on 9F (8 Heritage Restaurants + 8 Food Hall Stalls + Starbucks + Premium Room + Restrooms)
  for (const venue of HANSHIN_9F_VENUES) {
    build9fVenue(main, detail, atlas, pbr, venue, Y)
  }

  // 6. VACAN Crowd-Status Directory Kiosk (9f_daishokudo_vacan_signage_saito_05.jpg)
  const vk = HANSHIN_9F_VACAN_KIOSK
  main.block(vk.x, Y + 0.92, vk.z, vk.w, vk.h, vk.d, 0xffffff, pbr.darkCharcoalFrame)
  atlas.addPanel('9f_vacan_board', 1.24, 0.88, drawVacanScreen, { texts: ['9F 阪神大食堂', '施設の混雑状況'] })
  for (const s of [-1, 1] as const) {
    atlas.stamp('9f_vacan_board', vk.x, Y + 1.24, vk.z + s * (vk.d * 0.5 + 0.036), s > 0 ? 0 : pi)
  }

  // 7. 9F->11F Escalator Portal Sign & Translucent Black-Framed Glass Screen (9f_11f_connecting_escalator_saito_01.jpg)
  const sc = HANSHIN_9F_ESC_SCREEN
  const scLen = sc.z1 - sc.z0
  const scZ = (sc.z0 + sc.z1) * 0.5
  const scX = (sc.x0 + sc.x1) * 0.5
  main.block(scX, Y + 0.14, scZ, 0.18, 0.24, scLen, 0xffffff, pbr.darkCharcoalFrame)
  main.block(scX, Y + sc.h - 0.14, scZ, 0.18, 0.28, scLen, 0xffffff, pbr.darkCharcoalFrame)
  main.block(scX, Y + sc.h * 0.5, scZ, 0.06, sc.h - 0.48, scLen - 0.1, 0xffffff, pbr.frostedGlass)
  for (let z = sc.z0; z <= sc.z1 + 0.05; z += 1.95) {
    detail.block(scX, Y + sc.h * 0.5, z, 0.11, sc.h - 0.36, 0.08, 0x22252a, steel)
  }
  // Overhead dark header right above the 9F->11F escalator entry at (125.5, 244.4)
  atlas.addPanel(
    '9f_to_11f_header',
    4.6,
    0.72,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: '↑ 11F オフィスロビー・梅田サウスホール',
        sub: '11F UMEDA SOUTH HALL · 12F ROOFTOP PLAZA LINK',
        bg: '#24211f',
        fg: '#faf6ee',
        accent: '#d8b472',
      }),
    { texts: ['11F オフィスロビー', '梅田サウスホール', '12F ROOFTOP PLAZA'] },
  )
  main.block(125.5, Y + 3.45, 244.1, 4.7, 0.78, 0.18, 0x24211f, steel)
  atlas.stamp('9f_to_11f_header', 125.5, Y + 3.45, 243.97, pi)

  // 8. Oak Raised Planter Dividers on Black Steel Legs (9f_daishokudo_saito_02.jpg!)
  const plRng = random(9451)
  for (const pl of HANSHIN_9F_PLANTERS) {
    // Pale concrete base plinth
    main.block(pl.x, Y + 0.15, pl.z, pl.w, 0.24, pl.d * 0.86, 0xd8d0c4, pbr.champagneLimestone, pl.yaw)
    // Slender black steel frame legs supporting elevated oak trough
    for (const sx of [-pl.w * 0.44, 0, pl.w * 0.44]) {
      for (const sz of [-pl.d * 0.34, pl.d * 0.34]) {
        const [lx, lz] = localPoint(pl.x, pl.z, pl.yaw, sx, sz)
        detail.block(lx, Y + 0.56, lz, 0.045, 0.62, 0.045, 0x22252a, steel, pl.yaw)
      }
    }
    // Warm honey-oak raised planter trough
    main.block(pl.x, Y + 0.92, pl.z, pl.w, 0.36, pl.d, 0xdfba8c, pbr.warmOak, pl.yaw)
    // Lush greenery spilling over the top of the oak planter
    const nPlants = Math.max(3, Math.round(pl.w / 0.85))
    for (let i = 0; i < nPlants; i++) {
      const u = -pl.w * 0.38 + (i / Math.max(1, nPlants - 1)) * pl.w * 0.76
      const [gx, gz] = localPoint(pl.x, pl.z, pl.yaw, u, 0)
      detail.block(
        gx,
        Y + 1.08,
        gz,
        0.72 + plRng() * 0.26,
        0.58 + plRng() * 0.36,
        0.72,
        i % 2 === 0 ? 0x99ba72 : 0x7aa058,
        flora.mat,
        plRng() * pi * 2,
        0,
        0,
        flora.shrubbery,
      )
    }
  }

  // 9. Food Hall Communal Dining Tables + Starbucks Tables + Cushioned Chairs
  const chairFabric = archPlasterMat()
  const stoolLeather = jrPbr().matteRubber
  for (const tb of HANSHIN_9F_TABLES) {
    const topMat = tb.kind === 'sbuxTable' ? pbr.walnut : pbr.warmOak
    const topTint = tb.kind === 'sbuxTable' ? 0xb59578 : 0xf2e6d0
    // Table top & central dark pedestal leg
    main.block(tb.x, Y + 0.73, tb.z, tb.w, 0.055, tb.d, topTint, topMat, tb.yaw)
    for (const u of tb.kind === 'hallTable' ? [-tb.w * 0.3, tb.w * 0.3] : [0]) {
      const [px, pz] = localPoint(tb.x, tb.z, tb.yaw, u, 0)
      main.block(px, Y + 0.37, pz, 0.09, 0.68, 0.09, 0x26292e, steel, tb.yaw)
      detail.block(px, Y + 0.045, pz, 0.44, 0.04, 0.44, 0x26292e, steel, tb.yaw)
    }
    // Modern dining chairs tucked precisely at seat positions
    const seatXs = tb.kind === 'hallTable' ? [-0.66, 0.66] : [0]
    for (const side of [-1, 1] as const) {
      for (const ux of seatXs) {
        const seatV = side * (tb.d * 0.5 + 0.15)
        const [cx, cz] = localPoint(tb.x, tb.z, tb.yaw, ux, seatV)
        const cyaw = tb.yaw + (side > 0 ? pi : 0)
        main.block(cx, Y + 0.45, cz, 0.46, 0.055, 0.44, tb.kind === 'sbuxTable' ? 0x6b5240 : 0x868c92, chairFabric, cyaw)
        const [bx, bz] = localPoint(cx, cz, cyaw, 0, -0.2)
        main.block(bx, Y + 0.69, bz, 0.46, 0.42, 0.05, tb.kind === 'sbuxTable' ? 0x6b5240 : 0x868c92, chairFabric, cyaw)
        for (const lx of [-0.18, 0.18]) {
          for (const lz of [-0.17, 0.17]) {
            const [fx, fz] = localPoint(cx, cz, cyaw, lx, lz)
            detail.block(fx, Y + 0.22, fz, 0.032, 0.42, 0.032, 0x26292e, steel, cyaw)
          }
        }
      }
    }
  }

  // 10. North Panoramic Window Counter Bar & Botani:Curry Bar Stools (9f_daishokudo_saito_03 & 04.jpg!)
  for (const bar of HANSHIN_9F_BARS) {
    const isBotani = bar.kind === 'botaniBar'
    // Counter slab on front (+v) side
    const [cx, cz] = localPoint(bar.x, bar.z, bar.yaw, 0, 0.2)
    main.block(cx, Y + 0.46, cz, bar.w, 0.88, 0.44, isBotani ? 0x242629 : 0xe4d4bc, isBotani ? pbr.darkCharcoalFrame : pbr.warmOak, bar.yaw)
    main.block(cx, Y + 0.94, cz, bar.w + 0.06, 0.075, 0.56, 0xebd7b8, pbr.warmOak, bar.yaw)
    // Chrome bar stools on customer (-v) side matching seat positions
    const usable = bar.w - 1.4
    const step = usable / (bar.seatCount - 1)
    for (let i = 0; i < bar.seatCount; i++) {
      const u = -usable * 0.5 + i * step
      const [sx, sz] = localPoint(bar.x, bar.z, bar.yaw, u, -(bar.d * 0.5 - 0.18))
      detail.block(sx, Y + 0.045, sz, 0.36, 0.03, 0.36, 0xc2c7cc, steel, 0, 0, 0, cylGeo)
      detail.block(sx, Y + 0.29, sz, 0.055, 0.48, 0.055, 0xc2c7cc, steel, 0, 0, 0, cylGeo)
      main.block(sx, Y + 0.55, sz, 0.38, 0.075, 0.38, isBotani ? 0x3b3e44 : 0x765f4c, stoolLeather, 0, 0, 0, cylGeo)
    }
  }

  // 11. Harijyu Grill & Mimiu Restaurant Alcove Banquettes
  for (const b of HANSHIN_9F_ALCOVE_BENCHES) addLinearBench(main, pbr, b)

  atlas.flush(mainGroup, 100)
  main.finish(120)
  detail.finish(70)

  return oscFloorVisibility({
    floorY: Y,
    x0: 20,
    x1: 164,
    z0: 185,
    z1: 286,
    pad: 76,
    dy: 6.8,
    detailPad: 52,
    detailDy: 5.2,
  }).attach(mainGroup, detailGroup)
}

function build9fVenue(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  v: Hanshin9fVenueSpec,
  Y: number,
) {
  const { x0, x1, z0, z1, height, front } = v
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  const sx = x1 - x0
  const sz = z1 - z0
  const { fx, fz, span, rot, nx, nz } = faceGeometry(x0, x1, z0, z1, front)

  const isFoodHall = v.zone === 'foodHall'
  const isStarbucks = v.theme === 'starbucks'
  const isBotani = v.theme === 'curry'
  const isPremium = v.theme === 'premium'

  // Base architectural enclosure
  const shellMat = isStarbucks
    ? pbr.walnut
    : isBotani
      ? pbr.travertine
      : isFoodHall
        ? pbr.darkCharcoalFrame
        : v.theme === 'grill'
          ? pbr.walnut
          : pbr.champagneLimestone
  const shellTint = isStarbucks
    ? 0xb59578
    : isBotani
      ? 0xcfcfcb
      : isFoodHall
        ? 0xffffff
        : v.theme === 'grill'
          ? 0x9e6e58
          : v.theme === 'soba' || v.theme === 'unagi' || v.theme === 'yakiniku'
            ? 0x726458
            : 0xeee4d6

  main.block(cx, Y + 0.04 + height * 0.5, cz, sx - 0.04, height, sz - 0.04, shellTint, shellMat)

  // Upper Fascia Band & Packed FrontSide Sign
  const fasciaH = isFoodHall ? 0.68 : 0.72
  const fasciaY = Y + height - fasciaH * 0.5
  const [bfx, bfz] = localPoint(fx, fz, rot, 0, 0.024)
  main.block(
    bfx,
    fasciaY,
    bfz,
    span,
    fasciaH,
    0.09,
    isStarbucks ? 0x1e3932 : isFoodHall ? 0x1e2024 : 0x3b3128,
    steel,
    rot,
  )

  const signW = Math.min(5.2, Math.max(2.6, span - 0.6))
  const signH = 0.58
  const pid = `9f_v_${v.id}`
  atlas.addPanel(
    pid,
    signW,
    signH,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: v.theme === 'curry' ? 'BOTANI:CURRY' : v.theme === 'vietnam' ? 'RIVE GAUCHE' : v.jp,
        sub: v.sub,
        bg: v.fasciaBg,
        fg: v.fasciaFg,
        accent: v.accent,
      }),
    { texts: [v.jp, v.name, v.sub] },
  )
  atlas.stamp(pid, fx + nx * 0.105, fasciaY, fz + nz * 0.105, rot)

  // Theme-specific architectural front treatments
  if (isBotani) {
    // Signature Botani:Curry glowing warm ceiling aura + mosaic-tile pass-through window (9f_daishokudo_saito_03.jpg!)
    const [gx, gz] = localPoint(fx, fz, rot, 0, 0.14)
    detail.block(gx, fasciaY + 0.36, gz, signW * 0.85, 0.045, 0.12, 0xffe482, glow, rot)
    const [wx, wz] = localPoint(fx, fz, rot, 0, 0.04)
    main.block(wx, Y + 1.55, wz, span - 1.2, 1.35, 0.05, 0xf2eee6, pbr.champagneLimestone, rot)
    detail.block(wx + nx * 0.04, Y + 2.24, wz + nz * 0.04, span - 1.3, 0.04, 0.04, 0xfff0c8, glow, rot)
  } else if (isStarbucks) {
    // Siren green circular medallion + warm wood pastry counter & glass showcase
    const [mx, mz] = localPoint(fx, fz, rot, -span * 0.32, 0.12)
    main.block(mx, Y + 2.55, mz, 0.82, 0.82, 0.06, 0x00704a, solid, rot, halfPi, 0, cylGeo)
    detail.block(mx + nx * 0.04, Y + 2.55, mz + nz * 0.04, 0.56, 0.56, 0.03, 0xf6f3eb, glow, rot, halfPi, 0, cylGeo)
    const [wx, wz] = localPoint(fx, fz, rot, 0.5, 0.04)
    detail.block(wx, Y + 1.25, wz, span - 2.6, 1.35, 0.05, 0xffffff, pbr.clearGlass, rot)
  } else if (isPremium) {
    // Oak vertical louvers + frosted architectural glass bay for Premium Room
    const slats = Math.floor(span / 0.36)
    for (let i = 0; i <= slats; i++) {
      const u = -span * 0.48 + (i / Math.max(1, slats)) * span * 0.96
      const [lx, lz] = localPoint(fx, fz, rot, u, 0.055)
      detail.block(lx, Y + height * 0.44, lz, 0.075, height * 0.78, 0.08, 0xd8b482, pbr.warmOak, rot)
    }
    const [px, pz] = localPoint(fx, fz, rot, 0, 0.025)
    main.block(px, Y + height * 0.44, pz, span - 0.6, height * 0.72, 0.03, 0xffffff, pbr.frostedGlass, rot)
  } else if (isFoodHall) {
    // Food Hall Open Kitchen Order Counter + Bright Warm Tile Back & Under-Valance Strip
    const [cx2, cz2] = localPoint(fx, fz, rot, 0, 0.045)
    main.block(cx2, Y + 0.52, cz2, span - 0.4, 0.96, 0.14, 0xe8d9c0, pbr.warmOak, rot)
    detail.block(cx2, Y + 1.72, cz2, span - 0.6, 1.28, 0.04, 0xf7f2e6, pbr.champagneLimestone, rot)
    detail.block(cx2 + nx * 0.05, Y + 2.38, cz2 + nz * 0.05, span - 0.7, 0.045, 0.04, 0xffebc0, glow, rot)
  } else if (v.zone === 'restaurant') {
    // West Heritage Restaurant Lattice (格子) + Backlit Warm Shoji/Glass + Traditional Noren
    const latticeCount = Math.min(14, Math.floor((span - 2.6) / 0.42))
    for (let i = 0; i < latticeCount; i++) {
      const u = -span * 0.44 + i * 0.42
      if (Math.abs(u) < 1.1) continue // leave recessed entrance doorway clear
      const [lx, lz] = localPoint(fx, fz, rot, u, 0.055)
      detail.block(lx, Y + 1.65, lz, 0.065, 2.75, 0.075, 0xa87e52, pbr.walnut, rot)
    }
    // Warm recessed entrance portal
    const [dx, dz] = localPoint(fx, fz, rot, 0, 0.03)
    main.block(dx, Y + 1.25, dz, 2.1, 2.45, 0.05, 0x26201c, pbr.darkCharcoalFrame, rot)
    detail.block(dx + nx * 0.04, Y + 2.52, dz + nz * 0.04, 2.2, 0.045, 0.08, 0xffe4ae, glow, rot)
  }

  // Optional Traditional Hanging Noren (暖簾)
  if (v.norenText) {
    const norenPanels = 3
    const norenColor =
      v.theme === 'udon' || v.theme === 'sushi'
        ? 0x1e2c44
        : v.theme === 'unagi'
          ? 0x8e2620
          : 0xf4eee2
    for (let i = 0; i < norenPanels; i++) {
      const u = (i - 1) * 0.64
      const [nx2, nz2] = localPoint(fx, fz, rot, u, 0.14)
      detail.block(nx2, Y + 2.22, nz2, 0.56, 0.64, 0.025, norenColor, solid, rot)
    }
    const [rx, rz] = localPoint(fx, fz, rot, 0, 0.14)
    detail.block(rx, Y + 2.56, rz, 2.05, 0.045, 0.045, 0x3b2c20, pbr.walnut, rot)
  }
}

// ============================================================================
// 2B. Iconic 9F -> 11F 6.80 m Full-Height Escalator Canyon Well (y = 38.20..45.00)
//     Dark-charcoal architectural metal shaft + diagonal warm-white backlit
//     light channels parallel to the escalator incline (0 walkway intrusion,
//     always visible from 9F, throughout the 9F->11F ride, and from 11F).
// ============================================================================

function build9fTo11fCanyon(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const canyonGroup = new T.Group()
  canyonGroup.name = 'Hanshin 9F-11F Escalator Canyon Well'
  scene.add(canyonGroup)

  const b = new Batch(canyonGroup)
  const f9Hole = HANSHIN_UPPER_WELLS.f9CeilHoles[0]
  const f11Hole = HANSHIN_UPPER_WELLS.f11FloorHoles[0]
  const yLo = HANSHIN_CEIL_SPECS.F9.ceilY // 38.20
  const yHi = HANSHIN_11F_Y // 45.00

  // Outer dark-charcoal metal canyon shaft wrapping strictly outside 9F ceiling cutout
  const cx0 = f9Hole.x0 - 0.04 // 123.86
  const cx1 = f9Hole.x1 + 0.04 // 127.14
  const cz0 = f9Hole.z0 - 0.04 // 244.16
  const cz1 = f9Hole.z1 + 0.04 // 270.04
  addWellCollar(b, {
    x0: cx0,
    x1: cx1,
    z0: cz0,
    z1: cz1,
    yLo: yLo - 0.02,
    yHi: yHi + 0.005,
    thickness: 0.12,
    outset: 0.02,
    wallColor: 0x262a31,
    trimColor: 0xb6bcc4,
    wallMaterial: pbr.darkCharcoalFrame,
    trimMaterial: steel,
  })

  // Horizontal dark-charcoal top soffit closure bridging the wider 9F canyon shaft
  // [123.84..127.16] x [244.14..270.06] cleanly to the 11F floor cutout [124.45..126.55] x [245.0..269.0]
  const inX0 = cx0 - 0.02 // 123.84
  const inX1 = cx1 + 0.02 // 127.16
  const inZ0 = cz0 - 0.02 // 244.14
  const inZ1 = cz1 + 0.02 // 270.06
  const fullW = inX1 - inX0
  const midX = (inX0 + inX1) * 0.5
  const soffitY = yHi - 0.06
  const soffitH = 0.11
  const northD = f11Hole.z0 - 0.02 - inZ0
  const southD = inZ1 - (f11Hole.z1 + 0.02)
  const midLen = f11Hole.z1 - f11Hole.z0 + 0.02
  const midZ = (f11Hole.z0 + f11Hole.z1) * 0.5
  const westW = f11Hole.x0 - 0.02 - inX0
  const eastW = inX1 - (f11Hole.x1 + 0.02)
  b.block(midX, soffitY, inZ0 + northD * 0.5, fullW, soffitH, northD, 0x22262c, pbr.darkCharcoalFrame)
  b.block(midX, soffitY, inZ1 - southD * 0.5, fullW, soffitH, southD, 0x22262c, pbr.darkCharcoalFrame)
  b.block(inX0 + westW * 0.5, soffitY, midZ, westW, soffitH, midLen, 0x22262c, pbr.darkCharcoalFrame)
  b.block(inX1 - eastW * 0.5, soffitY, midZ, eastW, soffitH, midLen, 0x22262c, pbr.darkCharcoalFrame)

  // Crisp metallic 11F well rim strictly outside f11Hole (zero walkway intrusion)
  addWellCollar(b, {
    x0: f11Hole.x0,
    x1: f11Hole.x1,
    z0: f11Hole.z0,
    z1: f11Hole.z1,
    yLo: yHi - 0.13,
    yHi: yHi + 0.025,
    thickness: 0.045,
    outset: 0.02,
    wallColor: 0x383e46,
    wallMaterial: pbr.darkCharcoalFrame,
    trim: false,
  })

  // Rhythmic matte-charcoal vertical seam fins along both canyon sidewalls
  const spanY = yHi - yLo - 0.28
  const midY = (yLo + yHi) * 0.5
  for (let z = 245.5; z <= 268.6; z += 2.6) {
    for (const sx of [inX0 + 0.032, inX1 - 0.032]) {
      b.block(sx, midY, z, 0.038, spanY, 0.055, 0x1d2026, steel)
    }
  }

  // Iconic diagonal warm-white backlit light channels parallel to the 9F->11F escalator slope (dy/dz = 0.5)
  const slope = 12 / 24
  const pitch = Math.atan2(12, 24)
  const cosP = Math.cos(pitch)
  const sinP = Math.sin(pitch)
  const clipZ0 = inZ0 + 0.32
  const clipZ1 = inZ1 - 0.32
  const clipY0 = yLo + 0.24
  const clipY1 = yHi - 0.26

  for (const yBase of [34.2, 35.9, 37.6, 39.3, 41.0, 42.7]) {
    const zStart = Math.max(clipZ0, 245 + (clipY0 - yBase) / slope)
    const zEnd = Math.min(clipZ1, 245 + (clipY1 - yBase) / slope)
    if (zEnd - zStart < 0.7) continue
    const zMid = (zStart + zEnd) * 0.5
    const yMid = yBase + slope * (zMid - 245)
    const diagLen = Math.hypot(zEnd - zStart, slope * (zEnd - zStart))
    for (const side of [-1, 1] as const) {
      const wx = side < 0 ? inX0 + 0.072 : inX1 - 0.072
      // Warm-white linear backlit strip recessed cleanly inside sidewall cove
      b.block(wx, yMid, zMid, 0.022, 0.11, diagLen, 0xfff1d6, glow, 0, -pitch, 0)
      // Slim brushed-aluminum top & bottom light-trough reflector lips (0.51 m clear of escalator!)
      for (const sOff of [-0.072, 0.072] as const) {
        b.block(
          wx,
          yMid + sOff * cosP,
          zMid - sOff * sinP,
          0.036,
          0.026,
          diagLen,
          0xbac0c8,
          steel,
          0,
          -pitch,
          0,
        )
      }
    }
  }

  // Horizontal warm-white perimeter reveal strips at canyon entrance (9F ceil) & exit (11F soffit)
  for (const sx of [inX0 + 0.068, inX1 - 0.068]) {
    b.block(sx, yLo + 0.09, (clipZ0 + clipZ1) * 0.5, 0.024, 0.036, clipZ1 - clipZ0, 0xffecc8, glow)
    b.block(sx, yHi - 0.17, (clipZ0 + clipZ1) * 0.5, 0.024, 0.036, clipZ1 - clipZ0, 0xffecc8, glow)
  }

  b.finish(125)
  return visibleNear(
    canyonGroup,
    (p) => p.y >= 29 && p.y <= 49 && p.x >= 70 && p.x <= 185 && p.z >= 190 && p.z <= 315,
  )
}

// ============================================================================
// 3. 11F (y = 45.0) — 梅田サウスホール / スカイロビー 公共联络厅
// ============================================================================

function build11F(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainGroup = new T.Group()
  const detailGroup = new T.Group()
  mainGroup.name = 'Hanshin 11F Umeda South Hall & Sky Lobby'
  detailGroup.name = 'Hanshin 11F Detail'
  scene.add(mainGroup, detailGroup)

  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const atlas = new OscSignAtlas({
    name: 'Hanshin 11F Sign Atlas',
    atlasWidth: 1024,
    maxAtlasHeight: 1024,
    pxPerMeter: 150,
    theme: 'hanshinDept',
  })

  const Y = HANSHIN_11F_Y // 45.0
  const ceilY = HANSHIN_CEIL_SPECS.F11.ceilY // 49.8

  // 1. Rich Walnut Linear Plank Floor matching exact floors.json 9F->11F Escalator Well (0 gap to engine Landing rails!)
  const f11Holes = HANSHIN_UPPER_WELLS.f11FloorHoles.map((h) => boxToRing(h, 0))
  main.block(0, Y + 0.024, 0, 1, 1, 1, 0xc2a890, pbr.walnut, 0, -halfPi, 0, makeUpShape(HANSHIN_11F_OUTLINE, f11Holes, 3.0))

  // 2. Stepped Linear White Acoustic Louvered Ceiling (strictly clipped inside 11F outline!)
  main.block(0, ceilY, 0, 1, 1, 1, 0xf2f0ec, pbr.matteWhiteCeiling, 0, halfPi, 0, makeDownShape(HANSHIN_11F_OUTLINE, [], 3.5))
  for (let z = 228; z <= 273; z += 3.6) {
    for (const [x0, x1] of clipAxisRuns(HANSHIN_11F_OUTLINE, [], z, 'x', 117, 156, 1.0)) {
      detail.block((x0 + x1) * 0.5, ceilY - 0.06, z, x1 - x0, 0.06, 0.16, 0xd8dce0, pbr.brushedAluminum)
    }
    if (Math.round(z) % 7 === 0) {
      for (const [x0, x1] of clipAxisRuns(HANSHIN_11F_OUTLINE, [], z + 1.4, 'x', 119, 154, 1.6)) {
        detail.block((x0 + x1) * 0.5, ceilY - 0.095, z + 1.4, x1 - x0, 0.026, 0.09, 0xfff0d4, glow)
      }
    }
  }

  // 3. Perimeter Architectural Screens (Engine Landing rails guard the 9F->11F escalator well cleanly)
  for (const w of HANSHIN_11F_WALLS) {
    const cx = (w.x0 + w.x1) * 0.5
    const cz = (w.z0 + w.z1) * 0.5
    const sx = w.x1 - w.x0
    const sz = w.z1 - w.z0
    if (w.kind === 'officeScreen') {
      // Fluted white ceramic architectural wall of 11F Office Sky Lobby (11f_sky_lobby_south_hall_saito_01.jpg)
      main.block(cx, Y + w.height * 0.5, cz, sx, w.height, sz, 0xf2f0ec, pbr.champagneLimestone)
      for (const rz of [w.z0 + 1.6, w.z1 - 1.6]) {
        detail.block(w.x1 + 0.03, Y + w.height * 0.5, rz, 0.05, w.height - 0.2, 0.28, 0x22252a, steel)
      }
      atlas.addPanel(
        '11f_office_notice',
        3.6,
        0.64,
        (ctx, pw, ph) =>
          drawOscFascia(ctx, pw, ph, {
            title: '11F オフィススカイロビー（関係者専用）',
            sub: 'OFFICE SKY LOBBY · 12F–38F SECURITY ZONE',
            bg: '#24272c',
            fg: '#f6f3ec',
            accent: '#b59a6a',
          }),
        { texts: ['11F オフィススカイロビー', 'OFFICE SKY LOBBY'] },
      )
      atlas.stamp('11f_office_notice', w.x1 + 0.06, Y + 2.7, cz, halfPi)
    } else if (w.kind === 'southHallFacade') {
      // Umeda South Hall oak-panel & black-steel auditorium doors (11f_umeda_south_hall_foyer_saito_02.jpg)
      main.block(cx, Y + w.height * 0.5, cz, sx, w.height, sz, 0xf2efe8, pbr.champagneLimestone)
      for (let x = w.x0 + 3.2; x <= w.x1 - 3.2; x += 6.2) {
        detail.block(x, Y + 2.25, w.z0 - 0.04, 3.8, 4.1, 0.06, 0xe8d8c0, pbr.warmOak)
        // Double auditorium acoustic doors with sleek matte-black vertical pulls
        detail.block(x, Y + 1.32, w.z0 - 0.085, 2.2, 2.55, 0.04, 0xf0e8da, pbr.champagneLimestone)
        for (const s of [-0.14, 0.14]) {
          detail.block(x + s, Y + 1.25, w.z0 - 0.12, 0.036, 0.72, 0.04, 0x22252a, steel)
        }
        detail.block(x + 2.15, Y + w.height * 0.5, w.z0 - 0.045, 0.36, w.height - 0.1, 0.07, 0x24272c, steel)
      }
      atlas.addPanel(
        '11f_south_hall',
        4.6,
        0.74,
        (ctx, pw, ph) =>
          drawOscFascia(ctx, pw, ph, {
            title: '梅田サウスホール',
            sub: 'UMEDA SOUTH HALL · CONVENTION & EVENTS',
            bg: '#24262a',
            fg: '#faf6ee',
            accent: '#c9a96e',
          }),
        { texts: ['梅田サウスホール', 'UMEDA SOUTH HALL'] },
      )
      atlas.stamp('11f_south_hall', 136.5, Y + 3.65, w.z0 - 0.12, pi)
    } else if (w.kind === 'northGlass') {
      main.block(cx, Y + w.height * 0.5, cz, sx, w.height, 0.06, 0xffffff, pbr.clearGlass)
      for (let x = w.x0; x <= w.x1; x += 2.6) {
        detail.block(x, Y + w.height * 0.5, cz, 0.08, w.height, 0.14, 0x24272c, steel)
      }
    } else if (w.kind === 'kiosk') {
      main.block(cx, Y + 0.78, cz, sx, w.height, sz, 0xffffff, pbr.darkCharcoalFrame)
      atlas.addPanel(
        '11f_kiosk_screen',
        2.4,
        0.82,
        (ctx, pw, ph) =>
          drawOscFascia(ctx, pw, ph, {
            title: '11F 梅田サウスホール・12F 屋上広場ご案内',
            sub: 'EAST GLASS LIFT → 12F ROOFTOP PLAZA / 9F DAISHOKUDO',
            bg: '#1c2026',
            fg: '#f7f3ea',
            accent: '#d6ae62',
          }),
        { texts: ['11F 梅田サウスホール', '12F 屋上広場'] },
      )
      atlas.stamp('11f_kiosk_screen', w.x1 + 0.05, Y + 1.15, cz, halfPi)
    }
  }

  // 5. East Panoramic Curtain Wall Mullions overlooking Midosuji & Hankyu
  const eastEdges: readonly [Point, Point][] = [
    [HANSHIN_11F_OUTLINE[1], HANSHIN_11F_OUTLINE[2]],
    [HANSHIN_11F_OUTLINE[2], HANSHIN_11F_OUTLINE[3]],
  ]
  for (const [[ex0, ez0], [ex1, ez1]] of eastEdges) {
    const len = Math.hypot(ex1 - ex0, ez1 - ez0)
    const yaw = Math.atan2(ez0 - ez1, ex1 - ex0)
    const mx = (ex0 + ex1) * 0.5
    const mz = (ez0 + ez1) * 0.5
    main.block(mx, Y + 2.35, mz, len, 4.6, 0.05, 0xffffff, pbr.clearGlass, yaw)
    const divs = Math.max(4, Math.round(len / 2.6))
    for (let i = 0; i <= divs; i++) {
      const t = i / divs
      detail.block(ex0 + (ex1 - ex0) * t, Y + 2.35, ez0 + (ez1 - ez0) * t, 0.09, 4.68, 0.16, 0x24272c, steel, yaw)
    }
  }

  // 6. Iconic Matte-Black Drum Structural Columns & East Window Benches (11f_9f_escalator_down_saito_03.jpg)
  for (const [cx, cz] of HANSHIN_11F_COLUMNS) {
    main.block(cx, Y + 2.38, cz, 1.02, 4.72, 1.02, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, fineCylGeo)
    detail.block(cx, Y + 0.06, cz, 1.08, 0.08, 1.08, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
  }
  for (const b of HANSHIN_11F_BENCHES) addLinearBench(main, pbr, b)

  // 7. Prominent Overhead Directional Sign guiding players from 9F->11F escalator to East Glass Lift -> 12F Roof!
  atlas.addPanel(
    '11f_lift_guide',
    4.6,
    0.72,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: '東側シースルーエレベーター  ↑12F 屋上広場 / ↓9F 阪神大食堂',
        sub: 'EAST GLASS LIFT · 12F OPEN-AIR ROOFTOP PLAZA / 9F DINING',
        bg: '#1b352d',
        fg: '#faf6ee',
        accent: '#e0bc72',
      }),
    { texts: ['東側シースルーエレベーター', '12F 屋上広場', '9F 阪神大食堂'] },
  )
  main.block(131.5, Y + 3.65, 243.5, 4.68, 0.78, 0.16, 0x1c2824, steel)
  for (const s of [-1, 1] as const) {
    atlas.stamp('11f_lift_guide', 131.5, Y + 3.65, 243.5 + s * 0.115, s > 0 ? 0 : pi)
  }

  atlas.flush(mainGroup, 95)
  main.finish(110)
  detail.finish(65)

  return oscFloorVisibility({
    floorY: Y,
    x0: 112,
    x1: 160,
    z0: 222,
    z1: 280,
    pad: 72,
    dy: 7.2,
    detailPad: 48,
    detailDy: 6.0,
  }).attach(mainGroup, detailGroup)
}

// ============================================================================
// 4. 12F (y = 51.0) — 露天屋上広場 (Twilight Deck, Amber Benches & Inari Shrine!)
// ============================================================================

function drawShrinePlaque(ctx: Ink, w: number, h: number) {
  // Ornate gilded gold border + deep obsidian lacquer with vertical gold kanji `繁昌稲荷大明神`
  ctx.fillStyle = '#c89b3c'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#181410'
  ctx.fillRect(w * 0.1, h * 0.06, w * 0.8, h * 0.88)
  ctx.strokeStyle = '#f0cf72'
  ctx.lineWidth = Math.max(3, Math.round(w * 0.04))
  ctx.strokeRect(w * 0.13, h * 0.08, w * 0.74, h * 0.84)
  const chars = ['繁', '昌', '稲', '荷', '大', '明', '神']
  for (let i = 0; i < chars.length; i++) {
    const cy = h * (0.17 + i * 0.11)
    label(ctx, chars[i], w * 0.5, cy, h * 0.1, '#f7dc84', 820, 'center', w * 0.68)
  }
}

function build12FRoof(scene: T.Scene, pbr: OscRetailPbrPalette, flora: ReturnType<typeof greeneryKit>) {
  // Two visibility tiers:
  //   - roofMainGroup: Deck, 2700K amber benches, circular tree rings, native winter groves,
  //     perimeter windbreak, dark-glass pavilion & Vermilion Inari Torii/Honden!
  //     Visible from wide twilight vistas (p.y >= 18 -> Granvia 19F, Hankyu 13F, LUCUA South 13F!).
  //   - roofDetailGroup: Close-up bollard canisters, signage atlas & fine shrine accents.
  const mainGroup = new T.Group()
  const detailGroup = new T.Group()
  mainGroup.name = 'Hanshin 12F Open-Air Rooftop Plaza'
  detailGroup.name = 'Hanshin 12F Rooftop Detail'
  scene.add(mainGroup, detailGroup)

  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const atlas = new OscSignAtlas({
    name: 'Hanshin 12F Rooftop Sign Atlas',
    atlasWidth: 1024,
    maxAtlasHeight: 1024,
    pxPerMeter: 180,
    theme: 'hanshinDept',
  })

  const Y = HANSHIN_12F_Y // 51.0

  // 1. Pale Warm-Beige WPC Timber-Composite Open-Air Deck (12f_rooftop_plaza_kansai_01.jpg)
  //    Strictly 100% OPEN SKY — ZERO overhead roof!
  main.block(
    0,
    Y + 0.024,
    0,
    1,
    1,
    1,
    0xf2e6cf,
    pbr.warmOak,
    0,
    -halfPi,
    0,
    makeUpShape(HANSHIN_12F_ROOF_OUTLINE, [], 2.2),
  )

  // 2. Perimeter 1.35 m Transparent Glass Windbreak Railing with Continuous 2700K Amber Base Glow!
  //    (12f_rooftop_night_tabiken_03.jpg; skip western edge against office tower x=103.5 which has lush tree groves!)
  wallRuns(HANSHIN_12F_ROOF_OUTLINE as Point[], (_mx, _mz, _yaw, _len, i) => {
    const a = HANSHIN_12F_ROOF_OUTLINE[i]
    const bPt = HANSHIN_12F_ROOF_OUTLINE[(i + 1) % HANSHIN_12F_ROOF_OUTLINE.length]
    // Edge 14 is the west office-tower wall edge (103.5, 239.5) -> (103.5, 188.5): backed by groves instead
    if (Math.abs(a[0] - 103.5) < 0.2 && Math.abs(bPt[0] - 103.5) < 0.2) return
    // Slightly inset 0.14 m from outer deck edge for crisp clean seating on the deck
    const dx = bPt[0] - a[0]
    const dz = bPt[1] - a[1]
    const L = Math.hypot(dx, dz)
    if (L < 0.5) return
    // Clockwise polygon inward normal is (-dz/L, +dx/L)
    const inX = (-dz / L) * 0.14
    const inZ = (dx / L) * 0.14
    addGlassBalustrade(
      main,
      pbr,
      a[0] + inX,
      Y,
      a[1] + inZ,
      bPt[0] + inX,
      bPt[1] + inZ,
      1.35,
      true,
      true,
    )
  })

  // 3. Two Iconic Circular Tree-Planter Ring Benches with Continuous 2700K Warm Amber Glow!
  //    (12f_rooftop_night_tabiken_02.jpg)
  const treeRng = random(12051)
  for (const rb of HANSHIN_12F_RING_BENCHES) {
    const segs = 24
    // Recessed concrete circular base cylinder
    main.block(rb.x, Y + 0.21, rb.z, rb.outerR * 1.72, 0.36, rb.outerR * 1.72, 0xddd6c9, pbr.champagneLimestone, 0, 0, 0, fineCylGeo)
    // Inner dark soil planter mound
    main.block(rb.x, Y + 0.43, rb.z, rb.innerR * 1.94, 0.12, rb.innerR * 1.94, 0x3a3026, solid, 0, 0, 0, cylGeo)
    // Soft luminous warm-amber floor-wash halo disc right around the base (y + 0.036 disjoint from deck!)
    main.block(rb.x, Y + 0.036, rb.z, 1, 1, 1, 0xe0983e, solid, 0, -halfPi, 0, makeUpRing(rb.outerR * 0.84, rb.outerR + 0.58, 40))
    // Cantilevered segmented dark-wood bench ring + continuous 2700K amber LED strip ring underneath!
    const seatMidR = (rb.innerR + rb.outerR) * 0.5
    const seatRadialW = rb.outerR - rb.innerR
    const glowR = rb.outerR * 0.88
    for (let i = 0; i < segs; i++) {
      const a = ((i + 0.5) / segs) * pi * 2
      const segArc = (2 * pi * seatMidR) / segs + 0.05
      const sx = rb.x + Math.cos(a) * seatMidR
      const sz = rb.z + Math.sin(a) * seatMidR
      main.block(sx, Y + 0.43, sz, segArc, 0.075, seatRadialW, 0x9b7e62, pbr.walnut, -a + halfPi)
      // Continuous glowing 2700K warm amber under-bench strip
      const gx = rb.x + Math.cos(a) * glowR
      const gz = rb.z + Math.sin(a) * glowR
      const glowArc = (2 * pi * glowR) / segs + 0.02
      main.block(gx, Y + 0.15, gz, glowArc, 0.052, 0.045, 0xffba56, glow, -a + halfPi)
    }
    // Native Rokko multi-trunk winter tree + champagne uplight glow + lush under-shrubs + 4 black uplight bollards!
    const yaw = treeRng() * pi * 2
    main.block(rb.x, Y + 0.44, rb.z, 0.88, 0.92, 0.88, 0xfff0d4, flora.mat, yaw, 0, 0, flora.trees[rb.treeKind])
    main.block(rb.x, Y + 0.44, rb.z, 0.88, 0.92, 0.88, 0xffdf96, flora.lightMat, yaw, 0, 0, flora.lights[rb.treeKind])
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * pi * 2 + 0.3
      const sr = rb.innerR * 0.62
      main.block(
        rb.x + Math.cos(a) * sr,
        Y + 0.46,
        rb.z + Math.sin(a) * sr,
        0.92,
        0.72,
        0.92,
        s % 2 ? 0x98b870 : 0x769a54,
        flora.mat,
        treeRng() * pi * 2,
        0,
        0,
        s % 3 === 0 ? flora.grass : flora.shrubbery,
      )
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * pi * 2 + 0.4
      const lx = rb.x + Math.cos(a) * (rb.innerR * 0.48)
      const lz = rb.z + Math.sin(a) * (rb.innerR * 0.48)
      detail.block(lx, Y + 0.64, lz, 0.14, 0.36, 0.14, 0x202226, steel, 0, 0, 0, cylGeo)
      detail.block(lx, Y + 0.83, lz, 0.1, 0.03, 0.1, 0xffcc70, glow, 0, 0, 0, cylGeo)
    }
  }

  // 4. 5 Cantilevered Linear Wood Viewing Benches with Continuous 2700K Warm Amber Floor-Wash!
  for (const b of HANSHIN_12F_LINEAR_BENCHES) {
    addLinearBench(main, pbr, b)
  }

  // 5. 8 Native Rokko / Yodogawa Winter Grove Planters with Warm Tree Uplights (greeneryKit)
  for (const pl of HANSHIN_12F_PLANTERS) {
    const rng = random(pl.seed)
    // Concrete planter curb with continuous 2700K warm amber toe-kick light strip!
    main.block(pl.x, Y + 0.24, pl.z, pl.w, 0.42, pl.d, 0xd9d2c5, pbr.champagneLimestone, pl.yaw)
    main.block(pl.x, Y + 0.46, pl.z, pl.w - 0.18, 0.06, pl.d - 0.18, 0x3a3026, solid, pl.yaw)
    // Continuous warm amber toe-kick glow along long planter edge
    const longX = pl.w >= pl.d
    const [gx, gz] = localPoint(pl.x, pl.z, pl.yaw, longX ? 0 : pl.w * 0.5 + 0.025, longX ? pl.d * 0.5 + 0.025 : 0)
    main.block(
      gx,
      Y + 0.1,
      gz,
      longX ? pl.w - 0.14 : 0.032,
      0.044,
      longX ? 0.032 : pl.d - 0.14,
      0xffb856,
      glow,
      pl.yaw,
    )
    // Native Rokko winter trees & shrubs inside each planter
    const span = longX ? pl.w : pl.d
    for (let i = 0; i < pl.treeCount; i++) {
      const t = (i + 0.5) / pl.treeCount - 0.5
      const u = longX ? t * (span - 1.8) : 0
      const v = longX ? 0 : t * (span - 1.8)
      const [tx, tz] = localPoint(pl.x, pl.z, pl.yaw, u, v)
      const kind = (pl.seed + i) % 4
      const scale = 0.68 + rng() * 0.26
      const yaw = rng() * pi * 2
      main.block(tx, Y + 0.46, tz, scale * 0.86, scale, scale * 0.86, 0xfef1d6, flora.mat, yaw, 0, 0, flora.trees[kind])
      main.block(tx, Y + 0.46, tz, scale * 0.86, scale, scale * 0.86, 0xffe29c, flora.lightMat, yaw, 0, 0, flora.lights[kind])
      // Warm tree uplight spot canister at tree base
      detail.block(tx + 0.32, Y + 0.56, tz, 0.13, 0.22, 0.13, 0x202226, steel, 0, 0, 0, cylGeo)
      detail.block(tx + 0.32, Y + 0.68, tz, 0.09, 0.028, 0.09, 0xffcc70, glow, 0, 0, 0, cylGeo)
    }
    const shrubCount = Math.max(4, Math.round(span / 1.4))
    for (let j = 0; j < shrubCount; j++) {
      const u = (rng() - 0.5) * (pl.w - 0.6)
      const v = (rng() - 0.5) * (pl.d - 0.6)
      const [sx, sz] = localPoint(pl.x, pl.z, pl.yaw, u, v)
      const sc = 0.62 + rng() * 0.38
      main.block(
        sx,
        Y + 0.47,
        sz,
        sc * 1.1,
        sc * 0.85,
        sc * 1.1,
        j % 2 ? 0x99ba72 : 0x7ca25a,
        flora.mat,
        rng() * pi * 2,
        0,
        0,
        j % 3 === 0 ? flora.grass : flora.shrubbery,
      )
    }
  }

  // 6. Dark-Glass Elevator Pavilion Annex & 12F Restroom Enclosure (12f_rooftop_plaza_kansai_01.jpg!)
  //    Strictly clears HANSHIN_EAST_LIFT.clearBox [130.0..138.0] x [230.6..236.4]!
  const pav = HANSHIN_12F_PAVILION
  const pavH = pav.height
  for (const box of [pav.restroomBlock, pav.eastShroud, pav.northWing]) {
    const cx = (box.x0 + box.x1) * 0.5
    const cz = (box.z0 + box.z1) * 0.5
    const sx = box.x1 - box.x0
    const sz = box.z1 - box.z0
    // Smoked charcoal interior core + outer architectural mullions & crisp dark flat roof cornice
    main.block(cx, Y + 0.04 + pavH * 0.5, cz, sx - 0.12, pavH - 0.16, sz - 0.12, 0x262a30, pbr.darkCharcoalFrame)
    main.block(cx, Y + pavH + 0.06, cz, sx + 0.24, 0.22, sz + 0.24, 0x1e2126, steel)
    // Glossy smoked curtain glass skins slightly proud on west & south faces
    main.block(box.x0 - 0.02, Y + pavH * 0.5, cz, 0.04, pavH - 0.3, sz - 0.16, 0x3b4852, pbr.clearGlass)
    // Vertical dark aluminum curtain mullions on west face
    const nMull = Math.max(2, Math.round(sz / 1.4))
    for (let i = 0; i <= nMull; i++) {
      const mz = box.z0 + (i / nMull) * sz
      detail.block(box.x0 - 0.035, Y + pavH * 0.5, mz, 0.07, pavH - 0.12, 0.07, 0x1e2126, steel)
    }
    // Warm recessed architectural soffit wash under roof overhang on west face
    detail.block(box.x0 - 0.14, Y + pavH - 0.06, cz, 0.08, 0.03, sz - 0.4, 0xffe4b0, glow)
  }
  // Illuminated 12F Rooftop Directory & Restroom Sign on South Pavilion West Face
  atlas.addPanel(
    '12f_pavilion_sign',
    3.4,
    0.72,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: '12F 屋上広場 · RESTROOM',
        sub: 'OPEN 10:00–20:00 · EAST GLASS LIFT C/D',
        bg: '#1c2026',
        fg: '#f7f3ea',
        accent: '#d8b46e',
      }),
    { texts: ['12F 屋上広場', 'RESTROOM', 'OPEN 10:00–20:00'] },
  )
  const rbc = (pav.restroomBlock.z0 + pav.restroomBlock.z1) * 0.5
  atlas.stamp('12f_pavilion_sign', pav.restroomBlock.x0 - 0.09, Y + 2.95, rbc, -halfPi)

  // 7. 繁昌稲荷大明神 (HANJO INARI ROOFTOP SHRINE) — Vermilion Myojin Torii, Granite Podium, Tamagaki & Honden!
  //    (12f_rooftop_shrine_tabiken_a.jpg — unmistakable twilight rooftop beacon!)
  buildInariShrine(main, detail, atlas, pbr, Y)

  atlas.flush(detailGroup, 110)
  main.finish(280)
  detail.finish(95)

  // Wide extended sightline for open-air 12F Rooftop Plaza so Granvia 19F (y=76) & Hankyu 13F (y=56)
  // can admire the glowing 2700K amber benches, circular tree plazas, winter trees & vermilion Inari Torii!
  const updateMain = visibleNear(
    mainGroup,
    (p) => p.y >= 18 && p.x >= -120 && p.x <= 390 && p.z >= -40 && p.z <= 480,
  )
  const updateDetail = visibleNear(
    detailGroup,
    (p) => Math.abs(p.y - Y) < 16 && p.x >= 50 && p.x <= 220 && p.z >= 140 && p.z <= 380,
  )
  return (p: Pos) => {
    updateMain(p)
    updateDetail(p)
  }
}

function buildInariShrine(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  Y: number,
) {
  const sh = HANSHIN_12F_SHRINE
  const cx = sh.cx
  const tz = sh.toriiZ
  const halfSpan = sh.toriiSpan * 0.5
  const vermilion = 0xc8221c
  const vermilionDark = 0xa21b17
  const lacquerBlack = 0x1b1d20
  const goldTrim = 0xe4bf5c

  // ---- A. Vermilion Myojin Torii Gate (facing North -Z, open walkable archway!) ----
  for (const s of [-1, 1] as const) {
    const px = cx + s * halfSpan
    // Black lacquered base sleeve (nemaki)
    main.block(px, Y + 0.44, tz, 0.34, 0.84, 0.34, lacquerBlack, steel, 0, 0, 0, cylGeo)
    // Main vermilion round pillar shaft
    main.block(px, Y + 2.38, tz, 0.28, 3.12, 0.28, vermilion, solid, 0, 0, 0, cylGeo)
    // Black neck collar (daiwa) at pillar top
    main.block(px, Y + 3.86, tz, 0.34, 0.12, 0.34, lacquerBlack, steel, 0, 0, 0, cylGeo)
  }
  // Lower horizontal tie-beam (nuki) with protruding ends + wedges
  main.block(cx, Y + 3.18, tz, sh.toriiSpan + 1.25, 0.2, 0.16, vermilion, solid)
  // Vertical central strut (gakuzuka) between nuki & kasagi
  main.block(cx, Y + 3.55, tz, 0.24, 0.56, 0.18, vermilionDark, solid)
  // Upper vermilion lintel (shimaki) + sweeping matte-black curved cap beam (kasagi)
  main.block(cx, Y + 3.92, tz, sh.toriiSpan + 1.75, 0.18, 0.32, vermilion, solid)
  main.block(cx, Y + 4.1, tz, sh.toriiSpan + 2.1, 0.18, 0.4, lacquerBlack, steel)
  // Upturned winged tips of Myojin kasagi
  for (const s of [-1, 1] as const) {
    main.block(cx + s * (halfSpan + 1.12), Y + 4.19, tz, 0.54, 0.16, 0.4, lacquerBlack, steel, 0, 0, s * 0.26)
  }
  // Ornate Gilded Shinto Plaque (`繁昌稲荷大明神`) mounted at center of Torii!
  atlas.addPanel('12f_shrine_plaque', 0.62, 1.02, drawShrinePlaque, {
    texts: ['繁昌稲荷大明神'],
  })
  main.block(cx, Y + 3.56, tz - 0.11, 0.66, 1.06, 0.06, goldTrim, pbr.brushedBronze)
  atlas.stamp('12f_shrine_plaque', cx, Y + 3.56, tz - 0.175, pi)
  // Warm accent uplights washing both Torii pillars at twilight!
  for (const s of [-1, 1] as const) {
    detail.block(cx + s * halfSpan, Y + 0.06, tz - 0.28, 0.16, 0.06, 0.16, 0xffc870, glow, 0, 0, 0, cylGeo)
  }

  // ---- B. Honed Granite Stepped Sanctuary Podium & Sacred Gravel Court ----
  const sb = sh.sanctuaryBox
  const sw = sb.x1 - sb.x0
  const sd = sb.z1 - sb.z0
  const sz = (sb.z0 + sb.z1) * 0.5
  const podH = 0.62
  // Main granite raised podium
  main.block(cx, Y + 0.03 + podH * 0.5, sz + 0.55, sw - 0.12, podH, sd - 1.1, 0xcac6be, pbr.travertine)
  // Sacred pale white-grey gravel courtyard on podium deck
  main.block(cx, Y + podH + 0.04, sz + 0.55, sw - 0.46, 0.04, sd - 1.46, 0xe4e0d8, pbr.champagneLimestone)
  // 3 Granite approach steps on the north side (z = 299.4 .. 300.6)
  for (let st = 0; st < 3; st++) {
    const stepH = (st + 1) * (podH / 3)
    const stepZ = sb.z0 + 0.2 + st * 0.36
    main.block(cx, Y + 0.03 + stepH * 0.5, stepZ, 3.2, stepH, 0.38, 0xd4d0c8, pbr.travertine)
  }
  // Subtle warm amber step-wash strip along bottom granite step riser
  main.block(cx, Y + 0.07, sb.z0 - 0.02, 3.1, 0.04, 0.03, 0xffbe64, glow)

  // ---- C. Vermilion Tamagaki Sacred Fence (玉垣) Enclosing Left, Right & Back of Podium ----
  const fY = Y + podH + 0.05
  const fH = 0.92
  // Left & Right tamagaki runs
  for (const s of [-1, 1] as const) {
    const fx = cx + s * (sw * 0.5 - 0.24)
    const runLen = sd - 1.35
    const runZ = sz + 0.55
    for (let z = sb.z0 + 1.2; z <= sb.z1 - 0.15; z += 1.45) {
      main.block(fx, fY + fH * 0.5, z, 0.11, fH, 0.11, vermilion, solid)
      detail.block(fx, fY + fH + 0.03, z, 0.13, 0.06, 0.13, lacquerBlack, steel)
    }
    main.block(fx, fY + 0.26, runZ, 0.06, 0.09, runLen, vermilion, solid)
    main.block(fx, fY + 0.72, runZ, 0.06, 0.1, runLen, vermilion, solid)
  }
  // Rear tamagaki run
  const backZ = sb.z1 - 0.22
  for (let x = sb.x0 + 0.24; x <= sb.x1 - 0.2; x += 1.45) {
    main.block(x, fY + fH * 0.5, backZ, 0.11, fH, 0.11, vermilion, solid)
    detail.block(x, fY + fH + 0.03, backZ, 0.13, 0.06, 0.13, lacquerBlack, steel)
  }
  main.block(cx, fY + 0.26, backZ, sw - 0.44, 0.09, 0.06, vermilion, solid)
  main.block(cx, fY + 0.72, backZ, sw - 0.44, 0.1, 0.06, vermilion, solid)

  // ---- D. Twin Vermilion High Shrine Lanterns (高灯籠) with Glowing Amber Paper Cores ----
  for (const s of [-1, 1] as const) {
    const lx = cx + s * 2.15
    const lz = sb.z0 + 2.35
    main.block(lx, fY + 1.05, lz, 0.15, 2.1, 0.15, vermilion, solid)
    // Glowing warm paper lantern firebox
    main.block(lx, fY + 2.28, lz, 0.44, 0.52, 0.44, 0xffd27a, glow)
    detail.block(lx, fY + 2.02, lz, 0.54, 0.06, 0.54, vermilionDark, solid)
    // Dark peaked lantern roof cap
    main.block(lx, fY + 2.68, lz, 0.74, 0.34, 0.74, 0x2e3532, steel, pi / 4, 0, 0, coneGeo)
  }

  // ---- E. Timber Offering Box (賽銭箱) & Miniature Honden Shrine Pavilion (社殿) ----
  const hz = sh.hondenZ
  // Offering box (saisenbako) on podium steps front
  main.block(cx, fY + 0.42, hz - 2.3, 1.35, 0.82, 0.62, 0xc9a06c, pbr.warmOak)
  detail.block(cx, fY + 0.84, hz - 2.3, 1.38, 0.05, 0.64, 0x5c3e26, pbr.walnut)
  // Stone sub-pedestal beneath Honden
  main.block(cx, fY + 0.42, hz, 3.3, 0.82, 2.7, 0xbbb7af, pbr.travertine)
  // Warm hinoki timber Honden sanctuary hall
  const hBase = fY + 0.84
  main.block(cx, hBase + 0.92, hz, 2.65, 1.84, 2.05, 0xcfa46e, pbr.warmOak)
  // Sanctuary gilded front doors & warm golden inner shrine radiance
  main.block(cx, hBase + 0.88, hz - 1.05, 1.15, 1.45, 0.06, 0x7c5432, pbr.walnut)
  detail.block(cx, hBase + 0.94, hz - 1.09, 0.92, 1.18, 0.03, 0xffe2a0, glow)
  // Gold ornamental ridge fascia & red corner pillars
  for (const s of [-1, 1] as const) {
    main.block(cx + s * 1.24, hBase + 0.92, hz - 0.98, 0.14, 1.86, 0.14, vermilion, solid)
  }
  // Sweeping overhanging dark-copper Nagare-zukuri sanctuary roof
  main.block(cx, hBase + 2.05, hz - 0.15, 3.6, 0.24, 3.15, 0x353b38, steel)
  main.block(cx, hBase + 2.42, hz - 0.1, 3.35, 0.56, 2.35, 0x2c3230, steel)
  // Golden main roof ridge beam & decorative katsuogi finials
  main.block(cx, hBase + 2.78, hz - 0.1, 3.55, 0.18, 0.22, goldTrim, pbr.brushedBronze)
  for (const ox of [-0.95, 0, 0.95]) {
    detail.block(cx + ox, hBase + 2.94, hz - 0.1, 0.22, 0.16, 0.44, goldTrim, pbr.brushedBronze)
  }
  // Warm twilight sanctuary soffit uplight illuminating the gilded Honden front
  detail.block(cx, hBase + 1.86, hz - 1.35, 2.4, 0.05, 0.08, 0xffd584, glow)
}

// ============================================================================
// Public Entry Point
// ============================================================================

export function hanshinUpperArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const flora = greeneryKit(scene)
  const tick8F = build8F(scene, pbr)
  const tick9F = build9F(scene, pbr, flora)
  const tickCanyon = build9fTo11fCanyon(scene, pbr)
  const tick11F = build11F(scene, pbr)
  const tick12F = build12FRoof(scene, pbr, flora)

  return (p: Pos) => {
    tick8F(p)
    tick9F(p)
    tickCanyon(p)
    tick11F(p)
    tick12F(p)
  }
}
