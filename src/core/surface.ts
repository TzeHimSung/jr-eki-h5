import { ShapeUtils, Vector2 } from 'three'
import type { Surface } from './world.ts'

// Rings in the bake are closed. Each floor lives in XY before rotation into XZ.
// Camera sweeps must see exactly the holes cut for stairs in the visible mesh.
export function tessellate(surface: Pick<Surface, 'rings'>) {
  const rings = surface.rings.map((r) => r.slice(0, -1).map(([x, z]) => new Vector2(x, -z)))
  const faces = ShapeUtils.triangulateShape(rings[0], rings.slice(1))
  return { points: rings.flat(), faces }
}
