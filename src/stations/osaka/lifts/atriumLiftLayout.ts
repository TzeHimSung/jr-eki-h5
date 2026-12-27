import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// Only the south car is interactive. The photographed North Central car panel
// has eight numbered buttons; the blank between 5 and 10 is not a 7F stop.
export const atriumBank = { x: 15.85, z: -76.5, depth: 3.9, width: 9.5 }
export const atriumLiftZ = atriumBank.z + atriumBank.width / 3
export const atriumStops = [
  {
    y: -12,
    number: -2,
    jp: 'バルチカ・ルクア フードホール',
    title: { 'zh-CN': '地下二层 · LUCUA 美食大厅・バルチカ', en: 'B2 · LUCUA Food Hall & Barchica' },
    zhInfo: '北门大厦三联观光电梯的地下二层乘梯口，位于 LUCUA バルチカ宽厅与东窄廊交汇处，向西直通 LUCUA 美食大厅。',
    enInfo: 'B2 lobby of the North Gate observation lift bank between LUCUA Barchica and LUCUA Food Hall.',
  },
  {
    y: -6,
    number: -1,
    jp: 'ルクア B1・北地下通路',
    title: { 'zh-CN': '北地下通道 · 御堂筋线・梅北地下', en: 'North Underground · Midosuji / Umekita Cellar' },
    zhInfo: '北门大厦三联观光电梯的地下一层乘梯口，连通北地下通道、御堂筋线梅田站北口、LINKS 地下层与梅北地下美食广场。',
    enInfo: 'B1 lobby of the North Gate panoramic observation lift bank, linking the North Underground concourse, Midosuji Line North Gate, LINKS B1 and Umekita Cellar.',
  },
  {
    y: 0,
    number: 1,
    jp: '中央北口・ルクア 1F',
    title: { 'zh-CN': '中央北口 · LUCUA 1F', en: 'Central North Gate · LUCUA 1F' },
    zhInfo: '中央北口与 LUCUA 东馆一楼入口旁的三联观光电梯，可直达 2F 中庭广场、10F 餐饮层与 11F 大阪站城电影院。',
    enInfo: 'Beside Central North Gate and LUCUA East 1F. Ride directly to Atrium Plaza on 2F, LUCUA Dining on 10F or Osaka Station City Cinema on 11F.',
  },
  {
    y: 6,
    number: 2,
    jp: 'アトリウム広場・ルクア 2F',
    title: { 'zh-CN': '中庭广场 · LUCUA 2F', en: 'Atrium Plaza · LUCUA 2F' },
    zhInfo: '中庭广场东侧的三联玻璃观光电梯，东向开门。前往电影院请乘至 11F；前往七层连廊请使用 LUCUA 东馆或 LUCUA 1100 馆内电梯。',
    enInfo: 'The glass lifts on the east side of Atrium Plaza open to the east. Take this car to 11F for the cinema. For the 7F gallery use the lifts inside LUCUA East or LUCUA 1100.',
  },
  {
    y: 12,
    number: 3,
    jp: '連絡橋口・3F 連絡通路',
    title: { 'zh-CN': '连络桥口 · 北楼 3F 空中连廊', en: 'Bridge Gate · North Gate 3F Sky Corridor' },
    zhInfo: '北门大厦 3F 公共乘梯厅，向南连通东侧空中连廊与连络桥口公共区，可直达 5F 时空广场、10F 餐饮层与 11F 电影院。',
    enInfo: 'Public lobby off the 3F East Sky Corridor near Bridge Gate, with direct access to 5F Toki-no-Hiroba, 10F Dining and the 11F cinema.',
  },
  {
    y: 18,
    number: 5,
    jp: '時空の広場・金時計',
    title: { 'zh-CN': '时空广场 · 金银钟 5F', en: 'Toki-no-Hiroba Plaza · 5F' },
    zhInfo: '时空广场北端东侧的观光电梯厅，紧邻金钟与椭圆挑空回廊，往上直达 10F 和之庭与 11F 电影院。',
    enInfo: 'Northeast end of Toki-no-Hiroba beside the oval gallery. Ride up to Yawaragi Garden on 10F or the cinema on 11F.',
  },
  {
    y: 39,
    number: 10,
    jp: 'ルクアダイニング・和らぎの庭',
    title: { 'zh-CN': 'LUCUA 餐饮层 · 和之庭 10F', en: 'LUCUA Dining · Yawaragi Garden 10F' },
    zhInfo: 'LUCUA 餐饮层中央通道旁的观光电梯，向北可前往和之庭。乘电梯或中央扶梯上一层可达电影院与风之广场。',
    enInfo: 'Yawaragi Garden lies north of the central dining aisle. Take the lift or central escalator up one floor for the cinema and Wind Plaza.',
  },
  {
    y: 45,
    number: 11,
    jp: '大阪ステーションシティシネマ・風の広場',
    title: { 'zh-CN': '大阪站城电影院 · 风之广场 11F', en: 'Osaka Station City Cinema · Wind Plaza 11F' },
    zhInfo: '出电梯左转，沿梯厅向北走到红地毯，再左转进入大阪站城电影院公共前厅。风之广场在前厅北门外。',
    enInfo: 'Turn left out of the lift. Walk north to the red carpet, then turn left into the public cinema foyer. Wind Plaza is outside the north entrance.',
  },
]

export const atriumLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: atriumBank.x,
  z: atriumLiftZ,
  offset: 0,
  levels: atriumStops.map((s) => s.y),
  numbers: atriumStops.map((s) => s.number),
  shaft: {
    yaw: Math.PI / 2,
    width: 2.9,
    depth: atriumBank.depth,
    approach: 1.26,
    sides: atriumStops.map(() => 1),
  },
  name: { 'zh-CN': '北楼中庭观光电梯', en: 'North Gate Atrium Observation Lift' },
  stops: atriumStops.map((s) => s.title),
}

export const atriumLiftRange = liftFloor(atriumStops[0].number) + '–' + liftFloor(atriumStops[atriumStops.length - 1].number)
export const atriumLiftPlan = floorplan()
const g = atriumLiftPlan.at()

// The above-ground decks own the bank footprint, including the non-stop 7F
// gallery and the 11F cinema core. Only the 3F connector is added here.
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
g.floor(12, 17.7, -76.0, 19.86, -64.8, 'gallery')
g.block(12, atriumBank.x, atriumBank.z, atriumBank.depth, atriumBank.width)

for (const { y, number, zhInfo, enInfo } of atriumStops) {
  const p = landing(atriumLift, y)
  const code = liftFloor(number)
  g.pin(
    y,
    p.x,
    p.z,
    'atriumLift' + (number < 0 ? code : number),
    'rail',
    '北楼中庭观光电梯 ' + code,
    'Atrium Observation Lift · ' + code,
    'ノース中央エレベーター ' + code,
    zhInfo,
    enInfo,
    { aliases: ['ノースゲートビルディング ノース中央エレベーター ' + code, 'North Central Lift ' + code] },
  )
}
