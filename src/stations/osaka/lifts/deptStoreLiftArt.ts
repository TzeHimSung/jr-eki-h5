import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftBank, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../station/portalKit.ts'
import {
  hankyuDeptLift,
  hankyuDeptLiftShaftHeight,
  hankyuDeptLiftYaw,
  hanshinDeptLift,
  hanshinDeptLiftYaw,
  hanshinEastLift,
  hanshinEastLiftYaw,
  hanshinLiftShaftHeight,
  hanshinWestLift,
  hanshinWestLiftYaw,
} from './deptStoreLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const hkCream = 0xf4ece0
const hkUpperLimestone = 0xf8f3ea
const hkFlutedBronze = 0x5c4c3f
const hkChampagne = 0xb79b78
const hkOpalGlass = 0xf2f0e6
const hkAmberLintel = 0xffca6e
const hkMaroon = 0x5c2231
const hkBrass = 0xc39766
const hsStone = 0x7a695a
const hsGold = 0xbb9b65
const darkBase = 0x282623
const eastCharcoal = 0x232830
const eastMullion = 0x353c45
const eastChampagne = 0xbda584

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
const hsEastDoorMat = new T.MeshStandardMaterial({
  color: 0xb9b4aa,
  roughness: 0.26,
  metalness: 0.78,
  emissive: 0x25272b,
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
  // FSR 3.1 reactive mask compatibility (reactivePass checks numeric userData.reactive)
  material.userData.reactive = 0.8
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return { draw, material }
}

function directoryMat(title: string, subtitle: string, accent: string, rows: readonly [string, string][]) {
  const twoCol = rows.length > 7
  const W = twoCol ? 512 : 384
  const H = twoCol ? 520 : 420
  const map = canvas(W, H, (c) => {
    c.fillStyle = '#201a19'
    c.fillRect(0, 0, W, H)
    c.fillStyle = accent
    c.fillRect(0, 0, W, 8)
    label(c, title, W / 2, 38, twoCol ? 23 : 24, '#eeddc2', 740, 'center', W - 28)
    label(c, subtitle, W / 2, 70, twoCol ? 19 : 21, '#fff8ec', 600, 'center', W - 28)
    if (twoCol) {
      const split = Math.ceil(rows.length / 2)
      const cols = [rows.slice(0, split), rows.slice(split)] as const
      const colW = 236
      const step = Math.min(62, Math.floor(404 / Math.max(1, split)))
      for (let ci = 0; ci < 2; ci++) {
        const x0 = ci === 0 ? 14 : 262
        for (const [i, [fl, desc]] of cols[ci].entries()) {
          const y = 104 + i * step
          c.fillStyle = '#50423b'
          c.fillRect(x0, y, colW, 1.5)
          const muted = desc.includes('Non-stop')
          label(c, fl, x0 + 6, y + step * 0.56, 20, muted ? '#9aa0a8' : '#ffd482', 760, 'left', 48)
          label(c, desc, x0 + 60, y + step * 0.56, 14, muted ? '#9aa0a8' : '#f4efe6', 540, 'left', colW - 66)
        }
      }
      return
    }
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
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return material
}

// 1. Hankyu Department Store Umeda Main Store (B2–13F, 15 stops)
function buildHankyuDeptBank(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const stoneMat = pbr.champagneLimestone
  const led = floorDisplay('1F', '#2a121a', '#c39766')
  const { width: w, depth: d } = hankyuDeptLift.shaft // 2.66 x 2.66
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.86
  const leafGeos = new Map<number, T.BoxGeometry>()
  const getLeafGeo = (doorH: number) => {
    let geo = leafGeos.get(doorH)
    if (!geo) {
      geo = new T.BoxGeometry(0.86, doorH - 0.04, 0.046)
      leafGeos.set(doorH, geo)
      onResetArt(() => geo!.dispose())
    }
    return geo
  }

  const portals = hankyuDeptLift.levels.map((y, idx) => {
    const code = liftFloor(hankyuDeptLift.numbers[idx])
    const g = new T.Group()
    g.name = `Hankyu Dept Store lift ${code}`
    g.position.set(hankyuDeptLift.x, y, hankyuDeptLift.z)
    g.rotation.y = hankyuDeptLiftYaw
    scene.add(g)

    const b = new Batch(g)
    const upper = y >= 33
    const h = hankyuDeptLiftShaftHeight(y)
    const doorH = h < 2.6 ? 2.04 : h < 3.1 ? 2.18 : 2.38
    const lintelH = h < 2.6 ? 0.045 : h < 3.1 ? 0.07 : h < 3.6 ? 0.12 : 0.16
    const pierW = hw - doorHalf
    const stoneColor = upper || y >= 12 ? hkUpperLimestone : hkCream
    const jambColor = upper || y >= 12 ? hkChampagne : hkBrass

    // Front piers & doorway surround
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, stoneColor, stoneMat)
      b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, jambColor, steel)
    }
    const transomH = h - 0.02 - doorH
    b.block(0, doorH + transomH / 2, hd - 0.14, doorHalf * 2, transomH, 0.28, stoneColor, stoneMat)
    b.block(0, doorH + lintelH / 2, hd - 0.02, doorHalf * 2 + 0.22, lintelH, 0.08, jambColor, steel)

    // Side walls strictly behind front piers
    const sideD = d - 0.58
    for (const s of sides) {
      b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, stoneColor, stoneMat)
      for (const v of [-0.66, 0, 0.66]) {
        b.block(s * (hw + 0.024), h / 2, v - 0.14, 0.048, Math.max(0.4, h - 0.36), 0.08, upper || y >= 12 ? hkFlutedBronze : hkBrass, steel)
      }
    }
    b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, stoneColor, stoneMat)
    b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, 0xffffff, pbr.darkCharcoalFrame)

    if (upper) {
      // Real-world 9F-13F architectural portal: cream limestone + dark bronze vertically-fluted outer piers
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
      b.block(0, h - 0.11, 0, w + 0.1, 0.18, d + 0.1, hkChampagne, steel)
      b.block(0, h - 0.23, 0, w + 0.06, 0.04, d + 0.06, warm, glow)
    } else if (h < 3.6) {
      // Mid floors 3F-8F (h = 2.39..3.36 m): crisp limestone + dark-bronze plinth & compact crown strictly below ceiling
      b.block(0, 0.09, -0.14, w + 0.08, 0.18, d - 0.44, hkFlutedBronze, steel)
      const crownH = h < 2.6 ? 0.036 : 0.08
      b.block(0, h - crownH / 2, 0, w + 0.08, crownH, d + 0.08, hkChampagne, steel)
    } else {
      // Hankyu signature maroon plinth & gilded cornice halo (B2–2F)
      b.block(0, 0.11, -0.14, w + 0.08, 0.22, d - 0.44, hkMaroon, steel)
      b.block(0, h - 0.14, 0, w + 0.1, 0.24, d + 0.1, hkMaroon, steel)
      b.block(0, h - 0.3, 0, w + 0.06, 0.045, d + 0.06, warm, glow)
    }

    // Live floor LED, glowing call buttons & official hankyuDept header (adaptive to ceiling height h)
    const plateColor = upper || y >= 12 ? hkFlutedBronze : hkMaroon
    const btnX = doorHalf + 0.28 // 1.14 (centered on right pier [0.97..1.33])
    b.block(btnX, 1.16, hd + 0.024, 0.15, 0.42, 0.04, plateColor, steel)
    for (const off of [-0.078, 0.078]) {
      b.block(btnX, 1.16 + off, hd + 0.05, 0.06, 0.06, 0.016, warm, glow)
    }

    if (h < 3.1) {
      // 3F/4F (h = 2.39) & 7F/8F (h = 2.88): mount live LED on right pier & compact fascia cleanly above door
      const ledY = h < 2.6 ? 1.72 : 1.78
      b.block(btnX, ledY, hd + 0.024, 0.3, 0.18, 0.028, plateColor, steel)
      b.wall(btnX, ledY, hd + 0.042, 0.26, 0.14, 0, led.material)

      const headerH = h < 2.6 ? 0.22 : 0.38
      const backH = headerH + (h < 2.6 ? 0.03 : 0.06)
      const headerY = h < 2.6 ? 2.225 : 2.52
      b.block(0, headerY, hd + 0.02, 2.44, backH, 0.048, plateColor, steel)
      b.wall(
        0,
        headerY,
        hd + 0.05,
        2.34,
        headerH,
        0,
        umedaFaceMaterial(
          {
            jp: '阪急うめだ本店 エレベーター',
            en: 'Hankyu Dept. · B2–13F',
            floor: code,
            icons: ['elevator'],
          },
          2.34,
          headerH,
          'hankyuDept',
          `Hankyu Dept Lift ${code}`,
        ),
      )
    } else {
      const ledY = h < 3.6 ? 2.63 : doorH + 0.28
      b.block(0, ledY, hd + 0.02, 0.48, 0.2, 0.028, plateColor, steel)
      b.wall(0, ledY, hd + 0.04, 0.42, 0.16, 0, led.material)

      const headerH = h < 3.6 ? 0.42 : h < 4.0 ? 0.44 : 0.54
      const backH = headerH + 0.08
      const headerY = h < 3.6 ? 3.01 : h < 4.0 ? 3.16 : h < 4.3 ? 3.3 : upper ? 3.56 : 3.68
      b.block(0, headerY, hd + 0.02, 2.52, backH, 0.06, plateColor, steel)
      b.wall(
        0,
        headerY,
        hd + 0.056,
        2.42,
        headerH,
        0,
        umedaFaceMaterial(
          {
            jp: '阪急うめだ本店 エレベーター',
            en: 'Hankyu Dept. · B2–13F',
            floor: code,
            icons: ['elevator'],
          },
          2.42,
          headerH,
          'hankyuDept',
          `Hankyu Dept Lift ${code}`,
        ),
      )
    }

    b.finish(96)

    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(getLeafGeo(doorH), hkDoorMat)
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

  // Cabin parked cleanly above 13F (y = 63.0) when idle so it never appears inside any walkable floor
  const cabinG = new T.Group()
  cabinG.name = 'Hankyu Dept Store lift cabin'
  cabinG.position.set(hankyuDeptLift.x, 63.0, hankyuDeptLift.z)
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

  // Dual-column 15-stop illuminated floor buttons + 2-column bilingual B2–13F directory
  cb.block(chw - 0.1, 1.18, 0.5, 0.04, 1.02, 0.3, hkMaroon, steel)
  const hkSplit = Math.ceil(hankyuDeptLift.levels.length / 2)
  for (let i = 0; i < hankyuDeptLift.levels.length; i++) {
    const col = i >= hkSplit ? 1 : 0
    const row = col === 1 ? i - hkSplit : i
    cb.block(chw - 0.124, 0.78 + row * 0.105, 0.5 + (col === 0 ? -0.068 : 0.068), 0.014, 0.052, 0.072, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.22,
    0.72,
    0.72,
    -pi / 2,
    directoryMat('HANKYU UMEDA', '阪急うめだ本店（B2–13F）', '#c39766', [
      ['13F', 'Shukusai Dining · Roof View'],
      ['12F', 'Shukusai Dining · Atrium'],
      ['11F', 'Baby · Kids · Kimono'],
      ['10F', 'Umeda SOUQ · Beauty'],
      ['9F', 'Festival Plaza · Event Hall'],
      ['8F', 'GREEN AGE · Art Gallery'],
      ['7F', 'Living · comfortQ · Ladies'],
      ['6F', 'HANKYU LUXURY · Watches'],
      ['5F', 'HANKYU LUXURY · Jewelry'],
      ['4F', 'Contemporary · Shoes'],
      ['3F', 'BEYOND WORLD · Mode'],
      ['2F', 'Cosmetics · Deck'],
      ['1F', 'Accessories · Concourse'],
      ['B1', 'Depachika Food Hall'],
      ['B2', 'Fresh Market · Fruit'],
    ]),
  )
  cb.finish()

  const innerGeo = new T.BoxGeometry(0.84, 2.32, 0.036)
  onResetArt(() => innerGeo.dispose())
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
      g.visible = dist < 115 && Math.abs(p.y - y) < (y >= 12 && y <= 29.5 ? 6.8 : 8.5)
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(hankyuDeptLift.x, 63.0, hankyuDeptLift.z)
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

type HanshinStoneBankOpts = {
  readonly lift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> }
  readonly yaw: number
  readonly bankTag: string
  readonly jpHeader: string
  readonly enHeader: string
  readonly dirSubtitle: string
  readonly directoryRows: readonly [string, string][]
}

function hanshinPortalDoorHeight(h: number): number {
  if (h < 2.95) return 2.08
  if (h < 3.4) return 2.22
  if (h < 3.85) return 2.34
  return 2.48
}

function hanshinFloorVis(dist: number, py: number, floorY: number): boolean {
  if (floorY >= 12 && floorY <= 29.5) return dist < 95 && Math.abs(py - floorY) < 6.8
  return dist < 110 && Math.abs(py - floorY) < 6.8
}

// 2 & 3. Shared walnut-stone & champagne-gold builder for Hanshin Central (B2–9F) & West (B1–9F) banks.
// Respects strict per-floor ceiling heights (3F/4F = 2.66 m, 7F/8F = 3.15 m, 5F/6F = 3.60 m, 9F = 5.20 m)
// with zero coplanar face overlaps and reactive FSR 3.1 LEDs.
function buildHanshinStoneBank(scene: T.Scene, opts: HanshinStoneBankOpts) {
  const { lift, yaw, bankTag, jpHeader, enHeader, dirSubtitle, directoryRows } = opts
  const pbr = oscRetailPbr()
  const stoneMat = pbr.travertine
  const led = floorDisplay('1F', '#211d1a', '#bb9b65')
  const { width: w, depth: d } = lift.shaft // ~4.30 x 3.29
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 1.06
  const leafGeos = new Map<number, T.BoxGeometry>()
  const getLeafGeo = (doorH: number) => {
    let geo = leafGeos.get(doorH)
    if (!geo) {
      geo = new T.BoxGeometry(doorHalf - 0.008, doorH - 0.03, 0.044)
      leafGeos.set(doorH, geo)
      onResetArt(() => geo!.dispose())
    }
    return geo
  }

  const portals = lift.levels.map((y, idx) => {
    const code = liftFloor(lift.numbers[idx])
    const g = new T.Group()
    g.name = `Hanshin ${bankTag} lift ${code}`
    g.position.set(lift.x, y, lift.z)
    g.rotation.y = yaw
    scene.add(g)

    const b = new Batch(g)
    const h = hanshinLiftShaftHeight(y)
    const doorH = hanshinPortalDoorHeight(h)
    const pierW = hw - doorHalf - 0.004
    const wallT = 0.32
    const sideD = d - wallT * 2 - 0.02

    // Front walnut-stone piers & upper transom strictly split around doorway
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2 + 0.004), h / 2, hd - wallT / 2, pierW, h - 0.02, wallT, hsStone, stoneMat)
      // Proud champagne-gold door jambs
      b.block(s * (doorHalf + 0.064), doorH / 2 + 0.005, hd + 0.034, 0.12, doorH - 0.01, 0.06, hsGold, steel)
    }
    const transomH = h - 0.01 - doorH
    b.block(0, doorH + transomH / 2 + 0.004, hd - wallT / 2, doorHalf * 2 - 0.008, transomH - 0.008, wallT, hsStone, stoneMat)
    // Proud champagne-gold lintel bar
    const lintelH = h < 3.0 ? 0.06 : 0.14
    b.block(0, doorH + lintelH / 2 + 0.004, hd + 0.034, doorHalf * 2 + 0.248, lintelH, 0.06, hsGold, steel)

    // Side & rear walls strictly disjoint from front piers
    for (const s of sides) {
      b.block(s * (hw - wallT / 2), h / 2, 0, wallT, h - 0.02, sideD, hsStone, stoneMat)
      b.block(s * (hw + 0.014), 0.09, 0, 0.022, 0.16, sideD - 0.06, darkBase, steel)
      b.block(s * (hw + 0.014), h - 0.09, 0, 0.022, 0.12, sideD - 0.06, hsGold, steel)
    }
    b.block(0, h / 2, -hd + wallT / 2, w - 0.02, h - 0.02, wallT, hsStone, stoneMat)
    b.block(0, h / 2, -hd + wallT + 0.044, w - 0.72, h - 0.16, 0.06, 0xffffff, pbr.darkCharcoalFrame)

    // Preserve static decorative opposite elevator facade on 1F & 2F matching hanshin.ts
    if (y === 0 || y === 6) {
      b.block(0, 1.38, -hd - 0.04, 2.84, 2.74, 0.072, hsGold, steel)
      for (const s of sides) b.block(s * 0.65, 1.32, -hd - 0.096, 1.28, 2.6, 0.036, 0xa99e90, steel)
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
            floor: code,
            icons: ['elevator'],
            align: 'center',
          },
          2.88,
          0.58,
          'hanshinDept',
          `Hanshin ${bankTag} Rear ${code}`,
        ),
      )
    } else {
      // Subtle gold accent ribs & base plinth on rear shaft wall on B2/B1/3F–9F
      b.block(0, 0.09, -hd - 0.014, w - 0.16, 0.16, 0.022, darkBase, steel)
      for (const s of sides) {
        b.block(s * (hw * 0.52), h / 2, -hd - 0.014, 0.04, h - 0.28, 0.022, hsGold, steel)
      }
    }

    // Call button column on right pier (+X)
    const btnX = doorHalf + 0.44
    b.block(btnX, 1.18, hd + 0.024, 0.18, 0.5, 0.042, darkBase, steel)
    for (const off of [-0.082, 0.082]) {
      b.block(btnX, 1.18 + off, hd + 0.056, 0.072, 0.068, 0.014, warm, glow)
    }

    // Adaptive LED & hanshinDept fascia strictly below portal height h
    if (h < 3.0) {
      // 3F/4F (h=2.64 m): wide fascia centered in transom, live LED mounted cleanly on right pier above buttons
      b.block(btnX, 1.88, hd + 0.024, 0.52, 0.22, 0.036, darkBase, steel)
      b.wall(btnX, 1.88, hd + 0.048, 0.46, 0.17, 0, led.material)

      const headerY = 2.38
      const headerH = 0.36
      b.block(0, headerY, hd + 0.026, 2.86, headerH + 0.05, 0.044, darkBase, steel)
      b.wall(
        0,
        headerY,
        hd + 0.056,
        2.74,
        headerH,
        0,
        umedaFaceMaterial(
          {
            jp: jpHeader,
            en: enHeader,
            floor: code,
            icons: ['elevator'],
            align: 'center',
          },
          2.74,
          headerH,
          'hanshinDept',
          `Hanshin ${bankTag} ${code}`,
        ),
      )
    } else {
      const ledY = doorH + lintelH + 0.14
      b.block(0, ledY, hd + 0.024, 0.56, 0.22, 0.032, darkBase, steel)
      b.wall(0, ledY, hd + 0.048, 0.48, 0.17, 0, led.material)

      const headerH = h < 3.4 ? 0.38 : h < 3.85 ? 0.48 : 0.56
      const headerY = Math.min(h - headerH / 2 - 0.12, ledY + 0.14 + headerH / 2 + 0.14)
      b.block(0, headerY, hd + 0.028, 3.04, headerH + 0.08, 0.052, darkBase, steel)
      b.wall(
        0,
        headerY,
        hd + 0.062,
        2.92,
        headerH,
        0,
        umedaFaceMaterial(
          {
            jp: jpHeader,
            en: enHeader,
            floor: code,
            icons: ['elevator'],
            align: 'center',
          },
          2.92,
          headerH,
          'hanshinDept',
          `Hanshin ${bankTag} ${code}`,
        ),
      )
    }

    b.finish(96)

    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(getLeafGeo(doorH), hsDoorMat)
      leaf.position.set(s * (doorHalf / 2), doorH / 2, hd - 0.2)
      g.add(leaf)
      return leaf
    })
    return {
      g,
      y,
      slide(open: number) {
        const q = doorHalf / 2 + Math.max(0, Math.min(1, open)) * 0.94
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  // Cabin (parked at y=42 inside closed 10F zone when idle)
  const cabinG = new T.Group()
  cabinG.name = `Hanshin ${bankTag} lift cabin`
  cabinG.position.set(lift.x, 42.0, lift.z)
  cabinG.rotation.y = yaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.62
  const cd = 2.48
  const ch = 2.54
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

  // Dual-column illuminated floor buttons for 10–11 stops + 2-column bilingual directory
  cb.block(chw - 0.1, 1.16, 0.56, 0.04, 0.92, 0.32, darkBase, steel)
  const split = Math.ceil(lift.levels.length / 2)
  for (let i = 0; i < lift.levels.length; i++) {
    const col = i >= split ? 1 : 0
    const row = col === 1 ? i - split : i
    cb.block(chw - 0.126, 0.8 + row * 0.115, 0.56 + (col === 0 ? -0.07 : 0.07), 0.014, 0.056, 0.082, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.18,
    0.76,
    0.76,
    -pi / 2,
    directoryMat('HANSHIN UMEDA', dirSubtitle, '#bb9b65', directoryRows),
  )
  cb.finish()

  const innerGeo = new T.BoxGeometry(1.02, 2.34, 0.036)
  onResetArt(() => innerGeo.dispose())
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, hsDoorMat)
    m.position.set(s * 0.512, 1.2, chd - 0.05)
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
      g.visible = hanshinFloorVis(dist, p.y, y)
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(lift.x, 42.0, lift.z)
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
    const q = 0.512 + Math.max(0, Math.min(1, open)) * 0.9
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

// 4. Hanshin East Transparent Glass Observation Elevator (東エレベーター C/D, B1–9F, 11F, 12F):
// Sleek dark-charcoal anodized frame with transparent glass shaft enclosure on B1–11F
// and a signature dark-glass rooftop elevator pavilion with warm canopy lighting on 12F.
function buildHanshinEastGlassBank(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const stoneMat = pbr.travertine
  const glassMat = archGlass()
  const led = floorDisplay('1F', '#161b21', '#bda584')
  const { width: w, depth: d } = hanshinEastLift.shaft // 3.00 x 3.00
  const hw = w / 2 // 1.50
  const hd = d / 2 // 1.50
  const doorHalf = 0.84
  const leafGeos = new Map<number, T.BoxGeometry>()
  const getLeafGeo = (doorH: number) => {
    let geo = leafGeos.get(doorH)
    if (!geo) {
      geo = new T.BoxGeometry(doorHalf - 0.008, doorH - 0.03, 0.044)
      leafGeos.set(doorH, geo)
      onResetArt(() => geo!.dispose())
    }
    return geo
  }

  // Opaque brushed dark-charcoal interlayer shaft collars sealing all 11 floor slab/plenum
  // transitions (B1->1F, 1F->2F, 2F->3F, 3F->4F, 4F->5F, 5F->6F, 6F->7F, 7F->8F, 8F->9F,
  // 9F->11F mechanical zone, and 11F->12F roof deck) cleanly behind the glass observation shaft.
  const collarG = new T.Group()
  collarG.name = 'Hanshin East Glass Lift Interlayer Collars'
  collarG.position.set(hanshinEastLift.x, 0, hanshinEastLift.z)
  scene.add(collarG)
  const collarB = new Batch(collarG)
  for (let idx = 0; idx < hanshinEastLift.levels.length - 1; idx++) {
    const floorY = hanshinEastLift.levels[idx]
    const nextY = hanshinEastLift.levels[idx + 1]
    const yLo = floorY + hanshinLiftShaftHeight(floorY) - 0.02
    const yHi = nextY + 0.02
    addShaftCollar(collarB, {
      cx: 0,
      cz: 0,
      width: w,
      depth: d,
      yaw: hanshinEastLiftYaw,
      yLo,
      yHi,
      wallColor: 0x262b33,
      accentColor: eastChampagne,
      wallMaterial: pbr.darkCharcoalFrame,
      thickness: 0.08,
      outset: 0.026,
    })
  }
  collarB.finish(120)

  const portals = hanshinEastLift.levels.map((y, idx) => {
    const code = liftFloor(hanshinEastLift.numbers[idx])
    const isRoof = y === 51
    const g = new T.Group()
    g.name = `Hanshin East Glass lift ${code}`
    g.position.set(hanshinEastLift.x, y, hanshinEastLift.z)
    g.rotation.y = hanshinEastLiftYaw // local +Z faces west (-X world)
    scene.add(g)

    const b = new Batch(g)
    const h = hanshinLiftShaftHeight(y)
    const doorH = hanshinPortalDoorHeight(h)
    const post = 0.16
    const pierW = hw - doorHalf - 0.004
    const frameDepth = 0.24
    const glassTint = isRoof ? 0x5c6b74 : ARCH_GLASS_COLOR

    // Front portal dark-charcoal anodized aluminum surround split cleanly around doorway
    for (const s of sides) {
      b.block(
        s * (doorHalf + pierW / 2 + 0.004),
        h / 2,
        hd - frameDepth / 2,
        pierW,
        h - 0.02,
        frameDepth,
        0xffffff,
        pbr.darkCharcoalFrame,
      )
      // Champagne-bronze vertical doorway trim & corner pilaster highlight
      b.block(s * (doorHalf + 0.042), doorH / 2 + 0.005, hd + 0.024, 0.076, doorH - 0.01, 0.042, 0xffffff, pbr.brushedBronze)
      b.block(s * (hw - 0.04), h / 2, hd + 0.014, 0.052, h - 0.08, 0.022, eastMullion, steel)
    }
    const transomH = h - 0.01 - doorH
    b.block(
      0,
      doorH + transomH / 2 + 0.004,
      hd - frameDepth / 2,
      doorHalf * 2 - 0.008,
      transomH - 0.008,
      frameDepth,
      0xffffff,
      pbr.darkCharcoalFrame,
    )
    const lintelH = h < 3.0 ? 0.052 : 0.1
    b.block(0, doorH + lintelH / 2 + 0.004, hd + 0.024, doorHalf * 2 + 0.164, lintelH, 0.042, 0xffffff, pbr.brushedBronze)

    // Rear corner structural columns (strictly behind front portal)
    for (const s of sides) {
      b.block(s * (hw - post / 2), h / 2, -hd + post / 2, post, h - 0.02, post, 0xffffff, pbr.darkCharcoalFrame)
    }

    // Top & bottom horizontal perimeter beams around the transparent glass shaft
    const sideSpan = d - frameDepth - post - 0.02
    const sideMidZ = (hd - frameDepth + (-hd + post)) / 2
    const rearSpan = w - post * 2 - 0.02
    for (const s of sides) {
      b.block(s * (hw - 0.06), 0.08, sideMidZ, 0.11, 0.15, sideSpan, 0xffffff, pbr.darkCharcoalFrame)
      b.block(s * (hw - 0.06), h - 0.08, sideMidZ, 0.11, 0.15, sideSpan, 0xffffff, pbr.darkCharcoalFrame)
      // Mid-height dark mullion transom & vertical glass mullion
      b.block(s * (hw - 0.05), h * 0.5, sideMidZ, 0.06, 0.06, sideSpan - 0.04, eastMullion, steel)
      b.block(s * (hw - 0.05), h / 2, sideMidZ, 0.06, h - 0.32, 0.06, eastMullion, steel)
      // Transparent observation glass side pane (strictly FrontSide, between top & bottom beams)
      b.block(s * (hw - 0.05), h / 2, sideMidZ, 0.024, h - 0.32, sideSpan - 0.04, glassTint, glassMat)
    }
    // Rear (-Z, facing east toward Midosuji) transparent glass curtain + internal hoistway rails
    b.block(0, 0.08, -hd + 0.06, rearSpan, 0.15, 0.11, 0xffffff, pbr.darkCharcoalFrame)
    b.block(0, h - 0.08, -hd + 0.06, rearSpan, 0.15, 0.11, 0xffffff, pbr.darkCharcoalFrame)
    b.block(0, h * 0.5, -hd + 0.05, rearSpan - 0.04, 0.06, 0.06, eastMullion, steel)
    for (const u of [-rearSpan * 0.28, rearSpan * 0.28]) {
      b.block(u, h / 2, -hd + 0.05, 0.06, h - 0.32, 0.06, eastMullion, steel)
    }
    b.block(0, h / 2, -hd + 0.05, rearSpan - 0.04, h - 0.32, 0.024, glassTint, glassMat)
    // Internal twin hoistway guide rails visible through glass
    for (const s of sides) {
      b.block(s * (hw - 0.24), h / 2, -0.1, 0.055, h - 0.24, 0.08, 0x6c737c, steel)
    }

    if (isRoof) {
      // 12F open-air Rooftop Plaza dark-glass elevator pavilion roof canopy & warm twilight soffit LED
      b.block(0, h - 0.08, 0.1, w + 0.18, 0.16, d + 0.44, 0x1b2026, steel)
      b.block(0, h + 0.02, 0.1, w + 0.24, 0.045, d + 0.5, eastChampagne, steel)
      // Warm overhanging canopy downlight strip glowing onto 12F wood deck
      b.block(0, h - 0.175, hd + 0.18, w - 0.24, 0.024, 0.08, warm, glow)
      // Warm architectural step plinth halo along sides
      for (const s of sides) {
        b.block(s * (hw + 0.014), 0.17, sideMidZ, 0.018, 0.028, sideSpan - 0.2, 0xffd280, glow)
      }
    }

    // Call button column on right pier (+X)
    const btnX = doorHalf + 0.36
    b.block(btnX, 1.18, hd + 0.022, 0.16, 0.48, 0.038, 0x181c21, steel)
    for (const off of [-0.078, 0.078]) {
      b.block(btnX, 1.18 + off, hd + 0.05, 0.064, 0.064, 0.014, warm, glow)
    }

    // Adaptive live LED & hanshinDept fascia strictly below portal height h
    const headerJp = isRoof
      ? '屋上広場 東エレベーター C・D'
      : y === 45
        ? '11F 連絡ロビー 東エレベーター'
        : '阪神梅田本店 東エレベーター（展望）'
    const headerEn = isRoof
      ? '12F Rooftop Lift · B1–12F'
      : y === 45
        ? 'East Glass Lift · 12F Roof / B1–9F'
        : 'East Glass Lift · B1–12F Roof'

    if (h < 3.0) {
      // 3F/4F (h=2.64 m): LED cleanly on right pier above buttons, slim fascia centered in transom
      b.block(btnX, 1.88, hd + 0.022, 0.48, 0.21, 0.032, 0x181c21, steel)
      b.wall(btnX, 1.88, hd + 0.044, 0.42, 0.16, 0, led.material)

      const headerY = 2.38
      const headerH = 0.35
      b.block(0, headerY, hd + 0.024, 2.56, headerH + 0.05, 0.042, 0x181c21, steel)
      b.wall(
        0,
        headerY,
        hd + 0.052,
        2.46,
        headerH,
        0,
        umedaFaceMaterial(
          {
            jp: headerJp,
            en: headerEn,
            floor: code,
            icons: ['elevator'],
            align: 'center',
          },
          2.46,
          headerH,
          'hanshinDept',
          `Hanshin East Lift ${code}`,
        ),
      )
    } else {
      const ledY = doorH + lintelH + 0.13
      b.block(0, ledY, hd + 0.022, 0.52, 0.21, 0.03, 0x181c21, steel)
      b.wall(0, ledY, hd + 0.044, 0.45, 0.16, 0, led.material)

      const headerH = h < 3.4 ? 0.36 : h < 3.85 ? 0.46 : 0.52
      const headerY = Math.min(h - headerH / 2 - (isRoof ? 0.26 : 0.14), ledY + 0.13 + headerH / 2 + 0.13)
      b.block(0, headerY, hd + 0.026, 2.74, headerH + 0.07, 0.048, 0x181c21, steel)
      b.wall(
        0,
        headerY,
        hd + 0.058,
        2.62,
        headerH,
        0,
        umedaFaceMaterial(
          {
            jp: headerJp,
            en: headerEn,
            floor: code,
            icons: ['elevator'],
            align: 'center',
          },
          2.62,
          headerH,
          'hanshinDept',
          `Hanshin East Lift ${code}`,
        ),
      )
    }

    b.finish(isRoof ? 185 : 96)

    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(getLeafGeo(doorH), hsEastDoorMat)
      leaf.position.set(s * (doorHalf / 2), doorH / 2, hd - 0.16)
      g.add(leaf)
      return leaf
    })
    return {
      g,
      y,
      isRoof,
      slide(open: number) {
        const q = doorHalf / 2 + Math.max(0, Math.min(1, open)) * 0.78
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  // Panoramic observation cabin
  const cabinG = new T.Group()
  cabinG.name = 'Hanshin East Glass lift cabin'
  cabinG.position.set(hanshinEastLift.x, 42.0, hanshinEastLift.z)
  cabinG.rotation.y = hanshinEastLiftYaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.4
  const cd = 2.24
  const ch = 2.52
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x2a2e33, stoneMat)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, eastCharcoal, steel)
  for (const s of sides) {
    cb.block(s * 0.62, ch - 0.09, 0, 0.12, 0.024, cd - 0.36, 0xfff0d2, glow)
  }
  // Panoramic glass rear wall (-Z) framed in dark charcoal steel + bronze handrail
  cb.block(0, 0.24, -chd + 0.04, cw - 0.12, 0.34, 0.06, 0xffffff, pbr.darkCharcoalFrame)
  cb.block(0, ch - 0.14, -chd + 0.04, cw - 0.12, 0.14, 0.06, 0xffffff, pbr.darkCharcoalFrame)
  cb.block(0, 1.38, -chd + 0.04, cw - 0.16, 1.9, 0.026, ARCH_GLASS_COLOR, glassMat)
  cb.block(0, 0.92, -chd + 0.12, cw - 0.3, 0.042, 0.042, 0xffffff, pbr.brushedBronze)

  // Side walls with warm charcoal panels & bronze handrails
  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.12, 0x3b3d42, stoneMat)
    cb.block(s * (chw - 0.12), 0.92, 0, 0.04, 0.04, cd - 0.32, eastChampagne, steel)
    cb.block(s * (chw - 0.11), ch / 2, chd - 0.05, 0.22, ch - 0.08, 0.08, eastChampagne, steel)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.42, 0.18, 0.08, eastCharcoal, steel)
  cb.wall(0, ch - 0.13, chd - 0.1, 0.46, 0.15, pi, led.material)

  // 12-stop dual-column COP + 2-column bilingual directory
  cb.block(chw - 0.1, 1.16, 0.5, 0.04, 0.96, 0.32, 0x181c21, steel)
  const split = Math.ceil(hanshinEastLift.levels.length / 2)
  for (let i = 0; i < hanshinEastLift.levels.length; i++) {
    const col = i >= split ? 1 : 0
    const row = col === 1 ? i - split : i
    cb.block(chw - 0.126, 0.78 + row * 0.108, 0.5 + (col === 0 ? -0.07 : 0.07), 0.014, 0.052, 0.08, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.2,
    0.76,
    0.76,
    -pi / 2,
    directoryMat('HANSHIN UMEDA · EAST', '東エレベーター C・D（展望）', '#bda584', [
      ['12F', 'Rooftop Plaza · Shrine'],
      ['11F', 'Umeda South Hall Lobby'],
      ['10F', 'Non-stop · 通過'],
      ['9F', 'Hanshin Daishokudo'],
      ['8F', 'Event Hall · Art Gallery'],
      ['7F', 'MUJI · Living'],
      ['6F', 'Umeda Loft · Sesame St.'],
      ['5F', 'Fashion · Golf · Morozov'],
      ['4F', 'Ladies · Cafe Fruits'],
      ['3F', 'Shoes · Wellness Beauty'],
      ['2F', 'Cosmetics · East Deck'],
      ['1F', 'Midosuji · Shokusai'],
      ['B1', 'Food Hall East'],
    ]),
  )
  cb.finish()

  const innerGeo = new T.BoxGeometry(0.82, 2.3, 0.036)
  onResetArt(() => innerGeo.dispose())
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, hsEastDoorMat)
    m.position.set(s * 0.412, 1.18, chd - 0.05)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - hanshinEastLift.x, p.z - hanshinEastLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    collarG.visible = dist < 120 && p.y >= -8 && p.y <= 55
    for (const { g, y, isRoof, slide } of portals) {
      g.visible = isRoof
        ? dist < 190 && (Math.abs(p.y - y) < 12 || p.y >= 26)
        : hanshinFloorVis(dist, p.y, y)
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(hanshinEastLift.x, 42.0, hanshinEastLift.z)
      if (dist < 42) {
        const nearest = hanshinEastLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(hanshinEastLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(hanshinEastLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(hanshinEastLift.x, ride.y, hanshinEastLift.z)
    const q = 0.412 + Math.max(0, Math.min(1, open)) * 0.74
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

export function deptStoreLiftArt(scene: T.Scene) {
  const hk = buildHankyuDeptBank(scene)
  const hsCentral = buildHanshinStoneBank(scene, {
    lift: hanshinDeptLift,
    yaw: hanshinDeptLiftYaw,
    bankTag: 'Central',
    jpHeader: '阪神梅田本店 中央エレベーター',
    enHeader: 'Hanshin Central · B2–9F',
    dirSubtitle: '中央エレベーター（B2–9F）',
    directoryRows: [
      ['9F', 'Hanshin Daishokudo'],
      ['8F', 'Event Hall · Art Gallery'],
      ['7F', 'Living · MUJI'],
      ['6F', 'Umeda Loft · Sesame St.'],
      ['5F', 'Fashion · Golf · Morozov'],
      ['4F', 'Ladies · Cafe Fruits'],
      ['3F', 'Shoes · Wellness Beauty'],
      ['2F', 'Accessories · Deck'],
      ['1F', 'Shokusai Terrace'],
      ['B1', 'Food Hall · Snack Park'],
      ['B2', 'Hanshin Bar Yokocho'],
    ],
  })
  const hsWest = buildHanshinStoneBank(scene, {
    lift: hanshinWestLift,
    yaw: hanshinWestLiftYaw,
    bankTag: 'West',
    jpHeader: '阪神梅田本店 西エレベーター',
    enHeader: 'Hanshin West · B1–9F',
    dirSubtitle: '西エレベーター（B1–9F）',
    directoryRows: [
      ['9F', 'Daishokudo Restaurants'],
      ['8F', 'Formal · Event Hall'],
      ['7F', 'Afternoon Tea · Living'],
      ['6F', 'Kids · THE NORTH FACE'],
      ['5F', 'Designer Fashion'],
      ['4F', 'Ladies Fashion'],
      ['3F', 'Wellness Beauty'],
      ['2F', 'Lifestyle · Optical'],
      ['1F', 'Shokusai Terrace West'],
      ['B1', 'Food Hall West'],
    ],
  })
  const hsEast = buildHanshinEastGlassBank(scene)
  return (time: number, p: Pos, ride?: LiftRide) => {
    hk(time, p, ride?.lift === hankyuDeptLift ? ride : undefined)
    hsCentral(time, p, ride?.lift === hanshinDeptLift ? ride : undefined)
    hsWest(time, p, ride?.lift === hanshinWestLift ? ride : undefined)
    hsEast(time, p, ride?.lift === hanshinEastLift ? ride : undefined)
  }
}
