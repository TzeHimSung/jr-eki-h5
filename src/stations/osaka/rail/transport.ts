import type { bindCars } from './railMotion.ts'
import type { BoardRequest } from '../../../core/runtime/boardQueue.ts'
import type { BoardFace } from './platformPainter.ts'
import * as T from 'three'
import { Batch, canvas, glass, glow, steel, steelGray, warm, solid } from '../../../core/art.ts'
import { motionSource } from '../../../core/objectMotion.ts'
import {
  across,
  beltAt,
  beltCenter,
  beltDirections,
  beltHalfWidth,
  contains,
  railOffsets,
  rampSections,
  newelHalfWidth,
  type Pos,
} from '../../../core/world.ts'
import { fenceSpans } from '../station/flightEdges.ts'
import { areas, ramps } from '../layout.ts'
import { mezzanineTop } from '../station/jrMezzanine.ts'
import { westBanks } from '../station/platformAccess.ts'
import { southBridgeTransfer } from '../station/skyCorridorLayout.ts'
import { innerStairs, plazaTurns } from '../station/southPlazaLayout.ts'
import { southCornerStairs } from '../station/southCornerStairs.ts'
import { seesWestHall } from '../station/westTransferLayout.ts'
import { hangLoopPlate, stationPlate } from './loopSigns.ts'
import { jrColumnNameplate, umedaFaceMaterial } from '../signage/index.ts'
import { platformBoards } from './platformBoards.ts'
import { platformAmenities } from './platformAmenities.ts'
import { aedColumns } from './platformAmenitiesLayout.ts'
import { columnHalf, columnHeight, columnRows } from './platformSeating.ts'
import { waitingRoom } from './waitingRoom.ts'
import { Bay, canopy } from './platformRoof.ts'
import {
  platformAt,
  platformFixtures,
  platforms,
  stationSign,
  tracks,
  type Platform,
  type Track,
} from './rail.ts'
import { trains } from './trains.ts'

// Paint the nosing on the tread itself. Separate boxes at the top of each
// step used to overlap at the corners and intersect the next moving riser.
function treadMaterial(moving: boolean) {
  const base = moving ? steel : solid
  const material = base.clone()
  material.name = moving ? 'Escalator tread' : 'Stair tread'
  material.customProgramCacheKey = () => material.name
  material.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer)
    const vars = 'varying vec4 treadCoord; varying vec2 treadFace;\n'
    shader.vertexShader =
      vars +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vec3 sizeM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      treadCoord=vec4(vec3(position.x,.5-position.y,.5+position.z)*sizeM,.5*sizeM.x);
      treadFace=max(vec2(normal.y,-normal.z),vec2(0.));`,
      )
    shader.fragmentShader =
      vars +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float sideDist=treadCoord.w-abs(treadCoord.x);
      float runDist=treadCoord.z;
      vec3 pixelWidth=max(fwidth(treadCoord.xyz),vec3(.0001));
      ${
        moving
          ? `
        float band=1.-smoothstep(.038-.5*pixelWidth.z,.038+.5*pixelWidth.z,runDist);
        float side=1.-smoothstep(.022-.5*pixelWidth.x,.022+.5*pixelWidth.x,abs(sideDist-.046));
        float front=1.-smoothstep(.017-.5*pixelWidth.y,.017+.5*pixelWidth.y,treadCoord.y);
        float paint=treadFace.x*max(band,side)+treadFace.y*front;
        outgoingLight=mix(outgoingLight,vec3(2.22,1.26,.045),paint);
      `
          : `
        float trim=treadFace.x*smoothstep(.056,.064,sideDist);
        float grip=1.-smoothstep(.0215-.5*pixelWidth.z,.0215+.5*pixelWidth.z,abs(runDist-.042));
        float band=1.-smoothstep(.009-.5*pixelWidth.z,.009+.5*pixelWidth.z,abs(runDist-.095));
        outgoingLight*=1.-.82*grip*trim;
        float front=1.-smoothstep(.012-.5*pixelWidth.y,.012+.5*pixelWidth.y,treadCoord.y);
        float lip=treadFace.y*front*smoothstep(.056,.064,sideDist);
        outgoingLight=mix(outgoingLight,vec3(1.32,1.10,.74),max(lip,band*trim*min(1.,.018/pixelWidth.z)));
      `
      }
      #include <opaque_fragment>`,
      )
  }
  return material
}

// Local +Z points uphill. The ascending side is specific to each bank.
// follow the same grade as the continuous walking surface.
function flights(scene: T.Scene) {
  const stoneTread = treadMaterial(false)
  const movingTread = treadMaterial(true)
  const westFlights = new Set([...westBanks.values()].flat())
  const glazedStairs = new Set([
    southBridgeTransfer[0], ...southCornerStairs.ramps, ...plazaTurns.map(({ upper }) => upper),
    ...innerStairs.map(s => s.r),
  ])
  const segments = ramps.flatMap((bank) =>
    rampSections(bank).map((r, index, sections) => ({
      bank,
      r,
      ends: [0, 1].filter((k) => (k ? index === sections.length - 1 : index === 0)),
    })),
  )
  const units = segments.map(({ bank, r, ends }) => {
    const group = new T.Group()
    group.name = r.direction ? 'Single escalator' : r.paired ? 'Paired escalators' : 'Station stairs'
    scene.add(group)
    group.position.copy(r.from)
    group.rotation.y = Math.atan2(r.dx, r.dz)
    const b = new Batch(group)
    const h = r.to.y - r.from.y,
      l = r.length,
      w = r.w,
      n = Math.max(1, Math.round(h / 0.17))
    const rise = h / n,
      run = l / n,
      slope = Math.atan2(h, l)
    b.block(0, h / 2 - 0.31, l / 2, 2 * w, 0.35, Math.hypot(h, l), 0x62707b, steel, 0, -slope)
    const north = r.to.z === -70 || r.to.z === -82.4
    if (r.moving || north) {
      // The sheet-metal returns and joints are visible from the public
      // aisles below, especially under vertically stacked escalators.
      const span = Math.hypot(l, h),
        bays = Math.ceil(span / 1.389)
      const underside = 0.31 + 0.193 / Math.cos(slope)
      for (let i = 0; i < bays; i++) {
        const f = (i + 0.5) / bays
        b.block(
          0,
          h * f - underside,
          l * f,
          2 * w - 0.074,
          0.034,
          span / bays - 0.02,
          north ? 0xd3c6b2 : 0xc8c7c0,
          solid,
          0,
          -slope,
        )
      }
      for (const d of [-1, 1]) {
        if (north) {
          // The champagne return wraps the same underframe as the tread,
          // not a second slab hanging into the public passage below it.
          b.block(d * w, h / 2 - 0.202, l / 2, 0.068, 0.552, span, 0xe1ded3, solid, 0, -slope)
          b.block(d * w, h / 2 - 0.458, l / 2, 0.073, 0.047, span, 0x655d52, steel, 0, -slope)
        }
        b.block(
          d * (w - 0.086),
          h / 2 - underside - 0.009,
          l / 2,
          0.158,
          0.047,
          span,
          0x6d6962,
          steel,
          0,
          -slope,
        )
        b.block(
          d * (w - 0.193),
          h / 2 - underside - 0.027,
          l / 2,
          0.041,
          0.032,
          span - 0.35,
          0xffe5b4,
          glow,
          0,
          -slope,
        )
        b.block((d * w) / 2, h / 2 - underside - 0.011, l / 2, 0.038, 0.021, span, 0x534f4a, steel, 0, -slope)
      }
    }
    for (const lane of railOffsets(r)) {
      const x = lane * w
      for (const off of [0, 0.92, 1.03]) {
        const d = off === 0 ? 0.17 : off === 0.92 ? 0.045 : 0.088
        b.pipe(
          x,
          off,
          -0.02,
          x,
          h + off,
          l + 0.02,
          d,
          off === 0.92 ? warm : off ? 0x182023 : steelGray,
          off === 0.92 ? glow : steel,
          off === 0,
        )
      }
      // The fixed South Gate stairs have glass only below their outside rails.
      if (r.moving || (glazedStairs.has(bank) && Math.abs(lane) === 1))
        b.block(x, h / 2 + 0.49, l / 2, 0.05, 0.85, Math.hypot(l, h), 0x92c2c9, glass, 0, -slope)
      if (r.moving)
        b.block(x, h / 2 + 0.095, l / 2, 0.14, 0.23, Math.hypot(l, h), 0xc5c9cc, steel, 0, -slope)
      for (let i = 0; i <= n; i += r.moving ? 7 : 4)
        b.pipe(x, i * rise, i * run, x, i * rise + 1, i * run, 0.052, 0xadb7b7, steel)
      for (const k of ends) {
        const z = k * l,
          y = k * h,
          s = (k ? 1 : -1) * (r.moving ? 1 : 0.388)
        b.pipe(x, y + 1.03, z, x, y + 1.03, z + s * 0.48, 0.09, 0x182023, steel)
        b.pipe(x, y + 1.03, z + s * 0.48, x, y + 0.79, z + s * 0.71, 0.09, 0x182023, steel)
        b.pipe(x, y + 0.8, z + s * 0.7, x, y + 0.08, z + s * 0.7, 0.09, 0x182023, steel)
        if (!r.moving) continue
        b.block(x, y + 0.49, z + s * 0.27, newelHalfWidth * 2, 0.9, 0.62, 0xa3abb0, steel)
        // The divider has one indicator per side. A returning rider
        // must see red where the belt in front is coming towards them.
        const split = r.paired && lane === 0
        for (const dx of split ? [-0.034, 0.034] : [0]) {
          // Read the lane beside the pier, not the solid divider itself.
          const laneX = r.divider ? x + Math.sign(x) * 0.03 : x + dx
          const boarding = beltAt(r, laneX) === (k ? -1 : 1)
          b.block(x + dx, y + 0.4, z + s * 0.59, split ? 0.056 : 0.125, 0.14, 0.022,
            boarding ? 0x66ffb5 : 0xff4436, glow)
        }
      }
    }
    if (r.divider) {
      b.block(0, h / 2 + 0.34, l / 2, r.divider * 2 - 0.1, 0.92, Math.hypot(l, h), 0xd8d8d1, steel, 0, -slope)
      b.block(0, h / 2 + 0.812, l / 2, r.divider * 2 - 0.12, 0.034, Math.hypot(l, h), 0x82878c, steel, 0, -slope)
      b.block(0, h + 0.51, l + 0.11, 2 * r.divider - 0.1, 1.02, 0.54, 0xbdbdb9, steel)
    }
    const fixed = !r.paired && !r.direction
    const width = r.moving ? w : 2 * w
    if (h === 0) {
      b.block(0, -0.086, l / 2, width, 0.172, l, 0xaaa8a2)
      for (const z of [0.28, l - 0.28]) {
        b.block(0, 0.008, z, width - 0.24, 0.014, 0.24, 0xf2bd37)
        for (let x = -width / 2 + 0.16; x < width / 2 - 0.1; x += 0.094)
          b.block(x, 0.02, z, 0.034, 0.012, 0.17, 0xffdd55)
      }
    } else for (let j = 0; fixed && j < n; j++) {
      b.block(0, j * rise, (j + 0.5) * run, width, rise, run, 0xafa9a2, stoneTread)
      if (bank.landings && bank.centerRail) for (const side of [-1, 1])
        b.block(side * (w - 0.29), (j + 0.5) * rise + 0.004, (j + 0.48) * run, 0.24, 0.008, run * 0.68,
          j % 2 ? 0xd55544 : 0xeac634)
    }
    if (fixed)
      for (const k of ends) {
        b.block(0, k * h + 0.022, k * l + (k ? 0.53 : -0.53), width - 0.16, 0.04, 0.33, 0xe6ae36)
        for (let i = -width / 2 + 0.15; i < width / 2 - 0.09; i += 0.088)
          b.block(i, k * h + 0.046, k * l + (k ? 0.53 : -0.53), 0.027, 0.012, 0.29, 0xffda51)
      }
    const belts = r.moving
      ? beltDirections(r).map((s) => {
          const belt = new T.Group(),
            d = new Batch(belt)
          group.add(belt)
          const x = beltCenter(r, s),
            ww = 2 * beltHalfWidth(r) - 0.09
          for (let j = 0; j < n; j++)
            d.block(x, j * rise, (j + 0.5) * run, ww, rise, run, 0x474d50, movingTread)
          for (const i of [0, 1]) {
            b.block(x, i * h + 0.035, i * l + (i ? 0.28 : -0.28), ww + 0.012, 0.058, 0.61, steelGray, steel)
            for (let j = -ww / 2 + 0.02; j < ww / 2; j += 0.032)
              b.block(x + j, i * h + 0.069, i * l + (i ? 0.16 : -0.16), 0.01, 0.006, 0.3, 0x394248)
          }
          d.finish()
          return { belt, s }
        })
      : []
    b.finish()
    // View through an open courtyard or up the well of a stacked flight.
    const below = ramps.find(
      (other) =>
        other.to.y === r.from.y &&
        Math.hypot(other.from.x - r.from.x, other.from.z - r.from.z) < 0.1 &&
        Math.hypot(other.to.x - r.to.x, other.to.z - r.to.z) < 0.1,
    )
    // The M2 platform approaches overhang open 1F aisles. Their soffits
    // and moving steps must stay visible along with the passengers above.
    const overConcourse = bank.from.y === 3 && bank.platform !== undefined
    const low =
      overConcourse || (r.paired && r.from.y >= 0 && r.from.y < 39)
        ? 0
        : (below?.from.y ?? (!r.platform && r.from.z < -105 && r.from.y > 0 ? -1 : r.from.y - 2))
    return { group, belts, r: bank, run, rise, low: bank.landings && !overConcourse ? bank.from.y - 2 : low }
  })
  const motion = motionSource(scene)
  const currM = new T.Matrix4()
  const prevM = new T.Matrix4()
  const stepBack = new T.Matrix4()
  const beltPrevWorld = new T.Matrix4()
  let prevTime = -1
  return (t: number, p: Pos) => {
    const west = seesWestHall(p)
    const dt = prevTime >= 0 && t > prevTime && t - prevTime < 0.25 ? t - prevTime : 0
    prevTime = t
    for (const { group, belts, r, run, rise, low } of units) {
      group.visible = Math.hypot(p.x - r.from.x, p.z - r.from.z) < 120 && (p.y >= low || (west && westFlights.has(r))) && p.y <= r.to.y + 8
      if (group.visible)
        for (const { belt, s } of belts) {
          const d = ((t * 1.03) % run) * s
          belt.position.set(0, (d * rise) / run, d)
          if (motion && dt > 0 && Math.hypot(p.x - r.from.x, p.z - r.from.z) < 42) {
            belt.updateMatrixWorld(true)
            const delta = dt * 1.03 * s
            stepBack.makeTranslation(0, (-delta * rise) / run, -delta)
            beltPrevWorld.multiplyMatrices(belt.matrixWorld, stepBack)
            for (const child of belt.children) {
              if (!(child instanceof T.InstancedMesh)) continue
              for (let i = 0; i < child.count; i++) {
                child.getMatrixAt(i, currM)
                prevM.multiplyMatrices(beltPrevWorld, currM)
                currM.premultiply(belt.matrixWorld)
                motion.conveyor(child.geometry, currM, prevM)
              }
            }
          }
        }
    }
  }
}
// Seats face along the line, not toward the rails. The whole unit including
// the baseplate and armrests fits the 4.0 x 0.96 m obstacle used for routing.
function seats(b: Bay, side: number, paint: number) {
  for (const x of columnRows) {
    const u = x * side
    b.block(u, 0.055, 0, 0.41, 0.09, 0.84, 0x484e50, steel)
    b.block(u, 0.226, 0, 0.137, 0.339, 0.628, 0x737e81, steel)
    b.block(u, 0.361, 0, 0.417, 0.083, 0.91, 0xa9b3b4, steel)
    for (const z of [-columnHalf, columnHalf]) {
      b.block(u, columnHeight - 0.052, z, 0.461, 0.104, 0.429, paint, solid, 0, 0, side * 0.066)
      b.block(u - 0.237 * side, 0.695, z, 0.079, 0.49, 0.427, paint, solid, 0, 0, side * 0.144)
      b.block(u - 0.273 * side, 0.929, z, 0.084, 0.084, 0.406, paint)
      for (const v of [-0.108, -0.036, 0.036, 0.108])
        b.block(u - 0.207 * side, 0.782, z + v, 0.012, 0.119, 0.017, 0x3f5156, solid, 0, 0, side * 0.144)
    }
    for (const z of [-0.448, 0, 0.448]) {
      b.pipe(u + side * 0.122, 0.41, z, u + side * 0.122, 0.594, z, 0.029, steelGray, steel)
      b.pipe(u + side * 0.122, 0.594, z, u - side * 0.216, 0.618, z, 0.044, 0xc1cdcd, steel)
    }
  }
}

function furniture(b: Bay, p: Platform) {
  const below = p.y < 0
  const loop = p.number === 1
  const islandTracks = tracks.filter((t) => t.number === p.number || t.number === p.number + 1)
  const sides = islandTracks.map((t) => ({ side: -t.side, material: stationPlate(t) }))
  const top = below ? 4.62 : 4.82
  const signs = umedaFaceMaterial(
    { jp: '非常ボタン', en: 'Emergency', align: 'center' },
    0.22,
    0.079,
    'alert',
    'Emergency button',
  )
  if (!below) {
    // Under the Connecting Bridge, hang an illuminated station nameplate
    // centred between the structural cross-girders on every elevated island.
    b.origin = platformAt(p, 1.5)
    const bridgeSides =
      sides.length === 1
        ? [sides[0], { side: -sides[0].side, material: stationPlate(islandTracks[0], true) }]
        : sides
    hangLoopPlate(b, bridgeSides, true, loop ? undefined : 5.247)
  }
  for (const f of platformFixtures.filter((f) => f.number === p.number)) {
    b.origin = f
    b.block(0, top / 2, 0, 0.392, top, 0.433, below ? 0xe0e2de : 0x8b999f, steel)
    b.block(0, 0.19, 0, 0.523, 0.39, 0.556, 0x4b545a, steel)
    for (const s of [-1, 1]) {
      const faceTrack = islandTracks.find((t) => -t.side === s) ?? islandTracks[0]
      const faceLine = stationSign(faceTrack).line
      b.block(0.191 * s, top / 2, 0, 0.061, top, 0.48, 0xc8cfcf, steel)
      b.pipe(0, 3.487, 0, 0, top - 0.18, s * 2.17, 0.123, steelGray, steel)
      b.pipe(0, 3.802, 0, 0, top - 0.13, s * 1.24, 0.064, 0x657680, steel)
      const aboveCabinet = s === 1 && aedColumns.has(f)
      b.wall(0, aboveCabinet ? 2.314 : 1.793, s * 0.252, 0.321,
        aboveCabinet ? 0.91 : 1.284, s === 1 ? 0 : Math.PI, jrColumnNameplate(faceLine))
      b.block(0, aboveCabinet ? 2.86 : 2.557, s * 0.223, 0.381, 0.074, 0.044, faceTrack.color)
      seats(b, s, below ? 0x708792 : 0x537c80)
    }
    hangLoopPlate(b, sides, false, below ? 4.46 : 4.495)
    b.block(-0.352, 1.575, 0, 0.232, 0.38, 0.319, 0xc33b24)
    b.block(-0.352, 1.809, 0, 0.252, 0.06, 0.331, 0xf3562e, glow)
    for (const s of [-1, 1]) {
      b.wall(-0.352, 1.669, 0.166 * s, 0.22, 0.079, s > 0 ? 0 : Math.PI, signs)
      b.block(-0.352, 1.529, 0.166 * s, 0.156, 0.156, 0.036, 0xe6bf72)
      b.block(-0.352, 1.529, 0.189 * s, 0.097, 0.097, 0.023, 0xda3923)
    }
  }
  const stop = umedaFaceMaterial(
    { jp: '立入禁止', en: 'Staff only', icons: ['noEntry'], align: 'center' },
    1.414,
    0.341,
    'alert',
    'Platform staff only',
  )
  for (const x of [p.from, p.to]) {
    const f = platformAt(p, x)
    b.origin = f
    const face = x === p.from ? 1 : -1
    function fence(a: number, c: number) {
      const len = c - a,
        n = Math.ceil(len / 1.66),
        mid = (a + c) / 2
      for (let i = 0; i <= n; i++) b.block(0, 0.608, a + (len * i) / n, 0.068, 1.216, 0.065, steelGray, steel)
      for (const h of [0.16, 0.569, 1.15]) b.block(0, h, mid, 0.067, 0.081, len, steelGray, steel)
      if (len > 1.48) b.wall(face * 0.051, 0.825, mid, 1.414, 0.341, (face * Math.PI) / 2, stop)
    }
    for (const [a, b] of fenceSpans(p, x, ramps)) fence(a, b)
  }
}

function platformArt(scene: T.Scene, boards?: BoardRequest<BoardFace>) {
  const mezzanines = areas.filter((a) => a.y === 3)
  const units = platforms.map((p) => {
    const g = new T.Group(),
      b = new Bay(g)
    g.name = 'island-' + p.number
    g.position.y = p.y
    scene.add(g)
    canopy(b, p)
    furniture(b, p)
    const duty = platformAmenities(b, p)
    const display = platformBoards(b, p)
    b.finish()
    const casters = g.children.filter((m) => m.castShadow)
    return { g, p, casters, display, duty }
  })
  return (time: number, pos: Pos) => {
    const mezzanine = pos.y >= 2.998 && pos.y <= mezzanineTop(pos.x, pos.z) + 0.002 &&
      mezzanines.some((a) => contains(a, pos.x, pos.z, 0.2))
    for (const { g, p, casters, display, duty } of units) {
      const f = platformAt(p, pos.x)
      const distance = Math.hypot(f.x - pos.x, f.z - pos.z)
      g.visible = p.y < 0 ? pos.y < -5 && distance < 89 : pos.y > 0 && !mezzanine && distance < 173
      if (g.visible && distance < 69) {
        display(time, distance, boards)
        duty?.(time,pos)
      }
      for (const m of casters) m.castShadow = distance < 37
    }
  }
}
export function transport(scene: T.Scene, boards?: BoardRequest<BoardFace>, bind?: typeof bindCars) {
  const lift = flights(scene),
    rail = trains(scene, bind),
    platform = platformArt(scene, boards),
    waiting = waitingRoom(scene)
  return (time: number, p: Pos) => {
    lift(time, p)
    rail(time, p)
    platform(time, p)
    waiting(time, p)
  }
}
