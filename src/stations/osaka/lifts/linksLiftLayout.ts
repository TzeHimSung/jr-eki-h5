import { landing, liftFloor, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import {
  LINKS_CEIL_SPECS,
  LINKS_MAIN_LIFT,
  RESPIRE_EXPRESS_LIFT,
} from '../districts/east/linksUpperCore.ts'

// Per-floor shaft heights strictly below ceiling undersides:
// B1: 4.02 m, 1F/2F: 5.12 m, 3F/4F: 2.62 m (< 2.66), 5F/6F: 3.56 m (< 3.60),
// 7F/8F: 3.12 m (< 3.15), 9F RESPIRE Sky Lobby: 4.95 m (< 5.40).
export function linksLiftShaftHeight(y: number): number {
  if (y === -6) return 4.02
  if (y === 0 || y === 6) return 5.12
  if (y === LINKS_CEIL_SPECS.F3.floorY) return +(LINKS_CEIL_SPECS.F3.ceilY - LINKS_CEIL_SPECS.F3.floorY - 0.04).toFixed(2)
  if (y === LINKS_CEIL_SPECS.F4.floorY) return +(LINKS_CEIL_SPECS.F4.ceilY - LINKS_CEIL_SPECS.F4.floorY - 0.04).toFixed(2)
  if (y === LINKS_CEIL_SPECS.F5.floorY) return +(LINKS_CEIL_SPECS.F5.ceilY - LINKS_CEIL_SPECS.F5.floorY - 0.04).toFixed(2)
  if (y === LINKS_CEIL_SPECS.F6.floorY) return +(LINKS_CEIL_SPECS.F6.ceilY - LINKS_CEIL_SPECS.F6.floorY - 0.04).toFixed(2)
  if (y === LINKS_CEIL_SPECS.F7.floorY) return +(LINKS_CEIL_SPECS.F7.ceilY - LINKS_CEIL_SPECS.F7.floorY - 0.03).toFixed(2)
  if (y === LINKS_CEIL_SPECS.F8.floorY) return +(LINKS_CEIL_SPECS.F8.ceilY - LINKS_CEIL_SPECS.F8.floorY - 0.03).toFixed(2)
  if (y === LINKS_CEIL_SPECS.F9.floorY) return LINKS_CEIL_SPECS.F9.cameraClear
  return 3.12
}

// 1. LINKS UMEDA / Yodobashi Multimedia Umeda central public passenger lift (B1–8F, 9 stops)
export const linksLiftX = LINKS_MAIN_LIFT.x
export const linksLiftZ = LINKS_MAIN_LIFT.z
export const linksLiftWidth = LINKS_MAIN_LIFT.width
export const linksLiftDepth = LINKS_MAIN_LIFT.depth

export const linksLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: linksLiftX,
  z: linksLiftZ,
  offset: 0,
  levels: [...LINKS_MAIN_LIFT.levels],
  numbers: [...LINKS_MAIN_LIFT.numbers],
  shaft: {
    yaw: LINKS_MAIN_LIFT.yaw,
    width: linksLiftWidth,
    depth: linksLiftDepth,
    approach: LINKS_MAIN_LIFT.approach,
    sides: LINKS_MAIN_LIFT.levels.map(() => 1 as const),
  },
  name: { 'zh-CN': 'LINKS 梅田电梯', en: 'LINKS UMEDA Lift' },
  stops: [
    { 'zh-CN': '美食横丁 · 电脑卖场 · 地铁梅田站北口', en: 'Oishii Mono Yokocho · PC Hall · Umeda North Gate' },
    { 'zh-CN': '友都八喜手机卖场 · 梅田 5 号口', en: 'Yodobashi Mobile · Umeda Exit 5' },
    { 'zh-CN': '友都八喜相机卖场 · UNIQLO · A/B 连桥', en: 'Yodobashi Camera · UNIQLO · Bridges A & B' },
    { 'zh-CN': '电视影音 · 露营箱包 · GU · JINS · 3COINS', en: 'TV & Audio · Travel · GU · JINS · 3COINS' },
    { 'zh-CN': '生活家电 · XEBIO · ABC-MART · Gong cha', en: 'Home Appliances · XEBIO · ABC-MART · Gong cha' },
    { 'zh-CN': '玩具游戏模型 · 漫画 · DAISO · Mollyfantasy', en: 'Toys, Games & Models · DAISO · Mollyfantasy' },
    { 'zh-CN': '石井运动旗舰店 · ART SPORTS · 户外服饰', en: 'Ishii Sports Flagship · ART SPORTS · Outdoor' },
    { 'zh-CN': 'ニトリ NITORI 家居 · 洋服の青山 · BunBun', en: 'NITORI Home · Aoyama · BunBun · Salon' },
    { 'zh-CN': 'LINKS DINING 餐厅街 · WeWork · 星巴克 · 酒店联络口', en: 'LINKS DINING · WeWork · Starbucks · RESPIRE Link' },
  ],
}

// 2. Hotel Hankyu RESPIRE OSAKA Express Shuttle Lift (1F / 2F / 8F / 9F — 4 public stops;
//    skips 3F–6F retail & restricts 7F to hotel guests with solid pass-through shaft core).
export const respireLift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> } = {
  x: RESPIRE_EXPRESS_LIFT.x,
  z: RESPIRE_EXPRESS_LIFT.z,
  offset: 0,
  levels: [...RESPIRE_EXPRESS_LIFT.levels],
  numbers: [...RESPIRE_EXPRESS_LIFT.numbers],
  shaft: {
    yaw: RESPIRE_EXPRESS_LIFT.yaw,
    width: RESPIRE_EXPRESS_LIFT.width,
    depth: RESPIRE_EXPRESS_LIFT.depth,
    approach: RESPIRE_EXPRESS_LIFT.approach,
    sides: RESPIRE_EXPRESS_LIFT.levels.map(() => 1 as const),
  },
  name: { 'zh-CN': '阪急龙仕柏酒店直通电梯', en: 'Hotel Hankyu RESPIRE Express Lift' },
  stops: [
    { 'zh-CN': '一层西侧门廊 · Grand Front / JR 大阪站方向', en: '1F West Portal · Grand Front & JR Osaka' },
    { 'zh-CN': '二层步廊组子入口 · 友都八喜西侧外廊', en: '2F Kumiko Portal · Yodobashi West Deck' },
    { 'zh-CN': '八层酒店联络口 · LINKS DINING · WeWork · 星巴克', en: '8F Hotel Portal · LINKS DINING · WeWork · Starbucks' },
    { 'zh-CN': '九层空中大堂 · 前台 · CUÓCA · 日式空中庭园', en: '9F Sky Lobby · Front Desk · CUÓCA · Sky Garden' },
  ],
}

export const linksLifts = [linksLift, respireLift] as const

export const linksLiftPlan = floorplan()
const g = linksLiftPlan.at()

// Central LINKS / Yodobashi lift shaft collision blocks across B1–8F.
for (const y of linksLift.levels) {
  g.block(y, linksLift.x, linksLift.z, linksLift.shaft.width, linksLift.shaft.depth, linksLift.shaft.yaw, linksLiftShaftHeight(y))
}

// RESPIRE Express Shuttle Lift collision blocks on all 4 public stops (1F/2F/8F/9F)
// plus continuous non-interactive structural pass-through shaft blocks on 3F–7F.
for (const y of [...respireLift.levels, ...RESPIRE_EXPRESS_LIFT.passThroughLevels]) {
  g.block(
    y,
    respireLift.x,
    respireLift.z,
    respireLift.shaft.width,
    respireLift.shaft.depth,
    respireLift.shaft.yaw,
    linksLiftShaftHeight(y),
  )
}

const mainStopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  [-6]: [
    'linksLiftB1',
    'LINKS 梅田电梯 B1',
    'LINKS UMEDA Lift · B1',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター B1',
    'LINKS 梅田与友都八喜地下一层的中央电梯厅，邻近美食横丁、电脑卖场与大阪地铁御堂筋线梅田站北改札，可无障碍直达 1F–8F 各层。',
    'B1 central elevator lobby connecting Oishii Mono Yokocho, Yodobashi PC Hall and Osaka Metro Umeda North Gate with 1F–8F.',
  ],
  0: [
    'linksLift1',
    'LINKS 梅田电梯 1F',
    'LINKS UMEDA Lift · 1F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 1F',
    '友都八喜梅田一楼手机卖场与地铁 5 号口旁的中央电梯厅，无障碍直达 B1 美食横丁及 2F–8F 各売场与餐厅层。',
    '1F central elevator lobby between Yodobashi Mobile and Umeda Exit 5, providing step-free access to B1 dining and 2F–8F.',
  ],
  6: [
    'linksLift2',
    'LINKS 梅田电梯 2F',
    'LINKS UMEDA Lift · 2F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 2F',
    '友都八喜相机卖场与 UNIQLO 旁的二楼中央电梯厅，直通 A/B 步行连桥前往大阪站、Grand Front 与阪急方向，无障碍往返 B1–8F。',
    '2F central elevator lobby beside Yodobashi Camera and UNIQLO, linking pedestrian bridges A & B across B1–8F.',
  ],
  12: [
    'linksLift3',
    'LINKS 梅田电梯 3F',
    'LINKS UMEDA Lift · 3F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 3F',
    '三层中央电梯厅，南侧通往友都八喜电视影音、露营箱包与影音软件区，北侧衔接 LINKS 3F GU、JINS 与 3COINS，可直达 B1–8F。',
    '3F central elevator lobby between Yodobashi TV/Audio/Travel and LINKS GU, JINS & 3COINS, serving B1–8F.',
  ],
  15: [
    'linksLift4',
    'LINKS 梅田电梯 4F',
    'LINKS UMEDA Lift · 4F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 4F',
    '四层中央电梯厅，南侧为友都八喜冰箱洗衣机与按摩健康家电层，北侧通往 SUPER SPORTS XEBIO、ABC-MART GRAND STAGE 与 Gong cha。',
    '4F central elevator lobby linking Yodobashi home appliances with SUPER SPORTS XEBIO, ABC-MART GRAND STAGE and Gong cha.',
  ],
  18: [
    'linksLift5',
    'LINKS 梅田电梯 5F',
    'LINKS UMEDA Lift · 5F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 5F',
    '五层中央电梯厅，南侧通往友都八喜玩具游戏、铁道模型、扭蛋森林与漫画区，北侧衔接 DAISO 与 Mollyfantasy 亲子乐园。',
    '5F central elevator lobby connecting Yodobashi toys, games, models and manga with LINKS DAISO and Mollyfantasy.',
  ],
  22: [
    'linksLift6',
    'LINKS 梅田电梯 6F',
    'LINKS UMEDA Lift · 6F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 6F',
    '六层运动户外层中央电梯厅，北栋直通西日本最大石井スポーツ（ISHII SPORTS）旗舰店，南栋衔接 ART SPORTS 与户外服饰区。',
    '6F outdoor & sports central elevator lobby linking the Ishii Sports flagship in LINKS North with ART SPORTS in South.',
  ],
  26: [
    'linksLift7',
    'LINKS 梅田电梯 7F',
    'LINKS UMEDA Lift · 7F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 7F',
    '七层生活家居层中央电梯厅，北栋直通ニトリ（NITORI）主力卖场与沙龙区，南栋衔接洋服の青山、SUIT SQUARE 与 BunBun 钓具店。',
    '7F living & fashion central elevator lobby connecting NITORI in LINKS North with Aoyama, SUIT SQUARE and BunBun.',
  ],
  29.5: [
    'linksLift8',
    'LINKS 梅田电梯 8F',
    'LINKS UMEDA Lift · 8F',
    'LINKS UMEDA・ヨドバシ梅田 エレベーター 8F',
    '八层 LINKS DINING 餐饮街中央电梯厅，汇聚 32 家餐厅，北栋通往 WeWork、星巴克及阪急龙仕柏酒店 8F↔9F 联络扶梯与直通电梯。',
    '8F LINKS DINING central elevator lobby serving 32 restaurants plus LINKS North WeWork, Starbucks and the RESPIRE 8F–9F hotel link.',
  ],
}

const respireStopCopy: Record<
  number,
  [id: string, zh: string, en: string, jp: string, zhInfo: string, enInfo: string]
> = {
  0: [
    'respireLift1',
    '阪急龙仕柏酒店直通电梯 1F',
    'RESPIRE Express Lift · 1F',
    'ホテル阪急レスパイア大阪 直通エレベーター 1F',
    '穿过一楼西侧组子木格门廊即达的阪急龙仕柏酒店直通穿梭电梯，不停靠 3F–7F 商业层，快速直达 8F 餐饮/WeWork 联络口与 9F 空中大堂。',
    '1F express shuttle elevator hall inside the west kumiko portal of Hotel Hankyu RESPIRE OSAKA, running express to 2F, 8F and the 9F Sky Lobby.',
  ],
  6: [
    'respireLift2',
    '阪急龙仕柏酒店直通电梯 2F',
    'RESPIRE Express Lift · 2F',
    'ホテル阪急レスパイア大阪 直通エレベーター 2F',
    '穿过二楼外周步行廊西侧组子门廊即达的酒店直通穿梭电梯厅，直通 1F 入口、8F 酒店联络口与 9F 空中大堂、Grigliato CUÓCA 及日式空中庭园。',
    '2F express shuttle elevator lobby behind the west promenade kumiko entrance, linking 1F, 8F and the 9F Sky Lobby, Grigliato CUÓCA & Japanese Sky Garden.',
  ],
  29.5: [
    'respireLift8',
    '阪急龙仕柏酒店直通电梯 8F',
    'RESPIRE Express Lift · 8F',
    'ホテル阪急レスパイア大阪 直通エレベーター 8F',
    'LINKS UMEDA 八层北栋西侧酒店联络电梯厅，紧邻 WeWork、星巴克与 8F↔9F 酒店专用扶梯，可乘直通穿梭电梯前往 9F 空中大堂或 1F/2F 入口。',
    '8F LINKS North hotel link shuttle elevator lobby beside WeWork, Starbucks and the 8F–9F escalator, offering step-free rides to 9F, 2F and 1F.',
  ],
  33: [
    'respireLift9',
    '阪急龙仕柏酒店直通电梯 9F',
    'RESPIRE Express Lift · 9F',
    'ホテル阪急レスパイア大阪 直通エレベーター 9F',
    '阪急龙仕柏酒店九层空中大堂直通穿梭电梯厅，步出即达 735㎡ 和风现代大堂前台、Grigliato CUÓCA 餐厅与环绕式日式空中庭园。',
    '9F Hotel Hankyu RESPIRE OSAKA Sky Lobby express shuttle hall opening onto the reception lounge, Grigliato CUÓCA and U-shaped Japanese Sky Garden.',
  ],
}

for (const y of linksLift.levels) {
  const p = landing(linksLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = mainStopCopy[y]
  const code = liftFloor(linksLift.numbers[linksLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}

for (const y of respireLift.levels) {
  const p = landing(respireLift, y)
  const [id, zh, en, jp, zhInfo, enInfo] = respireStopCopy[y]
  const code = liftFloor(respireLift.numbers[respireLift.levels.indexOf(y)])
  g.pin(y, p.x, p.z, id, 'rail', zh, en, jp + (jp.includes(code) ? '' : ' ' + code), zhInfo, enInfo)
}
