import * as T from 'three'
import { Batch, board, glass, glow, solid, steel, steelGray, warm } from '../../core/art.ts'
import { across, along, rampPoint, type Pos, type Ramp, type Wall } from '../../core/world.ts'
import { ramps, upperRails } from './world.ts'
import { escalatorBanks } from './midoBeltsLayout.ts'
import { metroAccess } from './linksAccess.ts'
import { diamorExit } from './diamorExit.ts'
import { northMouths } from './diamorNorthLayout.ts'
import { diamorWells } from './diamorLayout.ts'
import { midosujiAccess } from './midoExits.ts'
import type { UrbanData } from './urbanData.ts'

// Underground entrance numbers identify street exits. A store escalator
// near an exit must not inherit its sign merely because it is the nearest.
export function entranceNumber(data: UrbanData, r: Ramp) {
  if (r.from.y !== -6 || r.to.y !== 0 || r.platform !== undefined) return
  const mouth = northMouths.find(({ r: flight }) => flight === r)
  if (mouth) return data.walkways.find((p) => p.id === mouth.id && p.type === 'subway_entrance')?.ref
  return data.walkways.find(
    (p) => p.type === 'subway_entrance' && p.ref && Math.hypot(p.x - r.to.x, p.z - r.to.z) < 0.45,
  )?.ref
}

function direction(ref: string) {
  if (ref.startsWith('M-')) return ['ホワイティうめだ  泉の広場', 'Whity Umeda', '#762946']
  if (ref.startsWith('6-')) return ['ガーデンアベニュー', 'Garden Avenue', '#254d40']
  if (ref === '9') return ['谷町線 東梅田駅', 'T20  Higashi-Umeda', '#472a59']
  if (ref.startsWith('11-')) return ['JR 北新地駅', 'Kitashinchi Station', '#123c76']
  if (ref.startsWith('D-') || ref.startsWith('E-')) return ['ディアモール大阪', 'Diamor Osaka', '#2b4946']
  if (ref.startsWith('F')) return ['大阪駅前地下道', 'Osaka Station Passage', '#243036']
  return ['地下鉄 梅田駅', 'Osaka Metro Umeda', '#192f67']
}

function entry(group: T.Group, r: Ramp, ref: string) {
  // These references identify the street grid; inside the station
  // use the Metro's own exit number and the direction of the landing.
  if (ref === '3-2' || ref === '3-4') return metroAccess(group, ref === '3-2' ? 4 : 5)
  if (ref === '5-38' || ref === '5-42') return midosujiAccess(group, r, ref === '5-38' ? 8 : 9)
  if (diamorWells.includes(r)) return diamorExit(group, r, ref)
  const b = new Batch(group),
    w = r.w,
    run = r.length
  const [jp, en, bg] = direction(ref)
  const label =
    ref === '3-1'
      ? board('御堂筋線　梅田駅', 'Midosuji Line  /  Umeda', bg, '#fffcf5', '#df283b', 'M16')
      : board(jp, en, bg, '#fffcf5', '#ffc041', ref)
  const span = Math.min(w * 1.92, 4.62)
  const angle = Math.atan2(r.dx, r.dz)
  const marker = run - 0.51
  const part = (
    u: number,
    h: number,
    v: number,
    W: number,
    H: number,
    D: number,
    ink: number,
    m: T.Material = solid,
  ) => {
    const { x, z } = rampPoint(r, v, u)
    b.block(x, h, z, W, H, D, ink, m, angle)
  }
  const struts = ref === '6-70' || ref === 'F23' || ref === 'D-22'
  const height = struts ? 2.824 : 2.93
  for (const d of [-1, 1]) {
    part(d * (w - 0.04), 1.517, marker, 0.105, 3.064, 0.12, 0x444c53, steel)
    part(d * (w - 0.04), 1.184, marker, 0.117, 0.224, 0.134, steelGray, steel)
  }
  part(0, height + 0.036, marker, 2 * w + 0.064, 0.786, 0.288, 0x30353e, steel)
  part(0, height - 0.384, marker, 2 * w - 0.082, 0.058, 0.297, warm, glow)
  for (const d of [-1, 1]) {
    const { x, z } = rampPoint(r, marker + d * 0.151)
    b.wall(x, height + 0.04, z, span, 0.689, angle + (d < 0 ? Math.PI : 0), label)
  }
  const lower =
    ref === '3-1'
      ? board('大阪駅　御堂筋北口', 'JR Osaka Station', '#f7c23c', '#161b1c', '#f7c23c', '3A')
      : board('出口   Exit', ref, '#f7c23c', '#161b1c', '#f7c23c', '↑')
  const { x, z } = rampPoint(r, -0.42)
  part(0, -3.019, -0.42, span, 0.728, 0.18, 0x31353a)
  b.wall(x - r.dx * 0.096, -3.02, z - r.dz * 0.096, span - 0.04, 0.672, angle + Math.PI, lower)
  for (const d of [-1, 1]) part(d * span * 0.395, -2.18, -0.42, 0.04, 1.21, 0.045, 0x48494b, steel)
  b.finish(79)
}

function guard(b: Batch, rail: Wall) {
  const { x: x0, z: z0, X, Z, y } = rail
  const len = Math.hypot(x0 - X, z0 - Z),
    yaw = Math.atan2(z0 - Z, X - x0)
  const x = (x0 + X) / 2,
    z = (z0 + Z) / 2
  b.block(x, y + 0.542, z, len, 1.002, 0.057, 0x87a6af, glass, yaw)
  b.block(x, y - 0.031, z, len + 0.016, 0.296, 0.115, 0x696b6c, steel, yaw)
  b.block(x, y + 1.051, z, len + 0.015, 0.074, 0.111, steelGray, steel, yaw)
  b.block(x, y + 0.931, z, len + 0.017, 0.036, 0.089, 0x9f9f9a, steel, yaw)
  const n = Math.ceil(len / 1.785)
  for (let k = 0; k <= n; k++) {
    const u = x0 + ((X - x0) * k) / n,
      v = z0 + ((Z - z0) * k) / n
    b.block(u, y + 0.53, v, 0.074, 1.12, 0.083, 0x5e6769, steel, yaw)
    b.block(u, y + 0.086, v, 0.101, 0.229, 0.097, steelGray, steel, yaw)
  }
}

export function stationExits(scene: T.Scene, data: UrbanData) {
  const signs: { g: T.Group; r: Ramp }[] = []
  const regions = new Map<string, { x: number; z: number; y: number; g: T.Group; b: Batch }>()
  for (const r of ramps) {
    const ref = entranceNumber(data, r)
    if (ref) {
      const g = new T.Group()
      g.name = 'Street exit ' + ref
      scene.add(g)
      entry(g, r, ref)
      signs.push({ g, r })
    }
  }
  for (const r of upperRails) {
    if (r.y === 0) {
      const x = (r.x + r.X) * 0.5,
        z = (r.z + r.Z) * 0.5
      if (
        diamorWells.some(
          (m) => along(m, x, z) >= 0 && along(m, x, z) < m.length && Math.abs(across(m, x, z)) <= m.w,
        )
      )
        continue
    }
    // These wells have full-height tiled walls instead of transparent railings.
    if (
      r.y === 6 &&
      escalatorBanks.some((q) => {
        const x = (r.x + r.X) / 2,
          z = (r.z + r.Z) / 2
        return q.ramps.some(
          (s) =>
            along(s, x, z) > -0.061 &&
            along(s, x, z) < s.length + 0.076 &&
            Math.abs(across(s, x, z)) < s.w + 0.056,
        )
      })
    )
      continue
    const { y } = r,
      x = Math.floor(r.X / 90) * 90 + 45,
      z = Math.floor(r.Z / 90) * 90 + 45
    const key = [x, z, y].join(':')
    let region = regions.get(key)
    if (!region) {
      const g = new T.Group()
      g.name = 'Landing rails ' + key
      scene.add(g)
      region = { x, y, z, g, b: new Batch(g) }
      regions.set(key, region)
    }
    guard(region.b, r)
  }
  for (const { b } of regions.values()) b.finish(92)
  return (p: Pos) => {
    for (const { g, r } of signs)
      g.visible = p.y >= -7.5 && p.y <= 9 && Math.hypot(p.x - r.to.x, p.z - r.to.z) < 98
    for (const { g, x, y, z } of regions.values())
      g.visible = Math.abs(y - p.y) < 10 && Math.hypot(p.x - x, p.z - z) < 153
  }
}
