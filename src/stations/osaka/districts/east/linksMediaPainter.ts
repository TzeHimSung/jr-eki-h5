import { label } from '../../../../core/canvas.ts'

export type LinksMediaFrame = { kind: 'linksMedia'; portrait: boolean; index: number }

export function linksMediaSize(portrait: boolean) {
  return portrait ? { w: 432, h: 1536 } : { w: 1920, h: 1080 }
}

export function paintLinksMedia(
  c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  { portrait, index: n }: LinksMediaFrame,
) {
  const { w, h } = linksMediaSize(portrait)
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
}
