import * as T from 'three'
import { Batch, canvas, glow, label, steel, steelGray, warm } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../station/portalKit.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import {
  southGateLiftU,
  southGateLiftUB1Vestibule,
  southGateLiftUYaw,
} from './southGateLiftULayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const silver = 0xcfd4d7
const brushed = 0xb4bbc0
const charcoal = 0x2b3036
const darkTrim = 0x3e454d
const warmStone = 0xdad4c8

const shaftGlass = new T.MeshStandardMaterial({
  userData: { glazing: true },
  color: ARCH_GLASS_COLOR,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
  metalness: 0.45,
  roughness: 0.14,
})

const doorMat = new T.MeshStandardMaterial({
  color: 0xc4c9cc,
  roughness: 0.28,
  metalness: 0.72,
  emissive: 0x2a2f34,
  emissiveIntensity: 0.24,
})

// Match wall aspect ratio (0.44 x 0.18 m = 2.444) to canvas (280 x 114 = 2.456).
function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(280, 114, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#181c21'
    c.fillRect(0, 0, 280, 114)
    c.strokeStyle = '#9aa8b4'
    c.lineWidth = 4
    c.strokeRect(4, 4, 272, 106)
    if (dir !== 0) {
      c.fillStyle = '#ffce6b'
      c.beginPath()
      if (dir > 0) {
        c.moveTo(48, 28)
        c.lineTo(76, 80)
        c.lineTo(20, 80)
      } else {
        c.moveTo(48, 86)
        c.lineTo(76, 34)
        c.lineTo(20, 34)
      }
      c.closePath()
      c.fill()
    }
    label(c, text, dir === 0 ? 140 : 170, 58, 56, '#fff2d2', 760, 'center', 164)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { draw, material }
}

// Match wall aspect ratio (0.44 x 0.55 m = 0.80) to canvas (384 x 480 = 0.80).
function cabinDirectory() {
  const map = canvas(384, 480, (c) => {
    c.fillStyle = '#1b1e23'
    c.fillRect(0, 0, 384, 480)
    c.fillStyle = '#c8aa74'
    c.fillRect(0, 0, 384, 8)
    label(c, 'SOUTH GATE BLDG.', 192, 42, 23, '#e6d8be', 700, 'center')
    label(c, '南ゲート広場 エレベーター', 192, 76, 20, '#fff9ee', 620, 'center')
    const rows = [
      ['2F', '南ゲート連絡通路・大丸 2F', 'South Gate Concourse · Daimaru 2F'],
      ['1F', '南ゲート広場・水の時計・バス', 'South Gate Plaza · Water Clock'],
      ['B1', '大丸地下食品館・阪神・地下鉄', 'Daimaru Food · Hanshin / Subway'],
    ] as const
    for (const [i, [fl, jp, en]] of rows.entries()) {
      const y = 148 + i * 106
      c.fillStyle = '#4a4e54'
      c.fillRect(24, y - 24, 336, 2)
      label(c, fl, 36, y + 18, 36, '#ffd482', 780, 'left')
      label(c, jp, 110, y + 6, 17, '#f6f2ea', 620, 'left', 252)
      label(c, en, 110, y + 36, 13, '#c7ccd2', 500, 'left', 252)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// Continuous glass-and-brushed-stainless elevator shaft running from B1 (y=-6.0)
// through 1F South Gate Plaza (y=0.0) up to the 2F concourse ceiling (y=10.95).
function buildGlassTower(scene: T.Scene) {
  const { width: w, depth: d } = southGateLiftU.shaft
  const hw = w / 2 // 1.23
  const hd = d / 2 // 1.23
  const tower = new T.Group()
  tower.name = 'South Gate Plaza lift shaft'
  tower.position.set(southGateLiftU.x, -6, southGateLiftU.z)
  tower.rotation.y = southGateLiftUYaw
  scene.add(tower)

  const b = new Batch(tower)
  const totalH = 17.02 // world y = -6.0 .. +11.02 (tucked cleanly above 2F soffit)
  const doorH = 2.26

  // Four corner structural brushed-stainless stanchions
  for (const sx of sides) {
    for (const sz of sides) {
      b.block(sx * (hw - 0.055), totalH / 2, sz * (hd - 0.055), 0.11, totalH, 0.11, silver, steel)
      b.block(sx * (hw - 0.015), totalH / 2, sz * (hd - 0.015), 0.036, totalH, 0.036, darkTrim, steel)
    }
  }

  // Horizontal structural rings: B1 base/transom/soffit (0.06, 2.38, 3.78),
  // 1F base/transom/soffit (6.02, 8.38, 10.86), 2F base/transom/crown (12.02, 14.38, 16.89).
  const ringYs = [0.06, 2.38, 3.78, 6.02, 8.38, 10.86, 12.02, 14.38, 16.89]
  const collarYs = new Set([3.78, 10.86, 16.89])
  const doorBaseYs = new Set([0.06, 6.02, 12.02])

  for (const ly of ringYs) {
    const collar = collarYs.has(ly)
    const thick = collar ? 0.18 : 0.09
    const proud = collar ? 0.06 : 0.02
    for (const sx of sides) {
      b.block(sx * (hw - 0.045), ly, 0, 0.09 + proud, thick, d + proud, collar ? charcoal : silver, steel)
    }
    for (const sz of sides) {
      // The landing is on the north side of this bank.
      if (sz === 1 && doorBaseYs.has(ly)) continue
      b.block(0, ly, sz * (hd - 0.045), w + proud, thick, 0.09 + proud, collar ? charcoal : silver, steel)
    }
  }

  // Warm architectural cove halos under B1, 1F, and 2F ceiling collars
  for (const ly of [3.66, 10.74, 16.71]) {
    for (const sz of sides) {
      b.block(0, ly, sz * (hd + 0.02), w - 0.16, 0.036, 0.03, warm, glow)
    }
    for (const sx of sides) {
      b.block(sx * (hw + 0.02), ly, 0, 0.03, 0.036, d - 0.16, warm, glow)
    }
  }

  // Panoramic glazing on side walls (±X) and back wall (-Z) + internal dark guide rails
  for (const sx of sides) {
    b.block(sx * (hw - 0.045), totalH / 2, 0, 0.034, totalH - 0.24, d - 0.22, ARCH_GLASS_COLOR, shaftGlass)
    for (const mz of [-0.42, 0.42]) {
      b.block(sx * (hw - 0.04), totalH / 2, mz, 0.055, totalH - 0.16, 0.048, brushed, steel)
    }
    b.pipe(sx * (hw - 0.17), 0.12, 0, sx * (hw - 0.17), totalH - 0.15, 0, 0.036, charcoal, steel)
    b.pipe(sx * (hw - 0.21), 0.12, -0.26, sx * (hw - 0.21), totalH - 0.15, -0.26, 0.022, steelGray, steel)
  }

  // Rear glazing faces the outer edge of the plaza.
  b.block(0, totalH / 2, -hd + 0.045, w - 0.22, totalH - 0.24, 0.034, ARCH_GLASS_COLOR, shaftGlass)
  for (const mx of [-0.42, 0.42]) {
    b.block(mx, totalH / 2, -hd + 0.04, 0.048, totalH - 0.16, 0.055, brushed, steel)
  }

  // Front (+Z) upper transom glazing bays between B1/1F/2F doorways
  const frontGlassSpans: [number, number][] = [
    [doorH + 0.18, 5.96],
    [6 + doorH + 0.18, 11.96],
    [12 + doorH + 0.18, totalH - 0.12],
  ]
  for (const [y0, y1] of frontGlassSpans) {
    const h = y1 - y0
    const cy = (y0 + y1) / 2
    b.block(0, cy, hd - 0.045, w - 0.22, h, 0.034, ARCH_GLASS_COLOR, shaftGlass)
    for (const mx of [-0.42, 0.42]) {
      b.block(mx, cy, hd - 0.04, 0.048, h, 0.055, brushed, steel)
    }
  }

  // Opaque brushed-metal interlayer fascia collars concealing B1->1F and 1F->2F slab plenums
  const pbr = oscRetailPbr()
  for (const [yLo, yHi] of [
    [3.88, 5.96],
    [10.96, 11.96],
  ] as const) {
    addShaftCollar(b, {
      cx: 0,
      cz: 0,
      width: w,
      depth: d,
      yLo,
      yHi,
      wallColor: charcoal,
      accentColor: silver,
      wallMaterial: pbr.darkCharcoalFrame,
      thickness: 0.064,
      outset: 0.028,
    })
  }

  // Shaft cap at 2F ceiling plenum (y = 11.005, cleanly clear of 2F crown Y+ = 10.98)
  b.block(0, totalH - 0.015, 0, w + 0.06, 0.03, d + 0.06, charcoal, steel)
  b.finish(125)
  return tower
}

// The west hall already supplies the lid. Frame the east opening so that
// passengers can distinguish it from the adjacent glazed shopfronts.
function buildB1Vestibule(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'South plaza lift B1 approach'
  scene.add(g)
  const b = new Batch(g)
  const stoneMat = oscRetailPbr().champagneLimestone
  const { x0, x1, z0, exitEnd } = southGateLiftUB1Vestibule
  const z = (z0 + exitEnd) / 2
  const width = exitEnd - z0
  const front = -14.55
  b.block((x0 + x1) / 2, -2.38, z, x1 - x0 - 1, 0.065, 0.14, brushed, steel)
  for (const lx of [x0 + 1.22, southGateLiftU.x, x1 - 1.21])
    b.block(lx, -2.423, z, 0.27, 0.025, 0.15, warm, glow)
  for (const edge of [z0, exitEnd]) {
    b.block((front + x1) / 2, -4.18, edge, front - x1, 3.64, 0.086, warmStone, stoneMat)
    b.block(front - 0.03, -4.18, edge, 0.095, 3.64, 0.084, brushed, steel)
  }
  b.block((front + x1) / 2, -2.81, z, front - x1, 0.95, width, charcoal, steel)
  const header = umedaFaceMaterial({
    jp: 'サウス南エレベーター', en: 'South Lift · Plaza / 2F', icons: ['elevator'], floor: 'B1',
  }, width - 0.14, 0.67, 'osc', 'South lift B1 passage')
  b.wall(front + 0.015, -2.87, z, width - 0.14, 0.67, pi / 2, header)
  b.finish(75)
  return g
}

function buildPortal(scene: T.Scene, idx: number, ledMat: T.Material) {
  const { width: w, depth: d, approach } = southGateLiftU.shaft
  const hw = w / 2 // 1.23
  const hd = d / 2 // 1.23
  const y = southGateLiftU.levels[idx]
  const code = liftFloor(southGateLiftU.numbers[idx])

  const g = new T.Group()
  g.name = `South Gate Plaza lift ${code}`
  g.position.set(southGateLiftU.x, y, southGateLiftU.z)
  g.rotation.y = southGateLiftUYaw
  scene.add(g)

  const b = new Batch(g)
  const stoneMat = oscRetailPbr().champagneLimestone
  const sightGlass = archGlass()
  const doorHalf = 0.62 // 1.24 m clear opening
  const doorH = 2.26
  const pierW = hw - doorHalf // 0.61 m flanking brushed piers

  // Brushed stainless door surround, warm reveal accents & charcoal base kick
  for (const s of sides) {
    b.block(s * (doorHalf + pierW / 2), doorH / 2, hd - 0.055, pierW - 0.02, doorH, 0.11, silver, steel)
    b.block(s * (doorHalf + 0.03), doorH / 2, hd + 0.012, 0.06, doorH + 0.04, 0.075, brushed, steel)
    b.block(s * (doorHalf + 0.068), doorH / 2, hd + 0.028, 0.018, doorH - 0.08, 0.02, 0xfff3d8, glow)
    b.block(s * (doorHalf + pierW / 2), 0.09, hd + 0.012, pierW, 0.18, 0.06, charcoal, steel)
  }
  b.block(0, doorH + 0.11, hd + 0.01, w - 0.04, 0.22, 0.1, silver, steel)
  b.block(0, doorH + 0.005, hd + 0.015, doorHalf * 2 + 0.04, 0.024, 0.08, 0xfff1d2, glow)
  b.block(0, 0.015, hd - 0.01, doorHalf * 2 + 0.08, 0.03, 0.14, steelGray, steel)

  // Live floor-indicator LED housing centered on the transom (0.44 x 0.18 m)
  b.block(0, doorH + 0.12, hd + 0.068, 0.52, 0.22, 0.028, charcoal, steel)
  b.wall(0, doorH + 0.12, hd + 0.086, 0.44, 0.18, 0, ledMat)

  // Hall call button column on right jamb (-0.91)
  b.block(-0.91, 1.12, hd + 0.026, 0.16, 0.44, 0.046, charcoal, steel)
  b.block(-0.91, 1.19, hd + 0.056, 0.058, 0.058, 0.016, 0xffdf94, glow)
  b.block(-0.91, 1.05, hd + 0.056, 0.058, 0.058, 0.016, 0xffdf94, glow)

  // Accessibility elevator floor badge on opposite pier (+0.91)
  b.block(0.91, 1.48, hd + 0.018, 0.34, 0.34, 0.024, warmStone, stoneMat)
  b.wall(
    0.91,
    1.48,
    hd + 0.034,
    0.3,
    0.3,
    0,
    umedaFaceMaterial(
      { jp: code, icons: ['elevator'], align: 'center' },
      0.3,
      0.3,
      'osc',
      `South Gate Plaza lift ${code} badge`,
    ),
  )

  // Bilingual OSC directional header plaque above the transom (distinguishing
  // current floor circle from building destinations; never printing diagram code).
  const headerW = 2.34
  const headerH = 0.46
  const headerY = 2.92
  const headerFace =
    y === -6
      ? {
          jp: '1F 南ゲート広場・2F 大丸',
          en: '1F South Gate Plaza · 2F Daimaru',
          floor: 'B1',
          icons: ['elevator'] as const,
        }
      : y === 0
        ? {
            jp: '2F 連絡通路・B1 地下鉄',
            en: '2F Concourse · B1 Hanshin / Subway',
            floor: '1F',
            icons: ['elevator'] as const,
          }
        : {
            jp: '1F 南ゲート広場・B1 地下鉄',
            en: '1F South Gate Plaza · B1 Subway',
            floor: '2F',
            icons: ['elevator'] as const,
          }
  b.block(0, headerY, hd + 0.036, headerW + 0.08, headerH + 0.08, 0.072, charcoal, steel)
  b.wall(
    0,
    headerY,
    hd + 0.078,
    headerW,
    headerH,
    0,
    umedaFaceMaterial(headerFace, headerW, headerH, 'osc', `South Gate Plaza lift ${code} header`),
  )

  // Yellow tactile warning pad & ribbed guide strip on served landing apron
  const padZ = hd + approach
  b.block(0, 0.015, padZ, 1.52, 0.024, 0.4, 0xede730, jrPbr().tactilePbr)
  for (let i = -8; i <= 8; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.084, 0.032, padZ + j * 0.074, 0.028, 0.014, 0.028, 0xffff51, jrPbr().tactilePbr)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, hd + approach / 2, 0.032, 0.02, approach - 0.38, 0xfffe42, jrPbr().tactilePbr)
  }

  b.finish(95)

  // Twin center-parting brushed-silver landing doors with smoked sight glass
  const leaves = sides.map((s) => {
    const leaf = new T.Group()
    const lb = new Batch(leaf)
    lb.block(0, doorH / 2, 0, doorHalf - 0.016, doorH - 0.02, 0.044, 0xffffff, doorMat)
    lb.block(0, 1.32, 0.026, 0.18, 1.14, 0.014, 0x2a3842, steel)
    lb.block(0, 1.32, 0.034, 0.14, 1.08, 0.01, ARCH_GLASS_COLOR, sightGlass)
    lb.block(0, 0.12, 0.024, doorHalf - 0.03, 0.22, 0.012, darkTrim, steel)
    lb.finish()
    leaf.position.set(s * (doorHalf / 2), 0, hd - 0.095)
    g.add(leaf)
    return { leaf, s }
  })

  return {
    g,
    y,
    slide(open: number) {
      const shift = Math.max(0, Math.min(1, open)) * (doorHalf - 0.04)
      for (const { leaf, s } of leaves) {
        leaf.position.x = s * (doorHalf / 2 + shift)
      }
    },
  }
}

function buildCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'South Gate Plaza lift cabin'
  g.position.set(southGateLiftU.x, 0, southGateLiftU.z)
  g.rotation.y = southGateLiftUYaw
  scene.add(g)

  const b = new Batch(g)
  const stoneMat = jrPbr().flamedGranite
  const cw = 2.04
  const cd = 2.04
  const ch = 2.5
  const chw = cw / 2
  const chd = cd / 2
  const doorHalf = 0.6
  const doorH = 2.24

  // Granite floor, threshold & coffered warm LED ceiling
  b.block(0, -0.03, 0, cw, 0.06, cd, 0x3b3836, stoneMat)
  b.block(0, 0.012, chd - 0.06, cw - 0.1, 0.018, 0.12, silver, steel)
  b.block(0, ch + 0.04, 0, cw, 0.08, cd, charcoal, steel)
  for (const sx of [-0.44, 0.44]) {
    b.block(sx, ch - 0.014, 0, 0.68, 0.024, cd - 0.34, 0xfff3d8, glow)
  }
  b.block(0, ch - 0.018, 0, 0.16, 0.045, cd - 0.14, brushed, steel)

  // Panoramic side walls (±X) and rear observation glass (-Z) with handrails
  for (const sx of sides) {
    b.block(sx * (chw - 0.03), 0.34, 0, 0.06, 0.68, cd - 0.08, darkTrim, steel)
    b.block(sx * (chw - 0.02), 1.56, 0, 0.035, 1.78, cd - 0.14, ARCH_GLASS_COLOR, shaftGlass)
    for (const mz of [-chd + 0.05, 0, chd - 0.05]) {
      b.block(sx * (chw - 0.035), ch / 2, mz, 0.07, ch - 0.06, 0.07, brushed, steel)
    }
    b.pipe(sx * (chw - 0.1), 0.92, -chd + 0.22, sx * (chw - 0.1), 0.92, chd - 0.22, 0.034, silver, steel)
  }
  b.block(0, 0.34, -chd + 0.03, cw - 0.08, 0.68, 0.06, darkTrim, steel)
  b.block(0, 1.56, -chd + 0.02, cw - 0.14, 1.78, 0.035, ARCH_GLASS_COLOR, shaftGlass)
  b.pipe(-chw + 0.22, 0.92, -chd + 0.1, chw - 0.22, 0.92, -chd + 0.1, 0.034, silver, steel)

  // Front (+Z) door jambs, transom & live floor LED facing interior (-Z)
  for (const sx of sides) {
    b.block(sx * (doorHalf + (chw - doorHalf) / 2), ch / 2, chd - 0.035, chw - doorHalf, ch - 0.04, 0.06, silver, steel)
  }
  b.block(0, doorH + (ch - doorH) / 2, chd - 0.035, cw - 0.04, ch - doorH, 0.065, charcoal, steel)
  b.wall(0, doorH + (ch - doorH) / 2, chd - 0.074, 0.44, 0.18, pi, ledMat)

  // Interior Car Operating Panel & bilingual directory on the +X interior wall
  b.block(chw - 0.04, 1.32, 0, 0.04, 1.36, 0.52, charcoal, steel)
  b.wall(chw - 0.066, 1.62, 0, 0.44, 0.55, -pi / 2, cabinDirectory())
  const buttonY = (idx: number) => 0.84 + idx * 0.135
  for (let i = 0; i < southGateLiftU.levels.length; i++) {
    b.block(chw - 0.064, buttonY(i), 0, 0.018, 0.064, 0.18, 0x8f969e, steel)
  }
  b.finish()

  const activeBtn = new T.Mesh(
    new T.BoxGeometry(0.022, 0.076, 0.195),
    new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false }),
  )
  activeBtn.visible = false
  g.add(activeBtn)

  // Inner sliding doors on +Z
  const innerDoors = sides.map((sx) => {
    const m = new T.Mesh(new T.BoxGeometry(doorHalf - 0.02, doorH - 0.02, 0.036), doorMat)
    m.position.set(sx * (doorHalf / 2), doorH / 2, chd - 0.065)
    g.add(m)
    return { m, sx }
  })

  g.traverse((o) => o.layers.set(cabinLayer))
  g.visible = false

  return {
    g,
    slide(open: number) {
      const shift = Math.max(0, Math.min(1, open)) * (doorHalf - 0.04)
      for (const { m, sx } of innerDoors) m.position.x = sx * (doorHalf / 2 + shift)
    },
    select(to: number, active: boolean) {
      const idx = southGateLiftU.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(chw - 0.068, buttonY(idx), 0)
    },
  }
}

export function southGateLiftUArt(scene: T.Scene) {
  const led = floorDisplay('1F')
  const tower = buildGlassTower(scene)
  const vestibule = buildB1Vestibule(scene)
  const portals = southGateLiftU.levels.map((_, i) => buildPortal(scene, i, led.material))
  const cabin = buildCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - southGateLiftU.x, p.z - southGateLiftU.z)
    const near = dist < 118 && p.y >= -10 && p.y <= 15
    tower.visible = near
    vestibule.visible = dist < 75 && p.y < 1 && p.y >= -10
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = near && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) {
      cabin.g.position.set(southGateLiftU.x, 0, southGateLiftU.z)
      if (near) {
        let best = 0
        for (let i = 1; i < southGateLiftU.levels.length; i++) {
          if (
            Math.abs(southGateLiftU.levels[i] - p.y) <
            Math.abs(southGateLiftU.levels[best] - p.y)
          ) {
            best = i
          }
        }
        led.draw(liftFloor(southGateLiftU.numbers[best]), 0)
      }
      return
    }

    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(southGateLiftU.x, ride.y, southGateLiftU.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}
