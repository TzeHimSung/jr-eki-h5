import subgrade from '../generated/subgrade.json' with { type: 'json' }
import type { Point } from '../../../core/world.ts'
import { bakeCity, cityTransfers } from '../../../kit/city/bake.ts'
import { evalFrontage, facade, styles } from '../../../kit/city/facade.ts'
import {
  atlasNames,
  cityBuildings as buildCityBuildings,
  podiumHeight as resolvePodiumHeight,
  surveyExterior as isSurveyExterior,
  triangulate,
} from '../../../kit/city/geometry.ts'
import type { Building, CityProfile, CitySource } from '../../../kit/city/types.ts'

const { STREET, OFFICE, LEGACY, HOTEL, RIBBED, PARK, NORTH, SKY, GLASS, PLAZA } = styles

export const osakaCityProfile: CityProfile = {
  // These sites have a replacement public ground floor or an entirely
  // rebuilt structure. Reference by source ID, never by a rectangular skyline cut.
  replacement: [
    ['a7a0f325', Infinity],
    ['bfee20ad', 118.6], // Osaka Station complex
    ['4ff4bbe2', Infinity],
    ['6d5d980e', Infinity], // HEP FIVE and NAVIO
    ['f8b8a131', Infinity],
    ['68bfef04', Infinity],
    ['06cc29f0', Infinity], // old rail sheds
    // Additional viaduct roofs, platform awnings and rebuilt lift shafts.
    ...[
      '0333e8ae',
      '025e05ac',
      '590f3fb0',
      '92fb0d68',
      '4f3b15b4',
      'd2f03148',
      'a20c2e35',
      '80581316',
      '9090a7c8',
      '61c1c0d8',
      '2dfd5f78',
      '8468d1fb',
      'ec40039c',
      'f6737a9a',
      '2653e387',
    ].map((id): readonly [string, number] => [id, Infinity]),
    ['9ac475c9', Infinity],
    ['5e4d976a', Infinity], // Shibata worksite: former Osaka New Hankyu Hotel
    ['2661cf17', Infinity],
    ['000ffa86', Infinity], // old Marubiru, now under reconstruction
    ['f440ed45', Infinity], // previous postal site beneath JP Tower
    ['7db6a1f4', 5.64], // HERBIS bus hall and waiting room below the public terrace
    ['947f6fc4', 49.1], // Grand Front South podium + southern roof penthouses (Tower A starts cleanly above 49.1)
    ['99632e72', 82.0], // Grand Front North podium, 9F terrace garden & InterContinental 20F sky lobby (Towers B & C above 82.0)
    ['30063c01', 53],
    ['4fbf020a', 38.2],
    ['8e4695fb', 18],
    ['d3da7c2c', Infinity],
    ['1f884dc6', 64.25],
    ['765a3b67', 183.4],
    ['8fc8508b', 10],
    ['e62a7423', 27.0], // NU Chayamachi B1-6F interior (upper 7F-9F crown retained above 27.0)
    ['d0fa55a3', Infinity],
    ['060497ae', Infinity],
    ['5d13efbc', Infinity],
    ['48c93b52', Infinity],
    ['a18409c2', Infinity], // spanned above the sunken garden, not solid walls
    ['2ed9445d', 18],
    ['f0c33738', 19.5],
    ['e5c9ed82', 18.5], // Grand Green retail & 3F podiums (Gate 18m / Park 19.5m / North JAM BASE 18.5m)
  ],
  // The North Residence was still going up at the time of the scan. Retain
  // its entire measured outline for movement but not the unfinished skin.
  excludeExteriorPrefixes: ['bldg_8b67f865'],
  // The fallback survey has no source IDs. Its measured centroids identify
  // individual canopy, lift, rail yard and post office shells superseded by
  // the navigable structures. Do not suppress the whole surrounding block.
  rebuilt: [
    '0:0',
    '174:-59', // Midosuji north: projecting first-floor canopy over the bus walk
    '161:-51', // folded bookshop / Episode corner
    '144:-205',
    '-227:152', // 6-71 public lift between Garden Avenue, the bus stops and the upper terrace
    '-274:3',
    '-250:5',
    '-284:4',
    '-41:53',
    '35:53',
    '2:55',
    '-134:-66',
    '144:18',
    '155:2',
    '177:-32',
    '138:-37',
    '123:-36',
    '148:-37',
    '152:17',
    '-185:87',
    '-268:78',
    '-80:85',
    '67:60',
    '-82:61',
    '-76:61',
    '126:125',
    '149:60',
    '8:-144',
    '-70:-127',
    '-170:-123',
    '34:-132',
    '28:-128',
    '16:-128',
    '34:-124',
    '125:-143',
    '53:-290',
    '-206:-281',
    '-170:-393',
    '-136:-365',
    '-166:-407',
    '-153:-382',
    '-285:-493',
    '-289:-488',
    '139:227',
    '118:178',
    '51:211',
    '145:300',
    '108:213',
    '277:-198',
    '250:-97',
    '245:-115',
    '237:-59',
    '269:27',
    '-311:47',
  ],
  farTransform: [0.853, -0.523, 0.523, 0.853, 12, -5],
  frontageById: [
    ['947f6fc4', OFFICE], // Grand Front A
    ['e5c9ed82', NORTH],
    ['f0c33738', PARK], // Grand Green
    ['4fbf020a', GLASS],
    ['9dcffdb5', SKY], // Inogate, Umeda Sky Building
    ['174f3137', GLASS],
    ['79363be9', GLASS],
    ['eb24020a', GLASS], // DT, Breeze, Fukoku
    ['8fc8508b', LEGACY],
    ['ea9a620d', LEGACY],
    ['8e4695fb', LEGACY],
    ['5ee6e0d5', LEGACY],
    ['a92e275e', LEGACY],
    ['f62b1869', LEGACY],
    ['c1d78a73', LEGACY],
    ['7db6a1f4', GLASS],
    ['a35e5411', RIBBED],
    ['bb821372', PLAZA], // HERBIS ENT and Hilton
    ['ebeca38a', RIBBED],
    ['968e7111', RIBBED],
    ['ddb54323', RIBBED],
    ['e8020f1e', RIBBED],
    ['131:-543', PLAZA],
    ['135:-551', PLAZA], // Grand Front Owners Tower and roof
  ],
  frontageConditions: [
    // The source meshes combine B and C in the north and the much shorter
    // Gate offices and Gran Respire guest rooms in the south.
    { id: '99632e72', axis: 'z', op: '<', value: -400, thenStyle: RIBBED, elseStyle: OFFICE },
    { id: '2ed9445d', axis: 'high', op: '>', value: 100, thenStyle: HOTEL, elseStyle: OFFICE },
  ],
  defaultStyle: STREET,
  subgrade,
}

export { styles, facade, triangulate, cityTransfers }
export const podiumHeight = (b: Building) => resolvePodiumHeight(b, osakaCityProfile)
export const surveyExterior = (b: Building) => isSurveyExterior(b, osakaCityProfile)
export const cityBuildings = (buildings: Building[], far: [number, Point[]][]) =>
  buildCityBuildings(buildings, far, osakaCityProfile)
export const frontage = (id: string, high: number, z: number) => evalFrontage(osakaCityProfile, id, high, z)
export const osakaAtlasNames = (source: CitySource) => atlasNames(source, osakaCityProfile)
export const bakeOsakaCity = (source: CitySource) => bakeCity(source, osakaCityProfile)
