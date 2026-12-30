import { orientedRect, type Point, type Seat, type Spawn } from '../../../core/world.ts'
import { chair } from '../../../kit/seating.ts'
import { centralHall, crossing, crossingZ, loopArm, mezzanineY, sakuraHall, shiotsuruBay } from './jrMezzanine.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { bagel, market, shiotsuru } from './jrCrossingLayout.ts'

// Pure-Node spatial layout for JR Osaka Station Phase 4 Stage 1C:
// - All 3 verified paid M2 restrooms (Sakurabashi M2 west wall, Central M2 Women
//   north of 9/10 & North Jumbo, Central M2 Men south of 9/10)
// - Sakurabashi M2 (x in [-113, -101], z in [-58, 24]) & Central M2 (x in [-43, -29],
//   z in [-58, 45]) architectural amenities: U-1 / S-2 ICOCA coin locker banks, CURICO
//   vending, waiting benches, rounded burgundy stair column wraps, chamfered stone piers
// - South M2 cross-corridor between the 3/4 and 5/6 islands open-bay CURICO vending & waiting bench
// - Midosuji Loop M2 west-wall waiting bench & CURICO vending
// - Midosuji 11-Track M2 CURICO vending & waiting bench
// - Camera ceiling envelopes for Sakurabashi M2, Central M2, Midosuji Loop M2 & 11-Track M2
//
// ZERO three or core/art.ts imports — verified pure-Node loadable.
// Every fixture stays strictly flush against outer walls with >= 3.0 m clear aisles
// and zero overlap with existing stairs, escalators, lifts, jrMedia posters, or shops.

export const M2_Y = 3

type Title = [zh: string, en: string, jp: string]
const sakura: Title = ['樱桥口 M2', 'Sakurabashi M2', '桜橋口 中2階']
const central: Title = ['中央口 M2', 'Central M2', '中央口 中2階']
const loop: Title = ['御堂筋环状线夹层', 'Midosuji Loop M2', '御堂筋口 中2階 大阪環状線']
const thunder: Title = ['御堂筋 11 番夹层', 'Midosuji M2 to Platform 11', '御堂筋口 中2階 11番連絡通路']
const link: Title = ['樱桥口与中央口横廊', 'Sakurabashi–Central M2', '桜橋口・中央口 中2階通路']
const northEnd: Title = ['北段', 'North', '北側']
const southEnd: Title = ['南段', 'South', '南側']
const middle: Title = ['中段', 'Centre', '中央']
export const m2AmenitiesPlan = floorplan()
const g = m2AmenitiesPlan.at()

export type M2RestroomSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'north' | 'south'
  readonly kind: 'both' | 'women' | 'men'
  readonly titleJp: string
  readonly titleEn: string
}

export type M2LockerBankSpec = {
  readonly id: string
  readonly ref: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'north' | 'south'
  readonly icOnly: boolean
}

export type M2VendingSpec = {
  readonly location: Title
  readonly part?: Title
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'north' | 'south'
  readonly count: number
}

export type M2BenchSpec = {
  readonly location: Title
  readonly number?: number
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'east' | 'west' | 'north' | 'south'
}

export type M2BurgundyPierSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly tracks: string
  readonly lineCode: 'A' | 'G'
  readonly lineJp: string
  readonly destJp: string
  readonly destEn: string
  readonly subLineCode?: 'G'
  readonly subLineJp?: string
  readonly subDestJp?: string
  readonly subDestEn?: string
}

export type M2StonePilasterSpec = {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly h: number
  readonly face: 'west' | 'east'
  readonly headingJp: string
  readonly headingEn: string
}

// ── 1. All 3 Verified Paid M2 Restrooms (floor_m2f_jr_osaka_dailyservice_shops.png) ──
export const m2Restrooms: readonly M2RestroomSpec[] = [
  // Sakurabashi M2 west wall (between 7/8 & 9/10; x in [-113.0, -111.45] -> >= 9.4 m clear east)
  {
    id: 'sakuraM2Restroom',
    x: -112.225,
    z: -31.0,
    w: 1.55,
    d: 9.0,
    h: 2.42,
    face: 'east',
    kind: 'both',
    titleJp: 'お手洗',
    titleEn: 'Restrooms',
  },
  // Central M2 Women's WC (west wall north of 9/10 & strictly north of jrMedia North Jumbo z=-47.32)
  {
    id: 'centralM2WomenWC',
    x: -42.275,
    z: -49.47,
    w: 1.45,
    d: 3.54,
    h: 2.42,
    face: 'east',
    kind: 'women',
    titleJp: '女子お手洗',
    titleEn: 'Women Restrooms',
  },
  // Central M2 Men's WC (west wall south of 9/10; strictly south of jrMedia North Jumbo z=-39.94)
  {
    id: 'centralM2MenWC',
    x: -42.275,
    z: -30.1,
    w: 1.45,
    d: 6.2,
    h: 2.42,
    face: 'east',
    kind: 'men',
    titleJp: '男子お手洗',
    titleEn: 'Men Restrooms',
  },
] as const
// Door counts are a visual approximation. Public references identify
// separate consoles by letter and number, not by individual cubby.
function lockers(
  id: string,
  ref: string,
  x: number,
  z: number,
  length: number,
  face: M2LockerBankSpec['face'],
  icOnly = false,
): M2LockerBankSpec {
  const ew = face === 'east' || face === 'west'
  return { id, ref, x, z, w: ew ? 0.85 : length, d: ew ? length : 0.85, h: 2.29, face, icOnly }
}
export const m2LockerBanks: readonly M2LockerBankSpec[] = [
  lockers('sakuraLockersU1', 'U-1', -112.575, 14.451, 3.889, 'east'),
  lockers('sakuraLockersU2', 'U-2', -112.575, 10.549, 3.889, 'east'),
  lockers('sakuraLockersV1', 'V-1', -112.575, -37.351, 3.351, 'east'),
  lockers('sakuraLockersV2', 'V-2', -110.908, -41.285, 2.411, 'south', true),
  lockers('centralLockersS1', 'S-1', -42.575, 24.949, 2.588, 'east', true),
  lockers('centralLockersS2', 'S-2', -42.575, 27.55, 2.588, 'east'),
  lockers('centralLockersS3', 'S-3', -42.575, 30.151, 2.588, 'east'),
  lockers('centralLockersX1', 'X-1', -29.425, -50.147, 2.217, 'west', true),
  lockers('centralLockersX2', 'X-2', -29.425, -47.918, 2.217, 'west'),
]

export function yawOf(face: M2BenchSpec['face']) {
  return face === 'south' ? 0 : face === 'north' ? Math.PI : face === 'east' ? Math.PI / 2 : -Math.PI / 2
}
function frame(a: Pick<M2BenchSpec, 'x' | 'z' | 'w' | 'd' | 'face'>) {
  const side = a.face === 'east' || a.face === 'west'
  return { x: a.x, z: a.z, yaw: yawOf(a.face), width: side ? a.d : a.w, depth: side ? a.w : a.d }
}
export function lockerStop(
  plan: typeof m2AmenitiesPlan,
  site: { x: number; z: number; yaw: number; width: number; depth: number; id: string; ref: string },
  location: [string, string, string],
  aisleInset = 0,
) {
  const f = plan.at(site),
    r = site.ref,
    v = site.depth / 2 + 1.13
  // Trim only the aisle edge, keeping the cabinet edge and route endpoint fixed.
  const [x, z] = f.point(0, v - aisleInset / 2)
  f.pin(
    M2_Y,
    0,
    v,
    site.id,
    'rail',
    location[0] + ' · 寄存柜 ' + r,
    location[1] + ' · Lockers ' + r,
    location[2] + ' コインロッカー ' + r,
    location[0] + '的 ' + r + ' 寄存柜。',
    'Locker bank ' + r + ' at ' + location[1] + '.',
    {
      arrival: [orientedRect(M2_Y, x, z, site.width - 0.085, 1.409 - aisleInset, site.yaw)],
      aliases: ['行李寄存 ' + r, '储物柜 ' + r, 'コインロッカー' + r, 'Lockers ' + r, r],
    },
  )
}
export function vendingPositions(v: M2VendingSpec) {
  const { width, yaw } = frame(v),
    binW = 0.42
  const pitch = (width - binW - 0.08) / v.count
  return [
    ...Array.from({ length: v.count }, (_, i) => ({
      id: v.id + '_' + (i + 1),
      u: -width / 2 + 0.04 + (i + 0.5) * pitch,
      yaw,
      w: pitch - 0.06,
      bin: false,
    })),
    { id: v.id + '_bin', u: width / 2 - binW / 2, yaw, w: binW - 0.06, bin: true },
  ]
}

// ── 3. CURICO Beverage Vending Banks Across All M2 Corridors ──
export const m2VendingBanks: readonly M2VendingSpec[] = [
  {
    id: 'sakuraCuricoSouth',
    location: sakura,
    part: southEnd,
    x: -112.52,
    z: -4.2,
    w: 0.96,
    d: 3.2,
    h: 1.98,
    face: 'east',
    count: 3,
  },
  {
    id: 'sakuraCuricoNorth',
    location: sakura,
    part: northEnd,
    x: -112.52,
    z: -45.5,
    w: 0.96,
    d: 3.2,
    h: 1.98,
    face: 'east',
    count: 3,
  },
  {
    id: 'centralCuricoMid',
    location: central,
    part: middle,
    x: -42.52,
    z: -4.5,
    w: 0.96,
    d: 3.2,
    h: 1.98,
    face: 'east',
    count: 3,
  },
  {
    id: 'centralCuricoNorth',
    location: central,
    part: northEnd,
    x: -37.9,
    z: -57.5,
    w: 3.2,
    d: 0.96,
    h: 1.98,
    face: 'south',
    count: 3,
  },
  // South M2 Cross-Corridor open bay 3 north wall (x in [-79.29, -66.44])
  {
    id: 'crossingCuricoNorth',
    location: link,
    x: -76.5,
    z: crossing.z0 + 0.6,
    w: 2.6,
    d: 0.92,
    h: 1.98,
    face: 'south',
    count: 2,
  },
  // Midosuji Loop M2 south wall (between lockers x=85.16 and QB HOUSE x=91.91)
  { id: 'midoLoopCurico', location: loop, x: 88.4, z: 44.32, w: 2.6, d: 0.92, h: 1.98, face: 'north', count: 2 },
  // Midosuji 11-Track M2 east wall (north of #56 escalators, >= 4.5 m clear west)
  { id: 'mido11Curico', location: thunder, x: 91.68, z: -54.8, w: 0.92, d: 2.6, h: 1.98, face: 'west', count: 2 },
] as const

// ── 4. M2 Waiting Benches (All >= 3.2 m Clear of Opposite Walls & Tactile Spines) ──
export const m2Benches: readonly M2BenchSpec[] = [
  {
    id: 'sakuraBenchNorth',
    location: sakura,
    number: 2,
    x: -112.56,
    z: -16.7,
    w: 0.86,
    d: 4.0,
    h: 0.88,
    face: 'east',
  },
  { id: 'sakuraBenchMid', location: sakura, number: 3, x: -112.56, z: 2.4, w: 0.86, d: 4.0, h: 0.88, face: 'east' },
  {
    id: 'sakuraBenchSouth',
    location: sakura,
    number: 1,
    x: -112.56,
    z: -51.6,
    w: 0.86,
    d: 4.0,
    h: 0.88,
    face: 'east',
  },
  {
    id: 'centralBenchMidN',
    location: central,
    number: 1,
    x: -42.56,
    z: -21.4,
    w: 0.86,
    d: 4.0,
    h: 0.88,
    face: 'east',
  },
  {
    id: 'centralBenchMidS',
    location: central,
    number: 2,
    x: -42.56,
    z: -8.72,
    w: 0.86,
    d: 4.0,
    h: 0.88,
    face: 'east',
  },
  {
    id: 'centralBenchSouth',
    location: central,
    number: 3,
    x: -38.8,
    z: 44.54,
    w: 4.0,
    d: 0.86,
    h: 0.88,
    face: 'north',
  },
  // South cross-corridor open south wall (between mini Rapo x=-83.88 and BAGEL x=-57.40)
  {
    id: 'crossingBenchSouth',
    location: link,
    x: -68.5,
    z: crossing.z1 - 0.54,
    w: 3.6,
    d: 0.78,
    h: 0.88,
    face: 'north',
  },
  // Midosuji Loop M2 west-south wall under the 4-wide backlit B0 showcase (clear of Lift P x=73.29)
  { id: 'midoLoopBenchWest', location: loop, x: 69.2, z: 44.36, w: 3.2, d: 0.78, h: 0.88, face: 'north' },
  // Midosuji 11-Track M2 southwest return (west of #56 stairs x=83.35, clear of Bank 45 approach & tactile z=-53.85)
  { id: 'mido11Bench', location: thunder, x: 81.7, z: -50.45, w: 1.9, d: 0.68, h: 0.88, face: 'north' },
] as const

// ── 5. Sakurabashi M2 Rounded Terracotta/Burgundy Stair Column Wraps (#5c2824) ──
// Positioned flush on the east wall (x = -101.0) immediately south of the 5/6, 7/8 & 9/10
// platform stair mouths so curved brass handrails wrap cleanly around the stair cheek.
export const sakuraBurgundyPiers: readonly M2BurgundyPierSpec[] = [
  {
    id: 'sakuraBurgundy56',
    x: -101.56,
    z: 5.05,
    tracks: '5・6',
    lineCode: 'A',
    lineJp: 'JR神戸線',
    destJp: '三ノ宮・西明石・姫路 方面',
    destEn: 'for Sannomiya, Nishi-Akashi, Himeji',
    subLineCode: 'G',
    subLineJp: 'JR宝塚線',
    subDestJp: '宝塚・三田 方面',
    subDestEn: 'for Takarazuka, Sanda',
  },
  {
    id: 'sakuraBurgundy78',
    x: -101.56,
    z: -14.05,
    tracks: '7・8',
    lineCode: 'A',
    lineJp: 'JR京都線',
    destJp: '新大阪・高槻・京都 方面',
    destEn: 'for Shin-Osaka, Takatsuki, Kyoto',
  },
  {
    id: 'sakuraBurgundy910',
    x: -101.56,
    z: -33.15,
    tracks: '9・10',
    lineCode: 'A',
    lineJp: 'JR京都線',
    destJp: '新大阪・京都・米原 方面',
    destEn: 'for Shin-Osaka, Kyoto, Maibara',
  },
] as const

// ── 6. Central M2 Chamfered Stone Feature Pilasters w/ Charcoal Ribbed Dado ──
// Positioned cleanly along open east wall pockets (x = -29.0) between 1F->M2 stairs.
export const centralStonePilasters: readonly M2StonePilasterSpec[] = [
  {
    id: 'centralPilasterLoop',
    x: -29.56,
    z: 24.8,
    w: 1.12,
    d: 1.56,
    h: 2.44,
    face: 'west',
    headingJp: '1・2 大阪環状線',
    headingEn: 'Osaka Loop Line · South',
  },
  {
    id: 'centralPilasterMid',
    x: -29.56,
    z: -12.0,
    w: 1.12,
    d: 1.56,
    h: 2.44,
    face: 'west',
    headingJp: '5–11 神戸・京都・北陸',
    headingEn: 'Kobe · Kyoto · Hokuriku',
  },
] as const

type Position = { x: number; z: number; yaw: number }
function stop(
  site: Position,
  id: string,
  u: number,
  v: number,
  w: number,
  d: number,
  location: Title,
  title: Title,
  info: [string, string],
  aliases: string[],
) {
  const at = m2AmenitiesPlan.at(site),
    [x, z] = at.point(u, v)
  const y = mezzanineY(x, z)
  at.pin(
    y,
    u,
    v,
    id,
    'rail',
    location[0] + ' · ' + title[0],
    location[1] + ' · ' + title[1],
    location[2] + ' ' + title[2],
    ...info,
    { arrival: [orientedRect(y, x, z, w, d, site.yaw)], aliases },
  )
}

// Only vestibules are walkable. JR's M2 drawing marks a paired facility
// at Sakurabashi and two separate entrances either side of stairs 21.
export const m2LobbyWidth = 1.826
export function vestibules(r: M2RestroomSpec) {
  const pair = r.kind === 'both'
  return (pair ? [-1, 1] : [r.kind === 'women' ? -1 : 1]).map((sign) => {
    const women = sign === -1
    return {
      u: pair ? sign * r.d * 0.264 : 0,
      women,
      id: pair ? (women ? 'sakuraM2WomenWC' : 'sakuraM2MenWC') : r.id,
    }
  })
}
export const m2Seats: Seat[] = []
export const m2SeatPitch = 0.583

// ── Register All Collision Solids on M2 (y = 3) ──
for (const r of m2Restrooms) {
  const site = frame(r),
    at = m2AmenitiesPlan.at(site)
  const back = -site.depth / 2 + 0.203,
    span = site.depth - 0.203
  at.block(M2_Y, 0, back - 0.101, site.width, 0.202, 0, r.h)
  let cursor = -site.width / 2
  const pier = (end: number) => at.block(M2_Y, (cursor + end) / 2, 0.101, end - cursor, span, 0, r.h)
  for (const e of vestibules(r)) {
    pier(e.u - m2LobbyWidth / 2)
    cursor = e.u + m2LobbyWidth / 2
    stop(
      site,
      e.id,
      e.u,
      0.068,
      1.751,
      1.143,
      r.kind === 'both' ? sakura : central,
      e.women
        ? ['女洗手间前室', 'Women’s Restroom Lobby', '女子お手洗前']
        : ['男洗手间前室', 'Men’s Restroom Lobby', '男子お手洗前'],
      [
        '检票内洗手间的入口，往里为隐私区。',
        'Entrance in the paid mezzanine. The washroom beyond the privacy screen is not accessible.',
      ],
      e.women ? ['女厕', '女子トイレ', 'Women restroom'] : ['男厕', '男子トイレ', 'Men restroom'],
    )
  }
  pier(site.width / 2)
}
for (const l of m2LockerBanks) {
  g.block(M2_Y, l.x, l.z, l.w, l.d, 0, l.h)
  lockerStop(m2AmenitiesPlan, { ...frame(l), id: l.id, ref: l.ref }, l.x < sakuraHall.x1 ? sakura : central)
}
for (const v of m2VendingBanks) {
  g.block(M2_Y, v.x, v.z, v.w, v.d, 0, v.h)
  const site = frame(v)
  const location = v.location,
    row = v.part ?? ['', '', '']
  for (const [index, p] of vendingPositions(v).entries()) {
    const n = ' ' + (index + 1)
    stop(
      site,
      p.id,
      p.u,
      site.depth / 2 + 1.011,
      p.w + 0.027,
      1.327,
      location,
      p.bin
        ? [row[0] + '回收箱', (row[1] ? row[1] + ' ' : '') + 'Recycling', row[2] + '分別回収ボックス']
        : [row[0] + '饮料机' + n, (row[1] ? row[1] + ' ' : '') + 'Drinks Machine' + n, row[2] + '飲料自動販売機' + n],
      p.bin
        ? ['饮料机旁的瓶罐分类回收口。', 'Can and bottle recycling next to the vending machines.']
        : ['检票区内的 curico 饮品自贩机。', 'A curico drinks machine on the paid mezzanine.'],
      p.bin ? ['垃圾箱', 'ごみ箱', 'recycle'] : ['自动贩卖机', '自贩机', '自販機', 'curico', 'vending'],
    )
  }
}
for (const b of m2Benches) {
  g.block(M2_Y, b.x, b.z, b.w, b.d, 0, b.h)
  const site = frame(b),
    pitch = m2SeatPitch,
    n = Math.floor(site.width / pitch),
    aisle = site.depth / 2 + 0.746
  for (let j = 0; j < n; j++) {
    const u = (j - (n - 1) / 2) * pitch
    m2Seats.push(chair(site, b.id + ':' + j, M2_Y, u, 0.072, 0, 0.4775, u, aisle))
  }
  const num = b.number ? ' ' + b.number : ''
  stop(
    site,
    b.id,
    0,
    aisle,
    pitch * n,
    0.648,
    b.location,
    ['候车长椅' + num, 'Waiting Bench' + num, 'ベンチ' + num],
    ['夹层内靠墙的木质休息座椅。', 'Wooden seats along the mezzanine wall.'],
    ['休憩', '候车席', 'bench'],
  )
}
for (const p of sakuraBurgundyPiers) {
  g.block(M2_Y, p.x, p.z, 1.12, 1.12, 0, 2.44)
}
for (const p of centralStonePilasters) {
  g.block(M2_Y, p.x, p.z, p.w, p.d, 0, p.h)
}
// 1F Carrara marble cheek pier on the west flank of #56 stairs (strictly south of M2
// z=-50.044, capped at h=2.88 below M2 slab, and >= 0.27 m west of stair rail x=83.35).
g.block(0, 82.96, -48.05, 0.24, 3.8, 0, 2.88)

// ── Camera Ceiling Envelopes (Exported for Clean Hookup in cameraCeilings.ts) ──
// `clear: 2.30` keeps third-person camera cleanly below the y=5.44 (M2+2.44) grid ceiling
// while `cameraCeilings.ts::room()` automatically punches holes for all M2->2F platform stairs.
function rectangle({ x0, z0, x1, z1 }: typeof crossing): Point[] {
  return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
}

export const m2CameraCeilings: readonly {
  readonly id: string
  readonly outline: Point[]
  readonly y: number
  readonly clear: number
  readonly top: number
}[] = [
  {
    id: 'sakurabashiM2Ceiling',
    outline: rectangle(sakuraHall), y: M2_Y, clear: 2.3, top: 5.75,
  },
  {
    id: 'centralM2Ceiling',
    outline: rectangle(centralHall), y: M2_Y, clear: 2.3, top: 5.75,
  },
  {
    id: 'southCrossingM2Ceiling',
    outline: [
      [crossing.x0,crossing.z0], [shiotsuruBay.x0,crossing.z0], [shiotsuruBay.x0,shiotsuruBay.z0],
      [shiotsuruBay.x1,shiotsuruBay.z0], [shiotsuruBay.x1,crossing.z0], [crossing.x1,crossing.z0],
      [crossing.x1,crossing.z1], [crossing.x0,crossing.z1],
    ], y: M2_Y, clear: 2.35, top: 5.75,
  },
  {
    id: 'loopArmCeiling',
    outline: rectangle(loopArm), y: M2_Y, clear: 2.3, top: 5.75,
  },
  {
    id: 'midoLoopM2Ceiling',
    outline: [
      [64.179, 34.284],
      [106.637, 34.284],
      [106.637, 44.817],
      [64.179, 44.817],
    ],
    y: M2_Y,
    clear: 2.42,
    top: 5.8,
  },
  {
    id: 'mido11M2Ceiling',
    outline: [
      [78.226, -56.884],
      [92.172, -56.884],
      [92.172, -50.044],
      [78.226, -50.044],
    ],
    y: M2_Y,
    clear: 2.42,
    top: 5.8,
  },
] as const

// ── Searchable Destination Pins (Zero CJK in English Strings) ──
g.pin(
  M2_Y,
  -109.2,
  -31.0,
  'sakurabashiM2Restroom',
  'rail',
  '樱桥口中2F 检票内洗手间',
  'Sakurabashi M2 Restrooms (Paid)',
  '桜橋口中2階通路 お手洗',
  '樱桥口中二层检票区西侧的男女洗手间，位于 7・8 与 9・10 番站台楼梯之间。',
  'Paid-zone restrooms on the west wall of Sakurabashi M2, between the stairs to platforms 7–8 and 9–10.',
  {arrival:[orientedRect(M2_Y,-109.2,-31,3.617,7.931,0)]},
)
g.pin(
  M2_Y,
  -39.4,
  -30.1,
  'centralM2Restroom',
  'rail',
  '中央口中2F 检票内洗手间',
  'Central M2 Restrooms (Paid)',
  '中央口中2階通路 お手洗',
  '中央口中二层检票区西侧的男女分设洗手间（9・10 番线北侧为女厕、南侧为男厕），毗邻中二层北侧大幅海报墙。',
  'Paid-zone restrooms along the west wall of the Central M2 mezzanine, with Women north of platforms 9–10 and Men immediately south.',
  {arrival:[orientedRect(M2_Y,-39.4,-30.1,3.793,5.743,0)]},
)
// ── Staff & Evening Commuter Meeting Points (All Cleanly Inside Open Walkways) ──
export const m2Staff: readonly (Spawn & { role: 'food' | 'retail' })[] = [
  // A-1 Bakery Sakurabashi M2 counter staff (inside bakery shop bay behind counter)
  { x: -95.3, y: M2_Y, z: crossingZ - 2.4, yaw: 0, role: 'food' },
  ...market.staff,
  shiotsuru.staff,
  // Onigiriya Hitotsubu counter staff
  { x: -53.6, y: M2_Y, z: crossingZ - 2.4, yaw: 0, role: 'food' },
  ...bagel.staff,
  // QB HOUSE Osaka Station Midosuji Loop M2 stylist
  { x: 96.4, y: M2_Y, z: 42.9, yaw: Math.PI, role: 'retail' },
] as const

export const m2MeetingPoints: readonly Spawn[] = [
  // Sakurabashi M2 commuters checking U-1 lockers, 5/6 board & A-1 Bakery
  { x: -110.2, y: M2_Y, z: 12.5, yaw: -Math.PI / 2 },
  { x: -109.6, y: M2_Y, z: 2.4, yaw: Math.PI / 2 },
  { x: -95.3, y: M2_Y, z: crossingZ - 0.52, yaw: Math.PI },
  // Central M2 commuters near S-2 lockers, Loop Line approach & North Jumbo
  { x: -40.4, y: M2_Y, z: 27.55, yaw: -Math.PI / 2 },
  { x: -37.2, y: M2_Y, z: 33.8, yaw: 0 },
  { x: -39.6, y: M2_Y, z: -43.6, yaw: -Math.PI / 2 },
  // Midosuji Loop M2 waiting near 4-wide B0 posters & QB HOUSE
  { x: 69.2, y: M2_Y, z: 42.4, yaw: 0 },
  { x: 97.6, y: M2_Y, z: 39.8, yaw: 0 },
  // Midosuji 11-Track M2 Thunderbird travelers checking Hokuriku posters
  { x: 84.4, y: M2_Y, z: -55.0, yaw: Math.PI },
] as const
