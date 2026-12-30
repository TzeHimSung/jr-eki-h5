import { orientedRect } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { jrBays } from '../city/forecourtLayout.ts'
import { escalatorBanks } from './midoBeltsLayout.ts'
import { northDrinks, northLockers } from './midoNorthLayout.ts'
import { equipment, type RoomName } from './publicEquipmentLayout.ts'
import { platformFareBanks } from './concourseFacilityLayout.ts'

export const groundServices = floorplan()
const g = groundServices.at()
const { devices, locker, atm } = equipment(groundServices)
const north = Math.PI,
  west = -north / 2
const midoN: RoomName = ['御堂筋北口', 'Midosuji North', '御堂筋北口']
const bus: RoomName = ['御堂筋南口巴士站', 'Midosuji South Bus Stop', '御堂筋南口 バスのりば前']
const hotel: RoomName = ['中央南口至樱桥口', 'Granvia Passage', 'ホテルグランヴィア前']
const taxi: RoomName = ['樱桥口出租车站', 'Sakurabashi Taxi Stand', '桜橋口 タクシーのりば前']
const here = (id: string, x: number, z: number, yaw = 0) => ({ id, x, z, y: 0, yaw })

const fare = platformFareBanks.find((a) => a.id === 'sakura')!
export const sakuraAed = {
  id: 'sakuraAed',
  y: 0,
  x: fare.x + fare.w / 2 + 0.938,
  z: fare.z,
  w: 0.741,
  d: 0.35,
  h: 1.87,
  face: 'north',
  kind: 'aed',
} as const
const a = sakuraAed
g.block(a.y, a.x, a.z, a.w, a.d, 0, a.h)
g.pin(
  a.y,
  a.x,
  a.z - 1.36,
  a.id,
  'rail',
  '樱桥口闸内 · AED 急救柜',
  'Sakurabashi Inside · AED',
  '桜橋口改札内 AED',
  '樱桥口精算机旁的红白色柜。',
  'Red and white cabinet next to the fare adjustment machines.',
  {
    arrival: [orientedRect(a.y, a.x, a.z - 1.36, 1.129, 1.296, 0)],
    aliases: ['除颤器', '自動体外式除細動器', 'defibrillator'],
  },
)

// Bank P lies along the north return of the 9/10 escalators inside JR.
const bank = escalatorBanks.find((b) => b.id === 36)!
const [px, pz] = groundServices.at(bank).point(-bank.halfWidth - 0.47, 3.71)
export const midoP = locker(here('midoLockerP', px, pz, bank.yaw - north / 2), 'P-1', 2.658, [
  '御堂筋闸内 9・10 番扶梯',
  'Midosuji Inside 9/10 Escalators',
  '御堂筋改札内 9・10番のりば',
])
export const midoAeon = atm(here('midoAeon', 145.51, 19.22, west), 'aeon', [
  '御堂筋通道 · 地铁 9 号口',
  'Midosuji Concourse · Metro Exit 9',
  '御堂筋コンコース 地下鉄 9 出入口',
])
const booth = groundServices.at(midoAeon)
export const aeonReturns = [-1.296, 1.04].map((u, i) => {
  const w = i ? 0.19 : 1.14
  booth.block(0, u, 0.222, w, 1.082, 0, 2.507)
  return { u, w }
})
locker(here('midoLockerA', 135.05, -61.712), 'A-1', 4.08, midoN)
locker(
  here('midoNorthCash', 106.069, -82.54, north),
  '',
  3.224,
  ['LUCUA 东侧巴士廊', 'LUCUA Bus Arcade', '1階御堂筋北口・ルクア入口道路沿い'],
  'cash',
)
export const pickup = locker(here('midoPikuraku', 104.682, -60.576, north), '', 2.491, midoN, 'pikuraku')
export const pickupDrinks = { ...here('midoPickupDrinks', 102.767, -60.561, north), width: 1.141 }
g.block(0, pickupDrinks.x, pickupDrinks.z, pickupDrinks.width, 0.744, 0, 2)
for (const [i, a] of [pickupDrinks, ...northDrinks].entries()) {
  const frame = groundServices.at(a)
  const id = i ? 'midoNorthDrinks' + i : 'midoPickupDrinks'
  const suffix = i ? ' ' + i : ' · pikuraku'
  frame.pin(
    0,
    0,
    1.418,
    id,
    'rail',
    '御堂筋北口 · 饮料机' + suffix,
    'Midosuji North · Drinks Machine' + suffix,
    '御堂筋北口 飲料自動販売機' + suffix,
    '北口寄存柜旁的饮料机。',
    'By the lockers at Midosuji North.',
    {
      arrival: [orientedRect(0, ...frame.point(0, 1.418), a.width - 0.03, 1.23, a.yaw)],
      aliases: ['自販機', 'Vending machine'],
    },
  )
}
for (const a of northLockers) {
  const frame = groundServices.at(a)
  frame.pin(
    0,
    0,
    1.191,
    'midoLockerB' + a.ref.slice(2),
    'rail',
    '御堂筋北口 · 寄存柜 ' + a.ref,
    'Midosuji North · Lockers ' + a.ref,
    '御堂筋北口 コインロッカー ' + a.ref,
    '北口通廊 B 组寄存柜。',
    'Part of the B locker bank by the north passage.',
    {
      arrival: [orientedRect(0, ...frame.point(0, 1.191), a.width - 0.02, 0.94, a.yaw)],
      aliases: ['储物柜', 'locker'],
    },
  )
}

// D-4..6 are served from the bus side of the same island. Both approaches
// are outside the gates, distinct from the cash-only bank beside South Gate.
for (let i = 0; i < 6; i++) {
  const x = 148.012 + (i % 3) * 2.138
  locker(
    here('groundLockerD' + (i + 1), x, i < 3 ? 41.487 : 42.187, i < 3 ? north : 0),
    'D-' + (i + 1),
    2.113,
    bus,
    'locker',
    0.877,
  )
}
locker(here('midoSouthCoins', 142.914, 42.12), '', 2.873, bus, 'cash', 0.897)
for (let i = 0; i < 5; i++)
  locker(here('groundLockerE' + (i + 1), -23.91 - 4.52 * i, 46.577), 'E-' + (i + 1), 4.432, hotel)
locker(here('sakuraLockerF', -56.53, 61.411, north), 'F-1', 4.245, hotel)
for (let i = 0; i < 2; i++) {
  locker(here('groundLockerG' + (i + 1), -86.057 - 3.35 * i, 63.245, north), 'G-' + (i + 1), 3.302, [
    '樱桥口梯旁',
    'Sakurabashi Stairs',
    '桜橋口 階段横',
  ])
}
for (let i = 0; i < 6; i++) {
  const x = -97.962 - i * 3.004
  for (const d of [-1, 1]) {
    const no = i + (d > 0 ? 1 : 7)
    // Opposing stops are 0.454 m apart. H-1 and H-12 face the outer aisles.
    const depth = no === 1 || no === 12 ? undefined : 0.44
    locker(here('groundLockerH' + no, x + d * 0.341, 61.647, -d * west), 'H-' + no, 3.73, taxi, 'locker', 0.604, depth)
  }
}
const bay = jrBays.find((a) => a.number === 6)!
locker(here('highwayLockerY', bay.x + 2.624, -81.579, north), 'Y', 4.921, [
  'JR 高速巴士 6 号站台对面',
  'JR Highway Bus Bay 6',
  'JR高速バス 6番のりば前',
])
export const groundDevices = devices
