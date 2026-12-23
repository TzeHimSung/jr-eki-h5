import * as T from 'three'
import { Batch, canvas, glass, glow, railing, random, steel, warm } from '../../../core/art.ts'
import { ribbedMetal } from './atriumLining.ts'

const pi = Math.PI
const frame = 0x493d36
const fin = ribbedMetal('Atrium west fins', ['#152d32', '#415655', '#283e40', '#152d32'], 32, true)
const granite = new T.MeshStandardMaterial({
  roughness: 0.72,
  emissive: 0x413730,
  map: canvas(512, 512, (c) => {
    const rng = random(1271)
    c.fillStyle = '#cdc2b5'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 28000; j++) {
      c.fillStyle = rng() < 0.53 ? '#3e342d47' : '#fff9ef77'
      c.fillRect(512 * rng(), 512 * rng(), 1 + 4 * rng(), 1 + 2 * rng())
    }
    c.fillStyle = '#6a6159'
    c.fillRect(0, 0, 512, 3)
    c.fillRect(0, 0, 3, 512)
    c.fillStyle = '#ede7db'
    c.fillRect(0, 3, 512, 1)
    c.fillRect(3, 0, 1, 512)
  }),
})

// The inset back wall sits behind real jambs, mullions, glazing and rails.
// Mix lit retail, shaded bays and drawn curtains without assuming tenants.
const rooms = new T.MeshBasicMaterial({
  name: 'Atrium east rooms',
  map: canvas(1792, 640, (c) => {
    const rng = random(812)
    const light = c.createLinearGradient(0, 0, 0, 640)
    for (const [i, color] of ['#251914', '#734529', '#c48c61', '#3e2c27', '#6f4d36', '#191517'].entries())
      light.addColorStop(i / 5, color)
    c.fillStyle = light
    c.fillRect(0, 0, 1792, 640)
    for (let j = 0; j < 7; j++) {
      const x = j * 256
      if (j === 0 || j === 4) {
        for (let k = 0; k < 32; k++) {
          c.fillStyle = k % 2 ? '#65574e' : '#ad8e73'
          c.fillRect(x + k * 8, 0, 8, 640)
        }
        continue
      }
      c.fillStyle = '#211716'
      c.fillRect(x, 54, 256, 9)
      for (const u of [48, 162]) {
        const pool = c.createRadialGradient(x + u, 97, 7, x + u, 97, 163)
        pool.addColorStop(0, '#fff6cd')
        pool.addColorStop(0.23, '#ffd2907a')
        pool.addColorStop(1, '#ffc16e00')
        c.fillStyle = pool
        c.fillRect(x, 0, 256, 290)
        c.fillStyle = '#463029'
        c.fillRect(x + u, 51, 6, 34)
        c.fillStyle = '#fff9d4'
        c.fillRect(x + u - 12, 83, 32, 12)
      }
      if (j === 3 || j === 5) {
        for (const row of [247, 357, 467]) {
          c.fillStyle = '#4a2e23'
          c.fillRect(x + 14, row, 233, 10)
          c.fillStyle = '#ffe5b7'
          c.fillRect(x + 18, row + 11, 218, 4)
          for (let h = 0; h < 5; h++) {
            c.fillStyle = ['#413636', '#ab745a', '#fff5dd', '#bba090'][Math.floor(4 * rng())]
            const height = 19 + rng() * 47
            c.fillRect(x + 18 + 45 * h, row - height, 36, height)
          }
        }
      } else {
        c.fillStyle = '#291f20'
        c.fillRect(x + 12, 192, 236, 7)
        for (let i = 0; i < 14; i++) {
          c.fillStyle = ['#aca28b', '#795644', '#332d31', '#d3c1a0'][Math.floor(rng() * 4)]
          c.fillRect(x + 11 + 16 * i, 201 + rng() * 14, 14, 169 + 71 * rng())
        }
      }
    }
    const shadow = c.createLinearGradient(0, 0, 0, 640)
    shadow.addColorStop(0, '#221d1adf')
    shadow.addColorStop(0.13, '#4e413d00')
    shadow.addColorStop(0.65, '#25202131')
    shadow.addColorStop(1, '#211c1cfa')
    c.fillStyle = shadow
    c.fillRect(0, 0, 1792, 640)
  }),
})

const projection = ribbedMetal('Atrium gallery eaves', ['#6b6058', '#afa396', '#6b6058'], 16)
const disc = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const eave = new T.PlaneGeometry()

export function galleryWall(b: Batch, sign: number) {
  const east = sign > 0
  const x = east ? 19.25 : -26.4
  const rng = random(east ? 677 : 531)
  const yaw = (-sign * pi) / 2
  const [a, end] = east ? [-71.39, -65.43] : [-76, -71.24]
  for (let i = 0; i < 6; i++) {
    const y = 12 + i * 4.5
    const bands = east ? 0x897667 : 0xbda786
    // On 3F east (i===0), stop the gallery wall at z=-65.2 to open the portal
    // into the public 3F East Sky Corridor (z∈[-65.0,-59.25]). On 4F east
    // (i===1), stop the deep backing slab at z=-65.2 so it does not protrude
    // east into the 3F corridor portal ceiling.
    const eastPortal = east && i === 0
    const southEnd = eastPortal ? -65.2 : -62
    const backEnd = east && i === 1 ? -65.2 : -62
    // On 5F east (i===2, y=21.0, backing slab y∈[19.78, 21.00]), split the deep
    // dark backing slab around the Atrium Lift 5F lobby (z∈[-76.2, -68.4]) so it
    // never drops a low pitch-black overhang over the 5F lift header.
    const backSpans: readonly [number, number][] =
      east && i === 2
        ? [
            [-104, -76.2],
            [-68.4, backEnd],
          ]
        : [[-104, backEnd]]
    for (const [b0, b1] of backSpans) {
      b.block(x + sign * 1.71, y - 0.61, (b0 + b1) / 2, 3.62, 1.22, b1 - b0, frame)
    }
    for (const v of [-1.192, -0.048]) {
      if (east && (i === 2 || i === 4)) {
        b.block(x - sign * 0.154, y + v, (-104 + -76.2) / 2, 0.132, 0.041, 27.8, 0xb6aa9d, steel)
        b.block(x - sign * 0.154, y + v, (-68.4 + -62) / 2, 0.132, 0.041, 6.4, 0xb6aa9d, steel)
      } else {
        b.block(x - sign * 0.154, y + v, -83, 0.132, 0.041, 42, 0xb6aa9d, steel)
      }
    }
    const spans =
      east && i === 0
        ? [[-104, -76.2]]
        : east && (i === 1 || i === 2)
          ? [
              [-104, -76.2],
              [-68.4, southEnd],
            ]
          : i === 3
            ? [
                [-104, east ? -76.2 : a],
                [end, -62],
              ]
            : [[-104, southEnd]]
    for (const [lo, hi] of spans) {
      const width = hi - lo
      const n = Math.ceil(width / 7)
      for (let j = 0; j < n; j++) {
        const z = lo + ((j + 0.5) * width) / n
        const lit = east ? (i + j) % 5 !== 1 : (i + j) % 4 === 1
        const inset = z < -77 ? 0.366 : 0.084
        b.wall(
          x + sign * inset,
          y + 1.61,
          z,
          width / n,
          3.31,
          yaw,
          lit ? rooms : fin,
          !lit || (i + j) % 3 ? 0xffffff : 0xc3a69a,
        )
        b.wall(x - sign * 0.156, y + 1.61, z, width / n, 3.31, yaw, glass, lit ? 0x827975 : 0x637f7e)
        b.block(x - sign * 0.067, y + 0.087, z, 0.35, 0.174, width / n, 0x342e2b, steel)
        if (lit) {
          b.block(x - sign * 0.099, y + 2.947, z, 0.048, 0.052, width / n, 0x4e423b)
          for (const dz of [-1.26, 1.26]) {
            b.pipe(x, y + 3.1, z + dz, x, y + 2.894, z + dz, 0.071, 0x353132, steel)
            b.pipe(x, y + 2.894, z + dz, x, y + 2.727, z + dz, 0.138, frame)
            b.pipe(x, y + 2.728, z + dz, x, y + 2.707, z + dz, 0.118, warm, glow)
          }
        }
      }
      const panes = Math.ceil(width / 1.405)
      for (let k = 0; k <= panes; k++) {
        const z = lo + (k * width) / panes
        b.block(x - sign * 0.161, y + 1.61, z, 0.188, 3.34, 0.048, frame, steel)
        b.block(x - sign * 0.257, y + 1.61, z, 0.019, 3.34, 0.024, 0xb7a493, steel)
      }
    }
    for (let j = 0; j < 24; j++) {
      const z = -103.125 + 1.75 * j
      if (east && i === 2 && z > -76.2 && z < -68.4) continue
      b.block(
        x - sign * 0.151,
        y - 0.61,
        z,
        0.08,
        1.086,
        1.73,
        rng() > 0.65 ? bands : east ? 0x807365 : 0xcab69f,
        granite,
      )
    }
    // Projecting balconies at the north mouth. Keep the underside at the
    // original height; recessed fittings have no footprint on the retail floor.
    const front = x - sign * 3.01
    b.block(x - sign * 1.49, y - 0.61, -96.65, 2.99, 1.22, 14.7, bands, granite)
    b.block(front, y - 1.09, -96.65, 0.057, 0.036, 14.7, 0x6f665d, steel)
    b.block(x - sign * 1.52, y - 1.233, -96.65, 2.978, 14.705, 1, 0xffffff, projection, 0, pi / 2, 0, eave)
    railing(b, x - sign * 2.91, y, -104, x - sign * 2.91, -89.3)
    railing(b, x - sign * 2.91, y, -89.3, x, -89.3)
    for (let z = -103.2; z < -89.3; z += 2.1) {
      b.block(front, y - 0.63, z, 0.022, 1.18, 0.024, 0x71665b)
      for (const [h, c] of [
        [0, 0x574d44],
        [0.016, 0xffedce],
      ]) {
        const size = h ? 0.123 : 0.174
        b.block(x - sign * 2.19, y - 1.246 - h, z, size, 0.022, size, c, h ? glow : steel, 0, 0, 0, disc)
      }
    }
  }
  for (const z of [-103.46, -89.44, -80.64, east ? -72.19 : -70.57, -63.17]) {
    // Keep the east 3F corridor portal clear below y=16.5, and leave clean lobby
    // doorways on 3F (11.85..15.3), 5F (17.85..21.2) and 7F (25.85..29.2) for the Atrium lift.
    const lifted = east && z === -63.17
    const liftLobbyPier = east && z === -72.19
    const segments: readonly [number, number][] = liftLobbyPier
      ? [
          [10.79, 11.85],
          [15.3, 17.85],
          [21.2, 25.85],
          [29.2, 38.73],
        ]
      : [[lifted ? 16.4 : 10.79, 38.73]]
    for (const [y0, y1] of segments) {
      b.block(x, (y0 + y1) / 2, z, 0.74, y1 - y0, 1.12, frame)
      for (let y = y0 + 0.45; y < y1 - 0.05; y += 0.9) {
        b.block(x - sign * 0.043, y, z, 0.78, Math.min(0.89, y1 - y), 1.147, 0xfff7e8, granite)
      }
    }
  }
}
