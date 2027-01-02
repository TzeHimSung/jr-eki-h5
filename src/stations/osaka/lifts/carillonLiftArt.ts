import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, steel, warm } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { midoBank } from '../districts/north/carillonLayout.ts'
import {
  CARILLON_10F_HALL_BOUNDS,
  CARILLON_10F_PORTAL_Z,
  CARILLON_UPPER_LOBBY_BOUNDS,
  carillonLift,
  carillonLiftX,
} from './carillonLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const ivory = 0xe1dfd8
const limestone = 0xcfc9bd
const iron = 0x353539
const bronze = 0x7b695a
const champagne = 0xd6d0c4
const darkFloor = 0x3d3a36
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)

const doorMetal = new T.MeshStandardMaterial({
  color: 0xb6b6af,
  roughness: 0.34,
  metalness: 0.76,
  emissive: 0x2a2a29,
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
    c.fillStyle = '#1b1916'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#8b7355'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffc975'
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
  const map = canvas(384, 640, (c) => {
    c.fillStyle = '#1d1c1a'
    c.fillRect(0, 0, 384, 640)
    c.fillStyle = '#c2a472'
    c.fillRect(0, 0, 384, 8)
    label(c, 'NORTH GATE', 192, 34, 24, '#e8d4b4', 700, 'center')
    label(c, '御堂筋側エレベーター · B2–10F', 192, 64, 19, '#fff8ec', 600, 'center', 350)
    const rows = [
      ['10F', 'ルクアダイニング 10F'],
      ['9F', 'ルクア 9F · ロフト / LUCUA HALL'],
      ['8F', 'ルクア 8F · 無印良品 / Francfranc'],
      ['7F', 'ルクア 7F · メンズ / ライフスタイル'],
      ['6F', 'ルクア 6F · PLAZA / ファッション'],
      ['5F', 'ルクア 5F · DIESEL / 時空の広場'],
      ['4F', 'ルクア 4F · EDIFICE / レディス'],
      ['3F', 'ルクア 3F · JOURNAL STANDARD'],
      ['2F', 'カリヨン広場・ルクア 2F'],
      ['1F', '御堂筋北口・ルクア 1F'],
      ['B1', 'ルクア B1・御堂筋線 梅田駅'],
      ['B2', 'ルクア バルチカ'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 100 + i * 44
      c.fillStyle = '#534a3e'
      c.fillRect(22, y - 14, 340, 2)
      label(c, fl, 34, y + 10, 22, '#ffd98a', 760, 'left')
      label(c, desc, 96, y + 10, 15, '#f5efe6', 540, 'left', 268)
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

// Matching 4-car Midosuji-side core at 1F directly below Carillon Plaza's 2F bank.
function groundCore(g: T.Group, ledMat: T.Material) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const stone = pbr.champagneLimestone
  const { x0, x1, z0, z1 } = midoBank
  const w = x1 - x0,
    d = z1 - z0,
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    h = 5.08
  const doorLo = carillonLiftX - 0.86
  const doorHi = carillonLiftX + 0.86
  // Split backing limestone mass cleanly around car #3's doorway (x∈[doorLo, doorHi], y∈[0, 2.38])
  b.block((x0 + 0.04 + doorLo) / 2, h / 2, cz - 0.152, doorLo - x0 - 0.04, h, d - 0.358, limestone, stone)
  b.block((doorHi + x1 - 0.04) / 2, h / 2, cz - 0.152, x1 - 0.04 - doorHi, h, d - 0.358, limestone, stone)
  b.block(carillonLiftX, (2.38 + h) / 2, cz - 0.152, doorHi - doorLo, h - 2.38, d - 0.358, limestone, stone)

  for (let i = 0; i < 4; i++) {
    const X = x0 + (w * (i + 0.5)) / 4
    if (i !== 2) {
      b.block(X, 1.38, z1 - 0.2, 2.16, 2.76, 0.22, 0x514e4d, steel)
      b.block(X, 1.19, z1 - 0.158, 1.74, 2.38, 0.14, iron, pbr.darkCharcoalFrame)
      for (const s of sides) {
        b.block(X + s * 0.418, 1.17, z1 - 0.062, 0.825, 2.3, 0.04, 0xb6b6af, steel)
        b.block(X + s * 0.844, 1.2, z1 - 0.061, 0.048, 2.38, 0.046, 0x777775, steel)
      }
      b.block(X, 2.6, z1 - 0.075, 0.34, 0.18, 0.025, 0x201e1a, steel)
      b.block(X, 2.6, z1 - 0.056, 0.2, 0.09, 0.015, 0xffc975, glow)
    } else {
      for (const s of sides) {
        b.block(X + s * 0.94, 1.2, z1 - 0.08, 0.2, 2.38, 0.16, 0x514e4d, steel)
      }
      b.block(X, 2.54, z1 - 0.08, 2.16, 0.36, 0.16, 0x514e4d, steel)
      b.wall(X, 2.58, z1 + 0.01, 0.36, 0.18, 0, ledMat)
    }
    for (const s of sides) {
      b.block(X + s * (w / 8 - 0.154), 1.4, z1 - 0.174, 0.3, 2.8, 0.34, ivory, stone)
    }
    b.block(X, 3.92, z1 - 0.175, w / 4 - 0.016, 2.16, 0.33, 0xd6d4cc, stone)
    b.block(X + 0.965, 1.18, z1 - 0.043, 0.124, 0.42, 0.066, iron, steel)
    for (const off of [-0.087, 0.087]) {
      b.block(X + 0.965, 1.18 + off, z1 - 0.006, 0.078, 0.072, 0.016, 0xffe2a2, glow)
    }
  }
  b.block(cx, 3.2, z1 - 0.065, 5.74, 0.59, 0.1, iron, steel)
  b.wall(
    cx,
    3.2,
    z1 - 0.007,
    5.54,
    0.56,
    0,
    umedaFaceMaterial(
      { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Elevators · B2–10F', floor: '1F', icons: ['elevator'], align: 'left' },
      5.54,
      0.56,
      'osc',
      'Midosuji-side Elevators 1F',
    ),
  )
  b.block(cx, 4.9, z1 - 0.023, w - 0.14, 0.07, 0.042, warm, glow)
  // Fluted side cheeks and north return
  for (const X of [x0 + 0.084, x1 - 0.084]) {
    b.block(X, h / 2, cz, 0.15, h - 0.04, d - 0.07, 0xbbac99, steel)
  }
  for (let i = 0; i < 24; i++) {
    b.block(x0 + (w * (i + 0.5)) / 24, h / 2, z0 + 0.055, 0.34, h - 0.06, 0.18, 0x908576, steel)
  }
  b.finish(95)
}

function landingPortal(scene: T.Scene, y: number, floorNum: number, ledMat: T.Material) {
  const { shaft } = carillonLift
  const d = shaft.depth / 2 // 1.95 -> front face local z = +1.95 -> world z = midoBank.z1 (-75.683)
  const code = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'Carillon Midosuji lift ' + code
  g.position.set(carillonLift.x, y, carillonLift.z)
  scene.add(g)

  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const stone = pbr.champagneLimestone
  const isUpper = y >= 12
  const doorH = isUpper && y <= 15 ? 2.16 : isUpper ? 2.26 : 2.3
  const doorHalfW = 0.825

  if (y === -6 || y === -12) {
    const h = y === -12 ? 4.35 : 4.3
    const hw = shaft.width / 2
    // Full freestanding limestone casing on B2 (sits open inside the east flare of Barchica)
    if (y === -12) {
      b.block(0, h / 2, -d + 0.14, shaft.width - 0.56, h, 0.28, limestone, stone)
      for (const s of sides) {
        b.block(s * (hw - 0.14), h / 2, -0.14, 0.28, h, shaft.depth - 0.32, limestone, stone)
        b.block(s * (hw - 0.01), h / 2, -d + 0.01, 0.08, h, 0.08, bronze, steel)
        b.block(s * (hw - 0.01), h / 2, d - 0.01, 0.08, h, 0.08, bronze, steel)
        b.block(s * (hw + 0.01), 0.12, 0, 0.04, 0.24, shaft.depth - 0.12, iron, steel)
        b.block(s * (hw + 0.01), h - 0.14, 0, 0.04, 0.22, shaft.depth - 0.12, bronze, steel)
        b.block(s * (hw + 0.02), h - 0.27, 0, 0.03, 0.04, shaft.depth - 0.2, warm, glow)
      }
      b.block(0, 0.12, -d - 0.01, shaft.width - 0.12, 0.24, 0.04, iron, steel)
      b.block(0, h - 0.14, -d - 0.01, shaft.width - 0.12, 0.22, 0.04, bronze, steel)
      const sideSign = umedaFaceMaterial(
        { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Elevators · B2–10F', floor: 'B2', icons: ['elevator'] },
        2.6,
        0.48,
        'osc',
        'Midosuji-side Elevators B2 side',
      )
      b.wall(-hw - 0.032, 3.22, 0, 2.6, 0.48, -pi / 2, sideSign)
      b.wall(hw + 0.032, 3.22, 0, 2.6, 0.48, pi / 2, sideSign)
    }
    // Front (+Z) portal frame facing the B1 concourse / B2 Barchica east lobby
    for (const s of sides) {
      b.block(s * 1.12, h / 2, d - 0.14, 0.56, h, 0.28, champagne, stone)
      b.block(s * 0.84, doorH / 2, d - 0.03, 0.06, doorH, 0.12, 0x514e4d, steel)
    }
    b.block(0, doorH + (h - doorH) / 2, d - 0.14, 1.66, h - doorH - 0.01, 0.28, champagne, stone)
    b.block(0, doorH + 0.18, d + 0.02, 2.2, 0.28, 0.08, 0x514e4d, steel)
    b.wall(0, doorH + 0.18, d + 0.068, 0.36, 0.18, 0, ledMat)
    b.block(0.96, 1.18, d + 0.03, 0.13, 0.42, 0.06, iron, steel)
    for (const off of [-0.087, 0.087]) {
      b.block(0.96, 1.18 + off, d + 0.065, 0.075, 0.07, 0.016, 0xffe2a2, glow)
    }
    b.block(0, 3.16, d + 0.02, 2.74, 0.54, 0.08, iron, steel)
    b.wall(
      0,
      3.16,
      d + 0.068,
      2.64,
      0.48,
      0,
      umedaFaceMaterial(
        { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Elevators · B2–10F', floor: code, icons: ['elevator'] },
        2.64,
        0.48,
        'osc',
        `Midosuji-side Elevators ${code}`,
      ),
    )
  } else if (isUpper && y < 39) {
    // 3F–9F carved elevator hall inside northElevation eastWall pocket
    // (world x ∈ [115.6, 124.4], z ∈ [-75.7, -71.5]), opening West (-X) into LUCUA East.
    const h = y <= 15 ? 2.72 : y === 18 ? 3.52 : y === 22 ? 3.24 : y <= 29.5 ? 3.18 : 5.56
    const uWest = CARILLON_UPPER_LOBBY_BOUNDS.x0 - carillonLift.x // -7.051
    const uEast = CARILLON_UPPER_LOBBY_BOUNDS.x1 - carillonLift.x // +1.749
    const uMid = (uWest + uEast) / 2 // -2.651
    const uSpan = uEast - uWest // 8.80
    const zSouth = CARILLON_UPPER_LOBBY_BOUNDS.z1 - carillonLift.z // +6.133
    const zLobbyMid = (d + zSouth) / 2 // +4.042
    const zLobbyD = zSouth - d // 4.183
    const carStep = (midoBank.x1 - midoBank.x0) / 4 // 2.8125
    const doorLo = -0.86
    const doorHi = 0.86

    // North champagne-limestone elevator bank wall split cleanly around Car #3 doorway
    b.block((uWest + doorLo) / 2, h / 2, d - 0.14, doorLo - uWest, h, 0.24, champagne, stone)
    b.block((doorHi + uEast) / 2, h / 2, d - 0.14, uEast - doorHi, h, 0.24, champagne, stone)
    b.block(0, doorH + (h - doorH) / 2, d - 0.14, doorHi - doorLo, h - doorH, 0.24, champagne, stone)
    // Dark recessed interior shaft enclosure behind Car #3 so open doors never show void
    for (const s of sides) {
      b.block(s * 1.24, h / 2, -0.02, 0.12, h - 0.04, shaft.depth - 0.28, 0x1e2024, pbr.darkCharcoalFrame)
    }
    b.block(0, h / 2, -d + 0.12, 2.6, h - 0.04, 0.12, 0x1e2024, pbr.darkCharcoalFrame)
    b.block(0, h - 0.04, -0.02, 2.6, 0.08, shaft.depth - 0.28, 0x1e2024, pbr.darkCharcoalFrame)

    // Matching closed Cars #1 & #2 (u = -5.625, -2.8125) + interactive Car #3 (u = 0)
    for (const uCar of [-2 * carStep, -carStep, 0]) {
      const active = uCar === 0
      for (const s of sides) {
        b.block(uCar + s * 0.92, doorH / 2, d - 0.02, 0.14, doorH, 0.1, 0x4b4744, steel)
      }
      b.block(uCar, doorH + 0.09, d - 0.02, 1.98, 0.18, 0.1, 0x4b4744, steel)
      b.block(uCar, doorH - 0.01, d + 0.025, 1.66, 0.03, 0.04, 0xfff0d2, glow)
      if (!active) {
        for (const s of sides) {
          b.block(uCar + s * 0.415, doorH / 2, d - 0.05, 0.815, doorH - 0.02, 0.04, 0xb6b6af, steel)
        }
        b.block(uCar, doorH / 2, d - 0.025, 0.02, doorH - 0.02, 0.02, iron, pbr.darkCharcoalFrame)
      }
      // Live idle floor LED indicator above ALL 3 elevator doors (reuses shared ledMat, 0 extra textures)
      b.block(uCar, doorH + 0.25, d + 0.015, 0.4, 0.19, 0.04, 0x201e1a, steel)
      b.wall(uCar, doorH + 0.25, d + 0.042, 0.34, 0.16, 0, ledMat)
      b.block(uCar + 1.08, 1.14, d + 0.015, 0.12, 0.36, 0.05, iron, steel)
      for (const off of [-0.075, 0.075]) {
        b.block(uCar + 1.08, 1.14 + off, d + 0.046, 0.062, 0.062, 0.016, 0xffe2a2, glow)
      }
    }

    // Bilingual hall header above elevator bank + West entrance portal fascia facing LUCUA East
    // On compact 3F/4F, hallHeaderW = 2.08 fits cleanly between Car #1 (-5.385) and Car #2 (-3.053) LEDs.
    const compactMid = y === 26 || y === 29.5
    const hallHeaderY = y <= 15 ? 2.48 : compactMid ? 2.88 : 2.94
    const hallHeaderU = y <= 15 ? -4.22 : uMid
    const hallHeaderW = y <= 15 ? 2.08 : 4.2
    const hallHeaderH = y <= 15 ? 0.34 : compactMid ? 0.36 : 0.44
    b.block(hallHeaderU, hallHeaderY, d + 0.018, hallHeaderW + 0.1, hallHeaderH + 0.06, 0.05, iron, steel)
    b.wall(
      hallHeaderU,
      hallHeaderY,
      d + 0.05,
      hallHeaderW,
      hallHeaderH,
      0,
      umedaFaceMaterial(
        { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Elevators · B2–10F', floor: code, icons: ['elevator'] },
        hallHeaderW,
        hallHeaderH,
        'osc',
        `Midosuji-side Elevators ${code} hall`,
      ),
    )

    // East end wall & South lobby wall framing the carved pocket (West x = uWest stays 100% open!)
    // Offset south wall 0.01 m south of zSouth (-71.50) so its Z- face never coplanar-overlaps station.ts east skin.
    b.block(uEast + 0.04, h / 2, zLobbyMid, 0.08, h, zLobbyD, limestone, stone)
    b.block(uEast - 0.01, 0.1, zLobbyMid, 0.04, 0.2, zLobbyD - 0.08, bronze, steel)
    b.block(uMid, h / 2, zSouth + 0.05, uSpan + 0.08, h, 0.08, limestone, stone)
    b.block(uMid, 0.1, zSouth - 0.01, uSpan - 0.08, 0.2, 0.04, bronze, steel)
    // Acoustic limestone soffit, bronze mouth trim, warm coves & recessed circular downlights
    b.block(uMid, h - 0.04, zLobbyMid, uSpan, 0.08, zLobbyD, ivory, stone)
    b.block(uMid, h - 0.09, d + 0.08, uSpan - 0.16, 0.03, 0.05, warm, glow)
    b.block(uMid, h - 0.09, zSouth - 0.08, uSpan - 0.16, 0.03, 0.05, warm, glow)
    for (const lu of [-5.6, -2.8, 0]) {
      b.block(lu, h - 0.088, zLobbyMid, 0.24, 0.025, 0.24, bronze, steel, 0, 0, 0, discGeo)
      b.block(lu, h - 0.102, zLobbyMid, 0.16, 0.015, 0.16, 0xfff3d8, glow, 0, 0, 0, discGeo)
    }
    // West portal mouth bronze surround + LUCUA-facing wayfinding plaque at u = uWest
    for (const pz of [d + 0.08, zSouth - 0.08]) {
      b.block(uWest + 0.06, h / 2, pz, 0.12, h, 0.16, bronze, steel)
    }
    const mouthSignY = y <= 15 ? 2.48 : compactMid ? 2.88 : 2.94
    const mouthSignH = y <= 15 ? 0.34 : compactMid ? 0.36 : 0.42
    b.block(uWest + 0.06, mouthSignY, zLobbyMid, 0.12, mouthSignH + 0.08, 2.72, iron, steel)
    b.wall(
      uWest - 0.012,
      mouthSignY,
      zLobbyMid,
      2.6,
      mouthSignH,
      -pi / 2,
      umedaFaceMaterial(
        { jp: '御堂筋側 エレベーター', en: 'Midosuji-side Lift · B2–10F', floor: code, icons: ['elevator'] },
        2.6,
        mouthSignH,
        'osc',
        `Midosuji-side Elevators ${code} entry`,
      ),
    )
  } else if (y === 39) {
    // Bright L-shaped 10F Carillon elevator hall (world x ∈ [116.16, 124.12],
    // z ∈ [-75.7, -60.5], y ∈ [39, 43.18]), opening West through z ∈ [-63.3, -60.5]
    // onto 10F East Dining promenade while staying <= 124.02 inside the 124.12 setback cap.
    const h = 4.18
    const uWest = CARILLON_10F_HALL_BOUNDS.x0 - carillonLift.x // -6.49125
    const uInnerWest = 116.25 - carillonLift.x // -6.40125 (0.0125 m clear east of northRoof 116.2375 plaster wall)
    const uEast = CARILLON_10F_HALL_BOUNDS.x1 - carillonLift.x // +1.28875 (world x = 123.94)
    const uHallMid = (uInnerWest + uEast) / 2
    const uHallSpan = uEast - uInnerWest
    const zSouth = -60.49 - carillonLift.z // +17.143 (0.01 m south of -60.50 doorway, 0.03 m north of core)
    const zHallMid = (d + zSouth) / 2
    const zHallD = zSouth - d
    const zDoor0 = CARILLON_10F_PORTAL_Z.z0 - carillonLift.z // +14.333 (world z = -63.3)
    const zDoor1 = CARILLON_10F_PORTAL_Z.z1 - carillonLift.z // +17.133 (world z = -60.5)
    const zDoorMid = (zDoor0 + zDoor1) / 2
    const doorLo = -0.86
    const doorHi = 0.86

    // North champagne-limestone 3-car elevator bank wall split cleanly around Car #3 doorway
    b.block((uInnerWest + doorLo) / 2, h / 2, d - 0.14, doorLo - uInnerWest, h, 0.24, champagne, stone)
    b.block((doorHi + uEast) / 2, h / 2, d - 0.14, uEast - doorHi, h, 0.24, champagne, stone)
    b.block(0, doorH + (h - doorH) / 2, d - 0.14, doorHi - doorLo, h - doorH, 0.24, champagne, stone)
    // Dark recessed interior shaft enclosure behind Car #3 (strictly inside x <= 124.01)
    for (const s of sides) {
      b.block(s * 1.24, h / 2, -0.02, 0.12, h - 0.04, shaft.depth - 0.28, 0x1e2024, pbr.darkCharcoalFrame)
    }
    b.block(0, h / 2, -d + 0.12, 2.6, h - 0.04, 0.12, 0x1e2024, pbr.darkCharcoalFrame)
    b.block(0, h - 0.04, -0.02, 2.6, 0.08, shaft.depth - 0.28, 0x1e2024, pbr.darkCharcoalFrame)

    // Three evenly spaced cars (u = -5.36, -2.68, 0) clearing the west 116.30 glow strip & east 123.94 wall,
    // ALL 3 carrying live floor LED indicators (reusing shared ledMat).
    const carUs = [-5.36, -2.68, 0] as const
    const btnUs = [-4.02, -1.34, 1.12] as const
    for (const [idx, uCar] of carUs.entries()) {
      const active = uCar === 0
      for (const s of sides) {
        b.block(uCar + s * 0.9, doorH / 2, d - 0.02, 0.12, doorH, 0.1, 0x4b4744, steel)
      }
      b.block(uCar, doorH + 0.09, d - 0.02, 1.92, 0.18, 0.1, 0x4b4744, steel)
      b.block(uCar, doorH - 0.01, d + 0.025, 1.66, 0.03, 0.04, 0xfff0d2, glow)
      if (!active) {
        for (const s of sides) {
          b.block(uCar + s * 0.415, doorH / 2, d - 0.05, 0.815, doorH - 0.02, 0.04, 0xb6b6af, steel)
        }
        b.block(uCar, doorH / 2, d - 0.025, 0.02, doorH - 0.02, 0.02, iron, pbr.darkCharcoalFrame)
      }
      b.block(uCar, doorH + 0.25, d + 0.015, 0.4, 0.19, 0.04, 0x201e1a, steel)
      b.wall(uCar, doorH + 0.25, d + 0.042, 0.34, 0.16, 0, ledMat)
      const uBtn = btnUs[idx]
      b.block(uBtn, 1.14, d + 0.015, 0.12, 0.36, 0.05, iron, steel)
      for (const off of [-0.075, 0.075]) {
        b.block(uBtn, 1.14 + off, d + 0.046, 0.062, 0.062, 0.016, 0xffe2a2, glow)
      }
    }

    // Crisp 10F hall header above the 3-car bank
    b.block(-2.68, 3.16, d + 0.018, 4.72, 0.54, 0.05, iron, steel)
    b.wall(
      -2.68,
      3.16,
      d + 0.05,
      4.6,
      0.48,
      0,
      umedaFaceMaterial(
        { jp: 'カリヨン・御堂筋側エレベーター', en: 'Carillon / Midosuji-side Elevators · B2–10F', floor: '10F', icons: ['elevator'] },
        4.6,
        0.48,
        'osc',
        'Midosuji-side Elevators 10F hall',
      ),
    )

    // East interior wall (world x ∈ [123.94, 124.02]) & South interior wall (world z ∈ [-60.49, -60.41])
    b.block(uEast + 0.04, h / 2, zHallMid, 0.08, h, zHallD, limestone, stone)
    b.block(uEast - 0.01, 0.1, zHallMid, 0.04, 0.2, zHallD - 0.08, bronze, steel)
    b.block(uEast - 0.01, h - 0.12, zHallMid, 0.04, 0.18, zHallD - 0.08, bronze, steel)
    for (const pz of [4.8, 7.8, 10.8, 13.8]) {
      b.block(uEast - 0.03, h / 2, pz, 0.06, h - 0.12, 0.18, bronze, steel)
      b.block(uEast - 0.055, h / 2, pz, 0.02, h - 0.6, 0.03, warm, glow)
    }
    // Illuminated directional plaque on East wall facing the 10F Dining entrance portal (lifts are north = left)
    b.block(uEast - 0.02, 2.38, zDoorMid, 0.06, 0.64, 2.92, iron, steel)
    b.wall(
      uEast - 0.058,
      2.38,
      zDoorMid,
      2.8,
      0.56,
      -pi / 2,
      umedaFaceMaterial(
        {
          jp: 'カリヨン・御堂筋側エレベーター',
          en: 'Carillon / Midosuji-side Lift · B2–10F',
          floor: '10F',
          icons: ['elevator'],
          arrow: 'left',
        },
        2.8,
        0.56,
        'osc',
        'Midosuji-side Elevators 10F east guide',
      ),
    )
    b.block(uHallMid, h / 2, zSouth + 0.04, uHallSpan + 0.08, h, 0.08, limestone, stone)
    b.block(uHallMid, 0.1, zSouth - 0.01, uHallSpan - 0.08, 0.2, 0.04, bronze, steel)
    b.block(uHallMid, h - 0.12, zSouth - 0.01, uHallSpan - 0.08, 0.18, 0.04, bronze, steel)

    // Bright coffered acoustic limestone ceiling (top = 43.18 < 43.20) + coves & 3x5 circular downlights
    b.block(uHallMid, h - 0.04, zHallMid, uHallSpan, 0.08, zHallD, ivory, stone)
    b.block(uEast - 0.1, h - 0.09, zHallMid, 0.05, 0.03, zHallD - 0.24, warm, glow)
    b.block(uInnerWest + 0.1, h - 0.09, zHallMid, 0.05, 0.03, zHallD - 0.24, warm, glow)
    for (const lz of [4.0, 7.0, 10.0, 13.0, zDoorMid]) {
      for (const lu of [-4.6, -2.2, 0.0]) {
        b.block(lu, h - 0.088, lz, 0.26, 0.025, 0.26, bronze, steel, 0, 0, 0, discGeo)
        b.block(lu, h - 0.102, lz, 0.18, 0.015, 0.18, 0xfff3d8, glow, 0, 0, 0, discGeo)
      }
    }

    // West doorway portal at world x = 116.16, z ∈ [-63.3, -60.5] (0.01 m clear of split northRoof walls)
    for (const pz of [zDoor0 + 0.06, zDoor1 - 0.06]) {
      b.block(uWest, h / 2, pz, 0.3, h, 0.1, bronze, steel)
    }
    b.block(uWest, (2.88 + h) / 2, zDoorMid, 0.18, h - 2.88, zDoor1 - zDoor0 - 0.04, ivory, stone)
    b.block(uWest, 2.86, zDoorMid, 0.28, 0.04, zDoor1 - zDoor0 - 0.22, warm, glow)
    // West-facing header facing 10F East Dining promenade
    b.block(uWest - 0.08, 3.4, zDoorMid, 0.06, 0.56, 2.66, iron, steel)
    b.wall(
      uWest - 0.118,
      3.4,
      zDoorMid,
      2.56,
      0.48,
      -pi / 2,
      umedaFaceMaterial(
        {
          jp: '10F ルクアダイニング · 御堂筋側エレベーター',
          en: 'Carillon / Midosuji-side Lift · B2–10F',
          floor: '10F',
          icons: ['elevator'],
        },
        2.56,
        0.48,
        'osc',
        'Midosuji-side Elevators 10F dining portal',
      ),
    )
    // East-facing exit header inside the 10F Carillon hall
    b.block(uWest + 0.08, 3.4, zDoorMid, 0.06, 0.56, 2.66, iron, steel)
    b.wall(
      uWest + 0.118,
      3.4,
      zDoorMid,
      2.56,
      0.48,
      pi / 2,
      umedaFaceMaterial(
        { jp: '10F ルクアダイニング', en: '10F LUCUA Dining', floor: '10F', arrow: 'up' },
        2.56,
        0.48,
        'osc',
        'LUCUA Dining 10F exit portal',
      ),
    )
  }

  // Yellow tactile warning pad & ribbed guide strip on the south approach apron
  const padZ = d + shaft.approach
  b.block(0, 0.015, padZ, 1.6, 0.024, 0.42, 0xede730, jrPbr().tactilePbr)
  for (let i = -8; i <= 8; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.033, padZ + j * 0.078, 0.03, 0.014, 0.03, 0xffff51, jrPbr().tactilePbr)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, d + shaft.approach / 2, 0.032, 0.02, shaft.approach - 0.4, 0xfffe42, jrPbr().tactilePbr)
  }
  b.finish(82)

  // Animated landing door leaves sliding open cleanly
  const leafGeo = new T.BoxGeometry(doorHalfW, doorH, 0.042)
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMetal)
    mesh.position.set(0.415 * s, doorH / 2 + 0.02, d - 0.062)
    mesh.userData.slideClosedX = 0.415 * s
    mesh.userData.slideOpenX = 1.18 * s
    g.add(mesh)
    return mesh
  })

  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.415 + 0.765 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function carillonCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'Carillon Midosuji lift cabin'
  g.visible = false
  g.position.set(carillonLift.x, 6, carillonLift.z)
  scene.add(g)

  const b = new Batch(g)
  const stone = oscRetailPbr().champagneLimestone
  const floorStone = jrPbr().flamedGranite
  const w = 2.52,
    d = 3.52,
    h = 2.42,
    hw = w / 2,
    hd = d / 2

  b.block(0, -0.042, 0, w, 0.078, d, darkFloor, floorStone)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, ivory, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, iron, steel)
  for (const x of [-0.58, 0.58]) {
    for (const z of [-0.95, 0, 0.95]) {
      b.block(x, h - 0.018, z, 0.92, 0.024, 0.72, 0xfff1d2, glow)
    }
  }
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, champagne, stone)
    b.block(s * (hw - 0.01), 0.12, 0, 0.04, 0.22, d - 0.12, bronze, steel)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.25, s * (hw - 0.08), 0.92, hd - 0.35, 0.042, ivory, steel)
  }
  b.block(0, h / 2, -hd - 0.03, w - 0.04, h - 0.02, 0.06, limestone, stone)
  b.block(0, 1.44, -hd + 0.015, 1.44, 1.24, 0.03, 0x8ea0a8, steel)
  b.pipe(-hw + 0.16, 0.92, -hd + 0.1, hw - 0.16, 0.92, -hd + 0.1, 0.042, ivory, steel)

  // Door wall returns, overhead LED display, and Car Operating Panel (8 stops: B2–6F)
  for (const s of sides) {
    b.block(s * 1.03, h / 2, hd - 0.035, 0.44, h - 0.04, 0.06, ivory, steel)
  }
  b.block(0, 2.28, hd - 0.035, w - 0.04, 0.28, 0.07, iron, steel)
  b.wall(0, 2.28, hd - 0.078, 0.36, 0.17, pi, ledMat)

  b.block(hw - 0.02, 1.32, hd - 0.56, 0.04, 1.44, 0.46, iron, steel)
  b.wall(hw - 0.046, 1.65, hd - 0.56, 0.38, 0.62, -pi / 2, cabinDirectory())
  const buttonPos = (idx: number): [y: number, z: number] => [
    0.72 + (idx % 6) * 0.092,
    hd - 0.56 + (idx < 6 ? -0.095 : 0.095),
  ]
  for (let i = 0; i < carillonLift.levels.length; i++) {
    const [by, bz] = buttonPos(i)
    b.block(hw - 0.044, by, bz, 0.018, 0.056, 0.14, 0x8f949a, steel)
  }
  b.finish()

  const activeBtn = new T.Mesh(
    new T.BoxGeometry(0.022, 0.064, 0.152),
    new T.MeshBasicMaterial({ color: 0xffd56a, toneMapped: false }),
  )
  activeBtn.visible = false
  g.add(activeBtn)

  const innerGeo = new T.BoxGeometry(0.82, 2.14, 0.04)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.415 * s, 1.07, hd - 0.06)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = 0.415 + 0.765 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select: (to: number, active: boolean) => {
      const idx = carillonLift.levels.indexOf(to)
      activeBtn.visible = active && idx >= 0
      if (idx >= 0) {
        const [by, bz] = buttonPos(idx)
        activeBtn.position.set(hw - 0.048, by, bz)
      }
    },
  }
}

export function carillonLiftArt(scene: T.Scene) {
  const led = floorDisplay('2F')
  const core1F = new T.Group()
  core1F.name = 'Carillon Midosuji 1F lift core'
  scene.add(core1F)
  groundCore(core1F, led.material)

  const portals = carillonLift.levels.map((y, i) => landingPortal(scene, y, carillonLift.numbers[i], led.material))
  const cabin = carillonCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - carillonLift.x, p.z - carillonLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    core1F.visible = dist < 110 && p.y > -2 && p.y < 6.5
    for (const { g, y, slide } of portals) {
      g.visible = dist < 95 && Math.abs(p.y - y) < (y >= 33 ? 6.8 : 4.8)
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) {
      if (dist < 95) {
        let best = 0
        for (let i = 1; i < carillonLift.levels.length; i++) {
          if (Math.abs(carillonLift.levels[i] - p.y) < Math.abs(carillonLift.levels[best] - p.y)) best = i
        }
        led.draw(liftFloor(carillonLift.numbers[best]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(carillonLift.x, ride.y, carillonLift.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}
