import * as T from 'three'
import { Batch, canvas, label, steel } from '../../../core/art.ts'
import type { gates } from '../layout.ts'

const pitch = 1.62
const lanes = Array.from({ length: 8 }, (_, i) => (i - 3.5) * pitch)
const silver = 0xcdd1d1,
  graphite = 0x25282b,
  blue = 0x096cc5
const sheet = new T.PlaneGeometry()

// Keep the eight playable passages in layout.ts, not a count of actual
// installations. JR West's Jan 2026 appendix shows the replacement on the
// public's far right at Umekita and just right of centre on the bridge.
function revisedLane(gate: (typeof gates)[number]) {
  if (gate.name === 'うめきた地下口') return lanes[0] * gate.sign
  if (gate.name === '連絡橋口') return lanes[3] * gate.sign
}

export function jrIcLanes(gate: (typeof gates)[number]): number[] {
  const revised = revisedLane(gate)
  return lanes.filter((z) => {
    if (gate.name === 'エキマルシェ大阪口') return false
    if (gate.name === '南口') return true
    if (gate.name === '中央口') return z !== lanes[0] && z !== lanes[3]
    if (gate.name === '御堂筋口') return z > 0 || Math.abs(z) < 2 * pitch
    return Math.abs(z) < 2 * pitch || z === revised
  })
}

function print(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const map = canvas(w, h, (c) => {
    c.fillStyle = '#11151e'
    c.fillRect(0, 0, w, h)
    draw(c)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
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
  return {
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
    b.block(d * offset, y + 0.945, z, 1, 1, 1, blue, steel, d > 0 ? 0 : Math.PI, 0, 0, fairing)
    b.block(d * (offset + 0.049), y + 0.982, z, 0.007, 0.048, 0.076, 0x172636, steel, 0, 0, d * 0.385)
  }
}

function cabinet(b: Batch, y: number, z: number) {
  b.block(0, y, z, 1, 1, 1, silver, steel, 0, 0, 0, housing)
  b.block(0, y + 0.033, z, 1.258, 0.066, 0.296, graphite)
  b.block(0, y, z, 1, 1, 1, graphite, steel, 0, 0, 0, divider)
  b.block(0, y - 0.007, z, 1.012, 1.014, 0.94, silver, steel, 0, 0, 0, divider)
  for (const d of [-1, 1]) {
    const side = z + d * 0.143
    b.block(0, y + 0.42, side, 1.37, 0.005, 0.004, 0x5f6768)
    b.block(0, y + 0.244, side, 0.005, 0.349, 0.004, 0x5f6768)
    b.block(0, y + 0.773, side, 1.304, 0.004, 0.004, 0x5f6768)
    b.block(0, y + 0.856, side, 0.19, 0.049, 0.005, 0x747979, steel)
    b.block(0, y + 0.852, z + d * 0.147, 0.168, 0.023, 0.005, 0xe9e8e6, steel)
    b.block(d * 0.8, y + 0.583, z, 0.017, 0.293, 0.005, graphite)
  }
}

// The two halves of a case serve different lanes. Facing either way,
// the pad and ticket mouth are on the traveller's right, the exit slot
// at the far end of that same half.
function deck(b: Batch, p: Legends, y: number, z: number, d: number, ic: boolean) {
  const yaw = d * Math.PI * 0.5
  const flat = -Math.PI * 0.5
  b.block(0, y + 0.93, z, 1.246, 0.03, 0.131, ic ? blue : graphite, steel)
  b.block(-d * 0.2, y + 0.946, z, 0.165, 0.005, 0.123, 0x101a25, steel)
  b.block(d * 0.509, y + 0.938, z, 0.216, 0.042, 0.134, 0x171a20, steel, 0, 0, -d * 0.121)
  b.block(d * 0.512, y + 0.961, z, 0.125, 0.166, 1, 0xffffff, p.pad, yaw, flat + 0.121, 0, sheet)
  b.block(d * 0.804, y + 0.587, z, 0.013, 0.226, 0.124, 0x292c30)
  b.wall(d * 0.812, y + 0.587, z, 0.116, 0.214, yaw, ic ? p.ic : p.arrow)
  b.block(0, y, z, 1, 1, 1, ic ? blue : graphite, steel, d > 0 ? 0 : Math.PI, 0, 0, hood)
  if (ic) {
    b.wall(d * 0.722, y + 0.809, z, 0.122, 0.118, yaw, p.blueNose)
  } else {
    b.wall(d * 0.722, y + 0.795, z, 0.083, 0.026, yaw, p.ticket)
    b.block(d * 0.724, y + 0.847, z, 0.011, 0.066, 0.119, 0xffd139)
    b.block(d * 0.73, y + 0.852, z, 0.004, 0.038, 0.103, 0x14141a)
    b.block(d * 0.735, y + 0.821, z, 0.034, 0.009, 0.107, 0xffbd12)
    b.block(-d * 0.428, y + 0.947, z, 0.12, 0.156, 1, 0xffffff, p.outlet, yaw, flat, 0, sheet)
    b.block(-d * 0.442, y + 0.949, z, 0.014, 0.006, 0.089, 0x050608)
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
const rubber = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 })

function movingWings(parent: T.Object3D, y: number) {
  const wings = new T.InstancedMesh(wing, rubber, 4 * lanes.length)
  wings.instanceMatrix.setUsage(T.DynamicDrawUsage)
  wings.boundingSphere = new T.Sphere(new T.Vector3(0, y + 0.6, 0), 4 * pitch)
  wings.userData.slideReach = 0.66
  parent.add(wings)
  const last = new Float64Array(lanes.length).fill(-1)
  const matrix = new T.Matrix4()
  function update(u: number, v: number) {
    let changed = false
    for (let i = 0; i < lanes.length; i++) {
      const distance = Math.hypot(u, (v - lanes[i]) * 1.4)
      const open = 1 - T.MathUtils.smoothstep(distance, 1.5, 3.3)
      if (open === last[i]) continue
      changed = true
      last[i] = open
      // The mesh origin is the hinge. Both end pairs fold against the
      // side panels without stretching the black faces or their yellow rims.
      let index = 4 * i
      for (const end of [-1, 1]) {
        for (const side of [-1, 1]) {
          const angle = (side < 0 ? Math.PI : 0) + side * end * open * Math.PI * 0.5
          matrix.makeRotationY(angle)
          matrix.setPosition(end * 0.153, y + 0.6, lanes[i] - side * (pitch / 2 - 0.148))
          wings.setMatrixAt(index++, matrix)
        }
      }
    }
    if (changed) wings.instanceMatrix.needsUpdate = true
  }
  update(4, 0)
  return update
}

export function jrTurnstiles(b: Batch, gate: (typeof gates)[number]): (u: number, v: number) => void {
  const root = b.parent.parent ?? b.parent
  const p = printed.get(root) ?? legends()
  printed.set(root, p)
  for (let i = -4; i <= 4; i++) cabinet(b, gate.y, i * pitch)
  const revised = revisedLane(gate)
  const ic = jrIcLanes(gate)
  for (const lane of lanes) {
    for (const d of [-1, 1]) {
      const z = lane - d * (pitch / 2 - 0.08)
      deck(b, p, gate.y, z, d, ic.includes(lane))
      if (lane === revised) blueCovers(b, gate.y, z, d)
      // Representative red QR reader on Central's mixed side.
      if (gate.name === '中央口' && lane === lanes[0]) {
        b.block(d * 0.76, gate.y + 0.755, z, 0.108, 0.032, 0.128, 0xd03240, steel, 0, 0, -d * 0.23)
        b.block(d * 0.764, gate.y + 0.773, z, 0.068, 0.007, 0.085, 0x252733, steel, 0, 0, -d * 0.23)
      }
    }
  }
  return movingWings(b.parent, gate.y)
}
