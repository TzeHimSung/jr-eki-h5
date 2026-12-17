import * as T from 'three'
import { canvas, label, steel, type Batch } from '../../core/art.ts'
import { onward } from './jrWaymarks.ts'
import { transferLegend } from './westPlatformSigns.ts'
import { umekitaBank, westBank, linkPiers } from './westTransferLayout.ts'

const black = '#16181b',
  white = '#fffef6',
  gold = '#ffdc22'
const graphite = 0x292b2d,
  metal = 0x888e91
type Ink = CanvasRenderingContext2D
type Service = [string, string, string, string, string]
const services: Service[] = [
  ['1・2', 'O', '大阪環状線', 'Osaka Loop Line', '#c6302f'],
  ['3・4', 'G', 'JR宝塚線', 'JR Takarazuka Line', '#e4a300'],
  ['5・6', 'A', 'JR神戸線', 'JR Kobe Line', '#1480bc'],
  ['7–10', 'A', 'JR京都線', 'JR Kyoto Line', '#1480bc'],
  ['11', '', '特急サンダーバード', 'THUNDERBIRD', '#181818'],
]
function lines(c: Ink) {
  for (const [i, [number, code, jp, en, color]] of services.entries()) {
    const x = 200 + i * 281
    label(c, number, x + 120, 79, 108, white, 620, 'center', 235)
    if (code) {
      c.fillStyle = color
      c.fillRect(x + 8, 157, 52, 52)
      label(c, code, x + 34, 184, 41, code === 'G' ? black : white, 720, 'center')
    }
    const left = x + (code ? 68 : 0)
    label(c, jp, left, 166, 34, white, 690, 'left', 198)
    label(c, en, left, 202, 25, white, 550, 'left', 206)
  }
}

// Yellow fields point to exits, not to the trains. Westbound walkers
// see the grouped platform spans, northbound walkers see HARUKA / F.
function directory(north: boolean, descending: boolean) {
  const map = canvas(2560, 272, (c) => {
    c.fillStyle = north ? white : black
    c.fillRect(0, 0, 2560, 272)
    const arrow = descending ? '↓' : '↑'
    label(c, arrow, 95, 133, 145, north ? black : white, 780, 'center')
    if (north) {
      transferLegend(c, 218, 0, 614, 272)
    } else lines(c)
    const start = north ? 882 : 1608
    c.fillStyle = gold
    c.fillRect(start, 0, 2560 - start, 272)
    label(c, arrow, start + 85, 121, 156, black, 740, 'center')
    const title = north ? 'うめきた地下出口' : '西出口'
    label(c, title, start + 197, 71, 90, black, 700, 'left', north ? 738 : 307)
    label(
      c,
      north ? 'Umekita Underground Exit' : 'West Exit',
      start + 197,
      160,
      52,
      black,
      630,
      'left',
      north ? 716 : 270,
    )
    label(c, north ? '우메키타 지하 출구' : '서쪽 출구', start + 200, 222, 33, black, 600)
    const badge = north ? 1876 : 2158
    c.fillStyle = black
    c.beginPath()
    c.arc(badge, 71, 51, 0, Math.PI * 2)
    c.fill()
    label(c, north ? 'B1' : '1F', badge, 74, 49, gold, 740, 'center')
    const [a, A, b, B] = onward[north ? 'うめきた地下口' : '西口']
    for (const [y, jp, en] of [
      [61, a, A],
      [193, b, B],
    ] as const) {
      const x = badge + 89,
        w = 2520 - x
      label(c, jp, x, y - 14, 44, black, 710, 'left', w)
      label(c, en, x, y + 34, 31, black, 570, 'left', w)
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
    label(c, north ? 'うめきた地下出口' : '西出口', 30, 62, 53, black, 720, 'left', 351)
    label(c, north ? 'Umekita Underground Exit' : 'West Exit', 30, 123, 30, black, 630, 'left', 350)
    label(c, north ? 'B1' : '1F', 35, 187, 49, black, 820)
    label(c, '↑', 426, 116, 96, black, 720, 'center')
    if (north) {
      transferLegend(c, 0, 251, 496, 228)
      for (const [j, [n, jp, en]] of [
        ['21', '関西空港・和歌山', 'Kansai-airport / Wakayama'],
        ['22・23', 'おおさか東線', 'Osaka Higashi Line'],
        ['24', '新大阪・京都', 'Shin-Osaka / Kyoto'],
      ].entries()) {
        const y = 566 + j * 201
        label(c, n, 29, y - 29, 61, white, 710)
        label(c, jp, 29, y + 37, 42, white, 680)
        label(c, en, 29, y + 93, 28, white, 590, 'left', 402)
        c.fillStyle = white
        c.fillRect(26, y + 144, 445, 2)
      }
    } else {
      for (const [i, [n, code, jp, en, color]] of services.entries()) {
        const y = 344 + i * 192
        label(c, n, 21, y - 39, 68, white, 650)
        if (code) {
          c.fillStyle = color
          c.fillRect(225, y - 77, 64, 64)
          label(c, code, 257, y - 44, 52, white, 700, 'center')
        }
        label(c, jp, 23, y + 26, 39, white, 690, 'left', 350)
        label(c, en, 24, y + 68, 27, white, 540, 'left', 344)
        label(c, '↑', 425, y, 82, white, 780, 'center')
        c.fillStyle = white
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
