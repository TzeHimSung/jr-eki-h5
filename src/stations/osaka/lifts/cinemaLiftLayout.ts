import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { cinemaSite, lifts as cinemaLifts } from '../districts/north/cinemaLayout.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// Center car of the 3-car North Gate Building Central Elevator bank
// (中央エレベーター) aligned directly with the 11F Osaka Station City Cinema
// lobby elevator wall (x = -8.15, north door plane z = -58.44) and the matching
// 10F LUCUA Dining south core beside The Platinum & Din Tai Fung.
export const cinemaLiftX = cinemaSite.x - cinemaLifts.x // -8.15
export const cinemaLiftFrontZ = cinemaSite.z - (cinemaLifts.z + cinemaLifts.d / 2) // -58.44
export const cinemaLiftDepth = 3.68
export const cinemaLiftZ = cinemaLiftFrontZ + cinemaLiftDepth / 2 // -56.60
export const cinemaCoreDepth = 6.24 // extends south to z = -52.20 flush with 10F dining south row

export const cinemaLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: cinemaLiftX,
  z: cinemaLiftZ,
  offset: 0,
  levels: [39, 45],
  numbers: [10, 11],
  shaft: { yaw: Math.PI, width: 2.74, depth: cinemaLiftDepth, approach: 1.54, sides: [1, 1] },
  name: { 'zh-CN': '北楼影院电梯', en: 'North Gate Cinema Lift' },
  stops: [
    { 'zh-CN': 'LUCUA 餐饮层 · 和之庭', en: 'LUCUA Dining · Yawaragi Garden' },
    { 'zh-CN': '大阪站城电影院 · 风之广场', en: 'Osaka Station City Cinema · Wind Plaza' },
  ],
}

export const cinemaLiftPlan = floorplan()
const g = cinemaLiftPlan.at()

// 11F (y = 45) already carries the 10.5 m lifts & south wall fixtures in
// cinemaLayout.ts. Add the matching 10F 3-car architectural core enclosure.
g.block(
  39,
  cinemaLiftX,
  cinemaLiftFrontZ + cinemaCoreDepth / 2,
  cinemaLifts.w,
  cinemaCoreDepth,
  0,
  4.21,
)

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  39: [
    'cinemaLift10',
    '北楼影院电梯 10F',
    'North Gate Cinema Lift · 10F',
    'ノースゲートビルディング 中央エレベーター 10F',
    'LUCUA 餐饮层十楼南侧中央电梯厅，紧邻 The Platinum 与鼎泰丰、正对金泽舞门寿司，可无障碍直达 11F 大阪站城电影院、风之广场与支援广场。',
    '10F LUCUA Dining south central elevator lobby beside The Platinum and Din Tai Fung, offering barrier-free service up to 11F Osaka Station City Cinema, Wind Plaza and Support Plaza.',
  ],
  45: [
    'cinemaLift11',
    '北楼影院电梯 11F',
    'North Gate Cinema Lift · 11F',
    'ノースゲートビルディング 中央エレベーター 11F',
    '大阪站城电影院 11F 大厅南侧的中央电梯厅，可无障碍下至 10F LUCUA 餐饮层与和之庭，并换乘北楼中庭观光电梯直达 2F、1F 与 B1。',
    '11F Osaka Station City Cinema lobby central elevator bank, offering step-free access down to 10F LUCUA Dining and Yawaragi Garden with connection to the Atrium observation lift.',
  ],
}

for (const y of cinemaLift.levels) {
  const p = landing(cinemaLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(cinemaLift.numbers[cinemaLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
