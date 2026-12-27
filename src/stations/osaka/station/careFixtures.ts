import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Batch, glow, steel } from '../../../core/art.ts'
import type { Rect } from '../../../core/world.ts'
import { glaze } from '../districts/interiors/interiorArt.ts'

type Row = Pick<Rect, 'x0' | 'x1' | 'z0' | 'z1'>
type BasinRow = Row & { count: number; dir: 1 | -1 }
const black = 0x25272d, chrome = 0xc5cace, white = 0xfafaf4
export const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.12)
const silvered = new T.MeshStandardMaterial({ roughness: 0.085, metalness: 0.78 })

// Revolve the continuous underside, lip and recessed bowl, then square the
// cross section without losing rounded corners.
function basin() {
  const profile = [
    [0, -0.5], [0.24, -0.5], [0.29, -0.45], [0.47, 0.28], [0.5, 0.41],
    [0.5, 0.47], [0.49, 0.5], [0.41, 0.5], [0.38, 0.46], [0.31, -0.09], [0.25, -0.19], [0, -0.23],
  ]
  const geo = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 32)
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z)
    if (!r) continue
    const scale = r / (x ** 6 + z ** 6) ** (1 / 6)
    p.setXYZ(i, x * scale, p.getY(i), z * scale)
  }
  geo.computeVertexNormals()
  return geo
}
const porcelain = basin()

export function drawCareMirror(b: Batch, x: number, pz: number, yaw: number, w: number) {
  const sx = Math.sin(yaw), sz = Math.cos(yaw)
  b.block(x, 1.67, pz, w, 1.2, 0.036, chrome, steel, yaw)
  b.block(x + sx * 0.023, 1.67, pz + sz * 0.023, w - 0.032, 1.16, 0.014, 0xc5e0ec, silvered, yaw)
  for (const d of [-1, 1])
    b.block(x + d * sz * w / 2, 1.67, pz - d * sx * w / 2, 0.018, 1.18, 0.048, 0xf6fcff, glow, yaw)
}

export function drawCareBasins(b: Batch, rows: readonly BasinRow[], bricks: T.Material, h: number) {
  for (const row of rows) {
    const { x0, x1, z0, z1, dir, count } = row
    const wall = dir > 0 ? z0 : z1
    const yaw = dir > 0 ? 0 : Math.PI
    const pitch = (x1 - x0) / count
    const cx = (x0 + x1) / 2, depth = z1 - z0
    b.block(cx, 0.51, wall + dir * 0.06, x1 - x0, 1.02, 0.12, black)
    b.block(cx, 1.01, wall + dir * 0.09, x1 - x0, 0.04, 0.18, 0x474751, steel)
    b.block(cx, 0.019, wall + dir * 0.51, x1 - x0, 0.009, 1.02, 0xa2a5aa)
    for (let i = 0; i < count; i++) {
      const x = x0 + pitch * (i + 0.5), pz = wall + dir * (depth + 0.09) / 2
      b.wall(x, (h + 1.03) / 2, wall + dir * 0.009, pitch, h - 1.03, yaw, bricks, 0xa0a1a3)
      drawCareMirror(b, x, wall + dir * 0.036, yaw, 0.46)
      // Wall-hung high-back bowl, shallow rim, sensor tap and trap.
      b.block(x, 0.702, pz, 0.555, 0.22, depth - 0.09, white, glaze, 0, 0, 0, porcelain)
      b.pipe(x, 0.65, pz, x, 0.66, pz, 0.061, 0x8b9194, steel)
      b.block(x, 0.875, wall + dir * 0.14, 0.54, 0.15, 0.075, white, glaze, 0, 0, 0, rounded)
      b.pipe(x, 0.9, wall + dir * 0.17, x, 0.87, wall + dir * 0.31, 0.047, chrome, steel)
      b.pipe(x, 0.87, wall + dir * 0.295, x, 0.847, wall + dir * 0.295, 0.033, black, steel)
      b.pipe(x, 0.62, pz, x, 0.52, pz, 0.055, chrome, steel)
      b.pipe(x, 0.52, pz, x, 0.52, wall + dir * 0.1, 0.055, chrome, steel)
      b.block(x + 0.35, 0.85, wall + dir * 0.153, 0.046, 0.052, 0.081, chrome, steel)
    }
  }
}

export function drawCareUrinals(b: Batch, bank: Row, count: number, bricks: T.Material, h: number) {
  const cx = (bank.x0 + bank.x1) / 2
  b.wall(cx, (h + 1.17) / 2, bank.z0 + 0.01, bank.x1 - bank.x0, h - 1.18, 0, bricks, 0x98999d)
  b.block(cx, 0.6, bank.z0 + 0.1, bank.x1 - bank.x0, 1.2, 0.2, black)
  for (let i = 0; i < count; i++) {
    const x = bank.x0 + (i + 0.5) * (bank.x1 - bank.x0) / count
    b.block(x, 0.7, bank.z0 + 0.245, 0.35, 0.82, 0.14, white, glaze, 0, 0, 0, rounded)
    b.block(x, 0.39, bank.z0 + 0.37, 0.36, 0.24, 0.36, white, glaze, 0, 0, 0, porcelain)
    b.block(x, 0.99, bank.z0 + 0.318, 0.07, 0.03, 0.012, chrome, steel)
  }
  for (const x of [bank.x0 + 0.11, bank.x0 + 0.72]) {
    b.pipe(x, 0.86, bank.z0 + 0.2, x, 0.86, bank.z1 - 0.05, 0.038, white, glaze)
    b.pipe(x, 0.86, bank.z1 - 0.05, x, 0.66, bank.z1 - 0.05, 0.038, white, glaze)
    b.pipe(x, 0.66, bank.z1 - 0.05, x, 0.66, bank.z0 + 0.2, 0.038, white, glaze)
  }
}
