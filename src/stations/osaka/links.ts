import * as T from 'three'
import {
  Batch,
  board,
  canvas,
  contact,
  glass,
  glow,
  hanging,
  label,
  solid,
  steel,
  warm,
} from '../../core/art.ts'
import { localPoint, type Pos } from '../../core/world.ts'
import { foodAlley } from './oishii.ts'
import {
  oishii,
  linksEdges,
  groundOutline,
  linksRows,
  hotelDoor,
  atriumPosts,
  visionSite,
  roundScreen,
  yodoBridges,
  tunnelSupports,
  linksDeck,
  hoshi,
} from './linksLayout.ts'
import { hotel, shoppingPodium } from './linksTower.ts'
import { showcases } from './showcases.ts'
import { electronics } from './electronics.ts'

const pi = Math.PI,
  frame = 0x323b42,
  grey = 0x969c99
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const lightStone = new T.MeshStandardMaterial({ emissive: 0x5a5148, roughness: 0.59, side: T.DoubleSide })

function shelter(parent: T.Group) {
  const roof = new Batch(parent),
    fine = new Batch(parent)
  const pos: number[] = [],
    ix: number[] = []
  // B-deck and A-deck have a barrel canopy. The perimeter follows the
  // changes in tangent on both buildings, including the wrap at Shibata.
  for (const line of [...yodoBridges, linksDeck]) {
    const outdoor = line === linksDeck
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [X, Z] = line[i],
        angle = Math.atan2(X - x, Z - z)
      const length = Math.hypot(X - x, Z - z)
      if (length < 0.05) continue
      const at = (u: number, v: number) => localPoint(x, z, angle, u, v)
      const n = Math.ceil(length / (outdoor ? 3.63 : 2.43))
      const half = outdoor ? 2.37 : 2.83
      const edge = (k: number, t: number): [number, number, number] => {
        const phi = (k * pi) / 12,
          [a, c] = at(half * Math.cos(phi), t)
        return [a, 9.054 + Math.sin(phi) * (outdoor ? 0.783 : 1.314), c]
      }
      for (let k = 0; k < 12; k++) {
        const j = pos.length / 3
        pos.push(
          ...edge(k, -0.104),
          ...edge(k + 1, -0.104),
          ...edge(k + 1, length + 0.104),
          ...edge(k, length + 0.104),
        )
        ix.push(j, j + 1, j + 2, j, j + 2, j + 3)
        if (k % 3 === 0) roof.pipe(...edge(k, 0), ...edge(k, length), 0.082, frame, steel, true)
        for (let m = 0; m < n; m++)
          fine.pipe(...edge(k, (length * m) / n), ...edge(k + 1, (length * m) / n), 0.103, frame, steel, true)
      }
      for (const d of [-1, 1]) {
        const [u, v] = at(d * half, length / 2)
        roof.block(u, 9.01, v, 0.19, 0.193, length + 0.13, frame, steel, angle)
        roof.block(u, 8.911, v, 0.072, 0.031, length + 0.11, 0xffebcb, glow, angle)
        if (!outdoor) {
          const [a, c] = at(d * 3.08, length / 2)
          roof.block(a, 5.681, c, 0.344, 0.753, length + 0.29, 0x383d42, steel, angle)
          roof.block(a, 5.45, c, 0.383, 0.068, length + 0.29, 0xffdd94, glow, angle)
        }
      }
      // Recessed, flush line through the two approaches; no rails
      // crossing the level join to the perimeter.
      if (!outdoor) {
        const [u, v] = at(0.83, length / 2)
        roof.block(u, 6.016, v, 0.316, 0.027, length, 0xe4b13c, solid, angle)
        for (const off of [-0.109, -0.037, 0.037, 0.109]) {
          const [a, c] = at(0.83 + off, length / 2)
          fine.block(a, 6.036, c, 0.024, 0.018, length, 0xffdb5d, solid, angle)
        }
      }
    }
  }
  for (const [x, z] of tunnelSupports) {
    roof.pipe(x, 6, z, x, 9.16, z, 0.129, frame, steel, true)
    roof.pipe(x, 6, z, x, 6.26, z, 0.174, grey, steel, true)
    roof.pipe(x, 6.988, z, x, 7.092, z, 0.151, warm, glow)
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  sheet.setIndex(ix)
  sheet.computeVertexNormals()
  const glazing = glass.clone()
  glazing.opacity = 0.184
  parent.add(new T.Mesh(sheet, glazing))
  roof.finish(207)
  fine.finish(91)
}

function facade(g: T.Group) {
  const b = new Batch(g),
    trim = new Batch(g)
  const pane = glass.clone()
  pane.opacity = 0.12
  pane.side = T.FrontSide
  for (const { x, y, z, yaw, length: w, open } of linksEdges) {
    const element = (
      u: number,
      h: number,
      d: number,
      W: number,
      H: number,
      D: number,
      tint: number,
      m: T.Material = solid,
      batch = b,
    ) => {
      const [a, c] = localPoint(x, z, yaw, u, d)
      batch.block(a, y + h, c, W, H, D, tint, m, yaw)
    }
    if (y < 0) {
      if (!open) {
        element(0, 2.135, 0, w, 4.27, 0.143, 0xd3cbc1)
        for (const h of [0.117, 1.111, 3.92]) element(0, h, 0, w, 0.147, 0.166, frame, steel)
        for (const h of [1.278, 3.79])
          element(0, h, 0, w, 0.056, 0.167, h < 2 ? 0xb32b2d : 0xffefda, h < 2 ? solid : glow)
        const n = Math.ceil(w / 2.527)
        for (let i = 0; i < n; i++) element((i / n - 0.5) * w, 2.131, 0, 0.048, 4.257, 0.196, grey, steel)
        if (w > 14) {
          for (const side of [-1, 1]) {
            const [a, c] = localPoint(x, z, yaw, 0, 0.099 * side)
            b.wall(
              a,
              -3.56,
              c,
              5.54,
              1.082,
              yaw + (side === 1 ? 0 : pi),
              board('ヨドバシカメラ  ・  LINKS UMEDA', 'B1    MULTIMEDIA UMEDA', '#942129'),
            )
          }
        }
      } else {
        element(0, 3.87, 0, w, 0.8, 0.18, frame, steel)
        element(0, 3.46, 0, w - 0.03, 0.062, 0.226, warm, glow)
      }
      continue
    }
    element(0, 5.72, 0, w + 0.19, 0.571, 0.731, metal, steel)
    element(0, 5.39, 0.111, w + 0.069, 0.116, 0.574, 0x252831)
    element(0, 5.36, 0.348, w + 0.053, 0.061, 0.052, warm, glow)
    if (open) {
      element(0, 4.316, 0, w, 1.77, 0.072, 0x97aebb, pane)
      element(0, 3.461, 0, w + 0.18, 0.23, 0.782, frame, steel)
      element(0, 3.313, 0, w - 0.12, 0.042, 0.416, white, glow)
      continue
    }
    element(0, 2.69, 0, w, 5.43, 0.059, 0x6f94ac, pane)
    for (const h of [0.12, 3.5, 4.82]) element(0, h, 0, w, 0.147, 0.17, frame, steel)
    const n = Math.ceil(w / 1.672)
    for (let j = 0; j < n; j++) {
      const u = w * (j / n - 0.5)
      element(u, 2.711, 0, j % 6 === 0 ? 0.172 : 0.083, 5.423, 0.177, frame, steel)
      element(u, 2.71, 0.079, 0.037, 5.43, 0.063, grey, steel, trim)
      if (j % 6 === 1) element(u + 0.69, 5.15, 0.031, 1.271, 0.034, 0.117, 0xffd798, glow, trim)
    }
  }
  const outline = new T.Shape(groundOutline.map(([x, z]) => new T.Vector2(x, -z)))
  b.block(0, 11.82, 0, 1, 1, 1, 0xf0ebe7, lightStone, 0, -pi / 2, 0, new T.ShapeGeometry(outline))
  for (const y of [0, 6])
    for (let j = 0; j < 28; j++) {
      const x = 86.23 + j * 3.2
      b.block(x, 5.138 + y, -126.41, 0.074, 0.053, 12.46, 0xffe9cd, glow)
      for (let k = -1; k <= 1; k++) {
        const z = -183.61 - k * 2.72 + (x - 139) * 0.124
        if (x > 109 && x < 125 && y === 0) continue
        b.block(x, y + 5.23, z, 3.197, 0.126, 2.683, k === 0 ? 0xc3ae8f : 0xb59d86, lightStone, -0.124)
        b.block(x, y + 5.14, z - 1.29, 3.197, 0.058, 0.076, warm, glow, -0.124)
      }
    }
  for (const y of [0, 6]) {
    b.block(hotelDoor.x, y + 2.693, hotelDoor.z, 12, 5.386, 0.219, 0x312720, steel, hotelDoor.yaw)
    const door = (
      u: number,
      h: number,
      d: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      m: T.Material = solid,
    ) => {
      const [x, z] = localPoint(hotelDoor.x, hotelDoor.z, hotelDoor.yaw, u, d)
      b.block(x, y + h, z, W, H, D, ink, m, hotelDoor.yaw)
    }
    door(0, 1.67, 0.12, 5.084, 3.338, 0.066, 0x435558, steel)
    for (let j = -2; j <= 2; j++) door(j * 1.23, 1.669, 0.16, 0.064, 3.34, 0.079, 0xc5ba9b, steel)
    for (let j = 3; j <= 6; j++)
      for (const d of [-1, 1]) door(d * (j * 0.801 + 0.243), 1.79, 0.167, 0.032, 3.57, 0.146, 0xc09764, steel)
    door(0, 3.62, 0.2, 11.7, 0.08, 0.18, 0xffdf97, glow)
    const [x, z] = localPoint(hotelDoor.x, hotelDoor.z, hotelDoor.yaw, 0, 0.142)
    b.wall(
      x,
      y + 4.31,
      z,
      9.29,
      1.175,
      hotelDoor.yaw,
      board(
        'ホテル阪急レスパイア大阪',
        'Hotel Hankyu RESPIRE OSAKA     /     9F Lobby',
        '#332b24',
        '#f6e3bf',
      ),
    )
  }
  hanging(b, 89.31, 9.257, -135.91, 'カメラ ・ 時計', 'Cameras   /   Watches', '↑', -pi / 2, 4.73)
  hanging(b, 143.12, 9.206, -126.91, 'ヨドバシカメラ  2F', 'MULTIMEDIA UMEDA', '↑', 0, 5.16)
  hanging(b, 142.96, 9.311, -172.28, 'LINKS UMEDA', 'ユニクロ  ・  ホテル阪急レスパイア大阪', '↑', 0, 5.53)
  hanging(b, 125.43, 3.689, -157.53, 'スマートフォン  ・  携帯電話', 'Mobile Phones', '', pi / 2, 4.15)
  hanging(b, 132.3, -2.976, -131.9, 'ヨドバシカメラ   B1', 'PC    /    Apple shop', '↑', 0, 4.93)
  hanging(b, 190.61, -2.927, -142.08, 'オイシイもの横丁', 'LINKS UMEDA     /     B1', '↑', -0.293, 4.21)
  b.finish(227)
  trim.finish(106)
}

const metal = 0x676a6a,
  white = 0xfffaec
function displays(g: T.Group) {
  const b = new Batch(g)
  // Published LINKS Vision dimensions: the atrium, curved B1 portal and
  // cylindrical column all carry a low-rate original wayfinding loop.
  const map = canvas(1536, 438, () => {})
  const video = new T.MeshBasicMaterial({ map, toneMapped: false, color: new T.Color(1.24, 1.22, 1.21) })
  const light = new T.MeshBasicMaterial({ color: 0xfff2dc })
  const screen = (name: string, x: number, y: number, z: number, geometry: T.BufferGeometry) => {
    const m = new T.Mesh(geometry, video)
    m.name = name
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  const at = (u: number, v: number) => localPoint(visionSite.x, visionSite.z, visionSite.yaw, u, v)
  const yaw = visionSite.yaw
  const [X, Z] = at(0, -14.58)
  b.block(X, 3.982, Z, 11.21, 3.169, 0.33, frame, steel, yaw)
  const [sx, sz] = at(0, -14.39)
  const main = screen('1F LINKS Vision', sx, 3.99, sz, new T.PlaneGeometry(11, 3))
  main.rotation.y = yaw
  const portraitMap = canvas(384, 672, (c) => {
    c.fillStyle = '#fffdf5'
    c.fillRect(0, 0, 384, 672)
    label(c, 'ヨドバシカメラ', 192, 255, 42, '#9d2a27', 650, 'center', 329)
    label(c, 'L I N K S', 192, 346, 74, '#202121', 670, 'center', 331)
    label(c, 'U M E D A', 192, 414, 34, '#242229', 620, 'center')
  })
  const portrait = new T.MeshBasicMaterial({ map: portraitMap })
  const plate = new T.PlaneGeometry(0.9603, 1.6824)
  for (const [i, [u, v, count]] of atriumPosts.entries()) {
    const [x, z] = at(u, v)
    b.block(x, -0.428, z, 1.164, 10.992, 1.164, frame, steel, yaw)
    const dirs = [(-Math.sign(u) * pi) / 2, 0, pi]
    for (let j = 0; j < count; j++) {
      const a = yaw + dirs[j]
      const [U, V] = localPoint(x, z, a, 0, 0.59)
      const panel = new T.Mesh(plate, portrait)
      panel.rotation.y = a
      panel.position.set(U, -4.331, V)
      panel.name = 'B1 portrait'
      g.add(panel)
    }
    if (i < 2) b.block(x, -1.34, z, 1.19, 0.059, 1.2, 0xecdcbf, glow, yaw)
    contact(b, x, -6, z, 2.91, 2.91)
  }
  for (const d of [-1, 1]) {
    const [x, z] = at(5.56 * d, -6.09)
    b.block(x, -0.793, z, 0.163, 1.712, 14.92, 0x646361, steel, yaw)
    b.block(x, 0.541, z, 0.051, 1.049, 14.92, 0xa2bccd, glass, yaw)
    b.block(x, 1.11, z, 0.123, 0.117, 14.93, grey, steel, yaw)
    b.block(x, -0.096, z, 0.19, 0.052, 14.92, warm, glow, yaw)
    for (let k = 0; k <= 10; k++) {
      const [A, C] = at(5.56 * d, -13.55 + k * 1.492)
      b.block(A, 0.539, C, 0.101, 1.117, 0.051, metal, steel, yaw)
    }
  }
  const [a, c] = at(0, 1.37)
  b.block(a, -0.781, c, 11.28, 1.694, 0.162, frame, steel, yaw)
  b.block(a, 0.546, c, 11.28, 1.117, 0.046, 0xa4c0cd, glass, yaw)
  b.block(a, 1.111, c, 11.33, 0.107, 0.127, grey, steel, yaw)
  for (let k = -4; k <= 4; k++) {
    const [x, z] = at(k * 1.239, 1.37)
    b.block(x, 0.54, z, 0.084, 1.08, 0.101, grey, steel, yaw)
  }
  const { x, z } = roundScreen
  const r = 6 / (2 * pi)
  b.block(x, -3.858, z, 1.896, 4.271, 1.896, 0xb5b5ae, steel, 0, 0, 0, drum)
  screen('B1 LINKS column', x, -3.895, z, new T.CylinderGeometry(r, r, 3.06, 60, 1, true, -pi, 2 * pi))
  const angle = 9.36 / 8.92
  b.block(171.83, -3.89, -132.1, 10.321, 4.208, 0.23, 0x343637)
  const curve = new T.CylinderGeometry(8.92, 8.92, 2.64, 32, 1, true, -angle / 2, angle)
  const curved = screen('B1 LINKS curved entrance', 171.83, -3.976, -139.59, curve)
  b.wall(
    171.83,
    -2.304,
    -130.591,
    6.144,
    0.653,
    0,
    board(
      'JR 大阪駅    ・    梅田駅',
      'Osaka Station    /    Umeda Station',
      '#292c2e',
      '#fff4ca',
      '#f9ce2c',
      '↓',
    ),
  )
  const back = new T.Mesh(curve, light)
  back.position.copy(curved.position)
  back.rotation.y = 0
  back.position.z -= 0.061
  light.side = T.BackSide
  g.add(back)
  b.finish(131)
  let last = -1
  return (time: number) => {
    const n = Math.floor(time * 6)
    if (n === last) return
    last = n
    const c = map.image.getContext('2d')!
    c.fillStyle = '#fff9ee'
    c.fillRect(0, 0, 1536, 438)
    const step = n % 120
    for (let j = 0; j < 10; j++) {
      c.fillStyle = j % 2 ? '#b51b2c' : '#da5053'
      c.fillRect(((n * 11 + j * 17) % 1840) - 174, 414, 9, 24)
    }
    if (step < 77) {
      label(c, 'ヨドバシカメラ', 768, 85, 101, '#ac2023', 900, 'center')
      label(c, 'L I N K S', 768, 235, 177, '#202428', 640, 'center')
      label(c, 'U  M  E  D  A', 768, 365, 64, '#202428', 640, 'center')
    } else {
      for (const [i, [a, text]] of [
        ['B1', 'パソコン'],
        ['1F', '携帯電話'],
        ['2F', 'カメラ'],
      ].entries()) {
        const x = 260 + 508 * i
        label(c, a, x, 132, 175, '#c41823', 760, 'center')
        label(c, text, x, 306, 98, '#232627', 700, 'center')
      }
    }
    map.needsUpdate = true
  }
}

export function linksDistrict(scene: T.Scene) {
  const group = (name: string) => {
    const g = new T.Group()
    g.name = name
    scene.add(g)
    return g
  }
  const podium = group('Yodobashi Umeda'),
    tower = group('Hotel Hankyu Respire Osaka')
  tower.position.set(hoshi.x, 0, hoshi.z)
  tower.rotation.y = hoshi.yaw
  shoppingPodium(podium)
  hotel(tower)
  const shop = showcases(scene, linksRows, 'LINKS')
  const glasshouse = group('Yodobashi entrances'),
    walk = group('Yodobashi decks')
  shelter(walk)
  facade(glasshouse)
  const screens = group('LINKS Vision')
  const video = displays(screens)
  const alley = group('Oishii Mono Yokocho')
  alley.position.set(oishii.x, -6, oishii.z)
  alley.rotation.y = oishii.yaw
  foodAlley(alley)
  const counters = [-6, 0, 6].map((y) => {
    const g = group('Multimedia Umeda ' + y)
    electronics(g, y)
    return { g, y }
  })
  return (time: number, p: Pos) => {
    const distance = Math.hypot(p.x - 140, p.z + 167)
    const above = p.y >= -2.79
    podium.visible = above && distance < 619
    tower.visible = above && distance < 734
    glasshouse.visible = p.y >= -6.2 && distance < 222
    walk.visible = above && distance < 221
    screens.visible = p.y >= -6.2 && p.y < 10.1 && distance < 111
    if (screens.visible) video(time)
    alley.visible = p.y >= -7 && p.y < -0.21 && distance < 152
    shop(p)
    for (const { g, y } of counters)
      g.visible = distance < 122 && (y === -6 ? p.y <= 0.1 : above) && Math.abs(y - p.y) < 6.04
  }
}
