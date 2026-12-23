import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { midoBank } from '../districts/north/carillonLayout.ts'
import { floorplan } from '../../../kit/floorplan.ts'

// Car #3 (i = 2, east-center bay) of the 4-car North Gate Building
// Midosuji-side elevator bank (御堂筋側 エレベーター) facing south onto
// Carillon Plaza 2F, Midosuji North 1F, B1 North Underground Concourse,
// and B2 LUCUA Barchica east end.
export const carillonLiftX = midoBank.x0 + ((midoBank.x1 - midoBank.x0) * 2.5) / 4
export const carillonLiftDepth = 3.9
export const carillonLiftZ = midoBank.z1 - carillonLiftDepth / 2

export const carillonLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: carillonLiftX,
  z: carillonLiftZ,
  offset: 0,
  levels: [-12, -6, 0, 6],
  numbers: [-2, -1, 1, 2],
  shaft: { yaw: 0, width: 2.74, depth: carillonLiftDepth, approach: 1.54, sides: [1, 1, 1, 1] },
  name: { 'zh-CN': '御堂筋侧钟琴电梯', en: 'Midosuji-side Carillon Lift' },
  stops: [
    { 'zh-CN': '地下二层 · LUCUA バルチカ', en: 'B2 · LUCUA Barchica' },
    { 'zh-CN': '北地下通道 · 御堂筋线梅田站北口', en: 'North Underground · Midosuji Line North Gate' },
    { 'zh-CN': '御堂筋北口 · LUCUA 东馆 1F', en: 'Midosuji North Gate · LUCUA East 1F' },
    { 'zh-CN': '钟琴广场 · LUCUA 2F', en: 'Carillon Plaza · LUCUA 2F' },
  ],
}

export const carillonLiftPlan = floorplan()
const g = carillonLiftPlan.at()

// 2F (y = 6) already carries the full 4-car midoBank collision block in
// carillonLayout.ts. Add matching 1F core block and B2/B1 shaft seals.
g.block(
  0,
  (midoBank.x0 + midoBank.x1) / 2,
  (midoBank.z0 + midoBank.z1) / 2,
  midoBank.x1 - midoBank.x0,
  midoBank.z1 - midoBank.z0,
  0,
  5.1,
)
for (const y of [-12, -6]) {
  g.block(
    y,
    carillonLift.x,
    carillonLift.z,
    carillonLift.shaft.width,
    carillonLift.shaft.depth,
    0,
    4.34,
  )
}

const stopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-12]: [
    'carillonLiftB2',
    '御堂筋侧电梯 B2',
    'Midosuji-side Lift · B2',
    'ノースゲートビルディング 御堂筋側エレベーター B2',
    'LUCUA バルチカ（Barchica）东端尽头的御堂筋侧电梯厅，可无障碍直上 B1 御堂筋线梅田站北口、1F 御堂筋北口与 2F 钟琴广场。',
    'B2 lobby of the Midosuji-side elevator bank at the east end of LUCUA Barchica, serving B1 Midosuji Line North Gate, 1F Midosuji North and 2F Carillon Plaza.',
  ],
  [-6]: [
    'carillonLiftB1',
    '御堂筋侧电梯 B1',
    'Midosuji-side Lift · B1',
    'ノースゲートビルディング 御堂筋側エレベーター B1',
    '北地下通道北侧的御堂筋侧电梯口，邻近御堂筋线梅田站北改札与 LINKS B1，无障碍直达 1F 御堂筋北口与 2F 钟琴广场。',
    'B1 lobby of the Midosuji-side elevator bank near Midosuji Line North Gate and LINKS B1, serving 1F Midosuji North and 2F Carillon Plaza.',
  ],
  0: [
    'carillonLift1',
    '御堂筋侧电梯 1F',
    'Midosuji-side Lift · 1F',
    'ノースゲートビルディング 御堂筋側エレベーター 1F',
    'LUCUA 东馆一楼与 JR 御堂筋北口之间的四联电梯厅，无障碍直达 B1 地下通道与 2F 钟琴广场、星巴克茶饮店。',
    '1F four-car elevator lobby between LUCUA East 1F and JR Midosuji North Gate, serving B1 Underground and 2F Carillon Plaza.',
  ],
  6: [
    'carillonLift2',
    '御堂筋侧电梯 2F',
    'Midosuji-side Lift · 2F',
    'ノースゲートビルディング 御堂筋側エレベーター 2F',
    '钟琴广场西侧、星巴克茶饮店正对面的御堂筋侧电梯，可无障碍直达 1F 御堂筋北口与 B1 御堂筋线北通道。',
    '2F Carillon Plaza elevator bank opposite Starbucks Tea & Cafe, serving 1F Midosuji North Gate and B1 Midosuji Underground.',
  ],
}

for (const y of carillonLift.levels) {
  const p = landing(carillonLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[y]
  const code = liftFloor(carillonLift.numbers[carillonLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
