import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glow,
  label,
  random,
  steel,
  warm,
} from '../../../../core/art.ts'
import { signMaterial, umedaHangingSign } from '../../signage/index.ts'
import { archGlass, ARCH_GLASS_COLOR, drawPortalThreshold } from '../../station/portalKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { localPoint, orientedRect, type Point, type Pos } from '../../../../core/world.ts'
import type { Site } from '../../../../kit/floorplan.ts'
import { glazedStrip, wallRuns } from '../interiors/office.ts'
import { showcases } from '../interiors/showcases.ts'
import { greeneryKit } from './parkFlora.ts'
import { planter } from '../interiors/planter.ts'
import { marketHall } from '../east/marketHall.ts'
import {
  canopy,
  courtPosts,
  courts,
  gardenLink,
  fronts,
  gateTower,
  ggo,
  ggoRows,
  GGO_GATE_ESC_2TO3,
  GGO_NORTH_ESC_2TO3,
  GGO_PARK_ESC_2TO3,
  hotelCores,
  jamCores,
  jamSite,
  lobbyPillars,
  northPillars,
  plantedEdges,
  southSite,
  spans,
} from './ggoLayout.ts'

const pi = Math.PI,
  bronze = 0x846041,
  metal = 0x393d3f,
  silver = 0xbfc2be
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 20)

// 1F -> 2F escalator well cutouts in Gate Tower (southSite) & North JAM BASE (jamSite)
const GATE_ESC_1TO2_WELLS: readonly [u0: number, u1: number, v0: number, v1: number][] = [
  [-26.5, -11.5, 27.4, 31.88],
  [-89.6, -75.8, 30.86, 35.48],
]
const NORTH_ESC_1TO2_WELLS: readonly [u0: number, u1: number, v0: number, v1: number][] = [
  [-36.1, -31.9, -26.6, -11.0],
  [-6.74, -2.22, -19.1, -5.6],
]

function rectRing(u0: number, u1: number, v0: number, v1: number): Point[] {
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]
}

function boxHole(u: number, v: number, half: number): Point[] {
  return rectRing(u - half, u + half, v - half, v + half)
}

function slabUpWithHoles(outline: readonly Point[], holes: readonly (readonly Point[])[]) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  for (const ring of holes) {
    shape.holes.push(new T.Path(ring.map(([x, z]) => new T.Vector2(x, -z))))
  }
  return new T.ShapeGeometry(shape)
}

function slabDownWithHoles(outline: readonly Point[], holes: readonly (readonly Point[])[]) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z)))
  for (const ring of holes) {
    shape.holes.push(new T.Path(ring.map(([x, z]) => new T.Vector2(x, z))))
  }
  return new T.ShapeGeometry(shape)
}

function nameplate(title: string, worldW: number, worldH: number, color = '#fffcef') {
  const aspect = Math.max(1, worldW / Math.max(0.1, worldH))
  const w = Math.min(2048, Math.max(512, Math.round(aspect >= 8 ? 2048 : 256 * aspect)))
  const h = Math.max(96, Math.round(w / aspect))
  const map = canvas(w, h, (c) => {
    label(c, title, w / 2, h * 0.52, h * 0.68, color, 505, 'center', w * 0.96)
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.34, color: new T.Color(1.72, 1.69, 1.62) })
}

function fasciae(g: T.Group, site: Site) {
  const b = new Batch(g),
    fine = new Batch(g)
  const pbr = oscRetailPbr()
  const jp = jrPbr()
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  const north = site === jamSite
  const backing = glazedStrip(north ? 187 : 647, 0x333944, true, 1, 10)
  const lipMat = north ? pbr.brushedAluminum : pbr.brushedBronze
  const lipTint = north ? 0xe0e4e6 : 0xe4ccb0
  for (const { site: loc, x, y, z, yaw, length: w, open, opaque } of fronts) {
    if (loc !== site) continue
    function panel(
      u: number,
      h: number,
      v: number,
      W: number,
      H: number,
      D: number,
      color: number,
      m: T.Material = plaster,
      batch = b,
    ) {
      const [a, c] = localPoint(x, z, yaw, u, v)
      batch.block(a, y + h, c, W, H, D, color, m, yaw)
    }
    panel(0, 5.56, 0.06, w + 0.03, 0.996, 0.56, lipTint, lipMat)
    panel(0, 5.114, 0.39, w + 0.045, 0.144, 0.216, metal, steel)
    panel(0, 5.011, 0.331, w + 0.06, 0.048, 0.121, warm, glow)
    if (open) {
      const extraWide = w > 14
      const [wx, wz] = localPoint(site.x, site.z, site.yaw, x, z)
      const nearRamp = ggo.ramps.some(
        (r) =>
          (r.from.y === y && Math.hypot(r.from.x - wx, r.from.z - wz) < w / 2 + 2.2) ||
          (r.to.y === y && Math.hypot(r.to.x - wx, r.to.z - wz) < w / 2 + 2.2),
      )
      drawPortalThreshold(b, {
        x,
        y,
        z,
        yaw,
        width: w - 0.04,
        doorHeight: 2.95,
        topHeight: 5.05,
        frameColor: 0x32363b,
        accentColor: 0xbab5aa,
        depth: 0.34,
        doors: extraWide ? 'none' : 'open-in',
        doorLeafDepth: Math.min(0.86, Math.max(0.62, w * 0.14)),
        transom: true,
        mat: !extraWide && !nearRamp,
        matSide: -1,
        downlight: true,
      })
      continue
    }
    for (const d of [-1, 1]) panel((w / 2 - 0.064) * d, 2.47, 0, 0.127, 5.11, 0.164, metal, steel)
    if (opaque) {
      const sections = Math.ceil(w / 16)
      for (let i = 0; i < sections; i++) {
        const [X, Z] = localPoint(x, z, yaw, ((i + 0.5 - sections / 2) * w) / sections, -0.26)
        b.wall(X, y + 2.51, Z, w / sections + 0.03, 5.21, yaw, backing)
      }
    }
    panel(0, 2.49, 0, w, 5.08, 0.043, ARCH_GLASS_COLOR, lowIron)
    panel(0, 0.136, 0, w, 0.264, 0.176, 0x494a4a, steel)
    const n = Math.ceil(w / 1.622)
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5 - n * 0.5) * w) / n
      panel(u - w / n / 2, 2.568, 0, 0.089, 5.14, 0.125, metal, steel)
      panel(u, 5.517, 0.357, w / n - 0.041, 0.745, 0.052, lipTint, lipMat)
      panel(u, 2.14, 0.117, 0.034, 3.11, 0.19, silver, steel, fine)
      if (!north)
        for (let k = 0; k < 4; k++)
          panel(u + ((k - 1.5) * w) / n / 4, 5.48, 0.391, 0.038, 0.776, 0.132, bronze, steel, fine)
      if (i % 4 === 0) panel(u, 4.87, 0.34, 0.154, 0.085, 0.143, 0xffedc9, glow, fine)
    }
  }
  // Complete FrontSide PBR 1F (y=5.45) & 2F (y=11.45) ceilings for North JAM BASE & South Gate Tower
  // (redundant Park Tower 11.83 lid removed — Park Tower 1F/2F ceilings live in ggoSouthUpperArt.ts)
  if (north) {
    const liftHole = boxHole(-28.0, -32.0, 1.4)
    const north1fHoles = [...NORTH_ESC_1TO2_WELLS.map(([u0, u1, v0, v1]) => rectRing(u0, u1, v0, v1)), liftHole]
    const north1fCeil = slabDownWithHoles(canopy, north1fHoles)
    b.block(0, 5.45, 0, 1, 1, 1, 0xeae4da, pbr.matteWhiteCeiling, 0, pi / 2, 0, north1fCeil)
    for (const [u0, u1, v0, v1] of NORTH_ESC_1TO2_WELLS) {
      addWellCollar(b, {
        x0: u0,
        x1: u1,
        z0: v0,
        z1: v1,
        yLo: 5.43,
        yHi: 5.98,
        wallColor: 0xe4dfd6,
        trimColor: 0x3b3f44,
        wallMaterial: plaster,
      })
    }
    const north2fCeil = slabDownWithHoles(canopy, [GGO_NORTH_ESC_2TO3.hole, liftHole])
    b.block(0, 11.45, 0, 1, 1, 1, 0xeae4da, pbr.matteWhiteCeiling, 0, pi / 2, 0, north2fCeil)
  } else {
    const liftHole = boxHole(-21.8, 12.1, 1.4)
    const gate1fHoles = [...GATE_ESC_1TO2_WELLS.map(([u0, u1, v0, v1]) => rectRing(u0, u1, v0, v1)), liftHole]
    const gate1fCeil = slabDownWithHoles(gateTower, gate1fHoles)
    b.block(0, 5.45, 0, 1, 1, 1, 0xeae4da, pbr.matteWhiteCeiling, 0, pi / 2, 0, gate1fCeil)
    for (const [u0, u1, v0, v1] of GATE_ESC_1TO2_WELLS) {
      addWellCollar(b, {
        x0: u0,
        x1: u1,
        z0: v0,
        z1: v1,
        yLo: 5.43,
        yHi: 5.98,
        wallColor: 0xe6e0d4,
        trimColor: 0x4a423a,
        wallMaterial: plaster,
      })
    }
    const gate2fHoles = [GGO_GATE_ESC_2TO3.hole, liftHole]
    const gate2fCeil = slabDownWithHoles(gateTower, gate2fHoles)
    b.block(0, 11.45, 0, 1, 1, 1, 0xeae4da, pbr.matteWhiteCeiling, 0, pi / 2, 0, gate2fCeil)
    // Upward FrontSide podium roof cap at y = 11.83 sealing west Gate Tower podium outside 3F slab (0 DoubleSide)
    const gate2fRoofUp = slabUpWithHoles(gateTower, gate2fHoles)
    b.block(0, 11.83, 0, 1, 1, 1, 0x72757a, jp.flamedGranite, 0, -pi / 2, 0, gate2fRoofUp)
  }
  const anchors = north ? northPillars : lobbyPillars
  for (const [x, z] of anchors) {
    b.block(x, 5.93, z, 0.945, 11.86, 0.945, 0xe8dfd2, pbr.champagneLimestone, 0, 0, 0, cylinder)
    for (const y of [0, 6]) {
      b.pipe(x, y, z, x, y + 0.221, z, 0.992, metal, steel)
      b.pipe(x, y + 5.29, z, x, y + 5.36, z, 1.057, 0xffefd2, glow)
      b.pipe(x, y + 5.37, z, x, y + 5.48, z, 1.07, bronze, steel)
      contact(b, x, y + 0.009, z, 2.84, 2.84)
    }
  }
  b.finish()
  fine.finish(94)
}

function elevatorHalls(g: T.Group, north: boolean) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const cores = north ? jamCores : hotelCores
  const name = north ? 'JAM BASE' : 'HOTEL HANKYU GRAN RESPIRE OSAKA'
  const lastW = Math.min(cores[cores.length - 1][2] - 0.51, 13.1)
  const place = nameplate(name, lastW, 0.969)
  for (const [i, [x, z, w, d, a]] of cores.entries()) {
    b.block(x, 5.96, z, w - 0.131, 11.94, d - 0.29, 0x5c5b58, plaster, a)
    for (const y of [0, 6])
      for (const sign of [-1, 1]) {
        const yaw = a + (sign < 0 ? pi : 0)
        const strip = (
          u: number,
          h: number,
          inset: number,
          W: number,
          H: number,
          D: number,
          color: number,
          m: T.Material = plaster,
        ) => {
          const [X, Z] = localPoint(x, z, yaw, u, d / 2 - inset)
          b.block(X, y + h, Z, W, H, D, color, m, yaw)
        }
        const n = Math.max(1, Math.floor(w / 4.27))
        for (let j = 0; j < n; j++) {
          const u = w * ((j + 0.5) / n - 0.5)
          strip(u, 2.84, 0.091, w / n - 0.054, 5.81, 0.09, 0x9c9084, pbr.travertine)
          const color = i === cores.length - 1 ? 0x383635 : 0x606975
          strip(u, 1.452, 0.061, 2.716, 2.89, 0.06, color, steel)
          for (const dir of [-1, 1]) strip(u + 0.564 * dir, 1.294, 0.031, 1.112, 2.58, 0.039, silver, steel)
          strip(u, 2.739, 0.027, 0.436, 0.143, 0.034, 0xd8d6d2, pbr.darkCharcoalFrame)
          strip(u, 2.746, 0.008, 0.11, 0.081, 0.01, warm, glow)
          strip(u + 1.48, 1.19, 0.052, 0.154, 0.52, 0.072, metal, steel)
          strip(u + 1.48, 1.239, 0.012, 0.078, 0.061, 0.014, 0xffda91, glow)
        }
        strip(0, 5.21, 0.069, w - 0.11, 0.043, 0.059, 0xffd29c, glow)
        const [X, Z] = localPoint(x, z, yaw, 0, d / 2 - 0.017)
        if (i === cores.length - 1) b.wall(X, y + 3.92, Z, Math.min(w - 0.51, 13.1), 0.969, yaw, place)
      }
  }
  b.finish(144)
}

function skyBridges(g: T.Group) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  for (const [i, edge] of courts.entries()) {
    // courts[0]: enclosed 2F skybridge directly beneath 3F skybridge (close 0.21 m gap to 11.55 fascia)
    // courts[1]: west 2F outdoor bridge with authentic low louvered charcoal canopy (y = 10.55)
    const isLowCanopy = i === 1
    const base = isLowCanopy ? 10.55 : 11.34
    const ceilDown = slabDownWithHoles(edge, [])
    b.block(
      0,
      base,
      0,
      1,
      1,
      1,
      isLowCanopy ? 0x323539 : 0xdcd3c6,
      isLowCanopy ? plaster : pbr.matteWhiteCeiling,
      0,
      pi / 2,
      0,
      ceilDown,
    )
    if (isLowCanopy) {
      const capUp = slabUpWithHoles(edge, [])
      b.block(0, base + 0.37, 0, 1, 1, 1, 0xd8dce0, pbr.darkCharcoalFrame, 0, -pi / 2, 0, capUp)
    }
    for (const [u, v] of courtPosts[i]) {
      b.pipe(
        u,
        6,
        v,
        u,
        base,
        v,
        isLowCanopy ? 0.22 : 0.144,
        isLowCanopy ? 0xe0e2e5 : 0xc5b4a2,
        isLowCanopy ? pbr.darkCharcoalFrame : steel,
      )
      if (isLowCanopy) b.pipe(u, 6, v, u, 6.14, v, 0.3, 0x2d3035, steel)
    }
    wallRuns(edge, (x, z, a, w) => {
      if (w < 11) return
      if (isLowCanopy) {
        // Slim dark-charcoal canopy perimeter fascia [10.54..10.92] + warm recessed edge cove [10.48..10.52]
        b.block(x, base + 0.18, z, w, 0.38, 0.34, 0xe0e2e5, pbr.darkCharcoalFrame, a)
        b.block(x, base - 0.04, z, w - 0.2, 0.044, 0.14, 0xfde4ba, glow, a)
        // Architectural underside dark-steel louvers along the low canopy span
        for (let t = 0.6; t < w - 0.5; t += 0.55) {
          const [u, v] = localPoint(x, z, a, t - w / 2, 0)
          b.block(u, base - 0.06, v, 0.05, 0.09, 0.26, 0x2e3136, steel, a)
        }
      } else {
        // Extend courts[0] fascia cleanly from 10.58 up to 11.548 (closing 0.21 m gap to 3F skybridge 11.55 fascia!)
        b.block(x, 11.064, z, w, 0.968, 0.34, 0xd8c2a6, pbr.brushedBronze, a)
        b.block(x, 10.535, z, w, 0.048, 0.4, 0xfde4ba, glow, a)
      }
      // 2F deck underside fascia & vertical bronze fins
      b.block(x, 5.48, z, w, 1.04, 0.35, 0xc8a47c, pbr.brushedBronze, a)
      b.block(x, 5.01, z, w, 0.079, 0.414, warm, glow, a)
      for (let t = 0; t < w; t += 0.33) {
        const [u, v] = localPoint(x, z, a, t - w / 2, 0)
        b.block(u, 5.47, v, 0.069, 0.91, 0.455, 0xa67244, steel, a)
      }
    })
  }
  b.finish(139)
}

function gallery(g: T.Group) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const jp = jrPbr()
  const info = signMaterial(
    'ggo-south-b1-directory',
    6.27,
    1.61,
    (c, w, h) => {
      c.fillStyle = '#213435'
      c.fillRect(0, 0, w, h)
      label(c, 'GRAND GREEN OSAKA', w * 0.5, h * 0.19, h * 0.21, '#efede3', 450, 'center', w * 0.9)
      c.fillStyle = '#bbb797'
      c.fillRect(w * 0.04, h * 0.39, w * 0.92, Math.max(2, h * 0.008))
      label(c, '南館 B1F', w * 0.05, h * 0.57, h * 0.145, '#edf2e8', 700, 'left', w * 0.22)
      label(c, 'Time Out Market Osaka', w * 0.28, h * 0.57, h * 0.14, '#e3cd9d', 600, 'left', w * 0.67)
      label(c, '南館 1・2F', w * 0.05, h * 0.8, h * 0.14, '#edf2e8', 700, 'left', w * 0.22)
      label(c, 'Shops & Restaurants', w * 0.28, h * 0.8, h * 0.14, '#e3cd9d', 600, 'left', w * 0.67)
    },
    {
      pxPerMeter: 220,
      maxW: 1536,
      maxH: 512,
      lit: true,
      name: 'Grand Green B1 directory',
      theme: 'grandGreen',
      texts: ['GRAND GREEN OSAKA', '南館 B1F', 'Time Out Market Osaka', '南館 1・2F', 'Shops & Restaurants'],
      role: 'directory',
    },
  )
  for (let i = 1; i < gardenLink.length - 1; i++) {
    const [x, z] = gardenLink[i - 1],
      [X, Z] = gardenLink[i],
      l = Math.hypot(X - x, Z - z),
      a = Math.atan2(X - x, Z - z)
    const n = Math.ceil(l / 2.26)
    for (let j = 0; j < n; j++) {
      const [u, v] = localPoint(x, z, a, 0, ((j + 0.5) * l) / n)
      b.block(u, -1.804, v, 9.36, 0.171, 0.19, 0xe2ccb6, pbr.walnut, a)
      for (const d of [-1, 1]) {
        const [q, r] = localPoint(u, v, a, 3.63 * d, 0)
        b.block(q, -1.914, r, 0.23, 0.119, l / n, 0x605957, steel, a)
        b.block(q, -1.993, r, 0.107, 0.056, l / n, 0xffdeaa, glow, a)
        b.block(q, -5.988, r, 0.113, 0.015, l / n, 0x886553, steel, a)
      }
      const [q, r] = localPoint(u, v, a, 1.21, 0)
      b.block(q, -5.981, r, 0.319, 0.031, l / n, 0xffffff, jp.tactilePbr, a)
      for (const h of [-0.104, -0.035, 0.035, 0.104]) {
        const [U, V] = localPoint(q, r, a, h, 0)
        b.block(U, -5.961, V, 0.021, 0.014, l / n, 0xffffff, jp.tactilePbr, a)
      }
    }
    if (i === 3 || i === 5) {
      const toSouth = i === 3
      umedaHangingSign(b, {
        x: (x + X) / 2,
        y: -2.82,
        z: (z + Z) / 2,
        w: 5.34,
        h: 0.84,
        rot: a + (toSouth ? pi : 0),
        ceilingY: -1.82,
        theme: 'grandGreen',
        front: toSouth
          ? { jp: 'グラングリーン大阪 南館', en: 'Grand Green Osaka South', arrow: 'up' }
          : { jp: 'JR大阪駅・うめきた地下口', en: 'JR Osaka Station / Umekita Gate', badges: ['JR'], arrow: 'up' },
        back: toSouth
          ? { jp: 'JR大阪駅・うめきた地下口', en: 'JR Osaka Station / Umekita Gate', badges: ['JR'], arrow: 'up' }
          : { jp: 'グラングリーン大阪 南館', en: 'Grand Green Osaka South / Time Out Market', arrow: 'up' },
        name: toSouth ? 'Grand Green B1 approach South' : 'Grand Green B1 approach JR',
      })
      for (const d of [-1, 1]) {
        const [q, r] = localPoint(x, z, a, d * 4.74, l / 2)
        b.wall(q, -4.12, r, 6.27, 1.61, a - (d * pi) / 2, info)
      }
    }
  }
  b.finish(95)
}

function signs(g: T.Group, kit: ReturnType<typeof greeneryKit>) {
  const b = new Batch(g)
  const [X, Z, w, , angle] = plantedEdges[0]
  for (const [i, [x, z, width, depth, yaw]] of plantedEdges.entries()) {
    planter(b, kit, x, 0, z, width, depth, yaw, 169 + i, i === 0 ? 0 : 0.75, 0xfff4d6)
  }
  // The white stand letters are on the low planted plinth at the park
  // entrance, not a billboard floating above the lawn.
  b.wall(X, 1.26, Z, w - 0.13, 1.179, angle, nameplate('GRAND GREEN OSAKA', w - 0.13, 1.179))
  for (let i = -12; i <= 12; i++) {
    const [x, z] = localPoint(X, Z, angle, i * 0.428, -0.032)
    b.block(x, 0.71, z, 0.043, 0.49, 0.053, 0xdbd8d1, steel, angle)
  }
  b.wall(-9.7, 9.93, -10.75, 11.14, 1.64, -0.041, nameplate('Z A R A', 11.14, 1.64))
  b.wall(8.49, 8.98, -26.66, 10.7, 2.03, 1.612, nameplate('Z A R A', 10.7, 2.03))
  b.wall(2.61, 5.64, 15.79, 7.32, 0.938, 1.381, nameplate('Nike Umeda', 7.32, 0.938))
  b.wall(-7.721, 5.62, 7.336, 9.83, 0.85, 2.94622, nameplate('Nike Umeda', 9.83, 0.85))
  b.wall(-26.12, 10.61, 64.48, 20.75, 1.08, -0.036, nameplate('GRAND GREEN OSAKA   SOUTH', 20.75, 1.08))
  umedaHangingSign(b, {
    x: -51.91,
    y: 9.44,
    z: 54,
    w: 6.54,
    h: 0.88,
    rot: 0,
    ceilingY: 11.18,
    theme: 'grandGreen',
    front: { jp: 'グラングリーン大阪 南館', en: 'GRAND GREEN OSAKA SOUTH', arrow: 'up' },
    back: { jp: 'イノゲート大阪・JR大阪駅', en: 'INOGATE OSAKA / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    name: 'Grand Green South 2F bridge landing',
  })
  umedaHangingSign(b, {
    x: -26.46,
    y: 9.52,
    z: 25.13,
    w: 5.7,
    h: 0.88,
    rot: pi / 2,
    ceilingY: 11.18,
    theme: 'grandGreen',
    front: { jp: 'イノゲート大阪・JR大阪駅', en: 'Inogate Osaka / West Gate', badges: ['JR'], arrow: 'upLeft' },
    back: { jp: 'グラングリーン大阪 南館', en: 'Grand Green South / Hotel Lobby', arrow: 'up' },
    name: 'Grand Green South 2F concourse',
  })
  umedaHangingSign(b, {
    x: -40.49,
    y: 3.52,
    z: 24.38,
    w: 5.84,
    h: 0.86,
    rot: -pi / 2,
    ceilingY: 5.18,
    theme: 'grandGreen',
    front: { jp: 'うめきた公園・JR大阪駅', en: 'Umekita Park / JR Osaka Station', badges: ['JR'], arrow: 'up' },
    back: { jp: '南館 ショップ＆レストラン', en: 'South Bldg. Shops & Time Out Market', arrow: 'up' },
    name: 'Grand Green South 1F west',
  })
  umedaHangingSign(b, {
    x: -12.47,
    y: 3.65,
    z: 32.87,
    w: 6.4,
    h: 0.86,
    rot: 0,
    ceilingY: 5.18,
    theme: 'grandGreen',
    front: { jp: '南館 ショップ＆レストラン', en: 'GRAND GREEN OSAKA', arrow: 'up' },
    back: { jp: 'うめきた公園・サンクンガーデン', en: 'Umekita Park / Sunken Garden', arrow: 'up' },
    name: 'Grand Green South 1F east',
  })
  b.finish(206)
}

function concourse(g: T.Group, north: boolean) {
  const b = new Batch(g)
  const rng = random(8132)
  if (north) {
    b.wall(1.509, 11.54, -0.429, 12.4, 0.914, 1.62485, nameplate('GRAND GREEN OSAKA', 12.4, 0.914))
    b.wall(-43.671, 5.62, -13.048, 10.5, 1.09, -1.32094, nameplate('JAM BASE', 10.5, 1.09))
    umedaHangingSign(b, {
      x: -8,
      y: 9.49,
      z: -3.64,
      w: 4.33,
      h: 0.82,
      rot: pi / 2,
      ceilingY: 11.18,
      theme: 'grandGreen',
      front: { jp: '有隣堂・JAM BASE', en: 'Yurindo / JAM BASE', arrow: 'up' },
      back: { jp: 'グランフロント大阪 北館', en: 'Grand Front Osaka North', arrow: 'up', theme: 'grandFront' },
      name: 'Grand Green North 2F east',
    })
    umedaHangingSign(b, {
      x: -31.71,
      y: 3.36,
      z: -3.81,
      w: 4.74,
      h: 0.82,
      rot: pi / 2,
      ceilingY: 5.18,
      theme: 'grandGreen',
      front: { jp: 'うめきた公園', en: 'UMEKITA PARK', arrow: 'up' },
      back: { jp: '北館・JAM BASE', en: 'North Bldg. / JAM BASE', arrow: 'up' },
      name: 'Grand Green North 1F park exit',
    })
    umedaHangingSign(b, {
      x: -35,
      y: 9.43,
      z: -9.49,
      w: 4.78,
      h: 0.84,
      rot: pi + 0.254,
      ceilingY: 11.18,
      theme: 'grandGreen',
      front: { jp: 'グランフロント大阪', en: 'Grand Front Osaka', arrow: 'upLeft', theme: 'grandFront' },
      back: { jp: 'うめきた公園・JAM BASE', en: 'Umekita Park / JAM BASE', arrow: 'up' },
      name: 'Grand Green North 2F link',
    })
  }
  // Keep the plane of the beams above the public lobby and strictly inside
  // each building envelope. Portal, escalator, and lift cutouts are skipped.
  const pbr = oscRetailPbr()
  const lanes = north
    ? [
        [6, -31, -3.81, 30, 0, 5.95],
        [0, -29.67, -12.3, 17, pi / 2, 3.94],
        [6, -30.1, -39.53, 29.5, pi / 2, 9.67],
        [0, -30.66, -37.8, 31.0, pi / 2, 9.57],
        [0, -33, -1.32, 11, 0.033, 4.14],
      ]
    : [
        [6, -51, 11.4, 49.0, -pi / 2, 8],
        [6, -79.4, 26.01, 75.3, 0, 8.2],
        [0, -68, 23.56, 47.1, 0, 4.5],
        [6, -119.1, 33.3, 15.5, 0.128, 5.47],
        [0, -120.5, 31.61, 17.5, 0.13, 5.41],
        [0, -22, 35.33, 18.5, 0.11, 4.94],
      ]
  const holeBounds = (ring: readonly Point[], pad = 0.2) => {
    const us = ring.map(([u]) => u)
    const vs = ring.map(([, v]) => v)
    return {
      u0: Math.min(...us) - pad,
      u1: Math.max(...us) + pad,
      v0: Math.min(...vs) - pad,
      v1: Math.max(...vs) + pad,
    }
  }
  const escWells0 = (north ? NORTH_ESC_1TO2_WELLS : GATE_ESC_1TO2_WELLS).map(([u0, u1, v0, v1]) => ({
    u0: u0 - 0.2,
    u1: u1 + 0.2,
    v0: v0 - 0.2,
    v1: v1 + 0.2,
  }))
  const escWells6 = north
    ? [holeBounds(GGO_NORTH_ESC_2TO3.hole)]
    : [holeBounds(GGO_GATE_ESC_2TO3.hole), holeBounds(GGO_PARK_ESC_2TO3.hole)]
  for (const [y, x, z, length, yaw, width] of lanes) {
    const pitch = length / Math.ceil(length / 1.28)
    const wells = y === 6 ? escWells6 : escWells0
    for (let j = 0; j < length - 0.05; j += pitch) {
      const [X, Z] = localPoint(x, z, yaw, j + pitch / 2, 0)
      const tint = rng() < 0.5 ? 0xfaf0e2 : 0xe4ceb6
      const box = orientedRect(y, X, Z, pitch, width, yaw)
      if (wells.some((w) => box.x1 >= w.u0 && box.x0 <= w.u1 && box.z1 >= w.v0 && box.z0 <= w.v1))
        continue
      b.block(X, y + 5.23, Z, pitch - 0.024, 0.166, width, tint, pbr.warmOak, yaw)
      for (const d of [-1, 1]) {
        const [a, c] = localPoint(X, Z, yaw, 0, d * (width * 0.5 - 0.763))
        b.block(a, y + 5.12, c, pitch + 0.006, 0.075, 0.066, 0xffda96, glow, yaw)
        if ((j / pitch) % 3 < 1) b.block(a, y + 5.04, c, 0.221, 0.106, 0.252, warm, glow, yaw)
      }
    }
  }
  b.finish(115)
}

function parkTowerB1Vestibule(g: T.Group) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const charcoal = 0x262522
  // Matte charcoal vestibule perimeter walls matching Time Out Market palette (strictly disjoint corners)
  b.block(-33.5, -3.9, -34.38, 25.52, 4.2, 0.24, charcoal, plaster)
  b.block(-46.38, -3.9, -29.65, 0.24, 4.2, 9.7, charcoal, plaster)
  b.block(-20.62, -3.9, -29.65, 0.24, 4.2, 9.7, charcoal, plaster)
  b.block(-37.5, -3.9, -24.95, 17.52, 4.2, 0.24, charcoal, plaster)
  // Subtle warm oak wainscoting & floor skirting rails inside the vestibule
  b.block(-33.5, -4.92, -34.22, 25.2, 0.08, 0.04, 0xf2dfc8, pbr.warmOak)
  b.block(-37.5, -4.92, -25.11, 17.2, 0.08, 0.04, 0xf2dfc8, pbr.warmOak)
  b.block(-46.22, -4.92, -29.65, 0.04, 0.08, 9.1, 0xf2dfc8, pbr.warmOak)
  b.block(-20.78, -4.92, -29.65, 0.04, 0.08, 9.1, 0xf2dfc8, pbr.warmOak)
  // Ceiling slab strictly below -1.70 soffits.json ([-1.80, -1.72]) & cleanly above -1.83 glow strips
  b.block(-33.5, -1.76, -29.36, 26.0, 0.08, 10.28, 0x22211e, plaster)
  // Warm linear ceiling light strips guiding from Time Out Market bay to West-1 lift landing
  b.block(-33.2, -1.83, -27.1, 16.4, 0.045, 0.14, 0xffdfaa, glow)
  b.block(-24.6, -1.83, -27.1, 0.14, 0.045, 4.8, 0xffdfaa, glow)
  umedaHangingSign(b, {
    x: -24.5,
    y: -2.84,
    z: -25.4,
    w: 4.1,
    h: 0.72,
    rot: pi,
    ceilingY: -1.79,
    theme: 'grandGreen',
    front: {
      jp: 'パークタワー 西1 エレベーター（1F–3F）',
      en: 'Park Tower West 1 Lift · Waldorf / 3F Dining',
      icons: ['elevator'],
      arrow: 'up',
    },
    back: {
      jp: 'Time Out Market Osaka・うめきた地下口',
      en: 'Time Out Market Osaka / Umekita Gate',
      arrow: 'up',
    },
    name: 'Grand Green B1 Park Tower West 1 lift link',
  })
  b.finish(95)
}

function connection(g: T.Group, path: Point[], width: number, white: boolean) {
  const b = new Batch(g)
  const jp = jrPbr()
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i]
    const length = Math.hypot(X - x, Z - z),
      yaw = Math.atan2(X - x, Z - z)
    const half = width / 2
    const piece = (
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      tint: number,
      m: T.Material = plaster,
    ) => {
      const [a, c] = localPoint(x, z, yaw, u, v)
      b.block(a, y, c, w, h, d, tint, m, yaw)
    }
    piece(0, 5.59, length / 2, width + 0.25, 0.69, length + 0.14, white ? 0x5a5046 : metal, steel)
    piece(0, 10.26, length / 2, width - 0.09, 0.295, length + 0.27, white ? 0xebebe6 : 0x504e4a, plaster)
    for (const dir of [-1, 1]) {
      const edge = half * dir
      piece(edge, 5.54, length / 2, 0.32, 0.851, length + 0.12, white ? 0x60412f : 0x6c644e, jp.paintedSteel)
      piece(edge, 10.04, length / 2, 0.13, 0.223, length + 0.07, 0xffe8c0, glow)
      if (!white) piece(edge, 8.537, length / 2, 0.045, 2.838, length, ARCH_GLASS_COLOR, lowIron)
    }
    const n = Math.ceil(length / 4.12)
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.5) * length) / n
      for (const d of [-1, 1]) piece(half * d, 8.07, t, 0.123, 4.159, 0.14, 0xb6babb, steel)
      piece(0, 10.058, t, 0.193, 0.123, 0.193, 0xffe7ba, glow)
      piece(0, 6.014, t, 0.32, 0.022, length / n, 0xffffff, jp.tactilePbr)
      for (const q of [-0.111, -0.036, 0.036, 0.111]) piece(q, 6.034, t, 0.027, 0.017, length / n, 0xffffff, jp.tactilePbr)
    }
    if (length > 30) {
      const [a, c] = localPoint(x, z, yaw, 0, length * 0.63)
      umedaHangingSign(b, {
        x: a,
        y: 9.3,
        z: c,
        w: 4.37,
        h: 0.72,
        rot: yaw + pi,
        ceilingY: 10.12,
        theme: 'grandGreen',
        front: white
          ? { jp: 'グラングリーン大阪 南館', en: 'GRAND GREEN OSAKA SOUTH', arrow: 'up' }
          : { jp: 'グラングリーン大阪 北館', en: 'GRAND GREEN OSAKA NORTH', arrow: 'up' },
        back: white
          ? {
              jp: 'イノゲート大阪・JR大阪駅',
              en: 'INOGATE OSAKA / JR Osaka Station',
              badges: ['JR'],
              arrow: 'up',
              theme: 'inogate',
            }
          : { jp: 'グランフロント大阪 北館', en: 'GRAND FRONT OSAKA NORTH', arrow: 'up', theme: 'grandFront' },
        name: white ? 'Inogate Bridge overhead sign' : 'Grand Front North bridge overhead sign',
      })
    }
  }
  b.finish(166)
}

export function grandGreenArt(scene: T.Scene) {
  const hosts: { group: T.Group; radius: number; x: number; z: number; low: number; high: number }[] = []
  function zone(name: string, x: number, z: number, radius: number, site?: Site, low = -2.3, high = 50) {
    const group = new T.Group()
    group.name = name
    if (site) {
      group.position.set(site.x, 0, site.z)
      group.rotation.y = site.yaw
    }
    hosts.push({ group, radius, x, z, low, high })
    scene.add(group)
    return group
  }
  const kit = greeneryKit(scene)
  const south = zone('Grand Green South', -308, -200, 383, southSite)
  const north = zone('Grand Green North', -19, -481, 343, jamSite)
  fasciae(south, southSite)
  fasciae(north, jamSite)
  skyBridges(south)
  signs(south, kit)
  concourse(north, true)
  concourse(south, false)
  elevatorHalls(south, false)
  elevatorHalls(north, true)
  for (const { path, width, white } of spans) {
    const root = white
      ? zone('Inogate Bridge', -288, -111, 244)
      : zone('Grand Front North bridge', 25, -425, 244)
    connection(root, path, width, white)
  }
  gallery(zone('Grand Green underground approach', -216, -201, 121, undefined, -7.52, 0.1))
  const marketGroup = zone('Time Out Market Osaka', -309, -207, 148, southSite, -7.72, 0.46)
  marketHall(marketGroup)
  parkTowerB1Vestibule(marketGroup)
  const display = showcases(scene, ggoRows, 'Grand Green')
  return (_t: number, p: Pos) => {
    display(p)
    for (const { group, x, z, radius, low, high } of hosts)
      group.visible = p.y >= low && p.y <= high && Math.hypot(p.x - x, p.z - z) < radius
  }
}
