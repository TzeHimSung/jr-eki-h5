import { footprint, type Point } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { shops } from '../interiors/retailRows.ts'

export const plaza = floorplan()
const p = plaza.at()
export const ship = { x: -75.5, z: -173, yaw: 0.99 }
export const iceRinkSite = { x: -47.9, z: -162.6, yaw: 0.519 }
const deck = plaza.at(ship)
const rink = plaza.at(iceRinkSite)
const origin = { x: 0, z: 0, yaw: 0 }
const { rows, row } = shops(plaza)
export { rows as cellarRows }

// The street frontage of w501012849 is shorter than the inclined steel
// envelope above it. Leave the public B1 stair at the south prow open.
deck.block(0, 2, -0.07, 43.8, 11.72)
deck.block(0, 0.5, -6.42, 19.3, 1.98)
p.stairs(-6, -80.2, -152.1, -91.9, -151.1, 1.56)
p.stairs(-6, -24.2, -186.9, -31.8, -202.6, 1.58)
p.polygon(
  -6,
  [
    [-78.6, -123.1],
    [-89, -130.3],
    [-88.9, -138.7],
    [-110, -138.8],
    [-110, -153.5],
    [-94, -153.5],
    [-94, -156.1],
    [-76.7, -157.4],
    [-68.3, -184.3],
    [-63.8, -193],
    [-54.7, -193.1],
    [-47.4, -194.3],
    [-38, -195.1],
    [-28.2, -193],
    [-17.1, -185.6],
    [-7.2, -174],
    [6.5, -154.8],
    [1, -132.7],
    [-16.1, -124.2],
  ],
  'subway',
)
p.passage(
  -6,
  [
    [-24.2, -186.9],
    [-32.2, -202.8],
  ],
  5,
  'subway',
)
p.passage(
  -6,
  [
    [-82, -134],
    [-43, -133],
    [-4.2, -132.8],
  ],
  9,
  'subway',
)

// The cascade falls into the west side of the open basement. Only
// the mineral trough and its side cheeks are solid at B1, not the void.
export const basin: Point[] = [
  [-101.1, -151.5],
  [-109.4, -139.4],
  [-81.4, -139.4],
  [-78.2, -146.1],
  [-94.8, -147.3],
  [-95.3, -151.3],
]
plaza.fixtures.push(footprint(-6, basin))
p.block(-6, -81.84, -138.98, 12.2, 0.53)
p.block(-6, -119, -144.86, 22.6, 0.28)
p.pin(
  -6,
  -72.3,
  -145.87,
  'umekitaCellar',
  'mall',
  '梅北地下美食广场',
  'Umekita Cellar',
  'うめきたセラー',
  '梅北广场地下的采光庭院。西边的阶梯水景旁有楼梯通往地面的 SHIP。',
  'Open-air court under Umekita Plaza. The stairs at the cascade lead up to Umekita SHIP.',
)
p.pin(
  0,
  -97.2,
  -137.0,
  'tedHyber',
  'view',
  '泰德·伊贝尔雕像',
  'TED HYBER Sculpture',
  'テッド・イベール',
  '立于梅北广场水景边的绿色喷水小熊艺术雕像，高约 3.5 米，12 月披着冬季红金围巾，是 Grand Front 大阪的代表性会合地标。',
  'Fabrice Hyber’s 3.5 m emerald-green water-spouting bear overlooking Umekita Plaza’s cascade basin, dressed in a winter scarf for December.',
)
// Seasonal outdoor skating rink "Umeda Ice Rink Tsurun-Tsurun" (Nov 1, 2026 – Feb 23, 2027;
// weekdays 12:00–21:00) on the Umekita Plaza oval. Two 3.4 m skater entry gates (south & west)
// keep the ice sheet walkable for visitors while dasher boards frame the 23 × 13 m rink.
rink.block(0, 0, -6.5, 22.68, 0.28, 0, 1.48)
rink.block(0, -6.52, 6.5, 9.64, 0.28, 0, 1.48)
rink.block(0, 6.52, 6.5, 9.64, 0.28, 0, 1.48)
rink.block(0, -11.5, -4.16, 0.28, 4.92, 0, 1.48)
rink.block(0, -11.5, 4.16, 0.28, 4.92, 0, 1.48)
rink.block(0, 11.5, 0, 0.28, 13.24, 0, 1.48)
for (const sx of [-1, 1]) for (const sz of [-1, 1]) rink.block(0, sx * 12.15, sz * 7.05, 0.36, 0.36, 0, 6.6)
// Tickets & Skate Rental chalet northwest of the rink
rink.block(0, -14.4, -8.2, 4.4, 2.6, 0, 3.2)
rink.pin(
  0,
  0,
  9.0,
  'umedaIceRink',
  'view',
  '梅田滑冰场 つるんつるん',
  'Umeda Ice Rink Tsurun-Tsurun',
  'ウメダ☆アイスリンク つるんつるん',
  '2026年11月1日至2027年2月23日在 Grand Front 大阪梅北广场开放的露天滑冰场，平日 12:00–21:00 营业，配有暖金灯串与滑冰租鞋亭。',
  'Seasonal outdoor ice skating rink on Grand Front Osaka’s Umekita Plaza oval (Nov 1, 2026 – Feb 23, 2027; 12:00–21:00 weekdays), with festival lights and skate rental chalet.',
)
p.lane(-6, -63.4, -162, -63.16, -180, 9)
p.lane(-6, -24.7, -178, -11.7, -155, 7)
p.lane(-6, -69.4, -133.7, -9, -133, 8)
rink.lane(0, -14.5, 9.6, 14.5, 9.6, 7)
rink.lane(0, -10.5, -10.2, 14.5, -10.2, 6)
p.lane(0, -70.0, -141.5, -44, -140, 7)
row(
  origin,
  -6,
  -63.6,
  -154.2,
  13.7,
  0,
  5.1,
  [
    ['芋屋金次郎', 'wagashi'],
    ['24/7 cafe apartment', 'coffee'],
  ],
  4.25,
)
row(
  origin,
  -6,
  -49,
  -154.2,
  14.8,
  0,
  5.1,
  [
    ['THE CITY BAKERY', 'bakery', '#211d1b', '#f7efcd'],
    ['茅乃舎', 'grocery'],
  ],
  4.25,
)
row(
  origin,
  -6,
  -54,
  -139.65,
  18.6,
  Math.PI,
  3.8,
  [
    ['BAR & GELATERIA RAFFINATO', 'patisserie'],
    ['FamilyMart', 'grocery', '#16825a'],
  ],
  4.25,
)
row(
  origin,
  -6,
  -45.91,
  -190.29,
  28.08,
  0,
  3.5,
  [
    ['春水堂', 'coffee'],
    ['Umi&Yama Kitchen', 'bento'],
    ['Le Beurre Noisette', 'patisserie'],
    ['おにぎり こんが', 'bento'],
  ],
  4.25,
)
row(
  origin,
  -6,
  -41.9,
  -180.63,
  32.8,
  Math.PI,
  5.45,
  [
    ['mango tree kitchen', 'bento'],
    ['DEAN & DELUCA', 'grocery', '#302b26', '#fafafa'],
    ['ENOTECA', 'spirits'],
  ],
  4.25,
)
row(
  origin,
  -6,
  -27.73,
  -161.3,
  19.1,
  1.071,
  4.83,
  [
    ['PIENO di PASTA', 'bento'],
    ['粥餐庁', 'bento'],
  ],
  4.25,
)
