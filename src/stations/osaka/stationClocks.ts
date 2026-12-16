import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glow,
  halo,
  label,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import { clocks } from './layout.ts'
import { sunDial } from './sunLayout.ts'
import { stoneClock, roseClock } from './northRoofLayout.ts'
import { waterCurtain } from './waterCurtain.ts'
import { clockText } from './rail.ts'
import { lightClock } from './atrium.ts'

const tau = 2 * Math.PI
const aluminum = 0xc9ced0
const drum = new T.CylinderGeometry(1, 1, 1, 64)
const bezel = new T.TorusGeometry(1, 0.021, 6, 48)
const disk = new T.CircleGeometry(1, 80)
const plinth = new T.CylinderGeometry(1, 1, 1, 8)
const base = new T.CylinderGeometry(0.35, 1, 1, 8)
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

function dial(roman: boolean) {
  const map = canvas(1024, 1024, (c) => {
    c.translate(512, 512)
    const field = c.createRadialGradient(-48, -78, 50, 0, 0, 512)
    field.addColorStop(0, roman ? '#fffefb' : '#3d505d')
    field.addColorStop(0.91, roman ? '#f3efff' : '#111d29')
    field.addColorStop(1, roman ? '#bca993' : '#08101d')
    c.fillStyle = field
    c.fillRect(-512, -512, 1024, 1024)
    c.fillStyle = c.strokeStyle = roman ? '#212344' : '#fff8d3'
    if (roman) {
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
    } else {
      c.beginPath()
      c.arc(0, 0, 494, 0, tau)
      c.lineWidth = 5
      c.stroke()
      for (let i = 0; i < 60; i++) {
        const w = i % 5 ? 5 : 19
        c.fillRect(-w / 2, -480, w, i % 5 ? 22 : 89)
        c.rotate(tau / 60)
      }
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

type Hands = { minute: T.Mesh; hour: T.Mesh }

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
) {
  const group = new T.Group()
  group.position.set(x, y, z)
  group.rotation.y = yaw
  group.scale.setScalar(r)
  const light = name === 'Light'
  const mount = (key: string, w: number, h: number, d: number) => {
    const m = new T.Mesh(
      light ? lightHand : hand,
      light || name === 'Carillon' || name.startsWith('Rose') ? opal : ink,
    )
    m.name = name + ' ' + key
    m.position.z = d
    m.scale.set(w, h, 1)
    group.add(m)
    return m
  }
  hands.push({
    hour: mount('hour', 1.24, light ? 0.68 : 0.56, 0.035),
    minute: mount('minute', light ? 1 : 0.78, 0.89, light ? 0.096 : 0.055),
  })
  b.parent.add(group)
}

function light(b: Batch, hands: Hands[]) {
  const { x, y, z } = lightClock
  const r = 1.04
  // Only the axle touches the bridge. Two slim straps carry the open rim,
  // leaving the joints in the silver fascia visible between all twelve ticks.
  b.block(x, y, z + 0.438, 0.251, 0.289, 0.251, 0x584f4c, steel, 0, Math.PI / 2, 0, drum)
  b.pipe(x, y, z + 0.37, x, y, z - 0.104, 0.089, 0x5d5b57, steel)
  b.block(x, y, z + 0.016, 2 * r, 0.036, 0.057, aluminum, steel)
  b.block(x, y, z + 0.016, 0.036, 2 * r, 0.057, aluminum, steel)
  b.block(x, y, z, r, r, 1.63, aluminum, steel, 0, 0, 0, bezel)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      X = x + r * Math.sin(a),
      Y = y + r * Math.cos(a)
    b.block(X, Y, z - 0.028, 0.127, 0.384, 0.067, 0x9a9a99, steel, 0, 0, -a)
    b.block(X, Y, z - 0.069, 0.106, 0.362, 0.023, 0xfff7e9, glow, 0, 0, -a)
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
  const lit = name === 'Carillon'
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
  layer(0.019, 1.116, 1.45, finish, steel, bezel)
  layer(0.028, 1.072, 1, lit ? warm : name === 'Gold' ? 0xb18438 : 0x979aae, glow, bezel)
  layer(0.047, 1.012, 1.7, finish, steel, bezel)
  if (emblem) return
  pointers(b, hands, name, x, y, z, yaw, r)
  layer(0.078, 0.071, 1, lit ? 0xffcd72 : 0x352723, glow, disk)
  layer(0.081, 0.028, 1, 0xf6ce76, glow, disk)
}

function toki(b: Batch, hands: Hands[]) {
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
      ring(18.18, 1.44, 0.36, foot, solid)
      ring(18.35, 1.45, 0.048, 0x554239)
      for (let i = 0; i < 72; i++) {
        const a = (tau * i) / 72
        b.block(
          x + Math.sin(a) * 1.27,
          18.431,
          z + Math.cos(a) * 1.27,
          0.099,
          0.12,
          0.74,
          [0xb6774a, 0xcf895c, 0xa6673b, 0x9a583a][i % 4],
          solid,
          a,
        )
      }
      ring(18.421, 0.98, 0.13, foot, solid)
    }
    ring(18.081, 1.17, 0.162, foot)
    ring(18.19, 1.21, 0.056, 0x454447)
    ring(18.253, 0.93, 0.074, foot)
    ring(18.401, 0.84, 0.266, 0x36343b)
    ring(18.565, 0.851, 0.068, foot)
    b.block(x, 18.73, z, 0.76, 0.32, 0.76, foot, steel, Math.PI / 8, 0, 0, base)
    ring(18.93, 0.33, 0.14, 0x424044)
    ring(19.91, 0.213, 2.07, foot, solid)
    ring(21.56, 0.189, 1.36, foot, solid)
    b.block(x, 21.583, z, 1, 1, 1, trim, title, Math.PI / 2, 0, 0, scroll)
    b.block(x, 21.458, z, 0.782, 0.782, 1, trim, steel, 0, Math.PI / 2, 0, bezel)
    for (const a of [0, Math.PI / 2]) b.block(x, 21.458, z, 1.56, 0.029, 0.037, trim, steel, a)
    for (const y of [19.05, 20.82, 22.2]) {
      ring(y, 0.246, 0.068, trim)
      ring(y - 0.068, 0.228, 0.042, accent)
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
      b.pipe(x, center, z, x + u * r * 1.17, center, z + v * r * 1.17, 0.36, accent, steel)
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
    halo(b.parent, x, top - 0.21, z, 3)
  }
}

function carillon(b: Batch, hands: Hands[], plate: T.Material) {
  const x = 102,
    z = -89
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
  contact(b, x, 6, z, 5, 5)
  b.block(x, 6.2, z, 2.8, 0.4, 2.8, 0x423f3d)
  b.block(x, 6.43, z, 2.88, 0.09, 2.88, 0x998577, steel)
  for (const s of [-1, 1]) {
    const X = x + s * 1.03
    for (const dz of [-0.42, 0.42]) {
      b.pipe(X, 6.36, z + dz, X, 15.8, z + dz, 0.16, steelGray, steel)
      b.block(X + s * 0.078, 11.21, z + dz, 0.022, 8.93, 0.024, warm, glow)
    }
    b.block(X, 11.13, z, 0.1, 9.35, 0.85, 0xd5d4c9)
    face(b, hands, 'Carillon', plate, x, 14.46, z + 0.32 * s, s < 0 ? Math.PI : 0, 0.82, 0xb6c5d2)
  }
  for (let i = 0; i < 5; i++) {
    const y = 8.69 + 1.04 * i,
      count = i < 2 ? 2 : 3,
      size = 1.44 - i * 0.16
    b.block(x, y, z, 2.13, 0.077, 0.42, 0xc3c2ba, steel)
    for (let j = 0; j < count; j++) {
      const X = x + ((j - (count - 1) / 2) * 1.91) / count
      b.pipe(X, y, z, X, y - 0.59 * size, z, 0.05, dark, steel)
      b.block(X, y - 0.143, z, size, size, size, 0xf4c77e, steel, 0, 0, 0, bell)
      b.dot(X, y - 0.59 * size, z, 0.124, 0.124, 0.124, 0xf3a95d, steel)
    }
  }
  b.block(x, 15.8, z, 2.41, 0.16, 1.19, steelGray, steel)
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
  b.pipe(x + 0.246, y, z, x - 0.013, y, z, 1.238, 0x825320, gilded)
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
  pointers(b, hands, 'Sun', x - 0.026, y, z, yaw, r)
  b.block(x - 0.084, y, z, 0.075, 0.075, 1, 0x14161c, solid, yaw, 0, 0, disk)
}

export function clockwork(scene: T.Scene) {
  const b = new Batch(scene),
    hands: Hands[] = []
  const darkFace = dial(false)
  light(b, hands)
  b.finish()
  toki(b, hands)
  b.finish()
  carillon(b, hands, darkFace)
  b.finish()
  terraceClocks(b, hands)
  sunClock(b, hands)
  b.finish(105)
  const water = waterCurtain(scene)
  const [h, m] = clockText(0).split(':').map(Number)
  return (time: number) => {
    const seconds = time + (h * 60 + m) * 60
    for (const { hour, minute } of hands) {
      hour.rotation.z = (-tau * (seconds % 43200)) / 43200
      minute.rotation.z = (-tau * (seconds % 3600)) / 3600
    }
    water(time)
    return seconds
  }
}
