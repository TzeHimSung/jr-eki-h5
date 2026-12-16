import * as T from 'three'
import { Batch, canvas, glow, label, random, solid, steel } from '../../core/art.ts'
import { localPoint, type Point } from '../../core/world.ts'
import { hotelHeight, newFront, roofLine, southOutline } from './linksLayout.ts'
import { glazedStrip, roof, wallRuns } from './office.ts'

const silver = 0xe1e0d9,
  shadow = 0x5b6064,
  anthracite = 0x21282e
const porcelain = new T.MeshStandardMaterial({ emissive: 0x494949, roughness: 0.48, metalness: 0.21 })
const sheeting = new T.MeshStandardMaterial({ emissive: 0x272c36, roughness: 0.43, metalness: 0.39 })
const white = 0xfff8e9

function tenants() {
  const mark = canvas(1024, 2048, (c) => {
    const names = [
      'ヨドバシカメラ',
      'UNIQLO',
      'GU',
      'LINKS',
      'AINZ & TULPE',
      'DAISO',
      'ニトリ',
      '石井スポーツ',
      'ABC-MART',
      '3COINS',
      'カメラ',
      'JINS',
    ]
    const hues = [
      '#b52621',
      '#e02222',
      '#1c497d',
      '#222731',
      '#c03a59',
      '#ec4f7f',
      '#24806e',
      '#273a59',
      '#9d3c2f',
      '#657061',
      '#bd2525',
      '#aa1e1b',
    ]
    c.fillStyle = '#20232a'
    c.fillRect(0, 0, 1024, 2048)
    label(c, 'L I N K S', 512, 171, 154, '#faf7e1', 650, 'center', 875)
    label(c, 'U M E D A', 512, 331, 79, '#f8f6eb', 450, 'center', 875)
    for (let i = 0; i < names.length; i++) {
      const x = (i % 2) * 512,
        y = 474 + Math.floor(i / 2) * 256
      c.fillStyle = '#505359'
      c.fillRect(x + 7, y + 1, 493, 243)
      c.fillStyle = hues[i]
      c.fillRect(x + 19, y + 14, 469, 215)
      label(c, names[i], x + 253, y + 121, 74, '#fff', 700, 'center', 427)
    }
  })
  return new T.MeshBasicMaterial({ map: mark, color: new T.Color(1.39, 1.35, 1.32) })
}

function storeName(text: string, color: string, panel = false) {
  const map = canvas(2048, 352, (c) => {
    if (panel) {
      c.fillStyle = '#e7e8e4'
      c.fillRect(0, 0, 2048, 352)
    }
    label(c, text, 1024, 184, 211, color, 790, 'center', 1901)
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.3, color: new T.Color(1.61, 1.5, 1.42) })
}

// Follow the actual chords of each radius rather than cutting across an
// aluminium fin with the corners of a flat billboard.
function around(g: T.Group, edge: Point[], bottom: number, height: number, map: T.Material) {
  const xy: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const runs = edge.slice(1).map(([x, z], i) => {
    const dx = x - edge[i][0],
      dz = z - edge[i][1]
    return { w: Math.hypot(dx, dz), yaw: Math.atan2(-dz, dx) }
  })
  const total = runs.reduce((v, r) => v + r.w, 0)
  let s = 0
  for (const [i, [x, z]] of edge.entries()) {
    const a = runs[i - 1]?.yaw ?? runs[0].yaw,
      b = runs[i]?.yaw ?? a
    const d = 0.335 / Math.max(0.72, Math.abs(Math.cos((a - b) / 2))) ** 2
    const X = x + d * (Math.sin(a) + Math.sin(b)),
      Z = z + d * (Math.cos(a) + Math.cos(b))
    xy.push(X, bottom, Z, X, bottom + height, Z)
    uv.push(s / total, 0, s / total, 1)
    const k = 2 * i
    if (i) idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
    s += runs[i]?.w ?? 0
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xy, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  g.add(new T.Mesh(geo, map))
}

// The rounded silver envelope of the older store and the lower tower
// meet at the service court. Retain the original PLATEAU roof above 53 m.
export function shoppingPodium(scene: T.Group) {
  const b = new Batch(scene)
  const ads = tenants(),
    title = storeName('ヨドバシカメラ', '#a1241b', true),
    en = storeName('Yodobashi Umeda', '#16151b', true)
  const pool = canvas(128, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, '#ffffff00')
    g.addColorStop(0.8, '#f7c9916a')
    g.addColorStop(1, '#fce5c3ea')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 256)
  })
  const wash = new T.MeshBasicMaterial({
    map: pool,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const topEdge = (contour: Point[], height: number, annex: boolean) => {
    const low = 11.7
    wallRuns(contour, (x, z, a, w, i) => {
      const length = w
      function place(
        u: number,
        h: number,
        v: number,
        W: number,
        H: number,
        D: number,
        ink: number,
        m: T.Material = solid,
      ) {
        const [X, Z] = localPoint(x, z, a, u, v)
        b.block(X, h, Z, W, H, D, ink, m, a)
      }
      place(0, (height + low) / 2, -0.241, w + 0.143, height - low, 0.564, shadow, sheeting)
      place(0, low + 0.139, 0.085, w + 0.22, 0.568, 0.413, anthracite, steel)
      place(0, low - 0.188, 0.29, w + 0.086, 0.084, 0.12, white, glow)
      place(0, height - 0.488, 0.03, length + 0.29, 1.14, 0.65, silver, porcelain)
      place(0, height - 0.059, 0.427, w + 0.165, 0.166, 0.122, white, glow)
      const spacing = annex ? 1.816 : 1.632
      const columns = Math.max(1, Math.round(w / spacing)),
        d = w / columns
      for (let j = 0; j < columns; j++) {
        const u = (j + 0.5 - columns / 2) * d
        place(
          u,
          (height + 12) * 0.5,
          0.116,
          d * 0.612,
          height - 12,
          0.32,
          annex ? 0xc0c2c2 : 0xcfd0cb,
          porcelain,
        )
        place(u - 0.318 * d, (height + 12) * 0.5, 0.247, 0.064, height - 12, 0.314, silver, porcelain)
        place(u + 0.318 * d, (height + 12) * 0.5, 0.247, 0.046, height - 12, 0.321, 0x86898a, steel)
        if (annex || length > 8) {
          const w = 0.339 * d
          for (const y of [height - 4.49, height - 9.08]) {
            place(u + d * 0.494, y, 0.148, w, 2.98, 0.113, 0x28353e)
            if ((i * 11 + j * 19 + y) % 5 < 1.9)
              place(u + d * 0.494, y + 1.22, 0.218, w * 0.865, 0.38, 0.035, 0xffe4b7, glow)
          }
        }
        if (j % 4 === 1 && w > 13) {
          const [u1, v1] = localPoint(x, z, a, u, 0.461)
          b.wall(u1, 17.23, v1, d * 0.893, 10.02, a, wash)
          place(u, 12.33, 0.456, 0.628, 0.136, 0.33, 0xffda9e, glow)
        }
      }
      for (let h = 14.8; h < height - 1.37; h += 4.6) place(0, h, 0.099, w, 0.099, 0.41, 0x747579, steel)
      if (annex && w > 45) {
        const [u, v] = localPoint(x, z, a, 2, 0.56)
        b.wall(u, 37.87, v, 15.98, 2.413, a, storeName('LINKS  UMEDA', '#fffbe5'))
      }
      if (!annex && i === 8) {
        const [X, Z] = localPoint(x, z, a, 0.6, 0.663)
        b.wall(X, 32.27, Z, 31.38, 5.394, a, title)
      }
    })
    roof(b, contour, height, 0x696b6e)
  }
  topEdge(southOutline, 53.01, false)
  topEdge(newFront, 39.62, true)
  // Eastern tower face wraps round the north-east corner above the arcade.
  around(scene, newFront.slice(3, 9), 13.16, 18.32, ads)
  around(scene, newFront.slice(10, 15), 13.16, 18.32, ads)
  around(scene, southOutline.slice(12, 16), 13.49, 19.36, ads)
  around(scene, southOutline.slice(12, 18), 40.6, 4.51, en)
  around(scene, southOutline.slice(0, 7), 40.6, 4.19, en)
  b.finish()
}

// 9F lobby and roof garden below a 24-level guest-room stack (12–35F).
// 3.6 m per guest floor, eaves 140.77 m and highest plant 149.34 m.
export function hotel(g: T.Group) {
  const b = new Batch(g),
    rng = random(9064)
  const eaves = 140.77,
    rooms = 24,
    first = eaves - rooms * 3.6
  const panes = glazedStrip(4652, 0x161c20, true, rooms, 19)
  panes.color.multiplyScalar(0.46)
  const lounge = glazedStrip(176, 0x324653, false, 3, 23)
  wallRuns(roofLine, (x, z, yaw, w) => {
    const trim = (
      u: number,
      h: number,
      v: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      m: T.Material = solid,
    ) => {
      const [a, c] = localPoint(x, z, yaw, u, v)
      b.block(a, h, c, W, H, D, ink, m, yaw)
    }
    b.wall(x, (first + 39.6) * 0.5, z, w + 0.08, first - 39.6, yaw, lounge)
    trim(0, first - 0.215, 0, w + 0.09, 0.574, 0.471, silver, porcelain)
    const bays = Math.max(1, Math.round(w / 3.63))
    const sections = Math.ceil(w / 33)
    for (let j = 0; j < sections; j++) {
      const [a, c] = localPoint(x, z, yaw, ((j + 0.5) / sections - 0.5) * w, 0)
      b.wall(a, (eaves + first) / 2, c, w / sections + 0.042, eaves - first, yaw, panes)
    }
    for (let j = 0; j <= bays; j++) {
      const u = w * (j / bays - 0.5)
      trim(u, (first + 39.6) / 2, 0.14, 0.186, first - 39.51, 0.492, metal, steel)
      trim(
        u,
        (eaves + first) / 2,
        0.119,
        j % 6 === 0 ? 0.783 : 0.579,
        eaves - first,
        0.693,
        silver,
        porcelain,
      )
      trim(u - 0.241, (eaves + first) / 2, 0.4, 0.043, eaves - first, 0.254, 0x798083, steel)
    }
    for (let i = 0; i <= rooms; i++)
      trim(0, first + i * 3.6, 0.08, w + 0.113, 0.439, 0.286, 0x9da6a9, sheeting)
    trim(0, eaves, 0.11, w + 0.36, 0.91, 0.621, silver, porcelain)
    trim(0, eaves + 0.374, 0.451, w + 0.24, 0.196, 0.12, 0xfff2da, glow)
  })
  roof(b, roofLine, eaves + 0.13, 0x53575b)
  b.block(0, 144.82, -1.1, 53.7, 2 * (hotelHeight - 144.82), 10.6, 0x6d7278, sheeting)
  for (let j = -4; j <= 4; j++) {
    b.block(j * 5.89, 144.7, 4.21, 5.51, 7.471, 0.086, 0x36414c)
    for (let k = -8; k <= 8; k++)
      b.block(j * 5.89, 144.7 + k * 0.419, 4.285, 5.48, 0.122, 0.087, silver, steel)
  }
  for (let j = 0; j < 18; j++) {
    const x = -37 + 74 * rng()
    b.block(x, 141.75, 7.9, 2.836, 1.513, 2.83, 0x7c8185, steel)
    b.pipe(x, 142.491, 7.9, x, 142.643, 7.9, 2.14, 0x383b40)
  }
  b.finish()
}
const metal = 0xb7bdba
