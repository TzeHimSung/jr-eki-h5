import * as T from 'three'
import { canvas, label, steel, type Batch } from '../../../core/art.ts'
import { onward } from './jrWaymarks.ts'
import { transferLegend } from './westPlatformSigns.ts'
import { umekitaBank, westBank, linkPiers } from '../station/westTransferLayout.ts'
import {
  JR,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  type JrLineCode,
} from './index.ts'

const black = JR.darkBg,
  white = JR.whiteBg,
  gold = JR.exitBg
const graphite = 0x292b2d,
  metal = 0x888e91
type Ink = CanvasRenderingContext2D
type Service = [string, JrLineCode | '', string, string]
const services: Service[] = [
  ['1・2', 'O', '大阪環状線', 'Osaka Loop Line'],
  ['3・4', 'G', 'JR宝塚線', 'JR Takarazuka Line'],
  ['5・6', 'A', 'JR神戸線', 'JR Kobe Line'],
  ['7–10', 'A', 'JR京都線', 'JR Kyoto Line'],
  ['11', '', '特急サンダーバード', 'THUNDERBIRD'],
]
function lines(c: Ink) {
  for (const [i, [number, code, jp, en]] of services.entries()) {
    const x = 188 + i * 282
    if (i > 0) {
      c.fillStyle = '#474e5a'
      c.fillRect(x - 6, 30, 3, 212)
    }
    label(c, number, x + 132, 76, 102, white, 680, 'center', 240)
    if (code) {
      drawLineBadge(c, x + 36, 184, 52, code)
    }
    const left = x + (code ? 70 : 12)
    label(c, jp, left, 166, 33, white, 700, 'left', 194)
    label(c, en, left, 204, 24, JR.darkMuted, 540, 'left', 198)
  }
}

// Yellow fields point to exits, not to the trains. Westbound walkers
// see the grouped platform spans, northbound walkers see HARUKA / F.
function directory(north: boolean, descending: boolean) {
  const map = canvas(2560, 272, (c) => {
    c.fillStyle = north ? white : black
    c.fillRect(0, 0, 2560, 272)
    const dir = descending ? 'down' : 'up'
    drawArrow(c, 92, 136, 128, dir, north ? JR.exitInk : white)
    if (north) {
      transferLegend(c, 218, 0, 614, 272)
    } else lines(c)
    const start = north ? 882 : 1608
    c.fillStyle = gold
    c.fillRect(start, 0, 2560 - start, 272)
    drawArrow(c, start + 82, 136, 128, dir, JR.exitInk)
    const title = north ? 'うめきた地下出口' : '西出口'
    label(c, title, start + 188, 72, 86, JR.exitInk, 760, 'left', north ? 738 : 307)
    label(
      c,
      north ? 'Umekita Underground Exit' : 'West Exit',
      start + 188,
      160,
      50,
      JR.exitInk,
      620,
      'left',
      north ? 716 : 270,
    )
    label(c, north ? '우메키타 지하 출구' : '서쪽 출구', start + 190, 222, 32, '#24272e', 580)
    const badge = north ? 1876 : 2158
    drawFloorCircle(c, badge, 74, 102, north ? 'B1' : '1F', JR.exitInk, gold)
    const [a, A, b, B] = onward[north ? 'うめきた地下口' : '西口']
    for (const [y, jp, en] of [
      [64, a, A],
      [194, b, B],
    ] as const) {
      const x = badge + 86,
        w = 2524 - x
      label(c, jp, x, y - 14, 44, JR.exitInk, 720, 'left', w)
      label(c, en, x, y + 34, 30, '#24272e', 560, 'left', w)
    }
  })
  return new T.MeshBasicMaterial({ name: north ? 'To Umekita' : 'To West Gate', map, toneMapped: false })
}

function blade(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  top: number,
  front: T.Material,
  back: T.Material,
) {
  const h = (w * 272) / 2560
  b.block(x, y, z, w + 0.096, h + 0.085, 0.176, graphite, steel)
  for (const d of [-1, 1]) {
    b.wall(x, y, z + d * 0.092, w, h, d < 0 ? Math.PI : 0, d > 0 ? front : back)
    b.block(x, y + d * (h / 2 + 0.028), z, w + 0.118, 0.04, 0.197, metal, steel)
  }
  for (const scale of [-0.4, 0, 0.4]) {
    const u = x + scale * w
    const base = y + h / 2 + 0.031
    b.block(u, (base + top) / 2, z, 0.059, top - base, 0.058, graphite, steel)
    b.block(u, top - 0.02, z, 0.262, 0.044, 0.166, metal, steel)
    b.block(u, base + 0.028, z, 0.193, 0.08, 0.123, graphite, steel)
    for (const j of [-1, 1])
      b.pipe(u + j * 0.068, base + 0.04, z, u + j * 0.02, base + 0.152, z, 0.014, metal, steel)
  }
}

function pierGuide(north: boolean) {
  const map = canvas(496, 1240, (c) => {
    c.fillStyle = black
    c.fillRect(0, 0, 496, 1240)
    c.fillStyle = gold
    c.fillRect(0, 0, 496, 235)
    label(c, north ? 'うめきた地下出口' : '西出口', 30, 58, 50, JR.exitInk, 760, 'left', 340)
    label(c, north ? 'Umekita Underground Exit' : 'West Exit', 30, 118, 28, '#24272e', 600, 'left', 340)
    drawFloorCircle(c, 74, 184, 72, north ? 'B1' : '1F', JR.exitInk, gold)
    drawArrow(c, 424, 118, 88, 'up', JR.exitInk)
    if (north) {
      transferLegend(c, 0, 251, 496, 228)
      for (const [j, [n, lineCode, jp, en]] of [
        ['21', 'O', '関西空港・和歌山', 'Kansai-airport / Wakayama'],
        ['22・23', 'F', 'おおさか東線', 'Osaka Higashi Line'],
        ['24', 'A', '新大阪・京都', 'Shin-Osaka / Kyoto'],
      ].entries() as IterableIterator<[number, [string, JrLineCode, string, string]]>) {
        const y = 566 + j * 201
        label(c, n, 29, y - 29, 58, white, 740)
        drawLineBadge(c, 260, y - 34, 54, lineCode)
        label(c, jp, 29, y + 37, 40, white, 700, 'left', 350)
        label(c, en, 29, y + 93, 27, JR.darkMuted, 560, 'left', 350)
        drawArrow(c, 428, y + 20, 72, 'up', white)
        c.fillStyle = '#4a505c'
        c.fillRect(26, y + 144, 445, 2)
      }
    } else {
      for (const [i, [n, code, jp, en]] of services.entries()) {
        const y = 344 + i * 192
        label(c, n, 21, y - 39, 64, white, 700)
        if (code) {
          // Uses drawLineBadge so G renders high-contrast black ink on yellow!
          drawLineBadge(c, 254, y - 44, 62, code)
        }
        label(c, jp, 23, y + 26, 38, white, 700, 'left', 346)
        label(c, en, 24, y + 68, 26, JR.darkMuted, 540, 'left', 344)
        drawArrow(c, 425, y, 76, 'up', white)
        c.fillStyle = '#4a505c'
        c.fillRect(24, y + 98, 446, 2)
      }
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

export function linkWayfinding(b: Batch, ceiling: number) {
  const north = directory(true, false),
    south = directory(false, false)
  // Keep all the information between the row of piers and the east wall.
  for (const z of [-91, -107]) blade(b, -180.17, -8.72, z, 7.68, ceiling, north, south)
  for (const r of [westBank, umekitaBank]) {
    const at = r.to
    const west = r === westBank
    const z = at.z + r.dz * 1.51
    blade(
      b,
      at.x,
      at.y + 3.08,
      z,
      7.65,
      at.y + 3.94,
      west ? directory(true, true) : north,
      west ? south : directory(false, true),
    )
  }
  const guides = [pierGuide(false), pierGuide(true)]
  for (const { x, z, w, d } of [linkPiers[0], linkPiers[linkPiers.length - 1]]) {
    for (const s of [-1, 1]) {
      b.block(x, -10.215, z + s * (d / 2 - 0.022), w - 0.078, 2.242, 0.056, graphite, steel)
      b.wall(x, -10.215, z + s * (d / 2 + 0.008), w - 0.115, 2.13, s === 1 ? 0 : Math.PI, guides[+(s > 0)])
    }
  }
}
