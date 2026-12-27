import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { platformAt, platformFixtures, platformPosts, platforms, tracks } from './rail.ts'

export const platformAmenityPlan = floorplan()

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
  readonly devices: { id: string; u: number; kind: 'ice' | 'drink' | 'recycle' }[]
  readonly index: number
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
  readonly mount: 'post-west' | 'post-north' | 'fixture-south'
  readonly section: 'central' | 'west' | 'east'
}

export type EmergencyUnitSpec = Site & {
  readonly id: string
  readonly platform: number
  readonly y: number
  readonly host: 'post' | 'fixture' | 'booth' | 'core'
  readonly stand?: readonly [number, number]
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

const vendingIndex = new Map<number, number>()
function addVendingBank(platform: number, x: number, ice = false): VendingBankSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const length = 2.55, depth = 0.9
  const height = ice ? 2.56 : 1.97
  const index = (vendingIndex.get(platform) ?? 0) + 1
  vendingIndex.set(platform, index)
  const prefix = 'vendor_' + platform + '_' + index + '_'
  platformAmenityPlan.at(site).block(p.y, 0, 0, length, depth, 0, height)
  return {
    platform, index,
    devices: [
      { id: prefix + '1', u: -0.72, kind: ice ? 'ice' : 'drink' },
      { id: prefix + '2', u: 0.18, kind: 'drink' },
      { id: prefix + 'bin', u: 0.95, kind: 'recycle' },
    ],
    x: site.x,
    z: site.z,
    yaw: site.yaw,
    y: p.y,
    length,
    depth,
    height,
  }
}

function addBenchCluster(platform: number, x: number, tag: string, id = `bench_${platform}_${tag}`): PlatformBenchSpec {
  const p = byNumber.get(platform)!
  const site = platformAt(p, x)
  const length = 3.0
  const depth = 0.84
  const height = 0.94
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
    underground: p.y < 0,
  }
}

// 6 glass-walled JR West station staff duty booths (駅員詰所) across all elevated islands
// (including Platform 5/6 x=-111.7 replacing the closed legacy kiosk slot).
export const platformStaffBooths: readonly StaffBoothSpec[] = [
  addStaffBooth(1, 3.84, 4.2, 1.84, 'staffBooth12', '1・2番 駅員詰所', 'Station Staff · Platforms 1/2'),
  addStaffBooth(3, -124.2, 4.2, 1.84, 'staffBooth34', '3・4番 駅員詰所', 'Station Staff · Platforms 3/4'),
  addStaffBooth(5, -111.7, 4.2, 1.84, 'staffBooth56', '5・6番 駅員詰所', 'Station Staff · Platforms 5/6'),
  addStaffBooth(7, -124.2, 4.2, 1.84, 'staffBooth78', '7・8番 駅員詰所', 'Station Staff · Platforms 7/8'),
  addStaffBooth(9, -111.7, 4.2, 1.84, 'staffBooth910', '9・10番 駅員詰所', 'Station Staff · Platforms 9/10'),
  addStaffBooth(11, 25.6, 4.0, 1.78, 'staffBooth11', '11番 駅員詰所', 'Station Staff · Platform 11'),
]

// 3 FR smoke-extraction control cores (排煙制御盤・設備コア) on Platforms 3/4, 5/6 and 7/8
// (Platform 7/8 x=-133.7 replaces the legacy inaccurate 7/8 Menya kiosk slot).
export const platformControlCores: readonly SmokeControlCoreSpec[] = [
  addSmokeControlCore(3, -14.45, 'controlCore34'),
  addSmokeControlCore(5, -14.45, 'controlCore56'),
  addSmokeControlCore(7, -133.7, 'controlCore78'),
]

// Drinks (including the dessert bay on 11) and recycling on all eight islands.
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
  addVendingBank(7, -14.45),
  addVendingBank(7, 131.2),
  addVendingBank(9, -226.8),
  addVendingBank(9, -133.7),
  addVendingBank(11, -136.25, true),
  addVendingBank(11, -15.2),
  addVendingBank(21, -243.2),
  addVendingBank(21, -132.5),
  addVendingBank(23, -243.2),
  addVendingBank(23, -132.5),
]

// The station lists one enclosed waiting room (on 11). Keep the
// former waiting-area links on the other islands as open bench bays.
export const platformBenches: readonly PlatformBenchSpec[] = [
  addBenchCluster(3, -163, 'west', 'waitingRoom34'),
  addBenchCluster(5, -133.7, 'west', 'waitingRoom56'),
  addBenchCluster(7, -111.7, 'west', 'waitingRoom78'),
  addBenchCluster(9, -163, 'west', 'waitingRoom910'),
  addBenchCluster(21, -157.8, 'east', 'waitingRoom2122'),
  addBenchCluster(23, -157.8, 'east', 'waitingRoom2324'),
  // Platform 1/2 (Loop Line)
  addBenchCluster(1, -165.0, 'w1'),
  addBenchCluster(1, -144.8, 'w2'),
  addBenchCluster(1, -111.7, 'w3'),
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
  addBenchCluster(9, -14.45, 'm3'),
  // Platform 11 (Thunderbird, incl. west windscreen glass wall & east end)
  addBenchCluster(11, -144.8, 'w1'),
  addBenchCluster(11, -162.6, 'w2'),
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
export const aedColumns = new Set<Site>()
function cabinet(platform: number, section: PlatformAedSpec['section'], x: number, mount: PlatformAedSpec['mount']): PlatformAedSpec {
  const columns = mount === 'fixture-south' ? platformFixtures : platformPosts
  const anchor = columns.find((p) => p.number === platform && p.x === x)!
  aedColumns.add(anchor)
  return { ...anchor, platform, section, mount, id: 'aed_' + platform + '_' + section }
}

// The central four cabinets are between the direct escalators and the
// bridge stairs. Turn them to the aisle rather than into a backrest.
export const platformAeds: readonly PlatformAedSpec[] = [
  cabinet(1, 'west', -158, 'post-west'),
  cabinet(1, 'east', 53.2, 'post-west'),
  ...[3, 5, 7, 9].flatMap((n) => [
    cabinet(n, 'central', -11.94, 'post-north'),
    cabinet(n, 'east', 79.914, 'fixture-south'),
  ]),
  cabinet(11, 'east', 86, 'fixture-south'),
]


// Emergency equipment on columns, staff rooms and smoke control cores.
export const platformEmergencyUnits: readonly EmergencyUnitSpec[] = [
  ...platformPosts.map((post) => {
    const aed = aedColumns.has(post)
    return {
      id: `emg_post_${post.number}_${Math.round(post.x)}`,
      platform: post.number,
      x: post.x,
      z: post.z,
      yaw: post.yaw,
      y: post.y,
      host: 'post' as const,
      hasButton: !aed,
      hasIntercom: !aed,
      hasBeacon: true,
      mountOffsetX: -0.218,
      beaconY: 3.92,
    }
  }),
  ...platformFixtures
    .map((fix) => ({
      id: `emg_fix_${fix.number}_${Math.round(fix.x)}`,
      platform: fix.number,
      x: fix.x,
      z: fix.z,
      yaw: fix.yaw,
      y: fix.y,
      host: 'fixture' as const,
      // The red stop box is built with the column seats in transport.ts.
      hasButton: false,
      hasIntercom: true,
      hasBeacon: true,
      mountOffsetX: -0.352,
      beaconY: 3.92,
    })),
  ...platformStaffBooths.map((booth) => ({
    id: `emg_${booth.id}`,
    // The loop staff room faces a pillar bench; use the north flank.
    stand: booth.platform === 1 ? [-2.995, -0.94] as const : undefined,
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
