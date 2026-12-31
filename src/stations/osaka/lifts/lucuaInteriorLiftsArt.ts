import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscFloorVisibility, oscRetailPbr } from '../districts/oscSharedArt.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import {
  lucuaInteriorLifts,
  lucuaLiftShaftHeight,
  type LucuaInteriorLift,
} from './lucuaInteriorLiftsLayout.ts'

// ============================================================================
// 3D Architecture, Animated Doors, Live Idle Floor LEDs & Cabins for the
// 3 North Gate Interior Wing Lift Banks (LUCUA 1100 Umekita, LUCUA 1100
// Atrium, and LUCUA East Atrium).
//
// Uses shared oscRetailPbr() materials (FrontSide only), strict per-floor
// oscFloorVisibility() culling (visibleNear -> textureStream.ts), and clean
// onResetArt() canvas/material disposal for leak-free 5x enter/exit.
// ============================================================================

const pi = Math.PI
const sides = [-1, 1] as const
const darkFrame = 0x24262c
const warmBronze = 0x7b654e
const darkFloor = 0x3a3632
const doorTint = 0xbec0ba

function floorIndicator(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#191716'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#9c805a'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffcb74'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 64, '#fff2d2', 720, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return { draw, material }
}

function cabinDirectory(lift: LucuaInteriorLift) {
  const is1100 = lift.wing === 'lucua1100'
  const map = canvas(384, 512, (c) => {
    c.fillStyle = '#1b1a19'
    c.fillRect(0, 0, 384, 512)
    c.fillStyle = is1100 ? '#d29f64' : '#d67896'
    c.fillRect(0, 0, 384, 8)
    label(c, is1100 ? 'LUCUA 1100' : 'LUCUA OSAKA', 192, 40, 28, '#f0ddc2', 740, 'center')
    label(
      c,
      lift.id === 'lucua1100Umekita' ? 'うめきた側 エレベーター' : 'アトリウム側 エレベーター',
      192,
      74,
      20,
      '#fff8ec',
      600,
      'center',
      340,
    )
    const rows = [...lift.levels]
      .map((y, i) => [liftFloor(lift.numbers[i]), lift.stops[i]['zh-CN']] as const)
      .reverse()
    const compactRows = rows.length > 6
    const step = Math.min(64, Math.floor((compactRows ? 396 : 372) / rows.length))
    const startY = compactRows ? 104 : 120
    for (const [i, [fl, desc]] of rows.entries()) {
      const ry = startY + i * step
      c.fillStyle = '#4e453b'
      c.fillRect(22, ry - 14, 340, 2)
      label(c, fl, 34, ry + 10, compactRows ? 22 : 30, '#ffda8c', 760, 'left')
      label(c, desc, compactRows ? 96 : 108, ry + 10, compactRows ? 14 : 17, '#f5efe6', 540, 'left', compactRows ? 268 : 252)
    }
  })
  const material = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return material
}

function buildPortal(
  scene: T.Scene,
  lift: LucuaInteriorLift,
  y: number,
  floorNum: number,
  ledMat: T.Material,
  doorMat: T.Material,
) {
  const pbr = oscRetailPbr()
  const { shaft } = lift
  const hw = shaft.width / 2
  const hd = shaft.depth / 2
  const h = lucuaLiftShaftHeight(y)
  const code = liftFloor(floorNum)
  const compact = y === 12 || y === 15
  const doorH = compact ? 2.14 : 2.24
  const doorHalf = 0.72 // 1.44 m wide clear double-sliding doorway

  const g = new T.Group()
  g.name = `LUCUA interior lift ${lift.id} ${code}`
  g.position.set(lift.x, y, lift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const stoneMat = lift.wing === 'lucua1100' ? pbr.champagneLimestone : pbr.travertine

  // Recessed rear & side walls (0.04 m inset from nominal bounds -> zero coplanar overlap
  // with adjacent 2F shop walls such as northWestCosmetics z=-97.02 or lucuaFacing z=-82.11)
  const backZ = -hd + 0.12
  const innerW = shaft.width - 0.12
  const innerD = shaft.depth - 0.16
  b.block(0, h / 2, backZ, innerW, h, 0.2, 0xffffff, stoneMat)
  for (const s of sides) {
    b.block(s * (hw - 0.14), h / 2, 0.04, 0.22, h, innerD - 0.04, 0xffffff, stoneMat)
    // Corner bronze pilasters, dark kick plinth & warm top cornice cove
    b.block(s * (hw - 0.05), h / 2, -hd + 0.08, 0.07, h, 0.07, 0xffffff, pbr.brushedBronze)
    b.block(s * (hw - 0.05), h / 2, hd - 0.04, 0.07, h, 0.07, 0xffffff, pbr.brushedBronze)
    b.block(s * (hw - 0.02), 0.1, 0.04, 0.04, 0.2, innerD - 0.14, darkFrame, pbr.darkCharcoalFrame)
    b.block(s * (hw - 0.02), h - 0.11, 0.04, 0.04, 0.18, innerD - 0.14, 0xffffff, pbr.brushedBronze)
    b.block(s * (hw - 0.015), h - 0.23, 0.04, 0.026, 0.032, innerD - 0.24, warm, glow)
  }
  // Top shaft cap & dark recessed inner shaft walls behind sliding doors
  b.block(0, h - 0.04, 0, innerW, 0.08, innerD, darkFrame, pbr.darkCharcoalFrame)
  b.block(0, h / 2, -hd + 0.235, innerW - 0.44, h - 0.1, 0.02, 0x1a1c20)

  // Front (+Z) champagne-limestone / travertine portal surround split cleanly around doorway
  const pierW = hw - doorHalf - 0.04
  for (const s of sides) {
    b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.12, pierW, h, 0.24, 0xffffff, stoneMat)
    b.block(s * (doorHalf + pierW / 2), 0.1, hd + 0.008, pierW - 0.04, 0.2, 0.03, darkFrame, pbr.darkCharcoalFrame)
    // Brushed bronze door jambs + warm vertical LED halo
    b.block(s * (doorHalf + 0.055), doorH / 2, hd - 0.015, 0.11, doorH, 0.11, 0xffffff, pbr.brushedBronze)
    b.block(s * (doorHalf + 0.12), doorH / 2 + 0.02, hd + 0.022, 0.02, doorH - 0.16, 0.02, 0xfff1d2, glow)
  }
  b.block(0, doorH + (h - doorH) / 2, hd - 0.12, doorHalf * 2, h - doorH, 0.24, 0xffffff, stoneMat)
  b.block(0, doorH + 0.06, hd - 0.01, doorHalf * 2 + 0.24, 0.12, 0.11, 0xffffff, pbr.brushedBronze)
  b.block(0, doorH - 0.01, hd + 0.024, doorHalf * 2 - 0.06, 0.024, 0.04, 0xfff1d2, glow)

  // Live LED floor indicator (right jamb on compact 3F/4F or centered above transom on taller floors)
  const ledY = compact ? 1.88 : doorH + 0.24
  const ledX = compact ? doorHalf + 0.36 : 0
  const ledW = compact ? 0.36 : 0.38
  const ledH = compact ? 0.18 : 0.19
  b.block(ledX, ledY, hd + 0.018, ledW + 0.06, ledH + 0.05, 0.04, darkFrame, pbr.darkCharcoalFrame)
  b.wall(ledX, ledY, hd + 0.046, ledW, ledH, 0, ledMat)

  // Bilingual OSC/LUCUA header plaque cleanly inside [doorH, h]
  const midTrim = y === 26 || y === 29.5
  const headerY = compact ? 2.48 : midTrim ? 2.89 : 2.94
  const headerW = compact ? 2.34 : 2.54
  const headerH = compact ? 0.34 : midTrim ? 0.38 : 0.44
  const headerMat = umedaFaceMaterial(
    {
      jp: lift.jpTitle,
      en: `${lift.enTitle} · ${lift.rangeLabel}`,
      floor: code,
      icons: ['elevator'],
    },
    headerW,
    headerH,
    'lucua',
    `${lift.id} header ${code}`,
  )
  b.block(0, headerY, hd + 0.018, headerW + 0.08, headerH + 0.06, 0.05, darkFrame, pbr.darkCharcoalFrame)
  b.wall(0, headerY, hd + 0.05, headerW, headerH, 0, headerMat)

  // Hall call button column on right jamb (+X)
  const btnX = doorHalf + 0.34
  b.block(btnX, 1.12, hd + 0.018, 0.13, 0.38, 0.045, darkFrame, pbr.darkCharcoalFrame)
  for (const dy of [-0.075, 0.075]) {
    b.block(btnX, 1.12 + dy, hd + 0.048, 0.062, 0.062, 0.016, 0xffe096, glow)
  }

  // Side wayfinding plaques on taller floors (1F, 2F, 5F–10F) for quick corridor legibility
  if (!compact) {
    const sideY = midTrim ? 2.89 : 2.94
    const sideH = midTrim ? 0.38 : 0.42
    const sideMat = umedaFaceMaterial(
      {
        jp: lift.id === 'lucua1100Umekita' ? 'うめきた側 エレベーター' : 'アトリウム側 エレベーター',
        en: `Elevators · ${lift.rangeLabel}`,
        floor: code,
        icons: ['elevator'],
      },
      2.3,
      sideH,
      'lucua',
      `${lift.id} side ${code}`,
    )
    b.wall(hw + 0.018, sideY, 0.04, 2.3, sideH, pi / 2, sideMat)
    b.wall(-hw - 0.018, sideY, 0.04, 2.3, sideH, -pi / 2, sideMat)
  }

  // Yellow tactile warning pad & ribbed guide strip on the landing apron
  const padZ = hd + shaft.approach
  b.block(0, 0.014, padZ, 1.48, 0.022, 0.4, 0xede730, jrPbr().tactilePbr)
  for (let i = -7; i <= 7; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.031, padZ + j * 0.074, 0.028, 0.014, 0.028, 0xffff51, jrPbr().tactilePbr)
    }
  }
  for (const u of [-0.11, -0.055, 0, 0.055, 0.11]) {
    b.block(u, 0.013, hd + shaft.approach / 2, 0.028, 0.018, shaft.approach - 0.38, 0xfffe42, jrPbr().tactilePbr)
  }
  b.finish(78)

  // Animated double-sliding landing door leaves
  const leafGeo = new T.BoxGeometry(doorHalf, doorH - 0.02, 0.042)
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMat)
    mesh.position.set(s * (doorHalf / 2 + 0.005), doorH / 2, hd - 0.056)
    mesh.userData.slideClosedX = s * (doorHalf / 2 + 0.005)
    mesh.userData.slideOpenX = s * (doorHalf * 1.45)
    g.add(mesh)
    return mesh
  })

  const vis = oscFloorVisibility({
    floorY: y,
    x0: lift.x - hw,
    x1: lift.x + hw,
    z0: lift.z - hd,
    z1: lift.z + hd,
    pad: 65,
    dy: y >= 33 ? 6.8 : 4.8,
  })
  const updateVis = vis.attach(g)

  return {
    g,
    y,
    updateVis,
    slide: (open: number) => {
      const q = doorHalf / 2 + 0.005 + doorHalf * 0.94 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function buildCabin(
  scene: T.Scene,
  lift: LucuaInteriorLift,
  ledMat: T.Material,
  doorMat: T.Material,
) {
  const pbr = oscRetailPbr()
  const g = new T.Group()
  g.name = `LUCUA interior lift cabin ${lift.id}`
  g.visible = false
  g.position.set(lift.x, lift.levels[0], lift.z)
  g.rotation.y = lift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  // Cabin fits strictly inside shaft inner cavity (|x| <= 1.14 < 1.15, z ∈ [-1.25, +1.21])
  // so no cabin panel or COP shares a plane with the shaft casing walls.
  const w = 2.18
  const d = 2.42
  const h = 2.34
  const hw = w / 2
  const hd = d / 2
  const wallMat = lift.wing === 'lucua1100' ? pbr.walnut : pbr.champagneLimestone

  // Stone floor, coffered luminous ceiling, warm side walls, rear mirror & brushed bronze rails
  b.block(0, -0.04, 0, w, 0.076, d, darkFloor, pbr.travertine)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, 0xffffff, pbr.brushedAluminum)
  b.block(0, h + 0.04, 0, w, 0.08, d, darkFrame, pbr.darkCharcoalFrame)
  for (const x of [-0.46, 0.46]) {
    for (const z of [-0.54, 0.54]) {
      b.block(x, h - 0.016, z, 0.76, 0.022, 0.82, 0xfff2d6, glow)
    }
  }
  for (const s of sides) {
    b.block(s * (hw + 0.025), h / 2, 0, 0.05, h - 0.02, d - 0.02, 0xffffff, wallMat)
    b.block(s * (hw - 0.01), 0.11, 0, 0.04, 0.2, d - 0.12, warmBronze, steel)
    b.pipe(s * (hw - 0.08), 0.9, -hd + 0.22, s * (hw - 0.08), 0.9, hd - 0.34, 0.038, 0xffffff, pbr.brushedBronze)
  }
  b.block(0, h / 2, -hd - 0.02, w - 0.04, h - 0.02, 0.04, 0xffffff, pbr.champagneLimestone)
  b.block(0, 1.42, -hd + 0.015, 1.32, 1.18, 0.03, 0x93a3ab, steel)
  b.pipe(-hw + 0.16, 0.9, -hd + 0.1, hw - 0.16, 0.9, -hd + 0.1, 0.038, 0xffffff, pbr.brushedBronze)

  // Front door returns, overhead live LED indicator & Car Operating Panel
  for (const s of sides) {
    b.block(s * 0.905, h / 2, hd - 0.03, 0.37, h - 0.04, 0.06, 0xffffff, pbr.brushedAluminum)
  }
  b.block(0, 2.22, hd - 0.03, w - 0.04, 0.24, 0.06, darkFrame, pbr.darkCharcoalFrame)
  b.wall(0, 2.22, hd - 0.068, 0.34, 0.16, pi, ledMat)

  // COP & bilingual floor directory on interior right wall (+X)
  b.block(hw - 0.02, 1.28, hd - 0.52, 0.04, 1.32, 0.44, darkFrame, pbr.darkCharcoalFrame)
  b.wall(hw - 0.046, 1.62, hd - 0.52, 0.36, 0.48, -pi / 2, cabinDirectory(lift))
  const cols = lift.levels.length > 6 ? 2 : 1
  const rowsPerCol = Math.ceil(lift.levels.length / cols)
  const buttonPos = (idx: number): [y: number, z: number] => [
    0.74 + (idx % rowsPerCol) * 0.11,
    hd - 0.52 + (cols === 2 ? (Math.floor(idx / rowsPerCol) === 0 ? -0.095 : 0.095) : 0),
  ]
  const btnDepth = cols === 2 ? 0.13 : 0.15
  for (let i = 0; i < lift.levels.length; i++) {
    const [by, bz] = buttonPos(i)
    b.block(hw - 0.044, by, bz, 0.018, 0.056, btnDepth, 0x8f949a, steel)
  }
  b.finish()

  const activeBtn = new T.Mesh(
    new T.BoxGeometry(0.022, 0.066, btnDepth + 0.014),
    new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false }),
  )
  activeBtn.visible = false
  g.add(activeBtn)

  const doorHalf = 0.72
  const innerGeo = new T.BoxGeometry(doorHalf, 2.1, 0.04)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMat)
    m.position.set(s * (doorHalf / 2 + 0.005), 1.05, hd - 0.055)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = doorHalf / 2 + 0.005 + doorHalf * 0.94 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select: (to: number, active: boolean) => {
      const idx = lift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) {
        const [by, bz] = buttonPos(idx)
        activeBtn.position.set(hw - 0.048, by, bz)
      }
    },
  }
}

export function lucuaInteriorLiftsArt(scene: T.Scene) {
  const doorMat = new T.MeshStandardMaterial({
    name: 'LUCUA Interior Lift Door',
    color: doorTint,
    roughness: 0.3,
    metalness: 0.76,
    emissive: 0x262624,
    emissiveIntensity: 0.22,
    side: T.FrontSide,
  })
  onResetArt(() => doorMat.dispose())

  const banks = lucuaInteriorLifts.map((lift) => {
    const led = floorIndicator(liftFloor(lift.numbers[0]))
    const portals = lift.levels.map((y, i) =>
      buildPortal(scene, lift, y, lift.numbers[i], led.material, doorMat),
    )
    const cabin = buildCabin(scene, lift, led.material, doorMat)
    return { lift, led, portals, cabin }
  })

  return (_time: number, p: Pos, ride?: LiftRide) => {
    for (const { lift, led, portals, cabin } of banks) {
      const active = ride?.lift === lift ? ride : undefined
      const docked = active && (active.y === active.from || active.y === active.to)
      const open = docked ? active.open : 0
      let anyVisible = false

      for (const portal of portals) {
        portal.updateVis(p)
        if (portal.g.visible) anyVisible = true
        portal.slide(docked && active.y === portal.y ? open : 0)
      }

      cabin.g.visible = !!active
      if (!active) {
        if (anyVisible) {
          let best = 0
          for (let i = 1; i < lift.levels.length; i++) {
            if (Math.abs(lift.levels[i] - p.y) < Math.abs(lift.levels[best] - p.y)) best = i
          }
          led.draw(liftFloor(lift.numbers[best]), 0)
        }
        continue
      }

      const dir: -1 | 0 | 1 = active.moving ? (active.to > active.from ? 1 : -1) : 0
      led.draw(liftFloor(active.floor), dir)
      cabin.g.position.set(lift.x, active.y, lift.z)
      cabin.slide(open)
      cabin.select(active.to, active.y !== active.to)
    }
  }
}
