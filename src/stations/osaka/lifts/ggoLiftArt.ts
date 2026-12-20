import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { ggoLift, ggoLiftYaw } from './ggoLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const travertine = 0xd6cab8
const warmStone = 0xc5b7a3
const marketCharcoal = 0x242320
const bronze = 0x7d654e
const cedar = 0xa0754a
const darkBase = 0x2e2b28
const champagne = 0xb8aa96

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.68,
  metalness: 0.05,
  emissive: 0x3b342b,
  emissiveIntensity: 0.28,
})
const woodMat = new T.MeshStandardMaterial({
  roughness: 0.6,
  metalness: 0.04,
  emissive: 0x332417,
  emissiveIntensity: 0.26,
})
const doorMetal = new T.MeshStandardMaterial({
  color: champagne,
  roughness: 0.34,
  metalness: 0.72,
  emissive: 0x2c261f,
  emissiveIntensity: 0.22,
})

function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#1b201c'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#9c835c'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd178'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#fff0c8', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

function cabinDirectory() {
  const map = canvas(384, 384, (c) => {
    c.fillStyle = '#1b211c'
    c.fillRect(0, 0, 384, 384)
    c.fillStyle = '#b99662'
    c.fillRect(0, 0, 384, 8)
    label(c, 'GRAND GREEN OSAKA', 192, 44, 24, '#e5d4b6', 700, 'center')
    label(c, '南館 エレベーター', 192, 78, 22, '#fff8ec', 600, 'center')
    const rows = [
      ['2F', 'Park Promenade · Inogate Link'],
      ['1F', 'Sunken Garden · Umekita Park'],
      ['B1', 'Time Out Market · BIO-RAL'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 140 + i * 82
      c.fillStyle = '#3c4a40'
      c.fillRect(24, y - 22, 336, 2)
      label(c, fl, 38, y + 14, 36, '#ffd482', 760, 'left')
      label(c, desc, 114, y + 14, 20, '#f3efe6', 540, 'left', 248)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function landingPortal(scene: T.Scene, y: number, num: number, ledMat: T.Material) {
  const g = new T.Group()
  g.name = `Grand Green South lift ${liftFloor(num)}`
  g.position.set(ggoLift.x, y, ggoLift.z)
  g.rotation.y = ggoLiftYaw
  scene.add(g)

  const b = new Batch(g)
  const w = ggoLift.shaft.width // 2.66
  const d = ggoLift.shaft.depth // 2.66
  const isB1 = y === -6
  const h = isB1 ? 4.18 : 5.2
  const hw = w / 2 // 1.33
  const hd = d / 2 // 1.33
  const doorHalf = 0.86
  const doorH = 2.4
  const shellTint = isB1 ? marketCharcoal : travertine
  const shellMat = isB1 ? steel : stoneMat
  const trimTint = isB1 ? cedar : bronze

  // Front piers cleanly flanking the doorway + transom header
  const pierW = hw - doorHalf // 0.47
  for (const s of sides) {
    b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, shellTint, shellMat)
    b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, trimTint, steel)
  }
  b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.14, doorHalf * 2, h - 0.02 - doorH, 0.28, shellTint, shellMat)
  b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, trimTint, steel)

  // Side walls strictly behind the front piers (zero overlapping faces on y = 0 or y = h)
  const sideD = d - 0.58 // 2.08
  for (const s of sides) {
    b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, shellTint, shellMat)
    // Vertical cedar/bronze architectural accent fins on the exterior sides
    for (const v of [-0.7, 0, 0.7]) {
      b.block(s * (hw + 0.025), h / 2, v - 0.14, 0.05, h - 0.4, 0.08, trimTint, isB1 ? woodMat : steel)
    }
  }
  // Solid rear wall + recessed interior shaft lining
  b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, shellTint, shellMat)
  b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, darkBase)

  // Ground plinth & warm luminous cornice halo matching Grand Green pillars
  b.block(0, 0.11, -0.14, w + 0.08, 0.22, d - 0.44, darkBase, steel)
  b.block(0, h - 0.14, 0, w + 0.1, 0.24, d + 0.1, bronze, steel)
  b.block(0, h - 0.3, 0, w + 0.06, 0.045, d + 0.06, warm, glow)

  // Live LED floor indicator + glowing call button + bilingual Grand Green fascia header
  b.block(0, doorH + 0.27, hd + 0.02, 0.48, 0.2, 0.028, darkBase, steel)
  b.wall(0, doorH + 0.27, hd + 0.04, 0.42, 0.16, 0, ledMat)

  b.block(doorHalf + 0.24, 1.16, hd + 0.015, 0.16, 0.42, 0.045, darkBase, steel)
  for (const off of [-0.078, 0.078]) {
    b.block(doorHalf + 0.24, 1.16 + off, hd + 0.044, 0.064, 0.064, 0.016, warm, glow)
  }

  const headerY = isB1 ? 3.44 : 3.68
  b.block(0, headerY, hd + 0.02, 2.52, 0.64, 0.06, darkBase, steel)
  b.wall(
    0,
    headerY,
    hd + 0.056,
    2.42,
    0.56,
    0,
    umedaFaceMaterial(
      {
        jp: 'エレベーター · 南館',
        en: isB1 ? 'Elevators · 1F / 2F' : 'Elevators · B1 Time Out Market',
        floor: liftFloor(num),
        icons: ['elevator'],
      },
      2.42,
      0.56,
      'grandGreen',
      `Grand Green South Lift ${liftFloor(num)}`,
    ),
  )

  b.finish(96)

  // Sliding landing door leaves tucked cleanly behind front jamb
  const leafGeo = new T.BoxGeometry(0.86, doorH - 0.04, 0.046)
  const edgeMat = new T.MeshStandardMaterial({ color: bronze, roughness: 0.35, metalness: 0.7 })
  const edgeGeo = new T.BoxGeometry(0.032, doorH - 0.04, 0.056)
  const leaves = sides.map((s) => {
    const leaf = new T.Mesh(leafGeo, doorMetal)
    leaf.position.set(s * 0.432, doorH / 2, hd - 0.18)
    const edge = new T.Mesh(edgeGeo, edgeMat)
    edge.position.set(-s * 0.415, 0, 0)
    leaf.add(edge)
    g.add(leaf)
    return leaf
  })

  return {
    g,
    y,
    slide(open: number) {
      const q = 0.432 + Math.max(0, Math.min(1, open)) * 0.78
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function buildCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'Grand Green South lift cabin'
  g.position.set(ggoLift.x, 14.5, ggoLift.z) // parked cleanly above 2F roof when idle
  g.rotation.y = ggoLiftYaw
  scene.add(g)

  const b = new Batch(g)
  const w = 2.12
  const d = 2.12
  const h = 2.58
  const hw = w / 2
  const hd = d / 2

  b.block(0, 0.04, 0, w, 0.08, d, 0x3b3630, stoneMat)
  b.block(0, h - 0.04, 0, w, 0.08, d, darkBase, steel)
  for (const s of sides) {
    b.block(s * 0.56, h - 0.09, 0, 0.14, 0.024, d - 0.38, 0xffefd0, glow)
  }

  // Rear mirror + cedar slat accent + bronze handrail
  b.block(0, h / 2, -hd + 0.04, w, h - 0.08, 0.08, warmStone, stoneMat)
  b.block(0, 1.44, -hd + 0.095, w - 0.34, 1.24, 0.018, 0x9aa4a9, steel)
  b.block(0, 0.9, -hd + 0.15, w - 0.28, 0.045, 0.045, bronze, steel)

  // Cedar & limestone side walls
  for (const s of sides) {
    b.block(s * (hw - 0.04), h / 2, 0, 0.08, h - 0.08, d - 0.12, cedar, woodMat)
    b.block(s * (hw - 0.09), 0.38, 0, 0.028, 0.68, d - 0.22, warmStone, stoneMat)
    b.block(s * (hw - 0.13), 0.9, 0, 0.042, 0.042, d - 0.3, bronze, steel)
  }

  // Front return mullions + interior floor display + COP & directory
  for (const s of sides) {
    b.block(s * (hw - 0.09), h / 2, hd - 0.05, 0.18, h - 0.08, 0.09, bronze, steel)
  }
  b.block(0, h - 0.13, hd - 0.05, w - 0.34, 0.18, 0.09, darkBase, steel)
  b.wall(0, h - 0.13, hd - 0.11, 0.44, 0.15, pi, ledMat)

  b.block(hw - 0.1, 1.18, 0.44, 0.04, 0.78, 0.22, darkBase, steel)
  for (let i = 0; i < 3; i++) {
    b.block(hw - 0.124, 1.0 + i * 0.14, 0.44, 0.014, 0.072, 0.072, warm, glow)
  }
  b.wall(hw - 0.1, 1.46, -0.1, 0.56, 0.58, -pi / 2, cabinDirectory())

  b.finish()

  const innerGeo = new T.BoxGeometry(0.84, 2.34, 0.036)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(s * 0.422, 1.2, hd - 0.05)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))
  g.visible = false

  return {
    g,
    slide(open: number) {
      const q = 0.422 + Math.max(0, Math.min(1, open)) * 0.76
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
  }
}

export function ggoLiftArt(scene: T.Scene) {
  const led = floorDisplay('1F')
  const portals = ggoLift.levels.map((y, i) => landingPortal(scene, y, ggoLift.numbers[i], led.material))
  const cabin = buildCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - ggoLift.x, p.z - ggoLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = dist < 110 && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) {
      cabin.g.position.set(ggoLift.x, 14.5, ggoLift.z)
      if (dist < 40) {
        const nearest = ggoLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(ggoLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(ggoLift.numbers[nearest]), 0)
      }
      return
    }

    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(ggoLift.x, ride.y, ggoLift.z)
    cabin.slide(open)
  }
}
