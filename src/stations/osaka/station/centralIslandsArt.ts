import { Group, type Scene } from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { Shop, glaze, plaque, print, windowGlass, wood, type Print } from '../districts/interiors/interiorArt.ts'
import { alamode, eventFixtures, islandBounds, islandCeiling, tradeFaces } from './centralIslandsLayout.ts'

const pi = Math.PI,
  east = pi / 2,
  west = -east
const brass = 0xbd9c61,
  charcoal = 0x292428,
  pearl = 0xf6efe0,
  steelTrim = 0xa3aaad
const cocoa = 0x382218,
  oak = 0xa97548,
  bright = 0xffefbc,
  scarlet = 0xaf1f16
const smallTicket = plaque('大阪', '', '#faf2e6', '#9c442e', 94, 49)

function foliage(cool: boolean) {
  return print(1024, 144, (c, w, h) => {
    c.fillStyle = cool ? '#c8e8e0' : '#f2ead1'
    c.fillRect(0, 0, w, h)
    c.fillStyle = cool ? '#e6f3e9' : '#fff9df'
    for (const side of [-1, 1]) {
      const edge = side < 0 ? 0 : w
      for (let i = 0; i < 6; ++i) {
        for (let j = 0; j < 9; ++j) {
          const x = edge - side * (i * 43 + 12 + j * 9)
          const y = (i % 2 ? 1 : -1) * (j * 13 - 52) + h * 0.49
          c.beginPath()
          c.ellipse(x, y, 12, 3.4, 0.84 * (j % 2 ? -1 : 1), 0, 2 * pi)
          c.fill()
        }
      }
    }
  })
}

function crown(b: Shop, box: typeof islandBounds.north | typeof islandBounds.south, cool: boolean) {
  const width = box.x1 - box.x0,
    depth = box.z1 - box.z0
  const x = (box.x0 + box.x1) / 2,
    z = (box.z0 + box.z1) / 2
  const strip = foliage(cool)
  const name = cool
    ? print(600, 138, (c, w, h) => {
        label(c, 'EKIMARU', w / 2, h * 0.21, h * 0.243, '#263633', 710, 'center', w * 0.563)
        label(c, 'À LA MODE', w / 2, h * 0.672, h * 0.536, '#242929', 730, 'center', w * 0.954)
      })
    : plaque('Kiosk', '', '', '#ffffff', 434, 136)
  b.block(x, 3.234, z, width, 1.026, depth, 0x909285, steel)
  b.block(x, 3.791, z, width - 0.044, 2 * (islandCeiling.top - 3.791), depth - 0.044, 0xd6d6c9, steel)
  b.block(x, 2.676, z, width, 0.089, depth, 0xaba598, steel)
  for (const s of [-1, 1]) {
    for (const [u, v, w, angle] of [
      [x + (s * width) / 2, z, depth, s * east],
      [x, z + (s * depth) / 2, width, s === 1 ? 0 : pi],
    ]) {
      const side = b.at({ x: u, z: v, yaw: angle })
      side.stamp(strip, 0, 3.209, 0.011, w - 0.032, 0.938)
      side.block(0, 2.764, 0.019, w - 0.022, 0.035, 0.028, brass, steel)
      side.block(0, 3.694, 0.019, w - 0.022, 0.047, 0.037, steelTrim, steel)
      for (const f of [-0.25, 0.25]) side.block(w * f, 3.229, 0.019, 0.012, 0.884, 0.015, 0xc1bbae, steel)
      if (cool) {
        side.stamp(name, 0, 3.211, 0.056, Math.min(3, w * 0.678), 0.582)
      } else {
        const long = w > depth - 0.01
        side.block(0, 3.197, 0.039, 2.413, 0.742, 0.045, 0xadb4a1)
        side.stamp(name, 0, 3.202, 0.073, 2.31, 0.71)
        if (long) side.block(0, 2.708, 0.024, w - 0.034, 0.021, 0.031, 0xff978d, glow)
      }
      for (let i = 1; i <= Math.floor(w / 0.777); ++i) {
        const t = w * (i / (Math.floor(w / 0.777) + 1) - 0.5)
        side.round(t, 2.625, -0.25, 0.135, 0.02, charcoal, steel)
        side.round(t, 2.611, -0.25, 0.104, 0.019, bright, glow)
      }
    }
  }
}

// Reverse faces remain closed. Restrained dated artwork keeps the large
// passage-side panels legible from the public ticket hall across the aisle.
function winterPanel() {
  return print(402, 473, (c, w, h) => {
    c.fillStyle = '#f9edd9'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#31575a'
    c.fillRect(12, 12, w - 24, h - 24)
    label(c, 'シルバニアファミリー', w / 2, 66, 28, '#ffedbf', 740, 'center', w * 0.9)
    label(c, 'POP-UP PARK', w / 2, 122, 47, '#ffffff', 750, 'center', w * 0.91)
    for (let i = 0; i < 42; i++) {
      c.fillStyle = i % 5 ? '#fcf1d5' : '#ce8a41'
      const size = 2 + (i % 4)
      c.fillRect(27 + ((i * 73) % 347), 169 + ((i * 131) % 161), size, size)
    }
    c.fillStyle = '#ecb565'
    c.fillRect(78, 245, 238, 95)
    c.fillStyle = '#c04831'
    c.beginPath()
    c.moveTo(56, 245)
    c.lineTo(195, 167)
    c.lineTo(338, 245)
    c.fill()
    for (const x of [103, 246]) {
      c.fillStyle = '#fff7cb'
      c.fillRect(x, 266, 44, 37)
      c.fillStyle = '#7b5b3f'
      c.fillRect(x + 20, 266, 5, 37)
    }
    c.fillStyle = '#fff6da'
    c.fillRect(174, 272, 39, 68)
    c.fillRect(38, 340, 326, 7)
    label(c, '12.09   –   12.22', w / 2, 389, 37, '#fff6da', 750, 'center')
    label(c, 'OSAKA   2026', w / 2, 429, 20, '#f7d596', 610, 'center')
  })
}

function serviceSide(b: Shop, width: number, posters: [Print, Print][]) {
  for (let i = 0; i < Math.floor(width / 0.84); ++i) {
    const x = -width / 2 + 0.59 + i * 0.84
    b.block(x, 1.36, 0.006, 0.017, 2.484, 0.022, 0xa39c8b, steel)
  }
  b.block(0, 0.891, 0.013, width - 0.053, 0.061, 0.026, steelTrim, steel)
  for (const [i, pair] of posters.entries()) {
    const u = ((i - (posters.length - 1) / 2) * width) / posters.length
    b.block(u, 1.537, 0.023, 2.434, 1.51, 0.037, 0x6c6052, steel)
    b.block(u, 2.321, 0.053, 2.432, 0.031, 0.065, bright, glow)
    for (const [j, p] of pair.entries()) b.stamp(p, u + (j - 0.5) * 1.191, 1.539, 0.052, 1.159, 1.414)
  }
}

function showcaseArt(b: Shop, northEnd: boolean) {
  const notice = winterPanel()
  const display = print(324, 398, (c, w, h) => {
    c.fillStyle = '#e7daba'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#143b41'
    c.fillRect(0, 0, w, 106)
    label(c, 'わくわくくじ', w / 2, 39, 36, '#fdefda', 810, 'center')
    label(c, 'PRIZE DRAW', w / 2, 81, 21, '#ffffff', 760, 'center')
    for (let i = 0; i < 3; i++) {
      const y = 132 + i * 79,
        x = 23 + (i % 2) * 65
      c.fillStyle = ['#b4462b', '#2f6960', '#6e4534'][i]
      c.fillRect(x, y, 211, 65)
      label(c, 'ABC'[i], x + 45, y + 32, 47, '#ffe7bd', 840, 'center')
      c.fillStyle = '#fcfffa'
      c.fillRect(x + 88, y + 21, 101, 4)
      c.fillRect(x + 88, y + 38, 62, 4)
    }
  })
  const { north, south } = islandBounds
  if (northEnd) {
    serviceSide(b.at({ x: north.x1, z: alamode.z, yaw: east }), alamode.width, [[notice, display]])
    serviceSide(b.at({ x: (north.x0 + north.x1) / 2, z: north.z0, yaw: pi }), alamode.depth, [[display, notice]])
    return
  }
  const buns = print(294, 363, (c, w, h) => {
    c.fillStyle = '#bf2f22'
    c.fillRect(0, 0, w, h)
    label(c, '551', w / 2, h * 0.171, h * 0.218, '#fff', 800, 'center')
    label(c, 'HORAI', w / 2, h * 0.348, h * 0.101, '#fff4e2', 700, 'center')
    c.fillStyle = '#f5dfbc'
    c.fillRect(0, h * 0.46, w, h * 0.54)
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 59,
        y = 243 + s * 14
      c.fillStyle = '#fffcef'
      c.beginPath()
      c.ellipse(x, y, 63, 46, -s * 0.465, 0, 2 * pi)
      c.fill()
      for (let i = -2; i <= 2; i++) {
        c.strokeStyle = '#e9b18a'
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(x, y - 34)
        c.lineTo(x + i * 10, y - 21)
        c.stroke()
      }
    }
    label(c, 'チルド専門店', w / 2, h * 0.916, h * 0.086, '#9a281e', 750, 'center')
  })
  const rolls = print(294, 363, (c, w, h) => {
    c.fillStyle = '#4e311f'
    c.fillRect(0, 0, w, h)
    label(c, 'A-1 BAKERY', w / 2, h * 0.19, 43, '#ffdfa3', 760, 'center', w * 0.89)
    for (let i = -1; i <= 1; i++) {
      const x = w / 2 + i * 71,
        y = h * 0.547 + i * 9
      c.fillStyle = i === 0 ? '#eebd67' : '#ae612e'
      c.beginPath()
      c.ellipse(x, y, 34, 81, 0.382, 0, 2 * pi)
      c.fill()
      for (let j = -2; j <= 2; j++) {
        const u = x - j * 8,
          v = y + j * 22
        c.strokeStyle = '#ffe4a6'
        c.lineWidth = 5
        c.beginPath()
        c.moveTo(u - 17, v - 12)
        c.lineTo(u + 14, v + 9)
        c.stroke()
      }
    }
    label(c, 'OSAKA', w / 2, h * 0.89, 27, '#faeccd', 710, 'center')
  })
  serviceSide(b.at({ x: south.x1, z: (south.z0 + south.z1) / 2, yaw: east }), south.z1 - south.z0, [
    [buns, buns],
    [rolls, rolls],
  ])
}

function displayCart(b: Shop, width: number, depth: number, tiers: number, boxes: readonly Print[]) {
  for (const d of [-1, 1])
    for (const s of [-1, 1]) {
      const x = d * (width / 2 - 0.028),
        z = s * (depth / 2 - 0.027)
      b.pipe(x, 0.054, z, x, 1.046, z, 0.022, steelTrim, steel)
      b.block(x, 0.063, z, 0.043, 0.068, 0.039, charcoal, steel)
    }
  for (let i = 0; i < tiers; ++i) {
    const y = 0.17 + i * 0.39
    b.block(0, y, 0, width, 0.038, depth, 0xd49862, wood)
    b.block(0, y - 0.031, depth / 2 - 0.012, width - 0.065, 0.035, 0.03, steelTrim, steel)
    const items = Math.floor(width / 0.209)
    for (let j = 0; j < items; j++) {
      const x = width * ((j + 0.5) / items - 0.5)
      const t = 0.172 + ((i * 5 + j) % 4) * 0.037
      b.block(x, y + t / 2 + 0.021, 0.018, 0.183, t, 0.137, [0xbd5434, 0x629277, 0xdb9771, 0x58acc7][j % 4])
      b.stamp(boxes[(i + j) % boxes.length], x, y + t / 2 + 0.021, 0.091, 0.178, t * 0.928)
      b.stamp(boxes[(i + j) % boxes.length], x, y + t / 2 + 0.021, -0.055, 0.178, t * 0.928, pi)
    }
  }
}

function toyPackaging(color: string, roof: string) {
  return print(97, 99, (c, w, h) => {
    c.fillStyle = color
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#fff3db'
    c.fillRect(10, 11, w - 20, h - 26)
    c.fillStyle = roof
    c.beginPath()
    c.moveTo(16, 43)
    c.lineTo(48, 18)
    c.lineTo(81, 43)
    c.fill()
    c.fillStyle = '#dfbf8b'
    c.fillRect(23, 43, 50, 32)
    c.fillStyle = '#6b4d31'
    c.fillRect(31, 54, 11, 21)
    c.fillStyle = '#e8fcff'
    c.fillRect(51, 53, 14, 13)
  })
}

function eventShop(b: Shop) {
  const f = b.at(alamode)
  const { back, end, niche, spotlight, corner, wallShelves, photoFrame, display, stock, raffle } = eventFixtures
  f.block(0, 0.017, -alamode.depth / 2, alamode.width - 0.028, 0.023, alamode.depth - 0.025, 0xe6dfd1)
  for (const q of [back, end, corner]) {
    f.block(q.u, 1.331, q.v, q.w - 0.006, 2.611, q.d - 0.006, 0xc9c1ad)
    f.block(q.u, 0.118, q.v, q.w - 0.003, 0.165, q.d - 0.003, steelTrim, steel)
  }
  // The display bays alternate dates and a prize-draw notice, on a
  // single original screen texture driven exclusively by station time.
  const screen = b.screen(548, 301, 8, (c, frame) => {
    const day = frame % 2 === 0
    c.fillStyle = day ? '#195470' : '#843d38'
    c.fillRect(0, 0, 548, 301)
    c.strokeStyle = day ? '#ecdfab' : '#ffdda9'
    c.lineWidth = 4
    c.strokeRect(14, 14, 520, 273)
    label(c, 'シルバニアファミリー', 274, 78, 39, '#fff1de', 700, 'center', 488)
    label(c, day ? 'POP-UP PARK' : 'わくわくくじ', 274, 158, 57, '#ffe6a3', 860, 'center', 485)
    label(c, '2026.12.09   –   12.22', 274, 232, 31, '#ffffff', 700, 'center', 486)
  })
  screen.name = 'Ekimaru dates'
  const packs = [
    toyPackaging('#9a4729', '#bd4327'),
    toyPackaging('#47755d', '#668461'),
    toyPackaging('#bf8759', '#ab6439'),
    toyPackaging('#6c8793', '#327992'),
  ]

  const face = niche.v + niche.d / 2
  f.block(niche.u + 0.283, 1.331, niche.v, niche.w - 0.578, 2.601, niche.d - 0.014, 0xcebead)
  f.block(niche.u - 0.694, 1.332, niche.v - 0.159, 0.564, 2.599, niche.d - 0.332, 0xcebead)
  f.block(niche.u, 1.825, face, 1.312, 0.779, 0.087, charcoal, steel)
  f.wall(niche.u, 1.825, face + 0.052, 1.239, 0.711, 0, screen)
  f.block(niche.u + 0.261, 0.846, face, niche.w - 0.584, 0.069, 0.161, oak, wood)
  f.round(-3.716, 0.224, -0.162, 0.265, 0.409, pearl, glaze)
  for (let i = 0; i < 9; ++i) {
    const u = -3.716 + 0.154 * Math.cos(i * 2.14)
    const v = -0.162 + 0.086 * Math.sin(i * 2.14)
    const y = 0.635 + 0.054 * i
    f.pipe(-3.716, 0.416, -0.161, u, y, v, 0.011, 0x625631)
    f.oval(u, y, v, 0.169, 0.114, 0.121, i % 2 ? 0x709541 : 0x396836, undefined, i * 0.67)
  }
  for (const x of [-0.221, 0.069, 0.362, 0.698]) {
    f.block(niche.u + x, 0.94, face + 0.018, 0.106, 0.126, 0.094, 0xae784e)
    f.round(niche.u + x, 1.052, face + 0.011, 0.067, 0.107, 0xeaebe3, glaze)
  }

  const showcase = f.at({ x: spotlight.u, z: spotlight.v + spotlight.d / 2, yaw: 0 })
  showcase.block(0, 1.313, -0.437, spotlight.w, 2.625, 0.361, 0xd9d4c4)
  for (const s of [-1, 1]) showcase.block(s * 0.602, 1.327, -0.138, 0.061, 2.594, 0.308, 0xece7d9, steel)
  showcase.block(0, 0.19, -0.171, 1.15, 0.305, 0.294, 0xebe9d3)
  showcase.block(0, 0.067, -0.012, 1.12, 0.069, 0.044, bright, glow)
  showcase.block(0, 1.874, -0.132, 1.165, 0.937, 0.196, 0xbdbcb3, steel)
  showcase.wall(0, 1.851, -0.022, 1.057, 0.579, 0, screen)
  showcase.block(0, 0.864, -0.007, 1.147, 1.019, 0.024, 0xe2e8d4, windowGlass)
  for (let j = 0; j < 2; ++j) {
    const y = 0.349 + 0.492 * j
    showcase.block(0, y, -0.132, 1.154, 0.019, 0.241, brass, steel)
    showcase.block(0, y + 0.464, -0.179, 1.116, 0.016, 0.073, bright, glow)
    for (let i = 0; i < 3; ++i) {
      const x = (i - 1) * 0.314
      showcase.block(x, y + 0.176, -0.141, 0.26, 0.326, 0.145, oak)
      showcase.stamp(packs[(i + 2 * j) % 4], x, y + 0.176, -0.061, 0.252, 0.317)
    }
  }
  const shelves = f.at({ x: wallShelves.u, z: wallShelves.v, yaw: east })
  for (let j = 0; j < 4; ++j) {
    const y = 0.366 + 0.464 * j
    shelves.block(0, y, 0, wallShelves.d - 0.079, 0.046, wallShelves.w - 0.014, 0xb5824f, wood)
    for (let i = 0; i < 7; ++i) {
      const x = (i - 3) * 0.349
      shelves.block(x, y + 0.158, 0.072, 0.284, 0.271, 0.195, oak)
      shelves.stamp(packs[(i + j) % 4], x, y + 0.158, 0.175, 0.273, 0.262)
    }
  }
  displayCart(f.at({ x: display.u, z: display.v, yaw: east }), display.d, display.w, 3, packs)

  const photo = f.at({ x: photoFrame.u, z: photoFrame.v, yaw: 0 })
  photo.block(0, 1.178, -0.091, photoFrame.w, 2.337, 0.139, 0xb2dcd6)
  photo.block(0, 0.876, -0.006, 1.601, 1.672, 0.065, 0xf4d79d, wood)
  for (const s of [-1, 1]) {
    photo.block(s * 0.441, 1.942, 0.066, 1.071, 0.136, 0.163, 0xa34129, wood, 0, 0, -s * 0.514)
    photo.block(s * 0.562, 1.046, 0.039, 0.352, 0.428, 0.057, 0x587072)
    photo.block(s * 0.562, 1.046, 0.082, 0.363, 0.035, 0.022, pearl)
    photo.block(s * 0.562, 1.046, 0.088, 0.036, 0.433, 0.023, pearl)
    for (let j = 0; j < 4; ++j) photo.block(s * (0.775 + j * 0.157), 0.307, 0.126, 0.104, 0.553, 0.042, pearl)
    photo.block(s * 1.007, 0.388, 0.154, 0.584, 0.069, 0.015, pearl)
  }
  photo.block(0, 0.657, 0.084, 0.519, 1.254, 0.082, 0x487464, wood)
  photo.oval(0.16, 0.614, 0.128, 0.061, 0.061, 0.056, brass, steel)
  photo.stamp(plaque('PHOTO SPOT', '', '#984030', '#fff7ee', 276, 62), 0, 1.484, 0.076, 0.85, 0.2)

  const shop = f.at({ x: stock.u, z: stock.v + stock.d / 2, yaw: 0 })
  shop.block(0, 0.502, -0.25, stock.w - 0.048, 0.966, 0.495, 0xa56f44, wood)
  shop.block(0, 1.003, -0.279, stock.w, 0.058, 0.587, 0xd0a772, wood)
  shop.block(-1.712, 1.328, -0.996, 0.151, 2.56, 0.976, 0xc5af95)
  shop.block(1.716, 1.328, -0.996, 0.151, 2.56, 0.976, 0xc5af95)
  for (let j = 0; j < 6; ++j)
    shop.block(0, 0.142 + j * 0.143, 0.004, stock.w - 0.056, 0.129, 0.012, j % 2 ? 0x81512f : 0x96613b, wood)
  shop.block(-0.846, 1.161, -0.143, 0.427, 0.256, 0.066, charcoal, steel, 0, 0.109)
  shop.block(-0.847, 1.161, -0.096, 0.378, 0.212, 0.011, 0x36434d, glow, 0, 0.109)
  shop.block(-0.549, 1.072, -0.172, 0.253, 0.082, 0.117, 0x37332f)
  shop.stamp(plaque('わくわくくじ', 'PRIZE DRAW', '#a13927', '#ffeacf', 352, 125), 0, 0.674, 0.016, 1.552, 0.529)
  displayCart(f.at({ x: raffle.u, z: raffle.v, yaw: 0 }), raffle.w - 0.042, raffle.d, 3, packs)
  for (let i = 0; i < 16; i++)
    f.block(0.688 + i * 0.119, 1.359, -3.879 + (i % 2) * 0.026, 0.123, 2.487, 0.039, 0xd1bcaa, undefined, i % 2 ? 0.169 : -0.169)
  for (let j = 0; j < 3; j++) {
    const y = 1.13 + j * 0.42
    f.block(3.195, y, -3.789, 1.387, 0.036, 0.258, oak, wood)
    for (let k = 0; k < 4; k++) {
      const u = 2.772 + k * 0.276
      f.block(u, y + 0.146, -3.763, 0.213, 0.242, 0.192, 0xc1a46c)
      f.stamp(packs[(j + 2 * k) % 4], u, y + 0.146, -3.661, 0.206, 0.229)
    }
  }
}

function bakery(b: Shop) {
  const { bread, sandwiches } = tradeFaces
  const front = b.at(bread)
  const w = bread.width
  front.block(0, 0.311, -0.457, w, 0.592, 0.897, cocoa, wood)
  for (const s of [-1, 1]) {
    front.block(s * (w / 2 + 0.12), 1.3, -0.376, 0.193, 2.59, 0.734, 0xa49887, steel)
    for (let j = 0; j < 2; j++) {
      front.block(s * 0.63, 0.197 + 0.231 * j, -0.008, 1.188, 0.193, 0.048, brass, steel)
      front.block(s * 0.63, 0.197 + 0.231 * j, 0.022, 1.131, 0.147, 0.022, cocoa, wood)
    }
  }
  front.block(0, 1.313, -1.954, w, 2.578, 0.115, cocoa, wood)
  front.block(0, 2.332, -0.702, w, 0.588, 1.259, cocoa, wood)
  front.stamp(plaque('A-1 BAKERY', '', '', '#efd79b', 494, 106), 0, 2.331, -0.059, 2.023, 0.441)
  const toast = print(290, 114, (c, w, h) => {
    c.fillStyle = '#deb978'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 5; j++) {
      const x = w * (0.104 + j * 0.196)
      c.fillStyle = j % 2 ? '#97542f' : '#b56637'
      c.beginPath()
      c.ellipse(x, h * 0.508, 31, 44, 0.45, 0, 2 * pi)
      c.fill()
      c.strokeStyle = '#ffce88'
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(x - 17, h * 0.432)
      c.lineTo(x + 15, h * 0.562)
      c.stroke()
    }
  })
  for (const s of [-1, 1]) front.stamp(toast, s * 1.514, 2.344, -0.061, 0.931, 0.364)
  const stand = front.at({ x: 0.105, z: 0, yaw: 0 })
  for (let j = 0; j < 3; j++) {
    const y = 0.608 + j * 0.244,
      z = -0.127 - j * 0.19
    stand.block(0, y, z, 2.437, 0.046, 0.379, 0xb28555, wood)
    stand.block(0, y - 0.063, z - 0.148, 2.433, 0.098, 0.03, cocoa, wood)
    for (let i = 0; i < 10; i++) {
      const x = (i - 4.5) * 0.232
      if ((j + i) % 3) {
        stand.oval(x, y + 0.097, z, 0.206, 0.159, 0.287, j === 2 ? 0xc4742a : 0xd89538, glaze, 0.218)
        stand.oval(x, y + 0.168, z - 0.039, 0.117, 0.024, 0.091, 0xf3cc7d)
      } else {
        stand.soft(x, y + 0.084, z, 0.176, 0.128, 0.172, 0xa35a22, glaze)
        stand.soft(x, y + 0.156, z, 0.187, 0.057, 0.173, 0xde9747)
      }
      if (i % 2 === 0) stand.stamp(smallTicket, x + 0.073, y - 0.004, z + 0.201, 0.159, 0.069)
    }
  }
  stand.block(0, 0.911, -0.159, 2.503, 0.879, 0.018, 0xd7e8e6, windowGlass, 0, -0.428)
  stand.block(0, 1.337, -0.613, 2.484, 0.051, 0.512, cocoa, wood)
  stand.block(0, 1.302, -0.394, 2.409, 0.014, 0.057, bright, glow)
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.322
    stand.soft(x, 1.492, -0.562, 0.26, 0.244, 0.255, 0xd08a35)
    stand.block(x, 1.512, -0.562, 0.272, 0.279, 0.283, 0xe7e4d8, windowGlass)
    stand.stamp(smallTicket, x, 1.431, -0.412, 0.161, 0.073)
  }
  front.block(-1.496, 1.176, -0.602, 0.531, 0.922, 0.421, 0x2e2724)
  front.block(-1.49, 1.651, -0.433, 0.437, 0.246, 0.067, 0x363d43, steel, 0, 0.36)
  front.block(-1.896, 0.921, -0.375, 0.378, 0.763, 0.611, cocoa)
  front.block(1.868, 1.021, -0.391, 0.649, 1.983, 0.675, 0x1c1a1b, steel)
  for (let j = 0; j < 4; j++) {
    const y = 0.672 + j * 0.304
    front.block(1.875, y, -0.067, 0.584, 0.027, 0.254, steelTrim, steel)
    for (let i = 0; i < 4; i++)
      front.round(1.674 + i * 0.136, y + 0.118, -0.031, 0.084, 0.214, [0xe7c98a, 0xe56c54, 0x96bfbf, 0x9cad7d][i], glaze)
  }
  front.block(1.871, 1.287, 0.048, 0.59, 1.42, 0.017, 0xd7e4fa, windowGlass)
  front.block(1.871, 1.955, 0.066, 0.606, 0.035, 0.029, 0xfff7e3, glow)

  const cold = b.at(sandwiches).at({ x: 0, z: -0.114, yaw: 0 })
  const d = sandwiches.width
  cold.block(0, 1.328, -1.146, d, 2.573, 0.132, cocoa, wood)
  cold.block(0, 2.321, -0.514, d, 0.578, 1.018, cocoa, wood)
  cold.stamp(plaque('A-1 BAKERY', '', '', '#ffdb9f', 456, 113), 0, 2.298, 0.018, 1.801, 0.435)
  cold.block(0, 0.312, -0.362, d, 0.532, 0.691, cocoa, wood)
  for (let j = 0; j < 3; j++) {
    const y = 0.641 + j * 0.239,
      z = -0.238 - j * 0.112
    cold.block(0, y, z, d - 0.157, 0.042, 0.458, 0xd6d6cd, steel)
    cold.block(0, y + 0.031, z + 0.214, d - 0.173, 0.018, 0.027, 0xfffaca, glow)
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * 0.343
      cold.soft(x, y + 0.106, z, 0.281, 0.143, 0.216, 0xeecc90)
      cold.block(x, y + 0.098, z + 0.114, 0.257, 0.047, 0.021, i % 2 ? 0x78914b : 0xc15b44)
      cold.stamp(smallTicket, x, y - 0.028, z + 0.247, 0.162, 0.071)
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * pi) / 12
    cold.block(0, 0.763 + 0.726 * Math.sin(a), -0.52 + 0.623 * Math.cos(a), d - 0.036, 0.194, 0.024, 0xe1efee, windowGlass, 0, -a)
    for (const dir of [-1, 1])
      cold.block(
        dir * (d / 2 - 0.058),
        0.763 + 0.726 * Math.sin(a),
        -0.52 + 0.623 * Math.cos(a),
        0.061,
        0.201,
        0.047,
        steelTrim,
        steel,
        0,
        -a,
      )
  }
}

function chilledCounter(b: Shop) {
  const c = b.at(tradeFaces.chilled).at({ x: 0, z: -0.186, yaw: 0 })
  const { width } = tradeFaces.chilled
  const right = width / 2
  c.block(0, 0.492, -0.391, width, 0.964, 0.66, 0xe4dcca, steel)
  c.block(0, 0.988, -0.382, width, 0.061, 0.727, pearl, glaze)
  c.block(0, 0.098, -0.379, width - 0.033, 0.127, 0.761, 0x38322b, steel)
  c.block(0, 2.41, -0.536, width, 0.413, 1.055, scarlet, glaze)
  c.block(0, 1.354, -2.104, width, 2.477, 0.108, 0xe3decc)
  for (const s of [-1, 1]) {
    c.block((right - 0.21) * s, 1.353, -0.357, 0.408, 2.501, 0.772, scarlet, glaze)
    c.round(s * 1.528, 2.191, -0.303, 0.131, 0.021, bright, glow)
    const cx = s * 0.881
    c.block(cx, 0.818, -0.029, 1.128, 0.424, 0.113, 0x943821, steel)
    c.block(cx, 0.602, 0.062, 1.169, 0.022, 0.235, pearl, glaze)
    c.block(cx, 0.819, 0.193, 1.167, 0.437, 0.023, 0xdbe4da, windowGlass)
    c.block(cx, 1.061, 0.061, 1.146, 0.021, 0.277, bright, glow)
    for (const side of [-1, 1]) c.block(cx + side * 0.579, 0.828, 0.097, 0.022, 0.458, 0.187, steelTrim, steel)
    for (let i = 0; i < 4; i++) {
      const x = cx + (i - 1.5) * 0.264
      c.block(x, 0.659, 0.102, 0.233, 0.079, 0.125, 0xb32417)
      c.oval(x, 0.769, 0.094, 0.202, 0.151, 0.157, pearl)
      for (let j = -1; j <= 1; j++)
        c.oval(x + j * 0.032, 0.84 - j * j * 0.004, 0.092, 0.036, 0.033, 0.087, 0xf4ddba, undefined, -j * 0.45)
      c.stamp(smallTicket, x, 0.664, 0.174, 0.13, 0.044)
    }
    c.block(s * 1.676, 1.118, -0.23, 0.317, 0.183, 0.149, charcoal, steel)
    c.block(s * 1.676, 1.138, -0.137, 0.257, 0.088, 0.041, 0xa6caba, glow)
  }

  const logo = plaque('551', 'HORAI', '#fff8f2', '#a6271e', 256, 182)
  c.block(0, 2.403, 0.053, 0.672, 0.452, 0.11, steelTrim, steel)
  c.stamp(logo, 0, 2.403, 0.115, 0.626, 0.421)
  c.stamp(plaque('チルド（冷蔵）専門店', 'CHILLED ONLY', '#f6efe3', '#332628', 370, 160), -1.695, 0.433, -0.039, 0.737, 0.272)
  c.stamp(logo, 0, 0.483, -0.041, 0.542, 0.384)
  for (let i = 0; i < 4; ++i) {
    const x = (i - 1.5) * 0.814
    c.block(x, 1.23, -1.957, 0.79, 1.907, 0.378, steelTrim, steel)
    c.block(x, 1.23, -1.756, 0.704, 1.68, 0.124, 0x252426)
    for (let j = 0; j < 4; ++j) {
      const y = 0.646 + j * 0.353
      c.block(x, y, -1.649, 0.683, 0.027, 0.149, steelTrim, steel)
      for (const dx of [-0.154, 0.154]) {
        c.block(x + dx, y + 0.135, -1.682, 0.292, 0.231, 0.144, scarlet)
        c.stamp(plaque551, x + dx, y + 0.146, -1.606, 0.146, 0.081)
      }
    }
    c.block(x, 1.23, -1.575, 0.694, 1.672, 0.016, 0xbac7c5, windowGlass)
    c.block(x + 0.274, 1.108, -1.534, 0.022, 0.485, 0.051, steelTrim, steel)
  }
}

const plaque551 = plaque('551', '', '#b9281d', '#fffdf0', 80, 49)

function vending(b: Shop) {
  const v = b.at(tradeFaces.drinks).at({ x: 0, z: -0.143, yaw: 0 })
  const w = tradeFaces.drinks.width
  v.block(0, 1.149, -0.374, w, 2.285, 0.736, 0xe2dbcc, steel)
  v.block(0, 1.031, -0.028, w - 0.165, 1.967, 0.089, 0x92948e, steel)
  v.block(0, 1.471, 0.008, 1.413, 1.008, 0.078, 0xeff8f1, glow)
  v.stamp(plaque('DRINK', '', '', '#332618', 254, 60), 0, 2.164, 0.01, 0.795, 0.201)
  for (let j = 0; j < 3; j++) {
    const y = 1.022 + j * 0.318
    v.block(0, y, 0.079, 1.4, 0.029, 0.104, steelTrim, steel)
    for (let i = 0; i < 11; i++) {
      const x = 0.121 * (i - 5)
      const color = [0xd53a31, 0x1775bb, 0x388f75, 0xe9c458, 0xc9d2e8, 0xb6713d][(i + 3 * j) % 6]
      v.round(x, y + 0.131, 0.075, 0.099, 0.214, color, glaze)
      v.round(x, y + 0.247, 0.077, 0.063, 0.027, steelTrim, steel)
      v.block(x, y - 0.016, 0.134, 0.061, 0.017, 0.017, j === 0 ? 0xd42f28 : 0x1f8dd5, glow)
    }
  }
  v.block(0, 1.462, 0.144, 1.386, 0.996, 0.014, 0x95aab3, windowGlass)
  v.block(-0.092, 0.321, 0.034, 1.043, 0.261, 0.108, charcoal)
  v.block(-0.092, 0.401, 0.085, 0.9, 0.107, 0.028, steelTrim, steel)
  v.block(0.465, 0.693, 0.031, 0.394, 0.342, 0.147, 0x343638, steel)
  v.wall(
    0.475,
    0.691,
    0.114,
    0.312,
    0.217,
    0,
    v.screen(162, 110, 6, (c, frame) => {
      c.fillStyle = frame % 2 ? '#0b6288' : '#10576d'
      c.fillRect(0, 0, 162, 110)
      label(c, frame % 2 ? 'ICOCA' : 'IC CARD', 81, 45, 38, '#f8fff4', 730, 'center', 151)
      c.fillStyle = '#64d2cf'
      c.fillRect(12, 83, 138, 9)
    }),
  )
}

function foodIsland(b: Shop) {
  const { south } = islandBounds
  const x = (south.x0 + south.x1) / 2,
    z = (south.z0 + south.z1) / 2
  const w = south.x1 - south.x0,
    d = south.z1 - south.z0
  b.block(x, 0.058, z, w - 0.031, 0.081, d - 0.036, 0x544e46, steel)
  b.block(south.x1 - 0.116, 1.341, z, 0.201, 2.55, d - 0.042, 0x9f9b8f, steel)
  b.block(x, 1.337, 24.794, w - 0.022, 2.573, 0.449, 0x988873, steel)
  b.block(x, 1.326, 29.755, w - 0.029, 2.578, 0.236, 0xc0bba8)
  for (const s of [-1, 1]) {
    const edge = s < 0 ? south.x0 : south.x1
    const stop = tradeFaces.drinks.x + (s * tradeFaces.drinks.width) / 2
    b.block((edge + stop) / 2, 1.326, 29.954, Math.abs(edge - stop) - 0.023, 2.579, 0.244, 0xc0bba8)
  }
  const silk = plaque('551', 'HORAI', '#a21919', '#fff2e6', 308, 225)
  b.stamp(silk, -3.781, 1.69, 30.102, 1.468, 1.093)
  for (const [u, v] of [
    [south.x0 + 0.198, south.z0 + 0.196],
    [south.x0 + 0.196, 24.853],
    [south.x1 - 0.164, south.z0 + 0.225],
    [south.x0 + 0.146, south.z1 - 0.124],
  ]) {
    b.block(u, 1.321, v, 0.326, 2.585, 0.361, 0xa6a093, steel)
  }
  bakery(b)
  chilledCounter(b)
  vending(b)
}

export function centralIslandsArt(scene: Scene) {
  const displays = [islandBounds.north, islandBounds.south].map((box, i) => {
    const parent = new Group()
    parent.name = i === 0 ? 'Central pop-up pavilion' : 'Central A-1 / 551 kiosk'
    scene.add(parent)
    const b = new Shop(parent)
    crown(b, box, i === 0)
    showcaseArt(b, i === 0)
    if (i === 0) eventShop(b)
    else foodIsland(b)
    const detail = b.compile()
    return (p: Pos, time: number) => {
      const d = Math.hypot(p.x - (box.x0 + box.x1) / 2, p.z - (box.z0 + box.z1) / 2)
      parent.visible = Math.abs(p.y) < 9 && d < 129
      detail.visible = d < 43
      if (parent.visible) for (const tick of b.ticks) tick(time)
    }
  })
  return (p: Pos, time: number) => {
    for (const update of displays) update(p, time)
  }
}
