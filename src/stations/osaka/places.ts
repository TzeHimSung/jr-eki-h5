import type { Place } from '../../core/world.ts'

// Keep the unqualified names on the concourses, not individual stores.
// The physical signs use MARCHÉ while the map also has plain ASCII names.
const ekiNames = ['EKI MARCHÉ', 'EKI MARCHE', 'EKIMARCHÉ', 'EKIMARCHE']
const ekiOsaka = ekiNames.flatMap((name) => [name + ' Osaka', name + 'Osaka', name + ' 大阪', name + '大阪'])
function ekiAnnex(name: string, reading: string) {
  return [
    name,
    reading,
    name + ' Osaka',
    name + ' 大阪',
    reading + '大阪',
    'エキマルシェ大阪' + reading,
    'エキマルシェ大阪 ' + reading,
    'エキマルシェ大阪' + name,
    'エキマルシェ大阪 ' + name,
    ...ekiOsaka.map((mall) => mall + ' ' + name),
  ]
}

export const placeText = {
  tokiPlaza: {
    name: { 'zh-CN': '时空广场', en: 'Time and Space Plaza' },
    jp: '時空の広場',
    info: {
      'zh-CN': '抬头可见钢架大屋顶与冬季金色星帘灯饰「Twilight Fantasy 2026」，沿栏杆可望见列车进出大阪站。',
      en: 'Look up at the steel roof and the Twilight Fantasy 2026 golden star-veil canopy, or watch trains below before heading north to the bridge.',
    },
  },
  daimaru6fToki: {
    name: { 'zh-CN': '大丸梅田店 6F · 时空广场连廊', en: 'Daimaru 6F · Toki Entrance' },
    jp: '大丸梅田店 6F 連絡口',
    info: {
      'zh-CN': '位于 5F 时空广场南端散步道尽头，穿过四座 LED 沙漏柱直达大丸梅田店 6F 与 LUCUA SOUTH 联络门，西侧扶梯下往 3F 南北连络桥。',
      en: 'South promenade entrance off 5F Toki-no-Hiroba Plaza past the four LED hourglass columns, linking directly to Daimaru Umeda 6F and LUCUA SOUTH with escalators west down to the 3F North–South Bridge.',
    },
  },
  northSouthBridge: {
    name: { 'zh-CN': '南北连络桥', en: 'North–South Bridge' },
    jp: '南北連絡橋・連絡橋口',
    info: {
      'zh-CN': '北端通向 LUCUA 和中央北口，南端通向大丸梅田店。经连络桥口检票后可下行至高架站台。',
      en: 'The north end leads to LUCUA and the south to Daimaru. The Bridge Gate connects to the elevated platforms.',
    },
  },
  atriumPlaza: {
    name: { 'zh-CN': '中央北口 · 中庭广场', en: 'Central North Gate · Atrium Plaza' },
    jp: 'アトリウム広場',
    info: {
      'zh-CN': '这里是大阪站二楼北广场。向南进入车站，向北沿空中步道前往 Grand Front 南馆。',
      en: 'You’re on the north plaza on 2F of Osaka Station. Head south into the station or take the elevated walkway north to the Grand Front South Building.',
    },
  },
  carillonPlaza: {
    name: { 'zh-CN': '钟琴广场', en: 'Carillon Plaza' },
    jp: 'カリヨン広場',
    info: {
      'zh-CN': '抬头可见 LUCUA 东面 24 米圣诞灯树与钟琴钟楼。沿东侧天桥往阪急大阪梅田站，北侧通往 LINKS UMEDA。',
      en: 'Look up at the 24 m LUCUA illuminated Christmas tree and Carillon Clock. Cross east for Hankyu Osaka-Umeda Station or north for LINKS UMEDA.',
    },
  },
  lucua1100: {
    name: { 'zh-CN': 'LUCUA 1100', en: 'LUCUA 1100' },
    jp: 'ルクア イーレ',
    info: {
      'zh-CN': '大阪站北楼西馆，向西经过连接通道可到 INOGATE。',
      en: 'This is the west wing of Osaka Station’s North Gate Building. Follow the passage west to INOGATE.',
    },
  },
  lucua: {
    name: { 'zh-CN': 'LUCUA', en: 'LUCUA' },
    jp: 'ルクア大阪',
    info: {
      'zh-CN': '大阪站北楼东馆，向东可达钟琴广场。',
      en: 'This is the east wing of Osaka Station’s North Gate Building. Head east for Carillon Plaza.',
    },
  },
  grandFrontSouth: {
    name: { 'zh-CN': 'Grand Front 南馆', en: 'Grand Front South Building' },
    jp: 'グランフロント大阪 南館',
    info: {
      'zh-CN': '从大阪站中央北口过连桥，穿过南馆主通廊，继续向北进入北馆。',
      en: 'Cross the bridge from the Central North Gate of Osaka Station, then walk through the main hall to reach the North Building.',
    },
  },
  grandFrontNorth: {
    name: { 'zh-CN': 'Grand Front 北馆', en: 'Grand Front North Building' },
    jp: 'グランフロント大阪 北館',
    info: {
      'zh-CN': '知识广场挑空中庭内矗立着 12.8 米冬季圣诞树「Evergreen Forest Tree」，连接北馆商业与公共空间。',
      en: 'The Knowledge Plaza atrium hosts the 12.8 m Evergreen Forest Christmas tree and links the North Building public halls.',
    },
  },
  linksUmeda: {
    name: { 'zh-CN': 'LINKS UMEDA', en: 'LINKS UMEDA' },
    jp: 'ヨドバシ梅田',
    info: {
      'zh-CN': '友都八喜梅田大楼与 LINKS UMEDA 购物区。沿南侧连桥回到车站北楼。',
      en: 'Explore Yodobashi Umeda and the LINKS UMEDA shops. The south bridge takes you back to the North Gate Building.',
    },
  },
  hankyuStation: {
    name: { 'zh-CN': '阪急大阪梅田站', en: 'Hankyu Osaka-Umeda Station' },
    jp: '阪急 大阪梅田駅',
    info: {
      'zh-CN': '二楼中央检票口，向南下到地面层可以前往阪急百货。',
      en: 'At the central ticket gates on 2F, head south and go down to street level for Hankyu Department Store.',
    },
  },
  inogate: {
    name: { 'zh-CN': 'INOGATE 大阪', en: 'INOGATE Osaka' },
    jp: 'イノゲート大阪',
    info: {
      'zh-CN': '沿连接步道向东回到 LUCUA，向南下楼抵达西口。',
      en: 'Take the walkway east to LUCUA or head south and down to the West Gate.',
    },
  },
  southGate: {
    name: { 'zh-CN': '南门连廊', en: 'South Gate Passage' },
    jp: 'サウスゲートビル',
    info: {
      'zh-CN': '沿北侧扶梯上楼到南北连络桥，或下楼前往大丸。',
      en: 'Take the escalator at the north end up to the North–South Bridge or go down to Daimaru.',
    },
  },
  centralGate: {
    name: { 'zh-CN': 'JR 大阪站中央口', en: 'JR Osaka Station Central Gate' },
    jp: '大阪駅 中央口',
    info: {
      'zh-CN': '北侧上楼前往 Grand Front，沿南侧通道下楼前往阪神和 DIAMOR。',
      en: 'Go upstairs on the north side for Grand Front. The south passage leads downstairs to Hanshin and DIAMOR.',
    },
  },
  midosujiGate: {
    name: { 'zh-CN': '御堂筋口', en: 'Midosuji Gate' },
    jp: '御堂筋口',
    info: {
      'zh-CN': '由东侧人行横道前往阪急梅田本店。',
      en: 'Use the east crosswalk to reach Hankyu Umeda Main Store.',
    },
  },
  sakurabashiGate: {
    name: { 'zh-CN': '樱桥口', en: 'Sakurabashi Gate' },
    jp: '桜橋口',
    info: {
      'zh-CN': '车站西南侧的出入口，沿南侧站厅可返回中央口。',
      en: 'This gate is on the southwest side of the station. Follow the south concourse back to the Central Gate.',
    },
  },
  westGate: {
    name: { 'zh-CN': '西口', en: 'West Gate' },
    jp: '大阪駅 西口',
    info: {
      'zh-CN': '北侧连接 INOGATE，南侧紧邻 KITTE 大阪。',
      en: 'INOGATE is to the north. KITTE Osaka is just to the south.',
    },
  },
  kitte: {
    name: { 'zh-CN': 'KITTE 大阪', en: 'KITTE Osaka' },
    jp: 'ＫＩＴＴＥ大阪',
    info: {
      'zh-CN': '紧邻西口的挑空中庭，冬季展出 5.2 米木制机关旋转圣诞树「Merry go Christmas 2026」。',
      en: 'Step into the atrium beside the West Gate featuring the 5.2 m wooden karakuri carousel tree for Merry go Christmas 2026.',
    },
  },
  daimaru: {
    name: { 'zh-CN': '大丸梅田店', en: 'Daimaru Umeda' },
    jp: '大丸梅田店',
    info: {
      'zh-CN': '位于大阪站南楼，旁边是前往阪神百货的地下通道。',
      en: 'Daimaru is in the South Gate Building, next to the underground passage to Hanshin Department Store.',
    },
  },
  hankyuStore: {
    name: { 'zh-CN': '阪急百货梅田本店', en: 'Hankyu Umeda Main Store' },
    jp: '阪急うめだ本店',
    info: {
      'zh-CN': '1F 南北通廊挂满金色丝带灯饰「Lumière Ribbon」与 7 座巨型雪球圣诞橱窗，北侧连接阪急车站。',
      en: 'The 1F concourse glows with Lumiere Ribbon lights and seven Snow Globe Christmas windows, linking north to Hankyu Station.',
    },
  },
  umekitaPlaza: {
    name: { 'zh-CN': '梅北广场', en: 'Umekita Plaza' },
    jp: 'うめきた広場',
    info: {
      'zh-CN': 'Grand Front 南馆前的露天广场，冬季设有真冰滑冰场「つるんつるん」与绿熊喷泉「TED HYBER」。',
      en: 'The open plaza before Grand Front South hosts the winter Umeda Ice Rink Tsurun-Tsurun and the TED HYBER fountain.',
    },
  },
  grandGreen: {
    name: { 'zh-CN': 'Grand Green Osaka', en: 'Grand Green Osaka' },
    jp: 'うめきた公園',
    info: {
      'zh-CN': '梅北公园的草坪、散步道与大屋顶，向东可回梅北广场。',
      en: 'Explore the lawns, paths and canopy of Umekita Park. Head east to return to Umekita Plaza.',
    },
  },
  hanshinStation: {
    name: { 'zh-CN': '阪神大阪梅田站', en: 'Hanshin Osaka-Umeda Station' },
    jp: '阪神 大阪梅田駅 百貨店口',
    info: {
      'zh-CN': '检票口对面是阪神百货。沿通道继续往南到 DIAMOR。',
      en: 'Hanshin Department Store is opposite the ticket gates. Follow the passage south to DIAMOR.',
    },
  },
  hanshinStore: {
    name: { 'zh-CN': '阪神梅田本店', en: 'Hanshin Umeda Main Store' },
    jp: '阪神梅田本店',
    info: {
      'zh-CN': '地下一层的食品街，向东的地下通路通往御堂筋方向。',
      en: 'Explore the food hall on B1. The underground passage to the east leads toward Midosuji.',
    },
  },
  diamor: {
    name: { 'zh-CN': 'DIAMOR 大阪', en: 'DIAMOR Osaka' },
    jp: 'ディアモール大阪 円形広場',
    info: {
      'zh-CN': '圆形广场冬季展出「DIAMOR Snow Fantasy 2026」圣诞树与飘雪灯饰，北侧通往阪神与 JR 大阪站。',
      en: 'Circular Plaza hosts the DIAMOR Snow Fantasy 2026 tree and snowfall lights. Follow the north passage to Hanshin and JR Osaka Station.',
    },
  },
  bridgeGate: {
    name: { 'zh-CN': '连络桥口', en: 'Bridge Gate' },
    jp: '連絡橋口',
    info: {
      'zh-CN': '位于 3F 南北连络桥中央的 JR 检票口，闸内经 6 座无障碍电梯与 11 组双联扶梯通往 1 至 11 番站台。去 1、2 番也可以走步梯。',
      en: 'Central JR ticket gate on the 3F North–South Bridge, with six barrier-free lifts and eleven pairs of escalators to platforms 1–11. Stairs also serve platforms 1 and 2.',
    },
  },
  umekitaGate: {
    name: { 'zh-CN': '梅北地下口', en: 'Umekita Gate' },
    jp: 'うめきた地下口',
    info: {
      'zh-CN': 'JR 大阪站梅北地下区 B1 检票口，闸内连接 21 至 24 番地下站台，以及通往西口的无障碍联络通道。',
      en: 'Underground JR gate on B1 serving platforms 21–24 and the paid barrier-free transfer passage toward West Gate.',
    },
  },
  southTicketGate: {
    name: { 'zh-CN': 'JR 大阪站南口', en: 'JR South Gate' },
    jp: '大阪駅 南口',
    info: {
      'zh-CN': '面向南口广场与大丸百货的 1F JR 检票口，出闸即达御堂筋方向地面人行道与地下街入口。',
      en: '1F JR ticket gate opening onto South Gate Plaza beside Daimaru, Midosuji crosswalks and underground entrances.',
    },
  },
  ekiMarcheGate: {
    aliases: [
      'エキマルシェ 大阪口',
      ...ekiNames.flatMap((name) => [name + ' Gate', name + ' 大阪口', name + '大阪口']),
      ...ekiOsaka.map((name) => name + ' Gate'),
    ],
    name: { 'zh-CN': 'Eki Marche 大阪口', en: 'Eki Marche Gate' },
    jp: 'エキマルシェ大阪口',
    info: {
      'zh-CN': 'JR 大阪站 1F 西南侧全通道 IC 卡专用检票口，设有原木玻璃迎宾门廊与出站提示牌，出闸即达 Eki Marche 大阪广场区。',
      en: 'IC-card-only 1F JR ticket gate on the southwest concourse with an illuminated timber portal opening directly onto Eki Maru Hiroba and Eki Marche Osaka.',
    },
  },
  ekiMarche: {
    aliases: ['エキマルシェ', 'エキマルシェ 大阪', ...ekiNames, ...ekiOsaka],
    name: { 'zh-CN': 'Eki Marche 大阪', en: 'Eki Marche Osaka' },
    jp: 'エキマルシェ大阪',
    info: {
      'zh-CN': '位于 JR 大阪站 1F 中央口与樱桥口之间的可穿行室内商业街，以 Eki Maru 广场为核心串联厨房餐饮街、双通道 BIO-RAL 自然超市、7-Eleven Heart-in 以及西南角 Eki Donki 与星巴克。',
      en: 'Walk-through 1F indoor shopping and dining street between Central and Sakurabashi Gates centered on Eki Maru Hiroba, with Kitchen Marche, dual-aisle BIO-RAL supermarket, 7-Eleven Heart-in, and southwest Eki Donki and Starbucks.',
    },
  },
  umest: {
    aliases: ekiAnnex('UMEST', 'ウメスト'),
    name: { 'zh-CN': 'Eki Marche 大阪 UMEST', en: 'Eki Marche Osaka UMEST' },
    jp: 'エキマルシェ大阪 UMEST',
    info: {
      'zh-CN': '位于 JR 大阪站 1F 西口北翼与高架下红砖拱廊的美食购物带，云集 Krispy Kreme、beard papa、赤福、7-Eleven Heart-in、串炸松叶、HUB、くくる章鱼烧与烧肉さつま。',
      en: 'West Gate 1F sweets wing and terracotta under-viaduct dining arcade featuring Krispy Kreme, beard papa, Akafuku, 7-Eleven Heart-in, Kushikatsu Matsuba, HUB, Dotonbori Kukuru, and Yakiniku Satsuma.',
    },
  },
  daimaruB1: {
    name: { 'zh-CN': '大丸梅田店 B1 美食街', en: 'Daimaru Umeda B1 Gochiso Paradise' },
    jp: '大丸梅田店 B1 ごちそうパラダイス',
    info: {
      'zh-CN': '连接 JR 大阪站地下通道与阪神百货的 B1 食品楼层，云集 551 蓬莱、RF1、喜八洲总本铺与堂岛卷等人气品牌。',
      en: 'B1 food hall linking JR Osaka Station underground concourses and Hanshin Department Store, featuring 551 Horai, RF1, Kiyasuhonpo and Dojima Roll.',
    },
  },
  crost: {
    aliases: [...ekiAnnex('CROST', 'クロスト'), '大阪駅クロスト'],
    name: { 'zh-CN': 'CROST 大阪站地下街', en: 'CROST Osaka Station B1' },
    jp: 'クロスト 大阪駅地下街',
    info: {
      'zh-CN': '位于 1F 樱桥口、中央南口与南口正下方的 B1 商业地下街，设 3 组 1F–B1 直通扶梯及 15 家店铺（麦当劳、松本清、Anker Store、SUIT SELECT、八百富相机等），向南直连大丸梅田 B1 与樱桥地下通路。',
      en: 'B1 shopping arcade beneath Sakurabashi, Central South, and South Gates linked by three direct 1F-B1 escalators and 15 shops (McDonalds, Matsumotokiyoshi, Anker Store, SUIT SELECT, Yaotomi Camera), connecting south to Daimaru B1 and Sakurabashi Underground Avenue.',
    },
  },
  whity: {
    name: { 'zh-CN': 'Whity 梅田', en: 'Whity Umeda' },
    jp: 'ホワイティうめだ',
    info: {
      'zh-CN': '横贯梅田东侧地下的大型商业地下街，西接大阪站与阪急三番街，东达泉之广场。',
      en: 'Major east Umeda underground shopping concourse linking Osaka Station and Hankyu Sanbangai eastward to Izumi-no-Hiroba.',
    },
  },
  garden: {
    name: { 'zh-CN': '花园大道', en: 'Garden Avenue' },
    jp: 'ガーデンアベニュー',
    info: {
      'zh-CN': '西梅田 B1 拱顶地下步道，北连 KITTE 大阪与西口，西接 HERBIS PLAZA 及 ENT 地下层。',
      en: 'Vaulted B1 pedestrian avenue in West Umeda connecting KITTE Osaka and West Gate westward to HERBIS PLAZA and ENT.',
    },
  },
  hepFive: {
    name: { 'zh-CN': 'HEP FIVE 摩天轮', en: 'HEP FIVE' },
    jp: 'ＨＥＰ ＦＩＶＥ',
    info: {
      'zh-CN': '梅田东侧标志性红色屋顶摩天轮商业大厦，冬季门前广场矗立 6.8 米北海道十胜真杉圣诞树。',
      en: 'East Umeda landmark topped by a red rooftop Ferris wheel, with a 6.8 m live Tokachi fir Christmas tree on its forecourt.',
    },
  },
  hepNavio: {
    name: { 'zh-CN': 'HEP NAVIO', en: 'HEP NAVIO' },
    jp: 'ヘップナビオ',
    info: {
      'zh-CN': '紧邻 HEP FIVE 与阪急百货的梅田商业影院大楼，地面拱廊串联阪急东通与御堂筋北端。',
      en: 'Shopping and cinema complex beside HEP FIVE and Hankyu Department Store, linking Hankyu East streets to north Midosuji.',
    },
  },
  skyBuilding: {
    name: { 'zh-CN': '梅田蓝天大厦', en: 'Umeda Sky Building' },
    jp: '梅田スカイビル',
    info: {
      'zh-CN': '新梅田城双塔连体高空地标，底层 Wonder Square 冬季举办 25 米星光圣诞树与圣诞集市。',
      en: 'Twin-tower landmark of Shin-Umeda City whose ground-level Wonder Square hosts the 25 m Starlight Christmas tree and market.',
    },
  },
  skyGarden: {
    name: { 'zh-CN': '中自然之森', en: 'Naka-Shizen no Mori' },
    jp: '中自然の森',
    info: {
      'zh-CN': '梅田蓝天大厦东侧的城市溪流林园，以石径、叠水与冬日林木衔接新梅田城与梅北公园。',
      en: 'Urban woodland stream garden on the east flank of Umeda Sky Building linking Shin-Umeda City toward Umekita Park.',
    },
  },
  skyChristmas: {
    name: { 'zh-CN': '星光圣诞树与圣诞集市', en: 'Starlight Tree & Christmas Marche' },
    jp: '梅田スカイビル クリスマス 2026',
    info: {
      'zh-CN':
        'UMEDA SKY BUILDING Christmas 2026「THE STARLIGHT TOWN」25 米 LED 巨型圣诞树与德式木屋圣诞集市 Wonder Christmas Marche，2026 年 11 月 13 日至 12 月 25 日亮灯。',
      en: 'UMEDA SKY BUILDING Christmas 2026 "THE STARLIGHT TOWN" — 25 m LED mapping symbol tree and European timber Hutte Wonder Christmas Marche (Nov 13 – Dec 25, 2026).',
    },
  },
  umekitaForest: {
    name: { 'zh-CN': '梅北森林', en: 'Umekita Forest' },
    jp: 'うめきたの森',
    info: {
      'zh-CN': 'Grand Green Osaka 梅北北公园的林荫步道与冬日灯饰区，西望梅田蓝天大厦。',
      en: 'Wooded paths and winter-lit trees in Umekita North Park of Grand Green Osaka, looking west toward Umeda Sky Building.',
    },
  },
  hirameki: {
    name: { 'zh-CN': '灵感之道', en: 'Hirameki Walk' },
    jp: 'ひらめきの道',
    info: {
      'zh-CN': '跨越道路连接梅北公园南园与北园的 2F 高架步行桥，可俯瞰公园灯海与蓝天大厦轮廓。',
      en: '2F elevated pedestrian bridge spanning between South and North Umekita Park, overlooking the winter illuminations and Sky Building.',
    },
  },
  umekitaGreenPlace: {
    name: { 'zh-CN': '梅北 Green Place', en: 'Umekita Green Place' },
    jp: 'うめきたグリーンプレイス',
    info: {
      'zh-CN': '坐落于梅北地下站上方的多层阶梯商业连廊，以空中步道衔接大阪站北侧与梅北南公园。',
      en: 'Terraced dining and retail complex above Umekita Station linking north Osaka Station to South Umekita Park via 2F walkways.',
    },
  },
  northPark: {
    name: { 'zh-CN': '梅北北公园', en: 'Umekita North Park' },
    jp: 'うめきた公園 北公園',
    info: {
      'zh-CN': 'Grand Green Osaka 北侧开阔草坪与亲水林园，向南过灵感之道可达南园与大阪站。',
      en: 'Open lawns and wooded promenade of North Umekita Park in Grand Green Osaka, linked south to South Park via Hirameki Walk.',
    },
  },
} satisfies Record<string, Pick<Place, 'name' | 'jp' | 'info' | 'aliases'>>
