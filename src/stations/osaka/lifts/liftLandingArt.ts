import * as T from 'three'
import { type Batch, canvas, glow, label, moduleCanvas, rod16, steel } from '../../../core/art.ts'
import { drawPictogram } from '../signage/index.ts'

const satin = 0xd7d8d5
const gasket = 0x252e35
const sides = [-1, 1] as const

// One live smoked-glass face per bank. The outline remains visible at rest;
// only the arrow for the current direction fills in.
export function hallIndicator(initial: string, compact = false) {
  const w = compact ? 252 : 256, h = compact ? 94 : 128
  const map = canvas(w, h, () => {})
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  const c = map.image.getContext('2d')!
  const glass = c.createLinearGradient(0, 0, w * 0.09, h)
  glass.addColorStop(0, '#37464e')
  glass.addColorStop(0.4, '#1c292f')
  glass.addColorStop(0.41, '#091317')
  glass.addColorStop(1, '#111c22')
  let last = ''
  function draw(text: string, direction: number) {
    const key = text + '|' + direction
    if (last === key) return
    last = key
    c.fillStyle = glass
    c.fillRect(0, 0, w, h)
    for (const s of sides) {
      const x = s === 1 ? 34 : w - 34
      c.beginPath()
      c.moveTo(x, h / 2 - s * 21)
      c.lineTo(x + 21, h / 2 + s * 16)
      c.lineTo(x - 21, h / 2 + s * 16)
      c.closePath()
      const lit = s === direction
      c.lineWidth = 4
      c.shadowColor = c.strokeStyle = c.fillStyle = s === 1 ? '#76ffbe' : '#ffe8b9'
      c.shadowBlur = lit ? 12 : 4
      c.globalAlpha = direction && !lit ? 0.18 : 1
      if (lit) c.fill()
      else c.stroke()
    }
    c.globalAlpha = 1
    c.shadowBlur = 0
    label(c, text, w / 2, h / 2 + 1, compact ? 68 : 74, '#fff4d9', 720, 'center', 124)
    map.needsUpdate = true
  }
  draw(initial, 0)
  return { draw, material }
}

// Sweep one folded stainless profile around the opening. The head and both
// returns meet on the same mitres, with the entire fold ahead of the leaves.
export function liftFrame(half: number, height: number, width: number) {
  const profile = [
    [0, -0.017], [0, 0.025], [0.039, 0.084], [0.046, 0.09],
    [width - 0.022, 0.09], [width, 0.066], [width, -0.017],
  ]
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 1; j < profile.length; j++) {
    for (let i = 0; i < 3; i++) {
      const n = position.length / 3
      for (const [r, z] of [profile[j - 1], profile[j]]) {
        const x = half + r, top = height + r
        const corners = [[-x, 0], [-x, top], [x, top], [x, 0]]
        for (const [u, y] of [corners[i], corners[i + 1]]) {
          position.push(u, y, z)
          uv.push(i === 1 ? u : y, r + z * 0.5)
        }
      }
      index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
    }
  }
  const frame = new T.BufferGeometry()
  frame.name = 'Lift stainless mitred return'
  frame.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  frame.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  frame.setIndex(index)
  frame.computeVertexNormals()

  return (b: Batch, z: number, led?: T.MeshBasicMaterial, x = 0) => {
    b.block(x, 0, z, 1, 1, 1, satin, steel, 0, 0, 0, frame)
    b.block(x, height + 0.002, z + 0.024, 2 * half - 0.035, 0.014, 0.032, 0xffefce, glow)
    const y = height + width / 2 + 0.007
    if (led) {
      const h = Math.min(0.188, width - 0.034)
      const face = led.map!.image as HTMLCanvasElement
      const w = h * face.width / face.height
      b.block(x, y, z + 0.095, w + 0.044, h + 0.018, 0.022, gasket, steel)
      b.wall(x, y, z + 0.108, w, h, 0, led)
    } else {
      // The other two atrium doors are architectural, not call points.
      b.block(x, y, z + 0.093, 0.38, 0.028, 0.012, 0xffefd1, glow)
    }

    // Recessed, open channels between the stainless sill lands. The peaks
    // finish at +8 mm, below the lowest edge of the moving landing doors.
    b.block(x, 0.003, z + 0.01, 2 * half, 0.004, 0.22, gasket, steel)
    for (let i = 0; i < 5; i++)
      b.block(x, 0.0065, z - 0.078 + i * 0.044, 2 * half - 0.004, 0.003, 0.037, satin, steel)
  }
}

const arrow = new T.CircleGeometry(0.5, 3, Math.PI / 2)
const access = new T.MeshBasicMaterial({
  toneMapped: false,
  map: moduleCanvas(96, 96, (c) => {
    c.fillStyle = '#145891'
    c.fillRect(0, 0, 96, 96)
    drawPictogram(c, 48, 48, 76, 'wheelchair', '#fff', '#145891')
  }),
})

export function hallCalls(b: Batch, x: number, z: number, levels: readonly number[], level: number) {
  b.block(x, 1.09, z + 0.031, 0.187, 0.73, 0.073, gasket, steel)
  b.block(x, 1.09, z + 0.07, 0.176, 0.716, 0.01, satin, steel)
  b.wall(x, 1.057, z + 0.077, 0.078, 0.078, 0, access)
  const directions = sides.filter(s => levels.some(y => s * (y - level) > 0))
  for (const center of [1.27, 0.903]) {
    for (const s of directions) {
      const y = center + (directions.length === 2 ? s * 0.056 : 0)
      const u = x - 0.021
      b.block(u, y, z + 0.078, 0.091, 0.01, 0.091, gasket, steel, 0, Math.PI / 2, 0, rod16)
      b.block(u, y, z + 0.085, 0.079, 0.009, 0.079, satin, steel, 0, Math.PI / 2, 0, rod16)
      b.block(u, y, z + 0.09, 0.062, 0.007, 0.062, gasket, steel, 0, Math.PI / 2, 0, rod16)
      b.block(u, y - s * 0.004, z + 0.094, 0.048, 0.048, 1,
        s > 0 ? 0x8fffd0 : 0xffe8ba, glow, 0, 0, s > 0 ? 0 : Math.PI, arrow)
      // Raised tactile cells to the right of the key, not a flat printed grid.
      for (const [i, j] of [[0, 0], [0, s], [1, s], [2, -s], [3, 0], [3, s]])
        b.block(x + 0.035 + i * 0.009, y + j * 0.009, z + 0.076, 0.005, 0.003, 0.005,
          0x686e71, steel, 0, Math.PI / 2, 0, rod16)
    }
  }
}
