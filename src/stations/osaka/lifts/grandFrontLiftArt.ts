import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../station/portalKit.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import {
  gfoNorthWestLift,
  gfoSouthEastLift,
  grandFrontNorthLift,
  grandFrontSouthLift,
  interContinentalLift,
  umekitaCellarLift,
  type GrandFrontLift,
} from './grandFrontLiftLayout.ts'

// ============================================================================
// 3D Architecture, Story-Adaptive Portals (B1–9F & IC 20F), Umekita Plaza 1F
// Glass Pavilion, Luxury InterContinental Express Shuttle, Animated Doors,
// Live LEDs & Cabins for Grand Front Osaka Lifts:
//   - grandFrontSouthLift  (South West core, B1–9F)
//   - gfoSouthEastLift     (South East core, B1–9F)
//   - grandFrontNorthLift  (North East Knowledge Plaza, B1–6F, 9F skip-stop)
//   - gfoNorthWestLift     (North West core, B1–6F)
//   - umekitaCellarLift    (Umekita Cellar B1 <-> Umekita Plaza 1F glass pavilion)
//   - interContinentalLift (North Tower C, 1F, 2F <-> 20F Sky Lobby Express Shuttle)
//
// ZERO new custom shaders, ZERO DoubleSide, ZERO coplanar face overlaps,
// clean onResetArt() texture/canvas/geometry/material disposal.
// ============================================================================

const pi = Math.PI
const sides = [-1, 1] as const
const pearl = 0xdfd8cc
const warmStone = 0xcfc6b8
const bronze = 0x745d45
const timber = 0x8c6a46
const darkBase = 0x2f2d2b
const champagne = 0xb9ac99
const darkWalnut = 0x452d1e
const brushedGold = 0xd6bc8c
const obsidian = 0x262320
const creamMarble = 0xe7dfd2

type BankKey = 'southWest' | 'southEast' | 'north' | 'northWest' | 'cellar' | 'interContinental'

type DirectoryRow = readonly [fl: string, desc: string]

type BankConfig = {
  readonly key: BankKey
  readonly lift: GrandFrontLift
  readonly labelPrefix: string
  readonly wingJp: string
  readonly wingEn: string
  readonly dirTitle: string
  readonly dirSubtitle: string
  readonly dirRows: readonly DirectoryRow[]
  readonly parkY: number
  readonly plazaPavilion1F?: boolean
  readonly luxury?: boolean
}

const BANK_CONFIGS: readonly BankConfig[] = [
  {
    key: 'southWest',
    lift: grandFrontSouthLift,
    labelPrefix: 'Grand Front South West lift',
    wingJp: 'エレベーター · 南館 西',
    wingEn: 'Elevators · South West B1–9F',
    dirTitle: 'GRAND FRONT OSAKA',
    dirSubtitle: '南館 西エレベーター · B1–9F',
    dirRows: [
      ['9F', 'テラスガーデン · COSMOPOLITAN · Tower A'],
      ['8F', 'うめきたダイニング · 魚匠 銀平 · 村かみ'],
      ['7F', 'うめきたダイニング · RUBIN · LA BODEGA'],
      ['6F', '紀伊國屋書店 · 伊東屋 · 展望廊'],
      ['5F', 'THE NORTH FACE+ · 連絡橋'],
      ['4F', 'JINS · NOSE SHOP · セレクト'],
      ['3F', 'ファッション · ライフスタイル'],
      ['2F', '主廊 · JR大阪駅・北館連絡橋'],
      ['1F', 'AUX BACCHANALES · 広場'],
      ['B1', 'りくろー陸カフェfika · KEYUCA'],
    ],
    parkY: 44.5,
  },
  {
    key: 'southEast',
    lift: gfoSouthEastLift,
    labelPrefix: 'Grand Front South East lift',
    wingJp: 'エレベーター · 南館 東',
    wingEn: 'Elevators · South East B1–9F',
    dirTitle: 'GRAND FRONT OSAKA',
    dirSubtitle: '南館 東エレベーター · B1–9F',
    dirRows: [
      ['9F', 'テラスガーデン · COSMOPOLITAN · Tower A'],
      ['8F', 'うめきたダイニング · 魚匠 銀平 · 村かみ'],
      ['7F', 'うめきたダイニング · 白雲台 · 喜助 · 石月'],
      ['6F', '紀伊國屋書店 · 伊東屋'],
      ['5F', 'THE NORTH FACE+ · アウトドア'],
      ['4F', 'JINS · NOSE SHOP · 東回廊'],
      ['3F', '東廊ブティック · 服飾雑貨'],
      ['2F', '創造のみち · COACH · パティスリー'],
      ['1F', 'ESTNATION · 銀杏並木東側'],
      ['B1', '南館B1 · うめきたセラー直結'],
    ],
    parkY: 44.5,
  },
  {
    key: 'north',
    lift: grandFrontNorthLift,
    labelPrefix: 'Grand Front North lift',
    wingJp: 'エレベーター · 北館 東',
    wingEn: 'Elevators · North East B1–6F, 9F',
    dirTitle: 'GRAND FRONT OSAKA',
    dirSubtitle: '北館 東エレベーター · B1–6F・9F',
    dirRows: [
      ['9F', '北館テラスガーデン · Tower B スカイロビー'],
      ['6F', 'UMEKITA FLOOR · 近畿大学水産研究所'],
      ['5F', 'HDC大阪 · TOTO · リビングデザイン'],
      ['4F', '無印良品 · Café&Meal · SHIMANO'],
      ['3F', '無印良品 · ライフスタイル · 中庭回廊'],
      ['2F', 'ナレッジキャピタル · 連絡橋'],
      ['1F', 'ナレッジプラザ · 中庭'],
      ['B1', 'イベントラボ · ビール＆ワイン博物館'],
    ],
    parkY: 44.5,
  },
  {
    key: 'northWest',
    lift: gfoNorthWestLift,
    labelPrefix: 'Grand Front North West lift',
    wingJp: 'エレベーター · 北館 西',
    wingEn: 'Elevators · North West B1–6F',
    dirTitle: 'GRAND FRONT OSAKA',
    dirSubtitle: '北館 西エレベーター · B1–6F',
    dirRows: [
      ['6F', 'UMEKITA FLOOR · 西窓ラウンジ'],
      ['5F', 'HDC大阪 · 住まいと暮らし'],
      ['4F', '無印良品 · SHIMANO SQUARE'],
      ['3F', '無印良品 · 好日山荘 · 西回廊'],
      ['2F', '伊織 · The Lab. · 西回廊'],
      ['1F', 'ナレッジプラザ西 · うめきた公園口'],
      ['B1', 'イベントラボ · ワールドワイン'],
    ],
    parkY: 40.5,
  },
  {
    key: 'cellar',
    lift: umekitaCellarLift,
    labelPrefix: 'Umekita Cellar lift',
    wingJp: 'うめきたセラー エレベーター',
    wingEn: 'Umekita Cellar Lift · B1–1F',
    dirTitle: 'UMEKITA PLAZA',
    dirSubtitle: 'うめきたセラー EV · B1–1F',
    dirRows: [
      ['1F', 'うめきた広場 · JR大阪駅北口'],
      ['B1', 'うめきたセラー · 南館B1直結'],
    ],
    // Park deep underground below B1/B2 so no phantom cabin ever floats above the 1F glass pavilion.
    parkY: -16.5,
    plazaPavilion1F: true,
  },
  {
    key: 'interContinental',
    lift: interContinentalLift,
    labelPrefix: 'InterContinental Osaka lift',
    wingJp: 'インターコンチネンタルホテル大阪 · 直通EV',
    wingEn: 'INTERCONTINENTAL OSAKA · Express Shuttle',
    dirTitle: 'INTERCONTINENTAL OSAKA',
    dirSubtitle: '直通エレベーター · 1F・2F ↔ 20F',
    dirRows: [
      ['20F', 'Sky Lobby · NOKA · Pierre · adee'],
      ['2F', 'North Building · Knowledge Capital'],
      ['1F', 'Arrival · STRESSED Patisserie'],
    ],
    parkY: 85.0,
    luxury: true,
  },
]

function portalHeight(y: number, cfg: BankConfig): number {
  if (cfg.plazaPavilion1F && y === 0) return 3.6
  if (y === -6) return 4.18 // B1 ceiling = -1.82
  if (y === 0) return 5.32 // 1F ceiling = 5.32
  if (y === 6) {
    // South 2F ceiling = 11.55, North 2F ceiling = 11.57 (closes 23–25 cm shaft gap!)
    return cfg.key === 'north' || cfg.key === 'northWest' || cfg.key === 'interContinental' ? 5.57 : 5.55
  }
  if (y === 12 || y === 15) return 2.62 // 3F/4F ceiling = 14.62 / 17.62
  if (y === 18 || y === 22) return 3.56 // 5F/6F ceiling = 21.56 / 25.56
  if (y === 26 || y === 29.5) return 3.08 // 7F/8F ceiling = 29.08 / 32.58
  if (y === 33) return 4.8 // 9F indoor Tower A & North Penthouse ceiling = 37.80
  if (y === 76) return 5.48 // InterContinental 20F ceiling = 81.48
  return 5.32
}

function shaftInterlayerTop(y: number, levels: readonly number[]): number | null {
  const maxY = Math.max(...levels)
  if (y >= maxY) return null
  if (y === -6 || y === 0 || y === 6) return 5.99
  if (y === 12 || y === 15) return 2.99
  if (y === 18 || y === 22) return 3.99
  if (y === 26 || y === 29.5) return 3.49
  return null
}

function interConHeaderMaterial(code: string) {
  const map = canvas(768, 176, (c) => {
    c.fillStyle = '#1b1612'
    c.fillRect(0, 0, 768, 176)
    c.strokeStyle = '#d4b886'
    c.lineWidth = 6
    c.strokeRect(5, 5, 758, 166)
    c.fillStyle = '#c8a974'
    c.fillRect(28, 108, 560, 2)
    label(c, 'INTERCONTINENTAL OSAKA', 36, 56, 36, '#f3e1bc', 720, 'left', 550)
    label(c, 'インターコンチネンタルホテル大阪 · 直通エレベーター', 36, 138, 22, '#d8c7aa', 560, 'left', 550)
    // Brushed gold floor medallion on right
    c.fillStyle = '#2d231a'
    c.fillRect(614, 24, 126, 128)
    c.strokeStyle = '#d4b886'
    c.lineWidth = 3
    c.strokeRect(614, 24, 126, 128)
    label(c, code, 677, 94, 52, '#ffe5ab', 760, 'center', 112)
  })
  const material = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return material
}

function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#201e1c'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#9c8364'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd079'
      c.beginPath()
      if (dir > 0) {
        c.moveTo(44, 34)
        c.lineTo(72, 86)
        c.lineTo(16, 86)
      } else {
        c.moveTo(44, 94)
        c.lineTo(72, 42)
        c.lineTo(16, 42)
      }
      c.closePath()
      c.fill()
    }
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#fff0cc', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return { draw, material }
}

function cabinDirectory(cfg: BankConfig) {
  const extraTall = cfg.dirRows.length > 7
  const tall = cfg.dirRows.length > 4
  const cw = extraTall ? 420 : 384
  const ch = extraTall ? 680 : tall ? 560 : cfg.luxury ? 380 : 340
  const map = canvas(cw, ch, (c) => {
    c.fillStyle = cfg.luxury ? '#1b1612' : '#201d1a'
    c.fillRect(0, 0, cw, ch)
    c.fillStyle = cfg.luxury ? '#d4b886' : '#b4946c'
    c.fillRect(0, 0, cw, 8)
    label(c, cfg.dirTitle, cw / 2, 38, cfg.luxury ? 22 : 24, cfg.luxury ? '#f3e1bc' : '#e7d8c0', 700, 'center', cw - 28)
    label(c, cfg.dirSubtitle, cw / 2, 70, 20, '#fff8ec', 600, 'center', cw - 28)
    const startY = tall ? 104 : cfg.luxury ? 106 : 122
    const step = tall ? Math.floor((ch - startY - 16) / cfg.dirRows.length) : cfg.luxury ? 86 : 96
    for (const [i, [fl, desc]] of cfg.dirRows.entries()) {
      const y = startY + i * step
      c.fillStyle = cfg.luxury ? '#6b573d' : '#4e443a'
      c.fillRect(22, y, cw - 44, 2)
      label(c, fl, 32, y + step * 0.56, extraTall ? 26 : tall ? 28 : 34, '#ffd482', 760, 'left', 68)
      label(c, desc, 106, y + step * 0.56, extraTall ? 17 : tall ? 18 : 19, '#f4efe6', 540, 'left', cw - 124)
    }
  })
  const material = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return {
    material,
    wallW: extraTall ? 0.54 : tall ? 0.5 : 0.56,
    wallH: extraTall ? 0.86 : tall ? 0.72 : 0.5,
  }
}

function addTactilePad(b: Batch, hd: number, approach: number) {
  const padZ = hd + approach
  const tactile = jrPbr().tactilePbr
  // Strictly disjoint Y (pad top 0.035 > 5F wood floor 0.024, stud bottom 0.037) & disjoint Z
  b.block(0, 0.026, padZ, 1.48, 0.018, 0.36, 0xf2d05c, tactile)
  for (let i = -7; i <= 7; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.084, 0.042, padZ + j * 0.068, 0.026, 0.01, 0.026, 0xffdd51, tactile)
    }
  }
  const guideLen = approach - 0.38
  if (guideLen > 0.2) {
    for (const u of [-0.11, -0.055, 0, 0.055, 0.11]) {
      b.block(u, 0.029, hd + 0.16 + guideLen / 2, 0.026, 0.012, guideLen, 0xf4cc56, tactile)
    }
  }
}

type SharedAssets = {
  readonly stoneMat: T.MeshStandardMaterial
  readonly woodMat: T.MeshStandardMaterial
  readonly walnutMat: T.MeshStandardMaterial
  readonly champagneGoldMat: T.MeshStandardMaterial
  readonly doorMetal: T.MeshStandardMaterial
  readonly luxuryDoorMetal: T.MeshStandardMaterial
  readonly edgeMat: T.MeshStandardMaterial
  readonly luxuryEdgeMat: T.MeshStandardMaterial
  readonly leafTallGeo: T.BoxGeometry
  readonly edgeTallGeo: T.BoxGeometry
  readonly leafCompactGeo: T.BoxGeometry
  readonly edgeCompactGeo: T.BoxGeometry
  readonly leafPavilionGeo: T.BoxGeometry
  readonly edgePavilionGeo: T.BoxGeometry
  readonly innerDoorGeo: T.BoxGeometry
  readonly activeBtnGeo: T.BoxGeometry
  readonly activeBtnCompactGeo: T.BoxGeometry
  readonly activeBtnMat: T.MeshBasicMaterial
}

function makeSharedAssets(): SharedAssets {
  const pbr = oscRetailPbr()
  // Reuse calibrated PBR textures from oscRetailPbr() (disposed by oscSharedArt's own onResetArt!)
  const stoneMat = pbr.champagneLimestone
  const woodMat = pbr.warmOak
  const walnutMat = pbr.walnut
  const champagneGoldMat = pbr.brushedBronze
  const doorMetal = new T.MeshStandardMaterial({
    color: champagne,
    roughness: 0.32,
    metalness: 0.74,
    emissive: 0x2c2720,
    emissiveIntensity: 0.22,
    side: T.FrontSide,
  })
  const luxuryDoorMetal = new T.MeshStandardMaterial({
    color: 0xd0b37e,
    roughness: 0.28,
    metalness: 0.82,
    emissive: 0x352916,
    emissiveIntensity: 0.22,
    side: T.FrontSide,
  })
  const edgeMat = new T.MeshStandardMaterial({
    color: bronze,
    roughness: 0.35,
    metalness: 0.7,
    side: T.FrontSide,
  })
  const luxuryEdgeMat = new T.MeshStandardMaterial({
    color: 0x8e7247,
    roughness: 0.3,
    metalness: 0.8,
    side: T.FrontSide,
  })
  const leafTallGeo = new T.BoxGeometry(0.85, 2.38, 0.044)
  const edgeTallGeo = new T.BoxGeometry(0.03, 2.38, 0.054)
  const leafCompactGeo = new T.BoxGeometry(0.83, 2.16, 0.044)
  const edgeCompactGeo = new T.BoxGeometry(0.03, 2.16, 0.054)
  const leafPavilionGeo = new T.BoxGeometry(0.83, 2.34, 0.044)
  const edgePavilionGeo = new T.BoxGeometry(0.03, 2.34, 0.054)
  const innerDoorGeo = new T.BoxGeometry(0.81, 2.18, 0.034)
  const activeBtnGeo = new T.BoxGeometry(0.018, 0.068, 0.112)
  const activeBtnCompactGeo = new T.BoxGeometry(0.018, 0.064, 0.094)
  const activeBtnMat = new T.MeshBasicMaterial({
    color: 0xffd56a,
    side: T.FrontSide,
    toneMapped: false,
  })

  onResetArt(() => {
    doorMetal.dispose()
    luxuryDoorMetal.dispose()
    edgeMat.dispose()
    luxuryEdgeMat.dispose()
    leafTallGeo.dispose()
    edgeTallGeo.dispose()
    leafCompactGeo.dispose()
    edgeCompactGeo.dispose()
    leafPavilionGeo.dispose()
    edgePavilionGeo.dispose()
    innerDoorGeo.dispose()
    activeBtnGeo.dispose()
    activeBtnCompactGeo.dispose()
    activeBtnMat.dispose()
  })

  return {
    stoneMat,
    woodMat,
    walnutMat,
    champagneGoldMat,
    doorMetal,
    luxuryDoorMetal,
    edgeMat,
    luxuryEdgeMat,
    leafTallGeo,
    edgeTallGeo,
    leafCompactGeo,
    edgeCompactGeo,
    leafPavilionGeo,
    edgePavilionGeo,
    innerDoorGeo,
    activeBtnGeo,
    activeBtnCompactGeo,
    activeBtnMat,
  }
}

function buildPlazaPavilion(
  scene: T.Scene,
  cfg: BankConfig,
  y: number,
  code: string,
  ledMat: T.Material,
  assets: SharedAssets,
) {
  const pbr = oscRetailPbr()
  const { lift } = cfg
  const { width: w, depth: d, yaw, approach } = lift.shaft
  const hw = w / 2 // 1.33
  const hd = d / 2 // 1.33
  const doorHalf = 0.84
  const doorH = 2.38

  const g = new T.Group()
  g.name = `${cfg.labelPrefix} ${code} pavilion`
  g.position.set(lift.x, y, lift.z)
  g.rotation.y = yaw
  scene.add(g)

  const b = new Batch(g)
  const pavGlass = archGlass()

  // 4 bronze-charcoal corner columns stopping cleanly below overhanging canopy (y in [0.01, 3.29])
  for (const cx of [-hw + 0.08, hw - 0.08]) {
    for (const cz of [-hd + 0.08, hd - 0.08]) {
      b.block(cx, 1.65, cz, 0.14, 3.28, 0.14, 0xffffff, pbr.darkCharcoalFrame)
    }
  }

  // Strictly disjoint stone/charcoal base plinth on west (+X), east (-X), south (-Z)
  for (const s of sides) {
    b.block(s * (hw - 0.08), 0.115, 0, 0.14, 0.21, d - 0.34, 0xffffff, pbr.darkCharcoalFrame)
    // Mid horizontal transom bar at y in [2.40, 2.48]
    b.block(s * (hw - 0.08), 2.44, 0, 0.1, 0.08, d - 0.34, 0xffffff, pbr.brushedBronze)
    // Center vertical mullion split cleanly below & above transom (zero overlap)
    b.block(s * (hw - 0.08), 1.31, 0, 0.06, 2.15, 0.06, 0xffffff, pbr.darkCharcoalFrame)
    b.block(s * (hw - 0.08), 2.885, 0, 0.06, 0.79, 0.06, 0xffffff, pbr.darkCharcoalFrame)
    // Clear architectural FrontSide glazing on side walls (lower & upper bays)
    for (const gz of [-0.59, 0.59]) {
      b.block(s * (hw - 0.08), 1.31, gz, 0.03, 2.14, 1.09, ARCH_GLASS_COLOR, pavGlass)
      b.block(s * (hw - 0.08), 2.885, gz, 0.03, 0.78, 1.09, ARCH_GLASS_COLOR, pavGlass)
    }
  }
  // Rear (-Z) glazed wall matching sides
  b.block(0, 0.115, -hd + 0.08, w - 0.34, 0.21, 0.14, 0xffffff, pbr.darkCharcoalFrame)
  b.block(0, 2.44, -hd + 0.08, w - 0.34, 0.08, 0.1, 0xffffff, pbr.brushedBronze)
  b.block(0, 1.31, -hd + 0.08, 0.06, 2.15, 0.06, 0xffffff, pbr.darkCharcoalFrame)
  b.block(0, 2.885, -hd + 0.08, 0.06, 0.79, 0.06, 0xffffff, pbr.darkCharcoalFrame)
  for (const gx of [-0.59, 0.59]) {
    b.block(gx, 1.31, -hd + 0.08, 1.09, 2.14, 0.03, ARCH_GLASS_COLOR, pavGlass)
    b.block(gx, 2.885, -hd + 0.08, 1.09, 0.78, 0.03, ARCH_GLASS_COLOR, pavGlass)
  }

  // Visible interior elevator guide rails behind rear glass
  for (const gx of [-0.64, 0.64]) {
    b.block(gx, 1.64, -hd + 0.28, 0.06, 3.24, 0.08, 0x5c6268, steel)
  }

  // Front (+Z facing north onto Umekita Plaza) doorway piers & transom (disjoint X from corner columns)
  for (const s of sides) {
    // Pier spans [0.844, 1.174] (width 0.33, center 1.009) -> 6 mm gap to corner column 1.18
    b.block(s * 1.009, 1.65, hd - 0.08, 0.33, 3.28, 0.14, 0xffffff, pbr.brushedBronze)
    // Slim inner bronze door jamb accent strictly proud of pier
    b.block(s * (doorHalf + 0.038), doorH / 2 + 0.005, hd + 0.006, 0.068, doorH - 0.01, 0.024, 0xffffff, pbr.darkCharcoalFrame)
  }
  // Upper front transom strictly between piers [-0.838, +0.838], y in [2.39, 3.29]
  b.block(0, 2.84, hd - 0.08, doorHalf * 2 - 0.004, 0.9, 0.14, 0xffffff, pbr.darkCharcoalFrame)

  // Live LED floor display & bilingual Umekita Cellar header plaque (strictly proud of z = hd - 0.01 = 1.32)
  b.block(0, 2.55, hd + 0.012, 0.48, 0.2, 0.034, darkBase, steel)
  b.wall(0, 2.55, hd + 0.036, 0.42, 0.16, 0, ledMat)

  b.block(0, 2.98, hd + 0.018, 2.46, 0.48, 0.046, darkBase, steel)
  b.wall(
    0,
    2.98,
    hd + 0.048,
    2.36,
    0.42,
    0,
    umedaFaceMaterial(
      { jp: cfg.wingJp, en: cfg.wingEn, floor: code, icons: ['elevator'] },
      2.36,
      0.42,
      'grandFront',
      `${cfg.labelPrefix} ${code}`,
    ),
  )

  // Illuminated hall call button panel on right front pier (+X)
  b.block(1.01, 1.16, hd + 0.012, 0.14, 0.4, 0.034, darkBase, steel)
  for (const off of [-0.072, 0.072]) {
    b.block(1.01, 1.16 + off, hd + 0.038, 0.056, 0.056, 0.014, warm, glow)
  }

  // Side directional plaques on ±X upper glazing for cross-plaza legibility
  const sideMat = umedaFaceMaterial(
    { jp: 'うめきたセラー EV', en: 'Umekita Cellar Lift · B1–1F', floor: code, icons: ['elevator'] },
    1.88,
    0.36,
    'grandFront',
    `${cfg.labelPrefix} side ${code}`,
  )
  b.wall(hw + 0.008, 2.92, 0, 1.88, 0.36, pi / 2, sideMat)
  b.wall(-hw - 0.008, 2.92, 0, 1.88, 0.36, -pi / 2, sideMat)

  // Standalone overhanging bronze-and-charcoal canopy cap (h = 3.60 m, strictly disjoint Y >= 3.30)
  // Cantilevered +0.16 m forward over the north entrance doorway to shelter plaza riders.
  b.block(0, 3.318, 0.16, w + 0.24, 0.024, d + 0.48, warm, glow)
  b.block(0, 3.43, 0.16, w + 0.7, 0.18, d + 0.96, 0xffffff, pbr.brushedBronze)
  b.block(0, 3.56, 0.16, w + 0.46, 0.07, d + 0.72, 0xffffff, pbr.darkCharcoalFrame)

  addTactilePad(b, hd, approach)
  b.finish(145)

  const leaves = sides.map((s) => {
    const leaf = new T.Mesh(assets.leafPavilionGeo, assets.doorMetal)
    leaf.position.set(s * 0.418, doorH / 2, hd - 0.18)
    const edge = new T.Mesh(assets.edgePavilionGeo, assets.edgeMat)
    edge.position.set(-s * 0.402, 0, 0)
    leaf.add(edge)
    g.add(leaf)
    return leaf
  })

  return {
    g,
    y,
    isPavilion: true,
    slide(open: number) {
      const q = 0.418 + Math.max(0, Math.min(1, open)) * 0.76
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function buildIndoorPortal(
  scene: T.Scene,
  cfg: BankConfig,
  y: number,
  code: string,
  ledMat: T.Material,
  assets: SharedAssets,
) {
  const { lift } = cfg
  const { width: w, depth: d, yaw, approach } = lift.shaft
  const hw = w / 2 // 1.33
  const hd = d / 2 // 1.33
  const h = portalHeight(y, cfg)
  const isCompact = y === 12 || y === 15 // 3.0 m floors (h = 2.62)
  const isDining = y === 26 || y === 29.5 // 3.5 m dining floors (h = 3.08)
  const isMid = y === 18 || y === 22 // 4.0 m floors (h = 3.56)
  const isB1 = y === -6 // B1 ceiling -1.82 (h = 4.18)
  const isSkyLobby = y === 33 // 9F Tower A & North Penthouse ceiling 37.80 (h = 4.80)
  const isLuxury = !!cfg.luxury
  const paintedSteel = jrPbr().paintedSteel
  const wallColor = isLuxury ? 0xc8b298 : 0xf4f0e6
  const wallMat = isLuxury ? assets.walnutMat : assets.stoneMat
  const trimColor = isLuxury ? 0xf2dfb8 : bronze
  const trimMat = isLuxury ? assets.champagneGoldMat : paintedSteel
  const finColor = isLuxury ? 0xf2dfb8 : 0xe4cca8
  const finMat = isLuxury ? assets.champagneGoldMat : assets.woodMat
  const plinthColor = isLuxury ? obsidian : darkBase
  const useCompactDoors = isCompact || isDining
  const doorHalf = useCompactDoors ? 0.84 : 0.86
  const doorH = useCompactDoors ? 2.2 : 2.42

  const g = new T.Group()
  g.name = `${cfg.labelPrefix} ${code}`
  g.position.set(lift.x, y, lift.z)
  g.rotation.y = yaw
  scene.add(g)

  const b = new Batch(g)

  // Strictly disjoint vertical bands so crown, cove glow & stone/walnut walls NEVER coplanarize:
  //   main walls  : [0.02, wallTop]
  //   cove glow   : [wallTop + 0.004, wallTop + 0.004 + glowH]
  //   metal crown : [wallTop + 0.008 + glowH, h - 0.01]
  const crownH = isCompact ? 0.09 : isDining ? 0.12 : isLuxury ? 0.22 : 0.2
  const glowH = isCompact ? 0.022 : isDining ? 0.028 : isLuxury ? 0.044 : 0.04
  const wallTop = h - crownH - glowH - 0.02
  const wallH = wallTop - 0.02
  const wallMidY = 0.02 + wallH / 2

  const xOuter = hw - 0.02
  const zOuter = hd - 0.02
  const wallT = 0.24
  const pierW = xOuter - doorHalf

  // Front (+Z) flanking piers & transom above doorway (z in [zOuter - wallT, zOuter])
  for (const s of sides) {
    b.block(s * (doorHalf + pierW / 2), wallMidY, zOuter - wallT / 2, pierW, wallH, wallT, wallColor, wallMat)
    // Proud bronze / brushed champagne-gold door jamb
    b.block(
      s * (doorHalf + 0.045),
      0.02 + (doorH - 0.024) / 2,
      zOuter + 0.03,
      0.084,
      doorH - 0.024,
      0.052,
      trimColor,
      trimMat,
    )
    // Proud front pier kick plinth strictly outside door jamb
    const plinthW = pierW - 0.14
    b.block(
      s * (doorHalf + 0.11 + plinthW / 2),
      0.11,
      zOuter + 0.016,
      plinthW,
      0.2,
      0.024,
      plinthColor,
      steel,
    )
    // Luxury vertical champagne-gold architectural flutes flanking the front walnut piers
    if (isLuxury) {
      const fluteH = wallH - 0.34
      b.block(s * (xOuter - 0.08), 0.23 + fluteH / 2, zOuter + 0.028, 0.04, fluteH, 0.04, brushedGold, assets.champagneGoldMat)
    }
  }
  const transomH = wallTop - (doorH + 0.004)
  b.block(
    0,
    doorH + 0.004 + transomH / 2,
    zOuter - wallT / 2,
    doorHalf * 2 - 0.008,
    transomH,
    wallT,
    wallColor,
    wallMat,
  )
  // Proud lintel bar strictly above jambs & below transom fascia
  const lintelH = isCompact ? 0.024 : isDining ? 0.04 : isMid ? 0.09 : 0.14
  b.block(0, doorH + 0.004 + lintelH / 2, zOuter + 0.03, doorHalf * 2 + 0.18, lintelH, 0.052, trimColor, trimMat)

  // Side walls (±X) strictly between rear & front walls (z in [-zOuter + wallT + 0.004, zOuter - wallT - 0.004])
  const sideD = (zOuter - wallT - 0.004) * 2
  const finH = Math.max(0.4, wallH - 0.44)
  for (const s of sides) {
    b.block(s * (xOuter - wallT / 2), wallMidY, 0, wallT, wallH, sideD, wallColor, wallMat)
    b.block(s * (xOuter + 0.016), 0.11, 0, 0.024, 0.2, d - 0.12, plinthColor, steel)
    for (const v of isLuxury ? [-0.74, 0, 0.74] : [-0.68, 0, 0.68]) {
      b.block(s * (xOuter + 0.032), 0.23 + finH / 2, v, 0.044, finH, 0.076, finColor, finMat)
    }
  }

  // Rear wall (-Z, full width x in [-xOuter, xOuter]) & recessed dark interior shaft liner
  b.block(0, wallMidY, -zOuter + wallT / 2, xOuter * 2, wallH, wallT, wallColor, wallMat)
  b.block(0, 0.11, -zOuter - 0.016, w - 0.12, 0.2, 0.024, plinthColor, steel)
  b.block(0, 0.06 + (wallTop - 0.12) / 2, -zOuter + wallT + 0.06, w - 0.64, wallTop - 0.12, 0.076, 0x3e3c3a, paintedSteel)

  // Warm recessed crown cove glow & overhanging crown band (disjoint Y above wallTop)
  b.block(0, wallTop + 0.004 + glowH / 2, 0, w + 0.04, glowH, d + 0.04, warm, glow)
  b.block(0, wallTop + 0.008 + glowH + crownH / 2, 0, w + 0.08, crownH, d + 0.08, trimColor, trimMat)

  // Full interlayer shaft collar sealing ceiling cutout cleanly up to the next floor slab above!
  const interlayerTop = shaftInterlayerTop(y, lift.levels)
  if (interlayerTop !== null && interlayerTop > h) {
    addShaftCollar(b, {
      cx: 0,
      cz: 0,
      width: w,
      depth: d,
      yaw: 0,
      yLo: h - 0.006,
      yHi: interlayerTop,
      wallColor: isLuxury ? 0x2e261f : 0x3c4148,
      accentColor: isLuxury ? 0xd4b886 : 0xb8bec4,
      wallMaterial: paintedSteel,
    })
  }

  // Call buttons on right pier (+X)
  const btnX = isLuxury ? doorHalf + 0.24 : doorHalf + 0.26
  b.block(btnX, 1.16, zOuter + 0.028, 0.15, 0.42, 0.044, plinthColor, steel)
  for (const off of [-0.078, 0.078]) {
    b.block(btnX, 1.16 + off, zOuter + 0.06, 0.062, 0.062, 0.016, warm, glow)
  }

  // Story-adaptive LED floor display & bilingual header fascia,
  // ALWAYS strictly below h - 0.14 so nothing ever pokes through low ceilings!
  if (isLuxury) {
    // InterContinental Osaka luxury express shuttle header (1F/2F: h=5.32, 20F: h=5.38)
    b.block(0, 2.76, zOuter + 0.022, 0.5, 0.2, 0.034, obsidian, steel)
    b.wall(0, 2.76, zOuter + 0.045, 0.44, 0.16, 0, ledMat)

    b.block(0, 3.74, zOuter + 0.034, 2.5, 0.64, 0.054, brushedGold, assets.champagneGoldMat)
    b.wall(0, 3.74, zOuter + 0.068, 2.4, 0.56, 0, interConHeaderMaterial(code))
  } else if (isCompact) {
    // 3F / 4F (h = 2.62, wallTop = 2.488, h - 0.14 = 2.48): side-by-side in transom [2.234, 2.478]
    b.block(-0.34, 2.356, zOuter + 0.032, 1.56, 0.244, 0.052, darkBase, steel)
    b.wall(
      -0.34,
      2.356,
      zOuter + 0.064,
      1.5,
      0.228,
      0,
      umedaFaceMaterial(
        { jp: cfg.wingJp, en: cfg.wingEn, floor: code, icons: ['elevator'] },
        1.5,
        0.228,
        'grandFront',
        `${cfg.labelPrefix} ${code}`,
      ),
    )
    b.block(0.84, 2.356, zOuter + 0.024, 0.46, 0.21, 0.036, darkBase, steel)
    b.wall(0.84, 2.356, zOuter + 0.048, 0.4, 0.17, 0, ledMat)
  } else if (isDining) {
    // 7F / 8F (h = 3.04, wallTop = 2.872): stacked LED [2.28, 2.45] + full-width header [2.475, 2.855]
    b.block(0, 2.365, zOuter + 0.022, 0.46, 0.17, 0.034, darkBase, steel)
    b.wall(0, 2.365, zOuter + 0.045, 0.4, 0.14, 0, ledMat)

    b.block(0, 2.665, zOuter + 0.034, 2.44, 0.38, 0.054, darkBase, steel)
    b.wall(
      0,
      2.665,
      zOuter + 0.068,
      2.34,
      0.33,
      0,
      umedaFaceMaterial(
        { jp: cfg.wingJp, en: cfg.wingEn, floor: code, icons: ['elevator'] },
        2.34,
        0.33,
        'grandFront',
        `${cfg.labelPrefix} ${code}`,
      ),
    )
  } else {
    const ledY = isMid ? 2.635 : isB1 ? 2.7 : isSkyLobby ? 2.72 : 2.74
    const headerY = isMid ? 3.01 : isB1 ? 3.34 : isSkyLobby ? 3.42 : 3.74
    const headerW = isMid ? 2.4 : 2.42
    const headerH = isMid ? 0.42 : isB1 ? 0.5 : isSkyLobby ? 0.52 : 0.56
    const frameW = headerW + 0.1
    const frameH = headerH + 0.07

    b.block(0, ledY, zOuter + 0.022, 0.48, 0.19, 0.034, darkBase, steel)
    b.wall(0, ledY, zOuter + 0.045, 0.42, 0.155, 0, ledMat)

    b.block(0, headerY, zOuter + 0.034, frameW, frameH, 0.054, darkBase, steel)
    b.wall(
      0,
      headerY,
      zOuter + 0.068,
      headerW,
      headerH,
      0,
      umedaFaceMaterial(
        { jp: cfg.wingJp, en: cfg.wingEn, floor: code, icons: ['elevator'] },
        headerW,
        headerH,
        'grandFront',
        `${cfg.labelPrefix} ${code}`,
      ),
    )
  }

  addTactilePad(b, hd, approach)
  b.finish(96)

  const leafGeo = useCompactDoors ? assets.leafCompactGeo : assets.leafTallGeo
  const edgeGeo = useCompactDoors ? assets.edgeCompactGeo : assets.edgeTallGeo
  const closedX = useCompactDoors ? 0.418 : 0.428
  const edgeOff = useCompactDoors ? 0.402 : 0.412
  const slideMax = useCompactDoors ? 0.76 : 0.78

  const doorMat = isLuxury ? assets.luxuryDoorMetal : assets.doorMetal
  const doorEdgeMat = isLuxury ? assets.luxuryEdgeMat : assets.edgeMat
  const leaves = sides.map((s) => {
    const leaf = new T.Mesh(leafGeo, doorMat)
    leaf.position.set(s * closedX, doorH / 2, hd - 0.18)
    const edge = new T.Mesh(edgeGeo, doorEdgeMat)
    edge.position.set(-s * edgeOff, 0, 0)
    leaf.add(edge)
    g.add(leaf)
    return leaf
  })

  return {
    g,
    y,
    isPavilion: false,
    slide(open: number) {
      const q = closedX + Math.max(0, Math.min(1, open)) * slideMax
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function buildBank(scene: T.Scene, cfg: BankConfig, assets: SharedAssets) {
  const { lift } = cfg
  const initialCode = liftFloor(lift.numbers[lift.levels.includes(0) ? lift.levels.indexOf(0) : 0])
  const led = floorDisplay(initialCode)

  const portals = lift.levels.map((y, idx) => {
    const code = liftFloor(lift.numbers[idx])
    if (cfg.plazaPavilion1F && y === 0) {
      return buildPlazaPavilion(scene, cfg, y, code, led.material, assets)
    }
    return buildIndoorPortal(scene, cfg, y, code, led.material, assets)
  })

  // Cabin parked cleanly outside all walkable floor elevations when idle
  const cabinG = new T.Group()
  cabinG.name = `${cfg.labelPrefix} cabin`
  cabinG.position.set(lift.x, cfg.parkY, lift.z)
  cabinG.rotation.y = lift.shaft.yaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.08
  const cd = 2.08
  const ch = 2.46
  const chw = cw / 2 // 1.04
  const chd = cd / 2 // 1.04

  const isLuxury = !!cfg.luxury
  // Disjoint floor/ceiling slabs (y in [-0.08, 0] and [ch, ch + 0.08])
  cb.block(0, -0.04, 0, cw, 0.08, cd, isLuxury ? 0x4a443e : 0x645c54, assets.stoneMat)
  cb.block(0, ch + 0.04, 0, cw, 0.08, cd, isLuxury ? 0xc8b298 : darkBase, isLuxury ? assets.walnutMat : steel)
  for (const s of sides) {
    cb.block(s * 0.54, ch - 0.02, 0, 0.14, 0.024, cd - 0.36, 0xffefd0, glow)
  }

  // Rear stone wall strictly between side walls (x in [-0.956, 0.956])
  cb.block(0, ch / 2, -chd + 0.04, cw - 0.168, ch - 0.012, 0.08, isLuxury ? 0xf6f0e4 : 0xebe4d8, assets.stoneMat)
  cb.block(0, 1.44, -chd + 0.133, cw - 0.42, 1.18, 0.018, 0x9aa4a9, steel)
  cb.block(
    0,
    0.9,
    -chd + 0.19,
    cw - 0.34,
    0.042,
    0.042,
    isLuxury ? 0xf2dfb8 : bronze,
    isLuxury ? assets.champagneGoldMat : steel,
  )

  // Timber / dark walnut side walls + wainscot stone + handrails (disjoint X/Y/Z)
  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.012, cd, isLuxury ? 0xc8b298 : 0xe4cca8, isLuxury ? assets.walnutMat : assets.woodMat)
    cb.block(s * (chw - 0.098), 0.36, 0, 0.028, 0.68, cd - 0.28, isLuxury ? 0xf6f0e4 : 0xebe4d8, assets.stoneMat)
    cb.block(
      s * (chw - 0.14),
      0.9,
      0,
      0.042,
      0.042,
      cd - 0.32,
      isLuxury ? 0xf2dfb8 : bronze,
      isLuxury ? assets.champagneGoldMat : steel,
    )
  }

  // Front doorway returns strictly between side walls & below header bar
  for (const s of sides) {
    cb.block(
      s * 0.888,
      1.113,
      chd - 0.04,
      0.132,
      2.214,
      0.08,
      isLuxury ? 0xf2dfb8 : bronze,
      isLuxury ? assets.champagneGoldMat : steel,
    )
  }
  cb.block(0, 2.34, chd - 0.04, cw - 0.168, 0.228, 0.08, isLuxury ? obsidian : darkBase, steel)
  cb.wall(0, 2.34, chd - 0.088, 0.42, 0.15, pi, led.material)

  // Car Operating Panel (COP) with 1 button per active stop (2-column compact
  // matrix above handrail when > 8 stops, matching game.ts #lift-buttons UI)
  // + full active-floor directory.
  const count = lift.levels.length
  const twoCol = count > 8
  const rows = twoCol ? Math.ceil(count / 2) : count
  const copH = twoCol ? Math.min(0.86, Math.max(0.68, rows * 0.13 + 0.13)) : Math.min(1.18, Math.max(0.56, count * 0.115 + 0.24))
  const copW = twoCol ? 0.3 : 0.22
  const copCenterY = twoCol ? 1.02 + copH / 2 : 0.72 + copH / 2
  cb.block(chw - 0.104, copCenterY, 0.44, 0.036, copH, copW, darkBase, steel)
  const btnStep = rows > 1 ? Math.min(0.14, (copH - 0.18) / (rows - 1)) : 0
  const btnBaseY = copCenterY - ((rows - 1) * btnStep) / 2
  const buttonPos = (idx: number) => {
    if (!twoCol) return { y: btnBaseY + idx * btnStep, z: 0.44 }
    const row = Math.floor(idx / 2)
    const col = idx % 2
    return { y: btnBaseY + row * btnStep, z: 0.44 + (col === 0 ? -0.068 : 0.068) }
  }
  const btnD = twoCol ? 0.084 : 0.1
  const btnH = twoCol ? 0.056 : 0.06
  for (let i = 0; i < count; i++) {
    const bp = buttonPos(i)
    cb.block(chw - 0.132, bp.y, bp.z, 0.014, btnH, btnD, 0x9b9286, steel)
  }

  const dir = cabinDirectory(cfg)
  cb.wall(chw - 0.09, twoCol ? 1.48 : 1.46, -0.18, dir.wallW, dir.wallH, -pi / 2, dir.material)
  cb.finish()

  const activeBtn = new T.Mesh(twoCol ? assets.activeBtnCompactGeo : assets.activeBtnGeo, assets.activeBtnMat)
  activeBtn.visible = false
  cabinG.add(activeBtn)

  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(assets.innerDoorGeo, isLuxury ? assets.luxuryDoorMetal : assets.doorMetal)
    m.position.set(s * 0.408, 1.1, chd - 0.095)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - lift.x, p.z - lift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const portal of portals) {
      const { g, y, isPavilion, slide } = portal
      const activeStop = docked && ride.y === y
      if (activeStop) {
        g.visible = true
      } else if (isPavilion) {
        g.visible = dist < 160 && p.y > -3.5 && p.y < 36
      } else if (y === -6) {
        g.visible = dist < 115 && p.y < -1.0 && Math.abs(p.y - y) < 4.8
      } else if (y === 12 || y === 15) {
        g.visible = dist < 115 && Math.abs(p.y - y) < 3.6
      } else if (y === 18 || y === 22) {
        g.visible = dist < 115 && Math.abs(p.y - y) < 4.6
      } else if (y === 26 || y === 29.5 || y === 33) {
        g.visible = dist < 115 && Math.abs(p.y - y) < 3.4
      } else if (y === 76) {
        g.visible = dist < 115 && Math.abs(p.y - y) < 8.5
      } else {
        g.visible = dist < 115 && p.y > -1.5 && Math.abs(p.y - y) < 7.5
      }
      slide(activeStop ? open : 0)
    }

    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(lift.x, cfg.parkY, lift.z)
      activeBtn.visible = false
      if (dist < 42) {
        const nearest = lift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(lift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(lift.numbers[nearest]), 0)
      }
      return
    }
    const dirSign: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dirSign)
    cabinG.position.set(lift.x, ride.y, lift.z)
    const toIdx = lift.levels.indexOf(ride.to)
    activeBtn.visible = toIdx >= 0 && ride.y !== ride.to
    if (toIdx >= 0) {
      const bp = buttonPos(toIdx)
      activeBtn.position.set(chw - 0.136, bp.y, bp.z)
    }
    const q = 0.408 + Math.max(0, Math.min(1, open)) * 0.74
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

export function grandFrontLiftArt(scene: T.Scene) {
  const assets = makeSharedAssets()
  const banks = BANK_CONFIGS.map((cfg) => ({
    lift: cfg.lift,
    tick: buildBank(scene, cfg, assets),
  }))

  return (time: number, p: Pos, ride?: LiftRide) => {
    for (const bank of banks) {
      bank.tick(time, p, ride?.lift === bank.lift ? ride : undefined)
    }
  }
}
