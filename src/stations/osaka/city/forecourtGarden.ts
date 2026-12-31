import * as T from 'three'
import { Batch, glow, moduleCanvas, solid, steel, warm } from '../../../core/art.ts'
import { random } from '../../../core/random.ts'
import { greeneryKit } from '../districts/umekita/parkFlora.ts'
import { cityBoard } from '../signage/cityBusBoards.ts'
import { cityIsland } from './forecourtLayout.ts'

const plane = new T.PlaneGeometry()
const disk = new T.CylinderGeometry(0.5, 0.5, 1, 96)
const iron = 0x282e32

// Shared with the JR forecourt. Module canvases are repainted on re-entry.
export const stone = new T.MeshStandardMaterial({
  roughness: 0.72,
  map: moduleCanvas(256, 256, c => {
    const rand = random(57)
    c.fillStyle = '#e1ded8'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5800; i++) {
      c.fillStyle = i % 3 ? '#c2beb6' : '#f3f1ed'
      c.fillRect(rand() * 256, rand() * 256, 1.1, 1.15)
    }
  }),
})
const lamplight = new T.MeshBasicMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  map: moduleCanvas(128, 128, c => {
    const cone = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    cone.addColorStop(0, 'rgba(255,202,128,0.22)')
    cone.addColorStop(0.53, 'rgba(255,197,117,0.09)')
    cone.addColorStop(1, 'rgba(255,192,105,0)')
    c.fillStyle = cone
    c.fillRect(0, 0, 128, 128)
  }),
})

export function lightPool(b: Batch, x: number, y: number, z: number, diameter: number) {
  b.block(x, y, z, diameter, diameter, 1, 0xfff4dd, lamplight, 0, -Math.PI / 2, 0, plane)
}

export function streetTree(b: Batch, x: number, y: number, z: number, variant: number, angle: number, height: number, lit = false) {
  const kit = greeneryKit(b.parent), shape = kit.trees[variant]
  if (!shape.boundingBox) shape.computeBoundingBox()
  const scale = height / shape.boundingBox!.max.y
  b.block(x, y, z, scale, scale, scale, 0xf6e7d3, kit.mat, angle, 0, 0, shape)
  if (lit) b.block(x, y, z, scale, scale, scale, 0xffffff, kit.lightMat, angle, 0, 0, kit.lights[variant])
  for (const side of [-1, 1])
    b.pipe(x + 0.38 * side, y - 0.01, z, x, y + 1.26, z, 0.047, 0x8c7355)
}

function doubleMast(b: Batch, x: number, base: number) {
  const top = 10.46
  b.pipe(x, base, 0, x, 0.65, 0, 0.54, 0x939599, steel)
  b.pipe(x, 0.63, 0, x, 1.33, 0, 0.325, iron, steel)
  b.pipe(x, 1.31, 0, x, top, 0, 0.172, iron, steel)
  for (const side of [-1, 1]) {
    const z = side * 1.68
    b.pipe(x, top - 0.24, 0, x, top, z, 0.105, iron, steel)
    b.pipe(x, top - 0.89, 0, x, top - 0.1, z * 0.71, 0.052, 0x797e7e, steel)
    b.block(x, top, z, 0.46, 0.146, 1.08, iron, steel)
    b.block(x, top - 0.075, z, 0.421, 0.047, 0.968, 0xb3b5b4, steel)
    b.block(x, top - 0.106, z, 0.372, 0.029, 0.904, warm, glow)
  }
}

export function rotaryIsland(parent: T.Group, asphalt: Batch) {
  const { x, z, width, depth, height } = cityIsland
  const island = new T.Group()
  island.name = 'City Bus rotary island'
  island.position.set(x, 0, z)
  parent.add(island)
  const b = new Batch(island), kit = greeneryKit(island)
  // The road sits below the sidewalk datum. Step back a dry apron, a
  // recessed joint and a pale coping before the evergreen bed.
  b.block(0, 0.014, 0, width, 0.248, depth, 0xaaa8a0, stone, 0, 0, 0, disk)
  b.block(0, 0.153, 0, width - 0.15, 0.034, depth - 0.15, 0xdcd6cc, stone, 0, 0, 0, disk)
  b.block(0, 0.244, 0, width - 1.78, 0.18, depth - 1.78, 0x686763, stone, 0, 0, 0, disk)
  b.block(0, height - 0.034, 0, width - 1.66, 0.068, depth - 1.66, 0xd5cec0, stone, 0, 0, 0, disk)
  b.block(0, height, 0, width - 2.27, 0.027, depth - 2.27, 0x382b21, solid, 0, 0, 0, disk)

  const edge = (i: number) => {
    const a = i * Math.PI / 12
    return [(width / 2 - 0.46) * Math.cos(a), (depth / 2 - 0.46) * Math.sin(a)]
  }
  for (let i = 0; i < 24; i++) {
    const [u, v] = edge(i), [U, V] = edge(i + 1)
    b.pipe(u, 0.16, v, u, 0.26, v, 0.236, iron, steel)
    b.pipe(u, 0.24, v, u, 1.09, v, 0.131, iron, steel)
    for (const h of [0.757, 0.983]) b.pipe(u, h, v, u, h + 0.086, v, 0.136, 0xfffcf1)
    if (i % 3 !== 2) for (const h of [0.49, 0.88])
      b.pipe(u, h, v, U, h, V, 0.057, iron, steel)
  }
  for (const d of [-1, 1]) {
    const mast = d * 6.59
    doubleMast(b, mast, height)
    // Only the light falls on the road. Both arms and their footings
    // belong to the island batch, entirely within the stone curb.
    for (const side of [-1, 1]) lightPool(asphalt, x + mast, -0.024, z + side * 6.8, 9.2)
    streetTree(b, d * 3.34, height + 0.01, d * 0.62, 0, d * 1.62, d > 0 ? 5.8 : 6.55)
    lightPool(b, d * 3.67, height + 0.022, 0, 5.2)
  }
  for (let i = 0; i < 56; i++) {
    const a = i * Math.PI / 28, u = Math.cos(a), v = Math.sin(a)
    if (i % 14 === 0 || (v < 0 && Math.abs(u) < 0.42)) continue
    for (const inset of [0, 0.62]) {
      const h = (Math.floor(i / 7) % 2 ? 0.71 : 0.55) + inset * 0.31
      b.block((6.8 - inset) * u, height, (4.33 - inset) * v, 1.02, h, 0.89,
        inset ? 0x92bb78 : 0x78a374, kit.mat, -a, 0, 0, kit.shrubbery)
    }
  }
  cityBoard(b, 0, height, -3.46, 4.96, 4.03)
  b.finish()
}
