import * as T from 'three'
import { canvas, glow, label, steel } from '../../../../core/art.ts'
import { boardPainter, type BoardRequest } from '../../../../core/runtime/boardQueue.ts'
import { type Pos } from '../../../../core/world.ts'
import { localMinutes } from '../../rail/rail.ts'
import { buildingScreens } from '../../station/serviceScreens.ts'
import type { OsakaBoardFace } from '../../workers/boards.worker.ts'
import { plaque, print, Shop } from '../interiors/interiorArt.ts'
import { aDeck, linksC } from './linksLayout.ts'
import { linksMediaSize, paintLinksMedia } from './linksMediaPainter.ts'
import { drawArrow } from '../../signage/index.ts'

// Original stills, using the advertised 15-second slot rather than
// decoding 40 videos. The two 49-inch panels can carry one tall print.
export function linksChannel(portrait: boolean, boards: BoardRequest<OsakaBoardFace> | undefined = buildingScreens?.boards) {
  const visit = buildingScreens
  const { w, h } = linksMediaSize(portrait)
  const map = canvas(w, h, () => {})
  const paint = boardPainter(map, paintLinksMedia)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.name = portrait ? 'C passage signage' : 'A-deck programme'
  let last = -1
  function show(time: number, p: Pos | undefined = visit?.viewer) {
    if (localMinutes(time) < 7 * 60) {
      material.color.set(0)
      return
    }
    material.color.set(0xffffff)
    const index = T.MathUtils.euclideanModulo(Math.floor(time / 15), 4)
    if (index === last) return
    // Both callers have already applied their own floor and distance gates.
    const site = portrait ? linksC : aDeck
    const distance = p ? Math.hypot(p.x - site.x, p.z - site.z) : 0
    last = index
    paint({ kind: 'linksMedia', portrait, index }, boards, distance, 2)
  }
  return { material, show }
}

const iron = 0x27282b,
  black = 0x171719
function direction(west: boolean) {
  return print(446, 608, (c, w, h) => {
    c.fillStyle = '#1d1d20'
    c.fillRect(0, 0, w, h)
    for (const y of [94, 265]) {
      c.fillStyle = '#98928a'
      c.fillRect(8, y, w - 16, 2)
    }
    label(c, west ? '西入口' : '東入口', w * 0.5, 49, 59, '#fff9f1', 680, 'center', 248)
    drawArrow(c, west ? 54 : w - 54, 49, 56, west ? 'left' : 'right', '#fff9f1')
    label(c, 'ヨドバシカメラ', w * 0.5, 145, 48, '#f05a57', 940, 'center', w * 0.88)
    label(c, 'LINKS', w * 0.5, 222, 53, '#fff', 880, 'center')
    if (west) {
      label(c, 'Hotel Hankyu RESPIRE', w * 0.5, 325, 35, '#f6debd', 610, 'center', w * 0.91)
      label(c, 'スーパーマーケット', w * 0.5, 419, 42, '#fff', 660, 'center', w * 0.86)
      c.fillStyle = '#f8f2e0'
      c.fillRect(49, 483, w - 98, 81)
      label(c, 'CAFFÈ VELOCE', w * 0.5, 523, 40, '#3a2923', 850, 'center', w - 118)
    } else {
      for (const d of [-1, 1]) {
        const x = w * 0.5 + 101 * d
        c.beginPath()
        c.fillStyle = d < 0 ? '#058357' : '#f1a650'
        c.arc(x, 383, 78, 0, Math.PI * 2)
        c.fill()
        const ink = d < 0 ? '#fff' : '#b6301b'
        label(c, d < 0 ? 'STARBUCKS' : 'BURGER', x, 362, 29, ink, 840, 'center', 123)
        label(c, d < 0 ? 'COFFEE' : 'KING', x, 401, 32, ink, 820, 'center', 123)
      }
      label(c, '芝田・阪急 大阪梅田駅', w * 0.5, 526, 36, '#fff3ce', 650, 'center', w * 0.93)
    }
  })
}

export function aLanding(scene: T.Scene, boards?: BoardRequest<OsakaBoardFace>) {
  const g = new T.Group()
  g.name = 'A-deck landing'
  g.position.set(aDeck.x, 6, aDeck.z)
  g.rotation.y = aDeck.yaw
  scene.add(g)
  const b = new Shop(g)
  b.block(0, 1.678, 0.259, 9.737, 3.329, 0.229, black, steel)
  b.block(0, 1.426, 0.348, 5.623, 2.771, 0.147, 0x101118)
  b.block(0, 0.078, 0.426, 5.831, 0.086, 0.064, iron, steel)
  for (const d of [-1, 1]) {
    b.block(2.886 * d, 1.659, 0.352, 0.191, 3.255, 0.157, iron, steel)
    b.block(2.886 * d, 2.14, 0.437, 0.138, 0.234, 0.029, 0xf9eacf, glow)
    b.block(d * 3.78, 1.27, 0.37, 1.536, 2.261, 0.13, iron, steel)
    b.stamp(direction(d < 0), 3.78 * d, 1.272, 0.443, 1.509, 2.093)
    for (let j = 0; j < 4; j++) b.block(3.899 * d, 2.476 + 0.231 * j, 0.355, 1.789, 0.018, 0.072, 0x55524d)
  }
  b.stamp(
    plaque('西側　　　 ヨドバシカメラ　　　東側', '', '#171719', '#fff6e9', 1014, 93),
    0,
    2.855,
    0.385,
    4.952,
    0.385,
  )
  // Behind the screen, the camera department sees a fitted plinth,
  // not a back-to-front advertisement through the transparent curtain.
  b.block(0, 1.766, -0.017, 9.67, 3.511, 0.183, 0x35383b, steel)
  b.stamp(
    plaque('ヨドバシカメラ', 'MULTIMEDIA UMEDA', '#372e32', '#fff4da', 892, 183),
    0,
    2.257,
    -0.127,
    5.468,
    1.097,
    Math.PI,
  )
  for (let j = -11; j <= 11; j++) b.block(j * 0.414, 1.746, -0.113, 0.042, 3.394, 0.013, 0x58585a, steel)
  const { material, show } = linksChannel(false, boards)
  const screen = new T.Mesh(new T.PlaneGeometry(4.5, 2.5), material)
  screen.name = 'A-deck Vision'
  screen.position.set(0, 1.423, 0.437)
  g.add(screen)
  const detail = b.compile()
  return (time: number, p: Pos) => {
    const d = Math.hypot(p.x - aDeck.x, p.z - aDeck.z)
    g.visible = p.y > -0.8 && p.y < 19 && d < 178
    if (!g.visible) return
    detail.visible = d < 65
    show(time, p)
  }
}
