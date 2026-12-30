import { floorplan } from '../../../kit/floorplan.ts'
import type { SurveySpot } from '../surveySpots.ts'

// Pure-Node layout for remaining 1F North Concourse JR Osaka Station facilities
// explicitly shown on official JR Osaka premises plan (p. 5) & OSC North 1F map:
//   1. Work PLACE COCOLO Osaka (1F beside Lost & Found, reservation-only storefront)
//   2. North Gate Building 1F Office Tower Entrance (1F Central North Concourse)
//   3. Sonezaki Police Station Osaka Station Police Box (交番, 1F North sidewalk)
// ZERO Three.js imports so tools/bake.mjs and Node tests load this directly.

export const northConcoursePlan = floorplan()
const g = northConcoursePlan.at()

// 1. Sonezaki Police Station Osaka Station Police Box (曽根崎警察署 大阪駅交番)
// Sits on the 1F north pedestrian apron between the bus road (z=-102.5) and
// Umekita Plaza, east of the west crosswalk (x=-36) and west of Atrium column line (x=-20.55).
// Leaves a full 6.7 m clear public sidewalk (z∈[-109.2,-102.5]) and 4.3 m clear east of crosswalk.
export const kobanBox = {
  x0: -29.2,
  x1: -23.2,
  z0: -112.4,
  z1: -109.2,
  y: 0,
  height: 3.65,
} as const

g.block(
  0,
  (kobanBox.x0 + kobanBox.x1) / 2,
  (kobanBox.z0 + kobanBox.z1) / 2,
  kobanBox.x1 - kobanBox.x0,
  kobanBox.z1 - kobanBox.z0,
  0,
  kobanBox.height,
)

g.pin(
  0,
  -26.2,
  -107.8,
  'osakaStationKoban',
  'rail',
  '曾根崎警察署 大阪站派出所',
  'Osaka Station Police Box (Koban)',
  '曽根崎警察署 大阪駅交番',
  'JR 大阪站北侧高速巴士车道北人行道旁的派出所，紧邻通往 Grand Front 大阪与梅北广场的地面人行横道，提供问路与失物咨询。',
  'Sonezaki Police Station police box (Koban) on the north pedestrian walkway across the JR Highway Bus carriageway, beside the crosswalk to Grand Front Osaka and Umekita Plaza.',
  {
    arrival: [{ x0: -29.8, x1: -22.6, y: 0, z0: -109.0, z1: -106.2 }],
    aliases: [
      '交番',
      '大阪駅交番',
      '曽根崎警察署',
      'Koban',
      'Police Box',
      'Osaka Station Koban',
      '派出所',
      '大阪站交番',
    ],
  },
)

// 2. Work PLACE COCOLO Osaka (1F beside Lost & Found, reservation-only shared workspace)
// Architectural facade mounts cleanly onto the north face of lostWalls[1] (x∈[-41.364,-23.56], z=-66.5).
// Its glass entrance sits on the level y=0 landing immediately east of Lost & Found (-41.364..-38.28).
export const cocoloEntrance = {
  x: -39.82,
  y: 0,
  z: -66.52,
  windowX0: -35.6,
  windowX1: -29.0,
} as const

g.pin(
  0,
  -39.82,
  -67.7,
  'workplaceCocolo',
  'rail',
  'Work PLACE COCOLO 大阪',
  'Work PLACE COCOLO Osaka',
  'Work PLACE COCOLO 大阪',
  'JR 大阪站 1F 中央北侧、紧邻失物招领中心东侧的共享办公与静音舱空间（6:30–22:00，预约制），玻璃橱窗面向下沉短阶通道。',
  'Reservation-only JR-WEST shared workspace and acoustic booth lounge (06:30–22:00) on 1F immediately east of Osaka Station Lost and Found.',
  {
    arrival: [{ x0: -41.25, x1: -38.4, y: 0, z0: -69.5, z1: -66.65 }],
    aliases: [
      'Work PLACE COCOLO',
      'WorkPLACE COCOLO',
      'COCOLO 大阪',
      'ninareru',
      'ニナレル',
      '共享办公',
      'コワーキングスペース',
    ],
  },
)

// 3. North Gate Building 1F Office Tower Entrance (facing +X onto Central North Concourse)
export const officeTower1fPortal = {
  x: -23.55,
  y: 0,
  z: -63.2,
  width: 3.8,
  height: 2.65,
} as const

g.pin(
  0,
  -22.0,
  -63.2,
  'northOfficeTower1f',
  'rail',
  '北门大楼 1F 办公塔入口',
  'North Gate Bldg. 1F Office Tower Entrance',
  'ノースゲートビルディング 1F オフィスタワー入口',
  '中央北通道西侧、通往失物招领短阶南侧的北门大楼办公塔一层门厅入口（14F–27F 办公区电梯厅）。',
  'Ground-floor glazed entrance lobby for the North Gate Building Office Tower (14F–27F) on the west side of the 1F Central North Concourse.',
  {
    arrival: [{ x0: -23.3, x1: -20.6, y: 0, z0: -65.5, z1: -60.8 }],
    aliases: [
      'オフィスタワー入口',
      'ノースゲートビルディング オフィスタワー',
      'North Gate Office Tower',
      'Office Tower Entrance 1F',
      '北门大楼办公楼入口',
    ],
  },
)

export const northConcourseViews: readonly SurveySpot[] = [
  ['north-koban-south', -26.2, 0, -104.6, -26.2, -110.8, -0.04, 2.7],
  ['north-koban-west', -34.2, 0, -108.5, -26.2, -110.8, -0.03, 2.7],
  ['cocolo-office-corridor', -33.2, 0, -73.6, -33.2, -66.5, -0.02, 2.6],
  ['office-tower-1f-portal', -21.2, 0, -63.2, -23.55, -63.2, -0.02, 2.1],
  ['north-hall-west-frieze', -175.5, 0, -65.5, -175.5, -60.2, -0.02, 2.2],
]
