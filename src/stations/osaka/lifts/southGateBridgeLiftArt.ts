import * as T from 'three'
import { Batch, canvas, glass, glow, label, steel, steelGray, warm } from '../../../core/art.ts'
import { cabinLayer, liftDisplay, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { southGateBridgeLift, southGateBridgeLiftYaw } from './southGateBridgeLiftLayout.ts'
import { drawPictogram, umedaFaceMaterial } from '../signage/index.ts'

const stopCodes = southGateBridgeLift.numbers.map((n) => liftDisplay(southGateBridgeLift, n))

const pi = Math.PI
const sides = [-1, 1] as const
const silver = 0xcfd4d7
const brushed = 0xb4bbc0
const charcoal = 0x2d3238
const darkTrim = 0x3f464e
const warmStone = 0xdad5ca

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.62,
  metalness: 0.08,
  emissive: 0x3b362f,
  emissiveIntensity: 0.28,
})

const shaftGlass = new T.MeshStandardMaterial({
  userData: { glazing: true },
  color: 0x9ec0cd,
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

function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#181c21'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#9aa8b4'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ff8242'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#ff8442', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { draw, material }
}

function cabinDirectory() {
  const map = canvas(384, 384, (c) => {
    c.fillStyle = '#faf9f6'
    c.fillRect(0, 0, 384, 384)
    c.fillStyle = '#c8aa74'
    c.fillRect(0, 0, 384, 8)
    label(c, '通り抜け型', 192, 42, 30, '#282620', 720, 'center')
    label(c, 'THROUGH CAR', 192, 76, 18, '#4c5153', 620, 'center')
    const rows = [
      [stopCodes[1], '連絡橋口・ノースゲートビル', 'Bridge Gate / North Gate Bldg.'],
      [stopCodes[0], 'サウスゲートビル・大丸梅田店', 'South Gate Bldg. / Daimaru'],
    ] as const
    for (const [i, [fl, jp, en]] of rows.entries()) {
      const y = 148 + i * 108
      c.fillStyle = '#4a4e54'
      c.fillRect(24, y - 26, 336, 2)
      label(c, fl, 38, y + 14, 38, i ? '#925826' : '#143c5a', 780, 'left')
      label(c, jp, 114, y + 2, 18, '#252829', 620, 'left', 248)
      label(c, en, 114, y + 32, 14, '#4c5153', 500, 'left', 248)
    }
    label(c, stopCodes[0] + '階では奥の扉が開きます', 192, 349, 20, '#ad4121', 680, 'center')
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// Continuous panoramic clear-glass & brushed silver-aluminum elevator tower
// spanning 2F (y=6.0) up to the 5F south apron slab underside (y=17.22),
// modeled after the real glass-shaft bridge lift on the west side of the
// 3F North-South Bridge south descent.
function buildGlassTower(scene: T.Scene) {
  const { width: w, depth: d } = southGateBridgeLift.shaft
  const hw = w / 2 // 1.25
  const hd = d / 2 // 1.40
  const tower = new T.Group()
  tower.name = 'South Gate Bridge lift shaft'
  tower.position.set(southGateBridgeLift.x, 6, southGateBridgeLift.z)
  tower.rotation.y = southGateBridgeLiftYaw
  scene.add(tower)

  const b = new Batch(tower)
  const totalH = 11.22 // world y = 6.0 .. 17.22
  const doorH = 2.28

  // Four corner structural brushed-aluminum stanchions
  for (const sx of sides) {
    for (const sz of sides) {
      b.block(sx * (hw - 0.055), totalH / 2, sz * (hd - 0.055), 0.11, totalH, 0.11, silver, steel)
      b.block(sx * (hw - 0.015), totalH / 2, sz * (hd - 0.015), 0.036, totalH, 0.036, darkTrim, steel)
    }
  }

  // Horizontal structural ring beams at 2F base, 2F transom, 2F ceiling collar (y=10.95 -> local 4.95),
  // 3F floor ring (local 6.0), 3F transom (local 8.38), and 3F crown collar (local 11.12 -> world 17.12).
  for (const ly of [0.06, 2.38, 4.96, 6.02, 8.38, 11.12]) {
    const collar = ly > 10.5 || (ly > 4.5 && ly < 5.5)
    const thick = collar ? 0.18 : 0.09
    const proud = collar ? 0.06 : 0.02
    for (const sx of sides) {
      b.block(sx * (hw - 0.045), ly, 0, 0.09 + proud, thick, d + proud, collar ? charcoal : silver, steel)
    }
    for (const sz of sides) {
      // Do not cross across the active door openings at floor level (0.06 on +Z, 6.02 on -Z)
      if ((ly < 0.2 && sz === 1) || (ly > 5.8 && ly < 6.2 && sz === -1)) continue
      b.block(0, ly, sz * (hd - 0.045), w + proud, thick, 0.09 + proud, collar ? charcoal : silver, steel)
    }
  }

  // Subtle warm architectural cove halo under the 2F ceiling collar and 3F crown collar
  for (const ly of [4.84, 10.98]) {
    b.block(0, ly, hd + 0.02, w - 0.16, 0.036, 0.03, warm, glow)
    b.block(0, ly, -hd - 0.02, w - 0.16, 0.036, 0.03, warm, glow)
    for (const sx of sides) {
      b.block(sx * (hw + 0.02), ly, 0, 0.03, 0.036, d - 0.16, warm, glow)
    }
  }

  // Side panoramic glass glazing (±X) with mid vertical aluminum mullions & internal guide rails
  for (const sx of sides) {
    b.block(sx * (hw - 0.045), totalH / 2, 0, 0.034, totalH - 0.24, d - 0.22, 0xa8cad6, shaftGlass)
    for (const mz of [-0.46, 0.46]) {
      b.block(sx * (hw - 0.04), totalH / 2, mz, 0.055, totalH - 0.16, 0.048, brushed, steel)
    }
    // Internal dark steel elevator guide rails inside the clear glass shaft
    b.pipe(sx * (hw - 0.18), 0.1, 0, sx * (hw - 0.18), totalH - 0.15, 0, 0.038, charcoal, steel)
    b.pipe(sx * (hw - 0.22), 0.1, 0.28, sx * (hw - 0.22), totalH - 0.15, 0.28, 0.022, steelGray, steel)
  }

  // Unserved glazing bays on North (-Z) and South (+Z):
  // - On South (+Z): 2F doorway occupies local y ∈ [0, doorH]; glass fills local y ∈ [doorH+0.12, totalH-0.12]
  b.block(0, (doorH + 0.12 + totalH - 0.12) / 2, hd - 0.045, w - 0.22, totalH - doorH - 0.24, 0.034, 0xa8cad6, shaftGlass)
  for (const mx of [-0.44, 0.44]) {
    b.block(mx, (doorH + 0.12 + totalH - 0.12) / 2, hd - 0.04, 0.048, totalH - doorH - 0.24, 0.055, brushed, steel)
  }
  // - On North (-Z): 3F doorway occupies local y ∈ [6.0, 6.0 + doorH]; glass fills 2F [0.12, 5.96] and 3F upper [8.42, totalH-0.12]
  b.block(0, 3.04, -hd + 0.045, w - 0.22, 5.84, 0.034, 0xa8cad6, shaftGlass)
  b.block(0, (8.42 + totalH - 0.12) / 2, -hd + 0.045, w - 0.22, totalH - 8.54, 0.034, 0xa8cad6, shaftGlass)
  for (const mx of [-0.44, 0.44]) {
    b.block(mx, 3.04, -hd + 0.04, 0.048, 5.84, 0.055, brushed, steel)
    b.block(mx, (8.42 + totalH - 0.12) / 2, -hd + 0.04, 0.048, totalH - 8.54, 0.055, brushed, steel)
  }

  // Slim dark-aluminum structural tie-back mullions on 2F (y=6..10.95) sealing
  // the 0.36 m setback from the north glass shaft face (z=61.60) back to South Gate's
  // north glass curtain wall (z=61.24) cleanly with zero gap.
  for (const sx of sides) {
    b.block(sx * (hw - 0.06), 2.48, -hd - 0.18, 0.1, 4.96, 0.36, darkTrim, steel)
  }
  b.block(0, 0.14, -hd - 0.18, w, 0.28, 0.36, charcoal, steel)
  b.block(0, 4.86, -hd - 0.18, w, 0.28, 0.36, charcoal, steel)

  // Shaft cap at y = 17.22
  b.block(0, totalH - 0.04, 0, w + 0.06, 0.08, d + 0.06, charcoal, steel)
  b.finish(120)
  return tower
}

function buildPortal(scene: T.Scene, idx: number, ledMat: T.Material) {
  const { width: w, depth: d, approach, sides: doorSides } = southGateBridgeLift.shaft
  const hw = w / 2 // 1.25
  const hd = d / 2 // 1.40
  const y = southGateBridgeLift.levels[idx]
  const side = doorSides[idx] // +1 (south, 2F) or -1 (north, 3F)
  const code = stopCodes[idx]

  const g = new T.Group()
  g.name = `South Gate Bridge lift ${code}`
  g.position.set(southGateBridgeLift.x, y, southGateBridgeLift.z)
  // Rotate so local +Z always faces outward through the served doorway.
  g.rotation.y = southGateBridgeLiftYaw + (side === 1 ? 0 : pi)
  scene.add(g)

  const b = new Batch(g)
  const doorHalf = 0.64 // 1.28 m clear door opening
  const doorH = 2.26
  const pierW = hw - doorHalf // 0.61 m flanking brushed piers

  // Brushed stainless door portal piers, deep bronze/charcoal reveal & transom fascia
  for (const s of sides) {
    b.block(s * (doorHalf + pierW / 2), doorH / 2, hd - 0.055, pierW - 0.02, doorH, 0.11, silver, steel)
    b.block(s * (doorHalf + 0.03), doorH / 2, hd + 0.012, 0.06, doorH + 0.04, 0.075, brushed, steel)
    b.block(s * (doorHalf + 0.068), doorH / 2, hd + 0.028, 0.018, doorH - 0.08, 0.02, 0xfff3d8, glow)
    b.block(s * (doorHalf + pierW / 2), 0.09, hd + 0.012, pierW, 0.18, 0.06, charcoal, steel)
  }
  b.block(0, doorH + 0.11, hd + 0.01, w - 0.04, 0.22, 0.1, silver, steel)
  b.block(0, doorH + 0.005, hd + 0.015, doorHalf * 2 + 0.04, 0.024, 0.08, 0xfff1d2, glow)
  b.block(0, 0.015, hd - 0.01, doorHalf * 2 + 0.08, 0.03, 0.14, steelGray, steel)

  // Live floor-indicator LED housing centered on the transom
  b.block(0, doorH + 0.12, hd + 0.068, 0.52, 0.21, 0.028, charcoal, steel)
  b.wall(0, doorH + 0.12, hd + 0.086, 0.44, 0.17, 0, ledMat)

  // Hall call button column on the right jamb (+X facing the door -> local -X when facing outward?
  // Wait: standing outside at local +Z looking toward -Z (the door), viewer's RIGHT is local -X,
  // viewer's LEFT is local +X; place call column on right jamb (-0.94) matching real photo routes_09.jpg,
  // where the dark call button plate sits on the left/inner pier, and tactile braille plaque opposite!)
  b.block(-0.92, 1.12, hd + 0.026, 0.16, 0.44, 0.046, charcoal, steel)
  b.block(-0.92, 1.19, hd + 0.056, 0.058, 0.058, 0.016, 0xffdf94, glow)
  b.block(-0.92, 1.05, hd + 0.056, 0.058, 0.058, 0.016, 0xffdf94, glow)

  // Compact accessibility / priority pictogram plate on opposite pier
  b.block(0.92, 1.48, hd + 0.018, 0.34, 0.34, 0.024, warmStone, stoneMat)
  b.wall(
    0.92,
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
      `South Gate Bridge lift ${code} badge`,
    ),
  )

  // Bilingual OSC directional header plaque above the transom (distinguishing map floor vs building destination)
  const headerW = 2.36
  const headerH = 0.46
  const headerY = 2.94
  const headerFace =
    y === 12
      ? {
          jp: 'サウスゲートビル・大丸梅田へ',
          en: 'South Gate Bldg. · Daimaru / Granvia',
          floor: code,
          icons: ['elevator'] as const,
        }
      : {
          jp: '南北連絡橋・JR 連絡橋口へ',
          en: 'North–South Bridge · JR Bridge Gate',
          floor: code,
          badges: ['JR'] as const,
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
    umedaFaceMaterial(headerFace, headerW, headerH, 'osc', `South Gate Bridge lift ${code} header`),
  )

  // Yellow tactile warning pad & ribbed guide strip on the served landing apron
  const padZ = hd + approach
  b.block(0, 0.015, padZ, 1.56, 0.024, 0.4, 0xe1aa30)
  for (let i = -8; i <= 8; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.032, padZ + j * 0.075, 0.028, 0.014, 0.028, 0xffdd51)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, hd + approach / 2, 0.032, 0.02, approach - 0.38, 0xf4bb42)
  }

  b.finish(95)

  // Twin center-parting brushed-silver landing doors with vertical smoked sight-glass windows
  const leaves = sides.map((s) => {
    const leaf = new T.Group()
    const lb = new Batch(leaf)
    lb.block(0, doorH / 2, 0, doorHalf - 0.016, doorH - 0.02, 0.044, 0xffffff, doorMat)
    lb.block(0, 1.32, 0.026, 0.18, 1.14, 0.014, 0x2a3842, steel)
    lb.block(0, 1.32, 0.034, 0.14, 1.08, 0.01, 0x89b3c4, glass)
    lb.block(0, 0.12, 0.024, doorHalf - 0.03, 0.22, 0.012, darkTrim, steel)
    lb.finish()
    leaf.position.set(s * (doorHalf / 2), 0, hd - 0.095)
    leaf.userData.slideClosedX = s * (doorHalf / 2)
    leaf.userData.slideOpenX = s * (doorHalf / 2 + doorHalf - 0.04)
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

function buildThroughCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'South Gate Bridge lift cabin'
  g.position.set(southGateBridgeLift.x, 6, southGateBridgeLift.z)
  g.rotation.y = southGateBridgeLiftYaw
  scene.add(g)

  const b = new Batch(g)
  const cw = 2.08
  const cd = 2.32
  const ch = 2.5
  const chw = cw / 2
  const chd = cd / 2
  const doorHalf = 0.62
  const doorH = 2.24

  // Granite floor, thresholds on both ends, and coffered warm LED ceiling
  b.block(0, -0.03, 0, cw, 0.06, cd, 0x3b3836, stoneMat)
  for (const sz of sides) {
    b.block(0, 0.012, sz * (chd - 0.06), cw - 0.1, 0.018, 0.12, silver, steel)
  }
  b.block(0, ch + 0.04, 0, cw, 0.08, cd, charcoal, steel)
  for (const sx of [-0.46, 0.46]) {
    b.block(sx, ch - 0.014, 0, 0.72, 0.024, cd - 0.34, 0xfff3d8, glow)
  }
  b.block(0, ch - 0.018, 0, 0.16, 0.045, cd - 0.14, brushed, steel)

  // Panoramic tinted glass side walls (±X) with brushed aluminum dado, framing & handrails
  for (const sx of sides) {
    b.block(sx * (chw - 0.03), 0.34, 0, 0.06, 0.68, cd - 0.08, darkTrim, steel)
    b.block(sx * (chw - 0.02), 1.56, 0, 0.035, 1.78, cd - 0.14, 0x99bcc8, shaftGlass)
    for (const mz of [-chd + 0.05, 0, chd - 0.05]) {
      b.block(sx * (chw - 0.035), ch / 2, mz, 0.07, ch - 0.06, 0.07, brushed, steel)
    }
    b.pipe(sx * (chw - 0.1), 0.92, -chd + 0.24, sx * (chw - 0.1), 0.92, chd - 0.24, 0.036, silver, steel)
  }

  // Through-car door headers & flanking returns on BOTH +Z (2F) and -Z (3F) ends
  for (const sz of sides) {
    for (const sx of sides) {
      b.block(sx * (doorHalf + (chw - doorHalf) / 2), ch / 2, sz * (chd - 0.035), chw - doorHalf, ch - 0.04, 0.06, silver, steel)
    }
    b.block(0, doorH + (ch - doorH) / 2, sz * (chd - 0.035), cw - 0.04, ch - doorH, 0.065, charcoal, steel)
    b.wall(0, doorH + (ch - doorH) / 2, sz * (chd - 0.074), 0.44, 0.17, sz === 1 ? pi : 0, ledMat)
  }

  // Interior Car Operating Panel & bilingual directory on the east interior wall (+X)
  b.block(chw - 0.04, 1.54, 0, 0.04, 0.52, 0.52, charcoal, steel)
  b.wall(chw - 0.066, 1.54, 0, 0.46, 0.46, -pi / 2, cabinDirectory())
  const controls = canvas(640, 160, (c) => {
    c.fillStyle = '#1e2226'
    c.fillRect(0, 0, 640, 160)
    drawPictogram(c, 66, 80, 75, 'wheelchair', '#f7fafa', '#1668ad')
    for (const [i, code] of stopCodes.entries()) {
      c.strokeStyle = '#bec4c8'
      c.lineWidth = 6
      c.beginPath()
      c.arc(240 + 100 * i, 80, 44, 0, Math.PI * 2)
      c.stroke()
      label(c, code, 240 + 100 * i, 80, 32, '#f7f9f9', 760, 'center')
    }
    for (const [i, word] of ['開', '閉'].entries()) {
      c.fillStyle = i ? '#60676e' : '#087453'
      c.fillRect(423 + i * 100, 36, 87, 87)
      label(c, word, 467 + i * 100, 80, 34, '#fff', 760, 'center')
    }
  })
  b.block(chw - 0.04, 1.1, 0, 0.042, 0.29, 1.06, silver, steel)
  b.wall(chw - 0.065, 1.1, 0, 1.024, 0.256, -pi / 2, new T.MeshBasicMaterial({ map: controls }))
  b.finish()

  const activeBtn = new T.Mesh(
    new T.RingGeometry(0.066, 0.077, 32),
    new T.MeshBasicMaterial({ color: 0xff9c28, toneMapped: false }),
  )
  activeBtn.visible = false
  activeBtn.rotation.y = -pi / 2
  g.add(activeBtn)

  // Inner sliding doors on BOTH ends (+Z for 2F, -Z for 3F)
  const makeInnerSet = (sz: -1 | 1) =>
    sides.map((sx) => {
      const m = new T.Mesh(new T.BoxGeometry(doorHalf - 0.02, doorH - 0.02, 0.036), doorMat)
      m.position.set(sx * (doorHalf / 2), doorH / 2, sz * (chd - 0.065))
      g.add(m)
      return { m, sx }
    })
  const southInner = makeInnerSet(1)
  const northInner = makeInnerSet(-1)

  g.traverse((o) => o.layers.set(cabinLayer))
  g.visible = false

  return {
    g,
    slide(side: -1 | 1, open: number) {
      const shift = Math.max(0, Math.min(1, open)) * (doorHalf - 0.04)
      for (const { m, sx } of southInner) m.position.x = sx * (doorHalf / 2 + (side === 1 ? shift : 0))
      for (const { m, sx } of northInner) m.position.x = sx * (doorHalf / 2 + (side === -1 ? shift : 0))
    },
    select(to: number, active: boolean) {
      const idx = southGateBridgeLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(chw - 0.07, 1.1, (240 + 100 * idx - 320) * 0.0016)
    },
  }
}

export function southGateBridgeLiftArt(scene: T.Scene) {
  const led = floorDisplay(stopCodes[1])
  const tower = buildGlassTower(scene)
  const portals = southGateBridgeLift.levels.map((_, i) => buildPortal(scene, i, led.material))
  const cabin = buildThroughCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - southGateBridgeLift.x, p.z - southGateBridgeLift.z)
    const near = dist < 115 && p.y >= 2
    tower.visible = near
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = near && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) {
      cabin.g.position.set(southGateBridgeLift.x, 6, southGateBridgeLift.z)
      if (near) {
        let best = 0
        for (let i = 1; i < southGateBridgeLift.levels.length; i++) {
          if (
            Math.abs(southGateBridgeLift.levels[i] - p.y) <
            Math.abs(southGateBridgeLift.levels[best] - p.y)
          ) {
            best = i
          }
        }
        led.draw(stopCodes[best], 0)
      }
      return
    }

    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    const end = ride.y === ride.from ? ride.from : ride.to
    const activeSide = southGateBridgeLift.shaft.sides[southGateBridgeLift.levels.indexOf(end)] ?? 1
    led.draw(liftDisplay(southGateBridgeLift, ride.floor), dir)
    cabin.g.position.set(southGateBridgeLift.x, ride.y, southGateBridgeLift.z)
    cabin.slide(activeSide, open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}
