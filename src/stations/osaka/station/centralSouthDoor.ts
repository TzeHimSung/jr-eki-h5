import * as T from 'three'
import { Batch, glass, glow, label, steel } from '../../../core/art.ts'
import { drawArrow, drawJrMonogram, JR, signMaterial } from '../signage/index.ts'
import {
  centralSouthBays,
  centralSouthDoorOpening,
  centralSouthJambs,
  centralSouthLeaves,
  centralSouthReturns,
} from './centralSouthDoorLayout.ts'

const { x, z, width, head, transomTop, outerHinge, stoneWidth } = centralSouthDoorOpening
const nickel = 0xb3afa4, bronze = 0x655f55, dark = 0x373734
const pane = glass.clone()
pane.opacity = 0.17
pane.side = T.FrontSide

function fascia(b: Batch) {
  const outerW = outerHinge * 2, innerW = 5.84, faceH = 0.726
  const outside = signMaterial('osaka-central-south-entry', outerW, faceH, (c, w, h) => {
    c.fillStyle = JR.whiteBg
    c.fillRect(0, 0, w, h)
    drawJrMonogram(c, w * 0.207, h * 0.265, h / 100)
    label(c, '大阪駅 中央南口', w * 0.285, h * 0.51, h * 0.54, JR.whiteInk, 760, 'left', w * 0.273)
    label(c, 'Osaka Station', w * 0.58, h * 0.36, h * 0.226, JR.whiteInk, 660, 'left', w * 0.233)
    label(c, 'South Central Gate', w * 0.58, h * 0.655, h * 0.226, JR.whiteInk, 660, 'left', w * 0.233)
  }, {
    name: 'Osaka Station South Central Gate', theme: 'jrWhite', role: 'entrance',
    texts: ['大阪駅 中央南口', 'Osaka Station', 'South Central Gate'], pxPerMeter: 210, maxW: 2048,
  })
  // Facing out, the clock is east (left) and the hotel is west (right).
  const directions = [
    ['left', '水の時計', 'Water Clock'],
    ['up', '南ゲート広場', 'South Gate Plaza'],
    ['right', 'ホテルグランヴィア大阪', 'Hotel Granvia Osaka'],
  ] as const
  const inside = signMaterial('osaka-central-south-exit', innerW, faceH, (c, w, h) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, w, h)
    c.fillStyle = JR.exitBg
    c.fillRect(0, 0, w, h * 0.448)
    label(c, 'ここは', w * 0.081, h * 0.223, h * 0.151, JR.exitInk, 600, 'left', w * 0.077)
    label(c, '中央南口', w * 0.177, h * 0.219, h * 0.331, JR.exitInk, 780, 'left', w * 0.207)
    label(c, 'South Central Exit', w * 0.413, h * 0.225, h * 0.235, JR.exitInk, 710, 'left', w * 0.388)
    drawArrow(c, w * 0.936, h * 0.224, h * 0.329, 'up', JR.exitInk)
    for (const [i, [arrow, jp, en]] of directions.entries()) {
      const u = w * [0.018, 0.28, 0.618][i]
      const room = w * [0.196, 0.264, 0.313][i]
      drawArrow(c, u + h * 0.111, h * 0.728, h * 0.21, arrow, JR.darkInk)
      label(c, jp, u + h * 0.281, h * 0.628, h * 0.174, JR.darkInk, 710, 'left', room)
      label(c, en, u + h * 0.281, h * 0.826, h * 0.114, JR.darkMuted, 560, 'left', room)
    }
  }, {
    name: 'South Central Exit', theme: 'jrDark', role: 'exit',
    texts: ['中央南口', 'South Central Exit', ...directions.flatMap(([, jp, en]) => [jp, en])],
    arrows: ['up', ...directions.map(([arrow]) => arrow)], pxPerMeter: 340, maxW: 2048,
  })

  const y = transomTop + 0.4
  b.block(x, (transomTop + 5.26) / 2, z, width, 5.26 - transomTop, 0.36, bronze, steel)
  b.block(x, y, z + 0.191, outerW + 0.108, faceH + 0.066, 0.09, nickel, steel)
  b.wall(x, y, z + 0.241, outerW, faceH, 0, outside)
  b.block(x, y, z - 0.209, innerW + 0.083, faceH + 0.061, 0.109, dark, steel)
  b.wall(x, y, z - 0.27, innerW, faceH, Math.PI, inside)
  for (const side of [-1, 1]) {
    b.block(x, transomTop, z + side * 0.136, width, 0.049, 0.138, nickel, steel)
    b.block(x, transomTop - 0.03, z + side * 0.161, outerW, 0.013, 0.039, 0xffefd1, glow)
  }
}

function leaf(b: Batch, detail: Batch, { x: u, hinge, tip, handle }: (typeof centralSouthLeaves)[number]) {
  const center = (hinge + tip) / 2, depth = tip - hinge
  b.block(u, head / 2, center, 0.019, head - 0.133, depth, 0xb0d5de, pane)
  for (const y of [0.091, head - 0.062])
    b.block(u, y, center, 0.058, 0.085, depth + 0.035, nickel, steel)
  for (const v of [hinge, tip]) b.block(u, head / 2, v, 0.038, head - 0.104, 0.033, bronze, steel)
  for (const y of [0.179, head - 0.173])
    detail.block(u, y, hinge, 0.061, 0.126, 0.093, dark, steel)

  // Each pull returns through the glass, with matching grips on the other side.
  for (const y of [0.923, 1.469])
    detail.pipe(u - 0.064, y, handle, u + 0.064, y, handle, 0.028, nickel, steel)
  for (const side of [-1, 1]) {
    const grip = u + side * 0.077
    detail.pipe(grip, 0.944, handle, grip, 1.448, handle, 0.031, bronze, steel)
    for (const end of [-1, 1])
      detail.pipe(grip, 1.196 + end * 0.252, handle, u + side * 0.059, 1.196 + end * 0.273, handle, 0.03, bronze, steel)
  }
}

export function centralSouthDoor(scene: T.Group) {
  const root = new T.Group()
  root.name = 'JR South Central Exit'
  scene.add(root)
  const b = new Batch(root), detail = new Batch(root)
  fascia(b)
  b.block(x, head + 0.086, z, outerHinge * 2 + 0.16, 0.181, 0.183, nickel, steel)
  for (const jamb of centralSouthJambs) {
    b.block(jamb, head / 2, z, 0.18, head, 0.161, nickel, steel)
    b.block(jamb, (head + transomTop) / 2, z, 0.077, transomTop - head, 0.103, bronze, steel)
  }
  const bottom = head + 0.173
  const stops = [x - outerHinge, ...centralSouthJambs, x + outerHinge]
  for (const [i, bay] of centralSouthBays.entries()) {
    const w = bay.half * 2
    const left = stops[i], right = stops[i + 1]
    b.block((left + right) / 2, (bottom + transomTop) / 2, z, right - left, transomTop - bottom, 0.032, 0xb5d7d9, pane)
    for (const side of [-1, 1]) {
      b.block(bay.x + side * bay.half, transomTop / 2, z, 0.061, transomTop, 0.118, nickel, steel)
      b.block(bay.x, head, z + side * 0.067, w - 0.15, 0.022, 0.04, 0xfff1d2, glow)
    }
  }
  for (const door of centralSouthLeaves) leaf(b, detail, door)
  for (const { stone, pane: u, span } of centralSouthReturns) {
    b.block(stone, 2.45, z, stoneWidth, 4.9, 0.396, 0x716d66)
    b.block(stone, 0.118, z, stoneWidth, 0.236, 0.417, dark, steel)
    for (let i = 1; i < 7; i++) detail.block(stone, i * 0.718, z, stoneWidth, 0.014, 0.404, dark, steel)
    b.block(u, transomTop / 2, z, span, transomTop, 0.032, 0xb5d7d9, pane)
    for (const y of [0.127, 1.136, head + 0.086])
      b.block(u, y, z, span, y < 1 ? 0.242 : 0.076, 0.11, bronze, steel)
    b.block(u, transomTop / 2, z, 0.045, transomTop, 0.089, nickel, steel)
  }
  b.finish(174)
  detail.finish(74)
}
