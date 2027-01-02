import { transferArt } from './transferArt.ts'
import { stationUnderpass } from './stationUnderpass.ts'
import * as T from 'three'
import {
  Batch,
  contact,
  glow,
  random,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { umedaFaceMaterial, umedaHangingSign } from '../../signage/index.ts'
import { localPoint, onRamp, type Pos, type Point } from '../../../../core/world.ts'
import { ramps } from '../../layout.ts'
import { walkY } from '../../world.ts'
import { ekimae, gardenAvenue } from '../west/westLayout.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addAlabasterPendant, polishedBlackGraniteMat } from '../west/herbisWalk.ts'
import { diamor, foodStands, izumi, nomoka, whity } from './undergroundLayout.ts'
import { rotunda } from './diamorPlaza.ts'
import { eastCorners, fashionableGallery, galleriaMosaic, skylightGlass } from './diamorEast.ts'
import { southCaps } from './diamorStore.ts'
import { walletWindow } from './diamorPopup.ts'
import { tableware } from './cocole.ts'
import { westBranch } from './diamorWest.ts'
import { godivaCafe } from './godiva.ts'
import { cafeAxis } from './godivaLayout.ts'
import { northPassage } from './diamorNorth.ts'
import { newEra } from './diamorNorthLayout.ts'
import { waterTree } from './underPlazas.ts'
import { diamond } from './diamorLayout.ts'
import { casualPassage } from './diamorCasual.ts'
import {
  fashionable,
  hiltonEastSite,
  hiltonWestSite,
  market,
  shopRuns,
  shopCenter,
  variety,
} from './shoppingLanes.ts'
import { Prints, printAtlas, storeSigns } from '../interiors/retail-print.ts'
import { showroom } from '../interiors/retail.ts'
import type { Site } from '../../../../kit/floorplan.ts'

const pearl = 0xe8e7df,
  green = 0x3a6255,
  brass = 0x967756
const face = Math.PI / 2

function eastMall(g: T.Group) {
  const b = new Batch(g)
  const plaster = archPlasterMat()
  const { brushedAluminum, darkCharcoalFrame } = oscRetailPbr()
  const { flamedGranite } = jrPbr()
  for (let i = 0; i < 44; i++) {
    const x = 6.5 + i * 4.71
    for (const d of [-1, 1]) {
      b.block(x, 3.93, d * 5.69, 4.705, 0.47, 0.97, 0xf2f0eb, plaster)
      // Recessed slim warm & cool architectural light troughs (no overexposed solid glow strips)
      b.block(x, 3.69, d * 5.17, 4.62, 0.06, 0.14, 0xffffff, darkCharcoalFrame)
      b.block(x, 3.662, d * 5.17, 4.54, 0.026, 0.068, warm, glow)
      b.block(x, 4.165, d * 2.21, 4.695, 0.068, 0.19, 0xffffff, darkCharcoalFrame)
      b.block(x, 4.132, d * 2.21, 4.62, 0.026, 0.084, 0xe8f4ff, glow)
      b.block(x, 4.153, d * 3.8, 0.044, 0.16, 3.08, 0xffffff, brushedAluminum)
      b.block(x, 0.017, d * 4.92, 4.712, 0.019, 0.095, 0x625248, flamedGranite)
      b.block(x, 0.021, d * 4.67, 4.712, 0.018, 0.035, 0x8b754a, steel)
      b.dot(x, 3.67, d * 5.59, 0.144, 0.05, 0.144, 0xffe9d7, glow, true)
    }
    // Brushed aluminum slatted / wave-ribbed ceiling cleanly tucked below -1.70 (local 4.30)
    b.block(x, 4.215, 0, 4.697, 0.07, 3.92, 0xffffff, brushedAluminum)
    b.block(x, 4.12, 0, 0.052, 0.084, 2.24, 0xffffff, darkCharcoalFrame)
    for (let k = -3; k <= 3; k++) {
      const wave = 0.022 * Math.sin((i * 3 + k) * 0.72)
      b.block(x + 0.27 * k, 4.135 + wave, 0, 0.062, 0.1, 2.1, 0xffffff, brushedAluminum)
    }
    if (i % 6 === 2) for (const d of [-1, 1]) b.block(x, 3.64, d * 3.25, 1.76, 0.08, 0.43, 0xffffff, brushedAluminum)
  }
  for (let i = 0; i < 4; i++) {
    const x = 40 + i * 49
    umedaHangingSign(b, {
      x,
      y: 3.16,
      z: 0,
      w: 5.09,
      h: 0.92,
      rot: -face,
      ceilingY: 4.22,
      theme: 'whity',
      front: { jp: '泉の広場・NOMOKA', en: 'Izumi no Hiroba / Water Tree', arrow: 'up' },
      back: {
        theme: 'metro',
        jp: '梅田駅・阪急電車',
        en: 'Osaka Metro / Hankyu Railway',
        badges: ['M16', 'HK'],
        arrow: 'up',
      },
    })
  }
  b.finish()
}
function marketLights(g: T.Group) {
  const b = new Batch(g)
  const { brushedAluminum, darkCharcoalFrame, walnut, warmOak } = oscRetailPbr()
  for (let i = 0; i < 19; i++) {
    const x = 16.3 + i * 2.71
    // Continuous brushed-aluminum slatted ceiling cleanly tucked below -1.70 (local 4.30)
    b.block(x, 4.215, 0, 2.715, 0.065, 7.65, 0xffffff, brushedAluminum)
    for (const d of [-1, 1]) {
      // Keep the timber valance and izakaya globe lanterns cleanly above and inward
      // of the z = ±3.87 shopfront fascias so every tenant sign stays unobstructed.
      b.block(x, 3.98, d * 3.18, 2.7, 0.24, 1.06, 0xffffff, walnut)
      for (const off of [-0.84, 0, 0.84]) {
        b.pipe(x + off, 4.18, d * 2.26, x + off, 3.64, d * 2.26, 0.015, 0x212124, steel)
        b.dot(x + off, 3.52, d * 2.26, 0.22, 0.34, 0.22, i % 3 ? 0xffdfab : 0xff9b52, glow)
        b.block(x + off, 3.68, d * 2.26, 0.17, 0.072, 0.17, 0x462e27, steel)
      }
      b.pipe(x - 1.4, 4.1, d * 1.58, x + 1.4, 4.1, d * 1.58, 0.084, 0x634433, steel)
      b.block(x, 0.021, d * 3.22, 2.69, 0.022, 0.129, 0xffffff, warmOak)
    }
    b.block(x, 4.12, 0, 0.178, 0.21, 6, 0xffffff, walnut)
  }
  const nomokaFace = umedaFaceMaterial(
    { jp: 'N O M O K A', en: 'Whity Umeda', align: 'center' },
    4.56,
    1.104,
    'whity',
    'NOMOKA entrance',
  )
  b.wall(17.66, 3.25, 0, 4.56, 1.104, -face, nomokaFace)
  b.wall(17.96, 3.25, 0, 4.56, 1.104, face, nomokaFace)
  b.block(17.81, 3.25, 0, 0.25, 1.174, 4.78, 0xffffff, darkCharcoalFrame)
  b.finish()
}

function pierClear(wx: number, wz: number, pad = 0.88) {
  const half = pad * 0.5
  for (const dx of [-pad, -half, 0, half, pad]) {
    for (const dz of [-pad, -half, 0, half, pad]) {
      if (walkY(wx + dx, -6, wz + dz, 0) !== undefined) return false
    }
  }
  return true
}

function avenue(g: T.Group, points: Point[]) {
  const b = new Batch(g)
  const plaster = archPlasterMat()
  const blackGranite = polishedBlackGraniteMat()
  const { brushedBronze } = oscRetailPbr()
  const { flamedGranite } = jrPbr()
  // Good Design Award renewal of Osaka Garden City's Garden Avenue + HERBIS grand walk:
  // continuous crisp white architectural ceilings cleanly below -1.70 (local 4.17),
  // white architectural cross-beams, mirror-gloss black granite mega-pilasters,
  // alabaster bowl pendant chandeliers, and watertight stairwell collars up to 0.00.
  const archY = (u: number) => 3.74 + 0.34 * Math.cos((u / 3.62) * (Math.PI / 2))
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [X, Z] = points[i]
    const length = Math.hypot(X - x, Z - z),
      yaw = Math.atan2(X - x, Z - z)
    const n = Math.max(1, Math.round(length / 6.24))
    const seg = length / n
    for (let j = 0; j < n; j++) {
      const at = (off: number, t = 0) => localPoint(x, z, yaw, off, (j + 0.5) * seg + t)
      const [cx, cz] = at(0)
      const nearStair = ramps.some((r) => r.from.y === -6 && onRamp(r, cx, cz, 4.4))
      const hasSign = j % 7 === 3 || (i === 4 && j === 1)
      const clearWall =
        Math.abs(cx + 130) > 16 &&
        Math.abs(cx + 159) > 12 &&
        Math.abs(cx + 217) > 12 &&
        Math.abs(cx + 262) > 12 &&
        Math.abs(cx + 338) > 12 &&
        Math.abs(cx + 430) > 12 &&
        Math.abs(cx + 481) > 12 &&
        Math.abs(cx + 545) > 16
      // Continuous crisp white architectural ceiling tucked cleanly below -1.70 (local 4.17 = world -1.83)
      if (!nearStair) {
        b.block(cx, 4.17, cz, 9.2, 0.06, seg + 0.04, 0xf6f3ec, plaster, yaw)
        const [bx, bz] = at(0, -seg * 0.5)
        b.block(bx, 4.07, bz, 7.6, 0.16, 0.28, 0xfaf8f2, plaster, yaw)
        b.block(bx, 3.98, bz, 7.56, 0.018, 0.08, 0xffffff, brushedBronze, yaw)
      }
      for (const d of [-1, 1]) {
        const [u, v] = at(d * 3.93)
        b.block(u, 4.012, v, 0.88, 0.245, seg + 0.03, 0xffffff, brushedBronze, yaw)
        const [p, q] = at(d * 3.35)
        b.block(p, 3.92, q, 0.134, 0.058, seg + 0.04, 0xffe9c3, glow, yaw)
        for (const off of [2.7, 3.03]) {
          const [a, c] = at(d * off)
          b.block(a, 0.025, c, 0.067, 0.025, seg, 0x6b5a4d, flamedGranite, yaw)
        }
        if (j % 2 === 1) {
          const [U, V] = at(d * 3.61)
          b.block(U, 3.994, V, 0.17, 0.345, 1.25, 0xffffff, brushedBronze, yaw)
        }
        // Wall-flush mirror-gloss black granite mega-pilasters with bronze base & capital bands
        // (strictly tucked outside corridor walkable boundary on non-junction segments, zero corridor intrusion)
        if (!nearStair && clearWall && j % 2 === 0) {
          const [px, pz] = at(d * 5.26)
          if (pierClear(px, pz, 1.05)) {
            b.block(px, 2.08, pz, 0.26, 4.16, 0.92, 0xffffff, blackGranite, yaw)
            b.block(px, 0.12, pz, 0.3, 0.24, 0.96, 0xffffff, brushedBronze, yaw)
            b.block(px, 4.02, pz, 0.3, 0.22, 0.96, 0xffffff, brushedBronze, yaw)
          }
        }
      }
      if (!nearStair) {
        for (let k = 0; k < 8; k++) {
          const u0 = -3.62 + (k * 7.24) / 8
          const u1 = -3.62 + ((k + 1) * 7.24) / 8
          const [x0, z0] = at(u0)
          const [x1, z1] = at(u1)
          b.pipe(x0, archY(u0), z0, x1, archY(u1), z1, 0.135, 0xcab99b, steel, true)
          b.pipe(x0, archY(u0) - 0.082, z0, x1, archY(u1) - 0.082, z1, 0.046, 0xffe8be, glow, true)
        }
        if (j % 2 === 0 && !hasSign) {
          addAlabasterPendant(b, cx, 4.14, cz, 0.44, 0.33)
        }
      }
      for (const off of [-2.09, 2.09]) {
        const [u, v] = at(off)
        b.dot(u, 4.12, v, 0.22, 0.05, 0.22, 0xffe4b3, glow, true)
      }
      if (hasSign) {
        const [sx, sz] = at(0.1)
        const westEnd = sx <= -316
        const eastEnd = sx > -210
        const dest = westEnd
          ? 'ハービスOSAKA・リッツ・カールトン'
          : eastEnd
            ? 'ハービスPLAZA ENT・四季劇場'
            : 'ハービスOSAKA・ヒルトンプラザ'
        const enDest = westEnd
          ? 'Herbis Osaka / The Ritz-Carlton'
          : eastEnd
            ? 'Herbis Plaza ENT / Osaka Shiki Theatre'
            : 'Herbis Osaka / Hilton Plaza West'
        umedaHangingSign(b, {
          x: sx,
          y: 3.13,
          z: sz,
          w: 5.26,
          h: 0.92,
          rot: yaw + Math.PI,
          ceilingY: 4.12,
          theme: 'herbis',
          front: { jp: dest, en: enDest, arrow: 'up' },
          back: {
            theme: 'umedaTransit',
            jp: 'KITTE大阪・JR大阪駅・西梅田駅',
            en: 'KITTE Osaka / JR Osaka / Nishi-Umeda',
            badges: ['JR', 'Y11'],
            arrow: 'up',
          },
        })
      }
    }
  }
  // Seal all Garden Avenue & Hilton B1→1F stairwells cleanly up to 0.00 (6-71 is sealed in herbisWalk.ts)
  for (const r of ramps) {
    if (r.from.y !== -6 || r.to.y !== 0) continue
    if (r.from.x >= -120 || r.from.z <= 130 || r.from.z >= 260) continue
    if (Math.abs(r.to.x + 204.5) < 1) continue
    const yaw = Math.atan2(r.dx, r.dz)
    addWellCollar(b, {
      x0: -(r.w + 0.1),
      x1: r.w + 0.1,
      z0: -0.72,
      z1: r.length + 0.32,
      yLo: 4.12,
      yHi: 5.995,
      outset: 0.02,
      thickness: 0.16,
      wallColor: 0xf6f3ec,
      trimColor: 0xffffff,
      wallMaterial: plaster,
      trimMaterial: brushedBronze,
      origin: { x: r.from.x, z: r.from.z, yaw },
    })
    const spanW = 2 * (r.w + 0.13)
    const [nx, nz] = localPoint(r.from.x, r.from.z, yaw, 0, -0.4)
    b.block(nx, 5.955, nz, spanW, 0.05, 0.68, 0xf2eee5, plaster, yaw)
    const [sx, sz] = localPoint(r.from.x, r.from.z, yaw, 0, r.length + 0.2)
    b.block(sx, 5.955, sz, spanW, 0.05, 0.28, 0xf2eee5, plaster, yaw)
  }
  b.finish()
}
function hiltonArcade(g: T.Group, start: number, len: number, halfW: number, jp: string, en: string) {
  const b = new Batch(g)
  const plaster = archPlasterMat()
  const blackGranite = polishedBlackGraniteMat()
  const { brushedBronze } = oscRetailPbr()
  const { flamedGranite } = jrPbr()
  const step = 4.5
  const count = Math.max(1, Math.floor(len / step))
  const midIdx = Math.floor(count / 2)
  for (let i = 0; i < count; i++) {
    const seg = len / count
    const x = start + (i + 0.5) * seg
    // Continuous crisp white architectural ceiling cleanly below -1.70 (local 4.17 = world -1.83)
    b.block(x, 4.17, 0, seg + 0.02, 0.06, halfW * 2, 0xf6f3ec, plaster)
    // Crisp white architectural cross-beam + bronze soffit inlay
    b.block(x - seg * 0.5, 4.07, 0, 0.24, 0.16, halfW * 2 - 0.6, 0xfaf8f2, plaster)
    b.block(x - seg * 0.5, 3.98, 0, 0.08, 0.02, halfW * 2 - 0.72, 0xffffff, brushedBronze)
    // Signature alabaster bowl pendant chandeliers (skipping central sign bay)
    if (i !== midIdx) {
      addAlabasterPendant(b, x, 4.14, 0, 0.42, 0.32)
    }
    for (const d of [-1, 1]) {
      // Mirror-gloss black granite upper frieze & wall-flush mega-pilasters with bronze bands
      b.block(x, 3.95, d * (halfW - 0.55), seg + 0.02, 0.34, 0.72, 0xffffff, blackGranite)
      b.block(x, 3.76, d * (halfW - 0.88), seg - 0.08, 0.048, 0.08, 0xffe4b3, glow)
      const [hpx, hpz] = localPoint(g.position.x, g.position.z, g.rotation.y, x - seg * 0.5, d * (halfW + 0.14))
      if (pierClear(hpx, hpz, 0.85)) {
        b.block(x - seg * 0.5, 2.04, d * (halfW + 0.14), 0.32, 4.08, 0.18, 0xffffff, blackGranite)
        b.block(x - seg * 0.5, 0.12, d * (halfW + 0.14), 0.36, 0.24, 0.22, 0xffffff, brushedBronze)
        b.block(x - seg * 0.5, 3.96, d * (halfW + 0.14), 0.36, 0.22, 0.22, 0xffffff, brushedBronze)
      }
      b.block(x, 0.022, d * (halfW - 1.12), seg, 0.02, 0.095, 0xffffff, brushedBronze)
      b.block(x, 0.02, d * (halfW - 1.32), seg, 0.018, 0.04, 0x453528, flamedGranite)
    }
  }
  umedaHangingSign(b, {
    x: start + len * 0.5,
    y: 3.16,
    z: 0,
    w: 4.9,
    h: 0.84,
    rot: -face,
    ceilingY: 4.14,
    theme: 'herbis',
    front: { jp, en, floor: 'B1', arrow: 'up' },
    back: {
      theme: 'umedaTransit',
      jp: '西梅田駅・ガーデンアベニュー',
      en: 'Nishi-Umeda Sta. / Garden Avenue',
      badges: ['Y11'],
      arrow: 'up',
    },
  })
  b.finish()
}
function diamorAisle(g: T.Group, len: number, title: string, start = 14) {
  const b = new Batch(g)
  const mosaicMat = galleriaMosaic()
  const skyMat = skylightGlass()
  const { brushedBronze, travertine } = oscRetailPbr()
  const { flamedGranite, honedMarble } = jrPbr()
  const mosaicGeo = new T.PlaneGeometry(3.4, 3.4)
  const pitch = 4.8
  const hw = 4.32
  const springY = 4.16
  const riseY = 1.18
  const segs = 8
  const halfPi = Math.PI / 2

  const clearRuns: [number, number][] = []
  let activeRun: [number, number] | null = null
  for (let idx = 0, i = start; i < len - 1.5; idx++, i += pitch) {
    const seg = Math.min(pitch, len - i)
    const mid = i + seg * 0.5
    const [wx, wz] = localPoint(g.position.x, g.position.z, g.rotation.y, mid, 0)
    if (ramps.some((r) => r.from.y === -6 && onRamp(r, wx, wz, 4.9))) {
      if (activeRun) {
        clearRuns.push(activeRun)
        activeRun = null
      }
      continue
    }
    if (!activeRun) activeRun = [i, i + seg]
    else activeRun[1] = i + seg

    // Milanese marble floor runners & inlaid Galleria center medallion every 3rd bay
    for (const s of [-1, 1]) {
      b.block(mid, 0.015, s * 4.08, seg - 0.02, 0.018, 0.13, 0x746254, flamedGranite)
      b.block(mid, 0.017, s * 3.9, seg - 0.02, 0.018, 0.16, 0xc97e5a, honedMarble)
      b.block(mid, 0.016, s * 3.72, seg - 0.02, 0.018, 0.12, green, steel)
      // Warm Italian travertine upper entablature cornices above 4.14 m shopfronts + recessed cove glow
      b.block(mid, 4.26, s * 4.62, seg - 0.02, 0.22, 0.78, 0xffffff, travertine)
      b.block(mid, 4.17, s * 4.26, seg - 0.02, 0.046, 0.07, 0xffecc6, glow)
      b.dot(mid, 4.13, s * 4.62, 0.15, 0.04, 0.15, 0xfff0ce, glow, true)
      if (idx % 2 === 1) {
        b.pipe(mid, 4.13, s * 4.24, mid, 3.85, s * 4.24, 0.026, brass, steel)
        b.dot(mid, 3.75, s * 4.24, 0.2, 0.22, 0.2, 0xffe4b0, glow)
      }
    }
    if (idx % 3 === 1) {
      b.block(mid, 0.022, 0, 1, 1, 1, 0xffffff, mosaicMat, 0, -halfPi, 0, mosaicGeo)
    }

    // Arched faux-daylight Galleria barrel skylight vault per clear bay
    for (let k = 0; k < segs; k++) {
      const a0 = -halfPi + (Math.PI * k) / segs
      const a1 = -halfPi + (Math.PI * (k + 1)) / segs
      const z0 = hw * Math.sin(a0),
        y0 = springY + riseY * Math.cos(a0)
      const z1 = hw * Math.sin(a1),
        y1 = springY + riseY * Math.cos(a1)
      const cz = (z0 + z1) * 0.5,
        cy = (y0 + y1) * 0.5
      const chord = Math.hypot(z1 - z0, y1 - y0)
      const tilt = -Math.atan2(y1 - y0, z1 - z0)
      b.block(mid, cy + 0.04, cz, seg - 0.02, 0.04, chord + 0.02, 0xffffff, skyMat, 0, tilt, 0)
      if (k > 0) b.block(mid, y0, z0, seg - 0.02, 0.07, 0.07, 0xede7db, steel)
      b.pipe(i + 0.04, y0 - 0.03, z0, i + 0.04, y1 - 0.03, z1, 0.085, 0xede7db, steel, true)
    }
    b.block(mid, springY + riseY - 0.02, 0, seg - 0.02, 0.1, 0.13, 0xede7db, steel)
  }
  if (activeRun) clearRuns.push(activeRun)
  // Close each skylight vault span with arched Italian travertine end gables & gallery well collars
  for (const [u0, u1] of clearRuns) {
    for (const endU of [u0, u1]) {
      for (let k = 0; k < segs; k++) {
        const a = -halfPi + (Math.PI * (k + 0.5)) / segs
        const z = hw * Math.sin(a)
        const topY = springY + riseY * Math.cos(a)
        const h = Math.max(0.12, topY - 4.12)
        b.block(endU, 4.12 + h * 0.5, z, 0.14, h, (hw * 2) / segs + 0.06, 0xffffff, travertine)
      }
    }
    addWellCollar(b, {
      x0: u0,
      x1: u1,
      z0: -hw,
      z1: hw,
      yLo: 4.24,
      yHi: 5.995,
      outset: 0.04,
      thickness: 0.14,
      wallColor: 0xffffff,
      trimColor: 0xffffff,
      wallMaterial: travertine,
      trimMaterial: brushedBronze,
    })
  }

  const enTitle =
    title === 'マーケットストリート'
      ? 'Market Street · DIAMOR OSAKA'
      : title === 'バラエティストリート'
        ? 'Variety Street · DIAMOR OSAKA'
        : 'DIAMOR OSAKA'
  const signX = title === 'マーケットストリート' ? 68 : 23
  umedaHangingSign(b, {
    x: signX,
    y: 3.22,
    z: 0,
    w: 4.8,
    h: 0.8,
    rot: -face,
    ceilingY: springY + riseY - 0.02,
    theme: 'diamor',
    front: { jp: title, en: enTitle, arrow: 'up' },
    back: {
      jp: '円形広場・JR大阪駅',
      en: 'Circular Plaza / JR Osaka Sta.',
      badges: ['JR'],
      arrow: 'up',
    },
  })
  b.finish()
}
function tenants(g: T.Group, n: number) {
  const b = new Batch(g)
  const plaster = archPlasterMat()
  const { brushedAluminum, darkCharcoalFrame, travertine } = oscRetailPbr()
  const { flamedGranite, honedMarble, paintedSteel } = jrPbr()
  const accent = [0x2a563d, 0x7c4632, 0x264463, 0x3b4d68][n - 1] ?? 0x3b4d68
  const b1Ramps = ramps.filter((r) => r.from.y === -6)
  const clearOfRamp = (lx: number, lz: number) => {
    const [wx, wz] = localPoint(g.position.x, g.position.z, g.rotation.y, lx, lz)
    return !b1Ramps.some((r) => onRamp(r, wx, wz, 4.5))
  }
  const clearOfWalk = (lx: number, lz: number) => {
    const [wx, wz] = localPoint(g.position.x, g.position.z, g.rotation.y, lx, lz)
    return pierClear(wx, wz, 0.96)
  }
  // Main E-W Ekimae B1 corridor with solid finished ceiling cleanly below -1.70 (local 4.18)
  for (let x = -48; x <= 46; x += 4) {
    if (clearOfRamp(x, 0)) {
      b.block(x, 4.18, 0, 4.02, 0.08, 8.9, 0xf2f0eb, plaster)
    }
    b.block(x, 4.107, 0, 0.085, 0.13, 8.13, 0xffffff, brushedAluminum)
    for (const d of [-1, 1]) {
      b.block(x, 4.1, d * 2.64, 3.91, 0.11, 0.34, 0xffffff, darkCharcoalFrame)
      b.block(x, 4.035, d * 2.64, 3.62, 0.028, 0.15, 0xf2f9fe, glow)
      b.block(x, 3.96, d * 3.45, 3.96, 0.14, 0.12, accent, paintedSteel)
      b.block(x, 0.026, d * 2.97, 3.99, 0.021, 0.086, 0x6b4b38, flamedGranite)
      b.block(x, 0.023, d * 2.75, 3.99, 0.018, 0.042, 0xffffff, travertine)
      // Honed marble wall piers with stainless corner guards recessed outside walkable corridor wall (±4.50 m)
      const nearCross = Math.abs(x + 28) < 5.5 || Math.abs(x) < 5.5 || Math.abs(x - 26) < 5.5
      if (x % 8 === 0 && !nearCross && clearOfWalk(x, d * 4.62)) {
        b.block(x, 2.04, d * 4.62, 0.42, 4.08, 0.16, 0xffffff, honedMarble)
        for (const s of [-1, 1]) {
          b.block(x + s * 0.21, 2.04, d * 4.56, 0.036, 4.06, 0.036, 0xc8ced2, steel)
        }
      }
    }
    if (x % 12 === -2 || x % 12 === 10) {
      b.block(x, 3.73, 0, 2, 0.21, 0.878, 0xffffff, brushedAluminum)
      for (let i = -6; i < 7; i++) b.block(x + i * 0.124, 3.61, 0, 0.038, 0.036, 0.746, 0x494952, steel)
    }
  }
  // Solid finished ceilings & wall piers over all three N-S Ekimae cross corridors (closing open soffit voids)
  for (const cx of [-28, 0, 26]) {
    for (const [zStart, zEnd] of [
      [-40, -4.6],
      [4.6, 38],
    ] as const) {
      const span = zEnd - zStart
      const nSeg = Math.max(1, Math.round(span / 4.2))
      const seg = span / nSeg
      for (let j = 0; j < nSeg; j++) {
        const cz = zStart + (j + 0.5) * seg
        if (!clearOfRamp(cx, cz)) continue
        b.block(cx, 4.18, cz, 8.1, 0.08, seg + 0.03, 0xf2f0eb, plaster)
        b.block(cx, 4.1, cz, 7.6, 0.11, 0.09, 0xffffff, brushedAluminum)
        for (const d of [-1, 1]) {
          b.block(cx + d * 2.2, 4.09, cz, 0.26, 0.1, seg - 0.12, 0xffffff, darkCharcoalFrame)
          b.block(cx + d * 2.2, 4.03, cz, 0.12, 0.028, seg - 0.24, 0xf2f9fe, glow)
          b.block(cx + d * 3.55, 3.96, cz, 0.12, 0.14, seg, accent, paintedSteel)
          if (j % 2 === 0 && clearOfWalk(cx + d * 4.14, cz)) {
            b.block(cx + d * 4.14, 2.04, cz, 0.16, 4.08, 0.44, 0xffffff, honedMarble)
            for (const s of [-1, 1]) {
              b.block(cx + d * 4.08, 2.04, cz + s * 0.22, 0.036, 4.06, 0.036, 0xc8ced2, steel)
            }
          }
        }
      }
    }
  }
  for (const sx of [-28, -8, 26]) {
    umedaHangingSign(b, {
      x: sx,
      y: 2.95,
      z: 0,
      w: 4.62,
      h: 0.76,
      rot: -face,
      ceilingY: 4.14,
      theme: 'umedaTransit',
      front: { jp: '大阪駅前第' + n + 'ビル', en: 'Osaka Ekimae Building ' + n, floor: 'B1', arrow: 'up' },
      back: {
        jp: 'ディアモール大阪・JR北新地駅',
        en: 'Diamor Osaka / JR Kitashinchi',
        badges: ['H44'],
        arrow: 'up',
      },
    })
  }
  b.finish()
}

function hanshin(b: Batch) {
  const rng = random(816)
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  const { brushedBronze, champagneLimestone, travertine, walnut, warmOak } = oscRetailPbr()
  const { honedMarble } = jrPbr()
  const names = [
    '洋菓子',
    '和菓子',
    'ベーカリー',
    '銘菓',
    'お弁当',
    '和惣菜',
    '精肉',
    '鮮魚',
    '青果',
    '海苔',
    'グロサリー',
    'ワイン',
    '洋惣菜',
    '寿司',
  ]
  for (const [i, [x, z]] of foodStands.entries()) {
    const tint = [0xe8d4c4, 0xdfc4c0, 0xf2e4d6, 0xd8cec4][i % 4]
    b.block(x, 0.47, z, 12.86, 0.94, 4.31, tint, walnut)
    b.block(x, 0.93, z, 12.92, 0.081, 4.43, 0xffffff, honedMarble)
    b.block(x, 0.998, z, 12.9, 0.046, 4.38, 0xffffff, champagneLimestone)
    b.block(x, 1.31, z, 12.88, 0.671, 4.31, ARCH_GLASS_COLOR, lowIron)
    b.block(x, 1.3, z, 12.64, 0.87, 0.62, tint, walnut)
    for (const d of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        const u = x - 5.69 + j * 1.264
        b.block(u, 1.053, z + d * 1.287, 1.221, 0.059, 1.5, 0xffffff, champagneLimestone)
        for (let k = 0; k < 4; k++) {
          const h = 0.12 + rng() * 0.21
          const c = [0x9d442b, 0xffcf81, 0xb8c079, 0xe8c9b6, 0x884534, 0xefb294][(i + j + k) % 6]
          b.block(
            u + ((k % 2) - 0.5) * 0.56,
            1.08 + h / 2,
            z + d * (0.964 + 0.628 * Math.floor(k / 2)),
            0.47,
            h,
            0.56,
            c,
          )
          b.block(
            u + ((k % 2) - 0.5) * 0.56,
            1.086 + h,
            z + d * (0.964 + 0.628 * Math.floor(k / 2)),
            0.113,
            0.011,
            0.57,
            0xecdeb9,
          )
        }
        b.block(u, 1.048, z + d * 2.056, 0.34, 0.117, 0.042, 0xffefd4)
        b.block(u, 1.048, z + d * 2.087, 0.19, 0.017, 0.014, 0x904124)
      }
      b.block(x, 1.66, z + d * 2.116, 12.81, 0.062, 0.073, warm, glow)
      b.block(x, d > 0 ? 3.3 : 3.21, z + d * 1.91, 12.83, 0.32, 0.63, 0xffffff, travertine)
      b.block(x, 3.153, z + d * 2.101, 4.666, 1.104, 0.254, 0xffffff, walnut)
      b.wall(
        x,
        3.153,
        z + d * 2.241,
        4.5,
        1.01,
        d === 1 ? 0 : Math.PI,
        umedaFaceMaterial(
          { jp: names[i], en: 'HANSHIN FOOD HALL', floor: 'B1', align: 'center' },
          4.5,
          1.01,
          'hanshinDept',
          `Hanshin B1 ${names[i]}`,
        ),
      )
      // Grounded Italian travertine piers with brushed bronze base & capital bands (inside counter footprint)
      for (const side of [-1, 1]) {
        const px = x + side * 5.91
        const pz = z + d * 1.83
        b.block(px, 1.72, pz, 0.36, 3.44, 0.36, 0xffffff, travertine)
        b.block(px, 0.12, pz, 0.4, 0.24, 0.4, 0xffffff, brushedBronze)
        b.block(px, 3.32, pz, 0.4, 0.18, 0.4, 0xffffff, brushedBronze)
      }
    }
    contact(b, x, 0, z, 14, 5.9)
  }
  // Hanshin B1 Food Hall warm honey-oak slatted ceiling + architectural linear light troughs
  for (let j = 0; j < 20; j++) {
    const z = 185 + j * 2.85
    const span = z > 214 && z < 232 ? 121 : 138
    const open = ramps.find(
      (r) =>
        r.from.y === -6 &&
        r.from.x > 20 &&
        r.to.x < 137 &&
        r.from.x < 137 &&
        r.to.x > 20 &&
        Math.abs(r.from.z - z) < r.w + 1.44 &&
        r.from.z > 183 &&
        r.from.z < 240,
    )
    const runs = open
      ? [
          [20, Math.min(open.from.x, open.to.x) - 0.57],
          [Math.max(open.from.x, open.to.x) + 0.57, 20 + span],
        ]
      : [[20, 20 + span]]
    for (const [from, end] of runs) {
      const midX = (from + end) / 2
      const runW = end - from
      b.block(midX, 4.45, z, runW, 0.14, 2.846, 0xf3eee4, plaster)
      for (const dz of [-1.05, -0.35, 0.35, 1.05]) {
        b.block(midX, 4.335, z + dz, runW, 0.1, 0.16, 0xffffff, warmOak)
      }
      b.block(midX, 4.345, z, runW, 0.04, 0.18, 0xffffff, brushedBronze)
      for (let x = from + 4; x < end - 2; x += 7) b.block(x, 4.295, z, 3.2, 0.042, 0.11, warm, glow)
    }
  }
  // Snack Park warm oak slatted ceiling & linear light troughs
  b.block(140, 4.45, 257, 42, 0.14, 31.9, 0xf3eee4, plaster)
  for (let z = 242; z <= 272; z += 1.5) {
    b.block(140, 4.355, z, 41.2, 0.09, 0.16, 0xffffff, warmOak)
  }
  for (let j = 0; j < 7; j++) b.block(140, 4.3, 244 + j * 4.5, 40, 0.045, 0.12, 0xfff1e5, glow)
  // Seal all Hanshin B1→1F stair & escalator openings cleanly up to 0.00
  for (const r of ramps) {
    if (r.from.y !== -6 || r.to.y !== 0) continue
    if (r.from.x <= 10 || r.from.x >= 165 || r.from.z <= 185 || r.from.z >= 345) continue
    const yaw = Math.atan2(r.dx, r.dz)
    addWellCollar(b, {
      x0: -(r.w + 0.1),
      x1: r.w + 0.1,
      z0: -0.72,
      z1: r.length + 0.32,
      yLo: 4.3,
      yHi: 5.995,
      outset: 0.02,
      thickness: 0.16,
      wallColor: 0xffffff,
      trimColor: 0xffffff,
      wallMaterial: travertine,
      trimMaterial: brushedBronze,
      origin: { x: r.from.x, z: r.from.z, yaw },
    })
    const spanW = 2 * (r.w + 0.13)
    const [nx, nz] = localPoint(r.from.x, r.from.z, yaw, 0, -0.4)
    b.block(nx, 5.955, nz, spanW, 0.05, 0.68, 0xf3eee4, plaster, yaw)
    const [sx, sz] = localPoint(r.from.x, r.from.z, yaw, 0, r.length + 0.2)
    b.block(sx, 5.955, sz, spanW, 0.05, 0.28, 0xf3eee4, plaster, yaw)
  }
  umedaHangingSign(b, {
    x: 139,
    y: 3.19,
    z: 255,
    w: 4.8,
    h: 0.8,
    rot: Math.PI,
    ceilingY: 4.45,
    theme: 'hanshinDept',
    front: { jp: 'スナックパーク', en: 'Snack Park', floor: 'B1', arrow: 'up' },
    back: {
      jp: '阪神食品館・大阪メトロ',
      en: 'Hanshin Food Hall / Osaka Metro',
      badges: ['M16', 'T20'],
      arrow: 'up',
    },
  })
  umedaHangingSign(b, {
    x: 74,
    y: 3.34,
    z: 194,
    w: 6.3,
    h: 0.88,
    rot: Math.PI,
    ceilingY: 4.45,
    theme: 'hanshinDept',
    front: { jp: '阪神梅田本店 阪神食品館', en: 'Hanshin Department Store Food Hall', arrow: 'up' },
    back: {
      theme: 'umedaExit',
      jp: '阪神大阪梅田駅・JR大阪駅',
      en: 'Hanshin Osaka-Umeda / JR Osaka Sta.',
      badges: ['HS', 'JR'],
      arrow: 'up',
    },
  })
  b.finish()
}

export function arcades(scene: T.Scene) {
  const parts: { g: T.Group; x: number; z: number; r: number }[] = []
  const origin = { x: 0, z: 0, yaw: 0 }
  function part(name: string, x: number, z: number, r: number, site: Site = origin) {
    const g = new T.Group()
    g.position.set(site.x, -6, site.z)
    g.rotation.y = site.yaw
    g.name = name
    parts.push({ g, x, z, r })
    scene.add(g)
    return g
  }
  const tree = waterTree(part('Water Tree', 449, 319, 134, izumi))
  casualPassage(part('カジュアルストリート', -40, 290, 122, diamond))
  rotunda(part('Diamor rotunda', diamor.x, diamor.z, 123, diamor))
  eastCorners(part('Diamor east corners', diamor.x + 8, diamor.z + 8, 123))
  northPassage(part('Diamor north passage', -4, 214, 114))
  walletWindow(part('DIAMOR and.', -20, 266, 71))
  tableware(part('CocoLe by le-noble', -20, 254, 65))
  westBranch(part('Diamor west branch', -29, 256, 91))
  const desserts = godivaCafe(part('GODIVA café DIAMOR OSAKA', -23, 248, 78, cafeAxis))
  const headwear = southCaps(part('New Era Umeda South', newEra.x, newEra.z, 81, newEra))
  eastMall(part('Whity East Mall', 343, 260, 206, whity))
  marketLights(part('NOMOKA', 468, 279, 94, nomoka))
  avenue(part('Garden Avenue', -356, 167, 354), gardenAvenue)
  hiltonArcade(
    part('Hilton Plaza West B1', -203, 180, 96, hiltonWestSite),
    3,
    21,
    4.6,
    'ヒルトンプラザ ウエスト',
    'HILTON PLAZA WEST',
  )
  hiltonArcade(
    part('Hilton Plaza East B1', -128, 222, 96, hiltonEastSite),
    12,
    34,
    4.1,
    'ヒルトンプラザ イースト',
    'HILTON PLAZA EAST',
  )
  for (const a of ekimae) tenants(part('Ekimae ' + a.n, a.x, a.z, 122, a), a.n)
  for (const [site, len, title, start] of [
    [market, 145, 'マーケットストリート', 29.5],
    [variety, 78, 'バラエティストリート', 14],
  ] as const) {
    diamorAisle(part(title, site.x, site.z, len + 69, site), len, title, start)
  }
  const snow = fashionableGallery(part('ファッショナブルストリート', fashionable.x, fashionable.z, 214, fashionable))
  const concourses = transferArt(scene)
  hanshin(new Batch(part('Hanshin food hall', 84, 216, 148)))
  stationUnderpass(part('JR Osaka B1 Underpasses', 0, 4, 218))
  const labels = storeSigns(shopRuns.flatMap((a) => a.tenants)),
    atlas = printAtlas(scene)
  const pane = archGlass()
  for (const [i, r] of shopRuns.entries()) {
    const [x, z] = shopCenter(r)
    const site = { x, z, yaw: r.site.yaw + (r.edge > 0 ? Math.PI : 0) }
    const root = part('B1 ' + i, x, z, 62 + r.length / 2, site)
    const shell = new Batch(root),
      stock = new Batch(root),
      prints = new Prints(labels)
    const w = r.length / r.tenants.length
    for (const [j, [name, key]] of r.tenants.entries()) {
      prints.select(name)
      const x = ((j + 0.5) * w - r.length / 2) * (r.edge > 0 ? -1 : 1)
      showroom(shell, stock, prints, pane, key, 300 + i * 7 + j, x, 0, 0, 0, w, 4.14)
    }
    prints.flush(shell, atlas)
    shell.finish(87)
    stock.finish(34)
  }
  return (time: number, p: Pos) => {
    for (const { g, x, z, r } of parts)
      g.visible = p.y < -0.75 && p.y > -11 && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r
    desserts.visible = Math.hypot(p.x + 23, p.z - 248) < 44
    headwear.visible = Math.hypot(p.x - newEra.x, p.z - newEra.z) < 46
    concourses(time, p)
    tree(time)
    snow(time)
  }
}
