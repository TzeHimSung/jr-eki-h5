import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { RESPIRE_EXPRESS_LIFT } from '../districts/east/linksUpperCore.ts'
import { linksLift, linksLiftShaftHeight, respireLift } from './linksLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const

// LINKS / Yodobashi central lift palette
const lightStone = 0xdad5cc
const brightStone = 0xe6e2da
const charcoal = 0x24282e
const silver = 0xc5c9ce
const crimson = 0xb91c2b
const darkFloor = 0x2d3035

// Hotel Hankyu RESPIRE OSAKA express shuttle palette (bronze, warm oak, ivory stone)
const respireBronze = 0x2d241e
const respireDeepBronze = 0x211a15
const respireChampagne = 0xc8a46e
const respireOak = 0xb38452
const respireStone = 0xe3dbd0
const respireLantern = 0xffe8ba

const stone = new T.MeshStandardMaterial({
  roughness: 0.68,
  metalness: 0.08,
  emissive: 0x44403a,
  emissiveIntensity: 0.34,
})
const doorMetal = new T.MeshStandardMaterial({
  color: 0xaeb3b9,
  roughness: 0.32,
  metalness: 0.8,
  emissive: 0x282b30,
  emissiveIntensity: 0.24,
})
const respireDoorMetal = new T.MeshStandardMaterial({
  color: 0x8e7255,
  roughness: 0.28,
  metalness: 0.74,
  emissive: 0x241a12,
  emissiveIntensity: 0.22,
})
const oakMat = new T.MeshStandardMaterial({
  roughness: 0.62,
  metalness: 0.06,
  emissive: 0x3b2816,
  emissiveIntensity: 0.26,
})

function floorDisplay(initial: string, bg: string, border: string, arrowColor: string, ink: string) {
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
    c.lineWidth = 5
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = arrowColor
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
    label(c, text, dir === 0 ? 128 : 156, 66, 64, ink, 760, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return { draw, material }
}

function cabinDirectory() {
  const map = canvas(448, 560, (c) => {
    c.fillStyle = '#181b20'
    c.fillRect(0, 0, 448, 560)
    c.fillStyle = '#b91c2b'
    c.fillRect(0, 0, 448, 10)
    label(c, 'LINKS UMEDA  ·  B1–8F', 224, 42, 26, '#ffdfe2', 740, 'center')
    label(c, 'ヨドバシ梅田 エレベーター', 224, 74, 20, '#ffffff', 600, 'center')
    const rows = [
      ['8F', 'LINKS DINING・WeWork・ホテル連絡'],
      ['7F', 'ニトリ NITORI・青山・BunBun'],
      ['6F', '石井スポーツ・ART SPORTS'],
      ['5F', 'おもちゃ・ゲーム・DAISO'],
      ['4F', '生活家電・XEBIO・ABC-MART'],
      ['3F', 'TV・オーディオ・GU・JINS'],
      ['2F', 'カメラ売場・ユニクロ・連絡デッキ'],
      ['1F', '携帯電話・梅田駅 5号口'],
      ['B1', 'オイシイもの横丁・PC売場'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 112 + i * 48
      c.fillStyle = '#3c424c'
      c.fillRect(22, y - 16, 404, 1.5)
      label(c, fl, 36, y + 10, 26, '#ffd480', 760, 'left', 58)
      label(c, desc, 104, y + 10, 18, '#f4f6f8', 540, 'left', 322)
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

function respireCabinDirectory() {
  const map = canvas(448, 460, (c) => {
    c.fillStyle = '#1e1814'
    c.fillRect(0, 0, 448, 460)
    c.fillStyle = '#c8a46e'
    c.fillRect(0, 0, 448, 9)
    label(c, 'Hotel Hankyu RESPIRE OSAKA', 224, 42, 23, '#f6e4c1', 740, 'center', 416)
    label(c, '直通シャトルエレベーター  1F・2F・8F・9F', 224, 74, 18, '#ffffff', 600, 'center', 416)
    const rows = [
      ['9F', 'スカイロビー・フロント・CUÓCA・日本庭園'],
      ['8F', 'ホテル連絡口・LINKS DINING・WeWork'],
      ['2F', '西側外周デッキ・ヨドバシ連絡口'],
      ['1F', '西側エントランス・グランフロント方面'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 128 + i * 68
      c.fillStyle = '#4e3f32'
      c.fillRect(22, y - 22, 404, 1.5)
      label(c, fl, 36, y + 12, 32, '#ffd98e', 760, 'left', 62)
      label(c, desc, 108, y + 12, 18, '#fff7ea', 560, 'left', 316)
    }
    c.fillStyle = '#332820'
    c.fillRect(22, 392, 404, 46)
    label(c, '3F–6F 通過 / 7F 宿泊者専用  ·  Express Shuttle', 224, 415, 16, '#d9c5a2', 560, 'center', 392)
  })
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return material
}

function mainPortalDoorHeight(h: number): number {
  if (h < 2.9) return 2.15
  if (h < 3.4) return 2.26
  if (h < 3.9) return 2.34
  return 2.4
}

// 1. LINKS UMEDA / Yodobashi central lift bank (B1–8F, 9 stops)
function buildLinksMainBank(scene: T.Scene) {
  const led = floorDisplay('2F', '#14171c', '#b91c2b', '#ff6b6b', '#ffffff')
  const { shaft } = linksLift
  const d = shaft.depth / 2 // 1.72
  const hw = shaft.width / 2 // 1.43
  const doorHalf = 0.86

  const leafGeos = new Map<number, T.BoxGeometry>()
  const getLeafGeo = (doorH: number) => {
    let geo = leafGeos.get(doorH)
    if (!geo) {
      geo = new T.BoxGeometry(0.84, doorH - 0.02, 0.044)
      leafGeos.set(doorH, geo)
      onResetArt(() => geo!.dispose())
    }
    return geo
  }

  const portals = linksLift.levels.map((y, idx) => {
    const floorNum = linksLift.numbers[idx]
    const h = linksLiftShaftHeight(y)
    const doorH = mainPortalDoorHeight(h)
    const compact = h < 2.9
    const mid = h < 3.4
    const code = liftFloor(floorNum)

    const g = new T.Group()
    g.name = 'LINKS UMEDA lift ' + code
    g.position.set(linksLift.x, y, linksLift.z)
    scene.add(g)

    const b = new Batch(g)

    // Freestanding light-stone shaft enclosure matching Yodobashi / LINKS pillars
    // Non-overlapping side, back, and front walls so coplanar count stays strictly 0
    b.block(0, h / 2, -d + 0.14, shaft.width - 0.56, h, 0.26, lightStone, stone)
    const sideCrimsonY = mid ? h - 0.14 : h >= 3.9 ? h - 0.36 : h - 0.24
    const sideCrimsonH = mid ? 0.09 : 0.14
    const sideGlowY = mid ? h - 0.05 : h - 0.18
    for (const s of sides) {
      b.block(s * (hw - 0.14), h / 2, 0, 0.26, h, shaft.depth - 0.56, lightStone, stone)
      b.block(s * (hw - 0.01), h / 2, -d + 0.02, 0.08, h - 0.02, 0.08, charcoal, steel)
      b.block(s * (hw - 0.01), h / 2, d - 0.02, 0.08, h - 0.02, 0.08, charcoal, steel)
      b.block(s * (hw + 0.014), 0.13, 0, 0.036, 0.22, shaft.depth - 0.14, charcoal, steel)
      b.block(s * (hw + 0.016), sideCrimsonY, 0, 0.036, sideCrimsonH, shaft.depth - 0.12, crimson)
      b.block(s * (hw + 0.02), sideGlowY, 0, 0.028, 0.032, shaft.depth - 0.2, warm, glow)
    }
    b.block(0, 0.13, -d - 0.014, shaft.width - 0.14, 0.22, 0.036, charcoal, steel)
    b.block(0, sideCrimsonY, -d - 0.016, shaft.width - 0.12, sideCrimsonH, 0.036, crimson)

    // Front (+Z) flanking piers & upper header transom
    const pierW = hw - doorHalf - 0.04
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, d - 0.13, pierW, h, 0.24, brightStone, stone)
    }
    b.block(0, doorH + (h - doorH) / 2, d - 0.13, doorHalf * 2 - 0.008, h - doorH - 0.02, 0.24, brightStone, stone)
    if (!mid) {
      b.block(0, sideCrimsonY, d + 0.016, shaft.width - 0.12, sideCrimsonH, 0.036, crimson)
    }

    // Side & rear directional plaques strictly below crimson trim
    const sideSignY = compact ? 2.15 : mid ? 2.6 : h < 3.9 ? 2.86 : 3.06
    const sideSignH = compact ? 0.36 : mid ? 0.42 : 0.46
    const sideSign = umedaFaceMaterial(
      { jp: 'エレベーター', en: 'LINKS / Yodobashi · B1–8F', floor: code, icons: ['elevator'] },
      2.4,
      sideSignH,
      'links',
      `LINKS lift side ${code}`,
    )
    b.wall(hw + 0.034, sideSignY, 0, 2.4, sideSignH, pi / 2, sideSign)
    b.wall(-hw - 0.034, sideSignY, 0, 2.4, sideSignH, -pi / 2, sideSign)
    b.wall(0, sideSignY, -d - 0.034, 2.4, sideSignH, pi, sideSign)

    // Charcoal & brushed aluminum door surround (narrower jambs on 3F/4F leave clean space for pier LED)
    const jambW = compact ? 0.14 : 0.22
    for (const s of sides) {
      b.block(s * (doorHalf + jambW / 2), doorH / 2 + 0.01, d + 0.035, jambW, doorH, 0.08, charcoal, steel)
      b.block(s * (doorHalf + 0.005), doorH / 2 + 0.01, d + 0.038, 0.028, doorH - 0.012, 0.1, silver, steel)
    }

    // Call button column on right jamb (+X)
    const btnX = doorHalf + 0.35
    b.block(btnX, 1.12, d + 0.04, 0.16, 0.44, 0.055, charcoal, steel)
    b.block(btnX, 1.2, d + 0.078, 0.062, 0.062, 0.018, 0xffe096, glow)
    b.block(btnX, 1.04, d + 0.078, 0.062, 0.062, 0.018, 0xffe096, glow)

    // Adaptive lintel, live LED indicator, and bilingual header strictly within per-floor height
    const headerH = compact ? 0.3 : mid ? 0.38 : h < 3.9 ? 0.44 : 0.5
    const headerMat = umedaFaceMaterial(
      {
        jp: 'エレベーター',
        en: 'LINKS UMEDA / Yodobashi · B1–8F',
        floor: code,
        icons: ['elevator'],
      },
      2.64,
      headerH,
      'links',
      `LINKS lift header ${code}`,
    )

    if (compact) {
      // 3F/4F (h = 2.62, doorH = 2.15): slim lintel + wide header (top 2.575 <= 2.58 < 2.66) + pier-mounted live LED
      b.block(0, doorH + 0.05, d + 0.035, doorHalf * 2 + jambW * 2, 0.068, 0.08, charcoal, steel)
      const headerY = 2.41
      b.block(0, headerY, d + 0.04, 2.7, headerH + 0.03, 0.07, charcoal, steel)
      b.wall(0, headerY, d + 0.084, 2.64, headerH, 0, headerMat)

      b.block(btnX, 1.82, d + 0.04, 0.38, 0.19, 0.044, charcoal, steel)
      b.wall(btnX, 1.82, d + 0.068, 0.33, 0.15, 0, led.material)
    } else {
      const lintelH = mid ? 0.2 : h < 3.9 ? 0.24 : 0.26
      const lintelY = doorH + lintelH / 2 + 0.02
      b.block(0, lintelY, d + 0.035, doorHalf * 2 + jambW * 2, lintelH, 0.09, charcoal, steel)
      b.block(0, lintelY, d + 0.094, 0.54, lintelH - 0.04, 0.026, charcoal, steel)
      b.wall(0, lintelY, d + 0.112, 0.45, Math.min(0.18, lintelH - 0.06), 0, led.material)

      const headerY = mid ? 2.74 : h < 3.9 ? 2.92 : y === -6 ? 3.12 : 3.22
      b.block(0, headerY, d + 0.04, 2.7, headerH + 0.04, 0.07, charcoal, steel)
      b.wall(0, headerY, d + 0.084, 2.64, headerH, 0, headerMat)
    }

    // Yellow tactile warning pad & ribbed guide strip on south approach apron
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
    b.finish(86)

    // Animated landing door leaves sliding open smoothly
    const leaves = sides.map((s) => {
      const mesh = new T.Mesh(getLeafGeo(doorH), doorMetal)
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
  })

  // Cabin parked above 9F ceiling when idle so offline coplanar audit stays separated
  const cabinG = new T.Group()
  cabinG.name = 'LINKS UMEDA lift cabin'
  cabinG.visible = false
  cabinG.position.set(linksLift.x, 42, linksLift.z)
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const w = 2.5,
    cd = 3.12,
    ch = 2.62,
    chw = w / 2,
    chd = cd / 2

  cb.block(0, -0.042, 0, w, 0.078, cd, darkFloor, stone)
  cb.block(0, 0.014, chd - 0.08, w - 0.08, 0.018, 0.16, silver, steel)
  cb.block(0, ch + 0.04, 0, w, 0.08, cd, charcoal, steel)
  for (const x of [-0.55, 0.55]) {
    for (const z of [-0.84, 0, 0.84]) {
      cb.block(x, ch - 0.018, z, 0.86, 0.024, 0.64, 0xf8f9fc, glow)
    }
  }
  for (const s of sides) {
    cb.block(s * (chw + 0.03), ch / 2, 0, 0.06, ch - 0.02, cd - 0.02, brightStone, stone)
    cb.block(s * (chw - 0.01), 0.14, 0, 0.036, 0.24, cd - 0.16, charcoal, steel)
    cb.block(s * (chw - 0.01), ch - 0.22, 0, 0.03, 0.1, cd - 0.16, crimson)
    cb.pipe(s * (chw - 0.08), 0.92, -chd + 0.24, s * (chw - 0.08), 0.92, chd - 0.34, 0.042, silver, steel)
  }
  cb.block(0, ch / 2, -chd - 0.03, w - 0.04, ch - 0.02, 0.06, lightStone, stone)
  cb.block(0, 1.54, -chd + 0.015, 1.5, 1.36, 0.03, 0x90a3b0, steel)
  cb.pipe(-chw + 0.16, 0.92, -chd + 0.1, chw - 0.16, 0.92, -chd + 0.1, 0.042, silver, steel)

  // Front door wall returns, overhead LED display, and 9-stop B1–8F Car Operating Panel
  for (const s of sides) {
    cb.block(s * 1.05, ch / 2, chd - 0.035, 0.38, ch - 0.04, 0.06, charcoal, steel)
  }
  cb.block(0, 2.48, chd - 0.035, w - 0.04, 0.24, 0.07, charcoal, steel)
  cb.wall(0, 2.48, chd - 0.078, 0.48, 0.18, pi, led.material)

  cb.block(chw - 0.02, 1.34, chd - 0.56, 0.04, 1.24, 0.5, charcoal, steel)
  cb.wall(chw - 0.046, 1.66, chd - 0.56, 0.44, 0.54, -pi / 2, cabinDirectory())
  const btnPos = (idx: number): [number, number] => {
    const col = Math.floor(idx / 5)
    const row = idx % 5
    return [0.8 + row * 0.105, chd - 0.56 + (col === 0 ? -0.11 : 0.11)]
  }
  for (let i = 0; i < linksLift.levels.length; i++) {
    const [by, bz] = btnPos(i)
    cb.block(chw - 0.044, by, bz, 0.018, 0.064, 0.14, 0x8f949a, steel)
  }
  cb.finish()

  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false })
  activeBtnMat.userData.reactive = 0.8
  const activeBtnGeo = new T.BoxGeometry(0.022, 0.072, 0.152)
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
  })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.userData.reactive = 0.8
  activeBtn.visible = false
  cabinG.add(activeBtn)

  const innerGeo = new T.BoxGeometry(0.84, 2.38, 0.04)
  onResetArt(() => innerGeo.dispose())
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.422 * s, 1.19, chd - 0.06)
    cabinG.add(m)
    return m
  })

  cabinG.traverse((o) => o.layers.set(cabinLayer))

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - linksLift.x, p.z - linksLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = dist < 95 && Math.abs(p.y - y) < (y >= 12 ? 4.4 : 5.2)
      slide(docked && ride.y === y ? open : 0)
    }

    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(linksLift.x, 42, linksLift.z)
      if (dist < 40) {
        const nearest = linksLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(linksLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(linksLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(linksLift.x, ride.y, linksLift.z)
    const q = 0.422 + 0.758 * open
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
    const idx = linksLift.levels.indexOf(ride.to)
    activeBtn.visible = ride.y !== ride.to && idx >= 0
    if (idx >= 0) {
      const [by, bz] = btnPos(idx)
      activeBtn.position.set(chw - 0.048, by, bz)
    }
  }
}

// 2. Hotel Hankyu RESPIRE OSAKA Express Shuttle Lift (1F, 2F, 8F, 9F + 3F–7F pass-through core)
function buildRespireExpressBank(scene: T.Scene) {
  const led = floorDisplay('9F', '#1e1712', '#c8a46e', '#ffd480', '#fff4dd')
  const { shaft } = respireLift
  const w = shaft.width // 3.40
  const d = shaft.depth // 2.90
  const hw = w / 2 // 1.70
  const hd = d / 2 // 1.45
  const doorHalf = 0.88

  const leafGeos = new Map<number, T.BoxGeometry>()
  const getLeafGeo = (doorH: number) => {
    let geo = leafGeos.get(doorH)
    if (!geo) {
      geo = new T.BoxGeometry(0.86, doorH - 0.02, 0.044)
      leafGeos.set(doorH, geo)
      onResetArt(() => geo!.dispose())
    }
    return geo
  }

  // Interactive luxury bronze & warm-oak kumiko portals on 1F, 2F, 8F, 9F
  const portals = respireLift.levels.map((y, idx) => {
    const floorNum = respireLift.numbers[idx]
    const h = linksLiftShaftHeight(y)
    const doorH = h < 3.4 ? 2.26 : 2.42
    const mid = h < 3.4
    const code = liftFloor(floorNum)

    const g = new T.Group()
    g.name = 'RESPIRE Express lift ' + code
    g.position.set(respireLift.x, y, respireLift.z)
    g.rotation.y = shaft.yaw
    scene.add(g)

    const b = new Batch(g)

    // Non-overlapping warm ivory limestone & bronze structural enclosure
    b.block(0, h / 2, -hd + 0.14, w - 0.56, h, 0.26, respireStone, stone)
    for (const s of sides) {
      b.block(s * (hw - 0.14), h / 2, 0, 0.26, h, d - 0.56, respireStone, stone)
      b.block(s * (hw - 0.01), h / 2, -hd + 0.02, 0.08, h - 0.02, 0.08, respireBronze, steel)
      b.block(s * (hw - 0.01), h / 2, hd - 0.02, 0.08, h - 0.02, 0.08, respireBronze, steel)
      b.block(s * (hw + 0.014), 0.12, 0, 0.032, 0.2, d - 0.14, respireDeepBronze, steel)
      b.block(s * (hw + 0.016), h - 0.16, 0, 0.032, 0.12, d - 0.14, respireChampagne, steel)
      b.block(s * (hw + 0.02), h - 0.06, 0, 0.024, 0.03, d - 0.22, respireLantern, glow)
      // Vertical warm-oak louvers along side walls
      for (let k = -4; k <= 4; k++) {
        b.block(s * (hw + 0.018), h / 2, k * 0.24, 0.028, h - 0.52, 0.044, respireOak, oakMat)
      }
    }
    b.block(0, 0.12, -hd - 0.014, w - 0.14, 0.2, 0.032, respireDeepBronze, steel)
    b.block(0, h - 0.16, -hd - 0.016, w - 0.14, 0.12, 0.032, respireChampagne, steel)

    // Front (+Z) flanking piers & upper transom
    const pierW = hw - doorHalf - 0.04 // 0.78
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.13, pierW, h, 0.24, respireStone, stone)
      // Warm glowing lantern pilaster beside champagne-gold doorway jamb
      b.block(s * (doorHalf + 0.18), doorH / 2 + 0.04, hd + 0.022, 0.052, doorH - 0.08, 0.024, respireLantern, glow)
      // Four vertical Japanese oak kumiko louver ribs on each front pier
      for (let k = 0; k < 4; k++) {
        b.block(s * (doorHalf + 0.29 + k * 0.115), h / 2, hd + 0.024, 0.036, h - 0.44, 0.04, respireOak, oakMat)
      }
    }
    b.block(0, doorH + (h - doorH) / 2, hd - 0.13, doorHalf * 2 - 0.008, h - doorH - 0.02, 0.24, respireStone, stone)

    // Dark-bronze & champagne-gold doorway surround
    for (const s of sides) {
      b.block(s * (doorHalf + 0.065), doorH / 2 + 0.01, hd + 0.032, 0.12, doorH, 0.07, respireBronze, steel)
      b.block(s * (doorHalf + 0.004), doorH / 2 + 0.01, hd + 0.038, 0.028, doorH - 0.012, 0.088, respireChampagne, steel)
    }
    const lintelH = mid ? 0.2 : 0.26
    const lintelY = doorH + lintelH / 2 + 0.02
    b.block(0, lintelY, hd + 0.032, doorHalf * 2 + 0.26, lintelH, 0.075, respireBronze, steel)
    b.block(0, lintelY, hd + 0.084, 0.54, lintelH - 0.04, 0.026, respireDeepBronze, steel)
    b.wall(0, lintelY, hd + 0.102, 0.45, Math.min(0.18, lintelH - 0.06), 0, led.material)

    // Call button panel proud of oak louvers on right pier (+X)
    const btnX = doorHalf + 0.46
    b.block(btnX, 1.14, hd + 0.062, 0.16, 0.44, 0.042, respireDeepBronze, steel)
    b.block(btnX, 1.22, hd + 0.09, 0.058, 0.058, 0.016, respireLantern, glow)
    b.block(btnX, 1.06, hd + 0.09, 0.058, 0.058, 0.016, respireLantern, glow)

    // Bilingual RESPIRE Express Shuttle header sign (hankyuDept luxury theme)
    const headerH = mid ? 0.38 : 0.5
    const headerY = mid ? 2.78 : y === 33 ? 3.24 : 3.28
    const headerMat = umedaFaceMaterial(
      {
        jp: 'ホテル阪急レスパイア大阪 直通エレベーター',
        en: 'RESPIRE Express Shuttle · 1F / 2F / 8F / 9F',
        floor: code,
        icons: ['elevator'],
      },
      2.92,
      headerH,
      'hankyuDept',
      `RESPIRE lift header ${code}`,
    )
    b.block(0, headerY, hd + 0.058, 2.98, headerH + 0.05, 0.056, respireDeepBronze, steel)
    b.wall(0, headerY, hd + 0.092, 2.92, headerH, 0, headerMat)

    // Rear directional plaque on -Z face
    const rearSignY = mid ? 2.52 : 3.06
    const rearSign = umedaFaceMaterial(
      { jp: 'ホテル直通エレベーター', en: 'RESPIRE Shuttle · 1F/2F/8F/9F', floor: code, icons: ['elevator'] },
      2.4,
      0.44,
      'hankyuDept',
      `RESPIRE lift rear ${code}`,
    )
    b.wall(0, rearSignY, -hd - 0.032, 2.4, 0.44, pi, rearSign)

    // Tactile warning pad & ribbed guide strip on landing apron
    const padZ = hd + shaft.approach
    b.block(0, 0.015, padZ, 1.6, 0.024, 0.42, 0xe1aa30)
    for (let i = -8; i <= 8; i++) {
      for (let j = -2; j <= 2; j++) {
        b.block(i * 0.085, 0.033, padZ + j * 0.078, 0.03, 0.014, 0.03, 0xffdd51)
      }
    }
    for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
      b.block(u, 0.014, hd + shaft.approach / 2, 0.032, 0.02, shaft.approach - 0.4, 0xf4bb42)
    }
    b.finish(96)

    // Animated brushed-bronze landing doors
    const leaves = sides.map((s) => {
      const mesh = new T.Mesh(getLeafGeo(doorH), respireDoorMetal)
      mesh.position.set(0.432 * s, doorH / 2 + 0.01, hd - 0.045)
      mesh.userData.slideClosedX = 0.432 * s
      mesh.userData.slideOpenX = 1.22 * s
      g.add(mesh)
      return mesh
    })

    return {
      g,
      y,
      slide: (open: number) => {
        const q = 0.432 + 0.788 * open
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  // Sleek dark-bronze solid express pass-through shaft enclosure on 3F–7F (no doors, non-interactive)
  const passThroughFloorNums = [3, 4, 5, 6, 7] as const
  const passThroughs = RESPIRE_EXPRESS_LIFT.passThroughLevels.map((y, idx) => {
    const h = linksLiftShaftHeight(y)
    const code = liftFloor(passThroughFloorNums[idx])
    const g = new T.Group()
    g.name = 'RESPIRE Express shaft ' + code
    g.position.set(respireLift.x, y, respireLift.z)
    g.rotation.y = shaft.yaw
    scene.add(g)

    const b = new Batch(g)
    // Solid dark-bronze core slightly inset inside structural envelope
    b.block(0, h / 2, 0, w - 0.06, h - 0.02, d - 0.06, respireBronze, steel)
    // Corner champagne-gold pilasters
    for (const sx of sides) {
      for (const sz of sides) {
        b.block(sx * (hw - 0.04), h / 2, sz * (hd - 0.04), 0.09, h - 0.06, 0.09, respireChampagne, steel)
      }
    }
    // Base plinth & top crown molding proud of core
    b.block(0, 0.09, 0, w + 0.02, 0.16, d + 0.02, respireDeepBronze, steel)
    b.block(0, h - 0.08, 0, w + 0.02, 0.1, d + 0.02, respireChampagne, steel)
    // Vertical warm-oak kumiko louver accents on front/rear (+Z/-Z) and side (+X/-X) faces
    const ribH = h - 0.36
    for (const sz of sides) {
      for (let k = -5; k <= 5; k++) {
        b.block(k * 0.28, h / 2, sz * (hd - 0.008), 0.036, ribH, 0.032, respireOak, oakMat)
      }
    }
    for (const sx of sides) {
      for (let k = -4; k <= 4; k++) {
        b.block(sx * (hw - 0.008), h / 2, k * 0.28, 0.032, ribH, 0.036, respireOak, oakMat)
      }
    }
    // On 7F (y = 26), mount a bronze architectural notice reflecting real hotel-guests-only shuttle policy
    if (y === 26) {
      const notice = umedaFaceMaterial(
        {
          jp: 'ホテル直通エレベーター (1F・2F・8F・9F)',
          en: 'RESPIRE Express Shuttle · Non-Stop / 7F Guests Only',
          align: 'center',
        },
        2.3,
        0.42,
        'hankyuDept',
        'RESPIRE 7F express notice',
      )
      b.block(0, 2.24, hd + 0.028, 2.38, 0.48, 0.036, respireDeepBronze, steel)
      b.wall(0, 2.24, hd + 0.052, 2.3, 0.42, 0, notice)
    }
    b.finish(86)
    return { g, y }
  })

  // Luxury kumiko-panelled cabin parked at y = 42 when idle
  const cabinG = new T.Group()
  cabinG.name = 'RESPIRE Express lift cabin'
  cabinG.visible = false
  cabinG.position.set(respireLift.x, 42, respireLift.z)
  cabinG.rotation.y = shaft.yaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.76,
    cd = 2.42,
    ch = 2.66,
    chw = cw / 2,
    chd = cd / 2

  cb.block(0, -0.042, 0, cw, 0.078, cd, 0x342d28, stone)
  cb.block(0, 0.014, chd - 0.08, cw - 0.08, 0.018, 0.16, respireChampagne, steel)
  cb.block(0, ch + 0.04, 0, cw, 0.08, cd, respireDeepBronze, steel)
  // Warm backlit shoji/kumiko coffer ceiling panel with bronze lattice dividers
  cb.block(0, ch - 0.016, 0, cw - 0.48, 0.02, cd - 0.48, 0xfff2dc, glow)
  for (const x of [-0.46, 0.46]) cb.block(x, ch - 0.03, 0, 0.04, 0.02, cd - 0.44, respireBronze, steel)
  for (const z of [-0.36, 0.36]) cb.block(0, ch - 0.03, z, cw - 0.44, 0.02, 0.04, respireBronze, steel)

  // Side walls with warm-oak kumiko vertical ribs & champagne-gold handrails
  for (const s of sides) {
    cb.block(s * (chw + 0.03), ch / 2, 0, 0.06, ch - 0.02, cd - 0.02, respireStone, stone)
    cb.block(s * (chw - 0.01), 0.14, 0, 0.032, 0.22, cd - 0.16, respireDeepBronze, steel)
    for (let k = -4; k <= 4; k++) {
      cb.block(s * (chw - 0.018), ch / 2 + 0.04, k * 0.22, 0.026, ch - 0.36, 0.036, respireOak, oakMat)
    }
    cb.pipe(s * (chw - 0.085), 0.92, -chd + 0.22, s * (chw - 0.085), 0.92, chd - 0.32, 0.04, respireChampagne, steel)
  }
  // Rear wall with beveled mirror, flanking warm oak kumiko slats & handrail
  cb.block(0, ch / 2, -chd - 0.03, cw - 0.04, ch - 0.02, 0.06, respireBronze, stone)
  cb.block(0, 1.54, -chd + 0.016, 1.48, 1.38, 0.028, 0x9aa9b4, steel)
  for (const s of sides) {
    for (const u of [0.88, 1.02, 1.16]) {
      cb.block(s * u, ch / 2 + 0.04, -chd + 0.018, 0.036, ch - 0.36, 0.026, respireOak, oakMat)
    }
  }
  cb.pipe(-chw + 0.16, 0.92, -chd + 0.095, chw - 0.16, 0.92, -chd + 0.095, 0.04, respireChampagne, steel)

  // Front returns, overhead live LED display, and 4-stop COP (1F/2F/8F/9F)
  for (const s of sides) {
    cb.block(s * 1.13, ch / 2, chd - 0.035, 0.48, ch - 0.04, 0.06, respireBronze, steel)
  }
  cb.block(0, 2.5, chd - 0.035, cw - 0.04, 0.24, 0.07, respireDeepBronze, steel)
  cb.wall(0, 2.5, chd - 0.078, 0.48, 0.18, pi, led.material)

  cb.block(chw - 0.02, 1.34, chd - 0.56, 0.04, 1.18, 0.48, respireDeepBronze, steel)
  cb.wall(chw - 0.046, 1.62, chd - 0.56, 0.42, 0.44, -pi / 2, respireCabinDirectory())
  const btnY = (idx: number) => 0.84 + idx * 0.12
  for (let i = 0; i < respireLift.levels.length; i++) {
    cb.block(chw - 0.044, btnY(i), chd - 0.56, 0.018, 0.068, 0.16, 0x9b8976, steel)
  }
  cb.finish()

  const activeBtnMat = new T.MeshBasicMaterial({ color: 0xffe094, toneMapped: false })
  activeBtnMat.userData.reactive = 0.8
  const activeBtnGeo = new T.BoxGeometry(0.022, 0.076, 0.172)
  onResetArt(() => {
    activeBtnGeo.dispose()
    activeBtnMat.dispose()
  })
  const activeBtn = new T.Mesh(activeBtnGeo, activeBtnMat)
  activeBtn.userData.reactive = 0.8
  activeBtn.visible = false
  cabinG.add(activeBtn)

  const innerGeo = new T.BoxGeometry(0.86, 2.4, 0.04)
  onResetArt(() => innerGeo.dispose())
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, respireDoorMetal)
    m.position.set(0.432 * s, 1.2, chd - 0.06)
    cabinG.add(m)
    return m
  })

  cabinG.traverse((o) => o.layers.set(cabinLayer))

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - respireLift.x, p.z - respireLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = dist < 105 && Math.abs(p.y - y) < (y >= 29 ? 5.8 : 5.4)
      slide(docked && ride.y === y ? open : 0)
    }
    for (const { g, y } of passThroughs) {
      g.visible = dist < 95 && Math.abs(p.y - y) < 4.4
    }

    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(respireLift.x, 42, respireLift.z)
      if (dist < 42) {
        const nearest = respireLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(respireLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(respireLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(respireLift.x, ride.y, respireLift.z)
    const q = 0.432 + 0.788 * open
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
    const idx = respireLift.levels.indexOf(ride.to)
    activeBtn.visible = ride.y !== ride.to && idx >= 0
    if (idx >= 0) activeBtn.position.set(chw - 0.048, btnY(idx), chd - 0.56)
  }
}

export function linksLiftArt(scene: T.Scene) {
  const tickMain = buildLinksMainBank(scene)
  const tickRespire = buildRespireExpressBank(scene)

  return (time: number, p: Pos, ride?: LiftRide) => {
    tickMain(time, p, ride?.lift === linksLift ? ride : undefined)
    tickRespire(time, p, ride?.lift === respireLift ? ride : undefined)
  }
}
