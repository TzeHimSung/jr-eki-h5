import * as T from 'three'
import { Batch, glow, solid, steel, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { facilityBanks, umekitaFrame, type FacilityBank } from './concourseFacilityLayout.ts'

const timber = 0x7b583a
const oak = 0x9c7852
const darkFrame = 0x262930
const limestone = 0xe3ddd2
const silver = 0xb9bec2
const fareYellow = 0xe8b923
const fareNavy = 0x233852

function yawOf(face: FacilityBank['face']) {
  return face === 'south' ? 0 : face === 'north' ? Math.PI : face === 'east' ? Math.PI / 2 : -Math.PI / 2
}

function drawBank(parent: T.Group, bank: FacilityBank) {
  const g = new T.Group()
  g.name = 'JR facility ' + bank.id
  g.position.set(bank.x, bank.y, bank.z)
  g.rotation.y = yawOf(bank.face)
  parent.add(g)

  const b = new Batch(g)
  // In local coords after rotation: width along local X, depth along local Z, front is +Z.
  const isEW = bank.face === 'east' || bank.face === 'west'
  const w = isEW ? bank.d : bank.w
  const d = isEW ? bank.w : bank.d
  const h = bank.h
  const front = d / 2

  if (bank.kind === 'bench') {
    b.block(0, 0.44, 0.04, w - 0.16, 0.08, d - 0.16, oak)
    b.block(0, 0.72, -front + 0.14, w - 0.16, 0.42, 0.08, oak)
    for (let x = -w / 2 + 0.45; x <= w / 2 - 0.44; x += 1.45) {
      b.block(x, 0.22, 0.04, 0.08, 0.44, d - 0.24, darkFrame, steel)
    }
    b.finish(72)
    return
  }

  if (bank.kind === 'restroom') {
    // Architectural slatted-timber restroom portico (private interior stays closed).
    b.block(0, h / 2, -0.06, w, h, d - 0.12, limestone)
    b.block(0, 0.14, front - 0.04, w, 0.28, 0.08, darkFrame, steel)
    b.block(0, h - 0.18, front - 0.02, w, 0.36, 0.12, darkFrame, steel)
    b.block(0, h - 0.38, front, w - 0.2, 0.045, 0.06, warm, glow)

    const slats = Math.max(10, Math.floor((w - 0.6) / 0.26))
    for (let i = 0; i <= slats; i++) {
      const sx = -w / 2 + 0.3 + ((w - 0.6) * i) / slats
      // Leave clean shadowed entry alcove bands on left & right third
      const inDoor = Math.abs(sx + w * 0.24) < 0.72 || Math.abs(sx - w * 0.24) < 0.72
      if (inDoor) continue
      b.block(sx, (h - 0.42) / 2 + 0.14, front - 0.05, 0.08, h - 0.56, 0.11, oak)
    }
    // Recessed entry bays with colored directional baffle walls (men blue, women red)
    for (const [side, accent] of [
      [-1, 0x1e5c9a],
      [1, 0xb83645],
    ] as const) {
      const dx = side * w * 0.24
      b.block(dx, 1.18, front - 0.18, 1.48, 2.26, 0.12, 0x2a2d34)
      b.block(dx, 1.18, front - 0.08, 1.16, 2.16, 0.04, accent)
      b.block(dx, 2.22, front - 0.02, 1.56, 0.08, 0.12, darkFrame, steel)
    }
    const signW = Math.min(5.2, w - 0.8)
    const signH = 0.34
    const mat = umedaFaceMaterial(
      {
        jp: bank.titleJp ?? 'お手洗い',
        en: bank.titleEn ?? 'Restrooms',
        icons: ['restroom'],
        align: 'center',
      },
      signW,
      signH,
      'jrDark',
      `JR restroom ${bank.id}`,
    )
    b.wall(0, h - 0.18, front + 0.05, signW, signH, 0, mat)
    b.finish(78)
    return
  }

  // Fare adjustment machines (left) + Stainless coin locker bank (right)
  b.block(0, h / 2, -0.04, w, h, d - 0.08, 0xd4cfc4)
  b.block(0, h - 0.19, front - 0.01, w, 0.38, 0.1, darkFrame, steel)
  const signW = Math.min(w - 0.5, 5.8)
  const signH = 0.34
  const headerMat = umedaFaceMaterial(
    {
      jp: bank.titleJp ?? 'のりこし精算機・コインロッカー',
      en: bank.titleEn ?? 'Fare Adjustment · Coin Lockers',
      icons: ['ticket', 'locker'],
      align: 'center',
    },
    signW,
    signH,
    'jrDark',
    `JR fare lockers ${bank.id}`,
  )
  b.wall(0, h - 0.19, front + 0.05, signW, signH, 0, headerMat)

  const machines = w >= 9 ? 3 : 2
  const machineSpan = machines * 1.16 + 0.34
  const startX = -w / 2 + 0.28
  for (let i = 0; i < machines; i++) {
    const mx = startX + 0.58 + i * 1.16
    // JR West yellow-topped fare adjustment machine housing
    b.block(mx, 0.96, front - 0.14, 0.94, 1.88, 0.28, fareNavy, steel)
    b.block(mx, 1.88, front - 0.12, 0.96, 0.18, 0.3, fareYellow, solid)
    b.block(mx, 1.38, front + 0.01, 0.56, 0.42, 0.02, 0xd8f0ff, glow)
    b.block(mx, 0.96, front + 0.02, 0.64, 0.14, 0.08, silver, steel)
  }

  // Coin lockers fill the rest of the bay
  const lockerX0 = startX + machineSpan + 0.2
  const lockerW = w / 2 - 0.24 - lockerX0
  if (lockerW > 1.2) {
    const cols = Math.max(2, Math.floor(lockerW / 0.62))
    const colW = lockerW / cols
    b.block(lockerX0 + lockerW / 2, 1.0, front - 0.14, lockerW, 1.94, 0.26, 0x5c636b, steel)
    for (let c = 0; c < cols; c++) {
      const lx = lockerX0 + (c + 0.5) * colW
      for (let r = 0; r < 4; r++) {
        b.block(
          lx,
          0.32 + r * 0.45,
          front + 0.005,
          colW - 0.06,
          0.39,
          0.03,
          c % 2 === 0 ? silver : 0xaeb5bc,
          steel,
        )
      }
    }
  }
  b.finish(78)
}

function ekiMarchePortal(scene: T.Scene) {
  // Overhead timber & warm-glow entrance arch facing Eki Marche Osaka Gate (x=-48, z=4)
  // spanning the open 19 m entrance gap between ekiNorth (z=-7) and ekiMarket (z=12).
  // Bottom clearance is y=2.98 m (zero walkway or sightline obstruction).
  const g = new T.Group()
  g.name = 'Eki Marche Osaka Entrance Portal'
  scene.add(g)
  const b = new Batch(g)
  const x = -62.4
  const zMid = 2.5
  const span = 19.0
  b.block(x, 3.52, zMid, 0.46, 0.92, span, timber)
  b.block(x, 3.04, zMid, 0.52, 0.09, span, darkFrame, steel)
  b.block(x, 3.08, zMid, 0.54, 0.04, span - 0.6, warm, glow)
  for (let z = -6.2; z <= 11.2; z += 1.45) {
    b.block(x, 3.52, z, 0.52, 0.86, 0.08, oak)
  }
  const signW = 7.4
  const signH = 0.72
  const portalMat = umedaFaceMaterial(
    { jp: 'エキマルシェ大阪', en: 'EKIMARCHE OSAKA · Dining & Sweets', align: 'center' },
    signW,
    signH,
    'osc',
    'Eki Marche Osaka entrance portal',
  )
  b.wall(x + 0.25, 3.52, zMid, signW, signH, Math.PI / 2, portalMat)
  b.wall(x - 0.25, 3.52, zMid, signW, signH, -Math.PI / 2, portalMat)

  // Overhead double-sided entrance banner for Eki Marche Osaka UMEST centered cleanly over the Sakurabashi walkway
  const umestX = -132.2
  const umestZ = -21.0
  const umestMat = umedaFaceMaterial(
    { jp: 'エキマルシェ大阪 UMEST', en: 'EKIMARCHE OSAKA UMEST · West Dining', align: 'center' },
    4.6,
    0.62,
    'osc',
    'Eki Marche UMEST banner',
  )
  b.block(umestX, 3.36, umestZ, 4.78, 0.7, 0.16, darkFrame, steel)
  for (const s of [-1, 1]) {
    b.block(umestX + s * 1.9, 3.92, umestZ, 0.05, 0.48, 0.05, silver, steel)
    b.wall(umestX, 3.36, umestZ + s * 0.09, 4.6, 0.62, s > 0 ? 0 : Math.PI, umestMat)
  }
  b.finish(90)
  return (p: Pos) => {
    g.visible = p.y >= -2 && p.y <= 8 && p.x > -210 && p.x < 10 && Math.abs(p.z) < 90
  }
}

export function concourseFacilities(scene: T.Scene) {
  const worldGroup = new T.Group()
  worldGroup.name = 'JR Concourse Facilities'
  scene.add(worldGroup)

  const umekitaGroup = new T.Group()
  umekitaGroup.name = 'Umekita Paid Concourse Facilities'
  umekitaGroup.position.set(umekitaFrame.x, 0, umekitaFrame.z)
  umekitaGroup.rotation.y = umekitaFrame.yaw
  scene.add(umekitaGroup)

  for (const bank of facilityBanks) {
    drawBank(bank.local === 'umekita' ? umekitaGroup : worldGroup, bank)
  }
  const showPortal = ekiMarchePortal(scene)

  return (p: Pos) => {
    worldGroup.visible = p.y >= -3 && p.y <= 18 && p.x > -180 && p.x < 95 && Math.abs(p.z) < 105
    umekitaGroup.visible = p.y < 1 && p.y >= -13 && Math.hypot(p.x - umekitaFrame.x, p.z - umekitaFrame.z) < 115
    showPortal(p)
  }
}
