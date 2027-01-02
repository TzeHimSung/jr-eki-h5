import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { ARCH_GLASS_COLOR } from '../station/portalKit.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { kitteLift, kitteSunkenLift } from './kitteLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const travertine = 0xe3dcd0
const bronze = 0x50433d
const darkBronze = 0x2e2724
const champagneBronze = 0x9b8467
const brass = 0xc5a26b
const matteBlack = 0x1e2024
const idleParkY = 34.0

const doorMetal = new T.MeshStandardMaterial({
  color: champagneBronze,
  roughness: 0.32,
  metalness: 0.78,
  emissive: 0x2a231b,
  emissiveIntensity: 0.24,
  side: T.FrontSide,
})

function floorDisplay(initial: string, darkBg = '#1c1816', border = '#b49260') {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = darkBg
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = border
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffcf78'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 64, '#fff1cf', 740, 'center', 150)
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

// Fujitec MF1 champagne-bronze diamond-etched cabin wall texture
function diamondEtchedBronze() {
  const map = canvas(256, 512, (c) => {
    const grad = c.createLinearGradient(0, 0, 256, 512)
    grad.addColorStop(0, '#9c8360')
    grad.addColorStop(0.5, '#866e4e')
    grad.addColorStop(1, '#715b3e')
    c.fillStyle = grad
    c.fillRect(0, 0, 256, 512)
    c.strokeStyle = 'rgba(54, 41, 26, 0.55)'
    c.lineWidth = 2
    const stepX = 64
    const stepY = 48
    for (let row = -1; row < 12; row++) {
      for (let col = -1; col < 5; col++) {
        const cx = col * stepX + (row % 2 === 0 ? 0 : stepX / 2)
        const cy = row * stepY
        for (const s of [1, 0.68, 0.36]) {
          const rx = (stepX * 0.44) * s
          const ry = (stepY * 0.44) * s
          c.beginPath()
          c.moveTo(cx, cy - ry)
          c.lineTo(cx + rx, cy)
          c.lineTo(cx, cy + ry)
          c.lineTo(cx - rx, cy)
          c.closePath()
          c.stroke()
        }
      }
    }
  })
  const mat = new T.MeshStandardMaterial({
    name: 'KITTE MF1 Champagne Bronze Diamond Etched',
    map,
    roughness: 0.34,
    metalness: 0.72,
    emissive: 0x261e14,
    emissiveIntensity: 0.22,
    side: T.FrontSide,
  })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function cabinDirectory() {
  const map = canvas(384, 640, (c) => {
    c.fillStyle = '#1d1917'
    c.fillRect(0, 0, 384, 640)
    c.fillStyle = '#c5a26b'
    c.fillRect(0, 0, 384, 8)
    label(c, 'KITTE OSAKA', 192, 42, 28, '#e8d0a3', 720, 'center')
    label(c, 'エレベーター · B1–6F', 192, 74, 21, '#fff7ea', 600, 'center')
    const rows = [
      ['6F', 'SkyシアターMBS · GiGO'],
      ['5F', 'プレミアムダイニング'],
      ['4F', 'レストラン · AxCROSS'],
      ['3F', '日本の銘品・クラフト'],
      ['2F', 'Feel JAPAN Journey'],
      ['1F', 'アトリウム・中央郵便局'],
      ['B1', 'うめよこ・ガーデンアベニュー'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 122 + i * 70
      c.fillStyle = '#53463c'
      c.fillRect(24, y - 20, 336, 2)
      label(c, fl, 38, y + 12, 30, '#ffd98a', 760, 'left')
      label(c, desc, 108, y + 12, 19, '#f5efe6', 540, 'left', 252)
    }
  })
  const mat = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function sunkenCabinDirectory() {
  const map = canvas(384, 384, (c) => {
    c.fillStyle = '#171a1e'
    c.fillRect(0, 0, 384, 384)
    c.fillStyle = '#c5a26b'
    c.fillRect(0, 0, 384, 8)
    label(c, 'KITTE OSAKA', 192, 42, 26, '#e8d0a3', 720, 'center')
    label(c, 'サンクンガーデン 展望EV', 192, 74, 20, '#fff7ea', 600, 'center')
    const rows = [
      ['2F', '2F 歩行者デッキ・南口連絡'],
      ['1F', '1F コロネード・郵便局'],
      ['B1', 'サンクンガーデン・うめよこ'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 136 + i * 78
      c.fillStyle = '#3d4149'
      c.fillRect(24, y - 20, 336, 2)
      label(c, fl, 38, y + 14, 34, '#ffd98a', 760, 'left')
      label(c, desc, 112, y + 14, 19, '#f5efe6', 540, 'left', 248)
    }
  })
  const mat = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

// Warm dusk Sunken Garden & Nishi-Umeda panorama rendered on cabinLayer behind
// the panoramic glass cabin panes while riding between B1, 1F, and 2F.
function sunkenGardenPanorama() {
  const map = canvas(512, 512, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#0e192d')
    sky.addColorStop(0.32, '#1d2d45')
    sky.addColorStop(0.62, '#3a332b')
    sky.addColorStop(1, '#26201b')
    c.fillStyle = sky
    c.fillRect(0, 0, 512, 512)
    // Evening Nishi-Umeda skyline silhouettes with warm office window rows
    for (const [bx, bw, bh] of [
      [24, 72, 230],
      [112, 86, 280],
      [216, 68, 210],
      [314, 92, 260],
      [424, 68, 220],
    ] as const) {
      c.fillStyle = '#182436'
      c.fillRect(bx, 280 - bh, bw, bh)
      c.fillStyle = 'rgba(255, 226, 168, 0.42)'
      for (let wy = 290 - bh; wy < 268; wy += 16) {
        for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
          if ((wx + wy) % 3 !== 0) c.fillRect(wx, wy, 8, 6)
        }
      }
    }
    // Warm-lit KITTE travertine colonnade mega-pillars and glowing Sunken Garden floor
    for (const px of [64, 240, 416]) {
      c.fillStyle = '#cfc2ad'
      c.fillRect(px, 140, 32, 340)
      const uplight = c.createRadialGradient(px + 16, 470, 6, px + 16, 440, 72)
      uplight.addColorStop(0, 'rgba(255, 228, 164, 0.78)')
      uplight.addColorStop(1, 'rgba(255, 200, 120, 0)')
      c.fillStyle = uplight
      c.fillRect(px - 40, 360, 112, 130)
    }
    c.fillStyle = '#3f352c'
    c.fillRect(0, 360, 512, 18)
    c.fillStyle = '#ffd996'
    c.fillRect(0, 376, 512, 4)
    const gardenGlow = c.createRadialGradient(256, 468, 20, 256, 468, 240)
    gardenGlow.addColorStop(0, 'rgba(255, 224, 164, 0.45)')
    gardenGlow.addColorStop(1, 'rgba(30, 24, 20, 0)')
    c.fillStyle = gardenGlow
    c.fillRect(0, 380, 512, 132)
  })
  const mat = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    mat.dispose()
  })
  return mat
}

function landingPortal(
  scene: T.Scene,
  y: number,
  floorNum: number,
  ledMat: T.Material,
  doorGeos: { tall: T.BoxGeometry; compact: T.BoxGeometry },
) {
  const { shaft } = kitteLift
  const d = shaft.depth / 2 // 1.68 -> local +1.68 = world x -233.12
  const hw = shaft.width / 2 // 1.42
  const code = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'KITTE Osaka lift ' + code
  g.position.set(kitteLift.x, y, kitteLift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const jr = jrPbr()
  const isCompactUpper = y === 18 || y === 22
  const doorH = isCompactUpper ? 2.34 : 2.42
  const doorHalf = 0.86

  // Build freestanding travertine & champagne-bronze shaft enclosure on B1, 2F–6F
  // (1F sits cleanly inside the carved bronze core at (-236, 99) in kitte.ts).
  // Heights align strictly to B1 (-2.04), 2F (11.61), 3F (17.75), 4F (21.87), 5F (25.74) & 6F (31.71) ceilings.
  if (y !== 0) {
    const h = y === -6 ? 3.96 : y === 6 ? 5.61 : y === 12 ? 5.75 : y === 18 ? 3.87 : y === 22 ? 3.74 : 5.71
    // Back (-Z) and side (±X) travertine panels with bronze corner pilasters
    b.block(0, h / 2, -d + 0.14, shaft.width - 0.56, h, 0.26, 0xf2ebe0, pbr.travertine)
    for (const s of sides) {
      b.block(s * (hw - 0.14), h / 2, 0, 0.26, h, shaft.depth - 0.54, 0xf2ebe0, pbr.travertine)
      b.block(s * (hw - 0.01), h / 2, -d + 0.02, 0.08, h - 0.02, 0.08, bronze, steel)
      b.block(s * (hw - 0.01), h / 2, d - 0.02, 0.08, h - 0.02, 0.08, bronze, steel)
      b.block(s * (hw + 0.01), 0.13, 0, 0.04, 0.22, shaft.depth - 0.14, darkBronze, steel)
      b.block(s * (hw + 0.01), h - 0.14, 0, 0.04, 0.2, shaft.depth - 0.14, bronze, steel)
      b.block(s * (hw + 0.02), h - 0.26, 0, 0.03, 0.04, shaft.depth - 0.22, warm, glow)
    }
    // Front (+Z) flanking piers & header above the sliding doorway
    const pierW = hw - doorHalf - 0.04
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, d - 0.13, pierW, h, 0.24, 0xeae2d4, pbr.champagneLimestone)
    }
    b.block(0, doorH + (h - doorH) / 2, d - 0.13, doorHalf * 2, h - doorH - 0.02, 0.24, 0xeae2d4, pbr.champagneLimestone)
    // Side directional signs on north (+X) and south (-X) shaft cheeks
    const sideSignY = isCompactUpper ? 3.08 : 3.32
    const sideSignH = isCompactUpper ? 0.44 : 0.46
    const sideSign = umedaFaceMaterial(
      { jp: 'エレベーター', en: 'KITTE Elevators · B1–6F', floor: code, icons: ['elevator'] },
      2.4,
      sideSignH,
      'kitte',
      `KITTE lift side ${code}`,
    )
    b.wall(hw + 0.034, sideSignY, 0, 2.4, sideSignH, pi / 2, sideSign)
    b.wall(-hw - 0.034, sideSignY, 0, 2.4, sideSignH, -pi / 2, sideSign)
  }

  // Champagne-bronze & brass MF1-style portal surround, live LED indicator, and call buttons.
  // On 1F (y = 0), project the portal trim cleanly proud of the existing bronze core east face.
  const face = y === 0 ? d + 0.085 : d
  for (const s of sides) {
    b.block(s * (doorHalf + 0.11), doorH / 2 + 0.01, face + 0.025, 0.22, doorH, 0.09, bronze, steel)
    b.block(s * (doorHalf + 0.005), doorH / 2 + 0.01, face + 0.025, 0.03, doorH, 0.11, brass, steel)
  }
  b.block(0, doorH + 0.16, face + 0.03, doorHalf * 2 + 0.44, 0.3, 0.1, bronze, steel)
  b.block(0, doorH + 0.16, face + 0.088, 0.54, 0.22, 0.026, darkBronze, steel)
  b.wall(0, doorH + 0.16, face + 0.105, 0.45, 0.18, 0, ledMat)

  // Call button column on right jamb (+X)
  b.block(doorHalf + 0.34, 1.12, face + 0.04, 0.16, 0.44, 0.055, darkBronze, steel)
  b.block(doorHalf + 0.34, 1.2, face + 0.074, 0.062, 0.062, 0.018, 0xffe096, glow)
  b.block(doorHalf + 0.34, 1.04, face + 0.074, 0.062, 0.062, 0.018, 0xffe096, glow)

  // KITTE bilingual header plaque (fitted cleanly inside 3.82 m on 4F/5F and 5.62 m on 6F)
  const headerY = isCompactUpper ? 3.06 : 3.16
  const headerH = isCompactUpper ? 0.44 : 0.5
  const headerMat = umedaFaceMaterial(
    {
      jp: 'エレベーター',
      en: 'KITTE Osaka Elevators · B1–6F',
      floor: code,
      icons: ['elevator'],
    },
    2.64,
    headerH,
    'kitte',
    `KITTE lift header ${code}`,
  )
  b.block(0, headerY, face + 0.04, 2.7, headerH + 0.05, 0.07, darkBronze, steel)
  b.wall(0, headerY, face + 0.084, 2.64, headerH, 0, headerMat)

  // Yellow tactile warning pad & ribbed guide strip on east landing apron
  const padZ = d + shaft.approach
  b.block(0, 0.015, padZ, 1.6, 0.024, 0.42, 0xffffff, jr.tactilePbr)
  for (let i = -8; i <= 8; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.033, padZ + j * 0.078, 0.03, 0.014, 0.03, 0xffffff, jr.tactilePbr)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, d + shaft.approach / 2, 0.032, 0.02, shaft.approach - 0.4, 0xffffff, jr.tactilePbr)
  }
  b.finish(86)

  // Animated champagne-bronze landing door leaves sliding cleanly behind jambs
  const leafGeo = isCompactUpper ? doorGeos.compact : doorGeos.tall
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMetal)
    mesh.position.set(0.422 * s, doorH / 2 + 0.01, d - 0.045)
    mesh.userData.slideClosedX = 0.422 * s
    mesh.userData.slideOpenX = 1.18 * s
    g.add(mesh)
    return mesh
  })

  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.422 + 0.758 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function kitteCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'KITTE Osaka lift cabin'
  g.visible = false
  // Park strictly above 6F (y in [26, 32]) when idle for zero coplanar conflicts
  g.position.set(kitteLift.x, idleParkY, kitteLift.z)
  g.rotation.y = kitteLift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const jr = jrPbr()
  const etchedMat = diamondEtchedBronze()
  const w = 2.48,
    d = 3.04,
    h = 2.66,
    hw = w / 2,
    hd = d / 2

  // Warm terrazzo floor, brass sill, and full-luminous MF1 ceiling panel
  b.block(0, -0.042, 0, w, 0.078, d, 0x6a625c, jr.flamedGranite)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, brass, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, darkBronze, steel)
  for (const x of [-0.54, 0.54]) {
    for (const z of [-0.82, 0, 0.82]) {
      b.block(x, h - 0.018, z, 0.92, 0.024, 0.68, 0xfff3da, glow)
    }
  }
  b.block(0, h - 0.02, 0, 0.14, 0.048, d - 0.14, bronze, steel)

  // Champagne-bronze diamond-etched side walls (Fujitec MF1 aesthetic) & brass handrails
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, champagneBronze, steel)
    b.wall(s * (hw - 0.008), h / 2, -0.22, d - 0.96, h - 0.12, -s * (pi / 2), etchedMat)
    b.block(s * (hw - 0.01), 0.12, 0, 0.03, 0.22, d - 0.16, 0xb68d6c, pbr.walnut)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.24, s * (hw - 0.08), 0.92, hd - 0.34, 0.042, brass, steel)
  }
  // Rear wall with champagne-bronze panels, brushed mirror & safety bar
  b.block(0, h / 2, -hd - 0.03, w - 0.04, h - 0.02, 0.06, 0xeae2d4, pbr.champagneLimestone)
  b.block(0, 1.56, -hd + 0.015, 1.48, 1.38, 0.03, 0x8ea0aa, steel)
  b.pipe(-hw + 0.16, 0.92, -hd + 0.1, hw - 0.16, 0.92, -hd + 0.1, 0.042, brass, steel)

  // Front door wall returns (stopping cleanly below header at y = 2.38), LED display & 7-floor COP
  for (const s of sides) {
    b.block(s * 1.04, 1.19, hd - 0.035, 0.38, 2.38, 0.06, champagneBronze, steel)
  }
  b.block(0, 2.52, hd - 0.035, w - 0.04, 0.24, 0.07, darkBronze, steel)
  b.wall(0, 2.52, hd - 0.078, 0.48, 0.18, pi, ledMat)

  b.block(hw - 0.02, 1.34, hd - 0.52, 0.04, 1.42, 0.46, darkBronze, steel)
  b.wall(hw - 0.046, 1.72, hd - 0.52, 0.38, 0.62, -pi / 2, cabinDirectory())
  const buttonY = (idx: number) => 0.72 + idx * 0.086
  for (let i = 0; i < kitteLift.levels.length; i++) {
    b.block(hw - 0.044, buttonY(i), hd - 0.52, 0.018, 0.056, 0.16, 0x8f949a, steel)
  }
  b.finish()

  const activeBtnGeo = new T.BoxGeometry(0.022, 0.064, 0.172)
  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffd56a, side: T.FrontSide, toneMapped: false })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.visible = false
  g.add(activeBtn)

  const innerGeo = new T.BoxGeometry(0.84, 2.34, 0.04)
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
    innerGeo.dispose()
  })
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.422 * s, 1.18, hd - 0.06)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = 0.422 + 0.758 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select: (to: number, active: boolean) => {
      const idx = kitteLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(hw - 0.048, buttonY(idx), hd - 0.52)
    },
  }
}

// ----------------------------------------------------------------------------
// 54th Interactive Lift: SE Sunken Garden Matte-Black Glass Panoramic Lift
// (B1 <-> 1F <-> 2F, x = -199.5, z = 105.0, yaw = Math.PI opening north -Z)
// ----------------------------------------------------------------------------

function buildSunkenShaftAndDeck(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const { x: sx, z: sz, shaft } = kitteSunkenLift
  const hw = shaft.width / 2 // 1.25
  const hd = shaft.depth / 2 // 1.30

  // 1. Full-height matte-black steel-framed transparent glass shaft (y in [-6, 11.8])
  const shaftGroup = new T.Group()
  shaftGroup.name = 'KITTE Sunken Garden glass shaft'
  shaftGroup.position.set(sx, 0, sz)
  shaftGroup.rotation.y = shaft.yaw
  scene.add(shaftGroup)

  const b = new Batch(shaftGroup)
  const y0 = -6.0
  const yColTop = 11.56
  const fullH = yColTop - y0 // 17.56 m
  const fullMid = (y0 + yColTop) / 2 // 2.78 m

  // 4 matte-black structural corner columns (stopping cleanly below top collar at y = 11.56)
  for (const cx of [-hw + 0.07, hw - 0.07]) {
    for (const cz of [-hd + 0.07, hd - 0.07]) {
      b.block(cx, fullMid, cz, 0.14, fullH, 0.14, matteBlack, pbr.darkCharcoalFrame)
    }
  }
  // Intermediate vertical mullions on west (+X), east (-X) and south (-Z) glass faces
  for (const s of sides) {
    b.block(s * (hw - 0.045), fullMid, 0, 0.06, fullH - 0.2, 0.07, matteBlack, pbr.darkCharcoalFrame)
  }
  b.block(0, fullMid, -hd + 0.045, 0.07, fullH - 0.2, 0.06, matteBlack, pbr.darkCharcoalFrame)

  // Horizontal matte-black floor-belt spandrels & top perimeter collar (disjoint Y from columns & cap;
  // omit front +Z bar at B1 floor level y = -5.94 so the B1 doorway threshold stays flush & clear).
  for (const [by, bh] of [
    [-5.94, 0.1],
    [-0.1, 0.34],
    [5.9, 0.34],
    [11.68, 0.22],
  ] as const) {
    for (const cz of by < -5 ? [-hd + 0.06] : [-hd + 0.06, hd - 0.06]) {
      b.block(0, by, cz, shaft.width - 0.28, bh, 0.12, matteBlack, pbr.darkCharcoalFrame)
    }
    for (const cx of [-hw + 0.06, hw - 0.06]) {
      b.block(cx, by, 0, 0.12, bh, shaft.depth - 0.28, matteBlack, pbr.darkCharcoalFrame)
    }
  }
  // Recessed matte-black roof lid strictly inside collar + warm crown wash (top = 11.75 < 3F soffit)
  b.block(0, 11.68, 0, shaft.width - 0.28, 0.14, shaft.depth - 0.28, matteBlack, pbr.darkCharcoalFrame)
  b.block(0, 11.58, 0, shaft.width - 0.52, 0.04, shaft.depth - 0.52, 0xffebc6, glow)

  // Visible elevator steel guide rails along interior rear (-Z) wall
  for (const gx of [-0.62, 0.62]) {
    b.block(gx, fullMid, -hd + 0.2, 0.06, fullH - 0.3, 0.08, 0x3b3f46, steel)
  }

  // Full-height transparent FrontSide glazing on west (+X), east (-X), south (-Z), and front transoms
  for (const [gy0, gy1] of [
    [-5.86, -0.29],
    [0.09, 5.71],
    [6.09, 11.54],
  ] as const) {
    const gh = gy1 - gy0
    const gcy = (gy0 + gy1) / 2
    for (const s of sides) {
      b.block(s * (hw - 0.05), gcy, 0, 0.04, gh, shaft.depth - 0.3, ARCH_GLASS_COLOR, pbr.clearGlass)
    }
    b.block(0, gcy, -hd + 0.05, shaft.width - 0.3, gh, 0.04, ARCH_GLASS_COLOR, pbr.clearGlass)
  }
  // Front (+Z) glazed transoms above each landing doorway (door top + header ~ +3.32)
  for (const [fy, ty1] of [
    [-6, -0.29],
    [0, 5.71],
    [6, 11.54],
  ] as const) {
    const ty0 = fy + 3.34
    const th = ty1 - ty0
    if (th > 0.2) {
      b.block(0, ty0 + th / 2, hd - 0.05, shaft.width - 0.3, th, 0.04, ARCH_GLASS_COLOR, pbr.clearGlass)
    }
  }
  b.finish(125)

  // 2. 2F SE Balcony Bridge Deck slab underside & slim FrontSide perimeter glass guardrails
  // (strictly disjoint from South Gate skyway deck [-198.66, -193.66] x [98.095, 104.315]).
  const deckGroup = new T.Group()
  deckGroup.name = 'KITTE Sunken Garden 2F deck'
  scene.add(deckGroup)
  const db = new Batch(deckGroup)

  // Travertine underside deck aprons at y in [5.52, 5.92]
  db.block(-200.83, 5.72, 102.5, 4.3, 0.4, 9.36, travertine, pbr.travertine)
  db.block(-196.85, 5.72, 105.76, 3.66, 0.4, 2.84, travertine, pbr.travertine)
  // Proud bronze edge beams & under-deck glow strips (strictly outside travertine y/x/z planes)
  db.block(-199.04, 5.69, 107.23, 7.84, 0.26, 0.06, bronze, steel)
  db.block(-199.04, 5.53, 107.23, 7.72, 0.04, 0.05, warm, glow)
  db.block(-194.97, 5.69, 105.76, 0.06, 0.26, 2.76, bronze, steel)
  db.block(-194.97, 5.53, 105.76, 0.05, 0.04, 2.68, warm, glow)

  // Corner newel posts framing the 2F SE balcony edges cleanly without overlapping rails
  for (const [px, pz] of [
    [-202.9, 107.14],
    [-195.06, 107.14],
    [-202.9, 98.18],
    [-195.06, 104.56],
  ] as const) {
    db.block(px, 6.56, pz, 0.08, 1.12, 0.08, matteBlack, pbr.darkCharcoalFrame)
  }

  const addGlassGuard = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const angle = Math.atan2(z0 - z1, x1 - x0)
    const mx = (x0 + x1) / 2,
      mz = (z0 + z1) / 2
    db.block(mx, 6.06, mz, len, 0.12, 0.07, matteBlack, pbr.darkCharcoalFrame, angle)
    db.block(mx, 6.59, mz, len - 0.04, 0.91, 0.04, ARCH_GLASS_COLOR, pbr.clearGlass, angle)
    db.block(mx, 7.09, mz, len, 0.06, 0.07, matteBlack, pbr.darkCharcoalFrame, angle)
    const posts = Math.max(2, Math.ceil(len / 1.95))
    for (let i = 1; i < posts; i++) {
      const f = i / posts
      db.block(
        x0 + (x1 - x0) * f,
        6.59,
        z0 + (z1 - z0) * f,
        0.05,
        0.93,
        0.06,
        matteBlack,
        pbr.darkCharcoalFrame,
        angle,
      )
    }
  }
  // South balcony edge overlooking Sunken Garden (strictly between corner posts)
  addGlassGuard(-202.84, 107.14, -195.12, 107.14)
  // East balcony edge strictly south of the 2F South Gate skyway opening (z <= 104.52 stays open!)
  addGlassGuard(-195.06, 104.62, -195.06, 107.08)
  // West edge flush inside KITTE 2F curtain wall (offset 0.10 m east of x = -203.0)
  addGlassGuard(-202.9, 98.24, -202.9, 107.08)
  db.finish(125)

  return { shaftGroup, deckGroup }
}

function sunkenLandingPortal(
  scene: T.Scene,
  y: number,
  floorNum: number,
  ledMat: T.Material,
  doorAssets: {
    frameVert: T.BoxGeometry
    frameHoriz: T.BoxGeometry
    paneGeo: T.BoxGeometry
    frameMat: T.Material
    glassMat: T.Material
  },
) {
  const { shaft } = kitteSunkenLift
  const hd = shaft.depth / 2 // 1.30
  const hw = shaft.width / 2 // 1.25
  const code = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'KITTE Sunken Garden lift ' + code
  g.position.set(kitteSunkenLift.x, y, kitteSunkenLift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const doorH = 2.36
  const doorHalf = 0.82

  // Matte-black steel doorway jambs & slim transom framing the glass-inset sliding doors
  for (const s of sides) {
    const pierW = hw - doorHalf - 0.14
    if (pierW > 0.04) {
      b.block(s * (doorHalf + pierW / 2 + 0.06), doorH / 2 + 0.01, hd - 0.06, pierW, doorH, 0.08, matteBlack, pbr.darkCharcoalFrame)
    }
    b.block(s * (doorHalf + 0.06), doorH / 2 + 0.01, hd + 0.015, 0.12, doorH, 0.09, matteBlack, pbr.darkCharcoalFrame)
  }
  b.block(0, doorH + 0.15, hd + 0.015, doorHalf * 2 + 0.26, 0.28, 0.1, matteBlack, pbr.darkCharcoalFrame)
  b.block(0, doorH + 0.15, hd + 0.072, 0.5, 0.2, 0.024, darkBronze, steel)
  b.wall(0, doorH + 0.15, hd + 0.088, 0.42, 0.16, 0, ledMat)

  // Illuminated call button panel on right jamb (+X local)
  b.block(doorHalf + 0.22, 1.12, hd + 0.025, 0.14, 0.4, 0.05, matteBlack, pbr.darkCharcoalFrame)
  b.block(doorHalf + 0.22, 1.19, hd + 0.056, 0.055, 0.055, 0.016, 0xffe096, glow)
  b.block(doorHalf + 0.22, 1.05, hd + 0.056, 0.055, 0.055, 0.016, 0xffe096, glow)

  // Bilingual KITTE Sunken Garden elevator header plaque
  const headerY = 3.04
  const headerMat = umedaFaceMaterial(
    {
      jp: 'サンクンガーデン 展望EV',
      en: 'Sunken Garden Lift · B1–2F',
      floor: code,
      icons: ['elevator'],
    },
    2.24,
    0.44,
    'kitte',
    `KITTE Sunken Lift header ${code}`,
  )
  b.block(0, headerY, hd + 0.025, 2.3, 0.48, 0.06, matteBlack, pbr.darkCharcoalFrame)
  b.wall(0, headerY, hd + 0.062, 2.24, 0.44, 0, headerMat)

  // Yellow tactile warning pad & ribbed guide strip on north landing apron
  const jr = jrPbr()
  const padZ = hd + shaft.approach
  b.block(0, 0.015, padZ, 1.5, 0.024, 0.4, 0xffffff, jr.tactilePbr)
  for (let i = -7; i <= 7; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.033, padZ + j * 0.078, 0.03, 0.014, 0.03, 0xffffff, jr.tactilePbr)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, hd + shaft.approach / 2, 0.032, 0.02, shaft.approach - 0.38, 0xffffff, jr.tactilePbr)
  }
  b.finish(95)

  // Animated glass-inset sliding door leaves (matte-black steel frame + transparent FrontSide glass)
  const leaves = sides.map((s) => {
    const leaf = new T.Group()
    leaf.position.set(0.405 * s, doorH / 2 + 0.01, hd - 0.055)
    leaf.userData.slideClosedX = 0.405 * s
    leaf.userData.slideOpenX = 1.12 * s
    const pane = new T.Mesh(doorAssets.paneGeo, doorAssets.glassMat)
    leaf.add(pane)
    for (const sx of [-0.365, 0.365]) {
      const stile = new T.Mesh(doorAssets.frameVert, doorAssets.frameMat)
      stile.position.x = sx
      leaf.add(stile)
    }
    for (const sy of [-1.07, 1.07]) {
      const rail = new T.Mesh(doorAssets.frameHoriz, doorAssets.frameMat)
      rail.position.y = sy
      leaf.add(rail)
    }
    g.add(leaf)
    return leaf
  })

  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.405 + 0.715 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function sunkenCabin(
  scene: T.Scene,
  ledMat: T.Material,
  doorAssets: {
    frameVert: T.BoxGeometry
    frameHoriz: T.BoxGeometry
    paneGeo: T.BoxGeometry
    frameMat: T.Material
    glassMat: T.Material
  },
) {
  const pbr = oscRetailPbr()
  const g = new T.Group()
  g.name = 'KITTE Sunken Garden lift cabin'
  g.visible = false
  g.position.set(kitteSunkenLift.x, idleParkY, kitteSunkenLift.z)
  g.rotation.y = kitteSunkenLift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const panorama = sunkenGardenPanorama()
  const w = 2.16,
    d = 2.24,
    h = 2.54,
    hw = w / 2,
    hd = d / 2

  // Dark granite floor, brass threshold sill & warm luminous ceiling canopy
  b.block(0, -0.04, 0, w, 0.075, d, 0x6a625c, jrPbr().flamedGranite)
  b.block(0, 0.014, hd - 0.07, w - 0.08, 0.018, 0.14, brass, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, matteBlack, pbr.darkCharcoalFrame)
  b.block(0, h - 0.018, 0, w - 0.34, 0.024, d - 0.36, 0xfff2d8, glow)

  // Matte-black corner posts + brushed-bronze waist bands & handrails
  for (const cx of [-hw + 0.05, hw - 0.05]) {
    for (const cz of [-hd + 0.05, hd - 0.05]) {
      b.block(cx, h / 2, cz, 0.1, h - 0.02, 0.1, matteBlack, pbr.darkCharcoalFrame)
    }
  }
  // Panoramic dusk Sunken Garden vista behind clear FrontSide glass on rear (-Z) and sides (±X)
  b.wall(0, h / 2, -hd - 0.025, w - 0.16, h - 0.16, 0, panorama)
  b.block(0, h / 2, -hd + 0.02, w - 0.2, h - 0.18, 0.025, ARCH_GLASS_COLOR, pbr.clearGlass)
  b.block(0, 0.34, -hd + 0.038, w - 0.22, 0.62, 0.036, bronze, steel)
  b.pipe(-hw + 0.14, 0.92, -hd + 0.11, hw - 0.14, 0.92, -hd + 0.11, 0.04, brass, steel)

  for (const s of sides) {
    b.wall(s * (hw + 0.025), h / 2, 0, d - 0.16, h - 0.16, -s * (pi / 2), panorama)
    b.block(s * (hw - 0.02), h / 2, 0, 0.025, h - 0.18, d - 0.2, ARCH_GLASS_COLOR, pbr.clearGlass)
    b.block(s * (hw - 0.038), 0.34, 0, 0.036, 0.62, d - 0.22, bronze, steel)
    b.pipe(s * (hw - 0.1), 0.92, -hd + 0.2, s * (hw - 0.1), 0.92, hd - 0.28, 0.04, brass, steel)
  }

  // Front doorway returns (strictly between corner posts & below header), LED & 3-stop COP
  for (const s of sides) {
    b.block(s * 0.89, 1.15, hd - 0.035, 0.16, 2.3, 0.06, matteBlack, pbr.darkCharcoalFrame)
  }
  b.block(0, 2.41, hd - 0.035, w - 0.22, 0.2, 0.07, matteBlack, pbr.darkCharcoalFrame)
  b.wall(0, 2.41, hd - 0.078, 0.44, 0.16, pi, ledMat)

  b.block(hw - 0.04, 1.32, hd - 0.46, 0.04, 1.18, 0.42, matteBlack, pbr.darkCharcoalFrame)
  b.wall(hw - 0.066, 1.58, hd - 0.46, 0.36, 0.4, -pi / 2, sunkenCabinDirectory())
  const buttonY = (idx: number) => 0.86 + idx * 0.12
  for (let i = 0; i < kitteSunkenLift.levels.length; i++) {
    b.block(hw - 0.064, buttonY(i), hd - 0.46, 0.018, 0.066, 0.15, 0x8f949a, steel)
  }
  b.finish()

  const activeBtnGeo = new T.BoxGeometry(0.022, 0.074, 0.162)
  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffd56a, side: T.FrontSide, toneMapped: false })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.visible = false
  g.add(activeBtn)
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
  })

  const innerDoors = sides.map((s) => {
    const leaf = new T.Group()
    leaf.position.set(0.405 * s, 1.18, hd - 0.06)
    const pane = new T.Mesh(doorAssets.paneGeo, doorAssets.glassMat)
    leaf.add(pane)
    for (const sx of [-0.365, 0.365]) {
      const stile = new T.Mesh(doorAssets.frameVert, doorAssets.frameMat)
      stile.position.x = sx
      leaf.add(stile)
    }
    for (const sy of [-1.07, 1.07]) {
      const rail = new T.Mesh(doorAssets.frameHoriz, doorAssets.frameMat)
      rail.position.y = sy
      leaf.add(rail)
    }
    g.add(leaf)
    return leaf
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = 0.405 + 0.715 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select: (to: number, active: boolean) => {
      const idx = kitteSunkenLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) activeBtn.position.set(hw - 0.068, buttonY(idx), hd - 0.46)
    },
  }
}

export function kitteLiftArt(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const led = floorDisplay('1F')
  const doorGeos = {
    tall: new T.BoxGeometry(0.84, 2.4, 0.044),
    compact: new T.BoxGeometry(0.84, 2.32, 0.044),
  }
  const sunkenDoorAssets = {
    frameVert: new T.BoxGeometry(0.075, 2.32, 0.044),
    frameHoriz: new T.BoxGeometry(0.66, 0.16, 0.044),
    paneGeo: new T.BoxGeometry(0.66, 1.98, 0.022),
    frameMat: pbr.darkCharcoalFrame,
    glassMat: pbr.clearGlass,
  }
  onResetArt(() => {
    doorGeos.tall.dispose()
    doorGeos.compact.dispose()
    sunkenDoorAssets.frameVert.dispose()
    sunkenDoorAssets.frameHoriz.dispose()
    sunkenDoorAssets.paneGeo.dispose()
  })

  const portals = kitteLift.levels.map((y, i) =>
    landingPortal(scene, y, kitteLift.numbers[i], led.material, doorGeos),
  )
  const cabin = kitteCabin(scene, led.material)

  const sunkenLed = floorDisplay('B1', '#16181c', '#c5a26b')
  const { shaftGroup, deckGroup } = buildSunkenShaftAndDeck(scene)
  const sunkenPortals = kitteSunkenLift.levels.map((y, i) =>
    sunkenLandingPortal(scene, y, kitteSunkenLift.numbers[i], sunkenLed.material, sunkenDoorAssets),
  )
  const sunkenCar = sunkenCabin(scene, sunkenLed.material, sunkenDoorAssets)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    // 1. Main KITTE commercial lift (B1-6F)
    const mainRide = ride?.lift === kitteLift ? ride : undefined
    const dist = Math.hypot(p.x - kitteLift.x, p.z - kitteLift.z)
    const docked = mainRide && (mainRide.y === mainRide.from || mainRide.y === mainRide.to)
    const open = docked ? mainRide.open : 0

    for (const { g, y, slide } of portals) {
      g.visible =
        (dist < 95 && Math.abs(p.y - y) < 4.6) ||
        (!!mainRide && (mainRide.from === y || mainRide.to === y))
      slide(docked && mainRide.y === y ? open : 0)
    }

    cabin.g.visible = !!mainRide
    if (mainRide) {
      const dir: -1 | 0 | 1 = mainRide.moving ? (mainRide.to > mainRide.from ? 1 : -1) : 0
      led.draw(liftFloor(mainRide.floor), dir)
      cabin.g.position.set(kitteLift.x, mainRide.y, kitteLift.z)
      cabin.slide(open)
      cabin.select(mainRide.to, mainRide.y !== mainRide.to)
    } else {
      cabin.g.position.set(kitteLift.x, idleParkY, kitteLift.z)
      cabin.slide(0)
      if (dist < 65) {
        const nearest = kitteLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(kitteLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(kitteLift.numbers[nearest]), 0)
      }
    }

    // 2. 54th Lift: SE Sunken Garden Glass Panoramic Lift (B1-2F)
    const sunkenRide = ride?.lift === kitteSunkenLift ? ride : undefined
    const sDist = Math.hypot(p.x - kitteSunkenLift.x, p.z - kitteSunkenLift.z)
    const sNear = sDist < 130 && p.y >= -8 && p.y <= 16
    shaftGroup.visible = sNear || !!sunkenRide
    deckGroup.visible = sNear || !!sunkenRide

    const sDocked = sunkenRide && (sunkenRide.y === sunkenRide.from || sunkenRide.y === sunkenRide.to)
    const sOpen = sDocked ? sunkenRide.open : 0

    for (const { g, y, slide } of sunkenPortals) {
      g.visible =
        (sDist < 95 && Math.abs(p.y - y) < 5.2) ||
        (!!sunkenRide && (sunkenRide.from === y || sunkenRide.to === y))
      slide(sDocked && sunkenRide.y === y ? sOpen : 0)
    }

    sunkenCar.g.visible = !!sunkenRide
    if (sunkenRide) {
      const dir: -1 | 0 | 1 = sunkenRide.moving ? (sunkenRide.to > sunkenRide.from ? 1 : -1) : 0
      sunkenLed.draw(liftFloor(sunkenRide.floor), dir)
      sunkenCar.g.position.set(kitteSunkenLift.x, sunkenRide.y, kitteSunkenLift.z)
      sunkenCar.slide(sOpen)
      sunkenCar.select(sunkenRide.to, sunkenRide.y !== sunkenRide.to)
    } else {
      sunkenCar.g.position.set(kitteSunkenLift.x, idleParkY, kitteSunkenLift.z)
      sunkenCar.slide(0)
      if (sDist < 65) {
        const nearest = kitteSunkenLift.levels.reduce(
          (best, lv, i) =>
            Math.abs(lv - p.y) < Math.abs(kitteSunkenLift.levels[best] - p.y) ? i : best,
          0,
        )
        sunkenLed.draw(liftFloor(kitteSunkenLift.numbers[nearest]), 0)
      }
    }
  }
}
