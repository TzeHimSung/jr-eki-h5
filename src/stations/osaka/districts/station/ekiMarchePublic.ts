import { orientedRect, type Point } from '../../../../core/world.ts'
import type { Site, floorplan } from '../../../../kit/floorplan.ts'
import { concourseShop } from '../../station/concourseShop.ts'
import { diningArea, encloseSeats } from '../../station/diningLayout.ts'
import { equipment, type Machine, type RoomName } from '../../station/publicEquipmentLayout.ts'

const north = Math.PI,
  east = north / 2,
  west = -east
type Plan = ReturnType<typeof floorplan>

// The six mall openings are public entrances. The seventh connection
// at x=-48 is the JR fare line; no exterior passage crosses that line.
export const ekiEntrances = [
  { n: 1, x: -66.28, z: -59.715, yaw: north, width: 2.24, to: 'LUCUA 1100' },
  { n: 2, x: -56.03, z: 29.34, yaw: 0, width: 3.86, to: 'BIO-RAL' },
  { n: 3, x: -66.275, z: 42.025, yaw: 0, width: 2.25, to: 'fiveran' },
  { n: 4, x: -73.525, z: 36.674, yaw: 0, width: 3.45, to: 'Starbucks' },
  { n: 5, x: -79.527, z: -28.7, yaw: west, width: 2.9, to: 'Restaurant Street' },
  { n: 6, x: -79.527, z: -51.67, yaw: west, width: 2.66, to: 'West Passage' },
].map((p) => ({ ...p, id: 'ekiDoor' + p.n, height: p.n === 4 ? 2.74 : 3.768 }))

type Screen = Site & { width: number; glass: boolean }
const doors = ekiEntrances
// Turn in the transverse aisle between the north shops. The old straight
// run would cross both a food counter and its glazed boundary.
export const ekiGuidance: Point[] = [
  [doors[0].x, doors[0].z + 0.354],
  [doors[0].x, -51.627],
  [-55.36, -51.627],
  [-55.36, 46],
]
const x2 = doors[1].x - doors[1].width / 2,
  X2 = doors[1].x + doors[1].width / 2
export const screens: Screen[] = [
  { x: -75.32, z: -59.715, yaw: north, width: 2.18, glass: true },
  { x: -52.124, z: -59.715, yaw: north, width: 7.63, glass: false },
  { x: -48.376, z: -55.17, yaw: west, width: 9.068, glass: false },
  { x: -79.527, z: 27.385, yaw: west, width: 8.37, glass: true },
  { x: (x2 - 59.82) / 2, z: doors[1].z, yaw: 0, width: x2 + 59.82, glass: true },
  { x: (X2 - 48.348) / 2, z: doors[1].z, yaw: 0, width: -48.348 - X2, glass: true },
  { x: -48.376, z: 26.27, yaw: west, width: 5.981, glass: false },
]

type LobbyKind = 'women' | 'men' | 'powder' | 'smoking' | 'nursing'
export type Lobby = ReturnType<typeof vestibule>
function vestibule(
  plan: Plan,
  kind: LobbyKind,
  id: string,
  names: RoomName,
  x: number,
  z0: number,
  z1: number,
  depth: number,
) {
  const yaw = kind === 'men' || kind === 'smoking' ? west : east
  const site = { x, z: (z0 + z1) / 2, width: z1 - z0, depth, yaw, height: 3.769 }
  const room = concourseShop(plan, site, id, names)
  const door = room.entrance(0, 1.634, 0.192, 0.094)
  const vanity = diningArea(plan, id, 0, site)
  const privacy = kind !== 'smoking' && kind !== 'powder'
  const returnDepth = privacy ? 0.809 : 0.486
  if (kind === 'powder') {
    vanity.table(0, -depth + 0.807, 'counter', 3, 0, 1, 0.675)
    encloseSeats(vanity.seats, room.inside)
  } else {
    room.solid(0, -depth + 0.211 + returnDepth / 2, site.width - 0.42, returnDepth, privacy ? 3.76 : 1.119)
  }
  const text: Record<LobbyKind, [string, string]> = {
    women: [
      '女洗手间入口，内侧有遮挡视线的折墙。',
      'Women’s restroom vestibule. A privacy return screens the rooms beyond.',
    ],
    men: [
      '男洗手间入口，内侧有遮挡视线的折墙。',
      'Men’s restroom vestibule. A privacy return screens the rooms beyond.',
    ],
    powder: [
      '女洗手间旁的梳妆区，有拱镜、壁灯和座椅。',
      'Seats at the arched vanity mirrors beside the women’s restroom.',
    ],
    nursing: [
      '西北服务廊的母婴室前厅，内侧为私密空间。',
      'Nursing room vestibule in the northwest passage. The inner booths are private.',
    ],
    smoking: ['西北服务廊东侧独立的玻璃隔间。', 'An enclosed, glazed room on the east side of the service passage.'],
  }
  room.register(0, kind === 'powder' ? -depth + 1.933 : privacy ? -0.817 : -1.065, ...text[kind], [])
  return { site, kind, id, door, vanity, privacy, returnDepth, inside: room.inside }
}

export function publicAccess(plan: Plan) {
  const g = plan.at()
  function point(
    id: string,
    x: number,
    z: number,
    w: number,
    d: number,
    title: RoomName,
    zh: string,
    en: string,
    aliases: string[] = [],
  ) {
    g.pin(0, x, z, id, 'mall', ...title, zh, en, {
      arrival: [orientedRect(0, x, z, w, d, 0)],
      aliases,
    })
  }
  for (const p of ekiEntrances) {
    const frame = plan.at(p)
    const jamb = 0.186
    // The parked hinged glass projects 0.55 m either side of the jamb.
    for (const s of [-1, 1]) frame.block(0, (s * (p.width - jamb)) / 2, 0, jamb, 1.144, 0, p.height)
    frame.pin(
      0,
      0,
      0,
      p.id,
      'mall',
      'Eki Marche 大阪 ' + p.n + ' 号门',
      'Eki Marché Entrance ' + p.n,
      'エキマルシェ大阪 ' + p.n + '番出入口',
      '公共商廊出入口，不经过 JR 检票口。',
      'Public entrance near ' + p.to + ', separate from the JR ticket gate.',
      {
        arrival: [orientedRect(0, p.x, p.z, p.width - 0.35, 1.55, p.yaw)],
        aliases: ['エキマルシェ ' + p.n + '号門'],
      },
    )
  }
  for (const s of screens) g.block(0, s.x, s.z, s.width, 0.191, s.yaw, 3.766)
  g.lane(0, -80.705, -59.4, -80.705, 39.7, 5)

  const lobbies = [
    vestibule(
      plan,
      'women',
      'ekiWomen',
      ['Eki Marche 女洗手间', 'Eki Marché Women', 'エキマルシェ大阪 女性用トイレ'],
      -76.41,
      -42.3,
      -39.8,
      2.56,
    ),
    vestibule(
      plan,
      'powder',
      'ekiPowder',
      ['Eki Marche 梳妆间', 'Eki Marché Powder Room', 'エキマルシェ大阪 パウダールーム'],
      -76.41,
      -44.86,
      -42.3,
      3.21,
    ),
    vestibule(
      plan,
      'nursing',
      'ekiNursing',
      ['Eki Marche 母婴室前厅', 'Eki Marché Nursing Room Lobby', 'エキマルシェ大阪 授乳室'],
      -76.41,
      -47.21,
      -44.86,
      3.21,
    ),
    vestibule(
      plan,
      'men',
      'ekiMen',
      ['Eki Marche 男洗手间', 'Eki Marché Men', 'エキマルシェ大阪 男性用トイレ'],
      -74.12,
      -50.34,
      -47.4,
      2.62,
    ),
    vestibule(
      plan,
      'smoking',
      'ekiSmoking',
      ['Eki Marche 吸烟室', 'Eki Marché Smoking Room', 'エキマルシェ大阪 喫煙室'],
      -74.12,
      -47.4,
      -44.54,
      2.62,
    ),
  ]
  // The 11/30 notice supersedes the earlier repair. The 12/22 smoking
  // room outage is later, and does not close any adjoining vestibule.
  const accessible = { x: -76.41, z: -48.335, yaw: east, width: 2.25, depth: 3.21 }
  plan.at(accessible).block(0, 0, -accessible.depth / 2, accessible.width, accessible.depth, 0, 3.775)
  point(
    'ekiAccessible',
    accessible.x + 1.057,
    accessible.z,
    1.479,
    1.931,
    [
      'Eki Marche 多功能洗手间（停用）',
      'Eki Marché Accessible Restroom (closed)',
      'エキマルシェ大阪 多目的トイレ 使用中止',
    ],
    '设备故障，11 月 30 日起暂停使用。',
    'Closed for repairs since November 30.',
    ['无障碍卫生间', 'だれでもトイレ'],
  )
  g.block(0, -78.015, -49.9, 3.21, 0.88, 0, 3.766)
  const { devices, atm } = equipment(plan)
  function cash(id: string, site: Site, title: RoomName) {
    const m: Machine = {
      ...site,
      y: 0,
      id,
      w: 0.942,
      d: 0.74,
      h: 2.166,
      style: 'atm',
      brand: 'ATM',
      color: 0x295463,
      label: 'Cash Services',
    }
    devices.push(m)
    const [x, z] = plan.at(m).point(0, 1.451)
    point(id, x, z, 0.93, 0.91, title, title[0] + '。', title[1] + '.', [
      '取款机',
      'ATM',
      'エキマルシェ大阪 ATM',
      'EKI MARCHE ATM',
      'EKI MARCHÉ ATM',
    ])
  }
  cash('ekiWestAtm', { x: -77.375, z: -49.953, yaw: north }, [
    '西北服务廊 ATM',
    'West Passage ATM',
    'エキマルシェ 西サービス通路 ATM',
  ])
  cash('ekiInfoAtm', { x: -50.028, z: -9.656, yaw: west }, [
    '问讯台旁 ATM',
    'Eki Marché Information ATM',
    'エキマルシェ インフォメーション横 ATM',
  ])
  point(
    'ekiWestAed',
    -78.565,
    -51.37,
    0.933,
    1.607,
    ['西北服务廊 AED', 'West Passage AED', 'エキマルシェ 西サービス通路 AED'],
    '位于西北服务廊北端，紧邻 ATM。',
    'Beside the ATM at the north end of the service passage.',
    ['急救柜', '除颤器', 'エキマルシェ大阪 西 AED', 'EKI MARCHE West AED', 'EKI MARCHÉ West AED'],
  )
  point(
    'ekiNorthInfo',
    -51.575,
    -6.044,
    1.68,
    3.663,
    ['Eki Marche 问讯台', 'Eki Marché Information', 'エキマルシェ大阪 インフォメーション'],
    'JR 检票口外北侧的编木纹柜台，受理至 23:00。',
    'The illuminated woven counter north of the JR gate, staffed until 23:00.',
    ['问讯处', '案内所'],
  )
  point(
    'ekiInfoAed',
    -51.499,
    -8.644,
    1.613,
    0.739,
    ['Eki Marche 问讯台 AED', 'Eki Marché Information AED', 'エキマルシェ インフォメーション AED'],
    '问讯台和 ATM 之间的急救柜。',
    'Emergency cabinet between the counter and the ATM.',
    ['急救柜', '除颤器', 'エキマルシェ大阪 案内所 AED', 'EKI MARCHE Information AED'],
  )

  const exchange = { x: -48.841, z: -18.63, yaw: west }
  const shelves = Array.from({ length: 3 }, (_, i) => ({ x: -51.587, z: -27.49 + 2.619 * i, yaw: Math.PI }))
  for (const s of shelves) g.block(0, s.x, s.z, 2.16, 0.69, 0, 1.273)
  g.block(0, exchange.x, exchange.z, 0.862, 0.886, 0, 2.225)
  point(
    'ekiSevenExchange',
    -50.422,
    exchange.z,
    1.334,
    1.039,
    ['Heart-in · 外币兑换机', 'Heart-in · Currency Exchange', 'エキマルシェ ハートイン 外貨両替機'],
    '在便利店里，与 ATM 分开。',
    'Inside the convenience store, separate from the ATM.',
    [
      '换汇',
      'Money Exchange',
      'G02 外貨両替機',
      'G02 Exchange',
      'エキマルシェ大阪 外貨両替機',
      'EKI MARCHE Exchange',
      'EKI MARCHÉ Exchange',
    ],
  )
  atm({ x: -48.826, y: 0, z: -20.114, yaw: west, id: 'ekiSevenAtm' }, 'seven', [
    'Eki Marche 内 Heart-in',
    'Eki Marché Heart-in',
    'エキマルシェ ハートイン',
  ])
  point(
    'ekiSevenTill',
    -51.923,
    -16.581,
    1.457,
    1.688,
    ['Heart-in · 收银台', 'Eki Marché Heart-in Till', 'エキマルシェ ハートイン レジ'],
    '商场内便利店的南端柜台。',
    'Checkout at the south end of the convenience store.',
    ['G02 レジ', 'G02 Checkout', '结账', 'エキマルシェ大阪 ハートイン レジ', 'EKI MARCHE Heart-in Till'],
  )
  const kiosk = { x: -48.906, z: -12.978, yaw: west, w: 4.328, d: 0.943 }
  g.block(0, kiosk.x, kiosk.z, kiosk.d, kiosk.w, 0, 2.182)
  point(
    'ekiCapsules',
    -50.5,
    -13.625,
    1.574,
    2.566,
    ['Eki Marche 扭蛋机', 'Eki Marché Capsule Machines', 'エキマルシェ大阪 ガチャガチャ'],
    '服务角的扭蛋机，旁边是冷冻食品机。',
    'Capsule dispensers beside the frozen food machine.',
    ['ガシャポン', 'gachapon'],
  )
  point(
    'ekiFrozen',
    -50.5,
    -11.525,
    1.574,
    1.24,
    ['Eki Marche 冷冻食品机', 'Eki Marché Frozen Food Vending', 'エキマルシェ大阪 冷凍自販機'],
    '服务角的冷冻食品自动售货机。',
    'Frozen meals from the machine in the service corner.',
    ['自動販売機', '售货机'],
  )
  return { lobbies, devices, exchange, kiosk, accessible, shelves }
}
export type EkiServices = ReturnType<typeof publicAccess>
