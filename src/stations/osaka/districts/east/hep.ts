import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  Batch,
  billboard,
  canvas,
  contact,
  dark,
  glass,
  glow,
  label,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { signMaterial, umedaFaceMaterial } from '../../signage/index.ts'
import type { Point } from '../../../../core/world.ts'
import {
  five,
  fiveGuide,
  fivePlan,
  hepTree,
  navio,
  navioPlan,
  mallFacades,
  sitePoint,
  streetLights,
} from '../umekita/landmarkLayout.ts'
import { clockText } from '../../rail/rail.ts'

const pi = Math.PI
const tau = 2 * pi
const red = 0xe01229
const silver = 0xe7e9ed
const axle = { x: 418.65, z: 49.65, yaw: -Math.atan2(35.1, 70.8) }
const radius = 37.5
const count = 52
const pitch = tau / count

// One matrix stream shared across the cabin shell, lights and glazing.
// The stream translates each car; only the trusses rotate with the wheel.
function cabins(parent: T.Group) {
  const shell: T.BufferGeometry[] = [],
    lamps: T.BufferGeometry[] = []
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    round = 0,
    lit = false,
  ) {
    const geometry = round
      ? new RoundedBoxGeometry(w, h, d, 1, round)
      : new T.BoxGeometry(w, h, d).toNonIndexed()
    geometry.translate(x, y, z)
    const colors = new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3)
    const c = new T.Color(tint)
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b)
    geometry.setAttribute('color', colors)
    const target = lit ? lamps : shell
    target.push(geometry)
  }
  part(0, -0.81, 0, 2.15, 0.64, 1.85, red, 0.24)
  part(0, 0.77, 0, 2.21, 0.36, 1.92, red, 0.15)
  part(0, 0.98, 0, 1.29, 0.16, 1.05, 0xa5141b)
  part(0, 1.33, 0, 0.14, 0.65, 0.21, 0x87232e)
  part(0, 0.56, 0, 1.76, 0.05, 1.48, warm, 0, true)
  for (const side of [-1, 1]) {
    part(0, -0.37, side * 0.61, 1.74, 0.3, 0.38, 0x56353b)
    part(0, -0.61, side * 0.925, 1.71, 0.039, 0.024, 0xffb074, 0, true)
    for (const x of [-0.94, -0.4, 0.4, 0.94])
      part(x, 0.02, side * (Math.abs(x) > 0.5 ? 0.8 : 0.91), 0.076, 1.25, 0.09, red)
    part(side * 1.05, 0.035, 0, 0.056, 1.26, 0.075, 0x8c212d)
    part(side * 1.065, -0.59, 0, 0.04, 0.06, 1.43, 0xfc8e44, 0, true)
  }
  const window = new T.InstancedMesh(
    new RoundedBoxGeometry(2.11, 1.17, 1.83, 1, 0.13),
    new T.MeshStandardMaterial({
      color: 0x9ab8c8,
      emissive: 0x273b52,
      metalness: 0.36,
      roughness: 0.09,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    }),
    count,
  )
  window.name = 'HEP FIVE cabin glazing'
  window.material.userData.transparency = 0.8
  window.material.userData.reactive = 0.35
  const paint = new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.27,
    emissive: 0xaf0214,
  })
  const bulbs = glow.clone()
  bulbs.vertexColors = true
  const matrices = window.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const cabinShell = new T.InstancedMesh(mergeGeometries(shell), paint, count)
  cabinShell.userData.dynamicMotion = true
  for (const mesh of [
    window,
    cabinShell,
    new T.InstancedMesh(mergeGeometries(lamps), bulbs, count),
  ]) {
    mesh.instanceMatrix = matrices
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, -1.58, 0), radius + 2)
    parent.add(mesh)
  }
  const transform = new T.Matrix4()
  return (angle: number) => {
    for (let i = 0; i < count; i++) {
      const a = angle + i * pitch
      window.setMatrixAt(i, transform.makeTranslation(radius * Math.cos(a), radius * Math.sin(a) - 1.58, 0))
    }
    matrices.needsUpdate = true
  }
}

function ferrisWheel(group: T.Group) {
  group.position.y = 68.5
  const mounts = new Batch(group)
  const rotor = new T.Group()
  group.add(rotor)
  const b = new Batch(rotor)
  const lamps = glow.clone()
  const lacquer = new T.MeshStandardMaterial({
    metalness: 0.38,
    roughness: 0.29,
    emissive: 0xa80b15,
  })
  for (const s of [-1, 1]) {
    for (const side of [-1, 1]) {
      const x = side * 17
      mounts.pipe(x, -23.1, s * 4.3, 0, 0, s * 3.2, 1.14, red, lacquer)
      mounts.pipe(x, -23.1, s * 4.85, 0, 0, s * 3.75, 0.19, 0xff2833, glow, true)
      mounts.block(x, -22.8, s * 4.25, 2.5, 1.65, 2.45, 0x983541, steel)
    }
    mounts.pipe(0, 0, s * 3, 0, 0, s * 4.25, 3.3, red, lacquer)
    mounts.pipe(0, 0, s * 4.26, 0, 0, s * 4.4, 2.3, 0xff4733, glow)
    mounts.pipe(0, 0, s * 4.4, 0, 0, s * 4.51, 1.95, red, lacquer)
    const z = s * 1.42
    for (let i = 0; i < count; i++) {
      const a = i * pitch,
        u = Math.cos(a),
        v = Math.sin(a)
      const U = Math.cos(a + pitch),
        V = Math.sin(a + pitch)
      const beam = (r: number, R: number, w: number, color: number, mat: T.Material, offset = 0) =>
        b.pipe(u * r, v * r, z + s * offset, U * R, V * R, z + s * offset, w, color, mat, true)
      // Paired chord rings and Warren bracing around the projecting bearings.
      beam(36.9, 36.9, 0.31, red, lacquer)
      beam(34.6, 34.6, 0.21, red, lacquer)
      beam(36.9, 36.9, 0.128, 0xff3b27, lamps, 0.16)
      beam(34.6, 34.6, 0.08, 0xff3a37, glow, 0.12)
      beam(34.6, 36.9, 0.12, red, lacquer)
      beam(4.45, 4.45, 0.23, 0xff342e, glow)
      b.pipe(0, 0, s * 2.22, u * radius, v * radius, z, 0.147, red, lacquer, true)
      b.pipe(
        u * 4.42,
        v * 4.42,
        s * 2.19,
        u * 34.57,
        v * 34.57,
        z + s * 0.17,
        0.067,
        i % 4 ? 0xff2732 : 0xff7345,
        lamps,
        true,
      )
      if (i % 2 === 0) beam(4.45, 34.6, 0.074, red, lacquer)
      b.pipe(u * radius, v * radius, 0, u * radius, v * radius, s * 1.7, 0.18, red, lacquer)
      b.pipe(u * radius, v * radius, s * 1.7, u * radius, v * radius, s * 1.79, 0.34, warm, glow)
    }
  }
  mounts.pipe(0, 0, -3.1, 0, 0, 3.1, 4.75, red, lacquer)
  mounts.finish()
  b.finish()
  const update = cabins(group)
  rotor.userData.dynamicMotion = true
  let lastAngle: number | undefined
  return (time: number, nearby: boolean) => {
    // landmarks() already gates this section by height and axle distance.
    if (!group.visible || group.parent?.visible === false) return
    const angle = ((time % 900) * tau) / 900
    lamps.color.setScalar(2.4 + 0.7 * Math.sin(time * 0.64))
    // Sample the truss and all upright cabins together, down to 4 mm of
    // rim travel nearby and 25 mm on the skyline. Accumulate substeps.
    if (lastAngle !== undefined) {
      const delta = Math.abs(angle - lastAngle) % tau
      if (Math.min(delta, tau - delta) * radius < (nearby ? 0.004 : 0.025)) return
    }
    lastAngle = angle
    rotor.rotation.z = angle
    update(angle)
  }
}

function letters(name: string, color: string, serif = false) {
  const map = canvas(1024, 192, (c) => {
    c.font = serif ? 'bold 144px Georgia, serif' : '900 168px Arial, sans-serif'
    c.fillStyle = color
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillText(name, 512, 107, 982)
  })
  return new T.MeshBasicMaterial({
    map,
    alphaTest: 0.28,
    toneMapped: false,
    color: new T.Color(1.8, 1.8, 1.8),
  })
}

// Based on the 1F directories. These are display bays, not a full shop map.
const fiveDisplays = [
  ["SHEL'TTER", 'シェルター', '#1c2024', '#fffaf2'],
  ['EMODA', 'エモダ', '#f5f0e9', '#1c1623'],
  ['niko and ...', 'ニコアンド', '#254440', '#fffbdc'],
  ['Dr. Martens', 'ドクターマーチン', '#151417', '#ffc834'],
  ['BEAMS STREET', 'ビームス ストリート', '#ce4c1b', '#fff7ec'],
]
const mensDisplays = [
  ['LOUIS VUITTON', 'ルイ・ヴィトン', '#2b1b18', '#fff3db'],
  ['ACCESSORIES', 'アクセサリー', '#e0ceaa', '#292229'],
  ['STAGE 1', 'ステージ 1', '#242535', '#f4f2ea'],
  ["HANKYU MEN'S", '阪急メンズ大阪', '#15252d', '#fff1ba'],
]
function showcase(mens: boolean, index: number) {
  const [name, jp, bg, ink] = (mens ? mensDisplays : fiveDisplays)[index]
  const rand = random((mens ? 377 : 581) + index)
  const map = canvas(1024, 512, (c) => {
    const light = c.createLinearGradient(0, 0, 0, 512)
    light.addColorStop(0, mens ? '#221813' : '#907871')
    light.addColorStop(0.32, ['#c8a686', '#aba89f', '#94735e', '#99837d', '#d1b397'][index])
    light.addColorStop(1, mens ? '#37281f' : '#615858')
    c.fillStyle = light
    c.fillRect(0, 0, 1024, 512)
    const palette = mens
      ? ['#1f2535', '#361c18', '#34313b', '#504b46', '#a59c85']
      : ['#a53739', '#ae8992', '#e3cba5', '#f6efe7', '#49404d']
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(i * 256, 0)
      c.fillStyle = '#fcf4e533'
      c.beginPath()
      c.moveTo(94, 141)
      c.lineTo(147, 141)
      c.lineTo(254, 419)
      c.lineTo(0, 419)
      c.fill()
      c.fillStyle = '#1d1e22'
      c.fillRect(0, 0, 5, 512)
      c.fillRect(4, 185, 252, 5)
      c.fillRect(4, 398, 252, 5)
      c.fillStyle = '#fff4db'
      c.fillRect(5, 191, 245, 4)
      if (index === 3 || (mens && index < 2) || i === 1) {
        for (let shelf = 0; shelf < 3; shelf++) {
          const y = 258 + 68 * shelf
          c.fillStyle = '#332e2b'
          c.fillRect(6, y, 246, 7)
          c.fillStyle = '#fff3cc'
          c.fillRect(6, y + 7, 246, 3)
          for (let j = 0; j < 4; j++) {
            const x = 19 + j * 59,
              h = rand() * 18 + 16
            c.fillStyle = palette[Math.floor(rand() * 5)]
            c.fillRect(x, y - h, 35, h)
            c.strokeStyle = c.fillStyle
            c.lineWidth = 4
            c.beginPath()
            c.arc(x + 17, y - h, 8, pi, tau)
            c.stroke()
            c.fillStyle = '#fff7d8'
            c.fillRect(x + 14, y - h + 5, 6, 4)
          }
        }
      } else
        for (let j = 0; j < 9; j++) {
          const x = 38 + j * 23
          c.fillStyle = '#352b29'
          c.fillRect(x, 201, 2, 16)
          c.fillStyle = palette[Math.floor(rand() * 5)]
          c.beginPath()
          c.moveTo(x, 215)
          c.lineTo(x - 16, 230)
          c.lineTo(x - 21, 319)
          c.lineTo(x - 11, 318)
          c.lineTo(x - 7, 330 + 26 * rand())
          c.lineTo(x + 17, 352)
          c.lineTo(x + 13, 230)
          c.fill()
          c.fillStyle = '#170c1426'
          c.fillRect(x - 6, 237, 7, 99)
        }
      for (let j = 0; j < 3; j++) {
        c.fillStyle = '#2b2827'
        c.fillRect(41 + j * 76, 96, 3, 41)
        c.fillRect(26 + j * 76, 127, 32, 21)
        c.fillStyle = '#fff9ed'
        c.fillRect(27 + j * 76, 147, 30, 4)
      }
      c.restore()
    }
    c.fillStyle = bg
    c.fillRect(0, 0, 1024, 103)
    c.fillStyle = ink
    c.fillRect(0, 103, 1024, 3)
    label(c, name, 512, 37, 54, ink, mens ? 500 : 800, 'center', 924)
    label(c, jp, 512, 81, 22, ink, 500, 'center')
  })
  return new T.MeshBasicMaterial({ map })
}

const tunic = new T.CylinderGeometry(0.54, 0.4, 1, 10)
function mannequin(b: Batch, x: number, floor: number, z: number, yaw: number, coat: number, pants: number) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  const ivory = 0xf9e9cf
  const y = floor + 0.21
  b.block(x, floor + 0.1, z, 0.84, 0.2, 0.44, 0xb89b78, steel, yaw)
  b.block(x, y, z, 0.85, 0.028, 0.45, warm, glow, yaw)
  for (const side of [-1, 1]) {
    const u = side * 0.106
    b.pipe(x + c * u, y + 0.96, z - s * u, x + c * u * 1.29, y + 0.08, z - s * u * 1.29, 0.15, pants)
    b.block(
      x + c * u * 1.29 + s * 0.05,
      y + 0.07,
      z - s * u * 1.29 + c * 0.05,
      0.143,
      0.13,
      0.27,
      0x322321,
      steel,
      yaw,
    )
    const a = side * 0.235,
      d = side * 0.328
    b.pipe(x + c * a, y + 1.51, z - s * a, x + c * d, y + 0.95, z - s * d, 0.125, coat)
    b.dot(x + c * d, y + 0.91, z - s * d, 0.089, 0.18, 0.084, ivory, solid, true)
  }
  b.block(x, y + 1.21, z, 0.49, 0.66, 0.3, coat, solid, yaw, 0, 0, tunic)
  b.block(x + s * 0.145, y + 1.27, z + c * 0.145, 0.036, 0.53, 0.017, 0xcebc9f, steel, yaw)
  b.block(x, y + 1.54, z, 0.22, 0.12, 0.182, ivory, solid, yaw)
  b.dot(x, y + 1.715, z, 0.226, 0.302, 0.221, ivory, solid, true)
}

// The first edge runs from right to left across the front doors. Remaining
// corners follow the PLATEAU ground outline, including the rounded ship's bow.
function roof(group: T.Object3D, plan: Point[], height: number, slot: boolean) {
  const v = ([x, z]: Point) => new T.Vector2(x, -z)
  const shape = new T.Shape(plan.map(v))
  if (slot) {
    const opening = [
      [-31, -2.1],
      [31, -2.1],
      [31, 2.1],
      [-31, 2.1],
    ]
    shape.holes.push(new T.Path(opening.map(([x, z]) => v(sitePoint(axle, x, z)))))
  }
  const mesh = new T.Mesh(new T.ShapeGeometry(shape), new T.MeshStandardMaterial({ color: 0x788089 }))
  mesh.rotation.x = -pi / 2
  mesh.position.y = height
  mesh.receiveShadow = true
  group.add(mesh)
}

function mall(b: Batch, near: Batch, mens: boolean) {
  const site = mens ? navio : five,
    plan = mens ? navioPlan : fivePlan
  const h = mens ? 45.18 : 45.46
  const displays = (mens ? mensDisplays : fiveDisplays).map((_, i) => showcase(mens, i))
  const mark = letters(mens ? 'HEP NAVIO' : 'HEP FIVE', '#dd1027')
  const cinema = mens ? letters('TOHO CINEMAS', '#ffebce') : mark
  const rand = random(mens ? 141 : 958)
  roof(b.parent, plan, h, !mens)
  function facade([x, z]: Point, [X, Z]: Point, frontage: boolean, index: number) {
    const w = Math.hypot(X - x, Z - z)
    const angle = Math.atan2(Z - z, x - X)
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const at = (u: number, v: number): Point => [(x + X) / 2 + c * u + s * v, (z + Z) / 2 - s * u + c * v]
    function strip(
      u: number,
      y: number,
      v: number,
      width: number,
      height: number,
      depth: number,
      color: number,
      material: T.Material = solid,
      batch = b,
    ) {
      const [a, d] = at(u, v)
      batch.block(a, y, d, width, height, depth, color, material, angle)
    }
    const image = (
      batch: Batch,
      u: number,
      y: number,
      v: number,
      width: number,
      height: number,
      print: T.Material,
    ) => {
      const [a, d] = at(u, v)
      batch.wall(a, y, d, width, height, angle, print)
    }
    strip(0, h / 2, -0.55, w + 0.2, h, 1.05, mens ? silver : 0xfaf8f5)
    strip(0, 2.52, -0.07, w, 5.04, 0.16, 0x393341, steel)
    strip(0, 4.8, 0.29, w + 0.16, 0.52, 1.35, mens ? 0x352b2a : 0xefedea, steel)
    strip(0, 4.585, 0.98, w + 0.1, 0.062, 0.055, warm, glow)
    for (const y of [5.45, 9.9, 14.38, 18.86, 23.34, 27.82, 32.3, 36.78, 41.26, h]) {
      strip(0, y, 0.015, w + 0.07, 0.125, 0.13, steelGray, steel)
      for (let i = 1; i <= 3; i++) strip(0, y - 1.12 * i, 0.01, w, 0.027, 0.041, 0x667181, steel, near)
    }
    const n = Math.ceil(w / 2.45)
    for (let j = 0; j < n; j++) {
      const u = (j / n - 0.5) * w
      strip(u, 25.1, 0.06, 0.05, 39.6, 0.075, 0x89929a, steel, near)
      strip(u, 2.39, 0.62, 0.088, 4.79, 0.13, 0x4d4946, steel, near)
    }
    for (const y of mens ? [11.3, 29.26, 33.75] : [11.1, 29.6, 33.92, 38.5]) {
      strip(0, y, 0.15, w + 0.11, mens ? 1.29 : 1.93, 0.18, 0x202935, steel)
      strip(0, y + 0.44, 0.25, w + 0.11, 0.078, 0.12, 0x98a4af, steel)
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n - 0.5) * w
        if (rand() < (mens ? 0.23 : 0.62))
          strip(u, y, 0.25, w / n - 0.14, 0.77, 0.02, rand() < 0.62 ? 0xb99b79 : 0x83949f, glow)
        strip(u, y + 0.33, 0.27, w / n - 0.2, 0.05, 0.03, warm, glow, near)
      }
    }
    for (const y of mens ? [13.65, 25.33, 35.64, 43.88] : [5.4, 26.8, 42.38]) {
      strip(0, y, 0.21, w + 0.4, 0.81, 0.46, red, steel)
      strip(0, y, 0.45, w + 0.4, 0.55, 0.06, 0xc9091c, glow)
    }
    if (w > 5) {
      const bays = Math.ceil(w / 8.6)
      for (let j = 0; j < bays; j++) {
        const u = ((j + 0.5) / bays - 0.5) * w
        const display = (j + index * 2 + (x < site.x ? 1 : 0)) % displays.length
        image(near, u, 2.32, 0.06, w / bays, 4.52, displays[display])
        strip(u, 2.25, 0.55, w / bays, 4.51, 0.04, 0xafced8, glass, near)
        strip(u - w / bays / 2, 2.36, 0.39, 0.31, 4.68, 0.76, silver, steel, near)
        strip(u, 0.15, 0.47, w / bays, 0.3, 0.46, 0x695f55, steel, near)
        strip(u, 0.31, 0.48, w / bays - 0.21, 0.025, 0.38, warm, glow, near)
        if (frontage || (mens ? index === 5 : index === 8)) {
          for (const side of [-1, 1]) {
            const [a, d] = at(u + side * 1.54, 0.31)
            const coat = [0xb55735, 0x51455b, 0xf3e5d1, 0x324254, 0x899376][(display + side + 1) % 5]
            mannequin(near, a, 0.33, d, angle, coat, side < 0 ? 0x372d31 : 0x956b4d)
            strip(u + side * 1.54, 3.37, 0.29, 0.84, 0.054, 0.17, warm, glow, near)
          }
          for (let level = 0; level < 3; level++) {
            const y = 0.67 + 0.53 * level
            strip(u, y, 0.32, 1.46, 0.059, 0.35, 0xc9b88d, steel, near)
            for (let k = -1; k <= 1; k++)
              strip(
                u + 0.42 * k,
                y + 0.15,
                0.31,
                0.32,
                0.24,
                0.2,
                [0xbe896d, 0x392b23, 0xc6b299][(level + k + 1) % 3],
                solid,
                near,
              )
          }
        }
      }
    }
    if (w > 40 || (frontage && w > 10)) {
      const size = Math.min(23.6, w * 0.77)
      if (!frontage || (mens && x < site.x)) image(b, 0, 20.8, 0.18, size, size * 0.206, mark)
      if (mens && w > 28 && (!frontage || x > site.x)) {
        strip(0, 39.25, 0.17, size + 1.5, 4.55, 0.1, 0x292020)
        image(b, 0, 39.25, 0.25, size, 4.05, cinema)
      }
    }
  }
  for (const part of mallFacades(site, plan)) facade(...part)
  if (mens) {
    b.block(390, 49.22, 108, 33, 9.15, 24, 0x8d9193, solid, -0.44)
    b.block(397, 55.66, 104, 18, 5.11, 12, 0x80868d, steel, -0.44)
  } else {
    const drum = new T.CylinderGeometry(0.5, 0.5, 1, 40)
    b.block(473, 47.46, 57, 33, 4, 33, silver, steel, 0, 0, 0, drum)
    b.block(473, 49.5, 57, 27, 0.14, 27, dark, steel, 0, 0, 0, drum)
  }
  return displays
}

// An original suspended sculpture with a tapered hull, paired fins and
// a forked tail. Its long axis follows the six-storey entrance void.
function mobile(b: Batch) {
  const finish = new T.MeshStandardMaterial({
    color: red,
    emissive: 0x830414,
    metalness: 0.25,
    roughness: 0.24,
  })
  const hull = new T.LatheGeometry(
    [
      [0, -8],
      [0.48, -7.9],
      [0.69, -6.2],
      [1.09, -4.4],
      [1.88, -1.7],
      [2.33, 0.5],
      [2.48, 3.4],
      [2.24, 5.7],
      [1.78, 6.9],
      [1.05, 7.77],
      [0, 8],
    ].map(([r, y]) => new T.Vector2(r, y)),
    36,
  )
  const fin = new T.Shape()
  fin.moveTo(0, 0)
  fin.bezierCurveTo(0.64, 1.42, 1.62, 1.45, 3.1, 1.73)
  fin.bezierCurveTo(2.6, -0.35, 1, -0.64, 0, 0)
  const blade = new T.ExtrudeGeometry(fin, { depth: 0.11, bevelSegments: 3, bevelThickness: 0.08 })
  b.block(-0.4, 14.1, -10.1, 1.01, 1, 0.88, 0xffffff, finish, -0.08, pi / 2 + 0.12, 0, hull)
  for (const side of [-1, 1]) {
    b.block(0.18, 15.01, -17.68, 1, 1.15, 1, 0xffffff, finish, side < 0 ? pi : 0, -1.05, 0, blade)
    b.block(
      -0.52 + side * 1.95,
      13.3,
      -8.65,
      1,
      1.39,
      1,
      0xffffff,
      finish,
      side < 0 ? pi - 0.8 : 0.8,
      -1.52,
      0,
      blade,
    )
    for (const z of [-16.2, -10, -5.5])
      b.pipe(side * 0.64, 14.21, z, side * 0.64, 26.89, z, 0.019, 0x555257, steel)
  }
  for (let i = -5; i <= 5; i++)
    b.pipe(-0.92 + i * 0.19, 12.77, -3.3, -0.84 + i * 0.21, 11.93, -6, 0.035, 0xff7770, glow)
}

function clock(b: Batch) {
  const x = -6.55,
    y = 3.29,
    z = 0.59
  const circle = new T.CircleGeometry(1, 48)
  b.block(x, y, z, 1.13, 1.13, 1, red, glow, 0, 0, 0, circle)
  b.block(x, y, z + 0.03, 0.97, 0.97, 1, 0xfff1de, glow, 0, 0, 0, circle)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    b.block(
      x + Math.sin(a) * 0.8,
      y + Math.cos(a) * 0.8,
      z + 0.044,
      0.045,
      0.19,
      0.012,
      dark,
      steel,
      0,
      0,
      -a,
    )
  }
  const ink = new T.MeshBasicMaterial({ color: 0x281629 })
  function hand(length: number, width: number, depth: number) {
    const needle = new T.Mesh(new T.BoxGeometry(width, length, 0.032).translate(0, length * 0.4, 0), ink)
    needle.position.set(x, y, z + depth)
    b.parent.add(needle)
    return needle
  }
  const hour = hand(0.59, 0.08, 0.076),
    minute = hand(0.9, 0.053, 0.11)
  const [h, m] = clockText(0).split(':').map(Number)
  return (time: number) => {
    const elapsed = (h * 60 + m) * 60 + time
    minute.rotation.z = (-tau * elapsed) / 3600
    hour.rotation.z = (-tau * elapsed) / 43200
  }
}

function atrium(outer: T.Group, inner: T.Group, mens: boolean, displays: T.Material[]) {
  const shell = new Batch(outer)
  const b = new Batch(inner)
  const top = mens ? 45.18 : 45.46,
    floors = mens ? 3 : 6,
    height = floors * 4.46
  const frame = mens ? 0x433d3a : 0xd5d9d9,
    trim = mens ? 0xc5a375 : 0xf23344
  const title = letters(mens ? "HANKYU MEN'S OSAKA" : 'HEP FIVE', mens ? '#ffeec7' : '#ffffff', mens)
  const sign = umedaFaceMaterial(
    mens
      ? { jp: 'ナビオ ダイニング', en: 'NAVIO DINING 6F / 7F', arrow: 'up' }
      : { jp: '観覧車', en: 'FERRIS WHEEL', floor: '7F', arrow: 'up' },
    4.7,
    1.0,
    mens ? 'hankyuDept' : 'hep',
    mens ? 'HEP NAVIO Dining' : 'HEP FIVE Ferris Wheel',
  )
  const ad = mens
    ? billboard('NAVIO', 'DINING   /   6F  7F', '#152731', '#f3cc93', 0)
    : billboard('HEP FIVE', '7F   /   TAMLO', '#bf1333', '#ffd4cc', 2)
  shell.block(0, (top + height) / 2, -0.22, 16.06, top - height, 0.42, silver, steel)
  for (let y = height; y < top; y += 1.12) shell.block(0, y, 0.02, 16.1, 0.038, 0.06, 0x797d81, steel)
  shell.block(0, 4.8, 1.1, 16.3, 0.28, 3.25, frame, steel)
  shell.block(0, 5.53, 2.65, 16.3, 1.43, 0.23, mens ? 0x211f20 : red)
  shell.wall(0, 5.52, 2.79, mens ? 12.6 : 6.96, 1.29, 0, title)
  shell.block(0, 4.8, 2.77, 16.24, 0.055, 0.04, warm, glow)
  if (!mens) {
    shell.block(0, 34.98, 0.19, 16.12, 9.71, 0.45, red)
    shell.wall(0, 35.05, 0.47, 15.79, 4.3, 0, title)
    shell.block(0, 39.84, 0.44, 16, 0.15, 0.09, 0xff382c, glow)
  } else {
    shell.wall(0, 19.52, 0.31, 6.98, 9.51, 0, ad)
    for (const y of [13.65, 25.33, 35.64, 43.88]) shell.block(0, y, 0.45, 16.1, 0.55, 0.07, 0xc9091c, glow)
  }
  const portalHeight = height - 4.7
  shell.block(0, 4.7 + portalHeight / 2, 0.17, 15.8, portalHeight, 0.055, 0x97bfce, glass)
  for (let x = -8; x <= 8; x += 2)
    shell.block(x, 4.7 + portalHeight / 2, 0.24, 0.13, portalHeight, 0.24, frame, steel)
  for (let y = 6.76; y < height; y += 2.23) shell.block(0, y, 0.26, 16, 0.13, 0.22, frame, steel)
  shell.finish()

  b.block(0, height, -10.88, 16.66, 0.24, 22.15, 0xc1bfb5)
  b.block(0, height / 2, -21.76, 16.25, height, 0.3, 0x494549)
  for (let z = -20.9; z < 1; z += 1.91) {
    b.block(0, height - 0.23, z, 16, 0.23, 0.24, frame, steel)
    b.block(0, height - 0.36, z, 12.9, 0.042, 0.083, warm, glow)
  }
  for (const side of [-1, 1]) {
    b.block(side * 8.08, height / 2, -10.86, 0.17, height, 22.11, 0x463c3b)
    b.block(side * 6.39, 2.32, 0.04, 3.27, 4.68, 0.77, frame, steel)
    b.block(side * 4.77, 2.24, 0.47, 0.1, 4.47, 0.09, warm, glow)
    b.block(side * 4.79, 1.99, -0.32, 0.09, 3.99, 1.45, 0x81b9c6, glass)
    b.block(side * 4.82, 0.84, -0.1, 0.14, 0.89, 0.053, steelGray, steel)
    if (mens || side > 0)
      b.wall(
        side * 6.39,
        2.29,
        0.45,
        2.32,
        3.27,
        0,
        side > 0 && !mens ? billboard('7F', 'FERRIS WHEEL', '#212c37', '#ffe9b7', 0) : ad,
      )
    for (const z of [-0.22, -6.6, -13.6, -20.93]) {
      b.pipe(side * 7.2, 0, z, side * 7.2, height, z, 0.47, silver, steel)
      b.pipe(side * 7.2, 0, z, side * 7.2, 0.55, z, 0.5, 0x705f55, steel)
    }
    for (let floor = 0; floor < floors; floor++) {
      const y = floor * 4.46
      for (let i = 0; i < 3; i++) {
        const z = -4.04 - i * 6.74
        const print = displays[(floor + i + 1 + side) % displays.length]
        b.wall(side * 7.98, y + 2.2, z, 6.73, 4.33, (-side * pi) / 2, print, floor ? 0xbfc9cf : 0xffffff)
        b.block(side * 7.34, y + 2.11, z, 0.042, 4.22, 6.69, 0x9fbbc2, glass)
        for (const q of [-2.21, 0, 2.21])
          b.block(side * 7.31, y + 2.11, z + q, 0.086, 4.3, 0.062, frame, steel)
        b.block(side * 6.04, y + 4.12, z, 0.19, 0.052, 5.6, warm, glow)
        if (i > 0 && floor < 2) {
          mannequin(b, side * 7.63, y, z + side * 1.16, (-side * pi) / 2, 0xc4ae91, 0x312c2d)
          mannequin(b, side * 7.63, y, z - side * 1.16, (-side * pi) / 2, 0x493546, 0x9b6c4c)
        }
      }
      if (floor) {
        b.block(side * 6.26, y, -10.95, 3.73, 0.46, 21.9, frame)
        b.block(side * 4.36, y, -10.95, 0.12, 0.14, 21.9, trim, glow)
        b.block(side * 4.48, y + 0.78, -10.95, 0.08, 1.08, 21.9, 0x9cc0d2, glass)
        b.block(side * 4.48, y + 1.38, -10.95, 0.14, 0.09, 21.9, steelGray, steel)
        for (let i = 0; i < 12; i++)
          b.block(side * 4.48, y + 0.78, -0.5 - i * 1.9, 0.064, 1.12, 0.082, steelGray, steel)
      }
    }
  }
  for (let floor = 0; floor < floors; floor++) {
    const y = floor * 4.46
    for (const side of [-1, 1]) {
      const print = displays[(floor + 2 + side) % displays.length]
      b.wall(side * 3.76, y + 2.24, -21.59, 7.51, 4.43, 0, print)
      if (!floor) {
        mannequin(b, side * 4.35, 0, -21.31, 0, 0xfaded1, 0x342d33)
        mannequin(b, side * 5.48, 0, -21.31, 0, 0x344254, 0xc2b094)
      }
    }
    b.block(0, y + 2.14, -21.01, 14.64, 4.28, 0.053, 0xb4d4da, glass)
    for (let i = -4; i <= 4; i++) b.block(i * 1.76, y + 2.13, -20.96, 0.058, 4.26, 0.083, frame, steel)
    b.block(0, y + 4.45, -20.74, 16, 0.46, 1.99, frame)
    b.block(0, y + 4.32, -19.71, 14, 0.12, 0.055, warm, glow)
  }
  for (let i = -5; i <= 5; i++) b.block(i * 1.45, 4.65, 1.46, 0.23, 0.027, 0.87, warm, glow)
  b.wall(0, 3.57, -20.31, 5.42, 1.08, 0, sign)
  b.block(0, 3.57, -20.43, 5.48, 1.14, 0.17, dark)
  for (const x of [-2.22, 2.22]) b.block(x, 4.1, -20.45, 0.044, 0.71, 0.044, dark)
  if (!mens) {
    mobile(b)
    const [gx, gz] = fiveGuide
    b.block(gx, 1.28, gz, 1.58, 2.56, 0.3, 0x262329, steel)
    b.wall(gx, 1.53, gz + 0.16, 1.42, 1.9, 0, ad)
    b.wall(gx, 0.35, gz + 0.16, 1.44, 0.31, 0, sign)
    b.wall(gx, 1.53, gz - 0.16, 1.42, 1.9, pi, ad)
    b.wall(gx, 0.35, gz - 0.16, 1.44, 0.31, pi, sign)
    contact(b, gx, 0, gz, 2.35, 1.55)
    b.block(-6.83, 0.56, -5.24, 1.16, 1.12, 3.92, silver)
    b.block(-6.83, 1.15, -5.24, 1.24, 0.08, 3.98, red, steel)
    b.wall(
      -6.235,
      0.73,
      -5.24,
      2.83,
      0.59,
      pi / 2,
      umedaFaceMaterial({ jp: 'ご案内', en: 'INFORMATION', icons: ['info'] }, 2.83, 0.59, 'hep', 'HEP FIVE Info'),
    )
    b.block(-6.63, 1.48, -5.18, 0.12, 0.55, 0.78, dark)
    b.block(6.9, height / 2, -4.14, 1.33, height, 3.22, 0x5f7786, glass)
    for (const z of [-5.64, -4.14, -2.64]) b.block(6.28, height / 2, z, 0.11, height, 0.12, silver, steel)
    for (const z of [-4.87, -3.41]) b.block(6.27, 1.36, z, 0.07, 2.72, 1.4, silver, steel)
    b.wall(6.22, 3.24, -4.14, 2.98, 0.65, -pi / 2, sign)
    // HEP FIVE "BEYOND KAWAII CHRISTMAS 2026" — 6.8 m Hokkaido Tokachi live fir tree
    // decorated in pastel-kawaii ornaments & fairy lights on the 1F entrance forecourt.
    const { u: tx, v: tz } = hepTree
    const coneGeo = new T.CylinderGeometry(0.32, 1, 1, 16)
    const pastel = [0xffb7d5, 0x9be8d8, 0xd4b5ff, 0xffe394, 0x9cd8ff, 0xf24b60]
    contact(b, tx, 0.014, tz, 4.4, 4.4)
    b.pipe(tx, 0, tz, tx, 0.24, tz, 1.82, 0xf7eef2)
    b.pipe(tx, 0.24, tz, tx, 0.3, tz, 1.76, 0xffd5e6, glow)
    b.pipe(tx, 0.3, tz, tx, 0.54, tz, 1.72, red)
    b.pipe(tx, 0.54, tz, tx, 0.6, tz, 1.74, 0xfff4f8)
    for (let tier = 0; tier < 9; tier++) {
      const f = tier / 8
      const y0 = 0.64 + tier * 0.62
      const h = 0.78 - f * 0.1
      const r = 1.56 * (1 - f * 0.8)
      b.block(tx, y0 + h * 0.5, tz, r, h, r, tier % 2 === 0 ? 0x1e543a : 0x266345, solid, tier * 0.42, 0, 0, coneGeo)
      b.pipe(tx, y0 + 0.06, tz, tx, y0 + 0.11, tz, r * 0.99, tier % 2 === 0 ? 0xffe49c : 0xffcce2, glow)
      const nOrn = Math.max(5, 13 - tier)
      for (let k = 0; k < nOrn; k++) {
        const a = (k / nOrn) * tau + tier * 0.5
        const ox = tx + Math.cos(a) * (r * 0.92)
        const oz = tz + Math.sin(a) * (r * 0.92)
        const col = pastel[(tier * 3 + k) % pastel.length]
        b.dot(ox, y0 + 0.24, oz, 0.125, 0.125, 0.125, col, k % 3 === 0 ? glow : steel)
      }
    }
    // Luminous pastel-gold star topper at y = 6.72 m
    b.block(tx, 6.72, tz, 0.12, 0.68, 0.09, 0xfff0b2, glow)
    b.block(tx, 6.72, tz, 0.68, 0.12, 0.09, 0xfff0b2, glow)
    b.block(tx, 6.72, tz, 0.09, 0.68, 0.12, 0xfff0b2, glow)
    b.dot(tx, 6.72, tz, 0.26, 0.26, 0.26, 0xfff9e6, glow)
    // Pastel holiday gift parcels around the tree base
    for (const [dx, dz, gw, gh, col] of [
      [-1.08, 0.68, 0.44, 0.38, 0xffb7d5],
      [1.04, 0.72, 0.42, 0.34, 0x9be8d8],
      [-0.78, -1.04, 0.4, 0.36, 0xd4b5ff],
      [0.84, -0.96, 0.46, 0.4, 0xffe394],
    ] as const) {
      b.block(tx + dx, 0.6 + gh * 0.5, tz + dz, gw, gh, gw, col)
      b.block(tx + dx, 0.6 + gh * 0.5, tz + dz, gw + 0.02, gh + 0.016, 0.055, red, steel)
    }
    // Illuminated bilingual stage plaque facing the forecourt approach (+z)
    b.block(tx, 0.54, tz + 1.82, 1.44, 0.52, 0.06, 0x38202c, steel)
    b.wall(
      tx,
      0.54,
      tz + 1.856,
      1.36,
      0.46,
      0,
      signMaterial(
        'hep-christmas-2026-plaque',
        1.36,
        0.46,
        (c, w, h) => {
          c.fillStyle = '#331a29'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = '#ffb7d5'
          c.lineWidth = 4
          c.strokeRect(4, 4, w - 8, h - 8)
          label(c, 'HEP FIVE  BEYOND KAWAII CHRISTMAS 2026', w * 0.5, h * 0.29, h * 0.19, '#ffdf9e', 800, 'center', w * 0.92)
          label(c, '北海道・十勝産 生木クリスマスツリー', w * 0.5, h * 0.59, h * 0.17, '#ffffff', 680, 'center', w * 0.92)
          label(c, '2026.11.6 – 12.25   HEP FIVE 1F', w * 0.5, h * 0.85, h * 0.13, '#ffcce2', 580, 'center', w * 0.92)
        },
        { pxPerMeter: 300, lit: true, name: 'HEP FIVE Christmas 2026 plaque', theme: 'hep', role: 'directory' },
      ),
    )
  } else {
    for (let i = 0; i < 64; i++) {
      const a = i * 0.52,
        x = Math.sin(a) * 2.5,
        z = -10 + Math.cos(a) * 4
      const y = 6 + 0.065 * i
      b.pipe(x, y, z, x, height - 0.1, z, 0.029, 0xab9475, steel)
      b.pipe(x, y, z, x, y + 1.15, z, 0.096, warm, glow)
    }
  }
  const update = mens ? undefined : clock(b)
  b.finish()
  return update
}

export function hep(section: (site: typeof five, range: number, world?: boolean) => T.Group) {
  const spin = ferrisWheel(section(axle, 1040))
  const streets = new Batch(section(five, 955, true))
  const nearby = section(five, 245, true)
  const b = new Batch(nearby)
  const fashion = mall(streets, b, false)
  const mens = mall(streets, b, true)
  const facade = section(five, 955)
  const interior = section(five, 180)
  const updateClock = atrium(facade, interior, false, fashion)
  atrium(section(navio, 955), section(navio, 180), true, mens)
  for (const [x, z] of streetLights) {
    b.pipe(x, 0, z, x, 4.7, z, 0.14, dark, steel)
    b.pipe(x, 4.7, z, x, 5.24, z, 0.32, warm, glow)
    b.pipe(x, 5.24, z, x, 5.36, z, 0.52, dark, steel)
    contact(b, x, 0, z, 1.1, 1.1)
  }
  streets.finish()
  b.finish()
  return (time: number) => {
    spin(time, nearby.visible)
    if (interior.visible) updateClock?.(time)
  }
}
