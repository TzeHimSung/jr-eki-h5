import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { kitteLift } from './kitteLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const travertine = 0xe3dcd0
const warmStone = 0xd6cdbe
const bronze = 0x50433d
const darkBronze = 0x2e2724
const brass = 0xc5a26b
const walnut = 0x624331
const darkFloor = 0x322d2b

const stone = new T.MeshStandardMaterial({
  roughness: 0.72,
  metalness: 0.06,
  emissive: 0x453d33,
  emissiveIntensity: 0.34,
})
const doorMetal = new T.MeshStandardMaterial({
  color: 0x8f7d6e,
  roughness: 0.34,
  metalness: 0.78,
  emissive: 0x2a231e,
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
    c.fillStyle = '#1c1816'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#b49260'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffcf78'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 64, '#fff1cf', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

function cabinDirectory() {
  const map = canvas(384, 520, (c) => {
    c.fillStyle = '#1d1917'
    c.fillRect(0, 0, 384, 520)
    c.fillStyle = '#c5a26b'
    c.fillRect(0, 0, 384, 8)
    label(c, 'KITTE OSAKA', 192, 46, 30, '#e8d0a3', 720, 'center')
    label(c, 'エレベーター', 192, 82, 24, '#fff7ea', 600, 'center')
    const rows = [
      ['3F', '日本の銘品・クラフト'],
      ['2F', 'Feel JAPAN Journey'],
      ['1F', 'アトリウム・中央郵便局'],
      ['B1', 'うめよこ・ガーデンアベニュー'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 148 + i * 88
      c.fillStyle = '#53463c'
      c.fillRect(24, y - 24, 336, 2)
      label(c, fl, 40, y + 16, 38, '#ffd98a', 760, 'left')
      label(c, desc, 118, y + 16, 22, '#f5efe6', 540, 'left', 244)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function landingPortal(scene: T.Scene, y: number, floorNum: number, ledMat: T.Material) {
  const { shaft } = kitteLift
  const d = shaft.depth / 2 // 1.68 -> local +1.68 = world x -233.12
  const hw = shaft.width / 2 // 1.42
  const code = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'KITTE Osaka lift ' + code
  g.position.set(kitteLift.x, y, kitteLift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const doorH = 2.42
  const doorHalf = 0.86

  // Build freestanding travertine & bronze shaft enclosure on B1, 2F, and 3F
  // (1F sits cleanly inside the carved bronze core at (-236, 99) in kitte.ts).
  if (y !== 0) {
    const h = y === -6 ? 4.32 : 5.42
    // Back (-Z) and side (±X) travertine panels with bronze corner pilasters
    b.block(0, h / 2, -d + 0.14, shaft.width - 0.56, h, 0.26, travertine, stone)
    for (const s of sides) {
      b.block(s * (hw - 0.14), h / 2, 0, 0.26, h, shaft.depth - 0.54, travertine, stone)
      b.block(s * (hw - 0.01), h / 2, -d + 0.02, 0.08, h - 0.02, 0.08, bronze, steel)
      b.block(s * (hw - 0.01), h / 2, d - 0.02, 0.08, h - 0.02, 0.08, bronze, steel)
      b.block(s * (hw + 0.01), 0.13, 0, 0.04, 0.22, shaft.depth - 0.14, darkBronze, steel)
      b.block(s * (hw + 0.01), h - 0.14, 0, 0.04, 0.2, shaft.depth - 0.14, bronze, steel)
      b.block(s * (hw + 0.02), h - 0.26, 0, 0.03, 0.04, shaft.depth - 0.22, warm, glow)
    }
    // Front (+Z) flanking piers & header above the sliding doorway
    const pierW = hw - doorHalf - 0.04
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, d - 0.13, pierW, h, 0.24, warmStone, stone)
    }
    b.block(0, doorH + (h - doorH) / 2, d - 0.13, doorHalf * 2, h - doorH - 0.02, 0.24, warmStone, stone)
    // Side directional signs on north (+X) and south (-X) shaft cheeks
    const sideSign = umedaFaceMaterial(
      { jp: 'エレベーター', en: 'KITTE Elevators · B1–3F', floor: code, icons: ['elevator'] },
      2.4,
      0.46,
      'kitte',
      `KITTE lift side ${code}`,
    )
    b.wall(hw + 0.034, 3.32, 0, 2.4, 0.46, pi / 2, sideSign)
    b.wall(-hw - 0.034, 3.32, 0, 2.4, 0.46, -pi / 2, sideSign)
  }

  // Brushed bronze & brass portal surround, live LED indicator, and call buttons
  // On 1F (y = 0), the existing bronze core east face sits at x = -233.045 (d + 0.075),
  // so project the 1F portal trim cleanly proud of it with zero coplanar overlap.
  const face = y === 0 ? d + 0.085 : d
  for (const s of sides) {
    b.block(s * (doorHalf + 0.11), doorH / 2 + 0.01, face + 0.025, 0.22, doorH, 0.09, bronze, steel)
    b.block(s * (doorHalf + 0.005), doorH / 2 + 0.01, face + 0.025, 0.03, doorH, 0.11, brass, steel)
  }
  b.block(0, doorH + 0.16, face + 0.03, doorHalf * 2 + 0.44, 0.3, 0.1, bronze, steel)
  b.block(0, doorH + 0.16, face + 0.088, 0.54, 0.22, 0.026, darkBronze, steel)
  b.wall(0, doorH + 0.16, face + 0.105, 0.45, 0.18, 0, ledMat)

  // Call button column on right jamb (+X)
  b.block(doorHalf + 0.34, 1.12, face + 0.04, 0.16, 0.44, 0.055, darkBronze, steel)
  b.block(doorHalf + 0.34, 1.2, face + 0.074, 0.062, 0.062, 0.018, 0xffe096, glow)
  b.block(doorHalf + 0.34, 1.04, face + 0.074, 0.062, 0.062, 0.018, 0xffe096, glow)

  // KITTE bilingual header plaque
  const headerY = 3.16
  const headerMat = umedaFaceMaterial(
    {
      jp: 'エレベーター',
      en: 'KITTE Osaka Elevators · B1 / 1F / 2F / 3F',
      floor: code,
      icons: ['elevator'],
    },
    2.64,
    0.5,
    'kitte',
    `KITTE lift header ${code}`,
  )
  b.block(0, headerY, face + 0.04, 2.7, 0.55, 0.07, darkBronze, steel)
  b.wall(0, headerY, face + 0.084, 2.64, 0.5, 0, headerMat)

  // Yellow tactile warning pad & ribbed guide strip on east landing apron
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

  // Animated landing door leaves sliding cleanly behind bronze jambs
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

function kitteCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'KITTE Osaka lift cabin'
  g.visible = false
  // Park cleanly above 3F ceiling when idle so offline coplanar audit stays separated
  g.position.set(kitteLift.x, 19, kitteLift.z)
  g.rotation.y = kitteLift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const w = 2.48,
    d = 3.04,
    h = 2.66,
    hw = w / 2,
    hd = d / 2

  // Dark terrazzo floor, brass sill, and glowing washi-inspired coffered ceiling
  b.block(0, -0.042, 0, w, 0.078, d, darkFloor, stone)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, brass, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, darkBronze, steel)
  for (const x of [-0.54, 0.54]) {
    for (const z of [-0.82, 0, 0.82]) {
      b.block(x, h - 0.018, z, 0.84, 0.024, 0.62, 0xfff1d4, glow)
    }
  }
  b.block(0, h - 0.02, 0, 0.14, 0.048, d - 0.14, bronze, steel)

  // Warm walnut & travertine interior walls with brass vertical flutes and handrails
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, travertine, stone)
    b.block(s * (hw - 0.008), 0.46, 0, 0.03, 0.88, d - 0.16, walnut, stone)
    b.block(s * (hw - 0.012), 0.92, 0, 0.036, 0.04, d - 0.16, brass, steel)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.24, s * (hw - 0.08), 0.92, hd - 0.34, 0.042, brass, steel)
    for (const z of [-0.95, 0, 0.95]) {
      b.block(s * (hw - 0.01), 1.75, z, 0.022, 1.56, 0.03, bronze, steel)
    }
  }
  // Rear wall with travertine panels, brushed mirror & safety bar
  b.block(0, h / 2, -hd - 0.03, w - 0.04, h - 0.02, 0.06, warmStone, stone)
  b.block(0, 1.56, -hd + 0.015, 1.48, 1.38, 0.03, 0x8ea0aa, steel)
  b.pipe(-hw + 0.16, 0.92, -hd + 0.1, hw - 0.16, 0.92, -hd + 0.1, 0.042, brass, steel)

  // Front door wall returns, overhead LED display, and Car Operating Panel
  for (const s of sides) {
    b.block(s * 1.04, h / 2, hd - 0.035, 0.38, h - 0.04, 0.06, bronze, steel)
  }
  b.block(0, 2.52, hd - 0.035, w - 0.04, 0.24, 0.07, darkBronze, steel)
  b.wall(0, 2.52, hd - 0.078, 0.48, 0.18, pi, ledMat)

  b.block(hw - 0.02, 1.32, hd - 0.52, 0.04, 1.24, 0.44, darkBronze, steel)
  b.wall(hw - 0.046, 1.56, hd - 0.52, 0.38, 0.52, -pi / 2, cabinDirectory())
  const buttonY = (idx: number) => 0.84 + idx * 0.115
  for (let i = 0; i < kitteLift.levels.length; i++) {
    b.block(hw - 0.044, buttonY(i), hd - 0.52, 0.018, 0.068, 0.16, 0x8f949a, steel)
  }
  b.finish()

  const activeBtn = new T.Mesh(
    new T.BoxGeometry(0.022, 0.076, 0.172),
    new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false }),
  )
  activeBtn.visible = false
  g.add(activeBtn)

  const innerGeo = new T.BoxGeometry(0.84, 2.4, 0.04)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.422 * s, 1.2, hd - 0.06)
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
      const idx = kitteLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(hw - 0.048, buttonY(idx), hd - 0.52)
    },
  }
}

export function kitteLiftArt(scene: T.Scene) {
  const led = floorDisplay('1F')
  const portals = kitteLift.levels.map((y, i) => landingPortal(scene, y, kitteLift.numbers[i], led.material))
  const cabin = kitteCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - kitteLift.x, p.z - kitteLift.z)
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
    cabin.g.position.set(kitteLift.x, ride.y, kitteLift.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}
