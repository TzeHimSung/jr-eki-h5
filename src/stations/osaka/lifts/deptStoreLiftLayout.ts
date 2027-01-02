import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { localPoint } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { arcade } from '../districts/east/eastLayout.ts'
import {
  HANKYU_DEPT_LIFT_LEVELS,
  HANKYU_DEPT_LIFT_NUMBERS,
} from '../districts/south/hankyuMidCore.ts'
import {
  HANSHIN_CENTRAL_LIFT,
  HANSHIN_EAST_LIFT,
  HANSHIN_WEST_LIFT,
} from '../districts/south/hanshinUpperCore.ts'

// 1. Hankyu Department Store Umeda Main Store 15-stop JR-Side elevator (B2–13F):
// Connects every public floor from B2 Fresh Market & B1 Depachika through 1F–2F,
// 3F BEYOND WORLD, 4F Contemporary, 5F–6F HANKYU LUXURY, 7F Living, 8F GREEN AGE,
// 9F Festival Plaza, 10F Umeda SOUQ, 11F Kids/Kimono, and 12F–13F Shukusai Dining.
// Placed at arcade local (-49, 61) facing +u (east) where all 15 floors are open and lane-free.
const [hkx, hkz] = localPoint(arcade.x, arcade.z, arcade.yaw, -49, 61)
export const hankyuDeptLiftYaw = arcade.yaw + Math.PI / 2 // faces +u

export const hankyuDeptLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: hkx,
  z: hkz,
  offset: 0,
  levels: [...HANKYU_DEPT_LIFT_LEVELS],
  numbers: [...HANKYU_DEPT_LIFT_NUMBERS],
  shaft: {
    yaw: hankyuDeptLiftYaw,
    width: 2.66,
    depth: 2.66,
    approach: 1.56,
    sides: HANKYU_DEPT_LIFT_LEVELS.map(() => 1 as const),
  },
  name: { 'zh-CN': '阪急百货梅田本店电梯', en: 'Hankyu Department Store Lift' },
  stops: [
    { 'zh-CN': '地下二层 · 生鲜市场 · 木村水果', en: 'B2 · Fresh Market & Kimura Fruit' },
    { 'zh-CN': '地下一层 · 食品馆 Depachika', en: 'B1 · Depachika Food Hall' },
    { 'zh-CN': '一层 · 配饰馆 · 主大堂', en: '1F · Accessories & Main Concourse' },
    { 'zh-CN': '二层 · 美妆馆 · 连廊', en: '2F · Cosmetics & Skybridge' },
    { 'zh-CN': '三层 · BEYOND WORLD · 设计师女装 · 香氛', en: '3F · BEYOND WORLD, Mode Fashion & Fragrance' },
    { 'zh-CN': '四层 · 当代女装 · 鞋履画廊 · Bicerin', en: '4F · Contemporary Fashion & Shoe Gallery' },
    { 'zh-CN': '五层 · HANKYU LUXURY 精品 · 珠宝 · 宝格丽咖啡', en: '5F · HANKYU LUXURY, Jewelry & Bvlgari Cafe' },
    { 'zh-CN': '六层 · HANKYU LUXURY 顶奢 · 腕表 · 阿兰杜卡斯', en: '6F · HANKYU LUXURY, Watch Gallery & Ducasse' },
    { 'zh-CN': '七层 · 高级女装 · 居家瓷器 · comfortQ', en: '7F · Premium Ladies, Living & comfortQ' },
    { 'zh-CN': '八层 · GREEN AGE 森系空间 · 男装 · 当代艺术画廊', en: '8F · GREEN AGE, Menswear & Art Gallery' },
    { 'zh-CN': '九层 · 祝祭广场 · 催场 · 咖啡', en: '9F · Festival Plaza, Event Hall & Cafes' },
    { 'zh-CN': '十层 · 梅田集市 Souq · 美妆馆', en: '10F · Umeda SOUQ & Beauty Maison' },
    { 'zh-CN': '十一层 · 亲子童装 · 和服结纳 · 中庭回廊', en: '11F · Baby & Kids, Kimono & Atrium Balcony' },
    { 'zh-CN': '十二层 · 祝祭美食街 · 鼎泰丰 · 东洋亭', en: '12F · Shukusai Dining & Atrium Overlook' },
    { 'zh-CN': '十三层 · 祝祭美食街 · 屋上庭园夜景廊道', en: '13F · Shukusai Dining & Rooftop Garden View' },
  ],
}

// Per-floor Hankyu JR-Side lift shaft heights aligned strictly to each floor's finished ceilY:
// B2: 4.08 (hankyuMarket 4.084), B1: 3.84 (depachika 3.85), 1F/2F: 5.34 (flagship 5.34/11.34),
// 3F/4F: 2.42, 5F/6F: 3.40, 7F/8F: 2.92, 9F/10F/11F: 4.80, 12F: 4.10, 13F: 4.20.
export function hankyuDeptLiftShaftHeight(y: number): number {
  if (y === -12) return 4.08
  if (y === -6) return 3.84
  if (y === 0 || y === 6) return 5.34
  if (y === 12 || y === 15) return 2.42
  if (y === 18 || y === 22) return 3.4
  if (y === 26 || y === 29.5) return 2.92
  if (y === 33 || y === 39 || y === 45) return 4.8
  if (y === 51) return 4.1
  if (y === 56) return 4.2
  return 3.4
}

// Per-floor Hanshin lift portal/collision heights aligned strictly to each floor's finished ceilY:
// B2: -7.60 (4.40), B1: -1.72 (4.28), 1F/2F: 5.02 / 11.02 (5.02),
// 3F/4F: 2.66, 5F/6F: 3.60, 7F/8F: 3.15, 9F: 38.20 (5.20), 11F: 49.80 (4.80), 12F roof pavilion: 4.20.
export function hanshinLiftShaftHeight(y: number): number {
  if (y === -12) return 4.4
  if (y === -6) return 4.28
  if (y === 0 || y === 6) return 5.02
  if (y === 12 || y === 15) return 2.66
  if (y === 18 || y === 22) return 3.6
  if (y === 26 || y === 29.5) return 3.15
  if (y === 33) return 5.2
  if (y === 45) return 4.8
  if (y === 51) return 4.2
  return 3.15
}

// 2. Hanshin Department Store Umeda Main Store Central Elevator (中央エレベーター, B2–9F, 11 stops):
// Reuses the surveyed publicElevators[1] core at [104.2, 195.5] facing north (-Z).
// Real-world #7 car is the sole bank reaching B2F Hanshin Bar Yokocho.
export const hanshinDeptLiftYaw = HANSHIN_CENTRAL_LIFT.yaw // Math.PI, faces north (-z)

export const hanshinDeptLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: HANSHIN_CENTRAL_LIFT.x,
  z: HANSHIN_CENTRAL_LIFT.z,
  offset: 0,
  levels: [...HANSHIN_CENTRAL_LIFT.levels],
  numbers: [...HANSHIN_CENTRAL_LIFT.numbers],
  shaft: {
    yaw: hanshinDeptLiftYaw,
    width: HANSHIN_CENTRAL_LIFT.width,
    depth: HANSHIN_CENTRAL_LIFT.depth,
    approach: HANSHIN_CENTRAL_LIFT.approach,
    sides: HANSHIN_CENTRAL_LIFT.levels.map(() => 1 as const),
  },
  name: { 'zh-CN': '阪神梅田本店 中央电梯', en: 'Hanshin Umeda Central Lift' },
  stops: [
    { 'zh-CN': '地下二层 · 阪神バル横丁 · 美食酒吧街', en: 'B2 · Hanshin Bar Yokocho & Gourmet' },
    { 'zh-CN': '地下一层 · 阪神食品馆 · Snack Park', en: 'B1 · Hanshin Food Hall & Snack Park' },
    { 'zh-CN': '一层 · 食祭露台 · 甜点名产 · 御堂筋口', en: '1F · Shokusai Terrace & Midosuji' },
    { 'zh-CN': '二层 · 饰品杂货 · 化妆品 · 步行天桥', en: '2F · Hanshin 2F & Pedestrian Deck' },
    { 'zh-CN': '三层 · 鞋包配件 · 健康美妆', en: '3F · Shoes, Bags & Wellness Beauty' },
    { 'zh-CN': '四层 · 女装时尚 · Cafe Fruits', en: '4F · Ladies Fashion & Cafe Fruits' },
    { 'zh-CN': '五层 · 男女时尚 · 高尔夫 · Cafe Morozov', en: '5F · Fashion, Golf & Cafe Morozov' },
    { 'zh-CN': '六层 · 梅田洛夫特 Loft · 芝麻街市集 · 亲子', en: '6F · Umeda Loft, Sesame Street & Kids' },
    { 'zh-CN': '七层 · 居家生活 · 无印良品 MUJI', en: '7F · Living & MUJI' },
    { 'zh-CN': '八层 · 大催事场 · ART GALLERY · 珠宝', en: '8F · Event Hall, Art Gallery & Jewelry' },
    { 'zh-CN': '九层 · 阪神大食堂 · 美食大厅与名店街', en: '9F · Hanshin Daishokudo Dining Floor' },
  ],
}

// 3. Hanshin Department Store Umeda Main Store West Elevator (西エレベーター ①②, B1–9F, 10 stops):
// Activates the surveyed publicElevators[0] core at [48.9, 191.2] facing south (+Z) into the sales floor.
export const hanshinWestLiftYaw = HANSHIN_WEST_LIFT.yaw // 0, faces south (+z)

export const hanshinWestLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: HANSHIN_WEST_LIFT.x,
  z: HANSHIN_WEST_LIFT.z,
  offset: 0,
  levels: [...HANSHIN_WEST_LIFT.levels],
  numbers: [...HANSHIN_WEST_LIFT.numbers],
  shaft: {
    yaw: hanshinWestLiftYaw,
    width: HANSHIN_WEST_LIFT.width,
    depth: HANSHIN_WEST_LIFT.depth,
    approach: HANSHIN_WEST_LIFT.approach,
    sides: HANSHIN_WEST_LIFT.levels.map(() => 1 as const),
  },
  name: { 'zh-CN': '阪神梅田本店 西侧电梯', en: 'Hanshin Umeda West Lift' },
  stops: [
    { 'zh-CN': '地下一层 · 阪神食品馆西翼 · 甜点名酒', en: 'B1 · Hanshin Food Hall West' },
    { 'zh-CN': '一层 · 食祭露台西侧 · 五十铃茶屋', en: '1F · Shokusai Terrace West' },
    { 'zh-CN': '二层 · 生活杂货 · 中川政七商店', en: '2F · Lifestyle Goods & Accessories West' },
    { 'zh-CN': '三层 · 健康美妆 · Biople · 欧舒丹', en: '3F · Wellness Beauty & Cosmetics West' },
    { 'zh-CN': '四层 · 女装时尚 · Onward · agnès b.', en: '4F · Ladies Fashion West' },
    { 'zh-CN': '五层 · 设计师时尚 · PLEATS PLEASE', en: '5F · Designer Fashion West' },
    { 'zh-CN': '六层 · 亲子童装 · THE NORTH FACE', en: '6F · Baby, Kids & Outdoor West' },
    { 'zh-CN': '七层 · Afternoon Tea 茶室 · 居家生活', en: '7F · Afternoon Tea TEAROOM & Living' },
    { 'zh-CN': '八层 · 礼服女装 · 客户咨询 · 大催事场', en: '8F · Formal Wear & Event Hall West' },
    { 'zh-CN': '九层 · 阪神大食堂 · 西侧八大名店餐厅街', en: '9F · Hanshin Daishokudo Restaurants' },
  ],
}

// 4. Hanshin Department Store East Observation Glass Elevator (東エレベーター C/D, B1–9F, 11F, 12F, 12 stops):
// Transparent glass shaft at [134.8, 235.4] facing west (-X) connecting B1–9F directly with
// 11F Umeda South Hall transfer lobby and the open-air 12F Rooftop Plaza (屋上広場).
export const hanshinEastLiftYaw = HANSHIN_EAST_LIFT.yaw // -Math.PI / 2, faces west (-x)

export const hanshinEastLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: HANSHIN_EAST_LIFT.x,
  z: HANSHIN_EAST_LIFT.z,
  offset: 0,
  levels: [...HANSHIN_EAST_LIFT.levels],
  numbers: [...HANSHIN_EAST_LIFT.numbers],
  shaft: {
    yaw: hanshinEastLiftYaw,
    width: HANSHIN_EAST_LIFT.width,
    depth: HANSHIN_EAST_LIFT.depth,
    approach: HANSHIN_EAST_LIFT.approach,
    sides: HANSHIN_EAST_LIFT.levels.map(() => 1 as const),
  },
  name: { 'zh-CN': '阪神梅田本店 东侧观光电梯', en: 'Hanshin Umeda East Glass Lift' },
  stops: [
    { 'zh-CN': '地下一层 · 阪神食品馆东翼 · 地下通道', en: 'B1 · Hanshin Food Hall East' },
    { 'zh-CN': '一层 · 御堂筋东翼 · 一保堂 · TWG Tea', en: '1F · Midosuji East & Tea Boutiques' },
    { 'zh-CN': '二层 · 化妆品走廊 · 御堂筋天桥口', en: '2F · Cosmetics Gallery & East Deck' },
    { 'zh-CN': '三层 · 鞋包南翼 · Cosme Kitchen 窗景', en: '3F · Shoes, Bags & Cosme Kitchen' },
    { 'zh-CN': '四层 · 女装南翼 · Cafe Fruits', en: '4F · Ladies Fashion South Wing' },
    { 'zh-CN': '五层 · 男装高尔夫 · Cafe Morozov', en: '5F · Menswear & Golf South Wing' },
    { 'zh-CN': '六层 · 梅田洛夫特 Loft · 芝麻街市集', en: '6F · Umeda Loft & Sesame Street' },
    { 'zh-CN': '七层 · 无印良品 MUJI · 吃茶室コホロ', en: '7F · MUJI & Koholo Cafe' },
    { 'zh-CN': '八层 · ART GALLERY 艺术画廊 · 大催事场', en: '8F · Art Gallery & Event Hall East' },
    { 'zh-CN': '九层 · 阪神大食堂 · Food Hall · 星巴克', en: '9F · Hanshin Food Hall & Starbucks' },
    { 'zh-CN': '十一层 · 梅田サウスホール · 空中联络厅', en: '11F · Umeda South Hall Transfer Lobby' },
    { 'zh-CN': '十二层 · 露天屋上广场 · 繁昌稻荷大明神', en: '12F · Open-Air Rooftop Plaza & Shrine' },
  ],
}

export const deptStoreLifts = [hankyuDeptLift, hanshinDeptLift, hanshinWestLift, hanshinEastLift] as const

export const deptStoreLiftPlan = floorplan()
const g = deptStoreLiftPlan.at()
for (const y of hankyuDeptLift.levels) {
  g.block(
    y,
    hankyuDeptLift.x,
    hankyuDeptLift.z,
    hankyuDeptLift.shaft.width,
    hankyuDeptLift.shaft.depth,
    hankyuDeptLiftYaw,
    hankyuDeptLiftShaftHeight(y),
  )
}
// Hanshin Central & West 1F (y=0) & 2F (y=6) already carry 4.3 x 3.29 collision blocks in hanshinLayout.ts.
for (const y of hanshinDeptLift.levels) {
  if (y === 0 || y === 6) continue
  g.block(y, hanshinDeptLift.x, hanshinDeptLift.z, 4.3, 3.29, 0, hanshinLiftShaftHeight(y))
}
for (const y of hanshinWestLift.levels) {
  if (y === 0 || y === 6) continue
  g.block(y, hanshinWestLift.x, hanshinWestLift.z, 4.3, 3.29, 0, hanshinLiftShaftHeight(y))
}
// Hanshin East transparent glass lift is newly built across all 12 stops (B1–9F, 11F, 12F).
for (const y of hanshinEastLift.levels) {
  g.block(
    y,
    hanshinEastLift.x,
    hanshinEastLift.z,
    hanshinEastLift.shaft.width,
    hanshinEastLift.shaft.depth,
    hanshinEastLiftYaw,
    hanshinLiftShaftHeight(y),
  )
}

const stopCopy: Record<
  'hankyu' | 'hanshinCentral' | 'hanshinWest' | 'hanshinEast',
  Record<number, [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]>
> = {
  hankyu: {
    [-12]: [
      'hankyuDeptLiftB2',
      '阪急百货电梯 B2',
      'Hankyu Department Store Lift · B2',
      '阪急うめだ本店 エレベーター B2',
      '阪急百货梅田本店地下二层生鲜市场电梯厅，紧邻木村水果与生鲜柜台，可无障碍直达 B1 食品馆、1F–8F 全馆卖场、9F 祝祭广场至 13F 祝祭美食街。',
      'B2 Fresh Market elevator lobby inside Hankyu Department Store Umeda beside Kimura Fruit, serving all 15 public floors from B2 through 13F Shukusai Dining.',
    ],
    [-6]: [
      'hankyuDeptLiftB1',
      '阪急百货电梯 B1',
      'Hankyu Department Store Lift · B1',
      '阪急うめだ本店 エレベーター B1',
      '阪急百货梅田本店地下一层 Depachika 食品馆电梯厅，可无障碍直达 B2 生鲜市场及 1F–13F 全馆卖场与餐饮层。',
      'B1 Depachika Food Hall elevator lobby in Hankyu Department Store Umeda, offering step-free travel across B2 Fresh Market and all floors from 1F to 13F.',
    ],
    0: [
      'hankyuDeptLift1',
      '阪急百货电梯 1F',
      'Hankyu Department Store Lift · 1F',
      '阪急うめだ本店 エレベーター 1F',
      '阪急百货梅田本店一层配饰馆电梯厅，毗邻 1F 南北丝带灯通廊与圣诞橱窗，直通地下食品层及 2F–13F 全馆卖场与祝祭广场。',
      '1F Accessories lobby elevator inside Hankyu Department Store Umeda near the Lumiere Ribbon concourse and Christmas windows, serving B2 to 13F.',
    ],
    6: [
      'hankyuDeptLift2',
      '阪急百货电梯 2F',
      'Hankyu Department Store Lift · 2F',
      '阪急うめだ本店 エレベーター 2F',
      '阪急百货梅田本店二层美妆馆电梯厅，衔接二层步行连桥，可无障碍直达 B2–1F 以及 3F–13F 全馆卖场、祝祭广场与美食街。',
      '2F Cosmetics gallery elevator lobby in Hankyu Department Store Umeda linking the pedestrian bridge with B2-1F and all upper floors from 3F to 13F.',
    ],
    12: [
      'hankyuDeptLift3',
      '阪急百货电梯 3F',
      'Hankyu Department Store Lift · 3F',
      '阪急うめだ本店 エレベーター 3F',
      '阪急百货梅田本店三层 JR 侧电梯厅，步出即达 BEYOND WORLD 无白潮奢空间、设计师女装与香氛街，可直达 B2–13F 全馆。',
      '3F JR-side elevator lobby inside Hankyu Department Store Umeda opening onto BEYOND WORLD, designer mode fashion and the fragrance gallery, serving B2 to 13F.',
    ],
    15: [
      'hankyuDeptLift4',
      '阪急百货电梯 4F',
      'Hankyu Department Store Lift · 4F',
      '阪急うめだ本店 エレベーター 4F',
      '阪急百货梅田本店四层 JR 侧电梯厅，连通当代女装区、Al Bicerin 咖啡馆与南侧大型鞋履画廊，可无障碍直达 B2–13F 全馆。',
      '4F JR-side elevator lobby inside Hankyu Department Store Umeda linking contemporary womenswear, Al Bicerin cafe and the flagship shoe gallery across B2 to 13F.',
    ],
    18: [
      'hankyuDeptLift5',
      '阪急百货电梯 5F',
      'Hankyu Department Store Lift · 5F',
      '阪急うめだ本店 エレベーター 5F',
      '阪急百货梅田本店五层 HANKYU LUXURY 电梯厅，毗邻国际奢品精品店、高级珠宝画廊与宝格丽大阪咖啡馆，可无障碍直达 B2–13F。',
      '5F HANKYU LUXURY JR-side elevator lobby in Hankyu Department Store Umeda beside international boutiques, fine jewelry and Bvlgari Osaka Cafe, serving B2 to 13F.',
    ],
    22: [
      'hankyuDeptLift6',
      '阪急百货电梯 6F',
      'Hankyu Department Store Lift · 6F',
      '阪急うめだ本店 エレベーター 6F',
      '阪急百货梅田本店六层 HANKYU LUXURY 电梯厅，紧邻礼宾台、腕表画廊、爱马仕旗舰区及阿兰杜卡斯沙龙，可直达 B2–13F 全馆。',
      '6F HANKYU LUXURY JR-side elevator lobby near the concierge lounge, luxury watch gallery, Hermes flagship and Alain Ducasse Salon, serving B2 to 13F.',
    ],
    26: [
      'hankyuDeptLift7',
      '阪急百货电梯 7F',
      'Hankyu Department Store Lift · 7F',
      '阪急うめだ本店 エレベーター 7F',
      '阪急百货梅田本店七层 JR 侧电梯厅，连通高级女装、名瓷家居卖场、麦森咖啡馆与 comfortQ 家具选品区，可直达 B2–13F 全馆。',
      '7F JR-side elevator lobby in Hankyu Department Store Umeda connecting premium womenswear, fine porcelain, Meissen Cafe and comfortQ furniture across B2 to 13F.',
    ],
    29.5: [
      'hankyuDeptLift8',
      '阪急百货电梯 8F',
      'Hankyu Department Store Lift · 8F',
      '阪急うめだ本店 エレベーター 8F',
      '阪急百货梅田本店八层 JR 侧电梯厅，步出即达 GREEN AGE 木构森系空间、男装旅行区与常设当代艺术画廊，可无障碍直达 B2–13F。',
      '8F JR-side elevator lobby in Hankyu Department Store Umeda opening onto GREEN AGE sustainable lifestyle zone, menswear and the Contemporary Art Gallery, serving B2 to 13F.',
    ],
    33: [
      'hankyuDeptLift9',
      '阪急百货电梯 9F',
      'Hankyu Department Store Lift · 9F',
      '阪急うめだ本店 エレベーター 9F',
      '阪急百货梅田本店九层 JR 侧电梯厅，步出即达四层挑高祝祭广场、大阶梯与冬季市集，可无障碍直达 B2–8F 与 10F–13F 各层。',
      '9F JR-side elevator lobby inside Hankyu Department Store Umeda opening onto the 4-storey Festival Plaza, grand staircase and seasonal market, serving B2 to 13F.',
    ],
    39: [
      'hankyuDeptLift10',
      '阪急百货电梯 10F',
      'Hankyu Department Store Lift · 10F',
      '阪急うめだ本店 エレベーター 10F',
      '阪急百货梅田本店十层 JR 侧电梯厅，面向祝祭广场中庭回廊与梅田集市 Souq，南侧衔接美妆馆，可无障碍直达 B2–13F 全馆。',
      '10F JR-side elevator lobby in Hankyu Department Store Umeda facing the Festival Plaza overlook gallery, Umeda SOUQ and Beauty Maison, serving B2 to 13F.',
    ],
    45: [
      'hankyuDeptLift11',
      '阪急百货电梯 11F',
      'Hankyu Department Store Lift · 11F',
      '阪急うめだ本店 エレベーター 11F',
      '阪急百货梅田本店十一层 JR 侧电梯厅，步出即达童装精品、KIDS CHARACTERS、和服结纳区与祝祭广场玻璃回廊，可直达 B2–13F。',
      '11F JR-side elevator lobby in Hankyu Department Store Umeda serving designer childrenswear, kimono galleries and the open Festival Plaza glass balcony across B2 to 13F.',
    ],
    51: [
      'hankyuDeptLift12',
      '阪急百货电梯 12F',
      'Hankyu Department Store Lift · 12F',
      '阪急うめだ本店 エレベーター 12F',
      '阪急百货梅田本店十二层祝祭美食街电梯厅，环绕 9F–12F 挑空中庭顶层，荟萃鼎泰丰、东洋亭等 18 家名店，可无障碍直达 B2–13F。',
      '12F Shukusai Dining elevator lobby overlooking the top level of the 4-storey Festival Plaza atrium and 18 signature restaurants, with step-free service across B2 to 13F.',
    ],
    56: [
      'hankyuDeptLift13',
      '阪急百货电梯 13F',
      'Hankyu Department Store Lift · 13F',
      '阪急うめだ本店 エレベーター 13F',
      '阪急百货梅田本店十三层祝祭美食街电梯厅，步出即达六大景观餐厅与屋上庭园夜景玻璃廊道，可无障碍下行至 B2–12F 全馆。',
      '13F Shukusai Dining elevator lobby opening onto six flagship restaurants and the glass gallery overlooking the winter-closed Rooftop Plaza, descending step-free to B2-12F.',
    ],
  },
  hanshinCentral: {
    [-12]: [
      'hanshinDeptLiftB2',
      '阪神百货中央电梯 B2',
      'Hanshin Central Lift · B2',
      '阪神梅田本店 中央エレベーター B2',
      '阪神梅田本店地下二层阪神バル横丁中央电梯厅（唯一通达 B2 的公共电梯），紧邻酒吧区与美食区，可无障碍直达 B1 食品馆及 1F–9F 全馆。',
      'B2 Hanshin Bar Yokocho central elevator lobby — the sole department store lift serving B2F, connecting directly to B1 Food Hall and 1F–9F.',
    ],
    [-6]: [
      'hanshinDeptLiftB1',
      '阪神百货电梯 B1',
      'Hanshin Department Store Lift · B1',
      '阪神梅田本店 中央エレベーター B1',
      '阪神梅田本店地下一层中央电梯厅，直通 Snack Park 立食广场、百货食品馆与阪神大阪梅田站地下街，可无障碍直达 B2 バル横丁及 1F–9F 各层。',
      'B1 central elevator lobby in Hanshin Department Store Umeda connecting Snack Park and the food hall directly to B2 Bar Yokocho and 1F–9F.',
    ],
    0: [
      'hanshinDeptLift1',
      '阪神百货电梯 1F',
      'Hanshin Department Store Lift · 1F',
      '阪神梅田本店 中央エレベーター 1F',
      '阪神梅田本店一层食祭露台中央电梯厅，紧邻御堂筋冬夜灯饰街景，可无障碍直达 B2 バル横丁、B1 食品馆与 2F–9F 各层。',
      '1F Shokusai Terrace central elevator lobby in Hanshin Department Store Umeda along Midosuji, serving B2 Bar Yokocho through 9F Hanshin Daishokudo.',
    ],
    6: [
      'hanshinDeptLift2',
      '阪神百货电梯 2F',
      'Hanshin Department Store Lift · 2F',
      '阪神梅田本店 中央エレベーター 2F',
      '阪神梅田本店二层步道中央电梯厅，连通 JR 大阪站南口与阪急百货天桥，可无障碍往返 B2–1F 与 3F–9F 阪神大食堂。',
      '2F Hanshin Department Store deck central elevator lobby linking the JR Osaka South Gate and Hankyu footbridges with B2–1F and 3F–9F.',
    ],
    12: [
      'hanshinDeptLift3',
      '阪神百货中央电梯 3F',
      'Hanshin Central Lift · 3F',
      '阪神梅田本店 中央エレベーター 3F',
      '阪神梅田本店三层鞋包与健康美妆层中央电梯厅，毗邻 Cosme Kitchen 与精品鞋包区，可直达 B2–9F 全馆。',
      '3F Shoes, Bags & Wellness Beauty central elevator lobby in Hanshin Umeda, offering step-free travel across B2–9F.',
    ],
    15: [
      'hanshinDeptLift4',
      '阪神百货中央电梯 4F',
      'Hanshin Central Lift · 4F',
      '阪神梅田本店 中央エレベーター 4F',
      '阪神梅田本店四层女装时尚层中央电梯厅，毗邻 Onward、agnès b. 与窗边 Cafe Fruits，可直达 B2–9F 全馆。',
      '4F Ladies Fashion central elevator lobby in Hanshin Umeda near Onward and Cafe Fruits, serving B2–9F.',
    ],
    18: [
      'hanshinDeptLift5',
      '阪神百货中央电梯 5F',
      'Hanshin Central Lift · 5F',
      '阪神梅田本店 中央エレベーター 5F',
      '阪神梅田本店五层男女装与高尔夫层中央电梯厅，毗邻 Cafe Morozov 与精品服饰区，可直达 B2–9F 全馆。',
      '5F Fashion & Golf central elevator lobby in Hanshin Umeda near Cafe Morozov, serving B2–9F.',
    ],
    22: [
      'hanshinDeptLift6',
      '阪神百货中央电梯 6F',
      'Hanshin Central Lift · 6F',
      '阪神梅田本店 中央エレベーター 6F',
      '阪神梅田本店六层亲子家庭、芝麻街市集与梅田洛夫特（Umeda Loft）中央电梯厅，可直达 B2–9F 全馆。',
      '6F Family, Sesame Street Market & Umeda Loft central elevator lobby in Hanshin Umeda, serving B2–9F.',
    ],
    26: [
      'hanshinDeptLift7',
      '阪神百货中央电梯 7F',
      'Hanshin Central Lift · 7F',
      '阪神梅田本店 中央エレベーター 7F',
      '阪神梅田本店七层居家生活与无印良品（MUJI）中央电梯厅，紧邻生活杂货区与北窗咖啡馆，可直达 B2–9F 全馆。',
      '7F Living & MUJI central elevator lobby in Hanshin Umeda, serving B2–9F step-free.',
    ],
    29.5: [
      'hanshinDeptLift8',
      '阪神百货中央电梯 8F',
      'Hanshin Central Lift · 8F',
      '阪神梅田本店 中央エレベーター 8F',
      '阪神梅田本店八层大催事场与 ART GALLERY 艺术画廊中央电梯厅，可无障碍直达 B2–9F 全馆。',
      '8F Event Hall & Art Gallery central elevator lobby in Hanshin Umeda, serving B2–9F.',
    ],
    33: [
      'hanshinDeptLift9',
      '阪神百货中央电梯 9F',
      'Hanshin Central Lift · 9F',
      '阪神梅田本店 中央エレベーター 9F',
      '阪神梅田本店九层阪神大食堂中央电梯厅，步出即达 HANSHIN FOOD HALL 美食大厅与八大名店餐厅街，可无障碍下行至 B2–8F。',
      '9F Hanshin Daishokudo central elevator lobby opening directly onto the Food Hall and signature restaurants, descending step-free to B2–8F.',
    ],
  },
  hanshinWest: {
    [-6]: [
      'hanshinWestLiftB1',
      '阪神百货西侧电梯 B1',
      'Hanshin West Lift · B1',
      '阪神梅田本店 西エレベーター B1',
      '阪神梅田本店地下一层西侧电梯厅，紧邻食品馆西翼与甜点酒类柜台，可无障碍直达 1F–9F 各层（不停靠 B2）。',
      'B1 west elevator lobby inside Hanshin Food Hall, offering step-free access to 1F–9F (bypasses B2).',
    ],
    0: [
      'hanshinWestLift1',
      '阪神百货西侧电梯 1F',
      'Hanshin West Lift · 1F',
      '阪神梅田本店 西エレベーター 1F',
      '阪神梅田本店一层食祭露台西侧电梯厅，紧邻五十铃茶屋与和果子卖场，可无障碍直达 B1 与 2F–9F。',
      '1F Shokusai Terrace west elevator lobby near Isuzu Chaya and confectionery rows, serving B1–9F.',
    ],
    6: [
      'hanshinWestLift2',
      '阪神百货西侧电梯 2F',
      'Hanshin West Lift · 2F',
      '阪神梅田本店 西エレベーター 2F',
      '阪神梅田本店二层西侧电梯厅，紧邻中川政七商店、金子眼镜店与饰品专柜，可无障碍直达 B1–9F。',
      '2F west elevator lobby beside Nakagawa Masashichi Shoten and Kaneko Optical, serving B1–9F.',
    ],
    12: [
      'hanshinWestLift3',
      '阪神百货西侧电梯 3F',
      'Hanshin West Lift · 3F',
      '阪神梅田本店 西エレベーター 3F',
      '阪神梅田本店三层西侧健康美妆区（Biople・欧舒丹・SABON）电梯厅，可无障碍直达 B1–9F。',
      '3F west wellness beauty elevator lobby beside Biople, L’Occitane and SABON, serving B1–9F.',
    ],
    15: [
      'hanshinWestLift4',
      '阪神百货西侧电梯 4F',
      'Hanshin West Lift · 4F',
      '阪神梅田本店 西エレベーター 4F',
      '阪神梅田本店四层西侧女装时尚区电梯厅，紧邻 Onward Closet Select 与精品女装，可无障碍直达 B1–9F。',
      '4F west ladies fashion elevator lobby in Hanshin Umeda, serving B1–9F.',
    ],
    18: [
      'hanshinWestLift5',
      '阪神百货西侧电梯 5F',
      'Hanshin West Lift · 5F',
      '阪神梅田本店 西エレベーター 5F',
      '阪神梅田本店五层西侧设计师女装区（PLEATS PLEASE 等）电梯厅，可无障碍直达 B1–9F。',
      '5F west designer fashion elevator lobby in Hanshin Umeda, serving B1–9F.',
    ],
    22: [
      'hanshinWestLift6',
      '阪神百货西侧电梯 6F',
      'Hanshin West Lift · 6F',
      '阪神梅田本店 西エレベーター 6F',
      '阪神梅田本店六层西侧亲子童装与户外区（THE NORTH FACE・MIKI HOUSE）电梯厅，可无障碍直达 B1–9F。',
      '6F west kids and outdoor elevator lobby beside THE NORTH FACE and MIKI HOUSE, serving B1–9F.',
    ],
    26: [
      'hanshinWestLift7',
      '阪神百货西侧电梯 7F',
      'Hanshin West Lift · 7F',
      '阪神梅田本店 西エレベーター 7F',
      '阪神梅田本店七层西侧居家生活区电梯厅，毗邻西北角 Afternoon Tea TEAROOM 茶室，可无障碍直达 B1–9F。',
      '7F west living elevator lobby near Afternoon Tea TEAROOM, serving B1–9F.',
    ],
    29.5: [
      'hanshinWestLift8',
      '阪神百货西侧电梯 8F',
      'Hanshin West Lift · 8F',
      '阪神梅田本店 西エレベーター 8F',
      '阪神梅田本店八层西侧礼服女装与大催事场入口电梯厅，可无障碍直达 B1–9F。',
      '8F west formal wear and Event Hall elevator lobby, serving B1–9F.',
    ],
    33: [
      'hanshinWestLift9',
      '阪神百货西侧电梯 9F',
      'Hanshin West Lift · 9F',
      '阪神梅田本店 西エレベーター 9F',
      '阪神梅田本店九层阪神大食堂西侧电梯厅，步出即达食道园、播重西餐、美美卯、鱼伊等八家老字号名店餐厅街。',
      '9F Hanshin Daishokudo west elevator lobby opening onto the eight signature restaurants (Shokudoen, Harijyu, Mimiu, Uoi, etc.).',
    ],
  },
  hanshinEast: {
    [-6]: [
      'hanshinEastLiftB1',
      '阪神百货东侧观光电梯 B1',
      'Hanshin East Glass Lift · B1',
      '阪神梅田本店 東エレベーター B1',
      '阪神梅田本店地下一层东翼玻璃观光电梯厅，可无障碍直达 1F–9F、11F 梅田サウスホール联络厅及 12F 露天屋上广场。',
      'B1 east glass elevator lobby in Hanshin Umeda offering direct step-free rides to 1F–9F, 11F transfer lobby and 12F Rooftop Plaza.',
    ],
    0: [
      'hanshinEastLift1',
      '阪神百货东侧观光电梯 1F',
      'Hanshin East Glass Lift · 1F',
      '阪神梅田本店 東エレベーター 1F',
      '阪神梅田本店一层东翼（一保堂茶铺与 TWG Tea 旁）透明观光电梯厅，可直上 2F–9F、11F 及 12F 屋上广场。',
      '1F east glass elevator lobby near Ippodo Tea and TWG Tea, ascending directly to 2F–9F, 11F and 12F Rooftop Plaza.',
    ],
    6: [
      'hanshinEastLift2',
      '阪神百货东侧观光电梯 2F',
      'Hanshin East Glass Lift · 2F',
      '阪神梅田本店 東エレベーター 2F',
      '阪神梅田本店二层东翼化妆品廊道透明观光电梯厅，可无障碍直达 B1–9F、11F 及 12F 露天屋上广场。',
      '2F east cosmetics gallery glass elevator lobby serving B1–9F, 11F Umeda South Hall lobby and 12F Rooftop Plaza.',
    ],
    12: [
      'hanshinEastLift3',
      '阪神百货东侧观光电梯 3F',
      'Hanshin East Glass Lift · 3F',
      '阪神梅田本店 東エレベーター 3F',
      '阪神梅田本店三层东侧透明观光电梯厅，紧邻鞋包卖场与御堂筋落地窗景，直达 B1–9F、11F 与 12F 屋上广场。',
      '3F east glass elevator lobby near shoes, bags and Midosuji windows, serving B1–9F, 11F and 12F Rooftop Plaza.',
    ],
    15: [
      'hanshinEastLift4',
      '阪神百货东侧观光电梯 4F',
      'Hanshin East Glass Lift · 4F',
      '阪神梅田本店 東エレベーター 4F',
      '阪神梅田本店四层东侧透明观光电梯厅，连通女装南翼与 B1–9F、11F 及 12F 屋上广场。',
      '4F east glass elevator lobby in Hanshin Umeda, serving B1–9F, 11F and 12F Rooftop Plaza.',
    ],
    18: [
      'hanshinEastLift5',
      '阪神百货东侧观光电梯 5F',
      'Hanshin East Glass Lift · 5F',
      '阪神梅田本店 東エレベーター 5F',
      '阪神梅田本店五层东侧透明观光电梯厅，紧邻男装与高尔夫南翼，直达 B1–9F、11F 与 12F 屋上广场。',
      '5F east glass elevator lobby beside menswear and golf, serving B1–9F, 11F and 12F Rooftop Plaza.',
    ],
    22: [
      'hanshinEastLift6',
      '阪神百货东侧观光电梯 6F',
      'Hanshin East Glass Lift · 6F',
      '阪神梅田本店 東エレベーター 6F',
      '阪神梅田本店六层东侧透明观光电梯厅，步出即达梅田洛夫特（Umeda Loft）旗舰卖场与芝麻街市集，可直上 12F 屋上广场。',
      '6F east glass elevator lobby right at Umeda Loft and Sesame Street Market, with direct service to B1–9F, 11F and 12F.',
    ],
    26: [
      'hanshinEastLift7',
      '阪神百货东侧观光电梯 7F',
      'Hanshin East Glass Lift · 7F',
      '阪神梅田本店 東エレベーター 7F',
      '阪神梅田本店七层东侧透明观光电梯厅，步出即达无印良品（MUJI）南翼卖场与吃茶室コホロ，可直上 12F 屋上广场。',
      '7F east glass elevator lobby beside MUJI and Koholo Cafe, serving B1–9F, 11F and 12F Rooftop Plaza.',
    ],
    29.5: [
      'hanshinEastLift8',
      '阪神百货东侧观光电梯 8F',
      'Hanshin East Glass Lift · 8F',
      '阪神梅田本店 東エレベーター 8F',
      '阪神梅田本店八层东侧透明观光电梯厅，紧邻 ART GALLERY 艺术画廊与大催事场，可直达 B1–9F、11F 与 12F 屋上广场。',
      '8F east glass elevator lobby beside ART GALLERY and the Event Hall, serving B1–9F, 11F and 12F Rooftop Plaza.',
    ],
    33: [
      'hanshinEastLift9',
      '阪神百货东侧观光电梯 9F',
      'Hanshin East Glass Lift · 9F',
      '阪神梅田本店 東エレベーター 9F',
      '阪神梅田本店九层阪神大食堂东侧透明观光电梯厅，紧邻 Food Hall、星巴克与 11F 联络扶梯，可直上 11F 联络厅与 12F 屋上广场。',
      '9F Hanshin Daishokudo east glass elevator lobby beside the Food Hall and Starbucks, rising directly to 11F and 12F Rooftop Plaza.',
    ],
    45: [
      'hanshinEastLift11',
      '阪神百货东侧观光电梯 11F',
      'Hanshin East Glass Lift · 11F',
      '阪神梅田本店 東エレベーター 11F',
      '大阪梅田双子塔南楼十一层梅田サウスホール空中联络厅透明观光电梯（C/D 号机），承接 9F 跨层扶梯并直上 12F 露天屋上广场或下行返馆。',
      '11F Umeda South Hall transfer lobby glass elevator (cars C/D), linking the 9F–11F escalator with 12F Rooftop Plaza and B1–9F.',
    ],
    51: [
      'hanshinEastLift12',
      '阪神百货东侧观光电梯 12F 屋上',
      'Hanshin East Glass Lift · 12F Roof',
      '阪神梅田本店 東エレベーター 12F 屋上広場',
      '阪神梅田本店十二层露天屋上广场深色玻璃电梯亭（C/D 号机），步出即可漫步暖光木塑露台、远眺梅田夜景并参拜繁昌稻荷大明神。',
      '12F open-air Rooftop Plaza dark-glass elevator pavilion (cars C/D), opening onto the lit wood deck, Umeda skyline views and Hanjo Inari Shrine.',
    ],
  },
}

for (const [key, lift] of [
  ['hankyu', hankyuDeptLift],
  ['hanshinCentral', hanshinDeptLift],
  ['hanshinWest', hanshinWestLift],
  ['hanshinEast', hanshinEastLift],
] as const) {
  for (const y of lift.levels) {
    const p = landing(lift, y)
    const [id, zh, en, jp, zhInfo, enInfo] = stopCopy[key][y]
    const code = liftFloor(lift.numbers[lift.levels.indexOf(y)])
    g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
  }
}
