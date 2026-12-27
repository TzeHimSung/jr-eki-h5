import {
  across,
  footprint,
  localPoint,
  orientedRect,
  rampPoint,
  type Area,
  type Lane,
  type Place,
  type Point,
  type Ramp,
  type Rect,
} from '../core/world.ts'

export type Site = { x: number; z: number; yaw: number }

// Cut across the narrow gap between parallel stringers. Group only flights
// sharing the same two landings, in their physical order across the bank.
export function jointOpenings(flights: readonly Ramp[]) {
  const edge = (r: Ramp, high: boolean, side: number): Point => {
    const q = rampPoint(r, high ? r.length : 0, side * (r.w - 0.067))
    return [q.x, q.z]
  }
  return flights.slice(1).map((b, i) => {
    const a = flights[i]
    const d = Math.sign(across(a, b.from.x, b.from.z))
    return { y: a.to.y, ring: [edge(a, false, d), edge(b, false, -d), edge(b, true, -d), edge(a, true, d)] }
  })
}

// A district is drawn in its building axes. Rotate circulation, fixtures,
// camera openings, sign positions and crowd lanes by exactly the same frame.
export function floorplan() {
  const areas: Area[] = [],
    fixtures: Rect[] = [],
    ramps: Ramp[] = [],
    lanes: Lane[] = [],
    pins: Place[] = []
  function at(site: Site = { x: 0, z: 0, yaw: 0 }) {
    const point = (u: number, v: number) => localPoint(site.x, site.z, site.yaw, u, v)
    function floor(y: number, x0: number, z0: number, x1: number, z1: number, style = 'gallery') {
      const [x, z] = point((x0 + x1) / 2, (z0 + z1) / 2)
      areas.push({ ...orientedRect(y, x, z, x1 - x0, z1 - z0, site.yaw), style })
    }
    function block(y: number, u: number, v: number, w: number, d: number, angle = 0, height?: number) {
      const [x, z] = point(u, v)
      const f = orientedRect(y, x, z, w, d, site.yaw + angle)
      if (height !== undefined) f.height = height
      fixtures.push(f)
      return f
    }
    function passage(y: number, path: Point[], width: number, style = 'sidewalk') {
      for (let i = 1; i < path.length; i++) {
        const [x, z] = point(...path[i - 1]),
          [X, Z] = point(...path[i])
        const len = Math.hypot(X - x, Z - z)
        if (len < 0.01) continue
        const ring = orientedRect(y, (x + X) / 2, (z + Z) / 2, width, len + width, Math.atan2(X - x, Z - z))
        areas.push({ ...ring, style })
      }
    }
    function polygon(y: number, points: Point[], style: string) {
      areas.push({
        ...footprint(
          y,
          points.map((p) => point(...p)),
        ),
        style,
      })
    }
    function stairs(
      y: number,
      u: number,
      v: number,
      U: number,
      V: number,
      w: number,
      moving: boolean | 'pair' = false,
      rise = 6,
    ) {
      const [x, z] = point(u, v),
        [X, Z] = point(U, V)
      const length = Math.hypot(X - x, Z - z)
      const flight: Ramp = {
        from: { x, y, z },
        to: { x: X, y: y + rise, z: Z },
        dx: (X - x) / length,
        dz: (Z - z) / length,
        w,
        length,
        moving: !!moving,
        paired: moving === 'pair',
      }
      ramps.push(flight)
      return flight
    }
    function lane(y: number, u: number, v: number, U: number, V: number, n: number) {
      const [x, z] = point(u, v),
        [X, Z] = point(U, V)
      lanes.push([y, x, z, X, Z, n])
    }
    function pin(
      y: number,
      u: number,
      v: number,
      id: string,
      kind: Place['kind'],
      zh: string,
      en: string,
      jp: string,
      desc: string,
      eng: string,
      access?: Pick<Place, 'arrival' | 'aliases'>,
    ) {
      const [x, z] = point(u, v)
      pins.push({ x, y, z, id, kind, jp, name: { 'zh-CN': zh, en }, info: { 'zh-CN': desc, en: eng }, ...access })
    }
    return { point, floor, block, passage, polygon, stairs, lane, pin }
  }
  return { at, areas, fixtures, ramps, lanes, pins }
}

// Cut door openings along a surveyed edge using the same intervals for
// walking collisions, the wall material and the visible entrance frames.
export type Front = {
  site: Site
  y: number
  x: number
  z: number
  length: number
  yaw: number
  open: boolean
  opaque: boolean
}
export function curtain(plan: ReturnType<typeof floorplan>) {
  const fronts: Front[] = []
  type Portal = [edge: number, center: number, width: number]
  function building(site: Site, ring: Point[], y: number, portals: Portal[], solid = false) {
    const at = plan.at(site)
    if (solid)
      plan.fixtures.push(
        footprint(
          y,
          ring.map((q) => at.point(...q)),
        ),
      )
    else at.polygon(y, ring, y < 0 ? 'subway' : 'gallery')
    const winding = ring.reduce((acc, [x, z], i) => {
      const [X, Z] = ring[(i + 1) % ring.length]
      return acc + x * Z - X * z
    }, 0)
    for (const [i, [x, z]] of ring.entries()) {
      const [X, Z] = ring[(i + 1) % ring.length]
      const w = Math.hypot(X - x, Z - z)
      const yaw = Math.atan2(z - Z, X - x) + (winding > 0 ? Math.PI : 0)
      const split = (a: number, c: number, open: boolean) => {
        if (c - a < 0.05) return
        const fx = x + ((X - x) * (a + c) * 0.5) / w,
          fz = z + ((Z - z) * (a + c) * 0.5) / w
        if (!open && !solid) at.block(y, fx, fz, c - a, 0.2, yaw)
        fronts.push({ site, y, x: fx, z: fz, length: c - a, yaw, open, opaque: solid })
      }
      const gaps = portals
        .filter((a) => a[0] === i)
        .map(([, offset, width]) => {
          const t = Math.abs(X - x) > Math.abs(Z - z) ? (offset - x) / (X - x) : (offset - z) / (Z - z)
          return [Math.max(0, t * w - width / 2), Math.min(w, t * w + width / 2)]
        })
        .sort((a, b) => a[0] - b[0])
      let cursor = 0
      for (const [a, c] of gaps) {
        split(cursor, a, false)
        split(a, c, true)
        cursor = c
      }
      split(cursor, w, false)
    }
  }
  return { building, fronts }
}

// A wall follows each surveyed edge; members are in metres independent
// of the length of the facade. Clockwise edges here use the X/Z map plane.
export function wallRuns(
  outline: Point[],
  fn: (x: number, z: number, yaw: number, len: number, i: number) => void,
) {
  const area = outline.reduce((s, [x, z], i) => {
    const [X, Z] = outline[(i + 1) % outline.length]
    return s + x * Z - X * z
  }, 0)
  for (const [i, [x, z]] of outline.entries()) {
    const [X, Z] = outline[(i + 1) % outline.length]
    const length = Math.hypot(X - x, Z - z)
    if (length < 0.015) continue
    fn((x + X) / 2, (z + Z) / 2, Math.atan2(z - Z, X - x) + (area > 0 ? Math.PI : 0), length, i)
  }
}
