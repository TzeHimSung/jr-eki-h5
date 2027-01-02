import { Color, Vector3 } from 'three'
import { blockSize, collectGeometry, receiverTiles, stride } from './lightGeometry.mjs'
import { border, highProbe, lowProbe, probeRange, probeSize, reach, tileSize } from '../../src/core/lightAtlas.ts'

const rayLength = 5, margin = rayLength + 1, span = tileSize + 2 * margin
const byte = x => Math.min(255, Math.max(0, Math.round(255 * x)))

// Sample both windings at texel centres. The same scan converter projects
// shadow heights along the key light and voxels along the dominant normal.
function raster(ax, ay, az, bx, by, bz, cx, cy, cz, w, h, write) {
  const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5))
  const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5))
  const x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5))
  const y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
  if (x1 < x0 || y1 < y0) return
  bx -= ax; by -= ay; bz -= az
  cx -= ax; cy -= ay; cz -= az
  const det = bx * cy - by * cx
  if (Math.abs(det) < 1e-9) return
  const du = cy / det, dv = -by / det
  for (let y = y0; y <= y1; y++) {
    let u = ((x0 + 0.5 - ax) * cy - (y + 0.5 - ay) * cx) / det
    let v = (bx * (y + 0.5 - ay) - by * (x0 + 0.5 - ax)) / det
    for (let x = x0; x <= x1; x++, u += du, v += dv) {
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) write(x, y, az + u * bz + v * cz)
    }
  }
}

// A light-space height is valid for a floor, a wall, or a stair. The runtime
// compares the height of the receiver, so an object cannot shade its own top.
function project(t, blocks, dx, dz, depth, layout) {
  const s = t.scale, size = span * s, map = new Uint8Array(size * size)
  const store = (x, z, h) => {
    if (h <= 0.03 || h > t.ceiling) return
    const k = x + z * size
    map[k] = Math.max(map[k], byte(h / reach))
  }
  const ox = t.x - margin, oz = t.z - margin
  for (const id of t.triangles) {
    const p = blocks[Math.floor(id / blockSize)], k = id % blockSize * stride
    if (p[k + 12] !== 1) continue
    const a = p[k + 1] - t.y, b = p[k + 4] - t.y, c = p[k + 7] - t.y
    raster((p[k] - ox + a * dx) * s, (p[k + 2] - oz + a * dz) * s, a,
      (p[k + 3] - ox + b * dx) * s, (p[k + 5] - oz + b * dz) * s, b,
      (p[k + 6] - ox + c * dx) * s, (p[k + 8] - oz + c * dz) * s, c, size, size, store)
  }
  const width = (tileSize + border * 2) * s, inset = (margin - border) * s
  for (let z = 0; z < width; z++) {
    const start = (z + inset) * size + inset
    depth.set(map.subarray(start, start + width), (t.sz + z) * layout.width + t.sx)
  }
  return map
}

// Store outgoing diffuse radiance times pi, in linear RGB. The sun uses the
// actual static blockers. Hemi and fill approximate the station's diffuse rig.
// Bit 24 distinguishes a black occluder from an empty voxel.
function voxelize(t, blocks, zone, sun, secondary, dx, dz, shadow, resolution) {
  const w = span * resolution + 1, h = Math.ceil(reach * resolution + 0.5)
  const cells = new Uint32Array(w * w * h)
  const sky = new Color(zone.hemi[0]), ground = new Color(zone.hemi[1])
  const key = new Color(zone.sun[0]), fill = new Color(zone.fill[0])
  const normal = new Vector3(), ambient = new Color(), direct = new Color()
  const ox = t.x - margin, oz = t.z - margin, s = t.scale, textureWidth = span * s
  const pack = (r, g, b) => 0x1000000 | byte(r / probeRange) | (byte(g / probeRange) << 8) | (byte(b / probeRange) << 16)
  let lit, shaded
  function voxel(x, y, z) {
    if (x < 0 || x >= w || y < 0 || y >= h || z < 0 || z >= w || y > t.ceiling * resolution) return
    const u = Math.floor((x + y * dx) * s / resolution), v = Math.floor((z + y * dz) * s / resolution)
    const hidden = u < textureWidth && v < textureWidth && u >= 0 && v >= 0 &&
      shadow[u + textureWidth * v] * reach / 255 > (y + 0.8) / resolution
    cells[(y * w + z) * w + x] = hidden ? shaded : lit
  }
  const fromX = (z, y, x) => voxel(Math.floor(x), y, z)
  const fromY = (x, z, y) => voxel(x, Math.floor(y), z)
  const fromZ = (x, y, z) => voxel(x, y, Math.floor(z))
  for (const id of t.triangles) {
    const p = blocks[Math.floor(id / blockSize)], k = id % blockSize * stride
    const ax = (p[k] - ox) * resolution + 0.5, ay = (p[k + 1] - t.y) * resolution + 0.5, az = (p[k + 2] - oz) * resolution + 0.5
    const bx = (p[k + 3] - ox) * resolution + 0.5, by = (p[k + 4] - t.y) * resolution + 0.5, bz = (p[k + 5] - oz) * resolution + 0.5
    const cx = (p[k + 6] - ox) * resolution + 0.5, cy = (p[k + 7] - t.y) * resolution + 0.5, cz = (p[k + 8] - oz) * resolution + 0.5
    normal.set((by - ay) * (cz - az) - (cy - ay) * (bz - az),
      (bz - az) * (cx - ax) - (cz - az) * (bx - ax), (bx - ax) * (cy - ay) - (cx - ax)).normalize()
    const r = p[k + 9], g = p[k + 10], b = p[k + 11]
    if (p[k + 12] === 2) lit = shaded = pack(Math.PI * r, Math.PI * g, Math.PI * b)
    else {
      ambient.copy(ground).lerp(sky, normal.y * 0.5 + 0.5).multiplyScalar(zone.hemi[2] * 0.5)
        .add(direct.copy(fill).multiplyScalar(Math.max(0, normal.dot(secondary)) * zone.fill[1]))
      direct.copy(key).multiplyScalar(Math.max(0, normal.dot(sun)) * zone.sun[1])
      shaded = pack(ambient.r * r, ambient.g * g, ambient.b * b)
      ambient.add(direct)
      lit = pack(ambient.r * r, ambient.g * g, ambient.b * b)
    }
    const x = Math.abs(normal.x), y = Math.abs(normal.y), z = Math.abs(normal.z)
    if (y >= x && y >= z) raster(ax, az, ay, bx, bz, by, cx, cz, cy, w, w, fromY)
    else if (x >= z) raster(az, ay, ax, bz, by, bx, cz, cy, cx, w, h, fromX)
    else raster(ax, ay, az, bx, by, bz, cx, cy, cz, w, h, fromZ)
  }
  return cells
}

// Every probe has the same offset in its voxel. Precompute exact voxel DDA
// walks for cosine-weighted floor rays and isotropic upper-volume rays.
function paths(resolution, upper, samples) {
  const w = span * resolution + 1, y = (upper ? highProbe : lowProbe) * resolution + 0.5
  const offsets = [], ends = []
  for (let i = 0; i < samples; i++) {
    const u = (i + 0.5) / samples, vertical = upper ? 2 * u - 1 : Math.sqrt(u)
    const angle = i * 2.399963229728653, radius = Math.sqrt(1 - vertical * vertical)
    const dir = [Math.cos(angle) * radius, vertical, Math.sin(angle) * radius]
    const step = dir.map(Math.sign), inv = dir.map(d => 1 / Math.abs(d))
    const distances = [0.5 * inv[0], Math.abs(Math.floor(y) + (vertical > 0 ? 1 : 0) - y) * inv[1], 0.5 * inv[2]]
    const cell = [0, Math.floor(y), 0]
    for (;;) {
      const axis = distances.indexOf(Math.min(...distances))
      if (distances[axis] > resolution * rayLength) break
      cell[axis] += step[axis]
      distances[axis] += inv[axis]
      if (cell[1] < 0 || cell[1] > reach * resolution) break
      offsets.push((cell[1] * w + cell[2]) * w + cell[0])
    }
    ends.push(offsets.length)
  }
  return { offsets: Int32Array.from(offsets), ends: Uint32Array.from(ends), w }
}

function gather(t, cells, resolution, { offsets, ends, w }, upper, layout, data) {
  const tx = (t.id % layout.probeColumns) * probeSize
  const tz = (Math.floor(t.id / layout.probeColumns) * 2 + upper) * probeSize
  for (let z = 0; z < probeSize; z++) for (let x = 0; x < probeSize; x++) {
    const origin = ((z + margin - 0.5) * w + x + margin - 0.5) * resolution
    let red = 0, green = 0, blue = 0, hits = 0, start = 0
    for (let i = 0; i < ends.length; i++) {
      const end = ends[i]
      for (let j = start; j < end; j++) {
        const hit = cells[origin + offsets[j]]
        if (hit === 0) continue
        red += hit & 255
        green += (hit >> 8) & 255
        blue += (hit >> 16) & 255
        hits++
        break
      }
      start = end
    }
    const k = 4 * ((z + tz) * layout.probeWidth + x + tx)
    data[k] = Math.round(red / ends.length)
    data[k + 1] = Math.round(green / ends.length)
    data[k + 2] = Math.round(blue / ends.length)
    data[k + 3] = byte(hits / ends.length)
  }
}

export function bakeLight(scene, world, rig, progress = () => {}) {
  const grid = receiverTiles(world.surfaces, rig)
  const { tiles, header, layout, pages } = grid
  const { blocks, stats } = collectGeometry(scene, grid, rig, margin)
  progress({ ...stats, tiles: tiles.length, bytes: layout.bytes })
  const sun = new Vector3(...header.key).normalize(), dx = -sun.x / sun.y, dz = -sun.z / sun.y
  const secondary = new Vector3(...rig.fillDirection).normalize()
  const depth = new Uint8Array(layout.width * layout.height)
  const bounce = new Uint8Array(layout.probeWidth * layout.probeHeight * 4)
  const rays = [2, 4, 4].map((resolution, i) => {
    const count = [24, 40, 64][i]
    return { resolution, count, low: paths(resolution, false, count), high: paths(resolution, true, count) }
  })
  stats.rays = 0
  for (const t of tiles) {
    if (t.id && t.id % 1000 === 0) progress({ completed: t.id, tiles: tiles.length })
    if (!t.triangles.length) continue
    const { resolution, low, high, count } = rays[t.tier]
    const shadow = project(t, blocks, dx, dz, depth, layout)
    const cells = voxelize(t, blocks, rig.zone(t.center), sun, secondary, dx, dz, shadow, resolution)
    gather(t, cells, resolution, low, 0, layout, bounce)
    gather(t, cells, resolution, high, 1, layout, bounce)
    stats.rays += 2 * probeSize * probeSize * count
    t.triangles.length = 0
  }
  return { header, layout, tiles, pages, depth, bounce, stats }
}

export function encodeLight({ header, pages, depth, bounce }) {
  const prefix = Buffer.from(`JRGL1\n${JSON.stringify(header)}\n`)
  return Buffer.concat([prefix, pages, depth, bounce])
}
