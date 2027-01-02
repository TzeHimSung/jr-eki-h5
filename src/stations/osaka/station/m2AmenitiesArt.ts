import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, glow, label, onResetArt, random, steel, warm } from '../../../core/art.ts'
import { Shop } from '../districts/interiors/interiorArt.ts'
import { m2Locker, lockerConsole } from './m2Locker.ts'
import { drinkDisplay } from './drinkDisplay.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { addPlenumBulkhead, addWellCollar, archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import type { Pos } from '../../../core/world.ts'
import { centralHall, crossing, crossingZ, loopArm, mezzanineBanks, mezzanine, northRails, northRise, mezzanineY, sakuraHall, shiotsuruBay, stairOpening } from './jrMezzanine.ts'
import { centralPosters } from '../signage/jrMediaLayout.ts'
import { clockText } from '../rail/rail.ts'
import {
  JR,
  JR_LINES,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  drawPictogram,
  jrSplitBoard,
  signMaterial,
  umedaHangingSign,
} from '../signage/index.ts'
import {
  M2_Y,
  m2LobbyWidth,
  m2SeatPitch,
  vestibules,
  vendingPositions,
  yawOf,
  centralStonePilasters,
  m2Benches,
  m2LockerBanks,
  m2Restrooms,
  m2VendingBanks,
  sakuraBurgundyPiers,
  type M2BenchSpec,
  type M2BurgundyPierSpec,
  type M2RestroomSpec,
  type M2VendingSpec,
} from './m2AmenitiesLayout.ts'

const pi = Math.PI
const halfPi = pi / 2
const darkFrame = 0x262930
const charcoalDado = 0x36383c
const travertine = 0xd8d1c4
const brassGold = 0xb79c63
const burgundy = 0x5c2824
const oak = 0xa78056
const silver = 0xbec3c7
const offWhite = 0xe8e9eb

const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const columnGeo = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const planeGeo = new T.PlaneGeometry()

// ── Procedural Architectural Materials (FrontSide, calibrated world-meter tiling) ──

// Keep the photographed M2 layouts and share the palette's relief and ARM
// maps. Rectangular courses use one aspect correction for all their panels.
function tiledMaterial(
  height: number, meters: number | [width: number, height: number], roughness: number, metalness: number,
  relief: T.MeshStandardMaterial, paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const [tileMeters, tileHeight] = typeof meters === 'number' ? [meters, meters] : meters
  const map = canvas(512, height, paint)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.y = tileMeters / tileHeight
  const { normalMap, roughnessMap, metalnessMap, aoMap } = relief
  const mat = new T.MeshStandardMaterial({ map, roughness, metalness, normalMap, roughnessMap, metalnessMap, aoMap })
  return applyInstancedWorldUv(mat, tileMeters, true)
}

type M2Finishes = {
  gridCeiling: T.MeshStandardMaterial
  travertineWall: T.MeshStandardMaterial
  charcoalRibbedDado: T.MeshStandardMaterial
  whiteCeramicTile: T.MeshStandardMaterial
  carraraMarble: T.MeshStandardMaterial
  checkerboardGranite: T.MeshStandardMaterial
}
let m2Cache: M2Finishes | undefined
onResetArt(() => { m2Cache = undefined })

function m2Finishes(): M2Finishes {
  if (m2Cache) return m2Cache
  const pbr = jrPbr()
  return (m2Cache = {
    gridCeiling: tiledMaterial(
      512, 2.4, 0.72, 0.06, pbr.perforatedMetal,
      (c) => {
        c.fillStyle = '#e8e9eb'
        c.fillRect(0, 0, 512, 512)
        // 4×4 grid = 2.4 m repeat -> exact 600×600 mm acoustic tiles
        c.strokeStyle = '#c5c8cd'
        c.lineWidth = 3
        for (let i = 0; i <= 4; i++) {
          const p = i * 128
          c.beginPath()
          c.moveTo(p, 0)
          c.lineTo(p, 512)
          c.moveTo(0, p)
          c.lineTo(512, p)
          c.stroke()
        }
        // Subtle micro-perforation texture
        c.fillStyle = '#d7d9dd'
        for (let y = 16; y < 512; y += 32) {
          for (let x = 16; x < 512; x += 32) {
            c.fillRect(x, y, 2, 2)
          }
        }
      },
    ),
    travertineWall: tiledMaterial(
      512, [2.6, 1.8], 0.52, 0.05, pbr.honedMarble,
      (c) => {
        const rng = random(4211)
        c.fillStyle = '#d8d1c4'
        c.fillRect(0, 0, 512, 512)
        for (let y = 0; y < 512; y += 6) {
          c.fillStyle = y % 12 === 0 ? '#cec6b866' : '#e3ddd055'
          c.fillRect(0, y, 512, 3)
        }
        for (let i = 0; i < 60; i++) {
          c.fillStyle = rng() > 0.5 ? '#c7bfb144' : '#ebe6db44'
          c.fillRect(rng() * 512, rng() * 512, 30 + rng() * 70, 2)
        }
        // Large stone ashlar joints
        c.strokeStyle = '#ada598'
        c.lineWidth = 2
        for (let y = 0; y <= 512; y += 512 / 3) {
          c.beginPath()
          c.moveTo(0, y)
          c.lineTo(512, y)
          c.stroke()
        }
        for (let x = 0; x <= 512; x += 256) {
          c.beginPath()
          c.moveTo(x, 0)
          c.lineTo(x, 512)
          c.stroke()
        }
      },
    ),
    charcoalRibbedDado: tiledMaterial(
      256, [2.4, 1.044], 0.62, 0.14, pbr.flamedGranite,
      (c) => {
        c.fillStyle = '#36383c'
        c.fillRect(0, 0, 512, 256)
        // Crisp dark horizontal & vertical ribbed stone blocks matching 2026 M2 photos
        for (let x = 0; x < 512; x += 8) {
          c.fillStyle = x % 16 === 0 ? '#2b2d31' : '#43464b'
          c.fillRect(x, 0, 3, 256)
        }
        c.fillStyle = '#24262a'
        for (const y of [0, 84, 168, 250]) c.fillRect(0, y, 512, 4)
        c.fillRect(0, 0, 4, 256)
        c.fillRect(256, 0, 4, 256)
      },
    ),
    // Only the fine etch, not the glass opacity or the marble palette's 2x3 joints.
    whiteCeramicTile: tiledMaterial(
      512, 1.8, 0.34, 0.08, pbr.frostedGlassPbr,
      (c) => {
        c.fillStyle = '#e5e6e4'
        c.fillRect(0, 0, 512, 512)
        c.strokeStyle = '#b4b7b9'
        c.lineWidth = 3
        for (let row = 0; row < 16; row++) {
          const y = row * 32
          c.beginPath()
          c.moveTo(0, y)
          c.lineTo(512, y)
          c.stroke()
          const offset = (row % 2) * 32
          for (let x = offset; x < 512; x += 64) {
            c.beginPath()
            c.moveTo(x, y)
            c.lineTo(x, y + 32)
            c.stroke()
          }
        }
      },
    ),
    carraraMarble: tiledMaterial(
      512, 2.4, 0.24, 0.1, pbr.frostedGlassPbr,
      (c) => {
        const rng = random(11011)
        c.fillStyle = '#d5d7da'
        c.fillRect(0, 0, 512, 512)
        // Soft diagonal Carrara marble veining matching m2_midosuji_11track_stairs_escalator_2023.jpg
        for (let i = 0; i < 36; i++) {
          c.strokeStyle = i % 2 === 0 ? '#b7bcc388' : '#eceef1aa'
          c.lineWidth = 2 + rng() * 6
          c.beginPath()
          const sx = rng() * 512
          const sy = rng() * 512
          c.moveTo(sx, sy)
          c.bezierCurveTo(
            sx + 60 + rng() * 80,
            sy - 40 + rng() * 80,
            sx + 130 + rng() * 80,
            sy + 20 + rng() * 70,
            sx + 220,
            sy - 50 + rng() * 100,
          )
          c.stroke()
        }
        c.strokeStyle = '#aeb2b8'
        c.lineWidth = 2
        for (let p = 0; p <= 512; p += 128) {
          c.beginPath()
          c.moveTo(p, 0)
          c.lineTo(p, 512)
          c.moveTo(0, p)
          c.lineTo(512, p)
          c.stroke()
        }
      },
    ),
    checkerboardGranite: tiledMaterial(
      512, 2.4, 0.3, 0.12, pbr.flamedGranite,
      (c) => {
        c.fillStyle = '#e5e7ea'
        c.fillRect(0, 0, 512, 512)
        // Crisp 45-degree diagonal black-and-white checkerboard granite (m2_midosuji_11track_stairs_escalator_2023.jpg)
        c.save()
        c.translate(256, 256)
        c.rotate(pi / 4)
        const step = 90.51 // 512 / (4 * sqrt(2)) -> seamless periodic tiling!
        for (let gx = -6; gx <= 6; gx++) {
          for (let gz = -6; gz <= 6; gz++) {
            const darkCell = ((gx + gz) & 1) === 0
            c.fillStyle = darkCell ? '#222429' : '#e7e8eb'
            c.fillRect(gx * step, gz * step, step, step)
            c.strokeStyle = '#9aa0a644'
            c.lineWidth = 1.5
            c.strokeRect(gx * step, gz * step, step, step)
          }
        }
        c.restore()
      },
    ),
  })
}

// ── 1. Watertight 600×600 Matte Off-White Grid Ceilings w/ Circular LED Downlights ──

type Rect2D = readonly [x0: number, x1: number, z0: number, z1: number]

function subtract2D(box: Rect2D, hole: Rect2D): Rect2D[] {
  const [x0, x1, z0, z1] = box
  const [hx0, hx1, hz0, hz1] = hole
  if (x1 <= hx0 + 0.02 || x0 >= hx1 - 0.02 || z1 <= hz0 + 0.02 || z0 >= hz1 - 0.02) return [box]
  const out: Rect2D[] = []
  if (x0 < hx0 - 0.02) out.push([x0, hx0, z0, z1])
  if (x1 > hx1 + 0.02) out.push([hx1, x1, z0, z1])
  const mx0 = Math.max(x0, hx0)
  const mx1 = Math.min(x1, hx1)
  if (mx1 - mx0 > 0.04) {
    if (z0 < hz0 - 0.02) out.push([mx0, mx1, z0, hz0])
    if (z1 > hz1 + 0.02) out.push([mx0, mx1, hz1, z1])
  }
  return out
}

// Low change of grade within the mezzanine. Use the same break lines
// as the pedestrian surface, including the falls to the two lift-free
// ends at the bases of escalators 18 and 19.
function northLanding(b: Batch) {
  const { west, left, right, east, divider, front, crest, steps, rear, height } = northRise
  const high = M2_Y + height
  const run = crest - rear
  const z = (crest + rear) * 0.5
  const stoneTint = 0xf4f1eb
  const stoneMat = jrPbr().honedMarble
  b.block((left + right) / 2, high - height / 2, z, right - left, height, run, stoneTint, stoneMat)
  for (const [x, X, rise] of [[west, left, height], [right, east, -height]]) {
    const pitch = Math.atan2(rise, X - x)
    b.block((x + X) / 2, M2_Y + height / 2 - 0.04, z,
      Math.hypot(X - x, rise), 0.08, run, stoneTint, stoneMat, 0, 0, pitch)
  }
  const slope = Math.atan2(height, front - crest)
  b.block((left + divider) / 2, M2_Y + height / 2 - 0.04, (front + crest) / 2,
    divider - left, 0.08, Math.hypot(front - crest, height), stoneTint, stoneMat, 0, slope)
  const halfRun = (steps - crest) * 0.5
  const midX = (divider + right) / 2
  const w = right - divider
  for (const k of [0, 1]) {
    const top = M2_Y + height * (k + 1) / 2
    const edge = steps - k * halfRun
    b.block(midX, top - 0.06, edge - halfRun / 2, w, 0.12, halfRun, stoneTint, stoneMat)
    b.block(midX, top + 0.002, edge - 0.036, w - 0.08, 0.006, 0.06, 0x575655, jrPbr().matteRubber)
    b.block(midX, top - 0.049, edge + 0.003, w - 0.08, 0.028, 0.008, 0xe7b348, jrPbr().paintedSteel)
  }
  for (const [z, y] of [[steps + 0.24, M2_Y], [crest - 0.24, high]]) {
    b.block(midX, y + 0.009, z, w - 0.23, 0.018, 0.3, 0xffffff, jrPbr().tactilePbr)
    for (let i = -14; i <= 14; ++i)
      for (const dz of [-0.096, 0, 0.096])
        b.block(midX + i * 0.102, y + 0.023, z + dz, 0.038, 0.012, 0.038, 0xffffff, jrPbr().tactilePbr)
  }

  for (const [[x0, z0], [x1, z1]] of northRails) {
    const count = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.25)
    for (let i = 0; i <= count; ++i) {
      const x = x0 + (x1 - x0) * i / count
      const z = z0 + (z1 - z0) * i / count
      const y = mezzanineY(x, z)
      b.pipe(x, y, z, x, y + 0.96, z, 0.048, silver, steel)
      b.block(x, y + 0.04, z, 0.083, 0.08, 0.083, darkFrame, steel)
    }
    for (const h of [0.72, 0.96]) {
      b.pipe(x0, mezzanineY(x0, z0) + h, z0, x1, mezzanineY(x1, z1) + h, z1, 0.056, brassGold, steel)
    }
  }
}

function transferSigns(b: Batch) {
  for (const ref of [51, 52, 53, 54, 55, 'north'] as const) {
    const [r] = mezzanineBanks.get(ref)!
    const { x, z } = r.from
    const loop = ref === 55
    const north = ref === 'north'
    const width = r.w * 2 - 0.08
    const gate = ref === 51 ? '桜橋出口' : '中央出口'
    const exit = ref === 51 ? 'Sakurabashi Exit' : 'Central Exit'
    // The two northern landings face the solid end of the fare line.
    // At the Loop Line turn east before passing the 3/4 escalators.
    const turn = north || ref === 52 || loop ? 'right' : 'up'
    const tracks = loop ? '1・2' : north ? '11' : '1–11'
    const dir = Math.atan2(-r.dx, -r.dz)
    umedaHangingSign(b, {
      x: x - r.dx * 0.82, z: z - r.dz * 0.82,
      y: loop ? 2.43 : 2.84, w: width, h: loop ? 0.44 : 0.53,
      rot: dir, ceilingY: loop ? 2.814 : 5.68, theme: 'jrDark',
      name: 'M2 connection ' + ref,
      front: {
        jp: tracks + ' 番のりば' + (loop ? '　大阪環状線' : north ? '　特急' : '　中2階'),
        en: north ? 'Platform 11 · Thunderbird' : 'Platforms ' + tracks + (loop ? ' · Osaka Loop Line' : ' via M2'),
        icons: [r.moving ? 'escalatorUp' : 'stairs'], arrow: 'up',
      },
      back: { jp: gate, en: exit, floor: '1F', arrow: turn, theme: 'jrExit' },
    })
    umedaHangingSign(b, {
      x: r.to.x + r.dx * 0.93, z: r.to.z + r.dz * 0.93, rot: dir + pi,
      y: 5.24, w: width, h: 0.41, ceilingY: 5.66, theme: 'jrExit',
      front: { jp: gate, en: exit, floor: '1F', icons: [r.moving ? 'escalatorDown' : 'stairs'], arrow: 'down' },
      back: { jp: '中2階　のりば案内', en: 'M2 · Platforms', theme: 'jrDark', icons: ['train'] },
      name: 'M2 hall exit ' + ref,
    })
  }
  umedaHangingSign(b, {
    x: -75, y: 5.18, z: crossing.z1 + 1.26, w: 3.6, h: 0.42, rot: pi,
    ceilingY: 5.43, theme: 'jrDark', name: 'Sakurabashi loop spur',
    front: { arrow: 'up', badges: ['O'], jp: '1・2 番のりば　大阪環状線', en: 'Osaka Loop Line · 1 & 2' },
    back: { arrow: 'left', theme: 'jrExit', jp: '桜橋出口', en: 'Sakurabashi Exit' },
  })
}

function platformReveals(b: Batch) {
  const shape = new T.Shape()
  shape.moveTo(-0.5, -0.045)
  shape.lineTo(0.5, 2.955)
  shape.lineTo(0.5, 2.98)
  shape.lineTo(-0.5, 2.98)
  const cheek = new T.ExtrudeGeometry(shape, { depth: 0.068, bevelEnabled: false }).translate(0, 0, -0.034)
  for (const bank of mezzanineBanks.values()) {
    const r = bank[0]
    if (r.from.y !== M2_Y) continue
    const { z0, z1 } = stairOpening(bank)
    const length = Math.abs(r.to.x - r.from.x), direction = Math.sign(r.dx)
    for (const side of [-1, 1]) {
      const z = side < 0 ? z0 : z1, x = (r.from.x + r.to.x) / 2
      b.block(x, M2_Y, z + side * 0.034, length, 1, 1, 0xe3e1d9, archPlasterMat(), direction < 0 ? pi : 0, 0, 0, cheek)
      // The liner stops at the platform slab, below the open
      // part of the platform handrail. Retain the view over the edge.
      b.block(x, r.to.y - 0.086, z, length, 0.104, 0.05, 0x938f87, steel)
      const lens = z - side * 0.025
      b.pipe(r.from.x + direction * 0.12, 5.722, lens,
        r.from.x + direction * (length - 0.82), 5.722, lens, 0.042, 0xfff3d9, glow, true)
    }
  }
}

function buildM2Ceilings(b: Batch) {
  const ceilY = 5.45 // bottom at 5.43 (2.43 m clear above M2 floor y=3.0), hides halls.ts 5.48 fluorescent tubes
  // Only a sign recess, not a second flight: all M2-to-platform
  // inclines start on the rim and climb outwards from the gallery.
  const recesses: Rect2D[] = []
  for (const bank of mezzanineBanks.values()) {
    const r = bank[0]
    const top = r.to.y === M2_Y
    const { x, z } = top ? r.to : r.from
    const dir = top ? 1 : -1
    const w = r.w + 0.52
    if (Math.abs(r.dx) > 0.9) {
      const end = x + dir * 2.54 * r.dx
      // One sign spans both arms of 30 and 31. Two overlapping recesses
      // would put their inner edge trims straight through the lettering.
      const { z0, z1 } = stairOpening(bank, 0.52)
      recesses.push([Math.min(x, end), Math.max(x, end), z0, z1])
    } else {
      const end = z + dir * 2.54 * r.dz
      recesses.push([x - w, x + w, Math.min(z, end), Math.max(z, end)])
    }
  }
  recesses.push([-39.2, -37.1, -42.45, -41.15])

  const paintCorridor = (bounds: Rect2D, holes: readonly Rect2D[]) => {
    let tiles: Rect2D[] = [bounds]
    for (const h of holes) {
      tiles = tiles.flatMap((t) => subtract2D(t, h))
    }
    for (const [x0, x1, z0, z1] of tiles) {
      const w = x1 - x0
      const d = z1 - z0
      if (w < 0.1 || d < 0.1) continue
      const cx = (x0 + x1) * 0.5
      const cz = (z0 + z1) * 0.5
      b.block(cx, ceilY, cz, w, 0.044, d, 0xffffff, m2Finishes().gridCeiling)
      // Circular recessed LED downlights aligned on clean 2.4 m × 3.0 m grid
      for (let lx = Math.ceil((x0 + 0.9) / 2.4) * 2.4; lx < x1 - 0.7; lx += 2.4) {
        for (let lz = Math.ceil((z0 + 1.1) / 3.0) * 3.0; lz < z1 - 0.9; lz += 3.0) {
          b.block(lx, ceilY - 0.028, lz, 0.23, 0.022, 0.23, 0x5c6066, steel, 0, 0, 0, discGeo)
          b.block(lx, ceilY - 0.04, lz, 0.165, 0.014, 0.165, 0xfffdf2, glow, 0, 0, 0, discGeo)
        }
      }
    }
    // Crisp white vertical coffer return skirts sealing the 0.23 m step from ceilY (5.45) up to 5.68,
    // plus finished 600×600 grid ceiling cap at y = 5.68 so raw y = 5.84 slab never shows at any mouth.
    for (const [hx0, hx1, hz0, hz1] of holes) {
      const cx0 = Math.max(bounds[0], hx0)
      const cx1 = Math.min(bounds[1], hx1)
      const cz0 = Math.max(bounds[2], hz0)
      const cz1 = Math.min(bounds[3], hz1)
      if (cx1 <= cx0 + 0.05 || cz1 <= cz0 + 0.05) continue
      b.block((cx0 + cx1) * 0.5, 5.68, (cz0 + cz1) * 0.5, cx1 - cx0, 0.044, cz1 - cz0, 0xffffff, m2Finishes().gridCeiling)
      const hMid = 5.565
      const hSpan = 0.24
      const plaster = archPlasterMat()
      if (cx0 > bounds[0] + 0.05) b.block(cx0, hMid, (cz0 + cz1) * 0.5, 0.04, hSpan, cz1 - cz0, offWhite, plaster)
      if (cx1 < bounds[1] - 0.05) b.block(cx1, hMid, (cz0 + cz1) * 0.5, 0.04, hSpan, cz1 - cz0, offWhite, plaster)
      if (cz0 > bounds[2] + 0.05) b.block((cx0 + cx1) * 0.5, hMid, cz0, Math.max(0.02, cx1 - cx0 - 0.16), hSpan, 0.04, offWhite, plaster)
      if (cz1 < bounds[3] - 0.05) b.block((cx0 + cx1) * 0.5, hMid, cz1, Math.max(0.02, cx1 - cx0 - 0.16), hSpan, 0.04, offWhite, plaster)
    }
  }

  for (const { x0, x1, z0, z1 } of [sakuraHall, centralHall, loopArm]) {
    paintCorridor([x0, x1, z0, z1], recesses)
  }
}

// Seal the exposed 0.186 m vertical interlayer edge between the 1F undercroft
// soffit (y = 2.814) and the M2 deck (y = 3.00) around internal stair/escalator
// well 55 and the overhanging Sakurabashi / Crossing / Loop Arm slab perimeters.
// Uses 256px jrPbr().paintedSteel so the 512px m2Finishes() contract is preserved.
function sealM2WellRims(b: Batch) {
  const rimMat = jrPbr().paintedSteel
  const rimColor = 0x7a756c
  const yLo = 2.81
  const yHi = 3.002

  const bank55 = mezzanineBanks.get(55)?.[0]
  if (bank55) {
    addWellCollar(b, {
      x0: bank55.from.x - bank55.w,
      x1: bank55.from.x + bank55.w,
      z0: Math.min(bank55.from.z, bank55.to.z),
      z1: Math.max(bank55.from.z, bank55.to.z),
      yLo,
      yHi,
      outset: 0.03,
      thickness: 0.08,
      wallColor: rimColor,
      wallMaterial: rimMat,
      trim: false,
    })
  }

  const bank51 = mezzanineBanks.get(51)?.[0]
  const mouth51X0 = bank51 ? bank51.to.x - bank51.w - 0.08 : -109.26
  const mouth51X1 = bank51 ? bank51.to.x + bank51.w + 0.08 : -104.74

  const edge = (x0: number, z0: number, x1: number, z1: number) =>
    addPlenumBulkhead(b, { x0, z0, x1, z1, yLo, yHi, thickness: 0.08, color: rimColor, material: rimMat, trim: false })

  // Sakurabashi M2 outer perimeter rims (clear of stair 51 mouth & transverse crossing)
  edge(sakuraHall.x0, sakuraHall.z1 + 0.04, mouth51X0, sakuraHall.z1 + 0.04)
  edge(mouth51X1, sakuraHall.z1 + 0.04, sakuraHall.x1, sakuraHall.z1 + 0.04)
  edge(sakuraHall.x1 + 0.04, sakuraHall.z0, sakuraHall.x1 + 0.04, crossing.z0)
  edge(sakuraHall.x1 + 0.04, crossing.z1, sakuraHall.x1 + 0.04, sakuraHall.z1)
  edge(sakuraHall.x0 - 0.04, sakuraHall.z0, sakuraHall.x0 - 0.04, sakuraHall.z1)
  edge(sakuraHall.x0, sakuraHall.z0 - 0.04, sakuraHall.x1, sakuraHall.z0 - 0.04)

  // Transverse crossing & Shiotsuru Bay rims
  edge(crossing.x0, crossing.z0 - 0.04, shiotsuruBay.x0, crossing.z0 - 0.04)
  edge(shiotsuruBay.x1, crossing.z0 - 0.04, crossing.x1, crossing.z0 - 0.04)
  edge(crossing.x0, crossing.z1 + 0.04, loopArm.x0, crossing.z1 + 0.04)
  edge(loopArm.x1, crossing.z1 + 0.04, crossing.x1, crossing.z1 + 0.04)
  edge(shiotsuruBay.x0, shiotsuruBay.z0 - 0.04, shiotsuruBay.x1, shiotsuruBay.z0 - 0.04)
  edge(shiotsuruBay.x0 - 0.04, shiotsuruBay.z0, shiotsuruBay.x0 - 0.04, crossing.z0)
  edge(shiotsuruBay.x1 + 0.04, shiotsuruBay.z0, shiotsuruBay.x1 + 0.04, crossing.z0)

  // Sakurabashi Loop Line spur arm rims
  edge(loopArm.x0 - 0.04, loopArm.z0, loopArm.x0 - 0.04, loopArm.z1)
  edge(loopArm.x1 + 0.04, loopArm.z0, loopArm.x1 + 0.04, loopArm.z1)
  edge(loopArm.x0, loopArm.z1 + 0.04, loopArm.x1, loopArm.z1 + 0.04)
}

// ── 2. Travertine Upper Cladding + 1.05 m Charcoal Ribbed Dado + Central White Tile & Brass Rails ──

function wallBand(
  b: Batch,
  axis: 'x' | 'z',
  pos: number,
  inward: 1 | -1,
  a0: number,
  a1: number,
  style: 'travertine' | 'ceramic',
  handrails = false,
) {
  const len = a1 - a0
  if (len < 0.35) return
  const mid = (a0 + a1) * 0.5
  const facePos = pos + inward * 0.105 // 0.027+ m proud of halls.ts liner() (0.078) -> zero z-fighting!
  const dadoH = 1.05
  const upperH = 1.38
  const f = m2Finishes()
  const upperMat = style === 'ceramic' ? f.whiteCeramicTile : f.travertineWall

  if (axis === 'x') {
    b.block(facePos, M2_Y + 0.006 + (dadoH - 0.006) * 0.5, mid, 0.036, dadoH - 0.006, len, 0xffffff, f.charcoalRibbedDado)
    b.block(facePos + inward * 0.012, M2_Y + dadoH, mid, 0.052, 0.032, len, darkFrame, steel)
    b.block(facePos, M2_Y + dadoH + upperH * 0.5, mid, 0.032, upperH, len, 0xffffff, upperMat)
    b.block(facePos + inward * 0.01, M2_Y + dadoH + upperH - 0.01, mid, 0.044, 0.036, len, 0x8f8a82, steel)
    if (handrails) {
      const rx = facePos + inward * 0.085
      for (const ry of [M2_Y + 0.74, M2_Y + 0.96]) {
        b.pipe(rx, ry, a0 + 0.18, rx, ry, a1 - 0.18, 0.042, brassGold, steel)
        const n = Math.max(2, Math.ceil(len / 1.6))
        for (let i = 0; i <= n; i++) {
          const rz = a0 + 0.18 + ((len - 0.36) * i) / n
          b.pipe(rx, ry, rz, facePos + inward * 0.015, ry - 0.04, rz, 0.024, silver, steel)
        }
      }
    }
  } else {
    b.block(mid, M2_Y + 0.006 + (dadoH - 0.006) * 0.5, facePos, len, dadoH - 0.006, 0.036, 0xffffff, f.charcoalRibbedDado)
    b.block(mid, M2_Y + dadoH, facePos + inward * 0.012, len, 0.032, 0.052, darkFrame, steel)
    b.block(mid, M2_Y + dadoH + upperH * 0.5, facePos, len, upperH, 0.032, 0xffffff, upperMat)
    b.block(mid, M2_Y + dadoH + upperH - 0.01, facePos + inward * 0.01, len, 0.036, 0.044, 0x8f8a82, steel)
    if (handrails) {
      const rz = facePos + inward * 0.085
      for (const ry of [M2_Y + 0.74, M2_Y + 0.96]) {
        b.pipe(a0 + 0.18, ry, rz, a1 - 0.18, ry, rz, 0.042, brassGold, steel)
        const n = Math.max(2, Math.ceil(len / 1.6))
        for (let i = 0; i <= n; i++) {
          const rx = a0 + 0.18 + ((len - 0.36) * i) / n
          b.pipe(rx, ry, rz, rx, ry - 0.04, facePos + inward * 0.015, 0.024, silver, steel)
        }
      }
    }
  }
}

function buildM2WallCladding(b: Batch) {
  // Split each return at the actual mouth, not a list of approximate
  // platform Z coordinates. Both stair and belt openings must stay clear.
  type Interval = [number, number]
  function sideWall(bounds: typeof sakuraHall, inward: 1 | -1, exclude: Interval[] = []) {
    const x = inward > 0 ? bounds.x0 : bounds.x1
    for (const r of mezzanine.ramps) {
      const p = r.from.y === M2_Y ? r.from : r.to
      if (Math.abs(p.x - x) < 0.1 && Math.abs(r.dx) > 0.9) exclude.push([p.z - r.w - 0.22, p.z + r.w + 0.22])
    }
    for (const f of [...m2LockerBanks, ...m2Restrooms, ...centralStonePilasters]) {
      if (Math.abs(f.x - x) < f.w / 2 + 0.12) exclude.push([f.z - f.d / 2 - 0.08, f.z + f.d / 2 + 0.08])
    }
    const tiled = bounds === centralHall && inward < 0
    let cursor = bounds.z0 + 0.16
    const band = (z: number) => wallBand(b, 'x', x, inward, cursor, z, tiled ? 'ceramic' : 'travertine', tiled)
    for (const [from, to] of exclude.sort((a, b) => a[0] - b[0])) {
      if (from > cursor) band(from)
      cursor = Math.max(cursor, to)
    }
    band(bounds.z1 - 0.16)
  }
  sideWall(sakuraHall, 1)
  sideWall(sakuraHall, -1, [[crossing.z0 - 0.12, crossing.z1 + 0.12]])
  sideWall(centralHall, 1, [
    [crossing.z0 - 0.12, crossing.z1 + 0.12],
    ...centralPosters.map(({ z, width }): Interval => [z - width / 2 - 0.12, z + width / 2 + 0.12]),
  ])
  sideWall(centralHall, -1)
  sideWall(loopArm, 1)
  sideWall(loopArm, -1)
  const entry = mezzanine.ramps.find((r) => r.to.y === M2_Y && r.to.z === sakuraHall.z1)!
  wallBand(b, 'z', sakuraHall.z0, 1, -112.8, -101.2, 'travertine')
  wallBand(b, 'z', sakuraHall.z1, -1, -112.8, entry.to.x - entry.w - 0.18, 'travertine')
  wallBand(b, 'z', sakuraHall.z1, -1, entry.to.x + entry.w + 0.18, -101.2, 'travertine')
  wallBand(b, 'z', centralHall.z0, 1, -42.8, -29.2, 'ceramic', true)
  wallBand(b, 'z', centralHall.z1, -1, -42.8, -29.2, 'travertine')
  wallBand(b, 'z', loopArm.z1, -1, loopArm.x0 + 0.12, loopArm.x1 - 0.12, 'travertine')
  wallBand(b, 'z', crossing.z0, 1, -79.2, -66.5, 'travertine')
  wallBand(b, 'z', crossing.z1, -1, -83.8, loopArm.x0 - 0.1, 'travertine', true)
  wallBand(b, 'z', crossing.z1, -1, loopArm.x1 + 0.1, -57.5, 'travertine', true)
}

// ── 3. All 3 Paid M2 Restrooms (Dark-Gray Fascia + Accessible Vestibule + Red/Blue Icons) ──

function restroomFasciaMat(r: M2RestroomSpec, worldW: number, worldH: number) {
  return signMaterial(
    `m2-restroom-fascia-${r.id}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#2d3036'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#4c515c'
      c.fillRect(0, h - 5, w, 5)
      const cy = h * 0.5
      let left = h * 0.25
      if (r.kind === 'both' || r.kind === 'women') {
        drawPictogram(c, left + h * 0.34, cy, h * 0.62, 'restroomF', '#e64758', '#2d3036')
        left += h * 0.78
      }
      if (r.kind === 'both' || r.kind === 'men') {
        drawPictogram(c, left + h * 0.34, cy, h * 0.62, 'restroomM', '#4aa3f0', '#2d3036')
        left += h * 0.78
      }
      const right = w - h * 0.45
      const avail = Math.max(80, right - left - 16)
      label(c, r.titleJp, left + 16, h * 0.37, h * 0.38, '#ffffff', 780, 'left', avail)
      label(c, r.titleEn, left + 16, h * 0.75, h * 0.22, '#cfd5de', 580, 'left', avail)
    },
    {
      pxPerMeter: 300,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: `M2 restroom fascia ${r.id}`,
      theme: 'jrDark',
      texts: [r.titleJp, r.titleEn],
      role: 'restroom-fascia',
    },
  )
}

function restroomSidePlaqueMat(gender: 'women' | 'men') {
  const accent = gender === 'women' ? '#cc2d3d' : '#1c66b8'
  const jp = gender === 'women' ? '女子トイレ' : '男子トイレ'
  const en = gender === 'women' ? 'Women' : 'Men'
  const icon = gender === 'women' ? 'restroomF' : 'restroomM'
  return signMaterial(
    `m2-restroom-plaque-${gender}`,
    0.44,
    0.96,
    (c, w, h) => {
      c.fillStyle = '#f8f7f3'
      c.fillRect(0, 0, w, h)
      c.fillStyle = accent
      c.fillRect(0, 0, w, 12)
      c.fillRect(0, h - 12, w, 12)
      drawPictogram(c, w * 0.5, h * 0.36, w * 0.68, icon, accent, '#f8f7f3')
      label(c, jp, w * 0.5, h * 0.72, w * 0.17, '#1d2026', 780, 'center', w * 0.88)
      label(c, en, w * 0.5, h * 0.86, w * 0.13, '#444952', 600, 'center', w * 0.88)
    },
    {
      pxPerMeter: 460,
      maxW: 256,
      maxH: 512,
      lit: true,
      name: `M2 restroom plaque ${gender}`,
      theme: 'jrWhite',
      texts: [jp, en],
      role: 'restroom-plaque',
    },
  )
}

function buildM2Restroom(parent: T.Group, r: M2RestroomSpec) {
  const g = new T.Group()
  g.name = 'M2 restroom ' + r.id
  g.position.set(r.x, M2_Y, r.z)
  g.rotation.y = yawOf(r.face)
  parent.add(g)
  const b = new Batch(g)
  const { d: w, w: d, h } = r
  const front = d / 2,
    rear = -front + 0.195
  const plaster = archPlasterMat()
  const stoneMat = jrPbr().honedMarble
  const dadoMat = jrPbr().flamedGranite
  b.block(0, h / 2, -front + 0.096, w, h - 0.009, 0.183, 0xf5f0e6, stoneMat)
  b.block(0, h - 0.21, front - 0.02, w, 0.42, 0.12, 0x2d3036, steel)
  b.block(0, h - 0.43, front + 0.01, w - 0.16, 0.024, 0.05, warm, glow)
  const fasciaW = Math.min(w - 0.6, 5.2),
    fasciaH = 0.36
  b.wall(0, h - 0.21, front + 0.052, fasciaW, fasciaH, 0, restroomFasciaMat(r, fasciaW, fasciaH))
  let cursor = -w / 2
  function pier(end: number) {
    const span = end - cursor,
      x = (end + cursor) / 2
    b.block(x, h / 2, -0.022, span - 0.006, h - 0.017, d - 0.067, 0xf5f0e6, stoneMat)
    b.block(x, 0.534, front - 0.045, span - 0.009, 1.047, 0.086, 0x6b6d72, dadoMat)
    b.block(x, 0.093, front - 0.012, span - 0.012, 0.171, 0.079, darkFrame, steel)
  }
  for (const { u, women } of vestibules(r)) {
    const half = m2LobbyWidth / 2,
      color = women ? 0xb93446 : 0x286aa0
    pier(u - half)
    cursor = u + half
    b.block(u, 1.068, rear + 0.008, m2LobbyWidth, 2.106, 0.031, color, plaster)
    b.block(u, 2.216, 0.083, m2LobbyWidth, 0.121, d - 0.213, offWhite, plaster)
    b.block(u, 2.123, 0.003, m2LobbyWidth - 0.153, 0.033, 0.093, 0xffeecc, glow)
    for (let j = 1; j < 8; j++) b.block(u, j * 0.261, rear + 0.034, m2LobbyWidth, 0.009, 0.011, 0xdaad91, steel)
    for (let i = -3; i <= 3; i++) b.block(u + i * 0.244, 1.047, rear + 0.031, 0.008, 2.061, 0.012, 0xcba386, steel)
    for (const s of [-1, 1]) {
      b.block(u + s * half, 1.01, front - 0.072, 0.063, 1.991, 0.116, darkFrame, steel)
      b.block(u + s * (half - 0.025), 1.038, 0.114, 0.045, 2.028, d - 0.261, offWhite, plaster)
    }
    const plaque = restroomSidePlaqueMat(women ? 'women' : 'men')
    const px = u - half - 0.325
    b.block(px, 1.36, front + 0.017, 0.494, 1.021, 0.061, darkFrame, steel)
    b.wall(px, 1.36, front + 0.056, 0.44, 0.96, 0, plaque)
    b.wall(u, 1.29, rear + 0.055, 0.44, 0.96, 0, plaque)
    b.block(u, 0.018, front + 0.36, 1.612, 0.021, 0.421, 0xffffff, jrPbr().tactilePbr)
    for (let i = -8; i <= 8; i++)
      for (let j = -1; j <= 1; j++)
        b.block(u + i * 0.084, 0.036, front + 0.36 + j * 0.09, 0.027, 0.015, 0.027, 0xffffff, jrPbr().tactilePbr)
  }
  pier(w / 2)
  b.finish(78)
}

// ── 4. Rounded Burgundy Stair Column Wraps (Sakurabashi M2 5/6, 7/8, 9/10) & Central Stone Pilasters ──

function burgundyWrapMat(p: M2BurgundyPierSpec) {
  return signMaterial(
    `sakura-burgundy-wrap-${p.id}`,
    1.04,
    1.28,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#6a2e28')
      grad.addColorStop(1, '#4c1e1a')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e6c580'
      c.fillRect(0, 0, w, 6)
      c.fillRect(0, h - 6, w, 6)
      label(c, p.tracks, w * 0.5, h * 0.18, w * 0.28, '#ffffff', 860, 'center', w * 0.88)
      c.fillStyle = '#ffffff44'
      c.fillRect(w * 0.08, h * 0.33, w * 0.84, 3)

      drawLineBadge(c, w * 0.16, h * 0.45, w * 0.14, p.lineCode)
      label(c, p.lineJp, w * 0.27, h * 0.45, w * 0.11, '#ffffff', 760, 'left', w * 0.66)
      label(c, p.destJp, w * 0.08, h * 0.58, w * 0.095, '#ffefd6', 740, 'left', w * 0.84)
      label(c, p.destEn, w * 0.08, h * 0.67, w * 0.056, '#e6cfc2', 560, 'left', w * 0.84)

      if (p.subLineCode && p.subLineJp && p.subDestJp) {
        c.fillStyle = '#ffffff33'
        c.fillRect(w * 0.08, h * 0.74, w * 0.84, 2)
        drawLineBadge(c, w * 0.16, h * 0.82, w * 0.12, p.subLineCode)
        label(c, p.subLineJp, w * 0.26, h * 0.82, w * 0.09, '#ffffff', 720, 'left', w * 0.66)
        label(c, p.subDestJp, w * 0.08, h * 0.92, w * 0.075, '#ffefd6', 700, 'left', w * 0.84)
      }
    },
    {
      pxPerMeter: 360,
      maxW: 384,
      maxH: 512,
      lit: true,
      name: `Sakurabashi burgundy wrap ${p.tracks}`,
      theme: 'jrDark',
      texts: [p.tracks, p.lineJp, p.destJp, p.destEn],
      role: 'stair-column-wrap',
    },
  )
}

function buildBurgundyPiers(b: Batch) {
  const painted = jrPbr().paintedSteel
  for (const p of sakuraBurgundyPiers) {
    // Rounded dark terracotta/burgundy architectural column wrap (#5c2824) flush to Sakurabashi east stair cheek
    b.block(p.x, M2_Y + 1.22, p.z, 1.06, 2.42, 1.06, burgundy, painted, 0, 0, 0, columnGeo)
    // Charcoal stone base plinth (lifted +0.006 off y=3.000) + satin stainless cap ring
    b.block(p.x, M2_Y + 0.184, p.z, 1.12, 0.352, 1.12, charcoalDado, steel, 0, 0, 0, columnGeo)
    b.block(p.x, M2_Y + 2.38, p.z, 1.1, 0.08, 1.1, silver, steel, 0, 0, 0, columnGeo)
    // Curved twin brass-gold handrails wrapping around the corridor-facing 210° arc
    for (const ry of [M2_Y + 0.76, M2_Y + 0.98]) {
      const r = 0.61
      const segs = 10
      for (let i = 0; i < segs; i++) {
        const a0 = -pi * 0.55 + (i / segs) * pi * 1.1
        const a1 = -pi * 0.55 + ((i + 1) / segs) * pi * 1.1
        const x0 = p.x - Math.cos(a0) * r
        const z0 = p.z + Math.sin(a0) * r
        const x1 = p.x - Math.cos(a1) * r
        const z1 = p.z + Math.sin(a1) * r
        b.pipe(x0, ry, z0, x1, ry, z1, 0.04, brassGold, steel)
        if (i % 3 === 0) {
          b.pipe(x0, ry, z0, p.x - Math.cos(a0) * 0.52, ry - 0.04, p.z + Math.sin(a0) * 0.52, 0.024, silver, steel)
        }
      }
    }
    // Crisp backlit platform-guide wrap panel mounted on the west & north corridor faces
    const mat = burgundyWrapMat(p)
    b.block(p.x - 0.54, M2_Y + 1.66, p.z, 0.036, 1.32, 0.82, 0x3b1714, steel)
    b.wall(p.x - 0.566, M2_Y + 1.66, p.z, 0.78, 1.26, -halfPi, mat)
  }
}

function buildCentralPilasters(b: Batch) {
  const f = m2Finishes()
  for (const [idx, p] of centralStonePilasters.entries()) {
    // Chamfered cream-stone architectural pier over 1.05 m dark charcoal ribbed dado (lifted +0.006 off y=3.000)
    b.block(p.x, M2_Y + 0.528, p.z, p.w, 1.044, p.d, 0xffffff, f.charcoalRibbedDado)
    b.block(p.x, M2_Y + 1.06, p.z, p.w + 0.04, 0.04, p.d + 0.04, darkFrame, steel)
    b.block(p.x, M2_Y + 1.74, p.z, p.w - 0.04, 1.36, p.d - 0.04, 0xffffff, f.travertineWall)
    // Backlit vertical directory board on the corridor-facing west face (x = p.x - w/2)
    const fx = p.x - p.w * 0.5 - 0.02
    b.block(fx, M2_Y + 1.66, p.z, 0.04, 1.24, 0.96, darkFrame, steel)
    b.wall(
      fx - 0.028,
      M2_Y + 1.66,
      p.z,
      0.9,
      1.18,
      -halfPi,
      posterCardMat(idx + 6, 0.9, 1.18, 'central-pilaster'),
    )
    // Yellow/charcoal directional platform directory on the south approach face
    const dirMat = signMaterial(
      `central-pilaster-dir-${p.id}`,
      0.72,
      1.16,
      (c, w, h) => {
        c.fillStyle = '#25282f'
        c.fillRect(0, 0, w, h)
        c.fillStyle = JR.exitBg
        c.fillRect(0, 0, w, h * 0.34)
        drawArrow(c, w * 0.8, h * 0.17, h * 0.14, 'right', JR.exitInk)
        label(c, '中央出口 1F', w * 0.08, h * 0.13, h * 0.09, JR.exitInk, 780, 'left', w * 0.62)
        label(c, 'Central Exit', w * 0.08, h * 0.25, h * 0.06, '#262930', 580, 'left', w * 0.62)
        const rows = [
          ['1・2', 'O', '大阪環状線'],
          ['3・4', 'G', 'JR宝塚線'],
          ['5・6', 'A', 'JR神戸線'],
          ['7–10', 'A', 'JR京都線'],
          ['11', 'A', '敦賀・北陸'],
        ] as const
        for (const [i, [num, code, jp]] of rows.entries()) {
          const ry = h * (0.43 + i * 0.115)
          drawLineBadge(c, w * 0.14, ry, h * 0.072, code)
          label(c, num, w * 0.34, ry, h * 0.072, '#ffffff', 800, 'center', w * 0.22)
          label(c, jp, w * 0.48, ry, h * 0.064, '#dce2ea', 640, 'left', w * 0.48)
        }
      },
      {
        pxPerMeter: 360,
        maxW: 288,
        maxH: 464,
        lit: true,
        name: `Central M2 directory ${p.id}`,
        theme: 'jrDark',
        texts: ['中央出口', 'Central Exit', p.headingJp, p.headingEn],
        role: 'm2-directory',
      },
    )
    b.block(p.x - 0.1, M2_Y + 1.66, p.z + p.d * 0.5 + 0.01, 0.76, 1.22, 0.04, darkFrame, steel)
    b.wall(p.x - 0.1, M2_Y + 1.66, p.z + p.d * 0.5 + 0.036, 0.72, 1.16, 0, dirMat)
  }
}

// ── 5. White ICOCA Coin Locker Banks (U-1 / S-2), CURICO Vending & Waiting Benches ──

function services(root: T.Group) {
  const consoles = new T.Group()
  consoles.position.y = M2_Y
  root.add(consoles)
  const b = new Shop(consoles)
  const display = lockerConsole(b)
  for (const l of m2LockerBanks) {
    const side = l.face === 'west' || l.face === 'east'
    m2Locker(b.at({ ...l, yaw: yawOf(l.face) }), side ? l.d : l.w, side ? l.w : l.d, l.ref, l.icOnly, display)
  }
  const reader = b.screen(144, 132, 5, (c, i) => {
    c.fillStyle = i % 2 ? '#26506c' : '#156782'
    c.fillRect(0, 0, 144, 132)
    label(c, i % 2 ? 'ICOCA' : 'IC', 72, 42, 35, '#eee', 740, 'center', 136)
    label(c, i % 2 ? 'Touch' : 'タッチ', 72, 91, 26, '#fff', 630, 'center', 126)
    c.fillStyle = '#96edb6'
    c.fillRect(16, 117, 112, 6)
  })
  reader.name = 'M2 vending reader'
  for (const v of m2VendingBanks) buildVendingBank(root, v, reader)
  const detail = b.compile()
  return (time: number, p: Pos) => {
    const show = Math.abs(p.y - M2_Y) < 1.2
    detail.visible = show && m2LockerBanks.some((a) => Math.hypot(p.x - a.x, p.z - a.z) < 36)
    if (show && (detail.visible || m2VendingBanks.some((a) => Math.hypot(p.x - a.x, p.z - a.z) < 36)))
      for (const tick of b.ticks) tick(time)
  }
}

function curicoFaceMat(variant: number, worldW: number, worldH: number) {
  const accent = ['#0088cc', '#27a258', '#e2781e'][variant % 3]
  const title = ['curico', 'ICOCA', 'DRINKS'][variant % 3]
  return signMaterial(
    `m2-curico-face-${variant}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f3f7fa'
      c.fillRect(0, 0, w, h)
      c.fillStyle = accent
      c.fillRect(0, 0, w, h * 0.16)
      label(c, title, w * 0.5, h * 0.085, h * 0.095, '#ffffff', 820, 'center', w * 0.86)
      drinkDisplay(c, w * 0.056, h * 0.179, w * 0.888, h * 0.787, variant)
    },
    {
      pxPerMeter: 300,
      maxW: 288,
      maxH: 384,
      lit: true,
      name: `M2 CURICO ${variant}`,
      theme: 'jrWhite',
      texts: [title],
      role: 'vending-display',
    },
  )
}

function buildVendingBank(parent: T.Group, v: M2VendingSpec, reader: T.Material) {
  const g = new T.Group()
  g.name = 'M2 CURICO ' + v.id
  g.position.set(v.x, mezzanineY(v.x, v.z), v.z)
  g.rotation.y = yawOf(v.face)
  parent.add(g)
  const b = new Batch(g)
  const d = v.face === 'east' || v.face === 'west' ? v.w : v.d
  const h = v.h,
    front = d / 2
  const painted = jrPbr().paintedSteel
  for (const [i, p] of vendingPositions(v).entries()) {
    const { u: mx, w: mw } = p
    if (p.bin) {
      b.block(mx, 0.466, 0, mw, 0.908, d - 0.16, 0x1d6ba6, steel)
      b.block(mx, 0.94, 0.04, mw + 0.02, 0.08, d - 0.14, 0xd8e6f2, steel)
      for (const off of [-0.084, 0.084]) {
        b.block(mx + off, 0.912, front - 0.024, 0.138, 0.127, 0.059, silver, steel)
        b.block(mx + off, 0.912, front + 0.009, 0.107, 0.088, 0.009, darkFrame, painted)
      }
      continue
    }
    const headerTone = [0x0088cc, 0x269e54, 0xe0751c][i]
    b.block(mx, h / 2, -0.02, mw, h - 0.04, d - 0.06, 0xf2f4f6, steel)
    b.block(mx, h - 0.14, front - 0.01, mw, 0.24, 0.06, headerTone, painted)
    b.block(mx, 0.236, front - 0.02, mw - 0.086, 0.203, 0.06, 0x24282e, painted)
    b.block(mx, 0.331, front + 0.027, mw - 0.123, 0.036, 0.049, silver, steel)
    b.wall(mx, 1.244, front + 0.008, mw - 0.093, 0.96, 0, curicoFaceMat(i, mw - 0.093, 0.96))
    b.block(mx, 1.244, front + 0.038, mw - 0.075, 0.976, 0.017, ARCH_GLASS_COLOR, archGlass())
    for (const side of [-1, 1]) {
      b.block(mx + side * (mw / 2 - 0.035), 1.248, front + 0.029, 0.022, 0.976, 0.038, silver, steel)
      b.block(mx + side * 0.123, 0.653, front + 0.018, 0.135, 0.028, 0.04, darkFrame, painted)
    }
    b.block(mx, 0.562, front + 0.026, mw - 0.097, 0.046, 0.033, silver, steel)
    b.block(mx - 0.168, 0.534, front + 0.049, 0.176, 0.037, 0.019, darkFrame, steel)
    b.block(mx + 0.193, 0.568, front + 0.033, 0.255, 0.239, 0.052, darkFrame, steel)
    b.wall(mx + 0.193, 0.568, front + 0.069, 0.217, 0.191, 0, reader)
  }
  b.finish(75)
}

function buildBench(parent: T.Group, spec: M2BenchSpec) {
  const g = new T.Group()
  g.name = 'M2 bench ' + spec.id
  g.position.set(spec.x, M2_Y, spec.z)
  g.rotation.y = yawOf(spec.face)
  parent.add(g)

  const b = new Batch(g)
  const isEW = spec.face === 'east' || spec.face === 'west'
  const w = isEW ? spec.d : spec.w
  const d = isEW ? spec.w : spec.d
  const front = d * 0.5
  const woodMat = jrPbr().architecturalWood
  b.block(0, 0.44, 0.04, w - 0.14, 0.075, d - 0.18, 0xe6c8a4, woodMat)
  b.block(0, 0.72, -front + 0.14, w - 0.14, 0.38, 0.07, 0xe6c8a4, woodMat)
  for (const x of [-1, 1]) b.block(x * (w / 2 - 0.334), 0.224, 0.04, 0.072, 0.432, d - 0.24, darkFrame, steel)
  for (let j = 0; j < 3; j++) b.block(0, 0.478, 0.04 + (j - 1) * 0.144, w - 0.151, 0.006, 0.011, 0x9e7a56, woodMat)
  for (let j = 0; j < 2; j++) b.block(0, 0.634 + j * 0.131, -front + 0.176, w - 0.166, 0.012, 0.01, 0x947250, woodMat)
  const count = Math.floor(w / m2SeatPitch)
  for (let i = 0; i <= count; i += 2) {
    const x = (i - count / 2) * m2SeatPitch
    b.block(x, 0.56, 0.04, 0.035, 0.187, 0.074, darkFrame, steel)
    b.block(x, 0.655, 0.04, 0.046, 0.042, d - 0.24, silver, steel)
  }
  b.finish(72)
}

// ── 6. Backlit B0 Travel Posters, Station Guide Maps & Central/Sakurabashi Loop シート23 ──

const posterThemes = [
  ['敦賀のりかえ 北陸の旅', 'HOKURIKU SHINKANSEN', 'FUKUI · KANAZAWA · TOYAMA', '#123862', '#3a7eb8', '#9ae4ff'],
  ['冬の京都・古都散策', 'WINTER IN KYOTO', 'JR KYOTO LINE SPECIAL RAPID', '#4f203c', '#b24f68', '#ffd894'],
  ['港町・神戸の夜景', 'KOBE HARBOR NIGHT', 'JR KOBE LINE', '#153a54', '#387e9e', '#ffe08a'],
  ['ユニバーサル・シティへ', 'UNIVERSAL CITY', 'OSAKA LOOP · YUMESAKI LINE', '#1e1948', '#583896', '#72e2ff'],
  ['南紀白浜・特急くろしお', 'SHIRAHAMA & WAKAYAMA', 'LIMITED EXPRESS KUROSHIO', '#144d62', '#3c9eb0', '#ffdc86'],
  ['城崎温泉・特急こうのとり', 'KINOSAKI ONSEN', 'LIMITED EXPRESS KONOTORI', '#3c2520', '#96563b', '#ffdf9c'],
  ['関西空港へ 特急はるか', 'KANSAI AIRPORT', 'LIMITED EXPRESS HARUKA', '#162d54', '#3466a2', '#ffe088'],
  ['大阪駅シティ 冬の輝き', 'OSAKA STATION CITY', 'TWILIGHT FANTASY 2026', '#1a2342', '#3b5b9a', '#ffd978'],
  ['大阪環状線で巡る大阪', 'OSAKA LOOP LINE', 'KYOBASHI · MORINOMIYA · TENNOJI', '#5c1824', '#c4322e', '#ffe082'],
  ['福井・越前ガニと恐竜', 'FUKUI & TSURUGA', 'THUNDERBIRD + HOKURIKU SHINKANSEN', '#16424a', '#3c8c8e', '#ffe28e'],
  ['金沢 兼六園・富山 立山', 'KANAZAWA & TOYAMA', 'CHANGE AT TSURUGA FOR SHINKANSEN', '#1b355c', '#4c7db5', '#ffdf92'],
] as const

function posterCardMat(index: number, worldW: number, worldH: number, prefix = 'm2-b0') {
  const [jp, en, sub, cA, cB, accent] = posterThemes[index % posterThemes.length]
  return signMaterial(
    `${prefix}-${index}-${worldW.toFixed(2)}x${worldH.toFixed(2)}`,
    worldW,
    worldH,
    (c, w, h) => {
      const rng = random(4400 + index * 29)
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, cA)
      g.addColorStop(1, cB)
      c.fillStyle = g
      c.fillRect(0, 0, w, h)

      // Atmospheric sun/moon disc & layered horizon ridges
      c.fillStyle = accent + '36'
      c.beginPath()
      c.arc(w * 0.56, h * 0.34, Math.min(w, h) * 0.32, 0, pi * 2)
      c.fill()

      const base = h * 0.64
      c.fillStyle = '#0e162466'
      c.beginPath()
      c.moveTo(0, base)
      for (let x = 0; x <= w; x += 24) {
        c.lineTo(x, base - 22 - Math.sin(x * 0.02 + index) * 28 - rng() * 14)
      }
      c.lineTo(w, h)
      c.lineTo(0, h)
      c.closePath()
      c.fill()

      // Stylized railway silhouette across lower horizon
      c.fillStyle = '#f2f6fa'
      c.fillRect(w * 0.1, base - 30, w * 0.8, 22)
      c.fillStyle = accent
      c.fillRect(w * 0.1, base - 16, w * 0.8, 5)
      c.fillStyle = '#182436'
      for (let k = 0; k < 5; k++) c.fillRect(w * (0.14 + k * 0.15), base - 26, w * 0.11, 8)

      c.fillStyle = accent
      c.fillRect(w * 0.08, base + h * 0.04, w * 0.84, 4)
      label(c, jp, w * 0.5, base + h * 0.13, w * 0.095, '#ffffff', 820, 'center', w * 0.88)
      label(c, en, w * 0.5, base + h * 0.22, w * 0.06, accent, 720, 'center', w * 0.88)
      label(c, sub, w * 0.5, base + h * 0.3, w * 0.042, '#dce4f0', 560, 'center', w * 0.88)
    },
    {
      pxPerMeter: 280,
      maxW: 384,
      maxH: 544,
      lit: true,
      name: `M2 poster ${prefix} ${index}`,
      theme: 'jrDark',
      texts: [jp, en],
      role: 'm2-poster',
    },
  )
}

function m2StationGuideMapMat(worldW: number, worldH: number) {
  return signMaterial(
    'm2-osaka-station-guide-map',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f4f3ee'
      c.fillRect(0, 0, w, h)
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h * 0.18)
      label(c, 'JR大阪駅 中2階 構内ご案内図', w * 0.04, h * 0.075, h * 0.068, '#ffffff', 780, 'left', w * 0.72)
      label(c, 'JR OSAKA STATION M2F CONCOURSE MAP', w * 0.04, h * 0.14, h * 0.036, '#cbd2dc', 580, 'left', w * 0.72)
      label(c, 'M2F', w * 0.94, h * 0.095, h * 0.08, JR.exitBg, 840, 'right')

      const paths = [
        [0.1, 0.24, 0.1, 0.53], [0.38, 0.24, 0.11, 0.66], [0.1, 0.626, 0.39, 0.07],
        [0.23, 0.696, 0.045, 0.2], [0.62, 0.68, 0.28, 0.14], [0.68, 0.26, 0.16, 0.12],
      ]
      c.fillStyle = '#e7e2c8'
      c.strokeStyle = '#6c727a'
      c.lineWidth = 3
      for (const [x, y, dx, dy] of paths) {
        c.fillRect(w * x, h * y, w * dx, h * dy)
        c.strokeRect(w * x, h * y, w * dx, h * dy)
      }

      // Track number badges
      const tracks = [
        ['11', 0.29, 0.29],
        ['9・10', 0.29, 0.39],
        ['7・8', 0.29, 0.49],
        ['5・6', 0.29, 0.59],
        ['3・4', 0.29, 0.72],
        ['1・2', 0.29, 0.84],
      ] as const
      for (const [t, tx, ty] of tracks) {
        c.fillStyle = t === '1・2' ? JR_LINES.O.bg : t === '3・4' ? JR_LINES.G.bg : JR_LINES.A.bg
        c.fillRect(w * tx - 28, h * ty - 14, 56, 28)
        label(c, t, w * tx, h * ty + 1, 18, t === '3・4' ? '#14161a' : '#ffffff', 800, 'center')
      }
      label(c, '桜橋口中2階', w * 0.15, h * 0.94, 18, '#262a32', 740, 'center')
      label(c, '中央口中2階', w * 0.435, h * 0.94, 18, '#262a32', 740, 'center')
      label(c, '御堂筋 1・2番連絡', w * 0.76, h * 0.86, 17, '#262a32', 740, 'center')
      label(c, '11番連絡通路', w * 0.76, h * 0.42, 17, '#262a32', 740, 'center')
      // Red "You are here" dot on south cross-corridor
      c.fillStyle = '#d92d27'
      c.beginPath()
      c.arc(w * 0.29, h * 0.66, 8, 0, pi * 2)
      c.fill()
      label(c, '現在地 You are here', w * 0.76, h * 0.56, 18, '#b82520', 760, 'center')
    },
    {
      pxPerMeter: 280,
      maxW: 896,
      maxH: 512,
      lit: true,
      name: 'M2 Osaka Station guide map',
      theme: 'jrWhite',
      texts: ['JR大阪駅 中2階 構内ご案内図', 'M2F CONCOURSE MAP'],
      role: 'station-map',
    },
  )
}

function buildM2SignageAndPosters(b: Batch) {
  const posterW = 1.03
  const posterH = 1.456

  // Flush backlit vertical B0 poster lightboxes on Sakurabashi M2 walls (offset >= 0.03 m proud of travertine)
  const sakuraWallPosters: readonly [x: number, z: number, rot: number, idx: number][] = [
    [-112.84, -12.26, halfPi, 0],
    [-112.84, -22.2, halfPi, 1],
    [-112.84, -9.8, halfPi, 2],
    [-112.84, 21.8, halfPi, 3],
    [-112.84, -24.21, halfPi, 4],
    [-101.16, -45.6, -halfPi, 5],
    [-101.16, -26.2, -halfPi, 6],
    [-101.16, -7.2, -halfPi, 7],
    [-101.16, -23.8, -halfPi, 2],
  ]
  for (const [x, z, rot, idx] of sakuraWallPosters) {
    const dir = rot > 0 ? 1 : -1
    b.block(x, M2_Y + 1.48, z, 0.036, posterH + 0.06, posterW + 0.06, darkFrame, steel)
    b.wall(x + dir * 0.025, M2_Y + 1.48, z, posterW, posterH, rot, posterCardMat(idx, posterW, posterH))
  }

  // Flush backlit vertical B0 poster lightboxes on Central M2 walls (strictly clear of jrMedia posters & WCs)
  const centralWallPosters: readonly [x: number, z: number, rot: number, idx: number][] = [
    [-42.84, -38.58, halfPi, 1],
    [-42.84, -12.6, halfPi, 2],
    [-42.84, -13.9, halfPi, 5],
    [-42.84, 5.28, halfPi, 6],
    [-42.84, 21.8, halfPi, 3],
    [-29.16, -41.6, -halfPi, 0],
    [-29.16, -21.6, -halfPi, 4],
    [-29.16, -0.8, -halfPi, 7],
    [-29.16, 17.8, -halfPi, 8],
  ]
  for (const [x, z, rot, idx] of centralWallPosters) {
    const dir = rot > 0 ? 1 : -1
    b.block(x, M2_Y + 1.48, z, 0.036, posterH + 0.06, posterW + 0.06, darkFrame, steel)
    b.wall(x + dir * 0.025, M2_Y + 1.48, z, posterW, posterH, rot, posterCardMat(idx, posterW, posterH))
  }

  // Remaining 8 B0 posters of 大阪環状線集中シート23 flanking the Loop Line (1・2) stair
  // approaches in Sakurabashi M2 (4 posters) & Central M2 (4 posters) -> 15 + 8 = 23 exact B0 posters!
  const loopApproachPosters: readonly [x: number, z: number, rot: number, idx: number][] = [
    // The four approach sheets follow passengers into the spur to 29.
    [loopArm.x1 - 0.16, 35.6, -halfPi, 8],
    [loopArm.x1 - 0.16, 37.2, -halfPi, 3],
    [loopArm.x1 - 0.16, 42.45, -halfPi, 7],
    [-75.1, loopArm.z1 - 0.16, pi, 8],
    // Central M2 Loop Line (1・2) stair approach (z = 39.76)
    [-29.16, 35.6, -halfPi, 8],
    [-29.16, 37.2, -halfPi, 3],
    [-29.16, 43.2, -halfPi, 7],
    [-33.6, 44.84, pi, 8],
  ]
  for (const [x, z, rot, idx] of loopApproachPosters) {
    const isZWall = Math.abs(rot) > 2.5
    if (isZWall) {
      b.block(x, M2_Y + 1.48, z, posterW + 0.06, posterH + 0.06, 0.036, darkFrame, steel)
      b.wall(x, M2_Y + 1.48, z - 0.025, posterW, posterH, rot, posterCardMat(idx, posterW, posterH, 'loop23'))
    } else {
      b.block(x, M2_Y + 1.48, z, 0.036, posterH + 0.06, posterW + 0.06, darkFrame, steel)
      b.wall(x - 0.025, M2_Y + 1.48, z, posterW, posterH, rot, posterCardMat(idx, posterW, posterH, 'loop23'))
    }
  }

  // South Cross-Corridor open Bay 3 north wall (z = crossing.z0 + 0.16, x in [-74.0, -67.2]) -> Station Guide Map + 2 B0 posters
  b.block(-72.2, M2_Y + 1.5, crossing.z0 + 0.16, 2.34, 1.38, 0.04, darkFrame, steel)
  b.wall(-72.2, M2_Y + 1.5, crossing.z0 + 0.19, 2.26, 1.3, 0, m2StationGuideMapMat(2.26, 1.3))
  for (const [i, px] of [-69.6, -68.1].entries()) {
    b.block(px, M2_Y + 1.48, crossing.z0 + 0.16, posterW + 0.06, posterH + 0.06, 0.036, darkFrame, steel)
    b.wall(px, M2_Y + 1.48, crossing.z0 + 0.19, posterW, posterH, 0, posterCardMat(i + 4, posterW, posterH))
  }
  // South Cross-Corridor open south wall (z = crossing.z1 - 0.16, x in [-82.0, -59.0]) -> 4 backlit B0 posters
  for (const [i, px] of [-80.4, -70.9, -63.0, -59.6].entries()) {
    b.block(px, M2_Y + 1.48, crossing.z1 - 0.16, posterW + 0.06, posterH + 0.06, 0.036, darkFrame, steel)
    b.wall(px, M2_Y + 1.48, crossing.z1 - 0.19, posterW, posterH, pi, posterCardMat(i + 1, posterW, posterH))
  }

  // ── Mid-Corridor Dual-Sided (FrontSide) Hanging Directional Signs Across All M2s ──
  const hang = (
    x: number,
    z: number,
    w: number,
    rot: number,
    frontMat: T.MeshBasicMaterial,
    backMat: T.MeshBasicMaterial,
    ceilY = 5.45,
  ) => {
    const h = 0.44
    const y = ceilY - 0.34
    const dx = Math.sin(rot)
    const dz = Math.cos(rot)
    b.block(x, y, z, w + 0.08, h + 0.05, 0.11, darkFrame, steel, rot)
    b.wall(x + dx * 0.062, y, z + dz * 0.062, w, h, rot, frontMat)
    b.wall(x - dx * 0.062, y, z - dz * 0.062, w, h, rot + pi, backMat)
    const stem = Math.max(0.06, ceilY - (y + h * 0.5 + 0.02))
    for (const s of [-1, 1]) {
      const ox = Math.cos(rot) * s * w * 0.38
      const oz = -Math.sin(rot) * s * w * 0.38
      b.block(x + ox, y + h * 0.5 + stem * 0.5, z + oz, 0.036, stem, 0.036, JR.rod, steel)
    }
  }

  // Sakurabashi M2 mid-corridor hanging signs (x = -107.0; rot=0: frontMat faces +Z = seen walking NORTH -Z,
  // backMat faces -Z = seen walking SOUTH +Z)
  hang(
    -107.0,
    -25.6,
    3.4,
    0,
    jrSplitBoard(
      'sakura-m2-midN-north',
      3.4,
      0.44,
      [
        { tone: 'dark', weight: 1.3, arrow: 'up', trackNum: '9–11', jp: 'JR京都線・敦賀北陸', en: 'Platforms 9–11' },
        { tone: 'transfer', weight: 0.8, arrow: 'left', jp: 'お手洗', en: 'Restrooms', icons: ['restroom'] },
      ],
      'Sakurabashi M2 north-mid sign north',
    ),
    jrSplitBoard(
      'sakura-m2-midN-south',
      3.4,
      0.44,
      [
        { tone: 'dark', weight: 1.3, arrow: 'up', trackNum: '1–8', jp: '環状・宝塚・神戸・京都', en: 'Platforms 1–8' },
        { tone: 'exit', weight: 0.9, arrow: 'up', floor: '1F', jp: '桜橋出口', en: 'Sakurabashi Exit' },
      ],
      'Sakurabashi M2 north-mid sign south',
    ),
  )

  hang(
    -107.0,
    -7.0,
    3.4,
    0,
    jrSplitBoard(
      'sakura-m2-mid-north',
      3.4,
      0.44,
      [
        { tone: 'dark', weight: 1.3, arrow: 'up', trackNum: '7–11', jp: 'JR京都線・サンダーバード', en: 'Platforms 7–11 · Tsuruga' },
        { tone: 'transfer', weight: 0.8, arrow: 'up', jp: 'お手洗', en: 'Restrooms', icons: ['restroom'] },
      ],
      'Sakurabashi M2 mid sign north',
    ),
    jrSplitBoard(
      'sakura-m2-mid-south',
      3.4,
      0.44,
      [
        { tone: 'dark', weight: 1.2, arrow: 'up', trackNum: '1–6', jp: '大阪環状・宝塚・神戸', en: 'Platforms 1–6' },
        { tone: 'exit', weight: 1.0, arrow: 'up', floor: '1F', jp: '桜橋出口・中央出口', en: 'Sakurabashi / Central Exit' },
      ],
      'Sakurabashi M2 mid sign south',
    ),
  )

  hang(
    -107.0,
    11.5,
    3.4,
    0,
    jrSplitBoard(
      'sakura-m2-south-n',
      3.4,
      0.44,
      [
        { tone: 'dark', weight: 1.1, arrow: 'up', trackNum: '5–11', jp: 'JR神戸・京都・北陸方面', en: 'Platforms 5–11' },
        { tone: 'dark', weight: 0.9, arrow: 'right', trackNum: '1・2', jp: '大阪環状線', en: 'Loop Line' },
        { tone: 'transfer', weight: 0.8, arrow: 'left', jp: 'ロッカー', en: 'Lockers', icons: ['locker'] },
      ],
      'Sakurabashi M2 south sign north',
    ),
    jrSplitBoard(
      'sakura-m2-south-s',
      3.4,
      0.44,
      [
        { tone: 'dark', weight: 0.94, arrow: 'left', trackNum: '1・2', jp: '大阪環状線', en: 'Loop Line' },
        { tone: 'dark', weight: 1, arrow: 'up', trackNum: '3・4', jp: 'JR宝塚線', en: 'Takarazuka' },
        { tone: 'exit', weight: 1.0, arrow: 'up', floor: '1F', jp: '桜橋出口', en: 'Sakurabashi Exit' },
      ],
      'Sakurabashi M2 south sign south',
    ),
  )

  // Central M2 mid-corridor hanging signs (x = -38.1; rot=0: frontMat seen walking NORTH -Z, backMat seen walking SOUTH +Z)
  hang(
    -38.1,
    -25.8,
    3.5,
    0,
    jrSplitBoard(
      'central-m2-midN-north',
      3.5,
      0.44,
      [
        { tone: 'dark', weight: 1.3, arrow: 'up', trackNum: '9–11', jp: 'JR京都線・サンダーバード', en: 'Platforms 9–11 · Tsuruga' },
        { tone: 'transfer', weight: 0.85, arrow: 'left', jp: 'お手洗', en: 'Restrooms', icons: ['restroom'] },
      ],
      'Central M2 north-mid sign north',
    ),
    jrSplitBoard(
      'central-m2-midN-south',
      3.5,
      0.44,
      [
        { tone: 'dark', weight: 1.25, arrow: 'up', trackNum: '1–8', jp: '環状・宝塚・神戸・京都', en: 'Platforms 1–8' },
        { tone: 'exit', weight: 0.95, arrow: 'up', floor: '1F', jp: '中央出口', en: 'Central Exit' },
      ],
      'Central M2 north-mid sign south',
    ),
  )

  hang(
    -38.1,
    -6.8,
    3.5,
    0,
    jrSplitBoard(
      'central-m2-mid-north',
      3.5,
      0.44,
      [
        { tone: 'dark', weight: 1.3, arrow: 'up', trackNum: '7–11', jp: 'JR京都線・敦賀北陸方面', en: 'Platforms 7–11 · Hokuriku' },
        { tone: 'transfer', weight: 0.85, arrow: 'up', jp: 'お手洗', en: 'Restrooms', icons: ['restroom'] },
      ],
      'Central M2 mid sign north',
    ),
    jrSplitBoard(
      'central-m2-mid-south',
      3.5,
      0.44,
      [
        { tone: 'dark', weight: 1.2, arrow: 'up', trackNum: '1–6', jp: '大阪環状線・JR神戸線', en: 'Loop / Kobe Lines' },
        { tone: 'exit', weight: 1.0, arrow: 'up', floor: '1F', jp: '中央出口・桜橋出口', en: 'Central / Sakurabashi Exit' },
      ],
      'Central M2 mid sign south',
    ),
  )

  // Iconic Central M2 Loop Line approach hanging sign (m2_central_to_loop_escalator_2026.webp):
  // From the southbound aisle the upward escalator is on the west (right).
  // Walking NORTH (-Z) sees frontMat ("↑ 1F 中央出口・桜橋出口 | ↑ 3–11 のりかえ").
  hang(
    -38.1,
    34.8,
    3.4,
    0,
    jrSplitBoard(
      'central-m2-loop-n',
      3.4,
      0.44,
      [
        { tone: 'exit', weight: 1.0, arrow: 'up', floor: '1F', jp: '中央出口・桜橋出口', en: 'Central / Sakurabashi Exit' },
        { tone: 'dark', weight: 1.1, arrow: 'up', trackNum: '3–11', jp: 'のりかえ', en: 'Transfer 3–11' },
      ],
      'Central M2 Loop approach north',
    ),
    jrSplitBoard(
      'central-m2-loop-s',
      3.4,
      0.44,
      [
        {
          tone: 'dark',
          weight: 1.6,
          arrow: 'right',
          trackNum: '1・2',
          jp: '大阪環状線 · のりば',
          en: 'Osaka Loop Line · Up Escalator',
          icons: ['escalatorUp'],
        },
      ],
      'Central M2 Loop approach south',
    ),
  )

  // Midosuji Loop M2 main-aisle hanging sign between west Loop stairs (x=65.3) and Lift P (x=73.3):
  // rot=halfPi: frontMat (+X normal) is seen walking WEST (-X) toward west Loop stairs;
  // backMat (-X normal) is seen walking EAST (+X) toward Bank 58 (left) & QB HOUSE / Lockers (ahead).
  hang(
    70.2,
    39.4,
    3.2,
    halfPi,
    jrSplitBoard(
      'mido-loop-m2-junction-w',
      3.2,
      0.44,
      [
        { tone: 'dark', weight: 1.45, arrow: 'up', trackNum: '1・2', jp: '大阪環状線 · 西側階段', en: 'Osaka Loop Line · West Stairs' },
      ],
      'Midosuji Loop M2 junction west',
    ),
    jrSplitBoard(
      'mido-loop-m2-junction-e',
      3.2,
      0.44,
      [
        { tone: 'exit', weight: 1.0, arrow: 'left', floor: '1F', jp: '御堂筋口・南口', en: 'Midosuji / South Gate' },
        { tone: 'transfer', weight: 1.15, arrow: 'up', jp: 'QB HOUSE · ロッカー · 1・2番', en: 'QB HOUSE · Lockers · Loop East', icons: ['elevator'] },
      ],
      'Midosuji Loop M2 junction east',
    ),
    5.66,
  )

  // ── Floor Directional Graphics (Central M2 Sky-Blue Loop Strip + Yellow/Black Floor Arrows) ──
  const loopBlueStripMat = signMaterial(
    'central-m2-loop-blue-floor-strip',
    1.28,
    6.4,
    (c, w, h) => {
      c.fillStyle = '#2c78c8'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffffff'
      c.lineWidth = 10
      c.strokeRect(12, 12, w - 24, h - 24)
      // White forward chevrons pointing toward Loop Line 1・2 (+Z)
      for (let i = 0; i < 4; i++) {
        const y = h * (0.14 + i * 0.22)
        c.strokeStyle = '#ffffffcc'
        c.lineWidth = 14
        c.beginPath()
        c.moveTo(w * 0.24, y - 26)
        c.lineTo(w * 0.5, y + 18)
        c.lineTo(w * 0.76, y - 26)
        c.stroke()
      }
      label(c, '1・2', w * 0.5, h * 0.45, w * 0.34, '#ffffff', 860, 'center', w * 0.84)
      label(c, '大阪環状線', w * 0.5, h * 0.55, w * 0.16, '#ffffff', 780, 'center', w * 0.86)
      label(c, 'Osaka Loop Line', w * 0.5, h * 0.62, w * 0.1, '#dff0ff', 640, 'center', w * 0.86)
    },
    {
      pxPerMeter: 180,
      maxW: 256,
      maxH: 1024,
      lit: false,
      name: 'Central M2 sky-blue Loop strip',
      theme: 'jrDark',
      texts: ['1・2', '大阪環状線', 'Osaka Loop Line'],
      role: 'floor-guide-strip',
    },
  )
  // Place sky-blue directional floor strip cleanly at y = 3.014 (east of tactile spine x=-38)
  b.block(-36.4, M2_Y + 0.014, 33.0, 1.28, 6.4, 1, 0xffffff, loopBlueStripMat, 0, -halfPi, 0, planeGeo)

  // Yellow & charcoal directional floor arrow squares (m2_sakurabashi_corridor_south_2025.webp)
  const yellowArrowMat = signMaterial(
    'm2-floor-arrow-yellow',
    0.42,
    0.42,
    (c, w, h) => {
      c.fillStyle = '#f2cf2c'
      c.fillRect(0, 0, w, h)
      drawArrow(c, w * 0.5, h * 0.5, w * 0.62, 'up', '#1b1d22')
    },
    { pxPerMeter: 300, maxW: 128, maxH: 128, lit: false, name: 'M2 yellow floor arrow', theme: 'jrExit', role: 'floor-arrow' },
  )
  const darkArrowMat = signMaterial(
    'm2-floor-arrow-dark',
    0.42,
    0.42,
    (c, w, h) => {
      c.fillStyle = '#2c2f36'
      c.fillRect(0, 0, w, h)
      drawArrow(c, w * 0.5, h * 0.5, w * 0.62, 'up', '#f6f7f9')
    },
    { pxPerMeter: 300, maxW: 128, maxH: 128, lit: false, name: 'M2 dark floor arrow', theme: 'jrDark', role: 'floor-arrow' },
  )
  for (const [x, z, rot, dark] of [
    [-104.2, 23.8, pi, false],
    [-104.2, 21.8, pi, false],
    [-108.4, 23.8, 0, true],
    [-108.4, 21.8, 0, true],
    [-104.2, 5.2, halfPi, false],
    [-104.2, 3.6, halfPi, false],
    [-36.2, 23.8, pi, false],
    [-36.2, 21.8, pi, false],
    [-39.8, 23.8, 0, true],
    [-39.8, 21.8, 0, true],
  ] as const) {
    b.block(x, M2_Y + 0.013, z, 0.42, 0.42, 1, 0xffffff, dark ? darkArrowMat : yellowArrowMat, rot, -halfPi, 0, planeGeo)
  }
}

// ── 7. Midosuji 11-Track M2 (11番のりば連絡通路) Complete Transformation ──

function mido11WallPlaqueMat(worldW: number, worldH: number) {
  return signMaterial(
    'mido11-black-wall-plaque-2026',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#181b20'
      c.fillRect(0, 0, w, h)
      c.fillStyle = JR_LINES.A.bg
      c.fillRect(0, h * 0.28, w, 10)
      label(c, '11', w * 0.5, h * 0.145, h * 0.21, '#ffffff', 840, 'center')
      label(c, '特急サンダーバード', w * 0.5, h * 0.39, h * 0.075, '#ffffff', 760, 'center', w * 0.88)
      // 2026-12-15 verified Hokuriku Shinkansen transfer at Tsuruga (post-2024 extension)
      label(c, '福井・金沢・富山', w * 0.5, h * 0.51, h * 0.088, '#ffffff', 800, 'center', w * 0.88)
      label(c, '（敦賀のりかえ 北陸新幹線）', w * 0.5, h * 0.61, h * 0.056, '#9edbff', 700, 'center', w * 0.9)
      label(c, '敦賀・北陸方面', w * 0.5, h * 0.71, h * 0.068, '#ffffff', 720, 'center', w * 0.88)
      label(c, 'Tsuruga · Hokuriku Shinkansen', w * 0.5, h * 0.79, h * 0.044, '#c7d0dc', 560, 'center', w * 0.88)
      c.fillStyle = '#2d323b'
      c.fillRect(w * 0.1, h * 0.85, w * 0.8, h * 0.11)
      label(c, '↑ 11番のりば  Platform 11', w * 0.5, h * 0.905, h * 0.056, '#ffffff', 760, 'center', w * 0.76)
    },
    {
      pxPerMeter: 340,
      maxW: 512,
      maxH: 640,
      lit: true,
      name: 'Midosuji 11-track backlit wall plaque',
      theme: 'jrDark',
      texts: ['11', '特急サンダーバード', '福井・金沢・富山', '敦賀のりかえ 北陸新幹線', '敦賀・北陸方面', 'Platform 11'],
      role: 'mido11-wall-sign',
    },
  )
}

function mido11HangingMat(toPlatform: boolean, worldW: number, worldH: number) {
  return signMaterial(
    `mido11-hanging-${toPlatform ? 'plat' : 'exit'}-2026`,
    worldW,
    worldH,
    (c, w, h) => {
      if (toPlatform) {
        c.fillStyle = '#181b20'
        c.fillRect(0, 0, w, h)
        c.fillStyle = JR_LINES.A.bg
        c.fillRect(0, h - 8, w, 8)
        drawArrow(c, h * 0.48, h * 0.48, h * 0.52, 'up', '#ffffff')
        drawPictogram(c, h * 1.08, h * 0.48, h * 0.54, 'escalatorUp', '#ffffff', '#181b20')
        drawLineBadge(c, h * 1.66, h * 0.48, h * 0.52, 'A')
        label(c, '11', h * 2.24, h * 0.5, h * 0.66, '#ffffff', 860, 'center', h * 0.85)
        const tx = h * 2.74
        const avail = w - tx - 24
        label(
          c,
          '福井・金沢・富山（敦賀のりかえ 北陸新幹線）方面',
          tx,
          h * 0.34,
          h * 0.31,
          '#ffffff',
          780,
          'left',
          avail,
        )
        label(
          c,
          'for Fukui, Kanazawa, Toyama (Change at Tsuruga for Hokuriku Shinkansen)',
          tx,
          h * 0.72,
          h * 0.19,
          '#cfd6e0',
          560,
          'left',
          avail,
        )
      } else {
        c.fillStyle = JR.exitBg
        c.fillRect(0, 0, w, h)
        drawArrow(c, h * 0.52, h * 0.5, h * 0.54, 'down', JR.exitInk)
        drawFloorCircle(c, h * 1.18, h * 0.5, h * 0.54, '1F', JR.exitInk, JR.exitBg)
        const tx = h * 1.64
        const avail = w - tx - 24
        label(c, '御堂筋出口・のりかえ（1–10番線）', tx, h * 0.35, h * 0.36, JR.exitInk, 780, 'left', avail)
        label(c, 'Midosuji Exit · Transfer to Platforms 1–10', tx, h * 0.74, h * 0.21, '#23262c', 580, 'left', avail)
      }
    },
    {
      pxPerMeter: 280,
      maxW: 1536,
      maxH: 256,
      lit: true,
      name: `Midosuji 11-track hanging ${toPlatform ? 'up' : 'down'}`,
      theme: toPlatform ? 'jrDark' : 'jrExit',
      texts: toPlatform
        ? ['11', '福井・金沢・富山（敦賀のりかえ 北陸新幹線）方面', 'Tsuruga']
        : ['御堂筋出口', 'Midosuji Exit'],
      role: 'mido11-hanging',
    },
  )
}

function buildMido11TrackM2(b: Batch) {
  const f = m2Finishes()
  // 1) Black-and-white diagonal checkerboard granite at 1F foot of #56 stairs/escalators
  //    (strictly clear of z=-44.643 & x=78.85 tactile strips) AND on M2 11-Track landing!
  b.block(86.3, 0.014, -41.9, 7.6, 4.4, 1, 0xffffff, f.checkerboardGranite, 0, -halfPi, 0, planeGeo)
  b.block(85.5, M2_Y + 0.014, -55.1, 10.6, 2.3, 1, 0xffffff, f.checkerboardGranite, 0, -halfPi, 0, planeGeo)

  // 2) White-veined Carrara gray-white marble wall cladding + twin brushed brass handrails
  //    wrapping M2 11-Track walls (x in [78.23, 92.17], z in [-56.88, -50.04])
  // North wall (z = -56.78, clipped cleanly around existing maintenance panel x in [88.75, 90.85])
  b.block(83.6, M2_Y + 1.32, -56.78, 10.2, 2.6, 0.04, 0xffffff, f.carraraMarble)
  b.block(83.6, M2_Y + 0.094, -56.76, 10.2, 0.172, 0.055, charcoalDado, steel)
  b.block(91.48, M2_Y + 1.32, -56.78, 1.26, 2.6, 0.04, 0xffffff, f.carraraMarble)
  // East wall (x = 92.06)
  b.block(92.06, M2_Y + 1.32, -53.46, 0.04, 2.6, 6.64, 0xffffff, f.carraraMarble)
  b.block(92.04, M2_Y + 0.094, -53.46, 0.055, 0.172, 6.64, charcoalDado, steel)
  // South blind returns (west & east of #56 stairs/escalators)
  b.block(80.85, M2_Y + 1.32, -50.14, 4.7, 2.6, 0.04, 0xffffff, f.carraraMarble)
  b.block(90.85, M2_Y + 1.32, -50.14, 2.4, 2.6, 0.04, 0xffffff, f.carraraMarble)

  // Twin brushed brass handrails along north & south Carrara marble walls on M2
  for (const ry of [M2_Y + 0.74, M2_Y + 0.96]) {
    b.pipe(79.0, ry, -56.66, 88.5, ry, -56.66, 0.042, brassGold, steel)
    for (let x = 79.4; x <= 88.2; x += 1.75) {
      b.pipe(x, ry, -56.66, x, ry - 0.04, -56.76, 0.024, silver, steel)
    }
    // 1F west Carrara marble flank & twin brass handrails beside #56 stairs (strictly south of M2 z=-50.044)
    b.pipe(82.8, ry - M2_Y, -49.85, 82.8, ry - M2_Y, -46.25, 0.042, brassGold, steel)
  }
  // 1F west Carrara marble feature wall flanking #56 stairs (z in [-49.95, -46.15], h=2.88 strictly below M2 slab)
  b.block(82.96, 1.444, -48.05, 0.22, 2.872, 3.8, 0xffffff, f.carraraMarble)
  b.block(82.96, 0.104, -48.05, 0.25, 0.192, 3.84, charcoalDado, steel)

  // 3) Stepped satin white ribbed-aluminum -> white square-grid soffit over 1F foot of #56
  b.block(86.4, 3.94, -43.7, 6.8, 0.08, 4.4, 0xffffff, f.gridCeiling)
  for (const lx of [84.4, 86.4, 88.4]) {
    for (const lz of [-44.8, -42.8]) {
      b.block(lx, 3.89, lz, 0.22, 0.026, 0.22, 0x5c6066, steel, 0, 0, 0, discGeo)
      b.block(lx, 3.875, lz, 0.16, 0.016, 0.16, 0xfffdf2, glow, 0, 0, 0, discGeo)
    }
  }

  // 4) Backlit matte-black "11" wall plaques + M2 directional hanging fascia (2026 Tsuruga Hokuriku Shinkansen!)
  // Raised cleanly above the upper brass handrail (y_rail = M2_Y + 0.96 -> bottom at M2_Y + 1.12, top at M2_Y + 2.48).
  const wallPlaque = mido11WallPlaqueMat(1.04, 1.3)
  // M2 north Carrara wall left bay (x = 80.2, z = -56.70, facing South +Z)
  b.block(80.2, M2_Y + 1.8, -56.71, 1.1, 1.36, 0.05, darkFrame, steel)
  b.wall(80.2, M2_Y + 1.8, -56.678, 1.04, 1.3, 0, wallPlaque)
  // 1F Carrara flank pier beside #56 stairs facing West (-X) toward the main north transfer aisle (bottom 1.18 > 0.98 rail)
  b.block(82.82, 1.86, -47.95, 0.05, 1.36, 1.1, darkFrame, steel)
  b.wall(82.786, 1.86, -47.95, 1.04, 1.3, -halfPi, wallPlaque)

  // M2 11-Track mid-landing hanging directional fascia (x = 81.4, z = -53.6, clear of both #45 & #56 signs)
  const m2W = 3.2
  const m2H = 0.44
  b.block(81.4, M2_Y + 2.34, -53.6, 0.11, m2H + 0.05, m2W + 0.08, darkFrame, steel)
  b.wall(81.462, M2_Y + 2.34, -53.6, m2W, m2H, halfPi, mido11HangingMat(true, m2W, m2H))
  b.wall(81.338, M2_Y + 2.34, -53.6, m2W, m2H, -halfPi, mido11HangingMat(false, m2W, m2H))
  for (const sz of [-1.2, 1.2]) b.block(81.4, M2_Y + 2.62, -53.6 + sz, 0.036, 0.14, 0.036, JR.rod, steel)

  // 5) 3 Backlit Thunderbird / Hokuriku Shinkansen 2026 travel posters on north Carrara wall
  // Mounted cleanly above the twin brass handrails (center M2_Y + 1.80, h = 1.30 -> bottom M2_Y + 1.12 > 0.98 rail).
  for (const [i, px] of [82.6, 84.6, 86.6].entries()) {
    const pw = 0.92
    const ph = 1.3
    const themeIdx = i === 0 ? 0 : i === 1 ? 9 : 10
    b.block(px, M2_Y + 1.8, -56.71, pw + 0.06, ph + 0.06, 0.045, darkFrame, steel)
    b.wall(px, M2_Y + 1.8, -56.68, pw, ph, 0, posterCardMat(themeIdx, pw, ph, 'hokuriku2026'))
  }
}

// ── 8. Shared Live-Updating Dark-Frame LED Digital Clocks Across All M2 Zones ──

function buildM2Clocks(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'M2 LED digital clocks'
  scene.add(g)

  const b = new Batch(g)
  const map = canvas(512, 179, () => {})
  const ctx = map.image.getContext('2d')!
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
  mat.userData.reactive = 0.8

  const clockSites: readonly [x: number, y: number, z: number, rot: number, ceilY: number][] = [
    [-107, 5.14, 16.42, 0, 5.45], // Clear the lower hall exit sign at the top of 51.
    [-38.1, 5.14, 22.8, 0, 5.45], // Central M2 south junction (complements existing north clock at z=-41.8)
    [-72.8, 5.26, crossingZ, halfPi, 5.66], // South Cross-Corridor midpoint
    [77.6, 5.3, 39.2, halfPi, 5.66], // Midosuji Loop M2 main aisle
    [85.4, 5.34, -55.4, 0, 5.66], // Midosuji 11-Track M2 landing (clear of #56 M2 sign at z=-53.37)
  ]

  for (const [x, y, z, rot, ceilY] of clockSites) {
    const dx = Math.sin(rot)
    const dz = Math.cos(rot)
    b.block(x, y, z, 1.18, 0.44, 0.2, darkFrame, steel, rot)
    b.wall(x + dx * 0.106, y, z + dz * 0.106, 1.08, 0.37, rot, mat)
    b.wall(x - dx * 0.106, y, z - dz * 0.106, 1.08, 0.37, rot + pi, mat)
    const stem = Math.max(0.06, ceilY - (y + 0.22))
    for (const s of [-1, 1]) {
      const ox = Math.cos(rot) * s * 0.42
      const oz = -Math.sin(rot) * s * 0.42
      b.block(x + ox, y + 0.22 + stem * 0.5, z + oz, 0.036, stem, 0.036, 0x67686d, steel)
    }
  }
  b.finish(72)

  let last = ''
  return (time: number, visible: boolean) => {
    g.visible = visible
    if (!visible) return
    const now = clockText(time)
    if (now === last) return
    last = now
    ctx.clearRect(0, 0, 512, 179)
    ctx.fillStyle = '#12131a'
    ctx.fillRect(0, 0, 512, 179)
    label(ctx, now, 256, 89, 134, '#aaccff', 580, 'center')
    map.needsUpdate = true
  }
}

// ── Main Export: Mounted Cleanly in halls.ts by p4-integrator ──

export function m2AmenitiesArt(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'JR Osaka M2 Mezzanines Amenities'
  scene.add(root)

  const b = new Batch(root)
  northLanding(b)
  transferSigns(b)
  buildM2Ceilings(b)
  sealM2WellRims(b)
  platformReveals(b)
  buildM2WallCladding(b)
  buildBurgundyPiers(b)
  buildCentralPilasters(b)
  buildM2SignageAndPosters(b)
  buildMido11TrackM2(b)
  b.finish(86)

  for (const r of m2Restrooms) buildM2Restroom(root, r)
  const tickDevices = services(root)
  for (const bench of m2Benches) buildBench(root, bench)

  const tickClocks = buildM2Clocks(scene)

  return (time: number, p: Pos) => {
    const visible = p.y >= -1.0 && p.y <= 9.5 && p.x > -170 && p.x < 145 && Math.abs(p.z) < 105
    root.visible = visible
    if (visible) tickDevices(time, p)
    tickClocks(time, visible)
  }
}
