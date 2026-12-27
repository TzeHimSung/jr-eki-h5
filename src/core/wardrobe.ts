import { MathUtils, Uint8BufferAttribute, type BufferGeometry } from 'three'

const smooth = MathUtils.smoothstep

// Decoded MakeHuman coordinates, 10 units ≈ 1 m. All six atlases put
// clothing in the first tile, but pack the trouser islands differently.
const cuts = {
  // Shoulder, waist and hem ratios followed by hem drop in model units.
  office: [1.04, 1.05, 1.03, 0.05],
  tailored: [0.87, 0.86, 1.05, 1.22],
  traveller: [1, 1, 1, 0],
  pedestrian: [0.87, 0.88, 1.08, 0.84],
  commuter: [1.05, 1.1, 1.02, 0.35],
  visitor: [0.86, 0.88, 1.02, 0],
} as const

function trousers(file: string, u: number, v: number) {
  if (file === 'office' || file === 'tailored') return u < 0.25 && v > 0.234
  if (file === 'traveller' || file === 'pedestrian') return u < 0.2 && v > 0.275
  return u > 0.117 && u < 0.238
}

// Fit the shared rest mesh once, before simplification, so the rig, motion
// vectors and both instanced tiers use the same silhouette and panel IDs.
export function tailorBody(file: string, geometry: BufferGeometry) {
  const p = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
  const panels = new Uint8BufferAttribute(new Uint8Array(p.count), 1)
  geometry.setAttribute('garment', panels)
  const cut = cuts[file as keyof typeof cuts]
  if (!cut || !uv) return
  const [shoulders, waist, hem, length] = cut
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    const slot = Math.floor(3 * u) + 3 * Math.floor(2 * v)
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (slot === 0) {
      if (trousers(file, u, v)) {
        panels.setX(i, 2)
        // Keep the trouser waistband beneath a longer, fitted jacket,
        // including at full stride where it follows the thigh joint.
        if (file === 'tailored' || file === 'pedestrian') {
          const under = smooth(y, 5.1, 8) * (file === 'tailored' ? 1 : 0.55)
          p.setXYZ(i, x * (1 - 0.17 * under), y, 0.2 + (z - 0.2) * (1 - 0.36 * under))
        }
        // Give the cuffs clearance over the ankle boots.
        if (y < 3) {
          const cuff = 1 - smooth(y, 2, 3)
          const axis = Math.sign(x) * (2.17 - 0.15 * (y - 0.93))
          p.setXYZ(i, x + (x - axis) * 0.2 * cuff, y, z * (1 + 0.15 * cuff))
        }
        continue
      }
      panels.setX(i, 1)
      // Ease into the shoulder seam and taper to zero at the sleeve
      // openings. Preserve the hand positions used by the grip solver.
      const shoulder = smooth(y, 10.3, 13.3)
      const edge = 1 - smooth(y, 8.15, 10.5)
      const fit = 1 + (waist - 1 + (shoulders - waist) * shoulder + (hem - waist) * edge)
        * (1 - smooth(Math.abs(x), 2.0, 3.95)) * (1 - smooth(y, 13.65, 14.35))
      const slope = Math.min(shoulders - 1, 0) * shoulder * smooth(Math.abs(x), 1.0, 1.9)
        * (1 - smooth(Math.abs(x), 2.1, 3.3))
      const depth = 1 + 0.52 * (fit - 1) * (1 - smooth(y, 11, 12.5))
        + (file === 'tailored' ? 0.13 * edge : 0)
        + (file === 'visitor' ? 0.06 * shoulder : 0)
      p.setXYZ(i, x * fit, y - edge * length + slope, 0.2 + (z - 0.2) * depth)
    } else if (slot === 2) {
      panels.setX(i, 3)
      // Sweep the fringe out of the sight line without moving the scalp.
      if (file === 'commuter' || file === 'pedestrian') {
        const fringe = smooth(z, 0.82, 1.38) * (1 - smooth(y, 15.2, 16.72))
        p.setXYZ(i, x - 0.27 * fringe, y + 0.65 * fringe, z - 0.13 * fringe)
      } else if (file === 'tailored') {
        const tail = 1 - smooth(y, 13, 15.35)
        p.setXYZ(i, x + 0.27 * tail, y - 0.52 * tail, z - 0.25 * tail)
      } else if (file === 'visitor') {
        const tips = 1 - smooth(y, 9, 14.5)
        const back = 1 - smooth(y, 12.8, 15.25)
        const crown = smooth(y, 15.3, 16.55)
        p.setXYZ(i, x * (1 - 0.12 * tips + 0.04 * crown), y + 1.38 * tips + 0.055 * crown, z - 0.21 * back)
      }
    } else if (slot === 3) panels.setX(i, 4)
  }
}
