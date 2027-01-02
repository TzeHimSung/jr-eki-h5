import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import { sanbangaiLift } from './sanbangaiLiftLayout.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const creamStone = 0xffffff
const warmStone = 0xf4ece2
const maroon = 0x5c1a2d
const darkBronze = 0x2a2224
const brass = 0xc9a360
const darkFloor = 0x767072

function createDoorMetal() {
  const mat = new T.MeshStandardMaterial({
    color: 0xa79789,
    roughness: 0.32,
    metalness: 0.78,
    emissive: 0x2c2422,
    emissiveIntensity: 0.24,
  })
  onResetArt(() => mat.dispose())
  return mat
}

function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#1d1216'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#c9a360'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd57a'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 64, '#fff2d2', 760, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return { draw, material }
}

function cabinDirectory() {
  const map = canvas(384, 420, (c) => {
    c.fillStyle = '#1e1417'
    c.fillRect(0, 0, 384, 420)
    c.fillStyle = '#7c243d'
    c.fillRect(0, 0, 384, 12)
    label(c, 'HANKYU SANBANGAI', 192, 48, 26, '#e8cfa0', 740, 'center')
    label(c, '北館 エレベーター', 192, 82, 24, '#fff7ec', 600, 'center')
    const rows = [
      ['1F', 'BRICK MUSEUM・茶屋町口'],
      ['B1', 'キデイランド・ポポンデッタ'],
      ['B2', 'UMEDA FOOD HALL'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 148 + i * 86
      c.fillStyle = '#5a3a43'
      c.fillRect(24, y - 24, 336, 2)
      label(c, fl, 40, y + 16, 38, '#ffd98a', 760, 'left')
      label(c, desc, 118, y + 16, 21, '#f5efe6', 540, 'left', 244)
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

function landingPortal(
  scene: T.Scene,
  y: number,
  floorNum: number,
  ledMat: T.Material,
  doorMetal: T.Material,
  leafGeo: T.BoxGeometry,
) {
  const retail = oscRetailPbr()
  const jr = jrPbr()
  const stone = retail.champagneLimestone
  const { shaft } = sanbangaiLift
  const d = shaft.depth / 2 // 1.72
  const hw = shaft.width / 2 // 1.43
  // Align flush with each level's ceiling underside (B2 foodHall 4.35, B1 Sanbangai 4.01, 1F canopy 4.35)
  const h = y === -6 ? 4.01 : 4.35
  const code = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'Hankyu Sanbangai lift ' + code
  g.position.set(sanbangaiLift.x, y, sanbangaiLift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const doorH = 2.4
  const doorHalf = 0.86

  // Non-overlapping Hankyu maroon & champagne travertine enclosure
  b.block(0, h / 2, -d + 0.14, shaft.width - 0.56, h, 0.26, warmStone, stone)
  for (const s of sides) {
    b.block(s * (hw - 0.14), h / 2, 0, 0.26, h, shaft.depth - 0.56, warmStone, stone)
    b.block(s * (hw - 0.01), h / 2, -d + 0.02, 0.08, h - 0.02, 0.08, darkBronze, steel)
    b.block(s * (hw - 0.01), h / 2, d - 0.02, 0.08, h - 0.02, 0.08, darkBronze, steel)
    b.block(s * (hw + 0.012), 0.14, 0, 0.036, 0.24, shaft.depth - 0.14, maroon, jr.paintedSteel)
    b.block(s * (hw + 0.014), h - 0.34, 0, 0.036, 0.16, shaft.depth - 0.12, maroon, jr.paintedSteel)
    b.block(s * (hw + 0.018), h - 0.16, 0, 0.028, 0.04, shaft.depth - 0.2, warm, glow)
  }
  b.block(0, 0.14, -d - 0.012, shaft.width - 0.14, 0.24, 0.036, maroon, jr.paintedSteel)
  b.block(0, h - 0.34, -d - 0.014, shaft.width - 0.12, 0.16, 0.036, maroon, jr.paintedSteel)

  // Front (+Z) flanking piers & header
  const pierW = hw - doorHalf - 0.04
  for (const s of sides) {
    b.block(s * (doorHalf + pierW / 2), h / 2, d - 0.13, pierW, h, 0.24, creamStone, stone)
  }
  b.block(0, doorH + (h - doorH) / 2, d - 0.13, doorHalf * 2, h - doorH - 0.02, 0.24, creamStone, stone)
  b.block(0, h - 0.34, d + 0.014, shaft.width - 0.12, 0.16, 0.036, maroon, jr.paintedSteel)

  // Interlayer plenum shaft collar sealing B2->B1 (4.35..6.00) & B1->1F (4.01..6.00)
  if (y < 0) {
    addShaftCollar(b, {
      cx: 0,
      cz: 0,
      width: shaft.width,
      depth: shaft.depth,
      yLo: h - 0.015,
      yHi: 5.996,
      outset: 0.02,
      thickness: 0.06,
      wallColor: 0xffffff,
      accentColor: brass,
      wallMaterial: retail.darkCharcoalFrame,
    })
  }

  // On 1F (street-side open plaza), crown the freestanding shaft with a sleek
  // overhanging Hankyu pavilion weather canopy & warm recessed soffit light.
  if (y === 0) {
    b.block(0, h + 0.13, 0.28, shaft.width + 0.72, 0.22, shaft.depth + 1.18, darkBronze, steel)
    b.block(0, h + 0.25, 0.28, shaft.width + 0.78, 0.05, shaft.depth + 1.24, brass, steel)
    b.block(0, h + 0.01, d + 0.42, shaft.width + 0.32, 0.03, 0.14, warm, glow)
  }

  // Side directional plaques
  const sideSign = umedaFaceMaterial(
    { jp: '北館 エレベーター', en: 'Sanbangai North · B2–1F', floor: code, icons: ['elevator'] },
    2.4,
    0.46,
    'hankyu',
    `Sanbangai lift side ${code}`,
  )
  b.wall(hw + 0.032, 3.12, 0, 2.4, 0.46, pi / 2, sideSign)
  b.wall(-hw - 0.032, 3.12, 0, 2.4, 0.46, -pi / 2, sideSign)
  b.wall(0, 3.12, -d - 0.032, 2.4, 0.46, pi, sideSign)

  // Hankyu maroon & antique brass portal surround, LED indicator, and call buttons
  for (const s of sides) {
    b.block(s * (doorHalf + 0.11), doorH / 2 + 0.01, d + 0.025, 0.22, doorH, 0.09, maroon, steel)
    b.block(s * (doorHalf + 0.005), doorH / 2 + 0.01, d + 0.025, 0.028, doorH, 0.11, brass, steel)
  }
  b.block(0, doorH + 0.15, d + 0.03, doorHalf * 2 + 0.44, 0.28, 0.1, maroon, steel)
  b.block(0, doorH + 0.15, d + 0.088, 0.54, 0.22, 0.026, darkBronze, steel)
  b.wall(0, doorH + 0.15, d + 0.105, 0.45, 0.18, 0, ledMat)

  b.block(doorHalf + 0.34, 1.12, d + 0.04, 0.16, 0.44, 0.055, darkBronze, steel)
  b.block(doorHalf + 0.34, 1.2, d + 0.074, 0.062, 0.062, 0.018, 0xffe096, glow)
  b.block(doorHalf + 0.34, 1.04, d + 0.074, 0.062, 0.062, 0.018, 0xffe096, glow)

  // Hankyu bilingual header plaque
  const headerY = 3.22
  const headerMat = umedaFaceMaterial(
    {
      jp: '北館 エレベーター',
      en: 'Hankyu Sanbangai North · B2 / B1 / 1F',
      floor: code,
      icons: ['elevator'],
    },
    2.64,
    0.5,
    'hankyu',
    `Sanbangai lift header ${code}`,
  )
  b.block(0, headerY, d + 0.04, 2.7, 0.55, 0.07, darkBronze, steel)
  b.wall(0, headerY, d + 0.084, 2.64, 0.5, 0, headerMat)

  // Yellow tactile warning pad & guide strip
  const padZ = d + shaft.approach
  b.block(0, 0.015, padZ, 1.6, 0.024, 0.42, 0xf2c242, jr.tactilePbr)
  for (let i = -8; i <= 8; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.033, padZ + j * 0.078, 0.03, 0.014, 0.03, 0xffe05a, jr.tactilePbr)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, d + shaft.approach / 2, 0.032, 0.02, shaft.approach - 0.4, 0xf6c74a, jr.tactilePbr)
  }
  b.finish(86)

  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMetal)
    mesh.position.set(0.422 * s, doorH / 2 + 0.01, d - 0.045)
    mesh.userData.slideClosedX = 0.422 * s
    mesh.userData.slideOpenX = 1.18 * s
    g.add(mesh)
    return mesh
  })

  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.422 + 0.758 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function sanbangaiCabin(scene: T.Scene, ledMat: T.Material, doorMetal: T.Material) {
  const retail = oscRetailPbr()
  const jr = jrPbr()
  const stone = retail.champagneLimestone
  const g = new T.Group()
  g.name = 'Hankyu Sanbangai lift cabin'
  g.visible = false
  g.position.set(sanbangaiLift.x, 14, sanbangaiLift.z)
  g.rotation.y = sanbangaiLift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const w = 2.5,
    d = 3.12,
    h = 2.62,
    hw = w / 2,
    hd = d / 2

  b.block(0, -0.042, 0, w, 0.078, d, darkFloor, jr.flamedGranite)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, brass, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, darkBronze, steel)
  for (const x of [-0.55, 0.55]) {
    for (const z of [-0.84, 0, 0.84]) {
      b.block(x, h - 0.018, z, 0.86, 0.024, 0.64, 0xfff0d4, glow)
    }
  }
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, creamStone, stone)
    b.block(s * (hw - 0.008), 0.46, 0, 0.03, 0.88, d - 0.16, 0xffffff, retail.walnut)
    b.block(s * (hw - 0.012), 0.92, 0, 0.036, 0.04, d - 0.16, brass, steel)
    b.block(s * (hw - 0.01), h - 0.22, 0, 0.03, 0.1, d - 0.16, maroon, jr.paintedSteel)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.24, s * (hw - 0.08), 0.92, hd - 0.34, 0.042, brass, steel)
  }
  b.block(0, h / 2, -hd - 0.03, w - 0.04, h - 0.02, 0.06, warmStone, stone)
  b.block(0, 1.54, -hd + 0.015, 1.5, 1.36, 0.03, 0x90a3b0, steel)
  b.pipe(-hw + 0.16, 0.92, -hd + 0.1, hw - 0.16, 0.92, -hd + 0.1, 0.042, brass, steel)

  for (const s of sides) {
    b.block(s * 1.05, h / 2, hd - 0.035, 0.38, h - 0.04, 0.06, maroon, steel)
  }
  b.block(0, 2.48, hd - 0.035, w - 0.04, 0.24, 0.07, darkBronze, steel)
  b.wall(0, 2.48, hd - 0.078, 0.48, 0.18, pi, ledMat)

  b.block(hw - 0.02, 1.32, hd - 0.54, 0.04, 1.12, 0.44, darkBronze, steel)
  b.wall(hw - 0.046, 1.56, hd - 0.54, 0.38, 0.44, -pi / 2, cabinDirectory())
  const buttonY = (idx: number) => 0.88 + idx * 0.12
  for (let i = 0; i < sanbangaiLift.levels.length; i++) {
    b.block(hw - 0.044, buttonY(i), hd - 0.54, 0.018, 0.068, 0.16, 0x8f949a, steel)
  }
  b.finish()

  const activeBtnGeo = new T.BoxGeometry(0.022, 0.076, 0.172)
  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.visible = false
  g.add(activeBtn)

  const innerGeo = new T.BoxGeometry(0.84, 2.38, 0.04)
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
    innerGeo.dispose()
  })
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.422 * s, 1.19, hd - 0.06)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = 0.422 + 0.758 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select: (to: number, active: boolean) => {
      const idx = sanbangaiLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(hw - 0.048, buttonY(idx), hd - 0.54)
    },
  }
}

export function sanbangaiLiftArt(scene: T.Scene) {
  const led = floorDisplay('B1')
  const doorMetal = createDoorMetal()
  const leafGeo = new T.BoxGeometry(0.84, 2.4 - 0.02, 0.044)
  onResetArt(() => leafGeo.dispose())
  const portals = sanbangaiLift.levels.map((y, i) =>
    landingPortal(scene, y, sanbangaiLift.numbers[i], led.material, doorMetal, leafGeo),
  )
  const cabin = sanbangaiCabin(scene, led.material, doorMetal)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - sanbangaiLift.x, p.z - sanbangaiLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = dist < 95 && Math.abs(p.y - y) < 5.2
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) return
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(sanbangaiLift.x, ride.y, sanbangaiLift.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}
