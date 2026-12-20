import type { Lease } from './retail-print.ts'
import { localPoint } from '../../../../core/world.ts'
import type { floorplan, Site } from '../../../../kit/floorplan.ts'

export type Dish =
  | 'udon'
  | 'burger'
  | 'chicken'
  | 'rice'
  | 'donut'
  | 'coffee'
  | 'chef'
  | 'critters'
  | 'steak'
  | 'korean'
  | 'matcha'
  | 'cakes'
  | 'ice'
  | 'pizza'
  | 'beer'
  | 'curry'
  | 'tacos'
  | 'fish'
  | 'thai'
  | 'ramen'
  | 'takoyaki'
  | 'grill'
  | 'seafood'
  | 'chinese'
export type Run = {
  site: Site
  y: number
  x: number
  z: number
  length: number
  yaw: number
  depth: number
  stores: Lease[]
  height?: number
  meals?: Dish[]
}

// The front is on local Z=0. Reserve the whole stock room behind it in
// the same frame that showroom() uses to place its cases, doors and fascia.
export function shops(plan: ReturnType<typeof floorplan>) {
  const rows: Run[] = []
  function row(
    site: Site,
    y: number,
    x: number,
    z: number,
    length: number,
    yaw: number,
    depth: number,
    stores: Lease[],
    height?: number,
    meals?: Dish[],
  ) {
    if (depth < 2.66 || length < stores.length * 3.2) throw Error('Small retail bay: ' + stores[0][0])
    plan
      .at(site)
      .block(
        y,
        x - (Math.sin(yaw) * depth) / 2,
        z - (Math.cos(yaw) * depth) / 2,
        length,
        depth,
        yaw,
        height ?? (y === 0 ? 5.6 : 5.31),
      )
    if (meals && meals.length !== stores.length) throw Error('Missing counter menu')
    rows.push({ site, y, x, z, length, yaw, depth, stores, height, meals })
  }
  return { rows, row }
}
export function counterStaff(rows: Run[]) {
  return rows.flatMap(({ site, x, z, length, stores, y, yaw, meals }) => {
    if (!meals) return []
    const [a, c] = localPoint(site.x, site.z, site.yaw, x, z)
    const angle = site.yaw + yaw
    return stores.map((_, i) => {
      const u = length * ((i + 0.5) / stores.length - 0.5)
      const [x, z] = localPoint(a, c, angle, u, -1.51)
      return { x, z, y, yaw: angle, role: 'food' as const }
    })
  })
}
