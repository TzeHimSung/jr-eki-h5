import * as T from 'three'
import { onDiamorStair } from '../districts/underground/diamorLayout.ts'
import { Batch, canvas, glass, glow, random, solid, steel } from '../../../core/art.ts'
import { localPoint, type Point, type Pos } from '../../../core/world.ts'
import { wallRuns } from '../../../kit/floorplan.ts'

// PLATEAU 8b67f865: the construction survey stops at 102.71 m. The
// narrower roof ring, not the long entrance wing, continues up to 46F.
const podium: Point[] = [
  [31.14, -544.15],
  [30.54, -544.8],
  [37.44, -551.07],
  [37.78, -550.69],
  [44.8, -557.07],
  [41.87, -560.3],
  [66.44, -582.58],
  [64.92, -584.25],
  [68.01, -587.05],
  [65.87, -589.41],
  [71.09, -594.15],
  [65.44, -600.37],
  [66.74, -601.54],
  [59.43, -609.6],
  [57.87, -608.17],
  [52.28, -614.33],
  [46.85, -609.41],
  [45.11, -611.32],
  [42.18, -608.66],
  [40.76, -610.24],
  [16.02, -587.81],
  [13.65, -590.42],
  [-20.19, -559.67],
  [10.74, -525.61],
  [16.87, -531.19],
  [16.42, -531.69],
  [24.21, -538.77],
  [24.67, -538.27],
]
const shaft: Point[] = [
  [32.13, -571.03],
  [26.51, -577.21],
  [26.04, -576.79],
  ...podium.slice(21),
  ...podium.slice(0, 4),
  [44.8, -557.08],
  [39.35, -563.08],
  [38.85, -562.63],
  [31.63, -570.57],
]
const cream = 0xe0d5c1,
  bronze = 0x806849,
  shadow = 0x252932,
  silver = 0xbfc8cb

function outline(ring: Point[]) {
  return new T.ExtrudeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))), {
    depth: 1,
    bevelEnabled: false,
  })
}

function facade(b: Batch, x: number, z: number, yaw: number) {
  function block(
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    color: number,
    m: T.Material = solid,
  ) {
    const [X, Z] = localPoint(x, z, yaw, u, v)
    b.block(X, y, Z, w, h, d, color, m, yaw)
  }
  function pane(
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    material: T.Material,
    tint = 0xffffff,
  ) {
    const [X, Z] = localPoint(x, z, yaw, u, v)
    b.wall(X, y, Z, w, h, yaw, material, tint)
  }
  return { block, pane }
}

// One bay of full-height panes. Only the finished building has lit blinds.
function glazing(lit: boolean) {
  const map = canvas(384, 192, (c) => {
    const rng = random(484)
    c.fillStyle = '#1b2531'
    c.fillRect(0, 0, 384, 192)
    for (let i = 0; i < 6; i++) {
      const x = i * 64
      const g = c.createLinearGradient(x, 0, x + 13, 192)
      g.addColorStop(0, lit ? '#8d6c58' : '#182131')
      g.addColorStop(0.21 + rng() * 0.35, lit ? '#ffdfab' : '#546774')
      g.addColorStop(0.76, lit ? '#b89b7f' : '#354657')
      g.addColorStop(1, lit ? '#584f47' : '#232d38')
      c.fillStyle = g
      c.fillRect(x + 1, 5, 61, 179)
      c.fillStyle = lit ? '#ffefc841' : '#b5dfff30'
      c.fillRect(x + 2, 6, 2, 178)
      if (lit) {
        for (let j = 0; j < 9; j++) c.fillRect(x + 6 + j * 6, 6, 3, 176)
      } else {
        c.fillStyle = '#a6c5d20e'
        c.fillRect(x + 8, 5, 18 + rng() * 17, 178)
        c.fillStyle = '#10172044'
        c.fillRect(x + 2, 123 - i * 6, 59, 61 + i * 6)
        for (let k = 0; k < 3; k++) {
          c.fillStyle = rng() < 0.37 ? '#eec3943b' : '#96b2bb39'
          c.fillRect(x + 6, 131 - i * 6 + 16 * k, 45, 2)
        }
      }
    }
  })
  return new T.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetUnits: -1 })
}

function plinth(b: Batch, detail: Batch, windows: T.Material) {
  b.block(0, -0.22, 0, 1, 1, 13.22, shadow, solid, 0, -Math.PI / 2, 0, outline(podium))
  wallRuns(podium, (x, z, yaw, len, i) => {
    const { block, pane } = facade(b, x, z, yaw)
    const fine = facade(detail, x, z, yaw)
    block(0, 12.89, 0.12, len + 0.13, 0.51, 0.59, cream)
    block(0, 5.25, 0.16, len + 0.12, 0.81, 0.62, cream)
    block(0, 0.19, 0.08, len + 0.05, 0.71, 0.32, bronze)
    if (len < 5) {
      block(0, 6.5, 0.08, len, 13, 0.23, cream)
      return
    }
    const count = Math.round(len / 8.62),
      pitch = len / count
    for (let j = 0; j < count; j++) {
      const u = pitch * (j + 0.5 - count / 2)
      const corner = ((i === 21 || i === 22) && (j === 0 || j === count - 1)) || i === 3 || i === 23
      pane(u, 2.51, 0.028, pitch - 0.27, 4.65, windows, 0x8b8280)
      block(u - pitch / 2, 6.47, 0.32, 0.98, 13.1, 0.89, cream)
      if (corner) {
        for (const h of [7.39, 10.91]) {
          pane(u, h, 0.06, pitch - 0.51, 3.39, windows)
          block(u, h - 1.65, 0.26, pitch, 0.22, 0.69, cream)
        }
      } else {
        // Pairs of recessed, pleated screens in deep black reveals.
        for (const side of [-1, 1]) {
          const offset = u + side * pitch * 0.134
          block(offset, 8.85, 0.141, pitch * 0.247, 6.02, 0.18, 0xc0ae96)
          for (let f = -4; f <= 4; f++)
            fine.block(offset + f * pitch * 0.025, 8.85, 0.256, 0.047, 6, 0.068, cream)
        }
        block(u, 5.71, 0.32, pitch - 0.86, 0.073, 0.42, 0xa4774a, glow)
      }
      fine.block(u, 4.83, 0.27, pitch - 0.94, 0.072, 0.39, 0x926d4a, glow)
    }
    block(len / 2, 6.47, 0.21, 0.84, 13.1, 0.68, cream)
    if (i === 12) {
      for (const y of [5.56, 6.76]) block(0, y, 1.1, len + 0.91, 0.25, 2.86, cream)
      for (const side of [-1, 1]) block(side * 4.56, 3.17, 0.91, 0.21, 1.92, 0.18, 0xe6b877, glow)
    }
  })
}

function northTower(group: T.Group, windows: T.Material) {
  const b = new Batch(group),
    detail = new Batch(group)
  plinth(b, detail, windows)
  const blinds = glazing(true),
    rng = random(17255)
  const base = 13,
    stories = 43,
    top = 165.65
  const level = (i: number) => base + ((top - base) * i) / stories
  const shell = outline(shaft)
  for (let k = 0; k <= stories; k++)
    b.block(0, level(k) - 0.2, 0, 1, 1, 0.4, cream, solid, 0, -Math.PI / 2, 0, shell)
  wallRuns(shaft, (x, z, yaw, len) => {
    const { block, pane } = facade(b, x, z, yaw)
    if (len < 1) {
      block(0, (base + top) / 2, -0.074, len + 0.008, top - base, 0.152, bronze)
      return
    }
    // The panes close the volume themselves. A second opaque skin here
    // would fight them in the depth buffer when seen from the station.
    const n = Math.round(len / 8.96),
      w = len / n
    for (let k = 0; k < stories; k++)
      for (let j = 0; j < n; j++) {
        const lit = rng() < 0.31
        pane(
          (j + 0.5 - n / 2) * w,
          (level(k) + level(k + 1)) / 2,
          0,
          w + 0.001,
          level(k + 1) - level(k) - 0.398,
          lit ? blinds : windows,
          lit ? (rng() < 0.5 ? 0xe7d6c3 : 0xbcaea1) : rng() < 0.5 ? 0x97b3c8 : 0xcedeea,
        )
      }
  })
  // The stone grid stops at 18F. The central strip of dark projecting
  // windows interrupts the open middle balconies; the piers return at 37F.
  const shoulder = level(14),
    crown = level(33)
  for (let side = 0; side < 4; side++) {
    const yaw = 0.737 + (side * Math.PI) / 2
    const { block, pane } = facade(b, 12.3, -558, yaw)
    const fine = facade(detail, 12.3, -558, yaw)
    for (let k = 0; k <= stories; k++) {
      const y = level(k)
      block(0, y, 23.24, 34.1, 0.46, 2.74, cream)
      if (k === stories) continue
      block(0, y + 0.77, 24.38, 33.91, 1.11, 0.085, 0x8bafc5, glass)
      block(0, y + 1.32, 24.39, 33.98, 0.067, 0.096, silver, steel)
      if (k >= 17 && k !== 33 && k !== 34) {
        block(0, y, 24.15, 7.83, 0.67, 1.29, shadow, steel)
        pane(0, y + 1.78, 24.79, 7.67, 2.94, windows, 0x8ba0b7)
        for (const u of [-3.88, 3.88]) block(u, y + 1.76, 24.16, 0.15, 3.55, 1.31, shadow, steel)
      }
      for (const u of [-12.6, -4.2, 4.2, 12.6]) {
        fine.block(u, y + 0.78, 24.41, 0.053, 1.04, 0.092, bronze, steel)
      }
    }
    for (const u of [-16.6, -8.3, 0, 8.3, 16.6]) {
      block(u, (base + shoulder) / 2, 23.43, 0.89, shoulder - base, 2.61, cream)
      if (!u) continue
      const end = Math.abs(u) > 10 ? 167.4 : 171.3
      block(u, (end + crown) / 2, 23.56, 1.23, end - crown, 2.76, cream)
      block(u, (end + crown) / 2, 24.98, 0.27, end - crown, 0.095, 0xa87849, glow)
    }
    for (const h of [shoulder, crown, top]) {
      block(0, h, 23.64, 34.29, 0.76, 2.37, cream)
      block(0, h - 0.43, 24.66, 34.26, 0.092, 0.24, 0xab805b, glow)
    }
    block(0, 166.42, 18.83, 33.1, 1.56, 8.4, bronze)
    block(0, 169.1, 19.47, 8.57, 6.9, 9.67, shadow, steel)
    pane(0, 169.1, 24.707, 8.42, 5.83, windows)
    for (const y of [166.35, 169.19, 172.27]) block(0, y, 24.5, 8.68, 0.27, 0.86, silver, steel)
    for (const u of [-4.28, 4.28]) block(u, 169.08, 24.45, 0.22, 6.9, 0.89, cream)
  }
  b.finish()
  detail.finish(218)
}

// The construction notice places the 48 m shaft parallel to the road on
// the north edge of OSM works parcel w1313661164. Keep its public paths clear.
const southSite = { x: -442, z: -135, yaw: -0.986 }
const fence: Point[] = [
  [-37, -27],
  [-4, -29],
  [49, -29],
  [27, 25],
  [18, 45],
  [-25, 45],
]
export const southWorks: Point[] = fence.map(([u, v]) =>
  localPoint(southSite.x, southSite.z, southSite.yaw, u, v),
)

function scaffolding(covered = false) {
  const map = canvas(512, 512, (c) => {
    const rng = random(261012)
    c.fillStyle = '#242b35'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 64,
          y = j * 64
        c.fillStyle = rng() < 0.5 ? '#444c57' : '#3f454e'
        c.fillRect(x, y, 62, 62)
        c.fillStyle = '#646d78'
        c.fillRect(x, y, 2, 63)
        c.fillRect(x, y, 63, 3)
        c.strokeStyle = '#757b8759'
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + 63, y + 63)
        c.moveTo(x + 63, y)
        c.lineTo(x, y + 63)
        c.stroke()
      }
    for (let k = 0; k < 512; k += 4) {
      c.fillStyle = '#151c2233'
      c.fillRect(k, 0, 1.3, 512)
      c.fillRect(0, k, 512, 1.3)
    }
    if (!covered) return
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 64,
          y = j * 128
        const fold = c.createLinearGradient(x, y, x + 65, y + 3)
        fold.addColorStop(0, '#38404cbd')
        fold.addColorStop(0.08, '#838c97bc')
        fold.addColorStop(0.2 + rng() * 0.54, '#65707ba2')
        fold.addColorStop(1, '#757d87b5')
        c.fillStyle = fold
        c.fillRect(x, y, 64, 128)
        c.fillStyle = '#909ba6ad'
        c.fillRect(x, y, 63, 1.6)
        c.fillStyle = '#242e3ba8'
        for (let k = 0; k < 8; k++) c.fillRect(x + 3, y + k * 16 + 3, 1.6, 1.7)
      }
  })
  return new T.MeshBasicMaterial({ map, polygonOffset: true, polygonOffsetUnits: -1 })
}

// Two luffing cranes in the March / July site photographs, one standing
// outside the south face and tied back to the rising frame.
function crane(b: Batch, x: number, z: number, bottom: number, y: number, dir: number) {
  const red = 0xce473b,
    white = 0xd6d9d2
  type Joint = [number, number, number]
  const bar = (a: Joint, c: Joint, d: number, color: number) => b.pipe(...a, ...c, d, color, solid, true)
  const n = Math.ceil((y - bottom) / 3.4)
  for (const side of [-1, 1]) {
    const u = x + 0.97 * side,
      v = z + 0.97 * side
    for (const edge of [-1, 1])
      b.block(u, (y + bottom) / 2, z + 0.97 * edge, 0.198, y - bottom, 0.198, white, solid)
    for (let i = 0; i < n; i++) {
      const h = bottom + (i * (y - bottom)) / n,
        H = bottom + ((i + 1) * (y - bottom)) / n
      const off = i % 2 ? 0.97 : -0.97
      bar([x - off, h, v], [x + off, H, v], 0.147, white)
      bar([u, h, z - off], [u, H, z + off], 0.147, white)
    }
    if (bottom === 0)
      for (let h = 15; h < y - 10; h += 19) {
        bar([u, h, z - 0.97], [x + side * 5, h + 1, 24], 0.297, silver)
      }
  }
  b.block(x, y, z, 4.61, 0.79, 6.78, white, steel)
  b.block(x, y + 1.18, z - dir * 2.1, 4.34, 1.98, 3.14, white)
  b.block(x + 1.52, y + 1.77, z + 0.85 * dir, 1.48, 1.95, 2.37, shadow, steel)
  const end = y + 32
  for (const side of [-1, 1]) {
    const u = x + side * 0.88
    bar([u, y, z + dir], [u, y + 7, z - dir * 1.8], 0.344, red)
    bar([u, y, z - dir * 2.9], [u, y + 7, z - dir * 1.8], 0.27, red)
    bar([u, y + 7, z - dir * 1.8], [u, end, z + dir * 25], 0.053, shadow)
    for (let i = 0; i < 16; i++) {
      const h = y + i * 2,
        v = z + dir * (1 + i * 1.5),
        color = Math.floor(i / 3) % 2 === 0 ? red : white
      const t = i % 2 ? 0.82 : -0.82
      bar([u, h, v], [u, h + 2, v + dir * 1.5], 0.15, color)
      bar([u, h, v], [x, h + 2, v + dir * 0.1], 0.125, color)
      if (side === 1) {
        bar([x - t, h, v], [x + t, h + 2, v + dir * 1.5], 0.123, color)
        bar([x, h, v - dir * 1.4], [x, h + 2, v + dir * 0.1], 0.162, color)
      }
    }
  }
  b.block(x, end, z + dir * 25, 1.86, 0.42, 0.57, red)
  b.block(x, end + 0.33, z + dir * 25, 0.23, 0.24, 0.22, 0xfe3b24, glow)
  b.block(x, end - 4.43, z + dir * 25, 0.061, 8.9, 0.063, shadow)
  b.block(x, end - 9, z + dir * 25, 0.48, 0.73, 0.41, bronze, steel)
}

function southTower(group: T.Group, windows: T.Material) {
  const b = new Batch(group),
    detail = new Batch(group),
    net = scaffolding(),
    sheet = scaffolding(true)
  wallRuns(fence, (x, z, yaw, len) => {
    const { block } = facade(b, x, z, yaw)
    const fine = facade(detail, x, z, yaw)
    block(0, 1.38, 0, len + 0.12, 3.18, 0.147, 0xe8ebe8)
    block(0, 0.12, 0.054, len, 0.286, 0.13, 0x414349)
    block(0, 2.99, 0.01, len, 0.077, 0.187, silver, steel)
    for (let j = 0; j < len; j += 1.16)
      fine.block(j - len / 2, 1.63, 0.083, 0.025, 2.66, 0.034, 0x949da2, steel)
  })
  // Late-2026 work in progress: an estimate from visible glazing courses,
  // not the developer's rendering of the completed 45-storey tower.
  const base = 21.08,
    pitch = 3.71,
    floors = 22,
    upper = base + pitch * floors,
    deck = upper + 15.4
  const apron: Point[] = [
    [-24, -24],
    [29, -24],
    [29, -10],
    [24, -10],
    [24, 24],
    [6, 24],
    [6, 29],
    [-24, 29],
  ]
  const screen: Point[] = [
    [-24.98, -24.98],
    [24.98, -24.98],
    [24.98, 24.98],
    [-24.98, 24.98],
  ]
  for (const ring of [apron, screen]) {
    const high = ring === screen,
      y = high ? upper : -0.18,
      h = high ? deck - upper : base - y
    b.block(0, y, 0, 1, 1, h, 0x414750, solid, 0, -Math.PI / 2, 0, outline(ring))
    wallRuns(ring, (x, z, yaw, len, i) => {
      const { block, pane } = facade(b, x, z, yaw)
      const n = Math.ceil(len / 14)
      for (let j = 0; j < n; j++) {
        const u = len * ((j + 0.5) / n - 0.5)
        pane(u, y + h / 2, 0.09, len / n, h, high || i > 4 ? net : sheet, j % 2 ? 0xf1f1f1 : 0xffffff)
        block(u - len / (2 * n), y + h / 2, 0.147, 0.116, h, 0.177, silver, steel)
      }
      block(0, y + h, 0.11, len, 0.28, 0.42, 0x343943, steel)
      if (high) {
        for (let j = 1; j < len; j += 2.2)
          block(j - len / 2, y + h + 0.63, 0, 0.065, 1.32, 0.068, silver, steel)
        block(0, y + h + 1.19, 0, len, 0.081, 0.081, silver, steel)
      } else {
        const fine = facade(detail, x, z, yaw)
        for (let j = 1; j < 4; j++) fine.block(0, y + (h * j) / 4, 0.15, len, 0.054, 0.12, silver, steel)
        for (let j = 1; j < n * 4; j++)
          fine.block((j / (n * 4) - 0.5) * len, y + h / 2, 0.179, 0.052, h, 0.075, silver, steel)
        if (i === 3) {
          // Paired blue catch fans above the south-east corner.
          for (const h of [7.3, 14.1]) {
            b.block(25.41, h, 17.84, 8.8, 0.121, 2.92, 0x24728b, solid, yaw, -0.24)
            b.block(26.83, h + 0.33, 17.84, 8.91, 0.12, 0.108, silver, steel, yaw)
            for (let j = -3; j <= 3; j++)
              b.pipe(
                24.14,
                h - 1.76,
                17.84 + j * 1.43,
                26.82,
                h + 0.31,
                17.84 + j * 1.43,
                0.086,
                silver,
                steel,
                true,
              )
          }
        }
      }
    })
  }
  b.block(0, (base + upper) / 2, 0, 46.54, upper - base, 46.54, shadow)
  const rng = random(26311)
  for (let side = 0; side < 4; side++) {
    const yaw = (side * Math.PI) / 2
    const { block, pane } = facade(b, 0, 0, yaw)
    // Mirrored corner bays are separated from the recessed middle run
    // by two continuous slots, visible even behind the hoist.
    for (let i = 0; i < floors; i++) {
      const y = base + pitch * i
      for (const dir of [-1, 1]) {
        const u = dir * 18.74
        pane(u, y + pitch / 2, 24.01, 10.53, pitch, windows, rng() < 0.5 ? 0xb8cfdd : 0xd9d9d5)
        block(u, y, 23.77, 10.89, 0.42, 1.44, silver)
        block(u - dir * 5.18, y + pitch / 2, 23.79, 0.27, pitch, 1.22, silver, steel)
        pane(dir * 5.41, y + pitch / 2, 23.58, 10.79, pitch, windows, rng() < 0.6 ? 0x94a7b6 : 0xb3b9c2)
      }
      block(0, y, 23.7, 21.89, 0.42, 1.46, silver)
      block(0, y + 0.82, 24.17, 12.73, 1.12, 0.061, 0x62788a, glass)
      block(0, y + 1.37, 24.23, 12.77, 0.078, 0.082, silver, steel)
    }
    if (side === 3 || side === 2) {
      block(0, deck / 2, 25.65, 4.21, deck, 0.23, 0x292b2e)
      for (const dir of [-1, 1]) block(dir * 2.1, deck / 2, 26, 0.233, deck, 0.52, silver)
      const [x, z] = localPoint(0, 0, yaw, -2.1, 26)
      const [X, Z] = localPoint(0, 0, yaw, 2.1, 26)
      for (let h = 1; h < deck; h += pitch) {
        block(0, h, 26, 4.13, 0.25, 0.32, 0x887460, steel)
        block(0, h + 0.4, 26, 4.13, 0.059, 0.21, silver)
        const end = Math.min(h + pitch, deck)
        detail.pipe(x, h, z, X, end, Z, 0.082, silver, steel, true)
        detail.pipe(x, end, z, X, h, Z, 0.082, silver, steel, true)
      }
      block(0, base + pitch * 8.5, 26.31, 3.66, 3.25, 0.91, 0xa85a2c, steel)
    }
  }
  crane(b, 0, 34, 0, deck + 9, -1)
  crane(b, 9, -13, deck - 0.28, deck + 5, 1)
  b.finish()
  detail.finish(170)
}

export function residences(scene: T.Scene) {
  const north = new T.Group(),
    south = new T.Group()
  north.name = 'Grand Green Osaka THE NORTH RESIDENCE'
  south.name = 'Grand Green Osaka THE SOUTH RESIDENCE (construction)'
  south.position.set(southSite.x, 0, southSite.z)
  south.rotation.y = southSite.yaw
  scene.add(north, south)
  const windows = glazing(false)
  northTower(north, windows)
  southTower(south, windows)
  return (p: Pos) => {
    const above = p.y > -2.45 || onDiamorStair(p)
    north.visible = above && Math.hypot(p.x - 12.3, p.z + 558) < 960
    south.visible = above && Math.hypot(p.x - southSite.x, p.z - southSite.z) < 920
  }
}
