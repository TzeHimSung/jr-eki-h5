import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { hallCalls, hallIndicator, liftFrame } from './liftLandingArt.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { ARCH_GLASS_COLOR, archGlass, frostedBandMat } from '../station/portalKit.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import {
  UNDERGROUND_LIFT_1F_HEIGHT,
  UNDERGROUND_LIFT_B1_HEIGHT,
  undergroundPublicLifts,
  type UndergroundPublicLift,
} from './undergroundPublicLiftLayout.ts'

const pi = Math.PI
const sides = [-1, 1] as const

// Palette tokens harmonizing Whity Umeda (warm travertine + cobalt) &
// DIAMOR Osaka (Italian limestone + dark bronze + champagne gold)
const darkBronze = 0x262320
const deepBronze = 0x1c1a18
const bronzeMullion = 0x35312c
const champagne = 0xc5a874
const whityCobalt = 0x0078ba
const darkGranite = 0x2b2c30
const cabinFloor = 0x34312e

const doorHalf = 0.68
const doorH = 2.3
const frameWidth = 0.22
const portalFrame = liftFrame(doorHalf, doorH, frameWidth)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)

const whityDoorMat = new T.MeshStandardMaterial({
  color: 0xb4bbc2,
  roughness: 0.28,
  metalness: 0.8,
  emissive: 0x25282c,
  emissiveIntensity: 0.22,
  side: T.FrontSide,
})

const diamorDoorMat = new T.MeshStandardMaterial({
  color: 0xb59f82,
  roughness: 0.3,
  metalness: 0.76,
  emissive: 0x2c241b,
  emissiveIntensity: 0.22,
  side: T.FrontSide,
})

const leafGeo = new T.BoxGeometry(doorHalf - 0.004, doorH - 0.02, 0.04)
const visionGeo = new T.BoxGeometry(0.18, 1.38, 0.046)
const innerLeafGeo = new T.BoxGeometry(doorHalf - 0.008, doorH - 0.04, 0.036)

function addTactilePad(b: Batch, hd: number, approach: number) {
  const { tactilePbr } = jrPbr()
  const padZ = hd + approach
  b.block(0, 0.014, padZ, 1.56, 0.022, 0.4, 0xe1aa30, tactilePbr)
  for (let i = -7; i <= 7; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.092, 0.031, padZ + j * 0.076, 0.028, 0.012, 0.028, 0xffdd51, tactilePbr)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.013, hd + approach * 0.5, 0.03, 0.018, Math.max(0.24, approach - 0.42), 0xf4bb42, tactilePbr)
  }
}

function cabinDirectoryMat(lift: UndergroundPublicLift) {
  const isWhity = lift.district === 'whity'
  const accent = isWhity ? '#0078ba' : '#bfa46d'
  const title = isWhity ? 'WHITY UMEDA · EV #7' : `DIAMOR OSAKA · ${lift.ref}`
  const subtitle = isWhity ? '泉の広場 地上エレベーター' : `ディアモール大阪 ${lift.ref} (${lift.hours})`
  const rows: readonly [string, string][] =
    lift.id === 'whityIzumi'
      ? [
          ['1F', '扇町通・新御堂筋 地上歩道'],
          ['B1', '泉の広場・NOMOKA・M-13/14'],
        ]
      : lift.id === 'diamorEv1'
        ? [
            ['1F', '大阪駅前 地上歩道 (E-13/17)'],
            ['B1', 'バラエティ×ファッショナブル'],
          ]
        : lift.id === 'diamorEv3'
          ? [
              ['1F', '大阪駅前第2ビル 北側歩道'],
              ['B1', 'ファッショナブル南・D-52'],
            ]
          : [
              ['1F', '御堂筋・駅前第3/4ビル歩道'],
              ['B1', '東翼レストラン・地下街交番'],
            ]

  const map = canvas(384, 340, (c) => {
    c.fillStyle = '#1b1a19'
    c.fillRect(0, 0, 384, 340)
    c.fillStyle = accent
    c.fillRect(0, 0, 384, 10)
    label(c, title, 192, 46, 24, '#f0e2c6', 740, 'center', 350)
    label(c, subtitle, 192, 80, 19, '#fff9ee', 600, 'center', 350)
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 148 + i * 86
      c.fillStyle = '#4c4640'
      c.fillRect(24, y - 24, 336, 2)
      label(c, fl, 36, y + 18, 38, '#ffd984', 760, 'left')
      label(c, desc, 110, y + 18, 19, '#f6f1e8', 540, 'left', 252)
    }
    label(c, `利用時間 ${lift.hours}`, 192, 314, 17, '#c7c1b6', 540, 'center')
  })
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return material
}

function signTextFor(lift: UndergroundPublicLift, y: -6 | 0) {
  const isWhity = lift.district === 'whity'
  const theme = isWhity ? ('whity' as const) : ('diamor' as const)
  const code = y === -6 ? 'B1' : '1F'
  if (lift.id === 'whityIzumi') {
    return {
      theme,
      code,
      jp: y === 0 ? '泉の広場 地上エレベーター (#7)' : '地上エレベーター (#7) · 1F 歩道',
      en: y === 0 ? 'Whity Umeda EV #7 · B1 Izumi-no-Hiroba' : 'Surface Lift #7 · Ogimachi-dori 1F',
      sideJp: 'EV エレベーター (#7)',
      sideEn: 'Whity B1 ↔ 1F Street',
    }
  }
  const jpZone =
    lift.id === 'diamorEv1'
      ? 'バラエティ・ファッショナブル'
      : lift.id === 'diamorEv3'
        ? 'ファッショナブル南・駅前第2ビル'
        : '東翼・駅前第3/4ビル・交番'
  const enZone =
    lift.id === 'diamorEv1'
      ? 'Variety × Fashionable'
      : lift.id === 'diamorEv3'
        ? 'Fashionable South · D-52'
        : 'East Wing · Midosuji'
  return {
    theme,
    code,
    jp: y === 0 ? `ディアモール大阪 エレベーター ${lift.ref}` : `地上エレベーター ${lift.ref} · ${jpZone}`,
    en: y === 0 ? `DIAMOR OSAKA ${lift.ref} · B1 ↔ 1F` : `DIAMOR ${lift.ref} · ${enZone} → 1F`,
    sideJp: `EV エレベーター ${lift.ref}`,
    sideEn: `DIAMOR B1 ↔ 1F Street`,
  }
}

function makeDoorLeaf(doorMat: T.Material, withGlass: boolean, sideSign: -1 | 1) {
  const group = new T.Group()
  const panel = new T.Mesh(leafGeo, doorMat)
  group.add(panel)
  if (withGlass) {
    // Narrow vertical low-iron safety-glass vision strip recessed on the inner edge of each leaf
    const strip = new T.Mesh(visionGeo, archGlass())
    strip.position.set(-sideSign * 0.14, 0.24, 0)
    group.add(strip)
  }
  return group
}

// B1F (-6) architectural stone-and-bronze lift portal aligned cleanly to the -1.70 B1 ceiling (local 4.30 m).
function buildB1Portal(
  scene: T.Scene,
  lift: UndergroundPublicLift,
  ledMat: T.MeshBasicMaterial,
  doorMat: T.Material,
) {
  const { shaft } = lift
  const w = shaft.width // 2.60
  const d = shaft.depth // 3.00
  const hw = w / 2 // 1.30
  const hd = d / 2 // 1.50
  const h = UNDERGROUND_LIFT_B1_HEIGHT // 4.24
  const ceilTop = 4.315 // seals cleanly 1.5 cm into the -1.70 (local 4.30) B1 soffit with zero hairline slit
  const b1Side = shaft.sides[0]
  const isWhity = lift.district === 'whity'
  const { brushedBronze, travertine } = oscRetailPbr()
  const { honedMarble, paintedSteel } = jrPbr()
  const stonePbr = isWhity ? honedMarble : travertine
  const accentColor = isWhity ? whityCobalt : champagne
  const accentMat = isWhity ? paintedSteel : brushedBronze
  const copy = signTextFor(lift, -6)

  const g = new T.Group()
  g.name = `${lift.id} lift portal B1`
  g.position.set(lift.x, -6, lift.z)
  g.rotation.y = shaft.yaw + (b1Side === 1 ? 0 : pi)
  scene.add(g)

  const b = new Batch(g)

  // Non-overlapping front piers & transom strictly behind liftFrame (z <= 1.48)
  const pierW = hw - doorHalf - 0.02 // 0.60
  for (const s of sides) {
    b.block(s * (doorHalf + 0.02 + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.02, 0.24, 0xffffff, stonePbr)
    // Corner painted-steel bronze pilaster proud outside wall corners
    b.block(s * (hw - 0.01), h / 2, hd - 0.02, 0.06, h - 0.02, 0.06, darkBronze, paintedSteel)
    b.block(s * (hw - 0.01), h / 2, -hd + 0.02, 0.06, h - 0.02, 0.06, darkBronze, paintedSteel)
  }
  const transomH = h - 0.02 - (doorH + 0.02)
  b.block(0, doorH + 0.02 + transomH / 2, hd - 0.14, doorHalf * 2 - 0.008, transomH, 0.24, 0xffffff, stonePbr)

  // Side (±X) & rear (-Z) walls strictly disjoint from front piers
  for (const s of sides) {
    b.block(s * (hw - 0.13), h / 2, 0, 0.24, h - 0.02, d - 0.56, 0xffffff, stonePbr)
    b.block(s * (hw + 0.012), 0.11, 0, 0.024, 0.22, d - 0.14, darkBronze, paintedSteel)
    b.block(s * (hw + 0.014), h - 0.22, 0, 0.024, 0.16, d - 0.14, isWhity ? accentColor : 0xffffff, accentMat)
    b.block(s * (hw + 0.018), h - 0.08, 0, 0.022, 0.04, d - 0.22, warm, glow)
  }
  b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.02, 0.24, 0xffffff, stonePbr)
  b.block(0, 0.11, -hd - 0.012, w - 0.14, 0.22, 0.024, darkBronze, paintedSteel)
  b.block(0, h - 0.22, -hd - 0.014, w - 0.14, 0.16, 0.024, isWhity ? accentColor : 0xffffff, accentMat)
  // Dark interior shaft backing strictly behind sliding doors
  b.block(0, h / 2, -hd + 0.32, w - 0.56, h - 0.16, 0.06, deepBronze, paintedSteel)

  // Top ceiling closure crown collar bridging h (4.24) seamlessly into the -1.70 (local 4.30) soffit
  const crownH = ceilTop - (h - 0.01)
  b.block(0, h - 0.01 + crownH / 2, 0, w + 0.04, crownH, d + 0.04, darkBronze, paintedSteel)

  // Front top accent frieze & warm recessed lobby soffit light bar
  b.block(0, h - 0.22, hd + 0.014, w - 0.14, 0.16, 0.024, isWhity ? accentColor : 0xffffff, accentMat)
  b.block(0, h - 0.07, hd + 0.34, w - 0.24, 0.036, 0.14, warm, glow)

  // Folded satin-stainless mitred doorway frame + smoked-glass LED indicator + wheelchair hall calls
  portalFrame(b, hd, ledMat)
  hallCalls(b, 1.07, hd, lift.levels, -6)

  // Backlit EV header plaque cleanly above liftFrame (frame top = 2.52)
  const headerY = 3.16
  const headerMat = umedaFaceMaterial(
    { jp: copy.jp, en: copy.en, floor: copy.code, icons: ['elevator'] },
    2.38,
    0.48,
    copy.theme,
    `${lift.id} B1 header`,
  )
  b.block(0, headerY, hd + 0.045, 2.46, 0.55, 0.056, darkBronze, steel)
  b.wall(0, headerY, hd + 0.078, 2.38, 0.48, 0, headerMat)

  // Side directional plaques on ±X walls for corridor visibility
  const sideMat = umedaFaceMaterial(
    { jp: copy.sideJp, en: copy.sideEn, floor: copy.code, icons: ['elevator'] },
    2.1,
    0.42,
    copy.theme,
    `${lift.id} B1 side`,
  )
  b.wall(hw + 0.026, 3.12, 0, 2.1, 0.42, pi / 2, sideMat)
  b.wall(-hw - 0.026, 3.12, 0, 2.1, 0.42, -pi / 2, sideMat)

  addTactilePad(b, hd, shaft.approach)
  b.finish(92)

  // Animated landing door leaves tucked behind front piers (z = 1.18) so opening never intersects masonry
  const closedX = doorHalf * 0.5
  const leaves = sides.map((s) => {
    const leaf = makeDoorLeaf(doorMat, false, s)
    leaf.position.set(s * closedX, doorH / 2 + 0.01, hd - 0.32)
    g.add(leaf)
    return leaf
  })

  return {
    g,
    y: -6,
    slide(open: number) {
      const q = closedX + Math.max(0, Math.min(1, open)) * 0.62
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

// 1F (0) architectural glass-and-dark-bronze street-level elevator pavilion (height 3.60 m).
function build1FPavilion(
  scene: T.Scene,
  lift: UndergroundPublicLift,
  ledMat: T.MeshBasicMaterial,
  doorMat: T.Material,
) {
  const { shaft } = lift
  const w = shaft.width // 2.60
  const d = shaft.depth // 3.00
  const hw = w / 2 // 1.30
  const hd = d / 2 // 1.50
  const h = UNDERGROUND_LIFT_1F_HEIGHT // 3.60
  const colH = 3.3 // canopy sits cleanly at y ∈ [3.32 .. 3.595]
  const f1Side = shaft.sides[1]
  const isWhity = lift.district === 'whity'
  const accentTrim = isWhity ? whityCobalt : champagne
  const copy = signTextFor(lift, 0)

  const g = new T.Group()
  g.name = `${lift.id} street glass pavilion 1F`
  g.position.set(lift.x, 0, lift.z)
  g.rotation.y = shaft.yaw + (f1Side === 1 ? 0 : pi)
  scene.add(g)

  const b = new Batch(g)
  const lowIron = archGlass()
  const frit = frostedBandMat()
  const { brushedBronze } = oscRetailPbr()
  const { flamedGranite, paintedSteel } = jrPbr()

  // 1. Four dark-bronze anodized painted-steel corner structural columns (0.16 x 3.30 x 0.16)
  const post = 0.16
  for (const sx of sides) {
    for (const sz of sides) {
      b.block(sx * (hw - post / 2), colH / 2, sz * (hd - post / 2), post, colH, post, darkBronze, paintedSteel)
    }
  }

  // 2. Dark flamed-granite base plinth (y ∈ [0..0.24]) & warm dusk perimeter reveal LED (strictly between posts)
  const sideSpan = d - post * 2 - 0.02 // 2.66
  const rearSpan = w - post * 2 - 0.02 // 2.26
  for (const s of sides) {
    b.block(s * (hw - 0.08), 0.12, 0, 0.14, 0.24, sideSpan, darkGranite, flamedGranite)
    b.block(s * (hw + 0.008), 0.256, 0, 0.018, 0.022, sideSpan - 0.12, 0xffd78c, glow)
  }
  b.block(0, 0.12, -hd + 0.08, rearSpan, 0.24, 0.14, darkGranite, flamedGranite)
  b.block(0, 0.256, -hd - 0.008, rearSpan - 0.12, 0.022, 0.018, 0xffd78c, glow)

  // 3. Front dark-bronze portal piers & spandrel transom framing the stainless doorway
  const pierW = hw - post - doorHalf - 0.02 // 0.44
  for (const s of sides) {
    b.block(s * (doorHalf + 0.01 + pierW / 2), colH / 2, hd - 0.09, pierW, colH, 0.14, darkBronze, paintedSteel)
    // Subtle vertical bronze reveal rib
    b.block(s * (hw - post - 0.02), colH / 2, hd - 0.01, 0.026, colH - 0.08, 0.02, bronzeMullion, paintedSteel)
  }
  const frontTransomH = colH - (doorH + 0.02)
  b.block(0, doorH + 0.02 + frontTransomH / 2, hd - 0.09, doorHalf * 2 - 0.008, frontTransomH, 0.14, darkBronze, paintedSteel)

  // 4. Full-height low-iron architectural glazed curtain walls on ±X & -Z with ceramic-frit safety bands
  const midY = 1.78
  const topBeamY = colH - 0.05
  const lowerGlassH = midY - 0.04 - 0.27 // 1.47
  const lowerGlassCy = 0.27 + lowerGlassH / 2
  const upperGlassH = topBeamY - 0.04 - (midY + 0.04) // 1.39
  const upperGlassCy = midY + 0.04 + upperGlassH / 2

  // Side glazed walls (±X): 2 bays per side separated by center vertical mullion at z = 0
  const sideBayLen = sideSpan / 2 - 0.05 // 1.28
  for (const s of sides) {
    const gx = s * (hw - 0.07)
    // Horizontal top beam & mid transom
    b.block(gx, topBeamY, 0, 0.1, 0.08, sideSpan, darkBronze, paintedSteel)
    b.block(gx, midY, 0, 0.075, 0.068, sideSpan, bronzeMullion, paintedSteel)
    // Center vertical mullion split above & below mid transom
    b.block(gx, lowerGlassCy, 0, 0.064, lowerGlassH, 0.064, bronzeMullion, paintedSteel)
    b.block(gx, upperGlassCy, 0, 0.064, upperGlassH, 0.064, bronzeMullion, paintedSteel)
    for (const sz of sides) {
      const bz = sz * (sideBayLen / 2 + 0.04)
      b.block(gx, lowerGlassCy, bz, 0.022, lowerGlassH - 0.02, sideBayLen - 0.02, ARCH_GLASS_COLOR, lowIron)
      b.block(gx, upperGlassCy, bz, 0.022, upperGlassH - 0.02, sideBayLen - 0.02, ARCH_GLASS_COLOR, lowIron)
      for (const hy of [1.36, 1.43]) {
        b.block(gx, hy, bz, 0.028, 0.024, sideBayLen - 0.08, 0xe5eaec, frit)
      }
    }
  }

  // Rear glazed wall (-Z): 2 bays separated by center vertical mullion at x = 0
  const rearBayW = rearSpan / 2 - 0.05 // 1.08
  const rz = -hd + 0.07
  b.block(0, topBeamY, rz, rearSpan, 0.08, 0.1, darkBronze, paintedSteel)
  b.block(0, midY, rz, rearSpan, 0.068, 0.075, bronzeMullion, paintedSteel)
  b.block(0, lowerGlassCy, rz, 0.064, lowerGlassH, 0.064, bronzeMullion, paintedSteel)
  b.block(0, upperGlassCy, rz, 0.064, upperGlassH, 0.064, bronzeMullion, paintedSteel)
  for (const sx of sides) {
    const bx = sx * (rearBayW / 2 + 0.04)
    b.block(bx, lowerGlassCy, rz, rearBayW - 0.02, lowerGlassH - 0.02, 0.022, ARCH_GLASS_COLOR, lowIron)
    b.block(bx, upperGlassCy, rz, rearBayW - 0.02, upperGlassH - 0.02, 0.022, ARCH_GLASS_COLOR, lowIron)
    for (const hy of [1.36, 1.43]) {
      b.block(bx, hy, rz, rearBayW - 0.08, 0.024, 0.028, 0xe5eaec, frit)
    }
  }

  // 5. Interior hoistway rails & warm architectural corner uplights visible through glazing at dusk
  for (const s of sides) {
    b.block(s * (hw - 0.24), colH / 2, -0.1, 0.05, colH - 0.24, 0.075, 0x737a84, steel)
    b.block(s * (hw - 0.24), colH / 2, -hd + 0.26, 0.032, colH - 0.42, 0.032, 0xffe4ad, glow)
  }

  // 6. Sleek cantilevered dark-bronze weather canopy roof (strictly <= h = 3.60 m)
  const canopyZ = 0.26
  const canopyW = w + 0.38 // 2.98
  const canopyD = d + 0.68 // 3.68 (overhangs front by +0.60 m to shelter sidewalk riders)
  b.block(0, h - 0.17, canopyZ, canopyW, 0.22, canopyD, deepBronze, paintedSteel)
  // Brushed accent crown cap (cobalt painted steel for Whity, brushed bronze for DIAMOR)
  b.block(
    0,
    h - 0.032,
    canopyZ,
    canopyW + 0.06,
    0.048,
    canopyD + 0.06,
    isWhity ? accentTrim : 0xffffff,
    isWhity ? paintedSteel : brushedBronze,
  )
  // Warm recessed under-canopy linear soffit wash & downlight discs over the doorway
  b.block(0, 3.306, hd + 0.34, w - 0.2, 0.02, 0.12, warm, glow)
  for (const s of sides) {
    b.block(s * 0.72, 3.31, hd + 0.16, 0.18, 0.018, 0.18, darkBronze, steel, 0, 0, 0, discGeo)
    b.block(s * 0.72, 3.298, hd + 0.16, 0.12, 0.012, 0.12, 0xfff2d6, glow, 0, 0, 0, discGeo)
  }

  // 7. Stainless mitred doorway return, smoked-glass LED indicator & wheelchair call panel
  portalFrame(b, hd, ledMat)
  hallCalls(b, 1.04, hd, lift.levels, 0)

  // 8. High-contrast backlit EV / エレベーター headers (front transom + side/rear canopy fascias)
  const frontHeaderMat = umedaFaceMaterial(
    { jp: copy.jp, en: copy.en, floor: copy.code, icons: ['elevator'] },
    2.26,
    0.42,
    copy.theme,
    `${lift.id} 1F front header`,
  )
  b.block(0, 2.91, hd + 0.042, 2.34, 0.48, 0.052, deepBronze, steel)
  b.wall(0, 2.91, hd + 0.074, 2.26, 0.42, 0, frontHeaderMat)

  // Backlit canopy edge fascia strips on ±X and rear -Z for 360° street-level legibility
  const fasciaMat = umedaFaceMaterial(
    { jp: copy.sideJp, en: copy.sideEn, floor: 'B1', icons: ['elevator'] },
    2.12,
    0.2,
    copy.theme,
    `${lift.id} 1F canopy fascia`,
  )
  b.wall(canopyW / 2 + 0.008, 3.43, canopyZ, 2.12, 0.2, pi / 2, fasciaMat)
  b.wall(-canopyW / 2 - 0.008, 3.43, canopyZ, 2.12, 0.2, -pi / 2, fasciaMat)
  b.wall(0, 3.43, canopyZ - canopyD / 2 - 0.008, 2.12, 0.2, pi, fasciaMat)

  addTactilePad(b, hd, shaft.approach)
  b.finish(155)

  // Animated landing door leaves with vertical glass vision strips (tucked at z = 1.24 behind piers)
  const closedX = doorHalf * 0.5
  const leaves = sides.map((s) => {
    const leaf = makeDoorLeaf(doorMat, true, s)
    leaf.position.set(s * closedX, doorH / 2 + 0.01, hd - 0.26)
    g.add(leaf)
    return leaf
  })

  return {
    g,
    y: 0,
    slide(open: number) {
      const q = closedX + Math.max(0, Math.min(1, open)) * 0.62
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

// Animated cabin supporting both single-sided ([1,1]) and true through-car ([1,-1]) lifts.
function buildCabin(
  scene: T.Scene,
  lift: UndergroundPublicLift,
  ledMat: T.MeshBasicMaterial,
  doorMat: T.Material,
) {
  const through = lift.shaft.sides[0] !== lift.shaft.sides[1]
  const isWhity = lift.district === 'whity'
  const { travertine, walnut } = oscRetailPbr()
  const { flamedGranite, honedMarble, paintedSteel } = jrPbr()
  const lowIron = archGlass()
  const stonePbr = isWhity ? honedMarble : travertine
  const railTint = isWhity ? 0xc8cfd6 : champagne
  const idleParkY = -24.0

  const g = new T.Group()
  g.name = `${lift.id} lift cabin`
  g.visible = false
  g.position.set(lift.x, idleParkY, lift.z)
  g.rotation.y = lift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const cw = 2.16
  const cd = 2.52
  const ch = 2.54
  const chw = cw / 2
  const chd = cd / 2

  // Floor, stainless threshold(s), and luminous coffered ceiling
  b.block(0, -0.036, 0, cw, 0.072, cd, cabinFloor, flamedGranite)
  b.block(0, 0.012, chd - 0.07, cw - 0.08, 0.016, 0.14, railTint, steel)
  if (through) b.block(0, 0.012, -chd + 0.07, cw - 0.08, 0.016, 0.14, railTint, steel)
  b.block(0, ch + 0.036, 0, cw, 0.072, cd, deepBronze, paintedSteel)
  for (const sx of [-0.48, 0.48]) {
    for (const sz of [-0.62, 0.62]) {
      b.block(sx, ch - 0.014, sz, 0.72, 0.02, 0.88, 0xfff3dd, glow)
    }
  }

  // Side walls (±X) with warm dado, handrails & COP
  for (const s of sides) {
    b.block(s * (chw + 0.03), ch / 2, 0, 0.06, ch - 0.02, cd - 0.02, 0xffffff, stonePbr)
    b.block(
      s * (chw - 0.008),
      0.42,
      0,
      0.026,
      0.8,
      cd - 0.18,
      isWhity ? darkBronze : 0xffffff,
      isWhity ? paintedSteel : walnut,
    )
    b.pipe(s * (chw - 0.075), 0.9, -chd + 0.28, s * (chw - 0.075), 0.9, chd - 0.28, 0.038, railTint, steel)
  }

  // Front (+Z) door returns & overhead floor display
  for (const s of sides) {
    b.block(s * (chw - 0.2), ch / 2, chd - 0.035, 0.38, ch - 0.04, 0.06, darkBronze, paintedSteel)
  }
  b.block(0, ch - 0.12, chd - 0.035, cw - 0.04, 0.22, 0.07, deepBronze, paintedSteel)
  b.wall(0, ch - 0.12, chd - 0.076, 0.44, 0.16, pi, ledMat)

  if (through) {
    // Rear (-Z) matching door returns & overhead floor display for true through-car operation
    for (const s of sides) {
      b.block(s * (chw - 0.2), ch / 2, -chd + 0.035, 0.38, ch - 0.04, 0.06, darkBronze, paintedSteel)
    }
    b.block(0, ch - 0.12, -chd + 0.035, cw - 0.04, 0.22, 0.07, deepBronze, paintedSteel)
    b.wall(0, ch - 0.12, -chd + 0.076, 0.44, 0.16, 0, ledMat)
  } else {
    // Single-sided rear panoramic low-iron glazed wall + stainless rear handrail
    b.block(0, 0.24, -chd + 0.035, cw - 0.08, 0.42, 0.06, darkBronze, paintedSteel)
    b.block(0, ch - 0.12, -chd + 0.035, cw - 0.08, 0.18, 0.06, darkBronze, paintedSteel)
    b.block(0, 1.38, -chd + 0.035, cw - 0.14, 1.82, 0.022, ARCH_GLASS_COLOR, lowIron)
    b.pipe(-chw + 0.16, 0.9, -chd + 0.11, chw - 0.16, 0.9, -chd + 0.11, 0.038, railTint, steel)
  }

  // Right-wall Car Operating Panel (B1 / 1F buttons + bilingual floor directory)
  const copZ = through ? 0 : chd - 0.56
  b.block(chw - 0.02, 1.34, copZ, 0.038, 1.18, 0.46, deepBronze, steel)
  b.wall(chw - 0.044, 1.62, copZ, 0.4, 0.38, -pi / 2, cabinDirectoryMat(lift))
  const btnY = (idx: number) => 0.92 + idx * 0.14
  for (let i = 0; i < lift.levels.length; i++) {
    b.block(chw - 0.042, btnY(i), copZ, 0.016, 0.072, 0.16, 0x9aa0a6, steel)
  }
  b.finish()

  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffd770, toneMapped: false })
  activeBtnMat.userData.reactive = 0.8
  const activeBtnGeo = new T.BoxGeometry(0.02, 0.08, 0.172)
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
  })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.userData.reactive = 0.8
  activeBtn.visible = false
  g.add(activeBtn)

  const closedX = doorHalf * 0.5
  const frontDoors = sides.map((s) => {
    const m = new T.Mesh(innerLeafGeo, doorMat)
    m.position.set(s * closedX, doorH / 2, chd - 0.064)
    g.add(m)
    return m
  })
  const rearDoors = through
    ? sides.map((s) => {
        const m = new T.Mesh(innerLeafGeo, doorMat)
        m.position.set(s * closedX, doorH / 2, -chd + 0.064)
        g.add(m)
        return m
      })
    : null

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    idleParkY,
    slide(side: 1 | -1, open: number) {
      const q = closedX + Math.max(0, Math.min(1, open)) * 0.62
      if (side === 1) {
        frontDoors[0].position.x = -q
        frontDoors[1].position.x = q
        if (rearDoors) {
          rearDoors[0].position.x = -closedX
          rearDoors[1].position.x = closedX
        }
      } else if (rearDoors) {
        rearDoors[0].position.x = -q
        rearDoors[1].position.x = q
        frontDoors[0].position.x = -closedX
        frontDoors[1].position.x = closedX
      }
    },
    select(to: number, active: boolean) {
      const idx = lift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(chw - 0.046, btnY(idx), copZ)
    },
  }
}

function buildBank(scene: T.Scene, lift: UndergroundPublicLift) {
  const led = hallIndicator('B1', true)
  onResetArt(() => {
    if (led.material.map) {
      const img = led.material.map.image as HTMLCanvasElement | undefined
      led.material.map.dispose()
      if (img) releaseDrawingSurface(img)
    }
    led.material.dispose()
  })
  const doorMat = lift.district === 'whity' ? whityDoorMat : diamorDoorMat
  const b1 = buildB1Portal(scene, lift, led.material, doorMat)
  const f1 = build1FPavilion(scene, lift, led.material, doorMat)
  const portals = [b1, f1] as const
  const cabin = buildCabin(scene, lift, led.material, doorMat)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - lift.x, p.z - lift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    // Visibility culling: 1F street pavilions remain visible further along streets (~165 m);
    // B1 underground portals cull cleanly to underground range (~95 m).
    b1.g.visible = (dist < 95 && p.y < -1.2 && p.y > -11.5) || !!ride
    f1.g.visible = (dist < 165 && p.y > -2.5) || !!ride
    for (const portal of portals) {
      portal.slide(docked && ride.y === portal.y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) {
      cabin.g.position.set(lift.x, cabin.idleParkY, lift.z)
      if (dist < 42) {
        const nearest = p.y < -3 ? 'B1' : '1F'
        led.draw(nearest, 0)
      }
      return
    }
    const dir = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(lift.x, ride.y, lift.z)
    const activeEnd = ride.y === ride.from ? ride.from : ride.to
    const activeSide = lift.shaft.sides[lift.levels.indexOf(activeEnd)] ?? 1
    cabin.slide(activeSide, open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}

export function undergroundPublicLiftArt(scene: T.Scene) {
  const banks = undergroundPublicLifts.map((lift) => ({
    lift,
    tick: buildBank(scene, lift),
  }))

  return (time: number, p: Pos, ride?: LiftRide) => {
    for (const { lift, tick } of banks) {
      tick(time, p, ride?.lift === lift ? ride : undefined)
    }
  }
}
