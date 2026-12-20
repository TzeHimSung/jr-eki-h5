import { glow, label, steel, random } from '../../../../core/art.ts'
import { Shop, glaze, pi, plaque, print, terminal, windowGlass } from '../interiors/interiorArt.ts'
import { busFront, officeU } from './herbisLayout.ts'

const red = 0xb81235,
  ink = 0x1e2426,
  ivory = 0xeae9e4,
  trim = 0xb6b7b1
const crimson = '#b21130',
  navy = '#1a3373'
const headings = [
  plaque('大阪（伊丹）空港', 'OSAKA AIRPORT  ITM', navy, 'white', 402, 110),
  plaque('関西国際空港', 'KANSAI AIRPORT  KIX', crimson, 'white', 402, 110),
]
const routes = [
  ['17:42', '18:22', '19:22'],
  [
    '17:03',
    '17:18',
    '17:33',
    '17:48',
    '17:58',
    '18:08',
    '18:18',
    '18:33',
    '18:48',
    '19:08',
    '19:28',
    '19:48',
  ],
]
// Printed timetable extracts at the departure side, not a live feed.
// The airport route codes are different from the three boarding posts.
const lists = routes.map((times, i) =>
  print(355, 558, (c, w, h) => {
    const hue = i ? crimson : navy
    c.fillStyle = '#f9f9ef'
    c.fillRect(0, 0, w, h)
    c.fillStyle = hue
    c.fillRect(0, 0, w, 129)
    label(c, i ? 'UM2' : 'U2', 16, 42, 37, 'white', 790, 'left', 93)
    label(c, i ? '関西国際空港' : '大阪（伊丹）空港', 332, 41, 34, 'white', 750, 'right', 202)
    label(c, i ? 'Kansai International Airport' : 'Osaka Airport (Itami)', 328, 93, 24, 'white', 520, 'right')
    label(c, '発車時刻   Timetable', 177, 172, 28, hue, 700, 'center')
    for (let k = 0; k < 6; k++) {
      c.fillStyle = k % 2 ? '#e2e1db' : '#f1f0e7'
      c.fillRect(12, 209 + 47 * k, w - 24, 46)
    }
    c.fillStyle = hue
    c.fillRect(176, 209, 3, 282)
    times.forEach((t, j) =>
      label(c, t, j % 2 ? 264 : 92, 233 + Math.floor(j / 2) * 47, 29, hue, 630, 'center'),
    )
    label(c, '夕方   /   EVENING', 177, 522, 23, hue, 630, 'center')
  }),
)
const display = print(320, 219, (c, w, h) => {
  c.fillStyle = '#163164'
  c.fillRect(0, 0, w, h)
  label(c, '行き先を選んでください', 160, 34, 25, 'white', 650, 'center')
  for (let i = 0; i < 2; i++) {
    const u = 11 + i * 154
    c.fillStyle = i ? '#e9f0ff' : '#faecec'
    c.fillRect(u, 67, 143, 111)
    const hue = i ? navy : crimson
    label(c, i ? 'ITM' : 'KIX', u + 71, 104, 34, hue, 840, 'center')
    label(c, i ? '大阪空港' : '関西空港', u + 71, 149, 24, hue, 630, 'center')
  }
  label(c, 'English     中文      한국어', 29, 198, 17, 'white')
})
const payment = plaque('現金専用', 'Cash Only', crimson, 'white', 247, 56)
const paper = print(270, 379, (c, w, h) => {
  const r = random(11)
  c.fillStyle = '#fff9f0'
  c.fillRect(0, 0, w, h)
  label(c, 'ご案内', 135, 35, 36, crimson, 720, 'center')
  for (let i = 0; i < 16; i++) {
    c.fillStyle = i % 6 ? '#616467' : '#b83044'
    c.fillRect(23, 78 + i * 18, 100 + r() * 118, 5)
  }
})

export function vendingKiosk(p: Shop, kind: 'ticket' | 'MUFG' | 'SMBC') {
  const atm = kind !== 'ticket'
  const colour = kind === 'SMBC' ? '#006244' : crimson
  const tone = atm ? 0xd2cfca : ivory
  p.block(0, 1.11, -0.075, 1.13, 2.197, 0.459, tone)
  p.block(0, 0.103, 0.132, 1.117, 0.204, 0.088, ink)
  p.block(0, 0.514, 0.159, 1.081, 0.592, 0.059, 0xd3d4cd, steel)
  p.block(0, 0.956, 0.183, 1.082, 0.243, 0.067, 0x575955, steel)
  p.block(-0.106, 0.955, 0.212, 0.611, 0.126, 0.016, atm ? ink : trim)
  p.block(-0.112, 0.968, 0.227, 0.485, 0.047, 0.018, 0x101619)
  p.block(0.368, 0.948, 0.218, 0.171, 0.104, 0.034, 0xcba348, glaze)
  p.block(0, 1.504, 0.127, 1.072, 0.735, 0.124, 0xdadbd4)
  p.block(-0.156, 1.501, 0.19, 0.646, 0.506, 0.072, ink)
  p.stamp(atm ? plaque('ATM', 'お取引', colour, 'white', 240, 138) : display, -0.156, 1.502, 0.232, 0.58, 0.4)
  p.block(0.342, 1.528, 0.198, 0.324, 0.608, 0.059, 0xb2b4aa, steel)
  for (let j = 0; j < 3; j++) {
    const y = 1.366 + 0.164 * j
    p.block(0.356, y, 0.237, 0.188, 0.079, 0.045, 0x273039)
    p.block(0.356, y + 0.031, 0.269, 0.151, 0.015, 0.013, 0x58d4a2, glow)
  }
  p.block(-0.154, 1.178, 0.222, 0.661, 0.076, 0.093, 0xffdf79)
  p.block(-0.055, 1.183, 0.277, 0.214, 0.053, 0.023, ink)
  p.stamp(
    atm
      ? plaque(
          kind === 'SMBC' ? '三井住友銀行' : '三菱UFJ銀行',
          kind === 'SMBC' ? 'SMBC' : 'MUFG BANK',
          colour,
          'white',
          324,
          71,
        )
      : payment,
    0,
    2.021,
    0.159,
    0.944,
    0.203,
  )
  for (let i = 0; i < 5; i++) p.block(-0.31 + i * 0.16, 0.306, 0.195, 0.116, 0.017, 0.019, 0x657174)
  p.block(0, 2.209, 0.124, 1.156, 0.042, 0.145, ink, steel)
  p.block(0, 2.185, 0.176, 1.03, 0.019, 0.053, 0xfff2d6, glow)
}

function counter(p: Shop) {
  p.block(0, 1.482, -1.912, 5.04, 2.957, 0.125, 0xf1e6d4)
  p.block(0, 0, -1.027, 5.02, 0.047, 2.01, 0x75685c)
  p.block(0, 2.574, -1.026, 5.041, 0.125, 2.083, ivory)
  p.block(0, 2.47, -1.047, 3.581, 0.047, 0.138, 0xfff2de, glow)
  const posting = plaque('乗車券', 'Bus Tickets', '#f4f1e7', '#984139', 306, 106)
  p.stamp(posting, 0, 1.855, -1.841, 0.834, 0.296)
  p.block(0, 0.477, -0.107, 4.988, 0.954, 0.351, red)
  p.block(0, 0.951, 0.074, 4.957, 0.072, 0.577, 0xb4b8b5, steel)
  p.block(0, 0.081, 0.026, 4.96, 0.162, 0.121, 0x575b5a, steel)
  p.block(0, 1.702, -0.239, 4.851, 1.435, 0.025, 0xc1d5d6, windowGlass)
  p.block(0, 2.607, -0.009, 5.031, 0.387, 0.289, red)
  p.stamp(
    plaque('高速バスきっぷうりば', 'EXPRESSWAY BUS TICKETS', crimson, 'white', 611, 122),
    0,
    2.617,
    0.146,
    2.056,
    0.338,
  )
  for (const s of [-1, 1]) {
    const X = s * 1.122
    p.block(s * 2.451, 1.371, -1.125, 0.119, 2.752, 1.812, ivory)
    p.block(X, 1.09, -1.822, 1.622, 1.903, 0.042, 0x7a7063)
    for (let r = 0; r < 2; r++)
      for (let i = -1; i <= 1; i++) p.stamp(paper, X + 0.451 * i, 1.292 + 0.487 * r, -1.788, 0.343, 0.407)
    p.block(s * 2.46, 1.444, -0.134, 0.135, 2.786, 0.545, red)
    p.block(s * 0.058, 1.71, -0.249, 0.039, 1.48, 0.083, trim, steel)
    p.stamp(paper, s * 2.042, 1.791, -0.222, 0.466, 0.681)
    p.stamp(paper, s * 0.436, 1.832, -0.222, 0.378, 0.598)
    terminal(p, X, 0.989, -0.361, plaque('ご案内', 'Information', '#1d4855', 'white', 176, 81))
    p.soft(X, 1.011, 0.159, 0.378, 0.048, 0.221, 0x853437)
    p.block(X, 1.033, 0.144, 0.292, 0.012, 0.168, 0xdfc585)
    p.pipe(X - 0.311, 0.992, 0.176, X - 0.25, 1.204, 0.106, 0.012, ink, steel)
    p.block(X - 0.24, 1.207, 0.106, 0.063, 0.023, 0.051, ink)
    p.stamp(plaque(s === 1 ? '2' : '1', '', '#eceddb', crimson, 64, 64), X, 2.632, 0.149, 0.212, 0.213)
    p.block(X, 2.395, -0.23, 1.996, 0.03, 0.125, 0xffdfbd, glow)
  }
}

export function ticketWall(b: Shop) {
  const q = (x: number) => b.at({ x, z: busFront - 0.027, yaw: pi })
  const counterFrame = q(officeU)
  counter(counterFrame)
  const kiosks = q(-8.817)
  kiosks.block(0, 1.525, 0, 3.08, 3.046, 0.124, red)
  kiosks.stamp(
    plaque('空港バス券売機', 'AIRPORT LIMOUSINE TICKETS', crimson, 'white', 749, 121),
    0,
    2.583,
    0.078,
    2.463,
    0.37,
  )
  for (const s of [-0.637, 0.637]) {
    vendingKiosk(kiosks.at({ x: s, z: 0.031, yaw: 0 }), 'ticket')
    kiosks.stamp(headings[Number(s > 0)], s, 2.979, 0.084, 1.19, 0.273)
  }
  for (const [i, tab] of lists.entries()) {
    const x = -11.454 - i * 0.705
    const p = q(x)
    p.block(0, 1.595, 0, 0.701, 1.426, 0.098, trim, steel)
    p.stamp(tab, 0, 1.641, 0.058, 0.628, 1.171)
  }
  const atm = q(-19.61)
  atm.block(0, 1.237, -0.033, 3.781, 2.468, 0.25, 0x777270)
  for (const s of [-0.765, 0.765]) vendingKiosk(atm.at({ x: s, z: 0.31, yaw: 0 }), 'MUFG')
  for (const x of [-1.512, 0, 1.512]) atm.block(x, 1.104, 0.317, 0.052, 2.174, 0.556, 0xb4b4ad)
  atm.stamp(plaque('ATM', '三菱UFJ銀行', crimson, 'white', 344, 119), 0, 2.874, 0.047, 1.551, 0.434)
}
