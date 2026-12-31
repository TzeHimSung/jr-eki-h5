import type { Place } from '../../core/world.ts'
import { imperialWestPlaces } from './districts/marunouchi/imperialWestLayout.ts'
import { kittePlaces } from './districts/marunouchi/kitteLayout.ts'
import { maruShinMaruPlaces } from './districts/marunouchi/maruShinMaruLayout.ts'
import { marunouchiPlaces } from './districts/marunouchi/marunouchiLayout.ts'
import { nakadoriOazoForumPlaces } from './districts/marunouchi/nakadoriOazoForumLayout.ts'
import { marunouchiSpinePlaces } from './districts/marunouchi/marunouchiSpineLayout.ts'
import { stationHeritagePlaces } from './districts/marunouchi/stationHeritageLayout.ts'
import { tokiaPlaces } from './districts/marunouchi/tokiaLayout.ts'
import { tokiwabashiTerracePlaces } from './districts/north/tokiwabashiTerraceLayout.ts'
import { torchNorthPlaces } from './districts/north/torchNihombashiLayout.ts'
import { metroInterchangePlaces } from './districts/underground/metroInterchangeLayout.ts'
import { deepPlaces } from './districts/underground/deepLinesLayout.ts'
import { firstAvePlaces } from './districts/underground/firstAvenueYaechikaLayout.ts'
import { daimaruPlaces } from './districts/yaesu/daimaruLayout.ts'
import { granTokyoSouthPlaces } from './districts/yaesu/granTokyoSouthLayout.ts'
import { yaesuDeckPlaces } from './districts/yaesu/yaesuDeckLayout.ts'
import { yaesuEastPlaces } from './districts/yaesu/yaesuEastLayout.ts'
import { tokyoLiftPlan } from './lifts/index.ts'
import { trackAt, trackProfiles } from './rail/railProfiles.ts'
import { platformAmenitiesPlaces } from './station/platformAmenitiesLayout.ts'

function place(
  id: string,
  y: number,
  x: number,
  z: number,
  kind: Place['kind'],
  zh: string,
  en: string,
  jp: string,
  infoZh: string,
  infoEn: string,
): Place {
  return {
    id,
    x,
    y,
    z,
    kind,
    jp,
    name: { 'zh-CN': zh, en },
    info: { 'zh-CN': infoZh, en: infoEn },
  }
}

// --- 1F Public Landmarks & Ticket Gates ---
export const marunouchiPlaza = place(
  'marunouchiPlaza',
  0,
  -44,
  0,
  'view',
  '丸之内站前广场',
  'Marunouchi Station Plaza',
  '丸の内駅前広場',
  '东京站正面花岗岩步廊，可一览 335 米复原红砖站舍、皇室御车寄玄关与南北八角穹顶。',
  'Granite forecourt promenade framing the 335 m restored Marunouchi red-brick station building, Imperial Portico, and octagonal domes.',
)

export const royalPortico = place(
  'royalPortico',
  0,
  -33,
  0,
  'view',
  '中央皇室玄关（御车寄）',
  'Imperial Entrance Portico',
  '皇室専用貴賓出入口',
  '丸之内站舍正中对称的皇室专用贵宾入口，花岗岩柱廊与车马坡道按大正三年原貌复原。',
  'Restored ceremonial Imperial portico with granite colonnade at the central axis of the Marunouchi Building.',
)

export const marunouchiNorthDome = place(
  'marunouchiNorthDome',
  0,
  -14,
  -108,
  'view',
  '丸之内北穹顶',
  'Marunouchi North Dome',
  '丸の内北ドーム',
  '挑高 22 米的八角形复原穹顶大厅，抬头可赏十二干支、展翅雄鹰与丰臣秀吉头盔浮雕。',
  '22 m high restored octagonal dome atrium adorned with zodiac, eagle, and helmet plaster reliefs.',
)

export const marunouchiSouthDome = place(
  'marunouchiSouthDome',
  0,
  -14,
  108,
  'view',
  '丸之内南穹顶',
  'Marunouchi South Dome',
  '丸の内南ドーム',
  '南侧八角形挑高穹顶大厅，毗邻东京站大饭店入口，可由此进丸之内南口或换乘至 B1 动轮广场。',
  'Southern octagonal dome atrium adjacent to The Tokyo Station Hotel, Marunouchi South Gate, and B1 Wheel Plaza.',
)

export const tokyoStationGallery = place(
  'tokyoStationGallery',
  0,
  -14,
  -120,
  'view',
  '东京站画廊入口',
  'Tokyo Station Gallery',
  '東京ステーションギャラリー',
  '位于丸之内北穹顶内的历史红砖美术馆入口，保留百年前原砌砖墙肌理。',
  'Entrance to the historic red-brick Tokyo Station Gallery tucked inside the Marunouchi North Dome.',
)

export const northFreePassage = place(
  'northFreePassage',
  0,
  92,
  -116,
  'rail',
  '北自由通路',
  'North Free Passage',
  '北自由通路',
  '免票东西贯通步廊，由丸之内北穹顶直达八重洲北口与 GrandRoof，无须穿过任何 JR 检票口。',
  'Fare-free east-west public passage linking Marunouchi North Dome and Yaesu without passing through any JR ticket gate.',
)

export const marunouchiNorthGate = place(
  'marunouchiNorthGate',
  0,
  -6,
  -83,
  'rail',
  '丸之内北口',
  'Marunouchi North Gate',
  '丸の内北口',
  '衔接丸之内北穹顶、北自由通路与 1F 站内北通路的 JR 检票口。',
  'JR ticket gate connecting Marunouchi North Dome and North Free Passage to the 1F North Passage.',
)

export const marunouchiCentralGate = place(
  'marunouchiCentralGate',
  0,
  -6,
  0,
  'rail',
  '丸之内中央口',
  'Marunouchi Central Gate',
  '丸の内中央口',
  '东京站丸之内侧主检票口，直通 1F 中央通路及全线高架站台。',
  'Main Marunouchi-side JR ticket gate opening onto the 1F Central Passage.',
)

export const marunouchiSouthGate = place(
  'marunouchiSouthGate',
  0,
  -6,
  83,
  'rail',
  '丸之内南口',
  'Marunouchi South Gate',
  '丸の内南口',
  '毗邻丸之内南穹顶的 JR 检票口，直达 1F 站内南通路。',
  'JR ticket gate next to Marunouchi South Dome leading to the 1F South Passage.',
)

export const yaesuNorthGate = place(
  'yaesuNorthGate',
  0,
  190,
  -83,
  'rail',
  '八重洲北口',
  'Yaesu North Gate',
  '八重洲北口',
  '东侧八重洲北侧检票口，北接北自由通路，外连 GrandRoof 与大丸东京方向。',
  'East-side Yaesu North JR gate beside North Free Passage and GrandRoof.',
)

export const yaesuCentralGate = place(
  'yaesuCentralGate',
  0,
  190,
  0,
  'rail',
  '八重洲中央口',
  'Yaesu Central Gate',
  '八重洲中央口',
  '八重洲侧核心检票口，连接站内中央通路、东海道新干线大厅与八重洲 GrandRoof 广场。',
  'Primary Yaesu-side JR ticket gate connecting the Central Passage, Tokaido Shinkansen concourse, and GrandRoof.',
)

export const yaesuSouthGate = place(
  'yaesuSouthGate',
  0,
  190,
  83,
  'rail',
  '八重洲南口',
  'Yaesu South Gate',
  '八重洲南口',
  '八重洲南侧检票口，临近高速巴士乘车处与 GranTokyo 南塔方向。',
  'Southern Yaesu JR ticket gate near the highway bus bays and GranTokyo South Tower.',
)

export const grandRoof = place(
  'grandRoof',
  0,
  204,
  0,
  'view',
  '八重洲 GrandRoof 广场',
  'Yaesu GrandRoof Plaza',
  'グランルーフ',
  '八重洲口标志性 234 米白色光之帆膜结构雨棚与站前公共步廊。',
  'Yaesu station-front promenade beneath the iconic 234 m white membrane GrandRoof canopy.',
)

// --- 1F Paid Concourse & Shinkansen Transfer Portals ---
export const centralPassage = place(
  'centralPassage',
  0,
  48,
  0,
  'rail',
  '1F 中央通路',
  '1F Central Passage',
  '中央通路',
  '横贯丸之内中央口与八重洲中央口的 1F 站内主动脉，直通全部 1–10 番在来线及新干线。',
  'Main east-west 1F paid concourse linking Marunouchi Central Gate, Yaesu Central Gate, and all elevated platforms.',
)

export const northPassage = place(
  'northPassage',
  0,
  48,
  -83,
  'rail',
  '1F 北通路',
  '1F North Passage',
  '北通路',
  '串联丸之内北口、各高架站台北侧扶梯与新干线北换乘口的站内主廊。',
  'Northern 1F paid passage connecting Marunouchi North Gate, platform north escalators, and Shinkansen North Transfer.',
)

export const southPassage = place(
  'southPassage',
  0,
  48,
  83,
  'rail',
  '1F 南通路',
  '1F South Passage',
  '南通路',
  '串联丸之内南口、各高架站台南侧楼梯与新干线南换乘口的站内主廊。',
  'Southern 1F paid passage connecting Marunouchi South Gate, platform south stairs, and Shinkansen South Transfer.',
)

export const gransta1f = place(
  'gransta1f',
  0,
  48,
  -36,
  'mall',
  'GRANSTA TOKYO 1F（駅弁屋 祭）',
  'GRANSTA TOKYO 1F (Ekibenya Matsuri)',
  'グランスタ東京 1F・駅弁屋 祭',
  '东京站 1F 闸内人气商业区，汇聚全日本铁路便当名店「駅弁屋 祭」与东京伴手礼名铺。',
  '1F paid-zone commercial hub featuring Ekibenya Matsuri railway bento market and Tokyo souvenir boutiques.',
)

export const shinkansenNorthTransfer = place(
  'shinkansenNorthTransfer',
  0,
  98,
  -83,
  'rail',
  '新干线北换乘口',
  'Shinkansen North Transfer',
  '新幹線北乗換口',
  '通往东北・北海道・秋田・上越・北陆新干线（20–23 番）及东海道新干线（14–19 番）的北侧换乘大厅。',
  'Northern Shinkansen transfer portal leading to Tohoku/Hokuriku (20–23) and Tokaido (14–19) Shinkansen platforms.',
)

export const shinkansenCentralTransfer = place(
  'shinkansenCentralTransfer',
  0,
  98,
  0,
  'rail',
  '新干线中央换乘口',
  'Shinkansen Central Transfer',
  '新幹線中央乗換口',
  '连接在来线中央通路与东日本/东海道新干线站区的中央换乘大门厅。',
  'Central Shinkansen transfer hall linking the conventional concourse with JR East and JR Central Shinkansen tracks.',
)

export const shinkansenSouthTransfer = place(
  'shinkansenSouthTransfer',
  0,
  98,
  83,
  'rail',
  '新干线南换乘口',
  'Shinkansen South Transfer',
  '新幹線南乗換口',
  '位于 1F 南通路东侧的新干线换乘前厅，快速衔接 14–23 番各新干线站台。',
  'Southern Shinkansen transfer concourse off the 1F South Passage serving platforms 14–23.',
)

// --- B1 Public Landmarks & Ticket Gates ---
export const marunouchiUgPassage = place(
  'marunouchiUgPassage',
  -6,
  -26,
  0,
  'rail',
  '丸之内地下自由通路',
  'Marunouchi Underground Passage',
  '丸の内地下自由通路',
  '纵贯丸之内地下北/中央/南口外厅的 B1 公共免票廊道，衔接动轮广场与丸之内地铁方向。',
  'Fare-free B1 north-south public corridor linking Marunouchi Underground Gates and Wheel Plaza.',
)

export const wheelPlaza = place(
  'wheelPlaza',
  -6,
  -26,
  74,
  'view',
  '动轮广场',
  'Wheel Plaza',
  '動輪の広場',
  '丸之内地下南口外的经典会面广场，陈列着国铁 C62-15 号蒸汽机车大动轮纪念碑。',
  'Historic B1 public meeting plaza outside Marunouchi UG South Gate displaying a JNR Class C62 steam locomotive driving wheel.',
)

export const marunouchiUgNorthGate = place(
  'marunouchiUgNorthGate',
  -6,
  -14,
  -74,
  'rail',
  '丸之内地下北口',
  'Marunouchi UG North Gate',
  '丸の内地下北口',
  'B1 丸之内地下自由通路北侧的 JR 检票口，直入 GRANSTA TOKYO B1F 北区。',
  'Northern B1 Marunouchi underground JR ticket gate entering GRANSTA TOKYO B1F.',
)

export const marunouchiUgCentralGate = place(
  'marunouchiUgCentralGate',
  -6,
  -14,
  0,
  'rail',
  '丸之内地下中央口',
  'Marunouchi UG Central Gate',
  '丸の内地下中央口',
  'B1 丸之内地下中轴检票口，正对总武地下大阶段前厅与 GRANSTA 主廊。',
  'Central B1 Marunouchi underground JR gate facing the Sobu transfer lobby and GRANSTA main gallery.',
)

export const marunouchiUgSouthGate = place(
  'marunouchiUgSouthGate',
  -6,
  -14,
  74,
  'rail',
  '丸之内地下南口',
  'Marunouchi UG South Gate',
  '丸の内地下南口',
  '正对动轮广场的 B1 JR 检票口，可便捷通达 GRANSTA B1F 与电梯群。',
  'Southern B1 Marunouchi underground JR gate right across from Wheel Plaza.',
)

export const yaesuUgCentralGate = place(
  'yaesuUgCentralGate',
  -6,
  142,
  0,
  'rail',
  '八重洲地下中央口',
  'Yaesu UG Central Gate',
  '八重洲地下中央口',
  '东侧 B1 JR 检票口，内接银之铃广场，外通八重洲地下公共前厅（可乘扶梯/电梯至 1F 八重洲口）。',
  'East-side B1 JR ticket gate connecting Silver Bell Plaza inside to the public Yaesu UG forecourt outside.',
)

// --- B1 Paid Landmarks ---
export const granstaB1 = place(
  'granstaB1',
  -6,
  28,
  0,
  'mall',
  'GRANSTA TOKYO B1F 主廊',
  'GRANSTA TOKYO B1F Gallery',
  'グランスタ東京 B1F',
  '贯穿东京站 B1F 闸内东西主廊的旗舰站内商业区，集合甜点、熟食与人气杂货。',
  'Flagship B1F paid-zone shopping gallery spanning sweets, deli, and artisan Tokyo souvenirs.',
)

export const squareZero = place(
  'squareZero',
  -6,
  42,
  -20,
  'mall',
  'Square Zero 广场',
  'Square Zero',
  'スクエア ゼロ',
  'GRANSTA TOKYO B1F 中心活动与会面广场，宽敞明亮、四通八达。',
  'Central event and gathering court inside GRANSTA TOKYO B1F.',
)

export const silverBell = place(
  'silverBell',
  -6,
  104,
  22,
  'view',
  '银之铃广场',
  'Silver Bell Plaza',
  '銀の鈴広場',
  '东京站最负盛名的 B1 闸内会面地标，以高悬的巨型银铃雕塑闻名，紧邻八重洲地下中央口。',
  'Tokyo Station’s iconic B1 paid-zone meeting landmark featuring the giant suspended Silver Bell sculpture.',
)

export const sobuGateLobby = place(
  'sobuGateLobby',
  -6,
  8,
  0,
  'rail',
  '总武地下线联络大厅',
  'Sobu Underground Transfer Hall',
  '総武地下連絡口',
  '丸之内地下中央口内侧大厅与 338 寸丸之内 LED 大屏区，由此乘大扶梯或直达电梯下行至 B4/B5 总武地下站台。',
  'B1 transfer lobby beneath the 338-inch LED Vision leading down via grand escalators and express lift to B4/B5 Sobu platforms.',
)

// --- All 20 Elevated Platform Track Places (2F & 3F) ---
export const trackPlaces: Place[] = trackProfiles.map((t) => {
  const pos = trackAt(t, 0, t.side * 3.7)
  return place(
    `track${t.number}`,
    t.y,
    pos.x,
    pos.z,
    'rail',
    `${t.number} 番站台（${t.lineZh}）`,
    `Platform ${t.number} (${t.lineEn})`,
    `${t.number}番線 ${t.line}`,
    `${t.lineZh} · ${t.service}　往 ${t.destinationZh} 方向`,
    `${t.lineEn} · ${t.english} bound (Platform ${t.number}).`,
  )
})

// Backwards-compatible alias for skeleton import
export const marunouchiCentral = marunouchiCentralGate

export const places: Place[] = [
  marunouchiPlaza,
  royalPortico,
  marunouchiNorthDome,
  marunouchiSouthDome,
  tokyoStationGallery,
  northFreePassage,
  marunouchiNorthGate,
  marunouchiCentralGate,
  marunouchiSouthGate,
  yaesuNorthGate,
  yaesuCentralGate,
  yaesuSouthGate,
  grandRoof,
  centralPassage,
  northPassage,
  southPassage,
  gransta1f,
  shinkansenNorthTransfer,
  shinkansenCentralTransfer,
  shinkansenSouthTransfer,
  marunouchiUgPassage,
  wheelPlaza,
  marunouchiUgNorthGate,
  marunouchiUgCentralGate,
  marunouchiUgSouthGate,
  yaesuUgCentralGate,
  granstaB1,
  squareZero,
  silverBell,
  sobuGateLobby,
  ...trackPlaces,
  ...yaesuDeckPlaces,
  ...daimaruPlaces,
  ...granTokyoSouthPlaces,
  ...yaesuEastPlaces,
  ...firstAvePlaces,
  ...marunouchiPlaces,
  ...kittePlaces,
  ...maruShinMaruPlaces,
  ...nakadoriOazoForumPlaces,
  ...tokiaPlaces,
  ...stationHeritagePlaces,
  ...marunouchiSpinePlaces,
  ...imperialWestPlaces,
  ...torchNorthPlaces,
  ...tokiwabashiTerracePlaces,
  ...metroInterchangePlaces,
  ...deepPlaces,
  ...platformAmenitiesPlaces,
  ...tokyoLiftPlan.pins,
]
