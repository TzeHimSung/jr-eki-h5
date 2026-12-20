import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// South car of the existing 3-car North Gate Building see-through elevator
// bank (Fujitec Sky Saloon on the east side of Atrium Plaza: x∈[13.9, 17.8],
// z∈[-81.25, -71.75]). Real bank stops at B2, B1, 1F, 2F, 3F, 5F, 10F, 11F;
// here we connect the four walkable public concourses aligned with the shaft:
// B1 North Underground, 1F Central North / LUCUA 1F, 2F Atrium Plaza, and
// 10F LUCUA Dining / Yawaragi Garden.
export const atriumLiftZ = -76.5 + 9.5 / 3

export const atriumLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: 15.85,
  z: atriumLiftZ,
  offset: 0,
  levels: [-6, 0, 6, 39],
  numbers: [-1, 1, 2, 10],
  shaft: { yaw: Math.PI / 2, width: 2.9, depth: 3.9, approach: 1.54, sides: [1, 1, 1, 1] },
  name: { 'zh-CN': '北楼中庭观光电梯', en: 'North Gate Atrium Observation Lift' },
  stops: [
    { 'zh-CN': '北地下通道 · 御堂筋线・梅北地下', en: 'North Underground · Midosuji / Umekita Cellar' },
    { 'zh-CN': '中央北口 · LUCUA 1F', en: 'Central North Gate · LUCUA 1F' },
    { 'zh-CN': '中庭广场 · LUCUA 2F', en: 'Atrium Plaza · LUCUA 2F' },
    { 'zh-CN': 'LUCUA 餐饮层 · 和之庭', en: 'LUCUA Dining · Yawaragi Garden' },
  ],
}

export const atriumLiftPlan = floorplan()
const g = atriumLiftPlan.at()

// 1F, 2F, 5F, 7F, and 10F already carry the 3.9 × 9.5 m 3-car shaft fixture
// in layout.ts and northRoofLayout.ts; add the matching B1 shaft enclosure.
g.block(
  -6,
  atriumLift.x,
  atriumLift.z,
  atriumLift.shaft.width,
  atriumLift.shaft.depth,
  atriumLift.shaft.yaw,
  4.34,
)

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-6]: [
    'atriumLiftB1',
    '北楼中庭观光电梯 B1',
    'Atrium Observation Lift · B1',
    'ノースゲートビルディング 中央エレベーター B1',
    '北门大厦三联观光电梯的地下一层乘梯口，连通北地下通道、御堂筋线梅田站北口、LINKS 地下层与梅北地下美食广场。',
    'B1 lobby of the North Gate panoramic observation lift bank, linking the North Underground concourse, Midosuji Line North Gate, LINKS B1 and Umekita Cellar.',
  ],
  0: [
    'atriumLift1',
    '北楼中庭观光电梯 1F',
    'Atrium Observation Lift · 1F',
    'ノースゲートビルディング 中央エレベーター 1F',
    '中央北口与 LUCUA 东馆一楼入口旁的三联观光电梯，无障碍直达 B1、2F 中庭广场与 10F LUCUA 餐饮层。',
    '1F lobby beside Central North Gate and LUCUA East 1F, with barrier-free service to B1, 2F Atrium Plaza and 10F LUCUA Dining.',
  ],
  6: [
    'atriumLift2',
    '北楼中庭观光电梯 2F',
    'Atrium Observation Lift · 2F',
    'ノースゲートビルディング 中央エレベーター 2F',
    '中庭广场东侧的三联玻璃观光电梯，东向开门，可直达 B1 北地下通道、1F 中央北口与 10F LUCUA 餐饮层和之庭。',
    '2F Atrium Plaza east side of the three-car glass observation lift bank, serving B1 North Underground, 1F Central North and 10F LUCUA Dining.',
  ],
  39: [
    'atriumLift10',
    '北楼中庭观光电梯 10F',
    'Atrium Observation Lift · 10F',
    'ノースゲートビルディング 中央エレベーター 10F',
    'LUCUA 餐饮层十楼中央通道旁的观光电梯口，向北可前往和之庭，向南乘扶梯可达 11F 风之广场与大阪站城电影院。',
    '10F LUCUA Dining central corridor lobby, near Yawaragi Garden and one escalator below 11F Wind Plaza and Osaka Station City Cinema.',
  ],
}

for (const y of atriumLift.levels) {
  const p = landing(atriumLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const label = liftFloor(atriumLift.numbers[atriumLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(label) ? '' : ' ' + label), zhInfo, enInfo)
}
