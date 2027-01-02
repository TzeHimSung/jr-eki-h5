import * as T from 'three'
import { moduleCanvas, label, steel } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import type { Bay } from './platformRoof.ts'

const sheet = new T.PlaneGeometry()
const disc = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const shell = 0xe7e3d9
const graphite = 0x292929
const seam = 0x959393
const face = new T.MeshBasicMaterial({ name: 'Loop twin light', color: new T.Color(3.2, 3.04, 2.72) })

// One bay on either side of the centre line. Work in fraction-of-bay
// coordinates so the pools of light travel with the paired fittings.
const lining = new T.MeshStandardMaterial({
  name: 'Loop Line soffit',
  roughness: 0.65,
  metalness: 0.08,
  emissive: 0x605c58,
  emissiveIntensity: 0.04,
  map: moduleCanvas(1024, 768, (c) => {
    const wash = c.createLinearGradient(0, 0, 0, 768)
    wash.addColorStop(0, '#b8b7b0')
    wash.addColorStop(0.21, '#e5dfdb')
    wash.addColorStop(0.74, '#d9d8d6')
    wash.addColorStop(1, '#b9b5ad')
    c.fillStyle = wash
    c.fillRect(0, 0, 1024, 768)
    for (const u of [256, 768]) {
      const pool = c.createRadialGradient(u, 479, 11, u, 479, 296)
      pool.addColorStop(0, '#fffef6d1')
      pool.addColorStop(0.55, '#fffdf85a')
      pool.addColorStop(1, '#fffbea00')
      c.fillStyle = pool
      c.fillRect(u - 296, 175, 592, 592)
    }
    for (let i = 0; i < 768; i += 12) {
      c.fillStyle = '#6a66600e'
      c.fillRect(0, i, 1024, 1)
      c.fillStyle = '#ffffff36'
      c.fillRect(0, i + 1, 1024, 1)
    }
    for (let x = 0; x < 1024; x += 512) {
      c.fillStyle = '#888683'
      c.fillRect(x, 0, 2, 768)
      c.fillStyle = '#fffef8'
      c.fillRect(x + 2, 0, 2, 768)
    }
    c.fillStyle = '#969188'
    c.fillRect(0, 207, 1024, 2)
    c.fillStyle = '#fffcf8'
    c.fillRect(0, 209, 1024, 2)
  }),
})
const blades = new T.MeshStandardMaterial({
  name: 'Loop edge blades',
  roughness: 0.52,
  emissive: 0x514f4a,
  emissiveIntensity: 0.04,
  map: moduleCanvas(768, 96, (c) => {
    for (let x = 0; x < 768; x += 12) {
      c.fillStyle = '#41434a'
      c.fillRect(x, 0, 12, 96)
      c.fillStyle = '#c9c7c3'
      c.fillRect(x + 2, 0, 9, 96)
      c.fillStyle = '#f7f1ec'
      c.fillRect(x + 2, 0, 2, 96)
    }
  }),
})
const grille = new T.MeshBasicMaterial({
  map: moduleCanvas(288, 144, (c) => {
    c.fillStyle = '#c5bfb4'
    c.fillRect(0, 0, 288, 144)
    c.fillStyle = '#605e58'
    for (let y = 4; y < 144; y += 4) for (let x = 4; x < 288; x += 4) c.fillRect(x + (y % 8 ? 1 : 0), y, 2, 2)
    label(c, 'JR', 244, 117, 24, '#33383b', 800)
  }),
})

export function platformFittings(
  b: Bay,
  y: number,
  side: number,
  cameraZ = 0.53,
  dark = false,
  speakerZ = 1.98,
) {
  // The PA cases face opposite ways. The camera has a separate tilted
  // yoke, a hood, a lens and a short return of exposed cable.
  const { matteRubber, paintedSteel } = jrPbr()
  const body = dark ? 0x262b30 : shell
  const trim = dark ? 0x454d54 : seam
  const hood = dark ? 0x384047 : 0xd5d2c7
  const v = -side * speakerZ
  const u = side * 1.069
  b.block(u, y - 0.085, v, 0.22, 0.14, 0.37, body, paintedSteel)
  b.block(u, y - 0.24, v, 0.249, 0.237, 0.475, body, paintedSteel, 0, 0, -side * 0.2)
  b.block(
    u + side * 0.125,
    y - 0.265,
    v,
    0.454,
    0.213,
    1,
    dark ? 0x869099 : 0xffffff,
    grille,
    (side * Math.PI) / 2,
    0.2,
    0,
    sheet,
  )
  b.block(-0.6, y - 0.014, side * cameraZ, 0.24, 0.028, 0.21, trim, steel)
  b.pipe(-0.6, y, side * cameraZ, -0.6, y - 0.239, side * cameraZ, 0.047, body, paintedSteel)
  b.pipe(-0.677, y, side * (cameraZ - 0.01), -0.74, y - 0.197, side * (cameraZ - 0.01), 0.012, graphite, matteRubber)
  b.pipe(-0.74, y - 0.197, side * (cameraZ - 0.01), -0.59, y - 0.234, side * (cameraZ - 0.01), 0.012, graphite, matteRubber)
  const a = Math.PI / 2 - side * 0.24
  b.block(-0.61, y - 0.32, side * cameraZ, 0.13, 0.12, 0.307, body, paintedSteel, a, 0.45)
  b.block(-0.58, y - 0.269, side * (cameraZ + 0.007), 0.168, 0.022, 0.349, hood, steel, a, 0.45)
  b.block(-0.471, y - 0.39, side * (cameraZ + 0.034), 0.094, 0.083, 0.014, graphite, paintedSteel, a, 0.45)
  b.block(-0.456, y - 0.397, side * (cameraZ + 0.039), 0.053, 0.022, 0.053, 0x13263c, steel, a, 2.02, 0, disc)
}

export function loopCeiling(b: Bay, length: number, gap: number, index: number, y: number) {
  const { paintedSteel } = jrPbr()
  for (const s of [-1, 1]) {
    const reach = 4.32
    // The last bay stops on either side of the step well.
    const z = s * (reach + gap) * 0.5
    b.block(
      0,
      y,
      z,
      length + 0.023,
      reach - gap,
      1,
      0xffffff,
      lining,
      s < 0 ? Math.PI : 0,
      Math.PI / 2,
      0,
      sheet,
    )
    b.block(0, y - 0.021, s * 4.857, length + 0.023, 1.075, 1, 0xffffff, blades, 0, Math.PI / 2, 0, sheet)
    b.block(0, y - 0.021, s * reach, length, 0.106, 0.055, shell, paintedSteel)
    b.block(0, y - 0.029, s * 5.388, length, 0.139, 0.048, seam, steel)
    if (gap > 0) {
      b.block(0, y + 0.273, s * gap, length, 0.572, 0.073, shell, paintedSteel)
      continue
    }
    // Two lamps in one black reveal, rather than another fluorescent strip.
    for (const d of [-1, 1]) {
      const x = (d * length) / 4
      b.block(x, y - 0.006, s * 1.63, 0.291, 0.019, 0.71, seam, paintedSteel)
      b.block(x, y - 0.017, s * 1.63, 0.273, 0.013, 0.686, 0x121415, paintedSteel)
      for (const dz of [-0.174, 0.174]) {
        b.block(x, y - 0.024, s * 1.63 + dz, 0.202, 0.016, 0.202, 0x58564f, steel, 0, 0, 0, disc)
        b.block(x, y - 0.033, s * 1.63 + dz, 0.171, 0.012, 0.171, 0xffffff, face, 0, 0, 0, disc)
      }
    }
    b.block(-0.12, y - 0.001, s * 2.87, 0.59, 0.014, 0.59, seam, paintedSteel)
    b.block(-0.12, y - 0.008, s * 2.87, 0.576, 0.01, 0.576, 0xd9d6cf, lining)
    b.block(0.124, y - 0.016, s * 2.875, 0.031, 0.012, 0.031, 0x494744, steel)
  }
  if (index === 1 || index === 6) platformFittings(b, y, index === 1 ? 1 : -1)
  if (index === 0 || index === 6)
    b.block(((index ? 1 : -1) * length) / 2, y + 0.303, 0, 0.067, 0.627, 8.65, shell, paintedSteel)
}
