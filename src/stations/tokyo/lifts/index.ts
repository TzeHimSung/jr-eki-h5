import { landing, type LiftBank } from '../../../core/lift.ts'
import { floorplan } from '../../../kit/floorplan.ts'

export type TokyoLift = LiftBank & {
  readonly id: string
  readonly paid: boolean
  readonly shaft: NonNullable<LiftBank['shaft']>
}

export const tokyoLiftPlan = floorplan()
const floor = tokyoLiftPlan.at()

type LiftSpec = {
  readonly id: string
  readonly paid: boolean
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly levels: number[]
  readonly numbers: number[]
  readonly sides: (1 | -1)[]
  readonly name: { readonly 'zh-CN': string; readonly en: string }
  readonly jp: string
  readonly stops: { readonly 'zh-CN': string; readonly en: string }[]
  readonly info: { readonly 'zh-CN': string; readonly en: string }
}

const liftSpecs: readonly LiftSpec[] = [
  // --- 3 Public Barrier-Free Lifts (strictly outside JR ticket gates, B1 <-> 1F) ---
  {
    id: 'marunouchiNorthLift',
    paid: false,
    x: -16.5,
    z: -88,
    yaw: Math.PI / 2,
    levels: [-6, 0],
    numbers: [-1, 1],
    sides: [-1, 1],
    name: { 'zh-CN': '丸之内北穹顶电梯', en: 'Marunouchi North Dome Lift' },
    jp: '丸の内北口 エレベーター',
    stops: [
      { 'zh-CN': 'B1 丸之内地下自由通路（北）', en: 'B1 Marunouchi UG Free Passage (North)' },
      { 'zh-CN': '1F 丸之内北穹顶・北自由通路', en: '1F Marunouchi North Dome & Free Passage' },
    ],
    info: {
      'zh-CN': '连接丸之内北穹顶 1F 公共区与 B1 丸之内地下自由通路，贯通双面开门，无须进闸。',
      en: 'Public through-car lift linking 1F Marunouchi North Dome and B1 Marunouchi Underground Free Passage outside the ticket gates.',
    },
  },
  {
    id: 'marunouchiSouthLift',
    paid: false,
    x: -16.5,
    z: 88,
    yaw: Math.PI / 2,
    levels: [-6, 0],
    numbers: [-1, 1],
    sides: [-1, 1],
    name: { 'zh-CN': '丸之内南穹顶・动轮广场电梯', en: 'Marunouchi South Dome & Wheel Plaza Lift' },
    jp: '丸の内南口・動輪の広場 エレベーター',
    stops: [
      { 'zh-CN': 'B1 动轮广场・丸之内地下南口', en: 'B1 Wheel Plaza & Marunouchi UG South' },
      { 'zh-CN': '1F 丸之内南穹顶・丸之内南口', en: '1F Marunouchi South Dome & South Gate' },
    ],
    info: {
      'zh-CN': '连接丸之内南穹顶 1F 公共区与 B1 动轮广场，贯通双面开门，无须进闸。',
      en: 'Public through-car lift linking 1F Marunouchi South Dome and B1 Wheel Plaza outside the ticket gates.',
    },
  },
  {
    id: 'yaesuCentralLift',
    paid: false,
    x: 196,
    z: -18,
    yaw: Math.PI / 2,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '八重洲中央口・GrandRoof 电梯', en: 'Yaesu Central & GrandRoof Lift' },
    jp: '八重洲中央口・グランルーフ エレベーター',
    stops: [
      { 'zh-CN': 'B1 东京站一番街・八重洲地下中央口', en: 'B1 First Avenue & Yaesu UG Central' },
      { 'zh-CN': '1F 八重洲中央口步廊', en: '1F Yaesu Central Promenade' },
      { 'zh-CN': '2F GrandRoof 步行甲板', en: '2F GrandRoof Pedestrian Deck' },
    ],
    info: {
      'zh-CN': '连接 B1 东京站一番街、1F 八重洲步廊与 2F GrandRoof 步行甲板，贯通双面开门，无须进闸。',
      en: 'Public through-car lift linking B1 First Avenue, 1F Yaesu Promenade, and 2F GrandRoof Deck outside the ticket gates.',
    },
  },
  {
    id: 'grandRoofNorthLift',
    paid: false,
    x: 201,
    z: -106,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [1, -1, 1],
    name: { 'zh-CN': '大丸东京・GrandRoof 北电梯', en: 'Daimaru & GrandRoof North Lift' },
    jp: '大丸東京・グランルーフ北 エレベーター',
    stops: [
      { 'zh-CN': 'B1 动漫人物街・大丸美食街', en: 'B1 Character Street & Daimaru Hoppe Town' },
      { 'zh-CN': '1F 八重洲北口・大丸东京', en: '1F Yaesu North & Daimaru Tokyo' },
      { 'zh-CN': '2F GrandRoof 北花园・大丸 2F', en: '2F GrandRoof North Garden & Daimaru 2F' },
    ],
    info: {
      'zh-CN': '连接 B1 东京动漫人物街、1F 大丸东京入口与 2F GrandRoof 北花园的无障碍公共电梯。',
      en: 'Public barrier-free lift connecting B1 Character Street, 1F Daimaru Tokyo, and 2F GrandRoof North Garden.',
    },
  },
  {
    id: 'marunouchiMetroLift',
    paid: false,
    x: -56,
    z: -24,
    yaw: Math.PI / 2,
    levels: [-6, 0],
    numbers: [-1, 1],
    sides: [1, -1],
    name: { 'zh-CN': '丸之内中央广场・地铁 M17 电梯', en: 'Marunouchi Plaza & Metro M17 Lift' },
    jp: '丸の内駅前広場・丸ノ内線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 东京 Metro 丸之内线 M17・行幸地下画廊', en: 'B1 Tokyo Metro M17 & Gyoko Gallery' },
      { 'zh-CN': '1F 丸之内站前中央广场', en: '1F Marunouchi Central Plaza' },
    ],
    info: {
      'zh-CN': '连接 1F 丸之内中央广场与 B1 东京 Metro 丸之内线东京站（M17）大厅的公共电梯。',
      en: 'Public lift linking 1F Marunouchi Station Plaza and B1 Tokyo Metro Marunouchi Line (M17) concourse.',
    },
  },
  {
    id: 'keiyoPublicLift',
    paid: false,
    x: -42.5,
    z: 168,
    yaw: 0,
    levels: [-12, -6],
    numbers: [-2, -1],
    sides: [1, -1],
    name: { 'zh-CN': '京叶地下丸之内口・艺术走廊电梯', en: 'Keiyo UG Marunouchi & Art Road Lift' },
    jp: '京葉地下丸の内口・アートロード エレベーター',
    stops: [
      { 'zh-CN': 'B2 京叶地下丸之内口公共前厅', en: 'B2 Keiyo UG Marunouchi Public Forecourt' },
      { 'zh-CN': 'B1 丸之内艺术走廊・KITTE 方向', en: 'B1 Marunouchi Art Road & KITTE Link' },
    ],
    info: {
      'zh-CN': '连接 B1 KITTE 丸之内南向艺术走廊与 B2 京叶地下丸之内口公共前厅，无须进闸。',
      en: 'Public barrier-free lift linking B1 KITTE Art Road down to the B2 Keiyo UG Marunouchi public forecourt.',
    },
  },
  // --- 3 Phase-3 Public Complex Lifts (KITTE B1-6F Garden, TOFROM YAESU B2-2F, Midtown Yaesu B2-2F) ---
  {
    id: 'kitteLift',
    paid: false,
    x: -124,
    z: 116,
    yaw: Math.PI / 2,
    levels: [-6, 0, 6, 22],
    numbers: [-1, 1, 2, 6],
    sides: [1, 1, 1, 1],
    name: { 'zh-CN': 'KITTE 丸之内・6F 屋顶观景台电梯', en: 'KITTE Marunouchi & 6F Garden Lift' },
    jp: 'KITTE丸の内・6F屋上庭園 エレベーター',
    stops: [
      { 'zh-CN': 'B1 KITTE GRANCHÉ 美食街', en: 'B1 KITTE GRANCHE Food Hall' },
      { 'zh-CN': '1F KITTE 丸之内中庭大厅', en: '1F KITTE Marunouchi Atrium' },
      { 'zh-CN': '2F KITTE 环廊・博物馆', en: '2F KITTE Gallery & Intermediatheque' },
      { 'zh-CN': '6F KITTE Garden 屋顶观景台', en: '6F KITTE Garden Rooftop Observatory' },
    ],
    info: {
      'zh-CN': '贯穿 KITTE 丸之内 B1、1F 中庭、2F 环廊并直达 6F 免费屋顶观景台（22 m 高程俯瞰东京站全景）的公共电梯。',
      en: 'Public express lift rising from B1 KITTE GRANCHE through 1F/2F directly up to the 6F KITTE Garden Rooftop Observatory overlooking Tokyo Station.',
    },
  },
  {
    id: 'tofromLift',
    paid: false,
    x: 321,
    z: -40,
    yaw: Math.PI / 2,
    levels: [-12, -6, 0, 6],
    numbers: [-2, -1, 1, 2],
    sides: [1, 1, 1, 1],
    name: { 'zh-CN': 'TOFROM YAESU・巴士总站 A 区电梯', en: 'TOFROM YAESU & Bus Terminal Area A Lift' },
    jp: 'TOFROM YAESU・バスターミナルA エレベーター',
    stops: [
      { 'zh-CN': 'B2 巴士总站地下 A 区（1–6 泊位）', en: 'B2 Bus Terminal Area A (Gates 1–6)' },
      { 'zh-CN': 'B1 售票厅・旅游问讯・八重洲地下街', en: 'B1 Ticketing, Tourist Info & Yaechika' },
      { 'zh-CN': '1F TOFROM YAESU 贯通通廊', en: '1F TOFROM YAESU Penetration Passageway' },
      { 'zh-CN': '2F 樱花通露台休息区', en: '2F Terrace Sakura-dori Lounge' },
    ],
    info: {
      'zh-CN': '连接 2026 新开业 TOFROM YAESU 1F/2F 商业区与地下巴士总站第 2 期（A 区 B1/B2）的无障碍公共电梯。',
      en: 'Public lift linking B2/B1 Bus Terminal Tokyo Yaesu Area A with 1F/2F TOFROM YAESU Tower.',
    },
  },
  {
    id: 'midtownYaesuLift',
    paid: false,
    x: 321,
    z: 40,
    yaw: Math.PI / 2,
    levels: [-12, -6, 0, 6],
    numbers: [-2, -1, 1, 2],
    sides: [1, 1, 1, 1],
    name: { 'zh-CN': '东京中城八重洲・巴士总站 B 区电梯', en: 'Midtown Yaesu & Bus Terminal Area B Lift' },
    jp: '東京ミッドタウン八重洲・バスターミナルB エレベーター',
    stops: [
      { 'zh-CN': 'B2 巴士总站地下 B 区（11–16 泊位）', en: 'B2 Bus Terminal Area B (Gates 11–16)' },
      { 'zh-CN': 'B1 巴士候车大厅・八重洲地下街', en: 'B1 Bus Waiting Hall & Yaechika' },
      { 'zh-CN': '1F 东京中城八重洲商业中庭', en: '1F Tokyo Midtown Yaesu Galleria' },
      { 'zh-CN': '2F Yaesu Public 美食空间', en: '2F Yaesu Public Food Hall' },
    ],
    info: {
      'zh-CN': '连接东京中城八重洲 1F/2F Yaesu Public 与地下巴士总站第 1 期（B 区 B1/B2）的无障碍公共电梯。',
      en: 'Public lift linking B2/B1 Bus Terminal Tokyo Yaesu Area B with 1F Galleria and 2F Yaesu Public.',
    },
  },
  // --- 2 Phase-4 Public Marunouchi West Express Observatory Lifts (Shin-Maru B1-7F & Maru Bldg B1-5F) ---
  {
    id: 'shinMaruLift',
    paid: false,
    x: -186,
    z: -62,
    yaw: Math.PI / 2,
    levels: [-6, 0, 26],
    numbers: [-1, 1, 7],
    sides: [1, 1, 1],
    name: { 'zh-CN': '新丸大厦・7F 丸之内露台电梯', en: 'Shin-Marunouchi Bldg & 7F Terrace Lift' },
    jp: '新丸ビル・7F丸の内ハウス エレベーター',
    stops: [
      { 'zh-CN': 'B1 新丸美食长廊・大手町枢纽', en: 'B1 Gourmet Arcade & Otemachi Link' },
      { 'zh-CN': '1F 新丸之内大厦中庭・仲通', en: '1F Shin-Marunouchi Atrium & Nakadori' },
      { 'zh-CN': '7F 丸之内ハウス 免费全景露台', en: '7F Marunouchi House Panoramic Terrace' },
    ],
    info: {
      'zh-CN': '直达新丸之内大厦 B1、1F 中庭与 7F 丸之内ハウス免费观景露台（26 m 高程正面俯瞰 335 m 东京站红砖站舍）。',
      en: 'Public express lift rising from B1 and 1F Atrium straight to the 7F Marunouchi House panoramic terrace facing Tokyo Station.',
    },
  },
  {
    id: 'maruBldgLift',
    paid: false,
    x: -186,
    z: 62,
    yaw: Math.PI / 2,
    levels: [-6, 0, 22],
    numbers: [-1, 1, 5],
    sides: [1, 1, 1],
    name: { 'zh-CN': '丸大厦・5F 观景露台电梯', en: 'Marunouchi Bldg & 5F Terrace Lift' },
    jp: '丸ビル・5F展望テラス エレベーター',
    stops: [
      { 'zh-CN': 'B1 丸大厦 Maruchika・二重桥前 C10', en: 'B1 Maruchika & Nijubashimae C10' },
      { 'zh-CN': '1F Maru Cube 挑空中庭・仲通', en: '1F Maru Cube Atrium & Nakadori' },
      { 'zh-CN': '5F 丸大厦观景露台（南穹顶全景）', en: '5F Marunouchi Bldg Observatory Terrace' },
    ],
    info: {
      'zh-CN': '连接丸大厦 B1 Maruchika、1F Maru Cube 挑空中庭与 5F 户外观景露台的公共直达电梯。',
      en: 'Public express lift connecting B1 Maruchika, 1F Maru Cube Atrium, and the 5F outdoor observatory terrace.',
    },
  },
  // --- Phase-5 Public Department Store Lift (Daimaru Tokyo B1-2F, slot #24 of 2x12 lift atlas) ---
  {
    id: 'daimaruLift',
    paid: false,
    x: 256,
    z: -107.5,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [1, 1, 1],
    name: { 'zh-CN': '大丸东京店馆内电梯（B1–2F）', en: 'Daimaru Tokyo Department Lift (B1–2F)' },
    jp: '大丸東京店 店内エレベーター',
    stops: [
      { 'zh-CN': 'B1 大丸ほっぺタウン（便当・甜点）', en: 'B1 Daimaru Hoppe Town Food Hall' },
      { 'zh-CN': '1F 大丸甜点礼盒大厅・八重洲北口', en: '1F Daimaru Confectionery Gallery' },
      { 'zh-CN': '2F 大丸国际美妆廊・GrandRoof 连廊', en: '2F Daimaru Luxury & GrandRoof Skybridge' },
    ],
    info: {
      'zh-CN': '贯通大丸东京店 B1 美食街、1F 甜点大厅与 2F 国际美妆精品廊的无障碍百货电梯。',
      en: 'Public department store lift connecting Daimaru Tokyo B1 Hoppe Town, 1F Confectionery, and 2F Luxury & GrandRoof Skybridge.',
    },
  },
  // --- 7 Paid Barrier-Free Lifts (strictly inside JR paid zone) ---
  {
    id: 'chuoLift',
    paid: true,
    x: 12,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 10],
    numbers: [-1, 1, 3],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '中央线 1・2 番站台电梯', en: 'Chuo Line Platforms 1 & 2 Lift' },
    jp: '1・2番線 中央線エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '3F 1・2 番站台（中央快速线）', en: '3F Platforms 1 & 2 (Chuo Rapid)' },
    ],
    info: {
      'zh-CN': '直通 B1 GRANSTA、1F 站厅与 3F 高架中央快速线 1・2 番站台（闸内）。',
      en: 'Barrier-free lift inside the gates linking B1 GRANSTA, 1F Concourse, and 3F Chuo Line Platforms 1 & 2.',
    },
  },
  {
    id: 'platform34Lift',
    paid: true,
    x: 30,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '3・4 番站台电梯', en: 'Platforms 3 & 4 Lift' },
    jp: '3・4番線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '2F 3・4 番站台（京滨东北・山手线）', en: '2F Platforms 3 & 4 (Keihin-Tohoku / Yamanote)' },
    ],
    info: {
      'zh-CN': '直通 B1、1F 与 2F 京滨东北线北行（3 番）/ 山手线内环（4 番）站台（闸内）。',
      en: 'Barrier-free lift inside the gates serving B1, 1F, and 2F Platforms 3 & 4.',
    },
  },
  {
    id: 'platform56Lift',
    paid: true,
    x: 48,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '5・6 番站台电梯', en: 'Platforms 5 & 6 Lift' },
    jp: '5・6番線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '2F 5・6 番站台（山手・京滨东北线）', en: '2F Platforms 5 & 6 (Yamanote / Keihin-Tohoku)' },
    ],
    info: {
      'zh-CN': '直通 B1、1F 与 2F 山手线外环（5 番）/ 京滨东北线南行（6 番）站台（闸内）。',
      en: 'Barrier-free lift inside the gates serving B1, 1F, and 2F Platforms 5 & 6.',
    },
  },
  {
    id: 'platform78Lift',
    paid: true,
    x: 66,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '7・8 番站台电梯', en: 'Platforms 7 & 8 Lift' },
    jp: '7・8番線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '2F 7・8 番站台（上野东京线）', en: '2F Platforms 7 & 8 (Ueno-Tokyo Line)' },
    ],
    info: {
      'zh-CN': '直通 B1、1F 与 2F 上野东京线 7・8 番站台（闸内）。',
      en: 'Barrier-free lift inside the gates serving B1, 1F, and 2F Platforms 7 & 8.',
    },
  },
  {
    id: 'platform910Lift',
    paid: true,
    x: 84,
    z: 46,
    yaw: 0,
    levels: [-6, 0, 6],
    numbers: [-1, 1, 2],
    sides: [-1, 1, -1],
    name: { 'zh-CN': '9・10 番站台电梯', en: 'Platforms 9 & 10 Lift' },
    jp: '9・10番線 エレベーター',
    stops: [
      { 'zh-CN': 'B1 GRANSTA TOKYO', en: 'B1 GRANSTA TOKYO' },
      { 'zh-CN': '1F 站内大厅', en: '1F Paid Concourse' },
      { 'zh-CN': '2F 9・10 番站台（东海道线）', en: '2F Platforms 9 & 10 (Tokaido Line)' },
    ],
    info: {
      'zh-CN': '直通 B1、1F 与 2F 东海道线 9・10 番站台（闸内）。',
      en: 'Barrier-free lift inside the gates serving B1, 1F, and 2F Platforms 9 & 10.',
    },
  },
  {
    id: 'tohokuShinkansenLift',
    paid: true,
    x: 104,
    z: 46,
    yaw: 0,
    levels: [0, 6],
    numbers: [1, 2],
    sides: [1, -1],
    name: { 'zh-CN': '东北新干线 20–23 番电梯', en: 'Tohoku Shinkansen 20–23 Lift' },
    jp: '東北・上越・北陸新幹線 エレベーター',
    stops: [
      { 'zh-CN': '1F 新干线换乘大厅', en: '1F Shinkansen Transfer Concourse' },
      { 'zh-CN': '2F 20・21 番站台（东北新干线）', en: '2F Platforms 20 & 21 (Tohoku Shinkansen)' },
    ],
    info: {
      'zh-CN': '连接 1F 新干线换乘大厅与 2F 东北・北海道・秋田新干线站台（闸内）。',
      en: 'Barrier-free lift inside the gates linking 1F Shinkansen Concourse and 2F Tohoku Shinkansen Platforms 20 & 21.',
    },
  },
  {
    id: 'tokaidoShinkansenLift',
    paid: true,
    x: 158,
    z: 46,
    yaw: 0,
    levels: [0, 6],
    numbers: [1, 2],
    sides: [1, -1],
    name: { 'zh-CN': '东海道新干线 14–19 番电梯', en: 'Tokaido Shinkansen 14–19 Lift' },
    jp: '東海道・山陽新幹線 エレベーター',
    stops: [
      { 'zh-CN': '1F 东海道新干线大厅', en: '1F Tokaido Shinkansen Concourse' },
      { 'zh-CN': '2F 16・17 番站台（东海道新干线）', en: '2F Platforms 16 & 17 (Tokaido Shinkansen)' },
    ],
    info: {
      'zh-CN': '连接 1F 东海道新干线大厅与 2F 东海道・山阳新干线 16・17 番站台（闸内）。',
      en: 'Barrier-free lift inside the gates linking 1F Tokaido Shinkansen Concourse and 2F Platforms 16 & 17.',
    },
  },
  // --- 5 Deep Underground JR Paid Lifts (Sobu B5F & Keiyo B2-B4F, strictly inside paid zone) ---
  {
    id: 'sobuLift',
    paid: true,
    x: -1,
    z: 22,
    yaw: 0,
    levels: [-24, -18, -12, -6],
    numbers: [-5, -4, -2, -1],
    sides: [1, -1, 1, -1],
    name: { 'zh-CN': '总武地下 3・4 番直达电梯', en: 'Sobu UG Platforms 3 & 4 Lift' },
    jp: '総武地下3・4番線 直通エレベーター',
    stops: [
      { 'zh-CN': 'B5 总武地下 3・4 番站台（成田特快）', en: 'B5 Sobu UG Platforms 3 & 4 (N’EX)' },
      { 'zh-CN': 'B4 总武地下站厅', en: 'B4 Sobu Underground Concourse' },
      { 'zh-CN': 'B2 总武换乘中庭', en: 'B2 Sobu Mid-Transfer Hall' },
      { 'zh-CN': 'B1 GRANSTA・总武联络口', en: 'B1 GRANSTA & Sobu Lobby' },
    ],
    info: {
      'zh-CN': '由 B1 GRANSTA 直达 B2/B4 总武地下站厅与 B5 总武地下 3・4 番（成田特快 N’EX）站台（闸内）。',
      en: 'Express paid-zone lift descending from B1 GRANSTA through B2/B4 to B5 Sobu Platforms 3 & 4 (N’EX).',
    },
  },
  {
    id: 'sobuPlat12Lift',
    paid: true,
    x: -20,
    z: 22,
    yaw: 0,
    levels: [-24, -18],
    numbers: [-5, -4],
    sides: [1, -1],
    name: { 'zh-CN': '总武地下 1・2 番站台电梯', en: 'Sobu UG Platforms 1 & 2 Lift' },
    jp: '総武地下1・2番線 エレベーター',
    stops: [
      { 'zh-CN': 'B5 总武地下 1・2 番站台（横须贺线）', en: 'B5 Sobu UG Platforms 1 & 2 (Yokosuka)' },
      { 'zh-CN': 'B4 总武地下站厅', en: 'B4 Sobu Underground Concourse' },
    ],
    info: {
      'zh-CN': '连接 B4 总武地下站厅与 B5 横须贺线 1・2 番深层站台（闸内）。',
      en: 'Paid-zone lift connecting B4 Sobu Concourse with B5 Yokosuka Line Platforms 1 & 2.',
    },
  },
  {
    id: 'keiyoTransferLift',
    paid: true,
    x: 38,
    z: 100,
    yaw: Math.PI / 2,
    levels: [-12, -6, 0],
    numbers: [-2, -1, 1],
    sides: [1, -1, 1],
    name: { 'zh-CN': '京叶联络通路换乘电梯', en: 'Keiyo Transfer Corridor Lift' },
    jp: '京葉連絡通路 乗換エレベーター',
    stops: [
      { 'zh-CN': 'B2 京叶联络通路（自动人行道）', en: 'B2 Keiyo Moving Walkway Corridor' },
      { 'zh-CN': 'B1 京叶换乘前厅', en: 'B1 Keiyo Transfer Vestibule' },
      { 'zh-CN': '1F 南通路・京叶换乘口', en: '1F South Passage & Keiyo Portal' },
    ],
    info: {
      'zh-CN': '连接 1F 南通路、B1 换乘大厅与 B2 京叶自动人行道长廊的无障碍闸内电梯。',
      en: 'Barrier-free paid-zone lift linking 1F South Passage, B1, and the B2 Keiyo Moving Walkway corridor.',
    },
  },
  {
    id: 'keiyoPlat12Lift',
    paid: true,
    x: 21,
    z: 216,
    yaw: Math.PI / 2,
    levels: [-18, -12],
    numbers: [-4, -2],
    sides: [-1, 1],
    name: { 'zh-CN': '京叶地下 1・2 番站台电梯', en: 'Keiyo UG Platforms 1 & 2 Lift' },
    jp: '京葉地下1・2番線 エレベーター',
    stops: [
      { 'zh-CN': 'B4 京叶地下 1・2 番站台（京叶线）', en: 'B4 Keiyo UG Platforms 1 & 2' },
      { 'zh-CN': 'B2 京叶地下站厅', en: 'B2 Keiyo Underground Concourse' },
    ],
    info: {
      'zh-CN': '连接 B2 京叶地下站厅与 B4 京叶地下 1・2 番深层站台（闸内）。',
      en: 'Paid-zone lift connecting B2 Keiyo Concourse to B4 Keiyo Line Platforms 1 & 2.',
    },
  },
  {
    id: 'keiyoPlat34Lift',
    paid: true,
    x: 21,
    z: 236,
    yaw: Math.PI / 2,
    levels: [-18, -12],
    numbers: [-4, -2],
    sides: [-1, 1],
    name: { 'zh-CN': '京叶地下 3・4 番站台电梯', en: 'Keiyo UG Platforms 3 & 4 Lift' },
    jp: '京葉地下3・4番線 エレベーター',
    stops: [
      { 'zh-CN': 'B4 京叶地下 3・4 番站台（武藏野・京叶线）', en: 'B4 Keiyo UG Platforms 3 & 4 (Musashino)' },
      { 'zh-CN': 'B2 京叶地下站厅', en: 'B2 Keiyo Underground Concourse' },
    ],
    info: {
      'zh-CN': '连接 B2 京叶地下站厅与 B4 京叶・武藏野线 3・4 番深层站台（闸内）。',
      en: 'Paid-zone lift connecting B2 Keiyo Concourse to B4 Keiyo & Musashino Platforms 3 & 4.',
    },
  },
]

export const tokyoLifts: TokyoLift[] = liftSpecs.map((spec) => {
  const shaft: TokyoLift['shaft'] = {
    yaw: spec.yaw,
    width: 2.6,
    depth: 3.0,
    approach: 1.55,
    sides: [...spec.sides],
  }
  const lift: TokyoLift = {
    id: spec.id,
    paid: spec.paid,
    x: spec.x,
    z: spec.z,
    offset: 0,
    levels: [...spec.levels],
    numbers: [...spec.numbers],
    name: spec.name,
    stops: spec.stops,
    shaft,
  }
  for (const [i, y] of lift.levels.entries()) {
    const nextY = lift.levels[i + 1]
    const h = nextY !== undefined ? nextY - y : 3.65
    floor.block(y, lift.x, lift.z, shaft.width, shaft.depth, shaft.yaw, h)
  }
  // Register a map-searchable pin on the 1F concourse landing of every lift bank.
  const primaryY = lift.levels.includes(0) ? 0 : lift.levels[0]
  const p = landing(lift, primaryY)
  floor.pin(
    p.y,
    p.x,
    p.z,
    spec.id,
    'rail',
    spec.name['zh-CN'],
    spec.name.en,
    spec.jp,
    spec.info['zh-CN'],
    spec.info.en,
  )
  return lift
})

export const publicLifts = tokyoLifts.filter((l) => !l.paid)
export const paidLifts = tokyoLifts.filter((l) => l.paid)
