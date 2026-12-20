import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import {
  inogateAlcoveW,
  inogateAlcoveX,
  inogateLift,
  inogateLiftDepth,
  inogateLiftFrontZ,
  inogateLiftX,
  inogateLiftZ,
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
  return { draw, material: new T.MeshBasicMaterial({ map, toneMapped: false }) }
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
  return new T.MeshBasicMaterial({ map, toneMapped: false })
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
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function buildLandingWall(scene: T.Scene, y: number, ledMat: T.Material) {
  const g = new T.Group()
  g.name = `INOGATE BARCHICA03 lift wall ${y}`
  g.position.set(inogateAlcoveX, y, inogateLiftFrontZ)
  g.rotation.y = pi // local +Z faces north (-Z) into alcove, local -Z faces south (+Z) into core
  scene.add(g)

  const b = new Batch(g)
  const is2F = y === 6
  const h = is2F ? 3.4 : y === 18 ? 3.2 : 2.79
  const wallColor = is2F ? 0x62594f : y === 12 ? 0x97735b : y === 15 ? 0xb58459 : 0x665247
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

  b.block(-halfW + eastW / 2, wallMidY, -0.1, eastW, wallH, 0.16, wallColor, is2F ? steel : woodMat)
  b.block(openWest + westW / 2, wallMidY, -0.1, westW, wallH, 0.16, wallColor, is2F ? steel : woodMat)
  b.block(
    activeLocalX,
    doorH + (h - 0.02 - doorH) / 2,
    -0.1,
    doorHalf * 2,
    h - 0.02 - doorH,
    0.16,
    wallColor,
    is2F ? steel : woodMat,
  )

  // Iron skirting (split around active East doorway) & top cornice matching BARCHICA03/INOGATE
  b.block(-halfW + eastW / 2, 0.09, -0.015, eastW - 0.02, 0.16, 0.05, iron, steel)
  b.block(openWest + westW / 2, 0.09, -0.015, westW - 0.02, 0.16, 0.05, iron, steel)
  b.block(0, h - 0.19, -0.01, w - 0.02, 0.22, 0.09, soot, steel)
  b.block(0, h - 0.32, 0.005, w - 0.1, 0.032, 0.05, warm, glow)

  // Corner light-seal pilasters tucked cleanly behind the back-wall seams so
  // no distant facade daylight ever peeks past the alcove return walls.
  for (const s of sides) {
    b.block(s * (inogateAlcoveW / 2 - 0.02), wallMidY, -0.22, 0.24, wallH - 0.04, 0.14, soot)
  }

  // Recessed inner shaft enclosure behind active East car so open doors never show rear void
  const shaftW = 2.28
  const shaftD = inogateLiftDepth - 0.18 // 2.42
  const shaftH = h - 0.1
  for (const s of sides) {
    b.block(activeLocalX + s * (shaftW / 2 + 0.05), 0.04 + shaftH / 2, -0.24 - shaftD / 2, 0.1, shaftH, shaftD, soot)
  }
  b.block(activeLocalX, 0.04 + shaftH / 2, -0.24 - shaftD, shaftW + 0.18, shaftH, 0.12, soot)
  b.block(activeLocalX, h - 0.04, -0.24 - shaftD / 2, shaftW + 0.14, 0.08, shaftD, soot)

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
    b.block(0, 4.44, 3.24, w + 0.16, 1.9, 0.14, 0x62594f, steel)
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
  root.position.set(inogateLiftX, 24.5, inogateLiftZ) // parked cleanly above 5F roof when idle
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
    if (y === 0) {
      // 1F portal matches neighboring liftFronts doors at local z = hd + 0.181 (world z = -71.21)
      b.block(0, 1.52, hd + 0.08, 2.69, 3.06, 0.16, soot, steel)
      b.block(0, 2.869, hd + 0.19, 0.52, 0.22, 0.04, soot, steel)
      b.wall(0, 2.869, hd + 0.214, 0.44, 0.16, 0, led.material)
      b.block(1.42, 1.12, hd + 0.19, 0.14, 0.36, 0.04, soot, steel)
      b.block(1.42, 1.18, hd + 0.216, 0.056, 0.056, 0.014, warm, glow)
      b.block(1.42, 1.06, hd + 0.216, 0.056, 0.056, 0.014, warm, glow)
      b.block(0, 0.016, hd + 0.56, 1.56, 0.018, 0.34, 0xe4b331)
    } else {
      // 2F freestanding travertine & bronze shuttle shaft on Colour Walk
      const h = 4.56
      const pierW = hw - doorHalf
      for (const s of sides) {
        b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, champagne, woodMat)
        b.block(s * (doorHalf + 0.05), doorH / 2, hd - 0.02, 0.1, doorH, 0.08, bronze, steel)
        b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, d - 0.56, champagne, woodMat)
      }
      b.block(0, doorH + (h - doorH) / 2, hd - 0.14, doorHalf * 2, h - doorH - 0.02, 0.28, champagne, woodMat)
      b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, bronze, steel)
      b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, champagne, woodMat)
      b.block(0, h - 0.22, 0, w + 0.08, 0.36, d + 0.08, soot, steel)
      b.block(0, h - 0.42, 0, w + 0.04, 0.044, d + 0.04, warm, glow)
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
      b.block(0, 0.016, hd + 0.48, 1.56, 0.018, 0.34, 0xe4b331)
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

export function inogateLiftArt(scene: T.Scene) {
  const led = floorDisplay('2F')
  const landingWalls = inogateLift.levels.map((y) => ({ y, g: buildLandingWall(scene, y, led.material) }))
  const doorRoot = new T.Group()
  doorRoot.name = 'INOGATE BARCHICA03 lift doors'
  scene.add(doorRoot)
  const doors = new Map(inogateLift.levels.map((y) => [y, doorPair(doorRoot, y)]))
  const cabin = buildCabin(scene, led.material)
  const shuttle = buildShuttleBank(scene)

  return (time: number, p: Pos, ride?: LiftRide) => {
    const mainRide = ride?.lift === inogateLift ? ride : undefined
    const shuttleRide = ride?.lift === inogateShuttleLift ? ride : undefined
    shuttle(time, p, shuttleRide)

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
      cabin.root.position.y = 24.5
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
