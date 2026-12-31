import type { Group, Material } from 'three'
import { glass, glow, label, steel } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { automaticDoor } from '../../station/publicDoor.ts'
import { equipmentArt } from '../../station/publicEquipmentArt.ts'
import { diningFurniture } from '../../station/diningFurniture.ts'
import { exchangeKiosk } from '../../station/currencyExchange.ts'
import { cooler, snacks } from '../../station/jrKonbini.ts'
import { drawPictogram, signMaterial } from '../../signage/index.ts'
import { Shop, downlight, glaze, plaque, print, windowGlass, wood } from '../interiors/interiorArt.ts'
import { ekiEntrances, screens, type EkiServices, type Lobby } from './ekiMarchePublic.ts'

const charcoal = 0x332f2b,
  oak = 0xa57548,
  bronze = 0x755844,
  ivory = 0xf6efe1,
  amber = 0xffeaaf
const side = Math.PI / 2,
  west = -side

type Entrance = (typeof ekiEntrances)[number]
type PortalSign = (w: number, h: number, entry: Entrance) => Material

function directory(p: Shop, e: Entrance) {
  // Use the return wall, not the parked leaf. At 1 the other side
  // carries ACCEA's window; 3 has a narrow glazed bakery frontage.
  if (e.n === 3) return
  const x = (e.n === 1 ? 1 : -1) * (e.width / 2 + 0.48)
  const ink = '#453328'
  const face = signMaterial('eki-directory-' + e.n, 0.584, 1.03, (c, w, h) => {
    c.fillStyle = '#fff8ea'
    c.fillRect(0, 0, w, h)
    c.fillStyle = ink
    c.fillRect(0, 0, w, h * 0.176)
    label(c, 'EKI MARCHÉ OSAKA', w / 2, h * 0.062, w * 0.074, '#fffef2', 770, 'center', w * 0.9)
    label(c, '1F   フロアガイド', w / 2, h * 0.126, w * 0.066, '#ffdfac', 650, 'center')
    for (const row of ekiEntrances) {
      const y = h * (0.243 + (row.n - 1) * 0.113)
      c.fillStyle = row === e ? '#ac4934' : '#725849'
      c.fillRect(w * 0.06, y - w * 0.067, w * 0.134, w * 0.134)
      label(c, String(row.n), w * 0.127, y, w * 0.08, '#fffaf2', 740, 'center')
      label(c, row.to, w * 0.243, y, w * 0.067, ink, 650, 'left', w * 0.7)
    }
    label(c, '現在地   入口 ' + e.n, w / 2, h * 0.933, w * 0.077, '#a03627', 740, 'center')
  }, { pxPerMeter: 460, theme: 'oscLight', role: 'eki-directory', texts: ekiEntrances.map(row => row.to) })
  for (const h of [1.12, 1.92]) p.block(x, h, 0.068, 0.46, 0.045, 0.117, bronze, steel)
  p.block(x, 1.52, 0.137, 0.658, 1.108, 0.048, charcoal, steel)
  p.wall(x, 1.52, 0.176, 0.584, 1.03, 0, face)
  p.block(x, 2.061, 0.161, 0.616, 0.017, 0.036, amber, glow)
}

function mallDoors(b: Shop, header: PortalSign) {
  for (const f of screens) {
    const p = b.at(f),
      w = f.width
    if (!f.glass) {
      p.block(0, 1.869, 0, w, 3.707, 0.18, 0xa18a73, wood)
      p.block(0, 0.087, 0, w, 0.144, 0.195, charcoal, steel)
      continue
    }
    p.block(0, 1.915, 0, w, 3.736, 0.031, 0xbad6d5, windowGlass)
    const n = Math.ceil(w / 1.263)
    for (let i = 0; i <= n; i++) p.block((i / n - 0.5) * (w - 0.055), 1.917, 0, 0.052, 3.738, 0.147, bronze, steel)
    for (const y of [0.121, 1.079, 2.577, 3.711]) p.block(0, y, 0, w, 0.048, 0.133, bronze, steel)
  }
  for (const e of ekiEntrances) {
    const p = b.at(e),
      w = e.width,
      h = e.height,
      low = h <= 2.8
    const head = low ? 2.236 : 2.609
    const faceW = w - 0.213, faceH = low ? 0.346 : 0.681
    const y = low ? 2.489 : 3.094
    const sign = header(faceW, faceH, e)
    directory(p, e)
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 0.087)
      p.block(x, h / 2, 0, 0.162, h - 0.019, 0.21, charcoal, steel)
      p.block(x, head / 2, 0.129, 0.15, head - 0.032, 0.06, oak, wood)
      p.block(x - s * 0.054, head / 2, 0.168, 0.028, head - 0.106, 0.031, amber, glow)
      p.block(x, 0.108, 0.047, 0.177, 0.216, 0.28, bronze, steel)
      // Hinged leaves parked along the sides as at the southern BIO-RAL entrance.
      const leaf = p.at({ x: x - s * 0.012, z: 0, yaw: -s * side })
      leaf.block(0, 1.153, 0, 1.095, 2.21, 0.035, 0xabc9cf, glass)
      for (const v of [-1, 1]) {
        leaf.block(v * 0.546, 1.153, 0, 0.045, 2.242, 0.047, bronze, steel)
        leaf.block(0, 1.153 + v * 1.089, 0, 1.051, 0.065, 0.048, bronze, steel)
      }
      leaf.block(0, 1.039, 0, 1.071, 0.069, 0.06, bronze, steel)
      leaf.stamp(plaque(String(e.n), 'ENTRANCE', '#47292a', '#f0ebe4', 76, 104), 0.23, 1.478, 0.026, 0.239, 0.299)
      p.wall(0, y, s > 0 ? 0.456 : -0.161, faceW, faceH, s < 0 ? Math.PI : 0, sign)
    }
    p.block(0, (h + head) / 2, 0.119, w - 0.018, h - head, 0.526, charcoal, steel)
    p.block(0, y, 0.406, faceW + 0.081, faceH + 0.074, 0.069, bronze, steel)
    const n = Math.ceil(w / 0.096)
    for (let i = 0; i < n; i++) {
      const u = w * ((i + 0.5) / n - 0.5)
      p.block(u, head - 0.016, 0.218, 0.058, 0.042, 0.51, oak, wood)
      if (!low) p.block(u, h - 0.138, 0.392, 0.061, 0.235, 0.068, oak, wood)
    }
    p.block(0, head - 0.047, 0.392, w - 0.291, 0.027, 0.047, amber, glow)
    p.block(0, 0.035, 0, w - 0.215, 0.018, 0.344, 0xb7aba0, steel)
  }
}

const facilityLabels = {
  women: ['女性用お手洗い', 'Women', '#a2364f'],
  men: ['男性用お手洗い', 'Men', '#19527e'],
  smoking: ['喫煙室', 'Smoking room', '#5e625c'],
  powder: ['パウダールーム', 'Powder room', '#804c40'],
  nursing: ['授乳室', 'Nursing room', '#a54067'],
}
const mirror = print(195, 226, (c, w, h) => {
  c.fillStyle = '#edcdc2'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#382d27'
  c.beginPath()
  c.arc(w / 2, 100, 93, Math.PI, Math.PI * 2)
  c.lineTo(w - 4, h)
  c.lineTo(4, h)
  c.fill()
  c.fillStyle = '#d3ded9'
  c.beginPath()
  c.arc(w / 2, 101, 85, Math.PI, Math.PI * 2)
  c.lineTo(w - 12, h - 9)
  c.lineTo(12, h - 9)
  c.fill()
  c.fillStyle = '#b9ae9d'
  c.fillRect(23, 105, 149, 5)
  c.fillRect(140, 39, 5, 171)
  c.fillStyle = '#f4f3e4'
  c.fillRect(27, 134, 69, 74)
})

function vestibule(b: Shop, l: Lobby) {
  const { width: w, depth: d } = l.site
  const [title, en, color] = facilityLabels[l.kind],
    p = b.at(l.site),
    gap = l.door.w / 2
  p.block(0, 1.884, -d + 0.101, w - 0.022, 3.72, 0.183, ivory)
  p.block(0, 0.034, -d / 2, w - 0.095, 0.015, d - 0.122, 0xc3b4a5, glaze)
  p.block(0, 2.776, -d / 2, w - 0.077, 0.107, d - 0.021, ivory)
  downlight(p, 0, 2.679, -d / 2, 0.19)
  for (const s of [-1, 1]) {
    const u = s * (w / 2 - 0.105)
    p.block(u, 1.887, -d / 2, 0.181, 3.742, d - 0.04, 0xe3d8c5)
    p.block(u - s * 0.095, 0.117, -d / 2, 0.023, 0.173, d - 0.076, charcoal, steel)
    const jamb = w / 2 - gap
    p.block(s * (gap + jamb / 2), 1.886, -0.108, jamb - 0.011, 3.747, 0.171, oak, wood)
    for (let i = 0; i < 4; i++)
      p.block(s * (gap + (jamb * (i + 0.5)) / 4), 1.827, -0.012, 0.027, 3.561, 0.036, bronze, wood)
  }
  const cap = l.kind === 'smoking' ? 2.528 : 2.429
  p.block(0, (cap + 3.781) / 2, -0.095, w - 0.004, 3.781 - cap, 0.179, oak, wood)
  p.stamp(plaque(title, en, color, '#fff9f0', 376, 104), 0, 2.945, 0.008, w - 0.207, 0.527)
  if (l.kind === 'men' || l.kind === 'women') {
    const symbol = print(94, 113, (c, W, H) => {
      c.fillStyle = '#f3f3e9'
      c.fillRect(0, 0, W, H)
      drawPictogram(c, W / 2, H / 2, 78, l.kind === 'men' ? 'restroomM' : 'restroomF', color, '#f3f3e9')
    })
    p.stamp(symbol, -(gap + w / 2) / 2, 1.53, 0.014, 0.321, 0.398)
  }
  if (l.kind === 'powder') {
    diningFurniture(b, l.vanity, { top: 0xe9c27d, wood: oak, fabric: 0x896856 })
    for (const i of [-1, 0, 1]) {
      p.block(i * 0.674, 1.443, -d + 0.234, 0.657, 1.438, 0.07, 0xe2b2a2)
      p.stamp(mirror, i * 0.674, 1.452, -d + 0.273, 0.532, 0.619)
      p.block(i * 0.674, 0.884, -d + 0.283, 0.169, 0.071, 0.059, 0xf4f0d7, steel)
      for (const s of [-1, 1]) p.oval(i * 0.674 + s * 0.283, 1.627, -d + 0.323, 0.094, 0.105, 0.087, 0xffe6a9, glow)
    }
  } else if (l.privacy) {
    p.block(0, 1.329, -d + 0.216 + l.returnDepth / 2, w - 0.399, 2.605, l.returnDepth - 0.023, 0xeee5db)
    p.block(0, 1.423, -d + 0.207 + l.returnDepth, w - 0.441, 1.982, 0.016, 0xc7aa94, wood)
    p.stamp(plaque(title, en, color, '#fff8ef', 226, 105), 0, 1.614, -d + 0.227 + l.returnDepth, 1.008, 0.462)
    for (const s of [-1, 1])
      p.pipe(
        s * (w / 2 - 0.271),
        0.86,
        -d + 0.096 + l.returnDepth,
        s * (w / 2 - 0.271),
        0.86,
        -0.414,
        0.038,
        0xb4ada7,
        steel,
      )
  } else {
    p.block(0, 0.551, -d + 0.456, w - 0.476, 1.048, 0.473, 0x8b9090, steel)
    for (const x of [-0.74, 0, 0.74]) p.round(x, 1.094, -d + 0.485, 0.254, 0.027, 0x3b3835, steel)
    for (let i = 0; i < 9; i++) p.block(0, 2.026 + i * 0.054, -d + 0.238, w - 0.773, 0.026, 0.064, 0xb3b6ae, steel)
  }
}

function facilityDoors(b: Shop, pub: EkiServices) {
  const a = pub.accessible,
    p = b.at(a)
  p.block(0, 1.888, -a.depth / 2, a.width - 0.028, 3.745, a.depth - 0.013, oak, wood)
  p.block(0, 1.209, -0.003, a.width - 0.328, 2.384, 0.049, 0xb7bab8, steel)
  p.block(-0.778, 1.224, 0.028, 0.054, 0.671, 0.076, charcoal, steel)
  p.stamp(plaque('多目的トイレ', 'Accessible restroom', '#453f39'), 0, 2.818, 0.01, 2.03, 0.476)
  p.stamp(plaque('使用中止', 'OUT OF SERVICE', '#8b2925', '#ffffff', 245, 114), 0, 1.456, 0.026, 0.896, 0.424)
  b.block(-78.015, 1.881, -49.593, 3.192, 3.732, 0.252, 0xdcd2c0)
  b.block(-78.015, 2.985, -50.022, 3.203, 1.551, 0.636, oak, wood)
  for (const x of [-79.518, -76.493]) b.block(x, 1.191, -50.031, 0.128, 2.327, 0.616, 0xd7cab1)
  b.block(-78.56, 1.339, -50.123, 0.657, 0.951, 0.39, 0xc42527, steel)
  b.stamp(plaque('AED', 'Emergency', '#bd2420', '#ffffff', 196, 136), -78.56, 1.448, -50.331, 0.539, 0.431, Math.PI)
  b.stamp(plaque('AED    /    ATM', 'Eki Marché', '#533927'), -78.015, 2.731, -50.348, 2.541, 0.527, Math.PI)
  for (const l of pub.lobbies) vestibule(b, l)
}

const bands = [0x579bc4, 0xd89f3d, 0x859b5e, 0xcc5273, 0xef7041]
function vendors(b: Shop, service: EkiServices) {
  const { kiosk } = service
  const p = b.at(kiosk)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      const x = -1.866 + i * 0.554,
        y = 0.393 + j * 0.668
      p.block(x, y, -0.034, 0.537, 0.648, 0.831, 0xeae8dc)
      p.block(x, y + 0.085, 0.387, 0.472, 0.387, 0.03, bands[(i + j) % 5])
      p.block(x, y + 0.086, 0.415, 0.496, 0.417, 0.048, 0xc5e7ee, glass)
      for (let k = 0; k < 5; k++)
        p.oval(x + (k - 2) * 0.076, y - 0.046, 0.445, 0.072, 0.072, 0.058, bands[(i + k) % 5], glaze)
      p.block(x - 0.08, y - 0.217, 0.39, 0.245, 0.117, 0.05, 0x2e3032, steel)
      p.oval(x + 0.136, y - 0.189, 0.444, 0.126, 0.126, 0.062, 0xe3ddd3, steel)
    }
  p.block(1.433, 1.075, -0.017, 1.426, 2.093, 0.899, 0x222323, steel)
  p.stamp(plaque('冷凍自販機', 'Frozen food', '#1c1d20', '#fff4dc', 260, 69), 1.433, 1.951, 0.441, 1.209, 0.263)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      const x = 0.928 + i * 0.303,
        y = 1.636 - j * 0.252
      p.block(x, y, 0.443, 0.283, 0.229, 0.015, 0xffeac2, glow)
      p.block(x, y - 0.079, 0.455, 0.269, 0.039, 0.01, bands[(i + j) % 5])
      p.oval(x, y + 0.023, 0.461, 0.182, 0.117, 0.013, 0x724027)
      p.oval(x, y + 0.028, 0.466, 0.153, 0.096, 0.015, bands[(i + 1) % 5])
    }
  p.block(1.937, 1.432, 0.44, 0.258, 0.447, 0.031, 0xa8d8ec, glow)
  p.block(1.428, 0.431, 0.453, 1.126, 0.244, 0.047, 0x686665, steel)
}

function sevenInterior(b: Shop, pub: EkiServices) {
  const p = b.at({ x: -49.258, z: -25.329, yaw: west })
  for (let i = -2; i <= 2; i++) cooler(p, i * 1.678, 0, 1.654, 37 + i)
  for (const [i, s] of pub.shelves.entries()) {
    const shelf = b.at(s)
    snacks(shelf, 0, 0.319, 2.136, 4, 19 + i * 11)
    snacks(shelf.at({ x: 0, z: 0, yaw: Math.PI }), 0, 0.319, 2.136, 4, 17 + i * 13)
  }
  exchangeKiosk(b.at(pub.exchange))
}

export function publicServiceArt(group: Group, pub: EkiServices, header: PortalSign) {
  const shop = new Shop(group)
  mallDoors(shop, header)
  facilityDoors(shop, pub)
  vendors(shop, pub)
  sevenInterior(shop, pub)
  const close = shop.compile()
  const atm = equipmentArt(group, pub.devices)
  const door = pub.lobbies.find((l) => l.kind === 'smoking')!.door
  const open = automaticDoor(group, { ...door.leaf, trim: bronze, stripe: 0x677978 })
  return (p: Pos, time: number) => {
    open(p)
    atm(p)
    close.visible = Math.abs(p.y) < 7 && Math.hypot(p.x + 65, p.z + 5) < 83
    if (Math.abs(p.y) < 6 && Math.hypot(p.x - pub.exchange.x, p.z - pub.exchange.z) < 19)
      for (const tick of shop.ticks) tick(time)
  }
}
