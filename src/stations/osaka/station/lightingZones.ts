import * as T from 'three'
import type { ExhibitCue } from '../../../core/exhibit.ts'
import { contains, indexAt, localPoint, onRamp, rampY, within, type Area, type Pos } from '../../../core/world.ts'
import { areas, clocks, gates, westPiers } from '../layout.ts'
import { floorIndex, levels, localRamps } from '../world.ts'
import { localMinutes } from '../rail/rail.ts'
import { akatsukiPortal } from './akatsukiLayout.ts'
import { laboExhibit } from './laboExhibit.ts'
import { midoNorth } from './midoNorthLayout.ts'
import { oVisionRearTwinSheets } from './midoSouthDetailsLayout.ts'
import { midoStreet, screen } from './midoStreetLayout.ts'
import { atriumWell } from './skyCorridorLayout.ts'
import { south, waterFrame, waterOn } from './southGateLayout.ts'
import { hourglassPosts, TOKI_Y } from './tokiPlazaLayout.ts'
import { laboWallSpec, umekitaLaboFrame, UMEKITA_B1_Y } from './umekitaLaboLayout.ts'
import { fountainBoySpec } from './westGateLayout.ts'
import { seesWestHall } from './westTransferLayout.ts'

// The offline rig and the indoor end of the real-time blend share a bearing.
export const indoorKey = [-8, 26, -7] as const
export const fillDirection = [34, 68, 57] as const

type LightingZone = {
  readonly id: string
  readonly hemi: readonly [sky: number, ground: number, intensity: number]
  readonly sun: readonly [color: number, intensity: number]
  readonly fill: readonly [color: number, intensity: number]
  readonly point: readonly [key: number, alternate: number, intensity: number]
  readonly pointHeight: number
  readonly fogColor: number
  readonly fogDensity: number
  readonly envIntensity: number
}

const outdoorDusk: LightingZone = {
  id: 'outdoorDusk', hemi: [0x8ea9f2, 0x6e5f68, 0.76], sun: [0xffcf97, 0.59], fill: [0xffdcaf, 0.29],
  point: [0xffdea0, 0xffbd78, 14], pointHeight: 3.65,
  fogColor: 0x192137, fogDensity: 0.00187, envIntensity: 0.56,
}
const greatRoof5f: LightingZone = {
  id: 'greatRoof5f', hemi: [0xdce4ff, 0xc3a897, 1.19], sun: [0xfff2dc, 1.24], fill: [0xb3ccff, 0.61],
  point: [0xfff2dc, 0xffe7c1, 41], pointHeight: 3.9,
  fogColor: 0x222638, fogDensity: 0.00085, envIntensity: 0.68,
}
const atriumWarm: LightingZone = {
  id: 'atriumWarm', hemi: [0xfff0d6, 0xcdaa8b, 1.36], sun: [0xfff0d6, 1.15], fill: [0xffe5c9, 0.58],
  point: [0xfff0d6, 0xffdfb7, 34], pointHeight: 3.46,
  fogColor: 0x302935, fogDensity: 0.00075, envIntensity: 0.64,
}
const concourse1f: LightingZone = {
  id: 'concourse1f', hemi: [0xfff6e6, 0xc0b6aa, 1.38], sun: [0xfff6e6, 1.18], fill: [0xe2ebff, 0.64],
  point: [0xfff6e6, 0xffeacb, 32], pointHeight: 3.25,
  fogColor: 0x2a2932, fogDensity: 0.00055, envIntensity: 0.66,
}
const soffitHeight = 2.32
const [key, alternate, power] = concourse1f.point
const undercroft: LightingZone = {
  ...concourse1f, pointHeight: soffitHeight,
  point: [key, alternate, power * (soffitHeight / concourse1f.pointHeight) ** 2],
}
const mezzanineM2: LightingZone = {
  id: 'mezzanineM2', hemi: [0xfcf5ea, 0xbcb5ac, 1.34], sun: [0xfcf5ea, 1.09], fill: [0xe8efff, 0.6],
  point: [0xfcf5ea, 0xfff1da, 13], pointHeight: 2.02,
  fogColor: 0x292933, fogDensity: 0.00045, envIntensity: 0.58,
}
const elevatedPlatform: LightingZone = {
  id: 'elevatedPlatform', hemi: [0xe4edff, 0xa0a2af, 1.3], sun: [0xf2f6ff, 1.21], fill: [0xc2d6ff, 0.59],
  point: [0xf2f6ff, 0xe1eeff, 37], pointHeight: 3.52,
  fogColor: 0x20273b, fogDensity: 0.0009, envIntensity: 0.76,
}
const platformEnd: LightingZone = { ...elevatedPlatform, hemi: [0xb7cbff, 0x9395a6, 1.16] }
const umekitaFuture: LightingZone = {
  id: 'umekitaFuture', hemi: [0xdff0ff, 0x8ea3b8, 1.46], sun: [0xeef6ff, 1.17], fill: [0xc9eaff, 0.62],
  point: [0xe6f4ff, 0xd8eeff, 30], pointHeight: 3.1,
  fogColor: 0x162230, fogDensity: 0.00038, envIntensity: 0.72,
}
const undergroundMall: LightingZone = {
  id: 'undergroundMall', hemi: [0xfff2de, 0xc6b19e, 1.35], sun: [0xfff2de, 1.13], fill: [0xffecda, 0.59],
  point: [0xfff2de, 0xffe6c2, 25], pointHeight: 2.85,
  fogColor: 0x2e2830, fogDensity: 0.00042, envIntensity: 0.62,
}

// The open Umekita forecourt also uses 'square'. Only the station's
// covered squares belong to both the ceiling grid and the baked washes.
const interiors = new Set([
  'mall', 'hall', 'paid', 'underground', 'bridge', 'shop', 'subway', 'atrium', 'platform', 'gallery', 'cinema', 'plaza',
])
const stationSquares = new Set([...south.areas, ...midoStreet.areas, ...midoNorth.areas])
export const litAreas = areas.filter((a) => {
  if (a.style !== 'square') return interiors.has(a.style)
  return stationSquares.has(a) || contains(a, akatsukiPortal.x, akatsukiPortal.z)
})
const localAreas = indexAt(litAreas, (a) => a, 0.02)
const sakura = gates.find((g) => g.id === 'sakurabashi')!
const lowDecks = areas.filter((a) =>
  (a.y === 3 && a.paid) ||
  (a.y === 0 && (a.style === 'hall' || a.paid) && contains(a, sakura.x, sakura.z)),
)

export function lampHeightLimit(zone: LightingZone, x: number, z: number) {
  if (zone === undercroft || zone === mezzanineM2) return zone.pointHeight
  if (zone !== concourse1f) return Infinity
  // Lower the rig over the last two metres before the low ceiling. A grid
  // cell can already be underneath it while the visitor is still outside.
  let distance = 2
  for (const a of lowDecks) {
    if (!within(a, x, z, distance)) continue
    const dx = Math.max(a.x0 - x, 0, x - a.x1)
    const dz = Math.max(a.z0 - z, 0, z - a.z1)
    distance = Math.min(distance, Math.hypot(dx, dz))
  }
  return T.MathUtils.lerp(undercroft.pointHeight, zone.pointHeight, T.MathUtils.smoothstep(distance, 0, 2))
}

// The northeast tails of both curved B2 islands extend past the mall boundary.
export function isUmekitaLighting(x: number, area?: Area) {
  return x < -120 || area?.style === 'platform'
}

function lightingArea(p: Pos, y: number) {
  // Classify a flight at the landing chosen by floorIndex, not in the
  // hole cut out of the slab above the treads.
  if (p.y !== y) {
    for (const r of localRamps(p.x, p.z)) {
      if (onRamp(r, p.x, p.z) && Math.abs(rampY(r, p.x, p.z) - p.y) < 0.05) {
        p = r.from.y === y ? r.from : r.to
        break
      }
    }
  }
  for (const a of localAreas(p.x, p.z)) {
    if (a.y === y && contains(a, p.x, p.z, 0.02)) return a
  }
}

export function resolveLightingZone(p: Pos, inCar: boolean): LightingZone {
  const y = levels[floorIndex(p.y, p)]
  if (seesWestHall(p)) return umekitaFuture
  if (y === 3) return mezzanineM2
  const a = lightingArea(p, y)
  if (y < 0) return isUmekitaLighting(p.x, a) ? umekitaFuture : undergroundMall
  if (inCar) return concourse1f
  if (y === 6 && a?.style === 'platform')
    return Math.min(p.x - a.x0, a.x1 - p.x) < 24 ? platformEnd : elevatedPlatform
  if (y === atriumWell.y && p.z >= -112 && p.z <= atriumWell.z1 && Math.abs(p.x) < 16) return atriumWarm
  if (!a) return outdoorDusk
  if (y === 0) return lowDecks.some((deck) => contains(deck, p.x, p.z)) ? undercroft : concourse1f
  // Only the two longitudinal 3F spans cross the tracks. Their northern
  // landings and the horseshoe gallery on 5F look into the atrium.
  if (a.style === 'plaza' || (a.style === 'bridge' && a.z1 > 0)) return greatRoof5f
  return atriumWarm
}

type Anchor = Pos & {
  height: number
  color: number
  power: number
  radius: number
  effect?: 'labo' | 'akatsuki' | 'grand' | 'vision' | 'water'
}

export function laboPoint(u: number, v: number) {
  const f = umekitaLaboFrame
  const [x, z] = localPoint(f.x, f.z, f.yaw, u, v)
  return { x, z }
}

const boy = fountainBoySpec
const [glassX, glassZ] = localPoint(boy.x, boy.z, boy.yaw, 0, boy.sphereRadius)
const akatsukiColors = [0x80caff, 0xfc90bc, 0x6ce7d7]
const laboColors = new Map(
  laboExhibit.options.map(({ id, color }) => [id, new T.Color(id === 'winter' ? 0x829eff : color)]),
)
const anchors: Anchor[] = [
  ...[-1, 1].map((side): Anchor => ({
    ...laboPoint(laboWallSpec.u + 1.2, laboWallSpec.v + side * laboWallSpec.screenW / 4),
    y: UMEKITA_B1_Y, height: laboWallSpec.screenCenterY - UMEKITA_B1_Y,
    color: 0x5deaff, power: 6.8, radius: 21, effect: 'labo',
  })),
  { x: akatsukiPortal.x, z: akatsukiPortal.z + 1.9, y: 0, height: 3.8,
    color: akatsukiColors[0], power: 24, radius: 27, effect: 'akatsuki' },
  { x: screen.x + 1.8, z: screen.z, y: 0, height: 4.35,
    color: 0x91d4ff, power: 26, radius: 28, effect: 'grand' },
  ...oVisionRearTwinSheets.map(({ x, z }): Anchor => ({
    x, z: z - 1.64, y: atriumWell.y, height: 2.2, color: 0xaedaff, power: 7, radius: 20, effect: 'vision',
  })),
  ...clocks.map(({ x, z, gold }) => ({
    x, z, y: TOKI_Y, height: 3.2, color: gold ? 0xffca69 : 0xc2e3ff, power: 19, radius: 22,
  })),
  ...hourglassPosts.map(({ x, z }, i) => ({
    x, z, y: TOKI_Y, height: 2.25, color: i % 2 ? 0xffd797 : 0xd8b3ff, power: 9, radius: 15,
  })),
  ...westPiers.map(({ x, z }) => ({ x, z, y: 0, height: 1.8, color: 0xffcf89, power: 7, radius: 15 })),
  { x: glassX, z: glassZ, y: 0, height: boy.sphereRadius, color: 0xff997c, power: 3.6, radius: 14 },
  { x: waterFrame.x, z: waterFrame.z + 1, y: 0, height: 1.9,
    color: 0x9beaff, power: 7, radius: 18, effect: 'water' },
]

function influence(a: Anchor, p: Pos) {
  const vertical = Math.abs(a.y - p.y)
  if (vertical >= 2.8) return 0
  const d = Math.hypot(a.x - p.x, a.z - p.z)
  return (1 - T.MathUtils.smoothstep(d, 0, a.radius)) *
    (1 - T.MathUtils.smoothstep(vertical, 0.3, 2.8))
}

// Retain the slot when two neighbours exchange rank. A displaced light
// goes dark before it can move, never travelling lit through walls.
export function landmarkLighting(scene: T.Scene) {
  const slots = Array.from({ length: 2 }, () => {
    const lamp = new T.PointLight(0xffffff, 0, 10, 2)
    scene.add(lamp)
    return { lamp, anchor: undefined as Anchor | undefined, gain: 0 }
  })
  const targets: (Anchor | undefined)[] = [undefined, undefined]
  const color = new T.Color(), amber = new T.Color(0xffc48b)
  return (time: number, dt: number, p: Pos, inCar: boolean, exhibit?: ExhibitCue) => {
    targets.fill(undefined)
    let first = 0, second = 0
    for (const a of anchors) {
      if (inCar) break
      const weight = influence(a, p)
      if (weight > first) {
        targets[1] = targets[0]
        second = first
        targets[0] = a
        first = weight
      } else if (weight > second) {
        targets[1] = a
        second = weight
      }
    }
    if ((targets[0] && slots[1].anchor === targets[0]) || (targets[1] && slots[0].anchor === targets[1]))
      targets.reverse()
    const blend = T.MathUtils.damp(0, 1, 6, dt)
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i]
      const { lamp, anchor } = slot
      const next = targets[i]
      if (anchor && next !== anchor) {
        slot.gain = T.MathUtils.damp(slot.gain, 0, 22, dt)
        lamp.intensity = slot.gain * influence(anchor, p)
        if (lamp.intensity > 0.02) continue
        slot.gain = lamp.intensity = 0
      }
      slot.anchor = next
      if (!next) continue
      let power = next.power
      color.setHex(next.color)
      switch (next.effect) {
        case 'labo': {
          const theme = exhibit && laboColors.get(exhibit.program)
          if (theme) color.copy(theme)
          power *= 1 + 0.08 * Math.sin(time * 1.7)
          break
        }
        case 'akatsuki':
          if (localMinutes(time) < 360) power = 0
          color.setHex(akatsukiColors[Math.floor(time / 15) % akatsukiColors.length])
          break
        case 'grand':
        case 'vision':
          if (next.effect === 'grand' && localMinutes(time) < 360) power = 0
          color.lerp(amber, 0.5 + 0.45 * Math.sin(time * 0.21))
          break
        case 'water':
          power *= waterOn(time) ? 1 + 0.11 * Math.sin(time * 4.2) : 0
          break
      }
      if (anchor !== next) {
        lamp.position.set(next.x, next.y + next.height, next.z)
        lamp.distance = next.radius * 0.46
        lamp.color.copy(color)
      }
      lamp.color.lerp(color, blend)
      slot.gain = T.MathUtils.damp(slot.gain, power, 9, dt)
      lamp.intensity = slot.gain * influence(next, p)
    }
  }
}
