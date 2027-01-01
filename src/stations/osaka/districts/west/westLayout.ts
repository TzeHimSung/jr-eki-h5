import { herbisAt, terminalRun } from './herbisLayout.ts'
import { corner } from '../interiors/interiorLayout.ts'
import { floorplan, wallRuns } from '../../../../kit/floorplan.ts'
import { footprint, localPoint, orientedRect, type Point, type Rect } from '../../../../core/world.ts'

export type Frontage = [id: string, shop: string, sign: string, bg: string, ink: string, glass: number]
export type StreetFlagship = {
  title: string
  sub: string
  bg: string
  ink: string
  trim: number
  accent: number
  canopy: number
}
export const westSide: Frontage[] = [
  ['7db6a1f4', 'HERBIS PLAZA ENT', '大阪四季劇場', '#292323', '#ffe5ba', 0x928479],
  ['c0fcb54b', 'HERBIS PLAZA', 'HERBIS OSAKA', '#312822', '#fbdfa2', 0x928b7c],
  ['51acab0d', 'HERBIS OSAKA', 'ハービスホール', '#39342d', '#e8c680', 0x897667],
  ['ddb54323', 'HERBIS OSAKA', 'ハービス大阪', '#312822', '#dfbc8c', 0x827668],
  ['e8020f1e', 'HERBIS OSAKA', 'ハービス大阪', '#312822', '#f4ddbf', 0x978576],
  ['bb821372', 'HILTON PLAZA', 'EAST', '#3f281c', '#ffdfb1', 0x967463],
  ['a35e5411', 'HILTON PLAZA', 'WEST', '#192934', '#ecdfc3', 0x39536b],
  ['5ee6e0d5', '大阪駅前第１ビル', 'OSAKA EKIMAE  1', '#264433', '#e3ecd5', 0x49644a],
  ['a92e275e', '大阪駅前第２ビル', 'OSAKA EKIMAE  2', '#754332', '#f4debc', 0x746053],
  ['f62b1869', '大阪駅前第３ビル', 'OSAKA EKIMAE  3', '#223751', '#f7f8e3', 0x485967],
  ['c1d78a73', '大阪駅前第４ビル', 'OSAKA EKIMAE  4', '#2d425b', '#eee6ce', 0x5d7488],
]
// Verified 2026-12 street-level flagship entrances along Nishi-Umeda (Hilton Plaza East/West & HERBIS).
export const streetFlagships: Record<string, Record<number, StreetFlagship>> = {
  '7db6a1f4': {
    13: {
      title: 'GUCCI',
      sub: 'GUCCI OSAKA',
      bg: '#232122',
      ink: '#f7f1e4',
      trim: 0x3a3430,
      accent: 0xd9c292,
      canopy: 0x2c2827,
    },
    18: {
      title: 'HERBIS PLAZA ENT',
      sub: '大阪四季劇場 · BILLBOARD LIVE',
      bg: '#292323',
      ink: '#ffe5ba',
      trim: 0x4a3d33,
      accent: 0xdfb97a,
      canopy: 0x332b29,
    },
    40: {
      title: 'TIFFANY & CO.',
      sub: 'HERBIS PLAZA ENT',
      bg: '#2c8a83',
      ink: '#fbfaf5',
      trim: 0x4b5458,
      accent: 0xdbe6e3,
      canopy: 0x354246,
    },
  },
  c0fcb54b: {
    14: {
      title: 'JACOB COHËN',
      sub: 'HERBIS PLAZA 1F',
      bg: '#1e2a3b',
      ink: '#f3ebd8',
      trim: 0x35445a,
      accent: 0xd4b986,
      canopy: 0x293545,
    },
    36: {
      title: 'EMPORIO ARMANI',
      sub: 'HERBIS PLAZA 1F',
      bg: '#202327',
      ink: '#eef1f5',
      trim: 0x3d4249,
      accent: 0xcfd6de,
      canopy: 0x2b2f35,
    },
    38: {
      title: 'HERBIS PLAZA',
      sub: 'BLT STEAK OSAKA · B1–4F',
      bg: '#2f2620',
      ink: '#fae0a5',
      trim: 0x574434,
      accent: 0xd9b374,
      canopy: 0x3c322b,
    },
    42: {
      title: 'Louis Poulsen',
      sub: 'HERBIS PLAZA 1F',
      bg: '#282e34',
      ink: '#f5edd9',
      trim: 0x454e57,
      accent: 0xe2cca0,
      canopy: 0x343b42,
    },
  },
  '51acab0d': {
    7: {
      title: 'THE RITZ-CARLTON, OSAKA',
      sub: 'ザ・リッツ・カールトン大阪',
      bg: '#182233',
      ink: '#ecd190',
      trim: 0x2e3b4e,
      accent: 0xdab972,
      canopy: 0x212c3e,
    },
    9: {
      title: 'HERBIS OSAKA',
      sub: 'ハービスホール · HERBIS HALL',
      bg: '#37312a',
      ink: '#efd08c',
      trim: 0x54483a,
      accent: 0xd9b975,
      canopy: 0x423a31,
    },
  },
  bb821372: {
    6: {
      title: 'HILTON OSAKA',
      sub: 'ヒルトン大阪 · HILTON PLAZA EAST',
      bg: '#34241c',
      ink: '#fae0b4',
      trim: 0x533e31,
      accent: 0xdcb982,
      canopy: 0x392b23,
    },
    9: {
      title: 'ROLEX',
      sub: 'ROLEX BOUTIQUE HILTON PLAZA',
      bg: '#0f4c34',
      ink: '#f0d78d',
      trim: 0x1e5c42,
      accent: 0xe0c072,
      canopy: 0x183c2d,
    },
    10: {
      title: 'HERMÈS',
      sub: 'OSAKA HILTON PLAZA',
      bg: '#4a2b1d',
      ink: '#fce7c8',
      trim: 0x6b412c,
      accent: 0xe6b67c,
      canopy: 0x3d2419,
    },
    19: {
      title: 'HILTON PLAZA EAST',
      sub: 'ヒルトンプラザ イースト · HERMÈS / ROLEX',
      bg: '#38241b',
      ink: '#ffdfb1',
      trim: 0x5b3f30,
      accent: 0xdfb97f,
      canopy: 0x3d2b22,
    },
  },
  a35e5411: {
    2: {
      title: 'LOUIS VUITTON',
      sub: 'HILTON PLAZA WEST',
      bg: '#241a15',
      ink: '#f4ddb0',
      trim: 0x463428,
      accent: 0xdfb97a,
      canopy: 0x2e221c,
    },
    3: {
      title: 'BVLGARI',
      sub: 'OSAKA HILTON PLAZA',
      bg: '#1e1b18',
      ink: '#eed59e',
      trim: 0x3c352d,
      accent: 0xe1c180,
      canopy: 0x2b2621,
    },
    4: {
      title: 'LOUIS VUITTON',
      sub: 'OSAKA HILTON PLAZA',
      bg: '#241a15',
      ink: '#f4ddb0',
      trim: 0x463428,
      accent: 0xdfb97a,
      canopy: 0x2e221c,
    },
    7: {
      title: 'HILTON PLAZA WEST',
      sub: 'ヒルトンプラザ ウエスト · LV / BVLGARI',
      bg: '#192934',
      ink: '#ecdfc3',
      trim: 0x2e4555,
      accent: 0xd8be8c,
      canopy: 0x223340,
    },
  },
}

export const jamb = { offset: 2.01, width: 0.18, depth: 0.21, at: 0.27, height: 3.06 }
export function westDoorFrames(sites: { id: string; ring: Point[] }[]) {
  const out: Rect[] = []
  for (const [id] of westSide) {
    const site = sites.find((s) => s.id.startsWith('bldg_' + id))
    if (!site) continue
    wallRuns(site.ring, (x, z, yaw, len, i) => {
      if (len < 11 || terminalRun(id, i)) return
      for (const d of [-1, 1]) {
        const [X, Z] = localPoint(x, z, yaw, d * jamb.offset, jamb.at)
        out.push({ ...orientedRect(0, X, Z, jamb.width, jamb.depth, yaw), height: 3.1 })
      }
    })
  }
  return out
}

export const west = floorplan()
const g = west.at()
// JP Tower street perimeter and access from the JR West Gate. The station
// hotel, retained postal structure and retail galleries surround one void.
export const jpFootprint: Point[] = [
  [-340, 131],
  [-309, 50],
  [-180, 51],
  [-179, 98],
  [-194, 98],
  [-194, 118],
  [-266, 118],
]
g.polygon(0, jpFootprint, 'gallery')
g.passage(
  0,
  [
    [-312, 46],
    [-245, 46],
    [-217, 47],
    [-179, 47],
  ],
  9,
  'gallery',
)
g.passage(
  0,
  [
    [-324, 56],
    [-337, 97],
    [-344, 129],
  ],
  6,
)
g.passage(
  0,
  [
    [-334, 69],
    [-324, 56],
    [-311, 46],
  ],
  7,
)
g.passage(
  0,
  [
    [-320, 125],
    [-266, 121],
    [-228.9, 118.1],
    [-178, 117],
    [-175, 68],
  ],
  9,
)
g.passage(
  0,
  [
    [-189, 46],
    [-175, 60],
    [-176, 111],
  ],
  6,
)
// Real 1F Yotsubashi-suji east entrance corridor between TOBI SHOP (z<=61.5) & FOXEY/MIKIMOTO (z>=65.0).
g.passage(
  0,
  [
    [-184, 63.25],
    [-175, 63.25],
  ],
  3.2,
  'gallery',
)
export const kitteEastPortal = { x: -179.5, z: 63.25, width: 3.5 }
export const kitteEastBays = [
  [51.2, 61.45, 2],
  [65.05, 97.95, 6],
].flatMap(([lo, hi, n]) => {
  const depth = (hi - lo) / n
  return Array.from({ length: n }, (_, i) => {
    const z = lo + depth * (i + 0.5)
    const x0 = -179.96, x1 = -179.22
    const block = g.block(0, (x0 + x1) / 2, z, x1 - x0, depth, 0, 5.31)
    return { z, depth, x0, x1, block }
  })
})
export const kitteEastTrees: Point[] = [
  [-173.4, 69],
  [-173.4, 79],
  [-173.4, 89],
  [-173.4, 97],
]
for (const [tx, tz] of kitteEastTrees) g.block(0, tx, tz, 0.96, 0.96, 0, 4.2)
// Historic 18 m bay with two public entrance pockets at its sides.
// Sidelights behind the automated West Gate entrance. The doors slide in
// front of these panes; the clear opening is the central five metres.
export const kittePockets: Point[] = [
  [-228, -218.5],
  [-213.5, -211],
]
export const kitteMullion = 0.094
for (const [x, X] of kittePockets) g.block(0, (x + X) / 2, 51, X - x, 0.31)
// The pizzeria already owns a full-height glazed elevation, not just its
// opening. The remaining vitrines are shallow, closed display cases. Step
// their backs forward at the chocolate shop's 51 m rear wall.
export const kitteChocolate = { x: -259, z: 57.2, width: 11, depth: 12.4 }
export const kitteNorthBays = [
  [jpFootprint[1][0], corner.site.x - corner.w / 2],
  [corner.site.x + corner.w / 2, kittePockets[0][0] - kitteMullion / 2],
  [kittePockets[1][1] + kitteMullion / 2, jpFootprint[2][0]],
].flatMap(([lo, hi]) => {
  const n = Math.round((hi - lo) / 5.5), width = (hi - lo) / n
  return Array.from({ length: n }, (_, i) => {
    const x = lo + width * (i + 0.5)
    const z0 = 50.38, z1 = Math.abs(x - kitteChocolate.x) < (width + kitteChocolate.width) / 2
      ? kitteChocolate.z - kitteChocolate.depth / 2 - 0.02 : 51.13
    const block = g.block(0, x, (z0 + z1) / 2, width, z1 - z0, 0, 5.31)
    return { x, width, z0, z1, block }
  })
})
g.block(0, -216, 91, 18, 18)
g.block(0, -216, 81.7, 18.24, 0.72)
g.block(0, -227.5, 68, 4.2, 11.6)
g.block(0, -252, 105, 37, 23)
g.block(0, -295, 98, 41, 43)
g.block(0, kitteChocolate.x, kitteChocolate.z, kitteChocolate.width, kitteChocolate.depth)
g.block(0, -186, 81, 12, 32)
g.block(0, -197, 56.5, 28, 10)
g.block(0, -240, 58, 24, 13)
g.block(0, -236, 99, 5.9, 10)
// Twin red & navy Japan Post Posukuma mailboxes along south 1F Post Office frontage
g.block(0, -236.35, 116.78, 2.34, 0.56, 0, 1.8)
// KITTE Osaka 1F Atrium "Merry go Christmas 2026" 5 m wooden karakuri toy tree carousel dais
export const kitteTree = { x: -207.0, z: 72.0, r: 1.95 }
west.fixtures.push({
  ...footprint(
    0,
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4 + Math.PI / 8
      return [kitteTree.x + Math.cos(a) * kitteTree.r, kitteTree.z + Math.sin(a) * kitteTree.r]
    }),
  ),
  height: 5.5,
})
for (const y of [6, 12]) {
  g.floor(y, -300, 51, -179.5, 58, 'gallery')
  g.floor(y, -300, 58, -230, 112, 'gallery')
  g.floor(y, -203, 58, -179.5, 98, 'gallery')
  g.floor(y, -230, 81, -203, 112, 'gallery')
  g.block(y, -216, 91, 18, 18)
  g.block(y, -216, 81.7, 18.24, 0.72)
  g.block(y, -190, 80, 10, 31)
  g.block(y, -254, 58.5, 34, 14.5)
  g.block(y, -262, 100, 51, 24)
  g.block(y, -293.5, 76.9, 11.9, 49)
  for (const [x, z] of [
    [-234, 56],
    [-200, 56],
    [-236.5, 85],
    [-201, 85],
  ])
    g.block(y, x, z, 0.86, 0.86)
  g.lane(y, -282, 75, -245, 75, 7)
  g.lane(y, -236, 55, -201, 55, 6)
  // Clear bidirectional lanes along KITTE 2F/3F East & South Atrium Galleries
  g.lane(y, -182.5, 55, -182.5, 96, 8)
  g.lane(y, -198.2, 82, -198.2, 96, 4)
  g.lane(y, -232, 106, -205, 106, 7)
}
g.stairs(0, -233.7, 67.8, -233.7, 78, 2.61, true)
g.stairs(6, -199.4, 79, -199.4, 67, 2.5, true)
g.stairs(-6, -194, 117, -194, 105, 2.53, true)
g.passage(
  -6,
  [
    [-194, 116],
    [-202, 128],
    [-215, 136.4],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [-295, 129.7],
    [-286, 120.6],
    [-274, 117],
  ],
  8,
  'subway',
)
g.floor(-6, -299, 68, -189, 120, 'underground')
g.lane(0, -279, 69, -237, 69, 7)
g.lane(0, -216, 44, -216, 79, 10)
g.lane(0, -230, 112, -230, 80, 5)
g.lane(-6, -291, 95, -198, 95, 10)
g.pin(
  0,
  -230,
  114,
  'postOffice',
  'view',
  '大阪中央邮局',
  'Osaka Central Post Office',
  '大阪中央郵便局',
  '西口前的旧大阪中央邮局局舍有一部分被保留、移设到中庭。营业窗口位于商场一楼南侧。',
  'The south side of KITTE houses the postal counter. Part of the original post office stands inside the atrium.',
)
g.pin(
  6,
  -244,
  73,
  'kitteJapan',
  'mall',
  'KITTE 地方特产街',
  'KITTE Feel Japan Journey',
  'KITTE大阪 2F',
  '围绕挑空中庭的二楼回廊汇集了日本各地的特产店。',
  'The second-floor galleries around the atrium host regional food and craft shops.',
)
g.pin(
  12,
  -244,
  73,
  'kitteThird',
  'mall',
  'KITTE 大阪 3F 工艺生活',
  'KITTE Osaka 3F',
  'KITTE大阪 3F',
  '三楼回廊汇集了今治毛巾、石见银山群言堂、天埜真珠、盆栽园艺与文创店铺。',
  'The third-floor galleries feature Japanese craft, Imabari towels, pearl jewellery, botanicals and character goods.',
)

// G- and 6-series entrances connect the public spine along Garden Avenue.
// OSM w1318982038 and w1323837466 include the turn at Nishi-Umeda.
export const gardenAvenue: Point[] = [
  [-114.9, 135.9],
  [-130.3, 150],
  [-159.1, 142.7],
  [-169.2, 138.3],
  [-216.9, 136.4],
  [-239.6, 136.5],
  [-281.1, 141.2],
  [-353.4, 163.3],
  [-606, 192.6],
]
g.passage(-6, gardenAvenue, 10.8, 'subway')
g.passage(
  -6,
  [
    [-130.3, 150],
    [-134.9, 168.5],
    [-148.4, 193.9],
    [-168, 226.5],
    [-256.4, 358.3],
  ],
  12,
  'subway',
)
g.passage(
  -6,
  [
    [-93.3, 191.1],
    [-104.1, 192.9],
    [-110.7, 196.2],
    [-115.9, 201.1],
    [-143.5, 242.5],
    [-168, 226.5],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [-130.4, 223],
    [-135.3, 219.8],
    [-129.8, 207.6],
    [-148.4, 193.9],
  ],
  7,
  'subway',
)
g.passage(
  -6,
  [
    [-159, 143],
    [-178.7, 157.7],
    [-207, 164],
    [-246, 165],
    [-285, 177],
  ],
  7,
  'subway',
)
g.passage(
  -6,
  [
    [-217.8, 152],
    [-217, 136],
  ],
  8,
  'subway',
)
g.passage(
  -6,
  [
    [-166, 224],
    [-184, 210],
    [-195, 190],
    [-212, 169],
  ],
  10,
  'subway',
)
g.passage(
  -6,
  [
    [-262, 145],
    [-265, 161],
    [-268, 187],
  ],
  10,
  'subway',
)
g.passage(
  -6,
  [
    [-338, 157],
    [-347, 173],
    [-368, 181],
  ],
  8,
  'subway',
)
g.passage(
  -6,
  [
    [-430, 173],
    [-450, 194],
    [-477, 199],
    [-538, 212],
    [-560, 198],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [-481, 179],
    [-478, 199],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [-480, 187],
    [-467, 189],
    [-465, 196],
  ],
  7,
  'subway',
)
g.passage(
  -6,
  [
    [-136, 215],
    [-107, 204],
    [-92.8, 188],
  ],
  8,
  'subway',
)
for (const [y, u, v, U, V, n] of [
  [-6, -196, 138, -264, 140, 9],
  [-6, -273, 140, -350, 162, 9],
  [-6, -365, 164, -501, 181, 15],
  [-6, -139, 181, -214, 295, 18],
  [-6, -221, 165, -277, 174, 6],
  [-6, -449, 195, -533, 211, 9],
])
  g.lane(y, u, v, U, V, n)
g.passage(
  0,
  [
    [-185, 155],
    herbisAt(34.1, 1.741),
    herbisAt(23.3, 2.105),
    herbisAt(-24.645, 2.105),
    [-315, 164],
    [-338, 174],
    [-367, 183],
    [-423, 183],
    [-478, 191],
    [-560, 202],
  ],
  8,
)
g.passage(
  0,
  [
    [-179, 151],
    [-178, 165],
    [-175, 179],
    [-162, 189],
  ],
  5.4,
)
g.passage(
  0,
  [
    [-190, 157],
    [-178, 155],
    [-172, 150],
  ],
  5,
)
g.passage(
  0,
  [
    [-126, 196],
    [-120, 187],
    [-114, 182],
    [-76, 181],
    [-60, 181],
  ],
  7,
)
g.passage(
  0,
  [
    [-129, 203],
    [-135.4, 215.7],
    [-140, 224],
    [-149, 231],
  ],
  6,
)
g.passage(
  0,
  [
    [-436, 156],
    [-499, 162],
    [-578, 174],
  ],
  5.8,
)
g.passage(
  -6,
  [
    [-426, 154.8],
    [-424, 172],
  ],
  6,
  'subway',
)
g.passage(
  -6,
  [
    [-557, 199],
    [-541, 202],
  ],
  7,
  'subway',
)
g.passage(
  -6,
  [
    [-321, 161.3],
    [-312, 151],
  ],
  7,
  'subway',
)
g.stairs(-6, -129.8, 207.6, -135.4, 215.7, 1.27)
g.stairs(-6, -178.7, 157.7, -189.9, 159.3, 1.65)
g.stairs(-6, -319.4, 160.7, -328.8, 163.5, 1.34)
g.stairs(-6, -471.8, 189.1, -480.7, 190.6, 1.54)
g.stairs(-6, -541.4, 202, -557.1, 203.6, 1.49)
g.lane(0, -316, 165, ...herbisAt(-21.8, 1.401), 6)
g.lane(0, -411, 181, -521, 198, 13)
g.pin(
  0,
  -529,
  197.8,
  'herbisOsaka',
  'mall',
  'HERBIS 大阪',
  'Herbis Osaka',
  'ハービスOSAKA',
  '大阪四季剧场位于相邻的 HERBIS ENT。花园大道将两栋楼的地下层与大阪站相连。',
  'The western Herbis complex connects back to Osaka Station by way of Garden Avenue.',
)
g.pin(
  -6,
  -195,
  190,
  'hiltonWest',
  'mall',
  '希尔顿广场西馆',
  'Hilton Plaza West',
  'ヒルトンプラザ ウエスト',
  '西梅田站西侧的商业回廊，向北通往 HERBIS 和花园大道。',
  'West of Nishi-Umeda Station. The underground arcade continues north to Herbis and Garden Avenue.',
)
g.pin(
  -6,
  -107,
  204,
  'hiltonEast',
  'mall',
  '希尔顿广场东馆',
  'Hilton Plaza East',
  'ヒルトンプラザ イースト',
  '从东馆前往四桥线西梅田站，也可沿地下街返回大阪站。',
  'The eastern plaza links the Yotsubashi Line at Nishi-Umeda with the Osaka Station passages.',
)

// City block numbers run west to east. The third and fourth share the
// diagonal between the Dia Mall passage and the Kitashinchi concourse.
export const ekimae = [
  { x: -156, z: 363, yaw: -0.565, n: 1 },
  { x: -52, z: 434, yaw: -0.56, n: 2 },
  { x: 44, z: 463, yaw: -0.55, n: 3 },
  { x: 79, z: 383, yaw: -0.41, n: 4 },
]
g.passage(
  -6,
  [
    [-4, 250],
    [-64, 344],
    [-132, 451],
  ],
  13,
  'subway',
)
g.passage(
  -6,
  [
    [-4, 250],
    [8, 261],
    [27, 311],
    [22, 397],
    [-6, 508],
  ],
  12,
  'subway',
)
g.passage(
  -6,
  [
    [-64, 344],
    [22, 397],
    [67, 424],
    [134, 457],
  ],
  10,
  'subway',
)
g.passage(
  -6,
  [
    [-256, 358],
    [-132, 451],
    [-50, 508],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [-182, 323],
    [-127, 357],
    [-91, 378],
    [-43, 408],
    [12, 439],
    [54, 465],
  ],
  10,
  'subway',
)
g.passage(
  -6,
  [
    [-221, 348],
    [-193, 364],
    [-154, 384],
    [-116, 413],
    [-25, 469],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [68, 426],
    [102, 393],
    [141, 360],
    [165, 317],
  ],
  8.2,
  'subway',
)
g.passage(
  -6,
  [
    [22, 381],
    [77, 389],
    [134, 414],
    [141, 360],
  ],
  9,
  'subway',
)
g.passage(
  -6,
  [
    [39, 332],
    [82, 351],
    [114, 366],
    [141, 362],
  ],
  7.6,
  'subway',
)
g.passage(
  -6,
  [
    [4, 427],
    [57, 451],
    [121, 437],
    [140, 364],
    [188, 377],
  ],
  8.1,
  'subway',
)
g.passage(
  -6,
  [
    [122, 437],
    [107, 488],
    [96, 497],
  ],
  7.1,
  'subway',
)
for (const building of ekimae) {
  const a = west.at(building)
  a.passage(
    -6,
    [
      [-51, 0],
      [49, 0],
    ],
    9,
    'subway',
  )
  for (const x of [-28, 0, 26])
    a.passage(
      -6,
      [
        [x, -42],
        [x, 40],
      ],
      8,
      'subway',
    )
  a.lane(-6, -39, 0, 35, 0, 10)
  a.pin(
    -6,
    0,
    0,
    'ekimae' + building.n,
    'mall',
    '大阪站前第' + building.n + '大楼',
    'Osaka Ekimae Building ' + building.n,
    '大阪駅前第' + building.n + 'ビル',
    '站前大楼的地下餐饮街。可经地下通道前往北新地站、DIAMOR 或西梅田。',
    'Underground dining and shopping streets between Kitashinchi Station, Diamor and Nishi-Umeda.',
  )
}
g.passage(
  -6,
  [
    [-64, 344],
    [-43, 332],
    [-24, 305],
    [-13, 284],
  ],
  8,
  'subway',
)
g.passage(
  0,
  [
    [-121, 295],
    [-97, 257],
    [-70, 254],
    [-26, 254],
    [3, 241],
    [1, 199],
  ],
  5.2,
)
export const marubiruFence: Point[] = [
  [-105.6, 305.9],
  [-106.4, 300],
  [-84.1, 265.8],
  [-78, 261.7],
  [-71.6, 259.4],
  [-62, 258.2],
  [-30, 258.8],
  [-26.3, 265.1],
  [-64.8, 324.2],
  [-71, 326.3],
]
west.fixtures.push({ ...footprint(0, marubiruFence), height: 4.26 })
// The diagonal path meets both survey edges at the Marubiru kerb.
g.passage(
  0,
  [
    [-87.2, 260.5],
    [-79.3, 257.6],
    [-70.3, 256.5],
  ],
  3.6,
)
g.passage(
  0,
  [
    [-72, 341],
    [-44, 334],
    [-16, 284],
    [-17, 261],
  ],
  5,
)
g.passage(
  0,
  [
    [-67, 331],
    [-45, 344],
    [-21, 358],
    [14, 378],
    [47, 401],
    [86, 424],
    [121, 451],
  ],
  6.6,
)
g.passage(
  0,
  [
    [27, 320],
    [23, 370],
    [21, 398],
    [11, 425],
    [-4, 497],
  ],
  6.7,
)
g.passage(
  0,
  [
    [-24, 317],
    [-16, 289],
    [-5, 280],
    [27, 319],
  ],
  4,
)
g.stairs(-6, -43, 332.4, -44.7, 340.6, 1.23)
g.stairs(-6, 20.3, 348.7, 12.6, 357.9, 1.53)
g.pin(
  0,
  -78,
  255.5,
  'marubiru',
  'view',
  '大阪丸大楼重建地',
  'Osaka Marubiru Site',
  '大阪マルビル 建替工事',
  '原圆筒形大楼已拆除。这里呈现 2026 年 12 月开工阶段，从围挡外可以看到施工场地。',
  'The former cylindrical hotel has been removed. This public pavement faces the site as work began in December 2026.',
)
