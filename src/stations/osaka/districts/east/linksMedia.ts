import * as T from 'three'
import { canvas, glow, label, steel } from '../../../../core/art.ts'
import { type Pos } from '../../../../core/world.ts'
import { localMinutes } from '../../rail/rail.ts'
import { plaque, print, Shop } from '../interiors/interiorArt.ts'
import { aDeck } from './linksLayout.ts'
import { drawArrow } from '../../signage/index.ts'

// Original stills, using the advertised 15-second slot rather than
// decoding 40 videos. The two 49-inch panels can carry one tall print.
export function linksChannel(portrait: boolean) {
  const [w, h] = portrait ? [432, 1536] : [1920, 1080]
  const map = canvas(w, h, () => {})
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.name = portrait ? 'C passage signage' : 'A-deck programme'
  let last = -1
  function show(time: number) {
    if (localMinutes(time) < 7 * 60) {
      material.color.set(0)
      return
    }
    material.color.set(0xffffff)
    const n = Math.floor(time / 15) % 4
    if (n === last) return
    last = n
    const c = map.image.getContext('2d')!
    c.save()
    c.fillStyle = n === 2 ? '#0b3836' : n === 3 ? '#202634' : '#fffdf7'
    c.fillRect(0, 0, w, h)
    c.translate(0.5 * w, 0.5 * h)
    const small = portrait ? 182 : 898
    if (n === 0) {
      label(c, 'ヨドバシ', -small * 0.37, 0, small * 0.302, '#c4171c', 960, 'center', small * 0.94)
      label(c, 'カメラ', small * 0.47, 0, small * 0.302, '#201d23', 960, 'center', small * 0.734)
      label(c, 'マルチメディア梅田', 0, small * 0.215, small * 0.078, '#27212a', 730, 'center', small * 1.44)
    } else if (n === 1) {
      label(c, 'LINKS', 0, -0.01 * h, small * 0.545, '#201e21', 950, 'center', small * 1.77)
      label(c, 'U M E D A', 0, small * 0.34, small * 0.136, '#c52222', 850, 'center', small * 1.192)
    } else if (n === 2) {
      c.fillStyle = '#114743'
      for (let j = -7; j <= 7; j++) c.fillRect((j * w) / 7 - 15, -h * 0.5, 28, h)
      for (let i = 0; i < 73; i++) {
        c.fillStyle = i % 2 ? '#ffdeb2' : '#fffbdb'
        const a = Math.sin(i * 36.21) * w * 0.51,
          b = Math.cos(i * 119.76) * h * 0.5,
          r = 2 + (i % 5)
        c.fillRect(a - r, b - 1, 2 * r, 2)
        c.fillRect(a - 1, b - r, 2, 2 * r)
      }
      label(c, 'WINTER', 0, portrait ? -329 : -310, small * 0.253, '#fff5dc', 800, 'center', small * 1.515)
      label(c, 'GIFT', 0, portrait ? -235 : -85, small * 0.262, '#fff5dc', 800, 'center', small * 1.395)
      c.translate(0, portrait ? 174 : 262)
      c.scale(portrait ? 0.62 : 1, portrait ? 0.62 : 1)
      for (const d of [-1, 1]) {
        c.lineWidth = 19
        c.strokeStyle = '#f4cf85'
        c.beginPath()
        c.ellipse(d * 68, -100, 75, 34, d * -0.39, 0, Math.PI * 2)
        c.stroke()
      }
      c.fillStyle = '#b01e31'
      c.fillRect(-215, -82, 430, 273)
      c.fillStyle = '#d73142'
      c.fillRect(-232, -82, 464, 73)
      c.fillStyle = '#ffe2a2'
      c.fillRect(-42, -82, 84, 273)
    } else {
      c.save()
      c.translate(0, portrait ? -195 : -115)
      c.scale(portrait ? 0.397 : 1.12, portrait ? 0.397 : 1.12)
      c.fillStyle = '#efe7cd'
      c.fillRect(-160, -251, 282, 113)
      c.fillRect(-319, -232, 71, 54)
      c.beginPath()
      c.roundRect(-367, -182, 734, 411, 28)
      c.fill()
      c.fillStyle = '#161a24'
      c.fillRect(-359, -108, 718, 305)
      for (const [r, color] of [
        [213, '#393f50'],
        [194, '#f1e9db'],
        [186, '#1c232b'],
        [163, '#3d4752'],
        [146, '#13172c'],
        [112, '#206984'],
        [76, '#132238'],
      ] as const) {
        c.fillStyle = color
        c.beginPath()
        c.arc(0, 33, r, 0, 2 * Math.PI)
        c.fill()
      }
      c.fillStyle = '#95f2f5'
      c.beginPath()
      c.ellipse(57, -30, 17, 42, 0.74, 0, 2 * Math.PI)
      c.fill()
      c.restore()
      label(c, 'CAMERA', 0, portrait ? 242 : 334, portrait ? 73 : 167, '#fff5d8', 770, 'center', w * 0.81)
      label(
        c,
        'ヨドバシカメラ  2F',
        0,
        portrait ? 342 : 469,
        portrait ? 31 : 52,
        '#ebc791',
        620,
        'center',
        w * 0.81,
      )
    }
    c.restore()
    map.needsUpdate = true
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

export function aLanding(scene: T.Scene) {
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
  const { material, show } = linksChannel(false)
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
    show(time)
  }
}
