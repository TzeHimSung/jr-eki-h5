import { MeshBasicMaterial } from 'three'
import { contact, glow, label, steel } from '../../../core/art.ts'
import { downlight, plaque, print, type Shop, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { qbFront } from './midoLandingLayout.ts'

const maple = 0xf2d5af,
  enamel = 0xf7f6f2,
  alloy = 0xc4c7c5,
  rubber = 0x242627
const blue = '#112c51'
const film = new MeshBasicMaterial({ transparent: true, opacity: 0.46, depthWrite: false, toneMapped: false })

const upright = print(172, 912, (c, w) => {
  c.shadowColor = '#825022'
  c.shadowBlur = 12
  c.shadowOffsetY = 6
  for (const [i, letter] of Array.from('QBHOUSE').entries()) {
    const y = 62 + i * 121 + (i > 0 ? 19 : 0) + (i > 1 ? 32 : 0)
    label(c, letter, w / 2, y, 128, '#ffffff', 800, 'center', 145)
  }
})
const brand = [-1, 1].map((s) =>
  print(329, 173, (c, w) => {
    const x = s < 0 ? w - 1 : 1
    label(c, 'ヘアカット専門店', x, 29, 42, blue, 700, 'center')
    label(c, 'QB HOUSE', x, 106, 116, blue, 900, 'center', 626)
  }),
)
const hours = plaque('10:00～20:00', '営業時間', '#ffffff', blue, 293, 90)
const haircuts = plaque('ヘアカット専門店', '', '', '#161719', 753, 122)

// A static example of the middle wait band, not a live queue measurement.
function signal(b: Shop, h: number) {
  const x = 3.84,
    z = -0.291
  b.round(x, (h + 1.92) / 2, z, 0.143, h - 2.07, alloy, steel)
  b.round(x, 1.33, z, 0.175, 0.095, alloy, steel)
  b.round(x, 1.279, z, 0.142, 0.017, rubber)
  for (const [i, title] of ['15分以上', '5-10分', '0分'].entries()) {
    const y = 1.89 - i * 0.21,
      lit = i === 1
    b.round(x, y, z, 0.188, 0.194, lit ? 0xff920a : 0x919899, lit ? glow : steel)
    b.round(x, y + 0.105, z, 0.194, 0.017, alloy, steel)
    for (const n of [-3, -2, -1, 1, 2, 3])
      b.round(x, y + n * 0.027, z, 0.193, 0.007, lit ? 0xd56c0b : alloy, lit ? glow : steel)
    for (const angle of [-1.2, -0.6, 0.6, 1.2])
      b.block(
        x + 0.094 * Math.sin(angle),
        y,
        z + 0.094 * Math.cos(angle),
        0.006,
        0.19,
        0.007,
        lit ? 0xffce56 : enamel,
        lit ? glow : steel,
        angle,
      )
    b.block(4.094, y, z, 0.346, 0.027, 0.034, alloy, steel)
    b.block(4.31, y, -0.236, 0.585, 0.162, 0.109, alloy, steel)
    b.stamp(plaque(title, '', '#34414a', '#ffffff', 216, 57), 4.31, y, -0.178, 0.574, 0.15)
  }
}

function frontage(b: Shop, w: number, h: number, moving: Shop) {
  const door = qbFront.centre - qbFront.leaf / 2,
    span = (w - 3.54) / 4
  b.block(0.32, h / 2, -0.16, 0.616, h - 0.012, 0.268, maple, wood)
  b.stamp(upright, 0.32, h / 2, -0.016, 0.395, 2.122)
  b.block(0.32, 0.081, -0.146, 0.617, 0.118, 0.259, alloy, steel)
  b.block(w / 2, h - 0.087, -0.096, w - 0.044, 0.157, 0.111, enamel)
  b.block(w / 2, h - 0.168, -0.111, w - 0.073, 0.017, 0.069, alloy, steel)
  b.block(w / 2 + 0.271, 0.049, -0.097, w - 0.673, 0.086, 0.164, alloy, steel)
  b.block(w - 0.066, h / 2, -0.089, 0.098, h - 0.033, 0.132, enamel)

  function pane(x: number, width: number, top: number, p = b, z = -0.084) {
    p.block(x, top / 2 + 0.04, z, width, top - 0.08, 0.016, 0xc7e4ec, windowGlass)
    for (let i = 0; i < 9; i++)
      p.block(x, 0.4 + i * 0.1, z + 0.012, width, i === 0 || i === 8 ? 0.016 : 0.046, 0.003, 0xf8fbfd, film)
  }
  for (let i = 0; i < 4; i++) {
    const x = 3.43 + (i + 0.5) * span
    pane(x, span, h - 0.162)
    if (i === 0 || i === 2) b.block(x + span / 2, h / 2 - 0.04, -0.085, 0.022, h - 0.22, 0.046, alloy, steel)
  }
  const titleX = 3.43 + 2 * span
  b.block(titleX, 1.833, -0.068, span * 2 - 0.022, 0.512, 0.003, 0xfdfdf9, film)
  b.stamp(haircuts, titleX, 1.833, -0.05, Math.min(3.43, span * 2 - 0.18), 0.533)

  // Two leaves, their meeting seals, the track cover and a small presence sensor.
  b.block(door, (h + 2.08) / 2, -0.084, 2.798, h - 2.393, 0.016, 0xc7e4ec, windowGlass)
  b.block(door, 2.179, -0.106, 2.884, 0.129, 0.163, enamel)
  b.soft(door, 2.166, -0.036, 0.233, 0.069, 0.053, rubber)
  b.block(door + 0.074, 2.165, -0.007, 0.012, 0.013, 0.007, 0x4be177, glow)
  // A single travelling panel overlaps a fixed sidelight. Keep the
  // decals on their own panes, not floating in the open doorway.
  for (const [i, s] of [-1, 1].entries()) {
    const x = door + (s * qbFront.leaf) / 2,
      p = i === 0 ? b : moving,
      z = i === 0 ? -0.108 : -0.044
    pane(x, qbFront.leaf, 2.123, p, z)
    for (const u of [door + s * 0.034, door + s * qbFront.leaf]) p.block(u, 1.098, z, 0.059, 2.049, 0.053, enamel)
    p.block(x, 0.121, z, 1.38, 0.071, 0.048, enamel)
    const auto = plaque('自動', s < 0 ? '◀' : '▶', '#eff6f8', blue, 99, 61)
    p.stamp(auto, door + s * 0.22, 1.058, z + 0.019, 0.164, 0.104)
    p.block(x, 1.841, z + 0.028, 1.401, 0.525, 0.003, 0xffffff, film)
    p.stamp(brand[i], door + s * 0.461, 1.841, z + 0.036, 0.925, 0.48)
  }
  b.block(door, 1.099, -0.103, 0.013, 2.051, 0.045, rubber)
  moving.stamp(hours, door + 0.69, 1.396, -0.023, 0.61, 0.188)
  signal(b, h)
}

function ticketMachine(b: Shop) {
  contact(b, 0, 0.013, -0.171, 1.59, 1.205)
  b.block(0, 0.991, -0.284, 0.96, 1.93, 0.549, maple, wood)
  b.block(0, 0.105, -0.28, 0.977, 0.163, 0.563, 0x776150, steel)
  b.block(0, 0.873, 0.019, 0.708, 1.36, 0.072, enamel)
  b.stamp(plaque('券売機', 'TICKET', '#186da3', '#ffffff', 233, 72), 0, 1.43, 0.061, 0.54, 0.161)
  b.block(0, 1.205, 0.086, 0.523, 0.218, 0.087, alloy, steel)
  b.block(0, 1.224, 0.135, 0.338, 0.054, 0.027, rubber)
  b.block(0, 1.251, 0.154, 0.284, 0.009, 0.014, 0x85e69d, glow)
  b.soft(-0.14, 0.971, 0.089, 0.208, 0.198, 0.087, rubber)
  b.block(-0.14, 1.004, 0.135, 0.161, 0.082, 0.012, 0x55bde1, glow)
  b.block(0.116, 0.932, 0.068, 0.214, 0.122, 0.039, rubber)
  b.block(0.116, 0.865, 0.11, 0.223, 0.022, 0.118, alloy, steel)
  b.block(0, 0.516, 0.059, 0.643, 0.536, 0.016, 0xd9dedf)
  for (let i = 0; i < 5; i++) b.block(0, 0.33 + i * 0.023, 0.069, 0.408, 0.008, 0.009, 0x545451)
}

function bench(b: Shop) {
  b.block(0, 1.491, 0.026, 3.21, 1.596, 0.053, maple, wood)
  for (let i = -17; i <= 17; i++) b.block(i * 0.091, 1.491, 0.066, 0.066, 1.595, 0.035, 0xdcb889, wood)
  b.block(0, 2.288, 0.108, 3.226, 0.042, 0.165, maple, wood)
  b.block(0, 2.261, 0.158, 3.14, 0.014, 0.041, 0xffedcb, glow)
  b.light(0, 1.579, 0.097, 3.191, 1.359)
  b.block(0, 0.191, 0.283, 2.884, 0.338, 0.469, 0x745137, wood)
  b.block(0, 0.592, 0.072, 2.928, 0.521, 0.144, maple, wood)
  for (let i = -2; i <= 2; i++) {
    b.soft(i * qbFront.pitch, 0.415, 0.346, 0.575, 0.136, 0.481, 0x955132)
    b.soft(i * qbFront.pitch, 0.665, 0.175, 0.576, 0.378, 0.123, 0x87452d, undefined, 0, -0.094)
  }
}

// A printed reflection keeps all three mirrors on the shop atlas.
const mirror = print(242, 338, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h)
  for (const [i, color] of ['#74868b', '#bed0d2', '#94a5ae', '#dededa'].entries())
    g.addColorStop(i / 3, color)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#f6feff4f'
  c.rotate(0.49)
  for (const [x, width] of [
    [137, 53],
    [201, 11],
    [290, 25],
  ])
    c.fillRect(x, -150, width, 516)
})

function workstation(b: Shop, span: number, angle: number) {
  b.block(0, 0.093, 0.237, span - 0.033, 0.132, 0.186, 0x665649, wood)
  b.block(0, 1.099, 0.138, span - 0.045, 2.147, 0.272, maple, wood)
  b.block(0, 1.502, 0.288, 0.91, 1.204, 0.043, 0x7d7260, steel)
  b.stamp(mirror, 0, 1.5, 0.314, 0.836, 1.124)
  for (const s of [-1, 1]) {
    b.block(s * 0.46, 1.505, 0.312, 0.037, 1.187, 0.042, 0xfff4e2, glow)
    b.block(s * 0.52, 1.367, 0.299, 0.015, 0.226, 0.047, alloy, steel)
    b.block(s * 0.245, 0.484, 0.288, 0.478, 0.686, 0.073, 0xe1bd94, wood)
  }
  b.block(0, 0.866, 0.36, span - 0.027, 0.058, 0.489, enamel)
  b.block(0, 0.835, 0.572, span - 0.125, 0.011, 0.034, 0xffdda4, glow)
  for (let i = 0; i < 3; i++) {
    const x = -0.431 + 0.079 * i
    b.round(x, 0.976, 0.458, 0.065, 0.163, i === 1 ? 0x477c8a : enamel)
    b.round(x, 1.075, 0.458, 0.031, 0.037, rubber)
  }
  // Wall-mounted hair vacuum and the low loop of flexible hose.
  b.block(0.608, 1.551, 0.311, 0.127, 0.101, 0.072, alloy, steel)
  b.round(0.608, 1.494, 0.361, 0.079, 0.249, enamel)
  b.round(0.608, 1.634, 0.361, 0.109, 0.049, rubber)
  b.pipe(0.608, 1.373, 0.361, 0.586, 1.095, 0.391, 0.037, 0x69625d)
  b.pipe(0.586, 1.095, 0.391, 0.497, 0.997, 0.414, 0.037, 0x69625d)
  b.pipe(0.497, 0.997, 0.414, 0.397, 0.959, 0.452, 0.037, 0x69625d)
  b.pipe(0.397, 0.959, 0.452, 0.347, 0.892, 0.448, 0.037, 0x69625d)

  const chair = b.at({ x: 0, z: 1.29, yaw: angle })
  contact(chair, 0, 0.012, 0, 1.204, 1.244)
  chair.round(0, 0.067, 0, 0.621, 0.076, alloy, steel)
  chair.round(0, 0.26, 0, 0.154, 0.316, alloy, steel)
  chair.soft(0, 0.487, 0, 0.603, 0.166, 0.606, 0x433435)
  chair.soft(0, 0.785, 0.259, 0.588, 0.49, 0.164, 0x392f2e, undefined, 0, 0.115)
  chair.block(0, 1.022, 0.307, 0.099, 0.181, 0.042, alloy, steel)
  chair.soft(0, 1.133, 0.311, 0.323, 0.146, 0.158, 0x453532)
  for (const s of [-1, 1]) {
    chair.block(s * 0.312, 0.556, 0, 0.041, 0.27, 0.34, alloy, steel)
    chair.soft(s * 0.314, 0.71, 0, 0.107, 0.075, 0.471, 0x56403a)
    chair.pipe(s * 0.177, 0.429, -0.235, s * 0.177, 0.181, -0.511, 0.033, alloy, steel)
  }
  chair.block(0, 0.163, -0.53, 0.468, 0.037, 0.163, rubber)
}

export function qbHouse(b: Shop, width: number, depth: number, height: number, slider = b): void {
  const rear = -depth + 0.132,
    plank = (depth - 0.092) / 16
  b.block(0, 0.014, -depth / 2, width - 0.024, 0.021, depth - 0.081, 0x875e45, wood)
  for (let i = 0; i < 16; i++)
    b.block(
      0,
      0.026,
      -depth + 0.046 + (i + 0.5) * plank,
      width - 0.072,
      0.006,
      plank - 0.005,
      [0xd7b587, 0xe2bc90, 0xe5c198][i % 3],
      wood,
    )
  b.block(0, height - 0.05, -depth / 2, width - 0.022, 0.089, depth - 0.058, enamel)
  b.block(0, height / 2, -depth + 0.069, width - 0.039, height - 0.037, 0.121, enamel)
  for (const s of [-1, 1])
    b.block(s * (width / 2 - 0.065), height / 2, -depth / 2, 0.099, height - 0.047, depth - 0.073, enamel)
  for (let i = 0; i < 7; i++) downlight(b, (width * (i - 3)) / 7, height - 0.101, -0.74, 0.158)

  const left = b.at({ x: -width / 2, z: 0, yaw: 0 })
  frontage(left, width, height, slider.at({ x: -width / 2, z: 0, yaw: 0 }))
  ticketMachine(left.at({ x: qbFront.ticket, z: qbFront.machine, yaw: 0 }))
  left.block(
    0.948,
    1.164,
    (qbFront.machine - 0.581 + rear) / 2,
    1.598,
    2.282,
    qbFront.machine - 0.581 - rear,
    0xdcb789,
    wood,
  )
  left.block(0.441, 1.164, qbFront.machine - 0.298, 0.598, 2.28, 0.561, maple, wood)
  left.stamp(
    plaque('券売機', 'TICKET', '#263543', '#fcf7f0', 179, 86),
    0.442,
    1.454,
    qbFront.machine - 0.009,
    0.477,
    0.197,
  )
  bench(left.at({ x: qbFront.bench, z: rear, yaw: 0 }))
  const divider = qbFront.service + 0.064
  left.block(divider, 0.492, -depth / 2, 0.103, 0.942, depth - 0.375, maple, wood)
  left.block(divider, 1.257, -depth / 2, 0.027, 0.574, depth - 0.375, 0xcadddf, windowGlass)
  left.block(divider, 1.539, -depth / 2, 0.062, 0.045, depth - 0.359, alloy, steel)
  const span = (width - 5.55) / 3
  for (let i = 0; i < 3; i++) {
    const x = 5.25 + (i + 0.5) * span
    workstation(left.at({ x, z: rear, yaw: 0 }), span, [0.231, -0.127, -0.36][i])
    left.block(x, height - 0.113, rear + 0.871, span - 0.25, 0.039, 0.162, 0xfff5dc, glow)
  }
}
