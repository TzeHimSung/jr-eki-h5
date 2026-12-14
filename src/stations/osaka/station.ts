import { posters } from './posters.ts'
import * as T from 'three'
import {
  Batch,
  board,
  halo,
  canvas,
  contact,
  dark,
  glass,
  glow,
  greenery,
  hanging,
  label,
  railing,
  rand,
  solid,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import { tower } from './environment.ts'

function clock(b: Batch, x: number, z: number, gold: boolean) {
  const goldColor = gold ? 0xedaf45 : 0xd6dfec
  const rim = gold ? 0xffd265 : 0xefefef
  contact(b, x, 18, z, 5, 4)
  for (let i = 0; i < 4; i++) {
    const s = 1.48 - i * 0.27
    b.block(x, 18.13 + i * 0.24, z, s, 0.25, s, 0x212a37, steel)
    b.block(x, 18.24 + i * 0.24, z, s + 0.02, 0.027, s + 0.02, rim, steel)
  }
  b.pipe(x, 18.88, z, x, 24.7, z, 0.24, dark, steel)
  b.pipe(x, 20.8, z, x, 24.78, z, 0.19, goldColor, steel)
  for (const y of [19, 19.25, 21.25, 21.42, 24.64]) b.pipe(x, y, z, x, y + 0.105, z, 0.37, goldColor, steel)
  const dial = canvas(768, 768, (c) => {
    c.translate(384, 384)
    c.fillStyle = '#fff5e2'
    c.fillRect(-384, -384, 768, 768)
    c.fillStyle = '#211e29'
    for (let i = 0; i < 60; i++) {
      c.fillRect(-2, -366, 4, i % 5 ? 12 : 24)
      c.rotate(Math.PI / 30)
    }
    for (const hour of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']) {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 74px Georgia'
      c.fillText(hour, 0, -289)
      c.rotate(Math.PI / 6)
    }
    for (const [angle, len, w] of [
      [6.3 / 6, 192, 19],
      [18 / 30, 266, 13],
    ]) {
      c.save()
      c.rotate(angle * Math.PI)
      c.beginPath()
      c.moveTo(0, -len)
      c.lineTo(w, -len * 0.66)
      c.lineTo(w * 0.35, 41)
      c.lineTo(-w * 0.35, 41)
      c.lineTo(-w, -len * 0.66)
      c.fill()
      c.restore()
    }
    c.beginPath()
    c.arc(0, 0, 18, 0, Math.PI * 2)
    c.fill()
  })
  const badge = canvas(512, 512, (c) => {
    c.fillStyle = gold ? '#edb842' : '#b9c6cb'
    c.fillRect(0, 0, 512, 512)
    c.strokeStyle = '#283241'
    c.lineWidth = 13
    c.beginPath()
    c.arc(256, 137, 55, 0, 7)
    c.stroke()
    for (const [i, t] of ['OSAKA', 'STATION', 'C I T Y'].entries())
      label(c, t, 256, 253 + i * 58, 48, '#263245', 650, 'center')
  })
  const disks = [dial, badge].map((map) => new T.MeshBasicMaterial({ map }))
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 - 0.41,
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    const mesh = new T.Mesh(new T.CircleGeometry(0.982, 64), disks[i % 2])
    mesh.rotation.y = angle
    mesh.position.set(x + dx * 1.218, 23, z + dz * 1.218)
    b.parent.add(mesh)
    b.block(
      x + dx * 1.05,
      23,
      z + dz * 1.05,
      1,
      1,
      1,
      goldColor,
      steel,
      angle,
      Math.PI / 2,
      0,
      new T.CylinderGeometry(1.105, 1.105, 0.325, 52),
    )
    for (const radius of [0.99, 1.06, 1.112])
      b.block(
        x + dx * 1.217,
        23,
        z + dz * 1.217,
        1,
        1,
        1,
        rim,
        steel,
        angle,
        0,
        0,
        new T.TorusGeometry(radius, 0.029, 8, 52),
      )
  }
  b.dot(x, 24.95, z, 0.48, 0.48, 0.48, 0xffdf91, glow)
  halo(b.parent, x, 24.95, z + 0.27, 2.9)
  const lamp = new T.PointLight(0xffbc5c, 18, 7)
  lamp.position.set(x, 21.9, z + 1.85)
  b.parent.add(lamp)
}
function canopy(b: Batch) {
  const iron = 0xb8c4cf,
    blue = 0x606e85
  const y = (z: number) => 36 - z * 0.17
  const slope = Math.atan(0.17)
  for (let x = -72; x <= 72; x += 12) {
    b.pipe(x, y(-42) - 3, -42, x, y(42) - 3, 42, 0.38, iron)
    for (const k of [-1.48, 1.48]) b.pipe(x + k, y(-42), -42, x + k, y(42), 42, 0.27, iron)
    for (let i = 0; i < 14; i++) {
      const z = -42 + 6 * i
      for (const k of [-1.48, 1.48]) {
        b.pipe(x, y(z + 3) - 3, z + 3, x + k, y(z), z, 0.125, iron)
        b.pipe(x, y(z + 3) - 3, z + 3, x + k, y(z + 6), z + 6, 0.125, iron)
      }
      b.pipe(x - 1.48, y(z), z, x + 1.48, y(z), z, 0.13, iron)
      if (i % 2 === 0) {
        b.block(x, y(z) - 3.32, z, 2.6, 0.085, 0.4, 0xfff6dc, glow)
      }
    }
    if (x < 72) {
      b.block(x + 6, 36.55, 0, 7.7, 0.16, 85.27, 0x526278, solid, 0, slope)
      for (let j = -3; j <= 3; j++) b.block(x + 6 + j, 36.38, 0, 0.09, 0.16, 85.2, blue, solid, 0, slope)
      for (const w of [0.05, 2.1, 9.88]) b.block(x + w, 36.21, 0, 0.12, 0.24, 85.22, iron, solid, 0, slope)
    }
    if (Math.abs(x) > 12)
      for (const z of [-39, 39]) {
        for (const dz of [-5, 5]) b.pipe(x, 18.2, z, x, y(z + dz) - 3, z + dz, 0.46, iron)
        b.pipe(x, 9, z, x, 18.8, z, 0.75, blue)
      }
  }
  for (let z = -42; z <= 42; z += 3) {
    b.block(0, y(z) + 0.07, z, 144, 0.24, 0.17, iron)
    if (z % 12 === 0) {
      b.block(0, y(z) - 3, z, 144, 0.24, 0.24, iron)
      for (let x = -72; x < 72; x += 6) {
        b.pipe(x, y(z) - 3, z, x + 3, y(z), z, 0.115, iron)
        b.pipe(x + 6, y(z) - 3, z, x + 3, y(z), z, 0.115, iron)
      }
    }
  }
}
function plaza(b: Batch) {
  clock(b, 5, 3, true)
  clock(b, -5, -22, false)
  for (const side of [-1, 1]) {
    const x = side * 11
    railing(b, x, 18, -34, x, 34)
    railing(b, x, 18, -34, side * 4, -34)
    railing(b, side * 10, 12, -52, side * 10, 50)
    railing(b, side * 10, 12, -52, side * 4, -52)
    railing(b, side * 10, 12, 50, side * 4, 50)
    b.block(x * 0.83, 18.015, 0, 0.17, 0.009, 68, 0xe9bb68)
    b.block(x * 0.83 - 0.31 * side, 18.015, 0, 0.035, 0.01, 68, 0xc89f4b)
    for (const z of [-13.5, 18.5, 27.5]) {
      const X = side * 9
      b.block(X, 18.32, z, 1.76, 0.64, 2.75, 0x453d3d)
      b.block(X, 18.65, z, 1.78, 0.04, 2.77, 0x3d4530)
      for (let j = 0; j < 9; j++)
        b.block(X - side * 0.92, 18.49, z + (j - 4) * 0.294, 0.36, 0.12, 0.28, 0xb97945)
      b.block(X - side * 0.9, 18.28, z, 0.05, 0.042, 2.7, warm, glow)
      greenery(b, X, 18.53, z, 0.81)
      for (let k = 0; k < 100; k++)
        b.dot(
          X + rand() * 1.48 - 0.74,
          18.7 + rand() * 0.19,
          z + rand() * 2.46 - 1.23,
          0.24,
          0.22,
          0.21,
          k % 7 ? 0x54803c : 0xf7e698,
          solid,
          true,
        )
    }
    // Suspended strip lights and framed exhibition posters along the railing.
    for (const z of [-28, -6, 9, 23]) {
      const X = side * 10.65
      b.block(X, 19.38, z, 0.13, 2.76, 1.29, dark, steel)
      for (const d of [-1, 1])
        b.wall(X + d * 0.07, 19.63, z, 1.21, 1.71, (d * Math.PI) / 2, posters[Math.abs(z) % 5])
      b.block(X, 20.78, z, 0.17, 0.04, 1.32, warm, glow)
    }
    for (let i = -33; i <= 33; i += 3) {
      b.block(side * 10.4, 18.02, i, 0.22, 0.02, 0.09, warm, glow)
      b.block(side * 10.55, 17.38, i, 0.45, 1.18, 0.41, steelGray, steel)
    }
    // Arrival piers in front of the north and south station buildings.
    const z = side * 39
    for (let i = -8; i <= 8; i++) {
      const X = i * 8
      if (Math.abs(X) < 16) continue
      b.block(X, 15, z, 0.82, 29, 0.84, 0x76879a)
      for (let j = 0; j < 5; j++) {
        b.block(X + 4, 10.3 + j * 4.08, z, 7.93, 3.6, 0.25, 0x283d56, steel)
        b.block(X + 4, 8.4 + j * 4.08, z, 7.97, 0.44, 0.68, 0x9aa1ae)
        b.block(X + 4, 11.81 + j * 4.08, z - side * 0.2, 7.72, 0.089, 0.2, j % 2 ? warm : 0xeef6ff, glow)
        for (let k = 1; k <= 4; k++) {
          b.block(X + k * 1.6, 10.2 + j * 4.08, z - side * 0.2, 0.09, 3.86, 0.1, 0x93a5b3, steel)
          b.block(
            X + k * 1.6 - 0.79,
            10.6 + j * 4.08,
            z - side * 0.16,
            1.48,
            2,
            0.05,
            rand() > 0.5 ? 0xffdb9f : 0x91adc9,
            glow,
          )
        }
      }
    }
  }
  railing(b, -11, 18, 34, 11, 34)
  const face = canvas(2048, 256, (c) => {
    c.fillStyle = '#152236'
    c.fillRect(0, 0, 2048, 256)
    label(c, 'OSAKA   STATION   CITY', 1024, 115, 156, '#f7f4dc', 600, 'center', 1910)
    c.fillStyle = '#eda642'
    c.fillRect(0, 243, 2048, 13)
  })
  const mark = new T.MeshBasicMaterial({ map: face })
  for (const s of [-1, 1]) {
    const z = 37 * s
    b.block(0, 27.8, z, 36, 4.9, 0.97, 0x1b2f40)
    b.wall(0, 27.8, z - s * 0.49, 34.8, 4.35, s < 0 ? 0 : Math.PI, mark)
    for (const x of [-15, -12, 12, 15]) {
      b.block(x, 21, z, 0.42, 20, 0.66, steelGray, steel)
      b.block(x, 21, z - s * 0.5, 0.052, 11, 0.08, warm, glow)
    }
    for (const x of [-24, 24])
      b.wall(x, 21.6, z - s * 0.77, 7.2, 10.3, s < 0 ? 0 : Math.PI, posters[x < 0 ? 1 : 0])
  }
  for (let x = -30; x <= 30; x += 6) if (Math.abs(x) > 10) b.block(x, 15.86, -48, 1, 6.4, 0.79, 0x61717e)
  hanging(b, 0, 21.43, -30, '連絡橋口  ・  中央北口', 'Bridge Gate   /   North Gate', '↘', 0, 7)
  hanging(b, -6, 15.24, 4, '大阪駅  連絡橋口', 'Osaka Station    JR Lines', '→', 0, 6, '#62b6ff')
  // Graphic inlays in the stone pavement.
  for (const x of [-3.6, 3.6])
    for (let z = -32; z < 34; z += 3) {
      b.block(x, 18.014, z, 0.075, 0.01, 2.94, 0xc3a26d, steel)
      b.block(x, 18.016, z + 1.43, 0.23, 0.01, 0.105, 0xf5d490, glow)
    }
}
function platforms(b: Batch) {
  for (let z = -30; z <= 30; z += 10) {
    const t = z + 2
    b.block(0, 4.45, z - 2, 208, 1.16, 9.9, 0x263243)
    for (const dz of [-0.73, 0.73]) b.block(0, 5.2, z + dz, 210, 0.18, 0.135, 0x95a3ad, steel)
    for (let i = -96; i < 100; i += 1.1) b.block(i, 5.09, z, 0.23, 0.17, 2.4, 0x524e4b)
    for (const x of [-97, 97]) {
      b.block(x, 3, t + 2.7, 0.8, 16, 0.91, dark)
      b.block(x, 10.92, t, 0.84, 0.97, 11, dark)
    }
    b.block(0, 5.6, t + 2.8, 201, 1, 5.6, 0x99a4ac)
    b.block(0, 6.11, t + 0.34, 201, 0.035, 0.36, 0xfab03d)
    for (let x = -92; x <= 92; x += 8) {
      if (Math.abs(x) < 12) continue
      b.block(x, 8.5, t + 3, 0.23, 5, 0.31, 0xb0bbc2)
      b.block(x, 10.81, t + 3, 7.94, 0.27, 2.8, 0x768593)
      b.block(x, 10.68, t + 1.68, 6.8, 0.14, 0.14, 0xffe8c1, glow)
    }
  }
}
export function station(scene: T.Scene) {
  const b = new Batch(scene)
  plaza(b)
  canopy(b)
  platforms(b)
  for (const s of [-1, 1])
    for (const x of [-42, 42]) {
      tower(b, x, 11, s * 57, 55, 29, 30, s < 0 ? 2 : 1)
      tower(b, x, s === -1 ? 42 : 41, s * 59, 35, x * s > 0 ? 65 : 28, 21, 0)
    }
  b.finish()
}
