import type { floorplan } from '../../../../kit/floorplan.ts'
import type { Rect } from '../../../../core/world.ts'

export type Stand = { x: number; z: number; w: number; d: number; yaw: number }
export type Room = ReturnType<typeof room>
const side = Math.PI / 2

// A shop's local +Z faces the customer in the outside passage. Perspective,
// collisions, navigation and people use the same rotated frame, including all
// the oblique bookcases and individual segments of the curved shopfront.
export function room(
  plan: ReturnType<typeof floorplan>,
  id: string,
  x: number,
  y: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  h: number,
  radius = 0,
) {
  const site = { x, z, yaw }
  const at = plan.at(site),
    solids: Rect[] = [],
    walls: Stand[] = [],
    windows: Stand[] = [],
    doors: Stand[] = []
  function block(x: number, z: number, w: number, d: number, yaw = 0, height?: number): Stand {
    solids.push(at.block(y, x, z, w, d, yaw, height))
    return { x, z, w, d, yaw }
  }
  function wall(x: number, z: number, w: number, yaw = 0) {
    walls.push(block(x, z, w, 0.2, yaw))
  }
  function pane(x: number, z: number, w: number, yaw = 0) {
    windows.push(block(x, z, w, 0.12, yaw))
  }
  function door(x: number, z: number, w: number, yaw = 0) {
    doors.push({ x, z, w, d: 0.16, yaw })
  }
  function front(opening: number, west?: { z: number; w: number }) {
    door(0, -0.18, opening)
    for (const s of [-1, 1]) {
      const end = w / 2 - 0.14 - radius
      pane((s * (end + opening / 2)) / 2, -0.18, end - opening / 2)
      if (radius) {
        const step = side / 12
        for (let i = 0; i < 12; i++) {
          const a = step * (i + 0.5)
          pane(
            s * (end + radius * Math.sin(a)),
            -0.18 - radius * (1 - Math.cos(a)),
            2 * radius * Math.tan(step / 2),
            s * a,
          )
        }
      }
      const x = s * (w / 2 - 0.12),
        start = -0.18 - radius
      if (s < 0 && west) {
        const near = west.z + west.w / 2,
          far = west.z - west.w / 2
        wall(x, (near + start) / 2, start - near, side)
        door(x + 0.06, west.z, west.w, -side)
        wall(x, (far - d) / 2, d + far, side)
      } else wall(x, (start - d) / 2, d + start, -s * side)
    }
  }
  function lane(x: number, z: number, X: number, Z: number, n: number) {
    at.lane(y, x, z, X, Z, n)
  }
  function pin(x: number, z: number, zh: string, en: string, jp: string, info: string, detail: string) {
    at.pin(y, x, z, id, 'mall', zh, en, jp, info, detail)
  }
  wall(0, -d + 0.12, w - 0.04)
  return { id, site, y, w, d, h, radius, walls, windows, doors, solids, block, wall, pane, door, lane, pin, front }
}
