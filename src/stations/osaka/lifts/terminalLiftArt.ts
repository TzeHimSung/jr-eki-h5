import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import {
  daimaruLift,
  daimaruLiftYaw,
  hankyuTerminalLift,
  hankyuTerminalLiftYaw,
} from './terminalLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const hkMaroon = 0x5c1727
const hkIvory = 0xe2ddcf
const hkBrass = 0xc6a06c
const dmStone = 0xdfd8cb
const dmCharcoal = 0x282725
const dmBronze = 0xb89660

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.62,
  metalness: 0.06,
  emissive: 0x3b352c,
  emissiveIntensity: 0.26,
})
const hkDoorMat = new T.MeshStandardMaterial({
  color: hkBrass,
  roughness: 0.28,
  metalness: 0.78,
  emissive: 0x2f2317,
  emissiveIntensity: 0.24,
})
const dmDoorMat = new T.MeshStandardMaterial({
  color: dmBronze,
  roughness: 0.3,
  metalness: 0.76,
  emissive: 0x2c241b,
  emissiveIntensity: 0.22,
})

function floorDisplay(initial: string, bg: string, border: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = bg
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = border
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd27a'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#fff1ce', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { draw, material }
}

function directoryMat(title: string, subtitle: string, accent: string, rows: readonly [string, string][]) {
  const map = canvas(384, 400, (c) => {
    c.fillStyle = '#1e1918'
    c.fillRect(0, 0, 384, 400)
    c.fillStyle = accent
    c.fillRect(0, 0, 384, 8)
    label(c, title, 192, 42, 24, '#eeddc2', 700, 'center')
    label(c, subtitle, 192, 76, 22, '#fff8ec', 600, 'center')
    const step = Math.floor(250 / rows.length)
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 140 + i * step
      c.fillStyle = '#4f433c'
      c.fillRect(24, y - 20, 336, 2)
      label(c, fl, 38, y + 14, 34, '#ffd482', 760, 'left')
      label(c, desc, 114, y + 14, 20, '#f4efe6', 540, 'left', 248)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// 1. Hankyu Osaka-Umeda Station Terminal Lift (1F-3F)
function buildHankyuTerminalBank(scene: T.Scene) {
  const led = floorDisplay('2F', '#2a0f18', '#c6a06c')
  const { width: w, depth: d } = hankyuTerminalLift.shaft // 2.66 x 2.66
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.86
  const doorH = 2.38

  const portals = hankyuTerminalLift.levels.map((y, idx) => {
    const g = new T.Group()
    g.name = `Hankyu Terminal lift ${liftFloor(hankyuTerminalLift.numbers[idx])}`
    g.position.set(hankyuTerminalLift.x, y, hankyuTerminalLift.z)
    g.rotation.y = hankyuTerminalLiftYaw
    scene.add(g)

    const b = new Batch(g)
    const h = 5.26
    const pierW = hw - doorHalf

    // Ivory limestone piers & brass jambs
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, hkIvory, stoneMat)
      b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, hkBrass, steel)
    }
    b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.14, doorHalf * 2, h - 0.02 - doorH, 0.28, hkIvory, stoneMat)
    b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, hkBrass, steel)

    // Side & rear shaft walls cleanly recessed behind front piers
    const sideD = d - 0.58
    for (const s of sides) {
      b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, hkIvory, stoneMat)
      for (const v of [-0.66, 0, 0.66]) {
        b.block(s * (hw + 0.024), h / 2, v - 0.14, 0.048, h - 0.48, 0.08, hkMaroon, steel)
      }
    }
    b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, hkIvory, stoneMat)
    b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, dmCharcoal)

    // Iconic Hankyu Royal Maroon plinth, frieze & warm cove halo
    b.block(0, 0.12, -0.14, w + 0.08, 0.24, d - 0.44, hkMaroon, steel)
    b.block(0, h - 0.16, 0, w + 0.1, 0.28, d + 0.1, hkMaroon, steel)
    b.block(0, h - 0.34, 0, w + 0.06, 0.045, d + 0.06, warm, glow)

    // Live LED, call buttons & official Hankyu Railway header
    b.block(0, doorH + 0.26, hd + 0.02, 0.48, 0.2, 0.028, hkMaroon, steel)
    b.wall(0, doorH + 0.26, hd + 0.04, 0.42, 0.16, 0, led.material)

    b.block(doorHalf + 0.24, 1.16, hd + 0.015, 0.16, 0.42, 0.045, hkMaroon, steel)
    for (const off of [-0.078, 0.078]) {
      b.block(doorHalf + 0.24, 1.16 + off, hd + 0.044, 0.064, 0.064, 0.016, warm, glow)
    }

    b.block(0, 3.68, hd + 0.02, 2.54, 0.64, 0.06, hkMaroon, steel)
    b.wall(
      0,
      3.68,
      hd + 0.056,
      2.44,
      0.56,
      0,
      umedaFaceMaterial(
        {
          jp: '阪急大阪梅田駅 エレベーター',
          en: 'Hankyu Osaka-Umeda · 1F–3F',
          floor: liftFloor(hankyuTerminalLift.numbers[idx]),
          badges: ['HK'],
          icons: ['elevator'],
        },
        2.44,
        0.56,
        'hankyu',
        `Hankyu Terminal Lift ${liftFloor(hankyuTerminalLift.numbers[idx])}`,
      ),
    )

    b.finish(105)

    const leafGeo = new T.BoxGeometry(0.86, doorH - 0.04, 0.046)
    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(leafGeo, hkDoorMat)
      leaf.position.set(s * 0.432, doorH / 2, hd - 0.18)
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

  // Cabin parked cleanly above 3F when idle
  const cabinG = new T.Group()
  cabinG.name = 'Hankyu Terminal lift cabin'
  cabinG.position.set(hankyuTerminalLift.x, 26.0, hankyuTerminalLift.z)
  cabinG.rotation.y = hankyuTerminalLiftYaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.12
  const cd = 2.12
  const ch = 2.56
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x3b2c2a, stoneMat)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, hkMaroon, steel)
  for (const s of sides) {
    cb.block(s * 0.56, ch - 0.09, 0, 0.14, 0.024, cd - 0.38, 0xffefd0, glow)
  }
  cb.block(0, ch / 2, -chd + 0.04, cw, ch - 0.08, 0.08, hkIvory, stoneMat)
  cb.block(0, 1.44, -chd + 0.095, cw - 0.34, 1.24, 0.018, 0x9aa4a9, steel)
  cb.block(0, 0.9, -chd + 0.15, cw - 0.28, 0.045, 0.045, hkBrass, steel)

  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.12, hkIvory, stoneMat)
    cb.block(s * (chw - 0.09), 0.38, 0, 0.028, 0.68, cd - 0.22, hkMaroon, steel)
    cb.block(s * (chw - 0.13), 0.9, 0, 0.042, 0.042, cd - 0.3, hkBrass, steel)
  }
  for (const s of sides) {
    cb.block(s * (chw - 0.09), ch / 2, chd - 0.05, 0.18, ch - 0.08, 0.09, hkBrass, steel)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.34, 0.18, 0.09, hkMaroon, steel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.44, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.18, 0.44, 0.04, 0.78, 0.22, hkMaroon, steel)
  for (let i = 0; i < 3; i++) {
    cb.block(chw - 0.124, 1.0 + i * 0.14, 0.44, 0.014, 0.068, 0.068, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.1,
    0.56,
    0.58,
    -pi / 2,
    directoryMat('HANKYU RAILWAY', '阪急大阪梅田駅', '#c6a06c', [
      ['3F', '3F Central Gate · Tracks'],
      ['2F', '2F Central Gate · Concourse'],
      ['1F', 'BIGMAN · Kinokuniya'],
    ]),
  )
  cb.finish()

  const innerGeo = new T.BoxGeometry(0.84, 2.32, 0.036)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, hkDoorMat)
    m.position.set(s * 0.422, 1.19, chd - 0.05)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - hankyuTerminalLift.x, p.z - hankyuTerminalLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    for (const { g, y, slide } of portals) {
      g.visible = dist < 115 && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(hankyuTerminalLift.x, 26.0, hankyuTerminalLift.z)
      if (dist < 42) {
        const nearest = hankyuTerminalLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(hankyuTerminalLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(hankyuTerminalLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(hankyuTerminalLift.x, ride.y, hankyuTerminalLift.z)
    const q = 0.422 + Math.max(0, Math.min(1, open)) * 0.76
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

// 2. Daimaru Umeda / South Gate Building Lift (1F-2F)
function buildDaimaruBank(scene: T.Scene) {
  const led = floorDisplay('1F', '#201e1c', '#b89660')
  const { width: w, depth: d } = daimaruLift.shaft // 2.66 x 2.66
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.86
  const doorH = 2.38

  const portals = daimaruLift.levels.map((y, idx) => {
    const g = new T.Group()
    g.name = `Daimaru South Gate lift ${liftFloor(daimaruLift.numbers[idx])}`
    g.position.set(daimaruLift.x, y, daimaruLift.z)
    g.rotation.y = daimaruLiftYaw
    scene.add(g)

    const b = new Batch(g)
    const h = y < 0 ? 4.34 : y === 0 ? 4.82 : 4.88
    const pierW = hw - doorHalf

    // Warm South Gate travertine piers & champagne-bronze jambs
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, dmStone, stoneMat)
      b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, dmBronze, steel)
    }
    b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.14, doorHalf * 2, h - 0.02 - doorH, 0.28, dmStone, stoneMat)
    b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, dmBronze, steel)

    // Side & rear walls cleanly recessed behind front piers
    const sideD = d - 0.58
    for (const s of sides) {
      b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, dmStone, stoneMat)
      for (const v of [-0.66, 0, 0.66]) {
        b.block(s * (hw + 0.024), h / 2, v - 0.14, 0.048, h - 0.52, 0.075, dmCharcoal, steel)
      }
    }
    b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, dmStone, stoneMat)
    b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, dmCharcoal)

    // South Gate charcoal base, upper collar & warm luminous reveal matching arcPillars
    b.block(0, 0.14, -0.14, w + 0.08, 0.28, d - 0.44, dmCharcoal, steel)
    b.block(0, h - 0.24, 0, w + 0.1, 0.44, d + 0.1, dmCharcoal, steel)
    b.block(0, h - 0.48, 0, w + 0.06, 0.048, d + 0.06, 0xffedc8, glow)

    // Live LED, call buttons & official Daimaru header
    b.block(0, doorH + 0.26, hd + 0.02, 0.48, 0.2, 0.028, dmCharcoal, steel)
    b.wall(0, doorH + 0.26, hd + 0.04, 0.42, 0.16, 0, led.material)

    b.block(doorHalf + 0.24, 1.16, hd + 0.015, 0.16, 0.42, 0.045, dmCharcoal, steel)
    for (const off of [-0.078, 0.078]) {
      b.block(doorHalf + 0.24, 1.16 + off, hd + 0.044, 0.064, 0.064, 0.016, warm, glow)
    }

    b.block(0, 3.56, hd + 0.02, 2.54, 0.62, 0.06, dmCharcoal, steel)
    b.wall(
      0,
      3.56,
      hd + 0.056,
      2.44,
      0.54,
      0,
      umedaFaceMaterial(
        {
          jp: '大丸梅田店 エレベーター',
          en: 'Daimaru · South Gate B1–2F',
          floor: liftFloor(daimaruLift.numbers[idx]),
          icons: ['elevator'],
        },
        2.44,
        0.54,
        'daimaru',
        `Daimaru South Gate Lift ${liftFloor(daimaruLift.numbers[idx])}`,
      ),
    )

    b.finish(105)

    const leafGeo = new T.BoxGeometry(0.86, doorH - 0.04, 0.046)
    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(leafGeo, dmDoorMat)
      leaf.position.set(s * 0.432, doorH / 2, hd - 0.18)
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

  // Cabin parked cleanly above 2F when idle
  const cabinG = new T.Group()
  cabinG.name = 'Daimaru South Gate lift cabin'
  cabinG.position.set(daimaruLift.x, 16.0, daimaruLift.z)
  cabinG.rotation.y = daimaruLiftYaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.12
  const cd = 2.12
  const ch = 2.56
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x35312c, stoneMat)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, dmCharcoal, steel)
  for (const s of sides) {
    cb.block(s * 0.56, ch - 0.09, 0, 0.14, 0.024, cd - 0.38, 0xffefd0, glow)
  }
  cb.block(0, ch / 2, -chd + 0.04, cw, ch - 0.08, 0.08, dmStone, stoneMat)
  cb.block(0, 1.44, -chd + 0.095, cw - 0.34, 1.24, 0.018, 0x9aa4a9, steel)
  cb.block(0, 0.9, -chd + 0.15, cw - 0.28, 0.045, 0.045, dmBronze, steel)

  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.12, dmStone, stoneMat)
    cb.block(s * (chw - 0.09), 0.38, 0, 0.028, 0.68, cd - 0.22, dmCharcoal, steel)
    cb.block(s * (chw - 0.13), 0.9, 0, 0.042, 0.042, cd - 0.3, dmBronze, steel)
  }
  for (const s of sides) {
    cb.block(s * (chw - 0.09), ch / 2, chd - 0.05, 0.18, ch - 0.08, 0.09, dmBronze, steel)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.34, 0.18, 0.09, dmCharcoal, steel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.44, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.18, 0.44, 0.04, 0.78, 0.22, dmCharcoal, steel)
  for (let i = 0; i < 3; i++) {
    cb.block(chw - 0.124, 0.98 + i * 0.15, 0.44, 0.014, 0.068, 0.068, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.1,
    0.56,
    0.58,
    -pi / 2,
    directoryMat('DAIMARU UMEDA', '大丸梅田店・サウスゲート', '#b89660', [
      ['2F', 'South Gate · Cosmetics'],
      ['1F', 'Daimaru · Watch Salon'],
      ['B1', 'Gochiso Paradise · B1'],
    ]),
  )
  cb.finish()

  const innerGeo = new T.BoxGeometry(0.84, 2.32, 0.036)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, dmDoorMat)
    m.position.set(s * 0.422, 1.19, chd - 0.05)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - daimaruLift.x, p.z - daimaruLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    for (const { g, y, slide } of portals) {
      g.visible = dist < 110 && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(daimaruLift.x, 16.0, daimaruLift.z)
      if (dist < 42) {
        const nearest = daimaruLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(daimaruLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(daimaruLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(daimaruLift.x, ride.y, daimaruLift.z)
    const q = 0.422 + Math.max(0, Math.min(1, open)) * 0.76
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

export function terminalLiftArt(scene: T.Scene) {
  const hk = buildHankyuTerminalBank(scene)
  const dm = buildDaimaruBank(scene)
  return (time: number, p: Pos, ride?: LiftRide) => {
    hk(time, p, ride?.lift === hankyuTerminalLift ? ride : undefined)
    dm(time, p, ride?.lift === daimaruLift ? ride : undefined)
  }
}
