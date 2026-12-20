import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { platformAt, platforms } from './rail.ts'

export const platformAmenityPlan = floorplan()

export type WaitingRoomSpec = Site & {
  readonly id: string
  readonly platform: number
  readonly y: number
  readonly length: number
  readonly depth: number
  readonly height: number
  readonly underground: boolean
}

export type PlatformKioskSpec = Site & {
  readonly id: string
  readonly platform: number
  readonly y: number
  readonly kind: 'heart' | 'menya'
  readonly jp: string
  readonly en: string
  readonly length: number
  readonly depth: number
  readonly height: number
}

export type VendingBankSpec = Site & {
  readonly platform: number
  readonly y: number
  readonly length: number
  readonly depth: number
  readonly height: number
}

const byNumber = new Map(platforms.map((p) => [p.number, p]))

function addWaitingRoom(
  platform: number,
  x: number,
  length: number,
  depth: number,
  id: string,
  zh: string,
  en: string,
  jp: string,
  infoZh: string,
  infoEn: string,
): WaitingRoomSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const height = p.y < 0 ? 2.84 : 2.88
  const frame = platformAmenityPlan.at(site)
  frame.block(p.y, 0, 0, length, depth, 0, height)
  frame.pin(p.y, 0, depth / 2 + 1.15, id, 'rail', zh, en, jp, infoZh, infoEn)
  return {
    id,
    platform,
    x: site.x,
    z: site.z,
    yaw: site.yaw,
    y: p.y,
    length,
    depth,
    height,
    underground: p.y < 0,
  }
}

function addPlatformKiosk(
  platform: number,
  x: number,
  kind: 'heart' | 'menya',
  id: string,
  zh: string,
  en: string,
  jp: string,
  infoZh: string,
  infoEn: string,
): PlatformKioskSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const length = 4.5
  const depth = 1.96
  const height = 2.86
  const frame = platformAmenityPlan.at(site)
  frame.block(p.y, 0, 0, length, depth, 0, height)
  frame.pin(p.y, 0, depth / 2 + 1.15, id, 'mall', zh, en, jp, infoZh, infoEn)
  return {
    id,
    platform,
    x: site.x,
    z: site.z,
    yaw: site.yaw,
    y: p.y,
    kind,
    jp,
    en,
    length,
    depth,
    height,
  }
}

function addVendingBank(platform: number, x: number): VendingBankSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const length = 2.55
  const depth = 0.9
  const height = 1.94
  platformAmenityPlan.at(site).block(p.y, 0, 0, length, depth, 0, height)
  return {
    platform,
    x: site.x,
    z: site.z,
    yaw: site.yaw,
    y: p.y,
    length,
    depth,
    height,
  }
}

// 7 glazed air-conditioned waiting rooms on JR Osaka mainline & Umekita islands
// (all positioned inside clear centerline spans with >= 3.4 m aisles on both sides).
export const platformWaitingRooms: readonly WaitingRoomSpec[] = [
  addWaitingRoom(
    3,
    -164.0,
    7.2,
    2.18,
    'waitingRoom34',
    '3・4番站台空调候车室',
    'Platform 3/4 Waiting Room',
    '3・4番のりば 待合室',
    'JR 宝冢线与山阴方向特急 3・4 番站台西侧空调玻璃候车室，内设木质长椅与自动移门。',
    'Air-conditioned glass waiting room on the west end of Platforms 3 and 4 for Takarazuka Line and San-in limited express passengers.',
  ),
  addWaitingRoom(
    5,
    -133.7,
    5.6,
    2.18,
    'waitingRoom56',
    '5・6番站台空调候车室',
    'Platform 5/6 Waiting Room',
    '5・6番のりば 待合室',
    'JR 神户线 5・6 番站台中央西侧空调玻璃候车室，邻近樱桥口楼梯与站台便利店。',
    'Air-conditioned glass waiting room on Platforms 5 and 6 near the Sakurabashi stairs and platform kiosk.',
  ),
  addWaitingRoom(
    7,
    -111.7,
    5.6,
    2.34,
    'waitingRoom78',
    '7・8番站台空调候车室',
    'Platform 7/8 Waiting Room',
    '7・8番のりば 待合室',
    'JR 京都线 7・8 番宽阔站台中央空调候车室，候车视线开阔，两侧均可直接前往站台门。',
    'Air-conditioned glass waiting room along the central spine of Platforms 7 and 8 serving JR Kyoto Line commuters.',
  ),
  addWaitingRoom(
    9,
    -164.0,
    7.2,
    2.18,
    'waitingRoom910',
    '9・10番站台空调候车室',
    'Platform 9/10 Waiting Room',
    '9・10番のりば 待合室',
    'JR 京都线新快速与特急 9・10 番站台西侧空调候车室。',
    'Air-conditioned glass waiting room on Platforms 9 and 10 for Kyoto-bound Special Rapid and express services.',
  ),
  addWaitingRoom(
    11,
    -164.0,
    7.2,
    2.18,
    'waitingRoom11',
    '11番站台雷鸟号候车室',
    'Platform 11 Waiting Room',
    '11番のりば 待合室',
    '北陆方向特急雷鸟号专用 11 番站台西侧空调玻璃候车室，靠近西口联络通道一侧乘车位置。',
    'Air-conditioned glass waiting room on the west half of Platform 11 for Limited Express Thunderbird passengers.',
  ),
  addWaitingRoom(
    21,
    -157.8,
    7.4,
    2.24,
    'waitingRoom2122',
    '梅北 21・22番站台候车室',
    'Umekita 21/22 Waiting Room',
    'うめきた 21・22番のりば 待合室',
    '梅北地下站台 21・22 番线（关西机场特急 Haruka 与大阪东线）空调玻璃候车室。',
    'Air-conditioned glass waiting room on Umekita underground Platforms 21 and 22 for HARUKA and Osaka Higashi Line.',
  ),
  addWaitingRoom(
    23,
    -157.8,
    7.4,
    2.24,
    'waitingRoom2324',
    '梅北 23・24番站台候车室',
    'Umekita 23/24 Waiting Room',
    'うめきた 23・24番のりば 待合室',
    '梅北地下站台 23・24 番线（京都方向特急与大阪东线）空调玻璃候车室。',
    'Air-conditioned glass waiting room on Umekita underground Platforms 23 and 24 for Kyoto-bound express and Osaka Higashi Line.',
  ),
]

// 2 busy mainline platform kiosks complementing Platform 11's Heart-in & Tabi Bento.
export const platformKiosks: readonly PlatformKioskSpec[] = [
  addPlatformKiosk(
    5,
    -111.7,
    'heart',
    'kiosk56',
    '7-Eleven Heart-in · 5/6番站台',
    '7-Eleven Heart-in · Platform 5/6',
    'セブン-イレブン ハートイン 5・6番ホーム店',
    '位于 JR 神户线 5・6 番站台中央的站台便利店，供应饮品、饭团、车票小食与报纸。',
    'Platform convenience kiosk on JR Kobe Line Platforms 5 and 6 for drinks, onigiri and quick travel snacks.',
  ),
  addPlatformKiosk(
    7,
    -133.7,
    'menya',
    'kiosk78',
    '面家・Kiosk · 7/8番站台',
    'Menya & Kiosk · Platform 7/8',
    '麺家・キヨスク 7・8番ホーム店',
    '位于 JR 京都线 7・8 番站台的立食乌冬荞麦面与便当小卖亭。',
    'Classic JR West standing noodle bar and kiosk on Platforms 7 and 8 serving udon, soba and express bentos.',
  ),
]

// 16 CURICO ICOCA beverage vending & 3-stream recycling clusters (2 per island across all 8 platforms).
export const platformVendingBanks: readonly VendingBankSpec[] = [
  addVendingBank(1, -133.7),
  addVendingBank(1, -15.2),
  addVendingBank(3, -133.7),
  addVendingBank(3, -111.7),
  addVendingBank(5, -226.8),
  addVendingBank(5, 131.2),
  addVendingBank(7, -208.7),
  addVendingBank(7, 131.2),
  addVendingBank(9, -226.8),
  addVendingBank(9, -133.7),
  addVendingBank(11, -133.7),
  addVendingBank(11, -15.2),
  addVendingBank(21, -243.2),
  addVendingBank(21, -132.5),
  addVendingBank(23, -243.2),
  addVendingBank(23, -132.5),
]
