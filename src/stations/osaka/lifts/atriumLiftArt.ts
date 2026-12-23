import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { atriumLift, atriumLiftZ } from './atriumLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const bronze = 0x453b34
const champagne = 0xcec1ae
const limestone = 0xe4dcd0
const aluminum = 0xc5c9cc
const steelDoor = 0x9b9fa4
const darkFrame = 0x262b33
const darkFloor = 0x3b3835

const stone = new T.MeshStandardMaterial({
  roughness: 0.72,
  metalness: 0.08,
  emissive: 0x4f4438,
  emissiveIntensity: 0.42,
})
const doorMetal = new T.MeshStandardMaterial({
  color: 0xaeb2b7,
  roughness: 0.34,
  metalness: 0.78,
  emissive: 0x2a2d32,
  emissiveIntensity: 0.25,
})
const glassTint = new T.MeshStandardMaterial({
  color: 0x344c58,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
  metalness: 0.55,
  roughness: 0.14,
})

function floorIndicator(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#15181e'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#6c5a44'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#f8ca68'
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
  return {
    draw,
    material: new T.MeshBasicMaterial({ map, toneMapped: false }),
  }
}

// Evening Atrium panorama printed behind tinted glass on the west (-Z) wall of
// the observation cabin so the enclosed ride layer reflects the Sky Saloon view.
function atriumPanorama() {
  const map = canvas(1024, 1024, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 1024)
    sky.addColorStop(0, '#101b33')
    sky.addColorStop(0.28, '#1b2c48')
    sky.addColorStop(0.58, '#293545')
    sky.addColorStop(1, '#1c1d24')
    c.fillStyle = sky
    c.fillRect(0, 0, 1024, 1024)
    // Iconic diagonal roof truss glow above the Atrium court
    c.strokeStyle = '#c8d2dc44'
    c.lineWidth = 5
    for (let x = -120; x < 1140; x += 96) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 120, 260)
      c.stroke()
      c.beginPath()
      c.moveTo(x + 120, 0)
      c.lineTo(x, 260)
      c.stroke()
    }
    // Warm multi-storey LUCUA 1100 gallery bands across the atrium
    for (let row = 0; row < 5; row++) {
      const y = 260 + row * 124
      c.fillStyle = '#332b26'
      c.fillRect(0, y, 1024, 18)
      c.fillStyle = '#ffd99958'
      c.fillRect(0, y + 18, 1024, 5)
      for (let col = 0; col < 6; col++) {
        const x = 32 + col * 166
        const warmBay = (row + col) % 3 !== 0
        c.fillStyle = warmBay ? '#8e623f88' : '#2a404c77'
        c.fillRect(x, y + 24, 144, 92)
        if (warmBay) {
          const glowGrad = c.createRadialGradient(x + 72, y + 52, 8, x + 72, y + 52, 76)
          glowGrad.addColorStop(0, '#fff2cfcc')
          glowGrad.addColorStop(1, '#ffcf8000')
          c.fillStyle = glowGrad
          c.fillRect(x, y + 24, 144, 92)
        }
      }
    }
    // Warm Toki-no-Hiroba / Atrium Plaza evening lights below
    const floorGlow = c.createRadialGradient(512, 920, 40, 512, 920, 420)
    floorGlow.addColorStop(0, '#ffe3a885')
    floorGlow.addColorStop(1, '#1c1d2400')
    c.fillStyle = floorGlow
    c.fillRect(0, 740, 1024, 284)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function cabinDirectory() {
  const map = canvas(384, 560, (c) => {
    c.fillStyle = '#1b1d22'
    c.fillRect(0, 0, 384, 560)
    c.fillStyle = '#b49464'
    c.fillRect(0, 0, 384, 8)
    label(c, 'NORTH GATE', 192, 44, 30, '#e5cfad', 700, 'center')
    label(c, '中央エレベーター', 192, 80, 25, '#fff8ec', 600, 'center')
    const rows = [
      ['10F', 'LUCUA ダイニング・和らぎの庭'],
      ['7F', 'ノースゲート 7F 連絡通路'],
      ['5F', '時空の広場・金時計'],
      ['2F', 'アトリウム広場・中央北口'],
      ['1F', '中央北口・ルクア 1F'],
      ['B1', 'ルクア B1・北地下通道'],
      ['B2', 'バルチカ・ルクア フードホール'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 122 + i * 60
      c.fillStyle = '#4f463a'
      c.fillRect(24, y - 18, 336, 2)
      label(c, fl, 40, y + 12, 30, '#ffe3a6', 760, 'left')
      label(c, desc, 114, y + 12, 18, '#f4efe6', 540, 'left', 250)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function landingPortal(
  scene: T.Scene,
  y: number,
  floorNum: number,
  ledMat: T.Material,
) {
  const { shaft } = atriumLift
  const d = shaft.depth / 2 // 1.95 (east face at local z = +1.95 -> world x = 17.80)
  const hw = shaft.width / 2 // 1.45
  const floorCode = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'Atrium observation lift ' + floorCode
  g.position.set(atriumLift.x, y, atriumLift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const doorH = 2.24
  const jambW = 0.22

  // Full freestanding architectural tower enclosure on B2 and B1 (1F/2F/5F/7F/10F
  // sit inside the 42.6 m glass shaft built by atrium.ts).
  if (y === -6 || y === -12) {
    const h = y === -12 ? 4.35 : 4.34
    // Back (-Z) and side (±X) limestone walls with bronze corner reveals
    b.block(0, h / 2, -d + 0.14, shaft.width - 0.6, h, 0.28, limestone, stone)
    for (const s of sides) {
      b.block(s * (hw - 0.14), h / 2, -0.13, 0.28, h, shaft.depth - 0.34, limestone, stone)
      b.block(s * (hw - 0.01), h / 2, -d + 0.01, 0.08, h, 0.08, bronze, steel)
      b.block(s * (hw - 0.01), h / 2, d - 0.01, 0.08, h, 0.08, bronze, steel)
      // Side plinth + glowing top cornice
      b.block(s * (hw + 0.01), 0.12, 0, 0.04, 0.24, shaft.depth - 0.12, bronze, steel)
      b.block(s * (hw + 0.01), h - 0.14, 0, 0.04, 0.22, shaft.depth - 0.12, bronze, steel)
      b.block(s * (hw + 0.02), h - 0.27, 0, 0.03, 0.04, shaft.depth - 0.2, warm, glow)
    }
    b.block(0, 0.12, -d - 0.01, shaft.width - 0.12, 0.24, 0.04, bronze, steel)
    b.block(0, h - 0.14, -d - 0.01, shaft.width - 0.12, 0.22, 0.04, bronze, steel)
    // East front flanking piers and lintel above doorway
    for (const s of sides) {
      b.block(s * 1.02, h / 2, d - 0.14, 0.84, h, 0.28, champagne, stone)
    }
    b.block(0, doorH + (h - doorH) / 2, d - 0.14, 1.2, h - doorH - 0.01, 0.28, champagne, stone)
    // B2/B1 wayfinding plaques on north (-X) and south (+X) shaft faces
    const sideSign = umedaFaceMaterial(
      {
        jp: '中央エレベーター',
        en: y === -12 ? 'North Gate Elevators · B1–10F' : 'North Gate Elevators · B2–10F',
        floor: floorCode,
        icons: ['elevator'],
      },
      2.6,
      0.48,
      'osc',
      `Atrium lift ${floorCode} side`,
    )
    b.wall(hw + 0.032, 3.22, 0, 2.6, 0.48, pi / 2, sideSign)
    b.wall(-hw - 0.032, 3.22, 0, 2.6, 0.48, -pi / 2, sideSign)
  }

  // Portal jambs, transom, brushed stainless surround, LED hall indicator, call button panel
  for (const s of sides) {
    b.block(s * (0.6 + jambW / 2), doorH / 2, d + 0.025, jambW, doorH, 0.09, aluminum, steel)
    b.block(s * 0.59, doorH / 2, d - 0.04, 0.04, doorH, 0.14, bronze, steel)
  }
  b.block(0, doorH + 0.14, d + 0.03, 1.24 + jambW * 2, 0.28, 0.1, aluminum, steel)
  b.block(0, doorH + 0.14, d + 0.088, 0.56, 0.22, 0.026, darkFrame, steel)
  b.wall(0, doorH + 0.14, d + 0.104, 0.46, 0.18, 0, ledMat)

  // Call button column on right jamb (+X in local frame = south side)
  b.block(0.92, 1.08, d + 0.04, 0.16, 0.42, 0.05, darkFrame, steel)
  b.block(0.92, 1.15, d + 0.072, 0.06, 0.06, 0.018, 0xffe096, glow)
  b.block(0.92, 1.01, d + 0.072, 0.06, 0.06, 0.018, 0xffe096, glow)

  // OSC bilingual header plaque on B2, B1, 1F, 2F, 5F, 7F, and 10F
  const headerY = y === 39 ? 3.268 : 2.98
  const headerMat = umedaFaceMaterial(
    {
      jp: '中央エレベーター',
      en: y === 39 ? 'ELEVATORS' : 'Central Elevators · B2–10F',
      floor: floorCode,
      icons: ['elevator'],
    },
    2.54,
    0.47,
    'osc',
    `Atrium lift header ${floorCode}`,
  )
  b.block(0, headerY, d + 0.038, 2.6, 0.52, 0.07, darkFrame, steel)
  b.wall(0, headerY, d + 0.082, 2.54, 0.47, 0, headerMat)
  // Warm overhead lobby light bar inside the 5F and 7F lift alcoves
  if (y === 18 || y === 26) {
    b.block(0, 3.22, d + 0.78, 2.4, 0.06, 0.28, darkFrame, steel)
    b.block(0, 3.18, d + 0.78, 2.26, 0.03, 0.18, 0xffefd2, glow)
  }

  // On 1F (y=0), also add matching closed architectural doors for the center &
  // north shafts (local x = +3.167, +6.333 in yaw=+PI/2 -> wait: local X maps
  // to world -Z! Let's check: localPoint(x, z, +PI/2, u, 0) = (x, z - u)!)
  // So u = +3.167 -> world z = -76.50, u = +6.333 -> world z = -79.667!
  if (y === 0) {
    for (const u of [9.5 / 3, (9.5 * 2) / 3]) {
      for (const s of sides) {
        b.block(u + s * 0.305, doorH / 2, d + 0.006, 0.59, doorH, 0.032, steelDoor, steel)
        b.block(u + s * (0.62 + jambW / 2), doorH / 2, d + 0.025, jambW, doorH, 0.09, aluminum, steel)
      }
      b.block(u, doorH + 0.14, d + 0.03, 1.24 + jambW * 2, 0.28, 0.1, aluminum, steel)
      b.block(u, doorH + 0.14, d + 0.088, 0.42, 0.13, 0.03, 0xffdb90, glow)
    }
  }

  // Yellow tactile warning pad & ribbed guide strip on the east landing apron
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
  b.finish(85)

  // Animated landing door leaves sliding open from center
  const leafGeo = new T.BoxGeometry(0.584, doorH - 0.02, 0.044)
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMetal)
    mesh.position.set(0.294 * s, doorH / 2, d - 0.045)
    mesh.userData.slideClosedX = 0.294 * s
    mesh.userData.slideOpenX = 0.875 * s
    g.add(mesh)
    return mesh
  })

  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.294 + 0.581 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function observationCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'North Gate Atrium lift cabin'
  g.visible = false
  // Park at its resting shaft coordinates instead of (0,0,0) to stay separate
  // from JR/HERBIS cabin prefabs in offline matrix audits.
  g.position.set(atriumLift.x, 6, atriumLift.z)
  g.rotation.y = atriumLift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const w = 2.66 // local X
  const d = 3.56 // local Z (east door at +1.78, panoramic Atrium glass at -1.78)
  const h = 2.64
  const hd = d / 2
  const hw = w / 2

  // Floor & illuminated coffered ceiling
  b.block(0, -0.042, 0, w, 0.078, d, darkFloor, stone)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, aluminum, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, darkFrame, steel)
  for (const x of [-0.62, 0.62]) {
    for (const z of [-0.95, 0, 0.95]) {
      b.block(x, h - 0.018, z, 0.96, 0.024, 0.72, 0xfff0d2, glow)
    }
  }
  b.block(0, h - 0.02, 0, 0.16, 0.05, d - 0.12, bronze, steel)

  // Warm limestone & champagne-bronze side walls (±X) with brushed handrails
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, champagne, stone)
    b.block(s * (hw - 0.01), 0.12, 0, 0.04, 0.22, d - 0.12, bronze, steel)
    b.block(s * (hw - 0.01), h - 0.1, 0, 0.04, 0.18, d - 0.12, bronze, steel)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.25, s * (hw - 0.08), 0.92, hd - 0.35, 0.042, aluminum, steel)
    for (const z of [-1.1, 0, 1.1]) {
      b.block(s * (hw - 0.01), h / 2, z, 0.025, h - 0.44, 0.03, bronze, steel)
    }
  }

  // Panoramic west wall (-Z): evening Atrium vista behind glass + bronze mullions + handrail
  b.wall(0, h / 2, -hd - 0.02, w - 0.06, h - 0.08, 0, atriumPanorama())
  b.wall(0, h / 2, -hd + 0.02, w - 0.06, h - 0.08, 0, glassTint)
  for (const x of [-hw + 0.05, -0.58, 0.58, hw - 0.05]) {
    b.block(x, h / 2, -hd + 0.03, 0.07, h - 0.04, 0.06, bronze, steel)
  }
  b.block(0, 0.29, -hd + 0.04, w - 0.18, 0.54, 0.04, darkFrame, steel)
  b.pipe(-hw + 0.14, 0.92, -hd + 0.12, hw - 0.14, 0.92, -hd + 0.12, 0.044, aluminum, steel)

  // East door wall (+Z) flanking returns, header LED display & Car Operating Panel
  for (const s of sides) {
    b.block(s * 0.97, h / 2, hd - 0.035, 0.68, h - 0.04, 0.06, aluminum, steel)
  }
  b.block(0, 2.44, hd - 0.035, w - 0.04, 0.38, 0.07, darkFrame, steel)
  b.wall(0, 2.44, hd - 0.078, 0.52, 0.2, pi, ledMat)

  // Car Operating Panel on interior right-of-door wall (+X = south side, facing inward)
  b.block(hw - 0.02, 1.32, hd - 0.56, 0.04, 1.38, 0.46, darkFrame, steel)
  b.wall(hw - 0.046, 1.7, hd - 0.56, 0.4, 0.54, -pi / 2, cabinDirectory())
  const buttonY = (idx: number) => 0.72 + idx * 0.098
  for (let i = 0; i < atriumLift.levels.length; i++) {
    b.block(hw - 0.044, buttonY(i), hd - 0.56, 0.018, 0.056, 0.16, 0x8f949a, steel)
  }
  b.finish()

  // Live glowing destination button highlight
  const activeBtn = new T.Mesh(
    new T.BoxGeometry(0.022, 0.072, 0.172),
    new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false }),
  )
  activeBtn.visible = false
  g.add(activeBtn)

  // Inner cabin sliding doors synchronized with landing doors
  const innerGeo = new T.BoxGeometry(0.584, 2.22, 0.042)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.294 * s, 1.11, hd - 0.06)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = 0.294 + 0.581 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select: (to: number, active: boolean) => {
      const idx = atriumLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(hw - 0.048, buttonY(idx), hd - 0.56)
    },
  }
}

export function atriumLiftArt(scene: T.Scene) {
  const led = floorIndicator('2F')
  const portals = atriumLift.levels.map((y, i) => landingPortal(scene, y, atriumLift.numbers[i], led.material))
  const cabin = observationCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - atriumLift.x, p.z - atriumLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = dist < 95 && Math.abs(p.y - y) < 5.2
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) return
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(atriumLift.x, ride.y, atriumLift.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}

export { atriumLiftZ }
