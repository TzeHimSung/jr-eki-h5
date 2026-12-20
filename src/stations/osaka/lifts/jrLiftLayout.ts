import { landing, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { platformAt, platforms } from '../rail/rail.ts'

// The reference letters belong to JR's plan only. The stations and
// passenger controls are labelled by track and served floor instead.
type Site = { ref: 'K' | 'L' | 'M' | 'N' | 'O' | 'P'; platform: 1 | 3 | 5 | 7 | 9 | 11; x: number }
export type JRLift = Site & LiftBank & { shaft: NonNullable<LiftBank['shaft']> }
export const jrLiftPlan = floorplan()
const floor = jrLiftPlan.at()
const sites: Site[] = [
  { ref: 'K', platform: 11, x: 102.22 },
  { ref: 'L', platform: 9, x: 102.978 },
  { ref: 'M', platform: 7, x: 102.978 },
  { ref: 'N', platform: 5, x: 102.978 },
  { ref: 'O', platform: 3, x: 102.978 },
  { ref: 'P', platform: 1, x: 74.81 },
]
const lobby = { 'zh-CN': '御堂筋口・南口', en: 'Midosuji Gate / South Gate' }
const transfer = { 'zh-CN': '换乘大阪环状线 1、2 番站台', en: 'Change for Loop Line platforms 1 & 2' }
const gates = { 'zh-CN': '换乘前往检票口的电梯', en: 'Change for the ticket gates' }
const east = Math.PI * 0.5
export const jrLifts: JRLift[] = sites.map((site) => {
  const { ref, platform: n, x } = site
  const island = platforms.find((p) => p.number === n)!
  const z = ref === 'P' ? 41.418 : ref === 'K' ? -52.677 : platformAt(island, x).z
  const loop = ref === 'P',
    switchFloor = ref === 'O'
  const levels = loop ? [3, 6] : switchFloor ? [0, 3, 6] : [0, 6]
  const numbers = levels.map((y) => 1 + y / 6)
  const line = n === 11 ? '11' : n + '・' + (n + 1),
    track = n === 11 ? 'Platform 11' : 'Platforms ' + n + ' & ' + (n + 1)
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
  const upper = { 'zh-CN': line + ' 番站台', en: track + ' · ' + service }
  const shaft: JRLift['shaft'] = {
    yaw: ref === 'K' ? 0 : switchFloor ? -east : east,
    width: 2.54,
    depth: 3.04,
    approach: 1.54,
    sides: switchFloor ? [1, -1, 1] : [1, -1],
  }
  const lift: JRLift = {
    ...site,
    z,
    offset: 0,
    shaft,
    levels,
    numbers,
    name: { 'zh-CN': line + ' 番站台电梯', en: track + ' Lift' },
    stops: loop ? [gates, upper] : switchFloor ? [lobby, transfer, upper] : [lobby, upper],
  }
  for (const [index, y] of levels.entries()) {
    const top = levels[index + 1] ?? y + 3.67
    floor.block(y, x, z, shaft.width, shaft.depth, shaft.yaw, top - y)
  }
  const p = landing(lift, levels[0])
  floor.pin(
    p.y,
    p.x,
    p.z,
    'jrLift' + n,
    'rail',
    lift.name['zh-CN'],
    lift.name.en,
    line + '番のりば エレベーター 御堂筋口改札内',
    loop
      ? '从夹层到大阪环状线站台。前往一楼检票口，需在夹层换乘 3、4 番站台电梯。'
      : switchFloor
        ? '一楼通往 3、4 番站台。前往环状线可先到中二层，再沿通道换乘 1、2 番站台电梯。'
        : '从御堂筋口检票内的一楼乘电梯到 ' + line + ' 番站台，两层开门方向相反。',
    loop
      ? 'From the mezzanine to the Osaka Loop Line. For the gates, change at M2 to the platforms 3 & 4 lift.'
      : switchFloor
        ? 'For the Loop Line, get off at M2 and follow the passage to the platforms 1 & 2 lift. Stay on until 2F for tracks 3 & 4.'
        : 'From inside Midosuji Gate to ' +
          track.toLowerCase() +
          '. The doors open on the opposite side at the platform.',
  )
  // The map links to each actual door, not an anchor on the opposite
  // storey or an unserved side. All positions come from the ride model.
  for (const y of levels.slice(1)) {
    const a = landing(lift, y)
    const m = y === 3
    floor.pin(
      y,
      a.x,
      a.z,
      'jrLift' + n + (m ? 'Transfer' : 'Platform'),
      'rail',
      m ? '环状线换乘电梯' : line + ' 番站台·电梯口',
      m ? 'Loop Line Transfer Lift' : track + ' · Lift Lobby',
      (m ? '1・2番のりば連絡通路' : line + '番のりば') + ' エレベーター',
      m
        ? '前往 1、2 番站台，请沿通道经过理发店和寄存柜，换乘环状线电梯。这里可到一楼检票区或 3、4 番站台。'
        : loop
          ? '先到夹层，沿通道经过寄存柜和理发店，再换乘 3、4 番站台电梯下至一楼检票区。'
          : switchFloor
            ? '在夹层换乘去环状线的电梯，或乘到一楼前往检票口。'
            : '乘电梯到一楼的御堂筋口检票区。',
      m
        ? 'Pass QB HOUSE and the lockers to reach the lift for platforms 1 & 2. This car serves the gates and platforms 3 & 4.'
        : loop
          ? 'Take the lift to M2. Pass the lockers and QB HOUSE, then take the platforms 3 & 4 lift to the gates.'
          : switchFloor
            ? 'Change at M2 for the Osaka Loop Line, or continue to 1F for the gates.'
            : 'Take the lift to the Midosuji concourse on 1F.',
    )
  }
  return lift
})
