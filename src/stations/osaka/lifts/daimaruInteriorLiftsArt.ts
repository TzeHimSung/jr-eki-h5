import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscFloorVisibility, oscRetailPbr } from '../districts/oscSharedArt.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import {
  daimaruInteriorLifts,
  daimaruLiftShaftHeight,
  type DaimaruInteriorLift,
} from './daimaruInteriorLiftsLayout.ts'

// ============================================================================
// 3D Architecture, Animated Doors, Live Floor LEDs & Cabins (including
// through-car support for South Ext Bank #31-33) for the 3 Daimaru Umeda
// Interior Lift Banks (East #7-10, South Ext #31-33, 2F-3F Shuttle #34).
//
// Warm travertine / champagne-gold & dark-bronze Daimaru portal frames,
// FrontSide-only materials, strict per-floor oscFloorVisibility() culling,
// zero coplanar face overlaps, and clean onResetArt() GPU/canvas disposal.
// ============================================================================

const pi = Math.PI
const sides = [-1, 1] as const
const darkBronze = 0x3b2f27
const darkFrame = 0x26211e
const darkFloor = 0x3a342e
const doorChampagne = 0xc8baa2

function floorIndicator(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#1b1613'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#c8a66e'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd178'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#fff4dc', 740, 'center', 150)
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

const CABIN_FLOOR_COPY: Record<number, readonly [jp: string, en: string]> = {
  [-2]: ['ヤマダストアー大阪梅田店', 'Yamada Store Osaka Umeda'],
  [-1]: ['ごちそうパラダイス・カフェ', 'Gochiso Paradise · Cafe'],
  1: ['婦人洋品・時計サロン', 'Accessories · Watch Salon'],
  2: ['化粧品・ビューティー', 'Cosmetics & Beauty Hall'],
  3: ['インターナショナルブティック・免税', 'Luxury Boutiques · Tax-Free'],
  6: ['レディスファッション・EXPO 2025・HARBS', 'Ladies · EXPO 2025 · HARBS'],
  7: ['アートギャラリー・バッグ・カカオサンパカ', 'Art Gallery · Bags · Cacao Sampaka'],
  8: ['メンズ・ゴルフ・アウトドア・蘭館', "Men's · Golf · Outdoor · Rankan"],
}

function cabinDirectory(lift: DaimaruInteriorLift) {
  const map = canvas(384, 512, (c) => {
    c.fillStyle = '#221c18'
    c.fillRect(0, 0, 384, 512)
    c.fillStyle = '#d8b880'
    c.fillRect(0, 0, 384, 8)
    label(c, 'DAIMARU UMEDA', 192, 34, 24, '#f2dfc0', 760, 'center')
    label(c, `${lift.jpShort}  ${lift.rangeLabel}`, 192, 66, 18, '#fff9ee', 640, 'center', 348)
    const rows: { fl: string; jp: string; en: string; closed?: boolean }[] = []
    for (let i = lift.numbers.length - 1; i >= 0; i--) {
      const num = lift.numbers[i]
      const [jp, en] = CABIN_FLOOR_COPY[num] ?? [lift.stops[i]['zh-CN'], lift.stops[i].en]
      rows.push({ fl: liftFloor(num), jp, en })
      if (num === 6 && lift.numbers.includes(3)) {
        rows.push({ fl: '4F・5F', jp: '改装中（通過）', en: 'Under Renovation (Skip-Stop)', closed: true })
      }
    }
    const startY = 92
    const step = Math.min(68, Math.floor(408 / Math.max(1, rows.length)))
    for (const [i, row] of rows.entries()) {
      const ry = startY + i * step
      if (row.closed) {
        c.fillStyle = '#383b42'
        c.fillRect(16, ry + 2, 352, step - 4)
        label(c, row.fl, 24, ry + step * 0.52, 16, '#c8cbd0', 740, 'left', 74)
        label(c, row.jp, 106, ry + step * 0.34, 13, '#d6d9de', 620, 'left', 252)
        label(c, row.en, 106, ry + step * 0.72, 11, '#aeb3bc', 540, 'left', 252)
      } else {
        c.fillStyle = '#604e3f'
        c.fillRect(18, ry, 348, 1.5)
        label(c, row.fl, 24, ry + step * 0.54, step >= 56 ? 26 : 21, '#ffdc92', 760, 'left', 72)
        label(c, row.jp, 106, ry + step * 0.34, step >= 56 ? 15 : 13, '#fff9ee', 620, 'left', 256)
        label(c, row.en, 106, ry + step * 0.72, step >= 56 ? 12 : 10.5, '#d6c8b0', 540, 'left', 256)
      }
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
  lift: DaimaruInteriorLift,
  idx: number,
  ledMat: T.Material,
  doorMat: T.Material,
) {
  const pbr = oscRetailPbr()
  const { shaft } = lift
  const y = lift.levels[idx]
  const floorNum = lift.numbers[idx]
  const side = shaft.sides[idx]
  const code = liftFloor(floorNum)
  const hw = shaft.width / 2
  const hd = shaft.depth / 2
  const h = daimaruLiftShaftHeight(y)
  const doorH = 2.22
  const doorHalf = shaft.width >= 2.35 ? 0.62 : 0.58

  const g = new T.Group()
  g.name = `Daimaru interior lift ${lift.id} ${code}`
  g.position.set(lift.x, y, lift.z)
  // Rotate so local +Z always faces outward through the served doorway of this stop.
  g.rotation.y = shaft.yaw + (side === 1 ? 0 : pi)
  scene.add(g)

  const b = new Batch(g)
  const stoneMat = lift.id === 'daimaruShuttle34' ? pbr.champagneLimestone : pbr.travertine

  // Keep every casing panel cleanly inset 0.03 m from nominal AABB and strictly disjoint
  // from adjacent trim elements so tools/coplanar.mjs reports zero new face overlaps.
  const wallT = 0.14
  const outerInset = 0.03
  const xOuter = hw - outerInset
  const xInner = xOuter - wallT
  const zOuter = hd - outerInset
  const zInner = zOuter - wallT
  const sideLen = zOuter * 2
  const backW = xInner * 2 - 0.008

  // Rear (-Z) & side (±X) warm travertine / champagne-limestone shaft enclosure
  b.block(0, h / 2, -zOuter + wallT / 2, backW, h, wallT, 0xffffff, stoneMat)
  for (const s of sides) {
    b.block(s * (xOuter - wallT / 2), h / 2, 0, wallT, h, sideLen, 0xffffff, stoneMat)
    // Proud exterior corner brushed-bronze pilasters (strictly outside stone XZ bounds)
    b.block(s * (xOuter + 0.015), h / 2, -zOuter - 0.015, 0.028, h - 0.012, 0.028, 0xffffff, pbr.brushedBronze)
    b.block(s * (xOuter + 0.015), h / 2, zOuter + 0.015, 0.028, h - 0.012, 0.028, 0xffffff, pbr.brushedBronze)
    // Proud dark-bronze kick plinth, champagne-bronze top cornice & warm cove light along sides
    b.block(s * (xOuter + 0.014), 0.1, 0, 0.024, 0.196, sideLen - 0.04, darkBronze, pbr.darkCharcoalFrame)
    b.block(s * (xOuter + 0.014), h - 0.11, 0, 0.024, 0.18, sideLen - 0.04, 0xffffff, pbr.brushedBronze)
    b.block(s * (xOuter + 0.013), h - 0.23, 0, 0.02, 0.028, sideLen - 0.14, warm, glow)
  }
  // Rear exterior dark-bronze kick plinth & top cornice band
  b.block(0, 0.1, -zOuter - 0.014, backW - 0.04, 0.196, 0.024, darkBronze, pbr.darkCharcoalFrame)
  b.block(0, h - 0.11, -zOuter - 0.014, backW - 0.04, 0.18, 0.024, 0xffffff, pbr.brushedBronze)

  // Recessed top shaft cap strictly inside the stone cavity
  b.block(0, h - 0.04, 0, xInner * 2 - 0.02, 0.072, zInner * 2 - 0.02, darkFrame, pbr.darkCharcoalFrame)

  // Front (+Z) travertine portal surround split cleanly around doorway (strictly between ±xInner)
  const pierW = xInner - doorHalf - 0.004
  for (const s of sides) {
    const px = s * (doorHalf + pierW / 2)
    b.block(px, h / 2, zOuter - wallT / 2, pierW, h, wallT, 0xffffff, stoneMat)
    // Proud dark-bronze kick plinth on front flanking piers
    b.block(px, 0.1, zOuter + 0.014, pierW - 0.03, 0.196, 0.024, darkBronze, pbr.darkCharcoalFrame)
    // Champagne-bronze door jamb casing + warm vertical LED accent reveal
    b.block(s * (doorHalf + 0.045), doorH / 2, zOuter + 0.018, 0.084, doorH - 0.008, 0.032, 0xffffff, pbr.brushedBronze)
    b.block(s * (doorHalf + 0.104), doorH / 2 + 0.02, zOuter + 0.014, 0.018, doorH - 0.18, 0.02, 0xfff1d2, glow)
  }
  // Front upper transom stone fascia above doorway
  b.block(0, doorH + (h - doorH) / 2, zOuter - wallT / 2, doorHalf * 2 - 0.008, h - doorH - 0.008, wallT, 0xffffff, stoneMat)
  // Brushed-bronze lintel & warm overhead doorway glow strip
  b.block(0, doorH + 0.052, zOuter + 0.018, doorHalf * 2 + 0.18, 0.096, 0.032, 0xffffff, pbr.brushedBronze)
  b.block(0, doorH - 0.014, zOuter + 0.016, doorHalf * 2 - 0.06, 0.022, 0.028, 0xfff2d6, glow)

  // Live LED floor indicator centered above doorway on EVERY stop
  const ledY = doorH + 0.25
  const ledW = 0.4
  const ledH = 0.19
  b.block(0, ledY, zOuter + 0.02, ledW + 0.06, ledH + 0.05, 0.034, darkBronze, pbr.darkCharcoalFrame)
  b.wall(0, ledY, zOuter + 0.041, ledW, ledH, 0, ledMat)

  // Crisp bilingual Daimaru header plaque above the LED indicator
  const headerW = Math.min(2.12, shaft.width - 0.18)
  const headerH = 0.41
  const headerY = 2.98
  const headerMat = umedaFaceMaterial(
    {
      jp: lift.jpTitle,
      en: `${lift.enTitle} · ${lift.rangeLabel}`,
      floor: code,
      icons: ['elevator'],
    },
    headerW,
    headerH,
    'daimaru',
    `${lift.id} header ${code}`,
  )
  b.block(0, headerY, zOuter + 0.022, headerW + 0.08, headerH + 0.06, 0.038, darkBronze, pbr.darkCharcoalFrame)
  b.wall(0, headerY, zOuter + 0.045, headerW, headerH, 0, headerMat)

  // Hall call button column on right jamb (+X in portal frame)
  const btnX = doorHalf + Math.min(0.28, pierW * 0.56)
  b.block(btnX, 1.12, zOuter + 0.018, 0.12, 0.36, 0.032, darkBronze, pbr.darkCharcoalFrame)
  for (const dy of [-0.072, 0.072]) {
    b.block(btnX, 1.12 + dy, zOuter + 0.04, 0.056, 0.056, 0.014, 0xffe298, glow)
  }

  // Side bilingual directory plaques on ±X shaft faces for corridor sightlines
  const sideW = Math.min(1.96, shaft.depth - 0.28)
  const sideH = 0.38
  const sideY = 2.98
  const skipNote = lift.numbers.includes(3) && lift.numbers.includes(6)
  const sideMat = umedaFaceMaterial(
    {
      jp: skipNote ? `${lift.jpTitle}（4F・5F 改装中）` : lift.jpTitle,
      en: skipNote
        ? `${lift.enTitle} · ${lift.rangeLabel} (4F-5F Under Renovation)`
        : `${lift.enTitle} · ${lift.rangeLabel}`,
      floor: code,
      icons: ['elevator'],
    },
    sideW,
    sideH,
    'daimaru',
    `${lift.id} side ${code}`,
  )
  b.wall(xOuter + 0.018, sideY, 0, sideW, sideH, pi / 2, sideMat)
  b.wall(-xOuter - 0.018, sideY, 0, sideW, sideH, -pi / 2, sideMat)

  // Yellow tactile warning pad & ribbed guide strip on the served landing apron
  const padZ = hd + shaft.approach
  b.block(0, 0.014, padZ, 1.44, 0.022, 0.38, 0xe1aa30)
  for (let i = -7; i <= 7; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.082, 0.031, padZ + j * 0.072, 0.026, 0.012, 0.026, 0xffdd51)
    }
  }
  for (const u of [-0.11, -0.055, 0, 0.055, 0.11]) {
    b.block(u, 0.013, hd + shaft.approach / 2, 0.026, 0.016, shaft.approach - 0.38, 0xf4bb42)
  }
  b.finish(78)

  // Animated center-parting champagne-bronze landing door leaves strictly inside doorway reveal
  const leafGeo = new T.BoxGeometry(doorHalf - 0.008, doorH - 0.024, 0.038)
  onResetArt(() => leafGeo.dispose())
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMat)
    mesh.position.set(s * (doorHalf / 2), doorH / 2, zOuter - wallT * 0.62)
    mesh.userData.slideClosedX = s * (doorHalf / 2)
    mesh.userData.slideOpenX = s * (doorHalf * 1.42)
    g.add(mesh)
    return mesh
  })

  const dy = y === 12 ? 6.4 : y >= 18 ? 4.8 : y >= 0 ? 5.4 : 4.8
  const vis = oscFloorVisibility({
    floorY: y,
    x0: lift.x - hw,
    x1: lift.x + hw,
    z0: lift.z - hd,
    z1: lift.z + hd,
    pad: 65,
    dy,
  })
  const updateVis = vis.attach(g)

  return {
    g,
    y,
    side,
    updateVis,
    slide: (open: number) => {
      const shift = Math.max(0, Math.min(1, open)) * (doorHalf * 0.92)
      leaves[0].position.x = -(doorHalf / 2 + shift)
      leaves[1].position.x = doorHalf / 2 + shift
    },
  }
}

function buildCabin(
  scene: T.Scene,
  lift: DaimaruInteriorLift,
  ledMat: T.Material,
  doorMat: T.Material,
) {
  const pbr = oscRetailPbr()
  const { shaft } = lift
  const isThrough = shaft.sides.includes(-1) && shaft.sides.includes(1)

  const g = new T.Group()
  g.name = `Daimaru interior lift cabin ${lift.id}`
  g.visible = false
  g.position.set(lift.x, lift.levels[0], lift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  // Strictly inside shaft inner cavity (w - 0.48, d - 0.48) with >= 3 cm margin on all 4 sides
  // so cabin meshes never touch or coplanarize with portal walls.
  const cw = shaft.width - 0.48
  const cd = shaft.depth - 0.48
  const ch = 2.36
  const chw = cw / 2
  const chd = cd / 2
  const doorHalf = shaft.width >= 2.35 ? 0.58 : 0.54
  const doorH = 2.12

  // Honed dark stone floor, brushed-bronze threshold sill(s), coffered warm LED ceiling
  b.block(0, -0.04, 0, cw, 0.068, cd, darkFloor, pbr.travertine)
  for (const sz of isThrough ? sides : ([1] as const)) {
    b.block(0, 0.012, sz * (chd - 0.065), cw - 0.08, 0.016, 0.12, 0xffffff, pbr.brushedBronze)
  }
  b.block(0, ch + 0.04, 0, cw, 0.072, cd, darkFrame, pbr.darkCharcoalFrame)
  for (const sx of [-cw * 0.22, cw * 0.22]) {
    for (const sz of [-cd * 0.24, cd * 0.24]) {
      b.block(sx, ch - 0.015, sz, cw * 0.34, 0.02, cd * 0.34, 0xfff3d8, glow)
    }
  }

  // Warm walnut & champagne-limestone side panels with brushed-bronze handrails
  for (const s of sides) {
    b.block(s * (chw + 0.022), ch / 2, 0, 0.04, ch - 0.02, cd - 0.02, 0xffffff, pbr.walnut)
    b.block(s * (chw - 0.012), 0.1, 0, 0.02, 0.18, cd - 0.14, 0xffffff, pbr.brushedBronze)
    b.pipe(
      s * (chw - 0.075),
      0.9,
      -chd + 0.22,
      s * (chw - 0.075),
      0.9,
      chd - 0.22,
      0.032,
      0xffffff,
      pbr.brushedBronze,
    )
  }

  // Door end returns + live overhead LED indicator(s)
  const doorEnds = isThrough ? sides : ([1] as const)
  for (const sz of doorEnds) {
    const retW = chw - doorHalf
    for (const sx of sides) {
      b.block(
        sx * (doorHalf + retW / 2),
        ch / 2,
        sz * (chd - 0.026),
        retW - 0.008,
        ch - 0.04,
        0.046,
        0xffffff,
        pbr.champagneLimestone,
      )
    }
    b.block(0, doorH + (ch - doorH) / 2, sz * (chd - 0.026), cw - 0.04, ch - doorH - 0.01, 0.05, darkBronze, pbr.darkCharcoalFrame)
    b.wall(0, doorH + (ch - doorH) / 2, sz * (chd - 0.058), 0.34, 0.16, sz === 1 ? pi : 0, ledMat)
  }

  // Single-sided cabins get a warm travertine rear wall, vanity mirror & rear bronze handrail
  if (!isThrough) {
    b.block(0, ch / 2, -chd - 0.022, cw - 0.04, ch - 0.02, 0.04, 0xffffff, pbr.champagneLimestone)
    b.block(0, 1.42, -chd + 0.014, cw * 0.62, 1.12, 0.022, 0x9aa6ac, steel)
    b.pipe(-chw + 0.16, 0.9, -chd + 0.09, chw - 0.16, 0.9, -chd + 0.09, 0.032, 0xffffff, pbr.brushedBronze)
  }

  // Car Operating Panel & bilingual directory on interior +X wall (centered for through-car)
  const copZ = isThrough ? 0 : chd - 0.48
  b.block(chw - 0.016, 1.28, copZ, 0.028, 1.24, 0.42, darkFrame, pbr.darkCharcoalFrame)
  b.wall(chw - 0.036, 1.6, copZ, 0.34, 0.45, -pi / 2, cabinDirectory(lift))
  const btnStep = Math.min(0.115, 0.56 / Math.max(1, lift.levels.length))
  const buttonY = (idx: number) => 0.78 + idx * btnStep
  for (let i = 0; i < lift.levels.length; i++) {
    b.block(chw - 0.036, buttonY(i), copZ, 0.016, 0.056, 0.15, 0xa89b8a, steel)
  }
  b.finish()

  const activeBtnGeo = new T.BoxGeometry(0.02, 0.064, 0.164)
  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffd56a, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
  })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.visible = false
  g.add(activeBtn)

  const innerGeo = new T.BoxGeometry(doorHalf - 0.01, doorH - 0.02, 0.034)
  onResetArt(() => innerGeo.dispose())
  const makeInnerSet = (sz: -1 | 1) =>
    sides.map((sx) => {
      const m = new T.Mesh(innerGeo, doorMat)
      m.position.set(sx * (doorHalf / 2), doorH / 2, sz * (chd - 0.058))
      g.add(m)
      return { m, sx }
    })
  const posZDoors = makeInnerSet(1)
  const negZDoors = isThrough ? makeInnerSet(-1) : null

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (side: -1 | 1, open: number) => {
      const shift = Math.max(0, Math.min(1, open)) * (doorHalf * 0.92)
      for (const { m, sx } of posZDoors) {
        m.position.x = sx * (doorHalf / 2 + (side === 1 ? shift : 0))
      }
      if (negZDoors) {
        for (const { m, sx } of negZDoors) {
          m.position.x = sx * (doorHalf / 2 + (side === -1 ? shift : 0))
        }
      }
    },
    select: (to: number, active: boolean) => {
      const idx = lift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) {
        activeBtn.position.set(chw - 0.04, buttonY(idx), copZ)
      }
    },
  }
}

export function daimaruInteriorLiftsArt(scene: T.Scene) {
  const doorMat = new T.MeshStandardMaterial({
    name: 'Daimaru Interior Lift Door',
    color: doorChampagne,
    roughness: 0.28,
    metalness: 0.74,
    emissive: 0x2d261e,
    emissiveIntensity: 0.22,
    side: T.FrontSide,
  })
  onResetArt(() => doorMat.dispose())

  const banks = daimaruInteriorLifts.map((lift) => {
    const led = floorIndicator(liftFloor(lift.numbers[0]))
    const portals = lift.levels.map((_, idx) => buildPortal(scene, lift, idx, led.material, doorMat))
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
      const end = active.y === active.from ? active.from : active.to
      const activeSide = lift.shaft.sides[lift.levels.indexOf(end)] ?? 1
      led.draw(liftFloor(active.floor), dir)
      cabin.g.position.set(lift.x, active.y, lift.z)
      cabin.slide(activeSide, open)
      cabin.select(active.to, active.y !== active.to)
    }
  }
}
