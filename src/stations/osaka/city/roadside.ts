import * as T from 'three'
import { Batch, canvas, contact, glow, label, solid, steel, steelGray, warm } from '../../../core/art.ts'
import { signMaterial, umedaFaceMaterial } from '../signage/index.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import { crosswalkPaint, arterial, markedRoad, roadWidth, signalState, type Drive } from './traffic.ts'
import type { UrbanData } from '../../../kit/city/types.ts'
import { surfaceAt } from '../world.ts'
import { dropOff } from '../station/midoStreetLayout.ts'
import { herbisBays } from '../districts/west/herbisLayout.ts'
import { u3 } from '../districts/west/marubiruLayout.ts'
import { streetPosts } from './streetPosts.ts'

const tarmac = -0.064
const ivory = 0xecece3
type Lamp = { x: number; z: number; phase: number; group: T.Group }

// Draw in the same frame as the OSM centreline. The municipal mesh under
// it supplies the irregular intersections, slip roads and taxi ranks.
function asphalt(scene: T.Scene, data: UrbanData, material: T.MeshStandardMaterial) {
  const vertices: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  for (const r of data.street.filter(markedRoad)) {
    const w = roadWidth(r)
    for (let i = 1; i < r.points.length; i++) {
      const [x, z] = r.points[i - 1],
        [X, Z] = r.points[i]
      const h = Math.hypot(X - x, Z - z)
      if (h < 0.02) continue
      const yaw = Math.atan2(X - x, Z - z)
      const n = vertices.length / 3
      for (const v of [-h / 2 - 0.29, h / 2 + 0.29])
        for (const u of [-w / 2, w / 2]) {
          const [a, b] = localPoint((x + X) / 2, (z + Z) / 2, yaw, u, v)
          vertices.push(a, tarmac, b)
          uv.push(a / 5.4, b / 5.4)
        }
      indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mat = material.clone()
  mat.color.set(0x666971)
  const road = new T.Mesh(g, mat)
  road.receiveShadow = true
  scene.add(road)
  return road
}

function utilityCover() {
  const map = canvas(384, 384, (c) => {
    c.clearRect(0, 0, 384, 384)
    c.fillStyle = '#36393c'
    c.beginPath()
    c.arc(192, 192, 191, 0, Math.PI * 2)
    c.fill()
    c.translate(192, 192)
    for (const r of [28, 72, 142, 154, 178]) {
      c.strokeStyle = '#767574'
      c.lineWidth = 6
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    }
    for (let j = 0; j < 54; j++) {
      c.rotate(Math.PI / 27)
      c.fillStyle = '#888785'
      for (const y of [83, 104, 125, 161]) c.fillRect(-3, y, 6, 15)
    }
    label(c, '大阪市', 0, -42, 27, '#ada597', 600, 'center')
    label(c, '下水道', 0, 44, 22, '#aca7a2', 600, 'center')
  })
  return new T.MeshStandardMaterial({ map, alphaTest: 0.6, roughness: 0.44, metalness: 0.45 })
}

// A road may pass under an elevated walkway well beyond the JR viaduct.
export function lampHeight(x: number, z: number, yaw: number) {
  if (Math.abs(z) < (x > 224 ? 27 : 54)) return 3.25
  for (const offset of [0, -0.39, -0.78, -1.17, -1.56, -2.02]) {
    const [a, c] = localPoint(x, z, yaw, offset, 0)
    if (surfaceAt(a, 6, c)) return 4.54
  }
  return 6.36
}

export function roadside(scene: T.Scene, data: UrbanData, lanes: Drive[], material: T.MeshStandardMaterial) {
  const surface = asphalt(scene, data, material)
  const blocks = new Map<string, { x: number; z: number; b: Batch; g: T.Group }>()
  function district(x: number, z: number) {
    const u = Math.floor(x / 105),
      v = Math.floor(z / 105),
      key = u + ':' + v
    if (!blocks.has(key)) {
      const g = new T.Group()
      g.name = 'Street ' + key
      scene.add(g)
      blocks.set(key, { x: u * 105 + 52.5, z: v * 105 + 52.5, b: new Batch(g), g })
    }
    return blocks.get(key)!.b
  }
  const lamps: Lamp[] = []
  const bulbs = new T.SphereGeometry(0.5, 12, 7)
  const cover = utilityCover()
  const line = new T.PlaneGeometry()
  const roads = data.street.filter(arterial)
  const { nearCross, lights, signals, busStops } = streetPosts(data, lanes)

  for (const road of roads) {
    const h = roadWidth(road) / 2
    let total = 0,
      nextMark = 2.3
    for (let i = 1; i < road.points.length; i++) {
      const [x, z] = road.points[i - 1],
        [X, Z] = road.points[i]
      const l = Math.hypot(x - X, z - Z)
      if (l < 0.05) continue
      const yaw = Math.atan2(X - x, Z - z)
      const point = (u: number, v: number) => localPoint(x, z, yaw, u, v)
      const b = district((x + X) / 2, (z + Z) / 2)
      const n = Math.ceil(l / 4)
      for (let k = 0; k < n; k++) {
        const v = ((k + 0.5) * l) / n
        const [a, c] = point(0, v)
        if (nearCross(a, c, 9.8)) continue
        for (const s of [-1, 1]) {
          const [u, d] = point(s * (h - 0.31), v)
          b.block(u, tarmac + 0.012, d, 0.115, 0.014, l / n, ivory, solid, yaw)
          const [U, D] = point(s * (h - 0.02), v)
          b.block(U, -0.044, D, 0.18, 0.116, l / n, 0x93928a, solid, yaw)
        }
        if (road.oneway !== 'yes') {
          b.block(a, tarmac + 0.012, c, 0.135, 0.015, l / n, 0xffbd4e, solid, yaw)
        }
      }
      for (; nextMark < total + l; nextMark += 6.25) {
        const v = nextMark - total
        const [a, c] = point(0, v)
        if (nearCross(a, c, 11)) continue
        for (let k = 1; k < road.lanes; k++) {
          if (road.oneway !== 'yes' && k * 2 === road.lanes) continue
          const [u, d] = point(h * ((2 * k) / road.lanes - 1), v)
          b.block(u, tarmac + 0.013, d, 0.109, 0.015, 2.96, 0xe0dfdc, solid, yaw)
        }
      }
      total += l
    }
  }
  for (const { x, z, yaw } of lights) {
    const b = district(x, z)
    const y = lampHeight(x, z, yaw)
    const [a, c] = localPoint(x, z, yaw, -1.56, 0)
    b.pipe(x, -0.08, z, x, y, z, 0.119, 0x656a72, steel)
    b.pipe(x, 0.04, z, x, 0.73, z, 0.196, 0x3e4248, steel)
    for (const Y of [0.75, 1.14, 2.52]) b.pipe(x, Y, z, x, Y + 0.07, z, 0.14, steelGray, steel)
    b.pipe(x, y - 0.64, z, a, y, c, 0.119, 0x6c7276, steel)
    b.block(a, y, c, 0.91, 0.152, 0.398, steelGray, steel, yaw)
    b.block(a, y - 0.086, c, 0.75, 0.043, 0.329, warm, glow, yaw)
    const [X, Z] = localPoint(x, z, yaw, -0.78, 1.91)
    b.block(X, tarmac + 0.02, Z, 0.66, 0.66, 1, 0xffffff, cover, yaw, -Math.PI / 2, 0, line)
    const [u, d] = localPoint(x, z, yaw, -0.36, 2.7)
    b.block(u, tarmac + 0.015, d, 0.32, 0.034, 0.64, 0x313435, steel, yaw)
    for (let k = 0; k < 9; k++) {
      const [l, r] = localPoint(x, z, yaw, -0.36, 2.42 + k * 0.07)
      b.block(l, tarmac + 0.04, r, 0.3, 0.025, 0.022, 0x8f9298, steel, yaw)
    }
  }
  // Painted crosswalks use the complete, sometimes diagonal, surveyed way.
  // Clip Yotsubashi-suji crossings strictly to the asphalt roadway (x∈[-168.5,-147.3])
  // and extend the JR Highway Bus Terminal west crossing across the full busway.
  for (const a of data.crosswalks) {
    let points = a.points
    let skipCurbs = false
    let curbPoints: [[number, number], [number, number]] | undefined
    if (a.id === 'w330561964' || a.id === 'w553431499') {
      const [x0, z0] = a.points[0],
        [x1, z1] = a.points.at(-1)!
      const atX = (tx: number): [number, number] => [tx, z0 + ((tx - x0) / (x1 - x0)) * (z1 - z0)]
      points = x0 > x1 ? [atX(-147.3), atX(-168.5)] : [atX(-168.5), atX(-147.3)]
      skipCurbs = a.id === 'w330561964'
    } else if (a.id === 'w484689300') {
      points = [
        [-36, -101.9],
        [-36, -90.6],
      ]
      curbPoints = [
        [-36, -103.0],
        [-36, -89.8],
      ]
    }
    const [x, z] = points[0],
      [X, Z] = points.at(-1)!
    const stripes = crosswalkPaint(points)
    if (!stripes.length || (x === X && z === Z)) continue
    const width = Math.min(8, Math.max(3.4, a.width + 0.64))
    const b = district((x + X) / 2, (z + Z) / 2)
    for (const p of stripes) b.block(p.x, 0.017, p.z, width, 0.019, 0.426, 0xeeeae3, solid, p.yaw)
    if (skipCurbs) continue
    for (const end of [0, 1]) {
      const yaw = (end ? stripes.at(-1)! : stripes[0]).yaw
      const [u, v] = curbPoints
        ? curbPoints[end]
        : localPoint(end ? X : x, end ? Z : z, yaw, 0, end ? 0.4 : -0.4)
      b.block(u, 0.022, v, width * 0.77, 0.02, 0.41, 0xe1ae32, solid, yaw)
      for (let j = -6; j <= 6; j++) {
        const [X, Z] = localPoint(u, v, yaw, (j * width) / 17, 0)
        b.block(X, 0.041, Z, 0.052, 0.013, 0.324, 0xffdc6a, solid, yaw)
      }
    }
  }
  for (const { x, z, yaw, sx, sz, h, stop } of signals) {
    const b = district(x, z)
    const pos = (u: number, v: number) => localPoint(x, z, yaw, u, v)
    const low = Math.abs(z) < 55
    // Leave the low-floor fleet's 3.23 m roof below the signal head.
    const shaft = low ? 3.635 : 5.29
    b.block(x, tarmac + 0.024, z, Math.max(2, h - 1), 0.027, 0.32, ivory, solid, yaw)
    const [arrowX, arrowZ] = pos(0, -8.94)
    b.block(arrowX, -0.028, arrowZ, 0.17, 0.023, 2.46, ivory, solid, yaw)
    for (const s of [-1, 1]) {
      const [u, v] = pos(s * 0.284, -8.24)
      b.block(u, -0.027, v, 0.137, 0.024, 1.32, ivory, solid, yaw - s * 0.447)
    }
    // Tall overhead signals and the smaller side heads below the viaduct.
    b.pipe(sx, 0, sz, sx, shaft + 0.41, sz, 0.151, 0x555960, steel)
    b.pipe(sx, 0.03, sz, sx, 1.38, sz, 0.224, 0x4d5155, steel)
    const [cx, cz] = pos(0, 0.92)
    b.pipe(sx, shaft + 0.22, sz, cx, shaft + 0.22, cz, 0.102, steelGray, steel)
    b.pipe(sx, shaft - 0.42, sz, cx, shaft + 0.22, cz, 0.071, steelGray, steel)
    b.block(cx, shaft, cz, 1.39, 0.49, 0.22, 0x202629, steel, yaw)
    for (let i = 0; i < 3; i++) {
      const [u, v] = pos((1 - i) * 0.417, 0.73)
      b.block(u, shaft + 0.169, v, 0.341, 0.045, 0.324, 0x36393b, steel, yaw)
      b.block(u, shaft, v, 0.328, 0.328, 0.105, 0x0c0e11, solid, yaw, 0, 0, bulbs)
    }
    if (stop.name) {
      const [u, v] = pos(1.94, 0.87)
      b.block(u, shaft, v, 1.84, 0.51, 0.14, 0xf1f3e7, solid, yaw)
      const [U, V] = pos(1.94, 0.78)
      b.wall(
        U,
        shaft,
        V,
        1.79,
        0.44,
        yaw + Math.PI,
        signMaterial(
          `road-intersection|${stop.name}`,
          1.79,
          0.44,
          (c, w, h) => {
            c.fillStyle = '#f8f8f2'
            c.fillRect(0, 0, w, h)
            c.strokeStyle = '#0f4c81'
            c.lineWidth = Math.max(6, h * 0.08)
            c.strokeRect(c.lineWidth / 2, c.lineWidth / 2, w - c.lineWidth, h - c.lineWidth)
            label(c, stop.name, w / 2, h * 0.52, h * 0.52, '#0f3358', 780, 'center', w * 0.86)
          },
          { name: `Intersection ${stop.name}`, theme: 'oscLight', texts: [stop.name], role: 'road-intersection' },
        ),
      )
    }
    const group = new T.Group()
    group.position.set(cx, shaft, cz)
    group.rotation.y = yaw
    scene.add(group)
    const active = new T.Mesh(bulbs, new T.MeshBasicMaterial())
    active.scale.set(0.27, 0.27, 0.11)
    group.add(active)
    lamps.push({ x, z, phase: stop.phase, group })
  }

  const disc = new T.CylinderGeometry(0.305, 0.305, 0.089, 22)
  const destination = umedaFaceMaterial(
    { jp: '大阪駅前', en: 'Osaka Station', align: 'center' },
    0.48,
    0.31,
    'whity',
    'Bus stop Osaka Station',
  )
  for (const a of busStops) {
    if (a.id === u3.id || herbisBays.some((p) => p.id === a.id)) continue
    const { x, z, yaw } = a
    const b = district(x, z)
    if (a.id === dropOff.id) {
      // Former stop 12 became alighting-only G on 12 January 2026.
      const banner = umedaFaceMaterial(
        {
          exitCode: dropOff.ref,
          jp: 'おりば専用',
          en: 'Alighting only',
          icons: ['bus'],
        },
        2.756,
        0.771,
        'hanshinDept',
        'Bus stop G banner',
      )
      const marker = new T.MeshBasicMaterial({
        toneMapped: false,
        map: canvas(288, 512, (c) => {
          c.fillStyle = '#f5f3da'
          c.fillRect(0, 0, 288, 512)
          c.fillStyle = '#105948'
          c.fillRect(9, 9, 270, 105)
          label(c, '大阪駅前', 144, 43, 46, '#fefcf7', 770, 'center', 251)
          label(c, 'Osaka Station', 144, 89, 27, '#fefcf7', 570, 'center')
          label(c, dropOff.ref, 144, 236, 212, '#105948', 840, 'center', 234)
          label(c, 'おりば専用', 144, 391, 49, '#163f36', 760, 'center', 257)
          label(c, 'Alighting only', 144, 463, 32, '#163f36', 620, 'center')
        }),
      })
      b.pipe(x, 0, z, x, 3.658, z, 0.141, 0x345e4d, steel)
      b.block(x, 1.334, z, 0.452, 2.634, 0.315, 0x266556, steel, yaw)
      b.block(x, 2.958, z, 2.823, 0.836, 0.177, 0x18362f, steel, yaw)
      for (const side of [-1, 1]) {
        const [X, Z] = localPoint(x, z, yaw, 0, side * 0.093)
        b.wall(X, 2.958, Z, 2.756, 0.771, yaw + (side > 0 ? 0 : Math.PI), banner)
        const [u, v] = localPoint(x, z, yaw, 0, side * 0.161)
        b.wall(u, 1.775, v, 0.431, 0.766, yaw + (side > 0 ? 0 : Math.PI), marker)
      }
      continue
    }
    b.pipe(x, -0.14, z, x, 2.41, z, 0.077, 0x446055, steel)
    b.pipe(x, -0.14, z, x, 0.241, z, 0.367, 0x6b706c)
    b.block(x, 2.36, z, 1, 1, 1, 0x479b78, solid, yaw, Math.PI / 2, 0, disc)
    b.block(x, 1.38, z, 0.47, 1.12, 0.119, 0xdad6ca, solid, yaw)
    for (const d of [-1, 1]) {
      const [u, v] = localPoint(x, z, yaw, 0, 0.064 * d)
      b.wall(
        u,
        2.36,
        v,
        0.48,
        0.31,
        yaw + (d > 0 ? 0 : Math.PI),
        a.name === '大阪駅前'
          ? destination
          : umedaFaceMaterial({ jp: a.name!, en: a.en ?? 'BUS', align: 'center' }, 0.48, 0.31, 'whity', `Bus stop ${a.name}`),
      )
      for (let j = 0; j < 13; j++)
        b.block(u, 1.81 - j * 0.071, v, 0.384, 0.017, 0.012, j % 4 ? steelGray : 0x22614a, solid, yaw)
    }
    contact(b, x, 0, z, 0.92, 0.89)
  }
  for (const o of blocks.values()) o.b.finish()
  const colors = {
    green: new T.Color(0.17, 3, 1.32),
    amber: new T.Color(3.6, 1.69, 0.025),
    red: new T.Color(3.9, 0.17, 0.071),
  }
  return (time: number, p: Pos) => {
    const outside = p.y > -1
    surface.visible = outside
    for (const o of blocks.values())
      o.g.visible = outside && Math.abs(p.x - o.x) < 275 && Math.abs(p.z - o.z) < 275
    for (const { x, z, phase, group } of lamps) {
      group.visible = outside && Math.hypot(p.x - x, p.z - z) < 275
      if (!group.visible) continue
      const active = group.children[0] as T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>
      const state = signalState(phase, time)
      active.material.color.copy(colors[state])
      active.position.set(state === 'green' ? 0.417 : state === 'amber' ? 0 : -0.417, 0, -0.264)
    }
  }
}
