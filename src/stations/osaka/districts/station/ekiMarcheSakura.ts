import type { Group } from 'three'
import { glass, glow, label, steel } from '../../../../core/art.ts'
import { signMaterial } from '../../signage/index.ts'
import { posters } from '../../signage/posters.ts'
import { Shop, plaque, print, terminal, wood } from '../interiors/interiorArt.ts'
import { drinks } from '../north/northServices.ts'
import { sakuraDrinks, sakuraPaidBlocks, sakuraWindow } from './ekiMarcheLayout.ts'

const pi = Math.PI,
  side = pi / 2,
  silver = 0xbcbebc,
  ink = 0x242528,
  pale = 0xf5f3e8,
  darkWood = 0x593828

// The official shop directory no longer lists the former pop-up at
// Sakurabashi. Keep the aisle marker and the JR wall, not a sales counter.
function paidGuide(b: Shop) {
  const bound = sakuraPaidBlocks.find((a) => a.id === 'sakuraPaidGuideWall')!
  const w = bound.z1 - bound.z0,
    d = bound.x1 - bound.x0,
    h = bound.height
  const wall = b.at({ x: bound.x0, z: (bound.z0 + bound.z1) / 2, yaw: -side })
  wall.block(0, h / 2, -d / 2 - 0.081, w - 0.043, h - 0.044, d - 0.193, 0xe3dfd7)
  wall.block(0, 0.111, -d / 2, w - 0.026, 0.152, d - 0.032, 0x6f7474, steel)
  const head = signMaterial(
    'sakura-concourse-guide',
    8.841,
    0.531,
    (c, W, H) => {
      c.fillStyle = '#252b32'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#eac02f'
      c.fillRect(0, 0, W * 0.287, H)
      label(c, '桜橋出口', W * 0.141, H * 0.334, H * 0.46, '#202223', 790, 'center', W * 0.264)
      label(c, 'Sakurabashi Exit', W * 0.141, H * 0.766, H * 0.243, '#202223', 640, 'center', W * 0.264)
      label(c, '大阪駅　構内案内', W * 0.518, H * 0.47, H * 0.505, '#faf9ee', 750, 'center', W * 0.388)
      label(c, 'Osaka Station  /  1F', W * 0.85, H * 0.534, H * 0.375, '#f7f7ec', 650, 'center', W * 0.279)
    },
    {
      name: 'Sakurabashi concourse guide',
      role: 'facility-sign',
      theme: 'jrDark',
      texts: ['桜橋出口', 'Sakurabashi Exit', '大阪駅 構内案内', 'Osaka Station'],
    },
  )
  wall.block(0, 2.367, -0.056, 8.936, 0.622, 0.098, ink, steel)
  wall.wall(0, 2.367, 0.008, 8.841, 0.531, 0, head)
  const signs = [
    ['桜橋出口', 'Sakurabashi Exit', '#f2c435', '#221f20'],
    ['中央出口', 'Central Exit', '#f2c435', '#221f20'],
    ['のりば', 'Platforms', '#18598d', '#ffffff'],
    ['のりこし精算', 'Fare Adjustment', '#255a89', '#ffffff'],
  ] as const
  for (const [i, [name, en, bg, fg]] of signs.entries()) {
    const x = (i - 1.5) * 2.177
    wall.block(x, 1.342, -0.088, 2.078, 1.265, 0.175, silver, steel)
    wall.block(x, 1.342, 0.005, 2.006, 1.183, 0.023, pale)
    const face = print(418, 237, (c, W, H) => {
      c.fillStyle = '#f6f6ef'
      c.fillRect(0, 0, W, H)
      c.fillStyle = bg
      c.fillRect(0, 0, W, 76)
      label(c, name, 17, 25, 34, fg, 760, 'left', 320)
      label(c, en, 17, 59, 19, fg, 570, 'left', 312)
      const floor = ['1F', 'M2', '2F', '1F'][i]
      label(c, floor, W - 19, 38, 34, fg, 810, 'right', 71)
      for (let j = 0; j < 3; j++) {
        const y = 98 + j * 54
        c.fillStyle = ['#207ab1', '#3b8776', '#a65137'][j]
        c.fillRect(16, y, 18, 32)
        const words = [
          ['四つ橋線  Yotsubashi Line', 'JR東西線  JR Tozai Line', 'タクシー  Taxi'],
          ['連絡通路  Connecting Passage', 'お手洗い  Restrooms', 'ロッカー  Coin Lockers'],
          ['1・2   大阪環状線', '3 – 10   JR神戸線・JR京都線', '11    特急  Limited Express'],
          ['ICOCA', 'のりこし精算機  Fare Adjustment', '駅係員  Station Staff'],
        ]
        label(c, words[i][j], 48, y + 16, 23, '#212b36', 690, 'left', W - 58)
      }
    })
    wall.stamp(face, x, 1.342, 0.023, 1.966, 1.132)
    wall.block(x, 1.342, 0.039, 1.969, 1.132, 0.012, 0xdbebed, glass)
  }
  for (const s of [-1, 1]) {
    wall.block(5.116 * s, 1.186, -0.051, 0.774, 1.948, 0.122, 0xb6b9ba, steel)
    for (let i = 0; i < 4; i++) wall.block(5.116 * s, 0.597 + 0.279 * i, 0.035, 0.692, 0.045, 0.051, ink, steel)
  }
}

// On the paid side visitors reach the glass window only. The separate
// outside desk and machines are part of the ticket gate assembly.
function staffedWindow(b: Shop) {
  const p = b.at(sakuraWindow)
  p.block(2.6, 1.917, -2.27, 13.967, 3.799, 0.21, 0xeadfcf)
  p.block(0, 3.338, -1.115, 7.211, 0.988, 2.212, 0xe6dcca)
  for (const s of [-1, 1]) {
    p.block(s * 3.485, 1.437, -1.083, 0.135, 2.804, 2.129, 0xe6ded3)
    const len = s < 0 ? 0.791 : 6.019
    const x = s * (3.595 + len / 2)
    p.block(x, 1.918, -1.119, len, 3.812, 2.19, 0xd9d3c7)
  }
  p.block(2.6, 0.121, -1.08, 13.972, 0.204, 2.127, 0x555452, steel)
  p.block(0, 2.701, -1.053, 6.546, 0.053, 0.251, 0xfaf8d9, glow)
  p.block(0, 0.531, -0.428, 6.897, 0.863, 0.813, darkWood, wood)
  p.block(0, 0.971, -0.348, 6.945, 0.067, 0.864, 0xc3b49f)
  const station = plaque('係員', 'JR WEST', '#1b6198', '#ffffff', 130, 68)
  const notices = [
    plaque('のりば', 'Platforms', '#235779', '#ffffff', 226, 89),
    plaque('大阪', 'OSAKA', '#2f5d7e', '#ffffff', 227, 92),
    plaque('ご案内', 'Information', '#294338', '#ffffff', 220, 83),
  ]
  for (const [i, x] of [-2.614, -0.874, 1.625].entries()) {
    terminal(p, x, 1.009, -0.394, station)
    p.block(x, 1.894, -2.143, 1.522, 0.844, 0.024, silver, steel)
    p.stamp(notices[i], x, 1.933, -2.123, 1.446, 0.674)
  }
  p.block(0, 1.906, 0.017, 6.92, 1.841, 0.031, 0xb1d0d7, glass)
  for (const s of [-2, -1, 0, 1, 2]) p.block(sakuraWindow.bay * s, 1.808, 0.038, 0.077, 2.117, 0.122, ink, steel)
  p.block(0, 0.928, 0.027, 6.986, 0.102, 0.183, ink, steel)
  p.block(0, 2.848, 0.017, 7.083, 0.182, 0.144, ink, steel)
  p.block(0, 3.317, 0.001, 6.054, 0.613, 0.143, ink, steel)
  p.stamp(
    plaque('桜橋口   駅事務室', 'Sakurabashi Station Office', '#262b2f', '#ffffff', 751, 86),
    0,
    3.317,
    0.082,
    5.891,
    0.542,
  )
  p.block(5.95, 1.702, 0.021, 3.589, 1.182, 0.117, ink, steel)
  p.stamp(
    plaque('のりこし精算 ・ ICOCA', 'Fare adjustment', '#f5d452', '#191c20', 472, 126),
    5.95,
    1.703,
    0.089,
    3.482,
    1.011,
  )
}

// Use the project's own travel prints in the existing deep wall returns.
// A glazed frame, opaque backing and a separate reveal avoid coplanar ink.
function glassFrames(b: Shop) {
  const west = sakuraPaidBlocks.find((f) => f.id === 'sakuraWestOpsWall')!
  for (const [j, z] of [-48, -32, -16, 0, 8].entries()) {
    const p = b.at({ x: west.x1, z, yaw: side })
    p.block(0, 1.74, -0.016, 4.687, 2.312, 0.101, ink, steel)
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.511
      p.block(x, 1.74, 0.042, 1.482, 2.173, 0.026, silver, steel)
      const art = posters[(j + 2 * i + 5) % 5]
      if (art) p.wall(x, 1.74, 0.059, 1.417, 1.947, 0, art)
      p.block(x, 1.74, 0.078, 1.431, 1.962, 0.022, 0xd3e2e3, glass)
    }
    p.block(0, 2.793, 0.065, 4.56, 0.039, 0.066, 0xfff4ce, glow)
  }
}

export function sakuraAmenities(group: Group) {
  const b = new Shop(group)
  paidGuide(b)
  staffedWindow(b)
  glassFrames(b)
  for (const bank of sakuraDrinks) {
    const x = bank.x0 + 0.963,
      z = (bank.z0 + bank.z1) / 2
    b.block(x, 1.025, z, 0.439, 2.034, bank.z1 - bank.z0 - 0.039, 0xb6b9bc)
    drinks(b, bank.machines)
    const bin = b.at(bank.bin)
    bin.block(0, 0.491, 0, 0.781, 0.924, 0.64, 0xa3a8ac, steel)
    bin.block(0, 0.811, 0.321, 0.743, 0.223, 0.034, 0x196ca0)
    for (const s of [-1, 1]) bin.oval(s * 0.159, 0.791, 0.345, 0.164, 0.136, 0.028, 0x252729)
    bin.stamp(plaque('空き缶・ペットボトル', 'Recycle', '#1f6286', '#fff', 182, 76), 0, 0.51, 0.336, 0.642, 0.252)
  }
  return b.compile()
}
