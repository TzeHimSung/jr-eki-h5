import * as T from 'three'
import { Batch, solid, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { facilityBanks, farePositions, umekitaFrame, type FacilityBank } from './concourseFacilityLayout.ts'
import { servicePanel } from './serviceScreens.ts'

const oak = 0x9c7852
const darkFrame = 0x262930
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

  // Fare adjustment machines (left) + Stainless coin locker bank (right)
  b.block(0, h / 2, -0.04, w, h, d - 0.08, 0xd4cfc4)
  b.block(0, h - 0.19, front - 0.01, w, 0.38, 0.1, darkFrame, steel)
  const signW = Math.min(w - 0.5, 5.8)
  const signH = 0.34
  const headerMat = umedaFaceMaterial(
    {
      jp: bank.titleJp ?? 'のりこし精算機・コインロッカー',
      en: bank.titleEn ?? 'Fare Adjustment · Coin Lockers',
      icons: bank.kind === 'fare' ? ['ticket'] : bank.kind === 'locker' ? ['locker'] : ['ticket', 'locker'],
      align: 'center',
    },
    signW,
    signH,
    'jrDark',
    `JR fare lockers ${bank.id}`,
  )
  b.wall(0, h - 0.19, front + 0.05, signW, signH, 0, headerMat)

  const positions = farePositions(bank)
  for (const mx of positions) {
    // JR West yellow-topped fare adjustment machine housing
    b.block(mx, 0.96, front - 0.14, 0.94, 1.88, 0.28, fareNavy, steel)
    b.block(mx, 1.88, front - 0.12, 0.96, 0.18, 0.3, fareYellow, solid)
    servicePanel(b,'fare',mx,1.38,front+0.019,0.56,0.42)
    b.block(mx, 0.96, front + 0.02, 0.64, 0.14, 0.08, silver, steel)
  }

  // Coin lockers fill the rest of the bay
  const lockerX0 = -w / 2 + (positions.length ? positions.length * 1.16 + 0.82 : 0.21)
  const lockerW = w / 2 - 0.24 - lockerX0
  if (bank.kind !== 'fare' && lockerW > 1.2) {
    const cols = Math.max(2, Math.floor(lockerW / 0.62))
    const colW = lockerW / cols
    b.block(lockerX0 + lockerW / 2, 1.0, front - 0.14, lockerW, 1.94, 0.26, 0x5c636b, steel)
    for (let c = 0; c < cols; c++) {
      const lx = lockerX0 + (c + 0.5) * colW
      if(c===Math.floor(cols/2)){
        b.block(lx,1.021,front+0.004,colW-0.051,1.791,0.04,darkFrame,steel)
        servicePanel(b,'locker',lx,1.41,front+0.03,0.384,0.266)
        servicePanel(b,'reader',lx,1.069,front+0.031,0.216,0.161)
        continue
      }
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

  return (p: Pos) => {
    worldGroup.visible = p.y >= -3 && p.y <= 18 && p.x > -180 && p.x < 95 && Math.abs(p.z) < 105
    umekitaGroup.visible = p.y < 1 && p.y >= -13 && Math.hypot(p.x - umekitaFrame.x, p.z - umekitaFrame.z) < 115
  }
}
