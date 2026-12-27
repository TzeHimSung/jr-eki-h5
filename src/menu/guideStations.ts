import type { Localized } from '../i18n/index.ts'
import type { StationEntry } from '../stations/registry.ts'
import { STOPS } from './cityGuides.ts'
import { cityById, type AtlasId } from './japanMapData.ts'
import type { Point } from './mapCamera.ts'

export type MapStopStatus = 'enabled' | 'developing' | 'planned'

export interface MapStop {
  readonly id: string
  readonly cityId: AtlasId
  readonly name: Localized
  readonly japanese: string
  readonly area: Localized
  readonly point: Point
  readonly status: MapStopStatus
  readonly station?: StationEntry
}

type PlannedSpec = readonly [
  cityId: AtlasId,
  zh: string,
  en: string,
  japanese: string,
  areaZh: string,
  areaEn: string,
]

// Metadata for the 58 non-hub guide cities' core railway stations.
// Coordinates live in tools/menu-cities.json -> src/menu/cityGuides.ts (single
// source of truth) so every city dot matches its core station dot at 0 offset.
const PLANNED_SPECS: readonly PlannedSpec[] = [
  ['sapporo', '札幌站', 'Sapporo Station', '札幌駅', 'JR 函馆本线 · 千岁线', 'JR Hakodate / Chitose Lines'],
  ['aomori', '青森站', 'Aomori Station', '青森駅', 'JR 奥羽本线 · 津轻线', 'JR Ou / Tsugaru Lines'],
  ['morioka', '盛冈站', 'Morioka Station', '盛岡駅', '东北 / 秋田新干线 · JR 东北本线', 'Tohoku / Akita Shinkansen'],
  ['sendai', '仙台站', 'Sendai Station', '仙台駅', '东北新干线 · JR 东北本线', 'Tohoku Shinkansen · JR Main'],
  ['akita', '秋田站', 'Akita Station', '秋田駅', '秋田新干线 · JR 奥羽本线', 'Akita Shinkansen · JR Ou Line'],
  ['yamagata', '山形站', 'Yamagata Station', '山形駅', '山形新干线 · JR 奥羽本线', 'Yamagata Shinkansen · JR Ou Line'],
  ['fukushima', '福岛站', 'Fukushima Station', '福島駅', '东北 / 山形新干线 · JR 东北本线', 'Tohoku / Yamagata Shinkansen'],
  ['mito', '水户站', 'Mito Station', '水戸駅', 'JR 常磐线 · 水郡线', 'JR Joban / Suigun Lines'],
  ['utsunomiya', '宇都宫站', 'Utsunomiya Station', '宇都宮駅', '东北新干线 · JR 宇都宫线', 'Tohoku Shinkansen · JR Utsunomiya'],
  ['maebashi', '前桥站', 'Maebashi Station', '前橋駅', 'JR 两毛线', 'JR Ryomo Line'],
  ['saitama', '大宫站', 'Omiya Station', '大宮駅', '东北 / 上越 / 北陆新干线枢纽', 'Shinkansen · JR Omiya Hub'],
  ['chiba', '千叶站', 'Chiba Station', '千葉駅', 'JR 总武本线 · 外房 / 内房线', 'JR Sobu / Sotobo / Uchibo Lines'],
  ['yokohama', '横滨站', 'Yokohama Station', '横浜駅', 'JR 东海道线 · 横须贺线 · 京滨东北线', 'JR Tokaido / Yokosuka Lines'],
  ['niigata', '新泻站', 'Niigata Station', '新潟駅', '上越新干线 · JR 信越本线', 'Joetsu Shinkansen · JR Shinetsu'],
  ['toyama', '富山站', 'Toyama Station', '富山駅', '北陆新干线 · JR 高山本线', 'Hokuriku Shinkansen · JR Takayama'],
  ['kanazawa', '金泽站', 'Kanazawa Station', '金沢駅', '北陆新干线 · 鼓门广场', 'Hokuriku Shinkansen · Tsuzumi-mon'],
  ['fukui', '福井站', 'Fukui Station', '福井駅', '北陆新干线 · 越美北线', 'Hokuriku Shinkansen · Etsumi-Hoku'],
  ['kofu', '甲府站', 'Kofu Station', '甲府駅', 'JR 中央本线 · 身延线', 'JR Chuo / Minobu Lines'],
  ['nagano', '长野站', 'Nagano Station', '長野駅', '北陆新干线 · JR 信越本线', 'Hokuriku Shinkansen · JR Shinetsu'],
  ['gifu', '岐阜站', 'Gifu Station', '岐阜駅', 'JR 东海道本线 · 高山本线', 'JR Tokaido / Takayama Lines'],
  ['shizuoka', '静冈站', 'Shizuoka Station', '静岡駅', '东海道新干线 · JR 东海道本线', 'Tokaido Shinkansen · JR Main'],
  ['nagoya', '名古屋站', 'Nagoya Station', '名古屋駅', '东海道新干线 · JR 东海道 / 中央本线', 'Tokaido Shinkansen · JR Hub'],
  ['tsu', '津站', 'Tsu Station', '津駅', 'JR 纪势本线 · 近铁名古屋线', 'JR Kisei · Kintetsu Nagoya Line'],
  ['otsu', '大津站', 'Otsu Station', '大津駅', 'JR 琵琶湖线', 'JR Biwako Line'],
  ['kyoto', '京都站', 'Kyoto Station', '京都駅', '东海道新干线 · JR 东海道 / 奈良线', 'Tokaido Shinkansen · JR Kyoto Hub'],
  ['kobe', '三宫站', 'Sannomiya Station', '三ノ宮駅', 'JR 神户线 · 神户中心枢纽', 'JR Kobe Line · Central Kobe Hub'],
  ['nara', '奈良站', 'Nara Station', '奈良駅', 'JR 关西本线 · 奈良线', 'JR Kansai / Nara Lines'],
  ['wakayama', '和歌山站', 'Wakayama Station', '和歌山駅', 'JR 阪和线 · 纪势本线', 'JR Hanwa / Kisei Lines'],
  ['tottori', '鸟取站', 'Tottori Station', '鳥取駅', 'JR 山阴本线 · 因美线', 'JR San-in / Inbi Lines'],
  ['matsue', '松江站', 'Matsue Station', '松江駅', 'JR 山阴本线', 'JR San-in Main Line'],
  ['okayama', '冈山站', 'Okayama Station', '岡山駅', '山阳新干线 · 濑户大桥线', 'Sanyo Shinkansen · Seto-Ohashi'],
  ['hiroshima', '广岛站', 'Hiroshima Station', '広島駅', '山阳新干线 · JR 山阳本线', 'Sanyo Shinkansen · JR Sanyo Line'],
  ['yamaguchi', '山口站', 'Yamaguchi Station', '山口駅', 'JR 山口线', 'JR Yamaguchi Line'],
  ['tokushima', '德岛站', 'Tokushima Station', '徳島駅', 'JR 高德线 · 德岛线', 'JR Kotoku / Tokushima Lines'],
  ['takamatsu', '高松站', 'Takamatsu Station', '高松駅', 'JR 予赞线 · 高德线', 'JR Yosan / Kotoku Lines'],
  ['matsuyama', '松山站', 'Matsuyama Station', '松山駅', 'JR 予赞线', 'JR Yosan Line'],
  ['kochi', '高知站', 'Kochi Station', '高知駅', 'JR 土赞线', 'JR Dosan Line'],
  ['fukuoka', '博多站', 'Hakata Station', '博多駅', '山阳 / 九州新干线 · JR 鹿儿岛本线', 'Sanyo / Kyushu Shinkansen Hub'],
  ['saga', '佐贺站', 'Saga Station', '佐賀駅', 'JR 长崎本线 · 唐津线', 'JR Nagasaki / Karatsu Lines'],
  ['nagasaki', '长崎站', 'Nagasaki Station', '長崎駅', '西九州新干线 · JR 长崎本线', 'Nishi-Kyushu Shinkansen'],
  ['kumamoto', '熊本站', 'Kumamoto Station', '熊本駅', '九州新干线 · JR 鹿儿岛本线', 'Kyushu Shinkansen · JR Kagoshima'],
  ['oita', '大分站', 'Oita Station', '大分駅', 'JR 日丰本线 · 久大本线', 'JR Nippo / Kyudai Lines'],
  ['miyazaki', '宫崎站', 'Miyazaki Station', '宮崎駅', 'JR 日丰本线 · 宫崎机场线', 'JR Nippo / Miyazaki Airport'],
  ['kagoshima', '鹿儿岛中央站', 'Kagoshima-Chuo Station', '鹿児島中央駅', '九州新干线 · JR 鹿儿岛本线', 'Kyushu Shinkansen Terminus'],
  ['naha', '县厅前站', 'Kencho-mae Station', '県庁前駅', '冲绳都市单轨电车 · 那霸中心', 'Yui Rail · Central Naha'],
  ['kawasaki', '川崎站', 'Kawasaki Station', '川崎駅', 'JR 东海道线 · 京滨东北线 · 南武线', 'JR Tokaido / Nambu Lines'],
  ['sagamihara', '相模原站', 'Sagamihara Station', '相模原駅', 'JR 横滨线', 'JR Yokohama Line'],
  ['hamamatsu', '滨松站', 'Hamamatsu Station', '浜松駅', '东海道新干线 · JR 东海道本线', 'Tokaido Shinkansen · JR Main'],
  ['sakai', '堺市站', 'Sakaishi Station', '堺市駅', 'JR 阪和线', 'JR Hanwa Line'],
  ['kitakyushu', '小仓站', 'Kokura Station', '小倉駅', '山阳新干线 · JR 鹿儿岛 / 日丰本线', 'Sanyo Shinkansen · JR Kokura Hub'],
  ['hakodate', '函馆站', 'Hakodate Station', '函館駅', 'JR 函馆本线', 'JR Hakodate Main Line'],
  ['asahikawa', '旭川站', 'Asahikawa Station', '旭川駅', 'JR 函馆本线 · 宗谷 / 石北本线', 'JR Hakodate / Soya / Sekihoku'],
  ['matsumoto', '松本站', 'Matsumoto Station', '松本駅', 'JR 筱之井线 · 大糸线', 'JR Shinonoi / Oito Lines'],
  ['takayama', '高山站', 'Takayama Station', '高山駅', 'JR 高山本线', 'JR Takayama Main Line'],
  ['kamakura', '镰仓站', 'Kamakura Station', '鎌倉駅', 'JR 横须贺线 · 江之岛电铁', 'JR Yokosuka · Enoden'],
  ['himeji', '姬路站', 'Himeji Station', '姫路駅', '山阳新干线 · JR 山阳本线', 'Sanyo Shinkansen · JR Sanyo Line'],
  ['kurashiki', '仓敷站', 'Kurashiki Station', '倉敷駅', 'JR 山阳本线 · 伯备线', 'JR Sanyo / Hakubi Lines'],
  ['beppu', '别府站', 'Beppu Station', '別府駅', 'JR 日丰本线', 'JR Nippo Main Line'],
]

export const PLANNED_STOPS: readonly MapStop[] = PLANNED_SPECS.map(
  ([cityId, zh, en, japanese, areaZh, areaEn]) => {
    const city = cityById(cityId)
    return {
      id: cityId,
      cityId,
      name: { 'zh-CN': zh, en },
      japanese,
      area: { 'zh-CN': areaZh, en: areaEn },
      point: { x: city.x, y: city.y },
      status: 'planned',
    }
  },
)

const plannedByCity = new Map<AtlasId, MapStop>(PLANNED_STOPS.map((stop) => [stop.cityId, stop]))

export function plannedStopForCity(cityId: AtlasId): MapStop | undefined {
  return plannedByCity.get(cityId)
}

export function buildMapStops(stations: readonly StationEntry[]): readonly MapStop[] {
  const registered: MapStop[] = stations.map((station) => ({
    id: station.id,
    cityId: station.cityId,
    name: station.name,
    japanese: station.japanese,
    area: station.area,
    point: STOPS[station.id],
    status: station.enabled ? 'enabled' : 'developing',
    station,
  }))
  return [...registered, ...PLANNED_STOPS]
}
