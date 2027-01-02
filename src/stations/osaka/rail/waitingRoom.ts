import * as T from 'three'
import { canvas, contact, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { downlight, glaze, plaque, print, Shop, side, wood } from '../districts/interiors/interiorArt.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { archPlasterMat } from '../station/plenumKit.ts'
import { platformAt, platforms } from './railProfiles.ts'
import { waitingCeiling, waitingPairs, waitingRoom11 } from './waitingRoomLayout.ts'

const { x0, x1, z0, z1, y, wall, height, door, recess, racks } = waitingRoom11
const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0
const silver = 0xc6c6bf, charcoal = 0x252428, leather = 0x202127

function shell(b: Shop) {
  // Black porcelain with fine grey joints and a flush metal sill.
  const width = w - 2 * wall, depth = d - 2 * wall
  const granite = jrPbr().flamedGranite
  const painted = jrPbr().paintedSteel
  b.block(cx, 0.005, cz, width, 0.01, depth, 0x797779, granite)
  for (let i = 0; i < 26; i++) {
    const x = x0 + wall + (i + 0.5) * width / 26
    for (let k = 0; k < 6; k++) {
      const z = z0 + wall + (k + 0.5) * depth / 6
      b.block(x, 0.012, z, width / 26 - 0.004, 0.008, depth / 6 - 0.004, 0x242329, glaze)
    }
  }
  function panels(face: Shop, width: number, n: number) {
    face.block(0, height / 2, 0, width, height, wall - 0.014, 0x3f2d2e, painted)
    face.block(0, 0.073, 0, width, 0.14, wall, charcoal, glaze)
    for (let i = 0; i < n; i++) {
      const x = width * ((i + 0.5) / n - 0.5)
      for (const [lo, hi] of [[0.14, 1.21], [1.21, 1.36], [1.36, 2.84]])
        face.block(x, (lo + hi) / 2, wall / 2 - 0.006, width / n - 0.005, hi - lo - 0.005, 0.014,
          i % 3 === 0 ? 0x753c38 : 0x703634, wood)
    }
    face.block(0, 2.85, 0.075, width, 0.018, 0.029, 0xdab675, steel)
    face.block(0, 2.87, 0.079, width, 0.014, 0.024, 0xffdfac, glow)
  }
  panels(b.at({ x: cx, z: z0 + wall / 2, yaw: 0 }), width, 13)
  panels(b.at({ x: x0 + wall / 2, z: cz, yaw: side }), d, 3)
  const east = b.at({ x: x1 - wall / 2, z: cz, yaw: -side })
  panels(east, d, 3)
  east.block(0.82, 0.51, 0.088, 0.39, 0.73, 0.014, 0x4a2021, painted)
  east.block(0.82, 0.51, 0.096, 0.372, 0.711, 0.012, 0x77382f, wood)
  east.stamp(plaque('消火器', '', '#a51b20', '#ffffff', 138, 42), 0.82, 0.77, 0.104, 0.3, 0.09)

  const h = waitingCeiling.clear
  b.block(cx, (height + h + 0.09) / 2, cz, w, height - h - 0.09, d, 0x392c24, painted)
  for (let i = 0; i < 33; i++)
    b.block(cx, h + 0.058, cz + (i - 16) * 0.101, width, 0.068, 0.055, 0xa47748, wood)
  for (let i = -3; i <= 3; i++) {
    const x = cx + i * 2.28
    b.block(x, h + 0.04, cz, 0.225, 0.052, depth, charcoal, steel)
    for (const offset of [-1.19, -0.4, 0.4, 1.19]) downlight(b, x, h + 0.043, cz + offset, 0.131)
    b.light(x, 2.24, z0 + wall + 0.006, 2.5, 1.92)
  }
}

// White pictograms on the fixed pane remain beside the sliding leaf.
const waitingSign = print(384, 302, (c, w) => {
  c.fillStyle = '#f6f6ef'
  for (const x of [1, 195]) c.fillRect(x, 0, 188, 185)
  c.fillRect(1, 191, 382, 111)
  c.fillStyle = c.strokeStyle = '#22252a'
  c.lineCap = c.lineJoin = 'round'
  for (const x of [75, 275]) {
    c.beginPath()
    c.arc(x, 28, 16, 0, Math.PI * 2)
    c.fill()
  }
  c.lineWidth = 12
  c.beginPath()
  c.arc(75, 117, 42, 0.25, 4.41)
  c.moveTo(75, 52)
  c.lineTo(85, 104)
  c.lineTo(128, 104)
  c.lineTo(145, 146)
  c.lineTo(159, 143)
  c.moveTo(82, 75)
  c.lineTo(115, 75)
  c.moveTo(232, 83)
  c.lineTo(232, 116)
  c.lineTo(304, 116)
  c.moveTo(232, 116)
  c.lineTo(232, 159)
  c.stroke()
  c.lineWidth = 24
  c.beginPath()
  c.moveTo(271, 60)
  c.lineTo(266, 93)
  c.lineTo(315, 93)
  c.lineTo(336, 150)
  c.stroke()
  label(c, '待合室', w / 2, 227, 66, '#242126', 680, 'center')
  label(c, 'Waiting Room', w / 2, 280, 33, '#242126', 560, 'center')
})

function frontage(root: T.Group, b: Shop) {
  // One two-sided plane per light, with a feathered ceramic frit below
  // seated eye height. The moving pane parks inside the eastern sidelight.
  const map = canvas(128, 256, (c) => {
    const fade = c.createLinearGradient(0, 0, 0, 256)
    for (const [at, color] of [[0, '#c8d6dc24'], [0.42, '#c4d2d81a'], [0.65, '#eceff0bf'], [1, '#f2f4f5f2']] as const)
      fade.addColorStop(at, color)
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 256)
    c.fillStyle = '#fcffff23'
    for (let x = 0; x < 128; x += 2) c.fillRect(x, 127, 1, 129)
  })
  const pane = new T.MeshStandardMaterial({
    name: 'Platform 11 fritted glass', map, side: T.DoubleSide,
    transparent: true, depthWrite: false, metalness: 0.12, roughness: 0.19,
  })
  const { width, height: h, x, z } = door
  const front = z + 0.041, right = x + width / 2
  for (const [a, end, n] of [[x0 + wall, x - width / 2, 12], [right, x1 - wall, 1]]) {
    const span = end - a
    b.wall((a + end) / 2, h / 2, front, span, h - 0.04, 0, pane)
    b.block((a + end) / 2, 0.058, front, span, 0.108, 0.071, silver, steel)
    for (let i = 0; i <= n; i++) {
      const u = a + 0.029 + (span - 0.058) * i / n
      b.block(u, h / 2, front, 0.058, h, 0.074, silver, steel)
    }
  }
  b.stamp(waitingSign, (right + x1 - wall) / 2, 1.64, front + 0.009, 0.89, 0.7)
  b.block(cx, h + 0.064, z, w - 2 * wall, 0.128, wall, silver, steel)
  const crown = height - h - 0.128
  b.wall(cx, height - crown / 2, z - 0.066, w - 2 * wall, crown, 0, pane)
  for (let i = 0; i < 181; i++)
    b.block(cx + (i - 90) * (w - 2 * wall) / 181, height - crown / 2, z, 0.033, crown, 0.156, 0xbe874f, wood)

  const leaf = new T.Group()
  leaf.name = 'Platform 11 waiting room slider'
  leaf.userData.slideClosedX = x
  leaf.userData.slideOpenX = x + width + 0.035
  leaf.position.set(x, 0, z - 0.043)
  root.add(leaf)
  const frame = new Shop(leaf)
  frame.wall(0, h / 2, 0, width, h - 0.06, 0, pane)
  for (const k of [-1, 1])
    frame.block(k * (width / 2 - 0.027), h / 2, 0, 0.054, h - 0.046, 0.06, silver, steel)
  for (const v of [0.079, h - 0.062]) frame.block(0, v, 0, width, 0.099, 0.067, silver, steel)
  const pull = -width / 2 + 0.085
  frame.pipe(pull, 0.79, -0.078, pull, 1.46, -0.078, 0.026, silver, steel)
  for (const v of [0.81, 1.44]) frame.pipe(pull, v, -0.077, pull, v, 0, 0.022, silver, steel)
  frame.compile()
  return leaf
}

function threshold(b: Shop) {
  const { x, z, width } = door
  const tactileMat = jrPbr().tactilePbr
  b.block(x, 0.013, z, width, 0.018, wall, silver, steel)
  for (const k of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const u = x + i * 0.32, v = z + k * 0.53
      b.block(u, 0.019, v, 0.316, 0.012, 0.316, 0xffffff, tactileMat)
      for (let a = -2; a <= 2; a++)
        for (let j = -2; j <= 2; j++) b.round(u + a * 0.06, 0.028, v + j * 0.06, 0.027, 0.008, 0xffffff, tactileMat)
    }
  }
  const deck = platformAt(platforms.find((p) => p.number === 11)!, x)
  const start = z + 0.69, end = deck.z + deck.width / 2 - 1.25
  const n = Math.round((end - start) / 0.32), step = (end - start) / n
  for (let i = 0; i < n; i++) {
    const v = start + (i + 0.5) * step
    b.block(x, 0.012, v, 0.316, 0.014, step - 0.004, 0xffffff, tactileMat)
    for (const u of [-0.1, -0.033, 0.033, 0.1])
      b.block(x + u, 0.021, v, 0.028, 0.006, step - 0.044, 0xffffff, tactileMat)
  }
}

function furnishings(base: Shop) {
  for (const pair of waitingPairs) {
    const b = base.at(pair)
    contact(b, 0, 0, 0, 1.95, 1.14)
    b.block(0, 0.294, 0, 1.45, 0.089, 0.114, silver, steel)
    b.block(0, 0.474, 0.043, 0.052, 0.35, 0.068, silver, steel)
    b.block(0, 0.656, 0.031, 0.316, 0.036, 0.342, 0xeabe72, wood)
    for (const s of pair.seats) {
      const p = base.at(s)
      const edge = Math.sign(s.x - pair.x) * Math.cos(s.yaw) * 0.302
      p.soft(0, 0.054, -0.02, 0.139, 0.068, 0.61, silver, steel)
      p.block(0, 0.225, -0.02, 0.097, 0.33, 0.124, silver, steel)
      p.soft(0, s.height - 0.102, 0, 0.544, 0.05, 0.512, silver, steel)
      p.soft(0, s.height - 0.048, 0.011, 0.524, 0.096, 0.519, leather, glaze)
      p.soft(0, 0.755, -0.304, 0.535, 0.71, 0.041, silver, steel, 0, -0.157)
      p.soft(0, 0.672, -0.238, 0.524, 0.466, 0.093, leather, glaze, 0, -0.157)
      p.soft(0, 1.014, -0.283, 0.524, 0.201, 0.102, leather, glaze, 0, -0.157)
      for (const z of [-0.177, 0.175]) {
        p.pipe(edge, 0.374, z, edge, 0.601, z, 0.029, silver, steel)
        p.pipe(edge, 0.601, z, edge, 0.654, z * 0.72, 0.029, silver, steel)
      }
      p.pipe(edge, 0.654, -0.131, edge, 0.654, 0.131, 0.032, silver, steel)
      p.block(edge, 0.371, 0, 0.047, 0.048, 0.391, silver, steel)
      p.block(edge * 0.82, 0.356, 0, 0.145, 0.053, 0.073, silver, steel)
    }
  }
  const leaflet = print(138, 188, (c, w, h) => {
    c.fillStyle = '#fff7eb'
    c.fillRect(0, 0, w, h)
    label(c, '旅の大阪', w / 2, 26, 27, '#512b23', 680, 'center')
    c.fillStyle = '#94c9cd'
    c.fillRect(6, 55, 126, 125)
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#285367' : '#eac089'
      c.fillRect(7 + i * 21, 79 + (i * 41) % 59, 19, 100)
    }
  })
  for (const [index, r] of racks.entries()) {
    const b = base.at({ ...r, yaw: Math.PI })
    const tint = index ? 0x373655 : silver
    for (const x of [-1, 1]) {
      for (const z of [-1, 1])
        b.block(x * (r.w / 2 - 0.016), r.h / 2, z * (r.d / 2 - 0.018), 0.026, r.h, 0.026, tint, steel)
      b.block(x * (r.w / 2 - 0.016), r.h, 0, 0.026, 0.023, r.d, tint, steel)
    }
    for (let i = 0; i < (index ? 4 : 3); i++) {
      const h = 0.094 + i * 0.237, z = 0.118 - i * 0.068
      b.block(0, h, 0, r.w, 0.023, r.d, tint, steel)
      for (const x of [-1, 1]) {
        b.block(x * r.w * 0.2, h + 0.126, z, 0.193, 0.241, 0.041, 0xeae5da, archPlasterMat(), 0, -0.2)
        b.stamp(leaflet, x * r.w * 0.2, h + 0.13, z + 0.023, 0.186, 0.232, 0, -0.2)
      }
      b.block(0, h + 0.077, z + 0.052, r.w, 0.014, 0.012, silver, steel)
    }
  }
}

function equipment(base: Shop) {
  const { x0, x1, z0, z1, counter, frame, phoneX, chargingX } = recess
  const w = x1 - x0, mid = (x0 + x1) / 2, rear = counter - 0.52, lintel = 2.31
  const tile = 0x766462
  const tileMat = jrPbr().flamedGranite
  const painted = jrPbr().paintedSteel
  base.block(mid, height / 2, (z0 + rear) / 2, w, height, rear - z0, tile, tileMat)
  base.block(mid, (height + lintel) / 2, (rear + z1) / 2, w, height - lintel, z1 - rear, tile, tileMat)
  for (const x of [x0 + frame / 2, x1 - frame / 2])
    base.block(x, lintel / 2, (rear + z1) / 2, frame, lintel, z1 - rear, tile, tileMat)
  for (let h = 0.076; h < height; h += 0.076) {
    if (h > lintel) base.block(mid, h, z1, w, 0.006, 0.005, charcoal, steel)
    else {
      for (const x of [x0 + frame / 2, x1 - frame / 2]) base.block(x, h, z1, frame, 0.006, 0.005, charcoal, steel)
      if (h > 0.8) base.block(mid, h, rear, w - frame * 2, 0.006, 0.005, charcoal, steel)
    }
  }
  const width = w - 2 * frame, top = 0.817
  base.block(mid, top / 2, (counter + rear) / 2, width, top, counter - rear, charcoal, glaze)
  for (let i = -1; i <= 1; i++)
    base.block(mid + i * width / 3, 0.414, counter, width / 3 - 0.008, 0.706, 0.014, 0x353136, painted)
  base.block(mid, 0.039, counter, width, 0.068, 0.017, silver, steel)
  for (const x of [phoneX, chargingX]) {
    downlight(base, x, lintel, counter - 0.19, 0.128)
    base.light(x, 1.514, rear + 0.006, 1.24, 1.524)
    base.block(x, top + 0.036, counter - 0.241, 0.47, 0.072, 0.422, 0x14151a, glaze)
  }
  const phone = base.at({ x: phoneX, z: counter - 0.231, yaw: 0 })
  phone.soft(0, 1.128, 0, 0.362, 0.478, 0.272, 0x87c83c, glaze)
  phone.block(0, 1.181, 0.14, 0.241, 0.283, 0.021, 0x514d46, steel)
  phone.block(0, 1.284, 0.154, 0.194, 0.045, 0.016, 0x97c575, glow)
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 4; j++) phone.block(i * 0.041, 1.221 - j * 0.038, 0.161, 0.031, 0.027, 0.016, silver, steel)
  phone.block(0, 0.973, 0.137, 0.16, 0.041, 0.01, charcoal, painted)
  phone.stamp(plaque('公衆電話', '', '#242826', '#f7f5e8', 144, 36), 0, 0.973, 0.144, 0.156, 0.039)
  phone.soft(-0.218, 1.175, 0.079, 0.047, 0.242, 0.053, 0x97d345, glaze)
  for (const v of [1.055, 1.295]) phone.oval(-0.201, v, 0.078, 0.109, 0.087, 0.09, 0x97d345, glaze)
  phone.pipe(-0.218, 1.025, 0.079, -0.258, 0.83, 0.081, 0.012, charcoal, painted)
  phone.pipe(-0.258, 0.83, 0.081, -0.169, 0.928, 0.081, 0.012, charcoal, painted)

  const charger = base.at({ x: chargingX, z: counter - 0.24, yaw: 0 })
  charger.soft(0, 1.205, 0, 0.418, 0.629, 0.323, 0x1c1c20, glaze)
  charger.stamp(plaque('携帯充電', 'CHARGING', '#302a28', '#ffe6b5', 197, 63), 0, 1.432, 0.165, 0.375, 0.12)
  for (let i = 0; i < 3; i++) {
    const h = 0.996 + 0.137 * i
    charger.block(0, h, 0.163, 0.337, 0.12, 0.011, 0x384857, steel)
    charger.block(0, h + 0.047, 0.173, 0.291, 0.009, 0.012, 0x80bdfa, glow)
    charger.block(-0.018, h, 0.176, 0.175, 0.058, 0.009, 0x151d29, glaze)
    charger.block(0.127, h, 0.174, 0.027, 0.021, 0.01, 0x95faaa, glow)
  }
}

export function waitingRoom(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'Platform 11 waiting room'
  root.position.y = y
  scene.add(root)
  const b = new Shop(root)
  shell(b)
  const leaf = frontage(root, b)
  threshold(b)
  furnishings(b)
  equipment(b)
  const detail = b.compile()
  return (_time: number, p: Pos) => {
    const distance = Math.hypot(p.x - cx, p.z - cz)
    root.visible = p.y > 0 && distance < 173
    detail.visible = distance < 65
    // Sense the opening's projection, not a circle reaching through the
    // sidelight or the back of a chair. The apron is longer than the foyer.
    const dx = Math.abs(p.x - door.x), dz = p.z - door.z
    const open = Math.abs(p.y - y) > 0.7 ? 0 :
      (1 - T.MathUtils.smoothstep(dx, door.width / 2 - 0.11, door.width / 2)) *
      (1 - T.MathUtils.smoothstep(Math.hypot(dx, dz), 0.87, dz < 0 ? 1.72 : 2.16))
    leaf.position.x = T.MathUtils.lerp(leaf.userData.slideClosedX, leaf.userData.slideOpenX, open)
  }
}
