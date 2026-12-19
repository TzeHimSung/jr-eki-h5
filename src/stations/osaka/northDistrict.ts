import * as T from 'three'
import { Batch, contact, dark, glass, glow, solid, steel, steelGray, warm } from '../../core/art.ts'
import { umedaFaceMaterial } from './signage/index.ts'
import { busGlass } from './forecourtLayout.ts'
import { parkPaths } from './parkPaving.ts'
import type { Pos } from '../../core/world.ts'
import { beds, guides, lanterns } from './northFixtures.ts'

const pi = Math.PI
function terminal(b: Batch) {
  // The bus road has a clear line of travel up to the two crossings.
  for (const [x0, x1] of busGlass) {
    for (let j = x0; j < x1; j += 2.6) {
      const len = Math.min(x1 - j, 2.6)
      b.block(j + len * 0.5, 1.02, -102.5, len, 2.13, 0.075, 0x9ebfcf, glass)
      b.block(j + len * 0.5, 1.97, -102.5, len, 0.077, 0.09, steelGray, steel)
      b.block(j, 1.07, -102.5, 0.091, 2.15, 0.087, steelGray, steel)
    }
  }
  for (let j = 0; j < 15; j++) {
    const x = -112 + j * 6.2
    b.block(x, 2.61, -77, 0.71, 5.68, 0.72, 0x8a8277)
    b.block(x, 5.55, -77, 6.2, 0.52, 3.82, 0x8a8277)
    b.block(x, 5.26, -78.59, 5.82, 0.06, 0.13, warm, glow)
  }
}

function planting(b: Batch) {
  for (const [x, z, w, d] of beds) {
    b.block(x, 0.21, z, w, 0.42, d, 0x837f72)
    b.block(x, 0.39, z, w + 0.04, 0.14, d + 0.04, 0xcebca3)
    b.block(x, 0.47, z, w - 0.48, 0.04, d - 0.48, 0x423937)
    contact(b, x, 0, z, w + 2.3, d + 2.3)
    for (const side of [-1, 1]) {
      b.block(x, 0.28, z + (side * d) / 2, w - 0.4, 0.034, 0.042, warm, glow)
      b.block(x + (side * w) / 2, 0.28, z, 0.042, 0.034, d - 0.4, warm, glow)
    }
  }
  for (const [x, z] of lanterns) {
    b.pipe(x, 0, z, x, 0.49, z, 0.29, 0x383d43)
    b.pipe(x, 0.45, z, x, 4.54, z, 0.116, 0x30373d)
    b.pipe(x, 4.28, z, x, 4.95, z, 0.32, warm, glow)
    for (const y of [4.25, 4.63, 4.96]) b.pipe(x, y, z, x, y + 0.048, z, 0.39, dark)
    b.pipe(x, 5.01, z, x, 5.11, z, 0.7, dark)
    contact(b, x, 0.02, z, 1.1, 1.1)
  }
}

function plaza(b: Batch) {
  // Linear guides to the north stairs, B1 entrance, arcade and park.
  for (const [x, z, X, Z] of [
    [-34, -68, -34, -120],
    [-34, -120, -34, -143],
    [-34, -143, -31.6, -147],
    [-79, -120, -34, -120],
    [-79, -120, -104, -120],
    [-104, -120, -119, -134],
    [-119, -134, -145, -151],
    [-157, -70, -157, -127],
  ]) {
    const len = Math.hypot(X - x, Z - z),
      angle = Math.atan2(X - x, Z - z)
    b.block((x + X) / 2, 0.025, (z + Z) / 2, 0.32, 0.042, len, 0xe3ae2f, solid, angle)
    for (const o of [-0.11, -0.036, 0.036, 0.11])
      b.block(
        (x + X) / 2 + o * Math.cos(angle),
        0.051,
        (z + Z) / 2 - o * Math.sin(angle),
        0.025,
        0.012,
        len,
        0xffcf53,
        solid,
        angle,
      )
    b.block(x, 0.061, z, 0.53, 0.013, 0.53, 0xffc447)
  }
  for (const [i, [x, z]] of guides.entries()) {
    const sign = i < 2 ? 'うめきた広場' : 'うめきた公園'
    const sub = i < 2 ? 'UMEKITA PLAZA' : 'UMEKITA PARK'
    const head = umedaFaceMaterial({ jp: sign, en: sub, align: 'center' }, 1.37, 0.36, 'grandGreen', `North totem ${sign}`)
    b.block(x, 1.24, z, 1.46, 2.48, 0.26, 0x203936, steel)
    for (const side of [-1, 1]) {
      const angle = side < 0 ? pi : 0
      b.wall(x, 2.23, z + 0.14 * side, 1.37, 0.36, angle, head)
      b.wall(
        x,
        1.77,
        z + 0.14 * side,
        1.37,
        0.35,
        angle,
        umedaFaceMaterial(
          {
            jp: 'JR大阪駅',
            en: 'JR Osaka Station',
            badges: ['JR'],
            arrow: side < 0 ? 'up' : 'uturnLeft',
          },
          1.37,
          0.35,
          'umedaTransit',
          `North totem JR ${side < 0 ? 'ahead' : 'behind'}`,
        ),
      )
      b.wall(
        x,
        1.36,
        z + 0.14 * side,
        1.37,
        0.35,
        angle,
        umedaFaceMaterial(
          {
            jp: 'グランフロント大阪',
            en: 'Grand Front Osaka',
            arrow: side < 0 ? 'left' : 'right',
          },
          1.37,
          0.35,
          'grandFront',
          `North totem GFO ${side < 0 ? 'left' : 'right'}`,
        ),
      )
      b.block(x, 0.83, z + side * 0.14, 1.39, 0.032, 0.032, warm, glow)
    }
  }
  // Jets sit inside the surveyed shallow basin on the north edge of the lawn.
  for (const side of [-1, 1]) {
    for (let i = -8; i <= 8; i++) {
      const x = -200.5 + 1.29 * i,
        h = 1.25 + 2.14 * Math.cos((i * pi) / 17) ** 2
      const y = (t: number) => 0.02 + 4 * h * t * (1 - t),
        z = (t: number) => -297.2 - 0.28 * i + side * (2.3 - 2.2 * t)
      for (let j = 0; j < 12; j++) {
        const t = j / 12,
          u = (j + 1) / 12
        b.pipe(x, y(t), z(t), x, y(u), z(u), 0.045, 0xa8dbeb, glow)
      }
      b.pipe(x, 0.01, z(0), x, 0.11, z(0), 0.2, 0xb6f9ff, glow)
    }
  }
}

export function northDistrict(scene: T.Scene) {
  const sectors: { group: T.Group; x: number; z: number; radius: number }[] = []
  function sector(x: number, z: number, radius: number) {
    const group = new T.Group()
    scene.add(group)
    sectors.push({ group, x, z, radius })
    return new Batch(group)
  }
  const station = sector(-62, -84, 325)
  terminal(station)
  station.finish(205)
  const park = sector(-153, -216, 225)
  parkPaths(sector(-145, -320, 347).parent)
  plaza(park)
  park.finish(125)
  const greens = sector(-136, -210, 208)
  planting(greens)
  greens.finish(100)
  return (p: Pos) => {
    for (const { group, x, z, radius } of sectors)
      group.visible = p.y >= -1 && Math.hypot(x - p.x, z - p.z) < radius
  }
}
