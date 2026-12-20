import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftBank, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { grandFrontNorthLift, grandFrontSouthLift } from './grandFrontLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const pearl = 0xdfd8cc
const warmStone = 0xcfc6b8
const bronze = 0x745d45
const timber = 0x8c6a46
const darkBase = 0x2f2d2b
const champagne = 0xb9ac99

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.66,
  metalness: 0.05,
  emissive: 0x3b352d,
  emissiveIntensity: 0.28,
})
const woodMat = new T.MeshStandardMaterial({
  roughness: 0.58,
  metalness: 0.04,
  emissive: 0x332418,
  emissiveIntensity: 0.26,
})
const doorMetal = new T.MeshStandardMaterial({
  color: champagne,
  roughness: 0.32,
  metalness: 0.74,
  emissive: 0x2c2720,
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
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

function cabinDirectory(wing: 'south' | 'north') {
  const map = canvas(384, 340, (c) => {
    c.fillStyle = '#201d1a'
    c.fillRect(0, 0, 384, 340)
    c.fillStyle = '#b4946c'
    c.fillRect(0, 0, 384, 8)
    label(c, 'GRAND FRONT OSAKA', 192, 44, 24, '#e7d8c0', 700, 'center')
    label(c, wing === 'south' ? '南館 エレベーター' : '北館 エレベーター', 192, 78, 22, '#fff8ec', 600, 'center')
    const rows =
      wing === 'south'
        ? ([
            ['2F', 'Promenade · Station Skybridge'],
            ['1F', 'South Gallery · Umekita Plaza'],
          ] as const)
        : ([
            ['2F', 'Knowledge Capital · Skybridges'],
            ['1F', 'Knowledge Plaza · Atrium'],
          ] as const)
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 148 + i * 94
      c.fillStyle = '#4e443a'
      c.fillRect(24, y - 24, 336, 2)
      label(c, fl, 38, y + 14, 38, '#ffd482', 760, 'left')
      label(c, desc, 118, y + 14, 20, '#f4efe6', 540, 'left', 244)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function buildBank(
  scene: T.Scene,
  lift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> },
  wing: 'south' | 'north',
  parkY: number,
) {
  const led = floorDisplay('1F')
  const { width: w, depth: d, yaw } = lift.shaft
  const hw = w / 2
  const hd = d / 2
  const h = 5.38
  const doorHalf = 0.86
  const doorH = 2.42
  const wingJp = wing === 'south' ? 'エレベーター · 南館' : 'エレベーター · 北館'
  const wingEn = wing === 'south' ? 'Elevators · South 1F / 2F' : 'Elevators · North 1F / 2F'

  const portals = lift.levels.map((y, idx) => {
    const g = new T.Group()
    g.name = `Grand Front ${wing} lift ${liftFloor(lift.numbers[idx])}`
    g.position.set(lift.x, y, lift.z)
    g.rotation.y = yaw
    scene.add(g)

    const b = new Batch(g)
    const pierW = hw - doorHalf
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, pearl, stoneMat)
      b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, bronze, steel)
    }
    b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.14, doorHalf * 2, h - 0.02 - doorH, 0.28, pearl, stoneMat)
    b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, bronze, steel)

    // Side walls strictly behind front piers (zero overlapping coplanar faces on y=0 / y=h)
    const sideD = d - 0.58
    for (const s of sides) {
      b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, pearl, stoneMat)
      for (const v of [-0.68, 0, 0.68]) {
        b.block(s * (hw + 0.024), h / 2, v - 0.14, 0.048, h - 0.36, 0.08, timber, woodMat)
      }
    }
    b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, pearl, stoneMat)
    b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, darkBase)

    // Plinth & warm bronze crown band
    b.block(0, 0.11, -0.14, w + 0.08, 0.22, d - 0.44, darkBase, steel)
    b.block(0, h - 0.14, 0, w + 0.1, 0.24, d + 0.1, bronze, steel)
    b.block(0, h - 0.3, 0, w + 0.06, 0.045, d + 0.06, warm, glow)

    // Live LED floor display, call buttons & Grand Front header fascia
    b.block(0, doorH + 0.28, hd + 0.02, 0.48, 0.2, 0.028, darkBase, steel)
    b.wall(0, doorH + 0.28, hd + 0.04, 0.42, 0.16, 0, led.material)

    b.block(doorHalf + 0.24, 1.16, hd + 0.015, 0.16, 0.42, 0.045, darkBase, steel)
    for (const off of [-0.078, 0.078]) {
      b.block(doorHalf + 0.24, 1.16 + off, hd + 0.044, 0.064, 0.064, 0.016, warm, glow)
    }

    b.block(0, 3.74, hd + 0.02, 2.52, 0.64, 0.06, darkBase, steel)
    b.wall(
      0,
      3.74,
      hd + 0.056,
      2.42,
      0.56,
      0,
      umedaFaceMaterial(
        { jp: wingJp, en: wingEn, floor: liftFloor(lift.numbers[idx]), icons: ['elevator'] },
        2.42,
        0.56,
        'grandFront',
        `Grand Front ${wing} Lift ${liftFloor(lift.numbers[idx])}`,
      ),
    )

    b.finish(96)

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
  })

  // Cabin parked cleanly high above the building when idle
  const cabinG = new T.Group()
  cabinG.name = `Grand Front ${wing} lift cabin`
  cabinG.position.set(lift.x, parkY, lift.z)
  cabinG.rotation.y = yaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.12
  const cd = 2.12
  const ch = 2.58
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x3b3632, stoneMat)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, darkBase, steel)
  for (const s of sides) {
    cb.block(s * 0.56, ch - 0.09, 0, 0.14, 0.024, cd - 0.38, 0xffefd0, glow)
  }
  cb.block(0, ch / 2, -chd + 0.04, cw, ch - 0.08, 0.08, warmStone, stoneMat)
  cb.block(0, 1.44, -chd + 0.095, cw - 0.34, 1.24, 0.018, 0x9aa4a9, steel)
  cb.block(0, 0.9, -chd + 0.15, cw - 0.28, 0.045, 0.045, bronze, steel)

  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.12, timber, woodMat)
    cb.block(s * (chw - 0.09), 0.38, 0, 0.028, 0.68, cd - 0.22, warmStone, stoneMat)
    cb.block(s * (chw - 0.13), 0.9, 0, 0.042, 0.042, cd - 0.3, bronze, steel)
  }
  for (const s of sides) {
    cb.block(s * (chw - 0.09), ch / 2, chd - 0.05, 0.18, ch - 0.08, 0.09, bronze, steel)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.34, 0.18, 0.09, darkBase, steel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.44, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.18, 0.44, 0.04, 0.72, 0.22, darkBase, steel)
  for (let i = 0; i < 2; i++) {
    cb.block(chw - 0.124, 1.04 + i * 0.16, 0.44, 0.014, 0.072, 0.072, warm, glow)
  }
  cb.wall(chw - 0.1, 1.46, -0.1, 0.56, 0.52, -pi / 2, cabinDirectory(wing))
  cb.finish()

  const innerGeo = new T.BoxGeometry(0.84, 2.34, 0.036)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(s * 0.422, 1.2, chd - 0.05)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - lift.x, p.z - lift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = dist < 115 && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }

    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(lift.x, parkY, lift.z)
      if (dist < 42) {
        const nearest = lift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(lift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(lift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(lift.x, ride.y, lift.z)
    const q = 0.422 + Math.max(0, Math.min(1, open)) * 0.76
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

export function grandFrontLiftArt(scene: T.Scene) {
  const south = buildBank(scene, grandFrontSouthLift, 'south', 28.5)
  const north = buildBank(scene, grandFrontNorthLift, 'north', 36.5)
  return (time: number, p: Pos, ride?: LiftRide) => {
    south(time, p, ride?.lift === grandFrontSouthLift ? ride : undefined)
    north(time, p, ride?.lift === grandFrontNorthLift ? ride : undefined)
  }
}
