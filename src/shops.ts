import * as T from 'three'
import { Batch, canvas, dark, glass, glow, label, posters, random, solid, steel, warm } from './art.ts'
import { areas, obstacles, boundary } from './world.ts'

const shops = [
  ['喫茶  みどり', 'Coffee Roastery', '#234941', '#fcda93'],
  ['大阪銘菓', 'Osaka Sweets', '#812a2d', '#ffecd8'],
  ['atelier  N°8', 'Accessories', '#eaddce', '#2f2d31'],
  ['旅の本屋', 'BOOKS   /   MAGAZINES', '#29354c', '#f7ead5'],
  ['こむぎ', 'BAKERY', '#b06434', '#fff2dd'],
  ['m a i s o n', 'OSAKA  1994', '#2e2428', '#ede1ce'],
  ['K I T O', 'Life & Nature', '#d1caa6', '#272c2b'],
  ['駅 弁', 'Local  Bento', '#733844', '#ffeccd'],
]
function windowMaterial(s: string[], index: number) {
  const rnd = random(index + 1000)
  const map = canvas(768, 512, (c) => {
    c.fillStyle = ['#b88261', '#daaa83', '#eedacc', '#896757'][index % 4]
    c.fillRect(0, 0, 768, 512)
    for (let j = 0; j < 4; j++) {
      const y = 181 + 75 * j
      c.fillStyle = '#463432'
      c.fillRect(0, y, 768, 10)
      c.fillStyle = '#fff3b8'
      c.fillRect(0, y + 10, 768, 4)
      for (let i = 0; i < 34; i++) {
        const x = i * 22 + 3,
          w = 8 + 13 * rnd(),
          h = 25 + 36 * rnd()
        c.fillStyle = ['#663229', '#574740', '#32524b', '#ffd47b', '#fff7df', '#ae4526', '#e8d5b6', '#687179'][
          Math.floor(rnd() * 8)
        ]
        c.fillRect(x, y - h, w, h)
        c.fillStyle = '#fff1c48c'
        c.fillRect(x, y - h * 0.67, w, h * 0.29)
      }
    }
    c.fillStyle = '#332a28'
    c.fillRect(0, 418, 768, 98)
    for (let i = 0; i < 5; i++) {
      const g = c.createRadialGradient(92 + 150 * i, 121, 5, 92 + 150 * i, 121, 128)
      g.addColorStop(0, '#ffecadbf')
      g.addColorStop(1, '#ffedaa00')
      c.fillStyle = g
      c.fillRect(0, 70, 768, 342)
    }
    if (index === 0 || index === 4) {
      // A recessed cafe with menu boards, pendants and a worktop.
      c.fillStyle = index ? '#835136' : '#392819'
      c.fillRect(0, 84, 768, 428)
      for (let k = 0; k < 3; k++) {
        const x = 144 + 174 * k
        c.fillStyle = '#201e1d'
        c.fillRect(x, 143, 166, 111)
        label(c, ['ESPRESSO', 'DESSERT', 'DRINKS'][k], x + 12, 165, 14, '#ffefc2', 650)
        for (let j = 0; j < 5; j++) {
          c.fillStyle = '#eedecb'
          c.fillRect(x + 12, 181 + j * 13, 42 + rnd() * 54, 3)
          c.fillRect(x + 125, 181 + j * 13, 18, 3)
        }
      }
      c.fillStyle = '#502e1d'
      c.fillRect(0, 371, 768, 63)
      for (let x = 0; x < 768; x += 12) {
        c.fillStyle = '#8c5a37'
        c.fillRect(x, 372, 9, 52)
      }
      c.fillStyle = '#efc297'
      c.fillRect(0, 357, 768, 15)
      for (let j = 0; j < 7; j++) {
        const x = 50 + j * 106
        c.fillStyle = '#252323'
        c.fillRect(x, 101, 3, 74 + (j % 2) * 31)
        c.beginPath()
        c.arc(x, 175 + (j % 2) * 31, 19, 0, 7)
        c.fillStyle = '#fff5bb'
        c.fill()
        c.fillStyle = '#c08e63'
        c.fillRect(x - 42, 319, 68, 38)
        for (let i = 0; i < 4; i++) {
          c.fillStyle = '#f9d081'
          c.beginPath()
          c.ellipse(x - 34 + i * 14, 320, 7, 31, 0.24, 0, 7)
          c.fill()
        }
      }
    } else if (index === 2 || index === 5 || index === 6) {
      const palette = ['#eed6a6', '#ac6a46', '#264759', '#dfbdb1', '#607574', '#e8e0d1']
      c.fillStyle = index === 5 ? '#574043' : '#ae8968'
      c.fillRect(0, 104, 768, 310)
      for (let j = 0; j < 4; j++) {
        const x = j * 192
        const g = c.createLinearGradient(x, 112, x + 155, 400)
        g.addColorStop(0, '#896556')
        g.addColorStop(0.31, '#fff3cb')
        g.addColorStop(1, '#957663')
        c.fillStyle = g
        c.fillRect(x + 7, 115, 178, 288)
        c.fillStyle = '#6b5143'
        c.fillRect(x + 12, 170, 158, 5)
        c.save()
        c.translate(x + 96, 218)
        c.beginPath()
        c.arc(0, -26, 15, 0, 7)
        c.fillStyle = '#f7eedd'
        c.fill()
        c.fillRect(-6, -16, 12, 36)
        for (const sign of [-1, 1]) {
          c.save()
          c.scale(sign, 1)
          c.fillStyle = palette[(index + j) % 6]
          c.beginPath()
          c.moveTo(0, 4)
          c.lineTo(11, -6)
          c.lineTo(39, 3)
          c.lineTo(65, 89)
          c.lineTo(45, 93)
          c.lineTo(29, 42)
          c.lineTo(j % 2 ? 54 : 38, 139)
          c.lineTo(-1, 139)
          c.fill()
          c.fillStyle = '#392d26'
          c.fillRect(0, 61, 34, 5)
          c.restore()
        }
        c.fillStyle = '#f0e2ca'
        c.fillRect(-64, 159, 128, 23)
        c.restore()
      }
    } else if (index === 1 || index === 7) {
      c.fillStyle = '#69382b'
      c.fillRect(0, 120, 768, 162)
      for (let i = 0; i < 9; i++) {
        c.fillStyle = i % 2 ? '#fddea1' : '#f7edcf'
        c.fillRect(i * 84 + 15, 120, 64, 133)
        for (const [j, t] of Array.from(['和菓子', 'みやげ', 'お弁当', '大阪茶'][i % 4]).entries()) {
          label(c, t, i * 84 + 47, 146 + j * 34, 24, '#5a2518', 600, 'center')
        }
      }
      for (let i = 0; i < 10; i++) {
        c.fillStyle = '#f6d099'
        c.fillRect(i * 78, 287, 74, 119)
        for (let k = 0; k < 16; k++) {
          c.fillStyle = ['#b4582a', '#523227', '#85924c', '#e09785'][(k + i) % 4]
          c.beginPath()
          c.ellipse(i * 78 + 10 + 17 * (k % 4), 308 + 24 * Math.floor(k / 4), 7, 10, 0, 0, 7)
          c.fill()
        }
      }
    }
    c.fillStyle = s[2]
    c.fillRect(0, 0, 768, 105)
    label(c, s[0], 384, 40, 47, s[3], 650, 'center')
    label(c, s[1], 384, 83, 20, s[3], 500, 'center')
  })
  return new T.MeshBasicMaterial({ map })
}
const windows = shops.map(windowMaterial)
const timetables = ['大阪環状線', 'JR 京都線', '神戸線・宝塚線'].map((s, n) => {
  const map = canvas(1024, 384, (c) => {
    c.fillStyle = '#111b25'
    c.fillRect(0, 0, 1024, 384)
    c.fillStyle = ['#ed6135', '#2470ca', '#bf8443'][n]
    c.fillRect(0, 0, 1024, 74)
    label(c, s, 32, 34, 48, 'white')
    label(c, 'のりば    Platforms', 993, 37, 33, 'white', 500, 'right')
    const lines = [
      ['普通', '京橋', '天王寺'],
      ['新快速', '京都', '野洲'],
      ['快速', '三ノ宮', '姫路'],
    ][n]
    for (let i = 0; i < 4; i++) {
      const y = i * 73 + 118
      label(c, lines[0], 32, y, 43, i % 2 ? '#ff845a' : '#8ded9e')
      label(c, '18 : ' + (21 + n + 8 * i), 271, y, 50, '#ffbc60')
      label(c, lines[1 + (i % 2)], 553, y, 47, '#ffd691')
      label(c, String(n * 3 + 1 + (i % 2)), 940, y, 55, 'white')
      c.fillStyle = '#35434a'
      c.fillRect(0, y + 33, 1024, 2)
    }
  })
  return new T.MeshBasicMaterial({ map })
})
export function storefronts(scene: T.Scene) {
  let index = 0
  for (const a of obstacles) {
    if (a.y === 18) continue
    const b = new Batch(scene)
    const w = a.x1 - a.x0,
      d = a.z1 - a.z0,
      height = a.y === 0 ? 4.02 : 4.94
    const x = (a.x1 + a.x0) / 2,
      z = (a.z1 + a.z0) / 2
    b.block(x, a.y + height / 2, z, w - 0.06, height, d - 0.06, 0x403b3a)
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2,
        dx = Math.sin(angle),
        dz = Math.cos(angle)
      const length = i % 2 ? d : w
      const n = Math.max(1, Math.round(length / 7.6))
      for (let j = 0; j < n; j++) {
        const width = length / n,
          X = x + (dx * w) / 2 + dz * width * (j + 0.5 - n / 2),
          Z = z + (dz * d) / 2 - dx * width * (j + 0.5 - n / 2)
        const gate = a.y === 0 && d > 58 && i % 2 === 1
        if (gate) {
          b.block(X, a.y + 1.07, Z, width - 0.08, 2.13, 0.08, 0x8396a6, steel, angle)
          b.wall(X + dx * 0.11, a.y + 3.04, Z + dz * 0.11, width * 0.85, 1.62, angle, timetables[j % 3])
          for (const k of [-2, -1, 0, 1, 2]) {
            const cx = X + dz * k * 1.22 + dx * 0.13,
              cz = Z - dx * k * 1.22 + dz * 0.13
            b.block(cx, a.y + 0.47, cz, 0.33, 0.94, 0.55, 0xa7b4c3, steel, angle)
            b.block(cx, a.y + 0.99, cz, 0.33, 0.16, 0.55, 0x1668b4, solid, angle)
            b.block(cx + dx * 0.28, a.y + 0.74, cz + dz * 0.28, 0.21, 0.11, 0.06, 0x6df2b7, glow, angle)
          }
          continue
        }
        const k = (++index * 13) % windows.length
        b.wall(X, a.y + height / 2, Z, width - 0.04, height - 0.05, angle, windows[k])
        for (const shift of [-0.49, -0.23, 0.23, 0.49]) {
          b.block(
            X + dz * shift * width,
            a.y + height * 0.4,
            Z - dx * shift * width,
            0.069,
            height * 0.81,
            0.12,
            dark,
            steel,
            angle,
          )
        }
        b.block(X, a.y + 0.42, Z, width, 0.84, 0.2, 0x5d4842, solid, angle)
        b.block(X, a.y + height * 0.78, Z, width, 0.09, 0.4, warm, glow, angle)
        b.block(
          X + dx * 0.16,
          a.y + height * 0.48,
          Z + dz * 0.16,
          width * 0.98,
          height * 0.57,
          0.02,
          0x80abb8,
          glass,
          angle,
        )
        if (k === 0 || k === 2 || k === 6) {
          for (const shift of [-0.39, 0.39]) {
            const px = X + dz * shift * width + dx * 0.19,
              pz = Z - dx * shift * width + dz * 0.19
            b.block(px, a.y + height * 0.49, pz, 0.09, height * 0.94, 0.13, 0xf3c888, glow, angle)
          }
        }
        if (k % 3 === 1) b.wall(X + dx * 0.21, a.y + 1.86, Z + dz * 0.21, 1.56, 2.28, angle, posters[k % 5])
      }
    }
    b.finish(63)
  }
}

export function borders(scene: T.Scene) {
  for (const a of areas) {
    if (a.y > 6) continue
    const b = new Batch(scene)
    const y = a.y,
      indoor = ['underground', 'mall', 'hall'].includes(a.style)
    const H = y === 0 ? 3.66 : 5.3
    boundary(a, (x, z, X, Z, angle) => {
      const cx = (x + X) / 2,
        cz = (z + Z) / 2,
        length = Math.hypot(x - X, z - Z)
      const dx = Math.sin(angle),
        dz = Math.cos(angle)
      const lobby = y === 6 && a.z1 <= -110
      if (indoor && (!lobby || length > 10)) {
        const opaque = y === -6 || (y === 0 && Math.abs(z) < 35)
        b.block(cx, y + H / 2, cz, length, H, 0.08, opaque ? 0xbbb1a3 : 0x86b6ca, opaque ? solid : glass, angle)
        for (const j of [0.13, H - 0.18, H * 0.72])
          b.block(cx, y + j, cz, length, 0.14, 0.24, 0x6e6f78, steel, angle)
        const n = Math.ceil(length / 3.3)
        for (let k = 0; k < n; k++) {
          const m = (k + 0.5) / n,
            px = x + (X - x) * m,
            pz = z + (Z - z) * m
          b.block(px, y + H / 2, pz, 0.18, H, 0.2, 0x455067, steel, angle)
          if (opaque && k % 3 === 1) {
            b.wall(
              px - dx * 0.116,
              y + H * 0.49,
              pz - dz * 0.116,
              Math.min(length, 1.98),
              2.64,
              angle + Math.PI,
              posters[(k + Math.abs(x)) % 5],
            )
          }
        }
      } else {
        b.block(cx, y + 0.52, cz, length, 1.05, 0.075, 0x7eabca, glass, angle)
        for (const j of [0.16, 1.08])
          b.block(cx, y + j, cz, length, 0.08, 0.11, j < 1 ? 0x7c8899 : warm, j < 1 ? steel : glow, angle)
        for (let k = 0; k < length; k += 2.25)
          b.block(
            x + ((X - x) * k) / length,
            y + 0.54,
            z + ((Z - z) * k) / length,
            0.066,
            1.08,
            0.066,
            0x536576,
          )
      }
    })
    if (indoor) {
      const cx = (a.x1 + a.x0) / 2,
        cz = (a.z1 + a.z0) / 2,
        w = a.x1 - a.x0,
        d = a.z1 - a.z0
      const atrium =
        (y === 6 && (a.z1 < -108 || (a.x0 === -80 && a.z1 === -62))) ||
        a.x0 === -132 ||
        (a.y < 0 && a.z1 === 144)
      if (!atrium) b.block(cx, y + H + 0.035, cz, w, 0.12, d, 0x988f8a)
      if (!atrium) {
        for (let k = a.x0 + 1; k < a.x1; k += 3) {
          b.block(k, y + H - 0.096, cz, 0.145, 0.13, d, 0x655e5a)
          for (let j = a.z0 + 2; j < a.z1 - 1; j += 5)
            b.block(k, y + H - 0.18, j, 0.24, 0.065, 2.18, 0xfff7e4, glow)
        }
      }
    }
    b.finish(75)
  }
}
