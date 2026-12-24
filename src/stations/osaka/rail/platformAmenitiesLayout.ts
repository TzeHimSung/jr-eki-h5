import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { platformAt, platformFixtures, platformPosts, platforms, tracks } from './rail.ts'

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
  readonly kind: 'kiosk'
  readonly jp: string
  readonly en: string
  readonly length: number
  readonly depth: number
  readonly height: number
}

export type StaffBoothSpec = Site & {
  readonly id: string
  readonly platform: number
  readonly y: number
  readonly jp: string
  readonly en: string
  readonly length: number
  readonly depth: number
  readonly height: number
}

export type SmokeControlCoreSpec = Site & {
  readonly id: string
  readonly platform: number
  readonly y: number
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

export type PlatformBenchSpec = Site & {
  readonly id: string
  readonly platform: number
  readonly y: number
  readonly length: number
  readonly depth: number
  readonly height: number
  readonly underground: boolean
}

export type PlatformAedSpec = Site & {
  readonly id: string
  readonly platform: number
  readonly y: number
  readonly mount: 'post-west' | 'fixture-east'
}

export type EmergencyUnitSpec = Site & {
  readonly id: string
  readonly platform: number
  readonly y: number
  readonly host: 'post' | 'fixture' | 'booth' | 'core'
  readonly hasButton: boolean
  readonly hasIntercom: boolean
  readonly hasBeacon: boolean
  readonly mountOffsetX: number
  readonly beaconY: number
}

export type OverheadSafetyKind = 'itv' | 'repeater' | 'mirror'

export type OverheadSafetySpec = Site & {
  readonly id: string
  readonly platform: number
  readonly trackNumber: number
  readonly trackSide: 1 | -1
  readonly direction: 1 | -1
  readonly y: number
  readonly mountY: number
  readonly ceilingY: number
  readonly kind: OverheadSafetyKind
  readonly underground: boolean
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
  id: string,
  zh: string,
  en: string,
  jp: string,
  infoZh: string,
  infoEn: string,
): PlatformKioskSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const length = 4.6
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
    kind: 'kiosk',
    jp,
    en,
    length,
    depth,
    height,
  }
}

function addStaffBooth(
  platform: number,
  x: number,
  length: number,
  depth: number,
  id: string,
  jp: string,
  en: string,
): StaffBoothSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const height = 2.86
  platformAmenityPlan.at(site).block(p.y, 0, 0, length, depth, 0, height)
  return {
    id,
    platform,
    x: site.x,
    z: site.z,
    yaw: site.yaw,
    y: p.y,
    jp,
    en,
    length,
    depth,
    height,
  }
}

function addSmokeControlCore(platform: number, x: number, id: string): SmokeControlCoreSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const length = 2.2
  const depth = 1.44
  const height = 2.76
  platformAmenityPlan.at(site).block(p.y, 0, 0, length, depth, 0, height)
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

function addBenchCluster(platform: number, x: number, tag: string): PlatformBenchSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const length = 3.0
  const depth = 0.84
  const height = 0.94
  platformAmenityPlan.at(site).block(p.y, 0, 0, length, depth, 0, height)
  return {
    id: `bench_${platform}_${tag}`,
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
    'JR 神户线 5・6 番站台中央西侧空调玻璃候车室，邻近樱桥口楼梯与站台站务室。',
    'Air-conditioned glass waiting room on Platforms 5 and 6 near the Sakurabashi stairs and platform staff booth.',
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

// Authentic 2026-12-15 elevated platform kiosk: 7-Eleven Kiosk Platform 1/2
// (complementing Platform 11's Heart-in & Tabi Bento in jrStandsLayout.ts;
// legacy closed kiosks on Platforms 5/6 & 7/8 are converted into staff duty
// booths, FR smoke-extraction control cores, and CURICO + bench clusters).
export const platformKiosks: readonly PlatformKioskSpec[] = [
  addPlatformKiosk(
    1,
    -111.7,
    'kiosk12',
    '7-Eleven Kiosk · 1/2番站台',
    '7-Eleven Kiosk · Platform 1/2',
    'セブン-イレブン キヨスク 1番のりば',
    '位于大阪环状线 1・2 番站台中央西侧的开放式站台便利亭，供应冷热饮品、饭团、轻食与车票小件。',
    'Compact open-front 7-Eleven Kiosk on Osaka Loop Line Platforms 1 and 2 offering chilled drinks, onigiri and quick travel snacks.',
  ),
]

// 6 glass-walled JR West station staff duty booths (駅員詰所) across all elevated islands
// (including Platform 5/6 x=-111.7 replacing the closed legacy kiosk slot).
export const platformStaffBooths: readonly StaffBoothSpec[] = [
  addStaffBooth(1, 26.5, 4.2, 1.84, 'staffBooth12', '1・2番 駅員詰所', 'Station Staff · Platforms 1/2'),
  addStaffBooth(3, -124.2, 4.2, 1.84, 'staffBooth34', '3・4番 駅員詰所', 'Station Staff · Platforms 3/4'),
  addStaffBooth(5, -111.7, 4.2, 1.84, 'staffBooth56', '5・6番 駅員詰所', 'Station Staff · Platforms 5/6'),
  addStaffBooth(7, -124.2, 4.2, 1.84, 'staffBooth78', '7・8番 駅員詰所', 'Station Staff · Platforms 7/8'),
  addStaffBooth(9, -111.7, 4.2, 1.84, 'staffBooth910', '9・10番 駅員詰所', 'Station Staff · Platforms 9/10'),
  addStaffBooth(11, 26.5, 4.0, 1.78, 'staffBooth11', '11番 駅員詰所', 'Station Staff · Platform 11'),
]

// 3 FR smoke-extraction control cores (排煙制御盤・設備コア) on Platforms 3/4, 5/6 and 7/8
// (Platform 7/8 x=-133.7 replaces the legacy inaccurate 7/8 Menya kiosk slot).
export const platformControlCores: readonly SmokeControlCoreSpec[] = [
  addSmokeControlCore(3, -15.2, 'controlCore34'),
  addSmokeControlCore(5, -15.2, 'controlCore56'),
  addSmokeControlCore(7, -133.7, 'controlCore78'),
]

// 18 CURICO ICOCA beverage vending & 3-stream recycling clusters across all 8 islands
// (including mid-platform clusters on Platforms 5/6 & 7/8).
export const platformVendingBanks: readonly VendingBankSpec[] = [
  addVendingBank(1, -133.7),
  addVendingBank(1, -15.2),
  addVendingBank(3, -133.7),
  addVendingBank(3, -111.7),
  addVendingBank(5, -226.8),
  addVendingBank(5, -124.2),
  addVendingBank(5, 131.2),
  addVendingBank(7, -208.7),
  addVendingBank(7, -15.2),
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

// 34 dense mid-platform & east/west extension waiting bench clusters (3.0 x 0.84 x 0.94 m),
// all grounded on deck with collision solids and >= 2.6 m walkway clearance on both sides.
export const platformBenches: readonly PlatformBenchSpec[] = [
  // Platform 1/2 (Loop Line)
  addBenchCluster(1, -165.0, 'w1'),
  addBenchCluster(1, -144.8, 'w2'),
  addBenchCluster(1, -65.3, 'm1'),
  addBenchCluster(1, -54.0, 'm2'),
  addBenchCluster(1, -5.5, 'br'),
  // Platform 3/4 (JR Takarazuka Line)
  addBenchCluster(3, -144.8, 'w1'),
  addBenchCluster(3, -65.3, 'm1'),
  addBenchCluster(3, -54.0, 'm2'),
  addBenchCluster(3, 122.0, 'e1'),
  // Platform 5/6 (JR Kobe Line, incl. west & east extensions)
  addBenchCluster(5, -209.5, 'wx'),
  addBenchCluster(5, -164.5, 'w1'),
  addBenchCluster(5, -65.3, 'm1'),
  addBenchCluster(5, -54.0, 'm2'),
  addBenchCluster(5, 122.0, 'e1'),
  addBenchCluster(5, 144.5, 'ex'),
  // Platform 7/8 (JR Kyoto Line, incl. west & east extensions)
  addBenchCluster(7, -225.5, 'wx'),
  addBenchCluster(7, -164.5, 'w1'),
  addBenchCluster(7, -65.3, 'm1'),
  addBenchCluster(7, -54.0, 'm2'),
  addBenchCluster(7, 122.0, 'e1'),
  addBenchCluster(7, 156.5, 'ex'),
  // Platform 9/10 (JR Kyoto Line, incl. west extensions)
  addBenchCluster(9, -241.5, 'wx1'),
  addBenchCluster(9, -209.5, 'wx2'),
  addBenchCluster(9, -65.3, 'm1'),
  addBenchCluster(9, -54.0, 'm2'),
  addBenchCluster(9, -15.2, 'm3'),
  // Platform 11 (Thunderbird, incl. west windscreen glass wall & east end)
  addBenchCluster(11, -144.8, 'w1'),
  addBenchCluster(11, -124.2, 'w2'),
  addBenchCluster(11, -65.3, 'm1'),
  addBenchCluster(11, 115.5, 'e1'),
  // Umekita B2 (21/22 & 23/24)
  addBenchCluster(21, -250.5, 'w1'),
  addBenchCluster(21, -175.0, 'm1'),
  addBenchCluster(23, -250.5, 'w1'),
  addBenchCluster(23, -175.0, 'm1'),
]

// 11 Official JR Osaka Elevated Platform AED Cabinets (per floor_all_jr_osaka_premises.pdf p.3):
// P1/2 (near stair 81 & stair 44), P3/4 (35 & 43), P5/6 (34 & 41), P7/8 (33 & 39), P9/10 (32 & 37), P11 (45).
const aedDefs: readonly {
  readonly id: string
  readonly platform: number
  readonly x: number
  readonly mount: 'post-west' | 'fixture-east'
}[] = [
  { id: 'aed_1_west', platform: 1, x: -158, mount: 'post-west' },
  { id: 'aed_1_east', platform: 1, x: 53.2, mount: 'post-west' },
  { id: 'aed_3_central', platform: 3, x: -39, mount: 'post-west' },
  { id: 'aed_3_east', platform: 3, x: 79.914, mount: 'fixture-east' },
  { id: 'aed_5_central', platform: 5, x: -39, mount: 'post-west' },
  { id: 'aed_5_east', platform: 5, x: 79.914, mount: 'fixture-east' },
  { id: 'aed_7_central', platform: 7, x: -39, mount: 'post-west' },
  { id: 'aed_7_east', platform: 7, x: 79.914, mount: 'fixture-east' },
  { id: 'aed_9_central', platform: 9, x: -39, mount: 'post-west' },
  { id: 'aed_9_east', platform: 9, x: 79.914, mount: 'fixture-east' },
  { id: 'aed_11_east', platform: 11, x: 86, mount: 'fixture-east' },
]

export const platformAeds: readonly PlatformAedSpec[] = aedDefs.map((d) => {
  const p = byNumber.get(d.platform)!
  const site = platformAt(p, d.x)
  return {
    id: d.id,
    platform: d.platform,
    x: site.x,
    z: site.z,
    yaw: site.yaw,
    y: p.y,
    mount: d.mount,
  }
})

const aedPostKeys = new Set(
  aedDefs.filter((d) => d.mount === 'post-west').map((d) => `${d.platform}:${Math.round(d.x)}`),
)

// Dense <=25 m emergency stop buttons + intercoms + column-top red flashing alarm lamps (非常報知灯)
// across all elevated Platforms 1-11 (posts, fixtures, staff booths & control cores).
export const platformEmergencyUnits: readonly EmergencyUnitSpec[] = [
  ...platformPosts.map((post) => {
    const key = `${post.number}:${Math.round(post.x)}`
    const hasAedOnWest = aedPostKeys.has(key)
    return {
      id: `emg_post_${post.number}_${Math.round(post.x)}`,
      platform: post.number,
      x: post.x,
      z: post.z,
      yaw: post.yaw,
      y: post.y,
      host: 'post' as const,
      hasButton: !hasAedOnWest,
      hasIntercom: !hasAedOnWest,
      hasBeacon: true,
      mountOffsetX: -0.218,
      beaconY: 3.92,
    }
  }),
  ...platformFixtures
    .filter((f) => f.y === 6)
    .map((fix) => ({
      id: `emg_fix_${fix.number}_${Math.round(fix.x)}`,
      platform: fix.number,
      x: fix.x,
      z: fix.z,
      yaw: fix.yaw,
      y: fix.y,
      host: 'fixture' as const,
      // transport.ts already renders the emergency stop box at y=1.575 on fixture -X face;
      // add the matching intercom unit below (y=1.18) and column-top red alarm lamp (y=3.92).
      hasButton: false,
      hasIntercom: true,
      hasBeacon: true,
      mountOffsetX: -0.352,
      beaconY: 3.92,
    })),
  ...platformStaffBooths.map((booth) => ({
    id: `emg_${booth.id}`,
    platform: booth.platform,
    x: booth.x,
    z: booth.z,
    yaw: booth.yaw,
    y: booth.y,
    host: 'booth' as const,
    hasButton: true,
    hasIntercom: true,
    hasBeacon: true,
    mountOffsetX: -(booth.length * 0.5 + 0.08),
    beaconY: booth.height + 0.16,
  })),
  ...platformControlCores.map((core) => ({
    id: `emg_${core.id}`,
    platform: core.platform,
    x: core.x,
    z: core.z,
    yaw: core.yaw,
    y: core.y,
    host: 'core' as const,
    hasButton: true,
    hasIntercom: true,
    hasBeacon: true,
    mountOffsetX: -(core.length * 0.5 + 0.08),
    beaconY: core.height + 0.16,
  })),
]

// Full 15-track suspended safety & operations hardware (all >= 2.82 m bottom clearance):
// ITV conductor monitors (ITVモニター), departure repeaters (出発反応標識),
// and curved safety mirrors (安全確認用カーブミラー).
export const platformOverheadSafety: readonly OverheadSafetySpec[] = (() => {
  const out: OverheadSafetySpec[] = []
  const elevatedItvXs = [-85, -39, 53.2]
  const elevatedRepeaterXs = [-129, -61.4, -19, 126]
  const elevatedMirrorXs = [-158, -107, 26.5, 110]
  const undergroundItvXs = [-264, -182, -125]
  const undergroundRepeaterXs = [-236, -163]
  const undergroundMirrorXs = [-245, -170]

  for (const t of tracks) {
    const platNum = t.number % 2 === 1 ? t.number : t.number - 1
    const p = byNumber.get(platNum)!
    const underground = p.y < 0

    const groups: readonly [OverheadSafetyKind, readonly number[], number, number][] = underground
      ? [
          ['itv', undergroundItvXs, 3.16, 4.46],
          ['repeater', undergroundRepeaterXs, 3.26, 4.46],
          ['mirror', undergroundMirrorXs, 3.12, 4.46],
        ]
      : [
          ['itv', elevatedItvXs, 3.14, 4.48],
          ['repeater', elevatedRepeaterXs, 3.24, 4.48],
          ['mirror', elevatedMirrorXs, 3.08, 4.48],
        ]

    for (const [kind, xs, mountY, baseCeilingY] of groups) {
      for (const x of xs) {
        if (x < p.from + 10 || x > p.to - 10) continue
        const center = platformAt(p, x)
        const inset = kind === 'itv' ? 1.54 : kind === 'repeater' ? 1.6 : 1.5
        const lateral = -t.side * Math.max(1.85, center.width * 0.5 - inset)
        const site = platformAt(p, x, lateral)
        const underBridge = !underground && x > -12 && x < 34
        const ceilingY = underBridge ? (p.number === 1 ? 4.55 : 5.04) : baseCeilingY
        out.push({
          id: `${kind}_t${t.number}_${Math.round(x)}`,
          platform: platNum,
          trackNumber: t.number,
          trackSide: t.side,
          direction: t.direction,
          x: site.x,
          z: site.z,
          yaw: site.yaw,
          y: p.y,
          mountY,
          ceilingY,
          kind,
          underground,
        })
      }
    }
  }
  return out
})()
