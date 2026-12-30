import * as T from 'three'
import { Batch, canvas, glow, random, steel, warm } from '../../../../core/art.ts'
import { inRing, localPoint, type Point } from '../../../../core/world.ts'
import { basaltArc, lintel, seats } from './greenLayout.ts'
import { parkWays, terraces } from './parkSurvey.ts'
import type { UrbanData } from '../../../../kit/city/types.ts'

function ripples() {
  const rand = random(577)
  const normal = canvas(512, 512, (c) => {
    const img = c.createImageData(512, 512)
    for (let i = 0; i < 512 * 512; i++) {
      const a = (Math.PI * (i % 512)) / 256,
        b = (Math.PI * (i >> 9)) / 256
      const u = Math.sin(7 * a + 2 * Math.sin(12 * b) + Math.cos(4 * a + 3 * b))
      const v = Math.cos(31 * b + 2 * Math.cos(4 * a) + 1.7 * Math.sin(3 * a + 17 * b))
      img.data[i * 4] = 122 + u * 14 + Math.cos(19 * b + 3 * a) * 8 + rand() * 12
      img.data[i * 4 + 1] = 120 + v * 21 + Math.sin(23 * a + 42 * b) * 9 + rand() * 16
      img.data[i * 4 + 2] = 243
      img.data[i * 4 + 3] = 255
    }
    c.putImageData(img, 0, 0)
  })
  const glitter = canvas(768, 512, (c) => {
    c.fillStyle = '#081620'
    c.fillRect(0, 0, 768, 512)
    for (let i = 0; i < 25; i++) {
      const x = rand() * 768,
        y = rand() * 512
      for (let j = -65; j < 65; j++) {
        c.globalAlpha = rand() * (1 - Math.abs(j) / 65)
        c.fillStyle = i % 3 ? '#ffdba9' : '#b8d8fc'
        c.fillRect(x + Math.sin(j * 1.4) * 9 + rand() * 11, y + j * 2, 4 + rand() * 17, 1.8)
      }
    }
  })
  normal.colorSpace = T.NoColorSpace
  for (const t of [normal, glitter]) t.wrapS = t.wrapT = T.RepeatWrapping
  normal.repeat.set(0.135, 0.19)
  glitter.repeat.set(0.047, 0.056)
  const mat = new T.MeshStandardMaterial({
    color: 0x2a5057,
    normalMap: normal,
    roughness: 0.125,
    metalness: 0.62,
    envMapIntensity: 2.33,
    emissive: 0xd0c7bb,
    emissiveMap: glitter,
  })
  mat.userData.reactive = 0.75
  return mat
}

function stone() {
  const rand = random(503)
  const map = canvas(768, 512, (c) => {
    c.fillStyle = '#29262a'
    c.fillRect(0, 0, 768, 512)
    for (let y = 0; y < 512; y += 32)
      for (let x = -96; x < 768; x += 96) {
        const u = x + (y % 64 ? 48 : 0)
        c.fillStyle = ['#595759', '#666364', '#575455', '#5f5e5c'][Math.floor(rand() * 4)]
        c.fillRect(u, y, 94.5, 30.5)
        c.fillStyle = '#a696844b'
        c.fillRect(u, y, 94.5, 1.8)
      }
    for (let j = 0; j < 24000; j++) {
      c.fillStyle = j % 3 ? '#1213174d' : '#f1e1cf44'
      c.fillRect(rand() * 768, rand() * 512, 1 + rand() * 2, 1 + rand() * 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: 0.83, emissive: 0x100e0a })
}

function embankment(b: Batch, basalt: T.Material) {
  const heights = [
    0.85, 1.64, 2.17, 2.93, 3.42, 3.42, 3.42, 3.42, 3.42, 3.42, 3.42, 3.42, 3.3, 2.52, 1.67, 0.96,
  ]
  for (let i = 0; i < basaltArc.length - 1; i++) {
    const [x, z] = basaltArc[i],
      [X, Z] = basaltArc[i + 1]
    const yaw = Math.atan2(X - x, Z - z),
      len = Math.hypot(X - x, Z - z)
    const at = (u: number, v = 0) => localPoint((x + X) / 2, (z + Z) / 2, yaw, u, v)
    const bridge = lintel(i),
      base = bridge ? 2.64 : 0,
      top = heights[i]
    const [u, v] = at(bridge ? 1.96 : 0)
    const depth = bridge ? 5.04 : 1.12
    b.block(u, (base + top) / 2, v, depth, top - base, len + 0.13, 0xffffff, basalt, yaw)
    b.block(u, top, v, depth + 0.08, 0.089, len + 0.15, 0x776e66, steel, yaw)
    if (bridge) {
      // A walk-through opening behind the falls, not a solid dam.
      const [a, c] = at(2.34)
      b.block(a, 2.83, c, 4.46, 0.35, len + 1.27, 0x302e2e, steel, yaw)
      b.block(a, 2.61, c, 0.24, 0.046, 0.32, warm, glow, yaw)
      const [A, C] = at(4.46)
      b.block(A, 3.38, C, 0.08, 0.13, len + 1, 0x97856d, steel, yaw)
    } else {
      const [a, c] = at(-0.57)
      b.block(a, 0.124, c, 0.041, 0.063, len * 0.98, 0xffd6ac, glow, yaw)
    }
  }
}

function cascade(parent: T.Object3D) {
  const rand = random(733)
  const sheet = canvas(512, 768, (c) => {
    const image = c.createImageData(512, 768)
    const streams = Array.from({ length: 512 }, () => rand())
    for (let y = 0; y < 768; y++)
      for (let x = 0; x < 512; x++) {
        const k = (y * 512 + x) * 4,
          v = (y * Math.PI) / 384,
          u = (x * Math.PI) / 256
        const i = Math.floor(x + 1.34 * Math.sin(v * 3 + u * 5) + 0.48 * Math.sin(v * 7 + u * 13))
        const w =
          streams[i & 511] * 0.53 +
          streams[(i + 1) & 511] * 0.15 +
          0.15 * Math.sin(7 * v + 9 * u) +
          0.17 * rand()
        image.data[k] = 149 + 97 * w
        image.data[k + 1] = 192 + 57 * w
        image.data[k + 2] = 212 + 43 * w
        image.data[k + 3] = 48 + 188 * w
      }
    c.putImageData(image, 0, 0)
  })
  sheet.wrapS = sheet.wrapT = T.RepeatWrapping
  const foam = canvas(512, 256, (c) => {
    for (let j = 0; j < 13600; j++) {
      const x = rand() * 512,
        y = (rand() + rand() + rand()) * 75
      c.fillStyle = j % 4 ? '#dbf4fe35' : '#fdffff9c'
      c.beginPath()
      c.ellipse(x, y, 1 + rand() * 5, 0.6 + rand() * 1.8, rand() * 0.55, 0, Math.PI * 2)
      c.fill()
    }
  })
  foam.wrapS = T.RepeatWrapping
  const curve = new T.CatmullRomCurve3(
    [
      [-64.44, -407],
      [-64.9, -406.2],
      [-66.8, -403.6],
      [-69.3, -400.8],
      [-71.28, -399],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  )
  // Two continuous ribbons, one falling behind the lip and another
  // spreading out across the pond, with independent texture velocities.
  for (const map of [sheet, foam]) {
    const pos: number[] = [],
      uv: number[] = [],
      ix: number[] = []
    for (let i = 0; i <= 88; i++) {
      const p = curve.getPointAt(i / 88),
        dir = curve.getTangentAt(i / 88)
      for (let j = 0; j <= 5; j++) {
        const t = j / 5
        const d =
          map === sheet ? 0.585 + 0.54 * Math.sqrt(t) + rand() * 0.036 : 0.63 + t * (1.74 + rand() * 0.34)
        const h = map === sheet ? 3.47 - 3.45 * t : 0.02 + Math.sin(Math.PI * t) * (0.026 + rand() * 0.12)
        pos.push(p.x - dir.z * d, h, p.z + dir.x * d)
        uv.push(i / 29, 1 - t)
        const k = pos.length / 3 - 1
        if (i && j) ix.push(k - 7, k - 6, k - 1, k - 1, k - 6, k)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(ix)
    const ribbonMat = new T.MeshBasicMaterial({
      map,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      opacity: 0.93,
    })
    ribbonMat.userData.reactive = 0.85
    ribbonMat.userData.transparency = 0.65
    parent.add(new T.Mesh(geo, ribbonMat))
  }
  return { sheet, foam }
}

function waterside(b: Batch) {
  for (const [row, points] of terraces.entries()) {
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        [X, Z] = points[j]
      const len = Math.hypot(X - x, Z - z),
        yaw = Math.atan2(X - x, Z - z)
      const a = (x + X) / 2,
        c = (z + Z) / 2,
        h = 0.38 + row * 0.055
      b.block(a, h / 2, c, 0.52, h, len + 0.06, 0x484344, steel, yaw)
      b.block(a, h, c, 0.56, 0.105, len - 0.02, 0x89827d, steel, yaw)
      if (j % 3 === 0) {
        const [u, v] = localPoint(a, c, yaw, 0.264, 0)
        b.block(u, h - 0.117, v, 0.033, 0.047, 0.57, 0xffcf8a, glow, yaw)
      }
    }
  }
  for (const [x, z, w, yaw] of seats) {
    for (let j = -2; j <= 2; j++) {
      const [a, c] = localPoint(x, z, yaw, 0, j * 0.119)
      b.block(a, 0.437, c, w, 0.083, 0.106, 0xc19261, undefined, yaw)
    }
    for (const s of [-1, 1]) {
      const [a, c] = localPoint(x, z, yaw, s * (w * 0.5 - 0.22), 0)
      b.block(a, 0.205, c, 0.07, 0.41, 0.45, 0x453f36, steel, yaw)
    }
  }
}

export function parkWater(parent: T.Object3D, data: UrbanData) {
  const b = new Batch(parent),
    mat = ripples(),
    basalt = stone()
  const outline = (points: Point[]) => points.map(([x, z]) => new T.Vector2(x, -z))
  // Umekita Cellar has its own descending water steps. Only the shallow
  // basin by the plaza and the three park pools are at ground level.
  for (const lake of data.landscape) {
    if (!['w1576682310', 'w1576682327', 'w1313936495', 'w569366266'].includes(lake.id)) continue
    const shape = new T.Shape(outline(lake.points.slice(0, -1)))
    const mesh = new T.Mesh(new T.ShapeGeometry(shape), mat)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = 0.011
    parent.add(mesh)
    if (lake.id === 'w1313936495') {
      const lip = new T.Shape(outline([...parkWays.w1327431426, ...parkWays.w1314528014.slice(13, 19)]))
      lip.holes.push(new T.Path(outline(lake.points)))
      const geo = new T.ShapeGeometry(lip)
      const uv = geo.getAttribute('uv')
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) / 6, uv.getY(j) / 4)
      const apron = new T.Mesh(geo, basalt)
      apron.rotation.x = -Math.PI / 2
      apron.position.y = 0.017
      apron.receiveShadow = true
      parent.add(apron)

      // GRAND GREEN HOLIDAY 2026 floating winter mirror-basin light-art orbs inside the reflecting pool
      const pts = lake.points.slice(0, -1)
      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length
      const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length
      const edgeClear = (x: number, z: number) => {
        if (!inRing(pts, x, z)) return false
        for (let k = 0; k < pts.length; k++) {
          const [ax, az] = pts[k],
            [bx, bz] = pts[(k + 1) % pts.length]
          const dx = bx - ax,
            dz = bz - az
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
          if (Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < 2.2) return false
        }
        return Math.hypot(x + 200, z + 297) > 1.8
      }
      const lanternRing: [number, number, number][] = [
        [-4.2, -3.4, 0.36],
        [3.6, -4.1, 0.32],
        [-6.4, 1.5, 0.28],
        [5.8, 0.8, 0.34],
        [-2.8, 4.6, 0.31],
        [3.4, 4.2, 0.37],
        [0.4, -5.8, 0.29],
        [-7.6, -2.6, 0.27],
        [7.2, -2.1, 0.3],
      ]
      for (const [idx, [ox, oz, r]] of lanternRing.entries()) {
        const lx = cx + ox,
          lz = cz + oz
        if (!edgeClear(lx, lz)) continue
        b.pipe(lx, 0.016, lz, lx, 0.11, lz, r * 1.45, 0x3b3532, steel)
        b.pipe(lx, 0.024, lz, lx, 0.048, lz, r * 2.15, 0xffcf82, glow)
        b.dot(lx, 0.11 + r * 0.62, lz, r * 1.15, r * 1.28, r * 1.15, idx % 3 === 0 ? 0xfff3d0 : 0xffbe64, glow)
      }
    }
    const wild = lake.z < -380
    for (let i = 1; i < lake.points.length; i++) {
      const [x, z] = lake.points[i - 1],
        [X, Z] = lake.points[i]
      // The narrow stone crossing between the pools has raised coping.
      if (wild && Math.hypot((x + X) / 2 + 109.4, (z + Z) / 2 + 427.8) > 6.74) continue
      const yaw = Math.atan2(X - x, Z - z),
        len = Math.hypot(X - x, Z - z)
      const h = wild ? 0.33 : 0.093
      b.block((x + X) / 2, h / 2, (z + Z) / 2, wild ? 0.26 : 0.18, h, len + 0.066, 0x554f50, steel, yaw)
      const step = lake.id === 'w1313936495' ? 2 : 3
      if (!wild && i % step === 0)
        b.block((x + X) / 2, h + 0.003, (z + Z) / 2, 0.069, 0.021, 0.54, 0xffe0b1, glow, yaw)
    }
  }
  embankment(b, basalt)
  const { sheet, foam } = cascade(parent)
  waterside(b)
  b.finish(143)
  return (time: number) => {
    mat.normalMap!.offset.set(0.018 * time, 0.027 * time)
    mat.emissiveMap!.offset.set(0.0012 * time, 0.014 * time)
    sheet.offset.y = time * 1.71
    foam.offset.x = -time * 0.14
  }
}
