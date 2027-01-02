import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glow,
  label,
  onResetArt,
  random,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { signMaterial, umedaFaceMaterial, umedaHangingSign, type SignThemeId } from '../../signage/index.ts'
import type { Point } from '../../../../core/world.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass, drawPortalThreshold, frostedBandMat } from '../../station/portalKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { curtainWall, glazedStrip, wallRuns } from '../interiors/office.ts'
import {
  jpFootprint,
  kitteChocolate,
  kitteEastBays,
  kitteEastPortal,
  kitteEastTrees,
  kitteMullion,
  kitteNorthBays,
  kittePockets,
  kitteTree,
} from './westLayout.ts'

const stone = 0xdbd8cc,
  bronze = 0x50433d,
  white = 0xf2eee1
const plate = (name: string, sub: string, w: number, h: number, theme: SignThemeId = 'kitte') =>
  umedaFaceMaterial({ jp: name, en: sub || undefined, align: 'center' }, w, h, theme, `KITTE ${name}`)

const northCanopy = { x: -216, width: 25.8 }
let cachedNorthDisplayGlass: T.MeshStandardMaterial | null = null
function kitteNorthDisplayGlass() {
  if (!cachedNorthDisplayGlass) {
    cachedNorthDisplayGlass = archGlass().clone()
    cachedNorthDisplayGlass.name = 'KITTE north low-iron glass'
    cachedNorthDisplayGlass.userData = { glazing: true }
    cachedNorthDisplayGlass.opacity = 0.135
    cachedNorthDisplayGlass.metalness = 0.18
    cachedNorthDisplayGlass.side = T.FrontSide
  }
  return cachedNorthDisplayGlass
}
onResetArt(() => {
  if (cachedNorthDisplayGlass) {
    cachedNorthDisplayGlass.dispose()
    cachedNorthDisplayGlass = null
  }
})

function northWindows(parent: T.Group) {
  const g = new T.Group()
  g.name = 'KITTE north frontage'
  parent.add(g)
  const b = new Batch(g), pbr = oscRetailPbr()
  const handle = new T.TorusGeometry(0.09, 0.012, 6, 16, Math.PI)
  const porcelain = new T.CylinderGeometry(0.5, 0.34, 1, 16)
  const lighting = canvas(384, 512, (c) => {
    c.fillStyle = '#74503c'
    c.fillRect(0, 0, 384, 512)
    for (const x of [94, 290]) {
      const wash = c.createRadialGradient(x, 47, 0, x, 165, 319)
      wash.addColorStop(0, '#fff8d9')
      wash.addColorStop(0.38, '#f6c98cc9')
      wash.addColorStop(1, '#b26a3700')
      c.fillStyle = wash
      c.fillRect(0, 0, 384, 512)
    }
    c.fillStyle = '#59302120'
    for (let u = 0; u < 384; u += 16) c.fillRect(u, 0, 1, 512)
  })
  const backing = new T.MeshBasicMaterial({ name: 'KITTE vitrine wash', map: lighting })
  const goods = [0xb75c3b, 0xe9d9bb, 0x305953, 0x87424b, 0xce9354, 0x453b42]
  const fascia = ['KITTE OSAKA', 'JP TOWER OSAKA · KITTE'].map(t => plate(t, '', 3.52, 0.414))

  // Meet the existing entrance canopy, including the span above THE
  // CORNER's own awnings. The station arcade has a lower lid at 4.05 m.
  for (const [a, end] of [[jpFootprint[1][0], northCanopy.x - northCanopy.width / 2],
    [northCanopy.x + northCanopy.width / 2, jpFootprint[2][0]]]) {
    const x = (a + end) / 2, w = end - a
    b.block(x, 5.206, 49.609, w, 0.228, 2.804, 0xffffff, pbr.champagneLimestone)
    b.block(x, 5.14, 48.152, w, 0.334, 0.148, bronze, steel)
    b.block(x, 4.965, 48.213, w - 0.04, 0.037, 0.085, 0xffdea8, glow)
    const n = Math.ceil(w / 2.56)
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * w / n
      if (u >= -232) continue
      b.pipe(u, 5.052, 48.96, u, 5.098, 48.96, 0.236, bronze, steel)
      b.pipe(u, 5.042, 48.96, u, 5.056, 48.96, 0.175, warm, glow)
    }
  }

  for (const [i, { x, width, z0, z1 }] of kitteNorthBays.entries()) {
    const arcade = x + width / 2 > -232
    const top = arcade ? 3.905 : 5.078, glassTop = top - 0.601
    const center = (z0 + z1) / 2, depth = z1 - z0, inner = width - 0.538
    // Keep the real shop interior on the other side of a finished backing.
    b.block(x, 2.65, z1 - 0.032, width - 0.012, 5.29, 0.064, 0xffffff, pbr.walnut)
    if (arcade) b.block(x, 4.669, center, width - 0.016, 1.111, depth - 0.17, 0xffffff, pbr.champagneLimestone)
    b.block(x, 0.119, center, width - 0.009, 0.238, depth - 0.018, bronze, steel)
    b.block(x, 0.256, center, width - 0.041, 0.048, depth - 0.074, 0xffffff, pbr.brushedBronze)
    for (const side of [-1, 1]) {
      const px = x + side * (width / 2 - 0.131)
      b.block(px, (top + 0.237) / 2, center, 0.247, top - 0.237, depth - 0.004, 0xffffff, pbr.champagneLimestone)
      for (const h of [0.94, 2.32, 3.69]) b.block(px, h, z0 + 0.004, 0.244, 0.012, 0.014, 0x938678)
      b.block(px - side * 0.094, (top + 0.28) / 2, z0 + 0.012, 0.024, top - 0.34, 0.04, bronze, steel)
    }
    b.block(x, top - 0.288, z0 + 0.243, inner + 0.022, 0.576, 0.456, 0xffffff, pbr.walnut)
    b.block(x, glassTop + 0.016, z0 + 0.12, inner + 0.018, 0.038, 0.215, 0xffe4b6, glow)
    if (i % 3 !== 0 || arcade) b.wall(x, top - 0.282, z0 + 0.006, 3.52, 0.414, Math.PI, fascia[i % 2])
    if (arcade) {
      b.block(x, 3.939, z0 - 0.311, width - 0.025, 0.125, 0.771, bronze, steel)
      for (const s of [-1, 1]) b.pipe(x + s * 1.41, 3.858, z0 - 0.36, x + s * 1.41, 3.89, z0 - 0.36, 0.169, warm, glow)
    }
    const h = glassTop - 0.28, y = 0.28 + h / 2
    b.wall(x, y, z0 + 0.109, inner, h, Math.PI, kitteNorthDisplayGlass(), ARCH_GLASS_COLOR)
    b.wall(x, y, z1 - 0.071, inner, h, Math.PI, backing)
    for (const s of [-1, -1 / 3, 1 / 3, 1])
      b.block(x + s * inner / 2, y, z0 + 0.098, 0.063, h, 0.157, bronze, steel)
    for (const side of [-1, 1]) {
      const u = x + side * inner * 0.241
      const cafe = side === (i % 2 ? -1 : 1)
      const span = inner * 0.412
      for (const dx of [-1, 1])
        b.block(u + dx * span / 2, 1.568, z0 + 0.432, 0.037, 2.594, 0.063, bronze, steel)
      for (let shelf = 0; shelf < 3; shelf++) {
        const v = 0.624 + shelf * 0.718 + (cafe ? 0.164 : 0)
        b.block(u, v, z0 + 0.365, span, 0.062, 0.287, 0xffffff, pbr.warmOak)
        b.block(u, v - 0.038, z0 + 0.266, span - 0.058, 0.019, 0.051, 0xffd392, glow)
        for (let j = -1; j <= 1; j++) {
          const a = u + j * span * 0.304, z = z0 + 0.351
          const tone = goods[(i + shelf + j + 1) % goods.length]
          if (cafe) {
            b.pipe(a, v + 0.031, z, a, v + 0.055, z, 0.222, white, archPlasterMat())
            b.block(a, v + 0.132, z, 0.162, 0.155, 0.162, tone, archPlasterMat(), 0, 0, 0, porcelain)
            b.block(a + 0.071, v + 0.14, z, 0.55, 0.55, 0.55, tone, archPlasterMat(), 0, 0, -Math.PI / 2, handle)
          } else {
            const tall = j ? 0.226 : 0.298
            b.block(a, v + 0.031 + tall / 2, z, 0.314, tall, 0.143, tone, archPlasterMat())
            b.block(a, v + 0.031 + tall, z, 1, 1, 1, 0x533c33, steel, 0, 0, 0, handle)
            b.block(a, v + tall * 0.72, z - 0.074, 0.061, 0.036, 0.012, 0xe6bf83, steel)
          }
        }
      }
    }
  }
  b.finish(175)
}

let cachedCurtainGlass: T.MeshStandardMaterial | null = null
function kitteCurtainGlass() {
  if (!cachedCurtainGlass) {
    cachedCurtainGlass = new T.MeshStandardMaterial({
      name: 'KITTE 4F-6F Curtain Glazing',
      userData: { glazing: true },
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      metalness: 0.42,
      roughness: 0.1,
      side: T.FrontSide,
    })
  }
  return cachedCurtainGlass
}
onResetArt(() => {
  if (cachedCurtainGlass) {
    cachedCurtainGlass.dispose()
    cachedCurtainGlass = null
  }
})

// The lower volume wraps the old postal site. The wider office floors
// change to a glazed hotel crown above the tall mechanical belt.
export function jpTower(g: T.Group) {
  const b = new Batch(g)
  const office = glazedStrip(75, 0x293849, false, 19),
    hotel = glazedStrip(127, 0x182c3c, true, 10)
  const podium = glazedStrip(834, 0x454446, false, 1, 12)
  podium.side = T.FrontSide
  const curtainGlass = kitteCurtainGlass()
  const block: Point[] = [
    [-298, 55],
    [-212, 55],
    [-201, 65],
    [-201, 103],
    [-211, 113],
    [-298, 113],
    [-308, 102],
    [-308, 67],
  ]
  const crown: Point[] = [
    [-295, 57],
    [-211, 57],
    [-202, 66],
    [-202, 102],
    [-211, 111],
    [-295, 111],
    [-305, 100],
    [-305, 67],
  ]
  curtainWall(b, block, 42.4, 132.3, 19, office, 0x31465b)
  curtainWall(b, crown, 136.4, 184.4, 10, hotel, 0x2f4155)
  for (const [shape, y, h] of [
    [block, 134.26, 4.36],
    [crown, 186, 3.8],
  ] as const) {
    wallRuns(shape, (x, z, r, l) => {
      b.block(x, y, z, l + 0.1, h, 0.24, 0x1e2a35, steel, r)
      for (let j = -6; j <= 6; j++) b.block(x, y + j * 0.27, z, l, 0.067, 0.35, 0x536372, steel, r)
      b.block(x, y + 1.8, z, l, 0.069, 0.38, 0xffe8af, glow, r)
    })
  }
  b.block(-253, 186.9, 84, 82, 2.2, 45, 0x8a929b, jrPbr().flamedGranite)
  const pbr = oscRetailPbr()
  // Silver vertical screens and horizontal cuts around KITTE and the
  // theatre. Hollow 4F-6F (y in [18.0, 32.0]) with true transparent FrontSide
  // curtain glazing while retaining the opaque 7F-9F office podium belt above,
  // and backing the non-KITTE west & SW JP Tower office curtain voids on 2F-6F.
  wallRuns(jpFootprint, (x, z, angle, len, edgeIdx) => {
    const u = Math.cos(angle),
      v = Math.sin(angle)
    const isNorth = edgeIdx === 1
    const isWest = edgeIdx === 0
    const isOfficeWing = edgeIdx === 0 || edgeIdx === 6

    // 4F-6F true transparent FrontSide low-iron curtain glazing split cleanly
    // between thickened 4F/5F (21.85), 5F/6F (25.85), and 6F roof (32.15) spandrel bands.
    const gx = x + v * 0.16,
      gz = z + u * 0.16
    for (const [cy, h] of [
      [19.74, 3.36],
      [23.82, 3.2],
      [29.01, 5.46],
    ] as const) {
      b.block(gx, cy, gz, len, h, 0.08, ARCH_GLASS_COLOR, curtainGlass, angle)
    }

    // Back non-KITTE JP Tower west & SW office curtain voids across 2F-6F (y in [5.72, 32.15])
    // so exterior views of the hotel/office podium never see hollow empty air behind glazing.
    if (isOfficeWing) {
      for (const [cy, h] of [
        [8.72, 5.26],
        [14.68, 5.22],
      ] as const) {
        b.block(gx, cy, gz, len, h, 0.08, ARCH_GLASS_COLOR, curtainGlass, angle)
      }
      b.block(x - v * 0.24, 18.94, z - u * 0.24, len - 0.12, 26.36, 0.28, 0xffffff, pbr.darkCharcoalFrame, angle)
      const oSegs = Math.max(1, Math.ceil(len / 28))
      for (const [bandY, bandH] of [
        [8.72, 5.1],
        [14.68, 5.1],
        [19.74, 3.24],
        [23.82, 3.1],
        [29.01, 5.3],
      ] as const) {
        for (let k = 0; k < oSegs; k++) {
          const t = len * ((k + 0.5) / oSegs - 0.5)
          b.wall(x + u * t - v * 0.05, bandY, z - v * t - u * 0.05, len / oSegs - 0.08, bandH, angle, podium)
        }
      }
    }

    // Thickened horizontal stone spandrel floor bands at 4F/5F, 5F/6F & 6F roof + warm glow strips
    const spandrelD = isWest ? 1.12 : 0.96
    for (const [sy, sh, sd, gy] of [
      [21.85, 0.72, spandrelD, 21.45],
      [25.85, 0.72, spandrelD, 25.45],
      [32.15, 0.66, isWest ? 1.12 : 0.98, 31.78],
    ] as const) {
      b.block(x + v * 0.18, sy, z + u * 0.18, len - 0.08, sh, sd, stone, steel, angle)
      b.block(x + v * 0.18, gy, z + u * 0.18, len - 0.12, 0.064, sd + 0.04, warm, glow, angle)
    }

    // Glazing mullions on 4F-6F: crisp airy white mullions on 6F NW Sky Theater MBS bay
    // (x in [-302, -240], z ~ 51) and clean architectural mullions elsewhere.
    const mullionStep = isNorth ? 2.4 : 3.2
    const mullionCount = Math.ceil(len / mullionStep)
    for (let i = 1; i < mullionCount; i++) {
      const t = len * (i / mullionCount - 0.5)
      const px = gx + u * t,
        pz = gz - v * t
      const skyTheaterBay = isNorth && px >= -302 && px <= -240
      if (isOfficeWing) {
        b.block(px, 8.72, pz, 0.09, 5.24, 0.14, 0x5c5852, steel, angle)
        b.block(px, 14.68, pz, 0.09, 5.2, 0.14, 0x5c5852, steel, angle)
      }
      b.block(px, 19.74, pz, 0.09, 3.34, 0.14, 0x5c5852, steel, angle)
      b.block(px, 23.82, pz, 0.09, 3.18, 0.14, 0x5c5852, steel, angle)
      b.block(
        px,
        29.01,
        pz,
        skyTheaterBay ? 0.09 : 0.11,
        5.44,
        skyTheaterBay ? 0.16 : 0.14,
        skyTheaterBay ? 0xeeeae2 : 0x5c5852,
        steel,
        angle,
      )
    }

    // Exterior silver vertical louver blades on 4F-6F (offset +0.56 m): airy spacing on
    // panoramic north frontage and louver-free across the 6F NW Sky Theater MBS foyer bay.
    const lowerLouverStep = isNorth ? 1.82 : 1.2
    const lowerLouverCount = Math.ceil(len / lowerLouverStep)
    for (let i = 0; i < lowerLouverCount; i++) {
      const t = len * ((i + 0.5) / lowerLouverCount - 0.5)
      const lx = x + u * t + v * 0.56,
        lz = z - v * t + u * 0.56
      const wBlade = i % 4 ? 0.125 : 0.2
      if (isOfficeWing) {
        b.block(lx, 8.72, lz, wBlade, 5.2, 0.36, 0xd6d3c8, steel, angle)
        b.block(lx, 14.68, lz, wBlade, 5.16, 0.36, 0xd6d3c8, steel, angle)
      }
      b.block(lx, 19.74, lz, wBlade, 3.3, 0.36, 0xd6d3c8, steel, angle)
      b.block(lx, 23.82, lz, wBlade, 3.14, 0.36, 0xd6d3c8, steel, angle)
      if (!(isNorth && lx >= -302 && lx <= -240)) {
        b.block(lx, 29.01, lz, wBlade, 5.4, 0.36, 0xd6d3c8, steel, angle)
      }
    }

    // 7F-9F office podium belt (y in [32.49, 42.43]): solid opaque wall + 2 podium bands
    // seamlessly supporting the y >= 42.4 JP Tower office & hotel crown.
    b.block(x, 37.46, z, len, 9.94, 0.56, 0x7c848b, steel, angle)
    const segs = Math.ceil(len / 28)
    for (const bandY of [34.8, 39.8]) {
      for (let k = 0; k < segs; k++) {
        const t = len * ((k + 0.5) / segs - 0.5)
        b.wall(x + u * t + v * 0.342, bandY, z - v * t + u * 0.342, len / segs, 4.1, angle, podium)
      }
    }
    b.block(x, 37.3, z, len - 0.08, 0.68, 1.04, stone, steel, angle)
    b.block(x, 36.91, z, len - 0.12, 0.08, 1.08, warm, glow, angle)
    b.block(x, 42.16, z, len - 0.08, 0.56, 1.04, stone, steel, angle)
    b.block(x, 41.84, z, len - 0.12, 0.07, 1.08, warm, glow, angle)
    const upperLouverCount = Math.ceil(len / 0.91)
    for (let i = 0; i < upperLouverCount; i++) {
      const t = len * ((i + 0.5) / upperLouverCount - 0.5)
      b.block(
        x + u * t + v * 0.56,
        37.46,
        z - v * t + u * 0.56,
        i % 4 ? 0.131 : 0.23,
        9.86,
        0.47,
        0xd6d3c8,
        steel,
        angle,
      )
    }

    for (const y of [5.72, 11.71, 17.65]) {
      b.block(x, y, z, len + 0.168, 0.72, 0.69, white, steel, angle)
      b.block(x, y - 0.35, z, len, 0.068, 0.72, warm, glow, angle)
    }
  })
  // Back the 9 m NW JP Tower office-wing setback (x in [-309, -300.2], z ~ 50.1) on 2F-6F
  // strictly west of KITTE's north interior glazing (x >= -300).
  b.block(-304.6, 18.94, 50.32, 8.72, 26.36, 0.28, 0xffffff, pbr.darkCharcoalFrame)
  for (const [bandY, bandH] of [
    [8.72, 5.1],
    [14.68, 5.1],
    [19.74, 3.24],
    [23.82, 3.1],
    [29.01, 5.3],
  ] as const) {
    b.wall(-304.6, bandY, 50.14, 8.64, bandH, Math.PI, podium)
  }
  for (const z of [54.81, 113.17])
    for (const x of [-288, -255, -220]) {
      b.block(x, 87.2, z, 0.25, 89.5, 0.6, 0x637581, steel)
      b.block(x, 160.5, z, 0.22, 47.61, 0.72, 0xb7bbc0, steel)
    }
  b.wall(-200.82, 129.93, 84, 22.8, 3.8, Math.PI / 2, plate('JP TOWER OSAKA', '', 22.8, 3.8, 'sky'))
  // A deep canopy over the doorway opposite JR West Gate.
  b.block(northCanopy.x, 5.73, 50.12, northCanopy.width, 0.59, 4.68, 0xb4b7b7, steel)
  b.block(northCanopy.x, 5.41, 48.07, northCanopy.width - 0.1, 0.095, 0.47, warm, glow)
  for (const [lo, hi] of kittePockets) {
    const n = Math.round((hi - lo) / 2.42)
    for (let j = 0; j <= n; j++) {
      const x = lo + ((hi - lo) * j) / n
      b.block(x, 2.653, 51.13, kitteMullion, 5.306, 0.12, bronze, steel)
      if (j === n) break
      const w = (hi - lo) / n
      b.block(x + w / 2, 2.66, 51.13, w - 0.055, 5.29, 0.063, ARCH_GLASS_COLOR, archGlass())
      for (const y of [0.09, 1.27, 4.01]) b.block(x + w / 2, y, 51.13, w, 0.11, 0.124, steelGray, steel)
    }
  }
  b.block(-216, 4.09, 51, 10, 0.206, 0.51, bronze, steel)
  b.block(-216, 4.66, 51.13, 4.96, 1.21, 0.066, ARCH_GLASS_COLOR, archGlass())
  b.wall(-216, 4.64, 50.18, 8.21, 1.24, Math.PI, plate('ＫＩＴＴＥ 大阪', '', 8.21, 1.24, 'kitte'))
  // Real KITTE Osaka east-elevation crimson-red illuminated 3D channel letters mounted cleanly
  // on slim silver rails over the 2F/3F spandrel (replacing the floating black billboard).
  redKitteWordmark(b, -178.88, 12.68, 76.5)
  b.finish()
}

function redKitteWordmark(b: Batch, x: number, y: number, cz: number) {
  const red = 0xd6242f
  const backing = 0x5c181d
  const h = 1.62
  const s = 0.22 // stroke thickness
  const d = 0.14
  // Subtle brushed-aluminum mounting rails behind the channel letters
  for (const dy of [-0.46, 0.46]) {
    b.block(x - 0.14, y + dy, cz, 0.05, 0.05, 9.8, 0xc8cbc8, steel)
  }
  // Viewer looks West (-X), so viewer-left is +Z (South) and viewer-right is -Z (North).
  // Map screen-left->right coordinate u to world Z = cz - u.
  const stroke = (u0: number, y0: number, u1: number, y1: number) => {
    const worldDz = -(u1 - u0),
      dy = y1 - y0,
      len = Math.hypot(worldDz, dy)
    const rx = Math.atan2(-dy, worldDz)
    const mz = cz - (u0 + u1) / 2,
      my = y + (y0 + y1) / 2
    b.block(x - 0.05, my, mz, d, s, len + s * 0.4, backing, steel, 0, rx, 0)
    b.block(x + 0.025, my, mz, 0.035, s * 0.86, len + s * 0.28, red, glow, 0, rx, 0)
  }
  const hh = h / 2
  // Letter order from north (-Z, left when looking West) to south (+Z, right when looking West): K I T T E
  // K at z = -3.8
  stroke(-4.25, -hh, -4.25, hh)
  stroke(-4.15, 0.02, -3.28, hh)
  stroke(-4.15, -0.02, -3.24, -hh)
  // I at z = -1.95
  stroke(-1.95, -hh, -1.95, hh)
  // T at z = -0.15
  stroke(-0.78, hh - s * 0.35, 0.48, hh - s * 0.35)
  stroke(-0.15, -hh, -0.15, hh - s * 0.35)
  // T at z = +1.75
  stroke(1.12, hh - s * 0.35, 2.38, hh - s * 0.35)
  stroke(1.75, -hh, 1.75, hh - s * 0.35)
  // E at z = +3.75
  stroke(3.22, -hh, 3.22, hh)
  stroke(3.22, hh - s * 0.35, 4.34, hh - s * 0.35)
  stroke(3.22, 0.04, 4.16, 0.04)
  stroke(3.22, -hh + s * 0.35, 4.34, -hh + s * 0.35)
}

function eastFacade1f(parent: T.Group) {
  const g = new T.Group()
  g.name = 'KITTE east 1F frontage'
  parent.add(g)
  const b = new Batch(g),
    pbr = oscRetailPbr()
  const lighting = canvas(384, 512, (c) => {
    c.fillStyle = '#6f4e3c'
    c.fillRect(0, 0, 384, 512)
    for (const u of [94, 290]) {
      const wash = c.createRadialGradient(u, 48, 0, u, 175, 320)
      wash.addColorStop(0, '#fff7d6')
      wash.addColorStop(0.4, '#f5c78ac4')
      wash.addColorStop(1, '#ae683500')
      c.fillStyle = wash
      c.fillRect(0, 0, 384, 512)
    }
  })
  const backing = new T.MeshBasicMaterial({ name: 'KITTE east vitrine wash', map: lighting })
  const goods = [0xb75c3b, 0xe9d9bb, 0x305953, 0x87424b, 0xce9354, 0x453b42]
  const eastLabels = [
    'TOBI SHOP',
    'FALET FLEUR',
    'FOXEY',
    'FOXEY',
    'MIKIMOTO',
    'MIKIMOTO',
    'KITTE OSAKA',
    'JP TOWER OSAKA',
  ]

  // Continuous champagne-limestone & brushed-bronze 1F canopy wrapping seamlessly from northCanopy
  // at x=-180.0 around the NE corner down the entire Yotsubashi-suji east frontage (z∈[48.21, 98.15]).
  const canopyZ0 = 48.21,
    canopyZ1 = 98.15,
    canopyLen = canopyZ1 - canopyZ0,
    canopyCz = (canopyZ0 + canopyZ1) / 2
  b.block(-178.45, 5.206, canopyCz, 3.08, 0.228, canopyLen, 0xffffff, pbr.champagneLimestone)
  b.block(-176.96, 5.14, canopyCz, 0.148, 0.334, canopyLen, bronze, steel)
  b.block(-177.02, 4.965, canopyCz, 0.085, 0.037, canopyLen - 0.1, 0xffdea8, glow)
  for (let z = 50.2; z <= 96.8; z += 3.2) {
    b.pipe(-177.9, 5.052, z, -177.9, 5.098, z, 0.22, bronze, steel)
    b.pipe(-177.9, 5.042, z, -177.9, 5.056, z, 0.16, warm, glow)
  }

  // East 1F entrance portal surround & illuminated header at z = 63.25
  const pz = kitteEastPortal.z,
    pw = kitteEastPortal.width
  for (const s of [-1, 1]) {
    b.block(-179.58, 2.54, pz + s * (pw / 2 + 0.14), 0.72, 5.08, 0.26, 0xffffff, pbr.champagneLimestone)
    b.block(-179.26, 1.575, pz + s * (pw / 2 - 0.02), 0.14, 3.15, 0.1, bronze, steel)
  }
  b.block(-179.52, 4.14, pz, 0.56, 1.88, pw + 0.22, 0xffffff, pbr.walnut)
  b.block(-179.28, 3.22, pz, 0.18, 0.14, pw + 0.08, bronze, steel)
  b.block(-179.34, 3.12, pz, 0.16, 0.036, pw - 0.12, 0xffe4b6, glow)
  b.wall(-179.21, 4.12, pz, pw - 0.2, 0.52, Math.PI / 2, plate('ＫＩＴＴＥ 大阪', 'EAST ENTRANCE', pw - 0.2, 0.52, 'kitte'))
  // Recessed brushed-bronze architectural portal with glazed transom, parked glass doors & walk-off mat
  drawPortalThreshold(b, {
    x: -179.58,
    y: 0,
    z: pz,
    yaw: Math.PI / 2,
    width: pw - 0.04,
    doorHeight: 2.6,
    topHeight: 3.18,
    frameColor: bronze,
    accentColor: 0xc69e63,
    depth: 0.28,
    doors: 'open-in',
    doorLeafDepth: 0.68,
    transom: true,
    mat: true,
    matSide: -1,
    downlight: true,
  })

  // Full-height 1F luxury boutique vitrines closing x=-179.5 along Yotsubashi-suji
  for (const [i, { z, depth, x0, x1 }] of kitteEastBays.entries()) {
    const top = 5.078,
      glassTop = top - 0.601,
      cx = (x0 + x1) / 2,
      w = x1 - x0,
      inner = depth - 0.538
    b.block(x0 + 0.032, 2.65, z, 0.064, 5.29, depth - 0.012, 0xffffff, pbr.walnut)
    b.block(cx, 0.119, z, w - 0.018, 0.238, depth - 0.009, bronze, steel)
    b.block(cx, 0.256, z, w - 0.074, 0.048, depth - 0.041, 0xffffff, pbr.brushedBronze)
    for (const side of [-1, 1]) {
      const pzPier = z + side * (depth / 2 - 0.131)
      b.block(cx, (top + 0.237) / 2, pzPier, w - 0.004, top - 0.237, 0.247, 0xffffff, pbr.champagneLimestone)
      for (const h of [0.94, 2.32, 3.69]) b.block(x1 - 0.004, h, pzPier, 0.014, 0.012, 0.244, 0x938678)
    }
    b.block(x1 - 0.243, top - 0.288, z, 0.456, 0.576, inner + 0.022, 0xffffff, pbr.walnut)
    b.block(x1 - 0.12, glassTop + 0.016, z, 0.215, 0.038, inner + 0.018, 0xffe4b6, glow)
    const signW = Math.min(3.52, inner - 0.24)
    b.wall(x1 - 0.004, top - 0.282, z, signW, 0.414, Math.PI / 2, plate(eastLabels[i % eastLabels.length], '', signW, 0.414))
    const h = glassTop - 0.28,
      y = 0.28 + h / 2
    b.wall(x1 - 0.109, y, z, inner, h, Math.PI / 2, archGlass(), ARCH_GLASS_COLOR)
    b.wall(x0 + 0.071, y, z, inner, h, Math.PI / 2, backing)
    for (const s of [-1, -1 / 3, 1 / 3, 1]) {
      b.block(x1 - 0.098, y, z + (s * inner) / 2, 0.157, h, 0.063, bronze, steel)
    }
    for (const side of [-1, 1]) {
      const u = z + side * inner * 0.24
      const span = inner * 0.4
      for (const dz of [-1, 1]) {
        b.block(x1 - 0.42, 1.56, u + (dz * span) / 2, 0.06, 2.58, 0.036, bronze, steel)
      }
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = 0.64 + shelf * 0.72
        b.block(x1 - 0.36, sy, u, 0.28, 0.06, span, 0xffffff, pbr.warmOak)
        b.block(x1 - 0.26, sy - 0.038, u, 0.05, 0.018, span - 0.06, 0xffd392, glow)
        for (let j = -1; j <= 1; j++) {
          const lz = u + j * span * 0.3
          const tone = goods[(i + shelf + j + 2) % goods.length]
          const tall = j ? 0.24 : 0.32
          b.block(x1 - 0.35, sy + 0.03 + tall / 2, lz, 0.16, tall, 0.28, tone, archPlasterMat())
        }
      }
    }
  }

  // Real Yotsubashi-suji west sidewalk street trees in granite pits with warm uplights
  for (const [tx, tz] of kitteEastTrees) {
    b.block(tx, 0.14, tz, 0.94, 0.28, 0.94, 0x5c5954, steel)
    b.block(tx, 0.29, tz, 0.78, 0.04, 0.78, 0x3b332a)
    b.dot(tx + 0.28, 0.31, tz + 0.28, 0.12, 0.03, 0.12, 0xffe4aa, glow)
    b.pipe(tx, 0.28, tz, tx, 2.85, tz, 0.22, 0x57483c)
    b.pipe(tx, 2.6, tz, tx + 0.38, 3.45, tz - 0.24, 0.11, 0x57483c)
    b.pipe(tx, 2.7, tz, tx - 0.32, 3.55, tz + 0.28, 0.11, 0x57483c)
    b.pipe(tx, 2.8, tz, tx + 0.12, 3.7, tz + 0.34, 0.09, 0x57483c)
    // Multi-lobe organic urban zelkova canopy clusters
    b.dot(tx, 3.95, tz, 1.95, 1.15, 1.85, 0x335731)
    b.dot(tx + 0.68, 3.58, tz - 0.48, 1.38, 0.92, 1.32, 0x426a3c)
    b.dot(tx - 0.58, 3.68, tz + 0.52, 1.32, 0.88, 1.28, 0x2b4b2a)
    b.dot(tx + 0.28, 4.32, tz + 0.36, 1.18, 0.84, 1.15, 0x4a7342)
    b.dot(tx - 0.35, 3.42, tz - 0.55, 1.12, 0.78, 1.08, 0x396036)
  }
  b.finish(175)
}

function historicCube(g: T.Group) {
  const old = new T.Group()
  old.name = 'Central Post Office'
  g.add(old)
  const b = new Batch(old),
    rng = random(1924)
  const tile = canvas(1024, 1024, (c) => {
    c.fillStyle = '#89827b'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 32; i++)
      for (let j = -1; j < 16; j++) {
        const v = Math.round(139 + rng() * 48)
        c.fillStyle = 'rgb(' + v + ',' + (v - 7) + ',' + (v - 15) + ')'
        c.fillRect(j * 64 + (i % 2) * 32, i * 32, 62, 30)
        c.fillStyle = '#f6eef032'
        c.fillRect(j * 64 + (i % 2) * 32, i * 32, 62, 2)
      }
  })
  const cladding = new T.MeshStandardMaterial({ map: tile, color: 0xc5c0b9, roughness: 0.65 })
  const inside = glazedStrip(334, 0x382c27, true, 1, 3)
  inside.side = T.FrontSide
  onResetArt(() => {
    tile.dispose()
    releaseDrawingSurface(tile.image)
    cladding.dispose()
    if (inside.map instanceof T.CanvasTexture) {
      inside.map.dispose()
      releaseDrawingSurface(inside.map.image)
    }
    inside.dispose()
  })
  const pbr = oscRetailPbr()
  // Cap historic cube cleanly at y = 17.90 (4 cm below 3F ceiling top 17.94) so 3F ceiling & 4F AxCROSS have zero coplanar conflict.
  b.block(-216, 8.95, 92.51, 17.94, 17.9, 14.92, 0x867a6e, pbr.travertine)
  for (let j = 0; j < 4; j++) {
    const y = 2.24 + j * 4.48
    for (let i = 0; i < 4; i++)
      for (const d of [-1, 1]) b.wall(-222.75 + i * 4.5, y + d * 1.97, 81.99, 4.5, 0.61, Math.PI, cladding)
    b.block(-216, y + 2.09, 83.48, 17.96, 0.21, 3.23, 0xb8a388, pbr.walnut)
    b.block(-216, y + 2.05, 81.94, 18.08, 0.29, 0.64, 0xc8bfb4, pbr.travertine)
    b.block(-216, y - 2.06, 81.91, 18.03, 0.19, 0.65, 0x797269, steel)
    for (const x of [-221.92, -216, -210.08]) {
      const tall = j === 0 ? 3.9 : 3.48
      const Y = j === 0 ? 2.14 : y
      b.wall(x, Y, 84.91, 5.98, tall, Math.PI, inside)
      for (const side of [-1, 1]) {
        b.pipe(x + side * 1.09, Y + 1.87, 83.4, x + side * 1.09, Y + 0.92, 83.4, 0.027, bronze, steel)
        b.dot(x + side * 1.09, Y + 0.82, 83.4, 0.29, 0.31, 0.29, 0xffefc9, glow)
        b.block(x + side * 1.09, Y - 0.83, 83.98, 1.43, 0.085, 0.83, 0xd8a87c, pbr.warmOak)
        for (const k of [-1, 1])
          b.block(x + side * 1.09 + k * 0.36, Y - 1.16, 83.98, 0.075, 0.68, 0.075, bronze, steel)
      }
      b.block(x, Y + 1.02, 84.72, 4.46, 0.078, 0.42, 0xffe5b3, glow)
      b.block(x, Y, 81.831, 4.88, tall, 0.059, ARCH_GLASS_COLOR, archGlass())
      for (let d = -2; d <= 2; d++) b.block(x + d * 1.185, Y, 81.76, 0.077, tall, 0.13, 0x26211e, steel)
      for (const h of [-1.63, -0.63, 0.78, 1.63]) b.block(x, Y + h, 81.76, 4.94, 0.074, 0.18, 0x302c27, steel)
      b.block(x, Y + 1.78, 81.71, 5, 0.16, 0.44, 0x9c9488, pbr.travertine)
      if (j === 0) {
        b.block(x, 0.126, 81.68, 4.72, 0.23, 0.36, 0xb3a89a, steel)
        for (const f of [-1, 1]) b.block(x + f * 0.14, 1.23, 81.59, 0.056, 0.58, 0.068, 0xc5b390, steel)
      }
    }
  }
  for (let i = 0; i <= 3; i++) {
    const x = -224.74 + i * 5.82
    b.block(x, 8.97, 81.78, 0.72, 17.94, 0.79, 0xb8b2a8, pbr.travertine)
    for (let j = 0; j < 4; j++) b.wall(x, 2.24 + j * 4.44, 81.37, 0.68, 4.44, Math.PI, cladding)
  }
  for (const sign of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const x = -216 + 9 * sign,
        z = 84.25 + j * 4.5
      for (let k = 0; k < 4; k++) {
        const ch = k === 3 ? 4.44 : 4.5
        const cy = k === 3 ? 15.72 : 2.25 + k * 4.5
        b.wall(x, cy, z, 4.5, ch, (sign * Math.PI) / 2, cladding)
        b.wall(x + sign * 0.045, 2.34 + k * 4.46, z, 3.9, 3.6, (sign * Math.PI) / 2, inside)
        for (let n = -1; n <= 1; n++)
          b.block(x + sign * 0.087, 2.34 + k * 4.46, z + n, 0.095, 3.69, 0.054, bronze, steel)
      }
    }
  b.finish()
}

function information(b: Batch) {
  const pbr = oscRetailPbr()
  const x = -227.5,
    z = 68
  b.block(x, 0.54, z, 4.14, 1.06, 11.51, 0xf5f0e4, pbr.champagneLimestone)
  b.block(x, 1.105, z, 4.28, 0.099, 11.66, 0xe6e0d6, steel)
  b.block(x, 0.996, z, 4.24, 0.044, 11.6, 0xffe8c9, glow)
  b.wall(x + 2.081, 0.56, z, 3.14, 0.558, Math.PI / 2, plate('KITTE OSAKA', '', 3.14, 0.558, 'kitte'))
  b.wall(
    x,
    0.56,
    z - 5.77,
    2.39,
    0.58,
    Math.PI,
    umedaFaceMaterial({ jp: 'ご案内', en: 'Information', icons: ['info'] }, 2.39, 0.58, 'kitte', 'KITTE info'),
  )
  for (const s of [-1, 1]) {
    b.block(x + 0.38, 1.41, z + s * 3.19, 0.13, 0.47, 0.73, dark, steel)
    b.block(x + 0.44, 1.41, z + s * 3.19, 0.03, 0.41, 0.64, 0x6da8b7, glow)
    b.block(x + 0.87, 1.206, z + s * 3.19, 0.31, 0.04, 0.57, 0x4d5053)
  }
  // Original cord sculpture inspired by KITTE's mizuhiki motif.
  for (let k = 0; k < 7; k++) {
    const samples = []
    for (let j = 0; j <= 80; j++) {
      const a = (j * Math.PI) / 40
      samples.push(
        new T.Vector3(
          x + 0.57 * Math.cos(3 * a) + k * 0.088 - 0.42,
          4.06 + 2.65 * Math.sin(a) + 0.09 * k * Math.cos(a),
          z + 1.59 * Math.sin(2 * a) + 0.113 * k * Math.cos(2 * a),
        ),
      )
    }
    const curve = new T.CatmullRomCurve3(samples)
    b.block(
      0,
      0,
      0,
      1,
      1,
      1,
      [0xb22628, 0xc94034, 0xeca838, 0xe4bf6d, 0x2b847a, 0x276975, 0xd1a358][k],
      steel,
      0,
      0,
      0,
      new T.TubeGeometry(curve, 102, 0.064, 6, false),
    )
  }
  contact(b, x, 0, z, 6.21, 13.1)
}
function signing(b: Batch) {
  const pbr = oscRetailPbr()
  const postWide = plate('大阪中央郵便局', 'OSAKA CENTRAL POST OFFICE', 9.64, 1.34, 'alert')
  const postSide = plate('大阪中央郵便局', 'OSAKA CENTRAL POST OFFICE', 6.63, 1.31, 'alert')
  const bank = plate('ゆうちょ銀行 大阪支店', 'JAPAN POST BANK', 9.64, 1.34, 'jrGreen')
  // Align 1F Osaka Central Post Office core height cleanly to 1F ceiling (5.72 m).
  b.block(-252, 2.86, 105, 36.8, 5.72, 22.65, 0xe4ddd2, pbr.champagneLimestone)
  for (const s of [-1, 1]) {
    b.wall(-252, 3.32, 105 + 11.375 * s, 9.64, 1.34, s < 0 ? Math.PI : 0, s < 0 ? postWide : bank)
    b.block(-252, 4.24, 105 + s * 11.38, 37, 0.67, 0.17, s < 0 ? 0xb13a2d : 0x185e38, archPlasterMat())
    for (let j = -9; j <= 9; j++) {
      const x = -252 + 1.84 * j
      b.block(x, 1.43, 105 + 11.37 * s, 1.83, 2.76, 0.07, 0x64574f, steel)
      b.block(x, 1.45, 105 + 11.42 * s, 1.72, 2.64, 0.035, 0xe4d2bc, archGlass())
      b.block(x, 1.25, 105 + 11.47 * s, 1.8, 0.104, 0.042, s < 0 ? 0xb13a2d : 0x185e38, steel)
      b.block(x + 0.893, 1.54, 105 + 11.51 * s, 0.08, 3, 0.155, steelGray, steel)
    }
  }
  b.wall(-233.535, 2.86, 106, 6.63, 1.31, Math.PI / 2, postSide)
  for (let j = 0; j < 4; j++) {
    const z = 104 + j * 2.3
    b.block(-233.528, 1.11, z, 0.25, 2.16, 1.73, 0x44734a)
    b.block(-233.41, 1.16, z, 0.13, 0.76, 1.31, 0x293236)
    b.block(-233.33, 1.21, z, 0.06, 0.48, 1.12, 0x9ebaca, glow)
  }
  b.wall(
    -216,
    3.88,
    52.32,
    5.2,
    0.93,
    0,
    umedaFaceMaterial(
      { jp: 'JR大阪駅 西口', en: 'JR Osaka Station / West Gate', badges: ['JR'] },
      5.2,
      0.93,
      'jrDark',
      'KITTE to JR West Gate',
    ),
  )
  umedaHangingSign(b, {
    x: -230.45,
    y: 3.64,
    z: 111,
    w: 4.43,
    h: 0.78,
    rot: 0,
    ceilingY: 5.65,
    theme: 'kitte',
    front: { jp: 'ガーデンアベニュー', en: 'Garden Avenue', floor: 'B1F', arrow: 'right' },
    name: 'KITTE to Garden Avenue',
  })
  // Iconic KITTE Osaka twin red & navy Japan Post mailboxes with Posukuma toppers
  // tucked neatly along the south Osaka Central Post Office glass frontage.
  for (const [mx, bodyColor, bearColor] of [
    [-237.2, 0xc42620, 0xc98a38],
    [-235.5, 0x1b3f5e, 0xeae5db],
  ] as const) {
    const mz = 116.82
    b.pipe(mx, 0, mz, mx, 0.62, mz, 0.16, 0x26292d, steel)
    b.block(mx, 0.03, mz, 0.34, 0.06, 0.34, 0x202226, steel)
    b.block(mx, 0.99, mz, 0.54, 0.74, 0.42, bodyColor, steel)
    b.block(mx, 1.38, mz, 0.58, 0.05, 0.46, bodyColor, steel)
    // Dual silver mail slots & white postal pickup schedule plates facing south (+Z)
    for (const dx of [-0.13, 0.13]) {
      b.block(mx + dx, 1.24, mz + 0.218, 0.2, 0.055, 0.022, 0xd4d8dc, steel)
      b.block(mx + dx, 1.07, mz + 0.216, 0.19, 0.18, 0.014, 0xf2eee4)
    }
    b.block(mx, 0.8, mz + 0.216, 0.34, 0.08, 0.014, 0xf2e8d6)
    // Sculpted Posukuma mascot topper sitting on pedestal cap
    b.block(mx, 1.43, mz, 0.24, 0.05, 0.22, 0x3b2c26, steel)
    b.dot(mx, 1.54, mz, 0.18, 0.18, 0.16, bearColor)
    b.dot(mx, 1.67, mz, 0.15, 0.14, 0.14, bearColor)
    for (const ex of [-0.055, 0.055]) b.dot(mx + ex, 1.74, mz, 0.05, 0.05, 0.04, bearColor)
    if (bodyColor === 0xc42620) b.block(mx, 1.75, mz, 0.1, 0.04, 0.1, 0x244a88, steel)
  }
}

// 1F Osaka Station Hotel mall entrance beside La Pâtisserie TEISHABA:
// vertically fluted taupe limestone wall, brushed-brass & amber-lit double portal,
// and stacked brass / matte-black Autograph Collection plaques.
function hotelMallEntrance(b: Batch) {
  const pbr = oscRetailPbr()
  b.block(-295, 2.86, 98, 40.94, 5.72, 42.94, 0xc9c0b2, pbr.travertine)
  const faceZ = 76.5
  const portalX = -279.0
  const doorHalf = 1.32

  // Vertically fluted taupe limestone wall along the visible 1F west hall frontage
  for (let x = -301.2; x <= -274.8; x += 0.36) {
    if (Math.abs(x - portalX) < doorHalf + 0.16) continue
    const proud = Math.round(x * 3) % 2 === 0 ? 0.06 : 0.036
    b.block(x, 2.86, faceZ - proud / 2, 0.28, 5.7, proud, 0xd8cfc0, pbr.travertine)
  }
  for (const hy of [0.88, 1.76, 2.64, 3.52, 4.4]) {
    b.block(-291.0, hy, faceZ - 0.072, 19.6, 0.032, 0.028, 0x6f6457, steel)
    b.block(-276.0, hy, faceZ - 0.072, 2.8, 0.032, 0.028, 0x6f6457, steel)
  }

  // Brushed-brass surround, dark-bronze sliding hotel doors & warm-amber backlit transom
  for (const s of [-1, 1]) {
    b.block(portalX + s * (doorHalf + 0.1), 2.35, faceZ - 0.08, 0.16, 4.7, 0.18, 0xb58d4f, steel)
    b.block(portalX + s * 0.65, 1.34, faceZ - 0.02, 1.24, 2.66, 0.06, 0x3b2c22, steel)
  }
  b.block(portalX, 2.71, faceZ - 0.07, doorHalf * 2 + 0.32, 0.12, 0.18, 0xb58d4f, steel)
  b.block(portalX, 4.66, faceZ - 0.07, doorHalf * 2 + 0.32, 0.12, 0.18, 0xb58d4f, steel)
  b.block(portalX, 3.68, faceZ - 0.02, doorHalf * 2 - 0.04, 1.82, 0.05, 0xe88b3a, glow)
  for (let i = -3; i <= 3; i++) {
    b.block(portalX + i * 0.36, 3.68, faceZ - 0.068, 0.034, 1.8, 0.04, 0x5c3e26, steel)
  }

  // Stacked brushed-brass THE OSAKA STATION HOTEL + matte-black AUTOGRAPH COLLECTION plaques
  const px = -276.35
  const hotelPlaque = signMaterial(
    'kitte-1f-osaka-station-hotel-brass',
    0.96,
    0.72,
    (c, w, h) => {
      c.fillStyle = '#9a7846'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#caa76c'
      c.lineWidth = 4
      c.strokeRect(5, 5, w - 10, h - 10)
      label(c, 'THE OSAKA STATION', w * 0.5, h * 0.42, h * 0.145, '#f8ecd0', 700, 'center', w * 0.88)
      label(c, 'HOTEL', w * 0.5, h * 0.66, h * 0.17, '#f8ecd0', 720, 'center', w * 0.88)
    },
    {
      pxPerMeter: 300,
      lit: false,
      name: 'KITTE 1F Osaka Station Hotel brass plaque',
      theme: 'kitte',
      texts: ['THE OSAKA STATION', 'HOTEL'],
      role: 'fascia',
    },
  )
  const autoPlaque = signMaterial(
    'kitte-1f-autograph-collection-plaque',
    0.96,
    0.52,
    (c, w, h) => {
      c.fillStyle = '#1b1917'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#7e6847'
      c.lineWidth = 3
      c.strokeRect(4, 4, w - 8, h - 8)
      label(c, 'AUTOGRAPH', w * 0.5, h * 0.4, h * 0.24, '#f2e4c9', 700, 'center', w * 0.86)
      label(c, 'COLLECTION', w * 0.5, h * 0.72, h * 0.18, '#d5c19c', 560, 'center', w * 0.86)
    },
    {
      pxPerMeter: 300,
      lit: false,
      name: 'KITTE 1F Autograph Collection plaque',
      theme: 'kitte',
      texts: ['AUTOGRAPH', 'COLLECTION'],
      role: 'fascia',
    },
  )
  b.block(px, 1.96, faceZ - 0.088, 1.0, 0.76, 0.04, 0x6e5432, steel)
  b.wall(px, 1.96, faceZ - 0.114, 0.96, 0.72, Math.PI, hotelPlaque)
  b.block(px, 1.24, faceZ - 0.088, 1.0, 0.56, 0.04, 0x161412, steel)
  b.wall(px, 1.24, faceZ - 0.114, 0.96, 0.52, Math.PI, autoPlaque)

  // Refined brushed-brass & amber portal cornice accent on La Pâtisserie TEISHABA opposite
  b.block(-240, 4.76, 64.68, 12.4, 0.12, 0.18, 0xc49c5d, steel)
  b.block(-240, 4.86, 64.68, 12.2, 0.06, 0.14, 0xffd796, glow)
  for (const tx of [-246.1, -233.9]) {
    b.block(tx, 2.38, 64.68, 0.14, 4.74, 0.16, 0xb58d4f, steel)
  }
}

// 2F Feel JAPAN Journey iconic vermilion-red folded glowing canopy
// (y in [10.45, 11.45]) & dark charcoal-slate / cream-limestone floor inlay
// (y = 6.018) in the west/central 2F hall, matching 2f_feel_japan_journey_red_canopy.jpg.
function feelJapanRedCanopy(b: Batch) {
  const pbr = oscRetailPbr()
  const x0 = -274.0,
    x1 = -248.0,
    z0 = 69.0,
    z1 = 83.0
  const cx = (x0 + x1) / 2, // -261.0
    cz = (z0 + z1) / 2 // 76.0
  const w = x1 - x0, // 26.0 m
    d = z1 - z0 // 14.0 m
  const vermilion = 0xdc2e22
  const deepVermilion = 0xb8241c
  const ivoryMatte = 0xf5efe4
  const warmRib = 0xa88464
  const lightGlow = 0xfff5e0

  // 1. Sculpted stepped origami-folded vermilion outer valances (h = 1.04 m, y in [10.38, 11.42])
  // using smooth non-concrete matteWhiteCeiling PBR tinted vibrant vermilion red + luminous white edge bars.
  for (const s of [-1, 1] as const) {
    const zOuter = cz + s * (d / 2 - 0.12) // 69.12 / 82.88
    const zInner = cz + s * (d / 2 - 0.36) // 69.36 / 82.64
    // Upper outer folded vermilion fascia & lower stepped-inward vermilion wing (strictly disjoint -> 0 coplanar)
    b.block(cx, 11.16, zOuter, w - 0.56, 0.52, 0.22, vermilion, pbr.matteWhiteCeiling)
    b.block(cx, 10.62, zInner, w - 1.04, 0.48, 0.22, deepVermilion, pbr.matteWhiteCeiling)
    // Bright white recessed top cove wash + glowing underside accent line along the red fold
    b.block(cx, 11.465, zOuter, w - 0.62, 0.052, 0.24, lightGlow, glow)
    b.block(cx, 10.355, zInner, w - 1.12, 0.032, 0.08, lightGlow, glow)
  }

  // 2. Hero East (-248.12), Mid (-261.0), and West (-273.88) transverse folded vermilion arch valances
  // with signature vertical glowing white edge-light blades framing the corners.
  for (const [vx, innerSign, spanD] of [
    [-248.12, -1, d - 0.54],
    [-261.0, 0, d - 1.02],
    [-273.88, 1, d - 0.54],
  ] as const) {
    b.block(vx, 11.16, cz, 0.24, 0.52, spanD, vermilion, pbr.matteWhiteCeiling)
    if (innerSign !== 0) {
      b.block(vx + innerSign * 0.24, 10.62, cz, 0.22, 0.48, d - 1.02, deepVermilion, pbr.matteWhiteCeiling)
      b.block(vx + innerSign * 0.24, 10.355, cz, 0.08, 0.032, d - 1.1, lightGlow, glow)
    } else {
      b.block(vx, 10.64, cz, 0.2, 0.46, d - 1.42, deepVermilion, pbr.matteWhiteCeiling)
      b.block(vx, 10.385, cz, 0.08, 0.03, d - 1.5, lightGlow, glow)
    }
    b.block(vx, 11.465, cz, 0.24, 0.052, spanD - 0.06, lightGlow, glow)
  }
  // Vertical glowing white edge-light blades at the four main canopy corners (2f_feel_japan_journey_red_canopy.jpg)
  for (const gx of [-247.92, -274.08]) {
    for (const gz of [z0 - 0.08, z1 + 0.08]) {
      b.block(gx, 10.9, gz, 0.1, 1.08, 0.1, 0xfff8ea, glow)
    }
  }

  // 3. Smooth warm-ivory matte ceiling soffits (ZERO raw grey concrete!) + warm oak/walnut folded ribs
  // Main central coffer ceiling above the red canopy + east approach hood (-248.0..-241.5)
  b.block(-257.6, 11.53, cz, 32.2, 0.07, d - 0.48, ivoryMatte, pbr.matteWhiteCeiling)
  // Smooth matte ivory side-aisle soffits flanking the red canopy over north/south 2F walkways
  for (const sz of [67.62, 84.38]) {
    b.block(-257.6, 11.58, sz, 32.2, 0.07, 3.16, 0xefe9dd, pbr.matteWhiteCeiling)
  }
  // Longitudinal warm oak-walnut ribs strictly below 11.495 ceiling
  for (const rz of [73.2, 76.0, 78.8]) {
    b.block(-254.5, 11.41, rz, 12.4, 0.1, 0.14, warmRib, pbr.walnut)
    b.block(-267.4, 11.41, rz, 12.2, 0.1, 0.14, warmRib, pbr.walnut)
  }
  // Transverse warm walnut ribs strictly between longitudinal ribs (zero overlap)
  for (const rx of [-244.8, -251.4, -254.5, -257.6, -264.2, -267.4, -270.6]) {
    for (const [rz, rd] of [
      [71.35, 3.4],
      [74.6, 2.52],
      [77.4, 2.52],
      [80.65, 3.4],
    ] as const) {
      b.block(rx, 11.41, rz, 0.14, 0.1, rd, warmRib, pbr.walnut)
    }
  }
  // Warm linear ceiling light troughs & circular recessed downlights nested cleanly inside bays
  for (const dz of [-4.6, 4.6]) {
    b.block(-254.5, 11.47, cz + dz, 11.6, 0.024, 0.12, 0xffecc6, glow)
    b.block(-267.4, 11.47, cz + dz, 11.4, 0.024, 0.12, 0xffecc6, glow)
  }
  for (const lx of [-245.5, -249.8, -253.0, -256.0, -259.2, -262.6, -265.8, -269.0, -272.2]) {
    for (const lz of [71.35, 74.6, 77.4, 80.65]) {
      b.dot(lx, 11.45, lz, 0.18, 0.032, 0.18, 0xfff3d8, glow, true)
    }
  }

  // 4. Authentic 2F Feel JAPAN Journey dark charcoal-slate & warm cream-limestone floor inlay
  // Strictly disjoint grid of 14 x 6 tiles at y = 6.018 (h = 0.008 -> [6.014, 6.022], 0 coplanar).
  const fx0 = -282.0,
    fz0 = 66.2
  const cols = 14,
    rows = 6
  const tileW = (282.0 - 238.5) / cols // 3.107 m
  const tileD = (86.8 - 66.2) / rows // 3.433 m
  for (let c = 0; c < cols; c++) {
    const tx = fx0 + (c + 0.5) * tileW
    for (let r = 0; r < rows; r++) {
      const tz = fz0 + (r + 0.5) * tileD
      const isCreamInlay = (r === 2 || r === 3) && ((c >= 2 && c <= 4) || (c >= 7 && c <= 10))
      if (isCreamInlay) {
        b.block(tx, 6.018, tz, tileW - 0.03, 0.008, tileD - 0.03, 0xf5efe4, pbr.champagneLimestone)
      } else {
        const slateTint = (c + r) % 2 === 0 ? 0x4e5259 : 0x575b63
        b.block(tx, 6.018, tz, tileW - 0.03, 0.008, tileD - 0.03, slateTint, pbr.travertine)
      }
    }
  }
}
function retailBox(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  shops: string[],
  normal: number,
) {
  const pbr = oscRetailPbr()
  const face = (normal * Math.PI) / 2
  const len = normal % 2 === 0 ? w : d
  const dx = Math.sin(face),
    dz = Math.cos(face)
  const X = x + (dx * w) / 2,
    Z = z + (dz * d) / 2
  const pitch = len / shops.length
  const boxH = y === 0 ? 5.72 : y === 6 ? 5.62 : 5.76
  b.block(x, y + boxH / 2, z, w - 0.06, boxH, d - 0.06, 0xdcd0be, archPlasterMat())
  for (const [i, name] of shops.entries()) {
    const offset = (i + 0.5) * pitch - len / 2
    const u = X + dz * offset,
      v = Z - dx * offset
    const darkWood = i % 2 === 1 ? 0x73513e : 0x413331
    b.block(u, y + 2.02, v, pitch - 0.051, 3.98, 0.107, darkWood, steel, face)
    const signW = Math.min(5.04, pitch * 0.86)
    b.wall(
      u + dx * 0.143,
      y + 4.22,
      v + dz * 0.143,
      signW,
      0.93,
      face,
      plate(name, '', signW, 0.93, 'hankyuDept'),
    )
    b.block(u + dx * 0.217, y + 3.8, v + dz * 0.217, pitch - 0.065, 0.061, 0.58, warm, glow, face)
    for (let j = 0; j < 3; j++) {
      const a = ((j - 1) * pitch) / 3.1
      const p = u + dz * a,
        q = v - dx * a
      b.block(p + dx * 0.155, y + 1.95, q + dz * 0.155, pitch * 0.303, 3.71, 0.048, ARCH_GLASS_COLOR, archGlass(), face)
      for (const h of [1, 1.55, 2.1]) {
        b.block(p + dx * 0.087, y + h, q + dz * 0.087, pitch * 0.296, 0.067, 0.21, 0xe2c294, pbr.warmOak, face)
        for (let n = 0; n < 6; n++) {
          const k = (n - 2.5) * pitch * 0.042
          b.block(
            p + dx * 0.113 + dz * k,
            y + h + 0.19,
            q + dz * 0.113 - dx * k,
            0.154,
            0.314,
            0.145,
            [0xa3442c, 0xe7d3af, 0x97734d, 0xb99f8a, 0xffe4bf, 0x706549][(n + i + j) % 6],
            archPlasterMat(),
            face,
          )
        }
      }
    }
  }
}
// 2F Southeast Skyway Entrance Portal at z = 97.86 (keeping the full 5.73 m
// ground span x ∈ [-201.3, -195.5] open where South Gate 2F Skyway enters KITTE).
function skywayPortal2f(b: Batch) {
  const pbr = oscRetailPbr()
  const cx = -198.4,
    y = 6,
    pz = 97.86
  const brushedBronze = 0xc69e63

  // Flanking champagne-limestone & brushed-bronze piers strictly outside [-201.34, -195.46]
  // (enclosing the curtain wall end mullions at -201.49 and -195.31, strictly north of skyway roof z = 98.095).
  for (const [px, innerSign] of [
    [-201.52, 1],
    [-195.28, -1],
  ] as const) {
    b.block(px, y + 0.12, pz, 0.4, 0.24, 0.4, bronze, steel)
    b.block(px, y + 3.02, pz, 0.36, 5.56, 0.36, 0xffffff, pbr.champagneLimestone)
    for (const h of [0.94, 2.32, 3.69]) {
      b.block(px, y + h, pz + 0.184, 0.354, 0.014, 0.012, 0x938678)
      b.block(px, y + h, pz - 0.184, 0.354, 0.014, 0.012, 0x938678)
    }
    for (const faceZ of [pz + 0.172, pz - 0.172]) {
      b.block(px + innerSign * 0.162, y + 3.02, faceZ, 0.028, 5.48, 0.036, brushedBronze, steel)
    }
  }

  // Dual-sided walnut & brushed-bronze fascia header strictly below the 10.396 m skyway roof
  // so arriving pedestrians read KITTE 大阪 2F unobstructed beneath the skyway canopy.
  b.block(cx, y + 3.98, pz, 6.6, 0.76, 0.4, 0xffffff, pbr.walnut)
  b.block(cx, y + 3.61, pz, 6.64, 0.04, 0.44, bronze, steel)
  b.block(cx, y + 4.35, pz, 6.64, 0.04, 0.44, brushedBronze, steel)
  b.block(cx, y + 3.575, pz, 6.1, 0.028, 0.1, 0xffe4b6, glow)

  // Upper champagne-limestone entablature & bronze cornice crown (y ∈ [10.36, 11.80])
  b.block(cx, y + 5.08, pz, 6.6, 1.44, 0.34, 0xffffff, pbr.champagneLimestone)
  b.block(cx, y + 5.75, pz, 6.64, 0.1, 0.38, bronze, steel)

  // Crisp dual-sided illuminated fascia signage
  b.wall(
    cx,
    y + 3.98,
    pz + 0.214,
    5.4,
    0.62,
    0,
    umedaFaceMaterial(
      { jp: 'ＫＩＴＴＥ 大阪 2F', en: 'KITTE OSAKA 2F · Feel JAPAN Journey', align: 'center' },
      5.4,
      0.62,
      'kitte',
      'KITTE 2F Skyway exterior fascia',
    ),
  )
  b.wall(
    cx,
    y + 3.98,
    pz - 0.214,
    5.4,
    0.62,
    Math.PI,
    umedaFaceMaterial(
      {
        jp: 'サウスゲートビル連絡通路',
        en: 'South Gate Bldg. Skyway · JR Osaka Station',
        badges: ['JR'],
        arrow: 'up',
      },
      5.4,
      0.62,
      'kitte',
      'KITTE 2F Skyway interior fascia',
    ),
  )

  // Brushed-bronze architectural portal threshold with glazed transom, parked glass doors & walk-off mat
  drawPortalThreshold(b, {
    x: cx,
    y,
    z: pz,
    yaw: 0,
    width: 5.8,
    doorHeight: 2.74,
    topHeight: 3.59,
    frameColor: bronze,
    accentColor: brushedBronze,
    depth: 0.34,
    doors: 'open-in',
    doorLeafDepth: 0.88,
    transom: true,
    mat: true,
    matSide: -1,
    downlight: true,
  })
}

export function kitte(g: T.Group) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  northWindows(g)
  eastFacade1f(g)
  historicCube(g)
  information(b)
  signing(b)
  retailBox(b, kitteChocolate.x, 0, kitteChocolate.z, kitteChocolate.width, kitteChocolate.depth, ['カカオティエゴカン'], 0)
  retailBox(b, -197, 0, 56.5, 28, 10, ['TOBI SHOP', 'ファレットフルール'], 0)
  retailBox(b, -186, 0, 81, 12, 32, ['FOXEY', 'MIKIMOTO'], -1)
  retailBox(b, -240, 0, 58, 24, 13, ['La Pâtisserie TEISHABA'], 0)
  hotelMallEntrance(b)
  // Split 1F bronze lift core at (-236, 99) around the interactive KITTE elevator
  // doorway (z ∈ [98.58, 100.42], y ∈ [0, 2.46]) aligned flush to 1F ceiling (5.72 m).
  b.block(-236, 2.86, 96.29, 5.91, 5.72, 4.58, 0x9c887c, pbr.brushedBronze)
  b.block(-236, 2.86, 102.21, 5.91, 5.72, 3.58, 0x9c887c, pbr.brushedBronze)
  b.block(-236, 4.09, 99.5, 5.91, 3.26, 1.84, 0x9c887c, pbr.brushedBronze)
  b.block(-237.73, 1.23, 99.5, 2.45, 2.46, 1.84, 0x9c887c, pbr.brushedBronze)

  // Luminous milky balustrade + frameless low-iron glass (FrontSide) for KITTE 2F/3F atrium overlooks.
  const atriumBalustrade = (x0: number, z0: number, x1: number, z1: number, floorY: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const yaw = Math.atan2(z0 - z1, x1 - x0)
    const mx = (x0 + x1) * 0.5,
      mz = (z0 + z1) * 0.5
    b.block(mx, floorY + 0.055, mz, len, 0.11, 0.11, 0xb89c74, pbr.brushedBronze, yaw)
    b.block(mx, floorY + 0.25, mz, len - 0.04, 0.25, 0.05, 0xfff5e0, glow, yaw)
    b.block(mx, floorY + 0.25, mz, len - 0.02, 0.26, 0.084, 0xf8f3e8, frostedBandMat(), yaw)
    b.block(mx, floorY + 0.76, mz, len - 0.04, 0.74, 0.036, ARCH_GLASS_COLOR, archGlass(), yaw)
    b.block(mx, floorY + 1.15, mz, len, 0.044, 0.088, 0xe3be8f, pbr.warmOak, yaw)
  }

  for (const y of [6, 12]) {
    retailBox(
      b,
      -254,
      y,
      58.5,
      34,
      14.5,
      y === 6 ? ['沖縄宝島', '北海道うまいもの館', 'クラシキ'] : ['今治浴巾', '石見銀山 群言堂', '天埜真珠'],
      0,
    )
    retailBox(
      b,
      -262,
      y,
      100,
      51,
      24,
      y === 6 ? ['HOKURIKU+', 'ひろしまIPPIN', 'みやざき館 KONNE'] : ['garage OSAKA', '養庄園', '杉養蜂園'],
      2,
    )
    retailBox(
      b,
      -190,
      y,
      80,
      10,
      31,
      y === 6 ? ['コメダ珈琲店', 'あのん CAFE'] : ['パラマウントベッド 眠りギャラリー', 'devirock'],
      -1,
    )
    retailBox(
      b,
      -293.5,
      y,
      76.9,
      11.9,
      49,
      y === 6 ? ['巡る徳島・香川'] : ['カプコンコネクトスペース', 'ちいかわベーカリー OSAKA'],
      1,
    )
    const colH = y === 6 ? 5.62 : 5.76
    for (const [x, z] of [
      [-234, 56],
      [-200, 56],
      [-236.5, 85],
      [-201, 85],
    ]) {
      b.block(x, y + colH / 2, z, 0.862, colH, 0.862, 0xf2eee4, pbr.champagneLimestone)
      b.block(x, y + 0.11, z, 0.87, 0.22, 0.87, steelGray, steel)
    }
    // Extend 2F & 3F atrium white edge fascia down cleanly to the ceiling below
    // (1F ceiling 5.70 -> fascia [5.66, 6.00]; 2F ceiling 11.58 -> fascia [11.56, 12.00]).
    const fasciaLo = y === 6 ? 5.66 : 11.56
    const fasciaH = y - fasciaLo
    const fasciaMid = (fasciaLo + y) * 0.5
    const coveY = fasciaLo - 0.026
    for (const z of [58, 81]) {
      atriumBalustrade(-230, z, -203, z, y)
      b.block(-216.5, fasciaMid, z, 27.62, fasciaH, 0.64, 0xf6f3ec, pbr.matteWhiteCeiling)
      b.block(-216.5, coveY, z, 27.58, 0.048, 0.68, 0xffe0aa, glow)
    }
    for (const x of [-230, -203]) {
      atriumBalustrade(x, 58, x, 81, y)
      b.block(x, fasciaMid, 69.5, 0.62, fasciaH, 22.34, 0xf6f3ec, pbr.matteWhiteCeiling)
      b.block(x, coveY, 69.5, 0.66, 0.048, 22.3, 0xffe3bd, glow)
    }
    const northBays = 26
    const northBayW = (-179.5 - -300) / northBays
    for (let j = 0; j <= northBays; j++) {
      const mx = -300 + j * northBayW
      b.block(mx, y + 2.95, 51, 0.136, 5.62, 0.221, bronze, steel)
      if (j < northBays) {
        b.block(mx + northBayW / 2, y + 2.97, 51, northBayW - 0.1, 5.58, 0.07, ARCH_GLASS_COLOR, archGlass())
      }
    }
    for (const [x, z, X, Z] of [
      [-300, 51, -300, 112],
      [-300, 112, -203, 112],
      [-203, 112, -203, 98],
      ...(y === 6
        ? [
            [-203, 98, -201.49, 98],
            [-195.31, 98, -179.5, 98],
          ]
        : [[-203, 98, -179.5, 98]]),
      [-179.5, 98, -179.5, 51],
    ]) {
      const len = Math.hypot(X - x, Z - z),
        angle = Math.atan2(z - Z, X - x)
      b.block((x + X) / 2, y + 2.85, (z + Z) / 2, len, 5.71, 0.08, ARCH_GLASS_COLOR, archGlass(), angle)
      for (const h of [0.29, 1.17, 4.71, 5.62])
        b.block((x + X) / 2, y + h, (z + Z) / 2, len, 0.102, 0.131, steelGray, steel, angle)
      const n = Math.ceil(len / 2.8)
      for (let j = 0; j <= n; j++)
        b.block(
          x + ((X - x) * j) / n,
          y + 2.88,
          z + ((Z - z) * j) / n,
          0.124,
          5.79,
          0.18,
          bronze,
          steel,
          angle,
        )
    }
  }
  feelJapanRedCanopy(b)
  skywayPortal2f(b)
  // Clean white 3F perimeter ceiling panels (y = 17.85, downlights at 17.68) strictly
  // outside the 1F-4F Grand Atrium ([-230, -203] x [58, 81]), 3F->4F escalator aperture
  // ([-236.6, -231.4] x [64.0, 78.2]), 4F AxCROSS preserved-wing gallery
  // ([-226, -206] x [81, 97]), and kitteLift shaft ([-236.6, -233.0] x [97.8, 101.2]).
  const thirdCeilingZones: readonly [x0: number, z0: number, x1: number, z1: number][] = [
    [-300.0, 51.0, -179.5, 58.0],
    [-300.0, 58.0, -236.6, 112.0],
    [-236.6, 58.0, -230.0, 64.0],
    [-231.4, 64.0, -230.0, 78.2],
    [-236.6, 78.2, -230.0, 97.8],
    [-233.0, 97.8, -230.0, 101.2],
    [-236.6, 101.2, -230.0, 112.0],
    [-230.0, 81.0, -226.0, 97.0],
    [-206.0, 81.0, -203.0, 97.0],
    [-230.0, 97.0, -203.0, 112.0],
    [-203.0, 58.0, -179.5, 98.0],
  ]
  for (const [x0, z0, x1, z1] of thirdCeilingZones) {
    const zw = x1 - x0,
      zd = z1 - z0
    b.block((x0 + x1) / 2, 17.85, (z0 + z1) / 2, zw - 0.02, 0.18, zd - 0.02, 0xf6f3ec, pbr.matteWhiteCeiling)
    const nx = Math.max(1, Math.floor(zw / 4.5))
    const nz = Math.max(1, Math.floor(zd / 4.5))
    if (zw >= 2.2 && zd >= 2.2) {
      for (let i = 0; i < nx; i++) {
        const lx = x0 + ((i + 0.5) * zw) / nx
        for (let j = 0; j < nz; j++) {
          const lz = z0 + ((j + 0.5) * zd) / nz
          b.dot(lx, 17.68, lz, 0.183, 0.042, 0.183, 0xffedce, glow, true)
        }
      }
    }
  }
  // Complete 2F regular-zone ceiling (y = 11.62, underside 11.58 strictly below 3F raw slab)
  // cleanly cut around Grand Atrium ([-230, -203] x [58, 81]), 2F->3F escalator well
  // ([-202.2, -196.6] x [66.2, 79.8]), kitteLift shaft ([-236.6, -233.0] x [97.8, 101.2]),
  // and Feel JAPAN Journey red canopy soffit ([-273.8, -241.4] x [66.0, 86.0]).
  const secondCeilingZones: readonly [x0: number, z0: number, x1: number, z1: number][] = [
    [-300.0, 51.0, -179.5, 58.0],
    [-300.0, 58.0, -273.8, 112.0],
    [-273.8, 58.0, -241.4, 66.0],
    [-273.8, 86.0, -241.4, 112.0],
    [-241.4, 58.0, -236.6, 112.0],
    [-236.6, 58.0, -230.0, 97.8],
    [-233.0, 97.8, -230.0, 101.2],
    [-236.6, 101.2, -230.0, 112.0],
    [-230.0, 81.0, -203.0, 112.0],
    [-203.0, 58.0, -179.5, 66.2],
    [-203.0, 66.2, -202.2, 79.8],
    [-196.6, 66.2, -179.5, 79.8],
    [-203.0, 79.8, -179.5, 98.0],
  ]
  for (const [x0, z0, x1, z1] of secondCeilingZones) {
    const zw = x1 - x0,
      zd = z1 - z0
    b.block((x0 + x1) / 2, 11.62, (z0 + z1) / 2, zw - 0.02, 0.08, zd - 0.02, 0xf6f3ec, pbr.matteWhiteCeiling)
    if (zw >= 3.0 && zd >= 3.0) {
      const nx = Math.max(1, Math.floor(zw / 4.8))
      const nz = Math.max(1, Math.floor(zd / 4.8))
      for (let i = 0; i < nx; i++) {
        const lx = x0 + ((i + 0.5) * zw) / nx
        for (let j = 0; j < nz; j++) {
          const lz = z0 + ((j + 0.5) * zd) / nz
          b.dot(lx, 11.565, lz, 0.18, 0.028, 0.18, 0xffedce, glow, true)
        }
      }
    }
  }
  // Finished matte warm-white 1F gallery soffit (y = 5.74, underside 5.70 strictly below
  // raw grey y = 5.84 2F slab and above y = 5.68 linear glow strips) covering the north
  // entry seam z∈[51, 58] and east/west/south 1F corridors cleanly up to the Grand Atrium
  // void ([-230,-203]×[58,81]), 1F->2F escalator well ([-236.6,-230.8]×[66.5,79.5]),
  // and kitteLift shaft ([-236.6,-233.0]×[97.8,101.2]).
  const firstCeilingZones: readonly [x0: number, z0: number, x1: number, z1: number][] = [
    [-300.0, 51.0, -179.5, 58.0],
    [-203.0, 58.0, -179.5, 98.0],
    [-300.0, 58.0, -236.6, 112.0],
    [-236.6, 58.0, -230.0, 66.5],
    [-230.8, 66.5, -230.0, 79.5],
    [-236.6, 79.5, -230.0, 97.8],
    [-233.0, 97.8, -230.0, 101.2],
    [-236.6, 101.2, -230.0, 112.0],
    [-230.0, 81.0, -203.0, 112.0],
  ]
  for (const [x0, z0, x1, z1] of firstCeilingZones) {
    const zw = x1 - x0,
      zd = z1 - z0
    b.block((x0 + x1) / 2, 5.74, (z0 + z1) / 2, zw - 0.02, 0.08, zd - 0.02, 0xf6f3ec, pbr.matteWhiteCeiling)
    if (zw >= 3.0 && zd >= 3.0) {
      const nx = Math.max(1, Math.floor(zw / 4.8))
      const nz = Math.max(1, Math.floor(zd / 4.8))
      for (let i = 0; i < nx; i++) {
        const lx = x0 + ((i + 0.5) * zw) / nx
        for (let j = 0; j < nz; j++) {
          const lz = z0 + ((j + 0.5) * zd) / nz
          b.dot(lx, 5.685, lz, 0.18, 0.028, 0.18, 0xffedce, glow, true)
        }
      }
    }
  }
  // Warm Japanese oak wood-slat ceiling feature bands framing the 1F, 2F & 3F atrium galleries
  // (strictly below matteWhiteCeiling undersides & clear of escalator wells and downlights).
  for (const slatY of [5.65, 11.53, 17.71]) {
    for (let x = -229.2; x <= -203.8; x += 0.72) {
      b.block(x, slatY, 54.6, 0.09, 0.075, 4.4, 0xe8c598, pbr.warmOak)
    }
    for (let z = 81.6; z <= 95.8; z += 0.8) {
      b.block(-200.4, slatY, z, 3.6, 0.075, 0.09, 0xe8c598, pbr.warmOak)
      b.block(-233.2, slatY, z, 3.6, 0.075, 0.09, 0xe8c598, pbr.warmOak)
    }
  }
  // Interlayer plenum collars sealing 1F->2F, 2F->3F, and 3F->4F escalator wells cleanly.
  addWellCollar(b, {
    x0: -236.6,
    x1: -230.8,
    z0: 66.5,
    z1: 79.5,
    yLo: 5.68,
    yHi: 5.995,
    wallColor: 0xf4f0e8,
    trimColor: bronze,
    wallMaterial: archPlasterMat(),
  })
  addWellCollar(b, {
    x0: -202.2,
    x1: -196.6,
    z0: 66.2,
    z1: 79.8,
    yLo: 11.56,
    yHi: 11.995,
    wallColor: 0xf4f0e8,
    trimColor: bronze,
    wallMaterial: archPlasterMat(),
  })
  addWellCollar(b, {
    x0: -236.6,
    x1: -231.4,
    z0: 64.0,
    z1: 78.2,
    yLo: 17.74,
    yHi: 18.015,
    wallColor: 0xf4f0e8,
    trimColor: bronze,
    wallMaterial: archPlasterMat(),
  })
  for (const y of [5.68, 11.555]) {
    for (const x of y > 10 ? [-239, -192] : [-245, -239, -192]) {
      b.block(x, y, 76, 0.25, 0.064, 26, warm, glow)
    }
    for (const z of [52.5, 56.5]) b.block(-216.5, y, z, 28, 0.116, 0.109, warm, glow)
  }

  // KITTE OSAKA "Merry go Christmas 2026" — 5.2 m sculpted hinoki-wood & evergreen tree
  // encircled by a rotating wooden karakuri mechanical toy carousel in the 1F Grand Atrium.
  const { x: tx, z: tz } = kitteTree
  const hinoki = 0xdfc090
  const cedar = 0xb88652
  const crimson = 0x8f2432
  const brass = 0xd4ad5b
  const spruce = 0x1e523a
  contact(b, tx, 0.014, tz, 4.6, 4.6)
  b.pipe(tx, 0, tz, tx, 0.26, tz, 1.9, cedar)
  b.pipe(tx, 0.26, tz, tx, 0.32, tz, 1.82, 0xffe09c, glow)
  b.pipe(tx, 0.32, tz, tx, 0.56, tz, 1.86, hinoki)
  b.pipe(tx, 0.56, tz, tx, 0.62, tz, 1.88, crimson)
  b.pipe(tx, 0.62, tz, tx, 0.72, tz, 1.48, hinoki)
  // Warm sculpted hinoki wood & evergreen pine conical tree rising to y = 5.18 m
  const coneGeo = new T.CylinderGeometry(0.32, 1, 1, 16)
  for (let tier = 0; tier < 8; tier++) {
    const f = tier / 7
    const y0 = 0.74 + tier * 0.5
    const h = 0.62 - f * 0.1
    const r = 1.24 * (1 - f * 0.78)
    b.block(tx, y0 + h * 0.5, tz, r, h, r, tier % 2 === 0 ? spruce : hinoki, tier % 2 === 0 ? archPlasterMat() : pbr.warmOak, tier * 0.39, 0, 0, coneGeo)
    // Brushed brass & warm fairy-light wood ribbon rings + festive wooden baubles
    b.pipe(tx, y0 + 0.04, tz, tx, y0 + 0.08, tz, r * 0.99, tier % 2 === 0 ? 0xffe49c : brass, tier % 2 === 0 ? glow : steel)
    const nOrn = Math.max(4, 10 - tier)
    for (let k = 0; k < nOrn; k++) {
      const a = (k / nOrn) * Math.PI * 2 + tier * 0.52
      const ox = tx + Math.cos(a) * (r * 0.92)
      const oz = tz + Math.sin(a) * (r * 0.92)
      b.dot(ox, y0 + 0.18, oz, 0.09, 0.09, 0.09, k % 2 === 0 ? 0xffe6a0 : crimson, k % 2 === 0 ? glow : archPlasterMat())
    }
  }
  // Carved golden-hinoki star finial at y = 5.14 m
  b.block(tx, 5.14, tz, 0.1, 0.58, 0.08, 0xffe8a4, glow)
  b.block(tx, 5.14, tz, 0.58, 0.1, 0.08, 0xffe8a4, glow)
  b.block(tx, 5.14, tz, 0.08, 0.58, 0.1, 0xffe8a4, glow)
  b.dot(tx, 5.14, tz, 0.22, 0.22, 0.22, 0xfff8dc, glow)
  // Bilingual exhibition plaque facing JR West Gate entrance (-z)
  b.block(tx, 0.54, tz - 1.9, 1.38, 0.5, 0.06, cedar, steel)
  b.wall(
    tx,
    0.54,
    tz - 1.936,
    1.3,
    0.44,
    Math.PI,
    signMaterial(
      'kitte-christmas-2026-plaque',
      1.3,
      0.44,
      (c, w, h) => {
        c.fillStyle = '#3a221c'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#e5be6e'
        c.lineWidth = 4
        c.strokeRect(4, 4, w - 8, h - 8)
        label(c, 'KITTE OSAKA  Merry go Christmas 2026', w * 0.5, h * 0.3, h * 0.2, '#f9dd92', 780, 'center', w * 0.92)
        label(c, '木製からくりおもちゃのクリスマスツリー', w * 0.5, h * 0.6, h * 0.17, '#fff7e8', 660, 'center', w * 0.92)
        label(c, '1F アトリウム · 旧大阪中央郵便局', w * 0.5, h * 0.85, h * 0.13, '#e4cba0', 560, 'center', w * 0.92)
      },
      { pxPerMeter: 300, lit: true, name: 'KITTE Merry go Christmas 2026 plaque', theme: 'kitte', role: 'directory' },
    ),
  )
  b.finish()

  // GPU-instanced rotating wooden karakuri mechanical toy carousel orbiting the base of the tree
  const toyCount = 12
  const toyGeo = new T.LatheGeometry(
    [
      new T.Vector2(0.01, -0.2),
      new T.Vector2(0.14, -0.2),
      new T.Vector2(0.11, -0.02),
      new T.Vector2(0.15, 0.08),
      new T.Vector2(0.09, 0.2),
      new T.Vector2(0.01, 0.22),
    ],
    10,
  )
  const poleGeo = new T.LatheGeometry(
    [new T.Vector2(0.018, 0), new T.Vector2(0.018, 0.84)],
    6,
  )
  const toyMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 })
  const poleMat = new T.MeshStandardMaterial({ color: brass, metalness: 0.72, roughness: 0.28 })
  const toys = new T.InstancedMesh(toyGeo, toyMat, toyCount)
  toys.name = 'KITTE Merry go Christmas karakuri'
  toys.frustumCulled = false
  const poles = new T.InstancedMesh(poleGeo, poleMat, toyCount)
  poles.name = 'KITTE Merry go Christmas poles'
  poles.frustumCulled = false
  g.add(toys, poles)
  const toyColors = [0xc2343e, 0xe5be72, 0x266b4c, 0xf2e4cc, 0xc96b38, 0x355c7d]
  const col = new T.Color()
  for (let i = 0; i < toyCount; i++) toys.setColorAt(i, col.setHex(toyColors[i % toyColors.length]))
  if (toys.instanceColor) toys.instanceColor.needsUpdate = true

  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3(1, 1, 1)
  const euler = new T.Euler()
  const animate = (time: number) => {
    if (!g.visible) return
    for (let i = 0; i < toyCount; i++) {
      const a = time * 0.42 + (i / toyCount) * Math.PI * 2
      const ox = tx + Math.cos(a) * 1.58
      const oz = tz + Math.sin(a) * 1.58
      const bob = 0.96 + 0.12 * Math.sin(time * 2.1 + i * 1.1)
      euler.set(0, -a, 0)
      quat.setFromEuler(euler)
      pos.set(ox, bob, oz)
      m4.compose(pos, quat, scl)
      toys.setMatrixAt(i, m4)
      pos.set(ox, 0.58, oz)
      m4.compose(pos, quat, scl)
      poles.setMatrixAt(i, m4)
    }
    toys.instanceMatrix.needsUpdate = true
    poles.instanceMatrix.needsUpdate = true
  }
  animate(0)
  return animate
}
