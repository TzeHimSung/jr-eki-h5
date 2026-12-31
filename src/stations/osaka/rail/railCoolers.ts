import { drawingSurface, context2D } from '../../../core/canvas.ts'
import * as T from 'three'
import type { Batch } from '../../../core/art.ts'

export type Cooler = 701 | 702 | 703 | 704 | 705 | 708
export const roofDeck = 2.7795

const width = 2048,
  height = 1024
const half = 1.78,
  fanX = 0.96,
  crown = 0.396
const px = 960 / (2 * half)
const tau = 2 * Math.PI
type Brush = CanvasRenderingContext2D

function bolt(c: Brush, x: number, y: number, r = 3) {
  c.fillStyle = '#536067'
  c.beginPath()
  c.arc(x, y + 1.5, r + 1, 0, tau)
  c.fill()
  c.fillStyle = '#eef1ed'
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
  c.fillStyle = '#374047'
  c.fillRect(x - r / 2, y - r / 2, r, r)
}

function fan(c: Brush) {
  c.save()
  c.translate(fanX * px, 0)
  c.fillStyle = '#1e292e'
  c.beginPath()
  c.arc(0, 0, 104, 0, tau)
  c.fill()
  c.fillStyle = '#465258'
  for (let i = 0; i < 7; i++) {
    c.rotate(tau / 7)
    c.beginPath()
    c.moveTo(0, -13)
    c.bezierCurveTo(8, -50, -14, -95, -52, -68)
    c.bezierCurveTo(-86, -43, -24, -45, -13, -8)
    c.fill()
  }
  c.fillStyle = '#768287'
  c.beginPath()
  c.arc(0, 0, 20, 0, tau)
  c.fill()
  c.strokeStyle = '#a8b1b0'
  c.lineWidth = 1.6
  for (let r = 14; r < 100; r += 6) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.stroke()
  }
  for (let i = 0; i < 16; i++) {
    c.rotate(tau / 16)
    c.fillStyle = i % 4 ? '#8d9999' : '#d2d8d8'
    const w = i % 4 ? 1.6 : 7
    c.fillRect(-w / 2, i % 4 ? 18 : 0, w, i % 4 ? 83 : 101)
  }
  c.lineWidth = 6
  c.strokeStyle = '#d9dddd'
  c.beginPath()
  c.arc(0, 0, 100, 0, tau)
  c.stroke()
  for (const x of [-87, 87]) for (const y of [-87, 87]) bolt(c, x, y, 4)
  c.restore()
}

// Two unrolled stainless shells above a common moulded end cover. The older
// pressed louvres and newer punched screens wrap down both shoulders.
function sheet(c: Brush, early: boolean) {
  c.save()
  c.translate(early ? 512 : 1536, 384)
  const metal = c.createLinearGradient(0, -360, 0, 360)
  metal.addColorStop(0, '#687379')
  metal.addColorStop(0.13, '#a8b1b6')
  metal.addColorStop(0.29, '#d2d6d5')
  metal.addColorStop(0.51, '#bdc5c7')
  metal.addColorStop(0.66, '#d2d9d9')
  metal.addColorStop(0.9, '#a1abb0')
  metal.addColorStop(1, '#5c666a')
  c.fillStyle = metal
  c.fillRect(-512, -384, 1024, 768)
  for (let y = -360; y < 360; y += 2) {
    c.fillStyle = y % 6 ? '#ffffff0b' : '#10242f0b'
    c.fillRect(-480, y, 960, 1)
  }
  for (const x of [-451, -65, 451]) {
    c.fillStyle = '#59636a'
    c.fillRect(x - 2, -329, 4, 658)
    c.fillStyle = '#e3e7e6'
    c.fillRect(x + 2, -329, 3, 658)
    for (let y = -300; y <= 300; y += 100) bolt(c, x < 0 ? x + 11 : x - 11, y)
  }
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(1, sign)
    c.fillStyle = '#414d53'
    c.fillRect(-480, 323, 960, 46)
    c.fillStyle = '#e8ece9'
    c.fillRect(-480, 320, 960, 3)
    c.fillStyle = '#727e83'
    c.fillRect(-440, 120, 876, 2)
    c.fillStyle = '#e2e5e4'
    c.fillRect(-440, 122, 876, 2)
    for (let x = -408; x < 438; x += 91) bolt(c, x, 112)
    // The condenser bank has much larger openings than the service hatch.
    for (const x of [-35, 123, 281]) {
      for (let row = 0; row < 7; row++) {
        const y = 143 + row * 14
        const pitch = early ? 9 : 16
        for (let i = 0; i < (early ? 16 : 9); i++) {
          const u = x + i * pitch
          c.fillStyle = '#e9edea'
          c.fillRect(u, y + 2, pitch - 4, 11)
          c.fillStyle = '#2b3539'
          c.fillRect(u, y, pitch - 4, 10)
          c.fillStyle = '#536163'
          c.fillRect(u, y + 7, pitch - 4, 2)
        }
      }
    }
    for (const x of [-417, -244, -34, 124, 282]) {
      const slotted = early || x < 0
      for (let row = 0; row < (slotted ? 4 : 6); row++) {
        const y = (slotted ? 283 : 251) + row * 9
        const pitch = slotted ? 22 : 14
        for (let i = 0; i < (slotted ? 6 : 10); i++) {
          const u = x + pitch * i + (row % 2) * 6
          c.fillStyle = '#ebece8'
          c.fillRect(u, y + 2, pitch - 4, 6)
          c.fillStyle = '#354047'
          c.fillRect(u, y, pitch - 4, 6)
        }
      }
    }
    c.restore()
  }
  fan(c)
  c.restore()
}

// core/art.ts creates sprites at import time. Keep this module DOM-free
// until the moving train actually needs the shared canvas.
function finish() {
  const el = drawingSurface(width, height)
  const c = context2D(el)
  c.fillStyle = '#c5cbcb'
  c.fillRect(0, 0, width, height)
  sheet(c, true)
  sheet(c, false)
  for (const x of [332, 512, 692]) bolt(c, x, 906, 8)
  c.fillStyle = '#596466'
  c.fillRect(220, 929, 584, 16)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  // Brushed along the length of the shroud. Keep one atlas and a single
  // instanced material across all six housings, including the long WAU704.
  return new T.MeshPhysicalMaterial({ map, metalness: 0.52, roughness: 0.41, anisotropy: 0.38 })
}

// Half-section from crown to recessed foot: transverse offset, height, and
// distance across the skin in atlas pixels. WAU704 has no end caps at mid-car.
const profile = [
  [0.4, crown, 108],
  [0.55, 0.383, 149],
  [0.89, 0.286, 244],
  [0.958, 0.25, 265],
  [0.98, 0.206, 278],
  [0.98, 0.044, 322],
  [0.92, 0.03, 339],
  [0.92, 0, 347],
]
type Vertex = [number, number, number, number, number]

function housing(early: boolean, central: boolean) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const origin = early ? 512 : 1536
  const extent = central ? 2 * half : half
  function quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex) {
    const i = positions.length / 3
    for (const [x, y, z, u, v] of [a, b, c, d]) {
      positions.push(x, y, z)
      uv.push(u / width, 1 - v / height)
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function section(x: number, cap = false) {
    const end = Math.abs(x) === extent
    const u = origin + (central ? half - Math.abs(x) : x) * px
    const edge = (s: number) =>
      profile.map(([z, y, v]): Vertex => {
        z *= s * (end ? 0.978 : 1)
        if (end) y *= 0.956
        return cap ? [x, y, z, 512 + z * px, 940 - y * px] : [x, y, z, u, 384 + s * v]
      })
    return [...edge(-1).reverse(), ...edge(1)]
  }
  const span = extent - 0.1
  const cuts = central ? [-extent, -span, 0, span, extent] : [-extent, -span, span, extent]
  const skin = cuts.map((x) => section(x))
  for (let i = 1; i < skin.length; i++) {
    const a = skin[i - 1],
      b = skin[i]
    for (let j = 1; j < a.length; j++) quad(a[j - 1], a[j], b[j], b[j - 1])
  }
  for (const s of [-1, 1]) {
    const end = section(s * extent, true)
    if (s < 0) end.reverse()
    for (let j = 0; j < profile.length - 1; j++) {
      const k = end.length - j - 1
      quad(end[j], end[j + 1], end[k - 1], end[k])
    }
  }
  // A shallow pressed rim catches grazing light above the flat fan screen.
  for (const s of central ? [-1, 1] : [1]) {
    function ring(i: number, radius: number, h: number): Vertex {
      const a = (i * tau) / 16
      const x = fanX + radius * Math.cos(a)
      const z = -s * radius * Math.sin(a)
      return [s * (central ? x - half : x), crown + h, z, origin + x * px, 384 + z * px]
    }
    for (let i = 0; i < 16; i++) {
      const a = ring(i, 0.37, 0.019),
        b = ring(i + 1, 0.37, 0.019)
      quad(ring(i, 0.387, 0), ring(i + 1, 0.387, 0), b, a)
      quad(a, b, ring(i + 1, 0.352, 0), ring(i, 0.352, 0))
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

let material: T.MeshStandardMaterial | undefined
const shells = new Map<string, T.BufferGeometry>()
// Relative length, height, width and finish. These fit the station's deck
// and collector clearances, not dimensioned factory drawings.
const variants = {
  701: [0.94, 1, 0.97, 0xe6e1d8],
  702: [0.96, 0.98, 0.99, 0xe8e7e2],
  703: [0.98, 0.96, 1, 0xe8eaeb],
  704: [1, 0.95, 1.03, 0xf0f2f1],
  705: [1, 0.98, 1, 0xf8f7f2],
  708: [1.02, 1, 1, 0xfafcfd],
}

export function railCoolers(b: Batch, x: number, model: Cooler) {
  const central = model === 704
  const early = model <= 703
  const key = central ? 'central' : early ? 'early' : 'late'
  if (!shells.has(key)) shells.set(key, housing(early, central))
  // GPU train batches dispose a material clone, but share its canvas.
  // Only scene teardown clears the pixels, not ordinary texture eviction.
  if (!material?.map?.width) material = finish()
  const [w, h, d, tint] = variants[model]
  for (const side of central ? [0] : [-1, 1]) {
    const yaw = side > 0 ? Math.PI : 0
    b.block(x + side * 3.54, roofDeck, 0, w, h, d, tint, material, yaw, 0, 0, shells.get(key))
  }
}
