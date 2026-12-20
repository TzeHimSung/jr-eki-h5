import * as T from 'three'
import { Batch, canvas, contact, glow, label, random, steel, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { westPiers, westPosts } from '../layout.ts'
import { stationSign, tracks } from '../rail/rail.ts'
import { JR, JR_LINES, drawArrow, drawLineBadge } from '../signage/index.ts'

// The four ironwork families in the West Gate waiting area are inspired
// by the bridges at Yodoyabashi, Tenjinbashi, Suishobashi and Ebisubashi.
function lattice(bridge: string, index: number) {
  const map = canvas(320, 1536, (c) => {
    const back = c.createLinearGradient(0, 0, 320, 0)
    back.addColorStop(0, '#9d9387')
    back.addColorStop(0.11, '#fff5db')
    back.addColorStop(0.52, '#fffcf0')
    back.addColorStop(0.89, '#fcf6e9')
    back.addColorStop(1, '#b5a996')
    c.fillStyle = back
    c.fillRect(0, 0, 320, 1536)
    c.strokeStyle = '#39373a'
    c.fillStyle = '#353236'
    c.lineWidth = 9
    const line = (x: number, y: number, X: number, Y: number) => {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
    }
    const oval = (x: number, y: number, w: number, h: number) => {
      c.beginPath()
      c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
      c.stroke()
    }
    if (index === 0) {
      for (let i = 0; i <= 4; i++) line(80 * i, 0, 80 * i, 1536)
      for (let j = 0; j <= 12; j++) {
        line(0, 128 * j, 320, 128 * j)
        for (let i = 0; i < 4; i++) {
          oval(40 + 80 * i, 128 * j + 64, 22, 39)
          c.fillRect(76 + 80 * i, 128 * j + 55, 9, 18)
        }
      }
    } else if (index === 1) {
      for (let y = -80; y < 1760; y += 216) {
        line(0, y, 320, y + 178)
        line(320, y, 0, y + 178)
        for (let i = 0; i < 2; i++) {
          line(i * 160, y, 160 * i + 160, y + 216)
          line(i * 160 + 160, y, 160 * i, y + 216)
        }
      }
    } else if (index === 2) {
      for (let i = 0; i <= 16; i++) line(0, 96 * i, 320, 96 * i)
      c.lineWidth = 13
      oval(160, 768, 125, 516)
      for (const side of [-1, 1]) {
        line(153 + side * 16, 0, 153 + side * 16, 250)
        line(153 + side * 16, 1284, 153 + side * 16, 1536)
      }
    } else {
      c.lineWidth = 7
      for (let x = 0; x <= 320; x += 80) line(x, 0, x, 1536)
      for (let y = 0; y <= 1536; y += 128) {
        line(0, y, 320, y)
        for (let i = 0; i <= 4; i++) {
          c.beginPath()
          c.arc(i * 80, y, 12, 0, Math.PI * 2)
          c.fill()
          line(i * 80, y + 11, i * 80 + 20, y)
          line(i * 80, y - 11, i * 80 - 20, y)
        }
      }
    }
  })
  const m = new T.MeshBasicMaterial({ map, toneMapped: false })
  m.name = 'Bridge lattice ' + bridge
  return m
}

function granite() {
  const rng = random(1488)
  const map = canvas(512, 1024, (c) => {
    c.fillStyle = '#555454'
    c.fillRect(0, 0, 512, 1024)
    for (let i = 0; i < 18064; i++) {
      const size = rng() * 7 + 0.39
      c.fillStyle = ['#16161d42', '#302c293e', '#b1a89b59', '#14161759', '#fffcd830'][i % 5]
      c.fillRect(rng() * 512, rng() * 1024, size, size * (0.52 + rng() * 0.9))
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.247, metalness: 0.17 })
}

function platformSigns(n: number) {
  const t = tracks.find((t) => t.number === n)!
  const lineCode = stationSign(t).line
  const paired = n !== 11
  const band = JR_LINES[lineCode].bg
  const pair = paired ? n + 1 + ' / ' + n : '11'
  const map = canvas(784, 1456, (c) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, 784, 1456)
    if (paired) {
      label(c, String(n + 1), 212, 489, 592, '#ececeb', 560, 'center', 336)
      label(c, String(n), 558, 783, 592, '#ececeb', 560, 'center', 338)
    } else label(c, '11', 392, 650, 543, '#ececeb', 560, 'center')
    c.fillStyle = band
    c.fillRect(0, 664, 784, 20)
    c.fillStyle = JR.darkBg
    c.fillRect(68, 638, 368, 72)
    drawLineBadge(c, 110, 674, 58, lineCode)
    label(c, t.line, 152, 674, 39, '#ffffff', 700, 'left', 274)
  })
  const end = canvas(368, 1456, (c) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, 368, 1456)
    drawLineBadge(c, 184, 108, 78, lineCode)
    if (n === 3) drawLineBadge(c, 276, 108, 68, 'A')
    label(c, paired ? n + '・' + (n + 1) : '11', 184, 232, 134, '#ffffff', 660, 'center', 302)
    label(c, 'のりば', 184, 344, 54, '#ffffff', 600, 'center')
    label(c, t.line, 184, 448, 42, '#faf8ec', 680, 'center', 331)
    label(c, t.destination + '方面', 184, 524, 40, '#ffffff', 600, 'center', 310)
    label(c, t.english, 184, 578, 28, JR.darkMuted, 520, 'center', 331)
    c.fillStyle = band
    c.fillRect(0, 664, 368, 20)
    drawArrow(c, 184, 816, 128, 'up', '#ffffff')
  })
  return { pair, front: new T.MeshBasicMaterial({ map: end, toneMapped: false }), side: new T.MeshBasicMaterial({ map, toneMapped: false }) }
}

export function westWaiting(scene: T.Scene) {
  const g = new T.Group(),
    b = new Batch(g)
  g.name = 'West Gate waiting hall'
  scene.add(g)
  const grills = ['淀屋橋', '天神橋', '水晶橋', '戎橋'].map(lattice)
  const stone = granite()
  for (const { x, z, pattern } of westPiers) {
    const pier = new T.Group(),
      p = new Batch(pier)
    g.add(pier)
    pier.name = 'West pier ' + x + ' ' + z
    pier.position.set(x, 0, z)
    p.block(0, 1.986, 0, 1.677, 3.938, 1.677, 0xe8e8ea, stone)
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2
      const sin = Math.sin(angle),
        cos = Math.cos(angle)
      p.block(0.84 * sin, 2.019, 0.84 * cos, 0.727, 3.689, 0.048, 0x201f21, steel, angle)
      p.wall(
        0.869 * sin,
        2.019,
        0.869 * cos,
        0.619,
        3.618,
        angle,
        grills[i % 2 ? pattern : (pattern + 1) % 4],
      )
      for (const d of [-0.338, 0.338]) {
        const a = 0.855 * sin + d * cos,
          c = 0.855 * cos - d * sin
        p.block(a, 2.021, c, 0.019, 3.68, 0.042, 0xbab19f, steel, angle)
      }
    }
    for (let h = 0.945; h < 3.84; h += 0.88) p.block(0, h, 0, 1.69, 0.013, 1.69, 0x22252a)
    p.block(0, 0.084, 0, 1.774, 0.164, 1.774, 0x141516, steel)
    p.block(0, 3.89, 0, 1.772, 0.131, 1.772, 0x25272a, steel)
    p.finish()
    contact(b, x, 0, z, 3.39, 3.39)
  }
  // Frame of reflected light over the stone field.
  for (const side of [-1, 1]) {
    b.block(-179.42, 3.774, -5.48 + side * 7.038, 13.282, 0.196, 0.42, 0xd7d6d1, steel)
    b.block(-179.42, 3.667, -5.48 + side * 7.038, 13.279, 0.023, 0.254, 0xfff7ec, glow)
    b.block(-179.42 + side * 6.427, 3.774, -5.48, 0.428, 0.196, 13.659, 0xd7d6d1, steel)
    b.block(-179.42 + side * 6.427, 3.667, -5.48, 0.251, 0.023, 13.653, 0xfff6e4, glow)
  }
  for (const { x, z, yaw, platform } of westPosts) {
    const { pair, front, side } = platformSigns(platform)
    const post = new T.Group(),
      p = new Batch(post)
    post.name = 'West platform ' + pair
    post.position.set(x, 0, z)
    post.rotation.y = yaw
    g.add(post)
    p.block(0, 1.95, 0, 1.932, 3.86, 0.784, 0x24272a)
    p.wall(-0.971, 1.982, 0, 0.77, 3.768, -Math.PI / 2, front)
    for (const d of [-1, 1]) {
      p.wall(0, 1.982, 0.401 * d, 1.888, 3.768, d > 0 ? 0 : Math.PI, side)
      p.block(d * 0.93, 1.932, 0, 0.016, 3.824, 0.811, 0x484c50, steel)
    }
    p.block(0, 0.082, 0, 1.95, 0.157, 0.819, 0x424549, steel)
    p.finish()
  }
  for (const x of [-196.44, -187.542]) {
    b.block(x, 3.877, -6.04, 0.163, 0.087, 89.12, 0xd3d2ce)
    b.block(x, 3.826, -6.04, 0.102, 0.022, 89.12, warm, glow)
  }
  b.finish()
  return (p: Pos) => {
    g.visible = p.y >= -5.9 && p.y < 5.98 && Math.abs(p.x + 187) < 69 && Math.abs(p.z + 7) < 116
  }
}
