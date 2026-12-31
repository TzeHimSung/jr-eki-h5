import * as T from 'three'
import { Batch, moduleCanvas, steel } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { carLength, type StockId } from './rail.ts'
import { roofDeck } from './railCoolers.ts'

// Coordinates are measured from the centre of a +X-facing coach, not from
// its foremost point. The cab replaces the end of the shell up to the roof.
type Section = [height: number, reach: number]
const haruka: Section[] = [
  [-0.17, 9.91], [0, 10.18], [0.19, 10.31], [0.39, 10.36], [0.57, 10.37],
  [0.82, 10.34], [1.08, 10.27], [1.34, 10.15], [1.62, 9.99], [1.95, 9.79],
  [2.25, 9.59], [2.41, 9.49], [2.54, 9.42], [2.66, 9.35], [roofDeck, 9.24],
]
const hakuto: Section[] = [
  [-0.17, 9.86], [0, 10.23], [0.18, 10.42], [0.39, 10.5], [0.57, 10.48],
  [0.78, 10.39], [1.02, 10.24], [1.34, 10.02], [1.62, 9.83], [1.95, 9.61],
  [2.25, 9.42], [2.41, 9.34], [2.54, 9.29], [2.66, 9.26], [roofDeck, 9.21],
]

// 321 also represents 207 workings; 225-main includes 223-2000 sets.
const rake = {
  '321': 0.055, '323': 0.085, '221': 0.128,
  '223-6000': 0.163, '225-loop': 0.163, '225-main': 0.163,
  '683': 0.292, '287-red': 0.292, '287-ocean': 0.292, '289-blue': 0.292,
  '285': 0.22, kiha189: 0.22, hc85: 0.26,
}

const keyOffset = 0.407
const keyLength = 0.094
function sections(stock: StockId, coupled: boolean): Section[] {
  if (stock === '281') return haruka
  if (stock === 'hot7000') return hakuto
  // At a unit joint the keys meet at the car boundary. Shorten the nose,
  // not the cab bay: the door pocket and aerial stay in their own frame.
  const tip = coupled ? carLength / 2 - keyOffset - keyLength / 2 - 0.002 : 10 + 1.1 * rake[stock]
  const slope = rake[stock] * (coupled ? 0.24 : 1)
  return [-0.17, 0, 0.14, 0.32, 0.54, 0.82, 1.12, 1.42, 1.78, 2.08, 2.4, 2.54, 2.66, roofDeck]
    .map(y => [y, tip + (0.14 - y) * slope - Math.max(0, 0.14 - y, (y - 2.4) * (coupled ? 0.22 : 0.55))])
}

const wingEquipment: Partial<Record<StockId, { pod: 'center' | 'twin' | 'none' }>> = {
  '223-6000': { pod: 'twin' }, '321': { pod: 'twin' }, '323': { pod: 'twin' },
  '225-loop': { pod: 'center' }, '225-main': { pod: 'center' },
  '287-red': { pod: 'center' }, '287-ocean': { pod: 'center' }, '683': { pod: 'center' },
  '289-blue': { pod: 'none' },
}
const wingZ = 1.321
const cockpit = new T.MeshStandardMaterial({
  name: 'Panoramic windscreen', roughness: 0.115, metalness: 0.47, color: 0x203546,
})

// Both lips follow the rake. A rolled leading edge and a recessed root keep
// the wing seated in the curved cheek rather than floating beside the face.
function wing(depth: (y: number, z: number) => number, rubber: boolean) {
  const lip = [[0.23, 0.07], [0.29, 0.18], [0.46, 0.24], [1.64, 0.24], [2.02, 0.16], [2.16, 0.055]]
  const outline = new T.Shape()
  outline.moveTo(rubber ? 0.056 : -0.19, lip[0][0])
  for (const [y, x] of lip) outline.lineTo(x + (rubber ? 0.04 : 0), y)
  for (const [y, x] of lip.reverse()) outline.lineTo(rubber ? x - 0.014 : -0.19, y)
  const thickness = rubber ? 0.079 : 0.058
  const g = new T.ExtrudeGeometry(outline, {
    depth: thickness, bevelSegments: 2, bevelSize: 0.009, bevelThickness: 0.009,
  }).translate(0, 0, -thickness / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + depth(p.getY(i), wingZ))
  g.computeVertexNormals()
  g.name = rubber ? 'Wing bumper' : 'Cab wing'
  return g
}

export function cabShape(stock: StockId, coupled = false) {
  const rows = sections(stock, coupled)
  const aero = stock === '281' || stock === 'hot7000'
  const start = aero ? 8.06 : 8.96
  const round = stock === '281' ? 0.36 : stock === 'hot7000' ? 0.18 : 0.09
  const width = (y: number) => Math.min(1.453, 1.36 + (2.66 - y) * 0.73, 1.075 + (roofDeck - y) * 2.39)
  function depth(y: number, z: number) {
    let k = 1
    while (k < rows.length - 1 && rows[k][0] < y) k++
    const [a, x] = rows[k - 1], [b, X] = rows[k]
    const tip = x + (X - x) * ((y - a) / (b - a))
    const f = Math.min(1, Math.abs(z) / width(y))
    const bend = round * f * f + (1 - round) * f ** (aero ? 8 : 20)
    return tip - (tip - start) * bend
  }

  // The cockpit shares the same sampling grid as the fairing. Wrap the
  // last few columns around the shoulders and round the glass corners.
  function skin(glass: boolean) {
    const positions: number[] = [], uv: number[] = [], faces: number[] = []
    const low = stock === '281' ? 1.34 : 1.02
    const rings = glass ? rows.filter(([y]) => y >= low && y <= 2.41) : rows
    const cols = 40
    for (const [i, [y]] of rings.entries()) {
      for (let j = 0; j <= cols; j++) {
        const f = (2 * j) / cols - 1
        const corner = glass && (i === 0 || i === rings.length - 1)
        const z = f * width(y) * (glass ? (corner ? 0.89 : 0.957) : 1)
        const Y = corner ? y + (i === 0 ? 0.105 : -0.086) * f ** 4 : y
        positions.push(depth(Y, z) + (glass ? 0.026 : 0), Y, z)
        uv.push(1 - j / cols, Y / 2.531)
        const k = i * (cols + 1) + j
        if (i && j) faces.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
      }
    }
    if (!glass) {
      for (const bottom of [true, false]) {
        const first = bottom ? 0 : (rings.length - 1) * (cols + 1)
        const k = positions.length / 3
        positions.push(start, bottom ? -0.17 : roofDeck, 0)
        uv.push(0.5, bottom ? 0 : 1)
        for (let j = first; j < first + cols; j++) {
          if (bottom) faces.push(k, j, j + 1)
          else faces.push(k, j + 1, j)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(faces)
    g.computeVertexNormals()
    return g
  }
  const kit = wingEquipment[stock]
  const wings = kit ? { ...kit, panel: wing(depth, false), lip: wing(depth, true) } : undefined
  return {
    start, depth, crown: depth(roofDeck, 0), crewBay: aero ? 0 : 1.02,
    shell: skin(false), glass: aero ? skin(true) : undefined, wings,
  }
}

const lens = new T.MeshBasicMaterial({ name: 'Cab lens', toneMapped: false })
const halo = new T.MeshBasicMaterial({
  name: 'Cab halo', transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  toneMapped: false, fog: false, opacity: 0.72,
  map: moduleCanvas(64, 64, c => {
    const gradient = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    gradient.addColorStop(0, '#ffffffff')
    gradient.addColorStop(0.19, '#ffffff9c')
    gradient.addColorStop(0.42, '#ffffff36')
    gradient.addColorStop(1, '#ffffff00')
    c.fillStyle = gradient
    c.fillRect(0, 0, 64, 64)
  }),
})
const warm = new T.Color(0xfff1cd).multiplyScalar(1.65)
const crimson = new T.Color(0xff1935).multiplyScalar(1.38)
const off = new T.Color(0)
const bezel = new T.CylinderGeometry(0.5, 0.5, 1, 12)

// One lens draw and one additive draw for both ends. Only the instance
// colours change at a reversal; GPU binding keeps the two instance buffers.
export function cabLights(b: Batch) {
  const lamps: { end: number; roof: boolean }[] = []
  function add(x: number, y: number, z: number, end: number, roof = false) {
    lamps.push({ end, roof })
    const size = roof ? 0.104 : 0.12
    b.block(x, y, z, size + 0.03, 0.08, size + 0.03, 0xb7c0c8, steel, 0, 0, Math.PI / 2, bezel)
    b.block(x + end * 0.043, y, z, size, 0.015, size, 0xffffff, lens, 0, 0, Math.PI / 2, bezel)
    b.wall(x + end * 0.056, y, z, size * 4.6, size * 4.6, end * Math.PI / 2, halo)
  }
  function bind() {
    const meshes = b.parent.children.filter((m): m is T.InstancedMesh =>
      m instanceof T.InstancedMesh && (m.material === lens || m.material === halo))
    let previous = 0
    return (direction: number) => {
      if (previous === direction) return
      previous = direction
      for (const m of meshes) {
        lamps.forEach(({ end, roof }, i) => m.setColorAt(i, end === direction ? warm : roof ? off : crimson))
        m.instanceColor!.needsUpdate = true
      }
    }
  }
  return { add, bind }
}

const hose = new T.TubeGeometry(new T.CatmullRomCurve3([
  new T.Vector3(0, 0, -0.087), new T.Vector3(0.08, -0.22, -0.075),
  new T.Vector3(0.095, -0.27, 0), new T.Vector3(0.06, -0.22, 0.075), new T.Vector3(0, 0, 0.087),
]), 10, 0.019, 6)

function underCab(b: Batch, near: Batch, x: number, d: number, aero: boolean) {
  const { paintedSteel, matteRubber } = jrPbr()
  const yaw = d > 0 ? 0 : Math.PI
  const X = (offset: number) => x + offset * d
  // Shibata head: drawbar, casting, projecting key and opposite socket.
  b.block(X(-0.24), -0.23, 0, 0.82, 0.48, 0.92, 0x39424a, paintedSteel)
  b.block(X(0.18), -0.2, 0, 0.26, 0.22, 0.29, 0x46515a, steel)
  b.block(X(0.316), -0.2, 0, 0.12, 0.27, 0.422, 0x687078, steel)
  b.block(X(keyOffset), -0.2, -d * 0.096, keyLength, 0.123, 0.115, 0x939997, steel)
  b.block(X(0.381), -0.2, d * 0.094, 0.016, 0.147, 0.122, 0x85898e, matteRubber)
  b.block(X(0.267), -0.413, 0, 0.219, 0.136, 0.362, 0x838c92, paintedSteel)
  near.block(X(0.38), -0.41, 0, 0.022, 0.092, 0.306, 0xffffff, matteRubber)
  for (let k = -3; k <= 3; k++) {
    near.block(X(0.394), -0.408, k * 0.041, 0.024, 0.014, 0.024, 0xcbab74, steel, 0, 0, Math.PI / 2, bezel)
  }
  for (const s of [-1, 1]) {
    const tilt = s * d * (aero ? 0.51 : 0.25)
    const span = 1.012 / Math.cos(tilt)
    const setback = 0.066 - 0.51 * Math.tan(Math.abs(tilt))
    // Swept wings leave the drawgear and jumper clear at the apex.
    b.block(X(setback), -0.291, s * 0.79, 0.21, 0.496, span, 0x65717a, paintedSteel, tilt)
    b.block(X(setback + 0.041), -0.553, s * 0.79, 0.153, 0.079, span + 0.01, 0x393f48, steel, tilt)
    near.block(X(0.194), -0.129, s * 0.483, 1, 1, 1, 0xffffff, matteRubber, yaw, 0, 0, hose)
    for (const dz of [-0.087, 0.087]) {
      near.block(X(0.144), -0.118, s * 0.483 + dz, 0.145, 0.072, 0.069, 0xa1a4a0, steel)
    }
    const grille = setback + 0.111 / Math.cos(tilt) - 0.148 * Math.tan(Math.abs(tilt))
    for (let j = 0; j < 4; j++) {
      near.block(X(grille), -0.15 - j * 0.074, s * 0.938, 0.021, 0.036, 0.45, 0xffffff, matteRubber, tilt)
    }
  }
  b.block(X(0.117), -0.55, 0, 0.151, 0.084, 0.563, 0x393f48, steel)
}

export function cab(
  b: Batch, near: Batch, x: number, d: number, stock: StockId, livery: readonly number[],
  face: ReturnType<typeof cabShape> & { material: T.Material },
  lights: ReturnType<typeof cabLights>, sign?: { material: T.Material; quad: T.BufferGeometry; express: boolean },
) {
  const { paintedSteel, matteRubber } = jrPbr()
  const { shell, depth, glass, wings, material } = face
  const [paint, stripe, trim] = livery
  const yaw = d > 0 ? 0 : Math.PI
  const front = (y: number, z: number, extra = 0) => x + d * (depth(y, z) + extra)
  b.block(x, 0, 0, 1, 1, 1, 0xffffff, material, yaw, 0, 0, shell)
  if (glass) b.block(x, 0, 0, 1, 1, 1, 0xffffff, cockpit, yaw, 0, 0, glass)
  underCab(b, near, front(0.14, 0), d, !!glass)
  for (const s of [-1, 1]) {
    if (wings) {
      b.block(x, 0, s * wingZ, 1, 1, 1, paint, paintedSteel, yaw, 0, 0, wings.panel)
      b.block(x, 0, s * wingZ, 1, 1, 1, 0xffffff, matteRubber, yaw, 0, 0, wings.lip)
      for (const [y, h, color] of [[0.624, 0.201, stripe], [0.474, 0.047, trim]]) {
        b.block(front(y, wingZ, 0.029), y, s * wingZ, 0.337, h, 0.084, color, paintedSteel)
      }
    }
    if (face.crewBay) {
      const center = x + (face.start - face.crewBay / 2) * d
      b.block(center, 1.398, s * 1.459, 0.962, 0.996, 0.034, 0xffffff, matteRubber)
      b.block(center, 1.398, s * 1.474, 0.899, 0.934, 0.017, 0xffffff, cockpit)
      near.block(center - 0.42 * d, 0.812, s * 1.476, 0.165, 0.029, 0.03, 0xc3cacc, steel)
    }
    const pivot = stock === '281' ? 1.32 : glass ? 1.04 : 0.929
    const tip = glass ? 2.025 : 1.749
    const Z = s * 0.676
    b.pipe(front(pivot, 0.872, 0.055), pivot, s * 0.872, front(tip - 0.26, Z, 0.06), tip - 0.26, Z,
      0.026, 0xffffff, matteRubber, true)
    b.pipe(front(pivot + 0.18, Z, 0.063), pivot + 0.18, Z, front(tip, Z, 0.063), tip, Z,
      0.034, 0xffffff, matteRubber, true)
    // Coupled cabs keep the hardware but do not illuminate the gangway.
    if (sign) {
      for (const off of [-0.087, 0.087]) {
        const z = s * (0.872 + off)
        lights.add(front(0.32, z, 0.038), 0.32, z, d)
      }
    }
    if (wings && wings.pod !== 'none') {
      const twin = wings.pod === 'twin'
      const z = s * (twin ? 0.823 : 0.092)
      const X = front(2.524, z, 0.046)
      if (twin || s > 0) {
        b.block(X - d * 0.095, 2.536, twin ? z : 0, 0.282, 0.219, twin ? 0.238 : 0.487, paint, paintedSteel)
        b.block(X + d * 0.047, 2.536, twin ? z : 0, 0.029, 0.177, twin ? 0.201 : 0.449, 0xffffff, matteRubber)
      }
      if (sign) lights.add(X + d * 0.07, 2.536, z, d, true)
    }
  }
  if (sign && stock !== '281') {
    const y = glass ? 2.244 : 2.16
    const h = sign.express ? 0.245 : 0.38
    const slope = (depth(y - h / 2, 0) - depth(y + h / 2, 0)) / h
    b.block(front(y, 0, glass ? 0.06 : 0.019), y, 0, sign.express ? 1.12 : 1.84, h, 1,
      0xffffff, sign.material, d * Math.PI / 2, -Math.atan(slope), 0, sign.quad)
  }
}
