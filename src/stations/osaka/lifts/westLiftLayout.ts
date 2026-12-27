import { landing, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { platformAt, platforms } from '../rail/rail.ts'

// Diagram reference letters belong to JR West's premises plan only and are
// never printed on station plaques or passenger controls.
export type WestLiftRef = 'V' | 'W' | 'X' | 'Y' | 'Z' | 'AA' | 'AD' | 'AE'
export type WestLift = LiftBank & {
  ref: WestLiftRef
  platform: 1 | 3 | 5 | 7 | 9 | 11 | 21 | 23
  area: 'west' | 'umekita'
  shaft: NonNullable<LiftBank['shaft']>
  signs: [string, string]
}

export const westLiftPlan = floorplan()
const floor = westLiftPlan.at()

// Short elevated islands (1/2 Loop Line and 11 Thunderbird) connect to their
// West Gate lifts over dedicated 2F paid walkways clear of tracks 1, 2 & 11
// and inside INOGATE's south setback.
export const westDecks = [
  { platform: 1 as const, x0: -196.77, x1: -176.5, z0: 32.65, z1: 41.25 },
  { platform: 11 as const, x0: -193.75, x1: -180.5, z0: -57.45, z1: -48.15 },
]

export function westDeckFor(platform: number) {
  return westDecks.find((d) => d.platform === platform)
}

for (const d of westDecks) {
  westLiftPlan.areas.push({ y: 6, x0: d.x0, z0: d.z0, x1: d.x1, z1: d.z1, style: 'footbridge', paid: true })
}

const westSites = [
  { ref: 'V', platform: 1, x: -192.2, offset: -2.37 },
  { ref: 'W', platform: 3, x: -179.56, offset: 1.75 },
  { ref: 'X', platform: 5, x: -179.56, offset: -1.75 },
  { ref: 'Y', platform: 7, x: -179.56, offset: -1.75 },
  { ref: 'Z', platform: 9, x: -179.56, offset: 1.75 },
  { ref: 'AA', platform: 11, x: -180.27, offset: 1.72 },
] as const
const east = Math.PI * 0.5

export const westPlatformLifts: WestLift[] = westSites.map(({ ref, platform: n, x, offset }) => {
  const island = platforms.find((p) => p.number === n)!
  const deck = westDeckFor(n)
  const sample = platformAt(island, x)
  const z = sample.z + offset
  const yaw = (deck ? 0 : sample.yaw) + east
  const line = n === 11 ? '11' : n + '・' + (n + 1)
  const track = n === 11 ? 'Platform 11' : 'Platforms ' + n + ' & ' + (n + 1)
  const service =
    n === 1
      ? 'Osaka Loop Line'
      : n === 3
        ? 'JR Takarazuka Line'
        : n === 5
          ? 'JR Kobe Line'
          : n === 11
            ? 'Thunderbird'
            : 'JR Kyoto Line'
  const shaft: WestLift['shaft'] = {
    yaw,
    width: 2.54,
    depth: 3.04,
    approach: 1.54,
    // 1F opens west (-X) toward the West Gate concourse; 2F opens east (+X) toward the platform.
    sides: [-1, 1],
  }
  const lift: WestLift = {
    ref,
    platform: n,
    area: 'west',
    x,
    z,
    offset: 0,
    shaft,
    levels: [0, 6],
    numbers: [1, 2],
    name: { 'zh-CN': '西口 ' + line + ' 番站台电梯', en: 'West Gate · ' + track + ' Lift' },
    stops: [
      { 'zh-CN': '西口 · 换乘 21 至 24 番', en: 'West Gate · Transfer 21–24' },
      { 'zh-CN': line + ' 番站台', en: track + ' · ' + service },
    ],
    signs: ['西口 ・ 21–24番のりかえ', line + ' 番のりば'],
  }
  floor.block(0, x, z, shaft.width, shaft.depth, shaft.yaw, 6)
  floor.block(6, x, z, shaft.width, shaft.depth, shaft.yaw, 3.67)
  const low = landing(lift, 0)
  const high = landing(lift, 6)
  floor.pin(
    0,
    low.x,
    low.z,
    'westLift' + n,
    'rail',
    lift.name['zh-CN'],
    lift.name.en,
    '西口改札内 ' + line + '番のりば エレベーター',
    '从西口检票内的一楼大厅直达 ' + line + ' 番站台，与西口换乘电梯同处检票内，可无障碍往返梅北地下站台。',
    'Inside West Gate on 1F, direct to ' +
      track.toLowerCase() +
      '. Connects on 1F to the West Gate transfer lift for barrier-free access to Umekita platforms 21–24.',
  )
  floor.pin(
    6,
    high.x,
    high.z,
    'westLift' + n + 'Platform',
    'rail',
    line + ' 番站台·西口电梯',
    track + ' · West Lift',
    line + '番のりば 西口エレベーター',
    '乘电梯下至 1F 西口大厅，可出西口或换乘 B2 联络通道电梯前往 21 至 24 番站台。',
    'Take the lift down to the 1F West Gate concourse for the West Exit or the B2 transfer lifts to platforms 21–24.',
  )
  return lift
})

const umekitaSites: { ref: 'AD' | 'AE'; platform: 21 | 23 }[] = [
  { ref: 'AD', platform: 21 },
  { ref: 'AE', platform: 23 },
]


export const umekitaPlatformLifts: WestLift[] = umekitaSites.map(({ ref, platform: n }) => {
  const island = platforms.find((p) => p.number === n)!
  const sample = platformAt(island, n === 21 ? -209.6 : -214.6)
  const x = sample.x
  const z = sample.z
  const yaw = sample.yaw + east
  const line = n + '・' + (n + 1)
  const track = 'Platforms ' + n + ' & ' + (n + 1)
  const service = n === 21 ? 'HARUKA / KUROSHIO / Osaka Higashi' : 'Osaka Higashi / HARUKA'
  const shaft: WestLift['shaft'] = {
    yaw,
    width: 2.54,
    depth: 3.04,
    approach: 1.54,
    // B2 opens west (-platform) away from the stairs; B1 opens east (+platform) toward Umekita Gate & AC lift.
    sides: [-1, 1],
  }
  const lift: WestLift = {
    ref,
    platform: n,
    area: 'umekita',
    x,
    z,
    offset: 0,
    shaft,
    levels: [-12, -6],
    numbers: [-2, -1],
    name: { 'zh-CN': '梅北 ' + line + ' 番站台电梯', en: 'Umekita · ' + track + ' Lift' },
    stops: [
      { 'zh-CN': line + ' 番地下站台', en: track + ' · ' + service },
      { 'zh-CN': '梅北地下口 · 换乘 1 至 11 番', en: 'Umekita Gate · Transfer 1–11' },
    ],
    signs: [line + ' 番のりば', 'うめきた地下口 ・ 1–11番のりかえ'],
  }
  floor.block(-12, x, z, shaft.width, shaft.depth, shaft.yaw, 6)
  floor.block(-6, x, z, shaft.width, shaft.depth, shaft.yaw, 4.051)
  const low = landing(lift, -12)
  const high = landing(lift, -6)
  floor.pin(
    -6,
    high.x,
    high.z,
    'umekitaLift' + n,
    'rail',
    lift.name['zh-CN'],
    lift.name.en,
    'うめきた地下口改札内 ' + line + '番のりば エレベーター',
    '从梅北地下口 B1 检票内大厅直达 B2 的 ' + line + ' 番站台，与梅北换乘电梯衔接形成端到端无障碍路线。',
    'Inside Umekita Gate on B1, direct to underground ' +
      track.toLowerCase() +
      '. Links with the Umekita transfer lift for step-free access to platforms 1–11.',
  )
  floor.pin(
    -12,
    low.x,
    low.z,
    'umekitaLift' + n + 'Platform',
    'rail',
    line + ' 番站台·梅北电梯',
    track + ' · Umekita Lift',
    line + '番のりば うめきたエレベーター',
    '乘电梯上至 B1 梅北地下口大厅，可出梅北地下口或换乘 B2 联络通道电梯前往 1 至 11 番高架站台。',
    'Take the lift up to the B1 Umekita concourse for Umekita Gate or the transfer lifts to elevated platforms 1–11.',
  )
  return lift
})

export const westLifts: WestLift[] = [...westPlatformLifts, ...umekitaPlatformLifts]
