import type { Lease } from '../interiors/retail-print.ts'
import { ekimae } from '../west/westLayout.ts'
import { whity, nomoka, eastShops } from './undergroundLayout.ts'
import { casualLeases, casualStreet, casualEdge, casualAxis } from './diamorLayout.ts'
import { northArcade, northLeases } from './diamorNorthLayout.ts'
import { floorplan, type Site } from '../../../../kit/floorplan.ts'
import { localPoint } from '../../../../core/world.ts'

export const lanesPlan = floorplan()
type RetailRun = { site: Site; start: number; length: number; edge: number; tenants: Lease[] }
export const shopRuns: RetailRun[] = []
function row(site: Site, start: number, length: number, edge: number, tenants: Lease[], reserve = true) {
  if (reserve) {
    const p = lanesPlan.at(site),
      sign = Math.sign(edge)
    p.floor(
      -6,
      start - 1,
      Math.min(edge + 3 * sign, -4),
      start + length + 1,
      Math.max(edge + 3 * sign, 4),
      'subway',
    )
    p.block(-6, start + length / 2, edge + 1.4 * sign, length, 2.8)
  }
  shopRuns.push({ site, start, length, edge, tenants })
}
// Shop names follow the individual mall directories, not a shuffled street
// index. Categories determine the physical display stock inside each bay.
const whityStores: Lease[][] = [
  [
    ['成城石井', 'grocery', '#7e1a28'],
    ['たこ八', 'bento'],
    ['3COINS', 'lifestyle'],
    ['大阪トンテキ', 'bento'],
  ],
  [
    ['膳や', 'bento'],
    ['蕎麦居酒屋 弦', 'bento'],
    ['卵と私', 'bento'],
    ['古潭', 'bento'],
  ],
  [
    ['大起水産', 'bento'],
    ['まるしげ', 'chocolate'],
    ['コクミン', 'perfume'],
  ],
  [
    ['新潟をこめ', 'grocery'],
    ['和食たちばな', 'bento'],
  ],
  [
    ['甘党まえだ', 'wagashi'],
    ['WithGreen', 'bento', '#344e35'],
    ['うどん王', 'bento'],
    ['CAFE 英國屋', 'coffee', '#413229'],
  ],
  [
    ['LUNA EARTH', 'bags'],
    ['STARBUCKS COFFEE', 'coffee'],
    ['大阪炒飯倶楽部', 'bento'],
    ['ごちとん', 'bento'],
  ],
  [
    ['belle-ville', 'patisserie'],
    ['洋麺屋 五右衛門', 'bento'],
    ['モスバーガー', 'takeaway'],
  ],
  [
    ['コマツバラファーム', 'bento'],
    ['リフレッシュハンズ', 'lounge'],
  ],
]
for (const [i, { start, length, v }] of eastShops.entries())
  row(whity, start, length, v * 6.39, whityStores[i], false)
row(
  nomoka,
  21.5,
  41,
  -3.87,
  [
    ['徳田酒店', 'bento'],
    ['イタリアン魚酒場アルバータ', 'bento'],
    ['YEBISU BAR', 'coffee', '#3c281e'],
    ['鮨酒場てっぺい', 'bento'],
    ['天ぷら大吉', 'bento'],
  ],
  false,
)
row(
  nomoka,
  21.5,
  41,
  3.87,
  [
    ['CRAFT BEER MARKET', 'coffee', '#3c271f'],
    ['台北餃子張記', 'bento'],
    ['漁師酒場 あらき', 'bento'],
    ['祇園囃子', 'bento'],
    ['沖縄酒場あしびなー', 'bento'],
  ],
  false,
)

// DIAMOR, November 2026 directory. X runs from the rotunda to the
// connecting doorways; keep entries across the four street junctions.
export const market = { x: -4, z: 250, yaw: -0.0125 }
export const fashionable = { x: -64, z: 344, yaw: -0.551 }
export const variety = { x: 27, z: 311, yaw: -1.629 }
for (const shop of northLeases) {
  const key = shop.edge > 0 ? 'dress' : 'bags'
  row(
    northArcade,
    shop.from,
    shop.to - shop.from,
    shop.edge,
    [[shop.name, key, shop.edge > 0 ? '#827562' : '#252426', '#fffefc']],
    false,
  )
}
row(market, 20, 69, -5.45, [
  ['TULLY’S COFFEE', 'coffee'],
  ['AMOSTYLE', 'dress'],
  ['Wacoal', 'dress'],
  ['ミスギ', 'perfume'],
  ['SK-II', 'perfume'],
])
row(market, 97, 41, -5.45, [
  ['サーティワン', 'patisserie'],
  ['JINS', 'glasses'],
])
row(market, 28, 48, 5.45, [
  ['Krispy Kreme', 'bakery'],
  ['コーヒースタイルUCC', 'coffee'],
  ['アトリエはるか', 'perfume'],
])
row(market, 86, 46, 5.45, [
  ['久世福商店', 'grocery'],
  ['DOUTOR', 'coffee'],
  ['青山フラワーマーケット', 'plants'],
])
const casualShops: Lease[][] = [
  [['12Twelve Agenda', 'dress']],
  [
    ['URBAN RESEARCH ROSSO', 'dress'],
    ['Stola.', 'dress'],
    ['YECCA VECCA', 'knit'],
    ['Jil Purple', 'dress'],
  ],
  [['Te chichi', 'dress']],
]
for (const [i, [a, to]] of casualLeases.entries()) {
  const from = i === 0 ? 3.152 : a
  row(casualStreet, from, to - from, casualAxis - casualEdge, casualShops[i], false)
}
row(variety, 12, 19.5, 5.23, [
  ['RANDA', 'shoes'],
  ['Lia', 'dress'],
])
row(variety, 48, 19, 5.23, [
  ['Zoff', 'glasses'],
  ['WWS', 'tailor'],
])
row(variety, 17, 47, -5.22, [
  ['Samansa Mos2', 'dress'],
  ['clear', 'knit'],
  ['Heartdance', 'bags'],
  ['Coquelicot', 'bags'],
])
row(fashionable, 21, 55, -5, [
  ['VIS', 'dress'],
  ['チュチュアンナ', 'knit'],
  ['GLOBAL STYLE', 'tailor'],
  ['KEYUCA', 'lifestyle'],
  ['DIANA', 'shoes'],
])
row(fashionable, 18, 58, 5, [
  ['HIMIKO', 'shoes'],
  ['PALAS PALACE', 'dress'],
  ['DoCLASSE', 'tailor'],
  ['ITAL STYLE', 'tailor'],
])
row(fashionable, 102, 38, 5, [
  ['HARBS', 'patisserie'],
  ['SUBWAY', 'takeaway'],
  ['TO THE HERBS', 'bento'],
])

// Hilton Plaza West & East B1F verified luxury tenants (hiltonplaza.com).
export const hiltonWestSite = { x: -195, z: 190, yaw: 2.2513 }
export const hiltonEastSite = { x: -115.9, z: 201.1, yaw: -2.1588 }
row(hiltonWestSite, 3, 21, -4.4, [
  ['HUNTING WORLD', 'bags', '#1d362a', '#f2e4c4'],
  ['TUMI', 'bags', '#1f2228', '#f5f5f5'],
  ['genten', 'bags', '#5e3c26', '#f7ebd4'],
])
row(hiltonWestSite, 5, 18, 4.4, [
  ['ARTISAN PJ', 'jewelry', '#2c2529', '#f2d9b1'],
  ['H.R.M.', 'dress', '#382f35', '#f7efe3'],
])
row(hiltonEastSite, 12, 34, -3.9, [
  ['HERMÈS', 'bags', '#a8521b', '#fff5e6'],
  ['PESERICO', 'dress', '#3b3430', '#f7efe3'],
  ['LAZARE DIAMOND', 'jewelry', '#1d2738', '#f0e2c4'],
  ['GLASS FACTORY', 'glasses', '#23262d', '#f5f2eb'],
])
row(hiltonEastSite, 30, 15, 3.9, [
  ['ケーニヒスクローネ', 'patisserie', '#632824', '#ffe7bd'],
  ['ligne roset', 'lifestyle', '#2b2826', '#f5efe6'],
])

const tenants: Lease[][] = [
  [
    ['マヅラ', 'coffee', '#50301e'],
    ['三起', 'bento'],
    ['サカバ第一', 'bento'],
    ['DOUTOR', 'coffee'],
  ],
  [
    ['コロンボ', 'coffee'],
    ['グリル北斗星', 'bento'],
    ['サカグラ', 'bento'],
    ['つるつる庵', 'bento'],
  ],
  [
    ['餃子の王将', 'bento'],
    ['大阪トンテキ', 'bento'],
    ['ダイヤモンドカリー', 'bento'],
    ['徳田酒店', 'bento'],
  ],
  [
    ['丸亀製麺', 'bento'],
    ['えかマル', 'bento'],
    ['ラーメンステーション', 'bento'],
    ['The Second Room', 'coffee'],
  ],
]
// Additional verified Osaka Ekimae Buildings 1-4 B1F rows on open non-junction spans.
const ekimaeExtra: [buildingIndex: number, start: number, length: number, edge: number, shops: Lease[]][] = [
  [0, -22, 16, 3.9, [['モスクワプリュスシェミ', 'bento', '#4a2926', '#ffe9c8'], ['海鮮串オカピ', 'bento']]],
  [0, 5, 15.5, -3.9, [['銀座屋', 'spirits', '#3c2a1e', '#ffe4b3'], ['湯浅港', 'bento']]],
  [1, 5, 15.5, -3.9, [['立食焼肉 一穂', 'bento', '#58201e', '#ffebc8'], ['堂山食堂', 'bento']]],
  [1, 31, 15, -3.9, [['台湾料理 味仙', 'bento', '#781f1b', '#fff0cf'], ['立呑屋 楠木フサエ', 'spirits']]],
  [2, -22, 16, 3.9, [['すし酒場 さしす', 'bento', '#243546', '#fff5e0'], ['居酒屋じんべえ', 'spirits']]],
  [2, 31, 15, -3.9, [['四文屋', 'spirits', '#4a2e20', '#ffe8be'], ['北新地からあげ 勝男', 'takeaway']]],
  [3, 5, 15.5, -3.9, [['立ち呑み 庶民', 'spirits', '#52291c', '#ffe9c4'], ['立呑み 晩杯屋', 'spirits']]],
  [3, -47, 14, -3.9, [['汁なし担担麺 キング軒', 'bento', '#6e211b', '#ffefcf'], ['大衆酒場 天神大ホール', 'bento']]],
]
for (const [i, a] of ekimae.entries()) {
  row(a, -22, 16, -3.9, tenants[i].slice(0, 2))
  row(a, 5, 15.5, 3.9, tenants[i].slice(2))
}
for (const [i, start, length, edge, shops] of ekimaeExtra) {
  row(ekimae[i], start, length, edge, shops)
}
const kitte = { x: -252, z: 94, yaw: 0 }
row(kitte, -39, 75, -14, [
  ['FRESHNESS BURGER', 'takeaway'],
  ['ポーたま', 'bento'],
  ['CRISP SALAD WORKS', 'bento'],
  ['MILK DO dore iku?', 'patisserie'],
  ['デリカキッチン', 'bento'],
])
row(kitte, -39, 66, 13, [
  ['FamilyMart', 'grocery', '#087456'],
  ['よつ葉ホワイトコージ', 'patisserie'],
  ['スギ薬局', 'perfume'],
  ['TULLY’S COFFEE', 'coffee'],
])

export function shopCenter(r: RetailRun) {
  return localPoint(r.site.x, r.site.z, r.site.yaw, r.start + r.length / 2, r.edge)
}
