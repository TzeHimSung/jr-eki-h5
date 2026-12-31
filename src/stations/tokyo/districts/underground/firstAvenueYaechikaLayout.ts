import type { Area, Lane, Place, Ramp, Rect, Seat } from '../../../../core/world.ts'
import { chair } from '../../../../kit/seating.ts'

// Tokyo Station First Avenue (東京駅一番街: Character Street, Okashi Land, Ramen Street, Nippon Gourmet, Kurobei Yokocho)
// & Yaesu Underground Shopping Mall (ヤエチカ / Yaechika: Main Avenue, Sotobori 1st/2nd Ave, Curry Quartet, TOFROM & Midtown Portals)
// All public B1 (y = -6, paid: false), seamlessly extending from Yaesu UG Central Gate (x = 134).
export const FIRST_AVENUE_ZONES = {
  centralHub: { y: -6, x0: 134, x1: 214, z0: -40, z1: 40 },
  northArcade: { y: -6, x0: 148, x1: 214, z0: -112, z1: -40 },
  kurobei: { y: -6, x0: 138, x1: 148, z0: -92, z1: -44 },
  southArcade: { y: -6, x0: 148, x1: 214, z0: 40, z1: 108 },
  yaechikaMain: { y: -6, x0: 214, x1: 304, z0: -14, z1: 14 },
  yaechikaAve1: { y: -6, x0: 222, x1: 238, z0: -80, z1: 80 },
  yaechikaAve2: { y: -6, x0: 264, x1: 280, z0: -80, z1: 80 },
  yaechikaNorthCross: { y: -6, x0: 214, x1: 304, z0: -64, z1: -48 },
  yaechikaSouthCross: { y: -6, x0: 214, x1: 304, z0: 48, z1: 64 },
  yaechikaCurryCourt: { y: -6, x0: 238, x1: 264, z0: 14, z1: 48 },
} as const

export type FirstAveShop = Rect & {
  readonly id: string
  readonly theme: 'character' | 'okashi' | 'ramen' | 'gourmet' | 'kurobei' | 'yaechika'
  readonly titleJp: string
  readonly titleEn: string
}

export const firstAveAreas: Area[] = [
  // Central Nozomi Plaza & Okashi Land extension (x = 206..214 seamless with concourseLayout 134..206)
  { y: -6, x0: 206, z0: -40, x1: 214, z1: 40, style: 'underground', paid: false },
  // First Avenue North (Character Street + Daimaru B1 Hoppe Town approach)
  { y: -6, x0: 148, z0: -112, x1: 214, z1: -40, style: 'underground', paid: false },
  // Kurobei Yokocho (strictly x >= 138 -> 4 m solid wall separating from paid GRANSTA B1 at x <= 134)
  { y: -6, x0: 138, z0: -92, x1: 148, z1: -44, style: 'underground', paid: false },
  // First Avenue South (Tokyo Ramen Street + Nippon Gourmet Road)
  { y: -6, x0: 148, z0: 40, x1: 214, z1: 108, style: 'underground', paid: false },
  // Yaechika Underground Mall (ヤエチカ) under Sotobori-dori
  { y: -6, x0: 214, z0: -14, x1: 304, z1: 14, style: 'underground', paid: false },
  { y: -6, x0: 222, z0: -80, x1: 238, z1: 80, style: 'underground', paid: false },
  { y: -6, x0: 264, z0: -80, x1: 280, z1: 80, style: 'underground', paid: false },
  { y: -6, x0: 214, z0: -64, x1: 304, z1: -48, style: 'underground', paid: false },
  { y: -6, x0: 214, z0: 48, x1: 304, z1: 64, style: 'underground', paid: false },
  { y: -6, x0: 238, z0: 14, x1: 264, z1: 48, style: 'underground', paid: false },
]

export const firstAveShops: FirstAveShop[] = [
  // Tokyo Okashi Land flagship islands (straddling Central Nozomi -> Yaechika corridor)
  {
    id: 'okashiNorth',
    theme: 'okashi',
    y: -6,
    x0: 176,
    z0: -28,
    x1: 186,
    z1: -14,
    height: 3.7,
    titleJp: '東京おかしランド 北',
    titleEn: 'Okashi Land · Calbee+ / Morinaga',
  },
  {
    id: 'okashiSouth',
    theme: 'okashi',
    y: -6,
    x0: 176,
    z0: 14,
    x1: 186,
    z1: 28,
    height: 3.7,
    titleJp: '東京おかしランド 南',
    titleEn: 'Okashi Land · Glico / Kameda',
  },
  // Tokyo Character Street boutique islands (creating vibrant 12 m main corridor x in [164, 176])
  {
    id: 'charWest',
    theme: 'character',
    y: -6,
    x0: 152,
    z0: -92,
    x1: 164,
    z1: -48,
    height: 3.7,
    titleJp: '東京キャラクターストリート 西',
    titleEn: 'Character Street West Studios',
  },
  {
    id: 'charEastNorth',
    theme: 'character',
    y: -6,
    x0: 176,
    z0: -92,
    x1: 186,
    z1: -72,
    height: 3.7,
    titleJp: 'キャラクターショップ 北',
    titleEn: 'Anime & Mascot Boutiques',
  },
  {
    id: 'charEastSouth',
    theme: 'character',
    y: -6,
    x0: 176,
    z0: -62,
    x1: 186,
    z1: -46,
    height: 3.7,
    titleJp: 'キャラクターショップ 南',
    titleEn: 'TV & Character Flagships',
  },
  // Tokyo Ramen Street & Nippon Gourmet Road islands (main ramen alley x in [164, 176])
  {
    id: 'ramenWest',
    theme: 'ramen',
    y: -6,
    x0: 152,
    z0: 48,
    x1: 164,
    z1: 92,
    height: 3.7,
    titleJp: '東京ラーメンストリート',
    titleEn: 'Tokyo Ramen Street · 8 Master Shops',
  },
  {
    id: 'gourmetNorth',
    theme: 'gourmet',
    y: -6,
    x0: 176,
    z0: 48,
    x1: 186,
    z1: 66,
    height: 3.7,
    titleJp: 'にっぽん、グルメ街道 北',
    titleEn: 'Nippon Gourmet Road North',
  },
  {
    id: 'gourmetSouth',
    theme: 'gourmet',
    y: -6,
    x0: 176,
    z0: 76,
    x1: 186,
    z1: 92,
    height: 3.7,
    titleJp: 'にっぽん、グルメ街道 南',
    titleEn: 'Nippon Gourmet Road South',
  },
  // Yaechika Tokyo Curry Quartet dining pavilion
  {
    id: 'yaechikaCurry',
    theme: 'yaechika',
    y: -6,
    x0: 243,
    z0: 34,
    x1: 259,
    z1: 44,
    height: 3.7,
    titleJp: 'TOKYO CURRY QUARTET',
    titleEn: 'Yaechika Curry Quartet',
  },
]

export const firstAveObstacles: Rect[] = [...firstAveShops]
export const firstAveFixtures: Rect[] = []
export const firstAveSeats: Seat[] = []

// Iconic Yaechika Main Avenue black rectangular columns with tall illuminated white digital poster screens
// Matching b1_yaechika_01.jpg: twin rows at z = ±7.2 leaving a grand 13.2 m central mosaic promenade!
export const yaechikaPillars: readonly [number, number][] = [
  [219, -7.2],
  [219, 7.2],
  [241, -7.2],
  [241, 7.2],
  [252, -7.2],
  [252, 7.2],
  [261, -7.2],
  [261, 7.2],
  [283, -7.2],
  [283, 7.2],
  [294, -7.2],
  [294, 7.2],
]

for (const [px, pz] of yaechikaPillars) {
  firstAveFixtures.push({
    y: -6,
    x0: px - 0.6,
    x1: px + 0.6,
    z0: pz - 0.6,
    z1: pz + 0.6,
    height: 3.9,
  })
}

// Yaechika Information Counter island at Center Terrace
firstAveFixtures.push({
  y: -6,
  x0: 248.5,
  x1: 253.5,
  z0: 17.5,
  z1: 20.5,
  height: 1.25,
})

// Interactive B1 waiting benches in Nozomi Plaza, Ramen Street Forecourt, and Yaechika Terrace
export const firstAveBenches: readonly {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly yaw: number
}[] = [
  { id: 'nozomiNorth', x: 162, z: -22, yaw: 0 },
  { id: 'nozomiSouth', x: 162, z: 22, yaw: Math.PI },
  { id: 'ramenWait', x: 170, z: 43.5, yaw: 0 },
  { id: 'yaechikaTerrace', x: 251, z: 25.5, yaw: 0 },
]

for (const bench of firstAveBenches) {
  const alongX = Math.abs(Math.sin(bench.yaw)) < 0.5
  firstAveFixtures.push({
    y: -6,
    x0: bench.x - (alongX ? 1.8 : 0.35),
    x1: bench.x + (alongX ? 1.8 : 0.35),
    z0: bench.z - (alongX ? 0.35 : 1.8),
    z1: bench.z + (alongX ? 0.35 : 1.8),
    height: 0.46,
  })
  const site = { x: bench.x, z: bench.z, yaw: bench.yaw }
  for (const [idx, u] of [-1.1, 0, 1.1].entries()) {
    firstAveSeats.push(chair(site, `firstave:${bench.id}:${idx}`, -6, u, 0, 0, 0.46, u, 0.92))
  }
}

function makeRamp(
  y: number,
  x: number,
  z: number,
  X: number,
  Z: number,
  w: number,
  h: number,
  mode: 'stair' | 'paired' | 'mixed',
): Ramp {
  const length = Math.hypot(X - x, Z - z)
  return {
    from: { x, y, z },
    to: { x: X, y: y + h, z: Z },
    w,
    length,
    dx: (X - x) / length,
    dz: (Z - z) / length,
    moving: mode !== 'stair',
    ...(mode === 'paired' ? { paired: true } : {}),
  }
}

// 2 Additional Public B1 <-> 1F Escalator + Stair Banks in First Avenue North & South
// Landings on 1F (x = 195, z = -86 & +84) sit cleanly inside 1F Yaesu Promenade (x in [184, 214]),
// well clear of 1F->2F GrandRoof ramps (x = 202.2, z = ±62..74.5) and 1F Yaesu Gates (x = 184).
export const firstAveRamps: Ramp[] = [
  makeRamp(-6, 195, -98, 195, -86, 2.6, 6, 'mixed'),
  makeRamp(-6, 195, 96, 195, 84, 2.6, 6, 'mixed'),
]

export const firstAveLanes: Lane[] = [
  // First Avenue North (Character Street) & South (Ramen Street)
  [-6, 170, -104, 170, -44, 14],
  [-6, 170, 44, 170, 102, 14],
  [-6, 190, -104, 190, 102, 18],
  [-6, 143, -88, 143, -48, 8],
  // Yaechika Main Avenue & Sotobori Underground 1st/2nd Avenues
  [-6, 216, 0, 298, 0, 20],
  [-6, 230, -72, 230, 72, 18],
  [-6, 272, -72, 272, 72, 18],
  [-6, 222, -56, 296, -56, 12],
  [-6, 222, 56, 296, 56, 12],
]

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

export const firstAvePlaces: Place[] = [
  place(
    'nozomiPlaza',
    -6,
    162,
    0,
    'view',
    'のぞみ广场（东京站一番街）',
    'Nozomi Plaza (First Avenue)',
    'のぞみ広場（東京駅一番街）',
    '八重洲地下中央口外侧的核心公共广场，串联动漫人物街、点心乐园、拉面街与八重洲地下街。',
    'Central B1 public hub outside Yaesu UG Central Gate linking Character Street, Okashi Land, Ramen Street, and Yaechika.',
  ),
  place(
    'tokyoOkashiLand',
    -6,
    190,
    0,
    'mall',
    '东京点心乐园',
    'Tokyo Okashi Land',
    '東京おかしランド',
    '东京站一番街中央的人气零食主题区，汇集 Calbee+、森永与格力高现做点心旗舰店。',
    'Iconic B1 confectionery zone in First Avenue featuring live-kitchen flagship snack shops.',
  ),
  place(
    'tokyoCharacterStreet',
    -6,
    170,
    -72,
    'mall',
    '东京动漫人物街',
    'Tokyo Character Street',
    '東京キャラクターストリート',
    '东京站一番街北侧的人气主题商街，汇聚各大电视台与动漫角色官方旗舰店。',
    'Vibrant northern B1 arcade lined with official anime, studio, and television character flagship stores.',
  ),
  place(
    'kurobeiYokocho',
    -6,
    143,
    -68,
    'mall',
    '黑塀横丁（GRANSTA 八重北）',
    'Kurobei Yokocho (GRANSTA Yaekita)',
    '黒塀横丁（グランスタ八重北）',
    '位于八重洲北侧 B1 闸外的黑漆木塀和风美食街，汇聚烧鸟、寿喜烧与关东煮名店。',
    'Atmospheric black-timber Edo-styled B1 gourmet alley on the Yaesu North public side.',
  ),
  place(
    'daimaruB1HoppeTown',
    -6,
    206,
    -94,
    'mall',
    '大丸东京店 B1 美食街（Hoppe Town）',
    'Daimaru Tokyo B1 Hoppe Town',
    '大丸東京店 B1F ほっぺタウン',
    '大丸东京店地下一层的超人气便当与甜品长廊入口，直连东京站一番街北侧。',
    'Direct B1 entrance to Daimaru Tokyo’s celebrated Hoppe Town food hall and bento gallery.',
  ),
  place(
    'tokyoRamenStreet',
    -6,
    170,
    72,
    'mall',
    '东京拉面街',
    'Tokyo Ramen Street',
    '東京ラーメンストリート',
    '东京站一番街南侧名店云集的地下拉面长廊，木格暖帘与提灯氛围浓郁。',
    'Famed southern B1 ramen corridor lined with Tokyo’s signature ramen shops beneath glowing lanterns.',
  ),
  place(
    'nipponGourmetRoad',
    -6,
    190,
    68,
    'mall',
    '日本美食街',
    'Nippon Gourmet Road',
    'にっぽん、グルメ街道',
    '汇聚仙台牛舌、富山白虾、博多内脏锅等日本各地乡土料理的地下美食通廊。',
    'Regional Japanese dining gallery featuring specialties from Tohoku to Kyushu.',
  ),
  place(
    'yaechikaMainAve',
    -6,
    252,
    0,
    'mall',
    '八重洲地下街主大道（Yaechika）',
    'Yaechika Main Avenue',
    '八重洲地下街（ヤエチカ）メイン・アベニュー',
    '延伸至外堀通地下的日本最大级地下街主干道，以黑白马赛克圆徽铺地与黑色数字灯柱闻名。',
    'Grand underground promenade beneath Sotobori-dori famed for its circular mosaic medallions and black digital columns.',
  ),
  place(
    'yaechikaCurryQuartet',
    -6,
    251,
    29,
    'mall',
    '东京咖喱四重奏（Yaechika）',
    'TOKYO CURRY QUARTET (Yaechika)',
    'TOKYO CURRY QUARTET（ヤエチカ）',
    '八重洲地下街南侧中庭的人气咖喱专门区与休憩问讯广场。',
    'Popular four-restaurant specialty curry zone beside Yaechika’s central information terrace.',
  ),
  place(
    'tofromYaesuPortal',
    -6,
    298,
    -56,
    'mall',
    'TOFROM YAESU・巴士总站地下A区入口',
    'TOFROM YAESU & Bus Terminal Area A Portal',
    'TOFROM YAESU・バスターミナル東京八重洲 地下Aエリア連絡口',
    '2026 年全新开业的 TOFROM YAESU 商业塔楼与巴士总站东京八重洲第 2 期（地下 A 区）直连入口。',
    'Direct B1 portal to newly opened 2026 TOFROM YAESU Tower and Bus Terminal Tokyo Yaesu Phase 2 (Area A).',
  ),
  place(
    'midtownYaesuPortal',
    -6,
    298,
    56,
    'mall',
    '东京中城八重洲・巴士总站地下B区入口',
    'Tokyo Midtown Yaesu & Bus Terminal Area B Portal',
    '東京ミッドタウン八重洲・バスターミナル東京八重洲 地下Bエリア連絡口',
    '由八重洲地下街直通东京中城八重洲与巴士总站东京八重洲第 1 期（地下 B 区）的地下连接口。',
    'Direct B1 portal linking Yaechika into Tokyo Midtown Yaesu and Bus Terminal Tokyo Yaesu Phase 1 (Area B).',
  ),
]
