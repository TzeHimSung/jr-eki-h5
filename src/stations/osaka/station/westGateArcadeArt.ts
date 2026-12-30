import { TorusGeometry, type Group } from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import { type Pos, type Rect } from '../../../core/world.ts'
import {
  downlight,
  glaze,
  plaque,
  print,
  Shop,
  side,
  terminal,
  windowGlass,
  wood,
} from '../districts/interiors/interiorArt.ts'
import { diningFurniture } from './diningFurniture.ts'
import { cooler, heartMark, snacks, sevenStripe } from './jrKonbini.ts'
import { automaticDoor } from './publicDoor.ts'
import { equipmentArt } from './publicEquipmentArt.ts'
import { umestLayout as plan, umestTenants, westFareRuns } from './westGateLayout.ts'

const pi = Math.PI
const dark = 0x312624,
  charcoal = 0x2b2b2e,
  cream = 0xf4ead4,
  oak = 0xd2a067,
  timber = 0x834a32
const black = 0x161719,
  ice = 0xc5e0e3
const walnut = 0x613722,
  brass = 0xb29353,
  vermilion = 0xb3291f,
  steelGrey = 0x9c9d9b,
  leaf = 0x146845
const pair = [-1, 1] as const
const hoop = new TorusGeometry(0.376, 0.124, 7, 18)
const pay = plaque('お会計', 'CHECKOUT', '#272820', '#f9ebc7', 187, 104)
const hotMenu = print(281, 369, (c, w, h) => {
  c.fillStyle = '#fbf2db'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#8e1f24'
  c.fillRect(0, 0, w, 54)
  label(c, 'おすすめ', w / 2, 28, 33, '#fce7bf', 730, 'center')
  for (const [i, title] of ['串かつ', '牛肉', '海老', 'れんこん'].entries()) {
    const x = 20 + (i % 2) * 130,
      y = 64 + Math.floor(i / 2) * 152
    c.fillStyle = '#63321c'
    c.fillRect(x, y, 111, 100)
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#f3ebd7'
      c.fillRect(x + 19 + j * 23, y + 36, 3, 57)
      c.fillStyle = ['#ca8f2f', '#dea849', '#d78036', '#cda455'][j]
      c.fillRect(x + 11 + j * 23, y + 15, 19, 43 + j * 3)
    }
    label(c, title, x + 56, y + 122, 25, '#492e1d', 620, 'center', 106)
  }
})
const beverage = print(280, 387, (c, w, h) => {
  c.fillStyle = '#15352d'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c79949'
  c.lineWidth = 9
  c.strokeRect(7, 7, w - 14, h - 14)
  label(c, 'HUB', w / 2, 63, 67, '#f0d697', 720, 'center', 209)
  for (let i = -1; i <= 1; i++) {
    c.fillStyle = ['#984926', '#d4a434', '#eed28a'][i + 1]
    c.fillRect(111 + i * 62, 142, 58, 137)
    c.fillStyle = '#faf7e0'
    c.fillRect(111 + i * 62, 129, 58, 29)
  }
  label(c, 'BRITISH PUB', w / 2, 331, 30, '#f5daae', 620, 'center', 217)
})
const beef = plaque('焼肉・塩焼', '北新地    さつま', '#f5eadd', '#8e291c', 282, 154)
const pubCard = plaque('HUB', 'BRITISH PUB', '#123f34', '#e5cc94', 279, 164)
const takoyaki = print(272, 186, (c, w, h) => {
  c.fillStyle = '#efe4ce'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#4c2c26'
  c.beginPath()
  c.ellipse(w / 2, 78, 112, 62, 0, 0, Math.PI * 2)
  c.fill()
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4; i++) {
      const x = 65 + 46 * i + (j % 2) * 8,
        y = 45 + j * 33
      c.fillStyle = (i + j) % 3 ? '#cb8742' : '#df9c48'
      c.beginPath()
      c.ellipse(x, y, 21, 18, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#743c23'
      c.fillRect(x - 13, y - 6, 24, 5)
      c.fillStyle = '#6b7728'
      c.fillRect(x - 6, y + 3, 7, 4)
      c.fillRect(x + 3, y - 9, 8, 3)
    }
  label(c, 'たこ家道頓堀くくる', w / 2, 161, 22, '#8c211e', 720, 'center', 237)
})
const outerMenu = print(188, 242, (c, w, h) => {
  c.fillStyle = '#faf7eb'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#187651'
  c.fillRect(0, 0, w, 35)
  label(c, 'Heart-in', 94, 18, 23, '#fff', 720, 'center')
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#493e31', '#4c774a', '#764635'][i]
    c.fillRect(20 + 51 * i, 109, 46, 51)
    c.fillStyle = '#e0a457'
    c.fillRect(22 + 51 * i, 85, 42, 24)
    c.fillStyle = '#222728'
    c.fillRect(18 + 51 * i, 73, 50, 12)
  }
  label(c, 'SEVEN CAFE', 94, 199, 22, '#724421', 780, 'center', 165)
  for (const [i, color] of ['#df812a', '#11804b', '#b72421'].entries()) {
    c.fillStyle = color
    c.fillRect(0, 220 + 7 * i, w, 5)
  }
})
const site = (r: Rect) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0 })
const tint = (code: string) =>
  code === '203' ? dark : code === '201' ? charcoal : code === '204' ? 0x7b2220 : code === '202' ? walnut : 0x513a27
const shop = (code: string) => umestTenants.find((t) => t.code === code)!
const pastryMark = print(384, 152, (c, w, h) => {
  c.fillStyle = '#fbf9e8'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#006b42'
  c.lineWidth = 8
  c.strokeRect(8, 8, w - 16, h - 16)
  label(c, 'Krispy Kreme', w / 2, 58, 51, '#ba3030', 690, 'center', w * 0.87)
  c.fillStyle = '#096947'
  c.fillRect(30, 94, w - 60, 39)
  label(c, 'D O U G H N U T S', w / 2, 113, 23, '#fff7eb', 820, 'center', w * 0.8)
})

function bakeryCase(b: Shop, w: number, h: number, d: number, donuts: boolean) {
  b.block(0, 0.426, 0, w, 0.814, d, donuts ? oak : cream, wood)
  b.block(0, 0.846, 0, w + 0.013, 0.047, d + 0.017, donuts ? walnut : steelGrey, steel)
  b.block(0, 1.132, d / 2 - 0.011, w, 0.561, 0.023, 0xc4dce6, windowGlass)
  b.block(0, h - 0.025, 0, w, 0.027, d, 0xc4dce6, windowGlass)
  for (const s of pair) {
    b.block(s * (w / 2 - 0.021), 1.113, 0, 0.027, 0.632, d, 0xc4dce6, windowGlass)
    b.block(s * (w / 2 - 0.021), 1.144, d / 2 - 0.019, 0.033, 0.577, 0.033, steelGrey, steel)
  }
  const n = Math.floor((w - 0.046) / 0.232)
  for (const [j, y] of [0.876, 1.142, 1.413].entries()) {
    b.block(0, y, 0, w - 0.028, 0.024, d - 0.068, brass, steel)
    b.block(0, y - 0.014, d / 2 - 0.053, w - 0.094, 0.021, 0.039, 0xffeecc, glow)
    if (j === 2) continue
    for (let i = 0; i < n; i++) {
      const u = w * ((i + 0.5) / n - 0.5)
      const flavor = [0xedb96e, 0xf4ecd2, 0xb4663a, 0x693524, 0xe8b3ad][(j + i) % 5]
      if (donuts) {
        b.block(u, y + 0.054, 0.066, 0.188, 0.177, 0.183, 0xcd8249, undefined, 0, side, 0, hoop)
        b.block(u, y + 0.079, 0.066, 0.189, 0.188, 0.117, flavor, undefined, 0, side, 0, hoop)
      } else {
        b.oval(u, y + 0.098, 0, 0.168, 0.135, 0.165, 0xd99c4f)
        b.oval(u, y + 0.167, 0, 0.137, 0.046, 0.138, 0xf3c580)
      }
      if (i % 2 === 1) b.block(u, y + 0.036, d / 2 - 0.026, 0.102, 0.057, 0.014, cream)
    }
  }
}

function northWing(b: Shop) {
  const t = shop('101'),
    { entry } = plan
  const span = t.z1 - t.z0
  const center = (t.z0 + t.z1) / 2
  for (const r of plan.northWalls) {
    const { x, z, w, d } = site(r)
    b.block(x, 1.783, z, w - 0.009, 3.56, d - 0.013, cream)
    b.block(x, 0.357, z, w + 0.006, 0.716, d + 0.011, 0xb78156, wood)
  }
  b.block((t.x0 + t.x1) / 2, 0.022, center, t.x1 - t.x0 - 0.044, 0.022, span - 0.032, 0xe2cdb2)
  b.block((t.x0 + t.x1) / 2, 3.226, center, t.x1 - t.x0 - 0.015, 0.201, span - 0.132, 0xece3d2)
  for (const x of [-204.882, -203.66, -202.14])
    for (let i = 0; i < 4; i++) downlight(b, x, 3.079, -27.244 + i * 1.527, 0.185)
  for (const r of plan.northGlass) {
    const { x, z, d } = site(r)
    b.block(x, 1.424, z, 0.032, 2.794, d, 0xbedee4, windowGlass)
    b.block(x, 1.089, z, 0.052, 0.032, d, 0xd6e1d2)
    for (const s of pair) {
      b.block(x, 1.413, z + s * (d / 2 - 0.04), 0.149, 2.781, 0.082, leaf, steel)
      b.block(x, 1.422 + s * 1.345, z, 0.142, 0.125, d, leaf, steel)
    }
  }
  b.block(entry.x + 0.04, 3.077, center, 0.287, 0.611, span - 0.255, leaf, steel)
  b.stamp(pastryMark, entry.x - 0.114, 3.081, center, 1.532, 0.591, -side)
  b.block(entry.x, 2.757, center, 0.128, 0.039, span - 0.493, 0xfff8d2, glow)
  b.block(entry.x + 0.419, 0.034, entry.z, 0.777, 0.021, entry.width - 0.1, 0x3f4542)
  const pastry = site(plan.pastryCase)
  const serving = b.at({ ...pastry, yaw: -side })
  bakeryCase(serving, pastry.d, 1.439, 0.734, true)
  for (let j = 0; j < 3; j++) {
    const x = t.x1 - 0.213,
      y = 1.909 + 0.226 * j,
      z = -23.09
    b.block(x, y, z, 0.051, 0.011, 2.736, 0xf4e9d7)
  }
  b.stamp(pastryMark, t.x1 - 0.198, 2.159, pastry.z, 2.202, 0.872, -side)
  const frame = plaque('WEST GATE', 'Doughnuts & Coffee', '#056143', '#fff6df', 362, 165)
  b.stamp(frame, t.x1 - 0.213, 1.874, -22.919, 1.413, 0.662, -side)
  b.stamp(pastryMark, -204.237, 1.874, -28.539, 1.551, 0.611)
  for (let i = 0; i < 6; i++) {
    b.block(-204.967, 0.809, -21.806 - i * 0.531, 0.128, 0.032, 0.186, 0xe9ddd3)
    b.block(-204.976, 0.881, -21.804 - i * 0.531, 0.061, 0.109, 0.125, 0xe4e2d8)
  }
  b.stamp(plaque('D O U G H N U T S', '', '#f0e0ce', '#946448', 393, 73), -203.459, 2.166, -21.468, 2.621, 0.485, pi)
  diningFurniture(b, plan.pastry, { wood: oak, top: 0xd9bd93, fabric: 0x3a7557, stools: true })

  // Glazed transaction windows in the shared booth wall. There is no
  // opening at foot level, and the public seating faces the other way.
  for (const r of plan.windows) {
    const t = r.store,
      dough = t.code === '101',
      trim = dough ? leaf : 0x4d3220
    const p = b.at({ x: r.x, z: r.z, yaw: side })
    p.block(0, 1.348, -0.213, r.w, 2.67, 0.153, 0xeae5dd)
    p.block(0, 2.459, 0.086, r.w, 0.391, 0.487, trim, steel)
    p.block(0, 2.223, 0.129, r.w - 0.09, 0.022, 0.269, 0xffeabc, glow)
    p.block(0, 1.804, -0.087, r.w - 0.21, 0.776, 0.04, 0xb7d9de, windowGlass)
    for (const s of pair) p.block(s * (r.w / 2 - 0.051), 1.293, 0, 0.1, 2.587, 0.638, trim, steel)
    for (let i = 0; i < 3; i++) {
      const u = ((i - 1) * (r.w - 0.4)) / 3
      p.block(u, 1.864, -0.101, 0.586, 0.559, 0.026, 0x939789, steel)
      p.stamp(
        plaque(dough ? 'Doughnuts' : 'Cream Puffs', 'TAKE OUT', dough ? '#12584d' : '#c49718', '#fff7e3', 149, 130),
        u,
        1.864,
        -0.077,
        0.542,
        0.486,
      )
    }
    p.stamp(
      dough ? pastryMark : plaque(t.jp, '', '#3c2b20', '#fff4dd', 466, 61),
      0,
      2.456,
      0.339,
      dough ? 1.002 : r.w - 0.52,
      0.356,
    )
    const c = p.at({ x: 0, z: 0.079, yaw: 0 })
    bakeryCase(c, r.w - 0.226, 1.447, 0.518, dough)
    p.block(-r.w * 0.352, 1.568, 0.09, 0.393, 0.17, 0.189, 0x443429, steel)
    p.stamp(plaque('お会計', 'PAY', '#214e49', '#fff', 115, 55), -r.w * 0.352, 1.566, 0.192, 0.354, 0.148)
    c.stamp(
      plaque(
        dough ? 'Made  FRESH  DAILY' : "beard papa's",
        '',
        dough ? '#d2a067' : '#f3d149',
        dough ? '#235444' : '#65371a',
        484,
        69,
      ),
      0,
      0.474,
      0.266,
      r.w - 0.473,
      0.366,
    )
  }
}

function pavilion(b: Shop) {
  for (const p of plan.infill) {
    const { x, z, w, d } = site(p)
    b.block(x, p.height! / 2, z, w - 0.017, p.height!, d - 0.016, 0x847b72, steel)
  }
  for (const q of plan.walls) {
    const { x, z, w, d } = site(q)
    b.block(x, q.height! / 2, z, w - 0.017, q.height!, d - 0.021, 0x584338, wood)
  }
  for (const [i, r] of westFareRuns.entries()) {
    if (r.bay === 'wall' || r.bay === 'wc') continue
    const store = shop(r.bay)
    const w = store.x1 - r.x - 0.14,
      d = r.z1 - r.z0,
      x = store.x1 - w / 2,
      z = (r.z0 + r.z1) / 2
    const lid = r.h - 0.136
    const pub = r.bay === '203',
      seven = r.bay === '201'
    b.block(
      x,
      0.017,
      z,
      w - 0.036,
      0.041,
      d - 0.014,
      seven ? 0xe5e4de : pub ? 0x74503b : 0x896148,
      seven ? glaze : wood,
    )
    b.block(x, lid + 0.082, z, w - 0.03, 0.163, d - 0.013, seven ? 0xfff5e9 : pub ? 0x3c2a24 : 0x926446, wood)
    const rim = seven ? 0xd1cec3 : pub ? 0x432c24 : 0x64442c
    // Close the reveals where the high ceiling meets a lowered soffit
    // under the stair. Never span the low customer corridor with a beam.
    for (const s of pair) {
      const adjacent = westFareRuns[i + s]
      if (adjacent && adjacent.bay === r.bay && adjacent.h < r.h) {
        const depth = r.h - adjacent.h
        const width = store.x1 - adjacent.x - 0.127
        b.block(
          store.x1 - width / 2,
          lid - depth / 2 + 0.049,
          z + s * (d / 2 - 0.029),
          width,
          depth + 0.094,
          0.091,
          rim,
          wood,
        )
        b.block(
          store.x1 - width / 2,
          lid - depth + 0.023,
          z + s * (d / 2 - 0.074),
          width - 0.048,
          0.051,
          0.044,
          brass,
          steel,
        )
      }
    }
    b.block(store.x1 - 0.162, 3.196, z, 0.218, 1.253, d - 0.001, rim, wood)
    b.block(r.x + 0.136, lid / 2, z, 0.029, lid, d - 0.041, seven ? 0xe9ebe5 : pub ? 0x50362a : 0xceab7b, wood)
    if (lid < 2.5) {
      b.block(x, lid - 0.023, z, w - 0.307, 0.04, 0.123, seven ? 0xd4f3ff : 0xfceac0, glow)
    } else {
      for (let i = 0; i < Math.round(d / 1.66); i++) {
        const p = r.z0 + ((i + 0.5) * d) / Math.round(d / 1.66)
        if (seven) b.block(x, lid - 0.041, p, w - 0.862, 0.08, 0.154, 0xe9fbff, glow)
        else
          for (const s of pair) {
            const px = x + s * w * 0.284
            b.pipe(px, lid, p, px, lid - 0.33, p, 0.023, black, steel)
            b.oval(px, lid - 0.405, p, 0.217, 0.232, 0.218, pub ? 0xfccd86 : 0xffe7b0, glow)
            b.round(px, lid - 0.281, p, 0.092, 0.089, brass, steel)
          }
      }
    }
    b.block(r.x + 0.14, 0.362, z, 0.06, 0.708, d - 0.047, seven ? 0xb8c3bd : dark, wood)
  }
}

function vitrines(b: Shop) {
  for (const { code, ...r } of plan.glass) {
    const { x, z, w, d } = site(r)
    const ew = d > w
    const s = ew ? d : w
    const p = b.at({ x, z, yaw: ew ? side : 0 })
    const t = tint(code)
    p.block(0, 1.326, 0, s - 0.018, 2.574, 0.033, 0xc4d9de, windowGlass)
    for (const y of [0.113, 2.546]) p.block(0, y, 0, s, 0.141, 0.161, t, steel)
    const n = Math.max(1, Math.round(s / 1.911))
    for (let i = 0; i <= n; i++) p.block((i / n - 0.5) * (s - 0.077), 1.321, 0, 0.076, 2.583, 0.143, t, steel)
    if (code === '202') {
      for (const y of [1.284, 1.52, 1.747]) p.block(0, y, 0.023, s - 0.101, 0.123, 0.014, 0xb3b5b0, glaze)
    } else p.block(0, 1.107, 0.024, s - 0.102, 0.047, 0.021, code === '201' ? leaf : brass, steel)
    if (s > 2.34)
      for (let j = 0; j < n; j += 2) {
        const pos = s * ((j + 0.5) / n - 0.5)
        if (code === '201') p.stamp(outerMenu, pos, 1.376, 0.038, 0.633, 0.816)
        if (code === '203' && Math.abs(z - pos - plan.doors.find((d) => d.code === '203')!.z) > 3.05)
          p.stamp(beverage, pos, 1.473, 0.038, 0.665, 0.921)
        if (code === '202') p.stamp(hotMenu, pos, 1.536, 0.053, 0.769, 1.002)
        if (code === '204' || code === '205') {
          const cloth = code === '204' ? 0xfcf5e3 : 0x332d54
          p.block(pos, 2.282, 0.074, s / n - 0.127, 0.467, 0.032, cloth)
          p.stamp(
            plaque(
              code === '204' ? 'くくる' : 'さつま',
              '',
              code === '204' ? '#fcf5e3' : '#332d54',
              code === '204' ? '#b62e23' : '#fff5e4',
              245,
              84,
            ),
            pos,
            2.282,
            0.095,
            0.921,
            0.318,
          )
          if (code === '204') {
            p.block(pos, 0.789, 0.026, 0.727, 0.727, 0.193, vermilion, undefined, 0, 0, 0, hoop)
          } else p.stamp(beef, pos, 1.443, 0.041, 0.857, 0.462)
        }
      }
  }
  for (const d of plan.doors) {
    const p = b.at(d),
      t = shop(d.code)
    p.block(0, 0.046, -0.251, d.width - 0.106, 0.026, 0.553, 0x352e2b)
    p.block(0, 2.569, 0, d.width, 0.278, 0.033, ice, windowGlass)
    if (t.code === '201') {
      const width = 2.988
      p.block(0, 2.979, 0.015, width, 0.89, 0.312, 0xc6c6b8)
      p.stamp(sevenStripe, 0, 2.942, 0.182, width - 0.046, 0.648)
      p.stamp(heartMark, 0, 2.952, 0.193, 0.649, 0.649)
      p.stamp(plaque('6:30 - 23:00', '', '#f9f4e5', '#194533', 273, 61), 1.104, 2.088, 0.082, 0.651, 0.139)
      for (const s of pair) p.stamp(outerMenu, s * 1.139, 1.476, 0.094, 0.536, 0.698)
    }
    if (t.code === '202') {
      const cloth = plaque('串かつ松葉', '', '#b89439', '#fff6d1', 420, 97)
      p.block(0, 2.402, 0.174, d.width + 0.174, 0.476, 0.054, 0xa9904a)
      p.stamp(cloth, 0, 2.421, 0.21, 1.969, 0.432)
      for (const x of [-0.83, 0, 0.83]) p.block(x, 2.262, 0.213, 0.012, 0.201, 0.023, 0x715135)
    }
    if (t.code === '205') {
      p.oval(-1.686, 1.543, 0.103, 0.476, 0.836, 0.388, 0xfba239, glow)
      for (let i = -3; i <= 3; i++)
        p.round(-1.686, 1.543 + i * 0.103, 0.103, 0.459 * Math.sqrt(1 - (i * 0.235) ** 2), 0.025, 0x8b3217)
      p.stamp(plaque('焼肉', '', '#f69635', '#5e2317', 79, 133), -1.686, 1.542, 0.343, 0.198, 0.327)
    }
  }
}

function pubMenu(b: Shop) {
  const d = plan.doors.find((d) => d.code === '203')!
  const screen = b.screen(368, 576, 8, (c, i) => {
    const food = i % 2 === 1
    c.fillStyle = food ? '#671d23' : '#12352b'
    c.fillRect(0, 0, 368, 576)
    c.lineWidth = 5
    c.strokeStyle = '#f7d89b'
    c.strokeRect(9, 9, 350, 558)
    label(c, 'HUB', 184, 66, 69, '#f6e4b3', 780, 'center')
    label(c, food ? 'PUB FOOD' : 'DRAUGHTS', 184, 127, 28, '#fff', 650, 'center')
    const labels = food
      ? ['Fish & Chips', 'Meat Pie', 'Potatoes', 'Sausage']
      : ['Amber Ale', 'Pale Ale', 'Lager', 'Stout']
    const hues = food ? ['#dc9f45', '#c47441', '#e3c962', '#a05935'] : ['#b2632a', '#dea746', '#d8af4d', '#4d2a21']
    for (let j = 0; j < 4; j++) {
      const y = 201 + j * 94
      if (food) {
        c.fillStyle = '#e7e0d6'
        c.beginPath()
        c.ellipse(84, y, 48, 32, 0, 0, pi * 2)
        c.fill()
        c.fillStyle = hues[j]
        for (let i = 0; i < 3; i++) c.fillRect(56 + i * 20, y - 21, 16, 43 - i * 2)
      } else {
        c.fillStyle = hues[j]
        c.fillRect(53, y - 28, 52, 56)
        c.fillStyle = '#fff3cf'
        c.fillRect(53, y - 37, 52, 13)
        c.fillRect(55, y + 28, 48, 6)
      }
      label(c, labels[j], 141, y, 25, '#ffffed', 600, 'left', 193)
    }
  })
  screen.name = 'UMEST pub menu'
  const p = b.at(d)
  for (const s of pair) {
    const u = s * (d.width / 2 + 0.932)
    p.block(u, 1.519, 0.106, 0.906, 1.348, 0.075, 0x1b1c1e, steel)
    p.wall(u, 1.519, 0.149, 0.793, 1.238, 0, screen)
    p.stamp(pubCard, u, 1.637, 0.058, 0.736, 0.428, pi)
    for (let i = 0; i < 6; i++) p.block(s * 2.98, 3.413 + i * 0.066, 0.206, 5.878, 0.037, 0.089, black, steel)
  }
  const t = shop('203')
  b.stamp(pubCard, -174.123, 1.731, t.z1 - 0.153, 2.131, 1.25, pi)
  const rear = plan.pubRear
  for (const s of pair) {
    const x = rear.x - 0.475,
      z = rear.z + s * 0.827
    b.block(x, 1.815, z, 0.101, 1.514, 1.134, brass, steel)
    b.stamp(beverage, x + 0.057, 1.815, z, 1.031, 1.423, side)
  }
  for (const table of plan.pub.tables) {
    const at = b.at(table)
    if (table.kind === 'counter') {
      for (const s of pair) {
        at.round(s * 0.64, 0.893, -0.397, 0.101, 0.198, 0x9e581e, glaze)
        at.round(s * 0.64, 0.997, -0.397, 0.102, 0.028, 0xfff0ce)
      }
    }
  }
  return (p: Pos, time: number) => {
    if (Math.abs(p.y) < 3.5 && Math.hypot(p.x - d.x, p.z - d.z) < 42) for (const tick of b.ticks) tick(time)
  }
}

const skewer = print(114, 323, (c, w, h) => {
  c.fillStyle = '#f7f1dd'
  c.fillRect(0, 0, w, h)
  for (const [i, t] of ['串', 'か', 'つ'].entries())
    label(c, t, w * 0.5, 69 + i * 95, 62, i === 1 ? '#8b2e21' : '#212121', 720, 'center')
})
const signs = ['れんこん', '玉ねぎ', '牛肉', '海老', 'いか', '豚肉', 'うずら'].map((t) =>
  print(96, 238, (c, w, h) => {
    c.fillStyle = '#ede4ca'
    c.fillRect(0, 0, w, h)
    for (const [i, s] of [...t].entries()) label(c, s, w * 0.5, 41 + i * 52, 39, '#423027', 620, 'center')
  }),
)
function grill(b: Shop, x: number, z: number, y: number) {
  b.round(x, y + 0.009, z, 0.357, 0.029, charcoal, steel)
  for (let i = -4; i <= 4; i++)
    b.block(x + i * 0.033, y + 0.034, z, 0.014, 0.015, 0.331 * Math.sqrt(1 - (i * 0.211) ** 2), steelGrey, steel)
  b.round(x, 2.099, z, 0.351, 0.211, 0x383938, steel)
  const cap = westFareRuns.find((r) => r.bay === '205' && z >= r.z0 && z < r.z1)!.h - 0.081
  b.round(x, (cap + 2.146) / 2, z, 0.123, cap - 2.146, 0x5d5a55, steel)
}
function food(b: Shop) {
  for (const r of plan.props) {
    const { x, z, w, d } = site(r)
    const { kind, code, h } = r
    if (kind === 'cooler') {
      for (const s of pair) cooler(b, x + (s * w) / 4, z + d / 2, w / 2 - 0.018, 10 + s)
    } else if (kind === 'shelf') {
      const p = b.at({ x, z, yaw: side })
      if (w > 0.71) snacks(p, 0, w / 2, d, 5, 21)
      snacks(p.at({ x: 0, z: 0, yaw: pi }), 0, w / 2, d, 5, 8)
    } else if (kind === 'standing') {
      b.block(x, 0.524, z, 0.065, 0.958, 0.054, charcoal, steel)
      b.round(x, 0.079, z, 0.492, 0.046, charcoal, steel)
      b.block(x, h - 0.046, z, w, 0.081, d, oak, wood)
      b.block(x, h + 0.058, z, 0.153, 0.139, 0.082, dark)
    } else if (kind === 'panel') {
      b.block(x, 1.683, z, w - 0.052, 3.353, d - 0.064, timber, wood)
    } else if (kind !== 'bake') {
      const inward = code === '201' || code === '204'
      const tint = code === '201' ? 0x635448 : code === '204' ? 0x86241c : code === '203' ? 0x492719 : 0xa9703b
      const cx = inward ? r.x0 + 0.313 : r.x1 - 0.313
      b.block(cx, h / 2, z, 0.571, h, d - 0.026, tint, wood)
      b.block(cx, h, z, 0.624, 0.068, d, code === '204' ? steelGrey : oak, code === '204' ? steel : wood)
      b.block(cx, h - 0.116, z, 0.579, 0.04, d - 0.059, 0xffdfa9, glow)
      b.block(x, 2.471, z, w - 0.047, 0.237, d - 0.018, tint)
      for (const s of pair) b.pipe(x, 2.553, z + s * d * 0.347, x, 3.406, z + s * d * 0.347, 0.026, charcoal, steel)
      if (kind === 'register') {
        terminal(b.at({ x: cx, z, yaw: -side }), 0, h + 0.04, 0, pay)
        b.stamp(heartMark, cx - 0.289, 0.637, z, 0.643, 0.633, -side)
      } else if (kind === 'bar') {
        const p = b.at({ x: r.x0 + 0.088, z, yaw: side })
        for (let j = 0; j < 3; j++) {
          const y = 1.404 + j * 0.349
          p.block(0, y, 0, d - 0.235, 0.046, 0.161, brass, steel)
          for (let i = -5; i <= 5; i++) {
            const u = i * 0.161
            const col = [0x954c24, 0x31452d, 0x7d4a29, 0x50481a, 0x83784f][(i + 8 + j) % 5]
            p.round(u, y + 0.151, 0, 0.094, 0.239, col, glaze)
            p.round(u, y + 0.296, 0, 0.043, 0.089, col, glaze)
            p.round(u, y + 0.14, 0, 0.096, 0.093, 0xe8d4af)
          }
        }
        for (const s of pair) {
          b.round(cx, h + 0.322, z + s * 0.218, 0.071, 0.616, brass, steel)
          b.round(cx, h + 0.659, z + s * 0.218, 0.128, 0.075, steelGrey, steel)
        }
      } else if (kind === 'fry') {
        b.block(cx, 1.391, z, 0.031, 0.634, d - 0.052, 0xd6e2e7, windowGlass)
        for (const k of [-1, 0, 1]) {
          b.block(cx + 0.166, h + 0.069, z + k * 1.037, 0.231, 0.095, 0.711, steelGrey, steel)
          for (let j = 0; j < 6; j++) {
            b.block(cx + 0.151, h + 0.151, z + k * 1.037 + (j - 2.5) * 0.101, 0.186, 0.082, 0.063, 0xc9913a)
          }
        }
        for (let j = 0; j < 12; j++) {
          const pz = r.z0 + 0.389 + j * 0.341
          b.block(r.x1 + 0.016, 2.424, pz, 0.092, 0.649, 0.326, cream, wood)
          b.stamp(j === 0 ? skewer : signs[j % 7], r.x1 + 0.067, 2.432, pz, 0.245, 0.596, side)
        }
      } else if (kind === 'grill') {
        b.block(r.x1 - 0.053, 2.571, z, 0.116, 0.797, 1.439, dark, wood)
        b.stamp(beef, r.x1 + 0.014, 2.564, z, 1.374, 0.726, side)
      } else if (code === '204') {
        for (const s of pair) {
          b.block(cx, 1.143, z + s * 0.522, 0.419, 0.043, 0.856, black, steel)
          for (let i = -2; i <= 2; i++)
            for (let j = -1; j <= 1; j++)
              b.oval(cx + j * 0.12, 1.198, z + s * 0.522 + i * 0.155, 0.11, 0.107, 0.11, 0xd99442)
        }
      }
    }
  }
  diningFurniture(b, plan.matsuba, { wood: oak, top: 0xd7ab7f, fabric: 0xa97744, stools: true })
  diningFurniture(b, plan.pub, {
    wood: walnut,
    top: 0x754529,
    fabric: 0x672d2a,
    alternate: 0x3d564e,
    stools: true,
    legs: brass,
  })
  diningFurniture(b, plan.tako, { wood: timber, top: 0xbe9069, fabric: 0x642e22, stools: true })
  diningFurniture(b, plan.meat, { wood: walnut, top: 0x815135, fabric: 0x5b2621, stools: true })
  const take = plan.tako.tables[0]
  for (const s of pair) {
    b.stamp(takoyaki, -173.968, 1.731, take.z + s * 0.836, 1.477, 1.011, side)
    b.block(-173.967, 2.346, take.z + s * 0.836, 0.062, 0.028, 1.532, 0xfff1cb, glow)
  }
  b.stamp(takoyaki, -175.444, 1.679, shop('204').z1 - 0.154, 1.809, 1.231, pi)
  b.stamp(beef, -173.056, 1.443, shop('205').z0 + 0.155, 1.535, 0.845)
  b.stamp(beef, -173.014, 1.737, shop('205').z1 - 0.157, 1.124, 0.61, pi)
  for (const t of plan.meat.tables) {
    if (t.kind === 'counter') for (const s of [-1, 1]) grill(b, t.x - 0.269, t.z + s * 0.731, 0.794)
    else grill(b, t.x, t.z, 0.742)
  }
}

function washroom(b: Shop) {
  const { x, z, w, d } = site(plan.washroom)
  const p = b.at({ x, z, yaw: side })
  p.block(0, 1.689, 0, d - 0.037, 3.374, w - 0.105, 0x514942)
  p.block(0, 1.171, w / 2 - 0.035, 1.574, 2.346, 0.039, 0x3a3933, steel)
  p.block(0.132, 1.117, w / 2, 0.037, 0.573, 0.075, 0xaaa69b, steel)
  p.block(-1.276, 1.278, w / 2 - 0.012, 0.164, 0.291, 0.056, charcoal, steel)
  p.block(-1.276, 1.316, w / 2 + 0.023, 0.115, 0.081, 0.019, 0xdc7b32, glow)
  p.stamp(plaque('お客様専用', 'TOILETS', '#19585f', '#fcffed', 196, 119), 0, 1.72, w / 2 - 0.008, 0.512, 0.312)
  p.stamp(plaque('UMEST', 'RESTROOM', '#29272b', '#f6e4b5', 249, 121), 1.35, 1.851, w / 2 - 0.042, 0.886, 0.422)
}

export function westGateArcadeArt(root: Group) {
  const b = new Shop(root)
  northWing(b)
  pavilion(b)
  vitrines(b)
  food(b)
  const menu = pubMenu(b)
  washroom(b)
  const detail = b.compile()
  const sliders = plan.doors.map((d) => automaticDoor(root, d))
  const equipment = equipmentArt(root, plan.gear)
  return (p: Pos, time = 0) => {
    for (const motion of sliders) motion(p)
    equipment(p)
    menu(p, time)
    detail.visible = Math.abs(p.z) < 76 && Math.abs(p.x + 190) < 53 && Math.abs(p.y) < 8
  }
}
