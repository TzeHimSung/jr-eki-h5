import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { lifts as cinemaLifts } from '../districts/north/cinemaLayout.ts'
import { cinemaCoreDepth, cinemaLift, cinemaLiftFrontZ, cinemaLiftX } from './cinemaLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const ivory = 0xe8e1d5
const limestone = 0xd7cbb6
const champagne = 0xd4c2a8
const plum = 0x5d364d
const coal = 0x272426
const bronze = 0x745d4a
const nickel = 0xd0cfca
const darkFloor = 0x353134

const doorMetal = new T.MeshStandardMaterial({
  color: 0xb3a8a0,
  roughness: 0.34,
  metalness: 0.76,
  emissive: 0x2c2827,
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
    c.fillStyle = '#241e22'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#987c5d'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffbd65'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 64, '#ffdf9c', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { draw, material }
}

function cabinDirectory() {
  const map = canvas(384, 340, (c) => {
    c.fillStyle = '#201a1e'
    c.fillRect(0, 0, 384, 340)
    c.fillStyle = '#b99364'
    c.fillRect(0, 0, 384, 8)
    label(c, 'NORTH GATE', 192, 46, 28, '#e8d4b4', 700, 'center')
    label(c, '中央エレベーター', 192, 82, 24, '#fff8ec', 600, 'center')
    const rows = [
      ['11F', 'シネマ・風の広場'],
      ['10F', 'ルクアダイニング・和らぎの庭'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 152 + i * 94
      c.fillStyle = '#5c4b52'
      c.fillRect(24, y - 24, 336, 2)
      label(c, fl, 40, y + 16, 40, '#ffcf7d', 760, 'left')
      label(c, desc, 128, y + 16, 22, '#f5efe6', 540, 'left', 234)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// 10F (y = 39) matching 3-car Central Elevator architectural core directly
// beneath the 11F Osaka Station City Cinema lobby elevator bank.
function diningCore(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'North Gate Cinema 10F lift core'
  g.position.set(cinemaLiftX, 39, cinemaLiftFrontZ + cinemaCoreDepth / 2)
  g.rotation.y = pi // local +Z faces north (-Z) into the 10F dining concourse
  scene.add(g)

  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const stone = pbr.champagneLimestone
  const w = cinemaLifts.w // 10.5
  const d = cinemaCoreDepth // 6.24
  const h = 4.21 // clears the 10F 4.236 m acoustic ceiling
  const front = d / 2 // +3.12 -> world z = -58.44
  const doorH = 2.48
  const doorHalf = 1.04

  // Split limestone core mass cleanly around the center elevator doorway
  const flankW = w / 2 - doorHalf - 0.04
  for (const s of sides) {
    b.block(s * (doorHalf + flankW / 2), h / 2, -0.1, flankW, h, d - 0.24, limestone, stone)
  }
  b.block(0, doorH + (h - doorH) / 2, -0.1, doorHalf * 2, h - doorH, d - 0.24, limestone, stone)
  // Solid back wall inside the deep core so the open shaft never shows rear daylight
  b.block(0, h / 2, -front + 0.14, w - 0.16, h - 0.04, 0.22, coal, stone)

  // Three elevator bays matching 11F spacing (x = -3.36, 0, +3.36)
  for (const x of [-3.36, 0, 3.36]) {
    if (x !== 0) {
      b.block(x, 1.44, front - 0.11, 2.34, 2.88, 0.14, nickel, steel)
      b.block(x, 1.25, front - 0.04, 2.1, 2.5, 0.05, coal, pbr.darkCharcoalFrame)
      for (const s of sides) {
        b.block(x + s * 0.506, 1.23, front + 0.008, 1.004, 2.46, 0.044, 0xb3a8a0, steel)
      }
      b.block(x, 2.7, front - 0.015, 0.44, 0.18, 0.025, coal, steel)
      b.block(x, 2.7, front + 0.004, 0.28, 0.09, 0.014, 0xffbd65, glow)
    } else {
      for (const s of sides) {
        b.block(s * 1.11, doorH / 2, front - 0.11, 0.15, doorH, 0.15, nickel, steel)
      }
      b.block(0, doorH + 0.2, front - 0.11, 2.37, 0.4, 0.15, nickel, steel)
      b.block(0, 2.7, front - 0.018, 0.5, 0.21, 0.026, coal, steel)
      b.wall(0, 2.7, front + 0.002, 0.44, 0.18, 0, ledMat)
    }
    // Call button column beside each bay
    b.block(x + 1.38, 1.18, front - 0.06, 0.16, 0.44, 0.08, nickel, steel)
    for (const off of [-0.08, 0.08]) {
      b.block(x + 1.38, 1.18 + off, front - 0.012, 0.072, 0.066, 0.016, 0xffdfa0, glow)
    }
  }

  // Wide bilingual OSC wayfinding header across the 3-car bank
  b.block(0, 3.46, front - 0.04, 5.4, 0.62, 0.09, coal, steel)
  b.wall(
    0,
    3.46,
    front + 0.014,
    5.26,
    0.56,
    0,
    umedaFaceMaterial(
      {
        jp: '中央エレベーター',
        en: 'Central Elevators · 10F Dining / 11F Cinema & Wind Plaza',
        floor: '10F',
        icons: ['elevator'],
        align: 'left',
      },
      5.26,
      0.56,
      'osc',
      'North Gate Cinema Elevators 10F',
    ),
  )
  // Warm cove light along upper cornice & champagne side cheeks
  b.block(0, h - 0.11, front + 0.005, w - 0.16, 0.06, 0.04, warm, glow)
  for (const s of sides) {
    b.block(s * (w / 2 - 0.06), h / 2, -0.08, 0.12, h - 0.04, d - 0.16, champagne, steel)
    b.block(s * (w / 2 - 0.06), 0.12, -0.08, 0.15, 0.22, d - 0.12, bronze, steel)
  }
  // Seal the 10F ceiling (43.21) -> 11F Cinema floor (45.00) shaft interlayer cleanly
  addShaftCollar(b, {
    cx: 0,
    cz: 0,
    width: w,
    depth: d,
    yLo: 4.22,
    yHi: 5.98,
    wallColor: coal,
    accentColor: champagne,
    wallMaterial: pbr.darkCharcoalFrame,
    thickness: 0.07,
    outset: 0.025,
  })
  b.finish(90)
  return g
}

function landingPortal(scene: T.Scene, y: number, floorNum: number, ledMat: T.Material) {
  const { shaft } = cinemaLift
  const d = shaft.depth / 2 // 1.84 -> local +1.84 = world z -58.44
  const code = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'North Gate Cinema lift ' + code
  g.position.set(cinemaLift.x, y, cinemaLift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  // On 11F, mount live LED floor indicator in place of the removed static plaque
  if (y === 45) {
    b.block(0, 2.732, d - 0.126, 0.5, 0.21, 0.024, coal, steel)
    b.wall(0, 2.732, d - 0.11, 0.456, 0.188, 0, ledMat)
  }

  // Yellow tactile warning pad & ribbed guide strip on the north approach apron
  const padZ = d + shaft.approach
  b.block(0, 0.015, padZ, 1.6, 0.024, 0.42, 0xede730, jrPbr().tactilePbr)
  for (let i = -8; i <= 8; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.033, padZ + j * 0.078, 0.03, 0.014, 0.03, 0xffff51, jrPbr().tactilePbr)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, d + shaft.approach / 2, 0.032, 0.02, shaft.approach - 0.4, 0xfffe42, jrPbr().tactilePbr)
  }
  b.finish(82)

  // Animated landing door leaves sliding open smoothly behind the nickel jambs
  const doorH = 2.46
  const leafW = 1.006
  const leafZ = y === 45 ? d - 0.084 : d - 0.012
  const leafGeo = new T.BoxGeometry(leafW, doorH, 0.044)
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMetal)
    mesh.position.set(0.505 * s, doorH / 2 + 0.01, leafZ)
    mesh.userData.slideClosedX = 0.505 * s
    mesh.userData.slideOpenX = 1.38 * s
    g.add(mesh)
    return mesh
  })

  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.505 + 0.875 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function cinemaCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'North Gate Cinema lift cabin'
  g.visible = false
  g.position.set(cinemaLift.x, 39, cinemaLift.z)
  g.rotation.y = cinemaLift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const stone = oscRetailPbr().champagneLimestone
  const floorStone = jrPbr().flamedGranite
  const w = 2.52,
    d = 3.32,
    h = 2.66,
    hw = w / 2,
    hd = d / 2

  // Dark terrazzo floor, stainless sill, and warm coffered LED ceiling
  b.block(0, -0.042, 0, w, 0.078, d, darkFloor, floorStone)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, nickel, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, coal, steel)
  for (const x of [-0.55, 0.55]) {
    for (const z of [-0.88, 0, 0.88]) {
      b.block(x, h - 0.018, z, 0.88, 0.024, 0.68, 0xfff0d4, glow)
    }
  }
  // Warm champagne-ivory side walls with cinema plum dado accent and handrails
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, ivory, stone)
    b.block(s * (hw - 0.008), 0.45, 0, 0.03, 0.88, d - 0.16, plum, stone)
    b.block(s * (hw - 0.012), 0.91, 0, 0.036, 0.04, d - 0.16, bronze, steel)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.25, s * (hw - 0.08), 0.92, hd - 0.35, 0.042, nickel, steel)
  }
  // Rear wall with cinema-plum surround, brushed mirror & safety bar
  b.block(0, h / 2, -hd - 0.03, w - 0.04, h - 0.02, 0.06, champagne, stone)
  b.block(0, 1.56, -hd + 0.015, 1.52, 1.38, 0.03, 0x8ea0aa, steel)
  b.pipe(-hw + 0.16, 0.92, -hd + 0.1, hw - 0.16, 0.92, -hd + 0.1, 0.042, nickel, steel)

  // Front door wall returns, overhead LED display, and Car Operating Panel
  for (const s of sides) {
    b.block(s * 1.12, h / 2, hd - 0.035, 0.28, h - 0.04, 0.06, nickel, steel)
  }
  b.block(0, 2.54, hd - 0.035, w - 0.04, 0.22, 0.07, coal, steel)
  b.wall(0, 2.54, hd - 0.078, 0.46, 0.17, pi, ledMat)

  b.block(hw - 0.02, 1.34, hd - 0.56, 0.04, 1.06, 0.44, coal, steel)
  b.wall(hw - 0.046, 1.58, hd - 0.56, 0.38, 0.36, -pi / 2, cabinDirectory())
  const buttonY = (idx: number) => 0.96 + idx * 0.14
  for (let i = 0; i < cinemaLift.levels.length; i++) {
    b.block(hw - 0.044, buttonY(i), hd - 0.56, 0.018, 0.076, 0.16, 0x8f949a, steel)
  }
  b.finish()

  const activeBtn = new T.Mesh(
    new T.BoxGeometry(0.022, 0.084, 0.172),
    new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false }),
  )
  activeBtn.visible = false
  g.add(activeBtn)

  const innerGeo = new T.BoxGeometry(1.0, 2.44, 0.04)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.502 * s, 1.22, hd - 0.06)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = 0.502 + 0.86 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select: (to: number, active: boolean) => {
      const idx = cinemaLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(hw - 0.048, buttonY(idx), hd - 0.56)
    },
  }
}

export function cinemaLiftArt(scene: T.Scene) {
  const led = floorDisplay('11F')
  const core10F = diningCore(scene, led.material)
  const portals = cinemaLift.levels.map((y, i) => landingPortal(scene, y, cinemaLift.numbers[i], led.material))
  const cabin = cinemaCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - cinemaLift.x, p.z - cinemaLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    core10F.visible = dist < 110 && p.y > 35 && p.y < 43.5
    for (const { g, y, slide } of portals) {
      g.visible = dist < 95 && Math.abs(p.y - y) < 5.2
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) return
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(cinemaLift.x, ride.y, cinemaLift.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}
