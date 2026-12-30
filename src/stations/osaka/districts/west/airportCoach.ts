import { drawingSurface, context2D } from '../../../../core/canvas.ts'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Batch } from '../../../../core/art.ts'

type Airport = 'KIX' | 'ITM'
type Point = [x: number, y: number, z: number, u?: number, v?: number]
const black = 0x11171d,
  silver = 0xcbd2d6,
  white = 0xf6f7f4
const quarter = Math.PI / 2
// 12 m high-decker, adapted to the bay. The axle centres follow the 6.08 m
// wheelbase in Isuzu's Gala HD drawing, not a symmetric split of the body.
const axles = [-2.695, 3.385]
const flank = 1.24,
  back = -5.76,
  nose = 5.55
const scale = 170,
  width = 2048,
  height = 704

function print(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = drawingSurface(w, h)
  draw(context2D(el))
  const t = new T.CanvasTexture(el)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, max: number) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 ' + size + 'px "Noto Sans JP", Meiryo, sans-serif'
  c.fillText(s, x, y, max)
}

// Both unrolled sides on one sheet. Paint follows the chassis coordinates
// but the lettering must read left-to-right on each side of the bus.
function livery(kix: boolean) {
  return print(width, height, (c) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, width, height)
    for (const s of [-1, 1]) {
      const y = s > 0 ? 350 : 700
      c.save()
      c.translate(1024, y)
      c.scale(-s * scale, -scale)
      c.fillStyle = kix ? '#364fad' : '#e8e8e4'
      c.fillRect(-5.81, 0.1, 11.48, 1.86)
      if (kix) {
        c.strokeStyle = '#eff6fc'
        for (const h of [0.36, 0.535]) {
          c.lineWidth = 0.095
          c.beginPath()
          c.moveTo(5.66, h)
          c.bezierCurveTo(1.3, h, 1.1, h, -0.85, 1.86 + (h - 0.535) * 1.3)
          c.stroke()
          c.lineWidth = 0.127
          c.beginPath()
          c.moveTo(-5.84, h)
          c.bezierCurveTo(-1.6, h, -1.18, h, 0.35, h + 0.36)
          c.stroke()
        }
        c.lineWidth = 0.031
        c.beginPath()
        c.moveTo(5.6, 1.05)
        c.bezierCurveTo(1, 1.26, -0.15, 1.18, -5.83, 1.18)
        c.stroke()
      } else {
        c.fillStyle = '#a4cfdf'
        c.fillRect(-5.81, 0.1, 11.5, 0.56)
        c.fillStyle = '#2578ac'
        c.fillRect(-5.81, 1.2, 9.93, 0.68)
        for (const [i, color] of ['#d93f29', '#ed992b', '#f5edb2'].entries()) {
          c.fillStyle = color
          c.beginPath()
          const z = 0.6 + i * 0.115,
            h = 1.21 + i * 0.22
          c.moveTo(z, h)
          c.lineTo(z + 1.2, h)
          c.lineTo(z + 1.31, h + 0.206)
          c.lineTo(z + 0.11, h + 0.206)
          c.fill()
        }
      }
      // Recessed seals and the highlight along the upper hinge of each hatch.
      for (let i = 0; i < 3; i++) {
        const z = -2.025 + i * 1.552
        c.strokeStyle = '#101927aa'
        c.lineWidth = 0.012
        c.strokeRect(z, 0.274, 1.55, 0.914)
        c.fillStyle = '#ebf7ff99'
        c.fillRect(z + 0.018, 1.164, 1.51, 0.008)
      }
      c.restore()
      c.fillStyle = '#f6f8fc'
      text(c, 'AIRPORT LIMOUSINE', 1024 + s * 2.98 * scale, y - 1.526 * scale, 67, 645)
      c.fillStyle = kix ? '#eff5ff' : '#143e60'
      text(c, kix ? '関西空港' : '大阪空港', 1024 + s * 3.97 * scale, y - 0.918 * scale, 21, 156)
    }
  })
}

function signs(dest: Airport) {
  const kix = dest === 'KIX'
  const led = print(768, 156, (c) => {
    c.fillStyle = '#0a1019'
    c.fillRect(0, 0, 768, 156)
    c.fillStyle = '#fcde94'
    text(c, dest, 115, 75, 85, 172)
    c.fillStyle = '#eefbff'
    text(c, kix ? '関西空港' : '大阪（伊丹）空港', 472, 47, 82, 511)
    text(c, kix ? 'Kansai Airport' : 'Osaka (Itami) Airport', 472, 121, 42, 500)
    c.fillStyle = '#121c2d66'
    for (let i = 0; i < 768; i += 5) c.fillRect(i, 0, 1, 156)
    for (let i = 0; i < 156; i += 5) c.fillRect(0, i, 768, 1)
  })
  const plate = print(352, 176, (c) => {
    c.fillStyle = '#103f30'
    c.fillRect(0, 0, 352, 176)
    c.fillStyle = '#fcffea'
    text(c, kix ? '和泉 230' : '大阪 230', 176, 32, 41, 248)
    text(c, kix ? 'あ  12-48' : 'あ  14-08', 176, 108, 90, 317)
  })
  return {
    led: new T.MeshBasicMaterial({ map: led, toneMapped: false }),
    plate: new T.MeshStandardMaterial({ map: plate }),
  }
}

function skin() {
  const pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    index: number[] = []
  function strip(a: Point[], b: Point[], lower: number, upper = lower) {
    const base = pos.length / 3
    for (const row of [a, b]) {
      const color = new T.Color(row === a ? lower : upper)
      for (const [x, y, z, u = 12, v = 12] of row) {
        pos.push(x, y, z)
        uv.push(u / width, 1 - v / height)
        rgb.push(color.r, color.g, color.b)
      }
    }
    for (let i = base; i < base + a.length - 1; i++) {
      const j = i + a.length
      index.push(i, i + 1, j, i + 1, j + 1, j)
    }
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  return { strip, geometry }
}

// Varying the centreline reach while keeping the corner tangencies fixed
// gives the windscreen its compound curve and rake. Rows face outwards.
function end(s: number, y: number, reach: number, w = flank) {
  const corner = s > 0 ? nose : -back
  const half = [
    [0, 0],
    [0.33, 0.012],
    [0.58, 0.046],
    [0.77, 0.122],
    [0.874, 0.213],
    [0.933, 0.334],
    [0.975, 0.503],
    [0.995, 0.735],
    [1, 1],
  ]
  const row = half.map(([x, t]): Point => [s * w * x, y, s * (reach + t * (corner - reach))])
  return row
    .slice(1)
    .reverse()
    .map(([x, h, z]): Point => [-x, h, z])
    .concat(row)
}

function arch(z: number) {
  return Array.from({ length: 21 }, (_, i) => {
    const a = (i * Math.PI) / 20
    return [z - 0.573 * Math.cos(a), 0.503 + 0.573 * Math.sin(a)]
  })
}

function coachwork(kix: boolean, blue: number, skirt: number) {
  const body = skin(),
    glass = skin()
  for (const s of [-1, 1]) {
    let row = end(s, 0.232, 5.9)
    function band(y: number, reach: number, color: number, pane = false, tint = color) {
      const next = end(s, y, reach)
      const surface = pane ? glass : body
      surface.strip(row, next, color, tint)
      row = next
    }
    band(0.285, 5.944, skirt)
    band(0.362, 5.949, kix ? white : skirt)
    band(0.473, 5.951, skirt)
    band(0.537, 5.953, kix ? white : skirt)
    band(0.912, 5.94, blue)
    band(1.059, 5.935, silver)
    band(1.098, 5.937, black)
    band(1.128, 5.938, silver)
    if (s > 0) {
      band(1.55, 5.952, 0x0b1119)
      band(2.68, 5.831, 0x142b32, true, 0x285161)
      band(3.115, 5.747, 0x285161, true, 0x0a2332)
    } else {
      band(1.852, 5.955, blue)
      band(1.963, 5.958, black)
      band(3.115, 5.918, 0x10222e, true)
    }
    band(3.16, s > 0 ? 5.74 : 5.912, black)

    const edge = [[back, 0.232]]
    for (const z of axles) edge.push([z - 0.605, 0.232], ...arch(z), [z + 0.605, 0.232])
    edge.push([4.45, 0.232])
    if (s > 0) edge.reverse()
    const side = (z: number, y: number): Point => [
      s * flank,
      y,
      z,
      1024 - s * scale * z,
      (s > 0 ? 350 : 700) - scale * y,
    ]
    body.strip(
      edge.map(([z, y]) => side(z, y)),
      edge.map(([z]) => side(z, 1.87)),
      0xffffff,
    )
    const line = (a: number, b: number, h: number): Point[] => [
      [s * flank, h, s > 0 ? b : a],
      [s * flank, h, s > 0 ? a : b],
    ]
    const step = s > 0 ? 0.53 : 1.345
    if (s > 0) body.strip(line(4.45, nose, 0.232), line(4.45, nose, step), black)
    else {
      const panel = (y: number) => [side(4.45, y), side(nose, y)]
      body.strip(panel(0.232), panel(0.912), 0xffffff)
      body.strip(panel(0.912), panel(1.059), silver)
      body.strip(panel(1.059), panel(step), 0xffffff)
    }
    glass.strip(line(4.45, nose, step), line(4.45, nose, 3.16), 0x19313a, 0x0d2331)
    glass.strip(line(back, 4.45, 1.87), line(back, 4.45, 3.16), 0x0b1a29, 0x1a3446)
  }

  // Roll the cant rails up to the crown, closing the roof between the two caps.
  let front = end(1, 3.16, 5.74),
    rear = end(-1, 3.16, 5.912)
  for (const [h, w, f, r] of [
    [3.247, 1.222, 5.723, 5.898],
    [3.314, 1.153, 5.666, 5.84],
    [3.34, 1.04, 5.6, 5.79],
  ]) {
    const a = end(1, h, f, w),
      b = end(-1, h, r, w)
    body.strip(front, a, blue)
    body.strip(rear, b, blue)
    body.strip([front.at(-1)!, rear[0]], [a.at(-1)!, b[0]], blue)
    body.strip([rear.at(-1)!, front[0]], [b.at(-1)!, a[0]], blue)
    front = a
    rear = b
  }
  body.strip(front, rear.reverse(), blue)
  return {
    body: body.geometry(),
    glass: glass.geometry(),
    paint: new T.MeshStandardMaterial({
      map: livery(kix),
      vertexColors: true,
      metalness: 0.19,
      roughness: 0.31,
    }),
  }
}

function turned(profile: number[][]) {
  return new T.LatheGeometry(
    profile.map(([r, x]) => new T.Vector2(r, x)),
    40,
  )
}
function fittings() {
  const tread = [
    [0.289, -0.116],
    [0.365, -0.139],
    [0.447, -0.134],
    [0.484, -0.118],
    [0.5, -0.096],
  ]
  for (const x of [-0.064, -0.023, 0.023, 0.064])
    tread.push([0.5, x - 0.006], [0.486, x - 0.003], [0.486, x + 0.003], [0.5, x + 0.006])
  tread.push([0.5, 0.096], [0.484, 0.118], [0.447, 0.134], [0.365, 0.139], [0.289, 0.116])
  return {
    tyre: turned(tread),
    rim: turned([
      [0.287, -0.115],
      [0.307, 0.102],
      [0.311, 0.127],
      [0.303, 0.138],
      [0.277, 0.138],
      [0.267, 0.117],
      [0.252, 0.059],
      [0.236, 0.044],
      [0.16, 0.046],
      [0.139, 0.065],
      [0.098, 0.065],
      [0.088, 0.112],
      [0.065, 0.122],
      [0, 0.122],
    ]),
    rounded: new RoundedBoxGeometry(1, 1, 1, 1, 0.176),
    disc: new T.CylinderGeometry(0.5, 0.5, 1, 28),
    alloy: new T.MeshStandardMaterial({ metalness: 0.59, roughness: 0.235 }),
    light: new T.MeshBasicMaterial({ toneMapped: false }),
    tint: new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.43,
      roughness: 0.086,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    }),
  }
}
type Parts = ReturnType<typeof fittings>

function wheels(b: Batch, p: Parts, s: number, z: number) {
  const x = z > 0 ? 1.025 : 1.07
  for (const track of z > 0 ? [x] : [x, 0.77])
    b.block(track * s, 0.5, z, 1, 1, 1, 0x212224, undefined, 0, 0, -s * quarter, p.tyre)
  b.block(x * s, 0.5, z, 1, 1, 1, silver, p.alloy, 0, 0, -s * quarter, p.rim)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const hole = (r: number, h: number, d: number, col: number) => {
      const Y = 0.5 + r * Math.sin(a),
        Z = z + r * Math.cos(a)
      b.pipe((x + h - 0.021) * s, Y, Z, (x + h) * s, Y, Z, d, col)
    }
    hole(0.204, 0.049, 0.067, black)
    hole(0.121, 0.071, 0.032, 0x50575b)
    hole(0.121, 0.082, 0.024, white)
  }
  const lip = [[z - 0.605, 0.232], ...arch(z), [z + 0.605, 0.232]]
  for (let i = 1; i < lip.length; i++) {
    const [a, y] = lip[i - 1],
      [d, h] = lip[i]
    b.pipe(1.229 * s, y, a, 1.229 * s, h, d, 0.035, 0x2a3034)
  }
  b.block(0.988 * s, 0.278, z - 0.573, 0.446, 0.334, 0.032, 0x232528)
}

function cabin(b: Batch, p: Parts, kix: boolean) {
  const fabric = kix ? 0x172958 : 0x642b3e
  for (const z of axles) b.pipe(-1.068, 0.5, z, 1.068, 0.5, z, 0.182, 0x212427)
  for (const [a, d] of [
    [back, -3.31],
    [-2.08, 2.77],
    [4.003, 4.45],
  ])
    b.block(0, 0.692, (a + d) / 2, 2.403, 0.884, d - a, 0x24272b)
  b.block(0, 1.231, -0.684, 2.394, 0.218, 10.26, black)
  b.block(0, 0.687, -0.684, 1.201, 0.9, 10.25, black)
  b.block(0, 3.185, -0.08, 2.34, 0.096, 11.31, 0xadb2b4)
  b.block(0, 2.19, -5.61, 2.3, 1.705, 0.095, 0x394450)
  b.block(0.707, 2.183, -5.04, 0.884, 1.695, 1.043, 0x606e7b)
  for (const s of [-1, 1]) {
    b.block(s * 1.181, 1.613, -0.65, 0.091, 0.591, 10.216, 0x475360)
    b.block(s * 0.916, 2.934, -0.72, 0.52, 0.235, 9.963, 0xb6b7b1)
    b.block(s * 0.737, 2.811, -0.72, 0.057, 0.024, 9.95, 0xfff5dc, p.light)
    for (let i = 0; i < 11; i++) {
      if (s > 0 && i === 10) continue
      const z = 3.66 - i * 0.824
      for (const x of [0.43 * s, 0.892 * s]) {
        b.block(x, 1.715, z + 0.165, 0.435, 0.126, 0.46, fabric, undefined, 0, 0, 0, p.rounded)
        b.block(x, 2.113, z, 0.431, 0.894, 0.164, fabric, undefined, 0, -0.158, 0, p.rounded)
        b.block(x, 2.445, z - 0.047, 0.302, 0.25, 0.173, 0xe6e6e1, undefined, 0, -0.158, 0, p.rounded)
        b.block(x, 1.527, z + 0.06, 0.231, 0.38, 0.243, black)
        b.block(x - s * 0.21, 1.927, z + 0.143, 0.053, 0.061, 0.368, black)
      }
    }
    for (const z of [back, -3.19, -0.76, 1.7, 4.45, nose])
      b.block(1.202 * s, 2.514, z, 0.084, 1.3, 0.096, black)
    for (const z of [-3.19, -0.76, 1.7, 4.45])
      for (let i = -2; i <= 2; i++)
        b.pipe(
          1.147 * s,
          1.895,
          z + 0.031 * i,
          1.147 * s,
          2.888,
          z + 0.059 * i,
          0.056,
          i % 2 ? 0x858b9b : 0x626f87,
        )
    for (const h of [1.886, 2.726, 3.122])
      b.block(1.228 * s, h, -0.65, 0.039, h === 2.726 ? 0.031 : 0.084, 10.233, black)
  }
  // Right-hand drive, below the passenger deck. Four steps rise from
  // the kerb behind the full-height glazed swing door opposite the driver.
  b.block(-0.573, 0.582, 5.074, 1.24, 0.61, 1.328, black)
  b.block(-0.63, 1.276, 5.51, 1.09, 0.521, 0.53, 0x30373b, undefined, 0, 0, 0, p.rounded)
  b.block(-0.71, 1.02, 4.875, 0.332, 0.35, 0.339, 0x303339)
  b.block(-0.71, 1.258, 4.89, 0.523, 0.178, 0.563, 0x434b56, undefined, 0, 0, 0, p.rounded)
  b.block(-0.71, 1.698, 4.623, 0.511, 0.909, 0.169, 0x3c4653, undefined, 0, -0.16, 0, p.rounded)
  b.pipe(-0.71, 1.255, 5.44, -0.71, 1.644, 5.176, 0.073, black)
  const rim = (t: number): Point => [
    -0.71 + 0.218 * Math.cos(t),
    1.648 + 0.135 * Math.sin(t),
    5.175 + 0.174 * Math.sin(t),
  ]
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10,
      d = a + Math.PI / 10
    const [x, y, z] = rim(a),
      [X, Y, Z] = rim(d)
    b.pipe(x, y, z, X, Y, Z, 0.03, black)
    if (i % 7 === 0) b.pipe(-0.71, 1.648, 5.175, x, y, z, 0.036, 0x545960)
  }
  for (let i = 0; i < 5; i++) {
    const x = 1.075 - 0.232 * i,
      y = 0.382 + 0.232 * i
    b.block(x, y - 0.111, 5.018, 0.237, 0.23, 1.116, 0x474b4b)
    b.block(x + 0.117, y - 0.015, 5, 0.025, 0.024, 0.921, 0xf7be41)
  }
  for (const z of [4.482, 5.503]) {
    b.block(1.214, 1.692, z, 0.063, 2.93, 0.078, black)
    b.pipe(1.083, 1.198, z, 0.123, 2.018, z, 0.034, 0xe6ba56)
    b.pipe(1.083, 0.48, z, 1.083, 1.198, z, 0.034, 0xe6ba56)
  }
  for (const h of [0.523, 1.33, 2.955, 3.124]) b.block(1.215, h, 5, 0.061, 0.065, 1.057, black)
  b.block(-1.209, 1.351, 5, 0.072, 0.074, 1.09, black)
  b.block(-1.208, 2.237, 4.478, 0.074, 1.83, 0.086, black)
}

function trim(b: Batch, p: Parts, s: number, led: T.Material) {
  const x = 1.237 * s
  b.wall(x + 0.009 * s, 1.61, 3.85, 1.021, 0.206, s * quarter, led)
  for (let i = 0; i < 3; i++) {
    const z = -1.249 + i * 1.552
    b.block(x, 0.495, z, 0.018, 0.081, 0.192, black)
    b.block(x + 0.006 * s, 0.51, z, 0.023, 0.037, 0.158, silver, p.alloy)
  }
  b.block(x, 0.827, -5.11, 0.018, 0.772, 1.122, black)
  for (let i = 0; i < 10; i++) b.block(x, 0.47 + i * 0.078, -5.11, 0.026, 0.027, 1.112, 0x58616b)
  for (const z of [-5.647, -3.56, -1.241, 0.307, 1.863, 4.19]) {
    b.block(x, 0.662, z, 0.023, 0.065, 0.121, black)
    b.block(x + s * 0.011, 0.663, z, 0.013, 0.041, 0.097, 0xffac35, p.light)
  }
  // Two-piece rear-view mirrors, angled back toward the wheel.
  b.pipe(1.179 * s, 2.875, 5.553, 1.399 * s, 2.857, 5.852, 0.079, black)
  b.pipe(1.399 * s, 2.857, 5.852, 1.413 * s, 2.785, 6.048, 0.071, black)
  b.block(1.414 * s, 2.508, 6.047, 0.192, 0.635, 0.155, black, undefined, 0.23 * s, 0, 0, p.rounded)
  for (const [h, size] of [
    [2.602, 0.383],
    [2.294, 0.161],
  ])
    b.block(1.395 * s, h, 5.971, 0.161, size, 0.019, 0x89adbf, p.alloy, 0.23 * s)
  b.pipe(0.866 * s, 1.485, 5.92, 0.488 * s, 1.644, 5.952, 0.027, black)
  b.pipe(0.944 * s, 1.614, 5.912, 0.083 * s, 1.678, 5.952, 0.023, black)
  // Wedge-shaped dark headlamp surrounds with twin reflectors and fog lights.
  b.block(0.891 * s, 0.691, 5.878, 0.416, 0.2, 0.066, black, undefined, s * 0.188, 0, s * 0.1, p.rounded)
  for (const u of [0.807, 0.961]) {
    const z = 5.931 - (u - 0.8) * 0.19
    b.block(s * u, 0.69, z - 0.027, 0.148, 0.054, 0.148, silver, p.alloy, 0, quarter, 0, p.disc)
    b.block(s * u, 0.69, z, 0.105, 0.016, 0.105, 0xfff3d0, p.light, 0, quarter, 0, p.disc)
    b.block(s * u, 0.417, z - 0.022, 0.105, 0.05, 0.105, black, undefined, 0, quarter, 0, p.disc)
    b.block(s * u, 0.417, z + 0.004, 0.068, 0.016, 0.068, 0xe7e7d4, p.light, 0, quarter, 0, p.disc)
  }
  b.block(1.038 * s, 0.814, 5.866, 0.09, 0.046, 0.035, 0xffad43, p.light, 0.36 * s)
  b.block(1.018 * s, 0.798, -5.902, 0.166, 0.721, 0.047, black, undefined, -0.144 * s)
  for (const [h, c] of [
    [0.554, 0x962c24],
    [0.721, 0xc13424],
    [0.88, 0xf5dfbd],
    [1.038, 0xff8020],
  ])
    b.block(1.013 * s, h, -5.929, 0.138, 0.126, 0.026, c, p.light, -0.144 * s)
}

const models = new Map<Airport, ReturnType<typeof model>>()
let parts: Parts | undefined
function model(dest: Airport) {
  const kix = dest === 'KIX'
  const blue = kix ? 0x364fad : 0xe8e8e4
  return { ...coachwork(kix, blue, kix ? blue : 0xa4cfdf), ...signs(dest), blue }
}

// Local +Z is forward, +X is the boarding side. The caller places the
// chassis on the asphalt and owns the batch's culling and collision bounds.
export function airportCoach(b: Batch, destination: Airport): void {
  const p = (parts ??= fittings())
  // A fallback visit keeps the prefab but releases all three of its canvases.
  if (!models.get(destination)?.paint.map?.width) models.set(destination, model(destination))
  const { body, glass, paint, led, plate, blue } = models.get(destination)!
  b.block(0, 0, 0, 1, 1, 1, 0xffffff, paint, 0, 0, 0, body)
  b.block(0, 0, 0, 1, 1, 1, 0xffffff, p.tint, 0, 0, 0, glass)
  cabin(b, p, destination === 'KIX')
  for (const s of [-1, 1]) {
    for (const z of axles) wheels(b, p, s, z)
    trim(b, p, s, led)
    b.wall(0, 0.359, 5.975 * s, 0.421, 0.211, s < 0 ? Math.PI : 0, plate)
    b.block(0, 0.36, 5.946 * s, 0.465, 0.247, 0.047, black)
  }
  b.block(0, 1.01, 5.92, 1.174, 0.272, 0.089, black, undefined, 0, 0, 0, p.rounded)
  b.wall(0, 1, 5.97, 1.003, 0.204, 0, led)
  b.wall(0, 2.867, -5.964, 1.011, 0.207, Math.PI, led)
  b.block(0, 0.648, 5.934, 1.26, 0.294, 0.047, 0x1e2b3a)
  for (const h of [0.537, 0.693, 0.786]) b.block(0, h, 5.956, 1.226, 0.034, 0.019, silver, p.alloy)
  b.block(0, 0.789, -5.935, 1.613, 0.443, 0.038, black)
  for (let i = 0; i < 8; i++) b.block(0, 0.585 + i * 0.056, -5.957, 1.573, 0.027, 0.018, 0x64717b)
  b.block(0, 3.402, 0.825, 1.941, 0.203, 4.176, blue, undefined, 0, 0, 0, p.rounded)
  for (const z of [0.06, 1.58]) {
    b.block(0, 3.5, z, 0.992, 0.018, 0.992, black, undefined, 0, 0, 0, p.disc)
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.071
      b.block(x, 3.514, z, 0.017, 0.012, 2 * Math.sqrt(0.242 - x * x), silver, p.alloy)
    }
    b.pipe(0, 3.499, z, 0, 3.523, z, 0.153, silver)
  }
}
