import * as T from 'three'
import { Batch, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { facilityBanks, farePositions, umekitaFrame, type FacilityBank } from './concourseFacilityLayout.ts'
import { jrBench, jrFareMachine, jrLockers } from './jrEquipmentKit.ts'
import { westBenchRow } from './umekitaServiceLayout.ts'

const darkFrame = 0x262930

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
    const { count, pitch } = westBenchRow
    jrBench(b, { x: 0, z: westBenchRow.seatU - bank.x, w: w - 0.12, h, d: 0.62, seat: 0.48, count, pitch })
    b.finish(72)
    return
  }

  // Fare adjustment machines (left) + Stainless coin locker bank (right)
  const recess = 0.32
  b.block(0, h / 2, -recess / 2, w, h, d - recess, 0xd4cfc4)
  b.block(0, h - 0.19, front - 0.165, w - 0.004, 0.38, 0.31, darkFrame, steel)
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
  b.wall(0, h - 0.19, front - 0.005, signW, signH, 0, headerMat)

  const positions = farePositions(bank)
  for (const x of positions) jrFareMachine(b, { x, z: front })

  const left = -w / 2 + (positions.length ? positions.length * 1.16 + 0.82 : 0.21)
  const span = w / 2 - 0.24 - left
  if (bank.kind !== 'fare' && span > 1.2)
    jrLockers(b, { x: left + span / 2, z: front - recess / 2, w: span, d: recess, h: h - 0.39 })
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
