import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { five } from '../districts/umekita/landmarkLayout.ts'
import { umedaFaceMaterial, type SignThemeId } from '../signage/index.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../station/portalKit.ts'
import { hallCalls, hallIndicator, liftFrame } from './liftLandingArt.ts'
import {
  HEP_FIVE_CAR_A_LOCAL,
  HEP_FIVE_CAR_B_LOCAL,
  hepFiveGlassLift,
  hepFiveLiftShaftHeight,
  hepFiveTwinCompanion,
  hepNavioLift,
  hepNavioLiftShaftHeight,
  nuChayamachiLift,
  nuChayamachiLiftShaftHeight,
  type EastLandmarkLift,
} from './eastLandmarkLiftLayout.ts'

const pi = Math.PI
const sides = [-1, 1] as const

// Shared material palette across the 3 East Umeda commercial landmark lift banks
const hepRed = 0xe01229
const hepDeepRed = 0xa80d1e
const hepSilver = 0xd8dce0
const hepCharcoal = 0x2a2f36
const hepGlassTint = ARCH_GLASS_COLOR

const navioDarkBronze = 0x2d241e
const navioFlutedBronze = 0x4b3c30
const navioLimestone = 0xffffff
const navioMarble = 0x767270
const navioChampagne = 0xc8ab78

const nuCopper = 0x9d5639
const nuDeepCopper = 0x6d3d2d
const nuCharcoal = 0x24262a
const nuStone = 0xf4f2ee
const nuBronzeRail = 0xb98a63

function createDisposableMaterials() {
  const retail = oscRetailPbr()
  const jr = jrPbr()
  const redLacquerMat = new T.MeshStandardMaterial({
    roughness: 0.24,
    metalness: 0.34,
    emissive: 0x7d0814,
    emissiveIntensity: 0.38,
  })
  const hepDoorMat = new T.MeshStandardMaterial({
    color: 0xc8cdd2,
    roughness: 0.26,
    metalness: 0.82,
    emissive: 0x252a30,
    emissiveIntensity: 0.22,
  })
  const navioDoorMat = new T.MeshStandardMaterial({
    color: 0xb6996b,
    roughness: 0.28,
    metalness: 0.78,
    emissive: 0x2c2216,
    emissiveIntensity: 0.22,
  })
  const nuDoorMat = new T.MeshStandardMaterial({
    color: 0x4d4a49,
    roughness: 0.34,
    metalness: 0.72,
    emissive: 0x241d19,
    emissiveIntensity: 0.22,
  })
  const baseGlass = archGlass()
  const shaftGlass = baseGlass.clone()
  shaftGlass.opacity = 0.22
  shaftGlass.side = T.FrontSide
  shaftGlass.color.set(ARCH_GLASS_COLOR)
  shaftGlass.userData = { ...baseGlass.userData, glazing: true }

  const cabinGlass = baseGlass.clone()
  cabinGlass.opacity = 0.2
  cabinGlass.side = T.FrontSide
  cabinGlass.color.set(ARCH_GLASS_COLOR)
  cabinGlass.userData = { ...baseGlass.userData, glazing: true }

  const exteriorGlass = baseGlass.clone()
  exteriorGlass.opacity = 0.3
  exteriorGlass.side = T.FrontSide
  exteriorGlass.color.set(ARCH_GLASS_COLOR)
  exteriorGlass.userData = { ...baseGlass.userData, glazing: true }

  const all = [
    redLacquerMat,
    hepDoorMat,
    navioDoorMat,
    nuDoorMat,
    shaftGlass,
    cabinGlass,
    exteriorGlass,
  ]
  onResetArt(() => {
    for (const m of all) m.dispose()
  })
  return {
    retail,
    jr,
    redLacquerMat,
    hepDoorMat,
    navioDoorMat,
    nuDoorMat,
    shaftGlass,
    cabinGlass,
    exteriorGlass,
  }
}

type MatSet = ReturnType<typeof createDisposableMaterials>

function registerIndicatorCleanup(led: ReturnType<typeof hallIndicator>) {
  onResetArt(() => {
    if (led.material.map) {
      const img = led.material.map.image as HTMLCanvasElement | undefined
      led.material.map.dispose()
      if (img) releaseDrawingSurface(img)
    }
    led.material.dispose()
  })
}

function addTactilePad(b: Batch, hd: number, approach: number, tactileMat: T.Material) {
  const padZ = hd + approach
  b.block(0, 0.014, padZ, 1.5, 0.022, 0.38, 0xf2c242, tactileMat)
  for (let i = -7; i <= 7; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.09, 0.03, padZ + j * 0.072, 0.026, 0.012, 0.026, 0xffe05a, tactileMat)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.013, hd + approach * 0.5, 0.03, 0.018, Math.max(0.22, approach - 0.4), 0xf6c74a, tactileMat)
  }
}

function directoryMat(
  title: string,
  subtitle: string,
  bg: string,
  accent: string,
  rows: readonly [floor: string, desc: string, highlight?: boolean][],
) {
  const map = canvas(416, 460, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, 416, 460)
    c.fillStyle = accent
    c.fillRect(0, 0, 416, 10)
    label(c, title, 208, 42, 24, '#fff7ea', 780, 'center', 384)
    label(c, subtitle, 208, 74, 18, '#e6dcd0', 600, 'center', 384)
    const startY = 112
    const step = Math.floor(332 / Math.max(1, rows.length))
    for (const [i, [fl, desc, hi]] of rows.entries()) {
      const y = startY + i * step
      c.fillStyle = hi ? accent : '#4a4542'
      c.fillRect(20, y, 376, hi ? 3 : 1.5)
      if (hi) {
        c.fillStyle = '#ffffff12'
        c.fillRect(20, y + 3, 376, step - 5)
      }
      label(c, fl, 30, y + step * 0.56, 25, hi ? '#ffda79' : '#f2c87a', 780, 'left', 62)
      label(c, desc, 96, y + step * 0.56, 16, hi ? '#ffffff' : '#ede7dc', hi ? 680 : 540, 'left', 298)
    }
  })
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return material
}

// Twilight Umeda vista behind panoramic cabin glass during HEP FIVE rides (cabinLayer).
function hepFiveSkylineMat() {
  const map = canvas(1024, 1024, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 1024)
    sky.addColorStop(0, '#0c162e')
    sky.addColorStop(0.32, '#17294a')
    sky.addColorStop(0.62, '#24344e')
    sky.addColorStop(1, '#181c26')
    c.fillStyle = sky
    c.fillRect(0, 0, 1024, 1024)
    // Umeda dusk tower silhouettes & warm evening window grids
    const towers = [
      [40, 290, 140, 520, '#162033'],
      [200, 190, 185, 620, '#1c263b'],
      [415, 250, 170, 560, '#182236'],
      [615, 165, 200, 645, '#1d273c'],
      [840, 280, 150, 530, '#162034'],
    ] as const
    for (const [x, y, w, h, col] of towers) {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
      for (let ry = y + 26; ry < y + h - 40; ry += 28) {
        for (let rx = x + 16; rx < x + w - 22; rx += 26) {
          if ((rx * 7 + ry * 13) % 5 !== 0) {
            c.fillStyle = (rx + ry) % 3 === 0 ? '#ffe0a3aa' : '#9ac7e077'
            c.fillRect(rx, ry, 14, 10)
          }
        }
      }
    }
    // Red Ferris wheel warm rim reflection at top-left
    c.strokeStyle = '#ff364499'
    c.lineWidth = 10
    c.beginPath()
    c.arc(170, 150, 130, 0, pi * 2)
    c.stroke()
    // Warm forecourt Christmas plaza glow below
    const glowGrad = c.createRadialGradient(512, 920, 40, 512, 920, 440)
    glowGrad.addColorStop(0, '#ffd48099')
    glowGrad.addColorStop(1, '#181c2600')
    c.fillStyle = glowGrad
    c.fillRect(0, 720, 1024, 304)
  })
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return material
}

// ============================================================================
// 1. HEP FIVE Twin West Red-Hooded See-Through Glass Lifts (1F–7F)
// ============================================================================
function buildHepFiveGlassBank(scene: T.Scene, mats: MatSet) {
  const led = hallIndicator('1F', true)
  registerIndicatorCleanup(led)

  const w = hepFiveGlassLift.shaft.width // 2.40
  const d = hepFiveGlassLift.shaft.depth // 2.40
  const hw = w / 2 // 1.20
  const hd = d / 2 // 1.20
  const doorHalf = 0.64
  const stdDoorH = 2.24
  const lowDoorH = 1.94
  const stdFrame = liftFrame(doorHalf, stdDoorH, 0.18)
  const lowFrame = liftFrame(doorHalf, lowDoorH, 0.075)
  const hoodCapGeo = new T.CylinderGeometry(1, 1, 1, 20, 1, false, -pi / 2, pi)
  const stdLeafGeo = new T.BoxGeometry(doorHalf - 0.006, stdDoorH - 0.02, 0.038)
  const lowLeafGeo = new T.BoxGeometry(doorHalf - 0.006, lowDoorH - 0.02, 0.038)
  const stdVisionGeo = new T.BoxGeometry(0.18, 1.38, 0.044)
  const lowVisionGeo = new T.BoxGeometry(0.18, 1.12, 0.044)
  const innerLeafGeo = new T.BoxGeometry(doorHalf - 0.008, 2.2, 0.034)
  onResetArt(() => {
    hoodCapGeo.dispose()
    stdLeafGeo.dispose()
    lowLeafGeo.dispose()
    stdVisionGeo.dispose()
    lowVisionGeo.dispose()
    innerLeafGeo.dispose()
  })

  // Shared transparent panoramic shaft enclosure builder for both Car A (active) & Car B (twin)
  function buildGlassShaftEnclosure(
    b: Batch,
    shaftW: number,
    shaftD: number,
    h: number,
    doorH: number,
    isTop: boolean,
  ) {
    const shw = shaftW / 2
    const shd = shaftD / 2
    const post = 0.14
    const pierW = shw - doorHalf - 0.01
    const wallDepth = 0.24
    const wallZ = shd - 0.14 // front face at shd - 0.02, back face at shd - 0.26

    // Front silver aluminum piers & transom (strictly behind liftFrame z = shd - 0.017)
    for (const s of sides) {
      b.block(s * (doorHalf + 0.01 + pierW / 2), h / 2, wallZ, pierW, h, wallDepth, hepSilver, steel)
      // Signature HEP FIVE crimson vertical accent trim proud on outer pier corners
      b.block(s * (shw - 0.026), h / 2, shd - 0.008, 0.048, h - 0.06, 0.024, hepRed, mats.redLacquerMat)
    }
    const transomH = h - (doorH + 0.01)
    if (transomH > 0.04) {
      b.block(0, doorH + 0.01 + transomH / 2, wallZ, doorHalf * 2 - 0.008, transomH, wallDepth, hepSilver, steel)
    }

    // Rear corner structural posts (brushed silver + crimson corner rib)
    for (const s of sides) {
      b.block(s * (shw - post / 2), h / 2, -shd + post / 2, post, h, post, hepSilver, steel)
      b.block(s * (shw - 0.022), h / 2, -shd - 0.008, 0.044, h - 0.06, 0.02, hepRed, mats.redLacquerMat)
    }

    // Transparent panoramic glass side walls (±X) & rear wall (-Z)
    const sideSpan = shaftD - wallDepth - post - 0.04
    const sideMidZ = (shd - wallDepth + (-shd + post)) / 2
    const rearSpan = shaftW - post * 2 - 0.04
    const midY = h * 0.5
    const glassBot = 0.14
    const glassTop = h - 0.13
    const lowH = midY - 0.03 - glassBot
    const hiH = glassTop - (midY + 0.03)

    for (const s of sides) {
      const gx = s * (shw - 0.06)
      b.block(gx, 0.065, sideMidZ, 0.11, 0.12, sideSpan, hepCharcoal, steel)
      b.block(gx, h - 0.06, sideMidZ, 0.11, 0.12, sideSpan, hepRed, mats.redLacquerMat)
      if (lowH > 0.1 && hiH > 0.1) {
        b.block(gx, midY, sideMidZ, 0.056, 0.052, sideSpan - 0.02, hepSilver, steel)
        b.block(gx, glassBot + lowH / 2, sideMidZ, 0.02, lowH - 0.02, sideSpan - 0.04, hepGlassTint, mats.shaftGlass)
        b.block(gx, midY + 0.03 + hiH / 2, sideMidZ, 0.02, hiH - 0.02, sideSpan - 0.04, hepGlassTint, mats.shaftGlass)
      }
      // Hoistway steel guide rails & warm vertical shaft accent LEDs visible through glazing
      b.block(s * (shw - 0.2), h / 2, -0.06, 0.046, h - 0.24, 0.072, 0x767f88, steel)
      b.block(s * (shw - 0.2), h / 2, -shd + 0.24, 0.026, h - 0.34, 0.026, 0xffe4b0, glow)
    }

    const rz = -shd + 0.06
    b.block(0, 0.065, rz, rearSpan, 0.12, 0.11, hepCharcoal, steel)
    b.block(0, h - 0.06, rz, rearSpan, 0.12, 0.11, hepRed, mats.redLacquerMat)
    if (lowH > 0.1 && hiH > 0.1) {
      b.block(0, midY, rz, rearSpan - 0.02, 0.052, 0.056, hepSilver, steel)
      b.block(0, glassBot + lowH / 2, rz, rearSpan - 0.04, lowH - 0.02, 0.02, hepGlassTint, mats.shaftGlass)
      b.block(0, midY + 0.03 + hiH / 2, rz, rearSpan - 0.04, hiH - 0.02, 0.02, hepGlassTint, mats.shaftGlass)
    }

    // 7F (top stop): iconic crimson curved red hood crowning the interior glass shaft!
    if (isTop) {
      b.block(0, h - 0.28, 0, shaftW + 0.06, 0.42, shaftD + 0.06, hepRed, mats.redLacquerMat)
      b.block(0, h - 0.51, shd + 0.02, shaftW - 0.12, 0.04, 0.03, 0xffd7c8, glow)
    }
  }

  // Interior landing portals for ALL 7 floors (1F–7F), each containing both Car A (interactive)
  // and Car B (twin architectural panoramic glass companion shaft right beside Car A at x = +2.60
  // in Car A's local frame, since yaw = five.yaw + PI maps local +X to five -u).
  const twinOffsetX = HEP_FIVE_CAR_A_LOCAL[0] - HEP_FIVE_CAR_B_LOCAL[0] // +2.60 in lift local +X!
  const portals = hepFiveGlassLift.levels.map((y, idx) => {
    const code = liftFloor(hepFiveGlassLift.numbers[idx])
    const h = hepFiveLiftShaftHeight(y)
    const isLow = h < 2.6
    const isTop = y === 26
    const doorH = isLow ? lowDoorH : stdDoorH

    const g = new T.Group()
    g.name = `HEP FIVE Glass lift ${code}`
    g.position.set(hepFiveGlassLift.x, y, hepFiveGlassLift.z)
    g.rotation.y = hepFiveGlassLift.shaft.yaw
    scene.add(g)

    const b = new Batch(g)
    // Car A (active interactive shaft at local x = 0)
    buildGlassShaftEnclosure(b, w, d, h, doorH, isTop)

    // Doorway mitred frame, hall calls & live floor LED
    const callX = 1.0 // centered cleanly on right pier [0.82..1.20]
    if (isLow) {
      lowFrame(b, hd)
      hallCalls(b, callX, hd, hepFiveGlassLift.levels, y)
      // Pier-mounted live LED cleanly above hallCalls (top 1.455) and below door head
      b.block(0.99, 1.72, hd + 0.022, 0.34, 0.16, 0.028, hepCharcoal, steel)
      b.wall(0.99, 1.72, hd + 0.042, 0.3, 0.12, 0, led.material)

      // Compact HEP FIVE crimson header strictly inside [2.04 .. 2.26] (< 2.28 < 2.32 ceiling!)
      const headerMat = umedaFaceMaterial(
        { jp: 'HEP FIVE シースルーEV', en: 'Glass Lift · 1F–7F TAMLO / Ferris Wheel', floor: code, icons: ['elevator'] },
        2.18,
        0.19,
        'hep',
        `HEP FIVE Lift ${code}`,
      )
      b.block(0, 2.15, hd + 0.038, 2.24, 0.22, 0.044, hepDeepRed, mats.redLacquerMat)
      b.wall(0, 2.15, hd + 0.066, 2.18, 0.19, 0, headerMat)
    } else {
      stdFrame(b, hd, led.material)
      hallCalls(b, callX, hd, hepFiveGlassLift.levels, y)
      const headerY = h < 3.4 ? 2.72 : isTop ? 3.12 : 3.04
      const headerH = h < 3.4 ? 0.38 : 0.46
      const headerMat = umedaFaceMaterial(
        {
          jp: isTop ? '7F TAMLO・観覧車 シースルーEV' : 'HEP FIVE シースルーエレベーター',
          en: isTop ? '7F TAMLO & Ferris Wheel · 1F–7F' : 'HEP FIVE Glass Lift · 1F–7F',
          floor: code,
          icons: ['elevator'],
        },
        2.22,
        headerH,
        'hep',
        `HEP FIVE Lift ${code}`,
      )
      b.block(0, headerY, hd + 0.044, 2.3, headerH + 0.07, 0.054, hepDeepRed, mats.redLacquerMat)
      b.wall(0, headerY, hd + 0.078, 2.22, headerH, 0, headerMat)
    }

    const nextY = hepFiveGlassLift.levels[idx + 1]
    if (nextY !== undefined) {
      addShaftCollar(b, {
        cx: 0,
        cz: 0,
        width: w,
        depth: d,
        yLo: h - 0.015,
        yHi: nextY - y - 0.005,
        outset: 0.015,
        thickness: 0.045,
        wallColor: 0xffffff,
        accentColor: hepRed,
        wallMaterial: mats.retail.darkCharcoalFrame,
      })
    }

    addTactilePad(b, hd, hepFiveGlassLift.shaft.approach, mats.jr.tactilePbr)
    b.finish(105)

    // Twin Companion Car B architectural glass shaft (at local x = +2.60)
    const twinG = new T.Group()
    twinG.position.set(twinOffsetX, 0, 0)
    g.add(twinG)
    const tb = new Batch(twinG)
    const tw = hepFiveTwinCompanion.width // 2.20
    const thw = tw / 2 // 1.10
    buildGlassShaftEnclosure(tb, tw, d, h, doorH, isTop)
    if (nextY !== undefined) {
      addShaftCollar(tb, {
        cx: 0,
        cz: 0,
        width: tw,
        depth: d,
        yLo: h - 0.015,
        yHi: nextY - y - 0.005,
        outset: 0.015,
        thickness: 0.045,
        wallColor: 0xffffff,
        accentColor: hepRed,
        wallMaterial: mats.retail.darkCharcoalFrame,
      })
    }
    if (isLow) lowFrame(tb, hd)
    else stdFrame(tb, hd)
    // Closed brushed-silver glass-vision doors on architectural twin Car B
    for (const s of sides) {
      tb.block(s * (doorHalf * 0.5), doorH / 2 + 0.01, hd - 0.32, doorHalf - 0.012, doorH - 0.02, 0.036, 0xc4c9cf, mats.hepDoorMat)
      tb.block(s * (doorHalf * 0.5 - 0.12), doorH / 2 + 0.12, hd - 0.3, 0.16, isLow ? 1.06 : 1.32, 0.012, hepGlassTint, mats.shaftGlass)
    }
    // Red twin-shaft architectural banner matching Car A
    const twinHeaderY = isLow ? 2.15 : h < 3.4 ? 2.72 : isTop ? 3.12 : 3.04
    const twinHeaderH = isLow ? 0.19 : h < 3.4 ? 0.38 : 0.46
    const twinMat = umedaFaceMaterial(
      { jp: 'シースルーEV · 2号機', en: 'Panoramic Lift #2 · 1F–7F', floor: code, icons: ['elevator'] },
      tw - 0.18,
      twinHeaderH,
      'hep',
      `HEP FIVE Twin ${code}`,
    )
    tb.block(0, twinHeaderY, hd + 0.044, tw - 0.1, twinHeaderH + (isLow ? 0.03 : 0.07), 0.048, hepDeepRed, mats.redLacquerMat)
    tb.wall(0, twinHeaderY, hd + 0.074, tw - 0.18, twinHeaderH, 0, twinMat)
    // Connecting red overhead frieze bar tying the twin glass shafts cleanly together across the 0.30 m gap
    tb.block(-thw - 0.15, isLow ? h - 0.08 : h - 0.16, hd - 0.12, 0.28, isLow ? 0.12 : 0.22, 0.24, hepRed, mats.redLacquerMat)
    tb.finish(105)

    // Animated sliding landing door leaves on Car A (tucked strictly behind front piers at z = hd - 0.32)
    const closedX = doorHalf * 0.5
    const leafGeo = isLow ? lowLeafGeo : stdLeafGeo
    const visionGeo = isLow ? lowVisionGeo : stdVisionGeo
    const leaves = sides.map((s) => {
      const lg = new T.Group()
      lg.add(new T.Mesh(leafGeo, mats.hepDoorMat))
      const glassStrip = new T.Mesh(visionGeo, mats.shaftGlass)
      glassStrip.position.set(-s * 0.14, isLow ? 0.12 : 0.2, 0)
      lg.add(glassStrip)
      lg.position.set(s * closedX, doorH / 2 + 0.01, hd - 0.32)
      g.add(lg)
      return lg
    })

    return {
      g,
      y,
      slide(open: number) {
        const q = closedX + Math.max(0, Math.min(1, open)) * 0.58
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  // Iconic Exterior Twin Red-Hooded See-Through Glass Panoramic Shafts on HEP FIVE West Facade
  // Anchored cleanly in five's frame at u = -10.20 (Car A) & u = -12.80 (Car B),
  // v ∈ [+0.54, +2.36], y ∈ [5.12, 31.60] — strictly proud of hep.ts facade (v <= 0.48)
  // and strictly above the 1F canopy (y = 4.80) so ZERO collision & ZERO Z-fighting!
  const extGroup = new T.Group()
  extGroup.name = 'HEP FIVE twin exterior red-hooded glass shafts'
  extGroup.position.set(five.x, 0, five.z)
  extGroup.rotation.y = five.yaw
  scene.add(extGroup)

  const eb = new Batch(extGroup)
  const extBotY = 5.14
  const extGlassTopY = 26.8
  const extHoodTopY = 31.55
  const extGlassH = extGlassTopY - extBotY // 21.66 m
  const extHoodH = extHoodTopY - extGlassTopY // 4.75 m
  const extBackV = 0.56
  const extMidV = 1.38
  const extFrontV = 2.18

  for (const shaftU of [HEP_FIVE_CAR_A_LOCAL[0], HEP_FIVE_CAR_B_LOCAL[0]]) {
    const sw = 2.16
    const shw = sw / 2
    // Brushed crimson-red base skirt anchoring cleanly above 1F canopy cornice (y = 5.14..5.54)
    eb.block(shaftU, extBotY + 0.2, extMidV, sw + 0.08, 0.38, 1.66, hepRed, mats.redLacquerMat)
    // Back silver spine & structural vertical mullions facing the west facade (strictly inside side mullions)
    eb.block(
      shaftU,
      extBotY + 0.42 + (extGlassH - 0.46) / 2,
      extBackV + 0.07,
      sw - 0.24,
      extGlassH - 0.46,
      0.12,
      hepCharcoal,
      steel,
    )
    for (const s of sides) {
      // Side & front vertical silver mullions framing the see-through glass bay
      eb.block(shaftU + s * (shw - 0.05), extBotY + extGlassH / 2, extBackV + 0.18, 0.1, extGlassH, 0.12, hepSilver, steel)
      eb.block(shaftU + s * (shw - 0.05), extBotY + extGlassH / 2, extFrontV - 0.22, 0.09, extGlassH, 0.09, hepSilver, steel)
      eb.block(shaftU + s * 0.44, extBotY + extGlassH / 2, extFrontV, 0.075, extGlassH, 0.075, hepSilver, steel)
      // Side transparent glass panels
      eb.block(shaftU + s * (shw - 0.05), extBotY + extGlassH / 2, extMidV, 0.024, extGlassH - 0.5, 1.32, hepGlassTint, mats.exteriorGlass)
      // Warm interior guide rails & vertical evening light ribs visible from forecourt
      eb.block(shaftU + s * 0.72, extBotY + extGlassH / 2, extBackV + 0.36, 0.055, extGlassH - 0.6, 0.07, 0x89929c, steel)
      eb.block(shaftU + s * 0.88, extBotY + extGlassH / 2, extBackV + 0.28, 0.032, extGlassH - 0.8, 0.032, 0xffe4b0, glow)
    }
    // Front transparent glass bays (3 crisp panels)
    eb.block(shaftU, extBotY + extGlassH / 2, extFrontV - 0.02, 0.82, extGlassH - 0.5, 0.024, hepGlassTint, mats.exteriorGlass)
    for (const s of sides) {
      eb.block(shaftU + s * 0.76, extBotY + extGlassH / 2, extFrontV - 0.12, 0.56, extGlassH - 0.5, 0.024, hepGlassTint, mats.exteriorGlass, -s * 0.32)
    }
    // Horizontal silver floor-band ring beams across each served storey (2F–7F)
    for (const fy of [6.0, 9.0, 12.0, 15.0, 18.0, 22.0, 26.0]) {
      eb.block(shaftU, fy, extMidV, sw + 0.06, 0.14, 1.66, hepSilver, steel)
    }
    // Iconic HEP FIVE curved bright-red top hood (y = 26.8..31.55) matching 1f_hep_five_osakainfo_01.jpg!
    eb.block(shaftU, extGlassTopY + extHoodH / 2, extBackV + 0.62, sw + 0.06, extHoodH, 1.18, hepRed, mats.redLacquerMat)
    // Rounded cylindrical red front nose cap
    eb.block(
      shaftU,
      extGlassTopY + extHoodH / 2,
      extBackV + 1.18,
      shw + 0.03,
      extHoodH,
      0.92,
      hepRed,
      mats.redLacquerMat,
      0,
      0,
      0,
      hoodCapGeo,
    )
    // Subtle luminous red accent collar & dark machinery louvre recess at top crown
    eb.block(shaftU, extGlassTopY + 0.14, extFrontV + 0.04, sw - 0.24, 0.1, 0.06, 0xff5a4e, glow)
    eb.block(shaftU, extHoodTopY - 0.14, extMidV, sw + 0.12, 0.18, 1.72, hepDeepRed, mats.redLacquerMat)
  }
  eb.finish(320)

  // Illuminated exterior panoramic glass car shells inside the twin west facade shafts
  function buildExteriorCar(shaftU: number, initY: number, name: string) {
    const cg = new T.Group()
    cg.name = name
    cg.userData.dynamicMotion = true
    cg.position.set(shaftU, initY, extMidV + 0.04)
    extGroup.add(cg)
    const cb = new Batch(cg)
    // Crimson lower & upper curved cowls + warm glowing cabin interior visible from outside at dusk
    cb.block(0, 0.22, 0, 1.76, 0.42, 1.14, hepRed, mats.redLacquerMat)
    cb.block(0, 2.52, 0, 1.76, 0.36, 1.14, hepRed, mats.redLacquerMat)
    cb.block(0, 2.26, 0.06, 1.48, 0.08, 0.94, 0xfff0cc, glow)
    cb.block(0, 1.36, -0.34, 1.54, 1.72, 0.08, 0xffe4ad, glow)
    cb.block(0, 1.36, 0.48, 1.56, 1.72, 0.04, ARCH_GLASS_COLOR, mats.exteriorGlass)
    for (const s of sides) {
      cb.block(s * 0.78, 1.36, 0.08, 0.06, 1.82, 0.96, hepSilver, steel)
    }
    cb.finish(320)
    return cg
  }
  const extCarA = buildExteriorCar(HEP_FIVE_CAR_A_LOCAL[0], 12.0, 'HEP FIVE exterior glass car A')
  buildExteriorCar(HEP_FIVE_CAR_B_LOCAL[0], 22.0, 'HEP FIVE exterior glass car B')

  // Interactive panoramic glass cabin (cabinLayer)
  const cabinG = new T.Group()
  cabinG.name = 'HEP FIVE Panoramic Glass lift cabin'
  cabinG.visible = false
  cabinG.position.set(hepFiveGlassLift.x, 34.0, hepFiveGlassLift.z)
  cabinG.rotation.y = hepFiveGlassLift.shaft.yaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.02
  const cd = 2.02
  const ch = 2.48
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, -0.03, 0, cw, 0.06, cd, 0x767a80, mats.jr.flamedGranite)
  cb.block(0, 0.012, chd - 0.06, cw - 0.08, 0.016, 0.12, hepSilver, steel)
  cb.block(0, ch + 0.03, 0, cw, 0.06, cd, hepDeepRed, mats.redLacquerMat)
  for (const s of sides) {
    cb.block(s * 0.46, ch - 0.014, 0, 0.62, 0.02, cd - 0.36, 0xfff3dc, glow)
  }

  // Panoramic rear (-Z) observation glass showing twilight Umeda skyline
  cb.block(0, 0.22, -chd + 0.04, cw - 0.08, 0.4, 0.06, hepRed, mats.redLacquerMat)
  cb.block(0, ch - 0.11, -chd + 0.04, cw - 0.08, 0.18, 0.06, hepRed, mats.redLacquerMat)
  cb.wall(0, 1.38, -chd + 0.014, cw - 0.12, 1.88, 0, hepFiveSkylineMat())
  cb.block(0, 1.38, -chd + 0.042, cw - 0.14, 1.86, 0.02, hepGlassTint, mats.cabinGlass)
  cb.pipe(-chw + 0.16, 0.9, -chd + 0.12, chw - 0.16, 0.9, -chd + 0.12, 0.038, hepSilver, steel)

  // Side walls (±X) with brushed silver lower dado, glass view strip & chrome handrails
  for (const s of sides) {
    cb.block(s * (chw + 0.026), ch / 2, 0, 0.052, ch - 0.02, cd - 0.04, hepCharcoal, steel)
    cb.block(s * (chw - 0.008), 0.36, 0, 0.024, 0.68, cd - 0.14, hepRed, mats.redLacquerMat)
    cb.pipe(s * (chw - 0.075), 0.9, -chd + 0.22, s * (chw - 0.075), 0.9, chd - 0.22, 0.036, hepSilver, steel)
    cb.block(s * (chw - 0.18), ch / 2, chd - 0.035, 0.34, ch - 0.04, 0.06, hepSilver, steel)
  }
  cb.block(0, ch - 0.11, chd - 0.035, cw - 0.06, 0.2, 0.07, hepCharcoal, steel)
  cb.wall(0, ch - 0.11, chd - 0.078, 0.44, 0.16, pi, led.material)

  // Right-wall Car Operating Panel (7 stops + bilingual HEP FIVE 1F–7F directory)
  cb.block(chw - 0.022, 1.24, 0.48, 0.036, 0.98, 0.3, hepCharcoal, steel)
  const btnY = (idx: number) => 0.84 + idx * 0.118
  for (let i = 0; i < hepFiveGlassLift.levels.length; i++) {
    cb.block(chw - 0.044, btnY(i), 0.48, 0.014, 0.064, 0.12, 0xadb4bc, steel)
  }
  cb.wall(
    chw - 0.026,
    1.46,
    -0.24,
    0.72,
    0.78,
    -pi / 2,
    directoryMat('HEP FIVE', 'シースルーEV · 1F–7F', '#1c1b1e', '#e01229', [
      ['7F', 'TAMLO Dining · Ferris Wheel', true],
      ['6F', 'Munyugurumi Patio · Whale View'],
      ['5F', 'Chikashitsu + · Street Fashion'],
      ['4F', 'Lattice · niko and ...'],
      ['3F', 'RAY CASSIN · BEIDELLI'],
      ['2F', 'SUPER SPINNS · EMODA'],
      ['1F', 'Red Whale Atrium · BEAMS STREET'],
    ]),
  )
  cb.finish()

  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xff5a5a, toneMapped: false })
  activeBtnMat.userData.reactive = 0.8
  const activeBtnGeo = new T.BoxGeometry(0.018, 0.072, 0.132)
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
  })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.userData.reactive = 0.8
  activeBtn.visible = false
  cabinG.add(activeBtn)

  const innerClosedX = doorHalf * 0.5
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerLeafGeo, mats.hepDoorMat)
    m.position.set(s * innerClosedX, 1.12, chd - 0.062)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - hepFiveGlassLift.x, p.z - hepFiveGlassLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    extGroup.visible = dist < 320 && p.y > -2.5
    for (const { g, y, slide } of portals) {
      g.visible = (dist < 105 && Math.abs(p.y - y) < (y === 12 || y === 15 ? 4.2 : 7.5)) || !!ride
      slide(docked && ride.y === y ? open : 0)
    }

    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(hepFiveGlassLift.x, 34.0, hepFiveGlassLift.z)
      extCarA.position.y = 12.0
      if (dist < 44) {
        const nearest = hepFiveGlassLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(hepFiveGlassLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(hepFiveGlassLift.numbers[nearest]), 0)
      }
      return
    }
    const dir = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(hepFiveGlassLift.x, ride.y, hepFiveGlassLift.z)
    extCarA.position.y = T.MathUtils.clamp(ride.y, 6.0, 26.0)
    const q = innerClosedX + Math.max(0, Math.min(1, open)) * 0.56
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
    const toIdx = hepFiveGlassLift.levels.indexOf(ride.to)
    activeBtn.visible = ride.y !== ride.to && toIdx >= 0
    if (toIdx >= 0) activeBtn.position.set(chw - 0.048, btnY(toIdx), 0.48)
  }
}

// ============================================================================
// 2 & 3. Architectural Bank Builder for HEP NAVIO (B1–5F) & NU Chayamachi (B1–6F)
// ============================================================================
type ArchitecturalBankSpec = {
  readonly lift: EastLandmarkLift
  readonly heightOf: (y: number) => number
  readonly idleParkY: number
  readonly theme: SignThemeId
  readonly jpHeader: string
  readonly enHeader: string
  readonly sideJp: string
  readonly sideEn: string
  readonly dirTitle: string
  readonly dirSubtitle: string
  readonly dirBg: string
  readonly dirAccent: string
  readonly dirRows: readonly [string, string, boolean?][]
  readonly wallColor: number
  readonly wallMaterial: T.Material
  readonly pierTrimColor: number
  readonly accentColor: number
  readonly floorColor: number
  readonly ceilingColor: number
  readonly doorMat: T.Material
  readonly style: 'navio' | 'nu'
}

function buildArchitecturalBank(scene: T.Scene, mats: MatSet, spec: ArchitecturalBankSpec) {
  const { lift, heightOf } = spec
  const led = hallIndicator('1F', true)
  registerIndicatorCleanup(led)

  const w = lift.shaft.width // 2.60
  const d = lift.shaft.depth // 2.60
  const hw = w / 2 // 1.30
  const hd = d / 2 // 1.30
  const doorHalf = 0.68
  const stdDoorH = 2.28
  const lowDoorH = 1.94
  const stdFrame = liftFrame(doorHalf, stdDoorH, 0.2)
  const lowFrame = liftFrame(doorHalf, lowDoorH, 0.075)
  const stdLeafGeo = new T.BoxGeometry(doorHalf - 0.006, stdDoorH - 0.02, 0.04)
  const lowLeafGeo = new T.BoxGeometry(doorHalf - 0.006, lowDoorH - 0.02, 0.04)
  const innerLeafGeo = new T.BoxGeometry(doorHalf - 0.008, 2.24, 0.036)
  onResetArt(() => {
    stdLeafGeo.dispose()
    lowLeafGeo.dispose()
    innerLeafGeo.dispose()
  })

  const portals = lift.levels.map((y, idx) => {
    const code = liftFloor(lift.numbers[idx])
    const h = heightOf(y)
    const isLow = h < 2.6
    const doorH = isLow ? lowDoorH : stdDoorH

    const g = new T.Group()
    g.name = `${lift.id} lift ${code}`
    g.position.set(lift.x, y, lift.z)
    g.rotation.y = lift.shaft.yaw
    scene.add(g)

    const b = new Batch(g)
    const pierW = hw - doorHalf - 0.01 // 0.61
    const wallDepth = 0.24
    const wallZ = hd - 0.14 // front face at hd - 0.02, back face at hd - 0.26

    // Front piers & transom strictly behind liftFrame (hd - 0.017)
    for (const s of sides) {
      b.block(s * (doorHalf + 0.01 + pierW / 2), h / 2, wallZ, pierW, h, wallDepth, spec.wallColor, spec.wallMaterial)
      if (spec.style === 'navio') {
        // Hankyu Men's Osaka dark-bronze vertically fluted outer pier ribs + champagne vertical cove
        for (const off of [0.05, 0.11, 0.17]) {
          b.block(s * (hw - off), h / 2, hd - 0.004, 0.03, h - 0.14, 0.024, navioFlutedBronze, steel)
        }
        b.block(s * (doorHalf + 0.22), doorH / 2 + 0.02, hd - 0.006, 0.024, doorH - 0.12, 0.018, navioChampagne, steel)
      } else {
        // NU Chayamachi signature oxidized-copper architectural louver fins on outer piers
        for (const off of [0.045, 0.11, 0.175]) {
          b.block(
            s * (hw - off),
            h / 2,
            hd - 0.002,
            0.034,
            h - 0.12,
            0.036,
            off === 0.11 ? nuDeepCopper : nuCopper,
            steel,
          )
        }
        b.block(s * (doorHalf + 0.22), doorH / 2 + 0.02, hd - 0.006, 0.022, doorH - 0.12, 0.016, nuCopper, steel)
      }
    }
    const transomH = h - (doorH + 0.01)
    if (transomH > 0.04) {
      b.block(0, doorH + 0.01 + transomH / 2, wallZ, doorHalf * 2 - 0.008, transomH, wallDepth, spec.wallColor, spec.wallMaterial)
    }

    // Side walls (±X) & rear wall (-Z) strictly disjoint from front piers (z ∈ [1.04, 1.28]) & rear wall (z ∈ [-1.30, -1.06])
    const sideD = d - wallDepth * 2 - 0.06
    const sideMidZ = -0.01
    const ribBot = 0.22
    const ribTop = isLow ? h - 0.08 : h - 0.26
    const ribH = Math.max(0.2, ribTop - ribBot)
    for (const s of sides) {
      b.block(s * (hw - wallDepth / 2), h / 2, sideMidZ, wallDepth, h, sideD, spec.wallColor, spec.wallMaterial)
      b.block(s * (hw + 0.014), 0.1, sideMidZ, 0.022, 0.18, sideD - 0.08, spec.pierTrimColor, steel)
      if (!isLow) {
        b.block(s * (hw + 0.014), h - 0.14, sideMidZ, 0.022, 0.16, sideD - 0.08, spec.accentColor, steel)
      }
      // Subtle architectural vertical louver / fluted ribs strictly between plinth and crown cornice
      for (const rz of [-0.64, 0, 0.64]) {
        b.block(s * (hw + 0.018), ribBot + ribH / 2, rz + sideMidZ, 0.024, ribH, 0.052, spec.pierTrimColor, steel)
      }
    }
    b.block(0, h / 2, -hd + wallDepth / 2, w - 0.02, h, wallDepth, spec.wallColor, spec.wallMaterial)
    b.block(0, 0.1, -hd - 0.012, w - 0.14, 0.18, 0.022, spec.pierTrimColor, steel)
    // Dark hoistway interior back wall strictly behind door pocket
    b.block(0, h / 2, -hd + wallDepth + 0.04, w - 0.56, h - 0.14, 0.05, 0xffffff, mats.retail.darkCharcoalFrame)

    const nextY = lift.levels[idx + 1]
    if (nextY !== undefined) {
      addShaftCollar(b, {
        cx: 0,
        cz: 0,
        width: w,
        depth: d,
        yLo: h - 0.015,
        yHi: nextY - y - 0.005,
        outset: 0.015,
        thickness: 0.045,
        wallColor: 0xffffff,
        accentColor: spec.accentColor,
        wallMaterial: mats.retail.darkCharcoalFrame,
      })
    }

    if (!isLow) {
      // Crown cornice & warm indirect lobby soffit glow strip
      b.block(0, h - 0.12, hd + 0.012, w - 0.12, 0.14, 0.024, spec.accentColor, steel)
      b.block(0, h - 0.04, hd + 0.26, w - 0.24, 0.028, 0.1, warm, glow)
    }

    // Doorway mitred stainless return, wheelchair hall calls & live smoked-glass LED
    const callX = 1.07
    if (isLow) {
      lowFrame(b, hd)
      hallCalls(b, callX, hd, lift.levels, y)
      b.block(1.06, 1.72, hd + 0.022, 0.36, 0.16, 0.028, spec.pierTrimColor, steel)
      b.wall(1.06, 1.72, hd + 0.042, 0.32, 0.12, 0, led.material)

      const headerMat = umedaFaceMaterial(
        { jp: spec.jpHeader, en: spec.enHeader, floor: code, icons: ['elevator'] },
        2.34,
        0.19,
        spec.theme,
        `${lift.id} header ${code}`,
      )
      b.block(0, 2.15, hd + 0.038, 2.4, 0.22, 0.044, spec.pierTrimColor, steel)
      b.wall(0, 2.15, hd + 0.066, 2.34, 0.19, 0, headerMat)
    } else {
      stdFrame(b, hd, led.material)
      hallCalls(b, callX, hd, lift.levels, y)
      const headerH = h < 3.4 ? 0.38 : 0.48
      const headerY = h < 3.4 ? 2.75 : h < 3.8 ? 2.94 : 3.16
      const headerMat = umedaFaceMaterial(
        { jp: spec.jpHeader, en: spec.enHeader, floor: code, icons: ['elevator'] },
        2.36,
        headerH,
        spec.theme,
        `${lift.id} header ${code}`,
      )
      b.block(0, headerY, hd + 0.044, 2.44, headerH + 0.07, 0.054, spec.pierTrimColor, steel)
      b.wall(0, headerY, hd + 0.078, 2.36, headerH, 0, headerMat)

      // Corridor-visible side plaques on tall floors (B1, 1F, 2F, 6F)
      if (h >= 3.45) {
        const sideMat = umedaFaceMaterial(
          { jp: spec.sideJp, en: spec.sideEn, floor: code, icons: ['elevator'] },
          1.96,
          0.38,
          spec.theme,
          `${lift.id} side ${code}`,
        )
        b.wall(hw + 0.036, Math.min(h - 0.56, 3.04), 0, 1.96, 0.38, pi / 2, sideMat)
        b.wall(-hw - 0.036, Math.min(h - 0.56, 3.04), 0, 1.96, 0.38, -pi / 2, sideMat)
      }
    }

    addTactilePad(b, hd, lift.shaft.approach, mats.jr.tactilePbr)
    b.finish(105)

    // Animated sliding landing doors tucked cleanly behind front piers at z = hd - 0.32
    const closedX = doorHalf * 0.5
    const leafGeo = isLow ? lowLeafGeo : stdLeafGeo
    const leaves = sides.map((s) => {
      const m = new T.Mesh(leafGeo, spec.doorMat)
      m.position.set(s * closedX, doorH / 2 + 0.01, hd - 0.32)
      g.add(m)
      return m
    })

    return {
      g,
      y,
      slide(open: number) {
        const q = closedX + Math.max(0, Math.min(1, open)) * 0.62
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  // Cabin (cabinLayer) parked cleanly out of all walkable storeys when idle
  const cabinG = new T.Group()
  cabinG.name = `${lift.id} lift cabin`
  cabinG.visible = false
  cabinG.position.set(lift.x, spec.idleParkY, lift.z)
  cabinG.rotation.y = lift.shaft.yaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.16
  const cd = 2.16
  const ch = 2.52
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, -0.03, 0, cw, 0.06, cd, spec.floorColor, mats.jr.flamedGranite)
  cb.block(0, 0.012, chd - 0.06, cw - 0.08, 0.016, 0.12, spec.accentColor, steel)
  cb.block(0, ch + 0.03, 0, cw, 0.06, cd, spec.ceilingColor, steel)
  // Luminous architectural coffered ceiling panels
  for (const sx of [-0.48, 0.48]) {
    for (const sz of [-0.48, 0.48]) {
      cb.block(sx, ch - 0.014, sz, 0.7, 0.02, 0.7, 0xfff3dd, glow)
    }
  }
  // Rear wall (-Z): warm stone/charcoal with full-width framed mirror & tubular handrail
  cb.block(0, ch / 2, -chd + 0.035, cw - 0.04, ch - 0.04, 0.06, spec.wallColor, spec.wallMaterial)
  cb.block(0, 1.44, -chd + 0.074, cw - 0.36, 1.24, 0.016, 0x9aa4ab, steel)
  cb.pipe(-chw + 0.18, 0.9, -chd + 0.13, chw - 0.18, 0.9, -chd + 0.13, 0.038, spec.accentColor, steel)

  // Side walls (±X) with lower dado, signature accent ribs & handrails
  for (const s of sides) {
    cb.block(s * (chw + 0.026), ch / 2, 0, 0.052, ch - 0.02, cd - 0.04, spec.wallColor, spec.wallMaterial)
    cb.block(s * (chw - 0.008), 0.38, 0, 0.024, 0.72, cd - 0.14, spec.pierTrimColor, steel)
    cb.pipe(s * (chw - 0.078), 0.9, -chd + 0.24, s * (chw - 0.078), 0.9, chd - 0.24, 0.038, spec.accentColor, steel)
    cb.block(s * (chw - 0.18), ch / 2, chd - 0.035, 0.34, ch - 0.04, 0.06, spec.pierTrimColor, steel)
  }
  cb.block(0, ch - 0.11, chd - 0.035, cw - 0.06, 0.2, 0.07, spec.ceilingColor, steel)
  cb.wall(0, ch - 0.11, chd - 0.078, 0.44, 0.16, pi, led.material)

  // Right-wall Car Operating Panel + bilingual floor directory
  cb.block(chw - 0.022, 1.24, 0.52, 0.036, 0.98, 0.3, spec.ceilingColor, steel)
  const btnStep = Math.min(0.125, 0.78 / Math.max(1, lift.levels.length))
  const btnY = (idx: number) => 0.84 + idx * btnStep
  for (let i = 0; i < lift.levels.length; i++) {
    cb.block(chw - 0.044, btnY(i), 0.52, 0.014, 0.062, 0.12, 0xb0a99d, steel)
  }
  cb.wall(
    chw - 0.026,
    1.46,
    -0.22,
    0.76,
    0.82,
    -pi / 2,
    directoryMat(spec.dirTitle, spec.dirSubtitle, spec.dirBg, spec.dirAccent, spec.dirRows),
  )
  cb.finish()

  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffd770, toneMapped: false })
  activeBtnMat.userData.reactive = 0.8
  const activeBtnGeo = new T.BoxGeometry(0.018, 0.07, 0.132)
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
  })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.userData.reactive = 0.8
  activeBtn.visible = false
  cabinG.add(activeBtn)

  const innerClosedX = doorHalf * 0.5
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerLeafGeo, spec.doorMat)
    m.position.set(s * innerClosedX, 1.14, chd - 0.064)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - lift.x, p.z - lift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = (dist < 105 && Math.abs(p.y - y) < (y === 12 || y === 15 ? 4.2 : 7.5)) || !!ride
      slide(docked && ride.y === y ? open : 0)
    }

    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(lift.x, spec.idleParkY, lift.z)
      if (dist < 44) {
        const nearest = lift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(lift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(lift.numbers[nearest]), 0)
      }
      return
    }
    const dir = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(lift.x, ride.y, lift.z)
    const q = innerClosedX + Math.max(0, Math.min(1, open)) * 0.6
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
    const toIdx = lift.levels.indexOf(ride.to)
    activeBtn.visible = ride.y !== ride.to && toIdx >= 0
    if (toIdx >= 0) activeBtn.position.set(chw - 0.048, btnY(toIdx), 0.52)
  }
}

export function eastLandmarkLiftArt(scene: T.Scene) {
  const mats = createDisposableMaterials()
  const hepFive = buildHepFiveGlassBank(scene, mats)
  const hepNavio = buildArchitecturalBank(scene, mats, {
    lift: hepNavioLift,
    heightOf: hepNavioLiftShaftHeight,
    idleParkY: 28.0,
    theme: 'hankyuDept',
    jpHeader: '阪急メンズ大阪 エレベーター',
    enHeader: "HANKYU MEN'S OSAKA · B1–5F",
    sideJp: 'EV エレベーター',
    sideEn: "Hankyu Men's · B1–5F",
    dirTitle: "HANKYU MEN'S OSAKA",
    dirSubtitle: 'HEP NAVIO · B1–5F',
    dirBg: '#1c1816',
    dirAccent: '#c8ab78',
    dirRows: [
      ['5F', 'GARAGE D.EDIT · Tax Refund', true],
      ['4F', 'Classic Suiting · LONDON TEA ROOM'],
      ['3F', 'Tailoring · JIMMY CHOO CAFÉ', true],
      ['2F', 'International Luxury Boutiques'],
      ['1F', 'Luxury Flagships · STAGE 1'],
      ['B1', "Men's Beauty · Whity Link"],
    ],
    wallColor: navioLimestone,
    wallMaterial: mats.retail.champagneLimestone,
    pierTrimColor: navioDarkBronze,
    accentColor: navioChampagne,
    floorColor: navioMarble,
    ceilingColor: navioDarkBronze,
    doorMat: mats.navioDoorMat,
    style: 'navio',
  })
  const nuChayamachi = buildArchitecturalBank(scene, mats, {
    lift: nuChayamachiLift,
    heightOf: nuChayamachiLiftShaftHeight,
    idleParkY: 32.0,
    theme: 'lucua',
    jpHeader: 'NU茶屋町 エレベーター',
    enHeader: 'NU CHAYAMACHI · B1–6F',
    sideJp: 'EV エレベーター',
    sideEn: 'NU Chayamachi · B1–6F',
    dirTitle: 'NU CHAYAMACHI',
    dirSubtitle: 'NU茶屋町 · B1–6F',
    dirBg: '#191a1d',
    dirAccent: '#b86844',
    dirRows: [
      ['6F', 'TOWER RECORDS · CAFE', true],
      ['5F', 'Murasaki Sports · Ishibashi Music'],
      ['4F', 'TOWER VINYL · GiGO', true],
      ['3F', 'Animate Umeda · Gratte', true],
      ['2F', 'BIG TIME · FRAPBOIS'],
      ['1F', 'Corridor Plaza · Onitsuka Tiger'],
      ['B1', 'FEELCYCLE · jump one · Clinics'],
    ],
    wallColor: nuStone,
    wallMaterial: mats.retail.travertine,
    pierTrimColor: nuCharcoal,
    accentColor: nuBronzeRail,
    floorColor: 0x6f737b,
    ceilingColor: nuCharcoal,
    doorMat: mats.nuDoorMat,
    style: 'nu',
  })

  return (time: number, p: Pos, ride?: LiftRide) => {
    hepFive(time, p, ride?.lift === hepFiveGlassLift ? ride : undefined)
    hepNavio(time, p, ride?.lift === hepNavioLift ? ride : undefined)
    nuChayamachi(time, p, ride?.lift === nuChayamachiLift ? ride : undefined)
  }
}
