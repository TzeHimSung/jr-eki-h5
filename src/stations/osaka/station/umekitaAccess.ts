import { floorplan } from '../../../kit/floorplan.ts'
import { platformAt, platforms } from '../rail/railProfiles.ts'

// JR plan 7/7 and the two 3D layers: on each island the B2 openings
// face away from one another. The stair and belt share a single portal.
export const undergroundAccess = floorplan()

function portal(ref: '94' | '95' | '96' | '97', platform: 21 | 23, x: number, endX: number) {
  const island = platforms.find((p) => p.number === platform)!
  const a = platformAt(island, x), b = platformAt(island, endX)
  const from = { x, y: -12, z: a.z }
  const to = { x: endX, y: -6, z: b.z }
  const length = Math.hypot(to.x - x, to.z - a.z)
  const dx = (to.x - x) / length, dz = (to.z - a.z) / length
  const yaw = Math.atan2(dx, dz)
  const site = undergroundAccess.at({ x, z: a.z, yaw })

  // The up belt runs beside track 21 or 24. At the other end the
  // passengers alight beside 22 or 23. All other traffic uses the steps.
  const side = platform === 21 ? -1 : 1
  const halfStair = 1.075, halfBelt = 0.79, railGap = 0.14
  const stepU = -side * (halfBelt + railGap / 2)
  const beltU = side * (halfStair + railGap / 2)
  const w = halfStair + halfBelt + railGap / 2
  const steps = site.stairs(-12, stepU, 0, stepU, length, halfStair)
  const belt = site.stairs(-12, beltU, 0, beltU, length, halfBelt, true)
  steps.platform = belt.platform = platform
  belt.direction = ref === '95' || ref === '97' ? 1 : -1
  // The glass returns flank the front of the well. Where the ramp
  // rises clear, close the recess rather than routing through its base.
  const returnAt = 6.42
  const back = length + 0.06
  site.block(-12, 0, (back + 4.52) / 2, 2 * w + 0.36, back - 4.52, 0, 1.82)
  for (const d of [-1, 1])
    site.block(-12, d * (w + 0.22), (back + returnAt) / 2, 0.118, back - returnAt, 0, 4.64)
  site.block(-12, 0, back, 2 * w + 0.44, 0.126, 0, 4.62)

  return {
    id: 'umekitaPortal_' + ref, ref, platform,
    tracksLabel: platform === 21 ? '21・22' as const : '23・24' as const,
    zoneLetter: platform === 21 ? 'C' as const : 'g' as const,
    w, from, to, dx, dz, length, returnAt, back, yaw, beltU, stepU, steps, belt,
    flights: [steps, belt],
  }
}

export type B1PortalSpec = ReturnType<typeof portal>
export const umekitaPortals = [
  portal('94', 21, -186.5, -196.4),
  portal('95', 21, -229.3, -219.2),
  portal('96', 23, -192.8, -202.6),
  portal('97', 23, -231.45, -221.55),
]
