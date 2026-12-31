import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glow,
  label,
  random,
  rod16,
  solid,
  steel,
  warm,
} from '../../../core/art.ts'
import { clocks } from '../layout.ts'
import { carillonClock } from '../districts/north/carillonLayout.ts'
import { sunDial } from '../districts/south/sunLayout.ts'
import { stoneClock, roseClock } from '../districts/north/northRoofLayout.ts'
import { waterCurtain } from './waterCurtain.ts'
import { localMinutes } from '../rail/rail.ts'
import { lightClock } from './atrium.ts'
import { lightFlares, type Flare } from './jrOptics.ts'

const tau = 2 * Math.PI
const aluminum = 0xc9ced0
const drum = new T.CylinderGeometry(1, 1, 1, 64)
const bezel = new T.TorusGeometry(1, 0.021, 10, 36)
// Turned section, with a sloping outer shoulder and a recessed dial seat.
const shoulder = new T.LatheGeometry([
  [1.134, -0.047], [1.145, -0.023], [1.145, 0.011], [1.098, 0.057],
  [1.052, 0.057], [1.024, 0.034], [0.992, 0.034], [0.992, -0.004],
].map(([x, y]) => new T.Vector2(x, y)), 64).rotateX(Math.PI / 2)
const disk = new T.CircleGeometry(1, 80)
const plinth = new T.CylinderGeometry(1, 1, 1, 8)
const base = new T.CylinderGeometry(0.35, 1, 1, 8)
const chamfer = new T.CylinderGeometry(0.93, 1, 1, 8)
const pointer = new T.Shape()
pointer.moveTo(0, 1)
for (const [x, y] of [
  [-0.045, 0.72],
  [-0.025, -0.15],
  [0, -0.2],
  [0.025, -0.15],
  [0.045, 0.72],
])
  pointer.lineTo(x, y)
const hand = new T.ExtrudeGeometry(pointer, { depth: 0.01, bevelEnabled: false })
const lightHand = new T.BoxGeometry(0.078, 1.21, 0.049).translate(0, 0.395, 0)
const ink = new T.MeshBasicMaterial({ color: 0x141b28 })
const opal = new T.MeshBasicMaterial({ color: new T.Color(2.3, 2.24, 2.12), toneMapped: false })

function dial(foil: boolean) {
  const map = canvas(1024, 1024, (c) => {
    c.translate(512, 512)
    const field = c.createRadialGradient(-48, -78, 50, 0, 0, 512)
    field.addColorStop(0, foil ? '#fffefb' : '#fffffc')
    field.addColorStop(0.91, foil ? '#f3efff' : '#fff9df')
    field.addColorStop(1, foil ? '#bca993' : '#dcc59a')
    c.fillStyle = field
    c.fillRect(-512, -512, 1024, 1024)
    c.fillStyle = foil ? '#212344' : '#181c2c'
    c.font = 'bold 226px Georgia,serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const hour of ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
      c.save()
      c.scale(0.43, 1)
      c.fillText(hour, 0, -356)
      c.restore()
      c.rotate(tau / 12)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

type Hands = { minute: T.Mesh; hour: T.Mesh }

// The thin trim follows the dial radius, not the thickness of the housing.
// Keep the drums, posts and bells in the shadow pass.
function finishClocks(b: Batch, distance?: number) {
  const first = b.parent.children.length
  b.finish(distance)
  for (const mesh of b.parent.children.slice(first)) {
    if (mesh instanceof T.InstancedMesh && mesh.geometry === bezel) mesh.castShadow = false
  }
}

// All faces are built looking along local +Z. The individual hand pivots turn
// about that axis, including on the reverse face, rather than mirroring a dial.
function pointers(
  b: Batch,
  hands: Hands[],
  name: string,
  x: number,
  y: number,
  z: number,
  yaw: number,
  r: number,
  pivot?: number,
) {
  const group = new T.Group()
  group.position.set(x, y, z)
  group.rotation.y = yaw
  // On the turned faces the origin is the proudest dial surface. Only
  // scale the plan of the hands: a smaller face still needs 20 mm of air.
  const machined = pivot !== undefined
  group.scale.set(r, r, machined ? 1 : r)
  const light = name === 'Light'
  const mount = (key: string, w: number, h: number, d: number) => {
    const m = new T.Mesh(light ? lightHand : hand, light || name.startsWith('Rose') ? opal : ink)
    m.name = name + ' ' + key
    m.castShadow = false
    m.position.z = d
    m.scale.set(w, h, 1)
    group.add(m)
    return m
  }
  hands.push({
    hour: mount('hour', 1.24, light ? 0.68 : 0.56, machined ? 0.02 : 0.035),
    minute: mount('minute', light ? 1 : 0.78, 0.89, machined ? 0.05 : light ? 0.096 : 0.055),
  })
  if (machined) {
    const u = Math.sin(yaw), v = Math.cos(yaw)
    b.block(x + u * 0.031, y, z + v * 0.031, r * 0.12, 0.081, r * 0.12, 0xffffff, ink, yaw, Math.PI / 2, 0, rod16)
    b.block(x + u * 0.074, y, z + v * 0.074, r * 0.077, 0.015, r * 0.077, pivot, glow, yaw, Math.PI / 2, 0, rod16)
    b.block(x + u * 0.084, y, z + v * 0.084, r * 0.02, r * 0.02, 1, 0xffffff, ink, yaw, 0, 0, disk)
  }
  b.parent.add(group)
}

function light(b: Batch, hands: Hands[]) {
  const { x, y, z } = lightClock
  const r = 1.04
  // Only the axle touches the bridge. Two slim straps carry the open rim,
  // leaving the joints in the silver fascia visible between all twelve ticks.
  b.block(x, y, z + 0.294, 0.248, 0.246, 0.248, 0x514842, steel, 0, Math.PI / 2, 0, drum)
  b.block(x, y, z + 0.132, 0.238, 0.094, 0.238, 0xd4c8bc, steel, 0, Math.PI / 2, 0, drum)
  b.block(x, y, z + 0.075, 0.182, 0.026, 0.182, 0x70635c, steel, 0, Math.PI / 2, 0, drum)
  b.pipe(x, y, z + 0.37, x, y, z - 0.104, 0.089, 0x5d5b57, steel)
  b.block(x, y, z + 0.016, 2 * r, 0.036, 0.057, 0x4a4141, steel)
  b.block(x, y, z + 0.016, 0.036, 2 * r, 0.057, 0x4a4141, steel)
  b.block(x, y, z, r, r, 1.63, aluminum, steel, 0, 0, 0, bezel)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      X = x + r * Math.sin(a),
      Y = y + r * Math.cos(a)
    b.block(X, Y, z - 0.028, 0.123, 0.434, 0.067, 0x716a66, steel, 0, 0, -a)
    b.block(X, Y, z - 0.069, 0.097, 0.404, 0.023, 0xfff7e9, glow, 0, 0, -a)
  }
  pointers(b, hands, 'Light', x, y, z - 0.028, Math.PI, r)
  b.block(x, y, z - 0.16, 0.072, 0.072, 1, aluminum, steel, Math.PI, 0, 0, disk)
}

function face(
  b: Batch,
  hands: Hands[],
  name: string,
  plate: T.Material,
  x: number,
  y: number,
  z: number,
  yaw: number,
  r: number,
  finish: number,
  emblem = false,
) {
  const u = Math.sin(yaw),
    v = Math.cos(yaw)
  const layer = (
    depth: number,
    radius: number,
    d: number,
    color: number,
    m: T.Material,
    geo: T.BufferGeometry,
  ) => {
    b.block(x + u * depth * r, y, z + v * depth * r, radius * r, radius * r, d * r, color, m, yaw, 0, 0, geo)
  }
  b.block(
    x - u * 0.14 * r,
    y,
    z - v * 0.14 * r,
    1.135 * r,
    0.28 * r,
    1.135 * r,
    finish,
    steel,
    yaw,
    Math.PI / 2,
    0,
    drum,
  )
  layer(0.01, 1, 1, emblem ? finish : 0xffffff, plate, disk)
  layer(0, 1, 1, finish, steel, shoulder)
  layer(0.043, 1.116, 1.1, finish, steel, bezel)
  layer(0.057, 1.072, 0.64, name === 'Silver' ? 0x979aae : 0xb18438, glow, bezel)
  layer(0.041, 1.012, 1.15, finish, steel, bezel)
  if (emblem) return
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12
    const offset = Math.sin(a) * 1.072 * r
    const diameter = r * (i % 3 ? 0.044 : 0.067)
    b.block(x + v * offset + u * r * 0.072, y + Math.cos(a) * 1.072 * r, z - u * offset + v * r * 0.072,
      diameter, r * 0.043, diameter, finish, steel, yaw, Math.PI / 2, 0, rod16)
  }
  pointers(b, hands, name, x + 0.01 * r * u, y, z + 0.01 * r * v, yaw, r, finish)
}

function toki(b: Batch, hands: Hands[]) {
  const flares: Flare[] = []
  const plate = dial(true)
  const emblem = new T.MeshBasicMaterial({
    map: canvas(512, 512, (c) => {
      const foil = c.createLinearGradient(0, 0, 470, 512)
      for (const [i, color] of ['#afaca7', '#faf8f2', '#d8d6d5', '#fffefa'].entries())
        foil.addColorStop(i / 3, color)
      c.fillStyle = foil
      c.fillRect(0, 0, 512, 512)
      c.beginPath()
      c.arc(256, 146, 53, 0, tau)
      c.lineWidth = 14
      c.strokeStyle = '#2f2b2e'
      c.stroke()
      for (const [i, line] of ['O S A K A', 'S T A T I O N', 'C I T Y'].entries())
        label(c, line, 256, 260 + i * 57, 38, '#241e24', 600, 'center', 216)
    }),
    toneMapped: false,
  })
  emblem.name = 'Station City medallion'
  const title = new T.MeshBasicMaterial({
    map: canvas(1024, 128, (c) => {
      for (const x of [256, 768]) label(c, '時空の広場', x, 64, 88, '#fff', 500, 'center', 331)
    }),
    alphaTest: 0.29,
  })
  const scroll = new T.CylinderGeometry(0.78, 0.78, 0.325, 40, 1, true)
  // The foil contractor gives heights 9 / 7.6 m and dial diameters 1.6 / 1.4 m.
  for (const { x, z, gold } of clocks) {
    const trim = gold ? 0xffcf63 : 0xe1e7f3
    const accent = gold ? 0xcd8d27 : 0xb7cad7
    const r = gold ? 0.8 : 0.7,
      top = 18 + (gold ? 9 : 7.6),
      center = top - r * 2.07
    contact(b, x, 18, z, gold ? 4.3 : 5.9, gold ? 4.3 : 5.9)
    const ring = (y: number, radius: number, h: number, color: number, m: T.Material = steel) =>
      b.block(x, y, z, radius, h, radius, color, m, Math.PI / 8, 0, 0, y < 22 ? plinth : drum)
    const foot = gold ? 0x202126 : 0x66402e
    if (!gold) {
      // 2026 Nomura renovation: multi-tiered octagonal horizontal-slatted cedar seating pedestal
      // with warm under-lip step accent LEDs and vertical cedar-clad lower mast (nomura_2026_02/04/05/06).
      const cedar = [0xc78449, 0xd49358, 0xb8753e, 0xce8c51]
      const groove = 0x4b2e1b
      const underLed = 0xffd082
      const slatRing = (yCenter: number, rad: number, h: number, c: number) =>
        b.block(x, yCenter, z, rad, h, rad, c, solid, Math.PI / 8, 0, 0, plinth)
      // Recessed bronze toe-kick & warm ambient floor-wash LED ring
      ring(18.045, 1.8, 0.09, 0x3b2c22, steel)
      ring(18.082, 1.84, 0.022, underLed, glow)
      // Tier 1: Outer low cedar seating bench (y = 18.09..18.48, radius 1.94 m)
      for (let k = 0; k < 5; k++) {
        const ySlat = 18.12 + k * 0.068
        slatRing(ySlat, 1.94, 0.052, cedar[k % 4])
        if (k < 4) slatRing(ySlat + 0.034, 1.905, 0.016, groove)
      }
      // Mitered overhanging cedar seat cap
      slatRing(18.458, 1.975, 0.048, 0xd8995e)
      b.block(x, 18.426, z, 1.962, 0.023, 1.962, accent, steel, Math.PI / 8, Math.PI, 0, chamfer)
      // Tier 2: Stepped horizontal-slatted backrest terrace (y = 18.48..19.08, radius 1.54 -> 1.38 m)
      ring(18.492, 1.505, 0.024, underLed, glow)
      for (let k = 0; k < 7; k++) {
        const t = k / 6
        const ySlat = 18.532 + k * 0.074
        const rad = 1.54 - t * 0.16
        slatRing(ySlat, rad, 0.056, cedar[(k + 1) % 4])
        if (k < 6) slatRing(ySlat + 0.037, rad - 0.032, 0.018, groove)
      }
      slatRing(19.055, 1.44, 0.046, 0xd8995e)
      b.block(x, 19.019, z, 1.423, 0.041, 1.423, 0x675043, steel, Math.PI / 8, Math.PI, 0, chamfer)
      // Tier 3: Upper octagonal cedar podium (y = 19.08..19.74, radius 1.18 -> 1.06 m)
      ring(19.092, 1.15, 0.024, underLed, glow)
      for (let k = 0; k < 7; k++) {
        const t = k / 6
        const ySlat = 19.132 + k * 0.08
        const rad = 1.18 - t * 0.12
        slatRing(ySlat, rad, 0.062, cedar[(k + 2) % 4])
        if (k < 6) slatRing(ySlat + 0.04, rad - 0.03, 0.018, groove)
      }
      slatRing(19.72, 1.13, 0.052, 0xd8995e)
      b.block(x, 19.67, z, 1.116, 0.061, 1.116, accent, steel, Math.PI / 8, Math.PI, 0, chamfer)
      // Cedar-clad lower clock column transitioning up to the silver "時空の広場" scroll
      ring(19.8, 0.42, 0.11, 0x563925, steel)
      slatRing(20.6, 0.285, 1.56, 0xbe7b43)
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8 + Math.PI / 8
        b.block(x + Math.sin(a) * 0.285, 20.6, z + Math.cos(a) * 0.285, 0.026, 1.54, 0.026, 0xcad0d8, steel, a)
      }
      ring(21.41, 0.31, 0.075, trim, steel)
      ring(21.56, 0.189, 1.36, 0x765038, solid)
    } else {
      ring(18.081, 1.17, 0.162, foot)
      ring(18.19, 1.21, 0.056, 0x454447)
      b.block(x, 18.237, z, 1.164, 0.047, 1.164, accent, steel, Math.PI / 8, 0, 0, chamfer)
      ring(18.253, 0.93, 0.074, foot)
      ring(18.401, 0.84, 0.266, 0x36343b)
      ring(18.565, 0.851, 0.068, foot)
      b.block(x, 18.73, z, 0.76, 0.32, 0.76, foot, steel, Math.PI / 8, 0, 0, base)
      ring(18.93, 0.33, 0.14, 0x424044)
      b.block(x, 19.006, z, 0.324, 0.05, 0.324, trim, steel, Math.PI / 8, 0, 0, chamfer)
      ring(19.91, 0.213, 2.07, foot, solid)
      ring(21.56, 0.189, 1.36, foot, solid)
    }
    b.block(x, 21.583, z, 1, 1, 1, trim, title, Math.PI / 2, 0, 0, scroll)
    b.block(x, 21.458, z, 0.782, 0.782, 1, trim, steel, 0, Math.PI / 2, 0, bezel)
    for (const a of [0, Math.PI / 2]) b.block(x, 21.458, z, 1.56, 0.029, 0.037, trim, steel, a)
    for (const y of gold ? [19.05, 20.82, 22.2] : [20.82, 22.2]) {
      ring(y, gold ? 0.246 : 0.312, 0.068, trim)
      ring(y - 0.068, gold ? 0.228 : 0.295, 0.042, accent)
    }
    ring((22.18 + center) / 2, 0.131, center - 22.12, trim)
    ring(center, 0.163, r * 1.96, accent)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        u = Math.sin(a),
        v = Math.cos(a)
      const side = i % 2 === 1
      const radius = r * 1.39
      face(
        b,
        hands,
        gold ? 'Gold' : 'Silver',
        side ? emblem : plate,
        x + u * radius,
        center,
        z + v * radius,
        a,
        r,
        trim,
        side,
      )
      b.pipe(x, center, z, x + u * r * 1.17, center, z + v * r * 1.17, 0.36, accent, steel, false, true)
      for (const q of [-1, 1])
        b.pipe(
          x,
          center + q * 0.16,
          z,
          x + u * r * 1.15,
          center + q * 0.54,
          z + v * r * 1.15,
          0.097,
          trim,
          steel,
        )
    }
    ring(top - 0.62, 0.072, 0.68, trim)
    ring(top - 0.39, 0.191, 0.073, accent)
    b.dot(x, top - 0.23, z, 0.46, 0.46, 0.46, 0xffedca, glow)
    flares.push([x, top - 0.21, z, 3, 3, 0xffd697])
  }
  lightFlares(b.parent, 'Toki clock flares', flares)
}

function carillonBells(b: Batch) {
  const bell = new T.LatheGeometry(
    [
      [0.024, 0],
      [0.12, -0.02],
      [0.151, -0.062],
      [0.188, -0.26],
      [0.22, -0.325],
      [0.27, -0.36],
      [0.268, -0.387],
      [0.228, -0.38],
      [0.109, -0.09],
      [0, -0.067],
    ]
      .reverse()
      .map(([r, y]) => new T.Vector2(r, y)),
    32,
  )
  const hang = (x: number, y: number, z: number, diameter: number) => {
    const scale = diameter / 0.54
    const lip = y - 0.2 - 0.38 * scale
    b.block(x, y, z, 0.136, 0.41, 0.136, aluminum, steel)
    b.pipe(x, y - 0.19, z, x, lip, z, 0.032, dark, steel)
    b.block(x, y - 0.2, z, scale, scale, scale, 0xc19b66, steel, 0, 0, 0, bell)
    b.dot(x, lip + 0.022, z, 0.075, 0.075, 0.075, 0x71513a, steel)
  }
  // Two axial bells, with eleven smaller ones on overlapping square-section
  // cantilevers. Each pair gives the offset along an arm and the mouth diameter.
  hang(0, 7.43, 0, 0.48)
  hang(0, 4.79, 0, 0.5)
  b.block(0, 4.79, 0, 0.152, 0.15, 1.08, aluminum, steel)
  const arm = (side: number, h: number, lo: number, hi: number, ...bells: [number, number][]) => {
    const yaw = (side * tau) / 4
    const u = Math.sin(yaw),
      v = Math.cos(yaw)
    const X = (t: number) => 0.61 * u + t * v
    const Z = (t: number) => 0.61 * v - t * u
    const mid = (lo + hi) / 2
    b.block(X(mid), h, Z(mid), hi - lo, 0.14, 0.138, aluminum, steel, yaw)
    for (const [t, diameter] of bells) {
      b.block(X(t), h, Z(t), 0.133, 0.135, 0.41, aluminum, steel, yaw)
      hang(X(t), h, Z(t), diameter)
    }
  }
  arm(0, 7.1, -0.91, 0.65, [0, 0.3])
  arm(1, 6.96, -0.65, 1.39, [1.16, 0.4])
  arm(2, 6.82, -1.39, 0.65, [-1.16, 0.34])
  arm(3, 6.26, -0.65, 1.39, [0, 0.32], [1.16, 0.41])
  arm(0, 6.12, -1.39, 0.65, [-1.16, 0.35], [0, 0.42])
  arm(1, 5.98, -0.65, 1.39, [0, 0.33], [1.16, 0.39])
  arm(2, 5.84, -1.39, 0.65, [-1.16, 0.31])
  arm(3, 5.23, -0.65, 1.39, [1.16, 0.29])
}

function carillonVane(b: Batch, yaw: number) {
  // Geographic north expressed in the tower frame (tools/osm.py).
  const north = Math.atan2(0.523, -0.853) - yaw
  const iron = 0x393b42
  b.pipe(0, 8.59, 0, 0, 9.18, 0, 0.034, iron, steel)
  // N, E, S, W in bent wire. The east arm doubles as the middle bar of E.
  const marks = [
    [
      [44, -6],
      [44, 6],
      [53, -6],
      [53, 6],
    ],
    [
      [44, 6],
      [53, 6],
      [53, -6],
      [44, -6],
    ],
    [
      [44, 6],
      [53, 6],
      [53, 0],
      [44, 0],
      [44, -6],
      [53, -6],
    ],
    [
      [43, 6],
      [46, -6],
      [49, 2],
      [52, -6],
      [55, 6],
    ],
  ]
  for (const [i, points] of marks.entries()) {
    const a = north - (i * tau) / 4
    const u = Math.sin(a) / 100,
      v = Math.cos(a) / 100
    const length = i === 1 ? 53 : 45
    b.pipe(0, 8.78, 0, length * u, 8.78, length * v, 0.015, iron, steel)
    for (let j = 1; j < points.length; j++) {
      const [r, h] = points[j - 1],
        [R, H] = points[j]
      b.pipe(r * u, 8.78 + h / 100, r * v, R * u, 8.78 + H / 100, R * v, 0.013, iron, steel)
    }
  }
  b.block(0, 9, 0, 0.75, 0.022, 0.024, iron, steel)
  b.block(0.38, 9, 0, 0.056, 0.158, 0.015, iron, steel, 0, 0, -Math.PI / 2, new T.ConeGeometry(1, 1, 3))
  for (const s of [-1, 1]) b.block(-0.3, 9 + s * 0.029, 0, 0.188, 0.05, 0.017, iron, steel, 0, 0, -s * 0.28)
  const crest = new T.Shape()
  crest.moveTo(-0.25, 0.02)
  crest.bezierCurveTo(-0.29, 0.25, -0.17, 0.29, -0.07, 0.22)
  crest.bezierCurveTo(0.055, 0.16, 0.012, 0.37, 0.1, 0.4)
  for (const [x, y] of [
    [0.075, 0.47],
    [0.122, 0.44],
    [0.137, 0.49],
    [0.16, 0.44],
    [0.195, 0.473],
    [0.179, 0.4],
    [0.239, 0.366],
    [0.18, 0.356],
  ])
    crest.lineTo(x, y)
  crest.bezierCurveTo(0.2, 0.15, 0.07, 0.026, -0.079, 0.129)
  crest.bezierCurveTo(-0.176, 0.231, -0.2, 0.126, -0.25, 0.02)
  const vane = new T.ExtrudeGeometry(crest, { depth: 0.021, bevelEnabled: false, curveSegments: 6 })
  b.block(0, 9.07, -0.011, 1, 1, 1, 0xeaba62, steel, 0, 0, 0, vane)
}

function carillon(scene: T.Scene, hands: Hands[]) {
  // The 1:200 plaza plan shows the tower turned 45 degrees to the deck.
  const tower = new T.Group()
  tower.name = 'Carillon tower'
  tower.position.copy(carillonClock)
  tower.rotation.y = carillonClock.yaw
  scene.add(tower)
  const b = new Batch(tower)
  const width = carillonClock.seatWidth
  contact(b, 0, 0, 0, width, width)
  b.block(0, 0.04, 0, 1.55, 0.08, 1.55, aluminum, steel)
  for (const h of [0.15, 0.3]) b.block(0, h, 0, 1.54, 0.143, 1.54, 0x816958)
  b.block(0, 0.383, 0, width - 0.02, 0.03, width - 0.02, 0x493d33)
  const coping = new T.CylinderGeometry(0.66, Math.SQRT1_2, 1, 4)
  b.block(0, 0.351, 0, width - 0.045, 0.05, width - 0.045, aluminum, steel, Math.PI / 4, Math.PI, 0, coping)
  const wood = [0xc5ac91, 0xd6baa1, 0xcdb496, 0xbfa78f]
  for (let i = 0; i < 16; i++)
    b.block(
      0,
      0.42,
      ((i - 7.5) * (width - 0.006)) / 16,
      width,
      0.052,
      (width - 0.006) / 16 - 0.004,
      wood[i % 4],
    )
  b.block(0, 1, 0, 1.17, 1.15, 1.17, 0x4d463e)
  for (let i = 0; i < 10; i++) {
    const w = 1.427 - i * 0.025
    b.block(0, 0.5 + i * 0.115, 0, w, 0.108, w, wood[i % 4])
  }
  b.block(0, 1.62, 0, 1.224, 0.075, 1.224, 0x846d54, steel, Math.PI / 4, 0, 0, coping)
  b.block(0, 1.666, 0, 1.164, 0.034, 1.164, aluminum, steel)

  // Warm uplight fades up the four posts, without a plaza-wide point light.
  const posts = new T.MeshStandardMaterial({
    roughness: 0.31,
    metalness: 0.51,
    emissive: 0xffd6a6,
    emissiveMap: canvas(16, 128, (c) => {
      const g = c.createLinearGradient(0, 128, 0, 0)
      g.addColorStop(0, '#907e73')
      g.addColorStop(0.052, '#fffaee')
      g.addColorStop(0.17, '#493d35')
      g.addColorStop(0.36, '#000')
      c.fillStyle = g
      c.fillRect(0, 0, 16, 128)
    }),
  })
  const plate = dial(false)
  b.block(0, 8.05, 0, 1.133, 1.167, 1.133, 0xb8bdc4, steel)
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4
    const u = Math.sin(a),
      v = Math.cos(a)
    b.block((u + v) * 0.5, 5.1, (v - u) * 0.5, 0.152, 7.07, 0.152, aluminum, posts)
    b.block(0.5 * u, 4.79, 0.5 * v, 1, 0.16, 0.15, aluminum, steel, a)
    b.block(0.57 * u, 8.05, 0.57 * v, 0.841, 0.84, 0.016, 0xdad9d5, solid, a)
    face(b, hands, 'Carillon', plate, 0.673 * u, 8.05, 0.673 * v, a, 0.364, 0xd69f49)
  }
  carillonBells(b)
  carillonVane(b, tower.rotation.y)
  finishClocks(b)
}

function terraceClocks(b: Batch, hands: Hands[]) {
  const rng = random(64835)
  const granite = new T.MeshStandardMaterial({
    roughness: 0.88,
    map: canvas(512, 512, (c) => {
      c.fillStyle = '#d5cfc1'
      c.fillRect(0, 0, 512, 512)
      for (let j = 0; j < 49266; j++) {
        c.fillStyle = rng() > 0.45 ? 'rgba(84,82,72,.5)' : 'rgba(255,253,249,.49)'
        c.fillRect(rng() * 512, rng() * 512, 1 + rng() * 3, rng() * 2.61 + 0.73)
      }
    }),
  })
  const { x, z } = stoneClock
  b.block(x, 40.187, z, 0.718, 2.095, 0.718, 0xf1e9df, granite)
  for (const [yaw, name] of [
    [0, 'Stone'],
    [-Math.PI / 2, 'Stone west'],
  ] as const) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    b.block(x + 0.364 * dx, 40.797, z + 0.364 * dz, 0.534, 0.538, 0.037, 0x473d33, steel, yaw)
    b.block(x + 0.386 * dx, 40.797, z + 0.386 * dz, 0.476, 0.476, 0.016, 0xfff1c7, glow, yaw)
    pointers(b, hands, name, x + 0.397 * dx, 40.797, z + 0.397 * dz, yaw, 0.226)
    b.block(x + 0.42 * dx, 40.797, z + 0.42 * dz, 0.03, 0.029, 0.02, 0x1f1c16, steel, yaw)
    b.block(x + 0.424 * dx, 40.394, z + 0.424 * dz, 0.07, 0.113, 0.171, aluminum, steel, yaw, 0.34)
  }
  const { x: X, z: Z } = roseClock
  const y = 47.34
  b.block(X, 46.647, Z, 1.364, 3.337, 0.718, 0xbebda8, granite)
  b.block(X, 48.26, Z, 1.429, 0.122, 0.817, 0xc6c3b9, steel)
  for (const d of [-1, 1]) {
    const yaw = d === 1 ? 0 : Math.PI
    b.block(X, y, Z + 0.391 * d, 0.536, 0.153, 0.536, 0xb19a6c, steel, 0, Math.PI / 2, 0, drum)
    b.block(X, y, Z + 0.47 * d, 0.491, 0.491, 1, 0x116062, solid, yaw, 0, 0, disk)
    b.block(X, y, Z + 0.471 * d, 0.498, 0.498, 0.521, 0xcfbd91, steel, yaw, 0, 0, bezel)
    for (let j = 0; j < 60; j++) {
      const angle = (-tau * j) / 60
      const R = j % 5 ? 0.454 : 0.432
      b.block(
        X - R * Math.sin(angle),
        y + R * Math.cos(angle),
        Z + 0.479 * d,
        j % 5 ? 0.006 : 0.017,
        j % 5 ? 0.027 : 0.079,
        0.008,
        warm,
        glow,
        0,
        0,
        angle,
      )
    }
    pointers(b, hands, d === 1 ? 'Rose reverse' : 'Rose', X, y, Z + 0.485 * d, yaw, 0.46)
  }
}
// Thin, folded metal blades project off the west face of the patio wall.
// The face is not mirrored: +Z of the hands points towards the lower deck.
function sunClock(b: Batch, hands: Hands[]) {
  const { x, y, z } = sunDial
  const yaw = -Math.PI / 2,
    r = 0.674
  const gilded = new T.MeshStandardMaterial({ roughness: 0.26, metalness: 0.59, emissive: 0x764100 })
  const blade = new T.ConeGeometry(1, 1, 4)
  const rim = 0xe9bf69
  b.block(x + 0.126, y, z, 0.644, 0.24, 0.644, 0x825320, gilded, yaw, Math.PI / 2, 0, drum)
  b.block(x + 0.021, y, z, 0.621, 0.621, 0.621, rim, gilded, yaw, 0, 0, shoulder)
  for (let j = 0; j < 60; j++) {
    const angle = (j * tau) / 60
    const d = Math.cos(angle),
      v = Math.sin(angle)
    const length = j % 5 === 0 ? 0.928 : j % 2 ? 0.318 : 0.483
    const span = r + length / 2 - 0.04
    const gold = j % 5 === 0 ? 0xffdc77 : j % 2 ? 0xc7852c : 0xffb145
    b.block(x + 0.051, y + span * d, z + span * v, 0.089, length, 0.113, gold, gilded, yaw, 0, -angle, blade)
    if (j % 5 === 0)
      b.dot(
        x + 0.052,
        y + (r + length - 0.048) * d,
        z + (r + length - 0.048) * v,
        0.056,
        0.056,
        0.056,
        rim,
        gilded,
      )
  }
  b.block(
    x,
    y,
    z,
    r,
    r,
    1,
    0xffdf9b,
    new T.MeshStandardMaterial({ emissive: 0xb59050, metalness: 0.41 }),
    yaw,
    0,
    0,
    disk,
  )
  for (const radius of [r, 0.402])
    b.block(x - 0.009, y, z, radius, radius, 0.637, 0xb68746, gilded, yaw, 0, 0, bezel)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    b.block(
      x - 0.019,
      y + 0.593 * Math.cos(a),
      z + 0.593 * Math.sin(a),
      0.025,
      0.131,
      0.019,
      0x423421,
      steel,
      yaw,
      0,
      -a,
    )
  }
  pointers(b, hands, 'Sun', x - 0.029, y, z, yaw, r, rim)
}

// December 2026: warm festival lights around the gold clock. Both
// sections stay inside the existing base and clear of the scroll and dial.
function goldLights(b: Batch) {
  const { x, z } = clocks.find((c) => c.gold)!
  const bulbs = new T.MeshBasicMaterial({ name: 'Toki gold lights', toneMapped: false })
  bulbs.userData.reactive = 0.8
  const led = new T.IcosahedronGeometry(0.5)
  const rng = random(1215)
  for (const [bottom, top, foot, tip] of [
    [18.34, 21.248, 1.316, 0.369],
    [21.912, 24.23, 0.559, 0.192],
  ]) {
    const n = bottom < 20 ? 24 : 16
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n
      const dx = Math.sin(a),
        dz = Math.cos(a)
      b.pipe(x + dx * foot, bottom, z + dz * foot, x + dx * tip, top, z + dz * tip, 0.013, 0x74502a, steel)
      for (let j = 0; j < 20; j++) {
        const t = (j + rng() * 0.72) / 20,
          r = foot + (tip - foot) * t
        const size = 0.039 + rng() * 0.034
        b.block(
          x + dx * r,
          bottom + (top - bottom) * t,
          z + dz * r,
          size,
          size,
          size,
          j % 3 ? 0xffd582 : 0xfff3cf,
          bulbs,
          a,
          0,
          0,
          led,
        )
      }
    }
    for (const [y, r] of [
      [bottom, foot],
      [top, tip],
    ]) {
      for (let k = 0; k < n; k++) {
        const a = (k * tau) / n,
          u = ((k + 1) * tau) / n
        b.pipe(
          x + r * Math.sin(a),
          y,
          z + r * Math.cos(a),
          x + r * Math.sin(u),
          y,
          z + r * Math.cos(u),
          0.03,
          0x936a3b,
          steel,
        )
      }
      for (let k = 0; k < 4; k++) {
        const a = (k * tau) / 4
        b.pipe(x, y, z, x + r * Math.sin(a), y, z + r * Math.cos(a), 0.024, 0x81663f, steel)
      }
    }
  }
  return bulbs
}

export function clockwork(scene: T.Scene) {
  const b = new Batch(scene),
    hands: Hands[] = []
  light(b, hands)
  finishClocks(b)
  toki(b, hands)
  const lights = goldLights(b)
  finishClocks(b)
  carillon(scene, hands)
  terraceClocks(b, hands)
  sunClock(b, hands)
  finishClocks(b, 105)
  for (const { hour, minute } of hands) {
    hour.userData.dynamicMotion = true
    minute.userData.dynamicMotion = true
  }
  const water = waterCurtain(scene)
  const start = localMinutes(0)
  return (time: number) => {
    const seconds = time + start * 60
    const minute = localMinutes(time)
    lights.color.setScalar(minute >= 17 * 60 && minute < 23 * 60 ? 5.2 : 0.2)
    for (const { hour, minute } of hands) {
      hour.rotation.z = (-tau * (seconds % 43200)) / 43200
      minute.rotation.z = (-tau * (seconds % 3600)) / 3600
    }
    water(time)
    return seconds
  }
}
