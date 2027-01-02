import type { bindCars } from './railMotion.ts'
import type { BoardRequest } from '../../../core/runtime/boardQueue.ts'
import type { BoardFace } from './platformPainter.ts'
import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, glow, rod16, steel, steelGray, warm, solid } from '../../../core/art.ts'
import { motionSource } from '../../../core/objectMotion.ts'
import {
  beltAt,
  beltCenter,
  beltDirections,
  beltHalfWidth,
  contains,
  railOffsets,
  rampSections,
  newelHalfWidth,
  type Pos,
  type Ramp,
} from '../../../core/world.ts'
import { fenceSpans } from '../station/flightEdges.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { archGlass } from '../station/portalKit.ts'
import { areas, ramps } from '../layout.ts'
import { mezzanineTop } from '../station/jrMezzanine.ts'
import { westBanks } from '../station/platformAccess.ts'
import { southBridgeTransfer } from '../station/skyCorridorLayout.ts'
import { innerStairs, plazaTurns } from '../station/southPlazaLayout.ts'
import { southCornerStairs } from '../station/southCornerStairs.ts'
import { seesWestHall } from '../station/westTransferLayout.ts'
import { hangLoopPlate, stationPlate } from './loopSigns.ts'
import { drawArrow, drawPictogram, jrColumnNameplate, umedaFaceMaterial } from '../signage/index.ts'
import { platformBoards } from './platformBoards.ts'
import { platformAmenities, stopButton } from './platformAmenities.ts'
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

const cleatFrequency = 260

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
    // Filter both albedo and specular contrast to their mean before the
    // spacing falls below two pixels. Markings still go on after lighting.
    const relief = moving ? `
      float band = 1.0 - smoothstep(.038 - px.z, .038 + px.z, runDist);
      float side = 1.0 - smoothstep(.022 - px.x, .022 + px.x, abs(sideDist - .046));
      float front = 1.0 - smoothstep(.017 - px.y, .017 + px.y, treadCoord.y);
      float paint = treadFace.x * max(band, side * min(1.0, .044 / pixelWidth.x)) + treadFace.y * front;
      float frequency = ${cleatFrequency.toFixed(1)} * (1.0 + treadFace.y);
      float ridge = treadRidge(sin(treadCoord.x * frequency), frequency * pixelWidth.x);
      float metal = (treadFace.x + treadFace.y) * (1.0 - paint);
      diffuseColor.rgb *= 1.0 - metal * (1.0 - ridge) * mix(.28, .42, treadFace.y);
      roughnessFactor = mix(roughnessFactor, mix(0.78, 0.22, ridge), metal);
      vec3 marking = vec3(2.22, 1.26, .045);
    ` : `
      float inset = smoothstep(.056, .064, sideDist);
      float trim = treadFace.x * inset;
      float grip = trim * (1.0 - smoothstep(.0215 - px.z, .0215 + px.z, abs(runDist - .042)));
      grip *= min(1.0, .043 / pixelWidth.z);
      float ridge = treadRidge(sin(runDist * 740.0), 740.0 * pixelWidth.z);
      diffuseColor.rgb *= mix(1.0, mix(.11, .25, ridge), grip);
      float stone = mix(roughnessFactor, .54, .65 * treadFace.x);
      roughnessFactor = mix(stone, mix(.91, .76, ridge), grip);
      float band = 1.0 - smoothstep(.009 - px.z, .009 + px.z, abs(runDist - .095));
      float front = 1.0 - smoothstep(.012 - px.y, .012 + px.y, treadCoord.y);
      float paint = max(treadFace.y * front * inset, band * trim * min(1.0, .018 / pixelWidth.z));
      vec3 marking = vec3(1.32, 1.10, .74);
    `
    shader.fragmentShader = vars + `
      float treadRidge(float wave, float footprint) {
        float feather = clamp(0.5 * footprint, 0.12, 1.0);
        return mix(smoothstep(-feather, feather, wave), 0.5, smoothstep(1.0, 3.0, footprint));
      }
    ` + shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float sideDist = treadCoord.w - abs(treadCoord.x);
      float runDist = treadCoord.z;
      vec3 pixelWidth = max(fwidth(treadCoord.xyz), vec3(.0001));
      vec3 px = 0.5 * pixelWidth;
      ${relief}
    `).replace('#include <opaque_fragment>', `
      outgoingLight = mix(outgoingLight, marking, paint);
      #include <opaque_fragment>`)
  }
  return material
}

// The local X axis of the profile points out onto the landing. Yaw mirrors
// the two vertical turns at the foot without negative instance scales.
const halfPi = Math.PI / 2
const handHeight = 1.03, tangent = 0.24
const returnBelt = new T.TorusGeometry(0.28, 0.045, 12, 20, Math.PI).rotateZ(-halfPi)
const beltDiameter = 2 * returnBelt.parameters.tube
const turnY = handHeight - returnBelt.parameters.radius
const inletY = turnY - returnBelt.parameters.radius
const noseRadius = returnBelt.parameters.radius - returnBelt.parameters.tube
const apron = new T.Shape()
apron.moveTo(-0.018, 0.008)
apron.lineTo(0.524, 0.008)
apron.lineTo(0.558, 0.042)
apron.lineTo(0.558, 0.437)
apron.lineTo(0.533, 0.462)
apron.lineTo(0.446, 0.462)
apron.lineTo(0.38, 0.398)
apron.lineTo(0.16, 0.398)
apron.lineTo(0.16, turnY - noseRadius)
apron.absarc(tangent, turnY, noseRadius, -halfPi, halfPi, false)
apron.lineTo(-0.018, turnY + noseRadius)
apron.closePath()
const newel = new T.ExtrudeGeometry(apron, {
  depth: 1, bevelEnabled: false, curveSegments: 10,
}).translate(0, 0, -0.5)

function statusLamp(boarding: boolean) {
  const lamp = glow.clone()
  lamp.map = canvas(64, 64, c => {
    c.fillStyle = '#090c0d'
    c.fillRect(0, 0, 64, 64)
    if (boarding) drawArrow(c, 32, 32, 57, 'up', '#fff')
    else drawPictogram(c, 32, 32, 68, 'noEntry', '#fff', '#090c0d')
  })
  return lamp
}

function escalatorEnd(
  b: Batch, r: Ramp, lane: number, k: number, enter: T.Material, exit: T.Material,
) {
  const s = k ? 1 : -1, x = lane * r.w, y = k * (r.to.y - r.from.y)
  const at = (out: number) => k * r.length + s * out
  const rubber = jrPbr().matteRubber
  b.pipe(x, y + handHeight, at(-0.014), x, y + handHeight, at(tangent), beltDiameter, 0xffffff, rubber, false, true)
  b.block(x, y + turnY, at(tangent), 1, 1, 1, 0xffffff, rubber, -s * halfPi, 0, 0, returnBelt)
  b.pipe(x, y + inletY, at(tangent), x, y + inletY, at(0.158), beltDiameter, 0xffffff, rubber, false, true)

  // Recess the curved cheek by the depth of the stop switch. The sill,
  // button and skirt lamps all end at the original 150 mm fixture width.
  const cheek = newelHalfWidth - 0.015
  b.block(x, y, at(0), 1, 1, cheek * 2, 0xd6d9db, steel, -s * halfPi, 0, 0, newel)
  b.block(x, y + 0.23, at(0.255), newelHalfWidth * 2, 0.24, 0.532, 0xaab4ba, steel)
  b.block(x, y + inletY, at(0.164), 0.138, 0.137, 0.034, 0x9da1a3, rubber)
  b.pipe(x, y + inletY, at(0.18), x, y + inletY, at(0.189), 0.123, 0xffc222, steel, false, true)
  b.pipe(x, y + inletY, at(0.187), x, y + inletY, at(0.202), 0.108, 0x777777, rubber, false, true)
  if (Math.abs(lane) === 1) {
    const face = (depth: number) => x + lane * (cheek + depth)
    const button = (from: number, to: number, diameter: number, color: number) =>
      b.pipe(face(from), y + 0.68, at(0.32), face(to), y + 0.68, at(0.32), diameter,
        color, jrPbr().paintedSteel, false, true)
    button(0, 0.003, 0.094, 0x212629)
    button(0.003, 0.007, 0.078, 0xffc128)
    button(0.007, 0.015, 0.052, 0xf02018)
  }

  // Read the neighbouring belt, not the divider or the stair in a mixed bank.
  const split = r.paired && lane === 0
  b.block(x, y + 0.394, at(0.559), 0.14, 0.125, 0.023, 0x1a2124, steel)
  for (const dx of split ? [-0.034, 0.034] : [0]) {
    const laneX = split ? dx : Math.sign(lane) * (r.w - beltHalfWidth(r))
    const boarding = beltAt(r, laneX) === -s
    const size = split ? 0.062 : 0.113
    b.wall(x + dx, y + 0.394, at(0.573), size, size, k ? 0 : Math.PI,
      boarding ? enter : exit, boarding ? 0x66ffb5 : 0xff4436)
  }
}

const upperRail = 0.92, lowerRail = 0.72, railDiameter = 0.044
const stairReturn = new T.TorusGeometry((upperRail - lowerRail) / 2, railDiameter / 2, 16, 12, Math.PI)
  .rotateZ(-halfPi)
const stainless = 0xd3d9da

function stairEnd(b: Batch, x: number, y: number, z: number, s: number) {
  const tip = z + s * 0.12
  for (const height of [upperRail, lowerRail])
    b.pipe(x, y + height, z - s * 0.009, x, y + height, tip, railDiameter, stainless, steel, false, true)
  b.block(x, y + (upperRail + lowerRail) / 2, tip, 1, 1, 1, stainless, steel, -s * halfPi, 0, 0, stairReturn)
  const cap = y + upperRail + railDiameter / 2
  b.block(x, cap, z + s * 0.066, 0.039, 0.008, 0.088, 0x89989f, steel)
  // Embossed dots on the flat Braille plate, not another projecting post.
  for (const out of [0.041, 0.054, 0.079, 0.092])
    for (const dx of [-0.006, 0.006])
      b.block(x + dx, cap + 0.004, z + s * out, 0.004, 0.003, 0.004, stainless, steel, 0, 0, 0, rod16)
}

const coverDepth = 0.75, cleatPitch = 2 * Math.PI / cleatFrequency

// Eight comb teeth across a repeating strip; one complete cover along Z.
// Reuse the station's instanced steel program instead of a mesh per tooth.
function landingCover() {
  const cover = jrPbr().paintedSteel.clone()
  cover.name = 'Escalator access cover'
  cover.metalness = 0.78
  cover.normalScale.setScalar(0.25)
  cover.map = canvas(256, 1024, c => {
    c.fillStyle = '#aab1b3'
    c.fillRect(0, 0, 256, 1024)
    c.fillStyle = '#c9cece'
    for (let y = 0; y < 1024; y += 3) c.fillRect(0, y, 256, 1)
    for (let y = 256; y < 1000; y += 64) {
      for (let x = 32; x < 256; x += 64) {
        c.save()
        c.translate(x, y)
        c.rotate(((x + y) % 128 < 64 ? 1 : -1) * Math.PI / 4)
        c.fillStyle = '#677277'
        c.beginPath()
        c.moveTo(-26, 0)
        c.lineTo(0, 8)
        c.lineTo(26, 0)
        c.lineTo(0, -8)
        c.fill()
        c.fillStyle = '#e4e8e8'
        c.beginPath()
        c.moveTo(-26, 0)
        c.lineTo(0, -8)
        c.lineTo(26, 0)
        c.fill()
        c.restore()
      }
    }
    c.fillStyle = '#414a4f'
    for (const y of [211, 1009]) c.fillRect(0, y, 256, 7)
    c.fillStyle = '#e7b429'
    c.fillRect(0, 0, 256, 25)
    for (let x = 0; x < 256; x += 32) {
      c.fillStyle = '#464f53'
      c.fillRect(x + 10, 0, 12, 169)
      c.fillStyle = '#e7e9ea'
      c.fillRect(x + 22, 0, 4, 169)
    }
  })
  cover.map.wrapS = T.RepeatWrapping
  cover.map.repeat.x = coverDepth / (8 * cleatPitch)
  return applyInstancedWorldUv(cover, coverDepth)
}

function skirtAndLandings(b: Batch, r: Ramp, direction: number, ends: number[], cover: T.Material) {
  const x = beltCenter(r, direction), half = beltHalfWidth(r)
  const h = r.to.y - r.from.y, l = r.length
  const slope = Math.atan2(h, l), span = Math.hypot(h, l)
  const width = 2 * Math.floor((half - newelHalfWidth) / cleatPitch) * cleatPitch
  for (const side of [-1, 1]) {
    const edge = x + side * half
    // Both runs are on the belt side of the skirt, including shared dividers.
    b.block(edge - side * 0.06, h / 2 + 0.18, l / 2, 0.025, 0.035, span, 0x30383d, steel, 0, -slope)
    b.block(edge - side * 0.062, h / 2 + 0.18 - 0.026 / Math.cos(slope), l / 2,
      0.026, 0.018, span, 0x8b8b87, jrPbr().matteRubber, 0, -slope)
  }
  for (const k of ends) {
    const s = k ? 1 : -1, y = k * h, z = k * l
    const mid = z + s * coverDepth / 2
    if (k) b.block(x, y - 0.05, z + 0.012, 2 * half - 0.1, 0.112, 0.022, steelGray, steel)
    b.block(x, y + 0.006, mid, 2 * half - 0.106, 0.007, coverDepth - 0.002, steelGray, steel)
    b.block(x, y + 0.009, mid, width, 0.009, coverDepth, 0xffffff, cover, k ? 0 : Math.PI)
    for (const side of [-1, 1]) {
      for (const out of [0.14, 0.728])
        b.block(x + side * (width / 2 - 0.02), y + 0.0135, z + s * out,
          0.018, 0.003, 0.018, 0x536069, steel, 0, 0, 0, rod16)
      const edge = x + side * half
      b.block(edge - side * 0.065, y + 0.071, z + s * 0.16, 0.014, 0.042, 0.165, 0x20272a, steel)
      b.block(edge - side * 0.073, y + 0.071, z + s * 0.16, 0.004, 0.019, 0.128,
        direction === -s ? 0x66ffb5 : warm, glow)
    }
  }
}

// Local +Z points uphill. The ascending side is specific to each bank.
function flights(scene: T.Scene) {
  const stoneTread = treadMaterial(false)
  const movingTread = treadMaterial(true)
  const enter = statusLamp(true), exit = statusLamp(false)
  const cover = landingCover()
  const step = new T.Matrix4()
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
      slope = Math.atan2(h, l),
      span = Math.hypot(h, l)
    b.block(0, h / 2 - 0.31, l / 2, 2 * w, 0.35, span, 0x62707b, steel, 0, -slope)
    const north = r.to.z === -70 || r.to.z === -82.4
    if (r.moving || north) {
      // The sheet-metal returns and joints are visible from the public
      // aisles below, especially under vertically stacked escalators.
      const bays = Math.ceil(span / 1.389)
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
          jrPbr().paintedSteel,
          0,
          -slope,
        )
      }
      for (const d of [-1, 1]) {
        if (north) {
          // The champagne return wraps the same underframe as the tread,
          // not a second slab hanging into the public passage below it.
          b.block(d * w, h / 2 - 0.202, l / 2, 0.068, 0.552, span, 0xe1ded3, jrPbr().paintedSteel, 0, -slope)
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
          jrPbr().perforatedMetal,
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
      b.block(x, h / 2, l / 2, r.moving ? newelHalfWidth * 2 : 0.096, 0.17, span, steelGray, steel, 0, -slope)
      if (r.moving) {
        b.pipe(x, handHeight, 0, x, h + handHeight, l, beltDiameter, 0xffffff, jrPbr().matteRubber, false, true)
        b.block(x, h / 2 + 0.958, l / 2, 0.062, 0.064 * Math.cos(slope), span, stainless, steel, 0, -slope)
        b.pipe(x, 0.92, 0, x, h + 0.92, l, 0.045, warm, glow)
        b.block(x, h / 2 + 0.095, l / 2, 0.10, 0.23, span, 0xc5c9cc, steel, 0, -slope)
        for (const k of ends) escalatorEnd(b, r, lane, k, enter, exit)
      } else {
        for (const off of [upperRail, lowerRail])
          b.pipe(x, off, 0, x, h + off, l, railDiameter, stainless, steel, false, true)
        for (const k of ends) stairEnd(b, x, k * h, k * l, k ? 1 : -1)
      }
      // The fixed South Gate stairs have glass only below their outside rails.
      if (r.moving || (glazedStairs.has(bank) && Math.abs(lane) === 1))
        b.block(x, h / 2 + 0.49, l / 2, 0.018, (r.moving ? 0.86 : 0.82) * Math.cos(slope),
          span, 0xb8c4ca, archGlass(), 0, -slope)
      const posts = Math.ceil(n / (r.moving ? 7 : 4))
      for (let i = 0; i < posts + Number(ends.includes(1)); i++) {
        const y = h * i / posts, z = l * i / posts
        b.pipe(x, y, z, x, y + (r.moving ? 1 : upperRail), z, 0.04, 0xadb7b7, steel, false, true)
      }
    }
    if (r.divider) {
      b.block(0, h / 2 + 0.34, l / 2, r.divider * 2 - 0.1, 0.92, span, 0xd8d8d1, steel, 0, -slope)
      b.block(0, h / 2 + 0.812, l / 2, r.divider * 2 - 0.12, 0.034, span, 0x82878c, steel, 0, -slope)
      b.block(0, h + 0.51, l + 0.11, 2 * r.divider - 0.1, 1.02, 0.54, 0xbdbdb9, steel)
    }
    const fixed = !r.paired && !r.direction
    const width = r.moving ? w : 2 * w
    const { flamedGranite, paintedSteel, tactilePbr } = jrPbr()
    if (h === 0) {
      b.block(0, -0.086, l / 2, width, 0.172, l, 0xaaa8a2, flamedGranite)
      for (const z of [0.28, l - 0.28]) {
        b.block(0, 0.008, z, width - 0.24, 0.014, 0.24, 0xffffff, tactilePbr)
        for (let x = -width / 2 + 0.16; x < width / 2 - 0.1; x += 0.094)
          b.block(x, 0.02, z, 0.034, 0.012, 0.17, 0xffffff, tactilePbr)
      }
    } else for (let j = 0; fixed && j < n; j++) {
      b.block(0, j * rise, (j + 0.5) * run, width, rise, run, 0xafa9a2, stoneTread)
      if (bank.landings && bank.centerRail) for (const side of [-1, 1])
        b.block(side * (w - 0.29), (j + 0.5) * rise + 0.004, (j + 0.48) * run, 0.24, 0.008, run * 0.68,
          j % 2 ? 0xd55544 : 0xeac634, paintedSteel)
    }
    if (fixed)
      for (const k of ends) {
        b.block(0, k * h + 0.022, k * l + (k ? 0.53 : -0.53), width - 0.16, 0.04, 0.33, 0xffffff, tactilePbr)
        for (let i = -width / 2 + 0.15; i < width / 2 - 0.09; i += 0.088)
          b.block(i, k * h + 0.046, k * l + (k ? 0.53 : -0.53), 0.027, 0.012, 0.29, 0xffffff, tactilePbr)
      }
    const belts = r.moving
      ? beltDirections(r).map((s) => {
          const belt = new T.Group(),
            d = new Batch(belt)
          group.add(belt)
          const x = beltCenter(r, s),
            ww = 2 * beltHalfWidth(r) - 0.09
          // One pitch is shared by the two partial steps under the combs.
          // Start with full boxes so the batch bounds cover the whole cycle.
          const first = s > 0 ? -1 : 0
          for (let j = first; j <= first + n; j++)
            d.block(x, j * rise, (j + 0.5) * run, ww, rise, run, 0x474d50, movingTread)
          skirtAndLandings(b, r, s, ends, cover)
          d.finish()
          const steps = belt.children[0] as T.InstancedMesh
          const matrices = steps.instanceMatrix.setUsage(T.DynamicDrawUsage)
          function advance(travel: number) {
            // Clip at z=0 and z=l in the bank frame, then undo the belt
            // translation. Avoid a singular instance at exact wrap-around.
            const distance = T.MathUtils.clamp(travel, 0.00001, run - 0.00001)
            const dz = distance * s, dy = dz * rise / run
            belt.position.set(0, dy, dz)
            const bottom = s > 0 ? distance : run - distance
            const top = run - bottom
            const lift = (bottom / run - 0.5) * rise
            steps.setMatrixAt(0, step.makeScale(ww, rise, bottom)
              .setPosition(x, Math.max(0, lift) - rise / 2 - dy, bottom / 2 - dz))
            steps.setMatrixAt(n, step.makeScale(ww, rise, top)
              .setPosition(x, h + Math.min(0, lift) - rise / 2 - dy, l - top / 2 - dz))
            matrices.clearUpdateRanges()
            matrices.addUpdateRange(0, 16)
            matrices.addUpdateRange(16 * n, 16)
            matrices.needsUpdate = true
          }
          advance(0)
          return { belt, s, advance }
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
        for (const { belt, s, advance } of belts) {
          advance((t * 1.03) % run)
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
  const { paintedSteel } = jrPbr()
  for (const x of columnRows) {
    const u = x * side
    b.block(u, 0.055, 0, 0.41, 0.09, 0.84, 0x484e50, steel)
    b.block(u, 0.226, 0, 0.137, 0.339, 0.628, 0x737e81, steel)
    b.block(u, 0.361, 0, 0.417, 0.083, 0.91, 0xa9b3b4, steel)
    for (const z of [-columnHalf, columnHalf]) {
      b.block(u, columnHeight - 0.052, z, 0.461, 0.104, 0.429, paint, paintedSteel, 0, 0, side * 0.066)
      b.block(u - 0.237 * side, 0.695, z, 0.079, 0.49, 0.427, paint, paintedSteel, 0, 0, side * 0.144)
      b.block(u - 0.273 * side, 0.929, z, 0.084, 0.084, 0.406, paint, paintedSteel)
      for (const v of [-0.108, -0.036, 0.036, 0.108])
        b.block(u - 0.207 * side, 0.782, z + v, 0.012, 0.119, 0.017, 0x3f5156, paintedSteel, 0, 0, side * 0.144)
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
      b.block(0, aboveCabinet ? 2.86 : 2.557, s * 0.223, 0.381, 0.074, 0.044, faceTrack.color, jrPbr().paintedSteel)
      seats(b, s, below ? 0x708792 : 0x537c80)
    }
    hangLoopPlate(b, sides, false, below ? 4.46 : 4.495)
    b.block(-0.227, 1.575, 0, 0.042, 0.336, 0.272, 0x41474b, steel)
    b.block(-0.352, 1.575, 0, 0.232, 0.38, 0.319, 0xc33b24, jrPbr().paintedSteel)
    b.block(-0.352, 1.793, 0, 0.252, 0.06, 0.331, 0xf3562e, glow)
    for (const s of [-1, 1]) {
      b.wall(-0.352, 1.669, 0.166 * s, 0.22, 0.079, s > 0 ? 0 : Math.PI, signs)
      b.block(-0.352, 1.529, 0.166 * s, 0.156, 0.156, 0.036, 0xffca25, jrPbr().paintedSteel)
      stopButton(b, -0.352, 1.529, 0.184 * s, s > 0 ? 0 : Math.PI)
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
