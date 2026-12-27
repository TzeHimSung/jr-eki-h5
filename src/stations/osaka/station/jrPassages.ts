import * as T from 'three'
import { Batch, canvas, contact, glow, label, steel, warm } from '../../../core/art.ts'
import { contains, type Area, type Pos } from '../../../core/world.ts'
import { crossingShops } from './jrCrossingLayout.ts'
import { crossingZ } from './jrMezzanine.ts'
import { jrCrossing } from './jrCrossing.ts'
import { clockText } from '../rail/rail.ts'
import { areas, fixtures } from '../layout.ts'
import {
  JR,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  drawOperatorBadge,
  type ArrowDir,
  type OperatorBadgeId,
} from '../signage/index.ts'

const black = 0x262930
type Direction = [jp: string, en: string, arrow: ArrowDir | string, badges?: readonly OperatorBadgeId[]]
function interchange(title: Direction, lower: Direction[]) {
  const map = canvas(1920, 306, (c) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, 1920, 306)
    c.fillStyle = JR.exitBg
    c.fillRect(0, 0, 1920, 134)
    const [jp, en, transfer, topBadges] = title
    drawArrow(c, 84, 67, 86, 'up', JR.exitInk)
    drawFloorCircle(c, 186, 67, 78, '1F', JR.exitInk, JR.exitBg)
    label(c, jp, 248, 48, 62, JR.exitInk, 780)
    label(c, en, 252, 102, 34, '#22252b', 580)
    let rightEdge = 1868
    if (topBadges?.length) {
      for (let k = topBadges.length - 1; k >= 0; k--) {
        drawOperatorBadge(c, rightEdge - 28, 67, 52, topBadges[k])
        rightEdge -= 64
      }
      rightEdge -= 12
    }
    label(c, String(transfer), rightEdge, 67, 50, JR.exitInk, 700, 'right', Math.max(420, rightEdge - 760))
    for (const [i, [name, english, turn, badges]] of lower.entries()) {
      const x = i * 968
      c.fillStyle = '#4e545f'
      if (i) c.fillRect(x - 8, 152, 3, 134)
      drawArrow(c, x + 86, 218, 78, turn as ArrowDir, '#fffef9')
      let textX = x + 158
      if (badges?.length) {
        for (const bId of badges) {
          drawOperatorBadge(c, textX + 26, 218, 50, bId)
          textX += 62
        }
        textX += 10
      }
      const avail = 944 - (textX - x)
      label(c, name, textX, 190, 52, '#fffef9', 720, 'left', avail)
      label(c, english, textX, 256, 33, '#d0d5de', 520, 'left', avail)
    }
  })
  const m = new T.MeshBasicMaterial({ map, toneMapped: false })
  m.name = 'JR interchange'
  return m
}

function directionBoards(b: Batch) {
  const centralNorth: Direction = ['中央北口', 'Central North Gate', 'JR 高速バス　グランフロント大阪', ['BUS']]
  const centralSouth: Direction = ['中央南口', 'Central South Gate', '阪神電車　地下鉄　JR 東西線', ['HS', 'M16', 'H44']]
  const midoNorth: Direction = ['御堂筋北口', 'Midosuji North Gate', '阪急電車　地下鉄御堂筋線', ['HK', 'M16']]
  const midoSouth: Direction = ['御堂筋南口', 'Midosuji South Gate', '大阪シティバス　阪神電車', ['BUS', 'HS']]
  const ekiNorthDir: Direction = ['エキマルシェ大阪', 'Eki Marche Osaka', 'うめきた・ルクア イーレ 方面', ['JR']]
  const ekiSouthDir: Direction = ['桜橋口・エキマルシェ', 'Sakurabashi / Eki Marche', '大丸梅田店・地下街', ['JR', 'Y11']]
  const sakuraNorthDir: Direction = ['桜橋口・西口連絡', 'Sakurabashi / West Gate Link', 'イノゲート大阪・うめきた方面', ['JR']]
  const sakuraSouthDir: Direction = ['桜橋口・西梅田', 'Sakurabashi / Nishi-Umeda', '四つ橋線・KITTE大阪・ハービス', ['Y11', 'BUS']]
  const westNorthDir: Direction = ['西口・イノゲート大阪', 'West Gate / INOGATE', 'バルチカ03・うめきた公園', ['JR']]
  const westSouthDir: Direction = ['西口・KITTE大阪', 'West Gate / KITTE Osaka', 'ハービス・空港バス・西梅田', ['Y11', 'BUS']]
  for (const [x, z] of [
    [-1, -22],
    [-1, 32],
    [120, -34.5],
    [120, 27.525],
    [-55, -18],
    [-55, 35],
    [-132, -16],
    [-132, 31],
    [-211, -20],
    [-211, 29],
  ]) {
    const mido = x > 0
    const eki = x === -55
    const sakura = x === -132
    const west = x === -211
    const w = mido ? 6.83 : eki || sakura || west ? 6.2 : 7.23
    b.block(x, 3.079, z, w + 0.107, 1.156, 0.145, black, steel)
    for (const d of [-1, 1]) {
      const ahead = d * z > 0
      const arrow: ArrowDir = d > 0 ? 'left' : 'right'
      const top = mido
        ? d > 0
          ? midoNorth
          : midoSouth
        : eki
          ? d > 0
            ? ekiNorthDir
            : ekiSouthDir
          : sakura
            ? d > 0
              ? sakuraNorthDir
              : sakuraSouthDir
            : west
              ? d > 0
                ? westNorthDir
                : westSouthDir
              : d > 0
                ? centralNorth
                : centralSouth
      const labels: Direction[] = mido
        ? ahead
          ? [
              ['JR線のりば（御堂筋口）', 'JR Lines (Midosuji Gate)', arrow, ['JR']],
              ['イーストコート', 'East Court', 'up'],
            ]
          : d > 0
            ? [
                ['ルクア', 'LUCUA', 'left'],
                ['地下鉄御堂筋線　梅田駅', 'Midosuji Line / Umeda', 'up', ['M16']],
              ]
            : [
                ['大阪シティバス', 'Osaka City Bus', 'up', ['BUS']],
                ['南口　のりば', 'JR Lines (South Gate)', 'right', ['JR']],
              ]
        : eki
          ? [
              ['エキマルシェ大阪口', 'Eki Marche Gate', d > 0 ? 'right' : 'left', ['JR']],
              ['エキマルシェ大阪', 'Eki Marche Osaka', d > 0 ? 'left' : 'right'],
            ]
          : sakura
            ? [
                ['JR大阪駅　桜橋口', 'Sakurabashi Gate', d > 0 ? 'right' : 'left', ['JR']],
                ['西口連絡・UMEST', 'West Gate Link / UMEST', d > 0 ? 'left' : 'right'],
              ]
            : west
              ? [
                  ['JR大阪駅　西口', 'JR West Gate', d > 0 ? 'right' : 'left', ['JR']],
                  ['うめきた地下口・KITTE', 'Umekita / KITTE Osaka', 'up'],
                ]
              : ahead
                ? [
                    ['JR大阪駅　中央口', 'JR Osaka Sta. (Central Gate)', arrow, ['JR']],
                    ['きっぷうりば', 'Tickets', 'up'],
                  ]
                : d > 0
                  ? [
                      ['ルクア イーレ', 'LUCUA 1100', 'left'],
                      ['ルクア', 'LUCUA', 'right'],
                    ]
                  : [
                      ['阪神電車', 'Hanshin Railway', 'up', ['HS']],
                      ['大丸梅田店', 'Daimaru Umeda', 'up'],
                    ]
      b.wall(x, 3.079, z + d * 0.078, w, 1.105, d > 0 ? 0 : Math.PI, interchange(top, labels))
      b.block(x + d * w * 0.405, 3.842, z, 0.042, 0.381, 0.042, 0x52575e, steel)
    }
  }
}

function piers(b: Batch, mezzanine: Area[], guide: T.Material) {
  for (const f of fixtures.filter((f) => f.y === 0 && f.x1 - f.x0 === 1 && f.z1 - f.z0 === 1)) {
    const x = f.x0 + 0.5,
      z = f.z0 + 0.5
    const h = mezzanine.some((a) => contains(a, x, z, 0.64)) ? 2.803 : 3.978
    const marble = x < 0 || x === 5
    b.block(x, h / 2, z, 0.919, h, 0.919, marble ? 0xe6d6bb : 0xdedfdc)
    b.block(x, 0.392, z, 0.993, 0.784, 0.993, marble ? 0x58514b : 0x696967)
    for (const joint of [0.137, 0.338, 0.556, 0.776, 2.396, h - 0.083])
      b.block(x, joint, z, 1, 0.02, 1, 0x424240, steel)
    for (const d of [-1, 1]) {
      if (marble) {
        b.block(x, 1.724, z + d * 0.472, 0.834, 1.261, 0.028, 0x7d7a75, steel)
        b.wall(x, 1.724, z + d * 0.497, 0.766, 1.183, d > 0 ? 0 : Math.PI, guide)
      }
      b.block(x + d * 0.474, h - 0.269, z, 0.032, 0.274, 0.902, 0x575650, steel)
      for (let j = -7; j <= 7; j++)
        b.block(x + d * 0.497, h - 0.255, z + j * 0.057, 0.015, 0.236, 0.027, 0x929187, steel)
    }
    b.block(x, h - 0.113, z, 1.283, 0.201, 1.274, 0x827d74, steel)
    b.block(x, h - 0.213, z, 1.196, 0.032, 1.2, warm, glow)
    contact(b, x, 0, z, 2.812, 2.815)
  }
}

function crossingDirection(east: boolean, westEnd: boolean) {
  const map = canvas(1248, 178, (c) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, 1248, 178)
    c.fillStyle = JR.exitBg
    c.fillRect(284, 0, 680, 178)
    drawArrow(c, 348, 89, 86, 'up', JR.exitInk)
    drawFloorCircle(c, 444, 89, 76, '1F', JR.exitInk, JR.exitBg)
    label(c, east ? '中央出口' : '桜橋出口', 504, 62, 68, JR.exitInk, 760)
    label(c, east ? 'Central Exit' : 'Sakurabashi Exit', 506, 130, 36, '#23262c', 560, 'left', 442)
    for (const side of [-1, 1]) {
      const center = 624 + side * 484
      const north = east === side < 0
      if (north) {
        drawLineBadge(c, center - 78, 52, 42, 'A')
        label(c, '5–11', center + 16, 54, 48, '#ffffff', 760, 'center')
      } else {
        const passedLoop = !east && westEnd
        if (!passedLoop) drawLineBadge(c, center - 92, 52, 38, 'O')
        drawLineBadge(c, center - 48, 52, 38, 'G')
        label(c, passedLoop ? '3・4' : '1–4', center + 36, 54, 48, '#ffffff', 760, 'center')
      }
      drawArrow(c, center, 126, 66, side < 0 ? 'turnLeft' : 'turnRight', '#fffef4')
    }
  })
  return new T.MeshBasicMaterial({
    map,
    toneMapped: false,
    name: east ? 'To Central Gate' : 'To Sakurabashi Gate',
  })
}

function crossingHall(scene: T.Scene) {
  const g = new T.Group(),
    b = new Batch(g)
  g.name = 'Sakurabashi M2 arcade'
  scene.add(g)
  jrCrossing(g)
  for (const x of [-96.23, -48.07]) {
    const east = crossingDirection(true, x < -75)
    const west = crossingDirection(false, x < -75)
    b.block(x, 5.29, crossingZ, 0.126, 0.429, 2.831, black, steel)
    for (const side of [-1, 1]) {
      b.block(x, 5.563, crossingZ + side * 1.082, 0.042, 0.155, 0.051, 0x757678, steel)
      b.wall(x + side * 0.066, 5.29, crossingZ, 2.77, 0.392, (side * Math.PI) / 2, side < 0 ? east : west)
    }
  }
  // Narrow heads between the shop frames and the M2 ceiling trim.
  for (const { x0, x1, z0, z1, side } of crossingShops) {
    const width = x1 - x0,
      x = (x0 + x1) * 0.5,
      edge = side > 0 ? z1 : z0
    b.block(x, 5.51, (z0 + z1) * 0.5, width, 0.222, z1 - z0, 0xc5c3bb)
    b.block(x, 5.525, edge, 0.997 * width, 0.152, 0.053, 0x6c6b68, steel)
    b.block(x, 5.504, edge + side * 0.031, width - 0.076, 0.031, 0.012, warm, glow)
    for (const end of [x0 + 0.011, x1 - 0.011]) b.block(end, 5.514, edge, 0.02, 0.207, 0.073, 0x343335, steel)
  }
  b.finish()
  return g
}

export function jrPassages(scene: T.Scene, guide: T.Material) {
  const arcade = crossingHall(scene)
  const g = new T.Group(),
    b = new Batch(g)
  scene.add(g)
  g.name = 'JR main passages'
  piers(
    b,
    areas.filter((a) => a.y === 3),
    guide,
  )
  directionBoards(b)
  b.finish(83)
  const m = new T.Group(),
    clock = new Batch(m)
  m.name = 'Central M2 time'
  scene.add(m)
  const map = canvas(512, 179, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map })
  clock.block(-38.162, 5.286, -41.8, 1.211, 0.476, 0.223, black, steel)
  for (const d of [-1, 1]) {
    clock.block(-38.162 + d * 0.438, 5.574, -41.8, 0.035, 0.113, 0.056, 0x67686d, steel)
    clock.wall(-38.162, 5.286, -41.8 + d * 0.114, 1.113, 0.389, d > 0 ? 0 : Math.PI, material)
  }
  clock.finish()
  let last = ''
  return (time: number, p: Pos) => {
    g.visible = Math.abs(p.y) < 5.956 && p.x > -245 && p.x < 226 && Math.abs(p.z) < 148
    arcade.visible = p.y >= 0 && p.y < 6.18 && Math.abs(p.z - crossingZ) < 81 && Math.abs(p.x + 72) < 93
    m.visible = Math.abs(p.y - 3) < 3.25 && Math.hypot(p.x + 38, p.z + 42) < 71
    if (!m.visible) return
    const now = clockText(time)
    if (now === last) return
    last = now
    c.clearRect(0, 0, 512, 179)
    c.fillStyle = '#12131a'
    c.fillRect(0, 0, 512, 179)
    label(c, now, 256, 87, 135, '#aaccff', 570, 'center')
    map.needsUpdate = true
  }
}

// Opaque tiled returns on M2; the central and Sakurabashi flights meet
// at real gaps in boundary(), never by walking through the glass.
export function liner(b: Batch, x: number, z: number, length: number, angle: number) {
  const tile = 0xdedcd3
  // Start tile above the 832 mm plinth. End caps are visible at every opening.
  b.block(x, 4.756, z, length, 1.848, 0.134, tile, undefined, angle)
  b.block(x, 3.416, z, length, 0.832, 0.148, 0x666461, undefined, angle)
  for (const h of [0.17, 0.389, 0.608, 0.821, 2.558])
    b.block(x, 3 + h, z, length - 0.016, 0.014, 0.156, black, steel, angle)
  b.block(x, 5.615, z, length - 0.016, 0.059, 0.147, 0x827d73, steel, angle)
  const nx = Math.ceil(length / 1.276)
  for (let j = 1; j < nx; j++) {
    const t = length * (j / nx - 0.5)
    b.block(
      x + t * Math.cos(angle),
      4.345,
      z - t * Math.sin(angle),
      0.011,
      2.625,
      0.146,
      0x969491,
      undefined,
      angle,
    )
  }
}
