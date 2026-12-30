import * as T from 'three'
import { canvas, label, random } from '../../../core/art.ts'
import { context2D, drawingSurface, releaseDrawingSurface } from '../../../core/canvas.ts'
import type { ExhibitCue } from '../../../core/exhibit.ts'
import type { Pos } from '../../../core/world.ts'
import { clockText, localMinutes } from '../rail/rail.ts'
import { laboExhibit } from './laboExhibit.ts'
import { laboTerminals, laboWallSpec as wall, umekitaLaboFrame as frame, UMEKITA_B1_Y } from './umekitaLaboLayout.ts'

type Ink = CanvasRenderingContext2D
const width = 1792,
  height = 422,
  turn = 2 * Math.PI
const water = '#65e3e1'

function surface(name: string, kind: string, w: number, h: number, texts: string[]) {
  const map = canvas(w, h, () => {})
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  map.anisotropy = 1
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false, name })
  mat.userData.labo = kind
  mat.userData.reactive = 0.85
  mat.userData.signMeta = { role: 'umekita-labo-' + kind, texts }
  return { map, mat, c: context2D(map.image) }
}

// Draw the rockwork and plant beds once. Only the light, shoals and current
// need repainting as the station clock advances.
function riverbed() {
  const plate = drawingSurface(width, height)
  const c = context2D(plate)
  const r = random(318)
  const sea = c.createLinearGradient(0, 0, 0, height)
  sea.addColorStop(0, '#a7f7e9')
  sea.addColorStop(0.23, '#55d9dc')
  sea.addColorStop(0.7, '#087b9d')
  sea.addColorStop(1, '#003c5b')
  c.fillStyle = sea
  c.fillRect(0, 0, width, height)
  function reef(x: number, y: number, w: number, h: number, far: boolean) {
    c.save()
    c.beginPath()
    c.moveTo(x - w, y)
    for (let j = 0; j <= 48; j++) {
      const t = j / 48,
        side = t * 2 - 1
      c.lineTo(
        x + w * side + w * 0.13 * Math.sin(t * 5),
        y - h * (Math.sin(t * Math.PI) ** 1.8 * (0.93 + 0.063 * Math.sin(t * 25)) + 0.086 * r()),
      )
    }
    c.lineTo(x + w, y)
    c.closePath()
    c.clip()
    const rock = c.createLinearGradient(x - w * 0.65, y - h, x + w * 0.345, y)
    rock.addColorStop(0, far ? '#69cbc7' : '#84b676')
    rock.addColorStop(0.423, far ? '#419fa4' : '#24656c')
    rock.addColorStop(1, far ? '#186d85' : '#082e43')
    c.fillStyle = rock
    c.fillRect(x - w * 1.3, y - h * 1.1, w * 2.6, h * 1.12)
    for (let i = 0; i < 98; i++) {
      const u = x + (r() - 0.5) * 2 * w,
        v = y - r() * h
      c.beginPath()
      c.moveTo(u, v)
      c.lineTo(u + r() * w * 0.34, v - h * r() * 0.5)
      c.lineTo(u + w * 0.171, v + h * r() * 0.56)
      c.closePath()
      c.fillStyle = i % 2 ? '#74c3ae20' : '#001c362d'
      c.fill()
    }
    for (let i = 0; i < 550; i++) {
      c.fillStyle = i % 2 ? '#e0f3a33a' : '#08262635'
      c.fillRect(x + (r() - 0.5) * 2 * w, y - h * r(), 1 + r() * 4, 2 + r() * 3)
    }
    c.restore()
  }
  for (let i = 0; i < 11; i++) reef(i * 176, 407, 112 + r() * 203, 110 + r() * 110, true)
  for (const [x, y, w, h] of [
    [1, 430, 231, 192],
    [327, 427, 249, 293],
    [641, 439, 162, 144],
    [1110, 440, 300, 185],
    [1471, 432, 239, 304],
    [1644, 436, 187, 202],
    [1847, 434, 178, 266],
  ])
    reef(x, y, w, h, false)
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j < 1150; j++) {
      const x = r() * width,
        y = height + 7 + row * 9 - r() * 37 + 13 * Math.sin(x / 70 + row)
      const blade = (0.17 + r() ** 2) * (0.24 + 0.76 * Math.cos(x / 159) ** 2) * (118 - row * 18)
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 5, y - blade * 0.71, x - 8 + r() * 18, y - blade)
      c.quadraticCurveTo(x + 11, y - blade * 0.6, x + 6, y)
      c.fillStyle = ['#87c756', '#69b858', '#269669', '#136b58', '#0a4c49'][Math.floor(r() * 2) + row]
      c.fill()
    }
  }
  for (let i = 0; i < 1870; i++) {
    const x = r() * width
    c.fillStyle = i % 3 ? '#f1ffdb55' : '#63fff55c'
    c.fillRect(x, r() ** 2 * height, r() * 7 + 1, 0.75 + r())
  }
  return plate
}

function swim(c: Ink, time: number) {
  for (let i = 0; i < 56; i++) {
    const school = Math.floor(i / 14)
    const dir = school % 2 ? -1 : 1
    const u = ((time * (0.041 + 0.007 * school) + school * 0.37 + i * 0.0091) % 1) * (width + 120) - 60
    const x = dir === 1 ? u : width - u
    const y = height * (0.183 + school * 0.157 + 0.094 * Math.cos(time * 0.84 + school) + 0.09 * Math.sin(i * 1.6))
    const l = 7 + ((i * 13) % 11)
    c.save()
    c.translate(x, y)
    c.scale(dir, 1)
    c.rotate(0.16 * Math.sin(i + time * 2))
    c.fillStyle = school === 1 ? '#143754c4' : school === 3 ? '#d5e782dc' : '#e1fcf1eb'
    c.beginPath()
    c.ellipse(0, 0, l, l * 0.313, 0, 0, turn)
    c.fill()
    c.beginPath()
    c.moveTo(-0.72 * l, 0)
    const tail = Math.sin(7 * time + i) * 0.22 * l
    c.lineTo(-1.42 * l, tail - 0.381 * l)
    c.lineTo(-1.36 * l, tail + 0.34 * l)
    c.fill()
    c.fillStyle = '#063248'
    c.beginPath()
    c.arc(0.587 * l, -0.044 * l, 0.09 * l, 0, turn)
    c.fill()
    c.restore()
  }
}

function current(c: Ink, t: number) {
  c.save()
  c.globalCompositeOperation = 'screen'
  for (let i = 0; i < 11; i++) {
    const x = (width * (i + 0.35)) / 11 + 65 * Math.sin(i * 1.23 + t * 0.316)
    const beam = c.createLinearGradient(x, 0, x + 119, height)
    beam.addColorStop(0, '#a6fff649')
    beam.addColorStop(1, '#61cdcb00')
    c.fillStyle = beam
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x + 45 + 25 * Math.sin(t + i), 0)
    c.lineTo(x + 230, height)
    c.lineTo(x + 97, height)
    c.fill()
  }
  c.lineWidth = 1.5
  for (let j = 0; j < 120; j++) {
    const x = ((j * 137 + t * 12) % (width + 151)) - 132
    const y = 7 + Math.sin(t * 0.62 + j * 0.7) * 5 + (j % 6) * 5.92
    c.strokeStyle = j % 2 ? '#edf7f8a1' : '#cbffff61'
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + 39, y + 9 * Math.sin(j + t), x + 117, y - 2)
    c.stroke()
  }
  c.restore()
}

function bubbles(c: Ink, x: number, time: number) {
  for (let i = 0; i < 46; i++) {
    const a = (time * 0.348 + i * 0.137) % 1
    const r = 2.5 + ((i * 7) % 19) * 0.8
    const u = x + (29 + 81 * a) * Math.sin(i * 3.4 + a * 2.7) + 0.51 * (i - 23)
    const v = height * (1.05 - a * 1.1)
    c.globalAlpha = 0.98 - a * 0.44
    c.fillStyle = '#a8fff24d'
    c.strokeStyle = '#e3ffffb3'
    c.lineWidth = 1.39
    c.beginPath()
    c.arc(u, v, r, 0, turn)
    c.fill()
    c.stroke()
    c.beginPath()
    c.arc(u, v, r * 0.79, Math.PI * 1.12, Math.PI * 1.53)
    c.strokeStyle = '#ffffff'
    c.lineWidth = 2.12
    c.stroke()
  }
  c.globalAlpha = 1
}

function fireworks(c: Ink, t: number) {
  const colors = ['#ffe1a1', '#fd8cb7', '#acffee', '#fef7ec']
  for (let i = 0; i < 8; ++i) {
    const a = (t * 0.453 + 0.128 * i) % 1,
      phase = 1 - (1 - a) ** 3
    const x = (0.07 + 0.124 * i) * width,
      y = (0.19 + ((i * 37) % 51) / 100) * height
    const rad = (81 + 47 * (i % 3)) * phase
    c.globalAlpha = 1 - a * a
    c.strokeStyle = colors[i % 4]
    for (let j = 0; j < 44; j++) {
      const angle = (turn * j) / 44 + i
      const dx = Math.cos(angle) * rad,
        dy = Math.sin(angle) * rad
      const k = 0.947 + 0.13 * Math.sin(j * 5.5)
      c.beginPath()
      c.lineWidth = 1.21 + (j % 3) * 0.48
      c.moveTo(x + dx * k * 0.712, y + dy * k * 0.712 + a * a * 31)
      c.quadraticCurveTo(x + dx * k * 0.873, y + dy * k * 0.868 + a * a * 34, x + dx * k, y + dy * k + a * a * 71)
      c.stroke()
    }
  }
  c.globalAlpha = 1
}

function drift(c: Ink, program: string, t: number) {
  const winter = program === 'winter',
    blossom = program === 'spring'
  for (let i = 0; i < (winter ? 130 : 94); i++) {
    const a = (t * (0.133 + 0.023 * (i % 5)) + i * 0.391) % 1
    const x = ((i * 191) % width) + (0.3 + a) * 67 * Math.sin(i + t * 0.917)
    const y = a * (height + 55) - 25
    const r = 4 + ((i * 71) % 15)
    c.save()
    c.translate(x, y)
    c.rotate(t * (0.3 + (i % 2)) + 0.731 * i)
    if (winter) {
      c.strokeStyle = i % 2 ? '#f3ffffed' : '#c8f6ffb3'
      c.lineWidth = 1.38
      c.beginPath()
      for (let j = 0; j < 6; j++) {
        c.rotate(turn / 6)
        c.moveTo(0, 0)
        c.lineTo(0, r)
        c.moveTo(-0.29 * r, 0.79 * r)
        c.lineTo(0, 0.54 * r)
        c.lineTo(0.29 * r, 0.79 * r)
      }
      c.stroke()
    } else if (blossom) {
      c.fillStyle = i % 3 ? '#ffc4d9ed' : '#fff2f6f5'
      c.beginPath()
      for (let j = 0; j < 5; j++) {
        c.rotate(turn / 5)
        c.moveTo(0, 0)
        c.bezierCurveTo(-0.67 * r, -0.43 * r, -0.32 * r, -1.36 * r, 0, -0.89 * r)
        c.bezierCurveTo(0.27 * r, -1.38 * r, 0.72 * r, -0.46 * r, 0, 0)
      }
      c.fill()
      c.fillStyle = '#df9c45'
      c.beginPath()
      c.arc(0, 0, r * 0.173, 0, turn)
      c.fill()
    } else {
      c.fillStyle = ['#fa9636', '#dc5339', '#eebf68'][i % 3]
      c.beginPath()
      for (let j = 0; j < 7; j++) {
        c.rotate(turn / 7)
        c.lineTo(-0.21 * r, -r * 0.328)
        c.lineTo(0, -r * (j < 3 ? 0.8 : 1.33))
        c.lineTo(0.21 * r, -r * 0.328)
      }
      c.fill()
      c.fillRect(-0.041 * r, r * 0.23, 0.088 * r, r * 0.87)
    }
    c.restore()
  }
}

function photo(c: Ink, x: number, t: number) {
  const cx = Math.max(228, Math.min(width - 228, x))
  c.strokeStyle = '#fff3c9'
  c.lineWidth = 5
  c.strokeRect(24, 22, width - 48, height - 44)
  c.strokeStyle = '#b7f9dd'
  c.lineWidth = 2
  c.strokeRect(34, 32, width - 68, height - 64)
  // The six viewpoints see different crops of the projection. Keep
  // lettering on the portrait frame; let the curved light spill offscreen.
  for (let j = 0; j < 4; j++) {
    c.lineWidth = j === 1 ? 4 : 1.75
    c.strokeStyle = ['#fff4b7', '#b7f9dd', '#fffde9', '#a2e4e9'][j]
    c.beginPath()
    c.ellipse(cx, 260, 160 + j * 9, 190 + j * 8 + 4 * Math.sin(t + j), 0, Math.PI, 2 * Math.PI)
    c.stroke()
  }
  for (const d of [-1, 1])
    for (let j = 0; j < 12; j++) {
      const sy = height - 79 - j * 19
      const sx = cx + d * (183 + 24 * Math.sin(t + j * 0.142))
      c.fillStyle = j % 2 ? '#fff1b5' : '#ffffff'
      c.beginPath()
      c.moveTo(sx - 7, sy)
      c.lineTo(sx, sy - 8)
      c.lineTo(sx + 7, sy)
      c.lineTo(sx, sy + 8)
      c.fill()
    }
}

const captions: Record<string, string> = {
  winter: '冬の雪',
  spring: '春の桜',
  summer: '夏の花火',
  autumn: '秋の紅葉',
  photo: 'フォトスポット',
}
function touch(c: Ink, image: HTMLCanvasElement | OffscreenCanvas, program: string, time: number) {
  c.fillStyle = '#edf7f7'
  c.fillRect(0, 0, 336, 600)
  label(c, clockText(time), 315, 27, 18, '#283e46', 640, 'right')
  label(c, 'SEASONS', 168, 58, 27, '#174554', 780, 'center')
  const base = c.createLinearGradient(0, 86, 0, 517)
  base.addColorStop(0, '#56a3b1')
  base.addColorStop(1, '#1d576d')
  c.fillStyle = base
  c.fillRect(0, 86, 336, 434)
  label(c, '水景で遊ぼう', 168, 138, 28, 'white', 740, 'center')
  c.drawImage(image, 306, 0, 1180, 422, 17, 174, 302, 108)
  c.lineWidth = 2
  c.strokeStyle = '#f4ffff'
  c.strokeRect(17, 174, 302, 108)
  for (const [i, o] of laboExhibit.options.entries()) {
    c.fillStyle = o.color
    c.fillRect(18 + i * 61, 304, 55, 39)
    if (o.id === program) c.strokeRect(18 + i * 61, 304, 55, 39)
  }
  label(c, captions[program] ?? '光の水景', 168, 384, 23, 'white', 650, 'center')
  c.fillStyle = '#1a3949'
  c.fillRect(94, 420, 148, 68)
  c.fillStyle = '#eaffff'
  c.beginPath()
  c.moveTo(154, 436)
  c.lineTo(154, 472)
  c.lineTo(189, 454)
  c.fill()
  label(c, 'JR WEST LABO', 168, 559, 21, '#173f4d', 720, 'center')
}

// One animated wall and one cropped panoramic strip for both five-panel
// banks. Sharing the canvases also keeps all six terminals in phase.
export function laboProjection() {
  const mural = surface('JR WEST LABO 14m Water-City Wall', 'wall', width, height, ['JR WEST LABO'])
  const beam = surface('JR WEST LABO panoramic ribbon', 'beam', 1280, 144, ['JR WEST LABO'])
  const panel = surface('Umekita LABO touchscreen SEASONS', 'panel', 336, 600, [
    'SEASONS',
    'JR WEST LABO',
    '水景で遊ぼう',
  ])
  let plate: ReturnType<typeof riverbed> | undefined
  let last = -1,
    lastPanel = -1,
    theme = 'idle'
  mural.mat.addEventListener('dispose', () => {
    if (plate) releaseDrawingSurface(plate)
    plate = undefined
  })
  const cos = Math.cos(frame.yaw),
    sin = Math.sin(frame.yaw)
  const update = (time: number, p: Pos, cue?: ExhibitCue) => {
    const dx = p.x - frame.x,
      dz = p.z - frame.z
    const u = dx * cos - dz * sin,
      v = dx * sin + dz * cos
    const distance = Math.hypot(u - wall.u, v - wall.v)
    if (Math.abs(p.y - UMEKITA_B1_Y) > 2) return
    const program = cue?.program ?? 'water'
    const revision = program + ':' + (cue?.since ?? 0)
    const changed = revision !== theme
    const tick = Math.floor(time * (cue ? 24 : distance < 17 ? 16 : distance < 38 ? 7 : 2))
    // Visible all the way through the ticket gates: initialise a still
    // even on a first visit from the unpaid hall, then sleep at distance.
    if (!changed && (distance > 75 || last === tick)) return
    last = tick
    theme = revision
    plate ??= riverbed()
    const c = mural.c
    c.drawImage(plate, 0, 0)
    const minute = localMinutes(time)
    if (minute >= 1080 || minute < 360) {
      c.fillStyle = '#082b6138'
      c.fillRect(0, 0, width, height)
    }
    current(c, time)
    swim(c, time)
    if (cue) {
      const elapsed = Math.max(0, time - cue.since)
      c.fillStyle =
        program === 'summer'
          ? '#0a1939b8'
          : program === 'spring'
            ? '#e271ad40'
            : program === 'autumn'
              ? '#ba54203b'
              : program === 'winter'
                ? '#22468b54'
                : '#164c5947'
      c.fillRect(0, 0, width, height)
      if (program === 'summer') fireworks(c, elapsed)
      else if (program === 'photo') {
        const site = laboTerminals.find((a) => a.id === cue.terminal)
        photo(c, (0.5 - ((site?.v ?? v) - wall.v) / wall.screenW) * width, elapsed)
      } else drift(c, program, elapsed)
    }
    if (u < wall.u + 3.93 && Math.abs(v - wall.v) < wall.screenW / 2)
      bubbles(c, (0.5 - (v - wall.v) / wall.screenW) * width, time)
    if (program !== 'photo') label(c, 'JR WEST LABO', width - 69, height - 54, 22, '#d3ffffcf', 680, 'right')
    mural.map.needsUpdate = true
    beam.c.drawImage(mural.map.image, 0, 51, width, 202, 0, 0, 1280, 144)
    beam.map.needsUpdate = true
    const key = Math.floor(time * 2)
    if (changed || lastPanel !== key) {
      touch(panel.c, mural.map.image, program, time)
      panel.map.needsUpdate = true
      lastPanel = key
    }
  }
  return { mural: mural.mat, beam: beam.mat, panel: panel.mat, update }
}
