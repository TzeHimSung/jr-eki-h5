import * as T from 'three'
import { canvas, random } from '../../../../core/art.ts'
import { across, along, type Point } from '../../../../core/world.ts'
import { ramps } from '../../layout.ts'
import { basaltArc } from './greenLayout.ts'
import { parkWays } from './parkSurvey.ts'
import type { UrbanData } from '../../../../kit/city/types.ts'

// One draw per surface finish. World UVs keep intersecting paths on the
// same coursing and continuous through the sharp corners behind the falls.
function paving(scale: number) {
  const pos: number[] = [],
    ix: number[] = [],
    uv: number[] = [],
    tint: number[] = []
  function vertex(x: number, z: number, y: number, color: T.Color) {
    pos.push(x, y, z)
    uv.push(x / scale, z / scale)
    tint.push(color.r, color.g, color.b)
  }
  function polygon(points: Point[], y: number, hex: number) {
    const start = pos.length / 3,
      color = new T.Color(hex)
    const ring = points.map(([x, z]) => new T.Vector2(x, -z))
    const faces = T.ShapeUtils.triangulateShape(ring, [])
    for (const p of ring) vertex(p.x, -p.y, y, color)
    for (const [a, b, c] of faces) ix.push(start + a, start + b, start + c)
  }
  function strip(path: Point[], width: number, y: number, center: number) {
    const half = width / 2
    const bands = [-half, -half + 0.12, -half + 0.18, half - 0.18, half - 0.12, half]
    const colors = [0xe6e1cc, 0x756656, center, 0x756656, 0xe6e1cc].map((hex) => new T.Color(hex))
    const normals = path
      .slice(1)
      .map(([x, z], i) => new T.Vector2(z - path[i][1], path[i][0] - x).normalize())
    for (const [i, [x, z]] of path.entries()) {
      const a = normals[i - 1] ?? normals[0],
        b = normals[i] ?? a
      const v = a
        .clone()
        .add(b)
        .divideScalar(Math.max(0.69, 1 + a.dot(b)))
      for (let j = 0; j < colors.length; j++) {
        const n = pos.length / 3
        for (const d of [bands[j], bands[j + 1]]) vertex(x + v.x * d, z + v.y * d, y, colors[j])
        if (i) ix.push(n - 10, n, n - 9, n - 9, n, n + 1)
      }
    }
  }
  // These overlays sit above the baked ground. Subtract the very same
  // rectangular wells from every overlapping ribbon, border and polygon.
  // Each split keeps the outside slice and clips only the inside remainder
  // against the next side; x/z rebuild the original world UVs exactly.
  function openWells() {
    let faces = ix
    const color = new T.Color()
    const bounds = new T.Box3().setFromArray(pos)
    for (const r of ramps) {
      if (r.from.y >= 0 || r.to.y !== 0) continue
      if (
        Math.max(r.from.x, r.to.x) + r.w < bounds.min.x ||
        Math.min(r.from.x, r.to.x) - r.w > bounds.max.x ||
        Math.max(r.from.z, r.to.z) + r.w < bounds.min.z ||
        Math.min(r.from.z, r.to.z) - r.w > bounds.max.z
      )
        continue
      const t = (i: number) => along(r, pos[3 * i], pos[3 * i + 2])
      const u = (i: number) => across(r, pos[3 * i], pos[3 * i + 2])
      const sides = [t, (i: number) => r.length - t(i), (i: number) => r.w + u(i), (i: number) => r.w - u(i)]
      const out: number[] = []
      for (let k = 0; k < faces.length; k += 3) {
        let ring = faces.slice(k, k + 3)
        if (sides.some((side) => ring.every((i) => side(i) <= 0))) {
          out.push(...ring)
          continue
        }
        for (const side of sides) {
          if (ring.length < 3) break
          const keep: number[] = [],
            rest: number[] = []
          for (let j = 0; j < ring.length; j++) {
            const a = ring[j],
              b = ring[(j + 1) % ring.length]
            const start = side(a),
              end = side(b)
            if (start <= 0) keep.push(a)
            if (start >= 0) rest.push(a)
            if (start * end >= 0) continue
            const mix = start / (start - end),
              v = pos.length / 3
            vertex(
              pos[3 * a] + (pos[3 * b] - pos[3 * a]) * mix,
              pos[3 * a + 2] + (pos[3 * b + 2] - pos[3 * a + 2]) * mix,
              pos[3 * a + 1],
              color.fromArray(tint, 3 * a),
            )
            keep.push(v)
            rest.push(v)
          }
          for (let j = 2; j < keep.length; j++) out.push(keep[0], keep[j - 1], keep[j])
          ring = rest
        }
      }
      faces = out
    }
    return faces
  }
  function finish(parent: T.Object3D, map: T.Texture, light: number) {
    const faces = openWells()
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 8
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        map,
        vertexColors: true,
        roughness: 0.9,
        emissiveMap: map,
        emissive: light,
      }),
    )
    mesh.receiveShadow = true
    parent.add(mesh)
  }
  return { strip, polygon, finish }
}

export function parkPaths(parent: T.Object3D) {
  const stone = paving(3.2)
  const rand = random(345)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#645d58'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 8; i++)
      for (let j = -1; j < 4; j++) {
        const x = j * 128 + (i % 2) * 64
        c.fillStyle = ['#f7f3eb', '#efede7', '#e7e4dd', '#f3eee6'][Math.floor(rand() * 4)]
        c.fillRect(x, i * 64, 127, 63)
        c.fillStyle = '#ffffffb4'
        c.fillRect(x, i * 64, 127, 1)
      }
    for (let j = 0; j < 22000; j++) {
      c.fillStyle = j % 4 ? '#77675339' : '#ffffff9c'
      c.fillRect(rand() * 512, rand() * 512, 1, rand() * 2)
    }
  })
  // Continuous granite apron from the station entrance to the three
  // overlapping SANAA shells. The open lawn starts at its scalloped edge.
  stone.polygon(
    [
      [-226, -229],
      [-215, -242.8],
      [-204, -248.3],
      [-194, -250.3],
      [-184, -250],
      [-174, -254],
      [-162, -261],
      [-151, -263],
      [-138, -280],
      [-125, -286],
      [-99, -273],
      [-102, -258],
      [-154, -213],
      [-192, -184],
      [-217, -177],
      [-227, -191],
      [-237, -218],
    ],
    0.018,
    0xd3cbbc,
  )
  stone.strip(
    [
      [-179, -118],
      [-179, -155],
      [-193.3, -186.9],
    ],
    5.1,
    0.019,
    0xcfc7b9,
  )
  stone.polygon([...basaltArc.slice(6, 12), ...parkWays.w1582608170.slice().reverse()], 0.017, 0x837f78)
  // Short connector beside the north cafe (steps w1582609587).
  stone.strip(
    [
      [-135, -405.3],
      [-134.4, -408.7],
    ],
    3.08,
    0.018,
    0x989591,
  )
  for (const [id, points] of Object.entries(parkWays)) {
    const basin = id === 'w1327431426'
    const north = points[0][1] < -335
    const c = basin ? 0xa6a399 : north ? 0xd1cabb : 0xc8beb1
    stone.strip(points, basin ? 2.8 : 3.08, 0.02 + rand() * 0.002, c)
  }
  stone.finish(parent, map, 0x27231f)
}

export function parkTurf(parent: T.Object3D, data: UrbanData) {
  const grassy = paving(7.6)
  const rand = random(178)
  for (const a of data.landscape) {
    if (a.x < -270 || a.x > -12 || a.z < -516 || a.z > -225) continue
    if (a.type === 'grass') grassy.polygon(a.points, 0.012, 0xf9f2c2)
    if (a.type === 'forest') grassy.polygon(a.points, 0.014, 0x91a46f)
    if (a.type === 'shrubbery') grassy.polygon(a.points, 0.016, 0x9eab72)
  }
  const map = canvas(768, 768, (c) => {
    // Low winter grass: broad differences in mowing direction and finer
    // straw, dark fibres and a scattering of copper leaves on top.
    const img = c.createImageData(768, 768)
    for (let y = 0; y < 768; y++)
      for (let x = 0; x < 768; x++) {
        const u = (x * Math.PI) / 384,
          v = (y * Math.PI) / 384
        const patch =
          7 * Math.sin(3 * u + Math.cos(7 * v)) + 5 * Math.cos(v * 2 - u * 3) + 4 * Math.sin(v * 9 + u * 8)
        const light = (rand() - 0.5) * 56 + patch + (x < 384 ? 4 : -4)
        const k = (x + y * 768) * 4
        img.data[k] = 147 + light
        img.data[k + 1] = 162 + light
        img.data[k + 2] = 94 + light * 0.76
        img.data[k + 3] = 255
      }
    c.putImageData(img, 0, 0)
    for (let j = 0; j < 15400; j++) {
      c.fillStyle = j % 2 ? '#f4c27b89' : '#43512c72'
      c.fillRect(rand() * 768, rand() * 768, 0.9, 1 + rand() * 4)
    }
    for (let j = 0; j < 58; j++) {
      c.fillStyle = ['#9c5934', '#e59b43', '#ab7b32'][j % 3]
      c.beginPath()
      c.ellipse(
        rand() * 768,
        rand() * 768,
        1.3 + rand() * 1.6,
        2.7 + rand() * 3,
        rand() * Math.PI,
        0,
        2 * Math.PI,
      )
      c.fill()
    }
  })
  grassy.finish(parent, map, 0x322d1f)
}
