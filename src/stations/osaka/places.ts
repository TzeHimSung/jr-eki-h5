import type { Place } from '../../core/world.ts'

export const placeText = {
  tokiPlaza: {
    name: { 'zh-CN': '时空广场', en: 'Time and Space Plaza' },
    jp: '時空の広場',
    info: {
      'zh-CN': '抬头是钢架大屋顶。沿栏杆可以望见列车进出大阪站，向北下楼可到南北连络桥。',
      en: 'Look up at the steel roof or watch trains come and go from the railing. Take the stairs down at the north end to the North–South Bridge.',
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
      'zh-CN': '沿东侧天桥可到阪急大阪梅田站，北侧步道通往友都八喜。',
      en: 'Cross the footbridge to the east for Hankyu Osaka-Umeda Station, or take the north walkway to Yodobashi.',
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
      'zh-CN': '连桥以北的挑空中庭，连接知识之都的公共空间。',
      en: 'The open atrium north of the bridge leads to the public spaces of Knowledge Capital.',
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
      'zh-CN': '走进西口旁的中庭，沿北侧通道回到大阪站。',
      en: 'Step into the atrium next to the West Gate. The north passage leads back to Osaka Station.',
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
      'zh-CN': '南北大厅沿街陈列橱窗，北侧连接阪急车站。',
      en: 'Shop windows line the street along the north–south hall. The north end connects to Hankyu Osaka-Umeda Station.',
    },
  },
  umekitaPlaza: {
    name: { 'zh-CN': '梅北广场', en: 'Umekita Plaza' },
    jp: 'うめきた広場',
    info: {
      'zh-CN': 'Grand Front 南馆前的露天广场，西侧是梅北公园。',
      en: 'This open-air plaza sits in front of the Grand Front South Building. Umekita Park is to the west.',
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
      'zh-CN': '圆形广场中央的花灯和木椅是交会点。北侧通道通往阪神和 JR 大阪站。',
      en: 'Meet by the lamp and wooden bench at the centre of Circular Plaza. Take the passage north to Hanshin and JR Osaka Station.',
    },
  },
} satisfies Record<string, Pick<Place, 'name' | 'jp' | 'info'>>
