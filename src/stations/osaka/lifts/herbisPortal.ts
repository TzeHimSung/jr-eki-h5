import * as T from 'three'
import { Batch, moduleCanvas, glow, label, random, steel, warm } from '../../../core/art.ts'
import type { LiftBank } from '../../../core/lift.ts'
import { print } from '../districts/interiors/interiorArt.ts'
import { tactile } from '../districts/underground/metroTactile.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../station/portalKit.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { polishedBlackGraniteMat } from '../districts/west/herbisWalk.ts'

const stops = [
  ['B2', 'ガーデンアベニュー', 'Garden Avenue'],
  ['B1', 'バスのりば', 'Bus Terminal'],
  ['1F', 'オフィスエントランス', 'Office Entrance'],
]
const sides = [-1, 1],
  bronze = 0x726150,
  graphite = 0x302e2d,
  silver = 0xc8c7c0,
  ink = '#352c2a',
  wine = '#98253c'

const headers = stops.map(
  ([floor, jp, en]) =>
    new T.MeshBasicMaterial({
      map: moduleCanvas(640, 104, (c) => {
        c.fillStyle = '#fff5df'
        c.fillRect(0, 0, 640, 104)
        c.fillStyle = wine
        c.fillRect(0, 0, 108, 104)
        label(c, floor, 54, 52, 64, '#fffaf3', 680, 'center', 93)
        label(c, jp, 128, 33, 38, ink, 650, 'left', 351)
        label(c, en, 129, 77, 25, ink, 520, 'left', 351)
        c.fillStyle = '#b7a082'
        c.fillRect(493, 16, 2, 72)
        label(c, 'HERBIS', 567, 37, 31, wine, 650, 'center', 121)
        label(c, 'エレベーター', 567, 73, 19, ink, 550, 'center', 121)
      }),
    }),
)
const directory = new T.MeshBasicMaterial({
  map: moduleCanvas(256, 290, (c) => {
    c.fillStyle = '#fff8ec'
    c.fillRect(0, 0, 256, 290)
    c.fillStyle = '#214d77'
    c.fillRect(0, 0, 256, 98)
    c.fillStyle = c.strokeStyle = '#fff'
    c.beginPath()
    c.arc(38, 19, 8, 0, Math.PI * 2)
    c.fill()
    c.lineWidth = 6
    c.beginPath()
    c.arc(40, 59, 23, 0.09, 4.27)
    c.moveTo(39, 30)
    c.lineTo(43, 52)
    c.lineTo(68, 52)
    c.lineTo(79, 75)
    c.lineTo(89, 71)
    c.moveTo(41, 39)
    c.lineTo(64, 39)
    c.stroke()
    label(c, 'エレベーター', 175, 31, 23, '#fff', 650, 'center', 142)
    label(c, 'Elevator', 175, 66, 24, '#fff', 500, 'center')
    stops.forEach(([floor, jp], i) => {
      const y = 258 - 64 * i
      c.fillStyle = '#bda88d'
      c.fillRect(8, y - 32, 240, 1)
      label(c, floor, 33, y, 31, wine, 700, 'center', 49)
      label(c, jp, 65, y, 19, ink, 650, 'left', 183)
    })
  }),
})

// Each 70 cm course is a stone slab in the gallery and a sheet of
// small glazed tiles at the bus stands. All four faces share the print.
function cladding(count: number) {
  const map = moduleCanvas(180, 180, (c) => {
    const r = random(671)
    c.fillStyle = '#988f86'
    c.fillRect(0, 0, 180, 180)
    const step = 180 / count
    for (let x = 0; x < 180; x += step)
      for (let y = 0; y < 180; y += step) {
        c.fillStyle = r() < 0.5 ? '#faf7f3' : '#fffefd'
        c.fillRect(x + 1, y + 1, step - 1, step - 1)
        c.fillStyle = '#82694344'
        c.fillRect(x + 1, y + step - 1, step - 1, 1)
      }
    for (let k = 0; k < 2200; k++) {
      c.fillStyle = '#72593413'
      c.fillRect(180 * r(), 180 * r(), count === 1 ? r() * 11 : 1, 0.9)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.42, emissive: 0x211c15, emissiveMap: map })
}
const stone = cladding(1),
  tile = cladding(5)

function brushed(door: boolean) {
  const w = door ? 240 : 64,
    h = door ? 884 : 192
  const map = moduleCanvas(w, h, (c) => {
    const r = random(286),
      sheen = c.createLinearGradient(0, 0, w, 0)
    const tones = ['#8f908b', '#e7e4da', '#bdc0bc', '#989c9d', '#d9d9cf', '#f4f2e7', '#82827e']
    tones.forEach((s, i) => sheen.addColorStop(i / (tones.length - 1), s))
    c.fillStyle = sheen
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w * 12; i++) {
      c.fillStyle = i % 2 ? '#fffbf41f' : '#202b3518'
      c.fillRect(w * r(), h * r() - 50, 0.4 + r(), 25 + r() * 85)
    }
    if (!door) return
    c.fillStyle = '#282924'
    for (const x of [0, 238]) c.fillRect(x, 0, 2, h)
    c.fillRect(0, 825, w, 2)
    c.fillStyle = '#353b4144'
    c.fillRect(0, 827, w, 57)
    // Opaque smoked glass keeps the empty shaft hidden when the car leaves.
    for (const [radius, color] of [
      [27, '#fcfaf0'],
      [25, '#747675'],
      [22, '#191c1d'],
      [18, '#293337'],
    ] as const) {
      c.fillStyle = color
      c.beginPath()
      c.roundRect(120 - radius, 135 - radius, radius * 2, 495 + 2 * radius, radius)
      c.fill()
    }
    c.fillStyle = '#c1e1e937'
    c.beginPath()
    c.moveTo(102, 234)
    c.lineTo(138, 198)
    c.lineTo(138, 315)
    c.lineTo(102, 351)
    c.fill()
    c.fillStyle = '#ffe4a4'
    c.fillRect(65, 678, 110, 29)
    label(c, 'ドアに注意', 120, 693, 17, ink, 700, 'center', 99)
  })
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.32,
    metalness: 0.36,
    emissive: 0x544e43,
    emissiveMap: map,
  })
}
const trim = brushed(false),
  leaves = brushed(true),
  leaf = new T.BoxGeometry(0.6, 2.21, 0.044)

export const herbisCabin = {
  name: 'HERBIS transfer cabin',
  leaf: leaves,
  captions: Object.fromEntries(stops.map(([floor, jp, en]): [string, [string, string]] => [floor, [jp, en]])),
  directory: print(444, 532, (c, w, h) => {
    c.fillStyle = '#faf6ed'
    c.fillRect(0, 0, w, h)
    c.fillStyle = wine
    c.fillRect(0, 0, w, 105)
    label(c, 'HERBIS', 23, 52, 50, 'white', 740)
    label(c, 'PLAZA ent', 419, 57, 31, 'white', 650, 'right')
    for (const [i, [floor, jp, en]] of stops.entries()) {
      const y = 166 + 111 * (2 - i)
      c.fillStyle = '#c3b097'
      c.fillRect(15, y + 48, 414, 2)
      label(c, floor, 66, y, 58, wine, 790, 'center', 98)
      label(c, jp, 130, y - 19, 34, ink, 750, 'left', 294)
      label(c, en, 130, y + 19, 26, ink, 560, 'left', 292)
    }
    label(c, '6-71', 222, 487, 49, ink, 840, 'center')
  }),
}

function shell(b: Batch, w: number, d: number, i: number) {
  const height = [4.34, 6, 3.89][i],
    rows = [6, 8, 5][i],
    cap = 0.11 + rows * 0.7,
    tint = [0xe3d3b6, 0xf5efde, 0xede4d5][i],
    face = i === 1 ? tile : stone
  const { brushedBronze } = oscRetailPbr()
  const { flamedGranite, paintedSteel } = jrPbr()
  const blackGranite = polishedBlackGraniteMat()
  const lowIron = archGlass()
  b.block(0, -0.008, 0, 2 * w, 0.016, 2 * d, 0x3b3c40, flamedGranite)
  b.block(0, (height + cap) / 2, 0, 2 * w, height - cap, 2 * d, 0xffffff, brushedBronze)
  // Sleek bronze crown reveal & architectural low-iron glass spandrel collar (strictly within v <= d + 0.048)
  if (height - cap > 0.08) {
    b.block(0, height - 0.024, 0, 2 * w + 0.036, 0.044, 2 * d + 0.036, 0x2e2a27, paintedSteel)
    b.block(0, cap + 0.022, 0, 2 * w + 0.028, 0.032, 2 * d + 0.028, 0xffffff, brushedBronze)
  }
  b.block(0, cap / 2, -d + 0.04, 2 * w, cap, 0.08, 0xffffff, blackGranite)
  b.block(0, (cap + 2.19) / 2, d - 0.025, 2 * w, cap - 2.19, 0.05, 0xffffff, blackGranite)
  // Architectural low-iron glass transom band above doorway header on front & upper shaft sides
  const glassLo = 2.68
  const glassHi = Math.min(cap - 0.04, height - 0.14)
  if (glassHi - glassLo > 0.35) {
    const gh = glassHi - glassLo
    const gy = (glassLo + glassHi) / 2
    b.block(0, gy, d + 0.026, 2 * w - 0.16, gh, 0.022, ARCH_GLASS_COLOR, lowIron)
    b.block(0, gy, -d - 0.022, 2 * w - 0.16, gh, 0.02, ARCH_GLASS_COLOR, lowIron)
    for (const s of sides) {
      b.block(s * (w + 0.022), gy, 0, 0.02, gh, 2 * d - 0.16, ARCH_GLASS_COLOR, lowIron)
      b.block(s * (w - 0.05), gy, d + 0.028, 0.06, gh + 0.04, 0.03, 0xffffff, brushedBronze)
    }
    b.block(0, glassHi + 0.015, d + 0.028, 2 * w - 0.06, 0.03, 0.032, 0xffffff, brushedBronze)
  }
  for (const s of sides) {
    b.block(s * (w - 0.05), cap / 2, 0.015, 0.1, cap, 2 * d - 0.13, 0xffffff, blackGranite)
    b.block((s * (w + 0.585)) / 2, 1.1, d - 0.025, w - 0.585, 2.2, 0.05, 0xffffff, blackGranite)
    if (i === 2) {
      b.block(0, cap + 0.063, s * d, w * 2, 0.029, 0.025, warm, glow)
      b.block(s * w, cap + 0.063, 0, 0.025, 0.029, 2 * d, warm, glow)
    }
  }
  for (let row = 0; row < rows; row++) {
    const y = 0.46 + row * 0.7
    for (const k of [-0.75, -0.25, 0.25, 0.75]) {
      if (row >= 3 || Math.abs(k) > 0.5) b.wall(k * w, y, d + 0.003, w / 2, 0.7, 0, face, tint)
      b.wall(k * w, y, -d - 0.003, w / 2, 0.7, Math.PI, face, tint)
      for (const s of sides) b.wall(s * (w + 0.003), y, k * d, d / 2, 0.7, (s * Math.PI) / 2, face, tint)
    }
  }
}

function callPanel(b: Batch, d: number, i: number, led: T.Material) {
  const x = 0.94
  const { brushedBronze } = oscRetailPbr()
  const { paintedSteel } = jrPbr()
  b.block(-x, 1.48, d + 0.014, 0.48, 0.54, 0.033, 0xffffff, brushedBronze)
  b.wall(-x, 1.48, d + 0.034, 0.455, 0.515, 0, directory)
  b.block(x, 1.253, d + 0.018, 0.254, 0.951, 0.043, silver, trim)
  b.block(x, 1.605, d + 0.033, 0.398, 0.171, 0.046, graphite, paintedSteel)
  b.wall(x, 1.605, d + 0.061, 0.36, 0.136, 0, led)
  for (const sign of sides) {
    if (i + sign < 0 || i + sign >= stops.length) continue
    const y = 1.036 + (i === 1 ? sign * 0.093 : 0)
    b.block(x, y, d + 0.045, 0.145, 0.144, 0.024, graphite, paintedSteel)
    b.block(x, y, d + 0.058, 0.12, 0.12, 0.012, 0xffffff, brushedBronze)
    for (const s of sides)
      b.block(x + s * 0.019, y, d + 0.066, 0.016, 0.062, 0.008, warm, glow, 0, 0, s * sign * 0.74)
  }
  for (const s of sides)
    for (let j = 0; j < 3; j++) {
      const u = x + s * 0.014,
        y = 1.32 + 0.027 * j
      b.pipe(u, y, d + 0.037, u, y, d + 0.049, 0.013, graphite, paintedSteel)
    }
}

export function herbisPortal(
  scene: T.Object3D,
  lift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> },
  index: number,
  led: T.Material,
) {
  const { shaft } = lift,
    d = shaft.depth / 2,
    g = new T.Group(),
    b = new Batch(g)
  g.name = 'HERBIS lift ' + lift.levels[index]
  g.position.set(lift.x, lift.levels[index], lift.z)
  g.rotation.y = shaft.yaw + (shaft.sides[index] < 0 ? Math.PI : 0)
  scene.add(g)
  shell(b, shaft.width / 2, d, index)
  callPanel(b, d, index, led)
  const { brushedBronze } = oscRetailPbr()
  const { paintedSteel, tactilePbr } = jrPbr()
  for (const s of sides) {
    b.block(s * 0.641, 1.115, d - 0.001, 0.112, 2.23, 0.109, 0xffffff, trim)
    b.block(s * 0.592, 1.095, d + 0.053, 0.014, 2.19, 0.009, graphite, paintedSteel)
  }
  b.block(0, 2.227, d - 0.001, 1.395, 0.074, 0.109, silver, steel)
  b.block(0, 2.21, d + 0.054, 1.159, 0.018, 0.007, warm, glow)
  b.block(0, 2.435, d + 0.025, 2.17, 0.397, 0.07, 0xffffff, brushedBronze)
  b.wall(0, 2.435, d + 0.064, 2.112, 0.343, 0, headers[index])
  b.block(0, 0.012, d - 0.032, 1.224, 0.027, 0.164, silver, steel)
  for (const z of [-0.09, -0.057, -0.024, 0.009]) b.block(0, 0.026, d + z, 1.17, 0.003, 0.007, graphite, paintedSteel)
  const v = d + shaft.approach
  tactile(b, 0, d + 0.05, 0, v - 0.174)
  b.block(0, 0.02, v, 1.41, 0.018, 0.348, 0xe5b432, tactilePbr)
  for (let j = -8; j <= 8; j++)
    for (let k = -2; k <= 2; k++)
      b.pipe(j * 0.081, 0.028, v + k * 0.068, j * 0.081, 0.043, v + k * 0.068, 0.034, 0xffdb58, tactilePbr)
  b.finish()

  const doors = sides.map((s) => {
    const door = new T.Mesh(leaf, leaves)
    // A 0.2 mm overlap seals the centre after the shaft's world transform.
    door.userData.slideClosedX = s * 0.2999
    door.userData.slideOpenX = s * 0.895
    door.position.set(door.userData.slideClosedX, 1.111, d - 0.078)
    g.add(door)
    return door
  })
  function slide(open: number) {
    for (const { position, userData } of doors)
      position.x = T.MathUtils.lerp(userData.slideClosedX, userData.slideOpenX, open)
  }
  return { g, slide }
}
