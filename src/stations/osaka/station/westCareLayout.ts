import type { floorplan } from '../../../kit/floorplan.ts'
import { westCareLimit } from './westGateArcadeLayout.ts'

// TOTO 2450 (March 2024), p.2. Looking east, men's is left (north).
// Shorten the rear banks to fit between the Y and Z lift approaches; retain
// both doglegs, the two-sided public gallery and the closed movable divider.
export const westCare = { x0: -184, x1: westCareLimit, z0: -32, z1: -19.2, z: -25.5, h: 2.95 } as const
const { x0, x1, z0, z1, z, h } = westCare
function box(id: string, x0: number, x1: number, z0: number, z1: number, height: number = h) {
  return { id, x0, x1, z0, z1, y: 0, h: height }
}

export const careWalls = {
  // The directory fronts two lockable nursing rooms. Their doors open
  // onto the changing area, not into the paid concourse.
  nursing: box('westPaidRestroomCore', x0, -182.8, -27.68, -23.32),
  nurseryN: box('westCareNorth', -182.8, -180.12, -27.68, -27.52),
  nurseryS: box('westCareSouth', -182.8, -180.12, -23.48, -23.32),
  jambN: box('westCareEntryN', -180.28, -180.12, -27.52, -26.34),
  jambS: box('westCareEntryS', -180.28, -180.12, -24.66, -23.48),
  accessible: box('westCareAccessible', -178.16, -176.25, -29.47, -21.53),
  rear: box('westCareCubicles', -174.4, x1, z0, z1),
  divider: box('westCarePartition', -176.25, -174.4, z - 0.09, z + 0.09),
  outerN: box('westCareOuterN', x0, -174.4, z0, -31.85),
  outerS: box('westCareOuterS', x0, -174.4, -19.35, z1),
  frontN: box('westCareFrontN', x0, x0 + 0.17, -31.85, -29.32),
  frontS: box('westCareFrontS', x0, x0 + 0.17, -21.68, -19.35),
  returnN: box('westCareReturnN', x0 + 0.17, -181.55, -29.47, -29.32),
  screenN: box('westCareScreenN', -179.6, -178.16, -29.47, -29.32),
  returnS: box('westCareReturnS', x0 + 0.17, -180.12, -21.68, -21.53),
} as const

export const careBasins = [
  { ...box('westMenSinks', -182.55, -178.95, -31.85, -31.28, 0.96), count: 4, dir: 1 },
  { ...box('westWomenSinks', -182.55, -178.95, -19.9, careWalls.outerS.z0, 0.96), count: 4, dir: -1 },
  { ...box('westWomenInnerSinks', -178.12, -176.32, -21.53, -21.03, 0.96), count: 2, dir: 1 },
  { ...box('westCareSink', -182.78, -181.78, -27.52, -27, 0.96), count: 1, dir: 1 },
] as const
export const careCounters = {
  changing: box('westCareChanging', -182.74, -180.34, -24.16, -23.48, 1.03),
  stylingN: box('westMenVanity', -183.55, -181.62, -29.76, -29.47, 0.94),
  stylingS: box('westWomenVanity', -183.83, -183.54, -21.5, -19.38, 0.94),
  urinals: box('westMenUrinals', -177.72, -174.4, -31.85, -31.28, 1.2),
}
export const westCareSolids = [...Object.values(careWalls), ...careBasins, ...Object.values(careCounters)]
export const careDoors = [
  { side: 'North', zh: '北', jp: '北', wc: z - 1.75, nursing: z - 0.97 },
  { side: 'South', zh: '南', jp: '南', wc: z + 1.75, nursing: z + 0.81 },
] as const

export function addWestCare(plan: ReturnType<typeof floorplan>) {
  const g = plan.at()
  const area = (x0: number, x1: number, z0: number, z1: number) => ({
    y: 0, x0, x1, z0, z1, exclude: westCareSolids,
  })
  const { outerN, outerS, frontN, frontS, returnN, returnS, rear, divider, accessible: wc } = careWalls
  const men = area(frontN.x1, rear.x0, outerN.z1, returnN.z0)
  const women = area(frontS.x1, rear.x0, returnS.z1, outerS.z0)
  const accessible = careDoors.map((d) => area(wc.x0 - 0.9, wc.x0, d.wc - 0.78, d.wc + 0.78))
  const { nursing, nurseryN, nurseryS, jambN } = careWalls
  const nursery = area(nursing.x1, jambN.x0, nurseryN.z1, nurseryS.z0)
  const rooms = careDoors.map((d) => area(nursing.x1, -181.7, d.nursing - 0.46, d.nursing + 0.46))
  const changing = area(-181.68, jambN.x0, -25.13, careCounters.changing.z0)
  // The public passage reaches the inner thresholds. Stop at an individual
  // door only after stepping out of the through lane into its apron.
  const hall = area(jambN.x0, wc.x0, men.z1, women.z0)
  g.pin(0, -179.24, z, 'westPaidRestrooms', 'rail',
    '西口检票内洗手间・育婴室', 'West Gate Paid Hall Restrooms & Baby Care', '西口改札内 お手洗い・ベビーケアルーム',
    '7、8 番与 9、10 番之间，白色石材导览墙两侧入口通往同一条横廊。',
    'Both sides of the white marble directory between platforms 7–8 and 9–10 lead to this passage.',
    { arrival: [{ ...hall, exclude: [...westCareSolids, ...accessible, nursery, men, women] }], aliases: ['西口卫生间', '西口トイレ'] })
  g.pin(0, -180.52, -30.4, 'westPaidMen', 'rail',
    '西口男洗手间', "West Gate Men's Restroom", '西口改札内 男性トイレ',
    '闸内北侧蓝色马赛克入口，内有洗手台与整理仪容的镜台。',
    'Washbasins and a grooming counter beyond the blue mosaic on the north side.',
    { arrival: [men, area(wc.x1, rear.x0, men.z1, divider.z0)], aliases: ['西口男厕', '男子トイレ'] })
  g.pin(0, -179.24, -20.48, 'westPaidWomen', 'rail',
    '西口女洗手间', "West Gate Women's Restroom", '西口改札内 女性トイレ',
    '闸内南侧朱红色马赛克入口，内有六个洗手盆与梳妆镜台。',
    'Six washbasins and a vanity beyond the vermilion mosaic on the south side.',
    { arrival: [women, area(wc.x1, rear.x0, divider.z1, women.z0)], aliases: ['西口女厕', '女子トイレ'] })
  g.pin(0, -181, z, 'westPaidBabyCare', 'rail',
    '西口育婴室', 'West Gate Baby Care Room', '西口改札内 ベビーケアルーム',
    '横廊西侧粉色入口内，设洗手盆、换尿布台和两间可上锁的哺乳室。',
    'The pink entrance off the passage leads to a sink, changing tables and two private nursing rooms.',
    { arrival: [{ ...nursery, exclude: [...westCareSolids, ...rooms, changing] }], aliases: ['西口母婴室', 'ベビー休憩室'] })
  g.pin(0, -181, -24.77, 'westPaidChanging', 'rail',
    '西口换尿布台', 'West Gate Baby Changing Tables', '西口改札内 おむつ交換台',
    '育婴室南墙的两张换尿布台，中间设有废弃物收集箱。',
    'Two changing tables with a disposal unit between them along the south wall of the baby care room.',
    { arrival: [changing], aliases: ['尿布台', 'おむつ替え'] })
  for (const [i, d] of careDoors.entries()) {
    g.pin(0, -178.87, d.wc, 'westPaidAccessible' + d.side, 'rail',
      '西口无障碍洗手间（' + d.zh + '侧）', 'West Gate Accessible Restroom · ' + d.side,
      '西口改札内 バリアフリートイレ（' + d.jp + '側）',
      '横廊东面、育婴室对面的' + d.zh + '侧绿色移门前。', 'At the ' + d.side.toLowerCase() + ' green sliding door opposite the baby care room.',
      { arrival: [accessible[i]], aliases: ['西口无障碍卫生间', '多機能トイレ', '車いす', 'accessible WC'] })
    g.pin(0, -182.1, d.nursing, 'westPaidNursing' + d.side, 'rail',
      '西口哺乳室（' + d.zh + '侧）', 'West Gate Nursing Room · ' + d.side,
      '西口改札内 授乳室（' + d.jp + '側）',
      '育婴室内' + d.zh + '侧独立哺乳间门前。', 'At the ' + d.side.toLowerCase() + ' private nursing room door inside the baby care room.',
      { arrival: [rooms[i]], aliases: ['西口授乳室', '哺乳间'] })
  }
}
