import { Batch, contact, glow, label, steel, warm } from '../../../core/art.ts'
import { localPoint } from '../../../core/world.ts'
import { lightPool, stone } from '../city/forecourtGarden.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { drawArrow, drawJrMonogram, monolithTotem, signMaterial, type ArrowDir } from '../signage/index.ts'
import { sakuraSpine, westBenches, westDirectories } from './perimeter1fLayout.ts'

const charcoal = 0x393b3e

function paving(b: Batch) {
  // All inlay tops are 12 mm above the slab. Butt the returns between
  // longitudinal ribbons instead of overlaying a second strip at the corners.
  function strip(x0: number, x1: number, z0: number, z1: number, color: number) {
    b.block((x0 + x1) / 2, 0.009, (z0 + z1) / 2, x1 - x0, 0.006, z1 - z0, color, stone)
  }
  function frame(left: number, right: number, start: number, end: number, thresholds: number[], aisle?: number) {
    for (const [x, side] of [[left, 1], [right, -1]]) {
      strip(x - 0.119, x + 0.119, start, end, 0xaba8a1)
      strip(x + side * 0.19 - 0.033, x + side * 0.19 + 0.033, start, end, 0xc8c5be)
    }
    const spans = aisle === undefined ? [[left + 0.25, right - 0.25]]
      : [[left + 0.25, aisle - 0.42], [aisle + 0.42, right - 0.25]]
    for (const [lo, hi] of spans) for (const z of thresholds) {
      strip(lo, hi, z - 0.23, z + 0.23, 0xc5c2bc)
      for (const d of [-0.3, 0.3]) strip(lo, hi, z + d - 0.037, z + d + 0.037, 0x9b9891)
    }
  }
  // Stop before the existing transverse pair and tactile link at z=42.9.
  frame(-135.35, -127.86, -57.6, 40.72, [-56, -33, -16, 2, 19, 39], sakuraSpine)
  strip(-142.1, -141.88, -57.6, 40.72, 0xa8a69f)
  for (let z = -54; z < 40; z += 3.4) {
    strip(-141.84, -140.96, z, z + 0.19, 0x9d9b94)
    strip(-136.61, -135.51, z, z + 0.19, 0x9d9b94)
  }
  // A restrained dash pattern on the WARP side gives way to paired
  // transverse bands around the uninterrupted view out from the gates.
  frame(-230.45, -225.38, -53.8, 45.7, [-52, -37.8, -22.6, -12.8, 2.8, 19.6, 35.3, 44.4])
  frame(-224.02, -216.94, -53.8, 45.7, [-52, -12.8, 2.8, 44.4])
  for (let i = 0; i < 38; i++) {
    const z = -50.2 + 2.46 * i
    if (z > -13.9 && z < 3.6) continue
    for (const x of [-222.8, -218.16]) {
      strip(x - 0.52, x + 0.52, z, z + 0.198, i % 3 ? 0x5c5d5e : 0x90908a)
      strip(x - 0.52, x + 0.52, z + 0.218, z + 0.53, 0xf3ede4)
    }
  }
}

function islandSeats(b: Batch) {
  const { warmOak, brushedBronze } = oscRetailPbr()
  for (const { x, z, yaw, width, zone } of westBenches) {
    const at = (u: number, v: number) => localPoint(x, z, yaw, u, v)
    const base = zone === 'west' ? 0x434446 : 0xaaa599
    for (const side of [-1, 1]) {
      const [a, c] = at(side * (width / 2 - 0.24), 0)
      b.block(a, 0.041, c, 0.36, 0.082, 0.585, charcoal, steel, yaw)
      b.block(a, 0.218, c, 0.309, 0.294, 0.629, base, stone, yaw)
      b.block(a, 0.297, c, 0.313, 0.024, 0.633, 0xffffff, brushedBronze, yaw)
    }
    b.block(x, 0.358, z, width - 0.06, 0.081, 0.542, charcoal, steel, yaw)
    const [u, v] = at(0, 0.245)
    b.block(u, 0.298, v, width - 0.82, 0.056, 0.072, charcoal, steel, yaw)
    b.block(u, 0.264, v, width - 0.87, 0.023, 0.052, 0xffce8a, glow, yaw)
    lightPool(b, u, 0.026, v, 2.28)
    for (let j = -3; j <= 3; j++) {
      const [a, c] = at(0, j * 0.094)
      b.block(a, 0.434, c, width, 0.072, 0.086, j % 3 ? 0xffe0c1 : 0xf1c398, warmOak, yaw)
    }
    contact(b, x, 0, z, yaw ? 1.36 : width + 0.74, yaw ? width + 0.74 : 1.36)
  }
}

type Directory = typeof westDirectories[number]
type Entry = [jp: string, en: string, mark: ArrowDir | { floor: string }]

function directoryFace({ zone }: Directory, side: number, width: number, height: number) {
  const kitte = zone === 'kitte'
  // Local +Z faces south in the halls but east on the INOGATE pavement.
  // Use Japanese station U-turn arrows for behind-the-viewer targets rather than 'down' (downstairs).
  const north = side > 0 ? 'up' : 'uturnLeft', south = side > 0 ? 'uturnLeft' : 'up'
  const intoLobby = side > 0 ? 'left' : 'right', eastCrossing = side > 0 ? 'uturnLeft' : 'up'
  const heading = { sakura: '桜橋口', west: 'JR大阪駅 西口広場', kitte: 'KITTE 大阪', inogate: 'イノゲート大阪' }[zone]
  const subtitle = { sakura: 'Sakurabashi Exit', west: 'Osaka Station West Gate', kitte: 'JPタワー大阪', inogate: 'INOGATE OSAKA' }[zone]
  const rows: Entry[] = kitte ? [
    ['SkyシアターMBS', 'Sky Theater MBS', { floor: '6F' }], ['レストラン', 'Restaurants', { floor: '4-5F' }],
    ['暮らしと工芸', 'Lifestyle & Crafts', { floor: '3F' }], ['Feel JAPAN Journey', 'Regional Specialties', { floor: '2F' }],
    ['大阪中央郵便局', 'Osaka Central Post Office', { floor: '1F' }], ['うめよこ', 'Umeyoko', { floor: 'B1F' }],
  ] : zone === 'inogate' ? [
    ['バルチカ03', 'Barchica 03', intoLobby], ['JR大阪駅 西口', 'Osaka Station West Gate', intoLobby],
    ['うめきた地下口', 'Umekita Underground Gate', eastCrossing], ['うめきた公園', 'Umekita Park', eastCrossing],
    ['うめきたグリーンプレイス', 'Green Place', eastCrossing],
  ] : zone === 'sakura' ? [
    ['桜橋口', 'Sakurabashi Gate', south], ['西口', 'West Gate', south],
    ['KITTE大阪', 'KITTE Osaka', south], ['エキマルシェ大阪', 'Eki Marche Osaka', south],
    ['イノゲート大阪', 'INOGATE Osaka', north], ['うめきた地下口', 'Umekita Underground Gate', north],
  ] : [
    ['KITTE大阪', 'JP Tower Osaka', south], ['イノゲート大阪', 'INOGATE Osaka', north],
    ['バルチカ03', 'Barchica 03', north], ['うめきたグリーンプレイス', 'Green Place', north],
    ['THE FOUNTAIN BOY', 'WARP  /  INOGATE 1F', north],
  ]
  const accent = kitte ? '#e5bd87' : '#77e0d4'
  return signMaterial('west-1f-' + zone + (kitte ? '' : side), width, height, (c, w, h) => {
    c.fillStyle = kitte ? '#302622' : '#151c20'
    c.fillRect(0, 0, w, h)
    c.fillStyle = kitte ? '#dfb781' : '#008779'
    c.fillRect(0, 0, w, h * 0.092)
    if (!kitte) drawJrMonogram(c, w * 0.046, h * 0.024, w * 0.126 / 88, '#ffffff')
    label(c, kitte ? 'JP TOWER OSAKA' : 'OSAKA STATION CITY', w * (kitte ? 0.05 : 0.207),
      h * 0.048, w * 0.055, kitte ? '#291d17' : '#ffffff', 730, 'left', w * 0.63)
    label(c, '1F', w * 0.94, h * 0.048, w * 0.068, kitte ? '#291d17' : '#ffffff', 750, 'right')
    label(c, heading, w * 0.053, h * 0.151, w * 0.097, '#fffdf6', 750, 'left', w * 0.9)
    label(c, subtitle, w * 0.055, h * 0.201, w * 0.051, accent, 550, 'left', w * 0.9)
    const step = h * 0.735 / rows.length
    for (const [i, [jp, en, mark]] of rows.entries()) {
      const y = h * 0.246 + i * step
      c.fillStyle = kitte ? '#826d5c' : '#46595d'
      c.fillRect(0.05 * w, y, 0.9 * w, 1.6)
      if (typeof mark === 'string') drawArrow(c, 0.123 * w, y + step / 2, w * 0.1, mark, '#fed565')
      else label(c, mark.floor, 0.131 * w, y + step / 2, w * 0.074, accent, 710, 'center', w * 0.164)
      label(c, jp, w * 0.24, y + step * 0.36, w * 0.071, '#fafaf6', 690, 'left', w * 0.723)
      label(c, en, w * 0.24, y + step * 0.716, w * 0.043, '#d1dedd', 530, 'left', w * 0.713)
    }
  }, {
    theme: kitte ? 'kitte' : 'jrDark', name: 'West 1F directory ' + zone, role: 'area-directory',
    arrows: rows.flatMap(([, , mark]) => typeof mark === 'string' ? [mark] : []),
    texts: [heading, subtitle, ...rows.flatMap(([jp, en]) => [jp, en])], lit: true, pxPerMeter: 380,
  })
}

export function westPerimeterArt(b: Batch) {
  paving(b)
  islandSeats(b)
  for (const p of westDirectories) {
    const { x, z, yaw, zone } = p
    const w = p.width - 0.1, h = p.height - 0.04, plinthH = 0.18, faceRatio = 0.9
    const face = (side: number) => directoryFace(p, side, w * 0.9, (h - plinthH) * faceRatio)
    monolithTotem(b, { x, y: 0, z, rot: yaw, w, h, depth: 0.26, plinthH, faceRatio,
      theme: zone === 'kitte' ? 'kitte' : 'jrDark', front: face(1), back: face(-1) })
    b.block(x, h - 0.051, z, w + 0.009, 0.027, 0.276, zone === 'kitte' ? warm : 0x26bfaf, glow, yaw)
    contact(b, x, 0, z, yaw ? 0.96 : 2, yaw ? 2 : 0.96)
  }
}
