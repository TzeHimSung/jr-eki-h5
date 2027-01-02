import * as T from 'three'
import { Batch, glow, railing, steel, steelGray, warm } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { across, along, rampPoint, type Pos, type Ramp, type Wall } from '../../../core/world.ts'
import { ramps, upperRails } from '../world.ts'
import { escalatorBanks } from './midoBeltsLayout.ts'
import { metroAccess } from '../districts/east/linksAccess.ts'
import { diamorExit } from '../districts/underground/diamorExit.ts'
import { northMouths } from '../districts/underground/diamorNorthLayout.ts'
import { diamorWells } from '../districts/underground/diamorLayout.ts'
import { midosujiAccess } from './midoExits.ts'
import type { UrbanData } from '../../../kit/city/types.ts'
import { umedaFaceMaterial, type OperatorBadgeId, type SignThemeId } from '../signage/index.ts'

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

function direction(ref: string): [string, string, SignThemeId, OperatorBadgeId[]] {
  if (ref.startsWith('M-')) return ['ホワイティうめだ 泉の広場', 'Whity Umeda', 'whity', []]
  if (ref.startsWith('6-')) return ['ガーデンアベニュー', 'Garden Avenue', 'umedaTransit', ['Y11']]
  if (ref === '9') return ['谷町線 東梅田駅', 'Tanimachi Line / Higashi-Umeda', 'metro', ['T20']]
  if (ref.startsWith('11-')) return ['JR 北新地駅', 'JR Kitashinchi Station', 'jrDark', ['H44']]
  if (ref.startsWith('D-') || ref.startsWith('E-')) return ['ディアモール大阪', 'Diamor Osaka', 'diamor', []]
  if (ref.startsWith('F')) return ['大阪駅前地下道', 'Osaka Station Passage', 'umedaTransit', ['JR']]
  return ['地下鉄 梅田駅', 'Osaka Metro Umeda', 'metro', ['M16']]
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
  const [jp, en, theme, badges] = direction(ref)
  const span = Math.min(w * 1.92, 4.62)
  const topSign =
    ref === '3-1'
      ? umedaFaceMaterial(
          { jp: '御堂筋線　梅田駅', en: 'Midosuji Line / Umeda', badges: ['M16'], icons: ['train'] },
          span,
          0.689,
          'metro',
          'Street exit M16',
        )
      : umedaFaceMaterial(
          { jp, en, exitCode: ref, badges },
          span,
          0.689,
          theme,
          `Street exit ${ref}`,
        )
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
    m: T.Material = jrPbr().paintedSteel,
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
    b.wall(x, height + 0.04, z, span, 0.689, angle + (d < 0 ? Math.PI : 0), topSign)
  }
  const lower =
    ref === '3-1'
      ? umedaFaceMaterial(
          { jp: '大阪駅　御堂筋北口', en: 'JR Osaka Station', exitCode: '3A', badges: ['JR'], arrow: 'up' },
          span - 0.04,
          0.672,
          'umedaExit',
          'B1 exit 3A',
        )
      : umedaFaceMaterial(
          { jp: '出口', en: 'Exit', exitCode: ref, arrow: 'up' },
          span - 0.04,
          0.672,
          'umedaExit',
          `B1 exit ${ref}`,
        )
  const lowerBack =
    ref === '3-1'
      ? umedaFaceMaterial(
          { jp: '御堂筋線　梅田駅', en: 'Midosuji Line / Umeda', badges: ['M16'], arrow: 'up' },
          span - 0.04,
          0.672,
          'metro',
          'B1 arrival M16',
        )
      : umedaFaceMaterial(
          { jp, en, badges, arrow: 'up' },
          span - 0.04,
          0.672,
          theme,
          `B1 arrival ${ref}`,
        )
  const { x, z } = rampPoint(r, -0.42)
  part(0, -3.019, -0.42, span, 0.728, 0.18, 0x262930, steel)
  b.wall(x - r.dx * 0.096, -3.02, z - r.dz * 0.096, span - 0.04, 0.672, angle + Math.PI, lower)
  b.wall(x + r.dx * 0.096, -3.02, z + r.dz * 0.096, span - 0.04, 0.672, angle, lowerBack)
  for (const d of [-1, 1]) part(d * span * 0.395, -2.18, -0.42, 0.04, 1.21, 0.045, 0x48494b, steel)
  b.finish(79)
}

function guard(b: Batch, rail: Wall) {
  const { x: x0, z: z0, X, Z, y } = rail
  const len = Math.hypot(x0 - X, z0 - Z),
    yaw = Math.atan2(z0 - Z, X - x0)
  const x = (x0 + X) / 2,
    z = (z0 + Z) / 2
  // Retain the well lining down to -0.179 m; the shoe takes its top 80 mm.
  b.block(x, y - 0.071, z, len + 0.016, 0.216, 0.115, 0x696b6c, steel, yaw)
  // Real Sakurabashi 1F B1 stairwells carry a low travertine stone knee-curb beneath
  // the glass balustrade (1f_sakurabashi_descent_right_2025.jpg).
  if (y === 0 && x >= -119 && x <= -95 && z >= 44 && z <= 61) {
    b.block(x, 0.145, z, len + 0.02, 0.29, 0.155, 0xd8d1c2, jrPbr().honedMarble, yaw)
    b.block(x, 0.298, z, len + 0.026, 0.022, 0.168, 0x4b4f52, steel, yaw)
  }
  railing(b, x0, y, z0, X, Z, 'landing')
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
