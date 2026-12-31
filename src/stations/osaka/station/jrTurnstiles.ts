import * as T from 'three'
import { Batch, canvas, label, steel } from '../../../core/art.ts'
import { drawPictogram } from '../signage/index.ts'
import type { TicketLine } from './jrGateLayout.ts'
import { jrPbr } from './jrPbrPalette.ts'

const silver = 0xcdd1d1,
  graphite = 0x25282b,
  blue = 0x096cc5
const sheet = new T.PlaneGeometry()
const { paintedSteel, matteRubber } = jrPbr()
const lens = new T.SphereGeometry(0.5, 10, 6)
const infrared = new T.MeshStandardMaterial({
  name: 'JR gate IR lens', color: 0x11151a, metalness: 0.34, roughness: 0.078,
})
const beacon = new T.MeshBasicMaterial({
  name: 'JR gate beacon', transparent: true, opacity: 0.83, depthWrite: false, toneMapped: false,
  color: new T.Color(1.58, 1.58, 1.58),
})
const flat = -Math.PI / 2

export function jrIcLanes(gate: TicketLine) {
  return gate.passages.filter((lane) => lane.ic).map((lane) => lane.v)
}

function print(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  return { w, h, draw }
}

// The nose, pad and ticket outlet are rigidly related. Give them a common
// atlas and a single instance per approach, leaving room for the optics.
type Plate = [art: ReturnType<typeof print>, y: number, z: number, width: number, height: number, pitch: number]
function laminate(name: string, plates: Plate[]) {
  const w = Math.max(...plates.map(([p]) => p.w)) + 4
  const h = plates.reduce((sum, [p]) => sum + p.h + 4, 0)
  const pos: number[] = [], uv: number[] = [], indices: number[] = []
  const map = canvas(w, h, c => {
    c.fillStyle = '#11151e'
    c.fillRect(0, 0, w, h)
    let top = 2
    for (const [art, y, z, width, height, pitch] of plates) {
      c.save()
      c.translate(2, top)
      art.draw(c)
      c.restore()
      const k = pos.length / 3
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const rise = (v - 0.5) * height
        pos.push((u - 0.5) * width, y + rise * Math.cos(pitch), z + rise * Math.sin(pitch))
        uv.push((2 + u * art.w) / w, 1 - (top + (1 - v) * art.h) / h)
      }
      indices.push(k, k + 1, k + 2, k + 2, k + 3, k)
      top += art.h + 4
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  return { geo, material: new T.MeshBasicMaterial({ map, name, toneMapped: false }) }
}

function legends() {
  function indicator(ic: boolean) {
    return print(160, 256, (c) => {
      if (ic) {
        c.fillStyle = '#008dff'
        c.fillRect(6, 6, 148, 144)
      }
      label(c, ic ? 'IC' : '←', 80, 72, ic ? 121 : 164, '#ebf6ff', 900, 'center', 144)
      c.fillStyle = '#08091566'
      for (let i = 0; i < 160; i += 4) {
        c.fillRect(i, 0, 1, 156)
        c.fillRect(0, i, 160, 1)
      }
      // Yellow caution strip beneath the LED window.
      c.fillStyle = '#ffd332'
      c.fillRect(0, 156, 160, 76)
      c.fillStyle = '#141519'
      c.beginPath()
      c.arc(95, 170, 10, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#141519'
      c.lineWidth = 10
      c.beginPath()
      c.moveTo(50, 185)
      c.lineTo(73, 176)
      c.lineTo(100, 194)
      c.lineTo(119, 186)
      c.moveTo(85, 180)
      c.lineTo(65, 203)
      c.lineTo(39, 198)
      c.moveTo(65, 203)
      c.lineTo(86, 210)
      c.lineTo(83, 226)
      c.stroke()
      label(c, '注意', 80, 244, 19, '#ffd332', 700, 'center')
    })
  }
  const ink = {
    arrow: indicator(false),
    ic: indicator(true),
    blueNose: print(160, 160, (c) => {
      c.fillStyle = '#006fc7'
      c.fillRect(0, 0, 160, 160)
      label(c, 'IC', 80, 44, 92, 'white', 900, 'center')
      label(c, '専用', 80, 121, 59, 'white', 700, 'center')
    }),
    ticket: print(160, 52, (c) => label(c, '投入口', 80, 26, 38, '#ffe986', 700, 'center')),
    pad: print(192, 256, (c) => {
      const light = c.createRadialGradient(96, 128, 0, 96, 128, 90)
      light.addColorStop(0, '#dcfcff')
      light.addColorStop(0.72, '#69efff')
      light.addColorStop(0.82, '#0fc1ff')
      light.addColorStop(0.88, '#a9f6ff')
      light.addColorStop(1, '#11151e')
      c.fillStyle = light
      c.fillRect(0, 0, 192, 256)
      label(c, 'IC', 96, 128, 52, '#144491', 800, 'center')
      label(c, 'タッチしてください', 96, 230, 17, 'white', 600, 'center')
    }),
    outlet: print(160, 208, (c) => {
      c.strokeStyle = '#f5d545'
      c.lineWidth = 5
      c.beginPath()
      c.arc(80, 86, 65, 0, Math.PI * 2)
      c.stroke()
      label(c, '取出口', 80, 182, 27, '#ffde58', 700, 'center')
    }),
  }
  const pad: Plate = [ink.pad, 0.961, 0.512, 0.125, 0.166, flat + 0.121]
  const balance = new T.MeshBasicMaterial({
    name: 'JR gate exit balance', toneMapped: false,
    map: canvas(160, 86, c => {
      c.fillStyle = '#0a2735'
      c.fillRect(0, 0, 160, 86)
      label(c, 'ICOCA   残額', 80, 17, 22, '#88eaff', 650, 'center')
      label(c, '1,840 円', 80, 56, 36, '#e2fff6', 780, 'center', 150)
    }),
  })
  const access = new T.MeshBasicMaterial({
    name: 'JR accessible reader', toneMapped: false,
    map: canvas(128, 192, c => {
      c.fillStyle = '#153f8b'
      c.fillRect(0, 0, 128, 192)
      drawPictogram(c, 33, 32, 55, 'wheelchair', '#ffffff', '#153f8b')
      c.fillStyle = c.strokeStyle = '#ffffff'
      c.lineWidth = 5
      c.beginPath()
      c.moveTo(73, 10)
      c.lineTo(81, 10)
      c.lineTo(91, 40)
      c.lineTo(111, 40)
      c.lineTo(120, 24)
      c.lineTo(86, 24)
      c.stroke()
      for (const x of [92, 110]) {
        c.beginPath()
        c.arc(x, 51, 5, 0, 2 * Math.PI)
        c.fill()
      }
      c.fillStyle = '#101c24'
      c.fillRect(0, 66, 128, 126)
      c.strokeStyle = '#64efe2'
      for (const a of [-1, 1]) for (const d of [-1, 1]) {
        c.beginPath()
        c.moveTo(64 + a * 24, 129 + d * 46)
        c.lineTo(64 + a * 46, 129 + d * 46)
        c.lineTo(64 + a * 46, 129 + d * 24)
        c.stroke()
      }
      label(c, 'QR', 64, 129, 33, '#e5fcff', 750, 'center')
    }),
  })
  return {
    ic: laminate('JR IC approach', [
      pad, [ink.ic, 0.587, 0.812, 0.116, 0.214, 0], [ink.blueNose, 0.809, 0.722, 0.122, 0.118, 0],
    ]),
    mixed: laminate('JR ticket approach', [
      pad, [ink.arrow, 0.587, 0.812, 0.116, 0.214, 0], [ink.ticket, 0.795, 0.722, 0.083, 0.026, 0],
      [ink.outlet, 0.947, -0.428, 0.12, 0.156, flat],
    ]),
    balance, access,
  }
}
type Legends = ReturnType<typeof legends>
const printed = new WeakMap<T.Object3D, Legends>()

// Side elevation of the stepped stainless case. The indicator projects
// beyond the ticket mouth and the kick plate is recessed under both.
function caseProfile() {
  const side = new T.Shape()
  side.moveTo(-0.61, 0.07)
  side.lineTo(0.61, 0.07)
  side.lineTo(0.61, 0.247)
  side.bezierCurveTo(0.61, 0.326, 0.704, 0.335, 0.704, 0.43)
  side.lineTo(0.797, 0.43)
  side.lineTo(0.797, 0.735)
  side.lineTo(0.704, 0.735)
  side.lineTo(0.704, 0.83)
  side.quadraticCurveTo(0.704, 0.916, 0.614, 0.916)
  side.lineTo(-0.614, 0.916)
  side.quadraticCurveTo(-0.704, 0.916, -0.704, 0.83)
  side.lineTo(-0.704, 0.735)
  side.lineTo(-0.797, 0.735)
  side.lineTo(-0.797, 0.43)
  side.lineTo(-0.704, 0.43)
  side.bezierCurveTo(-0.704, 0.335, -0.61, 0.326, -0.61, 0.247)
  side.closePath()
  return new T.ExtrudeGeometry(side, {
    depth: 0.266,
    curveSegments: 4,
    bevelSegments: 2,
    bevelSize: 0.009,
    bevelThickness: 0.009,
  }).translate(0, 0, -0.133)
}
const housing = caseProfile()
const divider = new T.ExtrudeGeometry(
  new T.Shape()
    .moveTo(-0.697, 0.864)
    .lineTo(0.697, 0.864)
    .quadraticCurveTo(0.697, 1.039, 0.55, 1.039)
    .lineTo(-0.55, 1.039)
    .quadraticCurveTo(-0.697, 1.039, -0.697, 0.864),
  { depth: 0.022, curveSegments: 5, bevelEnabled: false },
).translate(0, 0, -0.011)

const hood = new T.ExtrudeGeometry(
  new T.Shape()
    .moveTo(0.607, 0.869)
    .lineTo(0.607, 0.942)
    .quadraticCurveTo(0.718, 0.942, 0.718, 0.874)
    .lineTo(0.718, 0.747)
    .lineTo(0.684, 0.747)
    .lineTo(0.684, 0.869),
  { depth: 0.124, curveSegments: 6, bevelSize: 0.002, bevelThickness: 0.003, bevelSegments: 1 },
).translate(0, 0, -0.062)

const fairing = new T.ExtrudeGeometry(
  new T.Shape().moveTo(-0.061, 0).lineTo(0.062, 0).lineTo(0.032, 0.074).lineTo(-0.057, 0.074),
  { depth: 0.111, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 },
).translate(0, 0, -0.0555)

function blueCovers(b: Batch, y: number, z: number, d: number) {
  for (const offset of [0.26, -0.51]) {
    b.block(d * offset, y + 0.945, z, 1, 1, 1, blue, paintedSteel, d > 0 ? 0 : Math.PI, 0, 0, fairing)
    b.block(d * (offset + 0.049), y + 0.982, z, 0.007, 0.048, 0.076, 0xa4e7ff, matteRubber, 0, 0, d * 0.385)
  }
}

function cabinet(b: Batch, y: number, z: number) {
  b.block(0, y, z, 1, 1, 1, silver, steel, 0, 0, 0, housing)
  b.block(0, y + 0.033, z, 1.258, 0.066, 0.296, graphite, paintedSteel)
  b.block(0, y, z, 1, 1, 1, graphite, steel, 0, 0, 0, divider)
  b.block(0, y - 0.007, z, 1.012, 1.014, 0.94, silver, steel, 0, 0, 0, divider)
  for (const d of [-1, 1]) {
    const side = z + d * 0.143
    b.block(0, y + 0.42, side, 1.37, 0.005, 0.004, 0x5f6768, paintedSteel)
    b.block(0, y + 0.244, side, 0.005, 0.349, 0.004, 0x5f6768, paintedSteel)
    b.block(0, y + 0.773, side, 1.304, 0.004, 0.004, 0x5f6768, paintedSteel)
    b.block(0, y + 0.856, side, 0.19, 0.049, 0.005, 0x747979, steel)
    b.block(0, y + 0.852, z + d * 0.147, 0.168, 0.023, 0.005, 0xe9e8e6, steel)
    b.block(d * 0.8, y + 0.583, z, 0.017, 0.293, 0.005, 0xe7f1f6, matteRubber)
    for (const end of [-1, 1]) {
      for (const height of [0.327, 0.804]) {
        b.block(end * 0.465, y + height, side, 0.061, 0.046, 0.007, 0x525d65, paintedSteel)
        b.block(end * 0.465, y + height, z + d * 0.146, 0.038, 0.033, 0.019, 0xffffff, infrared, 0, 0, 0, lens)
      }
      const corner = z + d * 0.124
      b.block(end * 0.587, y + 0.948, corner, 0.074, 0.018, 0.041, graphite, paintedSteel)
      b.block(end * 0.587, y + 0.957, corner, 0.071, 0.039, 0.04,
        end === d ? 0x3c9bff : end > 0 ? 0xffb546 : 0xe7faff, beacon, 0, 0, 0, lens)
    }
  }
}

// The two halves of a case serve different lanes. Facing either way,
// the pad and ticket mouth are on the traveller's right, the exit slot
// at the far end of that same half.
function deck(b: Batch, p: Legends, y: number, z: number, d: number, ic: boolean, wide: boolean, exit: boolean) {
  const yaw = d * Math.PI * 0.5
  const ink = ic ? p.ic : p.mixed
  b.block(0, y, z, 1, 1, 1, 0xffffff, ink.material, yaw, 0, 0, ink.geo)
  b.block(0, y + 0.93, z, 1.246, 0.03, 0.131, ic ? blue : graphite, paintedSteel)
  b.block(-d * 0.2, y + 0.946, z, 0.165, 0.005, 0.123, 0x82afdb, matteRubber)
  b.block(d * 0.509, y + 0.938, z, 0.216, 0.042, 0.134, 0x171a20, paintedSteel, 0, 0, -d * 0.121)
  if (exit) {
    b.block(d * 0.364, y + 0.964, z, 0.131, 0.088, 0.042, graphite, paintedSteel, yaw, flat + 0.51)
    b.block(d * 0.376, y + 0.985, z, 0.118, 0.064, 1, 0xffffff, p.balance, yaw, flat + 0.51, 0, sheet)
  }
  if (wide) {
    b.block(d * 0.166, y + 0.949, z, 0.13, 0.194, 0.03, graphite, paintedSteel, yaw, flat + 0.105)
    b.block(d * 0.168, y + 0.967, z, 0.116, 0.174, 1, 0xffffff, p.access, yaw, flat + 0.105, 0, sheet)
  }
  b.block(d * 0.804, y + 0.587, z, 0.013, 0.226, 0.124, 0x292c30, paintedSteel)
  b.block(0, y, z, 1, 1, 1, ic ? blue : graphite, paintedSteel, d > 0 ? 0 : Math.PI, 0, 0, hood)
  if (!ic) {
    b.block(d * 0.724, y + 0.847, z, 0.011, 0.066, 0.119, 0xffd139, paintedSteel)
    b.block(d * 0.73, y + 0.852, z, 0.004, 0.038, 0.103, 0x9592a8, matteRubber)
    b.block(d * 0.735, y + 0.821, z, 0.034, 0.009, 0.107, 0xffbd12, paintedSteel)
    b.block(-d * 0.442, y + 0.949, z, 0.014, 0.006, 0.089, 0x484e56, matteRubber)
  }
}

function wingProfile() {
  const side = new T.Shape()
  side.moveTo(0, -0.147)
  side.lineTo(0.592, -0.147)
  side.quadraticCurveTo(0.632, -0.147, 0.632, -0.107)
  side.lineTo(0.632, 0.107)
  side.quadraticCurveTo(0.632, 0.147, 0.592, 0.147)
  side.lineTo(0, 0.147)
  side.closePath()
  const geo = new T.ExtrudeGeometry(side, {
    depth: 0.014,
    curveSegments: 4,
    bevelSize: 0.004,
    bevelThickness: 0.003,
    bevelSegments: 1,
  })
  const normal = geo.getAttribute('normal')
  const color = new T.BufferAttribute(new Float32Array(normal.count * 3), 3)
  const black = new T.Color(0x242329),
    edge = new T.Color(0xffc71f)
  for (let i = 0; i < color.count; i++) {
    const c = Math.abs(normal.getZ(i)) > 0.95 ? black : edge
    color.setXYZ(i, c.r, c.g, c.b)
  }
  geo.setAttribute('color', color)
  return geo.translate(0, 0, -0.007).rotateY(-Math.PI / 2)
}
const wing = wingProfile()
// Keep the yellow safety edge in the moving wing's vertex colours.
const rubber = new T.MeshStandardMaterial({
  vertexColors: true, roughness: matteRubber.roughness, normalMap: matteRubber.normalMap,
  roughnessMap: matteRubber.roughnessMap, aoMap: matteRubber.aoMap,
})

function movingWings(parent: T.Object3D, { y, passages: lanes, pierV }: TicketLine) {
  const wings = new T.InstancedMesh(wing, rubber, 4 * lanes.length)
  wings.instanceMatrix.setUsage(T.DynamicDrawUsage)
  wings.boundingSphere = new T.Sphere(new T.Vector3(0, y + 0.6, 0), pierV)
  wings.userData.slideReach = 0.66
  parent.add(wings)
  const last = new Float64Array(lanes.length).fill(-1)
  const matrix = new T.Matrix4()
  const scale = new T.Vector3(1, 1, 1)
  function update(u: number, v: number) {
    let changed = false
    for (let i = 0; i < lanes.length; i++) {
      const lane = lanes[i]
      const lateral = 1 - T.MathUtils.smoothstep(Math.abs(v - lane.v), lane.width / 2 - 0.12, lane.width / 2 + 0.22)
      const open = lateral * (1 - T.MathUtils.smoothstep(Math.abs(u), 1.5, 3.3))
      if (open === last[i]) continue
      changed = true
      last[i] = open
      // Scale the flap in its own frame: even a wider gate folds back
      // along the case, never across a traveller's line of motion.
      scale.z = (lane.width / 2 - 0.178) / 0.632
      let index = 4 * i
      for (const end of [-1, 1]) {
        for (const side of [-1, 1]) {
          const angle = (side < 0 ? Math.PI : 0) + side * end * open * Math.PI * 0.5
          matrix.makeRotationY(angle).scale(scale)
          matrix.setPosition(end * 0.11, y + 0.6, lane.v - side * (lane.width / 2 - 0.148))
          wings.setMatrixAt(index++, matrix)
        }
      }
    }
    if (changed) wings.instanceMatrix.needsUpdate = true
  }
  update(4, 0)
  return update
}

export function jrTurnstiles(b: Batch, gate: TicketLine): (u: number, v: number) => void {
  const root = b.parent.parent ?? b.parent
  const p = printed.get(root) ?? legends()
  printed.set(root, p)
  for (const v of gate.cabinets) cabinet(b, gate.y, v)
  for (const lane of gate.passages) {
    for (const d of [-1, 1]) {
      const z = lane.v - d * (lane.width / 2 - 0.08)
      deck(b, p, gate.y, z, d, lane.ic, lane.wide, d === -gate.sign)
      if (lane.camera) blueCovers(b, gate.y, z, d)
      if (lane.qr) {
        b.block(d * 0.76, gate.y + 0.755, z, 0.108, 0.032, 0.128, 0xd03240, paintedSteel, 0, 0, -d * 0.23)
        b.block(d * 0.764, gate.y + 0.773, z, 0.068, 0.007, 0.085, 0xe7ecff, matteRubber, 0, 0, -d * 0.23)
      }
    }
  }
  return movingWings(b.parent, gate)
}
