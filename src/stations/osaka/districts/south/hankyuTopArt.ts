import * as T from 'three'
import { Batch, contact, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { umedaHangingSign, type Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import {
  HANKYU_13F_INDOOR_OUTLINE_UV,
  HANKYU_13F_ROOFTOP_DECK_UV,
  HANKYU_ATRIUM_VOID_BOX_UV,
  HANKYU_ATRIUM_VOID_UV,
  HANKYU_CEIL_SPECS,
  HANKYU_JR_WINDOW_BAY,
  hankyuDepartingWells,
  hankyuSite,
  hankyuUpperOutlineUV,
  inAnyLocalBox,
  inHankyuAtriumVoidUV,
  inHankyuUpperOutlineUV,
  localBoxRingUV,
  type LocalBox,
} from './hankyuMidCore.ts'
import {
  HANKYU_11F_Y,
  HANKYU_12F_SE_CLOSED_BOX_U,
  HANKYU_12F_Y,
  HANKYU_13F_Y,
  hankyu11fBooths,
  hankyu12fVenues,
  hankyu13fVenues,
  hankyuTopBenches,
  hankyuTopTables,
  inHankyu12fSeClosedUV,
  type Hankyu11fBoothSpec,
  type Hankyu12fVenueSpec,
  type Hankyu13fVenueSpec,
  type HankyuFace,
  type HankyuTopBenchSpec,
  type HankyuTopTableSpec,
} from './hankyuTopLayout.ts'

// ============================================================================
// Hankyu Department Store Umeda Main Store — 11F, 12F Shukusai Dining &
// 13F Dining Gallery + Winter-Closed Open-Air Visual Rooftop Plaza (屋上広場)
// 2026-12-15 18:18 JST Verified Benchmark
//
// Guardrails:
//   - ZERO new custom shaders: reuses oscRetailPbr(), OscSignAtlas, solid,
//     steel, glow, warm, and greeneryKit(scene).
//   - Strictly FrontSide-only meshes & materials (zero two-sided warnings).
//   - Exact frameless glass & champagne-brass atrium balustrades matching 10F
//     (thickness <= 0.10 m centered on HANKYU_ATRIUM_VOID_BOX_UV).
//   - 11F & 12F balconies + 13F indoor/rooftop stay visible whenever p.y >= 26
//     so 9F Festival Plaza & 10F Umeda SOUQ visitors see live upper balconies!
//   - Every floor-level mesh (localY < 2.25) strictly inset >= 0.05 m inside
//     its collision box; perimeter & 13F courtyard glass walls strictly OUTSIDE
//     walkable slabs -> ZERO npm run grid hits!
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

// Shared low-poly procedural geometries (never disposed per reset — module constants)
const drumGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const octGeo = new T.CylinderGeometry(0.5, 0.5, 1, 8)
const coneGeo = new T.ConeGeometry(0.5, 1, 4)
const cypressGeo = new T.ConeGeometry(0.5, 1, 8)

// Dynamically constructed ShapeGeometries tracked & cleanly disposed on resetArt()
const ownedGeos: T.BufferGeometry[] = []

function trackGeo<G extends T.BufferGeometry>(g: G): G {
  ownedGeos.push(g)
  return g
}

onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
})

/** Upward-facing world-meter tiled ShapeGeometry in (u, v) frame (FrontSide, rotateX = -pi/2). */
function makeUpShapeUV(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, -v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, -v))))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

/** Downward-facing ceiling ShapeGeometry in (u, v) frame (FrontSide, rotateX = +pi/2). */
function makeDownShapeUV(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.5,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, v))))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

// Palette calibrated from Hankyu 11F/12F/13F & Rooftop reference photography
const satinSteel = 0xc6bfb2
const champagneGold = 0xc9ae7d
const darkBronze = 0x3b2c22
const creamPlaster = 0xe8dfd0
const sandstoneWarm = 0xe2cab0
const kimonoCedar = 0xb98552
const slateDark = 0x383c42
const marbleWarm = 0xede6da
const vermilion = 0xc8221c
const vermilionDark = 0xa01b16
const lacquerBlack = 0x1a1c20

// ============================================================================
// Shared Architectural Helpers (Balustrades, Perimeter Walls, Well Liners)
// ============================================================================

/**
 * Exact 10F-matching frameless glass & champagne-brass atrium balustrade
 * centered cleanly on HANKYU_ATRIUM_VOID_BOX_UV (thickness <= 0.10 m -> 0 grid hits!)
 * plus slim warm-marble backing wall strictly on VOID side (v = 85.94) behind
 * the south sandstone fireplace tower.
 */
function buildAtriumBalustradesAndBackWall(
  b: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  localCeilY: number,
) {
  const { u0, u1, v0, v1 } = HANKYU_ATRIUM_VOID_BOX_UV // u:[-39,-11], v:[38,86]

  const addRailSegment = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax
    const dz = bz - az
    const len = Math.hypot(dx, dz)
    if (len < 0.2) return
    const cx = (ax + bx) / 2
    const cz = (az + bz) / 2
    const rot = Math.atan2(-dz, dx)

    // Base metal shoe (y = 0.005..0.085, depth 0.096 m)
    b.block(cx, 0.045, cz, len, 0.08, 0.096, satinSteel, steel, rot)
    // Frameless tempered glass panel (y = 0.085..1.095, depth 0.036 m, FrontSide clearGlass)
    b.block(cx, 0.59, cz, len - 0.04, 1.01, 0.036, 0xd8eaee, pbr.clearGlass, rot)
    // Slim brushed champagne-stainless top handrail (y = 1.095..1.155, depth 0.094 m)
    b.block(cx, 1.125, cz, len + 0.02, 0.06, 0.094, champagneGold, steel, rot)

    // Glass-clamp spigots every 1.85 m (strictly <= 0.086 m thick)
    const count = Math.max(2, Math.round(len / 1.85))
    for (let i = 0; i <= count; i++) {
      const t = i / count
      const px = ax + dx * t
      const pz = az + dz * t
      detail.block(px, 0.59, pz, 0.044, 1.0, 0.078, satinSteel, steel, rot)
    }
  }

  // All 4 sides of atrium void (North full continuous; South flanks fireplace tower)
  addRailSegment(u0, v0, u1, v0)
  addRailSegment(u0, v0, u0, v1)
  addRailSegment(u1, v0, u1, v1)
  addRailSegment(u0, v1, -29.05, v1)
  addRailSegment(-13.35, v1, u1, v1)

  // Slim warm-marble backing wall behind south fireplace tower (u ∈ [-29.05, -13.35], v = 85.94, VOID side!)
  const backH = localCeilY - 0.04
  b.block(-21.2, backH * 0.5 + 0.02, 85.94, 15.7, backH, 0.1, marbleWarm, pbr.champagneLimestone)
  b.block(-21.2, 0.09, 85.94, 15.72, 0.16, 0.105, champagneGold, steel)
  detail.block(-21.2, backH - 0.08, 85.96, 15.5, 0.04, 0.04, warm, glow)
}

/**
 * Non-overlapping escalator ceiling-well plenum liners strictly OUTSIDE each cut box,
 * sealing seamlessly from localCeilY up to nextFloorLocalY - 0.02.
 */
function buildWellPlenumLiners(
  b: Batch,
  pbr: OscRetailPbrPalette,
  cutBoxes: readonly LocalBox[],
  localCeilY: number,
  topLocalY: number,
  tint: number,
) {
  const h = topLocalY - localCeilY
  if (h <= 0.05) return
  const yMid = localCeilY + h * 0.5
  const t = 0.08
  for (const box of cutBoxes) {
    const spanU = box.u1 - box.u0
    const spanV = box.v1 - box.v0
    const cu = (box.u0 + box.u1) * 0.5
    const cv = (box.v0 + box.v1) * 0.5
    // West & East liners span strictly [v0, v1]
    b.block(box.u0 - t * 0.5, yMid, cv, t, h, spanV, tint, pbr.champagneLimestone)
    b.block(box.u1 + t * 0.5, yMid, cv, t, h, spanV, tint, pbr.champagneLimestone)
    // North & South liners span [u0 - t, u1 + t] -> zero overlapping corners!
    b.block(cu, yMid, box.v0 - t * 0.5, spanU + t * 2, h, t, tint, pbr.champagneLimestone)
    b.block(cu, yMid, box.v1 + t * 0.5, spanU + t * 2, h, t, tint, pbr.champagneLimestone)
    // Slim dark-bronze ceiling trim frame flush below cut edge
    b.block(box.u0 - 0.05, localCeilY + 0.02, cv, 0.1, 0.06, spanV + 0.2, darkBronze, steel)
    b.block(box.u1 + 0.05, localCeilY + 0.02, cv, 0.1, 0.06, spanV + 0.2, darkBronze, steel)
    b.block(cu, localCeilY + 0.02, box.v0 - 0.05, spanU, 0.06, 0.1, darkBronze, steel)
    b.block(cu, localCeilY + 0.02, box.v1 + 0.05, spanU, 0.06, 0.1, darkBronze, steel)
  }
}

/**
 * Outer perimeter walls strictly OUTSIDE hankyuUpperOutlineUV (inward = +0.20, depth = 0.24)
 * with tall steel-mullioned West JR Window Bay along edge 1 (V1 [-61.5, 62] -> V2 [-44.5, 115]).
 */
function buildUpperPerimeterWalls(
  b: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  atlas: OscSignAtlas,
  skyPanelId: string,
  localCeilY: number,
  wallTint: number,
  wallMat: T.Material,
  baseTint: number,
  baseMat: T.Material,
  is11f: boolean,
) {
  wallRuns(hankyuUpperOutlineUV as Point[], (cx, cz, yaw, len, edgeIdx) => {
    const place = (
      along: number,
      yMid: number,
      inward: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      mat: T.Material,
      target = b,
    ) => {
      const [u, v] = localPoint(cx, cz, yaw, along, inward)
      target.block(u, yMid, v, W, H, D, ink, mat, yaw)
    }

    // Edge 1: West JR-Side Window Bay looking out toward Osaka Station twilight skyline
    if (edgeIdx === 1) {
      const tStart = Math.hypot(HANKYU_JR_WINDOW_BAY.fromUV[0] - -61.5, HANKYU_JR_WINDOW_BAY.fromUV[1] - 62.0)
      const tEnd = tStart + HANKYU_JR_WINDOW_BAY.width
      const half = len * 0.5
      const winStart = tStart - half
      const winEnd = tEnd - half
      const nLen = winStart - -half
      if (nLen > 0.2) {
        place(-half + nLen * 0.5, localCeilY * 0.5, 0.2, nLen, localCeilY, 0.24, wallTint, wallMat)
      }
      const sLen = half - winEnd
      if (sLen > 0.2) {
        place(winEnd + sLen * 0.5, localCeilY * 0.5, 0.2, sLen, localCeilY, 0.24, wallTint, wallMat)
      }
      const wMid = (winStart + winEnd) * 0.5
      const wSpan = winEnd - winStart
      const glassH = localCeilY - 0.88
      const glassMidY = 0.46 + glassH * 0.5
      place(wMid, 0.23, 0.2, wSpan, 0.46, 0.24, marbleWarm, pbr.champagneLimestone)
      place(wMid, localCeilY - 0.21, 0.2, wSpan, 0.42, 0.24, wallTint, wallMat)
      place(wMid, glassMidY, 0.2, wSpan, glassH, 0.045, 0xb8d4e0, pbr.clearGlass)
      // Twilight skyline backdrop placed cleanly behind glass (inward = +0.44, facing inward yaw + pi)
      const [bx, bz] = localPoint(cx, cz, yaw, wMid, 0.44)
      atlas.stamp(skyPanelId, bx, glassMidY, bz, yaw + pi, { w: wSpan, h: glassH })
      const mullions = Math.ceil(wSpan / 2.4)
      place(winStart + 0.05, glassMidY, 0.16, 0.09, glassH, 0.14, 0xf2eee6, steel, detail)
      place(winEnd - 0.05, glassMidY, 0.16, 0.09, glassH, 0.14, 0xf2eee6, steel, detail)
      for (let k = 1; k < mullions; k++) {
        const a = winStart + (wSpan * k) / mullions
        place(a, glassMidY, 0.16, 0.08, glassH, 0.14, 0xf2eee6, steel, detail)
      }
      return
    }

    // Trim reflex corner V12 (edge 12 south end) by 0.08 m so it stays strictly outside the polygon
    const trimAlong = edgeIdx === 12 ? 0.04 : 0
    const effLen = edgeIdx === 12 ? len - 0.08 : len
    const isKimonoSe = is11f && cx > 10 && cz > 94
    const segTint = isKimonoSe ? 0xebe0ce : wallTint
    const segMat = isKimonoSe ? pbr.travertine : wallMat
    const segBaseTint = isKimonoSe ? kimonoCedar : baseTint
    const segBaseMat = isKimonoSe ? pbr.warmOak : baseMat

    place(trimAlong, 0.09, 0.2, effLen, 0.18, 0.24, segBaseTint, segBaseMat)
    place(trimAlong, localCeilY * 0.5 + 0.02, 0.21, effLen, localCeilY - 0.34, 0.24, segTint, segMat)
    place(trimAlong, localCeilY - 0.08, 0.2, effLen, 0.18, 0.24, 0xf2ecdf, pbr.matteWhiteCeiling)
    // Indirect warm top wall-wash cove along inner top edge (strictly above head height)
    place(trimAlong, localCeilY - 0.2, 0.05, Math.max(0.5, effLen - 0.5), 0.04, 0.04, warm, glow, detail)
  })
}

/** Shared canvas painter for Osaka evening skyline seen through West JR Window Bay. */
function drawJrNightSkyline(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#0c1628')
  grad.addColorStop(0.55, '#192a44')
  grad.addColorStop(1, '#2c3d52')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  const rng = random(20261215)
  for (let i = 0; i < 20; i++) {
    const bx = (i / 20) * w
    const bw = w / 22
    const bh = h * (0.28 + rng() * 0.46)
    c.fillStyle = i % 2 === 0 ? '#101c30' : '#16253c'
    c.fillRect(bx, h - bh, bw, bh)
    for (let wy = h - bh + 8; wy < h - 10; wy += 12) {
      for (let wx = bx + 4; wx < bx + bw - 6; wx += 9) {
        if (rng() < 0.5) {
          c.fillStyle = rng() < 0.72 ? 'rgba(255, 224, 158, 0.82)' : 'rgba(190, 220, 255, 0.65)'
          c.fillRect(wx, wy, 5, 5)
        }
      }
    }
  }
}

/** Converts HankyuFace to local rotation & front/depth dimensions. */
function faceMetrics(w: number, d: number, face: HankyuFace) {
  const faceIsNS = face === 'N' || face === 'S'
  const faceRot = face === 'S' ? 0 : face === 'N' ? pi : face === 'E' ? halfPi : -halfPi
  return {
    frontSpan: faceIsNS ? w : d,
    depthSpan: faceIsNS ? d : w,
    faceRot,
  }
}

/** Renders a booth-local helper pair for placing inset architectural parts & atlas fascias. */
function makeLocalPlacer(
  b: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  u: number,
  v: number,
  angle: number,
  faceRot: number,
) {
  const rot = angle + faceRot
  const fPut = (
    along: number,
    yMid: number,
    outward: number,
    W: number,
    HH: number,
    D: number,
    ink: number,
    mat: T.Material = solid,
    target = b,
    geo?: T.BufferGeometry,
    rz = 0,
  ) => {
    const [lu, lv] = localPoint(0, 0, faceRot, along, outward)
    const [x, z] = localPoint(u, v, angle, lu, lv)
    target.block(x, yMid, z, W, HH, D, ink, mat, rot, 0, rz, geo)
  }
  const fStamp = (panelId: string, along: number, yMid: number, outward: number, w?: number, h?: number) => {
    const [lu, lv] = localPoint(0, 0, faceRot, along, outward)
    const [x, z] = localPoint(u, v, angle, lu, lv)
    atlas.stamp(panelId, x, yMid, z, rot, w !== undefined && h !== undefined ? { w, h } : undefined)
  }
  return { fPut, fStamp }
}

// ============================================================================
// Shared Seating & Dining Tables Builders (Strictly Inset Inside Collision!)
// ============================================================================

function buildTopBench(b: Batch, detail: Batch, pbr: OscRetailPbrPalette, spec: HankyuTopBenchSpec) {
  const w = Math.max(0.6, spec.length - 0.1)
  const d = Math.max(0.4, spec.depth - 0.1)
  const woodMat =
    spec.style === 'kimonoCedar' || spec.style === 'diningOak'
      ? pbr.warmOak
      : spec.style === 'galleryStone'
        ? pbr.walnut
        : pbr.warmOak
  const baseMat = spec.style === 'galleryStone' ? pbr.champagneLimestone : pbr.darkCharcoalFrame
  const seatTint =
    spec.style === 'kidsMaple'
      ? 0xf0dfc4
      : spec.style === 'kimonoCedar'
        ? 0xd6a674
        : spec.style === 'diningOak'
          ? 0xd4ad82
          : 0x9b7e62
  // Recessed plinth base
  b.block(spec.u, 0.17, spec.v, w - 0.24, 0.34, d * 0.68, 0xe2dbd0, baseMat, spec.yaw)
  // Warm slatted timber seat slab (top at localY = 0.45)
  b.block(spec.u, 0.4, spec.v, w, 0.1, d, seatTint, woodMat, spec.yaw)
  // Subtle warm under-seat glow strip
  const [gu, gv] = localPoint(spec.u, spec.v, spec.yaw, 0, d * 0.38)
  detail.block(gu, 0.22, gv, w - 0.4, 0.03, 0.03, 0xffd28a, glow, spec.yaw)
  contact(b, spec.u, 0.008, spec.v, spec.length + 0.18, spec.depth + 0.18)
}

function buildTopTable(b: Batch, detail: Batch, pbr: OscRetailPbrPalette, tbl: HankyuTopTableSpec) {
  const w = Math.max(0.5, tbl.w - 0.12)
  const d = Math.max(0.5, tbl.d - 0.12)
  if (tbl.kind === 'oysterBanquette') {
    // 12F 8TH SEA OYSTER cognac-leather banquette + brushed-oak bistro tabletop (oyster_atrium_01.jpg!)
    b.block(tbl.u, 0.38, tbl.v, 0.14, 0.72, 0.14, 0x262628, steel, tbl.yaw)
    b.block(tbl.u, 0.04, tbl.v, 0.56, 0.06, 0.56, 0x262628, steel, tbl.yaw)
    // Pale grey-taupe laminated oak tabletop
    b.block(tbl.u, 0.76, tbl.v, w, 0.055, d, 0xd8d2c6, pbr.champagneLimestone, tbl.yaw)
    // Signature red folded table napkins & menu stands (from oyster_atrium_01.jpg!)
    detail.block(tbl.u - 0.12, 0.8, tbl.v - 0.34, 0.22, 0.025, 0.26, 0xc82b24, solid, tbl.yaw)
    detail.block(tbl.u - 0.12, 0.8, tbl.v + 0.34, 0.22, 0.025, 0.26, 0xc82b24, solid, tbl.yaw)
    detail.block(tbl.u + 0.24, 0.88, tbl.v, 0.14, 0.16, 0.2, 0x3b2c22, pbr.walnut, tbl.yaw)
  } else {
    // Cafe Locanda / 13F Courtyard Bistro round/rectangular cafe table
    b.block(tbl.u, 0.38, tbl.v, 0.12, 0.72, 0.12, 0x2a2725, steel, tbl.yaw, 0, 0, drumGeo)
    b.block(tbl.u, 0.035, tbl.v, 0.5, 0.05, 0.5, 0x2a2725, steel, tbl.yaw, 0, 0, drumGeo)
    b.block(tbl.u, 0.76, tbl.v, w, 0.055, d, 0xf2ebe0, pbr.champagneLimestone, tbl.yaw)
    // Warm brass table candle lantern
    detail.block(tbl.u, 0.86, tbl.v, 0.12, 0.15, 0.12, 0xffe4a8, glow, tbl.yaw, 0, 0, drumGeo)
  }
  contact(b, tbl.u, 0.008, tbl.v, tbl.w + 0.2, tbl.d + 0.2)
}

// ============================================================================
// 1. 11F (y = 45, ceilY = 49.80) — Baby & Kids Fashion + SE Kimono & Yuinou
// ============================================================================

function build11fBooth(
  b: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  booth: Hankyu11fBoothSpec,
) {
  // Strictly inset >= 0.06 m on every side -> 0 grid/route hits!
  const insetW = Math.max(0.5, booth.w - 0.12)
  const insetD = Math.max(0.5, booth.d - 0.12)
  const H = booth.height
  const { frontSpan, depthSpan, faceRot } = faceMetrics(insetW, insetD, booth.face)
  const { fPut, fStamp } = makeLocalPlacer(b, detail, atlas, booth.u, booth.v, booth.angle, faceRot)

  const halfD = depthSpan * 0.5
  const backD = Math.min(0.88, depthSpan * 0.22)
  const backC = -halfD + backD * 0.5 + 0.04
  const backFront = backC + backD * 0.5

  // Register booth fascia panel
  const signW = Math.min(frontSpan - 0.45, 5.8)
  const signH = 0.62
  const panelId = `f11_${booth.id}`
  atlas.addPanel(
    panelId,
    signW,
    signH,
    (ctx, pw, ph) =>
      drawOscFascia(ctx, pw, ph, {
        title: booth.style === 'kidsLuxury' ? booth.en : booth.jp,
        sub: booth.style === 'kidsLuxury' ? booth.jp : booth.en,
        bg: booth.bg,
        fg: booth.fg,
        accent: booth.accent,
      }),
    { texts: [booth.jp, booth.en, booth.sub] },
  )

  // Solid architectural rear backdrop wall & cornice
  const wallTint =
    booth.style === 'kimono'
      ? 0xe8ddcc
      : booth.style === 'kidsCharacter'
        ? 0x262930
        : booth.style === 'kidsLuxury'
          ? 0xf3eee6
          : 0xf4efe7
  const wallMat =
    booth.style === 'kidsCharacter'
      ? pbr.darkCharcoalFrame
      : booth.style === 'kimono'
        ? pbr.travertine
        : pbr.champagneLimestone
  fPut(0, H * 0.5, backC, frontSpan - 0.06, H - 0.08, backD, wallTint, wallMat)
  // Upper fascia beam & crisp backlit storefront sign strictly inside collision box
  const signOut = Math.min(halfD - 0.08, backFront + 0.14)
  fPut(0, H - 0.46, backFront + 0.06, signW + 0.14, signH + 0.1, 0.1, darkBronze, steel)
  fStamp(panelId, 0, H - 0.46, backFront + 0.135, signW, signH)

  if (booth.style === 'restroom') {
    // Clean serene limestone restroom entry portal
    fPut(0, 1.35, halfD * 0.52, Math.min(frontSpan - 1.2, 4.0), 2.6, 0.16, 0xdad2c4, pbr.travertine)
    fPut(0, 2.75, halfD * 0.52, Math.min(frontSpan - 1.0, 4.4), 0.14, 0.22, champagneGold, steel)
    contact(b, booth.u, 0.008, booth.v, booth.w + 0.28, booth.d + 0.28)
    return
  }

  if (booth.style === 'kimono') {
    // ---- SE Kimono & Yuinou Salon: Cedar Lattice Screens (格子) + Illuminated Silk Kimono Vitrines! ----
    // Side & rear cedar koushi vertical lattice columns
    const latticeCount = Math.max(4, Math.min(14, Math.floor(frontSpan / 0.85)))
    for (let k = 0; k < latticeCount; k++) {
      const lx = -frontSpan * 0.44 + (frontSpan * 0.88 * k) / Math.max(1, latticeCount - 1)
      detail.block(
        ...(() => {
          const [lu, lv] = localPoint(0, 0, faceRot, lx, backFront + 0.08)
          const [x, z] = localPoint(booth.u, booth.v, booth.angle, lu, lv)
          return [x, (H - 0.95) * 0.5 + 0.06, z] as const
        })(),
        0.055,
        H - 1.0,
        0.065,
        kimonoCedar,
        pbr.warmOak,
        booth.angle + faceRot,
      )
    }
    // Warm cedar transom eave along front line
    fPut(0, H - 0.28, halfD * 0.78, frontSpan - 0.14, 0.22, 0.16, kimonoCedar, pbr.warmOak)
    fPut(0, H - 0.42, halfD * 0.78, frontSpan - 0.36, 0.035, 0.04, 0xffe4aa, glow, detail)
    // Illuminated Glass Kimono Display Vitrines showcasing draped silk kimono silhouettes!
    const vitrineCount = Math.max(1, Math.min(3, Math.floor(frontSpan / 4.2)))
    const kimonoColors = [0xb62834, 0x264468, 0x3b644e, 0x7c3e68]
    const obiColors = [0xe8c468, 0xd8a84e, 0xf2dfc0, 0xc89642]
    for (let i = 0; i < vitrineCount; i++) {
      const vx =
        vitrineCount === 1
          ? 0
          : -frontSpan * 0.32 + (frontSpan * 0.64 * i) / (vitrineCount - 1)
      const vz = halfD * 0.38
      const vw = Math.min(2.1, (frontSpan - 1.2) / vitrineCount - 0.4)
      const vd = Math.min(1.1, depthSpan * 0.34)
      // Cedar display plinth & overhead spotlight hood
      fPut(vx, 0.2, vz, vw, 0.4, vd, kimonoCedar, pbr.warmOak)
      fPut(vx, 2.52, vz, vw, 0.1, vd, darkBronze, steel)
      fPut(vx, 2.45, vz, vw - 0.24, 0.03, vd - 0.24, 0xfff0cc, glow, detail)
      // Clear glass vitrine box
      fPut(vx, 1.44, vz, vw - 0.06, 2.04, vd - 0.06, 0xe2eef0, pbr.clearGlass)
      // Sculpted draped silk kimono on traditional T-stand (ikumono-kake) inside vitrine!
      const silkInk = kimonoColors[(i + booth.id.length) % kimonoColors.length]
      const obiInk = obiColors[(i + booth.id.length) % obiColors.length]
      fPut(vx, 1.38, vz, 0.56, 1.48, 0.26, silkInk, solid, detail) // Kimono body
      fPut(vx, 1.76, vz, 1.36, 0.58, 0.18, silkInk, solid, detail) // Draped wide furisode sleeves
      fPut(vx, 1.34, vz + 0.03, 0.6, 0.28, 0.28, obiInk, pbr.brushedBronze, detail) // Gold brocade obi
      fPut(vx, 2.12, vz, 1.56, 0.055, 0.055, darkBronze, steel, detail) // Lacquered kimono hanger bar
    }
    contact(b, booth.u, 0.008, booth.v, booth.w + 0.3, booth.d + 0.3)
    return
  }

  // ---- Kids Luxury, KIDS CHARACTERS, Baby Salon & BorneLund Toys ----
  const isLux = booth.style === 'kidsLuxury'
  const isChar = booth.style === 'kidsCharacter'
  const isToys = booth.style === 'toys'
  const frameMat = isLux ? pbr.brushedBronze : isChar ? pbr.darkCharcoalFrame : pbr.warmOak
  const frameTint = isLux ? 0xdec89c : isChar ? 0x262930 : 0xebd7bc

  // Portal side pilasters & top header valance cleanly inside front edge
  const bayW = Math.max(2.4, frontSpan - 0.24)
  for (const s of [-1, 1] as const) {
    fPut(s * (bayW * 0.5 - 0.12), H * 0.5, halfD * 0.74, 0.22, H - 0.12, 0.24, frameTint, frameMat)
  }
  fPut(0, H - 0.18, halfD * 0.74, bayW, 0.28, 0.24, frameTint, frameMat)
  fPut(0, H - 0.34, halfD * 0.74, bayW - 0.4, 0.035, 0.04, isChar ? 0xfff0c8 : warm, glow, detail)

  // Front merchandise display table / toy showcase counter strictly inside collision box
  const cz = halfD * 0.32
  const cd = Math.min(1.05, depthSpan * 0.32)
  const cw = Math.max(1.2, frontSpan - 0.85)
  fPut(0, 0.08, cz, cw, 0.16, cd, isChar ? 0x1e2024 : champagneGold, steel)
  fPut(0, 0.5, cz, cw - 0.06, 0.68, cd - 0.06, isLux ? 0xf6f2ea : isChar ? 0x2c3038 : 0xefe6d8, pbr.champagneLimestone)
  fPut(0, 0.88, cz, cw + 0.02, 0.07, cd + 0.02, isLux ? 0xffffff : 0xf4eee4, pbr.champagneLimestone)

  // Merchandise & display props (children's boutique displays / colorful BorneLund wooden toys / streetwear blocks)
  const props = Math.max(3, Math.min(8, Math.floor(cw / 1.15)))
  const colors = isToys
    ? [0xd93838, 0x2d7ab8, 0xf2c238, 0x3a9458, 0xe87b30]
    : isChar
      ? [0xd8323c, 0x36a2c8, 0xf0be38, 0x2c8a56]
      : [0xe6d6c4, 0xc8a882, 0x8ea4b8, 0xdcb8bc, 0x465a70]
  for (let i = 0; i < props; i++) {
    const px = -cw * 0.38 + (cw * 0.76 * i) / Math.max(1, props - 1)
    const ink = colors[(i + booth.id.length) % colors.length]
    const ph = isToys ? 0.24 + (i % 3) * 0.1 : 0.32
    fPut(px, 0.92 + ph * 0.5, cz, 0.34, ph, 0.3, ink, solid, detail)
  }

  // Subtle back-wall backlit display shelf strip
  fPut(0, 2.05, Math.min(signOut, backFront + 0.12), Math.min(cw, 4.8), 0.05, 0.22, frameTint, frameMat, detail)
  fPut(0, 2.48, backFront + 0.07, Math.min(cw - 0.3, 4.4), 0.032, 0.04, warm, glow, detail)
  contact(b, booth.u, 0.008, booth.v, booth.w + 0.3, booth.d + 0.3)
}

function build11F(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const ceilH = HANKYU_CEIL_SPECS.F11.localCeilY // 4.80
  const departing = hankyuDepartingWells(HANKYU_11F_Y)
  const cutBoxes: LocalBox[] = departing.map((w) => ({
    u0: w.u0 - 0.12,
    u1: w.u1 + 0.12,
    v0: w.v0 - 0.12,
    v1: w.v1 + 0.12,
  }))

  // Main balcony/shell group stays visible from 9F Festival Plaza & 10F SOUQ (p.y >= 26!)
  const mainGroup = new T.Group()
  mainGroup.name = 'Hankyu 11F Kids & Kimono (Shell, Balustrades & Facades)'
  mainGroup.position.set(hankyuSite.x, HANKYU_11F_Y, hankyuSite.z)
  mainGroup.rotation.y = hankyuSite.yaw
  scene.add(mainGroup)

  const detailGroup = new T.Group()
  detailGroup.name = 'Hankyu 11F Detail & Wayfinding'
  detailGroup.position.set(hankyuSite.x, HANKYU_11F_Y, hankyuSite.z)
  detailGroup.rotation.y = hankyuSite.yaw
  scene.add(detailGroup)

  const b = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const atlas = new OscSignAtlas({
    name: 'Hankyu 11F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 170,
    theme: 'hankyuDept',
  })
  atlas.addPanel('f11_jr_sky', 12, 3.6, drawJrNightSkyline, { pxPerMeter: 48 })

  // 1. Outer perimeter walls + West JR Window Bay
  buildUpperPerimeterWalls(
    b,
    detail,
    pbr,
    atlas,
    'f11_jr_sky',
    ceilH,
    creamPlaster,
    pbr.champagneLimestone,
    champagneGold,
    steel,
    true,
  )

  // 2. Seamless 11F ceiling cutting HANKYU_ATRIUM_VOID + both departing 11F->12F escalator wells!
  const ceilHoles: Point[][] = [HANKYU_ATRIUM_VOID_UV as Point[], ...cutBoxes.map(localBoxRingUV)]
  b.block(
    0,
    ceilH,
    0,
    1,
    1,
    1,
    0xf4efe4,
    pbr.matteWhiteCeiling,
    0,
    halfPi,
    0,
    makeDownShapeUV(hankyuUpperOutlineUV, ceilHoles, 4.0),
  )
  buildWellPlenumLiners(b, pbr, cutBoxes, ceilH, 5.98, 0xf0e9dc)

  // 3. Frameless glass atrium balustrades + south marble backing wall
  buildAtriumBalustradesAndBackWall(b, detail, pbr, ceilH)

  // 4. All 28 verified 11F booths (Kids Luxury, KIDS CHARACTERS, Babies/Toys, SE Kimono & Yuinou)
  for (const booth of hankyu11fBooths) {
    build11fBooth(b, detail, atlas, pbr, booth)
  }

  // 5. 11F Lounge Benches
  for (const bench of hankyuTopBenches) {
    if (bench.y === HANKYU_11F_Y) buildTopBench(b, detail, pbr, bench)
  }

  // 6. Ceiling recessed LED downlight grid (skipping atrium void & departing escalator wells!)
  for (let u = -64; u <= 40; u += 5.2) {
    for (let v = -2; v <= 146; v += 5.2) {
      if (!inHankyuUpperOutlineUV(u, v)) continue
      if (inHankyuAtriumVoidUV(u, v, 1.35)) continue
      if (inAnyLocalBox(cutBoxes, u, v, 1.25)) continue
      const isKimono = u > 10 && v > 94
      detail.block(u, ceilH - 0.025, v, 0.26, 0.02, 0.26, isKimono ? kimonoCedar : 0xdad3c6, steel, 0, 0, 0, drumGeo)
      detail.block(u, ceilH - 0.045, v, 0.19, 0.016, 0.19, isKimono ? 0xffe2a8 : 0xfff5e0, glow, 0, 0, 0, drumGeo)
    }
  }

  // 7. Overhead hanging wayfinding signs (strictly clear of head height, localY = 3.68)
  umedaHangingSign(detail, {
    x: -42.6,
    y: 3.68,
    z: 61.0,
    w: 3.5,
    h: 0.66,
    rot: halfPi,
    ceilingY: ceilH,
    theme: 'hankyuDept',
    name: 'Hankyu 11F JR-Side Lift Lobby',
    front: {
      jp: 'JR側エレベーター（B2–13F）',
      en: 'JR-Side Elevators (B2–13F)',
      icons: ['elevator'],
      arrow: 'up',
    },
    back: {
      jp: '11F ベビー・こども服・きもの',
      en: '11F Kids Fashion · Kimono Salon',
      floor: '11F',
      arrow: 'up',
    },
  })
  umedaHangingSign(detail, {
    x: -6.5,
    y: 3.68,
    z: 52.6,
    w: 3.6,
    h: 0.66,
    rot: 0,
    ceilingY: ceilH,
    theme: 'hankyuDept',
    name: 'Hankyu 11F Concourse Esc to 12F Dining',
    front: {
      jp: '12F 祝祭ダイニング（レストラン街）',
      en: '12F Shukusai Dining (Restaurants)',
      floor: '12F',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: '11F こども服・うめはんベビーズ',
      en: '11F Kids Apparel · Umehan Babies',
      floor: '11F',
      arrow: 'up',
    },
  })
  umedaHangingSign(detail, {
    x: 9.2,
    y: 3.68,
    z: 106.5,
    w: 3.4,
    h: 0.66,
    rot: -halfPi,
    ceilingY: ceilH,
    theme: 'hankyuDept',
    name: 'Hankyu 11F SE Kimono & Yuinou',
    front: {
      jp: 'きもの・結納用品・フォーマル',
      en: 'Kimono · Yuinou · Formal Wear',
      floor: '11F',
      arrow: 'up',
    },
    back: {
      jp: 'ベビー・ファミリア・阪神側エスカレーター',
      en: 'Babies · familiar · Hanshin Escalators',
      floor: '11F',
      arrow: 'up',
    },
  })

  atlas.flush(detailGroup, 130)
  b.finish(185)
  detail.finish(110)

  const inHankyuXZ = (p: Pos) => p.x >= 90 && p.x <= 420 && p.z >= -90 && p.z <= 320
  const updateMain = visibleNear(mainGroup, (p) => p.y >= 26 && inHankyuXZ(p))
  const updateDetail = visibleNear(detailGroup, (p) => Math.abs(p.y - HANKYU_11F_Y) < 12.5 && inHankyuXZ(p))
  return (p: Pos) => {
    updateMain(p)
    updateDetail(p)
  }
}

// ============================================================================
// 2. 12F (y = 51, ceilY = 55.10) — Shukusai Dining (祝祭ダイニング)
// ============================================================================

function drawNorenPanel(c: Ink, w: number, h: number, text: string, bg: string, fg: string, border: string) {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  c.strokeStyle = border
  c.lineWidth = Math.max(3, Math.round(h * 0.04))
  c.strokeRect(4, 4, w - 8, h - 8)
  label(c, text, w * 0.5, h * 0.52, Math.min(w * 0.34, h * 0.42), fg, 800, 'center', w * 0.84)
}

function build12fVenue(
  b: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  venue: Hankyu12fVenueSpec,
) {
  const insetW = Math.max(0.5, venue.w - 0.12)
  const insetD = Math.max(0.5, venue.d - 0.12)
  const H = venue.height
  const { frontSpan, depthSpan, faceRot } = faceMetrics(insetW, insetD, venue.face)
  const { fPut, fStamp } = makeLocalPlacer(b, detail, atlas, venue.u, venue.v, venue.angle, faceRot)

  const halfD = depthSpan * 0.5
  const frontFaceZ = halfD - 0.08

  // Storefront fascia sign panel
  const signW = Math.min(frontSpan - 0.6, 5.2)
  const signH = 0.64
  const panelId = `f12_${venue.id}`
  atlas.addPanel(
    panelId,
    signW,
    signH,
    (ctx, pw, ph) => {
      if (venue.style === 'oyster') {
        // Exact match to 12f_shukusai_dining_oyster_facade_02.jpg: black fascia with white boxed '8TH SEA' + 'OYSTER'
        ctx.fillStyle = '#18181a'
        ctx.fillRect(0, 0, pw, ph)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(pw * 0.14, ph * 0.18, pw * 0.28, ph * 0.62)
        label(ctx, '8TH SEA', pw * 0.28, ph * 0.51, ph * 0.38, '#141416', 850, 'center', pw * 0.26)
        label(ctx, 'OYSTER', pw * 0.64, ph * 0.44, ph * 0.4, '#ffffff', 780, 'center', pw * 0.42)
        label(ctx, 'Market Kitchen', pw * 0.64, ph * 0.78, ph * 0.21, '#d8c59e', 560, 'center', pw * 0.42)
        return
      }
      if (venue.style === 'dinTaiFung') {
        // Exact match to 12f_shukusai_dining_dintaifung_05.jpg: bold matte-black plaque with white calligraphy '鼎泰豐'
        ctx.fillStyle = '#1a1715'
        ctx.fillRect(0, 0, pw, ph)
        ctx.strokeStyle = '#c89b52'
        ctx.lineWidth = Math.max(3, Math.round(ph * 0.04))
        ctx.strokeRect(4, 4, pw - 8, ph - 8)
        label(ctx, '鼎  泰  豐', pw * 0.5, ph * 0.44, ph * 0.48, '#ffffff', 820, 'center', pw * 0.84)
        label(ctx, 'D I N   T A I   F U N G', pw * 0.5, ph * 0.8, ph * 0.19, '#e8d4ad', 640, 'center', pw * 0.84)
        return
      }
      drawOscFascia(ctx, pw, ph, {
        title: venue.jp,
        sub: venue.en,
        bg: venue.bg,
        fg: venue.fg,
        accent: venue.accent,
      })
    },
    { texts: [venue.jp, venue.en, venue.sub] },
  )

  // Solid recessed interior dining volume (strictly inset inside collision box!)
  const bodyD = Math.max(0.6, depthSpan - 0.52)
  const bodyC = -halfD + bodyD * 0.5 + 0.04
  const bodyFront = bodyC + bodyD * 0.5
  const wallTint =
    venue.style === 'oyster'
      ? 0x262524
      : venue.style === 'dinTaiFung'
        ? 0xc9965c
        : venue.style === 'soba' || venue.style === 'washoku' || venue.style === 'tempura'
          ? 0xe0c4a4
          : venue.style === 'yoshoku'
            ? 0x6c2c28
            : 0xdcc5ab
  const wallMat =
    venue.style === 'oyster'
      ? pbr.darkCharcoalFrame
      : venue.style === 'dinTaiFung'
        ? pbr.warmOak
        : pbr.travertine

  fPut(0, H * 0.5, bodyC, frontSpan - 0.06, H - 0.06, bodyD, wallTint, wallMat)
  // Dark slate/bronze baseboard trim
  fPut(0, 0.1, bodyFront + 0.04, frontSpan - 0.08, 0.2, 0.08, slateDark, steel)

  if (venue.style === 'oyster') {
    // ---- 8TH SEA OYSTER (exact match to 12f_shukusai_dining_oyster_facade_02.jpg!) ----
    const portalW = Math.min(4.6, frontSpan * 0.45)
    // Matte-black wide monumental timber entry portal frame
    fPut(0, H * 0.5, frontFaceZ - 0.12, portalW, H - 0.08, 0.24, 0x1a1a1c, pbr.darkCharcoalFrame)
    // Glazed double doors revealing warm glowing oyster bar interior
    fPut(0, 1.48, frontFaceZ - 0.02, portalW - 1.1, 2.72, 0.06, 0xffdfaa, glow, detail)
    fPut(0, 1.48, frontFaceZ + 0.01, portalW - 1.0, 2.78, 0.03, 0xbcd4dc, pbr.clearGlass)
    // Flanking vertical bronze-mullioned glass window bays
    const wingW = (frontSpan - portalW - 0.2) * 0.5
    if (wingW > 1.0) {
      for (const s of [-1, 1] as const) {
        const wx = s * (portalW * 0.5 + wingW * 0.5 + 0.04)
        fPut(wx, 1.55, bodyFront + 0.08, wingW - 0.1, 2.86, 0.06, 0xffe6ba, glow, detail)
        fPut(wx, 1.55, frontFaceZ - 0.06, wingW - 0.08, 2.9, 0.035, 0xc4dce2, pbr.clearGlass)
        const divs = Math.max(2, Math.round(wingW / 0.95))
        for (let k = 0; k <= divs; k++) {
          const mx = wx - wingW * 0.5 + (wingW * k) / divs
          fPut(mx, 1.55, frontFaceZ - 0.04, 0.06, 2.94, 0.09, 0x7a654a, pbr.brushedBronze, detail)
        }
      }
      // Rustic oak twin-tier oyster ice crate right beside entrance (strictly inside collision box!)
      fPut(portalW * 0.5 + 0.72, 0.52, frontFaceZ - 0.1, 1.05, 0.88, 0.26, 0x7a5436, pbr.walnut, detail)
      fPut(portalW * 0.5 + 0.72, 0.96, frontFaceZ - 0.1, 0.96, 0.08, 0.22, 0xf2f0ea, solid, detail)
    }
    fStamp(panelId, 0, H - 0.44, frontFaceZ + 0.035, Math.min(portalW - 0.2, signW), 0.54)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.3, venue.d + 0.3)
    return
  }

  if (venue.style === 'dinTaiFung') {
    // ---- 鼎泰豐 DIN TAI FUNG (exact match to 12f_shukusai_dining_dintaifung_05.jpg!) ----
    // Left crimson-red vertical entry portal + warm honey-oak wood wall on right
    const redW = Math.min(3.6, frontSpan * 0.24)
    fPut(-frontSpan * 0.5 + redW * 0.5 + 0.1, 1.75, bodyFront + 0.1, redW, 3.3, 0.14, 0xb82420, solid)
    fPut(-frontSpan * 0.5 + redW * 0.5 + 0.1, 1.45, bodyFront + 0.19, redW - 0.5, 2.45, 0.04, 0xffe4b8, glow, detail)
    // Right illuminated 3-tier glass food-sample vitrine lined with bamboo xiaolongbao steamers!
    const vitW = Math.min(frontSpan - redW - 1.2, 8.6)
    const vitX = redW * 0.45
    const vitZ = frontFaceZ - 0.14
    fPut(vitX, 0.42, vitZ, vitW, 0.82, 0.34, 0xba8248, pbr.warmOak)
    fPut(vitX, 1.48, vitZ, vitW, 1.32, 0.3, 0xfff0cc, glow, detail)
    fPut(vitX, 1.48, vitZ + 0.16, vitW, 1.34, 0.03, 0xd8eaee, pbr.clearGlass)
    // 3 shelves of miniature bamboo steamers & dim sum plates
    for (const sy of [1.05, 1.48, 1.9]) {
      fPut(vitX, sy - 0.12, vitZ, vitW - 0.16, 0.035, 0.24, 0x8a5b32, pbr.walnut, detail)
      const bowls = Math.min(10, Math.floor(vitW / 0.72))
      for (let k = 0; k < bowls; k++) {
        const bx = vitX - vitW * 0.42 + (vitW * 0.84 * k) / Math.max(1, bowls - 1)
        fPut(bx, sy, vitZ + 0.02, 0.26, 0.14, 0.22, k % 2 === 0 ? 0xd8b274 : 0xf4eee4, solid, detail, drumGeo)
      }
    }
    // Backlit black calligraphy sign plaque '鼎泰豐 DIN TAI FUNG' mounted cleanly above showcase!
    fPut(vitX, H - 0.68, bodyFront + 0.12, signW + 0.14, signH + 0.1, 0.12, 0x181512, steel)
    fStamp(panelId, vitX, H - 0.68, bodyFront + 0.205, signW, signH)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.3, venue.d + 0.3)
    return
  }

  // ---- Standard 12F Shukusai Dining Restaurants (Yabusoba, Imai, Seijuro, All-Star, Locanda, Endo, Toyotei, etc.) ----
  const isTraditional =
    venue.style === 'soba' ||
    venue.style === 'washoku' ||
    venue.style === 'tempura' ||
    venue.style === 'sushi' ||
    venue.style === 'tonkatsu'

  // Crisp backlit fascia plaque proud of bodyFront
  fPut(0, H - 0.56, bodyFront + 0.08, signW + 0.14, signH + 0.1, 0.1, darkBronze, steel)
  fStamp(panelId, 0, H - 0.56, bodyFront + 0.155, signW, signH)

  if (venue.style === 'restroom') {
    fPut(0, 1.35, bodyFront + 0.08, Math.min(frontSpan - 1.2, 3.8), 2.5, 0.1, 0x524840, pbr.walnut)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.28, venue.d + 0.28)
    return
  }

  // Warm illuminated recessed entryway glow
  const doorW = Math.min(2.4, frontSpan * 0.28)
  const doorX = frontSpan * 0.24
  fPut(doorX, 1.26, bodyFront + 0.06, doorW, 2.4, 0.08, 0xffe4b0, glow, detail)
  fPut(doorX, 1.26, bodyFront + 0.11, doorW + 0.04, 2.44, 0.03, 0xc8dce2, pbr.clearGlass)

  // Food-sample vitrine (matching 12f_shukusai_dining_yabusoba_facade_08.jpg!) on left side of entrance
  const vitW = Math.min(2.2, frontSpan * 0.28)
  const vitX = -frontSpan * 0.18
  fPut(vitX, 0.45, frontFaceZ - 0.12, vitW, 0.88, 0.26, 0x4b3324, pbr.walnut)
  fPut(vitX, 1.56, frontFaceZ - 0.12, vitW, 1.32, 0.24, 0xfff0cc, glow, detail)
  fPut(vitX, 1.56, frontFaceZ + 0.02, vitW, 1.34, 0.03, 0xd4e6ec, pbr.clearGlass)
  for (const sy of [1.22, 1.66]) {
    fPut(vitX, sy - 0.08, frontFaceZ - 0.1, vitW - 0.18, 0.03, 0.2, 0x5c3e2a, pbr.walnut, detail)
    for (let k = -1; k <= 1; k++) {
      fPut(vitX + k * (vitW * 0.26), sy + 0.03, frontFaceZ - 0.08, 0.26, 0.14, 0.2, 0xe8d8be, solid, detail, drumGeo)
    }
  }

  if (isTraditional) {
    // Cedar vertical koushi lattice mullions & hanging glowing paper lantern + wooden floor andon!
    for (let k = 0; k < 5; k++) {
      const lx = -frontSpan * 0.44 + k * 0.24
      fPut(lx, 1.45, frontFaceZ - 0.08, 0.055, 2.7, 0.07, 0x6b472b, pbr.walnut, detail)
    }
    // Glowing hanging oval lantern & floor wooden andon right beside doorway
    fPut(doorX - doorW * 0.5 - 0.26, 2.28, frontFaceZ - 0.06, 0.34, 0.52, 0.34, 0xffe8b4, glow, detail, drumGeo)
    fPut(doorX - doorW * 0.5 - 0.26, 2.56, frontFaceZ - 0.06, 0.36, 0.06, 0.36, 0x2a2420, steel, detail, drumGeo)
    fPut(doorX + doorW * 0.5 + 0.28, 0.48, frontFaceZ - 0.08, 0.32, 0.88, 0.24, 0xffe6aa, glow, detail)
    fPut(doorX + doorW * 0.5 + 0.28, 0.94, frontFaceZ - 0.08, 0.36, 0.05, 0.28, kimonoCedar, pbr.warmOak, detail)
    if (venue.norenText) {
      const nId = `f12_noren_${venue.id}`
      atlas.addPanel(
        nId,
        doorW,
        0.74,
        (c, pw, ph) => drawNorenPanel(c, pw, ph, venue.norenText!, '#f5efe4', '#261e1a', '#a88c62'),
        { texts: [venue.norenText] },
      )
      fStamp(nId, doorX, 2.08, frontFaceZ + 0.02, doorW - 0.14, 0.72)
    }
  } else {
    // Bistro / Chinese / Yoshoku / Cafe glazed window bays & subtle bronze framing
    fPut(0, H - 0.16, frontFaceZ - 0.08, frontSpan - 0.16, 0.22, 0.18, 0x5c4230, pbr.walnut)
    fPut(0, H - 0.3, frontFaceZ - 0.06, frontSpan - 0.4, 0.035, 0.04, 0xffe2a8, glow, detail)
  }

  contact(b, venue.u, 0.008, venue.v, venue.w + 0.3, venue.d + 0.3)
}

function build12fSeClosedWall(b: Batch, detail: Batch, atlas: OscSignAtlas, pbr: OscRetailPbrPalette, ceilH: number) {
  // Solid warm travertine wall sealing HANKYU_12F_SE_CLOSED_UV along u = 11.8 (strictly u >= 11.82!)
  const vStart = 94.2
  const vEnd = 145.9
  const vMid = (vStart + vEnd) * 0.5
  const vLen = vEnd - vStart
  const xWall = HANKYU_12F_SE_CLOSED_BOX_U + 0.22 // 12.02
  b.block(xWall, 0.09, vMid, 0.34, 0.18, vLen, darkBronze, steel)
  b.block(xWall + 0.04, ceilH * 0.5, vMid, 0.38, ceilH - 0.34, vLen - 0.04, sandstoneWarm, pbr.travertine)
  b.block(xWall, ceilH - 0.08, vMid, 0.34, 0.16, vLen, darkBronze, steel)
  detail.block(HANKYU_12F_SE_CLOSED_BOX_U + 0.06, ceilH - 0.2, vMid, 0.04, 0.04, vLen - 1.0, warm, glow)

  // Architectural bronze vertical reveal pilasters & closed service door near v = 128
  for (let pv = 98; pv <= 142; pv += 6.0) {
    detail.block(HANKYU_12F_SE_CLOSED_BOX_U + 0.04, ceilH * 0.5, pv, 0.06, ceilH - 0.36, 0.1, champagneGold, steel)
  }
  const doorV = 128.0
  b.block(HANKYU_12F_SE_CLOSED_BOX_U + 0.06, 1.45, doorV, 0.1, 2.7, 3.2, darkBronze, steel)
  b.block(HANKYU_12F_SE_CLOSED_BOX_U + 0.04, 1.4, doorV, 0.06, 2.55, 2.9, 0x3b2d24, pbr.walnut)

  atlas.addPanel(
    'f12_se_directory',
    3.6,
    0.72,
    (c, pw, ph) =>
      drawOscFascia(c, pw, ph, {
        title: '12F 祝祭ダイニング · 13F 連絡エスカレーター',
        sub: 'SHUKUSAI DINING · 13F RESTAURANTS & ROOFTOP GALLERY',
        bg: '#2c241e',
        fg: '#fbf4e6',
        accent: '#d8b46e',
      }),
    { texts: ['12F 祝祭ダイニング', '13F 連絡エスカレーター', 'SHUKUSAI DINING'] },
  )
  atlas.stamp('f12_se_directory', HANKYU_12F_SE_CLOSED_BOX_U + 0.02, 3.25, doorV, -halfPi)
}

function build12F(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const ceilH = HANKYU_CEIL_SPECS.F12.localCeilY // 4.10
  const departing = hankyuDepartingWells(HANKYU_12F_Y)
  const cutBoxes: LocalBox[] = departing.map((w) => ({
    u0: w.u0 - 0.12,
    u1: w.u1 + 0.12,
    v0: w.v0 - 0.12,
    v1: w.v1 + 0.12,
  }))

  const mainGroup = new T.Group()
  mainGroup.name = 'Hankyu 12F Shukusai Dining (Shell, Balustrades & Facades)'
  mainGroup.position.set(hankyuSite.x, HANKYU_12F_Y, hankyuSite.z)
  mainGroup.rotation.y = hankyuSite.yaw
  scene.add(mainGroup)

  const detailGroup = new T.Group()
  detailGroup.name = 'Hankyu 12F Shukusai Dining Detail & Signage'
  detailGroup.position.set(hankyuSite.x, HANKYU_12F_Y, hankyuSite.z)
  detailGroup.rotation.y = hankyuSite.yaw
  scene.add(detailGroup)

  const b = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const atlas = new OscSignAtlas({
    name: 'Hankyu 12F Shukusai Dining Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 170,
    theme: 'hankyuDept',
  })
  atlas.addPanel('f12_jr_sky', 12, 3.2, drawJrNightSkyline, { pxPerMeter: 48 })

  // 1. Warm sandstone outer perimeter walls + West JR Window Bay + SE closed travertine facade
  buildUpperPerimeterWalls(
    b,
    detail,
    pbr,
    atlas,
    'f12_jr_sky',
    ceilH,
    sandstoneWarm,
    pbr.travertine,
    0x4b3526,
    pbr.walnut,
    false,
  )
  build12fSeClosedWall(b, detail, atlas, pbr, ceilH)

  // 2. Seamless 12F ceiling cutting HANKYU_ATRIUM_VOID + departing 12F->13F escalator well!
  const ceilHoles: Point[][] = [HANKYU_ATRIUM_VOID_UV as Point[], ...cutBoxes.map(localBoxRingUV)]
  b.block(
    0,
    ceilH,
    0,
    1,
    1,
    1,
    0xf2e8da,
    pbr.matteWhiteCeiling,
    0,
    halfPi,
    0,
    makeDownShapeUV(hankyuUpperOutlineUV, ceilHoles, 4.0),
  )
  buildWellPlenumLiners(b, pbr, cutBoxes, ceilH, 4.98, 0xe8dac6)

  // 3. Frameless glass atrium balustrades looking straight across at Silver Mirror Ball (y = 51.4)
  buildAtriumBalustradesAndBackWall(b, detail, pbr, ceilH)

  // 4. All 19 verified 2026-12-15 Shukusai Dining restaurants & service alcoves
  for (const venue of hankyu12fVenues) {
    build12fVenue(b, detail, atlas, pbr, venue)
  }

  // 5. Walk-in Dining Banquette Tables (8TH SEA OYSTER & Cafe Locanda) + Waiting Benches
  for (const tbl of hankyuTopTables) {
    if (tbl.y === HANKYU_12F_Y) buildTopTable(b, detail, pbr, tbl)
  }
  for (const bench of hankyuTopBenches) {
    if (bench.y === HANKYU_12F_Y) buildTopBench(b, detail, pbr, bench)
  }

  // 6. Warm recessed dining downlights (skipping void, closed SE wing & departing well!)
  for (let u = -64; u <= 40; u += 5.0) {
    for (let v = -2; v <= 146; v += 5.0) {
      if (!inHankyuUpperOutlineUV(u, v)) continue
      if (inHankyuAtriumVoidUV(u, v, 1.35)) continue
      if (inHankyu12fSeClosedUV(u, v)) continue
      if (inAnyLocalBox(cutBoxes, u, v, 1.25)) continue
      detail.block(u, ceilH - 0.025, v, 0.24, 0.02, 0.24, darkBronze, steel, 0, 0, 0, drumGeo)
      detail.block(u, ceilH - 0.045, v, 0.18, 0.016, 0.18, 0xffe2a6, glow, 0, 0, 0, drumGeo)
    }
  }

  // 7. Overhead hanging wayfinding signs (strictly clear of head height, localY = 3.32)
  umedaHangingSign(detail, {
    x: -42.6,
    y: 3.32,
    z: 61.0,
    w: 3.5,
    h: 0.62,
    rot: halfPi,
    ceilingY: ceilH,
    theme: 'hankyuDept',
    name: 'Hankyu 12F JR-Side Lift Lobby',
    front: {
      jp: 'JR側エレベーター（B2–13F）',
      en: 'JR-Side Elevators (B2–13F)',
      icons: ['elevator'],
      arrow: 'up',
    },
    back: {
      jp: '12F 祝祭ダイニング・8TH SEA OYSTER',
      en: '12F Shukusai Dining · 8TH SEA OYSTER',
      floor: '12F',
      arrow: 'up',
    },
  })
  umedaHangingSign(detail, {
    x: -18.8,
    y: 3.32,
    z: 91.5,
    w: 3.6,
    h: 0.62,
    rot: -halfPi,
    ceilingY: ceilH,
    theme: 'hankyuDept',
    name: 'Hankyu 12F Connector Esc to 13F Dining',
    front: {
      jp: '13F レストラン街・屋上広場回廊',
      en: '13F Dining · Rooftop Plaza Gallery',
      floor: '13F',
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: '12F 鼎泰豐・東洋亭・祇園八坂圓堂',
      en: '12F Din Tai Fung · Toyotei · Yasaka Endo',
      floor: '12F',
      arrow: 'up',
    },
  })

  atlas.flush(detailGroup, 130)
  b.finish(185)
  detail.finish(110)

  const inHankyuXZ = (p: Pos) => p.x >= 90 && p.x <= 420 && p.z >= -90 && p.z <= 320
  const updateMain = visibleNear(mainGroup, (p) => p.y >= 26 && inHankyuXZ(p))
  const updateDetail = visibleNear(detailGroup, (p) => Math.abs(p.y - HANKYU_12F_Y) < 12.5 && inHankyuXZ(p))
  return (p: Pos) => {
    updateMain(p)
    updateDetail(p)
  }
}

// ============================================================================
// 3. 13F Indoor U-Shaped Dining Gallery (y = 56, ceilY = 60.20)
//    6 Verified Operating Restaurants + 1929 Pine Foundation Piles +
//    15F Twin Towers North Vestibule + Full-Height Courtyard Glass Walls
// ============================================================================

function drawAlPompiereFascia(c: Ink, w: number, h: number) {
  // Exact match to 13f_shukusai_alpompiere_facade_01.jpg: cream lintel, green dome emblem, olive-gold 'AL POMPIERE'
  c.fillStyle = '#efe7da'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#257c3e'
  c.beginPath()
  c.arc(w * 0.16, h * 0.56, h * 0.34, pi, 0)
  c.fill()
  c.fillStyle = '#ffffff'
  c.fillRect(w * 0.11, h * 0.5, w * 0.1, h * 0.12)
  label(c, 'AL POMPIERE', w * 0.58, h * 0.48, h * 0.46, '#234a2c', 820, 'center', w * 0.68)
  label(c, 'TRATTORIA VERONA · EST. 1920', w * 0.58, h * 0.82, h * 0.17, '#7d6842', 640, 'center', w * 0.66)
}

function drawMinokichiNoren(c: Ink, w: number, h: number) {
  // Exact match to 13f_shukusai_minokichi_facade_04.jpg: off-white linen noren with maroon crest & vertical '美濃吉'
  c.fillStyle = '#f3eee4'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c8bfb0'
  c.lineWidth = 3
  for (let i = 1; i < 4; i++) {
    c.beginPath()
    c.moveTo((w * i) / 4, h * 0.18)
    c.lineTo((w * i) / 4, h)
    c.stroke()
  }
  c.fillStyle = '#5e1e18'
  c.beginPath()
  c.ellipse(w * 0.5, h * 0.52, w * 0.18, h * 0.32, 0, 0, pi * 2)
  c.fill()
  label(c, '美濃吉', w * 0.5, h * 0.54, h * 0.24, '#f8f2e8', 820, 'center', w * 0.32)
}

function drawPinePilesPlaque(c: Ink, w: number, h: number) {
  c.fillStyle = '#1e1b18'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d4b274'
  c.lineWidth = Math.max(3, Math.round(h * 0.03))
  c.strokeRect(6, 6, w - 12, h - 12)
  label(c, '旧本店の基礎松杭（1929年）', w * 0.5, h * 0.24, h * 0.18, '#f6e4bc', 800, 'center', w * 0.88)
  label(c, '1929 ORIGINAL HANKYU STORE PINE FOUNDATION PILES', w * 0.5, h * 0.46, h * 0.125, '#ffffff', 720, 'center', w * 0.88)
  label(c, '1929年竣工の旧阪急百貨店を80余年支え続けた実物の松杭', w * 0.5, h * 0.68, h * 0.11, '#d8cab4', 560, 'center', w * 0.88)
  label(c, 'Preserved aged timber pilings that supported the 1929 building for 83 years.', w * 0.5, h * 0.84, h * 0.1, '#c4b8a4', 520, 'center', w * 0.88)
}

function drawWinterClosedNotice(c: Ink, w: number, h: number) {
  c.fillStyle = '#1b2230'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d8bc82'
  c.lineWidth = Math.max(3, Math.round(h * 0.035))
  c.strokeRect(5, 5, w - 10, h - 10)
  label(c, '屋上広場 冬季夜間閉場中', w * 0.5, h * 0.24, h * 0.19, '#f8e6bd', 820, 'center', w * 0.88)
  label(c, '開場時間 10:00–18:00（冬季）', w * 0.5, h * 0.46, h * 0.135, '#ffffff', 680, 'center', w * 0.88)
  label(c, 'Rooftop Plaza Closed for Winter Evening', w * 0.5, h * 0.69, h * 0.125, '#dbe6f4', 700, 'center', w * 0.88)
  label(c, 'Open 10:00–18:00 · Indoor Dining Open Until 22:00', w * 0.5, h * 0.86, h * 0.1, '#b6c6dc', 560, 'center', w * 0.88)
}

function build13fVenue(
  b: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  venue: Hankyu13fVenueSpec,
) {
  const insetW = Math.max(0.5, venue.w - 0.12)
  const insetD = Math.max(0.5, venue.d - 0.12)
  const H = venue.height
  const { frontSpan, depthSpan, faceRot } = faceMetrics(insetW, insetD, venue.face)
  const { fPut, fStamp } = makeLocalPlacer(b, detail, atlas, venue.u, venue.v, 0, faceRot)
  const halfD = depthSpan * 0.5
  const frontFaceZ = halfD - 0.08

  // ---- Special 1: 1929 Historic Pine Foundation Piles Museum Showcase (13f_hankyu_pine_piles_05.jpg!) ----
  if (venue.style === 'pinePiles') {
    // Charcoal slate base plinth & top gallery ceiling hood (strictly inset inside 11.0 x 1.4 collision box!)
    fPut(0, 0.14, 0, frontSpan, 0.28, depthSpan, slateDark, steel)
    fPut(0, H - 0.12, 0, frontSpan, 0.22, depthSpan, 0x262422, steel)
    // Stacked-stone heritage wall spine down the rear/north side of the vitrine (matching 13f_hankyu_pine_piles_05.jpg!)
    fPut(0, H * 0.5, -halfD * 0.42, frontSpan - 0.16, H - 0.44, 0.26, 0x8f887b, pbr.travertine)
    // 5 Rustic Vertical Aged Pine Foundation Pilings from 1929 with steel mounts & gallery spotlights!
    const pileCount = 5
    for (let i = 0; i < pileCount; i++) {
      const px = -frontSpan * 0.39 + (frontSpan * 0.78 * i) / (pileCount - 1)
      // Aged warm chestnut-pine tree trunk cylinder
      fPut(px, H * 0.5, 0.12, 0.34, H - 0.58, 0.34, 0x8b5630, pbr.warmOak, b, drumGeo)
      // Brushed stainless base & ceiling mounting collars
      fPut(px, 0.31, 0.12, 0.38, 0.08, 0.38, 0xc8c5be, steel, detail, drumGeo)
      fPut(px, H - 0.26, 0.12, 0.38, 0.08, 0.38, 0xc8c5be, steel, detail, drumGeo)
      // Warm museum spotlight puck directly above each pine piling
      fPut(px, H - 0.25, 0.36, 0.16, 0.04, 0.16, 0xffe6b0, glow, detail, drumGeo)
    }
    // Clear protective museum glass enclosure around front & ends
    fPut(0, H * 0.5, halfD - 0.04, frontSpan - 0.08, H - 0.52, 0.035, 0xd4e6ec, pbr.clearGlass)
    for (const s of [-1, 1] as const) {
      fPut(s * (frontSpan * 0.5 - 0.04), H * 0.5, 0, 0.06, H - 0.48, depthSpan - 0.06, darkBronze, steel)
    }
    // Illuminated Bilingual Museum Plaque mounted on South viewer face!
    atlas.addPanel('f13_pine_piles_plaque', 2.8, 0.96, drawPinePilesPlaque, {
      texts: ['旧本店の基礎松杭', '1929 ORIGINAL HANKYU STORE PINE FOUNDATION PILES'],
    })
    fPut(0, 1.38, halfD - 0.02, 2.92, 1.04, 0.07, darkBronze, steel)
    fStamp('f13_pine_piles_plaque', 0, 1.38, halfD + 0.035, 2.8, 0.96)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.26, venue.d + 0.26)
    return
  }

  // ---- Special 2: Signed 15F Twin Towers North Transfer Vestibule (closed decorative glazed portal) ----
  if (venue.style === 'skyTransfer') {
    const bodyD = depthSpan - 0.4
    const bodyC = -halfD + bodyD * 0.5 + 0.04
    const bodyFront = bodyC + bodyD * 0.5
    // Sleek dark-charcoal & champagne-bronze architectural lobby shell
    fPut(0, H * 0.5, bodyC, frontSpan - 0.06, H - 0.06, bodyD, 0x262a32, pbr.darkCharcoalFrame)
    // Luminous interior sky-lobby glow visible behind frosted/clear double doors
    fPut(0, 1.6, bodyFront + 0.06, frontSpan - 1.4, 2.9, 0.08, 0xffeacc, glow, detail)
    // Decorative twin ascending escalator silhouettes visible through glass vestibule
    for (const sx of [-1.25, 1.25]) {
      fPut(sx, 1.55, bodyFront + 0.12, 0.95, 2.4, 0.14, 0x5c6470, steel, detail, undefined, 0.22)
    }
    // Glazed vestibule front screen & brushed champagne-bronze door mullions
    fPut(0, 1.6, frontFaceZ - 0.04, frontSpan - 0.36, 3.0, 0.04, 0xc8dee6, pbr.frostedGlass)
    for (const mx of [-frontSpan * 0.46, -1.6, 0, 1.6, frontSpan * 0.46]) {
      fPut(mx, 1.6, frontFaceZ - 0.02, 0.1, 3.08, 0.12, champagneGold, steel, detail)
    }
    // Official Bilingual Transfer Portal Fascia Sign
    const sW = Math.min(frontSpan - 0.4, 7.6)
    atlas.addPanel(
      'f13_twin_towers_transfer',
      sW,
      0.78,
      (c, pw, ph) =>
        drawOscFascia(c, pw, ph, {
          title: '15F 大阪梅田ツインタワーズ・ノース スカイロビー 連絡通路',
          sub: '15F OSAKA UMEDA TWIN TOWERS NORTH SKY LOBBY TRANSFER',
          bg: '#1c222c',
          fg: '#fbf6ec',
          accent: '#dfc07c',
        }),
      { texts: ['15F 大阪梅田ツインタワーズ・ノース スカイロビー 連絡通路', 'TWIN TOWERS NORTH SKY LOBBY'] },
    )
    fPut(0, H - 0.48, frontFaceZ - 0.02, sW + 0.16, 0.86, 0.14, champagneGold, steel)
    fStamp('f13_twin_towers_transfer', 0, H - 0.48, frontFaceZ + 0.065, sW, 0.78)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.3, venue.d + 0.3)
    return
  }

  // ---- Verified 13F Restaurants & Restrooms ----
  const bodyD = Math.max(0.6, depthSpan - 0.54)
  const bodyC = -halfD + bodyD * 0.5 + 0.04
  const bodyFront = bodyC + bodyD * 0.5

  const panelId = `f13_${venue.id}`
  const signW = Math.min(frontSpan - 0.6, 5.8)
  const signH = 0.68
  atlas.addPanel(
    panelId,
    signW,
    signH,
    (ctx, pw, ph) => {
      if (venue.style === 'alPompiere') {
        drawAlPompiereFascia(ctx, pw, ph)
        return
      }
      drawOscFascia(ctx, pw, ph, {
        title: venue.jp,
        sub: venue.en,
        bg: venue.bg,
        fg: venue.fg,
        accent: venue.accent,
      })
    },
    { texts: [venue.jp, venue.en, venue.sub] },
  )

  // Architectural wall color calibrated to reference photos
  const wallTint =
    venue.style === 'alPompiere'
      ? 0xeee6d8
      : venue.style === 'tierra'
        ? 0xd67452
        : venue.style === 'minokichi'
          ? 0xe8dfd0
          : venue.style === 'matsuya'
            ? 0x242220
            : venue.style === 'sushiAwabi'
              ? 0xdcb989
              : 0xdcc5ab
  const wallMat =
    venue.style === 'matsuya'
      ? pbr.darkCharcoalFrame
      : venue.style === 'sushiAwabi'
        ? pbr.warmOak
        : venue.style === 'alPompiere' || venue.style === 'minokichi'
          ? pbr.champagneLimestone
          : pbr.travertine

  fPut(0, H * 0.5, bodyC, frontSpan - 0.06, H - 0.06, bodyD, wallTint, wallMat)
  fPut(0, 0.14, bodyFront + 0.05, frontSpan - 0.08, 0.28, 0.09, slateDark, steel)

  if (venue.style === 'restroom') {
    fPut(0, H - 0.56, bodyFront + 0.08, signW + 0.12, signH + 0.08, 0.1, darkBronze, steel)
    fStamp(panelId, 0, H - 0.56, bodyFront + 0.15, signW, signH)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.28, venue.d + 0.28)
    return
  }

  // ---- Al Pompiere: Verona Italian oak/wine wall + tall panoramic courtyard storefront (alpompiere_facade_01.jpg!) ----
  if (venue.style === 'alPompiere') {
    // Tall panoramic glazed Italian restaurant frontage facing West glass courtyard
    const bayCount = 4
    const bayW = (frontSpan - 1.4) / bayCount
    for (let i = 0; i < bayCount; i++) {
      const bx = -frontSpan * 0.5 + 0.7 + (i + 0.5) * bayW
      // Warm glowing interior oak wine wall & chandelier radiance behind glass
      fPut(bx, 1.56, bodyFront + 0.08, bayW - 0.36, 2.75, 0.08, 0xffe4b6, glow, detail)
      // Oak wine rack pilasters inside window
      fPut(bx - bayW * 0.22, 1.55, bodyFront + 0.14, 0.14, 2.6, 0.14, 0x8a5b32, pbr.warmOak, detail)
      fPut(bx + bayW * 0.22, 1.55, bodyFront + 0.14, 0.14, 2.6, 0.14, 0x8a5b32, pbr.warmOak, detail)
      fPut(bx, 1.56, frontFaceZ - 0.04, bayW - 0.24, 2.86, 0.035, 0xc8dee4, pbr.clearGlass)
      fPut(bx + bayW * 0.5, 1.56, frontFaceZ - 0.02, 0.14, 2.94, 0.14, 0xd8cfc0, pbr.champagneLimestone)
    }
    // Signature cream portal lintel & green-and-gold AL POMPIERE header sign
    fPut(0, H - 0.48, frontFaceZ - 0.02, frontSpan - 0.16, 0.86, 0.16, 0xefe7da, pbr.champagneLimestone)
    fStamp(panelId, 0, H - 0.48, frontFaceZ + 0.075, signW, signH)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.3, venue.d + 0.3)
    return
  }

  // ---- Oyasai Garden TIERRA: Coral-terracotta & honey-oak botanical timber framing (tierra_interior_03.jpg!) ----
  if (venue.style === 'tierra') {
    const bays = 4
    const bayW = (frontSpan - 1.2) / bays
    for (let i = 0; i < bays; i++) {
      const bx = -frontSpan * 0.5 + 0.6 + (i + 0.5) * bayW
      fPut(bx, 1.62, bodyFront + 0.08, bayW - 0.48, 2.35, 0.08, 0xffe6b8, glow, detail)
      fPut(bx, 1.62, frontFaceZ - 0.04, bayW - 0.36, 2.48, 0.035, 0xd0e4dc, pbr.clearGlass)
      // Honey-oak timber post-and-beam mullions & botanical planter trough along sill!
      fPut(bx - bayW * 0.5, 1.62, frontFaceZ - 0.02, 0.16, 3.0, 0.16, 0xc8955c, pbr.warmOak)
      fPut(bx, 0.48, frontFaceZ - 0.08, bayW - 0.5, 0.32, 0.24, 0x456e38, solid, detail)
    }
    fPut(0, 3.02, frontFaceZ - 0.02, frontSpan - 0.2, 0.18, 0.18, 0xc8955c, pbr.warmOak)
    fPut(0, H - 0.48, frontFaceZ - 0.02, signW + 0.18, signH + 0.1, 0.12, 0x6b3e2a, pbr.walnut)
    fStamp(panelId, 0, H - 0.48, frontFaceZ + 0.065, signW, signH)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.3, venue.d + 0.3)
    return
  }

  // ---- Kyo-Ryori & Unagi Minokichi: Kyoto cream plaster, maroon-crest noren & bamboo shoji (minokichi_facade_04.jpg!) ----
  if (venue.style === 'minokichi') {
    const doorW = 3.1
    fPut(0, 1.38, bodyFront + 0.08, doorW, 2.65, 0.08, 0xffe8bc, glow, detail)
    // Bamboo-lattice shoji sliding frame flanking entrance
    for (let k = -4; k <= 4; k++) {
      fPut(k * 0.32, 1.38, bodyFront + 0.15, 0.04, 2.55, 0.05, 0xd4b27c, pbr.warmOak, detail)
    }
    // Signature off-white linen noren with maroon crest & '美濃吉'
    atlas.addPanel('f13_minokichi_noren', doorW, 1.12, drawMinokichiNoren, { texts: ['美濃吉'] })
    fPut(0, 2.58, frontFaceZ - 0.06, doorW + 0.3, 0.055, 0.055, 0x8a6434, pbr.warmOak, detail)
    fStamp('f13_minokichi_noren', 0, 1.98, frontFaceZ - 0.02, doorW - 0.08, 1.1)
    // Glowing vertical backlit plaster plaque & wooden menu lectern left of entrance
    fPut(-doorW * 0.5 - 1.35, 1.72, bodyFront + 0.12, 0.72, 1.05, 0.1, 0xfff6e4, glow, detail)
    fPut(-doorW * 0.5 - 1.35, 0.62, frontFaceZ - 0.08, 0.76, 1.1, 0.3, 0xc89a64, pbr.warmOak, detail)
    fPut(0, H - 0.52, bodyFront + 0.1, signW + 0.14, signH + 0.1, 0.1, 0x4a221c, steel)
    fStamp(panelId, 0, H - 0.52, bodyFront + 0.175, signW, signH)
    contact(b, venue.u, 0.008, venue.v, venue.w + 0.3, venue.d + 0.3)
    return
  }

  // ---- Matsuya (Wagyu), Saikabo (Korean), Sushi Awabi (Hinoki Sushi) ----
  const doorW = Math.min(2.6, frontSpan * 0.3)
  fPut(0, 1.32, bodyFront + 0.08, doorW, 2.5, 0.08, 0xffe4b2, glow, detail)
  fPut(0, 1.32, bodyFront + 0.14, doorW, 2.54, 0.03, 0xc8dce2, pbr.clearGlass)
  // Vertical cedar/hinoki louver screens flanking entrance
  const louverInk = venue.style === 'sushiAwabi' ? 0xe0c492 : 0x5c3c24
  const louverMat = venue.style === 'sushiAwabi' ? pbr.warmOak : pbr.walnut
  for (const s of [-1, 1] as const) {
    for (let k = 0; k < 5; k++) {
      const lx = s * (doorW * 0.5 + 0.35 + k * 0.32)
      if (Math.abs(lx) > frontSpan * 0.46) continue
      fPut(lx, 1.5, frontFaceZ - 0.06, 0.06, 2.85, 0.08, louverInk, louverMat, detail)
    }
  }
  if (venue.norenText) {
    const nId = `f13_noren_${venue.id}`
    const nBg = venue.style === 'sushiAwabi' ? '#1e304c' : venue.style === 'matsuya' ? '#241c18' : '#7a2b22'
    atlas.addPanel(
      nId,
      doorW,
      0.78,
      (c, pw, ph) => drawNorenPanel(c, pw, ph, venue.norenText!, nBg, '#fbf5e8', '#d4b472'),
      { texts: [venue.norenText] },
    )
    fStamp(nId, 0, 2.15, frontFaceZ + 0.01, doorW - 0.1, 0.74)
  }
  fPut(0, H - 0.52, bodyFront + 0.1, signW + 0.14, signH + 0.1, 0.1, darkBronze, steel)
  fStamp(panelId, 0, H - 0.52, bodyFront + 0.175, signW, signH)
  contact(b, venue.u, 0.008, venue.v, venue.w + 0.3, venue.d + 0.3)
}

function build13fShellAndCourtyardGlass(
  b: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  ceilH: number,
) {
  atlas.addPanel('f13_jr_sky', 12, 3.2, drawJrNightSkyline, { pxPerMeter: 48 })
  atlas.addPanel('f13_rooftop_closed_notice', 1.45, 0.88, drawWinterClosedNotice, {
    texts: ['屋上広場 冬季夜間閉場中', '10:00–18:00', 'Rooftop Plaza Closed for Winter Evening'],
  })

  // Edges of HANKYU_13F_INDOOR_OUTLINE_UV:
  //   11: [-12.0, 12.0] -> [-12.0, 88.5]  (East courtyard glass wall)
  //   12: [-12.0, 88.5] -> [-40.5, 88.5]  (South courtyard glass wall)
  //   13: [-40.5, 88.5] -> [-40.5, 54.0]  (West courtyard glass wall)
  wallRuns(HANKYU_13F_INDOOR_OUTLINE_UV as Point[], (cx, cz, yaw, len, edgeIdx) => {
    const place = (
      along: number,
      yMid: number,
      inward: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      mat: T.Material,
      target = b,
    ) => {
      const [u, v] = localPoint(cx, cz, yaw, along, inward)
      target.block(u, yMid, v, W, H, D, ink, mat, yaw)
    }

    // ---- Crystal-Clear Full-Height Courtyard Glass Walls (strictly OUTSIDE walkable 13F by +0.18 m!) ----
    if (edgeIdx === 11 || edgeIdx === 12 || edgeIdx === 13) {
      const off = 0.18 // strictly on courtyard side -> zero floor protrusion!
      const glassH = ceilH - 0.56
      const glassMidY = 0.34 + glassH * 0.5
      // Low cream-stone window sill curb + sleek upper transom header
      place(0, 0.17, off, len + 0.36, 0.34, 0.18, marbleWarm, pbr.champagneLimestone)
      place(0, ceilH - 0.11, off, len + 0.36, 0.22, 0.2, marbleWarm, pbr.champagneLimestone)
      // Full-height crystal-clear architectural glazing
      place(0, glassMidY, off, len + 0.28, glassH, 0.04, 0xcbe4ec, pbr.clearGlass)
      // Locked Winter-Closed Courtyard Glass Door Bay + Polite Bilingual Notice Plaque!
      const doorAlong = edgeIdx === 11 ? 0.75 : edgeIdx === 12 ? 0.25 : 0.75 // near E mid (v≈51), S mid (u≈-26.5), W south (v≈72)
      // Vertical brushed-bronze / charcoal curtain mullions every ~2.5 m (skip mullions intersecting door bay)
      const divs = Math.max(4, Math.round(len / 2.5))
      for (let k = 0; k <= divs; k++) {
        const a = -len * 0.5 + (len * k) / divs
        if (Math.abs(a - doorAlong) < 1.18) continue
        place(a, glassMidY, off, 0.08, glassH + 0.04, 0.12, 0x3b3835, steel, detail)
      }
      // Subtle recessed warm ceiling-edge light along indoor top edge
      place(0, ceilH - 0.18, 0.04, Math.max(0.5, len - 0.6), 0.035, 0.035, warm, glow, detail)

      const [du, dv] = localPoint(cx, cz, yaw, doorAlong, off)
      detail.block(du, 1.38, dv, 2.2, 2.66, 0.1, champagneGold, steel, yaw)
      for (const s of [-1.14, 1.14]) {
        place(doorAlong + s, 1.38, off, 0.08, 2.7, 0.12, 0x3b3835, steel, detail)
      }
      // Twin brushed-steel door pull handles cleanly below the notice plaque (y ∈ [0.68, 1.24])
      for (const s of [-0.14, 0.14]) {
        const [hu, hv] = localPoint(cx, cz, yaw, doorAlong + s, off - 0.07)
        detail.block(hu, 0.96, hv, 0.04, 0.56, 0.04, satinSteel, steel, yaw)
      }
      // Polite Bilingual Notice facing INWARD toward the player cleanly above the handles (y ∈ [1.44, 2.32])
      const [nu, nv] = localPoint(cx, cz, yaw, doorAlong, off - 0.065)
      atlas.stamp('f13_rooftop_closed_notice', nu, 1.88, nv, yaw + pi)
      return
    }

    // ---- Edge 1: West JR-Side Window Bay ----
    if (edgeIdx === 1) {
      const tStart = Math.hypot(HANKYU_JR_WINDOW_BAY.fromUV[0] - -61.5, HANKYU_JR_WINDOW_BAY.fromUV[1] - 62.0)
      const tEnd = tStart + HANKYU_JR_WINDOW_BAY.width
      const half = len * 0.5
      const winStart = tStart - half
      const winEnd = tEnd - half
      const nLen = winStart - -half
      if (nLen > 0.2) place(-half + nLen * 0.5, ceilH * 0.5, 0.2, nLen, ceilH, 0.24, creamPlaster, pbr.champagneLimestone)
      const sLen = half - winEnd
      if (sLen > 0.2) place(winEnd + sLen * 0.5, ceilH * 0.5, 0.2, sLen, ceilH, 0.24, creamPlaster, pbr.champagneLimestone)
      const wMid = (winStart + winEnd) * 0.5
      const wSpan = winEnd - winStart
      const glassH = ceilH - 0.84
      const glassMidY = 0.44 + glassH * 0.5
      place(wMid, 0.22, 0.2, wSpan, 0.44, 0.24, marbleWarm, pbr.champagneLimestone)
      place(wMid, ceilH - 0.2, 0.2, wSpan, 0.4, 0.24, creamPlaster, pbr.champagneLimestone)
      place(wMid, glassMidY, 0.2, wSpan, glassH, 0.045, 0xb8d4e0, pbr.clearGlass)
      const [bx, bz] = localPoint(cx, cz, yaw, wMid, 0.44)
      atlas.stamp('f13_jr_sky', bx, glassMidY, bz, yaw + pi, { w: wSpan, h: glassH })
      return
    }

    // ---- Solid Outer Perimeter Walls (strictly OUTSIDE outline at inward = +0.20, depth = 0.24) ----
    // Trim reflex corner [7.0, 93.8] on edge 8/9 by 0.08 m so zero inward bleed!
    const trim = edgeIdx === 8 || edgeIdx === 9 ? 0.08 : 0
    const effLen = Math.max(0.2, len - trim)
    place(0, 0.12, 0.2, effLen, 0.24, 0.24, slateDark, steel)
    place(0, ceilH * 0.5 + 0.04, 0.21, effLen, ceilH - 0.42, 0.24, creamPlaster, pbr.champagneLimestone)
    place(0, ceilH - 0.08, 0.2, effLen, 0.18, 0.24, 0xf2ecdf, pbr.matteWhiteCeiling)
    place(0, ceilH - 0.2, 0.05, Math.max(0.5, effLen - 0.5), 0.04, 0.04, warm, glow, detail)
  })
}

// ============================================================================
// 4. 13F Visual-Only Winter-Closed Open-Air Rooftop Plaza (屋上広場)
//    Strictly INSIDE HANKYU_13F_ROOFTOP_DECK_UV (0 overlap with indoor 13F!)
//    Features: Solid Deck, Artificial Turf Lawn, Timber Boardwalk, Stone
//    Bollards, Octagonal Silver-Faceted Diamond Hall, North Wooden Stage,
//    Vermilion Torii & Inari Shrine, and Courtyard Parapet Joining y=64.22!
// ============================================================================

function drawInariToriiPlaque(c: Ink, w: number, h: number) {
  c.fillStyle = '#c89b3c'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#241a10'
  c.fillRect(w * 0.12, h * 0.08, w * 0.76, h * 0.84)
  c.strokeStyle = '#f2d276'
  c.lineWidth = Math.max(2, Math.round(w * 0.04))
  c.strokeRect(w * 0.15, h * 0.1, w * 0.7, h * 0.8)
  const chars = ['稲', '荷', '大', '明', '神']
  for (let i = 0; i < chars.length; i++) {
    label(c, chars[i], w * 0.5, h * (0.2 + i * 0.15), h * 0.135, '#f9e08a', 820, 'center', w * 0.65)
  }
}

function build13fVisualRooftopPlaza(
  b: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  flora: ReturnType<typeof greeneryKit>,
) {
  // Coordinates are in arcade-local frame at world y = 56.0 (so localY = worldY - 56.0)
  // Deck sits at world y = 55.96 (localY = -0.04), underside cap at world y = 55.88 (above 55.60 atrium roof!)

  // 1. Solid Rooftop Paved Deck Slab & Underside Seal
  b.block(
    0,
    -0.04,
    0,
    1,
    1,
    1,
    0xdfd5c2,
    pbr.champagneLimestone,
    0,
    -halfPi,
    0,
    makeUpShapeUV(HANKYU_13F_ROOFTOP_DECK_UV, [], 2.6),
  )
  b.block(
    0,
    -0.12,
    0,
    1,
    1,
    1,
    0x48443f,
    pbr.darkCharcoalFrame,
    0,
    halfPi,
    0,
    makeDownShapeUV(HANKYU_13F_ROOFTOP_DECK_UV, [], 4.0),
  )

  // 2. Lush Green Artificial Turf Lawn (人工芝) with Subtle Mowing Stripes (y = 56.01 -> localY = +0.01)
  const turfRing: Point[] = [
    [-37.4, 34.8],
    [-15.2, 34.8],
    [-15.2, 84.6],
    [-37.4, 84.6],
  ]
  b.block(0, 0.01, 0, 1, 1, 1, 0x3b6e35, solid, 0, -halfPi, 0, makeUpShapeUV(turfRing, [], 4.0))
  for (let tv = 37.5; tv <= 82.0; tv += 4.8) {
    b.block(-26.3, 0.02, tv, 21.8, 0.012, 2.2, 0x457d3d, solid)
  }

  // 3. Warm Timber Perimeter Boardwalk (East, South & West courtyard edges right outside indoor glass!)
  b.block(-13.6, 0.016, 51.0, 2.6, 0.024, 72.0, 0xc99c6d, pbr.warmOak) // East boardwalk
  b.block(-26.25, 0.016, 86.5, 27.6, 0.024, 3.2, 0xc99c6d, pbr.warmOak) // South boardwalk
  b.block(-38.9, 0.016, 61.0, 2.5, 0.024, 53.0, 0xc99c6d, pbr.warmOak) // West boardwalk

  // 4. Illuminated Low Architectural Stone Bollards along Boardwalk Perimeter (warm 2700K winter evening glow!)
  const bollardPoints: readonly (readonly [number, number])[] = [
    [-15.0, 22.0],
    [-15.0, 31.0],
    [-15.0, 41.0],
    [-15.0, 51.0],
    [-15.0, 61.0],
    [-15.0, 71.0],
    [-15.0, 81.0],
    [-18.0, 84.8],
    [-23.5, 84.8],
    [-29.0, 84.8],
    [-34.5, 84.8],
    [-37.5, 79.0],
    [-37.5, 69.0],
    [-37.5, 59.0],
    [-37.5, 49.0],
    [-37.5, 39.0],
  ]
  for (const [bu, bv] of bollardPoints) {
    b.block(bu, 0.34, bv, 0.24, 0.68, 0.24, 0x3b3835, pbr.darkCharcoalFrame)
    b.block(bu, 0.54, bv, 0.255, 0.14, 0.255, 0xffd282, glow)
    detail.block(bu, 0.7, bv, 0.28, 0.05, 0.28, 0x262628, steel)
  }

  // 5. Iconic Octagonal Silver-Faceted 'Diamond Hall' (ダイヤモンドホール) at (-29.0, 50.0)
  //    Faithful to 13f_rooftop_diamond_hall_02.jpg: r = 7.2 m, h = 6.8 m (world y = 56.0..62.8)!
  const dhU = -29.0
  const dhV = 50.0
  const dhR = 7.2
  const dhH = 6.8
  // Tan stone circular plaza base pad around Diamond Hall
  b.block(dhU, 0.028, dhV, dhR * 2.28, 0.036, dhR * 2.28, 0xe2d5be, pbr.champagneLimestone, 0, 0, 0, drumGeo)
  // Main 8-sided chamfered silver-aluminum body (rotated pi/8 so flat faces align cleanly to E/W/N/S!)
  b.block(dhU, dhH * 0.5, dhV, dhR * 2, dhH, dhR * 2, 0xd8d5ce, pbr.brushedAluminum, pi / 8, 0, 0, octGeo)
  // Overhanging silver circular roof fascia cap & recessed dark shadow collar
  b.block(dhU, dhH - 0.18, dhV, dhR * 1.94, 0.32, dhR * 1.94, 0x2c2f34, steel, 0, 0, 0, drumGeo)
  b.block(dhU, dhH + 0.16, dhV, dhR * 2.12, 0.38, dhR * 2.12, 0xcfd1d2, pbr.brushedAluminum, 0, 0, 0, drumGeo)
  // Subtle recessed architectural uplight ring under eaves
  detail.block(dhU, dhH - 0.02, dhV, dhR * 1.98, 0.05, dhR * 1.98, 0xffe4b2, glow, 0, 0, 0, drumGeo)

  // Illuminated Vertical Glass Lantern Slits at the 8 chamfered vertices + Diamond-Facet Triangulation Mullions!
  for (let i = 0; i < 8; i++) {
    const a0 = pi / 8 + (i * pi) / 4
    const a1 = pi / 8 + ((i + 1) * pi) / 4
    const am = (a0 + a1) * 0.5
    const x0 = dhU + Math.cos(a0) * (dhR + 0.03)
    const z0 = dhV + Math.sin(a0) * (dhR + 0.03)
    const x1 = dhU + Math.cos(a1) * (dhR + 0.03)
    const z1 = dhV + Math.sin(a1) * (dhR + 0.03)
    const xm = (x0 + x1) * 0.5
    const zm = (z0 + z1) * 0.5
    // Illuminated vertical glass lantern slit at each octagonal corner
    b.block(x0, dhH * 0.5, z0, 0.18, dhH - 0.7, 0.18, 0xffe8bc, glow, -a0)
    // Crisscrossing dark-charcoal diamond panel seam mullions across every octagonal face (diamond_hall_02.jpg!)
    detail.pipe(x0, 0.2, z0, xm, dhH * 0.5, zm, 0.045, 0x3b3e42, steel)
    detail.pipe(x1, 0.2, z1, xm, dhH * 0.5, zm, 0.045, 0x3b3e42, steel)
    detail.pipe(x0, dhH - 0.35, z0, xm, dhH * 0.5, zm, 0.045, 0x3b3e42, steel)
    detail.pipe(x1, dhH - 0.35, z1, xm, dhH * 0.5, zm, 0.045, 0x3b3e42, steel)
    detail.pipe(x0, dhH * 0.5, z0, x1, dhH * 0.5, z1, 0.04, 0x3b3e42, steel)
  }

  // Signature East-Facing Hexagonal Gold-Framed Oculus Window & Glazed Entrance Doors (facing Al Pompiere!)
  const faceDist = dhR * Math.cos(pi / 8) // 6.65 m
  const eastX = dhU + faceDist
  b.block(eastX + 0.08, 3.85, dhV, 0.24, 1.85, 1.35, champagneGold, pbr.brushedBronze)
  b.block(eastX + 0.18, 3.85, dhV, 0.12, 1.48, 0.96, 0xffecc0, glow)
  // Glazed double entry doors with slender dark-bronze mullion & canopy hood
  b.block(eastX + 0.06, 1.25, dhV, 0.22, 2.45, 3.2, 0xffe6b8, glow)
  b.block(eastX + 0.16, 1.25, dhV, 0.06, 2.5, 3.3, 0xbcd4dc, pbr.clearGlass)
  b.block(eastX + 0.26, 2.52, dhV, 0.58, 0.14, 3.7, 0xd8d6d0, pbr.brushedAluminum)
  // Conical cypress trees flanking the Diamond Hall entrance in low stone curbs (diamond_hall_02.jpg!)
  for (const dz of [-2.4, -1.8, 1.8, 2.4]) {
    detail.block(eastX + 0.55, 0.22, dhV + dz, 0.52, 0.44, 0.52, 0xdfd3be, pbr.travertine)
    detail.block(eastX + 0.55, 1.35, dhV + dz, 0.62, 2.05, 0.62, 0x2f542c, solid, 0, 0, 0, cypressGeo)
  }

  // 6. North Elevated Rooftop Wooden Stage (屋上ステージ, u ∈ [-36.5, -24.5], v ∈ [25.0, 33.5])
  const stgU = -30.5
  const stgV = 29.2
  b.block(stgU, 0.26, stgV, 11.6, 0.52, 7.8, 0xba8b5c, pbr.warmOak)
  b.block(stgU, 0.14, stgV + 4.1, 8.0, 0.28, 0.55, 0xc99c6d, pbr.warmOak)
  detail.block(stgU, 0.08, stgV + 4.4, 7.8, 0.04, 0.04, 0xffd284, glow)
  // Dark-charcoal rear acoustic timber-slat stage canopy frame
  for (const su of [-35.8, -32.2, -28.8, -25.2]) {
    b.block(su, 2.05, stgV - 3.4, 0.2, 3.2, 0.2, 0x2c2f34, steel)
  }
  b.block(stgU, 3.65, stgV - 3.0, 11.4, 0.22, 1.4, 0x35383e, steel)
  detail.block(stgU, 3.5, stgV - 2.6, 10.6, 0.04, 0.06, 0xffe2a8, glow)

  // 7. Iconic Vermilion Torii Gate & 'Inari Shrine' (稲荷神社) on NE Turf Edge at (-18.0, 32.0)
  //    Faithful to 13f_rooftop_inari_shrine_04.jpg — facing South (+v) toward lawn & glass gallery!
  const shU = -18.0
  const shV = 32.0
  // Grey granite paved shrine approach & dark gravel surround
  b.block(shU, 0.03, shV - 1.6, 4.6, 0.05, 5.4, 0x767a80, solid)
  b.block(shU, 0.045, shV - 0.6, 1.55, 0.06, 3.8, 0xcac6be, pbr.champagneLimestone)
  // Vermilion Myojin Torii Gate at v = shV + 0.55 (span = 2.6 m, h = 3.35 m)
  const tV = shV + 0.55
  const tHalf = 1.28
  for (const s of [-1, 1] as const) {
    const pu = shU + s * tHalf
    // Granite square pillar base block + black sleeve + vermilion column shaft
    b.block(pu, 0.22, tV, 0.44, 0.44, 0.44, 0xbfc2c4, pbr.champagneLimestone)
    b.block(pu, 0.66, tV, 0.26, 0.46, 0.26, lacquerBlack, steel, 0, 0, 0, drumGeo)
    b.block(pu, 1.98, tV, 0.22, 2.24, 0.22, vermilion, solid, 0, 0, 0, drumGeo)
  }
  // Nuki tie-beam, central strut, vermilion shimaki & black sweeping Myojin kasagi cap
  b.block(shU, 2.58, tV, 3.45, 0.16, 0.14, vermilion, solid)
  b.block(shU, 2.86, tV, 0.18, 0.44, 0.16, vermilionDark, solid)
  b.block(shU, 3.12, tV, 3.85, 0.16, 0.26, vermilion, solid)
  b.block(shU, 3.26, tV, 4.15, 0.15, 0.34, lacquerBlack, steel)
  for (const s of [-1, 1] as const) {
    b.block(shU + s * 2.15, 3.33, tV, 0.42, 0.14, 0.34, lacquerBlack, steel, 0, 0, s * 0.25)
  }
  // Gilded Inari Shrine Plaque ('稲荷大明神') facing South (+v)
  atlas.addPanel('f13_inari_plaque', 0.46, 0.72, drawInariToriiPlaque, { texts: ['稲荷大明神'] })
  b.block(shU, 2.88, tV + 0.09, 0.5, 0.76, 0.05, champagneGold, pbr.brushedBronze)
  atlas.stamp('f13_inari_plaque', shU, 2.88, tV + 0.13, 0)
  // Hanging white paper Shide zig-zag talismans under the lower tie beam (nuki)
  for (const su of [-0.72, -0.24, 0.24, 0.72]) {
    detail.block(shU + su, 2.34, tV, 0.11, 0.28, 0.025, 0xfaf8f2, solid, 0, 0, 0.18)
  }
  // Granite Sanctuary Pedestal & Miniature Hinoki Honden Shrine behind Torii (v = shV - 2.2)
  const hV = shV - 2.2
  b.block(shU, 0.55, hV, 2.1, 1.1, 1.8, 0xc4c4c0, pbr.champagneLimestone)
  b.block(shU, 1.65, hV, 1.5, 1.12, 1.25, 0xcfa46e, pbr.warmOak)
  detail.block(shU, 1.62, hV + 0.64, 0.58, 0.74, 0.04, 0xffe4a8, glow)
  b.block(shU, 2.36, hV + 0.08, 2.15, 0.22, 1.9, 0x454a48, steel)
  b.block(shU, 2.6, hV + 0.04, 1.9, 0.36, 1.35, 0x353a38, steel)
  // Vermilion Tamagaki Fence & Twin Warm Stone Lanterns (石灯籠)
  for (const s of [-1, 1] as const) {
    const fu = shU + s * 2.1
    b.block(fu, 0.52, shV - 1.6, 0.09, 0.96, 4.4, vermilion, solid)
    // Stone lantern flanking shrine approach with glowing amber paper core
    const lu = shU + s * 1.38
    const lv = shV - 0.85
    b.block(lu, 0.52, lv, 0.22, 1.0, 0.22, 0xb8b8b2, pbr.champagneLimestone)
    b.block(lu, 1.14, lv, 0.32, 0.32, 0.32, 0xffd27a, glow)
    b.block(lu, 1.4, lv, 0.52, 0.24, 0.52, 0x9e9e98, solid, pi / 4, 0, 0, coneGeo)
  }
  b.block(shU, 0.52, shV - 3.8, 4.28, 0.96, 0.09, vermilion, solid)

  // 8. Central South Lawn Circular Tree-Planter Ring Bench & Evergreen Groves (plaza_overview_01.jpg!)
  const rng = random(13056)
  // Circular tree planter mound & curved timber bench ring at (-24.5, 73.5)
  const cu = -24.5
  const cv = 73.5
  b.block(cu, 0.22, cv, 4.2, 0.42, 4.2, 0x3b6a34, solid, 0, 0, 0, drumGeo)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * pi * 2
    const bx = cu + Math.cos(a) * 2.35
    const bz = cv + Math.sin(a) * 2.35
    b.block(bx, 0.44, bz, 0.96, 0.08, 0.52, 0x9b7a58, pbr.walnut, -a + halfPi)
  }
  // Quiet winter evergreen trees (NO fairy lights — authentic Hankyu winter non-illuminated rooftop!)
  const treeCoords: readonly (readonly [number, number, number, number])[] = [
    [cu, cv, 0, 0.85],
    [-16.4, 21.5, 1, 0.72],
    [-15.8, 28.5, 2, 0.68],
    [-15.8, 36.5, 3, 0.7],
    [-21.2, 31.2, 0, 0.66],
    [-37.8, 36.5, 2, 0.76],
    [-37.8, 63.5, 1, 0.74],
    [-37.6, 81.5, 3, 0.78],
    [-17.2, 81.5, 0, 0.76],
  ]
  for (const [tu, tv, kind, sc] of treeCoords) {
    const yaw = rng() * pi * 2
    b.block(tu, 0.36, tv, sc * 0.82, sc, sc * 0.82, 0x9cb882, flora.mat, yaw, 0, 0, flora.trees[kind])
  }
  // Raised champagne-limestone perimeter planter beds with evergreen shrubbery
  const planters: readonly (readonly [number, number, number, number])[] = [
    [-38.0, 74.0, 1.4, 8.5],
    [-16.4, 68.0, 1.4, 8.0],
    [-16.4, 44.0, 1.4, 7.5],
    [-26.5, 83.4, 9.5, 1.3],
  ]
  for (const [pu, pv, pw, pd] of planters) {
    b.block(pu, 0.24, pv, pw, 0.44, pd, 0xdfd6c5, pbr.champagneLimestone)
    b.block(pu, 0.48, pv, pw - 0.2, 0.06, pd - 0.2, 0x3b3126, solid)
    const count = Math.max(3, Math.round(Math.max(pw, pd) / 1.4))
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count - 0.5
      const su = pw >= pd ? pu + t * (pw - 0.9) : pu
      const sv = pd > pw ? pv + t * (pd - 0.9) : pv
      detail.block(su, 0.52, sv, 0.92, 0.72, 0.92, k % 2 ? 0x7ea45c : 0x64884a, flora.mat, rng() * pi * 2, 0, 0, flora.shrubbery)
    }
  }

  // 9. Crisp Courtyard Stone/Glass Surround Parapet Coping (y = 60.20..64.26 -> localY = 4.20..8.26)
  //    Seamlessly joins flagshipTower.ts podium roof cutout (world y = 64.22) with TRUE OPEN NIGHT SKY overhead!
  //    - Along East [-12,12]->[-12,88.5], South [-12,88.5]->[-40.5,88.5], SW [-40.5,88.5]->[-40.5,54]:
  //      sits cleanly ABOVE the 13F indoor glass corridor roof (localY = 4.20..8.26)!
  //    - Along NW [-40.5,54]->[-40.5,24] & North diagonal [-40.5,24]->[-12,12]:
  //      rises FULL-HEIGHT from deck (localY = -0.04..8.26) so ZERO gap leaks into hollow podium shell!
  const addCourtyardParapet = (
    ax: number,
    az: number,
    bx: number,
    bz: number,
    yLo: number,
    yHi: number,
    outDirX: number,
    outDirZ: number,
  ) => {
    const dx = bx - ax
    const dz = bz - az
    const len = Math.hypot(dx, dz)
    const yaw = Math.atan2(-dz, dx)
    const t = 0.36
    const cx = (ax + bx) * 0.5 + outDirX * (t * 0.5)
    const cz = (az + bz) * 0.5 + outDirZ * (t * 0.5)
    const h = yHi - yLo
    const yMid = (yLo + yHi) * 0.5
    // Warm cream-sandstone parapet wall (matching 13f_rooftop_plaza_overview_01.jpg!)
    b.block(cx, yMid, cz, len + 0.4, h, t, 0xe4d7c2, pbr.champagneLimestone, yaw)
    // Brushed bronze top coping cap seamlessly meeting flagshipTower.ts roof at y = 64.22 (localY = 8.22)
    b.block(cx, yHi + 0.04, cz, len + 0.46, 0.14, t + 0.12, 0x6b6058, steel, yaw)
    // Subtle recessed horizontal stone cornice reveal & warm architectural wash band at localY = 4.35
    detail.block(
      (ax + bx) * 0.5 - outDirX * 0.02,
      4.32,
      (az + bz) * 0.5 - outDirZ * 0.02,
      len - 0.3,
      0.06,
      0.06,
      0xffe0a4,
      glow,
      yaw,
    )
  }

  // East above Al Pompiere / TIERRA glass corridor (outward = +u)
  addCourtyardParapet(-12.0, 12.0, -12.0, 88.5, 4.2, 8.26, 1, 0)
  // South above Pine Piles / South glass corridor (outward = +v)
  addCourtyardParapet(-12.0, 88.5, -40.5, 88.5, 4.2, 8.26, 0, 1)
  // SW above JR Lift West glass corridor (outward = -u)
  addCourtyardParapet(-40.5, 88.5, -40.5, 54.0, 4.2, 8.26, -1, 0)
  // NW full-height deck-to-roof parapet wall behind Diamond Hall (outward = -u)
  addCourtyardParapet(-40.5, 54.0, -40.5, 24.0, -0.04, 8.26, -1, 0)
  // North diagonal full-height deck-to-roof parapet wall behind Wooden Stage & Inari Shrine
  {
    const ndu = -12.0 - -40.5 // +28.5
    const ndv = 12.0 - 24.0 // -12.0
    const nLen = Math.hypot(ndu, ndv)
    // Outward (north-west, outside deck) normal of [-40.5, 24] -> [-12, 12] is (+ndv/nLen, -ndu/nLen) = (-0.388, -0.922)
    addCourtyardParapet(-40.5, 24.0, -12.0, 12.0, -0.04, 8.26, ndv / nLen, -ndu / nLen)
  }
}

function build13F(scene: T.Scene, pbr: OscRetailPbrPalette, flora: ReturnType<typeof greeneryKit>) {
  const ceilH = HANKYU_CEIL_SPECS.F13.localCeilY // 4.20

  // 1. 13F Indoor + Visual Rooftop Main Group (visible whenever p.y >= 26 so neighboring towers & upper floors see it!)
  const mainGroup = new T.Group()
  mainGroup.name = 'Hankyu 13F Dining Gallery & Visual Rooftop Plaza'
  mainGroup.position.set(hankyuSite.x, HANKYU_13F_Y, hankyuSite.z)
  mainGroup.rotation.y = hankyuSite.yaw
  scene.add(mainGroup)

  const detailGroup = new T.Group()
  detailGroup.name = 'Hankyu 13F Dining Detail, Signage & Pine Piles'
  detailGroup.position.set(hankyuSite.x, HANKYU_13F_Y, hankyuSite.z)
  detailGroup.rotation.y = hankyuSite.yaw
  scene.add(detailGroup)

  const b = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const atlas = new OscSignAtlas({
    name: 'Hankyu 13F Dining & Rooftop Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 175,
    theme: 'hankyuDept',
  })

  // 1. Outer perimeter walls & full-height crystal-clear U-shaped courtyard glass walls
  build13fShellAndCourtyardGlass(b, detail, atlas, pbr, ceilH)

  // 2. Seamless U-shaped indoor ceiling (HANKYU_13F_INDOOR_OUTLINE_UV ONLY — Rooftop Plaza stays 100% OPEN SKY!)
  b.block(
    0,
    ceilH,
    0,
    1,
    1,
    1,
    0xf4efe6,
    pbr.matteWhiteCeiling,
    0,
    halfPi,
    0,
    makeDownShapeUV(HANKYU_13F_INDOOR_OUTLINE_UV, [], 4.0),
  )

  // 3. Subtle dark-slate gallery floor runner inlays along glass corridors (localY = 0.014, disjoint from slab!)
  b.block(-9.4, 0.014, 51.0, 4.4, 0.012, 74.0, 0x454950, pbr.darkCharcoalFrame) // East glass gallery
  b.block(-26.0, 0.014, 94.8, 30.0, 0.012, 3.8, 0x454950, pbr.darkCharcoalFrame) // South Pine Piles corridor

  // 4. All 6 verified 2026-12-15 restaurants + 1929 Pine Piles + 15F Twin Towers North Portal + Restrooms
  for (const venue of hankyu13fVenues) {
    build13fVenue(b, detail, atlas, pbr, venue)
  }

  // 5. Courtyard-View Bistro Tables & Stone Gallery Viewing Benches
  for (const tbl of hankyuTopTables) {
    if (tbl.y === HANKYU_13F_Y) buildTopTable(b, detail, pbr, tbl)
  }
  for (const bench of hankyuTopBenches) {
    if (bench.y === HANKYU_13F_Y) buildTopBench(b, detail, pbr, bench)
  }

  // 6. Recessed indoor ceiling spotlight grid (strictly inside U-shaped indoor outline!)
  for (let u = -60; u <= 10; u += 4.8) {
    for (let v = 14; v <= 146; v += 4.8) {
      // Quick bounds inside U-shape (skip rooftop courtyard [-40.5,-12] x [12,88.5])
      const inEast = u >= -11.2 && u <= 6.2 && v >= 13.0 && v <= 92.5
      const inWest = u >= -59.5 && u <= -41.5 && v >= 55.5 && v <= 92.5
      const inSouth = u >= -38.0 && u <= 10.5 && v >= 89.8 && v <= 144.0
      if (!inEast && !inWest && !inSouth) continue
      // Skip directly over 12F->13F arriving escalator well
      if (u >= -17.5 && u <= -4.5 && v >= 89.2 && v <= 94.0) continue
      detail.block(u, ceilH - 0.025, v, 0.22, 0.02, 0.22, darkBronze, steel, 0, 0, 0, drumGeo)
      detail.block(u, ceilH - 0.045, v, 0.16, 0.016, 0.16, 0xffe8bc, glow, 0, 0, 0, drumGeo)
    }
  }

  // 7. Overhead hanging wayfinding signs (strictly clear of head height, localY = 3.38)
  umedaHangingSign(detail, {
    x: -42.6,
    y: 3.38,
    z: 61.0,
    w: 3.5,
    h: 0.62,
    rot: halfPi,
    ceilingY: ceilH,
    theme: 'hankyuDept',
    name: 'Hankyu 13F JR-Side Lift Lobby',
    front: {
      jp: 'JR側エレベーター（B2–13F）',
      en: 'JR-Side Elevators (B2–13F)',
      icons: ['elevator'],
      arrow: 'up',
    },
    back: {
      jp: '13F 祝祭ダイニング・屋上広場回廊',
      en: '13F Dining · Rooftop Gallery',
      floor: '13F',
      arrow: 'up',
    },
  })
  umedaHangingSign(detail, {
    x: -3.2,
    y: 3.38,
    z: 91.5,
    w: 3.6,
    h: 0.62,
    rot: halfPi,
    ceilingY: ceilH,
    theme: 'hankyuDept',
    name: 'Hankyu 13F Escalator Down to 12F',
    front: {
      jp: '12F 祝祭ダイニング（下りエスカレーター）',
      en: '12F Shukusai Dining (Escalator Down)',
      floor: '12F',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
    back: {
      jp: '松屋・アル・ポンピエーレ・TIERRA',
      en: 'Matsuya · Al Pompiere · TIERRA',
      floor: '13F',
      arrow: 'up',
    },
  })
  umedaHangingSign(detail, {
    x: -7.2,
    y: 3.38,
    z: 132.0,
    w: 3.8,
    h: 0.62,
    rot: pi,
    ceilingY: ceilH,
    theme: 'hankyuDept',
    name: 'Hankyu 13F Twin Towers North Transfer Guide',
    front: {
      jp: '15F ツインタワーズ・ノース 連絡通路',
      en: '15F Twin Towers North Transfer',
      floor: '15F',
      arrow: 'up',
    },
    back: {
      jp: '美濃吉・妻家房・すし淡鮃・旧本店松杭',
      en: 'Minokichi · Saikabo · Sushi Awabi · Pine Piles',
      floor: '13F',
      arrow: 'up',
    },
  })

  // 8. Rich Visual-Only Open-Air 13F Rooftop Plaza (strictly outside walkable 13F!)
  build13fVisualRooftopPlaza(b, detail, atlas, pbr, flora)

  atlas.flush(detailGroup, 130)
  b.finish(260)
  detail.finish(115)

  // Extended vista visibility for open-air 13F Rooftop Plaza & Diamond Hall (visible from p.y >= 26 & nearby towers!)
  const updateMain = visibleNear(
    mainGroup,
    (p) => p.y >= 26 && p.x >= -60 && p.x <= 460 && p.z >= -140 && p.z <= 420,
  )
  const updateDetail = visibleNear(
    detailGroup,
    (p) => Math.abs(p.y - HANKYU_13F_Y) < 12.5 && p.x >= 90 && p.x <= 420 && p.z >= -90 && p.z <= 320,
  )
  return (p: Pos) => {
    updateMain(p)
    updateDetail(p)
  }
}

// ============================================================================
// Public Entry Point
// ============================================================================

export function hankyuTopArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const flora = greeneryKit(scene)
  const tick11F = build11F(scene, pbr)
  const tick12F = build12F(scene, pbr)
  const tick13F = build13F(scene, pbr, flora)

  return (p: Pos) => {
    tick11F(p)
    tick12F(p)
    tick13F(p)
  }
}
