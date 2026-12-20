import * as T from 'three'
import { Batch, contact, glow, label, steel } from '../../../../core/art.ts'
import { airportCoach } from './airportCoach.ts'
import { pi, print, Shop, side } from '../interiors/interiorArt.ts'
import { itmCoach, u3, u3Columns, u3Pole, u3Rails } from './marubiruLayout.ts'
import { marubiruStreet } from './marubiruStreet.ts'

const iron = 0x4d5154,
  metal = 0xaaa79f,
  bronze = 0x615848
const blue = '#146188',
  sea = '#068baa',
  ink = '#182d36',
  white = '#f7f8f3'
const namePlate = print(982, 115, (c, w, h) => {
  c.fillStyle = '#443c32'
  c.fillRect(0, 0, w, h)
  c.fillStyle = blue
  c.fillRect(11, 14, 127, 89)
  label(c, 'ITM', 74, 61, 58, white, 680, 'center', 113)
  label(c, '大阪（伊丹）空港行き', 436, 58, 64, white, 680, 'center', 561)
  label(c, 'バスのりば', 837, 58, 52, white, 680, 'center', 250)
})
// Hankyu's 1 December 2026 timetable, U3 departure minutes (not U2).
const timetable = print(462, 966, (c, w, h) => {
  c.fillStyle = white
  c.fillRect(0, 0, w, h)
  c.fillStyle = blue
  c.fillRect(0, 0, w, 102)
  label(c, '大阪（伊丹）空港行き', 231, 37, 47, white, 690, 'center', 430)
  label(c, 'Osaka (Itami) Airport', 231, 82, 26, white, 550, 'center')
  label(c, '大阪マルビル', 231, 144, 47, ink, 720, 'center')
  label(c, 'Osaka Marubiru', 231, 183, 26, blue, 650, 'center')
  const rows = [
    '50',
    '10  30  50',
    '10  30  50',
    '10  30  55',
    '15  35  55',
    '10  25  45',
    '00  20  40  55',
    '10  25  40  55',
    '10  25  40  55',
    '10  25  40  55',
    '15  30  45',
    '00  15  35  45',
    '00  15  30  50',
    '10  30  50',
    '10  30',
  ]
  c.fillStyle = '#b72e2c'
  c.fillRect(11, 207, 440, 43)
  label(c, '発車時刻　DEPARTURES', 231, 230, 28, white, 680, 'center')
  for (const [i, mins] of rows.entries()) {
    const y = 253 + i * 39
    c.fillStyle = i % 2 ? '#b6e3ed' : '#e5eff3'
    c.fillRect(12, y, 438, 38)
    c.fillStyle = i % 2 ? sea : blue
    c.fillRect(12, y, 69, 38)
    label(c, String(5 + i), 46, y + 20, 29, white, 680, 'center')
    label(c, mins, 106, y + 21, 31, ink, 670, 'left', 324)
  }
  label(c, '南ターミナル　→　北ターミナル', 231, 865, 26, ink, 690, 'center', 426)
  label(c, '大人 730円　 小児 370円', 231, 907, 32, ink, 690, 'center')
  label(c, '2026.12.1', 435, 947, 21, blue, 540, 'right')
})
const ticket = print(322, 446, (c, w, h) => {
  c.fillStyle = white
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#da395b'
  c.fillRect(0, 0, w, 72)
  label(c, 'ITAMI', 161, 38, 48, white, 760, 'center')
  label(c, '乗車券', 161, 119, 46, ink, 750, 'center')
  label(c, 'のりば係員にて発売', 161, 169, 28, ink, 600, 'center')
  c.fillStyle = blue
  c.fillRect(0, 206, w, 67)
  label(c, 'ICカード', 161, 243, 39, white, 680, 'center')
  label(c, 'ご乗車時にタッチ', 161, 310, 30, ink, 650, 'center')
  label(c, 'Tap on boarding', 161, 352, 26, blue, 690, 'center')
  label(c, '空港リムジンバス', 161, 417, 28, ink, 670, 'center')
})
const crown = print(427, 204, (c, w, h) => {
  c.fillStyle = blue
  c.fillRect(0, 0, w, h)
  label(c, 'ITM', 104, 57, 62, white, 730, 'center')
  label(c, 'U3', 309, 87, 127, white, 740, 'center')
  label(c, 'のりば', 104, 113, 35, white, 670, 'center')
  c.fillStyle = sea
  c.fillRect(0, 155, w, h - 155)
  label(c, 'Airport Limousine', 213, 181, 29, white, 560, 'center')
})
function boarding(b: Shop) {
  const { u: x, v: z } = u3Pole
  b.soft(x, 0.094, z, 0.456, 0.187, 0.341, iron, steel)
  b.round(x, 1.234, z, 0.098, 2.479, metal, steel)
  for (const [p, y, w, h] of [
    [crown, 2.173, u3Pole.width - 0.036, 0.324],
    [timetable, 1.287, 0.601, 1.276],
    [ticket, 0.401, 0.391, 0.482],
  ] as const) {
    b.block(x, y, z, w + 0.036, h + 0.044, 0.114, 0x8e8c84, steel)
    for (const k of [-1, 1]) b.stamp(p, x, y, z + k * 0.061, w, h, k < 0 ? pi : 0)
  }
  for (const d of [-0.173, 0.173]) b.round(x + d, 0.214, z, 0.042, 0.23, metal, steel)
  for (const [a, c] of u3Rails) {
    for (const h of [0.361, 0.724]) b.pipe(a, h, -3.77, c, h, -3.77, h > 0.65 ? 0.066 : 0.034, metal, steel)
    const n = Math.ceil((c - a) / 1.922)
    for (let i = 0; i <= n; i++) {
      const u = a + ((c - a) * i) / n
      b.round(u, 0.373, -3.77, 0.071, 0.739, metal, steel)
      b.round(u, 0.062, -3.77, 0.107, 0.106, iron, steel)
      b.oval(u, 0.726, -3.77, 0.066, 0.063, 0.066, metal, steel)
    }
  }
}
function shelter(b: Shop) {
  const a = -13.279,
    c = 2.861,
    m = (a + c) / 2
  for (const x of u3Columns) {
    b.round(x, 1.233, -3.583, 0.16, 2.461, 0xadaca2, steel)
    b.round(x, 0.184, -3.583, 0.184, 0.366, iron, steel)
    for (const y of [0.385, 1.575, 2.06]) b.round(x, y, -3.583, 0.176, 0.037, 0xd9d4c8, steel)
    let z = -3.583,
      y = 2.338
    for (let i = 1; i <= 9; i++) {
      const angle = (side * i) / 9
      const Z = -3.064 - 0.519 * Math.cos(angle),
        Y = 2.338 + 0.519 * Math.sin(angle)
      b.pipe(x, y, z, x, Y, Z, 0.141, metal, steel, true)
      z = Z
      y = Y
    }
    b.block(x, 2.857, -2.064, 0.149, 0.147, 2.088, metal, steel, 0, 0.058)
    b.block(x, 2.675, -3.372, 0.177, 0.12, 0.112, iron, steel)
    b.block(x, 2.675, -3.307, 0.142, 0.063, 0.032, 0xffe9cd, glow)
  }
  b.block(m, 2.967, -2.301, c - a, 0.094, 2.499, bronze, steel, 0, 0.058)
  b.block(m, 2.838, -1.059, c - a, 0.158, 0.127, 0x81735d, steel)
  b.block(m, 3.022, -3.539, c - a, 0.159, 0.176, bronze, steel)
  for (const v of [-3.133, -1.474]) {
    b.block(m, 2.854 + (v + 2.451) * -0.058, v, c - a - 0.132, 0.053, 0.076, iron, steel)
  }
  for (let i = 1; i < 19; i++)
    b.block(a + (i * (c - a)) / 19, 2.969, -2.292, 0.021, 0.148, 2.388, 0x766d5d, steel, 0, 0.058)
  for (let i = 0; i < 6; i++) {
    const x = a + 1.211 + 2.69 * i
    b.block(x, 2.751, -2.346, 0.139, 0.119, 1.594, iron, steel, 0, 0.058)
    b.block(x, 2.693, -2.346, 0.107, 0.048, 1.497, 0xfff1da, glow, 0, 0.058)
    b.block(x, 2.778, -2.302, 0.047, 0.15, 0.079, metal, steel)
  }
  for (const [x, k] of [
    [a, -1],
    [c, 1],
  ]) {
    b.block(x, 2.912, -2.308, 0.166, 0.323, 2.522, bronze, steel)
    b.stamp(namePlate, x + k * 0.088, 2.915, -2.312, 2.493, 0.288, k * side)
    b.block(x, 2.743, -2.303, 0.122, 0.027, 2.193, 0xffeac3, glow)
  }
}
export function marubiruBus(g: T.Group) {
  g.position.set(u3.x, 0, u3.z)
  g.rotation.y = u3.yaw
  const b = new Shop(g)
  marubiruStreet(b)
  boarding(b)
  shelter(b)
  const detail = b.compile()
  const bus = new T.Group()
  bus.name = 'Marubiru ITM coach'
  bus.position.set(itmCoach.u, itmCoach.y, itmCoach.v)
  bus.rotation.y = -side
  g.add(bus)
  const coach = new Batch(bus)
  airportCoach(coach, 'ITM')
  contact(coach, 0, 0, 0, 3.194, 13.269)
  coach.finish()
  return detail
}
