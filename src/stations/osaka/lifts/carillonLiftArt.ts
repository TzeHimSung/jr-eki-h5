import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { midoBank } from '../districts/north/carillonLayout.ts'
import { carillonLift, carillonLiftX } from './carillonLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const ivory = 0xe1dfd8
const limestone = 0xcfc9bd
const iron = 0x353539
const bronze = 0x7b695a
const champagne = 0xd6d0c4
const darkFloor = 0x3d3a36

const stone = new T.MeshStandardMaterial({
  roughness: 0.72,
  metalness: 0.06,
  emissive: 0x4b4338,
  emissiveIntensity: 0.36,
})
const doorMetal = new T.MeshStandardMaterial({
  color: 0xb6b6af,
  roughness: 0.34,
  metalness: 0.76,
  emissive: 0x2a2a29,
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
    c.fillStyle = '#1b1916'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#8b7355'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffc975'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 64, '#fff1cf', 720, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

function cabinDirectory() {
  const map = canvas(384, 460, (c) => {
    c.fillStyle = '#1d1c1a'
    c.fillRect(0, 0, 384, 460)
    c.fillStyle = '#c2a472'
    c.fillRect(0, 0, 384, 8)
    label(c, 'NORTH GATE', 192, 44, 28, '#e8d4b4', 700, 'center')
    label(c, '御堂筋側エレベーター', 192, 80, 24, '#fff8ec', 600, 'center')
    const rows = [
      ['2F', 'カリヨン広場・ルクア 2F'],
      ['1F', '御堂筋北口・ルクア 1F'],
      ['B1', 'ルクア B1・御堂筋線 梅田駅'],
      ['B2', 'ルクア バルチカ'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 136 + i * 74
      c.fillStyle = '#534a3e'
      c.fillRect(24, y - 20, 336, 2)
      label(c, fl, 40, y + 14, 34, '#ffd98a', 760, 'left')
      label(c, desc, 118, y + 14, 20, '#f5efe6', 540, 'left', 244)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// Matching 4-car Midosuji-side core at 1F directly below Carillon Plaza's 2F bank.
function groundCore(g: T.Group, ledMat: T.Material) {
  const b = new Batch(g)
  const { x0, x1, z0, z1 } = midoBank
  const w = x1 - x0,
    d = z1 - z0,
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    h = 5.08
  const doorLo = carillonLiftX - 0.86
  const doorHi = carillonLiftX + 0.86
  // Split backing limestone mass cleanly around car #3's doorway (x∈[doorLo, doorHi], y∈[0, 2.38])
  b.block((x0 + 0.04 + doorLo) / 2, h / 2, cz - 0.152, doorLo - x0 - 0.04, h, d - 0.358, limestone, stone)
  b.block((doorHi + x1 - 0.04) / 2, h / 2, cz - 0.152, x1 - 0.04 - doorHi, h, d - 0.358, limestone, stone)
  b.block(carillonLiftX, (2.38 + h) / 2, cz - 0.152, doorHi - doorLo, h - 2.38, d - 0.358, limestone, stone)

  for (let i = 0; i < 4; i++) {
    const X = x0 + (w * (i + 0.5)) / 4
    if (i !== 2) {
      b.block(X, 1.38, z1 - 0.2, 2.16, 2.76, 0.22, 0x514e4d, steel)
      b.block(X, 1.19, z1 - 0.158, 1.74, 2.38, 0.14, iron)
      for (const s of sides) {
        b.block(X + s * 0.418, 1.17, z1 - 0.062, 0.825, 2.3, 0.04, 0xb6b6af, steel)
        b.block(X + s * 0.844, 1.2, z1 - 0.061, 0.048, 2.38, 0.046, 0x777775, steel)
      }
      b.block(X, 2.6, z1 - 0.075, 0.34, 0.18, 0.025, 0x201e1a, steel)
      b.block(X, 2.6, z1 - 0.056, 0.2, 0.09, 0.015, 0xffc975, glow)
    } else {
      for (const s of sides) {
        b.block(X + s * 0.94, 1.2, z1 - 0.08, 0.2, 2.38, 0.16, 0x514e4d, steel)
      }
      b.block(X, 2.54, z1 - 0.08, 2.16, 0.36, 0.16, 0x514e4d, steel)
      b.wall(X, 2.58, z1 + 0.01, 0.44, 0.18, 0, ledMat)
    }
    for (const s of sides) {
      b.block(X + s * (w / 8 - 0.154), 1.4, z1 - 0.174, 0.3, 2.8, 0.34, ivory, stone)
    }
    b.block(X, 3.92, z1 - 0.175, w / 4 - 0.016, 2.16, 0.33, 0xd6d4cc, stone)
    b.block(X + 0.965, 1.18, z1 - 0.043, 0.124, 0.42, 0.066, iron, steel)
    for (const off of [-0.087, 0.087]) {
      b.block(X + 0.965, 1.18 + off, z1 - 0.006, 0.078, 0.072, 0.016, 0xffe2a2, glow)
    }
  }
  b.block(cx, 3.2, z1 - 0.065, 5.74, 0.59, 0.1, iron, steel)
  b.wall(
    cx,
    3.2,
    z1 - 0.007,
    5.54,
    0.56,
    0,
    umedaFaceMaterial(
      { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Elevators · B2–2F', floor: '1F', icons: ['elevator'], align: 'left' },
      5.54,
      0.56,
      'osc',
      'Midosuji-side Elevators 1F',
    ),
  )
  b.block(cx, 4.9, z1 - 0.023, w - 0.14, 0.07, 0.042, warm, glow)
  // Fluted side cheeks and north return
  for (const X of [x0 + 0.084, x1 - 0.084]) {
    b.block(X, h / 2, cz, 0.15, h - 0.04, d - 0.07, 0xbbac99, steel)
  }
  for (let i = 0; i < 24; i++) {
    b.block(x0 + (w * (i + 0.5)) / 24, h / 2, z0 + 0.055, 0.34, h - 0.06, 0.18, 0x908576, steel)
  }
  b.finish(95)
}

function landingPortal(scene: T.Scene, y: number, floorNum: number, ledMat: T.Material) {
  const { shaft } = carillonLift
  const d = shaft.depth / 2 // 1.95 -> front face local z = +1.95 -> world z = midoBank.z1 (-75.683)
  const code = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'Carillon Midosuji lift ' + code
  g.position.set(carillonLift.x, y, carillonLift.z)
  scene.add(g)

  const b = new Batch(g)
  const doorH = 2.3
  const doorHalfW = 0.825

  if (y === -6 || y === -12) {
    const h = y === -12 ? 4.35 : 4.3
    const hw = shaft.width / 2
    // Full freestanding limestone casing on B2 (sits open inside the east flare of Barchica)
    if (y === -12) {
      b.block(0, h / 2, -d + 0.14, shaft.width - 0.56, h, 0.28, limestone, stone)
      for (const s of sides) {
        b.block(s * (hw - 0.14), h / 2, -0.14, 0.28, h, shaft.depth - 0.32, limestone, stone)
        b.block(s * (hw - 0.01), h / 2, -d + 0.01, 0.08, h, 0.08, bronze, steel)
        b.block(s * (hw - 0.01), h / 2, d - 0.01, 0.08, h, 0.08, bronze, steel)
        b.block(s * (hw + 0.01), 0.12, 0, 0.04, 0.24, shaft.depth - 0.12, iron, steel)
        b.block(s * (hw + 0.01), h - 0.14, 0, 0.04, 0.22, shaft.depth - 0.12, bronze, steel)
        b.block(s * (hw + 0.02), h - 0.27, 0, 0.03, 0.04, shaft.depth - 0.2, warm, glow)
      }
      b.block(0, 0.12, -d - 0.01, shaft.width - 0.12, 0.24, 0.04, iron, steel)
      b.block(0, h - 0.14, -d - 0.01, shaft.width - 0.12, 0.22, 0.04, bronze, steel)
      const sideSign = umedaFaceMaterial(
        { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Elevators · B2–2F', floor: 'B2', icons: ['elevator'] },
        2.6,
        0.48,
        'osc',
        'Midosuji-side Elevators B2 side',
      )
      b.wall(-hw - 0.032, 3.22, 0, 2.6, 0.48, -pi / 2, sideSign)
      b.wall(hw + 0.032, 3.22, 0, 2.6, 0.48, pi / 2, sideSign)
    }
    // Front (+Z) portal frame facing the B1 concourse / B2 Barchica east lobby
    for (const s of sides) {
      b.block(s * 1.12, h / 2, d - 0.14, 0.56, h, 0.28, champagne, stone)
      b.block(s * 0.84, doorH / 2, d - 0.03, 0.06, doorH, 0.12, 0x514e4d, steel)
    }
    b.block(0, doorH + (h - doorH) / 2, d - 0.14, 1.66, h - doorH - 0.01, 0.28, champagne, stone)
    b.block(0, doorH + 0.18, d + 0.02, 2.2, 0.28, 0.08, 0x514e4d, steel)
    b.wall(0, doorH + 0.18, d + 0.068, 0.44, 0.18, 0, ledMat)
    b.block(0.96, 1.18, d + 0.03, 0.13, 0.42, 0.06, iron, steel)
    for (const off of [-0.087, 0.087]) {
      b.block(0.96, 1.18 + off, d + 0.065, 0.075, 0.07, 0.016, 0xffe2a2, glow)
    }
    b.block(0, 3.16, d + 0.02, 2.74, 0.54, 0.08, iron, steel)
    b.wall(
      0,
      3.16,
      d + 0.068,
      2.64,
      0.48,
      0,
      umedaFaceMaterial(
        { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Elevators · B2–2F', floor: code, icons: ['elevator'] },
        2.64,
        0.48,
        'osc',
        `Midosuji-side Elevators ${code}`,
      ),
    )
  }

  // Yellow tactile warning pad & ribbed guide strip on the south approach apron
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
  b.finish(82)

  // Animated landing door leaves sliding open cleanly
  const leafGeo = new T.BoxGeometry(doorHalfW, doorH, 0.042)
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMetal)
    mesh.position.set(0.415 * s, doorH / 2 + 0.02, d - 0.062)
    mesh.userData.slideClosedX = 0.415 * s
    mesh.userData.slideOpenX = 1.18 * s
    g.add(mesh)
    return mesh
  })

  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.415 + 0.765 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function carillonCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'Carillon Midosuji lift cabin'
  g.visible = false
  g.position.set(carillonLift.x, 6, carillonLift.z)
  scene.add(g)

  const b = new Batch(g)
  const w = 2.52,
    d = 3.52,
    h = 2.62,
    hw = w / 2,
    hd = d / 2

  b.block(0, -0.042, 0, w, 0.078, d, darkFloor, stone)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, ivory, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, iron, steel)
  for (const x of [-0.58, 0.58]) {
    for (const z of [-0.95, 0, 0.95]) {
      b.block(x, h - 0.018, z, 0.92, 0.024, 0.72, 0xfff1d2, glow)
    }
  }
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, champagne, stone)
    b.block(s * (hw - 0.01), 0.12, 0, 0.04, 0.22, d - 0.12, bronze, steel)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.25, s * (hw - 0.08), 0.92, hd - 0.35, 0.042, ivory, steel)
  }
  b.block(0, h / 2, -hd - 0.03, w - 0.04, h - 0.02, 0.06, limestone, stone)
  b.block(0, 1.54, -hd + 0.015, 1.44, 1.36, 0.03, 0x8ea0a8, steel)
  b.pipe(-hw + 0.16, 0.92, -hd + 0.1, hw - 0.16, 0.92, -hd + 0.1, 0.042, ivory, steel)

  // Door wall returns, overhead LED display, and Car Operating Panel
  for (const s of sides) {
    b.block(s * 1.03, h / 2, hd - 0.035, 0.44, h - 0.04, 0.06, ivory, steel)
  }
  b.block(0, 2.46, hd - 0.035, w - 0.04, 0.32, 0.07, iron, steel)
  b.wall(0, 2.46, hd - 0.078, 0.48, 0.18, pi, ledMat)

  b.block(hw - 0.02, 1.32, hd - 0.56, 0.04, 1.24, 0.44, iron, steel)
  b.wall(hw - 0.046, 1.62, hd - 0.56, 0.38, 0.46, -pi / 2, cabinDirectory())
  const buttonY = (idx: number) => 0.8 + idx * 0.125
  for (let i = 0; i < carillonLift.levels.length; i++) {
    b.block(hw - 0.044, buttonY(i), hd - 0.56, 0.018, 0.068, 0.16, 0x8f949a, steel)
  }
  b.finish()

  const activeBtn = new T.Mesh(
    new T.BoxGeometry(0.022, 0.076, 0.172),
    new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false }),
  )
  activeBtn.visible = false
  g.add(activeBtn)

  const innerGeo = new T.BoxGeometry(0.82, 2.28, 0.04)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.415 * s, 1.14, hd - 0.06)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = 0.415 + 0.765 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select: (to: number, active: boolean) => {
      const idx = carillonLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(hw - 0.048, buttonY(idx), hd - 0.56)
    },
  }
}

export function carillonLiftArt(scene: T.Scene) {
  const led = floorDisplay('2F')
  const core1F = new T.Group()
  core1F.name = 'Carillon Midosuji 1F lift core'
  scene.add(core1F)
  groundCore(core1F, led.material)

  const portals = carillonLift.levels.map((y, i) => landingPortal(scene, y, carillonLift.numbers[i], led.material))
  const cabin = carillonCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - carillonLift.x, p.z - carillonLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    core1F.visible = dist < 110 && p.y > -2 && p.y < 6.5
    for (const { g, y, slide } of portals) {
      g.visible = dist < 95 && Math.abs(p.y - y) < 5.2
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) return
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(carillonLift.x, ride.y, carillonLift.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}
