import * as T from 'three'
import { Batch, canvas, glow, label, moduleCanvas, random, steel } from '../../../core/art.ts'

const plane = new T.PlaneGeometry()
const spot = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const reveal = 0x403e3c
const trim = 0xa59783

// Module finishes keep their texture identities when a visit releases the pixels.
export function ribbedMetal(name: string, tones: string[], step: number, across = false) {
  const map = moduleCanvas(1024, 1024, (c) => {
    const rng = random(63)
    c.scale(2, 2)
    const g = c.createLinearGradient(0, 0, 63, 512)
    tones.forEach((tone, i) => g.addColorStop(i / (tones.length - 1), tone))
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
    if (across) {
      c.translate(512, 0)
      c.rotate(Math.PI / 2)
    }
    for (let i = 0; i < 512; i++) {
      c.fillStyle = rng() < 0.5 ? '#ffffff09' : '#2615090a'
      c.fillRect(0, i, 512, 1)
    }
    for (let y = 0; y < 512; y += step) {
      c.fillStyle = '#190e0650'
      c.fillRect(0, y, 512, 2)
      c.fillStyle = '#fff6e935'
      c.fillRect(0, y + 2, 512, 1)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  // One cross-section suffices along the entire extrusion. In the rotated
  // canvas the original downward Y axis points towards decreasing U.
  const w = across ? 1024 : 1, h = across ? 1 : 1024
  const normalMap = moduleCanvas(w, h, c => {
    const profile = c.createImageData?.(w, h)
    if (!profile?.data?.length) return
    for (let i = 0; i < 1024; i++) {
      const p = (across ? 1023 - i : i) + 0.5
      const d = (p + step - 2) % (2 * step) - step
      const slope = Math.abs(d) < 3 ? 0.65 * Math.sin(Math.PI * d / 3) : 0
      const nz = 1 / Math.hypot(1, slope)
      const n = 127.5 * (1 + slope * nz)
      profile.data.set([across ? n : 128, across ? 128 : n, 127.5 * (1 + nz), 255], i * 4)
    }
    c.putImageData(profile, 0, 0)
  })
  normalMap.colorSpace = T.NoColorSpace
  normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping
  normalMap.repeat = map.repeat
  return new T.MeshStandardMaterial({ name, map, normalMap, roughness: 0.34, metalness: 0.72 })
}

const graphite = ribbedMetal('Atrium graphite soffit', ['#514d4b', '#615d59', '#514d4b'], 8)
const silver = ribbedMetal('Atrium silver soffit', ['#797572', '#a59a90', '#797572'], 8, true)

const panel = new T.MeshStandardMaterial({
  name: 'Atrium champagne panels',
  roughness: 0.48,
  metalness: 0.33,
  emissive: 0x504235,
  emissiveIntensity: 0.18,
  map: moduleCanvas(256, 384, (c) => {
    const rng = random(123)
    const g = c.createLinearGradient(0, 0, 80, 384)
    g.addColorStop(0, '#8a7c6c')
    g.addColorStop(0.08, '#cfc1b2')
    g.addColorStop(0.45, '#e0d4c5')
    g.addColorStop(0.96, '#c4b29e')
    g.addColorStop(1, '#918070')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 384)
    for (let j = 0; j < 384; j++) {
      c.fillStyle = rng() < 0.5 ? '#4128140a' : '#fff5ed09'
      c.fillRect(0, j, 256, 1)
    }
    c.fillStyle = '#ffe9cbbc'
    c.fillRect(0, 0, 2, 384)
    c.fillStyle = '#54443ddb'
    c.fillRect(254, 0, 2, 384)
  }),
})

const seasonal = new T.MeshBasicMaterial({
  name: 'Atrium season prints',
  map: moduleCanvas(896, 448, (c) => {
    // Original winter city print, not the event or advertiser in the photo.
    const sky = c.createLinearGradient(0, 0, 0, 423)
    sky.addColorStop(0, '#1c4e88')
    sky.addColorStop(0.67, '#87d1e3')
    sky.addColorStop(1, '#fdf6ea')
    c.fillStyle = sky
    c.fillRect(0, 0, 896, 448)
    const rng = random(247)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 2 ? '#fffde3' : '#fff4bd'
      c.beginPath()
      c.arc(rng() * 896, rng() * 370, 1 + rng() * 4, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 22; i++) {
      const x = i * 42
      const y = 218 + rng() * 117
      c.fillStyle = ['#8c3250', '#285281', '#fff5cc', '#b34335'][i % 4]
      c.fillRect(x, y, 38, 180)
      for (let j = 0; j < 3; j++) {
        c.fillStyle = '#ffc96d'
        c.fillRect(x + 6 + j * 10, y + 17, 6, 26)
      }
    }
    for (const x of [103, 161, 707, 763, 821]) {
      for (let i = 0; i < 4; i++) {
        const width = 19 + i * 11
        c.fillStyle = x % 3 === 0 ? '#18686b' : '#f6fbef'
        c.beginPath()
        c.moveTo(x, 97 + i * 47)
        c.lineTo(x + width, 177 + i * 47)
        c.lineTo(x - width, 177 + i * 47)
        c.fill()
      }
    }
    label(c, 'WINTER', 448, 87, 83, '#fff8e7', 800, 'center')
    label(c, 'IN OSAKA', 448, 175, 78, '#fff8e7', 700, 'center')
    c.fillStyle = '#c31e41'
    c.fillRect(0, 359, 896, 89)
    label(c, 'LUCUA  /  LUCUA 1100', 448, 405, 51, '#fffbed', 700, 'center')
  }),
})

export function clockFascia(b: Batch, lo: number, hi: number, z: number, clockX: number) {
  const x = (hi + lo) / 2
  const width = hi - lo
  const bays = Math.max(1, 2 * Math.round(width / 2.52))
  const pitch = width / bays
  b.block(x, 11.18, z, width, 1.634, 0.46, reveal, steel)
  for (let j = 0; j < bays; j++) {
    const u = lo + (j + 0.5) * pitch
    const tint = 0xd7ccc0 + Math.round(11 * Math.cos(j * 0.8)) * 0x010101
    b.block(u, 11.185, z - 0.263, pitch - 0.016, 1.586, 0.11, tint, panel)
  }
  for (const y of [10.373, 11.98]) {
    b.block(x, y, z - 0.273, width, 0.039, 0.144, trim, steel)
    b.block(x, y + 0.027, z - 0.344, width, 0.013, 0.019, 0xfff4df)
  }
  b.block(x, 12.04, z - 0.1, width, 0.085, 0.38, 0xb6aca1, steel)
  // Only the broad middle span carries prints; either end has a short
  // return outside the escalators using the same finish.
  if (clockX <= lo || clockX >= hi) return
  for (let i = -34; i <= 34; i++) {
    const u = clockX + 0.174 * i
    b.block(u, 12.603, z - 0.059, 0.042, 1.028, 0.055, 0xcac4ad, steel)
    b.block(u, 12.603, z - 0.092, 0.019, 0.989, 0.013, 0xd2c79b, glow)
  }
  for (const s of [-1, 1]) {
    const u = clockX + 8.53 * s
    b.block(u, 12.597, z - 0.094, 2.074, 1.032, 0.083, 0x443d39, steel)
    b.wall(u, 12.597, z - 0.14, 2.021, 0.982, Math.PI, seasonal)
    for (const edge of [-1, 1]) {
      b.block(u + edge * 1.053, 12.589, z - 0.061, 0.031, 1.11, 0.176, 0xb4b5b3, steel)
    }
  }
}

// Map a horizontal sheet directly in metres. The dark ceiling is cut from
// the same outline as the walkable gallery, including the stair opening.
function cover(b: Batch, geometry: T.BufferGeometry, y: number, material: T.Material) {
  const p = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5, p.getY(i) / 5)
  b.block(0, y, 0, 1, 1, 1, 0xffffff, material, 0, Math.PI / 2, 0, geometry)
}

function spotLight(b: Batch, x: number, y: number, z: number) {
  b.block(x, y - 0.007, z, 0.169, 0.022, 0.169, 0x302d26, steel, 0, 0, 0, spot)
  b.block(x, y - 0.019, z, 0.121, 0.009, 0.121, 0xfff2ce, glow, 0, 0, 0, spot)
}

export function ovalSoffit(b: Batch, shape: T.Shape) {
  const y = 16.847
  cover(b, new T.ShapeGeometry(shape, 24), y, graphite)
  // A folded aluminium reveal runs around the half-ellipse, then turns
  // into the two straight returns on the sides of the flight.
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 48
    const c = ((i + 1) * Math.PI) / 48
    const x = 11 * Math.cos(a),
      z = -55 - 9.4 * Math.sin(a)
    const X = 11 * Math.cos(c),
      Z = -55 - 9.4 * Math.sin(c)
    const yaw = Math.atan2(z - Z, X - x)
    b.block(
      (x + X) / 2,
      y - 0.034,
      (z + Z) / 2,
      Math.hypot(x - X, z - Z) + 0.012,
      0.108,
      0.167,
      0xbdb5a6,
      steel,
      yaw,
    )
    b.pipe(x, y - 0.085, z, X, y - 0.085, Z, 0.026, 0xffdfa5, glow)
  }
  for (const s of [-1, 1]) {
    b.block(11 * s, y - 0.034, -48.25, 0.166, 0.108, 13.5, 0xbdb5a6, steel)
    for (const u of [11.47, 16.96]) {
      b.block(u * s, y - 0.014, -56.5, 0.288, 0.035, 28, reveal, steel)
      for (const dx of [-1, 0, 1])
        b.block(u * s + dx * 0.079, y - 0.035, -56.5, 0.036, 0.028, 27.86, trim, steel)
    }
    for (let i = 0; i < 10; i++) spotLight(b, 13.81 * s, y, -69.53 + 2.91 * i)
  }
  for (let i = -4; i <= 4; i++) for (const z of [-70.98, -68.01, -65.32]) spotLight(b, i * 2.474, y, z)
  for (const x of [-24.1, -21.57, -19.15, 18.3])
    for (let z = -69.53; z < -42; z += 2.91) spotLight(b, x, y, z)
}

export function upperCrossing(b: Batch, x0: number, x1: number, z: number, depth: number) {
  const y = 24.79,
    x = (x1 + x0) * 0.5,
    w = x1 - x0
  silver.map!.repeat.set(w / 4, 1)
  b.block(x, y, z + depth / 2, w, depth, 1, 0xffffff, silver, 0, Math.PI / 2, 0, plane)
  for (const offset of [0.17, depth - 0.17]) {
    b.block(x, y - 0.025, z + offset, w, 0.069, 0.169, 0x594e43, steel)
    b.block(x, y - 0.061, z + offset, w, 0.018, 0.051, 0xaf9a7e, steel)
  }
  for (let i = 0; i < 17; i++) {
    const u = x0 + ((i + 0.5) * w) / 17
    for (const v of [1.22, 3.54]) spotLight(b, u, y, z + v)
    if (i % 3 === 0) {
      b.block(u, y - 0.011, z + 2.38, 0.52, 0.026, 0.52, reveal, steel)
      b.block(u, y - 0.019, z + 2.38, 0.499, 0.022, 0.499, 0xe5e0db, silver)
    }
  }
  const panels = new T.MeshBasicMaterial({
    map: canvas(1024, 512, (c) => {
      for (const [i, color] of ['#336e99', '#ca4832'].entries()) {
        const x = 512 * i
        c.fillStyle = i ? '#fff2be' : '#e2f6ff'
        c.fillRect(x, 0, 512, 512)
        c.fillStyle = color
        for (let k = 0; k < 9; k++) {
          c.beginPath()
          c.arc(x + 264, 236, 151 - k * 14, 0.5 * k, Math.PI + 0.5 * k)
          c.lineWidth = 10
          c.strokeStyle = k % 3 ? color : '#ffb333'
          c.stroke()
        }
        c.fillRect(x, 426, 512, 86)
        label(c, i ? 'LUCUA 1100' : 'LUCUA', x + 256, 470, 42, '#fff', 760, 'center')
      }
    }),
  })
  b.block(-4.86, 26.56, z - 0.062, 1.97, 1.026, 0.041, 0xb3b7ad, steel)
  b.wall(-4.86, 26.56, z - 0.086, 1.91, 0.97, Math.PI, panels)
  for (const x of [-5.85, -4.86, -3.87]) b.block(x, 26.56, z - 0.093, 0.024, 1.032, 0.065, trim, steel)
}
