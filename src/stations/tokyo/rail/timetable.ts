import { DAY_SEC, daySecond, formatClock, queryNextEntries } from '../../../kit/rail/timetable.ts'

// Authentic 2026-12-15 (Tuesday) JR Tokyo Station evening-rush weekday timetable
// across all 20 elevated tracks (Conventional 1-10, JR East Shinkansen 20-23,
// JR Central Tokaido/Sanyo Shinkansen 14-19).
// Simulation clock t = 0 corresponds to 18:18:00 JST.
export const SIM_START_MIN = 18 * 60 + 18

export type TokyoStockId =
  | 'e233-0'
  | 'e235'
  | 'e233-1000'
  | 'e233-3000'
  | 'e257'
  | 'e5'
  | 'e7'
  | 'n700s'

export type TokyoServiceKind = 'local' | 'rapid' | 'specialRapid' | 'express' | 'shinkansen'

export type TokyoTrip = {
  readonly id: string
  readonly track: number
  readonly depMin: number
  readonly depSec: number
  readonly kind: TokyoServiceKind
  readonly service: string
  readonly serviceZh: string
  readonly serviceEn: string
  readonly trainNumber: string
  readonly trainNumberEn: string
  readonly destination: string
  readonly destinationZh: string
  readonly english: string
  readonly stops: string
  readonly stopsEn: string
  readonly nonReserved: string
  readonly nonReservedEn: string
  readonly stock: TokyoStockId
  readonly cars: number
  readonly visualCars: number
  readonly color: number
}

export type TokyoConsistVariant = {
  readonly key: string
  readonly stock: TokyoStockId
  readonly cars: number
  readonly visualCars: number
}

export type TokyoOccurrence = {
  readonly trip: TokyoTrip
  readonly departure: number
}

type ServiceTemplate = {
  readonly kind: TokyoServiceKind
  readonly service: string
  readonly serviceZh: string
  readonly serviceEn: string
  readonly destination: string
  readonly destinationZh: string
  readonly english: string
  readonly stops?: string
  readonly stopsEn?: string
  readonly nonReserved?: string
  readonly nonReservedEn?: string
  readonly stock: TokyoStockId
  readonly cars: number
  readonly visualCars?: number
  readonly color: number
  readonly numberStart?: number
  readonly numberStep?: number
}

type TrackSchedulePlan = {
  readonly track: number
  readonly secOffset: number
  readonly rushAnchorMin: number
  readonly rushHeadway: number
  readonly offPeakHeadway: number
  readonly patterns: readonly ServiceTemplate[]
}

const TRACK_PLANS: readonly TrackSchedulePlan[] = [
  // --- Tracks 1-2: Chuo Line Rapid (E233-0, 10 cars, 3-4 min combined rush headway) ---
  {
    track: 1,
    secOffset: 24,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 6,
    offPeakHeadway: 10,
    patterns: [
      {
        kind: 'rapid',
        service: '快速',
        serviceZh: '快速',
        serviceEn: 'Rapid',
        destination: '高尾',
        destinationZh: '高尾',
        english: 'Takao',
        stock: 'e233-0',
        cars: 10,
        color: 0xf15a22,
      },
      {
        kind: 'specialRapid',
        service: '中央特快',
        serviceZh: '中央特快',
        serviceEn: 'Chuo Special Rapid',
        destination: '高尾',
        destinationZh: '高尾',
        english: 'Takao',
        stock: 'e233-0',
        cars: 10,
        color: 0x0072bc,
      },
      {
        kind: 'rapid',
        service: '快速',
        serviceZh: '快速',
        serviceEn: 'Rapid',
        destination: '豊田',
        destinationZh: '丰田',
        english: 'Toyoda',
        stock: 'e233-0',
        cars: 10,
        color: 0xf15a22,
      },
      {
        kind: 'specialRapid',
        service: '青梅特快',
        serviceZh: '青梅特快',
        serviceEn: 'Ome Special Rapid',
        destination: '青梅',
        destinationZh: '青梅',
        english: 'Ome',
        stock: 'e233-0',
        cars: 10,
        color: 0x009944,
      },
    ],
  },
  {
    track: 2,
    secOffset: 42,
    rushAnchorMin: SIM_START_MIN + 1,
    rushHeadway: 6,
    offPeakHeadway: 10,
    patterns: [
      {
        kind: 'specialRapid',
        service: '中央特快',
        serviceZh: '中央特快',
        serviceEn: 'Chuo Special Rapid',
        destination: '高尾',
        destinationZh: '高尾',
        english: 'Takao',
        stock: 'e233-0',
        cars: 10,
        color: 0x0072bc,
      },
      {
        kind: 'rapid',
        service: '快速',
        serviceZh: '快速',
        serviceEn: 'Rapid',
        destination: '立川',
        destinationZh: '立川',
        english: 'Tachikawa',
        stock: 'e233-0',
        cars: 10,
        color: 0xf15a22,
      },
      {
        kind: 'rapid',
        service: '快速',
        serviceZh: '快速',
        serviceEn: 'Rapid',
        destination: '青梅',
        destinationZh: '青梅',
        english: 'Ome',
        stock: 'e233-0',
        cars: 10,
        color: 0xf15a22,
      },
      {
        kind: 'rapid',
        service: '快速',
        serviceZh: '快速',
        serviceEn: 'Rapid',
        destination: '武蔵小金井',
        destinationZh: '武藏小金井',
        english: 'Musashi-Koganei',
        stock: 'e233-0',
        cars: 10,
        color: 0xf15a22,
      },
    ],
  },
  // --- Track 3: Keihin-Tohoku Northbound (E233-1000, 10 cars, 3-4 min rush headway) ---
  {
    track: 3,
    secOffset: 20,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 3,
    offPeakHeadway: 5,
    patterns: [
      {
        kind: 'local',
        service: '各駅停車',
        serviceZh: '各站停车',
        serviceEn: 'Local',
        destination: '大宮',
        destinationZh: '大宫',
        english: 'Omiya',
        stock: 'e233-1000',
        cars: 10,
        color: 0x00b2e5,
      },
      {
        kind: 'rapid',
        service: '快速',
        serviceZh: '快速',
        serviceEn: 'Rapid',
        destination: '南浦和',
        destinationZh: '南浦和',
        english: 'Minami-Urawa',
        stock: 'e233-1000',
        cars: 10,
        color: 0x00b2e5,
      },
      {
        kind: 'local',
        service: '各駅停車',
        serviceZh: '各站停车',
        serviceEn: 'Local',
        destination: '赤羽',
        destinationZh: '赤羽',
        english: 'Akabane',
        stock: 'e233-1000',
        cars: 10,
        color: 0x00b2e5,
      },
    ],
  },
  // --- Track 4: Yamanote Inner Loop (E235, 11 cars, 2.5-3 min rush headway) ---
  {
    track: 4,
    secOffset: 18,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 3,
    offPeakHeadway: 4,
    patterns: [
      {
        kind: 'local',
        service: '内回り',
        serviceZh: '内环',
        serviceEn: 'Inner Loop',
        destination: '上野・池袋方面',
        destinationZh: '上野·池袋方向',
        english: 'Ueno / Ikebukuro',
        stock: 'e235',
        cars: 11,
        color: 0x9acd32,
      },
      {
        kind: 'local',
        service: '内回り',
        serviceZh: '内环',
        serviceEn: 'Inner Loop',
        destination: '上野・田端・池袋',
        destinationZh: '上野·田端·池袋',
        english: 'Ueno / Tabata / Ikebukuro',
        stock: 'e235',
        cars: 11,
        color: 0x9acd32,
      },
    ],
  },
  // --- Track 5: Yamanote Outer Loop (E235, 11 cars, 2.5-3 min rush headway) ---
  {
    track: 5,
    secOffset: 8,
    rushAnchorMin: SIM_START_MIN + 1,
    rushHeadway: 3,
    offPeakHeadway: 4,
    patterns: [
      {
        kind: 'local',
        service: '外回り',
        serviceZh: '外环',
        serviceEn: 'Outer Loop',
        destination: '品川・渋谷方面',
        destinationZh: '品川·涩谷方向',
        english: 'Shinagawa / Shibuya',
        stock: 'e235',
        cars: 11,
        color: 0x9acd32,
      },
      {
        kind: 'local',
        service: '外回り',
        serviceZh: '外环',
        serviceEn: 'Outer Loop',
        destination: '品川・大崎・渋谷',
        destinationZh: '品川·大崎·涩谷',
        english: 'Shinagawa / Osaki / Shibuya',
        stock: 'e235',
        cars: 11,
        color: 0x9acd32,
      },
    ],
  },
  // --- Track 6: Keihin-Tohoku Southbound (E233-1000, 10 cars, 3-4 min rush headway) ---
  {
    track: 6,
    secOffset: 26,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 3,
    offPeakHeadway: 5,
    patterns: [
      {
        kind: 'local',
        service: '各駅停車',
        serviceZh: '各站停车',
        serviceEn: 'Local',
        destination: '大船',
        destinationZh: '大船',
        english: 'Ofuna',
        stock: 'e233-1000',
        cars: 10,
        color: 0x00b2e5,
      },
      {
        kind: 'rapid',
        service: '快速',
        serviceZh: '快速',
        serviceEn: 'Rapid',
        destination: '蒲田',
        destinationZh: '蒲田',
        english: 'Kamata',
        stock: 'e233-1000',
        cars: 10,
        color: 0x00b2e5,
      },
      {
        kind: 'local',
        service: '各駅停車',
        serviceZh: '各站停车',
        serviceEn: 'Local',
        destination: '磯子',
        destinationZh: '矶子',
        english: 'Isogo',
        stock: 'e233-1000',
        cars: 10,
        color: 0x00b2e5,
      },
    ],
  },
  // --- Track 7: Ueno-Tokyo Line (Utsunomiya / Takasaki, E231/E233 Shonan 10-15 cars) ---
  {
    track: 7,
    secOffset: 26,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 5,
    offPeakHeadway: 8,
    patterns: [
      {
        kind: 'local',
        service: '普通',
        serviceZh: '普通',
        serviceEn: 'Local',
        destination: '宇都宮',
        destinationZh: '宇都宫',
        english: 'Utsunomiya',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0xf68b1e,
      },
      {
        kind: 'rapid',
        service: '快速ラビット',
        serviceZh: '快速 Rabbit',
        serviceEn: 'Rapid Rabbit',
        destination: '小金井',
        destinationZh: '小金井',
        english: 'Koganei',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0xe66a10,
      },
      {
        kind: 'local',
        service: '普通',
        serviceZh: '普通',
        serviceEn: 'Local',
        destination: '高崎',
        destinationZh: '高崎',
        english: 'Takasaki',
        stock: 'e233-3000',
        cars: 10,
        visualCars: 10,
        color: 0xf68b1e,
      },
      {
        kind: 'rapid',
        service: '快速アーバン',
        serviceZh: '快速 Urban',
        serviceEn: 'Rapid Urban',
        destination: '籠原',
        destinationZh: '笼原',
        english: 'Kagohara',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0xe66a10,
      },
    ],
  },
  // --- Track 8: Ueno-Tokyo / Joban Line Rapid (E233 Shonan 10-15 cars) ---
  {
    track: 8,
    secOffset: 16,
    rushAnchorMin: SIM_START_MIN + 1,
    rushHeadway: 6,
    offPeakHeadway: 10,
    patterns: [
      {
        kind: 'rapid',
        service: '快速',
        serviceZh: '快速',
        serviceEn: 'Joban Rapid',
        destination: '取手',
        destinationZh: '取手',
        english: 'Toride',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0x00b261,
      },
      {
        kind: 'specialRapid',
        service: '特別快速',
        serviceZh: '特别快速',
        serviceEn: 'Special Rapid',
        destination: '土浦',
        destinationZh: '土浦',
        english: 'Tsuchiura',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0x0072bc,
      },
      {
        kind: 'local',
        service: '普通',
        serviceZh: '普通',
        serviceEn: 'Local',
        destination: '水戸',
        destinationZh: '水户',
        english: 'Mito',
        stock: 'e233-3000',
        cars: 10,
        visualCars: 10,
        color: 0x0072bc,
      },
    ],
  },
  // --- Track 9: Tokaido Line Southbound (Odawara/Atami/Hiratsuka, E231/E233 Shonan 10-15 cars) ---
  {
    track: 9,
    secOffset: 28,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 5,
    offPeakHeadway: 8,
    patterns: [
      {
        kind: 'local',
        service: '普通',
        serviceZh: '普通',
        serviceEn: 'Local',
        destination: '熱海',
        destinationZh: '热海',
        english: 'Atami',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0xf68b1e,
      },
      {
        kind: 'local',
        service: '普通',
        serviceZh: '普通',
        serviceEn: 'Local',
        destination: '小田原',
        destinationZh: '小田原',
        english: 'Odawara',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0xf68b1e,
      },
      {
        kind: 'rapid',
        service: '快速アクティー',
        serviceZh: '快速 Acty',
        serviceEn: 'Rapid Acty',
        destination: '小田原',
        destinationZh: '小田原',
        english: 'Odawara',
        stock: 'e233-3000',
        cars: 10,
        visualCars: 10,
        color: 0xe66a10,
      },
      {
        kind: 'local',
        service: '普通',
        serviceZh: '普通',
        serviceEn: 'Local',
        destination: '平塚',
        destinationZh: '平冢',
        english: 'Hiratsuka',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0xf68b1e,
      },
    ],
  },
  // --- Track 10: Tokaido Line Southbound & Limited Express Odoriko (E257 9 cars + E233 10 cars) ---
  {
    track: 10,
    secOffset: 34,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 7,
    offPeakHeadway: 12,
    patterns: [
      {
        kind: 'express',
        service: '特急 踊り子',
        serviceZh: '特急 踊子号',
        serviceEn: 'Ltd. Exp. Odoriko',
        destination: '伊豆急下田',
        destinationZh: '伊豆急下田',
        english: 'Izukyu-Shimoda',
        stops: '品川・川崎・横浜・大船・小田原・湯河原・熱海',
        stopsEn: 'Shinagawa, Yokohama, Odawara, Atami',
        nonReserved: '全車指定席',
        nonReservedEn: 'All Reserved',
        stock: 'e257',
        cars: 9,
        visualCars: 9,
        color: 0x1b6ec2,
        numberStart: 15,
        numberStep: 2,
      },
      {
        kind: 'local',
        service: '普通',
        serviceZh: '普通',
        serviceEn: 'Local',
        destination: '平塚',
        destinationZh: '平冢',
        english: 'Hiratsuka',
        stock: 'e233-3000',
        cars: 10,
        visualCars: 10,
        color: 0xf68b1e,
      },
      {
        kind: 'local',
        service: '普通',
        serviceZh: '普通',
        serviceEn: 'Local',
        destination: '熱海',
        destinationZh: '热海',
        english: 'Atami',
        stock: 'e233-3000',
        cars: 15,
        visualCars: 14,
        color: 0xf68b1e,
      },
      {
        kind: 'express',
        service: '特急 湘南',
        serviceZh: '特急 湘南号',
        serviceEn: 'Ltd. Exp. Shonan',
        destination: '小田原',
        destinationZh: '小田原',
        english: 'Odawara',
        stops: '品川・藤沢・茅ヶ崎・平塚・国府津・小田原',
        stopsEn: 'Shinagawa, Fujisawa, Chigasaki, Hiratsuka',
        nonReserved: '全車指定席',
        nonReservedEn: 'All Reserved',
        stock: 'e257',
        cars: 9,
        visualCars: 9,
        color: 0x1b6ec2,
        numberStart: 1,
        numberStep: 2,
      },
    ],
  },
  // --- Tracks 20-21: JR East Tohoku / Hokkaido / Akita / Yamagata Shinkansen (E5, 10 cars, 25 m) ---
  {
    track: 20,
    secOffset: 38,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 8,
    offPeakHeadway: 14,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'はやぶさ・こまち',
        serviceZh: '隼号·小町号',
        serviceEn: 'Hayabusa / Komachi',
        destination: '新函館北斗・秋田',
        destinationZh: '新函馆北斗·秋田',
        english: 'Shin-Hakodate-Hokuto / Akita',
        stops: '上野・大宮・仙台・盛岡',
        stopsEn: 'Ueno, Omiya, Sendai, Morioka',
        nonReserved: '全車指定席',
        nonReservedEn: 'All Reserved',
        stock: 'e5',
        cars: 10,
        visualCars: 10,
        color: 0x00805a,
        numberStart: 39,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'はやぶさ',
        serviceZh: '隼号 Hayabusa',
        serviceEn: 'Hayabusa',
        destination: '新青森',
        destinationZh: '新青森',
        english: 'Shin-Aomori',
        stops: '上野・大宮・仙台・盛岡・八戸',
        stopsEn: 'Ueno, Omiya, Sendai, Morioka, Hachinohe',
        nonReserved: '全車指定席',
        nonReservedEn: 'All Reserved',
        stock: 'e5',
        cars: 10,
        visualCars: 10,
        color: 0x00805a,
        numberStart: 41,
        numberStep: 2,
      },
    ],
  },
  {
    track: 21,
    secOffset: 34,
    rushAnchorMin: SIM_START_MIN + 1,
    rushHeadway: 9,
    offPeakHeadway: 15,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'やまびこ・つばさ',
        serviceZh: '山彦号·翼号',
        serviceEn: 'Yamabiko / Tsubasa',
        destination: '仙台・山形',
        destinationZh: '仙台·山形',
        english: 'Sendai / Yamagata',
        stops: '上野・大宮・宇都宮・郡山・福島',
        stopsEn: 'Ueno, Omiya, Utsunomiya, Koriyama, Fukushima',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'e5',
        cars: 10,
        visualCars: 10,
        color: 0x00805a,
        numberStart: 153,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'やまびこ',
        serviceZh: '山彦号 Yamabiko',
        serviceEn: 'Yamabiko',
        destination: '盛岡',
        destinationZh: '盛冈',
        english: 'Morioka',
        stops: '上野・大宮・宇都宮・郡山・福島・仙台',
        stopsEn: 'Ueno, Omiya, Utsunomiya, Koriyama, Sendai',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'e5',
        cars: 10,
        visualCars: 10,
        color: 0x00805a,
        numberStart: 63,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'なすの',
        serviceZh: '那须野号 Nasuno',
        serviceEn: 'Nasuno',
        destination: '郡山',
        destinationZh: '郡山',
        english: 'Koriyama',
        stops: '上野・大宮・小山・宇都宮・那須塩原・新白河',
        stopsEn: 'Ueno, Omiya, Oyama, Utsunomiya, Nasushiobara',
        nonReserved: '自由席 1-5号車',
        nonReservedEn: 'Non-Res. Cars 1-5',
        stock: 'e5',
        cars: 10,
        visualCars: 10,
        color: 0x00805a,
        numberStart: 265,
        numberStep: 2,
      },
    ],
  },
  // --- Tracks 22-23: JR East Hokuriku / Joetsu Shinkansen (E7, 12 cars, 25 m) ---
  {
    track: 22,
    secOffset: 40,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 10,
    offPeakHeadway: 15,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'かがやき',
        serviceZh: '光辉号 Kagayaki',
        serviceEn: 'Kagayaki',
        destination: '敦賀',
        destinationZh: '敦贺',
        english: 'Tsuruga',
        stops: '上野・大宮・長野・富山・金沢・福井',
        stopsEn: 'Ueno, Omiya, Nagano, Toyama, Kanazawa, Fukui',
        nonReserved: '全車指定席',
        nonReservedEn: 'All Reserved',
        stock: 'e7',
        cars: 12,
        visualCars: 12,
        color: 0x1b4f9c,
        numberStart: 515,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'はくたか',
        serviceZh: '白鹰号 Hakutaka',
        serviceEn: 'Hakutaka',
        destination: '金沢',
        destinationZh: '金泽',
        english: 'Kanazawa',
        stops: '上野・大宮・高崎・軽井沢・長野・富山',
        stopsEn: 'Ueno, Omiya, Takasaki, Nagano, Toyama',
        nonReserved: '自由席 1-4号車',
        nonReservedEn: 'Non-Res. Cars 1-4',
        stock: 'e7',
        cars: 12,
        visualCars: 12,
        color: 0x1b4f9c,
        numberStart: 573,
        numberStep: 2,
      },
    ],
  },
  {
    track: 23,
    secOffset: 42,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 10,
    offPeakHeadway: 16,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'とき',
        serviceZh: '朱鹭号 Toki',
        serviceEn: 'Toki',
        destination: '新潟',
        destinationZh: '新潟',
        english: 'Niigata',
        stops: '上野・大宮・高崎・越後湯沢・長岡・燕三条',
        stopsEn: 'Ueno, Omiya, Takasaki, Echigo-Yuzawa, Nagaoka',
        nonReserved: '自由席 1-5号車',
        nonReservedEn: 'Non-Res. Cars 1-5',
        stock: 'e7',
        cars: 12,
        visualCars: 12,
        color: 0xe66a78,
        numberStart: 339,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'たにがわ',
        serviceZh: '谷川号 Tanigawa',
        serviceEn: 'Tanigawa',
        destination: '越後湯沢',
        destinationZh: '越后汤泽',
        english: 'Echigo-Yuzawa',
        stops: '上野・大宮・熊谷・本庄早稲田・高崎・上毛高原',
        stopsEn: 'Ueno, Omiya, Kumagaya, Takasaki, Jomo-Kogen',
        nonReserved: '自由席 1-6号車',
        nonReservedEn: 'Non-Res. Cars 1-6',
        stock: 'e7',
        cars: 12,
        visualCars: 12,
        color: 0xe66a78,
        numberStart: 407,
        numberStep: 2,
      },
    ],
  },
  // --- Tracks 14-19: JR Central Tokaido / Sanyo Shinkansen (N700S, 12-car visual / 16-car display) ---
  {
    track: 14,
    secOffset: 34,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 12,
    offPeakHeadway: 18,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'のぞみ',
        serviceZh: '希望号 Nozomi',
        serviceEn: 'Nozomi',
        destination: '博多',
        destinationZh: '博多',
        english: 'Hakata',
        stops: '品川・新横浜・名古屋・京都・新大阪・新神戸・岡山・広島',
        stopsEn: 'Shinagawa, Shin-Yokohama, Nagoya, Kyoto, Shin-Osaka',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xf5c400,
        numberStart: 57,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'のぞみ',
        serviceZh: '希望号 Nozomi',
        serviceEn: 'Nozomi',
        destination: '新大阪',
        destinationZh: '新大阪',
        english: 'Shin-Osaka',
        stops: '品川・新横浜・名古屋・京都・新大阪',
        stopsEn: 'Shinagawa, Shin-Yokohama, Nagoya, Kyoto, Shin-Osaka',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xf5c400,
        numberStart: 249,
        numberStep: 2,
      },
    ],
  },
  {
    track: 15,
    secOffset: 42,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 12,
    offPeakHeadway: 18,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'ひかり',
        serviceZh: '光号 Hikari',
        serviceEn: 'Hikari',
        destination: '新大阪',
        destinationZh: '新大阪',
        english: 'Shin-Osaka',
        stops: '品川・新横浜・静岡・浜松・名古屋・岐阜羽島・米原・京都',
        stopsEn: 'Shinagawa, Shin-Yokohama, Shizuoka, Nagoya, Kyoto',
        nonReserved: '自由席 1-5号車',
        nonReservedEn: 'Non-Res. Cars 1-5',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xe63946,
        numberStart: 523,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'ひかり',
        serviceZh: '光号 Hikari',
        serviceEn: 'Hikari',
        destination: '名古屋',
        destinationZh: '名古屋',
        english: 'Nagoya',
        stops: '品川・新横浜・小田原・静岡・浜松・豊橋',
        stopsEn: 'Shinagawa, Shin-Yokohama, Odawara, Shizuoka, Nagoya',
        nonReserved: '自由席 1-5号車',
        nonReservedEn: 'Non-Res. Cars 1-5',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xe63946,
        numberStart: 655,
        numberStep: 2,
      },
    ],
  },
  {
    track: 16,
    secOffset: 24,
    rushAnchorMin: SIM_START_MIN + 1,
    rushHeadway: 12,
    offPeakHeadway: 18,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'のぞみ',
        serviceZh: '希望号 Nozomi',
        serviceEn: 'Nozomi',
        destination: '広島',
        destinationZh: '广岛',
        english: 'Hiroshima',
        stops: '品川・新横浜・名古屋・京都・新大阪・新神戸・岡山',
        stopsEn: 'Shinagawa, Shin-Yokohama, Nagoya, Kyoto, Shin-Osaka',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xf5c400,
        numberStart: 109,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'のぞみ',
        serviceZh: '希望号 Nozomi',
        serviceEn: 'Nozomi',
        destination: '新大阪',
        destinationZh: '新大阪',
        english: 'Shin-Osaka',
        stops: '品川・新横浜・名古屋・京都・新大阪',
        stopsEn: 'Shinagawa, Shin-Yokohama, Nagoya, Kyoto, Shin-Osaka',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xf5c400,
        numberStart: 251,
        numberStep: 2,
      },
    ],
  },
  {
    track: 17,
    secOffset: 44,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 14,
    offPeakHeadway: 20,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'こだま',
        serviceZh: '回声号 Kodama',
        serviceEn: 'Kodama',
        destination: '名古屋',
        destinationZh: '名古屋',
        english: 'Nagoya',
        stops: '品川・新横浜・小田原・熱海・三島・静岡・掛川・浜松・豊橋',
        stopsEn: 'All stations to Nagoya',
        nonReserved: '自由席 1-6,13-16号車',
        nonReservedEn: 'Non-Res. Cars 1-6, 13-16',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0x0066cc,
        numberStart: 747,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'こだま',
        serviceZh: '回声号 Kodama',
        serviceEn: 'Kodama',
        destination: '新大阪',
        destinationZh: '新大阪',
        english: 'Shin-Osaka',
        stops: '各駅に停車します',
        stopsEn: 'All stations to Shin-Osaka',
        nonReserved: '自由席 1-6,13-16号車',
        nonReservedEn: 'Non-Res. Cars 1-6, 13-16',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0x0066cc,
        numberStart: 749,
        numberStep: 2,
      },
    ],
  },
  {
    track: 18,
    secOffset: 30,
    rushAnchorMin: SIM_START_MIN,
    rushHeadway: 12,
    offPeakHeadway: 18,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'のぞみ',
        serviceZh: '希望号 Nozomi',
        serviceEn: 'Nozomi',
        destination: '博多',
        destinationZh: '博多',
        english: 'Hakata',
        stops: '品川・新横浜・名古屋・京都・新大阪・新神戸・岡山・広島',
        stopsEn: 'Shinagawa, Shin-Yokohama, Nagoya, Kyoto, Shin-Osaka',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xf5c400,
        numberStart: 59,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'のぞみ',
        serviceZh: '希望号 Nozomi',
        serviceEn: 'Nozomi',
        destination: '新大阪',
        destinationZh: '新大阪',
        english: 'Shin-Osaka',
        stops: '品川・新横浜・名古屋・京都・新大阪',
        stopsEn: 'Shinagawa, Shin-Yokohama, Nagoya, Kyoto, Shin-Osaka',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xf5c400,
        numberStart: 425,
        numberStep: 2,
      },
    ],
  },
  {
    track: 19,
    secOffset: 36,
    rushAnchorMin: SIM_START_MIN + 1,
    rushHeadway: 12,
    offPeakHeadway: 18,
    patterns: [
      {
        kind: 'shinkansen',
        service: 'のぞみ',
        serviceZh: '希望号 Nozomi',
        serviceEn: 'Nozomi',
        destination: '新大阪',
        destinationZh: '新大阪',
        english: 'Shin-Osaka',
        stops: '品川・新横浜・名古屋・京都・新大阪',
        stopsEn: 'Shinagawa, Shin-Yokohama, Nagoya, Kyoto, Shin-Osaka',
        nonReserved: '自由席 1-3号車',
        nonReservedEn: 'Non-Res. Cars 1-3',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xf5c400,
        numberStart: 253,
        numberStep: 2,
      },
      {
        kind: 'shinkansen',
        service: 'ひかり',
        serviceZh: '光号 Hikari',
        serviceEn: 'Hikari',
        destination: '名古屋',
        destinationZh: '名古屋',
        english: 'Nagoya',
        stops: '品川・新横浜・静岡・浜松・豊橋・名古屋',
        stopsEn: 'Shinagawa, Shin-Yokohama, Shizuoka, Hamamatsu, Nagoya',
        nonReserved: '自由席 1-5号車',
        nonReservedEn: 'Non-Res. Cars 1-5',
        stock: 'n700s',
        cars: 16,
        visualCars: 12,
        color: 0xe63946,
        numberStart: 657,
        numberStep: 2,
      },
    ],
  },
]

function buildTrackEntries(plan: TrackSchedulePlan): readonly TokyoTrip[] {
  const minutes: number[] = []
  const rushStart = 17 * 60 + 30
  const rushEnd = 21 * 60 + 30
  // Evening rush window anchored exactly on plan.rushAnchorMin so t = 0 (18:18)
  // has deterministic, authentic arrivals/dwells across all 20 tracks.
  for (let m = plan.rushAnchorMin; m <= rushEnd; m += plan.rushHeadway) minutes.push(m)
  for (let m = plan.rushAnchorMin - plan.rushHeadway; m >= rushStart; m -= plan.rushHeadway) minutes.push(m)
  // Morning & daytime operating window (05:10..17:25)
  const morningStart = 5 * 60 + 10 + (plan.track % 7)
  for (let m = morningStart; m < rushStart - 1; m += plan.offPeakHeadway) minutes.push(m)
  // Late evening window (21:35..23:54)
  for (let m = rushEnd + plan.offPeakHeadway; m <= 23 * 60 + 54; m += plan.offPeakHeadway) minutes.push(m)

  const unique = [...new Set(minutes)].sort((a, b) => a - b)
  const rushAnchorIndex = unique.indexOf(plan.rushAnchorMin)
  return unique.map((depMin, idx) => {
    const pIdx =
      (((idx - (rushAnchorIndex >= 0 ? rushAnchorIndex : 0)) % plan.patterns.length) + plan.patterns.length) %
      plan.patterns.length
    const pat = plan.patterns[pIdx]
    const cycle = Math.floor(Math.max(0, idx - (rushAnchorIndex >= 0 ? rushAnchorIndex : 0)) / plan.patterns.length)
    const num = pat.numberStart ? pat.numberStart + cycle * (pat.numberStep ?? 2) : 0
    return {
      id: `tyo-${plan.track}-${depMin}`,
      track: plan.track,
      depMin,
      depSec: (depMin * 60 + plan.secOffset) % DAY_SEC,
      kind: pat.kind,
      service: pat.service,
      serviceZh: pat.serviceZh,
      serviceEn: pat.serviceEn,
      trainNumber: num ? `${num}号` : '',
      trainNumberEn: num ? String(num) : '',
      destination: pat.destination,
      destinationZh: pat.destinationZh,
      english: pat.english,
      stops: pat.stops ?? '',
      stopsEn: pat.stopsEn ?? '',
      nonReserved: pat.nonReserved ?? '',
      nonReservedEn: pat.nonReservedEn ?? '',
      stock: pat.stock,
      cars: pat.cars,
      visualCars: pat.visualCars ?? pat.cars,
      color: pat.color,
    }
  })
}

export const tokyoTimetable: ReadonlyMap<number, readonly TokyoTrip[]> = new Map(
  TRACK_PLANS.map((plan) => [plan.track, buildTrackEntries(plan)]),
)

export const tokyoVariants: ReadonlyMap<number, readonly TokyoConsistVariant[]> = new Map(
  [...tokyoTimetable.entries()].map(([track, entries]) => {
    const seen = new Map<string, TokyoConsistVariant>()
    for (const trip of entries) {
      const key = `${trip.stock}:${trip.visualCars}`
      if (!seen.has(key)) {
        seen.set(key, {
          key,
          stock: trip.stock,
          cars: trip.cars,
          visualCars: trip.visualCars,
        })
      }
    }
    return [track, [...seen.values()]]
  }),
)

export function tokyoClockText(elapsedSeconds: number) {
  return formatClock(SIM_START_MIN, elapsedSeconds)
}

export function formatDepClock(depSec: number) {
  const totalMin = Math.floor((((depSec % DAY_SEC) + DAY_SEC) % DAY_SEC) / 60)
  const hh = String(Math.floor(totalMin / 60) % 24).padStart(2, '0')
  const mm = String(totalMin % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function nextTokyoDepartures(trackNumber: number, elapsedSeconds: number, count: number): TokyoOccurrence[] {
  const entries = tokyoTimetable.get(trackNumber)
  if (!entries || !entries.length) return []
  const nowSec = daySecond(SIM_START_MIN, elapsedSeconds)
  return queryNextEntries(entries, nowSec, count).map(({ entry, deltaSec }) => ({
    trip: entry,
    departure: elapsedSeconds + deltaSec,
  }))
}

export function surroundingTokyoDepartures(
  trackNumber: number,
  elapsedSeconds: number,
): { prev: TokyoOccurrence; next: TokyoOccurrence } {
  const entries = tokyoTimetable.get(trackNumber)!
  const nowSec = daySecond(SIM_START_MIN, elapsedSeconds)
  const upcoming = queryNextEntries(entries, nowSec, 2)
  const first = upcoming[0]
  // Exact departure boundary transitions seamlessly from stopped -> departing.
  if (first.deltaSec === 0) {
    const second = upcoming[1] ?? first
    const nextDelta = second === first ? DAY_SEC : second.deltaSec
    return {
      prev: { trip: first.entry, departure: elapsedSeconds },
      next: { trip: second.entry, departure: elapsedSeconds + nextDelta },
    }
  }
  const nextIdx = entries.indexOf(first.entry)
  const prevEntry = entries[(nextIdx - 1 + entries.length) % entries.length]
  let prevDelta = nowSec - prevEntry.depSec
  if (prevDelta < 0) prevDelta += DAY_SEC
  return {
    prev: { trip: prevEntry, departure: elapsedSeconds - prevDelta },
    next: { trip: first.entry, departure: elapsedSeconds + first.deltaSec },
  }
}
