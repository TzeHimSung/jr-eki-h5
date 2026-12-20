import * as T from 'three'
import { Batch, canvas, glow, label, random, steel, warm } from '../../../../core/art.ts'
import { localPoint } from '../../../../core/world.ts'
import { demolition } from '../south/flagshipLayout.ts'
import { wallRuns, roof } from '../interiors/office.ts'

// Keep the scale and colours of the north hoarding, but draw original
// botanical panels rather than copying the artist's temporary installation.
function mural(panel = -1) {
  const width = panel < 0 ? 2048 : 544
  const map = canvas(width, 448, (c) => {
    c.fillStyle = '#efeadc'
    c.fillRect(0, 0, width, 448)
    const r = random(2921 + (panel + 1) * 716)
    if (panel >= 0) {
      c.beginPath()
      c.rect(32, 24, width - 64, 397)
      c.clip()
      c.fillStyle = ['#f0d2b2', '#b4d1be', '#f4a382', '#8ed0b7'][panel]
      c.fillRect(0, 0, width, 448)
    }
    for (let i = 0; i < Math.ceil(width / 94) + 3; i++) {
      const x = i * 94 - 82,
        y = r() * 436,
        a = r() * 6.28
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.fillStyle = ['#155f50', '#b9bc96', '#5f9986', '#dd8667', '#efad8b'][(i + panel + 1) % 5]
      for (let j = 0; j < 6; j++) {
        c.rotate(1.047)
        c.beginPath()
        c.moveTo(0, 0)
        c.bezierCurveTo(21, -137, 71, -28, 184, -152)
        c.bezierCurveTo(129, -27, 113, 81, 0, 0)
        c.fill()
      }
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({ map })
}

function sheet() {
  const map = canvas(512, 512, (c) => {
    const rand = random(8004)
    c.fillStyle = '#555f66'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 9; j++) {
      c.fillStyle = '#2024276f'
      c.fillRect(j * 64, 0, 24, 512)
      c.fillStyle = '#b5b9bdaa'
      c.fillRect(j * 64 + 4, 0, 4, 512)
    }
    for (let i = 0; i < 512; i++) {
      const r = (Math.sin(i * 0.27) + Math.sin(i * 0.123) + Math.cos(i * 0.037)) * 0.023
      c.fillStyle = 'rgba(' + (r > 0 ? '218,232,235' : '10,13,18') + ',' + Math.abs(r) + ')'
      c.fillRect(i, 0, 1, 512)
    }
    for (let i = 0; i < 24000; i++) {
      c.fillStyle = i % 3 ? '#aca59a40' : '#0d233136'
      c.fillRect(rand() * 512, rand() * 512, 1, rand() * 6)
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#20222792'
      c.fillRect(0, j * 128, 512, 11)
      c.fillStyle = '#d7d2bcaf'
      c.fillRect(0, j * 128 + 2, 512, 4)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(1, 4)
  return new T.MeshStandardMaterial({ map, roughness: 0.88, emissive: 0x0d1012, side: T.DoubleSide })
}

export function shibataSite(g: T.Group) {
  const b = new Batch(g),
    fine = new Batch(g)
  const mesh = sheet(),
    art = mural()
  const plaster = new T.MeshStandardMaterial({ emissive: 0x302e2b, roughness: 0.66 })
  const cover = new T.MeshStandardMaterial({ emissive: 0x042629, roughness: 0.63, side: T.DoubleSide })
  const works = new T.MeshBasicMaterial({
    map: canvas(1024, 512, (c) => {
      c.fillStyle = '#ecebe4'
      c.fillRect(0, 0, 1024, 512)
      c.fillStyle = '#166850'
      c.fillRect(0, 0, 1024, 127)
      label(c, '旧大阪新阪急ホテル', 512, 67, 72, '#fff', 660, 'center')
      label(c, '解体工事', 512, 219, 95, '#213f39', 680, 'center')
      c.fillStyle = '#72847d'
      c.fillRect(48, 294, 928, 3)
      label(c, '工事車両出入口', 512, 383, 67, '#a22f23', 710, 'center')
      label(c, '芝田 一丁目', 512, 464, 29, '#28342d', 580, 'center')
    }),
  })
  wallRuns(demolition, (x, z, yaw, w, i) => {
    const t = (u: number, d: number) => localPoint(x, z, yaw, u, d)
    const strip = (
      u: number,
      h: number,
      d: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      m: T.Material = steel,
      dst = b,
    ) => {
      const [a, c] = t(u, d)
      dst.block(a, h, c, W, H, D, ink, m, yaw)
    }
    const n = Math.max(1, Math.round(w / 5.4))
    const north = i === 17
    strip(0, 14.74, -0.63, w, 29.81, 1.22, 0x313a40)
    strip(0, 1.509, -0.059, w, 3.018, 0.093, 0xe0e2df, plaster)
    strip(0, 0.117, 0.016, w, 0.217, 0.093, 0xb84636)
    strip(0, 3.04, 0.012, w, 0.089, 0.096, 0xbabeb9)
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5 - n / 2) * w) / n
      const [a, c] = t(u, 0.009)
      b.wall(a, 17.34, c, w / n + 0.011, 28.53, yaw, mesh)
      strip(u - w / n / 2, 17.41, 0.04, 0.074, 28.62, 0.081, 0xb8bcbe)
      for (let k = -2; k <= 2; k++)
        strip(u + ((w / n) * k) / 5, 1.522, 0.022, 0.012, 2.959, 0.032, 0x858885, steel, fine)
    }
    for (const h of [10.6, 20.76, 30.81]) {
      strip(0, h, 0, w + 0.04, 0.115, 0.175, 0x91999f)
      const [a, c] = t(0, 0.81)
      b.block(a, h + 0.35, c, w + 0.024, 0.068, 1.75, 0x399aa8, cover, yaw, -0.512)
      strip(0, h + 0.78, 1.57, w + 0.053, 0.092, 0.086, 0x719197)
      for (let j = 0; j < n; j++)
        for (const side of [-1, 1]) {
          const u = ((j + 0.5 - n / 2) * w) / n
          const [x, z] = t(u + (side * 0.219 * w) / n, 0),
            [X, Z] = t(u, 1.47)
          fine.pipe(x, h - 0.93, z, X, h + 0.71, Z, 0.043, 0x80848b, steel)
        }
    }
    if (north) {
      const [a, c] = t(-10.37, 0.089)
      b.wall(a, 1.57, c, 14.3, 2.96, yaw, art)
      for (let j = 0; j < 4; j++) {
        const [u, v] = t(4.71 + j * 3.67, 0.074)
        b.wall(u, 1.657, v, 2.35, 1.88, yaw, mural(j))
      }
      strip(0, 2.09, 0, 5.59, 4.17, 0.097, 0xe2e2df, plaster)
      for (let j = 0; j < 24; j++)
        strip(j * 0.216 - 2.48, 2.127, 0.083, 0.088, 4.12, 0.068, 0xeae9e7, plaster)
      b.wall(x + 0.149 * Math.sin(yaw), 2.33, z + 0.149 * Math.cos(yaw), 2.74, 1.37, yaw, works)
    }
    if (w > 8)
      for (let k = 0; k < w; k += 8.12) strip(k - w / 2 + 0.51, 3.123, 0.042, 0.79, 0.13, 0.12, warm, glow)
    strip(0, 31.6, -0.017, w + 0.04, 0.291, 0.223, 0xa7a9a8)
  })
  roof(b, demolition, 30.09, 0x5f6364)
  b.finish()
  fine.finish(132)
}
