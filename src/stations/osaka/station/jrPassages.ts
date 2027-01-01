import * as T from 'three'
import { Batch, canvas, contact, glow, label, steel, warm } from '../../../core/art.ts'
import { boardPainter, type BoardRequest } from '../../../core/runtime/boardQueue.ts'
import { contains, type Area, type Pos } from '../../../core/world.ts'
import type { OsakaBoardFace } from '../workers/boards.worker.ts'
import { centralDevices } from './centralEastLayout.ts'
import { crossingShops } from './jrCrossingLayout.ts'
import { crossingZ } from './jrMezzanine.ts'
import { jrCrossing } from './jrCrossing.ts'
import { paintPassageClock, passageSize } from './jrPassagesPainter.ts'
import { buildingScreens } from './serviceScreens.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { cornerGuards } from './microDetails.ts'
import { sakuraColumnX, sakuraSpine } from './perimeter1fLayout.ts'
import { clockText } from '../rail/rail.ts'
import { areas, fixtures, gates } from '../layout.ts'
import {
  JR,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  drawOperatorBadge,
  jrSuspension,
  umedaFaceMaterial,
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
  const ekiNorthDir: Direction = ['エキマルシェ大阪', 'Eki Marche Osaka', 'ノースゲートビル方面']
  const ekiSouthDir: Direction = ['中央南口方面', 'Central South Exit', '大丸梅田店・地下街']
  const sakuraNorthDir: Direction = ['ノースゲートビル', 'North Gate Building', 'JR 高速バス・うめきた方面', ['BUS']]
  const sakuraSouthDir: Direction = ['西梅田方面', 'Nishi-Umeda', '四つ橋線・KITTE大阪・ハービス', ['Y11', 'BUS']]
  const westNorthDir: Direction = ['イノゲート大阪', 'INOGATE Osaka', 'バルチカ03・うめきた公園']
  const westSouthDir: Direction = ['KITTE大阪', 'KITTE Osaka', 'JPタワー大阪・ハービス']
  for (const [id, x, z, width] of [
    ['central', -1, -22],
    ['central', -1, 32],
    ['midosuji', 120, -34.5],
    ['midosuji', 120, 27.525],
    // The G02 light box narrows this aisle to 4.5 m at sign height.
    ['ekiMarche', -55.16, -18, 4.02],
    ['ekiMarche', -55, 35],
    ['sakurabashi', sakuraSpine, -16],
    ['sakurabashi', sakuraSpine, 31],
    ['west', -211, -20],
    ['west', -211, 29],
  ] as const) {
    const entrance = gates.find((g) => g.id === id)!
    const mido = id === 'midosuji'
    const eki = id === 'ekiMarche'
    const sakura = id === 'sakurabashi'
    const west = id === 'west'
    const w = width ?? (mido ? 6.83 : eki || sakura || west ? 6.2 : 7.23)
    const h = Math.min(1.105, w * 0.18)
    b.block(x, 3.079, z, w + 0.107, h + 0.051, 0.145, black, steel)
    for (const d of [-1, 1]) {
      // The reader travels along -d Z. A gate may lie beyond both signs,
      // as at Sakurabashi, or between them, as at the other approaches.
      const ahead = d * (z - entrance.z) > 0
      const right = d * (entrance.x - x) > 0
      const arrow: ArrowDir = right ? 'right' : 'left'
      const turn: ArrowDir = right ? 'turnRight' : 'turnLeft'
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
              ahead
                ? [entrance.name + '（IC専用）', entrance.en + ' (IC only)', turn, ['JR']]
                : d > 0
                  ? ['JR 高速バス', 'JR Highway Bus', 'up', ['BUS']]
                  : ['中央口', 'Central Gate', 'turnLeft', ['JR']],
              d > 0
                ? ['ルクア イーレ 1F', 'LUCUA 1100 1F', 'up']
                : ['桜橋口', 'Sakurabashi Gate', 'turnRight', ['JR']],
            ]
          : sakura
            ? ahead
              ? [
                  [entrance.name, entrance.en, turn, ['JR']],
                  ['西口連絡・UMEST', 'West Gate Link / UMEST', 'turnRight', ['JR']],
                ]
              : [
                  ['イノゲート大阪', 'INOGATE Osaka', 'turnLeft'],
                  ['ルクア イーレ 1F', 'LUCUA 1100 1F', 'turnRight'],
                ]
            : west
              ? [
                  ahead
                    ? ['JR線のりば（' + entrance.name + '）', 'JR ' + entrance.en, turn, ['JR']]
                    : d > 0
                      ? ['エキマルシェ大阪 UMEST', 'EKI MARCHE Osaka UMEST', 'upRight']
                      : ['西梅田駅', 'Nishi-Umeda Station', 'up', ['Y11']],
                  d > 0
                    ? ['うめきた地下口', 'Umekita Underground Gate', 'up', ['JR']]
                    : ['空港バス', 'Airport Bus', 'up', ['BUS']],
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
      b.wall(x, 3.079, z + d * 0.078, w, h, d > 0 ? 0 : Math.PI, interchange(top, labels))
    }
    jrSuspension(b, {
      x, z, rot: 0, top: 3.079 + (h + 0.051) / 2, ceiling: 3.9935,
      offsets: [-w * 0.405, w * 0.405],
    })
  }
}

function piers(b: Batch, mezzanine: Area[], guide: T.Material) {
  const { honedMarble, flamedGranite } = jrPbr()
  for (const f of fixtures.filter((f) => f.y === 0 && f.x1 - f.x0 === 1 && f.z1 - f.z0 === 1)) {
    const x = f.x0 + 0.5,
      z = f.z0 + 0.5
    const h = mezzanine.some((a) => contains(a, x, z, 0.64)) ? 2.803 : 3.978
    const marble = x < 0 || x === 5
    // The south-facing ATM occupies the pier itself. Keep the opposite
    // directory and the solid back, but not a second map across the LCD.
    const atm = centralDevices.find((m) => m.style === 'atm' && m.yaw === 0 && contains(f, m.x, m.z))
    const recess = atm?.h ?? 0
    const stone = marble ? 0xe6d6bb : 0xdedfdc
    const shaft = 0.919
    b.block(x, (h + recess) / 2, z, shaft, h - recess, shaft, stone, honedMarble)
    if (!atm) cornerGuards(b, x, z, shaft, shaft, 0.786)
    if (atm) {
      const back = atm.z - atm.d / 2, rear = z - shaft / 2
      b.block(x, recess / 2, (rear + back) / 2, 0.993, recess, back - rear, stone, honedMarble)
      for (const [lo, hi] of [[f.x0, atm.x - atm.w / 2], [atm.x + atm.w / 2, f.x1]]) {
        if (hi > lo) b.block((lo + hi) / 2, recess / 2, z, hi - lo, recess, 0.996, 0x58514b, flamedGranite)
      }
      b.block(x, recess + 0.012, z + 0.022, 1, 0.044, 0.951, 0x424240, steel)
    } else b.block(x, 0.392, z, 0.993, 0.784, 0.993, marble ? 0x58514b : 0x696967, flamedGranite)
    for (const joint of [0.137, 0.338, 0.556, 0.776, 2.396, h - 0.083])
      if (joint > recess) b.block(x, joint, z, 1, 0.02, 1, 0x424240, steel)
    if (x === sakuraColumnX) {
      // Fit the kick collar within the metre-square plinth. The north
      // and south faces keep their maps; the blades face across the hall.
      b.block(x, 0.071, z, 1, 0.106, 1, 0x22272a, steel)
      b.block(x, 0.824, z, 0.976, 0.075, 0.976, 0xa7a39c, steel)
      b.block(x, 0.871, z, 0.947, 0.02, 0.947, 0xffdfae, glow)
      const southOfGate = z >= 37
      for (const side of [-1, 1]) {
        // Distinguish corridor columns north of Sakurabashi Gate (z < 37) from the
        // corner column at z = 40 so arrows never point south away from Sakurabashi Gate.
        const blades = southOfGate
          ? side < 0
            ? ([
                [0, '桜橋口', 'Sakurabashi Gate', 'up', 'jrExit'],
                [1, 'ノースゲート・うめきた', 'North Gate / Umekita', 'left', 'jrDark'],
              ] as const)
            : ([
                [0, '西口・KITTE大阪', 'West Gate / KITTE', 'up', 'jrExit'],
                [1, 'ノースゲート・うめきた', 'North Gate / Umekita', 'right', 'jrDark'],
              ] as const)
          : ([
              [0, '桜橋口', 'Sakurabashi Gate', side < 0 ? 'right' : 'left', 'jrExit'],
              [1, '西口・KITTE大阪', 'West Gate / KITTE', side < 0 ? 'right' : 'left', 'jrDark'],
            ] as const)
        for (const [i, jp, en, arrow, theme] of blades) {
          const y = 1.87 - i * 0.376
          b.block(x + side * 0.473, y, z, 0.037, 0.367, 0.862, black, steel)
          b.wall(
            x + side * 0.499,
            y,
            z,
            0.842,
            0.348,
            (side * Math.PI) / 2,
            umedaFaceMaterial({ jp, en, arrow }, 0.842, 0.348, theme, 'Sakurabashi column directions'),
          )
        }
      }
    }
    for (const d of [-1, 1]) {
      if (marble && (!atm || d < 0)) {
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
  const update=jrCrossing(g)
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
  return {arcade:g,update}
}

export function jrPassages(
  scene: T.Scene, guide: T.Material, boards: BoardRequest<OsakaBoardFace> | undefined = buildingScreens?.boards,
) {
  const {arcade,update} = crossingHall(scene)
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
  const map = canvas(passageSize.w, passageSize.h, () => {})
  const paint = boardPainter(map, paintPassageClock)
  const material = new T.MeshBasicMaterial({ map })
  material.userData.reactive = 0.8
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
    if (arcade.visible) update(time,p)
    const distance = Math.hypot(p.x + 38, p.z + 42)
    m.visible = Math.abs(p.y - 3) < 3.25 && distance < 71
    if (!m.visible) return
    const now = clockText(time)
    if (now === last) return
    last = now
    paint({ kind: 'jrClock', text: now }, boards, distance)
  }
}

// Opaque tiled returns on M2; the central and Sakurabashi flights meet
// at real gaps in boundary(), never by walking through the glass.
export function liner(b: Batch, x: number, z: number, length: number, angle: number) {
  const tile = 0xdedcd3
  // Start tile above the 832 mm plinth. End caps are visible at every opening.
  b.block(x, 4.756, z, length, 1.848, 0.134, tile, jrPbr().honedMarble, angle)
  b.block(x, 3.416, z, length, 0.832, 0.148, 0x666461, jrPbr().flamedGranite, angle)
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
      jrPbr().paintedSteel,
      angle,
    )
  }
}
