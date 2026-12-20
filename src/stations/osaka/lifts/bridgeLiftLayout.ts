import { landing, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { platformAt, platforms } from '../rail/rail.ts'

// Internal identifiers are never printed on visible plaques or passenger controls.
export type BridgeLiftRef = 'B1' | 'B3' | 'B5' | 'B7' | 'B9' | 'B11'
export type BridgeLift = LiftBank & {
  ref: BridgeLiftRef
  platform: 1 | 3 | 5 | 7 | 9 | 11
  area: 'bridge'
  shaft: NonNullable<LiftBank['shaft']>
  signs: [string, string]
}

export const bridgeLiftPlan = floorplan()
const floor = bridgeLiftPlan.at()

// Positioned at x = 13.08 on the 3F Connecting Bridge paid concourse (clear of
// 2F roof piers at x = 10.0, Bridge Gate overhead array at x = 10.35, and the
// x >= 15.0 stair approach aisle). Opens east (+X) on both 2F and 3F.
const bridgeX = 13.08
const east = Math.PI * 0.5

const bridgeSites: { ref: BridgeLiftRef; platform: 1 | 3 | 5 | 7 | 9 | 11 }[] = [
  { ref: 'B11', platform: 11 },
  { ref: 'B9', platform: 9 },
  { ref: 'B7', platform: 7 },
  { ref: 'B5', platform: 5 },
  { ref: 'B3', platform: 3 },
  { ref: 'B1', platform: 1 },
]

export const bridgeLifts: BridgeLift[] = bridgeSites.map(({ ref, platform: n }) => {
  const island = platforms.find((p) => p.number === n)!
  const sample = platformAt(island, bridgeX)
  const x = bridgeX
  const z = sample.z
  const yaw = sample.yaw + east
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
  const shaft: BridgeLift['shaft'] = {
    yaw,
    width: 2.54,
    depth: 3.04,
    approach: 1.54,
    sides: [1, 1],
  }
  const lift: BridgeLift = {
    ref,
    platform: n,
    area: 'bridge',
    x,
    z,
    offset: 0,
    shaft,
    levels: [6, 12],
    numbers: [2, 3],
    name: { 'zh-CN': '联络桥 ' + line + ' 番站台电梯', en: 'Bridge Gate · ' + track + ' Lift' },
    stops: [
      { 'zh-CN': line + ' 番站台', en: track + ' · ' + service },
      { 'zh-CN': '联络桥口 · 时空广场方向', en: 'Bridge Gate · Toki-no-Hiroba' },
    ],
    signs: [line + ' 番のりば', '連絡橋口・時空の広場'],
  }
  floor.block(6, x, z, shaft.width, shaft.depth, shaft.yaw, 5.22)
  floor.block(12, x, z, shaft.width, shaft.depth, shaft.yaw, 4.06)
  const low = landing(lift, 6)
  const high = landing(lift, 12)
  floor.pin(
    6,
    low.x,
    low.z,
    'bridgeLift' + n + 'Platform',
    'rail',
    line + ' 番站台·联络桥电梯',
    track + ' · Bridge Lift',
    line + '番のりば 連絡橋口エレベーター',
    '从 ' + line + ' 番站台乘直梯上至 3F 联络桥检票内，可无障碍出联络桥口或换乘其他站台。',
    'Take the lift up from ' + track.toLowerCase() + ' to the 3F Connecting Bridge concourse for Bridge Gate or step-free transfers.',
  )
  floor.pin(
    12,
    high.x,
    high.z,
    'bridgeLift' + n,
    'rail',
    lift.name['zh-CN'],
    lift.name.en,
    '連絡橋口改札内 ' + line + '番のりば エレベーター',
    '位于 3F 联络桥检票内，直达 2F ' + line + ' 番站台。',
    'Inside the 3F Bridge Gate concourse, direct down to ' + track.toLowerCase() + ' on 2F.',
  )
  return lift
})
