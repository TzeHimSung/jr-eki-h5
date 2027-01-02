import * as T from 'three'
import { Batch, canvas, glass, glow, label, random, solid, steel, warm } from '../../../../core/art.ts'
import { signMaterial, umedaHangingSign } from '../../signage/index.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import type { Pos, Point } from '../../../../core/world.ts'
import { ship, iceRinkSite, cellarRows } from './plazaLayout.ts'
import { showcases } from '../interiors/showcases.ts'

const frame = 0x283438,
  bar = 0x767e78,
  oak = 0x95613d,
  marble = 0xdcd6c3
const pi = Math.PI
const rinkRange = 135
const jetRange = 145

// Keep the static landmark visible from the Cellar and distant approaches.
// Animate only its above-ground detail, seeking directly on re-entry.
function animatedDetail(group: T.Group, range: number, draw: (time: number) => void) {
  let last = 0
  draw(last)
  return (time: number, p: Pos) => {
    if (!group.visible || !group.parent?.visible || p.y < -1 || time === last) return
    const distance2 = group.position.distanceToSquared(p)
    if (distance2 >= range * range) return
    const rate = distance2 > 100 ** 2 ? 12 : distance2 > 60 ** 2 ? 24 : 0
    if (rate && Math.floor(time * rate) === Math.floor(last * rate)) return
    last = time
    draw(time)
  }
}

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
  const pbr = oscRetailPbr()
  const granite = jrPbr().flamedGranite
  const shipGlass = glass.clone()
  shipGlass.opacity = 0.21
  shipGlass.side = T.FrontSide
  shipGlass.depthWrite = false
  shipGlass.color.set(ARCH_GLASS_COLOR)
  shipGlass.userData.glazing = true
  // The two end walls rake in under the roof, not straight up.
  for (const [x, dir] of [
    [-19.82, -1],
    [23.78, 1],
  ]) {
    const end = x - dir * 6.76
    const slope = Math.atan(6.76 / 12.3)
    for (let j = 0; j < 9; j++) {
      const z = (j - 4) * 1.25
      b.block((x + end) / 2, 6.15, z, 0.088, 14.02, 1.204, 0xebf1f3, shipGlass, 0, 0, dir * slope)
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
      b.block(x, height / 2, s * 5.51, 1.78, height, 0.052, 0xdbe5e8, shipGlass)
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
  b.block(2, 0.084, 0, 43.3, 0.19, 11.12, 0x9c8b7e, granite)
  const woodLight = new T.MeshStandardMaterial({ emissive: 0x7e4721, emissiveIntensity: 0.76 })
  const woodPanel = new T.MeshStandardMaterial({ emissive: 0xd0793b, emissiveIntensity: 0.62 })
  b.block(2, 2.44, 0, 30.95, 4.772, 0.114, 0xffe0c5, woodPanel)
  for (const z of [-1.9, 1.9]) {
    b.block(1.8, 0.73, z, 25, 1.1, 1.17, 0x845736, woodLight)
    b.block(1.8, 1.313, z, 25.11, 0.096, 1.25, 0xebe5d8, pbr.champagneLimestone)
    for (const y of [1.85, 2.46, 3.06]) {
      b.block(1.8, y, z * 0.53, 24.76, 0.096, 0.43, 0xdcc29e, pbr.warmOak)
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
        detail.block(u, 0.59, z, 0.44, 0.078, 0.461, 0xdcc29e, pbr.warmOak)
        detail.block(u + d * 0.23, 0.941, z, 0.063, 0.37, 0.471, 0xc4a482, pbr.walnut)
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
      if (Math.abs(x) < 11.7 && Math.abs(z) < 6.7) continue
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
  const pbr = oscRetailPbr()
  const granite = jrPbr().flamedGranite
  const railGlass = archGlass()
  const foam = new T.MeshBasicMaterial({ map: noise, color: 0xd0eef5, side: T.FrontSide })
  foam.userData.reactive = 0.85
  const landing = new T.MeshStandardMaterial({ color: 0x3b6069, metalness: 0.28, roughness: 0.17 })
  for (let i = 0; i < 26; i++) {
    const x = -103.33 + i * 0.903
    const y = 0.031 - i * 0.227
    const z0 = Math.max(-149.3, -141.9 - (x + 107.3) * 1.474, -147.54 + (x + 95) * 0.078)
    const z1 = -139.62
    const z = (z0 + z1) / 2,
      len = z1 - z0
    b.block(x, y - 3, z, 0.91, 5.98, len, 0x909490, granite)
    b.block(x, y, z, 0.913, 0.039, len, 0xbed8e2, landing)
    b.block(x + 0.46, y - 0.11, z, 0.024, 0.224, len, 0xffffff, foam)
    b.block(x + 0.434, y + 0.015, z, 0.053, 0.025, len, 0x98cedc, glow)
    for (const offset of [-0.5, 0.5]) {
      b.block(x, y + 0.053, z + len * offset, 0.931, 0.21, 0.136, 0xd8cab6, pbr.travertine)
      b.block(x, y + 0.171, z + len * offset, 0.94, 0.045, 0.203, 0xede8dc, pbr.champagneLimestone)
    }
  }
  b.block(-79.84, -5.965, -143.3, 1.437, 0.09, 6.9, 0x658992, landing)
  b.block(-79.24, -5.89, -143.3, 0.23, 0.25, 7.96, 0xede8dc, pbr.champagneLimestone)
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
    b.block((x + X) / 2, -0.82, (z + Z) / 2, len + 0.041, 1.72, 0.28, 0xebe5d8, pbr.champagneLimestone, a)
    b.block((x + X) / 2, -1.58, (z + Z) / 2, len + 0.023, 0.085, 0.36, 0xffde92, glow, a)
    b.block((x + X) / 2, 0.59, (z + Z) / 2, len, 1.086, 0.045, ARCH_GLASS_COLOR, railGlass, a)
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
  const pbr = oscRetailPbr()
  const granite = jrPbr().flamedGranite
  b.block(0, 0.12, 0, 3.72, 0.24, 3.72, 0x84888a, granite)
  b.block(0, 0.255, 0, 3.34, 0.04, 3.34, 0x5c96a4, waterPool)
  for (const s of [-1, 1]) {
    b.block(s * 1.76, 0.265, 0, 0.22, 0.08, 3.76, 0xede8dc, pbr.champagneLimestone)
    b.block(0, 0.265, s * 1.76, 3.32, 0.08, 0.22, 0xede8dc, pbr.champagneLimestone)
    b.block(s * 1.62, 0.285, 0, 0.03, 0.025, 3.24, 0x9ce3f0, glow)
  }
  // Submerged dark basalt plinth beneath the bear's feet
  b.block(0, 0.33, 0, 1.46, 0.12, 1.46, 0x6c7074, granite)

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
  b.finish(jetRange)

  // Animated shimmering water jet arching from TED HYBER's snout into the basin (GPU instanced)
  const jetMat = new T.MeshBasicMaterial({
    color: 0xdff9ff,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  })
  jetMat.userData.reactive = 0.85
  jetMat.userData.transparency = 0.7
  const dropCount = 22
  const dropGeo = new T.SphereGeometry(0.068, 8, 6)
  const dropInst = new T.InstancedMesh(dropGeo, jetMat, dropCount)
  dropInst.name = 'TED HYBER water arc'
  dropInst.frustumCulled = false
  g.add(dropInst)

  const rippleCount = 3
  const rippleMat = new T.MeshBasicMaterial({
    color: 0xeafbff,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: T.FrontSide,
  })
  rippleMat.userData.reactive = 0.85
  rippleMat.userData.transparency = 0.65
  const rippleInst = new T.InstancedMesh(ringGeo, rippleMat, rippleCount)
  rippleInst.name = 'TED HYBER water ripples'
  rippleInst.frustumCulled = false
  g.add(rippleInst)

  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const flatQ = new T.Quaternion().setFromEuler(new T.Euler(-pi / 2, 0, 0))
  const scl = new T.Vector3()
  return animatedDetail(g, jetRange, (time) => {
    if (dropInst.visible) {
      for (let i = 0; i < dropCount; i++) {
        const t = (time * 0.85 + i / dropCount) % 1
        const z = 0.72 + t * 0.78
        const y = 2.84 - 2.55 * t * t + 0.22 * t
        const s = 0.82 + 0.52 * t
        pos.set(0, y, z)
        scl.set(s, s * 1.45, s)
        m4.compose(pos, quat, scl)
        dropInst.setMatrixAt(i, m4)
      }
      dropInst.instanceMatrix.needsUpdate = true
    }
    if (!rippleInst.visible) return
    for (let i = 0; i < rippleCount; i++) {
      const t = (time * 0.55 + i / rippleCount) % 1
      const scale = 0.22 + t * 1.25
      pos.set(0, 0.295, 1.46)
      scl.set(scale, scale, 1)
      m4.compose(pos, flatQ, scl)
      rippleInst.setMatrixAt(i, m4)
    }
    rippleInst.instanceMatrix.needsUpdate = true
  })
}

// Seasonal outdoor ice skating rink "Umeda Ice Rink Tsurun-Tsurun"
// (Nov 1, 2026 – Feb 23, 2027, weekdays 12:00–21:00) on the Umekita Plaza oval.
function iceRink(g: T.Group) {
  const b = new Batch(g)
  const r = random(20261215)

  // Glossy frosty-blue ice sheet texture with subtle skate carve arcs and snowflake emblem
  const iceTex = canvas(1024, 512, (c) => {
    const grad = c.createRadialGradient(512, 256, 36, 512, 256, 540)
    grad.addColorStop(0, '#eaf7fd')
    grad.addColorStop(0.55, '#d5eef9')
    grad.addColorStop(1, '#b7dfef')
    c.fillStyle = grad
    c.fillRect(0, 0, 1024, 512)
    c.strokeStyle = 'rgba(255,255,255,0.42)'
    for (let i = 0; i < 95; i++) {
      c.lineWidth = 0.8 + r() * 1.6
      c.beginPath()
      const rx = 180 + r() * 290
      const ry = 85 + r() * 145
      const a0 = r() * pi * 2
      c.ellipse(512 + (r() - 0.5) * 32, 256 + (r() - 0.5) * 20, rx, ry, 0, a0, a0 + 0.35 + r() * 0.9)
      c.stroke()
    }
    c.save()
    c.translate(512, 256)
    c.strokeStyle = 'rgba(42,118,176,0.34)'
    c.lineWidth = 4
    c.beginPath()
    c.arc(0, 0, 62, 0, pi * 2)
    c.stroke()
    for (let k = 0; k < 6; k++) {
      c.save()
      c.rotate((k * pi) / 3)
      c.beginPath()
      c.moveTo(0, -52)
      c.lineTo(0, 52)
      c.moveTo(-12, -32)
      c.lineTo(0, -20)
      c.lineTo(12, -32)
      c.stroke()
      c.restore()
    }
    c.restore()
  })
  const iceMat = new T.MeshStandardMaterial({
    map: iceTex,
    roughness: 0.08,
    metalness: 0.14,
    emissive: 0x1a4159,
    emissiveIntensity: 0.34,
    name: 'Umeda Ice Rink surface',
  })
  const iceMesh = new T.Mesh(new T.BoxGeometry(22.64, 0.036, 12.64), iceMat)
  iceMesh.position.set(0, 0.026, 0)
  iceMesh.receiveShadow = true
  g.add(iceMesh)

  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const granite = jrPbr().flamedGranite
  const shieldGlass = archGlass()

  const dasher = (x: number, z: number, w: number, d: number, alongX: boolean) => {
    b.block(x, 0.553, z, w, 1.014, d, 0xf2f6fa, plaster)
    b.block(x, 1.09, z, w + (alongX ? 0 : 0.06), 0.052, d + (alongX ? 0.06 : 0), 0xdec4a0, pbr.warmOak)
    const gw = alongX ? w - 0.06 : 0.024
    const gd = alongX ? 0.024 : d - 0.06
    b.block(x, 1.29, z, gw, 0.34, gd, ARCH_GLASS_COLOR, shieldGlass)
    const span = alongX ? w : d
    const posts = Math.max(2, Math.round(span / 2.4))
    for (let i = 0; i <= posts; i++) {
      const off = (i / posts - 0.5) * (span - 0.16)
      const px = alongX ? x + off : x
      const pz = alongX ? z : z + off
      b.block(px, 1.29, pz, 0.045, 0.34, 0.045, frame, steel)
    }
    const lx = alongX ? x : x - Math.sign(x) * 0.155
    const lz = alongX ? z - Math.sign(z) * 0.155 : z
    b.block(lx, 0.075, lz, alongX ? w - 0.12 : 0.032, 0.036, alongX ? 0.032 : d - 0.12, 0x9ae6ff, glow)
  }
  dasher(0, -6.5, 22.68, 0.24, true)
  dasher(-6.52, 6.5, 9.64, 0.24, true)
  dasher(6.52, 6.5, 9.64, 0.24, true)
  dasher(-11.5, -4.16, 0.24, 4.92, false)
  dasher(-11.5, 4.16, 0.24, 4.92, false)
  dasher(11.5, 0, 0.24, 13.24, false)

  const dasherBanner = signMaterial(
    'umeda-ice-rink-dasher',
    8.2,
    0.72,
    (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w, 0)
      gr.addColorStop(0, '#0f2d56')
      gr.addColorStop(0.5, '#19508a')
      gr.addColorStop(1, '#0f2d56')
      c.fillStyle = gr
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#7ad8ff'
      c.fillRect(0, 0, w, 6)
      c.fillRect(0, h - 6, w, 6)
      label(c, '❄  ウメダ☆アイスリンク つるんつるん   |   UMEDA ICE RINK  ❄', w * 0.5, h * 0.39, h * 0.34, '#ffffff', 800, 'center', w * 0.94)
      label(c, 'GRAND FRONT OSAKA UMEKITA PLAZA  ·  2026.11.1 – 2027.2.23  ·  OPEN 12:00 – 21:00', w * 0.5, h * 0.76, h * 0.21, '#c8ecff', 620, 'center', w * 0.94)
    },
    { pxPerMeter: 180, maxW: 1536, maxH: 160, name: 'Umeda Ice Rink dasher banner', theme: 'grandFront' },
  )
  b.wall(0, 0.58, -6.365, 8.2, 0.72, 0, dasherBanner)
  b.wall(0, 0.58, -6.635, 8.2, 0.72, pi, dasherBanner)
  for (const sx of [-1, 1]) b.wall(sx * 6.52, 0.58, 6.635, 7.6, 0.72, 0, dasherBanner)

  // South welcome archway over the 3.4 m skater entrance gate (3.16 m clear headroom)
  for (const sx of [-1, 1]) {
    b.block(sx * 1.78, 2.15, 6.5, 0.14, 2.02, 0.22, frame, steel)
    b.block(sx * 1.78, 2.15, 6.625, 0.04, 1.88, 0.024, 0xffe4a0, glow)
  }
  b.block(0, 3.48, 6.5, 4.18, 0.62, 0.28, 0x132642, steel)
  const archSign = signMaterial(
    'umeda-ice-rink-arch',
    3.96,
    0.54,
    (c, w, h) => {
      c.fillStyle = '#0e2545'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#f0cc78'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      label(c, 'ウメダ☆アイスリンク つるんつるん', w * 0.5, h * 0.38, h * 0.34, '#ffffff', 820, 'center', w * 0.92)
      label(c, 'UMEDA ICE RINK 2026–2027  ·  ENTRANCE', w * 0.5, h * 0.75, h * 0.21, '#f4d98a', 650, 'center', w * 0.92)
    },
    { pxPerMeter: 240, maxW: 1024, maxH: 160, name: 'Umeda Ice Rink entrance arch', theme: 'grandFront' },
  )
  b.wall(0, 3.48, 6.655, 3.96, 0.54, 0, archSign)
  b.wall(0, 3.48, 6.345, 3.96, 0.54, pi, archSign)

  // Four corner illumination masts + criss-crossing overhead champagne-gold festival light garlands
  const masts: readonly [number, number][] = [
    [-12.15, -7.05],
    [12.15, -7.05],
    [-12.15, 7.05],
    [12.15, 7.05],
  ]
  for (const [mx, mz] of masts) {
    b.block(mx, 0.24, mz, 0.34, 0.48, 0.34, 0x2c3238, steel)
    b.pipe(mx, 0.48, mz, mx, 6.45, mz, 0.11, frame, steel)
    b.block(mx - Math.sign(mx) * 0.22, 6.26, mz - Math.sign(mz) * 0.14, 0.46, 0.16, 0.24, 0x242a30, steel)
    b.block(mx - Math.sign(mx) * 0.24, 6.16, mz - Math.sign(mz) * 0.16, 0.38, 0.04, 0.18, 0xfff3d4, glow)
  }
  const spans: readonly [readonly [number, number], readonly [number, number]][] = [
    [masts[0], masts[1]],
    [masts[2], masts[3]],
    [masts[0], masts[3]],
    [masts[1], masts[2]],
  ]
  for (const [[x0, z0], [x1, z1]] of spans) {
    const segs = 14
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs,
        t1 = (i + 1) / segs
      const y0 = 6.3 - 0.68 * Math.sin(t0 * pi)
      const y1 = 6.3 - 0.68 * Math.sin(t1 * pi)
      const ax = x0 + (x1 - x0) * t0,
        az = z0 + (z1 - z0) * t0
      const bx = x0 + (x1 - x0) * t1,
        bz = z0 + (z1 - z0) * t1
      b.pipe(ax, y0, az, bx, y1, bz, 0.016, 0x23262b, steel)
      if (i > 0) b.dot(ax, y0 - 0.055, az, 0.085, 0.085, 0.085, i % 2 ? 0xffe49c : 0xfff5d4, glow)
    }
  }

  // Tickets & Skate Rental winter timber chalet northwest of the rink (-14.4, -8.2)
  const cx = -14.4,
    cz = -8.2
  b.block(cx, 0.072, cz, 4.3, 0.136, 2.5, 0x6a7076, granite)
  b.block(cx, 1.442, cz - 0.12, 4.24, 2.596, 2.24, 0xd6ba96, pbr.warmOak)
  b.block(cx, 1.02, cz + 1.09, 3.6, 0.84, 0.16, 0xc8ae92, pbr.walnut)
  b.block(cx, 1.47, cz + 1.12, 3.74, 0.054, 0.3, 0xede8dc, pbr.champagneLimestone)
  b.block(cx, 2.02, cz + 1.035, 3.52, 0.98, 0.05, 0xffe3b5, glow)
  for (let s = -1; s <= 1; s++) b.block(cx + s * 1.12, 2.02, cz + 1.08, 0.05, 0.98, 0.036, frame, steel)
  b.block(cx, 2.93, cz + 0.12, 4.76, 0.36, 3.06, 0x1b2330, steel)
  b.block(cx, 2.742, cz + 1.42, 4.4, 0.032, 0.06, warm, glow)
  const rentalSign = signMaterial(
    'umeda-ice-rink-rental',
    4.3,
    0.42,
    (c, w, h) => {
      c.fillStyle = '#12243e'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f0cc78'
      c.fillRect(0, h - 5, w, 5)
      label(c, 'チケット・貸靴  TICKETS & SKATE RENTAL', w * 0.5, h * 0.42, h * 0.35, '#ffffff', 780, 'center', w * 0.92)
      label(c, '12:00 – 21:00 (Last Entry 20:30)  ·  Gloves Required', w * 0.5, h * 0.78, h * 0.22, '#cfe9ff', 580, 'center', w * 0.92)
    },
    { pxPerMeter: 240, maxW: 1024, maxH: 128, name: 'Umeda Ice Rink rental chalet', theme: 'grandFront' },
  )
  b.wall(cx, 2.94, cz + 1.665, 4.3, 0.32, 0, rentalSign)
  b.finish(rinkRange)

  // Eight GPU-instanced ice skaters in winter coats & scarves gliding around concentric oval loops
  const coatPalette = [0x9e242c, 0x264b78, 0xd8a846, 0x2a6654, 0x6b3a66, 0xc75c32, 0x3b4958, 0xd6d2c8]
  const scarfPalette = [0xf2e8d5, 0xd6483e, 0x1e3552, 0xf2c96b, 0x8ecae6, 0xe8d9c0, 0xc43c44, 0x2a5c4a]
  const headGeo = new T.SphereGeometry(0.115, 10, 8)
  const torsoGeo = new T.LatheGeometry(
    [
      new T.Vector2(0.01, -0.31),
      new T.Vector2(0.21, -0.31),
      new T.Vector2(0.17, -0.05),
      new T.Vector2(0.15, 0.24),
      new T.Vector2(0.11, 0.31),
      new T.Vector2(0.01, 0.31),
    ],
    12,
  )
  const legGeo = new T.LatheGeometry(
    [
      new T.Vector2(0.01, -0.34),
      new T.Vector2(0.058, -0.34),
      new T.Vector2(0.052, -0.18),
      new T.Vector2(0.064, 0.34),
      new T.Vector2(0.01, 0.34),
    ],
    8,
  )
  const scarfGeo = new T.TorusGeometry(0.125, 0.036, 6, 12)
  scarfGeo.rotateX(pi / 2)
  const bladeGeo = new T.BoxGeometry(0.025, 0.04, 0.28)
  const coatMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 })
  const scarfMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })
  const skinMat = new T.MeshStandardMaterial({ color: 0xe6bfa0, roughness: 0.65 })
  const pantsMat = new T.MeshStandardMaterial({ color: 0x232a36, roughness: 0.78 })
  const bladeMat = new T.MeshStandardMaterial({ color: 0xe6edf2, metalness: 0.85, roughness: 0.18 })

  const tracks: readonly [number, number, number, number][] = [
    [9.1, 4.45, 0.42, 0.0],
    [9.1, 4.45, 0.42, 2.1],
    [9.1, 4.45, 0.42, 4.2],
    [6.6, 3.1, 0.51, 0.9],
    [6.6, 3.1, 0.51, 3.2],
    [6.6, 3.1, 0.51, 5.1],
    [3.9, 1.75, 0.62, 1.5],
    [3.9, 1.75, 0.62, 4.6],
  ]
  const n = tracks.length
  const makeInst = (geo: T.BufferGeometry, mat: T.Material, count: number, name: string) => {
    const mesh = new T.InstancedMesh(geo, mat, count)
    mesh.name = name
    mesh.frustumCulled = false
    mesh.userData.dynamicMotion = true
    g.add(mesh)
    return mesh
  }
  const coatsInst = makeInst(torsoGeo, coatMat, n, 'Umeda Ice Rink skaters')
  const scarvesInst = makeInst(scarfGeo, scarfMat, n, 'Umeda Ice Rink scarves')
  const headsInst = makeInst(headGeo, skinMat, n, 'Umeda Ice Rink heads')
  const hatsInst = makeInst(headGeo, scarfMat, n, 'Umeda Ice Rink hats')
  const legsInst = makeInst(legGeo, pantsMat, n * 2, 'Umeda Ice Rink legs')
  const bladesInst = makeInst(bladeGeo, bladeMat, n * 2, 'Umeda Ice Rink blades')
  const color = new T.Color()
  for (let i = 0; i < n; i++) {
    coatsInst.setColorAt(i, color.setHex(coatPalette[i % coatPalette.length]))
    const sc = color.setHex(scarfPalette[i % scarfPalette.length])
    scarvesInst.setColorAt(i, sc)
    hatsInst.setColorAt(i, sc)
  }
  if (coatsInst.instanceColor) coatsInst.instanceColor.needsUpdate = true
  if (scarvesInst.instanceColor) scarvesInst.instanceColor.needsUpdate = true
  if (hatsInst.instanceColor) hatsInst.instanceColor.needsUpdate = true

  const rootM = new T.Matrix4()
  const partM = new T.Matrix4()
  const outM = new T.Matrix4()
  const legM = new T.Matrix4()
  const pVec = new T.Vector3()
  const sVec = new T.Vector3(1, 1, 1)
  const hatS = new T.Vector3(1.06, 0.65, 1.06)
  const qRoot = new T.Quaternion()
  const qLeg = new T.Quaternion()
  const qId = new T.Quaternion()
  const euler = new T.Euler()
  const legEuler = new T.Euler()
  const bladeLocal = new T.Matrix4().makeTranslation(0, -0.35, 0.03)
  const torsoLocal = new T.Matrix4().makeTranslation(0, 1.02, 0)
  const scarfLocal = new T.Matrix4().makeTranslation(0, 1.35, 0)
  const headLocal = new T.Matrix4().makeTranslation(0, 1.49, 0)
  const hatLocal = new T.Matrix4().compose(new T.Vector3(0, 1.56, 0), qId, hatS)

  const parts = [coatsInst, scarvesInst, headsInst, hatsInst, legsInst, bladesInst]
  function attach(mesh: T.InstancedMesh, index: number, offset: T.Matrix4) {
    if (mesh.visible) mesh.setMatrixAt(index, outM.multiplyMatrices(rootM, offset))
  }
  return animatedDetail(g, rinkRange, (time) => {
    if (!parts.some((mesh) => mesh.visible)) return
    for (let i = 0; i < n; i++) {
      const [rx, rz, speed, phase] = tracks[i]
      const a = time * speed + phase
      const x = Math.cos(a) * rx
      const z = Math.sin(a) * rz
      const vx = -Math.sin(a) * rx * speed
      const vz = Math.cos(a) * rz * speed
      pVec.set(x, 0.044 + Math.abs(Math.sin(a * 4)) * 0.025, z)
      euler.set(0.08, Math.atan2(vx, vz), 0.14)
      qRoot.setFromEuler(euler)
      rootM.compose(pVec, qRoot, sVec)

      attach(coatsInst, i, torsoLocal)
      attach(scarvesInst, i, scarfLocal)
      attach(headsInst, i, headLocal)
      attach(hatsInst, i, hatLocal)

      const stride = Math.sin(a * 4) * 0.34
      for (let side = 0; side < 2; side++) {
        const idx = i * 2 + side
        pVec.set(side === 0 ? -0.085 : 0.085, 0.39, 0)
        legEuler.set(side === 0 ? stride : -stride, 0, 0)
        qLeg.setFromEuler(legEuler)
        partM.compose(pVec, qLeg, sVec)
        legM.multiplyMatrices(rootM, partM)
        if (legsInst.visible) legsInst.setMatrixAt(idx, legM)
        if (bladesInst.visible) bladesInst.setMatrixAt(idx, outM.multiplyMatrices(legM, bladeLocal))
      }
    }
    for (const part of parts) if (part.visible) part.instanceMatrix.needsUpdate = true
  })
}
function cellar(g: T.Group) {
  const b = new Batch(g)
  const cellarOak = oscRetailPbr().warmOak
  for (let j = 0; j < 22; j++) {
    const x = -68.2 + j * 2.42
    if (x > -30) continue
    for (const z of [-149, -185]) {
      if (z < -180 && x < -59) continue
      b.block(x, -1.84, z, 0.084, 0.14, 6.5, frame, steel)
      b.block(x, -1.922, z, 0.049, 0.05, 6.1, warm, glow)
      for (const d of [-1, 1]) b.block(x + d * 0.137, -1.86, z, 0.067, 0.208, 6.48, 0xdcc29e, cellarOak)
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
      b.block(u, -1.785, v, 0.073, 0.14, d, 0xdcc29e, cellarOak, yaw)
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
  const field = make('Umekita Plaza', iceRinkSite.x, iceRinkSite.z, iceRinkSite.yaw)
  const rink = make('Umeda Ice Rink', iceRinkSite.x, iceRinkSite.z, iceRinkSite.yaw)
  const bear = make('TED HYBER', -104.2, -143.4, 0.72)
  const water = make('Cellar cascade'),
    underground = make('Umekita Cellar')
  const display = showcases(scene, cellarRows, 'Umekita Cellar')
  vessel(hall)
  ellipse(field)
  const skate = iceRink(rink)
  const spout = tedHyber(bear)
  cellar(underground)
  const ripple = waterfall(water)
  return (time: number, p: Pos) => {
    const d = Math.hypot(p.x + 72, p.z + 153)
    hall.visible = p.y >= -6 && d < (p.y < -1 ? 32 : 285)
    field.visible = p.y >= -1 && d < 162
    rink.visible = p.y >= -1 && d < 175
    bear.visible = p.y >= -6.2 && d < 165
    underground.visible = p.y >= -6.2 && p.y <= 0.3 && d < 143
    water.visible = p.y >= -6.2 && d < 120
    if (water.visible) ripple(time)
    skate(time, p)
    spout(time, p)
    display(p)
  }
}
