import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import {
  hankyuDeptLift,
  hankyuDeptLiftYaw,
  hanshinDeptLift,
  hanshinDeptLiftYaw,
} from './deptStoreLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const hkCream = 0xdfd5c5
const hkUpperLimestone = 0xe8dfd0
const hkFlutedBronze = 0x5c4c3f
const hkChampagne = 0xb79b78
const hkOpalGlass = 0xf2f0e6
const hkAmberLintel = 0xffca6e
const hkMaroon = 0x5c2231
const hkBrass = 0xc39766
const hsStone = 0x54473d
const hsGold = 0xbb9b65
const darkBase = 0x282623

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.64,
  metalness: 0.06,
  emissive: 0x3b342b,
  emissiveIntensity: 0.28,
})
const hkDoorMat = new T.MeshStandardMaterial({
  color: hkBrass,
  roughness: 0.3,
  metalness: 0.76,
  emissive: 0x302417,
  emissiveIntensity: 0.24,
})
const hsDoorMat = new T.MeshStandardMaterial({
  color: 0xa99e90,
  roughness: 0.32,
  metalness: 0.74,
  emissive: 0x292520,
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
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

function directoryMat(title: string, subtitle: string, accent: string, rows: readonly [string, string][]) {
  const map = canvas(384, 420, (c) => {
    c.fillStyle = '#201a19'
    c.fillRect(0, 0, 384, 420)
    c.fillStyle = accent
    c.fillRect(0, 0, 384, 8)
    label(c, title, 192, 40, 24, '#eeddc2', 700, 'center')
    label(c, subtitle, 192, 72, 21, '#fff8ec', 600, 'center')
    const compact = rows.length > 4
    const startY = compact ? 116 : 136
    const step = Math.floor((compact ? 290 : 270) / rows.length)
    const flSize = compact ? 27 : 34
    const descSize = compact ? 18 : 20
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = startY + i * step
      c.fillStyle = '#50423b'
      c.fillRect(24, y - (compact ? 16 : 20), 336, 2)
      label(c, fl, 36, y + (compact ? 11 : 14), flSize, '#ffd482', 760, 'left')
      label(c, desc, 114, y + (compact ? 11 : 14), descSize, '#f4efe6', 540, 'left', 248)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// 1. Hankyu Department Store Umeda Main Store (B2-2F, 9F-10F)
function buildHankyuDeptBank(scene: T.Scene) {
  const led = floorDisplay('1F', '#2a121a', '#c39766')
  const { width: w, depth: d } = hankyuDeptLift.shaft // 2.66 x 2.66
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.86
  const doorH = 2.38

  const portals = hankyuDeptLift.levels.map((y, idx) => {
    const g = new T.Group()
    g.name = `Hankyu Dept Store lift ${liftFloor(hankyuDeptLift.numbers[idx])}`
    g.position.set(hankyuDeptLift.x, y, hankyuDeptLift.z)
    g.rotation.y = hankyuDeptLiftYaw
    scene.add(g)

    const b = new Batch(g)
    const upper = y >= 33
    const h = y === -12 ? 4.0 : y === -6 ? 4.2 : upper ? 4.78 : 5.32
    const pierW = hw - doorHalf
    const stoneColor = upper ? hkUpperLimestone : hkCream
    const jambColor = upper ? hkChampagne : hkBrass

    // Front piers & doorway surround
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, stoneColor, stoneMat)
      b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, jambColor, steel)
    }
    b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.14, doorHalf * 2, h - 0.02 - doorH, 0.28, stoneColor, stoneMat)
    b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, jambColor, steel)

    // Side walls strictly behind front piers
    const sideD = d - 0.58
    for (const s of sides) {
      b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, stoneColor, stoneMat)
      for (const v of [-0.66, 0, 0.66]) {
        b.block(s * (hw + 0.024), h / 2, v - 0.14, 0.048, h - 0.42, 0.08, upper ? hkFlutedBronze : hkBrass, steel)
      }
    }
    b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, stoneColor, stoneMat)
    b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, darkBase)

    if (upper) {
      // Real-world 9F/10F architectural portal: cream limestone + dark bronze vertically-fluted outer piers
      // + frosted illuminated white-opal glass side pilasters + continuous glowing warm amber-gold lintel bar.
      for (const s of sides) {
        // Dark-bronze vertically fluted outer pier ribs
        for (const off of [0.05, 0.11, 0.17]) {
          b.block(s * (hw - off), h / 2, hd + 0.012, 0.032, h - 0.22, 0.036, hkFlutedBronze, steel)
        }
        // Frosted illuminated white-opal glass vertical light-box pilaster beside champagne jamb
        b.block(s * (doorHalf + 0.185), doorH / 2 + 0.08, hd + 0.008, 0.092, doorH + 0.14, 0.026, hkOpalGlass, glow)
        b.block(s * (doorHalf + 0.245), doorH / 2 + 0.08, hd + 0.01, 0.026, doorH + 0.18, 0.032, hkChampagne, steel)
      }
      // Continuous glowing warm amber-gold horizontal lintel bar across portal width
      b.block(0, doorH + 0.045, hd + 0.026, w - 0.16, 0.068, 0.024, hkAmberLintel, glow)
      // Dark bronze base plinth & champagne-bronze crown cornice with warm indirect halo
      b.block(0, 0.11, -0.14, w + 0.08, 0.22, d - 0.44, hkFlutedBronze, steel)
      b.block(0, h - 0.12, 0, w + 0.1, 0.2, d + 0.1, hkChampagne, steel)
      b.block(0, h - 0.25, 0, w + 0.06, 0.045, d + 0.06, warm, glow)
    } else {
      // Hankyu signature maroon plinth & gilded cornice halo (B2–2F)
      b.block(0, 0.11, -0.14, w + 0.08, 0.22, d - 0.44, hkMaroon, steel)
      b.block(0, h - 0.14, 0, w + 0.1, 0.24, d + 0.1, hkMaroon, steel)
      b.block(0, h - 0.3, 0, w + 0.06, 0.045, d + 0.06, warm, glow)
    }

    // Live floor LED, glowing call buttons & official hankyuDept header
    const plateColor = upper ? hkFlutedBronze : hkMaroon
    b.block(0, doorH + 0.28, hd + 0.02, 0.48, 0.2, 0.028, plateColor, steel)
    b.wall(0, doorH + 0.28, hd + 0.04, 0.42, 0.16, 0, led.material)

    b.block(doorHalf + 0.28, 1.16, hd + 0.024, 0.15, 0.42, 0.04, plateColor, steel)
    for (const off of [-0.078, 0.078]) {
      b.block(doorHalf + 0.28, 1.16 + off, hd + 0.05, 0.06, 0.06, 0.016, warm, glow)
    }

    const headerY = y < 0 ? 3.36 : upper ? 3.56 : 3.68
    b.block(0, headerY, hd + 0.02, 2.52, 0.62, 0.06, plateColor, steel)
    b.wall(
      0,
      headerY,
      hd + 0.056,
      2.42,
      0.54,
      0,
      umedaFaceMaterial(
        {
          jp: '阪急うめだ本店 エレベーター',
          en: 'Hankyu Dept. · B2–10F',
          floor: liftFloor(hankyuDeptLift.numbers[idx]),
          icons: ['elevator'],
        },
        2.42,
        0.54,
        'hankyuDept',
        `Hankyu Dept Lift ${liftFloor(hankyuDeptLift.numbers[idx])}`,
      ),
    )

    b.finish(96)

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

  // Cabin parked cleanly above 2F when idle
  const cabinG = new T.Group()
  cabinG.name = 'Hankyu Dept Store lift cabin'
  cabinG.position.set(hankyuDeptLift.x, 22.0, hankyuDeptLift.z)
  cabinG.rotation.y = hankyuDeptLiftYaw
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
  cb.block(0, ch / 2, -chd + 0.04, cw, ch - 0.08, 0.08, hkCream, stoneMat)
  cb.block(0, 1.44, -chd + 0.095, cw - 0.34, 1.24, 0.018, 0x9aa4a9, steel)
  cb.block(0, 0.9, -chd + 0.15, cw - 0.28, 0.045, 0.045, hkBrass, steel)

  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.12, hkCream, stoneMat)
    cb.block(s * (chw - 0.09), 0.38, 0, 0.028, 0.68, cd - 0.22, hkMaroon, steel)
    cb.block(s * (chw - 0.13), 0.9, 0, 0.042, 0.042, cd - 0.3, hkBrass, steel)
  }
  for (const s of sides) {
    cb.block(s * (chw - 0.09), ch / 2, chd - 0.05, 0.18, ch - 0.08, 0.09, hkBrass, steel)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.34, 0.18, 0.09, hkMaroon, steel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.44, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.24, 0.44, 0.04, 0.96, 0.22, hkMaroon, steel)
  for (let i = 0; i < 6; i++) {
    cb.block(chw - 0.124, 0.90 + i * 0.11, 0.44, 0.014, 0.062, 0.062, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.1,
    0.56,
    0.6,
    -pi / 2,
    directoryMat('HANKYU UMEDA', '阪急うめだ本店', '#c39766', [
      ['10F', 'Umeda SOUQ · Beauty'],
      ['9F', 'Festival Plaza · Event Hall'],
      ['2F', 'Cosmetics · Deck'],
      ['1F', 'Accessories · Concourse'],
      ['B1', 'Depachika Food Hall'],
      ['B2', 'Fresh Market · Fruit'],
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
    const dist = Math.hypot(p.x - hankyuDeptLift.x, p.z - hankyuDeptLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    for (const { g, y, slide } of portals) {
      g.visible = dist < 115 && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(hankyuDeptLift.x, 22.0, hankyuDeptLift.z)
      if (dist < 40) {
        const nearest = hankyuDeptLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(hankyuDeptLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(hankyuDeptLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(hankyuDeptLift.x, ride.y, hankyuDeptLift.z)
    const q = 0.422 + Math.max(0, Math.min(1, open)) * 0.76
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

// 2. Hanshin Department Store Umeda Main Store (B1-2F) replacing publicElevators[1]
function buildHanshinDeptBank(scene: T.Scene) {
  const led = floorDisplay('1F', '#211d1a', '#bb9b65')
  const { width: w, depth: d } = hanshinDeptLift.shaft // 4.298 x 3.29
  const hw = w / 2 // 2.149
  const hd = d / 2 // 1.645
  const doorHalf = 1.06
  const doorH = 2.52

  const portals = hanshinDeptLift.levels.map((y, idx) => {
    const g = new T.Group()
    g.name = `Hanshin Dept Store lift ${liftFloor(hanshinDeptLift.numbers[idx])}`
    g.position.set(hanshinDeptLift.x, y, hanshinDeptLift.z)
    g.rotation.y = hanshinDeptLiftYaw // local +Z faces north (-Z world)
    scene.add(g)

    const b = new Batch(g)
    const h = y === -6 ? 3.98 : 5.54
    const pierW = hw - doorHalf // 1.089

    // Dark walnut-stone body matching hanshin.ts publicElevators cleanly split around north doorway
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.16, pierW, h - 0.04, 0.32, hsStone, stoneMat)
      b.block(s * (doorHalf + 0.07), doorH / 2 + 0.01, hd - 0.01, 0.14, doorH - 0.02, 0.09, hsGold, steel)
    }
    b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.16, doorHalf * 2, h - 0.02 - doorH, 0.32, hsStone, stoneMat)
    b.block(0, doorH + 0.13, hd - 0.01, doorHalf * 2 + 0.28, 0.26, 0.09, hsGold, steel)

    // Side walls strictly behind front piers + solid rear core wall
    const sideD = d - 0.66
    for (const s of sides) {
      b.block(s * (hw - 0.16), h / 2, -0.16, 0.32, h - 0.04, sideD, hsStone, stoneMat)
    }
    b.block(0, h / 2, -hd + 0.16, w - 0.04, h - 0.04, 0.32, hsStone, stoneMat)
    b.block(0, h / 2, -hd + 0.38, w - 0.72, h - 0.2, 0.08, darkBase)

    // Preserve static decorative south elevator facade on 1F & 2F matching hanshin.ts
    if (y >= 0) {
      b.block(0, 1.38, -hd - 0.04, 2.84, 2.74, 0.08, hsGold, steel)
      for (const s of sides) b.block(s * 0.65, 1.32, -hd - 0.09, 1.28, 2.6, 0.04, 0xa99e90, steel)
      b.wall(
        0,
        3.46,
        -hd - 0.04,
        2.88,
        0.58,
        pi,
        umedaFaceMaterial(
          {
            jp: 'エレベーター',
            en: 'ELEVATOR',
            floor: liftFloor(hanshinDeptLift.numbers[idx]),
            icons: ['elevator'],
            align: 'center',
          },
          2.88,
          0.58,
          'hanshinDept',
          `Hanshin Lift South ${liftFloor(hanshinDeptLift.numbers[idx])}`,
        ),
      )
    }

    // Active north face LED, call column, brass lintel & hanshinDept fascia
    b.block(0, doorH + 0.3, hd + 0.02, 0.56, 0.22, 0.032, darkBase, steel)
    b.wall(0, doorH + 0.3, hd + 0.044, 0.48, 0.17, 0, led.material)

    b.block(doorHalf + 0.38, 1.24, hd + 0.02, 0.18, 0.52, 0.055, darkBase, steel)
    for (const off of [-0.082, 0.082]) {
      b.block(doorHalf + 0.38, 1.24 + off, hd + 0.054, 0.072, 0.068, 0.016, warm, glow)
    }

    const headerY = y < 0 ? 3.36 : 3.52
    b.block(0, headerY, hd + 0.02, 3.04, 0.64, 0.06, darkBase, steel)
    b.wall(
      0,
      headerY,
      hd + 0.056,
      2.92,
      0.56,
      0,
      umedaFaceMaterial(
        {
          jp: '阪神梅田本店 エレベーター',
          en: 'Hanshin Dept. · B1–2F',
          floor: liftFloor(hanshinDeptLift.numbers[idx]),
          icons: ['elevator'],
          align: 'center',
        },
        2.92,
        0.56,
        'hanshinDept',
        `Hanshin Lift North ${liftFloor(hanshinDeptLift.numbers[idx])}`,
      ),
    )

    b.finish(96)

    const leafGeo = new T.BoxGeometry(1.06, doorH - 0.04, 0.046)
    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(leafGeo, hsDoorMat)
      leaf.position.set(s * 0.532, doorH / 2, hd - 0.2)
      g.add(leaf)
      return leaf
    })
    return {
      g,
      y,
      slide(open: number) {
        const q = 0.532 + Math.max(0, Math.min(1, open)) * 0.94
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  // Cabin parked cleanly above 2F when idle
  const cabinG = new T.Group()
  cabinG.name = 'Hanshin Dept Store lift cabin'
  cabinG.position.set(hanshinDeptLift.x, 16.0, hanshinDeptLift.z)
  cabinG.rotation.y = hanshinDeptLiftYaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.62
  const cd = 2.48
  const ch = 2.62
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x352f2b, stoneMat)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, darkBase, steel)
  for (const s of sides) {
    cb.block(s * 0.68, ch - 0.09, 0, 0.14, 0.024, cd - 0.42, 0xffefd0, glow)
  }
  cb.block(0, ch / 2, -chd + 0.04, cw, ch - 0.08, 0.08, hsStone, stoneMat)
  cb.block(0, 1.44, -chd + 0.095, cw - 0.42, 1.24, 0.018, 0x9aa4a9, steel)
  cb.block(0, 0.92, -chd + 0.15, cw - 0.34, 0.045, 0.045, hsGold, steel)

  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.14, 0x746353, stoneMat)
    cb.block(s * (chw - 0.13), 0.92, 0, 0.042, 0.042, cd - 0.34, hsGold, steel)
  }
  for (const s of sides) {
    cb.block(s * (chw - 0.12), ch / 2, chd - 0.05, 0.24, ch - 0.08, 0.09, hsGold, steel)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.46, 0.18, 0.09, darkBase, steel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.48, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.18, 0.52, 0.04, 0.78, 0.22, darkBase, steel)
  for (let i = 0; i < 3; i++) {
    cb.block(chw - 0.124, 1.0 + i * 0.14, 0.52, 0.014, 0.072, 0.072, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.12,
    0.58,
    0.6,
    -pi / 2,
    directoryMat('HANSHIN UMEDA', '阪神梅田本店', '#bb9b65', [
      ['2F', 'Hanshin 2F · Skybridge'],
      ['1F', 'Shokusai Terrace · Midosuji'],
      ['B1', 'Food Hall · Snack Park'],
    ]),
  )
  cb.finish()

  const innerGeo = new T.BoxGeometry(1.02, 2.42, 0.036)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, hsDoorMat)
    m.position.set(s * 0.512, 1.24, chd - 0.05)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - hanshinDeptLift.x, p.z - hanshinDeptLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    for (const { g, y, slide } of portals) {
      g.visible = dist < 115 && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(hanshinDeptLift.x, 16.0, hanshinDeptLift.z)
      if (dist < 42) {
        const nearest = hanshinDeptLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(hanshinDeptLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(hanshinDeptLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(hanshinDeptLift.x, ride.y, hanshinDeptLift.z)
    const q = 0.512 + Math.max(0, Math.min(1, open)) * 0.9
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

export function deptStoreLiftArt(scene: T.Scene) {
  const hk = buildHankyuDeptBank(scene)
  const hs = buildHanshinDeptBank(scene)
  return (time: number, p: Pos, ride?: LiftRide) => {
    hk(time, p, ride?.lift === hankyuDeptLift ? ride : undefined)
    hs(time, p, ride?.lift === hanshinDeptLift ? ride : undefined)
  }
}
