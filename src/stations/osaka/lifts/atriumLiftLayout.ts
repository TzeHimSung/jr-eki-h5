import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// South car of the existing 3-car North Gate Building see-through elevator
// bank (Fujitec Sky Saloon on the east side of Atrium Plaza: x∈[13.9, 17.8],
// z∈[-81.25, -71.75]). Connects all seven walkable public concourses aligned
// with the shaft: B2 LUCUA Food Hall & Barchica, B1 North Underground / LUCUA B1,
// 1F Central North / LUCUA 1F, 2F Atrium Plaza, 5F Toki-no-Hiroba, 7F North Gate
// Gallery, and 10F LUCUA Dining.
export const atriumLiftZ = -76.5 + 9.5 / 3

export const atriumLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: 15.85,
  z: atriumLiftZ,
  offset: 0,
  levels: [-12, -6, 0, 6, 18, 26, 39],
  numbers: [-2, -1, 1, 2, 5, 7, 10],
  shaft: { yaw: Math.PI / 2, width: 2.9, depth: 3.9, approach: 1.26, sides: [1, 1, 1, 1, 1, 1, 1] },
  name: { 'zh-CN': '北楼中庭观光电梯', en: 'North Gate Atrium Observation Lift' },
  stops: [
    { 'zh-CN': '地下二层 · LUCUA 美食大厅・バルチカ', en: 'B2 · LUCUA Food Hall & Barchica' },
    { 'zh-CN': '北地下通道 · 御堂筋线・梅北地下', en: 'North Underground · Midosuji / Umekita Cellar' },
    { 'zh-CN': '中央北口 · LUCUA 1F', en: 'Central North Gate · LUCUA 1F' },
    { 'zh-CN': '中庭广场 · LUCUA 2F', en: 'Atrium Plaza · LUCUA 2F' },
    { 'zh-CN': '时空广场 · 金银钟 5F', en: 'Toki-no-Hiroba Plaza · 5F' },
    { 'zh-CN': '北楼七层连廊 · LUCUA 7F', en: 'North Gate Gallery · LUCUA 7F' },
    { 'zh-CN': 'LUCUA 餐饮层 · 和之庭 10F', en: 'LUCUA Dining · Yawaragi Garden 10F' },
  ],
}

export const atriumLiftPlan = floorplan()
const g = atriumLiftPlan.at()

// 1F, 2F, 5F, 7F, and 10F already carry the 3.9 × 9.5 m 3-car shaft fixture
// in layout.ts and northRoofLayout.ts; add the matching B2 and B1 shaft enclosures.
for (const y of [-12, -6]) {
  g.block(
    y,
    atriumLift.x,
    atriumLift.z,
    atriumLift.shaft.width,
    atriumLift.shaft.depth,
    atriumLift.shaft.yaw,
    4.34,
  )
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-12]: [
    'atriumLiftB2',
    '北楼中庭观光电梯 B2',
    'Atrium Observation Lift · B2',
    'ノースゲートビルディング 中央エレベーター B2',
    '北门大厦三联观光电梯的地下二层乘梯口，位于 LUCUA バルチカ（Barchica）宽厅与东窄廊交汇处，向西直通 LUCUA 美食大厅（Food Hall），可无障碍直达 B1、1F、2F、5F、7F 与 10F。',
    'B2 lobby of the North Gate panoramic observation lift bank between LUCUA Barchica and LUCUA Food Hall, offering step-free service across B1, 1F, 2F, 5F, 7F and 10F.',
  ],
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
    '中庭广场东侧的三联玻璃观光电梯，东向开门，可直达 B1、1F、5F 时空广场、7F 连廊与 10F 和之庭。',
    '2F Atrium Plaza east side of the three-car glass observation lift bank, serving B1, 1F, 5F Toki-no-Hiroba, 7F Gallery and 10F LUCUA Dining.',
  ],
  18: [
    'atriumLift5',
    '北楼中庭观光电梯 5F',
    'Atrium Observation Lift · 5F',
    'ノースゲートビルディング 中央エレベーター 5F',
    '5F 时空广场北端东侧的观光电梯厅，紧邻金钟与椭圆挑空回廊，可无障碍往返 B1–2F、7F 连廊及 10F 和之庭。',
    '5F Toki-no-Hiroba northeast observation lift lobby beside the oval atrium gallery, giving step-free access across B1, 1F, 2F, 7F and 10F.',
  ],
  26: [
    'atriumLift7',
    '北楼中庭观光电梯 7F',
    'Atrium Observation Lift · 7F',
    'ノースゲートビルディング 中央エレベーター 7F',
    '北门大厦 7F 跨中庭连廊东侧的观光电梯厅，直通 LUCUA 7F 橱窗廊道，可无障碍直达 5F 时空广场、10F 餐饮层与低区广场。',
    '7F North Gate crosswalk observation lift lobby opening onto the LUCUA 7F gallery, linking 5F Toki-no-Hiroba, 10F Dining and lower concourses.',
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
