import * as T from 'three'
import { Batch, canvas, contact, glow, label, random, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { localMinutes } from '../rail/rail.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { umedaFaceMaterial, type Ink } from '../signage/index.ts'
import { akatsukiBed, akatsukiDoors, akatsukiPiers, akatsukiPortal, akatsukiSite } from './akatsukiLayout.ts'

const pi = Math.PI
const half = pi / 2
const plinthTop = 2.176

function terrazzo(b: Batch) {
  const tile = 0.627
  const size = 11 * tile
  const graniteMat = jrPbr().flamedGranite
  const marbleMat = jrPbr().honedMarble
  b.block(0, 0.008, 0, size, 0.008, size, 0x726a60, graniteMat)
  for (let i = -5; i <= 5; i++) {
    for (let j = -5; j <= 5; j++) {
      const edge = Math.max(Math.abs(i), Math.abs(j)) === 5
      const light = !edge && (i + j) % 2 === 0
      const color = light ? 0xf6f0e4 : edge ? 0x766c64 : 0x948474
      b.block(i * tile, 0.015, j * tile, tile - 0.004, 0.006, tile - 0.004, color, light ? marbleMat : graniteMat)
    }
  }
  // Flush metal floor inlay on the Central Gate approach.
  const map = canvas(480, 320, (c) => {
    c.fillStyle = '#ded4c1'
    c.fillRect(0, 0, 480, 320)
    c.strokeStyle = '#655542'
    c.lineWidth = 3
    c.strokeRect(11, 11, 458, 298)
    label(c, '暁の広場', 240, 75, 63, '#524939', 620, 'center', 408)
    label(c, 'AKATSUKI PLAZA', 240, 261, 36, '#524939', 560, 'center', 411)
    for (let i = 0; i < 5; i++) {
      c.fillStyle = ['#ac6131', '#ac7943', '#988556', '#6b7d80', '#484f60'][i]
      c.fillRect(176 + i * 8, 129 + i * 17, 128 - i * 16, 14)
    }
  })
  b.block(0, 0.007, 3.92, 0.821, 0.007, 0.557, 0x71644d, steel)
  const plate = new T.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0.33 })
  b.block(0, 0.013, 3.92, 0.797, 0.532, 1, 0xffffff, plate, 0, -half, 0, new T.PlaneGeometry())
  contact(b, 0, 0, 0, 6.39, 5.83)
}

function pedestal(root: T.Group, b: Batch) {
  const geo = new T.BoxGeometry(1, 1, 1)
  const { position, normal } = geo.attributes
  const tint: number[] = []
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) + 0.5
    const x = position.getX(i) * (1.24 + 0.117 * t) + 0.119 - 0.212 * t
    const z = position.getZ(i) * (1.296 - 0.518 * t) - 0.115 * t
    position.setXYZ(i, x, 0.022 + (plinthTop - 0.022) * t, z)
    const front = Math.abs(normal.getZ(i)) > 0.5
    tint.push(...new T.Color(front ? 0xc59e84 : 0x364051).toArray())
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.computeVertexNormals()
  const rand = random(184)
  const map = canvas(256, 384, (c) => {
    c.fillStyle = '#faf7f3'
    c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 370; i++) {
      c.fillStyle = i % 3 ? '#8a68460b' : '#fffdfa48'
      c.fillRect(rand() * 256, 0, 0.41 + rand() * 2.14, 384)
    }
    c.fillStyle = '#49413e2b'
    for (let i = 0; i < 2100; i++) c.fillRect(rand() * 256, rand() * 384, rand() * 1.7, 1.02)
  })
  const base = new T.Mesh(geo, new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.62 }))
  base.name = 'Akatsuki stone'
  base.castShadow = base.receiveShadow = true
  root.add(base)
  // The crown follows the offset of the stone, not the centre of the bed.
  const cap = new T.CylinderGeometry(0.674, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4)
  b.block(-0.09, plinthTop - 0.068, -0.114, 1.466, 0.082, 0.876,
    0xa6a099, jrPbr().flamedGranite, 0, 0, 0, cap)
  b.block(-0.093, plinthTop - 0.018, -0.115, 1.408, 0.024, 0.829, 0xc3beb3, steel)
}

// A small asymmetric sweep. Each ring rises toward a different quadrant;
// walking around the island changes the silhouette as well as the glaze.
function dawn(root: T.Group) {
  const tones = [
    0x24325e, 0x304d8d, 0x4682ba, 0x72aecc, 0xabe0e8, 0xd7ebec, 0xffefcb,
    0xffdd7b, 0xf9b748, 0xfc8d4c, 0xe35c39, 0xc83327,
  ]
  const profile = new T.CatmullRomCurve3([
    new T.Vector3(0.294, 0, 0),
    new T.Vector3(0.687, 0.131, 0.036),
    new T.Vector3(0.986, 0.315, 0.082),
    new T.Vector3(1.143, 0.506, 0.113),
    new T.Vector3(0.997, 0.615, 0.095),
    new T.Vector3(0.531, 0.745, 0.048),
    new T.Vector3(0, 0.791, 0),
  ])
  const pos: number[] = [], tint: number[] = [], faces: number[] = []
  // Bands crowd the rising side: from eye level the crown hides its
  // upper surface. Carry the last vermilion strip up over the lip.
  const n = 48, rings = 21
  for (let row = 0; row < rings + tones.length; row++) {
    const band = Math.floor(row / 2)
    const t = (row < 2 * tones.length ? band + (row % 2 ? 0.913 : 0) : row - tones.length) / rings
    const { x: radius, y: rise, z: lean } = profile.getPoint(t)
    const color = new T.Color(tones[Math.min(band, tones.length - 1)])
    for (let j = 0; j < n; j++) {
      const angle = (j / n) * 2 * pi
      const arc = Math.sin(pi * t)
      const x = radius * Math.cos(angle) - 0.095 + 0.073 * t
      const y = rise - lean * Math.cos(angle) + 0.051 * arc * Math.sin(angle * 2 + t)
      const z = radius * (0.58 * Math.sin(angle) + 0.127 * arc * Math.sin(angle * 2 - t)) - 0.115
      pos.push(x, plinthTop + y, z)
      tint.push(...color.toArray())
      if (row) {
        const a = (row - 1) * n + j, b = (row - 1) * n + ((j + 1) % n)
        faces.push(a, a + n, b, b, a + n, b + n)
      }
    }
  }
  const top = pos.length / 3
  pos.push(-0.022, plinthTop + 0.791, -0.115)
  tint.push(...new T.Color(tones.at(-1)!).toArray())
  for (let j = 0; j < n; j++) faces.push(top - n + j, top, top - n + ((j + 1) % n))
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const ceramic = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.219, metalness: 0.087 }))
  ceramic.name = 'Akatsuki ceramic'
  ceramic.castShadow = ceramic.receiveShadow = true
  root.add(ceramic)
}

// Folded leaves share a single colour mesh. No per-leaf objects or textures.
function planters(root: T.Group, b: Batch) {
  const rand = random(47548)
  const { front, side, rim, height } = akatsukiBed
  const pos: number[] = [], tint: number[] = [], faces: number[] = []
  function sprig(x: number, z: number, lime: boolean) {
    for (let j = 0; j < 7; j++) {
      const angle = (j + rand()) * 2 * pi / 7
      const dx = Math.cos(angle), dz = Math.sin(angle)
      const reach = 0.122 + rand() * 0.214
      const rise = 0.158 + rand() * 0.131
      const width = 0.049 + rand() * 0.048
      const color = new T.Color((lime ? [0x87a92f, 0xa3b937, 0x659332] : [0x356231, 0x487831, 0x215237])[j % 3])
      const i = pos.length / 3
      function vertex(d: number, h: number, w: number, glow: number) {
        pos.push(x + d * dx - w * dz, height - 0.038 + h, z + d * dz + w * dx)
        tint.push(color.r * glow, color.g * glow, color.b * glow)
      }
      vertex(0, 0, 0, 0.31)
      vertex(reach * 0.53, rise * 0.9, width, 0.76)
      vertex(reach * 0.56, rise, 0, 1.42)
      vertex(reach * 0.49, rise * 0.92, -width, 0.83)
      vertex(reach, rise * (0.61 + 0.57 * rand()), 0, 1.18)
      faces.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 1, i + 4, i + 2, i + 2, i + 4, i + 3)
    }
  }
  for (let corner = 0; corner < 4; corner++) {
    const rot = corner * half
    const dx = Math.cos(rot), dz = -Math.sin(rot)
    const w = (corner % 2 ? side : front) / 3
    const v = ((corner % 2 ? front : side) + rim) / 2
    const graniteMat = jrPbr().flamedGranite
    const woodMat = jrPbr().architecturalWood
    for (const k of [-1, 0, 1]) {
      const x = k * w * dx - v * dz, z = k * w * dz + v * dx
      b.block(x, height / 2 + 0.018, z, w - 0.01, height - 0.019, rim - 0.01, 0x68664e, graniteMat, rot)
      const a = x - (rim / 2) * dz, c = z + (rim / 2) * dx
      for (let j = 0; j < 4; j++) {
        b.block(a, 0.092 + 0.104 * j, c, w - 0.043, 0.095, 0.031, 0x8c7658, woodMat, rot)
      }
      for (const s of [-1, 1]) {
        const shift = (s * (w - 0.049)) / 2
        b.block(a + dx * shift, 0.24, c + dz * shift, 0.038, 0.436, 0.046, 0x312f20, steel, rot)
        for (let j = -3; j <= 3; j++) {
          const u = (j + rand() * 0.39 - 0.2) * w / 7
          sprig(x + u * dx - dz * s * 0.112, z + u * dz + dx * s * 0.112, k !== 0 && s === 1)
        }
      }
    }
  }
  const leaves = new T.BufferGeometry()
  leaves.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  leaves.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  leaves.setIndex(faces)
  leaves.computeVertexNormals()
  const mesh = new T.Mesh(leaves, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.79 }))
  mesh.name = 'Akatsuki planters'
  mesh.receiveShadow = true
  root.add(mesh)
}

const silver = 0xb8bab8
const stone = 0xb5a083
const graphite = 0x29282d

function northDoors(b: Batch) {
  const { x, pitch, opening, height, lintel, top } = akatsukiPortal
  const width = 3 * pitch
  const pocket = (pitch - opening) / 2
  const glassMat = archGlass()
  const painted = jrPbr().paintedSteel
  for (const d of akatsukiDoors) {
    // Keep fixed side panes on the bus side of the door tracks. Both
    // retracting leaves can park behind these jambs without intersecting.
    for (const s of [-1, 1]) {
      const u = d.x - x + s * (opening + pocket) / 2
      b.block(u, height / 2, -0.107, pocket, height, 0.029, ARCH_GLASS_COLOR, glassMat)
      b.block(u, 0.092, -0.107, pocket, 0.168, 0.075, silver, steel)
      b.block(u, 1.035, -0.107, pocket, 0.039, 0.033, d.stripe, painted)
      b.block(u, height + 0.07, -0.059, pocket, 0.139, 0.16, silver, steel)
      const jamb = u - s * (pocket / 2 - 0.048)
      b.block(jamb, height / 2, -0.106, 0.079, height, 0.075, silver, steel)
      b.block(jamb, (lintel + top) / 2, 0, 0.067, top - lintel, 0.124, silver, steel)
    }
  }
  for (let i = 0; i <= 3; i++) {
    const u = pitch * (i - 1.5)
    b.block(u, height / 2, 0, 0.072, height, 0.244, silver, steel)
    b.block(u, (lintel + top) / 2, 0, 0.073, top - lintel, 0.162, silver, steel)
  }
  b.block(0, (height + 0.141 + lintel) / 2, 0, width, lintel - height - 0.141, 0.29, silver, steel)
  b.block(0, (lintel + top) / 2, 0, width, top - lintel, 0.034, ARCH_GLASS_COLOR, glassMat)
  b.block(0, top - 0.038, 0, width, 0.075, 0.196, silver, steel)
  const bus = umedaFaceMaterial(
    { jp: 'JR高速バスのりば', en: 'JR Highway Bus', icons: ['bus'] },
    2.794, 0.413, 'jrDark', 'Akatsuki to highway buses',
  )
  const station = umedaFaceMaterial(
    { jp: 'JR線のりば　中央口', en: 'JR Lines · Central Gate', badges: ['JR'] },
    2.794, 0.413, 'jrDark', 'Akatsuki to JR',
  )
  b.block(0, 2.513, 0, 2.844, 0.458, 0.322, graphite, steel)
  b.wall(0, 2.513, 0.166, 2.794, 0.413, 0, bus)
  b.wall(0, 2.513, -0.166, 2.794, 0.413, pi, station)
}

// Original rail-travel silhouettes shared between the two illuminated
// poster banks and the overhead display. No external advertising assets.
const trips = [
  ['大阪', 'OSAKA', '#073b73', '#3178b0', '#fd8351', '#142442'],
  ['神戸', 'KOBE', '#271f59', '#934475', '#f49253', '#181c3f'],
  ['琵琶湖', 'LAKE BIWA', '#12657d', '#299b99', '#f3b754', '#133e51'],
  ['京都', 'KYOTO', '#752642', '#ab484d', '#ed9964', '#371d3b'],
]
function panorama(c: Ink, w: number, h: number, frame: number, poster: boolean) {
  const [jp, en, sky, middle, sunset, ink] = trips[frame]
  const rng = random(253 + frame)
  const gradient = c.createLinearGradient(0, 0, 0, h * 0.81)
  gradient.addColorStop(0, sky)
  gradient.addColorStop(0.55, middle)
  gradient.addColorStop(1, sunset)
  c.fillStyle = gradient
  c.fillRect(0, 0, w, h)
  const centre = poster ? 0.57 : 0.764
  c.fillStyle = '#ffedb8'
  c.beginPath()
  c.arc(w * centre, h * (poster ? 0.568 : 0.488), h * (poster ? 0.094 : 0.322), 0, 2 * pi)
  c.fill()
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ink + ['33', '90', 'df'][i]
    c.beginPath()
    c.moveTo(0, h * 0.81)
    for (let u = 0; u <= w + 3; u += 3) {
      const crest = 0.579 + 0.066 * i + 0.044 * Math.sin(u * 0.022 + i) + 0.023 * Math.sin(u * 0.054 - i)
      c.lineTo(u, h * (crest + rng() * 0.013))
    }
    c.lineTo(w, h * 0.81)
    c.fill()
  }
  if (frame < 2) {
    for (let i = 0; i < w; i += 29) {
      const v = h * (0.55 + rng() * 0.169 - (i > w * 0.59 && !poster ? rng() * 0.24 : 0))
      c.fillStyle = ink
      c.fillRect(i, v, 30, 0.83 * h - v)
      c.fillRect(i + 8, v - 5, 13, 6)
      c.fillStyle = '#ffc976'
      for (let j = v + 8; j < 0.807 * h; j += 8) if (rng() > 0.34) c.fillRect(i + 4, j, 8 + 12 * rng(), 2.1)
    }
  }
  c.fillStyle = ink
  c.fillRect(0, 0.814 * h, w, h * 0.19)
  for (let i = 0; i < w / 4; i++) {
    const u = rng() * w
    c.fillStyle = Math.abs(u / w - centre) < 0.08 ? '#ffca729b' : '#85cae550'
    c.fillRect(u, h * (0.83 + rng() * 0.17), 7 + rng() * 17, 1 + rng() * 2)
  }
  const start = poster ? w / 2 : w * 0.067
  const align = poster ? 'center' : 'left'
  label(c, jp, start, h * (poster ? 0.24 : 0.353), h * (poster ? 0.117 : 0.382), '#fffdf1', 780, align, w * 0.79)
  label(c, en, start, h * (poster ? 0.34 : 0.619), h * (poster ? 0.045 : 0.091), '#fff2bf', 670, align, w * 0.79)
}

function mediaWall(b: Batch) {
  const { pitch, pier, cabinet, top } = akatsukiPortal
  const width = 3 * pitch + 2 * pier
  const posters = new T.MeshBasicMaterial({
    map: canvas(1024, 544, (c) => {
      for (let i = 0; i < 4; i++) {
        c.save()
        c.translate(i * 256, 0)
        c.beginPath()
        c.rect(0, 0, 256, 544)
        c.clip()
        panorama(c, 256, 544, i, true)
        c.restore()
      }
    }),
    toneMapped: false,
    name: 'Akatsuki travel posters',
  })
  const stoneMat = jrPbr().honedMarble
  for (const { sign, u, offset } of akatsukiPiers) {
    b.block(u, top / 2, 0, pier, top, 0.608, 0xd4bf9e, stoneMat)
    for (let j = 1; j <= 6; j++) b.block(u, j * 0.619, 0, pier + 0.01, 0.018, 0.616, 0x715b4d, steel)
    b.block(u, 1.215, offset, 0.351, 2.428, cabinet, graphite, steel)
    b.wall(u - sign * 0.182, 1.354, offset, cabinet - 0.055, 1.984, -sign * half, posters)
    for (let i = -2; i <= 2; i++) {
      const v = offset + i * (cabinet - 0.055) / 4
      b.block(u - sign * 0.182, 1.354, v, 0.026, 1.997, 0.048, graphite, steel)
    }
    b.block(u, 0.159, offset, 0.39, 0.287, cabinet, 0x524e48, steel)
    b.block(u, 5.274, 0.605, 0.277, 1.046, 0.243, 0x191a1b, steel, 0, 0.13 * pi)
  }
  // This casing is south of the 2F edge and its existing, north-facing
  // twin O-Vision panels. Nothing projects onto the upper walking deck.
  b.block(0, 5.45, 0.346, width, 3.128, 0.497, 0xbca46a, steel)
  b.block(0, 5.45, 0.634, 11.127, 3.117, 0.146, graphite, steel)
  // Return the metal into the black reveal, strictly outside the 11 x 3 m image.
  for (const s of [-1, 1]) {
    b.block(s * 5.514, 5.45, 0.716, 0.021, 3.037, 0.058, 0x161b20, steel)
    b.block(s * 5.544, 5.45, 0.726, 0.036, 3.109, 0.085, silver, steel)
    b.block(0, 5.45 + s * 1.513, 0.714, 11.005, 0.02, 0.062, 0x161b20, steel)
    for (let j = -2; j <= 2; j++)
      b.block(j * 2.21, 5.45 + s * 1.54, 0.728, 2.203, 0.031, 0.082, silver, steel)
  }
  b.block(0, 4.632, -0.045, width, 1.492, 0.302, 0x928574, archPlasterMat())
  for (const u of [-5.06, -2.53, 0, 2.53, 5.06]) b.block(u, 3.879, 0.28, 0.164, 0.023, 0.167, 0xfee9cb, glow)

  // JR 2026 pp.1–2: one 11 x 3 m panel, fifteen-second cuts. As at
  // O-Vision, a single per-visit atlas keeps changes off the upload path.
  const frames = canvas(1408, 1152, (c) => {
    for (let j = 0; j < 3; j++) {
      c.save()
      c.translate(0, 384 * j)
      panorama(c, 1408, 384, j, false)
      c.restore()
    }
  })
  frames.repeat.y = 1 / 3
  frames.offset.y = 2 / 3
  const led = new T.MeshBasicMaterial({ map: frames, name: 'Central Sound Vision', toneMapped: false })
  led.userData.reactive = 0.8
  b.wall(0, 5.45, 0.716, 11, 3, 0, led)
  return (time: number) => {
    led.color.setScalar(localMinutes(time) < 360 ? 0 : 1.12)
    frames.offset.y = (2 - Math.floor(time / 15) % 3) / 3
  }
}

export function akatsukiArt(parent: T.Object3D) {
  const root = new T.Group()
  const { x, z } = akatsukiSite
  root.name = 'Akatsuki Plaza'
  root.position.set(x, 0, z)
  parent.add(root)
  const b = new Batch(root)
  terrazzo(b)
  pedestal(root, b)
  dawn(root)
  planters(root, b)
  b.finish()
  const front = new T.Group()
  front.position.z = akatsukiPortal.z - z
  root.add(front)
  const facade = new Batch(front)
  northDoors(facade)
  const update = mediaWall(facade)
  facade.finish()
  return (p: Pos, time = 0) => {
    const d = Math.hypot(p.x - x, p.z - z)
    root.visible = p.y >= -6 && p.y < 46 && d < 156
    if (p.y >= -1.3 && p.y < 15 && d < 72 && p.z > akatsukiPortal.z) update(time)
  }
}
