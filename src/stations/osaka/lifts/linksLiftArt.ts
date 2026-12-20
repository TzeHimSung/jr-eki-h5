import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { linksLift } from './linksLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const lightStone = 0xdad5cc
const brightStone = 0xe6e2da
const charcoal = 0x24282e
const silver = 0xc5c9ce
const crimson = 0xb91c2b
const darkFloor = 0x2d3035

const stone = new T.MeshStandardMaterial({
  roughness: 0.68,
  metalness: 0.08,
  emissive: 0x44403a,
  emissiveIntensity: 0.34,
})
const doorMetal = new T.MeshStandardMaterial({
  color: 0xaeb3b9,
  roughness: 0.32,
  metalness: 0.8,
  emissive: 0x282b30,
  emissiveIntensity: 0.24,
})

function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#14171c'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#b91c2b'
    c.lineWidth = 5
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ff6b6b'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 64, '#ffffff', 760, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

function cabinDirectory() {
  const map = canvas(384, 420, (c) => {
    c.fillStyle = '#181b20'
    c.fillRect(0, 0, 384, 420)
    c.fillStyle = '#b91c2b'
    c.fillRect(0, 0, 384, 10)
    label(c, 'LINKS UMEDA', 192, 48, 28, '#ffdfe2', 740, 'center')
    label(c, 'ヨドバシ梅田 エレベーター', 192, 82, 22, '#ffffff', 600, 'center')
    const rows = [
      ['2F', 'カメラ売場・ユニクロ・連絡デッキ'],
      ['1F', '携帯電話・梅田駅 5号口'],
      ['B1', 'オイシイもの横丁・PC売場'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 148 + i * 86
      c.fillStyle = '#404650'
      c.fillRect(24, y - 24, 336, 2)
      label(c, fl, 40, y + 16, 38, '#ffd480', 760, 'left')
      label(c, desc, 118, y + 16, 21, '#f4f6f8', 540, 'left', 244)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function landingPortal(scene: T.Scene, y: number, floorNum: number, ledMat: T.Material) {
  const { shaft } = linksLift
  const d = shaft.depth / 2 // 1.72
  const hw = shaft.width / 2 // 1.43
  const h = y === -6 ? 4.02 : 5.12
  const code = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'LINKS UMEDA lift ' + code
  g.position.set(linksLift.x, y, linksLift.z)
  scene.add(g)

  const b = new Batch(g)
  const doorH = 2.4
  const doorHalf = 0.86

  // Freestanding light-stone shaft enclosure matching Yodobashi / LINKS pillars
  // Non-overlapping side, back, and front walls so coplanar count stays strictly 0
  b.block(0, h / 2, -d + 0.14, shaft.width - 0.56, h, 0.26, lightStone, stone)
  for (const s of sides) {
    b.block(s * (hw - 0.14), h / 2, 0, 0.26, h, shaft.depth - 0.56, lightStone, stone)
    // Corner aluminum trims & Yodobashi-signature crimson wraparound bands
    b.block(s * (hw - 0.01), h / 2, -d + 0.02, 0.08, h - 0.02, 0.08, charcoal, steel)
    b.block(s * (hw - 0.01), h / 2, d - 0.02, 0.08, h - 0.02, 0.08, charcoal, steel)
    b.block(s * (hw + 0.012), 0.14, 0, 0.036, 0.24, shaft.depth - 0.14, charcoal, steel)
    b.block(s * (hw + 0.014), h - 0.36, 0, 0.036, 0.14, shaft.depth - 0.12, crimson)
    b.block(s * (hw + 0.018), h - 0.18, 0, 0.028, 0.04, shaft.depth - 0.2, warm, glow)
  }
  b.block(0, 0.14, -d - 0.012, shaft.width - 0.14, 0.24, 0.036, charcoal, steel)
  b.block(0, h - 0.36, -d - 0.014, shaft.width - 0.12, 0.14, 0.036, crimson)

  // Front (+Z) flanking piers & upper header
  const pierW = hw - doorHalf - 0.04
  for (const s of sides) {
    b.block(s * (doorHalf + pierW / 2), h / 2, d - 0.13, pierW, h, 0.24, brightStone, stone)
  }
  b.block(0, doorH + (h - doorH) / 2, d - 0.13, doorHalf * 2, h - doorH - 0.02, 0.24, brightStone, stone)
  b.block(0, h - 0.36, d + 0.014, shaft.width - 0.12, 0.14, 0.036, crimson)

  // Side directional plaques on east/west cheeks & back wall
  const sideSign = umedaFaceMaterial(
    { jp: 'エレベーター', en: 'LINKS / Yodobashi · B1–2F', floor: code, icons: ['elevator'] },
    2.4,
    0.46,
    'links',
    `LINKS lift side ${code}`,
  )
  b.wall(hw + 0.032, 3.06, 0, 2.4, 0.46, pi / 2, sideSign)
  b.wall(-hw - 0.032, 3.06, 0, 2.4, 0.46, -pi / 2, sideSign)
  b.wall(0, 3.06, -d - 0.032, 2.4, 0.46, pi, sideSign)

  // Glossy charcoal & brushed aluminum door surround, live LED indicator, and call panel
  for (const s of sides) {
    b.block(s * (doorHalf + 0.11), doorH / 2 + 0.01, d + 0.025, 0.22, doorH, 0.09, charcoal, steel)
    b.block(s * (doorHalf + 0.005), doorH / 2 + 0.01, d + 0.025, 0.028, doorH, 0.11, silver, steel)
  }
  b.block(0, doorH + 0.15, d + 0.03, doorHalf * 2 + 0.44, 0.28, 0.1, charcoal, steel)
  b.block(0, doorH + 0.15, d + 0.088, 0.54, 0.22, 0.026, charcoal, steel)
  b.wall(0, doorH + 0.15, d + 0.105, 0.45, 0.18, 0, ledMat)

  // Call button column on right jamb (+X)
  b.block(doorHalf + 0.34, 1.12, d + 0.04, 0.16, 0.44, 0.055, charcoal, steel)
  b.block(doorHalf + 0.34, 1.2, d + 0.074, 0.062, 0.062, 0.018, 0xffe096, glow)
  b.block(doorHalf + 0.34, 1.04, d + 0.074, 0.062, 0.062, 0.018, 0xffe096, glow)

  // Bilingual LINKS / Yodobashi header sign
  const headerY = y === -6 ? 3.12 : 3.22
  const headerMat = umedaFaceMaterial(
    {
      jp: 'エレベーター',
      en: 'LINKS UMEDA / Yodobashi · B1 / 1F / 2F',
      floor: code,
      icons: ['elevator'],
    },
    2.64,
    0.5,
    'links',
    `LINKS lift header ${code}`,
  )
  b.block(0, headerY, d + 0.04, 2.7, 0.55, 0.07, charcoal, steel)
  b.wall(0, headerY, d + 0.084, 2.64, 0.5, 0, headerMat)

  // Yellow tactile warning pad & ribbed guide strip on south approach apron
  const padZ = d + shaft.approach
  b.block(0, 0.015, padZ, 1.6, 0.024, 0.42, 0xe1aa30)
  for (let i = -8; i <= 8; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.033, padZ + j * 0.078, 0.03, 0.014, 0.03, 0xffdd51)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, d + shaft.approach / 2, 0.032, 0.02, shaft.approach - 0.4, 0xf4bb42)
  }
  b.finish(86)

  // Animated landing door leaves sliding open smoothly
  const leafGeo = new T.BoxGeometry(0.84, doorH - 0.02, 0.044)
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

function linksCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'LINKS UMEDA lift cabin'
  g.visible = false
  // Park above 2F ceiling when idle so offline coplanar audit stays separated
  g.position.set(linksLift.x, 14, linksLift.z)
  scene.add(g)

  const b = new Batch(g)
  const w = 2.5,
    d = 3.12,
    h = 2.62,
    hw = w / 2,
    hd = d / 2

  b.block(0, -0.042, 0, w, 0.078, d, darkFloor, stone)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, silver, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, charcoal, steel)
  for (const x of [-0.55, 0.55]) {
    for (const z of [-0.84, 0, 0.84]) {
      b.block(x, h - 0.018, z, 0.86, 0.024, 0.64, 0xf8f9fc, glow)
    }
  }
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, brightStone, stone)
    b.block(s * (hw - 0.01), 0.14, 0, 0.036, 0.24, d - 0.16, charcoal, steel)
    b.block(s * (hw - 0.01), h - 0.22, 0, 0.03, 0.1, d - 0.16, crimson)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.24, s * (hw - 0.08), 0.92, hd - 0.34, 0.042, silver, steel)
  }
  b.block(0, h / 2, -hd - 0.03, w - 0.04, h - 0.02, 0.06, lightStone, stone)
  b.block(0, 1.54, -hd + 0.015, 1.5, 1.36, 0.03, 0x90a3b0, steel)
  b.pipe(-hw + 0.16, 0.92, -hd + 0.1, hw - 0.16, 0.92, -hd + 0.1, 0.042, silver, steel)

  // Front door wall returns, overhead LED display, and Car Operating Panel
  for (const s of sides) {
    b.block(s * 1.05, h / 2, hd - 0.035, 0.38, h - 0.04, 0.06, charcoal, steel)
  }
  b.block(0, 2.48, hd - 0.035, w - 0.04, 0.24, 0.07, charcoal, steel)
  b.wall(0, 2.48, hd - 0.078, 0.48, 0.18, pi, ledMat)

  b.block(hw - 0.02, 1.32, hd - 0.54, 0.04, 1.12, 0.44, charcoal, steel)
  b.wall(hw - 0.046, 1.56, hd - 0.54, 0.38, 0.44, -pi / 2, cabinDirectory())
  const buttonY = (idx: number) => 0.88 + idx * 0.12
  for (let i = 0; i < linksLift.levels.length; i++) {
    b.block(hw - 0.044, buttonY(i), hd - 0.54, 0.018, 0.068, 0.16, 0x8f949a, steel)
  }
  b.finish()

  const activeBtn = new T.Mesh(
    new T.BoxGeometry(0.022, 0.076, 0.172),
    new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false }),
  )
  activeBtn.visible = false
  g.add(activeBtn)

  const innerGeo = new T.BoxGeometry(0.84, 2.38, 0.04)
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
      const idx = linksLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(hw - 0.048, buttonY(idx), hd - 0.54)
    },
  }
}

export function linksLiftArt(scene: T.Scene) {
  const led = floorDisplay('2F')
  const portals = linksLift.levels.map((y, i) => landingPortal(scene, y, linksLift.numbers[i], led.material))
  const cabin = linksCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - linksLift.x, p.z - linksLift.z)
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
    cabin.g.position.set(linksLift.x, ride.y, linksLift.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}
