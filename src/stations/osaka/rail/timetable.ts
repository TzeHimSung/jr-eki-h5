// Real-world weekday (平日ダイヤ) timetable for JR Osaka Station (Tracks 1–11, 21–24)
// and Hankyu Osaka-Umeda Station (Tracks 1–9) for baseline date 2026-12-15 (Tuesday),
// under JR West's March 2026 timetable revision and Hankyu's February 2025 revision.
// Simulation clock t = 0 corresponds to 18:18:00 JST.

export const SIM_START_MIN = 18 * 60 + 18
export const DAY_SEC = 24 * 60 * 60
// Departure second within the scheduled minute (HH:MM:25) so 18:18 departures
// are dwelling with doors open right at t = 0 (18:18:00) while displaying 18:18.
export const DEPARTURE_SECOND = 25

export type StockId =
  | '323'
  | '225-loop'
  | '221'
  | '321'
  | '225-main'
  | '223-6000'
  | '287-red'
  | '287-ocean'
  | '289-blue'
  | '683'
  | '281'
  | 'hot7000'
  | 'kiha189'
  | 'hc85'
  | '285'

export type ServiceKind = 'local' | 'rapid' | 'specialRapid' | 'express'

export type ScheduledTrip = {
  readonly id: string
  readonly track: number
  readonly depMin: number
  readonly relSec: number
  readonly kind: ServiceKind
  readonly service: string
  readonly serviceEn: string
  readonly trainName: string
  readonly trainNameEn: string
  readonly destination: string
  readonly english: string
  readonly via: string
  readonly viaEn: string
  readonly stock: StockId
  readonly cars: number
  readonly color: number
  readonly boardingMark: '' | '○' | '△' | '↑'
  readonly boardingFirst: number
}

export type ConsistVariant = {
  readonly key: string
  readonly stock: StockId
  readonly cars: number
}

export type HankyuTrip = {
  readonly depMin: number
  readonly relSec: number
  readonly type: string
  readonly destination: string
  readonly track: number
}

type ServiceDef = {
  readonly kind: ServiceKind
  readonly service: string
  readonly serviceEn: string
  readonly name?: string
  readonly nameEn?: string
  readonly color: number
}

const SERVICES: Record<string, ServiceDef> = {
  LO: { kind: 'local', service: '普通', serviceEn: 'Local', color: 0x0072bc },
  RA: { kind: 'rapid', service: '快速', serviceEn: 'Rapid', color: 0xd96b1f },
  SP: { kind: 'specialRapid', service: '新快速', serviceEn: 'Special Rapid', color: 0x0072bc },
  TR: { kind: 'rapid', service: '丹波路快速', serviceEn: 'Tambaji Rapid', color: 0xd96b1f },
  RR: { kind: 'rapid', service: '区間快速', serviceEn: 'Regional Rapid', color: 0x00a569 },
  YR: { kind: 'rapid', service: '大和路快速', serviceEn: 'Yamatoji Rapid', color: 0x00a569 },
  KA: { kind: 'rapid', service: '関空快速', serviceEn: 'Kanku Rapid', color: 0x0072bc },
  KK: { kind: 'rapid', service: '関空・紀州路快速', serviceEn: 'Kanku / Kishuji Rapid', color: 0x0072bc },
  DR: { kind: 'rapid', service: '直通快速', serviceEn: 'Direct Rapid', color: 0x476f8f },
  TB: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'サンダーバード', nameEn: 'Thunderbird', color: 0x0072bc },
  HR: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'はるか', nameEn: 'Haruka', color: 0x2652a8 },
  KR: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'くろしお', nameEn: 'Kuroshio', color: 0x008b9e },
  KN: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'こうのとり', nameEn: 'Kounotori', color: 0x942a44 },
  SH: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'スーパーはくと', nameEn: 'Super Hakuto', color: 0x1e60a6 },
  HM: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'はまかぜ', nameEn: 'Hamakaze', color: 0x9e253b },
  RH: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'らくラクはりま', nameEn: 'RakuRaku Harima', color: 0x2851a6 },
  RB: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'らくラクびわこ', nameEn: 'RakuRaku Biwako', color: 0x2851a6 },
  RY: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'らくラクやまと', nameEn: 'RakuRaku Yamato', color: 0x008b9e },
  HD: { kind: 'express', service: '特急', serviceEn: 'Ltd. Exp.', name: 'ひだ', nameEn: 'Hida', color: 0xf37021 },
  SR: { kind: 'express', service: '寝台特急', serviceEn: 'Sleeper Ltd. Exp.', name: 'サンライズ瀬戸・出雲', nameEn: 'Sunrise Seto / Izumo', color: 0xa83834 },
}

const JR_DESTS: readonly [string, string][] = [
  ["上郡", "Kamigori"],
  ["久宝寺", "Kyuhoji"],
  ["京橋", "Kyobashi"],
  ["京橋・鶴橋", "Kyobashi / Tsuruhashi"],
  ["京都", "Kyoto"],
  ["倉吉", "Kurayoshi"],
  ["加古川", "Kakogawa"],
  ["加茂", "Kamo"],
  ["加茂／五条", "Kamo / Gojo"],
  ["吹田", "Suita"],
  ["和歌山", "Wakayama"],
  ["城崎温泉", "Kinosakionsen"],
  ["天王寺", "Tennoji"],
  ["奈良", "Nara"],
  ["奈良／五条", "Nara / Gojo"],
  ["奈良／高田", "Nara / Takada"],
  ["姫路", "Himeji"],
  ["宝塚", "Takarazuka"],
  ["尼崎", "Amagasaki"],
  ["播州赤穂", "Banshu-Ako"],
  ["敦賀", "Tsuruga"],
  ["新三田", "Shin-Sanda"],
  ["新大阪", "Shin-Osaka"],
  ["新宮", "Shingu"],
  ["日根野", "Hineno"],
  ["東京", "Tokyo"],
  ["東岸和田", "Higashi-Kishiwada"],
  ["桜島", "Sakurajima"],
  ["甲子園口", "Koshienguchi"],
  ["白浜", "Shirahama"],
  ["神戸", "Kobe"],
  ["福知山", "Fukuchiyama"],
  ["篠山口", "Sasayamaguchi"],
  ["米原", "Maibara"],
  ["米原／敦賀", "Maibara / Tsuruga"],
  ["網干", "Aboshi"],
  ["草津", "Kusatsu"],
  ["西九条・新今宮", "Nishikujo / Shin-Imamiya"],
  ["西明石", "Nishi-Akashi"],
  ["豊岡", "Toyooka"],
  ["近江今津", "Omi-Imazu"],
  ["近江塩津", "Omi-Shiotsu"],
  ["野洲", "Yasu"],
  ["長浜", "Nagahama"],
  ["関西空港", "Kansai-airport"],
  ["関西空港／和歌山", "Kansai-airport / Wakayama"],
  ["関西空港／御坊", "Kansai-airport / Gobo"],
  ["関西空港／海南", "Kansai-airport / Kainan"],
  ["須磨", "Suma"],
  ["香住", "Kasumi"],
  ["高山", "Takayama"],
  ["高槻", "Takatsuki"],
  ["鳥取", "Tottori"],
  ["鳳", "Otori"],
]

const JR_RAW: Record<number, string> = {
  1: [
    '1099:LO:37:323:8 1103:KK:45:225-loop:8 1107:RR:7:221:8 1109:LO:27:323:8 1114:LO:37:323:8',
    '1118:KK:45:225-loop:8 1122:RR:15:221:8 1124:LO:27:323:8 1129:LO:37:323:8 1133:KK:45:225-loop:8',
    '1137:RR:7:221:8 1139:LO:27:323:8 1144:LO:37:323:8 1148:KK:45:225-loop:8 1152:RR:14:221:8 1154:LO:27:323:8',
    '1159:LO:37:323:8 1163:KK:45:225-loop:8 1167:RR:7:221:8 1169:LO:27:323:8 1174:LO:37:323:8',
    '1178:KK:45:225-loop:8 1182:RR:13:221:8 1184:LO:27:323:8 1189:LO:37:323:8 1193:KK:45:225-loop:8',
    '1197:RR:7:221:8 1199:LO:27:323:8 1204:LO:37:323:8 1208:KK:45:225-loop:8 1212:RR:13:221:8 1219:LO:37:323:8',
    '1223:KA:44:225-loop:8 1227:RR:7:221:8 1234:LO:37:323:8 1238:KK:45:225-loop:8 1242:RR:13:221:8',
    '1247:LO:37:323:8 1254:RA:24:225-loop:8 1257:RR:7:221:8 1264:LO:37:323:8 1269:KK:45:225-loop:8 1272:RR:13:221:8',
    '1279:LO:37:323:8 1285:KA:44:225-loop:8 1291:LO:37:323:8 1299:KK:46:225-loop:8 1302:RR:13:221:8',
    '1310:LO:37:323:8 1314:RA:26:225-loop:8 1322:LO:37:323:8 1329:KA:44:225-loop:8 1332:RR:13:221:8 1340:LO:12:323:8',
    '1344:KK:45:225-loop:8 1348:RR:8:221:8 1356:LO:37:323:8 1363:RA:24:225-loop:8 1368:LO:37:323:8 1374:LO:37:323:8',
    '1380:RA:24:225-loop:8 1392:LO:37:323:8 1402:RA:24:225-loop:8 1408:LO:37:323:8 1418:RA:53:225-loop:8 1424:LO:12:323:8',
    '2:LO:12:323:8 297:LO:37:323:8 312:LO:37:323:8 322:LO:37:323:8 332:LO:37:323:8 337:LO:37:323:8',
    '346:LO:37:323:8 357:LO:37:323:8 364:KK:47:225-loop:8 368:LO:37:323:8 376:LO:37:323:8 382:RR:7:221:8',
    '386:LO:27:323:8 390:LO:37:323:8 396:LO:37:323:8 403:LO:37:323:8 413:LO:37:323:8 417:KK:45:225-loop:8',
    '421:LO:37:323:8 425:LO:37:323:8 429:LO:37:323:8 434:LO:37:323:8 442:LO:37:323:8 447:LO:37:323:8',
    '451:KK:45:225-loop:8 454:LO:37:323:8 459:LO:37:323:8 463:LO:37:323:8 467:LO:37:323:8 471:LO:37:323:8',
    '475:LO:37:323:8 479:LO:37:323:8 483:KK:45:225-loop:8 487:LO:37:323:8 491:LO:37:323:8 495:LO:37:323:8',
    '498:LO:37:323:8 501:LO:27:323:8 506:LO:37:323:8 509:LO:37:323:8 513:LO:37:323:8 516:KK:45:225-loop:8',
    '520:LO:37:323:8 523:LO:27:323:8 531:KK:45:225-loop:8 534:LO:37:323:8 538:LO:37:323:8 545:KK:45:225-loop:8',
    '549:LO:27:323:8 552:LO:37:323:8 555:LO:27:323:8 559:KK:45:225-loop:8 562:LO:37:323:8 569:LO:27:323:8',
    '574:LO:37:323:8 578:KK:45:225-loop:8 582:YR:13:221:8 586:LO:27:323:8 589:LO:37:323:8 593:KK:45:225-loop:8',
    '597:YR:7:221:8 600:LO:27:323:8 604:LO:37:323:8 608:KK:45:225-loop:8 613:YR:13:221:8 619:LO:37:323:8',
    '623:KK:45:225-loop:8 628:YR:7:221:8 634:LO:37:323:8 638:KK:45:225-loop:8 643:YR:13:221:8 649:LO:37:323:8',
    '653:KK:45:225-loop:8 658:YR:13:221:8 664:LO:37:323:8 668:KK:45:225-loop:8 673:YR:13:221:8 679:LO:37:323:8',
    '683:KK:45:225-loop:8 688:YR:7:221:8 694:LO:37:323:8 698:KK:45:225-loop:8 703:YR:13:221:8 709:LO:37:323:8',
    '713:KK:45:225-loop:8 718:YR:13:221:8 724:LO:37:323:8 728:KK:45:225-loop:8 733:YR:13:221:8 739:LO:37:323:8',
    '743:KK:45:225-loop:8 748:YR:7:221:8 754:LO:37:323:8 758:KK:45:225-loop:8 763:YR:13:221:8 769:LO:37:323:8',
    '773:KK:45:225-loop:8 778:YR:13:221:8 784:LO:37:323:8 788:KK:45:225-loop:8 793:YR:13:221:8 799:LO:37:323:8',
    '803:KK:45:225-loop:8 808:YR:7:221:8 814:LO:37:323:8 818:KK:45:225-loop:8 823:YR:13:221:8 829:LO:37:323:8',
    '833:KK:45:225-loop:8 838:YR:13:221:8 844:LO:37:323:8 848:KK:45:225-loop:8 853:YR:13:221:8 859:LO:37:323:8',
    '863:KK:45:225-loop:8 868:YR:7:221:8 874:LO:37:323:8 878:KK:45:225-loop:8 883:YR:13:221:8 889:LO:37:323:8',
    '893:KK:45:225-loop:8 898:YR:7:221:8 904:LO:37:323:8 908:KK:45:225-loop:8 913:YR:13:221:8 919:LO:37:323:8',
    '923:KK:45:225-loop:8 928:YR:7:221:8 934:LO:37:323:8 938:KK:45:225-loop:8 943:YR:13:221:8 949:LO:37:323:8',
    '953:KK:45:225-loop:8 958:YR:7:221:8 964:LO:37:323:8 968:KK:45:225-loop:8 972:YR:7:221:8 975:LO:27:323:8',
    '979:LO:37:323:8 983:KK:45:225-loop:8 987:YR:7:221:8 990:LO:27:323:8 994:LO:37:323:8 998:KK:45:225-loop:8',
    '1002:YR:13:221:8 1005:LO:27:323:8 1009:LO:37:323:8 1013:KK:45:225-loop:8 1017:YR:7:221:8 1019:LO:27:323:8',
    '1024:LO:37:323:8 1028:KK:45:225-loop:8 1032:RR:13:221:8 1034:LO:27:323:8 1039:LO:37:323:8',
    '1043:KK:45:225-loop:8 1047:RR:7:221:8 1049:LO:27:323:8 1054:LO:37:323:8 1058:KK:45:225-loop:8',
    '1062:RR:13:221:8 1064:LO:27:323:8 1069:LO:37:323:8 1073:KK:45:225-loop:8 1077:RR:8:221:8 1079:LO:27:323:8',
    '1084:LO:37:323:8 1088:KK:45:225-loop:8 1092:RR:13:221:8 1094:LO:27:323:8',
  ].join(' '),
  2: [
    '1098:LO:3:323:8 1102:LO:12:323:8 1106:RR:12:221:8 1110:KK:12:225-loop:8 1113:LO:3:323:8 1117:LO:12:323:8',
    '1121:RR:12:221:8 1125:KK:12:225-loop:8 1128:LO:3:323:8 1132:LO:12:323:8 1136:LO:12:323:8',
    '1140:KK:12:225-loop:8 1143:LO:3:323:8 1147:LO:12:323:8 1151:RR:12:221:8 1155:KK:12:225-loop:8',
    '1159:LO:3:323:8 1162:LO:3:323:8 1166:RR:12:221:8 1170:KK:12:225-loop:8 1173:LO:3:323:8 1177:LO:3:323:8',
    '1181:RR:12:221:8 1185:KK:12:225-loop:8 1189:LO:3:323:8 1192:LO:2:323:8 1196:RR:12:221:8',
    '1200:KK:12:225-loop:8 1204:LO:3:323:8 1207:LO:2:323:8 1211:LO:3:323:8 1216:KK:12:225-loop:8 1221:LO:3:323:8',
    '1226:LO:12:323:8 1230:KK:12:225-loop:8 1234:LO:2:323:8 1237:LO:3:323:8 1241:LO:3:323:8 1246:KK:12:225-loop:8',
    '1251:LO:3:323:8 1256:RR:12:221:8 1261:KK:12:225-loop:8 1266:LO:3:323:8 1273:LO:3:323:8 1281:LO:3:323:8',
    '1286:LO:2:323:8 1290:KK:12:225-loop:8 1296:LO:3:323:8 1303:LO:12:323:8 1310:LO:3:323:8 1317:LO:3:323:8',
    '1321:KK:12:225-loop:8 1327:LO:3:323:8 1333:LO:3:323:8 1340:LO:3:323:8 1347:LO:3:323:8 1351:KK:2:225-loop:8',
    '1355:LO:3:323:8 1362:LO:3:323:8 1367:KK:2:225-loop:8 1371:LO:12:323:8 1377:LO:3:323:8 1382:KK:2:225-loop:8',
    '1386:LO:3:323:8 1393:LO:3:323:8 1403:LO:3:323:8 1413:LO:3:323:8 1417:KK:2:225-loop:8 1422:LO:2:323:8',
    '1430:LO:12:323:8 1434:LO:2:323:8 3:LO:12:323:8 9:LO:2:323:8 16:KK:2:225-loop:8 295:LO:3:323:8 313:LO:3:323:8',
    '330:LO:3:323:8 340:LO:3:323:8 351:LO:3:323:8 360:LO:3:323:8 369:LO:3:323:8 378:LO:3:323:8 384:LO:3:323:8',
    '389:LO:3:323:8 394:LO:3:323:8 401:LO:3:323:8 409:LO:12:323:8 415:LO:3:323:8 420:KK:12:225-loop:8',
    '425:LO:12:323:8 430:LO:3:323:8 436:LO:12:323:8 442:LO:3:323:8 447:LO:3:323:8 452:LO:3:323:8',
    '456:KK:12:225-loop:8 460:RR:12:221:8 464:LO:3:323:8 468:KK:12:225-loop:8 472:RR:12:221:8 476:LO:3:323:8',
    '480:KK:12:225-loop:8 484:LO:3:323:8 488:LO:12:323:8 492:KK:12:225-loop:8 496:LO:3:323:8 500:LO:3:323:8',
    '504:KK:12:225-loop:8 508:LO:3:323:8 511:LO:2:323:8 515:LO:12:323:8 518:KK:2:225-loop:8 522:LO:12:323:8',
    '525:LO:3:323:8 528:KK:2:225-loop:8 531:RR:12:221:8 534:LO:3:323:8 537:LO:12:323:8 541:KK:2:225-loop:8',
    '545:LO:12:323:8 551:LO:3:323:8 556:KK:12:225-loop:8 559:LO:2:323:8 562:LO:12:323:8 566:LO:2:323:8',
    '570:KK:12:225-loop:8 573:LO:3:323:8 576:LO:2:323:8 580:YR:12:221:8 584:KK:12:225-loop:8 587:LO:3:323:8',
    '590:LO:2:323:8 594:YR:12:221:8 597:LO:2:323:8 601:KK:12:225-loop:8 604:LO:3:323:8 606:LO:2:323:8',
    '610:YR:12:221:8 616:KK:12:225-loop:8 619:LO:3:323:8 625:YR:12:221:8 629:KK:12:225-loop:8 634:LO:3:323:8',
    '639:YR:12:221:8 644:KK:12:225-loop:8 649:LO:3:323:8 654:YR:12:221:8 659:KK:12:225-loop:8 664:LO:3:323:8',
    '669:YR:12:221:8 674:KK:12:225-loop:8 679:LO:3:323:8 684:YR:12:221:8 689:KK:12:225-loop:8 694:LO:3:323:8',
    '699:YR:12:221:8 704:KK:12:225-loop:8 709:LO:3:323:8 714:YR:12:221:8 719:KK:12:225-loop:8 724:LO:3:323:8',
    '729:YR:12:221:8 734:KK:12:225-loop:8 739:LO:3:323:8 744:YR:12:221:8 749:KK:12:225-loop:8 754:LO:3:323:8',
    '759:YR:12:221:8 764:KK:12:225-loop:8 769:LO:3:323:8 774:YR:12:221:8 779:KK:12:225-loop:8 784:LO:3:323:8',
    '789:YR:12:221:8 794:KK:12:225-loop:8 799:LO:3:323:8 804:YR:12:221:8 809:KK:12:225-loop:8 814:LO:3:323:8',
    '819:YR:12:221:8 824:KK:12:225-loop:8 829:LO:3:323:8 834:YR:12:221:8 839:KK:12:225-loop:8 844:LO:3:323:8',
    '849:YR:12:221:8 854:KK:12:225-loop:8 859:LO:3:323:8 864:YR:12:221:8 869:KK:12:225-loop:8 874:LO:3:323:8',
    '879:YR:12:221:8 884:KK:12:225-loop:8 889:LO:3:323:8 894:YR:12:221:8 899:KK:12:225-loop:8 904:LO:3:323:8',
    '909:YR:12:221:8 914:KK:12:225-loop:8 919:LO:3:323:8 924:YR:12:221:8 929:KK:12:225-loop:8 934:LO:3:323:8',
    '939:YR:12:221:8 944:KK:12:225-loop:8 949:LO:3:323:8 954:YR:12:221:8 959:KK:12:225-loop:8 964:LO:3:323:8',
    '969:YR:12:221:8 974:KK:12:225-loop:8 979:LO:3:323:8 984:YR:12:221:8 989:KK:12:225-loop:8 994:LO:3:323:8',
    '997:LO:2:323:8 1001:YR:12:221:8 1005:KK:12:225-loop:8 1009:LO:3:323:8 1012:LO:2:323:8 1016:YR:12:221:8',
    '1020:KK:12:225-loop:8 1023:LO:3:323:8 1027:LO:12:323:8 1031:RR:12:221:8 1035:KK:12:225-loop:8',
    '1038:LO:3:323:8 1042:LO:12:323:8 1046:RR:12:221:8 1050:KK:12:225-loop:8 1053:LO:3:323:8 1057:LO:12:323:8',
    '1061:RR:12:221:8 1065:KK:12:225-loop:8 1068:LO:3:323:8 1072:LO:12:323:8 1076:RR:12:221:8',
    '1080:KK:12:225-loop:8 1083:LO:3:323:8 1087:LO:12:323:8 1091:RR:12:221:8 1095:KK:12:225-loop:8',
  ].join(' '),
  3: [
    '1102:SP:35:225-main:12 1117:SP:16:225-main:12 1134:TR:32:223-6000:8 1210:KN:31:287-red:7:23',
    '1236:SH:52:hot7000:5:15 1382:RA:21:223-6000:8 1411:RA:32:223-6000:8 354:LO:31:223-6000:8',
    '369:LO:32:223-6000:8 397:LO:21:223-6000:8 406:TR:31:223-6000:8 410:SP:16:225-main:12 418:LO:21:223-6000:8',
    '423:TR:32:223-6000:8 433:LO:32:223-6000:8 449:LO:21:223-6000:8 458:SH:5:hot7000:5:1 468:HM:52:kiha189:6:1',
    '475:LO:32:223-6000:8 560:RA:32:223-6000:8 566:SH:5:hot7000:5:3 592:TR:32:223-6000:8 656:SH:5:hot7000:5:5',
    '743:HM:49:kiha189:6:3 776:SH:5:hot7000:5:7 896:SH:52:hot7000:5:9 1024:SH:52:hot7000:5:11',
    '1072:SP:16:225-main:12 1087:SP:19:225-main:12',
  ].join(' '),
  4: [
    '1104:TR:31:223-6000:8 1110:SP:16:225-main:12 1119:RA:21:223-6000:8 1125:SP:19:225-main:12',
    '1132:RH:35:289-blue:6:1 1140:SP:16:225-main:12 1146:SH:5:hot7000:5:13 1150:KN:31:287-red:7:21',
    '1155:SP:19:225-main:12 1164:TR:31:223-6000:8 1170:SP:35:225-main:12 1179:RA:21:223-6000:8',
    '1185:SP:19:225-main:12 1194:RA:32:223-6000:8 1200:SP:16:225-main:12 1206:RH:35:289-blue:6:3',
    '1215:SP:16:225-main:12 1224:TR:32:223-6000:8 1230:SP:16:225-main:12 1245:SP:16:225-main:12',
    '1254:RA:32:223-6000:8 1260:SP:0:225-main:12 1275:SP:16:225-main:12 1284:TR:32:223-6000:8',
    '1290:SP:16:225-main:12 1305:SP:16:225-main:12 1314:TR:32:223-6000:8 1320:SP:35:225-main:12',
    '1330:KN:31:287-red:7:27 1340:SP:35:225-main:12 1353:TR:32:223-6000:8 1360:SP:35:225-main:12',
    '1380:SP:16:225-main:12 1400:SP:16:225-main:12 1420:SP:16:225-main:12 0:SP:38:225-main:12',
    '425:SP:16:225-main:12 447:SP:16:225-main:12 466:SP:16:225-main:12 478:SP:16:225-main:12',
    '488:SP:16:225-main:12 494:KN:11:287-red:7:1 499:SP:16:225-main:12 509:SP:38:225-main:12',
    '519:SP:16:225-main:12 530:SP:16:225-main:12 546:SP:16:225-main:12 550:KN:11:287-red:7:3',
    '555:SP:16:225-main:12 570:SP:16:225-main:12 585:SP:16:225-main:12 612:KN:11:287-red:7:5 622:RR:32:223-6000:8',
    '635:RR:21:223-6000:8 651:RR:21:223-6000:8 666:RR:32:223-6000:8 682:RR:21:223-6000:8 696:RR:21:223-6000:8',
    '712:RR:21:223-6000:8 726:RR:32:223-6000:8 731:KN:11:287-red:7:9 741:RR:21:223-6000:8 756:RR:32:223-6000:8',
    '772:RR:21:223-6000:8 786:RR:32:223-6000:8 791:KN:31:287-red:7:11 802:RR:21:223-6000:8 816:RR:21:223-6000:8',
    '832:RR:21:223-6000:8 846:RR:32:223-6000:8 862:RR:21:223-6000:8 876:RA:17:223-6000:8 891:TR:32:223-6000:8',
    '906:RA:17:223-6000:8 911:KN:31:287-red:7:15 921:TR:31:223-6000:8 936:RA:17:223-6000:8 950:RA:32:223-6000:8',
    '966:RA:17:223-6000:8 985:RA:32:223-6000:8 1015:TR:32:223-6000:8 1020:SP:16:225-main:12',
    '1031:KN:39:287-red:7:17 1035:SP:19:225-main:12 1044:TR:31:223-6000:8 1050:SP:16:225-main:12',
    '1059:RA:21:223-6000:8 1065:SP:19:225-main:12 1074:RA:32:223-6000:8 1080:SP:16:225-main:12',
    '1084:HM:39:kiha189:6:5 1090:KN:31:287-red:7:19 1095:SP:16:225-main:12',
  ].join(' '),
  5: [
    '1102:RA:35:225-main:12 1117:RA:16:225-main:12 1132:RA:35:225-main:12 1147:RA:16:225-main:12',
    '1162:RA:35:225-main:12 1177:RA:35:225-main:12 1192:RA:35:225-main:12 1207:RA:35:225-main:12',
    '1222:RA:16:225-main:12 1237:RA:35:225-main:12 1252:RA:19:225-main:12 1267:RA:0:225-main:8',
    '1282:RA:35:225-main:8 1297:RA:16:225-main:8 1312:RA:6:225-main:8 1330:RA:16:225-main:8 1350:RA:0:225-main:8',
    '1370:RA:16:225-main:8 1390:RA:16:225-main:8 1414:RA:16:225-main:8 358:RA:16:225-main:8 381:RA:35:225-main:8',
    '404:RA:35:225-main:8 416:RA:16:225-main:8 428:RA:35:225-main:12 442:RA:16:225-main:12 452:RA:35:225-main:12',
    '461:RA:35:225-main:12 473:RA:16:225-main:12 483:RA:16:225-main:12 492:RA:35:225-main:12',
    '505:RA:16:225-main:12 524:RA:35:225-main:12 540:RA:35:225-main:12 555:RA:6:225-main:12 564:RA:38:225-main:12',
    '577:RA:35:225-main:12 592:RA:6:225-main:12 600:SP:16:225-main:12 607:RA:35:225-main:8 615:SP:16:225-main:12',
    '622:RA:6:225-main:8 630:SP:16:225-main:12 637:RA:35:225-main:8 645:SP:16:225-main:12 652:RA:6:225-main:8',
    '660:SP:16:225-main:12 667:RA:35:225-main:8 675:SP:16:225-main:12 682:RA:6:225-main:8 690:SP:16:225-main:12',
    '697:RA:35:225-main:8 705:SP:16:225-main:12 712:RA:6:225-main:8 720:SP:16:225-main:12 727:RA:35:225-main:8',
    '735:SP:16:225-main:12 742:RA:6:225-main:8 750:SP:16:225-main:12 757:RA:35:225-main:8 765:SP:16:225-main:12',
    '772:RA:6:225-main:8 780:SP:16:225-main:12 787:RA:35:225-main:8 795:SP:16:225-main:12 802:RA:6:225-main:8',
    '810:SP:16:225-main:12 817:RA:35:225-main:8 825:SP:16:225-main:12 832:RA:6:225-main:8 840:SP:16:225-main:12',
    '847:RA:35:225-main:8 855:SP:16:225-main:12 862:RA:6:225-main:8 870:SP:16:225-main:12 877:RA:35:225-main:8',
    '885:SP:16:225-main:12 892:RA:35:225-main:8 900:SP:16:225-main:12 907:RA:35:225-main:8 915:SP:16:225-main:12',
    '922:RA:35:225-main:8 930:SP:16:225-main:12 937:RA:35:225-main:8 945:SP:16:225-main:12 952:RA:35:225-main:8',
    '960:SP:19:225-main:12 967:RA:35:225-main:8 975:SP:16:225-main:12 982:RA:35:225-main:8 990:SP:16:225-main:12',
    '997:RA:35:225-main:8 1005:SP:19:225-main:12 1012:RA:35:225-main:8 1027:RA:16:225-main:12',
    '1042:RA:35:225-main:12 1057:RA:35:225-main:12 1072:RA:35:225-main:12 1087:RA:35:225-main:12',
  ].join(' '),
  6: [
    '1103:LO:38:321:7 1110:LO:21:321:7 1118:LO:38:321:7 1125:LO:21:321:7 1133:LO:38:321:7 1140:LO:21:321:7',
    '1148:LO:38:321:7 1155:LO:21:321:7 1163:LO:38:321:7 1170:LO:21:321:7 1178:LO:38:321:7 1185:LO:21:321:7',
    '1193:LO:38:321:7 1200:LO:21:321:7 1208:LO:38:321:7 1215:LO:21:321:7 1223:LO:38:321:7 1230:LO:21:321:7',
    '1238:LO:38:321:7 1245:LO:21:321:7 1253:LO:38:321:7 1260:LO:21:321:7 1268:LO:38:321:7 1275:LO:17:321:7',
    '1284:LO:38:321:7 1290:LO:21:321:7 1299:LO:30:321:7 1305:LO:21:321:7 1314:LO:38:321:7 1322:LO:21:321:7',
    '1332:LO:38:321:7 1342:LO:21:321:7 1352:LO:38:321:7 1362:LO:21:321:7 1372:LO:38:321:7 1382:LO:21:321:7',
    '1392:LO:38:321:7 1400:LO:21:321:7 1407:LO:38:321:7 1418:LO:17:321:7 1430:LO:38:321:7 4:LO:38:321:7',
    '300:LO:38:321:7 324:LO:6:321:7 336:LO:38:321:7 343:LO:6:321:7 351:LO:38:321:7 361:LO:38:321:7',
    '367:LO:18:321:7 373:LO:30:321:7 382:LO:38:321:7 387:LO:38:321:7 393:LO:18:321:7 401:LO:38:321:7',
    '412:LO:38:321:7 421:LO:18:321:7 428:LO:38:321:7 436:LO:38:321:7 442:LO:38:321:7 449:LO:18:321:7',
    '457:LO:38:321:7 463:LO:38:321:7 469:LO:38:321:7 475:LO:38:321:7 480:LO:18:321:7 485:LO:38:321:7',
    '490:LO:18:321:7 496:LO:38:321:7 500:LO:38:321:7 505:LO:18:321:7 511:LO:21:321:7 515:LO:18:321:7',
    '521:LO:38:321:7 527:LO:18:321:7 531:LO:38:321:7 540:LO:38:321:7 545:LO:28:321:7 550:LO:38:321:7',
    '559:LO:38:321:7 566:LO:28:321:7 571:LO:21:321:7 579:LO:48:321:7 585:LO:21:321:7 593:LO:48:321:7',
    '600:LO:21:321:7 608:LO:48:321:7 615:LO:17:321:7 623:LO:48:321:7 630:LO:17:321:7 638:LO:48:321:7',
    '645:LO:17:321:7 653:LO:48:321:7 660:LO:17:321:7 668:LO:48:321:7 675:LO:17:321:7 683:LO:48:321:7',
    '690:LO:17:321:7 698:LO:48:321:7 705:LO:17:321:7 713:LO:48:321:7 720:LO:17:321:7 728:LO:48:321:7',
    '735:LO:17:321:7 743:LO:48:321:7 750:LO:17:321:7 758:LO:48:321:7 765:LO:17:321:7 773:LO:48:321:7',
    '780:LO:17:321:7 788:LO:48:321:7 795:LO:17:321:7 803:LO:48:321:7 810:LO:17:321:7 818:LO:48:321:7',
    '825:LO:17:321:7 833:LO:48:321:7 840:LO:17:321:7 848:LO:48:321:7 855:LO:17:321:7 863:LO:48:321:7',
    '870:LO:21:321:7 878:LO:48:321:7 885:LO:21:321:7 893:LO:48:321:7 900:LO:21:321:7 908:LO:38:321:7',
    '915:LO:21:321:7 923:LO:38:321:7 930:LO:21:321:7 938:LO:38:321:7 945:LO:21:321:7 953:LO:38:321:7',
    '960:LO:21:321:7 968:LO:38:321:7 975:LO:21:321:7 983:LO:38:321:7 990:LO:21:321:7 998:LO:38:321:7',
    '1005:LO:21:321:7 1013:LO:38:321:7 1020:LO:21:321:7 1028:LO:38:321:7 1035:LO:21:321:7 1043:LO:38:321:7',
    '1050:LO:21:321:7 1058:LO:38:321:7 1065:LO:21:321:7 1073:LO:38:321:7 1080:LO:21:321:7 1088:LO:38:321:7',
    '1095:LO:21:321:7',
  ].join(' '),
  7: [
    '1105:LO:4:321:7 1112:LO:51:321:7 1120:LO:4:321:7 1127:LO:51:321:7 1135:LO:4:321:7 1142:LO:51:321:7',
    '1150:LO:4:321:7 1157:LO:51:321:7 1165:LO:4:321:7 1172:LO:51:321:7 1180:LO:4:321:7 1187:LO:51:321:7',
    '1195:LO:4:321:7 1202:LO:51:321:7 1210:LO:4:321:7 1217:LO:51:321:7 1225:LO:4:321:7 1232:LO:51:321:7',
    '1240:LO:4:321:7 1247:LO:51:321:7 1255:LO:4:321:7 1262:LO:51:321:7 1270:LO:4:321:7 1277:LO:51:321:7',
    '1285:LO:4:321:7 1292:LO:51:321:7 1300:LO:4:321:7 1307:LO:51:321:7 1315:LO:4:321:7 1322:LO:51:321:7',
    '1332:LO:4:321:7 1342:LO:51:321:7 1352:LO:4:321:7 1362:LO:51:321:7 1372:LO:4:321:7 1382:LO:51:321:7',
    '1393:LO:4:321:7 1404:LO:51:321:7 1415:LO:51:321:7 1425:LO:51:321:7 1435:LO:4:321:7 10:LO:51:321:7',
    '314:LO:4:321:7 339:LO:4:321:7 346:LO:9:321:7 360:LO:4:321:7 368:LO:4:321:7 380:LO:51:321:7 387:LO:4:321:7',
    '395:LO:51:321:7 400:LO:4:321:7 407:LO:4:321:7 414:LO:51:321:7 420:LO:4:321:7 429:LO:4:321:7 438:LO:51:321:7',
    '445:LO:36:321:7 450:LO:4:321:7 457:LO:51:321:7 463:LO:4:321:7 472:LO:51:321:7 477:LO:4:321:7 481:LO:51:321:7',
    '486:LO:51:321:7 490:LO:4:321:7 496:LO:4:321:7 502:LO:51:321:7 507:LO:51:321:7 512:LO:51:321:7 516:LO:4:321:7',
    '520:LO:51:321:7 524:LO:51:321:7 529:LO:4:321:7 536:LO:51:321:7 542:LO:51:321:7 547:LO:4:321:7',
    '552:LO:51:321:7 557:LO:51:321:7 567:LO:51:321:7 572:LO:51:321:7 581:LO:51:321:7 587:LO:51:321:7',
    '596:LO:51:321:7 602:LO:51:321:7 610:LO:51:321:7 617:LO:51:321:7 625:LO:51:321:7 632:LO:51:321:7',
    '640:LO:51:321:7 647:LO:51:321:7 655:LO:51:321:7 662:LO:51:321:7 670:LO:51:321:7 677:LO:51:321:7',
    '685:LO:51:321:7 692:LO:51:321:7 700:LO:51:321:7 707:LO:51:321:7 715:LO:51:321:7 722:LO:51:321:7',
    '730:LO:51:321:7 737:LO:51:321:7 745:LO:51:321:7 752:LO:51:321:7 760:LO:51:321:7 767:LO:51:321:7',
    '775:LO:51:321:7 782:LO:51:321:7 790:LO:51:321:7 797:LO:51:321:7 805:LO:51:321:7 812:LO:51:321:7',
    '820:LO:51:321:7 827:LO:51:321:7 835:LO:51:321:7 842:LO:51:321:7 850:LO:51:321:7 857:LO:51:321:7',
    '865:LO:4:321:7 872:LO:51:321:7 880:LO:4:321:7 887:LO:51:321:7 895:LO:4:321:7 902:LO:51:321:7 910:LO:4:321:7',
    '917:LO:51:321:7 925:LO:4:321:7 932:LO:51:321:7 940:LO:4:321:7 947:LO:51:321:7 955:LO:4:321:7 962:LO:51:321:7',
    '970:LO:4:321:7 977:LO:51:321:7 985:LO:4:321:7 992:LO:51:321:7 1000:LO:4:321:7 1007:LO:51:321:7',
    '1015:LO:4:321:7 1022:LO:51:321:7 1030:LO:4:321:7 1037:LO:51:321:7 1045:LO:4:321:7 1052:LO:51:321:7',
    '1060:LO:4:321:7 1067:LO:51:321:7 1075:LO:4:321:7 1082:LO:51:321:7 1090:LO:4:321:7 1097:LO:51:321:7',
  ].join(' '),
  8: [
    '1103:RA:43:225-main:12 1118:RA:42:225-main:12 1133:RA:33:225-main:12 1148:RA:42:225-main:12',
    '1163:RA:33:225-main:12 1178:RA:42:225-main:12 1193:RA:33:225-main:12 1208:RA:42:225-main:12',
    '1223:RA:33:225-main:12 1238:RA:42:225-main:12 1253:RA:33:225-main:12 1268:RA:42:225-main:8',
    '1283:RA:33:225-main:8 1298:RA:42:225-main:8 1313:RA:33:225-main:8 1330:RA:33:225-main:8',
    '1350:RA:33:225-main:8 1370:RA:33:225-main:8 1390:RA:42:225-main:8 1413:RA:42:225-main:8 300:LO:4:223-6000:8',
    '354:RA:43:225-main:8 378:RA:33:225-main:8 395:RA:33:225-main:8 414:RA:33:225-main:8 435:RA:33:225-main:12',
    '450:RA:33:225-main:12 463:RA:33:225-main:12 470:RA:42:225-main:12 482:RA:41:225-main:12',
    '492:RA:33:225-main:12 513:RA:42:225-main:12 532:RA:33:225-main:12 550:RA:42:225-main:12',
    '565:RA:33:225-main:12 580:RA:42:225-main:12 595:RA:33:225-main:12 600:SP:36:225-main:12 608:RA:42:225-main:8',
    '615:SP:20:225-main:12 623:RA:33:225-main:8 630:SP:41:225-main:12 638:RA:42:225-main:8 645:SP:42:225-main:12',
    '653:RA:33:225-main:8 660:SP:36:225-main:12 668:RA:42:225-main:8 675:SP:20:225-main:12 683:RA:33:225-main:8',
    '690:SP:41:225-main:12 698:RA:42:225-main:8 705:SP:42:225-main:12 713:RA:33:225-main:8 720:SP:36:225-main:12',
    '728:RA:42:225-main:8 735:SP:20:225-main:12 743:RA:33:225-main:8 750:SP:41:225-main:12 758:RA:42:225-main:8',
    '765:SP:42:225-main:12 773:RA:33:225-main:8 780:SP:36:225-main:12 788:RA:42:225-main:8 795:SP:20:225-main:12',
    '803:RA:33:225-main:8 810:SP:41:225-main:12 818:RA:42:225-main:8 825:SP:42:225-main:12 833:RA:33:225-main:8',
    '840:SP:43:225-main:12 848:RA:42:225-main:8 855:SP:20:225-main:12 863:RA:33:225-main:8 870:SP:41:225-main:12',
    '878:RA:42:225-main:8 885:SP:42:225-main:12 893:RA:33:225-main:8 900:SP:43:225-main:12 908:RA:42:225-main:8',
    '915:SP:20:225-main:12 923:RA:33:225-main:8 930:SP:20:225-main:12 938:RA:33:225-main:8 945:SP:42:225-main:12',
    '953:RA:33:225-main:8 960:SP:43:225-main:12 968:RA:33:225-main:8 975:SP:42:225-main:12 983:RA:33:225-main:8',
    '990:SP:20:225-main:12 998:RA:33:225-main:8 1005:SP:42:225-main:12 1013:RA:33:225-main:8',
    '1028:RA:33:225-main:12 1043:RA:33:225-main:12 1058:RA:33:225-main:12 1073:RA:33:225-main:12',
    '1088:RA:33:225-main:12',
  ].join(' '),
  9: [
    '1110:SP:20:225-main:12 1125:SP:36:225-main:12 1140:SP:33:225-main:12 1155:SP:42:225-main:12',
    '1170:SP:43:225-main:12 1185:SP:42:225-main:12 1200:SP:43:225-main:12 1215:SP:42:225-main:12',
    '1230:SP:43:225-main:12 1245:SP:42:225-main:12 1260:SP:33:225-main:12 1275:SP:42:225-main:12',
    '1290:SP:33:225-main:12 1305:SP:42:225-main:12 1320:SP:33:225-main:12 1340:SP:42:225-main:12',
    '1360:SP:42:225-main:12 1380:SP:42:225-main:12 1400:SP:42:225-main:12 1420:SP:42:225-main:12',
    '0:SP:4:225-main:12 410:SP:42:225-main:12 423:SP:33:225-main:12 429:SP:42:225-main:12 440:SP:41:225-main:12',
    '454:SP:42:225-main:12 467:SP:34:225-main:12 475:SP:42:225-main:12 486:SP:43:225-main:12',
    '496:SP:40:225-main:12::K 506:SP:42:225-main:12 517:SP:36:225-main:12 526:SP:42:225-main:12',
    '536:SP:36:225-main:12 546:SP:42:225-main:12 556:SP:20:225-main:12 570:SP:41:225-main:12',
    '585:SP:42:225-main:12 1020:SP:43:225-main:12 1035:SP:36:225-main:12 1050:SP:20:225-main:12',
    '1065:SP:42:225-main:12 1080:SP:43:225-main:12 1095:SP:42:225-main:12',
  ].join(' '),
  10: [
    '1102:SP:20:225-main:12::K 1117:SP:42:225-main:12 1160:RB:33:683:9:2 1179:KN:22:287-red:7:24',
    '1236:RB:36:kiha189:6:4 393:SP:33:225-main:12 444:RH:4:289-blue:6:2 457:KN:22:287-red:7:2',
    '524:KN:22:287-red:7:4 1043:KN:22:287-red:7:20',
  ].join(' '),
  11: [
    '1104:KN:22:287-red:7:22 1122:TB:20:683:9:43:K 1150:TB:20:683:9:45:K 1176:SH:4:hot7000:5:14',
    '1207:TB:20:683:9:47:K 1254:TB:20:683:9:49:K 1267:SH:4:hot7000:5:16 1299:KN:22:287-red:7:28 33:SR:25:285:12',
    '390:TB:20:683:9:1:K 420:TB:20:683:9:3:K 460:TB:20:683:9:5:K 478:HD:50:hc85:4:25 490:TB:20:683:9:7:K',
    '499:RH:22:289-blue:6:4 522:TB:20:683:9:9:K 552:TB:20:683:9:11:K 581:TB:20:683:9:13:K 609:TB:20:683:9:15:K',
    '623:KN:22:287-red:7:8 642:TB:20:683:9:17:K 672:TB:20:683:9:19:K 685:KN:22:287-red:7:10 732:TB:20:683:9:21:K',
    '745:KN:22:287-red:7:12 762:TB:20:683:9:23:K 792:TB:20:683:9:25:K 852:TB:20:683:9:27:K 865:KN:22:287-red:7:14',
    '909:TB:20:683:9:29:K 940:TB:20:683:9:31:K 969:TB:20:683:9:33:K 984:KN:22:287-red:7:18 1000:TB:20:683:9:35:K',
    '1029:TB:20:683:9:37:K 1060:TB:20:683:9:39:K 1090:TB:20:683:9:41:K',
  ].join(' '),
  21: [
    '1098:KR:29:287-ocean:6:23 1113:HR:44:281:9:49 1128:KR:10:287-ocean:6:25 1143:HR:44:281:9:51',
    '1158:KR:23:287-ocean:6:27 1173:HR:44:281:9:53 1188:RY:13:287-ocean:6 1203:HR:44:281:9:55',
    '1218:KR:29:287-ocean:6:29 1233:HR:44:281:9:57 1263:HR:44:281:9:59 1310:KR:10:287-ocean:6:33',
    '1372:KR:10:287-ocean:6:35 382:HR:44:281:9:1 413:HR:44:281:9:3 440:HR:44:281:9:5 459:KR:23:287-ocean:6:1',
    '471:HR:44:281:9:7 505:HR:44:281:9:9 532:HR:44:281:9:11 544:KR:29:287-ocean:6:3 559:HR:44:281:9:13',
    '573:KR:23:287-ocean:6:5 603:HR:44:281:9:15 618:KR:29:287-ocean:6:7 633:HR:44:281:9:17 663:HR:44:281:9:19',
    '678:KR:29:287-ocean:6:9 693:HR:44:281:9:21 723:HR:44:281:9:23 738:KR:23:287-ocean:6:11 753:HR:44:281:9:25',
    '783:HR:44:281:9:27 798:KR:29:287-ocean:6:13 813:HR:44:281:9:29 843:HR:44:281:9:31 873:HR:44:281:9:33',
    '903:HR:44:281:9:35 918:KR:23:287-ocean:6:17 933:HR:44:281:9:37 963:HR:44:281:9:39 978:KR:29:287-ocean:6:19',
    '993:HR:44:281:9:41 1023:HR:44:281:9:43 1038:KR:23:287-ocean:6:21 1053:HR:44:281:9:45 1083:HR:44:281:9:47',
  ].join(' '),
  22: [
    '1116:DR:13:221:8 1146:DR:13:221:8 1398:LO:1:221:6 1430:LO:1:221:6 1056:DR:13:221:8 1086:DR:13:221:8',
  ].join(' '),
  23: [
    '1103:LO:1:221:6 1120:LO:1:221:6 1133:LO:1:221:6 1150:LO:1:221:6 1163:LO:1:221:6 1178:LO:1:221:6',
    '1193:LO:1:221:6 1208:LO:1:221:6 1223:LO:1:221:6 1238:LO:1:221:6 1253:LO:1:221:6 1268:LO:1:221:6',
    '1283:LO:1:221:6 1303:LO:1:221:6 1325:LO:1:221:6 1343:LO:1:221:6 1366:LO:1:221:6 350:LO:1:221:6',
    '372:LO:1:221:6 393:LO:1:221:6 410:LO:1:221:6 423:LO:1:221:6 440:LO:1:221:6 453:LO:1:221:6 468:LO:1:221:6',
    '485:LO:1:221:6 499:LO:1:221:6 514:LO:1:221:6 529:LO:1:221:6 549:LO:1:221:6 569:LO:1:221:6 584:LO:1:221:6',
    '598:LO:1:221:6 617:LO:1:221:6 635:LO:1:221:6 650:LO:1:221:6 665:LO:1:221:6 680:LO:1:221:6 695:LO:1:221:6',
    '710:LO:1:221:6 725:LO:1:221:6 740:LO:1:221:6 755:LO:1:221:6 770:LO:1:221:6 785:LO:1:221:6 800:LO:1:221:6',
    '815:LO:1:221:6 830:LO:1:221:6 845:LO:1:221:6 860:LO:1:221:6 875:LO:1:221:6 890:LO:1:221:6 905:LO:1:221:6',
    '920:LO:1:221:6 935:LO:1:221:6 950:LO:1:221:6 967:LO:1:221:6 982:LO:1:221:6 997:LO:1:221:6 1012:LO:1:221:6',
    '1028:LO:1:221:6 1043:LO:1:221:6 1060:LO:1:221:6 1073:LO:1:221:6 1090:LO:1:221:6',
  ].join(' '),
  24: [
    '1112:HR:4:281:9:44 1127:KR:22:287-ocean:6:28 1142:HR:4:281:9:46 1157:KR:22:287-ocean:6:30 1172:HR:4:281:9:48',
    '1187:KR:22:287-ocean:6:32 1202:HR:42:281:9:50 1232:HR:4:281:9:52 1262:HR:42:281:9:54 1292:HR:4:281:9:56',
    '1323:KR:22:287-ocean:6:36 1331:HR:4:281:9:58 1384:HR:4:281:9:60 376:KR:22:287-ocean:6:2',
    '434:KR:22:287-ocean:6:4 458:HR:4:281:9:2 483:KR:22:287-ocean:6:6 495:RY:22:287-ocean:6 507:HR:4:281:9:4',
    '541:HR:4:281:9:6 555:KR:22:287-ocean:6:8 573:HR:4:281:9:8 587:KR:22:287-ocean:6:10 602:HR:4:281:9:10',
    '632:HR:4:281:9:12 647:KR:4:287-ocean:6:12 662:HR:4:281:9:14 692:HR:4:281:9:16 707:KR:22:287-ocean:6:14',
    '722:HR:4:281:9:18 752:HR:4:281:9:20 767:KR:22:287-ocean:6:16 782:HR:4:281:9:22 812:HR:4:281:9:24',
    '842:HR:4:281:9:26 872:HR:4:281:9:28 887:KR:22:287-ocean:6:20 902:HR:4:281:9:30 932:HR:4:281:9:32',
    '947:KR:22:287-ocean:6:22 962:HR:4:281:9:34 992:HR:4:281:9:36 1007:KR:22:287-ocean:6:24 1022:HR:4:281:9:38',
    '1052:HR:4:281:9:40 1067:KR:22:287-ocean:6:26 1082:HR:4:281:9:42',
  ].join(' '),
}

function boardingSpec(track: number, stock: StockId, cars: number, kind: ServiceKind): ['' | '○' | '△' | '↑', number] {
  if (kind === 'express') return ['', 1]
  if (stock === '323' || stock === '321') return ['○', 1]
  if (track === 1 || track === 2) return ['△', 1]
  if (track === 22 || track === 23) return ['△', cars <= 6 ? 3 : 1]
  if (track === 4 && stock === '223-6000') return ['↑', 3]
  if (track === 3 && stock === '223-6000') return ['↑', 3]
  if (cars <= 8) return ['△', 3]
  return ['△', 1]
}

function toRelSec(depMin: number) {
  const offsetMin = (((depMin - SIM_START_MIN) % 1440) + 1440) % 1440
  return offsetMin * 60 + DEPARTURE_SECOND
}

const TAKARAZUKA_DESTS = new Set(['宝塚', '新三田', '篠山口', '福知山'])

function tripColor(
  track: number,
  svcCode: string,
  destination: string,
  viaCode: string | undefined,
  stock: StockId,
  fallback: number,
) {
  if (svcCode === 'LO') {
    if (destination === '桜島') return 0x003d7c
    if (stock === '323') return 0xd62a20
    if (track === 22 || track === 23) return 0x476f8f
    if (track === 3 || (track === 6 && TAKARAZUKA_DESTS.has(destination))) return 0xd99b00
    return 0x0072bc
  }
  if (svcCode === 'SP' && viaCode === 'K') return 0x008fb8
  if (svcCode === 'RR' && track === 4) return 0xd97d00
  if (svcCode === 'KK' && track === 2) return 0xd62a20
  return fallback
}

function decodeTrack(track: number, raw: string): readonly ScheduledTrip[] {
  return raw
    .split(' ')
    .filter(Boolean)
    .map((entry, idx) => {
      const [minStr, svcCode, destStr, stockStr, carsStr, numStr, viaCode] = entry.split(':')
      const depMin = Number(minStr)
      const def = SERVICES[svcCode]
      const [destination, english] = JR_DESTS[Number(destStr)]
      const stock = stockStr as StockId
      const cars = Number(carsStr)
      const num = numStr ? Number(numStr) : 0
      const trainName = def.name ? (num ? def.name + num + '号' : def.name) : ''
      const trainNameEn = def.nameEn ? (num ? def.nameEn + ' ' + num : def.nameEn) : ''
      const [boardingMark, boardingFirst] = boardingSpec(track, stock, cars, def.kind)
      const color = tripColor(track, svcCode, destination, viaCode, stock, def.color)
      return {
        id: `${track}-${idx}-${depMin}`,
        track,
        depMin,
        relSec: toRelSec(depMin),
        kind: def.kind,
        service: def.service,
        serviceEn: def.serviceEn,
        trainName,
        trainNameEn,
        destination,
        english,
        via: viaCode === 'K' ? '湖西経由' : '',
        viaEn: viaCode === 'K' ? 'via Kosei' : '',
        stock,
        cars,
        color,
        boardingMark,
        boardingFirst,
      }
    })
    .sort((a, b) => a.relSec - b.relSec)
}

export const jrTimetable: ReadonlyMap<number, readonly ScheduledTrip[]> = new Map(
  Object.entries(JR_RAW).map(([n, raw]) => [Number(n), decodeTrack(Number(n), raw)]),
)

export const jrVariants: ReadonlyMap<number, readonly ConsistVariant[]> = new Map(
  [...jrTimetable.entries()].map(([n, list]) => {
    const seen = new Map<string, ConsistVariant>()
    for (const trip of list) {
      const key = trip.stock + ':' + trip.cars
      if (!seen.has(key)) seen.set(key, { key, stock: trip.stock, cars: trip.cars })
    }
    return [n, [...seen.values()]]
  }),
)

export type ScheduledOccurrence = {
  readonly trip: ScheduledTrip
  readonly departure: number
}

// Binary search for the first trip in a 24h sorted schedule with relSec > tMod.
function upperBound(list: readonly ScheduledTrip[], tMod: number) {
  let lo = 0,
    hi = list.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (list[mid].relSec <= tMod) lo = mid + 1
    else hi = mid
  }
  return lo
}

// Returns the previous (<= time) and next (> time) real scheduled departures
// on a JR Osaka track, wrapping seamlessly across the 24-hour weekday cycle.
export function surroundingDepartures(
  trackNumber: number,
  time: number,
): { prev: ScheduledOccurrence; next: ScheduledOccurrence } {
  const list = jrTimetable.get(trackNumber)!
  const day = Math.floor(time / DAY_SEC)
  const mod = time - day * DAY_SEC
  const idx = upperBound(list, mod)
  const next =
    idx < list.length
      ? { trip: list[idx], departure: day * DAY_SEC + list[idx].relSec }
      : { trip: list[0], departure: (day + 1) * DAY_SEC + list[0].relSec }
  const prev =
    idx > 0
      ? { trip: list[idx - 1], departure: day * DAY_SEC + list[idx - 1].relSec }
      : { trip: list[list.length - 1], departure: (day - 1) * DAY_SEC + list[list.length - 1].relSec }
  return { prev, next }
}

export function nextDepartures(trackNumber: number, time: number, count: number): ScheduledOccurrence[] {
  const list = jrTimetable.get(trackNumber)!
  const day = Math.floor(time / DAY_SEC)
  const mod = time - day * DAY_SEC
  const start = upperBound(list, mod)
  const out: ScheduledOccurrence[] = []
  for (let i = 0; i < count; i++) {
    const k = start + i
    const cycle = Math.floor(k / list.length)
    const trip = list[k % list.length]
    out.push({ trip, departure: (day + cycle) * DAY_SEC + trip.relSec })
  }
  return out
}

// Official Hankyu Osaka-Umeda weekday timetable (2025-02-22 revision, active 2026-12-15)
// Line 0: Kobe Line (7–9), Line 1: Takarazuka Line (4–6), Line 2: Kyoto Line (1–3)
const HANKYU_TYPES = ["快速","急行","普通","準急","準特急","特急","直通特急","通勤急行","通勤特急"] as const
const HANKYU_DESTS = ["京都河原町","北千里","宝塚","川西能勢口","新開地","日生中央","桂","正雀","池田","神戸三宮","茨木市","西宮北口","豊中","雲雀丘花屋敷","高槻市","高速神戸"] as const
const HANKYU_RAW: readonly string[] = [
  [
    '1100:4:4:9 1103:2:11:7 1107:0:9:8 1110:4:4:9 1113:2:11:7 1117:0:9:8 1120:4:4:9 1123:2:11:7 1127:0:9:8',
    '1130:4:4:9 1133:2:11:7 1137:0:9:8 1140:4:4:9 1143:2:11:7 1147:0:9:8 1150:4:4:9 1153:2:11:7 1157:0:9:8',
    '1160:4:4:9 1163:2:11:7 1167:0:9:8 1170:4:4:9 1173:2:11:7 1177:0:9:8 1180:4:4:9 1183:2:11:7 1187:0:9:8',
    '1190:4:4:9 1193:2:11:7 1197:0:9:8 1200:4:4:9 1203:2:11:7 1207:0:9:8 1210:4:15:9 1213:2:11:7 1217:0:4:8',
    '1220:4:4:9 1223:2:11:7 1227:0:9:8 1230:4:15:9 1233:2:11:7 1237:0:9:8 1240:4:4:9 1243:2:11:7 1247:0:9:8',
    '1250:4:4:9 1253:2:11:7 1257:0:9:8 1260:4:4:9 1264:2:9:7 1267:2:11:7 1272:4:4:9 1276:2:9:7 1279:2:11:7',
    '1284:4:4:9 1289:2:9:7 1296:4:15:9 1301:2:9:7 1308:4:4:9 1313:2:9:7 1320:4:4:9 1325:2:9:7 1332:4:15:9',
    '1337:2:9:7 1344:4:4:9 1349:2:9:7 1356:4:4:9 1361:2:9:7 1368:4:4:9 1373:2:4:7 1380:4:4:9 1385:2:9:7',
    '1395:4:4:9 1400:2:11:7 1410:1:9:8 1415:2:11:7 1425:1:9:8 1430:2:11:7 0:2:11:7 10:2:11:7 300:2:4:7 320:2:15:7',
    '340:2:4:7 360:2:9:7 369:8:4:9 377:2:4:7 384:8:4:9 393:2:4:7 399:8:4:9 407:2:9:7 414:8:4:9 415:2:9:7',
    '422:2:9:7 425:8:4:9 430:2:9:7 433:8:15:9 437:2:9:7 441:8:4:9 445:2:9:7 447:8:15:9 450:5:4:9 453:2:15:7',
    '456:1:11:8 458:5:4:9 461:2:9:7 466:8:4:9 469:2:9:7 472:1:11:8 474:5:4:9 477:2:9:7 480:1:11:8 482:5:15:9',
    '485:2:9:7 487:1:11:8 489:5:4:9 492:2:4:7 495:1:11:8 497:5:4:9 500:2:9:7 503:1:11:8 505:5:15:9 508:2:9:7',
    '510:1:11:8 512:5:15:9 515:2:9:7 517:1:11:8 520:5:4:9 523:2:15:7 525:1:11:8 527:5:4:9 530:2:9:7 533:1:11:8',
    '535:5:4:9 538:2:9:7 540:1:11:8 542:5:15:9 545:2:15:7 548:1:11:8 550:5:4:9 553:2:11:7 557:1:9:8 560:5:4:9',
    '563:2:9:7 570:5:4:9 573:2:9:7 580:5:4:9 582:2:9:7 590:5:4:9 593:2:9:7 600:5:4:9 601:2:9:7 610:5:4:9',
    '611:2:9:7 620:5:4:9 621:2:9:7 630:5:4:9 631:2:9:7 640:5:4:9 641:2:9:7 650:5:4:9 651:2:9:7 660:5:4:9',
    '661:2:9:7 670:5:4:9 671:2:9:7 680:5:4:9 681:2:9:7 690:5:4:9 691:2:9:7 700:5:4:9 701:2:9:7 710:5:4:9',
    '711:2:9:7 720:5:4:9 721:2:9:7 730:5:4:9 731:2:9:7 740:5:4:9 741:2:9:7 750:5:4:9 751:2:9:7 760:5:4:9',
    '761:2:9:7 770:5:4:9 771:2:9:7 780:5:4:9 781:2:9:7 790:5:4:9 791:2:9:7 800:5:4:9 801:2:9:7 810:5:4:9',
    '811:2:9:7 820:5:4:9 821:2:9:7 830:5:4:9 831:2:9:7 840:5:4:9 841:2:9:7 850:5:4:9 851:2:9:7 860:5:4:9',
    '861:2:9:7 870:5:4:9 871:2:9:7 880:5:4:9 881:2:9:7 890:5:4:9 891:2:9:7 900:5:4:9 901:2:9:7 910:5:4:9',
    '911:2:9:7 920:5:4:9 921:2:9:7 930:5:4:9 931:2:9:7 940:5:4:9 941:2:9:7 950:5:4:9 951:2:9:7 960:5:4:9',
    '961:2:9:7 970:5:4:9 971:2:9:7 980:5:4:9 981:2:9:7 990:5:4:9 991:2:9:7 1000:5:4:9 1001:2:9:7 1010:5:4:9',
    '1011:2:9:7 1020:5:4:9 1021:2:9:7 1030:5:4:9 1031:2:9:7 1035:2:11:7 1040:5:4:9 1041:2:9:7 1045:2:11:7',
    '1050:4:4:9 1053:2:11:7 1057:0:9:8 1060:4:4:9 1063:2:11:7 1067:0:9:8 1070:4:15:9 1073:2:11:7 1077:0:9:8',
    '1080:4:4:9 1083:2:11:7 1087:0:9:8 1090:4:15:9 1093:2:11:7 1097:0:9:8',
  ].join(' '),
  [
    '1100:6:5:4 1103:7:2:5 1104:2:3:6 1110:1:13:4 1113:7:2:5 1114:2:3:6 1120:6:5:4 1123:7:2:5 1124:2:3:6',
    '1130:1:13:4 1133:7:2:5 1134:2:3:6 1140:6:5:4 1143:7:2:5 1144:2:3:6 1150:1:13:4 1153:7:2:5 1154:2:3:6',
    '1160:6:5:4 1163:7:2:5 1164:2:13:6 1170:1:13:4 1173:7:2:5 1174:2:13:6 1180:6:5:4 1183:7:2:5 1184:2:13:6',
    '1190:1:13:4 1193:7:2:5 1194:2:13:6 1200:6:5:4 1203:7:2:5 1204:2:13:6 1210:1:2:4 1211:2:8:6 1214:2:13:6',
    '1220:1:2:4 1221:2:13:6 1230:1:2:4 1231:2:13:6 1240:1:2:4 1241:2:13:6 1250:1:2:4 1251:2:13:6 1260:1:2:4',
    '1261:2:13:6 1272:1:2:4 1273:2:13:6 1284:1:2:4 1285:2:13:6 1296:1:2:4 1297:2:13:6 1308:1:2:4 1309:2:13:6',
    '1320:1:2:4 1321:2:13:6 1332:1:2:4 1333:2:13:6 1344:1:2:4 1345:2:13:6 1356:1:2:4 1357:2:13:6 1368:1:2:4',
    '1369:2:13:6 1380:1:2:4 1381:2:13:6 1390:2:13:6 1395:1:2:4 1400:2:13:6 1410:1:2:4 1415:2:13:6 1425:1:2:4',
    '1430:2:13:6 0:2:13:6 10:2:13:6 300:2:2:6 320:2:2:6 340:2:2:6 360:2:2:6 373:2:2:6 384:2:8:6 390:1:2:4',
    '392:2:2:6 399:2:13:6 405:1:2:4 407:2:8:6 414:1:2:4 416:2:8:6 419:2:13:6 423:1:2:4 426:2:12:6 430:1:2:4',
    '434:2:8:6 439:1:2:4 441:2:13:6 444:2:12:6 448:1:2:4 453:2:8:6 457:1:2:4 458:2:13:6 462:2:12:6 465:1:2:4',
    '469:2:13:6 473:1:2:4 474:2:8:6 477:2:13:6 481:1:2:4 486:2:13:6 490:1:2:4 491:2:3:6 494:2:13:6 498:1:2:4',
    '502:2:13:6 506:1:2:4 508:2:13:6 511:2:13:6 515:1:2:4 519:2:13:6 523:1:2:4 524:2:13:6 528:2:3:6 532:1:2:4',
    '536:2:13:6 540:1:2:4 541:2:13:6 545:2:13:6 550:1:2:4 551:2:13:6 560:1:2:4 561:2:13:6 570:1:2:4 571:2:13:6',
    '580:1:2:4 581:2:13:6 590:1:2:4 591:2:13:6 600:1:2:4 601:2:13:6 610:1:2:4 611:2:13:6 620:1:2:4 621:2:13:6',
    '630:1:2:4 631:2:13:6 640:1:2:4 641:2:13:6 650:1:2:4 651:2:13:6 660:1:2:4 661:2:13:6 670:1:2:4 671:2:13:6',
    '680:1:2:4 681:2:13:6 690:1:2:4 691:2:13:6 700:1:2:4 701:2:13:6 710:1:2:4 711:2:13:6 720:1:2:4 721:2:13:6',
    '730:1:2:4 731:2:13:6 740:1:2:4 741:2:13:6 750:1:2:4 751:2:13:6 760:1:2:4 761:2:13:6 770:1:2:4 771:2:13:6',
    '780:1:2:4 781:2:13:6 790:1:2:4 791:2:13:6 800:1:2:4 801:2:13:6 810:1:2:4 811:2:13:6 820:1:2:4 821:2:13:6',
    '830:1:2:4 831:2:13:6 840:1:2:4 841:2:13:6 850:1:2:4 851:2:13:6 860:1:2:4 861:2:13:6 870:1:2:4 871:2:13:6',
    '880:1:2:4 881:2:13:6 890:1:2:4 891:2:13:6 900:1:2:4 901:2:13:6 910:1:2:4 911:2:13:6 920:1:2:4 921:2:13:6',
    '930:1:2:4 931:2:13:6 940:1:2:4 941:2:13:6 950:1:2:4 951:2:13:6 960:1:2:4 961:2:13:6 970:1:2:4 971:2:13:6',
    '980:1:2:4 981:2:13:6 990:1:2:4 991:2:13:6 1000:1:2:4 1001:2:13:6 1010:1:2:4 1011:2:13:6 1020:1:2:4',
    '1021:2:13:6 1030:1:2:4 1031:2:13:6 1040:1:2:4 1041:2:13:6 1050:1:2:4 1051:2:3:6 1060:1:2:4 1061:2:13:6',
    '1064:2:3:6 1070:1:2:4 1073:7:2:5 1074:2:3:6 1080:6:5:4 1083:7:2:5 1084:2:3:6 1090:1:13:4 1093:7:2:5',
    '1094:2:3:6',
  ].join(' '),
  [
    '1100:4:0:1 1103:3:0:3 1105:2:14:2 1110:4:0:1 1112:2:1:3 1115:2:14:2 1120:4:0:1 1123:3:0:3 1125:2:14:2',
    '1130:4:0:1 1132:2:1:3 1135:2:0:2 1140:4:0:1 1143:3:0:3 1145:2:14:2 1150:4:0:1 1152:2:1:3 1155:2:14:2',
    '1160:4:0:1 1163:3:0:3 1165:2:14:2 1170:4:0:1 1172:2:1:3 1175:2:14:2 1180:4:0:1 1183:3:0:3 1185:2:14:2',
    '1190:4:0:1 1192:2:1:3 1195:2:14:2 1200:4:0:1 1203:3:0:3 1205:2:14:2 1210:4:0:1 1213:3:0:3 1215:2:1:3',
    '1220:4:0:1 1223:3:0:3 1225:2:14:2 1230:4:0:1 1233:3:0:3 1235:2:1:3 1240:4:0:1 1243:3:0:3 1245:2:0:2',
    '1250:4:0:1 1252:2:0:2 1255:2:1:3 1260:4:0:1 1262:2:0:2 1267:3:0:3 1272:4:0:1 1275:2:0:2 1280:2:10:2',
    '1284:4:0:1 1286:2:1:3 1292:2:7:2 1294:3:0:3 1299:4:0:1 1301:2:0:2 1309:4:0:1 1311:2:0:2 1320:4:0:1',
    '1323:2:1:3 1332:4:0:1 1334:2:0:2 1344:4:0:1 1347:2:0:2 1356:4:0:1 1359:2:0:2 1368:4:0:1 1370:2:6:2',
    '1380:4:0:1 1383:2:14:2 1390:2:6:2 1395:1:0:3 1405:2:6:2 1410:1:0:3 1420:2:6:2 1425:1:0:3 1430:2:14:2',
    '0:2:14:2 10:2:7:2 300:2:0:2 320:2:0:2 340:2:0:2 360:4:0:1 362:2:0:2 374:4:0:1 378:2:0:2 385:2:1:3 389:4:0:1',
    '391:2:0:2 398:4:0:1 400:2:0:2 404:2:1:3 408:4:0:1 411:2:0:2 415:2:1:3 419:4:0:1 422:2:0:2 429:4:0:1',
    '431:2:0:2 436:2:1:3 440:4:0:1 442:2:0:2 446:4:0:1 449:3:0:3 451:2:1:3 455:4:0:1 457:2:14:2 460:2:0:2',
    '464:4:0:1 467:3:0:3 469:2:1:3 473:8:0:1 476:2:7:2 478:2:0:2 482:4:0:1 486:3:0:3 488:2:1:3 492:8:0:1',
    '496:2:14:2 500:4:0:1 504:3:0:3 506:2:1:3 510:8:0:1 514:2:14:2 518:4:0:1 522:3:0:3 525:2:1:3 529:5:0:1',
    '532:2:14:2 535:3:0:3 539:5:0:1 542:2:1:3 545:3:0:3 548:5:0:1 551:2:14:2 554:3:0:3 558:5:0:1 563:2:1:3',
    '566:3:0:3 570:5:0:1 572:2:14:2 576:3:0:3 580:5:0:1 582:2:1:3 586:3:0:3 590:5:0:1 592:2:14:2 595:3:0:3',
    '600:5:0:1 602:2:1:3 606:3:0:3 610:5:0:1 612:2:14:2 616:3:0:3 620:5:0:1 622:2:1:3 626:3:0:3 630:5:0:1',
    '632:2:14:2 636:3:0:3 640:5:0:1 642:2:1:3 646:3:0:3 650:5:0:1 652:2:14:2 655:3:0:3 660:5:0:1 662:2:1:3',
    '666:3:0:3 670:5:0:1 672:2:14:2 676:3:0:3 680:5:0:1 682:2:1:3 686:3:0:3 690:5:0:1 692:2:14:2 696:3:0:3',
    '700:5:0:1 702:2:1:3 706:3:0:3 710:5:0:1 712:2:14:2 716:3:0:3 720:5:0:1 722:2:1:3 725:3:0:3 730:5:0:1',
    '732:2:14:2 735:3:0:3 740:5:0:1 742:2:1:3 746:3:0:3 750:5:0:1 752:2:14:2 756:3:0:3 760:5:0:1 762:2:1:3',
    '766:3:0:3 770:5:0:1 772:2:14:2 776:3:0:3 780:5:0:1 782:2:1:3 786:3:0:3 790:5:0:1 792:2:14:2 796:3:0:3',
    '800:5:0:1 802:2:1:3 806:3:0:3 810:5:0:1 812:2:14:2 816:3:0:3 820:5:0:1 822:2:1:3 826:3:0:3 830:5:0:1',
    '832:2:14:2 836:3:0:3 840:5:0:1 842:2:1:3 846:3:0:3 850:5:0:1 852:2:14:2 856:3:0:3 860:5:0:1 862:2:1:3',
    '866:3:0:3 870:5:0:1 872:2:14:2 876:3:0:3 880:5:0:1 882:2:1:3 886:3:0:3 890:5:0:1 892:2:14:2 896:3:0:3',
    '900:5:0:1 902:2:1:3 906:3:0:3 910:5:0:1 912:2:14:2 916:3:0:3 920:5:0:1 922:2:1:3 925:3:0:3 930:5:0:1',
    '932:2:14:2 935:3:0:3 940:5:0:1 942:2:1:3 946:3:0:3 950:5:0:1 952:2:14:2 956:3:0:3 960:5:0:1 962:2:1:3',
    '966:3:0:3 970:5:0:1 972:2:0:2 976:3:0:3 980:5:0:1 982:2:1:3 985:3:0:3 990:5:0:1 992:2:0:2 995:3:0:3',
    '1000:5:0:1 1002:2:1:3 1005:2:14:2 1010:4:0:1 1013:3:0:3 1015:2:14:2 1020:4:0:1 1023:3:0:3 1025:2:1:3',
    '1030:4:0:1 1032:3:0:3 1035:2:0:2 1040:4:0:1 1043:3:0:3 1045:2:1:3 1050:4:0:1 1053:3:0:3 1055:2:14:2',
    '1060:4:0:1 1063:3:0:3 1065:2:14:2 1070:4:0:1 1072:2:1:3 1075:2:14:2 1080:4:0:1 1083:3:0:3 1085:2:14:2',
    '1090:4:0:1 1092:2:1:3 1095:2:14:2',
  ].join(' '),
]

export const hankyuTimetable: readonly (readonly HankyuTrip[])[] = HANKYU_RAW.map((raw) =>
  raw
    .split(' ')
    .filter(Boolean)
    .map((entry) => {
      const [mStr, tStr, dStr, trkStr] = entry.split(':')
      const depMin = Number(mStr)
      return {
        depMin,
        relSec: toRelSec(depMin),
        type: HANKYU_TYPES[Number(tStr)],
        destination: HANKYU_DESTS[Number(dStr)],
        track: Number(trkStr),
      }
    })
    .sort((a, b) => a.relSec - b.relSec),
)

export function nextHankyuDepartures(line: number, time: number, count = 3) {
  const list = hankyuTimetable[line]
  const day = Math.floor(time / DAY_SEC)
  const mod = time - day * DAY_SEC
  let lo = 0,
    hi = list.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (list[mid].relSec <= mod) lo = mid + 1
    else hi = mid
  }
  const out: { type: string; destination: string; track: number; time: number }[] = []
  for (let i = 0; i < count; i++) {
    const k = lo + i
    const cycle = Math.floor(k / list.length)
    const trip = list[k % list.length]
    out.push({
      type: trip.type,
      destination: trip.destination,
      track: trip.track,
      time: (day + cycle) * DAY_SEC + trip.relSec,
    })
  }
  return out
}
