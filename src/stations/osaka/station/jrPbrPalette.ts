import * as T from 'three'
import { applyInstancedWorldUv, moduleCanvas, random } from '../../../core/art.ts'

const size = 256
const tau = Math.PI * 2
type Relief = (u: number, v: number, grit: number) =>
  [red: number, green: number, blue: number, heightMm: number, roughness: number, occlusion?: number]

// A periodic noise lattice. Integer periods keep warped veins and fibres
// continuous even where their sampling coordinates cross a tile edge.
const rng = random(6173)
const lattice = Float32Array.from({ length: size * size }, () => rng() - 0.5)
function noise(u: number, v: number, nx: number, ny = nx) {
  const x = (u - Math.floor(u)) * nx, y = (v - Math.floor(v)) * ny
  const i = Math.floor(x), j = Math.floor(y)
  const right = (i + 1) % nx, below = ((j + 1) % ny) * size
  const a = x - i, b = y - j
  const s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b)
  return (lattice[j * size + i] * (1 - s) + lattice[j * size + right] * s) * (1 - t)
    + (lattice[below + i] * (1 - s) + lattice[below + right] * s) * t
}

function seam(x: number, width: number) {
  return Math.max(0, 1 - Math.abs(x - Math.round(x)) / width)
}

function paint(c: CanvasRenderingContext2D, meters: number, sample: Relief) {
  const diffuse = c.createImageData?.(size, size)
  // Offline geometry audits have a dimensions-only canvas.
  if (!diffuse?.data?.length) return
  const normal = c.createImageData(size, size)
  const arm = c.createImageData(size, size)
  const rgb = diffuse.data, n = normal.data, packed = arm.data
  const height = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x, k = i * 4
      const [r, g, b, mm, rough, ao = 1] = sample((x + 0.5) / size, (y + 0.5) / size, lattice[i])
      rgb[k] = r
      rgb[k + 1] = g
      rgb[k + 2] = b
      height[i] = mm
      packed[k] = 255 * ao
      packed[k + 1] = 255 * rough
      packed[k + 2] = 255 // leave the calibrated metalness scalar unchanged
      rgb[k + 3] = packed[k + 3] = n[k + 3] = 255
    }
  }
  // Wrapped central differences in physical units. Canvas Y points down,
  // opposite the V axis of a Three canvas texture.
  const slope = size / (2000 * meters)
  for (let y = 0; y < size; y++) {
    const row = y * size, above = ((y + size - 1) % size) * size, below = ((y + 1) % size) * size
    for (let x = 0; x < size; x++) {
      const k = (row + x) * 4
      const dx = (height[row + ((x + size - 1) % size)] - height[row + ((x + 1) % size)]) * slope
      const dy = (height[below + x] - height[above + x]) * slope
      const unit = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)
      n[k] = 127.5 + unit * dx
      n[k + 1] = 127.5 + unit * dy
      n[k + 2] = 127.5 + unit
    }
  }
  return { diffuse, normal, arm }
}

// A scene borrowing just a few finishes need not allocate the other canvases.
const materials = new Map<string, T.MeshStandardMaterial>()
function finish(name: string, meters: number, roughness: number, metalness: number, sample: Relief, opacity = 1) {
  const cached = materials.get(name)
  if (cached) return cached
  // moduleCanvas restores in registration order. Evaluate the relief once
  // per triplet, retaining neither its height field nor pixels after upload.
  let pixels: ReturnType<typeof paint>
  let arm: T.CanvasTexture | undefined
  function layer(channel: keyof NonNullable<ReturnType<typeof paint>>) {
    const map = moduleCanvas(size, size, (c) => {
      pixels ??= paint(c, meters, sample)
      if (!pixels) return
      c.putImageData(pixels[channel], 0, 0)
      // A mesh borrowing only albedo may leave the ARM canvas live.
      if (channel === 'arm' || arm?.image.width) pixels = undefined
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    if (channel !== 'diffuse') map.colorSpace = T.NoColorSpace
    return map
  }
  const map = layer('diffuse'), normalMap = layer('normal')
  arm = layer('arm')
  const mat = new T.MeshStandardMaterial({
    name, roughness, metalness, map, normalMap, roughnessMap: arm, aoMap: arm, metalnessMap: arm,
    side: T.FrontSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1,
  })
  applyInstancedWorldUv(mat, meters)
  materials.set(name, mat)
  return mat
}

const powder: Relief = (u, v, grit) => {
  const peel = noise(u, v, 96) + grit * 0.38
  const tint = 242 + 5 * peel
  return [tint, tint, tint, 0.85 * peel, 1]
}

const oak: Relief = (u, v, grit) => {
  const board = v * 10
  const groove = seam(board, 0.055)
  const bend = noise(u, v, 3, 9) + 0.18 * noise(u, v, 8, 27)
  const rings = Math.sin(tau * (v * 43 + bend * 1.4))
  const pore = noise(u, v + bend * 0.01, 18, 165)
  const grain = 9 * rings + 18 * pore + 8 * grit + 22 * lattice[Math.floor(board)] - 45 * groove
  return [193 + grain, 148 + grain, 98 + 0.82 * grain, 0.45 * pore + rings * 0.18 - 2.8 * groove,
    0.93 - 0.05 * rings + 0.05 * groove, 1 - 0.26 * groove]
}

const marble: Relief = (u, v, grit) => {
  const bevel = Math.max(seam(u * 2, 0.018), seam(v * 3, 0.028))
  const bed = noise(u, v, 3, 7)
  const vein = seam(u + 3 * v + bed * 0.55 + noise(u, v, 15, 29) * 0.09, 0.04)
  const mineral = 14 * bed + 6 * noise(u, v, 19, 85) + 4 * grit - 17 * vein - 36 * bevel
  return [230 + mineral, 221 + mineral, 204 + mineral, 0.12 * grit - 0.25 * vein - 2.9 * bevel,
    0.95 + 0.08 * bed + 0.05 * bevel, 1 - 0.24 * bevel]
}

const granite: Relief = (u, v, grit) => {
  const crystal = noise(u, v, 95) + grit * 0.42
  const mica = crystal < -0.28 ? -39 : crystal > 0.26 ? 54 : 0
  const tone = 132 + 13 * noise(u, v, 9) + 30 * grit + mica
  return [tone, tone + 1, tone + 3, 1.4 * crystal + 0.6 * grit, 0.92 - 0.17 * crystal]
}

const acoustic: Relief = (u, v, grit) => {
  const x = (48 * u) % 1 - 0.5, y = (48 * v) % 1 - 0.5
  const hole = T.MathUtils.smoothstep(0.22 - Math.sqrt(x * x + y * y), 0, 0.14)
  const satin = 232 + 5 * grit - 76 * hole
  return [satin, satin + 1, satin + 2, 0.11 * grit - 1.7 * hole, 0.82 + 0.18 * hole, 1 - 0.55 * hole]
}

// Five rows of rounded warning blisters on a 300 mm non-slip tile.
const tactile: Relief = (u, v, grit) => {
  const r = Math.hypot((5 * u) % 1 - 0.5, (5 * v) % 1 - 0.5)
  const stud = 1 - T.MathUtils.smoothstep(r, 0.1, 0.21)
  const joint = Math.max(seam(u, 0.009), seam(v, 0.009))
  const tone = 12 * grit + 11 * stud - 36 * joint
  return [242 + tone, 188 + tone, 42 + tone, 5 * stud - 1.2 * joint + 0.18 * grit, 0.96 - 0.08 * stud + 0.08 * grit]
}

const rubber: Relief = (u, v, grit) => {
  const pebble = noise(u, v, 111) + grit * 0.31
  const tone = 42 + 14 * pebble
  return [tone, tone + 1, tone + 3, 0.56 * pebble, 0.95 - 0.06 * pebble]
}

const frost: Relief = (_u, _v, grit) =>
  [224 + 8 * grit, 236 + 8 * grit, 238 + 8 * grit, 0.13 * grit, 0.95 + 0.09 * grit]

const turf: Relief = (u, v, grit) => {
  const macro = noise(u, v, 2, 2)
  const nap = noise(u + 0.08 * macro, v - 0.06 * macro, 5, 4)
  const blade = noise(u + 0.022 * noise(u, v, 14, 19), v, 168, 61)
  const tip = noise(u - v, v, 117, 89)
  const tint = 14 * macro + 15 * nap + 42 * blade + 24 * tip + 18 * grit
  return [84 + tint, 117 + tint, 55 + tint * 0.66, 2.8 * blade + 1.5 * tip + grit, 0.95 - 0.07 * blade]
}

const palette = {
  get paintedSteel() { return finish('JR painted steel', 2, 0.36, 0.38, powder) },
  get architecturalWood() { return finish('JR architectural oak', 1.6, 0.56, 0, oak) },
  get honedMarble() { return finish('JR honed marble', 1.8, 0.30, 0, marble) },
  get flamedGranite() { return finish('JR flamed granite', 1.2, 0.68, 0.02, granite) },
  get perforatedMetal() { return finish('JR perforated metal', 0.8, 0.40, 0.62, acoustic) },
  get tactilePbr() { return finish('JR tactile paving', 0.30, 0.78, 0, tactile) },
  get matteRubber() { return finish('JR matte rubber', 0.6, 0.88, 0, rubber) },
  get frostedGlassPbr() { return finish('JR frosted glass', 0.6, 0.42, 0.08, frost, 0.55) },
  get turfPbr() { return finish('JR artificial turf', 1.5, 0.94, 0, turf) },
}

export function jrPbr() {
  return palette
}
