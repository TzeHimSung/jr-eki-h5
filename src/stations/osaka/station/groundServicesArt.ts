import { Group, type Object3D } from 'three'
import { glass, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { Shop, plaque, print } from '../districts/interiors/interiorArt.ts'
import { drinks } from '../districts/north/northServices.ts'
import {
  aeonReturns,
  groundDevices,
  midoAeon,
  midoP,
  pickup,
  pickupDrinks,
  sakuraAed,
} from './groundServicesLayout.ts'
import { equipmentArt } from './publicEquipmentArt.ts'
import { drawWallFacility } from './midoSouthDetailsArt.ts'

function passageAtm(b: Shop) {
  const color = midoAeon.color!
  for (const { u, w } of aeonReturns) {
    b.block(u, 1.269, 0.223, w, 2.461, 1.077, color, steel)
    b.block(u, 0.065, 0.224, w + 0.014, 0.101, 1.084, 0x626665, steel)
  }
  b.block(-0.365, 2.428, 0.217, 2.994, 0.344, 1.081, color)
  b.stamp(plaque('イオン銀行', 'AEON Bank', '#b93391', '#ffffff', 676, 82), -0.363, 2.43, 0.762, 2.841, 0.309)
  b.block(-0.373, 2.247, 0.48, 1.594, 0.029, 0.117, 0xffecca, glow)
  b.block(-1.296, 1.206, 0.774, 0.96, 1.336, 0.034, 0x59264b)
  b.stamp(
    print(296, 397, (c, w, h) => {
      c.fillStyle = '#fffafe'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#972056'
      c.fillRect(0, 0, w, 67)
      label(c, 'イオン銀行 ATM', 148, 36, 31, '#ffffff', 720, 'center')
      label(c, 'お取扱いカード', 148, 108, 26, '#3a2f38', 700, 'center')
      for (let j = 0; j < 5; j++) {
        for (let i = 0; i < 3; i++) {
          c.fillStyle = ['#a6256b', '#244a6b', '#517651', '#ce4e34'][(i + 3 * j) % 4]
          c.fillRect(23 + i * 88, 146 + j * 33, 67, 9)
          c.fillStyle = '#958490'
          c.fillRect(23 + i * 88, 163 + j * 33, 52, 5)
        }
      }
      label(c, 'International Cards', 148, 351, 23, '#972056', 680, 'center', w - 10)
    }),
    -1.296,
    1.206,
    0.796,
    0.934,
    1.311,
  )
  b.block(-1.296, 1.206, 0.809, 0.942, 1.315, 0.017, 0xd4ebf6, glass)
  b.block(0.931, 1.503, 0.291, 0.042, 1.342, 0.792, 0xe5d8e2)
  b.block(0.912, 1.503, 0.291, 0.026, 1.31, 0.768, 0xb8cfe0, glass)
  b.stamp(plaque('ATM', 'AEON BANK', '#ae357e', '#ffffff', 206, 94), 0, 0.031, 1.486, 0.69, 0.305, 0, -Math.PI / 2)
}

function pickupBay(b: Shop) {
  const p = b.at(pickup)
  p.block(0, 2.297, -0.038, pickup.w, 0.527, 0.56, 0xbf341f)
  p.stamp(plaque('受取ロッカー', 'pikuraku', '#c53924', '#ffffff', 581, 129), 0, 2.302, 0.249, 2.409, 0.495)
  drinks(b, [pickupDrinks])
  const spot = b.at(midoP)
  spot.block(0, 2.148, -0.031, midoP.w, 0.209, 0.55, 0x3e4345, steel)
  spot.stamp(
    plaque('コインロッカー  P-1', 'Coin Lockers', '#33363d', '#ffffff', 569, 63),
    0,
    2.147,
    0.251,
    2.587,
    0.198,
  )
}

export function groundServicesArt(scene: Object3D) {
  const updates: ((p: Pos) => void)[] = []
  // Keep small locker fittings local to the bank. A terminal in the north
  // concourse must not keep every latch by the taxi rank in the close tier.
  for (const [lo, hi] of [
    [-160, -68],
    [-68, 24],
    [24, 180],
  ]) {
    const devices = groundDevices.filter((a) => a.x >= lo && a.x < hi)
    const root = new Group()
    scene.add(root)
    root.name = 'JR ground luggage and service banks'
    const show = equipmentArt(root, devices)
    if (sakuraAed.x >= lo && sakuraAed.x < hi) drawWallFacility(root, sakuraAed)
    if (devices.includes(midoAeon)) {
      const b = new Shop(root)
      passageAtm(b.at(midoAeon))
      pickupBay(b)
      b.compile()
    }
    updates.push((p: Pos) => {
      root.visible = Math.abs(p.y) < 11 && devices.some((a) => (a.x - p.x) ** 2 + (a.z - p.z) ** 2 < 118 ** 2)
      if (root.visible) show(p)
    })
  }
  return (p: Pos) => {
    for (const show of updates) show(p)
  }
}
