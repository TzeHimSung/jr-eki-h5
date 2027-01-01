import type { Object3D } from 'three'
import { Batch, glass, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { LUCUA1100_MID_PORTALS as west } from '../districts/north/lucua1100MidLayout.ts'
import { LUCUA_EAST_PORTAL_BRIDGES as east, type Bounds2D } from '../districts/north/lucuaEastMidLayout.ts'
import { entranceZ, lucuaDoors, northEntry } from '../districts/north/lucuaLayout.ts'
import { daimaru3fPortals, DAIMARU_3F_Y } from '../districts/south/daimaruLowLayout.ts'
import { DAIMARU_6F_Y } from '../districts/south/daimaruMidLayout.ts'
import { CROST_B1_Y, DAIMARU_CROST_PORTALS } from '../districts/underground/crostLayout.ts'
import { signMaterial } from '../signage/index.ts'
import { akatsukiDoors } from './akatsukiLayout.ts'
import { atriumGlazing, atriumStorefronts } from './midoSouthDetailsLayout.ts'
import { automaticDoor, type PublicDoor } from './publicDoor.ts'
import { granviaWest, southEdges } from './southGateLayout.ts'
import { northShopfrontOpenings } from './tokiPlazaLayout.ts'
import { channelLetters } from './fasciaLetters.ts'

const bronze = 0x796654,
  graphite = 0x37373a,
  silver = 0x9ea7a9,
  halfPi = Math.PI / 2
type Entrance = PublicDoor & { height: number; head?: number; recess?: Bounds2D }

function tokiDoor(side: 'west' | 'east', recess: Bounds2D): Entrance {
  const p = northShopfrontOpenings[side],
    sign = side === 'west' ? 1 : -1
  return {
    id: 'toki-' + side,
    x: p.x - sign * 0.09,
    y: 18,
    z: (p.z0 + p.z1) / 2,
    yaw: sign * halfPi,
    width: p.z1 - p.z0 - 0.064,
    height: 2.74,
    trim: graphite,
    stripe: 0xb56479,
    recess,
  }
}

// Only operable thresholds get leaves. The doors at Akatsuki separate
// the plaza from the bus arcade, not one bus bay from the next.
const openings: Entrance[] = [...akatsukiDoors]
for (const a of atriumStorefronts) {
  openings.push({
    id: a.id,
    x: a.x,
    y: 6,
    z: a.z,
    yaw: a.sign * halfPi,
    width: a.width,
    height: 2.6,
    trim: bronze,
    stripe: 0xcaa377,
  })
}
for (const [i, [lo, hi]] of [...lucuaDoors, northEntry].entries()) {
  const north = i === lucuaDoors.length
  openings.push({
    id: 'lucuaGround' + i,
    x: (lo + hi) / 2,
    y: 0,
    z: north ? -82.136 : entranceZ,
    yaw: north ? Math.PI : 0,
    width: hi - lo,
    height: 2.72,
    trim: graphite,
    stripe: 0xb56479,
  })
}
for (const p of east) {
  if (p.id === '5f-toki-east') {
    openings.push(tokiDoor('east', p))
    continue
  }
  const side = p.id === '3f-atrium-lift' || p.id === '5f-atrium-east'
  openings.push({
    id: 'lucua-' + p.id,
    y: p.y,
    trim: graphite,
    stripe: 0xb56479,
    recess: p,
    // The elbow shares its west corner with the lift lobby. Both panels stack east.
    pocket: p.id === '3f-elbow-west' ? 1 : undefined,
    ...(side
      ? {
          x: p.id === '3f-atrium-lift' ? 20.26 : 19.91,
          z: (p.z0 + p.z1) / 2,
          yaw: -halfPi,
          width: p.z1 - p.z0,
          height: 2.38,
          head: p.y === 12 ? 2.7 : 2.86,
        }
      : { x: (p.x0 + p.x1) / 2, z: p.z1 - 0.14, yaw: 0, width: p.x1 - p.x0 - 0.28, height: 2.38 }),
  })
}
for (const [id, { slab: p, y }] of Object.entries(west)) {
  if (id === 'tokiWest5f') {
    openings.push(tokiDoor('west', p))
    continue
  }
  const side = id === 'atriumWest3f' || id === 'atriumNorthWest5f'
  openings.push({
    id,
    y,
    trim: graphite,
    stripe: 0xb56479,
    recess: p,
    ...(side
      ? {
          x: y === 12 ? -26.16 : -26.53,
          z: (p.z0 + p.z1) / 2,
          yaw: halfPi,
          width: p.z1 - p.z0 + 0.1,
          height: y === 12 ? 2.44 : 2.72,
        }
      : { x: (p.x0 + p.x1) / 2, z: p.z1 - 0.14, yaw: 0, width: p.x1 - p.x0 - 0.18, height: 2.38 }),
  })
}
for (const p of daimaru3fPortals) {
  openings.push({
    id: p.id,
    x: p.x,
    y: DAIMARU_3F_Y,
    z: (p.z0 + p.z1) / 2,
    yaw: p.outwardNormalX * halfPi,
    width: p.z1 - p.z0 - 0.56,
    height: 2.71,
    head: 3.39,
    trim: bronze,
    stripe: 0x2b8479,
  })
}
openings.push({
  id: 'tokiDaimaru',
  x: 0,
  y: DAIMARU_6F_Y,
  z: 62.82,
  yaw: Math.PI,
  width: 5.9,
  height: 2.704,
  trim: bronze,
  stripe: 0x2b8479,
})
for (const p of DAIMARU_CROST_PORTALS) {
  openings.push({
    id: p.id,
    x: (p.x0 + p.x1) / 2,
    y: CROST_B1_Y,
    z: (p.z0 + p.z1) / 2,
    yaw: p.side === 'east' ? -halfPi : halfPi,
    width: p.z1 - p.z0,
    height: 2.47,
    trim: bronze,
    stripe: 0x2b8479,
  })
}
for (const p of southEdges) {
  if (!p.open) continue
  if (p.y === 0 && p.length <= 9) {
    const hotel = p.x < 0
    const northPortal = p.z < 62
    openings.push({
      id: 'southGate-' + p.x,
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      // North portals (-50.5 & 43.2) nest cleanly inside southGate.ts drawPortalThreshold jambs & transom.
      width: northPortal ? p.length - 0.3 : p.length,
      height: 2.742,
      head: northPortal ? undefined : 3.38,
      trim: p === granviaWest ? 0xd8b978 : hotel ? silver : bronze,
      stripe: hotel ? 0x766657 : 0x2b8479,
    })
  } else if (p.y === 6 && (p.x < -62 || p.x > 50)) {
    const eastSkywalk = p.x > 50
    openings.push({
      id: eastSkywalk ? 'southGate2f-eastSkywalk' : 'southGate2f-kitte',
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: p.yaw,
      width: p.length - 0.3,
      height: 2.742,
      // East Skywalk sits 0.07 m from the SE corner; stack leaves north (+u) into the solid east facade.
      pocket: eastSkywalk ? 1 : undefined,
      trim: bronze,
      stripe: 0x2b8479,
    })
  }
}
// LUCUA 2F East Carillon Entrance matching carillon.ts frame at x = 126.92, z = -73.085 (clear width 4.86 m).
openings.push({
  id: 'lucua-2f-carillon-east',
  x: 126.92,
  y: 6,
  z: -73.085,
  yaw: halfPi,
  width: 4.86,
  height: 2.66,
  trim: graphite,
  stripe: 0xb56479,
})
export const passages: readonly Entrance[] = openings

function atriumSidelights(b: Batch) {
  for (const { x, y, z, width, height, sign } of atriumGlazing) {
    const n = Math.ceil(width / 1.58)
    b.block(x, y + height / 2, z, 0.033, height, width, 0xc1d7d8, glass)
    for (let j = 0; j <= n; j++) {
      const u = z + (j / n - 0.5) * (width - 0.061)
      b.block(x, y + height / 2, u, 0.142, height, 0.063, bronze, steel)
      b.block(x + sign * 0.076, y + height / 2, u, 0.019, height, 0.026, 0xd3b487, steel)
    }
    for (const h of [0.12, 2.82, 5.04]) b.block(x, y + h, z, 0.15, h < 1 ? 0.201 : 0.106, width, bronze, steel)
    for (const h of [1.035, 1.077]) b.block(x, y + h, z, 0.041, h < 1.04 ? 0.037 : 0.012, width, 0xfffcf1)
  }
  for (const { x, z, sign, width } of atriumStorefronts) {
    const brand = sign > 0 ? 'LUCUA 1100' : 'LUCUA'
    const plaque = signMaterial(
      'atrium-shopfront-' + sign,
      3.25,
      0.537,
      (ctx, w, h) => {
        ctx.fillStyle = '#272529'
        ctx.fillRect(0, 0, w, h)
      },
      { role: 'fascia', theme: 'lucua', lit: true, texts: [brand] },
    )
    b.block(x, 9.063, z, 0.205, 0.638, width, graphite, steel)
    b.wall(x + sign * 0.109, 9.063, z, 3.25, 0.537, sign * halfPi, plaque)
    channelLetters(b, brand, x + sign * 0.109, 9.063, z, sign > 0 ? 2.79 : 1.68, 0.323, sign * halfPi, 0xf8b7c4)
    const exit = signMaterial(
      'atrium-return',
      3.25,
      0.537,
      (ctx, w, h) => {
        ctx.fillStyle = '#272529'
        ctx.fillRect(0, 0, w, h)
        label(ctx, 'アトリウム広場', w / 2, h * 0.35, h * 0.48, '#fff3de', 640, 'center', w * 0.89)
        label(ctx, 'ATRIUM PLAZA', w / 2, h * 0.79, h * 0.26, '#fff3de', 560, 'center', w * 0.89)
      },
      { role: 'fascia', theme: 'lucua', lit: true, texts: ['アトリウム広場', 'ATRIUM PLAZA'] },
    )
    b.wall(x - sign * 0.109, 9.063, z, 3.25, 0.537, -sign * halfPi, exit)
    b.block(x + sign * 0.108, 8.772, z, 0.045, 0.033, width, 0xfff0d2, glow)
    b.block(x, 10.25, z, 0.038, 1.74, width, 0xc1d7d8, glass)
    const n = Math.ceil(width / 1.6)
    for (let i = 1; i < n; i++) b.block(x, 10.25, z + (i / n - 0.5) * width, 0.135, 1.74, 0.052, bronze, steel)
    b.block(x, 11.05, z, 0.156, 0.13, width, bronze, steel)
  }
}

// At the short connecting slabs the inner and outer facades are up to
// 1.55 m apart. Skin the two reveals, leaving room for the sliding tracks.
function glazedReturns(b: Batch, door: Entrance, slab: Bounds2D) {
  const { x0, x1, z0, z1 } = slab
  const alongX = door.yaw !== 0
  const [lo, hi, end, left, right] = alongX ? [x0, x1, door.x, z0, z1] : [z0, z1, door.z, x0, x1]
  const h = door.height + 0.148
  for (const [a, c] of [
    [lo, end - 0.108],
    [end + 0.108, hi],
  ]) {
    const span = c - a
    // An overlap shorter than the door casing is already inside its jamb.
    if (span < 0.171) continue
    for (const edge of [left - 0.052, right + 0.052]) {
      const x = alongX ? (a + c) / 2 : edge,
        z = alongX ? edge : (a + c) / 2
      const yaw = alongX ? 0 : halfPi
      b.block(x, door.y + h / 2, z, span, h, 0.033, 0xc6dade, glass, yaw)
      b.block(x, door.y + 0.077, z, span, 0.142, 0.082, graphite, steel, yaw)
      b.block(x, door.y + 1.037, z, span, 0.031, 0.041, 0xdbd9ca, steel, yaw)
      for (const u of [a + 0.024, c - 0.024])
        b.block(alongX ? u : edge, door.y + h / 2, alongX ? edge : u, 0.045, h, 0.068, graphite, steel, yaw)
    }
  }
  b.block(
    (x0 + x1) / 2,
    door.y + h + 0.036,
    (z0 + z1) / 2,
    x1 - x0 + (alongX ? 0 : 0.136),
    0.072,
    z1 - z0 + (alongX ? 0.136 : 0),
    0xa79c88,
    steel,
  )
}

export function stationEntrances(scene: Object3D) {
  const b = new Batch(scene)
  atriumSidelights(b)
  for (const p of passages) {
    if (p.recess) glazedReturns(b, p, p.recess)
    if (!p.head) continue
    const lo = p.height + 0.14
    b.block(p.x, p.y + (p.head + lo) / 2, p.z, p.width, p.head - lo, 0.042, 0xc6d8d9, glass, p.yaw)
    const n = Math.ceil(p.width / 1.58)
    for (let i = 1; i < n; i++) {
      const u = (i / n - 0.5) * p.width
      b.block(
        p.x + Math.cos(p.yaw) * u,
        p.y + (p.head + lo) / 2,
        p.z - Math.sin(p.yaw) * u,
        0.039,
        p.head - lo,
        0.08,
        p.trim ?? bronze,
        steel,
        p.yaw,
      )
    }
  }
  b.finish()
  const doors = passages.map((p) => automaticDoor(scene, { ...p, telescopic: true, outer: 2.6, inner: 2.36 }))
  return (p: Pos) => {
    for (const update of doors) update(p)
  }
}
