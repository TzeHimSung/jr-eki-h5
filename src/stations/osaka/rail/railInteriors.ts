import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, label, moduleCanvas, rod16, steel } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { stationSign, tracks, type StockId, type Track } from './rail.ts'

const equipped = new Set<StockId>(['225-main', '225-loop', '323', '321', '287-red', '287-ocean', '281'])
const tileWidth = 160, tileHeight = 90
const columns = 4, rows = Math.ceil((tracks.length + 1) / columns)

// Tile zero is common to all doorways. The other tiles use the same line
// codes and neighbours as the corresponding platform, including Umekita.
const lcd = new T.MeshBasicMaterial({
  name: 'WEST VISION', toneMapped: false,
  map: moduleCanvas(columns * tileWidth, rows * tileHeight, c => {
    c.fillStyle = '#f6fcff'
    c.fillRect(0, 0, columns * tileWidth, rows * tileHeight)
    c.fillStyle = '#173860'
    c.fillRect(0, 0, tileWidth, 21)
    label(c, '次は    Next', 80, 10, 14, '#ffffff', 700, 'center')
    label(c, '大阪', 80, 46, 40, '#142333', 900, 'center')
    label(c, 'Osaka', 80, 76, 19, '#165c98', 700, 'center')
    tracks.forEach((track, i) => {
      const tile = i + 1
      const { line, previous, next } = stationSign(track)
      const ink = '#' + new T.Color(track.color).getHexString()
      c.save()
      c.translate((tile % columns) * tileWidth, Math.floor(tile / columns) * tileHeight)
      c.fillStyle = '#152330'
      c.fillRect(0, 0, tileWidth, 24)
      c.fillStyle = ink
      c.fillRect(5, 3, 19, 18)
      label(c, line, 14, 12, 14, '#ffffff', 800, 'center')
      label(c, track.line, 89, 12, 14, '#ffffff', 700, 'center', 123)
      c.fillStyle = ink
      c.fillRect(2, 44, 156, 7)
      for (const [j, name] of [previous?.next, '大阪', next].entries()) {
        if (!name) continue
        const x = 27 + j * 53
        c.fillStyle = j === 1 ? '#f04a2e' : '#132942'
        c.beginPath()
        c.arc(x, 47, j === 1 ? 11 : 7, 0, 2 * Math.PI)
        c.fill()
        c.fillStyle = '#ffffff'
        c.fillRect(x - 3, 44, 6, 6)
        label(c, name, x, 71, j === 1 ? 17 : 13, j === 1 ? '#cb3017' : '#162837', 800, 'center', 49)
      }
      c.restore()
    })
  }),
})

function screen(tile: number, x: number) {
  const panel = new T.PlaneGeometry(0.376, 0.212).translate(x, 0, 0)
  const uv = panel.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const u = (tile % columns + 0.012 + 0.976 * uv.getX(i)) / columns
    const v = 1 - (Math.floor(tile / columns) + 0.018 + 0.964 * (1 - uv.getY(i))) / rows
    uv.setXY(i, u, v)
  }
  return panel
}

const pairs = new Map(tracks.map((t, i) =>
  [t.number, mergeGeometries([screen(i + 1, -0.205), screen(0, 0.205)])]))

export function doorHeader(near: Batch, t: Track, stock: StockId, x: number, s: number) {
  if (!equipped.has(stock)) return
  near.block(x, 2.224, s * 1.164, 0.832, 0.256, 0.137, 0x1c232c, jrPbr().paintedSteel)
  near.block(x, 2.224, s * 1.093, 1, 1, 1, 0xffffff, lcd, s > 0 ? Math.PI : 0, 0, 0, pairs.get(t.number))
}

const cards = new T.MeshBasicMaterial({
  name: 'Hanging cards', toneMapped: false,
  map: moduleCanvas(384, 112, c => {
    c.fillStyle = '#ffcb4e'
    c.fillRect(0, 0, 192, 112)
    c.fillStyle = '#1d4a72'
    c.fillRect(192, 0, 192, 112)
    c.fillStyle = '#fc6754'
    c.beginPath()
    c.arc(158, 31, 24, 0, Math.PI * 2)
    c.fill()
    for (let j = 0; j < 14; j++) {
      c.fillStyle = j % 2 ? '#255369' : '#306e7b'
      c.fillRect(14 * j, 95 - (j * 17) % 31, 13, 52)
    }
    label(c, '大阪散歩', 12, 27, 28, '#183347', 900)
    label(c, 'OSAKA  CITY  WALK', 13, 53, 11, '#183347', 800)
    for (let j = 0; j < 4; j++) {
      c.fillStyle = j % 2 ? '#458f9c' : '#65b8b1'
      c.beginPath()
      c.moveTo(196 + j * 43, 112)
      c.lineTo(240 + j * 43, 67 - 12 * (j % 2))
      c.lineTo(293 + j * 43, 112)
      c.fill()
    }
    label(c, '週末、京都へ', 203, 28, 25, '#fff9d7', 800)
    label(c, 'KYOTO  WEEKEND', 205, 53, 11, '#ffffff', 700)
    c.fillStyle = '#f2f0e5'
    c.fillRect(189, 0, 6, 112)
  }),
})

export function hangingCards(near: Batch, x: number) {
  for (const dx of [-6.2, -3.1, 0, 3.1, 6.2]) {
    near.block(x + dx, 2.378, 0, 0.031, 0.11, 1.115, 0x899496, steel)
    for (const s of [-1, 1]) {
      near.wall(x + dx + s * 0.004, 2.167, 0, 1.086, 0.318, s * Math.PI / 2, cards)
    }
  }
}

const outline = new T.Shape()
outline.moveTo(0.74, 0.32)
outline.lineTo(1.314, 0.32)
outline.lineTo(1.314, 1.34)
outline.lineTo(1.008, 1.34)
outline.quadraticCurveTo(0.74, 1.32, 0.74, 0.985)
outline.closePath()
const sleeve = new T.ExtrudeGeometry(outline, { depth: 0.023, bevelEnabled: false, curveSegments: 6 })
  .translate(0, 0, -0.0115)
const edge = outline.getPoints(6)
const bend = [[0.74, 0.86], [0.663, 0.96], [0.627, 1.076], [0.627, 1.63], [0.686, 1.79], [0.797, 1.88]]

export function benchEnd(near: Batch, x: number, s: number, priority: boolean, brushed: T.Material) {
  near.block(x, 0, 0, 1, 1, 1, 0xffffff, jrPbr().frostedGlassPbr, -s * Math.PI / 2, 0, 0, sleeve)
  near.block(x, 0.239, s * 1.025, 0.056, 0.229, 0.602, 0xc2cace, brushed)
  near.block(x, 0.675, s * 0.744, 0.043, 0.665, 0.043, 0xb3bbc4, brushed, 0, 0, 0, rod16)
  for (let i = 3; i < edge.length - 1; i++) {
    const a = edge[i - 1], b = edge[i]
    near.pipe(x, a.y, s * a.x, x, b.y, s * b.x, 0.031, 0xc7ced2, steel)
  }
  // The grab pole bows into the aisle and returns to the luggage rack.
  for (let i = 1; i < bend.length; i++) {
    const [a, y] = bend[i - 1], [b, Y] = bend[i]
    const yellow = priority && i > 1 && i < bend.length - 1
    near.pipe(x, y, s * a, x, Y, s * b, 0.037, yellow ? 0xffbf18 : 0xc7cdd1,
      yellow ? jrPbr().paintedSteel : brushed, false, true)
  }
}
