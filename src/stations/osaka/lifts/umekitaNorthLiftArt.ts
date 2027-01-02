import * as T from 'three'
import { Batch, canvas, glow, label, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import { archGlass, ARCH_GLASS_COLOR } from '../station/portalKit.ts'
import {
  greenPlaceLift,
  greenPlaceLiftYaw,
  jamBaseLift,
  jamBaseLiftYaw,
} from './umekitaNorthLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const travertineTint = 0xf2ece0
const warmStoneTint = 0xe4dac8
const bronze = 0x7d654e
const bronzePbrTint = 0xe2ccb2
const cedarPbrTint = 0xdec09e
const darkBase = 0x2e2b28
const steelBar = 0x4b5152
const champagne = 0xb8aa96

const doorMetal = new T.MeshStandardMaterial({
  color: champagne,
  roughness: 0.34,
  metalness: 0.72,
  emissive: 0x2c261f,
  emissiveIntensity: 0.22,
  side: T.FrontSide,
})
const gpDoorMetal = new T.MeshStandardMaterial({
  color: 0x8d9798,
  roughness: 0.32,
  metalness: 0.78,
  emissive: 0x23292a,
  emissiveIntensity: 0.22,
  side: T.FrontSide,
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
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { draw, material }
}

function directoryMat(title: string, subtitle: string, rows: readonly [string, string][]) {
  const map = canvas(384, 384, (c) => {
    c.fillStyle = '#1b211c'
    c.fillRect(0, 0, 384, 384)
    c.fillStyle = '#9ec477'
    c.fillRect(0, 0, 384, 8)
    label(c, title, 192, 44, 23, '#e5ebd8', 700, 'center')
    label(c, subtitle, 192, 78, 22, '#fff8ec', 600, 'center')
    const step = Math.floor(240 / rows.length)
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 138 + i * step
      c.fillStyle = '#3c4a40'
      c.fillRect(24, y - 22, 336, 2)
      label(c, fl, 38, y + 14, 36, '#ffd482', 760, 'left')
      label(c, desc, 114, y + 14, 20, '#f3efe6', 540, 'left', 248)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// 1. Umekita Green Place panoramic 3-storey glass elevator inside cores[0]
function buildGreenPlaceBank(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const jr = jrPbr()
  const glazing = archGlass()
  const led = floorDisplay('1F')
  const { width: w, depth: d } = greenPlaceLift.shaft // 3.38 x 3.38
  const hw = w / 2 // 1.69
  const hd = d / 2 // 1.69
  const doorHalf = 0.96
  const doorH = 2.48

  // Full-height glass shaft frame & 4 corner steel pipes matching greenPlace.ts cores[1]
  const tower = new T.Group()
  tower.name = 'Umekita Green Place elevator tower'
  tower.position.set(greenPlaceLift.x, 0, greenPlaceLift.z)
  tower.rotation.y = greenPlaceLiftYaw
  scene.add(tower)

  const tb = new Batch(tower)
  for (const s of sides) {
    for (const f of sides) {
      tb.pipe(
        s * (hw - 0.04),
        0,
        f * (hd - 0.04),
        s * (hw - 0.04),
        18.42,
        f * (hd - 0.04),
        0.152,
        steelBar,
        jr.paintedSteel,
        true,
      )
    }
  }
  // Panoramic glass side & rear panels (split cleanly clear of the corner pipes & front piers)
  const glassH = 18.24
  for (const s of sides) {
    tb.block(s * (hw - 0.04), 0.14 + glassH / 2, -0.04, 0.05, glassH, d - 0.34, ARCH_GLASS_COLOR, glazing)
  }
  tb.block(0, 0.14 + glassH / 2, -hd + 0.04, w - 0.34, glassH, 0.05, ARCH_GLASS_COLOR, glazing)
  tb.block(0, 18.405, 0, w - 0.16, 0.044, d - 0.16, steelBar, jr.paintedSteel)
  // Slab-to-ceiling interlayer collars wrapping cleanly outside the corner pipes (0.042 > 0.036)
  for (const [yLo, yHi] of [
    [5.4, 5.995],
    [11.4, 11.995],
    [17.84, 18.42],
  ] as const) {
    addShaftCollar(tb, {
      cx: 0,
      cz: 0,
      width: w,
      depth: d,
      yLo,
      yHi,
      outset: 0.042,
      wallColor: 0x3e444a,
      accentColor: 0xbac2c2,
      wallMaterial: jr.paintedSteel,
    })
  }
  tb.finish(120)

  const portals = greenPlaceLift.levels.map((y, idx) => {
    const g = new T.Group()
    g.name = `Umekita Green Place lift ${liftFloor(greenPlaceLift.numbers[idx])}`
    g.position.set(greenPlaceLift.x, y, greenPlaceLift.z)
    g.rotation.y = greenPlaceLiftYaw
    scene.add(g)

    const b = new Batch(g)
    // Align front piers cleanly under B1 soffit (-1.70), 1F/2F collars (5.40 / 11.40), and 3F collar (17.84)
    const h = y < 0 ? 4.3 : y === 12 ? 5.84 : 5.42
    const pierW = hw - doorHalf // 0.73
    // Front structural steel piers & transom cleanly framing the sliding doorway
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.12, pierW - 0.04, h - 0.08, 0.2, 0x5c6466, jr.paintedSteel)
      b.block(s * (doorHalf + 0.06), doorH / 2 + 0.01, hd - 0.01, 0.12, doorH - 0.02, 0.08, steelBar, jr.paintedSteel)
    }
    b.block(0, doorH + (h - 0.04 - doorH) / 2, hd - 0.12, doorHalf * 2, h - 0.04 - doorH, 0.2, 0x5c6466, jr.paintedSteel)
    b.block(0, doorH + 0.12, hd - 0.01, doorHalf * 2 + 0.24, 0.24, 0.08, steelBar, jr.paintedSteel)

    if (y < 0) {
      // Enclosed stone-and-steel shaft walls on B1 inside the Umekita public concourse
      for (const s of sides) {
        b.block(s * (hw - 0.12), h / 2, -0.12, 0.24, h - 0.06, d - 0.3, travertineTint, pbr.travertine)
      }
      b.block(0, h / 2, -hd + 0.12, w - 0.06, h - 0.06, 0.24, travertineTint, pbr.travertine)
      b.block(0, h - 0.16, 0, w + 0.08, 0.28, d + 0.08, darkBase, jr.paintedSteel)
    } else {
      // Matching mid-height horizontal perimeter band on the 3 non-door sides (slab collars sit on tower)
      const bandY = 4.1
      for (const s of sides) b.block(s * (hw + 0.01), bandY, -0.06, 0.09, 0.13, d - 0.24, steelBar, jr.paintedSteel)
      b.block(0, bandY, -hd - 0.01, w - 0.18, 0.13, 0.09, steelBar, jr.paintedSteel)
    }
    // Warm transom light bar + live floor LED + call button + Grand Green signage
    b.block(0, doorH + 0.34, hd + 0.02, 1.76, 0.09, 0.1, warm, glow)
    b.block(0, doorH + 0.56, hd + 0.015, 0.48, 0.2, 0.028, darkBase, jr.paintedSteel)
    b.wall(0, doorH + 0.56, hd + 0.036, 0.42, 0.16, 0, led.material)

    b.block(doorHalf + 0.28, 1.16, hd + 0.015, 0.16, 0.42, 0.045, darkBase, jr.paintedSteel)
    for (const off of [-0.078, 0.078]) {
      b.block(doorHalf + 0.28, 1.16 + off, hd + 0.044, 0.064, 0.064, 0.016, warm, glow)
    }

    const headerY = y < 0 ? 3.52 : 3.66
    b.block(0, headerY, hd + 0.02, 2.48, 0.56, 0.06, darkBase, jr.paintedSteel)
    b.wall(
      0,
      headerY,
      hd + 0.056,
      2.38,
      0.48,
      0,
      umedaFaceMaterial(
        {
          jp: 'エレベーター · 緑葉の広場',
          en: 'Elevators · B1–3F',
          floor: liftFloor(greenPlaceLift.numbers[idx]),
          icons: ['elevator'],
        },
        2.38,
        0.48,
        'grandGreen',
        `Green Place Lift ${liftFloor(greenPlaceLift.numbers[idx])}`,
      ),
    )

    // Matching static back header on the opposite atrium face so the glass tower stays symmetrical
    b.wall(
      0,
      3.35,
      -hd - 0.05,
      2.18,
      0.46,
      pi,
      umedaFaceMaterial(
        { jp: 'エレベーター', en: 'Elevator', floor: liftFloor(greenPlaceLift.numbers[idx]), icons: ['elevator'] },
        2.18,
        0.46,
        'grandGreen',
        `Green Place Lift Back ${liftFloor(greenPlaceLift.numbers[idx])}`,
      ),
    )

    b.finish(100)

    const leafGeo = new T.BoxGeometry(0.96, doorH - 0.04, 0.046)
    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(leafGeo, gpDoorMetal)
      leaf.position.set(s * 0.482, doorH / 2, hd - 0.18)
      g.add(leaf)
      return leaf
    })
    return {
      g,
      y,
      slide(open: number) {
        const q = 0.482 + Math.max(0, Math.min(1, open)) * 0.84
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  // Panoramic cabin parked cleanly at y = 22.5 above Aoba roof when idle
  const cabinG = new T.Group()
  cabinG.name = 'Umekita Green Place lift cabin'
  cabinG.position.set(greenPlaceLift.x, 22.5, greenPlaceLift.z)
  cabinG.rotation.y = greenPlaceLiftYaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.48
  const cd = 2.48
  const ch = 2.62
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x70787a, jr.flamedGranite)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, darkBase, jr.paintedSteel)
  for (const s of sides) {
    cb.block(s * 0.64, ch - 0.09, 0, 0.14, 0.024, cd - 0.42, 0xffefd0, glow)
  }
  // Panoramic glass rear panel + warm timber/steel side rails
  cb.block(0, 0.44, -chd + 0.04, cw, 0.8, 0.08, steelBar, jr.paintedSteel)
  cb.block(0, 1.66, -chd + 0.04, cw - 0.24, 1.56, 0.04, ARCH_GLASS_COLOR, glazing)
  cb.block(0, 0.92, -chd + 0.15, cw - 0.34, 0.045, 0.045, bronzePbrTint, pbr.brushedBronze)
  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.14, cedarPbrTint, pbr.warmOak)
    cb.block(s * (chw - 0.13), 0.92, 0, 0.042, 0.042, cd - 0.34, bronzePbrTint, pbr.brushedBronze)
  }
  for (const s of sides) {
    cb.block(s * (chw - 0.1), ch / 2, chd - 0.05, 0.2, ch - 0.08, 0.09, steelBar, jr.paintedSteel)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.38, 0.18, 0.09, darkBase, jr.paintedSteel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.46, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.18, 0.52, 0.04, 0.84, 0.22, darkBase, jr.paintedSteel)
  for (let i = 0; i < 4; i++) {
    cb.block(chw - 0.124, 0.94 + i * 0.13, 0.52, 0.014, 0.066, 0.066, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.12,
    0.58,
    0.58,
    -pi / 2,
    directoryMat('UMEKITA GREEN PLACE', 'うめきたグリーンプレイス', [
      ['3F', 'Midoribe Hill Terrace'],
      ['2F', 'Aoba Plaza · Food Court'],
      ['1F', 'Umekita Gate · Park'],
      ['B1', 'Umekita Underground Hall'],
    ]),
  )
  cb.finish()

  const innerGeo = new T.BoxGeometry(0.94, 2.38, 0.036)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, gpDoorMetal)
    m.position.set(s * 0.472, 1.22, chd - 0.05)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - greenPlaceLift.x, p.z - greenPlaceLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    tower.visible = dist < 140 || !!ride
    for (const { g, y, slide } of portals) {
      g.visible = (dist < 115 && Math.abs(p.y - y) < 10) || !!ride
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(greenPlaceLift.x, 22.5, greenPlaceLift.z)
      if (dist < 42) {
        const nearest = greenPlaceLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(greenPlaceLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(greenPlaceLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(greenPlaceLift.x, ride.y, greenPlaceLift.z)
    const q = 0.472 + Math.max(0, Math.min(1, open)) * 0.82
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

// 2. Grand Green Osaka North / JAM BASE standalone 1F-3F elevator (EV2)
function buildJamBaseBank(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const jr = jrPbr()
  const led = floorDisplay('1F')
  const { width: w, depth: d } = jamBaseLift.shaft // 2.66 x 2.66
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.86
  const doorH = 2.4
  const jamIdleParkY = 24.0

  const portals = jamBaseLift.levels.map((y, idx) => {
    const g = new T.Group()
    g.name = `Grand Green North JAM BASE lift ${liftFloor(jamBaseLift.numbers[idx])}`
    g.position.set(jamBaseLift.x, y, jamBaseLift.z)
    g.rotation.y = jamBaseLiftYaw
    scene.add(g)

    const b = new Batch(g)
    // Align portal cleanly to JAM BASE 1F/2F (5.45 / 11.45) and 3F (17.52) finished ceilings
    const h = y === 12 ? 5.53 : 5.46
    const pierW = hw - doorHalf
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, travertineTint, pbr.travertine)
      b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, bronzePbrTint, pbr.brushedBronze)
    }
    b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.14, doorHalf * 2, h - 0.02 - doorH, 0.28, travertineTint, pbr.travertine)
    b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, bronzePbrTint, pbr.brushedBronze)

    const sideD = d - 0.58
    for (const s of sides) {
      b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, travertineTint, pbr.travertine)
      for (const v of [-0.68, 0, 0.68]) {
        b.block(s * (hw + 0.024), h / 2, v - 0.14, 0.048, h - 0.36, 0.08, cedarPbrTint, pbr.warmOak)
      }
    }
    b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, travertineTint, pbr.travertine)
    b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, darkBase, jr.paintedSteel)

    b.block(0, 0.11, -0.14, w + 0.08, 0.22, d - 0.44, darkBase, jr.paintedSteel)
    b.block(0, h - 0.14, 0, w + 0.1, 0.24, d + 0.1, bronzePbrTint, pbr.brushedBronze)
    b.block(0, h - 0.3, 0, w + 0.06, 0.045, d + 0.06, warm, glow)

    // Interlayer slab collar sealing 1F->2F and 2F->3F ceiling plenums
    if (y < 12) {
      addShaftCollar(b, {
        cx: 0,
        cz: 0,
        width: w,
        depth: d,
        yLo: h - 0.018,
        yHi: 5.99,
        wallColor: 0x3b3834,
        accentColor: champagne,
        wallMaterial: jr.paintedSteel,
      })
    }

    b.block(0, doorH + 0.27, hd + 0.02, 0.48, 0.2, 0.028, darkBase, jr.paintedSteel)
    b.wall(0, doorH + 0.27, hd + 0.04, 0.42, 0.16, 0, led.material)

    b.block(doorHalf + 0.24, 1.16, hd + 0.015, 0.16, 0.42, 0.045, darkBase, jr.paintedSteel)
    for (const off of [-0.078, 0.078]) {
      b.block(doorHalf + 0.24, 1.16 + off, hd + 0.044, 0.064, 0.064, 0.016, warm, glow)
    }

    b.block(0, 3.68, hd + 0.02, 2.52, 0.64, 0.06, darkBase, jr.paintedSteel)
    b.wall(
      0,
      3.68,
      hd + 0.056,
      2.42,
      0.56,
      0,
      umedaFaceMaterial(
        {
          jp: 'エレベーター · 北館',
          en: 'Elevators · JAM BASE 1F–3F',
          floor: liftFloor(jamBaseLift.numbers[idx]),
          icons: ['elevator'],
        },
        2.42,
        0.56,
        'grandGreen',
        `JAM BASE Lift ${liftFloor(jamBaseLift.numbers[idx])}`,
      ),
    )

    b.finish(96)

    const leafGeo = new T.BoxGeometry(0.86, doorH - 0.04, 0.046)
    const edgeMat = new T.MeshStandardMaterial({ color: bronze, roughness: 0.35, metalness: 0.7, side: T.FrontSide })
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

  const cabinG = new T.Group()
  cabinG.name = 'Grand Green North JAM BASE lift cabin'
  cabinG.position.set(jamBaseLift.x, jamIdleParkY, jamBaseLift.z)
  cabinG.rotation.y = jamBaseLiftYaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.12
  const cd = 2.12
  const ch = 2.58
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x787066, jr.flamedGranite)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, darkBase, jr.paintedSteel)
  for (const s of sides) {
    cb.block(s * 0.56, ch - 0.09, 0, 0.14, 0.024, cd - 0.38, 0xffefd0, glow)
  }
  cb.block(0, ch / 2, -chd + 0.04, cw, ch - 0.08, 0.08, warmStoneTint, pbr.travertine)
  cb.block(0, 1.44, -chd + 0.095, cw - 0.34, 1.24, 0.018, 0xc8d2d8, pbr.brushedAluminum)
  cb.block(0, 0.9, -chd + 0.15, cw - 0.28, 0.045, 0.045, bronzePbrTint, pbr.brushedBronze)

  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.12, cedarPbrTint, pbr.warmOak)
    cb.block(s * (chw - 0.09), 0.38, 0, 0.028, 0.68, cd - 0.22, warmStoneTint, pbr.travertine)
    cb.block(s * (chw - 0.13), 0.9, 0, 0.042, 0.042, cd - 0.3, bronzePbrTint, pbr.brushedBronze)
  }
  for (const s of sides) {
    cb.block(s * (chw - 0.09), ch / 2, chd - 0.05, 0.18, ch - 0.08, 0.09, bronzePbrTint, pbr.brushedBronze)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.34, 0.18, 0.09, darkBase, jr.paintedSteel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.44, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.18, 0.44, 0.04, 0.78, 0.22, darkBase, jr.paintedSteel)
  for (let i = 0; i < 3; i++) {
    cb.block(chw - 0.124, 0.98 + i * 0.14, 0.44, 0.014, 0.072, 0.072, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.1,
    0.56,
    0.58,
    -pi / 2,
    directoryMat('GRAND GREEN OSAKA', '北館 JAM BASE', [
      ['3F', 'Blooming Kitchen · Camp'],
      ['2F', 'Yurindo · Grand Front Link'],
      ['1F', 're:Dine · Umekita Park'],
    ]),
  )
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
    const dist = Math.hypot(p.x - jamBaseLift.x, p.z - jamBaseLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    for (const { g, y, slide } of portals) {
      g.visible = (dist < 115 && Math.abs(p.y - y) < 8.5) || !!ride
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(jamBaseLift.x, jamIdleParkY, jamBaseLift.z)
      if (dist < 42) {
        const nearest = jamBaseLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(jamBaseLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(jamBaseLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(jamBaseLift.x, ride.y, jamBaseLift.z)
    const q = 0.422 + Math.max(0, Math.min(1, open)) * 0.76
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

export function umekitaNorthLiftArt(scene: T.Scene) {
  const gp = buildGreenPlaceBank(scene)
  const jb = buildJamBaseBank(scene)
  return (time: number, p: Pos, ride?: LiftRide) => {
    gp(time, p, ride?.lift === greenPlaceLift ? ride : undefined)
    jb(time, p, ride?.lift === jamBaseLift ? ride : undefined)
  }
}
