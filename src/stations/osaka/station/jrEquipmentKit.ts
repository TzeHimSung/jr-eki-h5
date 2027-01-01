import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Batch, glass, glow, label, moduleCanvas, onResetArt, rod16, solid, steel } from '../../../core/art.ts'
import { localPoint, type Seat } from '../../../core/world.ts'
import { signMaterial } from '../signage/index.ts'
import { jrPbr } from './jrPbrPalette.ts'
import type { ScreenKind } from './serviceScreenFaces.ts'
import { servicePanel } from './serviceScreens.ts'

type Site = { x: number; z: number; y?: number; yaw?: number }
type Cabinet = Site & { w: number; h: number; d: number }
const dark = 0x23292e, nickel = 0xc3cbcd, white = 0xf4f4ef
const chamfer = new RoundedBoxGeometry(1, 1, 1, 1, 0.09)
const ring = new T.TorusGeometry(0.466, 0.034, 5, 24)
const clear = glass.clone()
clear.name = 'JR low-iron equipment glazing'
clear.opacity = 0.13
clear.metalness = 0.12
clear.side = T.FrontSide

// Local +Z points at the customer. Flatten into the caller's batch, including
// platform Bay and shop-local frames; never allocate a group per appliance.
function mount(b: Batch, { x, y = 0, z, yaw = 0 }: Site, front = 0) {
  const point = (u: number, n: number) => localPoint(x, z, yaw, u, n + front)
  function part(u: number, v: number, n: number, w: number, h: number, d: number, color: number,
    material: T.Material = jrPbr().paintedSteel, pitch = 0, geo?: T.BufferGeometry) {
    const [a, c] = point(u, n)
    b.block(a, y + v, c, w, h, d, color, material, yaw, pitch, 0, geo)
  }
  function face(u: number, v: number, n: number, w: number, h: number, material: T.Material) {
    const [a, c] = point(u, n)
    b.wall(a, y + v, c, w, h, yaw, material)
  }
  function screen(kind: ScreenKind, u: number, v: number, n: number, w: number, h: number, pitch = 0) {
    const [a, c] = point(u, n)
    servicePanel(b, kind, a, y + v, c, w, h, yaw, pitch)
  }
  function reader(u: number, v: number, n: number, size: number) {
    part(u, v, n - 0.019, size * 1.13, 0.038, size * 1.13, dark, steel, Math.PI / 2, rod16)
    part(u, v, n + 0.003, size, size, size, 0x38dafa, glow, 0, ring)
    screen('reader', u, v, n + 0.006, size * 0.64, size * 0.47)
  }
  function slot(u: number, v: number, n: number, w: number) {
    part(u, v, n - 0.014, w, 0.066, 0.028, nickel, steel)
    part(u, v, n + 0.002, w - 0.026, 0.025, 0.007, 0x0c1115, solid)
    part(u, v + 0.021, n + 0.005, w * 0.72, 0.007, 0.008, 0x6ee5a9, glow)
  }
  return { part, face, screen, reader, slot }
}

const fareLight = new T.MeshBasicMaterial({
  name: 'JR fare adjustment canopy', toneMapped: false,
  map: moduleCanvas(384, 56, c => {
    c.fillStyle = '#ffda35'
    c.fillRect(0, 0, 384, 56)
    label(c, 'のりこし精算機', 192, 28, 43, '#172838', 840, 'center', 352)
  }),
})

// Origin is the front limit of the bay. Even the return sill and the
// lower edge of the inclined glass are set back from that plane.
export function jrFareMachine(b: Batch, site: Site) {
  const { part, face, screen, slot, reader } = mount(b, site)
  const { paintedSteel, matteRubber } = jrPbr()
  const yellow = 0xf6bc18, navy = 0x20354e
  part(0, 0.075, -0.248, 0.848, 0.15, 0.332, dark, matteRubber)
  part(0, 0.966, -0.32, 0.924, 1.69, 0.208, navy)
  part(0, 1.815, -0.219, 0.958, 0.198, 0.412, yellow, paintedSteel, 0, chamfer)
  face(0, 1.818, -0.009, 0.805, 0.119, fareLight)
  part(0, 1.711, -0.099, 0.811, 0.016, 0.105, 0xfff0c1, glow)
  for (const s of [-1, 1]) {
    part(s * 0.439, 0.919, -0.14, 0.056, 1.581, 0.184, navy, paintedSteel, 0, chamfer)
    part(s * 0.44, 1.46, -0.059, 0.042, 0.546, 0.037, yellow)
  }

  const pitch = -0.245
  part(-0.108, 1.349, -0.188, 0.616, 0.536, 0.104, dark, paintedSteel, pitch)
  screen('fare', -0.108, 1.364, -0.13, 0.536, 0.372, pitch)
  // Raised lip around the recessed LCD, in its own tilted plane.
  for (const s of [-1, 1]) {
    part(-0.108 + s * 0.289, 1.37, -0.111, 0.036, 0.456, 0.051, navy, paintedSteel, pitch)
    part(-0.108, 1.37 + s * 0.207, -0.111 + s * 0.207 * Math.tan(pitch),
      0.542, 0.034, 0.051, navy, paintedSteel, pitch)
  }
  part(0.308, 1.321, -0.158, 0.204, 0.778, 0.146, 0x49617a)
  part(0.309, 1.548, -0.078, 0.109, 0.032, 0.109, nickel, steel, Math.PI / 2, rod16)
  part(0.309, 1.548, -0.06, 0.012, 0.074, 0.006, dark, solid)
  reader(0.308, 1.273, -0.05, 0.171)
  slot(0.302, 1.035, -0.06, 0.207)
  part(-0.108, 0.984, -0.149, 0.615, 0.184, 0.156, navy)
  slot(-0.108, 1.004, -0.054, 0.324)
  part(0, 0.891, -0.124, 0.842, 0.045, 0.235, nickel, steel, 0, chamfer)
  part(0, 0.381, -0.147, 0.826, 0.496, 0.157, 0x344b64)
  part(0, 0.75, -0.206, 0.59, 0.248, 0.031, dark, matteRubber)
  for (const s of [-1, 1])
    part(s * 0.351, 0.747, -0.142, 0.136, 0.248, 0.16, navy)
  part(0, 0.641, -0.111, 0.592, 0.026, 0.192, nickel, steel, -0.145)
  part(0, 0.655, -0.019, 0.6, 0.051, 0.024, nickel, steel)
  part(0, 0.859, -0.084, 0.485, 0.012, 0.022, 0x78e9be, glow)
}

// A single print sheet for every bank, not a canvas or submission per door.
const lockerNumbers = new T.MeshBasicMaterial({
  name: 'JR numbered locker strips', toneMapped: false,
  map: moduleCanvas(640, 320, c => {
    for (let i = 0; i < 100; i++) {
      const x = (i % 10) * 64, y = Math.floor(i / 10) * 32
      c.fillStyle = '#f4cb38'
      c.fillRect(x, y, 64, 32)
      label(c, String(i + 1).padStart(3, '0'), x + 32, y + 16, 21, '#222426', 780, 'center', 58)
    }
  }),
})
const strips = new Map<string, T.BufferGeometry>()
onResetArt(() => strips.clear())

const lockerNotice = new T.MeshBasicMaterial({
  name: 'JR locker instruction card', toneMapped: false,
  map: moduleCanvas(144, 200, c => {
    c.fillStyle = '#f7f6ec'
    c.fillRect(0, 0, 144, 200)
    c.fillStyle = '#195682'
    c.fillRect(0, 0, 144, 36)
    label(c, 'ご利用案内', 72, 18, 21, '#ffffff', 740, 'center')
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#247991'
      c.fillRect(8, 47 + 38 * i, 25, 25)
      label(c, String(i + 1), 21, 60 + 38 * i, 18, '#ffffff', 750, 'center')
      c.fillStyle = '#576674'
      for (let j = 0; j < 3; j++) c.fillRect(41, 48 + 38 * i + j * 9, 93 - j * 9, 4)
    }
    c.fillStyle = '#ae3435'
    c.fillRect(0, 159, 144, 41)
    label(c, 'お忘れ物に注意', 72, 179, 17, '#ffffff', 730, 'center', 136)
  }),
})

type Locker = Cabinet & { cash?: boolean; code?: string; columns?: number; rows?: number }
export function jrLockers(b: Batch, bank: Locker) {
  const { w, d, h, cash, code, columns = Math.max(3, Math.round(w / 0.455)) } = bank
  const { part, face, screen, slot, reader } = mount(b, bank, d / 2)
  const pitch = (w - 0.038) / columns
  const top = h - 0.056
  // Light architectural warm-grey cabinet body matching real JR Osaka Station lockers
  // (locker_h_sakura.jpg, locker_g_sakura.jpg), keeping dark charcoal strictly on plinth & crown.
  part(0, h / 2, -(d + 0.092) / 2, w, h - 0.096, d - 0.092, 0xc2c4bf)
  part(0, 0.054, -d / 2, w - 0.008, 0.104, d - 0.02, 0x3b4045, steel)
  part(0, h - 0.027, -d / 2, w - 0.004, 0.054, d - 0.012, 0x4a4f54, steel)

  const key = [w, h, columns, bank.rows, cash].join(':')
  let print = strips.get(key)
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  for (let i = 0; i < columns; i++) {
    const x = pitch * (i - (columns - 1) / 2)
    if (!cash && i === Math.floor(columns / 2)) {
      part(x, (top + 0.11) / 2, -0.067, pitch - 0.009, top - 0.11, 0.071, 0x151a1e)
      const sw = Math.min(0.383, pitch - 0.051)
      screen('locker', x, top - 0.437, -0.024, sw, sw * 0.69)
      reader(x, top - 0.803, -0.023, Math.min(0.216, sw * 0.78))
      slot(x, top - 1.044, -0.017, sw * 0.82)
      part(x, 0.274, -0.035, pitch - 0.022, 0.308, 0.03, 0xd8dbd7)
      const name = code || 'IC'
      face(x, top - 0.127, -0.026, sw, sw * 0.44,
        signMaterial('jr-locker-' + name, 0.33, 0.145, (c, w, h) => {
          c.fillStyle = '#1b2026'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = '#f8f8f6'
          c.lineWidth = 3
          c.strokeRect(3, 3, w - 6, h - 6)
          label(c, name, w / 2, h / 2, h * 0.7, '#ffffff', 790, 'center', w * 0.86)
        }, { name: 'JR locker console ' + name, role: 'locker', texts: [name], minSide: 58 }))
      continue
    }
    const rows = bank.rows ?? [2, 3, 4, 3][i % 4]
    const unit = (top - 0.106) / rows
    for (let j = 0; j < rows; j++) {
      const edge = top - j * unit
      const y = edge - unit / 2
      // Return the door skin around the pull. Neither the stainless grip nor
      // the lens should stand proud of the neighbouring compartment.
      const span = pitch - 0.012, grip = x + span / 2 - 0.057
      const enamel = i % 3 ? 0xebece7 : 0xdfe1dc
      part(x - 0.045, y, -0.062, span - 0.09, unit - 0.012, 0.076, enamel)
      part(grip + 0.045, y, -0.062, 0.024, unit - 0.012, 0.076, enamel)
      part(grip, edge - 0.041, -0.062, 0.066, 0.07, 0.076, enamel)
      part(grip, y - 0.128, -0.062, 0.066, unit - 0.268, 0.076, enamel)
      part(grip, edge - 0.169, -0.085, 0.066, 0.186, 0.036, 0x171b1f, solid)
      part(grip, edge - 0.181, -0.047, 0.023, 0.102, 0.041, nickel, steel, 0, chamfer)
      part(grip, edge - 0.106, -0.049, 0.022, 0.037, 0.022,
        (i + j) % 3 ? 0x45db7c : 0xff4138, glow, Math.PI / 2, rod16)
      if (cash) {
        part(grip, edge - 0.303, -0.021, 0.043, 0.016, 0.043, nickel, steel, Math.PI / 2, rod16)
        part(grip, edge - 0.303, -0.012, 0.006, 0.026, 0.005, dark, solid)
      }
      if (!cash && j === 0 && i % 3 === 1) {
        const width = Math.min(0.23, pitch * 0.54)
        face(x - 0.038, edge - 0.274, -0.021, width, width * 200 / 144, lockerNotice)
      }
      if (print) continue
      const n = positions.length / 12, k = n * 4
      const u = (n % 10) / 10, v = 1 - Math.floor(n / 10) / 10
      const left = x - pitch * 0.41, right = left + Math.min(pitch * 0.33, 0.124)
      positions.push(left, edge - 0.088, 0, right, edge - 0.088, 0, right, edge - 0.03, 0, left, edge - 0.03, 0)
      uv.push(u + 0.003, v - 0.095, u + 0.097, v - 0.095, u + 0.097, v - 0.005, u + 0.003, v - 0.005)
      indices.push(k, k + 1, k + 2, k + 2, k + 3, k)
    }
  }
  if (!print) {
    print = new T.BufferGeometry()
    print.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    print.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    print.setIndex(indices)
    strips.set(key, print)
  }
  part(0, 0, -0.021, 1, 1, 1, 0xffffff, lockerNumbers, 0, print)
}

// Profiles run in the YZ plane; scale their height and reach separately
// so a compact platform pair can use the same frame as the longer hall rows.
function sideProfile(path: T.Shape) {
  return new T.ExtrudeGeometry(path, { depth: 1, bevelEnabled: false, curveSegments: 5 })
    .translate(0, 0, -0.5).rotateY(-Math.PI / 2)
}
const support = sideProfile(new T.Shape()
  .moveTo(0.39, 0).lineTo(-0.18, 0).quadraticCurveTo(-0.46, 0, -0.47, 0.31)
  .lineTo(-0.56, 1).lineTo(-0.49, 1).lineTo(-0.403, 0.32)
  .quadraticCurveTo(-0.38, 0.09, -0.18, 0.09).lineTo(0.39, 0.09))
const armrest = sideProfile(new T.Shape()
  .moveTo(-0.34, 0).lineTo(-0.34, 0.86).lineTo(-0.27, 1).lineTo(0.27, 1)
  .lineTo(0.36, 0.82).lineTo(0.36, 0).lineTo(0.303, 0).lineTo(0.303, 0.75)
  .lineTo(0.247, 0.86).lineTo(-0.242, 0.86).lineTo(-0.284, 0.785).lineTo(-0.284, 0))

type Bench = Cabinet & { seat: number; count: number; pitch: number }
// Origin at the row of seat centres, not the centre of the collision box.
export function jrBench(b: Batch, bench: Bench) {
  const { w, d, h, seat, count, pitch } = bench
  const { part } = mount(b, bench)
  const { architecturalWood, paintedSteel } = jrPbr()
  const slats = 5, step = d * 0.9 / slats
  for (let i = 0; i < slats; i++)
    part(0, seat - 0.028, (i - 2) * step + d * 0.032, w, 0.056, step - 0.009,
      i % 2 ? 0xffead4 : 0xfff6e9, architecturalWood)
  const backed = h > seat + 0.12
  const rise = (h - seat - 0.085) / 3
  if (backed) {
    for (let i = 0; i < 3; i++) {
      const v = seat + 0.078 + (i + 0.5) * rise
      part(0, v, -d * (0.347 + (v - seat) * 0.22), w - 0.016, rise - 0.014, 0.041,
        0xfff1df, architecturalWood, -0.12)
    }
  }
  const supports = Math.max(2, Math.ceil(w / 1.55))
  for (let i = 0; i < supports; i++) {
    const u = w * (i / (supports - 1) - 0.5) * 0.78
    part(u, 0.036, 0, 0.119, 0.072, d * 0.72, dark)
    part(u, seat / 2 - 0.012, 0, 0.079, seat - 0.138, d * 0.46, 0x383c40)
    if (backed) {
      part(u, seat - 0.091, 0, 0.058, h - seat + 0.075, d, dark, paintedSteel, 0, support)
      part(u, seat + 0.065 + rise * 1.5, -0.455 * d, 0.048, 2.57 * rise, 0.05, dark, paintedSteel, -0.12)
    }
  }
  part(0, seat - 0.094, 0.012, w - 0.064, 0.075, 0.105, 0x353a3f)
  if (backed) {
    for (let i = 0; i <= count; i++) {
      const u = T.MathUtils.clamp((i - count / 2) * pitch, 0.023 - w / 2, w / 2 - 0.023)
      part(u, seat - 0.016, 0, 0.043, 0.225, d, dark, paintedSteel, 0, armrest)
    }
  }
}

// World-space rows (including back-to-back islands) take their seat datum
// and divider pitch directly from the interactive seats.
export function jrBenchRows(b: Batch, seats: readonly Seat[], id: string, w: number, h: number,
  frame: Site = { x: 0, z: 0 }) {
  const bank = seats.filter(s => s.id.startsWith(id + ':'))
  const angle = frame.yaw ?? 0
  for (const yaw of new Set(bank.map(s => s.yaw))) {
    const row = bank.filter(s => s.yaw === yaw)
    const a = row[0], end = row[row.length - 1]
    const pitch = Math.hypot(end.x - a.x, end.z - a.z) / (row.length - 1)
    const [x, z] = localPoint(0, 0, -angle, (a.x + end.x) / 2 - frame.x, (a.z + end.z) / 2 - frame.z)
    jrBench(b, { x, y: a.y - (frame.y ?? 0), z, yaw: yaw - angle,
      w, h, d: 0.58, seat: a.height, count: row.length, pitch })
  }
}

const drinkPaint = new T.MeshStandardMaterial({
  name: 'JR backlit drink samples', roughness: 0.32, metalness: 0.13,
  map: moduleCanvas(128, 128, c => {
    const shade = c.createLinearGradient(0, 0, 128, 0)
    shade.addColorStop(0, '#aab4c0')
    shade.addColorStop(0.42, '#ffffff')
    shade.addColorStop(0.76, '#ffffff')
    shade.addColorStop(1, '#aab4c0')
    c.fillStyle = shade
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#697a88'
    for (const v of [6, 15, 100, 117]) c.fillRect(0, v, 128, 3)
    label(c, 'OSAKA', 64, 57, 22, '#24344a', 800, 'center', 105)
  }),
  emissive: 0x202228,
})
const can = new T.CylinderGeometry(0.49, 0.49, 1, 10).rotateY(Math.PI)
const bottle = new T.LatheGeometry([
  [0, 0], [0.42, 0], [0.49, 0.05], [0.49, 0.72], [0.25, 0.86], [0.25, 1], [0, 1],
].map(([x, y]) => new T.Vector2(x, y - 0.5)), 10).rotateY(Math.PI)
const flavors = [0x66ccff, 0x2579bd, 0x8fc64a, 0xd03432, 0xf5c650, 0xf8ecce, 0x34885d, 0xf48835, 0x613c32, 0x273d59]

export function jrDrinkMachine(b: Batch, bank: Cabinet & { variant?: number; platform?: boolean; bus?: boolean }) {
  const { w, h, d, variant = 0, platform, bus } = bank
  const { part, face, reader, slot } = mount(b, bank, d / 2)
  const casing = bus ? 0x214e79 : white
  const displayW = w - 0.126, base = 0.789, top = h - 0.249
  const row = (top - base) / 3
  part(0, 0.055, -d / 2, w - 0.052, 0.11, d - 0.105, dark)
  part(0, (h + 0.096) / 2, -(d + 0.159) / 2, w, h - 0.096, d - 0.159, casing)
  part(0, h - 0.126, -0.096, w - 0.004, 0.246, 0.173, casing)
  const title = bus ? 'DRINKS' : 'curico'
  face(0, h - 0.115, -0.007, Math.min(0.693, w - 0.062), 0.154,
    signMaterial('jr-drinks-' + title, 0.693, 0.154, (c, w, h) => {
      c.fillStyle = '#f2f7fa'
      c.fillRect(0, 0, w, h)
      label(c, title, w * 0.34, h * 0.46, h * 0.76, '#174277', 730, 'center', w * 0.57)
      label(c, 'ICOCA', w * 0.8, h * 0.56, h * 0.37, '#0084b9', 780, 'center', w * 0.32)
    }, { lit: true, name: 'JR ' + title + ' header', theme: 'jrWhite', role: 'vending', texts: [title, 'ICOCA'] }))
  for (const s of [-1, 1]) {
    part(s * (w / 2 - 0.032), (top + 0.096) / 2, -0.087, 0.062, top - 0.096, 0.166, casing)
    part(s * (displayW / 2 - 0.006), (top + base) / 2, -0.016, 0.012, top - base, 0.024, nickel, steel)
  }
  // Backlight, three shelves of physical samples and a single low-iron pane.
  const role = platform ? 'platform-vending' : 'vending-display'
  face(0, (top + base) / 2, -0.155, displayW, top - base,
    signMaterial('jr-drinks-light-' + role, 0.72, 0.88, (c, w, h) => {
      const light = c.createLinearGradient(0, 0, w, 0)
      light.addColorStop(0, '#35a9ee')
      light.addColorStop(0.49, '#b4edff')
      light.addColorStop(0.53, '#ffe8b0')
      light.addColorStop(1, '#f2b053')
      c.fillStyle = light
      c.fillRect(0, 0, w, h)
    }, { name: 'JR CURICO display', role, theme: 'jrWhite', lit: true, texts: ['CURICO'] }))
  const count = 2 * Math.max(3, Math.round(displayW / 0.18))
  const pitch = displayW / count
  for (let r = 0; r < 3; r++) {
    const y = base + r * row
    part(0, y + 0.026, -0.093, displayW, 0.052, 0.132, 0x303a45)
    part(0, y + row - 0.006, -0.084, displayW - 0.032, 0.011, 0.078, 0xe8fbff, glow)
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * pitch
      const k = i + 3 * r + variant
      const tall = k % 4 < 2
      const height = (row - 0.074) * (tall ? 0.93 : 0.72)
      const dia = Math.min(0.082, pitch * 0.79)
      part(x, y + 0.052 + height / 2, -0.092, dia, height, dia,
        flavors[k % flavors.length], drinkPaint, 0, tall ? bottle : can)
      const cap = tall ? 0.037 : dia
      part(x, y + 0.052 + height, -0.092, cap, tall ? 0.019 : 0.007, cap, tall ? white : nickel, steel, 0, can)
      part(x, y + 0.023, -0.025, pitch * 0.68, 0.026, 0.012,
        i < count / 2 ? 0x167ce1 : 0xf4402b, glow, 0, chamfer)
    }
  }
  part(0, (top + base) / 2, -0.01, displayW - 0.013, top - base, 0.008, 0xd9f4fa, clear)
  part(0, 0.609, -0.101, displayW, 0.36, 0.145, casing)
  part(0, 0.135, -0.097, displayW, 0.079, 0.169, dark)
  slot(-displayW * 0.275, 0.61, -0.019, 0.193)
  part(0, 0.61, -0.027, 0.096, 0.031, 0.096, nickel, steel, Math.PI / 2, rod16)
  part(0, 0.61, -0.009, 0.014, 0.063, 0.007, dark, solid)
  reader(displayW * 0.285, 0.613, -0.022, 0.202)
  part(0, 0.303, -0.139, displayW, 0.265, 0.069, 0x11191f, solid)
  part(0, 0.335, -0.068, displayW - 0.04, 0.194, 0.021, 0x34414c, steel, -0.21)
  part(0, 0.198, -0.085, displayW, 0.046, 0.155, dark)
  part(0, 0.237, -0.042, displayW * 0.88, 0.014, 0.026, nickel, steel)
}

const terminal = new T.MeshBasicMaterial({
  name: 'JR counter POS', toneMapped: false,
  map: moduleCanvas(240, 144, c => {
    c.fillStyle = '#e2ecf0'
    c.fillRect(0, 0, 240, 144)
    c.fillStyle = '#15588b'
    c.fillRect(0, 0, 240, 34)
    label(c, '大阪   OSAKA', 12, 17, 20, '#ffffff', 720)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#738997'
      c.fillRect(14, 54 + 23 * i, 106 - i * 13, 6)
      c.fillStyle = ['#327d90', '#2361a1', '#499371'][i]
      c.fillRect(149, 43 + i * 31, 79, 24)
    }
  }),
})
const plane = new T.PlaneGeometry()
type Counter = Site & {
  w: number; d: number; color: number
  windows: readonly number[]
  display: 'gateInfo' | 'window' | 'travel' | 'bus' | 'tourism'
}

// Origin is the top front arris. Split the solid surface around each tray
// so the brushed well actually lies below the counter, clear of the base.
export function jrCounter(b: Batch, counter: Counter) {
  const { part, screen } = mount(b, counter)
  const { w, d, color, windows, display } = counter
  const { paintedSteel, matteRubber } = jrPbr()
  const glazed = display === 'gateInfo' || display === 'bus'
  const split = display === 'gateInfo' ? -0.309 : -0.191
  const half = 0.177, depth = 0.328
  const slab = (u: number, n: number, span: number, reach: number) =>
    part(u, -0.028, n, span, 0.056, reach, color, solid)
  slab(0, -(d + depth) / 2, w, d - depth)
  slab(0, -0.022, w, 0.044)
  part(0, -0.063, -0.011, w - 0.061, 0.014, 0.014, 0xffe4b5, glow)
  let edge = -w / 2
  for (const u of windows) {
    slab((edge + u - half) / 2, -0.186, u - half - edge, 0.284)
    edge = u + half
    part(u, -0.04, -0.186, 0.354, 0.008, 0.284, 0x727e83, steel)
    part(u, -0.034, -0.186, 0.243, 0.005, 0.171, 0xcbd0cf, steel)
    for (const s of [-1, 1]) {
      part(u + s * 0.166, -0.017, -0.186, 0.022, 0.041, 0.28, nickel, steel)
      part(u, -0.016, -0.186 + s * 0.123, 0.31, 0.009, 0.052, nickel, steel, -s * 0.79)
      if (glazed) {
        const a = u + s * 0.394
        part(a, 0.016, split, 0.061, 0.032, 0.094, nickel, steel)
        for (const t of [-1, 1])
          part(a, 0.097, split + t * 0.02, 0.041, 0.162, 0.013, nickel, steel)
      }
    }
    // Tilt the screen, housing and cover together about the same axis.
    const v = display === 'travel' ? 0.35 : 0.26
    const n = -Math.min(d - 0.131, 0.642)
    const pitch = -0.25
    const x = u - 0.241
    part(x, 0.013, n, 0.268, 0.026, 0.192, dark, paintedSteel, 0, chamfer)
    part(x, v / 2, n - 0.044, 0.075, v, 0.04, nickel, steel)
    part(x, v, n, 0.422, 0.282, 0.04, dark, paintedSteel, pitch, chamfer)
    if (display === 'bus' || display === 'tourism')
      part(x, v + 0.006, n + 0.024, 0.382, 0.232, 1, 0xffffff, terminal, pitch, plane)
    else screen(display, x, v + 0.006, n + 0.024, 0.382, 0.232, pitch)

    const printer = u + 0.26
    part(printer, 0.079, n, 0.215, 0.158, 0.248, 0x474f53, paintedSteel, 0, chamfer)
    part(printer, 0.157, n, 0.206, 0.042, 0.227, white, paintedSteel, -0.1, chamfer)
    part(printer, 0.11, n + 0.124, 0.172, 0.022, 0.013, dark, matteRubber)
    part(printer, 0.102, n + 0.151, 0.131, 0.005, 0.062, 0xfff9db, solid, 0.27)
    part(printer + 0.083, 0.063, n + 0.126, 0.015, 0.009, 0.007, 0x63d880, glow)
  }
  slab((edge + w / 2) / 2, -0.186, w / 2 - edge, 0.284)

  if (glazed) return
  const tall = display === 'window'
  const height = tall ? 0.838 : 0.435
  for (let i = 0; i <= windows.length; i++) {
    const u = i === 0 ? -w / 2 + 0.048 : i === windows.length ? w / 2 - 0.048 : (windows[i - 1] + windows[i]) / 2
    part(u, height / 2 + 0.012, -0.484, 0.014, height, 0.833, 0xb9d9dc, clear)
    part(u, height / 2, -0.061, 0.032, height, 0.029, nickel, steel)
    for (const n of [-0.18, -0.79]) {
      part(u, 0.009, n, 0.084, 0.018, 0.069, nickel, steel)
      for (const s of [-1, 1]) part(u + s * 0.015, 0.053, n, 0.013, 0.087, 0.055, nickel, steel)
    }
  }
}

const streams = [
  { name: '燃えるごみ', color: 0xc34137 },
  { name: 'ペットボトル・缶', color: 0x147bbd },
  { name: '新聞・雑誌', color: 0x24845a },
]
const binLegend = new T.MeshBasicMaterial({
  name: 'JR recycling labels', toneMapped: false,
  map: moduleCanvas(672, 66, c => {
    for (const [i, { name, color }] of streams.entries()) {
      c.fillStyle = '#' + color.toString(16)
      c.fillRect(i * 224, 0, 224, 66)
      label(c, name, i * 224 + 112, 33, 34, '#ffffff', 780, 'center', 208)
    }
  }),
})
const bag = new T.CylinderGeometry(0.49, 0.36, 1, 14, 3)
const vertices = bag.getAttribute('position')
for (let i = 0; i < vertices.count; i++) {
  const fold = 1 + 0.061 * Math.cos(6 * Math.atan2(vertices.getX(i), vertices.getZ(i)) + vertices.getY(i))
  vertices.setXYZ(i, vertices.getX(i) * fold, vertices.getY(i), vertices.getZ(i) * fold)
}
bag.computeVertexNormals()

// Actual holes with a dark chute below, rather than black discs pasted on the lid.
function binLid(stream: number, aspect = 1) {
  const shape = new T.Shape().moveTo(-0.5, -0.5).lineTo(0.5, -0.5).lineTo(0.5, 0.5).lineTo(-0.5, 0.5)
  const hole = new T.Path()
  if (stream === 1) hole.absellipse(0, 0, 0.322, 0.322 * aspect, 0, Math.PI * 2, false, 0)
  else {
    const dy = stream === 0 ? 0.136 : 0.063
    hole.moveTo(-0.36, -dy).lineTo(-0.36, dy).lineTo(0.36, dy).lineTo(0.36, -dy)
  }
  shape.holes.push(hole)
  return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 10 })
}
const wideSlot = binLid(0), paperSlot = binLid(2)
const bottleSlots = new Map<number, T.ExtrudeGeometry>()
onResetArt(() => bottleSlots.clear())
export function jrRecycling(b: Batch, cabinet: Cabinet) {
  const { w, h, d } = cabinet
  const { part, face } = mount(b, cabinet)
  const body = h - 0.274, pitch = -1.14, cell = w / 3
  part(0, 0.045, 0, w - 0.012, 0.09, d - 0.016, dark)
  part(0, body / 2 + 0.073, 0, w - 0.026, body - 0.042, d - 0.025, 0xc3e9ea, clear)
  for (const s of [-1, 1]) for (const t of [-1, 1])
    part(s * (w / 2 - 0.016), body / 2 + 0.055, t * (d / 2 - 0.016), 0.031, body, 0.031, nickel, steel)
  part(0, body + 0.053, 0, w, 0.092, d - 0.01, nickel, steel)
  face(0, body + 0.054, d / 2 - 0.002, w - 0.012, 0.063, binLegend)
  const length = Math.min(0.372, d * 0.76)
  // Compensate for the lid's unequal instance axes so PET mouths stay round.
  const aspect = (cell - 0.005) / length
  let opening = bottleSlots.get(aspect)
  if (!opening) {
    opening = binLid(1, aspect)
    bottleSlots.set(aspect, opening)
  }
  const lids = [wideSlot, opening, paperSlot]
  const rise = length * Math.cos(pitch)
  const cy = h - 0.027 - rise / 2
  const z = d / 2 + length * Math.sin(pitch) / 2 - 0.023
  const back = z + length * Math.sin(pitch) / 2
  part(0, h - 0.104, (back - d / 2) / 2, w - 0.008, 0.168, back + d / 2, 0x657078, steel)
  for (const [i, { color }] of streams.entries()) {
    const u = (i - 1) * cell
    part(u, (body + 0.118) / 2, 0, cell * 0.81, body - 0.085, d * 0.76, 0xf2f4ee, solid, 0, bag)
    part(u, cy, z, cell - 0.005, length, 0.019, color, jrPbr().paintedSteel, pitch, lids[i])
    part(u, cy - 0.024, z - 0.011, cell - 0.006, length, 0.046, dark, solid, pitch)
  }
}
