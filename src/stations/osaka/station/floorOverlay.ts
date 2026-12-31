import * as T from 'three'
import { canvas, random } from '../../../core/art.ts'

type Joint = (x: number, y: number, w: number, h: number) => void

// Paint the joint and recess it in the same operation. Relief is half the
// albedo resolution; no canvas readback or second copy of the tile layout.
export function floorOverlay(
  name: string,
  roughness: number,
  repeat: [number, number],
  paint: (c: CanvasRenderingContext2D, joint: Joint) => void,
) {
  const size = 256
  const height = new Float32Array(size * size)
  const pixel = (p: number) => Math.max(0, Math.min(size, Math.round(p / 2)))
  const map = canvas(size * 2, size * 2, (c) => {
    paint(c, (x, y, w, h) => {
      c.fillRect(x, y, w, h)
      const left = pixel(x), right = pixel(x + w), bottom = pixel(y + h)
      for (let row = pixel(y); row < bottom; row++)
        height.fill(-1, row * size + left, row * size + right)
    })
  })

  const rng = random(2251)
  // Three samples roughness from G, so RG8 is sufficient for this layer.
  const rough = new Uint8Array(size * size * 2)
  const normals = new Uint8Array(size * size * 4)
  for (let i = 0; i < height.length; i++) {
    const grit = rng() - 0.5
    rough[2 * i + 1] = height[i] < 0 ? 255 : Math.round(226 + 42 * grit)
    height[i] += 0.15 * grit
  }
  // Wrapped slopes; increasing canvas Y runs opposite to texture V.
  for (let y = 0; y < size; y++) {
    const row = y * size, above = ((y + size - 1) % size) * size, below = ((y + 1) % size) * size
    for (let x = 0; x < size; x++) {
      const dx = height[row + (x + size - 1) % size] - height[row + (x + 1) % size]
      const dy = height[below + x] - height[above + x]
      const unit = 127.5 / Math.sqrt(1 + dx * dx + dy * dy)
      const k = (row + x) * 4
      normals[k] = Math.round(127.5 + dx * unit)
      normals[k + 1] = Math.round(127.5 + dy * unit)
      normals[k + 2] = Math.round(127.5 + unit)
      normals[k + 3] = 255
    }
  }
  const normalMap = new T.DataTexture(normals, size, size)
  const roughnessMap = new T.DataTexture(rough, size, size, T.RGFormat)
  for (const t of [map, normalMap, roughnessMap]) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(...repeat)
    t.flipY = map.flipY
    t.anisotropy = 8
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.needsUpdate = true
  }
  // These meshes also draw in non-SSR views. Leave alpha to Three and
  // reflect the station environment and nearby lights as polished dielectrics.
  return new T.MeshStandardMaterial({
    name, map, roughness, roughnessMap, normalMap, normalScale: new T.Vector2(0.1, 0.1), metalness: 0,
  })
}
