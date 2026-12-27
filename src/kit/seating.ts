import { localPoint, type Seat } from '../core/world.ts'
import type { Site } from './floorplan.ts'

// Local +Z is the seated person's gaze. The independent standing point
// can be beside a longitudinal bench or a chair tucked under a table.
export function chair(
  site: Site, id: string, y: number, u: number, v: number, yaw: number,
  height: number, aisleU: number, aisleV: number,
): Seat {
  const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
  const [X, Z] = localPoint(site.x, site.z, site.yaw, aisleU, aisleV)
  return { id, x, y, z, yaw: site.yaw + yaw, height, stand: { x: X, y, z: Z } }
}
