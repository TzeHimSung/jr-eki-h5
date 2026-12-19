import * as T from 'three'
import { Batch, canvas, glass, glow, label, random, solid, steel, warm } from '../../core/art.ts'
import { umedaHangingSign } from './signage/index.ts'
import type { Pos, Point } from '../../core/world.ts'
import { ship, cellarRows } from './plazaLayout.ts'
import { showcases } from './showcases.ts'

const frame = 0x283438,
  bar = 0x767e78,
  oak = 0x95613d,
  marble = 0xdcd6c3
const pi = Math.PI

// Narrow dimensional lettering on the sloping steel elevations. Only the
// ink is opaque; lit rooms and reflections continue between the letters.
function letters(text: string, worldW: number, worldH: number) {
  const aspect = Math.max(1, worldW / Math.max(0.1, worldH))
  const w = 2048
  const h = Math.max(128, Math.round(w / aspect))
  const map = canvas(w, h, (c) => {
    label(c, text, w / 2, h * 0.52, h * 0.82, '#fffcea', 520, 'center', w * 0.96)
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.35, color: new T.Color(1.91, 1.86, 1.78) })
}

function vessel(g: T.Group) {
  const b = new Batch(g),
    detail = new Batch(g)
  const shipGlass = glass.clone()
  shipGlass.opacity = 0.19
  shipGlass.side = T.FrontSide
  shipGlass.color.set(0x83ced7)
  // The two end walls rake in under the roof, not straight up.
  for (const [x, dir] of [
    [-19.82, -1],
    [23.78, 1],
  ]) {
    const end = x - dir * 6.76
    const slope = Math.atan(6.76 / 12.3)
    for (let j = 0; j < 9; j++) {
      const z = (j - 4) * 1.25
      b.block((x + end) / 2, 6.15, z, 0.088, 14.02, 1.204, 0xd4f6ff, shipGlass, 0, 0, dir * slope)
      b.pipe(x, 0, z - 0.62, end, 12.3, z - 0.62, 0.174, frame, steel, true)
      b.pipe(x + dir * 0.46, 0, z - 0.62, end + dir * 0.46, 12.49, z - 0.62, 0.098, bar, steel, true)
    }
    for (let j = 1; j <= 10; j++) {
      const h = j * 1.135
      b.block(x - dir * h * 0.55, h, 0, 0.18, 0.122, 11.4, frame, steel)
    }
    for (const side of [-1, 1]) {
      const z = side * 5.64
      b.pipe(x, 0, z, end, 12.4, z, 0.36, bar, steel, true)
      b.pipe(x, 0, z, end, 12.4, z, 0.081, 0xc6d7c8, glow)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const x = 2 + (i - 11.5) * 1.797
      const height = Math.min(12.3, Math.max(1.6, (21.81 - Math.abs(x - 2)) / 0.55))
      const lean = (x - 2) * 0.125
      b.block(x, height / 2, s * 5.51, 1.78, height, 0.052, 0xabdbdb, shipGlass)
      b.block(x - 0.89, height / 2, s * 5.56, 0.113, height, 0.119, frame, steel)
      b.pipe(x, 0, s * 5.82, x - (lean * height) / 12.3, height, s * 5.82, 0.153, bar, steel, true)
      if (i % 2 === 0) {
        b.block(x, 0.16, s * 5.827, 0.34, 0.311, 0.33, 0x555f63, steel)
        for (const d of [-0.117, 0.117])
          detail.pipe(x + d, 0.145, s * 6.01, x + d, 0.145, s * 5.94, 0.035, steelColor, steel)
      }
    }
    for (let k = 0; k < 10; k++) {
      const y = 0.46 + 1.25 * k,
        len = 43.51 - 1.086 * y
      b.block(2, y, s * 5.57, len, k === 4 ? 0.754 : 0.1, 0.21, frame, steel)
      if (k === 4) b.block(2, y - 0.39, s * 5.77, len, 0.051, 0.13, 0xd6f6ec, glow)
    }
    b.wall(1.9, 5.46, s * 5.952, 11.82, 0.92, s > 0 ? 0 : pi, letters('UMEKITA SHIP HALL', 11.82, 0.92))
    b.block(-8.1, 3.6, s * 6.018, 8.7, 1.17, 0.146, 0x242826, steel)
    b.wall(-8.1, 3.592, s * 6.112, 7.1, 0.63, s > 0 ? 0 : pi, letters('GARB MONAQUE', 7.1, 0.63))
  }
  for (const y of [5.43, 12.38]) {
    const len = 43.3 - 1.078 * y
    b.block(2, y, 0, len, 0.41, 11.53, frame, steel)
    for (let k = 0; k < 17; k++) {
      const x = 2 + len * (k / 17 - 0.47)
      b.block(x, y - 0.42, 0, 0.164, 0.5, 10.69, 0x3c4949, steel)
      for (const s of [-1, 1]) b.block(x, y - 0.684, s * 2.71, 0.083, 0.074, 4.5, 0xffdaa1, glow)
    }
  }
  // The rented hall is visible through the upper windows, but not a
  // shortcut across the building.
  for (const s of [-1, 1]) {
    b.block(
      2,
      8.83,
      3.14 * s,
      26,
      6.38,
      0.121,
      0x82654d,
      new T.MeshStandardMaterial({ emissive: 0xc17843, emissiveIntensity: 0.53 }),
    )
    for (let i = -42; i <= 42; i++) {
      const x = 2 + i * 0.303
      b.block(x, 8.71, 3.25 * s, 0.088, 6.47, 0.16, 0x3a4546, steel)
      if (i % 4 === 0) b.block(x, 11.57, 3.36 * s, 1.19, 0.158, 0.092, warm, glow)
    }
  }
  for (let j = 0; j <= 24; j++) b.block(2, 12.62, (j - 12) * 0.46, 30.2, 0.095, 0.028, bar, steel)
  b.block(2, 12.95, 0, 30.4, 0.594, 0.85, frame, steel)
  b.block(2, 0.084, 0, 43.3, 0.19, 11.12, 0x66554c)
  const woodLight = new T.MeshStandardMaterial({ emissive: 0x7e4721, emissiveIntensity: 0.76 })
  const woodPanel = new T.MeshStandardMaterial({ emissive: 0xd0793b, emissiveIntensity: 0.62 })
  b.block(2, 2.44, 0, 30.95, 4.772, 0.114, 0xffe0c5, woodPanel)
  for (const z of [-1.9, 1.9]) {
    b.block(1.8, 0.73, z, 25, 1.1, 1.17, 0x845736, woodLight)
    b.block(1.8, 1.313, z, 25.11, 0.096, 1.25, marble)
    for (const y of [1.85, 2.46, 3.06]) {
      b.block(1.8, y, z * 0.53, 24.76, 0.096, 0.43, oak)
      b.block(1.8, y - 0.053, z * 0.56, 24.61, 0.046, 0.073, warm, glow)
      for (let i = 0; i < 84; i++) {
        const x = -10.2 + i * 0.289
        const bottle = [0x38463b, 0x693d2e, 0xb68844, 0x6d7964, 0x282b2b][i % 5]
        detail.pipe(x, y + 0.064, z * 0.54, x, y + 0.34, z * 0.54, 0.126, bottle)
        detail.pipe(x, y + 0.34, z * 0.54, x, y + 0.455, z * 0.54, 0.056, bottle)
        detail.pipe(x, y + 0.107, z * 0.54, x, y + 0.235, z * 0.54, 0.132, marble)
      }
    }
  }
  for (let i = -6; i < 8; i++) {
    const x = 1.1 + i * 2.46
    for (const s of [-1, 1]) {
      const z = s * 4.1
      detail.pipe(x, 0.15, z, x, 0.913, z, 0.083, frame, steel)
      detail.pipe(x, 0.87, z, x, 0.95, z, 0.919, marble)
      detail.pipe(x, 3.19, z, x, 4.97, z, 0.034, frame)
      detail.pipe(x, 3.12, z, x, 3.34, z, 0.476, 0x845838, steel)
      detail.pipe(x, 3.058, z, x, 3.12, z, 0.384, 0xffcd81, glow)
      for (const d of [-1, 1]) {
        const u = x + d * 0.69
        detail.block(u, 0.59, z, 0.44, 0.078, 0.461, oak)
        detail.block(u + d * 0.23, 0.941, z, 0.063, 0.37, 0.471, 0x68472e)
        for (const t of [-1, 1]) detail.pipe(u + 0.18 * t, 0.176, z, u + 0.18 * t, 0.571, z, 0.041, frame)
        detail.pipe(x + 0.214 * d, 0.956, z, x + 0.214 * d, 1.108, z, 0.129, marble)
      }
    }
  }
  for (const x of [-12.5, 0, 13])
    for (const s of [-1, 1]) b.pipe(x, 0.18, s * 3.19, x, 5.23, s * 3.19, 0.26, frame, steel)
  b.finish()
  detail.finish(54)
}
const steelColor = 0xbec5bc

// 60 x 35 m event oval, set along the southwest-to-northeast axis. Keep
// the December view unprogrammed: no rink, stages or seasonal advertising.
function ellipse(g: T.Group) {
  const b = new Batch(g)
  const white = 0xdcdad0
  const rng = random(7123)
  const granite = canvas(1024, 1024, (c) => {
    c.fillStyle = '#76736e'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 12; j++) {
        c.fillStyle = ['#d3ccc1', '#c9bdae', '#d7d1c5', '#c8bfb3', '#dcd5c9'][Math.floor(rng() * 5)]
        c.fillRect(i * 128, (j * 1024) / 12, 127.42, 84.62)
      }
    for (let i = 0; i < 60000; i++) {
      c.fillStyle = i % 2 ? '#4b39302b' : '#ffffff4b'
      c.fillRect(rng() * 1024, rng() * 1024, 1.5, 1.5)
    }
  })
  granite.wrapS = granite.wrapT = T.RepeatWrapping
  granite.repeat.set(8, 7)
  granite.anisotropy = 8
  const stone = new T.MeshStandardMaterial({ map: granite, roughness: 0.64 })
  const oval = new T.Mesh(new T.CircleGeometry(1, 148), stone)
  oval.scale.set(30, 17.5, 1)
  oval.rotation.x = -pi / 2
  oval.position.y = 0.012
  oval.receiveShadow = true
  g.add(oval)
  for (let i = 0; i < 172; i++) {
    const a = ((i + 0.5) * 2 * pi) / 172
    const yaw = Math.atan2(-17.5 * Math.cos(a), -30 * Math.sin(a))
    const len = (Math.hypot(17.5 * Math.cos(a), 30 * Math.sin(a)) * 2 * pi) / 172
    b.block(30 * Math.cos(a), 0.017, 17.5 * Math.sin(a), len + 0.023, 0.015, 0.13, white, solid, yaw)
    b.block(30.16 * Math.cos(a), 0.021, 17.65 * Math.sin(a), len + 0.046, 0.013, 0.083, 0x554f4b, steel, yaw)
  }
  // Flush lens bezels, each only a few cm across.
  for (let i = -15; i <= 15; i++)
    for (let j = -10; j <= 10; j++) {
      const x = i * 1.91,
        z = j * 1.66
      if ((x / 29.93) ** 2 + (z / 17.36) ** 2 > 1) continue
      b.block(x, 0.014, z, 0.089, 0.009, 0.089, bar, steel)
      b.block(x, 0.02, z, 0.047, 0.004, 0.047, (i + j) % 4 ? 0x8b785a : 0xffce72, glow)
    }
  b.finish(112)
}

function waterfall(g: T.Group) {
  const b = new Batch(g),
    r = random(820)
  const noise = canvas(512, 512, (c) => {
    c.fillStyle = '#3f5e65'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 15000; i++) {
      const x = r() * 512,
        y = r() * 512
      c.fillStyle = i % 4 ? '#b4dde952' : '#efffffbd'
      c.fillRect(x, y, 1.6, r() * 21)
    }
  })
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.repeat.set(4, 0.4)
  const foam = new T.MeshBasicMaterial({ map: noise, color: 0xd0eef5, side: T.DoubleSide })
  const landing = new T.MeshStandardMaterial({ color: 0x3b6069, metalness: 0.28, roughness: 0.17 })
  for (let i = 0; i < 26; i++) {
    const x = -103.33 + i * 0.903
    const y = 0.031 - i * 0.227
    const z0 = Math.max(-149.3, -141.9 - (x + 107.3) * 1.474, -147.54 + (x + 95) * 0.078)
    const z1 = -139.62
    const z = (z0 + z1) / 2,
      len = z1 - z0
    b.block(x, y - 3, z, 0.91, 5.98, len, 0x464845)
    b.block(x, y, z, 0.913, 0.039, len, 0xbed8e2, landing)
    b.block(x + 0.46, y - 0.11, z, 0.024, 0.224, len, 0xffffff, foam)
    b.block(x + 0.434, y + 0.015, z, 0.053, 0.025, len, 0x98cedc, glow)
    for (const offset of [-0.5, 0.5]) {
      b.block(x, y + 0.053, z + len * offset, 0.931, 0.21, 0.136, 0xab9c88)
      b.block(x, y + 0.171, z + len * offset, 0.94, 0.045, 0.203, marble)
    }
  }
  b.block(-79.84, -5.965, -143.3, 1.437, 0.09, 6.9, 0x658992, landing)
  b.block(-79.24, -5.89, -143.3, 0.23, 0.25, 7.96, marble)
  // Open-air court reveals the full thickness of the ground slab.
  const arc: Point[] = [
    [-109.4, -139.4],
    [-73.3, -139.5],
    [-70.6, -143.1],
    [-73.5, -144.7],
    [-76.1, -146.6],
    [-78.2, -148.9],
    [-79.6, -151.3],
  ]
  for (let i = 1; i < arc.length; i++) {
    const [x, z] = arc[i - 1],
      [X, Z] = arc[i],
      len = Math.hypot(X - x, Z - z)
    const a = Math.atan2(z - Z, X - x)
    b.block((x + X) / 2, -0.82, (z + Z) / 2, len + 0.041, 1.72, 0.28, marble, solid, a)
    b.block((x + X) / 2, -1.58, (z + Z) / 2, len + 0.023, 0.085, 0.36, 0xffde92, glow, a)
    b.block((x + X) / 2, 0.59, (z + Z) / 2, len, 1.086, 0.045, 0x9faea9, glass, a)
    const n = Math.ceil(len / 1.75)
    b.pipe(x, 1.15, z, X, 1.15, Z, 0.085, bar, steel)
    for (let j = 0; j < n; j++) {
      const u = x + ((X - x) * j) / n,
        v = z + ((Z - z) * j) / n
      b.pipe(u, 0.014, v, u, 1.17, v, 0.063, bar, steel)
    }
  }
  for (const x of [-94, -89, -84]) {
    b.block(x, -3.38, -139.9, 3.55, 0.07, 0.244, 0xe0cd94, glow)
  }
  b.finish(110)
  return (time: number) => {
    noise.offset.y = time * 0.61
  }
}

// Fabrice Hyber's 3.5 m emerald-green water-spouting bear sculpture ("TED HYBER")
// standing in the headwater reflecting basin of Umekita Plaza's stepped cascade,
// wearing its mid-December winter scarf.
function tedHyber(g: T.Group) {
  const b = new Batch(g)
  const bearMat = new T.MeshStandardMaterial({
    color: 0x1d8e52,
    roughness: 0.24,
    metalness: 0.08,
    emissive: 0x0b341d,
    emissiveIntensity: 0.55,
  })
  const darkGloss = new T.MeshStandardMaterial({
    color: 0x14181a,
    roughness: 0.2,
    metalness: 0.2,
  })
  const scarfRed = new T.MeshStandardMaterial({
    color: 0x9e1f27,
    roughness: 0.78,
    emissive: 0x2c090c,
    emissiveIntensity: 0.35,
  })
  const scarfGold = new T.MeshStandardMaterial({
    color: 0xdcb45c,
    roughness: 0.55,
    emissive: 0x4b3812,
    emissiveIntensity: 0.3,
  })
  const waterPool = new T.MeshStandardMaterial({
    color: 0x2c6170,
    roughness: 0.14,
    metalness: 0.35,
    emissive: 0x16424e,
    emissiveIntensity: 0.45,
  })
  const sphere = new T.SphereGeometry(0.5, 22, 16)
  const ringGeo = new T.RingGeometry(0.42, 0.5, 28)

  // Shallow dark-granite reflecting basin crowning the cascade headwater
  b.block(0, 0.12, 0, 3.72, 0.24, 3.72, 0x3b3d3e, solid)
  b.block(0, 0.255, 0, 3.34, 0.04, 3.34, 0x5c96a4, waterPool)
  for (const s of [-1, 1]) {
    b.block(s * 1.76, 0.265, 0, 0.22, 0.08, 3.76, marble, solid)
    b.block(0, 0.265, s * 1.76, 3.32, 0.08, 0.22, marble, solid)
    b.block(s * 1.62, 0.285, 0, 0.03, 0.025, 3.24, 0x9ce3f0, glow)
  }
  // Submerged dark basalt plinth beneath the bear's feet
  b.block(0, 0.33, 0, 1.46, 0.12, 1.46, 0x2e3133, solid)

  // Sculptural 3.5 m standing emerald bear (facing local +Z)
  // Legs & rounded paws
  for (const s of [-1, 1]) {
    b.block(s * 0.34, 0.52, 0.06, 0.42, 0.3, 0.58, 0xffffff, bearMat, 0, 0, 0, sphere)
    b.pipe(s * 0.34, 0.55, 0, s * 0.31, 1.18, 0, 0.44, 0xffffff, bearMat)
    b.block(s * 0.33, 0.92, 0, 0.47, 0.58, 0.48, 0xffffff, bearMat, 0, 0, 0, sphere)
  }
  // Plump lower belly, chest & shoulders
  b.block(0, 1.54, 0, 1.38, 1.36, 1.24, 0xffffff, bearMat, 0, 0, 0, sphere)
  b.block(0, 2.16, -0.02, 1.24, 1.02, 1.08, 0xffffff, bearMat, 0, 0, 0, sphere)
  b.block(0, 1.16, -0.56, 0.3, 0.28, 0.28, 0xffffff, bearMat, 0, 0, 0, sphere) // bear tail
  // Expressive slightly outstretched arms & paws
  for (const s of [-1, 1]) {
    b.pipe(s * 0.54, 2.34, 0.02, s * 0.88, 1.68, 0.26, 0.34, 0xffffff, bearMat, true)
    b.block(s * 0.88, 1.66, 0.28, 0.38, 0.36, 0.4, 0xffffff, bearMat, 0, 0, 0, sphere)
  }
  // Rounded bear head, twin ears, snout & facial features
  b.block(0, 2.94, 0.06, 1.04, 0.96, 1.0, 0xffffff, bearMat, 0, 0, 0, sphere)
  b.block(0, 2.86, 0.54, 0.5, 0.4, 0.44, 0xffffff, bearMat, 0, 0, 0, sphere)
  b.block(0, 2.94, 0.74, 0.16, 0.12, 0.12, 0xffffff, darkGloss, 0, 0, 0, sphere)
  for (const s of [-1, 1]) {
    b.block(s * 0.38, 3.38, 0.02, 0.32, 0.32, 0.22, 0xffffff, bearMat, 0, 0, 0, sphere)
    b.block(s * 0.22, 3.04, 0.49, 0.09, 0.09, 0.09, 0xffffff, darkGloss, 0, 0, 0, sphere)
  }

  // Mid-December festive red-and-gold winter scarf wrapped around TED HYBER's neck
  b.pipe(0, 2.48, 0.04, 0, 2.66, 0.04, 1.06, 0xffffff, scarfRed)
  b.pipe(0, 2.54, 0.04, 0, 2.6, 0.04, 1.09, 0xffffff, scarfGold)
  b.block(0.32, 2.08, 0.54, 0.24, 0.82, 0.12, 0xffffff, scarfRed, -0.14, 0.18, -0.1)
  b.block(0.35, 1.72, 0.6, 0.25, 0.1, 0.13, 0xffffff, scarfGold, -0.14, 0.18, -0.1)
  b.block(-0.18, 2.18, 0.56, 0.22, 0.64, 0.11, 0xffffff, scarfRed, 0.12, 0.2, 0.08)

  // Bronze title plaque on the promenade-facing rim
  const plaqueMap = canvas(512, 160, (c) => {
    c.fillStyle = '#252627'
    c.fillRect(0, 0, 512, 160)
    c.strokeStyle = '#c5a56d'
    c.lineWidth = 6
    c.strokeRect(8, 8, 496, 144)
    label(c, 'TED HYBER  テッド・イベール', 256, 62, 34, '#f7efd8', 700, 'center', 460)
    label(c, 'Fabrice Hyber · Umekita Plaza', 256, 114, 24, '#d3c4a4', 520, 'center', 460)
  })
  b.block(0, 0.36, 1.76, 1.24, 0.36, 0.22, 0x2b2d2f, steel)
  b.wall(0, 0.36, 1.882, 1.16, 0.32, 0, new T.MeshBasicMaterial({ map: plaqueMap }))
  b.finish(145)

  // Animated shimmering water jet arching from TED HYBER's snout into the basin
  const jetMat = new T.MeshBasicMaterial({
    color: 0xdff9ff,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  })
  const jetGroup = new T.Group()
  jetGroup.name = 'TED HYBER water arc'
  g.add(jetGroup)
  const drops: { mesh: T.Mesh; phase: number }[] = []
  const dropGeo = new T.SphereGeometry(0.068, 8, 6)
  for (let i = 0; i < 22; i++) {
    const m = new T.Mesh(dropGeo, jetMat)
    jetGroup.add(m)
    drops.push({ mesh: m, phase: i / 22 })
  }
  const ripples: { mesh: T.Mesh; phase: number }[] = []
  const rippleMat = new T.MeshBasicMaterial({
    color: 0xeafbff,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: T.DoubleSide,
  })
  for (let i = 0; i < 3; i++) {
    const m = new T.Mesh(ringGeo, rippleMat)
    m.rotation.x = -pi / 2
    m.position.set(0, 0.295, 1.46)
    jetGroup.add(m)
    ripples.push({ mesh: m, phase: i / 3 })
  }
  return (time: number) => {
    for (const d of drops) {
      const t = (time * 0.85 + d.phase) % 1
      const z = 0.72 + t * 0.78
      const y = 2.84 - 2.55 * t * t + 0.22 * t
      d.mesh.position.set(0, y, z)
      const s = 0.82 + 0.52 * t
      d.mesh.scale.set(s, s * 1.45, s)
    }
    for (const r of ripples) {
      const t = (time * 0.55 + r.phase) % 1
      const scale = 0.22 + t * 1.25
      r.mesh.scale.set(scale, scale, 1)
    }
  }
}
function cellar(g: T.Group) {
  const b = new Batch(g)
  for (let j = 0; j < 22; j++) {
    const x = -68.2 + j * 2.42
    if (x > -30) continue
    for (const z of [-149, -185]) {
      if (z < -180 && x < -59) continue
      b.block(x, -1.84, z, 0.084, 0.14, 6.5, frame, steel)
      b.block(x, -1.922, z, 0.049, 0.05, 6.1, warm, glow)
      for (const d of [-1, 1]) b.block(x + d * 0.137, -1.86, z, 0.067, 0.208, 6.48, oak)
    }
  }
  for (const [x, z, yaw, d] of [
    [-63.4, -173.2, 0, 19.1],
    [-21, -168, 0.53, 23.8],
    [-33.21, -149, -0.54, 12.7],
  ]) {
    for (let k = -4; k <= 4; k++) {
      const u = x + Math.cos(yaw) * k * 0.58,
        v = z - Math.sin(yaw) * k * 0.58
      b.block(u, -1.785, v, 0.073, 0.14, d, oak, solid, yaw)
      if (k % 2 === 1 || k % 2 === -1) b.block(u, -1.868, v, 0.042, 0.05, d - 0.21, warm, glow, yaw)
    }
  }
  umedaHangingSign(b, {
    x: -63.2,
    y: -2.84,
    z: -175,
    w: 5.2,
    h: 0.84,
    rot: 0,
    ceilingY: -1.82,
    theme: 'grandFront',
    front: {
      jp: 'うめきた広場・南館',
      en: 'Umekita Plaza / South Building',
      arrow: 'up',
    },
    back: {
      jp: 'JR大阪駅・うめきた地下口',
      en: 'JR Osaka Station / Umekita Gate',
      badges: ['JR'],
      arrow: 'up',
    },
    name: 'Umekita Cellar north',
  })
  umedaHangingSign(b, {
    x: -56.9,
    y: -2.87,
    z: -147.2,
    w: 5.2,
    h: 0.84,
    rot: -pi / 2,
    ceilingY: -1.82,
    theme: 'grandFront',
    front: {
      jp: 'うめきたセラー',
      en: 'UMEKITA CELLAR',
      arrow: 'up',
    },
    back: {
      jp: 'うめきた広場・グラングリーン大阪',
      en: 'Umekita Plaza / Grand Green Osaka',
      arrow: 'up',
    },
    name: 'Umekita Cellar west',
  })
  umedaHangingSign(b, {
    x: -37,
    y: -2.91,
    z: -131,
    w: 5.6,
    h: 0.86,
    rot: pi / 2,
    ceilingY: -1.82,
    theme: 'grandFront',
    front: {
      jp: 'JR大阪駅 うめきた地下口',
      en: 'JR Osaka Station / Umekita Gate',
      badges: ['JR'],
      arrow: 'up',
    },
    back: {
      jp: 'うめきたセラー・南館',
      en: 'Umekita Cellar / South Building',
      arrow: 'up',
    },
    name: 'Umekita Cellar JR link',
  })
  b.finish(88)
}

export function umekitaPlaza(scene: T.Scene) {
  const make = (name: string, x = 0, z = 0, yaw = 0) => {
    const g = new T.Group()
    g.name = name
    g.position.set(x, 0, z)
    g.rotation.y = yaw
    scene.add(g)
    return g
  }
  const hall = make('Umekita SHIP', ship.x, ship.z, ship.yaw)
  const field = make('Umekita Plaza', -47.9, -162.6, 0.519)
  const bear = make('TED HYBER', -104.2, -143.4, 0.72)
  const water = make('Cellar cascade'),
    underground = make('Umekita Cellar')
  const display = showcases(scene, cellarRows, 'Umekita Cellar')
  vessel(hall)
  ellipse(field)
  const spout = tedHyber(bear)
  cellar(underground)
  const ripple = waterfall(water)
  return (time: number, p: Pos) => {
    const d = Math.hypot(p.x + 72, p.z + 153)
    hall.visible = p.y >= -6 && d < (p.y < -1 ? 32 : 285)
    field.visible = p.y >= -1 && d < 162
    bear.visible = p.y >= -6.2 && d < 165
    underground.visible = p.y >= -6.2 && p.y <= 0.3 && d < 143
    water.visible = p.y >= -6.2 && d < 120
    if (water.visible) ripple(time)
    if (bear.visible) spout(time)
    display(p)
  }
}
