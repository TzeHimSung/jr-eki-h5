import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  dark,
  glass,
  glow,
  halo,
  label,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import { clocks } from './layout.ts'
import { clockText } from './rail.ts'

const tau = 2 * Math.PI
const drum = new T.CylinderGeometry(1, 1, 1, 64)
const bezel = new T.TorusGeometry(1, 0.021, 8, 64)
const disk = new T.CircleGeometry(1, 80)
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
const ink = new T.MeshBasicMaterial({ color: 0x141b28 })
const opal = new T.MeshBasicMaterial({ color: 0xfff6d2 })

function dial(roman: boolean) {
  const map = canvas(1024, 1024, (c) => {
    c.translate(512, 512)
    const field = c.createRadialGradient(-48, -78, 50, 0, 0, 512)
    field.addColorStop(0, roman ? '#fffdf2' : '#3d505d')
    field.addColorStop(0.91, roman ? '#f9ecd1' : '#111d29')
    field.addColorStop(1, roman ? '#b49574' : '#08101d')
    c.fillStyle = field
    c.fillRect(-512, -512, 1024, 1024)
    c.fillStyle = c.strokeStyle = roman ? '#241d1b' : '#fff8d3'
    for (const r of roman ? [433, 435, 485] : [494]) {
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.lineWidth = roman ? 2 : 5
      c.stroke()
    }
    for (let i = 0; i < 60; i++) {
      const w = i % 5 ? 5 : roman ? 10 : 19
      c.fillRect(-w / 2, -480, w, i % 5 ? 22 : roman ? 42 : 89)
      c.rotate(tau / 60)
    }
    if (roman) {
      c.font = 'bold 103px Georgia,serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      for (const hour of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
        c.fillText(hour, 0, -365)
        c.rotate(tau / 12)
      }
      label(c, 'OSAKA STATION CITY', 0, -163, 28, '#604e39', 500, 'center')
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

type Hands = { minute: T.Mesh; hour: T.Mesh }

// All faces are built looking along local +Z. The individual hand pivots turn
// about that axis, including on the reverse face, rather than mirroring a dial.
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
) {
  const u = Math.sin(yaw),
    v = Math.cos(yaw)
  const lit = name === 'Light' || name === 'Carillon'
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
  layer(0.01, 1, 1, 0xffffff, plate, disk)
  layer(0.019, 1.116, 1.45, finish, steel, bezel)
  layer(0.028, 1.072, 1, lit ? warm : finish, lit ? glow : steel, bezel)
  layer(0.047, 1.012, 1.7, finish, steel, bezel)
  const group = new T.Group()
  group.position.set(x, y, z)
  group.rotation.y = yaw
  group.scale.setScalar(r)
  const mount = (key: string, w: number, h: number, d: number) => {
    const m = new T.Mesh(hand, lit ? opal : ink)
    m.name = name + ' ' + key
    m.position.z = d
    m.scale.set(w, h, 1)
    group.add(m)
    return m
  }
  hands.push({ hour: mount('hour', 1.24, 0.56, 0.035), minute: mount('minute', 0.78, 0.89, 0.055) })
  b.parent.add(group)
  layer(0.078, 0.071, 1, lit ? 0xffcd72 : 0x352723, glow, disk)
  layer(0.081, 0.028, 1, 0xf6ce76, glow, disk)
}

function toki(b: Batch, hands: Hands[]) {
  const plate = dial(true)
  // The foil contractor gives heights 9 / 7.6 m and dial diameters 1.6 / 1.4 m.
  for (const { x, z, gold } of clocks) {
    const trim = gold ? 0xffc45c : 0xe1e7f3
    const accent = gold ? 0xc8802a : 0xb7cad7
    const r = gold ? 0.8 : 0.7,
      top = 18 + (gold ? 9 : 7.6),
      center = top - r * 1.95
    contact(b, x, 18, z, 5.9, 5.9)
    const ring = (y: number, radius: number, h: number, color: number, m: T.Material = steel) =>
      b.block(x, y, z, radius, h, radius, color, m, 0, 0, 0, drum)
    ring(18.16, 1.46, 0.32, 0x302e2f, solid)
    ring(18.303, 1.5, 0.026, 0xffd18b, glow)
    ring(18.36, 1.6, 0.08, dark)
    ring(18.421, 1.14, 0.081, 0x524940)
    for (let i = 0; i < 80; i++) {
      const a = (tau * i) / 80
      b.block(
        x + Math.sin(a) * 1.41,
        18.45,
        z + Math.cos(a) * 1.41,
        0.098,
        0.1,
        0.55,
        [0xaf6743, 0xcd8856, 0xb26b40, 0x995434][i % 4],
        solid,
        a,
      )
    }
    for (let i = 0; i < 5; i++) {
      ring(18.54 + 0.125 * i, 0.91 - 0.118 * i, 0.125, 0x343435)
      ring(18.602 + 0.125 * i, 0.92 - 0.118 * i, 0.024, trim)
    }
    ring((19 + center) / 2, 0.225, center - 19, 0x272c2c)
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      const X = x + 0.224 * Math.sin(a),
        Z = z + 0.224 * Math.cos(a)
      b.pipe(X, 19.19, Z, X, center - 1.35, Z, 0.046, accent, steel)
    }
    for (const y of [19.12, 19.33, 20.36, center - 1.49, center - 1.32]) {
      ring(y, 0.302, 0.085, trim)
      ring(y + 0.072, 0.278, 0.042, accent)
    }
    ring(center, r * 0.98, r * 2.02, accent)
    ring(center + r * 1.08, r * 0.94, 0.082, trim)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 - 0.32,
        u = Math.sin(a),
        v = Math.cos(a)
      const radius = r * 1.27
      face(b, hands, gold ? 'Gold' : 'Silver', plate, x + u * radius, center, z + v * radius, a, r, trim)
      for (const q of [-1, 1]) {
        const X = x + u * r + v * q * 0.25,
          Z = z + v * r - u * q * 0.25
        b.pipe(x, center - 1.52, z, X, center - 0.77 * r, Z, 0.091, accent, steel)
        b.dot(X, center - 0.84 * r, Z, 0.127, 0.127, 0.127, trim, steel)
      }
    }
    ring(top - 0.56, 0.154, 0.44, trim)
    ring(top - 0.39, 0.191, 0.073, accent)
    b.dot(x, top - 0.214, z, 0.43, 0.43, 0.43, 0xffedca, glow)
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
    ].map(([r, y]) => new T.Vector2(r, y)),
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

function waterClock(b: Batch) {
  const x = 22,
    z = 88
  contact(b, x, 0, z, 3.35, 3)
  b.block(x, 0.23, z, 2, 0.46, 1.51, 0x47433e)
  b.block(x, 0.47, z, 1.77, 0.04, 1.24, 0x66bbce, steel)
  b.block(x, 1.76, z, 1.94, 2.56, 0.23, 0x18222d)
  for (const d of [-1, 1]) {
    b.block(x + d * 0.94, 1.81, z, 0.12, 2.77, 0.95, 0xb99461, steel)
    b.block(x, 1.79, z + d * 0.42, 1.76, 2.54, 0.024, 0x96e3ff, glass)
    b.block(x, 2.99, z + d * 0.285, 1.76, 0.055, 0.17, 0xddeeff, glow)
  }
  b.block(x, 3.14, z, 2, 0.2, 0.95, 0xb99461, steel)
  const text = canvas(512, 768, () => {})
  const paint = text.image.getContext('2d')!
  text.generateMipmaps = false
  text.minFilter = T.LinearFilter
  const sheet = new T.ShaderMaterial({
    uniforms: { mask: { value: text }, t: { value: 0 } },
    vertexShader: `varying vec2 p;
      void main() {
        p = uv;
        gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 p;
      uniform sampler2D mask;
      uniform float t;
      void main() {
        float col = floor(p.x * 107.);
        float jet = fract(147.439 * sin(col * 34.983));
        float drop = p.y + t * (1.1 + jet * .45) + jet;
        float ink = texture2D(mask,vec2(p.x,fract(p.y + .46 * sin(t * 1.8)))).a;
        float spray = .14 + .23 * sin(drop * 92.) + ink * 1.68;
        float water = max(0., spray) * (.65 + .35 * cos(p.x * 672.30));
        gl_FragColor = vec4(vec3(.009,.022,.037) + vec3(.61,.9,1.) * water,1.);
        #include <colorspace_fragment>
      }`,
  })
  for (const s of [-1, 1]) b.wall(x, 1.74, z + 0.29 * s, 1.76, 2.52, s < 0 ? Math.PI : 0, sheet)
  let last = -1
  return (time: number) => {
    sheet.uniforms.t.value = time
    if (last === Math.floor(time / 60)) return
    last = Math.floor(time / 60)
    paint.clearRect(0, 0, 512, 768)
    label(paint, clockText(time), 256, 387, 163, '#fff', 700, 'center', 494)
    label(paint, '大阪駅', 256, 85, 81, '#fff', 700, 'center', 494)
    text.needsUpdate = true
  }
}

export function clockwork(scene: T.Scene) {
  const b = new Batch(scene),
    hands: Hands[] = []
  const darkFace = dial(false)
  face(b, hands, 'Light', darkFace, 0, 13.62, -79.55, Math.PI, 1.875, 0xd9d8cd)
  b.finish()
  toki(b, hands)
  b.finish()
  carillon(b, hands, darkFace)
  b.finish()
  const water = waterClock(b)
  b.finish(55)
  const [h, m] = clockText(0).split(':').map(Number)
  return (time: number) => {
    const seconds = time + (h * 60 + m) * 60
    for (const { hour, minute } of hands) {
      hour.rotation.z = (-tau * (seconds % 43200)) / 43200
      minute.rotation.z = (-tau * (seconds % 3600)) / 3600
    }
    water(time)
  }
}
