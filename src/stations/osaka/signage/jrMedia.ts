import { visibleNear } from '../../../core/runtime/textureStream.ts'
import * as T from 'three'
import { Batch, canvas, contact, glow, label, random, steel, steelGray } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { localMinutes } from '../rail/rail.ts'
import { centralPosters, displayZones, jrDisplays, type DisplayZone } from './jrMediaLayout.ts'

const chalk = 0xe7e4da,
  ink = 0x20232a,
  trim = 0x676660,
  pi = Math.PI

// Four original travel prints share one upload. Change the atlas region on
// the 15-second slot boundary, not the texture pixels on every frame.
function posters() {
  const rng = random(1974)
  const map = canvas(1152, 2048, (c) => {
    const names = ['大阪', '京都', '神戸', '琵琶湖']
    const sub = ['OSAKA', 'KYOTO', 'KOBE', 'LAKE BIWA']
    const colors = [
      ['#10314c', '#3283b2', '#ffb078', '#175880'],
      ['#831f20', '#d7662a', '#f9da99', '#384643'],
      ['#164579', '#4da2be', '#fee2b5', '#155970'],
      ['#204f73', '#89c2d6', '#e5f3f5', '#517a92'],
    ]
    for (let i = 0; i < 4; i++) {
      const [dark, mid, low, bay] = colors[i]
      c.save()
      c.translate((i % 2) * 576, Math.floor(i / 2) * 1024)
      c.beginPath()
      c.rect(0, 0, 576, 1024)
      c.clip()
      const sky = c.createLinearGradient(0, 0, 0, 763)
      sky.addColorStop(0, dark)
      sky.addColorStop(0.54, mid)
      sky.addColorStop(1, low)
      c.fillStyle = sky
      c.fillRect(0, 0, 576, 1024)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = [low, '#6a8694', '#365d71', '#24445b'][j]
        c.beginPath()
        c.moveTo(0, 765)
        for (let x = 0; x <= 588; x += 12) {
          const ridge = i === 1 || i === 3 ? 144 : 83
          const noise = Math.cos(x * 0.013 + 2 * j) + Math.sin(x * 0.006 + 4.24 * j) + rng() * 0.15
          c.lineTo(x, 658 - ridge * (1 - j * 0.38 + noise * 0.37))
        }
        c.lineTo(576, 830)
        c.fill()
      }
      c.fillStyle = bay
      c.fillRect(0, 746, 576, 278)
      for (let j = 0; j < 260; j++) {
        c.fillStyle = rng() < 0.28 ? '#ffe6a6bd' : '#d3f2ff27'
        c.fillRect(rng() * 576, 750 + rng() * 183, 36 * rng(), 1 + rng() * 3)
      }
      function stroke(x: number, y: number, X: number, Y: number, width: number, color: string) {
        c.strokeStyle = color
        c.lineWidth = width
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(X, Y)
        c.stroke()
      }
      if (i === 0) {
        for (let n = 0; n < 24; n++) {
          const h = 40 + rng() * 127,
            w = 21 + rng() * 44
          const x = n * 25
          c.fillStyle = n % 2 ? '#15314b' : '#183c58'
          c.fillRect(x, 752 - h, w, h)
          c.fillStyle = '#ffefac'
          for (let v = 12; v < h; v += 11)
            for (let u = 4; u < w - 9; u += 9) if (rng() < 0.47) c.fillRect(x + u, 752 - v, 5, 3)
        }
        for (const x of [142, 299]) {
          c.fillStyle = '#153551'
          c.fillRect(x, 421, 106, 331)
          for (let j = 0; j < 31; j++) {
            c.fillStyle = j % 4 ? '#387594' : '#ffd6a1'
            c.fillRect(x + 4, 423 + 10 * j, 98, 4)
          }
        }
        c.fillStyle = '#19354c'
        c.fillRect(116, 376, 309, 48)
        c.fillStyle = '#ffcca1'
        c.fillRect(117, 386, 305, 6)
        stroke(185, 550, 317, 402, 12, '#173854')
        stroke(358, 550, 230, 402, 9, '#16304b')
      } else if (i === 1) {
        // Overlapping roof silhouettes, traditional deep eaves and finial.
        c.fillStyle = '#421d1d'
        c.fillRect(245, 356, 12, 351)
        for (let j = 0; j < 5; j++) {
          const spread = 88 + j * 12,
            y = 421 + j * 58
          c.fillStyle = '#3f261f'
          c.beginPath()
          c.moveTo(250, y - 37)
          for (const s of [1, -1]) {
            c.quadraticCurveTo(250 + s * spread * 0.51, y + 15 * s, 250 + s * spread, y - 1)
            c.lineTo(250 + s * spread * 0.61, y + 23)
            if (s === 1) c.lineTo(250 - spread * 0.61, y + 23)
          }
          c.closePath()
          c.fill()
          c.fillRect(201, y + 22, 96, 27)
          c.fillStyle = '#ffd590'
          for (let k = 0; k < 5; k++) c.fillRect(212 + 17 * k, y + 25, 10, 22)
        }
        for (let k = 0; k < 178; k++) {
          const x = rng() * 612
          const h = 122 + 218 * rng() * Math.pow(Math.abs(x - 288) / 281, 2)
          c.fillStyle = ['#531f1b', '#99551c', '#ba3621', '#ef8528'][k % 4]
          c.beginPath()
          c.arc(x, 812 - h, 10 + rng() * 58, 0, 2 * pi)
          c.fill()
        }
        for (let x = 0; x < 600; x += 36) stroke(x, 705, x, 772, 8, '#643129')
        stroke(0, 733, 576, 733, 15, '#3a2a21')
        stroke(0, 699, 576, 699, 7, '#e8943e')
      } else if (i === 2) {
        const rings = [52, 38, 28, 25, 27, 35, 49, 70, 89]
        for (let j = 0; j < rings.length - 1; j++)
          for (let n = -3; n < 3; n++) {
            const r = rings[j],
              R = rings[j + 1],
              h = 467 + j * 34
            stroke(227 + (r * n) / 3, h, 227 + (R * (n + 1)) / 3, h + 34, 4, '#ac3524')
            stroke(227 + (r * (n + 1)) / 3, h, 227 + (R * n) / 3, h + 34, 4, '#f3723e')
          }
        c.fillStyle = '#9e2a22'
        c.fillRect(169, 392, 116, 79)
        for (let j = 0; j < 3; j++) {
          c.fillStyle = '#ffdf9a'
          c.fillRect(174, 402 + 21 * j, 106, 12)
        }
        c.fillStyle = '#ecede7'
        c.beginPath()
        c.moveTo(351, 736)
        c.quadraticCurveTo(364, 500, 433, 533)
        c.quadraticCurveTo(522, 574, 538, 736)
        c.fill()
        for (let y = 565; y < 737; y += 15)
          stroke(442 - (y - 540) * 0.455, y, 442 + (y - 540) * 0.43, y, 6, bay)
      } else {
        for (let j = 0; j < 4; j++) {
          const x = 80 + 139 * j,
            y = 797 + (j % 2) * 48,
            h = 35 + j * 11
          c.fillStyle = j % 2 ? '#f8d9b1' : '#f0f6ff'
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x, y - h)
          c.lineTo(x + h * 0.52, y)
          c.fill()
          stroke(x - 8, y + 4, x + 26, y + 4, 4, '#182e46')
        }
      }
      label(c, names[i], 288, 155, 104, '#fffdf2', 610, 'center')
      label(c, sub[i], 288, 262, 35, '#fffdf2', 580, 'center')
      c.fillStyle = '#112733'
      c.fillRect(0, 920, 576, 104)
      label(c, '西日本の旅', 37, 971, 37, '#f9efdb')
      label(c, 'JR', 532, 971, 41, 'white', 730, 'right')
      c.restore()
    }
  })
  map.repeat.set(0.497, 0.498)
  const m = new T.MeshBasicMaterial({ map, toneMapped: false })
  m.name = 'Station portrait display'
  m.userData.reactive = 0.8
  return m
}

const sheet = new T.PlaneGeometry()
function panel(b: Batch, art: T.Material, x: number, y: number, z: number, angle: number) {
  const dx = Math.sin(angle),
    dz = Math.cos(angle)
  b.block(x, y, z, 0.979, 1.669, 0.106, ink, undefined, angle)
  b.block(x + dx * 0.056, y, z + dz * 0.056, 0.8718, 1.55, 1, 0xffffff, art, angle, 0, 0, sheet)
  b.block(x + dx * 0.057, y - 0.807, z + dz * 0.057, 0.072, 0.01, 0.004, 0x9da39f, steel, angle)
}
function rack(b: Batch, art: T.Material, x: number, z: number, front: boolean) {
  b.block(x, 1.154, z, 1.61, 2.3, 6.128, 0x302c27)
  b.block(x, 3.057, z, 1.492, 1.592, 5.827, 0xc5c1b7)
  b.block(x, 0.091, z, 1.771, 0.172, 6.257, 0x282523, steel)
  for (const d of [-1, 1]) {
    if (front) panel(b, art, x + 0.826, 1.36, z + 0.526 * d, pi / 2)
    else {
      b.block(x + 0.838, 1.161, z + d * 0.507, 0.067, 2.017, 0.991, 0x664332)
      b.block(x + 0.88, 1.17, z + d * 0.123, 0.018, 0.186, 0.036, trim, steel)
    }
    panel(b, art, x, 1.36, z + d * 3.067, d > 0 ? 0 : pi)
    b.block(x + 0.826, 1.25, z + 2.01 * d, 0.076, 1.961, 1.718, 0x673b2c)
    for (let i = 0; i < 4; i++) {
      const h = 0.541 + i * 0.375
      b.block(x + 0.876, h, z + 2.012 * d, 0.025, 0.311, 1.518, 0x3f3029)
      for (let j = -2; j <= 2; j++) {
        const v = z + 2.012 * d + j * 0.281
        b.block(
          x + 0.884,
          h,
          v,
          0.015,
          0.265,
          0.214,
          [0xf1ede2, 0xecb867, 0x698190, 0xaab7a8, 0xe1d4c3][(i + j + 2) % 5],
        )
        b.block(x + 0.895, h - 0.044, v, 0.009, 0.086, 0.205, [0x990537, 0x253f43, 0x755530][(j + i + 2) % 3])
      }
      b.block(x + 0.887, h - 0.128, z + 2.01 * d, 0.018, 0.059, 1.529, 0xa9aaa7, steel)
    }
    b.block(x, 2.377, z + 2.711 * d, 1.736, 0.129, 0.756, 0x717576, steel)
    b.block(x, 2.298, z + 2.711 * d, 1.683, 0.026, 0.643, 0xfdf2d5, glow)
  }
  contact(b, x, 0, z, 3.31, 7.75)
}

function pillar(b: Batch, m: T.Material, zone: DisplayZone, x: number, z: number, i: number) {
  const mido = zone === 'Midosuji',
    south = zone === 'South'
  const size = mido ? 1.21 : south ? 1.934 : 1.591
  const face = mido ? 0.613 : size * 0.5 + 0.028
  b.block(x, 1.982, z, size, 3.95, size, mido ? 0xd8d8d3 : chalk)
  b.block(x, 0.086, z, size + 0.118, 0.168, size + 0.118, 0x343335, steel)
  for (const h of [0.635, 1.127, 2.949, 3.835]) {
    b.block(x, h, z, size + 0.032, 0.028, size + 0.032, trim, steel)
  }
  // Clockwise from south. Three pillars on the bus side, five along
  // Sakurabashi. The westernmost case there has one east-facing screen.
  const all = [0, 1, 2, 3],
    alongStreet = [1, 3]
  const directions = mido
    ? [0, 2]
    : south
      ? [all, all, alongStreet][i]
      : [[1], alongStreet, alongStreet, all, all][i]
  for (const dir of directions) {
    const angle = (dir * pi) / 2,
      sin = Math.sin(angle),
      cos = Math.cos(angle)
    if (!mido)
      b.block(x + size * 0.5 * sin, 1.963, z + size * 0.5 * cos, 1.096, 3.642, 0.103, ink, undefined, angle)
    panel(b, m, x + face * sin, 2.037, z + face * cos, angle)
    for (const d of [-1, 1])
      b.block(
        x + sin * (face + 0.019) + d * 0.502 * cos,
        2.03,
        z + cos * (face + 0.019) - d * 0.502 * sin,
        0.02,
        1.793,
        0.035,
        0x777570,
        steel,
        angle,
      )
  }
  contact(b, x, 0, z, 3.41, 3.41)
}

const campaign = new WeakMap<T.Scene, T.MeshBasicMaterial>()
export function stationPosters(scene: T.Scene) {
  const cards = campaign.get(scene) ?? posters()
  campaign.set(scene, cards)
  return cards
}

// Local 18:18 is the start of both the six-minute roll and the shorter
// Midosuji program. The imagery and its order are original to this scene.
const program = [0, 1, 2, 3, 1, 3, 0, 2, 3, 2, 0, 1, 2, 0, 3, 1, 0, 3, 1, 2, 1, 2, 0, 3]
export function currentPrint(time: number, zone: 'station' | 'west' | 'mido') {
  if (localMinutes(time) < 360) return -2
  const slot = Math.floor(time / 15) % (zone === 'mido' ? 12 : 24)
  if (zone === 'west' && slot < 4) return -1
  return program[slot]
}
export function jrMedia(scene: T.Scene) {
  const m = stationPosters(scene)
  const mido = m.clone()
  mido.map = m.map!.clone()
  mido.userData.reactive = 0.8
  const runs = displayZones.map((zone) => {
    const g = new T.Group(),
      b = new Batch(g)
    g.name = 'JR displays ' + zone
    const y = zone === 'Bridge' ? 12 : 0
    scene.add(g)
    const centers = jrDisplays[zone]
    for (const [i, [x, z]] of centers.entries()) {
      if (zone === 'Central') rack(b, m, x, z, i === 0 || i === centers.length - 1)
      else if (zone === 'LUCUA') {
        const s = i < 10 ? -1 : 1
        b.block(x, 3.932, z, 0.166, 0.129, 0.829, ink, steel)
        b.block(x, 3.098, z + s * 0.513, 0.245, 1.703, 0.082, trim, steel)
        for (const d of [-1, 1]) panel(b, m, x + d * 0.061, 3.101, z, (d * pi) / 2)
      } else if (zone === 'Bridge') {
        b.block(x, y + 2.674, z, 1.636, 5.348, 1.641, 0xc3c4bc)
        b.block(x, y + 0.201, z, 1.706, 0.38, 1.7, 0x878887, steel)
        for (const h of [0.438, 1.24, 2.012, 2.79, 3.57, 4.35])
          b.block(x, y + h, z, 1.66, 0.013, 1.659, steelGray, steel)
        for (const d of [-1, 1]) {
          const X = x + d * 1.325
          b.block(X, y + 3.326, z, 1.017, 1.704, 0.355, ink)
          for (const dir of [-1, 1]) panel(b, m, X, y + 3.327, z + dir * 0.19, dir > 0 ? 0 : pi)
        }
        contact(b, x, y, z, 3.459, 3.459)
      } else pillar(b, zone === 'Midosuji' ? mido : m, zone, x, z, i)
    }
    b.finish()
    return visibleNear(
      g,
      (p) => Math.abs(p.y - y) < 5.99 && centers.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 94),
    )
  })
  // Fixed campaign sheets on the central M2 wall. North is the wide
  // five-by-two bank, the southern array is three by two B0s.
  const mezzanine = new T.Group(),
    frames = new Batch(mezzanine)
  scene.add(mezzanine)
  for (const { z, count, width: w } of centralPosters) {
    const map = canvas(count * 368, 520, (c) => {
      for (let i = 0; i < count; i++) {
        const id = z < 0 ? (i === 0 ? 0 : i < 3 ? 2 : 3) : i
        c.drawImage(
          m.map!.image as HTMLCanvasElement,
          (id % 2) * 576 + 4,
          Math.floor(id / 2) * 1024 + 102,
          568,
          810,
          i * 368,
          0,
          368,
          520,
        )
        c.fillStyle = '#242528'
        if (i) c.fillRect(i * 368, 0, 3, 520)
      }
      c.fillStyle = '#3d3a3655'
      c.fillRect(0, 260, count * 368, 2)
    })
    const print = new T.MeshBasicMaterial({ map })
    print.name = 'Central M2 posters'
    frames.block(-42.922, 4.369, z, 0.018, 2.14, w + 0.096, ink, steel)
    frames.wall(-42.909, 4.369, z, w, 2.06, pi / 2, print)
  }
  frames.finish(67)
  function set(m: T.MeshBasicMaterial, id: number) {
    m.color.setScalar(id < 0 ? 0 : 1)
    m.map!.offset.set(0.0015 + 0.5 * (id % 2), 0.501 - 0.5 * Math.floor(id / 2))
  }
  let slot = -1
  return (time: number, p: Pos) => {
    mezzanine.visible = Math.abs(p.y - 3) < 3.236 && Math.abs(p.x + 42) < 71 && Math.abs(p.z) < 111
    const next = Math.floor(time / 15)
    if (slot !== next) {
      slot = next
      set(m, currentPrint(time, 'station'))
      set(mido, currentPrint(time, 'mido'))
    }
    for (const show of runs) show(p)
  }
}
