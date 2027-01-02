import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, steel, warm } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import {
  inogateAlcoveW,
  inogateAlcoveX,
  inogateLift,
  inogateLiftDepth,
  inogateLiftFrontZ,
  inogateLiftX,
  inogateLiftZ,
  inogateOfficeShuttleLift,
  inogateShuttleLift,
} from './inogateLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const soot = 0x282724
const iron = 0x3b3835
const bronze = 0x8a6d4f
const champagne = 0xb5a68e
const walnut = 0x5c4132
const oak = 0x9b6d46
const ivory = 0xf4ead8

const woodMat = new T.MeshStandardMaterial({
  roughness: 0.64,
  metalness: 0.04,
  emissive: 0x312319,
  emissiveIntensity: 0.28,
})
const doorMetal = new T.MeshStandardMaterial({
  color: 0xb2a58e,
  roughness: 0.34,
  metalness: 0.74,
  emissive: 0x2c251d,
  emissiveIntensity: 0.24,
})

// Local X of the active East car inside the alcove frame (rotY = PI -> +X is west, -X is east)
const activeLocalX = inogateAlcoveX - inogateLiftX // -1.415
const westCarLocalX = -activeLocalX // +1.415
const doorHalf = 0.94
const doorH = 2.18

function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#211d1a'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#a0825a'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffbf66'
      c.beginPath()
      if (dir > 0) {
        c.moveTo(46, 34)
        c.lineTo(74, 86)
        c.lineTo(18, 86)
      } else {
        c.moveTo(46, 94)
        c.lineTo(74, 42)
        c.lineTo(18, 42)
      }
      c.closePath()
      c.fill()
    }
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#ffe0a3', 740, 'center', 150)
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

function cabinDirectory() {
  const map = canvas(384, 420, (c) => {
    c.fillStyle = '#201c19'
    c.fillRect(0, 0, 384, 420)
    c.fillStyle = '#c49860'
    c.fillRect(0, 0, 384, 8)
    label(c, 'INOGATE OSAKA', 192, 42, 26, '#e7d0ad', 700, 'center')
    label(c, 'バルチカ03 エレベーター', 192, 76, 22, '#fff7e8', 600, 'center')
    const rows = [
      ['5F', '横丁 · Bar Alley'],
      ['4F', '飲食店街 · Restaurants'],
      ['3F', 'BLUE YARD · Dining'],
      ['2F', '色彩の路 · Colour Walk'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 134 + i * 70
      c.fillStyle = '#4e4137'
      c.fillRect(24, y - 20, 336, 2)
      label(c, fl, 40, y + 14, 34, '#ffcf7d', 760, 'left')
      label(c, desc, 114, y + 14, 20, '#f4ede2', 540, 'left', 246)
    }
  })
  const mat = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function floorPlaque(code: string) {
  const map = canvas(160, 88, (c) => {
    c.fillStyle = '#292723'
    c.fillRect(0, 0, 160, 88)
    c.strokeStyle = '#9b7e57'
    c.lineWidth = 4
    c.strokeRect(3, 3, 154, 82)
    label(c, code, 80, 47, 46, '#fff3db', 720, 'center')
  })
  const mat = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function officeShuttleBrassPlaque() {
  const map = canvas(256, 384, (c) => {
    // High-contrast matte dark charcoal plaque with brushed-brass 6/2/1 numerals
    // and crisp off-white destination labels (zero blowout under toneMapped: false).
    c.fillStyle = '#222326'
    c.fillRect(0, 0, 256, 384)
    c.strokeStyle = '#9a7c45'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 376)

    c.fillStyle = '#151619'
    c.fillRect(14, 16, 228, 52)
    c.fillStyle = '#d4b26a'
    c.fillRect(14, 68, 228, 2)
    label(c, 'EV 3–6  SHUTTLE', 128, 43, 22, '#f0cf82', 760, 'center', 212)

    const tiers = [
      ['6', 'SKY LOBBY'],
      ['2', 'COLOUR WALK'],
      ['1', 'WATER WALK'],
    ] as const
    for (const [idx, [num, sub]] of tiers.entries()) {
      const cy = 128 + idx * 88
      label(c, num, 66, cy, 62, '#f0cf82', 800, 'center', 72)
      label(c, 'F', 102, cy + 12, 26, '#d9b86c', 740, 'left', 34)
      label(c, sub, 128, cy + 2, 18, '#f4f1ea', 680, 'left', 114)
      if (idx < 2) {
        c.fillStyle = '#4a4236'
        c.fillRect(24, cy + 42, 208, 2)
      }
    }
  })
  const mat = new T.MeshBasicMaterial({
    name: 'INOGATE 6F Shuttle Brass Floor Plaque',
    map,
    side: T.FrontSide,
    toneMapped: false,
  })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function officeShuttleCabinDirectory() {
  const map = canvas(384, 448, (c) => {
    c.fillStyle = '#1b1b1d'
    c.fillRect(0, 0, 384, 448)
    c.fillStyle = '#c49d5e'
    c.fillRect(0, 0, 384, 8)
    label(c, 'INOGATE OSAKA', 192, 42, 26, '#e8d2a6', 740, 'center')
    label(c, 'シャトルエレベーター (EV3–EV6)', 192, 76, 20, '#fff7e8', 620, 'center', 348)
    const rows = [
      ['6F', 'スカイロビー · Sky Lobby', 'TSUTAYA · STARBUCKS · SHARE LOUNGE'],
      ['2F', '彩の路 · Colour Walk', 'BARCHICA03 · Wind Garden'],
      ['1F', '水の路 · Water Walk', 'JR Osaka West Gate Exit A'],
    ] as const
    for (const [i, [fl, jp, sub]] of rows.entries()) {
      const y = 138 + i * 96
      c.fillStyle = '#3c3732'
      c.fillRect(24, y - 22, 336, 2)
      label(c, fl, 40, y + 14, 38, '#ffd485', 780, 'left')
      label(c, jp, 114, y + 4, 20, '#ffffff', 640, 'left', 246)
      label(c, sub, 114, y + 34, 15, '#c8c4bc', 520, 'left', 246)
    }
  })
  const mat = new T.MeshBasicMaterial({
    name: 'INOGATE Office Shuttle Cabin Directory',
    map,
    side: T.FrontSide,
    toneMapped: false,
  })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function buildLandingWall(scene: T.Scene, y: number, ledMat: T.Material) {
  const g = new T.Group()
  g.name = `INOGATE BARCHICA03 lift wall ${y}`
  g.position.set(inogateAlcoveX, y, inogateLiftFrontZ)
  g.rotation.y = pi // local +Z faces north (-Z) into alcove, local -Z faces south (+Z) into core
  scene.add(g)

  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const is2F = y === 6
  const h = is2F ? 3.4 : y === 18 ? 3.62 : 2.82
  const wallColor = is2F ? 0x62594f : y === 12 ? 0xd9bfa8 : y === 15 ? 0xe8cfb0 : 0xc6b0a2
  const wallMat = is2F ? steel : y === 15 ? pbr.warmOak : pbr.walnut
  const w = inogateAlcoveW - 0.08 // 6.25 m -> cleanly clear of alcove side panels
  const halfW = w / 2 // 3.125
  const code = y === 6 ? '2F' : y === 12 ? '3F' : y === 15 ? '4F' : '5F'

  // Split back wall cleanly around the active East car doorway [activeLocalX - doorHalf, activeLocalX + doorHalf]
  const openEast = activeLocalX - doorHalf // -2.355
  const openWest = activeLocalX + doorHalf // -0.475
  const eastW = openEast - -halfW // 0.77
  const westW = halfW - openWest // 3.60
  const wallH = h - 0.04
  const wallMidY = 0.02 + wallH / 2

  b.block(-halfW + eastW / 2, wallMidY, -0.1, eastW, wallH, 0.16, wallColor, wallMat)
  b.block(openWest + westW / 2, wallMidY, -0.1, westW, wallH, 0.16, wallColor, wallMat)
  b.block(
    activeLocalX,
    doorH + (h - 0.02 - doorH) / 2,
    -0.1,
    doorHalf * 2,
    h - 0.02 - doorH,
    0.16,
    wallColor,
    wallMat,
  )

  // Iron skirting (split around active East doorway) & top cornice matching BARCHICA03/INOGATE
  b.block(-halfW + eastW / 2, 0.09, -0.015, eastW - 0.02, 0.16, 0.05, iron, steel)
  b.block(openWest + westW / 2, 0.09, -0.015, westW - 0.02, 0.16, 0.05, iron, steel)
  b.block(0, h - 0.19, -0.01, w - 0.02, 0.22, 0.09, soot, steel)
  b.block(0, h - 0.32, 0.005, w - 0.1, 0.032, 0.05, warm, glow)

  // Corner light-seal pilasters tucked cleanly behind the back-wall seams so
  // no distant facade daylight ever peeks past the alcove return walls.
  for (const s of sides) {
    b.block(s * (inogateAlcoveW / 2 - 0.02), wallMidY, -0.22, 0.24, wallH - 0.04, 0.14, soot, pbr.darkCharcoalFrame)
  }

  // Recessed inner shaft enclosure behind active East car so open doors never show rear void
  const shaftW = 2.28
  const shaftD = inogateLiftDepth - 0.18 // 2.42
  const shaftH = h - 0.1
  for (const s of sides) {
    b.block(activeLocalX + s * (shaftW / 2 + 0.05), 0.04 + shaftH / 2, -0.24 - shaftD / 2, 0.1, shaftH, shaftD, soot, pbr.darkCharcoalFrame)
  }
  b.block(activeLocalX, 0.04 + shaftH / 2, -0.24 - shaftD, shaftW + 0.18, shaftH, 0.12, soot, pbr.darkCharcoalFrame)
  b.block(activeLocalX, h - 0.04, -0.24 - shaftD / 2, shaftW + 0.14, 0.08, shaftD, soot, pbr.darkCharcoalFrame)

  // Active East car portal frame, live floor LED display & transom accent
  for (const s of sides) {
    b.block(activeLocalX + s * (doorHalf + 0.06), doorH / 2 + 0.01, 0.005, 0.12, doorH - 0.02, 0.11, bronze, steel)
  }
  b.block(activeLocalX, doorH + 0.1, 0.005, doorHalf * 2 + 0.24, 0.2, 0.11, bronze, steel)
  b.block(activeLocalX, doorH - 0.02, 0.055, doorHalf * 2 - 0.08, 0.035, 0.04, ivory, glow)
  b.block(activeLocalX, doorH + 0.24, 0.048, 0.48, 0.2, 0.024, soot, steel)
  b.wall(activeLocalX, doorH + 0.24, 0.066, 0.42, 0.16, 0, ledMat)

  // Matching static twin West car (keeps authentic 2-car BARCHICA03 lift bank symmetry)
  b.block(westCarLocalX, 1.12, -0.005, 2.04, 2.24, 0.09, iron, steel)
  b.block(westCarLocalX, 1.09, 0.032, 1.86, 2.16, 0.046, champagne, steel)
  b.block(westCarLocalX, 1.09, 0.06, 0.018, 2.16, 0.014, soot)
  b.block(westCarLocalX, 2.15, 0.058, 1.82, 0.04, 0.055, ivory, glow)
  b.wall(westCarLocalX, 2.41, 0.068, 0.46, 0.24, 0, floorPlaque(code))

  // Shared call button pedestal centered between the two cars
  b.block(0, 1.1, 0.03, 0.14, 0.34, 0.048, soot, steel)
  for (const off of [-0.072, 0.072]) {
    b.block(0, 1.1 + off, 0.058, 0.056, 0.056, 0.016, warm, glow)
  }

  // On 2F, finish the newly carved recessed lobby alcove with warm oak/bronze side linings,
  // a dropped illuminated ceiling soffit, and a high-contrast INOGATE overhead fascia at the mouth.
  if (is2F) {
    const alcoveD = 3.24 // extends from z = 0.04 to 3.28 (world z = -60.19 to -63.43)
    for (const s of sides) {
      b.block(s * (halfW - 0.035), 1.7, 0.06 + alcoveD / 2, 0.07, 3.34, alcoveD - 0.08, walnut, woodMat)
      b.block(s * (halfW - 0.075), 0.09, 0.06 + alcoveD / 2, 0.04, 0.16, alcoveD - 0.1, iron, steel)
      b.block(s * (halfW - 0.075), 3.12, 0.06 + alcoveD / 2, 0.04, 0.036, alcoveD - 0.24, warm, glow)
    }
    // Dropped lobby soffit with 3 warm LED coves + upper structural fascia to match 2F cores2 height
    b.block(0, 3.44, 0.04 + alcoveD / 2, w - 0.04, 0.1, alcoveD + 0.06, soot, steel)
    for (const v of [0.85, 1.7, 2.55]) {
      b.block(0, 3.385, v, w - 0.9, 0.022, 0.14, 0xffebc6, glow)
    }
    b.block(0, 4.46, 3.24, w + 0.16, 1.94, 0.14, 0x62594f, steel)
    b.block(0, 4.44, 3.33, w - 0.2, 0.036, 0.04, warm, glow)
    b.block(0, 3.92, 3.34, 3.84, 0.62, 0.07, soot, steel)
    b.wall(
      0,
      3.92,
      3.385,
      3.72,
      0.54,
      0,
      umedaFaceMaterial(
        { jp: 'エレベーター · バルチカ03', en: 'Elevators · BARCHICA03 2F–5F', floor: '2F', icons: ['elevator'] },
        3.72,
        0.54,
        'inogate',
        'INOGATE 2F BARCHICA03 Lift Fascia',
      ),
    )
  } else {
    // 3F/4F/5F subtle bilingual header strip between cars
    const bannerY = y === 18 ? 2.66 : 2.38
    b.wall(
      0,
      bannerY,
      0.064,
      1.78,
      0.32,
      0,
      umedaFaceMaterial(
        { jp: 'バルチカ03 エレベーター', en: 'BARCHICA03 2F–5F', icons: ['elevator'] },
        1.78,
        0.32,
        'inogate',
        `BARCHICA03 Lift Header ${code}`,
      ),
    )
  }

  b.finish(96)
  return g
}

function doorPair(parent: T.Group, y: number) {
  const g = new T.Group()
  g.position.set(inogateLiftX, y, inogateLiftFrontZ + 0.14)
  g.rotation.y = pi
  parent.add(g)
  const leaves: T.Mesh[] = []
  const leafGeo = new T.BoxGeometry(0.95, 2.15, 0.046)
  const trimGeo = new T.BoxGeometry(0.032, 2.15, 0.056)
  const edgeMat = new T.MeshStandardMaterial({ color: bronze, roughness: 0.35, metalness: 0.7 })
  for (const s of sides) {
    const leaf = new T.Mesh(leafGeo, doorMetal)
    leaf.position.set(s * 0.478, 1.09, 0)
    const edge = new T.Mesh(trimGeo, edgeMat)
    edge.position.set(-s * 0.46, 0, 0)
    leaf.add(edge)
    g.add(leaf)
    leaves.push(leaf)
  }
  return (open: number) => {
    const shift = Math.max(0, Math.min(1, open)) * 0.85
    leaves[0].position.x = -0.478 - shift
    leaves[1].position.x = 0.478 + shift
  }
}

function buildCabin(scene: T.Scene, ledMat: T.Material) {
  const root = new T.Group()
  root.name = 'INOGATE BARCHICA03 lift cabin'
  root.position.set(inogateLiftX, 30.0, inogateLiftZ) // parked cleanly above 6F ceiling when idle
  root.rotation.y = pi
  scene.add(root)

  const b = new Batch(root)
  const w = 2.16
  const d = inogateLiftDepth - 0.22 // 2.38
  const h = 2.3 // clears 3F/4F 2.79 m ceiling comfortably

  // Floor & ceiling
  b.block(0, 0.035, 0, w, 0.07, d, 0x352e2a, woodMat)
  b.block(0, h - 0.04, 0, w, 0.08, d, soot, steel)
  for (const s of sides) {
    b.block(s * 0.56, h - 0.085, 0, 0.14, 0.024, d - 0.44, 0xffebc8, glow)
  }

  // Rear mirror wall + warm walnut/oak side walls + brass handrail
  b.block(0, h / 2, -d / 2 + 0.04, w, h - 0.08, 0.08, walnut, woodMat)
  b.block(0, 1.32, -d / 2 + 0.095, w - 0.36, 1.16, 0.018, 0x9aa4aa, steel)
  b.block(0, 0.88, -d / 2 + 0.15, w - 0.3, 0.045, 0.045, bronze, steel)

  for (const s of sides) {
    b.block(s * (w / 2 - 0.04), h / 2, 0, 0.08, h - 0.08, d - 0.12, oak, woodMat)
    b.block(s * (w / 2 - 0.09), 0.34, 0, 0.028, 0.62, d - 0.24, walnut, woodMat)
    b.block(s * (w / 2 - 0.13), 0.88, 0, 0.042, 0.042, d - 0.34, bronze, steel)
  }

  // Front return mullions around open door + live cabin header & COP
  for (const s of sides) {
    b.block(s * (w / 2 - 0.09), h / 2, d / 2 - 0.05, 0.18, h - 0.08, 0.09, bronze, steel)
  }
  b.block(0, h - 0.12, d / 2 - 0.05, w - 0.34, 0.16, 0.09, soot, steel)
  b.wall(0, h - 0.12, d / 2 - 0.11, 0.44, 0.14, pi, ledMat)

  // Operating panel & bilingual BARCHICA03 floor directory on east side wall
  b.block(-w / 2 + 0.1, 1.16, 0.52, 0.04, 0.86, 0.24, soot, steel)
  for (let i = 0; i < 4; i++) {
    b.block(-w / 2 + 0.124, 0.96 + i * 0.12, 0.52, 0.014, 0.068, 0.072, warm, glow)
  }
  b.wall(-w / 2 + 0.1, 1.38, -0.06, 0.56, 0.62, pi / 2, cabinDirectory())

  b.finish()

  // Cabin inner doors matching shaft opening
  const innerLeaves: T.Mesh[] = []
  const leafGeo = new T.BoxGeometry(0.92, 2.12, 0.036)
  for (const s of sides) {
    const leaf = new T.Mesh(leafGeo, doorMetal)
    leaf.position.set(s * 0.464, 1.09, d / 2 - 0.05)
    root.add(leaf)
    innerLeaves.push(leaf)
  }

  root.traverse((o) => o.layers.set(cabinLayer))
  root.visible = false
  return {
    root,
    setDoors(open: number) {
      const shift = Math.max(0, Math.min(1, open)) * 0.82
      innerLeaves[0].position.x = -0.464 - shift
      innerLeaves[1].position.x = 0.464 + shift
    },
  }
}

function buildShuttleBank(scene: T.Scene) {
  const led = floorDisplay('1F')
  const { x: sx, z: sz, shaft } = inogateShuttleLift
  const w = shaft.width
  const d = shaft.depth
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.88
  const doorH = 2.38

  const portals = inogateShuttleLift.levels.map((y, idx) => {
    const code = liftFloor(inogateShuttleLift.numbers[idx])
    const g = new T.Group()
    g.name = `INOGATE Shuttle lift ${code}`
    g.position.set(sx, y, sz)
    g.rotation.y = shaft.yaw
    scene.add(g)

    const b = new Batch(g)
    const pbr = oscRetailPbr()
    if (y === 0) {
      // 1F portal matches neighboring liftFronts doors at local z = hd + 0.181 (world z = -71.21)
      b.block(0, 1.52, hd + 0.08, 2.69, 3.06, 0.16, soot, steel)
      b.block(0, 2.869, hd + 0.19, 0.52, 0.22, 0.04, soot, steel)
      b.wall(0, 2.869, hd + 0.214, 0.44, 0.16, 0, led.material)
      b.block(1.42, 1.12, hd + 0.19, 0.14, 0.36, 0.04, soot, steel)
      b.block(1.42, 1.18, hd + 0.216, 0.056, 0.056, 0.014, warm, glow)
      b.block(1.42, 1.06, hd + 0.216, 0.056, 0.056, 0.014, warm, glow)
      b.block(0, 0.016, hd + 0.56, 1.56, 0.018, 0.34, 0xf0f331, jrPbr().tactilePbr)
      addShaftCollar(b, {
        cx: 0,
        cz: 0,
        width: w,
        depth: d,
        yLo: 5.15,
        yHi: 5.995,
        wallColor: 0x34383e,
        accentColor: bronze,
        thickness: 0.06,
        outset: 0.025,
      })
    } else {
      // 2F freestanding travertine & bronze shuttle shaft on Colour Walk (aligned cleanly to 2F ceiling 11.43)
      const h = 5.04
      const pierW = hw - doorHalf
      for (const s of sides) {
        b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, 0xf0e8da, pbr.champagneLimestone)
        b.block(s * (doorHalf + 0.05), doorH / 2, hd - 0.02, 0.1, doorH, 0.08, bronze, steel)
        b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, d - 0.56, 0xf0e8da, pbr.champagneLimestone)
      }
      b.block(0, doorH + (h - doorH) / 2, hd - 0.14, doorHalf * 2, h - doorH - 0.02, 0.28, 0xf0e8da, pbr.champagneLimestone)
      b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, bronze, steel)
      b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, 0xf0e8da, pbr.champagneLimestone)
      b.block(0, h - 0.22, 0, w + 0.08, 0.36, d + 0.08, soot, steel)
      b.block(0, h - 0.42, 0, w + 0.04, 0.044, d + 0.04, warm, glow)
      addShaftCollar(b, {
        cx: 0,
        cz: 0,
        width: w,
        depth: d,
        yLo: 5.045,
        yHi: 5.425,
        wallColor: 0x34383e,
        accentColor: bronze,
        thickness: 0.06,
        outset: 0.025,
      })
      b.block(0, doorH + 0.28, hd + 0.02, 0.48, 0.2, 0.03, soot, steel)
      b.wall(0, doorH + 0.28, hd + 0.044, 0.42, 0.16, 0, led.material)
      b.block(doorHalf + 0.22, 1.12, hd + 0.02, 0.14, 0.36, 0.04, soot, steel)
      b.block(doorHalf + 0.22, 1.18, hd + 0.048, 0.056, 0.056, 0.014, warm, glow)
      b.block(doorHalf + 0.22, 1.06, hd + 0.048, 0.056, 0.056, 0.014, warm, glow)
      b.block(0, 3.48, hd + 0.02, 2.42, 0.54, 0.06, soot, steel)
      b.wall(
        0,
        3.48,
        hd + 0.056,
        2.32,
        0.46,
        0,
        umedaFaceMaterial(
          { jp: 'エレベーター · 1F 水の路', en: 'Shuttle Lift · 1F–2F', floor: code, icons: ['elevator'] },
          2.32,
          0.46,
          'inogate',
          `INOGATE Shuttle Lift ${code}`,
        ),
      )
      b.block(0, 0.016, hd + 0.48, 1.56, 0.018, 0.34, 0xf0f331, jrPbr().tactilePbr)
    }
    b.finish(100)

    const wHalf = y === 0 ? 1.11 : doorHalf
    const hLeaf = y === 0 ? 2.64 : doorH - 0.04
    const leafGeo = new T.BoxGeometry(wHalf, hLeaf, 0.068)
    const leafZ = y === 0 ? hd + 0.181 : hd - 0.16
    const leaves = sides.map((s) => {
      const m = new T.Mesh(leafGeo, doorMetal)
      m.position.set(s * (wHalf / 2 + 0.006), hLeaf / 2, leafZ)
      g.add(m)
      return m
    })
    return {
      g,
      y,
      slide(open: number) {
        const q = wHalf / 2 + 0.006 + Math.max(0, Math.min(1, open)) * (wHalf - 0.12)
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  const cabin = buildCabin(scene, led.material)
  cabin.root.name = 'INOGATE Shuttle lift cabin'
  cabin.root.position.set(sx, 14.5, sz)
  cabin.root.rotation.y = shaft.yaw

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - sx, p.z - sz)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    for (const { g, y, slide } of portals) {
      g.visible = dist < 110 && Math.abs(p.y - y) < 8.5
      slide(docked && Math.abs(ride.y - y) < 0.08 ? open : 0)
    }
    cabin.root.visible = !!ride
    if (!ride) {
      cabin.root.position.set(sx, 14.5, sz)
      if (dist < 42) {
        const nearest = inogateShuttleLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(inogateShuttleLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(inogateShuttleLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.root.position.set(sx, ride.y, sz)
    cabin.setDoors(open)
  }
}

function buildOfficeShuttleCabin(scene: T.Scene, ledMat: T.Material, doorMat: T.Material) {
  const pbr = oscRetailPbr()
  const { x: sx, z: sz, shaft } = inogateOfficeShuttleLift
  const root = new T.Group()
  root.name = 'INOGATE Office Shuttle EV5 cabin'
  root.position.set(sx, 30.0, sz) // parked cleanly above 6F ceiling (y in [22, 28]) when idle
  root.rotation.y = shaft.yaw
  scene.add(root)

  const b = new Batch(root)
  const w = 2.22
  const d = shaft.depth - 0.24 // 2.42
  const h = 2.46

  // Matte charcoal stone floor & architectural dark ceiling with twin crisp linear LED coves
  b.block(0, 0.035, 0, w, 0.07, d, 0x26272a, pbr.darkCharcoalFrame)
  b.block(0, h - 0.04, 0, w, 0.08, d, 0x1b1c1f, pbr.darkCharcoalFrame)
  for (const s of sides) {
    b.block(s * 0.62, h - 0.086, 0, 0.11, 0.02, d - 0.36, 0xfff5e2, glow)
  }

  // Rear dark walnut wall + beveled architectural mirror + brushed brass handrail
  b.block(0, h / 2, -d / 2 + 0.04, w, h - 0.08, 0.08, 0xffffff, pbr.walnut)
  b.block(0, 1.38, -d / 2 + 0.094, w - 0.36, 1.24, 0.018, 0xc2cbd2, pbr.brushedAluminum)
  b.block(0, 0.88, -d / 2 + 0.145, w - 0.32, 0.042, 0.042, 0xffffff, pbr.brushedBronze)

  // Matte dark charcoal + warm walnut recessed side panels & brass handrails
  for (const s of sides) {
    b.block(s * (w / 2 - 0.04), h / 2, 0, 0.08, h - 0.08, d - 0.12, 0x242528, pbr.darkCharcoalFrame)
    b.block(s * (w / 2 - 0.088), 1.42, 0, 0.024, 1.48, d - 0.44, 0xffffff, pbr.walnut)
    b.block(s * (w / 2 - 0.125), 0.88, 0, 0.04, 0.04, d - 0.36, 0xffffff, pbr.brushedBronze)
  }

  // Front charcoal return mullions around doorway + live 1F/2F/6F overhead LED display
  for (const s of sides) {
    b.block(s * (w / 2 - 0.11), h / 2, d / 2 - 0.05, 0.22, h - 0.08, 0.09, 0x232427, pbr.darkCharcoalFrame)
  }
  b.block(0, h - 0.12, d / 2 - 0.05, w - 0.42, 0.16, 0.09, 0x1b1c1f, pbr.darkCharcoalFrame)
  b.wall(0, h - 0.12, d / 2 - 0.108, 0.46, 0.14, pi, ledMat)

  // Operating panel (1F / 2F / 6F illuminated buttons) & bilingual directory on east side wall
  b.block(-w / 2 + 0.105, 1.16, 0.56, 0.036, 0.82, 0.24, 0x18191b, pbr.darkCharcoalFrame)
  for (let i = 0; i < 3; i++) {
    b.block(-w / 2 + 0.128, 0.96 + i * 0.14, 0.56, 0.014, 0.07, 0.074, 0xffe4ad, glow)
  }
  b.wall(-w / 2 + 0.106, 1.4, -0.08, 0.56, 0.64, pi / 2, officeShuttleCabinDirectory())

  b.finish()

  const innerGeo = new T.BoxGeometry(0.88, 2.24, 0.036)
  onResetArt(() => innerGeo.dispose())
  const innerLeaves = sides.map((s) => {
    const leaf = new T.Mesh(innerGeo, doorMat)
    leaf.position.set(s * 0.445, 1.15, d / 2 - 0.05)
    root.add(leaf)
    return leaf
  })

  root.traverse((o) => o.layers.set(cabinLayer))
  root.visible = false
  return {
    root,
    setDoors(open: number) {
      const shift = Math.max(0, Math.min(1, open)) * 0.78
      innerLeaves[0].position.x = -0.445 - shift
      innerLeaves[1].position.x = 0.445 + shift
    },
  }
}

function buildOfficeShuttleBank(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const led = floorDisplay('1F')
  const brassPlaque = officeShuttleBrassPlaque()
  const matteDoorMat = new T.MeshStandardMaterial({
    name: 'INOGATE Office Shuttle Matte Black Door',
    color: 0x26272a,
    roughness: 0.42,
    metalness: 0.54,
    emissive: 0x101113,
    emissiveIntensity: 0.18,
    side: T.FrontSide,
  })
  onResetArt(() => matteDoorMat.dispose())

  const { x: sx, z: sz, shaft } = inogateOfficeShuttleLift
  const d = shaft.depth // 2.66
  const hd = d / 2 // 1.33 -> local +hd = world z = -63.61 (north door plane)
  const doorHalf = 0.88
  const doorH = 2.46
  const carPitch = 2.94
  const bankHalfW = 4.41 // spans x in [-224.01, -215.19]
  const ribTints = [0xd2d6d8, 0xc4c8cb, 0xd8dcde, 0xbcc0c4] as const

  const addRibbedCourses = (
    b: Batch,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    faceZ: number,
    seed: number,
  ) => {
    const rng = random(seed)
    const w = x1 - x0
    const rows = Math.max(1, Math.floor((y1 - y0) / 0.24))
    const cols = Math.max(1, Math.ceil(w / 1.1))
    for (let k = 0; k < rows; k++) {
      const ry = y0 + (k + 0.5) * 0.24
      for (let j = 0; j < cols; j++) {
        const l = j === 0 ? x0 : x0 + ((j - (k % 2) * 0.4) * w) / cols
        const h = j === cols - 1 ? x1 : x0 + ((j + 1 - (k % 2) * 0.4) * w) / cols
        if (h - l < 0.08) continue
        const t = 0.032 + rng() * 0.022
        b.block(
          (l + h) / 2,
          ry,
          faceZ + t / 2,
          h - l - 0.014,
          0.222,
          t,
          ribTints[Math.floor(rng() * ribTints.length)],
          pbr.travertine,
        )
      }
    }
  }

  const leafGeo = new T.BoxGeometry(doorHalf, doorH - 0.02, 0.052)
  const seamGeo = new T.BoxGeometry(0.014, doorH - 0.02, 0.058)
  onResetArt(() => {
    leafGeo.dispose()
    seamGeo.dispose()
  })

  const portals = inogateOfficeShuttleLift.levels.map((y, idx) => {
    const code = liftFloor(inogateOfficeShuttleLift.numbers[idx])
    const g = new T.Group()
    g.name = `INOGATE Office Shuttle EV3-EV6 ${code}`
    g.position.set(sx, y, sz)
    g.rotation.y = shaft.yaw // local +Z = world -Z (north), local +X = world -X (west)
    scene.add(g)

    const b = new Batch(g)

    // Recessed matte-dark inner shaft enclosure behind active center car (EV5)
    // so open animated doors always show a clean framed cavity & lit cabin.
    const innerH = y === 22 ? 2.66 : 2.94
    const innerY0 = y === 22 ? 0.03 : 0.02
    const shaftD = d - 0.26 // 2.40
    for (const s of sides) {
      b.block(s * 1.18, innerY0 + innerH / 2, hd - 0.14 - shaftD / 2, 0.08, innerH, shaftD, 0x1a1b1d, pbr.darkCharcoalFrame)
    }
    b.block(0, innerY0 + innerH / 2, -hd + 0.06, 2.44, innerH, 0.08, 0x1a1b1d, pbr.darkCharcoalFrame)
    b.block(0, innerY0 + innerH - 0.04, hd - 0.14 - shaftD / 2, 2.44, 0.08, shaftD, 0x1a1b1d, pbr.darkCharcoalFrame)

    if (y === 0) {
      // 1F Water Walk Shuttle EV Hall bank (x in [-224.01, -215.19], z = -63.61)
      // Outer piers, hollow-pocket inter-car stone piers, flanking matte-black cars (EV4/EV6),
      // active center car (EV5) jambs, live LED, header fascia & brass 1·2·6 plaque.
      const bankH = 4.58
      addShaftCollar(b, {
        cx: 0,
        cz: 0,
        width: shaft.width,
        depth: d,
        yLo: 4.66,
        yHi: 5.99,
        wallColor: 0x2c3036,
        accentColor: bronze,
        thickness: 0.06,
        outset: 0.025,
      })
      for (const s of sides) {
        // Outer piers [-4.41, -3.86] and [3.86, 4.41]
        b.block(s * 4.135, bankH / 2, hd - 0.1, 0.55, bankH, 0.2, 0xcad0d2, pbr.travertine)
        addRibbedCourses(b, s < 0 ? -4.4 : 3.87, s < 0 ? -3.87 : 4.4, 0.12, bankH - 0.08, hd, 1001 + s)
        // Thin front stone skin on inter-car piers [1.02, 1.94] and [-1.94, -1.02] (z in [hd - 0.06, hd])
        // leaving z in [hd - 0.16, hd - 0.07] hollow as a clean door pocket for active EV5 sliding leaves.
        b.block(s * 1.48, bankH / 2, hd - 0.03, 0.92, bankH, 0.06, 0xcad0d2, pbr.travertine)
        addRibbedCourses(b, s < 0 ? -1.93 : 1.03, s < 0 ? -1.03 : 1.93, 0.12, bankH - 0.08, hd, 1020 + s)
        // Call button pedestals proud of stone courses (max stone face hd + 0.054)
        b.block(s * 1.48, 1.12, hd + 0.076, 0.14, 0.34, 0.036, 0x1c1d20, pbr.darkCharcoalFrame)
        b.block(s * 1.48, 1.18, hd + 0.1, 0.048, 0.048, 0.014, 0xffe4ad, glow)
        b.block(s * 1.48, 1.06, hd + 0.1, 0.048, 0.048, 0.014, 0xffe4ad, glow)
      }
      // Upper stone fascia spanning across all 3 bays above y = 2.66
      b.block(0, 3.6, hd - 0.03, bankHalfW * 2 - 0.04, 1.88, 0.06, 0xcad0d2, pbr.travertine)
      addRibbedCourses(b, -3.86, 3.86, 2.68, 4.5, hd, 1040)

      // Active center car EV5 matte-black portal frame (z in [hd - 0.06, hd + 0.08]) & live LED
      for (const s of sides) {
        b.block(s * (doorHalf + 0.07), doorH / 2, hd + 0.01, 0.14, doorH, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
      }
      b.block(0, doorH + 0.1, hd + 0.01, doorHalf * 2 + 0.28, 0.2, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
      b.block(0, doorH - 0.018, hd + 0.06, doorHalf * 2 - 0.08, 0.026, 0.034, 0xfff0d4, glow)
      b.block(0, doorH + 0.28, hd + 0.076, 0.5, 0.21, 0.032, 0x1a1b1d, pbr.darkCharcoalFrame)
      b.wall(0, doorH + 0.28, hd + 0.098, 0.44, 0.16, 0, led.material)

      // Flanking matte-black shuttle cars (EV4 west at +2.94, EV6 east at -2.94)
      for (const s of sides) {
        const cx = s * carPitch
        for (const dSide of sides) {
          b.block(cx + dSide * (doorHalf + 0.07), doorH / 2, hd + 0.01, 0.14, doorH, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
          b.block(
            cx + dSide * (doorHalf / 2),
            doorH / 2,
            hd - 0.11,
            doorHalf,
            doorH - 0.02,
            0.052,
            0xffffff,
            matteDoorMat,
          )
        }
        b.block(cx, doorH / 2, hd - 0.106, 0.014, doorH - 0.02, 0.058, 0x141517, pbr.darkCharcoalFrame)
        b.block(cx, doorH + 0.1, hd + 0.01, doorHalf * 2 + 0.28, 0.2, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
        b.block(cx, doorH - 0.018, hd + 0.06, doorHalf * 2 - 0.08, 0.026, 0.034, 0xfff0d4, glow)
        b.block(cx, doorH + 0.28, hd + 0.072, 0.48, 0.23, 0.024, 0x1a1b1d, pbr.darkCharcoalFrame)
        b.wall(cx, doorH + 0.28, hd + 0.09, 0.44, 0.2, 0, floorPlaque('1F'))
      }

      // Crisp 1F header frieze & brushed brass 1 · 2 · 6 pier plaque (strictly proud of stone courses)
      b.block(0, 3.68, hd + 0.082, 4.46, 0.62, 0.048, 0x1c1d20, pbr.darkCharcoalFrame)
      b.wall(
        0,
        3.68,
        hd + 0.114,
        4.34,
        0.54,
        0,
        umedaFaceMaterial(
          {
            jp: 'シャトルエレベーター (EV3–EV6)  1F・2F・6F',
            en: '6F Sky Lobby · TSUTAYA · SHARE LOUNGE',
            floor: '1F',
            icons: ['elevator'],
          },
          4.34,
          0.54,
          'inogate',
          'INOGATE 1F Office Shuttle Header',
        ),
      )
      // Outer pier brushed-brass plaque strictly clear of ±3.96 EV4/EV6 black jambs
      b.block(4.185, 2.18, hd + 0.074, 0.4, 0.59, 0.018, 0x1a1b1d, pbr.darkCharcoalFrame)
      b.wall(4.185, 2.18, hd + 0.088, 0.38, 0.57, 0, brassPlaque)
      // Tactile warning pad at 1F active landing approach
      b.block(0, 0.016, hd + 0.54, 1.56, 0.018, 0.34, 0xf0f331, jrPbr().tactilePbr)
    } else if (y === 6) {
      // 2F Colour Walk: integrated seamlessly into liftFronts[1] center car (i === 1)
      // with ZERO coplanar overlap against inogate.ts's ribbed-stone surround & flanking cars!
      // Inter-car ribbed-stone piers [1.02, 1.66] and [-1.66, -1.02] sit at z in [hd + 0.07, hd + 0.15],
      // leaving z in [hd - 0.02, hd + 0.06] hollow as a clean door pocket for animated sliding leaves.
      for (const s of sides) {
        b.block(s * 1.34, 1.53, hd + 0.11, 0.64, 3.06, 0.08, 0xcad0d2, pbr.travertine)
        addRibbedCourses(b, s < 0 ? -1.65 : 1.03, s < 0 ? -1.03 : 1.65, 0.12, 3.0, hd + 0.15, 2020 + s)
        // Call button pedestal proud of ribbed stone courses (max face hd + 0.204)
        b.block(s * 1.38, 1.12, hd + 0.228, 0.14, 0.34, 0.036, 0x1c1d20, pbr.darkCharcoalFrame)
        b.block(s * 1.38, 1.18, hd + 0.252, 0.048, 0.048, 0.014, 0xffe4ad, glow)
        b.block(s * 1.38, 1.06, hd + 0.252, 0.048, 0.048, 0.014, 0xffe4ad, glow)
      }
      // Matte-black center car EV5 portal jambs & transom (z in [hd + 0.07, hd + 0.21])
      for (const s of sides) {
        b.block(s * (doorHalf + 0.07), doorH / 2, hd + 0.14, 0.14, doorH, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
        b.block(s * (doorHalf + 0.12), 1.68, hd + 0.22, 0.016, 1.04, 0.016, 0xfeb376, glow)
      }
      b.block(0, doorH + 0.3, hd + 0.14, doorHalf * 2 + 0.28, 0.6, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
      b.block(0, doorH - 0.018, hd + 0.18, doorHalf * 2 - 0.08, 0.026, 0.034, 0xfff0d4, glow)
      // Live 1F/2F/6F LED indicator proud of transom
      b.block(0, doorH + 0.28, hd + 0.236, 0.5, 0.21, 0.032, 0x1a1b1d, pbr.darkCharcoalFrame)
      b.wall(0, doorH + 0.28, hd + 0.258, 0.44, 0.16, 0, led.material)
      // Bilingual 2F header sign proud of inogate.ts's ribbed-stone fascia (max face hd + 0.15)
      b.block(0, 3.55, hd + 0.222, 4.54, 0.62, 0.05, 0x1c1d20, pbr.darkCharcoalFrame)
      b.wall(
        0,
        3.55,
        hd + 0.254,
        4.42,
        0.54,
        0,
        umedaFaceMaterial(
          {
            jp: 'シャトルエレベーター (1F・2F・6F)  6F スカイロビー',
            en: 'Shuttle Elevators · 1F Water Walk / 6F Sky Lobby',
            floor: '2F',
            icons: ['elevator'],
          },
          4.42,
          0.54,
          'inogate',
          'INOGATE 2F Office Shuttle Header',
        ),
      )
      // Brushed brass 1 · 2 · 6 floor plaque centered cleanly on west inter-car pier [1.02, 1.587]
      b.block(1.305, 2.08, hd + 0.218, 0.4, 0.59, 0.018, 0x1a1b1d, pbr.darkCharcoalFrame)
      b.wall(1.305, 2.08, hd + 0.232, 0.38, 0.57, 0, brassPlaque)
      // Tactile warning pad at 2F active landing approach
      b.block(0, 0.016, hd + 0.56, 1.56, 0.018, 0.34, 0xf0f331, jrPbr().tactilePbr)
      addShaftCollar(b, {
        cx: 0,
        cz: 0,
        width: shaft.width,
        depth: d,
        yLo: 5.045,
        yHi: 5.425,
        wallColor: 0x2c3036,
        accentColor: bronze,
        thickness: 0.06,
        outset: 0.025,
      })
    } else {
      // 6F Sky Lobby (y = 22): wide-open 100% PUBLIC ribbed-stone EV3-EV6 portal archway
      // (NO security glass doors, matching 6f_sky_lobby_shuttle_exit_2026.webp).
      // Fits strictly inside x in [-224.01, -215.19] x z in [-63.61, -60.95] x y in [22.02, 27.44]
      // meeting the 6F slatted wood ceiling seamlessly with zero vertical gap.
      const bankH = 5.42
      const yBase = 0.02
      // Solid rear back wall (z in [-hd + 0.02, -hd + 0.26]) & top cap (y in [5.34, 5.44])
      b.block(0, yBase + bankH / 2, -hd + 0.14, bankHalfW * 2 - 0.04, bankH, 0.24, 0x222326, pbr.darkCharcoalFrame)
      b.block(0, yBase + bankH - 0.05, 0, bankHalfW * 2 - 0.04, 0.1, d - 0.06, 0x222326, pbr.darkCharcoalFrame)
      // Disjoint flanking shaft enclosures (x in [1.29, 4.14], z in [-hd + 0.28, hd - 0.18]) &
      // outer ribbed-stone side return walls (x in [4.16, 4.40], z in [-hd + 0.26, hd - 0.24])
      for (const s of sides) {
        b.block(s * 2.715, yBase + (bankH - 0.12) / 2, -0.04, 2.85, bankH - 0.12, d - 0.46, 0x242528, pbr.darkCharcoalFrame)
        b.block(s * 4.28, yBase + (bankH - 0.12) / 2, 0.01, 0.24, bankH - 0.12, d - 0.5, 0xcad0d2, pbr.travertine)
        // Outer front ribbed-stone piers [-4.41, -3.86] and [3.86, 4.41] (z in [hd - 0.24, hd])
        b.block(s * 4.135, yBase + bankH / 2, hd - 0.12, 0.55, bankH, 0.24, 0xcad0d2, pbr.travertine)
        addRibbedCourses(b, s < 0 ? -4.4 : 3.87, s < 0 ? -3.87 : 4.4, 0.14, yBase + bankH - 0.04, hd, 6001 + s)
        // Thin front stone skin on inter-car piers [1.02, 1.94] and [-1.94, -1.02] (z in [hd - 0.06, hd])
        // leaving z in [hd - 0.16, hd - 0.07] hollow as a clean door pocket for active EV5 sliding leaves.
        b.block(s * 1.48, yBase + bankH / 2, hd - 0.03, 0.92, bankH, 0.06, 0xcad0d2, pbr.travertine)
        addRibbedCourses(b, s < 0 ? -1.93 : 1.03, s < 0 ? -1.03 : 1.93, 0.14, yBase + bankH - 0.04, hd, 6020 + s)
        // Brushed brass 1 · 2 · 6 floor directory plaques strictly clear of ±3.96 EV4/EV6 black jambs
        b.block(s * 4.185, 2.28, hd + 0.074, 0.4, 0.59, 0.018, 0x1a1b1d, pbr.darkCharcoalFrame)
        b.wall(s * 4.185, 2.28, hd + 0.088, 0.38, 0.57, 0, brassPlaque)
        // Illuminated call button pedestals on both inter-car piers
        b.block(s * 1.48, 1.12, hd + 0.076, 0.14, 0.34, 0.036, 0x1c1d20, pbr.darkCharcoalFrame)
        b.block(s * 1.48, 1.18, hd + 0.1, 0.048, 0.048, 0.014, 0xffe4ad, glow)
        b.block(s * 1.48, 1.06, hd + 0.1, 0.048, 0.048, 0.014, 0xffe4ad, glow)
      }
      // Tall upper ribbed-stone spandrel wall above doorways (y = 2.68..5.44)
      const spandrelY0 = 2.68
      const spandrelH = yBase + bankH - spandrelY0
      b.block(0, spandrelY0 + spandrelH / 2, hd - 0.03, bankHalfW * 2 - 0.04, spandrelH, 0.06, 0xcad0d2, pbr.travertine)
      addRibbedCourses(b, -3.86, 3.86, 2.7, yBase + bankH - 0.04, hd, 6040)

      // Signature warm architectural glossy-dark soffit fascia & linear LED strip across entire archway
      b.block(0, 3.24, hd + 0.12, bankHalfW * 2 - 0.08, 0.14, 0.16, 0x191a1d, pbr.darkCharcoalFrame)
      b.block(0, 3.158, hd + 0.13, bankHalfW * 2 - 0.24, 0.022, 0.065, 0xfff0d0, glow)

      // Active center car EV5 matte-black portal frame (z in [hd - 0.06, hd + 0.08]) & live LED
      for (const s of sides) {
        b.block(s * (doorHalf + 0.07), yBase + doorH / 2, hd + 0.01, 0.14, doorH, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
      }
      b.block(0, yBase + doorH + 0.1, hd + 0.01, doorHalf * 2 + 0.28, 0.2, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
      b.block(0, yBase + doorH - 0.018, hd + 0.06, doorHalf * 2 - 0.08, 0.026, 0.034, 0xfff0d4, glow)
      b.block(0, yBase + doorH + 0.28, hd + 0.076, 0.5, 0.21, 0.032, 0x1a1b1d, pbr.darkCharcoalFrame)
      b.wall(0, yBase + doorH + 0.28, hd + 0.098, 0.44, 0.16, 0, led.material)

      // Flanking decorative shuttle cars (EV4 west at +2.94, EV6 east at -2.94)
      for (const s of sides) {
        const cx = s * carPitch
        for (const dSide of sides) {
          b.block(cx + dSide * (doorHalf + 0.07), yBase + doorH / 2, hd + 0.01, 0.14, doorH, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
          b.block(
            cx + dSide * (doorHalf / 2),
            yBase + doorH / 2,
            hd - 0.11,
            doorHalf,
            doorH - 0.02,
            0.052,
            0xffffff,
            matteDoorMat,
          )
        }
        b.block(cx, yBase + doorH / 2, hd - 0.106, 0.014, doorH - 0.02, 0.058, 0x141517, pbr.darkCharcoalFrame)
        b.block(cx, yBase + doorH + 0.1, hd + 0.01, doorHalf * 2 + 0.28, 0.2, 0.14, 0x1c1d20, pbr.darkCharcoalFrame)
        b.block(cx, yBase + doorH - 0.018, hd + 0.06, doorHalf * 2 - 0.08, 0.026, 0.034, 0xfff0d4, glow)
        b.block(cx, yBase + doorH + 0.28, hd + 0.072, 0.48, 0.23, 0.024, 0x1a1b1d, pbr.darkCharcoalFrame)
        b.wall(cx, yBase + doorH + 0.28, hd + 0.09, 0.44, 0.2, 0, floorPlaque('6F'))
      }

      // Bilingual 6F Shuttle Bank header frieze above soffit strip (proud of stone courses)
      b.block(0, 3.88, hd + 0.082, 4.74, 0.62, 0.048, 0x1c1d20, pbr.darkCharcoalFrame)
      b.wall(
        0,
        3.88,
        hd + 0.114,
        4.62,
        0.54,
        0,
        umedaFaceMaterial(
          {
            jp: 'シャトルエレベーター (EV3–EV6)  1F 水の路 · 2F 彩の路',
            en: 'Shuttle Elevators (EV3-EV6) · Direct to 1F / 2F',
            floor: '6F',
            icons: ['elevator'],
          },
          4.62,
          0.54,
          'inogate',
          'INOGATE 6F Office Shuttle Header',
        ),
      )

      // Subtle threshold tactile warning strip strictly above 6F walnut floor planks (y = 22.02)
      b.block(0, 0.042, hd + 0.48, 1.56, 0.012, 0.34, 0xe4e436, jrPbr().tactilePbr)
    }

    b.finish(105)

    // Animated center-parting matte-black sliding doors for active EV5 car
    const leafZ = y === 6 ? hd + 0.02 : hd - 0.11
    const leafCenterY = (y === 22 ? 0.02 : 0) + doorH / 2
    const leaves = sides.map((s) => {
      const m = new T.Mesh(leafGeo, matteDoorMat)
      m.position.set(s * (doorHalf / 2), leafCenterY, leafZ)
      if (s === -1) {
        const seam = new T.Mesh(seamGeo, pbr.darkCharcoalFrame)
        seam.position.set(doorHalf / 2 - 0.004, 0, 0.002)
        m.add(seam)
      }
      g.add(m)
      return m
    })
    return {
      g,
      y,
      slide(open: number) {
        const q = doorHalf / 2 + Math.max(0, Math.min(1, open)) * (doorHalf - 0.08)
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  const cabin = buildOfficeShuttleCabin(scene, led.material, matteDoorMat)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - sx, p.z - sz)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    for (const { g, y, slide } of portals) {
      g.visible = (dist < 110 && Math.abs(p.y - y) < 8.5) || (!!ride && Math.abs(ride.y - y) < 4)
      slide(docked && Math.abs(ride.y - y) < 0.08 ? open : 0)
    }
    cabin.root.visible = !!ride
    if (!ride) {
      cabin.root.position.set(sx, 30.0, sz)
      cabin.setDoors(0)
      if (dist < 46) {
        const nearest = inogateOfficeShuttleLift.levels.reduce(
          (best, lv, i) =>
            Math.abs(lv - p.y) < Math.abs(inogateOfficeShuttleLift.levels[best] - p.y) ? i : best,
          0,
        )
        led.draw(liftFloor(inogateOfficeShuttleLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.root.position.set(sx, ride.y, sz)
    cabin.setDoors(open)
  }
}

export function inogateLiftArt(scene: T.Scene) {
  const led = floorDisplay('2F')
  const landingWalls = inogateLift.levels.map((y) => ({ y, g: buildLandingWall(scene, y, led.material) }))
  const doorRoot = new T.Group()
  doorRoot.name = 'INOGATE BARCHICA03 lift doors'
  scene.add(doorRoot)
  const doors = new Map(inogateLift.levels.map((y) => [y, doorPair(doorRoot, y)]))
  const cabin = buildCabin(scene, led.material)
  const shuttle = buildShuttleBank(scene)
  const officeShuttle = buildOfficeShuttleBank(scene)

  return (time: number, p: Pos, ride?: LiftRide) => {
    const mainRide = ride?.lift === inogateLift ? ride : undefined
    const shuttleRide = ride?.lift === inogateShuttleLift ? ride : undefined
    const officeShuttleRide = ride?.lift === inogateOfficeShuttleLift ? ride : undefined
    shuttle(time, p, shuttleRide)
    officeShuttle(time, p, officeShuttleRide)

    const near = Math.hypot(p.x - inogateAlcoveX, p.z - inogateLiftFrontZ) < 120
    doorRoot.visible = near || !!mainRide
    for (const { y, g } of landingWalls) {
      g.visible = (near && Math.abs(p.y - y) < 14) || !!mainRide
    }

    if (mainRide) {
      const docked = mainRide.y === mainRide.from || mainRide.y === mainRide.to
      const open = docked ? mainRide.open : 0
      const dir: -1 | 0 | 1 = mainRide.moving ? (mainRide.to > mainRide.from ? 1 : -1) : 0
      led.draw(liftFloor(mainRide.floor), dir)
      cabin.root.visible = true
      cabin.root.position.y = mainRide.y
      cabin.setDoors(open)
      for (const [y, set] of doors) {
        set(docked && Math.abs(y - mainRide.y) < 0.08 ? open : 0)
      }
    } else {
      cabin.root.visible = false
      cabin.root.position.y = 30.0
      cabin.setDoors(0)
      for (const [, set] of doors) set(0)
      if (near) {
        const nearest = inogateLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(inogateLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(inogateLift.numbers[nearest]), 0)
      }
    }
  }
}
